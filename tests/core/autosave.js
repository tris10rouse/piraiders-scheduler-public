const S = require('./_shared.js');
const { C, T, assert } = S;

T('R-132: Autosave is on and waits 10 s when the settings are blank; Off, FALSE and odd waits read as you would expect', () => {
  assert.deepEqual(C.autosaveOptions({}), { on: true, wait: 10 });
  assert.deepEqual(C.autosaveOptions(null), { on: true, wait: 10 });
  assert.deepEqual(C.autosaveOptions({ Autosave: 'FALSE', 'Autosave Wait': '30' }), { on: false, wait: 30 });
  assert.deepEqual(C.autosaveOptions({ Autosave: 'TRUE', 'Autosave Wait': '60' }), { on: true, wait: 60 });
  assert.equal(C.autosaveOptions({ 'Autosave Wait': '7' }).wait, 10, 'only 5, 10, 30 or 60');
  assert.equal(C.autosaveOptions({ 'Autosave Wait': 'soon' }).wait, 10);
  assert.equal(C.autosaveOptions({ Autosave: false }).on, false, 'a real FALSE from the Sheet');
  assert.deepEqual(C.AUTOSAVE_WAITS, [5, 10, 30, 60]);
});

T('R-132: it saves once the wait has passed since the last edit, and says how long is left before that', () => {
  const o = { on: true, pending: 2, lastEditAt: 1000000, wait: 10 };
  assert.deepEqual(C.autosaveDue(Object.assign({ now: 1004000 }, o)), { due: false, inMs: 6000, retry: false, why: 'wait' });
  assert.equal(C.autosaveDue(Object.assign({ now: 1010000 }, o)).due, true);
  assert.equal(C.autosaveDue(Object.assign({}, o, { now: 1010000, wait: 30 })).inMs, 20000);
  assert.equal(C.autosaveDue(Object.assign({}, o, { now: 1010000, wait: 9 })).due, true, 'an odd wait counts as 10 s');
});

T('R-132: never by itself while off, with nothing waiting, read-only, mid-save, while typing or with a window of its own open', () => {
  const o = { on: true, pending: 1, lastEditAt: 0, now: 999999, wait: 10 };
  [['on', false, 'off'], ['pending', 0, 'nothing'], ['readOnly', true, 'readOnly'], ['busy', true, 'busy'], ['typing', true, 'typing'], ['windowOpen', true, 'window']].forEach(([k, v, why]) => {
    const r = C.autosaveDue(Object.assign({}, o, { [k]: v }));
    assert.equal(r.due, false, k); assert.equal(r.inMs, null, k); assert.equal(r.why, why, k);
  });
});

T('R-132: a failed save tries again after 30 seconds, then 2 minutes, then waits for you', () => {
  const o = { on: true, pending: 1, lastEditAt: 0, wait: 10, failedAt: 500000 };
  assert.deepEqual(C.autosaveDue(Object.assign({}, o, { tries: 1, now: 510000 })), { due: false, inMs: 20000, retry: true, why: 'retry' });
  assert.equal(C.autosaveDue(Object.assign({}, o, { tries: 1, now: 530000 })).due, true);
  assert.equal(C.autosaveDue(Object.assign({}, o, { tries: 2, now: 530000 })).inMs, 90000);
  assert.equal(C.autosaveDue(Object.assign({}, o, { tries: 2, now: 620000 })).due, true);
  const stop = C.autosaveDue(Object.assign({}, o, { tries: 3, now: 9e9 }));
  assert.equal(stop.due, false); assert.equal(stop.inMs, null); assert.equal(stop.why, 'failed');
});
