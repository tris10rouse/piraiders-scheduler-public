'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027', NEXT = '2027-2028', NOW = '2026-08-10T09:00', ST = 'Test Stadium';
const game = (key, date, home, more) => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':home + ' vs Visitors ' + key, 'Event Type':'Football', Venue:ST, 'Home School':home, 'Away School':'Visitors ' + key, 'Event Start':'19:00', ...more });
const program = (key, school, sport, more) => ({ 'Project Key':key, 'School Year':YEAR, School:school, Sport:sport, Steps:'', ...more });
const button = (key, label, more) => ({ 'Button Key':key, 'Board Key':'SB', Label:label, Name:label + '.mp4', 'Drive ID':'fake-' + key, 'Event Types':'Football', Active:true, ...more });
const GAMES = [game('E1','2026-08-28','East'), game('H1','2026-09-04','High'), game('E2','2026-09-11','East')];
const db = o => ({
  Settings:[{ Setting:'Active School Year', Value:YEAR }], 'School Years':[YEAR, NEXT].map(y => ({ 'School Year':y, 'First Day':y.slice(0, 4) + '-08-01', 'Last Day':y.slice(5) + '-06-01' })),
  'Event Types':['Football','Volleyball'].map(t => ({ 'Event Type':t, 'Has Opponent':true, 'Staffing Mode':'Crew' })), Venues:[{ Venue:ST }, { Venue:'Far Field' }],
  Boards:[{ 'Board Key':'SB', Name:'Stadium board', Kind:'Board', Venue:ST, School:'', Active:true }, { 'Board Key':'DAK', Name:'Daktronics', Kind:'Daktronics Playback', Venue:ST, Active:true, Serves:'SB' }],
  Events:GAMES, 'Hype Videos':[], 'Board Buttons':[], 'Event Files':[], ...o
});
const model = (o, year = YEAR, now = NOW) => C.buildModel(db(o), { year, now });
const video = (name, id = 'fake-' + name) => ({ id, name, mime:'video/mp4', at:'2026-08-09T10:00' });
const place = (M, name) => { const x = C.hypeFound(M, [video(name)])[0]; return x.target ? x.target.label : x.why; };
/** Use N videos, as the page saves it. */
function use(o, ...names) {
  const M = model(o), items = C.hypeFound(M, names.map(n => video(n))), plan = C.hypePlan(M, items.map(x => ({ item:x, target:x.target })), NOW);
  const rows = (o['Board Buttons'] || []).map(r => { const p = plan.patches.find(x => x.key === r['Button Key']); return p ? { ...r, ...p.fields } : r; });
  return { plan, o:{ ...o, 'Board Buttons':[...rows, ...plan.puts.map((r, i) => ({ ...r, 'Button Key':'N' + i }))] } };
}
/** The games a playback system is given this video for: what the Engine is sent (a cancelled game goes there as blocked), which must agree with the Media Router's sets. */
const localOf = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 19);
function plays(M, id) {
  const sent = C.engineSelections(M, { localOf }).events.filter(e => !M.eventByKey[e.eventKey].cancelled && e.selections.some(s => s.origin === 'season' && s.rows.some(r => r.driveId === id))).map(e => e.eventKey);
  assert.deepEqual(M.events.filter(ev => C.boardWork(M, ev).season.some(b => b.driveId === id)).map(ev => ev.key).sort(), [...sent].sort());
  return sent;
}

test('a Band or Cheer video goes to its school’s home football games', () => {
  const M = model();
  assert.equal(place(M, 'Wylie East HS Band Hype Video 2026-2027 4K.mp4'), 'WEHS Band Hype Video');
  assert.equal(place(M, 'WHS Cheerleaders Hype Video.mp4'), 'WHS Cheer Hype Video');
  assert.equal(place(M, 'Wylie HS Football Cheer Hype.mp4'), 'WHS Cheer Hype Video');
  assert.equal(place(M, 'Wylie HS Football Hype Video.mp4'), 'Football Hype Video');
  assert.match(place(M, 'Cheer Hype Video.mp4'), /no school/);
  assert.match(place(M, 'Wylie HS Drill Team Hype Video.mp4'), /Add programs/);
  assert.match(place(M, 'Wylie HS JV Cheer Hype Video.mp4'), /JV/);
  assert.match(place(model({ Events:[game('E1','2026-08-28','East')] }), 'Wylie HS Band Hype Video.mp4'), /no such program with a home football game/);
});

test('this year’s own programs decide which one a name fits', () => {
  const both = model({ 'Hype Videos':[program('P1','High','Band'), program('P2','High','Pacesetters')] });
  assert.equal(place(both, 'Wylie HS Pacesetter Hype.mp4'), 'WHS Pacesetters Hype Video');
  assert.match(place(both, 'Wylie HS Band/Pacesetter Hype.mp4'), /Two places fit/);
  const joint = model({ 'Hype Videos':[program('P1','High','Band and Pacesetters')] });
  assert.equal(place(joint, 'Wylie HS Band/Pacesetter Hype.mp4'), 'WHS Band and Pacesetters Hype Video');
});

test('it follows games added, moved and cancelled, at that school only', () => {
  const name = 'Wylie East HS Band Hype Video.mp4', id = 'fake-' + name, { plan, o } = use({}, name);
  assert.deepEqual([plan.puts.length, plan.puts[0].School, plan.puts[0]['Event Types'], plan.puts[0]['Board Key']], [1, 'East', 'Football', 'SB']);
  const at = events => plays(model({ ...o, Events:events }), id);
  assert.deepEqual(at(GAMES), ['E1','E2']);
  assert.deepEqual(at([...GAMES, game('E3','2026-10-02','East'), game('V1','2026-10-03','East',{ 'Event Type':'Volleyball' })]), ['E1','E2','E3']);
  assert.deepEqual(at([game('E1','2026-08-28','East',{ 'Event Date':'2026-09-25' }), ...GAMES.slice(1)]).sort(), ['E1','E2']);
  assert.deepEqual(at([{ ...GAMES[0], Venue:'Far Field' }, ...GAMES.slice(1)]), ['E2']);
  assert.deepEqual(at([{ ...GAMES[0], Cancelled:true }, ...GAMES.slice(1)]), ['E2']);
  const limited = o['Board Buttons'].map(b => ({ ...b, 'Season From':'09-01', 'Season To':'10-31' }));
  assert.deepEqual(plays(model({ ...o, 'Board Buttons':limited }), id), ['E2']);
});

test('a new video replaces the program’s own, never Football’s or the other school’s', () => {
  const rows = [button('F','Football Hype Video'), button('B','WEHS Band Hype Video',{ School:'East' }), button('H','WHS Band Hype Video',{ School:'High' })];
  const keys = n => use({ 'Board Buttons':rows }, n).plan;
  assert.deepEqual(keys('Wylie East HS Band Hype Video v2.mp4').patches.map(p => p.key), ['B']);
  assert.deepEqual(keys('Wylie HS Band Hype Video v2.mp4').patches.map(p => p.key), ['H']);
  const only = use({ 'Board Buttons':[rows[1]] }, 'Wylie HS Football Hype Video.mp4').plan;
  assert.deepEqual([only.patches.length, only.puts.length], [0, 1]);
});

test('a program links to its video and says where it plays', () => {
  const o = { 'Hype Videos':[program('P1','East','Band'), program('P2','High','Band')], 'Board Buttons':[button('B','WEHS Band Hype Video',{ School:'East' })] };
  const M = model(o, YEAR, '2026-09-01T09:00'), links = C.hypeLinks(M).byProject;
  assert.deepEqual([links.P1.button, links.P2], ['B', undefined]);
  assert.deepEqual(C.hypePlaysAt(M, 'B'), { coming:1, next:'2026-09-11' });
});

test('last year’s video plays on at next year’s football games', () => {
  const o = { 'Hype Videos':[program('P1','East','Band')], 'Board Buttons':[button('B','WEHS Band Hype Video',{ School:'East', 'Loaded For':YEAR })] };
  const roll = C.planRollover(db(o), model(o, YEAR, '2027-06-10T09:00'), { copyEvents:[], stamp:'2027-06-10T09:00', hypeReuse:['P1'] });
  const row = roll.changes.map(c => c.after || c.row || c.value).find(r => r && r['Project Key'] && r['School Year'] === NEXT);
  assert.match(row.Steps, /^reused/);
  const N = model({ ...o, Settings:[{ Setting:'Active School Year', Value:NEXT }], 'Hype Videos':[...o['Hype Videos'], row],
    Events:[...GAMES, game('N1','2027-08-27','East',{ 'School Year':NEXT }), game('N2','2027-09-03','High',{ 'School Year':NEXT })] }, NEXT, '2027-08-10T09:00');
  assert.equal(C.hypeLinks(N).byProject[row['Project Key']].button, 'B');
  assert.deepEqual(plays(N, 'fake-B').filter(k => k[0] === 'N'), ['N1']);
  assert.deepEqual(C.seasonToLoad(N).flatMap(x => x.buttons.map(b => b.key)), ['B']);
});
