const S = require('./_shared.js');
const { T, assert, C } = S;

T('2.96.0 (R-120, 2463): openTimes rounds to tenths, totals the wait up to Page, marks the slowest and handles a missing stage', () => {
  const O = C.openTimes([
    { at: '2026-11-12T08:15', src: 'Drive', ms: { code: 12340, start: 2100, layout: 950, sheet: 6020, build: 1490, updates: 40, page: 3010, sync: 14200 } },
    { at: '2026-11-11T07:50', src: 'cache', ms: { code: 300, start: 2000, layout: 900, sheet: 6100, build: 1500, updates: 50, page: 2900 } },
    { at: '2026-11-10T07:40', ms: { page: 640 } }, null, 'junk', { at: 'x' }
  ], '2.96.0');
  assert.equal(O.rows.length, 4, 'nothing that isn’t an open');
  const a = O.rows[0], cell = (r, k) => r.cells.find(c => c.key === k);
  assert.equal(a.when, 'Thu Nov 12 8:15 AM'); assert.equal(a.src, 'Drive');
  assert.equal(cell(a, 'code').s, '12.3'); assert.equal(cell(a, 'updates').s, '0.0');
  assert.equal(a.total, '26.0', 'code to page, not the sync after it shows');
  assert.ok(cell(a, 'code').slow && !cell(a, 'sync').slow, 'the slowest part of the wait, never the sync after it');
  assert.ok(cell(O.rows[1], 'sheet').slow);
  assert.equal(cell(O.rows[1], 'check').s, '', 'not run: blank');
  assert.equal(O.rows[2].total, '0.6'); assert.equal(O.rows[2].src, '');
  assert.equal(O.rows[3].total, ''); assert.ok(!O.rows[3].cells.some(c => c.slow));
  assert.equal(O.usual.key, 'code'); assert.deepEqual([O.usual.n, O.usual.of], [1, 4], 'ties go to the first stage in order');
  const lines = O.text.split('\n');
  assert.equal(lines[0], 'PiRaiders 2.96.0: opening the app, in seconds (newest first)');
  assert.equal(lines[1], 'When\tTotal\tLoad code\tStart code\tCheck layout\tRead Sheet\tBuild data\tUpdate status\tDraw page\tFill page\tHand over\tDownload and read\tWait for data\tFirst draw\tOpening screen\tSync after\tUpdate check after\tCode from\tFill page by\tApp code from', '2.101.0: Draw page’s four parts after it; R-120 part 2c: how the page was made, last; 5c part 1: Wait for data and Opening screen');
  assert.equal(O.verdict, 'Last open: 26.0 seconds until the app showed; the slowest part: Loading the code (12.3).');
  assert.equal(lines[2], 'Thu Nov 12 8:15 AM\t26.0\t12.3\t2.1\t1.0\t6.0\t1.5\t0.0\t3.0\t\t\t\t\t\t\t14.2\t\tDrive\t\t');
  assert.match(lines[lines.length - 1], /^Usually the slowest: /);
  assert.deepEqual(C.openTimes(null).rows, []); assert.equal(C.openTimes('x').usual, null);
});
