const S = require('./_shared.js');
const { C, T, NOW, assert, clone, demo } = S;
const X = () => ({ students: ['a', 'b', 'c', 'd', 'e'],
  shifts: { a: 4, b: 4, c: 5, d: 2, e: 0 },
  count: { 'a|b': 4, 'a|c': 3, 'b|c': 2, 'c|d': 2, 'a|d': 1 },
  small: { 'a|b': 1 }, last: {}, pairs: 10, neverSmall: 9, max: 4 });

T('R-134: crewmates counts each student’s crews by the same rules as the pairs (no training days, cancelled or independent)', () => {
  const M = C.buildModel(clone(demo), { now: NOW }), Y = C.crewmates(M);
  assert.deepEqual(Object.keys(Y.shifts).sort(), Y.students.slice().sort(), 'every active student has a count');
  Y.students.forEach(k => {
    const want = M.shifts.filter(sh => !sh.cancelled && sh.mode !== 'Everyone' && !sh.event.independent && C.crewOf(M, sh).some(a => a.student === k));
    const n = new Set(want.map(s => s.key)).size;
    assert.equal(Y.shifts[k], n, k);
  });
  assert.ok(Y.students.some(k => Y.shifts[k] > 0));
  Object.keys(Y.count).forEach(pk => { const [a, b] = pk.split('|'); assert.ok(Y.count[pk] <= Math.min(Y.shifts[a], Y.shifts[b]), pk); });
});

T('R-134: Crewmates facts: "always" = 3+ crews together and 9 of every 10 of the fewer: 4 of 4 and 9 of 10 are, 2 of 2, 3 of 4 and 8 of 9 are not', () => {
  const x = X(); x.shifts.c = 4; x.shifts.a = 4;
  let F = C.crewmateFacts(x);
  assert.deepEqual(F.always.map(p => p.a + p.b + ':' + p.n + '/' + p.of), ['ab:4/4'], '3 of 4 is not');
  assert.ok(!F.always.some(p => p.a === 'c' && p.b === 'd'), '2 of 2 is under 3 crews');
  x.count['a|c'] = 9; x.shifts.a = 10; x.shifts.c = 11; F = C.crewmateFacts(x);
  assert.deepEqual(F.always.map(p => p.a + p.b + ':' + p.n + '/' + p.of), ['ac:9/10', 'ab:4/4'], 'most crews first');
  x.count['a|c'] = 8; x.shifts.a = 9; F = C.crewmateFacts(x);
  assert.deepEqual(F.always.map(p => p.a + p.b), ['ab'], '8 of 9 is not');
  x.shifts.a = 3; x.shifts.b = 3; x.count['a|b'] = 3; x.count['a|c'] = 3; F = C.crewmateFacts(x);
  assert.deepEqual(F.always.map(p => p.a + p.b + ':' + p.n + '/' + p.of), ['ab:3/3', 'ac:3/3'], '3 of 3 is, ties by name');
});

T('R-134: Crewmates facts: never-together pairs, per student counts, most-never first, the caption numbers', () => {
  const F = C.crewmateFacts(X());
  assert.equal(F.never.length, 5, 'b|d, b|e, a|e, c|e, d|e');
  assert.deepEqual(F.per.e.never, ['a', 'b', 'c', 'd']); assert.equal(F.per.e.withN, 0); assert.equal(F.per.e.most, null);
  assert.deepEqual(F.per.a, { crews: 4, withN: 3, of: 4, never: ['e'], most: { key: 'b', n: 4 } });
  assert.deepEqual(F.per.c.most, { key: 'a', n: 3 });
  assert.deepEqual(F.per.d.most, { key: 'c', n: 2 }, 'a tie keeps the first by name only when equal: c (2) beats a (1)');
  assert.deepEqual(F.neverOrder, ['e', 'b', 'd', 'a', 'c'], 'e (4), b and d (2 each, by name), a and c (1)');
  assert.equal(F.pairs, 10); assert.equal(F.neverSmall, 9); assert.deepEqual(F.top, { a: 'a', b: 'b', n: 4 });
});

T('R-134: Crewmates view: Year and School filters narrow the grid and the facts follow; sorts move rows and columns together', () => {
  const M = { studentByKey: { a: { year: 1, school: 'East' }, b: { year: 2, school: 'High' }, c: { year: 3, school: 'East' }, d: { school: 'High' }, e: { year: 1, school: 'High' } } };
  let V = C.crewmateView(M, X(), {});
  assert.deepEqual(V.keys, ['a', 'b', 'c', 'd', 'e'], 'by name');
  V = C.crewmateView(M, X(), { year: 'y1' });
  assert.deepEqual(V.keys, ['a', 'd', 'e'], 'Year 1 = year 1 or blank');
  assert.equal(V.facts.pairs, 3); assert.equal(V.facts.per.a.of, 2); assert.deepEqual(V.facts.per.a.never, ['e'], 'only the students shown');
  V = C.crewmateView(M, X(), { year: 'y2', school: 'East' });
  assert.deepEqual(V.keys, ['c']); assert.equal(V.facts.pairs, 0);
  V = C.crewmateView(M, X(), { sort: 'most' });
  assert.deepEqual(V.keys, ['c', 'a', 'b', 'd', 'e'], 'most crews first, ties by name');
  V = C.crewmateView(M, X(), { sort: 'fewest' });
  assert.deepEqual(V.keys, ['e', 'b', 'd', 'a', 'c'], 'fewest crewmates first: e 0, b 2, d 2, a 3, c 3');
  assert.deepEqual(V.facts.keys, V.keys);
  assert.deepEqual(C.crewmateFacts(X(), ['b', 'zz', 'a']).keys, ['b', 'a'], 'an unknown key is dropped');
});
