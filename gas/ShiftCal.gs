/**
 * Shifts on students' own calendars, and the day-before reminder (Settings › Crews › Shifts on calendars). Both are off until you turn
 * them on. While either is on, an hourly Google trigger (timedRun_, job "shiftcal") runs shiftCalRun_.
 *
 * Calendar: one event per student per posted shift or Independent game they signed up to film, on your main calendar or the one you name, with that student's school address as the only
 * guest. Google puts it on the student's calendar and tells them when it moves or is cancelled. Each event carries private properties (prApp,
 * prKey, prYear, prHash), so Events.list says what is out there and Core.shiftCalPlan works out the difference: a run that stops part-way,
 * or runs twice, leaves nothing wrong for the next one. It uses the calendar permission interview invitations already have.
 *
 * Reminder: from the chosen hour on, one email per student with a shift tomorrow, listing all their shifts that day.
 *
 * Script properties: PR_SHIFTCAL_SCHED = the trigger; PR_SHIFTCAL_CALS = the calendars used so far; PR_SHIFTCAL_BUSY and PR_SHIFTREMIND_BUSY = a run in progress;
 * PR_SHIFTCAL_WAIT = since when the hourly run has waited for you to pause;
 * PR_SHIFTCAL_LAST and PR_SHIFTREMIND_LAST = the status lines; PR_SHIFTREMIND_SENT = { date, keys } already emailed about that date;
 * PR_SHIFTCAL_TEST = your test event. No address is ever kept, logged or sent to the page.
 */
var SHIFTCAL_BUDGET_MS = 3 * 60000, SHIFTREMIND_BUDGET_MS = 90000;  // Google stops a run at 6 minutes; what is left goes on in the next one
var SHIFTCAL_SETTLE_MIN = 10, SHIFTCAL_WAIT_MAX_MIN = 180;  // wait until you pause, so half-made changes don't reach students; but never hold off longer than this

function shiftCalSchedule_(S) {
  var o = Core.shiftCalOptions(S), r = jobSchedule_('shiftcal', o.on || o.remind ? { hourly: true } : null);
  return { on: r.on, message: 'Shifts on students’ calendars: ' + (o.on ? 'on' : 'off') + '. Day-before reminder: ' + (o.remind ? 'on, ' + Core.hourRange(o.hour) : 'off') + '.' };
}
function shiftCalMinutes_(at) { return at ? (Date.parse(dbNow_()) - Date.parse(at)) / 60000 : 99999; }
function shiftCalClean_(e) { return Core.noAddresses(String(e && e.message || e)); }
function shiftCalStop_(e) { return /quota|rate limit|usage limit|too many times/i.test(String(e && e.message || e)); }

/** Your main calendar has two names, 'primary' and your own address: always the first, so it is never read as two calendars. */
function shiftCalOpts_(S) {
  var o = Core.shiftCalOptions(S), me = ''; try { me = reminderMe_(); } catch (e) { me = ''; }
  if (me && o.calendar.toLowerCase() === me) o.calendar = 'primary';
  return o;
}
/** One run at a time sends invitations (and one the reminders): prop is that run's mark. The mark expires after 6 minutes (Apps Script's longest run). */
function shiftCalBegin_(prop) {
  var lock; try { lock = dbLock_(); } catch (e) { return false; }
  try {
    var p = PropertiesService.getScriptProperties(), at = Number(p.getProperty(prop) || 0);
    if (at && Date.now() - at < 6 * 60000) return false;
    p.setProperty(prop, String(Date.now())); return true;
  } finally { lock.releaseLock(); }
}
function shiftCalEnd_(prop) { try { PropertiesService.getScriptProperties().deleteProperty(prop); } catch (e) { /* expires on its own */ } }

/** The app's shift events on every calendar it has used, from 45 days ago on. A calendar it can't read stops the run (nothing is guessed),
 * unless it is an old one that no longer exists or no longer lets you in: blocked counts those. → { list, blocked } */
function shiftCalHave_(cals, current, tz) {
  var out = [], seen = {}, blocked = 0, from = new Date(Date.now() - 45 * 86400000).toISOString();
  cals.forEach(function (cal) {
    var page = '';
    do {
      var q = { privateExtendedProperty: 'prApp=shift', timeMin: from, timeZone: tz, singleEvents: true, maxResults: 2500 }, r; if (page) q.pageToken = page;
      try { r = Calendar.Events.list(cal, q); }
      catch (e) {
        if (cal !== current && !shiftCalStop_(e) && /forbidden|permission|access/i.test(String(e.message || e))) { blocked++; return; }
        if (!hiringGone_(e)) throw e;
        if (cal === current) throw new Error('Google can’t find the calendar in Settings › Crews › Shifts on calendars. Check its Calendar ID, or leave it blank for your main calendar.');
        return;
      }
      (r.items || []).forEach(function (ev) {
        var p = ev.extendedProperties && ev.extendedProperties.private || {};
        if (ev.status === 'cancelled' || !p.prKey || !ev.start || !ev.start.dateTime || seen[ev.id]) return;
        seen[ev.id] = 1;
        out.push({ id: ev.id, cal: cal, key: p.prKey, year: p.prYear || '', hash: p.prHash || '', start: ev.start.dateTime.slice(0, 16), end: String(ev.end && ev.end.dateTime || '').slice(0, 16), to: (ev.attendees || []).map(function (a) { return String(a.email || '').toLowerCase(); }) });
      });
      page = r.nextPageToken || '';
    } while (page);
  });
  return { list: out, blocked: blocked };
}
/** What is out there and what should be. */
function shiftCalLook_(db) {
  var S = Core.settingsMap(db), o = shiftCalOpts_(S), M = Core.buildModel(db, { year: S['Active School Year'], now: dbNow_().slice(0, 16) }), byKey = {};
  var cals = weeklyProp_('PR_SHIFTCAL_CALS') || [], all = o.on && cals.indexOf(o.calendar) < 0 ? cals.concat([o.calendar]) : cals;
  (db.Students || []).forEach(function (r) { byKey[r['Student Key']] = r; });
  var to = function (k) { var r = byKey[k]; return r && String(r.Status || 'Active') === 'Active' ? studentAddresses_(r, { school: true })[0] || '' : ''; };
  var have = all.length ? shiftCalHave_(all, o.on ? o.calendar : '', M.tz) : { list: [], blocked: 0 };
  return { S: S, o: o, M: M, cals: all, have: have.list, blocked: have.blocked, plan: Core.shiftCalPlan(M, have.list, to) };
}
/** Your own calendar gets no pop-up for each student's event; the guest's alerts are theirs to set. */
function shiftCalBody_(x, tz, guests, props) {
  var b = { summary: x.title, location: x.location, description: x.description, start: { dateTime: x.start + ':00', timeZone: tz }, end: { dateTime: x.end + ':00', timeZone: tz },
    guestsCanSeeOtherGuests: false, guestsCanInviteOthers: false, visibility: 'private', reminders: { useDefault: false, overrides: [] } };
  if (guests) b.attendees = guests.map(function (g) { return { email: g }; });  // left out of a change, so the student's answer stays
  if (props) b.extendedProperties = { private: props };
  return b;
}
/** byHand: you pressed Update calendars now, so taking most of them off at once is what you want. */
function shiftCalSync_(byHand) {
  var out = { added: 0, changed: 0, removed: 0, left: 0, errors: [] }, t0 = Date.now(), at = dbNow_();
  if (!hiringCalendarOk_()) throw new Error('Google Calendar isn’t turned on for the app (Apps Script › Services › Google Calendar API).');
  if (!shiftCalBegin_('PR_SHIFTCAL_BUSY')) return Object.assign(out, { busy: true, message: 'Another run is updating the calendars right now. Try again in a few minutes.' });
  try {
    var b = shiftCalLook_(dbReadAll_()), P = b.plan, stop = false;
    if (!b.o.on) return Object.assign(out, { message: 'Shifts on students’ calendars are off.' });
    if (P.unread) throw new Error('This school year is missing its shifts, crew, sign-ups or students, but some are on students’ calendars, so nothing was changed. Check that the schedule is all there.');
    if (P.sweep && !byHand) throw new Error('This would take ' + P.remove.length + ' shifts, most of those out there, off students’ calendars, so it waits for you. If the schedule is right, press Update calendars now in Settings › Crews › Shifts on calendars.');
    weeklySetProp_('PR_SHIFTCAL_CALS', b.cals);  // before the first invitation, so a calendar is never forgotten
    var each = function (list, field, act) {
      list.forEach(function (x) {
        if (stop || Date.now() - t0 > SHIFTCAL_BUDGET_MS) { out.left++; return; }
        try { act(x); out[field]++; }
        catch (e) { if (shiftCalStop_(e)) stop = true; out.left++; if (out.errors.length < 3) out.errors.push(shiftCalClean_(e)); }
      });
    };
    var props = function (x) { return { prApp: 'shift', prKey: x.key, prYear: b.M.year, prHash: x.hash }; };
    each(P.remove, 'removed', function (h) { try { Calendar.Events.remove(h.cal, h.id, { sendUpdates: 'all' }); } catch (e) { if (!hiringGone_(e)) throw e; } });
    each(P.change, 'changed', function (x) { Calendar.Events.patch(shiftCalBody_(x, b.M.tz, null, props(x)), x.cal, x.id, { sendUpdates: 'all' }); });
    each(P.add, 'added', function (x) { Calendar.Events.insert(shiftCalBody_(x, b.M.tz, [x.to], props(x)), b.o.calendar, { sendUpdates: 'all' }); });
    var n = function (k, w) { return k ? k + ' ' + w : ''; }, did = [n(out.added, 'added'), n(out.changed, 'updated'), n(out.removed, 'taken off')].filter(Boolean).join(', ');
    out.message = (did ? did.charAt(0).toUpperCase() + did.slice(1) + '.' : out.left ? 'Nothing changed.' : 'Every calendar already matches the schedule.') + (out.left ? ' ' + out.left + ' left for the next run.' : '') +
      (P.noMail.length ? ' ' + P.noMail.length + ' student' + (P.noMail.length === 1 ? ' has' : 's have') + ' no school email on file.' : '') + (out.errors.length ? ' Google said: ' + out.errors.join('; ') : '');
    if (b.blocked) out.message += ' An older calendar no longer lets the app in, so its events stay as they are.';
    if (!out.left && !b.blocked) {  // an old calendar with nothing coming is finished with
      var busy = {}; b.have.forEach(function (h) { if (h.start > b.M.now && P.remove.indexOf(h) < 0) busy[h.cal] = 1; });
      weeklySetProp_('PR_SHIFTCAL_CALS', b.cals.filter(function (c) { return c === b.o.calendar || busy[c]; }));
    }
    weeklySetProp_('PR_SHIFTCAL_LAST', { at: at, ok: !out.errors.length, message: out.message });
    return out;
  } catch (e) { weeklySetProp_('PR_SHIFTCAL_LAST', { at: at, ok: false, message: shiftCalClean_(e) }); throw new Error(shiftCalClean_(e)); }
  finally { shiftCalEnd_('PR_SHIFTCAL_BUSY'); }
}
/** The day-before emails. A mark keeps two runs apart, so the Sheet's lock isn't held while mail goes out. Each student is written down just
 * before their own email: a run that is cut off never emails anyone twice, and the next one goes on with the rest. */
function shiftRemindSend_() {
  var at = dbNow_(), o = Core.shiftCalOptions(Core.settingsMap(dbRead_(['Settings'])));
  if (!o.remind || Number(at.slice(11, 13)) < o.hour) return { sent: 0 };
  if (!shiftCalBegin_('PR_SHIFTREMIND_BUSY')) return { sent: 0, busy: true };
  try {
    var t0 = Date.now(), db = dbReadAll_(), S = Core.settingsMap(db), M = Core.buildModel(db, { year: S['Active School Year'], now: at.slice(0, 16) }), had = weeklyProp_('PR_SHIFTREMIND_SENT') || {};
    var keys = had.date === Core.addDays(at.slice(0, 10), 1) ? had.keys || [] : [], plan = Core.shiftRemindPlan(M, keys), byKey = {}, last = weeklyProp_('PR_SHIFTREMIND_LAST');
    (db.Students || []).forEach(function (r) { byKey[r['Student Key']] = r; });
    plan.list.forEach(function (p) { var r = byKey[p.student]; p.to = r && String(r.Status || 'Active') === 'Active' ? studentAddresses_(r, { school: true })[0] || '' : ''; });
    var send = plan.list.filter(function (p) { return p.to; }), noMail = plan.list.length - send.length, sent = 0, failed = 0, left = 0;
    var none = noMail ? ' ' + noMail + ' with no school email on file got nothing.' : '';
    if (!send.length) {
      if (noMail && !(last && last.date === plan.date)) weeklySetProp_('PR_SHIFTREMIND_LAST', { at: at, date: plan.date, ok: false, message: 'Nobody was emailed about ' + Core.fmtDate(plan.date) + '.' + none });
      return { sent: 0 };
    }
    if (MailApp.getRemainingDailyQuota() < send.length) throw new Error('Google’s daily email limit is nearly used up, so the reminders for ' + Core.fmtDate(plan.date) + ' did not go. The next hourly run tries again.');
    var keep = function () { weeklySetProp_('PR_SHIFTREMIND_SENT', { date: plan.date, keys: keys }); };
    send.forEach(function (p) {  // one failure never stops the next
      if (Date.now() - t0 > SHIFTREMIND_BUDGET_MS) { left++; return; }
      keys.push(p.student); keep();  // if it can't be kept, nothing goes
      try { MailApp.sendEmail({ to: p.to, subject: p.subject.replace(/[\r\n]+/g, ' ').slice(0, 200), body: p.text.slice(0, 20000), name: programName_() }); sent++; }
      catch (e) { failed++; console.warn('Day-before reminder: ' + shiftCalClean_(e)); keys.pop(); keep(); }
    });
    weeklySetProp_('PR_SHIFTREMIND_LAST', { at: at, date: plan.date, ok: !failed, message: 'Emailed ' + sent + ' student' + (sent === 1 ? '' : 's') + ' about ' + Core.fmtDate(plan.date) + '.' +
      (failed || left ? ' ' + (failed + left) + ' still to go; the next hourly run today tries again.' : '') + none });
    return { sent: sent, failed: failed, left: left };
  } catch (e2) { weeklySetProp_('PR_SHIFTREMIND_LAST', { at: dbNow_(), ok: false, message: shiftCalClean_(e2) }); throw new Error(shiftCalClean_(e2)); }
  finally { shiftCalEnd_('PR_SHIFTREMIND_BUSY'); }
}
/** Make the trigger match Settings as they are now (read under the lock, so a save in between is never undone). Skipped while a save holds the lock. */
function shiftCalMend_() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(0)) return;
  try { shiftCalSchedule_(Core.settingsMap(dbRead_(['Settings']))); } finally { lock.releaseLock(); }
}
/** The hourly run. One part's failure never stops the other; Google emails its usual notice about it. */
function shiftCalRun_() {
  ensureTabs_();
  var o = Core.shiftCalOptions(Core.settingsMap(dbRead_(['Settings']))), bad = [];
  if (o.remind) { try { shiftRemindSend_(); } catch (e) { bad.push('Day-before reminder: ' + e.message); } }  // first: it can't wait for tomorrow
  if (o.on) {
    var since = weeklyProp_('PR_SHIFTCAL_WAIT');
    if (appIdleMin_() >= SHIFTCAL_SETTLE_MIN || (since && shiftCalMinutes_(since) >= SHIFTCAL_WAIT_MAX_MIN)) { weeklySetProp_('PR_SHIFTCAL_WAIT', null); try { shiftCalSync_(); } catch (e2) { bad.push('Shifts on calendars: ' + e2.message); } }
    else if (!since) weeklySetProp_('PR_SHIFTCAL_WAIT', dbNow_());
  } else weeklySetProp_('PR_SHIFTCAL_WAIT', null);
  if (!o.on && !o.remind) shiftCalMend_();  // turned off in the Sheet by hand
  if (bad.length) throw new Error(bad.join(' '));
}
/** Settings › Crews › Shifts on calendars: what is on, the last runs, and counts (never a name or an address). Mends a missing trigger. */
function apiShiftCalState() {
  ownerOnly_();
  var b, error = '', db = dbReadAll_(), S = Core.settingsMap(db), o = Core.shiftCalOptions(S), want = o.on || o.remind, have = jobTriggers_('shiftcal').length;
  if ((want ? 1 : 0) !== have) {
    try { shiftCalMend_(); } catch (e) { error = 'Couldn’t set the hourly run: ' + shiftCalClean_(e); }
    have = jobTriggers_('shiftcal').length;
  }
  var out = { on: o.on && have > 0, remind: o.remind && have > 0, last: weeklyProp_('PR_SHIFTCAL_LAST'), lastRemind: weeklyProp_('PR_SHIFTREMIND_LAST'), test: !!weeklyProp_('PR_SHIFTCAL_TEST'), out: 0, waiting: 0, noMail: 0, error: error };
  if (!hiringCalendarOk_()) return out;
  try {
    b = shiftCalLook_(db); var now = b.M.now;
    out.out = b.have.filter(function (h) { return h.start > now; }).length;
    out.noMail = o.on || o.remind ? b.plan.noMail.length : 0;
    if (o.on) out.waiting = b.plan.add.length + b.plan.change.length + b.plan.remove.length;
  } catch (e2) { out.error = shiftCalClean_(e2); }
  return out;
}
/** kind 'test' (one event and one email to you only), 'testMove', 'testRemove', 'now' (update the calendars), 'clear' (take every coming shift off, once it is off). */
function apiShiftCal(p) {
  ownerOnly_();
  var kind = p && p.kind, msg;
  if (kind === 'now') msg = shiftCalSync_(true).message;
  else if (kind === 'clear') msg = shiftCalClear_();
  else if (kind === 'test' || kind === 'testMove' || kind === 'testRemove') msg = shiftCalTest_(kind);
  else throw new Error('Unknown request for shifts on calendars.');
  return Object.assign(apiShiftCalState(), { message: msg });
}
/** The test goes only to your own addresses (your Google account, and your Outlook address when it is set and isn't a student's). */
function shiftCalTest_(kind) {
  if (!hiringCalendarOk_()) throw new Error('Google Calendar isn’t turned on for the app (Apps Script › Services › Google Calendar API).');
  var t = weeklyProp_('PR_SHIFTCAL_TEST');
  try {
    if (kind !== 'test') {
      if (!t) return 'There is no test to change. Press Send me a test first.';
      if (kind === 'testRemove') {
        try { Calendar.Events.remove(t.cal, t.id, { sendUpdates: 'all' }); } catch (e) { if (!hiringGone_(e)) throw e; }
        weeklySetProp_('PR_SHIFTCAL_TEST', null); return 'The test shift is off your calendar.';
      }
      var h = function (x) { return Core.addMin(x, 60); };
      try { Calendar.Events.patch({ start: { dateTime: h(t.start) + ':00', timeZone: t.tz }, end: { dateTime: h(t.end) + ':00', timeZone: t.tz } }, t.cal, t.id, { sendUpdates: 'all' }); }
      catch (e1) { if (!hiringGone_(e1)) throw e1; weeklySetProp_('PR_SHIFTCAL_TEST', null); return 'The test shift is gone from your calendar. Press Send me a test for a new one.'; }
      weeklySetProp_('PR_SHIFTCAL_TEST', Object.assign(t, { start: h(t.start), end: h(t.end) }));
      return 'The test shift moved to ' + Core.fmtRange(t.start, t.end) + '.';
    }
    var db = dbReadAll_(), S = Core.settingsMap(db), o = shiftCalOpts_(S), M = Core.buildModel(db, { year: S['Active School Year'], now: dbNow_().slice(0, 16) }), s = Core.shiftCalSample(M), x = s.event;
    var me = weeklyAddresses_(S, { to: 'both' }, (db.Students || []).concat(weeklyApplicantsAsStudents_(db))).to;
    if (!me.length) throw new Error('Could not find your email address. Open the scheduler signed in as yourself and try again.');
    if (MailApp.getRemainingDailyQuota() < me.length) throw new Error('Google’s daily email limit is used up. Try again tomorrow.');
    if (t) { try { Calendar.Events.remove(t.cal, t.id, { sendUpdates: 'all' }); } catch (e2) { if (!hiringGone_(e2)) throw e2; } weeklySetProp_('PR_SHIFTCAL_TEST', null); }  // one test at a time
    var ev = Calendar.Events.insert(shiftCalBody_(x, M.tz, me, { prApp: 'shiftTest' }), o.calendar, { sendUpdates: 'all' });
    weeklySetProp_('PR_SHIFTCAL_TEST', { id: ev.id, cal: o.calendar, start: x.start, end: x.end, tz: M.tz });
    MailApp.sendEmail({ to: me.join(','), subject: s.subject.replace(/[\r\n]+/g, ' ').slice(0, 200), body: s.text, name: programName_() });
    return 'Sent to you only: a test shift on your calendar for ' + Core.fmtDate(x.start) + ', and a sample reminder email.';
  } catch (e3) { throw new Error(hiringGone_(e3) ? 'Google can’t find that calendar. Check the Calendar ID, or leave it blank for your main calendar.' : shiftCalClean_(e3)); }
}
/** Take every coming shift off students' calendars. Only while it is off, or the next run would put them back. */
function shiftCalClear_() {
  if (!shiftCalBegin_('PR_SHIFTCAL_BUSY')) throw new Error('Another run is updating the calendars right now. Try again in a few minutes.');
  try {
    var b = shiftCalLook_(dbReadAll_()), now = b.M.now, t0 = Date.now(), n = 0, left = 0, why = '';
    if (b.o.on) throw new Error('Turn off Put shifts on students’ calendars and save first.');
    b.have.filter(function (h) { return h.start > now; }).forEach(function (h) {
      if (why || Date.now() - t0 > SHIFTCAL_BUDGET_MS) { left++; return; }
      try { Calendar.Events.remove(h.cal, h.id, { sendUpdates: 'all' }); n++; } catch (e) { if (hiringGone_(e)) n++; else { left++; why = shiftCalClean_(e); } }
    });
    return 'Took ' + n + ' shift' + (n === 1 ? '' : 's') + ' off students’ calendars.' + (left ? ' ' + left + ' left: press it again.' + (why ? ' Google said: ' + why : '') : '');
  } finally { shiftCalEnd_('PR_SHIFTCAL_BUSY'); }
}
