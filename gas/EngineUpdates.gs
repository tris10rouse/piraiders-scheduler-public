/* Q-079 (docs/engine/Q-079-engine-updates.md): Engine updates reach the playback PC through Drive, pulled by the app.
 *
 * On the feed's timed job (after the Engine's reports are read), and at once on Update now:
 *   1. a look, when it is due (Core.engineUpdDue: Fast every 10 minutes, Safe once a night 1:00 to 5:00 Central): the Engine repository's
 *      newest release manifest (format 1, Core.engineReleaseOk) by its public download link: no login, no API, no token;
 *   2. the copy: what Core.engineUpdPick says (the pack when it applies to a version held, else the full parts) into
 *      PiRaiders Broadcast Exchange › Engine updates › <version>, each file's size and SHA-256 checked before it is saved; a few parts a run,
 *      the rest on the next runs;
 *   3. only when every file is there: one note per paired Engine machine (Core.engineUpdNote, signed with its pairing key) marks it complete;
 *      a note is rewritten when his switch, Update now or the key changes;
 *   4. the tidy: the newest full build and the packs since stay (Core.engineUpdKeep); older version folders and a replaced half-copy move to
 *      PiRaiders › Old exchange files (safe to delete). Only folders this file made move; nothing is deleted.
 * State: Script Property PR_ENGINE_UPD { lookedAt, nightOf, retry, err, pending, held, now, wrote, shared, none }. Program files only: no
 * student data anywhere here. Never touches To Boards, From Engine or anything a courier reads.
 *
 * Q-095 (docs/engine/courier/updates.md): the courier's updates run through the same code as a second product (engUpdCourier_): its rows
 * are the paired Daktronics Playback rows, its switch is "Courier Updates: <board key>", its folder Courier updates, its state PR_COURIER_UPD,
 * its formats Core.COURIER_UPD's. The one difference: its release's tag and download host are checked (curUpdFetcher_). No key: public. */
var ENGUPD_P_ = 'PR_ENGINE_UPD', ENGUPD_DIR_ = 'Engine updates', ENGUPD_OLD_ = 'Old exchange files (safe to delete)';
var ENGUPD_URL_ = 'https://github.com/tris10rouse/PiRaiders-Broadcast-Engine/releases/latest/download/';
var ENGUPD_BUDGET_MS_ = 240000;  // no new part starts after 4 minutes of the run (Apps Script stops a run at 6)
var ENGUPD_BUSY_ = 'PR_ENGINE_UPD_BUSY', ENGUPD_NOW_ = 'PR_ENGINE_UPD_NOW';  // one run at a time; Update now's marks live apart, so a run never overwrites them
var CURUPD_WEB_ = 'https://github.com/';

/** The products whose builds the app copies (Q-095). Made when asked, never at load (Core loads in its own file). */
function engUpdEngine_() {
  return { id: 'engine', kinds: ['NDI Playback Engine'], prop: ENGUPD_P_, busy: ENGUPD_BUSY_, nowP: ENGUPD_NOW_, dir: ENGUPD_DIR_, prefix: Core.ENGINE_UPD_PREFIX,
    format: Core.ENGINE_UPD.format, note: Core.ENGINE_UPD.note, fetcher: function () { return engUpdFetch_; } };
}
function engUpdCourier_() {
  return { id: 'courier', kinds: ['Daktronics Playback', 'Switcher', 'Replay'], prop: 'PR_COURIER_UPD', busy: 'PR_COURIER_UPD_BUSY', nowP: 'PR_COURIER_UPD_NOW', dir: 'Courier updates', prefix: Core.COURIER_UPD_PREFIX,
    format: Core.COURIER_UPD.format, note: Core.COURIER_UPD.note, fetcher: curUpdFetcher_ };
}
function engUpdProducts_() { return [engUpdEngine_(), engUpdCourier_()]; }
function engUpdMode_(S, board, P) { return Core.engineUpdMode(S, board, (P || engUpdEngine_()).prefix); }

function engUpdState_(P) { P = P || engUpdEngine_(); var s = feedGet_(P.prop) || {}; s.held = s.held || []; s.wrote = s.wrote || {}; s.shared = s.shared || []; s.now = feedGet_(P.nowP) || {}; return s; }
function engUpdSave_(st, P) { var c = Object.assign({}, st); delete c.now; feedSet_((P || engUpdEngine_()).prop, c); }
/** Bug-check (2.235.0): one run at a time (a timed run copying for minutes and Update now). → a token, or null while another runs (6 minutes at most). */
function engUpdTake_(P) {
  var k = (P || engUpdEngine_()).busy;
  return feedLocked_(function () {
    var b = feedGet_(k), t = Date.now(); if (b && t - +b.at < 360000) return null;
    var me = { at: t, id: String(Utilities.getUuid()) }; feedSet_(k, me); return me;
  });
}
function engUpdFree_(me, P) { var k = (P || engUpdEngine_()).busy; feedLocked_(function () { var b = feedGet_(k); if (b && b.id === me.id) feedSet_(k, null); }); }
/** Update now's marks: { <installationId>: true }. set: add one (and ask the next run to look); drop: the ids whose newest version arrived. */
function engUpdNowSet_(id, P) { var k = (P || engUpdEngine_()).nowP; feedLocked_(function () { var n = feedGet_(k) || {}; if (id) n[id] = true; n._look = true; feedSet_(k, n); }); }
function engUpdNowDrop_(ids, looked, P) {
  if (!ids.length && !looked) return;
  var k = (P || engUpdEngine_()).nowP;
  feedLocked_(function () { var n = feedGet_(k) || {}; ids.forEach(function (id) { delete n[id]; }); if (looked) delete n._look; feedSet_(k, Object.keys(n).length ? n : null); });
}
/** The paired machines of a product: active rows of its Kind (NDI Playback Engine; Q-095: Daktronics Playback, Switcher and Replay) with a pairing and a key.
 * → [{ id, board, email, same, key }] */
function engUpdMachines_(boardsDb, P) {
  var keys = feedKeys_(), rows = {}, kindsOf = (P || engUpdEngine_()).kinds;
  Core.boardList({ Boards: boardsDb || [] }).forEach(function (b) { if (kindsOf.indexOf(b.kind) >= 0 && b.active) rows[b.key] = b; });
  return feedPcs_().filter(function (p) { return p.board && rows[String(p.board)] && keys[p.id]; })
    .map(function (p) { return { id: p.id, board: String(p.board), email: p.email, same: !!p.same, key: keys[p.id] }; });
}
/** Any paired Engine row on Fast (Q-095: or courier row): the feed's job then runs at least every 10 minutes (feedTimed_). */
function engUpdFastOn_() {
  if (!feedPcs_().length) return false;
  var db = dbRead_(['Settings', 'Boards']), S = Core.settingsMap(db);
  return engUpdProducts_().some(function (P) {
    return engUpdMachines_(db.Boards, P).some(function (m) { return engUpdMode_(S, m.board, P) === 'fast'; });
  });
}
/** A fetch that failed → the row's code: a link that isn't GitHub's (the courier), else GitHub didn't answer. */
function engUpdErrCode_(g) { return g.link ? 'LINK' : 'FETCH'; }
/** One download from the newest release. → { ok, code, bytes } (code 404: not published yet, or replaced by a newer release). */
function engUpdFetch_(name) {
  var r; try { r = UrlFetchApp.fetch(ENGUPD_URL_ + encodeURIComponent(name), { muteHttpExceptions: true, followRedirects: true }); }
  catch (e) { console.warn('Engine updates: GitHub didn’t answer: ' + e.message); return { ok: false, code: 0 }; }
  var code = +r.getResponseCode();
  if (code !== 200) return { ok: false, code: code };
  return { ok: true, code: code, bytes: r.getContent(), blob: r.getBlob() };
}
function engUpdSha_(bytes) { return feedHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)); }
function engUpdChild_(parent, name, make) {
  var it = parent.getFoldersByName(name); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; }
  return make ? parent.createFolder(name) : null;
}
function engUpdFile_(dir, name) { var it = dir.getFilesByName(name); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; } return null; }
/** The folder, null when it is gone (trashed or not found), false when Drive failed for another reason (bug-check: a passing error never
 * drops a copy or a held version). */
function engUpdFolderById_(id) {
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; }
  catch (e) { return /not found|no item|no folder|does not exist/i.test(String(e.message || e)) ? null : false; }
}
/** A folder this file made goes to PiRaiders › Old exchange files (safe to delete), beside the exchange folder (never synced by a playback PC). */
function engUpdMoveOld_(F, id) {
  var f = engUpdFolderById_(id); if (f === null) return true; if (!f) return false;  // gone already: done; Drive failed for now: next run
  var top = null; try { var ps = F.exchange.getParents(); top = ps.hasNext() ? ps.next() : null; } catch (e) { top = null; }
  if (!top) return false;
  try { f.moveTo(engUpdChild_(top, ENGUPD_OLD_, true)); return true; } catch (e) { console.warn('Engine updates: couldn’t move an old version: ' + e.message); return false; }
}
/** The files the pending copy needs, from its manifest in its folder. */
function engUpdNeeds_(p, m) { return p.kind === 'pack' ? [{ name: m.pack.name, bytes: m.pack.bytes, sha256: m.pack.sha256 }] : m.parts; }

/** One run of one product. o: { t0 (the job's start, ms), force (Update now) }; P: engUpdEngine_() (when left out) or engUpdCourier_().
 * → { looked, copied, complete, error } for the log. */
function engUpdRun_(o, P) {
  o = o || {}; P = P || engUpdEngine_();
  var t0 = o.t0 || Date.now(), out = { looked: false, copied: 0, complete: '', error: '' };
  var db = dbRead_(['Settings', 'Boards']), S = Core.settingsMap(db);
  if (!Core.feedOn(S)) return out;
  var F = feedFolders_(S); if (!F) return out;
  var mach = engUpdMachines_(db.Boards, P); if (!mach.length) return out;  // no paired machine of this product: nothing to update
  var me = engUpdTake_(P); if (!me) { out.busy = true; return out; }
  try {
    P.fetch = P.fetcher();  // Q-095: the courier's reads the newest release once per run
    var st = engUpdState_(P), nowMs = Date.now(), nowLocal = feedLocalOf_(nowMs), force = !!o.force || !!st.now._look;
    var mode = mach.some(function (m) { return engUpdMode_(S, m.board, P) === 'fast'; }) ? 'fast' : 'safe';
    if (Core.engineUpdDue(st, mode, nowMs, nowLocal, force)) { out.looked = true; engUpdLook_(st, F, nowMs, nowLocal, mode, force, P); }
    if (st.pending) out.copied = engUpdCopy_(st, t0, out, P);
    engUpdTidy_(st, F);
    engUpdShare_(st, F, mach, P);
    var done = engUpdNotes_(st, S, mach, F, P);
    out.error = st.err ? st.err.code : '';
    engUpdSave_(st, P);
    engUpdNowDrop_(done, out.looked && !!st.now._look, P);
  } finally { engUpdFree_(me, P); }
  return out;
}
/** Q-095: every product's run, one after the other (the feed's timed job). A product that fails never stops the next. */
function engUpdRunAll_(o) {
  engUpdProducts_().forEach(function (P) { try { engUpdRun_(o, P); } catch (e) { console.warn((P.id === 'courier' ? 'Courier' : 'Engine') + ' updates: ' + e.message); } });
}
/** The look: the newest manifest. Same as held or as the copy under way: nothing new. */
function engUpdLook_(st, F, nowMs, nowLocal, mode, force, P) {
  P = P || engUpdEngine_(); if (!P.fetch) P.fetch = P.fetcher();
  st.lookedAt = nowMs; st.retry = false;
  var g = P.fetch(Core.ENGINE_UPD.manifest);
  if (!g.ok && g.code !== 404) { st.err = { code: engUpdErrCode_(g), at: dbNow_() }; return; }  // bug-check: Safe looks again the same night
  if (mode === 'safe' && !force) st.nightOf = nowLocal.slice(0, 10);
  if (!g.ok) { st.none = true; st.err = null; return; }
  st.none = false;
  var bytes = g.bytes, m = engUpdRead_(bytes, P);
  if (!m) { st.err = { code: 'MANIFEST', at: dbNow_() }; return; }
  var msha = engUpdSha_(bytes);
  st.err = null;
  // the courier's (updates.md U1): a release whose tag isn't courier-<its version> is not this job's and is not copied
  if (P.id === 'courier' && P.fetch.tag && P.fetch.tag() !== 'courier-' + m.version) return;
  if (st.held.some(function (h) { return h.version === m.version && h.buildSha256 === m.build.sha256; })) return;  // already complete
  if (st.pending && st.pending.msha === msha && engUpdFolderById_(st.pending.folderId) !== null) return;  // the copy under way goes on
  // never go back: a build older than the newest held (or that version built again) is never copied (bug-check)
  if (st.held.some(function (h) { return Core.engineVerCmp(m.version, h.version) <= 0; })) return;
  // the courier's U1a: nor older than the newest ever copied (held or moved since), nor than the copy under way (CI finishing out of order)
  // bug-check: lower only; that same version again (its folder gone from Drive) is copied again
  if (P.id === 'courier' && ((st.top && Core.engineVerCmp(m.version, st.top) < 0) || (st.pending && Core.engineVerCmp(m.version, st.pending.version) < 0))) return;
  var dir = engUpdChild_(F.exchange, P.dir, true);
  if (st.pending) engUpdMoveOld_(F, st.pending.folderId);  // a replaced half-copy is never marked complete
  var was = engUpdChild_(dir, m.version, false); if (was) engUpdMoveOld_(F, was.getId());  // a folder of that name left by an earlier try
  var pick = Core.engineUpdPick(m, P.id === 'courier' ? [] : st.held), folder;  // the courier's U2: always the full parts, never a pack
  try { folder = dir.createFolder(m.version); folder.createFile(Utilities.newBlob(bytes, 'application/json', Core.ENGINE_UPD.manifest)); }
  catch (e) { st.err = { code: 'DRIVE', at: dbNow_() }; console.warn(engUpdWho_(P) + ' updates: ' + e.message); return; }
  st.pending = { version: m.version, commit: m.commit, kind: pick.kind, appliesTo: pick.appliesTo, msha: msha, buildSha256: m.build.sha256, folderId: folder.getId(), total: pick.files.length, done: 0 };
}
function engUpdWho_(P) { return P && P.id === 'courier' ? 'Courier' : 'Engine'; }
/** A manifest's bytes → the checked manifest, or null. The Engine's as Q-079 reads it; the courier's strictly (updates.md M1-M5). */
function engUpdRead_(bytes, P) {
  if (P && P.id === 'courier') return Core.courierReleaseRead(bytes);
  var m = null;
  if (bytes.length <= Core.ENGINE_UPD.manifestMax) { try { m = JSON.parse(Utilities.newBlob(bytes).getDataAsString('UTF-8')); } catch (e) { m = null; } }
  return m && Core.engineReleaseOk(m) ? m : null;
}
/** The copy: each missing file fetched, checked (size, SHA-256) and only then saved. All there: complete. → files saved this run. */
function engUpdCopy_(st, t0, out, P) {
  P = P || engUpdEngine_(); if (!P.fetch) P.fetch = P.fetcher();
  var p = st.pending, folder = engUpdFolderById_(p.folderId), n = 0;
  if (folder === false) return 0;  // Drive failed for now: next run
  if (!folder) { st.pending = null; st.retry = true; return 0; }
  var mf = engUpdFile_(folder, Core.ENGINE_UPD.manifest), m = null;
  try { m = mf ? engUpdRead_(mf.getBlob().getBytes(), P) : null; } catch (e) { m = null; }
  if (!m || (p.kind === 'pack' && !m.pack)) { st.pending = null; st.retry = true; return 0; }
  var need = engUpdNeeds_(p, m), done = 0;
  for (var i = 0; i < need.length; i++) {
    var q = need[i], have = engUpdFile_(folder, q.name);
    if (have && +have.getSize() === q.bytes) { done++; continue; }
    if (Date.now() - t0 > ENGUPD_BUDGET_MS_) break;
    var g = P.fetch(q.name);
    if (!g.ok) { st.err = { code: engUpdErrCode_(g), at: dbNow_() }; if (g.code === 404) st.retry = true; if (g.link) st.drop = true; break; }  // 404: a newer release replaced it; look again. U1: a link off GitHub's hosts drops the copy
    if (g.bytes.length !== q.bytes || engUpdSha_(g.bytes) !== q.sha256) { st.err = { code: 'PART', at: dbNow_() }; st.retry = true; break; }  // never saved
    try { if (have) have.setTrashed(true); folder.createFile(g.blob.setName(q.name)); }
    catch (e) { st.err = { code: 'DRIVE', at: dbNow_() }; console.warn(engUpdWho_(P) + ' updates: ' + e.message); break; }
    done++; n++;
  }
  p.done = done;
  if (st.drop) { delete st.drop; st.pending = null; return n; }  // dropped: the next look starts it again and moves this half-copy to Old exchange files
  if (done === need.length) {
    st.held.push({ version: p.version, commit: p.commit, kind: p.kind, appliesTo: p.appliesTo, msha: p.msha, buildSha256: p.buildSha256, folderId: p.folderId, at: dbNow_() });
    if (!st.top || Core.engineVerCmp(p.version, st.top) > 0) st.top = p.version;  // the newest ever copied (the courier's U1a)
    st.pending = null; st.err = null; if (out) out.complete = p.version;
  }
  return n;
}
/** Keep the newest full build and the packs since it; move the rest to Old exchange files. */
function engUpdTidy_(st, F) {
  var k = Core.engineUpdKeep(st.held), gone = {};
  k.move.forEach(function (v) { st.held.filter(function (h) { return h.version === v; }).forEach(function (h) { if (engUpdMoveOld_(F, h.folderId)) gone[h.folderId] = 1; }); });  // bug-check: kept (and tried again) when the move failed
  st.held = st.held.filter(function (h) { return !gone[h.folderId] && engUpdFolderById_(h.folderId) !== null; });
  Object.keys(st.wrote).forEach(function (w) { if (!st.held.some(function (h) { return w.indexOf(h.folderId + '|') === 0; })) delete st.wrote[w]; });
}
/** A machine on another Google account sees its product's updates folder (view only, no email from Google); his own account needs nothing. */
function engUpdShare_(st, F, mach, P) {
  P = P || engUpdEngine_();
  var want = mach.filter(function (m) { return !m.same && m.email && st.shared.indexOf(m.email) < 0; });
  if (!want.length || !feedService_() || !Drive.Permissions || typeof Drive.Permissions.create !== 'function') return;
  var dir = engUpdChild_(F.exchange, P.dir, true);
  want.forEach(function (m) {
    try { Drive.Permissions.create({ role: 'reader', type: 'user', emailAddress: m.email }, dir.getId(), { sendNotificationEmail: false, supportsAllDrives: true }); st.shared.push(m.email); }
    catch (e) { console.warn(engUpdWho_(P) + ' updates: couldn’t share ' + P.dir + ' with a playback PC: ' + e.message); }
  });
}
/** Each held version gets each machine's signed note; one is written again only when what it says changes. Update now's mark clears
 * once the machine reports the newest version. */
function engUpdNotes_(st, S, mach, F, P) {
  P = P || engUpdEngine_();
  var rs = feedRptStateRead_(F.exchange), newest = st.held.slice().sort(function (a, b) { return Core.engineVerCmp(b.version, a.version); })[0], done = [];
  Object.keys(st.now).forEach(function (id) {
    if (id === '_look') return;
    var run = rs[id] && rs[id].engineVersion ? rs[id].engineVersion.v : '';
    if (!mach.some(function (m) { return m.id === id; }) || (newest && !st.pending && run && !Core.engineBuildUnknown(run, newest.version) && Core.engineVerCmp(run, newest.version) >= 0)) { delete st.now[id]; done.push(id); }
  });
  // the courier's U1a: a note only for the newest version held, never an older one after a newer was noted
  (P.id === 'courier' ? (newest ? [newest] : []) : st.held).forEach(function (h) {
    var folder = null;
    mach.forEach(function (m) {
      var mode = engUpdMode_(S, m.board, P), now = !!st.now[m.id], sig = [h.folderId, m.id].join('|'), say = [mode, now, m.key.keyId, m.key.hex.slice(0, 8)].join('|');
      if (st.wrote[sig] === say) return;
      folder = folder || engUpdFolderById_(h.folderId); if (!folder) return;
      var note = Core.engineUpdNote({ installationId: m.id, manifest: { version: h.version, commit: h.commit, build: { sha256: h.buildSha256 } }, manifestSha256: h.msha, kind: h.kind,
        appliesTo: h.appliesTo, mode: mode, now: now, completedAt: feedIso_(Date.now()) }, Core.engineHexBytes(m.key.hex), m.key.keyId, P.note);
      var name = Core.engineUpdNoteName(m.id), text = JSON.stringify(note);
      try { var f = engUpdFile_(folder, name); if (f) f.setContent(text); else folder.createFile(name, text, 'application/json'); st.wrote[sig] = say; }
      catch (e) { st.err = { code: 'DRIVE', at: dbNow_() }; console.warn(engUpdWho_(P) + ' updates: ' + e.message); }
    });
  });
  return done;
}
/** What a machine's row shows (Core.engineUpdWords reads it): an NDI Playback Engine row's, or (Q-095) a Daktronics Playback row's.
 * rs: Engine reports state.json (a courier's reports carry its version in engineVersion, report-2.md). */
function engUpdFacts_(S, x, st, rs, P) {
  P = P || engUpdEngine_();
  var newest = st.held.slice().sort(function (a, b) { return Core.engineVerCmp(b.version, a.version); })[0] || null, p = st.pending;
  var run = rs && rs[x.id] && rs[x.id].engineVersion ? rs[x.id].engineVersion.v : '';
  var f = { mode: engUpdMode_(S, x.board, P), running: run, newest: newest ? { version: newest.version } : null, fetching: p ? { version: p.version, done: +p.done || 0, total: +p.total || 0 } : null,
    error: st.err ? { code: st.err.code } : null, now: !!st.now[x.id], none: !!st.none };
  if (P.id === 'courier') f.product = 'courier';
  return f;
}
/** Update now (his press on an NDI Playback Engine row): look at once in either mode, copy what fits, and mark that machine's notes now. */
function apiEngineUpdateNow(p) { return engUpdNow_(p, engUpdEngine_()); }
/** Q-095: Update now on a Daktronics Playback row (its courier). */
function apiCourierUpdateNow(p) { return engUpdNow_(p, engUpdCourier_()); }
function engUpdNow_(p, P) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Boards']), S = Core.settingsMap(db), F = feedFolders_(S);
  if (!F || !Core.feedOn(S)) throw new Error('Make the exchange folder first: Settings › General › Playback Systems › Make the exchange folder.');
  var m = engUpdMachines_(db.Boards, P).filter(function (x) { return x.board === String(p.board || ''); })[0];
  if (!m) throw new Error(P.id === 'courier' ? 'Pair the courier on this row first: Pair….' : 'Pair the Engine on this row first: Pair….');
  engUpdNowSet_(m.id, P);  // a run under way (or the next) looks and writes the mark into the notes
  var r = engUpdRun_({ t0: Date.now(), force: true }, P);
  return { run: r, machines: machinesStatus_(S, F) };
}

/* ---------------------------------------------------------------- Q-095: the courier's builds from its public releases, with no key.
 * updates.md U1: the newest release's link redirects to its tag's link, and that one to a short-lived signed link. Each step is checked
 * before it is fetched. The signed link is never logged or stored. */
var CURUPD_HOSTS_ = ['objects.githubusercontent.com', 'release-assets.githubusercontent.com'];  // updates.md U1: GitHub's download hosts only
/** U1 step 2: the signed link is https on one of GitHub's download hosts, else it is never fetched. */
function curUpdLinkOk_(loc) { var m = /^https:\/\/([^\/?#:@]+)(?:[\/?#]|$)/i.exec(String(loc || '')); return !!m && CURUPD_HOSTS_.indexOf(m[1].toLowerCase()) >= 0; }
function curUpdHeader_(r, name) {
  var h = {}; try { h = r.getHeaders() || {}; } catch (e) { h = {}; }
  var k = Object.keys(h).filter(function (x) { return x.toLowerCase() === name; })[0]; return k ? String(h[k]) : '';
}
function curUpdGet_(url) { return UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: false }); }
function curUpdMoved_(code) { return code === 301 || code === 302 || code === 303 || code === 307 || code === 308; }
/** The tag in the link the newest release answers with, or '' when it isn't a release of the courier's own repository. */
function curUpdTagOf_(loc) {
  var base = CURUPD_WEB_ + Core.COURIER_UPD.repo + '/releases/download/', u = String(loc || '');
  if (u.slice(0, base.length).toLowerCase() !== base.toLowerCase()) return '';
  var m = /^([A-Za-z0-9][A-Za-z0-9._-]*)\/[^\/?#]+$/.exec(u.slice(base.length)); return m ? m[1] : '';
}
/** A run's fetch for the courier: the newest release's tag is read once, then every file by that tag, so two releases never mix. Same
 * answers as engUpdFetch_ (404: not published, or not in that release), plus link (a redirect to somewhere that isn't GitHub's). */
function curUpdFetcher_() {
  var tag = '', web = CURUPD_WEB_ + Core.COURIER_UPD.repo + '/releases/';
  var fetch = function (name) {
    try {
      var r, c;
      if (!tag) {
        r = curUpdGet_(web + 'latest/download/' + Core.ENGINE_UPD.manifest); c = +r.getResponseCode();
        if (!curUpdMoved_(c)) return { ok: false, code: c };
        tag = curUpdTagOf_(curUpdHeader_(r, 'location')); if (!tag) return { ok: false, code: c, link: true };
      }
      r = curUpdGet_(web + 'download/' + tag + '/' + encodeURIComponent(name)); c = +r.getResponseCode();
      if (curUpdMoved_(c)) {
        var loc = curUpdHeader_(r, 'location'); if (!curUpdLinkOk_(loc)) return { ok: false, code: c, link: true };
        r = curUpdGet_(loc); c = +r.getResponseCode();
      }
      if (c !== 200) return { ok: false, code: c };
      return { ok: true, code: 200, bytes: r.getContent(), blob: r.getBlob() };
    } catch (e) { console.warn('Courier updates: GitHub didn’t answer.'); return { ok: false, code: 0 }; }  // never e.message: it could quote the link
  };
  fetch.tag = function () { return tag; };  // U1: the release's tag, checked against its manifest
  return fetch;
}
