const S = require('./_shared.js');
const { C, NOW, T, assert, clone, demo, deq2 } = S;

const db72 = () => {
  const db = clone(demo); db.Equipment = (db.Equipment || []).filter(r => !/^demo-inv/.test(r['Response ID']));
  const it = (k, name, type, tag, extra) => Object.assign(C.invRow({ key: k, name, type, use: 'Crew', kit: '', tag, where: 'Control room', now: '2026-09-01T09:00' }), extra || {});
  db.Inventory = [it('IT0001', 'Camera 3', 'Camera', 'CR-CAM03', { Cost: 400 }), it('IT0002', 'Headset 2', 'Headset', 'CR-HS02', { Cost: 220, 'Warranty Until': '2027-03-01' }), it('IT0003', 'Headset 3', 'Headset', 'CR-HS03')];
  db['Item Log'] = []; db.Repairs = [];
  return db;
};
const rep = (k, item, x) => Object.assign({ 'Repair Key': k, 'Item Key': item, Opened: '2026-09-10', Problem: 'p', 'Problem Kind': '', 'Sent To': '', Ticket: '', Diagnosed: '', 'Sent Out': '', Cost: '', Back: '', Tested: '', Result: '', Ref: '', Notes: '' }, x || {});
const lastCrewEvent = M => M.events.filter(ev => !ev.independent && !ev.cancelled && C.invEventEnd(M, ev) && C.invEventEnd(M, ev) <= M.now).sort((a, b) => C.invEventEnd(M, b).localeCompare(C.invEventEnd(M, a)))[0];
const after = () => { const M = C.buildModel(db72(), { now: NOW }), ev = lastCrewEvent(M); return { ev, now: C.addDays(C.invEventEnd(M, ev).slice(0, 10), 1) + 'T09:00' }; };

T('2.72.0 (R-74 rung 5, 1540): a repair’s stage is its last dated step; moving it sets today and clears later steps; sent out 21 days (Settings › Inventory) asks on Needs you and the To-do instead of the 30-day nudge', () => {
  const r = { opened: '2026-09-10', diagnosed: '', sentOut: '', back: '', tested: '' };
  assert.equal(C.invStage(r), 'Found'); assert.equal(C.invStageDay(r), '2026-09-10');
  deq2(C.invStagePatch(r, 'Sent out', '2026-10-01'), { Diagnosed: '2026-10-01', 'Sent Out': '2026-10-01' });
  deq2(C.invStagePatch({ opened: 'x', diagnosed: '2026-09-11', sentOut: '2026-09-12' }, 'Diagnosed', '2026-10-01'), { 'Sent Out': '' }, 'back a step: the later day is cleared');
  assert.equal(C.invStage({ opened: 'x', back: '2026-10-01', tested: '2026-10-02' }), 'Tested OK');
  const db = db72(); db.Inventory[0].Status = 'In repair'; db.Repairs.push(rep('RP0001', 'IT0001', { Diagnosed: '2026-09-12', 'Sent Out': '2026-09-15', 'Sent To': 'Dana Fix', Ticket: 'T-9' }));
  let V = C.invModel(C.buildModel(db, { now: NOW }));
  const f = V.flags.find(x => x.item === 'IT0001'); assert.equal(f.code, 'repairOut'); assert.match(f.text, /sent out Tue Sep 15 to Dana Fix \(ticket T-9\), still not back/);
  assert.ok(!V.flags.some(x => x.code === 'repairLong'), 'one nudge, not two');
  db.Settings.push({ Setting: 'Inventory Out Days', Value: '30', Notes: '' }); V = C.invModel(C.buildModel(db, { now: NOW }));
  assert.ok(!V.flags.some(x => x.item === 'IT0001'), '24 days out, the limit is 30');
  const hist = C.invEvents(C.buildModel(db, { now: NOW }), C.invItems(C.buildModel(db, { now: NOW }))[0]).map(e => e.text);
  assert.ok(hist.includes('Diagnosed') && hist.some(t => /^Sent out to Dana Fix \(ticket T-9\)$/.test(t)), hist.join(' | '));
});

T('2.72.0 (R-74 rung 8, 1543): a crew event that’s over asks for a gear check (Needs you and the To-do, opening the event) until one item is checked; a Problem there is an open problem, worded with the event, and Start a repair says so', () => {
  const A = after(), NOW2 = A.now, db = db72(), M = C.buildModel(clone(db), { now: NOW2 }), ev = A.ev;
  assert.ok(ev, 'a crew event that’s over');
  const due = C.invGearDue(M); deq2(due.map(g => g.ev.key), [ev.key], 'the latest one only');
  const V = C.invModel(M), f = V.flags.find(x => x.code === 'gearCheck' && x.event === ev.key);
  assert.match(f.text, /^Gear check after .* 3 crew items to look over$/); assert.equal(f.go, 'gearcheck:' + ev.key);
  const td = C.todoItems(M, {}).find(x => x.item === C.invTodoItem(f)); assert.ok(td); assert.equal(td.go, 'gearcheck:' + ev.key);
  const gc = C.invGearCheck(M, ev.key); assert.ok(gc.ended); deq2([gc.total, gc.done], [3, 0]);
  db['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0001', At: '2026-10-09T09:00', Kind: 'Fine', Text: '', Who: '', Due: '', Ref: 'GC:' + ev.key, 'File ID': '' },
    { 'Log Key': 'IL0002', 'Item Key': 'IT0002', At: '2026-10-09T09:01', Kind: 'Problem', Text: 'left earcup crackles', Who: '', Due: '', Ref: 'GC:' + ev.key, 'File ID': '' });
  const M2 = C.buildModel(db, { now: NOW2 }), V2 = C.invModel(M2);
  assert.ok(!V2.flags.some(x => x.code === 'gearCheck' && x.event === ev.key), 'checked: no more asking');
  deq2(C.invGearCheck(M2, ev.key).items.map(x => x.state), ['ok', 'problem', '']);
  assert.match(V2.byKey.IT0002.brk.open.text, /^Problem found at the gear check after .*: left earcup crackles$/);
  assert.match(C.invRepairDraft(M2, 'IT0002').problem, /^“left earcup crackles” · found at the gear check after /); assert.equal(C.invRepairDraft(M2, 'IT0002').kind, 'Earcup');
  assert.equal(V2.byKey.IT0001.brk, null);
  assert.equal(C.invGearDue(C.buildModel(db72(), { now: NOW2 })).length, 1); assert.equal(C.invGearDue(C.buildModel(db72(), { now: C.addDays(NOW2.slice(0, 10), 4) + 'T09:00' })).filter(g => g.ev.key === ev.key).length, 0, 'four days later: no longer asks for it'); assert.equal(C.invGearDue(C.buildModel(db72(), { now: '2026-12-30T10:00' })).length, 0, 'winter break: nothing ended in the last 3 days');
  const none = db72(); none.Inventory = []; assert.equal(C.invGearDue(C.buildModel(none, { now: NOW })).length, 0);
});

T('2.72.0 (R-74 rung 9, 1544): repair or replace: repairs reaching half what it cost say so; a warranty still running says so', () => {
  const db = db72(); db.Repairs.push(rep('RP0001', 'IT0002', { Cost: 60, Back: '2026-09-20', Result: 'Fixed' }), rep('RP0002', 'IT0002', { Cost: '55.50', Back: '2026-10-01', Result: 'Fixed' }));
  const M = C.buildModel(db, { now: NOW }), hs = C.invItems(M).find(i => i.key === 'IT0002'), w = C.invWorth(M, hs);
  deq2([w.repairs, w.spent, w.cost, w.half, w.under, w.warranty], [2, 115.5, 220, true, true, '2027-03-01']);
  assert.equal(C.invWorthText(M, hs), 'Under warranty until Mon Mar 1, 2027: the maker may fix or replace it for free.', '2.81.0 (your Skip on 1944): no repair-or-replace hint');
  const cam = C.invItems(M).find(i => i.key === 'IT0001'); assert.equal(C.invWorthText(M, cam), '', 'nothing to say');
  const hs3 = C.invItems(M).find(i => i.key === 'IT0003'); assert.equal(C.invWorth(M, hs3).half, false, 'no cost on file: no hint');
});

T('2.72.0 (R-74 rung 10, 1545): patterns: what breaks by type (with the problems from the list), which items, after which kind of event, and repair cost, this school year or all', () => {
  const db = db72(), ev = after().ev;
  db.Repairs.push(rep('RP0001', 'IT0002', { 'Problem Kind': 'Earcup', Cost: 40 }), rep('RP0002', 'IT0003', { 'Problem Kind': 'Earcup', Cost: 25 }), rep('RP0003', 'IT0003', { 'Problem Kind': 'Cable', Cost: 10 }), rep('RP0009', 'IT0001', { Opened: '2026-03-01', Cost: 300 }));
  db['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0003', At: '2026-10-08T22:00', Kind: 'Problem', Text: 'mic cuts out', Who: '', Due: '', Ref: 'GC:' + ev.key, 'File ID': '' });
  const P = C.invPatterns(C.buildModel(db, { now: NOW }));
  assert.equal(P.from, '2026-08-01');
  deq2(P.types.map(t => [t.type, t.repairs, t.spent, t.kinds.map(k => k.kind + ' ' + k.n).join(', ')]), [['Headset', 3, 75, 'Earcup 2, Cable 1']], 'March’s camera repair is last school year');
  deq2(P.items.map(x => [x.it.tag, x.problems, x.repairs]), [['CR-HS03', 1, 2]]);
  deq2(P.after, [{ type: ev.type, problems: 1, events: 1 }]);
  deq2(P.totals, { problems: 1, repairs: 3, spent: 75 });
  const All = C.invPatterns(C.buildModel(db, { now: NOW }), { all: true }); assert.equal(All.totals.spent, 375);
});

T('2.72.0 (1941): the gear check lists crew gear In service: an item at the shop or missing wasn’t at the event, unless it already has an answer there', () => {
  const { ev } = after(), db = db72(); db.Inventory[0].Status = 'In repair'; db.Inventory[1].Status = 'Missing';
  let g = C.invGearCheck(C.buildModel(db, { now: NOW }), ev.key);
  assert.ok(!g.items.some(x => x.it.key === 'IT0001' || x.it.key === 'IT0002'), 'in repair and missing are left out');
  db['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0001', At: '2026-10-08T09:00', Kind: 'Problem', Text: 'cracked', Who: '', Due: '', Ref: 'GC:' + ev.key });
  g = C.invGearCheck(C.buildModel(db, { now: NOW }), ev.key);
  assert.deepEqual(g.items.filter(x => x.it.key === 'IT0001').map(x => x.state), ['problem'], 'answered before it went to the shop: kept');
});

T('2.72.0 bug-check (1947): a gear check problem you later settle shows settled on the event, and the weekly email’s gear check line opens the event', () => {
  const { ev, now } = after(), db = db72();
  db['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T08:00', Kind: 'Problem', Text: 'earcup loose', Who: '', Due: '', Ref: 'GC:' + ev.key });
  let g = C.invGearCheck(C.buildModel(db, { now }), ev.key);
  assert.equal(g.items.find(x => x.it.key === 'IT0002').state, 'problem');
  db['Item Log'].push({ 'Log Key': 'IL0002', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T08:30', Kind: 'Fine', Text: '', Who: '', Due: '', Ref: '' });
  g = C.invGearCheck(C.buildModel(db, { now }), ev.key);
  assert.equal(g.items.find(x => x.it.key === 'IT0002').state, 'settled', 'It’s fine after the gear check');
  const db3 = db72(); db3['Item Log'].push({ 'Log Key': 'IL0001', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T08:00', Kind: 'Problem', Text: 'earcup loose', Who: '', Due: '', Ref: 'GC:' + ev.key },
    { 'Log Key': 'IL0002', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T08:30', Kind: 'Found', Text: '', Who: '', Due: '', Ref: '' });
  const M3 = C.buildModel(db3, { now }); assert.equal(C.invGearCheck(M3, ev.key).items.find(x => x.it.key === 'IT0002').state, 'settled', 'Found settles it too, as on Needs you');
  assert.ok(!C.invModel(M3).flags.some(f => f.item === 'IT0002'), 'and Needs you agrees');
  const db4 = db72(); db4['Item Log'].push({ 'Log Key': 'IL0002', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T07:00', Kind: 'Fine', Text: '', Who: '', Due: '', Ref: '' },
    { 'Log Key': 'IL0001', 'Item Key': 'IT0002', At: now.slice(0, 10) + 'T08:00', Kind: 'Problem', Text: 'earcup loose', Who: '', Due: '', Ref: 'GC:' + ev.key });
  assert.equal(C.invGearCheck(C.buildModel(db4, { now }), ev.key).items.find(x => x.it.key === 'IT0002').state, 'problem', 'a Fine before it settles nothing');
  const db2 = db72(), M2 = C.buildModel(db2, { now }); assert.equal(C.invGearDue(M2).length, 1);
  const W = C.weeklyEmail(M2, {}); assert.ok(W.html.indexOf('gearcheck') >= 0 && W.html.indexOf(ev.key) >= 0, 'the line opens gearcheck:<event>');
});
