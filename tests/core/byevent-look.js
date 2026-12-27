const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const NOW = '2026-10-09T10:00';
const sys = (key, name, kind, venue) => C.boardRow({ key, name, kind, venue });
const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', 'Test Stadium'));
  db['Event Files'].push(C.eventFileRow({ key: 'EF9790', year: '2026-2027', event: '', kind: 'Media', name: 'Spot.mp4', driveId: 'DRV-S', now: NOW }));
  return db;
};
const spotOf = M => C.byEventMedia(M).find(x => x.label === 'Spot.mp4');
const put = (db, plan, event) => plan.add.forEach((a, i) => db['Event Files'].push(C.byEventNewRow({ key: 'EFP' + event + i + db['Event Files'].length, year: '2026-2027', event, kind: a.kind || a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: NOW, from: a.from, data: a.data })));

T('Q-075 part 2: the drop preview on a sport counts its coming games and names the kinds that will play it', () => {
  const M = model(db0()), w = C.byEventDropWords(M, 'grp|Football', spotOf(M));
  assert.deepEqual(w, { state: 'add', title: 'All Football games', n: 3, sub: '3 coming games · plays on Daktronics Playback' }, 'a video plays on the Daktronics where there is one');
});

T('Q-075 part 2: the drop preview counts the games that already have it; once a rule covers it: Already here, nothing will change', () => {
  const db = db0(); let M = model(db);
  put(db, C.byEventDrop(M, 'EV9704', spotOf(M), ''), 'EV9704');
  M = model(db);
  assert.equal(C.byEventDropWords(M, 'grp|Football', spotOf(M)).sub, '3 coming games (1 already has it) · plays on Daktronics Playback');
  const g = C.byEventGroupOf(C.byEventTree(C.byEventGames(M)), 'Football');
  put(db, C.byEventGroupDrop(M, g, spotOf(M)), '');
  M = model(db);
  assert.deepEqual(C.byEventDropWords(M, 'grp|Football', spotOf(M)), { state: 'already', title: 'Already here', sub: 'All 3 coming games already have it · nothing will change', n: 3 });
});

T('Q-075 part 2: the drop preview on a game or one of its systems is the Playback Systems card’s; a place that is gone says so', () => {
  const M = model(db0()), spot = spotOf(M);
  assert.deepEqual(C.byEventDropWords(M, 'game|EV9701', spot), { state: 'add', title: 'Just this game', sub: 'Oct 23 · plays on Daktronics Playback', n: 1 });
  assert.deepEqual(C.byEventDropWords(M, 'sys|EV9701|BD0011', spot), { state: 'add', title: 'Just this game, NDI Playback Engine', sub: 'Oct 23 · plays on NDI Playback Engine', n: 1 }, 'put on the Engine by hand, it plays there');
  assert.equal(C.byEventDropWords(M, 'grp|Not a sport', spot).state, 'no', 'Not a sport is no group of its own');
  assert.equal(C.byEventDropWords(M, 'grp|Football', null).state, 'no');
});

T('Q-075 part 2: a game card’s line: what is on it and the kinds it plays on, short, in the screen’s order; or Nothing yet', () => {
  const db = db0(); let M = model(db);
  assert.equal(C.byEventGameLine(M, 'EV9704'), 'Nothing yet');
  assert.equal(C.byEventGameLine(M, 'EV9701'), '4 media · Engine, Daktronics', 'the fixture’s game with media on both');
  put(db, C.byEventDrop(M, 'EV9704', spotOf(M), 'BD0010'), 'EV9704');
  M = model(db);
  assert.equal(C.byEventGameLine(M, 'EV9704'), '1 media · Daktronics');
  assert.equal(C.byEventGameLine(M, 'EV-NONE'), 'Nothing yet');
});

T('Q-075 part 2: Only <the picked bubble> lists the media on that bubble’s games', () => {
  const db = db0(); let M = model(db);
  put(db, C.byEventDrop(M, 'EV9704', spotOf(M), ''), 'EV9704');
  M = model(db); const ids = spotOf(M).ids, has = pick => C.playbackOnlyIds(M, pick).some(i => ids.indexOf(i) >= 0);
  assert.ok(has({ games: ['EV9701', 'EV9704'] }));
  assert.ok(!has({ games: ['EV9701', 'EV9705'] }), 'not on those games');
});
