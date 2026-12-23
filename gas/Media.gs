/**
 * 2.126.1 (R-151, 2982–2984): apiLogoStamps and the logo reads hand the page Drive's modified time so it keeps logos until they change.
 * 2.81.0: apiTimelineRead is gone (1971); rosPrintEmailRun_ emails you today’s run of show PDF (R-112, 1966); a "Run of show Template" PDF is the template version (1961).
 * PiRaiders Media 2.74.0 (R-92 part 2, 1956: apiTimelineRead reads a production timeline by code) 2.73.0 (R-92, 1954: apiScriptTimes, scriptTimesFor_ and the next game's morning script check; "Run of show Usual" PDFs) 2.64.0 (R-87, 1835: the tidy-up never moves an imported file) 2.46.0 (R-56: apiSponsorAdCopy, Copy ad from last year makes a Drive copy in this year's Media folder; a sponsor's ad lives in Media) 2.39.1 (Next game moves on when the event ends; any crew event with media, streamed or not; bug-check: private folders only, one PDF per version after a date change, the old year's copies cleared) 2.39.0 (R-35, decisions 1113–1130): game media, the run of show and PiRaiders › Next game.
 * - Where files live (1115, 1125, 1127): a file on one game goes in its game's folder (PiRaiders › <year> › Event files › 2026-10-29 East vs Sachse);
 *   a file on several games in Event files › Media. Files the app attached move there by themselves; a linked file moves only when it's Media
 *   (your Change on 1119); a linked script or run of show stays where it is (1072).
 * - The run of show (1122): drawn from the event's rundown in Look v2 (2.105.0; Look v1 before) (Core.runOfShow / runOfShowHtml), saved as a PDF in the game's folder; the
 *   ad copy PDF beside it when the game has an ad read (1130). Re-made only when what it shows changed.
 * - Next game is gone (Q-027 part 1a, his Keep on Dec 2): no copies, no On the TriCaster ticks; the copies it made before come out once.
 * The next game's PDFs are made each morning from the hourly sync (nextGameAuto_), and when you press Make PDF.
 */

/** The game's folder inside Event files: { folder, where }. */
function gameFolder_(ev, year, S) {
  var place = eventFilesFolder_(year, S);
  if (Core.dlOn(S || Core.settingsMap(dbRead_(['Settings'])))) return place;  // Q-052: the new layout has no game folders (the file name carries the game)
  return { folder: drivePrivateChild_(place.folder, Core.gameFolderName(ev)), where: place.where + ' › ' + Core.gameFolderName(ev) };
}
/** Event files › Media (files on several games, decision 1125). */
function mediaFolder_(year, S) {
  var place = eventFilesFolder_(year, S);
  if (Core.dlOn(S || Core.settingsMap(dbRead_(['Settings'])))) return place;  // Q-052: no Media folder inside Event files in the new layout
  return { folder: drivePrivateChild_(place.folder, Core.MEDIA_FOLDER), where: place.where + ' › ' + Core.MEDIA_FOLDER };
}
/** 2.46.0 (R-56, decision 1341): Copy ad from last year. Each file (p.files: [{ id, name }]) gets a copy in this year's Event files › Media, so last
 * year's folder stays as it was. Returns { files: [{ from, id, name, url } | { from, message }], where }. Only files of last year's sponsor ads
 * (a Media row with a Sponsor Key in the Sheet) are copied, never anything else. */
function apiSponsorAdCopy(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Event Files', 'School Years']), S = Core.settingsMap(db), year = Core.sponsorCopyYear(db, p.year);  // bug-check: never a closed or made-up year; verification: a Planning year is fine
  var ads = {}; (db['Event Files'] || []).forEach(function (r) { var y = String(r['School Year'] || ''); if (String(r['Sponsor Key'] || '') && Core.fileKind(r.Kind) === 'Media' && y && y < year) ads[String(r['Drive ID'] || '')] = 1; });
  var sps = {}, spOf = {}; Core.sponsorList(dbRead_(['Sponsors'])).forEach(function (sp) { sps[sp.key] = sp; }); (db['Event Files'] || []).forEach(function (r) { if (ads[String(r['Drive ID'] || '')] && sps[String(r['Sponsor Key'] || '')]) spOf[String(r['Drive ID'])] = sps[String(r['Sponsor Key'])]; });
  var place = null, where = '', out = [], cache = {}, done = {}, list = p.files || [];
  list.forEach(function (x, i) {
    var id = String((x && x.id) || '');
    if (i >= 20) { out.push({ from: id, message: 'At most 20 at a time: copy the rest next.' }); return; }
    if (done[id]) { out.push({ from: id, message: 'Already copied above.' }); return; } done[id] = 1;
    if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || !ads[id]) { out.push({ from: id, message: 'That isn’t one of last year’s sponsor ads.' }); return; }
    try {
      var f = DriveApp.getFileById(id); if (importsTrashed_(f)) { out.push({ from: id, message: 'Last year’s file is in the trash.' }); return; }
      var no = eventFileRefuse_(f, cache); if (no) { out.push({ from: id, message: no }); return; }  // bug-check: never the workbook, a backup or another of the app's own files
      var spHome = mediaHome_(S, year) || Core.dlOn(S) ? mediaPlace_(S, year, Core.mediaAttachHome(null, { kind: 'Media', sponsor: spOf[id] || null, name: String(f.getName() || '') })) : null;
      if (spHome) { f.moveTo(spHome.folder); where = where || spHome.where; out.push({ from: id, id: id, name: String(f.getName()), url: String(f.getUrl() || ''), moved: true }); return; }  // 2.82.0 (R-117, 2123): one file, moved into this year's Ads › sponsor; last year's links still open it
      if (!place) place = mediaFolder_(year, S);
      var src = String(f.getName() || ''), ext = (/\.[A-Za-z0-9]{2,5}$/.exec(src) || [''])[0];
      var name = String((x && x.name) || src || 'Ad').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 110) || 'Ad';
      if (ext && name.slice(-ext.length).toLowerCase() !== ext.toLowerCase()) name += ext;  // bug-check: the copy keeps its type, so Next game names it .mp4
      var c = f.makeCopy(name, place.folder);
      out.push({ from: id, id: String(c.getId()), name: String(c.getName()), url: String(c.getUrl() || '') });
    } catch (e) { out.push({ from: id, message: 'That file can’t be copied (' + e.message + ').' }); }
  });
  return { files: out, where: place ? place.where : where };
}
/** The PiRaiders › Next game folder the app made before Q-027 part 1a, or null. Only found, never made: Next game is gone; its old copies come
 * out (nextGameSync_) and Tidy up… still lists the folder. Returns { folder, where, id }. */
function nextGameFolder_(S) {
  var id = String(S[Core.NEXT_GAME_ID_KEY] || ''), main = driveMainFolder_(S);
  var shared = function (f) { if (backupsShared_(f)) return true; var p = mediaParent_(f); return !!(p && main && String(p.getId()) === String(main.getId()) && backupsShared_(main)); };
  if (id) { try { var f = DriveApp.getFolderById(id); if (!importsTrashed_(f) && nextGameIsOurs_(f) && !shared(f)) return { folder: f, id: String(f.getId()), where: nextGameWhere_(S) }; } catch (e) { /* gone */ } }  // bug-check: never a folder that's shared now, nor one that isn't the app's
  return null;
}
/** Is this folder one the app made for Next game (by its name)? A Settings value pointing anywhere else is ignored (verification). */
function nextGameIsOurs_(f) { try { return /^(PiRaiders )?Next game( \(private\))?$/.test(String(f.getName())); } catch (e) { return false; } }
/** Is this file in an Event files tree (PiRaiders › year › Event files, or PiRaiders Event files › year), at most two folders down? */
function mediaInAnyEventFiles_(f) {
  var p = mediaParent_(f), names = [];
  for (var i = 0; p && i < 3; i++) { names.push(String(p.getName()).replace(/ \(private\)$/, '')); p = mediaParent_(p); }
  return names.slice(0, 2).indexOf(Core.EVENT_FILES_FOLDER) >= 0 || names.slice(1, 3).indexOf(Core.EVENT_FILES_LOOSE) >= 0;
}
function nextGameWhere_(S) { var main = driveMainFolder_(S); return main && !backupsShared_(main) ? main.getName() + ' › ' + Core.NEXT_GAME_FOLDER : 'PiRaiders ' + Core.NEXT_GAME_FOLDER; }
/** The file's first parent folder, or null. */
function mediaParent_(f) { try { var ps = f.getParents(); return ps.hasNext() ? ps.next() : null; } catch (e) { return null; } }
/** Is a folder one of the app's Event files folders (Event files itself, a game folder in it, or its Media folder)? */
function mediaInEventFiles_(folder, efId) {
  if (!folder) return false;
  if (String(folder.getId()) === efId) return true;
  var p = mediaParent_(folder); return !!p && String(p.getId()) === efId;
}
/** Is this file one the app keeps (in Event files or a folder in it, or in Next game)? Checked before the app trashes anything (bug-check). */
function mediaAppOwned_(f, efId, nextId) {
  var p = mediaParent_(f); if (!p) return false;
  if (nextId && String(p.getId()) === String(nextId)) return true;
  return !!efId && mediaInEventFiles_(p, efId);
}
/** Put each file where it belongs (1115, 1125, 1127). Returns how many moved. At most 30 moves and about 90 seconds a run, so a big season never
 * runs out of time; a file already in its folder costs one look (bug-check). */
function eventFilesTidy_(db, S, year) {
  var rows = (db['Event Files'] || []).filter(function (r) { return String(r['School Year']) === String(year) && /^[A-Za-z0-9_-]{10,}$/.test(String(r['Drive ID'] || '')) && !/^demo-/.test(String(r['Drive ID'])); });
  if (!rows.length) return 0;
  var started = Date.now(), place = eventFilesFolder_(year, S), ef = place.folder, efId = String(ef.getId()), events = {}, done = {}, moved = 0, cache = {}, folders = {};
  var folderFor = function (name) { if (!folders[name]) folders[name] = drivePrivateChild_(ef, name); return folders[name]; };  // 2.39.1 bug-check: never into a folder you shared
  (db.Events || []).forEach(function (e) { events[String(e['Event Key'])] = e; });
  rows.forEach(function (r) {
    var id = String(r['Drive ID']); if (done[id] || moved >= 30 || Date.now() - started > 90000) return; done[id] = 1;
    var name;
    if (Core.mediaHome(db, r) === 'media') name = Core.MEDIA_FOLDER;
    else { var e = events[String(r['Event Key'])]; if (!e) return; name = Core.gameFolderName({ date: String(e['Event Date'] || ''), name: String(e['Event Name'] || '') }); }
    var f; try { f = DriveApp.getFileById(id); } catch (err) { return; }
    var parent = mediaParent_(f);
    if (parent && String(parent.getName()).replace(/ \(private\)$/, '') === name) { var gp = mediaParent_(parent); if (gp && String(gp.getId()) === efId) return; }  // already in place
    if (importsTrashed_(f)) return;
    var ours = mediaInEventFiles_(parent, efId), media = Core.fileKind(r.Kind) === 'Media';
    if (!ours && !media) return;  // a linked script or run of show stays where it is (1072)
    if (!ours && Core.isImported(r)) return;  // 2.64.0 (1802): an imported file stays where it is (Stadium Playback, your TriCaster bookmark); its game folder has a shortcut or a copy
    if (!ours && eventFileRefuse_(f, cache)) return;  // never the app's private files
    var target = folderFor(name);
    if (parent && String(parent.getId()) === String(target.getId())) return;
    try { f.moveTo(target); moved++; } catch (err) { console.warn('A file stayed where it is (' + err.message + ')'); }  // a sponsor's file you can't move: Next game still copies it
  });
  return moved;
}
/** Make (or keep) the run of show PDF and the ad copy PDF for one event. Returns { puts: [rows], dels: [keys], trash: [ids], made: [names] }.
 * Only the app's own files (Notes "Made by the app · <fingerprint>") are replaced, and only when what they show changed. A newer rundown version
 * makes a new PDF beside the older one (v1 stays when v2 is made). */
function rosMakeFor_(db, M, ev, S, year, now, opts) {
  var out = { puts: [], dels: [], trash: [], made: [], made_ids: [], upd: {} }; opts = opts || {};
  var mine = (db['Event Files'] || []).filter(function (r) { return String(r['Event Key']) === ev.key && String(r.Notes || '').indexOf(Core.ROS_MADE_NOTE) === 0; });
  var used = [], newKey = function () { var k = Core.nextKey('Event Files', db['Event Files'] || [], used); used.push(k); return k; };
  var make = function (old, kind, name, html, hash) {
    var oldHash = old ? (/ · ([0-9a-f]{6,})$/.exec(String(old.Notes || '')) || [])[1] : '';
    var alive = false; if (old) { try { alive = !importsTrashed_(DriveApp.getFileById(String(old['Drive ID']))); } catch (e) { alive = false; } }
    if (old && alive && oldHash === hash && !opts.force) return;  // nothing changed
    var blob = Utilities.newBlob(html, 'text/html', name.replace(/\.pdf$/, '.html')).getAs('application/pdf'); blob.setName(name);
    var fld = (mediaPlace_(S, year, Core.mediaAttachHome(M, { made: true, event: ev }), ev) || gameFolder_(ev, year, S)).folder;  // Q-051: the venue's Docs when Drive Layout is on  // 2.82.0 (R-117, 2117): Scripts and Docs › the event in your media folder
    rosPdfStrays_(fld, name, db);  // B-27: the same PDF a stopped run made but never saved
    var file = fld.createFile(blob);
    try { file.setDescription(ROS_PDF_TAG + file.getId()); } catch (e) { /* untagged: never taken for a stray */ }
    out.made.push(name);
    var row = Core.eventFileRow({ key: old ? String(old['File Key']) : newKey(), year: year, event: ev.key, kind: kind, name: name.replace(/\.pdf$/, ''), link: String(file.getUrl() || ''), driveId: String(file.getId()), crew: old ? Core.bool(old['Crew Can See']) : false, now: now });
    row.Notes = Core.ROS_MADE_NOTE + ' · ' + hash; if (old) row['Added At'] = String(old['Added At'] || row['Added At']);
    out.puts.push(row); out.made_ids.push(String(file.getId())); if (old) out.upd[String(old['File Key'])] = 1;
    if (old && alive) out.trash.push(String(old['Drive ID']));
  };
  var D = Core.runOfShow(M, ev, { now: now });
  if (D.rundown) {
    var name = Core.rosFileName(ev, D.version), base = name.replace(/\.pdf$/, '');
    var vOf = function (r) { return Core.rosPdfVersionOf(r.Name); };  // 2.95.3: the one rule (Make PDF's words use it too)  // 2.81.0 (1961): an old "Usual" PDF is the Template version  // 2.73.0: "Run of show Usual" for a game that follows its usual one  // 2.39.1 bug-check: matched by version, so a game moved to another date replaces its PDF instead of keeping a stale one
    var same = mine.filter(function (r) { return Core.fileKind(r.Kind) === 'Run of show' && vOf(r) === D.version; })
      .sort(function (a, b) { return (String(b.Name) === base) - (String(a.Name) === base) || String(b['Added At'] || '').localeCompare(String(a['Added At'] || '')); });
    var old = same[0] || null;
    same.slice(1).forEach(function (r) { out.dels.push(String(r['File Key'])); if (!old || String(r['Drive ID']) !== String(old['Drive ID'])) out.trash.push(String(r['Drive ID'])); });  // an extra copy of the same version from before (never the file the kept row uses)
    var older = mine.filter(function (r) { return Core.fileKind(r.Kind) === 'Run of show' && vOf(r) !== D.version; })[0];
    var li = logoImagesFor_(D.logos), lmiss = (D.logos || []).length > Object.keys(li).length;  // bug-check: a logo that couldn't be read marks the PDF, so it's made again once it can
    make(old, 'Run of show', name, Core.runOfShowHtml(D, li), Core.runOfShowHash(D) + (lmiss ? '0' : ''));  // 2.111.0 (R-125 part 2, 2705): both teams' logos
    if (!old && older && out.puts.length) out.puts[out.puts.length - 1]['Crew Can See'] = Core.bool(older['Crew Can See']);  // a new version: a new row beside the older one, Crew can see as before
  }
  var ads = mine.filter(function (r) { return Core.fileKind(r.Kind) === 'Other' && /ad copy/i.test(String(r.Name)); }).sort(function (a, b) { return String(b['Added At'] || '').localeCompare(String(a['Added At'] || '')); });
  var items = Core.adCopyItems(M, ev), adOld = ads[0] || null;
  ads.slice(1).forEach(function (r) { out.dels.push(String(r['File Key'])); if (!adOld || String(r['Drive ID']) !== String(adOld['Drive ID'])) out.trash.push(String(r['Drive ID'])); });  // one ad copy PDF per game
  if (items.length) {
    var ah = Core.adCopyHtml(items, { game: Core.fmtDate(ev.date) + ' ' + ev.name, title: Core.adCopyFileName(ev).replace(/\.pdf$/, '') });
    make(adOld, 'Other', Core.adCopyFileName(ev), ah, Core.hashText(ah).slice(0, 12));
  } else if (adOld) { out.dels.push(String(adOld['File Key'])); out.trash.push(String(adOld['Drive ID'])); }  // no ad read left (1130)
  return out;
}
/* B-27: a run of show or ad copy PDF the app makes is tagged with its own id in its description. A tagged PDF of the same name that no
 * Event Files row holds, older than any run can live, was made by a run Google stopped before it saved, and goes to Drive's trash before the
 * new one is made. A file of his own (or a hand-made copy: it keeps the words, not its id) stays. The tag is load-bearing. */
var ROS_PDF_TAG = 'PiRaiders made PDF ';
/** Q-051 bug-check: a PDF the app made (tagged with its own id) sitting in a venue's Docs in the four-folder layout: the app may replace it. */
function dlInDocs_(f) {
  try { if (String(f.getDescription() || '') !== ROS_PDF_TAG + f.getId()) return false; } catch (e) { return false; }
  var p = mediaParent_(f), v = p ? mediaParent_(p) : null;
  return !!(p && v && String(p.getName()) === 'Docs' && Core.DL_VENUES.indexOf(String(v.getName())) >= 0);
}
function rosPdfStrays_(folder, name, db) {
  var held = {}; (db['Event Files'] || []).forEach(function (r) { if (r['Drive ID']) held[String(r['Drive ID'])] = 1; });
  try {
    var it = folder.getFilesByName(name);
    while (it.hasNext()) {
      var f = it.next(), id = String(f.getId());
      try {
        if (held[id] || f.isTrashed() || String(f.getDescription() || '') !== ROS_PDF_TAG + id) continue;
        if (Date.now() - f.getDateCreated().getTime() <= NEXT_STRAY_MS) continue;  // a run going on now
        f.setTrashed(true);
      } catch (e) { /* leave it */ }
    }
  } catch (e) { console.warn('PDF strays: ' + e.message); }
}
/** 2.73.0 (R-92, 1954): the script's times, by code (no AI). For each Script file on the event that the app can read as text (a Google Doc, a Word
 * .docx or a text file), the Data to keep on its row: each pregame row's name and the time the script gives it, nothing else of the script.
 * force = read every script now; otherwise only a script changed since it was last read, or read against other rows. { data: { fileKey: Data }, notes, read }. */
function scriptTimesFor_(M, ev, now, force) {
  var out = { data: {}, notes: [], read: 0, found: 0 }, rows = Core.rosTimedRows(M, ev), sig = Core.rosSegSig(rows);
  Core.eventFiles(M, ev).forEach(function (f) {
    if (f.kind !== 'Script') return;
    if (!f.driveId || f.demo) { out.notes.push(f.name + ': a web link, so its times can’t be read.'); return; }
    var old = null; try { old = JSON.parse(String(f.row.Data || 'null')); } catch (e) { old = null; }
    try {
      var file = DriveApp.getFileById(f.driveId), mime = String(file.getMimeType() || ''), name = String(file.getName() || f.name);
      if (!force && old && old.checked && String(old.of || '') === sig && importsWall_(file.getLastUpdated()).slice(0, 16) <= String(old.checked)) return;
      var text = null;
      if (mime === 'application/vnd.google-apps.document') text = aiDocText_(f.driveId);
      else if (mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(name)) text = aiDocxText_(file.getBlob());
      else if (/^text\//.test(mime)) text = file.getBlob().getDataAsString();
      if (text === null) { out.notes.push(f.name + ': not a Google Doc, Word file or text file, so the app can’t read its times (Adjust with Claude… can).'); return; }
      var finds = Core.scriptTimeFinds(String(text).slice(0, AI_TEXT_MAX), rows, ev);
      out.data[f.key] = Core.scriptTimeData(finds, now, sig); out.read++; out.found += finds.length;
    } catch (e) { out.notes.push(f.name + ': could not be read (' + (e.message || e) + ').'); }
  });
  return out;
}
/** Check the script's times (the run of show on a game's Files): { scripts: [{ key, data }], read, found, notes }. The page saves each Data. */
function apiScriptTimes(p) {
  ownerOnly_();
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(p.year || S['Active School Year'] || ''), now = dbNow_().slice(0, 16);
  var M = Core.buildModel(db, { year: year, now: now }), ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;
  if (!ev) throw new Error('That event isn’t in the Sheet any more. Refresh the page.');
  var r = scriptTimesFor_(M, ev, now, true);
  return { scripts: Object.keys(r.data).map(function (k) { return { key: k, data: r.data[k] }; }), read: r.read, found: r.found, notes: r.notes };
}

/* 2.81.0 (your Change on 1971): apiTimelineRead (Run of show from a sheet…, the code reader) is gone: Make rundown with AI… reads a production timeline. */

/** Make PDF and the morning run (Q-027 part 1a: Next game is gone). opts: { event (also make this event's PDFs), remake (re-make the PDFs) }.
 * Makes the next game's run of show and ad copy PDFs (the game-day email sends them), files the year's event files, and takes the copies the
 * app once put in PiRaiders › Next game out of it (only those, once). Nothing is copied and nothing is ticked On the TriCaster any more.
 * Returns { message, event, eventName, removed, made, moved }. */
function nextGameSync_(opts) {
  opts = opts || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), now = dbNow_().slice(0, 16);
  var M = Core.buildModel(db, { year: year, now: now });
  var rec = Core.nextGameRecord(S, year), ev = Core.nextGameEvent(M, now);
  var res = { event: ev ? ev.key : '', eventName: ev ? Core.fmtDate(ev.date) + ' ' + ev.name : '', removed: 0, made: [], moved: 0 };
  // 2.73.0 (R-92, 1954): the next game's script times, read again when its script changed (or its run of show did), before its PDF is made.
  var scriptData = {};
  if (ev) { try { scriptData = scriptTimesFor_(M, ev, now, false).data; } catch (e) { console.warn('Script times: ' + e.message); } }
  if (Object.keys(scriptData).length) {
    (db['Event Files'] || []).forEach(function (r) { if (Object.prototype.hasOwnProperty.call(scriptData, String(r['File Key']))) r.Data = scriptData[String(r['File Key'])]; });
    M = Core.buildModel(db, { year: year, now: now }); ev = M.eventByKey[ev.key] || null;
  }
  var home = mediaHome_(S, year);  // 2.82.0 (R-117, 2115): your media folder is set: links only, no Event files tidy, nothing copied to Next game
  if (!home && !Core.dlOn(S)) { try { res.moved = eventFilesTidy_(db, S, year); } catch (e) { console.warn('Tidy: ' + e.message); } }  // Q-051: the venue folders have no game folders to tidy into
  // The PDFs: the event you asked for, and the next game.
  var puts = [], dels = [], trash = [], makeFor = [], madeIds = [], upd = {};
  var asked = opts.event && Object.prototype.hasOwnProperty.call(M.eventByKey, opts.event) ? M.eventByKey[opts.event] : null;  // bug-check: "constructor" isn't an event
  if (asked) makeFor.push(asked);
  if (ev && makeFor.indexOf(ev) < 0) makeFor.push(ev);
  makeFor.forEach(function (e) {
    var r = rosMakeFor_(db, M, e, S, year, now, { force: !!opts.remake && e.key === opts.event });
    r.puts.forEach(function (row) {
      var i = -1; (db['Event Files'] || []).forEach(function (x, j) { if (String(x['File Key']) === String(row['File Key'])) i = j; });
      if (i >= 0) db['Event Files'][i] = row; else (db['Event Files'] = db['Event Files'] || []).push(row);
    });
    r.dels.forEach(function (k) { db['Event Files'] = db['Event Files'].filter(function (x) { return String(x['File Key']) !== k; }); });
    puts = puts.concat(r.puts); dels = dels.concat(r.dels); trash = trash.concat(r.trash); res.made = res.made.concat(r.made); madeIds = madeIds.concat(r.made_ids); Object.keys(r.upd).forEach(function (k) { upd[k] = 1; });
  });
  // Q-027 part 1a (his Keep, Dec 2: "Remove Next game completely"): the copies the app made there before come out, once; nothing new goes in.
  var okCopy = function (c) { return c && typeof c === 'object' && /^[A-Za-z0-9_-]+$/.test(String(c.id || '')); };
  var had = (rec && rec.copies || []).filter(okCopy), otherYears = [];
  Object.keys(S).forEach(function (k) {  // 2.39.1 bug-check: after the school year changes, last year's copies leave Next game too
    if (k.indexOf(Core.NEXT_GAME_PREFIX) !== 0 || k === Core.NEXT_GAME_PREFIX + year) return;
    var r2 = Core.nextGameRecord(S, k.slice(Core.NEXT_GAME_PREFIX.length)); if (!r2 || !(r2.copies || []).length) return;
    otherYears.push({ key: k, rec: r2 }); had = had.concat((r2.copies || []).filter(okCopy));
  });
  var oldNext = String(S[Core.NEXT_GAME_ID_KEY] || '');
  try { if (oldNext && !nextGameIsOurs_(DriveApp.getFolderById(oldNext))) oldNext = ''; } catch (e) { oldNext = ''; }
  var trashOurs = function (id, where) {  // bug-check: only a file sitting in the app's own folders
    try { var f = DriveApp.getFileById(id); if (!(where === 'next' ? mediaAppOwned_(f, '', oldNext) : mediaInAnyEventFiles_(f) || mediaInDocs_(f, home) || dlInDocs_(f))) return false; f.setTrashed(true); return true; } catch (e) { return false; }
  };
  had.forEach(function (c) { if (trashOurs(c.id, 'next')) res.removed++; });  // only a copy still sitting in the app's own Next game folder
  var folder = nextGameFolder_(S);  // found, never made
  if (folder) res.removed += nextGameStrays_(folder.folder, had);  // B-16: copies a stopped run made but never recorded
  // The record keeps only which event the morning run last made PDFs for (nextGameAuto_ hands over by it); copies and media stay empty.
  var newRec = { event: res.event, date: ev ? ev.date : '', copies: [], media: [], at: now };
  var undoRun = function () { madeIds.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* gone */ } }); };  // bug-check: a run that can't record what it made leaves nothing behind
  // One short locked write: the app's PDF rows, the record.
  var lock; try { lock = dbLock_(30000); } catch (e) { undoRun(); throw e; }
  var lost = false;
  try {
    var d2 = dbRead_(['Settings', 'Event Files']), have = {};
    var recNow = Core.nextGameRecord(Core.settingsMap(d2), year);
    if (JSON.stringify(recNow) !== JSON.stringify(rec)) { lost = true; return Object.assign(res, { message: 'Next game was updated by another run just now; nothing changed.' }); }  // bug-check: two runs at once: the first one's record stands
    d2['Event Files'] = d2['Event Files'] || [];
    d2['Event Files'].forEach(function (r) { have[String(r['File Key'])] = r; });
    Object.keys(scriptData).forEach(function (k) { var r = have[k]; if (r && Core.fileKind(r.Kind) === 'Script') r.Data = scriptData[k]; });  // 2.73.0: only a Script row's Data
    puts.forEach(function (row) {
      var cur = have[String(row['File Key'])];
      if (cur && upd[String(row['File Key'])] && String(cur.Notes || '').indexOf(Core.ROS_MADE_NOTE) === 0 && String(cur['Event Key']) === String(row['Event Key'])) { Object.keys(row).forEach(function (k) { if (k !== 'Crew Can See') cur[k] = row[k]; }); return; }  // the app's own row; your Crew can see stands
      if (upd[String(row['File Key'])] && !cur) return;  // you removed the app's row meanwhile: it stays removed
      if (cur) row['File Key'] = Core.nextKey('Event Files', d2['Event Files'], []);  // a page save took that key meanwhile
      d2['Event Files'].push(row); have[String(row['File Key'])] = row;
    });
    if (dels.length) d2['Event Files'] = d2['Event Files'].filter(function (r) { return dels.indexOf(String(r['File Key'])) < 0 || String(r.Notes || '').indexOf(Core.ROS_MADE_NOTE) !== 0; });
    if (year) dbSetting_(d2, Core.NEXT_GAME_PREFIX + year, JSON.stringify(newRec));
    otherYears.forEach(function (o) { dbSetting_(d2, o.key, JSON.stringify(Object.assign({}, o.rec, { copies: [] }))); });
    dbBumpRevision_(d2); dbWrite_(d2, ['Event Files', 'Settings']);
  } catch (e) { lost = true; throw e; } finally { lock.releaseLock(); if (lost) undoRun(); }
  trash.forEach(function (id) { trashOurs(id, 'ef'); });  // the replaced PDFs, only once their rows point at the new ones
  var bits = [];
  if (opts.event && !asked) bits.push('That event isn’t saved yet, so no PDF was made for it');
  if (res.made.length) bits.push('Made ' + res.made.join(' and '));
  if (res.removed) bits.push(Core.plural(res.removed, 'old copy', 'old copies') + ' taken out of Next game (the app doesn’t use that folder any more)');
  if (res.moved) bits.push(Core.plural(res.moved, 'file') + ' put in its folder');
  if (!bits.length) bits.push(asked ? 'The PDF is up to date' : 'Nothing to do');
  res.message = bits.join('. ') + '.';
  return res;
}
/** Make PDF (the event's run of show and ad copy), and the page's quiet catch-up after a save. p: { year, event, remake }. Returns the page's new data too. */
function apiNextGame(p) {
  ownerOnly_(); p = p || {};
  var r = nextGameSync_({ event: p.event || '', remake: !!p.remake });
  return Object.assign(viewFor_(dbReadAll_(), p.year), r);
}
/** From the hourly sync: once a day after 5 AM, and any hour the next game's event is over or another one is next (2.39.1: a morning track meet
 * hands over to the evening game the same day), the next game's PDFs are made. Only once you've used files. */
function nextGameAuto_(started) {
  var db = dbRead_(['Settings']), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''); if (!year) return;
  var now = dbNow_().slice(0, 16), rec = Core.nextGameRecord(S, year);
  var ef = dbRead_(['Event Files'])['Event Files'] || [];
  if (!ef.length && !rec) return;  // nothing to do until you use files
  var morning = now.slice(11, 16) >= '05:00' && !(rec && String(rec.at || '').slice(0, 16) >= now.slice(0, 10) + 'T05:00');  // bug-check: a hand-over at 1:30 AM doesn't skip the morning run
  if (!morning) {
    if (!rec) return;
    var d = dbRead_(['Settings', 'Events', 'Shifts', 'Event Types', 'Event Files', 'School Years', 'Roles', 'Assignments', 'Students']);
    var M = Core.buildModel(d, { year: year, now: now }), next = Core.nextGameEvent(M, now);
    if ((next ? next.key : '') === String(rec.event || '') && (!next || next.date === String(rec.date || ''))) return;  // the same event is still next (on the same date): nothing to do this hour
  }
  nextGameSync_({ auto: true, started: started });
}
/* B-16: a copy Next game made was tagged with its own id in its description; a tagged copy no record holds, older than any run could live,
 * was left by a run Google stopped, and goes to Drive's trash. A hand-made copy of it keeps the words but not its id, so it stays. The tag is load-bearing
 * (Q-027 part 1a: no copies are made any more; the old ones still come out by it). */
var NEXT_STRAY_MS = 390000, NEXT_COPY_TAG = 'PiRaiders Next game copy ';
function nextGameStrays_(folder, had) {
  var known = {}, n = 0; (had || []).forEach(function (c) { known[String(c.id)] = 1; });
  try {
    var it = folder.getFiles();
    while (it.hasNext()) {
      var f = it.next(), id = String(f.getId());
      try {
        if (known[id] || f.isTrashed() || String(f.getDescription() || '') !== NEXT_COPY_TAG + id) continue;
        if (Date.now() - f.getDateCreated().getTime() <= NEXT_STRAY_MS) continue;  // a run going on now
        f.setTrashed(true); n++;
      } catch (e) { /* leave it */ }
    }
  } catch (e) { console.warn('Next game strays: ' + e.message); }
  return n;
}

/* ================================================================ the run of show by email on game day (2.81.0, R-112, your Change on 1966) */
/** Hourly: from 6 AM on game day, email you each event's run of show PDF (the newest version the app made), once per version.
 * Only your own addresses (weeklyAddresses_), never a student. Sent versions wait in Script Properties PR_ROS_EMAILED. Never throws. */
function rosPrintEmailRun_() {
  try {
    var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || ''), now = dbNow_().slice(0, 16);
    if (!year || !Core.rosEmailOn(S) || now.slice(11, 16) < Core.ROS_EMAIL_FROM) return { off: true };
    var db = dbRead_(['Settings', 'Events', 'Shifts', 'Event Types', 'Event Files', 'School Years', 'Roles', 'Assignments', 'Students', 'Applicants']);
    var M = Core.buildModel(db, { year: year, now: now }), due = Core.rosPrintDue(M);
    if (!due.length) return { sent: 0 };
    var sent = weeklyProp_('PR_ROS_EMAILED') || {}, n = 0, url = Core.emailAppLink(S).url;  // R-145 (D-a): never Google's getUrl() guess
    var addr = weeklyAddresses_(S, Core.weeklyOptions(S), (db.Students || []).concat(weeklyApplicantsAsStudents_(db)));
    if (!addr.to.length) return { sent: 0, message: 'no address' };
    var line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
    due.forEach(function (x) {
      var id = x.ev.key + '|' + x.f.driveId; if (sent[x.ev.key] === id) return;
      var blob = null; try { var file = DriveApp.getFileById(x.f.driveId); if (importsTrashed_(file)) return; blob = file.getBlob(); } catch (e) { return; }
      if (MailApp.getRemainingDailyQuota() < addr.to.length) return;
      var mail = Core.rosPrintEmail(M, x, url);
      MailApp.sendEmail({ to: addr.to.join(','), subject: line(mail.subject).slice(0, 200), body: mail.text, htmlBody: mail.html, name: line(S['Program Name'] || 'PiRaiders').slice(0, 60), attachments: [blob] });
      sent[x.ev.key] = id; n++;
      // Bug-check (2090): saved after each email, so a later one that fails never makes this one go again next hour.
      var keep = {}; Object.keys(sent).slice(-30).forEach(function (k) { keep[k] = sent[k]; }); weeklySetProp_('PR_ROS_EMAILED', keep);
    });
    return { sent: n };
  } catch (e) { console.warn('Run of show email: ' + e.message); return { error: e.message }; }
}


/* ---- 2.111.0 (R-125 part 2, decisions 2702–2705, 2722–): school logos. Import logos from Drive… lists a folder's pictures (names only; the
 * matching is Core.schoolLogoMatches on the page, after a check screen); a row keeps the Drive file's id (no copy). Add a logo… saves a
 * dropped picture in PiRaiders › Logos. The page and the run of show PDF get each logo as a small data: URL the server read (cached 6 hours),
 * so a logo shows whatever the browser's cookie settings. The TX HS Logo Project site is never fetched (2703). */
var LOGO_SCAN_MAX = 400, LOGO_IMG_MAX_IDS = 40, LOGO_STAMP_MAX_IDS = 200, LOGO_CACHE_SECS = 21600, LOGO_RAW_MAX = 70000;
/** The folder to look in: the one you picked before, else 6A School Logos › Logos Edit-assets (or 6A School Logos), else null. */
function logoFolderDefault_(S) {
  var id = String(S[Core.LOGO_FOLDER_KEY] || '');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!importsTrashed_(f)) return f; } catch (e) { /* gone: look again */ } }
  try {
    var it = DriveApp.getFoldersByName(Core.LOGO_SUGGEST[0]);
    while (it.hasNext()) {
      var top = it.next(); if (importsTrashed_(top)) continue;
      var kid = top.getFoldersByName(Core.LOGO_SUGGEST[1]);
      while (kid.hasNext()) { var k = kid.next(); if (!importsTrashed_(k)) return k; }
      return top;
    }
  } catch (e) { /* can't search */ }
  return null;
}
/** Import logos from Drive…: the pictures in a folder and the folders right inside it. p: { folder (a link or id; blank = the default) }.
 * Returns { folder: { id, name, url }, files: [{ id, name, mime, path }], more } or { message }. Names and ids only. */
function apiLogoScan(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), folder = String(p.folder || '').trim() ? miFolder_(p.folder, S) : logoFolderDefault_(S);
  if (!folder) return { message: String(p.folder || '').trim() ? 'That folder can’t be opened. Check the link, and that it’s shared with you.' : 'Paste the link of the Drive folder that holds your logos.', ask: true };
  var files = [], more = 0;
  var take = function (dir, path) {
    var it = dir.getFiles();
    while (it.hasNext()) {
      var f = it.next(); if (importsTrashed_(f)) continue;
      var x = { id: String(f.getId()), name: String(f.getName() || ''), mime: String(f.getMimeType() || ''), path: path };
      if (!Core.logoIsImage(x)) continue;
      if (files.length >= LOGO_SCAN_MAX) { more++; continue; }
      files.push(x);
    }
  };
  take(folder, '');
  var sub = folder.getFolders(), n = 0;
  while (sub.hasNext() && n < 30) { var d = sub.next(); if (importsTrashed_(d)) continue; n++; take(d, String(d.getName() || '')); }
  return { folder: { id: String(folder.getId()), name: String(folder.getName() || ''), url: String(folder.getUrl ? folder.getUrl() || '' : '') }, files: files, more: more };
}
/** A Drive picture as a data: URL (the file itself when small, else Drive's thumbnail), cached; '' when it can't be read or isn't a picture. */
function logoImage_(id, fresh) {
  id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return '';
  var cache = null; try { cache = CacheService.getScriptCache(); var hit = fresh ? null : cache.get('logo:' + id); if (hit !== null) return hit; } catch (e) { cache = null; }  // R-151: fresh = the file changed in Drive (or Reload logos): past the cache
  var url = '';
  try {
    var f = DriveApp.getFileById(id); if (importsTrashed_(f)) return '';
    var mime = String(f.getMimeType() || '').toLowerCase(), blob = null;
    if (Core.LOGO_MIMES.indexOf(mime) < 0) return '';
    if (f.getSize() <= LOGO_RAW_MAX) blob = f.getBlob();
    else { try { blob = f.getThumbnail(); } catch (e) { blob = null; } }
    if (blob) {
      var bt = String(blob.getContentType() || mime).toLowerCase(); if (Core.LOGO_MIMES.indexOf(bt) < 0) bt = 'image/png';
      url = 'data:' + bt + ';base64,' + Utilities.base64Encode(blob.getBytes());
    }
  } catch (e) { url = ''; }
  if (cache && url && url.length < 100000) { try { cache.put('logo:' + id, url, LOGO_CACHE_SECS); } catch (e) { /* too big to keep */ } }  // bug-check: a read that failed is tried again next time
  return url;
}
/** An image link as a data: URL for the PDF (a picture up to 1 MB), cached; '' when it can't be read. Only links you typed on a school. */
function logoLinkImage_(link) {
  if (!Core.logoLinkOk(link)) return '';
  var key = 'logolink:' + Core.hashText(String(link)), cache = null;
  try { cache = CacheService.getScriptCache(); var hit = cache.get(key); if (hit !== null) return hit; } catch (e) { cache = null; }
  var url = '';
  try {
    var r = UrlFetchApp.fetch(String(link), { muteHttpExceptions: true, followRedirects: false });
    var b = r.getResponseCode() === 200 ? r.getBlob() : null, t = b ? String(b.getContentType() || '').toLowerCase().split(';')[0] : '';
    if (b && Core.LOGO_MIMES.indexOf(t) >= 0 && b.getBytes().length <= 1024 * 1024) url = 'data:' + t + ';base64,' + Utilities.base64Encode(b.getBytes());
  } catch (e) { url = ''; }
  if (cache && url && url.length < 100000) { try { cache.put(key, url, LOGO_CACHE_SECS); } catch (e) { /* too big to keep */ } }
  return url;
}
/** The run of show's logos as { <id or link>: data: URL }. */
function logoImagesFor_(logos) {
  var out = {};
  (logos || []).forEach(function (l) { var u = l.id ? logoImage_(l.id) : logoLinkImage_(l.link); if (u) out[l.id || l.link] = u; });
  return out;
}
/** The page's logos: p: { ids: [Drive ids] } (at most 40), fresh: [ids read past the 6-hour cache] → { images: { id: data: URL or '' },
 * stamps: { id: when the file last changed in Drive, or '' } }. R-151 bug-check: the stamp is taken when the picture is read, and a cached
 * picture from before the file changed is read again, so the page never keeps an old picture under a new stamp. */
function apiLogoImages(p) {
  ownerOnly_(); p = p || {};
  var out = {}, stamps = {}, fresh = {}, cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  (Array.isArray(p.fresh) ? p.fresh : []).forEach(function (id) { fresh[String(id)] = true; });
  (p.ids || []).slice(0, LOGO_IMG_MAX_IDS).forEach(function (id) {
    id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return;
    var st = logoStamp_(id), was = null;
    if (cache && st) { try { was = cache.get('logoat:' + id); } catch (e) { was = null; } }
    out[id] = logoImage_(id, !!fresh[id] || !!(st && was !== st));  // a picture cached with no stamp (the PDF's) is read again too
    stamps[id] = out[id] ? st : '';
    if (cache && st && out[id]) { try { cache.put('logoat:' + id, st, LOGO_CACHE_SECS); } catch (e) { /* not kept */ } }
  });
  return { images: out, stamps: stamps };
}
/** When a Drive file last changed ('YYYY-MM-DDTHH:MM:SS', Central), or '' (in the trash, missing, can't be read). */
function logoStamp_(id) {
  try { var f = DriveApp.getFileById(id); if (importsTrashed_(f)) return ''; return Utilities.formatDate(f.getLastUpdated(), 'America/Chicago', "yyyy-MM-dd'T'HH:mm:ss"); } catch (e) { return ''; }
}
/** R-151 (row 9h): when each kept logo last changed in Drive, so the page reads again only the ones that changed. p: { ids } (at most 200)
 * → { stamps: { id: 'YYYY-MM-DDTHH:MM:SS' or '' (can't be read: the page keeps its copy) } }. Names and pictures aren't read here. */
function apiLogoStamps(p) {
  ownerOnly_(); p = p || {};
  var out = {};
  (p.ids || []).slice(0, LOGO_STAMP_MAX_IDS).forEach(function (id) {
    id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return;
    out[id] = logoStamp_(id);
  });
  return { stamps: out };
}
/** Add a logo…: a dropped picture (p.data base64, p.mime, p.school) saved in PiRaiders › Logos, or a Drive file link (p.url) checked to be a
 * picture. Returns { id, name } or { message }. */
function apiLogoSave(p) {
  ownerOnly_(); p = p || {};
  if (p.data !== undefined && p.data !== null && !p.url) {
    var mime = String(p.mime || '').toLowerCase(), ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' }[mime];
    if (!ext) return { message: 'A logo is a PNG, JPG, GIF or WebP picture.' };
    if (p.sharper && ext !== 'png') return { message: 'A sharper copy is saved as a PNG.' };  // R-172 part 4: made on his computer, saved beside the original
    var bytes; try { bytes = Utilities.base64Decode(String(p.data)); } catch (e) { return { message: 'That picture can’t be read. Save it again and drop it here.' }; }
    if (!bytes.length) return { message: 'That picture is empty.' };
    if (bytes.length > Core.LOGO_MAX) return { message: 'That picture is over 2 MB. Save a smaller copy, or put it in Drive and paste its link.' };
    var db = dbRead_(['Settings', 'Sponsors']), S = Core.settingsMap(db), place = null, who = p.school;
    if (p.sponsor) {
      var sps = Core.sponsorList(db), sp = sps.filter(function (x) { return x.key === String(p.sponsor); })[0], given = Core.cleanText(Core.fileText(p.sponsorName)).slice(0, 100);
      if (!sp && given) sp = { key: String(p.sponsor), name: given, kind: Core.SPONSOR_KINDS[0] };
      if (!sp) return { message: 'That sponsor isn’t on the list any more.' };
      who = sp.name;
      var home = sponsorPlace_(S, sps, sp, String(p.year || S['Active School Year'] || ''));
      if (home.base && home.to) place = { folder: mediaPath_(home.base, home.to), where: mediaWhere_(home.base, home.to) };
    }
    if (!place) place = logoPlace_(S);  // Q-052: one rule (Persistent Library › Logos with the new layout)
    var nm = String(who || 'School').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'School';
    var file = place.folder.createFile(Utilities.newBlob(bytes, mime, nm + ' logo' + (p.sharper ? ' (sharper)' : '') + '.' + ext));
    return { id: String(file.getId()), name: String(file.getName() || ''), where: place.where };
  }
  var url = String(p.url || '').trim();
  if (/\/drive\/(u\/\d+\/)?folders\//.test(url)) return { message: 'That’s a folder. Paste the link of the picture inside it.' };
  var id = Core.driveFileId(url); if (!id || !/^https:\/\/(drive|docs)\.google\.com\//i.test(url)) return { message: 'That isn’t a Google Drive link.' };
  var f; try { f = DriveApp.getFileById(id); } catch (e) { return { message: 'That file can’t be opened. Check the link, and that it’s shared with you.' }; }
  if (importsTrashed_(f)) return { message: 'That file is in the trash.' };
  if (Core.LOGO_MIMES.indexOf(String(f.getMimeType() || '').toLowerCase()) < 0) return { message: 'That file isn’t a picture (PNG, JPG, GIF or WebP).' };
  return { id: String(f.getId()), name: String(f.getName() || '') };
}

/* ---- Organize logos… (Library › Schools; asked for Dec 16): every school's logo file goes into the app's Logos folder (logoPlace_), named by
 * Core.logoFileName, and the files of the known logo folders that are no school's logo go into its To organize folder, for the folders he
 * ticked. The rules are Core.logoFilePlan. Files are only moved and renamed: none is deleted, overwritten, copied or shared, and an id never
 * changes, so every link keeps working. The record (a file in Logos) is written before anything moves, so Undo works after a run cut short. */
var LOGO_ORG_REC_ = 'PiRaiders logo filing record.json', LOGO_ORG_MS_ = 200000, LOGO_ORG_MAX_ = 1000, LOGO_ORG_LIST_MS_ = 60000, LOGO_ORG_RUN_ = 'logofiling';
/** The known logo folders, one level each: [{ obj, id, name, on }]. Ticked to start with: Logos, Found online and the folder Import logos from
 * Drive… looks in (when it is called a logo folder). The folders beside or inside that one (a graphics project may use them) start unticked. Never My Drive's top, a folder that
 * holds Logos (PiRaiders itself), or To organize. */
function logoOrgFolders_(S, home) {
  var out = [], seen = {}, up = home, hop = 0;
  try { seen[String(DriveApp.getRootFolder().getId())] = 1; } catch (e) { /* no top to skip */ }
  while ((up = mediaParent_(up)) && hop++ < 20) seen[String(up.getId())] = 1;
  var add = function (f, name, on) { var id = String(f.getId()); if (seen[id] || importsTrashed_(f)) return false; seen[id] = 1; out.push({ obj: f, id: id, name: name, on: on }); return true; };
  var kids = function (f, name, on) { var it = f.getFolders(), n = 0; while (it.hasNext() && n++ < 30) { var k = it.next(), kn = String(k.getName() || ''); if (kn !== Core.LOGO_ORG_NAME) add(k, name + ' › ' + kn, on(kn)); } };
  var hn = String(home.getName() || 'Logos');
  add(home, hn, true); kids(home, hn, function (n) { return n === LOGO_FIND_FOLDER; });
  var imp = logoFolderDefault_(S), top = imp ? mediaParent_(imp) : null, org = function (f) { return !!f && (String(f.getName()) === Core.LOGO_ORG_NAME || String((mediaParent_(f) || { getName: function () { return ''; } }).getName()) === Core.LOGO_ORG_NAME); };
  if (imp && !org(imp)) {
    var tops = top && String(top.getName()) === Core.LOGO_SUGGEST[0], nm = (tops ? Core.LOGO_SUGGEST[0] + ' › ' : '') + String(imp.getName() || '');
    if (add(imp, nm, /logo/i.test(nm))) kids(imp, nm, function () { return false; });
    if (tops && add(top, Core.LOGO_SUGGEST[0], false)) kids(top, Core.LOGO_SUGGEST[0], function () { return false; });
  }
  return out;
}
/** The plan over what is in Drive now (changes nothing). → { place, plan, more, shared } */
function logoOrgPlan_(db, S) {
  var place = logoPlace_(S), homeId = String(place.folder.getId()), me = importsMe_(), files = {}, more = 0, n = 0, until = Date.now() + LOGO_ORG_LIST_MS_, filing = Core.logoFilingRead(S);
  var facts = function (f, parent) { return { id: String(f.getId()), name: String(f.getName() || ''), mime: String(f.getMimeType() || ''), parent: parent, owned: importsOwned_(f, me) }; };
  var M = Core.buildModel(db, { year: String(S['Active School Year'] || ''), now: dbNow_().slice(0, 16) }), shared = backupsShared_(place.folder);
  var folders = logoOrgFolders_(S, place.folder).map(function (d) {
    var list = [], it = d.obj.getFiles();
    while (it.hasNext()) {
      var f = it.next(); if (importsTrashed_(f)) continue;
      if (n >= LOGO_ORG_MAX_ || Date.now() > until) { more++; continue; }
      var x = facts(f, d.id); n++; files[x.id] = x;
      if (x.name === LOGO_SITEMAP_FILE || x.name === LOGO_ORG_REC_ || (filing && x.id === filing.file)) continue;  // the app's own
      list.push(x);
    }
    return { id: d.id, name: d.name, on: d.on, files: list };
  });
  M.schools.forEach(function (s) {
    [Core.schoolLogo(s), Core.girlsLogo(s)].forEach(function (l) {
      if (!l || !l.id || files[l.id]) return;
      var f; try { f = DriveApp.getFileById(l.id); if (importsTrashed_(f)) { files[l.id] = { why: 'is in Drive’s trash' }; return; } var up = mediaParent_(f); files[l.id] = facts(f, up ? String(up.getId()) : ''); }
      catch (e) { files[l.id] = { why: 'can’t be opened in Drive (deleted, or no longer shared with you)' }; }
    });
  });
  // A file the Sheet names anywhere (an ad, a game's media, a logo waiting for his check, a setting) stays where it is. The logs don't count.
  var text = JSON.stringify(Object.keys(db).filter(function (t) { return ['Change Log', 'AI Log', 'To-do Log'].indexOf(t) < 0; }).map(function (t) { return db[t]; }));
  var plan = Core.logoFilePlan(M, { home: homeId, files: files, folders: folders, used: function (id) { return text.indexOf(id) >= 0; } });
  if (shared) plan.folders = [];  // someone else can open Logos: his other files never move in there
  return { place: place, homeId: homeId, plan: plan, more: more, shared: shared };
}
function logoOrgRec_(S) {
  var r = Core.logoFilingRead(S); if (!r || !r.file) return null;
  var f; try { f = DriveApp.getFileById(r.file); } catch (e) { return null; }  // deleted for good: nothing to undo or carry on
  var o; try { o = JSON.parse(f.getBlob().getDataAsString() || 'null'); } catch (e) { throw new Error('The record of the last run can’t be read in Drive (' + LOGO_ORG_REC_ + '), so nothing was changed. Try again in a minute.'); }
  return o && Array.isArray(o.items) ? { at: String(o.at || ''), finished: String(o.finished || ''), items: o.items, file: r.file } : null;
}
/** The record's file, then the Settings summary. rec.items: [[id, folder before, name before, folder after, name after]]. */
function logoOrgSave_(folder, rec) {
  var f = null; if (rec.file) { try { f = DriveApp.getFileById(rec.file); } catch (e) { f = null; } }
  if (!f) { f = folder.createFile(LOGO_ORG_REC_, '{}', 'application/json'); rec.file = String(f.getId()); }
  f.setContent(JSON.stringify({ at: rec.at, finished: rec.finished, items: rec.items }));
  var lock = dbLock_(60000);
  try {
    var d = dbRead_(['Settings']);
    dbSetting_(d, Core.LOGO_FILING_KEY, JSON.stringify({ at: rec.at, file: rec.file, folder: String(folder.getId()), count: rec.items.length, finished: rec.finished }));
    dbBumpRevision_(d); dbWrite_(d, ['Settings']); SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
/** One run at a time: two at once would write over each other's record. → a function that ends the hold. */
function logoOrgHold_() {
  var cache = CacheService.getScriptCache(), lock = dbLock_(30000);
  try { if (cache.get(LOGO_ORG_RUN_)) throw new Error('The logos are being organized already (another window?). Try again in a few minutes.'); cache.put(LOGO_ORG_RUN_, '1', 400); }
  finally { lock.releaseLock(); }
  return function () { try { cache.remove(LOGO_ORG_RUN_); } catch (e) { /* it runs out by itself */ } };
}
function logoOrgMove_(db, S, ticked) {
  var deadline = Date.now() + LOGO_ORG_MS_, P = logoOrgPlan_(db, S), home = P.place.folder, homeId = P.homeId, rec = logoOrgRec_(S), on = {}, list = [];
  (ticked || []).forEach(function (id) { on[String(id)] = 1; });
  // Other files first, so a logo never lands beside a file with its name
  var dirs = P.plan.folders.filter(function (d) { return on[d.id]; });
  if (dirs.length) {
    var org = driveChild_(home, Core.LOGO_ORG_NAME);
    if (backupsShared_(org)) throw new Error('Your ' + Core.LOGO_ORG_NAME + ' folder is shared with someone. Stop sharing it in Drive, then try again.');
    dirs.forEach(function (d) {
      var to = d.id === homeId ? org : driveChild_(org, d.name.split(' › ').pop());  // files from one folder stay together
      if (backupsShared_(to)) throw new Error('Your ' + Core.LOGO_ORG_NAME + ' › ' + to.getName() + ' folder is shared with someone. Stop sharing it in Drive, then try again.');
      d.files.forEach(function (f) { list.push({ id: f.id, name: f.name, item: [f.id, d.id, f.name, String(to.getId()), f.name], to: to }); });
    });
  }
  P.plan.logos.forEach(function (x) { list.push({ id: x.id, name: x.old, item: [x.id, x.from, x.old, homeId, x.to], to: home }); });
  if (!list.length) return { moved: 0, left: 0, failed: [], logos: 0, others: 0 };
  if (!rec || rec.finished) rec = { at: dbNow_().slice(0, 16), finished: '', items: [], file: rec ? rec.file : '' };  // Undo is for the last run
  var at = {}; rec.items.forEach(function (x, i) { at[x[0]] = i; });
  list.forEach(function (m) { if (at[m.id] === undefined) { at[m.id] = rec.items.length; rec.items.push(m.item); } else { var was = rec.items[at[m.id]]; was[3] = m.item[3]; was[4] = m.item[4]; } });
  logoOrgSave_(home, rec);
  var out = { moved: 0, left: 0, failed: [], logos: 0, others: 0 };
  list.forEach(function (m) {
    if (Date.now() > deadline) { out.left++; return; }
    try {
      var f = DriveApp.getFileById(m.id), up = mediaParent_(f);
      if (importsTrashed_(f) || String(up ? up.getId() : '') !== m.item[1] || String(f.getName()) !== m.item[2]) throw new Error('it changed in Drive meanwhile');
      if (m.item[1] !== m.item[3]) f.moveTo(m.to);
      if (m.item[2] !== m.item[4]) f.setName(m.item[4]);
      out.moved++; if (m.to === home) out.logos++; else out.others++;
    } catch (e) { out.failed.push(m.name); console.warn('Organize logos: ' + m.id + ' stayed (' + e.message + ')'); }
  });
  if (!out.left) { rec.finished = dbNow_().slice(0, 16); logoOrgSave_(home, rec); }
  return out;
}
/** Undo the last run: each file goes back to its folder and name, but only what is still where (and named as) the run left it. */
function logoOrgUndo_(S) {
  var rec = logoOrgRec_(S); if (!rec || !rec.items.length) throw new Error('There is nothing to undo.');
  var deadline = Date.now() + LOGO_ORG_MS_, out = { back: 0, left: 0, failed: 0 }, keep = [];
  rec.items.forEach(function (x) {
    if (Date.now() > deadline) { out.left++; keep.push(x); return; }
    try {
      var f = DriveApp.getFileById(x[0]), up = mediaParent_(f), did = false; if (importsTrashed_(f)) return;
      if (x[1] !== x[3] && up && String(up.getId()) === x[3]) {
        var to = x[1] ? DriveApp.getFolderById(x[1]) : DriveApp.getRootFolder(); if (importsTrashed_(to)) throw new Error('its old folder is in the trash');
        f.moveTo(to); did = true;
      }
      if (x[2] !== x[4] && String(f.getName()) === x[4]) { f.setName(x[2]); did = true; }
      if (did) out.back++;
    } catch (e) { out.failed++; keep.push(x); console.warn('Organize logos, Undo: ' + x[0] + ' stayed (' + e.message + ')'); }
  });
  rec.items = keep; if (!rec.finished) rec.finished = dbNow_().slice(0, 16);
  logoOrgSave_(logoPlace_(S).folder, rec);
  return out;
}
/** p: {} the list (moves nothing) · { move: true, folders: [ids he ticked] } · { undo: true }. → { folder: { name, where, url }, plan, more, shared,
 * undo, message, left, moved } and, after a change, the page's data. left > 0: call again to carry on. */
function apiLogoOrganize(p) {
  ownerOnly_(); p = p || {};
  var r = null, msg = '', free = p.move || p.undo ? logoOrgHold_() : null;
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db);
    if (p.move) {
      r = logoOrgMove_(db, S, p.folders);
      msg = r.left ? '' : (r.moved ? [r.logos ? Core.plural(r.logos, 'logo') + ' organized' : '', r.others ? Core.plural(r.others, 'other file') + ' moved to ' + Core.LOGO_ORG_NAME : ''].filter(Boolean).join(' and ') + '.' : 'Nothing moved.') +
        (r.failed.length ? ' ' + Core.plural(r.failed.length, 'file') + ' stayed: ' + r.failed.slice(0, 3).join(', ') + (r.failed.length > 3 ? '…' : '') + '.' : '');
    } else if (p.undo) {
      r = logoOrgUndo_(S);
      msg = r.left ? '' : 'Put ' + Core.plural(r.back, 'file') + ' back.' + (r.failed ? ' ' + r.failed + ' couldn’t be; press Undo again to retry.' : '');
    }
  } finally { if (free) free(); }
  var res = { left: r ? r.left : 0, moved: r ? r.moved || r.back || 0 : 0, message: msg };
  if (!res.left) {
    var d2 = r ? dbReadAll_() : db, S2 = Core.settingsMap(d2), P = logoOrgPlan_(d2, S2), f = Core.logoFilingRead(S2);
    Object.assign(res, { folder: { name: String(P.place.folder.getName()), where: P.place.where, url: String(P.place.folder.getUrl() || '') }, plan: P.plan, more: P.more, shared: P.shared, undo: f && f.count ? { at: f.at, count: f.count } : null });
  }
  return r ? Object.assign(viewFor_(dbReadAll_(), p.year || ''), res) : res;
}

/* R-158 part 1 (decision 3077): a board button's first picture on its card. p: { ids: [Drive ids] } (at most 40) → { images: { id: a small
 * data: URL of Drive's thumbnail, or '' (none, blocked, in the trash) } }. Owner only; kept in the script cache for 6 hours, never in the Sheet,
 * a draft, the Change Log or a log. A read that failed is tried again next time (a blank is never cached). */
var BOARD_THUMB_MAX_IDS = 40, BOARD_THUMB_SECS = 21600;
function apiBoardThumbs(p) {
  ownerOnly_(); p = p || {};
  var out = {}, cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  (p.ids || []).slice(0, BOARD_THUMB_MAX_IDS).forEach(function (id) {
    id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return;
    var hit = null; if (cache) { try { hit = cache.get('bdthumb:' + id); } catch (e) { hit = null; } }
    if (hit) { out[id] = hit; return; }
    var url = '';
    try {
      var f = DriveApp.getFileById(id); if (importsTrashed_(f)) { out[id] = ''; return; }
      var blob = null; try { blob = f.getThumbnail(); } catch (e) { blob = null; }
      if (blob) { var t = String(blob.getContentType() || 'image/png').toLowerCase(); if (!/^image\/(png|jpeg|gif|webp)$/.test(t)) t = 'image/png'; url = 'data:' + t + ';base64,' + Utilities.base64Encode(blob.getBytes()); }
    } catch (e) { url = ''; }
    if (cache && url && url.length < 100000) { try { cache.put('bdthumb:' + id, url, BOARD_THUMB_SECS); } catch (e) { /* too big to keep */ } }
    out[id] = url.length < 100000 ? url : '';
  });
  return { images: out };
}

/* Q-022: the hype videos in the Hype Videos folder (Settings › General › Playback Systems, per school year; blank = this year's media folder › each
 * venue's Hype Videos). Read only: names, types and dates, never the files. p: { year } → { folders: [{ id, name, url }], files: [{ id, name,
 * mime, at }], from: 'setting' | 'media' | '', message }. The page reads them with Core.hypeFound and saves only what he picks. */
var HYPE_LIST_MAX_ = 200;
function apiHypeVideos(p) {
  ownerOnly_(); p = p || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(p.year || S['Active School Year'] || ''), set = Core.driveFolderId(S[Core.hypeKey('folder', year)] || '');
  var folders = [], from = '', message = '';
  if (set) {
    try { var f = DriveApp.getFolderById(set); if (importsTrashed_(f)) message = 'The Hype Videos folder is in Google Drive’s trash. Pick it again in Settings › General › Playback Systems.'; else { folders.push(f); from = 'setting'; } }
    catch (e) { message = 'Couldn’t open the Hype Videos folder. Pick it again in Settings › General › Playback Systems.'; }
  } else if (Core.dlOn(S)) {  // Q-051: each venue's Library › Hype Videos in Current year (found, never made)
    var dlTop = Core.dlOlder(year, S['Active School Year']) ? ['Archives', year] : ['Current year'];
    Core.DL_VENUES.forEach(function (v) { var h = null; try { h = dlFind_(S, dlTop.concat([v, 'Library', 'Hype Videos'])); } catch (e) { h = null; } if (h) folders.push(h); });
    if (folders.length) from = 'media';
  } else {
    var root = null; try { root = mediaHome_(S, year); } catch (e) { root = null; }
    if (root) Core.MEDIA_VENUES.forEach(function (v) {
      var it = root.getFoldersByName(v); if (!it.hasNext()) return;
      var vf = it.next(), it2 = vf.getFoldersByName('Hype Videos'); if (it2.hasNext()) { var h = it2.next(); if (!importsTrashed_(h)) folders.push(h); }
    });
    if (folders.length) from = 'media';
  }
  var files = [];
  folders.forEach(function (fo) {
    var n = 0;  // bug-check: each folder gets its share, so a big first folder never hides the other venue's videos
    try {
      var it = fo.getFiles();
      while (it.hasNext() && n < HYPE_LIST_MAX_) {
        var x = it.next(), name = String(x.getName() || ''), mime = String(x.getMimeType() || '');
        if (!Core.hypeIsVideo({ name: name, mime: mime }) || importsTrashed_(x)) continue;
        var at = ''; try { at = Utilities.formatDate(x.getLastUpdated(), 'America/Chicago', "yyyy-MM-dd'T'HH:mm"); } catch (e) { at = ''; }
        files.push({ id: String(x.getId()), name: name, mime: mime, at: at }); n++;
      }
    } catch (e) { message = message || 'Couldn’t read all of the Hype Videos folder (' + String(e && e.message || e) + '). Try again later.'; }  // what was read is kept
  });
  // Q-040 part 3a (decision L): what the machines copied to their drives (board and file keys, versions and times only), so Copied to the drive
  // ticks itself. No exchange folder, or a read that fails: nothing, and the tick stays his.
  var copied = {};
  try { var FX = feedService_() ? feedFolders_(S) : null; if (FX) copied = Core.courierCopied(feedRptRows_(true), feedBoardsStateRead_(FX.exchange)); } catch (e) { copied = {}; }
  return { folders: folders.map(function (fo) { return { id: String(fo.getId()), name: String(fo.getName()), url: String(fo.getUrl()) }; }), files: files, from: from, message: message, copied: copied };
}

/* R-158 part 1 (decision 3079): Remove… on a board button can also move its pictures to Google Drive's trash (restorable for 30 days), and one
 * Undo brings them back. p: { ids: [Drive ids], except: [File Keys being removed], undo: true to take them out of the trash } →
 * { done: [ids], kept: [{ id, why }] }. Checked again here, whatever the page said: only a file the app made or filed (in an Event files tree,
 * or in a slide-picture folder the app made), and only one that no other Event Files row of any year and no recurring button uses. */
var BOARD_TRASH_MAX = 60;
function boardTrashOurs_(f, homes) {
  // bug-check: a folder's name alone isn't enough (his own "Season slides" or "Event files" folder): the file must also sit inside the
  // PiRaiders folder or a year's media folder (by id) or the app's own loose "PiRaiders Event files" folder.
  var p = mediaParent_(f), names = [], ids = [];
  for (var i = 0; p && i < 8; i++) { names.push(String(p.getName()).replace(/ \(private\)$/, '')); ids.push(String(p.getId ? p.getId() : '')); p = mediaParent_(p); }
  var inside = (homes || []).some(function (h) { return h && ids.indexOf(String(h)) >= 0; }) || names.indexOf(Core.EVENT_FILES_LOOSE) >= 0;
  if (!inside) return false;
  var near = names.slice(0, 4);
  if (near.indexOf(Core.EVENT_FILES_FOLDER) >= 0 || near.indexOf(Core.EVENT_FILES_LOOSE) >= 0) return true;
  return names.length > 0 && / slides$/.test(names[0]);  // Core.slideFolderName: "<deck> slides"
}
function apiBoardTrash(p) {
  ownerOnly_(); p = p || {};
  var except = {}; (Array.isArray(p.except) ? p.except : []).forEach(function (k) { except[String(k)] = true; });
  var db = dbRead_(['Event Files', 'Board Buttons', 'Settings']), used = {}, S = Core.settingsMap(db), homes = [String(S[Core.DRIVE_MAIN_KEY] || '')];
  Object.keys(S).forEach(function (k) { if (k.indexOf(Core.MEDIA_KEY) === 0) homes.push(String(Core.mediaFolderLinkId(S[k]) || '')); });  // the media folders the app files slide pictures in
  (db['Event Files'] || []).forEach(function (r) { var id = String(r['Drive ID'] || ''); if (id && !except[String(r['File Key'])]) used[id] = true; });
  (db['Board Buttons'] || []).forEach(function (r) { var id = String(r['Drive ID'] || ''); if (id) used[id] = true; var l = Core.driveFileId(String(r.Link || '')); if (l) used[l] = true; });  // R-158 part 4 bug-check: a button kept as a link
  var done = [], kept = [];
  (Array.isArray(p.ids) ? p.ids : []).slice(0, BOARD_TRASH_MAX).forEach(function (id) {
    id = String(id || ''); if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return;
    if (!p.undo && used[id]) { kept.push({ id: id, why: 'used' }); return; }
    try {
      var f = DriveApp.getFileById(id);
      if (!boardTrashOurs_(f, homes)) { kept.push({ id: id, why: 'not the app’s' }); return; }
      if (!!p.undo === !f.isTrashed()) { done.push(id); return; }  // already where it should be
      f.setTrashed(!p.undo); done.push(id);
    } catch (e) { kept.push({ id: id, why: 'can’t be reached' }); }
  });
  return { done: done, kept: kept };
}
/* R-158 part 4 (decision 2977): Clean up…'s "Not on any button or event": the app's own files in Drive that no row uses now. Looks in this
 * year's Event files folders (each game's folder and the folders in it) and the "<deck> slides" folders in the year's media folder; never
 * opens a file. A file counts only when apiBoardTrash would trash it (boardTrashOurs_) and no Event Files row of any year, no board button
 * and no Item Log row names it (by Drive ID, Link or a note). Shortcuts and Google folders are never listed. → { files: [{ id, name, where,
 * at }], more, looked }. Changes nothing; Clean up trashes with apiBoardTrash, which checks everything again. */
var LIB_UNUSED_MAX = 200, LIB_UNUSED_SECS = 60;
function apiLibraryUnused(p) {
  ownerOnly_(); p = p || {};
  var db = dbRead_(['Settings', 'Event Files', 'Board Buttons', 'Item Log']), S = Core.settingsMap(db), year = String(S['Active School Year'] || '');
  var used = Core.libraryUsedIds(db);  // B-26: the one rule (Event Files of any year: Drive ID, Link, Notes; buttons; the Item Log)
  var homes = [String(S[Core.DRIVE_MAIN_KEY] || '')];
  Object.keys(S).forEach(function (k) { if (k.indexOf(Core.MEDIA_KEY) === 0) homes.push(String(Core.mediaFolderLinkId(S[k]) || '')); });
  var main = null; try { main = driveMainFolder_(S); } catch (e) { main = null; }
  var started = Date.now(), files = [], more = false, seen = {};
  var late = function () { return Date.now() - started > LIB_UNUSED_SECS * 1000; };
  var look = function (folder) {
    var it; try { it = folder.getFiles(); } catch (e) { return; }
    while (it.hasNext()) {
      if (files.length >= LIB_UNUSED_MAX || late()) { more = true; return; }
      var f = it.next(), id = ''; try { id = String(f.getId()); } catch (e) { continue; }
      if (seen[id] || used[id]) continue; seen[id] = 1;
      if (importsTrashed_(f)) continue;
      var mime = ''; try { mime = String(f.getMimeType() || ''); } catch (e) { mime = ''; }
      if (/google-apps\.(shortcut|folder)$/.test(mime)) continue;
      if (!boardTrashOurs_(f, homes)) continue;
      var at = ''; try { at = new Date(f.getDateCreated()).toISOString().slice(0, 16); } catch (e) { at = ''; }
      files.push({ id: id, name: String(f.getName() || ''), where: String(folder.getName() || ''), at: at });
    }
  };
  var kids = function (folder) { var out = []; try { var it = folder.getFolders(); while (it.hasNext()) { var d = it.next(); if (!importsTrashed_(d)) out.push(d); } } catch (e) { out = []; } return out; };
  // Event files: the folder, each game's folder, and the folders in those (a game's "<deck> slides")
  var roots = []; try { roots = mediaAppRoots_(S, year, main); } catch (e) { roots = []; }
  roots.forEach(function (ef) { if (late()) { more = true; return; } look(ef); kids(ef).forEach(function (g) { if (late()) { more = true; return; } look(g); kids(g).forEach(function (s) { look(s); }); }); });  // bug-check: the time cap holds between folders too
  // the year's media folder: only "<deck> slides" folders, four levels down at most (venue › Events › game › slides)
  var walk = function (folder, depth) { kids(folder).forEach(function (d) { if (late()) { more = true; return; } if (/ slides$/.test(String(d.getName()).replace(/ \(private\)$/, ''))) look(d); else if (depth < 4) walk(d, depth + 1); }); };
  var mh = null; try { mh = mediaHome_(S, year); } catch (e) { mh = null; }
  if (mh) walk(mh, 1);
  return { files: files, more: more, looked: true };
}
/* Q-153 (his Dec 11 design): media by Drive folder. Each of this school year's files (Event Files rows of any kind with a Drive ID: media,
 * board files, scripts and reads, runs of show; Library › Media lists them all) → its folder path: its first parent, then that folder's parents, up to the PiRaiders folder or My Drive (neither named), names
 * joined with " › " ("Sponsors › Taco Place"; a file right in PiRaiders or My Drive gets that folder's name). A file it can't read gets ''
 * (the page groups it under "Folder not looked up"). Only folder names leave the server, never file contents or sharing. The answers keep in
 * the script cache (in pieces under the cache's 100 KB a value), each with the time it was looked up; a file the cache doesn't know yet, or
 * looked up over 6 hours ago, is looked up, within a time cap. Owner only; writes nothing. → { folders: { <Drive ID>: path }, more (the
 * time cap stopped it: ask again), left (files with no answer yet) }. */
var MEDIA_FOLDERS_CACHE = 'PR_MEDIA_FOLDERS', MEDIA_FOLDERS_TTL = 21600, MEDIA_FOLDERS_SECS = 25, MEDIA_FOLDERS_PIECE = 90000, MEDIA_FOLDERS_DEPTH = 12;
function mediaFoldersCacheGet_(cache) {
  if (!cache) return {};
  try {
    var n = Number(cache.get(MEDIA_FOLDERS_CACHE + '_n') || 0), parts = [];
    for (var i = 0; i < n; i++) { var p = cache.get(MEDIA_FOLDERS_CACHE + '_' + i); if (p === null || p === undefined) return {}; parts.push(p); }
    var o = n ? JSON.parse(parts.join('')) : {};
    return o && typeof o === 'object' ? o : {};
  } catch (e) { return {}; }
}
function mediaFoldersCachePut_(cache, map) {
  if (!cache) return;
  try {
    var s = JSON.stringify(map), all = {}, n = 0;
    for (var i = 0; i < s.length; i += MEDIA_FOLDERS_PIECE) all[MEDIA_FOLDERS_CACHE + '_' + (n++)] = s.slice(i, i + MEDIA_FOLDERS_PIECE);
    all[MEDIA_FOLDERS_CACHE + '_n'] = String(n);
    cache.putAll(all, MEDIA_FOLDERS_TTL);
  } catch (e) { /* the cache is best effort */ }
}
function apiMediaFolders() {
  ownerOnly_();
  var db = dbRead_(['Settings', 'Event Files', 'Board Buttons']), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), mainId = String(S[Core.DRIVE_MAIN_KEY] || '');
  var want = [], seen = {};
  (db['Event Files'] || []).forEach(function (r) {  // Finish #25: every kind (Library › Media lists scripts, reads, runs of show too)
    var id = String(r['Drive ID'] || '').trim(), y = String(r['School Year'] || '');
    if (!id || seen[id] || (y && year && y !== year)) return;
    seen[id] = 1; want.push(id);
  });
  Core.seasonMediaDriveIds(db).forEach(function (id) { if (!seen[id]) { seen[id] = 1; want.push(id); } });
  var cache = null; try { cache = CacheService.getScriptCache(); } catch (e) { cache = null; }
  var known = mediaFoldersCacheGet_(cache), out = {}, started = Date.now(), more = false, folderPath = {}, looked = 0;
  var parentOf = function (item) { try { var it = item.getParents(); return it.hasNext() ? it.next() : null; } catch (e) { return null; } };
  var pathOf = function (folder) {  // a folder's path, its own name last; memoised per folder for this call
    var names = [], f = folder, chain = [];
    for (var d = 0; f && d < MEDIA_FOLDERS_DEPTH; d++) {
      var fid = ''; try { fid = String(f.getId()); } catch (e) { fid = ''; }
      if (fid && folderPath[fid] !== undefined) { names = folderPath[fid] ? folderPath[fid].split(' › ').concat(names) : names; break; }
      var up = parentOf(f);
      if ((mainId && fid === mainId) || !up) { if (!names.length && !chain.length) { try { names = [String(f.getName() || '')]; } catch (e) { names = []; } } break; }  // PiRaiders or My Drive: not named
      var nm = ''; try { nm = String(f.getName() || ''); } catch (e) { nm = ''; }
      names.unshift(nm); chain.push(fid); f = up;
    }
    var p = names.filter(function (x) { return !!x; }).join(' › ');
    if (chain[0]) folderPath[chain[0]] = p;
    return p;
  };
  // Finish #25: each entry keeps when it was looked up ([path, ms]); one older than 6 hours (or in the old form, a bare path) is looked up
  // again, so a moved file never keeps its old folder because other files' lookups kept rewriting the cache
  var store = {}, left = 0, now0 = Date.now();
  want.forEach(function (id) {
    var k = Object.prototype.hasOwnProperty.call(known, id) ? known[id] : null;
    var fresh = Object.prototype.toString.call(k) === '[object Array]' && typeof k[1] === 'number' && now0 - k[1] >= 0 && now0 - k[1] < MEDIA_FOLDERS_TTL * 1000;
    if (fresh) { out[id] = String(k[0] || ''); store[id] = k; return; }
    if (Date.now() - started > MEDIA_FOLDERS_SECS * 1000) {  // the time cap: an old answer stands until the next call looks again
      more = true;
      if (k !== null) { var old = Object.prototype.toString.call(k) === '[object Array]' ? [String(k[0] || ''), Number(k[1]) || 0] : [String(k || ''), 0]; out[id] = old[0]; store[id] = old; } else left++;
      return;
    }
    var p = ''; looked++;
    try { var file = DriveApp.getFileById(id), parent = parentOf(file); p = parent ? pathOf(parent) : ''; } catch (e) { p = ''; }
    out[id] = p; store[id] = [p, Date.now()];
  });
  if (looked) mediaFoldersCachePut_(cache, store);
  return { folders: out, more: more, left: left };
}

/* ---- R-172 part 2 (decisions 3123–3136 and the build's own): the logo finder. One school a call (the page loops, one at a time, with a
 * progress line and Stop). Code first: the Texas HS Logo Project's page list (its sitemap, read at most once a week, kept as a file in
 * PiRaiders › Logos) and one school's page when the rule places it; Claude with web search only where code can't. The app downloads the
 * picture itself (Claude's web fetch can't read pictures), Claude looks at it, and Core.logoFindVerdict decides. Only the school's name,
 * mascot, city, district and sport go to Claude (Core.logoFindAsk). Files land in PiRaiders › Logos › Found online exactly as downloaded. */
var LOGO_FIND_PIC_MAX = 3.5 * 1024 * 1024, LOGO_SITEMAP_DAYS = 7, LOGO_SITEMAP_FILE = 'Logo Project pages.json', LOGO_FIND_FOLDER = 'Found online';
function logoFolder_(S) { return logoPlace_(S).folder; }
function logoPlace_(S) {
  var dl = dlNamed_(S, 'logos', 'Logos'); if (dl) return { folder: dl.folder, where: dl.where };  // Q-052: Persistent Library › Logos
  var main = driveMainFolder_(S);
  if (main && !backupsShared_(main)) return { folder: driveChild_(main, 'Logos'), where: String(main.getName()) + ' › Logos' };
  return { folder: driveChild_(DriveApp.getRootFolder(), 'PiRaiders Logos'), where: 'PiRaiders Logos' };
}
/** The site's page list: { pages, at, failed }. Read again when the kept copy is over a week old; a failed read keeps the old copy. */
function logoSitePages_(S, now) {
  var folder = logoFolder_(S), kept = null, file = null;
  try { var it = folder.getFilesByName(LOGO_SITEMAP_FILE); if (it.hasNext()) { file = it.next(); kept = JSON.parse(file.getBlob().getDataAsString() || '{}'); } } catch (e) { kept = null; }
  var fresh = kept && kept.at && Array.isArray(kept.pages) && String(kept.at).slice(0, 10) > Core.addDays(String(now).slice(0, 10), -LOGO_SITEMAP_DAYS);
  if (fresh) return { pages: kept.pages, at: kept.at, failed: false };
  var pages = [], ok = false, cache = null;
  try { cache = CacheService.getScriptCache(); if (cache.get('logositefail')) return { pages: kept && Array.isArray(kept.pages) ? kept.pages : [], at: kept ? kept.at : '', failed: true }; } catch (e) { cache = null; }  // bug-check: a site that didn't answer is tried again in an hour, not for every school
  try {
    var get = function (u) { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: true }); return r.getResponseCode() === 200 ? r.getContentText() : ''; };
    var top = Core.logoSitemap(get(Core.LOGO_FIND_SITE + 'sitemap.xml'));
    pages = top.pages.slice();
    top.maps.slice(0, 12).forEach(function (m) { Core.logoSitemap(get(m)).pages.forEach(function (p) { if (pages.indexOf(p) < 0) pages.push(p); }); });
    ok = pages.length > 0;
  } catch (e) { ok = false; }
  if (!ok) { try { if (cache) cache.put('logositefail', '1', 3600); } catch (e) { /* tried again next school */ } }
  if (!ok) return { pages: kept && Array.isArray(kept.pages) ? kept.pages : [], at: kept ? kept.at : '', failed: true };
  var text = JSON.stringify({ at: String(now).slice(0, 16), pages: pages });
  try { if (file) file.setContent(text); else folder.createFile(LOGO_SITEMAP_FILE, text, 'application/json'); } catch (e) { /* kept next time */ }
  return { pages: pages, at: String(now).slice(0, 16), failed: false };
}
/** The picture at an address: { bytes, mime, size } or null (not a picture, too big, or it didn't answer). */
function logoDownload_(url) {
  if (!/^https:\/\//i.test(String(url || ''))) return null;
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true }); if (r.getResponseCode() !== 200) return null;
    var b = r.getBlob(), bytes = b.getBytes(), size = Core.imageSize(bytes);
    if (!size || !bytes.length || bytes.length > LOGO_FIND_PIC_MAX) return null;
    return { bytes: bytes, mime: 'image/' + size.type, size: size };
  } catch (e) { return null; }
}
/** Claude's find call (web search on, at most 5 searches, shops blocked). Logs one AI Log row as feature "logo". */
function logoAskClaude_(rd, ask, extra) {
  var body = { model: rd.model, max_tokens: 4000, system: [{ type: 'text', text: Core.LOGO_FIND_RULES, cache_control: { type: 'ephemeral' } }],
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: Core.LOGO_FIND_SEARCHES, blocked_domains: Core.LOGO_FIND_BLOCKED }],
    messages: [{ role: 'user', content: [{ type: 'text', text: 'THE SCHOOL (JSON):\n' + JSON.stringify(ask) + (extra ? '\n\n' + extra : '') }] }],
    output_config: { effort: rd.effort, format: { type: 'json_schema', schema: Core.LOGO_FIND_SCHEMA } } };
  var at = dbNow_(), id = aiCallId_(at), r;
  try { r = aiFetch_('/messages', body, rd.key); }
  catch (e) { aiLog_({ id: id, now: at, feature: 'logo', model: rd.model, seconds: 0, result: 'error', note: String(e.message || e) }); throw e; }
  var json = r.json || {}, usage = json.usage || {}, fail = '', data = null;
  if (r.code !== 200) fail = aiFriendly_(r);
  else if (json.stop_reason === 'refusal') fail = 'Claude declined to look.';
  if (!fail) {
    var blocks = json.content || [], last = -1, text = '';
    blocks.forEach(function (c, i) { if (c.type !== 'text') last = i; });
    blocks.forEach(function (c, i) { if (c.type === 'text' && i > last) text += c.text; });
    try { data = JSON.parse(text); } catch (e) { var m = /\{[\s\S]*\}\s*$/.exec(text); try { data = m ? JSON.parse(m[0]) : null; } catch (e2) { data = null; } }
    if (!data || typeof data !== 'object') fail = 'Claude’s answer wasn’t in the expected form.';
  }
  aiLog_({ id: id, now: at, feature: 'logo', model: rd.model, seconds: r.secs, usage: usage, result: fail ? 'error' : 'ok', note: fail || 'find a logo, ' + ((usage.server_tool_use || {}).web_search_requests || 0) + ' searches' });
  if (fail) throw new Error(fail);
  return { data: data, cost: Core.aiCost(usage, rd.model) };
}
/** One school, start to finish, without writing a row: { verdict, how, answer, file, size, bytes, cost }. opt (R-172 part 3): { hunt: the
 * Low quality logo's check (the Logo Project's page already gave the small one, so Claude looks for a bigger original), keep(verdict, pic):
 * false = don't save the file (a hunt's smaller picture, a refresh's same picture) }. */
function logoFindOne_(rd, S, s, run, now, opt) {
  opt = opt || {};
  var cost = 0, how = 'code', answer = null, site = opt.hunt ? { pages: [], failed: false } : logoSitePages_(S, now), match = Core.logoSiteMatch(s, site.pages);
  if (match.slug) {
    try {
      var pr = UrlFetchApp.fetch(Core.LOGO_FIND_SITE + match.slug + '/', { muteHttpExceptions: true, followRedirects: true });
      var pg = pr.getResponseCode() === 200 ? Core.logoPageRead(pr.getContentText()) : null;
      if (pg && pg.img) answer = { found: true, img: pg.img, page: Core.LOGO_FIND_SITE + match.slug + '/', kind: 'logo project', sure: 'sure', why: 'Its page on the Texas HS Logo Project.', alts: pg.alts, lines: [pg.title].concat(pg.lines) };
    } catch (e) { answer = null; }
  }
  if (!answer) {
    how = 'claude';
    var extra = opt.hunt ? 'THE APP ALREADY HAS: ' + (opt.hunt.img || 'a small copy') + ' (' + opt.hunt.w + '×' + opt.hunt.h + ' pixels). Find a bigger original of this same logo; found=false when there is none.' : '';
    var ask = logoAskClaude_(rd, Core.logoFindAsk(s, {}), extra); cost += ask.cost;
    answer = Core.logoFindAnswer(ask.data);
  }
  var pic = answer.found ? logoDownload_(answer.img) : null, look = null;
  if (pic) {
    var lines = (answer.lines || []).filter(Boolean).join('\n');
    var parts = [{ type: 'image', source: { type: 'base64', media_type: pic.mime === 'image/jpeg' ? 'image/jpeg' : pic.mime, data: Utilities.base64Encode(pic.bytes) } },
      { type: 'text', text: 'THE SCHOOL (JSON):\n' + JSON.stringify(Core.logoFindAsk(s, {})) + (lines ? '\n\nWHAT ITS PAGE SAYS:\n' + lines : '') + '\n\nThe picture is ' + pic.size.w + '×' + pic.size.h + ' pixels.' }];
    try { var lk = aiAsk_('logo', rd, Core.LOGO_LOOK_RULES, parts, Core.LOGO_LOOK_SCHEMA, 'look at a logo', 600); look = lk.data; cost += Core.aiCost(lk.usage, rd.model); } catch (e) { look = null; }
  }
  var verdict = Core.logoFindVerdict({ answer: answer, look: look, size: pic ? pic.size : null }), file = '';
  if (pic && verdict.s !== 'none' && (!opt.keep || opt.keep(verdict, pic, answer))) {
    var nm = String(s.name || 'School').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'School';
    var f = driveChild_(logoFolder_(S), LOGO_FIND_FOLDER).createFile(Utilities.newBlob(pic.bytes, pic.mime, nm + ' logo (found online).' + (pic.size.type === 'jpeg' ? 'jpg' : pic.size.type)));
    try { f.setDescription('Found online by the PiRaiders Scheduler (' + String(now).slice(0, 10) + ') at ' + answer.page + '. Exactly as downloaded.'); } catch (e) { /* the description is a courtesy */ }
    file = String(f.getId());
  }
  return { verdict: verdict, how: how, answer: answer, file: file, size: pic ? pic.size : null, bytes: pic ? pic.bytes.length : 0, cost: cost, siteFailed: site.failed };
}
/** Find logos online…: p = { key (one school), run (this run's id), again (look again at a "No logo found"), year, over }. Past the school
 * year's budget (3300) nothing is called unless he said Go ahead anyway (over, 3301); for Wylie High or East (3125) never. Writes the school's
 * row only if it still has no logo (2724). */
function apiLogoFind(p) {
  ownerOnly_(); p = p || {};
  var rd = aiReady_('logo', ['Schools']), now = dbNow_(), year = String(rd.S['Active School Year'] || '');
  var run = /^[A-Za-z0-9_-]{1,30}$/.test(String(p.run || '')) ? String(p.run) : 'LF' + now.replace(/\D/g, '').slice(2, 12);
  var r = logoFindRun_(rd, String(p.key || ''), run, now, year, p.year || year, { over: p.over === true });
  if (!r.view) return r;
  var out = r.view; delete r.view;
  return Object.assign({ db: out.db, revision: out.revision }, r);
}
/** One school's search and its row (the button's and the night's): { key, s, why, how, cost, run, cap, used, view } or { capped } / { skipped } / { message }.
 * o (R-172 part 3): { over: past the budget on his Go ahead anyway (3301); night: stop while less than one school's most is left; mode: 'new'
 * (no logo yet), 'hunt' (a bigger original for a Low quality logo, 3136) or 'refresh' (the yearly look again, 3303) }. */
function logoFindRun_(rd, key, run, now, year, viewYear, o) {
  o = o || {}; var mode = o.mode || 'new';
  var cap = Core.logoFindCapLeft(aiLogRows_(), rd.S, now), s = Core.schoolList(rd.db).filter(function (x) { return x.key === key; })[0];
  if (!s) return { message: 'That school isn’t on the list any more.' };
  if (!o.over && (cap.left <= 0 || (o.night && cap.left < Core.LOGO_FIND_EACH))) return { capped: true, cap: cap.cap, used: cap.used };
  if (Core.logoFindOwn(s)) return { skipped: true, key: s.key };
  var c0 = Core.logoCheckRead(s.logoCheck), st0 = Core.logoFindState(s);
  if (mode === 'new' ? Core.schoolLogo(s) : mode === 'hunt' ? st0 !== 'low' : (st0 !== 'found' && st0 !== 'low')) return { skipped: true, key: s.key };
  var opt = mode === 'hunt' ? { hunt: c0, keep: function (v, pic, a) { return v.s === 'linked' && a.img !== c0.img && Math.min(pic.size.w, pic.size.h) > Math.min(c0.w, c0.h); } }
    : mode === 'refresh' ? { keep: function (v, pic, a) { return (v.s === 'linked' || v.s === 'low') && !Core.logoSamePic(c0, { img: a.img, size: pic.size, bytes: pic.bytes.length }); } } : {};
  var r = logoFindOne_(rd, rd.S, s, run, now, opt), view = null;
  var lock = dbLock_(60000);  // the search is paid for: wait for a busy Sheet
  try {
    var db = dbReadAll_(), row = (db.Schools || []).filter(function (x) { return String(x['School Key']) === s.key; })[0];
    var cur = row ? Core.schoolList({ Schools: [row] })[0] : null, got = { verdict: r.verdict, how: r.how, img: r.answer.img, page: r.answer.page, kind: r.answer.kind, size: r.size, bytes: r.bytes, file: r.file, run: run, now: now, year: year };
    var hp = cur && mode === 'hunt' ? Core.logoHuntPatch(cur, got) : cur && mode === 'refresh' ? Core.logoRefreshPatch(cur, got) : null;
    var patch = mode !== 'new' ? (hp ? hp.patch : null) : cur ? Core.logoFindPatch(cur, r.verdict, { how: r.how, img: r.answer.img, page: r.answer.page, kind: r.answer.kind, size: r.size, bytes: r.bytes, file: r.file, run: run, now: now, year: year, alts: r.answer.alts }) : null;
    if (patch) { Object.keys(patch).forEach(function (k) { row[k] = patch[k]; }); dbBumpRevision_(db); dbWrite_(db, ['Schools', 'Settings']); SpreadsheetApp.flush(); }
    if (viewYear) view = viewFor_(db, viewYear);
  } finally { lock.releaseLock(); }
  return { key: s.key, s: r.verdict.s, why: r.verdict.why, how: r.how, cost: Math.round(r.cost * 10000) / 10000, siteFailed: r.siteFailed, run: run, mode: mode, replaced: !!(hp && hp.replaced), newer: !!(hp && hp.newer),
    cap: cap.cap, used: Math.round((cap.used + r.cost) * 10000) / 10000, view: view };
}
/** Overnight (3128): once a night between 1 and 5 AM, from the hourly run, up to 10 schools never looked for (and last year's "No logo
 * found", once a year, 3124), one at a time, stopping at 3 minutes or the month's limit. Off when AI is off or there is no key. Its run is
 * named LFN<date>, so Today shows "N logos linked online overnight" with Check them and Undo. */
var LOGO_NIGHT_MAX = 10, LOGO_NIGHT_MS = 180000;
function logoFindAuto_() {
  var now = dbNow_(), hour = +String(now).slice(11, 13), day = String(now).slice(0, 10), props = PropertiesService.getScriptProperties();
  if (hour < 1 || hour > 5 || props.getProperty('PR_LOGO_NIGHT') === day) return 0;
  var rd; try { rd = aiReady_('logo', ['Schools']); } catch (e) { return 0; }
  props.setProperty('PR_LOGO_NIGHT', day);
  // R-172 part 3: new schools first, then Low quality logos due a hunt (3136), then the yearly refresh (3303); never past the budget (3300)
  var year = String(rd.S['Active School Year'] || ''), list = Core.schoolList(rd.db), now0 = dbNow_(), newOnes = Core.logoFindDue({ schools: list, year: year }, {});
  var due = newOnes.map(function (x) { return { key: x.key, mode: 'new' }; })
    .concat(Core.logoHuntDue({ schools: list }, now0).map(function (x) { return { key: x.key, mode: 'hunt' }; }))
    .concat(Core.logoRefreshDue({ schools: list }, year).map(function (x) { return { key: x.key, mode: 'refresh' }; })).slice(0, LOGO_NIGHT_MAX);
  var t0 = Date.now(), run = 'LFN' + day.replace(/-/g, ''), n = 0, capped = false, failed = 0;
  for (var i = 0; i < due.length && Date.now() - t0 < LOGO_NIGHT_MS; i++) {
    var r; try { r = logoFindRun_(rd, due[i].key, run, dbNow_(), year, '', { night: true, mode: due[i].mode }); } catch (e) { console.warn('Logo finder: ' + e.message); if (++failed >= 3) break; continue; }  // one school that always fails never keeps the rest waiting night after night
    if (r.capped) { capped = true; break; }
    if (r.s) n++;
  }
  logoBudgetMark_(capped && newOnes.length ? Core.logoYearSpan(now0).label : '');
  return n;
}
/** Today's "this year's logo budget is used" line (3300): the overnight run marks the school year when it stopped with new schools left, and clears it otherwise. */
function logoBudgetMark_(year) {
  var lock = dbLock_();
  try {
    var db = dbRead_(['Settings']), cur = String(Core.settingsMap(db)[Core.LOGO_BUDGET_OUT_KEY] || '');
    if (cur === year) return;
    dbSetting_(db, Core.LOGO_BUDGET_OUT_KEY, year); dbBumpRevision_(db); dbWrite_(db, ['Settings']); SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
/** Undo a run (3133): every school it linked goes back to the logo before. p = { run, year }. The found files stay in Drive. */
function apiLogoFindUndo(p) {
  ownerOnly_(); p = p || {};
  var lock = dbLock_(), out, n = 0;
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), list = Core.schoolList(db), now = dbNow_();
    Core.logoFindUndo({ schools: list }, String(p.run || ''), now).forEach(function (u) {
      var row = (db.Schools || []).filter(function (x) { return String(x['School Key']) === u.key; })[0]; if (!row) return;
      Object.keys(u.patch).forEach(function (k) { row[k] = u.patch[k]; }); n++;
    });
    if (n) { dbBumpRevision_(db); dbWrite_(db, ['Schools', 'Settings']); SpreadsheetApp.flush(); }
    out = viewFor_(db, p.year || S['Active School Year']);
  } finally { lock.releaseLock(); }
  return { db: out.db, revision: out.revision, undone: n };
}
/** The Find logos online… window's money line: { cap, used, left, ready }. */
function apiLogoFindInfo() {
  ownerOnly_();
  var S = Core.settingsMap(dbRead_(['Settings'])), o = Core.aiOptions(S), c = Core.logoFindCapLeft(aiLogRows_(), S, dbNow_());
  return { cap: c.cap, used: c.used, left: c.left, year: c.year, on: o.on, key: !!aiKey_() };
}
/* ---- R-96 (row 24g): the button email. To whoever pushes the board's buttons (a Contacts row: staff, never a student), from you, you in Cc,
 * only on your press of Send. The page sends a Contact Key; the address is found here. Logged in Messages (Purpose Board buttons). */
function apiButtonEmail(p) {
  ownerOnly_();
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
  var M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var ek = String(p.event || ''), has = function (o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); };
  var sp = p.sport ? Core.boardSportById(M, p.sport) : null, ev = p.sport ? null : has(M.eventByKey, ek) ? M.eventByKey[ek] : null;  // Q-014: a sport's set
  if (p.sport && !sp) throw new Error('That sport isn’t in the Media Router any more. Save, then try again.');
  if (!p.sport && !ev) throw new Error('That event isn’t in ' + year + '.');
  var mail = sp ? Core.boardSetEmail(M, sp, { to: p.to || '' }) : Core.buttonEmail(M, ev, { to: p.to || '', system: String(p.system || '') });
  var tKey = sp ? sp.id : ev.key, tName = sp ? sp.sport + '’s set' : ev.name;
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  var body = p.body === undefined || p.body === null || !String(p.body).trim() ? mail.body : String(p.body).slice(0, Core.BOARD_MAIL_MAX);
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google’s daily email limit is used up. Try again tomorrow.');
  if (p.test) {  // Send me a test: to you only, nothing logged
    MailApp.sendEmail({ to: me, subject: subjectLine_('[Test] ' + mail.subject), body: body, name: programName_() });
    return { sent: 1, test: true, message: 'Sent a test to you only.' };
  }
  if (mail.missing) throw new Error(mail.missing);
  var c = mail.to, addr = String(c.email || '').trim();
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(addr)) throw new Error(c.name + ' has no usable email in People › Contacts.');
  if (Core.contactIsStudent({ Name: c.name, Email: addr }, S, Core.contactKnownPeople(db))) throw new Error('A student can’t get this email: ' + c.name + ' matches a student’s name or email.');
  if (mail.sent && !p.again) throw new Error('Already sent ' + Core.fmtStamp(mail.sent.at) + ' to ' + mail.sent.to + '. Use Send again… to send it again.');
  // Bug-check: a send the Sheet couldn't record yet (busy, or the write failed), or a second press at the same moment, still counts as sent.
  var mark = 'PR_BOARDMAIL ' + tKey, props = PropertiesService.getScriptProperties(), lk = dbLock_();
  try {
    var was = props.getProperty(mark);
    if (was && !p.again) throw new Error('Already sent ' + Core.fmtStamp(String(was).slice(0, 16)) + ' (it isn’t in Messages yet). Use Send again… to send it again.');
    props.setProperty(mark, dbNow_());
  } finally { lk.releaseLock(); }
  try { MailApp.sendEmail({ to: addr, cc: me, subject: subjectLine_(mail.subject), body: body, name: programName_() }); }
  catch (e) { props.deleteProperty(mark); throw new Error(Core.noAddresses(e.message || String(e))); }
  var at = dbNow_(), msg = 'Emailed ' + c.name + ' the media for ' + tName + ', with you in Cc.', view = null;
  var lock = dbLockAfterSend_(3, 60000);
  if (!lock) return { sent: 1, message: msg + ' The Sheet stayed busy, so it isn’t in Messages yet.' };
  try {
    var d = dbReadAll_(), key = Core.nextKey('Messages', d.Messages || []);
    (d.Messages = d.Messages || []).push({ 'Message Key': key, 'School Year': year, Month: at.slice(0, 7), Purpose: Core.BOARD_MAIL_PURPOSE, Subject: mail.subject, Intro: '', Closing: '',
      Action: 'Emailed', Recipients: c.name, 'Sent At': at, Notes: tKey + ' · ' + (mail.board ? mail.board.key : ''), 'Updated At': at });
    dbSetting_(d, 'Data Revision', (Number(Core.settingsMap(d)['Data Revision']) || 1) + 1);
    dbWrite_(d, ['Messages', 'Settings']);
    props.deleteProperty(mark);  // in Messages now: the usual Already sent takes over
    try { dbAppendLog_([{ 'Change ID': 'CH' + at.replace(/\D/g, '').slice(2, 14) + '904', 'Batch ID': 'BOARDMAIL', Timestamp: at, User: me, 'School Year': year, Action: 'Add', Table: 'Messages', 'Record Key': key,
      Summary: 'Media for ' + tName + ' emailed to ' + c.name, Before: '', After: '' }]); } catch (e1) { console.error('Change Log write failed: ' + e1.message); }
    view = viewFor_(d, year);
  } finally { lock.releaseLock(); }
  return Object.assign(view || {}, { sent: 1, message: msg });
}
