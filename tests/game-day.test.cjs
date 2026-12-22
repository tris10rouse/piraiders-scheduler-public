'use strict';
// Game day (34-game-day.js): which event the page shows, which part of the night, what is left, the cue and last time's note.
const test = require('node:test'), assert = require('node:assert/strict');
const { C, demo, clone } = require('./core/_shared.js'), { gameNight } = require('./fixtures/game-day.cjs');
const at = (now, edit) => { const db = gameNight(demo); if (edit) edit(db); const M = C.buildModel(db, { year: '2026-2027', now }); return { M, ev: M.eventByKey.GAME1, sh: M.shiftByKey.GS1 }; };
const day = '2026-10-09T';

test('the night has four parts, from the crew’s call to the end of the last shift', () => {
  const { M, ev } = at(day + '12:00'), t = C.gameTimes(ev, day + '12:00');
  assert.equal(t.start, day + '19:00'); assert.ok(t.call < t.start && t.done > t.start, JSON.stringify(t));
  const p = now => C.gamePhase(ev, now);
  assert.deepEqual([p(day + '08:00'), p(t.call), p(t.start), p(t.done)], ['before', 'pre', 'live', 'after']);
  assert.equal(C.gameDays(M, day + '12:00').pick, 'GAME1');
});

test('an event with attendance missing stays on the page for 3 days, then the next one takes over', () => {
  const has = now => C.gameDays(at(now).M, now).list.map(x => x.ev.key);
  assert.equal(C.gameDays(at('2026-10-10T09:00').M, '2026-10-10T09:00').pick, 'GAME1');
  assert.ok(has('2026-10-12T09:00').includes('GAME1')); assert.ok(!has('2026-10-13T09:00').includes('GAME1'));
});

test('a cancelled event or one with no crew is never shown', () => {
  const x = at(day + '12:00', db => { db.Events.find(e => e['Event Key'] === 'GAME1').Cancelled = true; });
  assert.ok(!C.gameDays(x.M, day + '12:00').list.some(y => y.ev.key === 'GAME1'));
  const y = at(day + '12:00', db => { db.Shifts = db.Shifts.filter(s => s['Shift Key'] !== 'GS1'); });
  assert.ok(!C.gameDays(y.M, day + '12:00').list.some(z => z.ev.key === 'GAME1' && !z.ev.shifts.length));
});

test('what is left counts missing marks, guessed hours and gear, and reaches zero', () => {
  const now = '2026-10-10T09:00'; let x = at(now), L = C.gameLeft(x.M, x.ev, now);
  assert.deepEqual([L.att, L.gear, L.gearTotal, L.any], [5, 2, 2, true]);
  const mark = (s, i, m) => C.attendanceRow(null, s, 'DEMO' + i, '2026-2027', m, now);
  x = at(now, db => { const s = at(now).sh; db.Attendance = [1, 2, 3, 4, 5].map(i => mark(s, i, i === 5 ? 'Left early' : i === 4 ? 'Absent' : 'Present'));
    db['Item Log'] = [0, 1].map(i => ({ 'Log Key': 'L' + i, 'Item Key': 'GI' + i, Kind: 'Fine', Ref: 'GC:GAME1', At: now, Text: 'OK' })); });
  L = C.gameLeft(x.M, x.ev, now); assert.deepEqual([L.att, L.unsure, L.gear, L.people], [0, 1, 0, 4]);
  x.M.attendance['GS1|DEMO5']['Hours Credited'] = 2;
  L = C.gameLeft(x.M, x.ev, now); assert.equal(L.unsure, 0); assert.equal(L.any, false);
});

test('the cue follows the clock, a press holds, and the next clock time takes over again', () => {
  const { M, ev } = at(day + '18:40'), cur = (t, pos) => C.gameCues(M, ev, day + t, pos).cur;
  assert.deepEqual([cur('18:00'), cur('18:40'), cur('18:53'), cur('20:00')], [-1, 0, 1, 1]);
  const seg = C.gameCues(M, ev, day + '18:53').cues[3].seg;
  assert.equal(cur('20:00', { i: 3, seg, auto: 1 }), 3, 'pressed on past the last clock time');
  assert.equal(cur('18:45', { i: -1, seg: '', auto: 0 }), -1, 'Back before the first cue');
  assert.equal(cur('18:53', { i: 0, seg: 'Sponsor loop', auto: 0 }), 1, 'the anthem’s time came');
  assert.equal(cur('20:00', { i: 9, seg, auto: 1 }), 3, 'rows added above: found by its name');
});

test('media to load is one tick per button, and a tick here is the Media Router’s', () => {
  const now = day + '15:00'; let { M, ev } = at(now), m = C.gameMedia(M, ev, now);
  assert.deepEqual(m.items.map(x => [x.label, x.on]), [['Starting lineup', false], ['Welcome graphic', false]]); assert.equal(m.left, 2);
  ({ M, ev } = at(now, db => { db['Event Files'].find(f => f['File Key'] === 'GF-B0')['On Board'] = true; }));
  m = C.gameMedia(M, ev, now); assert.equal(m.left, 1); assert.equal(C.boardWork(M, ev).buttons.find(b => b.key === 'GF-B0').onBoard, true);
});

test('last time’s note comes from the last event of the same type only', () => {
  const { M, ev } = at(day + '12:00'), L = C.gameLastTime(M, ev);
  assert.equal(L.ev.key, 'GAME0'); assert.equal(L.notes.length, 1);
  assert.equal(C.gameLastTime(M, M.eventByKey.GAME0), null);
});

test('a setup the day before is a night of its own, then the page waits for the event; one under way beats one setting up', () => {
  const edit = db => { db.Shifts.push({ 'Shift Key': 'GS2', 'Event Key': 'GAME1', 'Shift Name': 'Setup', Timing: 'Custom', 'Custom Start': '2026-10-08T15:00', 'Custom End': '2026-10-08T17:00' }); };
  const x = at('2026-10-08T14:00', edit), s = x.M.shiftByKey.GS2; assert.deepEqual([s.start, s.end], ['2026-10-08T15:00', '2026-10-08T17:00']);
  const p = now => C.gamePhase(x.ev, now);
  assert.deepEqual([p('2026-10-08T14:00'), p('2026-10-08T16:00'), p('2026-10-08T20:00'), p('2026-10-09T02:00'), p(day + '17:00'), p(day + '20:00')], ['before', 'live', 'before', 'before', 'pre', 'live']);
  assert.equal(C.gameDays(x.M, '2026-10-08T16:00').hot, 'GAME1'); assert.equal(C.gameDays(x.M, '2026-10-08T20:00').hot, '');
});

test('a cue after midnight waits for its night', () => {
  const x = at(day + '19:30', db => { const f = db['Event Files'].find(r => r['File Key'] === 'GF-RD'), d = JSON.parse(f.Data); d.rows.push({ section: 'After', time: '12:15 AM', clock: '', seg: 'Teardown', display: '' }); f.Data = JSON.stringify(d); });
  assert.equal(C.gameCues(x.M, x.ev, day + '19:30').cur, 1); assert.equal(C.gameCues(x.M, x.ev, '2026-10-10T00:20').cur, 5);
});

test('someone who helped without a seat is in the crew, the hours and the total', () => {
  const now = '2026-10-10T09:00', x = at(now, db => { const r = C.attendanceRow(null, at(now).sh, 'DEMO12', '2026-2027', 'Present', now); r['Hours Credited'] = 3; db.Attendance = [r]; });
  assert.deepEqual(C.gameWorkers(x.M, x.sh).DEMO12, []); const L = C.gameLeft(x.M, x.ev, now); assert.deepEqual([L.people, L.hours, L.att], [1, 3, 5]);
});
