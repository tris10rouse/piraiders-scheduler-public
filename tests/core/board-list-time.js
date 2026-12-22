const E = require('./_engine.js');
const { C, T, assert, base, model, localOf } = E;

T('Q-059: a board list written in the fall-back hour has its publishedAt, with the offset of that instant (CDT the first time round, CST the second)', () => {
  const M = model(base(), '2026-11-01T01:30');
  const at = ms => C.courierBoardList(M, 'BD0001', { localOf, nowMs: ms, listSequence: 1, drive: () => ({ why: 'not found' }), colours: null, versions: {}, journal: null }).list.publishedAt;
  assert.equal(at(Date.parse('2026-11-01T06:30:15Z')), '2026-11-01T01:30:15-05:00', 'the first 1:30 am (CDT)');
  assert.equal(at(Date.parse('2026-11-01T07:30:15Z')), '2026-11-01T01:30:15-06:00', 'the second 1:30 am (CST)');
  assert.equal(at(Date.parse('2026-10-09T15:00:07Z')), '2026-10-09T10:00:07-05:00', 'an ordinary hour');
  assert.equal(at(Date.parse('2026-12-03T18:00:00Z')), '2026-12-03T12:00:00-06:00', 'winter');
});
