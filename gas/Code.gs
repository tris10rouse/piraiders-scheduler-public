// ADR: docs/adr/web-entry.md

var APP_VERSION = '2.286.0';
var YEAR_TABLES = ['Events', 'Assignments', 'Attendance', 'Work Log', 'Availability', 'Availability Overrides', 'Availability Reviews', 'Self Reports', 'Forms', 'Form Map', 'Publications', 'Field Trips', 'Prep Tasks', 'Messages', 'Notice States',
  'Applicants', 'Hiring Scores', 'References', 'Interview Slots', 'Room Holds', 'Hiring Checklist', 'To-do Log', 'Signups', 'Equipment', 'Skyward Hours', 'Event Files', 'Drop-offs', 'Skill Changes', 'Season Awards', 'Hype Videos'];  // 2.38.0 (R-34)  // Q-024
var CLIENT_HIDDEN = ['District Student ID', 'Phone', 'Personal Email', 'Response Edit URL', 'Employee Number'];  // 2.27.0: Skyward's employee number (decision 780)
/* What a save from the page can never change: the hidden fields, and an applicant's school email (it comes from their
 * Google sign-in, and emails go to it). */
var SAVE_IGNORE = CLIENT_HIDDEN.concat(['School Email']);

function doGet(e) { return appPage_(e, HtmlService.createTemplateFromFile('Index')); }
/** The page, from a template of Index.html (a file in the project, or the starter's copy from the release zip). */
function appPage_(e, t) {
  var T = openTimer_();
  try { ownerOnly_(); noteActivity_(); dbLayoutCheck_(false); } catch (err) {  // 2.27.1 (bug-check): someone else opening the page changes nothing
    console.error('Could not update the Sheet layout: ' + err.message); }  // apiOpen reports anything that still fails
  T.lap('layout');
  try {
    // 5c part 1 (the Opening screen, his Keep on Option A, Dec 1, 2026): the page no longer waits for the Sheet. It carries only what
    // the address asked for and this call's times; the Opening screen shows at once and asks apiOpen for your data while the code is read.
    var boot = { later: 1, version: APP_VERSION, year: String((e && e.parameter && e.parameter.year) || '').slice(0, 20) };
    if (ownerHere_()) boot.own = 1;  // the copy of the data kept in the browser is only read for the owner
    boot.timing = T.done();  // 2.96.0 (R-120 part 1): Settings › General › Updates › Opening the app
    // A link from the weekly email (2.10.0): ?go=<place> opens the app on that item. Only a short, plain name gets through.
    var go = String((e && e.parameter && e.parameter.go) || '');
    if (Core.ALERT_GO_RE.test(go)) boot.go = go;  // 2.57.0 (R-83): ids up to 40 (an equipment flag's To-do item)
    // R-113 part 1 (2832): the bookmark button's ?send=<a page's address>&t=<its title>; only an https address the app could link gets through
    var send = Core.sendLink((e && e.parameter && e.parameter.send) || '');
    if (send) boot.send = { url: send, title: Core.sendTitle((e && e.parameter && e.parameter.t) || '') };
    // Q-041 (5c part 2): the app's address, for the Opening screen's "Open with the code in the page" if the code can't be sent
    try { var url = String(ScriptApp.getService().getUrl() || ''); if (/^https:\/\//.test(url)) boot.home = url; } catch (err) { /* no link then */ }
    t.bootJson = jsonForHtml_(boot);
  }
  catch (err) { t.bootJson = 'null'; }  // the page then asks apiBootstrap and shows its error
  // R-120 part 2c: the page made directly from its text (one value joined in), not by Google's template engine; evaluate() only as the fallback
  // Q-041 (5c part 2): ?code=page sends the code in the page (the Opening screen's way out when the code can't be sent on its own)
  var whole = String((e && e.parameter && e.parameter.code) || '') === 'page';
  var f0 = Date.now(), way = 'direct', out = null;
  try { out = pageDirect_(t, whole); } catch (err) { out = null; }
  if (!out) { way = 'template'; out = t.evaluate(); }
  var fill = Date.now() - f0;
  out = out.setTitle('PiRaiders Scheduler').addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
  out = tabIcon_(out);  // R-146: the browser tab icon
  // 2.101.0 (R-120 part 2a, decision 2557): how long filling in the page took, added after the fill (only a number; "–" where Google has no append)
  // R-120 part 2c: and which way it was made ('direct' or 'template'), for Settings › General › Updates › Opening the app
  try { if (typeof out.append === 'function') out = out.append('<script>window.__FILL__=' + Math.max(0, Math.round(fill)) + ';window.__FILLWAY__=\'' + way + '\';try{OPENS.fill(window.__FILL__,window.__FILLWAY__)}catch(e){}</script>') || out; } catch (err) { /* the timing never stops the app */ }
  return out;
}
/** R-146 (docs/roadmap/scopes/R-146.md): the tab icon, handed to Google as the picture itself (gas/TabIcon.gs), so nothing is
 * hosted. Google asks for an address ending in the image type; a browser drops what follows '#' in a data address, so '#.png'
 * changes nothing in the picture. If Google refuses it (or the page object has no setFaviconUrl), the page is unchanged. */
function tabIconUrl_() { return typeof TAB_ICON_PNG_ === 'string' && TAB_ICON_PNG_ ? 'data:image/png;base64,' + TAB_ICON_PNG_ + '#.png' : ''; }
function tabIcon_(out) {
  var url = tabIconUrl_();
  if (!url || !out || typeof out.setFaviconUrl !== 'function') return out;
  try { return out.setFaviconUrl(url) || out; } catch (err) { console.warn('Tab icon not set: ' + err.message); return out; }
}
/** R-113 part 1: what the Send to PiRaiders window says about a sent link. A Drive or Google file: its name and kind (DriveApp; nothing
 * inside it is read), "can't be opened" when your account can't, refused when it is one of the app's own files (eventFileRefuse_) or a
 * folder or in the trash. Any other https page: its kind from the address. Returns { ok, kind, name, cant, error }. */
function apiSendLook(url) {
  ownerOnly_();
  var u = Core.sendLink(url);
  if (!u) return { ok: false, error: 'The app takes only a page’s address that starts with https://.' };
  var google = /^https:\/\/(docs|drive)\.google\.com\//i.test(u);
  if (google && /\/folders\//i.test(u.split(/[?#]/)[0])) return { ok: false, error: 'That’s a folder. Open a file inside it and send that.' };
  var fid = google ? Core.driveFileId(u) : '';
  if (!fid) return { ok: true, kind: Core.sendKind(u) };
  var f = null;
  try { f = DriveApp.getFileById(fid); } catch (e) { f = null; }
  if (!f) return { ok: true, kind: Core.sendKind(u), cant: true };
  var name = '', mime = '';
  try { name = String(f.getName() || ''); mime = String(f.getMimeType() || ''); } catch (e) { return { ok: true, kind: Core.sendKind(u), cant: true }; }
  var why = ''; try { why = eventFileRefuse_(f) || ''; } catch (e) { why = ''; }
  if (why) return { ok: false, name: name, error: why.replace(/ Link the run of show or script itself\.$/, '') };
  if (importsTrashed_(f)) return { ok: false, name: name, error: 'That file is in the trash.' };
  return { ok: true, name: name, kind: Core.sendKind(u, { mime: mime, name: name }) };
}
var PAGE_MARK_ = '<?!= bootJson ?>';
/** R-120 part 2c: the page from the template's raw text with bootJson joined in where its one scriptlet is (plain slicing, so a $ in
 * the data stays as it is). null when that can't be done safely (no getRawContent, the marker not there exactly once, any other <?):
 * the caller then evaluates the template as before. */
function pageDirect_(t, whole) {
  if (!t || typeof t.getRawContent !== 'function' || typeof HtmlService.createHtmlOutput !== 'function') return null;
  var raw = String(t.getRawContent() || ''), i = raw.indexOf(PAGE_MARK_);
  if (i < 0 || raw.indexOf('<?') !== i || raw.indexOf('<?', i + 2) >= 0) return null;
  // Q-041 (5c part 2): the page goes without the app's code (#prCode left empty, its version and check value kept): the Opening screen
  // runs the copy kept on this computer, or asks apiOpenCode for it. The code waits in the script cache for that call.
  var sp = whole ? null : pageCodeSplit_(raw);
  if (sp) { openCodeKeep_(sp.code); raw = sp.page; i = raw.indexOf(PAGE_MARK_); }
  var data = t.bootJson === undefined || t.bootJson === null ? 'null' : String(t.bootJson);
  return HtmlService.createHtmlOutput(raw.slice(0, i) + data + raw.slice(i + PAGE_MARK_.length)) || null;
}
/* Q-041 (5c part 2, his Keep on Option A, Dec 1, 2026): the app's code kept on this computer by version. The page is sent without it;
 * src/opening.js runs the copy Chrome keeps when it is this version's and its check value matches, else asks apiOpenCode once and keeps
 * what comes. Only the page's code is sent and kept: no data, nothing about students. */
var OPEN_CODE_TAG_ = '<script type="text/x-pr" id="prCode"', OPEN_CODE_CHUNK_ = 30000, OPEN_CODE_SECS_ = 21600;  // 3 bytes a character at worst: under Google's 100 KB a value
/** The page's text split into the page with #prCode left empty and the code itself. null when there is no #prCode or its text isn't whole
 * (the check value's length differs): the page then goes as it is, with its code inside. */
function pageCodeSplit_(raw) {
  raw = String(raw || '');
  var at = raw.indexOf(OPEN_CODE_TAG_); if (at < 0 || raw.indexOf(OPEN_CODE_TAG_, at + 1) >= 0) return null;
  var open = raw.indexOf('>', at), close = open < 0 ? -1 : raw.indexOf('</script>', open);
  if (close < 0) return null;
  var head = raw.slice(at, open + 1), sum = /\sdata-sum="(\d+):[0-9a-f]{8}"/.exec(head), code = raw.slice(open + 1, close);
  if (!sum || +sum[1] !== code.length || !code.length) return null;
  return { page: raw.slice(0, open + 1) + raw.slice(close), code: code };
}
function openCodeKey_() { return 'OC:' + APP_VERSION + ':'; }
/** Keeps this version's code in the script cache in pieces (once: a page open that finds it there writes nothing). */
function openCodeKeep_(code) {
  var cache = null, key = openCodeKey_();
  try { cache = CacheService.getScriptCache(); } catch (e) { return; }
  try {
    if (cache.get(key + 'n') === Math.ceil(code.length / OPEN_CODE_CHUNK_) + ':' + code.length) return;
    var parts = {}, k = 0;
    for (var at = 0; at < code.length; at += OPEN_CODE_CHUNK_) parts[key + k++] = code.slice(at, at + OPEN_CODE_CHUNK_);
    cache.putAll(parts, OPEN_CODE_SECS_);
    cache.put(key + 'n', k + ':' + code.length, OPEN_CODE_SECS_);  // last: a cut-short write is never read as whole
  } catch (e) { console.warn('The app’s code wasn’t kept in the cache (it is read from the page again when asked): ' + e.message); }
}
function openCodeCached_() {
  try {
    var cache = CacheService.getScriptCache(), key = openCodeKey_(), n = /^(\d+):(\d+)$/.exec(String(cache.get(key + 'n') || ''));
    if (!n) return '';
    var keys = []; for (var k = 0; k < +n[1]; k++) keys.push(key + k);
    var got = cache.getAll(keys) || {}, code = keys.map(function (x) { return got[x] === undefined || got[x] === null ? '' : String(got[x]); }).join('');
    return code.length === +n[2] ? code : '';
  } catch (e) { return ''; }
}
/** The page's text as installed: the starter's copy when it loaded the page in this run, else Index.html in the installed zip (the starter's
 * record of it, as Season in review reads its file), else the project's own Index.html (pasted files). */
function openPageRaw_() {
  var G = Function('return this')(), L = G.__PRU_LOADED;
  if (L && L.html && String(L.version || '') === APP_VERSION) return String(L.html);
  var act = null;
  try { act = JSON.parse(PropertiesService.getScriptProperties().getProperty('PR_UPD_ACTIVE') || 'null'); } catch (e) { act = null; }
  if (act && act.id) {
    var found = '';
    try {
      Utilities.unzip(DriveApp.getFileById(act.id).getBlob()).forEach(function (b) {
        var full = String(b.getName()).replace(/\\/g, '/');
        if (!found && /(?:^|\/)apps-script\/Index\.html$/.test(full) && !/(^|\/)__MACOSX\//.test(full)) found = b.getDataAsString('UTF-8');
      });
    } catch (e) { found = ''; }
    if (found) return found;
  }
  try { return String(HtmlService.createTemplateFromFile('Index').getRawContent() || ''); } catch (e) { return ''; }
}
/** The Opening screen's call when this computer has no good copy of the code (the first open after an update, or a copy missing or
 * damaged). Owner only. → { version, code }: the installed version's, whichever was asked for (the page checks it). */
function apiOpenCode(version) {
  ownerOnly_();
  var code = openCodeCached_();
  if (!code) {
    var sp = pageCodeSplit_(openPageRaw_());
    if (!sp) throw new Error('its code isn’t in the installed update. Install the newest zip again (Settings › General › Updates).');
    // bug-check: the cache wasn't whole (a piece gone before its count): drop the count so the code is written whole again
    try { CacheService.getScriptCache().remove(openCodeKey_() + 'n'); } catch (e) { /* written again below if it can be */ }
    code = sp.code; openCodeKeep_(code);
  }
  return { version: APP_VERSION, code: code };
}
/** The page's one door to the server: google.script.run.api('apiSave', [payload]). Only api… functions.
 * (With the starter, its own api() runs instead; it loads this code first and does the same.) */
function api(name, args) {
  ownerOnly_();
  var G = Function('return this')();
  if (!/^api[A-Z][A-Za-z0-9]*$/.test(String(name)) || typeof G[name] !== 'function') throw new Error('The app has no server function ' + name + '.');
  return G[name].apply(null, args || []);
}
/** 2.19.1 (QA): the app runs as you; if anyone else ever reached it (a deployment opened by mistake), the private parts refuse. */
function ownerOnly_() {
  var a = '', me = '';
  try { a = Session.getActiveUser().getEmail(); me = Session.getEffectiveUser().getEmail(); } catch (e) { return; }
  if (a && me && String(a).toLowerCase() !== String(me).toLowerCase()) throw new Error('Only the owner of the scheduler can use it.');
}
/** R-165 (2919): true when the one at the page is the owner (or it can't be told, as ownerOnly_ lets through). */
function ownerHere_() { try { ownerOnly_(); return true; } catch (e) { return false; } }
/** 2.22.0 (decision 619): Setup › Preferences › Program name, for the sender name and fallback subjects. */
function programName_() { try { return String(Core.settingsMap(dbRead_(['Settings']))['Program Name'] || '').replace(/[\r\n]+/g, ' ').trim() || 'PiRaiders'; } catch (e) { return 'PiRaiders'; } }
/** One line for an email subject: no line breaks (2.19.1, QA). */
function subjectLine_(s, dflt) { return String(s || dflt || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 200); }
/** 2.96.0 (R-120 part 1, decisions 2462–2467): times each stage of opening the app, in this one execution. The starter's two stages
 * (the code from its cache or from the zip in Drive, then starting it) come from what the starter already keeps (no starter change).
 * done() → { start, end (the server's clock, ms), src, ms: { code, start, layout, sheet, build, updates } }; the page adds its own. */
var openTimerNow_ = null;
function openTimer_() {
  var G = Function('return this')(), L = G.__PRU_LOADED || null, t = Date.now(), last = t, ms = {}, src = '';
  if (L && typeof L.readMs === 'number') { ms.code = L.readMs; ms.start = typeof L.runMs === 'number' ? L.runMs : 0; src = L.source === 'Drive' ? 'Drive' : 'cache'; }
  var start = t - (ms.code || 0) - (ms.start || 0);
  var T = {
    updatesMs: 0,
    lap: function (k) { var n = Date.now(); ms[k] = n - last - (k === 'build' ? T.updatesMs : 0); last = n; },
    done: function () { openTimerNow_ = null; if (T.updatesMs || ms.build !== undefined) ms.updates = T.updatesMs; return { start: start, end: Date.now(), src: src, ms: ms }; }
  };
  openTimerNow_ = T;
  return T;
}
/** How this copy is installed, for Setup › Updates. */
function updatesInfo_(S) {
  var t0 = Date.now();
  try { return updatesInfoRead_(S); } finally { if (openTimerNow_) openTimerNow_.updatesMs += Date.now() - t0; }
}
function updatesInfoRead_(S) {
  if (typeof updaterInfo_ !== 'function') return { mode: 'manual' };
  var u;
  try { u = updaterInfo_(); } catch (e) { u = { mode: 'drive', warnings: ['Could not read the update status: ' + e.message] }; }
  // Settings › App URL (the /exec link) beats getUrl(), which can be the /dev link. Only a real Apps Script link.
  if (S && Core.isAppUrl(S['App URL'])) u.appUrl = String(S['App URL']).trim();
  if (u.appUrl && !Core.isAppUrl(u.appUrl)) u.appUrl = '';
  u.auto = Core.autoUpdateOptions(S || {}); u.last = autoUpdateLast_();  // 2.52.0 (1532–1535)
  if (u.warnings && u.warnings.length) u.warnings = appUpdatesWarnings_(u.warnings, { S: S });  // 2.95.3 (R-119 #3, 2450): your other accounts don't count; R-120 part 2d-1: S already read
  return u;
}
function jsonForHtml_(o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(new RegExp('\\u2028', 'g'), '\\u2028').replace(new RegExp('\\u2029', 'g'), '\\u2029'); }

function onOpen() {
  var ui = SpreadsheetApp.getUi(), menu = ui.createMenu('PiRaiders').addItem('Open the scheduler', 'menuOpenApp_').addSeparator()
    .addItem('Sync form answers now', 'menuSync_').addItem('Add new shifts to the forms', 'menuBuildForms_')
    .addItem('Turn on hourly answer sync', 'menuTriggerOn_').addItem('Turn off hourly answer sync', 'menuTriggerOff_').addSeparator()
    .addItem('Build the skills check-in form', 'menuBuildSelfReport_').addItem('Sync hiring forms now', 'menuHiringSync_').addSeparator()
    .addItem('Write this month to Schedule View', 'menuScheduleView_').addItem('Check data', 'menuHealth_');
  if (isV2_()) menu.addItem('Import from the old Overview sheet…', 'menuImportOverview_').addItem('Copy setup from another PiRaiders workbook…', 'menuCopySetup_');
  if (dbSs_().getSheetByName('Assignments') && !isV2_()) menu.addSeparator().addItem('Migrate from v1 (one time)', 'menuMigrate_');
  menu.addToUi();
}
function isV2_() {
  var s = dbSs_().getSheetByName('Settings'); if (!s) return false;
  var v = s.getDataRange().getValues(), head = (v[0] || []).map(function (h) { return String(h).trim(); });
  var k = head.indexOf('Setting'), val = head.indexOf('Value');  // by header, so reordered columns still work
  if (k < 0 || val < 0) { k = 0; val = 1; }
  return v.some(function (r) { return String(r[k]) === 'Schema Version' && /^2\./.test(String(r[val])); });
}

/* ================================================================ data for the page */
function viewFor_(db, year) {
  var S = Core.settingsMap(db), active = S['Active School Year'];
  year = year || active;
  var out = {};
  if (!db['Change Log']) db['Change Log'] = dbReadLogYear_(year, 400);
  Object.keys(db).forEach(function (t) {
    var rows = db[t];
    if (t === 'Change Log') rows = rows.filter(function (r) { return !r['School Year'] || r['School Year'] === year; }).slice(-400).map(scrubLog_);
    // Applicants: this year's, plus last spring's hires (hired for this year), so onboarding goes on after the rollover (2.7.0).
    else if (t === 'Applicants') rows = rows.filter(function (r) { return r['School Year'] === year || (Core.hiredFor(r) === year && (r.Stage === 'Accepted' || r.Stage === 'On roster')); });
    else if (YEAR_TABLES.indexOf(t) >= 0) rows = rows.filter(function (r) { return r['School Year'] === year; });
    else if (t === 'Shifts') {
      var evs = {}; (db.Events || []).forEach(function (e) { if (e['School Year'] === year) evs[e['Event Key']] = 1; });
      rows = rows.filter(function (r) { return evs[r['Event Key']]; });
    } else if (t === 'Students') rows = rows.map(clientStudent_);
    if ((t === 'Scratch Pad' || t === 'Season Awards') && !ownerHere_()) rows = [];  // R-165 (2919): your notes reach only you; R-22 (3471): so do your Season in review awards
    if (t === 'Applicants') rows = rows.map(clientApplicant_);
    if (t === 'References') rows = rows.map(function (r) { return clientReference_(r, db.Applicants || []); });
    out[t] = rows;
  });
  var history = historyFor_(db, year);
  var keyMax = {}, held = Core.keysHeld(db);  // B-15: a key a To-do tick or the last import still names is never handed out again
  ['Students', 'Events', 'Shifts', 'Assignments', 'Availability Overrides', 'Publications', 'Prep Tasks', 'Task Templates', 'Messages', 'Applicants', 'References', 'Interview Slots', 'Hiring Contacts', 'Hiring Checklist', 'To-do Tasks', 'Schedule Links', 'Signups', 'Equipment', 'Event Files', 'Contacts', 'Sponsors', 'Inventory', 'Item Log', 'Repairs', 'Boards', 'Board Buttons', 'Schools', 'Scratch Pad', 'Training Sessions', 'Training Items', 'Drop-offs', 'Hype Videos'].forEach(function (t) { keyMax[t] = Core.nextKey(t, (db[t] || []).concat(t === 'Sponsors' ? (db['Event Files'] || []).filter(function (r) { return r['Sponsor Key']; }).map(function (r) { return { 'Sponsor Key': r['Sponsor Key'] }; }) : []), held[t]); });  // 2.46.0 bug-check: a removed sponsor's number is never handed out again while an ad names it
  // 2.11.0: a deleted task's key is never handed out again while its ticks are in To-do Log (any year), or a new task would start ticked.
  keyMax['To-do Tasks'] = Core.nextKey('To-do Tasks', (db['To-do Tasks'] || []).concat((db['To-do Log'] || []).map(function (r) { return { 'Task Key': r.Item }; })));
  var forms = (db.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form ID'] && f.State !== 'Closed' && !Core.isHiringForm(f['Form Group']); });
  var props = PropertiesService.getScriptProperties().getProperties(), prop = function (k) { return Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null; };  // one call, not two or three for each form
  // B-03 (backlog): a form that failed counts from when it failed, so a deleted form is tried every 10 minutes, not on every load.
  var formsFailed = forms.filter(function (f) { return prop('PR_FAILED_' + f['Form ID']); }).map(function (f) { return f['Form ID']; });
  var lastMs = forms.length ? Math.min.apply(null, forms.map(function (f) { return Math.max(Number(prop('PR_LASTSYNC_' + f['Form ID']) || 0), Number(prop('PR_FAILED_' + f['Form ID']) || 0)); })) : 0;
  return { db: out, revision: Number(S['Data Revision']) || 1, year: year, activeYear: active, user: Session.getActiveUser().getEmail() || 'you', tz: S['Time Zone'], version: APP_VERSION,
    years: (db['School Years'] || []).map(function (y) { return { year: y['School Year'], status: y.Status }; }).sort(function (a, b) { return a.year.localeCompare(b.year); }),
    keyMax: keyMax, history: history, applied: Core.priorApplications(db, year, dbNow_()), sponsorPast: Core.sponsorHistory(db, year),  /* 2.46.0 (R-56, 1343): the page holds one year */ boardPast: Core.usualBoardPast(db, year),  /* R-109 part 3 (3053): last years' events with board buttons */ otherYearTypes: Core.typesOtherYears(db, year),  /* Q-099 review: a type other years use keeps its row when renamed */syncDue: forms.length > 0 && !(db['School Years'] || []).some(function (y) { return String(y['School Year']) === String(year) && String(y.Status) === 'Closed'; }) && Date.now() - lastMs > 10 * 60000,  /* 2.19.1: not for a closed year */ formsFailed: formsFailed, updates: updatesInfo_(S) };
}
/** Experience from earlier school years, as totals (the page only gets this year's rows; the weekly email uses it too). */
function historyFor_(db, year) {
  var history = {};
  (db['School Years'] || []).forEach(function (y) {
    var yy = y['School Year'];
    if (!yy || yy >= year || !(db.Events || []).some(function (e) { return e['School Year'] === yy; })) return;
    Core.experienceTotals(Core.experience(Core.buildModel(db, { year: yy })), history);
  });
  return history;
}
/** R-173 part 1 (3265, 3266): Extras › Charts and numbers' last year, counted here because the page holds one year. Numbers only
 * (Core.pastNumbers with counts: no event or student keys, no names). Asked for when the page opens, not on every load. */
function apiYearNumbers(p) {
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db);
  // R-173 part 3 (3274): Claude this year and last, from the AI Log (numbers only; the owner's screen only)
  var ai = ownerHere_() && typeof aiLogRows_ === 'function' ? aiLogRows_() : null;
  return Core.chartsReply(db, String(p.year || S['Active School Year'] || ''), ai, { now: dbNow_().slice(0, 16) });
}
/** Students as the page sees them: no phone or personal email; the district ID only as "on file" (last 2 digits). */
function clientStudent_(r) {
  var c = {};
  Object.keys(r).forEach(function (k) { if (CLIENT_HIDDEN.indexOf(k) < 0) c[k] = r[k]; });
  var id = String(r['District Student ID'] || '').trim();
  c['District Student ID'] = id ? '\u2022\u2022' + id.slice(-2) : '';
  if (r['Employee Number'] !== undefined) c['Employee Number'] = Core.empMask(r['Employee Number']);  // 2.27.0: "on file" as ••39
  return c;
}
/** Applicants as the page sees them: no personal email, no response edit link (2.5); phone and student ID only
 * as "on file" (2.7.0), so the page can tell what is missing without seeing them. */
function clientApplicant_(r) {
  var c = {}, own = String(r['Personal Email'] || '').toLowerCase().trim();
  Object.keys(r).forEach(function (k) { if (CLIENT_HIDDEN.indexOf(k) < 0) c[k] = r[k]; });
  var id = String(r['District Student ID'] || '').trim();
  c.Phone = String(r.Phone || '').trim() ? 'on file' : '';
  c['District Student ID'] = id ? '\u2022\u2022' + id.slice(-2) : '';
  // A student who lists their own personal email as a reference: the page shows that, never the address.
  [1, 2].forEach(function (n) { if (own && String(c['Ref ' + n + ' Email'] || '').toLowerCase().trim() === own) c['Ref ' + n + ' Email'] = Core.OWN_EMAIL_MASK; });
  return c;
}
function clientReference_(r, apps) {
  var a = apps.filter(function (x) { return x['Applicant Key'] === r['Applicant Key']; })[0], own = a ? String(a['Personal Email'] || '').toLowerCase().trim() : '';
  if (!own || String(r.Email || '').toLowerCase().trim() !== own) return r;
  return Object.assign({}, r, { Email: Core.OWN_EMAIL_MASK });
}
function scrubLog_(r) {
  var o = Object.assign({}, r);
  ['Before', 'After'].forEach(function (f) { if (o[f] && typeof o[f] === 'object') { var c = {}; Object.keys(o[f]).forEach(function (k) { if (CLIENT_HIDDEN.indexOf(k) < 0) c[k] = o[f][k]; }); o[f] = c; } });
  return o;
}
function apiBootstrap(year) { noteActivity_(); return viewFor_(dbReadAll_(), year); }  // 2.52.0 (1533): in use
/** 5c part 1 (the Opening screen): the data the page used to carry, asked for by the Opening screen right after the page shows (the
 * code is read meanwhile). Owner only. A read that fails (a tab or column gone since the last layout check, R-120 part 2b) checks the
 * layout and reads once more. timing.ms = { code, start, sheet, build, updates } of this call, for Settings › General › Updates. */
function apiOpen(year) {
  ownerOnly_();
  var T = openTimer_(), db;
  try { db = dbReadAll_(); } catch (err) {
    try { dbLayoutCheck_(true); } catch (e2) { console.error('Could not update the Sheet layout: ' + e2.message); }
    db = dbReadAll_();
  }
  T.lap('sheet');
  var boot = viewFor_(db, String(year || '').slice(0, 20)); T.lap('build');
  boot.timing = T.done();
  return boot;
}

/* ================================================================ save */
function apiSave(payload) {
  noteActivity_();  // 2.52.0 (1533): the hourly run doesn't install while you're working
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_(), user = Session.getActiveUser().getEmail() || 'you';
    var res = Core.applyChanges(db, payload.changes || [], { now: now, user: user, year: payload.year, ignore: SAVE_IGNORE });
    if (res.conflicts.length) return Object.assign(viewFor_(dbReadAll_(), payload.year), { conflicts: res.conflicts });
    var rev = (Number(Core.settingsMap(db)['Data Revision']) || 1) + 1;
    dbSetting_(db, 'Data Revision', rev);
    var touched = res.touched.concat(res.touched.indexOf('Settings') < 0 ? ['Settings'] : []);
    dbWrite_(db, touched);
    var logged = true;
    try { dbAppendLog_(res.log); } catch (e) { logged = false; console.error('Change Log write failed: ' + e.message); }  // the data itself is saved
    try { feedMarkDirty_(Core.settingsMap(db), payload.changes); } catch (e) { console.warn('Event feed: the next run finds this change by its source scan: ' + e.message); }  // R-176 part 1b (contract 4.3): under the save's lock
    SpreadsheetApp.flush();
    // 2.10.0: a change to Setup › Scheduled emails (on/off, day, hour) re-makes the weekly schedule right away.
    // 2.10.1: the same for the availability reminder to students.
    var weekly = [], changed = function (keys) { return (payload.changes || []).some(function (c) { return c.table === 'Settings' && keys.indexOf(String(c.key)) >= 0; }); };
    if (changed(Core.WEEKLY_KEYS)) { try { weekly.push(weeklySchedule_(Core.settingsMap(db)).message); } catch (e) { weekly.push('Saved, but the weekly email schedule could not be changed: ' + e.message); } }
    if (changed(Core.PICKUP_KEYS)) { try { weekly.push(pickupSchedule_(Core.settingsMap(db)).message); } catch (e) { weekly.push('Saved, but the AV teachers’ email schedule could not be changed: ' + e.message); } }  // 2.58.0 (R-82)
    if (changed(Core.IND_REMIND_KEYS)) { try { weekly.push(indRemindSchedule_(Core.settingsMap(db)).message); } catch (e) { weekly.push('Saved, but the filmer reminders’ schedule couldn’t be changed: ' + e.message); } }  // Q-103
    if (changed(Core.SHIFT_CAL_KEYS)) { try { weekly.push(shiftCalSchedule_(Core.settingsMap(db)).message); } catch (e) { weekly.push('Saved, but the hourly run for shifts on calendars couldn’t be changed: ' + e.message); } }
    if (changed(Core.REMINDER_KEYS)) { try { weekly.push(reminderSchedule_(Core.settingsMap(db)).message); } catch (e) { weekly.push('Saved, but the reminder schedule could not be changed: ' + e.message); } }
    weekly = weekly.filter(Boolean).join(' ');
    return Object.assign(viewFor_(db, payload.year), { savedCount: res.log.length, batch: res.batch, weekly: weekly, warning: logged ? '' : 'Saved, but the Change Log could not be written.' });
  } finally { lock.releaseLock(); }
}

/* ================================================================ files and email */
/** Save to Drive (Files › BoxCast import, Calendar file, Hours report; Field trips). 2.33.0 (R-43): each kind in its own folder,
 * <PiRaiders> › <school year> › Exports › <kind> (driveExportFolder_). kind: trips | boxcast | ics | hours. */
function apiSaveFile(name, content, mime, kind, year) {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), where = driveExportFolder_(kind || 'other', year || S['Active School Year'], S), folder = where.folder;
  var file = folder.createFile(String(name).replace(/[\\/:*?"<>|]/g, '-'), String(content), mime || MimeType.PLAIN_TEXT);
  // 2.19.1 (QA): a field trip CSV holds district IDs: say so when the folder is shared by link (as the new hire CSV does).
  var shared = false; try { shared = folder.getSharingAccess() !== DriveApp.Access.PRIVATE; } catch (e) { /* can't tell: say nothing */ }
  return { url: file.getUrl(), name: file.getName(), where: where.path, warning: shared ? 'This folder is shared by link, so anyone with the link can open the file.' : '' };
}
/* Email addresses come only from the Students tab: the school email, and the personal email when you
 * tick "Also personal emails". The page never sees a personal email and cannot add an address. */
var EMAIL_RE = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;
function studentAddresses_(s, o) {
  var out = [], school = String(s['Student Email'] || '').toLowerCase().trim(), personal = String(s['Personal Email'] || '').toLowerCase().trim();
  if (o.school !== false && EMAIL_RE.test(school)) out.push(school);
  if (o.personal && EMAIL_RE.test(personal) && out.indexOf(personal) < 0) out.push(personal);
  return out;
}
/** Who team emails reach: active students, and new hires on the roster before their first season (Incoming, 2.7.0: the welcome email). */
function teamStatus_(s) { var st = String(s.Status || 'Active'); return st === 'Active' || st === 'Incoming'; }
/** How many of these students would get the email: counts only, never the addresses. */
function apiEmailCounts(p) {
  var want = {}; ((p && p.students) || []).forEach(function (k) { want[k] = 1; });
  var out = { students: 0, school: 0, personal: 0, both: 0, none: 0 };  // both = different addresses when school and personal are ticked
  (dbRead_(['Students']).Students || []).forEach(function (s) {
    if (!want[s['Student Key']] || !teamStatus_(s)) return;
    out.students++;
    var sc = studentAddresses_(s, { school: true }).length, pe = studentAddresses_(s, { school: false, personal: true }).length;
    out.school += sc; out.personal += pe; out.both += studentAddresses_(s, { school: true, personal: true }).length; if (!sc && !pe) out.none++;
  });
  return out;
}
function apiEmailSchedules(p) {
  ownerOnly_();
  var shares = (p.messages || []).some(function (m) { return m.share && m.share.length; });  // 2.38.0 (your Change on 1078): Crew can see files
  var db = dbRead_(shares ? ['Students', 'Shifts', 'Assignments', 'Event Files'] : ['Students']), byKey = {}, o = { school: p.school !== false, personal: !!p.personal };
  db.Students.forEach(function (s) { byKey[s['Student Key']] = s; });
  var quota = MailApp.getRemainingDailyQuota(), sent = 0, used = 0, skipped = [], failed = '', noShare = 0, shareSeen = {};
  (p.messages || []).forEach(function (m) {
    var s = byKey[m.student]; if (s && (s.Status || 'Active') !== 'Active') s = null;  // never an inactive or graduated student
    var to = s ? studentAddresses_(s, o) : [];
    // An older page names the address it expects: it must be the one on file, so the page cannot redirect mail.
    if (s && m.to && String(m.to).toLowerCase() !== String(s['Student Email'] || '').toLowerCase()) to = [];
    if (!to.length) { skipped.push(m.student); return; }
    if (used + to.length > quota) { skipped.push(m.student); return; }
    // One message to the student's own addresses (school and, if chosen, personal): nobody else is on it.
    if (failed) { skipped.push(m.student); return; }
    if (m.share && m.share.length) noShare += eventFilesShareFor_(db, m.student, [].concat(m.share).slice(0, 20), shareSeen);  // view only, their school email; before the email, so the link opens
    try { MailApp.sendEmail({ to: to.join(','), subject: subjectLine_(m.subject), body: String(m.body).slice(0, 20000), name: programName_() }); }
    catch (e) { failed = Core.noAddresses(e.message || String(e)); skipped.push(m.student); return; }  // stop here, and say how many went, so a retry doesn't send twice
    sent++; used += to.length;
  });
  if (failed) return { sent: sent, failed: failed, message: 'Sent ' + sent + ' of ' + (p.messages || []).length + ', then Google said: ' + failed + ' Check your Sent folder before sending again, or the first ' + sent + ' get it twice.' };
  return { sent: sent, message: 'Sent ' + sent + ' email' + (sent === 1 ? '' : 's') + (o.personal ? ' (school and personal emails)' : '') + (skipped.length ? '; skipped ' + skipped.length + ' (no matching email or daily limit reached).' : '.') + (noShare ? ' ' + noShare + ' file' + (noShare === 1 ? '' : 's') + ' couldn’t be shared; check its sharing in Drive.' : '') };
}

/** One student's phone and personal email, for the People tab. They are fetched when you open that
 * card and never stored in the page, drafts or the Change Log. */
function apiContact(key) {
  ownerOnly_();
  var s = (dbRead_(['Students']).Students || []).filter(function (r) { return r['Student Key'] === key; })[0];
  if (!s) throw new Error('No student ' + key + '.');
  var id = String(s['District Student ID'] || '').trim();
  // Shown only while the card is open; the page keeps none of it after Hide or a reload.
  return { key: key, phone: String(s.Phone || ''), personalEmail: String(s['Personal Email'] || ''), studentId: id, masked: id ? '\u2022\u2022' + id.slice(-2) : '', hasId: !!id };
}
/** Fix a phone number, personal email or district ID from the People tab (written straight to the Students tab). */
function apiSetContact(p) {
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), s = (db.Students || []).filter(function (r) { return r['Student Key'] === p.key; })[0];
    if (!s) throw new Error('No student ' + p.key + '.');
    var phone = String(p.phone || '').trim().slice(0, 40), mail = String(p.personalEmail || '').trim().slice(0, 120);
    if (mail && !EMAIL_RE.test(mail)) throw new Error('That personal email does not look right (one address, no commas).');
    var id = p.studentId === undefined ? null : String(p.studentId).trim();
    if (id !== null && !/^[A-Za-z0-9-]{0,20}$/.test(id)) throw new Error('A district ID is letters and digits only (up to 20).');
    // Updated At stays as it is: the page cannot see these fields, so changing it would make your next
    // edit to this student look like a conflict.
    s.Phone = phone; s['Personal Email'] = mail;
    if (id !== null) s['District Student ID'] = id;
    dbSetting_(db, 'Data Revision', (Number(Core.settingsMap(db)['Data Revision']) || 1) + 1);
    dbWrite_(db, ['Students', 'Settings']);
    try { dbAppendLog_([{ 'Change ID': 'CH' + dbNow_().replace(/\D/g, '').slice(2, 14) + '901', 'Batch ID': 'CONTACT', Timestamp: dbNow_(), User: Session.getActiveUser().getEmail() || 'you',
      'School Year': '', Action: 'Edit', Table: 'Students', 'Record Key': p.key, Summary: s['Scheduling Name'] + ': contact details updated', Before: '', After: '' }]); }
    catch (e) { console.error('Change Log write failed: ' + e.message); }  // the details themselves are saved
    return apiContact(p.key);
  } finally { lock.releaseLock(); }
}
/** One email to the whole team (or the students you picked): the ParentSquare table, a change notice or
 * your own message. It goes to you, with the students on Bcc, using only the emails on file: school emails,
 * plus personal emails when p.personal is set (the page cannot add other addresses). */
function apiEmailTeam(p) {
  ownerOnly_();
  var db = dbRead_(['Students']), emails = [], o = { school: p.school !== false, personal: !!p.personal };
  var want = {}; (p.students || []).forEach(function (k) { want[k] = 1; });
  (db.Students || []).forEach(function (s) {
    if (!want[s['Student Key']] || !teamStatus_(s)) return;
    studentAddresses_(s, o).forEach(function (e) { if (emails.indexOf(e) < 0) emails.push(e); });
  });
  if (!o.school && !o.personal) throw new Error('Tick school emails, personal emails or both.');
  if (!emails.length) throw new Error('None of those students has ' + (o.personal && o.school ? 'an email' : o.personal ? 'a personal email' : 'a school email') + ' on file.');
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail(), quota = MailApp.getRemainingDailyQuota();
  // Never put a student in To (the rest of the batch would see their address).
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var batches = Math.ceil(emails.length / 45);
  if (quota < emails.length + (me ? batches : 0)) throw new Error('Google\'s daily email limit is nearly used up (' + quota + ' left). Try again tomorrow.');
  var html = emailHtml_(String(p.html || '').slice(0, 250000));
  var subject = subjectLine_(p.subject, programName_() + ' schedule'), text = String(p.text || '').slice(0, 50000);
  // Bcc keeps student addresses private from each other; batches stay under Google's per-message limit.
  var sent = 0;
  for (var i = 0; i < emails.length; i += 45) {
    var batch = emails.slice(i, i + 45);
    try { MailApp.sendEmail({ to: me, bcc: batch.join(','), subject: subject, body: text, htmlBody: html || undefined, name: programName_() }); }
    catch (e) { throw new Error((sent ? 'Sent to ' + sent + ' of ' + emails.length + ' students, then: ' : '') + Core.noAddresses(e.message) + (sent ? ' Check your Sent folder before trying again, or they get it twice.' : '')); }
    sent += batch.length;
  }
  return { sent: emails.length, message: 'Emailed ' + emails.length + ' address' + (emails.length === 1 ? '' : 'es') + (o.personal ? ' (school and personal)' : '') + ' on Bcc, with a copy to you.' };
}

/** R-152 part 1 (decisions 2753–2765; his Nov 13 OK, 2753): Email who's free… for an open shift. ONE email, the ticked students'
 * school emails in To and you in Cc, so Reply all reaches everyone. Active students only; school emails only (never personal, never
 * phones); at most Core.OPEN_SHIFT_MAX (49) students; only on his press of Send. Returns counts only: no address reaches the page. */
function apiEmailOpenShift(p) {
  ownerOnly_();
  p = p || {};
  var want = {}, keys = (p.students || []).map(String), emails = [], none = 0;
  keys.forEach(function (k) { want[k] = 1; });
  if (keys.length > Core.OPEN_SHIFT_MAX) throw new Error('Google allows ' + Core.OPEN_SHIFT_MAX + ' students per email (you are the 50th). Untick ' + (keys.length - Core.OPEN_SHIFT_MAX) + '.');
  (dbRead_(['Students']).Students || []).forEach(function (s) {
    if (!want[s['Student Key']] || String(s.Status || 'Active') !== 'Active') return;
    var a = studentAddresses_(s, { school: true, personal: false });  // school email only, whatever else is on file
    if (!a.length) { none++; return; }
    if (emails.indexOf(a[0]) < 0) emails.push(a[0]);
  });
  if (!emails.length) throw new Error('None of those students has a school email on file.');
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var quota = MailApp.getRemainingDailyQuota();
  if (quota < emails.length + 1) throw new Error('Google\'s daily email limit is nearly used up (' + quota + ' left). Try again tomorrow.');
  var subject = subjectLine_(p.subject, programName_() + ' open shift'), text = String(p.text || '').slice(0, 20000);
  try { MailApp.sendEmail({ to: emails.join(','), cc: me, subject: subject, body: text, name: programName_() }); }
  catch (e) { throw new Error(Core.noAddresses(e.message || String(e))); }
  return { sent: emails.length, none: none, message: 'Emailed ' + emails.length + ' student' + (emails.length === 1 ? '' : 's') + ' (school emails, in To) with you in Cc, so Reply all reaches everyone.' + (none ? ' ' + none + ' had no school email on file.' : '') };
}

/** R-152 part 2 (decision 2763): Who took it? › Tell the others it's covered. The page names only the first email's Messages row;
 * the students come from that row's Notes (the keys it was sent to), so this email can only go to the same students: their school
 * emails in To, you in Cc (2753), Active only, never personal, never phones. Returns counts only. */
function apiEmailOpenShiftCovered(p) {
  ownerOnly_();
  p = p || {};
  var db = dbRead_(['Messages', 'Students']), row = null;
  (db.Messages || []).forEach(function (r) { if (String(r['Message Key']) === String(p.message || '') && String(r.Purpose) === Core.OPEN_SHIFT_PURPOSE && String(r.Action) === 'Emailed') row = r; });
  var n = row && Core.openShiftNoteRead(row.Notes);
  if (!n) throw new Error('The first open-shift email isn\'t in your Sheet yet. Save, then try again.');
  if (p.shift && n.shift !== String(p.shift)) throw new Error('That email was about another shift.');
  if (!n.to.length) throw new Error('That email was sent before the app kept who it went to. Reply all from Gmail instead.');
  var want = {}, emails = [];
  n.to.forEach(function (k) { want[k] = 1; });
  (db.Students || []).forEach(function (s) {
    if (!want[s['Student Key']] || String(s.Status || 'Active') !== 'Active') return;
    var a = studentAddresses_(s, { school: true, personal: false });
    if (a.length && emails.indexOf(a[0]) < 0) emails.push(a[0]);
  });
  if (!emails.length) throw new Error('None of those students has a school email on file.');
  if (emails.length > Core.OPEN_SHIFT_MAX) throw new Error('Google allows ' + Core.OPEN_SHIFT_MAX + ' students per email.');
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var quota = MailApp.getRemainingDailyQuota();
  if (quota < emails.length + 1) throw new Error('Google\'s daily email limit is nearly used up (' + quota + ' left). Try again tomorrow.');
  var subject = subjectLine_(p.subject, 'Re: ' + String(row.Subject || programName_() + ' open shift')), text = String(p.text || '').slice(0, 20000);
  if (!text.trim()) throw new Error('Write the email first.');
  try { MailApp.sendEmail({ to: emails.join(','), cc: me, subject: subject, body: text, name: programName_() }); }
  catch (e) { throw new Error(Core.noAddresses(e.message || String(e))); }
  return { sent: emails.length, message: 'Told ' + emails.length + ' student' + (emails.length === 1 ? '' : 's') + ' it\'s covered (the same students, in To) with you in Cc.' };
}

/** Q-035 (his Keep on all 8 marks, Dec 3, 2026): Independent › Games › Ask for filmers…. ONE email from you to you with the students on
 * Bcc (the team-email rule): only students cleared to film (Core.clearedStudents) and only their school emails, by the sign-up sheet's own
 * rule (Core.signupShareList: never a personal email, never a phone). Only on his press of Send. Counts back only: no address reaches the page. */
function apiEmailFilmers(p) {
  ownerOnly_();
  p = p || {};
  var want = {}; (p.students || []).forEach(function (k) { want[String(k)] = 1; });
  var db = dbReadAll_(), S = Core.settingsMap(db), M = Core.buildModel(db, { year: S['Active School Year'], now: dbNow_() });
  var picked = Core.clearedStudents(M).filter(function (st) { return want[st.key]; });  // a key that isn't a cleared student is never emailed
  var list = Core.signupShareList(picked, Core.contactDomain(S)), emails = list.emails;
  if (!picked.length) throw new Error('None of those students is cleared to film.');
  if (!emails.length) throw new Error('None of those students has a school email on file.');
  var text = String(p.text || '').slice(0, 20000);
  if (!text.trim()) throw new Error('Write the email first.');
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var batches = Math.ceil(emails.length / 45), quota = MailApp.getRemainingDailyQuota();
  if (quota < emails.length + batches) throw new Error('Google\'s daily email limit is nearly used up (' + quota + ' left). Try again tomorrow.');
  var subject = subjectLine_(p.subject, programName_() + ': games that need a filmer'), sent = 0;
  for (var i = 0; i < emails.length; i += 45) {  // Bcc keeps their addresses from each other; batches stay under Google's per-message limit
    var batch = emails.slice(i, i + 45);
    try { MailApp.sendEmail({ to: me, bcc: batch.join(','), subject: subject, body: text, name: programName_() }); }
    catch (e) { throw new Error((sent ? 'Sent to ' + sent + ' of ' + emails.length + ' filmers, then: ' : '') + Core.noAddresses(e.message || String(e)) + (sent ? ' Check your Sent folder before trying again, or they get it twice.' : '')); }
    sent += batch.length;
  }
  var none = list.off.length;
  return { sent: sent, none: none, message: 'Emailed ' + Core.plural(sent, 'filmer') + ' (school emails, on Bcc) with you in To.' + (none ? ' ' + none + ' had no school email on file.' : '') };
}

/** 2.83.1 (R-118 Fix now #1, U-1): Change notice › Email the affected students. One email per student, each with their own text,
 * from you to you with that student on Bcc. A student taken off a shift (m.off) gets the school email only, whatever p.personal says;
 * the others get their personal email too when you tick it. Addresses come only from the Students tab. */
function apiEmailNotice(p) {
  ownerOnly_();
  var db = dbRead_(['Students']), byKey = {};
  (db.Students || []).forEach(function (s) { byKey[s['Student Key']] = s; });
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var msgs = (p && p.messages) || [], quota = MailApp.getRemainingDailyQuota(), sent = 0, used = 0, skipped = 0, failed = '';
  msgs.forEach(function (m) {
    var s = byKey[m.student]; if (s && !teamStatus_(s)) s = null;
    var to = s ? studentAddresses_(s, { school: true, personal: !!p.personal && !m.off }) : [];
    if (!to.length || failed || used + to.length + 1 > quota) { skipped++; return; }
    try { MailApp.sendEmail({ to: me, bcc: to.join(','), subject: subjectLine_(m.subject), body: String(m.body || '').slice(0, 20000), name: programName_() }); }
    catch (e) { failed = Core.noAddresses(e.message || String(e)); skipped++; return; }  // stop: a retry must not send twice
    sent++; used += to.length + 1;
  });
  if (failed) return { sent: sent, failed: failed, message: 'Sent ' + sent + ' of ' + msgs.length + ', then Google said: ' + failed + ' Check your Sent folder before sending again, or the first ' + sent + ' get it twice.' };
  return { sent: sent, message: 'Sent ' + sent + ' email' + (sent === 1 ? '' : 's') + ', one per student, each to you with the student on Bcc' + (skipped ? '; skipped ' + skipped + ' (no email on file or daily limit reached).' : '.') };
}

/** Email HTML from the page, reduced to plain formatting: an allow-list of tags, and style as the only attribute. */
var EMAIL_TAGS = ['div', 'p', 'br', 'b', 'strong', 'i', 'em', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4'];
function emailHtml_(html) {
  var out = String(html || '').slice(0, 249000), prev = null;  // B-05: 1,000 under the cap leaves room for the closing tags (emailClose_)  // 2.19.1 (QA): the cap keeps the clean-up quick (2.26.0 bug-check: 60000 cut a month of ParentSquare cards, about 2.7 KB each)
  for (var n = 0; n < 5 && out !== prev; n++) {  // repeat: removing one tag can join the pieces of another
    prev = out;
    out = out.replace(/<!--[\s\S]*?(-->|$)/g, '')
      .replace(/<(script|style|iframe|object|embed|template|svg|math|noscript|textarea|title)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')
      .replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, function (m, tag, attrs) {
        tag = tag.toLowerCase();
        if (EMAIL_TAGS.indexOf(tag) < 0) return '';
        if (m.charAt(1) === '/') return '</' + tag + '>';
        var keep = '', st = /\sstyle\s*=\s*"([^"]*)"/i.exec(attrs);
        // Styles: no functions, escapes, entities or comments at all (they hide url(...) fetches), so only plain values like color:#333 get through.
        if (st && !/[()\\&]|\/\*|expression|javascript:|@import|behavior/i.test(st[1])) keep += ' style="' + st[1].replace(/[<>]/g, '') + '"';
        var cs = /\scellspacing\s*=\s*"(\d+)"/i.exec(attrs); if (cs) keep += ' cellspacing="' + cs[1] + '"';
        return '<' + tag + keep + '>';
      });
  }
  out = emailClose_(out.replace(/<[a-zA-Z\/][^<>]*$/, ''));  // a half tag at the very end goes (never text before it)
  if (out.length > 250000) out = out.slice(0, 250000).replace(/<[a-zA-Z\/][^<>]*$/, '');  // bug-check: deep nesting can't pass the cap
  return out.replace(/<(?![a-z\/])/gi, '&lt;');
}
/** B-05 (2.107.1): a long email cut at the cap can end inside cards; close what is still open (innermost first), so the email
 * ends cleanly instead of leaving it to the mail client. Closing tags with nothing open to close are dropped. */
function emailClose_(html) {
  var open = [];
  var out = String(html).replace(/<(\/?)([a-z0-9]+)\b[^>]*>/g, function (m, slash, tag) {
    if (tag === 'br') return m;
    if (!slash) { open.push(tag); return m; }
    var at = open.lastIndexOf(tag); if (at < 0) return '';
    var shut = open.splice(at).slice(1).reverse().map(function (t) { return '</' + t + '>'; }).join('');
    return shut + m;
  });
  return out + open.reverse().map(function (t) { return '</' + t + '>'; }).join('');
}

/* ================================================================ menus */
function menuOpenApp_() {
  // Settings › App URL (the /exec link from Deploy › Manage deployments) wins; getUrl() can return the /dev test link.
  // R-145 (2832): the same rule as the emails; Google's getUrl() is shown only as a labelled guess (it can be the test deployment's dead link).
  var url = Core.emailAppLink(Core.settingsMap(dbRead_(['Settings']))).url, guess = '';
  if (!url) { try { guess = Core.execUrl(ScriptApp.getService().getUrl()); } catch (e) { guess = ''; } }
  var safe = Core.htmlEsc(url || ''), gsafe = Core.htmlEsc(guess);
  var html = url ? '<p style="font:15px Arial">Open the scheduler:</p><p><a href="' + safe + '" target="_blank" style="font:600 16px Arial">' + safe + '</a></p><p style="font:13px Arial;color:#555">Bookmark it. It opens straight into the schedule.</p>' :
    '<p style="font:15px Arial">Open the scheduler from your bookmark, then paste its link in Settings › General › Program › App URL so this menu and your emails link to it.</p>' +
    (guess ? '<p style="font:13px Arial;color:#555">Google’s guess (it may not open): <a href="' + gsafe + '" target="_blank">' + gsafe + '</a></p>' :
      '<p style="font:13px Arial;color:#555">Not deployed yet? Extensions › Apps Script › Deploy › New deployment › Web app (Execute as: Me, Who has access: Only myself).</p>');
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(180), 'PiRaiders Scheduler');
}
/** R-145 part 2 (2833): the page saw the exact /exec link it is open at; keep it as Settings › App URL Seen ("<link> <day>", SET_OWN) so
 * emails can use it when App URL is blank and Settings can say when App URL differs. Only a real /exec link; nothing else is written,
 * the Data Revision isn't raised (no other row changes, and an open page patches its own copy). Returns { ok, value }. */
function apiAppUrlSeen(url) {
  ownerOnly_();
  var day = dbNow_().slice(0, 10), value = Core.appUrlSeenValue(url, day);
  if (!value) return { ok: false, value: '' };
  var lock = dbLock_();
  try {
    var d = dbRead_(['Settings']);
    if (String(Core.settingsMap(d)[Core.APP_SEEN_KEY] || '') === value) return { ok: true, value: value };
    dbSetting_(d, Core.APP_SEEN_KEY, value);
    dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  return { ok: true, value: value };
}
/** Menus and the hourly trigger can run before the app was ever opened after an update, so add any missing tabs first. */
function ensureTabs_() { try { dbLayoutCheck_(true); } catch (e) { console.error('Could not add missing tabs or update the layout: ' + e.message); } }
function menuSync_() { ensureTabs_(); var r = apiSyncForms(''); SpreadsheetApp.getActiveSpreadsheet().toast(r.message, 'PiRaiders', 8); }
function menuBuildForms_() { ensureTabs_(); var r = apiBuildForms(''); SpreadsheetApp.getActiveSpreadsheet().toast(r.message, 'PiRaiders', 10); }
function menuTriggerOn_() {
  menuTriggerOff_(true);
  ScriptApp.newTrigger('triggerSync_').timeBased().everyHours(1).create();
  SpreadsheetApp.getActiveSpreadsheet().toast('Form answers will sync every hour.', 'PiRaiders', 6);
}
function menuTriggerOff_(quiet) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'triggerSync_') ScriptApp.deleteTrigger(t); });
  if (quiet !== true) SpreadsheetApp.getActiveSpreadsheet().toast('Hourly sync is off.', 'PiRaiders', 6);
}
function triggerSync_() {
  var t0 = Date.now();  // B-16: Next game counts this run's time from here
  ensureTabs_();
  try { var r = apiSyncForms(''); if (r.failed) console.warn('Hourly sync: ' + r.message); } catch (e) { console.warn('Hourly sync: ' + e.message); }  // 2.25.1 bug-check: a busy lock never skips the other jobs
  try { calendarAutoCheck_(); } catch (e) { console.warn('Calendar links: ' + e.message); }  // 2.13.0: once a week (Settings › Independent)
  try { districtAutoCheck_(); } catch (e) { console.warn('District calendar: ' + e.message); }  // 2.50.0 (R-70): as often as the calendar links
  try { signupAutoSync_(); } catch (e) { console.warn('Sign-up sheet: ' + e.message); }  // 2.14.0: every hour, once the sheet exists
  try { equipAutoSync_(); } catch (e) { console.warn('Equipment form: ' + e.message); }  // 2.15.0: every hour, once the form exists
  try { dropAutoLook_(); } catch (e) { console.warn('Drop-offs: ' + e.message); }  // R-155 part 1 (3172): every hour, once the Drop Off folder is set
  try { dropShareAuto_(); } catch (e) { console.warn('Drop Off sharing: ' + e.message); }  // R-182 (3918): once a day, only the Drop Off the app made
  try { highlightAutoLook_(); } catch (e) { console.warn('Highlights: ' + e.message); }  // R-161 part 1a (3766): every hour, once PiRaiders › <year> › Highlights exists
  try { invReportAutoSync_(); } catch (e) { console.warn('Report form: ' + e.message); }  // 2.71.0 (R-74 rung 7): every hour, once the form exists
  try { hypeFormAutoSync_(); } catch (e) { console.warn('Hype coach form: ' + e.message); }  // Q-028 part 2: every hour, once this year's coach form exists
  try { hypeDropAuto_(); } catch (e) { console.warn('Tang Drop Off: ' + Core.noAddresses(e.message)); }  // Q-029 part 3: every hour, once Tang Drop Off is set
  try { crewCheckAuto_(); } catch (e) { console.warn('Crew form check: ' + e.message); }  // 2.33.0 (R-42): once a day
  try { mediaImportSwap_(); } catch (e) { console.warn('Imported shortcuts: ' + e.message); }  // 2.64.0 (R-87, 1802): once a day, a finished game's shortcut becomes a copy
  try { nextGameAuto_(t0); } catch (e) { console.warn('Next game: ' + e.message); }  // 2.39.0 (R-35): each morning, and (2.39.1) the hour an event ends: the next game's run of show PDFs (Q-027 part 1a: no Next game copies, no TriCaster ticks)
  try { rosPrintEmailRun_(); } catch (e) { console.warn('Run of show email: ' + e.message); }  // 2.81.0 (R-112, your Change on 1966): game day, from 6 AM, once per version
  try { autoUpdateHourly_(); } catch (e) { console.warn('Updates: ' + e.message); }  // 2.52.0 (1533): a newer zip installs itself while the app isn't in use
  try { checkinAuto_(); } catch (e) { console.warn('Check-in summary: ' + e.message); }  // 2.80.0 (R-107, 2047): last month's, once, when you switched it on
  try { logoFindAuto_(); } catch (e) { console.warn('Logo finder: ' + e.message); }  // R-172 (3128): once a night, up to 10 new schools
  try { monthlyBackupAuto_(); } catch (e) { console.warn('Monthly backup: ' + e.message); }  // Q-026: the 1st of each month, 1 to 5 AM
  try { alertsRun_(); } catch (e) { console.warn('Email alerts: ' + e.message); }
  try { pickupHourly_(); } catch (e) { console.warn('AV teachers’ email: ' + e.message); }  // 2.58.0 (R-82): a late kit (1646) and a pickup that came up after the week's email (1647), to that school's AV teachers  // 2.57.0 (R-83): what can't wait for the weekly email (last, so it sees this run's checks)
}
function menuHealth_() {
  ensureTabs_();
  var db = dbReadAll_(), M = Core.buildModel(db, {}), issues = Core.healthCheck(db, M).filter(function (i) { return i.level !== 'hidden'; });  // 2.12.0: This is fine ones stay hidden
  var html = '<div style="font:14px Arial">' + (issues.length ? issues.map(function (i) { return '<p><b>' + (i.level === 'error' ? 'Fix' : i.level === 'warn' ? 'Check' : 'Note') + ':</b> ' + i.text.replace(/</g, '&lt;') + '</p>'; }).join('') : '<p>All clear.</p>') + '</div>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(640).setHeight(460), 'Data check');
}
/** A static month grid on a "Schedule View" tab, for people who prefer to look at the Sheet. */
function menuScheduleView_() {
  ensureTabs_();
  var db = dbReadAll_(), M = Core.buildModel(db, {}), month = M.now.slice(0, 7);
  if (!M.months.length) { SpreadsheetApp.getActiveSpreadsheet().toast('There are no events this school year yet.', 'PiRaiders', 6); return; }
  if (M.months.indexOf(month) < 0) month = M.months.filter(function (m) { return m >= month; })[0] || M.months[M.months.length - 1];
  var shifts = M.shifts.filter(function (s) { return s.month === month && !s.cancelled; });
  var roles = M.roles.filter(function (r) { return r.active && !Core.isTrainRole(r.key); });
  var grid = [[Core.fmtMonth(month)].concat(shifts.map(function (s) { return Core.fmtDate(s.date); }))];
  grid.push(['Event'].concat(shifts.map(function (s) { return s.label; })));
  grid.push(['Work'].concat(shifts.map(function (s) { return Core.fmtRange(s.start, s.end); })));
  roles.forEach(function (r) { grid.push([r.name].concat(shifts.map(function (s) { var a = Core.slotsFor(M, s)[r.key]; return s.needed.indexOf(r.key) < 0 ? '—' : a ? M.studentByKey[a.student].name : ''; }))); });
  var sh = dbSs_().getSheetByName('Schedule View') || dbSs_().insertSheet('Schedule View');
  sh.clear();
  if (grid[0].length > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), grid[0].length - sh.getMaxColumns());
  grid = grid.map(function (row) { return row.map(Core.sheetCell); });  // 2.25.1 bug-check: a name or label starting with = + - @ stays text, never a formula
  sh.getRange(1, 1, grid.length, grid[0].length).setValues(grid).setWrap(true).setVerticalAlignment('top');
  sh.getRange(1, 1, 1, grid[0].length).setFontWeight('bold').setBackground('#23272E').setFontColor('#FFFFFF');
  sh.getRange(1, 1, grid.length, 1).setFontWeight('bold');
  sh.setFrozenRows(3); sh.setFrozenColumns(1); sh.setColumnWidths(2, Math.max(1, shifts.length), 170);
  sh.getRange(grid.length + 2, 1).setValue('Read-only snapshot written ' + dbNow_() + '. Edit the schedule in the app.').setFontColor('#777777');
}
