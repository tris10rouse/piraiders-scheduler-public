const S = require('./_shared.js');
const { C, T, assert } = S;

T('R-160: a saved UTC time shows as the Central date and time, summer and winter', () => {
  assert.equal(C.fmtStamp('2026-11-13T18:31:00.000Z'), 'Fri Nov 13, 12:31 PM', 'winter: UTC-6');
  assert.equal(C.fmtStamp('2026-07-04T17:31:00.000Z'), 'Sat Jul 4, 12:31 PM', 'summer: UTC-5');
  assert.equal(C.fmtStamp('2026-11-14T03:05:00Z'), 'Fri Nov 13, 9:05 PM', 'just after midnight UTC is the evening before in Central');
  assert.equal(C.fmtStamp('2026-03-08T08:30:00.000Z'), 'Sun Mar 8, 3:30 AM', 'the morning clocks spring forward');
  assert.equal(C.fmtStamp('2026-11-13T12:31:00-06:00'), 'Fri Nov 13, 12:31 PM', 'an offset is read too');
});

T('R-160: a date alone shows the date; no zone is Central wall time; empty or junk shows nothing', () => {
  assert.equal(C.fmtStamp('2026-11-13'), 'Fri Nov 13');
  assert.equal(C.fmtStamp('2026-11-13T12:31:00'), 'Fri Nov 13, 12:31 PM');
  ['', null, undefined, 'soon', '2026-13-45', '2026-11-13T25:99Z', '2026-11-13Tnoon'].forEach(v => assert.equal(C.fmtStamp(v), '', JSON.stringify(v)));
});

T('R-160: the same in another zone when one is named (the rule takes a zone; the screen always uses Central)', () => {
  assert.equal(C.fmtStamp('2026-11-13T18:31:00.000Z', 'America/New_York'), 'Fri Nov 13, 1:31 PM');
});
