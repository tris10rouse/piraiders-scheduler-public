const S = require('./_shared.js');
const { C, T, assert } = S;

T('2.90.0 (R-118 slice 7, 2313): which Book interviews step is next', () => {
  const o = x => Object.assign({ form: true, open: 9, unsaved: 0, queue: 5, limitLeft: 4 }, x);
  assert.equal(C.bookingStep(o()), 'invite', 'times on the form, someone waits, room under the limit');
  assert.equal(C.bookingStep(o({ form: false })), 'form', 'no sign-up form: build it first, whatever else');
  assert.equal(C.bookingStep(o({ form: false, open: 0 })), 'form');
  assert.equal(C.bookingStep(o({ open: 0 })), 'slots', 'nothing to pick: add slots');
  assert.equal(C.bookingStep(o({ unsaved: 3 })), 'form', 'new slots not on the form yet: save and refresh');
  assert.equal(C.bookingStep(o({ limitLeft: 0 })), 'slots', 'limit reached: nothing to invite');
  assert.equal(C.bookingStep(o({ limitLeft: null })), 'invite', 'no limit set');
  assert.equal(C.bookingStep(o({ queue: 0 })), 'slots', 'nobody waits: the job starts again at Add slots');
  assert.equal(C.bookingStep(), 'form');
});

T('2.90.0 (R-118 slice 7, 2319): who waits to be scored, one rule', () => {
  const a = (stage, missing) => ({ stage, missing });
  const H = { applicants: [a('Interviewed', ['Poise']), a('Interviewed', []), a('Booked', ['Poise']), a('Offer', ['Poise']), a('Waitlist', ['x']), a('Accepted', ['x']), a('Declined', ['x']), a('Not selected', ['x'])] };
  assert.deepEqual(C.hiringToScore(H).map(x => x.stage), ['Interviewed', 'Offer', 'Waitlist', 'Accepted'], 'interviewed or further, a criterion left; not before the interview, not closed');
  assert.deepEqual(C.hiringToScore(null), []);
  assert.deepEqual(C.SCORE_STAGES, ['Interviewed', 'Offer', 'Waitlist', 'Accepted']);
});
