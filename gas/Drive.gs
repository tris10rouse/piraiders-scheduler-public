/* 2.130.0 (R-168, 3006–3012): apiBoardSlidesStart / Part / Finish: Slides to pictures in short calls, so the page shows real progress; Cancel keeps what was made. */
/* 2.124.0 (R-126, 2929–2934): driveVideoLengths_ and apiReadLengths read a video's length (Drive's service, read only); Link… on a Media file returns it. */
/* 2.81.2 (R-116, 2104, 2105): apiDriveOutside: Event files › Check…, Bring them in (with Put them back) and Trash the extras. */
/**
 * 2.81.0 (2007): apiBoardSlides adds one shortcut to the deck in the pictures’ folder.
 * 2.77.0 (R-90, R-93; decisions 2005–): withGoogleCopy_ reads an Excel or old Word file through a temporary Google copy (Drive's service);
 *   apiBoardSlides turns a slide deck on a board button into one picture per slide (Slides' service) in the event's folder.
 * 2.38.0 (R-34): files on events (eventFilesFolder_, apiEventFileSave, apiEventFileCheck): attached files in PiRaiders › <year> › Event files; linked files never moved.
 * 2.37.0 (R-47): agreement copies in PiRaiders › Independent agreements (agreementsFolder_, apiAgreementSave).
 * 2.33.0 (R-43): every export in its own folder (driveExportFolder_: <PiRaiders> › <year> › Exports › <kind>); PiRaiders Exports joins the tidy-up.
 * PiRaiders Drive 2.31.0 (R-23, decisions 920–927, 941–945): one PiRaiders folder for everything the app makes.
 * The folders you use all year (PiRaiders Updates, Imports, Backups, your PCF and footage folders) and the workbook
 * sit at its top; every form and sheet made for a school year sits in that year's folder ("2026-2027").
 * Put everything in one folder… moves (never renames, copies or deletes) after a check screen; Restore returns each
 * item to the folder it came from. Once the folder exists, new forms and sheets land in it (drivePlace_).
 */

/** The PiRaiders folder from Settings, or null (not made yet, trashed or gone). */
function driveMainFolder_(S) {
  S = S || Core.settingsMap(dbRead_(['Settings']));
  var id = String(S[Core.DRIVE_MAIN_KEY] || '');
  if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; }
}
/** A school year's folder inside the PiRaiders folder, made with its first file (decision 926). */
/** The year folder if there is one (never makes it). */
function driveYearFind_(main, year) { var it = main.getFoldersByName(String(year)); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; } return null; }
function driveYearFolder_(main, year) {
  var it = main.getFoldersByName(String(year));
  while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; }
  return main.createFolder(String(year));
}
/** Put a file the app just made where it belongs. Before the tidy-up (no PiRaiders folder) it stays where Google put it. */
function drivePlace_(fileId, year, S, o) {
  try {
    S = S || Core.settingsMap(dbRead_(['Settings'])); o = o || {};
    var dl = dlFolder_(S, o.kind || 'scheduling', { group: o.group, year: year });  // Q-052: with the layout on, its place in it (a form by its group)
    if (dl) { DriveApp.getFileById(fileId).moveTo(dl.folder); return true; }
    var main = driveMainFolder_(S); if (!main || backupsShared_(main)) return false;  // bug-check: never into a folder you shared later
    DriveApp.getFileById(fileId).moveTo(year ? driveYearFolder_(main, year) : main);
    return true;
  } catch (e) { console.warn('A new file stayed where Google made it: ' + e.message); return false; }
}
/** 2.39.1 bug-check: a folder for event files that nobody else can open: "<name>", or "<name> (private)" when you shared "<name>". */
function drivePrivateChild_(parent, name) {
  var f = driveChild_(parent, name); if (!backupsShared_(f)) return f;
  var p = driveChild_(parent, String(name) + ' (private)'); if (!backupsShared_(p)) return p;
  throw new Error('The folders "' + name + '" and "' + name + ' (private)" are both shared, so the app won’t put event files there. Unshare one of them.');
}
/** A folder by name inside another (not one in the trash), made if missing. */
function driveChild_(parent, name) {
  var it = parent.getFoldersByName(String(name));
  while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; }
  return parent.createFolder(String(name));
}
/** 2.33.0 (R-43): where an export goes: <PiRaiders> › <year> › Exports › <kind>; before the PiRaiders folder (or while it's shared),
 * PiRaiders Exports › <year> › <kind> beside the workbook. Returns { folder, path } (path = the words the page shows). */
function driveExportFolder_(kind, year, S) {
  S = S || Core.settingsMap(dbRead_(['Settings'])); year = String(year || S['Active School Year'] || '');
  var sub = Core.exportFolderName(kind), main = driveMainFolder_(S);
  var dl = dlFolder_(S, 'export', { sub: kind, year: year, 'private': true });  // Q-052: Current year › Scheduling › <kind> (Data exports in AppData)
  if (dl) return { folder: dl.folder, path: dl.where };
  if (Core.dlOn(S)) main = null;  // bug-check: a shared folder on the way: the private place beside the workbook, never a year folder
  if (main && !backupsShared_(main)) {
    var y = year ? driveYearFolder_(main, year) : main;
    return { folder: driveChild_(driveChild_(y, Core.EXPORTS_FOLDER), sub), path: Core.exportFolderPath(kind, year, main.getName()) };
  }
  var base; try { var ps = DriveApp.getFileById(dbSs_().getId()).getParents(); base = ps.hasNext() ? ps.next() : DriveApp.getRootFolder(); } catch (e) { base = DriveApp.getRootFolder(); }
  if (main && String(base.getId()) === String(main.getId())) base = DriveApp.getRootFolder();  // verification: the workbook sits in the shared PiRaiders folder: My Drive's top instead
  var top = driveChild_(base, Core.EXPORTS_LOOSE);
  return { folder: driveChild_(year ? driveChild_(top, year) : top, sub), path: Core.exportFolderPath(kind, year, '') };
}
/** A folder the app makes for itself (PiRaiders Imports, PiRaiders Backups): inside the PiRaiders folder once it exists. */
function driveNewFolder_(name) {
  var S = Core.settingsMap(dbRead_(['Settings'])), kind = name === IMPORTS_FOLDER ? 'imports' : name === BACKUPS_FOLDER ? 'backups' : '';
  var dl = kind ? dlFolder_(S, kind) : null; if (dl) return dl.folder.createFolder(name);  // Q-052: AppData
  var main = driveMainFolder_(S); return main && !backupsShared_(main) ? main.createFolder(name) : null;
}
/** Q-052 (Q-045 part 1d): with Settings › Drive Layout on, the folder a kind of thing sits in under PiRaiders (Core.dlHome: Current year,
 * Persistent Library, Archives or AppData), found or made on the way: { folder, where, path, main }. null when the layout is off, there is no
 * PiRaiders folder or it is shared: the caller files the old way. o: { group, sub, venue, year, private }. private: a folder on the way that is
 * shared with anyone gives null (crew names, phones and IDs never go in a shared folder); otherwise a shared folder is used as it is, never a
 * "(private)" twin. Archives is never used when it is shared. */
function dlFolder_(S, kind, o) {
  S = S || Core.settingsMap(dbRead_(['Settings'])); o = o || {};
  if (!Core.dlOn(S)) return null;
  var main = driveMainFolder_(S); if (!main || backupsShared_(main)) return null;
  var to = Core.dlHome(kind, { group: o.group, sub: o.sub, venue: o.venue, year: o.year, active: S['Active School Year'] }); if (!to) return null;
  var f = main;
  for (var i = 0; i < to.length; i++) { f = mediaPath_(f, [to[i]]); if ((o['private'] || to[0] === 'Archives') && backupsShared_(f)) return null; }
  return { folder: f, where: mediaWhere_(main, to), path: to, main: main };
}
/** Q-052: dlFolder_'s folder, then the app's named folder in it (Logos, Inventory, Drop Off…), found or made. */
function dlNamed_(S, kind, name, o) {
  var d = dlFolder_(S, kind, o); if (!d) return null;
  var f = driveChild_(d.folder, name);
  if (o && o['private'] && backupsShared_(f)) return null;
  return { folder: f, where: d.where + ' › ' + name, main: d.main };
}

/** Q-046: the folder names from inside PiRaiders (main) down to a file's folder, by its first parent; null when it isn't inside PiRaiders. */
function dlPathOf_(f, main) {
  var out = [], p = mediaParent_(f), mainId = String(main.getId());
  for (var i = 0; p && i < 12; i++) {
    if (String(p.getId()) === mainId) return out;
    out.unshift(String(p.getName())); p = mediaParent_(p);
  }
  return null;
}
var DL_RETIRE_MAX_ = 20;
/** Q-046 (Q-027 row 3, his chat Dec 2: "mark a file retired any time. Including when I'm importing a new file for a sponsor that already has
 * one it should ask if I want to retire the old one"). Retire moves a file that sits anywhere in Persistent Library (never Current year,
 * Archives or AppData, never one already retired) into Persistent Library › Retired › <Active School Year>. A move keeps the file's id and
 * link, so every game and button that uses it still opens it; the Sheet is not touched. Drive only, no lock.
 * p = { check: [ids] } → { on, ids: [those that can be retired], where } (read only);
 *     { ids: [ids] } → { done: [{ id, name, from }], failed: [{ id, name, message }], where };
 *     { undo: [{ id, from }] } (Undo) → { back: n }: each file still in Retired goes back to its folder, if that folder is still in Persistent Library.
 * At most DL_RETIRE_MAX_ files a call. With the four-folder layout off there is no Persistent Library: { on: false } / an error. */
function apiDriveRetire(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), main = Core.dlOn(S) ? driveMainFolder_(S) : null, year = String(S['Active School Year'] || '');
  var ok = function (id) { return /^[A-Za-z0-9_-]{10,}$/.test(String(id || '')); };
  var file = function (id) { try { var f = DriveApp.getFileById(String(id)); return importsTrashed_(f) ? null : f; } catch (e) { return null; } };
  var pathOf = function (f) { return main && f ? dlPathOf_(f, main) : null; };
  var where = Core.dlWhere(Core.dlHome('retired', { year: year }) || [], main ? main.getName() : '');
  if (p.check) {
    if (!main) return { on: false, ids: [], where: '' };
    return { on: true, where: where, ids: (p.check || []).slice(0, DL_RETIRE_MAX_).filter(function (id) { return ok(id) && Core.dlRetirable(pathOf(file(id))); }).map(String) };
  }
  if (!main) throw new Error('Retire works once your Drive folder is reorganized into the four folders (Settings › General › Backup and move › Reorganize the Drive folder…).');
  if (p.undo) {
    var back = 0;
    (p.undo || []).slice(0, DL_RETIRE_MAX_).forEach(function (j) {
      j = j || {}; if (!ok(j.id) || !ok(j.from)) return;
      var f = file(j.id); if (!f || !Core.dlRetired(pathOf(f))) return;
      var to; try { to = DriveApp.getFolderById(String(j.from)); } catch (e) { return; }
      if (importsTrashed_(to)) return;
      var tp = dlPathOf_(to, main); if (!tp || !Core.dlRetirable(tp.concat([String(to.getName())]))) return;
      try { f.moveTo(to); back++; } catch (e) { console.warn('Retire: a file wasn’t moved back (' + e.message + ')'); }
    });
    return { back: back };
  }
  var dest = dlFolder_(S, 'retired', { year: year });
  if (!dest) throw new Error('There’s no school year set, or your PiRaiders folder is shared, so the app has no Retired folder to move it into.');
  var done = [], failed = [], seen = {};
  (p.ids || []).slice(0, DL_RETIRE_MAX_).forEach(function (id) {
    id = String(id || ''); if (seen[id]) return; seen[id] = 1;  // bug-check: an id sent twice moves once and is reported once
    var f = ok(id) ? file(id) : null, name = '';
    if (!f) { failed.push({ id: id, name: '', message: 'That file can’t be opened (deleted, or not shared with you).' }); return; }
    try { name = String(f.getName()); } catch (e) { name = ''; }
    var path = pathOf(f);
    if (Core.dlRetired(path)) { failed.push({ id: id, name: name, message: 'It’s retired already.' }); return; }
    if (!Core.dlRetirable(path)) { failed.push({ id: id, name: name, message: 'It isn’t in Persistent Library, so it isn’t retired: only Persistent Library files are.' }); return; }
    var from = mediaParent_(f);
    try { f.moveTo(dest.folder); done.push({ id: id, name: name, from: from ? String(from.getId()) : '' }); }
    catch (e) { failed.push({ id: id, name: name, message: 'Google didn’t move it (' + e.message + ').' }); }
  });
  return { done: done, failed: failed, where: dest.where };
}

/** One item, as the check screen shows it. */
function driveRow_(it, me, main, years) {
  var row = { id: it.id, type: it.type, what: it.what, year: it.year, name: '', from: '', fromId: '', status: 'move', reason: '' };
  row.to = it.year ? 'PiRaiders › ' + it.year : 'PiRaiders';
  var f;
  try { f = it.type === 'folder' ? DriveApp.getFolderById(it.id) : DriveApp.getFileById(it.id); }
  catch (e) { row.status = 'stays'; row.reason = 'Can’t be opened (deleted, or not shared with you)'; return row; }
  try { row.name = String(f.getName()); } catch (e) { row.name = ''; }
  if (importsTrashed_(f)) { row.status = 'stays'; row.reason = 'In the trash'; return row; }
  var owner = ''; try { var o = f.getOwner(); owner = o ? String(o.getEmail()).toLowerCase().trim() : ''; } catch (e) { owner = ''; }
  try { var ps = f.getParents(); if (ps && ps.hasNext()) { var p = ps.next(); row.fromId = String(p.getId()); row.from = String(p.getName()); } } catch (e) { row.fromId = ''; }
  if (!owner) { row.status = 'stays'; row.reason = 'In a shared drive'; return row; }
  try { if (row.fromId && it.type) { var par = DriveApp.getFolderById(row.fromId); if (backupsShared_(par)) row.warn = 'Its folder (' + row.from + ') is shared: anyone who sees it through that folder loses access after the move. Its own sharing stays.'; } } catch (e) { /* My Drive's top: never shared */ }
  if (me && owner !== me) { row.status = 'stays'; row.reason = 'Not yours (owned by someone else)'; return row; }
  var target = main ? (it.year ? years[it.year] : String(main.getId())) : '';
  if (target && row.fromId === target) { row.status = 'there'; row.reason = 'Already there'; }
  return row;
}
/** Everything the tidy-up looks after: the workbook, the three PiRaiders folders, and what the Sheet links (Core.driveItems). */
function drivePlanRows_(db, S, main) {
  var me = importsMe_(), items = [{ id: dbSs_().getId(), type: 'file', what: 'This workbook (its Apps Script is inside it)', year: '' }];
  ['PiRaiders Updates', IMPORTS_FOLDER, BACKUPS_FOLDER, Core.EXPORTS_LOOSE, Core.EVENT_FILES_LOOSE].forEach(function (n) {  // 2.38.0: PiRaiders Event files too  // 2.33.0: PiRaiders Exports (made before the tidy-up) moves in too
    var it = DriveApp.getFoldersByName(n);
    while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f) && importsOwned_(f, me)) { items.push({ id: String(f.getId()), type: 'folder', what: n + (n === 'PiRaiders Updates' ? ' (keeps its name: the starter finds it by name)' : ''), year: '' }); break; } }
  });
  var mainId = main ? String(main.getId()) : '';
  items = items.concat(Core.driveItems(db, S)).filter(function (x, i, a) { return x.id !== mainId && a.map(function (y) { return y.id; }).indexOf(x.id) === i; });
  items.forEach(function (x) { if (x.pcf) { try { x.year = Core.pcfYearOf(DriveApp.getFolderById(x.id).getName(), S); } catch (e) { /* stays Active School Year */ } } });  // last spring's PCF folder stays in its own year
  var years = {};
  if (main) items.forEach(function (x) { if (x.year && !years[x.year]) { var yi = main.getFoldersByName(x.year); while (yi.hasNext()) { var y = yi.next(); if (!importsTrashed_(y)) { years[x.year] = String(y.getId()); break; } } } });
  return items.map(function (it) { return driveRow_(it, me, main, years); });
}
function driveSummary_(S) {
  var main = driveMainFolder_(S), rec = Core.driveUndoRead(S);
  return { main: main ? { id: String(main.getId()), name: String(main.getName()), url: String(main.getUrl()), shared: backupsShared_(main) } : null, folderName: String(S['Program Name'] || 'PiRaiders'), undo: rec ? { at: rec.at, count: rec.items.length } : null };
}
/** The check screen: each item, where it is, where it goes. Changes nothing. */
function apiDrivePlan() {
  ownerOnly_();
  var db = dbReadAll_(), S = Core.settingsMap(db), main = driveMainFolder_(S);
  return Object.assign(driveSummary_(S), { rows: drivePlanRows_(db, S, main).map(function (r) { delete r.fromId; return r; }) });
}
/** Move what the check screen had ticked (p.skip = ids you unticked). Makes the PiRaiders folder (or uses a folder of that
 * name you already have at the top of My Drive, decision 941) and the year folders it needs. Keeps the old places for Restore. */
function apiDriveMove(p) {
  ownerOnly_(); p = p || {};
  var started = Date.now(), skip = {}; (p.skip || []).forEach(function (id) { skip[String(id)] = 1; });
  var db = dbReadAll_(), S = Core.settingsMap(db), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders'), me = importsMe_();
  if (!main) {
    var root = DriveApp.getRootFolder(), it = root.getFoldersByName ? root.getFoldersByName(name) : DriveApp.getFoldersByName(name);
    while (!main && it.hasNext()) { var f = it.next(); if (!importsTrashed_(f) && importsOwned_(f, me) && !backupsShared_(f)) main = f; }  // bug-check: never adopt a shared folder (the workbook and Backups hold students' details)
    if (!main) main = DriveApp.createFolder(name);
  }
  if (backupsShared_(main)) throw new Error('Your ' + name + ' folder is shared, and the workbook and PiRaiders Backups hold students\' details. Stop sharing it in Drive (or clear Settings › PiRaiders Folder ID to start a new one), then try again.');
  var rows = drivePlanRows_(db, S, main), moved = [], failed = [], left = 0, years = {};
  var todo = rows.filter(function (r) { return r.status === 'move' && !skip[r.id]; });
  // Bug-check: the Restore record (old places) is saved first, so a busy Sheet or a stopped run never loses it. Restoring
  // an item that didn't move leaves it where it is.
  var lock = dbLock_(60000);
  try {
    var d = dbReadAll_(), old = Core.driveUndoRead(Core.settingsMap(d)), items = old ? old.items.slice() : [], have = {};
    items.forEach(function (x) { have[x[0]] = 1; });
    todo.forEach(function (r) { if (!have[r.id]) items.push([r.id, r.type, r.fromId]); });  // Restore returns each item to where it was before the first tidy-up
    dbSetting_(d, Core.DRIVE_MAIN_KEY, String(main.getId()));
    dbSetting_(d, Core.DRIVE_UNDO_KEY, items.length ? JSON.stringify({ at: dbNow_().slice(0, 16), items: items }) : '');
    dbBumpRevision_(d); dbWrite_(d, ['Settings']);
    db = d;
  } finally { lock.releaseLock(); }
  todo.forEach(function (r) {
    if (Date.now() - started > 4.5 * 60 * 1000) { left++; return; }
    try {
      var to = r.year ? (years[r.year] = years[r.year] || driveYearFolder_(main, r.year)) : main;
      var obj = r.type === 'folder' ? DriveApp.getFolderById(r.id) : DriveApp.getFileById(r.id);
      obj.moveTo(to);
      moved.push([r.id, r.type, r.fromId]);
    } catch (e) { failed.push(r.what + ' (' + String(e && e.message || e).slice(0, 80) + ')'); }
  });
  var msg = moved.length ? 'Moved ' + moved.length + ' item' + (moved.length > 1 ? 's' : '') + ' into ' + name + '. Links, sharing and answers are unchanged.' : 'Nothing needed moving.';
  if (failed.length) msg += ' Not moved: ' + failed.join('; ') + '.';
  if (left) msg += ' ' + left + ' more to go: run it again to finish.';
  return Object.assign(viewFor_(dbReadAll_(), p.year || ''), driveSummary_(Core.settingsMap(db)), { moved: moved.length, failed: failed.length, left: left, message: msg });
}
/** Restore: every item the tidy-up moved goes back to its old folder (decision 925). The PiRaiders folder stays (never
 * deleted) but new files stop landing in it. */
function apiDriveUndo(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), rec = Core.driveUndoRead(S);
  if (!rec) throw new Error('There is nothing to restore.');
  var back = 0, failed = [], keep = [], main = driveMainFolder_(S);
  rec.items.forEach(function (x) {
    var obj;
    try { obj = x[1] === 'folder' ? DriveApp.getFolderById(x[0]) : DriveApp.getFileById(x[0]); }
    catch (e) { return; }  // bug-check: deleted for good: nothing to put back, off the list
    try {
      var to = null;
      if (x[2]) { try { to = DriveApp.getFolderById(x[2]); if (importsTrashed_(to)) to = null; } catch (e) { to = null; } }  // bug-check: its old folder is gone or in the trash: the top of My Drive
      obj.moveTo(to || DriveApp.getRootFolder());
      back++;
    } catch (e) { failed.push(String(e && e.message || e).slice(0, 80)); keep.push(x); }
  });
  var lock = dbLock_(60000), d;
  try {
    d = dbReadAll_();
    dbSetting_(d, Core.DRIVE_UNDO_KEY, keep.length ? JSON.stringify({ at: rec.at, items: keep }) : '');  // what failed stays for another Restore
    if (!keep.length) dbSetting_(d, Core.DRIVE_MAIN_KEY, '');
    dbBumpRevision_(d); dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
  var inside = 0; try { if (main) { var fi = main.getFiles ? main.getFiles() : null, fo = main.getFolders ? main.getFolders() : null; while (fi && fi.hasNext()) { fi.next(); inside++; } while (fo && fo.hasNext()) { fo.next(); inside++; } } } catch (e) { inside = 0; }
  var name = String(S['Program Name'] || 'PiRaiders');
  return Object.assign(viewFor_(dbReadAll_(), p.year || ''), driveSummary_(Core.settingsMap(d)), { failed: failed.length, message: 'Restored ' + back + ' item' + (back === 1 ? '' : 's') + ' to where ' + (back === 1 ? 'it was' : 'they were') + '.' +
    (failed.length ? ' ' + failed.length + ' couldn’t be moved (' + failed[0] + '); press Restore again to retry.' : '') +
    (inside ? ' The ' + name + ' folder stays and still holds ' + inside + ' item' + (inside === 1 ? '' : 's') + ' made after the tidy-up (forms, year folders): don’t delete it.' : ' The empty ' + name + ' folder stays; you can delete it.') });
}

/** 2.34.0 (decision 996, your note on 986): the PCF folder belongs in the PiRaiders folder.
 *  { make: true }  a new folder "PCF 2027" at the top of PiRaiders (beside the workbook before there is one); returns its link.
 *  { id }          is that folder inside PiRaiders?   { id, move: true }  move it to the top of PiRaiders (never renamed). */
function apiPcfFolder(o) {
  ownerOnly_(); o = o || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), main = driveMainFolder_(S), ok = main && !backupsShared_(main);
  if (o.make) {
    // 2.35.0 (your note on 1020): inside its school year's folder, PiRaiders › 2026-2027.
    var name = Core.pcfFolderName(S), year = String(S['Active School Year'] || ''), parent = ok && !Core.dlOn(S) ? (year ? driveYearFolder_(main, year) : main) : null, where = ok ? main.getName() + (year ? ' › ' + year : '') : 'the workbook’s folder';
    var dlp = dlFolder_(S, 'pcf', { year: year, 'private': true });  // Q-052: Current year › Hiring, never a shared folder
    if (dlp) { parent = dlp.folder; where = dlp.where; } else if (Core.dlOn(S) && ok) { parent = null; ok = false; where = 'the workbook’s folder'; }  // never a year folder beside the layout
    if (parent && backupsShared_(parent)) { parent = null; ok = false; where = 'the workbook’s folder'; }  // bug-check: a shared year folder is no place for it either
    if (!parent) { try { var ps = DriveApp.getFileById(dbSs_().getId()).getParents(); parent = ps.hasNext() ? ps.next() : DriveApp.getRootFolder(); } catch (e) { parent = DriveApp.getRootFolder(); } }
    // bug-check: the PCF folder will hold phones and student IDs (the new hire CSV): never inside a shared folder.
    if (!ok && (backupsShared_(parent) || (main && String(parent.getId()) === String(main.getId())))) { parent = DriveApp.getRootFolder(); where = 'My Drive'; }
    var made = driveChild_(parent, name);
    return { id: made.getId(), url: made.getUrl(), name: made.getName(), where: where };
  }
  var id = Core.driveFolderId(o.move ? S['Hiring PCF Folder'] : (o.id || S['Hiring PCF Folder']));  // bug-check: Move only ever moves your saved PCF folder
  if (!id) return { none: true };
  var f; try { f = DriveApp.getFolderById(id); } catch (e) { return { missing: true, message: 'That folder can’t be opened. Check the link.' }; }
  // verification: its year comes from its name (PCF 2027 → 2026-2027), and a status check never makes the year folder
  var yr0 = Core.pcfYearOf(f.getName(), S), yf = ok && yr0 ? driveYearFind_(main, yr0) : (ok ? main : null), dlPath = null;
  if (ok && Core.dlOn(S)) {  // Q-052: its place is Current year › Hiring (Archives › <year> › Hiring for an older one): found for a look, made for Move
    dlPath = Core.dlHome('pcf', { year: yr0, active: S['Active School Year'] });
    var dlf = o.move ? dlFolder_(S, 'pcf', { year: yr0, 'private': true }) : null;
    yf = dlf ? dlf.folder : dlFind_(S, dlPath);
  } else if (o.move && ok && yr0 && !yf) yf = driveYearFolder_(main, yr0);
  var inside = !!ok && pcfInside_(f, main), inYear = !!yf && pcfInside_(f, yf);  // anywhere inside PiRaiders › <year> counts
  // bug-check: only a folder you own, not shared, not in the trash, and not PiRaiders itself or a folder around it (as the tidy-up refuses).
  var why = '';
  if (o.move && ok && !inYear) {
    var own = ''; try { own = String(f.getOwner() ? f.getOwner().getEmail() : '').toLowerCase(); } catch (e) { own = ''; }
    if (own && importsMe_() && own !== importsMe_()) why = 'It belongs to someone else, so it stays where it is.';
    else if (importsTrashed_(f)) why = 'It’s in the trash.';
    else if (String(f.getId()) === String(main.getId()) || pcfInside_(main, f)) why = 'It holds your PiRaiders folder, so it stays where it is.';
    else if (yf && (String(f.getId()) === String(yf.getId()) || pcfInside_(yf, f))) why = 'It’s the ' + yr0 + ' folder itself, so it stays where it is. Make a PCF folder instead.';
    else if (backupsShared_(f)) why = 'It’s shared with other people, so it stays where it is. Make a new PCF folder instead.';
    else if (backupsShared_(yf)) why = 'The ' + (yr0 || 'PiRaiders') + ' folder is shared, so it stays where it is.';
    else { f.moveTo(yf); inside = true; inYear = true; }  // 2.35.0: into its school year's folder
  }
  return { id: id, inside: inYear, anywhere: inside, year: yr0, hasMain: !!ok, name: f.getName(), main: ok ? (dlPath ? Core.dlWhere(dlPath, main.getName()) : main.getName() + (yr0 ? ' › ' + yr0 : '')) : '', moved: !!o.move && inYear && !why, why: why };
}
/** Whether a folder sits anywhere inside another (up to 6 levels). */
function pcfInside_(f, main) {
  var want = String(main.getId()), seen = 0, cur = [f];
  while (cur.length && seen < 6) {
    var next = [];
    for (var i = 0; i < cur.length; i++) { var ps = cur[i].getParents(); while (ps.hasNext()) { var p = ps.next(); if (String(p.getId()) === want) return true; next.push(p); } }
    cur = next; seen++;
  }
  return false;
}

/* ------------------------------------------------------------------ 2.37.0 (R-47, decisions 1054–1059): agreement copies
 * Independent › Students › Agreement signed › Attach… / Link…: the copy goes in PiRaiders › Independent agreements, a folder
 * never shared with anyone (like the PCF folder, decision 1025: if the PiRaiders folder is shared, it goes in My Drive). The page
 * gets the file's id and name only; the link is an unsaved change it saves. Remove only takes the link off: nothing here deletes.
 */
function agreementsFolder_(S) {
  var main = driveMainFolder_(S), root = DriveApp.getRootFolder(), useMain = !!main && !backupsShared_(main);
  // bug-check: whichever folder is picked must itself be unshared: PiRaiders › Independent agreements, else My Drive › Independent agreements,
  // else My Drive › Independent agreements (private). A folder of that name you shared by hand is passed over, never used.
  var dla = dlFolder_(S, 'agreements', { 'private': true });  // Q-052: Current year › Independent › Independent agreements
  var tries = (dla ? [[dla.folder, Core.AGREE_FOLDER, dla.where]] : useMain && !Core.dlOn(S) ? [[main, Core.AGREE_FOLDER, main.getName()]] : []).concat([[root, Core.AGREE_FOLDER, 'My Drive'], [root, Core.AGREE_FOLDER + ' (private)', 'My Drive']]);
  for (var i = 0; i < tries.length; i++) {
    var it = tries[i][0].getFoldersByName(tries[i][1]), f = null;
    while (it.hasNext()) { var c = it.next(); if (!importsTrashed_(c) && !backupsShared_(c)) { f = c; break; } }
    var taken = false; it = tries[i][0].getFoldersByName(tries[i][1]); while (it.hasNext()) { var c2 = it.next(); if (!importsTrashed_(c2)) taken = true; }
    if (!f && !taken) f = tries[i][0].createFolder(tries[i][1]);
    if (f) return { folder: f, where: tries[i][2] + ' › ' + tries[i][1] };
  }
  return null;
}
var AGREE_NO_FOLDER_ = 'Every folder named Independent agreements in your Drive is shared with someone, so the copy wasn’t saved. Stop sharing one, or rename it.';
/** p: { student, mime, data (base64) } for a file from this computer, or { student, url } for a Drive file. → { id, name, where, moved, copied, shared } or { message }. */
function apiAgreementSave(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Students']), S = Core.settingsMap(db);
  var row = (db.Students || []).filter(function (r) { return String(r['Student Key']) === String(p.student || ''); })[0];
  if (!row) return { message: 'That student isn’t on the roster.' };
  var st = { firstName: String(row['First Name'] || ''), last: String(row['Last Name'] || ''), name: String(row['Scheduling Name'] || '') };
  if (p.data) {
    var ext = Core.AGREE_MIMES[String(p.mime || '')]; if (!ext) return { message: 'Attach a PDF or a photo (JPG, PNG, HEIC).' };
    var bytes = Utilities.base64Decode(String(p.data));
    if (!bytes.length) return { message: 'That file is empty.' };
    if (bytes.length > Core.AGREE_MAX) return { message: 'That file is over 10 MB. Scan it smaller or save it as a PDF.' };
    var place = agreementsFolder_(S); if (!place) return { message: AGREE_NO_FOLDER_ };
    var file = place.folder.createFile(Utilities.newBlob(bytes, String(p.mime), Core.agreementFileName(st, ext)));
    return { id: file.getId(), name: file.getName(), where: place.where };
  }
  var id = Core.driveFileId(p.url); if (!id) return { message: 'That isn’t a Google Drive file link.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { message: 'That file can’t be opened. Check the link, and that it’s shared with you.' }; }
  if (importsTrashed_(f)) return { message: 'That file is in the trash.' };
  // bug-check: only a PDF or a photo, never the workbook or another of the app's files (a form, a sheet, a roster export).
  try { if (String(f.getId()) === String(dbSs_().getId())) return { message: 'That’s your PiRaiders workbook, not an agreement.' }; } catch (e) { /* no workbook here */ }
  var mime = ''; try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
  if (!Core.AGREE_MIMES[mime]) return { message: 'Link a PDF or a photo of the signed agreement (that file is ' + (mime ? 'a different kind of file' : 'one the app can’t tell') + ').' };
  try { if (f.getSize() > Core.AGREE_MAX) return { message: 'That file is over 10 MB. Scan it smaller or save it as a PDF.' }; } catch (e) { /* size unknown */ }
  var pl = agreementsFolder_(S); if (!pl) return { message: AGREE_NO_FOLDER_ };
  // Yours and private: moved in. Someone else's, or one shared with other people: a private copy, the original stays put (decisions 1056, 1066).
  var mine = importsOwned_(f, importsMe_()), shared = backupsShared_(f), copied = false, moved = false;
  if (mine && !shared) { if (!backupsInside_(f, pl.folder)) { f.moveTo(pl.folder); moved = true; } }
  else { f = f.makeCopy(f.getName(), pl.folder); copied = true; }
  return { id: f.getId(), name: f.getName(), where: pl.where, moved: moved, copied: copied, wasShared: shared };
}

/* ---- 2.38.0 (R-34, decisions 1069–1081): files on events. The page keeps the Event Files row; the server only puts a file you attach in
 * Drive, reads a linked Drive file's title and says who can open a file. It never moves, copies, shares or trashes a file you link (1072, 1078). */
/** PiRaiders › <year> › Event files; before the tidy-up (or while PiRaiders is shared): PiRaiders Event files › <year> beside the workbook (1071). */
function eventFilesFolder_(year, S) {
  year = String(year || '');
  var main = driveMainFolder_(S);
  if (Core.dlOn(S || Core.settingsMap(dbRead_(['Settings'])))) {  // Q-052: no year folder: Current year › Event files (Archives › <year> for an older year), never shared
    var dl = dlNamed_(S, 'year-loose', Core.EVENT_FILES_FOLDER, { year: year, 'private': true });
    if (dl) return { folder: dl.folder, where: dl.where };
    main = null;  // shared on the way: the private place beside the workbook, as before
  }
  if (main && !backupsShared_(main)) {
    var y = year ? driveYearFolder_(main, year) : main;
    if (!backupsShared_(y)) return { folder: drivePrivateChild_(y, Core.EVENT_FILES_FOLDER), where: main.getName() + ' › ' + (year ? year + ' › ' : '') + Core.EVENT_FILES_FOLDER };  // verification: never a shared year folder either
  }
  var base; try { var ps = DriveApp.getFileById(dbSs_().getId()).getParents(); base = ps.hasNext() ? ps.next() : DriveApp.getRootFolder(); } catch (e) { base = DriveApp.getRootFolder(); }
  if (main && eventFilesUnder_(base, main)) base = DriveApp.getRootFolder();  // the workbook sits somewhere in the shared PiRaiders folder: My Drive's top instead
  var top = drivePrivateChild_(base, Core.EVENT_FILES_LOOSE);
  return { folder: year ? drivePrivateChild_(top, year) : top, where: Core.EVENT_FILES_LOOSE + (year ? ' › ' + year : '') };
}
/** bug-check: never link or share the app's own files: the workbook, and anything in PiRaiders Backups, Imports, Exports, Updates or an agreements
 * folder (up to three folders up). Returns '' when it may be used, else why not. */
function eventFileRefuse_(f, cache) {
  var fid = ''; try { fid = String(f.getId()); } catch (e) { fid = ''; }
  if (cache && fid && cache[fid] !== undefined) return cache[fid];
  var NEVER = [BACKUPS_FOLDER, IMPORTS_FOLDER, 'PiRaiders Updates', Core.AGREE_FOLDER, Core.AGREE_FOLDER + ' (private)', Core.EXPORTS_LOOSE];  // inside: top-level code may use only Schema and Core
  var db0 = cache && cache[' db']; if (!db0) { try { db0 = dbRead_(['Settings', 'Forms', 'School Years']); } catch (e) { db0 = {}; } if (cache) cache[' db'] = db0; }
  var S = Core.settingsMap(db0);
  var pcf = Core.driveFileId(S['Hiring PCF Folder'] || '') || String(S['Hiring PCF Folder'] || '').replace(/^.*\/folders\/([A-Za-z0-9_-]+).*$/, '$1');  // the hiring PCFs (verification)
  var out = '';
  try { if (fid === String(dbSs_().getId())) out = 'That’s your PiRaiders workbook. Link the run of show or script itself.'; } catch (e) { /* no workbook here */ }
  var mime = ''; try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
  if (!out && /google-apps\.(form|folder|script)$/.test(mime)) out = 'That’s a form, a folder or a script, not a file for an event.';
  if (!out && fid && Core.driveItems(db0, S).some(function (x) { return x.id === fid; })) out = 'That’s one of the app’s own files (a form, the sign-up sheet or an archive copy). Link the run of show or script itself.';  // 2.39.1 bug-check
  if (!out && /google-apps\.spreadsheet$/.test(mime)) {  // a response sheet the app made sits in PiRaiders or a year folder in it
    var mainId = Core.driveFolderId(S[Core.DRIVE_MAIN_KEY] || '');
    try { var pp = f.getParents(); while (pp.hasNext() && !out) { var q = pp.next(), qid = String(q.getId()); var up = null; try { var g = q.getParents(); up = g.hasNext() ? String(g.next().getId()) : null; } catch (e) { up = null; }
      if (mainId && (qid === mainId || (up === mainId && /^\d{4}-\d{4}$/.test(String(q.getName()))))) out = 'That sheet is one the app keeps in your PiRaiders folder (form answers or the sign-up sheet). Link the run of show or script itself.'; } } catch (e) { /* can't tell */ }
  }
  var level = [f], seen = 0;
  for (var d = 0; d < 4 && level.length && !out; d++) {
    var next = [];
    level.forEach(function (x) { try { var ps = x.getParents(); while (ps.hasNext() && seen < 30) { var p = ps.next(); seen++; var nm = String(p.getName()), pid = String(p.getId());
      var yearExports = false; if (nm === Core.EXPORTS_FOLDER) { try { var gp = p.getParents(); yearExports = gp.hasNext() && /^\d{4}-\d{4}$/.test(String(gp.next().getName())); } catch (e) { yearExports = false; } }  // PiRaiders › 2026-2027 › Exports, never a folder of yours called Exports
      if (NEVER.indexOf(nm) >= 0 || yearExports || (pcf && pid === pcf)) next.never = true; next.push(p); } } catch (e) { /* can't tell */ } });
    if (next.never) out = 'That file is one of the app’s own (backups, imports, exports, agreements or PCFs). Link the run of show or script itself.';
    level = next;
  }
  if (cache && fid) cache[fid] = out;
  return out;
}
/** Is folder inside (or the same as) main, up to eight folders up? */
function eventFilesUnder_(folder, main) {
  var f = folder, id = String(main.getId());
  for (var i = 0; f && i < 8; i++) { if (String(f.getId()) === id) return true; var ps; try { ps = f.getParents(); } catch (e) { return false; } f = ps.hasNext() ? ps.next() : null; }
  return false;
}
/** Who can open a file: 'private' (only you), 'people' (some people you added), 'school' (anyone at school), 'anyone', or '' (can't tell). */
function eventFileAccess_(f) {
  var a = ''; try { a = String(f.getSharingAccess()); } catch (e) { return ''; }
  if (/ANYONE/.test(a)) return 'anyone';
  if (/DOMAIN/.test(a)) return 'school';
  var n = 0; try { n = (f.getEditors ? f.getEditors().length : 0) + (f.getViewers ? f.getViewers().length : 0); } catch (e) { n = 0; }
  return n ? 'people' : 'private';
}
/** Attach (p.data base64 + p.mime) or link (p.url, a Drive file or Google Doc). p: { year, date, name (the event's, or "Every <type> event"), kind }.
 * Returns { id, name, url, where, access } or { message }. */
function apiEventFileSave(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings']));
  if (p.data !== undefined && p.data !== null && !p.url) {  // bug-check: an empty file is still an attach
    var ext = Core.fileExtFor(p.mime);
    if (!ext) return { message: 'Attach a PDF, Word, Excel, PowerPoint, text or CSV file, a photo, or an MP4 or MOV video.' };
    var bytes = Utilities.base64Decode(String(p.data));
    if (!bytes.length) return { message: 'That file is empty.' };
    if (bytes.length > Core.EVENT_FILE_MAX) return { message: 'That file is over 10 MB. Put it in Google Drive and use Link… instead.' };
    var place = null, yr = String(p.year || S['Active School Year'] || '');  // Q-052: the Event files place only when it's needed (never made beside the layout for nothing)
    if (mediaHome_(S, yr) || Core.dlOn(S)) {  // 2.82.0 (R-117, 2116): its place in your media folder  // Q-051: or the venue folders
      var adb = dbRead_(['Events', 'Sponsors']), erow = (adb.Events || []).filter(function (e) { return String(e['Event Key']) === String(p.event || ''); })[0];
      var spx = Core.sponsorList(adb).filter(function (x) { return x.key === String(p.sponsor || ''); })[0] || null, sps = { sponsors: Core.sponsorList(adb) };
      var aev = erow ? mediaEvent_(erow) : (p.date ? { date: String(p.date), name: String(p.name || ''), type: String(p.type || '') } : null);
      var mp = mediaPlace_(S, yr, Core.mediaAttachHome(sps, { name: String(p.own || p.fileName || ''), kind: p.kind, event: aev, sponsor: spx }), aev);
      if (mp) place = mp;
    }
    if (!place) place = eventFilesFolder_(yr, S);
    var file = place.folder.createFile(Utilities.newBlob(bytes, String(p.mime), Core.eventFileName({ date: p.date, name: p.name }, p.kind, ext, String(p.own || '').slice(0, 100))));
    return { id: file.getId(), name: file.getName(), url: String(file.getUrl() || ''), where: place.where, access: eventFileAccess_(file), mime: String(p.mime) };
  }
  if (/\/drive\/(u\/\d+\/)?folders\//.test(String(p.url || ''))) return { message: 'That’s a folder. Link a file inside it.' };
  var id = Core.driveFileId(p.url); if (!id || !/^https:\/\/(drive|docs)\.google\.com\//i.test(String(p.url || '').trim())) return { message: 'That isn’t a Google Drive or Google Docs link.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { message: 'That file can’t be opened. Check the link, and that it’s shared with you.' }; }
  if (importsTrashed_(f)) return { message: 'That file is in the trash.' };
  var no = eventFileRefuse_(f); if (no) return { message: no };
  var len = '', fid = String(f.getId());  // R-126: a linked video's length, when Drive has it
  if (Core.fileKind(p.kind) === 'Media') { try { len = Core.lengthFromMs(driveVideoLengths_([fid]).lengths[fid]); } catch (e) { len = ''; } }
  return { id: fid, name: String(f.getName() || ''), url: String(f.getUrl() || ''), access: eventFileAccess_(f), len: len, mime: String(f.getMimeType() || '') };  // Q-076: Add… in the Library checks the kind
}
// ADR: docs/adr/sponsor-add-ad.md
function apiSponsorAdRoute(p) {
  ownerOnly_(); p = p || {};
  var url = String(p.url || '').trim();
  if (/\/drive\/(u\/\d+\/)?folders\//.test(url)) return { message: 'That’s a folder. Link a file inside it.' };
  var id = Core.driveFileId(url); if (!id || !/^https:\/\/(drive|docs)\.google\.com\//i.test(url)) return { message: 'That isn’t a Google Drive link.' };
  var db = dbRead_(['Settings', 'Sponsors']), S = Core.settingsMap(db), yr = String(p.year || S['Active School Year'] || '');
  var sps = Core.sponsorList(db), sp = sps.filter(function (x) { return x.key === String(p.sponsor || ''); })[0];
  var given = Core.cleanText(Core.fileText(p.sponsorName)).slice(0, 100);
  if (!sp && given) sp = { key: String(p.sponsor || ''), name: given, kind: Core.SPONSOR_KINDS.indexOf(String(p.sponsorKind || '')) >= 0 ? String(p.sponsorKind) : Core.SPONSOR_KINDS[0] };
  if (!sp) return { message: 'That sponsor isn’t on the list any more.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { message: 'That file can’t be opened. Check the link, and that it’s shared with you.' }; }
  if (importsTrashed_(f)) return { message: 'That file is in the trash.' };
  var no = eventFileRefuse_(f); if (no) return { message: no };
  var mime = String(f.getMimeType() || ''), fid = String(f.getId()), was = String(f.getName() || '');
  if (!Core.sponsorAdPlaysAs(mime)) return { message: 'Link a video, a picture or a PDF. That file is ' + (mime ? 'a different kind of file.' : 'one the app can’t tell.') };
  var len = ''; if (/^video\//.test(mime)) { try { len = Core.lengthFromMs(driveVideoLengths_([fid]).lengths[fid]); } catch (e) { len = ''; } }
  var place = sponsorPlace_(S, sps, sp, yr), base = place.base, to = place.to;
  var mine = importsOwned_(f, importsMe_()), ext = (/\.[A-Za-z0-9]{2,5}$/.exec(was) || [''])[0];
  var nm = Core.cleanText(Core.fileText(p.name)).slice(0, 100), want = nm ? nm + ext : was;
  var out = { id: fid, name: was, url: String(f.getUrl() || ''), mime: mime, len: len, how: 'stay', where: '', mine: mine };
  if (base && to) {
    out.where = mediaWhere_(base, to);
    var at = base; for (var i = 0; at && i < to.length; i++) { var it = at.getFoldersByName(String(to[i])), got = null; while (it.hasNext() && !got) { var c = it.next(); if (!importsTrashed_(c)) got = c; } at = got; }
    var inside = false; if (at) { var ps = f.getParents(); while (ps.hasNext()) { if (String(ps.next().getId()) === String(at.getId())) inside = true; } }
    out.how = inside ? 'there' : mine ? 'move' : 'copy';
  }
  if (!p.go) return out;
  if (out.how === 'copy') { var cp = f.makeCopy(want, mediaPath_(base, to)); return Object.assign(out, { id: String(cp.getId()), name: String(cp.getName()), url: String(cp.getUrl() || '') }); }
  if (!mine) return out;
  if (out.how === 'move') f.moveTo(mediaPath_(base, to));
  if (want !== was) f.setName(want);
  out.name = String(f.getName()); return out;
}
function sponsorPlace_(S, sps, sp, yr) {
  var path = Core.mediaAttachHome({ sponsors: sps }, { kind: 'Media', sponsor: sp }), base = null, to = path;
  if (Core.dlOn(S)) { base = driveMainFolder_(S); to = Core.dlFromMedia(path, null, { year: yr, active: S['Active School Year'] }); if (base && backupsShared_(base)) base = null; }
  else base = mediaHome_(S, yr);
  return { base: base, to: to };
}
/** R-126: a video's length as Drive knows it (Google's Drive service, starter 3): videoMediaMetadata.durationMillis, read only. ids: Drive IDs
 * (a shortcut is followed to its file; at most DRIVE_LENGTHS_MAX). Returns { lengths: { id: ms }, notReady, notVideo, failed, off }: notReady = a
 * video Drive hasn't finished processing; off = Google's Drive service isn't there (an older starter). Nothing is changed in Drive. */
var DRIVE_LENGTHS_MAX = 60;
function driveVideoLengths_(ids) {
  var out = { lengths: {}, notReady: 0, notVideo: 0, failed: 0, off: false }, seen = {};
  if (typeof Drive === 'undefined' || !Drive || !Drive.Files || typeof Drive.Files.get !== 'function') { out.off = true; return out; }
  var ask = { fields: 'mimeType,shortcutDetails,videoMediaMetadata', supportsAllDrives: true };
  (ids || []).map(String).filter(function (id) { if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || seen[id]) return false; seen[id] = 1; return true; }).slice(0, DRIVE_LENGTHS_MAX).forEach(function (id) {
    try {
      var f = Drive.Files.get(id, ask) || {};
      if (String(f.mimeType || '') === 'application/vnd.google-apps.shortcut' && f.shortcutDetails && f.shortcutDetails.targetId) f = Drive.Files.get(String(f.shortcutDetails.targetId), ask) || {};
      if (!/^video\//.test(String(f.mimeType || ''))) { out.notVideo++; return; }
      var ms = Number(f.videoMediaMetadata && f.videoMediaMetadata.durationMillis);
      if (ms > 0) out.lengths[id] = ms; else out.notReady++;
    } catch (e) { out.failed++; }
  });
  return out;
}
/** R-94 part 1 (3489): a file's size and type as Drive knows them (imageMediaMetadata, videoMediaMetadata), read only, the way R-126 reads a
 * video's length. ids: Drive IDs (a shortcut followed; at most DRIVE_LENGTHS_MAX). Returns { info: { id: { mime, w, h } }, notReady, failed, off }:
 * notReady = a video Drive hasn't finished processing (no size yet: asked again next time). Nothing is downloaded or changed in Drive. */
function driveFileInfo_(ids) {
  var out = { info: {}, notReady: 0, failed: 0, off: false }, seen = {};
  if (typeof Drive === 'undefined' || !Drive || !Drive.Files || typeof Drive.Files.get !== 'function') { out.off = true; return out; }
  var ask = { fields: 'mimeType,shortcutDetails,imageMediaMetadata(width,height,rotation),videoMediaMetadata(width,height)', supportsAllDrives: true };
  (ids || []).map(String).filter(function (id) { if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || seen[id]) return false; seen[id] = 1; return true; }).slice(0, DRIVE_LENGTHS_MAX).forEach(function (id) {
    try {
      var f = Drive.Files.get(id, ask) || {};
      if (String(f.mimeType || '') === 'application/vnd.google-apps.shortcut' && f.shortcutDetails && f.shortcutDetails.targetId) f = Drive.Files.get(String(f.shortcutDetails.targetId), ask) || {};
      var mime = String(f.mimeType || ''); if (!mime) { out.failed++; return; }
      var m = /^image\//.test(mime) ? f.imageMediaMetadata : /^video\//.test(mime) ? f.videoMediaMetadata : null, w = Number(m && m.width) || 0, h = Number(m && m.height) || 0;
      if (m && (Number(m.rotation) === 1 || Number(m.rotation) === 3)) { var t = w; w = h; h = t; }  // a phone picture taken sideways shows turned
      if (/^(video|image)\//.test(mime) && !(w > 0 && h > 0)) { out.notReady++; return; }  // bug-check: a picture Drive hasn't measured yet is "not read yet", never "ready"
      out.info[id] = { mime: mime, w: w, h: h };
    } catch (e) { out.failed++; }
  });
  return out;
}
/** R-94 part 1: the board check's sizes. p: { files: [File Key], buttons: [Button Key] }: board buttons (Event Files of Kind Board) and recurring
 * buttons (Board Buttons) whose Picture Info is blank. Drive is asked outside the lock; inside it only a still-blank Picture Info of a row whose
 * Drive ID didn't change is written (no other cell, no Data Revision: an open page patches its own copy, as App URL Seen does).
 * Returns { files: { key: value }, buttons: { key: value }, notReady, failed, off }. */
function apiBoardSizes(p) {
  ownerOnly_(); p = p || {};
  var fk = {}, bk = {}; (p.files || []).slice(0, DRIVE_LENGTHS_MAX).forEach(function (k) { fk[String(k)] = 1; }); (p.buttons || []).slice(0, DRIVE_LENGTHS_MAX).forEach(function (k) { bk[String(k)] = 1; });
  var out = { files: {}, buttons: {}, notReady: 0, failed: 0, off: false };
  var db = dbRead_(['Event Files', 'Board Buttons']), want = [];
  var pick = function (rows, keyCol, keys, board) {
    return (rows || []).filter(function (r) { return keys[String(r[keyCol])] && (!board || Core.fileKind(r.Kind) === 'Board') && !String(r['Picture Info'] || '') && String(r['Drive ID'] || ''); });
  };
  var fr = pick(db['Event Files'], 'File Key', fk, true), br = pick(db['Board Buttons'], 'Button Key', bk, false);
  fr.concat(br).forEach(function (r) { var id = String(r['Drive ID']); if (want.indexOf(id) < 0) want.push(id); });
  if (!want.length) return out;
  var got = driveFileInfo_(want); out.notReady = got.notReady; out.failed = got.failed; out.off = got.off;
  if (!Object.keys(got.info).length) return out;
  var lock = dbLock_();
  try {
    var d = dbRead_(['Event Files', 'Board Buttons']), touched = [];
    [['Event Files', 'File Key', fk, true, out.files], ['Board Buttons', 'Button Key', bk, false, out.buttons]].forEach(function (t) {
      pick(d[t[0]], t[1], t[2], t[3]).forEach(function (r) {
        var info = got.info[String(r['Drive ID'])], v = info ? Core.picInfoValue(info) : ''; if (!v) return;
        r['Picture Info'] = v; t[4][String(r[t[1]])] = v; if (touched.indexOf(t[0]) < 0) touched.push(t[0]);
      });
    });
    if (touched.length) dbWrite_(d, touched);
  } finally { lock.releaseLock(); }
  return out;
}
/* R-94 part 2a (decision 3493): Download for the board. One zip of everything on an event's board (or one button), the files named in play
 * order ("01 Senior night 01.png", Core.boardZipList), saved in the event's folder for loading on the Daktronics computer. Apps Script holds at
 * most 50 MB in one file, so a zip over BOARD_ZIP_MAX_ is split into parts, and a single file over it is left out with its Drive link.
 * Reads the files; changes none of them; an older zip of the same name in that folder goes to Drive's trash (it's the app's own). */
var BOARD_ZIP_MAX_ = 45 * 1024 * 1024;
/** Where the zip goes: the event's folder in your media folder, else its Event files folder (as Slides to pictures does). */
function boardZipFolder_(ev, S, year) {
  var mev = mediaEvent_(ev), mplace = mediaPlace_(S, year, [Core.mediaVenue(mev), 'Events', Core.gameFolderName(mev)], mev);  // Q-051: the venue's Graphics when Drive Layout is on
  return mplace || gameFolder_({ date: String(ev['Event Date'] || ''), name: String(ev['Event Name'] || '') }, year, S);
}
/** p: { event, button? (a button's key), system? (only what that playback system loads) } or { sport (a sport's id: its set, Q-014) } or { logos (a board's key: its logos, Q-043) }.
 * or { allLogos: true } (every school's logo by its Shorthand).
 * → { parts: [{ name, id, url (downloads it), open (Drive) }], files, skipped: [{ name, why, url? }], where } (logos: also notes: [{ name, why }]). */
function apiBoardZip(p) {
  ownerOnly_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || '');
  var M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  if (p.allLogos) return boardLogoZip_(M, S, year, '', Core.schoolLogoZipList(M));  // Library › Schools › Download all logos
  if (p.logos) return boardLogoZip_(M, S, year, String(p.logos));  // Q-043: Download for the board › Logos
  var sp = p.sport ? Core.boardSportById(M, p.sport) : null, ev = null, w = null, b = null, list;  // Q-014: a sport's set (the Media Router)
  if (p.sport) {
    if (!sp) throw new Error('That sport isn’t in the Media Router any more. Save, then try again.');
    list = Core.boardSetZipList(sp);
  } else {
    ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;
    if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
    w = p.system ? Core.playbackLoadWork(M, ev, String(p.system)) : Core.boardWork(M, ev);  // Q-172 step 2: from the Media Router, only what that system loads
    if (!w) throw new Error('That playback system doesn’t load this game any more. Save, then try again.');
    b = p.button ? w.buttons.filter(function (x) { return x.key === String(p.button) || x.keys.indexOf(String(p.button)) >= 0; })[0] : null;
    if (p.button && !b) throw new Error('That media isn’t on the event any more. Save, then try again.');
    list = Core.boardZipList(w, b ? b.key : '');
  }
  var skipped = list.skipped.slice(), items = [];
  list.files.forEach(function (x) {
    var f; try { f = DriveApp.getFileById(x.driveId); } catch (e) { skipped.push({ name: x.name, why: 'can’t be opened (deleted, or no longer shared with you)' }); return; }
    if (importsTrashed_(f)) { skipped.push({ name: x.name, why: 'in Drive’s trash' }); return; }
    if (/^application\/vnd\.google-apps\./.test(String(f.getMimeType() || ''))) { skipped.push({ name: x.name, why: 'a Google file (Docs, Sheets or Slides): the display needs a picture or a video' }); return; }  // bug-check: getBlob would turn it into a PDF
    var n = Number(f.getSize()) || 0;
    if (n > BOARD_ZIP_MAX_) { var u = ''; try { u = String(f.getUrl() || ''); } catch (e) { u = ''; } skipped.push({ name: x.name, why: 'too big to zip (' + Math.round(n / 1048576) + ' MB): download it from Drive' + (x.steady ? ' and save it as ' + x.name : ''), url: u }); return; }  // Q-022: a hype video's steady name
    items.push({ name: x.name, size: n, blob: function () { return f.getBlob().setName(x.name); } });
  });
  if (!items.length) throw new Error(skipped.length ? 'Nothing to zip: ' + skipped.map(function (s) { return s.name + ' is ' + s.why; }).join('; ') + '.' : 'There are no files on ' + (sp ? 'the set' : b ? 'that media' : 'the display') + ' yet.');
  var place, base;
  if (sp) { place = mediaFolder_(year, S); base = Core.boardSetZipName(sp); }  // a set plays at every home game: Event files › Media (files on several games)
  else {
    var evRow = (db.Events || []).filter(function (r) { return String(r['Event Key']) === ev.key; })[0] || {};
    place = boardZipFolder_(evRow, S, String(evRow['School Year'] || year)); base = Core.boardZipName(ev, b);
  }
  return { parts: boardZipWrite_(place, base, items), files: items.length, skipped: skipped, where: place.where };
}
/** The zip(s) of items ([{ name, size, blob () }]) in place.folder, split so no zip passes BOARD_ZIP_MAX_ ("… (part 1 of 2).zip"). Only once the
 * new zips are made, the older ones of this name (one zip, or its parts) go to Drive's trash; nothing else (bug-check). → [{ name, id, url, open }]. */
function boardZipWrite_(place, base, items) {
  var parts = [], cur = [], size = 0;
  items.forEach(function (x) {
    if (cur.length && size + x.size > BOARD_ZIP_MAX_) { parts.push(cur); cur = []; size = 0; }
    cur.push(x); size += x.size;
  });
  if (cur.length) parts.push(cur);
  var out = [], mine = {};
  parts.forEach(function (part, i) {
    var name = base + (parts.length > 1 ? ' (part ' + (i + 1) + ' of ' + parts.length + ')' : '') + '.zip';
    var zip = Utilities.zip(part.map(function (x) { return x.blob(); }), name);
    var z = place.folder.createFile(zip), id = String(z.getId()); mine[id] = 1;
    out.push({ name: name, id: id, url: 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id), open: String(z.getUrl() || '') });
  });
  var olds = place.folder.getFiles();
  while (olds.hasNext()) {
    var o = olds.next();
    try {
      var on = String(o.getName() || '');
      if (mine[String(o.getId())] || importsTrashed_(o) || !/\.zip$/i.test(on) || on.replace(/ \(part \d+ of \d+\)\.zip$|\.zip$/i, '').replace(/^Board – /, 'Display – ') !== base) continue;  // a zip made before the word changed is replaced too
      o.setTrashed(true);
    } catch (e) { /* keep it */ }
  }
  return out;
}
/* Q-043 (Q-023 part 3; his marks on the logos proposal, rows 5 to 7, all Keep): Download for the board › Logos. One zip of a board's logos
 * this school year, named by their Shorthand codes in one folder (Logos/ROW.png, Core.boardLogoZipList), saved in Event files › Media (logos
 * serve every game, as a sport's set does). A PNG goes in as saved (its see-through background kept, never resized); a JPG, GIF or BMP is
 * turned into a PNG and named in the window (it has no see-through background); anything else is left out with why. Reads the pictures and
 * the school's logo link; changes none of them. */
var BOARD_LOGO_TO_PNG_ = { 'image/jpeg': 'JPG', 'image/gif': 'GIF', 'image/bmp': 'BMP', 'image/x-ms-bmp': 'BMP', 'image/webp': 'WebP' };
var BOARD_LOGO_LINK_MAX_ = 10 * 1024 * 1024;
/** One logo's picture for the zip: { blob, note? } or { why, url? }. x: a Core.boardLogoZipList file. */
function boardLogoBlob_(x) {
  var blob = null, url = '', mime = '';
  if (x.id) {
    var f; try { f = DriveApp.getFileById(x.id); } catch (e) { return { why: 'its logo can’t be opened in Drive (deleted, or no longer shared with you)' }; }
    if (importsTrashed_(f)) return { why: 'its logo is in Drive’s trash' };
    try { url = String(f.getUrl() || ''); } catch (e) { url = ''; }
    mime = String(f.getMimeType() || '').toLowerCase();
    if (mime !== 'image/png' && !BOARD_LOGO_TO_PNG_[mime]) return { why: 'its logo isn’t a picture the display takes: save it as a PNG', url: url };
    if ((Number(f.getSize()) || 0) > BOARD_ZIP_MAX_) return { why: 'its logo is too big to zip: download it from Drive and save it as ' + x.code + '.png', url: url };
    blob = f.getBlob();
  } else {
    url = x.link;
    if (!Core.logoLinkOk(x.link)) return { why: 'its logo link isn’t one the app reads', url: url };
    try {
      var r = UrlFetchApp.fetch(String(x.link), { muteHttpExceptions: true, followRedirects: true });
      blob = r.getResponseCode() === 200 ? r.getBlob() : null;
    } catch (e) { blob = null; }
    if (!blob) return { why: 'its logo link can’t be read right now: open it to check', url: url };
    mime = String(blob.getContentType() || '').toLowerCase().split(';')[0].trim();
    if (mime !== 'image/png' && !BOARD_LOGO_TO_PNG_[mime]) return { why: 'its logo link isn’t a picture the display takes: save it as a PNG', url: url };
    if (blob.getBytes().length > BOARD_LOGO_LINK_MAX_) return { why: 'its logo link is too big to zip: save it as ' + x.code + '.png', url: url };
  }
  if (mime === 'image/png') return { blob: blob.setName(x.file) };
  var png = null; try { png = blob.getAs('image/png'); } catch (e) { png = null; }
  if (!png) return { why: 'its logo is a ' + BOARD_LOGO_TO_PNG_[mime] + ' the app can’t turn into a PNG: save it as a PNG', url: url };
  return { blob: png.setName(x.file), note: 'was a ' + BOARD_LOGO_TO_PNG_[mime] + ', turned into a PNG with no see-through background: check it on the display' };
}
/** apiBoardZip's { logos }: the board's logos zip. → as apiBoardZip, with notes: [{ name (ROW.png), why }] for the logos turned into PNGs. */
function boardLogoZip_(M, S, year, boardKey, all) {
  var Z = all || Core.boardLogoZipList(M, boardKey);
  if (!Z.board && !all) throw new Error('That playback system isn’t in Settings › General › Playback Systems any more. Save, then try again.');
  var skipped = Z.missing.map(function (m) { return { name: m.name, why: m.why }; }), notes = [], items = [];
  Z.files.forEach(function (x) {
    var got = boardLogoBlob_(x);
    if (!got.blob) { skipped.push({ name: x.name, why: got.why, url: got.url || '' }); return; }
    if (got.note) notes.push({ name: x.code + '.png', why: got.note });
    var n = 0; try { n = got.blob.getBytes().length; } catch (e) { n = 0; }
    items.push({ name: x.file, size: n, blob: function () { return got.blob; } });
  });
  if (!items.length) throw new Error(skipped.length ? 'Nothing to zip: ' + skipped.map(function (s) { return s.name + ': ' + s.why; }).join('; ') + '.' : all ? 'No school has a logo yet.' : 'There are no opponents on ' + Z.board.name + '’s Logos part yet.');
  var place = mediaFolder_(year, S);
  return { parts: boardZipWrite_(place, Core.boardLogoZipName(M, Z), items), files: items.length, skipped: skipped, notes: notes, where: place.where, logos: true };
}
/* R-94 part 2b (decision 3491): Fit to the board…. Apps Script can't resize a picture, so the page asks for a button picture's bytes
 * (apiBoardFitGet), draws it on a canvas at the board's size, and sends the JPG back (apiBoardFitPut), which is kept in a "For the board" folder
 * beside the original. The original is never changed; the page switches the button's row to the copy (one Undo). Both read the row from the
 * Sheet (never the page's word for which file it is), and are for the owner only. */
/** p: { event, file } → { ev, row, id }: a saved Board row of that event with a Drive file, or an error in his words. */
function boardFitRow_(db, p) {
  var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === String(p.event || ''); })[0];
  if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
  var row = (db['Event Files'] || []).filter(function (r) { return String(r['File Key']) === String(p.file || '') && String(r['Event Key']) === String(ev['Event Key']); })[0];
  if (!row || Core.fileKind(row.Kind) !== 'Board') throw new Error('That media isn’t on the event any more. Save, then try again.');
  var id = String(row['Drive ID'] || ''); if (!id) throw new Error((row.Name || 'That picture') + ' is a link, not a file in Google Drive.');
  return { ev: ev, row: row, id: id };
}
function boardFitFile_(x) {
  var f; try { f = DriveApp.getFileById(x.id); } catch (e) { throw new Error((x.row.Name || 'That picture') + ' can’t be opened (deleted, or no longer shared with you).'); }
  if (importsTrashed_(f)) throw new Error((x.row.Name || 'That picture') + ' is in Drive’s trash.');
  return f;
}
/** p: { event, file } → { data (base64), mime, name }. Only a picture the browser can draw (JPG, PNG, GIF, WebP, BMP), at most 15 MB. */
function apiBoardFitGet(p) {
  ownerOnly_(); p = p || {};
  var x = boardFitRow_(dbRead_(['Events', 'Event Files']), p), f = boardFitFile_(x), name = String(f.getName() || x.row.Name || 'That picture');
  var mime = String(f.getMimeType() || '').toLowerCase();
  if (Core.BOARD_FIT_DRAWS.indexOf(mime) < 0) throw new Error(name + ' isn’t a picture the app can redraw (JPG, PNG, GIF, WebP or BMP).');
  var n = Number(f.getSize()) || 0;
  if (n > Core.BOARD_FIT_MAX) throw new Error(name + ' is too big to redraw here (' + Math.round(n / 1048576) + ' MB; up to ' + Math.round(Core.BOARD_FIT_MAX / 1048576) + ' MB).');
  return { data: Utilities.base64Encode(f.getBlob().getBytes()), mime: mime, name: name };
}
/** The JPG the page made (base64), checked: a JPG (its first bytes) of at most 15 MB. */
function boardFitJpg_(data) {
  var s = String(data || ''); if (!s || s.length > Math.ceil(Core.BOARD_FIT_MAX / 3) * 4 || !/^[A-Za-z0-9+\/]+=*$/.test(s)) throw new Error('The picture the page made didn’t arrive. Try again.');
  var b = Utilities.base64Decode(s), u = function (i) { return (Number(b[i]) + 256) % 256; };
  if (!(b.length > 3 && u(0) === 0xFF && u(1) === 0xD8 && u(2) === 0xFF)) throw new Error('The picture the page made isn’t a JPG. Try again.');
  return b;
}
/** bug-check: the Drive files a button or a recurring button still uses, by its Drive ID or by a Drive link (never trashed). */
function boardUsedIds_(db) {
  var used = {};
  (db['Event Files'] || []).concat(db['Board Buttons'] || []).forEach(function (r) { var a = String(r['Drive ID'] || ''), b = Core.driveFileId(String(r.Link || '')); if (a) used[a] = 1; if (b) used[b] = 1; });
  return used;
}
/** The event's board size, or an error in his words. */
function boardFitSize_(db, ev) {
  var size = Core.eventBoardSize(db, ev);  // Q-172 step 4: the board picked on the event, else its venue's, as the page
  if (!size) throw new Error('Set the display’s picture size first (Settings › General › Playback Systems).');
  return size;
}
/** p: { event, file, data (base64 JPG at the board's size) } → { id, name, url, where }. Kept in the original's folder › For the board (else the
 * event's folder › For the board); an older copy of the same name there that no button uses goes to Drive's trash, after the new one is made. */
function apiBoardFitPut(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Events', 'Event Files', 'Boards', 'Board Buttons']), x = boardFitRow_(db, p), size = boardFitSize_(db, x.ev), bytes = boardFitJpg_(p.data);
  var orig = boardFitFile_(x), parent = null;
  try { var ps = orig.getParents(); while (ps.hasNext() && !parent) { var q = ps.next(); if (!importsTrashed_(q)) parent = q; } } catch (e) { parent = null; }
  var name = Core.boardFitName(x.row.Name || orig.getName(), size), words = '', folder = null, made = null;
  var put = function (top) { var d = driveChild_(top, Core.BOARD_FIT_FOLDER), m = d.createFile(Utilities.newBlob(bytes, 'image/jpeg', name + '.jpg')); folder = d; made = m; };
  if (parent && String(parent.getName() || '') === Core.BOARD_FIT_FOLDER) {  // bug-check: fitting a copy again (a new board size) stays in that folder, never For the board › For the board
    try { var pp = parent.getParents(), up = pp.hasNext() ? pp.next() : null; if (up && !importsTrashed_(up)) parent = up; } catch (e) { /* keep it */ }
  }
  if (parent) { try { put(parent); words = String(parent.getName() || ''); } catch (e) { made = null; } }  // a folder shared with you as view-only can't take files
  if (!made) { var S = Core.settingsMap(db), pl = boardZipFolder_(x.ev, S, String(x.ev['School Year'] || S['Active School Year'] || '')); put(pl.folder); words = pl.where; }
  var id = String(made.getId());
  var used = boardUsedIds_(db);
  var it = folder.getFiles();
  while (it.hasNext()) { var o = it.next(); try { var oid = String(o.getId()); if (oid !== id && !used[oid] && !importsTrashed_(o) && String(o.getName() || '') === name + '.jpg') o.setTrashed(true); } catch (e) { /* keep it */ } }
  return { id: id, name: name, url: String(made.getUrl() || ''), where: (words ? words + ' › ' : '') + String(folder.getName() || Core.BOARD_FIT_FOLDER) };
}
/** R-126: Read lengths (an event's Files and run of show tab). p: { ids }. Reads only; the page saves the lengths with the usual save. */
function apiReadLengths(p) {
  ownerOnly_(); p = p || {};
  return driveVideoLengths_(p.ids || []);
}
/** Who can open a Drive file (Crew can see asks first, decision 1078). Returns { access } or { message }. */
function apiEventFileCheck(p) {
  ownerOnly_(); p = p || {};
  var id = String(p.id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { message: 'That isn’t a Drive file.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { access: '', message: 'That file can’t be opened any more (deleted, or no longer shared with you).' }; }
  return { access: eventFileAccess_(f), trashed: importsTrashed_(f) };
}
/* Your Change on 1078: sharing a file with the crew in one click. View only, to the school emails on file (never a personal email); Google
 * sends each new viewer its own share notice. Nothing else about the file changes; Remove never unshares. */
function eventFileViewers_(f) {
  var have = {};
  try { (f.getViewers() || []).forEach(function (u) { have[String(u.getEmail() || '').toLowerCase()] = 1; }); } catch (e) { /* can't tell */ }
  try { (f.getEditors() || []).forEach(function (u) { have[String(u.getEmail() || '').toLowerCase()] = 1; }); } catch (e) { /* can't tell */ }
  try { have[String(f.getOwner().getEmail() || '').toLowerCase()] = 1; } catch (e) { /* a shared drive */ }
  return have;
}
/** Add these school emails as viewers (the ones that aren't yet). Returns { added, already, failed }. */
function eventFileAddViewers_(f, emails) {
  var have = eventFileViewers_(f), add = [], already = 0;
  emails.forEach(function (e) { if (have[e]) already++; else if (add.indexOf(e) < 0) add.push(e); });
  if (!add.length) return { added: 0, already: already, failed: '' };
  try { f.addViewers(add); return { added: add.length, already: already, failed: '' }; }
  catch (e) { return { added: 0, already: already, failed: Core.noAddresses(e.message || String(e)) }; }
}
/** The school emails of an event's crew (active students with a current assignment on one of its shifts). */
function eventCrewEmails_(db, eventKey) {
  var shifts = {}; (db.Shifts || []).forEach(function (s) { if (String(s['Event Key']) === String(eventKey)) shifts[String(s['Shift Key'])] = 1; });
  var on = {}; (db.Assignments || []).forEach(function (a) { if (shifts[String(a['Shift Key'])] && String(a.Status || '') !== 'Removed') on[String(a['Student Key'])] = 1; });
  var out = [];
  (db.Students || []).forEach(function (s) {
    if (!on[String(s['Student Key'])] || String(s.Status || 'Active') !== 'Active') return;
    var e = String(s['Student Email'] || '').toLowerCase().trim(); if (EMAIL_RE.test(e) && out.indexOf(e) < 0) out.push(e);
  });
  return out;
}
/** Share with the crew (p: { id, event }). Returns { added, already, crew } or { message }: counts only, never an address. */
function apiEventFileShare(p) {
  ownerOnly_(); p = p || {};
  var id = String(p.id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { message: 'That isn’t a Drive file.' };
  var db = dbRead_(['Events', 'Shifts', 'Assignments', 'Students']);
  if (!(db.Events || []).some(function (e) { return String(e['Event Key']) === String(p.event || ''); })) return { message: 'Save the event first, then share its file.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { message: 'That file can’t be opened any more (deleted, or no longer shared with you).' }; }
  var no = eventFileRefuse_(f); if (no) return { message: no };  // bug-check: the app's own files first, whoever is on the crew
  var emails = eventCrewEmails_(db, p.event);
  if (!emails.length) return { added: 0, already: 0, crew: 0, message: 'Nobody with a school email is on this event’s crew yet. It’s shared with the crew when you send Student schedules.' };
  var r = eventFileAddViewers_(f, emails);
  if (r.failed) return { message: 'Google didn’t share it: ' + r.failed };
  return { added: r.added, already: r.already, crew: emails.length };
}
/** Student schedules (apiEmailSchedules): share each Crew can see file with the student it's for, before the email goes.
 * Only a saved Event Files row with Crew Can See ticked, on an event the student is on. Returns how many files couldn't be shared. */
function eventFilesShareFor_(db, student, ids, cache) {
  if (!ids || !ids.length) return 0;
  var s = (db.Students || []).filter(function (r) { return String(r['Student Key']) === String(student); })[0]; if (!s) return 0;
  var email = String(s['Student Email'] || '').toLowerCase().trim(); if (!EMAIL_RE.test(email)) return ids.length;  // bug-check: no school email, so nothing could be shared: say so
  var mine = {}, shifts = {};
  (db.Assignments || []).forEach(function (a) { if (String(a['Student Key']) === String(student) && String(a.Status || '') !== 'Removed') shifts[String(a['Shift Key'])] = 1; });
  (db.Shifts || []).forEach(function (x) { if (shifts[String(x['Shift Key'])]) mine[String(x['Event Key'])] = 1; });
  var ok = {}; (db['Event Files'] || []).forEach(function (r) { if (Core.bool(r['Crew Can See']) && Core.crewKindOk(r.Kind) && mine[String(r['Event Key'])] && r['Drive ID']) ok[String(r['Drive ID'])] = 1; });  // 2.39.1: never Media or the Rundown
  var failed = 0;
  ids.forEach(function (id) {
    id = String(id); if (!ok[id]) return;
    try { var f = DriveApp.getFileById(id); if (eventFileRefuse_(f, cache) || eventFileAddViewers_(f, [email]).failed) failed++; } catch (e) { failed++; }  // one check per file for the whole send
  });
  return failed;
}

/* ---- 2.77.0 (R-90, R-93; decisions 2005–): Office files through a temporary Google copy, and a slide deck as one picture per slide.
 * Both use Google's own services (Drive v3 and Slides v1, turned on in appsscript.json: the new starter). The copy is made in My Drive's top
 * folder (always yours to write), read, and put in the trash (2011); the original is never changed, moved or shared. */
var CONVERT_PREFIX_ = 'PiRaiders temporary copy · ';
var CONVERT_NO_SERVICE_ = 'Google’s Drive service isn’t turned on for the app yet. Paste the two starter files from the 2.77.0 package (Settings › General › Updates says how), then try again.';
/** A Google copy of an Office file (kind 'sheet', 'doc' or 'slides'). Returns its id. */
function convertCopy_(file, kind) {
  if (typeof Drive === 'undefined' || !Drive || !Drive.Files) throw new Error(CONVERT_NO_SERVICE_);
  var to = Core.GOOGLE_MIME[kind]; if (!to) throw new Error('not a file Google converts');
  var root = String(DriveApp.getRootFolder().getId());
  var c = Drive.Files.copy({ name: CONVERT_PREFIX_ + String(file.getName() || 'file').slice(0, 100), mimeType: to, parents: [root] }, String(file.getId()), { fields: 'id', supportsAllDrives: true });
  if (!c || !c.id) throw new Error('Google made no copy');
  return String(c.id);
}
/** fn(id, converted) on a Google file: the file itself, or, for an Office file, a temporary Google copy that goes to the trash afterwards
 * whatever fn does. A copy Google can't make (a password-protected workbook, a damaged file) says so in plain words. */
function withGoogleCopy_(file, fn) {
  var kind = Core.officeKind(String(file.getMimeType() || ''), String(file.getName() || ''));
  if (!kind) return fn(String(file.getId()), false);
  var id;
  try { id = convertCopy_(file, kind); }
  catch (e) { var m = String((e && e.message) || e); throw new Error(m === CONVERT_NO_SERVICE_ ? m : 'Google couldn’t open ' + String(file.getName() || 'it') + ' as a Google ' + (kind === 'sheet' ? 'Sheet' : kind === 'doc' ? 'Doc' : 'Slides') + ' (' + m.slice(0, 120) + '). Is it password-protected?'); }
  try { return fn(id, true); }
  finally { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('A temporary copy wasn’t put in the trash (' + e.message + ')'); } }
}

/** R-93 (decisions 2006–2009): Slides to pictures. p: { event, file (the button's File Key, saved) } → { pics: [{ id, name, url }], label, where,
 * slides, more }. The deck (Google Slides, or a PowerPoint read through a temporary copy) is read from the Sheet's row, never the page's word;
 * each slide becomes a 1600-pixel-wide PNG named "<deck> slide 01" in the event's folder › "<deck> slides". Pictures the app made there
 * before for this deck are put in the trash first (only those). The page swaps the button's file for the pictures. */
function apiBoardSlides(p) {
  var s = apiBoardSlidesStart(p), t0 = Date.now(), next = 0;
  try { while (next < s.n) { if (Date.now() - t0 > 270000) break; next = apiBoardSlidesPart({ job: s.job, from: next }).next; } }  // 2008: stop well before Google's 6 minutes
  catch (e) { try { apiBoardSlidesFinish({ job: s.job, cancel: true }); } catch (e2) { /* the copy is swept by the next run */ } throw e; }
  var f = apiBoardSlidesFinish({ job: s.job, cancel: false });
  if (!f.pics.length) throw new Error('No slide was turned into a picture. Try again.');
  return { pics: f.pics, where: f.where, slides: f.slides, more: f.more, label: f.label, shortcut: f.shortcut, attach: f.attach, deckId: f.deckId, ver: f.ver };
}

/* ---- R-168 (decisions 3006–3010): Slides to pictures in short calls, so the page shows real progress: Start (open the deck, find the folder),
 * Part (the pictures of up to Core.SLIDES_BATCH slides), Finish (trash the older pictures, the shortcut to the deck, trash the temporary copy).
 * The job is kept in the server's cache for 6 hours under a random id; the page holds only that id. A PowerPoint's temporary Google copy is
 * listed in the script's properties until Finish trashes it; one left by a run that never finished (the tab closed) is trashed by a later Start. */
var SLIDES_JOB_ = 'PR_SLJOB_', SLIDES_COPIES_ = 'PR_SLIDES_COPIES', SLIDES_IDLE_MS_ = 900000;  // 15 minutes untouched = abandoned
function slidesMe_() { try { return String(Session.getActiveUser().getEmail() || '').toLowerCase(); } catch (e) { return ''; } }
function slidesJob_(id) {
  var raw = null; id = String(id || '');
  if (/^[A-Za-z0-9]{8,40}$/.test(id)) { try { raw = CacheService.getUserCache().get(SLIDES_JOB_ + id); } catch (e) { raw = null; } }
  var j = null; try { j = raw ? JSON.parse(raw) : null; } catch (e) { j = null; }
  var me = slidesMe_();
  if (!j || j.starting || (j.owner && me && j.owner !== me)) throw new Error('That Slides to pictures run has ended. Press Slides to pictures… again.');
  return j;
}
function slidesJobPut_(j) { j.at = Date.now(); CacheService.getUserCache().put(SLIDES_JOB_ + j.id, JSON.stringify(j), 21600); }
/** The list of temporary copies, changed under the script lock (bug-check: two runs at once never lose an entry). Only the short read and
 * write are inside the lock; trashing a copy happens outside it. */
function slidesCopies_(fn) {
  var lock = dbLock_(10000);
  try {
    var props = PropertiesService.getScriptProperties(), list = [];
    try { list = JSON.parse(props.getProperty(SLIDES_COPIES_) || '[]') || []; } catch (e) { list = []; }
    var out = fn(list.slice()) || [];
    if (out.length) props.setProperty(SLIDES_COPIES_, JSON.stringify(out)); else props.deleteProperty(SLIDES_COPIES_);
  } finally { lock.releaseLock(); }
}
function slidesTrashCopy_(id) { if (!id) return; try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('A temporary copy wasn’t put in the trash (' + e.message + ')'); } }
/** Temporary copies of runs that never finished: no job in the cache any more, or untouched for 15 minutes. */
function slidesSweep_() {
  var gone = [];
  slidesCopies_(function (list) {
    return list.filter(function (c) {
      var j = null; try { var raw = CacheService.getUserCache().get(SLIDES_JOB_ + c.job); j = raw ? JSON.parse(raw) : null; } catch (e) { j = null; }
      if (j && Date.now() - Number(j.at || 0) < SLIDES_IDLE_MS_) return true;
      gone.push(c.copy); return false;
    });
  });
  gone.forEach(slidesTrashCopy_);
}
/** p: { event, file } → { job, deck, slides, n, where, folderUrl, copy, label }. The same checks as one call always made. */
function apiBoardSlidesStart(p) {
  ownerOnly_(); p = p || {};
  try { slidesSweep_(); } catch (e) { console.warn('Slides to pictures: no sweep (' + e.message + ')'); }
  var db = dbRead_(['Settings', 'Events', 'Event Files', 'Boards', 'Board Buttons']), S = Core.settingsMap(db);
  var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === String(p.event || ''); })[0];
  if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
  var row = (db['Event Files'] || []).filter(function (r) { return String(r['File Key']) === String(p.file || '') && String(r['Event Key']) === String(ev['Event Key']); })[0];
  if (!row || Core.fileKind(row.Kind) !== 'Board') throw new Error('That media isn’t on the event any more. Save, then try again.');
  var size = null; try { size = boardFitSize_(db, ev); } catch (e) { size = null; }  // R-94 part 2b (3492): a board with a size gets pictures at that size
  var did = String(row['Drive ID'] || '') || Core.driveFileId(row.Link || '');
  if (!did) throw new Error('That media has no file in Google Drive. Attach or link the slide deck first.');
  var deck; try { deck = DriveApp.getFileById(did); } catch (e) { throw new Error('The slide deck can’t be opened (deleted, or no longer shared with you).'); }
  if (importsTrashed_(deck)) throw new Error('The slide deck is in the trash.');
  var no = eventFileRefuse_(deck, {}); if (no) throw new Error(no);
  var mime = String(deck.getMimeType() || ''), name = String(deck.getName() || row.Name || 'Slides');
  if (mime !== Core.GOOGLE_MIME.slides && Core.officeKind(mime, name) !== 'slides') throw new Error(name + ' isn’t a slide deck (Google Slides or PowerPoint).');
  if (typeof Slides === 'undefined' || !Slides || !Slides.Presentations) throw new Error(CONVERT_NO_SERVICE_.replace('Drive service', 'Slides service'));
  var year = String(ev['School Year'] || S['Active School Year'] || '');
  var mev = mediaEvent_(ev), mplace = mediaPlace_(S, year, [Core.mediaVenue(mev), Core.dlOn(S) ? 'Slideshows' : 'Events', Core.gameFolderName(mev)], mev);  // 2.82.0 (R-117, 2124): the pictures in the event's folder in your media folder  // Q-051: the venue's Library › Slideshows › <deck> slides when Drive Layout is on
  var place = mplace || gameFolder_({ date: String(ev['Event Date'] || ''), name: String(ev['Event Name'] || '') }, year, S);
  var folder = mplace ? mediaPath_(mplace.folder, [Core.slideFolderName(name)]) : drivePrivateChild_(place.folder, Core.slideFolderName(name)), where = place.where + ' › ' + String(folder.getName() || Core.slideFolderName(name));  // bug-check (2014): "(private)" when a folder of that name is shared
  var kind = Core.officeKind(mime, name), pid = did, copy = '', jid = 'SL' + Date.now().toString(36) + Math.floor(Math.random() * 1e12).toString(36);
  // R-176 part 3a (contract 10): this attachment's own key, so the same deck attached twice gives the Engine two sets of slide keys
  var attach = 'DA' + Date.now().toString(36) + Math.floor(Math.random() * 1e12).toString(36) + Math.floor(Math.random() * 1e12).toString(36);
  var ver = deckVersion_(did);  // R-176 part 3b: read before drawing, so an edit made while it draws is found by the next timed check
  if (kind) {  // a PowerPoint: a temporary Google copy, kept until Finish (as withGoogleCopy_ makes it)
    try { pid = copy = convertCopy_(deck, kind); }
    catch (e) { var m = String((e && e.message) || e); throw new Error(m === CONVERT_NO_SERVICE_ ? m : 'Google couldn’t open ' + name + ' as a Google Slides (' + m.slice(0, 120) + '). Is it password-protected?'); }
    try {
      slidesJobPut_({ id: jid, owner: slidesMe_(), starting: true, copy: copy });  // bug-check: in the cache before the copy is listed, so a second Start's sweep sees it in use
      slidesCopies_(function (list) { list.push({ job: jid, copy: copy }); return list; });
    } catch (e) { slidesTrashCopy_(copy); try { CacheService.getUserCache().remove(SLIDES_JOB_ + jid); } catch (e2) { /* it expires */ } throw e; }  // verifier: the lock was busy
  }
  try {
    var pres = Slides.Presentations.get(pid, { fields: 'slides.objectId' }), ids = ((pres && pres.slides) || []).map(function (x) { return String(x.objectId); });
    if (!ids.length) throw new Error(name + ' has no slides.');
    var n = Math.min(ids.length, Core.SLIDES_MAX), old = [], used = boardUsedIds_(db);  // a picture still on a button (or a recurring one, or by its link) is never trashed
    var it = folder.getFiles(); while (it.hasNext()) { var f = it.next(); var fn = String(f.getName() || ''); if (!importsTrashed_(f) && !used[String(f.getId())] && fn.indexOf(Core.slidePicName(name, 1, 1).replace(/ slide 01$/, ' slide ')) === 0 && /\.(png|jpg)$/i.test(fn)) old.push(String(f.getId())); }
    var folderUrl = ''; try { folderUrl = String(folder.getUrl() || ''); } catch (e) { folderUrl = ''; }
    slidesJobPut_({ id: jid, owner: slidesMe_(), event: String(ev['Event Key']), file: String(row['File Key']), deck: did, name: name, label: String(row.Button || ''), pid: pid, copy: copy,
      folder: String(folder.getId()), where: where, ids: ids.slice(0, n), slides: ids.length, old: old, made: [], size: size, attach: attach, ver: ver, shas: {} });
    return { job: jid, deck: name, slides: ids.length, n: n, where: where, folderUrl: folderUrl, copy: !!copy, label: String(row.Button || ''), size: size, attach: attach, deckId: did, ver: ver };
  } catch (e) {
    if (copy) { slidesTrashCopy_(copy); slidesCopies_(function (list) { return list.filter(function (c) { return c.job !== jid; }); }); }
    try { CacheService.getUserCache().remove(SLIDES_JOB_ + jid); } catch (e2) { /* it expires */ }
    throw e;
  }
}
/** p: { job, from, raw } → { pics: [{ id, name, url }], next, done }: the pictures of up to Core.SLIDES_BATCH slides from slide index `from`, the same
 * names, size, wait and retry as one call always made. R-94 part 2b (3492): with raw, on a job whose board has a size, no file is made: it returns
 * { shots: [{ i, data (base64 PNG) }], next, done } for the page to draw at the board's size and hand back to apiBoardSlidesPut. */
function apiBoardSlidesPart(p) {
  ownerOnly_(); p = p || {};
  var j = slidesJob_(p.job), n = j.ids.length, from = Math.max(0, Math.min(n, Math.floor(Number(p.from) || 0)));
  if (from !== j.made.length) from = j.made.length;  // a repeated call never makes a slide twice
  var raw = !!(p.raw && j.size), folder = raw ? null : DriveApp.getFolderById(j.folder), to = Math.min(n, from + Core.SLIDES_BATCH), pics = [], shots = [];
  for (var i = from; i < to; i++) {
    var th = null;
    for (var tries = 0; tries < 3 && !th; tries++) {
      try { th = Slides.Presentations.Pages.getThumbnail(j.pid, j.ids[i], { 'thumbnailProperties.mimeType': 'PNG', 'thumbnailProperties.thumbnailSize': 'LARGE' }); }
      catch (e) { if (tries === 2 || !/429|quota|rate/i.test(String(e.message))) { slidesJobPut_(j); throw new Error('Google didn’t draw slide ' + (i + 1) + ' (' + String(e.message).slice(0, 100) + ')'); } Utilities.sleep(20000); }
    }
    var blob = UrlFetchApp.fetch(String(th.contentUrl)).getBlob(), pn = Core.slidePicName(j.name, i + 1, j.slides) + '.png', sha = deckSha_(blob.getBytes());
    if (raw) { j.shas = j.shas || {}; j.shas[i] = sha; shots.push({ i: i, data: Utilities.base64Encode(blob.getBytes()) }); if (i + 1 < to) Utilities.sleep(700); continue; }
    blob.setName(pn);
    var pf = folder.createFile(blob), pic = { id: String(pf.getId()), name: pn.replace(/\.png$/, ''), url: String(pf.getUrl() || ''), obj: j.ids[i], slide: i + 1, sha: sha };  // R-176 3a: its slide; 3b: Google's render's hash
    j.made.push(pic); pics.push(pic); slidesJobPut_(j);
    if (i + 1 < to) Utilities.sleep(700);  // 2008: Google draws about 60 slides a minute for one person
  }
  if (raw) { slidesJobPut_(j); return { shots: shots, next: to, done: false }; }
  return { pics: pics, next: to, done: to >= n };
}
/** R-94 part 2b (3492): p: { job, i, data (base64 JPG the page drew at the board's size) } → { pic: { id, name, url }, next, done }: slide i's picture,
 * "<deck> slide 03.jpg" in the job's folder. Slides go in order; the same slide handed back twice is made once. */
function apiBoardSlidesPut(p) {
  ownerOnly_(); p = p || {};
  var j = slidesJob_(p.job), i = Math.floor(Number(p.i)), n = j.ids.length;
  if (!j.size) throw new Error('That Slides to pictures run makes its own pictures. Press Slides to pictures… again.');
  if (i >= 0 && i < j.made.length) return { pic: j.made[i], next: j.made.length, done: j.made.length >= n };
  if (i !== j.made.length || i >= n) throw new Error('That slide isn’t the next one. Press Slides to pictures… again.');
  var bytes = boardFitJpg_(p.data), pn = Core.slidePicName(j.name, i + 1, j.slides);
  var pf = DriveApp.getFolderById(j.folder).createFile(Utilities.newBlob(bytes, 'image/jpeg', pn + '.jpg')), pic = { id: String(pf.getId()), name: pn, url: String(pf.getUrl() || ''), obj: j.ids[i], slide: i + 1, sha: String((j.shas || {})[i] || '') };  // R-176 3b: the hash of Google's render, not of this copy
  j.made.push(pic); slidesJobPut_(j);
  return { pic: pic, next: j.made.length, done: j.made.length >= n };
}
/** p: { job, cancel } → { pics (all made), where, slides, more, label, shortcut, cancelled }. The older pictures go to the trash only when the run
 * finished and made at least one (a cancelled or failed run leaves them); the shortcut to the deck is added once when any picture was made. */
function apiBoardSlidesFinish(p) {
  ownerOnly_(); p = p || {};
  var j = slidesJob_(p.job), cancel = !!p.cancel || j.made.length < j.ids.length, folder = null;
  try { folder = DriveApp.getFolderById(j.folder); } catch (e) { folder = null; }
  var trashed = 0;
  if (j.made.length && !cancel) j.old.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); trashed++; } catch (e) { /* gone */ } });  // only after the new ones are made
  // 2.81.0 (your addition on 2007): a shortcut to the original deck beside its pictures (once), so the deck stays one click away after it leaves the button.
  var shortcut = false;
  if (j.made.length && folder) try {
    var has = false, it2 = folder.getFiles();
    while (it2.hasNext()) { var g = it2.next(); try { if (!importsTrashed_(g) && typeof g.getTargetId === 'function' && String(g.getTargetId() || '') === j.deck) has = true; } catch (e) { /* not a shortcut */ } }
    if (!has && typeof folder.createShortcut === 'function') { folder.createShortcut(j.deck); shortcut = true; } else shortcut = has;
  } catch (e) { console.warn('Slides to pictures: no shortcut to the deck: ' + e.message); }
  if (j.copy) { slidesTrashCopy_(j.copy); slidesCopies_(function (list) { return list.filter(function (c) { return c.job !== j.id; }); }); }
  try { CacheService.getUserCache().remove(SLIDES_JOB_ + j.id); } catch (e) { /* it expires */ }
  return { pics: j.made, where: j.where, slides: j.slides, more: Math.max(0, j.slides - j.made.length), label: j.label, shortcut: shortcut, cancelled: !!p.cancel, trashed: trashed, attach: j.attach || '', deckId: j.deck, ver: j.ver || '' };
}

/* ---- R-176 part 3b (contract 10, his decision 7): a converted deck stays linked. On the feed's timed job (feedTimed_, before the publish),
 * deckLiveRun_ reads each linked deck's Drive version (Core.deckLiveGroups: this year's events from today on). Pictures made before the app
 * kept the version just remember it. A deck whose version changed is drawn again by itself (one deck a run, at most DECK_DRAW_MS_; a deck not
 * finished in time goes on from where it stopped on the next run, the part kept in the script cache by attachment key and version): Google's
 * 1600-pixel PNG of each slide, hashed; a slide drawn to the same bytes keeps its picture, any other gets a new file beside the old ones.
 * Then one short hold of the lock: the button's rows as read are checked again (Core.deckLiveSame), Core.deckLivePlan's edits are written
 * like a save (Change Log, Data Revision, the feed's dirty mark), and the rows say what happened, for the To-do. After the lock: the
 * replaced pictures go to Drive's trash (only those no row uses), kept ones are renamed to their new slide number. Nothing is sent or shared. */
var DECK_DRAW_MS_ = 150000, DECK_PART_ = 'PR_DECK_PART_', DECK_USER_ = 'Event feed (linked deck)';
function deckSha_(bytes) { return feedHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)); }
/** A Drive file's version (a whole number as text), or '' when it can't be read or is in the trash. */
function deckVersion_(id) {
  if (!id || !feedService_()) return '';
  try { var f = Drive.Files.get(String(id), { fields: 'version,trashed', supportsAllDrives: true }); return f && !f.trashed && f.version !== undefined && f.version !== null ? String(f.version) : ''; } catch (e) { return ''; }
}
function deckTrash_(id) { if (!id) return; try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('Linked deck: an old picture wasn’t put in the trash (' + e.message + ')'); } }
/** Q-032: pictures a run made and won't use go to the trash, but never one a row points at now (another run may have put it on a button). */
function deckDiscard_(ids) {
  ids = (ids || []).filter(Boolean); if (!ids.length) return;
  var used; try { used = boardUsedIds_(dbRead_(['Event Files', 'Board Buttons'])); } catch (e) { console.warn('Linked deck: new pictures kept (the Sheet couldn’t be read: ' + e.message + ')'); return; }
  ids.forEach(function (id) { if (!used[id]) deckTrash_(id); });
}
/** Q-032: one linked-deck run at a time. Apps Script starts timed jobs side by side and a draw can take 150 s, so a second run that loaded the
 * same cached part would trash pictures the first had just put on the button. The hold is a script property, taken under the lock; it runs
 * out by itself (DECK_HOLD_MS_) if a run dies without letting go. → the owner id, or '' when another run holds it. */
var DECK_RUN_ = 'PR_DECK_RUN', DECK_HOLD_MS_ = 360000;
function deckRunTake_() {
  var me = Utilities.getUuid();
  return feedLocked_(function () { var h = feedGet_(DECK_RUN_); if (h && h.owner && +h.until > Date.now()) return ''; feedSet_(DECK_RUN_, { owner: me, until: Date.now() + DECK_HOLD_MS_ }); return me; });
}
function deckRunFree_(me) {
  try { feedLocked_(function () { var h = feedGet_(DECK_RUN_); if (h && h.owner === me) feedSet_(DECK_RUN_, null); }); } catch (e) { /* it runs out by itself */ }
}
/** The folder the button's pictures are in (the first picture's folder that can be read), or null. */
function deckLiveFolder_(g) {
  for (var i = 0; i < g.rows.length; i++) {
    var id = String(g.rows[i].row['Drive ID'] || ''); if (!id) continue;
    try { var it = DriveApp.getFileById(id).getParents(); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) return f; } } catch (e) { /* the next one */ }
  }
  return null;
}
/** Write a group's edits like a save, in one short hold of the lock, only while the group is as it was read. make(db, g) → changes.
 * → { db, changes } or null (it changed meanwhile, or the save refused). */
function deckLiveCommit_(g0, make) {
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), now = dbNow_();
    var M = Core.buildModel(db, { year: year, now: now.slice(0, 16) });
    var g = Core.deckLiveGroups(M).filter(function (x) { return x.attach === g0.attach; })[0];
    if (!Core.deckLiveSame(g0, g)) return null;
    var changes = make(db, g, now) || []; if (!changes.length) return { db: db, changes: [] };
    var res = Core.applyChanges(db, changes, { now: now, user: DECK_USER_, year: year, ignore: SAVE_IGNORE });
    if (res.conflicts.length) return null;
    dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
    dbWrite_(db, res.touched.concat(res.touched.indexOf('Settings') < 0 ? ['Settings'] : []));
    try { dbAppendLog_(res.log); } catch (e) { console.error('Change Log write failed: ' + e.message); }
    try { feedMarkDirty_(Core.settingsMap(db), changes); } catch (e) { console.warn('Event feed: the next run finds this change by its source scan: ' + e.message); }
    try { SpreadsheetApp.flush(); } catch (e) { console.warn('Linked deck: flush: ' + e.message); }  // bug-check: the rows are written; a late hiccup must never trash the pictures they point at
    return { db: db, changes: changes };
  } finally { lock.releaseLock(); }
}
/** Draw a changed deck again and write the result. → { drawn, n, m } | { partial } | { skip: why }. */
function deckLiveDraw_(g, ver, t0) {
  var deck; try { deck = DriveApp.getFileById(g.deck); } catch (e) { return { skip: 'the deck can’t be opened' }; }
  if (importsTrashed_(deck)) return { skip: 'the deck is in the trash' };
  var mime = String(deck.getMimeType() || ''), name = String(deck.getName() || 'Slides'), kind = Core.officeKind(mime, name);
  if (mime !== Core.GOOGLE_MIME.slides && kind !== 'slides') return { skip: 'not a slide deck' };
  var folder = deckLiveFolder_(g); if (!folder) return { skip: 'no folder' };
  var cache = CacheService.getScriptCache(), ck = DECK_PART_ + g.attach, st = null;
  try { st = JSON.parse(cache.get(ck) || 'null'); } catch (e) { st = null; }
  var pid = g.deck, copy = '';
  try {
    if (kind) pid = copy = convertCopy_(deck, kind);
    var pres = Slides.Presentations.get(pid, { fields: 'slides.objectId' }), all = ((pres && pres.slides) || []).map(function (x) { return String(x.objectId); });
    if (!all.length) return { skip: 'no slides' };
    var ids = all.slice(0, Core.SLIDES_MAX);
    // a part from an older version, or a deck whose slides moved since: start again (its new pictures go to the trash)
    if (st && (st.ver !== ver || JSON.stringify(st.ids) !== JSON.stringify(ids))) { deckDiscard_(st.made); st = null; }
    if (!st) st = { ver: ver, ids: ids, slides: all.length, shots: [], made: [] };
    for (var i = st.shots.length; i < st.ids.length; i++) {
      if (Date.now() - t0 > DECK_DRAW_MS_) { cache.put(ck, JSON.stringify(st), 21600); return { partial: true }; }
      var th = null;
      try { th = Slides.Presentations.Pages.getThumbnail(pid, st.ids[i], { 'thumbnailProperties.mimeType': 'PNG', 'thumbnailProperties.thumbnailSize': 'LARGE' }); }
      catch (e) { cache.put(ck, JSON.stringify(st), 21600); return { partial: true, error: String(e.message).slice(0, 100) }; }  // Google's limit: the next run goes on
      var bytes = UrlFetchApp.fetch(String(th.contentUrl)).getBlob().getBytes(), shot = { obj: st.ids[i], slide: i + 1, sha: deckSha_(bytes), id: '', url: '' };
      if (!Core.deckLiveKeep(g, shot.obj, shot.sha)) {
        var pf = folder.createFile(Utilities.newBlob(bytes, 'image/png', Core.slidePicName(name, i + 1, st.slides) + '.png'));
        shot.id = String(pf.getId()); shot.url = String(pf.getUrl() || ''); st.made.push(shot.id);
      }
      st.shots.push(shot);
      if (i + 1 < st.ids.length) Utilities.sleep(700);  // 2008: about 60 slides a minute for one person
    }
  } catch (e) {
    if (st) { deckDiscard_(st.made); try { cache.remove(ck); } catch (e2) { /* it expires */ } }  // bug-check: no picture is left behind by a run that failed
    throw e;
  } finally { if (copy) slidesTrashCopy_(copy); }
  try { cache.remove(ck); } catch (e) { /* it expires */ }
  var at = dbNow_().slice(0, 16), plan = null;
  var r = null;
  try { r = deckLiveCommit_(g, function (db, g2) {
    var used = [], held = Core.keysHeld(db)['Event Files'] || [];
    var keys = st.shots.map(function (s) { if (Core.deckLiveOld(g2, s.obj)) return ''; /* a new slide only */ var k = Core.nextKey('Event Files', db['Event Files'] || [], used.concat(held)); used.push(k); return k; }).filter(Boolean);
    plan = Core.deckLivePlan(g2, st.shots, { slides: st.slides, ver: ver, at: at, name: name, keys: keys });
    return plan.refused ? [] : plan.changes;
  }); } catch (e) { deckDiscard_(st.made); throw e; }  // the lock was busy: tried again next run, from the start
  if (r && plan && plan.refused) { deckDiscard_(st.made); return { skip: 'over 500 slides' }; }
  if (!r) { deckDiscard_(st.made); return { skip: 'the media changed while it was drawn', again: true }; }
  var usedNow = boardUsedIds_(r.db);
  plan.trash.forEach(function (id) { if (!usedNow[id]) deckTrash_(id); });
  plan.rename.forEach(function (x) { try { var f = DriveApp.getFileById(x.id), ext = (/\.(png|jpe?g)$/i.exec(String(f.getName())) || ['.png'])[0]; f.setName(x.name + ext); } catch (e) { /* its old name stays */ } });
  return { drawn: true, n: plan.n, m: plan.m };
}
/** TIMED_JOBS.feed, before the publish. t0: the job's start. → { checked, baseline, drawn, partial, skipped, busy? } (for the log). */
function deckLiveRun_(t0) {
  t0 = t0 || Date.now();
  var out = { checked: 0, baseline: 0, drawn: 0, partial: 0, skipped: 0 };
  if (!feedService_() || typeof Slides === 'undefined' || !Slides || !Slides.Presentations) return out;
  var db = dbReadAll_(), S = Core.settingsMap(db); if (!Core.feedOn(S)) return out;
  var me = deckRunTake_(); if (!me) { out.busy = true; return out; }  // Q-032: another run is drawing; this one waits for the next
  try { deckLiveRunHeld_(t0, db, S, out); } finally { deckRunFree_(me); }
  return out;
}
function deckLiveRunHeld_(t0, db, S, out) {
  var M = Core.buildModel(db, { year: S['Active School Year'], now: dbNow_().slice(0, 16) }), groups = Core.deckLiveGroups(M);
  for (var i = 0; i < groups.length; i++) {
    if (Date.now() - t0 > DECK_DRAW_MS_) break;
    var g = groups[i], ver = deckVersion_(g.deck), need = Core.deckLiveNeeds(g, ver); out.checked++;
    if (need === 'same') continue;
    var sk = 'PR_DECK_SKIP_' + g.attach + ':' + ver; try { if (CacheService.getScriptCache().get(sk)) continue; } catch (e) { /* draw it */ }
    if (need === 'baseline') { if (deckLiveCommit_(g, function (d, g2) { return Core.deckLiveBaseline(g2, ver); })) out.baseline++; continue; }
    var r; try { r = deckLiveDraw_(g, ver, t0); } catch (e) { r = { skip: String(e.message || e).slice(0, 120) }; }  // bug-check: a deck that throws (a password-protected PowerPoint, Google down) is skipped like one that can't be drawn
    if (r.drawn) out.drawn++; else if (r.partial) out.partial++;
    else { out.skipped++; console.warn('Linked deck ' + g.attach + ': ' + r.skip); if (!r.again) { try { CacheService.getScriptCache().put(sk, '1', 21600); } catch (e) { /* tried again next run */ } } continue; }  // a deck that can't be drawn never holds up the others
    break;  // one deck drawn a run; the others on the next
  }
  return out;
}

/* ---- 2.81.2 (R-116, decisions 2101–2108): what landed outside your PiRaiders folder, and extra copies.
 * Home › Settings › Drive and forms › Event files: Check…. Before 2.81.2 a PiRaiders folder shared only with your own Gmail counted as shared, so
 * game folders went to My Drive › PiRaiders Event files › <year> and Inventory photos to My Drive › PiRaiders Inventory. Bring them in moves them
 * into PiRaiders › <year> › Event files and PiRaiders › Inventory (a folder that's already there takes the files; nothing is renamed or deleted),
 * with Undo. Trash the extras puts the same file made again (same name and size in one game folder) in Drive's trash, after you say so. */
/** The loose trees (in My Drive, owned by you, not in the trash): [{ kind: 'event'|'inv', folder, year, target (function), path }]. */
function driveOutside_(S, main) {
  var me = importsMe_(), out = [];
  var find = function (name) { var got = [], it = DriveApp.getFoldersByName(name); while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f) && importsOwned_(f, me) && !(main && eventFilesUnder_(f, main))) got.push(f); } return got; };
  [Core.EVENT_FILES_LOOSE, Core.EVENT_FILES_LOOSE + ' (private)'].forEach(function (n) {
    find(n).forEach(function (top) {
      var ys = top.getFolders();
      while (ys.hasNext()) { var y = ys.next(); if (importsTrashed_(y)) continue; var yr = String(y.getName()); if (/^\d{4}-\d{4}$/.test(yr)) out.push({ kind: 'event', folder: y, year: yr, path: n + ' › ' + yr }); }
    });
  });
  ['PiRaiders ' + Core.INV_FOLDER, 'PiRaiders ' + Core.INV_FOLDER + ' (private)'].forEach(function (n) { find(n).forEach(function (f) { out.push({ kind: 'inv', folder: f, year: '', path: n }); }); });
  return out;
}
/** Where a loose tree's contents go. */
function driveOutsideTarget_(t, main) {
  var S = Core.settingsMap(dbRead_(['Settings']));
  if (Core.dlOn(S)) {  // Q-052: Persistent Library › Equipment › Inventory; event files into Current year › Event files (Archives › <year> for an older one)
    var dl = t.kind === 'inv' ? dlNamed_(S, 'inventory', Core.INV_FOLDER) : dlNamed_(S, 'year-loose', Core.EVENT_FILES_FOLDER, { year: t.year, 'private': true });
    if (!dl) throw new Error('A folder on the way in PiRaiders is shared, so the ' + (t.kind === 'inv' ? 'inventory photos' : 'event files') + ' stay where they are.');
    return dl.folder;
  }
  if (t.kind === 'inv') return drivePrivateChild_(main, Core.INV_FOLDER);
  var y = driveYearFolder_(main, t.year); if (backupsShared_(y)) throw new Error('Your ' + t.year + ' folder is shared, so the event files stay where they are.');
  return drivePrivateChild_(y, Core.EVENT_FILES_FOLDER);
}
function driveKids_(folder) {
  var out = [], fo = folder.getFolders(), fi = folder.getFiles();
  while (fo.hasNext()) { var d = fo.next(); if (!importsTrashed_(d)) out.push({ obj: d, type: 'folder', name: String(d.getName()) }); }
  while (fi.hasNext()) { var f = fi.next(); if (!importsTrashed_(f)) out.push({ obj: f, type: 'file', name: String(f.getName()) }); }
  return out;
}
/** How many things in a folder are worth moving: its files, and its folders that hold something (one level down). */
function driveCount_(folder) { return driveKids_(folder).filter(function (k) { return k.type === 'file' || driveKids_(k.obj).length; }).length; }
/** Extra copies in the game folders (Event files › each game, and Media): [{ id, name, folder }] by Core.eventFilesExtras. keep: ids the Sheet uses. */
function driveExtras_(roots, keep) {
  var out = [];
  roots.forEach(function (ef) {
    var dirs = [ef], it = ef.getFolders(); while (it.hasNext()) { var d = it.next(); if (!importsTrashed_(d)) dirs.push(d); }
    dirs.forEach(function (d) {
      var files = [], fi = d.getFiles();
      while (fi.hasNext()) {
        var f = fi.next(); if (importsTrashed_(f)) continue;
        var mime = ''; try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
        var size = 0; try { size = mime.indexOf('google-apps') < 0 ? Number(f.getSize()) || 0 : 0; } catch (e) { size = 0; }
        var made = ''; try { made = new Date(f.getDateCreated()).toISOString(); } catch (e) { made = ''; }
        files.push({ id: String(f.getId()), name: String(f.getName()), size: size, created: made, shortcut: mime === 'application/vnd.google-apps.shortcut' || mime.indexOf('google-apps') >= 0 });  // Google files have no size: never compared
      }
      Core.eventFilesExtras(files, keep).forEach(function (x) { out.push({ id: x.id, name: x.name, folder: String(d.getName()) }); });
    });
  });
  return out;
}
/** The Event files folders to look in for extras: this year's (and last year's) in PiRaiders, and any loose ones. */
function driveExtrasRoots_(S, main) {
  var roots = [], seen = {};
  var add = function (f) { if (f && !seen[f.getId()]) { seen[f.getId()] = 1; roots.push(f); } };
  if (main) { var yi = main.getFolders(); while (yi.hasNext()) { var y = yi.next(); if (!importsTrashed_(y) && /^\d{4}-\d{4}$/.test(String(y.getName()))) { var e = y.getFoldersByName(Core.EVENT_FILES_FOLDER); while (e.hasNext()) { var g = e.next(); if (!importsTrashed_(g)) add(g); } } } }
  driveOutside_(S, main).forEach(function (t) { if (t.kind === 'event') add(t.folder); });
  return roots;
}
/** p: { } = check (changes nothing) · { move: true } = Bring them in · { undo: true } · { trash: [ids] }. */
function apiDriveOutside(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Event Files', 'Item Log']), S = Core.settingsMap(db), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders');
  var keep = []; (db['Event Files'] || []).forEach(function (r) { var id = String(r['Drive ID'] || ''); if (id) keep.push(id); }); (db['Item Log'] || []).forEach(function (r) { var id = String(r['File ID'] || ''); if (id) keep.push(id); });
  var shared = !!main && backupsShared_(main), ready = !!main && !shared, msg = '';
  if (p.move) {
    if (!ready) throw new Error(!main ? 'Make your ' + name + ' folder first (Put everything in one folder…).' : 'Your ' + name + ' folder is shared with someone who isn’t on My other accounts, so nothing moves into it.');
    var started = Date.now(), moved = [], failed = 0, left = 0;
    driveOutside_(S, main).forEach(function (t) {
      var to; try { to = driveOutsideTarget_(t, main); } catch (e) { failed++; return; }
      driveKids_(t.folder).forEach(function (k) {
        if (k.type === 'folder' && !driveCount_(k.obj)) return;  // an empty folder (left by a merge) stays where it is
        if (Date.now() - started > 240000) { left++; return; }
        try {
          var same = k.type === 'folder' ? to.getFoldersByName(k.name) : null, into = null;
          while (same && same.hasNext() && !into) { var c = same.next(); if (!importsTrashed_(c)) into = c; }
          if (into) { driveKids_(k.obj).forEach(function (g) { g.obj.moveTo(into); moved.push([String(g.obj.getId()), g.type, String(k.obj.getId())]); }); }  // a game folder that's already there takes the files
          else { k.obj.moveTo(to); moved.push([String(k.obj.getId()), k.type, String(t.folder.getId())]); }
        } catch (e) { failed++; }
      });
    });
    var lock = dbLock_(60000);
    try { var d = dbRead_(['Settings']), old = driveMoveRead_(Core.settingsMap(d)); dbSetting_(d, Core.DRIVE_MOVE_KEY, JSON.stringify({ at: dbNow_().slice(0, 16), items: (old ? old.items : []).concat(moved) })); dbBumpRevision_(d); dbWrite_(d, ['Settings']); }
    finally { lock.releaseLock(); }
    msg = moved.length ? 'Moved ' + moved.length + ' folder' + (moved.length === 1 ? '' : 's') + ' and file' + (moved.length === 1 ? '' : 's') + ' into ' + name + '. Links and the files on your events are unchanged. The empty folders they came from stay in My Drive: delete them when you like.' : 'Nothing was outside ' + name + '.';
    if (failed) msg += ' ' + failed + ' couldn’t be moved; press Bring them in again.'; if (left) msg += ' ' + left + ' more to go: press Bring them in again.';
  } else if (p.undo) {
    var rec = driveMoveRead_(S); if (!rec) throw new Error('There is nothing to put back.');
    var back = 0, keepRec = [];
    rec.items.slice().reverse().forEach(function (x) { try { var obj = x[1] === 'folder' ? DriveApp.getFolderById(x[0]) : DriveApp.getFileById(x[0]), to = DriveApp.getFolderById(x[2]); if (importsTrashed_(to)) throw new Error('gone'); obj.moveTo(to); back++; } catch (e) { keepRec.push(x); } });
    var lk = dbLock_(60000);
    try { var d2 = dbRead_(['Settings']); dbSetting_(d2, Core.DRIVE_MOVE_KEY, keepRec.length ? JSON.stringify({ at: rec.at, items: keepRec.reverse() }) : ''); dbBumpRevision_(d2); dbWrite_(d2, ['Settings']); } finally { lk.releaseLock(); }
    msg = 'Put ' + back + ' back where ' + (back === 1 ? 'it was' : 'they were') + '.' + (keepRec.length ? ' ' + keepRec.length + ' couldn’t be moved back.' : '');
  } else if (p.trash) {
    var want = {}; (p.trash || []).forEach(function (id) { want[String(id)] = 1; });
    var gone = 0; driveExtras_(driveExtrasRoots_(S, main), keep).forEach(function (x) { if (!want[x.id]) return; try { DriveApp.getFileById(x.id).setTrashed(true); gone++; } catch (e) { /* already gone */ } });  // only what is still an extra now
    msg = gone ? 'Put ' + gone + ' extra cop' + (gone === 1 ? 'y' : 'ies') + ' in Drive’s trash (Drive keeps them 30 days).' : 'No extra copies to trash.';
  }
  var S2 = p.move || p.undo ? Core.settingsMap(dbRead_(['Settings'])) : S;
  var outside = driveOutside_(S2, main).map(function (t) { return { kind: t.kind, path: t.path, count: driveCount_(t.folder) }; }).filter(function (t) { return t.count; });
  var extras = driveExtras_(driveExtrasRoots_(S2, main), keep);
  var r2 = driveMoveRead_(S2);
  var res = { main: main ? name : '', shared: shared, outside: outside, extras: extras.slice(0, 200), more: Math.max(0, extras.length - 200), undo: r2 ? { at: r2.at, count: r2.items.length } : null, message: msg };
  return p.move || p.undo ? Object.assign(viewFor_(dbReadAll_(), p.year || ''), res) : res;  // the page gets the new Settings row (Bring in's record)
}
function driveMoveRead_(S) { try { var r = JSON.parse(String(S[Core.DRIVE_MOVE_KEY] || '') || 'null'); return r && Array.isArray(r.items) && r.items.length ? r : null; } catch (e) { return null; } }

/* ---- 2.82.0 (R-117, decisions 2113–2127): your media lives in your own folder (PiRaiders Shared › 26-27, set in Home › Settings › Drive and
 * forms › Media), the TriCaster bookmarks it and the app only links to its files: no game folders, shortcuts, copies or Next game (2115). A file you
 * attach, and the app's own PDFs and slide pictures, go to their place in it (2116, 2117, 2124). Tidy up… (apiMediaTidy) points every event at the
 * original, trashes what the app made, moves your media into the layout and asks when it isn't sure (2119–2121), with Undo. */
/** Your media folder for the year, or null (not set, gone or in the trash). */
function mediaHome_(S, year) {
  var id = Core.mediaFolderId(S, year); if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; }
}
/** 2118: link sharing on (anyone with the link, or anyone at school)? Then nothing with students' names goes there. */
function mediaHomeOpen_(f) { var a = eventFileAccess_(f); return a === 'anyone' || a === 'school'; }
/** A folder by path under root, made when missing. */
function mediaPath_(root, path) {
  var f = root;
  (path || []).forEach(function (nm) { var it = f.getFoldersByName(String(nm)), got = null; while (it.hasNext() && !got) { var c = it.next(); if (!importsTrashed_(c)) got = c; } f = got || f.createFolder(String(nm)); });
  return f;
}
function mediaWhere_(root, path) { return [String(root.getName())].concat(path || []).join(' › '); }
/** Where a file goes in your media folder: { folder, where } or null (no media folder; or Scripts and Docs while link sharing is on: the private place). */
function mediaPlace_(S, year, path, ev, o) {
  if (Core.dlOn(S)) return dlPlace_(S, year, path, ev, o);  // Q-051
  var root = mediaHome_(S, year); if (!root || !path) return null;
  if (path[0] === Core.MEDIA_DOCS && mediaHomeOpen_(root)) return null;
  return { folder: mediaPath_(root, path), where: mediaWhere_(root, path) };
}
/** Q-051 (Q-045 part 1c): with Settings › Drive Layout on, a media place (what Core.mediaAttachHome answers) is its folder in the four-folder
 * layout under PiRaiders (Core.dlFromMedia: the venue's Library or Docs, Persistent Library › Sponsors), found or made: { folder, where }, or null
 * (no PiRaiders folder or a shared one; the venue isn't known; Docs while that folder has link sharing on): the caller files the old way. ev: the
 * event (an Events row as mediaEvent_ gives it, or a model event); o: { deck }. */
function dlPlace_(S, year, path, ev, o) {
  if (!path) return null;
  var main = driveMainFolder_(S); if (!main || backupsShared_(main)) return null;
  var to = Core.dlFromMedia(path, ev || null, { deck: o && o.deck, year: year, active: S['Active School Year'] }); if (!to) return null;
  if (to[to.length - 1] === 'Docs') {  // 2118: nothing with crew names in a shared folder (bug-check: any folder on the way down, shared with anyone: the old Event files rule)
    var g = main; for (var i = 0; i < to.length; i++) { g = mediaPath_(g, [to[i]]); if (backupsShared_(g)) return null; }
  }
  var f = mediaPath_(main, to);
  return { folder: f, where: mediaWhere_(main, to) };
}
/** Q-051: a folder by path under PiRaiders, only found (never made), or null. */
function dlFind_(S, path) {
  var f = driveMainFolder_(S); if (!f) return null;
  for (var i = 0; i < path.length; i++) { var it = f.getFoldersByName(String(path[i])), got = null; while (it.hasNext() && !got) { var c = it.next(); if (!importsTrashed_(c)) got = c; } if (!got) return null; f = got; }
  return f;
}
/* ---- Q-052 (Q-045 part 1d, his row 5): Settings › General › Backup and move › Reorganize the Drive folder…. The list first (Core.dlPlan over a
 * read-only listing of PiRaiders), then Move, then Undo. Move writes its record before it moves anything, makes the four folders, merges a folder
 * into one of the same name already there (mediaMergeMove_), copies a file Google won't move (someone else's) so he owns it, stops before Apps
 * Script's 6-minute limit (the page presses again and it carries on from the record), and turns Settings › Drive Layout on last. Undo puts every
 * item back and turns it off. Nothing is deleted: an emptied folder goes to Drive's trash, where Undo finds it. Archives is never shared. */
var DL_MOVE_MS_ = 240000, DL_REC_NAME_ = 'PiRaiders Drive layout record.json';
/** The listing Core.dlPlan reads: the top of PiRaiders, this year's folder, its Exports, its Media and Event files (six deep) and Quick Edits.
 * [{ id, name, type, parent, path, mime, shared }], at most 3000. skip: the record file's id. */
function dlScan_(main, active, skip) {
  var items = [], deep = [Core.EVENT_FILES_FOLDER, Core.EVENT_FILES_FOLDER + ' (private)', Core.MEDIA_FOLDER_NAME];
  var walk = function (folder, path, depth) {
    driveKids_(folder).forEach(function (k) {
      if (items.length >= 3000) return;
      var id = String(k.obj.getId()); if (id === skip) return;
      var mime = ''; try { mime = k.type === 'folder' ? '' : String(k.obj.getMimeType() || ''); } catch (e) { mime = ''; }
      var it = { id: id, name: k.name, type: k.type, parent: String(folder.getId()), path: path, mime: mime };
      if (k.type === 'folder' && backupsShared_(k.obj)) it.shared = true;
      items.push(it);
      if (k.type !== 'folder') return;
      var into = !path.length ? (k.name === active || k.name === Core.MEDIA_MINE) :
        path.length === 1 && path[0] === active ? (k.name === Core.EXPORTS_FOLDER || deep.indexOf(k.name) >= 0) :
        path[0] === active && deep.indexOf(path[1]) >= 0 && depth < 6;
      if (into) walk(k.obj, path.concat([k.name]), depth + 1);
    });
  };
  walk(main, [], 0);
  return items;
}
/** The plan as the page shows it, and the listing it came from. */
function dlReorgPlan_(S, main, skip) {
  var db = dbReadAll_(), active = String(S['Active School Year'] || ''), M = Core.buildModel(db, { year: active, now: dbNow_().slice(0, 16) });
  var items = dlScan_(main, active, skip);
  return { items: items, P: Core.dlPlan({ items: items }, { active: active, workbook: String(dbSs_().getId()), known: Core.dlKnown(db, S), M: M }) };
}
/** The record: { at, moves: [[id, type, old parent id, old name]], trash: [[id, type]], copies: [[copy id, original id]], made: [folder ids],
 * plan: [[id, type, old parent id]] (written before anything moves), done: { id: 1 }, failed: [names] }, or null. */
function dlRecRead_(S) {
  var s = Core.dlMoveRead(S); if (!s) return null;
  try { var r = JSON.parse(String(DriveApp.getFileById(s.file).getBlob().getDataAsString() || '') || 'null'); if (r) { r.file = s.file; return r; } } catch (e) { /* gone */ }
  return null;
}
/** The record's file alone (no Settings write): saved during a pass, so a run cut off part-way still leaves Undo every move made. */
function dlRecFile_(main, rec) {
  var f = null;
  if (rec.file) { try { f = DriveApp.getFileById(rec.file); } catch (e) { f = null; } }
  if (!f) f = main.createFile(DL_REC_NAME_, '', 'application/json');
  rec.file = String(f.getId()); f.setContent(JSON.stringify(rec));
}
/** Write the record (its file at the top of PiRaiders, then the Settings summary) and, when on is true or false, Settings › Drive Layout. */
function dlRecWrite_(main, rec, on) {
  if (rec) dlRecFile_(main, rec);
  var lock; try { lock = dbLock_(60000); } catch (e) { lock = dbLock_(120000); }  // the moves are done: wait longer rather than lose their Undo
  try {
    var d = dbRead_(['Settings']);
    dbSetting_(d, Core.DL_MOVE_KEY, rec ? JSON.stringify({ at: rec.at, file: rec.file, count: (rec.moves || []).length + (rec.trash || []).length + (rec.copies || []).length, finished: rec.finished || '' }) : '');
    if (on === true) dbSetting_(d, Core.DL_KEY, Core.DL_ON); else if (on === false) dbSetting_(d, Core.DL_KEY, '');
    dbBumpRevision_(d); dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
}
/** Move: everything in the plan (and each asked one he answered) into the four folders. answers: { id: path | null }. → { message, left } */
function dlReorgMove_(S, main, answers) {
  var deadline = Date.now() + DL_MOVE_MS_, me = importsMe_(), rec = dlRecRead_(S);
  if (rec && rec.finished) throw new Error('Your Drive folder is already reorganized. Undo puts it back first.');
  var arch = dlFind_(S, ['Archives']);
  if (arch && backupsShared_(arch)) throw new Error('PiRaiders › Archives is shared with someone. Stop sharing it in Drive, then press Move again: Archives is never shared.');
  var x = dlReorgPlan_(S, main, rec ? rec.file : ''), P = x.P, byId = {};
  x.items.forEach(function (it) { byId[it.id] = it; });
  var list = P.moves.slice();
  P.asks.forEach(function (a) {  // only a place the list offered for it (checked here, whatever the page sent)
    var want = answers && Object.prototype.hasOwnProperty.call(answers, a.id) ? answers[a.id] : null; if (!Array.isArray(want)) return;
    var ok = a.choices.filter(function (c) { return c.to && c.to.join('\n') === want.map(String).join('\n'); })[0];
    if (ok) list.push({ id: a.id, name: a.name, type: a.type, to: ok.to });
  });
  if (!rec) rec = { at: dbNow_().slice(0, 16), moves: [], trash: [], copies: [], made: [], plan: [], done: {}, failed: [] };
  var known = {}; rec.plan.forEach(function (p) { known[p[0]] = 1; });
  list.forEach(function (m) { if (!known[m.id] && byId[m.id]) rec.plan.push([m.id, m.type, byId[m.id].parent, String(byId[m.id].name)]); });  // its old name too (bug-check)
  dlRecWrite_(main, rec);  // the record first: a stop part-way through can always be undone
  P.make.forEach(function (path) { dropTidyPath_(main, path, rec.made); });
  var left = 0, failed = [], kept = 0, sinceSave = 0;
  list.forEach(function (m) {
    if (rec.done[m.id]) return;
    if (Date.now() > deadline) { left++; return; }
    if (m.shared && m.to[0] === 'Archives') { kept++; rec.done[m.id] = 1; return; }  // Archives is never shared: a shared folder stays where it is
    try {
      var isF = m.type === 'folder', obj = isF ? DriveApp.getFolderById(m.id) : DriveApp.getFileById(m.id), target = dropTidyPath_(main, m.to, rec.made);
      if (importsOwned_(obj, me)) {
        var nm = String(obj.getName()), n0 = rec.moves.length;
        mediaMergeMove_(obj, isF, target, rec, 0, deadline);
        if (!isF && m.rename && m.rename !== nm) { obj.setName(m.rename); if (rec.moves.length === n0) rec.moves.push([m.id, 'file', String(target.getId()), nm]); }
      } else if (!isF) {  // his row 4: Google won't move someone else's file, so the copy is his
        var cp = obj.makeCopy(m.rename || String(obj.getName()), target); rec.copies.push([String(cp.getId()), m.id]);
      } else throw new Error('it belongs to someone else');
      rec.done[m.id] = 1;
      if (isF || m.rename || ++sinceSave >= 10) { dlRecFile_(main, rec); sinceSave = 0; }  // bug-check: a run cut off mid-pass still leaves Undo every move (merges and renames at once)
    } catch (e) {
      if (String(e && e.message) === 'MEDIA_TIME') { left++; return; }
      failed.push(m.name); console.warn('Reorganize: ' + m.name + ' stayed (' + e.message + ')');
    }
  });
  if (!left) {  // the folders the plan emptied, deepest first, only when nothing is left in them
    P.emptied.slice().sort(function (a, b) { return b.from.split(' › ').length - a.from.split(' › ').length; }).forEach(function (e) {
      try { var fo = DriveApp.getFolderById(e.id); if (!importsTrashed_(fo) && !driveKids_(fo).length) { fo.setTrashed(true); rec.trash.push([e.id, 'folder']); } } catch (er) { /* gone already */ }
    });
    rec.finished = dbNow_().slice(0, 16);
  }
  rec.failed = (rec.failed || []).concat(failed);
  dlRecWrite_(main, rec, left ? undefined : true);  // the switch goes on last
  var n = rec.moves.length + rec.copies.length;
  return { left: left, message: left ? 'Moved ' + Core.plural(n, 'folder or file', 'folders and files') + ' so far. ' + left + ' more to go: it carries on now.' :
    'Your Drive folder is reorganized: ' + Core.plural(n, 'folder or file', 'folders and files') + ' moved' + (rec.copies.length ? ' (' + Core.plural(rec.copies.length, 'file') + ' someone else owns copied, so the copy is yours)' : '') + '. New files go into the four folders from now on.' +
    (failed.length ? ' ' + Core.plural(failed.length, 'thing') + ' stayed where ' + (failed.length === 1 ? 'it was' : 'they were') + ': ' + failed.slice(0, 3).join(', ') + (failed.length > 3 ? '…' : '') + '.' : '') + (kept ? ' ' + Core.plural(kept, 'shared folder') + ' stayed out of Archives.' : '') + ' Undo puts it all back.' };
}
/** Undo: the trash first, then every move backwards (names too), then anything the record says moved but isn't back; the copies Move made and the
 * folders it made, once empty, go to the trash. The switch goes off at once. → { message, left } */
function dlReorgUndo_(S, main) {
  var rec = dlRecRead_(S); if (!rec) throw new Error('There is nothing to undo.');
  var deadline = Date.now() + DL_MOVE_MS_, back = 0, bad = 0, left = 0;
  var get = function (id, type) { return type === 'folder' ? DriveApp.getFolderById(id) : DriveApp.getFileById(id); };
  var parentOf = function (o) { var ps = o.getParents(); return ps.hasNext() ? String(ps.next().getId()) : ''; };
  var keep = function (arr, fn) { var out = []; arr.forEach(function (x) { if (Date.now() > deadline) { out.push(x); left++; return; } try { fn(x); back++; } catch (e) { bad++; } }); return out; };
  rec.trash = keep(rec.trash || [], function (t) { get(t[0], t[1]).setTrashed(false); });
  rec.moves = keep((rec.moves || []).slice().reverse(), function (m) { var o = get(m[0], m[1]); if (m[2] && parentOf(o) !== m[2]) o.moveTo(DriveApp.getFolderById(m[2])); if (m[3] && String(o.getName()) !== m[3]) o.setName(m[3]); }).reverse();
  rec.plan = keep(rec.plan || [], function (p) { var o = get(p[0], p[1]), did = false; if (p[2] && parentOf(o) !== p[2]) { o.moveTo(DriveApp.getFolderById(p[2])); did = true; } if (p[3] && String(o.getName()) !== p[3]) { o.setName(p[3]); did = true; } if (!did) back--; });
  rec.copies = keep(rec.copies || [], function (c) { DriveApp.getFileById(c[0]).setTrashed(true); });
  if (!left) {
    (rec.made || []).slice().reverse().forEach(function (id) { try { var f = DriveApp.getFolderById(id); if (!driveKids_(f).length) f.setTrashed(true); } catch (e) { /* gone */ } });
    try { DriveApp.getFileById(rec.file).setTrashed(true); } catch (e) { /* gone */ }
    dlRecWrite_(main, null, false);
  } else { delete rec.finished; rec.done = {}; dlRecWrite_(main, rec, false); }
  return { left: left, message: left ? 'Put ' + Core.plural(back, 'thing') + ' back so far. ' + left + ' more to go: it carries on now.' :
    'Put ' + Core.plural(back, 'thing') + ' back as ' + (back === 1 ? 'it was' : 'they were') + '. The app files the old way again.' + (bad ? ' ' + bad + ' couldn’t be (moved or deleted in Drive since).' : '') };
}
/** p: {} the list; { move: true, answers } Move; { undo: true } Undo. → { main, state, plan, message, more } (with the page's data after a change). */
function apiDriveReorganize(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders'), r = null;
  if (!main) throw new Error('Make your ' + name + ' folder first (Settings › General › Drive and forms › Put everything in one folder…).');
  if (!p.undo && backupsShared_(main)) throw new Error('Your ' + String(main.getName()) + ' folder is shared with someone, so nothing moves in it. Stop sharing it in Drive, then try again.');
  if (p.move) r = dlReorgMove_(S, main, p.answers || {});
  else if (p.undo) r = dlReorgUndo_(S, main);
  var S2 = r ? Core.settingsMap(dbRead_(['Settings'])) : S, st = Core.dlState(S2), res = { main: String(main.getName()), state: st, message: r ? r.message : '', more: r ? r.left : 0 };
  if (!st.finished && !(r && r.left)) {
    var rec = Core.dlMoveRead(S2), P = dlReorgPlan_(S2, main, rec ? rec.file : '').P;
    res.plan = { moves: P.moves, stays: P.stays, asks: P.asks, emptied: P.emptied.length, later: P.later, make: P.make.length };
  }
  return r ? Object.assign(viewFor_(dbReadAll_(), p.year || ''), res) : res;
}
/* ---- Q-047 (Q-027 part 3; his rows 4, 6, 7, 8): Start the next school year › Archive last year. Current year's contents move into Archives ›
 * <year> at the same place (Core.dlSweepPlan); the Current year folders never move, so links and bookmarks stay. The page calls go again and
 * again while the window is open: the first call writes the record (every planned move with its old folder and name) before anything moves, each
 * call stops after DL_SWEEP_MS_, and the last one checks Current year again. A file someone else owns is copied (his row 4: the copy is his);
 * Archives is never shared (row 8). Undo puts it all back. Nothing is deleted. */
var DL_SWEEP_MS_ = 60000, DL_SWEEP_LIST_MS_ = 180000, DL_SWEEP_REC_ = 'PiRaiders archive sweep record.json', DL_SWEEP_CAP_ = 40000;  // a call: the listing (3 min) or the moves (1 min) and the end check
/** The day a Drive item was made, in Chicago ('' when Drive won't say). */
function dlDay_(o) { try { return String(Core.nowIn('America/Chicago', o.getDateCreated()) || '').slice(0, 10); } catch (e) { return ''; } }
/** Everything under Current year (Tang Drop Off sweeps into its own Archive, so it isn't read), a folder at a time until the deadline (at least
 * one folder a call). carry: what an earlier call listed ({ items, todo }), so a big Current year is listed over several calls. → { items, todo, more }
 * (bug-check: a listing cut short is never planned or checked as if it were whole). */
function dlSweepScan_(cur, deadline, carry) {
  var c = carry && Array.isArray(carry.todo) ? carry : { items: [], todo: [[String(cur.getId()), ['Current year'], 0]] }, first = true;
  while (c.todo.length && (first || Date.now() <= deadline) && c.items.length < DL_SWEEP_CAP_) {
    first = false;
    var t = c.todo.shift(), folder = null;
    try { folder = DriveApp.getFolderById(t[0]); } catch (e) { folder = null; }
    if (!folder) continue;
    driveKids_(folder).forEach(function (k) {
      var it = { id: String(k.obj.getId()), name: k.name, type: k.type, parent: t[0], path: t[1], created: dlDay_(k.obj) };
      if (k.type === 'folder' && backupsShared_(k.obj)) it.shared = true;
      c.items.push(it);
      if (k.type === 'folder' && t[2] < 12 && !(t[1].length === 1 && k.name === 'Tang Drop Off')) c.todo.push([it.id, t[1].concat([k.name]), t[2] + 1]);
    });
  }
  if (c.todo.length && c.items.length >= DL_SWEEP_CAP_) throw new Error('Current year holds more than ' + DL_SWEEP_CAP_ + ' files and folders, too many to archive here. Nothing was moved; move last year’s things into Archives in Drive.');
  return { items: c.items, todo: c.todo, more: c.todo.length > 0 };
}
/** What stays in Current year whatever its date: the app's things for a later school year, and files someone else owns that an earlier sweep
 * already copied into Archives. → { id: why } */
function dlSweepKeep_(db, S, year) {
  var keep = {}, known = Core.dlKnown(db, S);
  Object.keys(known).forEach(function (id) { var k = known[id]; if (Core.dlOlder(year, k.year)) keep[id] = Core.str(k.what) + ' belongs to ' + k.year; });
  Object.keys(S).forEach(function (k) {
    var m = /^Archive Sweep: (\d{4}-\d{4})$/.exec(k); if (!m || m[1] === year) return;
    var r = dlSweepRecOf_(S, m[1]); if (!r) return;
    (r.copies || []).forEach(function (c) { keep[c[1]] = 'someone else owns it, and its copy went into Archives › ' + r.year; });
  });
  return keep;
}
/** A year's sweep record (its file, named in Settings › Archive Sweep: <year>), or null. */
function dlSweepRecOf_(S, year) {
  var s = Core.dlSweepRead(S, year); if (!s) return null;
  try { var r = JSON.parse(String(DriveApp.getFileById(s.file).getBlob().getDataAsString() || '') || 'null'); if (r) { r.file = s.file; r.year = year; return r; } } catch (e) { /* gone */ }
  return null;
}
/** Save the record's file (in Archives › <year>) and, unless fileOnly, its Settings summary (rec null clears it). */
function dlSweepSave_(main, year, rec, fileOnly) {
  if (rec) {
    var f = null;
    if (rec.file) { try { f = DriveApp.getFileById(rec.file); } catch (e) { f = null; } }
    if (!f) f = dropTidyPath_(main, ['Archives', year], rec.made || []).createFile(DL_SWEEP_REC_, '', 'application/json');
    rec.file = String(f.getId()); f.setContent(JSON.stringify(rec));
  }
  if (fileOnly) return;
  var lock; try { lock = dbLock_(60000); } catch (e) { lock = dbLock_(120000); }  // the moves are done: wait longer rather than lose their Undo
  try {
    var d = dbRead_(['Settings']);
    dbSetting_(d, Core.DL_SWEEP_KEY + ': ' + year, rec ? JSON.stringify({ at: rec.at, file: rec.file, count: rec.moves.length + rec.copies.length + rec.trash.length, finished: rec.finished || '', moved: rec.moves.length, copied: rec.copies.length, left: rec.left || 0 }) : '');
    dbBumpRevision_(d); dbWrite_(d, ['Settings']);
  } finally { lock.releaseLock(); }
}
/** One call of the sweep. → { left (planned moves not made yet), message } */
function dlSweepGo_(S, main, cur, year) {
  var deadline = Date.now() + DL_SWEEP_MS_, me = importsMe_(), rec = dlSweepRecOf_(S, year);
  if (rec && rec.finished) return { left: 0, message: 'Current year was already archived into Archives › ' + year + ' (' + rec.finished + '). Undo is in Settings › General › Backup and move.' };
  var db = dbReadAll_();
  if (!rec || rec.listing) {  // the listing, over as many calls as it takes; nothing moves until it is whole
    var sc = dlSweepScan_(cur, Date.now() + DL_SWEEP_LIST_MS_, rec ? rec.listing : null);
    if (!rec) rec = { at: dbNow_().slice(0, 16), plan: [], done: {}, moves: [], trash: [], copies: [], made: [], failed: 0, stays: 0 };
    if (sc.more) { rec.listing = { items: sc.items, todo: sc.todo }; dlSweepSave_(main, year, rec); return { left: sc.todo.length, message: 'Listing Current year: ' + Core.plural(sc.items.length, 'thing') + ' so far. It carries on now.' }; }
    var P = Core.dlSweepPlan({ items: sc.items }, { year: year, cutoff: Core.dlSweepCutoff(S, db, year), keep: dlSweepKeep_(db, S, year) }), byId = {};
    sc.items.forEach(function (it) { byId[it.id] = it; });
    delete rec.listing; rec.plan = P.moves.map(function (m) { return [m.id, m.type, byId[m.id].parent, m.name, m.to]; }); rec.stays = P.stays.length;
    dlSweepSave_(main, year, rec);  // the record first: a stop part-way through can always be undone
    if (rec.plan.length) return { left: rec.plan.length, message: 'Found ' + Core.plural(rec.plan.length, 'thing') + ' to archive. It carries on now.' };  // the listing has had this call's time
  }
  var left = 0, sinceSave = 0, tried = 0;
  rec.plan.forEach(function (p) {
    if (rec.done[p[0]]) return;
    if (Date.now() > deadline && tried) { left++; return; }  // at least one a call, so the page's calls always get somewhere
    tried++;
    try {
      var isF = p[1] === 'folder', obj = isF ? DriveApp.getFolderById(p[0]) : DriveApp.getFileById(p[0]);
      if (importsTrashed_(obj) || String((mediaParent_(obj) || { getId: function () { return ''; } }).getId()) !== p[2]) { rec.done[p[0]] = 1; return; }  // moved or trashed in Drive since: left as it is
      var target = dropTidyPath_(main, p[4], rec.made);
      if (backupsShared_(target)) throw new Error('Archives is shared');
      if (importsOwned_(obj, me)) mediaMergeMove_(obj, isF, target, rec, 0, Math.max(deadline, Date.now() + 5000));
      else if (!isF) { rec.copies.push([String(obj.makeCopy(String(obj.getName()), target).getId()), p[0]]); sinceSave = 10; }  // his row 4: the copy is his (saved at once: a resume never copies it twice)
      else throw new Error('it belongs to someone else');
      rec.done[p[0]] = 1;
      if (isF || ++sinceSave >= 10) { dlSweepSave_(main, year, rec, true); sinceSave = 0; }  // a run cut off mid-pass still leaves Undo every move
    } catch (e) {
      if (String(e && e.message) === 'MEDIA_TIME') { left++; return; }
      rec.done[p[0]] = 1; rec.failed++; console.warn('Archive last year: one ' + (p[1] === 'folder' ? 'folder' : 'file') + ' stayed (' + e.message + ')');  // never its name: a student's upload
    }
  });
  if (!left) {  // the empty check: what is still in Current year that should have gone (listed over as many calls as it takes)
    var again = dlSweepScan_(cur, Date.now() + DL_SWEEP_LIST_MS_ / 2, rec.check || null), keep = dlSweepKeep_(db, S, year);
    if (again.more) { rec.check = { items: again.items, todo: again.todo }; dlSweepSave_(main, year, rec); return { left: again.todo.length, message: 'Checking Current year is empty… It carries on now.' }; }
    delete rec.check;
    rec.copies.forEach(function (c) { keep[c[1]] = 'copied'; });
    var Q = Core.dlSweepPlan({ items: again.items }, { year: year, cutoff: Core.dlSweepCutoff(S, db, year), keep: keep });
    rec.left = Q.files + Q.folders; rec.finished = dbNow_().slice(0, 16);
  }
  dlSweepSave_(main, year, rec);
  var n = rec.moves.length, cp = rec.copies.length;
  return { left: left, message: left ? 'Archived ' + Core.plural(n + cp, 'thing') + ' so far. ' + left + ' more to go: it carries on now.' :
    'Current year is archived into Archives › ' + year + ': ' + Core.plural(n, 'file or folder', 'files and folders') + ' moved' + (cp ? ', ' + Core.plural(cp, 'file') + ' someone else owns copied (the copy is yours; the original stays)' : '') + '.' +
    (rec.stays ? ' ' + Core.plural(rec.stays, 'thing') + ' added after the last day of school (or for next year) stayed.' : '') +
    (rec.failed ? ' ' + Core.plural(rec.failed, 'thing') + ' couldn’t be moved: look in Current year.' : '') +
    (rec.left ? ' Current year still holds ' + Core.plural(rec.left, 'thing') + ' that should have gone: move ' + (rec.left === 1 ? 'it' : 'them') + ' into Archives › ' + year + ' in Drive.' : ' Every Current year folder is empty and keeps its link.') + ' Undo is in Settings › General › Backup and move.' };
}
/** Undo a year's sweep: every move backwards (names too), the copies to the trash, the folders it made (once empty) to the trash. → { left, message } */
function dlSweepUndo_(S, main, year) {
  var rec = dlSweepRecOf_(S, year); if (!rec) throw new Error('There is nothing to undo.');
  var deadline = Date.now() + DL_SWEEP_MS_, back = 0, bad = 0, left = 0;
  var get = function (id, type) { return type === 'folder' ? DriveApp.getFolderById(id) : DriveApp.getFileById(id); };
  var parentOf = function (o) { var ps = o.getParents(); return ps.hasNext() ? String(ps.next().getId()) : ''; };
  var keep = function (arr, fn) { var out = []; arr.forEach(function (x) { if (Date.now() > deadline) { out.push(x); left++; return; } try { fn(x); back++; } catch (e) { bad++; } }); return out; };
  rec.trash = keep(rec.trash || [], function (t) { get(t[0], t[1]).setTrashed(false); });
  rec.moves = keep((rec.moves || []).slice().reverse(), function (m) { var o = get(m[0], m[1]); if (m[2] && parentOf(o) !== m[2]) o.moveTo(DriveApp.getFolderById(m[2])); if (m[3] && String(o.getName()) !== m[3]) o.setName(m[3]); }).reverse();
  rec.copies = keep(rec.copies || [], function (c) { DriveApp.getFileById(c[0]).setTrashed(true); });
  if (!left) {
    try { DriveApp.getFileById(rec.file).setTrashed(true); } catch (e) { /* gone */ }
    (rec.made || []).slice().reverse().forEach(function (id) { try { var f = DriveApp.getFolderById(id); if (!driveKids_(f).length) f.setTrashed(true); } catch (e) { /* gone */ } });
    dlSweepSave_(main, year, null);
  } else { delete rec.finished; dlSweepSave_(main, year, rec); }
  return { left: left, message: left ? 'Put ' + Core.plural(back, 'thing') + ' back so far. ' + left + ' more to go: it carries on now.' :
    'Put ' + Core.plural(back, 'thing') + ' back into Current year.' + (bad ? ' ' + bad + ' couldn’t be (moved or deleted in Drive since).' : '') };
}
/** p: { from, look: true } the line's counts (reads only); { from, go: true } one call of the sweep; { from, undo: true } one call of Undo.
 * → look: { on, why, files, folders, stays, more }; go and undo: { left, message } (with the page's data when done). Owner only. */
function apiArchiveSweep(p) {
  ownerOnly_(); p = p || {};
  var year = String(p.from || '');
  if (!/^\d{4}-\d{4}$/.test(year)) throw new Error('Pick the school year first.');
  var S = Core.settingsMap(dbRead_(['Settings'])), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders');
  if (!Core.dlOn(S) || !main) { if (p.look) return { on: false }; throw new Error('Your ' + name + ' folder doesn’t use the four folders yet (Settings › General › Backup and move › Reorganize the Drive folder…).'); }
  if (backupsShared_(main) && !p.undo) { if (p.look) return { on: false, why: 'Your ' + name + ' folder is shared, so nothing in it moves. Stop sharing it in Drive, then archive Current year from Settings › General › Backup and move.' }; throw new Error('Your ' + name + ' folder is shared with someone, so nothing moves in it. Stop sharing it in Drive, then try again.'); }
  var arch = dlFind_(S, ['Archives']);
  if (arch && backupsShared_(arch) && !p.undo) { var w = name + ' › Archives is shared with someone. Stop sharing it in Drive: Archives is never shared.'; if (p.look) return { on: false, why: w }; throw new Error(w); }
  var cur = dlFind_(S, ['Current year']);
  if (!cur && !p.undo) { if (p.look) return { on: false, why: name + ' › Current year can’t be found, so nothing is archived.' }; throw new Error(name + ' › Current year can’t be found.'); }
  if (p.look) {
    var rec = Core.dlSweepRead(S, year);
    if (rec && rec.finished) return { on: true, done: rec.finished };
    var db = dbReadAll_(), sc = dlSweepScan_(cur, Date.now() + 30000), P = Core.dlSweepPlan({ items: sc.items }, { year: year, cutoff: Core.dlSweepCutoff(S, db, year), keep: dlSweepKeep_(db, S, year) });
    return { on: true, files: P.files, folders: P.folders, stays: P.stays.length, more: sc.more, started: !!rec };
  }
  var r = p.undo ? dlSweepUndo_(S, main, year) : dlSweepGo_(S, main, cur, year);
  return r.left ? r : Object.assign(viewFor_(dbReadAll_(), p.year || ''), r);
}
/** An Events row as the rules see an event. */
function mediaEvent_(e) { return { key: String(e['Event Key'] || ''), date: String(e['Event Date'] || ''), name: String(e['Event Name'] || ''), type: String(e['Event Type'] || ''), venue: String(e.Venue || '') }; }
/** Is f in Scripts and Docs (or a folder in it) in your media folder? The app replaces its own old PDFs only there or in Event files. */
function mediaInDocs_(f, root) {
  if (!root) return false; var p = mediaParent_(f), rid = String(root.getId());
  for (var i = 0; p && i < 3; i++) { var gp = mediaParent_(p); if (String(p.getName()) === Core.MEDIA_DOCS && gp && String(gp.getId()) === rid) return true; p = gp; }
  return false;
}
/** The undo record of the last Tidy up…. */
function mediaTidyRead_(S) { try { var r = JSON.parse(String(S[Core.MEDIA_TIDY_KEY] || '') || 'null'); return r && (r.moves || []).length + (r.trash || []).length + (r.rows || []).length ? r : null; } catch (e) { return null; } }
/** Everything Tidy up… looks at: your media folder (four folders deep) and the app's own trees (Event files, Next game).
 * [{ id, name, mime, size, folder, parent, path, desc, shortcut, created, app }], at most 3000. */
function mediaScan_(S, year, root, main) {
  var items = [], seen = {}, cap = 3000;
  var push = function (obj, isFolder, parent, path, app) {
    var id = String(obj.getId()); if (seen[id] || items.length >= cap) return null; seen[id] = 1;
    var mime = ''; try { mime = String(obj.getMimeType() || ''); } catch (e) { mime = ''; }
    var size = 0; try { size = !isFolder && mime.indexOf('google-apps') < 0 ? Number(obj.getSize()) || 0 : 0; } catch (e) { size = 0; }
    var desc = ''; try { desc = isFolder ? '' : String(obj.getDescription() || ''); } catch (e) { desc = ''; }
    var it = { id: id, name: String(obj.getName()), mime: mime, size: size, folder: !!isFolder, parent: parent, path: path, desc: desc, shortcut: mime === 'application/vnd.google-apps.shortcut', app: app || '' };
    items.push(it); return it;
  };
  var walk = function (folder, path, app, depth) {
    driveKids_(folder).forEach(function (k) {
      if (k.type === 'folder') { var fp = path.concat([k.name]), fi = push(k.obj, true, String(folder.getId()), fp, app); if (fi && depth < 4) walk(k.obj, fp, app, depth + 1); }
      else push(k.obj, false, String(folder.getId()), path, app);
    });
  };
  if (root) walk(root, [], '', 1);
  mediaAppRoots_(S, year, main).forEach(function (ef) { walk(ef, [], 'ef', 1); });
  var ng = nextGameFolder_(S); if (ng) { var top = push(ng.folder, true, 'NEXT', [], 'next'); if (top) walk(ng.folder, [], 'next', 2); }
  return items;
}
/** This year's Event files folders: PiRaiders › <year> › Event files, and My Drive › PiRaiders Event files › <year> from before 2.81.2. */
function mediaAppRoots_(S, year, main) {
  var roots = [], seen = {}, add = function (f) { if (f && !seen[f.getId()]) { seen[f.getId()] = 1; roots.push(f); } };
  if (main) { var y = driveYearFind_(main, year); if (y) { var e = y.getFoldersByName(Core.EVENT_FILES_FOLDER); while (e.hasNext()) { var g = e.next(); if (!importsTrashed_(g)) add(g); } } }
  driveOutside_(S, main).forEach(function (t) { if (t.kind === 'event' && t.year === year) add(t.folder); });
  return roots;
}
/** Originals named on Event Files rows ("Original: …") that can't be opened or are in the trash: those rows keep their copy. */
function mediaMissing_(db) {
  var out = [], seen = {};
  (db['Event Files'] || []).forEach(function (r) {
    var m = /Original: (\S+)/.exec(String(r.Notes || '')), id = m ? Core.driveFileId(m[1].replace(/[,;)]+$/, '')) : ''; if (!id || seen[id]) return; seen[id] = 1;
    try { if (importsTrashed_(DriveApp.getFileById(id))) out.push(id); } catch (e) { out.push(id); }
  });
  return out;
}
/* ---- 2.83.0 (your Nov 9 change, decisions 2138–2146): your media lives in PiRaiders › <year> › Media, and PiRaiders Shared retires. */
/** The layout inside a media folder (2114): each venue's Ads, Promos, Hype Videos and Events, Scripts and Docs, Quick Edits. */
function mediaLayout_(root) {
  Core.MEDIA_VENUES.forEach(function (v) { Core.MEDIA_SUBS.forEach(function (sub) { mediaPath_(root, [v, sub]); }); });
  mediaPath_(root, [Core.MEDIA_DOCS]); mediaPath_(root, [Core.MEDIA_MINE]);
}
/** PiRaiders › <year> › Media with the layout (found when it's there, made when not). */
function mediaMakeIn_(main, year) { var media = driveChild_(driveYearFolder_(main, year), Core.MEDIA_FOLDER_NAME); mediaLayout_(media); return media; }
/* ---- R-117 part 2 (row 24b; decisions 2123, 2126): Start the next school year makes PiRaiders › <next year> › Media with the same folders and
 * moves (not copies) the hype videos and returning sponsors' ads you tick into it; last year's links still open them (a move keeps the file). */
/** Everything directly inside each venue's Hype Videos and Ads in a media folder (found, never made): [{ id, name, folder, venue, sub }]. */
function mediaRollKids_(root) {
  var out = [], find = function (f, nm) { var it = f.getFoldersByName(String(nm)); while (it.hasNext()) { var c = it.next(); if (!importsTrashed_(c)) return c; } return null; };
  Core.MEDIA_VENUES.forEach(function (v) {
    var vf = find(root, v); if (!vf) return;
    ['Hype Videos', 'Ads'].forEach(function (sub) {
      var sf = find(vf, sub); if (!sf) return;
      driveKids_(sf).forEach(function (k) { if (k.type === 'file' && /shortcut/.test(String(k.obj.getMimeType ? k.obj.getMimeType() : ''))) return; out.push({ id: String(k.obj.getId()), name: k.name, folder: k.type === 'folder', venue: v, sub: sub }); });
    });
  });
  return out;
}
/** The roll-over's media line. p: { from }. → { on: false, why } (no media folder this year, or no PiRaiders folder to make next year's in)
 * or { on: true, from: where it is now, list: Core.mediaRollList }. Changes nothing. */
function apiMediaRollList(p) {
  ownerOnly_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), from = String(p.from || S['Active School Year'] || ''), main = driveMainFolder_(S);
  var root = mediaHome_(S, from);
  if (!root) return { on: false, why: Core.mediaFolderId(S, from) ? 'This year’s media folder can’t be opened, so next year’s isn’t made. Make it later in Settings › General › Drive and forms › Media.' : '' };
  if (!main || backupsShared_(main)) return { on: false, why: 'Next year’s media folder goes in your PiRaiders folder: make it (Put everything in one folder…) and keep it private, then make the media folder in Settings › General › Drive and forms › Media.' };
  var M = Core.buildModel(db, { year: from, now: dbNow_().slice(0, 16) });
  return { on: true, from: mediaWhere_(root, []), list: Core.mediaRollList(M, mediaRollKids_(root)) };
}
/** After the roll-over (p: { from, to, ids }): make PiRaiders › <to> › Media, make it <to>'s media folder, and move each ticked id that is still in
 * <from>'s Hype Videos or Ads into the same place in it (a folder of the same name there takes its contents). Safe to press again: what already
 * moved isn't in <from> any more. → { where, moved, failed, left, message } plus the page's data. */
function apiMediaRoll(p) {
  ownerOnly_(); p = p || {};
  var from = String(p.from || ''), to = String(p.to || '');
  if (!/^\d{4}-\d{4}$/.test(from) || !/^\d{4}-\d{4}$/.test(to) || from >= to) throw new Error('Pick the school years first.');
  var S = Core.settingsMap(dbRead_(['Settings'])), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders');
  if (Core.dlOn(S)) return Object.assign(viewFor_(dbReadAll_(), p.year || ''), { where: '', moved: 0, failed: 0, left: 0, message: 'Your hype videos and sponsors’ ads stay where they are: each venue’s Library and Persistent Library › Sponsors keep their place every year.' });  // Q-052 bug-check: the four folders have no per-year Media folder
  if (!main || backupsShared_(main)) throw new Error('Your ' + name + ' folder isn’t ready (or it’s shared), so next year’s media folder isn’t made.');
  var old = mediaHome_(S, from), want = {}; (p.ids || []).forEach(function (id) { want[String(id)] = 1; });
  var cur = Core.mediaFolderId(S, to), media = null;
  if (cur) { try { media = DriveApp.getFolderById(cur); if (importsTrashed_(media)) media = null; } catch (e) { media = null; } }
  if (!media) media = mediaMakeIn_(main, to); else mediaLayout_(media);  // a second press finds the same folder
  if (old && String(old.getId()) === String(media.getId())) throw new Error('Next year’s media folder is this year’s. Check Settings › General › Drive and forms › Media.');
  if (!cur || cur !== String(media.getId())) {
    var lock = dbLock_(60000);
    try { var d = dbRead_(['Settings']); dbSetting_(d, Core.MEDIA_KEY + to, 'https://drive.google.com/drive/folders/' + String(media.getId())); dbBumpRevision_(d); dbWrite_(d, ['Settings']); }
    finally { lock.releaseLock(); }
  }
  var out = { moved: 0, failed: 0, left: 0, names: [] }, started = Date.now(), rec = { moves: [], trash: [] };
  if (old) mediaRollKids_(old).forEach(function (k) {
    if (!want[k.id]) return;
    if (Date.now() - started > 240000) { out.left++; return; }
    try { mediaMergeMove_(k.folder ? DriveApp.getFolderById(k.id) : DriveApp.getFileById(k.id), k.folder, mediaPath_(media, [k.venue, k.sub]), rec, 0, started + 270000); out.moved++; }
    catch (e) { if (e.message === 'MEDIA_TIME') out.left++; else { out.failed++; out.names.push(k.name); console.warn('Roll-over media: ' + k.name + ' stayed (' + e.message + ')'); } }
  });
  var where = name + ' › ' + to + ' › ' + Core.MEDIA_FOLDER_NAME;
  var msg = where + ' is ready' + (out.moved ? ' (' + out.moved + ' moved in from ' + from + ')' : '') + '.' +
    (out.failed + out.left ? ' ' + (out.failed + out.left) + ' stayed in ' + from + (out.names.length ? ' (' + out.names.slice(0, 3).join(', ') + (out.names.length > 3 ? '…' : '') + ')' : '') + ': move them in Drive.' : '') +
    ' Point the TriCaster’s bookmark there.';
  return Object.assign(viewFor_(dbReadAll_(), to), { where: where, moved: out.moved, failed: out.failed, left: out.left, message: msg });
}
/** Make PiRaiders › <year> › Media (with the layout) and make it this year's media folder. p: { year }. */
function apiMediaMake(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(p.year || S['Active School Year'] || ''), main = driveMainFolder_(S), name = String(S['Program Name'] || 'PiRaiders');
  if (!/^\d{4}-\d{4}$/.test(year)) throw new Error('Pick a school year first.');
  if (!main) throw new Error('Make your ' + name + ' folder first (Put everything in one folder…).');
  if (Core.dlOn(S)) throw new Error('Your ' + name + ' folder uses the four folders: media lives in each venue’s Library under Current year, so there’s no Media folder to make.');  // Q-052 bug-check: never a year folder beside the layout
  if (backupsShared_(main)) throw new Error('Your ' + name + ' folder is shared with someone who isn’t on My other accounts, so the media folder isn’t made there.');
  var media = mediaMakeIn_(main, year);
  var lock = dbLock_(60000);
  try { var d = dbRead_(['Settings']); dbSetting_(d, Core.MEDIA_KEY + year, 'https://drive.google.com/drive/folders/' + String(media.getId())); dbBumpRevision_(d); dbWrite_(d, ['Settings']); }
  finally { lock.releaseLock(); }
  return Object.assign(viewFor_(dbReadAll_(), p.year || ''), { where: name + ' › ' + year + ' › ' + Core.MEDIA_FOLDER_NAME, message: 'Your media folder is ' + name + ' › ' + year + ' › ' + Core.MEDIA_FOLDER_NAME + '. Point the TriCaster’s bookmark there.' });
}
/** Your old folder (Home › Settings › Drive and forms › Media › Move in from), or null. Never PiRaiders, a folder in it or around it, the media folder
 * or a folder that isn't yours. { folder, error }. */
function mediaOldRoot_(S, root, main) {
  var id = Core.mediaFolderLinkId(S[Core.MEDIA_FROM_KEY] || ''); if (!id) return null;
  var f; try { f = DriveApp.getFolderById(id); } catch (e) { return { error: 'Your old folder can’t be opened. Check its link.' }; }
  if (importsTrashed_(f)) return null;
  if (!importsOwned_(f, importsMe_())) return { error: 'Your old folder belongs to someone else, so nothing is moved out of it.' };
  if (main && (eventFilesUnder_(f, main) || eventFilesUnder_(main, f))) return { error: 'That’s your PiRaiders folder (or holds it), so there’s nothing to move in.' };
  if (root && (eventFilesUnder_(f, root) || eventFilesUnder_(root, f))) return { error: 'That’s your media folder (or holds it), so there’s nothing to move in.' };
  if (MEDIA_APP_NAMES_().indexOf(String(f.getName()).replace(/ \(private\)$/, '')) >= 0) return { error: 'That’s one of the app’s own folders, so nothing is moved out of it.' };  // bug-check
  var wb = ''; try { wb = String(dbSs_().getId()); } catch (e) { wb = ''; }
  if (wb && driveKids_(f).some(function (k) { return String(k.obj.getId()) === wb; })) return { error: 'Your PiRaiders workbook is in that folder. Move it into PiRaiders first (Put everything in one folder…), then Move in.' };
  return { folder: f };
}
/** The app's own folder names (bug-check: never emptied by Move in, never given link sharing). */
function MEDIA_APP_NAMES_() { return [BACKUPS_FOLDER, IMPORTS_FOLDER, 'PiRaiders Updates', Core.EVENT_FILES_FOLDER, Core.EVENT_FILES_LOOSE, Core.EXPORTS_FOLDER, Core.EXPORTS_LOOSE, Core.INV_FOLDER, 'PiRaiders ' + Core.INV_FOLDER, Core.NEXT_GAME_FOLDER, 'PiRaiders ' + Core.NEXT_GAME_FOLDER, Core.AGREE_FOLDER, Core.AGREE_FOLDER + ' (private)']; }
/** What Move in would do: { from, items: [{ id, name, folder, to, where }], open } or { from, error } or null. */
function mediaMoveInCheck_(S, year, root, main) {
  var old = mediaOldRoot_(S, root, main); if (!old) return null;
  if (old.error) return { from: '', error: old.error, items: [] };
  var f = old.folder, kids = driveKids_(f).map(function (k) { return { id: String(k.obj.getId()), name: k.name, folder: k.type === 'folder' }; });
  var yf = Core.mediaMoveInPlan(year, kids, []).yearFolder, yearKids = [];
  if (yf) { try { yearKids = driveKids_(DriveApp.getFolderById(yf.id)).map(function (k) { return { id: String(k.obj.getId()), name: k.name, folder: k.type === 'folder' }; }); } catch (e) { yearKids = []; } }
  var P = Core.mediaMoveInPlan(year, kids, yearKids), mainName = main ? String(main.getName()) : 'PiRaiders';
  P.items.forEach(function (it) { it.where = it.to === 'media' ? (root ? mediaWhere_(root, []) : 'your media folder') : mainName; });
  return { from: String(f.getName()), id: String(f.getId()), yearFolder: P.yearFolder, items: P.items, open: mediaHomeOpen_(f) };
}
/** Move a file or folder into target; a folder of the same name there takes its contents (and the empty one goes to the trash). Records moves and trash. */
function mediaMergeMove_(obj, isFolder, target, rec, depth, deadline) {
  if (deadline && Date.now() > deadline) throw new Error('MEDIA_TIME');  // bug-check: stop inside a big merge too; a second press finishes
  var id = String(obj.getId()), name = String(obj.getName());
  if (isFolder && (depth || 0) < 6) {
    var same = null, it = target.getFoldersByName(name);
    while (it.hasNext() && !same) { var c = it.next(); if (!importsTrashed_(c) && String(c.getId()) !== id) same = c; }
    if (same) {
      driveKids_(obj).forEach(function (k) { mediaMergeMove_(k.obj, k.type === 'folder', same, rec, (depth || 0) + 1, deadline); });
      if (!driveKids_(obj).length) { obj.setTrashed(true); rec.trash.push([id, 'folder']); }
      return same;
    }
  }
  var from = mediaParent_(obj);
  obj.moveTo(target); rec.moves.push([id, isFolder ? 'folder' : 'file', from ? String(from.getId()) : '', name]);
  return obj;
}
/** Move in (2138–2140): the year's folder's contents into the media folder, the rest to PiRaiders' top (each keeping the old folder's link sharing,
 * 2139), then the emptied folders, and the old folder once it's empty (2140), to the trash. Returns { moved, kept, trashed, left, failed }. */
function mediaMoveIn_(S, year, root, main, rec) {
  var chk = mediaMoveInCheck_(S, year, root, main), out = { moved: 0, linked: 0, trashed: 0, left: 0, failed: 0 };
  if (!chk) throw new Error('Paste your old folder’s link in Move in from, then Save.');
  if (chk.error) throw new Error(chk.error);
  if (!main || backupsShared_(main)) throw new Error('Your PiRaiders folder isn’t ready (or it’s shared), so nothing moves into it.');
  var old = DriveApp.getFolderById(chk.id), acc = null, perm = null, started = Date.now(), refuse = {};
  if (chk.open) { try { acc = old.getSharingAccess(); perm = old.getSharingPermission(); } catch (e) { acc = null; } }
  var t0 = rec.trash.length;
  chk.items.forEach(function (it) {
    if (Date.now() - started > 240000) { out.left++; return; }
    try {
      var obj = it.folder ? DriveApp.getFolderById(it.id) : DriveApp.getFileById(it.id), target = it.to === 'media' ? root : main;
      var was = String(obj.getName()), yearLike = it.to === 'main' && it.folder && /^\d{4}-\d{4}$/.test(was);
      if (yearLike) obj.setName(was + ' (from ' + chk.from + ')');  // bug-check: renamed before it moves, so it never merges into (or becomes) the app's school-year folder
      var landed = mediaMergeMove_(obj, it.folder, target, rec, 0, started + 270000); out.moved++;
      var own = String(landed.getId()) === it.id, nm = String(landed.getName());
      if (yearLike && own) rec.moves[rec.moves.length - 1][3] = was;  // Undo gives it its old name back
      var appThing = MEDIA_APP_NAMES_().indexOf(nm) >= 0 || /^\d{4}-\d{4}/.test(nm) || (!it.folder && !!eventFileRefuse_(landed, refuse));
      if (it.to === 'main' && acc && own && !appThing) { try { landed.setSharing(acc, perm); out.linked++; } catch (e) { console.warn('Move in: link sharing not kept on ' + it.name + ' (' + e.message + ')'); } }  // 2139: a link someone has keeps working
    } catch (e) { if (e.message === 'MEDIA_TIME') out.left++; else { out.failed++; console.warn('Move in: ' + it.name + ' stayed (' + e.message + ')'); } }
  });
  var trashIfEmpty = function (id) { try { var f = DriveApp.getFolderById(id); if (!importsTrashed_(f) && !driveKids_(f).length) { f.setTrashed(true); rec.trash.push([id, 'folder']); } } catch (e) { /* gone */ } };
  if (chk.yearFolder) trashIfEmpty(chk.yearFolder.id);
  trashIfEmpty(chk.id);
  out.trashed = rec.trash.length - t0;
  out.oldGone = rec.trash.some(function (t) { return t[0] === chk.id; });
  out.from = chk.from;
  return out;
}
/** p: {} = check (changes nothing) · { movein: true } (2.83.0) · { apply: true, answers: { id: path|null }, skip: [ids] } · { undo: true }. Returns the plan (as it stands now),
 * { home: { name, id, open }, undo, message } and, after apply or undo, the page's new data. */
function apiMediaTidy(p) {
  ownerOnly_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(p.year || S['Active School Year'] || ''), root = mediaHome_(S, year), main = driveMainFolder_(S), msg = '';
  if (!root && !p.undo) throw new Error('Paste your media folder’s link first (Settings › General › Drive and forms › Media), then Save.');
  var answers = {}; Object.keys(p.answers || {}).forEach(function (k) { var v = p.answers[k]; answers[String(k)] = Array.isArray(v) ? v.map(String) : null; });
  var plan = function () { var d0 = dbReadAll_(), M = Core.buildModel(d0, { year: year, now: dbNow_().slice(0, 16) }), items = mediaScan_(S, year, root, main); return { M: M, items: items, P: Core.mediaTidyPlan(M, { items: items, missing: mediaMissing_(d0), open: !!root && mediaHomeOpen_(root) }, { answers: answers }) }; };
  if (p.movein) {
    var recM = { at: dbNow_().slice(0, 16), moves: [], trash: [], rows: [], from: String(S[Core.MEDIA_FROM_KEY] || '') }, mi = mediaMoveIn_(S, year, root, main, recM), lkM;
    try { lkM = dbLock_(60000); } catch (e) { lkM = dbLock_(120000); }  // bug-check: the moves are done; wait longer rather than lose their Undo
    try { var dM = dbRead_(['Settings']), prevM = mediaTidyRead_(Core.settingsMap(dM)); if (prevM) recM = { at: recM.at, moves: (prevM.moves || []).concat(recM.moves), trash: (prevM.trash || []).concat(recM.trash), rows: (prevM.rows || []).concat(recM.rows), from: prevM.from || recM.from };
      if (mi.moved || mi.trashed) { dbSetting_(dM, Core.MEDIA_TIDY_KEY, JSON.stringify(recM)); if (mi.oldGone) dbSetting_(dM, Core.MEDIA_FROM_KEY, ''); dbBumpRevision_(dM); dbWrite_(dM, ['Settings']); } } finally { lkM.releaseLock(); }
    msg = 'Moved ' + Core.plural(mi.moved, 'folder or file', 'folders and files') + ' out of ' + mi.from + '.' + (mi.linked ? ' ' + Core.plural(mi.linked, 'one', 'ones') + ' you share by link kept ' + (mi.linked === 1 ? 'its' : 'their') + ' link.' : '') +
      (mi.oldGone ? ' ' + mi.from + ' is empty and in Drive’s trash.' : '') + (mi.failed ? ' ' + mi.failed + ' couldn’t be moved; press Move in again.' : '') + (mi.left ? ' ' + mi.left + ' more to go: press Move in again.' : '') + ' Undo puts it all back. Now check the list below.';
  } else if (p.apply) {
    var x = plan(), P = x.P, byId = {}, skip = {}, started = Date.now(), rec = { at: dbNow_().slice(0, 16), moves: [], trash: [], rows: [] }, failed = 0, left = 0, open = mediaHomeOpen_(root);
    x.items.forEach(function (it) { byId[it.id] = it; }); (p.skip || []).forEach(function (id) { skip[String(id)] = 1; });
    // 1. The events point at the originals (one short locked write; a row you changed meanwhile is left as it is).
    var rep = P.repoint.filter(function (r) { return !skip[r.key]; });
    if (rep.length) {
      var lock = dbLock_(60000);
      try {
        var d = dbRead_(['Event Files', 'Settings']), by = {}; (d['Event Files'] || []).forEach(function (r) { by[String(r['File Key'])] = r; });
        rep.forEach(function (r) { var row = by[r.key]; if (!row || (r.from && String(row['Drive ID']) !== r.from)) return; rec.rows.push({ key: r.key, id: String(row['Drive ID'] || ''), link: String(row.Link || ''), notes: String(row.Notes || '') }); row['Drive ID'] = r.id; row.Link = r.url; row.Notes = r.notes; });
        dbBumpRevision_(d); dbWrite_(d, ['Event Files']);
      } finally { lock.releaseLock(); }
    }
    // 2. Moves (your media into the layout; the app's PDFs and your attached files out of Event files). Folders before files, renames with them.
    var oneMove = function (m) {
      var it = byId[m.id]; if (!it || !m.to) return;
      if (open && it.app && m.to[0] === Core.MEDIA_DOCS) return;  // 2125 (bug-check): nothing of the app's goes to Scripts and Docs while link sharing is on
      if (it.app && !(it.app === 'ef' || it.app === 'next')) return;
      var obj = it.folder ? DriveApp.getFolderById(m.id) : DriveApp.getFileById(m.id), from = mediaParent_(obj), oldName = String(obj.getName());
      if (it.folder) {
        var parentPath = m.to.slice(0, -1), newName = m.to[m.to.length - 1], into = mediaPath_(root, parentPath), same = null, sit = into.getFoldersByName(newName);
        while (sit.hasNext() && !same) { var c = sit.next(); if (!importsTrashed_(c) && String(c.getId()) !== m.id) same = c; }
        if (same) { driveKids_(obj).forEach(function (k) { k.obj.moveTo(same); rec.moves.push([String(k.obj.getId()), k.type, m.id, String(k.obj.getName())]); }); return; }  // a folder of that name is there: it takes the files
        obj.moveTo(into); if (oldName !== newName) obj.setName(newName);
      } else obj.moveTo(mediaPath_(root, m.to));
      rec.moves.push([m.id, it.folder ? 'folder' : 'file', from ? String(from.getId()) : '', oldName]);
    };
    P.moves.filter(function (m) { return !skip[m.id]; }).sort(function (a, b) { return (b.folder ? 1 : 0) - (a.folder ? 1 : 0); }).forEach(function (m) {
      if (Date.now() - started > 240000) { left++; return; }
      try { oneMove(m); } catch (e) { failed++; console.warn('Tidy up: ' + m.name + ' stayed (' + e.message + ')'); }
    });
    // 3. The trash: only what the app made, in its own folders (checked again here).
    // bug-check: never a file an event still uses (a row that wasn't switched keeps its copy), and a folder only when everything still in it was
    // planned for the trash (a skipped or failed move stays, and so does its folder).
    var inUse = {}; (dbRead_(['Event Files'])['Event Files'] || []).forEach(function (r) { var id = String(r['Drive ID'] || ''); if (id) inUse[id] = 1; });
    var okTrash = {}; (P.trashIds || []).forEach(function (id) { if (!skip[id] && !inUse[id]) okTrash[id] = 1; });
    var leftIn = function (folder, depth) { var bad = 0; driveKids_(folder).forEach(function (k) { var kid = String(k.obj.getId()); if (k.type === 'folder') { if (depth < 5) bad += leftIn(k.obj, depth + 1); } else if (!okTrash[kid]) bad++; }); return bad; };
    var trashOne = function (id, isFolder) { var o = isFolder ? DriveApp.getFolderById(id) : DriveApp.getFileById(id); o.setTrashed(true); rec.trash.push([id, isFolder ? 'folder' : 'file']); };
    P.trash.forEach(function (t) {
      var it = byId[t.id]; if (!it || !it.app || !okTrash[t.id]) return;
      if (Date.now() - started > 270000) { left++; return; }
      try {
        if (!it.folder) { trashOne(t.id, false); return; }
        var fo = DriveApp.getFolderById(t.id);
        if (!leftIn(fo, 0)) { trashOne(t.id, true); return; }
        var each = function (folder, depth) { driveKids_(folder).forEach(function (k) { var kid = String(k.obj.getId()); if (k.type === 'folder') { if (depth < 5) each(k.obj, depth + 1); } else if (okTrash[kid]) trashOne(kid, false); }); };
        each(fo, 0);  // the folder stays with what's still in it; what the app made in it goes one by one
      } catch (e) { failed++; }
    });
    var nRows = rec.rows.length, nMoves = rec.moves.length, nTrash = rec.trash.length, lk = dbLock_(60000);
    try { var d2 = dbRead_(['Settings']), prev = mediaTidyRead_(Core.settingsMap(d2)); if (prev) rec = { at: rec.at, moves: (prev.moves || []).concat(rec.moves), trash: (prev.trash || []).concat(rec.trash), rows: (prev.rows || []).concat(rec.rows), from: prev.from || '' };  // bug-check: a second press adds to Undo, it doesn't replace it
      if (nRows + nMoves + nTrash) { dbSetting_(d2, Core.MEDIA_TIDY_KEY, JSON.stringify(rec)); dbBumpRevision_(d2); dbWrite_(d2, ['Settings']); } } finally { lk.releaseLock(); }
    var bits = [];
    if (nRows) bits.push(Core.plural(nRows, 'file on your events') + ' now ' + (nRows === 1 ? 'uses its' : 'use their') + ' original');
    if (nMoves) bits.push(Core.plural(nMoves, 'file or folder', 'files and folders') + ' put in place');
    if (nTrash) bits.push(Core.plural(nTrash, 'thing the app made', 'things the app made') + ' in Drive’s trash (Drive keeps them 30 days)');
    msg = (bits.length ? bits.join(', ') : 'Nothing to do') + '.' + (failed ? ' ' + failed + ' couldn’t be done; press Tidy up… again.' : '') + (left ? ' ' + left + ' more to go: press Tidy up… again.' : '') + (bits.length ? ' Undo puts it all back.' : '');
  } else if (p.undo) {
    var r = mediaTidyRead_(S); if (!r) throw new Error('There is nothing to undo.');
    var back = 0, bad = 0;
    (r.trash || []).forEach(function (t) { try { (t[1] === 'folder' ? DriveApp.getFolderById(t[0]) : DriveApp.getFileById(t[0])).setTrashed(false); back++; } catch (e) { bad++; } });
    (r.moves || []).slice().reverse().forEach(function (m) { try { var o = m[1] === 'folder' ? DriveApp.getFolderById(m[0]) : DriveApp.getFileById(m[0]); if (m[2]) o.moveTo(DriveApp.getFolderById(m[2])); if (m[3] && String(o.getName()) !== m[3]) o.setName(m[3]); back++; } catch (e) { bad++; } });
    var lk2 = dbLock_(60000);
    try {
      var d3 = dbRead_(['Event Files', 'Settings']), by3 = {}; (d3['Event Files'] || []).forEach(function (x) { by3[String(x['File Key'])] = x; });
      (r.rows || []).slice().reverse().forEach(function (x) { var row = by3[x.key]; if (!row) return; row['Drive ID'] = x.id; row.Link = x.link; row.Notes = x.notes; back++; });
      if (r.from && !String(Core.settingsMap(d3)[Core.MEDIA_FROM_KEY] || '')) dbSetting_(d3, Core.MEDIA_FROM_KEY, r.from);  // bug-check: the old folder is back, so Move in from is too
      dbSetting_(d3, Core.MEDIA_TIDY_KEY, ''); dbBumpRevision_(d3); dbWrite_(d3, ['Event Files', 'Settings']);
    } finally { lk2.releaseLock(); }
    msg = 'Put ' + Core.plural(back, 'thing') + ' back as ' + (back === 1 ? 'it was' : 'they were') + '.' + (bad ? ' ' + bad + ' couldn’t be (deleted from Drive’s trash, or moved since).' : '');
  }
  var changed = p.apply || p.undo || p.movein, S2 = changed ? Core.settingsMap(dbRead_(['Settings'])) : S, now2 = root ? plan() : null, r2 = mediaTidyRead_(S2), movein = root ? mediaMoveInCheck_(S2, year, root, main) : null;
  var res = { home: root ? { name: String(root.getName()), id: String(root.getId()), open: mediaHomeOpen_(root) } : null, plan: now2 ? now2.P : null, undo: r2 ? { at: r2.at, count: (r2.moves || []).length + (r2.trash || []).length + (r2.rows || []).length } : null, message: msg };
  res.movein = movein || null;  // bug-check: an empty old folder shows too, so Move in can put it in the trash
  return changed ? Object.assign(viewFor_(dbReadAll_(), p.year || ''), res) : res;
}

/* ---- R-166 part 1 (decision 2939): Extras › Training › Add a material › Pick from PiRaiders › Training. The folder (and its Pictures
 * folder) is made inside your PiRaiders folder the first time; the page then lists it with Pick from Drive's browse. Nothing here moves,
 * renames, copies, shares or deletes a file. → { folder: { id, name, url }, where } or { message }. */
function apiTrainingFolder() {
  ownerOnly_();
  var main = driveMainFolder_();
  if (!main) return { message: 'Your PiRaiders folder isn’t made yet (Put everything in one folder…), so there’s no Training folder to pick from. Paste the material’s Drive link instead.' };
  var dl = dlNamed_(null, 'training', Core.TRAIN_FOLDER);  // Q-052: Persistent Library › Training
  var t = dl ? dl.folder : driveChild_(main, Core.TRAIN_FOLDER); driveChild_(t, Core.TRAIN_PICTURES);
  return { folder: { id: String(t.getId()), name: String(t.getName()), url: String(t.getUrl() || '') }, where: dl ? dl.where : String(main.getName()) + ' › ' + Core.TRAIN_FOLDER };
}

/* R-175 part 1 (row 24o): ☰ › Report a bug… saves a cleaned text file in PiRaiders › Bug reports. The server fills in the version, the Sheet
 * layout, the school year and the time itself, reads the students' and applicants' names here (the page never sends names to clean) and
 * cleans everything with Core.bugReportText before it is written. No PiRaiders folder: nothing is saved anywhere, and the page gets the
 * cleaned text back for Copy the report (3288). Slow Drive work, so no lock; nothing is written to the Sheet. */
function apiBugReport(r) {
  ownerOnly_();
  r = r || {};
  if (!String(r.what || '').trim()) return { ok: false, why: 'empty' };
  var db = dbRead_(['Settings', 'Students', 'Applicants']), S = Core.settingsMap(db);
  var names = Core.bugNames(db);  // hunt Nov 15: the Scheduling Name too (First Name is blank for most students)
  var when = dbNow_(), rep = Core.bugReportText({ what: r.what, expected: r.expected, urgent: !!r.urgent, screen: r.screen, tab: r.tab, version: APP_VERSION,
    layout: S['Schema Version'] || '', year: r.year || S['Active School Year'] || '', when: when, browser: r.browser, errors: r.errors }, names);
  var name = rep.name, main = driveMainFolder_(S);
  if (!main) return { ok: false, why: 'nofolder', text: rep.text, name: name };
  try {
    var dl = dlNamed_(S, 'bugs', Core.BUG_FOLDER);  // Q-052: AppData › Bug reports (the same folder, moved: its id never changes)
    var file = (dl ? dl.folder : driveChild_(main, Core.BUG_FOLDER)).createFile(name, rep.text, MimeType.PLAIN_TEXT);
    return { ok: true, name: name, url: String(file.getUrl ? file.getUrl() : ''), where: dl ? dl.where : String(main.getName()) + ' › ' + Core.BUG_FOLDER };
  } catch (e) { return { ok: false, why: 'drive', error: String(e && e.message || e).slice(0, 200), text: rep.text, name: name }; }
}

/* R-175 part 2 (row 24o; the proposal's 3290): Your reports in the Report a bug window. The newest 20 files in PiRaiders › Bug reports,
 * each as its date, screen, the first 60 characters of What happened and the loop's newest status line (Core.bugReportRows). Only the
 * report files are read (already cleaned when saved; cleaned again here in case one was edited by hand). Never makes the folder. */
function apiBugReports() {
  ownerOnly_();
  var db = dbRead_(['Settings', 'Students', 'Applicants']), S = Core.settingsMap(db), main = driveMainFolder_(S);
  if (!main) return { ok: true, why: 'nofolder', reports: [], url: '' };
  var dlb = Core.dlOn(S) ? Core.dlHome('bugs', {}) : [], it = (dlFind_(S, dlb) || main).getFoldersByName(Core.BUG_FOLDER), folder = null;  // Q-052: AppData › Bug reports (found, never made)
  while (it.hasNext()) { var f = it.next(); if (!importsTrashed_(f)) { folder = f; break; } }
  if (!folder) return { ok: true, reports: [], url: '', where: Core.dlWhere(dlb.concat([Core.BUG_FOLDER]), main.getName()) };
  var files = [], fit = folder.getFiles();
  while (fit.hasNext()) { var x = fit.next(); var nm = String(x.getName()); if (/^Bug report \d{4}-\d\d-\d\d \d{4}/.test(nm) && !importsTrashed_(x)) files.push({ name: nm, file: x }); }
  files.sort(function (a, b) { return a.name < b.name ? 1 : a.name > b.name ? -1 : 0; });
  var names = Core.bugNames(db);  // hunt Nov 15: the Scheduling Name too (First Name is blank for most students)
  var rows = files.slice(0, Core.BUG_LIST_MAX).map(function (r) { var t = ''; try { t = String(r.file.getBlob().getDataAsString()); } catch (e) { t = ''; } return { name: r.name, text: t }; });
  return { ok: true, reports: Core.bugReportRows(rows, names), url: String(folder.getUrl ? folder.getUrl() : ''), where: String(main.getName()) + ' › ' + Core.BUG_FOLDER };
}
/* R-86 (row 24j, decisions 3681–3690): matchup pictures for Files › BoxCast import. The page draws each picture (a canvas at 1280 × 720) and sends
 * the PNG here; it is kept in <year> › Exports › BoxCast › Matchup pictures, named by date and the broadcast's name. Making one again puts the
 * new file there first, then sends the older file of that name to Drive's trash (only one no other row of the Sheet uses). Nothing goes to
 * BoxCast. Only schools, logos, sport, date, time and place are on a picture: nothing about a student. Owner only; the Sheet, not the page,
 * says which event and which pictures. */
var MATCHUP_PNG_MAX_ = 8 * 1024 * 1024;
function matchupFolder_(S, year) {
  var w = driveExportFolder_('boxcast', year, S), f = driveChild_(w.folder, Core.MATCHUP_FOLDER);
  return { folder: f, where: w.path + ' › ' + Core.MATCHUP_FOLDER };
}
/** The newest picture row of an event (Event Files, Kind BoxCast picture), from the Sheet. */
function matchupRowOf_(db, key) {
  return (db['Event Files'] || []).filter(function (r) { return String(r['Event Key']) === String(key) && Core.fileKind(r.Kind) === Core.MATCHUP_KIND; })
    .sort(function (a, b) { return String(b['Added At'] || '').localeCompare(String(a['Added At'] || '')); })[0] || null;
}
/** The background picture (Settings › Crews › BoxCast › Matchup pictures) as bytes the page draws: { data, mime, name, id }, or { none } when unset. */
function apiMatchupBg(p) {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), id = Core.matchupOptions(S).bg;
  if (!id) return { none: true };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { throw new Error('The background picture can’t be opened (deleted, or no longer shared with you). Pick it again in Settings › Crews › BoxCast › Matchup pictures.'); }
  if (importsTrashed_(f)) throw new Error('The background picture is in Drive’s trash. Take it out, or pick another in Settings › Crews › BoxCast › Matchup pictures.');
  var name = String(f.getName() || 'The background picture'), mime = String(f.getMimeType() || '').toLowerCase();
  if (Core.BOARD_FIT_DRAWS.indexOf(mime) < 0) throw new Error(name + ' isn’t a picture the app can draw (JPG, PNG, GIF, WebP or BMP).');
  var n = Number(f.getSize()) || 0;
  if (n > Core.BOARD_FIT_MAX) throw new Error(name + ' is too big to draw here (' + Math.round(n / 1048576) + ' MB; up to ' + Math.round(Core.BOARD_FIT_MAX / 1048576) + ' MB).');
  return { data: Utilities.base64Encode(f.getBlob().getBytes()), mime: mime, name: name, id: id };
}
/** The PNG the page made (base64), checked: a PNG (its first bytes) of at most 8 MB. */
function matchupPng_(data) {
  var s = String(data || ''); if (!s || s.length > Math.ceil(MATCHUP_PNG_MAX_ / 3) * 4 || !/^[A-Za-z0-9+\/]+=*$/.test(s)) throw new Error('The picture the page made didn’t arrive. Try again.');
  var b = Utilities.base64Decode(s), u = function (i) { return (Number(b[i]) + 256) % 256; };
  if (!(b.length > 8 && u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47)) throw new Error('The picture the page made isn’t a PNG. Try again.');
  return b;
}
/** p: { event, data (base64 PNG), name } → { id, url, where, folderUrl }. */
function apiMatchupPut(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Events', 'Event Files']), S = Core.settingsMap(db);
  var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === String(p.event || ''); })[0];
  if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
  var bytes = matchupPng_(p.data), name = Core.matchupFileName('', String(p.name || '').replace(/\.png$/i, ''));
  var pl = matchupFolder_(S, String(ev['School Year'] || S['Active School Year'] || ''));
  var made = pl.folder.createFile(Utilities.newBlob(bytes, 'image/png', name)), id = String(made.getId());
  // the older picture of this name goes to the trash only once the new one is made, and never one another row of the Sheet uses
  var mine = matchupRowOf_(db, ev['Event Key']), used = boardUsedIds_({ 'Event Files': (db['Event Files'] || []).filter(function (r) { return r !== mine; }) });
  var it = pl.folder.getFiles();
  while (it.hasNext()) { var o = it.next(); try { var oid = String(o.getId()); if (oid !== id && !used[oid] && !importsTrashed_(o) && String(o.getName() || '') === name) o.setTrashed(true); } catch (e) { /* keep it */ } }
  var fu = ''; try { fu = String(pl.folder.getUrl() || ''); } catch (e) { fu = ''; }
  return { id: id, url: String(made.getUrl() || ''), where: pl.where, folderUrl: fu };
}
/** Download pictures (3690): p: { events: [Event Key] in date order, label } → one zip of their pictures in that folder: { name, id, url, open,
 * files, skipped: [{ name, why }], where }. An older zip of the same name there goes to the trash, after the new one is made. */
function apiMatchupZip(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Events', 'Event Files']), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), blobs = [], skipped = [], size = 0, seen = {};
  (Array.isArray(p.events) ? p.events : []).slice(0, 400).forEach(function (k) {
    k = String(k || ''); if (!k || seen[k]) return; seen[k] = 1;
    var r = matchupRowOf_(db, k), nm = r ? String(r.Name || 'Picture') + '.png' : ''; if (!r || !String(r['Drive ID'] || '')) return;
    var f; try { f = DriveApp.getFileById(String(r['Drive ID'])); } catch (e) { skipped.push({ name: nm, why: 'can’t be opened (deleted, or no longer shared with you)' }); return; }
    if (importsTrashed_(f)) { skipped.push({ name: nm, why: 'in Drive’s trash' }); return; }
    var n = Number(f.getSize()) || 0;
    if (size + n > BOARD_ZIP_MAX_) { skipped.push({ name: nm, why: 'the zip is full: download it from the folder' }); return; }
    var fn = Core.matchupFileName('', String(r.Name || 'Picture')), base = fn.replace(/\.png$/, ''), i = 2;
    while (blobs.some(function (b) { return b.getName() === fn; })) fn = base + ' (' + (i++) + ').png';  // bug-check: two broadcasts of the same date and name
    size += n; blobs.push(f.getBlob().setName(fn));
  });
  if (!blobs.length) throw new Error(skipped.length ? 'Nothing to zip: ' + skipped.map(function (s) { return s.name + ' is ' + s.why; }).join('; ') + '.' : 'None of those broadcasts has a picture yet.');
  var name = Core.matchupZipName(S['Program Name'], String(p.label || '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 60));
  var pl = matchupFolder_(S, year), z = pl.folder.createFile(Utilities.zip(blobs, name)), id = String(z.getId());
  var olds = pl.folder.getFiles();
  while (olds.hasNext()) { var o = olds.next(); try { if (String(o.getId()) !== id && !importsTrashed_(o) && String(o.getName() || '') === name) o.setTrashed(true); } catch (e) { /* keep it */ } }
  return { name: name, id: id, url: 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id), open: String(z.getUrl() || ''), files: blobs.length, skipped: skipped, where: pl.where };
}
