/* The hourly runs (gas/Hourly.gs): a slow or stopped job never keeps the others from their turn. */
'use strict';
const { T, assert } = require('./_shared.js'), { world } = require('./_server.js');
const KEY = 'PR_TEST_RUN', MIN = 60000;
/** Jobs a, b, c… that take the given minutes; ran holds the names in order. */
function run(w, minutes, hooks = {}) {
  const ran = [], jobs = Object.keys(minutes).map(n => [n, 'Job ' + n, () => { ran.push(n); w.ms += minutes[n] * MIN; if (hooks[n]) hooks[n](); }]);
  return { ran, go:() => w.gas.hourlyRun_(KEY, jobs, w.ms) };
}

T('hourly: with time for all, every job runs once from the top and nothing is left noted', () => {
  const w = world(), r = run(w, { a:0, b:1, c:0 }), out = r.go();
  assert.deepEqual(r.ran, ['a', 'b', 'c']); assert.equal(out.left, 0); assert.equal(w.props[KEY], undefined);
  r.go(); assert.deepEqual(r.ran, ['a', 'b', 'c', 'a', 'b', 'c']);
});
T('hourly: jobs there was no time for go first in the next run', () => {
  const w = world(), r = run(w, { a:2, b:2, c:0, d:0 });
  assert.equal(r.go().left, 2); assert.deepEqual(r.ran, ['a', 'b']);
  assert.equal(r.go().left, 0); assert.deepEqual(r.ran, ['a', 'b', 'c', 'd', 'a', 'b']);
});
T('hourly: a job Google stops goes last the next time, so the ones after it run every hour', () => {
  const w = world();
  const r = run(w, { a:0, slow:5, c:0, d:0 });
  // a stopped run ends without reaching any catch or finally: its note is all that is left
  w.props[KEY] = JSON.stringify({ on:'slow' });
  for (let hour = 0; hour < 3; hour++) { r.go(); w.props[KEY] = JSON.stringify({ on:'slow' }); }
  assert.deepEqual(r.ran, [].concat(...Array(3).fill(['c', 'd', 'a', 'slow'])));
});
T('hourly: a job is noted before it starts, and one that throws stops nothing', () => {
  const w = world(); let seen = '';
  const r = run(w, { a:0, b:0, c:0 }, { a() { throw new Error('No such mailbox: someone@home.example.invalid'); }, b() { seen = w.props[KEY]; } });
  assert.equal(r.go().left, 0); assert.deepEqual(r.ran, ['a', 'b', 'c']); assert.deepEqual(JSON.parse(seen), { on:'b' });
  assert.ok(w.errors.some(e => /^Job a: No such mailbox/.test(e)) && !w.errors.some(e => /@home/.test(e)), 'logged, without the address');
});
T('hourly: a late start still runs one job, and a note naming a job that is gone starts at the top', () => {
  const w = world(), r = run(w, { a:0, b:0 });
  w.props[KEY] = JSON.stringify({ next:'removed' }); r.go(); assert.deepEqual(r.ran, ['a', 'b']);
  w.props[KEY] = JSON.stringify({ on:'removed' }); r.go(); assert.deepEqual(r.ran, ['a', 'b', 'a', 'b']);
  w.props[KEY] = 'not json'; r.go(); assert.equal(r.ran.length, 6);
  const jobs = [['x', 'X', () => r.ran.push('x')], ['y', 'Y', () => r.ran.push('y')]];
  assert.equal(w.gas.hourlyRun_(KEY, jobs, w.ms - 5 * MIN).left, 1); assert.equal(r.ran.pop(), 'x');
});
T('hourly: the real runs reach every job, and an unused feature logs nothing', () => {
  const w = world();
  for (const [list, key, go] of [['HOURLY_JOBS', 'PR_HOURLY', 'triggerSync_'], ['HIRING_JOBS', 'PR_HOURLY_HIRING', 'hiringTick_']]) {
    const names = [...w.gas[list].map(j => j[0])], ran = [];
    assert.equal(new Set(names).size, names.length, 'each job has its own name');
    w.gas[list].forEach(j => { const f = j[2]; j[2] = s => { ran.push(j[0]); return f(s); }; });
    w.gas[go]();
    assert.deepEqual(ran, names); assert.equal(w.props[key], undefined);
  }
  assert.deepEqual(w.errors, []);
});
