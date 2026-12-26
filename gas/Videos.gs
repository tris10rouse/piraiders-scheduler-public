/**
 * Videos for the Broadcast Engine (docs/engine/VIDEOS_1.md); the rules are Core's (src/core/34-videos.js). One step of a publisher run (gas/Feed.gs), after
 * the media and the graphics are out, under the same lease: ask Drive about the videos lined up on an engine, have Drive copy the ones the exchange
 * lacks, and write videos/catalog.json when it changed. A video's bytes never pass through here: they don't fit in a script.
 * st.videos (Publisher state.json): { meta: { <Drive ID>: { md5, sha, size, type, problem, at } }, problems: [Core.videoProblems'] }.
 */
var VIDEOS_LIST_ = 'videos/catalog.json', VIDEOS_FILES_ = 'videos/files', VIDEOS_ASK_ = 'id,name,mimeType,md5Checksum,sha256Checksum,size,trashed,shortcutDetails';
var VIDEOS_COPY_MS_ = 150000;  // no copy starts later in a run than this: a long one still has to fit in Google's 6 minutes
var VIDEOS_ASK_MAX_ = 60;

/** { <systemKey>: 1 } of the systems with a paired machine whose signed file says it plays videos. */
function videosAble_() {
  var keys = feedKeys_(), got = feedGet_(FEED_CAPS_) || {}, out = {};
  feedPcs_().forEach(function (x) { var c = x.mode === 'B' && keys[x.id] && got[x.id]; if (c && c.keyId === keys[x.id].keyId && (c.catalogs || []).indexOf(Core.VIDEO_CONTRACT) >= 0) out[String(x.board || '')] = 1; });
  return out;
}
/** What Drive says of one video now (a shortcut followed), or null when it didn't answer. */
function videosMeta_(id, nowMs) {
  var miss = function (d) { return { at: nowMs, problem: { code: 'MISSING_FILE', detail: d } }; }, f;
  try {
    f = Drive.Files.get(id, { fields: VIDEOS_ASK_, supportsAllDrives: true }) || {};
    if (f.shortcutDetails && f.shortcutDetails.targetId) f = Drive.Files.get(String(f.shortcutDetails.targetId), { fields: VIDEOS_ASK_, supportsAllDrives: true }) || {};
  } catch (e) {
    var said = String((e && e.message) || e);
    if (/not ?found/i.test(said)) return miss('not_found'); if (/permission|forbidden|access|not authorized/i.test(said) && !/rate|quota/i.test(said)) return miss('no_access');
    console.warn('Videos: a file wasn’t looked at (' + said + ')'); return null;
  }
  if (f.trashed) return miss('trashed');
  var type = Core.videoType(f.mimeType), size = Number(f.size) || 0;
  if (!type || !f.md5Checksum || !size) return { at: nowMs, problem: { code: 'UNSUPPORTED_VIDEO', detail: 'type' } };
  if (size > Core.VIDEO_LIMITS.bytes) return { at: nowMs, problem: { code: 'UNSUPPORTED_VIDEO', detail: 'too_large' } };
  return { at: nowMs, id: String(f.id || id), md5: String(f.md5Checksum), sha: /^[0-9a-f]{64}$/.test(String(f.sha256Checksum || '')) ? String(f.sha256Checksum) : '', size: size, type: type };
}
/** The videos in the exchange by name: { <name>: [{ id, md5, size }] }. */
function videosThere_(dir) {
  var out = {}, page = null;
  do {
    var r = Drive.Files.list({ q: "'" + dir.getId() + "' in parents and trashed = false", pageSize: 1000, pageToken: page || undefined, fields: 'nextPageToken,files(id,name,mimeType,md5Checksum,sha256Checksum,size)', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
    (r.files || []).forEach(function (f) { var n = String(f.name); (out[n] = out[n] || []).push({ id: String(f.id), md5: String(f.md5Checksum || ''), sha: String(f.sha256Checksum || ''), size: Number(f.size) || 0 }); });
    page = r.nextPageToken || null;
  } while (page);
  return out;
}
/** One bad or left-over file to the trash, after the lease check (R-176 4.6a). */
function videosDrop_(run, id) {
  feedLocked_(function () {
    if (!Core.engineRepairAsset({ lease: feedGet_(FEED_P_.lease), tree: { 'assets/x': 1 } }, { owner: run.owner, fence: run.fence, path: 'assets/x' }).ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
    DriveApp.getFileById(id).setTrashed(true); run.repaired++;
  });
}
/** Is there one sound copy of this video in the exchange? One that is missing is copied by Drive while there is time (o.late). → true or false. */
function videosEnsure_(run, m, o) {
  var good = function (f) { return f.md5 === m.md5 && f.size === m.size; };
  if (m.sha) {
    var name = m.sha + '.' + m.type, L = o.there[name] || [], ok = L.filter(good)[0];
    L.forEach(function (f) { if (f !== ok && f.md5) videosDrop_(run, f.id); });
    if (ok) return true;
  }
  if (o.late()) { o.waiting = true; return false; }
  run.renewed = 0; feedRenew_(run);  // a long copy starts with a whole lease
  // One that a stopped run left behind counts, so a video too big for one run isn't copied again and again.
  var c, x, tmp = 'new-' + m.md5 + '.' + m.type, left = (o.there[tmp] || []).filter(good)[0];
  try { c = left ? DriveApp.getFileById(left.id) : DriveApp.getFileById(m.id).makeCopy(tmp, o.dir()); x = Drive.Files.get(c.getId(), { fields: VIDEOS_ASK_, supportsAllDrives: true }); }
  catch (e) { console.warn('Videos: a copy wasn’t made (' + ((e && e.message) || e) + ')'); if (c) videosDrop_(run, c.getId()); o.waiting = true; return false; }
  // The file can have changed since Drive was asked: then it is asked again on the next run.
  var sha = String(x.sha256Checksum || '');
  if (String(x.md5Checksum || '') !== m.md5 || Number(x.size) !== m.size || !/^[0-9a-f]{64}$/.test(sha) || (m.sha && m.sha !== sha)) { videosDrop_(run, c.getId()); m.at = 0; o.waiting = true; return false; }
  m.sha = sha; var there = (o.there[sha + '.' + m.type] || []).filter(good)[0];
  if (there) { videosDrop_(run, c.getId()); return true; }  // the same video from another file
  c.setName(sha + '.' + m.type); (o.there[sha + '.' + m.type] = o.there[sha + '.' + m.type] || []).push({ id: c.getId(), md5: m.md5, sha: sha, size: m.size }); run.assets++;
  return true;
}
/** The step. o: { feedId, epoch, today, late() }. → { published: true when a new list went out, waiting } or null (no engine plays videos). Throws only
 * when the lease is lost. */
function videosRun_(T, run, X, st, o) {
  try {
    var able = videosAble_(); if (X.plan.version < 2 || !Object.keys(able).length) return null;
    var events = Core.videoEvents(X.sels, able), prev = feedJsonOr_(T.read(VIDEOS_LIST_)); if (!events.length && !prev) return null;
    var was = (st.videos && st.videos.meta) || {}, meta = {}, nowMs = Date.now(), week = Core.addDays(o.today, 7), asked = 0, files = {}, order = [];
    events.forEach(function (e) {
      var d = String(e.event.eventDate || ''), soon = d >= o.today && d <= week;
      e.videos.forEach(function (v) { if (v.driveId && !order.some(function (x) { return x.id === v.driveId; })) order.push({ id: v.driveId, soon: soon, past: d < o.today }); });
    });
    order.sort(function (a, b) { return (a.past ? 1 : 0) - (b.past ? 1 : 0); });  // the coming games' first; else the games' order
    order.forEach(function (x) {
      var m = was[x.id];
      if ((!m || nowMs - (+m.at || 0) >= (x.soon || m.problem ? 600000 : 3600000)) && asked < VIDEOS_ASK_MAX_) { asked++; var n = videosMeta_(x.id, nowMs); if (n) { if (m && m.md5 === n.md5 && !n.sha) n.sha = m.sha; m = n; } }
      if (m) meta[x.id] = m;
    });
    var dir = T.dir(VIDEOS_FILES_, false), c = { there: dir ? videosThere_(dir) : {}, dir: function () { return dir || (dir = T.dir(VIDEOS_FILES_, true)); }, late: function () { return o.late(VIDEOS_COPY_MS_); }, waiting: false };
    order.forEach(function (x) {
      var m = meta[x.id]; if (!m) return;
      if (m.problem) files[x.id] = { problem: m.problem }; else if (videosEnsure_(run, m, c)) files[x.id] = { sha256: m.sha, byteLength: m.size, type: m.type };
    });
    var doc = Core.videoCatalog({ feedId: o.feedId, epoch: o.epoch, generatedAt: feedIso_(Date.now()), schoolYear: X.sels.schoolYear, systems: X.plan.systems, events: events, files: files }), wrote = false;
    if (!Core.videoCatalogSame(prev, doc)) {
      feedRenew_(run);
      feedLocked_(function () {
        var tree = feedMini_(T, [Core.ENGINE_JOURNAL, VIDEOS_LIST_]), before = Object.assign({}, tree), r = Core.engineReserve({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), tree: tree }, { owner: run.owner, fence: run.fence, videos: true });
        if (!r.ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
        r.st.tree[VIDEOS_LIST_] = Core.engineJson(Object.assign({}, doc, { videosSequence: r.n }));
        feedFlush_(T, before, r.st.tree); feedSetCounters_(r.st.props);
      });
      wrote = true;
    }
    st.videos = { meta: meta, problems: Core.videoProblems(doc, o.today).slice(0, 50) };
    return { published: wrote, waiting: c.waiting };
  } catch (e) { if (e && e.lost) throw e; console.warn('Videos weren’t published (the next run tries again): ' + ((e && e.message) || e)); return null; }
}
