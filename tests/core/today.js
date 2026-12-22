const S = require('./_shared.js');
const { C, T, assert, demo, clone, NOW } = S;
const deq2 = (a, b, m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);

const td = (id, o) => Object.assign({ id: id + '|' + (o.due || '2026-10-09'), item: id, source: 'task', title: id, due: '2026-10-09', ws: 'crew', done: false, overdue: false }, o);
const ck = (id, o) => Object.assign({ id, ws: 'crew', level: 'warn', title: id }, o);

T('2.85.0 (R-118 slice 2, 2229, 2230): Needs you is one list, problems and overdue first, then by date; folded and done rows don’t count', () => {
  const todo = [td('LATER', { due: '2026-10-28' }), td('SOON', { due: '2026-10-12' }), td('LATE', { due: '2026-10-01', overdue: true }), td('DONE', { due: '2026-10-05', done: true }),
    td('HIRE', { due: '2026-10-10', ws: 'hire' }), td('OLD', { due: '2026-09-25', superseded: true })];
  const L = C.needsList(todo, [ck('crew:open', { level: 'bad', title: 'Open roles: 3', due: '2026-10-16' }), ck('ind:EQ-x', { ws: 'ind', item: 'EQ-x' })], { today: '2026-10-09', fold: 7, thisMonth: true });
  deq2(L.rows.map(r => r.title), ['Open roles: 3', 'LATE', 'ind:EQ-x', 'HIRE', 'SOON', 'LATER', 'DONE'], 'red first (2254: what the app sees now before To-do items), then the rest the same way, by date, then folded, then done');
  assert.equal(L.count, 5, 'LATER is folded (after Oct 16) and DONE is done: neither counts');
  deq2(L.byWs, { crew: 3, hire: 1, ind: 1, hours: 0, inv: 0 }, 'the same count, per workspace (the strips and the buttons)');
  deq2(L.later.map(r => r.title), ['LATER']); deq2(L.done.map(r => r.title), ['DONE']);
  assert.ok(!L.rows.some(r => r.title === 'OLD'), 'a superseded weekly item never shows');
  assert.equal(C.needsList(todo, [], { today: '2026-10-09', fold: 0, thisMonth: true }).count, 4);
  assert.equal(C.needsList(todo, [], { today: '2026-10-09', fold: 7, thisMonth: false }).count, 4);
});

T('2.85.0 (R-118 slice 2, 2231): the same thing shows once: a flag replaces its To-do item; an open To-do item shown now replaces the check on its topic', () => {
  const todo = [td('EQ-1', { ws: 'ind', title: 'the To-do copy' }), td('TRIP-1', { source: 'trip', title: 'Field trip forms: Oct 14' }), td('POST', { go: 'posting', due: '2026-10-30', title: 'Post November' })];
  const checks = [ck('ind:EQ-1', { ws: 'ind', item: 'EQ-1', title: 'the flag' }), ck('crew:trips', { topic: 'trips', title: 'Field trip forms: 2' }), ck('crew:posting', { topic: 'posting', title: 'Not posted yet' }), ck('crew:health', { topic: 'health', title: 'Data check' })];
  const L = C.needsList(todo, checks, { today: '2026-10-09', fold: 7, thisMonth: true });
  const titles = L.rows.map(r => r.title);
  assert.ok(titles.indexOf('the flag') >= 0 && titles.indexOf('the To-do copy') < 0, 'the flag (with its buttons) shows, not its To-do copy');
  assert.ok(titles.indexOf('Field trip forms: Oct 14') >= 0 && titles.indexOf('Field trip forms: 2') < 0, 'the To-do item has a date and a tick: it stays');
  assert.ok(titles.indexOf('Not posted yet') >= 0, 'the post’s To-do item is folded (Oct 30), so the check still shows: nothing disappears');
  assert.ok(titles.indexOf('Data check') >= 0, 'no To-do item on that topic: the check shows');
  assert.equal(C.needsTopic({ source: 'prep' }), 'prep'); assert.equal(C.needsTopic({ go: 'health' }), 'health'); assert.equal(C.needsTopic({ go: 'event:E1' }), '');
});

T('2.85.0 (R-118 slice 2): the demo year’s To-do and checks make one list whose count is the sum of the workspaces', () => {
  const M = C.buildModel(clone(demo), { now: NOW }), items = C.todoList(M, { month: M.now.slice(0, 7), trips: [] }).items;
  const L = C.needsList(items, [ck('crew:open', { level: 'bad' })], { today: M.now.slice(0, 10), fold: 7, thisMonth: true });
  assert.equal(L.count, Object.keys(L.byWs).reduce((a, k) => a + L.byWs[k], 0));
  assert.equal(L.count, L.open.length);
  assert.ok(L.open.every(r => r.ws), 'every row has its workspace');
  assert.equal(new Set(L.rows.map(r => r.id)).size, L.rows.length, 'no row twice');
});
