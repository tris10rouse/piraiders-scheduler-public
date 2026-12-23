'use strict';
// Football: what the Media Router puts on a game is in its run of show, on the Game day page, in the To-do and the weekly email.
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../src/core');
const YEAR = '2026-2027', NOW = '2026-09-17T09:00';
const row = (key, event, name, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Board', Name:name, Button:name, 'Drive ID':'fake-file-' + key, 'Added At':'2026-09-01', ...more });
const video = { 'Plays As':'Video' }, rule = (sport, from) => ({ Data:JSON.stringify({ 'piraiders.group':{ sport, school:'', gender:'', from:from || '2026-09-01' } }) });
const ad = (key, name) => ({ ...row(key, 'G1', name), Kind:'Media', Button:'', 'Plays As':'Graphic', 'Sponsor Key':'A', Sponsor:'Maple Dental', 'Ad Key':key });
const rundown = rows => ({ 'File Key':'RD', 'School Year':YEAR, 'Event Key':'G1', Kind:'Rundown', Name:'Run of show', Version:1, 'Added At':'2026-09-01', Data:JSON.stringify({ rows }) });
const cue = (section, seg, media) => ({ section, seg, media:media || '', display:'Video', clock:'', time:'' });
function build(files, type = 'Football', more = {}) {
  const game = (k, d) => ({ 'Event Key':k, 'School Year':YEAR, 'Event Date':d, 'Event Name':'Game ' + k, 'Event Type':type, Venue:'Test Stadium', Board:'SB', 'Home School':'North', 'Away School':'Visitors ' + k, 'Event Start':'19:00' });
  return C.buildModel({ Settings:[{ Setting:'Active School Year', Value:YEAR }], 'School Years':[{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }], 'Event Types':[{ 'Event Type':type, 'Has Opponent':true, 'Staffing Mode':'Crew' }],
    Venues:[{ Venue:'Test Stadium' }], Boards:[['SB','Board'], ['DAK','Daktronics Playback'], ['NDI','NDI Playback Engine']].map(([k, kind]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:'Test Stadium', Active:true })),
    Sponsors:[{ 'Sponsor Key':'A', Name:'Maple Dental', Kind:'Sponsor', Active:true }], Events:[game('G1','2026-09-25'), game('G2','2026-10-02')], 'Event Files':files, ...more }, { year:YEAR, now:NOW });
}
const show = (M, k = 'G1') => { const ev = M.eventByKey[k], R = C.gameRundown(M, ev), po = C.rosPlayOrder(M, ev, R ? R.rd : { rows:[] }); return { list:po.list.map(f => f.name), byRow:Object.fromEntries(Object.entries(po.byRow).map(([i, f]) => [i, f.name])), checks:C.mediaChecks(M, ev, { now:NOW }).map(c => c.n + ' ' + c.name) }; };

test('a video dropped on a game plays on its run of show row, and one with no row is listed without being asked about', () => {
  const M = build([rundown([cue('Pregame', 'Runout video')]), row('V', 'G1', 'Runout', video), row('S', 'G1', 'Student section', {})]), s = show(M);
  assert.deepEqual(s.byRow, { 0:'Runout' }); assert.deepEqual(s.list, ['Runout', 'Student section']); assert.deepEqual(s.checks, []);
  assert.deepEqual(show(build([rundown([cue('Pregame', 'Runout video')])])).checks, ['1 Runout video']);
});

test('a group’s media is on each of its games, once, never beside a Media file of the same piece', () => {
  const M = build([rundown([cue('Pregame', 'Runout video')]), row('R', '', 'Runout', { ...video, ...rule('Football') }), row('M', 'G1', 'Runout.mp4', { Kind:'Media', Button:'', 'Plays As':'Video', 'Drive ID':'fake-other' })]);
  assert.deepEqual(show(M).list, ['Runout.mp4']); assert.deepEqual(show(M, 'G2').list, ['Runout']);
});

test('a row that names no ad takes the game’s ads in turn; one that names an ad keeps it', () => {
  const s = show(build([rundown([cue('1st Quarter', 'Sponsor ad'), cue('2nd Quarter', 'Maple smile'), cue('Halftime', 'Ad 2'), cue('Halftime', 'Commercial')]), ad('A1', 'Maple smile'), ad('A2', 'Maple open')]));
  assert.deepEqual(s.byRow, { 0:'Maple open', 1:'Maple smile', 2:'Maple smile', 3:'Maple open' }); assert.deepEqual(s.list, ['Maple open', 'Maple smile']); assert.deepEqual(s.checks, []);
  assert.deepEqual(show(build([rundown([cue('1st Quarter', 'Sponsor ad')])])).checks, ['1 Sponsor ad'], 'no ads: still said');
});

test('a group’s media is on the Game day page, the To-do and the weekly email until it is loaded, once for every game', () => {
  const at = on => build([row('R', '', 'Runout', { ...video, ...rule('Football'), 'On Board':on })]);
  const media = M => ['G1', 'G2'].map(k => C.gameMedia(M, M.eventByKey[k], NOW).items.map(x => [x.label, x.on, x.keys]));
  assert.deepEqual(media(at(false)), [[['Runout', false, ['R']]], [['Runout', false, ['R']]]]); assert.deepEqual(media(at(true)), [[['Runout', true, ['R']]], [['Runout', true, ['R']]]]);
  const todo = M => C.todoItems(M).filter(x => /^BOARDG-/.test(x.item)).map(x => [x.title, x.state]);
  assert.deepEqual(todo(at(false)), [['Load “Runout” for Football (first Sep 25)', '']]); assert.deepEqual(todo(at(true)), [['Load “Runout” for Football (first Sep 25)', 'auto']]);
  assert.match(C.buttonEmail(at(true), at(true).eventByKey.G1).body, /1\. Runout/);
});

test('other sports stay as they were', () => {
  const M = build([row('R', '', 'Runout', { ...video, ...rule('Volleyball') }), row('V', 'G1', 'Intro', video)], 'Volleyball');
  assert.deepEqual(show(M).list, []); assert.deepEqual(C.gameMedia(M, M.eventByKey.G1, NOW).items.map(x => x.label), ['Intro']);
});

test('a football picture added from now on goes to Daktronics; the Engine takes it only for a board no Daktronics loads, or by hand', () => {
  const NEW = { 'Added At':'2026-12-23T09:00' };
  const boards = (dak, ndi, venue2) => [['SB','Board',''], ['SB2','Board',''], ['DAK','Daktronics Playback',dak], ['NDI','NDI Playback Engine',ndi]].map(([k, kind, s]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:k === 'SB' && venue2 !== undefined ? venue2 : 'Test Stadium', Active:true, Serves:s }));
  const on = (files, B, type) => C.byEventGame(build(files, type, B ? { Boards:B } : {}), 'G1').items.map(x => x.on.join()).join(' ');
  const pic = more => [row('P', 'G1', 'Logo', { ...NEW, ...more })], one = boards('SB; SB2', 'SB; SB2');
  assert.equal(on(pic(), one), 'DAK'); assert.equal(on([row('R', '', 'Logo', { ...NEW, ...rule('Football') })], one), 'DAK', 'a group’s too');
  assert.equal(on(pic({ 'Added At':'2026-12-22' }), one), 'DAK,NDI', 'from before: plays where it did');
  assert.equal(on(pic({ Data:'{"piraiders.plays":["DAK","NDI"]}' }), one), 'DAK,NDI', 'put there by hand'); assert.equal(on(pic({ Data:'{"piraiders.outputs":{"NDI":2}}' }), one), 'DAK,NDI', 'given an output there');
  assert.equal(on(pic(), boards('SB', 'SB2')), 'DAK,NDI', 'a scoreboard only the Engine loads'); assert.equal(on(pic(), boards('SB2', 'SB', '')), 'DAK,NDI', 'the game’s own, with no venue');
  assert.equal(on(pic(), boards('', 'SB')), 'DAK,NDI', 'a Daktronics with no Serves reads no list: never onto nothing');
  assert.equal(on(pic(), one.filter(b => b['Board Key'] !== 'DAK')), 'NDI'); assert.equal(on(pic(), one, 'Volleyball'), 'DAK,NDI', 'other sports as before');
  assert.equal(on([row('P1', 'G1', 'Loop 1', { ...NEW, Button:'Loop' }), row('P2', 'G1', 'Loop 2', { ...NEW, Button:'Loop' })], one), 'NDI', 'only the Engine plays a slideshow');
});

test('a group’s media whose name the game’s own media has isn’t counted there', () => {
  const M = build([row('R', '', 'Runout', { ...video, ...rule('Football') }), row('O', 'G1', 'Runout', { ...video, 'Drive ID':'fake-other', 'On Board':true })], 'Football', { Boards:[['SB','Board',''], ['DAK','Daktronics Playback','SB']].map(([k, kind, s]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:'Test Stadium', Active:true, Serves:s })) });
  assert.deepEqual(C.groupWork(M, M.eventByKey.G1), []); assert.deepEqual(show(M).list, ['Runout']); assert.equal(C.groupWork(M, M.eventByKey.G2).length, 1);
});

test('numbers follow the night when an ad has its own row and fills an earlier one', () => {
  const M = build([rundown([cue('1st Quarter', 'Sponsor ad'), cue('Halftime', 'Runout video'), cue('Halftime', 'Maple smile')]), ad('A1', 'Maple smile'), row('V', 'G1', 'Runout', video)]);
  assert.deepEqual(C.rosPlayOrder(M, M.eventByKey.G1, C.gameRundown(M, M.eventByKey.G1).rd).list.map(f => [f.n, f.name, f.rows]), [['01', 'Maple smile', [0, 2]], ['02', 'Runout', [1]]]);
});

test('a group’s To-do ticked by hand stays done after the first game', () => {
  const M = build([row('R', '', 'Runout', { ...video, ...rule('Football') })]), of = m => C.todoItems(m).filter(x => x.item === 'BOARDG-R')[0], first = of(M);
  const db = { ...M.db, 'To-do Log':[{ 'School Year':YEAR, Item:'BOARDG-R', 'Due Date':first.due, State:'Done', At:'2026-09-20' }] }, later = of(C.buildModel(db, { year:YEAR, now:'2026-09-26T09:00' }));
  assert.notEqual(later.due, first.due); assert.equal(later.state, 'done');
});
