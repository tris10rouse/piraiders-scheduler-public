/**
 * 2.61.1: bug-check round fixes (see CHANGELOG).
 * PiRaiders Scheduler 2.52.0: updates that install themselves (his Nov 3 note, decisions 1532–1535).
 *
 * The starter already knows how to check the PiRaiders Updates folder and install a zip (updaterCheck, updaterInstall: the same steps
 * Home › Settings › Updates › Install uses, including the test start that leaves you on the old version if the new one fails). This file
 * calls them at two moments, when Home › Settings › Updates › Install new versions by themselves is on (the default):
 *   - when the app opens (apiAutoUpdate from the page, after it has loaded): a newer zip is installed and the page offers Reload the app;
 *   - in the hourly run (triggerSync_), only when the app hasn't been used for 30 minutes, so nothing changes under an open page.
 * After an install (automatic or by hand), zips older than the newest Updates Keep versions (3) go to Drive's Trash (never the installed one
 * or the one Roll back goes to). Nothing here needs a new starter: no new menu item, trigger or permission.
 */

var AUTO_IDLE_MIN = 30;  // the hourly run waits until the app hasn't been used for this many minutes

/** Every server call the page makes stamps "in use" (cheap: the script cache, 6 hours). */
function noteActivity_() { try { CacheService.getScriptCache().put('PR_APP_ACTIVE', String(Date.now()), 21600); } catch (e) { /* the cache is best effort */ } }
function appIdleMin_() { var v = null; try { v = CacheService.getScriptCache().get('PR_APP_ACTIVE'); } catch (e) { v = null; } return v ? (Date.now() - Number(v)) / 60000 : 99999; }

function autoUpdateOpts_() { var S = {}; try { S = Core.settingsMap(dbRead_(['Settings'])); } catch (e) { S = {}; } return Core.autoUpdateOptions(S); }
function autoUpdateLast_() { try { var v = PropertiesService.getScriptProperties().getProperty('PR_AUTO_LAST'); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function autoUpdateNote_(o) { try { PropertiesService.getScriptProperties().setProperty('PR_AUTO_LAST', JSON.stringify(o)); } catch (e) { /* best effort */ } }

/** Install the newest zip that is newer than the one installed; then tidy the folder. o: { when: 'start' | 'hourly' | 'manual' }.
 * Returns { installed, from, trashed, skipped, error }. Never throws (the hourly run and the page carry on).
 * Bug-check (2.52.0): after Roll back, the zip you rolled back from is never installed again by itself (only a newer one is); a zip that
 * failed its test start is tried once (remembered by its id and date), and the next newest is tried instead. */
function autoUpdate_(o) {
  o = o || {};
  if (typeof updaterCheck !== 'function' || typeof updaterInstall !== 'function') return { skipped: 'manual' };  // pasted files: no Drive folder
  var opt = autoUpdateOpts_(), out = { when: o.when || 'hourly', at: new Date().toISOString(), from: '', installed: '', trashed: 0 };
  if (!opt.auto && o.when !== 'manual') { out.skipped = 'off'; return out; }
  if (o.when === 'hourly' && appIdleMin_() < AUTO_IDLE_MIN) { out.skipped = 'in use'; return out; }
  var props = PropertiesService.getScriptProperties(), failed = {};
  try { failed = JSON.parse(props.getProperty('PR_AUTO_FAILED') || '{}') || {}; } catch (e) { failed = {}; }
  try {
    var info = updaterCheck(), act = info.active;
    out.from = act ? act.version : '';
    if (o.when !== 'manual') {
      var rolledFrom = (info.releases || []).filter(function (r) { return r.previous && act && Core.versionCmp(r.version, act.version) > 0; })[0];
      // 2.61.1 (bug-check, upgrade ladder): the newest version ever installed here; on anything older you chose to go back (two Roll backs
      // or an older Install), so only a version newer than that one installs by itself
      var top = String(props.getProperty('PR_AUTO_TOP') || '');
      if (act && act.version && (!top || Core.versionCmp(act.version, top) > 0)) { top = act.version; props.setProperty('PR_AUTO_TOP', top); }
      if (act && top && Core.versionCmp(act.version, top) < 0 && (!rolledFrom || Core.versionCmp(rolledFrom.version, top) < 0)) rolledFrom = { version: top };
      var cands = (info.releases || []).filter(function (r) {
        if (!r.version || r.problems.length || r.active || (act && Core.versionCmp(r.version, act.version) <= 0)) return false;
        if (rolledFrom && Core.versionCmp(r.version, rolledFrom.version) <= 0) return false;  // you rolled back from it: only something newer
        return failed[r.id] !== (r.date || '') + '|' + r.version;  // failed before (same file): not again
      });
      if (rolledFrom && !cands.length) out.skipped = 'rolled back';
      for (var i = 0; i < cands.length && !out.installed; i++) {
        var r = updaterInstall(cands[i].id);
        if (r && r.ok) { out.installed = r.version; props.setProperty('PR_AUTO_TOP', r.version); info = updaterCheck(); console.log('Updates: installed ' + r.version + ' by itself (' + out.when + ')'); }
        else { out.error = 'Version ' + cands[i].version + ' wasn\u2019t installed: ' + ((r && r.message) || 'its test start failed') + ''; failed[cands[i].id] = (cands[i].date || '') + '|' + cands[i].version; props.setProperty('PR_AUTO_FAILED', JSON.stringify(failed)); }
      }
    }
    if (opt.keep > 0) out.trashed = autoKeep_(info, opt.keep);
  } catch (e) { out.error = String(e.message || e); }  // a busy lock, Drive unavailable: noted, tried again next time
  if (out.installed || out.trashed || out.error) autoUpdateNote_(out);
  return out;
}

/** Move zips older than the newest `keep` versions to Drive's Trash (1534). Only zips you own, in the folder; a trashed zip comes back
 * from Drive's Trash for 30 days. Returns how many went. */
function autoKeep_(info, keep) {
  var ids = Core.updateKeepPlan(info.releases || [], keep, info.active && info.active.id, info.previous && info.previous.id), n = 0;  // 2.61.1: by id too
  ids.forEach(function (id) {
    try {
      var f = DriveApp.getFileById(id); if (f.isTrashed()) return;
      var me = Session.getEffectiveUser().getEmail(), owner = f.getOwner();
      if (!owner || !me || String(owner.getEmail()).toLowerCase() !== String(me).toLowerCase()) return;  // never someone else's file (or one whose owner can't be read)
      f.setTrashed(true); n++;
    } catch (e) { console.warn('Updates: could not trash an old zip: ' + e.message); }
  });
  return n;
}

/** The page, after it loads (when: 'start'), or Tidy the folder now (when: 'manual'). */
function apiAutoUpdate(o) {
  ownerOnly_();
  o = o || {};
  return autoUpdate_({ when: o.when === 'manual' ? 'manual' : 'start' });
}

/** 2.95.3 (R-119 #3, decision 2450; R-150 the installed zip too): the starter's "PiRaiders Updates is shared with N other people" counts every editor, even your own
 * other accounts (Settings › My other accounts). Without a new starter, the app asks again with the rule every private folder uses
 * (backupsShared_): shared only with accounts on that list → the line goes; a link share or anyone else → it stays. Never throws. */
var SHARED_UPDATES_RE = /^Your "PiRaiders Updates" folder is shared with \d+ other/;
/** R-150 (his Nov 13 note): a file in a shared folder is shared with the same people, so the starter's second line ("The installed zip is
 * shared with others") showed too and 2.95.3 never dropped it. The same rule now asks about the installed zip (PR_UPD_ACTIVE's id). */
var SHARED_ZIP_RE = /^The installed zip is shared with others/;
/* R-120 part 2d-1 (docs/roadmap/scopes/R-120-part2d.md, decisions 3899, 3900): every open asked Drive about both (about 2 s on his opens). The answer is
 * remembered for 6 hours (the script cache's longest) per folder or zip, per list of your accounts and per starter line; Check for updates
 * (o.fresh) always asks Drive again and stores the new answer; "can't tell" is never remembered. o.S: the Settings already read (no second read). */
var SHARE_SEEN_S = 21600;
function appUpdatesWarnings_(list, o) {
  o = o || {};
  list = (list || []).slice();
  var props = null; try { props = PropertiesService.getScriptProperties(); } catch (e) { return list; }
  var cache = null; try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  var drop = function (re, idOf, open) {
    var line = list.filter(function (w) { return re.test(String(w)); })[0];
    if (line === undefined) return;
    var id = ''; try { id = String(idOf() || ''); } catch (e) { id = ''; }
    if (!id) return;
    var key = '';
    try { key = 'PR_SHARE_' + Core.hashText([id, String(line)].concat(driveMineList_(o.S)).join('\n')); } catch (e) { key = ''; }
    var seen = null;
    if (key && cache && !o.fresh) { try { seen = cache.get(key); } catch (e) { seen = null; } }
    if (seen !== '0' && seen !== '1') {
      try {
        var it = open(id); if (!it) return;
        it.getEditors(); if (it.getViewers) it.getViewers();  // bug-check: a list that can't be read throws here, so the line stays (backupsShared_ would call it private)
        seen = backupsShared_(it) ? '1' : '0';
      } catch (e) { return; }  // can't tell: the starter's warning stays, and nothing is remembered
      if (key && cache) { try { cache.put(key, seen, SHARE_SEEN_S); } catch (e) { /* best effort */ } }
    }
    if (seen === '0') list = list.filter(function (w) { return !re.test(String(w)); });
  };
  drop(SHARED_UPDATES_RE, function () { return props.getProperty('PR_UPD_FOLDER'); }, function (id) { return DriveApp.getFolderById(id); });
  drop(SHARED_ZIP_RE, function () { var a = JSON.parse(props.getProperty('PR_UPD_ACTIVE') || 'null'); return a && a.id; }, function (id) { return DriveApp.getFileById(id); });
  return list;
}
/** Settings › General › Updates, after Check for updates (the page talks to the starter there): the same check on its list. */
function apiUpdatesWarnings(list) { ownerOnly_(); return appUpdatesWarnings_(Array.isArray(list) ? list.map(String) : [], { fresh: true }); }  // R-120 part 2d-1 (decision 3900): always asks Drive again

/** The hourly part (triggerSync_). */
function autoUpdateHourly_() { var r = autoUpdate_({ when: 'hourly' }); if (r && r.error) console.warn('Updates: ' + r.error); }
