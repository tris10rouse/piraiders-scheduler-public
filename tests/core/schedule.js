const S = require('./_shared.js');
const { C, T, assert } = S;

const shifts = [{ key: 'a', cancelled: false }, { key: 'b', cancelled: true }, { key: 'c' }, { key: 'd', cancelled: true }];

T('R-129 part 2: Hide cancelled events on the Schedule is off unless the setting says TRUE', () => {
  assert.equal(C.SCHED_HIDE_CANCELLED_KEY, 'Schedule Hide Cancelled');
  assert.equal(C.schedHideCancelled({}), false, 'blank = off (as before)');
  assert.equal(C.schedHideCancelled(null), false);
  assert.equal(C.schedHideCancelled({ 'Schedule Hide Cancelled': 'FALSE' }), false);
  assert.equal(C.schedHideCancelled({ 'Schedule Hide Cancelled': 'TRUE' }), true);
  assert.equal(C.schedHideCancelled({ 'Schedule Hide Cancelled': ' true ' }), true, 'a space or lower case typed in the Sheet');
});

T('R-129 part 2: the Schedule’s shifts drop cancelled ones only when the setting is on, and keep one opened on purpose', () => {
  assert.deepEqual(C.schedShifts(shifts, {}).map(s => s.key), ['a', 'b', 'c', 'd'], 'off: every shift, as before');
  const on = { 'Schedule Hide Cancelled': 'TRUE' };
  assert.deepEqual(C.schedShifts(shifts, on).map(s => s.key), ['a', 'c']);
  assert.deepEqual(C.schedShifts(shifts, on, 'd').map(s => s.key), ['a', 'c', 'd'], 'a cancelled shift opened from its event page stays');
  assert.deepEqual(C.schedShifts(shifts, on, 'zzz').map(s => s.key), ['a', 'c']);
  assert.deepEqual(C.schedShifts(null, on), []);
  assert.equal(shifts.length, 4, 'the list given is not changed');
});
