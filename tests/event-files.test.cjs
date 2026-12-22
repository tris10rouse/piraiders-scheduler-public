'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027';
function db(games) {
  const d = { Settings:[{Setting:'Active School Year', Value:YEAR}], 'School Years':[{'School Year':YEAR, 'Season Start Year':2026, Status:'Active'}],
    'Event Types':[{'Event Type':'Football', 'Staffing Mode':'Crew', 'Has Opponent':true}], Events:[], 'Event Files':[] };
  for (let i = 0; i < games; i++) {
    const key = 'EV' + i;
    d.Events.push({'Event Key':key, 'School Year':YEAR, 'Event Name':'Game ' + i, 'Event Type':'Football', 'Event Date':'2026-10-' + String(1 + i % 28).padStart(2, '0'),
      'Event Start':'19:00', 'Event End':'22:00', 'Home School':i % 2 ? 'East' : 'High', 'Away School':'Visitors'});
    ['Media', 'Script', 'Highlights', 'Rundown'].forEach((Kind, j) => d['Event Files'].push({'File Key':'EF' + i + '-' + j, 'School Year':YEAR, 'Event Key':key, Kind,
      Name:'File ' + (9 - j), 'Drive ID':'fake-' + (i % 5) + '-' + j, Data:Kind === 'Rundown' ? JSON.stringify({rows:[{seg:'Open'}]}) : ''}));
  }
  // Two rules for one file, and a rule for a file game 0 has a copy of
  d['Event Files'].splice(3, 0, {'File Key':'RULE1', 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:'Every game', 'Drive ID':'fake-every', 'Event Types':'Football'});
  d['Event Files'].push({'File Key':'RULE2', 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:'Again', 'Drive ID':'fake-every', School:'High'},
    {'File Key':'RULE3', 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:'Own copy', 'Drive ID':'fake-0-0', 'Event Types':'Football'},
    {'File Key':'LOOSE', 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:'On its sponsor', 'Drive ID':'fake-loose'});
  return d;
}
const model = (d, memo) => { const M = C.buildModel(d, {year:YEAR, now:'2026-09-17T10:00'}); if (memo) M.memo = {}; return M; };
const all = M => M.events.map(ev => [C.eventFileRows(M, ev), C.eventFiles(M, ev), C.eventRundown(M, ev)]);

test('files on a game are the same with and without the page’s kept index', () => {
  const d = db(12), M = model(d, true), plain = all(model(d));
  assert.deepEqual(all(M), plain); assert.deepEqual(all(M), plain, 'and when read again');
  const g0 = plain[M.events.findIndex(e => e.key === 'EV0')];
  assert.deepEqual(g0[0].map(r => r['File Key']), ['EF0-0', 'EF0-1', 'RULE1', 'EF0-3', 'RULE2', 'RULE3'], 'the Sheet’s order, no highlights');
  assert.deepEqual(g0[1].map(f => f.key).sort(), ['EF0-0', 'EF0-1', 'EF0-3', 'RULE1']);
  assert.equal(g0[1].find(f => f.key === 'EF0-0').same, 3);
});

test('a kept index never leaks a caller’s changes or answers for other rows', () => {
  const M = model(db(3), true), ev = M.eventByKey.EV1, before = C.eventFiles(M, ev).length;
  C.eventFiles(M, ev)[0].name = 'changed'; C.eventFiles(M, ev).pop();
  assert.equal(C.eventFiles(M, ev).length, before); assert.notEqual(C.eventFiles(M, ev)[0].name, 'changed');
  const row = {'File Key':'NEW', 'School Year':YEAR, 'Event Key':'EV1', Kind:'Media', Name:'New', 'Drive ID':'fake-new'};
  const M2 = Object.assign({}, M, {db:Object.assign({}, M.db, {'Event Files':M.db['Event Files'].concat(row)})});
  assert.equal(C.eventFiles(M2, ev).length, before + 1, 'a copy of the model with other rows');
  assert.equal(C.eventFiles(M, ev).length, before);
  M.memo = null; M.db['Event Files'][0].Name = 'Edited'; M.db['Event Files'].push(row);  // what Store._apply does
  assert.equal(C.eventFiles(M, ev).length, before + 1);
});

test('reading every game’s files looks at each row a few times, not once per game', () => {
  const d = db(150); let reads = 0;
  d['Event Files'] = d['Event Files'].map(r => { const k = r['Event Key']; return Object.defineProperty({...r}, 'Event Key', {enumerable:true, get() { reads++; return k; }}); });
  const M = model(d, true); reads = 0;
  for (let i = 0; i < 5; i++) M.events.forEach(ev => { C.eventFiles(M, ev); C.eventRundown(M, ev); });
  assert.ok(reads < d['Event Files'].length * 10, reads + ' reads of ' + d['Event Files'].length + ' rows');
});
