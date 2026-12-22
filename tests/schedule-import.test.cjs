'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027';
const add = (away, more) => ({ ok:true, independent:true, change:null, left:'', fields:{ type:'Volleyball', date:'2026-10-01', start:'18:00', home:'North', away, name:'North vs ' + away, ...more } });
const moved = (event, start) => ({ ok:true, independent:true, left:'', fields:{}, change:{ event, fields:{ 'Event Start':start } } });
const crew = away => ({ ...add(away), independent:false });
const READ = { read:1, failed:0, stale:0 };
/** Checks run one after another, as the hourly job stores them. */
function checks() {
  let value = '';
  return { run(at, items, results = READ) { value = C.calendarCheckValue({ 'Calendar Check':value }, at + 'T06:10', items, results); return value; },
    set(v) { value = v; } };
}
function todo(value, now, more = {}) {
  const M = C.buildModel({ Settings:[{ Setting:'Active School Year', Value:YEAR }, { Setting:'Calendar Check', Value:value }],
    'School Years':[{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }], ...more }, { year:YEAR, now:now + 'T09:00' });
  return C.todoItems(M, {}).filter(x => /^CALI?-/.test(x.item));
}
const tick = item => ({ 'To-do Log':[{ 'School Year':YEAR, Item:item, State:'Done', 'Due Date':'2026-09-07' }] });

test('a calendar change you ticked off stays off until the calendar has something new', () => {
  const k = checks();
  const [first] = todo(k.run('2026-09-07', [add('Visitors A'), moved('EV1','19:00')]), '2026-09-07');
  assert.match(first.item, /^CALI-/);
  assert.equal(first.note, '1 new game, 1 change');
  const [again] = todo(k.run('2026-09-14', [add('Visitors A'), moved('EV1','19:00')]), '2026-09-14', tick(first.item));
  assert.equal(again.item, first.item);
  assert.equal(again.state, 'done');
  // fewer of the same is nothing new either
  assert.equal(todo(k.run('2026-09-21', [moved('EV1','19:00')]), '2026-09-21', tick(first.item))[0].state, 'done');
  const [other] = todo(k.run('2026-09-28', [moved('EV1','19:30')]), '2026-09-28', tick(first.item));
  assert.notEqual(other.item, first.item);
  assert.equal(other.state, '');
});

test('an import that left a change alone settles it; a new game after it asks again', () => {
  const k = checks(), imports = { Imports:[{ 'Source ID':'CAL-1-I', Kind:'Calendar', 'School Year':YEAR, 'Imported At':'2026-09-08T10:00', Notes:'Independent' }] };
  k.run('2026-09-07', [add('Visitors A'), moved('EV1','19:00')]);
  assert.equal(todo(k.run('2026-09-14', [moved('EV1','19:00')]), '2026-09-14', imports)[0].state, 'auto');
  assert.equal(todo(k.run('2026-09-21', [moved('EV1','19:00'), add('Visitors B')]), '2026-09-21', imports)[0].state, '');
});

test('crew events and independent games are remembered apart', () => {
  const k = checks();
  const items = todo(k.run('2026-09-07', [crew('Visitors A'), add('Visitors A')]), '2026-09-07').map(x => x.item);
  const next = todo(k.run('2026-09-14', [crew('Visitors A'), add('Visitors A'), crew('Visitors B')]), '2026-09-14').map(x => x.item);
  assert.equal(items.length, 2);
  assert.notEqual(next[0], items[0]);
  assert.equal(next[1], items[1]);
});

test('a link that failed once does not make its games new again', () => {
  const k = checks(), [first] = todo(k.run('2026-09-07', [add('Visitors A')]), '2026-09-07');
  assert.deepEqual(todo(k.run('2026-09-14', [], { read:0, failed:1, stale:0 }), '2026-09-14'), []);
  assert.equal(todo(k.run('2026-09-15', [add('Visitors A')]), '2026-09-15')[0].item, first.item);
});

test('a check saved by an older version still reads, and its counts are unchanged', () => {
  const old = '2026-09-07T06:10|2|1|0|3|0|0|1|0|0', [a, b] = todo(old, '2026-09-08');
  assert.deepEqual([a.item, b.item], ['CAL-202609070610', 'CALI-202609070610']);
  const k = checks(); k.set(old);
  const st = C.calendarCheckState({ 'Calendar Check':k.run('2026-09-14', [add('Visitors A')], { read:2, failed:1, stale:1 }) });
  assert.deepEqual([st.at, st.add, st.read, st.failed, st.stale, st.ind.add], ['2026-09-14T06:10', 0, 2, 1, 1, 1]);
});
