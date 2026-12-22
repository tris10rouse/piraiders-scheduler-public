const S = require('./_shared.js');
const { C, T, assert } = S;

const F = (g, st, yr) => ({ 'School Year': yr || '2026-2027', 'Form Group': g, 'Form ID': 'f-' + g + '-' + (yr || ''), State: st, 'Responder URL': 'https://example.org/' + g });
const groups = (db, yr) => C.formsReplaced(db, yr || '2026-2027').map(f => f['Form Group']).join();

T('R-133: formsReplaced lists the closed older forms only while the year has an open Crew form', () => {
  assert.equal(groups({ Forms: [F('Crew', 'Testing'), F('Games', 'Closed'), F('Extra Dates', 'Closed'), F('Skills Check-in', 'closed')] }), 'Games,Extra Dates,Skills Check-in', 'testing Crew form, closed older forms (any case)');
  assert.equal(groups({ Forms: [F('Crew', 'Linked'), F('Games', 'Linked'), F('Extra Dates', 'Closed')] }), 'Extra Dates', 'an older form still open is not replaced');
  assert.equal(groups({ Forms: [F('Crew', 'Closed'), F('Games', 'Closed')] }), '', 'a closed Crew form replaces nothing');
  assert.equal(groups({ Forms: [F('Games', 'Closed'), F('Extra Dates', 'Closed')] }), '', 'no Crew form: a form closed by hand keeps its place');
  assert.equal(groups({ Forms: [F('Crew', 'Linked'), F('Games', 'Closed', '2025-2026')] }), '', 'another year\'s form is not this year\'s');
  assert.equal(groups({ Forms: [F('Crew', 'Linked'), F('Hiring Application', 'Closed')] }), '', 'a hiring form is never an older availability form');
  assert.equal(groups({}), '', 'no Forms tab');
});
