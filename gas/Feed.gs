/**
 * R-176 part 1b (row 24p): decks for the Broadcast Engine, published to Drive (contract docs/engine/R-176-engine-contract.md 0.3.2; his
 * decisions 1–8 of Nov 14 in the proposal). Settings › General › Event feed makes PiRaiders › PiRaiders Broadcast Exchange › To Engine,
 * which he shares with the stadium PC's account himself ("Share with the PC account…", decision 6). The pure rules are Core's
 * (src/core/34-engine.js: selections, manifests, the fenced commit model); this file maps them onto Drive, Script Properties and the
 * script lock:
 *   - the lease (4.2 step 1)            PR_FEED_LEASE  { owner, fence, expiresAt }, taken and renewed inside dbLock_
 *   - the counters (4.1, 4.6)           PR_FEED_COUNTERS, mirrored in To Engine/.publisher/highwater.json (max-merged)
 *   - the dirty set (4.3)               PR_FEED_DIRTY  { dirty: { <event key or *>: version }, dirtyCounter }, marked by apiSave under its lock
 *   - the asset ledger and the cache    Publisher state.json beside To Engine (never shared): the ledger (3.2), each committed selection's
 *                                       catalog entry and source token, tombstones, the last run and Feed health
 * A run (timed: every minute on a Board-event day, every 15 minutes otherwise, decision 4; or right after a save that changed board work):
 * lease → read the Sheet → for each selection whose source token changed, whose event is dirty, or whose picture changed in Drive: assets
 * (shared, content-addressed), reserve a sequence, write the immutable manifest → one fenced commit inside the lock (re-read the Sheet,
 * current.json files, then one catalog.json) → compare-and-clear the dirty marks → release the lease. GC (3.4) is gas/Sweep.gs (Q-072), once a night under the same lease.
 * Nothing here sends email, and nothing is shared except by his press of Share.
 */

var FEED_EXCHANGE_ = 'PiRaiders Broadcast Exchange', FEED_TO_ = 'To Engine', FEED_STATE_FILE_ = 'Publisher state.json';
var FEED_P_ = { lease: 'PR_FEED_LEASE', counters: 'PR_FEED_COUNTERS', dirty: 'PR_FEED_DIRTY', busy: 'PR_FEED_BUSY' };
var FEED_STOP_MS_ = 240000, FEED_RENEW_MS_ = 60000, FEED_STALE_MS_ = 7 * 86400000, FEED_SCAN_MAX_ = 40, FEED_DIRTY_MAX_ = 8000;
var FEED_NO_SERVICE_ = 'Google’s Drive service isn’t turned on for the app yet. Paste the two starter files from the 2.77.0 package (Settings › General › Updates says how), then try again.';

function feedProps_() { return PropertiesService.getScriptProperties(); }
function feedGet_(k) { try { return JSON.parse(feedProps_().getProperty(k) || 'null'); } catch (e) { return null; } }
function feedSet_(k, v) { if (v === null || v === undefined) feedProps_().deleteProperty(k); else feedProps_().setProperty(k, JSON.stringify(v)); }
/** Local time in America/Chicago for an instant (the contract's round trip, section 6). */
function feedLocalOf_(ms) { return Utilities.formatDate(new Date(ms), 'America/Chicago', "yyyy-MM-dd'T'HH:mm:ss"); }
function feedIso_(ms) { return new Date(ms).toISOString().slice(0, 19) + 'Z'; }
function feedHex_(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) { var b = bytes[i] & 255; s += (b < 16 ? '0' : '') + b.toString(16); } return s; }
function feedService_() { return typeof Drive !== 'undefined' && Drive && Drive.Files && typeof Drive.Files.get === 'function'; }

/* ---------------------------------------------------------------- folders and files under To Engine */
/** The exchange folder and its To Engine folder, or null (never made, trashed or gone). */
function feedFolders_(S) {
  var id = String(S[Core.FEED_KEYS.folder] || ''); if (!id) return null;
  var ex; try { ex = DriveApp.getFolderById(id); } catch (e) { return null; }
  if (importsTrashed_(ex)) return null;
  // Only found, never made here: a status read changes nothing, and a To Engine trashed by hand is "gone" (Make makes a new exchange).
  var it = ex.getFoldersByName(FEED_TO_);
  while (it.hasNext()) { var to = it.next(); if (!importsTrashed_(to)) return { exchange: ex, to: to }; }
  return null;
}
/** A path-keyed view of To Engine: dir(path, make), file(path), read(path) → text or null, write(path, text) replaces a whole file (or
 * makes it), create(path, text) makes a new file and never overwrites (4.2 step 4), gens(selectionId) → its generation folders' names. */
function feedTree_(to) {
  var dirs = {};
  function dir(p, make) {
    if (!p) return to;
    if (dirs[p]) return dirs[p];
    var i = p.lastIndexOf('/'), parent = dir(i < 0 ? '' : p.slice(0, i), make); if (!parent) return null;
    var name = i < 0 ? p : p.slice(i + 1), it = parent.getFoldersByName(name), f = null;
    while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) { f = x; break; } }
    if (!f && make) f = parent.createFolder(name);
    if (f) dirs[p] = f;
    return f;
  }
  function split(p) { var i = p.lastIndexOf('/'); return { dir: i < 0 ? '' : p.slice(0, i), name: i < 0 ? p : p.slice(i + 1) }; }
  function file(p) {
    var s = split(p), d = dir(s.dir, false); if (!d) return null;
    var it = d.getFilesByName(s.name);
    while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; }
    return null;
  }
  return {
    dir: dir, file: file,
    read: function (p) { var f = file(p); return f ? f.getBlob().getDataAsString('UTF-8') : null; },
    write: function (p, text) { var f = file(p); if (f) { f.setContent(text); return f; } var s = split(p); return dir(s.dir, true).createFile(s.name, text, 'application/json'); },
    create: function (p, text) {
      if (file(p)) throw new Error('A file is already at ' + p + ': the publisher never overwrites a manifest.');
      var s = split(p); return dir(s.dir, true).createFile(s.name, text, 'application/json');
    },
    gens: function (sel, base) {
      var d = dir((base || 'selections/') + sel + '/generations', false), out = []; if (!d) return out;
      var it = d.getFolders(); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) out.push(f.getName()); }
      return out;
    }
  };
}
/** The files at these paths, as a small tree for Core's pure functions. */
function feedMini_(T, paths) { var t = {}; paths.forEach(function (p) { var v = T.read(p); if (v !== null) t[p] = v; }); return t; }
/** Write what a pure function changed, in this order: the journal first (before a number it holds is used, 4.6), then each current.json,
 * then catalog.json (4.2 step 5.4), and the graphics catalog just after it. Files it didn't change are left alone. */
function feedFlush_(T, before, after) {
  var rank = function (p) { return p === Core.ENGINE_JOURNAL ? 0 : p === 'graphics/catalog.json' || p === 'videos/catalog.json' ? 4 : p === 'catalog.json' ? 3 : /\/current\.json$/.test(p) ? 1 : 2; };
  Object.keys(after).filter(function (p) { return after[p] !== before[p]; }).sort(function (a, b) { return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); })
    .forEach(function (p) { T.write(p, after[p]); });
}
function feedState0_() { return { v: 1, ledger: {}, entries: {}, tombs: [], health: {}, last: null, published: null, gens: {} }; }
function feedStateRead_(ex) {
  try { var it = ex.getFilesByName(FEED_STATE_FILE_); while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; var o = JSON.parse(f.getBlob().getDataAsString('UTF-8')); return Object.assign(feedState0_(), o || {}); } } catch (e) { console.warn('Publisher state unreadable; starting again (it only costs re-hashing): ' + e.message); }
  return feedState0_();
}
function feedStateWrite_(ex, st) {
  var text = JSON.stringify(st), it = ex.getFilesByName(FEED_STATE_FILE_);
  while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; f.setContent(text); return; }
  ex.createFile(FEED_STATE_FILE_, text, 'application/json');
}
/** The counters in Script Properties (4.1). A value holds 9 KB, and generationSequence gains a key per selection ever published, so past
 * 8,000 characters only epoch, fence and catalogSequence stay there: the journal (a Drive file, no such limit), each selection's generation
 * folders and its current.json still give every sequence back (4.6 recovery takes the max of all of them). */
function feedSetCounters_(c) {
  var v = Core.engineMaxMerge(c, {});
  if (JSON.stringify(v).length > FEED_DIRTY_MAX_) v = { epoch: v.epoch, fence: v.fence, catalogSequence: v.catalogSequence, generationSequence: {}, graphicsCatalogSequence: v.graphicsCatalogSequence, videosSequence: v.videosSequence };
  feedSet_(FEED_P_.counters, v);
}
function feedLocked_(fn) { var lk = dbLock_(); try { return fn(); } finally { lk.releaseLock(); } }

/* ---------------------------------------------------------------- the lease (4.2 step 1, 4.6a) */
function feedLeaseTake_(T, owner) {
  return feedLocked_(function () {
    var tree = feedMini_(T, ['feed.json', Core.ENGINE_JOURNAL]);
    var r = Core.engineLeaseTake({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), tree: tree }, { owner: owner, now: Date.now() });
    if (!r.ok) return null;
    feedFlush_(T, tree, r.st.tree); feedSetCounters_(r.st.props); feedSet_(FEED_P_.lease, r.st.lease);
    return r.lease;
  });
}
function feedRenew_(run) {
  if (Date.now() - run.renewed < FEED_RENEW_MS_) return;
  feedLocked_(function () {
    var r = Core.engineLeaseRenew({ lease: feedGet_(FEED_P_.lease) }, { owner: run.owner, fence: run.fence, now: Date.now() });
    if (!r.ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
    feedSet_(FEED_P_.lease, r.st.lease); run.renewed = Date.now();
  });
}
/** Done: the lease is free at once (it keeps its fence, so the next one goes up from it). Only if it is still ours. */
function feedRelease_(owner, fence) {
  try { feedLocked_(function () { var l = feedGet_(FEED_P_.lease); if (l && l.owner === owner && +l.fence === +fence) { l.expiresAt = 0; feedSet_(FEED_P_.lease, l); } }); } catch (e) { /* it expires in 5 minutes */ }
}
/** 4.2 step 4 / 4.6a: the next generationSequence of a selection, after checking owner and fence inside a short hold of the lock. The
 * recovery sees Script Properties, the journal, the selection's generation folders and its current.json, so a number is never reused. */
function feedReserve_(T, run, sel) {
  return feedLocked_(function () {
    var tree = feedMini_(T, [Core.ENGINE_JOURNAL, 'selections/' + sel + '/current.json']);
    T.gens(sel).forEach(function (g) { tree['selections/' + sel + '/generations/' + g + '/manifest.json'] = ''; });
    var before = Object.assign({}, tree);
    var r = Core.engineReserve({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), tree: tree }, { owner: run.owner, fence: run.fence, selectionId: sel });
    if (!r.ok) throw Object.assign(new Error(r.why === 'not the lease holder' ? 'Another run took over publishing.' : r.why), { lost: true });
    feedFlush_(T, before, r.st.tree); feedSetCounters_(r.st.props);
    return r.n;
  });
}

/* ---------------------------------------------------------------- pictures (3.2, 3.3, 3.5, 5.5) */
/** One Drive file as the contract needs it: a shortcut followed (originalDriveId = the target, viaShortcutId = the shortcut), or its problem. */
function feedMeta_(id) {
  var ask = { fields: 'id,mimeType,md5Checksum,size,modifiedTime,headRevisionId,trashed,shortcutDetails', supportsAllDrives: true };
  var miss = function (e) { return { problem: { code: 'MISSING_FILE', detail: /not ?found/i.test(String((e && e.message) || e)) ? 'not_found' : 'no_access' } }; };
  var f, via = null;
  try { f = Drive.Files.get(id, ask) || {}; } catch (e) { return miss(e); }
  if (String(f.mimeType || '') === 'application/vnd.google-apps.shortcut') {
    var t = f.shortcutDetails && f.shortcutDetails.targetId; if (!t) return { problem: { code: 'MISSING_FILE', detail: 'not_found' } };
    via = String(id);
    try { f = Drive.Files.get(String(t), ask) || {}; } catch (e2) { return miss(e2); }
  }
  if (f.trashed) return { problem: { code: 'MISSING_FILE', detail: 'trashed' } };
  var mime = String(f.mimeType || '');
  if (mime !== 'image/png' && mime !== 'image/jpeg') return { problem: Core.engineKindProblem(mime) };  // a deck (or a shortcut to one) is slides_deck_not_converted
  return { id: String(f.id || id), via: via, mime: mime, md5: String(f.md5Checksum || ''), size: Number(f.size) || 0, modifiedTime: String(f.modifiedTime || ''), headRevisionId: f.headRevisionId ? String(f.headRevisionId) : null };
}
/** The fast path (3.2): the ledger's md5, size and modifiedTime equal Drive's now (headRevisionId only when both have one), and it was
 * hashed within 7 days. */
function feedFast_(e, meta, nowMs) {
  return !!(e && e.sha256 && meta.md5 && e.md5 === meta.md5 && +e.size === +meta.size && e.modifiedTime === meta.modifiedTime &&
    (!(e.headRevisionId && meta.headRevisionId) || e.headRevisionId === meta.headRevisionId) && nowMs - (+e.verifiedAt || 0) < FEED_STALE_MS_);
}
/** The slow path: download, SHA-256 (Utilities.computeDigest), the header check (3.5), the ledger. A file whose md5 changed while it was
 * read is "changed during export" (4.2 step 3): null, and the selection waits for the next run. */
function feedHash_(meta, L, nowMs, run) {
  var blob = DriveApp.getFileById(meta.id).getBlob(), raw = blob.getBytes();
  if (meta.md5 && feedHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw)) !== meta.md5) return null;
  var n = Math.min(raw.length, 262144), head = new Array(n); for (var i = 0; i < n; i++) head[i] = raw[i] & 255;
  var info = Core.engineImageInfo(head);
  if (info.problem && info.problem.detail === 'not_png_or_jpeg' && n < raw.length) { head = new Array(raw.length); for (var j = 0; j < raw.length; j++) head[j] = raw[j] & 255; info = Core.engineImageInfo(head); }
  if (!info.problem) info = Core.engineSized({ mimeType: info.mimeType, width: info.width, height: info.height, byteLength: raw.length });
  var e = { md5: meta.md5, size: meta.size, modifiedTime: meta.modifiedTime, headRevisionId: meta.headRevisionId, sha256: feedHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw)),
    verifiedAt: nowMs, checkedAt: nowMs };
  if (info.problem) e.problem = info.problem;
  else { e.mimeType = info.mimeType; e.width = info.width; e.height = info.height; e.byteLength = raw.length; }
  L[meta.id] = e; run.slow++; run.blobs[e.sha256] = blob;
  return e;
}
/** The ledger's entry for a row's Drive ID: the picture's own, through a shortcut's note ({ target }), or a file with a problem
 * ({ metaProblem }, so the scan notices when it is fixed: restored from the trash, say). */
function feedLedgerOf_(L, id) { var e = L[id]; return e && e.target ? L[e.target] || null : e || null; }
/** One selection's asset table for Core.engineManifest. → { table } or { abandon: true }. */
function feedAssetsFor_(sel, L, nowMs, run) {
  var table = {};
  for (var i = 0; i < sel.rows.length; i++) {
    var r = sel.rows[i]; if (!r.driveId || table[r.driveId]) continue;
    var meta = feedMeta_(r.driveId);
    if (meta.problem) { table[r.driveId] = { problem: meta.problem }; L[r.driveId] = { metaProblem: meta.problem, checkedAt: nowMs }; continue; }
    if (meta.via) L[meta.via] = { target: meta.id, checkedAt: nowMs };
    var e = L[meta.id];
    if (!feedFast_(e, meta, nowMs)) { e = feedHash_(meta, L, nowMs, run); if (!e) return { abandon: true }; }
    e.checkedAt = nowMs;
    table[r.driveId] = e.problem ? { problem: e.problem } : { originalDriveId: meta.id, viaShortcutId: meta.via, sourceRevision: { md5: e.md5 || null, size: +e.size, modifiedTime: e.modifiedTime || null, headRevisionId: e.headRevisionId || null },
      mimeType: e.mimeType, byteLength: e.byteLength, sha256: e.sha256, width: e.width, height: e.height };
  }
  return { table: table };
}
/** 3.3: before a manifest names assets/<sha>.<ext>, exactly one live file of that name whose size and md5 are right. A wrong copy or a
 * second file of the name goes to Drive's trash (one per short hold of the lock, after the lease check, 4.6a), and a fresh copy is
 * written (not destructive: outside the lock) and checked again. */
function feedAssetEnsure_(T, run, a, md5) {
  var name = a.deliveryPath.slice('assets/'.length), dir = T.dir('assets', true);
  var look = function () {
    var it = dir.getFilesByName(name), good = null, bad = [];
    while (it.hasNext()) {
      var f = it.next(); if (importsTrashed_(f)) continue;
      var m = null; try { m = Drive.Files.get(f.getId(), { fields: 'md5Checksum,size', supportsAllDrives: true }); } catch (e) { m = null; }
      if (!good && m && String(m.md5Checksum || '') === md5 && +m.size === +a.byteLength) good = f; else bad.push(f);
    }
    return { good: good, bad: bad };
  };
  var seen = look();
  seen.bad.forEach(function (f) {
    feedLocked_(function () {
      var r = Core.engineRepairAsset({ lease: feedGet_(FEED_P_.lease), tree: { 'assets/x': 1 } }, { owner: run.owner, fence: run.fence, path: 'assets/x' });  // the owner and fence check (4.6a); Drive's trash below
      if (!r.ok) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
      f.setTrashed(true); run.repaired++;
    });
  });
  if (seen.good) return;
  var blob = run.blobs[a.sha256] || DriveApp.getFileById(a.originalDriveId).getBlob();
  dir.createFile(blob.copyBlob().setName(name)); run.assets++;
  if (!look().good) throw new Error('The copy of ' + name + ' in To Engine › assets didn’t check out; the next run tries again.');
}
/** Pictures replaced in Drive without the app (Drive keeps the file, so the Sheet doesn't change): asked again every 10 minutes for
 * events in the next week and every hour for the rest, at most 40 files a run. → { <selectionId>: true } to publish again. */
function feedDriveScan_(flat, L, nowMs, today, run) {
  var due = [], seen = {}, out = {}, week = Core.addDays(today, 7);
  flat.forEach(function (x) {
    var soon = String(x.s.event.eventDate || '') >= today && String(x.s.event.eventDate || '') <= week, age = soon ? 600000 : 3600000;
    x.s.rows.forEach(function (r) { if (!r.driveId || seen[r.driveId]) return; seen[r.driveId] = 1;
      var e = L[r.driveId];
      if (e && nowMs - (+e.checkedAt || 0) >= age) due.push({ id: r.driveId, at: +e.checkedAt || 0 }); });
  });
  due.sort(function (a, b) { return a.at - b.at; }).slice(0, FEED_SCAN_MAX_).forEach(function (d) {
    var meta = feedMeta_(d.id), was = L[d.id], same;
    if (was && was.metaProblem) same = !!meta.problem && meta.problem.code === was.metaProblem.code && meta.problem.detail === was.metaProblem.detail;
    else same = !meta.problem && (!was.target || was.target === meta.id) && feedFast_(feedLedgerOf_(L, d.id), meta, nowMs);
    if (same) { was.checkedAt = nowMs; var t = feedLedgerOf_(L, d.id); if (t) t.checkedAt = nowMs; return; }
    run.scanned++;
    flat.forEach(function (x) { if (x.s.rows.some(function (r) { return r.driveId === d.id; })) out[x.s.selectionId] = true; });
  });
  return out;
}

/* ---------------------------------------------------------------- one run */
/** Q-069: the paired machines (Pair… on a Playback machine row, or the stadium PC paired before Q-039), each with engine: it has sent an
 * Engine heartbeat. The Engine Reports tab is read only when some machine holds a key. */
function feedPairedMachines_() {
  var keys = feedKeys_(), pcs = feedPcs_().filter(function (x) { return x.mode === 'B' && keys[x.id]; }); if (!pcs.length) return [];
  var heard = Core.engineHeardIds(feedRptRows_());
  return pcs.map(function (x) { return { id: x.id, board: String(x.board || ''), engine: heard.indexOf(x.id) >= 0 }; });
}
/** Q-069: the boards the Engine is sent (Core.engineServedBoards; null = every board). */
function feedEngineBoards_(M) { return Core.engineServedBoards(M, feedPairedMachines_()); }
/** Q-073 part 7 (catalog version 2, section 5): what each paired machine's capabilities file says it reads, kept by feedReadReports_ in
 * Script Properties (PR_FEED_CAPS { <installationId>: { keyId, catalogs, mod } }); only a file signed with the machine's current pairing counts. */
var FEED_CAPS_ = 'PR_FEED_CAPS', FEED_CAPS_FILE_ = 'capabilities.json';
function feedCatalogPlan_(M) {
  var keys = feedKeys_(), pcs = feedPcs_().filter(function (x) { return x.mode === 'B' && keys[x.id]; }), got = feedGet_(FEED_CAPS_) || {}, caps = {};
  pcs.forEach(function (x) { var c = got[x.id]; if (c && c.keyId === keys[x.id].keyId) caps[x.id] = c.catalogs || []; });
  return Core.engineCatalogPlan(M, pcs.map(function (x) { return { id: x.id, board: String(x.board || '') }; }), caps);
}
/** Q-073 part 7: read one machine's capabilities file when it changed (checked against its pairing key; a file that fails is ignored). */
function feedCapsRead_(leaf, pc, key) {
  var it = leaf.getFilesByName(FEED_CAPS_FILE_), f = null; while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) { f = x; break; } }
  var all = feedGet_(FEED_CAPS_) || {}, was = all[pc.id] || null;
  if (!f) { if (was) { delete all[pc.id]; feedSet_(FEED_CAPS_, all); } return; }
  var mod = String(f.getLastUpdated().getTime()) + '|' + key.keyId + '|2';  // 2: read once more for its graphics member
  if (was && (was.mod === mod || was.badMod === mod)) return;
  var r = f.getSize() > 4096 ? { ok: false, why: 'over 4,096 bytes' } : Core.engineCapsRead(f.getBlob().getDataAsString('UTF-8'), { installationId: pc.id, key: { keyId: key.keyId, secret: Core.engineHexBytes(key.hex) } });
  if (!r.ok) { console.warn('Engine capabilities file ignored (' + r.why + ').'); all[pc.id] = Object.assign({}, was || { keyId: '', catalogs: [] }, { badMod: mod }); feedSet_(FEED_CAPS_, all); return; }
  all[pc.id] = { keyId: key.keyId, catalogs: r.catalogs, mod: mod }; if (r.graphics) all[pc.id].graphics = r.graphics; feedSet_(FEED_CAPS_, all);
}
function feedModel_(db, nowLocal) {
  var S = Core.settingsMap(db), M = Core.buildModel(db, { year: S['Active School Year'], now: nowLocal.slice(0, 16) });
  var plan = feedCatalogPlan_(M), sels = Core.engineSelections(M, { localOf: feedLocalOf_, boards: plan.version >= 2 ? null : feedEngineBoards_(M), plan: plan });
  var flat = []; sels.events.forEach(function (e) { e.selections.forEach(function (s) { flat.push({ eventKey: e.eventKey, s: s, catalogEvent: e.event }); }); });
  return { S: S, M: M, sels: sels, flat: flat, plan: plan };
}
/** Publish what changed. o: { why: 'timed' | 'save' | 'now' | 'reset' }. Never throws for a busy lease or a Drive hiccup: the result says. */
function feedRun_(o) {
  o = o || {};
  var t0 = Date.now(), stopFrom = +o.t0 || t0, db = dbReadAll_(), S = Core.settingsMap(db);  // R-176 part 3b: o.t0 = the timed job's start, so linked decks and the publish share its time
  if (!Core.feedOn(S)) return { off: true };
  if (!feedService_()) return { ok: false, message: FEED_NO_SERVICE_ };
  var F = feedFolders_(S); if (!F) return { ok: false, gone: true, message: 'The exchange folder is gone (trashed or deleted). Make it again in Settings › General › Playback Systems.' };
  var T = feedTree_(F.to), owner = Utilities.getUuid(), lease = feedLeaseTake_(T, owner);
  var nowLocal = dbNow_(), today = nowLocal.slice(0, 10);
  if (!lease) { var b = feedGet_(FEED_P_.busy) || {}; b = { day: today, n: (b.day === today ? +b.n || 0 : 0) + 1 }; feedSet_(FEED_P_.busy, b); return { ok: true, busy: true, message: 'Another run is publishing; this one waited for the next.' }; }
  var run = { owner: owner, fence: lease.fence, renewed: Date.now(), slow: 0, assets: 0, repaired: 0, scanned: 0, abandoned: 0, blobs: {}, lockMs: 0, written: 0 };
  var st = feedStateRead_(F.exchange), out = { ok: true };
  try {
    var feed = JSON.parse(T.read('feed.json') || 'null'); if (!feed) throw new Error('To Engine has no feed.json.');
    var epoch = +feed.epoch, feedId = String(feed.feedId), nowMs = Date.now(), X = feedModel_(db, nowLocal), year = X.sels.schoolYear;
    var ctx = function (seq) { return { feedId: feedId, epoch: epoch, generationSequence: seq, generatedAt: feedIso_(Date.now()), assets: run.table }; };
    // The cache keeps only this year's and this epoch's selections; an event over 14 days ago is left out, never tombstoned (5.4).
    Object.keys(st.entries).forEach(function (id) { var e = st.entries[id]; if (!e || e.year !== year || +e.epoch !== epoch || X.sels.omitted.indexOf(e.eventKey) >= 0) delete st.entries[id]; });
    st.tombs = (st.tombs || []).filter(function (t) { return t && t.year === year && +t.epoch === epoch && Core.addDays(String(t.removedAt).slice(0, 10), 14) + String(t.removedAt).slice(10, 16) > nowLocal.slice(0, 16); });
    var D0 = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 }, captured = Object.assign({}, D0.dirty), all = Object.prototype.hasOwnProperty.call(captured, '*');
    var changedInDrive = feedDriveScan_(X.flat, st.ledger, nowMs, today, run), live = {}, tokens = {};
    X.flat.forEach(function (x) { live[x.s.selectionId] = x; tokens[x.s.selectionId] = Core.engineSourceToken(x.s); });
    // What to publish: a changed source token (the source scan, 4.2), a dirty event, a picture changed in Drive, or a selection never
    // committed. Upcoming events first, so a cut-short run (4 minutes) does the games that matter.
    var todo = X.flat.filter(function (x) { var id = x.s.selectionId, e = st.entries[id]; return all || captured[x.eventKey] || changedInDrive[id] || !e || e.token !== tokens[id]; });
    var nowKey = nowLocal.slice(0, 16), done = function (x) { var ev = X.M.eventByKey[x.eventKey]; return ev && Core.engineFinish(ev) && Core.engineFinish(ev) <= nowKey; };
    todo.sort(function (a, b) { return (done(a) ? 1 : 0) - (done(b) ? 1 : 0); });
    var cands = [], probes = {}, stopped = false, abandonedEv = {};
    for (var i = 0; i < todo.length; i++) {
      var x = todo[i], id = x.s.selectionId;
      if (Date.now() - stopFrom > FEED_STOP_MS_) { stopped = true; break; }  // 4.2 step 3: the rest stay dirty for the next run
      feedRenew_(run);
      var A = feedAssetsFor_(x.s, st.ledger, nowMs, run);
      if (A.abandon) { run.abandoned++; abandonedEv[x.eventKey] = 1; continue; }
      run.table = A.table;
      var cur = JSON.parse(T.read('selections/' + id + '/current.json') || 'null'), probe = Core.engineManifest(x.s, ctx(1));
      if (cur && +cur.epoch === epoch && cur.manifestState !== 'removed' && !Core.engineChanged(cur, probe)) {
        probes[id] = { entry: Core.engineCatalogEntry(Object.assign({}, probe, { generation: cur.generation, generationSequence: cur.generationSequence }), cur.manifestSha256), m: probe };
        cands.push({ selectionId: id, eventKey: x.eventKey, token: tokens[id], unchanged: true });
        continue;
      }
      probe.assets.forEach(function (a) { feedAssetEnsure_(T, run, a, a.sourceRevision.md5); });
      var m = Core.engineManifest(x.s, ctx(feedReserve_(T, run, id))), text = Core.engineJson(m);
      T.create(Core.engineManifestPath(id, m.generation), text);
      cands.push({ selectionId: id, eventKey: x.eventKey, token: tokens[id], manifest: m, text: text });
    }
    // A selection that is gone (a button deleted or renamed, a season button that stopped fitting): a removed generation, listed 14 days.
    if (!stopped) Object.keys(st.entries).forEach(function (id) {
      var e = st.entries[id]; if (live[id] || !e || e.state === 'removed') return;
      feedRenew_(run);
      var cur = JSON.parse(T.read('selections/' + id + '/current.json') || 'null'), prev = cur ? JSON.parse(T.read(cur.manifestPath) || 'null') : null;
      if (!prev) { delete st.entries[id]; return; }
      var tm = Core.engineTombstone(prev, ctx(feedReserve_(T, run, id))), tt = Core.engineJson(tm);
      T.create(Core.engineManifestPath(id, tm.generation), tt);
      tokens[id] = 'removed';
      cands.push({ selectionId: id, eventKey: e.eventKey, token: 'removed', manifest: tm, text: tt, tomb: { eventKey: e.eventKey, event: e.catalogEvent || null, removedAt: nowLocal.slice(0, 16), year: year, epoch: epoch } });
    });
    // Graphics (gas/Graphics.gs), after the media: a problem there never holds the media back.
    var G = null;
    if (!stopped) try { G = graphicsPlan_(X, st, epoch, nowLocal); if (G) graphicsPrepare_(T, run, G, feedId, function () { return Date.now() - stopFrom > FEED_STOP_MS_; }); }
    catch (e) { if (e && e.lost) throw e; G = null; console.warn('Graphics weren’t prepared (the next run tries again): ' + ((e && e.message) || e)); }
    // Nothing to publish and the event list would be the same: no commit, so a quiet minute never holds the lock for a Sheet read.
    // Dirty marks with nothing held back still clear, by their captured versions, in a short hold.
    // The cache follows what is on Drive: written decks, checked-and-unchanged ones (their tokens), tombstones.
    var cacheFrom = function (wrote, dropIds) {
      cands.forEach(function (c) {
        if (dropIds[c.selectionId]) return;
        var x = live[c.selectionId];
        if (c.tomb) { if (!wrote[c.selectionId]) return; delete st.entries[c.selectionId]; st.tombs.push(Object.assign({}, c.tomb, { entry: Core.engineCatalogEntry(c.manifest, Core.engineSha256(c.text)) })); return; }
        var m = c.unchanged ? probes[c.selectionId].m : c.manifest, entry = c.unchanged ? probes[c.selectionId].entry : wrote[c.selectionId] ? Core.engineCatalogEntry(c.manifest, Core.engineSha256(c.text)) : null;
        if (!entry || !x) return;
        if (wrote[c.selectionId]) feedGenAdd_(st, entry);  // R-176 part 2 (R5): what this feed published
        var was = st.entries[c.selectionId], since = wrote[c.selectionId] ? { generationSequence: +entry.generationSequence, at: Date.now() } : was && was.since && +was.since.generationSequence === +entry.generationSequence ? was.since : null;
        st.entries[c.selectionId] = { since: since, entry: entry, token: c.token, eventKey: c.eventKey, year: year, epoch: epoch, state: m.manifestState, label: x.s.button.displayLabel, board: x.s.board.displayName || '',
          eventName: x.catalogEvent.displayName, date: x.catalogEvent.eventDate, problems: Core.engineProblemSummary(m), catalogEvent: x.catalogEvent };
      });
    };
    if (!cands.some(function (c) { return !c.unchanged; }) && !stopped && !run.abandoned) cacheFrom({}, {});
    if (!cands.some(function (c) { return !c.unchanged; }) && !stopped && !run.abandoned && feedCatalogSame_(T, X, st, feedId, epoch, nowLocal) && feedSendNowQuiet_(T, Date.now()) && (!G || graphicsQuiet_(T, G, feedId, nowLocal))) {
      if (G) st.graphics = graphicsNext_(G, {}, nowLocal);
      feedLocked_(function () {
        var D = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 }, cl = Core.engineClearDirty({ dirty: D.dirty, dirtyCounter: D.dirtyCounter }, captured, Object.keys(captured));
        feedSet_(FEED_P_.dirty, { dirty: cl.st.dirty, dirtyCounter: cl.st.dirtyCounter });
      });
      out = { ok: true, published: 0, catalogSequence: null, dropped: 0, abandoned: 0, stopped: false, cadence: Core.engineCadence(X.M, X.sels, nowLocal), message: 'Nothing changed since the last publish.' };
      return out;
    }
    // 4.2 step 5: the fenced commit, inside one hold of the script lock.
    var lk0 = Date.now(), commit = feedLocked_(function () {
      var X2 = feedModel_(dbReadAll_(), dbNow_()), tok2 = {};
      X2.flat.forEach(function (x) { tok2[x.s.selectionId] = Core.engineSourceToken(x.s); });
      cands.forEach(function (c) { if (c.tomb && !tok2[c.selectionId]) tok2[c.selectionId] = 'removed'; });
      var D = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 };
      var paths = ['feed.json', Core.ENGINE_JOURNAL, 'catalog.json', Core.ENGINE_SEND_NOW_FILE];
      cands.forEach(function (c) { paths.push('selections/' + c.selectionId + '/current.json'); });
      var tree = feedMini_(T, paths);
      cands.forEach(function (c) { if (c.manifest) tree[Core.engineManifestPath(c.selectionId, c.manifest.generation)] = c.text; });
      var before = Object.assign({}, tree), catErr = '';
      // An event with a deck held back (abandoned, or left for the next run by the 4-minute stop) keeps its mark (4.3): the commit
      // only sees the marks of events with nothing held back; "every event" (*) only when nothing at all was.
      var left = {}; todo.forEach(function (x) { if (!cands.some(function (c) { return c.selectionId === x.s.selectionId; })) left[x.eventKey] = 1; });
      var held = function (k) { return k === '*' ? stopped || !!run.abandoned : !!(abandonedEv[k] || left[k]); };
      var okCap = {}; Object.keys(captured).forEach(function (k) { if (!held(k)) okCap[k] = captured[k]; });
      var r = Core.engineCommit({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), dirty: D.dirty, dirtyCounter: D.dirtyCounter, tree: tree }, {
        owner: run.owner, fence: run.fence, epoch: epoch, candidates: cands, tokens: tok2, captured: okCap,
        catalog: function (fresh) {
          var merged = {};
          X2.flat.forEach(function (x) { var id = x.s.selectionId, e = st.entries[id];
            var en = fresh[id] || (probes[id] && probes[id].entry) || (e && e.state !== 'removed' ? e.entry : null); if (en) merged[id] = en; });
          var tombs = st.tombs.slice();
          cands.forEach(function (c) { if (c.tomb && fresh[c.selectionId]) tombs.push(Object.assign({}, c.tomb, { entry: fresh[c.selectionId] })); });
          try { return Core.engineCatalog(X2.sels, { feedId: feedId, epoch: epoch, catalogSequence: 1, generatedAt: feedIso_(Date.now()), sourceVersion: APP_VERSION, entries: merged, tombstones: tombs, now: dbNow_().slice(0, 16), plan: X2.plan,
            leftOut: function (n) { if (n) console.log('Event feed: ' + n + ' event media entr' + (n === 1 ? 'y' : 'ies') + ' left out of the catalog (made under another board; Q-068).'); } }); }
          catch (e) { catErr = e.message; return null; }  // 5.6: over a bound, the previous catalog stays
        } });
      if (!r.ok) return { ok: false, why: r.why };
      var snMs = Date.now(), sn = feedSendNowText_(r.st.tree['catalog.json'] || null, r.st.tree[Core.ENGINE_SEND_NOW_FILE] || null, snMs);
      if (sn !== null) r.st.tree[Core.ENGINE_SEND_NOW_FILE] = sn;
      var snNew = feedSendNowMarks_(r.st.tree[Core.ENGINE_SEND_NOW_FILE] || null);
      feedSet_(FEED_P_SNMARKS_, Math.max(snNew, feedSendNowMarks_(before[Core.ENGINE_SEND_NOW_FILE] || null)));
      feedFlush_(T, before, r.st.tree); feedSetCounters_(r.st.props);
      feedSet_(FEED_P_SNMARKS_, snNew);
      feedSendNowPrune_(r.st.tree['catalog.json'] || null, snMs);
      // The graphics after the media is out, so an error or a stop here leaves the media published.
      var gr = G && graphicsCommit_(T, G, st, r.st, X2, run, feedId, nowLocal);
      if (gr) {
        try { feedFlush_(T, Object.assign({}, r.st.tree, gr.before), gr.st.tree); r.st.tree = gr.st.tree; }
        catch (e) { console.warn('Graphics weren’t published (the next run tries again): ' + ((e && e.message) || e)); gr = null; }
        if (gr) feedSetCounters_(gr.st.props);
      }
      // A dirty event with nothing held back (no selection dropped, abandoned or left for later) clears too, by its captured version:
      // an event with no decks, and "every event" (*) once a run got through them all.
      var dropped = {}; r.dropped.forEach(function (d) { dropped[d.eventKey] = 1; });
      var quiet = Object.keys(okCap).filter(function (k) { return k === '*' ? !r.dropped.length : !dropped[k]; });
      var cl = Core.engineClearDirty(r.st, okCap, quiet);
      feedSet_(FEED_P_.dirty, { dirty: cl.st.dirty, dirtyCounter: cl.st.dirtyCounter });
      return { ok: true, written: r.written, dropped: r.dropped, catalogSequence: r.catalogSequence, catErr: catErr, tree: r.st.tree, X2: X2, sendNow: sn !== null, graphics: gr };
    });
    run.lockMs = Date.now() - lk0;
    if (!commit.ok) throw Object.assign(new Error(commit.why === 'not the lease holder' ? 'Another run took over publishing.' : 'Couldn’t commit: ' + commit.why), { lost: true });
    var wrote = {}; commit.written.forEach(function (id) { wrote[id] = 1; });
    var dropIds = {}; commit.dropped.forEach(function (d) { dropIds[d.selectionId] = 1; });
    cacheFrom(wrote, dropIds);
    if (commit.graphics) st.graphics = graphicsNext_(G, commit.graphics.written, nowLocal);
    run.written = commit.written.length;
    feedGensKeep_(st);
    if (commit.written.length || commit.catalogSequence) st.published = { at: nowLocal.slice(0, 16), n: commit.written.length, catalogSequence: commit.catalogSequence || (st.published && st.published.catalogSequence) || null };
    out = { ok: true, published: commit.written.length, catalogSequence: commit.catalogSequence, dropped: commit.dropped.length, abandoned: run.abandoned, stopped: stopped, catalogError: commit.catErr, sendNow: commit.sendNow,
      cadence: Core.engineCadence(X.M, X.sels, nowLocal) };
    out.message = commit.catErr ? 'Published ' + Core.plural(out.published, 'deck') + ', but the event list stayed as it was: ' + commit.catErr + '.' :
      out.published ? 'Published ' + Core.plural(out.published, 'deck') + ' for the Engine.' : 'Nothing changed since the last publish.';
    if (commit.graphics && commit.graphics.n) { out.graphics = commit.graphics.n; out.message = (out.published || commit.catErr ? out.message + ' ' : '') + 'Published the graphics for ' + Core.plural(out.graphics, 'game') + '.'; }
    if (stopped || (G && G.stopped)) out.message += ' The rest go out on the next run.';
  } catch (e) {
    out = { ok: false, message: (e && e.lost ? '' : 'Couldn’t publish: ') + String((e && e.message) || e) };
    console.warn('Event feed: ' + out.message);
  } finally {
    // The videos last (gas/Videos.gs): a long copy never holds the pictures or the graphics back.
    if (out.ok && X) try {
      var V = videosRun_(T, run, X, st, { feedId: feedId, epoch: epoch, today: today, late: function (ms) { return Date.now() - stopFrom > ms; } });
      if (V && V.published) { out.videos = true; out.message = (out.published || out.graphics || out.catalogError || out.stopped ? out.message + ' ' : '') + 'Published the list of videos.'; }
      if (V && V.waiting) out.message += ' Some videos are still being copied.';
    } catch (e) { console.warn('Videos: ' + ((e && e.message) || e)); }
    feedRelease_(run.owner, run.fence);
    var L = Function('return this')().__PRU_LOADED || null, loadMs = o.why === 'timed' && L ? (+L.readMs || 0) + (+L.runMs || 0) : 0;
    st.health = Core.engineHealthAdd(st.health || {}, { at: nowLocal, ms: Date.now() - t0, abandoned: run.abandoned, assets: run.assets, slow: run.slow, lockMs: run.lockMs, loadMs: loadMs, error: !out.ok });
    st.last = { at: nowLocal.slice(0, 16), why: String(o.why || ''), ok: !!out.ok, message: out.message || '' };
    var hu = Core.engineHeldUntil(st.entries); if (hu !== (+feedGet_(FEED_P_HELD_) || 0)) feedSet_(FEED_P_HELD_, hu || null);
    try { feedStateWrite_(F.exchange, st); } catch (e) { console.warn('Publisher state not saved (the next run re-checks): ' + e.message); }
  }
  return out;
}

/** Would the catalog built now from the committed entries be the one on Drive (apart from its sequence and time)? A tombstone that
 * aged out or an event that went past 14 days changes it; so does a missing catalog.json. */
function feedCatalogSame_(T, X, st, feedId, epoch, nowLocal) {
  var prev = JSON.parse(T.read('catalog.json') || 'null'); if (!prev || +prev.epoch !== +epoch) return false;
  var merged = {};
  X.flat.forEach(function (x) { var e = st.entries[x.s.selectionId]; if (e && e.state !== 'removed') merged[x.s.selectionId] = e.entry; });
  var doc; try { doc = Core.engineCatalog(X.sels, { feedId: feedId, epoch: epoch, catalogSequence: 1, generatedAt: feedIso_(Date.now()), sourceVersion: APP_VERSION, entries: merged, tombstones: st.tombs, now: nowLocal.slice(0, 16), plan: X.plan }); } catch (e) { return true; }  // over a bound: the previous catalog stays either way
  var bare = function (d) { var c = Object.assign({}, d); delete c.catalogSequence; delete c.generatedAt; return Core.engineJcs(c); };
  try { return bare(prev) === bare(doc); } catch (e) { return false; }
}

// ADR: docs/adr/engine-send-now.md
var FEED_P_SENDNOW_ = 'PR_FEED_SENDNOW', FEED_P_SNMARKS_ = 'PR_FEED_SENDNOW_MARKS', FEED_P_HELD_ = 'PR_FEED_HELD', FEED_SENDNOW_BYTES_ = 8000;
function feedJsonOr_(text) { try { return text ? JSON.parse(text) : null; } catch (e) { return null; } }
function feedSendNowText_(catText, prevText, nowMs) {
  var cat = feedJsonOr_(catText); if (!cat) return null;
  var doc = Core.engineSendNow(cat, feedGet_(FEED_P_SENDNOW_) || {}, feedInstantOf_(nowMs), nowMs), prev = feedJsonOr_(prevText);
  if (!prev && !doc.marks.length) return null;
  var bare = function (d) { var c = Object.assign({}, d); delete c.generatedAt; return JSON.stringify(c); };
  return prev && bare(prev) === bare(doc) ? null : Core.engineJson(doc);
}
function feedSendNowMarks_(text) { var d = feedJsonOr_(text); return d && d.marks ? d.marks.length : 0; }
function feedSendNowQuiet_(T, nowMs) {
  var n = feedGet_(FEED_P_SNMARKS_);
  if (!feedGet_(FEED_P_SENDNOW_) && n !== null && !(+n > 0)) return true;
  var prev = T.read(Core.ENGINE_SEND_NOW_FILE), quiet = feedSendNowText_(T.read('catalog.json'), prev, nowMs) === null;
  if (quiet && n === null) feedSet_(FEED_P_SNMARKS_, feedSendNowMarks_(prev));
  return quiet;
}
function feedSendNowPrune_(catText, nowMs) {
  var cur = feedGet_(FEED_P_SENDNOW_); if (!cur) return;
  var keep = Core.engineSendNowKeep(cur, feedJsonOr_(catText), nowMs);
  if (Object.keys(keep).length !== Object.keys(cur).length) feedSet_(FEED_P_SENDNOW_, Object.keys(keep).length ? keep : null);
}
function feedEngineHeld_(F, nowMs) {
  if (!(+nowMs < (+feedGet_(FEED_P_HELD_) || 0))) return [];
  try {
    var cat = feedJsonOr_(feedTree_(F.to).read('catalog.json')), st = feedStateRead_(F.exchange), since = {};
    Object.keys(st.entries || {}).forEach(function (id) { var e = st.entries[id]; if (e && e.since) since[id] = e.since; });
    return Core.engineHeld(cat, since, feedGet_(FEED_P_SENDNOW_) || {}, nowMs);
  } catch (e) { console.warn('Engine waiting media not read: ' + e.message); return null; }
}
function apiEngineHold(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('There is no exchange folder.');
  var ek = String(p.eventKey || ''), sid = String(p.selectionId || ''), gs = +p.generationSequence || 0, k = ek + '|' + sid, nowMs = Date.now(), send = p.send === true ? true : p.send === false ? false : null, until = '';
  var catRead = null; try { catRead = feedJsonOr_(feedTree_(F.to).read('catalog.json')); } catch (e) { if (send !== null) throw e; }
  if (send !== null) {
    var cat = catRead || {}, ce = (cat.events || []).filter(function (e) { return e.eventKey === ek; })[0], s = ce ? (ce.selections || []).filter(function (x) { return x.selectionId === sid; })[0] : null;
    if (!s || s.manifestState === 'removed') throw new Error('That media isn’t on the game for the Engine any more.');
    if (+s.generationSequence !== gs) throw new Error('A newer version of that media was published since. Look at Needs you again.');
    var w = Core.engineHoldWindow(ce);
    if (!w || nowMs >= w.to) throw new Error('That game is over, so the Engine takes it now.');
    if (nowMs < w.from) throw new Error('That game hasn’t started, so the Engine takes it now.');
    until = w.until;
  }
  var was = null, full = false;
  feedLocked_(function () {
    var raw = feedGet_(FEED_P_SENDNOW_) || {}, cur = Core.engineSendNowKeep(raw, catRead, nowMs); was = raw[k] || null;
    if (send === null) delete cur[k];
    else {
      var next = Object.assign({}, cur); next[k] = { at: feedInstantOf_(nowMs), generationSequence: gs, until: until, send: send };
      if (Object.keys(next).length > Core.ENGINE_SEND_NOW_PRESS_MAX || JSON.stringify(next).length > FEED_SENDNOW_BYTES_) full = true; else cur = next;
    }
    if (JSON.stringify(cur) !== JSON.stringify(raw)) feedSet_(FEED_P_SENDNOW_, Object.keys(cur).length ? cur : null);
  });
  if (full) throw new Error('Too many Send now and Wait until after presses are waiting for games on now (' + Core.ENGINE_SEND_NOW_PRESS_MAX + ' at most). The rest go on when each game ends.');
  var r = null;
  if (send === true || (send === null && was && was.send)) { try { r = feedRun_({ why: 'now' }); } catch (e) { r = null; } }
  return { sent: !!(r && r.ok && r.sendNow), engineHeld: feedEngineHeld_(F, Date.now()) };
}

/* ---------------------------------------------------------------- the timed job and its schedule (decision 4) */
/** The feed's trigger: every 1 or 15 minutes (0 = none). Returns true when it changed. */
function feedSchedule_(every) {
  var key = every ? String(every) : '', have = jobTriggers_('feed');
  if (key && have.length === 1 && weeklyProp_('PR_FEED_SCHED') === key) return false;
  if (!key && !have.length) { weeklySetProp_('PR_FEED_SCHED', null); return false; }
  var jobs = weeklyProp_('PR_TIMED_JOBS') || {};
  have.forEach(function (t) { var id = typeof t.getUniqueId === 'function' ? String(t.getUniqueId()) : ''; delete jobs[id]; ScriptApp.deleteTrigger(t); });
  if (key) { var t = ScriptApp.newTrigger('timedRun_').timeBased().everyMinutes(+every).create(); if (t && typeof t.getUniqueId === 'function') jobs[String(t.getUniqueId())] = 'feed'; }
  weeklySetProp_('PR_TIMED_JOBS', jobs); weeklySetProp_('PR_FEED_SCHED', key || null);
  return true;
}
/** TIMED_JOBS.feed: one run, then the schedule follows the day (every minute on a Board-event day, every 15 minutes otherwise). */
function feedTimed_() {
  var r, t0 = Date.now();
  try { deckLiveRun_(t0); } catch (e) { console.warn('Linked decks: ' + e.message); }  // R-176 part 3b (contract 10): before the publish, so a deck drawn again goes out in this run
  try { graphicsTimed_(t0); } catch (e) { console.warn('Graphics: ' + ((e && e.message) || e)); }  // before the publish, so a new version goes out in this run
  try { r = feedRun_({ why: 'timed', t0: t0 }); } catch (e) { console.warn('Event feed: ' + e.message); return; }
  try {
    if (r.off || r.gone) feedSchedule_(0);
    else if (r.cadence) { var every = +r.cadence.every; try { if (every > 10 && engUpdFastOn_()) every = 10; } catch (e) { /* the usual cadence */ } feedSchedule_(every); }  // Q-079: Fast looks for a new Engine build every 10 minutes
  } catch (e) { console.warn('Event feed schedule: ' + e.message); }
  if (!r.off && !r.gone) { try { feedBoardsRun_(Date.now()); } catch (e) { console.warn('Board lists: ' + e.message); } }  // Q-044: the board lists, before the reports that check against their journal
  if (!r.off && !r.gone) { try { feedReadReports_(); } catch (e) { console.warn('Engine reports: ' + e.message); } }  // R-176 part 2 (8.1): on the feed's schedule
  if (!r.off && !r.gone) { try { engUpdRunAll_({ t0: t0 }); } catch (e) { console.warn('Engine updates: ' + e.message); } }  // Q-079: after the reports, which carry the version each machine runs; Q-095: the courier's too
  if (!r.off && !r.gone) { try { sweepRun_({ t0: t0 }); } catch (e) { console.warn('Exchange clean-up: ' + e.message); } }  // Q-072: last, once a night (and once right after the update installs)
}

/* ---------------------------------------------------------------- the page's calls (Settings › General › Event feed) */
/** What the section shows. Read only; nothing in Drive changes. */
var FEED_SELS_MAX_ = 80;
function feedStatus_(S) {
  var on = Core.feedOn(S), F = String(S[Core.FEED_KEYS.folder] || '') ? feedFolders_(S) : null, out = { made: !!F, on: on && !!F, off: Core.bool(S[Core.FEED_KEYS.off]), service: feedService_(), viewers: [], problems: [], health: [], pcs: [] };
  if (String(S[Core.FEED_KEYS.folder] || '') && !F) out.gone = true;
  if (!F) return out;
  out.url = F.to.getUrl(); out.path = (function () { try { var p = F.exchange.getParents(); return (p.hasNext() ? p.next().getName() + ' › ' : '') + F.exchange.getName() + ' › ' + FEED_TO_; } catch (e) { return FEED_EXCHANGE_ + ' › ' + FEED_TO_; } })();
  try { out.viewers = F.to.getViewers().map(function (u) { return String(u.getEmail()); }).filter(Boolean).sort(); } catch (e) { out.viewers = []; }
  var st = feedStateRead_(F.exchange), today = dbNow_().slice(0, 10), year = String(S['Active School Year'] || '');
  out.last = st.last || null; out.published = st.published || null;
  var live = Object.keys(st.entries).map(function (k) { return st.entries[k]; }).filter(function (e) { return e && e.year === year && e.state !== 'removed'; });
  out.decks = live.length; out.events = Object.keys(live.reduce(function (a, e) { a[e.eventKey] = 1; return a; }, {})).length;
  out.complete = live.filter(function (e) { return e.state === 'complete'; }).length;
  out.problems = live.filter(function (e) { return e.state === 'incomplete' && String(e.date || '') >= today; })
    .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || String(a.label).localeCompare(String(b.label)); })
    .map(function (e) { return { event: e.eventKey, eventName: e.eventName, date: e.date, label: e.label, board: e.board, words: (e.problems || []).map(function (p) { return (p.n > 1 && p.code !== 'BOARD_UNRESOLVED' && p.code !== 'LIMIT_EXCEEDED' ? p.n + ' × ' : '') + p.words; }) }; });
  out.problems = out.problems.concat(((st.videos && st.videos.problems) || []).filter(function (p) { return String(p.date || '') >= today; }));  // gas/Videos.gs
  var busy = feedGet_(FEED_P_.busy) || {}, days = Object.assign({}, st.health || {});
  if (busy.day && days[busy.day]) days[busy.day] = Object.assign({}, days[busy.day], { busy: (+days[busy.day].busy || 0) + (+busy.n || 0) });
  out.health = Core.engineHealthRows(days, today);
  out.schedule = weeklyProp_('PR_FEED_SCHED') || '';
  // Q-039 (decision D): Library › Engine lists each deck from today on with what the Engine last said of it (the page never gets the tab)
  var cat = {}, ids = [];
  Object.keys(st.entries).forEach(function (id) { var e = st.entries[id]; if (!e || e.year !== year || e.state === 'removed') return; if (e.entry) cat[id] = +e.entry.generationSequence || 0; if (String(e.date || '') >= today) ids.push(id); });
  ids.sort(function (a, b) { var x = st.entries[a], y = st.entries[b]; return String(x.date).localeCompare(String(y.date)) || String(x.eventName).localeCompare(String(y.eventName)) || String(x.label).localeCompare(String(y.label)); });
  var RS = Core.engineReportStatus(feedRptRows_(), cat).sels;
  out.sels = ids.slice(0, FEED_SELS_MAX_).map(function (id) {
    var e = st.entries[id], x = RS[id];
    return { event: e.eventKey, eventName: e.eventName, date: e.date, label: e.label, board: e.board, state: e.state,
      engine: x ? { kind: x.kind, label: e.label, version: x.version, at: x.at, words: x.kind === 'preparation_failed' ? Core.engineFailureWords(x.code) : '', newer: x.newer } : null };
  });
  out.selsMore = Math.max(0, ids.length - FEED_SELS_MAX_);
  out.pcs = feedRptStatus_(F, feedPcLive_(F), st);  // R-176 part 2 (8.1, 8.5): the stadium PC's folders and the Engine's answers
  try { out.lists = feedBoardsStatus_(F, dbRead_(['Event Files', 'Board Buttons', 'Schools', 'Boards'])); } catch (e) { out.lists = null; }  // Q-044: the board lists
  out.old = sweepStatus_(F);  // Q-072: what the clean-up moved to Old exchange files
  return out;
}
function apiFeedStatus() { ownerOnly_(); return feedStatus_(Core.settingsMap(dbRead_(['Settings']))); }
/** R-176 part 2 (contract 8.0): what the Engine last said of each button of this year's decks, for the lines beside the Loaded ticks on an
 * event's Board tab and in Library › Board. Read only: the page gets the answers by event and button (Core.engineButtonStatus), never the
 * Engine Reports tab, and no tick changes. Nothing while the feed is off or no stadium PC is paired. */
function apiFeedButtons() {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), none = { on: false, paired: false, buttons: {} };
  if (!Core.feedOn(S)) return none;
  var keys = feedKeys_(); if (!Object.keys(keys).length) return { on: true, paired: false, buttons: {} };
  var F = feedFolders_(S); if (!F) return none;
  var st = feedStateRead_(F.exchange), year = String(S['Active School Year'] || ''), cat = {}, entries = {};
  Object.keys(st.entries || {}).forEach(function (id) { var e = st.entries[id]; if (e && e.entry && e.state !== 'removed' && e.year === year) { cat[id] = +e.entry.generationSequence || 0; entries[id] = e; } });
  return { on: true, paired: true, buttons: Core.engineButtonStatus(Core.engineReportStatus(feedRptRows_(), cat), entries) };
}
/** Make the exchange folder (or turn the feed back on): PiRaiders › PiRaiders Broadcast Exchange › To Engine with feed.json (a new feedId,
 * epoch 1), the timed job, and the two Settings rows. A copied workbook makes its own exchange (contract 4.1: a new feedId). Shares nothing. */
function apiFeedSetup(p) {
  ownerOnly_(); p = p || {};
  if (!feedService_()) throw new Error(FEED_NO_SERVICE_);
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S), made = false;
  if (!F) {
    var main = driveMainFolder_(S), dlx = dlFolder_(S, 'exchange', { 'private': true }), parent = dlx ? dlx.folder : main && !backupsShared_(main) ? main : DriveApp.getRootFolder();  // never inside a folder you shared  // Q-052: AppData
    var ex = parent.createFolder(FEED_EXCHANGE_), to = ex.createFolder(FEED_TO_);
    to.createFile('feed.json', Core.engineJson(Core.engineFeed(Utilities.getUuid(), 1, feedIso_(Date.now()))), 'application/json');
    [FEED_P_.lease, FEED_P_.counters, FEED_P_.dirty, FEED_P_.busy].forEach(function (k) { feedSet_(k, null); });  // a new feed starts its own counters
    F = { exchange: ex, to: to }; made = true;
  }
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S2 = Core.settingsMap(db), year = p.year || S2['Active School Year'];
    dbSetting_(db, Core.FEED_KEYS.folder, F.exchange.getId()); dbSetting_(db, Core.FEED_KEYS.off, '');
    dbSetting_(db, 'Data Revision', (Number(S2['Data Revision']) || 1) + 1);
    dbWrite_(db, ['Settings']);
    var D = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 }, mk = Core.engineMarkDirty(D, ['*']).st;
    feedSet_(FEED_P_.dirty, { dirty: mk.dirty, dirtyCounter: mk.dirtyCounter });
    var out = Object.assign(viewFor_(db, year), { message: made ? 'Made ' + FEED_EXCHANGE_ + ' › ' + FEED_TO_ + '. Nothing is shared yet.' : 'The event feed is on again.' }), S3 = Core.settingsMap(db);
  } finally { lock.releaseLock(); }
  feedSchedule_(15);  // Drive and triggers after the lock (a save never waits on them)
  out.feed = feedStatus_(S3);
  return out;
}
/** Publish now (the page asks right after a save that changed board work, and from the section's button). */
function apiFeedPublish(p) {
  ownerOnly_();
  var r = feedRun_({ why: (p && p.why) === 'save' ? 'save' : 'now' });
  if (r.cadence) { try { feedSchedule_(r.cadence.every); } catch (e) { /* the timed run fixes it */ } }
  r.feed = feedStatus_(Core.settingsMap(dbRead_(['Settings'])));
  return r;
}
/** Turn off: the timed job stops and nothing more is published; the folder and its files stay, so the Engine keeps its last good decks. */
function apiFeedOff(p) {
  ownerOnly_(); p = p || {};
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
    dbSetting_(db, Core.FEED_KEYS.off, 'TRUE'); dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
    dbWrite_(db, ['Settings']);
    var out = Object.assign(viewFor_(db, year), { message: 'The event feed is off. The Engine keeps the decks it has.' }), S3 = Core.settingsMap(db);
  } finally { lock.releaseLock(); }
  feedSchedule_(0);
  out.feed = feedStatus_(S3);
  return out;
}
/** Decision 6: his press shares To Engine (never the exchange folder) with one account, as a viewer, without Google's email. Never a
 * student's or an applicant's address. */
function apiFeedShare(p) {
  ownerOnly_(); p = p || {};
  var email = feedPcEmail_(p.email), S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('Make the exchange folder first.');
  if (email === feedMe_()) return { feed: feedStatus_(S), message: 'To Engine is already in your Drive, so there is nothing to share. The stadium PC sees it when it signs in with your account.' };
  var done = false;
  if (feedService_() && Drive.Permissions && typeof Drive.Permissions.create === 'function') {
    try { Drive.Permissions.create({ role: 'reader', type: 'user', emailAddress: email }, F.to.getId(), { sendNotificationEmail: false, supportsAllDrives: true }); done = true; } catch (e) { console.warn('Share through Drive’s service failed; trying DriveApp: ' + e.message); }
  }
  if (!done) F.to.addViewer(email);
  return { feed: feedStatus_(S), message: 'Shared To Engine with ' + email + ' (view only). On the PC, add a shortcut to it in Drive, then mark it Available offline.' };
}
/* ---------------------------------------------------------------- R-176 part 2 (contract 8.1, 8.3): the stadium PC's folder
 * Add the stadium PC… makes PiRaiders Broadcast Exchange › From Engine › <installationId> › reports and shares the <installationId> folder
 * (the leaf) with the PC's account as Editor, on his press (decision 6). Check the stadium PC's folder lists what is in it and runs mode A's
 * folder checks (8.2), reading only Drive's metadata, never a file's content. Nothing reads reports yet: ingestion waits for the upload test.
 * The installations are kept in PR_FEED_PCS { list: [{ id, email, leafId, at }] } (Script Properties: the Sheet is not changed). */
var FEED_FROM_ = 'From Engine', FEED_REPORTS_ = 'reports', FEED_PCS_ = 'PR_FEED_PCS';
/** His own account (the one the script runs as), lower case; '' when Google won't say. */
function feedMe_() { try { return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; } }
/** The stadium PC's account as typed, checked: an address, and never a student's or an applicant's. His own account is accepted first
 * (Q-020: the PC signs in with it; his own test row on Students must not refuse it). */
function feedPcEmail_(raw) {
  var email = String(raw || '').trim().toLowerCase();
  if (!Core.EMAIL_OK.test(email)) throw new Error('Type the stadium PC’s Google account, like name@ and your district’s domain.');
  if (email === feedMe_()) return email;
  var db = dbRead_(['Students', 'Applicants']);
  var minors = (db.Students || []).concat(weeklyApplicantsAsStudents_(db)).some(function (r) { return [r['Student Email'], r['Personal Email'], r['School Email']].some(function (e) { return String(e || '').toLowerCase().trim() === email; }); });
  if (minors) throw new Error('That’s a student’s address. Share only with the stadium PC’s own account.');
  return email;
}
function feedPcs_() { var v = feedGet_(FEED_PCS_); return v && v.list ? v.list : []; }
/** The installations whose folder still exists, for the section. */
function feedPcLive_(F) {
  if (!F) return [];
  return feedPcs_().map(function (x) {
    var f; try { f = DriveApp.getFolderById(x.leafId); } catch (e) { return null; }
    if (importsTrashed_(f)) return null;
    return { id: x.id, email: x.email, at: x.at || '', url: f.getUrl(), same: !!x.same, board: String(x.board || ''), made: String(x.made || x.at || '') };
  }).filter(Boolean);
}
function apiFeedAddPc(p) {
  ownerOnly_(); p = p || {};
  if (!feedService_() || !Drive.Permissions || typeof Drive.Permissions.create !== 'function') throw new Error(FEED_NO_SERVICE_);
  var email = feedPcEmail_(p.email), S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S);
  if (!F) throw new Error('Make the exchange folder first.');
  var live = feedPcLive_(F);
  if (live.some(function (x) { return x.email === email; })) throw new Error(email + ' already has its folder. Use Check the stadium PC’s folder.');
  var from = null, it = F.exchange.getFoldersByName(FEED_FROM_);
  while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) { from = x; break; } }
  if (!from) from = F.exchange.createFolder(FEED_FROM_);
  var id = String(Utilities.getUuid()).toLowerCase();
  if (!Core.ENGINE_LEAF_RE.test(id)) throw new Error('Couldn’t make an id for the stadium PC. Try again.');
  var leaf = from.createFolder(id); leaf.createFolder(FEED_REPORTS_);
  if (email === feedMe_()) {  // Q-020: his own account: nothing to share; Drive can't tell the Engine's files from his, so mode B (signed)
    feedSet_(FEED_PCS_, { list: feedPcs_().concat([{ id: id, email: email, leafId: leaf.getId(), at: dbNow_(), same: true, mode: 'B' }]) });
    return { feed: feedStatus_(S), id: id, message: 'Made the stadium PC’s folder in your own Drive. Nothing is shared: the PC signs in with your account. Point the Engine at From Engine › ' + id + '. The Engine signs its answers, so no upload test is needed.' };
  }
  // The PC may add files but never share the folder on (8.2: exactly one other person); the folder check would still catch it.
  try { Drive.Files.update({ writersCanShare: false }, leaf.getId(), null, { supportsAllDrives: true }); } catch (e) { console.warn('Couldn’t stop re-sharing of the stadium PC’s folder: ' + e.message); }
  try { Drive.Permissions.create({ role: 'writer', type: 'user', emailAddress: email }, leaf.getId(), { sendNotificationEmail: false, supportsAllDrives: true }); }
  catch (e) { try { leaf.setTrashed(true); } catch (e2) { /* never shared: harmless */ } throw new Error('Couldn’t share the folder with ' + email + ': ' + e.message); }
  feedSet_(FEED_PCS_, { list: feedPcs_().concat([{ id: id, email: email, leafId: leaf.getId(), at: dbNow_() }]) });
  return { feed: feedStatus_(S), id: id, message: 'Made the stadium PC’s folder and shared it with ' + email + ' (it can add files there and nowhere else). Point the Engine at From Engine › ' + id + '.' };
}
/** Who a Drive item belongs to and who can reach it (Drive's service, metadata only). */
function feedPermsOf_(id) {
  var f = Drive.Files.get(id, { fields: 'owners(emailAddress)', supportsAllDrives: true }) || {}, perms = [], tok = null;
  do {
    var r = Drive.Permissions.list(id, { fields: 'nextPageToken,permissions(type,role,emailAddress,domain)', supportsAllDrives: true, pageToken: tok || undefined }) || {};
    (r.permissions || []).forEach(function (q) { perms.push({ type: String(q.type || ''), role: String(q.role || ''), email: String(q.emailAddress || '') }); });
    tok = r.nextPageToken || null;
  } while (tok);
  return { owners: (f.owners || []).map(function (u) { return String(u.emailAddress || ''); }), perms: perms };
}
function apiFeedCheckPc(p) {
  ownerOnly_(); p = p || {};
  if (!feedService_() || !Drive.Permissions || typeof Drive.Permissions.list !== 'function') throw new Error(FEED_NO_SERVICE_);
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('Make the exchange folder first.');
  var pc = feedPcs_().filter(function (x) { return x.id === String(p.id || ''); })[0];
  if (!pc) throw new Error('There is no stadium PC folder with that id. Add the stadium PC first.');
  var leaf; try { leaf = DriveApp.getFolderById(pc.leafId); } catch (e) { leaf = null; }
  if (!leaf || importsTrashed_(leaf)) throw new Error('The stadium PC’s folder is gone (trashed or deleted). Add the stadium PC again.');
  var from = leaf.getParents().next(), me = feedMe_(), same = !!pc.same || String(pc.email || '').toLowerCase() === me;
  var folders = [['exchange', F.exchange.getId()], ['From Engine', from.getId()], ['leaf', leaf.getId()]].map(function (w) { return Object.assign({ what: w[0] }, feedPermsOf_(w[1])); });
  // The files the PC wrote: in the leaf and in its reports folder (8.1 names reports/; a file dropped in the leaf itself shows too).
  var files = [], dirs = [leaf.getId()], rit = leaf.getFoldersByName(FEED_REPORTS_);
  while (rit.hasNext()) { var rf = rit.next(); if (!importsTrashed_(rf)) dirs.push(rf.getId()); }
  dirs.forEach(function (dirId) {
    var tok = null;
    do {
      var r = Drive.Files.list({ q: "'" + dirId + "' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'", pageSize: 200, pageToken: tok || undefined,
        fields: 'nextPageToken,files(id,name,size,owners(emailAddress),lastModifyingUser(emailAddress))', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
      (r.files || []).forEach(function (f) { files.push(f); });
      tok = r.nextPageToken || null;
    } while (tok && files.length < 500);
  });
  var listed = files.slice(0, 200).map(function (f) {
    var revBy = '';
    try {  // oldest first: the newest is the last of the last page
      var rt = null, last = null;
      do { var rr = Drive.Revisions.list(f.id, { fields: 'nextPageToken,revisions(modifiedTime,lastModifyingUser(emailAddress))', pageSize: 200, pageToken: rt || undefined }) || {}, rv = rr.revisions || [];
        if (rv.length) last = rv[rv.length - 1]; rt = rr.nextPageToken || null; } while (rt);
      if (last) revBy = String((last.lastModifyingUser || {}).emailAddress || ''); } catch (e) { revBy = ''; }
    return { name: f.name, size: f.size, owners: (f.owners || []).map(function (u) { return String(u.emailAddress || ''); }), lastBy: (f.lastModifyingUser || {}).emailAddress || '', revBy: revBy };
  });
  var out = Core.engineLeafCheck({ owner: me, pc: pc.email, same: same, mine: Core.driveMine(S), folders: folders, files: listed });
  return Object.assign(out, { id: pc.id, email: pc.email, more: Math.max(0, files.length - listed.length), at: dbNow_() });
}
function apiFeedUnshare(p) {
  ownerOnly_(); p = p || {};
  var email = String(p.email || '').trim().toLowerCase(), S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S);
  if (!F) throw new Error('There is no exchange folder.');
  F.to.removeViewer(email);
  return { feed: feedStatus_(S), message: 'Stopped sharing To Engine with ' + email + '.' };
}
/** Reset feed… (4.1): epoch + 1 under the lease, so the Engine asks its operator to confirm the new binding; every deck is published again
 * in the new epoch (sequences go on, never reset). */
function apiFeedReset() {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('Make the exchange folder first.');
  var T = feedTree_(F.to), owner = Utilities.getUuid(), lease = feedLeaseTake_(T, owner);
  if (!lease) throw new Error('A publish is running. Try again in a minute.');
  var epoch;
  try {
    epoch = feedLocked_(function () {
      var tree = feedMini_(T, ['feed.json', Core.ENGINE_JOURNAL, 'catalog.json']), before = Object.assign({}, tree);
      var r = Core.engineResetEpoch({ lease: feedGet_(FEED_P_.lease), props: feedGet_(FEED_P_.counters), tree: tree }, { owner: owner, fence: lease.fence });
      if (!r.ok) throw new Error('Another run took over publishing. Try again in a minute.');
      feedFlush_(T, before, r.st.tree); feedSetCounters_(r.st.props);
      var D = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 }, mk = Core.engineMarkDirty(D, ['*']).st;
      feedSet_(FEED_P_.dirty, { dirty: mk.dirty, dirtyCounter: mk.dirtyCounter });
      return r.epoch;
    });
  } finally { feedRelease_(owner, lease.fence); }
  var r2 = feedRun_({ why: 'reset' });
  return { epoch: epoch, feed: feedStatus_(S), message: 'Reset the feed (now version ' + epoch + ' of it). ' + (r2.message || '') + ' On the PC, the Engine asks to confirm the new feed once.' };
}
/** 4.3, called by apiSave inside its lock after the write: each event the save changed gets a new dirty version. */
function feedMarkDirty_(S, changes) {
  if (!Core.feedOn(S)) return [];
  var keys = Core.feedDirtyKeys(changes); if (!keys.length) return keys;
  var D = feedGet_(FEED_P_.dirty) || { dirty: {}, dirtyCounter: 0 }, mk = Core.engineMarkDirty(D, keys).st, next = { dirty: mk.dirty, dirtyCounter: mk.dirtyCounter };
  if (JSON.stringify(next).length > FEED_DIRTY_MAX_) next = { dirty: { '*': mk.dirtyCounter }, dirtyCounter: mk.dirtyCounter };  // a property holds 9 KB: past that, "every event"
  feedSet_(FEED_P_.dirty, next);
  return keys;
}

/* ---------------------------------------------------------------- R-176 part 2 (contract 8.2, 8.5, 8.6): the Engine's answers
 * Pair the Engine… (8.2 mode B) makes a 32-byte secret, keeps it in Script Properties (PR_FEED_KEYS { <installationId>: { keyId, hex, at } })
 * and gives it to the page once, for typing into the Engine; it is never in a file, the Sheet, a log or the Change Log. Re-pairing makes
 * k<n+1> and retires k<n> at once. On the feed's timed job, each paired stadium PC's reports folder is listed (files changed since the last
 * read, minus 10 minutes); the folder checks run before anything is read; new files are downloaded outside the lock; the pure rules
 * (Core.engineReportRead: R1–R12) run in one short hold of the lock against the Engine Reports tab, which the page never loads.
 * What was read lives in "Engine reports state.json" beside To Engine (never shared): { <installationId>: { since, done: { name:
 * modifiedTime }, seen: { name: first seen ms }, paused: [problems], at } }. The app never edits, moves or trashes a file in From Engine. */
var FEED_KEYS_ = 'PR_FEED_KEYS', FEED_RPT_STATE_ = 'Engine reports state.json', FEED_GENS_MAX_ = 20;
/** A published generation, kept per selection for R5 (the newest 20; a report about an older one is NOT_PUBLISHED). */
function feedGenAdd_(st, entry) {
  var g = st.gens || (st.gens = {}), id = String(entry.selectionId), k = [entry.generation, entry.generationSequence, entry.manifestSha256, entry.playbackFingerprint].join('|');
  var list = (g[id] || []).filter(function (x) { return x !== k; }); list.push(k); g[id] = list.slice(-FEED_GENS_MAX_);
}
/** Only this epoch's live selections and tombstones keep their list; the committed entry of each is always in it (generations published
 * before 2.191.0 included). */
function feedGensKeep_(st) {
  var keep = {}, g = st.gens || {};
  Object.keys(st.entries || {}).forEach(function (id) { var e = st.entries[id]; if (e && e.entry) { keep[id] = 1; feedGenAdd_(st, e.entry); } });
  (st.tombs || []).forEach(function (t) { if (t && t.entry) { keep[t.entry.selectionId] = 1; feedGenAdd_(st, t.entry); } });
  Object.keys(g).forEach(function (id) { if (!keep[id]) delete g[id]; });
}
function feedPublishedFn_(st) {
  var g = st.gens || {};
  return function (d) { return (g[d.selectionId] || []).indexOf([d.generation, d.generationSequence, d.manifestSha256, d.playbackFingerprint].join('|')) >= 0; };
}
/** Q-038 (Engine reports version 2, D1, D5, D6): the boards one paired machine serves. Machines are paired on their Playback machine rows in
 * Places › Boards (Q-039): it serves the boards ticked in that row's Serves; a machine on no row serves none (its courier reports are NOT_PUBLISHED). */
function feedServesFn_(pc, boardsDb) {
  var L = Core.boardList({ Boards: boardsDb || [] }), M = { boards: L, boardByKey: {} }; L.forEach(function (b) { M.boardByKey[b.key] = b; });
  var b = pc && pc.board ? Core.boardLists(M, pc.board) : [];  // Q-039: the boards ticked on the machine's Playback machine row; a Switcher's or Replay's own list
  return function (id) { return id === pc.id ? b : []; };
}
/** Q-038 (D1, S8): a board's journal (Core.engineJournalAdd: the highest listSequence published and each file's newest 20 versions), kept by
 * the board lists (Q-044, Board lists state.json); a board never listed has none. Read once, when a report first asks. */
function feedJournalFn_(ex) { var st = null; return function (b) { if (!st) st = ex ? feedBoardsStateRead_(ex) : { boards: {} }; var x = st.boards[String(b)]; return (x && x.journal) || null; }; }
function feedKeys_() { return feedGet_(FEED_KEYS_) || {}; }
function feedRptStateRead_(ex) {
  try { var it = ex.getFilesByName(FEED_RPT_STATE_); while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; return JSON.parse(f.getBlob().getDataAsString('UTF-8')) || {}; } } catch (e) { console.warn('Engine reports state unreadable; reading the last day again: ' + e.message); }
  return {};
}
function feedRptStateWrite_(ex, s) {
  var text = JSON.stringify(s), it = ex.getFilesByName(FEED_RPT_STATE_);
  while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; f.setContent(text); return; }
  ex.createFile(FEED_RPT_STATE_, text, 'application/json');
}
/** Pair the Engine… (his press): a new key for one stadium PC. → { code (the one code to enter, shown once), secret and keyId (for an older Engine), feed }. */
function apiFeedPair(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('Make the exchange folder first.');
  var pcs = feedPcs_(), pc = pcs.filter(function (x) { return x.id === String(p.id || ''); })[0];
  if (!pc) throw new Error('There is no stadium PC folder with that id. Add the stadium PC first.');
  var keys = feedKeys_(), was = keys[pc.id], n = was ? +String(was.keyId).slice(1) || 0 : 0;
  var s = Core.engineSecretFrom([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid()]);
  keys[pc.id] = { keyId: 'k' + (n + 1), hex: s.hex, at: dbNow_() };
  feedSet_(FEED_KEYS_, keys);
  if (pc.mode !== 'B') feedSet_(FEED_PCS_, { list: pcs.map(function (x) { return x.id === pc.id ? Object.assign({}, x, { mode: 'B' }) : x; }) });
  return { code: Core.enginePairingCode(s.bytes, 'k' + (n + 1)), secret: s.text, keyId: 'k' + (n + 1), id: pc.id, repaired: !!was, feed: feedStatus_(S) };
}
/* ---------------------------------------------------------------- Q-039 (Courier, part 2; decisions D, F): machines paired on their rows
 * Settings › General › Playback Systems: each Playback machine row has Pair… (the stadium PC's Pair the Engine… moved here). The first press
 * makes a fresh folder From Engine › <installationId> › reports (a courier pairs by finding the one leaf with no reports yet, so one machine at
 * a time) and key k1, shown once. Q-071: Pair again for the same account keeps that folder and makes only a new key k<n+1> (k<n> is retired at
 * once), because the Engine keeps writing where its Setup pointed it; a different account gets a fresh folder and the row's earlier folder and
 * key stop being trusted at once (its files stay; the app never deletes them). The
 * entry in PR_FEED_PCS gains board (the Boards row) and made (when its folder was made, local time). The row's Serves ticks are the boards
 * its courier reports may name (feedServesFn_). */
function machineBoardRow_(key) {
  var rows = dbRead_(['Boards']).Boards || [], r = rows.filter(function (x) { return String(x['Board Key']) === String(key || ''); })[0];
  if (!r) throw new Error('That machine isn’t in Settings › General › Playback Systems any more. Save, then try again.');
  if (!Core.boardIsMachine(r.Kind)) throw new Error('Only a playback system is paired, not a display. Set its Kind first.');
  return r;
}
function apiMachinePair(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S);
  if (!F) throw new Error('Make the exchange folder first: Settings › General › Playback Systems › Make the exchange folder.');
  var row = machineBoardRow_(p.board), me = feedMe_(), typed = String(p.email || '').trim(), email = typed ? feedPcEmail_(typed) : me;
  if (!email) throw new Error('Type the machine’s Google account: Google didn’t say which account the app runs as.');
  var same = email === me;
  if (!same && (!feedService_() || !Drive.Permissions || typeof Drive.Permissions.create !== 'function')) throw new Error(FEED_NO_SERVICE_);
  var key = String(row['Board Key']), kept = machineKeptLeaf_(key, email, same);
  if (kept) return machineRepair_(S, F, key, kept);  // Q-071: Pair again keeps the row's folder; only the key is new
  var from = feedFromFolder_(F);
  var id = String(Utilities.getUuid()).toLowerCase();
  if (!Core.ENGINE_LEAF_RE.test(id)) throw new Error('Couldn’t make an id for the machine. Try again.');
  var leaf = from.createFolder(id); leaf.createFolder(FEED_REPORTS_);
  if (!same) {
    try { Drive.Files.update({ writersCanShare: false }, leaf.getId(), null, { supportsAllDrives: true }); } catch (e) { console.warn('Couldn’t stop re-sharing of the machine’s folder: ' + e.message); }
    try { Drive.Permissions.create({ role: 'writer', type: 'user', emailAddress: email }, leaf.getId(), { sendNotificationEmail: false, supportsAllDrives: true }); }
    catch (e) { try { leaf.setTrashed(true); } catch (e2) { /* never shared: harmless */ } throw new Error('Couldn’t share the folder with ' + email + ': ' + e.message); }
  }
  var made; try { made = feedLocalOf_(leaf.getDateCreated().getTime()); } catch (e) { made = dbNow_(); }
  var s = Core.engineSecretFrom([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid()]), at = dbNow_();
  feedLocked_(function () {
    var keys = feedKeys_(), pcs = feedPcs_(), old = pcs.filter(function (q) { return String(q.board || '') === key; });
    old.forEach(function (q) { delete keys[q.id]; });  // the row's earlier pairing stops being trusted at once
    keys[id] = { keyId: 'k1', hex: s.hex, at: at };
    feedSet_(FEED_KEYS_, keys);
    feedSet_(FEED_PCS_, { list: pcs.filter(function (q) { return String(q.board || '') !== key; }).concat([{ id: id, email: email, leafId: leaf.getId(), at: at, made: made, board: key, same: same, mode: 'B', keyN: 1 }]) });
  });
  feedPairedTry_(F);
  // a playback system's own list is there before its courier's Setup looks for it (the feed off or busy: the next timed run writes it)
  try { feedBoardsRun_(0, key); } catch (e) { console.warn('Its first list waits for the next run: ' + e.message); }
  return { code: Core.enginePairingCode(s.bytes, 'k1'), secret: s.text, keyId: 'k1', id: id, made: made, folder: FEED_FROM_ + ' › ' + id, url: leaf.getUrl(), email: email, same: same, kept: false, machines: machinesStatus_(S, F) };
}
/** Contract 8.2, Which PC a code is for: From Engine › paired.json names each paired playback system and its folder. Written when it changed,
 * by a pairing and by every board lists run (so a renamed row, and the machines paired before this, are in it too). Never a key. */
var FEED_PAIRED_FILE_ = 'paired.json', FEED_P_PAIRED_ = 'PR_FEED_PAIRED';
function feedPairedText_(rows) {
  var keys = feedKeys_(), by = {}; Core.boardList({ Boards: rows }).forEach(function (b) { by[b.key] = b; });
  return Core.engineJson(Core.enginePairedDoc(feedPcs_().filter(function (q) { return keys[q.id] && by[String(q.board || '')]; }).map(function (q) {
    var b = by[String(q.board)]; return { installationId: q.id, boardKey: b.key, name: b.name, kind: b.kind, keyId: keys[q.id].keyId, hex: keys[q.id].hex };
  })));
}
/** timed: Drive is only looked at when the text changed, and once a day. The save lock is held for the write alone. */
function feedPairedWrite_(F, boardsDb, timed) {
  var rows = boardsDb || dbRead_(['Boards']).Boards || [], sum = function (t) { return feedLocalOf_(Date.now()).slice(0, 10) + '|' + Core.engineSha256(t); }, text = feedPairedText_(rows);
  if (timed && feedGet_(FEED_P_PAIRED_) === sum(text)) return;
  var it = F.exchange.getFoldersByName(FEED_FROM_), from = null; while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) { from = x; break; } }
  if (!from) return;
  var have = feedBoardsFileIn_(from, FEED_PAIRED_FILE_);
  if (!have || have.getBlob().getDataAsString('UTF-8') !== text) feedLocked_(function () {
    text = feedPairedText_(rows);  // a pairing pressed meanwhile counts
    if (have) have.setContent(text); else from.createFile(FEED_PAIRED_FILE_, text, 'application/json');
  });
  feedSet_(FEED_P_PAIRED_, sum(text));
}
/** The same after a press: the pairing itself stands even when Drive won't take the file now (the next run writes it). */
function feedPairedTry_(F, boardsDb) { try { feedPairedWrite_(F, boardsDb, !!boardsDb); } catch (e) { console.warn('The list of paired machines waits for the next run: ' + e.message); } }
function feedFromFolder_(F) {
  var it = F.exchange.getFoldersByName(FEED_FROM_);
  while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) return x; }
  return F.exchange.createFolder(FEED_FROM_);
}
/** Q-071: the row's paired machine whose folder is still there, for the same account (→ { pc, leaf }), or null. A different account is
 * another machine: that one gets a fresh folder, as the first Pair… does. */
function machineKeptLeaf_(key, email, same) {
  var pc = feedPcs_().filter(function (q) { return String(q.board || '') === key; }).pop();
  if (!pc || String(pc.email || '') !== email || !!pc.same !== !!same) return null;
  var leaf; try { leaf = DriveApp.getFolderById(pc.leafId); } catch (e) { return null; }
  if (!leaf || importsTrashed_(leaf)) return null;
  return { pc: pc, leaf: leaf };
}
/** Q-071: Pair again on a row with a folder: the same From Engine › <id> (the Engine keeps writing where its Setup pointed it) and a new key
 * k<n+1>; k<n> is retired at once (contract 8.2). A reports folder gone to the trash is made again. */
function machineRepair_(S, F, key, kept) {
  var pc = kept.pc, leaf = kept.leaf, has = false, rit = leaf.getFoldersByName(FEED_REPORTS_);
  while (rit.hasNext()) { if (!importsTrashed_(rit.next())) { has = true; break; } }
  if (!has) leaf.createFolder(FEED_REPORTS_);
  var s = Core.engineSecretFrom([Utilities.getUuid(), Utilities.getUuid(), Utilities.getUuid()]), at = dbNow_(), keyId = '';
  feedLocked_(function () {
    var keys = feedKeys_(), pcs = feedPcs_(), was = keys[pc.id], n = Math.max(was ? +String(was.keyId).slice(1) || 0 : 0, +pc.keyN || 0);
    pcs.forEach(function (q) { if (String(q.board || '') === key) delete keys[q.id]; });
    keyId = 'k' + (n + 1);
    keys[pc.id] = { keyId: keyId, hex: s.hex, at: at };
    feedSet_(FEED_KEYS_, keys);
    feedSet_(FEED_PCS_, { list: pcs.filter(function (q) { return String(q.board || '') !== key || q.id === pc.id; }).map(function (q) { return q.id === pc.id ? Object.assign({}, q, { keyN: n + 1, mode: 'B' }) : q; }) });
  });
  feedPairedTry_(F);
  return { code: Core.enginePairingCode(s.bytes, keyId), secret: s.text, keyId: keyId, id: pc.id, made: String(pc.made || pc.at || ''), folder: FEED_FROM_ + ' › ' + pc.id, url: leaf.getUrl(), email: pc.email, same: !!pc.same, kept: true, machines: machinesStatus_(S, F) };
}
/** Q-071: a folder in From Engine that no paired machine owns any more (an earlier pairing), with the time of its newest report (local), so a
 * row not heard from since its pairing can say its PC still reports there. At most 30 folders are looked at; a read that fails gives none. */
var MACH_OLDER_MAX_ = 30;
function machineOlderLeaves_(F, ids) {
  var out = [];
  try {
    if (!feedService_() || typeof Drive.Files.list !== 'function') return out;
    var it = F.exchange.getFoldersByName(FEED_FROM_), from = null;
    while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) { from = x; break; } }
    if (!from) return out;
    var fit = from.getFolders(), n = 0;
    while (fit.hasNext() && n < MACH_OLDER_MAX_) {
      var leaf = fit.next(), name = String(leaf.getName());
      if (!Core.ENGINE_LEAF_RE.test(name) || ids.indexOf(name) >= 0 || importsTrashed_(leaf)) continue;
      n++;
      var rit = leaf.getFoldersByName(FEED_REPORTS_), rep = null;
      while (rit.hasNext()) { var rf = rit.next(); if (!importsTrashed_(rf)) { rep = rf; break; } }
      if (!rep) continue;
      var r = Drive.Files.list({ q: "'" + rep.getId() + "' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'", orderBy: 'modifiedTime desc', pageSize: 1,
        fields: 'files(modifiedTime)', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
      var last = (r.files || []).reduce(function (m, f) { var t = String(f.modifiedTime || ''); return t > m ? t : m; }, '');
      if (last) out.push({ id: name, last: feedLocalOf_(new Date(last).getTime()) });
    }
  } catch (e) { console.warn('Couldn’t look for earlier pairings: ' + e.message); return []; }
  return out;
}
/** Each paired machine as Places › Boards shows it: its row, account, pairing, folder made, last heard and free space. Never a key. */
function machinesStatus_(S, F) {
  var keys = feedKeys_(), rows = feedRptRows_(), facts = Core.engineMachineFacts(rows), served = feedServed_(F, rows), fresh = feedNewButtons_(served), nowMs = Date.now(), held = feedHeld_(served, nowMs);
  var status = Core.engineCourierStatus(rows), engines = Core.engineHeardIds(rows), live = feedPcLive_(F);
  var older = live.some(function (x) { return keys[x.id] && !(facts[x.id] || {}).heard; }) ? machineOlderLeaves_(F, feedPcs_().map(function (q) { return String(q.id); })) : [];
  var kinds = {}; try { Core.boardList(dbRead_(['Boards'])).forEach(function (b) { kinds[b.key] = b.kind; }); } catch (e) { kinds = {}; }
  var EP = engUpdEngine_(), CP = engUpdCourier_(), ust = engUpdState_(EP), cst = engUpdState_(CP);  // Q-079: Engine updates on its row; Q-095: courier updates on a Daktronics Playback row
  var courRow = function (x) { return CP.kinds.indexOf(kinds[String(x.board || '')]) >= 0; };
  var urs = live.some(function (x) { var kd = kinds[String(x.board || '')]; return EP.kinds.indexOf(kd) >= 0 || courRow(x); }) ? feedRptStateRead_(F.exchange) : {};
  var caps = feedGet_(FEED_CAPS_) || {}, reads = function (x, k, v) { return !!k && !!caps[x.id] && caps[x.id].keyId === k.keyId && (caps[x.id].catalogs || []).indexOf(v) >= 0; };  // Q-096: what each machine's signed capabilities file says it reads (feedCatalogPlan_'s rule)
  return live.map(function (x) {
    var k = keys[x.id], f = facts[x.id] || {};
    return { id: x.id, board: x.board, email: x.email, same: x.same, url: x.url, made: x.made, paired: k ? { keyId: k.keyId, at: k.at } : null, heard: f.heard || '', free: f.free === undefined ? null : f.free,
      older: !!k && !f.heard && older.some(function (o) { return o.last > String(k.at || ''); }),  // Q-071: its PC still reports to an earlier pairing's folder
      engine: !!k && engines.indexOf(x.id) >= 0,  // Q-069: it runs the Engine (Today › Needs you when its row serves nothing)
      said: !!k && !!caps[x.id] && caps[x.id].keyId === k.keyId,  // its signed capabilities file was read, whatever it lists
      catalog2: reads(x, k, Core.ENGINE_CATALOG_2),  // Q-096: it gets its venue's games
      catalog3: reads(x, k, Core.ENGINE_CATALOG_3),  // Q-108: its Outputs 2 and 3 work
      videos: reads(x, k, Core.VIDEO_CONTRACT),  // VIDEOS_1.md: it plays videos
      graphics: k && caps[x.id] && caps[x.id].keyId === k.keyId && caps[x.id].graphics || null,  // GRAPHICS_1.md section 8: it plays graphics
      upd: !k ? null : EP.kinds.indexOf(kinds[String(x.board || '')]) >= 0 ? engUpdFacts_(S, x, ust, urs, EP) : courRow(x) ? engUpdFacts_(S, x, cst, urs, CP) : null,  // Q-079; Q-095
      newButtons: fresh(x.board), held: held(x.board), files: served && Core.boardOwnList(kinds[String(x.board || '')]) ? Core.courierOwnCopied(served.st.boards[x.board], served.copied[x.board]) : null, health: feedHealth_(served, x, status),
      problems: Core.courierProblems(x.id, served ? served.serves[String(x.board || '')] || [] : [], served ? served.st : null, status, nowMs, feedLocalOf_) };  // Q-058: Needs you
  });
}
/** Q-057 (decision J): Library › Board › Health check for one machine (Core.courierHealth): per board it serves, logos n of n, colours where
 * it takes them, its last button check (keys and counts only). A state that can't be read gives the checks alone, never an error. */
function feedHealth_(x, m, status) {
  // Q-096 review 6: only the scoreboards in use and the playback systems' own lists (Core.boardHealthRows, the page's rule): a stale tick on a row with In use unticked isn't shown
  var boards = x ? (x.serves[String(m.board || '')] || []).filter(function (k) { return !x.use || x.use.indexOf(k) >= 0; }) : [];
  return Core.courierHealth(m.id, boards, x ? x.st : null, x ? x.copied : {}, status);
}
/** One read for every machine's row: the board lists' state, what the machines copied, the boards each Playback machine row serves, his Send now
 * and Wait until after presses. A read that fails gives null (then nothing to show, never an error). */
function feedServed_(F, rows) {
  try {
    var st = feedBoardsStateRead_(F.exchange), serves = {}, engines = {}, B = dbRead_(['Boards']), M = { boards: Core.boardList(B), boardByKey: {} }, told = {}, couriers = Core.engineCourierStatus(rows).couriers;
    M.boards.forEach(function (b) { M.boardByKey[b.key] = b; });
    feedPcs_().forEach(function (q) { var c = couriers[String(q.id)]; if (c && q.board) told[String(q.board)] = Object.keys(c.boards); });
    M.boards.forEach(function (b) { serves[b.key] = Core.boardListsRead(M, b.key, told[b.key]); if (Core.boardLogoList(b)) engines[b.key] = told[b.key] || []; });
    var use = Core.boardHealthRows(M).map(function (b) { return b.key; });  // Q-096 review 6: Health check's scoreboards, and the playback systems' own lists
    return { st: st, copied: Core.courierCopied(rows, st), serves: serves, engines: engines, use: use, presses: feedGet_(FEED_P_HOLDS_) || {} };
  } catch (e) { return null; }
}
/** Q-055 (decision N): per Playback machine row, the stills and videos its boards' last lists carry with no Daktronics button yet: { board,
 * fileKey, version, kind, name, fileName, copied (a machine copied this version or a newer one) }. A read that fails gives none. */
function feedNewButtons_(x) {
  if (!x) return function () { return []; };
  var st = x.st, copied = x.copied, serves = x.serves;
  return function (machine) {
    var out = []; if (x.engines[String(machine || '')]) return out;  // an Engine has no Daktronics buttons to make
    (serves[String(machine || '')] || []).forEach(function (bk) {
      var b = st.boards[bk]; if (!b || b.off) return;
      (b.fresh || []).forEach(function (x) { var c = copied[bk] && copied[bk][x.fileKey]; out.push({ board: bk, fileKey: String(x.fileKey), version: +x.version || 0, kind: String(x.kind), name: String(x.name), fileName: String(x.fileName), copied: !!(c && c.got >= (+x.version || 0)) }); });
    });
    return out;
  };
}
/** Q-056 (decision G): per Playback machine row, the files its boards' couriers hold right now until a game ends (Core.courierHeld): { board,
 * fileKey, version, kind, name, eventKey, until }. */
function feedHeld_(x, nowMs) {
  if (!x) return function () { return []; };
  return function (machine) {
    var out = [], told = x.engines[String(machine || '')];  // an Engine holds files only of the lists it says it reads
    (x.serves[String(machine || '')] || []).forEach(function (bk) {
      if (told && told.indexOf(bk) < 0) return;
      Core.courierHeld(x.st.boards[bk], x.copied[bk] || {}, x.presses[bk] || {}, nowMs).forEach(function (h) { out.push(Object.assign({ board: bk }, h)); });
    });
    return out;
  };
}
/** Q-056 (decision G): his press on a file Today › Needs you says is waiting until after a game. p: { board, fileKey, version, send: true (Send
 * now), false (Wait until after) or null (Undo: take the press back) }. Send now and its Undo write the board's list at once when they can (a
 * busy run: the next run does, within minutes). The press counts only for that version and only until that game ends. → { sent, machines }. */
function apiCourierHold(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('There is no exchange folder.');
  var bk = String(p.board || ''), fk = String(p.fileKey || ''), ver = +p.version || 0, nowMs = Date.now(), send = p.send === true ? true : p.send === false ? false : null, until = '';
  if (send !== null) {
    var b = feedBoardsStateRead_(F.exchange).boards[bk] || {}, h = (b.holds || []).filter(function (x) { return x.fileKey === fk; })[0];
    if (!h) throw new Error('That file isn’t on the display’s list any more.');
    if (+h.version !== ver) throw new Error('A newer version of that file was published since. Look at Needs you again.');
    var on = Core.courierHeld({ holds: [h], windows: b.windows }, {}, {}, nowMs)[0];
    if (!on) throw new Error('That game is over, so the machine copies the file now.');
    until = on.until;
  }
  var at = feedInstantOf_(nowMs), was = null;
  feedLocked_(function () {
    var cur = feedGet_(FEED_P_HOLDS_) || {}, mine = cur[bk] || {}; was = mine[fk] || null;
    if (send === null) delete mine[fk]; else mine[fk] = { at: at, version: ver, until: until, send: send };
    if (Object.keys(mine).length) cur[bk] = mine; else delete cur[bk];
    feedSet_(FEED_P_HOLDS_, cur);
  });
  var r = null;
  if (send === true || (send === null && was && was.send)) { try { r = feedBoardsRun_(nowMs); } catch (e) { r = null; } }
  return { sent: !!(r && r.written), machines: machinesStatus_(S, F) };
}
function apiMachines(p) {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S), out = { made: !!F, machines: [] };
  // Q-057 (decision J): Library › Board › Health check › Check now reads the machines' reports first; a read that fails still answers
  if (F && p && p.read) { try { feedReadReports_(); out.read = true; } catch (e) { out.readError = e.message; } }
  out.machines = F ? machinesStatus_(S, F) : [];
  out.engineHeld = F ? feedEngineHeld_(F, Date.now()) : [];
  return out;
}
/** The stadium PC added before Q-039 is on no row: his pick says which Playback machine row it is (its folder and key stay). */
function apiMachineLink(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), F = feedFolders_(S); if (!F) throw new Error('There is no exchange folder.');
  var key = String(machineBoardRow_(p.board)['Board Key']), id = String(p.id || '');
  feedLocked_(function () {
    var pcs = feedPcs_();
    if (!pcs.some(function (q) { return q.id === id; })) throw new Error('There is no paired machine with that id. Pair it on its row instead.');
    if (pcs.some(function (q) { return q.id !== id && String(q.board || '') === key; })) throw new Error('That row already has a paired machine.');
    feedSet_(FEED_PCS_, { list: pcs.map(function (q) { return q.id === id ? Object.assign({}, q, { board: key }) : q; }) });
  });
  feedPairedTry_(F);
  return { machines: machinesStatus_(S, F) };
}
/** Q-055 (decision M, D5): a machine's applied button lists onto its boards' buttons, oldest first: names and file names go to Board Buttons
 * (never the Engine Reports tab, never a log), each board's last list and its changes to Settings › Button Map: <board> (the To-do's Undo).
 * Called while feedReadReports_ holds the lock, before it writes the report rows (bug-check): a failure writes neither, so the file is read
 * again next run and no list is lost. machine: the Playback machine row the installation is paired on. → the number of buttons changed or added. */
function feedButtonMaps_(maps, machine) {
  var n = 0;
  maps = maps.slice().sort(function (a, b) { return a.epoch - b.epoch || a.seq - b.seq; });
  (function () {
    var db = dbRead_(['Board Buttons', 'Boards', 'Settings']), S = Core.settingsMap(db), now = dbNow_(), year = String(S['Active School Year'] || ''), used = [], touched = false;
    var rows = db['Board Buttons'] || (db['Board Buttons'] = []), byKey = {}; rows.forEach(function (r) { byKey[String(r['Button Key'])] = r; });
    var newKey = function () { var k = Core.nextKey('Board Buttons', rows, used); used.push(k); return k; };
    maps.forEach(function (m) {
      var key = Core.BUTTON_MAP_KEY + m.boardKey, bd = (db.Boards || []).filter(function (r) { return String(r['Board Key']) === m.boardKey; })[0] || null;
      var r = Core.buttonMapApply(rows, m, { now: now, year: year, last: Core.buttonMapRead(Core.settingsMap(db)[key]), newKey: newKey, machine: machine, board: bd });
      if (r.skip) return;
      r.patches.forEach(function (p) { var row = byKey[p.key]; if (row) Object.keys(p.fields).forEach(function (f) { row[f] = p.fields[f]; }); });  // dbWrite_ keeps "=…" text as text (RAW)
      r.adds.forEach(function (row) { rows.push(row); byKey[row['Button Key']] = row; });
      n += r.patches.length + r.adds.length; if (r.patches.length || r.adds.length) touched = true;
      dbSetting_(db, key, JSON.stringify(r.record));
    });
    var names = ['Settings']; if (touched) { names.unshift('Board Buttons'); dbBumpRevision_(db); }
    dbWrite_(db, names);
  })();
  return n;
}
/** The Engine Reports tab's rows (server only). */
function feedRptRows_(strict) { try { return dbRead_([Core.ENGINE_REPORT_TABLE])[Core.ENGINE_REPORT_TABLE] || []; } catch (e) { if (strict) throw e; return []; } }  // strict when writing back: an unread tab must never be rewritten as empty
/** One read of every paired stadium PC's folder (the timed job). → { read, added, applied } over all of them. */
function feedReadReports_() {
  var db0 = dbRead_(['Settings', 'Boards']), S = Core.settingsMap(db0), F = feedFolders_(S), out = { read: 0, added: 0, applied: 0 };
  if (!F || !feedService_() || !Drive.Files || typeof Drive.Files.list !== 'function') return out;
  var keys = feedKeys_(), pcs = feedPcs_().filter(function (x) { return x.mode === 'B' && keys[x.id]; });  // mode A waits for the upload test (8.3)
  if (!pcs.length) return out;
  var T = feedTree_(F.to), feed = JSON.parse(T.read('feed.json') || 'null'); if (!feed) return out;
  var st = feedStateRead_(F.exchange), rs = feedRptStateRead_(F.exchange), me = feedMe_(), nowMs = Date.now(), changed = false;
  pcs.forEach(function (pc) {
    var leaf; try { leaf = DriveApp.getFolderById(pc.leafId); } catch (e) { return; }
    if (importsTrashed_(leaf)) return;
    try { feedCapsRead_(leaf, pc, keys[pc.id]); } catch (e) { console.warn('Engine capabilities: ' + e.message); }  // Q-073 part 7: which catalog versions it reads
    var rep = null, rit = leaf.getFoldersByName(FEED_REPORTS_); while (rit.hasNext()) { var rf = rit.next(); if (!importsTrashed_(rf)) { rep = rf; break; } }
    if (!rep) return;
    var mine = rs[pc.id] || { since: '', done: {}, seen: {} }; mine.done = mine.done || {}; mine.seen = mine.seen || {};
    var since = mine.since ? new Date(new Date(mine.since).getTime() - Core.ENGINE_REPORT.graceMs).toISOString() : '', files = [], tok = null;
    do {
      var r = Drive.Files.list({ q: "'" + rep.getId() + "' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'" + (since ? " and modifiedTime > '" + since + "'" : ''),
        orderBy: 'modifiedTime', pageSize: 500, pageToken: tok || undefined, fields: 'nextPageToken,files(id,name,size,modifiedTime,owners(emailAddress),lastModifyingUser(emailAddress))', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
      (r.files || []).forEach(function (f) { files.push(f); }); tok = r.nextPageToken || null;
    } while (tok && files.length < Core.ENGINE_REPORT.perRun);
    files = files.filter(function (f) { return mine.done[f.name] !== String(f.modifiedTime); }).slice(0, Core.ENGINE_REPORT.perRun);  // a file already recorded is not read twice (8.1)
    if (!files.length) return;
    // 8.2: the folder checks before anything is read (mode B needs mode A's folder check too).
    var folders = [['exchange', F.exchange.getId()], ['From Engine', leaf.getParents().next().getId()], ['leaf', leaf.getId()]].map(function (w) { return Object.assign({ what: w[0] }, feedPermsOf_(w[1])); });
    var got = files.map(function (f) {
      var seen = mine.seen[f.name] || nowMs, x = { name: f.name, seenAt: seen, owners: (f.owners || []).map(function (u) { return String(u.emailAddress || ''); }), lastBy: (f.lastModifyingUser || {}).emailAddress || '', revBy: (f.lastModifyingUser || {}).emailAddress || '' };
      if (+f.size > Core.ENGINE_REPORT.maxBytes2) x.sha = Core.engineSha256('over 131072 bytes:' + f.id + ':' + f.modifiedTime);  // R1, never downloaded (a version 1 file over 16,384 is refused once read)
      else { try { x.bytes = DriveApp.getFileById(f.id).getBlob().getBytes(); } catch (e) { x.bytes = []; } }
      return x;
    });
    var key = keys[pc.id], res = null;
    feedLocked_(function () {
      var rows = feedRptRows_(true);
      res = Core.engineReportRead({ owner: me, pc: pc.same ? me : pc.email, same: !!pc.same, mine: Core.driveMine(S), mode: 'B', folders: folders, files: got, installationId: pc.id, feedId: String(feed.feedId), epoch: +feed.epoch,
        key: { keyId: key.keyId, secret: Core.engineHexBytes(key.hex) }, published: feedPublishedFn_(st), serves: feedServesFn_(pc, db0.Boards), journal: feedJournalFn_(F.exchange), nowMs: nowMs, received: dbNow_(), rows: rows });
      if (!res.paused && res.maps && res.maps.length) out.buttons = (out.buttons || 0) + feedButtonMaps_(res.maps, pc.board);  // Q-055 (decision M): first, in this hold
      if (res.added || res.rows.length !== rows.length) { var db = {}; db[Core.ENGINE_REPORT_TABLE] = res.rows; dbWrite_(db, [Core.ENGINE_REPORT_TABLE]); }
    });
    if (res.paused) { mine.paused = res.problems; console.warn('Engine reports: NOT_AUTHORIZED (the stadium PC’s folder checks fail); nothing read.'); }
    else {
      mine.paused = [];
      var wait = {}; res.waiting.forEach(function (nm) { wait[nm] = 1; });
      files.forEach(function (f, i) {
        if (i >= res.results.length) return;
        if (wait[f.name]) { if (!mine.seen[f.name]) mine.seen[f.name] = nowMs; return; }
        mine.done[f.name] = String(f.modifiedTime); delete mine.seen[f.name];
      });
      // The next listing starts after the newest file read, but never past a file still inside R2's 10 minutes.
      var last = files[Math.min(files.length, res.results.length) - 1], next = last ? String(last.modifiedTime) : mine.since;
      files.forEach(function (f) { if (wait[f.name] && String(f.modifiedTime) < next) next = String(f.modifiedTime); });
      mine.since = next || mine.since;
      if (res.engineVersion && (!mine.engineVersion || String(res.engineVersion.at) >= String(mine.engineVersion.at))) mine.engineVersion = res.engineVersion;  // Q-079: the version it runs
      var cut = new Date(nowMs - 86400000).toISOString();
      Object.keys(mine.done).forEach(function (nm) { if (mine.done[nm] < cut) delete mine.done[nm]; });
      out.read += res.results.length; out.added += res.added; out.applied += res.applied;
    }
    mine.at = dbNow_(); rs[pc.id] = mine; changed = true;
  });
  if (changed) feedRptStateWrite_(F.exchange, rs);
  return out;
}
/** What Settings › General › Event feed shows of the Engine's answers, per stadium PC: paired, last heard, paused, and the decks it couldn't
 * prepare for events from today on. */
function feedRptStatus_(F, pcs, st0) {
  if (!pcs.length) return pcs;
  var keys = feedKeys_(), rows = feedRptRows_(), st = st0 || feedStateRead_(F.exchange), rs = feedRptStateRead_(F.exchange), today = dbNow_().slice(0, 10), cat = {}, info = {};
  Object.keys(st.entries || {}).forEach(function (id) { var e = st.entries[id]; if (e && e.entry && e.state !== 'removed') { cat[id] = +e.entry.generationSequence || 0; info[id] = e; } });
  var R = Core.engineReportStatus(rows, cat);
  return pcs.map(function (p) {
    var k = keys[p.id], h = R.heard[p.id] || null, mine = rs[p.id] || {};
    var cant = Object.keys(R.sels).filter(function (id) { return R.sels[id].kind === 'preparation_failed' && String((info[id] || {}).date || '') >= today; }).map(function (id) {
      var s = R.sels[id], e = info[id]; return { label: e.label, eventName: e.eventName, date: e.date, event: e.eventKey, version: s.version, words: Core.engineFailureWords(s.code), newer: s.newer };
    }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)) || String(a.label).localeCompare(String(b.label)); });
    return Object.assign({}, p, { paired: k ? { keyId: k.keyId, at: k.at } : null, heard: h, paused: mine.paused || [], counts: R.counts, cant: cant.slice(0, 10), cantMore: Math.max(0, cant.length - 10) });
  });
}

/* ---------------------------------------------------------------- Q-044 (Courier, part 1b): the board lists the courier reads
 * PiRaiders Broadcast Exchange › To Boards › <board key> › list.json (piraiders-board-list/1), colours.json and (for an Engine) schools.json, one whole write each, on the
 * feed's timed job, under the exchange's lease and fence (S-f): whenever what a board needs changes, and at least once a day. The pure rules are
 * Core's (courierBoardList, courierColours); here Drive's facts about each file (its size and md5, its path under the PiRaiders folder, a name
 * twice in one folder) and the writes. Videos are never copied or hashed. Board lists state.json (beside To Engine, never shared) keeps, per
 * board: the last listSequence, what the list held (to see a change), each file's version, the journal for D1 and what was left out. */
var FEED_BOARDS_ = 'To Boards', FEED_BOARDS_STATE_ = 'Board lists state.json', FEED_P_BOARDS_ = 'PR_FEED_BOARD_SEQ';
// Q-056 (decision G): his Send now and Wait until after presses, { <boardKey>: { <fileKey>: { at, version, until, send } } }, in a script property
// (not the state file, which a run rewrites as a whole), so a press made while a run is on is never lost.
var FEED_P_HOLDS_ = 'PR_FEED_HOLDS';
/** An instant with its offset and seconds, as the board list writes them (publishedAt). */
function feedInstantOf_(nowMs) {
  // bug-check: the offset from the instant itself, so the fall-back hour (1 to 2 am, first Sunday of November, read two ways) still has one.
  // Q-059: one rule with the board lists' publishedAt (Core.engineInstantAt).
  return Core.engineInstantAt(nowMs, feedLocalOf_);
}
function feedBoardsStateRead_(ex) {
  try { var it = ex.getFilesByName(FEED_BOARDS_STATE_); while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; var s = JSON.parse(f.getBlob().getDataAsString('UTF-8')) || {}; s.boards = s.boards || {}; return s; } } catch (e) { console.warn('Board lists state unreadable; the next lists recover their numbers from Drive: ' + e.message); }
  return { v: 1, boards: {} };
}
function feedBoardsStateWrite_(ex, s) {
  var text = JSON.stringify(s), it = ex.getFilesByName(FEED_BOARDS_STATE_);
  while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; f.setContent(text); return; }
  ex.createFile(FEED_BOARDS_STATE_, text, 'application/json');
}
/** A child folder by name (made when asked), skipping trashed ones. */
function feedBoardsChild_(parent, name, make) {
  var it = parent.getFoldersByName(name); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; }
  return make ? parent.createFolder(name) : null;
}
function feedBoardsFileIn_(dir, name) { var it = dir.getFilesByName(name); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; } return null; }
/** How many items not in the trash have this name in this folder (P4: Drive for desktop would show the second as "name (1)"). */
function feedBoardsNamed_(dir, name) {
  var n = 0; [dir.getFilesByName(name), dir.getFoldersByName(name)].forEach(function (it) { while (it.hasNext()) { if (!importsTrashed_(it.next())) n++; } });
  return n;
}
/** An item's path under the PiRaiders folder (rootId), '/'-separated, or { why }: elsewhere in Drive, or a name twice in its folder. */
function feedBoardsPath_(item, rootId, cache) {
  var names = [String(item.getName())], cur = item;
  for (var depth = 0; depth < 40; depth++) {
    var ps = cur.getParents(); if (!ps.hasNext()) return { why: 'it isn’t in the PiRaiders folder, so the playback computer can’t find it' };
    var p = ps.next(), pid = String(p.getId()), k = pid + '/' + names[0];
    if (!(k in cache)) cache[k] = feedBoardsNamed_(p, names[0]);
    if (cache[k] > 1) return { why: 'another item in its folder has the same name (“' + names[0] + '”): rename or remove one' };
    if (pid === String(rootId)) return { path: names.join('/') };
    names.unshift(String(p.getName())); cur = p;
  }
  return { why: 'it is too deep in Drive' };
}
/** Drive's facts about one file for a board list (P4): { size, md5, sha256, mime, name, path } or { why } in his words. The feed's ledger gives
 * a SHA-256 when it hashed the same bytes (pictures only); a video's stays null (S-d). */
/* The whole season (season-list.md N4): a file only a later game uses is looked at again after 6 hours (a file with a problem, after 1). A run
 * spends FEED_BOARDS_LOOK_MS_ on them, however long this week's files took, and looks at no more than a few once it has run past stopAt, so a
 * season's worth of files never holds up a run nor waits for ever; past that, what the last look said, or { why, later } when there was none.
 * known: { <driveId>: { ..., at } }, kept in Board lists state.json. */
var FEED_BOARDS_AGE_ = 6 * 3600000, FEED_BOARDS_AGE_WHY_ = 3600000, FEED_BOARDS_LOOK_MS_ = 20000, FEED_BOARDS_RUN_MS_ = 90000, FEED_BOARDS_FEW_ = 5;
function feedBoardsDrive_(rootId, ledger, known, stopAt) {
  var seen = {}, cache = {}, spent = 0, looks = 0; known = known || {};
  var look = function (id) {
    var f, out;
    try { f = Drive.Files.get(id, { fields: 'id,mimeType,md5Checksum,size,trashed', supportsAllDrives: true }) || {}; } catch (e) { return { why: 'Drive can’t find it (deleted, or not yours)', unsure: !/not found|\b404\b/i.test(String(e && e.message)) }; }
    var mime = String(f.mimeType || '');
    if (f.trashed) out = { why: 'it is in Drive’s trash' };
    else if (mime === 'application/vnd.google-apps.shortcut') out = { why: 'it is a shortcut: point it at the file itself' };
    else if (/^application\/vnd\.google-apps\./.test(mime)) out = { why: 'it is a Google file (Docs, Sheets or Slides), which a display can’t play' };
    else if (!f.md5Checksum || !(+f.size > 0)) out = { why: 'Drive gives it no size or checksum yet' };
    else {
      var p; try { p = feedBoardsPath_(DriveApp.getFileById(id), rootId, cache); } catch (e2) { p = { why: 'Drive can’t find it (deleted, or not yours)' }; }
      if (p.why) out = { why: p.why };
      else {
        var L = ledger[id], md5 = String(f.md5Checksum);
        out = { size: +f.size, md5: md5, mime: mime, name: p.path.split('/').pop(), path: p.path, sha256: L && L.md5 === md5 && /^[0-9a-f]{64}$/.test(String(L.sha256 || '')) ? String(L.sha256) : null };
      }
    }
    if (out.why && f.md5Checksum) out.md5 = String(f.md5Checksum);  // no list takes it, but a mark to stay still names it
    return out;
  };
  return function (id, later) {
    id = String(id || ''); if (seen[id]) return seen[id];
    var k = known[id], now = Date.now(), was = null;
    if (k && +k.at) { was = Object.assign({}, k); delete was.at; }
    if (later && was && now - +k.at < (was.why ? FEED_BOARDS_AGE_WHY_ : FEED_BOARDS_AGE_)) return (seen[id] = was);
    if (later && (spent >= FEED_BOARDS_LOOK_MS_ || (now >= stopAt && looks >= FEED_BOARDS_FEW_))) return was ? (seen[id] = was) : { why: 'it waits its turn to be looked at in Drive', later: true };
    var out = look(id); if (later) { looks++; spent += Date.now() - now; }
    var unsure = out.unsure; delete out.unsure;
    if (later && unsure && was && !was.why) return (seen[id] = was);  // Drive was only busy: the file stays on the list as last seen
    known[id] = Object.assign({ at: now }, out);
    return (seen[id] = out);
  };
}
/** The lease is still ours (owner and fence): every write of a list checks it inside the lock. */
function feedBoardsOwn_(run) { var l = feedGet_(FEED_P_.lease); return !!(l && l.owner === run.owner && +l.fence === +run.fence); }
/** S-h: the Hype Videos folder (a free link in Settings) is outside the PiRaiders folder: no video in it can reach a board computer. */
function feedBoardsHypeOutside_(S, year, rootId) {
  var id = String(S[Core.hypeKey('folder', year)] || ''); if (!id) return false;
  try { var p = feedBoardsPath_(DriveApp.getFolderById(id), rootId, {}); return !!p.why && !/same name/.test(p.why); } catch (e) { return false; }
}
/** stay.json beside every list ever written (docs/engine/courier/stay.md): the files marked to stay, the same for each computer. None is written
 * before the first mark; after that one is there even when it names nothing, so taking a mark off reaches the couriers too. Drive is only
 * looked at when something changed, and once a day. */
function feedBoardsStay_(run, M, st, top, drive, nowMs) {
  if (Core.stayBroken(M.settings)) { console.warn('Marked to stay: the setting can’t be read, so the couriers keep the marks they have.'); return; }
  var keys = Object.keys(st.boards).filter(function (k) { return +st.boards[k].seq > 0; }).sort(), day = feedLocalOf_(nowMs).slice(0, 10), marked = Core.stayList(M.settings).length > 0, was = st.stay || null;
  if (!was && !marked && st.stayNone === day) return;
  if (was) (was.boards || []).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); keys.sort();
  var older = Core.courierStayOlder(M, st.boards), r = was ? Core.courierStay(M, was, [], drive, older) : null, sum = function (x) { return day + '|' + keys.join() + '|' + x.files.join(); };
  if (r && was.sum === sum(r)) { st.stay = Object.assign(r.state, { sum: was.sum, boards: was.boards || [] }); return; }
  if (!was) { var it = top.getFolders(); while (it.hasNext()) { var g = it.next(); if (!importsTrashed_(g) && keys.indexOf(g.getName()) < 0 && feedBoardsFileIn_(g, 'list.json')) keys.push(g.getName()); } keys.sort(); }  // the state was lost: a display turned off isn’t in the new one
  var dirs = keys.map(function (k) {
    feedRenew_(run); var d = feedBoardsChild_(top, k, false), f = d && feedBoardsFileIn_(d, 'stay.json');
    return { key: k, dir: d, file: f, was: f ? Core.courierStayRead(f.getBlob().getDataAsString('UTF-8')) : null };
  }).filter(function (x) { return x.dir; });
  if (!r) {
    if (!marked && !dirs.some(function (x) { return x.file; })) { st.stayNone = day; return; }
    r = Core.courierStay(M, null, dirs.reduce(function (a, x) { return a.concat(x.was ? x.was.files : []); }, []), drive, older);
  }
  dirs.forEach(function (x) {
    if (x.was && x.was.files.join() === r.files.join()) return;
    feedLocked_(function () {
      if (!feedBoardsOwn_(run)) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
      // The number is the time in seconds, so it goes up even after the state and the file on Drive were both lost.
      var text = Core.engineJson(Core.courierStayDoc(x.key, Math.max(Math.floor(nowMs / 1000), x.was ? x.was.seq + 1 : 1), r.files));
      if (x.file) x.file.setContent(text); else x.dir.createFile('stay.json', text, 'application/json');
    });
  });
  st.stay = Object.assign(r.state, { sum: sum(r), boards: keys });
}
/** One pass over every board (Boards rows of Kind Board): build each list, and write it (colours.json first) when it changed, when the day
 * changed, or when Drive has no list.json. only: just this row's (pairing it). → { written, boards } or null (the feed is off, no PiRaiders folder, or the lease is busy). */
function feedBoardsRun_(nowMs, only) {
  var db = dbReadAll_(), S = Core.settingsMap(db);
  if (!Core.feedOn(S) || !feedService_()) return null;
  var F = feedFolders_(S), root = F ? driveMainFolder_(S) : null; if (!F || !root) return null;
  if (!only) feedPairedTry_(F, db.Boards);
  var T = feedTree_(F.to), owner = 'boards-' + Utilities.getUuid(), lease = feedLeaseTake_(T, owner);
  if (!lease) return null;  // a deck run holds it: the next run writes the lists
  var run = { owner: owner, fence: lease.fence, renewed: Date.now() }, out = { written: 0, boards: 0 };
  try {
    nowMs = +nowMs || Date.now();
    var nowLocal = feedLocalOf_(nowMs), today = nowLocal.slice(0, 10), year = String(S['Active School Year'] || '');
    var M = Core.buildModel(db, { year: year, now: nowLocal.slice(0, 16) }), st = feedBoardsStateRead_(F.exchange), pub = feedStateRead_(F.exchange);
    var known = st.known = st.known || {}, asked = {}, facts = feedBoardsDrive_(root.getId(), pub.ledger || {}, known, Date.now() + FEED_BOARDS_RUN_MS_), drive = function (id, later) { asked[id] = 1; return facts(id, later); }, top = feedBoardsChild_(F.exchange, FEED_BOARDS_, true), rootId = String(root.getId());
    st.hypeOutside = feedBoardsHypeOutside_(S, year, rootId);
    var presses = feedGet_(FEED_P_HOLDS_) || {}, stale = [];
    var keys = feedKeys_(), pairedOn = {}; feedPcs_().forEach(function (q) { if (q.board && keys[q.id]) pairedOn[String(q.board)] = 1; });
    // A playback system's own list: only once it is paired, or while a paired Engine still reads it under its scoreboard's old key.
    var oldFor = {}; M.boards.forEach(function (b) { if (pairedOn[b.key]) Core.boardEngineOld(M, b).forEach(function (k) { oldFor[k] = 1; }); });
    var ownList = function (bd) { return pairedOn[bd.key] ? Core.boardLists(M, bd.key).indexOf(bd.key) >= 0 : !!oldFor[bd.key]; };
    M.boards.filter(function (bd) { return bd.kind === 'Board' || (Core.boardIsMachine(bd) && (ownList(bd) || (st.boards[bd.key] || {}).seq)); }).forEach(function (bd) {  
      if (only && bd.key !== only) return;
      var b = st.boards[bd.key] || {}, last = bd.kind !== 'Board' && !ownList(bd);  // last: it has no list of its own any more (its Kind changed, or it serves a scoreboard), so it ends empty
      if (last && b.off) return;
      if (!bd.active && (b.off || !b.seq)) return;  // S-h: a board turned off gets its last list once (only if it ever had one)
      feedRenew_(run); out.boards++;
      var dir = feedBoardsChild_(top, bd.key, true), have = feedBoardsFileIn_(dir, 'list.json');
      // 4.6's recovery for versions: what Drive's list holds counts too.
      var prior = null; try { prior = have ? JSON.parse(have.getBlob().getDataAsString('UTF-8')) : null; } catch (e) { prior = null; }
      var journal = b.journal || null;
      if (prior && Array.isArray(prior.files) && +prior.listSequence > +((journal && journal.top) || 0)) journal = Core.engineJournalAdd(journal, { listSequence: +prior.listSequence, files: prior.files });
      // S-a: the colours file, and for an Engine the school names. Its version (4.6): the same bytes keep the one they had; new bytes go above every version the state, the journal or Drive's list holds.
      var cpath = feedBoardsPath_(dir, rootId, {}), dataFile = function (part, name, was, doc, wrong) {
        if (!doc || last || Core.boardOwnList(bd) || cpath.why || wrong) return null;
        var text = Core.engineJson(doc), bytes = Core.engineUtf8(text), md5 = feedHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes)), v = 0;
        var seen = ((journal && journal.files && journal.files[bd.key + '-' + part]) || []).slice(); if (was) seen.push({ version: +was.version, md5: was.md5 });
        seen.forEach(function (x) { if (x.md5 === md5 && +x.version > v) v = +x.version; });
        if (!v) v = seen.reduce(function (m, x) { return Math.max(m, +x.version || 0); }, 0) + 1;
        return { entry: { size: bytes.length, md5: md5, sha256: Core.engineSha256(bytes), version: v, drivePath: cpath.path + '/' + name }, state: { md5: md5, version: v }, write: function () {
          var there = feedBoardsFileIn_(dir, name); if (there && was && was.md5 === md5) return;
          if (there) there.setContent(text); else dir.createFile(name, text, 'application/json');
        } };
      };
      var cdoc = Core.courierColours(M, bd.key), sdoc = Core.courierSchoolNames(M, bd.key);
      var colours = dataFile('COLOURS', 'colours.json', b.colours, cdoc, Core.courierColoursShape(cdoc)), schools = dataFile('SCHOOLS', 'schools.json', b.schools, sdoc, sdoc && Core.courierSchoolNamesShape(sdoc));
      // Q-056 (decision G): his Send now presses ride on the version he pressed them for, until that game ends (courierBoardList checks both).
      var mine = presses[bd.key] || {}, sends = {};
      Object.keys(mine).forEach(function (k) { if (mine[k] && mine[k].send === true) sends[k] = mine[k]; });
      var r = Core.courierBoardList(M, bd.key, { localOf: feedLocalOf_, nowMs: nowMs, listSequence: 1, drive: drive, colours: colours && colours.entry, schools: schools && schools.entry, versions: b.versions || {}, journal: journal, sendNow: sends, last: last, logosOnly: !pairedOn[bd.key] });
      if (!r.list) { b.why = r.why; st.boards[bd.key] = b; return; }
      var kept = Core.courierHoldKeep(mine, r.versions, nowMs);
      Object.keys(mine).forEach(function (k) { if (!kept[k]) stale.push([bd.key, k, mine[k] && mine[k].at]); });  // a newer version or the game's end clears it
      var bare = Core.courierListBare(r.list);
      if (have && bare === b.bare && b.day === today) { b.left = r.left; b.fresh = r.fresh || []; b.holds = r.holds || []; b.windows = r.list.windows; b.names = r.names || {};
        b.logos = r.list.files.filter(function (e) { return e.kind === 'logo'; }).map(function (e) { return e.fileKey; });  // Q-057 bug-check: an unchanged list keeps its logo keys too
        st.boards[bd.key] = b; return; }
      feedLocked_(function () {
        if (!feedBoardsOwn_(run)) throw Object.assign(new Error('Another run took over publishing.'), { lost: true });
        var props = feedGet_(FEED_P_BOARDS_) || {}, seq = Math.max(+b.seq || 0, +props[bd.key] || 0, prior ? +prior.listSequence || 0 : 0, +((journal && journal.top) || 0)) + 1;
        if (seq > Core.COURIER_LIMITS.seq) throw new Error('The display list numbers ran out for ' + bd.name + '.');
        props[bd.key] = seq; feedSet_(FEED_P_BOARDS_, props);  // the number is saved before it is used (4.6)
        var list = Object.assign({}, r.list, { listSequence: seq });
        [colours, schools].forEach(function (f) { if (f) f.write(); });  // before the list that points at them
        var text = Core.engineJson(list);
        if (have) have.setContent(text); else dir.createFile('list.json', text, 'application/json');
        b = { seq: seq, bare: bare, day: today, at: nowLocal.slice(0, 16), files: list.files.length, versions: r.versions, journal: Core.engineJournalAdd(journal, list), colours: colours ? colours.state : b.colours || null, schools: schools ? schools.state : b.schools || null,
          left: r.left, off: !bd.active || last, why: '', fresh: r.fresh || [],  // Q-055 (decision N): its stills and videos with no button yet
          holds: r.holds || [], windows: r.list.windows,  // Q-056 (decision G): what its courier holds while a game is on
          names: r.names || {},  // Q-058: his names for each listed file (Needs you's courier failures)
          logos: list.files.filter(function (e) { return e.kind === 'logo'; }).map(function (e) { return e.fileKey; }) };  // Q-057 (decision J): the Health check's logos n of n
        st.boards[bd.key] = b; out.written++;
      });
    });
    feedBoardsStay_(run, M, st, top, function (id) { return drive(id, true); }, nowMs);
    if (!only) Object.keys(known).forEach(function (id) { if (!asked[id]) delete known[id]; });  // files no list asks for any more
    // Q-056: drop the presses that no longer count; a press he made during this run (another at) stays.
    if (stale.length) feedLocked_(function () {
      var cur = feedGet_(FEED_P_HOLDS_) || {};
      stale.forEach(function (s) { var x = cur[s[0]] && cur[s[0]][s[1]]; if (x && x.at === s[2]) { delete cur[s[0]][s[1]]; if (!Object.keys(cur[s[0]]).length) delete cur[s[0]]; } });
      feedSet_(FEED_P_HOLDS_, cur);
    });
  } catch (e) {
    out.error = String((e && e.message) || e); console.warn('Board lists: ' + out.error);
  } finally {
    // Q-059: the state is written while the lease is still ours, so a run started once it goes (Send now too) never has its newer state
    // overwritten by this older one.
    try { feedBoardsStateWrite_(F.exchange, st); } catch (e) { console.warn('Board lists state not saved (the next run recovers from Drive): ' + e.message); }
    feedRelease_(run.owner, run.fence);
  }
  return out;
}
/** What Settings › General › Event feed shows of the board lists: per board its last list and what was left out, in his words. Read only. */
function feedBoardsStatus_(F, db) {
  var st = feedBoardsStateRead_(F.exchange), M = null, names = {}, out = { hypeOutside: !!st.hypeOutside, boards: [] };
  (db['Event Files'] || []).forEach(function (r) { names[String(r['File Key'])] = { name: String(r.Name || 'A display file'), event: String(r['Event Key'] || '') }; });
  (db['Board Buttons'] || []).forEach(function (r) { names[String(r['Button Key'])] = { name: String(r.Label || r.Name || 'Season media') }; });
  (db.Schools || []).forEach(function (r) { names[String(r['School Key'])] = { name: String(r.School || 'A school') + ' logo' }; });
  (db.Boards || []).forEach(function (r) {
    var k = String(r['Board Key']), b = st.boards[k]; if (!b) return;
    var left = (b.left || []).map(function (x) { var n = names[x.fileKey] || { name: Core.courierDataName(x.fileKey) || x.fileKey }; return { name: n.name, event: n.event || '', why: String(x.why || '') }; });
    out.boards.push({ key: k, name: String(r.Name || k), seq: +b.seq || 0, at: String(b.at || ''), files: +b.files || 0, off: !!b.off, why: String(b.why || ''), left: left.slice(0, 20), leftMore: Math.max(0, left.length - 20) });
  });
  return out;
}
