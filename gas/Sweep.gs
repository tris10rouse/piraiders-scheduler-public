/* Q-072 (his words, Dec 3: "move all the ones out of there that will not break the app into a trash folder that I can delete. And implement a
 * background cleanup of old files in the app"): the exchange cleans itself. Contract 3.4's garbage collection, turned on.
 *
 * On the feed's timed job, after everything else: once right after this update installs, then at most once a night (1:00 to 5:00 Central),
 * Core.engineSweepDue. Under the publication lease (4.2) for the whole sweep, with the owner and fence checked again inside a short hold of
 * the script lock before each move (4.6a), so a run that lost the lease moves nothing more:
 *   1. list To Engine › selections: each selection's current.json and its generation folders; read each generation's manifest once (its
 *      asset names are kept in Cleanup state.json beside To Engine: a manifest never changes, so it is read only once, ever);
 *   2. list To Engine › assets;
 *   3. Core.engineSweepPlan: a generation out of its selection’s current + 3 for 7 days (the Engine agreed, its row Q-088; Q-091), never one
 *      catalog.json names (the Engine’s condition), and an
 *      asset no generation left names, older than 7 days;
 *   4. move each to PiRaiders › Old exchange files (safe to delete), beside the exchange (a playback PC never syncs it). Nothing is deleted.
 * Never touched: feed.json, catalog.json, .publisher, any current.json, Publisher state.json, Board lists state.json, To Boards (the courier
 * contract has no rule for retiring a list), and in From Engine any folder but one no playback system
 * row points to, made 14 days ago with nothing written for 14 days (SWEEP_FROM_ON_, on since Q-091). A sweep cut short (5 minutes into the job) keeps what it read and goes on at the next run.
 * No student data anywhere here: the exchange holds pictures and decks only. */
var SWEEP_STATE_ = 'Cleanup state.json', SWEEP_BUDGET_MS_ = 300000, SWEEP_MOVES_MAX_ = 400;
var SWEEP_GRACE_DAYS_ = 7;     // contract 3.4: the Engine agreed to 7 (Q-091; docs/engine/Q-072-cleanup.md, its row Q-088)
var SWEEP_FROM_ON_ = true;     // From Engine's old pairing folders: the Engine agreed (Q-091, the same doc; contract 3.6 and 8.1)
var SWEEP_SEL_RE_ = /^(sel|gfx)_[0-9a-f]{32}$/;

function sweepState0_() { return { v: 1, done: false, day: '', refs: {}, moved: 0, folderId: '', last: null }; }
function sweepStateRead_(ex) {
  try { var it = ex.getFilesByName(SWEEP_STATE_); while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; return Object.assign(sweepState0_(), JSON.parse(f.getBlob().getDataAsString('UTF-8')) || {}); } }
  catch (e) { console.warn('Cleanup state unreadable; starting again (it only costs reading the manifests once more): ' + e.message); }
  return sweepState0_();
}
function sweepStateWrite_(ex, st) {
  var text = JSON.stringify(st), it = ex.getFilesByName(SWEEP_STATE_);
  while (it.hasNext()) { var f = it.next(); if (importsTrashed_(f)) continue; f.setContent(text); return; }
  ex.createFile(SWEEP_STATE_, text, 'application/json');
}
function sweepMs_(item) { try { var d = item.getDateCreated(); return d ? new Date(d).getTime() : NaN; } catch (e) { return NaN; } }
function sweepLive_(it) { var out = []; while (it.hasNext()) { var x = it.next(); if (!importsTrashed_(x)) out.push(x); } return out; }
function sweepFile_(dir, name) { var L = sweepLive_(dir.getFilesByName(name)); return L.length ? L[0] : null; }
/** PiRaiders › Old exchange files (safe to delete): beside the exchange folder, made when needed (he may delete it any time). */
function sweepOldFolder_(F) {
  var ps = F.exchange.getParents(), top = ps.hasNext() ? ps.next() : null;
  if (!top) throw new Error('The exchange folder has no parent folder.');
  return engUpdChild_(top, Core.ENGINE_SWEEP.old, true);
}
/** Still ours? Inside a short hold of the script lock (4.6a), then the move, one item per hold. */
function sweepMove_(run, item, to) {
  return feedLocked_(function () {
    var l = feedGet_(FEED_P_.lease);
    if (!(l && l.owner === run.owner && +l.fence === +run.fence)) throw Object.assign(new Error('Another run took over the exchange.'), { lost: true });
    item.moveTo(to); return true;
  });
}
/** The From Engine › <id> folders and the newest file in each (part two, on since the Engine agreed: Q-091). */
function sweepFromLeaves_(F) {
  var from = engUpdChild_(F.exchange, FEED_FROM_, false); if (!from) return [];
  return sweepLive_(from.getFolders()).map(function (leaf) {
    var last = 0;
    try {
      [leaf].concat(sweepLive_(leaf.getFoldersByName(FEED_REPORTS_))).forEach(function (d) {
        var r = Drive.Files.list({ q: "'" + d.getId() + "' in parents", orderBy: 'modifiedTime desc', pageSize: 1, fields: 'files(modifiedTime)', supportsAllDrives: true, includeItemsFromAllDrives: true }) || {};
        (r.files || []).forEach(function (f) { var t = Date.parse(String(f.modifiedTime || '')); if (!(t <= last)) last = t; });
      });
    } catch (e) { last = NaN; }  // can't tell: it stays
    return { name: String(leaf.getName()), created: sweepMs_(leaf), last: last, obj: leaf };
  });
}

/** One sweep. o: { t0 (the job's start, ms), force (a test or a rerun: ignore the night) }. → { moved, gens, assets, from, stopped, busy, due }. */
function sweepRun_(o) {
  o = o || {};
  var t0 = +o.t0 || Date.now(), S = Core.settingsMap(dbRead_(['Settings']));
  if (!Core.feedOn(S) || !feedService_()) return { off: true };
  var F = feedFolders_(S); if (!F) return { off: true };
  var st = sweepStateRead_(F.exchange), nowLocal = dbNow_();
  if (!o.force && !Core.engineSweepDue(st, nowLocal)) return { due: false };
  var T = feedTree_(F.to), owner = Utilities.getUuid(), lease = feedLeaseTake_(T, owner);
  if (!lease) return { busy: true, moved: 0 };
  var run = { owner: owner, fence: lease.fence, renewed: Date.now() }, out = { moved: 0, gens: 0, assets: 0, from: 0 }, refs = st.refs || {};
  var late = function () { if (Date.now() - t0 > SWEEP_BUDGET_MS_) throw Object.assign(new Error('time'), { stop: true }); feedRenew_(run); };
  try {
    var sels = {}, seen = {}, objs = {};
    // The media's selections and the graphics' lineups (GRAPHICS_1.md section 3: the same clean-up), whose ids never meet.
    [['selections', 'manifest.json'], ['graphics/lineups', 'lineup.json']].forEach(function (w) { var selDir = T.dir(w[0], false); if (selDir) sweepLive_(selDir.getFolders()).forEach(function (sd) {
      var sel = String(sd.getName()); if (!SWEEP_SEL_RE_.test(sel)) return;
      late();
      var cf = sweepFile_(sd, 'current.json'), cur = null;
      if (cf) { try { cur = +JSON.parse(cf.getBlob().getDataAsString('UTF-8')).generationSequence; } catch (e) { cur = NaN; } if (!(cur > 0)) cur = NaN; }  // unreadable: every generation stays
      var gd = engUpdChild_(sd, 'generations', false), gens = [];
      if (gd) sweepLive_(gd.getFolders()).forEach(function (g) {
        var name = String(g.getName()), k = sel + '/' + name; seen[k] = 1; objs['g:' + k] = g;
        gens.push({ name: name, created: sweepMs_(g) });
        if (refs[k]) return;
        late();
        var mf = sweepFile_(g, w[1]);
        if (!mf) { refs[k] = []; return; }  // a folder whose manifest was never written names nothing
        var r = Core.engineSweepRefs(mf.getBlob().getDataAsString('UTF-8')); if (r) refs[k] = r;
      });
      sels[sel] = { current: cur, gens: gens };
    }); });
    Object.keys(refs).forEach(function (k) { if (!seen[k]) delete refs[k]; });  // gone (moved, or by hand): forgotten
    var assets = [];
    ['assets', 'graphics/packages'].forEach(function (p) { var ad = T.dir(p, false); if (ad) sweepLive_(ad.getFiles()).forEach(function (f) { var n = String(f.getName()); objs['a:' + n] = f; assets.push({ name: n, created: sweepMs_(f) }); }); });
    var catText = T.read('catalog.json'), gfxText = T.read('graphics/catalog.json'), named = catText === null ? undefined : Core.engineSweepCatalog(catText), gfxNamed = gfxText === null ? undefined : Core.engineSweepCatalog(gfxText);  // Q-091: a generation the catalog names always stays (the Engine's condition); unreadable: none moves
    var plan = Core.engineSweepPlan({ sels: sels, refs: refs, assets: assets, now: Date.now(), graceDays: SWEEP_GRACE_DAYS_, catalog: named === null || gfxNamed === null ? null : named || gfxNamed ? Object.assign({}, named, gfxNamed) : undefined });
    // Videos (VIDEOS_1.md section 5): one the list doesn't name any more, 7 days after it came. A list that can't be read moves none.
    var vd = T.dir('videos/files', false), vText = vd ? T.read('videos/catalog.json') : null, vNames = vText === null ? null : Core.videoFileNames(vText);
    if (vNames) sweepLive_(vd.getFiles()).forEach(function (f) { var n = String(f.getName()); if (!vNames[n] && sweepMs_(f) + SWEEP_GRACE_DAYS_ * 86400000 <= Date.now()) { objs['a:' + n] = f; plan.assets.push(n); } });
    var leaves = [], fromPlan = [];
    if (SWEEP_FROM_ON_) {
      leaves = sweepFromLeaves_(F);
      fromPlan = Core.engineSweepFrom({ leaves: leaves, pointed: feedPcs_().map(function (p) { return String(p.id); }), now: Date.now() });
    }
    var todo = plan.gens.map(function (g) { return { kind: 'gens', obj: objs['g:' + g.sel + '/' + g.name], key: g.sel + '/' + g.name }; })
      .concat(plan.assets.map(function (n) { return { kind: 'assets', obj: objs['a:' + n] }; }))
      .concat(fromPlan.map(function (n) { return { kind: 'from', obj: leaves.filter(function (l) { return l.name === n; })[0].obj }; }));
    if (todo.length) {
      var to = sweepOldFolder_(F);
      if (st.folderId !== String(to.getId())) { st.folderId = String(to.getId()); st.moved = 0; }  // a new folder (he deleted the last one): its own count
      var failed = 0, tried = 0;
      for (var i = 0; i < todo.length && out.moved < SWEEP_MOVES_MAX_; i++) {
        late(); tried++;
        try { sweepMove_(run, todo[i].obj, to); }
        catch (e) { if (e && e.lost) throw e; failed++; console.warn('Exchange clean-up: one item didn’t move (' + ((e && e.message) || e) + ')'); continue; }  // the rest still go
        out.moved++; out[todo[i].kind]++; st.moved = (+st.moved || 0) + 1;
        if (todo[i].key) delete refs[todo[i].key];
      }
      if (tried < todo.length) out.stopped = true;
      if (failed) out.error = Core.plural(failed, 'old file') + ' didn’t move; the next sweep tries again.';
    }
    if (!out.stopped && !out.error) { st.done = true; st.day = nowLocal.slice(0, 10); }
  } catch (e) {
    if (e && e.stop) out.stopped = true;
    else { out.error = String((e && e.message) || e); console.warn('Exchange clean-up: ' + out.error); }
  } finally {
    feedRelease_(run.owner, run.fence);
    if (out.error) st.day = nowLocal.slice(0, 10);  // failed: the next day (Core.engineSweepDue), never every run
    st.error = out.error || '';
    st.refs = refs; st.last = { at: nowLocal.slice(0, 16), moved: out.moved, stopped: !!out.stopped, error: out.error || '' };
    try { sweepStateWrite_(F.exchange, st); } catch (e) { console.warn('Cleanup state not saved (the next sweep reads the manifests again): ' + e.message); }
  }
  return out;
}
/** For Settings › General › Playback Systems: { n, url } while Old exchange files holds what the sweeps moved, else null. Read only. */
function sweepStatus_(F) {
  try {
    var st = sweepStateRead_(F.exchange); if (!st.folderId || !(+st.moved > 0)) return null;
    var f = DriveApp.getFolderById(st.folderId); if (importsTrashed_(f)) return null;
    return { n: +st.moved, url: f.getUrl() };
  } catch (e) { return null; }
}
