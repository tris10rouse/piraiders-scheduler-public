/* Auto-fill, shift conflicts and hours, on the preview's made-up crew: six positions, 24 students and one Practice type. */
'use strict';
const { C, T, assert, clone, demo } = require('./_shared.js');
const NOW = '2026-09-17T10:00', DAY = '2026-09-18';  // SHIFT1: Friday, 17:00 to 18:00, nobody on it yet
const model = edit => { const db = clone(demo); if (edit) edit(db); return C.buildModel(db, { now:NOW }); };
const put = (db, shift, student, role = 'CAM') => db.Assignments.push({ 'Assignment Key':[shift, student, role].join('-'), 'School Year':'2026-2027', 'Shift Key':shift, 'Role Key':role, 'Student Key':student, Status:'Scheduled' });
const says = (db, shift, student, Answer) => { db.Availability = db.Availability.filter(a => !(a['Shift Key'] === shift && a['Student Key'] === student)); if (Answer) db.Availability.push({ 'Shift Key':shift, 'School Year':'2026-2027', 'Student Key':student, Answer, 'Response At':'2026-09-01T12:00' }); };
// a second shift on SHIFT1's day
const second = (db, start, end, venue = 'Studio B') => { db.Events.push({ 'Event Key':'EX', 'School Year':'2026-2027', 'Event Date':DAY, 'Event Name':'Second practice', 'Event Type':'Practice', Venue:venue, 'Event Start':start, 'Event End':end }); db.Shifts.push({ 'Shift Key':'SHX', 'Event Key':'EX', 'Shift Name':'Broadcast', Timing:'Event' }); };
const everyone = (db, shift, yes) => db.Students.forEach(s => says(db, shift, s['Student Key'], yes.includes(s['Student Key']) ? 'Available' : 'Not Available'));
const TEN = Array.from({ length:10 }, (_, i) => 'DEMO' + (i + 1));
const fill = (M, keys, o) => C.autoFill(M, keys.map(k => M.shiftByKey[k]), Object.assign({ respectSkills:false }, o));
const kinds = M => C.conflicts(M).map(c => c.kind + ' ' + c.student);

T('auto-fill: only students who said yes are picked, each once, and the schedule itself isn’t changed', () => {
  const M = model(db => everyone(db, 'SHIFT1', TEN)), before = clone(M.db), out = fill(M, ['SHIFT1']);
  assert.equal(out.picks.length, 6); assert.deepEqual(out.picks.map(p => p.role).sort(), ['AUD', 'CAM', 'DIR', 'GFX', 'PRO', 'RPL']);
  assert.equal(new Set(out.picks.map(p => p.student)).size, 6); assert.ok(out.picks.every(p => TEN.includes(p.student))); assert.deepEqual(clone(M.db), before);
});
T('auto-fill: too few people leaves the seats open and says so, never a no', () => {
  const out = fill(model(db => everyone(db, 'SHIFT1', ['DEMO1', 'DEMO2'])), ['SHIFT1']);
  assert.deepEqual(out.picks.map(p => p.student).sort(), ['DEMO1', 'DEMO2']); assert.equal(out.short.length, 4);
});
T('auto-fill: a seat already filled is kept', () => {
  const out = fill(model(db => { everyone(db, 'SHIFT1', TEN); put(db, 'SHIFT1', 'DEMO3', 'DIR'); }), ['SHIFT1']);
  assert.equal(out.picks.length, 5); assert.ok(!out.picks.some(p => p.role === 'DIR' || p.student === 'DEMO3'));
});
T('auto-fill: nobody lands on two overlapping shifts, in one run or beside suggestions still waiting', () => {
  const M = model(db => { second(db, '17:30', '18:30'); everyone(db, 'SHIFT1', TEN); everyone(db, 'SHX', TEN); });
  const both = fill(M, ['SHIFT1', 'SHX']).picks; assert.equal(both.length, 10); assert.equal(new Set(both.map(p => p.student)).size, 10);
  const first = fill(M, ['SHIFT1']).picks, next = fill(M, ['SHX'], { pending:first }).picks;
  assert.equal(next.length, 4); assert.ok(!next.some(p => first.some(q => q.student === p.student)));
});
T('auto-fill: the daily hours cap holds', () => {
  const edit = cap => db => { second(db, '19:00', '21:00'); everyone(db, 'SHX', ['DEMO1']); put(db, 'SHIFT1', 'DEMO1'); db.Students[0]['Doubles OK'] = 'Yes'; if (cap) db.Settings.push({ Setting:'Daily Hours Cap', Value:cap }); };
  assert.equal(fill(model(edit('')), ['SHX']).picks.length, 1); assert.equal(fill(model(edit('2')), ['SHX']).picks.length, 0);
});
T('auto-fill: of two students who fit, the one with fewer hours goes first', () => {
  const pick = busy => fill(model(db => { everyone(db, 'SHIFT1', ['DEMO1', 'DEMO2']); db.Assignments = []; db.Attendance = []; db.Skills = []; ['SHIFT2', 'SHIFT3', 'SHIFT4'].forEach(s => put(db, s, busy)); ['CAM', 'DIR', 'AUD', 'GFX', 'RPL', 'PRO'].slice(1).forEach((r, i) => put(db, 'SHIFT1', 'DEMO' + (10 + i), r)); }), ['SHIFT1'], { workedHours:false }).picks.map(p => p.student);
  assert.deepEqual(pick('DEMO1'), ['DEMO2']); assert.deepEqual(pick('DEMO2'), ['DEMO1']);
});

T('conflicts: overlapping shifts, a no and no answer are flagged; a cancelled shift is not', () => {
  const edit = db => { second(db, '17:30', '18:30'); ['SHIFT1', 'SHX'].forEach(s => { put(db, s, 'DEMO1'); says(db, s, 'DEMO1', 'Available'); }); put(db, 'SHIFT1', 'DEMO2', 'DIR'); says(db, 'SHIFT1', 'DEMO2', 'Not Available'); put(db, 'SHIFT1', 'DEMO3', 'AUD'); says(db, 'SHIFT1', 'DEMO3', ''); };
  const got = kinds(model(edit)); for (const k of ['overlap DEMO1', 'unavailable DEMO2', 'noresponse DEMO3']) assert.ok(got.includes(k), k);
  const off = kinds(model(db => { edit(db); db.Shifts.find(s => s['Shift Key'] === 'SHIFT1').Cancelled = true; })); assert.ok(!off.some(k => /DEMO[123]$/.test(k)), String(off));
});
T('conflicts: shifts that only touch at the end are not an overlap, and a long day over the cap is flagged', () => {
  const edit = cap => db => { second(db, '18:00', '20:00', 'Studio A'); ['SHIFT1', 'SHX'].forEach(s => { put(db, s, 'DEMO1'); says(db, s, 'DEMO1', 'Available'); }); db.Settings.push({ Setting:'Daily Hours Cap', Value:cap }); };
  assert.ok(!kinds(model(edit('3'))).some(k => /^(overlap|daycap) DEMO1$/.test(k))); assert.ok(kinds(model(edit('2'))).includes('daycap DEMO1'));
});
T('hours: absences credit nothing, an unmarked shift is counted as not recorded, and a cancelled one as nothing', () => {
  const M = model(db => { db.Assignments = []; db.Attendance = []; db.Events.find(e => e['Event Key'] === db.Shifts.find(s => s['Shift Key'] === 'SHIFT2')['Event Key'])['Event Date'] = '2026-09-04';
    ['DEMO1', 'DEMO2', 'DEMO3'].forEach((s, i) => put(db, 'SHIFT2', s, ['CAM', 'DIR', 'AUD'][i])); put(db, 'SHIFT1', 'DEMO1');
    const mark = (s, o) => db.Attendance.push(Object.assign({ 'Shift Key':'SHIFT2', 'School Year':'2026-2027', 'Student Key':s, 'Recorded At':'2026-09-04T20:00' }, o)); mark('DEMO1', { Status:'Present', 'Hours Credited':0.5 }); mark('DEMO2', { Status:'Absent', 'Hours Credited':1 }); });
  const row = k => C.hoursReport(M, '2026-09').find(r => r.student === k), len = M.shiftByKey.SHIFT2.hours;
  assert.equal(row('DEMO1').credited, 0.5); assert.equal(row('DEMO1').scheduled, len + 1); assert.equal(row('DEMO1').scheduledPast, len);
  assert.equal(row('DEMO2').credited, 0); assert.equal(row('DEMO2').absences, 1); assert.equal(row('DEMO3').unrecorded, 1); assert.equal(row('DEMO3').credited, 0);
  const off = model(db => { put(db, 'SHIFT1', 'DEMO1'); db.Shifts.find(s => s['Shift Key'] === 'SHIFT1').Cancelled = true; }); assert.ok(!C.shiftsOfStudent(off, 'DEMO1').some(s => s.key === 'SHIFT1' && !s.cancelled));
});
