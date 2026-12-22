/**
 * PiRaiders Scheduler 2.79.0 (R-103: PDFs and pictures in the list, importsReadKind_; apiImportUpload, Upload… into PiRaiders Imports) 2.78.0 (R-98: importsOpen_, one reader for every file import: a file in PiRaiders Imports or a link, and which tab) 2.51.0 (R-71: apiInventoryRead, a gear list for Inventory › Items › Add items from a file…) 2.50.0 (R-70: the district calendar, apiDistrictCalendar and the weekly districtAutoCheck_) 2.46.0 (R-56: apiSponsorsRead, a sponsors file from PiRaiders Imports; importsGrid_ reads a contacts or sponsors file) 2.40.0 (R-52: apiContactsRead, a contacts file from PiRaiders Imports) 2.31.0 (PiRaiders Imports is made inside the PiRaiders folder) (2.25.1: owner check on the import calls) — the schedule import (R-05 option B) and calendar links (the groundwork for R-20).
 *
 * Import a file…: lists the files in your Drive folder "PiRaiders Imports" (made next to PiRaiders Updates) and reads one
 * into rows for the same check screen as Paste a schedule…. The file is a CSV from the PiRaiders schedule import skill
 * (or a Google Sheet, if Drive turned the CSV into one).
 * Calendar links: each team's calendar feed (.ics) from Independent › Setup, read into the same rows. The hourly
 * answer sync also reads them once a week (or day) by itself and puts "Review schedule changes" on Home's To-do list.
 * Only schedules come in here; nothing about students goes out.
 */

var IMPORTS_FOLDER = 'PiRaiders Imports';
var IMPORT_MAX_BYTES = 2 * 1024 * 1024, IMPORT_MAX_ROWS = 3000, IMPORT_LIST_MAX = 60;

function importsMe_() { return String((Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail() || '')).toLowerCase().trim(); }
function importsOwned_(item, me) {
  if (!me) return true;
  try { return String(item.getOwner().getEmail()).toLowerCase().trim() === me; } catch (e) { return false; }
}
function importsTrashed_(item) { try { return typeof item.isTrashed === 'function' && item.isTrashed(); } catch (e) { return false; } }
/** Your PiRaiders Imports folder (one you own; decision 383). create: make it when missing, next to PiRaiders Updates. */
function importsFolder_(create) {
  var me = importsMe_(), it = DriveApp.getFoldersByName(IMPORTS_FOLDER);
  while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f) && importsOwned_(f, me)) return f; }
  if (!create) return null;
  var inMain = driveNewFolder_(IMPORTS_FOLDER); if (inMain) return inMain;  // 2.31.0: inside the PiRaiders folder once it exists
  var parent = null, up = DriveApp.getFoldersByName('PiRaiders Updates');
  while (!parent && up.hasNext()) {
    var u = up.next(); if (importsTrashed_(u) || !importsOwned_(u, me)) continue;
    try { var ps = u.getParents(); if (ps && ps.hasNext()) parent = ps.next(); } catch (e) { parent = null; }
  }
  return parent && typeof parent.createFolder === 'function' ? parent.createFolder(IMPORTS_FOLDER) : DriveApp.createFolder(IMPORTS_FOLDER);
}
/** R-141: the Done folder inside PiRaiders Imports, where a file goes once its import is saved. create: make it when missing. */
function importsDone_(imp, create) {
  if (!imp) return null;
  if (typeof imp.getFoldersByName === 'function') { var it = imp.getFoldersByName(Core.IMPORT_DONE_FOLDER); while (it.hasNext()) { var d = it.next(); if (!importsTrashed_(d)) return d; } }
  return create ? imp.createFolder(Core.IMPORT_DONE_FOLDER) : null;
}
/** Is the file directly in this folder? */
function importsIn_(f, folder) {
  if (!f || !folder) return false;
  var ps = f.getParents(), id = folder.getId();
  while (ps.hasNext()) { if (ps.next().getId() === id) return true; }
  return false;
}
/** R-141: a file the readers accept: in PiRaiders Imports, or in its Done folder (Open again on a file already imported). */
function importsHolds_(f, imp) { return importsIn_(f, imp) || importsIn_(f, importsDone_(imp, false)); }
/** R-141 (his Nov 11 note): once an import is saved, its file moves from PiRaiders Imports to PiRaiders Imports › Done. Only a file directly
 * in PiRaiders Imports moves (a linked file elsewhere, or one already in Done, is left alone: { moved: false }). A failed move never undoes
 * the import: { moved: false, error } and the message says the file stayed. Drive work only: no lock, no Sheet write. */
function importsMoveDone_(id) {
  id = String(id || '');
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { moved: false };
  try {
    var imp = importsFolder_(false); if (!imp) return { moved: false };
    var f = DriveApp.getFileById(id);
    if (importsTrashed_(f) || !importsIn_(f, imp)) return { moved: false };
    f.moveTo(importsDone_(imp, true));
    return { moved: true };
  } catch (e) { console.warn('Could not move the imported file to Done: ' + e.message); return { moved: false, error: String(e.message || e) }; }
}
/** R-141: Undo puts the file back: from PiRaiders Imports › Done to PiRaiders Imports (only a file that is in Done). */
function importsMoveBack_(id) {
  id = String(id || '');
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { moved: false };
  try {
    var imp = importsFolder_(false), done = importsDone_(imp, false); if (!done) return { moved: false };
    var f = DriveApp.getFileById(id);
    if (importsTrashed_(f) || !importsIn_(f, done)) return { moved: false };
    f.moveTo(imp);
    return { moved: true };
  } catch (e) { console.warn('Could not move the file back to PiRaiders Imports: ' + e.message); return { moved: false, error: String(e.message || e) }; }
}
/** The page calls these right after an import's save (IMPW.saved) and after its Undo. p = { id, kind } (Core.importDoneFile decides). */
function apiImportDone(p) { ownerOnly_(); p = p || {}; var id = Core.importDoneFile(p.kind, p.id); return id ? importsMoveDone_(id) : { moved: false }; }
function apiImportBack(p) { ownerOnly_(); p = p || {}; var id = Core.importDoneFile(p.kind, p.id); return id ? importsMoveBack_(id) : { moved: false }; }
/** 'csv', 'sheet', 'excel' (2.77.0, R-90: read through a temporary Google copy) or '' (not a schedule file). */
function importsKind_(f) {
  var mt = String(f.getMimeType ? f.getMimeType() : ''), name = String(f.getName());
  if (mt === 'application/vnd.google-apps.spreadsheet') return 'sheet';
  if (Core.officeKind(mt, name) === 'sheet') return 'excel';
  if (/\.(csv|tsv|txt)$/i.test(name) || mt === 'text/csv' || mt === 'text/tab-separated-values' || mt === 'text/plain') return 'csv';
  return '';
}
/** 2.79.0 (R-103, 2038): 'pdf' or 'image' for a file Claude reads (Import events… lists them tagged Read by Claude), else ''. */
function importsReadKind_(f) {
  var mt = String(f.getMimeType ? f.getMimeType() : ''), name = String(f.getName());
  if (mt === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf';
  if (/^image\//.test(mt) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(name)) return 'image';
  return '';
}
var IMPORT_UPLOAD_MAX = 15 * 1024 * 1024;
/** Upload… in the import window (2038): a file from this computer or a phone's camera is saved in PiRaiders Imports, so it shows in the list next
 * time. p = { name, mime, data (base64) }. Only what an import reads: a PDF, a picture, a CSV, an Excel file. Returns the file as the list shows it. */
function apiImportUpload(p) {
  ownerOnly_(); p = p || {};
  var name = String(p.name || '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/^[=+\-@\s.]+/, '').trim().slice(0, 120), mime = String(p.mime || '');
  if (!name) name = /^image\//.test(mime) ? 'Photo ' + dbNow_().slice(0, 16).replace('T', ' ').replace(':', '.') + '.jpg' : 'Upload';
  var bytes = Utilities.base64Decode(String(p.data || ''));
  if (!bytes.length) throw new Error('That file is empty.');
  if (bytes.length > IMPORT_UPLOAD_MAX) throw new Error(name + ' is over 15 MB. A schedule or a photo is usually much smaller: is it the right file?');
  var ok = mime === 'application/pdf' || /^image\//.test(mime) || /\.(pdf|jpe?g|png|heic|heif|webp|gif|csv|tsv|txt|xlsx|xls)$/i.test(name) || mime === 'text/csv' || Core.officeKind(mime, name) === 'sheet';
  if (!ok) throw new Error(name + ' isn’t a file an import reads (a PDF, a picture, a CSV or an Excel file).');
  var folder = importsFolder_(true), f = folder.createFile(Utilities.newBlob(bytes, mime || 'application/octet-stream', name));
  var kind = importsKind_(f) || importsReadKind_(f);
  return { id: String(f.getId()), name: String(f.getName()), kind: kind, updated: importsWall_(f.getLastUpdated()), size: f.getSize ? f.getSize() : 0, imported: null };
}
function importsWall_(d) { try { return d ? Core.nowIn(dbSs_().getSpreadsheetTimeZone(), d) : ''; } catch (e) { return ''; } }

/** Events › Grid › Import a file…: the schedule files in PiRaiders Imports, newest first, each with when you imported it. */
function apiImportFiles(p) {
  var withAi = !!(p && p.claude);  // bug-check (2057): only Import events… asks for PDFs and pictures, so they never push another import's files past the 60
  ownerOnly_();  // 2.25.1 bug-check (the starter's api() reaches these directly)
  ensureTabs_();
  var folder = importsFolder_(true), done = {}, out = [];
  (dbRead_(['Imports']).Imports || []).forEach(function (r) { done[String(r['Source ID'])] = r; });
  var list = function (from, into, isDone) {
    var it = from.getFiles();
    while (it.hasNext() && into.length < IMPORT_MAX_ROWS) {
      var f = it.next(); if (importsTrashed_(f)) continue;
      var kind = importsKind_(f) || (withAi ? importsReadKind_(f) : ''); if (!kind) continue;  // 2.79.0 (R-103): PDFs and pictures too, for Import events… only
      var id = f.getId(), d = done[id], row = { id: id, name: f.getName(), kind: kind, updated: importsWall_(f.getLastUpdated()), size: kind === 'csv' && f.getSize ? f.getSize() : 0,
        imported: d ? { at: String(d['Imported At'] || '').slice(0, 16), added: Number(d.Added) || 0, updated: Number(d.Updated) || 0 } : null };
      if (isDone) row.done = true;  // R-141: already imported, in PiRaiders Imports › Done (the window folds them)
      into.push(row);
    }
    into.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)) || a.name.localeCompare(b.name); });
  };
  list(folder, out, false);
  var doneFolder = importsDone_(folder, false), fin = [];
  if (doneFolder) list(doneFolder, fin, true);
  var doneMore = Math.max(0, fin.length - IMPORT_LIST_MAX);  // backlog B-24: each kept Done file says how many older ones aren't listed (a filter keeps them)
  if (doneMore) fin.slice(0, IMPORT_LIST_MAX).forEach(function (f) { f.doneMore = doneMore; });
  return { folder: { name: folder.getName(), url: folder.getUrl() }, files: out.slice(0, IMPORT_LIST_MAX).concat(fin.slice(0, IMPORT_LIST_MAX)), more: Math.max(0, out.length - IMPORT_LIST_MAX),
    doneFolder: doneFolder ? { name: Core.IMPORT_DONE_WHERE, url: doneFolder.getUrl() } : null };
}
/** One file from PiRaiders Imports as { id, name, rows }. Phone, email and ID columns (and any cell holding an email or phone
 * number) are taken out here, so they never reach the page; dropped says how many cells. */
/** 2.78.0 (R-98, your Keep on 2017 and 2019): the one reader behind every file import. p = { id } (a file in PiRaiders Imports, as before)
 * or { url } (a Google Sheet, an Excel file or a CSV anywhere in Drive your account can open), and { tab } once you picked one.
 * A workbook with more than one tab that has something in it comes back as { needTab: true, tabs: [{ name, rows }] } and nothing is read.
 * Returns { id, name, kind, link, tab, tabs, grid } (grid = the tab's display text, or the CSV's rows). This workbook is never read. */
function importsOpen_(p, what) {
  if (typeof p === 'string') p = { id: p };
  p = p || {};
  var id = String(p.id || ''), url = String(p.url || '').trim(), f;
  if (id) {
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error('Pick a file from the list.');
    var folder = importsFolder_(false); if (!folder) throw new Error('There is no PiRaiders Imports folder in your Drive yet.');
    f = DriveApp.getFileById(id);
    if (!importsHolds_(f, folder) || importsTrashed_(f)) throw new Error('That file isn’t in your PiRaiders Imports folder any more.');
  } else if (url && /\/spreadsheets\/(?:u\/\d+\/)?d\//.test(url)) {
    // A Google Sheet's link is opened as a spreadsheet (as since 2.25.0): no Drive look-up, no copy.
    var book; try { book = SpreadsheetApp.openByUrl(url); } catch (e) { throw new Error('Could not open that sheet. Check the link, and that your account can open it.'); }
    if (String(book.getId()) === String(dbSs_().getId())) throw new Error('That is this workbook. Pick the file you want to bring in.');
    return importsBook_(book, { id: String(book.getId()), name: String(book.getName()), kind: 'sheet', link: true }, String(p.tab || ''));
  } else if (url) {
    var fid = Core.driveFileId(url);
    if (!fid || !/^https:\/\/(docs|drive)\.google\.com\//.test(url)) throw new Error('That isn’t a Google Drive link. In Drive, use Share › Copy link, then paste it here.');
    try { f = DriveApp.getFileById(fid); } catch (e) { throw new Error('Could not open that link. Check it, and that your account can open the file.'); }
    if (importsTrashed_(f)) throw new Error('That file is in the trash.');
  } else throw new Error('Pick a file from the list, or paste a link.');
  if (String(f.getId()) === String(dbSs_().getId())) throw new Error('That is this workbook. Pick the file you want to bring in.');
  var kind = importsKind_(f), name = String(f.getName()), tab = String(p.tab || ''), out = { id: String(f.getId()), name: name, kind: kind, link: !id };
  if (kind === 'sheet' || kind === 'excel') {
    return withGoogleCopy_(f, function (cid) { return importsBook_(SpreadsheetApp.openById(cid), out, tab); });  // 2.77.0 (R-90): an Excel file through a temporary Google copy
  }
  if (p.claude && importsReadKind_(f)) { out.claude = importsReadKind_(f); return out; }  // 2.79.0 (R-103): Import events… hands a PDF or a picture to Claude
  if (kind !== 'csv') throw new Error(name + ' isn’t a CSV file, a Google Sheet or an Excel file.');
  if (f.getSize && f.getSize() > IMPORT_MAX_BYTES) throw new Error(name + ' is larger than 2 MB. ' + (what || 'A file like this') + ' is usually a few KB: is it the right file?');
  var text = f.getBlob().getDataAsString('UTF-8').replace(/^\uFEFF/, ''), first = text.split(/\r?\n/)[0] || '';
  // Bug-check (2.25.0, now for every import): a CSV saved with semicolons (some districts' exports) is split on them.
  out.grid = first.indexOf(';') >= 0 && first.indexOf(',') < 0 && first.indexOf('\t') < 0 ? text.split(/\r?\n/).filter(Boolean).map(function (l) { return l.split(';').map(function (c) { return c.replace(/^"|"$/g, '').trim(); }); }) : Core.parsePasted(text);
  if (out.grid.length > IMPORT_MAX_ROWS) throw new Error(name + ' has more than ' + IMPORT_MAX_ROWS + ' rows. Split it into smaller files.');
  out.tabs = [];
  return out;
}
/** One workbook's tab as out.grid: the only tab with something in it, or the one picked (tab); more than one and none picked = needTab. */
function importsBook_(book, out, tab) {
  var name = out.name, shs = book.getSheets().filter(function (sh) { return sh.getLastRow() && sh.getLastColumn(); });
  out.tabs = shs.map(function (sh) { return { name: String(sh.getName()), rows: sh.getLastRow() }; });
  if (!shs.length) { out.grid = []; return out; }
  var sh = tab ? shs.filter(function (x) { return String(x.getName()) === tab; })[0] : shs.length === 1 ? shs[0] : null;
  if (tab && !sh) throw new Error(name + ' has no tab named ' + tab + ' any more.');
  if (!sh) { out.needTab = true; return out; }
  if (sh.getLastRow() > IMPORT_MAX_ROWS) throw new Error(name + ' has more than ' + IMPORT_MAX_ROWS + ' rows. Split it into smaller files.');
  out.tab = String(sh.getName()); out.grid = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues();
  return out;
}
/** What a read hands the page when it must ask for a tab first (2019): the file's name and its tabs, never a cell. */
function importsAskTab_(g) { return { needTab: true, id: g.id, name: g.name, kind: g.kind, link: g.link, tabs: g.tabs }; }
/** One schedule file (Import events…) as { id, name, rows, dropped }. Phone, email and ID columns (and any cell holding an email or phone
 * number) are taken out here, so they never reach the page; dropped says how many cells. p: as importsOpen_ (an id string still works). */
function apiImportRead(p) {
  ownerOnly_();
  var g = importsOpen_(Object.assign({}, typeof p === 'string' ? { id: p } : p, { claude: true }), 'A schedule file'); if (g.needTab) return importsAskTab_(g);
  if (g.claude) return { claude: g.claude, id: g.id, name: g.name, link: g.link };  // 2.79.0 (R-103): the page asks Claude to read it (apiAiSchedule)
  var rows = (g.grid || []).map(function (r) { return r.map(function (c) { return String(c).trim(); }); }).filter(function (r) { return r.some(Boolean); });
  var cs = Core.scrubImportRows(rows);
  return { id: g.id, name: g.name, tab: g.tab || '', link: g.link, rows: cs.rows, dropped: cs.dropped };
}

/** 2.40.0 (R-52, decision 1187): a contacts file from PiRaiders Imports (the PiRaiders contacts skill's CSV, or a Google Sheet) as
 * { id, name, rows, dropped }. Only the contact columns are read; a row with a student's school email is dropped (Core.contactFileRows).
 * Staff emails and phones do reach the page here: Setup › Contacts shows them (decision 1175). */
function apiContactsRead(p) {
  ownerOnly_();
  var g = importsGrid_(p, 'A contacts file'); if (g.needTab) return importsAskTab_(g);
  var name = g.name, grid = g.grid;
  var db = dbRead_(['Settings', 'Students', 'Applicants']);  // bug-check: a student (or applicant) the Sheet knows never becomes a contact
  var r = Core.contactFileRows(grid, Core.settingsMap(db), Core.contactKnownPeople(db));
  if (r.error) throw new Error(name + ': ' + r.error);
  return { id: g.id, name: name, tab: g.tab || '', link: g.link, rows: r.rows, dropped: r.dropped };
}
/** 2.61.0 (R-60, decisions 1708, 1727–): Update contacts from a file… › From Rank One: the district athletics site, read by code (no AI, $0).
 * The Contacts page gives each school's id, each school's sport list its sports, one staff list per sport (the request is marked as from
 * the page, or the site leaves emails out). Only your sports (Event types) at your schools (Lists › Schools) come back, as the usual rows. */
function apiContactsRankOne() {
  ownerOnly_();
  var db = dbRead_(['Settings', 'Students', 'Applicants', 'Event Types', 'Campuses', 'Lists']), S = Core.settingsMap(db), base = Core.rankOneSite(S);
  if (!base) throw new Error('Type your Rank One site first (https://….rankone.com), save, then press From Rank One.');
  var get = function (url, opt) {
    var r; try { r = UrlFetchApp.fetch(url, Object.assign({ muteHttpExceptions: true, followRedirects: true }, opt || {})); }
    catch (e) { throw new Error('Could not reach Rank One (' + String(e && e.message || e) + '). Try again in a minute.'); }
    if (r.getResponseCode() !== 200) throw new Error('Rank One answered ' + r.getResponseCode() + ' for ' + url.replace(base, '') + '. The site may have changed; tell Claude.');
    return r.getContentText();
  };
  var t0 = Date.now(), reads = 1, schools = Core.rankOneSchools(get(base + '/Website/Main/Contacts'));
  if (!schools.length) throw new Error('The Rank One Contacts page lists no schools. The site may have changed; tell Claude.');
  var mine = (db.Lists || []).map(function (r) { return String(r.Schools || '').trim(); }).filter(Boolean);
  var types = {}; (db['Event Types'] || []).forEach(function (t) { var n = String(t['Event Type'] || '').trim(); if (n) types[n.toLowerCase()] = { name: n }; });
  var read = [], missing = [];
  mine.forEach(function (school) {
    var s = schools.filter(function (x) { return Core.rankOneSchool(x.name, db.Campuses || [], mine) === school; })[0];
    if (!s) { missing.push(school); return; }
    var sports = Core.rankOneSports(get(base + '/Website/Sports/SportList/' + s.id), s.id); reads++;
    read.push({ school: school, sports: sports.filter(function (sp) { return Core.rankOneTypes(sp.name, sp.gender, types).length; }).map(function (sp) {
      reads++;
      return { name: sp.name, gender: sp.gender, staff: Core.rankOneStaff(get(base + '/Website/Main/GetContactsGrid', { method: 'post', headers: { 'X-Requested-With': 'XMLHttpRequest' },
        payload: { schoolGuid: s.id, sportId: String(sp.id), contactStatus: '1', searchString: '' } })) };
    }).concat(sports.filter(function (sp) { return !Core.rankOneTypes(sp.name, sp.gender, types).length; }).map(function (sp) { return { name: sp.name, gender: sp.gender, staff: [] }; })) });
  });
  var g = Core.rankOneGrid(read, types, base);
  var r = Core.contactFileRows(g.grid, S, Core.contactKnownPeople(db));
  if (r.error) throw new Error(r.error);
  return { id: 'rankone', name: 'Rank One (' + base.replace(/^https:\/\//, '') + ')', rows: r.rows, dropped: r.dropped, gaps: g.gaps.concat(missing.map(function (m) { return m + ': not on the Rank One Contacts page.'; })),
    notYours: g.notYours, reads: reads, seconds: Math.round((Date.now() - t0) / 100) / 10 };
}
/** 2.46.0 (R-56, decision 1345): Add sponsors from a file… reads a CSV or Google Sheet in PiRaiders Imports (Name, Kind, School, Contact, Email,
 * Work Phone, Notes) through Core.sponsorFileRows: a student-looking column refuses the file; a row with a student's school email is dropped. */
function apiSponsorsRead(p) {
  ownerOnly_();
  var g = importsGrid_(p, 'A sponsors file'); if (g.needTab) return importsAskTab_(g);
  var db = dbRead_(['Settings', 'Students', 'Applicants']);
  var r = Core.sponsorFileRows(g.grid, Core.settingsMap(db), Core.contactKnownPeople(db));
  if (r.error) throw new Error(g.name + ': ' + r.error);
  return { id: g.id, name: g.name, tab: g.tab || '', link: g.link, rows: r.rows, dropped: r.dropped };
}
/** 2.51.0 (R-71, 1480): Inventory › Items › Add items from a file…: a gear list (Name column) as rows; the page builds the check screen (Core.invFilePlan). */
function apiInventoryRead(p) {
  ownerOnly_();
  var g = importsGrid_(p, 'A gear list'); if (g.needTab) return importsAskTab_(g);
  var db = dbRead_(['Students', 'Applicants']);
  var r = Core.invFileRows(g.grid, Core.contactKnownPeople(db));  // bug-check: a student's name is never an item
  if (r.error) throw new Error(g.name + ': ' + r.error);
  return { id: g.id, name: g.name, tab: g.tab || '', link: g.link, rows: r.rows, dropped: r.dropped || 0 };
}
/** One file for contacts, sponsors or Inventory, as importsOpen_ reads it (since 2.78.0 a link or a picked tab too). what = how its errors name it. */
function importsGrid_(p, what) { return importsOpen_(p, what); }

/* ================================================================ calendar links (decision 395) */
/** Read the teams' calendar feeds into import rows. keys: only these links (blank = every link with a calendar feed). */
function calendarRead_(db, keys) {
  var S = Core.settingsMap(db), year = S['Active School Year'], yr = Core.yearBounds((db['School Years'] || []).filter(function (y) { return y['School Year'] === year; })[0] || {}, year);  // blank = Aug 1 – Jul 31 (decision 662)
  var tz = String(S['Time Zone'] || '') || dbSs_().getSpreadsheetTimeZone();
  var links = Core.scheduleLinks(db).filter(function (l) { return l.feed && (!keys || !keys.length || keys.indexOf(l.key) >= 0); });
  var rows = [Core.icsGames('', {})[0]], results = [];
  links.forEach(function (l) {
    var label = l.type ? [l.school, l.type].filter(Boolean).join(' ') : (l.school ? l.school + ' · ' : '') + 'All sports';
    if (!/^https?:\/\/[^\s]+$/i.test(l.feed)) { results.push({ key: l.key, label: label, ok: false, message: 'The calendar link isn’t a web address (https://…).' }); return; }
    try {
      var resp = UrlFetchApp.fetch(l.feed, { muteHttpExceptions: true, followRedirects: true }), code = resp.getResponseCode();
      if (code !== 200) { results.push({ key: l.key, label: label, ok: false, message: 'The calendar site answered ' + code + (code === 404 ? ' (not found: the link may have changed).' : '.') }); return; }
      var text = String(resp.getContentText() || '');
      if (!/BEGIN:VCALENDAR/i.test(text)) { results.push({ key: l.key, label: label, ok: false, message: 'That link opens a web page, not a calendar feed. Use the link from the site’s Subscribe or iCal button (it ends in .ics or has feed in it).' }); return; }
      var g = Core.icsGames(text, { type: l.type, home: l.school, tz: tz, from: yr['First Day'] || '', to: yr['Last Day'] || '' });
      g.slice(1).forEach(function (r) { rows.push(r); });
      // 2.13.1 (decision 430): a link that reads but has nothing in this school year may be last year's
      var any = Core.icsGames(text, { type: l.type, home: l.school, tz: tz }).length - 1;
      results.push({ key: l.key, label: label, ok: true, games: g.length - 1, note: g.length > 1 ? '' : any ? 'It has ' + any + ' games, none in ' + year + ': if the season has started, the calendar may have a new link for this year.' : 'The calendar is empty for now.' });
    } catch (e) { results.push({ key: l.key, label: label, ok: false, message: 'Could not read it: ' + (e.message || e) }); }
  });
  return { rows: Core.scrubImportRows(rows).rows, results: results, links: links.length };
}
/** Independent › Setup › Calendar links › Check calendar links now (and Import a file…): the rows for the check screen. */
function apiCalendarRead(p) {
  ensureTabs_();
  var r = calendarRead_(dbReadAll_(), p && p.keys);
  if (!r.links) throw new Error('No calendar links yet. Add them in Settings › Independent.');
  return r;
}
/** The hourly sync's weekly look (decision 395): counts what is new or changed and leaves it for Home's To-do list. Never changes an event. */
function calendarAutoCheck_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), now = dbNow_();
  if (!Core.calendarCheckDue(S, now)) return null;
  var db = dbReadAll_();
  if (!Core.scheduleLinks(db).some(function (l) { return l.feed; })) return null;
  var r = calendarRead_(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year, now: now.slice(0, 16) });
  var g = Core.guessPasteColumns(r.rows, M.season), items = r.rows.length > 1 ? Core.pasteEvents(M, r.rows, g.map, {}, g.header) : [];
  // 2.16.0 (decision 500): the crew events' counts and the independent games' apart, for each workspace's To-do item.
  var c = Core.importCounts(items, 'crew'), ci = Core.importCounts(items, 'ind'), failed = r.results.filter(function (x) { return !x.ok; }).length;
  var stale = r.results.filter(function (x) { return x.ok && !x.games && x.note; }).length;  // 2.13.1: a link with nothing this school year
  var value = now.slice(0, 16) + '|' + c.add + '|' + c.change + '|' + c.cancel + '|' + (r.results.length - failed) + '|' + failed + '|' + stale + '|' + ci.add + '|' + ci.change + '|' + ci.cancel;
  var lock = dbLock_();
  try {
    var d = dbRead_(['Settings']);
    if (!Core.calendarCheckDue(Core.settingsMap(d), dbNow_())) return null;  // the other hourly run did it while this one was reading
    dbSetting_(d, 'Calendar Check', value);
    dbBumpRevision_(d);
    dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  return { counts: c, ind: ci, failed: failed };
}

/* ================================================================ district calendar (2.50.0, R-70) */
/** Read the district's calendar feed (District Dates) into holidays, notes and the last day of school, for this school year.
 * Returns { ok, dd, at } or { ok: false, message }. The calendar is public; nothing about a student is in it. */
function districtRead_(db, url) {
  var S = Core.settingsMap(db), year = S['Active School Year'], yr = Core.yearBounds((db['School Years'] || []).filter(function (y) { return y['School Year'] === year; })[0] || {}, year);
  var tz = String(S['Time Zone'] || '') || dbSs_().getSpreadsheetTimeZone(), at = dbNow_().slice(0, 16);
  url = String(url || '').trim().replace(/^webcal:\/\//i, 'https://');
  if (!/^https:\/\/[^\s]+$/i.test(url)) return { ok: false, at: at, message: 'The district calendar link isn’t a web address (https://…).' };
  try {
    var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }), code = resp.getResponseCode();
    if (code !== 200) return { ok: false, at: at, message: 'The district’s calendar site answered ' + code + (code === 404 ? ' (not found: the link may have changed).' : '.') };
    var text = String(resp.getContentText() || '');
    if (!/BEGIN:VCALENDAR/i.test(text)) return { ok: false, at: at, message: 'That link opens a web page, not a calendar feed. Use the link from the calendar’s Subscribe or iCal button (it ends in .ics).' };
    return { ok: true, at: at, dd: Core.districtDates(text, { from: yr['First Day'] || '', to: yr['Last Day'] || '', tz: tz }) };
  } catch (e) { return { ok: false, at: at, message: 'Could not read the district calendar: ' + (e.message || e) }; }
}
/** Home › Settings › School calendar › Check now: the link you typed (or the saved one). The page builds the check screen and saves what you tick. */
function apiDistrictCalendar(p) {
  ensureTabs_();
  var db = dbReadAll_(), url = (p && p.url) || Core.settingsMap(db)[Core.DISTRICT_URL_KEY] || '';
  if (!String(url).trim()) throw new Error('Paste the district calendar link first (Settings › General › School calendar).');
  return districtRead_(db, url);
}
/** The hourly sync's weekly look: counts the dates that differ from what you last looked at, for Home's To-do. Never changes a holiday. */
function districtAutoCheck_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), now = dbNow_();
  if (!Core.districtCheckDue(S, now)) return null;
  var db = dbReadAll_(), r = districtRead_(db, Core.districtUrl(S));
  var sig = r.ok ? Core.districtSig(r.dd) : '', prev = Core.districtCheckState(S) || { changes: 0, hash: '' };
  var seen = String(S[Core.DISTRICT_SEEN_KEY] || '');
  var changes = r.ok ? Core.districtChanges(sig, seen, now) : prev.changes;  // bug-check: a failed read keeps the last count, so the To-do stays
  // R-174 (3311): only a rename with the same dates, or past dates gone from the feed: what you saw is brought up to date quietly (no To-do, no email)
  var quiet = r.ok && seen && Core.districtDiff(sig, seen, now).quiet;
  var value = Core.districtCheckValue(now, !r.ok, changes, r.ok ? Core.hashText(sig) : prev.hash);
  var lock = dbLock_();
  try {
    var d = dbRead_(['Settings']);
    if (!Core.districtCheckDue(Core.settingsMap(d), dbNow_())) return null;  // the other hourly run did it while this one was reading
    dbSetting_(d, Core.DISTRICT_CHECK_KEY, value);
    if (r.ok) dbSetting_(d, Core.DISTRICT_READ_KEY, sig);  // R-174: what the app read, so Needs you and the email can name each change
    if (quiet && String(Core.settingsMap(d)[Core.DISTRICT_SEEN_KEY] || '') === seen) dbSetting_(d, Core.DISTRICT_SEEN_KEY, sig);
    dbBumpRevision_(d);
    dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  return { ok: r.ok, changes: changes };
}

/* ---------- R-114 part 1 (Import with AI; his blank marks on 3236–3250 = the leans): Send to PiRaiders takes files.
 * apiSendUpload saves a file from this computer in PiRaiders Imports (3245, 3247) and says what the app's own rules can tell from it: a
 * spreadsheet's header row is read here and only the import it fits goes back (Core.sendHeadKind), never the row itself, and whether the file
 * may ever go to Claude (Core.sendNeverClaude, 3242). apiSendPlace moves a sent file out of PiRaiders Imports onto an event's folder when you
 * put it on the event's Files (3660); apiSendUsed moves one handed to Add a receipt… or Add from photos… to PiRaiders Imports › Done. */
/** The first row of a sent spreadsheet (a CSV, a Google Sheet or an Excel file through a Google copy), or []. Never leaves the server. */
function sendHead_(f) {
  var kind = importsKind_(f);
  try {
    if (kind === 'csv') { var t = f.getBlob().getDataAsString('UTF-8').replace(/^﻿/, '').split(/\r?\n/)[0] || ''; return (Core.parsePasted(t)[0] || []).map(String); }
    var row1 = function (id) { var sh = SpreadsheetApp.openById(id).getSheets()[0]; var w = Math.min(Math.max(sh.getLastColumn(), 1), 40); return sh.getRange(1, 1, 1, w).getDisplayValues()[0].map(String); };
    if (kind === 'sheet') return row1(f.getId());
    if (kind === 'excel') return withGoogleCopy_(f, row1);
  } catch (e) { console.warn('Send: the header row could not be read (' + e.message + ')'); }
  return [];
}
/** A sent file's first rows (header and 10, for Claude: 3241). [] when it isn't a spreadsheet. */
function sendGrid_(f) {
  var kind = importsKind_(f), rows = function (id) { var sh = SpreadsheetApp.openById(id).getSheets()[0]; var h = Math.min(Math.max(sh.getLastRow(), 1), 11), w = Math.min(Math.max(sh.getLastColumn(), 1), 20); return sh.getRange(1, 1, h, w).getDisplayValues(); };
  if (kind === 'csv') return Core.parsePasted(f.getBlob().getDataAsString('UTF-8').replace(/^﻿/, '').split(/\r?\n/).slice(0, 11).join('\n')) || [];
  if (kind === 'sheet') return rows(f.getId());
  if (kind === 'excel') return withGoogleCopy_(f, rows);
  return [];
}
/** A sent file, only if it is directly in PiRaiders Imports (and not in the trash). */
function sendFile_(id) {
  id = String(id || '');
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) throw new Error('That file isn’t in PiRaiders Imports any more.');
  var imp = importsFolder_(false), f = null;
  try { f = imp ? DriveApp.getFileById(id) : null; } catch (e) { f = null; }
  if (!f || importsTrashed_(f) || !importsIn_(f, imp)) throw new Error('That file isn’t in PiRaiders Imports any more.');
  return f;
}
/** p = { name, mime, data (base64) }. Returns { id, name, mime, size, url, headKind, never }. */
function apiSendUpload(p) {
  ownerOnly_(); p = p || {};
  var name = String(p.name || '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/^[=+\-@\s.]+/, '').trim().slice(0, 120), mime = String(p.mime || '').slice(0, 120);
  if (!name) name = /^image\//.test(mime) ? 'Photo ' + dbNow_().slice(0, 16).replace('T', ' ').replace(':', '.') + '.jpg' : 'Sent file';
  if (/google-apps|^application\/x-(msdownload|sh|executable)|\.(exe|bat|cmd|msi|js|vbs|ps1|sh|app|dmg)$/i.test(mime + ' ' + name)) throw new Error(name + ' isn’t a file the app can use.');
  var bytes = Utilities.base64Decode(String(p.data || ''));
  if (!bytes.length) throw new Error(name + ' is empty.');
  if (bytes.length > Core.SEND_UP_MAX) throw new Error(name + ' is over 15 MB. Put it in Drive and paste its link instead.');
  var f = importsFolder_(true).createFile(Utilities.newBlob(bytes, mime || 'application/octet-stream', name));
  var head = sendHead_(f);
  return { id: String(f.getId()), name: String(f.getName()), mime: String(f.getMimeType() || mime), size: bytes.length, url: 'https://drive.google.com/file/d/' + String(f.getId()) + '/view',
    headKind: Core.sendHeadKind(head), never: Core.sendNeverClaude(name, head) };
}
/** Put a sent file on an event (3660): it moves out of PiRaiders Imports (where the app never links a file) into your media folder
 * (Settings › Media folder, when it is set and not shared with a link) or the event's own folder in Event files, as Import media and
 * scripts… places files (3247). p = { id, event }. Returns { url, where }. */
function apiSendPlace(p) {
  ownerOnly_(); p = p || {};
  if (p.to) return sendPlaceTo_(p);  // R-114 part 2b
  var f = sendFile_(p.id), db = dbRead_(['Settings', 'Events']), S = Core.settingsMap(db), e = null;
  (db.Events || []).forEach(function (r) { if (String(r['Event Key']) === String(p.event || '')) e = r; });
  if (!e) throw new Error('That event isn’t saved yet. Save, then try again.');
  var year = String(e['School Year'] || S['Active School Year'] || ''), home = mediaHome_(S, year), place;
  var dlp = Core.dlOn(S) ? mediaPlace_(S, year, Core.mediaAttachHome(null, { kind: 'Media', name: String(f.getName() || ''), event: mediaEvent_(e) }), mediaEvent_(e)) : null;  // Q-051: its place in the venue folders
  if (dlp) place = dlp;
  else if (home && !mediaHomeOpen_(home)) place = { folder: home, where: String(home.getName()) };
  else place = gameFolder_({ date: String(e['Event Date'] || ''), name: String(e['Event Name'] || '') }, year, S);
  f.moveTo(place.folder);
  return { url: 'https://drive.google.com/file/d/' + String(f.getId()) + '/view', where: place.where };
}
/** R-114 part 2b: a sent file for the Library or Training moves out of PiRaiders Imports to where that place keeps its files, checked here
 * whatever the page said. p.to = 'logo' (a PNG, JPG, GIF or WebP picture, into PiRaiders › Logos as Add a logo… saves one), 'sponsor'
 * (p.sponsor a saved sponsor; into your media folder as an ad attached on Sponsors is placed, else Event files), 'training' (into
 * PiRaiders › Training; needs the PiRaiders folder). Nothing is written to the Sheet: the page adds the row (an unsaved change, Undo).
 * Returns { id, url, where }. */
function sendPlaceTo_(p) {
  var to = String(p.to || '');
  if (['logo', 'sponsor', 'training'].indexOf(to) < 0) throw new Error('The app can’t put a file there.');
  var f = sendFile_(p.id), S = Core.settingsMap(dbRead_(['Settings'])), main = driveMainFolder_(S), folder = null, where = '';
  if (to === 'logo') {
    if (Core.LOGO_MIMES.indexOf(String(f.getMimeType() || '').toLowerCase()) < 0) throw new Error('A logo is a PNG, JPG, GIF or WebP picture.');
    var dlg = dlNamed_(S, 'logos', 'Logos');  // Q-052: Persistent Library › Logos
    if (dlg) { folder = dlg.folder; where = dlg.where; }
    else if (main && !backupsShared_(main)) { folder = driveChild_(main, 'Logos'); where = String(main.getName()) + ' › Logos'; }
    else { folder = driveChild_(DriveApp.getRootFolder(), 'PiRaiders Logos'); where = 'PiRaiders Logos'; }
  } else if (to === 'sponsor') {
    var db = dbRead_(['Sponsors']), all = Core.sponsorList(db), sp = all.filter(function (x) { return x.key === String(p.sponsor || ''); })[0];
    if (!sp) throw new Error('That sponsor isn’t saved yet. Save, then try again.');
    var yr = String(S['Active School Year'] || ''), place = null;
    if (mediaHome_(S, yr) || Core.dlOn(S)) {  // Q-051: or Persistent Library › Sponsors
      var mp = mediaPlace_(S, yr, Core.mediaAttachHome({ sponsors: all }, { name: String(f.getName() || ''), kind: 'Media', event: null, sponsor: sp }));
      if (mp) place = mp;
    }
    if (!place) place = eventFilesFolder_(yr, S);  // Q-052: only when it's needed
    folder = place.folder; where = place.where;
  } else {
    if (!main) throw new Error('Your PiRaiders folder isn’t made yet (Put everything in one folder…), so there’s no Training folder. Paste the material’s Drive link in Add a material instead.');
    var dlt = dlNamed_(S, 'training', Core.TRAIN_FOLDER);  // Q-052: Persistent Library › Training
    if (dlt) { folder = dlt.folder; where = dlt.where; } else { folder = driveChild_(main, Core.TRAIN_FOLDER); where = String(main.getName()) + ' › ' + Core.TRAIN_FOLDER; }
  }
  f.moveTo(folder);
  return { id: String(f.getId()), url: 'https://drive.google.com/file/d/' + String(f.getId()) + '/view', where: where };
}
/** A sent file handed to Add a receipt… or Add from photos… (which keep their own copy) moves to PiRaiders Imports › Done (R-141). */
function apiSendUsed(p) { ownerOnly_(); p = p || {}; try { sendFile_(p.id); } catch (e) { return { moved: false }; } return importsMoveDone_(p.id); }
/* R-114 part 2a: what waits in PiRaiders Imports (Core.sendWaiting: not an import's file, not the AV workbook, never its Done folder) for
 * Needs you's row, and the files themselves for the Send window. Drive only: no lock, nothing written; no folder is made ({ n: 0 }); in full, an Excel file's header is read through the usual temporary Google copy.
 * p = { full }: without it only the count and the oldest's date; with it the newest SEND_UP_COUNT files, each with what its header says
 * (Core.sendHeadKind) and whether it may go to Claude (never the row itself), as apiSendUpload sends them back. */
function apiSendWaiting(p) {
  ownerOnly_(); p = p || {};
  var imp = importsFolder_(false); if (!imp) return { n: 0, oldest: '', files: [] };
  var list = [], it = imp.getFiles(), byId = {};
  while (it.hasNext() && list.length < IMPORT_MAX_ROWS) {
    var f = it.next(); if (importsTrashed_(f)) continue;
    var id = String(f.getId()); byId[id] = f;
    list.push({ id: id, name: String(f.getName() || ''), mime: String(f.getMimeType() || ''), at: importsWall_(f.getDateCreated ? f.getDateCreated() : f.getLastUpdated()) });
  }
  var wait = Core.sendWaiting(list, dbRead_(['Imports']).Imports || []), oldest = wait.map(function (x) { return x.at; }).filter(Boolean).sort()[0] || '';
  if (!p.full) return { n: wait.length, oldest: oldest };
  var files = wait.slice(0, Core.SEND_UP_COUNT).map(function (x) {
    var f = byId[x.id], head = sendHead_(f), size = 0; try { size = Number(f.getSize()) || 0; } catch (e) { size = 0; }
    return { id: x.id, name: x.name, mime: x.mime, size: size, at: x.at, url: 'https://drive.google.com/file/d/' + x.id + '/view', headKind: Core.sendHeadKind(head), never: Core.sendNeverClaude(x.name, head) };
  });
  return { n: wait.length, oldest: oldest, files: files };
}
/** A waiting file's bytes, for a place that reads it from this computer (Add a receipt…, Add from photos…, Ad copy…). p = { id }. */
function apiSendBytes(p) {
  ownerOnly_(); p = p || {};
  var f = sendFile_(p.id), n = Number(f.getSize()) || 0, mime = String(f.getMimeType() || '');
  if (/google-apps/.test(mime)) throw new Error(String(f.getName()) + ' is a Google file: open it from Drive instead.');
  if (n > Core.SEND_UP_MAX) throw new Error(String(f.getName()) + ' is over 15 MB.');
  return { data: Utilities.base64Encode(f.getBlob().getBytes()), mime: mime, name: String(f.getName() || '') };
}
