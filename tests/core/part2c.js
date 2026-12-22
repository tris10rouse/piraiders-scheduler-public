const S = require('./_shared.js');
const { C, T, assert } = S;

T('R-120 part 2c: Fill page by: the way in the parts line and the last column of Copy the numbers; older opens blank; anything else ignored', () => {
  const O = C.openTimes([
    { at: '2026-11-14T07:50', src: 'cache', fillBy: 'direct', ms: { layout: 100, sheet: 1000, page: 4000, fill: 400, hand: 1500, read: 1900, draw: 200 } },
    { at: '2026-11-13T11:16', src: 'cache', fillBy: 'template', ms: { page: 35600, fill: 33600, hand: 1500, read: 400, draw: 100 } },
    { at: '2026-11-13T10:00', src: 'cache', fillBy: '<b>x</b>', ms: { page: 30000 } },
    { at: '2026-11-12T10:00', src: 'cache', ms: { page: 30000 } }
  ], '2.112.1');
  assert.deepEqual(O.rows.map(r => r.fillBy), ['direct', 'template', '', '']);
  assert.deepEqual(O.parts.cells.map(c => c.head + (c.note ? ' (' + c.note + ')' : '')), ['Fill page (direct)', 'Hand over', 'Download and read', 'First draw']);
  const lines = O.text.split('\n');
  assert.ok(/\tCode from\tFill page by\tApp code from$/.test(lines[1]), lines[1]);
  assert.deepEqual(lines.slice(2, 6).map(l => l.split('\t').slice(-3, -1).join('|')), ['cache|direct', 'cache|template', 'cache|', 'cache|']);
});
