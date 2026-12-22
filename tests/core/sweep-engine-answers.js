const S = require('./_shared.js');
const { T, assert, C } = S;
const deq = assert.deepStrictEqual;
const DAY = 86400000, NOW = Date.parse('2026-12-19T09:00:00Z');
const gen = seq => 'e1-g' + String(seq).padStart(10, '0') + '-abcdef012345';
const sha = c => c.repeat(64) + '.png';
const selA = 'sel_' + 'a'.repeat(32), selB = 'sel_' + 'b'.repeat(32);
const catalog = sels => JSON.stringify({ schema: 'piraiders-event-catalog/2', epoch: 1, catalogSequence: 9, events: [{ eventKey: 'k1', selections: sels.map(s =>
  ({ selectionId: s[0], generation: gen(s[1]), generationSequence: s[1] })) }] });

T('Q-091: the catalog’s generation for each selection (an unreadable catalog is null)', () => {
  deq(C.engineSweepCatalog(catalog([[selA, 5], [selB, 2]])), { [selA]: [5], [selB]: [2] });
  deq(C.engineSweepCatalog(JSON.stringify({ events: [] })), {});
  deq([C.engineSweepCatalog('{'), C.engineSweepCatalog('{}'), C.engineSweepCatalog('null')], [null, null, null]);
});
T('Q-091 (the Engine’s condition): a generation the catalog names never moves, even above current.json’s, and the assets it names stay', () => {
  const g = [1, 2, 3, 4].map(n => ({ name: gen(n), created: NOW - (44 - n) * DAY }));
  const refs = { [selA + '/' + gen(1)]: [sha('1')], [selA + '/' + gen(2)]: [sha('1')], [selA + '/' + gen(3)]: [sha('1')], [selA + '/' + gen(4)]: [sha('4')] };
  const o = { sels: { [selA]: { current: 3, gens: g } }, refs, assets: [{ name: sha('1'), created: NOW - 60 * DAY }, { name: sha('4'), created: NOW - 60 * DAY }], now: NOW, graceDays: 7 };
  deq(C.engineSweepPlan(o).gens.map(x => x.name), [gen(4)], 'before: the never-committed rule moves it');
  const p = C.engineSweepPlan(Object.assign({}, o, { catalog: { [selA]: [4] } }));
  deq([p.gens, p.assets], [[], []], 'the catalog names 4: it and its asset stay');
  const g8 = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ name: gen(n), created: NOW - (60 - n) * DAY }));
  deq(C.engineSweepPlan({ sels: { [selA]: { current: 8, gens: g8 } }, refs: {}, assets: [], now: NOW, graceDays: 7, catalog: { [selA]: [2] } }).gens.map(x => x.name), [gen(4), gen(3), gen(1)]);
  deq(C.engineSweepPlan(Object.assign({}, o, { catalog: { [selB]: [4] } })).gens.map(x => x.name), [gen(4)]);
});
T('Q-091: a catalog.json that can’t be read (null) moves no generation that sweep, so every asset a generation names stays', () => {
  const g = [1, 2, 3, 4, 5, 6].map(n => ({ name: gen(n), created: NOW - (60 - n) * DAY }));
  const refs = {}; g.forEach(x => { refs[selA + '/' + x.name] = [sha('1')]; });
  const assets = [{ name: sha('1'), created: NOW - 60 * DAY }, { name: sha('9'), created: NOW - 60 * DAY }];
  const o = { sels: { [selA]: { current: 6, gens: g } }, refs, assets, now: NOW, graceDays: 7 };
  deq(C.engineSweepPlan(o).gens.length, 2, 'readable (no catalog.json): 1 and 2 move');
  const p = C.engineSweepPlan(Object.assign({}, o, { catalog: null }));
  deq([p.gens, p.assets], [[], [sha('9')]], 'only an asset no generation names');
});
