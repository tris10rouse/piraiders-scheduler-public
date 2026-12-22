const E = require('./_engine.js');
const { C, T, assert, base, model, localOf, NOW } = E;

const hisDb = () => {
  const db = base();
  db.Boards = [C.boardRow({ key: 'BD0009', name: 'Stadium NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0010', name: 'Stadium Daktronics', kind: 'Daktronics Playback', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0011', name: 'Example Machine', kind: 'Daktronics Playback', venue: 'Test Stadium' })];
  db['Board Buttons'] = [];
  db.Events.forEach(e => { if (/^EV97/.test(e['Event Key'])) e.Board = ''; });
  return db;
};
const ENG = '0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', DAK = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c50';
const eng = o => [Object.assign({ id: ENG, board: 'BD0009', engine: true, catalog2: true, paired: { keyId: 'k1' } }, o || {}), { id: DAK, board: 'BD0010', engine: false, paired: { keyId: 'k1' } }];

T('Q-096: his shape (an Engine row and two Daktronics rows, no scoreboard rows): an Engine that reads the new game list gets its stadium games with nothing ticked, so no “Tick the scoreboards” line', () => {
  const M = model(hisDb());
  const id = '0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b9', plan = C.engineCatalogPlan(M, [{ id, board: 'BD0009' }], { [id]: [C.ENGINE_CATALOG_2] });
  assert.equal(plan.version, 2);
  const r = C.engineSelections(M, { localOf, plan });
  assert.ok(r.events.find(e => e.eventKey === 'EV9701').selections.some(s => s.board.boardKey === 'BD0009'), 'the stadium game’s media goes to the Engine row');
  assert.deepEqual(C.engineServesNothingRows(M, eng(), NOW), [], 'no line: the Engine is sent its games');
});

T('Q-096: the line stays exactly where it is true: an Engine on the old game list with nothing to tick asks for the update; one with a scoreboard to tick keeps “Tick the scoreboards”; a row with no Venue asks for one', () => {
  const M = model(hisDb());
  const old = C.engineServesNothingRows(M, eng({ catalog2: false }), NOW);
  assert.deepEqual(old.map(r => [r.id, r.board, r.title]), [['engine-serves:' + ENG, 'BD0009', 'Update the Engine on Stadium NDI']]);
  assert.match(old[0].sub, /Update now/); assert.doesNotMatch(old[0].sub, /tick the|Serves\./i);
  const db = hisDb(); db.Events.find(e => e['Event Key'] === 'EV9701').Board = 'BD0009';
  assert.deepEqual(C.engineServesNothingRows(model(db), eng({ catalog2: false }), NOW), [], 'a coming game on its own row');
  const db2 = hisDb(); db2.Boards.push(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' }));
  assert.equal(C.engineServesNothingRows(model(db2), eng({ catalog2: false }), NOW)[0].title, 'Tick the scoreboards Stadium NDI serves');
  const db3 = hisDb(); db3.Boards[0].Venue = '';
  const nv = C.engineServesNothingRows(model(db3), eng(), NOW);
  assert.deepEqual(nv.map(r => r.title), ['Pick the Venue of Stadium NDI']); assert.match(nv[0].sub, /no Venue/);
});

T('Q-096: a Daktronics copies only for the scoreboards it serves: with no scoreboard row it reads no list (so Health check asks for one; Today’s Engine line never names it)', () => {
  const M = model(hisDb());
  assert.equal(C.courierBoardList(M, 'BD0010', { localOf, nowMs: Date.parse('2026-10-09T15:00:00Z'), listSequence: 1, drive: () => ({ why: 'x' }), versions: {} }).list, null);
  assert.deepEqual(C.engineServesNothingRows(M, [{ id: DAK, board: 'BD0010', engine: false, paired: { keyId: 'k1' } }], NOW), []);
});

T('Q-096 review: a scoreboard row that isn’t in use doesn’t count: Core’s one rule (boardScoreboardsInUse) says none, so an old Engine with nothing to tick asks for the update', () => {
  const db = hisDb(); db.Boards.push(Object.assign(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' }), { Active: false }));
  const M = model(db);
  assert.deepEqual(C.boardScoreboardsInUse(M), [], 'its only scoreboard row has In use unticked');
  assert.deepEqual(C.engineServesNothingRows(M, eng({ catalog2: false }), NOW).map(r => r.title), ['Update the Engine on Stadium NDI']);
  db.Boards[3].Active = true;
  assert.deepEqual(C.boardScoreboardsInUse(model(db)).map(b => b.key), ['BD0001']);
});

T('Q-096 review: the page decides the catalog version as the server does (every paired Engine machine on version 2): Engine A reads it, Engine B is paired but never heard, so A is sent nothing and the line names B', () => {
  const A = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01', B = '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e02';
  const db = hisDb(); db.Boards.push(C.boardRow({ key: 'BD0012', name: 'Arena NDI', kind: 'NDI Playback Engine', venue: 'Test Arena' }));
  const M = model(db);
  const L = [{ id: A, board: 'BD0009', engine: true, catalog2: true, paired: { keyId: 'k1' }, name: 'Stadium NDI' },
    { id: B, board: 'BD0012', engine: false, catalog2: false, paired: { keyId: 'k2' }, name: 'Arena NDI' }];
  const plan = C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), { [A]: [C.ENGINE_CATALOG_2] });
  assert.equal(plan.version, 1);
  const r = C.engineSelections(M, { localOf, plan, boards: C.engineServedBoards(M, L) });
  assert.ok(!r.events.some(e => e.selections.length), 'the version 1 catalog is empty');
  const rows = C.engineServesNothingRows(M, L, NOW);
  assert.deepEqual(rows.map(x => [x.id, x.machine, x.blocked, x.title]), [['engine-update:' + B, B, [A], 'Arena NDI hasn’t been heard from yet']]);
  assert.match(rows[0].sub, /Stadium NDI is sent nothing/); assert.match(rows[0].sub, /Start the Engine on Arena NDI/);
  L[1].engine = true;
  const up = C.engineServesNothingRows(M, L, NOW);
  assert.ok(up.some(x => x.title === 'Update the Engine on Arena NDI'), up.map(x => x.title).join(' | '));
  assert.ok(!up.some(x => /Stadium NDI/.test(x.title)), 'A itself needs nothing');
  L[1].catalog2 = true;
  assert.deepEqual(C.engineServesNothingRows(M, L, NOW), []);
  L[1].catalog2 = false; L[1].engine = false;
  assert.equal(C.playbackHealth(M, M.boardByKey.BD0009, L, NOW).state, 'bad');
});

const A3 = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01', G3 = '4d5e6f7a-8b9c-4dae-9f01-3b4c5d6e7f03', B3 = '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e02';
const threeDb = () => {
  const db = hisDb();
  db.Boards = [C.boardRow({ key: 'BD0009', name: 'Stadium NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' }),
    C.boardRow({ key: 'BD0013', name: 'Gym NDI', kind: 'NDI Playback Engine', venue: 'Test Gym' }),
    C.boardRow({ key: 'BD0012', name: 'Arena NDI', kind: 'NDI Playback Engine', venue: 'Test Arena' })];
  return db;
};
const three = bEngine => {
  const heard = '2026-10-09T09:58:00', paired = k => ({ keyId: k, at: '2026-10-09T09:00:00' });
  return [{ id: A3, board: 'BD0009', engine: true, catalog2: true, paired: paired('k1'), heard, name: 'Stadium NDI' },
    { id: G3, board: 'BD0013', engine: true, catalog2: true, paired: paired('k1'), heard, name: 'Gym NDI' },
    { id: B3, board: 'BD0012', engine: !!bEngine, catalog2: false, paired: paired('k2'), heard: bEngine ? heard : '', name: 'Arena NDI' }];
};
const orders = L => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => o.map(i => Object.assign({}, L[i])));

T('Q-096 review 2: B never heard holds the new list back from A and G: one line names both, and Health is bad for each, in any order of machines', () => {
  const M = model(threeDb());
  assert.equal(C.engineCatalogPlan(M, three().map(m => ({ id: m.id, board: m.board })), { [A3]: [C.ENGINE_CATALOG_2], [G3]: [C.ENGINE_CATALOG_2] }).version, 1, 'the premise: version 1, so A and G get nothing');
  orders(three()).forEach(L => {
    const rows = C.engineServesNothingRows(M, L, NOW);
    assert.deepEqual(rows.map(x => [x.id, x.machine, x.blocked, x.title]), [['engine-update:' + B3, B3, [A3, G3].sort(), 'Arena NDI hasn’t been heard from yet']], L.map(m => m.name).join());
    assert.match(rows[0].sub, /The Engines on Gym NDI and Stadium NDI read the app’s new game list/);
    assert.match(rows[0].sub, /so Gym NDI and Stadium NDI are sent nothing\./);
    ['BD0009', 'BD0013'].forEach(k => assert.deepEqual(C.playbackHealth(M, M.boardByKey[k], L, NOW), { state: 'bad', line: '1 problem: see Today' }, k));
  });
  const one = C.engineServesNothingRows(M, three().filter(m => m.id !== G3), NOW);
  assert.deepEqual(one.map(x => [x.id, x.blocked]), [['engine-update:' + B3, [A3]]]);
  assert.match(one[0].sub, /The Engine on Stadium NDI reads .*so Stadium NDI is sent nothing\./);
});

T('Q-096 review 2: B heard on the old Engine: its own “Update the Engine” line also carries A and G, and Health is bad for each, in any order of machines', () => {
  const M = model(threeDb());
  orders(three(true)).forEach(L => {
    const rows = C.engineServesNothingRows(M, L, NOW);
    assert.deepEqual(rows.map(x => [x.id, x.machine, x.blocked, x.title]), [['engine-serves:' + B3, B3, [A3, G3].sort(), 'Update the Engine on Arena NDI']], L.map(m => m.name).join());
    assert.match(rows[0].sub, /Until it does, Gym NDI and Stadium NDI are sent nothing too, though their Engines read the new list\. Press Update now on /);
    ['BD0009', 'BD0013', 'BD0012'].forEach(k => assert.deepEqual(C.playbackHealth(M, M.boardByKey[k], L, NOW), { state: 'bad', line: '1 problem: see Today' }, k));
  });
  const L = three(true); L[2].catalog2 = true;
  assert.deepEqual(C.engineServesNothingRows(M, L, NOW), []);
  ['BD0009', 'BD0013', 'BD0012'].forEach(k => assert.equal(C.playbackHealth(M, M.boardByKey[k], L, NOW).state, 'ok', k));
});

const heardAt = '2026-10-09T09:58:00', pairedK = k => ({ keyId: k, at: '2026-10-09T09:00:00' });
T('Q-096 review 3: version 2, an Engine heard on a Daktronics Playback row is in no systems entry, so it keeps every game sent: no line and no Health problem', () => {
  const ENG2 = '5e6f7a8b-9c0d-4ebf-8a12-4c5d6e7f8a04', DAK2 = '6f7a8b9c-0d1e-4fc0-9b23-5d6e7f8a9b05';
  const mk = scoreboard => {
    const db = base();
    db.Boards = [C.boardRow({ key: 'BD0010', name: 'Test NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' }),
      C.boardRow({ key: 'BD0011', name: 'Dak PC', kind: 'Daktronics Playback', venue: 'Test Stadium' })];
    if (scoreboard) db.Boards.push(C.boardRow({ key: 'BD0001', name: 'Stadium board', venue: 'Test Stadium' }));
    db.Events.forEach(e => { if (/^EV97/.test(e['Event Key'])) e.Board = ''; });
    return model(db);
  };
  const L = [{ id: ENG2, board: 'BD0010', engine: true, catalog2: true, paired: pairedK('k1'), heard: heardAt, name: 'Test NDI' },
    { id: DAK2, board: 'BD0011', engine: true, catalog2: true, paired: pairedK('k2'), heard: heardAt, name: 'Dak PC' }];
  [false, true].forEach(sb => {
    const M = mk(sb);
    const plan = C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), { [ENG2]: [C.ENGINE_CATALOG_2], [DAK2]: [C.ENGINE_CATALOG_2] });
    assert.equal(plan.version, 2); assert.deepEqual(plan.systems.map(x => x.installationIds), [[ENG2]], 'the premise: Dak PC is in no systems entry');
    assert.ok(C.engineSelections(M, { localOf, plan }).events.some(e => e.selections.length), 'the premise: the catalog sends games');
    assert.deepEqual(C.engineServesNothingRows(M, L, NOW).map(r => r.title), [], sb ? 'with a scoreboard row' : 'no scoreboard row');
    assert.doesNotMatch(C.playbackHealth(M, M.boardByKey.BD0011, L, NOW).line, /problem/);
  });
});

T('Q-096 review 3: version 1, every machine keeps the whole catalog: an old Engine with nothing ticked gets what another Engine serves, so no line, nobody listed as blocked, no Health problem', () => {
  const OA = '7a8b9c0d-1e2f-4ad1-8c34-6e7f8a9b0c06', OB = '8b9c0d1e-2f3a-4be2-9d45-7f8a9b0c1d07';
  const db = base();
  db.Boards = [C.boardRow({ key: 'BD0001', name: 'Stadium board', venue: 'Test Stadium' }),
    Object.assign(C.boardRow({ key: 'BD0010', name: 'Stadium NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' }), { Serves: 'BD0001' }),
    C.boardRow({ key: 'BD0012', name: 'Press box NDI', kind: 'NDI Playback Engine', venue: 'Test Stadium' })];
  const M = model(db);
  const L = [{ id: OA, board: 'BD0010', engine: true, catalog2: false, paired: pairedK('k1'), heard: heardAt, name: 'Stadium NDI' },
    { id: OB, board: 'BD0012', engine: true, catalog2: false, paired: pairedK('k2'), heard: heardAt, name: 'Press box NDI' }];
  const plan = C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), {});
  assert.equal(plan.version, 1); assert.deepEqual(C.boardServes(M, 'BD0010'), ['BD0001']);
  assert.ok(C.engineSelections(M, { localOf, plan, boards: C.engineServedBoards(M, L) }).events.some(e => e.selections.length), 'the premise: the version 1 catalog sends games');
  assert.deepEqual(C.engineServesNothingRows(M, L, NOW), [], 'two old Engines');
  assert.doesNotMatch(C.playbackHealth(M, M.boardByKey.BD0012, L, NOW).line, /problem/);
  L[1].catalog2 = true;
  assert.deepEqual(C.engineServesNothingRows(M, L, NOW), [], 'nobody blocked');
  assert.doesNotMatch(C.playbackHealth(M, M.boardByKey.BD0012, L, NOW).line, /problem/);
  db.Boards[1].Serves = '';
  const M2 = model(db);
  assert.ok(!C.engineSelections(M2, { localOf, plan, boards: C.engineServedBoards(M2, L) }).events.some(e => e.selections.length), 'the premise: now empty');
  assert.ok(C.engineServesNothingRows(M2, L, NOW).length > 0);
});

T('Q-096 review 4: version 2, the Engine row has a Venue but In use unticked: it is sent no games, so “Tick In use on <machine>”, and Health is bad', () => {
  const db = hisDb(); db.Boards[0].Active = false;
  const M = model(db), L = eng();
  const plan = C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), { [ENG]: [C.ENGINE_CATALOG_2] });
  assert.equal(plan.version, 2);
  assert.ok(!C.engineSelections(M, { localOf, plan }).events.some(e => e.selections.some(s => s.board.boardKey === 'BD0009')), 'the premise: no game goes to the Engine row');
  const rows = C.engineServesNothingRows(M, L, NOW);
  assert.deepEqual(rows.map(r => [r.id, r.board, r.title]), [['engine-serves:' + ENG, 'BD0009', 'Tick In use on Stadium NDI']]);
  assert.match(rows[0].sub, /In use unticked, so the Engine is sent no games\./);
  assert.equal(C.playbackHealth(M, M.boardByKey.BD0009, L, NOW).state, 'bad');
  db.Boards[0].Active = true;
  assert.deepEqual(C.engineServesNothingRows(model(db), L, NOW), []);
});

T('Q-096 review 4: an Engine on a Daktronics Playback row with the old game list and nothing to tick: “Set the Kind of <machine> to NDI Playback Engine”, and Health is bad', () => {
  const M = model(hisDb());
  const L = [{ id: DAK, board: 'BD0010', engine: true, catalog2: true, paired: { keyId: 'k1' }, name: 'Stadium Daktronics' }];
  assert.equal(C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), { [DAK]: [C.ENGINE_CATALOG_2] }).version, 1, 'the premise: no Engine row in the plan');
  const rows = C.engineServesNothingRows(M, L, NOW);
  assert.deepEqual(rows.map(r => [r.id, r.board, r.title]), [['engine-serves:' + DAK, 'BD0010', 'Set the Kind of Stadium Daktronics to NDI Playback Engine']]);
  assert.match(rows[0].sub, /has Kind Daktronics Playback, so the Engine is sent nothing\./);
  assert.equal(C.playbackHealth(M, M.boardByKey.BD0010, L, NOW).state, 'bad');
});

T('Q-096 review 4: “<machine> hasn’t been heard from yet” gives one action (start the Engine), never a second one about the Kind', () => {
  const A = '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d01', B = '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e02';
  const db = hisDb(); db.Boards.push(C.boardRow({ key: 'BD0012', name: 'Arena NDI', kind: 'NDI Playback Engine', venue: 'Test Arena' }));
  const L = [{ id: A, board: 'BD0009', engine: true, catalog2: true, paired: { keyId: 'k1' }, name: 'Stadium NDI' },
    { id: B, board: 'BD0012', engine: false, catalog2: false, paired: { keyId: 'k2' }, name: 'Arena NDI' }];
  const r = C.engineServesNothingRows(model(db), L, NOW)[0];
  assert.equal(r.title, 'Arena NDI hasn’t been heard from yet');
  assert.match(r.sub, /Start the Engine on Arena NDI so it reports to the app\.$/); assert.doesNotMatch(r.sub, /Kind/);
});

T('Q-096 review 5: a scoreboard row ticked under Serves but not in use sends the Engine nothing, so it doesn’t stop the line (version 1: an old Engine asks for the update; Playback Systems says so too)', () => {
  const db = hisDb(); db.Boards[0].Serves = 'BD0001';
  db.Boards.push(Object.assign(C.boardRow({ key: 'BD0001', name: 'Video board', venue: 'Test Stadium' }), { Active: false }));
  const M = model(db), L = eng({ catalog2: false }).slice(0, 1);
  const plan = C.engineCatalogPlan(M, L.map(m => ({ id: m.id, board: m.board })), {});
  assert.equal(plan.version, 1);
  assert.deepEqual(C.engineSelections(M, { localOf, plan, boards: C.engineServedBoards(M, L) }).events.filter(e => e.selections.length), []);
  assert.deepEqual(C.engineServesNothingRows(M, L, NOW).map(r => r.title), ['Update the Engine on Stadium NDI']);
  assert.equal(C.playbackHealth(M, M.boardByKey.BD0009, L, NOW).state, 'bad');
  db.Boards[3].Active = true;
  assert.deepEqual(C.engineServesNothingRows(model(db), L, NOW), []);
});
