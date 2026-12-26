'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027', NOW = '2026-09-17T09:00';
const sponsor = (key, name, more) => ({ 'Sponsor Key':key, Name:name, Kind:'Sponsor', Active:true, 'Event Types':'Football', ...more });
const board = (key, kind, venue = 'Test Stadium') => ({ 'Board Key':key, Name:key, Kind:kind, Venue:venue, Active:true });
const game = (key, date, venue = 'Test Stadium') => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Game ' + key, 'Event Type':'Football', Venue:venue, 'Home School':'North', 'Away School':'Visitors ' + key, 'Event Start':'19:00' });
const ad = (key, event, adKey, id, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Media', Name:adKey, 'Drive ID':id, 'Plays As':'Video', 'Sponsor Key':'A', Sponsor:'Maple Dental', 'Ad Key':adKey, ...more });
const copy = (key, event, id, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Board', Name:key, Button:key, 'Drive ID':id, 'Plays As':'Video', ...more });
const OLD = 'fake-old-maple-file', NEW = 'fake-new-maple-file';
function build(files = [], sponsors) {
  return C.buildModel({
    Settings:[{ Setting:'Active School Year', Value:YEAR }], 'School Years':[{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }],
    'Event Types':[{ 'Event Type':'Football', 'Has Opponent':true, 'Staffing Mode':'Crew' }], Venues:[{ Venue:'Test Stadium' }, { Venue:'Far Field' }],
    Boards:[board('DAK','Daktronics Playback'), board('NDI','NDI Playback Engine'), board('TRI','Switcher')],
    Events:[game('G0','2026-09-10'), game('G1','2026-09-25'), game('G2','2026-10-02'), game('G3','2026-10-09','Far Field')],
    Sponsors:sponsors || [sponsor('A','Maple Dental'), sponsor('B','Cedar Tire & Auto')], 'Event Files':files
  }, { year:YEAR, now:NOW });
}
const keyer = () => { let n = 0; return () => 'K' + ++n; };

test('a file’s name says whose it is only when one active sponsor fits', () => {
  const M = build([], [sponsor('A','Maple Dental'), sponsor('A2','Maple Dental Kids'), sponsor('B','Cedar Tire & Auto'), sponsor('C','Home Team Realty'), sponsor('D','Birch Bank',{Active:false}), sponsor('E','Willow Cafe'), sponsor('F','Willow Books')]);
  const who = n => (C.sponsorOfFile(M, n) || {}).key;
  assert.equal(who('maple_dental-30.mp4'), 'A');
  assert.equal(who('MapleDental final.mov'), 'A');
  assert.equal(who('Maple Dental Kids 15.mp4'), 'A2');
  assert.equal(who('cedar spot v2.mp4'), 'B');
  for (const n of ['maple.mp4', 'home video.mp4', 'Birch Bank.mp4', 'willow.mp4', 'Maple Dental and Willow Cafe.mp4', 'spot 30.mp4', '']) assert.equal(who(n), undefined, n);
});

test('a new ad starts with what the sponsor’s other ads say', () => {
  const M = build([ad('a1','','Smile',OLD,{ 'Ad Copy':'Keep smiling.', When:'Halftime' })]), sp = M.sponsorByKey.A;
  const past = [{ year:'2025-2026', ads:[{ name:'Older', playsAs:'Graphic', when:'End of 1st Q', copy:'Older words.' }, { name:'Again', playsAs:'Video', when:'', copy:'Keep smiling.' }] }];
  const h = C.sponsorAdHints(M, sp, past, { playsAs:'Video' });
  assert.deepEqual(h.words, [{ copy:'Keep smiling.', from:'Smile', auto:true }, { copy:'Older words.', from:'Older (2025-2026)', auto:false }]);
  assert.deepEqual([h.when, h.whenFrom], ['Halftime', 'Smile']);
  assert.equal(C.sponsorAdHints(M, { ...sp, when:'Pregame' }, past, {}).when, '');
  assert.deepEqual(C.sponsorAdHints(M, M.sponsorByKey.B, undefined, {}), { words:[], when:'', whenFrom:'' });
});

test('playback systems offered can play the file, and start where the old ad plays', () => {
  const list = (M, o) => C.sponsorAdSystems(M, M.sponsorByKey.A, { events:['G1','G2','G3'], ...o }).map(x => [x.key, x.games, x.on]);
  const M = build();
  assert.deepEqual(list(M, { mime:'video/mp4' }), [['NDI',2,false],['DAK',2,true],['TRI',2,false]]);  // a video starts on the Daktronics
  assert.deepEqual(list(M, { mime:'image/png' }), [['NDI',2,true],['DAK',2,true],['TRI',2,false]]);
  assert.deepEqual(list(M, { mime:'application/pdf' }), []);
  assert.deepEqual(list(M, { web:true }), [['TRI',2,false]]);
  const on = build([ad('a1','','Smile',OLD), copy('b1','G1',OLD,{ Data:JSON.stringify({ 'piraiders.plays':['TRI'] }) })]);
  assert.deepEqual(list(on, { mime:'video/mp4' }), [['NDI',2,false],['DAK',2,false],['TRI',2,true]]);
});

test('an ad goes on the picked systems only, and never twice', () => {
  const files = [ad('n0','','New',NEW), ad('n1','G1','New',NEW), ad('n2','G2','New',NEW)], M = build(files);
  const plays = sys => C.sponsorAdPlay(M, 'New', ['G1','G2','G3'], sys);
  const usual = plays(['DAK']);
  assert.deepEqual([usual.n, usual.plans.map(p => p.ev), usual.plans[0].plan.add[0].data], [2, ['G1','G2'], '']);
  assert.deepEqual(JSON.parse(plays(['TRI']).plans[0].plan.add[0].data), { 'piraiders.plays':['TRI'] });
  assert.deepEqual(plays([]).plans, []);
  const again = C.sponsorAdPlay(build([...files, copy('b1','G1',NEW)]), 'New', ['G1','G2'], ['DAK']);
  assert.deepEqual([again.n, again.plans.map(p => p.ev)], [2, ['G2']]);
  const clash = C.sponsorAdPlay(build([...files, copy('New','G1','fake-other-file')]), 'New', ['G1','G2'], ['DAK']);
  assert.deepEqual([clash.n, clash.no], [1, 1]); assert.match(clash.why, /already has other media called New/);
});

test('the old ad comes off the picked systems on games to come, retires, and can be restored', () => {
  const files = [ad('o','','Old',OLD), ad('o0','G0','Old',OLD), ad('o1','G1','Old',OLD), ad('n','','New',NEW), copy('b0','G0',OLD), copy('b1','G1',OLD)];
  const run = (more, o) => { const M = build([...files, ...more]), nu = C.sponsorAdIndex(M).A.find(a => a.key === 'n'); return C.adGiveWayPlan(M, M.sponsorByKey.A, nu, keyer(), NOW, o); };
  const plan = run([], { systems:['DAK'] });
  assert.deepEqual(plan.dels.sort(), ['b1','o1']);
  assert.deepEqual(plan.retire.map(r => [r.id, r.back.map(b => b.row['File Key']).sort()]), [[OLD, ['b1','o1']]]);
  assert.deepEqual(run([]).dels, ['o1']); assert.deepEqual(run([]).retire, []);  // no system picked: the old copy stays, so its file does
  const slide = { Data:JSON.stringify({}), Name:'Loop', Button:'Loop' };
  const kept = run([copy('s1','G2',OLD,slide), copy('s2','G2','fake-other-file',slide)], { systems:['DAK'] });
  assert.deepEqual(kept.dels.sort(), ['b1','o1']); assert.deepEqual(kept.retire, []);  // a slideshow still shows it
});

test('a typed length reads as the run of show shows it', () => {
  assert.deepEqual(['30',':30','75','1:15',' ','1:75','soon','0'].map(C.adLength), [':30',':30','1:15','1:15','',null,null,null]);
});
