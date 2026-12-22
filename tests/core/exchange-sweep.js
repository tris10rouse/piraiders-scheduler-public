const S = require('./_shared.js');
const { T, assert, C } = S;
const deq = assert.deepStrictEqual;
const DAY = 86400000, NOW = Date.parse('2026-12-04T09:00:00Z');
const gen = (seq, fp) => 'e1-g' + String(seq).padStart(10, '0') + '-' + (fp || 'abcdef012345');
const sha = c => c.repeat(64) + '.png';
const gens = n => Array.from({ length: n }, (_, i) => ({ name: gen(i + 1), created: NOW - (60 - i) * DAY }));

T('Q-072: each selection keeps its current generation and the 3 before it; older ones move 30 days after a newer one pushed them out', () => {
  const p = C.engineSweepPlan({ sels: { sel_a: { current: 10, gens: gens(10) } }, refs: {}, assets: [], now: NOW });
  deq(p.gens.map(g => g.name), [gen(6), gen(5), gen(4), gen(3), gen(2), gen(1)]);
  const g2 = gens(10); g2[9].created = NOW - 20 * DAY;
  const p2 = C.engineSweepPlan({ sels: { sel_a: { current: 10, gens: g2 } }, refs: {}, assets: [], now: NOW });
  deq(p2.gens.map(g => g.name), [gen(5), gen(4), gen(3), gen(2), gen(1)], 'generation 5 left when 9 was made, 52 days ago');
  deq(C.engineSweepPlan({ sels: { sel_a: { current: 10, gens: g2 } }, refs: {}, assets: [], now: NOW, graceDays: 7 }).gens.length, 6, '7 days, once the Engine agrees');
});
T('Q-072: never moves a current generation, one with an unknown current, a name outside the grammar, or one whose time isn’t known', () => {
  const g = gens(6).concat([{ name: 'e1-g0000000003-ABC', created: NOW - 90 * DAY }, { name: 'notes', created: NOW - 90 * DAY }]);
  const p = C.engineSweepPlan({ sels: { sel_a: { current: 6, gens: g }, sel_b: { current: NaN, gens: gens(8) }, sel_c: { current: 8, gens: gens(8).map(x => Object.assign({}, x, { created: NaN })) } }, refs: {}, assets: [], now: NOW });
  deq(p.gens, [{ sel: 'sel_a', name: gen(2) }, { sel: 'sel_a', name: gen(1) }]);
  const g3 = gens(6).filter(x => x.name !== gen(6));
  deq(C.engineSweepPlan({ sels: { sel_a: { current: 6, gens: g3 } }, refs: {}, assets: [], now: NOW }).gens.map(x => x.name), [gen(1)]);
});
T('Q-072: a generation never committed (above current.json’s) moves 30 days after it was made', () => {
  const g = gens(3).concat([{ name: gen(4), created: NOW - 31 * DAY }, { name: gen(5), created: NOW - 2 * DAY }]);
  const p = C.engineSweepPlan({ sels: { sel_a: { current: 3, gens: g } }, refs: {}, assets: [], now: NOW });
  deq(p.gens, [{ sel: 'sel_a', name: gen(4) }]);
});
T('Q-072 (bug-check): a selection whose current.json is gone (deleted by hand) keeps every generation and every asset they name', () => {
  const refs = { ['sel_b/' + gen(1)]: [sha('7')] }, p = C.engineSweepPlan({ sels: { sel_b: { current: null, gens: [{ name: gen(1), created: NOW - 90 * DAY }] } }, refs,
    assets: [{ name: sha('7'), created: NOW - 90 * DAY }, { name: sha('8'), created: NOW - 90 * DAY }, { name: sha('8'), created: NOW - 90 * DAY }], now: NOW });
  deq([p.gens, p.assets], [[], [sha('8')]], 'and two files of one name are planned once');
  assert.ok(!C.engineSweepDue({ done: false, error: 'Drive refused', day: '2026-12-04' }, '2026-12-04T15:00:00'), 'a failed sweep waits for the next day, never every run');
  assert.ok(C.engineSweepDue({ done: false, error: 'Drive refused', day: '2026-12-04' }, '2026-12-05T00:10:00'));
  assert.ok(!C.engineSweepDue({ done: true, error: 'Drive refused', day: '2026-12-05' }, '2026-12-05T03:00:00'));
  assert.ok(C.engineSweepDue({ done: false, error: '', day: '' }, '2026-12-04T15:00:00'), 'one cut short (no error) goes on at the next run');
});
T('Q-072: an asset moves only when no generation left in To Engine names it, and it is older than the grace; nothing moves until every manifest is read', () => {
  const refs = {}; gens(10).forEach((g, i) => { refs['sel_a/' + g.name] = [i < 5 ? sha('1') : sha('2')]; });
  refs['sel_b/' + gen(1)] = [sha('3')];
  const assets = [{ name: sha('1'), created: NOW - 60 * DAY }, { name: sha('2'), created: NOW - 60 * DAY }, { name: sha('3'), created: NOW - 60 * DAY },
    { name: sha('4'), created: NOW - 60 * DAY }, { name: sha('5'), created: NOW - 3 * DAY }, { name: sha('6').replace('.png', ' (1).png'), created: NOW - 60 * DAY }];
  const o = { sels: { sel_a: { current: 10, gens: gens(10) }, sel_b: { current: 1, gens: [{ name: gen(1), created: NOW - 60 * DAY }] } }, refs, assets, now: NOW };
  const p = C.engineSweepPlan(o);
  deq([p.gens.length, p.assets, p.unread], [6, [sha('1'), sha('4')], []], '1: only the moved generations named it; 4: nothing names it; 5: too new; (1): not the grammar');
  const r2 = Object.assign({}, refs); delete r2['sel_a/' + gen(8)];
  const p2 = C.engineSweepPlan(Object.assign({}, o, { refs: r2 }));
  deq([p2.assets, p2.unread], [[], ['sel_a/' + gen(8)]], 'a manifest not read yet: no asset moves');
  const left = { sel_a: { current: 10, gens: gens(10).slice(6) }, sel_b: o.sels.sel_b }, r3 = {}; Object.keys(refs).forEach(k => { if (!p.gens.some(g => 'sel_a/' + g.name === k)) r3[k] = refs[k]; });
  const p3 = C.engineSweepPlan({ sels: left, refs: r3, assets: assets.filter(a => p.assets.indexOf(a.name) < 0), now: NOW });
  deq([p3.gens, p3.assets], [[], []]);
});
T('Q-072: a manifest’s asset names; an unreadable one is null', () => {
  deq(C.engineSweepRefs(JSON.stringify({ assets: [{ deliveryPath: 'assets/' + sha('a') }, { deliveryPath: 'assets/' + sha('b') }] })), [sha('a'), sha('b')]);
  deq(C.engineSweepRefs(JSON.stringify({ assets: [] })), []);
  deq([C.engineSweepRefs('{'), C.engineSweepRefs('{}')], [null, null]);
});
T('Q-072: the first sweep runs at once; then once a night between 1:00 and 5:00', () => {
  assert.ok(C.engineSweepDue({}, '2026-12-04T14:00:00'), 'right after the update installs');
  assert.ok(!C.engineSweepDue({ done: true, day: '2026-12-04' }, '2026-12-04T14:00:00'));
  assert.ok(!C.engineSweepDue({ done: true, day: '2026-12-04' }, '2026-12-05T00:45:00'));
  assert.ok(C.engineSweepDue({ done: true, day: '2026-12-04' }, '2026-12-05T01:00:00'));
  assert.ok(!C.engineSweepDue({ done: true, day: '2026-12-05' }, '2026-12-05T03:00:00'), 'once a night');
  assert.ok(!C.engineSweepDue({ done: true, day: '2026-12-04' }, '2026-12-05T05:00:00'));
});
T('Q-072 (part two, once the Engine agrees): a From Engine folder moves only when no row points to it and nothing was written there for 14 days', () => {
  const id = n => '0f1e2d3c-4b5a-4697-8a8b-' + String(n).padStart(12, '0');
  const leaves = [{ name: id(1), created: NOW - 30 * DAY, last: NOW - 20 * DAY }, { name: id(2), created: NOW - 30 * DAY, last: NOW - 2 * DAY }, { name: id(3), created: NOW - 30 * DAY, last: 0 },
    { name: id(4), created: NOW - 3 * DAY, last: 0 }, { name: id(5), created: NOW - 30 * DAY, last: NaN }, { name: 'reports', created: NOW - 30 * DAY, last: 0 }, { name: id(6), created: NOW - 90 * DAY, last: NOW - 90 * DAY }];
  deq(C.engineSweepFrom({ leaves, pointed: [id(6)], now: NOW }), [id(1), id(3)], 'a courier’s folder a row points to stays, however long it has been quiet');
});
