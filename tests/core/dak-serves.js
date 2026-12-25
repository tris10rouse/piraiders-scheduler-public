const E = require('./_engine.js');
const { C, T, assert, base, model, NOW } = E;

const DAK = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c50', DAK2 = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c51', ENG = '0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0';
const hisDb = () => {
  const db = base();
  db.Boards = [C.boardRow({ key: 'BD0009', name: 'Stadium NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0010', name: 'Stadium Daktronics', kind: 'Daktronics Playback', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0011', name: 'Arena Daktronics', kind: 'Daktronics Playback', venue: 'Arena' })];
  db['Board Buttons'] = [];
  return db;
};
const mach = (board, id, o) => Object.assign({ id: id || DAK, board, engine: false, paired: { keyId: 'k1' } }, o || {});

T('a paired Daktronics gets its own files with no scoreboard row; only one with no Venue gets a Today line, one per row', () => {
  const db = hisDb(), rows = (d, L) => C.dakServesNothingRows(model(d), L, NOW);
  assert.deepEqual(rows(db, [mach('BD0010'), mach('BD0009', ENG, { engine: true, catalog2: true })]), []);
  assert.deepEqual(C.boardLists(model(db), 'BD0010'), ['BD0010']);
  db.Boards[1].Venue = '';
  const two = rows(db, [mach('BD0010', DAK2), mach('BD0010', DAK)]);
  assert.deepEqual(two.map(r => [r.id, r.board, r.title, r.sub, r.level, r.blocked]), [['dak-serves:BD0010', 'BD0010', 'Pick the Venue of Stadium Daktronics',
    'It gets no media until then: the app sends it what plays at its venue’s games.', 'bad', [DAK, DAK2].sort()]]);
  assert.deepEqual(rows(db, [mach('BD0010', DAK, { paired: null })]), [], 'not paired');
  assert.deepEqual(rows(db, [mach('BD0010', DAK, { engine: true })]), [], 'an Engine heard on it is the Engine line’s');
  const ro = model(db); ro.readOnly = true; assert.deepEqual(C.dakServesNothingRows(ro, [mach('BD0010')], NOW), [], 'a closed year');
  const off = JSON.parse(JSON.stringify(db)); off.Boards[1].Active = false; assert.deepEqual(rows(off, [mach('BD0010')]), [], 'its row not in use');
  db.Boards.push(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' })); db.Boards[1].Serves = 'BD0001';
  assert.deepEqual(rows(db, [mach('BD0010')]), [], 'an older setup: it takes its place from the scoreboard it serves');
  assert.deepEqual(C.boardLists(model(db), 'BD0010'), ['BD0001']);
  db.Boards[3].Active = false; assert.deepEqual(C.boardLists(model(db), 'BD0010'), ['BD0010', 'BD0001'], 'that scoreboard not in use: its own list');
  assert.deepEqual(rows(db, [mach('BD0010')]), [], 'its games still come by that scoreboard’s venue');
});

T('Q-107: the machine’s Playback Systems status counts the line as a problem', () => {
  const db = hisDb(); db.Boards[1].Venue = ''; const M = model(db), L = [Object.assign(mach('BD0010'), { heard: '2026-10-09T09:55:00' })];
  const h = C.playbackHealth(M, M.boardByKey.BD0010, L, NOW);
  assert.equal(h.state, 'bad'); assert.match(h.line, /1 problem/);
});
