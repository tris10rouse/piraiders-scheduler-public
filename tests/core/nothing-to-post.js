const S = require('./_shared.js');
const { T, assert, C, demo, clone, NOW } = S;

T('Q-025: a month with no crew shifts has nothing to post (no Not posted yet, no It\'s fine id)', () => {
  const db = clone(demo); db.Publications = [];
  const M = C.buildModel(db, { now: NOW });
  const empty = '2026-12', busy = '2026-10';
  assert.ok(!M.shifts.some(s => s.month === empty), 'the demo has no December shifts');
  assert.ok(M.shifts.some(s => s.month === busy && !s.cancelled), 'the demo has October shifts');
  const A = C.attention(M, { month: empty });
  assert.equal(A.posting[0].empty, true, 'December: nothing to post');
  assert.deepStrictEqual(C.needsFineIds(M, A).posting, [], 'no Not posted yet row to mark fine');
  const B = C.attention(M, { month: busy });
  assert.ok(!B.posting[0].empty, 'October still asks to be posted');
  assert.deepStrictEqual(C.needsFineIds(M, B).posting.map(x => x.id), ['needs:posting:' + busy]);
  const db2 = clone(db), octKeys = M.shifts.filter(s => s.month === busy).map(s => s.key);
  db2.Shifts.forEach(r => { if (octKeys.indexOf(r['Shift Key']) >= 0) r.Cancelled = true; });
  const M2 = C.buildModel(db2, { now: NOW });
  assert.ok(M2.shifts.filter(s => s.month === busy).every(s => s.cancelled));
  assert.equal(C.attention(M2, { month: busy }).posting[0].empty, true, 'only cancelled shifts: nothing to post');
  const db3 = clone(db); db3.Publications = [{ 'Publication Key': 'PB9025', 'School Year': '2026-2027', Month: empty, Kind: 'Published', Version: 1, 'Recorded At': '2026-11-30T08:00:00', Snapshot: JSON.stringify({ month: empty, roles: [], shifts: [] }), Hash: '', Notes: '' }];
  const M3 = C.buildModel(db3, { now: NOW });
  assert.ok(!C.attention(M3, { month: empty }).posting[0].empty, 'a posted month is not marked empty');
  const mail = C.weeklyEmail(M, { SK: C.skills(M, {}), HM: C.hiringModel(db, { now: NOW }) });
  assert.doesNotMatch(mail.text, /December 2026: not published yet/);
});
