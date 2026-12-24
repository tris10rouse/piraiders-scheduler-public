/* The files handed to the district, and starting a new school year, on the server (_server.js). */
'use strict';
const { C, T, assert, clone } = require('./_shared.js'), { world, ME } = require('./_server.js');
const put = (db, o) => Object.entries(o).forEach(([Setting, Value]) => { db.Settings = db.Settings.filter(r => r.Setting !== Setting).concat([{ Setting, Value, Notes:'' }]); });
const table = csv => { assert.equal(csv[0], '\ufeff', 'Excel needs the mark at the start'); const [head, ...rows] = C.parsePasted(csv.slice(1)).filter(r => r.some(Boolean)); return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };

// Two students from High work a school-day event on October 28
const trip = extra => world({ seed:db => {
  Object.assign(db.Students[0], { 'District Student ID':'0099011', 'Scheduling Name':'Star' }); Object.assign(db.Students[2], { 'District Student ID':'0099012', School:'High' });
  db.Shifts = [{ 'Shift Key':'SH0001', 'Event Key':'EV0017', 'Shift Name':'Broadcast', Timing:'Event times', 'Field Trip Needed':true }];
  db.Assignments = [0, 2].map((i, n) => ({ 'Assignment Key':'AS' + n, 'School Year':'2026-2027', 'Shift Key':'SH0001', 'Role Key':['CAM', 'DIR'][n], 'Student Key':db.Students[i]['Student Key'], Status:'Scheduled' }));
  db.Campuses = [{ School:'High', 'Campus Name':'North Example High', 'Campus ID':'001' }];
  Object.assign(db.Venues.find(v => v.Venue === 'Example Hall'), { 'Street Address':'1 Sample Way', City:'Sampleton', State:'TX', ZIP:'00000' });
  put(db, { 'Field Trip Sponsor ID':'S1', 'Field Trip Sponsor Last Name':'Sample', 'Field Trip Sponsor Cell':'555-010-0100', 'Program Name':'PiRaiders' });
  if (extra) extra(db);
} });
const KEY = 'SH0001|High';
T('field trip file: one line per student with the real ID and legal name, and the request is marked exported', () => {
  const w = trip(), out = w.gas.apiFieldTrips({ keys:[KEY] }), rows = table(out.csv);
  assert.deepEqual(rows.map(r => [r.StudentID, r.FirstName, r.LastName].join(' ')).sort(), w.read('Students').filter(s => s['District Student ID']).map(s => [s['District Student ID'], s['First Name'], s['Last Name']].join(' ')).sort());
  for (const r of rows) { assert.equal(r.EventDate, '2026-10-28'); assert.equal(r.CampusID, '001'); assert.equal(r.StudentCount, '2'); assert.equal(r.Address, '1 Sample Way'); assert.ok(r.ReleaseTime < r.ReturnTime); }
  assert.equal(w.row('Field Trips', KEY).Status, 'Exported');
  const { csv, ...rest } = out; const said = JSON.stringify([rest, w.read('Change Log')]); rows.forEach(r => assert.ok(!said.includes(r.StudentID), 'IDs are only in the file'));  // the whole ID: a log time can hold a part of one
});
T('field trip file: a missing or shared student ID stops the whole file, and nothing is marked', () => {
  for (const [id, why] of [['', /No district student ID/], ['0099011', /same district student ID/]]) {
    const w = trip(db => { db.Students[2]['District Student ID'] = id; }), before = w.cells();
    assert.throws(() => w.gas.apiFieldTrips({ keys:[KEY] }), why); assert.deepEqual(w.cells(), before); assert.equal(w.held, 0);
  }
});
T('field trip file: a crew change after the export says the district form may need a correction', () => {
  const w = trip(); w.gas.apiFieldTrips({ keys:[KEY] });
  const ask = () => C.fieldTrips(C.buildModel(w.gas.dbReadAll_(), { now:'2026-10-09T10:00' })).find(r => r.key === KEY); assert.equal(ask().changed, false);
  w.save(w.edit('Assignments', 'AS1', { Status:'Removed' })); assert.equal(ask().changed, true);
});
// The day after: attendance to the school's office
const office = extra => { const w = trip(db => { put(db, { 'Hiring Staff Email Domain':'staff.example.invalid', 'Attendance Office: High':'office@staff.example.invalid, someone@elsewhere.example.invalid' });
  db['Field Trips'] = [{ 'Shift Key':'SH0001', School:'High', 'School Year':'2026-2027', Status:'Submitted' }];
  db.Attendance = ['Present', 'Absent'].map((Status, n) => ({ 'Shift Key':'SH0001', 'School Year':'2026-2027', 'Student Key':db.Students[[0, 2][n]]['Student Key'], Status, 'Recorded At':'2026-10-28T15:00' })); if (extra) extra(db); }); w.now = '2026-10-29T09:00:00'; return w; };
const ASK = { event:'EV0017', school:'High' };
T('attendance office: goes only to the office’s own address with you in Cc, once, and no ID stays in the Sheet', () => {
  const w = office(); w.gas.apiOfficeSend(ASK);
  assert.equal(w.mail.length, 1); assert.equal(w.mail[0].to, 'office@staff.example.invalid'); assert.equal(w.mail[0].cc, ME); assert.equal(w.mail[0].bcc, undefined);
  assert.match(w.mail[0].attachments[0].data, /0099011/); assert.ok(!/00990/.test(w.mail[0].body + JSON.stringify([w.read('Messages'), w.read('Change Log')])));
  assert.throws(() => w.gas.apiOfficeSend(ASK), /Already sent/); assert.equal(w.mail.length, 1);
});
T('attendance office: a failed send can be tried again, one still going out can’t, and unmarked attendance stops it', () => {
  const w = office(); w.failMail = () => { throw new Error('Service unavailable'); }; assert.throws(() => w.gas.apiOfficeSend(ASK), /Service unavailable/); assert.equal(w.read('Messages').length, 0);
  w.failMail = () => { assert.throws(() => w.gas.apiOfficeSend(ASK), /being sent right now/); };  // a second tab presses Send while this one is going out
  w.gas.apiOfficeSend(ASK); assert.equal(w.mail.length, 1); assert.equal(w.read('Messages').length, 1);
  const un = office(db => { db.Attendance.pop(); }); assert.throws(() => un.gas.apiOfficeSend(ASK), /Mark attendance first: 1 of 2/); assert.equal(un.mail.length, 0);
});

const applicant = (n, o) => Object.assign({ 'Applicant Key':'AP000' + n, 'School Year':'2026-2027', 'Hiring For':'2027-2028', 'First Name':'Hire', 'Last Name':'Sample' + n, 'School Email':'h' + n + '@school.example.invalid', 'Personal Email':'h' + n + '@home.example.invalid', School:'High', 'Graduation Year':2029, Stage:'Accepted', Phone:'555-010-010' + n, 'District Student ID':'77001' + n }, o);
const pcf = { 'Hiring PCF Form URL':'https://forms.example.invalid/pcf', 'Hiring PCF Start Date':'2027-07-01', 'Hiring PCF Interview Committee':'A, B', 'Hiring PCF Campus':'Admin', 'Hiring PCF Employment Type':'Part time', 'Hiring PCF Position':'Crew' };
T('new hire file: complete hires only, the rest are named with what is missing, and a name can’t run as a formula', () => {
  const w = world({ seed:db => { put(db, pcf); db.Applicants = [applicant(1), applicant(2, { Phone:'' }), applicant(3, { 'First Name':'=HYPERLINK("x")' }), applicant(4, { Stage:'Declined' })]; } });
  const out = w.gas.apiHiringNewHireCsv({ keys:['AP0001', 'AP0002', 'AP0003', 'AP0004'] }), rows = table(out.csv);
  assert.deepEqual(rows.map(r => [r.HireID, r.StudentID, r.StartDate, r.GradeNextYear]), [['AP0001', '770011', '2027-07-01', '11']]);
  assert.deepEqual(clone(out.problems).map(p => p.key), ['AP0002', 'AP0003']); assert.match(out.problems[0].text, /no phone/);
});
T('new hire file: saving to Drive again replaces the old file, and a failed save keeps it', () => {
  const w = world({ seed:db => { put(db, pcf); db.Applicants = [applicant(1)]; } }), ask = { keys:['AP0001'], save:'drive' }, live = () => Object.values(w.items).filter(f => /^New hires/.test(f.name) && !f.isTrashed());
  w.gas.apiHiringNewHireCsv(ask); const [old] = live(), make = w.root.createFile; w.root.createFile = () => { throw new Error('Drive is full'); };
  assert.throws(() => w.gas.apiHiringNewHireCsv(ask), /Drive is full/); assert.deepEqual(live(), [old]);
  w.root.createFile = make; w.gas.apiHiringNewHireCsv(ask); assert.equal(live().length, 1); assert.notEqual(live()[0], old);
});

/* Start the next school year */
const roll = seed => { const w = world({ seed:db => { db.Applicants = [applicant(1, { 'Hiring For':'2026-2027', Stage:'On roster' }), applicant(2, { Stage:'Not hired' }), applicant(3)];
  db.Contacts = [['CT0001', 'Pat Sample', 'High'], ['CT0002', 'Lee Sample', 'East']].map(([k, Name, School]) => ({ 'Contact Key':k, Name, Title:'Head Coach', School, Email:k.toLowerCase() + '@staff.example.invalid', 'Event Type':'Football', Dates:true, Files:true, 'Check Each Year':true, 'Checked For':'2026-2027', Active:true }));
  db.Students[0]['Graduation Year'] = 2027; db.Students[1]['Graduation Year'] = 2029; if (seed) seed(db); } }); w.now = '2027-06-05T10:00:00';
  const db = w.gas.dbReadAll_(); w.plan = C.planRollover(db, C.buildModel(db, { now:'2027-06-05T10:00' }), {}); w.go = () => w.gas.apiRollover({ from:'2026-2027', to:'2027-2028', changes:w.plan.changes }); return w; };
T('new school year: last year closes, seniors graduate, everyone else stays, and old events are untouched', () => {
  const w = roll(), events = w.read('Events'); w.go();
  assert.equal(w.settings()['Active School Year'], '2027-2028'); assert.equal(w.row('School Years', '2026-2027').Status, 'Closed'); assert.equal(w.row('School Years', '2027-2028').Status, 'Active');
  assert.equal(w.row('Students', 'DEMO1').Status, 'Graduated'); assert.equal(w.row('Students', 'DEMO2').Status, 'Active');
  const now = w.read('Events'); assert.deepEqual(now.filter(e => e['School Year'] === '2026-2027'), events); assert.ok(now.filter(e => e['School Year'] === '2027-2028').every(e => e.Tentative === true));
  assert.throws(() => w.go(), /no longer the active year/, 'pressed twice'); assert.equal(w.save(w.edit('Events', 'EV0003', { Notes:'x' })).conflicts.length, 1, 'a closed year takes no edits');
});
T('new school year: private details of people not hired are cleared, and this spring’s hires keep theirs', () => {
  const w = roll(); w.go(); const has = k => ['Phone', 'Personal Email', 'District Student ID'].map(f => !!w.row('Applicants', k)[f]);
  assert.deepEqual(has('AP0001'), [false, false, false]); assert.deepEqual(has('AP0002'), [false, false, false]); assert.deepEqual(has('AP0003'), [true, true, true]); assert.equal(w.row('Applicants', 'AP0002')['Last Name'], 'Sample2');
});
T('new school year: something changed since the plan was made stops it before anything changes', () => {
  const w = roll(); w.save(w.edit('Students', 'DEMO1', { Status:'Inactive' })); const before = w.cells(); assert.throws(() => w.go(), /stopped before changing anything/); assert.deepEqual(w.cells(), before); assert.equal(w.held, 0);
});
T('new school year: contacts come along and ask to be checked; a new head coach replaces only their own sport and school', () => {
  const w = roll(), was = w.read('Contacts'); w.go(); assert.deepEqual(w.read('Contacts'), was);
  const db = w.gas.dbReadAll_(), M = C.buildModel(db, { now:'2027-08-02T10:00' }); assert.deepEqual(clone(C.coachesToCheck(M)).map(c => c.key).sort(), ['CT0001', 'CT0002']);
  const plan = C.contactFilePlan(M, [{ Name:'New Coach', Title:'Head Coach', School:'High', Email:'new@staff.example.invalid', 'Event Type':'Football' }]); assert.deepEqual(clone(plan.items).map(i => i.kind), ['replaced']);
  w.gas.apiSave({ year:'2027-2028', changes:C.contactFileOps(M, plan).map(o => { const before = o.row ? null : w.row('Contacts', o.key); return { table:'Contacts', key:o.key, before, after:o.row || Object.assign({}, before, o.patch) }; }) });
  assert.deepEqual(w.read('Contacts').map(c => [c.Name, c.Active]), [['Pat Sample', false], ['Lee Sample', true], ['New Coach', true]]); assert.match(w.row('Contacts', 'CT0001').Notes, /Replaced by New Coach/);
});
