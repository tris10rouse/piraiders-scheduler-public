const S = require('./_shared.js');
const { C, T, assert, clone, demo, NOW } = S;

const labels = r => r.choices.map(c => c.label);

T('R-129 part 3: availChoices offers the right two choices for each answer, and none for Available from the form', () => {
  const form = { Answer: 'Not Available', 'Response At': '2026-10-02T08:00' };
  const n = C.availChoices({ code: 'N', source: 'form', answer: 'Not Available' }, form);
  assert.deepEqual(labels(n), ['They told me they can work it', 'Keep Not available']);
  assert.deepEqual(n.form, { answer: 'Not Available', at: '2026-10-02T08:00' });
  assert.equal(n.choices[0].act, 'set'); assert.equal(n.choices[0].answer, 'Available');
  const on = C.availChoices({ code: 'N', source: 'override', answer: 'Not Available' }, null);
  assert.deepEqual(labels(on), ['They told me they can work it', 'Remove my entry (use the form)']);
  assert.equal(on.yours, 'Not Available'); assert.equal(on.form, null);
  const oa = C.availChoices({ code: 'A', source: 'override', answer: 'Available' }, form);
  assert.deepEqual(labels(oa), ['They told me they can’t', 'Remove my entry (use the form)']);
  assert.equal(oa.choices[0].answer, 'Not Available'); assert.equal(oa.choices[1].act, 'clear');
  const r = C.availChoices({ code: 'R', source: 'none', answer: 'No response' }, null);
  assert.deepEqual(r.choices.map(c => c.answer), ['Available', 'Not Available']);
  assert.equal(C.availChoices({ code: 'A', source: 'form', answer: 'Available' }, { Answer: 'Available' }), null);
});

T('R-129 part 3: availChoices agrees with availability() on real model rows (an override wins, its menu offers Remove)', () => {
  const db = clone(demo);
  const M0 = C.buildModel(db, { now: NOW });
  const f = (db.Availability || []).find(x => x.Answer === 'Not Available' && M0.shiftByKey[x['Shift Key']]);
  assert.ok(f, 'the demo has a Not Available answer');
  const stu = f['Student Key'], sh = f['Shift Key'];
  assert.equal(C.availChoices(C.availability(M0, stu, sh), M0.formAnswers[stu + '|' + sh]).choices[1].act, 'keep');
  db['Availability Overrides'] = (db['Availability Overrides'] || []).concat([{ 'Override Key': 'OVR-T1', 'School Year': M0.year, 'Student Key': stu, 'Shift Key': sh, Answer: 'Available', Channel: 'Other', Note: 'Changed on Schedule', Status: 'Active', 'Recorded At': NOW, 'Resolved At': '' }]);
  const M1 = C.buildModel(db, { now: NOW }), av = C.availability(M1, stu, sh);
  assert.equal(av.code, 'A');
  const ch = C.availChoices(av, M1.formAnswers[stu + '|' + sh]);
  assert.equal(ch.form.answer, 'Not Available', 'the form answer is still shown');
  assert.deepEqual(ch.choices.map(c => c.act), ['set', 'clear']);
});
