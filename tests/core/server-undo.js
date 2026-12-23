/* Changes with an Undo button, and updates that install themselves, on the server (_server.js): Undo puts back every cell, and a bad
 * update never takes the place of a good one. */
'use strict';
const { C, T, assert } = require('./_shared.js'), { world } = require('./_server.js');
const YEAR = '2026-2027', SKIP = ['Settings', 'Change Log', 'Imports'];
const data = w => w.cells().filter(([n]) => !SKIP.includes(n)).map(([n, rows]) => [n, rows.map(r => { const x = r.map(v => v === null || v === undefined ? '' : v); while (x.length && x[x.length - 1] === '') x.pop(); return JSON.stringify(x); }).filter(r => r !== '[]').sort()]);
const work = db => {
  const [a, b] = db.Students.map(s => s['Student Key']);
  Object.assign(db.Students[0], { Phone:'555-010-0101', 'Personal Email':'a@home.example.invalid' });
  db.Shifts = [{ 'Shift Key':'SH0001', 'Event Key':'EV0014', 'Shift Name':'Broadcast', Timing:'Event times' }, { 'Shift Key':'SH0002', 'Event Key':'EV0015', 'Shift Name':'Broadcast', Timing:'Event times' }];
  db.Assignments = [['AS1', 'SH0001', a], ['AS2', 'SH0001', b], ['AS3', 'SH0002', a]].map(([k, s, st]) => ({ 'Assignment Key':k, 'School Year':YEAR, 'Shift Key':s, 'Role Key':'CAM', 'Student Key':st, Status:'Scheduled' }));
};
T('merge or delete a student: the backup is saved first, nothing points at them after, and Undo puts back every row', () => {
  for (const del of [false, true]) {
    const w = world({ seed:work }), [a, b] = w.read('Students').map(s => s['Student Key']), before = data(w);
    w.gas.apiStudentChange(del ? { from:a, del:true } : { from:a, to:b });
    assert.equal(w.row('Students', a), undefined);
    for (const t of ['Assignments', 'Availability', 'Skills']) assert.ok(!w.read(t).some(r => r['Student Key'] === a), t);
    assert.equal(w.read('Assignments').some(r => r['Assignment Key'] === 'AS3' && r['Student Key'] === b), !del, 'a merge moves their work');
    w.gas.apiStudentUndo({}); assert.deepEqual(data(w), before, del ? 'delete' : 'merge');
    assert.throws(() => w.gas.apiStudentUndo({}), /no merge or delete to undo/);
  }
});
T('merge a student: when the backup can’t be saved, nothing changes', () => {
  const w = world({ seed:work }), [a, b] = w.read('Students').map(s => s['Student Key']), before = w.cells(), f = w.gas.backupsFolder_(true);
  f.createFile = () => { throw new Error('Storage quota exceeded'); };
  assert.throws(() => w.gas.apiStudentChange({ from:a, to:b }), /quota/); assert.deepEqual(w.cells(), before); assert.equal(w.held, 0);
});

const line = (name, emp, from, to, total) => name + ' ' + emp + ' ' + from + ' ' + to + ' False Approved ' + total + ' ' + total + ' 0:00 0:00';
T('Skyward hours: importing twice adds nothing, a changed week is updated, no employee number reaches the page, and Undo restores', () => {
  const w = world(), s = w.read('Students')[0], name = s['Last Name'] + ', ' + s['First Name'];
  const text = t => [line(name, '0012345', '9/6/2026', '9/12/2026', '5:30'), line(name, '0012345', '9/13/2026', '9/19/2026', t)].join('\n');
  const page = w.gas.apiHoursPreview({ text:text('4:00') }); assert.ok(!JSON.stringify(page).includes('0012345'));
  const out = w.gas.apiHoursImport({ text:text('4:00') }); assert.ok(!JSON.stringify(out).includes('0012345'));
  assert.deepEqual(w.read('Skyward Hours').map(r => +r.Total), [5.5, 4]); assert.equal(String(w.row('Students', s['Student Key'])['Employee Number']), '0012345');
  w.gas.apiHoursImport({ text:text('4:00') }); assert.equal(w.read('Skyward Hours').length, 2);
  w.now = '2026-10-09T10:05:00'; w.gas.apiHoursImport({ text:text('6:15') }); assert.deepEqual(w.read('Skyward Hours').map(r => +r.Total), [5.5, 6.25]);
  w.gas.apiHoursUndo({}); assert.deepEqual(w.read('Skyward Hours').map(r => +r.Total), [5.5, 4]);
});
T('Skyward hours: Undo after a first import takes the weeks and the employee number out again', () => {
  const w = world(), s = w.read('Students')[0], before = data(w);
  w.gas.apiHoursImport({ text:line(s['Last Name'] + ', ' + s['First Name'], '0012345', '9/6/2026', '9/12/2026', '5:30') });
  assert.equal(w.read('Skyward Hours').length, 1); w.gas.apiHoursUndo({}); assert.deepEqual(data(w), before);
});

/* ---- updates that install themselves: the starter's own steps are stood in for; versions are made up */
const updates = (w, versions, active) => {
  const u = { active, prev:'', tried:[], bad:[] }, id = v => 'zip-' + v;
  w.gas.updaterCheck = () => ({ active:{ id:id(u.active), version:u.active }, previous:u.prev ? { id:id(u.prev), version:u.prev } : null,
    releases:versions.map(v => ({ id:id(v), version:v, date:'2026-10-01', problems:[], active:v === u.active, previous:v === u.prev })) });
  w.gas.updaterInstall = x => { const v = x.slice(4); u.tried.push(v); if (u.bad.includes(v)) return { ok:false, message:'its test start failed' }; u.prev = u.active; u.active = v; return { ok:true, version:v }; };
  return u;
};
T('updates: the newest installs by itself; one that fails its test start is tried once, and the next newest goes in', () => {
  const w = world(), u = updates(w, ['2.300.2', '2.300.1', '2.300.0'], '2.300.0'); u.bad = ['2.300.2'];
  w.gas.autoUpdate_({ when:'hourly' }); w.gas.autoUpdate_({ when:'hourly' });
  assert.equal(u.active, '2.300.1'); assert.deepEqual(u.tried, ['2.300.2', '2.300.1']);
});
T('updates: after Roll back only something newer installs by itself, and never while the app is in use', () => {
  const w = world(), list = ['2.300.1', '2.300.0'], u = updates(w, list, '2.300.0');
  w.gas.noteActivity_(); w.gas.autoUpdate_({ when:'hourly' }); assert.equal(u.active, '2.300.0', 'someone has it open');
  w.ms += 31 * 60000; w.gas.autoUpdate_({ when:'hourly' }); assert.equal(u.active, '2.300.1');
  u.active = '2.300.0'; u.prev = '2.300.1'; w.gas.autoUpdate_({ when:'hourly' }); w.gas.autoUpdate_({ when:'start' }); assert.equal(u.active, '2.300.0', 'you went back on purpose');
  list.unshift('2.300.2'); w.gas.autoUpdate_({ when:'hourly' }); assert.equal(u.active, '2.300.2');
});
