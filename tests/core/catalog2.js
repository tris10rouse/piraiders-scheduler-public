const E = require('./_engine.js');
const { C, T, assert, base, model, localOf, ctx } = E;
const SCH = require('../../tools/engine_schemas.js');

const NOW = '2026-10-09T10:00';
const ID1 = '11111111-1111-4111-8111-111111111111', ID2 = '22222222-2222-4222-8222-222222222222';
const SECRET = C.engineHexBytes('ab'.repeat(32));
const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });
const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', '', 'BD0001'),
    sys('BD0012', 'Switcher', 'Switcher', 'Test Stadium'));
  return db;
};
const plan2 = M => ({ version: 2, systems: C.engineCatalogPlan(M, [{ id: ID1, board: 'BD0011' }], {}).systems });
const sels2 = (db, M) => C.engineSelections(M || model(db), { localOf, plan: plan2(M || model(db)) });
const on = (r, ev) => r.events.find(e => e.eventKey === ev).selections.map(s => [s.origin, s.button.displayLabel, s.board.boardKey]);
const caps = (o, keyId) => C.engineReportSign(Object.assign({ contractVersion: 'piraiders-engine-capabilities/1', installationId: ID1, engineVersion: '1.4.0', writtenAt: '2026-12-04T15:00:00Z',
  catalogs: ['piraiders-event-catalog/1', 'piraiders-event-catalog/2'] }, o || {}), SECRET, keyId || 'k1');

T('Q-073 part 7: a capabilities file counts only with its pairing’s mac, its own machine and the agreed shape', () => {
  const key = { keyId: 'k1', secret: SECRET }, read = (m, o) => C.engineCapsRead(JSON.stringify(m), Object.assign({ installationId: ID1, key }, o || {}));
  assert.deepEqual(read(caps()), { ok: true, catalogs: ['piraiders-event-catalog/1', 'piraiders-event-catalog/2'], why: '' });
  const tampered = caps(); tampered.catalogs = ['piraiders-event-catalog/2'];
  assert.equal(read(tampered).why, 'auth.mac', 'a file that fails its mac is ignored');
  assert.equal(read(caps({}, 'k2')).why, 'auth.keyId', 'signed with an earlier pairing');
  assert.equal(read(caps(), { installationId: ID2 }).why, 'installationId', 'another machine’s file');
  assert.equal(read(caps({ note: 'x' })).why, 'an extra field note');
  assert.equal(read(caps({ catalogs: ['piraiders-event-catalog/2', 'piraiders-event-catalog/2'] })).why, 'catalogs', 'each once');
  assert.equal(C.engineCapsRead('not json', { installationId: ID1, key }).ok, false);
});

T('Q-073 part 7: version 2 once a machine paired on an NDI Playback Engine row reads it; the systems list every Engine row with its machines', () => {
  const db = db0(); db.Boards.push(sys('BD0013', 'Gym Engine', 'NDI Playback Engine', 'Test Gym'), sys('BD0014', 'Gym Daktronics', 'Daktronics Playback', 'Test Gym'));
  const M = model(db), V2 = ['piraiders-event-catalog/1', 'piraiders-event-catalog/2'];
  assert.equal(C.engineCatalogPlan(M, [], {}).version, 1, 'nothing paired: version 1, as before');
  const machines = [{ id: ID1, board: 'BD0011' }, { id: ID2, board: 'BD0013' }, { id: '33333333-3333-4333-8333-333333333333', board: 'BD0014' }];
  assert.equal(C.engineCatalogPlan(M, machines, { [ID1]: V2 }).version, 2, 'the gym Engine hasn’t said it reads version 2: the stadium one still gets its games');
  assert.equal(C.engineCatalogPlan(M, machines, { [machines[2].id]: V2 }).version, 1, 'a Daktronics machine’s courier doesn’t count');
  const p = C.engineCatalogPlan(M, machines, { [ID1]: V2, [ID2]: V2 });
  assert.equal(p.version, 2);
  assert.deepEqual(p.systems, [{ systemKey: 'BD0011', displayName: 'Stadium Engine', installationIds: [ID1] }, { systemKey: 'BD0013', displayName: 'Gym Engine', installationIds: [ID2] }]);
  assert.equal(C.engineCatalogPlan(M, machines, { [ID1]: ['piraiders-event-catalog/1'], [ID2]: ['piraiders-event-catalog/1'] }).version, 1, 'files that drop version 2 go back to version 1');
});

T('Q-073 part 7: each media goes to the Engine systems it plays on; a game with no playback system keeps the unresolved form', () => {
  const db = db0(), r = sels2(db);
  assert.deepEqual(on(r, 'EV9701').filter(x => x[0] === 'event'), [['event', 'Senior Night', 'BD0011'], ['event', 'Walk-on.png', 'BD0011']],
    'the slideshow and the still on the Engine; the video (no Engine video yet) and the web link nowhere; nothing for the Daktronics or the Switcher');
  const ev = r.events.find(e => e.eventKey === 'EV9701').event;
  assert.deepEqual(Object.keys(ev).slice(-4), ['playbackSystems', 'eventBoard', 'eligibility', 'timing'], 'playbackSystems just before eventBoard');
  assert.deepEqual(ev.playbackSystems.map(p => p.boardKey), ['BD0010', 'BD0011', 'BD0012'], 'every playback system at its venue, of any kind');
  assert.deepEqual(ev.eventBoard, { boardKey: 'BD0011', displayName: 'Stadium Engine' }, 'the venue’s Engine when his pick is a scoreboard');
  const away = r.events.find(e => e.eventKey === 'EV9702');
  assert.deepEqual(away.event.playbackSystems, []); assert.equal(away.event.eventBoard.boardKey, null);
  assert.deepEqual(away.selections.map(s => [s.board.boardKey, s.unresolved]), [[null, true]], 'version 1’s unresolved form');
});

T('Q-073 part 7: one media on two Engine systems is two selections; dragged off the Engine it isn’t sent; his pick of a system wins', () => {
  const db = db0(); db.Boards.push(sys('BD0013', 'Second Engine', 'NDI Playback Engine', 'Test Stadium'));
  const walk = db['Event Files'].find(x => x['File Key'] === 'EF9708');
  let r = C.engineSelections(model(db), { localOf, plan: { version: 2, systems: C.engineCatalogPlan(model(db), [], {}).systems } });
  const two = r.events.find(e => e.eventKey === 'EV9701').selections.filter(s => s.button.displayLabel === 'Walk-on.png');
  assert.deepEqual(two.map(s => s.board.boardKey), ['BD0011', 'BD0013']);
  assert.equal(two[0].identityTuple[4], two[1].identityTuple[4], 'the same button identity'); assert.notEqual(two[0].selectionId, two[1].selectionId);
  walk.Data = C.mediaPlaysData('', ['BD0010', 'BD0013']);
  r = C.engineSelections(model(db), { localOf, plan: { version: 2, systems: C.engineCatalogPlan(model(db), [], {}).systems } });
  assert.deepEqual(r.events.find(e => e.eventKey === 'EV9701').selections.filter(s => s.button.displayLabel === 'Walk-on.png').map(s => s.board.boardKey), ['BD0013']);
  walk.Data = C.mediaPlaysData('', ['BD0010']);
  r = sels2(db);
  assert.ok(!on(r, 'EV9701').some(x => x[1] === 'Walk-on.png'), 'on the Daktronics only: the courier’s list, not the Engine catalog');
});

T('Q-073 part 7: a group rule’s media reaches its games on the Engine; a season button goes to the Engine that serves its board', () => {
  const db = db0();
  db['Event Files'].push(Object.assign({}, db['Event Files'].find(x => x['File Key'] === 'EF9708'), { 'File Key': 'EFR001', 'Event Key': '', Name: 'Team intro.png', 'Drive ID': 'DRV_EFR001_xxxxxx',
    'Season From': '07-01', Data: '{"piraiders.group":{"sport":"Football","from":"2026-10-01"}}' }));
  db.Boards.find(b => b['Board Key'] === 'BD0011').Serves = 'BD0001; BD0002';
  const r = sels2(db);
  assert.ok(on(r, 'EV9704').some(x => x[0] === 'event' && x[1] === 'Team intro.png' && x[2] === 'BD0011'), 'the rule reaches a coming Football game');
  assert.ok(on(r, 'EV9701').some(x => x[1] === 'Team intro.png'));
  assert.deepEqual(on(r, 'EV9701').filter(x => x[0] === 'season'), [['season', 'Sponsors', 'BD0011']], 'the ribbon board’s Sponsors on the Engine serving it; the board no Engine serves: not sent');
  const v1 = C.engineSelections(model(db), { localOf });
  assert.ok(!on(v1, 'EV9704').some(x => x[1] === 'Team intro.png'), 'version 1 is as it was: no rules');
});

T('Q-073 part 7 bug-check: two Boards rows with one Engine key are one system, listed once on the catalog and on each game, one selection each', () => {
  const db = db0(); db.Boards.push(sys('BD0011', 'Dup Engine', 'NDI Playback Engine', 'Test Stadium'));
  const M = model(db), plan = C.engineCatalogPlan(M, [], {});
  assert.deepEqual(plan.systems.map(s => s.systemKey), ['BD0011']);
  const r = C.engineSelections(M, { localOf, plan: { version: 2, systems: plan.systems } }), e = r.events.find(x => x.eventKey === 'EV9701');
  assert.deepEqual(e.event.playbackSystems.map(p => p.boardKey), ['BD0010', 'BD0011', 'BD0012']);
  const ids = e.selections.map(s => s.selectionId); assert.equal(new Set(ids).size, ids.length, 'no selection twice');
});

T('Q-073 part 7: the same media on the game’s own Engine has the same selectionId in both versions', () => {
  const db = db0(); db.Events.find(e => e['Event Key'] === 'EV9701').Board = 'BD0011';
  const id = r => r.events.find(e => e.eventKey === 'EV9701').selections.find(s => s.button.displayLabel === 'Senior Night').selectionId;
  assert.equal(id(C.engineSelections(model(db), { localOf })), id(sels2(db)));
});

T('Q-073 part 7: catalog version 2: systems, each game’s playback systems, and only entries on its Engine systems; an older tombstone’s event is brought to version 2', () => {
  const db = db0(), M = model(db), plan = plan2(M), r = C.engineSelections(M, { localOf, plan }), entries = {};
  r.events.forEach(e => e.selections.forEach(s => { const m = C.engineManifest(s, ctx(1)); entries[s.selectionId] = C.engineCatalogEntry(m, 'e'.repeat(64)); }));
  const v1 = C.engineSelections(M, { localOf }), old = v1.events.find(e => e.eventKey === 'EV9701');
  const tm = C.engineTombstone(C.engineManifest(old.selections[0], ctx(1)), ctx(2));
  const gone = Object.assign({}, old.event, { eventKey: 'EV9799', eventBoard: { boardKey: 'BD0011', displayName: 'Stadium Engine' } });
  const tombs = [{ eventKey: 'EV9799', event: gone, entry: Object.assign(C.engineCatalogEntry(tm, 'f'.repeat(64)), { identityTuple: ['2026-2027', 'EV9799', 'BD0011', 'event', 'x'], targetBoardKey: 'BD0011' }), removedAt: '2026-10-08T09:00' }];
  const cat = C.engineCatalog(r, { feedId: E.FEED, epoch: 1, catalogSequence: 3, generatedAt: '2026-10-09T15:00:00Z', entries, tombstones: tombs, now: NOW, plan });
  assert.equal(cat.contractVersion, 'piraiders-event-catalog/2');
  assert.deepEqual(SCH.check('catalog-2', cat), [], 'the Engine’s schema, copied byte for byte');
  assert.deepEqual(Object.keys(cat), ['contractVersion', 'feedId', 'epoch', 'catalogSequence', 'generatedAt', 'sourceVersion', 'schoolYear', 'systems', 'events']);
  assert.deepEqual(cat.systems, [{ systemKey: 'BD0011', displayName: 'Stadium Engine', installationIds: [ID1] }]);
  cat.events.forEach(ce => {
    const keys = ce.playbackSystems.map(p => p.boardKey);
    assert.ok(!ce.eventBoard.boardKey || keys.includes(ce.eventBoard.boardKey), ce.eventKey + ': its eventBoard is one of its playback systems');
    ce.selections.forEach(s => assert.ok(s.targetBoardKey === null ? !keys.length : keys.includes(s.targetBoardKey) && s.targetBoardKey === 'BD0011', ce.eventKey + ' ' + s.targetBoardKey));
  });
  const g = cat.events.find(e => e.eventKey === 'EV9799');
  assert.deepEqual(g.playbackSystems, [{ boardKey: 'BD0011', displayName: 'Stadium Engine' }]); assert.equal(g.selections.length, 1, 'its tombstone is still listed');
  assert.throws(() => C.engineCatalog(v1, { feedId: E.FEED, epoch: 1, catalogSequence: 3, generatedAt: 'x', entries, now: NOW, plan }), /other catalog version/);
  const c1 = C.engineCatalog(v1, { feedId: E.FEED, epoch: 1, catalogSequence: 3, generatedAt: '2026-10-09T15:00:00Z', entries: {}, tombstones: [Object.assign({}, tombs[0], { event: Object.assign({ playbackSystems: [] }, gone) })], now: NOW });
  assert.equal(c1.contractVersion, 'piraiders-event-catalog/1'); assert.ok(!('systems' in c1)); assert.deepEqual(SCH.check('catalog', c1), []); assert.ok(c1.events.every(e => !('playbackSystems' in e)), 'version 1 never carries playbackSystems');
});
