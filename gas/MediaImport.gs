/* 2.124.0 (R-126): the scan carries each video's length from Drive (it.ms). */
/* 2.81.2 (R-116, 2103, 2106): a copy is made once (miCopyInto_); an AV workbook in PiRaiders Imports is read for its tabs; the scan names one when none was read. */
/**
 * PiRaiders 2.64.0 (R-87 part 1, decisions 1800–1807, 1812, 1814–1816, 1820–): the media and script importer, server side.
 * Events › Import media and scripts… (the page) decides with Core.mediaImportPlan; this file only reads Drive and makes shortcuts and copies.
 * - apiMediaImportBrowse: one Drive folder's folders and files (Pick from Drive…), starting at your PiRaiders folder or a folder link.
 * - apiMediaImportScan: a folder (and its folders), an import list, or files you picked or dropped: names, folders, dates; a Google Sheet's yellow
 *   rows (Core.avSheetRows); a PA read's words (students' names taken out first). Never a script's words (1812).
 * - apiMediaImportPlace: a shortcut in each upcoming game's folder, a copy in each finished game's folder (1802). The original never moves.
 * - apiMediaImportText: the words of a Word file or Google Doc for Ad copy… (your comment on the "no read" warning), names taken out.
 * - mediaImportSwap_: once a day (the hourly sync), a finished game's imported shortcut becomes a copy.
 * 2.65.0 (R-87 part 2, decisions 1812, 1814, 1848): apiMediaImportScan also says who shared a script (owner), only when it's staff and not you.
 * 2.77.0 (R-90, 2010): an Excel AV workbook or import list is read through a temporary Google copy (withGoogleCopy_ in Drive.gs).
 * 2.69.0 (R-97, R-100, R-101; your Nov 7 marks on 1835–1849):
 * - the script check is gone (the district's scripts never carry ads or reads): no Check the script, no morning check;
 * - an AV sheet tab is read whole (Core.avSheetRundown) and becomes run of show data on its game; the AV sheet isn't attached or kept;
 * - apiMediaImportPlace can move a file into the PiRaiders folders (mode 'move', when you choose Move them…) and move it back (mode 'back', Undo).
 */
var MI_MAX_CONVERT = 10, MI_MAX_DEPTH = 4, MI_MAX_FOLDERS = 80, MI_MAX_TABS = 40, MI_MAX_PLACE = 30, MI_MAX_LIST = 300, MI_MAX_BROWSE = 200, MI_SWAP_MAX = 20;
var MI_SHORTCUT_MIME = 'application/vnd.google-apps.shortcut';

/** Students' names for the scrub (first and last), and the names to keep (sponsors). */
function miScrub_(text, db) {
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var keep = (db.Sponsors || []).map(function (x) { return x.Name; });
  return Core.aiScrubNames([{ t: String(text || '') }], students, keep).rows[0].t;
}
/** Rows with the named boxes scrubbed, in one pass: making the patterns once a cell took over a second per thousand cells, blank ones too. */
function miScrubRows_(rows, keys, db) {
  var texts = [];
  rows.forEach(function (r) { keys.forEach(function (k) { texts.push({ t: String(r[k] || '') }); }); });
  var students = (db.Students || []).map(function (s) { return { first: s['First Name'], last: s['Last Name'] }; });
  var clean = Core.aiScrubNames(texts, students, (db.Sponsors || []).map(function (x) { return x.Name; })).rows, i = 0;
  return rows.map(function (r) { var o = Object.assign({}, r); keys.forEach(function (k) { o[k] = clean[i++].t; }); return o; });
}
/** A shortcut stands for its target (a shortcut in a folder you share is how most people hand over files). null when it can't be opened. */
function miResolve_(f) {
  try { if (String(f.getMimeType()) === MI_SHORTCUT_MIME) { var t = f.getTargetId(); return t ? DriveApp.getFileById(t) : null; } } catch (e) { return null; }
  return f;
}
function miDay_(d) { try { return d ? Core.nowIn(dbSs_().getSpreadsheetTimeZone(), d).slice(0, 10) : ''; } catch (e) { return ''; } }
/** One file as the page sees it: names and dates only (and refused: why it can't be used, for the app's own files). */
function miItem_(f, path, cache) {
  var mime = ''; try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
  var it = { id: String(f.getId()), name: String(f.getName() || ''), mime: mime, url: '', path: path || [], created: '', size: 0, refused: '' };
  try { it.url = String(f.getUrl() || ''); } catch (e) { it.url = ''; }
  try { it.created = miDay_(f.getDateCreated()); } catch (e) { it.created = ''; }
  try { it.size = mime.indexOf('google-apps') < 0 ? Number(f.getSize()) || 0 : 0; } catch (e) { it.size = 0; }
  if (importsTrashed_(f)) it.refused = 'in the trash';
  else { var no = eventFileRefuse_(f, cache); if (no) it.refused = 'one of the app’s own files'; }
  if (!Core.isWebLink(it.url)) it.url = '';
  return it;
}
/** A Google Sheet's tabs (an AV sheet), at most MI_MAX_TABS tabs of 120 rows: the rows they mark yellow, and the whole tab as run of show data (2.69.0, R-97). Names taken out. */
function miTabs_(id, db) {
  var out = [];
  try {
    SpreadsheetApp.openById(id).getSheets().slice(0, MI_MAX_TABS).forEach(function (sh) {
      if (sh.isSheetHidden && sh.isSheetHidden()) return;
      var rows = Math.min(sh.getLastRow(), 120), cols = Math.min(Math.max(sh.getLastColumn(), 1), 12); if (rows < 1) return;
      var rg = sh.getRange(1, 1, rows, cols), vals = rg.getDisplayValues(), bgs = rg.getBackgrounds(), got = Core.avSheetRows(vals, bgs), rd = Core.avSheetRundown(vals, bgs);
      got = miScrubRows_(got, ['event', 'clock', 'time', 'display', 'audio', 'when'], db);  // bug-check: every free-text cell
      rd.rows = miScrubRows_(rd.rows, ['seg', 'clock', 'time', 'display', 'audio', 'len', 'media', 'notes'], db);  // 2.69.0 (R-97): the whole tab, names taken out
      out.push({ name: String(sh.getName()), gid: String(sh.getSheetId()), rows: got, rundown: rd });
    });
  } catch (e) { console.warn('Import: a sheet couldn’t be read (' + e.message + ')'); }
  return out;
}
/** A PA read's words (Google Doc, Word .docx, text), at most 4,000 characters, students' names taken out. '' when it can't be read. */
function miCopy_(f, db) {
  var mime = '', name = ''; try { mime = String(f.getMimeType() || ''); name = String(f.getName() || ''); } catch (e) { return ''; }
  var t = '';
  try {
    if (mime === 'application/vnd.google-apps.document') t = aiDocText_(String(f.getId()));
    else if (/wordprocessingml/.test(mime) || /\.docx$/i.test(name)) t = aiDocxText_(f.getBlob());
    else if (/^text\//.test(mime)) t = f.getBlob().getDataAsString();
  } catch (e) { return ''; }
  t = String(t || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
  return miScrub_(t, db);
}
/** Who shared a file (its owner), for the "who shared it" offer (1814): { name, email }, or null for you, a student (the student email domain or
 * anyone on the roster or an applicant) or an address that isn't one. A student's address never reaches the page. */
function miOwner_(f, S, known, me) {
  var o = null; try { o = f.getOwner(); } catch (e) { o = null; }
  if (!o) return null;
  var email = '', name = ''; try { email = String(o.getEmail() || '').toLowerCase().trim(); name = String(o.getName() || ''); } catch (e) { return null; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email === me) return null;
  if (Core.contactIsStudent({ Name: name, Email: email }, S, known, [name, email])) return null;
  return { name: name, email: email };
}
/** A folder from a link, an id, or (none given) your PiRaiders folder. null when it can't be opened. */
function miFolder_(v, S) {
  var s = String(v || '').trim();
  if (!s) return driveMainFolder_(S) || DriveApp.getRootFolder();
  var id = Core.driveFolderId(s) || (/^[A-Za-z0-9_-]{10,}$/.test(s) ? s : '');
  if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; }
}

/** Pick from Drive…: one folder's folders and files. p: { folder (link or id; blank = PiRaiders) }. Returns { folder, up, folders, files } or { message }. */
function apiMediaImportBrowse(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), folder = miFolder_(p.folder, S);
  if (!folder) return { message: 'That folder can’t be opened. Check the link, and that it’s shared with you.' };
  var up = null; try { var ps = folder.getParents(); if (ps.hasNext()) { var u = ps.next(); up = { id: String(u.getId()), name: String(u.getName()) }; } } catch (e) { up = null; }
  var folders = [], files = [], cache = {};
  var fi = folder.getFolders(); while (fi.hasNext() && folders.length < MI_MAX_BROWSE) { var d = fi.next(); if (!importsTrashed_(d)) folders.push({ id: String(d.getId()), name: String(d.getName()) }); }
  var it = folder.getFiles(); while (it.hasNext() && files.length < MI_MAX_BROWSE) { var f = it.next(); if (importsTrashed_(f)) continue; var r = miResolve_(f); if (!r) continue; var x = miItem_(r, [], cache); if (x.refused && miAvMaybe_(r, x)) x.refused = ''; files.push({ id: x.id, name: x.name, mime: x.mime, url: x.url, refused: x.refused }); }
  folders.sort(function (a, b) { return a.name.localeCompare(b.name); }); files.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return { folder: { id: String(folder.getId()), name: String(folder.getName()), url: String(folder.getUrl() || '') }, up: up, folders: folders, files: files };
}

/** What's to import. p: { folder (a link), list (a link to an import list), ids ([Drive file ids you picked or dropped]) }.
 * Returns { items, list: { name, rows, dropped, error } | null, folder: { name, url } | null, more, errors }. */
function apiMediaImportScan(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Students', 'Sponsors', 'Applicants', 'Hiring Contacts']), S = Core.settingsMap(db), cache = {}, items = [], seen = {}, errors = [], more = 0, converted = 0, av = 0;
  var known = Core.contactKnownPeople(db), me = ''; try { me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (e) { me = ''; }
  var push = function (f, path) {
    var r = miResolve_(f); if (!r) return; var id = String(r.getId()); if (seen[id]) return; seen[id] = 1;
    if (items.length >= Core.IMPORT_MAX_FILES) { more++; return; }
    var it = miItem_(r, path, cache);
    // 2.81.2 (R-116, 2106): an AV workbook you keep in PiRaiders Imports is read for its tabs only (never attached, copied or linked); anything else
    // there (a roster) stays refused. Before, the importer refused the whole folder, so the workbook's ads were never placed.
    var avOnly = !!it.refused && miAvMaybe_(r, it);
    if (avOnly) it.refused = '';
    var k = Core.mediaImportKind(it);
    if (!it.refused && k.convert) {  // 2.77.0 (R-90, 2010): an Excel AV workbook is read through a temporary Google copy, at most MI_MAX_CONVERT a scan
      if (converted >= MI_MAX_CONVERT) it.convertError = 'more than ' + MI_MAX_CONVERT + ' Excel files in one import: import the rest next';
      else { converted++; try { it.tabs = withGoogleCopy_(r, function (cid) { return miTabs_(cid, db); }); it.converted = true; } catch (e) { it.convertError = String(e.message || e).slice(0, 160); } }
      k = Core.mediaImportKind(it);
    }
    else if (!it.refused && k.sheet) it.tabs = miTabs_(id, db);
    if (avOnly && !(it.tabs || []).some(function (t) { return t.rundown && t.rundown.rows && t.rundown.rows.length; })) { it.refused = 'one of the app’s own files'; it.tabs = []; k = Core.mediaImportKind(it); }  // not an AV workbook: refused as before
    if (avOnly && !it.refused) { it.avOnly = true; av++; }
    if (!it.refused && k.read) it.copy = miCopy_(r, db);
    if (!it.refused && k.kind === 'Script') { var ow = miOwner_(r, S, known, me); if (ow) it.owner = ow; }  // 2.65.0 (1814); 2.69.0: scripts only (the AV sheets are retired, 1848)
    items.push(it);
  };
  var folderOut = null;
  if (p.folder) {
    var top = miFolder_(p.folder, S);
    if (!top) errors.push('The folder can’t be opened. Check the link, and that it’s shared with you.');
    else {
      folderOut = { name: String(top.getName()), url: String(top.getUrl() || '') };
      var queue = [{ f: top, path: [String(top.getName())], depth: 0 }], nf = 0;
      while (queue.length && nf < MI_MAX_FOLDERS) {
        var q = queue.shift(); nf++;
        var fi = q.f.getFiles(); while (fi.hasNext()) { var f = fi.next(); if (!importsTrashed_(f)) push(f, q.path); }
        if (q.depth < MI_MAX_DEPTH) { var di = q.f.getFolders(); while (di.hasNext()) { var d = di.next(); if (!importsTrashed_(d)) queue.push({ f: d, path: q.path.concat([String(d.getName())]), depth: q.depth + 1 }); } }
      }
      if (queue.length) more += queue.length;
    }
  }
  var list = null;
  if (p.list) {
    var lid = Core.driveFileId(p.list) || (/^[A-Za-z0-9_-]{10,}$/.test(String(p.list)) ? String(p.list) : '');
    var lf = null; try { lf = lid ? DriveApp.getFileById(lid) : null; } catch (e) { lf = null; }
    // 2.95.3 (R-119 #4, 2451): an AV workbook in PiRaiders Imports pasted here is pointed to box 1 (or Pick from Drive…), where it's read
    if (lf && !importsTrashed_(lf) && eventFileRefuse_(lf, cache) && miAvMaybe_(lf, { mime: String(lf.getMimeType() || ''), name: String(lf.getName() || '') })) { lf = null; errors.push('That’s a workbook in PiRaiders Imports (an AV workbook), not an import list. Put its folder’s link in box 1 (A Drive folder), or pick it with Pick from Drive…, and the app reads its tabs.'); }
    else if (lf && (importsTrashed_(lf) || eventFileRefuse_(lf, cache))) { lf = null; errors.push('That import list is one of the app’s own files (or in the trash). Make a new Sheet or CSV for the list.'); }  // bug-check
    else if (!lf) errors.push('The import list can’t be opened. Check the link, and that it’s shared with you.');
    else {
      var grid = [], lmime = String(lf.getMimeType() || '');
      try {
        if (lmime === 'application/vnd.google-apps.spreadsheet' || Core.officeKind(lmime, lf.getName()) === 'sheet') grid = withGoogleCopy_(lf, function (cid) { var sh = SpreadsheetApp.openById(cid).getSheets()[0]; var n = Math.min(sh.getLastRow(), MI_MAX_LIST + 1); return n ? sh.getRange(1, 1, n, Math.max(1, Math.min(sh.getLastColumn(), 10))).getDisplayValues() : []; });  // 2.77.0 (R-90): an Excel list too
        else if (/csv|text\/plain/.test(lmime) || /\.(csv|txt)$/i.test(String(lf.getName()))) grid = Utilities.parseCsv(lf.getBlob().getDataAsString()).slice(0, MI_MAX_LIST + 1);
        else errors.push('The import list must be a Google Sheet, an Excel file or a CSV file.');
      } catch (e) { errors.push('The import list couldn’t be read (' + e.message + ').'); }
      var lr = Core.importListRows(grid, S, Core.contactKnownPeople(db));
      list = { name: String(lf.getName()), rows: lr.rows, dropped: lr.dropped, error: lr.error };
      lr.rows.forEach(function (row) { var id = Core.driveFileId(row.file); if (!id || seen[id]) return; try { push(DriveApp.getFileById(id), ['Import list']); } catch (e) { errors.push(row.file + ': that file can’t be opened.'); } });
    }
  }
  (p.ids || []).slice(0, Core.IMPORT_MAX_FILES).forEach(function (id) {
    id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || seen[id]) return;
    try { push(DriveApp.getFileById(id), ['Picked']); } catch (e) { errors.push('A file you picked can’t be opened any more.'); }
  });
  // 2.81.2 (R-116, 2106): ads to place but no AV workbook read: name the AV workbooks in PiRaiders Imports (names only), so the check screen can offer them.
  var nearby = [];
  if (!av && items.some(function (x) { return !x.refused && /^video\//.test(String(x.mime)); })) {
    try { var imp = importsFolder_(false), fi2 = imp ? imp.getFiles() : null;
      while (fi2 && fi2.hasNext() && nearby.length < 5) { var g = fi2.next(); if (importsTrashed_(g) || seen[String(g.getId())]) continue; var gm = String(g.getMimeType() || ''), gn = String(g.getName() || '');
        if ((gm === 'application/vnd.google-apps.spreadsheet' || Core.officeKind(gm, gn) === 'sheet') && /\bav\b|run ?of ?shows?|scripts?/i.test(gn)) nearby.push({ id: String(g.getId()), name: gn }); } } catch (e) { nearby = []; }
  }
  var vids = items.filter(function (x) { return !x.refused && /^video\//.test(String(x.mime)); }).map(function (x) { return x.id; });  // R-126: the videos' lengths from Drive
  if (vids.length) { var lens = { lengths: {} }; try { lens = driveVideoLengths_(vids); } catch (e) { lens = { lengths: {} }; } items.forEach(function (x) { if (lens.lengths[x.id]) x.ms = lens.lengths[x.id]; }); }
  return { items: items, list: list, folder: folderOut, more: more, errors: errors, avNearby: nearby };
}
/** 2.95.3 (R-119 #4, 2451): a Google Sheet or Excel workbook in PiRaiders Imports (not this workbook) may be an AV workbook: the folder scan
 * reads it for its tabs (R-116, 2106), and Pick from Drive… offers it the same way (it was greyed out). it: { mime, name }. */
function miAvMaybe_(f, it) {
  try { return miInImports_(f) && /spreadsheet|ms-excel|spreadsheetml/.test(it.mime + ' ' + Core.officeKind(it.mime, it.name)) && String(f.getId()) !== String(dbSs_().getId()); } catch (e) { return false; }
}
/** Is this file in PiRaiders Imports (or a folder in it)? */
function miInImports_(f) {
  var p = mediaParent_(f);
  for (var i = 0; p && i < 2; i++) { if (String(p.getName()) === IMPORTS_FOLDER) return true; p = mediaParent_(p); }
  return false;
}

/** Shortcuts and copies (1802). p: { jobs: [{ id, event, mode: 'shortcut'|'copy'|'move'|'back', shared, from }] } (at most MI_MAX_PLACE). The event's
 * date and name come from the Sheet, never the page. 2.69.0 (R-101, your Change on 1835): 'move' moves the file itself into its game's folder (Event
 * files › Media when it's on several events: shared) and says where it was (from); 'back' (Undo) moves it back into that folder. Only your Move
 * choice ever moves a file. Returns { done: [{ id, event, mode, copyId, shortcutId, from, fromName }], failed: [{ id, event, message }], where }. */
function apiMediaImportPlace(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Events']), S = Core.settingsMap(db), evs = {}, done = [], failed = [], cache = {}, where = '';
  (db.Events || []).forEach(function (e) { evs[String(e['Event Key'])] = e; });
  var home = mediaHome_(S, String(S['Active School Year'] || ''));  // 2.82.0 (R-117, 2115, 2122): your media folder is set: links only, nothing made or moved
  (p.jobs || []).slice(0, MI_MAX_PLACE).forEach(function (j) {
    if (home && j.mode !== 'back') { failed.push({ id: String(j.id || ''), event: j.event, message: 'Your media folder is set, so the app links the file and makes no copy or shortcut.' }); return; }
    if (Core.dlOn(S) && j.mode !== 'back') { failed.push({ id: String(j.id || ''), event: j.event, message: 'The new Drive layout has no game folders, so the app links the file and makes no copy or shortcut.' }); return; }  // Q-051
    if (j.mode === 'back') { done.push(miMoveBack_(j, cache) || { id: String(j.id || ''), event: j.event, mode: 'back' }); return; }
    var e = evs[String(j.event || '')], id = String(j.id || '');
    if (!e || !/^[A-Za-z0-9_-]{10,}$/.test(id)) { failed.push({ id: id, event: j.event, message: 'That event or file isn’t saved.' }); return; }
    var f; try { f = DriveApp.getFileById(id); } catch (err) { failed.push({ id: id, event: j.event, message: 'That file can’t be opened.' }); return; }
    if (importsTrashed_(f) || eventFileRefuse_(f, cache)) { failed.push({ id: id, event: j.event, message: 'That’s one of the app’s own files.' }); return; }
    var ev = { date: String(e['Event Date'] || ''), name: String(e['Event Name'] || '') }, place;
    try { place = gameFolder_(ev, String(e['School Year'] || S['Active School Year'] || ''), S); } catch (err) { failed.push({ id: id, event: j.event, message: 'Its game folder couldn’t be made (' + err.message + ').' }); return; }
    where = place.where;
    try {
      if (j.mode === 'move') {
        if (j.shared) { var mp = mediaFolder_(String(e['School Year'] || S['Active School Year'] || ''), S); place = mp; where = mp.where; }
        if (mediaInAnyEventFiles_(f)) { failed.push({ id: id, event: j.event, message: 'It’s in the PiRaiders folders already.' }); return; }
        var from = null; try { var pi = f.getParents(); if (pi.hasNext()) from = pi.next(); } catch (err) { from = null; }
        f.moveTo(place.folder);
        done.push({ id: id, event: j.event, mode: 'move', from: from ? String(from.getId()) : '', fromName: from ? String(from.getName()) : '' }); return;
      }
      if (j.mode === 'copy') { var c = miCopyInto_(f, place.folder); done.push({ id: id, event: j.event, mode: 'copy', copyId: String(c.file.getId()), reused: c.reused }); return; }
      var have = ''; var it = place.folder.getFilesByType(MI_SHORTCUT_MIME); while (it.hasNext() && !have) { var s = it.next(); try { if (!importsTrashed_(s) && String(s.getTargetId()) === id) have = String(s.getId()); } catch (err) { /* not readable */ } }
      var sid = have || String(place.folder.createShortcut(id).getId());
      done.push({ id: id, event: j.event, mode: 'shortcut', shortcutId: sid });
    } catch (err) { failed.push({ id: id, event: j.event, message: 'Google didn’t make it (' + err.message + ')' }); }
  });
  return { done: done, failed: failed, where: where, outside: !!where && where.indexOf(Core.EVENT_FILES_LOOSE) === 0 };  // 2.81.2 (R-116): the page says plainly when the game folders aren't in PiRaiders
}

/** 2.81.2 (R-116, 2103): a copy of f in folder, made once. A copy the app made before carries "PiRaiders import: copy of <id>" in its description;
 * one from before 2.81.2 (no description) is the file of the same name and size there, and gets the description now. → { file, reused }. */
function miCopyInto_(f, folder) {
  var id = String(f.getId()), tag = Core.importCopyTag(id), name = String(f.getName()), size = -1, mime = '';
  try { size = Number(f.getSize()) || 0; } catch (e) { size = -1; }
  try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
  var same = null, it = folder.getFiles();
  while (it.hasNext()) {
    var g = it.next(); if (importsTrashed_(g) || String(g.getId()) === id) continue;
    var d = ''; try { d = String(g.getDescription() || ''); } catch (e) { d = ''; }
    if (d.indexOf(tag) >= 0) return { file: g, reused: true };
    var gs = -2, gm = ''; try { gs = Number(g.getSize()) || 0; gm = String(g.getMimeType() || ''); } catch (e) { gs = -2; }
    if (!same && !d && gm === mime && gm !== MI_SHORTCUT_MIME && String(g.getName()) === name && gs === size && size > 0) same = g;  // never a shortcut, never another kind of file
  }
  if (same) { try { same.setDescription(tag); } catch (e) { /* can't write it: still reused */ } return { file: same, reused: true }; }
  var c = f.makeCopy(name, folder);
  try { c.setDescription(tag); } catch (e) { /* the next run finds it by name and size */ }
  return { file: c, reused: false };
}

/** Undo of a move (R-101): the file goes back into the folder it came from, if it's still in the PiRaiders folders and that folder still opens. */
function miMoveBack_(j, cache) {
  var id = String(j.id || ''), from = String(j.from || '');
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || !/^[A-Za-z0-9_-]{10,}$/.test(from)) return null;
  try {
    var f = DriveApp.getFileById(id); if (importsTrashed_(f) || !mediaInAnyEventFiles_(f)) return null;
    var to = DriveApp.getFolderById(from); if (importsTrashed_(to)) return null;
    f.moveTo(to); return { id: id, event: j.event, mode: 'back', from: from };
  } catch (e) { console.warn('Import: a file wasn’t moved back (' + e.message + ')'); return null; }
}

/** Ad copy from a file. p: { id } (a Google Doc or Word file in Drive) or { data, mime } (a .docx or .txt from this computer). Returns { text } or { message }. */
function apiMediaImportText(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Students', 'Sponsors']), t = '';
  if (p.data) {
    var bytes = Utilities.base64Decode(String(p.data)); if (bytes.length > Core.EVENT_FILE_MAX) return { message: 'That file is over 10 MB.' };
    var blob = Utilities.newBlob(bytes, String(p.mime || ''), 'copy');
    try { t = /wordprocessingml/.test(String(p.mime)) ? aiDocxText_(blob) : /^text\//.test(String(p.mime)) ? blob.getDataAsString() : ''; } catch (e) { return { message: 'That file couldn’t be read. Save it as a Word .docx or plain text.' }; }
    if (!t) return { message: 'Use a Word .docx, a text file or a Google Doc.' };
  } else {
    var f; try { f = DriveApp.getFileById(String(p.id || '')); } catch (e) { return { message: 'That file can’t be opened.' }; }
    if (importsTrashed_(f) || eventFileRefuse_(f, {})) return { message: 'That’s one of the app’s own files (or in the trash). Use the Google Doc or Word file with the read.' };  // bug-check: never a roster or an export
    t = miCopy_(f, db); if (!t) return { message: 'That file has no words the app can read. Use a Google Doc, a Word .docx or a text file.' };
    return { text: t };
  }
  t = String(t).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
  return { text: miScrub_(t, db) };
}

/** Once a day after 5 AM: each finished game's imported shortcut becomes a copy in its folder (1802). The shortcut is trashed only when it is one
 * in the app's Event files folders pointing at that file, and only once the Sheet names the copy. At most MI_SWAP_MAX copies a run (a file in the
 * trash doesn't count, or 20 of them would hold up the rest for good); one short locked write. */
function mediaImportSwap_() {
  var props = PropertiesService.getScriptProperties(), now = dbNow_().slice(0, 16), day = now.slice(0, 10);
  if (now.slice(11, 16) < '05:00' || props.getProperty('PR_MI_SWAP_DAY') === day) return;
  var db = dbRead_(['Settings', 'Events', 'Shifts', 'Event Types', 'Event Files', 'School Years']), S = Core.settingsMap(db), year = String(S['Active School Year'] || '');
  props.setProperty('PR_MI_SWAP_DAY', day);
  if (!year || !(db['Event Files'] || []).some(Core.isImported)) return;
  if (Core.mediaHomeOn(S, year)) return;  // 2.82.0 (R-117, 2115): your media folder is set: no copies for finished games
  var M = Core.buildModel(db, { year: year, now: now }), jobs = Core.mediaImportSwaps(M, now, Core.importKeepCopies(S)), made = {}, n = 0, swapped = {};
  jobs.forEach(function (j) {
    if (n >= MI_SWAP_MAX) return;
    try {
      var f = DriveApp.getFileById(j.driveId); if (importsTrashed_(f)) return;
      var place = gameFolder_(j.event, j.event.year, S), c = miCopyInto_(f, place.folder).file;
      made[j.file] = String(c.getId()); n++;
    } catch (e) { console.warn('Import: a copy wasn’t made (' + e.message + ')'); }
  });
  var keys = Object.keys(made); if (!keys.length) return;
  var lock = dbLock_(30000);
  try {
    var d2 = dbRead_(['Settings', 'Event Files']);
    (d2['Event Files'] || []).forEach(function (r) { var k = String(r['File Key']); if (made[k] && Core.isImported(r)) { Object.assign(r, Core.mediaImportSwapPatch(r, made[k], now)); swapped[k] = 1; } });
    dbBumpRevision_(d2); dbWrite_(d2, ['Event Files', 'Settings']);
  } finally { lock.releaseLock(); }
  jobs.forEach(function (j) {  // after the save: until then the game's row still opens the shortcut
    if (!swapped[j.file]) return;
    try { var s = DriveApp.getFileById(j.shortcutId); if (String(s.getMimeType()) === MI_SHORTCUT_MIME && String(s.getTargetId()) === j.driveId && mediaInAnyEventFiles_(s)) s.setTrashed(true); } catch (e) { /* already gone */ }
  });
}
