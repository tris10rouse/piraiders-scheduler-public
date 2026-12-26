/**
 * OGraf graphics for the Broadcast Engine (docs/engine/GRAPHICS_1.md). Two halves; the rules are Core's (src/core/34-graphics.js):
 *   - graphicsLook_   takes <id>.ograf.zip files in from PiRaiders Imports, checks each one once per Drive revision, and keeps a Settings row per
 *                     graphic. A damaged package is refused with a plain reason, and the good one it would have replaced stays.
 *   - graphicsPlan_ … graphicsCommit_   the graphics half of a publisher run (gas/Feed.gs), under the same lease, clock and commit: one lineup per game
 *                     and playback system, then graphics/catalog.json just after catalog.json. Nothing here runs while there are no graphics.
 * PR_GFX_SEEN { <file id>: { m: md5, d: '' taken, 'old' (an older copy of graphic g), 'trying' (being read since at, the nth time), else why it was
 * refused } } keeps an unchanged file from being read twice.
 */
var GRAPHICS_SEEN_ = 'PR_GFX_SEEN', GRAPHICS_LOOK_ = 'PR_GFX_LOOK', GRAPHICS_EVERY_MS_ = 600000, GRAPHICS_BUDGET_MS_ = 90000;
var GRAPHICS_ASK_ = 'id,name,mimeType,md5Checksum,size,modifiedTime,headRevisionId,trashed';

function graphicsFile_(f) { return { id: String(f.id), name: String(f.name || ''), md5: String(f.md5Checksum || ''), size: Number(f.size) || 0, mod: String(f.modifiedTime || ''), head: f.headRevisionId ? String(f.headRevisionId) : '' }; }
/** The packages directly in PiRaiders Imports, oldest change first, so the newest of one graphic wins. A shortcut has no md5 and is never followed. */
function graphicsWaiting_() {
  var imp = importsFolder_(false); if (!imp) return null;
  var r = Drive.Files.list({ q: "'" + imp.getId() + "' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'", pageSize: 1000, orderBy: 'modifiedTime desc', fields: 'files(' + GRAPHICS_ASK_ + ')', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
  return (r.files || []).filter(function (f) { return String(f.name || '').slice(-Core.GRAPHIC_EXT.length).toLowerCase() === Core.GRAPHIC_EXT && !!f.md5Checksum; }).map(graphicsFile_).reverse();
}
/** The packages already taken in, by file: each graphic's own file, and copies a newer one replaced. They stay in PiRaiders Imports, so they are
 * not new files there. One not read yet, or refused, isn't here. */
function graphicsTaken_(db) {
  var out = {}, seen = feedGet_(GRAPHICS_SEEN_) || {};
  Object.keys(seen).forEach(function (id) { if (seen[id] && (seen[id].d === '' || seen[id].d === 'old')) out[id] = 1; });
  Core.graphicList({ settings: Core.settingsMap(db) }).forEach(function (g) { out[g.file.id] = 1; });
  return out;
}
/** One package read and checked. → { ok, graphic, sha } or { ok: false, problem, words }, or null when the file changed while it was read. */
function graphicsRead_(f, M) {
  var no = function (d) { var p = { code: 'GRAPHIC_INVALID', detail: d }; return { ok: false, problem: p, words: Core.graphicWordsOf(p) }; };
  if (f.size > Core.GRAPHIC_LIMITS.zip) return no('too_large');
  var hash = function (alg, bytes) { return feedHex_(Utilities.computeDigest(alg, bytes)); }, A = Utilities.DigestAlgorithm;
  var blob = DriveApp.getFileById(f.id).getBlob(), raw = blob.getBytes(); if (hash(A.MD5, raw) !== f.md5) return null;
  var zip = Core.graphicZip(raw); if (!zip.ok) return zip;
  var sha = hash(A.SHA_256, raw), want = {}, blobs = {}, files = {}, twice = false, parts; raw = null;
  zip.files.forEach(function (x) { want[x.full] = x.path; });
  try { parts = Utilities.unzip(blob.setContentType('application/zip')); } catch (e) { return no('not_a_package'); }
  parts.forEach(function (b) {
    var p = want[String(b.getName())]; if (p === undefined) return;  // a folder's own entry
    if (blobs['/' + p]) twice = true;
    var bytes = b.getBytes(); blobs['/' + p] = b; files[p] = { size: bytes.length, sha256: hash(A.SHA_256, bytes) };
  });
  if (twice) return no('not_a_package');
  var r = Core.graphicPackage({ zip: zip, files: files, text: function (p) { return blobs['/' + p].getDataAsString('UTF-8'); }, head: function (p) { return blobs['/' + p].getBytes().slice(0, 8); } });
  if (!r.ok) return r;
  if ([f.name.slice(0, -Core.GRAPHIC_EXT.length)].concat(r.words).some(function (t) { return Core.graphicStudent(M, t); })) return { ok: false, problem: { code: 'GRAPHIC_INVALID', detail: 'student' }, words: GRAPHICS_STUDENT_ };
  return { ok: true, graphic: r.graphic, sha: sha };
}
var GRAPHICS_STUDENT_ = 'It has a student’s name in its file name, its name or its sample text. Take the name out and export it again.';
function graphicsWhy_(d) { return d === 'student' ? GRAPHICS_STUDENT_ : Core.graphicWordsOf({ code: 'GRAPHIC_INVALID', detail: d }); }
/** Look for new, changed and lost packages. o: { t0 (ms), force (his press: also read again one that was refused, or whose graphic was removed) }.
 * → { folder (there is an imports folder), added: [ids], changed: [ids], refused: [{ name, words }] } */
function graphicsLook_(o) {
  o = o || {};
  var t0 = +o.t0 || Date.now(), out = { folder: false, added: [], changed: [], refused: [] }, waiting = graphicsWaiting_(); out.folder = !!waiting; waiting = waiting || [];  // the name is checked here: Drive's own name search is by the start of a word
  var list = Core.graphicList({ settings: Core.settingsMap(dbRead_(['Settings'])) }), seen = feedGet_(GRAPHICS_SEEN_) || {}, byFile = {}, here = {}, todo = [], fix = [], lost = {};
  // A file written over with another graphic is that graphic's: the row it left has a problem.
  var owner = function (L) { var by = {}; L.forEach(function (g) { var x = by[g.file.id]; if (!x || (x.problem && x.problem.code === 'MISSING_FILE')) by[g.file.id] = g; }); return by; };
  byFile = owner(list); waiting.forEach(function (f) { here[f.id] = 1; });
  // Two looks can run at once (his window and the timed one), so each writes only its own marks.
  var mark = function (marks) {
    var all = feedGet_(GRAPHICS_SEEN_) || {}; Object.keys(all).forEach(function (k) { if (!here[k]) delete all[k]; });
    Object.keys(marks).forEach(function (k) { delete all[k]; if (marks[k]) all[k] = marks[k]; });
    var keys = Object.keys(all); while (JSON.stringify(all).length > 8000) delete all[keys.shift()];  // a property holds 9 KB; one let go is only read again
    feedSet_(GRAPHICS_SEEN_, all);
  };
  // A graphic whose file was moved out of the folder still plays; one that is in the trash or can't be opened says so.
  list.forEach(function (g) {
    if (here[g.file.id]) return;
    var f; try { f = Drive.Files.get(g.file.id, { fields: GRAPHICS_ASK_, supportsAllDrives: true }); } catch (e) {
      var said = String((e && e.message) || e), gone = /not ?found/i.test(said) ? 'not_found' : /permission|forbidden|access|not authorized/i.test(said) && !/rate|quota/i.test(said) ? 'no_access' : '';
      here[g.file.id] = 1; if (gone) { lost[g.id] = 1; fix.push({ g: g, problem: { code: 'MISSING_FILE', detail: gone } }); } else console.warn('Graphics: a file wasn’t looked at (' + said + ')');  // a passing Drive error says nothing about the file
      return;
    }
    here[g.file.id] = 1;
    if (f.trashed) { lost[g.id] = 1; fix.push({ g: g, problem: { code: 'MISSING_FILE', detail: 'trashed' } }); } else waiting.push(graphicsFile_(f));
  });
  waiting.forEach(function (f) {
    var g = byFile[f.id], s = seen[f.id] && seen[f.id].m === f.md5 ? seen[f.id] : null;
    if (g && g.file.md5 === f.md5) { if (g.problem) fix.push({ g: g, problem: null }); return; }
    if (g && g.problem && g.problem.md5 === f.md5 && !o.force) return;
    if (s && s.d === 'trying') {
      if (Date.now() - s.at < 420000) return;  // another look is reading it
      if (s.n >= 2 && !o.force) { if (g) fix.push({ g: g, problem: { code: 'GRAPHIC_INVALID', detail: 'too_large', md5: f.md5 } }); else out.refused.push({ name: f.name, words: graphicsWhy_('too_large') }); return; }  // it stopped the run twice
      todo.push(f); return;
    }
    if (!g && s && s.d === 'old') { var by = list.filter(function (x) { return x.id === s.g; })[0]; if (by && (lost[by.id] || (by.problem && (o.force || by.problem.code === 'MISSING_FILE'))) || !by && o.force) todo.push(f); return; }  // the copy that won is gone: this one counts again. A graphic he removed comes back only on his press
    if (!g && s && !o.force) { if (s.d) out.refused.push({ name: f.name, words: graphicsWhy_(s.d) }); return; }
    todo.push(f);
  });
  var M = null, got = [], trying = {}, done = {};
  try {
  for (var i = 0; i < todo.length; i++) {
    if (Date.now() - t0 > GRAPHICS_BUDGET_MS_) break;  // the rest on the next look
    if (!M) M = Core.buildModel(dbReadAll_(), { now: dbNow_().slice(0, 16) });
    var f = todo[i], s1 = seen[f.id], one = {}; one[f.id] = trying[f.id] = { m: f.md5, d: 'trying', at: Date.now(), n: s1 && s1.d === 'trying' && s1.m === f.md5 ? s1.n + 1 : 1 }; mark(one);  // a package too big for Google to unpack stops the run: after two it isn't tried again by itself
    var r = null; try { r = graphicsRead_(f, M); } catch (e) { console.warn('Graphics: a package wasn’t read (' + ((e && e.message) || e) + ')'); }
    one[f.id] = null; mark(one);  // it was read, so a later one that stops the run is never held against it
    if (!r) continue;
    got.push({ f: f, r: r });
  }
  if (got.length || fix.length) feedLocked_(function () {
    var db = dbRead_(['Settings']), now = dbNow_(), dirty = false, rows = function () { return Core.graphicList({ settings: Core.settingsMap(db) }); };
    var put = function (g) { var v = Core.graphicValue(g), k = Core.GRAPHIC_KEY + g.id; if (Core.settingsMap(db)[k] !== v) { dbSetting_(db, k, v); dirty = true; } };
    var took = {};
    var same = function (id, file) { return rows().filter(function (g) { return g.id === id && g.file.id === file; })[0]; };
    fix.forEach(function (x) {
      var g = same(x.g.id, x.g.file.id), p = g && g.problem; if (!g || g.file.md5 !== x.g.file.md5 || (p ? !!x.problem && p.detail === x.problem.detail : !x.problem)) return;
      put(Object.assign({}, g, { problem: x.problem })); out.changed.push(g.id);
    });
    got.forEach(function (x) {
      var L = rows(), f = x.f, r = x.r, mine = owner(L)[f.id], was = r.ok ? L.filter(function (g) { return g.id === r.graphic.id; })[0] : null;
      if (r.ok && was && was.file.id !== f.id && !was.problem && (was.file.sha === r.sha || f.mod < was.file.mod)) { took[f.id] = { m: f.md5, d: 'old', g: was.id }; return; }
      if (r.ok) { var t = Core.graphicTake(was, r.graphic, Object.assign({}, f, { sha: r.sha }), L, now); if (t.ok) { try { put(t.row); } catch (e) { t = { ok: false, problem: { code: 'GRAPHIC_INVALID', detail: 'too_large' } }; } } r = t; }
      if (r.ok) { took[f.id] = { m: f.md5, d: '' }; (was ? out.changed : out.added).push(r.row.id); if (mine && mine.id !== r.row.id) put(Object.assign({}, mine, { problem: { code: 'MISSING_FILE', detail: 'not_found' } })); return; }
      took[f.id] = { m: f.md5, d: r.problem.detail }; out.refused.push({ name: f.name, words: graphicsWhy_(r.problem.detail) });
      if (mine) { put(Object.assign({}, mine, { problem: { code: 'GRAPHIC_INVALID', detail: r.problem.detail === 'student' ? 'unsupported_field' : r.problem.detail, md5: f.md5 } })); out.changed.push(mine.id); }
    });
    if (dirty) { dbBumpRevision_(db); dbWrite_(db, ['Settings']); }
    done = took;  // only once the Sheet has them
  });
  } finally { mark(Object.keys(trying).reduce(function (a, k) { a[k] = done[k] || null; return a; }, {})); }  // one not finished is read again
  feedSet_(GRAPHICS_LOOK_, Date.now());
  return out;
}
/** On the feed's timed job, before the publish, at most every 10 minutes. */
function graphicsTimed_(t0) { if (Date.now() - (+feedGet_(GRAPHICS_LOOK_) || 0) >= GRAPHICS_EVERY_MS_ && feedService_()) { feedSet_(GRAPHICS_LOOK_, Date.now()); graphicsLook_({ t0: t0 }); } }  // stamped first: a look that is stopped never holds up every publish
/** Library › Media › Graphics…: a look when it opens, or his press (p.force). The Sheet comes back only when something changed. */
function apiGraphicsLook(p) {
  ownerOnly_(); p = p || {};
  if (!feedService_()) throw new Error(FEED_NO_SERVICE_);
  var look = graphicsLook_({ force: !!p.force }); if (!look.added.length && !look.changed.length) return { look: look };
  var db = dbReadAll_();
  return Object.assign(viewFor_(db, p.year || Core.settingsMap(db)['Active School Year']), { look: look });
}

/* ---------------------------------------------------------------- the graphics half of a publisher run (gas/Feed.gs feedRun_) */
/** What each paired machine's signed capabilities file says of graphics. */
function graphicsMachines_() {
  var keys = feedKeys_(), got = feedGet_(FEED_CAPS_) || {};
  return feedPcs_().filter(function (x) { return x.mode === 'B' && keys[x.id]; }).map(function (x) { var c = got[x.id]; return { board: String(x.board || ''), graphics: c && c.keyId === keys[x.id].keyId && c.graphics || null }; });
}
/** Every lineup now, by id, or null while there is nothing to do (no graphic goes anywhere and none was ever published). */
function graphicsPlan_(X, st, epoch, nowLocal) {
  var g = st.graphics || null; if (!g && !Core.graphicList(X.M).length) return null;
  var year = X.sels.schoolYear, now = nowLocal.slice(0, 16), entries = {}, last = {}, from = (g && g.entries) || {};
  Object.keys(from).forEach(function (id) { var e = from[id]; if (e && e.year === year && +e.epoch === epoch && X.sels.omitted.indexOf(e.event.eventKey) < 0) { entries[id] = e; last[id] = e.ids || []; } });
  var tombs = ((g && g.tombs) || []).filter(function (t) { return t.year === year && +t.epoch === epoch && Core.addDays(String(t.removedAt).slice(0, 10), 14) + String(t.removedAt).slice(10, 16) > now; });
  var machines = graphicsMachines_(), L = Core.graphicLineups(X.M, { localOf: feedLocalOf_, machines: machines, last: last }), live = {}, tokens = {};
  if (!g && !L.lineups.length) return null;
  L.lineups.forEach(function (s) { live[s.lineupId] = s; tokens[s.lineupId] = Core.graphicToken(s); });
  // Gone from the game: a removed lineup for 14 days. Not while its playback PC can't play graphics: then nothing new is published for it.
  var gone = Object.keys(entries).filter(function (id) { return !live[id] && !L.held[id] && Core.graphicAble(entries[id].entry.systemKey, [], machines); }); gone.forEach(function (id) { tokens[id] = 'removed'; });
  var keys = Object.keys(entries).map(function (id) { return entries[id]; }).concat(tombs).map(function (x) { return x.event.eventKey; }).concat(L.lineups.map(function (s) { return s.event.eventKey; }));
  return { M: X.M, events: Core.graphicEventFacts(X.M, keys, feedLocalOf_), year: year, epoch: epoch, entries: entries, tombs: tombs, live: live, gone: gone, tokens: tokens, systems: X.plan.systems, cands: [], stopped: false };
}
function graphicsReserve_(T, run, id) {
  return feedLocked_(function () {
    var tree = feedMini_(T, [Core.ENGINE_JOURNAL, Core.graphicPath(id)]); T.gens(id, 'graphics/lineups/').forEach(function (g) { tree[Core.graphicPath(id, g)] = ''; });
    var before = Object.assign({}, tree), r = Core.engineReserve({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), tree: tree }, { owner: run.owner, fence: run.fence, lineupId: id });
    if (!r.ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
    feedFlush_(T, before, r.st.tree); feedSetCounters_(r.st.props); return r.n;
  });
}
/** Exactly one sound copy of a package in graphics/packages (R-176 3.3). Drive copies it, so its bytes never pass through here; the copy's md5 must
 * be the one that was checked. → false when the file changed since: the next look checks it first. */
function graphicsEnsure_(T, run, p) {
  var name = p.deliveryPath.slice('graphics/packages/'.length), dir = T.dir('graphics/packages', true), good = null, bad = [], ok, unsure = false;
  var sound = function (f) { try { var m = Drive.Files.get(f.getId(), { fields: 'md5Checksum,size', supportsAllDrives: true }); return String(m.md5Checksum || '') === p.sourceRevision.md5 && +m.size === p.byteLength; } catch (e) { console.warn('Graphics: a package wasn’t checked (' + ((e && e.message) || e) + ')'); return null; } };  // null: Drive didn't say, so nothing is thrown away
  var it = dir.getFilesByName(name); while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; ok = good ? false : sound(f); if (ok) good = f; else if (ok === null) unsure = true; else bad.push(f); }
  if (unsure && !good) return false;
  bad.forEach(function (f) {
    feedLocked_(function () {
      if (!Core.engineRepairAsset({ lease: feedGet_(FEED_P_.lease), tree: { 'assets/x': 1 } }, { owner: run.owner, fence: run.fence, path: 'assets/x' }).ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
      f.setTrashed(true); run.repaired++;
    });
  });
  if (good) return true;
  var c = null; try { c = DriveApp.getFileById(p.originalDriveId).makeCopy(name, dir); } catch (e) { return false; }
  ok = sound(c); if (ok) { run.assets++; return true; } if (ok === null) return false;
  c.setTrashed(true); return false;
}
/** Write the lineups that changed (they are nobody's until the commit). */
function graphicsPrepare_(T, run, G, feedId, late) {
  var ctx = function (seq) { return { feedId: feedId, epoch: G.epoch, generationSequence: seq, generatedAt: feedIso_(Date.now()) }; };
  var write = function (id, src, more, c) {
    var d = Core.graphicLineup(src, Object.assign(ctx(graphicsReserve_(T, run, id)), more)); c = Object.assign({ lineupId: id, token: G.tokens[id], doc: d, text: Core.engineJson(d) }, c);
    T.create(Core.graphicPath(id, d.generation), c.text); G.cands.push(c);
  };
  Object.keys(G.live).filter(function (id) { return !G.entries[id] || G.entries[id].token !== G.tokens[id]; }).sort(function (a, b) { var x = G.live[a].event, y = G.live[b].event; return (x.eligibility.eligible ? 0 : 1) - (y.eligibility.eligible ? 0 : 1) || String(x.eventDate).localeCompare(String(y.eventDate)); }).forEach(function (id) {
    if (G.stopped || late()) { G.stopped = true; return; }
    feedRenew_(run);
    var s = G.live[id], cur = feedJsonOr_(T.read(Core.graphicPath(id))), probe = Core.graphicLineup(s, ctx(1)), ids = s.items.map(function (x) { return x.g.id; });
    if (cur && +cur.epoch === G.epoch && cur.lineupState !== 'removed' && !Core.engineChanged(cur, probe)) { G.cands.push({ lineupId: id, token: G.tokens[id], same: Core.graphicEntry(cur, cur.lineupSha256, probe.items.length), event: s.event, ids: ids }); return; }
    if (!probe.packages.every(function (p) { return graphicsEnsure_(T, run, p); })) { feedSet_(GRAPHICS_LOOK_, null); return; }  // its file changed: looked at again before the next run
    write(id, s, {}, { ids: ids });
  });
  G.gone.forEach(function (id) {
    if (G.stopped || late()) { G.stopped = true; return; }
    feedRenew_(run);
    var cur = feedJsonOr_(T.read(Core.graphicPath(id))), prev = cur && feedJsonOr_(T.read(cur.lineupPath)); if (!prev) { delete G.entries[id]; return; }
    write(id, Object.assign({}, prev, { event: graphicsEvent_(G, prev.event) }), { removed: true }, { tomb: true });
  });
}
/** The committed lineups once these are written. written: { <lineupId>: entry }. */
function graphicsNext_(G, written, at) {
  var entries = Object.assign({}, G.entries), tombs = G.tombs.slice();
  G.cands.forEach(function (c) {
    var en = c.same || written[c.lineupId]; if (!en) return;
    tombs = tombs.filter(function (t) { return t.entry.lineupId !== c.lineupId; });
    if (c.tomb) { delete entries[c.lineupId]; tombs.push({ entry: en, event: c.doc.event, removedAt: at.slice(0, 16), year: G.year, epoch: G.epoch }); return; }
    entries[c.lineupId] = { entry: en, event: c.same ? c.event : c.doc.event, token: c.token, ids: c.ids, year: G.year, epoch: G.epoch };
  });
  return { entries: entries, tombs: tombs };
}
/** A game as it is now; one that is gone keeps what was said of it, without a student's name. */
function graphicsEvent_(G, was) { return G.events[was.eventKey] || Object.assign({}, was, { displayName: Core.graphicEventName(G.M, was.displayName) }); }
function graphicsCatalog_(G, next, feedId) {
  var here = {}; G.systems.forEach(function (s) { here[s.systemKey] = 1; });
  var rows = Object.keys(next.entries).map(function (id) { return next.entries[id]; }).concat(next.tombs).filter(function (x) { return here[x.entry.systemKey]; }).map(function (x) { return { entry: x.entry, event: graphicsEvent_(G, x.event) }; });
  rows.sort(function (a, b) { return String(a.event.eventDate).localeCompare(String(b.event.eventDate)) || String(a.event.eventKey).localeCompare(String(b.event.eventKey)) || String(a.entry.systemKey).localeCompare(String(b.entry.systemKey)); });
  return Core.graphicCatalog({ feedId: feedId, epoch: G.epoch, generatedAt: feedIso_(Date.now()), schoolYear: G.year, systems: G.systems, rows: rows });
}
/** Nothing to publish: no lineup changed and the catalog on Drive says the same. */
function graphicsQuiet_(T, G, feedId, nowLocal) {
  if (G.stopped || G.cands.some(function (c) { return !c.same; })) return false;
  var doc; try { doc = graphicsCatalog_(G, graphicsNext_(G, {}, nowLocal), feedId); } catch (e) { console.warn('Graphics: ' + e.message); return true; }  // over a bound: the last one stays either way
  return Core.graphicCatalogSame(feedJsonOr_(T.read('graphics/catalog.json')), doc);
}
/** Inside the commit's hold of the lock, on the state the event catalog's commit left. X2: the Sheet read again. Never fails the media's commit.
 * → { before (the graphics files as they were), st, written, n } or null. */
function graphicsCommit_(T, G, st, cst, X2, run, feedId, nowLocal) {
  try {
    var G2 = graphicsPlan_(X2, st, G.epoch, nowLocal), before = feedMini_(T, ['graphics/catalog.json'].concat(G.cands.map(function (c) { return Core.graphicPath(c.lineupId); }))), tree = Object.assign({}, cst.tree, before);
    var changed = G.cands.filter(function (c) { return !c.same; }); changed.forEach(function (c) { before[Core.graphicPath(c.lineupId, c.doc.generation)] = tree[Core.graphicPath(c.lineupId, c.doc.generation)] = c.text; });
    G.systems = X2.plan.systems; if (G2) { G.events = G2.events; G.M = G2.M; }
    var r = Core.graphicCommit(Object.assign({}, cst, { tree: tree }), { owner: run.owner, fence: run.fence, epoch: G.epoch, candidates: changed, tokens: G2 ? G2.tokens : {}, catalog: function (written) { return graphicsCatalog_(G, graphicsNext_(G, written, nowLocal), feedId); } });
    if (!r.ok) throw new Error(r.why);
    return { before: before, st: r.st, written: r.written, n: Object.keys(r.written).length };
  } catch (e) { console.warn('Graphics weren’t published (the next run tries again): ' + ((e && e.message) || e)); return null; }
}
