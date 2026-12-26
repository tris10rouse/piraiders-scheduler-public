'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const model = rows => C.buildModel({ Schools: rows.map(r => C.schoolRow({ key:r.key, school:r.name, mascot:r.mascot, code:r.code,
  primary:r.primary, secondary:r.secondary, now:'2026-12-01T09:00' })) }, { now:'2026-12-01T09:00' });
const M = () => model([
  { key:'S1', name:'Sample High', mascot:'Hawks', code:'SMP' },
  { key:'S2', name:'Example East', mascot:'Bears', code:'EXE', primary:'#112233', secondary:'#445566' }
]);
const plan = text => C.schoolPastePlan(M(), text);

test('pasted colours fill a school in, and only what differs changes', () => {
  const [a, b] = plan('School\tMascot\tShorthand\tPrimary\tSecondary\nSample High\t\t\t#abcdef\t123456\nExample East\tBears\tEXE\t#112233\t#000000');
  assert.equal(a.kind, 'change');
  assert.deepEqual(a.patch, { 'Primary Colour':'#ABCDEF', 'Secondary Colour':'#123456' });
  assert.deepEqual(b.patch, { 'Secondary Colour':'#000000' });
  assert.equal(b.was['Secondary Colour'], '#445566');
});
test('a line without colours never clears the ones a school has', () => {
  assert.equal(plan('Example East, Bears, EXE')[0].kind, 'same');
  assert.equal(plan('Example East, Bears, EXE, , ')[0].kind, 'same');
});
test('a colour that isn’t a code leaves the line out and says which one', () => {
  const [r] = plan('Sample High, Hawks, SMP, #AABBCC, navy');
  assert.equal(r.kind, 'problem');
  assert.match(r.why, /navy/);
});
test('a new school keeps its colours, and a line without them still works', () => {
  const [a, b] = plan('Fiction Prep, Foxes, FIC, #A1B2C3, #FFFFFF\nMadeup, Moles, MAD');
  assert.deepEqual([a.kind, a.primary, a.secondary], ['new', '#A1B2C3', '#FFFFFF']);
  assert.deepEqual([b.kind, b.primary, b.secondary], ['new', '', '']);
});
