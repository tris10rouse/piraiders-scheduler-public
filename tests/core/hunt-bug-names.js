const S = require('./_shared.js');
const { C, T, assert } = S;

const DB = {
  Students: [
    { 'Student Key': 'S1', 'First Name': '', 'Scheduling Name': 'Alex R', 'Last Name': 'Rivera' },
    { 'Student Key': 'S2', 'First Name': 'Maria', 'Scheduling Name': 'Mia T.', 'Last Name': 'Torres' },
    { 'Student Key': 'S3', 'First Name': '', 'Scheduling Name': 'Jo Smith-Jones', 'Last Name': 'Smith-Jones' },
    { 'Student Key': 'S4', 'First Name': '', 'Scheduling Name': 'S4', 'Last Name': 'Lee' },
  ],
  Applicants: [{ 'First Name': 'Samuel', 'Preferred Name': 'Sam', 'Last Name': 'Ortiz' }],
};
const clean = (what, db) => C.bugReportText({ what, when: '2026-11-15T09:00:00' }, C.bugNames(db)).text;

T('Hunt Nov 15: the names to clean take each student’s Scheduling Name too (its first word, and without its last initial or last name); applicants keep Preferred Name', () => {
  const n = C.bugNames(DB);
  assert.ok(n[0].nicks.indexOf('Alex') >= 0); assert.ok(n[1].nicks.indexOf('Mia') >= 0); assert.ok(n[2].nicks.indexOf('Jo') >= 0);
  assert.deepStrictEqual(n[3].nicks, [], 'a Scheduling Name that is only the key adds nothing');
  assert.strictEqual(n[4].nick, 'Sam'); assert.deepStrictEqual(C.bugNames({}), []);
});
T('Hunt Nov 15: a report about a student with a blank First Name (or a different legal name) has no full name left, in What happened or the errors', () => {
  const r = C.bugReportText({ what: 'Alex Rivera is shown twice. Rivera, Alex has no crew. Mia Torres and Maria Torres too; Jo Smith-Jones and Sam Ortiz.', when: '2026-11-15T09:00:00',
    errors: [{ at: '2026-11-15T08:59:00', kind: 'page', msg: 'Alex Rivera failed' }] }, C.bugNames(DB)).text;
  ['Rivera', 'Torres', 'Smith', 'Ortiz'].forEach(x => assert.ok(r.indexOf(x) < 0, x + ' left in'));
  assert.match(r, /What happened: Student 1 is shown twice\. Student 1 has no crew\. Student 2 and Student 2 too; Student 3 and Student 4\./);
  assert.match(r, /page: Student 1 failed/);
});
T('Hunt Nov 15 bug-check: odd Scheduling Names and long last names still hide the full name (one number per student)', () => {
  const one = (sn, last, what) => clean(what, { Students: [{ 'Student Key': 'S1', 'First Name': '', 'Scheduling Name': sn, 'Last Name': last }] });
  [['Alex Rivera', 'Rivera-Gomez', 'Alex Rivera, Alex Rivera-Gomez, Rivera-Gomez, Alex'], ['Alex C', 'De La Cruz', 'Alex De La Cruz, Alex Cruz, Cruz, Alex'],
    ['Alex R', 'Rivera Jr.', 'Alex Rivera, Alex Rivera Jr.'], ['Alex Rivera Jr', 'Rivera', 'Alex Rivera and Rivera, Alex'], ['Alex (Al) R', 'Rivera', 'Alex Rivera']].forEach(([sn, last, what]) => {
    const r = one(sn, last, what);
    assert.ok(!/Rivera|Gomez|Cruz/.test(r.split('\n').filter(x => /^What happened/.test(x))[0]), sn + ' / ' + last + ': ' + r);
    assert.doesNotMatch(r, /Student 2/, 'the same student keeps one number');
  });
});
