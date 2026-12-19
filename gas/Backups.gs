/* 2.81.2 (R-116, 2101): backupsShared_ doesn't count your own other accounts (Settings › My Other Accounts) as sharing. */
/* 2.78.0 (R-98, 2017–2019, 2021): Import students… reads through importsOpen_ (a link to a Sheet, an Excel file or a CSV; which tab); Import data takes an Excel link and leaves a record in the Imports tab (Kind Data). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* 2.56.0 (R-78 part 2, 1592): apiDataExport records Settings › Last Data Export (short locked write) and returns the year's view. */
/**
 * PiRaiders Scheduler 2.31.0 (PiRaiders Backups is made inside the PiRaiders folder) — Setup › Backup and move (2.30.0: R-36 Merge or delete a student, 914–919; R-24, decisions 718–736; 2.29.0: R-15 Import data, Undo import, Scan footage folders, the score report, 865–909).
 * 2.46.0 (R-56): Import data reads a blank Sponsors › Active as not given (Active), like Contacts.
 * 2.33.0 (R-43): Export data goes in <PiRaiders> › <year> › Exports › Data exports (not PiRaiders Backups).
 *
 * Export settings… writes one .json file to your Drive folder "PiRaiders Backups" (made next to PiRaiders Updates):
 * Settings and the setup tables only, never a student (720) and never this workbook's own links (721).
 * Import settings… lists those files (or reads a pasted link to a .json file or another PiRaiders workbook) and hands
 * the page the file; the page shows the check screen and adds the changes as unsaved edits (730). A backup of your
 * settings as they are is saved first (725).
 * Export data… copies one school year's rows into a new Sheet in PiRaiders Backups; phones, personal emails and IDs
 * only when you tick them (733). Import students… reads a roster sheet; only names, school, class, status and school
 * email reach the page (734).
 */

var BACKUPS_FOLDER = 'PiRaiders Backups';
var BACKUP_MAX_BYTES = 2 * 1024 * 1024, BACKUP_LIST_MAX = 60;

/** Your PiRaiders Backups folder (one you own). create: make it when missing, next to PiRaiders Updates (724). */
function backupsFolder_(create) {
  var me = importsMe_(), it = DriveApp.getFoldersByName(BACKUPS_FOLDER);
  while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f) && importsOwned_(f, me)) return f; }
  if (!create) return null;
  var inMain = driveNewFolder_(BACKUPS_FOLDER); if (inMain) return inMain;  // 2.31.0: inside the PiRaiders folder once it exists
  var parent = null, up = DriveApp.getFoldersByName('PiRaiders Updates');
  while (!parent && up.hasNext()) {
    var u = up.next(); if (importsTrashed_(u) || !importsOwned_(u, me)) continue;
    try { var ps = u.getParents(); if (ps && ps.hasNext()) parent = ps.next(); } catch (e) { parent = null; }
  }
  return parent && typeof parent.createFolder === 'function' ? parent.createFolder(BACKUPS_FOLDER) : DriveApp.createFolder(BACKUPS_FOLDER);
}
/** Shared by link, or with named people (bug-check: PRIVATE also covers a folder shared with someone by name). */
function backupsShared_(folder) {
  try { if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE) return true; } catch (e) { /* can't tell */ }
  // 2.81.2 (R-116, 2101): the people added; your own other accounts (Settings › My Other Accounts) don't count. Every private-folder rule in the
  // app (backups, event files, Inventory photos, Next game, PCF and agreement folders, exports, the tidy-up) asks this one question.
  var people = [];
  try { (folder.getEditors ? folder.getEditors() : []).concat(folder.getViewers ? folder.getViewers() : []).forEach(function (u) { people.push(driveUserEmail_(u)); }); } catch (e) { return false; }
  return Core.driveSharedWithOthers('PRIVATE', people, driveMineList_());
}
/** A Drive user's address ('' when it can't be read: counts as someone else). */
function driveUserEmail_(u) { try { return typeof u === 'string' ? u : String(u && u.getEmail ? u.getEmail() : ''); } catch (e) { return ''; } }
/** Your own addresses: Settings › My Other Accounts and the account the app runs as. Read once per run (a run is one click or one timed job). */
var DRIVE_MINE_CACHE_ = null;
function driveMineList_(S) {  // R-120 part 2d-1: S, the Settings the caller already read (opening the app), saves a second read
  if (DRIVE_MINE_CACHE_) return DRIVE_MINE_CACHE_;
  var out = []; try { out = Core.driveMine(S && typeof S === 'object' ? S : Core.settingsMap(dbRead_(['Settings']))); } catch (e) { out = []; }
  try { var me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); if (me) out.push(me); } catch (e) { /* not known */ }
  DRIVE_MINE_CACHE_ = out; return out;
}
var BACKUP_SHEET_RE = /\/spreadsheets\/(?:u\/\d+\/)?d\//;
function backupsInside_(f, folder) { var ps = f.getParents(); while (ps.hasNext()) { if (ps.next().getId() === folder.getId()) return true; } return false; }
/** The setup tables (and Settings, School Years) of this workbook. */
function backupsSetupDb_() { return dbRead_(['Settings', 'School Years'].concat(Core.SETUP_TABLES)); }
/** Old column names → today's, from schema.json's "was" lists (an older file reads in today's layout, 731). */
function backupsRenames_() {
  var out = {};
  SCHEMA.tables.forEach(function (t) { (t.columns || []).forEach(function (c) { (c.was || []).forEach(function (w) { (out[t.name] = out[t.name] || {})[w] = c.name; }); }); });
  return out;
}

/** Export settings… (718–725). p: { local: this computer's view settings, forOther: bool, note: 'backup before import' }. */
function apiBackupExport(p) {
  ownerOnly_();
  p = p || {};
  var db = backupsSetupDb_(), S = Core.settingsMap(db), now = dbNow_();
  var file = Core.settingsExport(db, { now: now.slice(0, 16), app: APP_VERSION, schema: SCHEMA.schemaVersion || S['Schema Version'] || '', from: S['Program Name'] || dbSs_().getName(),
    local: p.local && typeof p.local === 'object' ? p.local : null, forOther: !!p.forOther, workbook: dbSs_().getId() });
  var name = Core.settingsFileName(S, now, p.note ? String(p.note).slice(0, 40) : p.forOther ? 'for someone else' : '');
  var folder = backupsFolder_(true), out = folder.createFile(name, JSON.stringify(file, null, 1), 'application/json');
  return { id: out.getId(), name: out.getName(), url: out.getUrl(), folder: { name: folder.getName(), url: folder.getUrl() },
    warning: backupsShared_(folder) ? 'Your PiRaiders Backups folder is shared with other people, so they can open this file.' : '' };
}
/** Import settings…: the .json files in PiRaiders Backups, newest first (727). */
function apiBackupList() {
  ownerOnly_();
  var folder = backupsFolder_(true), out = [], it = folder.getFiles();
  while (it.hasNext() && out.length < 2000) {
    var f = it.next(); if (importsTrashed_(f)) continue;
    var name = String(f.getName()); if (!/\.json$/i.test(name)) continue;
    out.push({ id: f.getId(), name: name, updated: importsWall_(f.getLastUpdated()), size: f.getSize ? f.getSize() : 0 });
  }
  out.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)) || b.name.localeCompare(a.name); });
  return { folder: { name: folder.getName(), url: folder.getUrl() }, files: out.slice(0, BACKUP_LIST_MAX), more: Math.max(0, out.length - BACKUP_LIST_MAX) };
}
/** What in this workbook (every school year) still uses an event type or a role: never removed by an import (729). */
function backupsInUse_() {
  var db = dbRead_(['Events', 'Assignments', 'Work Log']), types = {}, roles = {};
  (db.Events || []).forEach(function (e) { types[String(e['Event Type'])] = 1; });
  (db.Assignments || []).concat(db['Work Log'] || []).forEach(function (a) { roles[String(a['Role Key'])] = 1; });
  return { types: Object.keys(types), roles: Object.keys(roles) };
}
function backupsParse_(text, name) {
  var file;
  try { file = JSON.parse(String(text || '').replace(/^﻿/, '')); } catch (e) { throw new Error(name + ' isn’t a PiRaiders settings file (it isn’t readable JSON).'); }
  var why = Core.settingsFileCheck(file, APP_VERSION); if (why) throw new Error(why);
  return Core.settingsUpgrade(file, backupsRenames_());
}
/** Import settings…: one file, by id (from the list) or by a pasted link to a .json file or a PiRaiders workbook (727).
 * Returns { name, file, inUse }. Only settings ever come back: a workbook link is read as a settings file. */
function apiBackupRead(p) {
  ownerOnly_();
  p = p || {};
  var id = String(p.id || ''), url = String(p.url || '').trim();
  if (id) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error('Pick a file from the list.');
    var folder = backupsFolder_(false); if (!folder) throw new Error('There is no PiRaiders Backups folder in your Drive yet.');
    var f = DriveApp.getFileById(id);
    if (!backupsInside_(f, folder) || importsTrashed_(f)) throw new Error('That file isn’t in your PiRaiders Backups folder any more.');
    if (f.getSize && f.getSize() > BACKUP_MAX_BYTES) throw new Error(f.getName() + ' is larger than 2 MB: a settings file is far smaller. Is it the right file?');
    return { name: f.getName(), file: backupsParse_(f.getBlob().getDataAsString('UTF-8'), f.getName()), inUse: backupsInUse_(), here: Core.workbookTag(dbSs_().getId()) };
  }
  if (!url) throw new Error('Pick a file, or paste a link.');
  var bare = /^[\w-]{25,}$/.test(url) ? url : '';
  if (bare) { try { if (String(DriveApp.getFileById(bare).getMimeType()) !== 'application/vnd.google-apps.spreadsheet') url = 'https://drive.google.com/file/d/' + bare; } catch (e) { /* read as a workbook below, which says why */ } }
  if (BACKUP_SHEET_RE.test(url) || (bare && url === bare)) {
    // Bug-check: that workbook's own Schema Version (so older words are upgraded), and never its owner's details (they'd replace yours).
    var src = copySetupRead_(url), ver = Core.settingsMap(src.other)['Schema Version'] || '';
    var file = Core.settingsUpgrade(Core.settingsExport(src.other, { from: src.name, app: APP_VERSION, schema: ver, leaveMine: true }), backupsRenames_());
    return { name: src.name, file: file, inUse: backupsInUse_(), here: Core.workbookTag(dbSs_().getId()), workbook: true };
  }
  var m = /\/file\/d\/([A-Za-z0-9_-]{10,})/.exec(url) || /[?&]id=([A-Za-z0-9_-]{10,})/.exec(url);
  if (!m) throw new Error('That link isn’t a Drive file or a Google Sheet. Paste the link from Drive’s Share › Copy link.');
  var g;
  try { g = DriveApp.getFileById(m[1]); } catch (e) { throw new Error('Could not open that file. Check the link, and that your account can open it.'); }
  if (g.getSize && g.getSize() > BACKUP_MAX_BYTES) throw new Error(g.getName() + ' is larger than 2 MB: a settings file is far smaller. Is it the right file?');
  return { name: g.getName(), file: backupsParse_(g.getBlob().getDataAsString('UTF-8'), g.getName()), inUse: backupsInUse_(), here: Core.workbookTag(dbSs_().getId()) };
}

/** Export data… (732, 733): one Sheet in PiRaiders Backups, a tab per table, for one school year. */
function apiDataExport(p) {
  ownerOnly_();
  p = p || {};
  var parts = (p.parts || []).filter(function (x) { return Core.DATA_PARTS.some(function (d) { return d[0] === x; }); });
  if (!parts.length) throw new Error('Tick at least one part to export.');
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(p.year || S['Active School Year']), now = dbNow_();
  var x = dataExportBook_(db, S, year, parts, !!p.private, now, false), where = x.where, moved = x.moved, book = x.book, counts = x.counts;
  // 2.55.0 (R-78 part 2, 1592): Settings › Last Data Export (a short locked write); the view comes back with it.
  var after = null;
  try { var lock = dbLock_(); try { var db2 = dbReadAll_(); dbSetting_(db2, Core.LAST_EXPORT_KEY, now.slice(0, 16)); dbBumpRevision_(db2); dbWrite_(db2, ['Settings']); SpreadsheetApp.flush(); after = viewFor_(db2, p.view || year); } finally { lock.releaseLock(); } }
  catch (e) { console.warn('Could not record the export: ' + e.message); }
  return Object.assign(after || {}, { url: book.getUrl(), name: book.getName(), tabs: counts, private: !!p.private, folder: moved ? where.path : 'My Drive',
    message: 'Saved ' + book.getName() + ' in ' + (moved ? where.path : 'My Drive') + ': ' + counts.map(function (t) { return t.tab + ' ' + t.rows + ' row' + (t.rows === 1 ? '' : 's'); }).join(', ') + '.',
    warning: (moved ? '' : 'It couldn’t be moved into its folder, so it is in My Drive. ') + (p.private ? 'This file has phones, personal emails and IDs: keep it to yourself. ' : '') + (moved && backupsShared_(where.folder) ? 'Its folder is shared with other people.' : '') });
}
/** The Sheet Export data makes (Export data and the monthly backup share it): slow Drive work, outside the lock.
 * → { book, counts, where, moved }. */
function dataExportBook_(db, S, year, parts, priv, now, monthly) {
  var cols = {}; SCHEMA.tables.forEach(function (t) { cols[t.name] = t.columns.map(function (c) { return c.name; }); });
  var tabs = Core.dataExport(db, year, parts, cols, { private: !!priv });
  var book = SpreadsheetApp.create(Core.dataFileName(S, year, now, !!priv, !!monthly)), first = book.getSheets()[0], counts = [];
  try { dataExportTabs_(book, first, tabs, counts); }
  catch (e) { if (monthly) monthlyBackupTrash_(book.getId()); throw e; }  // Q-026 bug-check: a half-made monthly backup never stays behind (it tries again the next hour)
  // 2.33.0 (R-43): Data exports has its own folder, <PiRaiders> › <school year> › Exports › Data exports (it was PiRaiders Backups).
  var where = null, moved = true;
  try { where = driveExportFolder_('data', year, S); DriveApp.getFileById(book.getId()).moveTo(where.folder); } catch (e) { moved = false; console.warn('Could not move the export into its folder: ' + e.message); }
  return { book: book, counts: counts, where: where, moved: moved };
}
function dataExportTabs_(book, first, tabs, counts) {
  tabs.forEach(function (t, i) {
    var sh = i === 0 && first ? first : book.insertSheet(t.tab);
    if (i === 0 && first) sh.setName(t.tab);
    var nc = Math.max(1, t.headers.length), nr = t.rows.length + 1;
    if (sh.getMaxColumns() < nc) sh.insertColumnsAfter(sh.getMaxColumns(), nc - sh.getMaxColumns());
    if (sh.getMaxRows() < nr) sh.insertRowsAfter(sh.getMaxRows(), nr - sh.getMaxRows());
    sh.getRange(1, 1, nr, nc).setNumberFormat('@');  // dates and codes stay as the app wrote them
    sh.getRange(1, 1, nr, nc).setValues([t.headers.length ? t.headers : ['(none)']].concat(t.rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' ? v : v === true ? 'TRUE' : v === false ? 'FALSE' : String(v); }); })));
    sh.setFrozenRows(1);
    counts.push({ tab: t.tab, rows: t.rows.length });
  });
}
function monthlyBackupTrash_(id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('Monthly backup: could not put one in the trash: ' + e.message); } }

/** Q-026 (his Keep on all 7, Dec 1, 2026): the monthly backup, from the hourly job. Due on the 1st of the month between 1 and 5 AM
 * (Core.monthlyBackupDue): every part of the active school year, no private details, in the same folder as Export data. Keeps the
 * newest 12 (Core.monthlyBackupKeep); older ones go to the Drive trash. A failure is recorded (Monthly Backup Problem, one To-do line)
 * and tried again the next hour; the next one that works clears it. → 'made' | 'failed' | '' (not due). */
function monthlyBackupAuto_() {
  var now = dbNow_(), S0 = Core.settingsMap(dbRead_(['Settings']));
  if (!Core.monthlyBackupDue(S0, now)) return '';
  var K = Core.MONTHLY_BACKUP_KEYS, made = null, why = '';
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || '');
    if (!year) throw new Error('there is no active school year');
    made = dataExportBook_(db, S, year, Core.DATA_PARTS.map(function (d) { return d[0]; }), false, now, true);
  } catch (e) { why = monthlyBackupWhy_(e); console.warn('Monthly backup: ' + e.message); }
  var keep = made ? Core.monthlyBackupKeep(Core.monthlyBackupOptions(S0).files, made.book.getId()) : null;
  var shared = false; try { shared = !!(made && made.moved && backupsShared_(made.where.folder)); } catch (e) { shared = false; }  // Q-026 bug-check: as Export data warns, Settings says so
  var lock;
  try { lock = dbLock_(); }
  catch (e) { if (made) monthlyBackupTrash_(made.book.getId()); throw e; }  // Q-026 bug-check: the Sheet was busy, so nothing records it: it goes to the trash and the next hour tries again
  try {
    var d = dbRead_(['Settings']);
    if (made) { dbSetting_(d, K.last, now.slice(0, 16) + '|' + made.book.getName() + (made.moved && shared ? '|shared' : '')); dbSetting_(d, K.files, keep.files.join(',')); dbSetting_(d, K.problem, ''); }
    else dbSetting_(d, K.problem, now.slice(0, 10) + '|' + why);
    dbBumpRevision_(d); dbWrite_(d, ['Settings']); SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  if (keep) keep.trash.forEach(monthlyBackupTrash_);
  return made ? 'made' : 'failed';
}
/** A failure in his words, for the To-do line: never a file name or an address. */
function monthlyBackupWhy_(e) {
  var m = String((e && e.message) || e || '');
  if (/storage|quota|full/i.test(m)) return 'your Drive is full';
  if (/active school year/.test(m)) return 'there is no active school year';
  if (/service|timed? ?out|unavailable|try again/i.test(m)) return 'Google was busy; it tries again tonight';
  return 'Google said no; it tries again tonight';
}

/** Import students… (734): a roster sheet or CSV from PiRaiders Imports (id) or a Google Sheet link (url). Returns only
 * first and last name, school, graduation year or grade, status and a school email per row (Core.rosterRows). */
function apiRosterRead(p) {
  ownerOnly_();
  p = p || {};
  var rows, name;
  // 2.78.0 (R-98, 2017, 2019): the one reader: a file in PiRaiders Imports, or a link to a Sheet, an Excel file or a CSV; a workbook with tabs asks which.
  var g = importsOpen_({ id: p.id, url: p.url, tab: p.tab }, 'A roster');
  if (g.needTab) return importsAskTab_(g);
  rows = g.grid; name = g.name;
  rows = (rows || []).map(function (r) { return r.map(function (c) { return String(c).trim(); }); }).filter(function (r) { return r.some(Boolean); });
  if (rows.length < 2) throw new Error((name || 'That sheet') + ' has no rows under its headers.');
  var S = Core.settingsMap(dbRead_(['Settings'])), out = Core.rosterRows(rows, { domain: S['Hiring Student Email Domain'] || '' });
  if (!out.columns.some(function (c) { return c === 'first' || c === 'last' || c === 'name' || c === 'email'; })) throw new Error((name || 'That sheet') + ' has no name or email column in its first row.');
  if (!out.rows.length) throw new Error((name || 'That sheet') + ': no students found under the headers (a name or a school email on each row).');
  return { id: g.id, name: name || 'Roster', tab: g.tab || '', link: g.link, rows: out.rows, dropped: out.dropped, columns: out.columns };
}

/* ================================================================ Import data… (2.29.0, R-15 Past years' data, decisions 865–897)
 * A Google Sheet laid out like Export data (a tab per table, headers in row 1), from PiRaiders Imports or a link. The plan and the import run
 * here, on the whole Sheet (the page holds one school year), and the import saves at once with an Undo record (897). Private columns in the
 * file are never read (DATA_PRIVATE); the page gets counts and the left-out list, never the rows. */
var DATA_IMPORT_MAX_ROWS = 20000;
function dataFileRead_(p) {
  p = p || {};
  var id = String(p.id || ''), url = String(p.url || '').trim(), book;
  if (id) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error('Pick a file from the list.');
    var folder = importsFolder_(false); if (!folder) throw new Error('There is no PiRaiders Imports folder in your Drive yet.');
    var f = DriveApp.getFileById(id);
    if (!importsHolds_(f, folder) || importsTrashed_(f)) throw new Error('That file isn’t in your PiRaiders Imports folder any more.');
    var dk = importsKind_(f);
    if (dk !== 'sheet' && dk !== 'excel') throw new Error(f.getName() + ' isn’t a Google Sheet or an Excel file.');
    return withGoogleCopy_(f, function (cid) { var x = dataFileFrom_(SpreadsheetApp.openById(cid), String(f.getName())); x.id = String(f.getId()); return x; });  // 2.77.0 (R-90): an Excel data file through a temporary Google copy
  } else {
    // 2.78.0 (R-98, 2021): a link to an Excel file in Drive works too (through a temporary Google copy), not only a Google Sheet.
    var lid = Core.driveFileId(url), lf = null;
    if (!BACKUP_SHEET_RE.test(url) && lid && /^https:\/\/(docs|drive)\.google\.com\//.test(url)) { try { lf = DriveApp.getFileById(lid); } catch (e) { throw new Error('Could not open that link. Check it, and that your account can open the file.'); } }
    if (lf) {
      var lk = importsKind_(lf); if (lk !== 'sheet' && lk !== 'excel') throw new Error(lf.getName() + ' isn’t a Google Sheet or an Excel file.');
      if (String(lf.getId()) === String(dbSs_().getId())) throw new Error('That is this workbook. Pick the file you want to bring in.');
      return withGoogleCopy_(lf, function (cid) { var x = dataFileFrom_(SpreadsheetApp.openById(cid), String(lf.getName())); x.id = String(lf.getId()); return x; });
    }
    if (!BACKUP_SHEET_RE.test(url)) throw new Error('Paste the link to a Google Sheet or an Excel file in Drive, or pick a file from PiRaiders Imports.');
    try { book = SpreadsheetApp.openByUrl(url); } catch (e) { throw new Error('Could not open that sheet. Check the link, and that your account can open it.'); }
  }
  if (book.getId() === dbSs_().getId()) throw new Error('That is this workbook. Pick the file you want to bring in.');
  var x = dataFileFrom_(book, book.getName()); x.id = String(book.getId()); return x;
}
/** A data file's tables from an open workbook (a Google Sheet, or the temporary Google copy of an Excel file); own = the name you know it by. */
function dataFileFrom_(book, own) {
  var grids = {}, total = 0;
  book.getSheets().forEach(function (sh) {
    var r = sh.getLastRow(), c = sh.getLastColumn(); if (!r || !c) return;
    total += r; if (total > DATA_IMPORT_MAX_ROWS) throw new Error(own + ' has more than ' + DATA_IMPORT_MAX_ROWS + ' rows.');
    grids[sh.getName()] = sh.getRange(1, 1, r, c).getDisplayValues();
  });
  var cols = {}, types = {}; SCHEMA.tables.forEach(function (t) { cols[t.name] = t.columns.map(function (x) { return x.name; }); types[t.name] = {}; t.columns.forEach(function (x) { types[t.name][x.name] = x.type; }); });
  var file = Core.dataFileRows(grids, cols), tz = dbSs_().getSpreadsheetTimeZone();
  // Cells come back as text: read them the way the Sheet's own rows are read (booleans, numbers, dates).
  Object.keys(file.tables).forEach(function (t) { file.tables[t].forEach(function (row) { Object.keys(row).forEach(function (k) { var ty = types[t][k]; if (ty && ty !== 'text' && ty !== 'enum' && !((t === 'Contacts' || t === 'Sponsors') && ty === 'bool' && String(row[k]).trim() === '')) row[k] = dbIn_(ty, row[k], tz); }); }); });  // 2.40.0 bug-check: a blank Contacts tick stays blank (= not given)
  if (!Object.keys(file.tables).length) throw new Error(own + ' has no tabs named like the app’s tables (Students, Events, Shifts…). Is it a PiRaiders data file?');
  file.name = own;
  return file;
}
/** The check screen's plan: counts per school year and table, and what would be left out (with why). Nothing changes. */
function apiDataPlan(p) {
  ownerOnly_();
  var file = dataFileRead_(p), db = dbReadAll_();
  var plan = Core.dataImportPlan(db, file, { now: dbNow_() });
  return Object.assign({ name: file.name, kind: file.kind, dropped: file.dropped }, Core.dataPlanSummary(plan));
}
/** Import the ticked parts (p.parts = part ids). Read again and planned again inside the lock, so it matches the Sheet as it is now.
 * R-141: once it is written (and the lock let go), a file picked from PiRaiders Imports moves to PiRaiders Imports › Done. */
function apiDataImport(p) {
  ownerOnly_();
  var r = dataImport_(p || {});
  if (r.imported && p && p.id) { var mv = importsMoveDone_(Core.importDoneFile('Data', p.id)), t = Core.importDoneText(mv); if (t) r.message += ' ' + t; r.fileMoved = !!mv.moved; }
  return r;
}
function dataImport_(p) {
  p = p || {};
  var file = dataFileRead_(p), lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_(), user = Session.getActiveUser().getEmail() || 'you';
    var plan = Core.dataImportPlan(db, file, { now: now }), picks = {};
    (p.parts || []).forEach(function (id) { picks[String(id)] = true; });
    var res = Core.dataImportApply(db, plan, picks, { now: now, file: file.name });
    if (!res.touched.length) return Object.assign(viewFor_(db, p.year), { message: 'Nothing to import: everything ticked is already here.' });
    var rec = JSON.stringify(res.record);
    if (rec.length > 45000) throw new Error('This import is too big to undo in one step (' + rec.length + ' characters). Import fewer parts at a time.');
    dbSetting_(db, Core.LAST_IMPORT_KEY, rec);
    // 2.78.0 (R-98, 2018): the import leaves its record in the Imports tab, like every other import.
    var addedN = Object.keys(res.counts).reduce(function (t, k) { return t + res.counts[k]; }, 0), irow = Core.importRecordRow({ kind: 'Data', id: file.id || 'link', name: file.name, year: Core.settingsMap(db)['Active School Year'], at: now, added: addedN, updated: res.fills.length });
    db.Imports = (db.Imports || []).filter(function (r) { return String(r['Source ID']) !== irow['Source ID']; }).concat([irow]);
    dbBumpRevision_(db);
    dbWrite_(db, res.touched.concat(['Settings', 'Imports']));
    var batch = 'B' + now.replace(/\D/g, '') + 'D', n = 0, lines = [];
    var fillPart = {}; (plan.fill || []).forEach(function (x) { fillPart[x.table + '|' + x.key] = x.part; });  // 2.29.0 QA: each year's line counts its own blanks
    plan.parts.forEach(function (pt) {
      var c = res.counts[pt.id] || 0, f = res.fills.filter(function (x) { return fillPart[x[0] + '|' + x[1]] === pt.id; }).length;
      if (!c && !(picks[pt.id] && f)) return;
      lines.push({ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + Core.pad(++n, 3) + 'D', 'Batch ID': batch, Timestamp: now, User: user, 'School Year': pt.year, Action: 'Import', Table: pt.table, 'Record Key': '',
        Summary: 'Imported from ' + file.name + ': ' + [c ? Core.dataNoun(pt.table, c) + ' added' : '', f ? Core.plural(f, 'blank') + ' filled' : ''].filter(Boolean).join(', ') + (pt.year ? ' (' + pt.year + ')' : ''), Before: '', After: '' });
    });
    try { dbAppendLog_(lines); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    SpreadsheetApp.flush();
    var added = Object.keys(res.counts).reduce(function (t, k) { return t + res.counts[k]; }, 0);
    return Object.assign(viewFor_(db, p.year), { imported: res.counts, message: 'Imported ' + Core.plural(added, 'row') + (res.fills.length ? ' and filled ' + Core.plural(res.fills.length, 'blank') : '') + ' from ' + file.name + '. Undo import is in Settings › General › Backup and move.' });
  } finally { lock.releaseLock(); }
}
/** Undo import (897): the last import's rows come out; blanks it filled are blanked again if they still hold what it wrote. */
function apiDataUndo(p) {
  ownerOnly_();
  var r = dataUndo_(p || {}), back = r._back; delete r._back;
  if (back) { var mv = importsMoveBack_(back); if (mv.moved) r.message += ' The file is back in PiRaiders Imports.'; }  // R-141: Undo import brings the file back from Done
  return r;
}
function dataUndo_(p) {
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_(), rec = Core.lastDataImport(Core.settingsMap(db));
    if (!rec) throw new Error('There is no import to undo.');
    var u = Core.dataImportUndo(db, rec);
    dbSetting_(db, Core.LAST_IMPORT_KEY, '');
    var back = Core.importFileOf(Core.importRecordFind(db, 'Data', rec.file || '', rec.at || ''));  // R-141: the file it read, to bring back from Done
    var gone = Core.importRecordDrop(db, 'Data', rec.file || '', rec.at || '');  // bug-check (2034): its Imports record goes too
    dbBumpRevision_(db);
    dbWrite_(db, u.touched.concat(['Settings']).concat(gone ? ['Imports'] : []));
    var total = Object.keys(u.removed).reduce(function (t, k) { return t + u.removed[k]; }, 0);
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '001U', 'Batch ID': 'B' + now.replace(/\D/g, '') + 'U', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': '', Action: 'Undo import', Table: '', 'Record Key': '',
      Summary: 'Undid the import from ' + (rec.file || 'a data file') + ' (' + (rec.at || '').slice(0, 10) + '): ' + Core.plural(total, 'row') + ' removed.', Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    SpreadsheetApp.flush();
    return Object.assign(viewFor_(db, p.year), { message: 'Import undone: ' + Core.plural(total, 'row') + ' removed.', _back: back });
  } finally { lock.releaseLock(); }
}

/* ---------- Scan footage folders (893–895): counts only, never opens, moves or renames a file; never becomes the app's footage folder. */
var FOOTAGE_SCAN_MS = 240000;
function footageFolderId_(url) {
  url = String(url || '').trim();
  var m = /\/folders\/([A-Za-z0-9_-]{10,})/.exec(url) || /[?&]id=([A-Za-z0-9_-]{10,})/.exec(url);
  if (!m) throw new Error('Paste the link to a Drive folder (Share › Copy link).');
  return m[1];
}
/** 2.29.0 QA: CacheService takes 100 KB per value, so a scan's state is kept compact (paths joined by a line break, rows as arrays)
 * and split across keys. */
var FSCAN_CHUNK = 30000;  // characters: at most 3 bytes each, under Google's 100 KB per value
function fscanPut_(cache, key, obj) {
  var s = JSON.stringify(obj), n = Math.ceil(s.length / FSCAN_CHUNK) || 1, all = {};
  if (n > 40) throw new Error('That folder has too many folders to count in one go. Scan one of its folders at a time.');
  for (var i = 0; i < n; i++) all[key + '_' + i] = s.slice(i * FSCAN_CHUNK, (i + 1) * FSCAN_CHUNK);
  all[key] = String(n);
  cache.putAll(all, 21600);
}
function fscanGet_(cache, key) {
  var n = Number(cache.get(key) || 0), s = '';
  if (!n) return null;
  for (var i = 0; i < n; i++) { var part = cache.get(key + '_' + i); if (part === null || part === undefined) return null; s += part; }
  try { return JSON.parse(s); } catch (e) { return null; }
}
function fscanRows_(out) { return (out || []).map(function (r) { return { path: String(r[0]).split('\n'), files: r[1], bytes: r[2], first: r[3], last: r[4] }; }); }
function fscanDrop_(cache, key) { var n = Number(cache.get(key) || 0), ks = [key]; for (var i = 0; i < n; i++) ks.push(key + '_' + i); cache.removeAll(ks); }
/** Walks the folder (a few minutes at a time: p.more continues where it stopped). Returns what matched, before anything is saved. */
function apiFootageScan(p) {
  ownerOnly_();
  p = p || {};
  var id = footageFolderId_(p.url), cache = CacheService.getUserCache(), ck = 'PR_FSCAN_' + id, tz = dbSs_().getSpreadsheetTimeZone();
  var st = p.more ? fscanGet_(cache, ck) : null;  // queue: [id, path]; out: [path, files, bytes, first, last]; path = names joined by \n
  if (!st) {
    var root; try { root = DriveApp.getFolderById(id); } catch (e) { throw new Error('Could not open that folder. Check the link, and that your account can open it.'); }
    st = { root: root.getName(), queue: [[id, '']], out: [], skipped: 0 };
  }
  var t0 = Date.now(), cut = false;
  while (st.queue.length && Date.now() - t0 < FOOTAGE_SCAN_MS) {
    var q = st.queue.shift(), n = 0, bytes = 0, first = '', last = '', kids = [], files = null;
    try {
      var f = DriveApp.getFolderById(q[0]), part = st.part && st.part.id === q[0] ? st.part : null;
      st.part = null;
      if (part) {  // B-16: a huge folder carries on where the last round stopped (its counts so far and Drive's place in its file list)
        try { files = DriveApp.continueFileIterator(part.tok); n = part.n; bytes = part.bytes; first = part.first; last = part.last; } catch (e) { files = null; }
      }
      if (!files) files = f.getFiles();
      while (files.hasNext()) {
        if (Date.now() - t0 > FOOTAGE_SCAN_MS + 60000) {  // a huge folder: keep its place for the next round
          cut = true;
          try { st.part = { id: q[0], tok: files.getContinuationToken(), n: n, bytes: bytes, first: first, last: last }; } catch (e) { st.part = null; }
          break;
        }
        var x = files.next(); n++;
        try { bytes += x.getSize(); } catch (e) { /* a shortcut has no size */ }
        var d = Core.nowIn(tz, x.getDateCreated()).slice(0, 10); if (!first || d < first) first = d; if (!last || d > last) last = d;
      }
      if (!cut) { var subs = f.getFolders(); while (subs.hasNext()) { var s = subs.next(); if (!importsTrashed_(s)) kids.push([s.getId(), q[1] ? q[1] + '\n' + s.getName() : s.getName()]); } }
    } catch (e) { st.skipped++; st.part = null; continue; }  // one folder you can't open doesn't stop the scan
    if (cut) { st.queue.unshift(q); break; }
    st.queue = st.queue.concat(kids);
    if (q[1]) st.out.push([q[1], n, bytes, first, last]);
  }
  if (st.queue.length) { fscanPut_(cache, ck, st); return { more: true, root: st.root, folders: st.out.length, left: st.queue.length }; }
  fscanDrop_(cache, ck);
  fscanPut_(cache, 'PR_FSCAN_DONE_' + id, st.out);
  var plan = Core.footageScanPlan(dbRead_(['Events', 'Event Types', 'Signups']), fscanRows_(st.out), { now: dbNow_() });
  return { more: false, root: st.root, folders: st.out.length, skipped: st.skipped, matched: plan.matched, zeros: plan.zeros, years: plan.years, unmatched: plan.unmatched.slice(0, 40).map(Core.footageLabel), unmatchedMore: Math.max(0, plan.unmatched.length - 40) };
}
/** Save the scan's counts on the old games (Footage Count, Footage Checked At, a line in Notes). */
function apiFootageSave(p) {
  ownerOnly_();
  p = p || {};
  var id = footageFolderId_(p.url), out = fscanGet_(CacheService.getUserCache(), 'PR_FSCAN_DONE_' + id);
  if (!out) throw new Error('Scan the folder again first (a scan is kept for six hours).');
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_(), plan = Core.footageScanPlan(db, fscanRows_(out), { now: now }), by = {};
    plan.updates.forEach(function (u) { by[u.key] = u; });
    (db.Events || []).forEach(function (e) { var u = by[e['Event Key']]; if (!u) return; e['Footage Count'] = u.count; e['Footage Checked At'] = now; e.Notes = Core.footageNote(e.Notes, u.note); e['Updated At'] = now; });
    dbBumpRevision_(db);
    dbWrite_(db, ['Events', 'Settings']);
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '001F', 'Batch ID': 'B' + now.replace(/\D/g, '') + 'F', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': '', Action: 'Footage scan', Table: 'Events', 'Record Key': '',
      Summary: 'Old footage counts: ' + Core.plural(plan.matched, 'game') + ' with footage, ' + Core.plural(plan.zeros, 'game') + ' with none found.', Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    SpreadsheetApp.flush();
    return Object.assign(viewFor_(db, p.year), { message: 'Footage counts saved: ' + Core.plural(plan.matched, 'game') + ' with footage, ' + Core.plural(plan.zeros, 'game') + ' with none found.' });
  } finally { lock.releaseLock(); }
}
/** "Did the score predict the hire?" (888–890) for Hiring › Overview: computed here, because it needs other school years. */
function apiHirePredict() {
  ownerOnly_();
  return Core.hirePredict(dbReadAll_(), { now: dbNow_().slice(0, 16) });
}

/* ---------- 2.30.0 (R-36): Setup › Students › Merge or delete… One student, every school year. The record (which holds the removed
 * rows whole, private columns included) is saved as a .json file in PiRaiders Backups, never in the Sheet: Settings › Last Student Change
 * keeps only names, the date and the file's id. */
function studentChangeCheck_(p) {
  p = p || {};
  var from = String(p.from || ''), to = p.del ? '' : String(p.to || '');
  if (!p.del && !to) throw new Error('Pick the student to merge into, or Delete permanently.');
  return { from: from, to: to };
}
/** What Merge into… or Delete permanently would do, in words and counts (nothing is changed). */
function apiStudentPlan(p) {
  ownerOnly_();
  var x = studentChangeCheck_(p), db = dbReadAll_();
  var res = Core.studentChange(db, x.from, x.to, { now: dbNow_() });
  if (res.error) throw new Error(res.error);
  return { kind: res.record.kind, from: res.record.from.name, to: res.record.to ? res.record.to.name : '', counts: res.counts, text: Core.studentChangeText(res) };
}
/** Merge into… / Delete permanently: a backup of everything it changes first (PiRaiders Backups), then the change, one Change Log line. */
function apiStudentChange(p) {
  ownerOnly_();
  p = p || {};
  var x = studentChangeCheck_(p), folder = backupsFolder_(true), lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_(), res = Core.studentChange(db, x.from, x.to, { now: now });
    if (res.error) throw new Error(res.error);
    var r = res.record, S = Core.settingsMap(db);
    var name = Core.programFileName(S) + ' ' + (r.kind === 'merge' ? 'merge' : 'delete') + ' ' + now.slice(0, 10) + ' ' + now.slice(11, 16).replace(':', '') + '.json';
    var file = folder.createFile(name, JSON.stringify({ kind: 'PiRaiders student change', record: r }), 'application/json');
    dbSetting_(db, Core.LAST_STUDENT_KEY, JSON.stringify({ at: now.slice(0, 16), kind: r.kind, from: r.from.name, to: r.to ? r.to.name : '', file: file.getId() }));
    dbBumpRevision_(db);
    dbWrite_(db, res.touched.concat(['Settings']));
    var text = Core.studentChangeText(res);
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '001S', 'Batch ID': 'B' + now.replace(/\D/g, '') + 'S', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': '', Action: r.kind === 'merge' ? 'Merge student' : 'Delete student', Table: 'Students', 'Record Key': r.from.key,
      Summary: (r.kind === 'merge' ? 'Merged ' + r.from.name + ' into ' + r.to.name + '. ' : 'Deleted ' + r.from.name + '. ') + text, Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    SpreadsheetApp.flush();
    return Object.assign(viewFor_(db, p.year), { message: (r.kind === 'merge' ? 'Merged ' + r.from.name + ' into ' + r.to.name + '.' : 'Deleted ' + r.from.name + '.') + ' Undo is in People › Roster.',
      warning: backupsShared_(folder) ? 'Your PiRaiders Backups folder is shared with other people, so they can open the backup of this change.' : '' });
  } finally { lock.releaseLock(); }
}
/** Undo the last Merge into… / Delete permanently, from its backup file. */
function apiStudentUndo(p) {
  ownerOnly_();
  p = p || {};
  var last = Core.lastStudentChange(Core.settingsMap(dbRead_(['Settings'])));
  if (!last || !last.file) throw new Error('There is no merge or delete to undo.');
  var rec;
  try { rec = JSON.parse(DriveApp.getFileById(last.file).getBlob().getDataAsString()).record; } catch (e) { throw new Error('The backup of that change can\'t be opened (was it deleted from PiRaiders Backups?).'); }
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), now = dbNow_();
    // 2.61.1 (bug-check): a row with the same Student Key (a copied row) would make Undo skip the student and still say "is back"
    if ((db.Students || []).some(function (r) { return String(r['Student Key']) === String(rec.from.key); })) throw new Error('Nothing was put back: the Students tab already has a row with key ' + rec.from.key + ' (a copied row?). Remove or re-key that row, then Undo again.');
    var u = Core.studentChangeUndo(db, rec);
    dbSetting_(db, Core.LAST_STUDENT_KEY, '');
    dbBumpRevision_(db);
    dbWrite_(db, u.touched.concat(['Settings']));
    try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '001T', 'Batch ID': 'B' + now.replace(/\D/g, '') + 'T', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': '', Action: 'Undo', Table: 'Students', 'Record Key': rec.from.key,
      Summary: 'Undid ' + (rec.kind === 'merge' ? 'the merge of ' + rec.from.name + ' into ' + rec.to.name : 'the delete of ' + rec.from.name) + '.', Before: '', After: '' }]); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    SpreadsheetApp.flush();
    return Object.assign(viewFor_(db, p.year), { message: rec.kind === 'merge' ? rec.from.name + ' is back, with their rows.' : rec.from.name + ' is back.' });
  } finally { lock.releaseLock(); }
}
