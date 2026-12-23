/**
 * PiRaiders Scheduler 2.58.0 — scheduled emails (2.58.0, R-82: the AV teachers' weekly pickup email and their overdue kit email): the weekly email to you (R-18, 2.10.0), the automatic availability
 * reminder to students (2.10.1), and the starter's "scheduled run" they share.
 *
 * One email to you each week: this week's shifts and every Home notice that needs you (Core.weeklyEmail builds it,
 * the same email the page's Preview shows). It goes only to you: the Google account the app runs as, your Outlook
 * address from Hiring › Setup › Outlook and automation, or both. Never to a student, never with contact details.
 *
 * Timing: a weekly Google schedule (time-driven trigger) calls timedRun_, the starter's general entry for timed jobs
 * (starter 2). Saving Setup › Scheduled emails re-makes it (weeklySchedule_). Google runs it within the chosen hour.
 * A later timed job adds itself to TIMED_JOBS and its own trigger, with no new starter.
 */

/* Script properties: PR_TIMED_JOBS = {trigger id: job name}; PR_WEEKLY_LAST = the last send, test or failure (the status line);
 * PR_WEEKLY_SENT = when the schedule last sent (only scheduled sends; the once-a-day guard); PR_WEEKLY_SCHED = 'Monday|6'. */
var TIMED_JOBS = { weekly: function (e) { return weeklyRun_(e); }, reminder: function (e) { return reminderRun_(e); }, pickup: function (e) { return pickupRun_(e); }, indremind: function (e) { return indRemindRun_(e); }, feed: function () { return feedTimed_(); }, shiftcal: function () { return shiftCalRun_(); }, sponsorsheet: function (e) { return sponsorSheetTimed_(e); } };  // 2.58.0 (R-82): the AV teachers' email; R-176 part 1b: the Broadcast Engine's decks (gas/Feed.gs)
/* 2.10.1: each job keeps its own weekly trigger. PR_<JOB>_SCHED = 'Monday|6' for the one now in Google. */
var JOB_SCHED_PROP = { weekly: 'PR_WEEKLY_SCHED', reminder: 'PR_REMINDER_SCHED', pickup: 'PR_PICKUP_SCHED', indremind: 'PR_INDREMIND_SCHED', shiftcal: 'PR_SHIFTCAL_SCHED' };  // Q-103: the filmer reminders run every day (want.daily)

/** The starter's scheduled run: works out which job this trigger belongs to and runs it. */
function timedRun_(e) {
  var uid = e && e.triggerUid ? String(e.triggerUid) : '', jobs = weeklyProp_('PR_TIMED_JOBS') || {};
  var name = jobs[uid] || 'weekly';  // the weekly email is the only job so far
  var job = TIMED_JOBS[name];
  if (!job) { console.warn('Scheduled run: no job ' + name + '.'); return; }
  return job(e);
}

function weeklyProp_(k) { var v = PropertiesService.getScriptProperties().getProperty(k); if (!v) return null; try { return JSON.parse(v); } catch (err) { return null; } }
function weeklySetProp_(k, v) { var p = PropertiesService.getScriptProperties(); if (v === null) p.deleteProperty(k); else p.setProperty(k, JSON.stringify(v)); }

/** One job's triggers in Google now, by the job map. A timedRun_ trigger no job claims counts as the weekly email's. */
function jobTriggers_(job) {
  var jobs = weeklyProp_('PR_TIMED_JOBS') || {};
  return ScriptApp.getProjectTriggers().filter(function (t) {
    if (t.getHandlerFunction() !== 'timedRun_') return false;
    var id = typeof t.getUniqueId === 'function' ? String(t.getUniqueId()) : '';
    return jobs[id] === job || (job === 'weekly' && !jobs[id]);
  });
}
function weeklyTriggers_() { return jobTriggers_('weekly'); }

/** Make one job's trigger match: want = {dayName, hour}, {daily: true, hour} (Q-103), {hourly: true} or null (off). Returns {on, changed}. */
function jobSchedule_(job, want) {
  var key = want ? want.hourly ? 'hourly' : (want.daily ? 'daily' : want.dayName) + '|' + want.hour : '', have = jobTriggers_(job), prop = JOB_SCHED_PROP[job];
  if (key && have.length === 1 && weeklyProp_(prop) === key) return { on: true, changed: false };
  if (!key && !have.length) { weeklySetProp_(prop, null); return { on: false, changed: false }; }
  var jobs = weeklyProp_('PR_TIMED_JOBS') || {}, live = {};
  ScriptApp.getProjectTriggers().forEach(function (t) { if (typeof t.getUniqueId === 'function') live[String(t.getUniqueId())] = 1; });
  Object.keys(jobs).forEach(function (id) { if (!live[id]) delete jobs[id]; });  // triggers deleted by hand in Apps Script
  have.forEach(function (t) { var id = typeof t.getUniqueId === 'function' ? String(t.getUniqueId()) : ''; delete jobs[id]; ScriptApp.deleteTrigger(t); });
  if (!key) { weeklySetProp_('PR_TIMED_JOBS', jobs); weeklySetProp_(prop, null); return { on: false, changed: true }; }
  var tb = ScriptApp.newTrigger('timedRun_').timeBased(), t = want.hourly ? tb.everyHours(1).create() : (want.daily ? tb.everyDays(1) : tb.onWeekDay(ScriptApp.WeekDay[want.dayName.toUpperCase()])).atHour(want.hour).create();
  if (t && typeof t.getUniqueId === 'function') jobs[String(t.getUniqueId())] = job;
  weeklySetProp_('PR_TIMED_JOBS', jobs); weeklySetProp_(prop, key);
  return { on: true, changed: true };
}

/** Make Google's weekly schedule match Setup › Scheduled emails › Weekly email: on at the day and hour, or off. Returns {on, message}. */
function weeklySchedule_(S) {
  var o = Core.weeklyOptions(S), r = jobSchedule_('weekly', o.on ? o : null);
  return { on: r.on, message: !r.changed ? '' : r.on ? 'The weekly email goes out ' + o.dayName + 's, ' + Core.hourRange(o.hour) + '.' : 'The weekly email is off.' };
}
/** The same for the availability reminder (2.10.1): a trigger on its day and hour every week; reminderDue picks the sending weeks. */
function reminderSchedule_(S) {
  var o = Core.reminderOptions(S), r = jobSchedule_('reminder', o.on ? o : null);
  return { on: r.on, message: !r.changed ? '' : r.on ? 'The availability reminder goes to students ' + o.everyLabel.toLowerCase() + ', ' + o.dayName + 's ' + Core.hourRange(o.hour) + '.' : 'The availability reminder is off.' };
}

/** Where it goes (decision 235): only your own addresses, never one the page sends. */
/** 2.27.1 (bug-check): applicants are minors too, so their addresses count as students' for the check below. */
function weeklyApplicantsAsStudents_(db) {
  return (db.Applicants || []).map(function (a) { return { 'Student Email': a['School Email'], 'Personal Email': a['Personal Email'] }; });
}
function weeklyAddresses_(S, o, students) {
  var google = String(Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail() || '').toLowerCase().trim();
  var outlook = String(S['Hiring Calendar Invites To'] || '').toLowerCase().trim(), out = [], note = '';
  if (!Core.EMAIL_OK.test(outlook)) outlook = '';
  // Never a student's address, even if one was typed there by mistake.
  if (outlook && (students || []).some(function (r) { return [r['Student Email'], r['Personal Email']].some(function (e) { return String(e || '').toLowerCase().trim() === outlook; }); })) {
    outlook = ''; note = 'Your Outlook address in Settings › Hiring › Outlook and automation is a student\'s email, so it went to your Google account only. Fix it there.';
  }
  if (o.to !== 'outlook' && google) out.push(google);
  if (o.to !== 'google') {
    if (outlook) { if (out.indexOf(outlook) < 0) out.push(outlook); }
    else { note = note || 'Your Outlook address is blank in Settings › Hiring › Outlook and automation, so it went to your Google account.'; if (!out.length && google) out.push(google); }
  }
  return { to: out, note: note };
}

/** The email for now, from the Sheet: the active school year, with its skills notices and hiring. */
function weeklyBuild_(db, test) {
  var S = Core.settingsMap(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var SK = Core.skills(M, historyFor_(db, year)), HM = Core.hiringModel(db, { year: year, now: M.now });
  var url = Core.emailAppLink(S).url;  // R-145 (D-a): never Google's getUrl() guess
  return { S: S, mail: Core.weeklyEmail(M, { SK: SK, HM: HM, db: db, appUrl: url, test: !!test, reminderLastSent: weeklyProp_('PR_REMINDER_SENT'), aiMonth: typeof aiMonthTotals_ === 'function' ? aiMonthTotals_() : null }) };
}

/** Send it. kind 'weekly' (the schedule) or 'test' (Send me a test). Records the result for the status line. */
function weeklySend_(kind) {
  var db = dbReadAll_(), b = weeklyBuild_(db, kind === 'test'), o = Core.weeklyOptions(b.S), at = dbNow_();
  if (b.mail.skip) { if (kind === 'weekly') weeklySetProp_('PR_WEEKLY_SENT', at); weeklySetProp_('PR_WEEKLY_LAST', { at: at, kind: kind, ok: true, skipped: true, message: 'Quiet week: nothing needed you and there were no shifts, so no email (Settings › General › Weekly email › Quiet weeks).' }); return { sent: 0, skipped: true, message: 'Quiet week: no email sent.' }; }
  var addr = weeklyAddresses_(b.S, o, (db.Students || []).concat(weeklyApplicantsAsStudents_(db)));
  if (!addr.to.length) throw new Error('Could not find your email address. Open the scheduler signed in as yourself, or set your Outlook address in Settings › Hiring.');
  if (MailApp.getRemainingDailyQuota() < addr.to.length) throw new Error('Google\'s daily email limit is used up. Try again tomorrow.');
  var line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
  MailApp.sendEmail({ to: addr.to.join(','), subject: line(b.mail.subject).slice(0, 200), body: b.mail.text.slice(0, 50000), htmlBody: b.mail.html, name: line(b.S['Program Name'] || 'PiRaiders').slice(0, 60) });
  if (kind === 'weekly') weeklySetProp_('PR_WEEKLY_SENT', at);
  var msg = (kind === 'test' ? 'Test sent to ' : 'Sent to ') + addr.to.join(' and ') + '.' + (addr.note ? ' ' + addr.note : '');
  weeklySetProp_('PR_WEEKLY_LAST', { at: at, kind: kind, ok: true, subject: b.mail.subject, message: msg });
  return { sent: addr.to.length, message: msg };
}

/** The schedule's run. A failure is recorded for the status line, then thrown so Google emails its usual notice (decision 241: not re-sent). */
function weeklyRun_() {
  var S = null, out;
  try {
    ensureTabs_();
    S = Core.settingsMap(dbRead_(['Settings']));
    var o = Core.weeklyOptions(S), sent = weeklyProp_('PR_WEEKLY_SENT');
    if (!o.on) out = undefined;  // turned off in the Sheet by hand: the schedule goes too (below)
    // Twice in one day (a schedule made twice, or Google retrying): the first one counts. Tests don't count.
    else if (sent && String(sent).slice(0, 10) === dbNow_().slice(0, 10)) out = undefined;
    else { payrollWeekly_(); out = weeklySend_('weekly'); }  // R-153 (3029): look at the Payroll page first, so a new pay schedule is in this email's to-do list
  } catch (err) { weeklySetProp_('PR_WEEKLY_LAST', { at: dbNow_(), kind: 'weekly', ok: false, message: 'The weekly email failed: ' + (err.message || err) }); throw err; }
  // A day or hour typed in the Sheet (or copied from another workbook) takes effect from here on.
  if (S) {
    // Read Settings again (a save may have changed them while this ran) and skip if a save holds the lock: it makes the schedule itself.
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) { try { var S2 = Core.settingsMap(dbRead_(['Settings'])); weeklySchedule_(S2); reminderSchedule_(S2); pickupSchedule_(S2); } catch (e2) { console.warn('Scheduled emails: ' + e2.message); } finally { lock.releaseLock(); } }
  }
  return out;
}

/** Setup › Scheduled emails: the schedule in Google, the next send, the last one, and where it goes. Mends a missing schedule. */
function apiWeeklyEmailState() {
  var db = dbRead_(['Settings', 'Students']), S = Core.settingsMap(db), o = Core.weeklyOptions(S), fixed = '';
  var have = weeklyTriggers_().length;
  if ((o.on ? 1 : 0) !== have || (o.on && weeklyProp_('PR_WEEKLY_SCHED') !== o.dayName + '|' + o.hour)) {
    // Mend it, unless a save is changing it right now (the save holds the lock and makes the schedule itself).
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) {
      try { fixed = weeklySchedule_(S).message; } catch (e) { fixed = 'Could not set the schedule: ' + e.message; } finally { lock.releaseLock(); }
      have = weeklyTriggers_().length;
    }
  }
  var addr = weeklyAddresses_(S, o, (db.Students || []).concat(weeklyApplicantsAsStudents_(db)));
  return { on: o.on && have > 0, next: o.on && have ? Core.weeklyNext(dbNow_(), o.day, o.hour, weeklyProp_('PR_WEEKLY_SENT')) : '', last: weeklyProp_('PR_WEEKLY_LAST'), to: addr.to, note: addr.note, fixed: fixed };
}
/** Send me a test: now, to your chosen address, subject starting [Test]. */
function apiWeeklyEmail(p) {
  if (!p || p.kind !== 'test') throw new Error('Unknown weekly email request.');
  var r = weeklySend_('test');
  return Object.assign(apiWeeklyEmailState(), { message: r.message });
}

/* ================================================================ the availability reminder to students (2.10.1) */
/* PR_REMINDER_LAST = the last send, test, skip or failure (the status line); PR_REMINDER_SENT = the last scheduled run
 * that sent or skipped (the once-a-day guard). */
function reminderMe_() {
  var me = String(Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail() || '').toLowerCase().trim();
  if (!me) throw new Error('Could not find your email address. Open the scheduler signed in as yourself and try again.');
  return me;
}
/** The plan for now (active school year) and the addresses: only students' own addresses on file, worked out here. */
function reminderBuild_(db) {
  var S = Core.settingsMap(db), o = Core.reminderOptions(S), year = S['Active School Year'];
  var M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) }), plan = Core.reminderPlan(M, o), byKey = {}, emails = [];
  (db.Students || []).forEach(function (r) { byKey[r['Student Key']] = r; });
  plan.students.forEach(function (k) {
    var r = byKey[k]; if (!r || String(r.Status || 'Active') !== 'Active') return;
    studentAddresses_(r, { school: true, personal: o.personal }).forEach(function (e) { if (emails.indexOf(e) < 0) emails.push(e); });
  });
  return { S: S, o: o, M: M, plan: plan, emails: emails };
}
/** kind 'auto' (the schedule) or 'test' (Send me a test: to you only, nobody on Bcc). */
function reminderSend_(kind) {
  var db = dbReadAll_(), b = reminderBuild_(db), at = dbNow_(), me = reminderMe_(), name = String(b.S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60);
  if (kind === 'test') {
    var head = 'Test: this goes to ' + b.plan.students.length + ' student' + (b.plan.students.length === 1 ? '' : 's') + ' on Bcc (' + b.emails.length + ' address' + (b.emails.length === 1 ? '' : 'es') + '), with you in To.' +
      (b.plan.skip ? ' Right now a scheduled run would not send: ' + b.plan.skip : '') + '\n\n----------\n\n';
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google\'s daily email limit is used up. Try again tomorrow.');
    MailApp.sendEmail({ to: me, subject: '[Test] ' + b.plan.subject, body: head + b.plan.text, name: name });
    var tm = 'Test sent to ' + me + '.';
    weeklySetProp_('PR_REMINDER_LAST', { at: at, kind: 'test', ok: true, message: tm });
    return { sent: 0, message: tm };
  }
  if (b.plan.skip || !b.emails.length) {
    var why = b.plan.skip || 'None of them has a school email on file.';
    weeklySetProp_('PR_REMINDER_SENT', at);
    weeklySetProp_('PR_REMINDER_LAST', { at: at, kind: 'auto', ok: true, skipped: true, message: 'Not sent: ' + why });
    return { sent: 0, skipped: true, message: 'Not sent: ' + why };
  }
  var batches = Math.ceil(b.emails.length / 45);
  if (MailApp.getRemainingDailyQuota() < b.emails.length + batches) throw new Error('Google\'s daily email limit is nearly used up, so the availability reminder did not go. It tries again next time.');
  var sent = 0;
  for (var i = 0; i < b.emails.length; i += 45) {
    var batch = b.emails.slice(i, i + 45);
    try { MailApp.sendEmail({ to: me, bcc: batch.join(','), subject: b.plan.subject, body: b.plan.text, name: name }); }
    catch (e) { throw new Error((sent ? 'Sent to ' + sent + ' of ' + b.emails.length + ' addresses, then: ' : '') + Core.noAddresses(e.message || String(e))); }
    if (!sent) weeklySetProp_('PR_REMINDER_SENT', at);  // from the first batch on, a re-run today won't mail anyone twice
    sent += batch.length;
  }
  weeklySetProp_('PR_REMINDER_SENT', at);
  var msg = 'Sent to ' + b.plan.students.length + ' student' + (b.plan.students.length === 1 ? '' : 's') + ' on Bcc (' + sent + ' address' + (sent === 1 ? '' : 'es') + ').';
  weeklySetProp_('PR_REMINDER_LAST', { at: at, kind: 'auto', ok: true, message: msg });
  reminderLog_(b, at);
  return { sent: sent, message: msg };
}
/** Into Messages like a reminder you send yourself (Availability shows "Last reminder emailed"), and one Change Log line. */
function reminderLog_(b, at) {
  var lock;
  try {
    lock = dbLockAfterSend_(3, 60000);  // 2.27.1 (bug-check): the mail has gone; wait longer for the record (never a second send: PR_REMINDER_SENT)
    if (!lock) { PropertiesService.getScriptProperties().setProperty('PR_REMINDER_UNLOGGED', at); throw new Error('the Sheet stayed busy'); }
    var d = dbReadAll_(), year = b.S['Active School Year'], key = Core.nextKey('Messages', d.Messages || []);
    (d.Messages = d.Messages || []).push({ 'Message Key': key, 'School Year': year, Month: at.slice(0, 7), Purpose: 'Reminder', Subject: b.plan.subject, Intro: b.plan.text.slice(0, 4000), Closing: '',
      Action: 'Emailed', Recipients: b.plan.students.length + ' students (automatic)', 'Sent At': at, Notes: 'Automatic availability reminder (Settings › Crews › Availability reminder)', 'Updated At': at });
    dbSetting_(d, 'Data Revision', (Number(Core.settingsMap(d)['Data Revision']) || 1) + 1);
    dbWrite_(d, ['Messages', 'Settings']);
    try { dbAppendLog_([{ 'Change ID': 'CH' + at.replace(/\D/g, '').slice(2, 14) + '902', 'Batch ID': 'REMINDER', Timestamp: at, User: 'scheduled', 'School Year': year, Action: 'Add', Table: 'Messages', 'Record Key': key,
      Summary: 'Automatic availability reminder emailed to ' + b.plan.students.length + ' students', Before: '', After: '' }]); } catch (e1) { console.error('Change Log write failed: ' + e1.message); }
  } catch (e) { console.error('The reminder went, but it could not be written to Messages: ' + e.message); }
  finally { if (lock) lock.releaseLock(); }
}
/** The schedule's weekly run: sends only in a sending week (every N weeks, or the 1st/3rd such day of the month). */
function reminderRun_() {
  var S = null, out;
  try {
    ensureTabs_();
    S = Core.settingsMap(dbRead_(['Settings']));
    var o = Core.reminderOptions(S), sent = weeklyProp_('PR_REMINDER_SENT'), today = dbNow_().slice(0, 10);
    if (!o.on || !Core.reminderDue(today, o)) out = undefined;  // off, or not a sending week
    else if (sent && String(sent).slice(0, 10) === today) out = undefined;  // once a day at most
    else out = reminderSend_('auto');
  } catch (err) { weeklySetProp_('PR_REMINDER_LAST', { at: dbNow_(), kind: 'auto', ok: false, message: 'The availability reminder failed: ' + (err.message || err) }); throw err; }
  if (S) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) { try { var S2 = Core.settingsMap(dbRead_(['Settings'])); reminderSchedule_(S2); weeklySchedule_(S2); pickupSchedule_(S2); } catch (e2) { console.warn('Scheduled emails: ' + e2.message); } finally { lock.releaseLock(); } }
  }
  return out;
}
/** Setup › Scheduled emails › Availability reminder: schedule, next send, last one, and counts (never addresses). Mends a missing schedule. */
function apiReminderState() {
  var db = dbReadAll_(), b = reminderBuild_(db), o = b.o, fixed = '', have = jobTriggers_('reminder').length;
  if ((o.on ? 1 : 0) !== have || (o.on && weeklyProp_('PR_REMINDER_SCHED') !== o.dayName + '|' + o.hour)) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) {
      try { fixed = reminderSchedule_(b.S).message; } catch (e) { fixed = 'Could not set the schedule: ' + e.message; } finally { lock.releaseLock(); }
      have = jobTriggers_('reminder').length;
    }
  }
  return { on: o.on && have > 0, next: o.on && have ? Core.reminderNext(dbNow_(), o, weeklyProp_('PR_REMINDER_SENT')) : '', last: weeklyProp_('PR_REMINDER_LAST'),
    students: b.plan.students.length, addresses: b.emails.length, forms: b.plan.forms, skip: b.plan.skip, fixed: fixed };
}
/** Send me a test of the reminder: to you only. */
function apiReminder(p) {
  if (!p || p.kind !== 'test') throw new Error('Unknown reminder request.');
  var r = reminderSend_('test');
  return Object.assign(apiReminderState(), { message: r.message });
}

/* ================================================================ the AV teachers' pickup email (2.58.0, R-82, decisions 1637–)
 * Core.pickupPlan builds one email per school; this sends it to that school's AV teachers (Home › Contacts › Hiring staff), from your
 * account, replies to you. Never to a student's address. PR_PICKUP_LAST = the status line; PR_PICKUP_SENT = the once-a-day guard;
 * PR_PICKUP_LATE = the late kits already emailed (Core.pickupLatePlan's keys). */
function pickupSchedule_(S) {
  var o = Core.pickupOptions(S), r = jobSchedule_('pickup', o.on ? o : null);
  return { on: r.on, message: !r.changed ? '' : r.on ? 'The AV teachers’ email goes out ' + o.dayName + 's, ' + Core.hourRange(o.hour) + '.' : 'The AV teachers’ email is off.' };
}
/** Every address on file for a student or an applicant (school and personal), lowercased: a teacher's address that matches one is never used. */
function pickupStudentAddresses_(db) {
  var out = {};
  (db.Students || []).concat(weeklyApplicantsAsStudents_(db)).forEach(function (r) { [r['Student Email'], r['Personal Email']].forEach(function (e) { e = String(e || '').toLowerCase().trim(); if (e) out[e] = 1; }); });
  return out;
}
function pickupBuild_(db, test) {
  var S = Core.settingsMap(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var bad = pickupStudentAddresses_(db), plan = Core.pickupPlan(M, { test: !!test, bad: bad });
  return { S: S, M: M, bad: bad, plan: plan, me: weeklyAddresses_(S, Core.weeklyOptions(S), (db.Students || []).concat(weeklyApplicantsAsStudents_(db))) };
}
/** kind 'auto' (the schedule) or 'test' (Send me a test: every school's email to you only, nobody else). */
function pickupSend_(kind) {
  var db = dbReadAll_(), b = pickupBuild_(db, kind === 'test'), at = dbNow_(), o = Core.pickupOptions(b.S), me = b.me.to;
  var name = String(b.S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60), line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
  if (!me.length) throw new Error('Could not find your email address. Open the app signed in as yourself, or set your Outlook address in Settings › Hiring.');
  var mails = b.plan.schools.filter(function (m) { return !m.skip; });
  if (kind === 'test') {
    if (MailApp.getRemainingDailyQuota() < Math.max(1, mails.length)) throw new Error('Google\'s daily email limit is used up. Try again tomorrow.');
    if (!mails.length) MailApp.sendEmail({ to: me.join(','), subject: '[Test] ' + name + ': no camera kit pickups ' + Core.fmtDate(b.plan.from) + ' – ' + Core.fmtDate(b.plan.to), body: 'Test: no school has a kit pickup or a late kit this week, so no AV teacher would get an email.', name: name });
    mails.forEach(function (m) {
      var head = 'Test: this goes to ' + (m.teachers.length ? m.teachers.length + ' AV teacher' + (m.teachers.length === 1 ? '' : 's') + ' at ' + m.short : 'nobody: there is no AV teacher at ' + m.school + ' in People › Contacts › Hiring staff') + '.\n\n----------\n\n';
      MailApp.sendEmail({ to: me.join(','), subject: line(m.subject).slice(0, 200), body: head + m.text, htmlBody: '<p style="font-family:Arial;color:#57606a">' + head.split('\n')[0].replace(/</g, '&lt;') + '</p>' + m.html, name: name });
    });
    var tm = 'Test sent to ' + me.join(' and ') + ' (' + (mails.length || 1) + ' email' + (mails.length > 1 ? 's' : '') + ').';
    weeklySetProp_('PR_PICKUP_LAST', { at: at, kind: 'test', ok: true, message: tm });
    return { sent: 0, message: tm };
  }
  var go = mails.filter(function (m) { return m.teachers.length; }), n = 0, schools = [], failed = [], told = [];
  var need = go.reduce(function (k, m) { return k + m.teachers.length + (o.copy ? me.length : 0); }, 0);  // bug-check: Google counts recipients
  if (MailApp.getRemainingDailyQuota() < need) throw new Error('Google\'s daily email limit is nearly used up, so the AV teachers’ email did not go. It tries again next week.');
  weeklySetProp_('PR_PICKUP_SENT', at);  // before the first send: a re-run today won't email anyone twice
  go.forEach(function (m) { m.rows.forEach(function (r) { told.push(Core.pickupKey(r)); }); });
  weeklySetProp_('PR_PICKUP_TOLD', told.slice(-300));  // 1647: what this week's email lists, written first; the hourly run sends what comes up after
  go.forEach(function (m) {  // bug-check: one school's failure never stops the next school's email
    var mail = { to: m.teachers.map(function (t) { return t.email; }).join(','), replyTo: me[0], subject: line(m.subject).slice(0, 200), body: m.text.slice(0, 50000), htmlBody: m.html, name: name };
    if (o.copy) mail.cc = me.join(',');
    try { MailApp.sendEmail(mail); n += m.teachers.length; schools.push(m.short); }
    catch (e) { failed.push(m.short + ' (' + Core.noAddresses(e.message || String(e)) + ')'); var mine = m.rows.map(Core.pickupKey); told = told.filter(function (k) { return mine.indexOf(k) < 0; }); weeklySetProp_('PR_PICKUP_TOLD', told.slice(-300)); }  // a failed school's pickups go in the next hour's update
  });
  var msg = go.length ? (n ? 'Sent to ' + n + ' AV teacher' + (n === 1 ? '' : 's') + ' (' + schools.join(', ') + ').' : 'Not sent.') + (failed.length ? ' Could not send to ' + failed.join(', ') + '.' : '') : 'Nothing to send: no kit pickups or late kits this week.';
  var miss = mails.filter(function (m) { return !m.teachers.length; }).map(function (m) { return m.school; });
  if (miss.length) msg += ' No AV teacher on file at ' + miss.join(' or ') + '.';
  weeklySetProp_('PR_PICKUP_LAST', { at: at, kind: 'auto', ok: !failed.length, skipped: !go.length, message: msg });
  return { sent: n, message: msg };
}
function pickupRun_() {
  var S = null, out;
  try {
    ensureTabs_();
    S = Core.settingsMap(dbRead_(['Settings']));
    var o = Core.pickupOptions(S), sent = weeklyProp_('PR_PICKUP_SENT');
    if (!o.on) out = undefined;
    else if (sent && String(sent).slice(0, 10) === dbNow_().slice(0, 10)) out = undefined;  // once a day at most
    else out = pickupSend_('auto');
  } catch (err) { weeklySetProp_('PR_PICKUP_LAST', { at: dbNow_(), kind: 'auto', ok: false, message: 'The AV teachers’ email failed: ' + (err.message || err) }); throw err; }
  if (S) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) { try { var S2 = Core.settingsMap(dbRead_(['Settings'])); pickupSchedule_(S2); weeklySchedule_(S2); reminderSchedule_(S2); } catch (e2) { console.warn('Scheduled emails: ' + e2.message); } finally { lock.releaseLock(); } }
  }
  return out;
}
/** The hourly part (triggerSync_): 1646 a late kit, once, to its school's AV teachers; 1647 (your Change) a pickup that came up after the
 * week's email, the same day. Each key is recorded before its email goes, so a run stopped part-way never sends anything twice. Never throws. */
function pickupHourly_() {
  try {
    var S0 = Core.settingsMap(dbRead_(['Settings'])), o = Core.pickupOptions(S0);
    if (!o.on) return { off: true };
    var db = dbReadAll_(), b = pickupBuild_(db, false), name = String(b.S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60), out = { late: 0, update: 0 };
    var send = function (m) {
      var mail = { to: m.teachers.map(function (t) { return t.email; }).join(','), subject: String(m.subject).replace(/[\r\n]+/g, ' ').slice(0, 200), body: m.text, htmlBody: m.html, name: name };
      if (b.me.to.length) { mail.replyTo = b.me.to[0]; if (o.copy) mail.cc = b.me.to.join(','); }
      MailApp.sendEmail(mail);
    };
    var room = function (list) { return MailApp.getRemainingDailyQuota() >= list.reduce(function (k, m) { return k + m.teachers.length + (o.copy ? b.me.to.length : 0); }, 0); };
    // One Google refused went to nobody: its keys come off the record again, so the next hour tries it.
    var again = function (prop, keys, mine, max) { var left = keys.filter(function (k) { return mine.indexOf(k) < 0; }); weeklySetProp_(prop, left.slice(-max)); return left; };
    if (o.late) {
      var L = Core.pickupLatePlan(b.M, weeklyProp_('PR_PICKUP_LATE') || [], { bad: b.bad });
      if (!L.send.length || room(L.send)) {
        weeklySetProp_('PR_PICKUP_LATE', L.keys.slice(-200));
        L.send.forEach(function (m) { try { send(m); out.late += m.items.length; } catch (e) { console.warn('AV teachers’ overdue email: ' + Core.noAddresses(e.message || String(e))); L.keys = again('PR_PICKUP_LATE', L.keys, m.items.map(function (x) { return x.key; }), 200); } });
        if (out.late) weeklySetProp_('PR_PICKUP_LATE_LAST', { at: dbNow_(), count: out.late });
      }
    }
    var next = Core.weeklyNext(dbNow_(), o.day, o.hour, weeklyProp_('PR_PICKUP_SENT')).slice(0, 10);
    var U = Core.pickupUpdatePlan(b.M, weeklyProp_('PR_PICKUP_TOLD') || [], { next: next, bad: b.bad });
    if (!U.send.length || room(U.send)) {
      weeklySetProp_('PR_PICKUP_TOLD', U.keys.slice(-300));
      U.send.forEach(function (m) { try { send(m); out.update += m.rows.length; } catch (e) { console.warn('AV teachers’ update email: ' + Core.noAddresses(e.message || String(e))); U.keys = again('PR_PICKUP_TOLD', U.keys, m.rows.map(Core.pickupKey), 300); } });
      if (out.update) weeklySetProp_('PR_PICKUP_UPDATE_LAST', { at: dbNow_(), count: out.update });
    }
    return out;
  } catch (e) { console.warn('AV teachers’ email (hourly): ' + (e.message || e)); return { failed: true, message: String(e.message || e) }; }
}
/** Independent › Setup › AV teachers' email: the schedule, the next send, the last one, this week's emails by school (counts and names, never a student's details). */
function apiPickupState() {
  ownerOnly_();
  var db = dbReadAll_(), b = pickupBuild_(db, false), o = Core.pickupOptions(b.S), fixed = '', have = jobTriggers_('pickup').length;
  if ((o.on ? 1 : 0) !== have || (o.on && weeklyProp_('PR_PICKUP_SCHED') !== o.dayName + '|' + o.hour)) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) {
      try { fixed = pickupSchedule_(b.S).message; } catch (e) { fixed = 'Could not set the schedule: ' + e.message; } finally { lock.releaseLock(); }
      have = jobTriggers_('pickup').length;
    }
  }
  return { on: o.on && have > 0, next: o.on && have ? Core.weeklyNext(dbNow_(), o.day, o.hour, weeklyProp_('PR_PICKUP_SENT')) : '', last: weeklyProp_('PR_PICKUP_LAST'), lateLast: weeklyProp_('PR_PICKUP_LATE_LAST'), updateLast: weeklyProp_('PR_PICKUP_UPDATE_LAST'),
    to: b.me.to, fixed: fixed };
}
function apiPickup(p) {
  ownerOnly_();
  if (!p || p.kind !== 'test') throw new Error('Unknown AV teachers’ email request.');
  var r = pickupSend_('test');
  return Object.assign(apiPickupState(), { message: r.message });
}

/* ================================================================ the filmer reminders (Q-103)
 * Settings › Independent › Filmer reminders (off until he turns it on). Once a day at the chosen hour: Core.indRemindPlan names each
 * student who holds a game Days before ahead; one email per student per game, from him to him with the student's school email on Bcc
 * (personal only when ticked). Script properties: PR_INDREMIND_KEYS = the reminders sent for games still to come (Core.indRemindKeep, under 9 KB; written before the sends: nothing goes twice);
 * PR_INDREMIND_SENT = the once-a-day guard; PR_INDREMIND_LAST = the status line; PR_INDREMIND_SCHED = 'daily|7'. */
function indRemindSchedule_(S) {
  var o = Core.indRemindOptions(S), r = jobSchedule_('indremind', o.on ? { daily: true, hour: o.hour } : null);
  return { on: r.on, message: !r.changed ? '' : r.on ? 'The filmer reminders go out every day, ' + Core.hourRange(o.hour) + ', ' + o.days + ' day' + (o.days === 1 ? '' : 's') + ' before each game.' : 'The filmer reminders are off.' };
}
/** The plan for now (active school year), with each student's addresses worked out here. Only a student's own addresses on file. */
function indRemindBuild_(db) {
  var S = Core.settingsMap(db), o = Core.indRemindOptions(S), year = S['Active School Year'], M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var had = {}; (weeklyProp_('PR_INDREMIND_KEYS') || []).forEach(function (k) { had[k] = 1; });
  var plan = Core.indRemindPlan(M, had, o), byKey = {};
  (db.Students || []).forEach(function (r) { byKey[r['Student Key']] = r; });
  plan.forEach(function (p) { var r = byKey[p.student]; p.to = r && String(r.Status || 'Active') === 'Active' ? studentAddresses_(r, { school: true, personal: o.personal }) : []; });
  return { S: S, o: o, M: M, year: year, plan: plan };
}
/** kind 'auto' (the schedule) or 'test' (Send me a test: one email to him only, with the next send's list as counts and short names). */
function indRemindSend_(kind) {
  if (kind !== 'test') return indRemindAuto_();
  var db = dbReadAll_(), b = indRemindBuild_(db), at = dbNow_(), me = reminderMe_(), name = String(b.S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60);
  var line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Google\'s daily email limit is used up. Try again tomorrow.');
  var go = b.plan.filter(function (p) { return p.to.length; }), none = b.plan.length - go.length;
  var head = 'Test: ' + (go.length ? 'a run now would email ' + go.length + ' student' + (go.length === 1 ? '' : 's') + ', one email each, on Bcc with you in To:\n' +
    go.map(function (p) { return '- ' + p.name + ' · ' + Core.fmtDate(p.date) + ' · ' + (b.M.eventByKey[p.event] || {}).name; }).join('\n') : 'a run now would email nobody: no student holds a game in the next ' + b.o.days + ' day' + (b.o.days === 1 ? '' : 's') + ' who hasn’t had a reminder.') +
    (none ? '\n' + none + ' more ha' + (none === 1 ? 's' : 've') + ' no school email on file, so they get nothing.' : '') + (b.o.on ? '' : '\nFilmer reminders are off, so nothing goes until you turn them on.') + '\n\n----------\n\n';
  var sample = go[0] || b.plan[0];
  MailApp.sendEmail({ to: me, subject: '[Test] ' + line(sample ? sample.subject : name + ': filmer reminders').slice(0, 190), body: (head + (sample ? sample.text : '(no reminder to show)')).slice(0, 50000), name: name });
  var tm = 'Test sent to ' + me + '.';
  weeklySetProp_('PR_INDREMIND_LAST', { at: at, kind: 'test', ok: true, message: tm });
  return { sent: 0, message: tm };
}
/** The scheduled send. The script lock covers the once-a-day guard, the plan (read after the lock), the key write and the sends,
 * so two runs fired at once never email a student twice; a run that can't get the lock sends nothing (the next run tries again).
 * The lock is let go before the Messages record, which takes it again with dbLockAfterSend_. */
function indRemindAuto_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { console.warn('Filmer reminders: another run held the lock, so this run sent nothing.'); return { sent: 0, skipped: true, busy: true, message: 'Not sent: another run was busy. The next run tries again.' }; }
  var b, at, done = [], out;
  try {
    var sent = weeklyProp_('PR_INDREMIND_SENT');
    if (sent && String(sent).slice(0, 10) === dbNow_().slice(0, 10)) return { sent: 0, skipped: true, message: 'Already ran today.' };  // once a day at most, checked again under the lock
    b = indRemindBuild_(dbReadAll_()); at = dbNow_();
    var me = reminderMe_(), name = String(b.S['Program Name'] || 'PiRaiders').replace(/[\r\n]+/g, ' ').slice(0, 60);
    var line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
    var send = b.plan.filter(function (p) { return p.to.length; }), noMail = b.plan.length - send.length;
    if (!send.length) {
      weeklySetProp_('PR_INDREMIND_SENT', at);
      var why = b.plan.length ? 'Not sent: ' + noMail + ' student' + (noMail === 1 ? ' has' : 's have') + ' no school email on file.' : 'Nothing to send: no game in the next ' + b.o.days + ' day' + (b.o.days === 1 ? '' : 's') + ' needs a reminder.';
      weeklySetProp_('PR_INDREMIND_LAST', { at: at, kind: 'auto', ok: true, skipped: true, message: why });
      return { sent: 0, skipped: true, message: why };
    }
    var need = send.reduce(function (n, p) { return n + 1 + p.to.length; }, 0);  // Google counts recipients: you in To, the student on Bcc
    if (MailApp.getRemainingDailyQuota() < need) throw new Error('Google\'s daily email limit is nearly used up, so the filmer reminders did not go. They try again tomorrow.');
    weeklySetProp_('PR_INDREMIND_SENT', at);  // the once-a-day guard, before the first send
    var keys = Core.indRemindKeep(b.M, (weeklyProp_('PR_INDREMIND_KEYS') || []).concat(send.map(function (p) { return p.key; })));  // past games' keys go; under 9 KB
    if (send.some(function (p) { return keys.indexOf(p.key) < 0; })) throw new Error('The filmer reminders’ sent list is full, so nothing went. The next run tries again.');
    weeklySetProp_('PR_INDREMIND_KEYS', keys);  // before the sends: a re-run never emails anyone twice; if it can't be saved, nothing goes
    var failed = 0;
    send.forEach(function (p) {  // one failure never stops the next
      try { MailApp.sendEmail({ to: me, bcc: p.to.join(','), subject: line(p.subject).slice(0, 200), body: p.text.slice(0, 50000), name: name }); done.push(p); }
      catch (e) { failed++; console.warn('Filmer reminder: ' + Core.noAddresses(e.message || String(e))); keys = keys.filter(function (k) { return k !== p.key; }); weeklySetProp_('PR_INDREMIND_KEYS', keys); }  // nothing went: tomorrow's run tries again
    });
    var msg = 'Sent to ' + done.length + ' student' + (done.length === 1 ? '' : 's') + ' on Bcc.' + (failed ? ' Couldn’t send ' + failed + '; the next run tries again.' : '') + (noMail ? ' ' + noMail + ' with no school email on file got nothing.' : '');
    weeklySetProp_('PR_INDREMIND_LAST', { at: at, kind: 'auto', ok: !failed, message: msg });
    out = { sent: done.length, message: msg };
  } finally { lock.releaseLock(); }
  if (done.length) indRemindLog_(b, done, at);
  return out;
}
/** A Messages row per email (Independent › Games shows "Reminder sent …"), and one Change Log line with counts only. */
function indRemindLog_(b, done, at) {
  var lock;
  try {
    lock = dbLockAfterSend_(3, 60000);  // the mail has gone; PR_INDREMIND_KEYS already keeps it from going twice
    if (!lock) throw new Error('the Sheet stayed busy');
    var d = dbReadAll_(), keys = [];
    d.Messages = d.Messages || [];
    done.forEach(function (p) {
      var key = Core.nextKey('Messages', d.Messages); keys.push(key);
      d.Messages.push({ 'Message Key': key, 'School Year': b.year, Month: at.slice(0, 7), Purpose: Core.IND_REMIND_PURPOSE, Subject: p.subject, Intro: p.text.slice(0, 4000), Closing: '',
        Action: 'Emailed', Recipients: '1 student (automatic)', 'Sent At': at, Notes: Core.indRemindNote(p.event, p.student), 'Updated At': at });
    });
    dbSetting_(d, 'Data Revision', (Number(Core.settingsMap(d)['Data Revision']) || 1) + 1);
    dbWrite_(d, ['Messages', 'Settings']);
    try { dbAppendLog_([{ 'Change ID': 'CH' + at.replace(/\D/g, '').slice(2, 14) + '907', 'Batch ID': 'INDREMIND', Timestamp: at, User: 'scheduled', 'School Year': b.year, Action: 'Add', Table: 'Messages', 'Record Key': keys.join(', ').slice(0, 500),
      Summary: 'Automatic filmer reminders emailed to ' + done.length + ' student' + (done.length === 1 ? '' : 's'), Before: '', After: '' }]); } catch (e1) { console.error('Change Log write failed: ' + e1.message); }
  } catch (e) { console.error('The filmer reminders went, but they could not be written to Messages: ' + e.message); }
  finally { if (lock) lock.releaseLock(); }
}
function indRemindRun_() {
  var S = null, out;
  try {
    ensureTabs_();
    S = Core.settingsMap(dbRead_(['Settings']));
    var o = Core.indRemindOptions(S), sent = weeklyProp_('PR_INDREMIND_SENT');
    if (!o.on) out = undefined;
    else if (sent && String(sent).slice(0, 10) === dbNow_().slice(0, 10)) out = undefined;  // once a day at most
    else out = indRemindSend_('auto');
  } catch (err) { weeklySetProp_('PR_INDREMIND_LAST', { at: dbNow_(), kind: 'auto', ok: false, message: 'The filmer reminders failed: ' + (err.message || err) }); throw err; }
  if (S) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) { try { indRemindSchedule_(Core.settingsMap(dbRead_(['Settings']))); } catch (e2) { console.warn('Filmer reminders: ' + e2.message); } finally { lock.releaseLock(); } }
  }
  return out;
}
/** Settings › Independent › Filmer reminders: the schedule, the next run, the last one, and the next run's list as counts (never an address). */
function apiIndRemindState() {
  ownerOnly_();
  var db = dbReadAll_(), b = indRemindBuild_(db), o = b.o, fixed = '', have = jobTriggers_('indremind').length;
  if ((o.on ? 1 : 0) !== have || (o.on && weeklyProp_('PR_INDREMIND_SCHED') !== 'daily|' + o.hour)) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(0)) {
      try { fixed = indRemindSchedule_(b.S).message; } catch (e) { fixed = 'Couldn’t set the schedule: ' + e.message; } finally { lock.releaseLock(); }
      have = jobTriggers_('indremind').length;
    }
  }
  var go = b.plan.filter(function (p) { return p.to.length; }).length;
  return { on: o.on && have > 0, next: o.on && have ? Core.indRemindNext(dbNow_(), o, weeklyProp_('PR_INDREMIND_SENT')) : '', last: weeklyProp_('PR_INDREMIND_LAST'),
    due: go, noMail: b.plan.length - go, fixed: fixed };
}
function apiIndRemind(p) {
  ownerOnly_();
  if (!p || p.kind !== 'test') throw new Error('Unknown filmer reminder request.');
  var r = indRemindSend_('test');
  return Object.assign(apiIndRemindState(), { message: r.message });
}
