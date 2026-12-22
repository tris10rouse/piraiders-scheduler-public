/* Shifts on students' calendars and the day-before reminder: who is told, what follows a change, and that nothing goes out while it is off.
 * Google Calendar is a list in memory. Every name and address is made up. */
'use strict';
const { T, assert, C, clone } = require('./_shared.js'), { world, ME } = require('./_server.js');
const SHIFT = (n, ev, o) => Object.assign({ 'Shift Key':'SH' + n, 'Event Key':ev, 'Shift Name':'', Timing:'Standard', 'Custom Start':'', 'Custom End':'', Cancelled:false }, o);
const PUT = (n, sh, role, st) => ({ 'Assignment Key':'AS' + n, 'Shift Key':sh, 'Role Key':role, 'Student Key':st, Status:'Scheduled', 'School Year':'2026-2027', Notes:'' });
const at = k => k.toLowerCase() + '@school.example.invalid';
let A, B;
const seed = (o = {}) => db => {
  [A, B] = db.Students.filter(s => (s.Status || 'Active') === 'Active').map(s => s['Student Key']);
  db.Students.forEach(s => { s['Student Email'] = at(s['Student Key']); s['Personal Email'] = 'home-' + at(s['Student Key']); });
  const roles = db.Roles.map(r => r['Role Key']);
  db.Shifts = [SHIFT(1, 'EV0014'), SHIFT(2, 'EV0015'), SHIFT(3, 'EV0004')];  // tonight, October 16, and one in August that is over
  db.Assignments = [PUT(1, 'SH2', roles[0], A), PUT(2, 'SH2', roles[1], B), PUT(3, 'SH3', roles[0], A)];
  db.Publications = o.unposted ? [] : [{ 'Publication Key':'PB1', 'School Year':'2026-2027', Month:'2026-10', Kind:'Published', Version:1, 'Recorded At':'2026-10-01T09:00', Snapshot:'' }];
  if (o.more) o.more(db);
  Object.entries(Object.assign({ 'Shift Calendar':'TRUE', 'Shift Reminder':'TRUE' }, o.set)).forEach(([Setting, Value]) => db.Settings.push({ Setting, Value, Notes:'' }));
};
/** A world with a calendar. Its events are cal.items; cal.calls lists each write. */
function start(o) {
  const w = world({ seed:seed(o) }), cal = w.cal = { items:{}, calls:[], n:0, fail:null, page:0 };
  const gone = () => { throw new Error('API call to calendar.events failed with error: Not Found'); };
  const write = (kind, calId, id, q) => { if (cal.fail) cal.fail(kind); assert.equal(q.sendUpdates, 'all'); cal.calls.push(kind); if (id && !(cal.items[id] && cal.items[id].cal === calId)) gone(); };
  w.gas.Calendar = { Events:{
    list(calId, q) {
      if (cal.missing === calId) gone(); if (cal.shut === calId) throw new Error('API call to calendar.events.list failed with error: Forbidden');
      const all = Object.values(cal.items).filter(e => e.cal === calId && 'prApp=' + e.extendedProperties.private.prApp === q.privateExtendedProperty), from = Number(q.pageToken || 0), size = cal.page || 2500;
      return { items:clone(all.slice(from, from + size)), nextPageToken:from + size < all.length ? String(from + size) : undefined };
    },
    insert(b, calId, q) { if (cal.missing === calId) gone(); write('insert', calId, '', q); const id = 'ev' + (++cal.n); cal.items[id] = Object.assign(clone(b), { id, cal:calId }); return { id }; },
    patch(b, calId, id, q) { write('patch', calId, id, q); const e = cal.items[id], p = Object.assign({}, e.extendedProperties.private, (b.extendedProperties || {}).private); Object.assign(e, clone(b)); e.extendedProperties = { private:p }; return e; },
    remove(calId, id, q) { write('remove', calId, id, q); delete cal.items[id]; } } };
  w.triggers = [];
  const make = fn => { const t = { id:'t' + (w.triggers.length + 1), fn }, b = { timeBased:() => b, everyHours(n) { t.hours = n; return b; }, create() { w.triggers.push(t); return { getUniqueId:() => t.id }; } }; return b; };
  w.gas.ScriptApp = { newTrigger:make, getProjectTriggers:() => w.triggers.map(t => ({ getHandlerFunction:() => t.fn, getUniqueId:() => t.id, t })), deleteTrigger(x) { w.triggers = w.triggers.filter(t => t !== x.t); } };
  w.guests = () => Object.values(cal.items).flatMap(e => e.attendees.map(g => g.email)).sort();
  w.sync = () => { cal.calls = []; return w.gas.shiftCalSync_(); };
  w.change = (table, key, patch) => { const r = w.save(w.edit(table, key, patch)); assert.ok(!r.conflicts || !r.conflicts.length); };
  return w;
}

T('shift calendars: off by default, and off means no invitation, no email and no hourly run', () => {
  const w = start({ set:{ 'Shift Calendar':'', 'Shift Reminder':'' } });
  assert.deepEqual(clone(C.shiftCalOptions({})), { on:false, calendar:'primary', remind:false, hour:16 });
  w.now = '2026-10-15T17:00:00'; w.gas.shiftCalRun_(); w.gas.apiShiftCal({ kind:'now' });
  assert.equal(w.cal.calls.length, 0); assert.equal(w.mail.length, 0); assert.equal(w.triggers.length, 0);
});
T('shift calendars: saving the tick makes one hourly run, and unticking takes it away', () => {
  const w = start({ set:{ 'Shift Calendar':'FALSE', 'Shift Reminder':'FALSE' } });
  w.change('Settings', 'Shift Calendar', { Value:'TRUE' }); w.change('Settings', 'Shift Reminder', { Value:'TRUE' });
  assert.deepEqual(w.triggers.map(t => [t.fn, t.hours]), [['timedRun_', 1]]);
  assert.equal(JSON.parse(w.props.PR_TIMED_JOBS)[w.triggers[0].id], 'shiftcal');
  w.change('Settings', 'Shift Calendar', { Value:'FALSE' }); assert.equal(w.triggers.length, 1, 'the reminder still needs it');
  w.change('Settings', 'Shift Reminder', { Value:'FALSE' }); assert.equal(w.triggers.length, 0);
});
T('shift calendars: each student gets their own invitation for a coming posted shift, naming nobody else, and a second run sends nothing', () => {
  const w = start(); w.sync();
  assert.deepEqual(w.guests(), [at(A), at(B)].sort());
  for (const e of Object.values(w.cal.items)) {
    assert.equal(e.attendees.length, 1); assert.equal(e.guestsCanSeeOtherGuests, false); assert.equal(e.start.dateTime.slice(0, 10), '2026-10-16'); assert.deepEqual(e.reminders, { useDefault:false, overrides:[] });
    const other = w.read('Students').find(s => at(s['Student Key']) === (e.attendees[0].email === at(A) ? at(B) : at(A)));
    assert.ok(!(e.summary + e.description).includes(other['Scheduling Name']));
  }
  w.sync(); assert.deepEqual(w.cal.calls, []);
  assert.ok(!/@/.test(JSON.stringify(w.gas.apiShiftCalState())), 'no address reaches the page');
});
T('shift calendars: turned on part-way through a month, only shifts still to come go out, never one that is over or under way', () => {
  const w = start({ more:db => {
    db.Shifts.push(SHIFT(4, 'EV0017')); db.Assignments.push(PUT(4, 'SH4', db.Assignments[0]['Role Key'], A), PUT(5, 'SH1', db.Assignments[0]['Role Key'], A));
    db.Publications.push(Object.assign({}, db.Publications[0], { 'Publication Key':'PB2', Month:'2026-08' }));  // the August shift is posted too, so only its date keeps it out
  } });
  const days = () => Object.values(w.cal.items).map(e => e.start.dateTime.slice(0, 10));
  w.now = '2026-10-16T20:00:00'; w.sync();  // October 9 is over, October 16 is under way
  assert.deepEqual(days(), ['2026-10-28']); w.sync(); assert.deepEqual(w.cal.calls, []);
  const all = start({ more:db => db.Assignments.push(PUT(5, 'SH1', db.Assignments[0]['Role Key'], A)) }); all.sync(); assert.equal(all.cal.n, 3, 'before they start, both October games go out');
});
T('shift calendars: a month you haven’t posted stays off them', () => { const w = start({ unposted:true }); w.sync(); assert.equal(w.cal.n, 0); });
T('shift calendars: a new time moves the same event, a swap touches only those two students, and a cancelled shift goes away', () => {
  const w = start(); w.sync(); const ids = Object.keys(w.cal.items);
  w.change('Events', 'EV0015', { 'Event Start':'18:00', 'Event End':'21:00' }); w.sync();
  assert.deepEqual(w.cal.calls, ['patch', 'patch']); assert.deepEqual(Object.keys(w.cal.items), ids); assert.equal(w.guests().length, 2);
  const other = w.read('Students').filter(s => (s.Status || 'Active') === 'Active')[2]['Student Key'];
  w.change('Assignments', 'AS2', { 'Student Key':other }); w.sync();
  assert.deepEqual(w.cal.calls, ['remove', 'insert']); assert.deepEqual(w.guests(), [at(A), at(other)].sort());
  w.change('Shifts', 'SH2', { Cancelled:true }); w.sync(); assert.deepEqual(w.cal.calls, ['remove', 'remove']); assert.deepEqual(w.guests(), []);
});
T('shift calendars: a changed address gets a new invitation, and a student who leaves loses theirs', () => {
  const w = start(); w.sync();
  w.change('Students', A, { 'Student Email':'new@school.example.invalid' }); w.change('Students', B, { Status:'Inactive' }); w.sync();
  assert.deepEqual(w.guests(), ['new@school.example.invalid']);
});
T('shift calendars: a shift that started, or belongs to another school year, is left alone', () => {
  const w = start(); w.sync(); const [x] = Object.values(w.cal.items);
  w.cal.items.old = Object.assign(clone(x), { id:'old', extendedProperties:{ private:{ prApp:'shift', prKey:'SH9|' + A, prYear:'2025-2026', prHash:'x' } } });
  w.now = '2026-10-16T20:00:00'; w.sync(); assert.deepEqual(w.cal.calls, []);
});
T('shift calendars: a run Google stops part-way is finished by the next, with nothing twice', () => {
  const w = start(); let n = 0; w.cal.fail = () => { if (n++) throw new Error('Calendar usage limits exceeded: rate limit for ' + at(B)); };
  const r = w.sync(); assert.equal(r.added, 1); assert.equal(r.left, 1); assert.ok(!/@/.test(r.message)); assert.equal(JSON.parse(w.props.PR_SHIFTCAL_LAST).ok, false);
  w.cal.fail = null; w.sync(); assert.deepEqual(w.cal.calls, ['insert']); assert.equal(w.guests().length, 2);
});
T('shift calendars: every page of Google’s list is read, so nobody is invited twice', () => { const w = start(); w.sync(); w.cal.page = 1; w.sync(); assert.deepEqual(w.cal.calls, []); });
// Independent games: one on October 20 held by A, one on October 6 that is over, both offered
const films = db => {
  db['Event Types'].push(Object.assign({}, db['Event Types'].find(t => t['Event Type'] === 'Football'), { 'Event Type':'Indy test', 'Staffing Mode':'Independent', 'Work Before (min)':60, 'Work After (min)':30 }));
  const game = (n, day) => Object.assign({}, db.Events.find(e => e['Event Key'] === 'EV0015'), { 'Event Key':'EV090' + n, 'Event Name':'Indy game ' + n, 'Event Type':'Indy test', 'Event Date':day, 'Event Start':'18:00', 'Event End':'20:00', Offered:true });
  db.Events.push(game(1, '2026-10-20'), game(2, '2026-10-06')); db.Shifts = []; db.Assignments = []; db.Publications = [];
  db.Signups = [1, 2].map(n => ({ 'Signup Key':'SU000' + n, 'School Year':'2026-2027', 'Event Key':'EV090' + n, 'Student Key':A, Name:'A', From:'2026-09-20T09:00', To:'', 'Game At':'', Replaces:'', Confirmed:'', 'Leaving Class':'', Notes:'' }));
};
const only = w => { const l = Object.values(w.cal.items); assert.equal(l.length, 1); return l[0]; };
T('filmers on calendars: only a coming game goes out, to whoever signed up, for the planned arrival and finish; the day-before email leaves filmers out', () => {
  const w = start({ more:films }); w.sync(); const e = only(w);
  assert.equal(e.start.dateTime, '2026-10-20T17:00:00'); assert.equal(e.end.dateTime, '2026-10-20T20:30:00'); assert.deepEqual(w.guests(), [at(A)]); assert.match(e.summary, /Filming · Indy game 1/);
  w.sync(); assert.deepEqual(w.cal.calls, []);
  w.now = '2026-10-19T17:00:00'; w.gas.shiftRemindSend_(); assert.equal(w.mail.length, 0);
});
T('filmers on calendars: a new time moves it; no start time, a cancelled game or one not offered takes it off', () => {
  for (const patch of [{ 'Event Start':'', 'Event End':'' }, { Cancelled:true }, { Offered:false }]) {
    const w = start({ more:films }); w.sync(); w.change('Events', 'EV0901', { 'Event Start':'19:00', 'Event End':'21:00' }); w.sync(); assert.deepEqual(w.cal.calls, ['patch']); assert.equal(only(w).start.dateTime, '2026-10-20T18:00:00');
    w.change('Events', 'EV0901', patch); w.sync(); assert.deepEqual(w.cal.calls, ['remove'], JSON.stringify(patch));
  }
});
T('filmers on calendars: a substitute gets the game only once you confirm them; until then it stays with the first student', () => {
  const w = start({ more:db => { films(db); db.Signups[0].To = '2026-10-08T09:00'; db.Signups.push(Object.assign({}, db.Signups[0], { 'Signup Key':'SU0003', 'Student Key':B, Name:'B', From:'2026-10-08T09:00', To:'', Replaces:'SU0001' })); } });
  w.sync(); assert.deepEqual(w.guests(), [at(A)]);
  w.change('Signups', 'SU0003', { Confirmed:true }); w.sync(); assert.deepEqual(w.guests(), [at(B)]); assert.deepEqual(w.cal.calls, ['remove', 'insert']);
});
T('calendars: a game or shift moved earlier, so it is under way by the next run, gets its new time instead of a cancellation', () => {
  const w = start({ more:films }); w.sync(); w.now = '2026-10-20T16:30:00'; w.change('Events', 'EV0901', { 'Event Start':'17:15', 'Event End':'20:00' }); w.sync();
  assert.deepEqual(w.cal.calls, ['patch']); assert.equal(only(w).start.dateTime, '2026-10-20T16:15:00'); w.sync(); assert.deepEqual(w.cal.calls, []);
  const c = start(); c.sync(); c.now = '2026-10-16T16:00:00'; c.change('Events', 'EV0015', { 'Event Start':'18:00', 'Event End':'21:00' }); c.sync();
  assert.deepEqual(c.cal.calls, ['patch', 'patch']); assert.equal(c.guests().length, 2); c.sync(); assert.deepEqual(c.cal.calls, []);
});
T('calendars: games that stay don’t hide a wipe of the crew shifts', () => {
  const more = db => {
    const crew = [db.Shifts, db.Assignments, db.Publications]; films(db); [db.Shifts, db.Assignments, db.Publications] = crew;
    for (let i = 10; i < 30; i++) { db.Events.push(Object.assign({}, db.Events.find(e => e['Event Key'] === 'EV0901'), { 'Event Key':'EV09' + i })); db.Signups.push(Object.assign({}, db.Signups[0], { 'Signup Key':'SU00' + i, 'Event Key':'EV09' + i })); }
  };
  const w = start({ more }); w.sync(); assert.equal(w.guests().length, 23);  // 2 on a crew shift, 21 games
  const x = Object.values(w.cal.items).find(e => /^SH2/.test(e.extendedProperties.private.prKey));
  for (let i = 0; i < 20; i++) w.cal.items['x' + i] = Object.assign(clone(x), { id:'x' + i, extendedProperties:{ private:{ prApp:'shift', prKey:'GONE' + i + '|' + A, prYear:'2026-2027', prHash:'x' } } });
  assert.throws(() => w.sync(), /waits for you/); assert.deepEqual(w.cal.calls, []);  // 20 of 43 in all, but 20 of the 22 crew ones
});
T('filmers on calendars: a name that isn’t a student gets nothing, and an emptied tab cancels nothing', () => {
  const w = start({ more:db => { films(db); db.Signups[0]['Student Key'] = ''; } }); w.sync(); assert.equal(w.cal.n, 0);
  for (const tab of ['Signups', 'Events', 'Event Types']) { const x = start({ more:films }); x.sync(); x.tab(tab).rows.splice(1); assert.throws(() => x.sync(), /nothing was changed/, tab); assert.equal(x.guests().length, 1); }
});
T('shift calendars: an emptied schedule cancels nothing', () => {
  const w = start(); w.sync(); const M = C.buildModel(Object.assign({}, clone(require('./_shared.js').live), { Events:[], Shifts:[], Assignments:[] }), { year:'2026-2027', now:'2026-10-09T10:00' });
  const P = C.shiftCalPlan(M, [{ id:'a', cal:'primary', key:'SH2|' + A, year:'2026-2027', hash:'x', start:'2026-10-16T17:00', end:'2026-10-16T22:00', to:[at(A)] }], at);
  assert.equal(P.unread, true); assert.equal(P.remove.length, 0);
  for (const tab of ['Assignments', 'Students']) { const x = start(); x.sync(); x.tab(tab).rows.splice(1); x.cal.calls = []; assert.throws(() => x.gas.shiftCalSync_(), /nothing was changed/); assert.deepEqual(x.cal.calls, [], tab); }
});
T('shift calendars: taking most of a season off at once waits for you to press the button', () => {
  const w = start(); w.sync(); const [x] = Object.values(w.cal.items);
  for (let i = 0; i < 30; i++) w.cal.items['x' + i] = Object.assign(clone(x), { id:'x' + i, extendedProperties:{ private:{ prApp:'shift', prKey:'GONE' + i + '|' + A, prYear:'2026-2027', prHash:'x' } } });
  assert.throws(() => w.sync(), /waits for you/); assert.deepEqual(w.cal.calls, []);
  w.gas.apiShiftCal({ kind:'now' }); assert.equal(w.guests().length, 2);
});
T('shift calendars: your main calendar typed by its address is still one calendar', () => {
  const w = start(); w.sync(); w.save({ table:'Settings', key:'Shift Calendar ID', before:null, after:{ Setting:'Shift Calendar ID', Value:ME.toUpperCase(), Notes:'' } });
  w.sync(); w.sync(); assert.deepEqual(w.cal.calls, []); assert.equal(w.guests().length, 2); assert.deepEqual(JSON.parse(w.props.PR_SHIFTCAL_CALS), ['primary']);
});
T('shift calendars: an old calendar that shuts the app out doesn’t stop the one in use, and a finished one is forgotten', () => {
  const w = start(); w.props.PR_SHIFTCAL_CALS = '["old@group.example.invalid"]'; w.cal.shut = 'old@group.example.invalid';
  assert.match(w.sync().message, /no longer lets the app in/); assert.equal(w.guests().length, 2);
  w.cal.shut = ''; w.sync(); assert.deepEqual(JSON.parse(w.props.PR_SHIFTCAL_CALS), ['primary']);
});
T('shift calendars: a run that read Settings before you turned it on never takes the hourly run away', () => {
  const w = start(); w.change('Settings', 'Shift Calendar', { Value:'TRUE' }); w.gas.shiftCalSchedule_({ 'Shift Reminder':'TRUE' });
  w.gas.shiftCalMend_(); assert.equal(w.triggers.length, 1);
});
T('shift calendars: while you are working in the app the hourly run waits, but not all day', () => {
  const w = start(); w.change('Settings', 'Shift Reminder', { Value:'FALSE' });
  w.now = '2026-10-09T11:00:00'; w.gas.shiftCalRun_(); assert.deepEqual(w.cal.calls, [], 'the first run waits too');
  w.now = '2026-10-09T13:00:00'; w.gas.shiftCalRun_(); assert.deepEqual(w.cal.calls, []);
  w.now = '2026-10-09T14:05:00'; w.gas.shiftCalRun_(); assert.deepEqual(w.cal.calls, ['insert', 'insert']);
  w.change('Shifts', 'SH2', { Cancelled:true }); w.cal.calls = []; w.now = '2026-10-09T15:05:00'; w.gas.shiftCalRun_(); assert.deepEqual(w.cal.calls, []);
  w.ms += 11 * 60000; w.now = '2026-10-09T15:16:00'; w.gas.shiftCalRun_(); assert.deepEqual(w.cal.calls, ['remove', 'remove']);
});
T('shift calendars: two runs at once: the second leaves it to the first', () => {
  const w = start(); w.props.PR_SHIFTCAL_BUSY = String(w.ms); assert.equal(w.sync().busy, true); assert.equal(w.cal.n, 0);
});
T('shift calendars: another Calendar ID takes new invitations, keeps the old ones in step, and a wrong one says so', () => {
  const w = start(); w.sync(); w.change('Settings', 'Shift Calendar', { Value:'TRUE' });
  const set = v => { const r = w.read('Settings').find(x => x.Setting === 'Shift Calendar ID'); w.save({ table:'Settings', key:'Shift Calendar ID', before:r || null, after:{ Setting:'Shift Calendar ID', Value:v, Notes:'' } }); };
  set('team@group.example.invalid'); w.sync(); assert.deepEqual(w.cal.calls, []);
  w.change('Shifts', 'SH2', { Cancelled:true }); w.sync(); assert.deepEqual(w.cal.calls, ['remove', 'remove']);
  w.cal.missing = 'team@group.example.invalid'; assert.throws(() => w.sync(), e => /can’t find the calendar/.test(e.message));
});
T('shift calendars: the test reaches only you, moves, and goes; a sync leaves it alone', () => {
  const w = start({ set:{ 'Shift Calendar':'FALSE', 'Shift Reminder':'FALSE' } }); w.cal.calls = [];
  w.gas.apiShiftCal({ kind:'test' }); assert.deepEqual(w.guests(), [ME]); assert.deepEqual(w.mail.map(m => [m.to, m.bcc, m.cc]), [[ME, undefined, undefined]]);
  const t = () => Object.values(w.cal.items)[0], was = t().start.dateTime; assert.match(t().summary, /^\[Test\]/);
  w.gas.apiShiftCal({ kind:'test' }); assert.equal(Object.keys(w.cal.items).length, 1, 'one test at a time');
  w.gas.apiShiftCal({ kind:'testMove' }); assert.equal(C.dtMin(t().start.dateTime.slice(0, 16)) - C.dtMin(was.slice(0, 16)), 60);
  w.change('Settings', 'Shift Calendar', { Value:'TRUE' }); w.sync(); assert.equal(w.guests().filter(g => g === ME).length, 1);
  w.gas.apiShiftCal({ kind:'testRemove' }); assert.ok(!w.guests().includes(ME));
});
T('shift calendars: with nothing on the schedule the test is a made-up shift', () => {
  const w = start(); w.now = '2027-05-20T10:00:00'; assert.match(w.gas.apiShiftCal({ kind:'test' }).message, /only/); assert.deepEqual(w.guests(), [ME]);
});
T('shift calendars: taking them all off works only once it is off', () => {
  const w = start(); w.sync(); assert.throws(() => w.gas.apiShiftCal({ kind:'clear' }), /Turn off/); assert.equal(w.guests().length, 2);
  w.change('Settings', 'Shift Calendar', { Value:'FALSE' }); w.gas.apiShiftCal({ kind:'clear' }); assert.equal(w.guests().length, 0);
});
T('day-before reminder: from its hour on, one email to each student at their school address, once, and a late addition still gets one', () => {
  const w = start(); w.now = '2026-10-15T15:30:00'; w.gas.shiftRemindSend_(); assert.equal(w.mail.length, 0);
  w.now = '2026-10-15T16:20:00'; w.gas.shiftRemindSend_(); w.gas.shiftRemindSend_();
  assert.deepEqual(w.mail.map(m => m.to).sort(), [at(A), at(B)].sort()); assert.ok(w.mail.every(m => !m.bcc && !m.cc && /tomorrow, Fri Oct 16/.test(m.subject)));
  const other = w.read('Students').filter(s => (s.Status || 'Active') === 'Active')[2]['Student Key'];
  w.change('Assignments', 'AS2', { 'Student Key':other }); w.now = '2026-10-15T18:20:00'; w.gas.shiftRemindSend_();
  assert.equal(w.mail.length, 3); assert.equal(w.mail[2].to, at(other));
  w.now = '2026-10-16T16:20:00'; w.gas.shiftRemindSend_(); assert.equal(w.mail.length, 3); assert.equal(w.held, 0);
});
T('day-before reminder: one that fails goes again next hour, alone; without enough of Google’s limit left nobody gets one', () => {
  const w = start(); w.now = '2026-10-15T16:20:00'; w.quota = 1; assert.throws(() => w.gas.shiftRemindSend_(), /daily email limit/); assert.equal(w.mail.length, 0);
  w.quota = 1500; let n = 0; w.failMail = () => { if (n++ === 0) throw new Error('Service unavailable'); };
  w.gas.shiftRemindSend_(); assert.equal(w.mail.length, 1); w.failMail = null; w.gas.shiftRemindSend_(); assert.equal(new Set(w.mail.map(m => m.to)).size, 2); assert.equal(w.mail.length, 2);
});
T('day-before reminder: a run cut off part-way goes on with the rest, and saving works while it sends', () => {
  const w = start(); w.now = '2026-10-15T21:20:00'; w.change('Settings', 'Shift Calendar', { Value:'FALSE' });
  w.failMail = (m, n) => { assert.equal(w.held, 0, 'the lock is free while mail goes out'); if (n === 1) { w.ms += 10 * 60000; throw Object.assign(new Error('cut'), {}); } };
  w.gas.shiftRemindSend_(); assert.equal(w.mail.length, 1); assert.equal(JSON.parse(w.props.PR_SHIFTREMIND_SENT).keys.length, 1);
  w.failMail = null; w.now = '2026-10-15T22:20:00'; w.gas.shiftRemindSend_(); assert.equal(new Set(w.mail.map(m => m.to)).size, 2); assert.equal(w.mail.length, 2);
});
T('day-before reminder: when the only students working have no school email, Settings says so', () => {
  const w = start(); [A, B].forEach(k => w.change('Students', k, { 'Student Email':'' })); w.now = '2026-10-15T16:20:00'; w.gas.shiftRemindSend_();
  assert.equal(w.mail.length, 0); assert.match(JSON.parse(w.props.PR_SHIFTREMIND_LAST).message, /2 with no school email/); assert.equal(w.gas.apiShiftCalState().noMail, 2);
});
T('shift calendars: the Calendar ID never leaves this workbook, and turning it on by import is named as an email change', () => {
  assert.equal(C.settingPart('Shift Calendar ID'), ''); assert.equal(C.settingPart('Shift Calendar'), 'sched');
});
