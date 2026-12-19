/**
 * PiRaiders Scheduler: email alerts (2.57.0, R-83, decisions 1603–1622).
 * The hourly run (triggerSync_) checks what can't wait for the weekly email and sends you one email listing it.
 * The rules are Core.alertsDue / Core.alertPlan (the page shows the same list in Home › Settings › Email alerts).
 * Only you, at the weekly email's addresses (weeklyAddresses_), never a student. Nothing is sent twice: the keys
 * sent wait in Script Properties PR_ALERTS_PENDING until Settings › Email Alerts Sent has them.
 */

/** What is due now, from the Sheet (the active school year). */
function alertsBuild_(db) {
  var S = Core.settingsMap(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year, now: dbNow_().slice(0, 16) });
  var HM = Core.hiringModel(db, { year: year, now: M.now }), SK = Core.skills(M, historyFor_(db, year));
  var due = Core.alertsDue(M, { db: db, SK: SK, HM: HM, hiringFacts: Core.hiringFacts(db, HM), facts: { update: autoUpdateLast_() } });
  var url = Core.emailAppLink(S).url;  // R-145 (D-a): never Google's getUrl() guess
  return { S: S, M: M, due: due, url: url };
}

/** Write sent keys into Settings › Email Alerts Sent (a short locked write). Returns true when written. */
function alertsRecord_(add, due) {
  if (!add || !add.length) return true;
  var lock = dbLockAfterSend_(); if (!lock) return false;
  try {
    var db = dbRead_(['Settings']), S = Core.settingsMap(db), rec = Core.alertsSent(S), have = {};
    rec.forEach(function (r) { have[r.k] = 1; });
    add.forEach(function (r) { if (!have[r.k]) { rec.push(r); have[r.k] = 1; } });
    dbSetting_(db, Core.ALERT_SENT_KEY, JSON.stringify(Core.alertsTrim(rec, due || [])));  // bug-check: a key still due is never trimmed (it would go again)
    dbWrite_(db, ['Settings']); SpreadsheetApp.flush();  // no revision bump: an open page or a saved draft isn't told "the Sheet changed" every time an alert goes (the page never edits this row)
    return true;
  } catch (e) { console.warn('Email alerts: could not record what was sent: ' + e.message); return false; }
  finally { lock.releaseLock(); }
}

function alertsSend_(b, plan) {
  var addr = weeklyAddresses_(b.S, Core.weeklyOptions(b.S), (b.M.db.Students || []).concat(weeklyApplicantsAsStudents_(b.M.db)));
  if (!addr.to.length) throw new Error('Could not find your email address. Open the app signed in as yourself, or set your Outlook address in Settings › Hiring.');
  if (MailApp.getRemainingDailyQuota() < addr.to.length) throw new Error('Google\'s daily email limit is used up. Try again tomorrow.');
  var line = function (v) { return String(v || '').replace(/[\r\n]+/g, ' '); };
  MailApp.sendEmail({ to: addr.to.join(','), subject: line(plan.subject).slice(0, 200), body: plan.text.slice(0, 50000), htmlBody: plan.html, name: line(b.S['Program Name'] || 'PiRaiders').slice(0, 60) });
  return addr;
}

/** The hourly check. Never throws (the other hourly jobs carry on). */
function alertsRun_() {
  try {
    var S0 = Core.settingsMap(dbRead_(['Settings']));
    if (!Core.alertOptions(S0).on) return { off: true };
    var pend = weeklyProp_('PR_ALERTS_PENDING') || [];
    var db = dbReadAll_(), b = alertsBuild_(db);
    if (pend.length && alertsRecord_(pend, b.due)) { weeklySetProp_('PR_ALERTS_PENDING', null); pend = []; db = dbReadAll_(); b = alertsBuild_(db); }
    var plan = Core.alertPlan(b.M, b.due, { appUrl: b.url, also: pend });
    if (!plan.send.length) return { sent: 0, held: plan.held };
    var addr = alertsSend_(b, plan);
    // First, so a lock that never frees can't send these again. Short entries (a Script Property holds 9 KB; one email lists at most 40).
    var waiting = pend.concat(plan.added.map(function (r) { return { k: r.k, at: r.at, t: String(r.t).slice(0, 60) }; })).slice(-80);
    weeklySetProp_('PR_ALERTS_PENDING', waiting);
    if (alertsRecord_(plan.added.concat(pend), b.due)) weeklySetProp_('PR_ALERTS_PENDING', null);
    weeklySetProp_('PR_ALERTS_LAST', { at: dbNow_(), ok: true, count: plan.send.length, subject: plan.subject, to: addr.to.length });
    return { sent: plan.send.length };
  } catch (e) {
    weeklySetProp_('PR_ALERTS_LAST', { at: dbNow_(), ok: false, message: 'Email alerts failed: ' + (e.message || e) });
    console.warn('Email alerts: ' + (e.message || e));
    return { failed: true, message: String(e.message || e) };
  }
}

/** Home › Settings › Email alerts: where they go and how the last run went. */
function apiAlertState() {
  ownerOnly_();
  var db = dbRead_(['Settings', 'Students', 'Applicants']), S = Core.settingsMap(db);
  var addr = weeklyAddresses_(S, Core.weeklyOptions(S), (db.Students || []).concat(weeklyApplicantsAsStudents_(db)));
  return { to: addr.to, note: addr.note, last: weeklyProp_('PR_ALERTS_LAST') };
}

/** Send a test alert: what would go out now (or "nothing urgent"), marked [Test]. It records nothing, so the real alerts still go. */
function apiAlertTest() {
  ownerOnly_();
  var db = dbReadAll_(), b = alertsBuild_(db), plan = Core.alertPlan(b.M, b.due, { appUrl: b.url, test: true });
  var addr = alertsSend_(b, plan), msg = 'Test sent to ' + addr.to.join(' and ') + '.' + (addr.note ? ' ' + addr.note : '');
  weeklySetProp_('PR_ALERTS_LAST', { at: dbNow_(), ok: true, test: true, count: plan.send.length, subject: plan.subject, to: addr.to.length });
  return { message: msg, to: addr.to, note: addr.note, last: weeklyProp_('PR_ALERTS_LAST') };
}
