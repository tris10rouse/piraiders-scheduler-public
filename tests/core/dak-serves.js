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
const apply = (db, f) => {  // the page's one undo step, on a copy of the Sheet
  const out = JSON.parse(JSON.stringify(db));
  if (f.put) out.Boards.push(f.put);
  f.patches.forEach(p => Object.assign(out.Boards.find(r => r['Board Key'] === p.key), p.fields));
  return out;
};

T('Q-107: a paired Daktronics that serves no scoreboard in use gets a Today line; one serving a scoreboard in use, an unpaired one, an Engine on the row, or a row not in use get none', () => {
  const db = hisDb(), M = model(db);
  const rows = C.dakServesNothingRows(M, [mach('BD0010'), mach('BD0009', ENG, { engine: true, catalog2: true })], NOW);
  assert.deepEqual(rows.map(r => [r.id, r.board, r.machine, r.title, r.sub, r.level]), [['dak-serves:BD0010', 'BD0010', DAK, 'Stadium Daktronics gets no files',
    'Its courier copies only for a scoreboard, and none is ticked under Serves.', 'bad']]);
  assert.deepEqual(rows[0].fix, { kind: 'add', board: 'BD0010', venue: 'Test Stadium', scoreboard: '', label: 'Add the Test Stadium scoreboard and tick it' });
  assert.deepEqual(C.dakServesNothingRows(M, [mach('BD0010', DAK, { paired: null })], NOW), [], 'not paired');
  assert.deepEqual(C.dakServesNothingRows(M, [mach('BD0010', DAK, { engine: true })], NOW), [], 'an Engine heard on it is the Engine line’s');
  const off = hisDb(); off.Boards[1].Active = false;
  assert.deepEqual(C.dakServesNothingRows(model(off), [mach('BD0010')], NOW), [], 'its row not in use');
  const ok = hisDb(); ok.Boards.push(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' })); ok.Boards[1].Serves = 'BD0001';
  assert.deepEqual(C.dakServesNothingRows(model(ok), [mach('BD0010')], NOW), [], 'it serves a scoreboard in use');
  ok.Boards[3].Active = false;
  assert.equal(C.dakServesNothingRows(model(ok), [mach('BD0010')], NOW).length, 1, 'its only scoreboard isn’t in use: a line');
  const two = C.dakServesNothingRows(M, [mach('BD0010', DAK2), mach('BD0010', DAK)], NOW);
  assert.equal(two.length, 1, 'two machines on one row: one line'); assert.deepEqual(two[0].blocked, [DAK, DAK2].sort());
  const ro = model(db); ro.readOnly = true; assert.deepEqual(C.dakServesNothingRows(ro, [mach('BD0010')], NOW), [], 'a closed year');
});

T('Q-107: the button adds "<Venue> scoreboard" (Kind Board, In use, at the venue) and ticks it under Serves; afterwards the line is gone', () => {
  const db = hisDb(), M = model(db), f = C.dakScoreboardFix(M, 'BD0010', 'BD0012', '2026-10-09T10:00');
  assert.equal(f.put['Board Key'], 'BD0012'); assert.equal(f.put.Name, 'Test Stadium scoreboard'); assert.equal(f.put.Kind, 'Board');
  assert.equal(f.put.Venue, 'Test Stadium'); assert.equal(f.put.Active, true);
  assert.deepEqual(f.patches, [{ key: 'BD0010', fields: { Serves: 'BD0012' } }]);
  assert.match(f.toast, /Test Stadium scoreboard added and ticked under Serves on Stadium Daktronics/);
  const after = model(apply(db, f));
  assert.deepEqual(C.dakServesNothingRows(after, [mach('BD0010')], NOW), [], 'no line once it serves the new scoreboard');
  assert.deepEqual(C.boardServes(after, 'BD0010'), ['BD0012']);
  assert.equal(C.dakScoreboardFix(after, 'BD0010', 'BD0013', ''), null, 'nothing left to do');
  assert.equal(C.dakScoreboardFix(M, 'BD0011', 'BD0012', '').put.Name, 'Arena scoreboard');
});

T('Q-107: a scoreboard row already at the venue is ticked (and put In use when it wasn’t), never a second one added; a row with no Venue asks for one', () => {
  const db = hisDb(); db.Boards.push(Object.assign(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'test stadium' }), { Active: false }));
  const M = model(db), r = C.dakServesNothingRows(M, [mach('BD0010')], NOW)[0];
  assert.deepEqual(r.fix, { kind: 'tick', board: 'BD0010', venue: 'Test Stadium', scoreboard: 'BD0001', label: 'Tick Video board under Serves' });
  const f = C.dakScoreboardFix(M, 'BD0010', 'BD0012', '');
  assert.equal(f.put, null);
  assert.deepEqual(f.patches, [{ key: 'BD0001', fields: { Active: true } }, { key: 'BD0010', fields: { Serves: 'BD0001' } }]);
  assert.deepEqual(C.dakServesNothingRows(model(apply(db, f)), [mach('BD0010')], NOW), []);
  db.Boards[1].Serves = 'BD0001';
  const t = C.dakServesNothingRows(model(db), [mach('BD0010')], NOW)[0];
  assert.equal(t.title, 'Stadium Daktronics gets no files');
  assert.equal(t.sub, 'Video board is ticked under Serves but isn’t In use.');
  assert.deepEqual(t.fix, { kind: 'inuse', board: 'BD0010', venue: 'Test Stadium', scoreboard: 'BD0001', label: 'Put Video board In use' });
  const u = C.dakScoreboardFix(model(db), 'BD0010', 'BD0012', '');
  assert.deepEqual(u, { label: 'In use: Video board', toast: 'Video board put In use, so Stadium Daktronics gets its files. Save to keep it.', put: null,
    patches: [{ key: 'BD0001', fields: { Active: true } }] });
  assert.deepEqual(C.dakServesNothingRows(model(apply(db, u)), [mach('BD0010')], NOW), [], 'no line once it is In use');
  db.Boards.push(C.boardRow({ key: 'BD0002', name: 'Main board', venue: 'Test Stadium' })); db.Boards[1].Serves = '';
  assert.equal(C.dakServesNothingRows(model(db), [mach('BD0010')], NOW)[0].fix.label, 'Tick Main board under Serves');
  const nv = hisDb(); nv.Boards[1].Venue = '';
  const n = C.dakServesNothingRows(model(nv), [mach('BD0010')], NOW)[0];
  assert.equal(n.title, 'Pick the Venue of Stadium Daktronics'); assert.equal(n.fix.kind, 'venue');
  assert.equal(n.sub, 'It gets no files: once it has a Venue, Today offers to add its scoreboard.');
  assert.ok(!/this line/.test(n.sub));
  nv.Boards.push(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' })); nv.Boards[1].Serves = 'BD0001';
  assert.deepEqual(C.dakServesNothingRows(model(nv), [mach('BD0010')], NOW), [], 'no Venue, but a scoreboard in use ticked: it gets files, no line');
  assert.equal(C.dakScoreboardFix(model(nv), 'BD0010', 'BD0012', ''), null);
});

T('Q-107 review 3: every case the line can show has a true sub, and the button stays as the case decides', () => {
  const NONE = 'Its courier copies only for a scoreboard, and none is ticked under Serves.';
  const OFF = 'Its courier copies only for a scoreboard In use, and none ticked under Serves is In use.';
  const sb = (key, name, venue, active) => Object.assign(C.boardRow({ key, name, venue }), { Active: active });
  const cases = [
    ['no Venue', db => { db.Boards[1].Venue = ''; }, 'It gets no files: once it has a Venue, Today offers to add its scoreboard.', 'venue'],
    ['no Venue, another venue’s scoreboard ticked but not In use', db => { db.Boards[1].Venue = ''; db.Boards.push(sb('BD0003', 'Arena board', 'Arena', false)); db.Boards[1].Serves = 'BD0003'; },
      'It gets no files: once it has a Venue, Today offers to add its scoreboard.', 'venue'],
    ['the venue’s scoreboard missing', () => {}, NONE, 'add'],
    ['the venue’s scoreboard missing, another venue’s ticked but not In use', db => { db.Boards.push(sb('BD0003', 'Arena board', 'Arena', false)); db.Boards[1].Serves = 'BD0003'; }, OFF, 'add'],
    ['the venue’s scoreboard unticked', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', true)); }, NONE, 'tick'],
    ['the venue’s scoreboard unticked, another venue’s ticked but not In use', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', true), sb('BD0003', 'Arena board', 'Arena', false)); db.Boards[1].Serves = 'BD0003'; }, OFF, 'tick'],
    ['the venue’s scoreboard not In use and unticked', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', false)); }, NONE, 'tick'],
    ['the venue’s scoreboard ticked but not In use', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', false)); db.Boards[1].Serves = 'BD0001'; }, 'Video board is ticked under Serves but isn’t In use.', 'inuse'],
    ['a second venue scoreboard ticked but not In use, the first In use and unticked', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', true), sb('BD0002', 'Old board', 'Test Stadium', false)); db.Boards[1].Serves = 'BD0002'; }, OFF, 'tick'],
    ['another venue’s scoreboard ticked but not In use, the venue’s not In use and unticked', db => { db.Boards.push(sb('BD0001', 'Video board', 'Test Stadium', false), sb('BD0003', 'Arena board', 'Arena', false)); db.Boards[1].Serves = 'BD0003'; }, OFF, 'tick'],
  ];
  cases.forEach(([what, set, sub, kind]) => {
    const db = hisDb(); set(db);
    const M = model(db), rows = C.dakServesNothingRows(M, [mach('BD0010')], NOW);
    assert.equal(rows.length, 1, what + ': a line');
    assert.equal(rows[0].sub, sub, what); assert.equal(rows[0].fix.kind, kind, what);
    const served = C.boardServes(M, 'BD0010');
    if (rows[0].sub === NONE) assert.deepEqual(served, [], what + ': nothing ticked');
    if (rows[0].sub === OFF) assert.ok(served.length && served.every(k => M.boardByKey[k].active === false), what + ': ticked, none In use');
    if (kind !== 'venue') assert.deepEqual(C.dakServesNothingRows(model(apply(db, C.dakScoreboardFix(M, 'BD0010', 'BD0012', ''))), [mach('BD0010')], NOW), [], what + ': the button clears it');
  });
});

T('Q-107: the machine’s Playback Systems status counts the line as a problem', () => {
  const M = model(hisDb()), L = [Object.assign(mach('BD0010'), { heard: '2026-10-09T09:55:00' })];
  const h = C.playbackHealth(M, M.boardByKey.BD0010, L, NOW);
  assert.equal(h.state, 'bad'); assert.match(h.line, /1 problem/);
});
