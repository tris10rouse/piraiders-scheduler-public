const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const NOW = '2026-10-09T10:00', Y = '2026-2027';
const SP = { key: 'SP0901', name: 'Smith Dental', when: '' };
const db0 = o => {
  o = o || {};
  const db = base();
  db.Boards.push(C.boardRow({ key: 'BD0013', name: 'Stadium Daktronics', kind: 'Daktronics Playback', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0014', name: 'Stadium TriCaster', kind: 'Switcher', venue: 'Test Stadium' }));
  db.Sponsors = [Object.assign(C.sponsorRow(null, { key: SP.key, name: SP.name, types: 'Football' }), o.sponsor || {})];
  db['Event Files'].push(C.adRow(null, SP, { key: 'EF9900', year: Y, name: 'Smith Dental 15s.mp4', driveId: 'DRV_SMITH_15s', playsAs: 'Video', now: NOW }));
  return db;
};
const ad = M => C.byEventMedia(M).filter(x => x.ad && x.ad.key === 'EF9900');
const put = (db, M, plan, ev) => {
  let n = 0; const key = () => 'EF99' + (50 + n++);
  plan.add.forEach(a => db['Event Files'].push(C.byEventNewRow({ key: key(), year: Y, event: ev, kind: a.kind || a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: NOW, from: a.from, data: a.data })));
  C.byEventAdRows(M, plan, key, NOW).forEach(r => db['Event Files'].push(r));
};

T('Q-173: a sponsor’s ad this year is in the Media Organizer’s list, its sponsor named, not approved yet said', () => {
  const M = model(db0()), L = ad(M);
  assert.equal(L.length, 1, 'listed once');
  assert.deepEqual([L[0].label, L[0].kind, L[0].ad.sponsor, L[0].ad.approved, L[0].games], ['Smith Dental 15s.mp4', 'video', 'Smith Dental', false, []]);
  assert.ok(L[0].ids.indexOf('id:DRV_SMITH_15s') >= 0, 'by its Drive file, so its folder groups it');
});

T('Q-173: a retired ad, a read (no file) and a sound file are not listed', () => {
  const db = db0();
  db['Event Files'].push(C.adRow(null, SP, { key: 'EF9901', year: Y, name: 'Smith read', playsAs: 'Read', copy: 'Visit Smith Dental.', now: NOW }),
    C.adRow(null, SP, { key: 'EF9902', year: Y, name: 'Smith radio.mp3', driveId: 'DRV_SMITH_mp3', playsAs: 'Audio', now: NOW }));
  db.Settings.push({ Setting: C.RETIRED_KEY, Value: C.retiredAdd({}, [{ id: 'DRV_SMITH_15s', name: 'Smith Dental 15s.mp4', what: 'ad' }], NOW), Notes: '' });
  const M = model(db);
  assert.ok(C.sponsorAdIndex(M)[SP.key].find(a => a.driveId === 'DRV_SMITH_15s').retired, 'the fixture retires it');
  assert.deepEqual(C.byEventMedia(M).filter(x => x.ad).map(x => x.label), []);
});

T('Q-173: dropped on a game, the ad plays on its board and is the sponsor’s ad on that game too (Library › Sponsors, the TriCaster)', () => {
  const db = db0(), M = model(db), m = ad(M)[0];
  const plan = C.byEventDrop(M, 'EV9701', m, '');
  assert.ok(plan.ok && !plan.already, plan.msg);
  assert.equal(plan.add.length, 1);
  assert.deepEqual(plan.adOn, ['EV9701']);
  put(db, M, plan, 'EV9701');
  const M2 = model(db), rows = db['Event Files'].filter(r => r['Event Key'] === 'EV9701' && r['Drive ID'] === 'DRV_SMITH_15s');
  assert.deepEqual(rows.map(r => [r.Kind, r['Sponsor Key'] || '', r['Ad Key'] || '']).sort(), [['Board', '', ''], ['Media', SP.key, 'EF9900']], 'a board copy and the sponsor’s ad');
  assert.deepEqual(C.sponsorAdIndex(M2)[SP.key][0].events.map(e => e.key), ['EV9701'], 'Library › Sponsors has it on the game');
  const it = C.byEventGame(M2, 'EV9701').items.find(x => x.label === 'Smith Dental 15s.mp4');
  assert.deepEqual(it.on, ['BD0013'], 'it plays on the Daktronics');
  const L = ad(M2); assert.equal(L.length, 1, 'still one item'); assert.deepEqual(L[0].games, ['EV9701']);
  const again = C.byEventDrop(M2, 'EV9701', L[0], '');
  assert.ok(again.ok && again.already, 'a second drop changes nothing');
  assert.deepEqual(C.byEventAdRows(M2, again, () => 'EFX', NOW), []);
});

T('Q-173: on the TriCaster only (placed from its sponsor), a drop on the game adds the board copy and no second sponsor row', () => {
  const db = db0(); let M = model(db);
  C.adOnGameRows(M, C.sponsorAdIndex(M)[SP.key][0], ['EV9701'], () => 'EF9940', NOW).forEach(r => db['Event Files'].push(r));
  M = model(db);
  const L = ad(M); assert.deepEqual(L[0].games, ['EV9701'], 'its game counts');
  const plan = C.byEventDrop(M, 'EV9701', L[0], '');
  assert.ok(plan.ok && !plan.already); assert.equal(plan.add.length, 1); assert.deepEqual(plan.adOn || [], []);
});

T('Q-173: already on the board but not the sponsor’s ad there: the drop puts the sponsor’s ad on, nothing else', () => {
  const db = db0();
  db['Event Files'].push(C.eventFileRow({ key: 'EF9941', year: Y, event: 'EV9704', kind: 'Board', name: 'Smith Dental 15s.mp4', driveId: 'DRV_SMITH_15s', now: NOW }));
  const M = model(db), L = ad(M);
  assert.equal(L.length, 1, 'the board copy and the ad are one item'); assert.equal(L[0].ad.sponsor, 'Smith Dental');
  const plan = C.byEventDrop(M, 'EV9704', L[0], '');
  assert.ok(plan.ok && !plan.already); assert.deepEqual([plan.add.length, plan.adOn], [0, ['EV9704']]);
  assert.equal(C.byEventAdToast(M, plan), ' Smith Dental’s ad is on that game in Sponsors too.');
  assert.deepEqual(C.playbackDropWords(M, 'EV9704', L[0], ''), { state: 'add', title: 'Already here', sub: 'adds Smith Dental’s ad on Sponsors' }, 'the card says what the drop does');
});

T('Q-173: a sponsor that is turned off gets only the board copy', () => {
  const M = model(db0({ sponsor: { Active: false } })), plan = C.byEventDrop(M, 'EV9701', ad(M)[0], '');
  assert.ok(plan.ok); assert.equal(plan.add.length, 1); assert.deepEqual(plan.adOn || [], []);
  assert.equal(C.byEventAdToast(M, plan), '');
});

T('Q-173: on the selection and on a group, each coming game gets the sponsor’s ad too', () => {
  const db = db0(), M = model(db), m = ad(M)[0];
  const s = C.byEventSelDrop(M, ['EV9701', 'EV9704'], m, '');
  assert.ok(s.ok && !s.already);
  assert.deepEqual(s.plans.map(p => p.plan.adOn), [['EV9701'], ['EV9704']]);
  const g = C.byEventGroupOf(C.byEventTree(C.byEventGames(M)), 'Football');
  const plan = C.byEventGroupDrop(M, g, m);
  assert.ok(plan.ok, plan.msg);
  assert.deepEqual(plan.adOn.slice().sort(), plan.pool.map(e => e.key).sort(), 'every coming game it reaches');
  assert.ok(plan.adOn.length > 1);
  assert.equal(C.byEventAdToast(M, plan), ' Smith Dental’s ad is on ' + plan.adOn.length + ' of those games in Sponsors too.');
});
