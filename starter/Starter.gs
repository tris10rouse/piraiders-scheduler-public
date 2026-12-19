/**
 * PiRaiders Scheduler starter 3 — automatic updates from Google Drive (2.6.0; starter 2 in 2.10.0 adds the scheduled run; starter 3 in 2.77.0 turns on Google’s Drive and Slides services).
 *
 * This is the ONLY code file in the Apps Script project (named Code.gs there), plus appsscript.json.
 * The app itself lives in a release zip (PiRaiders_v2_package.zip) in your Drive folder "PiRaiders Updates".
 * Every run reads the app's code from that zip (cached for speed) and runs it. Installing an update just
 * points the starter at a newer zip; the web app link never changes and no redeploy is needed.
 *
 * You paste this file once. A new starter is only needed when a release says so (Setup › Updates tells you).
 * Run `setup` once from the editor after pasting: it asks for the app's permissions and makes the folder.
 *
 * Generated into dist/starter/Code.gs by tools/build.js. Edit starter/Starter.gs. ES2019 only.
 */

var UPD_VERSION = 3;  // 3 (2.77.0): Google's Drive and Slides services (R-90 Excel and .doc files, R-93 slides to pictures); 2 (2.10.0): adds timedRun_, the one entry for every scheduled job (the weekly email first)
var UPD_FOLDER_NAME = 'PiRaiders Updates';
/* What this starter's manifest allows. Filled in by build.js from gas/appsscript.json. A release that needs
 * more (a new permission or Google service) can't run until the new starter/appsscript.json is pasted. */
var UPD_MANIFEST = /*MANIFEST*/null;
/* Every function name the app hands to a Sheet menu or a trigger. Google calls these by name, so they must
 * exist here. build.js checks this list against the app; Install checks it against each release. */
var UPD_HANDLERS = ['menuOpenApp_', 'menuSync_', 'menuBuildForms_', 'menuTriggerOn_', 'menuTriggerOff_', 'menuBuildSelfReport_',
  'menuHiringSync_', 'menuScheduleView_', 'menuHealth_', 'menuImportOverview_', 'menuCopySetup_', 'menuMigrate_',
  'triggerSync_', 'hiringOnSubmit_', 'hiringTick_', 'timedRun_'];
var UPD_FIRST = ['Schema.gs', 'Core.gs'];  // loaded first; the rest alphabetically (top-level code may use these)
var UPD_CHUNK = 30000;                      // characters per cache entry (a cache entry holds 100 KB; 3 bytes a character at worst)
var UPD_CACHE_SECS = 21600;                 // 6 hours, Google's longest
var UPD_REFRESH_MS = 4 * 3600000;           // re-save the cache when it is older than this, so the hourly sync keeps it warm
var UPD_SCAN_MAX = 12;                      // most zips Check for updates opens in one go
var UPD_G = Function('return this')();
var UPD_SELF = {};  // this file's own entry points, captured before any app code replaces them

/* ================================================================ entry points (Google calls these) */

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.updates) return updPage_('');
  try { updLoad_({ page: true }); }
  catch (err) { return updPage_(updMsg_(err)); }
  try {
    var page = UPD_G.__PRU_LOADED;
    return UPD_G.appPage_(e, HtmlService.createTemplate(page.html));
  } catch (err2) {
    return updPage_('Version ' + UPD_G.__PRU_LOADED.version + ' started, but its page failed: ' + updMsg_(err2));
  }
}

/** The page's one door to the server: google.script.run.api('apiSave', [payload]). */
function api(name, args) {
  updLoad_({});
  if (!/^api[A-Z][A-Za-z0-9]*$/.test(String(name)) || typeof UPD_G[name] !== 'function' || UPD_G[name] === UPD_SELF.api) throw new Error('The app has no server function ' + name + '.');
  return UPD_G[name].apply(null, args || []);
}

/** The Sheet menu. A simple onOpen can't read Drive, so the app's own menu is used when the code is cached;
 * otherwise this file builds the same menu (every item still runs the app's code). */
function onOpen(e) {
  try {
    updLoad_({ cacheOnly: true });
    if (typeof UPD_G.onOpen === 'function' && UPD_G.onOpen !== UPD_SELF.onOpen) { UPD_G.onOpen(e); return; }
  } catch (err) { /* not cached yet: the menu below */ }
  updMenu_();
}
function updMenu_() {
  SpreadsheetApp.getUi().createMenu('PiRaiders').addItem('Open the scheduler', 'menuOpenApp_').addSeparator()
    .addItem('Sync form answers now', 'menuSync_').addItem('Add new shifts to the forms', 'menuBuildForms_')
    .addItem('Turn on hourly answer sync', 'menuTriggerOn_').addItem('Turn off hourly answer sync', 'menuTriggerOff_').addSeparator()
    .addItem('Build the skills check-in form', 'menuBuildSelfReport_').addItem('Sync hiring forms now', 'menuHiringSync_').addSeparator()
    .addItem('Write this month to Schedule View', 'menuScheduleView_').addItem('Check data', 'menuHealth_')
    .addItem('Import from the old Overview sheet…', 'menuImportOverview_').addItem('Copy setup from another PiRaiders workbook…', 'menuCopySetup_')
    .addSeparator().addItem('Migrate from v1 (one time)', 'menuMigrate_')
    .addToUi();
}

/* Menu items and triggers: each hands over to the same-named function in the app. */
function menuOpenApp_() { return updRun_('menuOpenApp_', arguments); }
function menuSync_() { return updRun_('menuSync_', arguments); }
function menuBuildForms_() { return updRun_('menuBuildForms_', arguments); }
function menuTriggerOn_() { return updRun_('menuTriggerOn_', arguments); }
function menuTriggerOff_() { return updRun_('menuTriggerOff_', arguments); }
function menuBuildSelfReport_() { return updRun_('menuBuildSelfReport_', arguments); }
function menuHiringSync_() { return updRun_('menuHiringSync_', arguments); }
function menuScheduleView_() { return updRun_('menuScheduleView_', arguments); }
function menuHealth_() { return updRun_('menuHealth_', arguments); }
function menuImportOverview_() { return updRun_('menuImportOverview_', arguments); }
function menuCopySetup_() { return updRun_('menuCopySetup_', arguments); }
function menuMigrate_() { return updRun_('menuMigrate_', arguments); }
function triggerSync_() { return updRun_('triggerSync_', arguments); }
function hiringOnSubmit_() { return updRun_('hiringOnSubmit_', arguments); }
function hiringTick_() { return updRun_('hiringTick_', arguments); }
/* Starter 2: one door for every scheduled job (the weekly email, and later ones), so a new timed job needs no new starter. */
function timedRun_() { return updRun_('timedRun_', arguments); }

function updRun_(name, args) {
  try { updLoad_({}); }
  catch (err) {
    // Before the first Install, hourly triggers do nothing (no failure email every hour); menu items say why.
    if (err.none && /^(triggerSync_|hiringTick_|hiringOnSubmit_|timedRun_)$/.test(name)) { console.warn(name + ': ' + err.message); return; }
    throw err;
  }
  var f = UPD_G[name];
  if (typeof f !== 'function' || f === UPD_SELF[name]) {
    // A scheduled job left over from a newer version you rolled back from: skip it quietly (no failure email every week).
    if (name === 'timedRun_') { console.warn('Version ' + UPD_G.__PRU_LOADED.version + ' has no scheduled jobs; skipped.'); return; }
    throw new Error('Version ' + UPD_G.__PRU_LOADED.version + ' has no ' + name + '.');
  }
  return f.apply(null, Array.prototype.slice.call(args || []));
}

/* ================================================================ loading the app */

function updProps_() { return PropertiesService.getScriptProperties(); }
function updGet_(k) { var v = updProps_().getProperty(k); if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }
function updSet_(k, v) { if (v === null || v === undefined) updProps_().deleteProperty(k); else updProps_().setProperty(k, JSON.stringify(v)); }
function updMsg_(err) { return String((err && err.message) || err); }

/** Old app files still in the project (from pasting): they would run instead of the installed version. */
function updLeftovers_() {
  var names = ['Core', 'SCHEMA', 'dbReadAll_', 'apiBootstrap', 'appPage_'];
  if (UPD_G.__PRU_LOADED) return UPD_G.__PRU_LOADED.leftover;
  return names.some(function (n) { return typeof UPD_G[n] !== 'undefined'; });
}

function updLoad_(opts) {
  if (UPD_G.__PRU_LOADED) return UPD_G.__PRU_LOADED;
  var leftover = updLeftovers_();
  var act = updGet_('PR_UPD_ACTIVE');
  if (!act) {
    var e0 = new Error('No version is installed yet. Put PiRaiders_v2_package.zip in your Drive folder "' + UPD_FOLDER_NAME + '", then press Install on the Updates page (Check again if it is not listed yet).');
    e0.none = true; throw e0;
  }
  // The code and the page are cached apart: a button click needs only the code (about a third of the size).
  var t0 = Date.now(), hit = updCacheGet_(act, 'gs'), page = opts.page ? updCacheGet_(act, 'page') : null, source = 'cache';
  var code = hit && (!opts.page || page) ? { files: hit.v.files, version: hit.v.version, html: page ? page.v.html : '' } : null;
  if (code && !opts.cacheOnly && hit.age > UPD_REFRESH_MS) {  // keep it warm, but only while the zip is still there and unchanged
    updVerify_(act);
    if (!page) { page = updCacheGet_(act, 'page'); code.html = page ? page.v.html : ''; }
    if (code.html) updCachePut_(act, code); else code = null;
  }
  if (!code) {
    if (opts.cacheOnly) throw new Error('Not cached.');
    source = 'Drive';
    var file = updVerify_(act);
    code = updReadZip_(file);
    if (code.version !== act.version) throw new Error('The zip for version ' + act.version + ' was replaced by version ' + (code.version || '?') + '. Press Check for updates and install it.');
    updCachePut_(act, code);
  }
  var t1 = Date.now();
  updEval_(code);
  if (opts.page && !code.html) throw new Error('The page of version ' + code.version + ' is missing.');
  UPD_G.__PRU_LOADED = { version: code.version, html: code.html, source: source, readMs: t1 - t0, runMs: Date.now() - t1, leftover: leftover };
  return UPD_G.__PRU_LOADED;
}

/** The installed zip must still be in Drive, unchanged since Install (a changed zip is installed again, with its test start). */
function updVerify_(act) {
  var file;
  try { file = DriveApp.getFileById(act.id); } catch (e) { file = null; }
  if (!file || file.isTrashed()) throw new Error('The zip for version ' + act.version + ' (' + act.name + ') was deleted from your Updates folder. Restore it from Drive\'s Trash, or install another version.');
  var now = file.getLastUpdated().getTime();
  if (act.updated && now !== act.updated) {
    // A new date can be only a rename: same code inside means it is still the version you installed.
    var code = act.hash ? updReadZip_(file) : null;
    if (!code || updHash_(code) !== act.hash) throw new Error('The zip for version ' + act.version + ' (' + act.name + ') was changed after you installed it. Press Check for updates and install it again.');
    act.updated = now; act.name = file.getName(); updSet_('PR_UPD_ACTIVE', act);
    updCachePut_(act, code);
  }
  return file;
}

/** A fingerprint of the code and page, to tell a renamed zip from a changed one. */
function updHash_(code) {
  var h = 5381, t = code.version + '\u0000' + code.html + code.files.map(function (f) { return '\u0000' + f.n + '\u0000' + f.s; }).join('');
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return String(h) + ':' + t.length;
}

/** Runs the app's files in order. Each gets its own name, so errors say "Hiring.gs:120". */
function updEval_(code) {
  code.files.forEach(function (f) {
    try { (0, eval)(f.s + '\n//# sourceURL=' + f.n); }
    catch (err) { var e = new Error(f.n + ': ' + updMsg_(err)); e.stack = err.stack; throw e; }
  });
}

/** Reads a release zip: the apps-script/ folder only (the rest of the package is docs and source). */
function updReadZip_(file) {
  var files = [], html = '', manifest = null;
  Utilities.unzip(file.getBlob()).forEach(function (b) {
    var full = String(b.getName()).replace(/\\/g, '/'), m = /(?:^|\/)apps-script\/([^\/]+)$/.exec(full);  // a zip made on Windows can use \
    if (!m || /(^|\/)__MACOSX\//.test(full) || m[1].charAt(0) === '.') return;  // a zip re-made on a Mac carries ._ copies
    var name = m[1];
    if (files.some(function (f) { return f.n === name; })) return;
    if (/\.gs$/.test(name)) files.push({ n: name, s: b.getDataAsString('UTF-8') });
    else if (name === 'Index.html') html = b.getDataAsString('UTF-8');
    else if (name === 'appsscript.json') { try { manifest = JSON.parse(b.getDataAsString('UTF-8')); } catch (e) { manifest = 'bad'; } }
  });
  files.sort(function (a, b) {
    var ia = UPD_FIRST.indexOf(a.n), ib = UPD_FIRST.indexOf(b.n);
    if (ia < 0) ia = 99; if (ib < 0) ib = 99;
    return ia !== ib ? ia - ib : (a.n < b.n ? -1 : a.n > b.n ? 1 : 0);
  });
  var codeGs = files.filter(function (f) { return f.n === 'Code.gs'; })[0];
  var v = codeGs ? /^var APP_VERSION = '([0-9.]+)';/m.exec(codeGs.s) : null;
  return { files: files, html: html, manifest: manifest, version: v ? v[1] : '' };
}

/* The cache holds the unzipped code in pieces, keyed by the zip and its version. */
function updCacheKey_(act, part) { return 'PRU:' + act.id + ':' + act.version + ':' + (act.updated || 0) + ':' + part; }
function updCacheGet_(act, part) {
  try {
    var cache = CacheService.getScriptCache(), key = updCacheKey_(act, part), meta = cache.get(key + ':meta');
    if (!meta) return null;
    meta = JSON.parse(meta);
    var keys = [];
    for (var i = 0; i < meta.n; i++) keys.push(key + ':' + i);
    var got = cache.getAll(keys), parts = [];
    for (var j = 0; j < keys.length; j++) { if (got[keys[j]] === null || got[keys[j]] === undefined) return null; parts.push(got[keys[j]]); }
    return { v: JSON.parse(parts.join('')), age: Date.now() - (meta.t || 0) };
  } catch (e) { return null; }
}
function updCachePut_(act, code) {
  try {
    var put = {}, t = Date.now();
    [['gs', { files: code.files, version: code.version }], ['page', { html: code.html }]].forEach(function (p) {
      var s = JSON.stringify(p[1]), key = updCacheKey_(act, p[0]), n = 0, at = 0;
      while (at < s.length) {
        var end = Math.min(s.length, at + UPD_CHUNK), c = s.charCodeAt(end - 1);
        if (end < s.length && c >= 0xD800 && c <= 0xDBFF) end--;  // never split an emoji (a surrogate pair) between two pieces
        put[key + ':' + n++] = s.slice(at, end); at = end;
      }
      put[key + ':meta'] = JSON.stringify({ n: n, t: t });
    });
    CacheService.getScriptCache().putAll(put, UPD_CACHE_SECS);
    return true;
  } catch (e) { console.warn('Could not cache the app code: ' + updMsg_(e)); return false; }  // it still runs, just reads Drive next time
}

/* ================================================================ checking a release */

function updCmp_(a, b) {
  var x = String(a || '0').split('.'), y = String(b || '0').split('.');
  for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (Number(x[i]) || 0) - (Number(y[i]) || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}

/** What stops this zip from being installed, in plain words. Empty = it can be installed. */
function updProblems_(code) {
  var out = [], names = code.files.map(function (f) { return f.n; });
  if (!code.html || names.indexOf('Code.gs') < 0 || names.indexOf('Core.gs') < 0) return ['This zip has no apps-script folder with the app in it. Use PiRaiders_v2_package.zip from a release.'];
  if (!code.version) return ['Its version number is missing (Code.gs › APP_VERSION).'];
  var all = code.files.map(function (f) { return f.s; }).join('\n');
  if (!/\nfunction appPage_\(/.test('\n' + all) || !/\nfunction api\(/.test('\n' + all)) return ['Version ' + code.version + ' is older than 2.6.0, so it can\'t run from Drive. Only 2.6.0 and later can be installed here.'];
  var need = [], re = /addItem\(\s*'(?:[^'\\]|\\.)*'\s*,\s*'([A-Za-z0-9_$]+)'\s*\)|newTrigger\(\s*'([A-Za-z0-9_$]+)'\s*\)/g, m;
  while ((m = re.exec(all))) { var fn = m[1] || m[2]; if (UPD_HANDLERS.indexOf(fn) < 0 && need.indexOf(fn) < 0) need.push(fn); }
  if (need.length) out.push('Version ' + code.version + ' needs a newer starter (it adds ' + need.join(', ') + '). Paste starter/Code.gs from its package over Code.gs in Apps Script, run setup, then Deploy › Manage deployments › Edit (pencil) › Version: New version › Deploy, and install again.');
  var man = code.manifest;
  if (man === 'bad') out.push('Its appsscript.json can\'t be read.');
  else if (man && UPD_MANIFEST) {
    var scopes = (man.oauthScopes || []).filter(function (s) { return (UPD_MANIFEST.oauthScopes || []).indexOf(s) < 0; });
    var have = ((UPD_MANIFEST.dependencies || {}).enabledAdvancedServices || []).map(function (s) { return s.serviceId + '@' + s.version; });
    var svc = ((man.dependencies || {}).enabledAdvancedServices || []).filter(function (s) { return have.indexOf(s.serviceId + '@' + s.version) < 0; }).map(function (s) { return s.userSymbol || s.serviceId; });
    if (scopes.length || svc.length) out.push('Version ' + code.version + ' needs ' + (svc.length ? 'a Google service (' + svc.join(', ') + ')' : '') + (svc.length && scopes.length ? ' and ' : '') +
      (scopes.length ? 'a new permission (' + scopes.map(function (s) { return s.split('/').pop(); }).join(', ') + ')' : '') +
      '. Paste both starter files from its package (starter/Code.gs over Code.gs and starter/appsscript.json over appsscript.json) in Apps Script, run setup once to approve, then Deploy › Manage deployments › Edit (pencil) › Version: New version › Deploy, and install again.');  // 2.77.0: both (the starter's Code.gs knows its manifest)
  }
  return out;
}

/** Runs the release in this execution, as a real start would, and builds its page. Returns a problem or ''. */
function updTryLoad_(code) {
  try {
    updEval_(code);
    if (String(UPD_G.APP_VERSION) !== code.version) return 'Version ' + code.version + ' loaded, but says it is ' + UPD_G.APP_VERSION + '.';
    if (typeof UPD_G.appPage_ !== 'function' || typeof UPD_G.apiBootstrap !== 'function' || typeof UPD_G.Core !== 'object') return 'Version ' + code.version + ' loaded, but parts of the app are missing.';
    if (UPD_G.api === UPD_SELF.api || UPD_G.triggerSync_ === UPD_SELF.triggerSync_) return 'Version ' + code.version + ' loaded, but Google kept the starter\'s own functions in place, so menus and triggers would not reach the app.';
    var t = HtmlService.createTemplate(code.html);
    t.bootJson = 'null';
    var html = t.evaluate().getContent();
    if (!html || html.length < 1000) return 'Version ' + code.version + ' loaded, but its page came out empty.';
    return '';
  } catch (err) {
    return 'Version ' + code.version + ' failed to start: ' + updMsg_(err);
  }
}

/* ================================================================ the Updates folder */

/** true = yours, false = someone else's, null = can't tell (e.g. a shared drive). */
function updMine_(item) {
  try {
    var o = item.getOwner(), me = Session.getEffectiveUser().getEmail();
    if (!o || !me) return null;
    return String(o.getEmail()).toLowerCase() === String(me).toLowerCase();
  } catch (e) { return null; }
}

function updFolder_(create) {
  var id = updProps_().getProperty('PR_UPD_FOLDER');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* gone: find or make it again */ } }
  // Only a folder you own: anyone can share a folder with the same name with you.
  var it = DriveApp.getFoldersByName(UPD_FOLDER_NAME), folder = null;
  while (it.hasNext()) { var x = it.next(); if (!x.isTrashed() && updMine_(x) === true) { folder = x; break; } }
  if (!folder && create === false) return null;
  if (!folder) folder = DriveApp.createFolder(UPD_FOLDER_NAME);
  updProps_().setProperty('PR_UPD_FOLDER', folder.getId());
  return folder;
}
function updFolderUrl_() { var id = updProps_().getProperty('PR_UPD_FOLDER'); return id ? 'https://drive.google.com/drive/folders/' + id : ''; }

/** Anyone else who can change files in the folder could change what the app runs, with access to student data. */
function updSharingWarnings_(folder, activeId) {
  var out = [], PRIVATE = DriveApp.Access ? DriveApp.Access.PRIVATE : 'PRIVATE';
  try {
    var access = folder.getSharingAccess(), editors = folder.getEditors();
    if (access !== PRIVATE || editors.length) out.push('Your "' + UPD_FOLDER_NAME + '" folder is shared' + (editors.length ? ' with ' + editors.length + ' other ' + (editors.length === 1 ? 'person' : 'people') : ' by link') + '. Anyone who can add or change files there could change what the app runs, with access to student data. In Drive: right-click the folder › Share › remove everyone else and set General access to Restricted.');
  } catch (e) { out.push('Could not check who can open your "' + UPD_FOLDER_NAME + '" folder. Check it by hand in Drive (right-click › Share): only you should have access.'); }
  if (activeId) {
    try {
      var file = DriveApp.getFileById(activeId);
      if (file.getSharingAccess() !== PRIVATE || file.getEditors().length) out.push('The installed zip is shared with others (by link or with editors). In Drive: right-click it › Share › remove them and set General access to Restricted.');
    } catch (e2) { /* a deleted zip is reported elsewhere */ }
  }
  return out;
}

/** Changes when a new starter or manifest is pasted, so old "needs a newer starter" notes are worked out again. */
function updSig_() {
  var t = UPD_VERSION + '|' + UPD_HANDLERS.join(',') + '|' + JSON.stringify(UPD_MANIFEST), h = 5381;
  for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return String(h);
}

/** The zips in the folder, newest version first, with what (if anything) stops each one. */
function updScan_(folder) {
  var it = folder.getFiles(), list = [], opened = 0, act = updGet_('PR_UPD_ACTIVE'), prev = updGet_('PR_UPD_PREVIOUS');
  while (it.hasNext()) {
    var f = it.next();
    if (!/\.zip$/i.test(f.getName()) || f.isTrashed()) continue;
    var updated = f.getLastUpdated().getTime(), key = 'PR_UPD_META_' + f.getId(), meta = updGet_(key);
    if (!meta || meta.updated !== updated || meta.sig !== updSig_()) {
      if (opened >= UPD_SCAN_MAX) { list.push({ id: f.getId(), name: f.getName(), version: '', problems: ['Not opened yet (too many zips at once). Press Check for updates again, or trash old zips.'] }); continue; }
      opened++;
      var code;
      try { code = updReadZip_(f); } catch (e) { code = null; }
      meta = code ? { updated: updated, version: code.version, problems: updProblems_(code), sig: updSig_() } : { updated: updated, version: '', problems: ['This zip can\'t be opened.'], sig: updSig_() };
      updSet_(key, meta);
    }
    list.push({ id: f.getId(), name: f.getName(), version: meta.version, problems: meta.problems, date: new Date(updated).toISOString().slice(0, 10),
      active: !!(act && act.id === f.getId() && (!act.updated || act.updated === updated)), previous: !!(prev && prev.id === f.getId() && (!prev.updated || prev.updated === updated)) });
  }
  list.sort(function (a, b) { return updCmp_(b.version, a.version) || (a.name < b.name ? -1 : 1); });
  return list;
}

/* ================================================================ updater: called by Setup › Updates and the Updates page */

/** Install, Roll back and Check are for the owner only (the web app is "Only myself", but in case that changes). */
function updOwnerOnly_() {
  var a = '', me = '';
  try { a = Session.getActiveUser().getEmail(); me = Session.getEffectiveUser().getEmail(); } catch (e) { return; }
  if (a && me && String(a).toLowerCase() !== String(me).toLowerCase()) throw new Error('Only the owner of the scheduler can install updates.');
}

/** Cheap status for the app's first load (no Drive calls). */
function updaterInfo_() {
  var L = UPD_G.__PRU_LOADED || {};
  var warn = (updGet_('PR_UPD_WARN') || []).slice();
  if (updLeftovers_()) warn.unshift(updLeftoverText_());
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  return { mode: 'drive', starter: UPD_VERSION, active: updGet_('PR_UPD_ACTIVE'), previous: updGet_('PR_UPD_PREVIOUS'), folderUrl: updFolderUrl_(),
    source: L.source || '', readMs: L.readMs || 0, warnings: warn, appUrl: url };
}
function updLeftoverText_() { return 'Old app files are still in the Apps Script project, next to Code.gs. Delete every file except Code.gs and appsscript.json (Extensions › Apps Script › ⋮ next to each file › Delete), or the old code can run instead of the installed version.'; }

function updaterStatus() { updOwnerOnly_(); return updaterInfo_(); }

/** Check for updates: opens the folder and lists every release zip in it. */
function updaterCheck() {
  updOwnerOnly_();
  var folder = updFolder_(true), act = updGet_('PR_UPD_ACTIVE');
  var warnings = updSharingWarnings_(folder, act && act.id);
  updSet_('PR_UPD_WARN', warnings);
  var info = updaterInfo_();
  info.releases = updScan_(folder);
  info.folderUrl = updFolderUrl_();
  var newest = info.releases.filter(function (r) { return r.version && !r.problems.length; })[0];
  info.newest = newest ? newest.version : '';
  info.updateAvailable = !!(newest && (!act || updCmp_(newest.version, act.version) > 0));
  return info;
}

/** Install one zip from the folder: check it, start it once as a test, then switch to it. */
function updaterInstall(fileId) {
  updOwnerOnly_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Another install or save is running. Try again in a minute.');
  try {
    var folder = updFolder_(true), file = DriveApp.getFileById(String(fileId));
    var inFolder = false, parents = file.getParents();
    while (parents.hasNext()) if (parents.next().getId() === folder.getId()) inFolder = true;
    if (!inFolder || file.isTrashed()) return { ok: false, message: 'That zip is not in your "' + UPD_FOLDER_NAME + '" folder any more. Press Check for updates.' };
    if (updMine_(file) === false) return { ok: false, message: 'That zip belongs to someone else, so it can\'t be installed. Download it and upload it to the folder yourself if you trust it.' };
    var code = updReadZip_(file), problems = updProblems_(code);
    if (problems.length) return { ok: false, message: problems.join(' ') };
    var failed = updTryLoad_(code);
    if (failed) return { ok: false, message: failed + ' Nothing changed: you are still on the version you had.' };
    var act = updGet_('PR_UPD_ACTIVE'), next = { id: file.getId(), version: code.version, name: file.getName(), at: new Date().toISOString(), updated: file.getLastUpdated().getTime(), hash: updHash_(code) };
    if (act && act.id === next.id && act.updated === next.updated) return { ok: true, message: 'Version ' + code.version + ' is already installed.', version: code.version };
    updSet_('PR_UPD_WARN', updSharingWarnings_(folder, next.id));
    updCachePut_(next, code);
    if (act && act.id !== next.id) updSet_('PR_UPD_PREVIOUS', act);
    updSet_('PR_UPD_ACTIVE', next);
    updSet_('PR_UPD_META_' + file.getId(), { updated: next.updated, version: code.version, problems: [], sig: updSig_() });
    var older = act && updCmp_(code.version, act.version) < 0;
    console.log('Installed ' + code.version + (act ? ' (was ' + act.version + ')' : ''));
    return { ok: true, version: code.version, from: act ? act.version : '',
      message: 'Installed version ' + code.version + (act ? ' (was ' + act.version + ')' : '') + '. Reload the app to use it.' +
        (older ? ' This is older than what you had: anything the newer version added to the Sheet stays, and the older version ignores it.' : '') };
  } finally { lock.releaseLock(); }
}

/** Back to the version installed before this one (one step; pressing it again goes forward again). */
function updaterRollBack() {
  updOwnerOnly_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Another install or save is running. Try again in a minute.');
  try {
    var act = updGet_('PR_UPD_ACTIVE'), prev = updGet_('PR_UPD_PREVIOUS');
    if (!prev) return { ok: false, message: 'There is no earlier version to go back to.' };
    var file;
    try { file = DriveApp.getFileById(prev.id); } catch (e) { file = null; }
    if (!file || file.isTrashed()) return { ok: false, message: 'The zip for version ' + prev.version + ' is no longer in Drive (restore it from Drive\'s Trash), so you can\'t go back to it.' };
    if (prev.updated && file.getLastUpdated().getTime() !== prev.updated) return { ok: false, message: 'The zip for version ' + prev.version + ' was changed since it was installed. Use Install on it instead (it is tested first).' };
    updSet_('PR_UPD_ACTIVE', Object.assign({}, prev, { at: new Date().toISOString() }));
    updSet_('PR_UPD_PREVIOUS', act);
    return { ok: true, version: prev.version, message: 'Back on version ' + prev.version + (act ? ' (from ' + act.version + ')' : '') + '. Reload the app.' };
  } finally { lock.releaseLock(); }
}

/* ================================================================ the Updates page (works even when the app can't start) */

function updEsc_(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function updPage_(problem) {
  var act = updGet_('PR_UPD_ACTIVE'), url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { url = ''; }
  var html = '<!DOCTYPE html><html><head><base target="_top"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;padding:20px 16px;max-width:760px;color:#1f2329;background:#fff}' +
    'h1{font-size:22px;margin:0 0 4px}.muted{color:#5b6470}.box{border:1px solid #d9dde3;border-radius:10px;padding:12px 14px;margin:14px 0}' +
    '.bad{border-color:#e0a2a2;background:#fdf3f3}.warn{border-color:#e7c46d;background:#fdf8ea}button{font:inherit;padding:7px 14px;border-radius:8px;border:1px solid #9aa3ad;background:#f4f6f8;cursor:pointer;margin:4px 6px 4px 0}' +
    'button.primary,a.btn{background:#1f5fbf;border:1px solid #1f5fbf;color:#fff;padding:7px 14px;border-radius:8px;text-decoration:none;display:inline-block}table{border-collapse:collapse;width:100%}td{padding:6px 4px;border-top:1px solid #eceff2;vertical-align:top}a{color:#1f5fbf}</style></head><body>' +
    '<h1>PiRaiders Scheduler · Updates</h1><div class="muted">Installed: <b>' + (act ? 'version ' + updEsc_(act.version) : 'nothing yet') + '</b> · starter ' + UPD_VERSION + '</div>' +
    (problem ? '<div class="box bad"><b>' + (act ? 'The app could not start.' : 'Not installed yet.') + '</b><br>' + updEsc_(problem) + '</div>' : '') +
    '<div id="out" class="box">Looking in your Updates folder…</div>' +
    '<p>' + (url ? '<a href="' + updEsc_(url) + '">Open the scheduler</a> · ' : '') + '<a id="folder" href="#" target="_blank">Open the Updates folder</a></p>' +
    '<script>' +
    'function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}' +
    'function show(h){document.getElementById("out").innerHTML=h;}' +
    'function fail(e){show("<b>Something went wrong:</b> "+esc(e&&e.message||e)+" <br><button onclick=\\"check()\\">Try again</button>");}' +
    'function check(){show("Looking in your Updates folder…");google.script.run.withSuccessHandler(draw).withFailureHandler(fail).updaterCheck();}' +
    'function draw(r){if(r.folderUrl)document.getElementById("folder").href=r.folderUrl;var h="";' +
    '(r.warnings||[]).forEach(function(w){h+="<div class=\\"box warn\\">"+esc(w)+"</div>";});' +
    'if(!r.releases.length)h+="<p>No release zips in the folder yet. Put <b>PiRaiders_v2_package.zip</b> there (drag it into the folder in Drive), then press Check again.</p>";' +
    'else{h+="<table>";r.releases.forEach(function(x){h+="<tr><td><b>"+esc(x.version?"Version "+x.version:x.name)+"</b><div class=\\"muted\\">"+esc(x.name)+(x.date?" · "+esc(x.date):"")+"</div>"+' +
    '(x.problems.length?"<div>"+esc(x.problems.join(" "))+"</div>":"")+"</td><td style=\\"text-align:right;white-space:nowrap\\">"+' +
    '(x.active?"Installed":x.problems.length?"":"<button class=\\"primary\\" onclick=\\"inst(\'"+x.id+"\',this)\\">Install</button>")+"</td></tr>";});h+="</table>";}' +
    'if(r.previous)h+="<p><button onclick=\\"back(this)\\">Roll back to "+esc(r.previous.version)+"</button></p>";' +
    'h+="<p><button onclick=\\"check()\\">Check again</button></p>";show(h);}' +
    'var APP=' + JSON.stringify(url).replace(/</g, '\\u003c') + ';' +
    'function done(m){show("<b>"+esc(m.message)+"</b>"+(m.ok?(APP?"<p><a class=\\"btn primary\\" href=\\""+esc(APP)+"\\" target=\\"_top\\">Open the scheduler</a></p>":"<p>Reload this page in your browser.</p>"):"<p><button onclick=\\"check()\\">Back</button></p>"));}' +
    'function inst(id,b){b.disabled=true;b.textContent="Installing…";google.script.run.withSuccessHandler(done).withFailureHandler(fail).updaterInstall(id);}' +
    'function back(b){b.disabled=true;google.script.run.withSuccessHandler(done).withFailureHandler(fail).updaterRollBack();}' +
    'check();</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('PiRaiders Scheduler · Updates').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ================================================================ one-time setup (run from the editor) */

/** Run once after pasting: Google asks for the app's permissions, and the Updates folder is made.
 * If a release zip is already in the folder and nothing is installed, the newest one is installed. */
function setup() {
  var folder = updFolder_(true);
  SpreadsheetApp.getActiveSpreadsheet();
  ScriptApp.getProjectTriggers();
  console.log('Updates folder: ' + folder.getUrl());
  if (updLeftovers_()) console.warn(updLeftoverText_());
  if (!updGet_('PR_UPD_ACTIVE')) {
    var list = updScan_(folder).filter(function (r) { return r.version && !r.problems.length; });
    if (!list.length) { console.log('Next: put PiRaiders_v2_package.zip in that folder, then open the web app and press Install (or run setup again).'); return; }
    var r = updaterInstall(list[0].id);
    console.log(r.message);
  } else console.log('Installed: version ' + updGet_('PR_UPD_ACTIVE').version + '. Updates: Setup › Updates in the app.');
}

/* Capture this file's own entry points (top-level code runs on every start, before any app code). */
UPD_HANDLERS.concat(['onOpen', 'doGet', 'api']).forEach(function (n) { UPD_SELF[n] = UPD_G[n]; });
