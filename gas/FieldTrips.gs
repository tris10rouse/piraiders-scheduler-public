/**
 * PiRaiders Field Trips 2.0.0 — district field trip requests from the schedule.
 * The page shows every request (one per shift and school) with what is missing. Downloading
 * builds the CSV here on the server, because student district IDs never travel to the page
 * except inside the file you asked for. FieldTrips.ahk reads that CSV, makes the roster
 * workbooks and fills the district form; you review, sign and submit in Chrome.
 */
function apiFieldTrips(p) {
  p = p || {};
  var kind = p.kind === 'roster' ? 'roster' : 'batch', mark = kind === 'batch' && p.mark !== false;
  var lock = mark ? dbLock_() : null;
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
    var M = Core.buildModel(db, { year: year }), now = dbNow_();
    var res = Core.fieldTripExport(db, M, p.keys || [], { now: now, mark: mark, kind: kind });
    var view = null;
    if (res.changes.length) {
      var ap = Core.applyChanges(db, res.changes, { now: now, user: Session.getActiveUser().getEmail() || 'you', year: year, ignore: CLIENT_HIDDEN });
      if (ap.conflicts.length) throw new Error(ap.conflicts[0].message);
      dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
      dbWrite_(db, ['Field Trips', 'Settings']);
      try { dbAppendLog_(ap.log); } catch (e) { console.error('Change Log write failed: ' + e.message); }
      view = viewFor_(db, year);
    }
    return Object.assign(view || {}, { csv: res.csv, filename: res.filename, count: res.count,
      message: kind === 'roster' ? 'Roster for ' + res.students + ' student' + (res.students === 1 ? '' : 's') + '.' :
        res.count + ' request' + (res.count === 1 ? '' : 's') + ' (' + res.students + ' student' + (res.students === 1 ? '' : 's') + ') ready for FieldTrips.ahk.' });
  } finally { if (lock) lock.releaseLock(); }
}

/* ---- R-138 part 1 (his Nov 12 approval, decision 3034): field trip attendance to each high school's attendance office. */
/** The office's email for one event and school, built here from the Sheet: the file holds real IDs, so it never reaches the page
 * (the window shows them as ••12 from the model). Refuses while a student is unmarked or an address isn't the school's office's. */
function officeBuild_(p) {
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
  var M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;
  if (!ev) throw new Error('That event isn’t in ' + year + '.');
  var o = Core.officeTrips(M, ev.key).filter(function (x) { return x.school === p.school; })[0];
  if (!o) throw new Error('No filed field trip form for ' + p.school + ' on ' + ev.name + '.');
  if (!o.over) throw new Error('The shift isn’t over yet. Send the attendance once it is.');
  if (o.unmarked) throw new Error('Mark attendance first: ' + o.unmarked + ' of ' + o.total + ' not marked (the event’s Crew tab).');
  var ids = {}; (db.Students || []).forEach(function (s) { ids[String(s['Student Key'])] = String(s['District Student ID'] || ''); });
  var noId = o.rows.filter(function (x) { return !ids[x.key]; })[0];
  if (noId) throw new Error(noId.name + ' has no district student ID in the Students tab.');
  return { db: db, M: M, ev: ev, o: o, year: year, csv: Core.officeCsv(M, o, ids), mail: Core.officeMail(M, ev, o) };
}
/** Download the file (the other way: he attaches it himself). */
function apiOfficeFile(p) {
  ownerOnly_();
  var b = officeBuild_(p);
  return { csv: b.csv, filename: b.mail.filename, count: b.o.rows.length };
}
/** Send to the office: To the school's attendance office addresses, him in Cc, the file attached. Never twice without again.
 * Logged in Messages without the file or an ID. Returns counts and the refreshed page data only. */
function apiOfficeSend(p) {
  ownerOnly_();
  p = p || {};
  var b = officeBuild_(p), to = Core.officeAddresses(b.M, b.o.school);
  if (!to.length) throw new Error('Add ' + b.o.campus + '’s attendance office address in Settings › Crews › Field trip forms › Attendance offices.');
  if (to.some(function (a) { return !Core.officeAddressOk(a, b.o.school, b.M); })) throw new Error('Only the school’s attendance office addresses can get this email.');
  if (b.o.sent && !p.again) throw new Error('Already sent ' + Core.fmtStamp(b.o.sent.at) + ' to ' + b.o.sent.to + '. Use Send again… to send it again.');
  var me = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
  if (!me) throw new Error('Could not find your email address to send from. Open the scheduler signed in as yourself and try again.');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google’s daily email limit is used up. Try again tomorrow.');
  // Bug-check: two presses at once (two tabs) must not both send. Under the lock: a send of this event and school in the last
  // 10 minutes that isn't in Messages yet counts as sent; then mark this one.
  var mark = 'PR_OFFICE_SENDING ' + b.ev.key + '|' + b.o.school, props = PropertiesService.getScriptProperties(), lk = dbLock_();
  try {
    var busy = props.getProperty(mark), sentNow = Core.officeSent(dbRead_(['Messages']), b.ev.key, b.o.school);
    if (busy && Core.dtMin(dbNow_().slice(0, 16)) - Core.dtMin(String(busy).slice(0, 16)) < 10) throw new Error('This is being sent right now. Wait a minute, then look again.');
    if (sentNow && !p.again && !b.o.sent) throw new Error('Already sent ' + Core.fmtStamp(sentNow.at) + ' to ' + sentNow.to + '. Use Send again… to send it again.');
    props.setProperty(mark, dbNow_());
  } finally { lk.releaseLock(); }
  try {
    MailApp.sendEmail({ to: to.join(','), cc: me, subject: subjectLine_(b.mail.subject), body: b.mail.body, name: programName_(),
      attachments: [Utilities.newBlob(b.csv, 'text/csv', b.mail.filename)] });
  } catch (e) { props.deleteProperty(mark); throw new Error(Core.noAddresses(e.message || String(e))); }
  var at = dbNow_(), msg = 'Emailed ' + b.o.campus + '’s attendance office (' + b.o.rows.length + ' student' + (b.o.rows.length === 1 ? '' : 's') + ') with you in Cc.', view = null;
  var lock = dbLockAfterSend_(3, 60000);  // the mail has gone: wait longer for the record, so Send isn't offered again as if it hadn't
  if (!lock) return { sent: to.length, message: msg + ' The Sheet stayed busy, so it isn’t in Messages yet.' };
  try {
    var d = dbReadAll_(), key = Core.nextKey('Messages', d.Messages || []);
    (d.Messages = d.Messages || []).push({ 'Message Key': key, 'School Year': b.year, Month: at.slice(0, 7), Purpose: Core.OFFICE_PURPOSE, Subject: b.mail.subject, Intro: '', Closing: '',
      Action: 'Emailed', Recipients: to.join(', '), 'Sent At': at, Notes: b.ev.key + '|' + b.o.school + ' · ' + b.o.rows.length + ' students', 'Updated At': at });
    dbSetting_(d, 'Data Revision', (Number(Core.settingsMap(d)['Data Revision']) || 1) + 1);
    dbWrite_(d, ['Messages', 'Settings']);
    props.deleteProperty(mark);  // in Messages now: the usual "Already sent" takes over
    try { dbAppendLog_([{ 'Change ID': 'CH' + at.replace(/\D/g, '').slice(2, 14) + '903', 'Batch ID': 'OFFICE', Timestamp: at, User: me, 'School Year': b.year, Action: 'Add', Table: 'Messages', 'Record Key': key,
      Summary: 'Field trip attendance for ' + b.ev.name + ' emailed to ' + b.o.campus + '’s attendance office (' + b.o.rows.length + ' students)', Before: '', After: '' }]); } catch (e1) { console.error('Change Log write failed: ' + e1.message); }
    view = viewFor_(d, b.year);
  } finally { lock.releaseLock(); }
  return Object.assign(view || {}, { sent: to.length, message: msg });
}
/** Read East's attendance office page again: two Attendance Clerks → their addresses and today's date in the settings. */
/** East's attendance office page → the two clerks' addresses, or [] (slow: call it outside the lock). */
function officeReadEast_() {
  var html = '', S = Core.settingsMap(dbRead_(['Settings']));
  try {
    var r = UrlFetchApp.fetch(Core.officeEastPage(S), { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() === 200) html = r.getContentText();
  } catch (e) { html = ''; }
  return Core.officeNamesFromPage(html, S);
}
function apiAttendanceOfficeRead(p) {
  ownerOnly_();
  var found = officeReadEast_();
  if (found.length !== 2) throw new Error('Couldn’t find two Attendance Clerks on East’s page: type their addresses.');
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = (p && p.year) || S['Active School Year'];
    dbSetting_(db, Core.OFFICE_KEY + 'East', found.join(', '));
    dbSetting_(db, Core.OFFICE_READ_KEY + 'East', dbNow_().slice(0, 10));
    dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
    dbWrite_(db, ['Settings']);
    return Object.assign(viewFor_(db, year), { found: found.length, message: 'Read East’s page: 2 Attendance Clerks.' });
  } finally { lock.releaseLock(); }
}
