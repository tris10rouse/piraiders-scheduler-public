/* 2.72.0 bug-check (1947): a day before a repair's Diagnosed, Sent Out or Tested leaves it out. */
/* 2.55.0 (R-78): a whole school year, one day at a time, to prove every To-do item shows up and clears when it should.
 * Preview and tests only: nothing here is in the real app (Code.gs has no pretend clock).
 *   YearSim.prepare(db)        the preview's data made into one full year (made-up checks planted, so every kind can show)
 *   YearSim.asOf(year, day, A) that year as it stood on the morning of `day`, with only what the pretend owner (A) has done
 *   YearSim.run(db, opts)      Aug 1 → Jul 31: each morning the To-do is read (Home's month, the weekly email's week) and
 *                              everything due by then is done; returns what each item did, kind by kind, and any problem found
 *   YearSim.dayDb(db, day)     the preview scenario "Your year, day by day": the data on `day`, everything due before it done
 * Students appear by key only; nothing here prints contact details.
 * 2.57.0 (R-83): run(db, { alerts: true }) lists every email alert the year would send.
 * 2.56.0 (R-78 part 2): the pretend owner ticks the new school year checklist (A.ny); open seats, sign-ups and scripts that the app drops once done count as done by the app. */
var YearSim = (function () {
  'use strict';
  var C = typeof Core !== 'undefined' ? Core : require('./core');
  var YEAR = '2026-2027', FROM = '2026-08-01', TO = '2027-07-31', ROLLOVER = '2026-07-28', MORNING = 'T07:00';
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function setS(db, name, value) { var r = (db.Settings || []).filter(function (x) { return x.Setting === name; })[0]; if (r) r.Value = String(value); else db.Settings.push({ Setting: name, Value: String(value), Notes: '' }); }

  /** What happens on given mornings that the owner didn't do: the app's own checks (the hourly runs) and changes after the fact.
   * Planted so every To-do kind can show at least once. Targets are picked from the data (the first that fits), so either dataset works. */
  function plants(db) {
    var M = C.buildModel(db, { now: FROM + MORNING }), out = [], at = function (d, t) { return d + 'T' + (t || '06:00'); };
    var add = function (when, why, fn) { out.push({ at: when, why: why, apply: fn }); };
    var calA = at('2026-09-14'), calB = at('2027-01-11'), calS = at('2026-08-03'), distAt = at('2026-12-07'), crewAt = at('2026-10-05'), crewOk = at('2026-10-06');
    add(calS, 'the calendar links have no games this school year yet (a last year\'s link?)', function (d) { setS(d, 'Calendar Check', calS + '|0|0|0|3|0|1'); });
    add(calA, 'the calendar links found 2 new games and a change, and a new independent game', function (d) { setS(d, 'Calendar Check', calA + '|2|1|0|3|0|0|1|0|0'); });
    add(calB, 'the calendar links found a cancelled game', function (d) { setS(d, 'Calendar Check', calB + '|0|0|1|3|0|0|0|0|0'); });
    add(distAt, 'the district calendar changed 3 dates', function (d) { setS(d, C.DISTRICT_CHECK_KEY, distAt + '|0|3|simdistrict1'); });
    add(crewAt, 'the Crew form check found a question for a deleted shift', function (d) {
      setS(d, C.crewCheckKey(YEAR), C.crewCheckValue({ problems: [{ code: 'gone', level: 'bad', text: 'A question is on the form for a shift you deleted.', fix: 'trash' }] }, crewAt));
    });
    add(crewOk, 'the next Crew form check finds it fixed', function (d) { setS(d, C.crewCheckKey(YEAR), C.crewCheckValue({ problems: [] }, crewOk)); });
    add(at('2027-01-05', '09:00'), 'a Skyward import with a week not approved', function (d) { skyward(d, '2027-01-05T09:00', 'Submitted'); });
    add(at('2027-01-12', '09:00'), 'the next Skyward import has it approved', function (d) { skyward(d, '2027-01-12T09:00', 'Approved'); });
    // a student taken off a posted October shift (after the post on Sep 25)
    var sh = M.shifts.filter(function (x) { return x.date > '2026-10-14' && x.month === '2026-10' && !x.cancelled && C.crewOf(M, x).length >= 2; })[0];
    if (sh) { var a = C.crewOf(M, sh)[0]; add(at('2026-10-13', '15:00'), 'a student taken off ' + sh.date + ' ' + sh.label + ' after October was posted', function (d) {
      (d.Assignments || []).forEach(function (r) { if (r['Assignment Key'] === a.key) { r.Status = 'Removed'; r['Updated At'] = '2026-10-13T15:00'; } });
    }); }
    // a broadcast changed after it went to BoxCast, and one no longer broadcast
    var bc = M.events.filter(function (e) { return e.broadcast && !e.cancelled && e.date > '2026-10-20' && e.date < '2026-11-01'; })[0];
    if (bc) add(at('2026-10-12', '12:00'), 'the description of ' + bc.date + ' ' + bc.name + ' changed after it went to BoxCast', function (d) {
      (d.Events || []).forEach(function (e) { if (e['Event Key'] === bc.key) e['Broadcast Description'] = (e['Broadcast Description'] || bc.name) + ' (senior night)'; });
    });
    var gone = M.events.filter(function (e) { return e.broadcast && !e.cancelled && e.date >= '2026-11-01' && e.date <= '2026-12-31'; })[0];
    if (gone) add(at('2026-10-26', '12:00'), gone.date + ' ' + gone.name + ' is no longer broadcast', function (d) {
      (d.Events || []).forEach(function (e) { if (e['Event Key'] === gone.key) e['Broadcast Needed'] = false; });
    });
    // a crew game moved to the next day after students answered for it (their answers are for the old time)
    var mapped = {}; (db['Form Map'] || []).forEach(function (q) { mapped[q['Shift Key']] = 1; });
    var mv = M.shifts.filter(function (x) { return mapped[x.key] && !x.cancelled && x.date > '2026-09-20' && x.date < '2026-10-01' && x.mode !== 'Everyone'; })[0];
    if (mv) add(at('2026-09-03', '12:00'), mv.event.date + ' ' + mv.event.name + ' moved to the next day after students answered', function (d) {
      (d.Events || []).forEach(function (e) { if (e['Event Key'] === mv.eventKey) e['Event Date'] = C.addDays(mv.event.date, 1); });
    });
    // an independent game moved after a student signed up, and a sign-up name that isn't a student
    var su = M.signups.filter(function (x) { var ev = M.eventByKey[x.event]; return !x.to && ev && !ev.cancelled && ev.date > '2027-01-06' && ev.start && x.from && x.from.slice(0, 10) < '2027-01-02'; })[0];
    if (su) { var ge = M.eventByKey[su.event]; add(at('2027-01-02', '12:00'), ge.date + ' ' + ge.name + ' moved an hour later after the sign-up', function (d) {
      (d.Events || []).forEach(function (e) { if (e['Event Key'] === ge.key) e['Event Start'] = C.addMin(ge.date + 'T' + ge.start, 60).slice(11, 16); });
    }); }
    var og = M.events.filter(function (e) { return e.independent && e.offered && !e.cancelled && e.date > '2027-01-20'; })[0];
    if (og) add(at('2027-01-12', '19:00'), 'a name on the sign-up sheet that isn\'t one of the students', function (d) {
      d.Signups = d.Signups || []; d.Signups.push({ 'Signup Key': 'SUSIM1', 'School Year': YEAR, 'Event Key': og.key, 'Student Key': '', Name: 'Sam Q.', From: '2027-01-12T19:00', To: '', 'Game At': C.gameAt(og), Replaces: '', Confirmed: false, 'Leaving Class': '', Notes: '' });
    });
    return out.sort(function (x, y) { return x.at.localeCompare(y.at); });
  }
  function skyward(db, at, status) {
    var st = (db.Students || []).filter(function (s) { return String(s.Status) === 'Active'; })[0]; if (!st) return;
    db['Skyward Hours'] = (db['Skyward Hours'] || []).filter(function (r) { return r.Notes !== 'Year simulation'; });
    db['Skyward Hours'].push({ 'Student Key': st['Student Key'], 'Week Start': '2026-12-13', 'Week End': '2026-12-19', 'School Year': YEAR, Status: status, Total: 6, 'First Imported At': '2027-01-05T09:00', 'Updated At': at, Notes: 'Year simulation' });
    db.Imports = db.Imports || []; db.Imports.push({ 'Import Key': 'IMSIM' + at.replace(/\D/g, '').slice(4, 12), Kind: 'Skyward', 'Imported At': at, Notes: 'Year simulation' });
  }

  /** One full year from the preview's data: the rollover on Jul 28 (the rolled-over extra events wait for their dates), the
   * To-do started that day, a Crew form in testing, and the planted checks. Hiring is moved to the spring by the caller (demo-server). */
  function prepare(db0) {
    var db = copy(db0);
    setS(db, 'Active School Year', YEAR);
    setS(db, 'To-do Started', ROLLOVER);
    setS(db, 'New Year Checklist: ' + YEAR, 'started');
    (db['School Years'] || []).forEach(function (y) { if (y['School Year'] === YEAR) { y.Notes = 'Started by rollover ' + ROLLOVER; y.Status = 'Active'; } });
    (db['To-do Tasks'] || []).forEach(function (t) { t.Starts = ROLLOVER; });
    // the rollover copied last year's extra events: the first is confirmed, the rest wait for a date (Ask for dates)
    var copied = 0;
    (db.Events || []).forEach(function (e) {
      if (e['School Year'] !== YEAR || ['Awards', 'General Sport', 'Other'].indexOf(e['Event Type']) < 0 || C.bool(e.Cancelled)) return;
      e.Notes = 'Copied from ' + C.addDays(String(e['Event Date']).slice(0, 10), -364) + ' (2025-2026). Confirm the date.'; e.Tentative = copied++ > 0; e.SimTentative = e.Tentative;
    });
    if (!C.crewFormOf(db, YEAR)) {
      db.Forms = db.Forms || [];
      db.Forms.push({ 'Form Key': 'FMSIM1', 'School Year': YEAR, 'Form Group': 'Crew', 'Form Name': 'PiRaiders Crew 2026-2027', 'Form ID': 'sim-crew-form', 'Edit URL': '', 'Responder URL': 'https://docs.google.com/forms/d/e/sim/viewform', State: 'Testing', 'Last Synced At': '', Notes: 'Year simulation' });
    }
    db._simPlants = plants(db);
    return db;
  }

  var stamp = function (v) { v = String(v || ''); return /^\d{4}-\d{2}-\d{2}/.test(v) ? (v.length === 10 ? v + 'T00:00' : v.slice(0, 16)) : ''; };
  /** The year on the morning of `day`: rows stamped later are gone, and only the pretend owner's work is done. */
  function asOf(year, day, A) {
    var db = copy(year), at = day + MORNING, later = function (v) { var s = stamp(v); return s && s > at; };
    var keep = function (t, col) { if (db[t]) db[t] = db[t].filter(function (r) { return !later(r[col]); }); };
    keep('Change Log', 'Timestamp'); keep('Equipment', 'Submitted At'); keep('Item Log', 'At'); keep('Publications', 'Recorded At'); keep('Imports', 'Imported At');
    keep('Messages', 'Sent At'); keep('Signups', 'From'); keep('Form Map', 'Added At'); keep('Availability', 'Response At'); keep('Applicants', 'Applied At');
    keep('References', 'Requested At'); keep('Hiring Scores', 'Updated At');
    // bug-check (Your data only): the hours, the work log and the cover marks from later; a sign-up ended later is still on
    keep('Work Log', 'Recorded At'); keep('Availability Overrides', 'Recorded At'); keep('Skyward Hours', 'First Imported At');
    (db['Skyward Hours'] || []).forEach(function (r) { if (later(r['Updated At'])) { r['Updated At'] = r['First Imported At']; r.Was = ''; } });
    (db['Availability Overrides'] || []).forEach(function (r) { if (later(r['Resolved At'])) { r['Resolved At'] = ''; if (r.Status === 'Resolved') r.Status = 'Active'; } });
    (db.Signups || []).forEach(function (r) { if (later(r.To)) r.To = ''; });
    var repLater = {}; db.Repairs = (db.Repairs || []).filter(function (r) { if (later(r.Opened)) { repLater[r['Item Key']] = 1; return false; } if (later(r.Back)) { r.Back = ''; r.Result = ''; } ['Diagnosed', 'Sent Out', 'Tested'].forEach(function (c) { if (later(r[c])) r[c] = ''; }); return true; });  // 2.72.0 bug-check: the stages too
    (db.Inventory || []).forEach(function (r) { if (repLater[r['Item Key']] && r.Status === 'In repair') r.Status = 'In service'; });
    (db.Applicants || []).forEach(function (a) { Object.keys(a).forEach(function (k) { if (/ At$/.test(k) && k !== 'Applied At' && k !== 'Updated At' && later(a[k])) a[k] = ''; }); });
    (db['Interview Slots'] || []).forEach(function (s) { if (later(s['Booked At'])) { s.Status = 'Open'; s['Applicant Key'] = ''; s['Booked At'] = ''; s['Invite Sent'] = ''; } });
    // the owner's work, as the pretend owner did it
    db.Attendance = (db.Attendance || []).filter(function (r) { return A.att[r['Shift Key']]; });
    db['To-do Log'] = A.log.slice();
    db.Publications = (db.Publications || []).concat(copy(A.pubs || []));
    var nyKey = 'New Year Checklist: ' + YEAR, ny = Object.keys(A.ny || {});  // 2.55.0 (R-78 part 2): the steps you ticked on the checklist
    if (ny.length) (db.Settings || []).forEach(function (r) { if (r.Setting === nyKey) r.Value = ['started'].concat(ny).join(','); });
    (db['Prep Tasks'] || []).forEach(function (t) { var d = A.prep[t['Task Key']]; t.Done = !!d; t['Done At'] = d || ''; });
    db['Hiring Checklist'] = (db['Hiring Checklist'] || []).map(function (r) { var d = A.hire[r.Auto || r['Task Key']]; r.Done = !!d; r['Done At'] = d || ''; return r; });
    Object.keys(A.hire).forEach(function (id) {
      if (db['Hiring Checklist'].some(function (r) { return (r.Auto || r['Task Key']) === id; })) return;
      db['Hiring Checklist'].push({ 'Task Key': 'HCSIM' + id, 'School Year': YEAR, Phase: '', Task: '', 'Due Date': '', Done: true, 'Done At': A.hire[id], Auto: id, Order: 0, Notes: 'Year simulation' });
    });
    (db.Events || []).forEach(function (e) { if (e.SimTentative && A.confirmed[e['Event Key']]) e.Tentative = false; });
    (year._simPlants || []).forEach(function (p) { if (p.at <= at) p.apply(db); });
    delete db._simPlants;
    return db;
  }

  /** The kind of an item, for the report: a task by its name, the rest by their prefix (equipment and Inventory by their problem). */
  function kindOf(x) {
    if (x.source === 'task' || x.source === 'once') return 'Task: ' + x.task.task;
    if (x.source === 'hiring') return 'Hiring step: ' + x.hireId;
    var it = String(x.item);
    if (/^EQ-/.test(it) || /^INV-/.test(it)) return it.split('-').slice(0, 2).join('-');
    if (/^ASKD-NONE-/.test(it)) return 'ASKD-NONE';
    if (/^BOXCAST-.*-gone$/.test(it)) return 'BOXCAST-gone';
    return it.split('-')[0];
  }
  /** An item read by its Item alone (a change to look at: byItem) is one item whatever day it is dated; the rest by Item and due day. */
  // Q-042: a logo item is one per school per board per school year; its due day follows the opponent's next game there and its tick carries
  // (TODO_CARRY), so it is one item too, dated by its latest due day.
  function idOf(x) { return x.byItem || /^LOGO-/.test(String(x.item)) ? x.item : x.id; }
  function newActor() { return { log: [], att: {}, prep: {}, hire: {}, confirmed: {}, pubs: [], ny: {} }; }
  /** The pretend owner does an item: what the real app would record when you do it. */
  function doItem(A, x, M, full, now) {
    if (x.source === 'prep') { A.prep[x.key] = now; return 'ticked on the event'; }
    if (x.source === 'hiring') { A.hire[x.hireId] = now; return 'ticked in Hiring'; }
    if (x.source === 'newyear') { A.ny = A.ny || {}; A.ny[x.nyId] = now; return 'ticked on the checklist'; }
    if (x.source === 'attendance' && !A.att[x.key]) { A.att[x.key] = now; return 'recorded attendance'; }
    // posting, a change notice and BoxCast leave the rows the app writes when you do them (Share the schedule, Change notice, the BoxCast file)
    var post = function (mo) {
      var v = (M.db.Publications || []).filter(function (p) { return p.Month === mo && p.Kind === 'Published'; }).reduce(function (m, p) { return Math.max(m, +p.Version || 0); }, 0) + 1;
      A.pubs.push({ 'Publication Key': 'PBSIM' + (A.pubs.length + 1), 'School Year': M.year, Month: mo, Kind: 'Published', Version: v, 'Recorded At': now, Snapshot: C.snapshot(M, mo), Hash: '', Notes: 'Year simulation' });
    };
    var boxcast = function (list) { var en = {}; list.forEach(function (e) { en[e.key] = C.boxcastHash(e); }); A.pubs.push({ 'Publication Key': 'PBSIM' + (A.pubs.length + 1), 'School Year': M.year, Month: 'BoxCast', Kind: 'BoxCast', Version: 1, 'Recorded At': now, Snapshot: { entries: en }, Hash: '', Notes: 'Year simulation' }); };
    if (x.task && x.task.auto === 'posted' && C.nextMonthOf(x.due.slice(0, 7)) <= TO.slice(0, 7)) post(C.nextMonthOf(x.due.slice(0, 7)));
    if (x.task && x.task.auto === 'boxcast') { var sem = C.semesterOf(M, x.due); boxcast(C.boxcastEntries(M, { from: sem.from, to: sem.to })); }
    if (/^NOTICE-/.test(x.item)) post(x.key);
    if (/^BOXCAST-/.test(x.item)) { var be = C.boxcastEntries(M, { from: now.slice(0, 10), to: TO }).filter(function (e) { return e.key === x.key; }); boxcast(be); }
    if (/^ASKD-/.test(x.item) && x.contact) { var ad = C.askDates(M); ad.byContact.forEach(function (g) { if (g.contact.key === x.contact) g.events.forEach(function (e) { A.confirmed[e.event.key] = 1; }); }); }
    A.log.push({ 'School Year': M.year, Item: x.item, 'Due Date': x.due, State: 'Done', 'Done At': now, Notes: x.item.indexOf(C.NEWG_PREFIX) === 0 ? String(x.key || '') : 'Year simulation' });
    return 'ticked';
  }
  function lists(db, day) {
    var now = day + MORNING, M = C.buildModel(db, { now: now }), HM = C.hiringModel(db, { now: now }), facts = C.hiringFacts(db, HM);
    var SK = C.skills(M, {}), trips = C.fieldTrips(M), base = { SK: SK, trips: trips, HM: HM, hiringFacts: facts, db: db };
    var items = C.todoItems(M, base);
    var home = C.todoList(M, Object.assign({ month: day.slice(0, 7), items: items }, base));
    var week = C.todoList(M, Object.assign({ from: day, until: C.addDays(day, 6), items: items }, base));
    return { M: M, HM: HM, items: items, home: home, week: week };
  }

  /** The replay. opts: { from, to, onDay(day, L), alerts } (2.57.0, R-83: alerts = also list every email alert the year would send,
   * checked each morning and at 4 PM, once per alert key). Returns { days, items, kinds, problems, alerts }. */
  function run(db0, opts) {
    opts = opts || {};
    var year = db0._simPlants ? db0 : prepare(db0), from = opts.from || FROM, to = opts.to || TO, A = newActor();
    var items = {}, days = [], problems = [], alerts = {};
    var note = function (id, kind, text) { problems.push({ id: id, kind: kind, text: text }); };
    for (var day = from; day <= to; day = C.addDays(day, 1)) {
      var db = asOf(year, day, A), L = lists(db, day), now = day + MORNING;
      var shown = {}; L.home.items.concat(L.week.items).forEach(function (x) { shown[x.id] = x; });
      L.items.forEach(function (x) {
        var id = idOf(x), r = items[id];
        if (!r) r = items[id] = { id: id, kind: kindOf(x), title: x.title, due: x.due, ws: x.ws, firstSeen: '', made: day, doneOn: '', how: '', autoOn: '', reopened: '', lateBy: 0 };
        if (!x.byItem) r.due = x.due;
        if (shown[x.id] && !x.done && !r.firstSeen) r.firstSeen = day;
        if (x.done) { if (x.state === 'auto' && !r.autoOn) r.autoOn = day; if (!r.doneOn) { r.doneOn = day; if (x.state === 'auto' && !r.how) r.how = 'ticked by the app'; } }
        else if (r.doneOn && !x.superseded && !r.reopened) { r.reopened = day; if (r.how !== 'ticked by the app') r.doneOn = ''; }
      });
      // an item the app drops once it's done (open seats filled, a sign-up came in, a script attached) counts as done by the app
      var here = {}; L.items.forEach(function (x) { here[idOf(x)] = 1; });
      Object.keys(items).forEach(function (id) { var r = items[id]; if (!here[id] && !r.doneOn && r.made < day && /^(SEATS|NOSIGN|SCRIPT)-/.test(id)) { r.doneOn = day; r.how = 'ticked by the app'; r.autoOn = r.autoOn || day; } });
      // the morning's lists: what's due by today gets done today (the weekly email's week and Home's month, as the owner reads them)
      var todo = L.week.items.filter(function (x) { return !x.done && x.due <= day; });
      todo.forEach(function (x) {
        var r = items[idOf(x)]; if (r.doneOn && !r.reopened) return;
        var how = doItem(A, x, L.M, year, now);
        if (how === 'recorded attendance') { r.how = 'recorded attendance (the app ticks it)'; return; }
        r.doneOn = r.doneOn || day; r.how = r.how || how;
        if (!(r.autoOn && r.autoOn <= r.due)) r.lateBy = Math.max(r.lateBy, Math.round((Date.parse(day) - Date.parse(x.due)) / 864e5));  // an item the app ticked on time that came back later isn't late
      });
      if (opts.alerts) [now, day + 'T16:00'].forEach(function (t) {
        var Mt = Object.create(L.M); Mt.now = t;
        C.alertsDue(Mt, { items: L.items, db: db, HM: L.HM }).forEach(function (a) { if (!alerts[a.key]) alerts[a.key] = { key: a.key, kind: a.kind, title: a.title, day: day, when: a.when }; });
      });
      days.push({ day: day, home: L.home.items.length, homeLeft: L.home.left, week: L.week.items.length, overdue: L.week.overdue, todo: todo.length });
      if (opts.onDay) opts.onDay(day, L, A);
    }
    // what the replay checks. A problem: an item that existed before its due day but wasn't on the list by then, one never done, one done
    // more than a day late, one of yours that came back after you did it. Notes (not problems): an item born after its due day (it shows
    // overdue the day it appears), and a tick the app took back when new work came in (hiring steps that tick themselves).
    var notes = [], tell = function (id, kind, text) { notes.push({ id: id, kind: kind, text: text }); };
    Object.keys(items).forEach(function (id) {
      var r = items[id]; if (r.due < from || r.due > to) return;
      if (r.made > r.due) { if (r.made > C.addDays(r.due, 1) && r.made > from) tell(id, r.kind, 'born ' + Math.round((Date.parse(r.made) - Date.parse(r.due)) / 864e5) + ' days after its due day: overdue the day it appears'); }  // one made in the evening of its due day shows the next morning
      else if (!r.firstSeen && r.how !== 'ticked by the app') note(id, r.kind, 'never on the To-do before it was done');
      else if (r.firstSeen && r.firstSeen > r.due && !(r.autoOn && r.autoOn <= r.due)) note(id, r.kind, 'first on the list ' + r.firstSeen + ', after its due day ' + r.due);
      if (!r.doneOn) note(id, r.kind, 'still not done at the end of the year');
      else if (r.lateBy > 1 && !(r.made > C.addDays(r.due, 1))) note(id, r.kind, 'done ' + r.lateBy + ' days late');
      if (r.reopened) (r.how === 'ticked by the app' ? tell : note)(id, r.kind, 'came back after it was done (' + r.reopened + ')');
    });
    var kinds = {};
    Object.keys(items).forEach(function (id) {
      var r = items[id], k = kinds[r.kind] = kinds[r.kind] || { kind: r.kind, n: 0, first: '', last: '', byApp: 0, byYou: 0, lead: [], ws: r.ws };
      if (r.due < from || r.due > to) return;
      k.n++; if (!k.first || r.due < k.first) k.first = r.due; if (!k.last || r.due > k.last) k.last = r.due;
      if (/app/.test(r.how)) k.byApp++; else if (r.how) k.byYou++;
      if (r.firstSeen) k.lead.push(Math.round((Date.parse(r.due) - Date.parse(r.firstSeen)) / 864e5));
    });
    Object.keys(kinds).forEach(function (k) { var L = kinds[k].lead.sort(function (a, b) { return a - b; }); kinds[k].leadMin = L.length ? L[0] : null; kinds[k].leadMax = L.length ? L[L.length - 1] : null; delete kinds[k].lead; });
    return { from: from, to: to, days: days, items: items, kinds: kinds, problems: problems, notes: notes, alerts: Object.keys(alerts).map(function (k) { return alerts[k]; }), plants: (year._simPlants || []).map(function (p) { return { at: p.at, why: p.why }; }) };
  }

  /** The preview's "Your year, day by day": the data on the morning of `day`, with everything due before it done (as the replay's owner would). */
  function dayDb(db0, day) {
    var year = db0._simPlants ? db0 : prepare(db0), A = newActor();
    // Two passes: the second sees what the first unlocked (an attendance recorded, then its item ticks itself; new items behind a tick).
    for (var pass = 0; pass < 2; pass++) {
      var db = asOf(year, day, A), L = lists(db, day), now = C.addDays(day, -1) + 'T16:00';
      L.items.forEach(function (x) { if (!x.done && x.due < day && !x.superseded) doItem(A, x, L.M, year, now); });
    }
    return asOf(year, day, A);
  }

  return { prepare: prepare, asOf: asOf, run: run, dayDb: dayDb, kindOf: kindOf, FROM: FROM, TO: TO, YEAR: YEAR, ROLLOVER: ROLLOVER };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = YearSim;
