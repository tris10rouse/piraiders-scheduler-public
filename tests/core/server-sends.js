/* Mail, on the server: who gets it, never twice, and what a failure part-way leaves behind. The mailbox is a list (_server.js). */
'use strict';
const { T, assert } = require('./_shared.js'), { world, ME } = require('./_server.js');
const pad = n => String(n).padStart(3, '0');
// 100 invented students on the roster, each with a school and a personal address
const crowd = db => {
  const base = db.Students[0];
  db.Students = Array.from({ length:100 }, (_, i) => Object.assign({}, base, { 'Student Key':'ST' + pad(i), 'Scheduling Name':'Student ' + pad(i), 'First Name':'Student', 'Last Name':pad(i),
    'Student Email':'s' + pad(i) + '@school.example.invalid', 'Personal Email':'p' + pad(i) + '@home.example.invalid' }));
};
const all = w => w.read('Students').map(s => s['Student Key']);
const bcc = w => w.mail.flatMap(m => m.bcc.split(','));

T('team email: every student is on Bcc once, 45 to a message, and only you are in To', () => {
  const w = world({ seed:crowd }), out = w.gas.apiEmailTeam({ students:all(w), subject:'Schedule\nBcc: x@example.invalid', text:'Hello' });
  assert.equal(out.sent, 100); assert.deepEqual(w.mail.map(m => m.bcc.split(',').length), [45, 45, 10]);
  assert.equal(new Set(bcc(w)).size, 100); assert.ok(bcc(w).every(a => a.endsWith('@school.example.invalid')), 'personal addresses only when ticked');
  for (const m of w.mail) { assert.equal(m.to, ME); assert.equal(m.cc, undefined); assert.ok(!/\n/.test(m.subject)); }
  assert.ok(!/@/.test(JSON.stringify(out)), 'no address reaches the page');
});
T('team email: people who left get nothing, and personal addresses go only when ticked', () => {
  const w = world({ seed:db => { crowd(db); db.Students[0].Status = 'Inactive'; db.Students[1].Status = 'Graduated'; } });
  w.gas.apiEmailTeam({ students:['ST000', 'ST001', 'ST002'], personal:true, subject:'Hi', text:'Hi' });
  assert.deepEqual(bcc(w), ['s002@school.example.invalid', 'p002@home.example.invalid']);
});
T('team email: a failure part-way says how many it reached, without an address', () => {
  const w = world({ seed:crowd }); w.failMail = (m, n) => { if (n === 1) throw new Error('Invalid email: s050@school.example.invalid'); };
  assert.throws(() => w.gas.apiEmailTeam({ students:all(w), subject:'Hi', text:'Hi' }), e => /Sent to 45 of 100/.test(e.message) && /Check your Sent folder/.test(e.message) && !/@/.test(e.message));
  assert.equal(w.mail.length, 1);
});
T('team email: without enough of Google’s daily limit left, nobody gets it', () => {
  const w = world({ seed:crowd }); w.quota = 102;
  assert.throws(() => w.gas.apiEmailTeam({ students:all(w), subject:'Hi', text:'Hi' }), /daily email limit/); assert.equal(w.mail.length, 0);
});

// The availability reminder: on, due today (the made-up now is Friday, October 9), with an open Crew form
const remind = db => {
  crowd(db); db.Students[0].Status = 'Inactive';
  db.Settings.push(...Object.entries({ 'Student Reminder':'TRUE', 'Student Reminder Every':'2w', 'Student Reminder Day':'Friday', 'Student Reminder Start':'2026-10-09', 'Student Reminder Only With Shifts':'FALSE' }).map(([Setting, Value]) => ({ Setting, Value, Notes:'' })));
  db.Forms = [{ 'School Year':'2026-2027', 'Form Group':'Crew', 'Form ID':'crewform000001', 'Responder URL':'https://forms.example.invalid/crew', State:'Linked' }];
};
T('scheduled reminder: a second run the same day mails nobody again, and it is in Messages once', () => {
  const w = world({ seed:remind });
  w.gas.reminderRun_(); assert.equal(bcc(w).length, 99); w.gas.reminderRun_(); assert.equal(bcc(w).length, 99);
  const said = w.read('Messages'); assert.equal(said.length, 1); assert.ok(!/@/.test(JSON.stringify(said)));
  assert.equal(w.held, 0);
});
T('scheduled reminder: when Google stops it after the first batch, a retry that day doesn’t mail those students twice', () => {
  const w = world({ seed:remind }); w.failMail = (m, n) => { if (n === 1) throw new Error('Service invoked too many times'); };
  assert.throws(() => w.gas.reminderRun_(), /Sent to 45 of 99/); w.failMail = null; w.gas.reminderRun_();
  assert.equal(w.mail.length, 1); assert.equal(JSON.parse(w.props.PR_REMINDER_LAST).ok, false);
});
T('scheduled reminder: one that failed before anything went out is sent on the next run', () => {
  const w = world({ seed:remind }); w.failMail = () => { throw new Error('Service unavailable'); };
  assert.throws(() => w.gas.reminderRun_()); w.failMail = null; w.gas.reminderRun_(); assert.equal(new Set(bcc(w)).size, 99);
});
T('scheduled reminder: a week that isn’t a sending week, or a reminder that is off, mails nobody', () => {
  const w = world({ seed:remind }); w.now = '2026-10-16T10:00:00'; w.gas.reminderRun_(); assert.equal(w.mail.length, 0);
  const off = world({ seed:db => { remind(db); db.Settings.find(r => r.Setting === 'Student Reminder').Value = 'FALSE'; } }); off.gas.reminderRun_(); assert.equal(off.mail.length, 0);
});
