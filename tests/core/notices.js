const S = require('./_shared.js');
const { C, T, assert } = S;

const n = (id, kind, student, group, state) => ({ id, kind, student, group, state: state || '', level: C.noticeAct(kind) ? 'act' : 'info', text: id, detail: '' });
const M = { studentByKey: { s1: { name: 'Zoe' }, s2: { name: 'Ana' }, s3: { name: 'Max' } } };
const SK = () => ({ order: ['Director', 'Camera 1', 'Replay'], notices: [
  n('a', 'learn', 's1', 'Replay'), n('b', 'self', 's1', 'Director', 'Read'), n('c', 'tryLive', 's2', 'Camera 1'),
  n('d', 'raised', 's2', 'Replay'), n('e', 'learn', 's3', 'Director', 'Removed'), n('f', 'rotation', 's3', undefined), n('g', 'learn', 's2', 'Replay', 'Read')] });

T('R-134: Skill notices by student: one group per student by name, counts, unread first, Removed in no group', () => {
  const g = C.noticeGroups(SK(), M, 'student');
  assert.deepEqual(g.map(x => x.title), ['Ana', 'Max', 'Zoe']);
  assert.deepEqual(g.map(x => [x.total, x.fresh]), [[3, 2], [1, 1], [2, 1]]);
  assert.deepEqual(g[0].list.map(x => x.id), ['c', 'd', 'g'], 'unread first, read last');
  assert.ok(!g.some(x => x.list.some(y => y.id === 'e')), 'a removed notice is in no group');
  assert.deepEqual(g[0].kinds, [['Ready to go live', 1], ['Ready to learn', 1], ['Raised', 1]], 'kinds in the Type order with counts');
  assert.equal(g[0].act, true); assert.equal(g[1].act, false, 'camera rotation alone is for information');
});

T('R-134: Skill notices by position follow the Skills board order; one with no position goes under Other, last', () => {
  const g = C.noticeGroups(SK(), M, 'position');
  assert.deepEqual(g.map(x => x.title), ['Director', 'Camera 1', 'Replay', 'Other']);
  assert.deepEqual(g.map(x => x.total), [1, 1, 3, 1]);
  assert.equal(g[0].fresh, 0, 'Director has only a read one (the removed one is gone)');
});

T('R-134: Skill notices by type keep the old groups, titles and order', () => {
  const g = C.noticeGroups(SK(), M, 'kind');
  assert.deepEqual(g.map(x => x.key), ['tryLive', 'learn', 'self', 'rotation', 'raised']);
  assert.equal(g[0].title, 'Ready for a first live shift'); assert.deepEqual(g[1].list.map(x => x.id), ['a', 'g']);
  assert.deepEqual(C.noticeGroups(SK(), M, 'nonsense').map(x => x.key), g.map(x => x.key), 'anything else is by type');
  assert.deepEqual(C.noticeGroups({ notices: [], order: [] }, M, 'student'), []);
});

T('R-134 bug-check: an assistant seat\'s notice sits under its main position; a position called Other or ~other never takes the left-overs; odd names never throw', () => {
  const sk = { order: ['Camera 5', 'Other', 'constructor'], assistOf: { 'Camera 5 Assistant': 'Camera 5' }, notices: [n('a', 'learn', 's1', 'Camera 5 Assistant'), n('b', 'self', 's1', 'Other'), n('c', 'learn', 's2', undefined), n('d', 'learn', 's2', 'toString'), n('e', 'learn', undefined, 'constructor')] };
  const g = C.noticeGroups(sk, M, 'position');
  assert.deepEqual(g.map(x => [x.key, x.title, x.list.map(y => y.id).join('')]), [['Camera 5', 'Camera 5', 'a'], ['Other', 'Other', 'b'], ['constructor', 'constructor', 'e'], ['', 'Other', 'cd']]);
  const s = C.noticeGroups(sk, M, 'student');
  assert.deepEqual(s.map(x => [x.key, x.title]), [['s2', 'Ana'], ['s1', 'Zoe'], ['', 'Other']], 'a notice with no student goes under Other');
});
