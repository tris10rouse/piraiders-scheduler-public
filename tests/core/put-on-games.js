const S = require('./_shared.js');
const { C, T, assert, clone, demo, NOW } = S;

const put = () => {
  const db = clone(demo); db['Event Files'] = [];
  const M0 = C.buildModel(db, { now: NOW });
  const evs = M0.events.filter(e => !e.cancelled && !e.independent && C.isDate(e.date)).slice(0, 3);
  const row = (o) => { const r = C.eventFileRow(Object.assign({ key: C.nextKey('Event Files', db['Event Files']), year: M0.year, now: NOW }, o)); db['Event Files'].push(r); return r; };
  return { db, M0, evs, row, M: () => C.buildModel(db, { now: NOW }) };
};

T('R-125 part 4a: Put on games… counts how many of the ticked files each game already has', () => {
  const { evs, row, M } = put();
  const a = row({ event: evs[0].key, kind: 'Media', name: 'Band video', driveId: 'AbCdEfGhIjKlMn0001' });
  const b = row({ event: evs[0].key, kind: 'Media', name: 'Cheer video', driveId: 'AbCdEfGhIjKlMn0002' });
  row({ event: evs[1].key, kind: 'Media', name: 'Band video', driveId: 'AbCdEfGhIjKlMn0001' });
  const ch = C.filesPutChoices(M(), [a, b]);
  const at = k => ch.find(e => e.key === k);
  assert.equal(at(evs[0].key).has, 2); assert.ok(at(evs[0].key).all, 'the first game has both');
  assert.equal(at(evs[1].key).has, 1); assert.ok(!at(evs[1].key).all, 'the second has one of the two');
  assert.equal(at(evs[2].key).has, 0);
  assert.ok(!ch.some(e => e.independent), 'a Media file never goes on an independent game');
  assert.ok(ch.every((e, i) => !i || ch[i - 1].date <= e.date), 'by date');
  assert.ok(ch.every(e => !M().eventByKey[e.key].cancelled), 'no cancelled game');
});

T('R-125 part 4a: Put on games… adds each file only to the games that don’t have it yet', () => {
  const { evs, row, M } = put();
  const a = row({ event: evs[0].key, kind: 'Media', name: 'Band video', driveId: 'AbCdEfGhIjKlMn0001' });
  const b = row({ event: evs[0].key, kind: 'Media', name: 'Cheer video', driveId: 'AbCdEfGhIjKlMn0002' });
  row({ event: evs[1].key, kind: 'Media', name: 'Band video', driveId: 'AbCdEfGhIjKlMn0001' });
  const plan = C.filesPutPlan(M(), [a, b], [evs[0].key, evs[1].key, evs[2].key, 'EV-NOPE']);
  assert.deepEqual(plan.map(p => p.event + ':' + p.row.Name), [evs[1].key + ':Cheer video', evs[2].key + ':Band video', evs[2].key + ':Cheer video']);
  assert.deepEqual(C.filesPutPlan(M(), [a, b], []), []);
});

T('R-125 part 4a bug-check: the same file ticked twice (two rows, one Drive file) goes on a game once', () => {
  const { evs, row, M } = put();
  const a = row({ event: evs[0].key, kind: 'Media', name: 'Band video', driveId: 'AbCdEfGhIjKlMn0001' });
  const b = row({ event: evs[0].key, kind: 'Media', name: 'Band video again', driveId: 'AbCdEfGhIjKlMn0001' });
  assert.equal(C.filesPutPlan(M(), [a, b], [evs[2].key]).length, 1);
});
