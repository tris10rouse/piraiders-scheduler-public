const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const NOW = '2026-10-09T10:00';
const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });
const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', '', 'BD0001'),
    sys('BD0012', 'Switcher', 'Switcher', 'Test Stadium'), sys('BD0013', 'Arena laptop', 'Daktronics Playback', 'Test Arena'),
    Object.assign(sys('BD0014', 'Old replay', 'Replay', 'Test Stadium'), { Active: false }));
  return db;
};


T('Q-074: a system’s game days are its venue’s games, coming then past (newest first), each with the media on that system', () => {
  const M = model(db0()), D = C.playbackGameDays(M, 'BD0010');
  assert.ok(D.coming.length >= 2 && D.past.length >= 1, JSON.stringify([D.coming.length, D.past.length]));
  assert.ok(D.coming.every(g => g.date >= '2026-10-09') && D.past.every(g => g.date < '2026-10-09'));
  assert.ok(D.past.every((g, i) => !i || D.past[i - 1].date >= g.date), 'past: newest first');
  const g1 = D.coming.concat(D.past).find(g => g.key === 'EV9701');
  assert.deepEqual(g1.media.map(x => x.label), ['Hype', 'Walk-on.png'], 'a picture and a video play on Daktronics by default');
  assert.deepEqual(C.playbackGameDays(M, 'BD0012').coming.find(g => g.key === 'EV9701').media, [], 'the Switcher only by dragging');
  assert.deepEqual(C.playbackGameDays(M, 'BD0013'), { coming: [], past: [] });
});

T('Q-074: a system’s health follows the machine rows: by hand, reading, not paired, silent, a problem, waiting, online', () => {
  const d0 = db0(); d0.Boards.find(r => r['Board Key'] === 'BD0010').Serves = 'BD0001';
  const M = model(d0), b = k => M.boardByKey[k];
  assert.deepEqual(C.playbackHealth(M, b('BD0012'), [], NOW), { state: 'off', line: 'No courier yet · load by hand' });
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), null, NOW), { state: 'wait', line: 'Reading…' });
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), [], NOW), { state: 'off', line: 'Not paired' });
  const m = o => Object.assign({ id: 'M1', board: 'BD0010', name: 'Stadium Daktronics', paired: { at: '2026-10-01T08:00' }, heard: '2026-10-09T09:58', problems: [], held: [] }, o);
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), [m()], NOW), { state: 'ok', line: 'Courier online' });
  assert.deepEqual(C.playbackHealth(M, b('BD0011'), [m({ board: 'BD0011', engine: true })], NOW), { state: 'ok', line: 'Engine online' });
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), [m({ heard: '2026-10-09T07:15' })], NOW), { state: 'bad', line: 'Not heard from since Oct 9, 7:15 AM' });
  const held = C.playbackHealth(M, b('BD0010'), [m({ held: [{ board: 'BD0001', fileKey: 'F1', version: 2, eventKey: 'EV9701', until: '2026-10-09T22:00', name: 'Hype' }] })], NOW);
  assert.deepEqual(held, { state: 'warn', line: '1 waiting until after the game' });
  const served = C.playbackHealth(M, b('BD0011'), [m({ board: 'BD0011', engine: true })], NOW);
  assert.equal(served.state, 'ok');
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), [], NOW, 'Timed out'), { state: 'warn', line: 'Couldn’t read the machines' });
  assert.deepEqual(C.playbackHealth(M, b('BD0010'), [m()], NOW, 'Timed out'), { state: 'ok', line: 'Courier online' }, 'a machine already known stays as it was');
  assert.deepEqual(C.playbackHealth(M, b('BD0012'), [m({ board: 'BD0012' })], NOW), { state: 'warn', line: 'A machine is paired on this row: set its Kind in Settings' });
  const db = db0(); db.Boards.find(r => r['Board Key'] === 'BD0011').Serves = '';
  const M2 = model(db);
  assert.deepEqual(C.playbackHealth(M2, M2.boardByKey.BD0011, [m({ board: 'BD0011', engine: true })], NOW), { state: 'bad', line: '1 problem: see Today' }, 'an Engine that serves nothing is Today’s red row');
  const M0 = model(db0());
  assert.deepEqual(C.playbackHealth(M0, M0.boardByKey.BD0010, [m()], NOW), { state: 'bad', line: '1 problem: see Today' }, 'Q-107: a Daktronics that serves no scoreboard gets no files');
});

T('Q-074: the drop card says what a drop would do; a repeat says "Already here · nothing will change"; a slideshow can’t go on Daktronics', () => {
  const M = model(db0()), walk = C.byEventMedia(M).find(x => x.label === 'Walk-on.png');
  assert.deepEqual(C.playbackDropWords(M, 'EV9701', walk, ''), { state: 'already', title: 'Already here', sub: 'nothing will change' });
  assert.deepEqual(C.playbackDropWords(M, 'EV9701', walk, 'BD0010'), { state: 'already', title: 'Already here', sub: 'nothing will change' });
  assert.deepEqual(C.playbackDropWords(M, 'EV9701', walk, 'BD0012'), { state: 'add', title: 'Just this game, Switcher', sub: 'Oct 23 · plays on Switcher' });
  const other = C.byEventGames(M).find(g => g.key !== 'EV9701');
  const w = C.playbackDropWords(M, other.key, walk, '');
  assert.equal(w.state, 'add'); assert.equal(w.title, 'Just this game');
  assert.match(w.sub, /plays on NDI Playback Engine, Daktronics Playback$/, 'the systems with a courier that can play a picture');
  const show = Object.assign({}, walk, { kind: 'slideshow' });
  assert.deepEqual(C.playbackDropWords(M, other.key, show, 'BD0010'), { state: 'no', title: 'Can’t go here', sub: 'Daktronics Playback can’t play slideshows.' });
});

T('Q-074: Only <bubble> keeps the media on that venue’s games, on that system, or on that game', () => {
  const M = model(db0()), walk = C.byEventMedia(M).find(x => x.label === 'Walk-on.png');
  const has = pick => C.playbackOnlyIds(M, pick).some(i => walk.ids.indexOf(i) >= 0);
  assert.ok(has({ venue: 'test stadium' })); assert.ok(has({ sys: 'BD0010' })); assert.ok(has({ game: 'EV9701' }));
  assert.ok(!has({ sys: 'BD0012' }), 'not on the Switcher'); assert.ok(!has({ venue: 'test arena' })); assert.ok(!has({ game: 'EV9704' }));
  assert.deepEqual(C.playbackOnlyIds(M, null), []);
});
