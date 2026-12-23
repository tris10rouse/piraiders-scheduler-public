/* Google Forms, on the server: each answer lands once, the newest wins, edits made in the app stay, and saves aren't held up meanwhile. */
'use strict';
const { T, assert, C } = require('./_shared.js'), { world } = require('./_server.js');
const YEAR = '2026-2027', STAFF = 'staff.example.invalid', at = (d, h) => '2026-10-0' + d + 'T' + h + ':00:00Z';
const title = (spec, key) => spec.find(q => q.key === key).title;
const spec = C.hiringFormSpec({ season:2026, staffDomain:STAFF });
const answers = o => Object.fromEntries(Object.entries(Object.assign({ 'First Name':'Robin', 'Last Name':'Invented', 'Personal Email':'Robin@home.example.invalid', 'Graduation Year':'2029', 'Ref 1 Name':'Pat Teacher',
  'Ref 1 Relationship':'Teacher', 'Ref 1 Email':'pat@' + STAFF, 'Ref 2 Name':'Lee Coach', 'Ref 2 Relationship':'Coach or director', 'Ref 2 Email':'lee@club.example.invalid' }, o)).map(([k, v]) => [title(spec, k), v]));
const FORMS = { Crew:'crew', 'Hiring Application':'apply', 'Reference Check':'refs', 'Interview Sign-up':'book', 'Offer Reply':'offer' };
function forms(seed, ...groups) {
  const w = world({ seed(db) {
    db.Settings = db.Settings.filter(r => r.Setting !== 'Hiring Staff Email Domain').concat({ Setting:'Hiring Staff Email Domain', Value:STAFF, Notes:'' });
    db.Students[0]['Student Email'] = 'first@school.example.invalid';
    db.Applicants = []; db.References = []; db.Availability = []; db['Form Map'] = [];
    db.Forms = groups.map(g => ({ 'School Year':YEAR, 'Form Group':g, 'Form ID':FORMS[g], State:'Linked' }));
    if (seed) seed(db);
  } });
  groups.forEach(g => w.form(FORMS[g])); return w;
}
const apply = (w, n, o) => w.forms.apply.answer(Object.assign({ id:'R' + n, at:at(1, '12'), email:'robin' + n + '@school.example.invalid', answers:answers({ 'First Name':'Robin' + n }) }, o));
const app = (w, n) => w.read('Applicants').find(a => a['Response ID'] === 'R' + n);

T('hiring: applications land once with two references each, and reading them never holds up a save', () => {
  const w = forms(null, 'Hiring Application'); for (let i = 1; i <= 30; i++) apply(w, i);
  assert.match(w.gas.apiHiringSync('').message, /^30 new applications/);
  assert.equal(w.read('Applicants').length, 30); assert.equal(w.read('References').length, 60); assert.equal(new Set(w.read('Applicants').map(a => a['Applicant Key'])).size, 30);
  assert.equal(app(w, 1)['Response Edit URL'], 'https://forms.example.invalid/edit/R1'); assert.equal(app(w, 1)['Personal Email'], 'robin@home.example.invalid');
  assert.deepEqual(w.lockedAsks, []);
  const before = w.cells(); assert.match(w.gas.apiHiringSync('').message, /^No new applications/); assert.deepEqual(w.cells(), before, 'nothing new, nothing written'); assert.deepEqual(w.lockedAsks, []);
});
T('hiring: a change made in the app stays until the student edits the form, then the newer answer wins', () => {
  const w = forms(null, 'Hiring Application'); apply(w, 1); w.gas.apiHiringSync('');
  const key = app(w, 1)['Applicant Key']; w.save(w.edit('Applicants', key, { 'First Name':'Rob' }));
  w.gas.apiHiringSync(''); assert.equal(app(w, 1)['First Name'], 'Rob');
  apply(w, 1, { at:at(2, '12'), answers:answers({ 'First Name':'Robyn', 'Ref 2 Email':'new@club.example.invalid' }) });
  assert.match(w.gas.apiHiringSync('').message, /1 edited application/);
  assert.equal(app(w, 1)['First Name'], 'Robyn'); assert.equal(w.read('Applicants').length, 1); assert.equal(w.read('References').length, 2);
  assert.ok(w.read('References').some(r => r.Email === 'new@club.example.invalid')); assert.deepEqual(w.lockedAsks, []);
});
T('hiring: an application brought back from set aside is checked, and a missing edit link is filled in', () => {
  const w = forms(null, 'Hiring Application'), s = w.read('Students').find(x => x.Status === 'Active' && x['Student Email']);
  apply(w, 1, { email:s['Student Email'] }); assert.match(w.gas.apiHiringSync('').message, /already on the crew/);
  assert.equal(app(w, 1).Stage, 'Withdrew'); assert.equal(w.read('References').length, 0);
  w.save(w.edit('Applicants', app(w, 1)['Applicant Key'], { Stage:'Applied', 'Stage Reason':'' }));
  w.gas.apiHiringSync(''); assert.equal(w.read('References').length, 2); w.lockedAsks = [];
  const sh = w.tab('Applicants'), col = sh.rows[0].indexOf('Response Edit URL') + 1; sh.put(2, col, '');
  w.gas.apiHiringSync(''); assert.equal(app(w, 1)['Response Edit URL'], 'https://forms.example.invalid/edit/R1'); assert.deepEqual(w.lockedAsks, []);
});
T('hiring: a reference answer reaches the reference whose code it has; one form that can’t be opened stops no other', () => {
  const w = forms(null, 'Hiring Application', 'Reference Check'); apply(w, 1); w.gas.apiHiringSync('');
  const ref = w.read('References')[0], t = k => title(C.REF_FORM, k);
  w.forms.refs.answer({ id:'A1', at:at(3, '12'), email:'', answers:{ [t('code')]:' ' + ref.Code.toLowerCase(), [t('Reliability')]:'4', [t('recommend')]:'Yes', [t('Comment')]:'Kind' } });
  w.forms.refs.answer({ id:'A2', at:at(3, '12'), email:'', answers:{ [t('code')]:'RF999-NOPE' } });
  w.forms.apply.broken = true;
  const out = w.gas.apiHiringSync(''); assert.match(out.message, /1 reference answer/); assert.match(out.message, /matches no reference/); assert.match(out.message, /Could not read: Hiring Application/);
  const got = w.read('References').find(r => r.Code === ref.Code); assert.equal(got.Status, 'Replied'); assert.equal(got.Reliability, 4); assert.equal(got.Comment, 'Recommends: Yes\nKind'); assert.deepEqual(w.lockedAsks, []);
});
T('hiring: an offer reply counts only from someone offered a place, and a change of mind is read', () => {
  const w = forms(null, 'Hiring Application', 'Offer Reply'); apply(w, 1); apply(w, 2); w.gas.apiHiringSync('');
  w.save(w.edit('Applicants', app(w, 1)['Applicant Key'], { Stage:'Offer' }));
  const t = k => title(C.OFFER_FORM, k), q = C.OFFER_FORM.find(x => x.key === 'Reply'), yes = q.choices.find(c => C.offerReply(c) === 'Accepted'), no = q.choices.find(c => C.offerReply(c) === 'Declined');
  const reply = (n, day, v) => w.forms.offer.answer({ id:'O' + n, at:at(day, '12'), email:'robin' + n + '@school.example.invalid', answers:{ [t('Reply')]:v } });
  reply(1, 4, yes); reply(2, 4, yes);
  assert.match(w.gas.apiHiringSync('').message, /1 offer reply, |1 offer reply\./); assert.equal(app(w, 1).Stage, 'Accepted'); assert.notEqual(app(w, 2).Stage, 'Accepted');
  w.gas.apiHiringSync(''); assert.equal(app(w, 1)['Replied At'], w.read('Applicants')[0]['Replied At']);
  reply(1, 5, no); w.gas.apiHiringSync(''); assert.equal(app(w, 1).Stage, 'Declined');
  // offered later: the reply left out before is read then
  w.save(w.edit('Applicants', app(w, 2)['Applicant Key'], { Stage:'Offer' })); w.gas.apiHiringSync(''); assert.equal(app(w, 2).Stage, 'Accepted'); assert.deepEqual(w.lockedAsks, []);
});

/* ---- the availability form */
function crew() {
  const w = forms(db => { db['Form Map'] = [{ 'Form ID':'crew', 'Question ID':'Q1', 'Shift Key':'SH1', 'School Year':YEAR }]; }, 'Crew');
  const st = w.read('Students').find(s => s.Status === 'Active' && s['Student Email']);
  return { w, st, say:(v, o) => w.forms.crew.answer(Object.assign({ id:'C1', at:at(9, '14'), email:st['Student Email'].toUpperCase(), answers:{ Q1:v } }, o)), got:() => w.read('Availability') };
}
T('availability: an answer lands once, an edit replaces it, and a stranger’s is named only by a masked address', () => {
  const { w, st, say, got } = crew(); say('Available'); say('Available', { id:'C2', email:'stranger@elsewhere.example.invalid' });
  const out = w.gas.apiSyncForms(''); assert.equal(out.updated, 1); assert.match(out.message, /st•••@elsewhere/); assert.ok(!/stranger@/.test(out.message));
  assert.deepEqual(got().map(a => [a['Student Key'], a.Answer]), [[st['Student Key'], 'Available']]);
  const before = w.cells(); assert.equal(w.gas.apiSyncForms('').updated, 0); assert.deepEqual(w.cells(), before);
  w.ms += 3600e3; say('Not Available', { at:at(9, '16') }); assert.equal(w.gas.apiSyncForms('').updated, 1);
  assert.deepEqual(got().map(a => a.Answer), ['Not Available']);
});
T('availability: a form that can’t be opened keeps its place, so nothing sent meanwhile is missed', () => {
  const { w, say, got } = crew(); w.gas.apiSyncForms(''); w.forms.crew.broken = true;
  w.ms += 3600e3; say('Available', { at:at(9, '15') }); assert.equal(w.gas.apiSyncForms('').failed, 1); assert.equal(got().length, 0);
  w.ms += 5 * 3600e3; w.forms.crew.broken = false; assert.equal(w.gas.apiSyncForms('').updated, 1); assert.equal(got().length, 1);
});
T('availability: a student added to the roster later gets the answers they already sent', () => {
  const { w, say, got } = crew(); say('Available', { email:'late@school.example.invalid' }); w.gas.apiSyncForms(''); assert.equal(got().length, 0);
  const s = w.read('Students')[1]; w.save(w.edit('Students', s['Student Key'], { 'Student Email':'late@school.example.invalid' }));
  w.ms += 2 * 3600e3; w.gas.apiSyncForms(''); assert.equal(got().length, 1);
});
