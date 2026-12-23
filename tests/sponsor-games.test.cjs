'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027', NOW = '2026-09-17T09:00';
const game = (key, date, home = 'North', away = 'Visitors ' + key, venue = 'Test Stadium', type = 'Football') => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Game ' + key, 'Event Type':type, Venue:venue, 'Home School':home, 'Away School':away, 'Event Start':'19:00' });
const EVENTS = [game('G0','2026-09-10'), game('G1','2026-09-25'), game('G2','2026-10-02','South'), game('G3','2026-10-09','North','South'), game('G4','2026-10-16','North','Visitors','Far Field'), game('V1','2026-10-06','North','Visitors','Test Stadium','Volleyball')];
const AD = { 'File Key':'AD', 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:'Smile', 'Drive ID':'fake-file-old', 'Plays As':'Graphic', 'Sponsor Key':'A', Sponsor:'Maple Dental', 'Ad Key':'AD', 'Ad Copy':'Keep smiling.' };
function build(files, events = EVENTS) {
  return C.buildModel({
    Settings:[{ Setting:'Active School Year', Value:YEAR }], 'School Years':[{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }], Lists:[{ Schools:'North' }, { Schools:'South' }],
    'Event Types':['Football','Volleyball'].map(t => ({ 'Event Type':t, 'Has Opponent':true, 'Staffing Mode':'Crew' })), Venues:[{ Venue:'Test Stadium' }, { Venue:'Far Field' }],
    Boards:[['SB1','Board'], ['SB2','Board'], ['DAK','Daktronics Playback','SB1'], ['NDI','NDI Playback Engine','SB2'], ['TRI','Switcher']].map(([k, kind, serves]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:'Test Stadium', Active:true, Serves:serves || '' })),
    Events:events, Sponsors:[{ 'Sponsor Key':'A', Name:'Maple Dental', Kind:'Sponsor', Active:true, 'Event Types':'Football' }], 'Event Files':files
  }, { year:YEAR, now:NOW });
}
let n = 0;
const key = () => 'K' + ++n;
const apply = (M, o, events) => build(M.db['Event Files'].concat(o.puts).filter(r => !o.dels.includes(r['File Key'])).map(r => Object.assign({}, r, ...o.patches.filter(p => p.key === r['File Key']).map(p => p.fields))), events);
const save = (M, plans, events) => apply(M, C.adPlanOps(M, plans, key, NOW), events);
const patch = (M, list) => build(M.db['Event Files'].map(r => Object.assign({}, r, ...list.filter(p => p.key === r['File Key']).map(p => p.fields))));
const theAd = M => (C.sponsorAdIndex(M).A || [])[0];
const media = M => C.byEventMedia(M).find(m => m.ad);
/** What each place says about the ad on a game: the run of show's files, the sponsor's games, and the playback systems it plays on. */
const says = (M, k) => [C.mediaFiles(M, M.eventByKey[k]).map(f => f.driveId).join(), theAd(M) ? theAd(M).events.some(e => e.key === k) : false, C.byEventGame(M, k).systems.filter(s => s.media.length).map(s => s.key + ':' + s.media.map(x => x.ids[0]).join()).join(' ')];
const ON = id => [id, true, 'DAK:id:' + id + ' NDI:id:' + id], OFF = ['', false, ''];

test('a tick on the sponsor’s page and a drop in the Media Router do the same thing, and either one undoes the other', () => {
  const M = build([AD]), ticked = save(M, C.adOnPlan(M, theAd(M), ['G1']).plans), dropped = save(M, [{ ev:'G1', plan:C.byEventDrop(M, 'G1', media(M), '') }]);
  for (const x of [ticked, dropped]) {
    assert.deepEqual(says(x, 'G1'), ON('fake-file-old'));
    assert.deepEqual(C.adPickGames(x, theAd(x), {}).games.filter(g => g.has).map(g => g.key), ['G1']);
    assert.equal(C.adOnPlan(x, theAd(x), ['G1']).n, 0, 'never twice');
    assert.deepEqual(says(save(x, C.adOffPlan(x, theAd(x), ['G1']).plans), 'G1'), OFF);
    assert.deepEqual(says(save(x, C.byEventSelRemove(x, ['G1'], ['id:fake-file-old']).plans), 'G1'), OFF);
  }
});

test('an ad put on a game before this version gets its playback systems, and one off its last system is off the game', () => {
  let M = build([AD, { ...AD, 'File Key':'A1', 'Event Key':'G1' }]);
  assert.deepEqual(says(M, 'G1'), ['fake-file-old', true, '']);
  M = save(M, C.adOnPlan(M, theAd(M), ['G1']).plans);
  assert.deepEqual(says(M, 'G1'), ON('fake-file-old'));
  const off = (M, sys) => { const it = C.byEventGame(M, 'G1').items[0], p = C.byEventOff(M, 'G1', it.key, sys); return [save(M, [{ ev:'G1', plan:p }]), !!p.adOff]; };
  let r = off(M, 'NDI'); assert.equal(r[1], false); assert.deepEqual(says(r[0], 'G1'), ['fake-file-old', true, 'DAK:id:fake-file-old']);
  r = off(r[0], 'DAK'); assert.equal(r[1], true); assert.deepEqual(says(r[0], 'G1'), OFF);
});

test('an ad with no playback system to take it, a read and a played game still count as on the game', () => {
  const M = build([AD]), on = save(M, C.adOnPlan(M, theAd(M), ['G4', 'G0']).plans);
  assert.deepEqual([says(on, 'G4'), says(on, 'G0')], [['fake-file-old', true, ''], ['fake-file-old', true, '']]);
  const R = build([{ ...AD, 'Drive ID':'', 'Plays As':'Read' }]), read = save(R, C.adOnPlan(R, theAd(R), ['G1']).plans);
  assert.deepEqual(says(read, 'G1'), ['', true, '']);
  assert.deepEqual(says(save(read, C.adOffPlan(read, theAd(read), ['G1']).plans), 'G1'), OFF);
});

test('an ad on a whole sport is on games added later everywhere, and an untick keeps it off that one', () => {
  let M = build([AD]); const more = EVENTS.concat(game('G9','2026-10-23'));
  M = save(M, [{ ev:'', plan:C.byEventGroupDrop(M, { sport:'Football', school:'', gender:'' }, media(M)) }], more);
  assert.deepEqual(says(M, 'G9'), ON('fake-file-old'));
  assert.deepEqual(C.mediaFiles(M, M.eventByKey.G9)[0].copy, 'Keep smiling.');
  assert.deepEqual(says(M, 'V1'), OFF);
  M = save(M, C.adOffPlan(M, theAd(M), ['G9', 'G1']).plans, more);
  assert.deepEqual([says(M, 'G9'), says(M, 'G1'), says(M, 'G2')], [OFF, OFF, ON('fake-file-old')]);
  M = save(M, C.adOnPlan(M, theAd(M), ['G9']).plans, more);
  assert.deepEqual(says(M, 'G9'), ON('fake-file-old'));
});

test('Replace… changes the scoreboards with the run of show, and a played game keeps what ran', () => {
  let M = build([AD]);
  M = save(M, C.adOnPlan(M, theAd(M), ['G1', 'G2']).plans);
  const played = [{ ...AD, 'File Key':'P1', 'Event Key':'G0' }, { 'File Key':'P2', 'School Year':YEAR, 'Event Key':'G0', Kind:'Board', Name:'Smile', Button:'Smile', 'Drive ID':'fake-file-old' }];
  M = build(M.db['Event Files'].concat(played));
  M = patch(M, C.adReplacePlan(M, theAd(M), 'fake-file-new', '', 'image/png').patches);
  assert.deepEqual([says(M, 'G1'), says(M, 'G2')], [ON('fake-file-new'), ON('fake-file-new')]);
  assert.deepEqual(C.byEventGame(M, 'G0').items.map(x => x.ids[0]), ['id:fake-file-old']);
  M = patch(M, C.adReplacePlan(M, theAd(M), 'fake-file-video', '', 'video/mp4').patches);
  assert.deepEqual(says(M, 'G1'), ['fake-file-video', true, 'DAK:id:fake-file-video'], 'a video plays only where videos can');
});

test('a new upload takes the old ad’s place on the scoreboards too', () => {
  let M = build([AD]);
  M = save(M, C.adOnPlan(M, theAd(M), ['G1']).plans);
  M = build(M.db['Event Files'].concat({ ...AD, 'File Key':'NEW', 'Ad Key':'NEW', Name:'Smile two', 'Drive ID':'fake-file-new' }));
  const p = C.adGiveWayPlan(M, M.sponsorByKey.A, C.sponsorAdIndex(M).A.find(a => a.key === 'NEW'), () => 'Q' + ++n, NOW);
  M = patch(build(M.db['Event Files'].filter(r => !p.dels.includes(r['File Key'])).concat(p.puts)), p.swaps);
  assert.deepEqual([says(M, 'G1')[0], says(M, 'G1')[2]], ['fake-file-new', 'DAK:id:fake-file-new NDI:id:fake-file-new']);
});

test('removing an ad leaves nothing of it on any game, scoreboard or sport', () => {
  let M = build([AD]);
  M = save(M, C.adOnPlan(M, theAd(M), ['G1']).plans);
  M = save(M, [{ ev:'', plan:C.byEventGroupDrop(M, { sport:'Football', school:'', gender:'' }, media(M)) }]);
  const left = from => M.db['Event Files'].filter(r => !C.adGoneKeys(M, theAd(M), from).includes(r['File Key'])).map(r => r['File Key']);
  assert.deepEqual([left(''), left('2026-09-17')], [[], ['AD']]);
});

test('the picker lists a school’s games with the crosstown one, by sport, and uploaded media needs nothing more', () => {
  const M = build([AD]), keys = o => C.adPickGames(M, theAd(M), o).games.map(g => g.key);
  assert.deepEqual(keys({ school:'North', type:'Football' }), ['G1', 'G3', 'G4']);
  assert.deepEqual(keys({ school:'South', type:'Football' }), ['G2', 'G3']);
  assert.deepEqual(keys({}), ['G1', 'G2', 'V1', 'G3', 'G4']);
  assert.deepEqual(C.adPickGames(M, theAd(M), {}).past.map(g => g.key), ['G0']);
  const on = save(M, C.adOnPlan(M, theAd(M), ['G1', 'G2']).plans); assert.equal(C.adPickGames(on, theAd(on), { school:'South' }).on, 2, 'its count is every school’s');
  assert.equal(C.sponsorAdIndex(build([{ ...AD, 'Ad Copy':'' }])).A[0].ready, true);
  assert.equal(C.sponsorRow(M, { key:'N', name:'New' })['Plays On'], C.PLAYS_ON[1]);
});

test('setting an ad’s games puts it on exactly those to come, and a second time changes nothing', () => {
  let M = build([AD, { ...AD, 'File Key':'P1', 'Event Key':'G0' }]);
  const set = keys => { const o = C.adSetGames(M, theAd(M), keys, key, NOW); M = apply(M, o); return [o.on, o.off]; };
  assert.deepEqual(set(['G1', 'G2', 'GONE']), [['G1', 'G2'], []]);
  assert.deepEqual(set(['G2', 'G3']), [['G3'], ['G1']]);
  assert.deepEqual(['G0', 'G1', 'G2', 'G3'].map(k => says(M, k)), [['fake-file-old', true, ''], OFF, ON('fake-file-old'), ON('fake-file-old')], 'a played game is left alone');
  const o = C.adSetGames(M, theAd(M), ['G3', 'G2'], key, NOW);
  assert.deepEqual([o.puts, o.patches, o.dels], [[], [], []]);
});

test('an ad says whether it is sponsored or in district', () => {
  const M = build([AD]); assert.equal(media(M).ad.what, 'Sponsored ad');
  const D = { ...M.db, Sponsors:[{ ...M.db.Sponsors[0], Kind:'Organization' }] };
  assert.equal(C.byEventMedia(C.buildModel(D, { year:YEAR, now:NOW })).find(m => m.ad).ad.what, 'In-district ad');
});

/* ---- what the review of this change found */
const FOOTBALL = { sport:'Football', school:'', gender:'' };
const onSport = M => save(M, [{ ev:'', plan:C.byEventGroupDrop(M, FOOTBALL, media(M)) }]);
const LATER = '2026-09-28T09:00';  // G1 has been played
const at = (M, now) => C.buildModel(M.db, { year:YEAR, now });
const applyAt = (M, o, now) => at(apply(M, { puts:o.puts || [], patches:o.patches || o.swaps || [], dels:o.dels || [] }), now);
const boards = (M, k) => C.byEventGame(M, k).items.map(x => [x.label, x.n, x.ids]);

test('two sponsors with one file: one’s ad comes off, is replaced or removed without the other’s', () => {
  let M = build([AD, { ...AD, 'File Key':'BAD', 'Ad Key':'BAD', 'Sponsor Key':'B', Sponsor:'Oak Bank' }]);
  const adOf = k => C.sponsorAdIndex(M)[k][0], has = k => adOf(k).events.map(e => e.key).join();
  M = save(M, C.adOnPlan(M, adOf('A'), ['G1']).plans); M = save(M, C.adOnPlan(M, adOf('B'), ['G1', 'G2']).plans);
  assert.deepEqual([has('A'), has('B')], ['G1', 'G1,G2']); assert.equal(says(M, 'G2')[2], ON('fake-file-old')[2], 'the second sponsor’s is on the scoreboards too');
  const board = M.db['Event Files'].find(r => r.Kind === 'Board' && r['Event Key'] === 'G1')['File Key'];
  assert.ok(!C.adGoneKeys(M, adOf('A'), '').includes(board)); assert.ok(!C.adReplacePlan(M, adOf('A'), 'fake-file-new', '', 'image/png').patches.some(p => p.key === board));
  M = save(M, C.adOffPlan(M, adOf('A'), ['G1']).plans);
  assert.deepEqual([has('A'), has('B'), says(M, 'G1')[2]], ['', 'G1,G2', ON('fake-file-old')[2]]);
});

test('an ad on a whole sport: a replace, a new upload or an inactive sponsor leaves the games already played as they were', () => {
  let M = onSport(build([AD]));
  M = at(build(M.db['Event Files'].filter(r => !(r.Kind === 'Media' && r['Event Key']))), LATER);  // reached by the group alone
  assert.deepEqual([says(M, 'G1'), says(M, 'G2')], [ON('fake-file-old'), ON('fake-file-old')]);
  const R = applyAt(M, C.adReplacePlan(M, theAd(M), 'fake-file-new', '', 'image/png', key, LATER), LATER);
  assert.deepEqual([says(R, 'G1')[0], says(R, 'G1')[2]], ['fake-file-old', ON('fake-file-old')[2]]); assert.deepEqual(says(R, 'G2'), ON('fake-file-new'));
  const I = applyAt(M, { puts:C.adPastRows(M, theAd(M), key, LATER), dels:C.adGoneKeys(M, theAd(M), '2026-09-28') }, LATER);
  assert.deepEqual([says(I, 'G1'), says(I, 'G2')], [ON('fake-file-old'), OFF]);
  const N = at(build(M.db['Event Files'].concat({ ...AD, 'File Key':'NEW', 'Ad Key':'NEW', Name:'Smile two', 'Drive ID':'fake-file-new' })), LATER), nu = C.sponsorAdIndex(N).A.find(a => a.key === 'NEW');
  for (const o of [undefined, { systems:['DAK', 'NDI'] }, { systems:['DAK', 'NDI'], off:true }]) {
    const p = C.adGiveWayPlan(N, N.sponsorByKey.A, nu, key, LATER, o), W = applyAt(N, p, LATER);
    assert.deepEqual([says(W, 'G1')[0], says(W, 'G1')[2]], ['fake-file-old', ON('fake-file-old')[2]]);
    assert.deepEqual([says(W, 'G2')[0], says(W, 'G2')[2]], ['fake-file-new', o && o.off ? '' : ON('fake-file-new')[2]]);
    assert.deepEqual(p.retire.map(x => x.id), ['fake-file-old']);
  }
});

test('a video in a picture’s place stays off the games it was taken off', () => {
  let M = onSport(build([AD])); M = save(M, C.adOffPlan(M, theAd(M), ['G1']).plans); assert.deepEqual(says(M, 'G1'), OFF);
  M = patch(M, C.adReplacePlan(M, theAd(M), 'fake-file-video', '', 'video/mp4').patches);
  assert.deepEqual([says(M, 'G1'), says(M, 'G2')], [OFF, ['fake-file-video', true, 'DAK:id:fake-file-video']]);
});

test('two pieces with one name never become a slideshow', () => {
  const two = build([AD, { ...AD, 'File Key':'VID', 'Ad Key':'VID', 'Drive ID':'fake-file-video', 'Plays As':'Video' }]), taken = {};
  const plans = C.sponsorAdIndex(two).A.map(a => C.adOnPlan(two, a, ['G1'], taken));
  assert.equal(plans[0].no + plans[1].no, 1); const M = save(two, plans[0].plans.concat(plans[1].plans)); assert.deepEqual(boards(M, 'G1').map(x => x[1]), [1]);
  let N = build([AD]); N = save(N, C.adOnPlan(N, theAd(N), ['G1']).plans);
  N = build(N.db['Event Files'].concat({ 'File Key':'HY', 'School Year':YEAR, 'Event Key':'G1', Kind:'Board', Name:'Smile two', Button:'Smile two', 'Drive ID':'fake-file-hype' }, { ...AD, 'File Key':'NEW', 'Ad Key':'NEW', Name:'Smile two', 'Drive ID':'fake-file-new' }));
  N = applyAt(N, C.adGiveWayPlan(N, N.sponsorByKey.A, C.sponsorAdIndex(N).A.find(a => a.key === 'NEW'), key, NOW), NOW);
  assert.deepEqual(boards(N, 'G1').map(x => x[1]), [1, 1]);
});

test('restoring a replaced ad brings back what it was, not only its file', () => {
  let M = build([AD]); M = save(M, C.adOnPlan(M, theAd(M), ['G1']).plans);
  const p = C.adReplacePlan(M, theAd(M), 'fake-file-video', '', 'video/mp4'), after = patch(M, p.patches), back = C.retireRestoreOps(after.db, p.retire[0]);
  const R = patch(after, back.ops.map(o => ({ key:o.k, fields:o.fields })));
  assert.deepEqual(says(R, 'G1'), ON('fake-file-old')); assert.equal(theAd(R).playsAs, 'Graphic');
});

test('a game’s row ahead of the ad’s own still counts the sport’s games, and an untick that can’t be done says why', () => {
  let M = onSport(build([AD])); M = patch(build([{ ...AD, 'File Key':'P1', 'Event Key':'G0' }].concat(M.db['Event Files'])), C.adReplacePlan(M, theAd(M), 'fake-file-new', '', 'image/png').patches);
  const more = apply(M, { puts:[], patches:[], dels:[] }, EVENTS.concat(game('G9','2026-10-23'))); assert.deepEqual(says(more, 'G9'), ON('fake-file-new'));
  const own = onSport(build([AD])), clash = build(own.db['Event Files'].concat({ 'File Key':'HY', 'School Year':YEAR, 'Event Key':'G1', Kind:'Board', Name:'Smile', Button:'Smile', 'Drive ID':'fake-file-hype' }));
  const p = C.adOffPlan(clash, theAd(clash), ['G1']); assert.deepEqual([p.plans, p.no], [[], 1]); assert.match(p.why, /already has other media called Smile/);
});
