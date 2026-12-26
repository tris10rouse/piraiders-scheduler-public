'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const NOW = '2026-12-01T09:00';
const row = (key, school, more) => Object.assign(C.schoolRow({ key, school, notes:'New this year', now:NOW }), more);
const names = list => list.map(s => s.name);
const model = (rows, away = []) => C.buildModel({
  Schools: rows,
  'Event Types': [{ 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' }],
  Events: away.map((a, i) => ({ 'Event Key':'E' + i, 'School Year':'2026-2027', 'Event Date':'2026-12-1' + i, 'Event Type':'Football', 'Away School':a })),
  Settings: [{ Setting:'Active School Year', Value:'2026-2027' }]
}, { now:NOW, year:'2026-2027' });

test('events already on the Schools tab are set aside, and real schools stay', () => {
  const M = model([row('S1', 'Alumni Game'), row('S2', 'Example Relays'), row('S3', 'Sample High'), row('S4', 'Classic Academy', { Mascot:'Cubs' }), row('S5', 'Fiction Invitational')]);
  assert.deepEqual(names(M.schools), ['Sample High', 'Classic Academy']);
  assert.deepEqual(names(M.schoolsAside), ['Alumni Game', 'Example Relays', 'Fiction Invitational']);
  assert.ok(M.schoolByKey.S1, 'its row can still be found, to bring it back');
});
test('other event words a schedule uses are set aside too', () => {
  const events = ['SHS Round-Robin', 'Example Round Robin', 'Fiction Shootout', 'Sample Tip-Off', 'Home Triangular'], real = ['Robinson', 'Round Rock', 'Triangle Prep'];
  const M = model(events.concat(real).map((n, i) => row('S' + i, n)));
  assert.deepEqual(names(M.schoolsAside), events);
  assert.deepEqual(names(M.schools), real);
});
test('a set-aside event is off the print, Needs work and every logo search', () => {
  const linked = JSON.stringify({ s:'low', cand:'aaaaaaaaaaa1', year:'2025-2026', at:'2025-09-01T02:00', run:'LFN1' });
  const rows = [row('S1', 'Alumni Game'), row('S2', 'Example Meet', { 'Logo Drive ID':'aaaaaaaaaaa1', 'Logo Check':linked }), row('S3', 'Sample High')], M = model(rows);
  assert.deepEqual(names(C.schoolPrint(M).missing), ['Sample High']);
  C.schoolNeedsWork(M).groups.forEach(g => assert.ok(g.schools.every(s => s.key === 'S3'), g.id));
  const raw = { schools:C.schoolList({ Schools:rows }), year:'2026-2027' };  // what the overnight run reads
  assert.deepEqual(names(C.logoFindDue(raw, { again:true })), ['Sample High']);
  assert.deepEqual(C.logoHuntDue(raw, NOW), []);
  assert.deepEqual(C.logoRefreshDue(raw, '2026-2027'), []);
});
test('your answer wins both ways and keeps the rest of the note', () => {
  const back = C.schoolAnswerNotes('New this year', true);
  assert.equal(back, 'Is a school. New this year');
  assert.equal(C.schoolAnswerNotes(back, false), 'Not a school. New this year');
  const M = model([row('S1', 'Alumni Game', { Notes:back }), row('S2', 'Senior Night', { Notes:'Not a school', Mascot:'Owls' })]);
  assert.deepEqual(names(M.schools), ['Alumni Game']);
  assert.deepEqual(names(M.schoolsAside), ['Senior Night']);
});
test('an event taken off the list is never offered again from the schedule, and one brought back counts as a team', () => {
  const games = ['Senior Night', 'Alumni Game', 'Tourney Prep', 'Fiction Prep'];
  const M = model([row('S1', 'Senior Night', { Notes:'Not a school' }), row('S2', 'Alumni Game'), row('S3', 'Tourney Prep', { Notes:'Is a school' })], games);
  assert.equal(M.events.length, 4);
  assert.deepEqual(names(C.schoolsNew(M)), ['Fiction Prep']);
  assert.deepEqual(C.schoolsThisSeason(M), { S3:1 });
});
test('pasting a set-aside name brings its row back instead of adding a second one', () => {
  const [r] = C.schoolPastePlan(model([row('S1', 'Alumni Game')]), 'Alumni Game, Cubs, ALU');
  assert.equal(r.kind, 'change'); assert.equal(r.key, 'S1');
  assert.equal(r.patch.Notes, 'Is a school. New this year');
});
