'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Core = require('../src/core');
const schema = require('../schema.json');
function sample() {
  const window = {};
  vm.runInNewContext(fs.readFileSync('src/demo-data.js', 'utf8'), {window});
  return structuredClone(window.DEMO_DB);
}
test('synthetic tables match the schema and form a usable schedule', () => {
  const db = sample();
  assert.deepEqual(Object.keys(db).sort(), schema.tables.map(t => t.name).sort());
  const model = Core.buildModel(db);
  assert.deepEqual(model.issues, []);
  assert.equal(model.students.length, 24);
  assert.equal(model.events.length, 6);
  assert.equal(model.shifts.length, 6);
  assert.ok(model.eventByKey[db.Shifts[0]['Event Key']]);
  assert.equal(model.year, db.Events[0]['School Year']);
});
test('the fictional roster has distinct keys and no personal identifiers', () => {
  const db = sample();
  assert.equal(new Set(db.Students.map(s => s['Scheduling Name'])).size, 24);
  assert.equal(new Set(db.Students.map(s => s['Student Key'])).size, 24);
  assert.equal(new Set(db.Students.map(s => s['School'])).size, 2);
  for (const s of db.Students) assert.match(s['Student Key'], /^DEMO\d+$/);
  for (const s of db.Students) for (const k of ['Phone','Student Email','Personal Email','District Student ID','Employee Number'])
    assert.ok(!s[k]);
  assert.equal(db.Contacts.length, 0);
  assert.ok(db.Availability.every(row => !row.Email));
  assert.ok(!fs.existsSync('src/demo-real.js'));
  assert.ok(!fs.existsSync('data'));
});
test('the sample has staffed events, shifts to fill, attendance and mixed responses', () => {
  const db = sample(), m = Core.buildModel(db);
  assert.equal(db.Attendance.length, 12);
  assert.equal(db.Assignments.length, 21);
  assert.ok(db.Skills.length >= db.Students.length);
  assert.equal(db.Assignments.filter(a => a['Shift Key'] === 'SHIFT1').length, 0);
  for (const a of db.Assignments) {
    const who = a['Student Key'], shift = a['Shift Key'];
    assert.ok(m.studentByKey[who] && m.shiftByKey[shift] && m.roleByKey[a['Role Key']]);
    assert.equal(Core.availability(m, who, shift).code, 'A');
  }
  for (const a of db.Attendance)
    assert.ok(db.Assignments.some(b => b['Student Key'] === a['Student Key'] && b['Shift Key'] === a['Shift Key']));
  assert.deepEqual(new Set(db.Students.map(s => Core.availability(m, s['Student Key'], 'SHIFT4').code)),
    new Set(['A','N','R']));
});
test('the built browser preview carries only the synthetic seed', () => {
  const html = fs.readFileSync('dist/test.html','utf8');
  assert.match(html, /sample-season-2/);
  assert.doesNotMatch(html, /window\.DEMO_REAL_DB\s*=[^=]/);
  assert.doesNotMatch(html, /https:\/\/(?:docs|drive)\.google\.com\/[^\s'"]*\/(?:folders|d)\/[a-zA-Z0-9_-]{24,}/);
});

function assign(db, student) {
  db.Assignments.push({
    'Assignment Key': 'ROLE-' + student, 'School Year': '2026-2027',
    'Shift Key': 'SHIFT1', 'Role Key': 'CAM', 'Student Key': student, Status: 'Scheduled'
  });
}
test('a shift belongs to the assigned student and conflicts on a second camera assignment', () => {
  const db = sample();
  assign(db, 'DEMO1');
  const model = Core.buildModel(db);
  assert.ok(Core.shiftsOfStudent(model, 'DEMO1').some(s => s.key === 'SHIFT1'));
  assert.ok(!Core.shiftsOfStudent(model, 'DEMO2').some(s => s.key === 'SHIFT1'));
  assert.deepEqual(model.issues, []);
  assign(db, 'DEMO2');
  assert.ok(Core.buildModel(db).issues.some(i => i.level === 'error' && /Two students/.test(i.text)));
});
test('an active override supersedes a form answer and flags the affected assignment', () => {
  const db = sample();
  assign(db, 'DEMO1');
  const who = {'Shift Key': 'SHIFT1', 'Student Key': 'DEMO1'};
  db.Availability.push({...who, Answer: 'Available'});
  assert.equal(Core.availability(Core.buildModel(db), 'DEMO1', 'SHIFT1').code, 'A');
  db['Availability Overrides'].push({...who, Answer: 'Not Available', Status: 'Active'});
  const m = Core.buildModel(db);
  assert.equal(Core.availability(m, 'DEMO1', 'SHIFT1').source, 'override');
  assert.ok(Core.conflicts(m).some(c => c.kind === 'unavailable' && c.student === 'DEMO1'));
});
