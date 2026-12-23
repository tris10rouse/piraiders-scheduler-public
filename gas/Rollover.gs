/**
 * PiRaiders Rollover 2.31.0 (the archive copy goes in that year's folder) — close a school year and start the next. (2.25.1: a blank Hiring For clears like the year after; a shared archive folder is named.)
 * 1. apiArchiveYear makes a full copy of the workbook (your permanent record for that year).
 * 2. apiRollover applies the plan the app built (close year, graduate seniors, copy recurring
 *    events as tentative, switch the active year) in one locked save, logged like any other.
 * All years stay in this workbook; closed years are read-only in the app.
 * 2.7.0: new hires (Incoming) become Active, and applicants' private details are cleared (#182).
 */

function apiArchiveYear(year) {
  ownerOnly_();
  var ss = dbSs_(), db = dbRead_(['Settings', 'School Years']), S = Core.settingsMap(db);
  year = year || S['Active School Year'];
  var file = DriveApp.getFileById(ss.getId());
  var main = S['Archive Folder ID'] ? null : driveMainFolder_(S), yf = null;  // 2.31.0: in that year's folder once the PiRaiders folder exists
  if (main) { try { var dly = dlFolder_(S, 'archive', { year: year }); yf = dly ? dly.folder : Core.dlOn(S) ? null : driveYearFolder_(main, year); } catch (e) { yf = null; } }  // bug-check: never stops the archive  // Q-052: Archives › <year>, never shared
  var folder = S['Archive Folder ID'] ? DriveApp.getFolderById(S['Archive Folder ID']) : yf ? yf : (file.getParents().hasNext() ? file.getParents().next() : DriveApp.getRootFolder());
  var stamp = dbNow_().slice(0, 10);
  var copy = file.makeCopy((S['Program Name'] || 'PiRaiders') + ' ' + year + ' archive (' + stamp + ')', folder);
  // Copying a workbook also copies any Google Form linked to it. Those copies would quietly accept
  // answers nobody reads, so stop and trash them (the real forms are untouched).
  var trashed = 0, ours = {}, kept = false;
  (dbRead_(['Forms']).Forms || []).forEach(function (f) { ours[f['Form ID']] = 1; });
  var arch = null;
  try {
    arch = SpreadsheetApp.openById(copy.getId());
    arch.getSheets().forEach(function (sh) {
      var url = ''; try { url = sh.getFormUrl() || ''; } catch (e) { url = ''; }
      if (!url) return;
      try {
        var f = FormApp.openByUrl(url);
        if (ours[f.getId()]) return;
        f.setAcceptingResponses(false);
        DriveApp.getFileById(f.getId()).setTrashed(true); trashed++;
      } catch (e) { /* leave it; the setup guide says to check Drive */ }
    });
    // The archive keeps no private details of applicants who weren't hired (decision 182), like the live workbook after the rollover.
    // Its own try, and said when it fails: nothing else tells you the details are still in there.
    try { archiveClearApplicants_(arch, year); } catch (e) { kept = true; console.warn('Archive: applicants’ private details were not cleared: ' + e.message); }
    // Mark every tab as a protected snapshot so nobody edits the archive by accident.
    arch.getSheets().forEach(function (sh) { var p = sh.protect().setDescription('Archive copy of ' + year + '. Edit the live workbook instead.'); p.setWarningOnly(true); });
  } catch (e) { if (!arch) kept = true; /* protection is a courtesy */ }
  var lock = dbLock_();
  try {
    var all = dbRead_(['Settings', 'School Years']);
    all['School Years'].forEach(function (y) { if (y['School Year'] === year) y['Archive URL'] = copy.getUrl(); });
    dbBumpRevision_(all);
    dbWrite_(all, ['School Years', 'Settings']);
  } finally { lock.releaseLock(); }
  // 2.25.1 bug-check: the archive holds every student's private details, like Export data: say so when its folder is shared.
  var shared = false; try { shared = backupsShared_(folder); } catch (e) { shared = false; }
  return { url: copy.getUrl(), message: 'Archive saved: ' + copy.getName() + (trashed ? ' (' + trashed + ' copied form' + (trashed > 1 ? 's' : '') + ' trashed)' : '') + (shared ? '. Its folder is shared: the copy holds students’ phones, personal emails and IDs, so move it somewhere only you can open.' : '') +
    (kept ? '. The private details of applicants who weren’t hired couldn’t be cleared from the copy: open it and empty Personal Email, Phone, District Student ID and Response Edit URL for them on its Applicants tab.' : ''), warning: shared || kept };
}

function apiRollover(p) {
  ownerOnly_();  // backlog B-24: as apiArchiveYear above (the starter's api() reaches it directly)
  if (!p || !p.from || !p.to || !/^\d{4}-\d{4}$/.test(p.to)) throw new Error('The rollover plan is incomplete. Start the checklist again.');
  // R-138 part 2 (2.137.0, 3108): read East's attendance office page again for the new year (outside the lock: slow); if it can't, nothing
  // changes and the new year's checklist says "Type East's attendance clerks".
  var east = [];
  try { east = officeReadEast_(); } catch (e0) { east = []; }
  // R-153 (3029): look at the district's Payroll page for the new year's next year (outside the lock: slow); the result is only a Settings line.
  var pay = null; try { pay = payrollFetch_(); } catch (e1) { pay = null; }
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db);
    if (S['Active School Year'] !== p.from) throw new Error(p.from + ' is no longer the active year. Reload the app.');
    var now = dbNow_(), user = Session.getActiveUser().getEmail() || 'you';
    var res = Core.applyChanges(db, p.changes || [], { now: now, user: user, year: p.from, batch: 'ROLLOVER-' + p.to, ignore: SAVE_IGNORE });  // 2.49.1 (bug-check): the same columns as apiSave
    if (res.conflicts.length) throw new Error('Rollover stopped before changing anything: ' + res.conflicts[0].message + ' Reload and try again.');
    var cleared = rolloverClearApplicants_(db, p.from);
    if (p.archiveUrl) (db['School Years'] || []).forEach(function (y) { if (y['School Year'] === p.from && !y['Archive URL']) y['Archive URL'] = p.archiveUrl; });
    if (east.length === 2) { dbSetting_(db, Core.OFFICE_KEY + 'East', east.join(', ')); dbSetting_(db, Core.OFFICE_READ_KEY + 'East', now.slice(0, 10)); }
    if (pay) { try { payrollRecord_(db, p.to, pay, now); } catch (e2) { console.warn('Payroll page: ' + e2.message); } }
    dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
    dbWrite_(db, res.touched.concat(['Settings', 'School Years']).concat(cleared ? ['Applicants'] : []).filter(function (t, i, a) { return a.indexOf(t) === i; }));
    try { dbAppendLog_(res.log); } catch (e) { console.error('Change Log write failed: ' + e.message); }  // the new year itself is saved
    return viewFor_(db, p.to);
  } finally { lock.releaseLock(); }
}
/** Year end (#182, your answer to question 9): the private details of everyone who applied this year and wasn't
 * hired, and of last year's hires (they are on the Students tab now), are cleared. Names, answers, scores and
 * notes stay, so a student who applies again shows "Applied before" with your reason (2.8.0). This year's hires keep theirs until next year's rollover. */
function rolloverClearApplicants_(db, from) {
  var n = 0, hired = ['Accepted', 'On roster'];
  (db.Applicants || []).forEach(function (a) {
    // Hires for the year closing (or earlier) had their season: their details are on the roster, or no longer needed.
    var mine = a['School Year'] === from && hired.indexOf(a.Stage) < 0, hf = Core.hiredFor(a), last = !!hf && hf <= from;  // 2.25.1: a blank Hiring For means the year after (Core.hiredFor)
    if (!mine && !last) return;
    var had = false;
    ['Personal Email', 'Phone', 'District Student ID', 'Response Edit URL'].forEach(function (f) { if (String(a[f] || '') !== '') { a[f] = ''; had = true; } });
    if (had) n++;
  });
  return n;
}
/** The same clearing on the archive copy (a Sheet, not the db): blank the private columns on matching Applicants rows. */
function archiveClearApplicants_(book, year) {
  var sh = book.getSheetByName('Applicants'); if (!sh || sh.getLastRow() < 2) return 0;
  var vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), head = vals[0].map(function (h) { return String(h).trim(); });
  var col = function (n) { return head.indexOf(n); }, cols = ['Personal Email', 'Phone', 'District Student ID', 'Response Edit URL'].map(col).filter(function (i) { return i >= 0; });
  var n = 0, hired = ['Accepted', 'On roster'];
  for (var r = 1; r < vals.length; r++) {
    var row = vals[r], sy = String(row[col('School Year')] || ''), stage = String(row[col('Stage')] || ''), hf = Core.hiredFor({ 'School Year': sy, 'Hiring For': String(row[col('Hiring For')] || '') });
    if (!((sy === year && hired.indexOf(stage) < 0) || (hf && hf <= year))) continue;  // 2.25.1: blank Hiring For = the year after
    cols.forEach(function (c) { if (row[c] !== '') { row[c] = ''; n++; } });
  }
  // One write per column, not one per cell (a big Applicants tab stays fast).
  if (n) cols.forEach(function (c) { sh.getRange(2, c + 1, vals.length - 1, 1).setValues(vals.slice(1).map(function (row) { return [row[c]]; })); });
  return n;
}

/** R-109 part 1 (3048): Find dates for last year's copies. The page holds one school year, so the ties to last year's events are found here
 * (Core.copyAnchors: event keys, names and dates of events only; no crews, no students). Read only; nothing is saved. */
function apiCopyDates() {
  var db = dbReadAll_(), M = Core.buildModel(db, { now: dbNow_().slice(0, 16) });
  return { ok: true, year: M.year, anchors: Core.copyAnchors(M, db) };
}
/** Q-024 part 1 (his Keep, Dec 1): after the roll-over, everything in Tang Drop Off but its Archive folder goes into Tang Drop Off › Archive ›
 * <from>, so the folder the videographer has open keeps its place and link every year. Only once Tang Drop Off is set (Settings › Tang Drop Off
 * Folder, made in part 3). Safe to press again: what moved is in the archive. p: { from, to } → { moved, failed, message }. */
function apiHypeRoll(p) {
  ownerOnly_(); p = p || {};
  var from = String(p.from || ''), to = String(p.to || '');
  if (!/^\d{4}-\d{4}$/.test(from) || !/^\d{4}-\d{4}$/.test(to) || from >= to) throw new Error('Pick the school years first.');
  var S = Core.settingsMap(dbRead_(['Settings'])), id = Core.mediaFolderLinkId(S[Core.HYPE_DROP_KEY] || '');
  if (!id) return { moved: 0, failed: 0, message: '' };
  var drop; try { drop = DriveApp.getFolderById(id); } catch (e) { throw new Error('Tang Drop Off can’t be opened, so last year’s files stay in it. Move them into its Archive in Drive.'); }
  var child = function (f, name) { var it = f.getFoldersByName(name); while (it.hasNext()) { var c = it.next(); if (!importsTrashed_(c)) return c; } return f.createFolder(name); };
  var arch = child(drop, 'Archive'), out = { moved: 0, failed: 0, names: [] }, archId = String(arch.getId()), dests = {}, keepId = String(S[Core.hypeSheetKey(to)] || '');
  // Q-029: the app's own folders (Invoices, Completed videos › Without logo / With logo) keep their place and link; what is in them goes to the
  // same place under Archive › <from>.
  var skel = {}; Object.keys(Core.HYPE_DROP_PATHS).forEach(function (k) { var p = Core.HYPE_DROP_PATHS[k]; for (var i = 1; i <= p.length; i++) skel[p.slice(0, i).join('/')] = 1; });
  var destFor = function (rel) { var k = rel.join('/'); if (!dests[k]) { var d = child(arch, from); rel.forEach(function (nm) { d = child(d, nm); }); dests[k] = d; } return dests[k]; };
  var move = function (obj, name, rel) {
    try { obj.moveTo(destFor(rel)); out.moved++; } catch (e) { out.failed++; out.names.push(name); console.warn('Tang Drop Off: ' + name + ' stayed (' + e.message + ')'); }
  };
  var sweep = function (folder, rel) {
    var fo = folder.getFolders(), fi = folder.getFiles(), kids = [];
    while (fo.hasNext()) { var d = fo.next(); if (!importsTrashed_(d) && String(d.getId()) !== archId) kids.push({ o: d, folder: true }); }
    while (fi.hasNext()) { var f = fi.next(); if (!importsTrashed_(f)) kids.push({ o: f, folder: false }); }
    kids.forEach(function (k) {
      var name = String(k.o.getName()), here = rel.concat([name]);
      if (!k.folder && keepId && String(k.o.getId()) === keepId) return;  // Q-030: the new year's shared sheet stays
      if (k.folder && skel[here.join('/')]) sweep(k.o, here); else move(k.o, name, rel);
    });
  };
  sweep(drop, []);
  var msg = out.moved ? 'Tang Drop Off: ' + out.moved + ' moved into Archive › ' + from + '.' : 'Tang Drop Off had nothing to sweep.';
  if (out.failed) msg += ' ' + out.failed + ' stayed (' + out.names.slice(0, 3).join(', ') + (out.names.length > 3 ? '…' : '') + '): move them in Drive.';
  return { moved: out.moved, failed: out.failed, message: msg };
}
/** Q-028 part 2 (his Keep, Dec 1): the hype video coach form, one per school year (Core.hypeFormSpec). p.action make | sync. Make builds it
 * once with this year's programs in its list (never a second form); every sync reads new answers onto the projects (Core.hypeFormApply: never
 * who answered) and keeps the list matching Hype videos. Slow Google work happens outside the lock. */
function apiHypeForm(p) {
  ownerOnly_(); ensureTabs_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), idKey = Core.hypeFormKey('id', year), msg = '';
  if (p.action === 'make' && !S[idKey]) {
    var names = hypeFormNames_(db, year);
    if (!names.length) throw new Error('Add the programs first (Hype videos › Add programs…): the form lists them.');
    var spec = Core.hypeFormSpec(S, year, names), form, entry;
    formsBuildBegin_();
    try {
      try { form = FormApp.create(spec.title, true); } catch (e) { form = FormApp.create(spec.title); }
      try {
        entry = hypeFormBuild_(form, spec);
        try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
      } catch (e) { trashForm_(form); throw new Error(e.message + ' The half-built form was moved to the trash, so running this again is safe.'); }
    } finally { formsBuildEnd_(); }
    drivePlace_(form.getId(), year, S);
    var lock, trashed = false;
    try { lock = dbLock_(); } catch (e) { trashForm_(form); throw e; }
    try {
      var d = dbReadAll_();
      if (Core.settingsMap(d)[idKey]) { trashForm_(form); trashed = true; throw new Error('The coach form was just made. Reload the app.'); }
      dbSetting_(d, idKey, form.getId()); dbSetting_(d, Core.hypeFormKey('url', year), form.getPublishedUrl()); dbSetting_(d, Core.hypeFormKey('entry', year), entry);
      dbBumpRevision_(d); dbWrite_(d, ['Settings']);
    } catch (e) { if (!trashed) trashForm_(form); throw e; } finally { lock.releaseLock(); }
    msg = 'Coach form made. The kickoff email links it, and the app reads the answers every hour.';
  }
  var r = hypeFormSync_();
  if (!msg) msg = r ? r.message : 'There’s no coach form for ' + year + ' yet. Make it in Settings › General › Places › Hype videos.';
  return Object.assign(viewFor_(dbReadAll_(), year), { message: msg });
}
/** This year's programs as the form's list shows them, A to Z. */
function hypeFormNames_(db, year) {
  var seen = {}, out = [];
  (db['Hype Videos'] || []).forEach(function (r) {
    if (String(r['School Year'] || '') !== year || !String(r['Project Key'] || '')) return;
    var n = Core.hypeProgramName(r.School, r.Sport); if (n && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = 1; out.push(n); }
  });
  return out.sort();
}
/** Builds the questions; returns the entry that picks the program in a link ("entry.123"). */
function hypeFormBuild_(form, spec) {
  form.setDescription(spec.description).setConfirmationMessage(spec.thanks);
  try { form.setRequireLogin(true); } catch (e) { /* not a Workspace domain form */ }
  var list = null;
  spec.questions.forEach(function (q) {
    var it = q.kind === 'list' ? form.addListItem() : q.kind === 'choice' ? form.addMultipleChoiceItem() : q.kind === 'para' ? form.addParagraphTextItem() : form.addTextItem();
    it.setTitle(q.title).setRequired(!!q.required);
    if (q.help) it.setHelpText(q.help);
    if (q.choices) it.setChoiceValues(q.choices);
    if (q.other && typeof it.showOtherOption === 'function') it.showOtherOption(true);
    if (q.key === 'program') list = it;
  });
  var url = form.createResponse().withItemResponse(list.createResponse(spec.questions[0].choices[0])).toPrefilledUrl();
  var m = /[?&](entry\.\d+)=/.exec(String(url));
  if (!m) throw new Error('Google didn’t give the form a link that picks the program.');
  return m[1];
}
/** Reads new coach form answers onto the projects; null when there's no form this year. */
function hypeFormSync_() {
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), id = String(S[Core.hypeFormKey('id', year)] || ''), Q = Core.HYPE_FORM_Q;
  if (!id) return null;
  var form; try { form = FormApp.openById(id); } catch (e) { throw new Error('The coach form can’t be opened (was it deleted?). Clear ' + Core.hypeFormKey('id', year) + ' in Settings and make it again.'); }
  var names = hypeFormNames_(db, year);
  form.getItems().forEach(function (it) {
    if (it.getTitle() !== Q.program || !names.length) return;
    var li = it.asListItem(), cur = li.getChoices().map(function (c) { return String(c.getValue()); });
    if (cur.join('\n') !== names.join('\n')) li.setChoiceValues(names);  // the list follows Hype videos
  });
  var keyOf = {}; Object.keys(Q).forEach(function (k) { keyOf[Q[k]] = k; });
  var tz = dbSs_().getSpreadsheetTimeZone(), readKey = Core.hypeFormKey('read', year), since = Number(S[readKey] || 0), newest = since, answers = [];
  (since ? form.getResponses(new Date(since - 15 * 60000)) : form.getResponses()).forEach(function (resp) {
    var ts = resp.getTimestamp().getTime(); if (ts > newest) newest = ts;
    var a = { id: String(resp.getId()), at: Core.nowIn(tz, resp.getTimestamp()), old: !!since && ts <= since };
    resp.getItemResponses().forEach(function (ir) { var k = keyOf[ir.getItem().getTitle()]; if (k) a[k] = String(ir.getResponse() || '').trim(); });
    answers.push(a);
  });
  var lock = dbLock_(), res;
  try {
    var d = dbReadAll_(), S2 = Core.settingsMap(d);
    res = Core.hypeFormApply(d, year, answers, dbNow_().slice(0, 16));
    var byKey = {}; res.rows.forEach(function (r) { byKey[r['Project Key']] = r; });
    d['Hype Videos'] = (d['Hype Videos'] || []).map(function (r) { return byKey[r['Project Key']] || r; });
    var moveOn = newest > Number(S2[readKey] || 0);  // never back, when two reads overlap
    if (moveOn) dbSetting_(d, readKey, String(newest));
    if (res.rows.length) dbBumpRevision_(d);
    if (res.rows.length || moveOn) dbWrite_(d, res.rows.length ? ['Hype Videos', 'Settings'] : ['Settings']);
  } finally { lock.releaseLock(); }
  return { added: res.matched, message: (res.matched ? Core.plural(res.matched, 'new coach form answer') : 'No new coach form answers') +
    (res.unmatched ? ' (' + Core.plural(res.unmatched, 'answer') + ' for a program not on Hype videos)' : '') + '.' };
}
/** The hourly sync's part: only once this year's coach form exists. */
function hypeFormAutoSync_() { return hypeFormSync_(); }

/* Q-029 part 3 (his Keep on all 18 choices, Dec 1): Tang Drop Off. Make… builds PiRaiders › Tang Drop Off (Current year › Tang Drop Off with the
 * four-folder layout) with Invoices, Completed videos › Without logo and With logo, and Archive. Every hour (and on Look now): it is shared once
 * with the videographer's Google account (editor) once he presses Share with Kody… (Dec 3; Google's email only when Drive's service is off); each new video in Completed videos is matched to one program
 * (Core.hypeDropPlan, never a guess) and the app files its own copy: without logo → the program's Hype Videos folder under the steady name, Final
 * file in ticked; with logo → <that folder> › With logo, shared view-only with the coaches. Last season's footage folder per program is shared
 * with the videographer as a viewer (Core.hypeFootageGames, Core.hypeFootagePick). Copying and sharing happen outside the lock; only the short
 * write is inside. Names of files and counts reach the page, never an address. */
var HYPE_DROP_MAX_ = 100, HYPE_FOOT_MAX_ = 12;
function hypeDropFolder_(S) {
  var id = Core.mediaFolderLinkId(S[Core.HYPE_DROP_KEY] || ''); if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; }
}
/** A folder by path inside another, only found (never made), or null. */
function hypeDropSub_(f, path) {
  for (var i = 0; f && i < path.length; i++) { var it = f.getFoldersByName(String(path[i])), got = null; while (it.hasNext() && !got) { var c = it.next(); if (!importsTrashed_(c)) got = c; } f = got; }
  return f || null;
}
/** Share a file or folder with one account (role 'writer' or 'reader') unless it already can open it; without Google's email when the Drive
 * service is on. → true when it was shared now. */
function hypeShare_(obj, email, role) {
  email = String(email || '').toLowerCase(); if (!email) return false;
  if (eventFileViewers_(obj)[email]) return false;
  if (feedService_() && Drive.Permissions && typeof Drive.Permissions.create === 'function') {
    try { Drive.Permissions.create({ role: role, type: 'user', emailAddress: email }, obj.getId(), { sendNotificationEmail: false, supportsAllDrives: true }); return true; }
    catch (e) { console.warn('Share through Drive’s service failed; trying DriveApp: ' + Core.noAddresses(e.message)); }
  }
  if (role === 'writer') obj.addEditor(email); else if (typeof obj.addViewer === 'function') obj.addViewer(email); else obj.addViewers([email]);
  return true;
}
function hypeDropMake_() {
  var S = Core.settingsMap(dbRead_(['Settings']));
  if (hypeDropFolder_(S)) return 'Tang Drop Off is already made.';
  var main = driveMainFolder_(S); if (!main) throw new Error('Set the PiRaiders folder first (Settings › General › Places).');
  var parent = Core.dlOn(S) ? mediaPath_(main, Core.dlHome('tang', {}) || []) : main, drop = driveChild_(parent, 'Tang Drop Off');
  Object.keys(Core.HYPE_DROP_PATHS).forEach(function (k) { mediaPath_(drop, Core.HYPE_DROP_PATHS[k]); });
  var lock = dbLock_();
  try { var d = dbRead_(['Settings']); dbSetting_(d, Core.HYPE_DROP_KEY, Core.hypeFolderUrl(drop.getId())); dbBumpRevision_(d); dbWrite_(d, ['Settings']); } finally { lock.releaseLock(); }
  return 'Tang Drop Off made: ' + mediaWhere_(main, (Core.dlOn(S) ? Core.dlHome('tang', {}) : []).concat(['Tang Drop Off'])) + '.';
}
/** One look. o: { picks: { file id: project key } (his picks for waiting files), manual } → { message }. */
function hypeDropRun_(o) {
  o = o || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), drop = hypeDropFolder_(S);
  if (!drop) return { message: S[Core.HYPE_DROP_KEY] ? 'Tang Drop Off can’t be opened (deleted, or in the trash). Make it again in Settings › General › Places › Hype videos.' : '' };
  var now = dbNow_().slice(0, 16), today = now.slice(0, 10), M = Core.buildModel(db, { now: now }), notes = [], shared = '';
  var acct = Core.hypeKodyShareOn(S) ? Core.hypeKodyAccount(S) : '';  // his words (Dec 3): nothing reaches Kody (the folder, the footage) before Share with Kody…
  if (acct && String(S[Core.HYPE_DROP_SHARED] || '') !== acct) {
    try { hypeShare_(drop, acct, 'writer'); shared = acct; notes.push('Tang Drop Off is shared with ' + Core.hypePeople(S).kody.first + '.'); }
    catch (e) { notes.push('Couldn’t share Tang Drop Off: ' + Core.noAddresses(e.message || String(e))); }
  }
  var files = [];
  ['plain', 'logo'].forEach(function (kind) {
    var f = hypeDropSub_(drop, Core.HYPE_DROP_PATHS[kind]); if (!f) return;
    var it = f.getFiles(), n = 0;
    while (it.hasNext() && n < HYPE_DROP_MAX_) {
      var x = it.next(); if (importsTrashed_(x)) continue;
      var at = ''; try { at = Utilities.formatDate(x.getLastUpdated(), 'America/Chicago', "yyyy-MM-dd'T'HH:mm"); } catch (e) { at = ''; }
      files.push({ id: String(x.getId()), name: String(x.getName() || ''), mime: String(x.getMimeType() || ''), at: at, kind: kind }); n++;
    }
  });
  var seenKey = Core.hypeDropKey('seen', year), seenList = [], seen = {};
  try { seenList = JSON.parse(String(S[seenKey] || '') || '[]'); } catch (e) { seenList = []; }
  if (!Array.isArray(seenList)) seenList = [];
  seenList.forEach(function (id) { seen[String(id)] = 1; });
  var plan = Core.hypeDropPlan(M, files, { seen: seen, picks: o.picks || {}, today: today }), done = [], failed = [];
  var byKey = {}; Core.hypeProjects(M, today).forEach(function (p) { byKey[p.key] = p; });
  plan.file.forEach(function (x) {
    try {
      var home = x.home, folder = null;
      if (home.setting) { try { folder = DriveApp.getFolderById(home.setting); } catch (e) { folder = null; } }
      else { var pl = mediaPlace_(S, year, home.path, home.ev || null); folder = pl && pl.folder; }
      if (!folder) { plan.wait.push({ id: x.id, name: x.name, at: x.at, kind: x.kind, why: 'There’s no Hype Videos folder to file it in: set this year’s media folder in Settings › General › Places' }); return; }
      if (x.kind === 'logo') folder = driveChild_(folder, Core.HYPE_POST_FOLDER);
      var copy = DriveApp.getFileById(x.id).makeCopy(x.copyName, folder);
      if (x.kind === 'logo') {  // view-only for the program's coaches (school accounts on file), for the OK-to-post email
        var p = byKey[x.key], emails = p ? Core.hypeCopyAddrs(p.coaches.head.concat(p.coaches.assistants).map(function (c) { return c.email; }).join(' ')) : [];
        emails.forEach(function (e) { try { hypeShare_(copy, e, 'reader'); } catch (err) { console.warn('Hype video: a coach couldn’t be added (' + Core.noAddresses(err.message) + ')'); } });
      }
      done.push({ key: x.key, kind: x.kind, id: String(copy.getId()), src: x.id, at: x.at, name: x.copyName });
    } catch (e) { failed.push(x.name); console.warn('Tang Drop Off: ' + x.name + ' wasn’t filed (' + Core.noAddresses(e.message) + ')'); }
  });
  var foot = [], footN = 0;
  if (acct) Core.hypeProjects(M, today).filter(function (p) { return !(p.footage.at && p.footage.to === acct); }).slice(0, HYPE_FOOT_MAX_).forEach(function (p) {
    var games = Core.hypeFootageGames(db, year, p.school, p.sport).map(function (g) {
      try { var f = DriveApp.getFolderById(g.id); if (importsTrashed_(f)) return null; var par = mediaParent_(f); return { id: g.id, name: String(f.getName()), parent: par ? { id: String(par.getId()), name: String(par.getName()) } : null }; }
      catch (e) { return null; }
    }).filter(Boolean);
    var pick = Core.hypeFootagePick(p.sport, games), ok = [];
    pick.forEach(function (f) { try { hypeShare_(DriveApp.getFolderById(f.id), acct, 'reader'); ok.push(f); } catch (e) { console.warn('Footage: a folder couldn’t be shared (' + Core.noAddresses(e.message) + ')'); } });
    if (pick.length && !ok.length) return;  // tried again next hour
    foot.push({ key: p.key, value: Core.hypeFootageValue(acct, now, ok) }); if (ok.length) footN++;
  });
  var inv = hypeInvoiceLook_(drop, S, M, seen, o.picks || {}, now);  // Q-030 part 4: Tang Drop Off › Invoices
  var allWait = plan.wait.concat(inv.wait), why = [failed.length ? Core.plural(failed.length, 'video') + ' couldn’t be copied' : '', inv.failed.length ? Core.plural(inv.failed.length, 'invoice') + ' couldn’t be copied' : ''].filter(Boolean).join('; ');
  var waitVal = allWait.length ? JSON.stringify(allWait) : '', lastVal = JSON.stringify({ at: now, filed: done.length, waiting: allWait.length, footage: footN, invoices: inv.done.length, why: why });
  // The copies are made, so wait longer for the lock; if it never frees, they go to the trash and the next hour files each video once.
  var lock = dbLockAfterSend_(2, 60000), wrote = false;
  if (!lock) {
    done.concat(inv.done).forEach(function (x) { try { DriveApp.getFileById(x.id).setTrashed(true); } catch (e) { console.warn('Tang Drop Off: a copy that wasn’t recorded stayed (' + Core.noAddresses(e.message) + ')'); } });
    throw new Error('Another save or sync is running, so nothing was filed from Tang Drop Off. The app tries again next hour.');
  }
  try {
    var d = dbReadAll_(), S2 = Core.settingsMap(d), put = function (list) { var map = {}; list.forEach(function (r) { map[r['Project Key']] = r; }); d['Hype Videos'] = (d['Hype Videos'] || []).map(function (r) { return map[r['Project Key']] || r; }); };
    var rows = Core.hypeDropApply(d, year, done, now).rows; put(rows);
    var fr = Core.hypeFootageApply(d, year, foot, now).rows; put(fr);  // read after the copies, so one project gets both
    var ir = Core.hypeInvoiceApply(d, year, inv.done, now).rows; put(ir);
    var s2 = []; try { s2 = JSON.parse(String(S2[seenKey] || '') || '[]'); } catch (e) { s2 = []; } if (!Array.isArray(s2)) s2 = [];
    done.map(function (x) { return x.src; }).concat(plan.older, inv.done.map(function (x) { return x.src; })).forEach(function (id) { if (s2.indexOf(id) < 0) s2.push(id); });
    var changed = rows.length || fr.length || ir.length || String(S2[Core.hypeDropKey('wait', year)] || '') !== waitVal || (shared && String(S2[Core.HYPE_DROP_SHARED] || '') !== shared) || String(S2[seenKey] || '') !== (s2.length ? JSON.stringify(s2) : '');
    if (changed || o.manual) {  // bug-check: a copy that keeps failing is tried again next hour without a write or a revision bump
      dbSetting_(d, seenKey, s2.length ? JSON.stringify(s2) : ''); dbSetting_(d, Core.hypeDropKey('wait', year), waitVal); dbSetting_(d, Core.HYPE_DROP_LAST, lastVal);
      if (shared) dbSetting_(d, Core.HYPE_DROP_SHARED, shared);
      dbBumpRevision_(d); dbWrite_(d, ['Hype Videos', 'Settings']); wrote = true;
    }
  } finally { lock.releaseLock(); }
  var bits = [];
  if (done.length) bits.push('Tang Drop Off: ' + Core.plural(done.length, 'video') + ' filed (' + done.map(function (x) { return (byKey[x.key] || {}).name + (x.kind === 'logo' ? ', with logo' : ''); }).join('; ') + ').');
  if (inv.done.length) bits.push(Core.plural(inv.done.length, 'invoice') + ' filed in Tang Invoices (' + inv.done.map(function (x) { return (byKey[x.key] || {}).name + (x.amount ? ', ' + x.amount : ''); }).join('; ') + ').');
  if (allWait.length) bits.push(Core.hypeWaitWords(allWait) + ' ' + (allWait.length === 1 ? 'waits' : 'wait') + ' for a program.');
  if (failed.length) bits.push(Core.plural(failed.length, 'video') + ' couldn’t be copied; the app tries again next hour.');
  if (inv.failed.length) bits.push(Core.plural(inv.failed.length, 'invoice') + ' couldn’t be copied; the app tries again next hour.');
  if (footN) bits.push('Last season’s footage shared for ' + Core.plural(footN, 'program') + '.');
  if (!bits.length) bits.push('Tang Drop Off: nothing new.');
  return { message: notes.concat(bits).join(' '), wrote: wrote };
}
/** The page's Make Tang Drop Off, Look now, File (his picks for waiting videos and invoices) and Make the shared sheet. p: { action: 'make' |
 * 'look' | 'place' | 'sheet', picks } → the view and a message. */
function apiHypeDrop(p) {
  ownerOnly_(); ensureTabs_(); p = p || {};
  var made = p.action === 'make' ? hypeDropMake_() : p.action === 'share' ? hypeKodyShare_() : '';
  var picks = {}; if (p.action === 'place' && p.picks && typeof p.picks === 'object') Object.keys(p.picks).forEach(function (k) { if (/^[A-Za-z0-9_-]{10,}$/.test(k) && /^[A-Z]{2}\d{4,}$/.test(String(p.picks[k]))) picks[k] = String(p.picks[k]); });
  var S = Core.settingsMap(dbRead_(['Settings'])), r = S[Core.HYPE_DROP_KEY] || p.action === 'make' ? hypeDropRun_({ picks: picks, manual: true }) : { message: '' };
  var after = hypeAfterDrop_({ makeSheet: p.action === 'sheet' }), db = dbReadAll_();
  return Object.assign(viewFor_(db, String(Core.settingsMap(db)['Active School Year'] || '')), { message: [made, r.message, after.message].filter(Boolean).join(' ') });
}
/** His Share with Kody… (Dec 3): turns sharing on (Settings › Hype Drop Share = today) and shares this year's shared sheet with him now; the look
 * that follows (apiHypeDrop) shares Tang Drop Off and last season's footage. → words. */
function hypeKodyShare_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || ''), acct = Core.hypeKodyAccount(S), who = Core.hypePeople(S);
  if (!hypeDropFolder_(S)) throw new Error('Make Tang Drop Off first.');
  if (!acct) throw new Error('Type ' + who.kody.first + '’s Google account (or his email) first.');
  if (!Core.hypeKodyShareOn(S)) {
    var lock = dbLock_();
    try { var d = dbRead_(['Settings']); dbSetting_(d, Core.HYPE_DROP_SHARE, dbNow_().slice(0, 10)); dbBumpRevision_(d); dbWrite_(d, ['Settings']); } finally { lock.releaseLock(); }
  }
  var id = String(S[Core.hypeSheetKey(year)] || ''), out = '';
  if (id) { try { hypeShare_(DriveApp.getFileById(id), acct, 'writer'); out = 'The shared sheet is shared with ' + who.kody.first + '.'; } catch (e) { out = 'Couldn’t share the shared sheet: ' + Core.noAddresses(e.message || String(e)); } }
  return out;
}
/** The hourly sync's part: once Tang Drop Off or this year's shared sheet is set (or last year had a sheet: this year's is made). */
function hypeDropAuto_() {
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || '');
  if (!S[Core.HYPE_DROP_KEY] && !S[Core.hypeSheetKey(year)] && !Core.hypeSheetWanted(S, year)) return null;
  var r = S[Core.HYPE_DROP_KEY] ? hypeDropRun_({}) : { message: '', wrote: false }, a = hypeAfterDrop_({});
  return { message: [r.message, a.message].filter(Boolean).join(' '), wrote: r.wrote };
}

/* Q-030 part 4 (his Keep on all 18 choices, Dec 1): invoices and the shared sheet. Each new file in Tang Drop Off › Invoices is read (a PDF's words
 * through a temporary Google copy in My Drive, trashed at once; kept 6 hours in the script cache so a waiting one isn't read every hour), matched
 * to one program (Core.hypeInvoicePlan, never a guess) and copied into his Tang Invoices folder, shared view-only with the invoice processor. The
 * processor gets one email per invoice by itself (choice 15), him in Cc: marked in a script property the moment it goes, so it never goes twice.
 * Processed moves the copy to Tang Invoices › Processed, Paid to › Paid. The shared sheet is read, merged (Core.hypeSheetMerge) and written back;
 * what the app last wrote there is kept in Settings only after the write worked, so a failed write is never read back as their edit. */
var HYPE_INV_CACHE_ = 'PR_HINV_', HYPE_INV_SENT_ = 'PR_HINV_SENT_';
function hypeInvFolder_(S) {
  var id = Core.mediaFolderLinkId(S[Core.HYPE_INV_FOLDER] || ''); if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return importsTrashed_(f) ? null : f; } catch (e) { return null; }
}
/** An invoice's words: a PDF or picture through a temporary Google Doc (Google reads the text), '' when Drive's service is off or it fails. */
function hypeInvText_(file) {
  var id = String(file.getId()), cache = null, hit = null;
  try { cache = CacheService.getScriptCache(); hit = cache.get(HYPE_INV_CACHE_ + id); } catch (e) { cache = null; }
  if (hit !== null && hit !== undefined) return String(hit);
  if (typeof Drive === 'undefined' || !Drive || !Drive.Files || typeof Drive.Files.copy !== 'function') return '';
  var tmp = '', text = '';
  try {
    var c = Drive.Files.copy({ name: CONVERT_PREFIX_ + String(file.getName() || 'invoice').slice(0, 100), mimeType: Core.GOOGLE_MIME.doc, parents: [String(DriveApp.getRootFolder().getId())] }, id, { fields: 'id', supportsAllDrives: true, ocrLanguage: 'en' });
    tmp = c && c.id ? String(c.id) : '';
    if (tmp) text = String(aiDocText_(tmp) || '').slice(0, 20000);
  } catch (e) { console.warn('Tang Drop Off: an invoice couldn’t be read (' + Core.noAddresses(e.message || String(e)) + ')'); }
  finally { if (tmp) { try { DriveApp.getFileById(tmp).setTrashed(true); } catch (e) { console.warn('A temporary copy wasn’t put in the trash (' + e.message + ')'); } } }
  if (cache && text) { try { cache.put(HYPE_INV_CACHE_ + id, text, 21600); } catch (e) { /* too big to keep: read again next time */ } }
  return text;
}
/** One look at Tang Drop Off › Invoices: → { done: [{ key, id, src, number, amount, at, name }], wait, failed }. Copies happen here, outside the lock. */
function hypeInvoiceLook_(drop, S, M, seen, picks, now) {
  var out = { done: [], wait: [], failed: [] }, f = hypeDropSub_(drop, Core.HYPE_DROP_PATHS.invoices); if (!f) return out;
  var invF = hypeInvFolder_(S), files = [], it = f.getFiles(), n = 0;
  while (it.hasNext() && n < HYPE_DROP_MAX_) {
    var x = it.next(); if (importsTrashed_(x)) continue;
    var fx = { id: String(x.getId()), name: String(x.getName() || ''), mime: String(x.getMimeType() || ''), at: '', text: '' };
    if (seen[fx.id] || !Core.hypeInvKind(fx)) continue;
    try { fx.at = Utilities.formatDate(x.getLastUpdated(), 'America/Chicago', "yyyy-MM-dd'T'HH:mm"); } catch (e) { fx.at = ''; }
    if (Core.hypeInvKind(fx) === 'read' && !picks[fx.id]) fx.text = hypeInvText_(x);
    files.push(fx); n++;
  }
  var plan = Core.hypeInvoicePlan(M, files, { seen: seen, picks: picks, today: now.slice(0, 10), folderOk: !!invF }), krystal = Core.hypePeople(S).krystal.email;
  out.wait = plan.wait;
  plan.file.forEach(function (x) {
    try {
      var copy = DriveApp.getFileById(x.id).makeCopy(x.name, invF);
      if (krystal) { try { hypeShare_(copy, krystal, 'reader'); } catch (e) { console.warn('Invoice: the processor couldn’t be added (' + Core.noAddresses(e.message) + ')'); } }
      out.done.push({ key: x.key, id: String(copy.getId()), src: x.id, number: x.number, amount: x.amount, at: now, name: x.name });
    } catch (e) { out.failed.push(x.name); console.warn('Tang Drop Off: invoice ' + x.name + ' wasn’t filed (' + Core.noAddresses(e.message) + ')'); }
  });
  return out;
}
/** After a look: the invoice emails, the shared sheet, then each invoice copy into the folder its steps say. o: { makeSheet } → { message }. */
function hypeAfterDrop_(o) {
  var bits = [];
  try { var m = hypeInvoiceMail_(); if (m) bits.push(m); } catch (e) { bits.push('The invoice email didn’t go: ' + Core.noAddresses(e.message || String(e))); }
  try { var s = hypeSheetSync_(o || {}); if (s) bits.push(s); } catch (e) { bits.push('The shared sheet wasn’t updated: ' + Core.noAddresses(e.message || String(e))); }
  try { var v = hypeInvMoves_(); if (v) bits.push(v); } catch (e) { bits.push('An invoice copy wasn’t moved: ' + Core.noAddresses(e.message || String(e))); }
  return { message: bits.join(' ') };
}
/** One email per invoice that hasn't gone, to the processor with him in Cc (choice 15). → words, or ''. */
function hypeInvoiceMail_() {
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), now = dbNow_().slice(0, 16), M = Core.buildModel(db, { now: now });
  var who = Core.hypePeople(S), me = ''; try { me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (e) { me = ''; }
  var props = PropertiesService.getScriptProperties(), marks = [], sent = [], todo = [], failed = [];
  Core.hypeProjects(M, now.slice(0, 10)).forEach(function (p) {
    if (!p.invoice || p.invoice.mailed || Core.hypeProjSteps(p.row.Steps).paid !== undefined) return;
    var key = HYPE_INV_SENT_ + p.invoice.id, was = props.getProperty(key);
    if (was) { marks.push({ key: p.key, mailed: was }); return; }  // it went (or another run is sending it); the record wasn't written
    if (!who.krystal.email) return;  // waits on the To-do as a draft
    var m = Core.hypeMail(M, p, 'invoice', { you: me }); if (m && m.to.length) todo.push({ p: p, m: m, key: key });
  });
  if (todo.length) {  // bug-check: claim each send under the lock first, so two runs at once never both send it
    var cl = dbLock_();
    try { todo = todo.filter(function (x) { if (props.getProperty(x.key)) return false; props.setProperty(x.key, now); return true; }); } finally { cl.releaseLock(); }
  }
  todo.forEach(function (x) {
    try {
      if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google’s daily email limit is used up');
      MailApp.sendEmail({ to: x.m.to.join(','), cc: x.m.cc.join(','), subject: x.m.subject, body: x.m.body, name: String(S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60) });
      marks.push({ key: x.p.key, mailed: now }); sent.push(x.p.name);
    } catch (e) { props.deleteProperty(x.key); failed.push(x.p.name); console.warn('Invoice email not sent (' + Core.noAddresses(e.message || String(e)) + ')'); }  // bug-check: one failure never stops the rest
  });
  var fail = failed.length ? 'The invoice email for ' + failed.join('; ') + ' didn’t go; the app tries again next hour.' : '';
  if (!marks.length) return fail;
  var lock = dbLockAfterSend_(3, 60000);
  if (!lock) return [sent.length ? 'Emailed ' + who.krystal.first + ' about ' + Core.plural(sent.length, 'invoice') + ' (the record is written next hour).' : '', fail].filter(Boolean).join(' ');
  try {
    var d = dbReadAll_(), rows = Core.hypeInvoiceMark(d, year, marks, now).rows, map = {};
    rows.forEach(function (r) { map[r['Project Key']] = r; });
    if (rows.length) { d['Hype Videos'] = (d['Hype Videos'] || []).map(function (r) { return map[r['Project Key']] || r; }); dbBumpRevision_(d); dbWrite_(d, ['Hype Videos', 'Settings']); }
  } finally { lock.releaseLock(); }
  return [sent.length ? 'Emailed ' + who.krystal.first + ' about the invoice' + (sent.length === 1 ? '' : 's') + ' (' + sent.join('; ') + ').' : '', fail].filter(Boolean).join(' ');
}
/** Makes this year's shared sheet and shares it with the processor, and the videographer once Share with Kody… is pressed (editors). → its id. */
function hypeSheetMake_(S, year) {
  var book = SpreadsheetApp.create(Core.hypeSheetTitle(year)), id = String(book.getId()), sh = book.getSheets()[0];
  try { sh.setName('Hype videos'); } catch (e) { /* keeps Google's name */ }
  var drop = hypeDropFolder_(S);
  if (drop) { try { DriveApp.getFileById(id).moveTo(drop); } catch (e) { console.warn('The shared sheet stayed in My Drive (' + e.message + ')'); } }
  else { try { drivePlace_(id, year, S); } catch (e) { /* My Drive */ } }
  var who = Core.hypePeople(S), file = DriveApp.getFileById(id);
  // Kody only after Share with Kody… (his Dec 3 ask)
  [Core.hypeKodyShareOn(S) ? Core.hypeKodyAccount(S) : '', who.krystal.email].filter(Boolean).forEach(function (e) { try { hypeShare_(file, e, 'writer'); } catch (err) { console.warn('Shared sheet: a share failed (' + Core.noAddresses(err.message) + ')'); } });
  var lock = dbLock_();
  try { var d = dbRead_(['Settings']); if (Core.settingsMap(d)[Core.hypeSheetKey(year)]) { try { file.setTrashed(true); } catch (e) { /* it stays */ } return String(Core.settingsMap(d)[Core.hypeSheetKey(year)]); }
    dbSetting_(d, Core.hypeSheetKey(year), id); dbBumpRevision_(d); dbWrite_(d, ['Settings']); } finally { lock.releaseLock(); }
  return id;
}
/** A cell as the sheet gives it, as core compares it (a date → YYYY-MM-DD). */
function hypeSheetCell_(v) { return Object.prototype.toString.call(v) === '[object Date]' ? Utilities.formatDate(v, 'America/Chicago', 'yyyy-MM-dd') : v; }
/** Reads the shared sheet, merges it with the app, writes it back. o: { makeSheet } → words, or ''. */
function hypeSheetSync_(o) {
  o = o || {};
  var S = Core.settingsMap(dbRead_(['Settings'])), year = String(S['Active School Year'] || ''), id = String(S[Core.hypeSheetKey(year)] || ''), made = '';
  if (!id && (o.makeSheet || Core.hypeSheetWanted(S, year))) { id = hypeSheetMake_(S, year); made = 'Shared sheet made: ' + Core.hypeSheetTitle(year) + '.'; }
  if (!id) return '';
  var book; try { book = SpreadsheetApp.openById(id); } catch (e) { return 'The shared sheet can’t be opened (deleted?). Clear ' + Core.hypeSheetKey(year) + ' in Settings and make it again.'; }
  var sh = book.getSheets()[0], read = sh.getDataRange().getValues().map(function (r) { return r.map(hypeSheetCell_); });
  var now = dbNow_().slice(0, 16), res, lock = dbLock_();
  try {
    var d = dbReadAll_(), M = Core.buildModel(d, { now: now });
    res = Core.hypeSheetMerge(M, read.length > 1 || String((read[0] || [])[0] || '') ? read : null, Core.hypeSheetBase(Core.settingsMap(d), year), now);
    if (res.rows.length) {
      var map = {}; res.rows.forEach(function (r) { map[r['Project Key']] = r; });
      d['Hype Videos'] = (d['Hype Videos'] || []).map(function (r) { return map[r['Project Key']] || r; }); dbBumpRevision_(d); dbWrite_(d, ['Hype Videos', 'Settings']);
    }
  } finally { lock.releaseLock(); }
  // Written outside the lock (another spreadsheet); the open cells as merged, so an edit made meanwhile is only read again next hour.
  var first = res.edits || [];
  if (res.rows.length) { var d2 = dbReadAll_(); res = Core.hypeSheetMerge(Core.buildModel(d2, { now: now }), null, {}, now); }  // the edits are in the app now: write what it holds
  var grid = res.grid, w = Core.HYPE_SHEET_COLS.length, same = read.length === grid.length && grid.every(function (r, i) { return r.every(function (v, j) { return String(v) === String((read[i] || [])[j] === undefined ? '' : read[i][j]); }); });
  if (!same) {
    // bug-check: an edit typed there since the read would be written over: look again just before writing; if it changed, write next hour
    var again = sh.getDataRange().getValues().map(function (r) { return r.map(hypeSheetCell_); });
    if (JSON.stringify(again) !== JSON.stringify(read)) return [made, first.length ? 'Shared sheet: ' + Core.hypeSheetWords(first) + '.' : '', 'The shared sheet changed while the app read it; it is written next hour.'].filter(Boolean).join(' ');
    if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());
    // bug-check: text stays text (a PO 00123 or a song "1999" would come back as a number and read as their edit); dates and ticks keep theirs
    Core.HYPE_SHEET_COLS.forEach(function (h, j) { if (!/^(First home game|Shoot date|Processed|Paid)$/.test(h)) { try { sh.getRange(1, j + 1, Math.max(grid.length, 2), 1).setNumberFormat('@'); } catch (e) { /* looks only */ } } });
    if (sh.getMaxRows() < grid.length + 1) sh.insertRowsAfter(sh.getMaxRows(), grid.length + 1 - sh.getMaxRows());
    sh.getRange(1, 1, grid.length, w).setValues(grid.map(function (r) { return r.map(function (v) { return typeof v === 'boolean' ? v : Core.sheetCell(v); }); }));
    if (read.length > grid.length) sh.getRange(grid.length + 1, 1, read.length - grid.length, Math.max(w, (read[0] || []).length)).clearContent();
    try { sh.setFrozenRows(1); sh.getRange(1, 1, 1, w).setFontWeight('bold'); if (grid.length > 1) sh.getRange(2, w - 1, grid.length - 1, 2).insertCheckboxes(); } catch (e) { /* looks only */ }
  }
  var lock2 = dbLock_();  // what the sheet now holds in its open cells, only after the write worked
  try {
    var d3 = dbRead_(['Settings']), val = JSON.stringify(res.base);
    if (String(Core.settingsMap(d3)[Core.hypeSheetBaseKey(year)] || '') !== val) { dbSetting_(d3, Core.hypeSheetBaseKey(year), val); dbWrite_(d3, ['Settings']); }
  } finally { lock2.releaseLock(); }
  return [made, first.length ? 'Shared sheet: ' + Core.hypeSheetWords(first) + '.' : ''].filter(Boolean).join(' ');
}
/** Each invoice copy into the folder its steps say (Processed, Paid, or back to the top). → words, or ''. */
function hypeInvMoves_() {
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), now = dbNow_().slice(0, 16), invF = hypeInvFolder_(S);
  if (!invF) return '';
  var moved = [], marks = [];
  Core.hypeProjects(Core.buildModel(db, { now: now }), now.slice(0, 10)).forEach(function (p) {
    if (!p.invoice) return; var want = Core.hypeInvStage(p.steps); if (want === p.invoice.stage) return;
    try { DriveApp.getFileById(p.invoice.id).moveTo(want ? driveChild_(invF, Core.HYPE_INV_STAGES[want]) : invF); marks.push({ key: p.key, stage: want }); moved.push(p.name + (want ? ' to ' + Core.HYPE_INV_STAGES[want] : ' back')); }
    catch (e) { console.warn('Invoice copy not moved (' + Core.noAddresses(e.message) + ')'); }
  });
  if (!marks.length) return '';
  var lock = dbLock_();
  try {
    var d = dbReadAll_(), rows = Core.hypeInvoiceMark(d, year, marks, now).rows, map = {}; rows.forEach(function (r) { map[r['Project Key']] = r; });
    if (rows.length) { d['Hype Videos'] = (d['Hype Videos'] || []).map(function (r) { return map[r['Project Key']] || r; }); dbBumpRevision_(d); dbWrite_(d, ['Hype Videos', 'Settings']); }
  } finally { lock.releaseLock(); }
  return 'Invoice copies moved: ' + moved.join('; ') + '.';
}
