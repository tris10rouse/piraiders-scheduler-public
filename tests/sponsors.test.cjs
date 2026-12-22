'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const oldId = 'fake-old-file', newId = 'fake-new-file';
function ad(key, driveId, sponsor = 'A', event = '') {
  return { Kind:'Media', 'Sponsor Key':sponsor, 'Drive ID':driveId, 'Event Key':event,
    'File Key':key, 'Ad Key':key, Name:key };
}
function model(extra = []) {
  return { now:'2026-12-19T10:00', year:'2026-2027', settings:{},
    eventByKey:{ played:{key:'played',date:'2026-12-18'}, next:{key:'next',date:'2026-12-20'} },
    db:{ 'Event Files':[ad('old', oldId), ad('new', newId), ...extra] } };
}
function replace(M) {
  return C.adReplacePlan(M, C.sponsorAdIndex(M).A.find(a => a.key === 'old'), newId, '');
}
function giveWay(M) {
  const incoming = C.sponsorAdIndex(M).A.find(a => a.key === 'new');
  return C.adGiveWayPlan(M, {key:'A',name:'A'}, incoming, () => 'added', M.now);
}
test('replacing one ad leaves media used by a different ad available', () => {
  for (const sponsor of ['A','B']) {
    const M = model([ad('shared',oldId,sponsor)]);
    const plan = replace(M);
    assert.deepEqual(plan.patches.map(p => p.key), ['old']);
    assert.deepEqual(plan.retire, []);
  }
});
test('attaching an ad leaves a second sponsor’s files alone, including previous years', () => {
  const shared = ad('shared', oldId, 'B');
  assert.deepEqual(giveWay(model([shared])).retire, []);
  shared['School Year'] = '2025-2026';
  assert.deepEqual(giveWay(model([shared])).retire, []);
});
test('a replacement preserves played games and records how to restore the upcoming ones', () => {
  const M = model(['played','next'].map(k => ({...ad(k,oldId,'A',k),'Ad Key':'old'})));
  const plan = replace(M);
  assert.deepEqual(plan.patches.map(p => p.key), ['old','next']);
  assert.equal(plan.retire[0].id, oldId);
  assert.deepEqual(plan.retire[0].back.map(b => b.k), ['old','next']);
  assert.deepEqual(giveWay(model()).retire.map(r => r.id), [oldId]);
});
test('non-ad media and school logos also protect a file from automatic retirement', () => {
  const M = model([ad('plain', oldId, '')]);
  const school = model();
  school.db.Schools = [{'Logo Drive ID':oldId}];
  for (const action of [replace, giveWay]) {
    assert.deepEqual(action(M).retire, []);
    assert.deepEqual(action(school).retire, []);
  }
});

test('retirement checks preserve training items and both school logo slots', () => {
  for (const db of [{Schools:[{'Logo Drive ID':oldId}]}, {Schools:[{'Girls Logo':' '+oldId+' '}]},
    {'Training Items':[{Kind:'Material',Link:'https://example.invalid/d/'+oldId}]}]) {
    const M = model();
    Object.assign(M.db, db);
    assert.deepEqual(giveWay(M).retire, []);
    assert.deepEqual(replace(M).retire, []);
    assert.ok(C.retireInUse({db}, oldId));
    assert.equal(C.retireInUse({db}, ''), false);
  }
});

test('retirement history preserves the newest prefix at the record and cell limits', () => {
  const record = n => ({name:'a'.repeat(n - JSON.stringify({name:''}).length)});
  const exact = [record(22500), record(22497)];
  assert.equal(JSON.stringify(exact).length, 45000);
  assert.equal(C.retiredValue(exact), JSON.stringify(exact));
  assert.equal(C.retiredValue([exact[0], record(22498), {name:'fits'}]), JSON.stringify([exact[0]]));
  assert.equal(C.retiredValue([]), '');
  const many = Array.from({length:65}, (_,i) => ({id:'demo-file-'+i}));
  assert.equal(C.retiredValue(many), JSON.stringify(many.slice(0,60)));
  const big = {id:oldId, name:'Example', back:[{t:'Event Files', row:{note:'x'.repeat(23000)}}]};
  assert.equal(C.retiredValue([big]), JSON.stringify([{...big, back:[]}]));
  assert.equal(big.back.length, 1);
});
