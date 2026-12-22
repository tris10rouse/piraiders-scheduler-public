const S = require('./_shared.js');
const { C, T, assert } = S;

T('5c part 1: with the Opening screen, Wait for data is a part of Draw page; the Sheet stages inside it and the Opening screen moment are not added', () => {
  const O = C.openTimes([
    { at: '2026-12-02T09:00', src: 'cache', fillBy: 'direct', ms: { code: 500, start: 100, layout: 100, sheet: 4300, build: 1000, updates: 200,
      page: 7000, fill: 200, hand: 1800, read: 1000, data: 3800, draw: 200, shown: 2700, sync: 20000 } },
    { at: '2026-12-01T14:10', src: 'cache', fillBy: 'direct', ms: { code: 500, start: 100, layout: 100, sheet: 4300, build: 1000, updates: 1500,
      page: 3900, fill: 200, hand: 1700, read: 1900, draw: 100 } }
  ], '2.197.0');
  const r = O.rows[0], cell = k => r.cells.find(c => c.key === k);
  assert.equal(r.total, '7.7', 'code + start + layout + the five parts (0.5 + 0.1 + 0.1 + 0.2 + 1.8 + 1.0 + 3.8 + 0.2)');
  assert.equal(r.screen, true); assert.equal(r.shown, '2.7');
  ['sheet', 'build', 'updates'].forEach(k => { assert.equal(cell(k).inside, true, k + ' inside Wait for data'); assert.ok(!cell(k).slow, k + ' never the slowest'); });
  assert.ok(cell('data').slow, 'Wait for data is the slowest part'); assert.equal(cell('data').part, 'page');
  assert.ok(!cell('shown').slow && !cell('page').slow);
  assert.equal(O.verdict, 'Last open: 7.7 seconds until the app showed; the slowest part: Waiting for your data after the code was read (the Opening screen) (3.8). The Opening screen showed after 2.7 seconds.');
  assert.deepEqual(O.parts.cells.map(c => c.head), ['Fill page', 'Hand over', 'Download and read', 'Wait for data', 'First draw'], 'five parts');
  const o = O.rows[1], oc = k => o.cells.find(c => c.key === k);
  assert.equal(o.total, '11.4'); assert.equal(o.screen, false); assert.equal(o.shown, ''); assert.ok(!oc('sheet').inside);
  assert.ok(oc('sheet').slow, 'Read Sheet still the slowest there');
  const lines = O.text.split('\n');
  assert.equal(lines[2], 'Wed Dec 2 9:00 AM\t7.7\t0.5\t0.1\t0.1\t4.3\t1.0\t0.2\t7.0\t0.2\t1.8\t1.0\t3.8\t0.2\t2.7\t20.0\t\tcache\tdirect\t');
  assert.deepEqual(C.openTimes(O.rows.length ? [{ at: '2026-12-01T14:10', ms: { page: 3900, fill: 200, hand: 1700, read: 1900, draw: 100 } }] : [], '').parts.cells.length, 4);
});

T('Q-041: the readout says where the app code came from (this computer or sent), in the table, the last-open line and Copy the numbers', () => {
  const O = C.openTimes([
    { at: '2026-12-03T09:00', src: 'cache', fillBy: 'direct', code: 'computer', ms: { code: 500, start: 100, layout: 100, page: 1500, fill: 100, hand: 300, read: 300, data: 600, draw: 200 } },
    { at: '2026-12-02T09:00', src: 'cache', fillBy: 'direct', code: 'sent', ms: { code: 500, start: 100, layout: 100, page: 5000 } },
    { at: '2026-12-01T09:00', src: 'Drive', code: '__proto__', ms: { code: 500 } }
  ], '2.199.0');
  assert.deepEqual(O.rows.map(r => r.code), ['this computer', 'sent', ''], 'only the two words; an older open (or anything else) shows none');
  assert.match(O.verdict, / App code from: this computer\.$/);
  const lines = O.text.split('\n');
  assert.ok(lines[1].endsWith('\tCode from\tFill page by\tApp code from'), lines[1]);
  assert.ok(lines[2].endsWith('\tcache\tdirect\tthis computer') && lines[3].endsWith('\tcache\tdirect\tsent') && lines[4].endsWith('\tDrive\t\t'), lines.slice(2, 5).join(' | '));
  assert.ok(!/App code from/.test(C.openTimes([{ at: '2026-12-01T09:00', ms: { code: 500 } }], '').verdict), 'an open before Q-041 says nothing about it');
});
T('Q-041: the check value is the code’s length and hash; any change to the code changes it; the page’s own copy of the function agrees', () => {
  const a = 'App.start();\n’ — “x” ' + 'y'.repeat(1000);
  assert.match(C.codeSum(a), /^\d+:[0-9a-f]{8}$/);
  assert.equal(C.codeSum(a), C.codeSum(a.slice()), 'the same text, the same value');
  assert.notEqual(C.codeSum(a), C.codeSum(a.slice(0, 50) + 'z' + a.slice(51)), 'one character changed');
  assert.notEqual(C.codeSum(a), C.codeSum(a + ' '), 'one character more');
  assert.equal(C.codeSum(''), '0:811c9dc5');
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../../src/opening.js'), 'utf8');
  const m = /function codeSum\(s\) \{[\s\S]*?\n  \}/.exec(src);
  assert.ok(m, 'src/opening.js has codeSum');
  const pageSum = new Function(m[0] + '\nreturn codeSum;')();
  [a, '', 'x', 'é😀’'.repeat(77)].forEach(s => assert.equal(pageSum(s), C.codeSum(s), JSON.stringify(s.slice(0, 10))));
});

T('Open from the last visit: when the copy showed is told apart from the total, and copied with the numbers', () => {
  const ms = { code: 500, start: 100, layout: 100, page: 5000, fill: 100, hand: 300, read: 300, data: 4100, draw: 200, copyAt: 900, copy: 2000 };
  const O = C.openTimes([{ at: '2026-12-22T09:00', ms }, { at: '2026-12-21T09:00', ms: { code: 500, page: 4000 } }], '2.279.0');
  assert.equal(O.rows[0].total, '5.7', 'the copy is never added to the wait for the Sheet');
  assert.match(O.verdict, /Your data from the last visit showed after 2\.0 seconds\./);
  assert.ok(O.text.includes('From the copy kept in this browser: Tue Dec 22 9:00 AM 2.0'), O.text);
  assert.equal(O.rows[1].copy, '');
});
