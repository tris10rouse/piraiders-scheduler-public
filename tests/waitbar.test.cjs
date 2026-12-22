'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

/** The page's own WAIT, with a bar and a clock of its own. */
function page() {
  const src = fs.readFileSync(path.join(__dirname, '../src/app-base.js'), 'utf8');
  const code = src.slice(src.indexOf('const WAIT = {'), src.indexOf('WAIT.wrap(Api);'));
  let now = 0, id = 0; const timers = new Map(), on = new Set();
  const ctx = { BUSY:{ run() {} }, document:{ getElementById: () => ({ classList:{ contains:c => on.has(c), toggle:(c, v) => v ? on.add(c) : on.delete(c) } }) },
    setTimeout:(f, ms) => { timers.set(++id, { at:now + ms, f }); return id; }, clearTimeout:i => timers.delete(i) };
  const WAIT = vm.runInNewContext(code + ';WAIT', ctx);
  return { WAIT, shown: () => on.has('on'), timers,
    pass(ms) { now += ms; [...timers].filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at).forEach(([i, t]) => { if (timers.delete(i)) t.f(); }); } };
}
const settle = () => new Promise(r => setImmediate(r));

test('the bar along the top stops for a call that never answers, and still runs for the next one', async () => {
  const p = page(); let answer;
  const api = { lost: () => new Promise(() => {}), slow: () => new Promise(r => { answer = r; }) };
  p.WAIT.wrap(api);
  api.lost(); p.pass(300);
  assert.equal(p.shown(), true);
  p.pass(p.WAIT.MAX_MS);
  assert.equal(p.shown(), false);
  const got = api.slow(); p.pass(300);
  assert.equal(p.shown(), true);
  answer('done'); assert.equal(await got, 'done'); await settle();
  assert.equal(p.shown(), false);
  assert.equal(p.timers.size, 0);
});

test('an answer after the limit is still used and never ends another call’s bar', async () => {
  const p = page(); let late; const api = { a: () => new Promise(r => { late = r; }), b: () => new Promise(() => {}) };
  p.WAIT.wrap(api);
  const got = api.a(); p.pass(p.WAIT.MAX_MS + 1);
  api.b(); p.pass(300);
  late(7); assert.equal(await got, 7); await settle();
  assert.equal(p.shown(), true);
});
