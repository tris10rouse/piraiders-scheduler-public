const S = require('./_shared.js');
const { C, NOW, T, assert, clone, demo, deq2 } = S;

const dbB10 = () => {
  const db = clone(demo); db.Equipment = (db.Equipment || []).filter(r => !/^demo-inv/.test(r['Response ID']));
  const it = (k, name, type, tag) => C.invRow({ key: k, name, type, use: 'Crew', kit: '', tag, where: 'Control room', now: '2026-09-01T09:00' });
  db.Inventory = [it('IT0001', 'Camera 3', 'Camera', 'CR-CAM03'), it('IT0002', 'Headset 2', 'Headset', 'CR-HS02')];
  db['Item Log'] = []; db.Repairs = [];
  return db;
};
const latest = M => M.events.filter(ev => !ev.independent && !ev.cancelled && C.invEventEnd(M, ev) && C.invEventEnd(M, ev) <= M.now).sort((a, b) => C.invEventEnd(M, b).localeCompare(C.invEventEnd(M, a)))[0];

T('B-10 (IV-1): Inventory reaches the gear check of the latest crew event that’s over, any day after it (not only the 3 days Needs you asks), and says how far it got', () => {
  const db = dbB10(), M = C.buildModel(clone(db), { now: NOW }), ev = latest(M);
  assert.ok(ev, 'a crew event that’s over');
  const g = C.invGearLast(M); assert.ok(g, 'a gear check to open');
  assert.equal(g.ev.key, ev.key, 'the latest one');
  deq2([g.total, g.done, g.ended], [2, 0, true]);
  const later = C.addDays(C.invEventEnd(M, ev).slice(0, 10), 14) + 'T09:00', ML = C.buildModel(clone(db), { now: later });
  assert.ok(!C.invGearDue(ML).some(x => x.ev.key === ev.key), 'Needs you has stopped asking for it');
  assert.ok(C.invGearLast(ML), 'Inventory still reaches a gear check');
  db['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0001', At: NOW, Kind: 'Fine', Text: '', Who: '', Due: '', Ref: 'GC:' + ev.key, 'File ID': '' });
  deq2([C.invGearLast(C.buildModel(clone(db), { now: NOW })).done], [1]);
  assert.ok(C.invEventEnd(M, C.invGearLast(M).ev) <= M.now);
  const none = dbB10(); none.Inventory.forEach(r => { r.Status = 'In repair'; }); assert.equal(C.invGearLast(C.buildModel(none, { now: NOW })), null);
  const empty = dbB10(); empty.Inventory = []; assert.equal(C.invGearLast(C.buildModel(empty, { now: NOW })), null);
});
