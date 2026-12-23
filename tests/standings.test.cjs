'use strict';
// The district table (src/core/34-standings.js): made-up schools only.
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../src/core'), YEAR = '2026-2027', clone = v => JSON.parse(JSON.stringify(v));
const KEYS = ['A', 'B', 'C', 'D'], NAMES = { A:'Alder', B:'Birch', C:'Cedar', D:'Dogwood' };
const g = (i, d, a, h, w = '') => ({ i:'g' + i, d, a, h, w });
// Three weeks; the winner is the letter.
const season = (wins = [], more = {}) => {
  const L = [['2026-09-25', 'A', 'B'], ['2026-09-25', 'C', 'D'], ['2026-10-01', 'A', 'C'], ['2026-10-02', 'D', 'B'], ['2026-10-09', 'A', 'D'], ['2026-10-09', 'B', 'C']];
  return C.standingsRead(JSON.stringify({ v:1, sport:'Football', name:'District 1-X', teams:KEYS, start:{}, ties:[], games:L.map(([d, a, h], i) => g(i + 1, d, a, h, !wins[i] ? '' : wins[i] === 'x' ? 'x' : wins[i] === h ? 'h' : 'a')), ...more }));
};
const model = (S, now = '2026-10-12T09:30', change) => {
  const db = clone(require('./core/_shared.js').live); db.Schools = KEYS.map(k => C.schoolRow({ key:k, school:NAMES[k], mascot:'', code:k + k + k, primary:'#aa000' + KEYS.indexOf(k), secondary:'' }));
  db.Settings = db.Settings.filter(r => !/^District Standings/.test(r.Setting)); if (S) db.Settings.push({ Setting:C.STANDINGS_KEY + YEAR, Value:C.standingsValue(S), Notes:'' });
  if (change) change(db); return C.buildModel(db, { year:YEAR, now });
};
const rows = S => { const T = C.standingsTable(model(S), S); return [T.through, T.rows.map(r => r.place + ' ' + r.key + ' ' + r.w + '-' + r.l + (r.was ? ' ' + r.was : '')).join(', ')]; };

test('the table counts up to the last day with every winner in, and a later winner waits', () => {
  assert.deepEqual(rows(season()), ['', 'T1 A 0-0, T1 B 0-0, T1 C 0-0, T1 D 0-0']);
  assert.deepEqual(rows(season(['A', 'C'])), ['2026-09-25', 'T1 A 1-0, T1 C 1-0, T3 B 0-1, T3 D 0-1']);
  assert.equal(rows(season(['A', '']))[0], '', 'half a day is no table');
  assert.equal(rows(season(['A', 'C', '', 'B']))[0], '2026-09-25', 'Friday waits for Thursday');
  assert.deepEqual(rows(season(['A', 'C', 'A', 'x'])), ['2026-10-02', '1 A 2-0 1, 2 C 1-1 2, T3 B 0-1 3, T3 D 0-1 4'], 'a game not played counts as in');
});
test('two level schools go by the game between them; more share the place until an order is set for that date', () => {
  assert.deepEqual(rows(season(['A', 'C', 'C', 'B'])), ['2026-10-02', '1 C 2-0 2, 2 A 1-1 1, 3 B 1-1 3, 4 D 0-2 4']);
  const three = ['B', 'C', 'A', 'D', 'D', 'B'];  // B and D 2-1, D beat B; A and C 1-2, A beat C
  assert.deepEqual(rows(season(three))[1].replace(/ \d(,|$)/g, '$1'), '1 D 2-1, 2 B 2-1, 3 A 1-2, 4 C 1-2');
  const level = ['A', 'C', 'C', 'B', 'A', 'B'], S = season(level);  // A, B, C all 2-1
  assert.equal(rows(S)[1], 'T1 C 2-1 1, T1 A 2-1 2, T1 B 2-1 3, 4 D 0-3 4', 'level schools keep last week’s order, so nothing seems to move');
  assert.equal(rows(season(level, { ties:[{ at:'2026-10-09', order:['B', 'A', 'C'] }] }))[1], '1 B 2-1 3, 2 A 2-1 2, 3 C 2-1 1, 4 D 0-3 4');
  for (const t of [{ at:'2026-10-02', order:['B', 'A', 'C'] }, { at:'2026-10-09', order:['B', 'A'] }, { at:'2026-10-09', order:['B', 'A', 'D'] }]) assert.equal(rows(season(level, { ties:[t] }))[1], rows(S)[1], 'another day’s or another tie’s order is not used');
});
test('what a graphic is sent: one line a school, overall only when it is known, and nothing without a table for that sport', () => {
  const S = season(['A', 'C', 'C', 'B'], { start:{ A:[3, 1], C:[0, 4] } }), M = model(S), f = C.standingsFields(M, { type:'Football' });
  assert.deepEqual(clone(f), { standings:'1|CCC|Cedar|2-0|2-4|2|#AA0002\n2|AAA|Alder|1-1|4-2|1|#AA0000\n3|BBB|Birch|1-1||3|#AA0001\n4|DDD|Dogwood|0-2||4|#AA0003', standingsTitle:'District 1-X', standingsDate:'Through Friday, October 2' });
  assert.equal(C.standingsFields(M, { type:'Volleyball' }), null); assert.equal(C.standingsFields(model(null), { type:'Football' }), null); assert.equal(C.standingsFields(model(season([], { games:[] })), { type:'Football' }), null);
  assert.equal(C.standingsFields(model(S, undefined, db => { db.Schools = db.Schools.filter(r => r['School Key'] !== 'D'); }), { type:'Football' }), null, 'a removed school is never sent without its name');
  assert.equal(C.standingsFields(model(season()), { type:'Football' }).standingsDate, '');
  const odd = C.standingsFields(model(S, undefined, db => { db.Schools[0].School = 'Al|der <\\b>'; db.Schools[0].Shorthand = 'con'; }), { type:'Football' });
  assert.match(odd.standings, /\n2\|\|Al der b\|1-1/, 'nothing that breaks a line, and no Windows device name as a code');
});
test('a game is checked before it is saved', () => {
  const S = season(), M = model(S), why = x => C.standingsGameWhy(M, S, Object.assign({ i:'g9', d:'2026-10-16', h:'A', a:'B', w:'' }, x));
  assert.match(why({}), /Alder and Birch already play each other on/); assert.match(why({ h:'A', a:'A' }), /can’t play itself/); assert.match(why({ d:'2026-10-09' }), /already has a game on/);
  assert.equal(why({ d:'' }), 'Pick the date.'); assert.match(why({ d:'2027-10-09' }), /isn’t in 2026-2027/); assert.equal(why({ h:'' }), 'Pick both teams.'); assert.equal(C.standingsGameWhy(M, S, Object.assign({}, S.games[0], { d:'2026-09-24' })), '');
  assert.deepEqual([C.standingsRecord(' 3 - 1'), C.standingsRecord('3–1'), C.standingsRecord(''), C.standingsRecord('3'), C.standingsRecord('100-1')], [[3, 1], [3, 1], null, undefined, undefined]);
  assert.equal(C.standingsRead('{'), null); assert.equal(C.standingsRead('{"v":2}'), null); assert.equal(C.standingsRead(C.standingsValue(S)).games.length, 6);
  assert.equal(C.standingsRead(JSON.stringify({ v:1, teams:['A', 'B'], games:[g(1, 'soon', 'A', 'B'), g(2, '2026-10-09', 'A', 'Z'), g(3, '2026-10-09', 'A', 'B', 'q')] })).games.map(x => x.i + x.w).join(), 'g3');
});
test('district games on the app’s own schedule are offered once, and one that moved is offered its new day', () => {
  const S = season([], { games:[g(1, '2026-09-25', 'A', 'B'), g(2, '2026-10-02', 'C', 'D', 'h')] }), ev = (k, d, home, away, more) => ({ 'Event Key':k, 'School Year':YEAR, 'Event Name':home + ' vs ' + away, 'Event Type':'Football', 'Event Date':d, 'Home School':home, 'Away School':away, ...more });
  const M = model(S, undefined, db => { if (!db['Event Types'].some(t => t['Event Type'] === 'Football')) db['Event Types'].push({ 'Event Type':'Football', 'Has Opponent':true }); db.Events.push(ev('X1', '2026-09-24', 'Birch', 'Alder'), ev('X2', '2026-10-01', 'Dogwood', 'Cedar'), ev('X3', '2026-10-09', 'Alder', 'Dogwood'), ev('X4', '2026-10-16', 'Alder', 'Elsewhere')); });
  assert.deepEqual(clone(C.standingsFromEvents(M, S)).map(x => [x.d, x.a, x.h, x.was && x.was.i]), [['2026-09-24', 'A', 'B', 'g1'], ['2026-10-09', 'D', 'A', null]], 'a game with its winner in keeps its day');
});
test('the reminder comes the morning after a week’s last game, once a week, and only while a winner is missing', () => {
  const todo = (S, now, change) => { const M = model(S, now, change); return C.todoItems(M, { db:M.db }).filter(x => /^STAND-/.test(x.item)); };
  const alerts = (S, now, settings = []) => { const M = model(S, now, db => settings.forEach(r => db.Settings.push(r))); return C.alertsDue(M, { db:M.db }).filter(a => a.kind === 'standings'); };
  assert.equal(todo(season(['A', 'C']), '2026-10-02T23:00').length, 0, 'Thursday’s game waits for Friday’s');
  const [x] = todo(season(['A', 'C']), '2026-10-03T07:00'); assert.equal(x.title, 'Enter the football winners: 2 district games'); assert.equal(x.due, '2026-10-03'); assert.equal(x.go, 'standings'); assert.equal(x.item, 'STAND-2026-09-28');
  assert.equal(todo(season(['A', 'C', '', 'B']), '2026-10-03T07:00')[0].title, 'Enter the football winners: 1 district game');
  assert.equal(todo(season(['A', 'C', '', 'B']), '2026-10-09T12:00').length, 1, 'last week’s stays until the new week is over'); assert.equal(todo(season(['A', 'C', 'A', 'x']), '2026-10-03T07:00').length, 0, 'every winner in');
  assert.equal(todo(season(['A', 'C', 'A', 'B', 'A', 'B']), '2026-11-20T12:00').length, 0); assert.equal(todo(null, '2026-10-03T07:00').length, 0);
  assert.equal(alerts(season(['A', 'C']), '2026-10-03T08:59').length, 0); const [a] = alerts(season(['A', 'C']), '2026-10-03T09:00'); assert.equal(a.place, 'standings');
  const M = model(season(['A', 'C']), '2026-10-03T09:00'), plan = C.alertPlan(M, [a], { appUrl:'https://script.example/exec' }); assert.match(plan.text, /https:\/\/script\.example\/exec\?go=standings/); assert.match(plan.text, /Enter the football winners: 2 district games/);
  assert.equal(C.alertPlan(M, alerts(season(['A', 'C', 'A']), '2026-10-04T10:00'), { appUrl:'', also:plan.added }).send.length, 0, 'one email a week, also when some are in');
  assert.equal(alerts(season(['A', 'C']), '2026-10-03T09:00', [{ Setting:C.ALERT_SET_KEY, Value:'{"n":{"standings":12}}' }]).length, 0, 'the hour is his');
});
