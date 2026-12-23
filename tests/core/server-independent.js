/* Independent filming and the year's archive, on the server (_server.js): the sign-up sheet students type in, the AV teachers' emails,
 * the videographer's drop-off folder, and what is left behind when Google fails or another save holds the lock. */
'use strict';
const { C, T, assert } = require('./_shared.js'), { world } = require('./_server.js');
const put = (db, o) => Object.entries(o).forEach(([Setting, Value]) => { db.Settings = db.Settings.filter(r => r.Setting !== Setting).concat([{ Setting, Value, Notes:'' }]); });
const YEAR = '2026-2027', TEACHER = 'av.teacher@school.example.invalid';
const game = (db, key, date, away, o) => Object.assign({}, db.Events[2], { 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Tennis vs ' + away, 'Event Type':'Tennis', 'Home School':'High', 'Away School':away,
  'Event Start':'18:00', 'Event End':'20:00', Offered:true, Cancelled:false, Tentative:false }, o);
// Two offered tennis games students film on their own
const indep = extra => db => {
  put(db, { 'Independent Lowest Grade':'9', 'Independent Clearing Dates':'none', 'Program Name':'PiRaiders' });
  db['Event Types'].push(Object.assign({}, db['Event Types'][1], { 'Event Type':'Tennis', 'Staffing Mode':'Independent', 'Has Opponent':true }));
  db.Events.push(game(db, 'EV0101', '2026-10-13', 'Mesa Sample'), game(db, 'EV0102', '2026-10-20', 'Hilltop Sample'));
  if (extra) extra(db);
};
const signed = (db, key, ev, st) => ({ 'Signup Key':key, 'School Year':YEAR, 'Event Key':ev, 'Student Key':st['Student Key'], Name:st['Scheduling Name'], From:'2026-10-01T09:00', To:'', 'Game At':'2026-10-13T18:00', Confirmed:true });

/* ---- the sign-up sheet */
const sheetOf = w => w.books[w.settings()['Signup Sheet ID: ' + YEAR]].getSheetByName('Games');
const rowOf = (sh, key) => sh.rows.findIndex(r => r[12] === key) + 1;
const now = w => w.read('Signups').filter(r => !r.To).map(r => r['Event Key'] + ' ' + r.Name).sort();
T('sign-up sheet: a name typed in is recorded once, moves with its game, and taking it off ends the sign-up', () => {
  const w = world({ seed:indep() }), name = w.read('Students')[0]['Scheduling Name'];
  w.gas.signupSync_({ create:true });
  const sh = sheetOf(w); assert.ok(rowOf(sh, 'EV0101') && rowOf(sh, 'EV0102'));
  sh.put(rowOf(sh, 'EV0102'), 10, name); w.gas.signupSync_({}); w.gas.signupSync_({});
  assert.deepEqual(now(w), ['EV0102 ' + name]); assert.equal(w.read('Signups').length, 1, 'three updates, one sign-up');
  w.save(w.edit('Events', 'EV0102', { 'Event Date':'2026-10-12' })); w.gas.signupSync_({});  // now the first row
  assert.ok(rowOf(sh, 'EV0102') < rowOf(sh, 'EV0101')); assert.equal(sh.rows[rowOf(sh, 'EV0102') - 1][9], name); assert.equal(sh.rows[rowOf(sh, 'EV0101') - 1][9] || '', '');
  sh.put(rowOf(sh, 'EV0102'), 10, ''); w.gas.signupSync_({});
  assert.deepEqual(now(w), []); assert.equal(w.props.PR_SIGNUP_SYNC, undefined, 'the next update isn’t held up');
});
T('sign-up sheet: a row that isn’t its game’s any more is never read as a sign-up', () => {
  const w = world({ seed:indep() }), [a, b] = w.read('Students').map(s => s['Scheduling Name']);
  w.gas.signupSync_({ create:true });
  const sh = sheetOf(w); sh.put(rowOf(sh, 'EV0101'), 10, a); w.gas.signupSync_({});
  sh.put(rowOf(sh, 'EV0102'), 10, b); sh.put(rowOf(sh, 'EV0102'), 13, 'EV0101');  // an update cut short left the wrong key beside this name
  w.gas.signupSync_({});
  assert.deepEqual(now(w), ['EV0101 ' + a]); assert.ok(rowOf(sh, 'EV0102'), 'the sheet is put right');
});
T('sign-up sheet: footage folders made while another save holds the lock are not left behind as doubles', () => {
  const w = world({ seed:indep() }), root = w.folder('Drop Off'); w.setting2 = v => { const s = w.tab('Settings'); s.put(s.getLastRow() + 1, 1, 'Footage Folder ID'); s.put(s.getLastRow(), 2, v); };
  w.setting2(root.id);
  const games = () => Object.values(w.items).filter(x => x.kind === 'folder' && !x.isTrashed() && /Tennis vs/.test(x.name)).map(x => x.name).sort();
  const make = w.gas.signupFolder_; w.gas.signupFolder_ = (...a) => { w.busy = true; return make(...a); };
  assert.throws(() => w.gas.signupSync_({ create:true }), /Another save or sync/); assert.deepEqual(games(), []);
  w.busy = false; w.gas.signupFolder_ = make; w.ms += 11 * 60000;  // the update that couldn’t finish frees its hold after ten minutes
  w.gas.signupSync_({ create:true }); w.gas.signupSync_({});
  assert.equal(games().length, 2); assert.ok(['EV0101', 'EV0102'].every(k => w.row('Events', k)['Footage Folder ID']));
});

/* ---- the equipment form */
T('equipment form: an answer lands once with its student, and a stranger’s address is never kept', () => {
  const w = world({ seed:indep(db => { put(db, { ['Equipment Form ID: ' + YEAR]:'equip-form', 'Hiring Student Email Domain':'school.example.invalid' }); db.Students[0]['Student Email'] = 'a@school.example.invalid'; }) }), form = w.form('equip-form');
  const answers = { 'What are you doing?':C.EQUIP_ACTIONS[0], 'Camera kit':'Kit 1', 'SD card':'Kit 1' };
  form.answer({ id:'R1', at:'2026-10-09T14:00:00Z', email:'A@school.example.invalid', answers }); form.answer({ id:'R2', at:'2026-10-09T14:05:00Z', email:'stranger@home.example.invalid', answers });
  w.gas.equipSync_({}); w.gas.equipSync_({});
  const rows = w.read('Equipment'); assert.deepEqual(rows.map(r => [r['Response ID'], r.Action, r.Kit]), [['R1', 'Checkout', 'Kit 1'], ['R2', 'Checkout', 'Kit 1']]);
  assert.equal(rows[0]['Student Key'], w.read('Students')[0]['Student Key']); assert.ok(!JSON.stringify(w.cells()).includes('stranger@')); assert.deepEqual(w.lockedAsks, []);
});

/* ---- the AV teachers' emails */
const teacher = db => { put(db, { 'Pickup Email':'TRUE' }); db['Hiring Contacts'] = [{ 'Contact Key':'HC1', Name:'Sample Teacher', Role:'AV teacher', School:'High', Email:TEACHER }]; db.Signups = [signed(db, 'SU0001', 'EV0101', db.Students[0])]; };
T('AV teachers: a pickup that came up after the week’s email goes out once, and one Google refused is tried again', () => {
  const w = world({ seed:indep(db => { teacher(db); db.Events.find(e => e['Event Key'] === 'EV0101')['Event Date'] = '2026-10-15'; }) });
  w.props.PR_PICKUP_SENT = JSON.stringify('2026-10-12T07:00:00'); w.now = '2026-10-13T10:00:00'; w.failMail = () => { throw new Error('Service invoked too many times for ' + TEACHER); };
  w.gas.pickupHourly_(); assert.equal(w.mail.length, 0); assert.ok(!w.errors.join().includes(TEACHER), 'the log names nobody');
  w.failMail = null; w.gas.pickupHourly_(); w.gas.pickupHourly_();
  assert.deepEqual(w.mail.map(m => m.to), [TEACHER]);
});
T('AV teachers: an overdue kit is told once, and again only when the first email never went', () => {
  const w = world({ seed:indep(db => { teacher(db); db.Events.find(e => e['Event Key'] === 'EV0101')['Event Date'] = '2026-10-01';
    db.Equipment = [{ 'Record Key':'EQ0001', 'School Year':YEAR, 'Response ID':'R1', 'Submitted At':'2026-09-30T12:00', 'Student Key':db.Students[0]['Student Key'], Action:'Checkout', Games:'EV0101', Kit:'Kit 1' }]; }) });
  w.failMail = () => { throw new Error('Service error'); };
  w.gas.pickupHourly_(); assert.equal(w.mail.length, 0);
  w.failMail = null; w.gas.pickupHourly_(); w.gas.pickupHourly_();
  assert.equal(w.mail.length, 1); assert.match(w.mail[0].subject, /overdue/);
});
T('AV teachers: the weekly email goes once a day, never to a student’s address', () => {
  const w = world({ seed:indep(db => { teacher(db); const e = db.Students[1]['Student Email'] = 'student@school.example.invalid'; db['Hiring Contacts'].push({ 'Contact Key':'HC2', Name:'Typed wrong', Role:'AV teacher', School:'High', Email:e }); }) });
  w.gas.ScriptApp.newTrigger = () => { const t = { timeBased:() => t, onWeekDay:() => t, atHour:() => t, create:() => null }; return t; }; w.gas.ScriptApp.WeekDay = {};
  w.gas.pickupRun_(); w.gas.pickupRun_();
  assert.deepEqual(w.mail.map(m => m.to), [TEACHER]);
});

/* ---- the videographer's drop-off folder */
T('Tang Drop Off: a finished video is filed once, also when another save held the lock the first time', () => {
  const w = world({ seed:db => { db['Hype Videos'] = [{ 'Project Key':'HV0001', 'School Year':YEAR, School:'High', Sport:'Football' }]; } }), drop = w.folder('Tang Drop Off'), home = w.folder('Hype home');
  const plain = drop.createFolder('Completed videos').createFolder('Without logo'); w.file('High Football Hype.mp4', plain, { mime:'video/mp4' });
  const s = w.tab('Settings'), set = (k, v) => { const r = s.getLastRow() + 1; s.put(r, 1, k); s.put(r, 2, v); };
  set(C.HYPE_DROP_KEY, C.hypeFolderUrl(drop.id)); set(C.hypeKey('folder', YEAR), 'https://drive.google.com/drive/folders/' + home.id);
  const copies = () => Object.values(w.items).filter(x => x.parent === home && !x.isTrashed()).length;
  w.failCopy = () => { w.busy = true; }; assert.throws(() => w.gas.hypeDropRun_({}), /Another save or sync/); assert.equal(copies(), 0);
  w.failCopy = null; w.busy = false; w.gas.hypeDropRun_({}); w.gas.hypeDropRun_({});
  assert.equal(copies(), 1); assert.match(w.row('Hype Videos', 'HV0001')['Drop Files'], /Football/);
});

/* ---- the archive copy */
const applied = db => { db.Applicants = [['AP1', 'Applied'], ['AP2', 'Accepted']].map(([k, Stage]) => ({ 'Applicant Key':k, 'School Year':YEAR, Stage, 'First Name':'Sample', 'Personal Email':k + '@home.example.invalid', Phone:'555-010-0100', 'District Student ID':'0099' })); };
const inCopy = (w, out) => { const b = w.books[/\/file\/(\w+)/.exec(out.url)[1]], [head, ...rows] = b.getSheetByName('Applicants').rows; return rows.filter(r => r[0]).map(r => r[head.indexOf('Phone')]); };
T('archive: the copy keeps private details only of people hired, and the live Sheet keeps them all', () => {
  const w = world({ seed:applied }), out = w.gas.apiArchiveYear(YEAR);
  assert.deepEqual(inCopy(w, out), ['', '555-010-0100']); assert.equal(w.row('Applicants', 'AP1').Phone, '555-010-0100');
  assert.ok(!out.warning, out.message); assert.equal(w.row('School Years', YEAR)['Archive URL'], out.url);
});
T('archive: it says so when the private details could not be cleared from the copy', () => {
  for (const fail of [w => { w.gas.archiveClearApplicants_ = () => { throw new Error('Service error'); }; }, w => { w.gas.SpreadsheetApp.openById = () => { throw new Error('Service error'); }; }]) {
    const w = world({ seed:applied }); fail(w); const out = w.gas.apiArchiveYear(YEAR);
    assert.ok(out.url && out.warning); assert.match(out.message, /couldn’t be cleared/);
  }
});
