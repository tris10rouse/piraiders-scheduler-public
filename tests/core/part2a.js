const S = require('./_shared.js');
const { T, assert, C } = S;

T('2.101.0 (R-120 part 2a, 2556): with all four parts, they stand in for Draw page in the total and the slowest part, never both', () => {
  const O = C.openTimes([
    { at: '2026-11-13T07:50', src: 'cache', ms: { code: 300, start: 2000, layout: 1000, sheet: 2500, build: 500, updates: 40, page: 30000, fill: 900, hand: 1100, read: 26000, draw: 2000, sync: 9000 } }
  ], '2.101.0');
  const r = O.rows[0], cell = k => r.cells.find(c => c.key === k);
  assert.equal(r.total, '36.3', 'code … updates + the four parts (= Draw page), counted once');
  assert.ok(cell('read').slow, 'the slowest part is Download and read');
  assert.ok(!cell('page').slow, 'not Draw page as well');
  assert.equal(cell('fill').s, '0.9'); assert.equal(cell('hand').s, '1.1'); assert.equal(cell('draw').s, '2.0');
  assert.equal(cell('fill').part, 'page', 'the parts know they are under Draw page');
  assert.equal(O.usual.key, 'read');
  assert.equal(O.verdict, 'Last open: 36.3 seconds until the app showed; the slowest part: Your browser downloading and reading the page (26.0).');
  const lines = O.text.split('\n');
  assert.ok(/\tDraw page\tFill page\tHand over\tDownload and read\tWait for data\tFirst draw\tOpening screen\tSync after\t/.test(lines[1]), lines[1]);
  assert.equal(lines[2], 'Fri Nov 13 7:50 AM\t36.3\t0.3\t2.0\t1.0\t2.5\t0.5\t0.0\t30.0\t0.9\t1.1\t26.0\t\t2.0\t\t9.0\t\tcache\t\t');  // Q-041: App code from, blank  // 5c part 1: Wait for data and Opening screen blank (an open without the Opening screen)  // R-120 part 2c: Fill page by, blank for an open that didn't say
});

T('2.101.0 (R-120 part 2a, 2556): an older open (Draw page only) or one with only some parts still counts Draw page, once', () => {
  const O = C.openTimes([
    { at: '2026-11-13T07:50', ms: { layout: 1000, sheet: 2500, page: 30000, read: 26000, draw: 2000 } },
    { at: '2026-11-12T07:50', ms: { layout: 1000, sheet: 2500, page: 30000 } }                          // 2.100.1
  ], '2.101.0');
  O.rows.forEach(r => {
    assert.equal(r.total, '33.5', 'Draw page, not the parts as well');
    assert.ok(r.cells.find(c => c.key === 'page').slow, 'Draw page is the slowest');
    assert.ok(!r.cells.some(c => c.part && c.slow), 'no part is marked');
  });
  assert.equal(O.rows[0].cells.find(c => c.key === 'read').s, '26.0', 'the parts it has still show');
  assert.equal(O.rows[1].cells.find(c => c.key === 'fill').s, '', 'an old row: blank');
});

T('2.101.0 (R-120 part 2a, 5-second fix, 2561): the newest open’s Draw page in its four parts, for the line above the table', () => {
  const O = C.openTimes([{ at: '2026-11-13T07:50', ms: { page: 30000, fill: 900, hand: 1100, read: 26000, draw: 2000 } }], '2.101.0');
  assert.equal(O.parts.page, '30.0');
  assert.deepEqual(O.parts.cells.map(c => c.head + ' ' + c.s + (c.slow ? '*' : '')), ['Fill page 0.9', 'Hand over 1.1', 'Download and read 26.0*', 'First draw 2.0']);
  assert.equal(C.openTimes([{ at: '2026-11-13T07:50', ms: { page: 30000, read: 26000, draw: 2000 } }]).parts, null, 'not all four: no line');
  assert.equal(C.openTimes([]).parts, null);
});
