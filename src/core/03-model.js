/* PiRaiders Core, part 03: schema helpers, the model (buildModel), queries. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0 (1996): an event’s rollMark reads through rollMarkOf (an old Yes is Date to be set). */
  /* ------------------------------------------------------------------ schema helpers */
  var KEYS = {
    'Settings': ['Setting'], 'School Years': ['School Year'], 'Students': ['Student Key'], 'Skills': ['Student Key', 'Role Group'],
    'Roles': ['Role Key'], 'Event Types': ['Event Type'], 'Crew Templates': ['Event Type', 'Role Key'], 'Events': ['Event Key'],
    'Shifts': ['Shift Key'], 'Assignments': ['Assignment Key'], 'Attendance': ['Shift Key', 'Student Key'], 'Skyward Hours': ['Student Key', 'Week Start'], 'Work Log': ['Shift Key', 'Student Key', 'Role Key', 'Kind'],
    'Skill Rules': ['Role Group'], 'Self Reports': ['Student Key', 'School Year', 'Topic'],
    'Availability': ['Student Key', 'Shift Key'], 'Availability Overrides': ['Override Key'],
    'Availability Reviews': ['Student Key', 'Shift Key'], 'Forms': ['School Year', 'Form Group'], 'Form Map': ['Form ID', 'Question ID'],
    'Publications': ['Publication Key'], 'Field Trips': ['Shift Key', 'School'], 'Venues': ['Venue'], 'Campuses': ['School'], 'Bell Schedule': ['School', 'Period'],
    'Prep Tasks': ['Task Key'], 'Task Templates': ['Template Key'], 'Change Log': ['Change ID'], 'AI Log': ['Call ID'], 'Engine Reports': ['Bytes SHA-256'], 'Lists': ['#'],
    'Messages': ['Message Key'], 'Notice States': ['School Year', 'Notice ID'],
    'Applicants': ['Applicant Key'], 'Hiring Scores': ['Applicant Key', 'Criterion'], 'Hiring Criteria': ['Criterion'], 'References': ['Reference Key'],
    'Interview Slots': ['Slot Key'], 'Room Holds': ['School Year', 'Date', 'Room'], 'Hiring Contacts': ['Contact Key'], 'Hiring Checklist': ['Task Key'],
    'To-do Tasks': ['Task Key'], 'To-do Log': ['School Year', 'Item', 'Due Date'],
    'Schedule Links': ['Link Key'], 'Imports': ['Source ID'], 'Signups': ['Signup Key'], 'Equipment': ['Record Key'],  // 2.13.0, 2.14.0, 2.15.0
    'Event Files': ['File Key'],  // 2.38.0 (R-34)
    'Contacts': ['Contact Key'],  // 2.40.0 (R-52)
    'Sponsors': ['Sponsor Key'],  // 2.46.0 (R-56)
    'Inventory': ['Item Key'], 'Item Log': ['Log Key'], 'Repairs': ['Repair Key'],  // 2.51.0 (R-71)
    'Boards': ['Board Key'], 'Board Buttons': ['Button Key'],  // 2.67.0 (R-88)
    'Schools': ['School Key'],  // 2.110.0 (R-125 part 1)
    'Scratch Pad': ['Note Key'],  // R-165 part 1 (2909)
    'Training Sessions': ['Session Key'], 'Training Items': ['Item Key'],  // R-166 part 1 (2936)
    'Drop-offs': ['Drop Key'],  // R-155 part 1
    'Skill Changes': ['School Year', 'Student Key', 'Role Group', 'When'],  // R-173 part 2 (3271)
    'Season Awards': ['School Year', 'Award'],  // R-22 part 1 (3476)
    'Hype Videos': ['Project Key']  // Q-024 part 1
  };
  function rowKey(table, row) {
    var k = KEYS[table];
    if (!k) return '';
    return k.map(function (c) { return str(row[c]); }).join('|');
  }
  var PREFIX = { 'Students': ['Student Key', 'PI'], 'Events': ['Event Key', 'EV'], 'Shifts': ['Shift Key', 'SH'], 'Assignments': ['Assignment Key', 'AS'],
    'Availability Overrides': ['Override Key', 'OV'], 'Publications': ['Publication Key', 'PB'], 'Prep Tasks': ['Task Key', 'PT'],
    'Task Templates': ['Template Key', 'TT'], 'Messages': ['Message Key', 'MS'],
    'Applicants': ['Applicant Key', 'AP'], 'References': ['Reference Key', 'RF'], 'Interview Slots': ['Slot Key', 'IS'], 'Hiring Contacts': ['Contact Key', 'HC'], 'Contacts': ['Contact Key', 'CT'], 'Sponsors': ['Sponsor Key', 'SP'], 'Schools': ['School Key', 'SC'], 'Scratch Pad': ['Note Key', 'NT'], 'Training Sessions': ['Session Key', 'TS'], 'Training Items': ['Item Key', 'TI'], 'Drop-offs': ['Drop Key', 'DO'], 'Hype Videos': ['Project Key', 'HV'], 'Hiring Checklist': ['Task Key', 'HT'], 'To-do Tasks': ['Task Key', 'TD'], 'Schedule Links': ['Link Key', 'SL'], 'Signups': ['Signup Key', 'SU'], 'Equipment': ['Record Key', 'EQ'], 'Event Files': ['File Key', 'EF'], 'Inventory': ['Item Key', 'IT'], 'Item Log': ['Log Key', 'IL'], 'Repairs': ['Repair Key', 'RP'], 'Boards': ['Board Key', 'BD'], 'Board Buttons': ['Button Key', 'BB'] };  // 2.51.0 (R-71); 2.67.0 (R-88)
  /** Next free key like AS0042 for a table, given its current rows. */
  function nextKey(table, rows, extraUsed) {
    var p = PREFIX[table]; if (!p) throw new Error('No key prefix for ' + table);
    var max = 0, used = {};
    (rows || []).forEach(function (r) {
      var k = str(r[p[0]]); used[k] = 1;
      var m = new RegExp('^' + p[1] + '(\\d+)$').exec(k);
      if (m) max = Math.max(max, +m[1]);
    });
    (extraUsed || []).forEach(function (k) { used[k] = 1; var m = new RegExp('^' + p[1] + '(\\d+)$').exec(k); if (m) max = Math.max(max, +m[1]); });
    var key;
    do { key = p[1] + pad(++max, 4); } while (used[key]);
    return key;
  }
  /** B-15 (backlog): keys something still names after their row is gone, so nextKey never hands them out again: every key in a
   * To-do Log Item (any year: ATT-SH0008 is the tick of shift SH0008) and the last import's record (Undo import removes rows by key).
   * Returns { table: [keys] } for nextKey's extraUsed (only the highest matters there). */
  function keysHeld(db) {
    var out = {}, byPfx = {};
    Object.keys(PREFIX).forEach(function (t) { byPfx[PREFIX[t][1]] = t; });
    var add = function (t, k) { if (t && PREFIX[t] && new RegExp('^' + PREFIX[t][1] + '\\d+$').test(k)) (out[t] = out[t] || []).push(k); };
    (db['To-do Log'] || []).forEach(function (r) {
      str(r.Item).split(/[^A-Za-z0-9]+/).forEach(function (part) { var m = /^([A-Z]{2})\d{4,}$/.exec(part); if (m) add(byPfx[m[1]], part); });
    });
    var rec = lastDataImport(settingsMap(db));
    if (rec && rec.added) Object.keys(rec.added).forEach(function (t) {
      if (!PREFIX[t] || !KEYS[t] || KEYS[t].length !== 1 || !Array.isArray(rec.added[t])) return;
      rec.added[t].forEach(function (k) { str(k).split('..').forEach(function (x) { add(t, x); }); });
    });
    return out;
  }
  function settingsMap(db) {
    var m = {};
    (db['Settings'] || []).forEach(function (r) { m[str(r.Setting)] = str(r.Value); });
    return m;
  }

  /* ------------------------------------------------------------------ model
   * buildModel indexes the tables for one school year and computes every
   * value that used to be a spreadsheet formula. Rebuilding is cheap
   * (well under 5 ms for a full season), so the app rebuilds after each edit. */
  function buildModel(db, opts) {
    opts = opts || {};
    var S = settingsMap(db);
    var tz = S['Time Zone'] || 'America/Chicago';
    var year = opts.year || S['Active School Year'];
    var now = opts.now || nowIn(tz);
    var yearRow = yearBounds((db['School Years'] || []).filter(function (y) { return str(y['School Year']) === year; })[0] || {}, year);
    var season = num(yearRow['Season Start Year']) || +String(year).slice(0, 4);
    var M = { version: VERSION, db: db, settings: S, tz: tz, year: year, now: now, season: season, yearRow: yearRow,
      readOnly: str(yearRow.Status) === 'Closed', issues: [] };

    // Roles
    M.roles = (db['Roles'] || []).filter(function (r) { return str(r['Role Key']); }).map(function (r) {
      return { key: str(r['Role Key']), name: str(r['Role Name']) || str(r['Role Key']), short: str(r['Short Name']) || str(r['Role Name']),
        group: str(r['Role Group']) || str(r['Role Name']), display: num(r['Display Order']) === null ? 999 : num(r['Display Order']),
        fill: num(r['Fill Order']) !== null ? num(r['Fill Order']) : num(r['Display Order']) !== null ? num(r['Display Order']) : 999,
        lead: bool(r['Lead Role']), active: r['Active'] === '' || r['Active'] === undefined ? true : bool(r['Active']), desc: str(r.Description) };
    }).sort(function (a, b) { return a.display - b.display || a.name.localeCompare(b.name); });
    M.roleByKey = {}; M.roles.forEach(function (r) { M.roleByKey[r.key] = r; });
    M.fillOrder = M.roles.slice().sort(function (a, b) { return a.fill - b.fill || a.display - b.display; });

    // Event types and crew templates
    M.types = {};
    (db['Event Types'] || []).forEach(function (t) {
      var name = str(t['Event Type']); if (!name) return;
      M.types[name] = { name: name, mode: str(t['Staffing Mode']) || 'Roles', timing: str(t['Default Timing']) || 'Standard',
        // Bug-check: a sport (Independent) left blank works 30 minutes before to an hour after, like a new sport; a crew type 150 and 30.
        before: num(t['Work Before (min)']) === null ? (str(t['Staffing Mode']) === 'Independent' ? 30 : 150) : num(t['Work Before (min)']),
        after: num(t['Work After (min)']) === null ? (str(t['Staffing Mode']) === 'Independent' ? 60 : 30) : num(t['Work After (min)']),
        lead: num(t['Broadcast Lead (min)']) === null ? 15 : num(t['Broadcast Lead (min)']),
        tail: num(t['Broadcast Tail (min)']) === null ? 15 : num(t['Broadcast Tail (min)']),
        fixedEnd: str(t['Broadcast Fixed End']), broadcast: bool(t['Broadcast By Default']), form: str(t['Availability Form']) || 'Auto',
        lowStakes: str(t['Low Stakes']) === 'Yes' ? 'Yes' : 'No',
        backups: num(str(t['Backups Wanted'])) === null ? null : Math.max(0, Math.min(20, Math.round(num(t['Backups Wanted'])))),  // 2.9.1: blank = Settings › General
        opponent: hasOpponentValue(name, t['Has Opponent']),  // 2.12.0: the Data check asks for an opponent
        independent: str(t['Staffing Mode']) === 'Independent',  // 2.13.0: games students film on their own (R-20): no shifts, no crew
        board: unstaffedMode(t['Staffing Mode']),  // Q-093: Unstaffed, or the old Board only  // 2.67.0 (R-88, 1877): nothing but board work: no shifts, never on a crew screen
        cover: num(str(t['Games To Cover'])) === null ? 3 : Math.max(0, Math.round(num(t['Games To Cover']))), coverPer: str(t['Cover Per']) === 'Total' ? 'Total' : 'School',
        crosstown: str(t['Crosstown Game']) === '' ? true : bool(t['Crosstown Game']),  // 2.14.0: games to cover (decision 391)
        // 2.21.0 (decisions 623, 624): the type's usual start and length; blank = the app's old times (New event 7:00–10:30 PM, a game 2 hours).
        usualStart: isTime(parseTimeText(str(t['Usual Start']))) ? parseTimeText(str(t['Usual Start'])) : '', length: num(str(t['Usual Length (min)'])) > 0 ? Math.min(1439, Math.round(num(t['Usual Length (min)']))) : null,
        rollMark: rollMarkOf(t['Rolls Over']) };  // 2.81.0 (1996): an old Yes is Date to be set  // 2.75.0 (R-95, 1983): or Same date  // 2.40.0 (R-52, 1177)  // QA: under a day, so the end never equals the start
    });
    M.channels = schoolChannels(S);
    M.contacts = contactList(db);  // 2.40.0 (R-52)
    var schoolRows = schoolList(db); M.schools = schoolRows.filter(function (s) { return !s.aside; }); M.schoolsAside = schoolRows.filter(function (s) { return s.aside; }); M.schoolByKey = {}; schoolRows.forEach(function (s) { M.schoolByKey[s.key] = s; });  // 2.110.0 (R-125 part 1)
    M.sponsors = sponsorList(db); M.sponsorByKey = {}; M.sponsors.forEach(function (sp) { M.sponsorByKey[sp.key] = sp; });  // 2.46.0 (R-56)
    M.boards = boardList(db); M.boardByKey = {}; M.boards.forEach(function (b) { M.boardByKey[b.key] = b; }); M.boardButtons = boardButtonList(db);  // 2.67.0 (R-88)
    M.notes = noteList(db);  // R-165 part 1 (2909): every year's notes (the table isn't per year)
    M.training = trainingRows(db);  // R-166 part 1 (2936): every year's sessions and items (trainingPlan picks a year)
    M.templates = {};
    (db['Crew Templates'] || []).forEach(function (r) {
      var t = str(r['Event Type']), k = str(r['Role Key']);
      if (!t || !k) return;
      M.templates[t] = M.templates[t] || [];
      if (bool(r.Included) && M.templates[t].indexOf(k) < 0) M.templates[t].push(k);
    });

    // Students
    M.students = (db['Students'] || []).filter(function (s) { return str(s['Student Key']); }).map(function (s) {
      var grad = num(s['Graduation Year']), first = num(s['First Season Year']);
      return { key: str(s['Student Key']), name: str(s['Scheduling Name']) || str(s['Student Key']), last: str(s['Last Name']), firstName: str(s['First Name']),
        hasId: !!str(s['District Student ID']), idTail: str(s['District Student ID']).slice(-2),
        school: str(s.School), grad: grad, first: first, status: stuWord(s.Status, ['Active', 'Incoming', 'Inactive', 'Graduated']) || 'Active', email: str(s['Student Email']).toLowerCase(),
        grade: grad ? 13 + season - grad : null, year: first && season - first + 1 >= 1 ? season - first + 1 : null,
        doubles: stuWord(s['Doubles OK'], ['Yes', 'No', 'Ask']) || 'Ask', cap: 0 /* 2.52.0 (his note, decision 1525): no monthly cap any more; the Sheet column stays, unread */, notes: str(s.Notes),
        agreement: str(s['Agreement Signed']).slice(0, 10), clockTested: str(s['Clock-in Tested']).slice(0, 10), trained: str(s['Training Cleared']).slice(0, 10),  // 2.14.0 (decision 363)
        // 2.37.0 (R-47, decisions 1051–1065): the ticks ('' = follow the date, Yes, No) and the agreement's copy. Can Drive is no longer read (1064).
        marks: { agreement: indMarkWord(s['Agreement Done']), clockTested: indMarkWord(s['Clock-in Done']), trained: indMarkWord(s['Training Done']) },
        agreeFile: str(s['Agreement File ID']), agreeFileName: str(s['Agreement File Name']), agreePaper: bool(s['Agreement Paper']) };
    });
    M.students.forEach(function (s) { s.active = s.status === 'Active'; });
    M.students.sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
    M.studentByKey = {}; M.students.forEach(function (s) { M.studentByKey[s.key] = s; });
    // Skills: M.skills holds the levels you set (a floor); M.skillRows adds Pinned and Source.
    // The levels the app works out from experience come from Core.skills(M).
    M.skills = {}; M.skillRows = {};
    (db['Skills'] || []).forEach(function (k) {
      var s = str(k['Student Key']), g = str(k['Role Group']), l = normLevel(k.Level);
      if (!s || !g) return;
      // Level holds a skill level (Novice, Intermediate, Advanced) or an access choice: Open (opened by you)
      // or Unavailable (closed by you). Pre-2.4 words (Learning, Ready, Lead) still read correctly.
      (M.skillRows[s] = M.skillRows[s] || {})[g] = { level: LEVELS.indexOf(l) > 0 ? l : '', access: ACCESS.indexOf(l) >= 0 ? l : '', pinned: bool(k.Pinned), source: str(k.Source), notes: str(k.Notes), at: str(k['Updated At']) };
      if (LEVELS.indexOf(l) > 0) (M.skills[s] = M.skills[s] || {})[g] = l;
    });
    M.rules = skillRules(db, M.roles); M.rulesList = Object.keys(M.rules).map(function (g) { return M.rules[g]; });
    var rot = str(S['Camera Rotation Roles']) || 'CAM1,CAM2,CAM3,CAM4,CAM5';   // "-" = no rotation
    M.rotation = rot === '-' ? [] : rot.split(/[,\s]+/).filter(function (k) { return M.roleByKey[k] && M.roleByKey[k].active; });
    // The entry camera position: a rotation role whose rule opens from the start (Camera), else the first rotation role.
    var camRole = M.rotation.filter(function (k) { var r = M.rules[M.roleByKey[k].group]; return r && r.unlockedBy === 'Start'; })[0] || M.rotation[0];
    M.cameraGroup = camRole ? M.roleByKey[camRole].group : (M.rules.Camera ? 'Camera' : (M.rulesList[0] || { group: 'Camera' }).group);
    M.assistOf = assistGroups(M.rules, M.roles, M.cameraGroup);  // 2.53.0 bug-check: never the camera group
    // Year 1 seniors: positions marked "End of year" in Skill Rules open for them on this date (default Apr 1).
    // A date from another school year is ignored (it was last year's), so the fast track never opens early after the rollover.
    var sff = str(S['Senior Fast Track From']).slice(0, 10);
    M.seniorFrom = isDate(sff) && sff >= season + '-08-01' && sff <= (season + 1) + '-07-31' ? sff : (season + 1) + '-04-01';  // any date in this school year

    // Events (this year)
    M.events = []; M.eventByKey = {};
    // 2.67.0 (R-88, 1877): an event of a Board only type with no shifts lives in M.boardEvents, not M.events, so no crew or independent
    // screen ever lists it (one rule); M.eventByKey still finds it. One that has shifts (its type changed later) stays a crew event.
    M.boardEvents = []; var hasShifts = {}; (db.Shifts || []).forEach(function (s) { hasShifts[str(s['Event Key'])] = 1; });
    (db['Events'] || []).forEach(function (e) {
      var key = str(e['Event Key']); if (!key || str(e['School Year']) !== year) return;
      var type = M.types[str(e['Event Type'])] || (str(e['Event Type']) === OLD_BOARD_MODE && M.types[BOARD_MODE]) || M.types.Other ||  /* Q-093: an older copy's event of the renamed type */ { name: str(e['Event Type']), mode: 'Roles', timing: 'Standard', before: 150, after: 30, lead: 15, tail: 15, fixedEnd: '', broadcast: true, form: 'Auto', lowStakes: 'No', opponent: hasOpponentValue(str(e['Event Type'])) };
      var date = str(e['Event Date']), st = str(e['Event Start']), en = str(e['Event End']);
      var ev = { key: key, date: date, name: str(e['Event Name']) || key, type: str(e['Event Type']), typeRule: type,
        home: str(e['Home School']), away: str(e['Away School']), venue: str(e.Venue), start: st, end: en,
        broadcast: bool(e['Broadcast Needed']), cancelled: bool(e.Cancelled), tentative: bool(e.Tentative),
        description: str(e['Broadcast Description']), notes: str(e.Notes), row: e, shifts: [],
        hidden: str(e['Checks Hidden']).split(/[,;\s]+/).filter(Boolean), calId: str(e['Calendar ID']), offered: bool(e.Offered), footage: str(e['Footage Folder ID']), importNote: str(e['Import Note']), footageCount: num(e['Footage Count']), footageAt: str(e['Footage Checked At']).slice(0, 16), old: isOld(e), schoolDayMark: ['Yes', 'No'].indexOf(str(e['School Day'])) >= 0 ? str(e['School Day']) : '', indTraining: bool(e['Independent Training']),
        rollMark: rollMarkOf(e['Rolls Over']), bigGame: bool(e['Big Game']), trains: listOf(e['Trains Positions']), highlights: str(e.Highlights) };  // 2.43.0 (R-61, 1248): an advanced training day's positions  // 2.42.0 (R-30, 1249)  // 2.40.0 (R-52, 1177)  // 2.37.0 (R-47, decision 1060)  // 2.16.0: School Day (decision 487); 2.12.0: problems you marked This is fine; 2.13.1: the calendar link's id
      ev.independent = !!type.independent;  // 2.13.0
      ev.boardKey = str(e.Board); ev.boardLoaded = bool(e['Board Loaded']);  // 2.67.0 (R-88)
      ev.boardOnly = !!type.board && !ev.independent && !hasShifts[key];
      if (ev.boardOnly) ev.broadcast = false;
      if (ev.independent) {
        ev.broadcast = false;  // students film it on their own: never a BoxCast broadcast (decision 397)
        var glen = type.length || GAME_MINUTES;  // 2.21.0 (decision 624): the sport's game length
        if (isTime(st) && !isTime(en)) ev.end = en = pad(((timeMin(st) + glen) % 1440) / 60 | 0) + ':' + pad((timeMin(st) + glen) % 60);  // a start typed later: the sport's game length
      }
      ev.month = monthOf(date);
      ev.startDT = isDate(date) && isTime(st) ? date + 'T' + pad(timeMin(st) / 60 | 0) + ':' + pad(timeMin(st) % 60) : '';
      ev.endDT = '';
      if (isDate(date) && isTime(en)) {
        ev.endDT = minDT(dtMin(date + 'T00:00') + timeMin(en) + (isTime(st) && timeMin(en) < timeMin(st) ? 1440 : 0));
      }
      // Status: v1 rule — Cancelled box wins; Completed once the event (or its day) has finished.
      var finish = ev.endDT || (isDate(date) ? addDays(date, 1) + 'T00:00' : '');
      ev.status = ev.cancelled ? 'Cancelled' : (finish && now >= finish ? 'Completed' : 'Planned');
      // Broadcast window and channel.
      ev.channel = str(e['Broadcast Channel']) || channelFor(M.channels, ev.home);  // 2.21.0 (decision 625): Settings › General › Dropdown lists › Schools
      var bso = str(e['Broadcast Start Override']), beo = str(e['Broadcast End Override']);
      ev.bBad = (bso && !isDT(date + 'T' + normTime(bso))) || (beo && !isDT(date + 'T' + normTime(beo)));  // 2.27.1 bug-check: "10pm" typed in the Sheet
      ev.bStart = bso && isDate(date) ? date + 'T' + normTime(bso) : (ev.startDT ? addMin(ev.startDT, -type.lead) : '');
      if (beo && isDate(date)) {
        ev.bEnd = date + 'T' + normTime(beo);
        if (ev.bStart && ev.bEnd < ev.bStart) ev.bEnd = addDays(date, 1) + 'T' + normTime(beo);
      } else if (type.fixedEnd && isDate(date)) ev.bEnd = date + 'T' + normTime(type.fixedEnd);
      else ev.bEnd = ev.endDT ? addMin(ev.endDT, type.tail) : '';
      (ev.boardOnly ? M.boardEvents : M.events).push(ev); M.eventByKey[key] = ev;
    });
    M.boardEvents.sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
    M.events.sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
    // 2.14.0: who signed up to film each independent game (Signups, read from the sign-up sheet). ev.signup = the current one.
    M.signups = []; M.signupByKey = {};
    (db.Signups || []).forEach(function (r) {
      var k = str(r['Signup Key']); if (!k || str(r['School Year']) !== year) return;
      var sk = str(r['Student Key']) || (studentByName(M, r.Name) || {}).key || '';  // a name fixed in People matches now (2.14.0 bug-check)
      var su = { key: k, event: str(r['Event Key']), student: sk, name: str(r.Name), from: str(r.From).slice(0, 16), to: str(r.To).slice(0, 16),
        gameAt: str(r['Game At']).slice(0, 16), replaces: str(r.Replaces), confirmed: bool(r.Confirmed), leaving: str(r['Leaving Class']), notes: str(r.Notes), old: isOld(r), row: r };
      M.signups.push(su); M.signupByKey[k] = su;
    });
    M.signups.sort(function (a, b) { return a.from.localeCompare(b.from) || a.key.localeCompare(b.key); });
    M.signups.forEach(function (su) { var ev = M.eventByKey[su.event]; if (ev && !su.to) ev.signup = su; });
    // 2.15.0: the equipment form's answers (checkouts, offloads, returns), oldest first.
    M.equipment = (db.Equipment || []).filter(function (r) { return str(r['Record Key']) && str(r['School Year']) === year; }).map(function (r) {
      var list = function (k) { return str(r[k]).split(/\s*,\s*/).filter(Boolean); };
      var sk = str(r['Student Key']) || ((M.students.filter(function (st) { return st.email && st.email.toLowerCase() === str(r.Email).toLowerCase(); })[0]) || {}).key || '';  // added to People later: matched now
      return { key: str(r['Record Key']), at: str(r['Submitted At']).slice(0, 16), student: sk, email: str(r.Email), action: str(r.Action), games: list('Games'), kit: str(r.Kit), card: str(r.Card),
        staff: str(r.Staff), inventory: str(r.Inventory), missing: list('Missing'), notes: str(r.Notes), works: str(r.Works), damaged: list('Damaged'), outcome: str(r.Outcome), formatted: str(r.Formatted), cardBack: str(r['Card Back']), keeping: str(r['Keeping Kit']),
        clockIn: str(r['Clock In']), clockOut: str(r['Clock Out']), where: str(r.Where), locker: str(r['Locker Locked']), lockedBy: str(r['Locked By']), report: str(r.Report), old: isOld(r), row: r };
    }).sort(function (a, b) { return a.at.localeCompare(b.at) || a.key.localeCompare(b.key); });
    // R-155 part 1 (3313–3320): drop-offs the app found in the Drop Off folder (names, sizes and dates only; who uploaded is a student key, never an address).
    M.drops = (db['Drop-offs'] || []).filter(function (r) { return str(r['Drop Key']) && str(r['School Year']) === year; }).map(function (r) {
      return { key: str(r['Drop Key']), id: str(r['Drive ID']), kind: str(r.Kind) || 'Folder', name: str(r.Name), path: str(r.Path), student: str(r['Student Key']), at: str(r['Uploaded At']).slice(0, 16),
        seenAt: str(r['Seen At']).slice(0, 16), files: num(r.Files) || 0, bytes: num(r.Bytes) || 0, event: str(r['Event Key']), by: str(r['Placed By']), state: str(r.State) || 'to place', guess: str(r.Guess), why: str(r.Why), row: r };
    }).sort(function (a, b) { return a.seenAt.localeCompare(b.seenAt) || a.key.localeCompare(b.key); });

    // Shifts (belong to this year's events)
    M.shifts = []; M.shiftByKey = {};
    (db['Shifts'] || []).forEach(function (r) {
      var key = str(r['Shift Key']); var ev = M.eventByKey[str(r['Event Key'])];
      if (!key || !ev) return;
      var timing = str(r.Timing) || ev.typeRule.timing || 'Standard';
      var start = '', end = '', cs = timing === 'Custom' && isDT(r['Custom Start']), ce = timing === 'Custom' && isDT(r['Custom End']);
      // 2.52.0 (decision 1522): a Custom shift can set just the crew call (Custom Start) or just when the crew is done (Custom End); the other
      // side stays the usual one for the event type (its Standard or Event times), so it still follows the event.
      var base = timing === 'Custom' ? (ev.typeRule.timing === 'Custom' ? 'Standard' : ev.typeRule.timing || 'Standard') : timing;
      if (ev.startDT && ev.endDT) {
        var pre = base === 'Standard' ? ev.typeRule.before : 0, post = base === 'Standard' ? ev.typeRule.after : 0;
        start = addMin(ev.startDT, -pre); end = addMin(ev.endDT, post);
      }
      if (cs) start = str(r['Custom Start']).slice(0, 16);
      if (ce) end = str(r['Custom End']).slice(0, 16);
      if (timing === 'Custom' && !(cs && ce) && !(ev.startDT && ev.endDT)) { start = ''; end = ''; }  // half a custom time and no event times: nothing to go on
      var override = str(r['Roles Override']);
      var needed = override === '-' ? [] : override ? override.split(/[,\s]+/).filter(Boolean) : (M.templates[ev.type] || M.roles.filter(function (x) { return x.active && !isTrainRole(x.key); }).map(function (x) { return x.key; }));
      needed = needed.filter(function (k, i) { return M.roleByKey[k] && M.roleByKey[k].active && needed.indexOf(k) === i; });
      var formPref = str(r['Availability Form']) || (ev.typeRule.form === 'Auto' ? (ev.away ? 'Games' : 'Extra Dates') : ev.typeRule.form);
      var name = str(r['Shift Name']);
      var distinct = name && norm(name) !== norm(ev.name);
      var sh = { key: key, event: ev, eventKey: ev.key, name: name, distinct: !!distinct, timing: timing, start: start, end: end,
        hours: start && end && end > start ? hoursBetween(start, end) : 0, /* 2.32.0 bug-check: never negative */ date: start ? dayOf(start) : ev.date, month: start ? monthOf(start) : ev.month,
        form: formPref, fieldTrip: bool(r['Field Trip Needed']), cancelled: bool(r.Cancelled) || ev.cancelled,
        mode: ev.typeRule.mode, needed: needed, override: !!override, notes: str(r.Notes), row: r };
      // Low stakes: only event types you mark Yes. There auto-fill lets students try positions they are still learning.
      sh.lowStakes = ev.typeRule.lowStakes === 'Yes';
      sh.bigGame = !!ev.bigGame && !ev.independent;  // 2.42.0 (R-30, 1249): Auto-fill uses Intermediate or better on every seat, no learning seat
      sh.label = ev.name + (distinct ? ' (' + name + ')' : '');
      sh.status = sh.cancelled ? 'Cancelled' : (end && now >= end ? 'Completed' : (start && now >= start ? 'In progress' : 'Planned'));
      if (sh.mode === 'Everyone') sh.needed = [];
      M.shifts.push(sh); M.shiftByKey[key] = sh; ev.shifts.push(sh);
    });
    M.shifts.sort(function (a, b) { return (a.start || a.date).localeCompare(b.start || b.date) || a.key.localeCompare(b.key); });
    M.activeShifts = M.shifts.filter(function (s) { return !s.cancelled; });
    M.months = [];
    M.shifts.forEach(function (s) { if (s.month && M.months.indexOf(s.month) < 0) M.months.push(s.month); });
    M.events.forEach(function (e) { if (e.independent && e.month && M.months.indexOf(e.month) < 0) M.months.push(e.month); });  // 2.13.0: a month of independent games only (no shifts)
    // 2.12.1: a published month stays pickable after its last event moves away, so its Change notice can still go out.
    (db.Publications || []).forEach(function (p) { var mo = str(p.Month); if (str(p.Kind) === 'Published' && /^\d{4}-\d{2}$/.test(mo) && (str(p['School Year']) ? str(p['School Year']) === year : mo >= str(yearRow['First Day']).slice(0, 7) && mo <= str(yearRow['Last Day']).slice(0, 7)) && M.months.indexOf(mo) < 0)  /* backlog B-01: a blank School Year counts only in the year its month falls in */ M.months.push(mo); });
    M.months.sort();

    // Assignments
    M.assignments = []; M.byShift = {}; M.byStudent = {};
    (db['Assignments'] || []).forEach(function (a) {
      if (str(a['School Year']) && str(a['School Year']) !== year) return;
      var sh = M.shiftByKey[str(a['Shift Key'])]; if (!sh) return;
      if (str(a.Status) !== 'Scheduled') return;
      var x = { key: str(a['Assignment Key']), shift: sh.key, role: str(a['Role Key']), student: str(a['Student Key']), shadow: str(a['Shadow Role']),
        locked: bool(a.Locked), source: str(a.Source), notes: str(a.Notes), row: a };
      M.assignments.push(x);
      var slot = (M.byShift[sh.key] = M.byShift[sh.key] || {});
      if (sh.mode === 'Everyone') { slot[x.role + ':' + x.student] = x; }
      else if (slot[x.role]) M.issues.push({ level: 'error', text: 'Two students are scheduled as ' + roleName(M, x.role) + ' on ' + sh.label + '. Remove one.', shift: sh.key });
      else slot[x.role] = x;
      (M.byStudent[x.student] = M.byStudent[x.student] || []).push(x);
    });

    // Availability: override > form answer > no response. Answers given before a question existed count as no response.
    M.formAnswers = {};
    (db['Availability'] || []).forEach(function (a) { M.formAnswers[str(a['Student Key']) + '|' + str(a['Shift Key'])] = a; });
    M.overrides = {};
    (db['Availability Overrides'] || []).forEach(function (o) {
      if (str(o.Status) !== 'Active') return;
      var k = str(o['Student Key']) + '|' + str(o['Shift Key']);
      var cur = M.overrides[k];
      if (!cur || str(o['Recorded At']) > str(cur['Recorded At'])) M.overrides[k] = o;
    });
    // 2.31.0 (decision 940): a shift asked on more than one form (a closed Games form, then the Crew form) goes by its
    // question on an open form, else the newest one; a closed form's old times never mark the shift as moved.
    var closedForm = {}; (db.Forms || []).forEach(function (f) { if (formState(f) === 'closed') closedForm[str(f['Form ID'])] = 1; });
    var qOf = {};
    (db['Form Map'] || []).forEach(function (q) {
      var sk = str(q['Shift Key']), cur = qOf[sk], open = !closedForm[str(q['Form ID'])];
      if (!cur || (open && !cur.open) || (open === cur.open && str(q['Added At']) >= str(cur.q['Added At']))) qOf[sk] = { q: q, open: open };
    });
    M.questionAdded = {};
    Object.keys(qOf).forEach(function (sk) { M.questionAdded[sk] = str(qOf[sk].q['Added At']); });
    // 2.12.0 (decision 311): a shift whose date or time changed since its form question was written. Its answers were
    // given for the old time, so they count as asked before the change at once (not only after Add new shifts retitles it).
    M.formMoved = {}; M.formRetimed = {};  // 2.36.0: retimed = the question shows other times (any date); moved = another date (answers go stale)
    Object.keys(qOf).map(function (sk) { return qOf[sk].q; }).forEach(function (q) {
      var sk = str(q['Shift Key']), s = M.shiftByKey[sk], ws = str(q['Work Start']).slice(0, 16), we = str(q['Work End']).slice(0, 16);
      if (!s || !s.start || !isDT(ws) || !isDT(we) || str(q['School Year']) && str(q['School Year']) !== year) return;
      if (ws !== s.start || we !== s.end) M.formRetimed[sk] = true;
      if (dayOf(ws) !== s.date) M.formMoved[sk] = true;  // 2.36.0 (R-49): a new time on the same day keeps every answer; only a new date asks again
    });
    M.reviews = {};
    (db['Availability Reviews'] || []).forEach(function (r) { M.reviews[str(r['Student Key']) + '|' + str(r['Shift Key'])] = r; });

    // Attendance, Work Log (switches, covers, shadowing) and self-reports, for this year.
    M.attendance = {}; M.attByShift = {};
    (db['Attendance'] || []).forEach(function (a) {
      if (str(a['School Year']) && str(a['School Year']) !== year) return;
      var sk = str(a['Shift Key']), k = str(a['Student Key']);
      M.attendance[sk + '|' + k] = a; (M.attByShift[sk] = M.attByShift[sk] || []).push(k);
    });
    M.workLog = {}; M.logByShift = {};
    (db['Work Log'] || []).forEach(function (w) {
      if (str(w['School Year']) && str(w['School Year']) !== year) return;
      var sk = str(w['Shift Key']), k = str(w['Student Key']), r = str(w['Role Key']);
      if (!sk || !k || !r || !M.shiftByKey[sk]) return;
      var e = { shift: sk, student: k, role: r, kind: str(w.Kind) === 'Shadow' ? 'Shadow' : 'Worked', hours: num(w.Hours), notes: str(w.Notes), row: w };
      (M.workLog[sk + '|' + k] = M.workLog[sk + '|' + k] || []).push(e);
      var byS = (M.logByShift[sk] = M.logByShift[sk] || {}); byS[k] = 1;
    });
    // Skill notices you marked read or removed (People › Skill notices).
    M.noticeState = {};
    (db['Notice States'] || []).forEach(function (r) { if (str(r['School Year']) === year && str(r['Notice ID'])) M.noticeState[str(r['Notice ID'])] = str(r.State); });
    M.selfReports = {};
    (db['Self Reports'] || []).forEach(function (r) {
      if (str(r['School Year']) !== year) return;
      var k = str(r['Student Key']), t = str(r.Topic); if (!k || !t) return;
      (M.selfReports[k] = M.selfReports[k] || {})[t] = { answer: str(r.Answer), interest: str(r.Interest), at: str(r['Response At']) };
    });

    // Hours: one count per student per shift, even with two roles.
    M.hoursByStudent = {};
    M.students.forEach(function (s) { M.hoursByStudent[s.key] = { total: 0, months: {}, shifts: 0, days: {} }; });
    var seen = {};
    M.assignments.forEach(function (a) {
      var sh = M.shiftByKey[a.shift], h = M.hoursByStudent[a.student];
      if (!h || sh.cancelled || seen[a.student + '|' + sh.key]) return;
      seen[a.student + '|' + sh.key] = 1;
      h.total += sh.hours; h.shifts++;
      h.months[sh.month] = (h.months[sh.month] || 0) + sh.hours;
      h.days[sh.date] = (h.days[sh.date] || 0) + sh.hours;
    });
    // 2.36.0 bug-check: back to back at one venue, the shared Work after / Work before counts once (the student is there once).
    // 2.61.1 (bug-check, fuzzing): by group, so three games back to back count the time where all three overlap once, not zero times
    M.students.forEach(function (st) {
      var h = M.hoursByStudent[st.key];
      b2bGroups(shiftsOfStudent(M, st.key)).forEach(function (g) {
        var o = g.shared, y = g.last; if (!o) return;
        h.total = round2(h.total - o); h.months[y.month] = round2((h.months[y.month] || 0) - o); h.days[y.date] = round2((h.days[y.date] || 0) - o);
      });
    });
    return M;
  }
  /** 2.36.0 bug-check (1048): hours shared by back-to-back pairs in a list of one student's shifts (to count once). */
  function b2bShared(list) {
    return round2(b2bGroups(list).reduce(function (t, g) { return t + g.shared; }, 0));
  }
  /** 2.61.1: shifts joined by back-to-back overlaps, each group with the hours counted twice or more (the sum of its shifts' hours
   * minus the hours they cover together) and its last shift (where the extra comes off). */
  function b2bGroups(list) {
    list = (list || []).filter(function (x) { return x && !x.cancelled && x.start && x.end; });
    var up = list.map(function (x, i) { return i; }), find = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) if (backToBack(list[i], list[j]) && sharedHours(list[i], list[j])) up[find(j)] = find(i);
    var by = {}; list.forEach(function (x, i) { var r = find(i); (by[r] = by[r] || []).push(x); });
    return Object.keys(by).map(function (r) {
      var g = by[r]; if (g.length < 2) return { shared: 0, last: g[0], shifts: g };
      return { shared: round2(g.reduce(function (t, x) { return t + hoursBetween(x.start, x.end); }, 0) - unionHours(g)), last: g.slice().sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; })[g.length - 1], shifts: g };
    });
  }
  function unionHours(g) {
    var iv = g.map(function (x) { return [x.start, x.end]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }), t = 0, cs = null, ce = null;
    iv.forEach(function (v) { if (ce === null || v[0] > ce) { if (ce !== null) t += hoursBetween(cs, ce); cs = v[0]; ce = v[1]; } else if (v[1] > ce) ce = v[1]; });
    if (ce !== null) t += hoursBetween(cs, ce);
    return t;
  }
  /** Hours two shifts share (0 when they don't overlap). */
  function sharedHours(a, b) { if (!overlaps(a, b)) return 0; var s0 = a.start > b.start ? a.start : b.start, e0 = a.end < b.end ? a.end : b.end; return e0 > s0 ? hoursBetween(s0, e0) : 0; }
  function normTime(t) { var m = timeMin(t); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  /** 2.36.0 (R-48): the two roles of an Everyone-mode event (a training day): Trainee, and Training assistant for a returning
   * student who helps run it. Neither is ever part of a broadcast crew. The Training assistant row is added the first time you use it. */
  var TRAIN_ROLES = { TRAIN: 1, TASST: 1 };
  function isTrainRole(k) { return !!TRAIN_ROLES[str(k)]; }
  var TASST_ROW = { 'Role Key': 'TASST', 'Role Name': 'Training assistant', 'Short Name': 'Asst', 'Role Group': 'Training', 'Display Order': 98, 'Fill Order': 98, 'Lead Role': false, Active: true,
    Description: 'A returning student who helps run a training day (Everyone-mode events). Not part of broadcast crews.' };
  /** Students to add to a training day in one go: who = everyone | year2 | year2up (2.43.0) | new. Active students not already on it.
   * year2 and new go by First Season Year; a student with none is left out (unknown). Returns { add: [keys], unknown: n }. */
  function trainingAdds(M, sh, who) {
    var on = studentsOnShift(M, sh), add = [], unknown = 0;
    M.students.forEach(function (st) {
      if (!st.active || on[st.key]) return;
      if (who === 'everyone') { add.push(st.key); return; }
      if (!st.year) { unknown++; return; }
      if ((who === 'year2' && st.year === 2) || (who === 'year2up' && st.year >= 2) || (who === 'new' && st.year === 1)) add.push(st.key);  // 2.43.0 (R-61): year 2 and up
    });
    return { add: add, unknown: unknown };
  }
  /** 2.36.0 (R-50): Jump to now. The event or shift happening now (from the first work start to the last work end), else the next
   * one to start. items: events (kind 'event') or shifts. Cancelled ones never count. Returns the item or null. */
  function nowOrNext(M, items, kind) {
    var now = M.now, best = null, bestAt = '';
    var span = function (x) {
      if (kind === 'shift') return [x.start || x.date + 'T00:00', x.end || x.date + 'T23:59'];
      var a = x.startDT || '', b = x.endDT || '';
      (x.shifts || []).forEach(function (s) { if (s.cancelled) return; if (s.start && (!a || s.start < a)) a = s.start; if (s.end && s.end > b) b = s.end; });
      return [a || x.date + 'T00:00', b || x.date + 'T23:59'];
    };
    (items || []).forEach(function (x) {
      if (!x || x.cancelled) return; var w = span(x);
      if (w[0] <= now && now < w[1]) { if (!best || bestAt !== 'now' || w[0] < span(best)[0]) { best = x; bestAt = 'now'; } return; }
      if (bestAt !== 'now' && w[0] > now && (!best || w[0] < span(best)[0])) best = x;
    });
    return best;
  }
  function roleName(M, k) { return (M.roleByKey[k] || { name: k }).name; }

  /* ------------------------------------------------------------------ queries */
  function availability(M, studentKey, shiftKey) {
    var k = studentKey + '|' + shiftKey;
    var o = M.overrides[k];
    if (o) return { code: str(o.Answer) === 'Available' ? 'A' : 'N', answer: str(o.Answer), source: 'override', at: str(o['Recorded At']), note: str(o.Note), overrideKey: str(o['Override Key']) };
    var f = M.formAnswers[k];
    if (f && str(f.Answer)) {
      var added = M.questionAdded[shiftKey];
      if (added && str(f['Response At']) && str(f['Response At']) < added) return { code: 'R', answer: 'No response', source: 'stale', at: str(f['Response At']), note: 'Answered before the date or time changed', was: str(f.Answer) };  // 2.12.1: an answer older than its question means the question was retitled with new times (decision 23)
      if (M.formMoved && M.formMoved[shiftKey]) return { code: 'R', answer: 'No response', source: 'stale', at: str(f['Response At']), note: 'Answered before the date or time changed', was: str(f.Answer) };
      var code = str(f.Answer) === 'Available' ? 'A' : str(f.Answer) === 'Not Available' ? 'N' : 'R';
      return { code: code, answer: ANSWERS[code], source: 'form', at: str(f['Response At']), double: code === 'A' && bool(f.Double) };
    }
    return { code: 'R', answer: 'No response', source: 'none', at: '' };
  }
  /** R-129 part 3 (row 10b, decisions 3321–3329): the menu behind a Not available / Reported out / Recorded: Available / No response tag
   * on Crews › Schedule. av = availability(); form = the student's form row for that shift (or null). One rule, so Schedule's menu
   * never disagrees with what availability() says. Returns null when there is nothing to change (Available from the form).
   * { form: { answer, at } | null, yours: answer | '', choices: [{ act: 'set', answer, label } | { act: 'clear', label } | { act: 'keep', label }] } */
  function availChoices(av, form) {
    av = av || {};
    var f = form && str(form.Answer) ? { answer: str(form.Answer), at: str(form['Response At']) } : null;
    var CAN = 'They told me they can work it', CANT = 'They told me they can’t', CLEAR = 'Remove my entry (use the form)';
    if (av.source === 'override') {
      return { form: f, yours: str(av.answer), choices: av.code === 'A' ? [{ act: 'set', answer: 'Not Available', label: CANT }, { act: 'clear', label: CLEAR }] : [{ act: 'set', answer: 'Available', label: CAN }, { act: 'clear', label: CLEAR }] };
    }
    if (av.code === 'N') return { form: f, yours: '', choices: [{ act: 'set', answer: 'Available', label: CAN }, { act: 'keep', label: 'Keep Not available' }] };
    if (av.code === 'R') return { form: f, yours: '', choices: [{ act: 'set', answer: 'Available', label: CAN }, { act: 'set', answer: 'Not Available', label: CANT }] };
    return null;
  }
  function slotsFor(M, sh) { return M.byShift[sh.key] || {}; }
  function crewOf(M, sh) {
    var s = slotsFor(M, sh); return Object.keys(s).map(function (k) { return s[k]; });
  }
  function studentsOnShift(M, sh) {
    var out = {}; crewOf(M, sh).forEach(function (a) { out[a.student] = (out[a.student] || []).concat(a.role); }); return out;
  }
  function shiftsOfStudent(M, studentKey) {
    var seen = {}, out = [];
    (M.byStudent[studentKey] || []).forEach(function (a) { if (!seen[a.shift]) { seen[a.shift] = 1; out.push(M.shiftByKey[a.shift]); } });
    return out.sort(function (a, b) { return a.start.localeCompare(b.start); });
  }
  function overlaps(a, b) { return a.start && b.start && a.start < b.end && b.start < a.end; }
  /** Other shifts this student works that overlap in time or fall on the same day. */
  /** 2.36.0 (R-49): two Standard shifts for different events at the same venue whose games don't overlap, so only the Work
   * before / Work after around them does: the student stays put (a game, then the next game in the same gym). Not a clash. */
  function backToBack(a, b) {
    var x = a.event, y = b.event;
    if (!x || !y || x.key === y.key || !norm(x.venue) || norm(x.venue) !== norm(y.venue) || !x.startDT || !x.endDT || !y.startDT || !y.endDT) return false;
    if (a.timing !== 'Standard' || b.timing !== 'Standard') return false;  // a Custom shift's times are what you set: a real overlap
    return !(x.startDT < y.endDT && y.startDT < x.endDT);  // the games themselves don't overlap: only the work around them does
  }
  function clashes(M, studentKey, sh) {
    var res = { overlap: [], sameDay: [], backToBack: [], dayHours: 0 }, day = [];
    shiftsOfStudent(M, studentKey).forEach(function (o) {
      if (o.key === sh.key || o.cancelled) return;
      if (overlaps(o, sh) && backToBack(o, sh)) { res.backToBack.push(o); if (o.date === sh.date) res.sameDay.push(o); }
      else if (overlaps(o, sh)) res.overlap.push(o);
      else if (o.date === sh.date) res.sameDay.push(o);
      if (o.date === sh.date) day.push(o);
    });
    // 2.36.0 bug-check: shared time counts once; 2.61.1: over the day's back-to-back groups (three games in a row, and A–B when only B touches this one)
    res.dayHours = round2(day.reduce(function (t, x) { return t + x.hours; }, 0) - b2bShared(day.concat([sh])));
    return res;
  }
  function hoursIn(M, studentKey, month) {
    var h = M.hoursByStudent[studentKey]; if (!h) return 0;
    return round2(month ? (h.months[month] || 0) : h.total);
  }
  function teamAverage(M, month) {
    var act = M.students.filter(function (s) { return s.active; });
    if (!act.length) return 0;
    return round2(act.reduce(function (t, s) { return t + hoursIn(M, s.key, month); }, 0) / act.length);
  }
  /** Role experience across this year's completed and upcoming shifts. */
  function roleHistory(M, studentKey) {
    var out = { roles: {}, groups: {}, last: {}, total: 0 };
    (M.byStudent[studentKey] || []).forEach(function (a) {
      var sh = M.shiftByKey[a.shift]; if (sh.cancelled) return;
      var r = M.roleByKey[a.role]; if (!r) return;
      out.roles[r.key] = (out.roles[r.key] || 0) + 1;
      out.groups[r.group] = (out.groups[r.group] || 0) + 1;
      if (!out.last[r.key] || sh.start > out.last[r.key]) out.last[r.key] = sh.start;
      out.total++;
    });
    return out;
  }
  function reliability(M, studentKey) {
    if (!M._rel) {  // one pass over attendance per model, not one per student
      M._rel = {};
      Object.keys(M.attendance).forEach(function (k) {
        var shk = k.split('|')[0], sh = M.shiftByKey[shk]; if (!sh || sh.cancelled) return;  // 2.32.0 bug-check: a cancelled or missing shift is no attendance (as Attendance shows it)
        var sk = k.split('|')[1], r = M._rel[sk] = M._rel[sk] || { present: 0, late: 0, absent: 0, excused: 0, recorded: 0 };
        var s = str(M.attendance[k].Status); r.recorded++;
        if (s === 'Present') r.present++; else if (s === 'Late' || s === 'Left early') r.late++; else if (s === 'Absent') r.absent++; else if (s === 'Excused') r.excused++;
      });
    }
    var r = Object.assign({ present: 0, late: 0, absent: 0, excused: 0, recorded: 0 }, M._rel[studentKey] || {});
    r.score = r.recorded - r.excused > 0 ? round2((r.present + r.late * 0.5) / (r.recorded - r.excused)) : null;  // 2.27.1 bug-check: only Excused = no score, not 0%
    return r;
  }
  function skillLevel(M, studentKey, group) { return (M.skills[studentKey] || {})[group] || ''; }
  /* 2.119.0 (R-135): People › Roster sorts and filters by its headers. One rule for the order and the filters, so the screen only draws.
   * items: [{ row: a Students row, grade, year }] (grade and program year as the app works them out); opts: { sort: { k, dir }, hide: { col: [values] } }.
   * A column's filter keeps the values NOT in its hide list (so a new school or year shows by default). Within a column any shown value
   * passes; across columns every one must. District ID is only "On file" / "Missing" and Email only "Has one" / "Missing": no digits
   * or addresses go into a filter value. Blanks sort last both ways; ties go by Name. No sort = the old order (Active first, then Name). */
  var ROSTER_STATUS = ['Active', 'Incoming', 'Inactive', 'Graduated'];
  var ROSTER_COLS = {
    name: { label: 'Name' }, first: { label: 'First (legal)' }, last: { label: 'Last' },
    school: { label: 'School', filter: true }, grad: { label: 'Grad', filter: true, num: true }, season: { label: 'First season', filter: true, num: true },
    gy: { label: 'Grade · Yr', filter: true, num: true }, status: { label: 'Status' }, email: { label: 'Email', filter: true },
    doubles: { label: 'Doubles', filter: true }, id: { label: 'District ID', filter: true }
  };
  function rosterFilterVal(col, it) {
    var r = it.row || {};
    switch (col) {
      case 'school': return str(r.School).trim();
      case 'grad': return str(r['Graduation Year']).trim();
      case 'season': return str(r['First Season Year']).trim();
      case 'gy': return it.grade || it.year ? (it.grade || '—') + ' · ' + (it.year || '—') : '';
      case 'email': return str(r['Student Email']).trim() ? 'Has one' : 'Missing';
      case 'doubles': return str(r['Doubles OK']).trim() || 'Ask';
      case 'id': return str(r['District Student ID']).trim() ? 'On file' : 'Missing';
      default: return '';
    }
  }
  function rosterSortVal(col, it) {
    var r = it.row || {}, n = function (v) { v = str(v).trim(); return v === '' || isNaN(+v) ? null : +v; };
    switch (col) {
      case 'name': return str(r['Scheduling Name']).trim().toLowerCase() || null;
      case 'first': return str(r['First Name']).trim().toLowerCase() || null;
      case 'last': return str(r['Last Name']).trim().toLowerCase() || null;
      case 'school': return str(r.School).trim().toLowerCase() || null;
      case 'grad': return n(r['Graduation Year']);
      case 'season': return n(r['First Season Year']);
      case 'gy': return it.grade || it.year ? (+it.grade || 0) * 100 + (+it.year || 0) : null;
      case 'status': { var i = ROSTER_STATUS.indexOf(str(r.Status).trim() || 'Active'); return i < 0 ? 9 : i; }
      case 'email': return str(r['Student Email']).trim().toLowerCase() || null;
      case 'doubles': return (str(r['Doubles OK']).trim() || 'Ask').toLowerCase();
      case 'id': return str(r['District Student ID']).trim() ? 0 : 1;
      default: return null;
    }
  }
  function rosterView(items, opts) {
    opts = opts || {};
    var sort = opts.sort && ROSTER_COLS[opts.sort.k] ? opts.sort : null, dir = sort && +sort.dir < 0 ? -1 : 1, hide = opts.hide || {};
    var nameOf = function (it) { return str((it.row || {})['Scheduling Name']); };
    var options = {};
    Object.keys(ROSTER_COLS).forEach(function (col) {
      if (!ROSTER_COLS[col].filter) return;
      var counts = {};
      items.forEach(function (it) { var v = rosterFilterVal(col, it); counts[v] = (counts[v] || 0) + 1; });
      var hid = (hide[col] || []).map(str);
      options[col] = Object.keys(counts).sort(function (a, b) {
        if (a === '' || b === '') return a === '' ? (b === '' ? 0 : 1) : -1;
        if (ROSTER_COLS[col].num && !isNaN(+a.split(' ')[0]) && !isNaN(+b.split(' ')[0])) return (+a.split(' ')[0] - +b.split(' ')[0]) || a.localeCompare(b);
        return a.localeCompare(b);
      }).map(function (v) { return { v: v, label: v === '' ? 'Blank' : v, n: counts[v], on: hid.indexOf(v) < 0 }; });
    });
    var active = Object.keys(options).filter(function (col) { return options[col].some(function (o) { return !o.on; }); });
    var rows = items.filter(function (it) {
      return active.every(function (col) { return (hide[col] || []).map(str).indexOf(rosterFilterVal(col, it)) < 0; });
    });
    rows.sort(function (a, b) {
      if (!sort) {
        var sa = str(a.row && a.row.Status).trim() || 'Active', sb = str(b.row && b.row.Status).trim() || 'Active';
        return ((sa === 'Active' ? 0 : 1) - (sb === 'Active' ? 0 : 1)) || nameOf(a).localeCompare(nameOf(b));
      }
      var x = rosterSortVal(sort.k, a), y = rosterSortVal(sort.k, b);
      if (x === null || y === null) { if (x !== y) return x === null ? 1 : -1; }
      else if (x !== y) return (x < y ? -1 : 1) * dir;
      return nameOf(a).localeCompare(nameOf(b));
    });
    return { rows: rows, options: options, filtered: active, total: items.length, shown: rows.length };
  }
  /** R-135: which header filters would hide this one item (a link to a student clears just those). */
  function rosterHiding(item, hide) {
    hide = hide || {};
    return Object.keys(hide).filter(function (col) { return ROSTER_COLS[col] && ROSTER_COLS[col].filter && (hide[col] || []).map(str).indexOf(rosterFilterVal(col, item)) >= 0; });
  }
  /* ------------------------------------------------------------------ R-136 part 1 (decisions 3437–3450): tables you edit in place.
   * Where an arrow key moves the highlight in a grid of cells. grid: one array per row of true (a cell you can change) or false (a tag,
   * a tick box, a button, a row Find hides); at: {r, c}. Up and Down keep the column and skip rows with no cell there; Left and Right keep
   * the row and skip what isn't a cell; Home and End go to the row's first and last cell. At an edge it stays put (no wrap, like Sheets).
   * Returns the new {r, c}, or null when the key doesn't move (an edge, or a key that isn't a move). */
  // R-136 part 3 (Events › Grid, whose shift rows have cells that span two columns): a row may mark its columns with a number (the same
  // number on every column one cell covers) instead of true; the cell is then where its number starts, and the arrows go cell by cell.
  function cellMove(key, at, grid) {
    grid = grid || []; at = at || {};
    var r = +at.r, c = +at.c, ok = function (y, x) { return !!(grid[y] && grid[y][x]); };
    var start = function (y, x) { var v = grid[y][x]; if (typeof v !== 'number') return x; while (x > 0 && grid[y][x - 1] === v) x--; return x; };
    var first = function (y, x) { return ok(y, x) && start(y, x) === x; };
    if (!(r >= 0) || !(c >= 0)) return null;
    if (ok(r, c)) c = start(r, c);
    var step = key === 'ArrowUp' ? [-1, 0] : key === 'ArrowDown' ? [1, 0] : key === 'ArrowLeft' ? [0, -1] : key === 'ArrowRight' ? [0, 1] : null;
    if (key === 'Home' || key === 'End') {
      var row = grid[r] || [], list = [];
      for (var i = 0; i < row.length; i++) if (first(r, i)) list.push(i);
      if (!list.length) return null;
      var to = key === 'Home' ? list[0] : list[list.length - 1];
      return to === c ? null : { r: r, c: to };
    }
    if (!step) return null;
    if (step[0]) { for (var y = r + step[0]; y >= 0 && y < grid.length; y += step[0]) if (ok(y, c)) return { r: y, c: start(y, c) }; return null; }
    for (var x = c + step[1]; x >= 0 && x < (grid[r] || []).length; x += step[1]) if (first(r, x)) return { r: r, c: x };
    return null;
  }
  /* ------------------------------------------------------------------ R-165 part 1 (decisions 2908–2922): the scratch pad's notes.
   * One row per note in Scratch Pad (Note Key, Text, Tags, Event Key, Student Key, School Year, Written At, Changed At); every year,
   * not per year (2911). A note is on at most one event (a game or a training day) and one student, or Loose (2910). Tags are free:
   * # optional, spaces or commas between, kept in lower case (2912). A student's note is his own record: it never goes in an email, a
   * report, a print, the preview, a Claude call or the Change Log's words (2919; 17-saving.js writes "Note added" with no text). */
  var NOTE_TAG_MAX = 40;
  /** '#Gear improvement, gear' → ['gear', 'improvement'] (first use order, unique, lower case, no #). */
  function noteTags(text) {
    var out = [];
    str(Array.isArray(text) ? text.join(' ') : text).split(/[\s,;]+/).forEach(function (w) {
      var t = w.replace(/^#+/, '').replace(/[^\w\-À-ɏ]/g, '').toLowerCase().slice(0, NOTE_TAG_MAX);
      if (t && out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }
  /** A Scratch Pad row as the page uses it. */
  function noteOf(r) {
    return { key: str(r['Note Key']), text: str(r.Text), tags: noteTags(r.Tags), eventKey: str(r['Event Key']), studentKey: str(r['Student Key']),
      year: str(r['School Year']), written: str(r['Written At']).slice(0, 16), changed: str(r['Changed At']).slice(0, 16) };
  }
  /** Every note, newest first (by when it was written, then its key). */
  function noteList(db) {
    return ((db && db['Scratch Pad']) || []).filter(function (r) { return str(r['Note Key']); }).map(noteOf).sort(function (a, b) {
      return b.written.localeCompare(a.written) || b.key.localeCompare(a.key);
    });
  }
  /** A new Scratch Pad row. o: { key, text, tags (text or list), eventKey, studentKey, year, now }. */
  function noteRow(o) {
    o = o || {};
    var now = str(o.now).slice(0, 16);
    return { 'Note Key': str(o.key), Text: str(o.text).replace(/\r\n?/g, '\n').trim().slice(0, 5000), Tags: noteTags(o.tags).join(' '),
      'Event Key': str(o.eventKey), 'Student Key': str(o.studentKey), 'School Year': str(o.year), 'Written At': str(o.written).slice(0, 16) || now, 'Changed At': now };
  }
  /** The tags in use, most used first (then A to Z): [{ tag, n }]. year: only that school year's notes; '' or null: all. */
  function noteTagCounts(notes, year) {
    var n = {};
    (notes || []).forEach(function (x) { if (year && x.year !== year) return; x.tags.forEach(function (t) { n[t] = (n[t] || 0) + 1; }); });
    return Object.keys(n).map(function (t) { return { tag: t, n: n[t] }; }).sort(function (a, b) { return b.n - a.n || a.tag.localeCompare(b.tag); });
  }
  /** What a note is on, by kind: 'game' (an event that isn't a training day), 'training', 'student', 'loose'. A note on both an event and
   * a student counts as both. */
  function noteKinds(M, x) {
    var k = [], ev = x.eventKey ? (M.eventByKey || {})[x.eventKey] : null;
    if (x.eventKey) k.push(ev && ev.type === 'Training' ? 'training' : 'game');
    if (x.studentKey) k.push('student');
    if (!k.length) k.push('loose');
    return k;
  }
  /** The notes a list shows, newest first. f: { tag, eventKey, studentKey, kind ('game' | 'training' | 'student' | 'loose'), year, q }. */
  function notesFor(M, f) {
    f = f || {};
    var q = str(f.q).toLowerCase().trim(), tag = noteTags(f.tag)[0] || '';
    return (M.notes || []).filter(function (x) {
      if (f.year && x.year !== f.year) return false;
      if (tag && x.tags.indexOf(tag) < 0) return false;
      if (f.eventKey && x.eventKey !== f.eventKey) return false;
      if (f.studentKey && x.studentKey !== f.studentKey) return false;
      if (f.kind && noteKinds(M, x).indexOf(f.kind) < 0) return false;
      if (q && (x.text + ' ' + x.tags.map(function (t) { return '#' + t; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  /** The words for what a note is on: "Fri Oct 9 · Varsity Football vs Plano", "Training day 2 · Sat Aug 8", the student's name, or "Loose";
   * an event or student no longer in this year's data: "An event from another year" / "A student no longer on the roster". */
  function noteOnLabel(M, x) {
    var parts = [];
    if (x.eventKey) {
      var ev = (M.eventByKey || {})[x.eventKey];
      if (!ev) parts.push('An event from another year');
      else if (ev.type === 'Training') {
        var days = (M.events || []).filter(function (e) { return e.type === 'Training'; }).sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
        parts.push('Training day ' + (days.indexOf(ev) + 1) + ' · ' + fmtDate(ev.date));
      } else parts.push((fmtDate(ev.date) + ' · ' + str(ev.name)).replace(/^ · /, ''));
    }
    if (x.studentKey) { var s = (M.studentByKey || {})[x.studentKey]; parts.push(s ? s.name : 'A student no longer on the roster'); }
    return parts.length ? parts.join(' and ') : 'Loose';
  }
  /** What a new note is on (2913): the event or training day open on screen, the student whose window is open, else Loose.
   * v: { eventKey, studentKey } as the page knows them; keys the model doesn't hold are dropped. */
  function noteDefaultOn(M, v) {
    v = v || {};
    return { eventKey: v.eventKey && (M.eventByKey || {})[v.eventKey] ? str(v.eventKey) : '', studentKey: v.studentKey && (M.studentByKey || {})[v.studentKey] ? str(v.studentKey) : '' };
  }

  /* R-165 part 2 (2920): Extras › Charts and numbers. Every number comes from the app's one rule for it: seats from coverage() per
   * shift, covers from the cover mark (coverMark's rule: Not Available with a note starting COVER_MARK), who has a game from
   * gameWho, board work from boardWork. o: { scope: 'sofar' (events dated today or before; the default) | 'year' (the whole school
   * year) }. Cancelled events and training days never count; board only events count only under board work. Since R-173 part 1 it
   * is yearNumbers for the year on screen, so imported rows of this year count too (3266).
   * → { events, seats: { filled, needed, pct }, covers, ind: { filmed, of }, schools: [{ key, label, filled, needed, pct }] (each campus of Settings › Places
   *     › Campuses by its short name, then Other: events no campus hosts; only those with seats),
   *     board: { loaded, of, pct }, hardest: [{ role, label, open }] (most open first, at most 5, only roles with an open seat) } */
  function chartNumbers(M, o) {
    o = o || {};
    var n = yearNumbers(M.db || {}, M.year, { M: M, until: o.scope === 'year' ? '' : dayOf(M.now) }), c = n.crew;
    return { events: c.events, seats: c.seats, covers: c.covers, ind: n.program.ind, schools: c.bySchool, board: c.board, hardest: c.hardest };
  }
  /* R-173 part 1 (decisions 3264–3270, 3276–3278): the one rule per school year behind Extras › Charts and numbers (and, later,
   * Season in review). It counts that year's own rows, imported ones included (3266). o: { M (that year's model, if built already),
   * now, until: 'YYYY-MM-DD' (So far: events dated on or before it; blank = the whole school year), counts: true (the server's copy
   * for last year: numbers only, no event or student keys) }. Cancelled events and training days never count; a board only event
   * counts only under board work. Months run Aug → Jul (`mm` '08' … '07').
   * → { year, until, crew: { events, seats {filled, needed, pct}, byMonth [{ mm, label, filled, needed, pct, events, noShows, lateChanges, keys? }],
   *       bySport [{ key, label, filled, needed, pct }] (the event type, 3270), bySchool (as chartNumbers' schools), board {loaded, of, pct},
   *       hardest [{ role, label, open }], covers, noShows (Absent, not Excused, on a crew seat, 3269), lates (Late or Left early),
   *       lateChanges (a seat changed between two posts of a month, the later post made in the 2 days before the shift, 3268),
   *       who? [{ event, student, mm }] (the no-shows), have { covers, lateChanges } (false: the year kept no posts, 3267) },
   *     program: { events, broadcasts, ind {filmed, of}, crewHours, students, byMonth [{ mm, label, events }] } } */
  var YEAR_MM = ['08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06', '07'];
  function yearNumbers(db, year, o) {
    o = o || {}; db = db || {};
    var M = o.M || buildModel(db, { year: year, now: o.now }), until = isDate(o.until) ? o.until : '', keep = !o.counts;
    var inScope = function (ev) { return ev && !ev.cancelled && ev.type !== 'Training' && (!until || (isDate(ev.date) && ev.date <= until)); };
    var pct = function (a, b) { return b ? Math.round(100 * a / b) : null; };
    var month = {}, months = YEAR_MM.map(function (mm) { var x = { mm: mm, label: MON[+mm - 1], filled: 0, needed: 0, pct: null, events: 0, noShows: 0, lateChanges: 0 }; if (keep) x.keys = []; month[mm] = x; return x; });
    var mOf = function (d) { return month[str(d).slice(5, 7)] || null; };
    var crew = { events: 0, seats: { filled: 0, needed: 0, pct: null }, byMonth: months, bySport: [], bySchool: [], board: { loaded: 0, of: 0, pct: null }, hardest: [],
      covers: 0, noShows: 0, lates: 0, lateChanges: 0, have: { covers: false, lateChanges: false } };
    var program = { events: 0, broadcasts: 0, ind: { filmed: 0, of: 0 }, crewHours: 0, students: 0, byMonth: months.map(function (x) { return { mm: x.mm, label: x.label, events: 0 }; }) };
    if (keep) crew.who = [];
    var bySchool = {}, order = [], open = {}, sport = {}, sportOrder = [], shiftOk = {}, people = {}, worked = {}, hours = 0, other = { key: '', label: 'Other', filled: 0, needed: 0 };
    (db.Campuses || []).forEach(function (c) { var s = str(c.School); if (s && !bySchool[s]) { bySchool[s] = { key: s, label: schoolShort(M, s), filled: 0, needed: 0 }; order.push(s); } });
    var ended = function (sh) { var end = sh.end || (sh.date ? sh.date + 'T23:59' : ''); return !!end && end <= str(M.now).slice(0, 16) && (!until || str(sh.date) <= until); };
    (M.events || []).forEach(function (ev) {
      if (!inScope(ev)) return;
      if (ev.broadcast) program.broadcasts++;
      if (ev.independent) {
        var w = gameWho(M, ev);
        if (w && (w.state === 'taken' || w.state === 'sub' || w.state === 'open')) { program.ind.of++; if (w.state !== 'open') program.ind.filmed++; }
        return;
      }
      crew.events++;
      var mo = mOf(ev.date), pm = program.byMonth[months.indexOf(mo)];
      if (mo) { mo.events++; pm.events++; if (keep) mo.keys.push(ev.key); }
      var tk = str(ev.type) || 'Other';
      if (!sport[tk]) { sport[tk] = { key: tk, label: tk, filled: 0, needed: 0 }; sportOrder.push(tk); }
      (ev.shifts || []).forEach(function (sh) {
        if (sh.cancelled) return;
        crewOf(M, sh).forEach(function (a) {
          people[a.student] = 1;
          if (ended(sh)) hours += credit(M, sh, a.student).hours;
          // R-173 part 2: the positions each student worked (a seat on a shift that is over, not marked Absent; an assistant seat is its position)
          var ro = M.roleByKey[a.role];
          if (ro && ro.group && sh.mode !== 'Everyone' && ended(sh) && str((M.attendance[sh.key + '|' + a.student] || {}).Status) !== 'Absent') (worked[a.student] = worked[a.student] || {})[skillGroupOf(M, ro.group)] = 1;
        });
        if (sh.mode === 'Everyone' || !sh.needed.length) return;
        shiftOk[sh.key] = 1;
        var c = coverage(M, sh), s = slotsFor(M, sh), sm = mOf(sh.date) || mo;
        crew.seats.filled += c.filled; crew.seats.needed += c.needed;
        if (sm) { sm.filled += c.filled; sm.needed += c.needed; }
        sport[tk].filled += c.filled; sport[tk].needed += c.needed;
        var sc = Object.prototype.hasOwnProperty.call(bySchool, str(ev.home)) ? bySchool[str(ev.home)] : other; sc.filled += c.filled; sc.needed += c.needed;  // a contest or event no campus hosts: Other
        sh.needed.forEach(function (k) { if (!s[k]) open[k] = (open[k] || 0) + 1; });
        var seat = {}; crewOf(M, sh).forEach(function (a) { seat[a.student] = 1; });  // bug-check: only a student holding a seat on it (3269)
        ((M.attByShift || {})[sh.key] || []).forEach(function (k) {
          if (!seat[k]) return;
          var st = str((M.attendance[sh.key + '|' + k] || {}).Status);
          if (st === 'Absent') { crew.noShows++; if (sm) sm.noShows++; if (keep) crew.who.push({ event: ev.key, student: k, mm: sh.date ? str(sh.date).slice(5, 7) : '' }); }
          else if (st === 'Late' || st === 'Left early') crew.lates++;
        });
      });
    });
    Object.keys(M.overrides || {}).forEach(function (k) {
      var x = M.overrides[k], sk = str(x['Shift Key']) || k.split('|')[1];
      if (shiftOk[sk] && str(x.Answer) === 'Not Available' && str(x.Note).indexOf(COVER_MARK) === 0) crew.covers++;
    });
    // Late changes (3268): between two Published posts of a month, each seat whose student changed counts once, when the later post was
    // made in the 2 days before the shift (on its day counts too). A year that kept no posts has none to count: have = false (3267).
    var posts = {};
    (db.Publications || []).forEach(function (p) {
      if (str(p.Kind) !== 'Published' || (str(p['School Year']) ? str(p['School Year']) !== M.year : (M.months || []).indexOf(str(p.Month)) < 0)) return;
      (posts[str(p.Month)] = posts[str(p.Month)] || []).push(p);
    });
    Object.keys(posts).forEach(function (mk) {
      crew.have.covers = crew.have.lateChanges = true;
      var list = posts[mk].sort(function (a, b) { return (num(a.Version) || 0) - (num(b.Version) || 0) || str(a['Recorded At']).localeCompare(str(b['Recorded At'])); });
      for (var i = 1; i < list.length; i++) {
        var sa = postSnap(list[i - 1]), sb = postSnap(list[i]), pd = dayOf(str(list[i]['Recorded At']).replace(' ', 'T'));
        if (!sa || !sb || !isDate(pd)) continue;
        var before = {}; sa.shifts.forEach(function (x) { if (x && x.key) before[x.key] = x.cells || {}; });
        sb.shifts.forEach(function (x) {
          if (!x || !x.key || !shiftOk[x.key] || !before[x.key]) return;
          var d = str((M.shiftByKey[x.key] || {}).date || x.date).slice(0, 10);
          if (!isDate(d) || pd > d || pd < addDays(d, -2)) return;
          var a = before[x.key], b = x.cells || {}, n = 0;
          Object.keys(Object.assign({}, a, b)).forEach(function (r) { if ((a[r] || '') !== (b[r] || '')) n++; });
          crew.lateChanges += n; var lm = mOf(d); if (lm) lm.lateChanges += n;
        });
      }
    });
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
      if (!inScope(ev)) return;
      var w = boardWork(M, ev); if (!w.any) return;
      crew.board.of++; if (w.loaded) crew.board.loaded++;
    });
    crew.seats.pct = pct(crew.seats.filled, crew.seats.needed);
    crew.board.pct = pct(crew.board.loaded, crew.board.of);
    months.forEach(function (x) { x.pct = pct(x.filled, x.needed); });
    other.pct = pct(other.filled, other.needed);
    crew.bySchool = order.map(function (s) { var x = bySchool[s]; x.pct = pct(x.filled, x.needed); return x; }).concat([other]).filter(function (x) { return x.needed > 0; });
    crew.bySport = sportOrder.map(function (k) { var x = sport[k]; x.pct = pct(x.filled, x.needed); return x; }).filter(function (x) { return x.needed > 0; })
      .sort(function (a, b) { return b.needed - a.needed || a.label.localeCompare(b.label); });
    crew.hardest = Object.keys(open).map(function (k) { return { role: k, label: (M.roleByKey[k] || {}).name || k, open: open[k] }; })
      .sort(function (a, b) { return b.open - a.open || a.label.localeCompare(b.label); }).slice(0, 5);
    program.events = crew.events; program.crewHours = round2(hours); program.students = Object.keys(people).length;
    // R-173 part 2 (3271): Student growth. Positions worked come from past crews (every year); moving up comes from the Skill Changes
    // tab (kept from part 2 on: an earlier year has none, have.levels = false); Skyward against the plan as Hours counts it
    // (hoursChecks: a student's week that is over, with a plan and a Skyward total, within Settings › Hours › Close enough).
    var growth = { students: 0, positions: { per: null, dist: [0, 0, 0, 0, 0] }, movedUp: 0, skyward: { match: 0, of: 0, pct: null }, have: { levels: false, skyward: false },
      byMonth: months.map(function (x) { return { mm: x.mm, label: x.label, movedUp: 0, skyMatch: 0, skyOf: 0, skyPct: null }; }) };
    var gm = {}; growth.byMonth.forEach(function (x) { gm[x.mm] = x; });
    var posN = 0;
    Object.keys(worked).forEach(function (k) { var n = Object.keys(worked[k]).length; growth.students++; posN += n; growth.positions.dist[Math.min(5, n) - 1]++; });
    growth.positions.per = growth.students ? Math.round(10 * posN / growth.students) / 10 : null;
    (db[SKILL_TAB] || []).forEach(function (r) {
      var c = skillChangeOf(r); if (c.year !== M.year || !c.student) return;
      growth.have.levels = true;
      if (!skillMovedUp(c) || (until && c.when.slice(0, 10) > until)) return;
      growth.movedUp++; var x = gm[c.when.slice(5, 7)]; if (x) x.movedUp++;
    });
    var today = dayOf(M.now), HC = hoursChecks(M), close = HC.options.close;
    (HC.weeks || []).forEach(function (w) {
      if (!w.planned || w.clocked === null || w.clocked === undefined || !M.studentByKey[w.student]) return;
      growth.have.skyward = true;
      if (addDays(w.week, 6) >= today || (until && w.week > until)) return;
      var ok = Math.abs(w.diff) <= close + 1e-9, x = gm[str(w.week).slice(5, 7)];
      growth.skyward.of++; if (ok) growth.skyward.match++;
      if (x) { x.skyOf++; if (ok) x.skyMatch++; }
    });
    growth.skyward.pct = pct(growth.skyward.match, growth.skyward.of);
    growth.byMonth.forEach(function (x) { x.skyPct = pct(x.skyMatch, x.skyOf); });
    // R-173 part 3 (3273): Gear and sponsors. Repairs opened in this school year (Aug 1 to Jul 31; So far: to `until`) and what they
    // cost; sponsor ads put on this year's games' media (planned, not aired: the app keeps no record of what aired). have.* is false
    // for a year that kept none (Starts this year, 3267).
    var gear = { repairs: 0, spent: 0, ads: 0, sponsors: 0, games: 0, have: { repairs: false, ads: false } };
    var y0 = +str(M.year).slice(0, 4), yFrom = y0 ? y0 + '-08-01' : '', yTo = y0 ? (y0 + 1) + '-07-31' : '';
    (db.Repairs || []).forEach(function (r) {
      var d = str(r.Opened).slice(0, 10); if (!str(r['Item Key']) || !isDate(d) || !yFrom || d < yFrom || d > yTo) return;
      gear.have.repairs = true; if (until && d > until) return;
      var c = parseFloat(str(r.Cost)); gear.repairs++; gear.spent += isFinite(c) ? c : 0;
    });
    gear.spent = round2(gear.spent);
    var spons = {}, games = {};
    (db['Event Files'] || []).forEach(function (r) {
      var sk = str(r['Sponsor Key']), ek = str(r['Event Key']), ev = (M.eventByKey || {})[ek]; if (!sk || !ev || fileKind(r.Kind) !== 'Media') return;
      if (ev.cancelled || ev.type === 'Training') return;
      gear.have.ads = true; if (!inScope(ev)) return;
      gear.ads++; spons[sk] = (spons[sk] || 0) + 1; games[ek] = 1;
    });
    gear.sponsors = Object.keys(spons).length; gear.games = Object.keys(games).length;
    if (keep) gear.bySponsor = Object.keys(spons).map(function (k) { return { key: k, n: spons[k] }; }).sort(function (a, b) { return b.n - a.n || a.key.localeCompare(b.key); });
    return { year: M.year, until: until, crew: crew, program: program, growth: growth, gear: gear };
  }
  /** The same month-day a year earlier (Feb 29 → Feb 28): So far last year is counted to here (3265). */
  function sameDayYearBefore(d) {
    if (!isDate(d)) return '';
    var y = +d.slice(0, 4) - 1, md = d.slice(5);
    if (md === '02-29') md = '02-28';
    return y + '-' + md;
  }
  /** The school year before `year` that holds events (the newest such), or ''. */
  function yearBefore(db, year) {
    var have = {}; (db.Events || []).forEach(function (e) { have[str(e['School Year'])] = 1; });
    return ((db['School Years'] || []).map(function (y) { return str(y['School Year']); }).filter(function (y) { return y && y < str(year) && have[y]; }).sort().pop()) || '';
  }
  /** R-173 (3265): last year's numbers for the page, counted on the server (the page holds one year). Numbers only: no event or
   * student keys (o.counts). o: { now }. → { year: '2025-2026', sofar, whole } or { year: '' } when no earlier year has events. */
  function pastNumbers(db, year, o) {
    o = o || {}; db = db || {};
    var py = yearBefore(db, year); if (!py) return { year: '' };
    var M = buildModel(db, { year: py, now: o.now }), today = dayOf(o.now || M.now);
    return { year: py, sofar: yearNumbers(db, py, { M: M, until: sameDayYearBefore(today), counts: true }), whole: yearNumbers(db, py, { M: M, counts: true }) };
  }
  /** R-173 part 3: what Api.yearNumbers answers: last year's numbers (pastNumbers) and, when the AI Log is passed (the server reads
   * it; the page never holds it), Claude this school year and last year to the same date and in all (aiYear). Numbers only. */
  function chartsReply(db, year, aiRows, o) {
    o = o || {}; var r = pastNumbers(db, year, o), today = dayOf(o.now);
    if (aiRows) {
      r.ai = aiYear(aiRows, year);
      var py = r.year || ((+str(year).slice(0, 4) - 1) + '-' + str(year).slice(0, 4));
      r.aiLast = { year: py, sofar: aiYear(aiRows, py, { until: sameDayYearBefore(today) }), whole: aiYear(aiRows, py) };
    }
    return r;
  }
  /** R-173 part 3 (3275): Extras › Charts and numbers › Print for admin…: one Letter page, counts only. It takes numbers, never rows:
   * nums = { ty, ly (yearNumbers, or null), ready (a count), gearOut (a count) }; o = { year, lastYear ('2026-2027'), sofar, until,
   * lastUntil, made ('YYYY-MM-DD') }. Every value printed is a number, a month or a date it formats itself, so no student's name or
   * details can appear on it. Program at a glance first; both years side by side; one chart (events by month). "—" where last
   * year kept none. */
  function adminPrintHtml(nums, o) {
    nums = nums || {}; o = o || {};
    var e = htmlEsc, T = nums.ty || {}, L = nums.ly || null, yr = function (y) { var m = /^(\d{4})-\d{2}(\d{2})$/.exec(str(y)); return m ? m[1] + '-' + m[2] : ''; };
    var n = function (v) { if (v === null || v === undefined || v === '') return '—'; v = +v; if (!isFinite(v)) return '—'; var s = String(Math.round(v * 10) / 10).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (s[1] ? '.' + s[1] : ''); };
    var pc = function (v) { return v === null || v === undefined || !isFinite(+v) ? '—' : Math.round(+v) + '%'; };
    var g = function (x, path) { path.split('.').forEach(function (k) { x = x && typeof x === 'object' ? x[k] : undefined; }); return x; };
    var tyN = yr(o.year) || 'This year', lyN = L ? (yr(o.lastYear) || 'Last year') : '';
    var dt = function (d) { return isDate(d) ? fmtDate(d, { weekday: false, year: true }) : ''; };
    var range = function (y, u) { var y0 = +str(y).slice(0, 4); if (!y0) return ''; return fmtDate(y0 + '-08-01', { weekday: false }) + ' – ' + (isDate(u) ? dt(u) : fmtDate((y0 + 1) + '-07-31', { weekday: false, year: true })); };
    var row = function (label, t, l) { return '<tr><th>' + e(label) + '</th><td>' + e(t) + '</td>' + (L ? '<td>' + e(l) + '</td>' : '') + '</tr>'; };
    var both = function (path, f, have) { return [f(g(T, path)), L ? (have && !g(L, have) ? '—' : f(g(L, path))) : '']; };
    var of = function (x) { return x && +x.of ? n(x.filmed) + ' of ' + n(x.of) : '0'; };
    var sec = function (title, rows) { return '<table><thead><tr><th>' + e(title) + '</th><th>' + e(tyN) + '</th>' + (L ? '<th>' + e(lyN) + '</th>' : '') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>'; };
    var r2 = function (label, path, f, have) { var b = both(path, f || n, have); return row(label, b[0], b[1]); };
    var prog = sec('Program at a glance', [r2('Events crewed', 'program.events'), r2('Broadcasts', 'program.broadcasts'),
      row('Independent games filmed', of(g(T, 'program.ind')), L ? of(g(L, 'program.ind')) : ''), r2('Crew hours', 'program.crewHours'), r2('Students on crew', 'program.students')]);
    var crew = sec('Crew health', [r2('Seats filled', 'crew.seats.pct', pc), r2('No-shows', 'crew.noShows'),
      r2('Covers after posting', 'crew.covers', n, 'crew.have.covers'), r2('Late changes', 'crew.lateChanges', n, 'crew.have.lateChanges')]);
    var sky = function (x) { return x && +x.of ? n(x.match) + ' of ' + n(x.of) + ' weeks' : '—'; };
    var grow = sec('Student growth', [r2('Students who moved up a skill level', 'growth.movedUp', n, 'growth.have.levels'), r2('Positions per student', 'growth.positions.per'),
      row('Ready to lead', n(nums.ready), L ? '—' : ''), row('Skyward matches the plan', sky(g(T, 'growth.skyward')), L ? (g(L, 'growth.have.skyward') ? sky(g(L, 'growth.skyward')) : '—') : '')]);
    var gear = sec('Gear and sponsors', [r2('Repairs opened', 'gear.repairs', n, 'gear.have.repairs'), row('Gear out now', n(nums.gearOut), L ? '—' : ''),
      r2('Sponsor ads on games', 'gear.ads', n, 'gear.have.ads'), r2('Sponsors', 'gear.sponsors', n, 'gear.have.ads')]);
    var tm = g(T, 'program.byMonth') || [], lm = (L && g(L, 'program.byMonth')) || [], ev = function (list, i) { return +((list[i] || {}).events) || 0; };
    var a = 0, b = 11; while (a <= 11 && !ev(tm, a) && !ev(lm, a)) a++; while (b >= a && !ev(tm, b) && !ev(lm, b)) b--;
    var max = 1; for (var i = a; i <= b; i++) max = Math.max(max, ev(tm, i), ev(lm, i));
    var bars = '';
    for (var j = a; j <= b; j++) {
      var mm = YEAR_MM[j], w = function (v) { return Math.round(85 * v / max); };  // room for the number beside the longest bar
      bars += '<div class="m"><span class="ml">' + e(MON[+mm - 1]) + '</span><span class="mb"><i class="t" style="width:' + w(ev(tm, j)) + '%"></i><b>' + n(ev(tm, j)) + '</b>' +
        (L ? '<br><i class="l" style="width:' + w(ev(lm, j)) + '%"></i><b class="lv">' + n(ev(lm, j)) + '</b>' : '') + '</span></div>';
    }
    var chart = '<h2>Events crewed, by month</h2>' + (bars ? '<div class="ch">' + bars + '</div><p class="key"><i class="t"></i>' + e(tyN) + (L ? ' <i class="l"></i>' + e(lyN) : '') + '</p>' : '<p class="f">No events yet.</p>');
    var sub = range(o.year, o.sofar ? o.until : '') + (L ? ' · next to ' + lyN + (o.sofar ? ' at the same date (' + range(o.lastYear, o.lastUntil) + ')' : '') : '');
    var css = '@page{size:8.5in 11in;margin:0.6in}html,body{margin:0;background:#fff;color:#111}body{font:10.5pt/1.35 Arial,Helvetica,sans-serif}' +
      'h1{font-size:17pt;margin:0}h2{font-size:11.5pt;margin:14pt 0 5pt}.s{color:#555;margin:2pt 0 10pt}.g{display:grid;grid-template-columns:1fr 1fr;gap:10pt 18pt}' +
      'table{width:100%;border-collapse:collapse;table-layout:fixed}th:first-child{width:62%}th,td{text-align:left;padding:3pt 4pt;border-bottom:0.5pt solid #ccc}thead th{font-size:10pt;border-bottom:1pt solid #111}' +
      'td{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}thead th+th{text-align:right}tbody th{font-weight:normal}' +
      '.m{display:flex;gap:6pt;align-items:center;margin:2pt 0}.ml{width:30pt}.mb{flex:1}.mb i{display:inline-block;height:8pt;vertical-align:middle;margin-right:4pt}' +
      'i.t{background:#2F5DA8}i.l{background:#A9AEB5}.mb b{font-weight:normal;font-variant-numeric:tabular-nums}.mb b.lv{color:#555}' +
      '.key i{display:inline-block;width:10pt;height:8pt;margin:0 3pt 0 8pt}.key{color:#555;margin:4pt 0 0}.f{color:#555;font-size:9pt;margin-top:14pt}' +
      '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
    var title = 'PiRaiders: the numbers, ' + tyN + (o.sofar ? ' so far' : '');
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + e(title) + '</title><style>' + css + '</style></head><body>' +
      '<h1>' + e(title) + '</h1><p class="s">' + e(sub) + '</p>' + prog + '<div class="g">' + crew + grow + '</div>' + gear + chart +
      '<p class="f">Counts only: no student’s name or details.' + (L ? ' — means the app didn’t keep this last year.' : '') + (isDate(o.made) ? ' Made by PiRaiders Scheduler on ' + e(dt(o.made)) + '.' : '') + '</p></body></html>';
  }
  /* ------------------------------------------------------------------ R-166 part 1 (decisions 2935–2950): Extras › Training.
   * A session is a topic you teach (Training Sessions: Session Key, School Year, Order, Name, Event Keys, Tags, Changed At); its agenda
   * rows, materials and (part 2) slides are Training Items (Kind Agenda | Material | Slide, in Order within the kind). Per school year:
   * the roll-over copies this year's plan into next year with Event Keys cleared (trainingRollover). Leads never goes to Claude (2938). */
  var TRAIN_KINDS = ['Agenda', 'Material', 'Slide'], TRAIN_FOLDER = 'Training', TRAIN_PICTURES = 'Pictures';  // PiRaiders › Training › Pictures (2939)
  function trainKeys(v) { var out = []; str(v).split(/[\s,;]+/).forEach(function (k) { if (k && out.indexOf(k) < 0) out.push(k); }); return out; }
  function trainingSessionOf(r) {
    return { key: str(r['Session Key']), year: str(r['School Year']), order: num(r.Order) || 0, name: str(r.Name), eventKeys: trainKeys(r['Event Keys']), tags: noteTags(r.Tags), changed: str(r['Changed At']).slice(0, 16) };
  }
  function trainingItemOf(r) {
    var k = str(r.Kind), kind = TRAIN_KINDS.filter(function (x) { return x.toLowerCase() === k.toLowerCase(); })[0] || 'Agenda';
    return { key: str(r['Item Key']), session: str(r['Session Key']), kind: kind, order: num(r.Order) || 0, time: str(r.Time), minutes: Math.max(0, Math.round(num(r.Minutes) || 0)),
      title: str(r.Title), body: str(r.Body), leads: str(r.Leads), link: str(r.Link), picture: str(r.Picture), notes: str(r.Notes), layout: str(r.Layout) };
  }
  /** Every year's sessions and items, as the model holds them. */
  function trainingRows(db) {
    db = db || {};
    return { sessions: (db['Training Sessions'] || []).filter(function (r) { return str(r['Session Key']); }).map(trainingSessionOf),
      items: (db['Training Items'] || []).filter(function (r) { return str(r['Item Key']) && str(r['Session Key']); }).map(trainingItemOf) };
  }
  var byOrder = function (a, b) { return a.order - b.order || a.key.localeCompare(b.key); };
  /** A year's plan: sessions in order, each with its agenda, materials and slides in order, the agenda's minutes summed, the events it
   * is on that this year's data holds (in date order), and its number (1, 2, 3…). year: blank = M.year. */
  function trainingPlan(M, year) {
    year = str(year) || M.year;
    var T = M.training || { sessions: [], items: [] };
    return T.sessions.filter(function (s) { return s.year === year; }).sort(byOrder).map(function (s, i) {
      var its = T.items.filter(function (x) { return x.session === s.key; }).sort(byOrder), of = function (k) { return its.filter(function (x) { return x.kind === k; }); };
      var agenda = of('Agenda');
      var events = s.eventKeys.map(function (k) { return (M.eventByKey || {})[k]; }).filter(Boolean).sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
      return Object.assign({}, s, { n: i + 1, agenda: agenda, materials: of('Material'), slides: of('Slide'), events: events,
        minutes: agenda.reduce(function (t, x) { return t + x.minutes; }, 0) });
    });
  }
  /** The sessions of this year's plan that are on an event (its Training strip). */
  function trainingFor(M, eventKey) {
    if (!eventKey) return [];
    return trainingPlan(M, M.year).filter(function (s) { return s.eventKeys.indexOf(eventKey) >= 0; });
  }
  /** Every training day of the year in date order with how many came (Present or Late on any of its shifts, each student once). */
  function trainingDaysAtGlance(M) {
    var days = (M.events || []).filter(function (e) { return e.type === 'Training' && !e.boardOnly; })
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
    return days.map(function (e, i) {
      var came = {};
      (e.shifts || []).forEach(function (sh) { ((M.attByShift || {})[sh.key] || []).forEach(function (k) { var a = M.attendance[sh.key + '|' + k], st = a ? str(a.Status) : ''; if (st === 'Present' || st === 'Late') came[k] = 1; }); });
      return { key: e.key, n: i + 1, date: e.date, name: e.name, label: 'Training day ' + (i + 1), came: Object.keys(came).length, cancelled: !!e.cancelled };
    });
  }
  /** The scratch pad's notes for a session (R-165): on one of its events, or with one of its tags; newest first. */
  function trainingNotes(M, s) {
    if (!s) return [];
    return (M.notes || []).filter(function (x) { return (x.eventKey && s.eventKeys.indexOf(x.eventKey) >= 0) || s.tags.some(function (t) { return x.tags.indexOf(t) >= 0; }); });
  }
  /** A Training Sessions row. o: { key, year, order, name, eventKeys (list or text), tags, now }. */
  function trainingSessionRow(o) {
    o = o || {};
    return { 'Session Key': str(o.key), 'School Year': str(o.year), Order: Math.max(1, Math.round(num(o.order) || 1)), Name: str(o.name).replace(/\s+/g, ' ').trim().slice(0, 120),
      'Event Keys': trainKeys(Array.isArray(o.eventKeys) ? o.eventKeys.join(',') : o.eventKeys).join(','), Tags: noteTags(o.tags).join(' '), 'Changed At': str(o.now).slice(0, 16) };
  }
  /** A Training Items row. o: { key, session, kind, order, time, minutes, title, body, leads, link, picture, notes, layout }. */
  function trainingItemRow(o) {
    o = o || {};
    var kind = TRAIN_KINDS.filter(function (x) { return x.toLowerCase() === str(o.kind).toLowerCase(); })[0] || 'Agenda', m = Math.round(num(o.minutes) || 0);
    return { 'Item Key': str(o.key), 'Session Key': str(o.session), Kind: kind, Order: Math.max(1, Math.round(num(o.order) || 1)), Time: trainingTime(o.time),
      Minutes: m > 0 ? Math.min(m, 600) : '', Title: str(o.title).replace(/\s+/g, ' ').trim().slice(0, 200), Body: str(o.body).replace(/\r\n?/g, '\n').trim().slice(0, 2000),
      Leads: str(o.leads).replace(/\s+/g, ' ').trim().slice(0, 80), Link: str(o.link).trim(), Picture: str(o.picture).trim(), Notes: str(o.notes).replace(/\r\n?/g, '\n').trim().slice(0, 2000), Layout: str(o.layout) };
  }
  /** "9", "9:5", "0930", "9:30 am", "1:15 PM" → "9:00", "9:05", "9:30", "9:30", "1:15" (as on a printed agenda); anything else as typed. */
  function trainingTime(v) {
    var t = str(v).trim(), m = /^(\d{1,2}):?(\d{2})?\s*([ap]\.?m\.?)?$/i.exec(t) || /^(\d{1,2}):(\d)\s*([ap]\.?m\.?)?$/i.exec(t);
    if (!m) return t.slice(0, 20);
    var h = +m[1], mm = +(m[2] || 0);
    if (h > 23 || mm > 59) return t.slice(0, 20);
    h = h % 12 || 12;
    return h + ':' + (mm < 10 ? '0' : '') + mm;
  }
  /** A material's link: a Google Drive, Docs, Sheets, Slides or Forms link only (2939). → { ok, kind: 'Doc' | 'Slides' | 'Sheet' | 'Form' | 'Folder' | 'Drive file' }. */
  function trainingLink(v) {
    var t = str(v).trim(), host = (/^https:\/\/([^\/?#]+)/i.exec(t) || [])[1] || '';
    if (!/^(drive|docs)\.google\.com$/i.test(host)) return { ok: false, kind: '' };
    var kind = /\/document\//.test(t) ? 'Doc' : /\/presentation\//.test(t) ? 'Slides' : /\/spreadsheets\//.test(t) ? 'Sheet' : /\/forms\//.test(t) ? 'Form' : /\/folders\//.test(t) ? 'Folder' : 'Drive file';
    return { ok: kind === 'Folder' ? !!driveFolderId(t) : kind === 'Form' ? true : !!driveFileId(t), kind: kind };
  }
  /** Moving a session or an item up (-1) or down (+1) among its own: the Order patches, renumbered 1, 2, 3… → [{ key, order }] (only changed ones). */
  function trainingMove(list, key, dir) {
    var l = (list || []).slice().sort(byOrder), i = -1;
    l.forEach(function (x, j) { if (x.key === key) i = j; });
    var j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= l.length) return [];
    var t = l[i]; l[i] = l[j]; l[j] = t;
    return l.map(function (x, n) { return { key: x.key, order: n + 1, was: x.order }; }).filter(function (x) { return x.order !== x.was; }).map(function (x) { return { key: x.key, order: x.order }; });
  }
  /* R-166 part 2 (decisions 2940–2943): the deck. A slide is a Training Items row of Kind Slide: Layout Title | Points | Picture, Title its
   * heading, Body its points (one per line; on a Title slide the line under the heading), Picture a Drive file (link or id), Notes the
   * speaker notes. The app draws it; Present steps through it a point at a time. */
  var SLIDE_LAYOUTS = ['Title', 'Points', 'Picture'], SLIDE_MAX = { Title: 1, Points: 6, Picture: 3 };
  /** A slide as the deck draws it → { key, layout, title, points, picture (a Drive file id or ''), notes }. A blank or unknown Layout reads
   * as Picture when there is a picture, Points when there are points, else Title. Points past the layout's most (6; 3 beside a picture;
   * 1 line under a title) are left out. */
  function trainingSlide(x) {
    x = x || {};
    var pic = driveFileId(str(x.picture).trim()), lines = str(x.body).replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    var lay = SLIDE_LAYOUTS.filter(function (l) { return l.toLowerCase() === str(x.layout).toLowerCase(); })[0] || (pic ? 'Picture' : lines.length ? 'Points' : 'Title');
    return { key: str(x.key), layout: lay, title: str(x.title), points: lines.slice(0, SLIDE_MAX[lay]), picture: lay === 'Picture' ? pic : '', notes: str(x.notes) };
  }
  /** Present's steps (2941): a slide arrives with its heading; each → shows its next point. → [{ slide, shown }] (shown = points showing). */
  function trainingDeckSteps(slides) {
    var out = [];
    (slides || []).forEach(function (s, i) {
      var n = s.layout === 'Title' ? 0 : s.points.length;
      for (var p = 0; p <= n; p++) out.push({ slide: i, shown: p });
    });
    return out;
  }
  /** The Drive pictures a deck shows, each once, in order (Present loads them all first, 2943). */
  function trainingDeckPictures(slides) {
    var out = [];
    (slides || []).forEach(function (s) { if (s.picture && out.indexOf(s.picture) < 0) out.push(s.picture); });
    return out;
  }
  /** Save Edit slides' draft (one Undo): old = the session's saved slides (trainingPlan's), draft = [{ key ('' = new), layout, title, body,
   * picture, notes }] in the order shown, keys = new Item Keys for the new ones, in order. → { put: [rows], patch: [{ key, patch }], del: [keys] };
   * Order is renumbered 1, 2, 3…; only what changed is patched. */
  function trainingSlidesSave(session, old, draft, keys) {
    old = old || []; draft = draft || []; keys = (keys || []).slice();
    var out = { put: [], patch: [], del: [] }, kept = {}, cols = ['Order', 'Title', 'Body', 'Picture', 'Notes', 'Layout'], n = 0;
    draft.forEach(function (d) {
      var was = d.key ? old.filter(function (x) { return x.key === d.key; })[0] : null;
      if (!was && !(str(d.title).trim() || str(d.body).trim() || str(d.picture).trim() || str(d.notes).trim())) return;  // a new slide left empty isn't saved
      var row = trainingItemRow({ key: was ? was.key : keys.shift(), session: session, kind: 'Slide', order: ++n, title: d.title, body: d.body, picture: d.picture, notes: d.notes, layout: SLIDE_LAYOUTS.indexOf(d.layout) >= 0 ? d.layout : '' });
      if (!was) { if (row['Item Key']) out.put.push(row); return; }
      kept[was.key] = 1;
      var cur = { Order: was.order, Title: was.title, Body: was.body, Picture: was.picture, Notes: was.notes, Layout: was.layout }, patch = {};
      cols.forEach(function (c) { if (str(cur[c]) !== str(row[c])) patch[c] = row[c]; });
      if (Object.keys(patch).length) out.patch.push({ key: was.key, patch: patch });
    });
    old.forEach(function (x) { if (!kept[x.key]) out.del.push(x.key); });
    return out;
  }
  /** The roll-over (2949): this year's sessions and their items copied into next year, Event Keys cleared, new keys. Nothing when next
   * year already has a session (a second run copies nothing). o: { keyMax: { 'Training Sessions', 'Training Items' }, now }. → { sessions, items } (rows). */
  function trainingRollover(db, from, to, o) {
    o = o || {};
    var T = trainingRows(db), out = { sessions: [], items: [] };
    if (T.sessions.some(function (s) { return s.year === to; })) return out;
    var sRows = (db['Training Sessions'] || []).concat(o.keyMax && o.keyMax['Training Sessions'] ? [{ 'Session Key': o.keyMax['Training Sessions'] }] : []), usedS = [];
    var iRows = (db['Training Items'] || []).concat(o.keyMax && o.keyMax['Training Items'] ? [{ 'Item Key': o.keyMax['Training Items'] }] : []), usedI = [];
    T.sessions.filter(function (s) { return s.year === from; }).sort(byOrder).forEach(function (s, n) {
      var sk = nextKey('Training Sessions', sRows, usedS); usedS.push(sk);
      out.sessions.push(trainingSessionRow({ key: sk, year: to, order: n + 1, name: s.name, eventKeys: [], tags: s.tags, now: o.now }));
      T.items.filter(function (x) { return x.session === s.key; }).sort(function (a, b) { return a.kind.localeCompare(b.kind) || byOrder(a, b); }).forEach(function (x) {
        var ik = nextKey('Training Items', iRows, usedI); usedI.push(ik);
        out.items.push(trainingItemRow(Object.assign({}, x, { key: ik, session: sk })));
      });
    });
    return out;
  }
  /*LAZY-SEASON*/
  /* R-22 part 1 (lane C; decisions D-a… of the build, 3471–3487 of the proposal): Extras › Season in review. Its rules load only when
   * the screen is opened: on the page this block is cut out of core (tools/build.js) and comes with the screen's own file
   * (dist/gas/SeasonReview.html); on the server and in Node it is part of Core as usual (35-api.js adds it). So it may use only what Core
   * exports, through K. Pure, ES2019. Students are minors: a name here is always the short one (first name and last initial). */
  var seasonPart = function (K) {
    var str = K.str, SR_KEY = 'Season in review: ', SR_TAB = 'Season Awards';
    /** The eight suggested awards (3474), in their first order. stat: the number each is decided by; need: the data a year must have. */
    var SR_AWARDS = [
      { id: 'iron', title: 'Iron Crew', rule: 'Most shifts worked', stat: 'shifts', unit: ['shift', 'shifts'] },
      { id: 'always', title: 'Always There', rule: 'Present at every shift, 20 or more', stat: 'shifts', unit: ['shift', 'shifts'], min: 20 },
      { id: 'stepped', title: 'Stepped Up', rule: 'Most shifts taken after the crew was posted', stat: 'covers', unit: ['shift taken after posting', 'shifts taken after posting'], need: 'posts' },
      { id: 'utility', title: 'Utility Player', rule: 'Most positions worked', stat: 'positions', unit: ['position', 'positions'] },
      { id: 'improved', title: 'Most Improved', rule: 'Most moves up a skill level', stat: 'movedUp', unit: ['move up', 'moves up'], need: 'levels' },
      { id: 'rookie', title: 'Rookie of the Year', rule: 'First-year student with the most shifts', stat: 'shifts', unit: ['shift', 'shifts'], firstYear: true },
      { id: 'lone', title: 'Lone Ranger', rule: 'Most games filmed alone', stat: 'ind', unit: ['game filmed alone', 'games filmed alone'] },
      { id: 'board', title: 'Display Boss', rule: 'Most Graphics shifts on games whose display was loaded', stat: 'board', unit: ['display load', 'display loads'] }
    ];
    var SR_STAT_WORDS = { shifts: 'shifts', hours: 'hours', positions: 'positions', movedUp: 'moves up', ind: 'games alone', covers: 'taken after posting', board: 'display loads' };
    /** The per-year setting (3476): { out: [Student Keys left out of the show], lines: { slide id: your words } }. */
    function seasonSetting(settings, year) {
      var v = {}; try { v = JSON.parse(str((settings || {})[SR_KEY + year]) || '{}') || {}; } catch (e) { v = {}; }
      var out = Array.isArray(v.out) ? v.out.map(str).filter(Boolean) : [], lines = v.lines && typeof v.lines === 'object' && !Array.isArray(v.lines) ? v.lines : {};
      var keep = {}; Object.keys(lines).forEach(function (k) { if (str(lines[k])) keep[k] = str(lines[k]).slice(0, 300); });
      return { out: out.filter(function (k, i) { return out.indexOf(k) === i; }), lines: keep };
    }
    function seasonSettingValue(o) { o = o || {}; return JSON.stringify({ out: (o.out || []).slice().sort(), lines: o.lines || {} }); }
    /** A Season Awards row (3476). o: { year, id, title, winners: [keys], line, order, confirmedAt }. */
    function seasonAwardRow(o) {
      return { 'School Year': str(o.year), Award: str(o.id), Title: str(o.title).slice(0, 80), Winners: (o.winners || []).map(str).filter(Boolean).join('|'),
        Line: str(o.line).slice(0, 300), Order: +o.order || 0, 'Confirmed At': str(o.confirmedAt) };
    }
    /** The year's Season Awards rows, read. */
    function seasonAwardsSaved(db, year) {
      return ((db || {})[SR_TAB] || []).filter(function (r) { return str(r['School Year']) === year && str(r.Award); }).map(function (r) {
        return { id: str(r.Award), title: str(r.Title), winners: str(r.Winners).split('|').map(str).filter(Boolean), line: str(r.Line), order: K.num(r.Order) || 0, confirmedAt: str(r['Confirmed At']) };
      });
    }
    /** Everything Season in review shows for one school year (part 1: the dashboard). o: { M, now }.
     * → { year, tiles, students: [{ key, name, first, shifts, present, hours, positions, posList, movedUp, ind, covers, board, inShow }], have, setting } */
    function seasonReview(db, year, o) {
      o = o || {}; db = db || {};
      var M = o.M || K.buildModel(db, { year: year, now: o.now }), now = str(M.now).slice(0, 16), today = K.dayOf(M.now), y0 = +str(M.year).slice(0, 4);
      var n = K.yearNumbers(db, M.year, { M: M, counts: true }), set = seasonSetting(M.settings, M.year), out = {};
      set.out.forEach(function (k) { out[k] = 1; });
      var per = {}, get = function (k) {
        if (!per[k]) { var st = M.studentByKey[k]; if (!st) return null; per[k] = { key: k, name: K.weeklyName(st), first: !!st.first && st.first === y0, shifts: 0, present: 0, notPresent: 0, hours: 0, positions: 0, posList: [], movedUp: 0, ind: 0, covers: 0, board: 0, _pos: {} }; }
        return per[k];
      };
      var boardRole = function (ro) { return !!ro && /graphic|board/i.test(str(ro.group) + ' ' + str(ro.name)); };
      (M.events || []).forEach(function (ev) {
        if (!ev || ev.cancelled || ev.type === 'Training') return;
        if (ev.independent) {  // a game filmed alone: the student holding it, once it is over
          if (!ev.signup || !K.isDate(ev.date) || ev.date > today) return;
          var h = K.signupHolder(M, ev.signup), p0 = h && h.student ? get(h.student) : null; if (p0) p0.ind++;
          return;
        }
        var loaded = null;
        (ev.shifts || []).forEach(function (sh) {
          var end = sh.end || (sh.date ? sh.date + 'T23:59' : '');
          if (sh.cancelled || !end || end > now) return;  // only shifts that are over
          K.crewOf(M, sh).forEach(function (a) {
            var p = get(a.student); if (!p) return;
            var status = str((M.attendance[sh.key + '|' + a.student] || {}).Status);
            if (status === 'Absent' || status === 'Excused') { if (status === 'Absent') p.notPresent++; return; }  // an excused shift isn't counted either way
            p.shifts++; if (status === 'Present') p.present++; else p.notPresent++;
            p.hours += K.credit(M, sh, a.student).hours;
            if (str(a.notes).indexOf(K.COVER_NOTE) === 0) p.covers++;
            var ro = M.roleByKey[a.role];
            if (ro && ro.group && sh.mode !== 'Everyone' && !K.isTrainRole(a.role)) {
              var g = K.skillGroupOf(M, ro.group); if (!p._pos[g]) { p._pos[g] = 1; p.posList.push(g); }
              if (boardRole(ro)) { if (loaded === null) loaded = !!K.boardWork(M, ev).loaded; if (loaded) p.board++; }
            }
          });
        });
      });
      (db[K.SKILL_TAB] || []).forEach(function (r) { var c = K.skillChangeOf(r); if (c.year !== M.year || !K.skillMovedUp(c)) return; var p = get(c.student); if (p) p.movedUp++; });
      var students = Object.keys(per).map(function (k) { var p = per[k]; delete p._pos; p.positions = p.posList.length; p.hours = K.round2(p.hours); p.worked = p.shifts > 0; p.inShow = (p.worked || p.ind > 0) && !out[k]; return p; })
        .filter(function (p) { return p.worked || p.ind || p.movedUp; })
        .sort(function (a, b) { return b.shifts - a.shifts || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
      var cr = n.crew, pg = n.program, gr = n.growth;
      var tiles = [
        { id: 'seats', n: cr.seats.filled, label: 'Seats filled', sub: cr.seats.needed ? (cr.seats.pct + '% of ' + cr.seats.needed) : '' },
        { id: 'events', n: pg.events, label: 'Events crewed', sub: pg.broadcasts ? K.plural(pg.broadcasts, 'broadcast') : '' },
        { id: 'hours', n: pg.crewHours, label: 'Crew hours', sub: K.plural(pg.students, 'student') + ' on crew' },
        { id: 'moved', n: gr.movedUp, label: 'Moves up a level', sub: gr.have.levels ? '' : 'Starts this year', none: !gr.have.levels },
        { id: 'alone', n: pg.ind.filmed, label: 'Games filmed alone', sub: pg.ind.of ? 'of ' + pg.ind.of + ' offered' : '' }
      ];
      var busy = null; cr.byMonth.forEach(function (x) { if (x.filled > 0 && (!busy || x.filled > busy.filled)) busy = x; });
      var allPos = {}; students.forEach(function (p) { p.posList.forEach(function (g) { allPos[g] = 1; }); });
      var nums = { seats: cr.seats.filled, needed: cr.seats.needed, pct: cr.seats.pct, events: pg.events, broadcasts: pg.broadcasts, hours: Math.round(pg.crewHours),
        students: pg.students, month: busy ? { label: MONTH_NAMES[+busy.mm - 1], filled: busy.filled, events: busy.events } : null, positions: Object.keys(allPos).length,
        multi: students.filter(function (p) { return p.positions > 1; }).length, movedUp: gr.have.levels ? gr.movedUp : 0, movers: students.filter(function (p) { return p.movedUp > 0; }).length,
        alone: pg.ind.filmed, aloneOf: pg.ind.of, board: cr.board.loaded, boardOf: cr.board.of };
      return { year: M.year, tiles: tiles, students: students, have: { levels: gr.have.levels, posts: cr.have.covers }, setting: set, nums: nums };
    }
    var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    /* R-22 part 2 (lane C; 3478, 3479): the presentation. The show's slides from the dashboard's numbers and the confirmed awards, in order:
     * the opening, a number slide for each number the year has (none for a 0), one slide per confirmed award with a winner in the show (two
     * steps: the award, then → the winner), the closing roll of every student in the show. Each slide's line (R-106 Season blurbs) is
     * written from numbers only (never a name) unless you wrote your own with Edit the words… (setting lines, by slide id).
     * o: { last: last year's yearNumbers to the same date (Api.yearNumbers' sofar), or null }. → [{ id, kind, pre, n, lab, line, template,
     * edited, title, names, steps }] */
    function seasonSlides(sr, aw, o) {
      o = o || {}; var x = sr.nums || {}, P = K.plural, fmt = function (v) { return String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
      var last = o.last && o.last.crew && o.last.program ? o.last : null, lines = (sr.setting && sr.setting.lines) || {}, out = [];
      var vs = function (now, then, unit) {  // "25 more than last year." (numbers only)
        if (!last || !(then > 0)) return '';
        var d = now - then; return d > 0 ? fmt(d) + ' more than last year. ' : d < 0 ? fmt(-d) + ' fewer than last year. ' : 'The same as last year. ';
      };
      var add = function (s) { s.template = str(s.template).trim(); s.line = lines[s.id] || s.template; s.edited = !!lines[s.id]; s.steps = s.steps || 1; out.push(s); };
      var inShow = sr.students.filter(function (p) { return p.inShow; });
      add({ id: 'open', kind: 'open', pre: '', title: 'The ' + String(sr.year).replace(/^(\d{4})-\d{2}(\d{2})$/, '$1–$2') + ' Season', template: 'in review' });
      var num = function (id, n, pre, lab, tpl) { if (n > 0) add({ id: id, kind: 'number', n: n, pre: pre, lab: lab, template: tpl }); };
      num('seats', x.seats, 'This year the crew filled', x.seats === 1 ? 'seat' : 'seats', vs(x.seats, last && last.crew.seats.filled) +
        (x.month ? x.month.label + ' alone took ' + fmt(x.month.filled) + ' of them.' : x.pct ? x.pct + '% of every seat the crew needed.' : ''));
      num('events', x.events, 'The crew covered', x.events === 1 ? 'event' : 'events', vs(x.events, last && last.program.events) + (x.broadcasts ? P(x.broadcasts, 'of them was', 'of them were') + ' broadcast live.' : ''));
      if (x.month && x.month.filled > 0) add({ id: 'month', kind: 'number', n: x.month.filled, pre: 'The busiest month: ' + x.month.label, lab: x.month.filled === 1 ? 'seat filled' : 'seats filled',
        template: x.month.events ? P(x.month.events, 'event') + ' in one month.' : '' });
      num('hours', x.hours, 'Together the crew worked', x.hours === 1 ? 'hour' : 'hours', vs(x.hours, last && Math.round(last.program.crewHours)) + (x.students ? P(x.students, 'student') + ' on crew, about ' + fmt(x.hours / x.students) + ' hours each.' : ''));
      num('positions', x.positions, 'Students worked', x.positions === 1 ? 'position' : 'different positions', x.multi ? P(x.multi, 'student') + ' learned more than one.' : '');
      num('moved', x.movedUp, 'Students moved up', x.movedUp === 1 ? 'skill level' : 'skill levels', x.movers ? P(x.movers, 'student') + ' moved up at least once.' : '');
      num('alone', x.alone, 'Students filmed', x.alone === 1 ? 'game on their own' : 'games on their own', x.aloneOf ? 'Out of ' + P(x.aloneOf, 'game') + ' offered.' : '');
      num('board', x.board, 'The crew loaded the display for', x.board === 1 ? 'game' : 'games', x.boardOf ? 'Out of ' + P(x.boardOf, 'game') + ' with a display.' : '');
      (aw || []).filter(function (a) { return a.confirmed && !a.hidden && a.names && a.names.length; }).forEach(function (a) {
        var counts = (a.count || []).filter(function (v, i, l) { return l.indexOf(v) === i; }), cnt = a.unit && counts.length ? counts.map(function (v) { return K.plural(v, a.unit[0], a.unit[1]); }).join(' and ') : '';
        add({ id: 'aw-' + a.id, kind: 'award', award: a.id, title: a.title, pre: a.rule && !a.own ? a.rule : '', names: a.names.slice(), n: counts.length === 1 ? counts[0] : 0, steps: 2,
          template: a.line || cnt });
      });
      var names = inShow.map(function (p) { return p.name; });
      add({ id: 'close', kind: 'close', title: 'Thank you, crew', names: names,
        template: [x.seats ? P(x.seats, 'seat') : '', x.events ? P(x.events, 'event') : '', x.hours ? P(x.hours, 'hour') : ''].filter(Boolean).join(' · ') + (x.seats || x.events ? ', and every one of them on air.' : '') });
      return out;
    }
    /** The show's steps (→ moves one): every slide once, an award twice (the award, then its winner). → [{ slide, step }] */
    function seasonSteps(slides) { var s = []; (slides || []).forEach(function (sl, i) { for (var j = 0; j < (sl.steps || 1); j++) s.push({ slide: i, step: j }); }); return s; }
    /** The suggestion for one award from the students in the show: the most (ties are co-winners), with up to 3 runners-up. */
    function seasonSuggest(sr, a) {
      var none = a.need === 'levels' ? !sr.have.levels : a.need === 'posts' ? !sr.have.posts : false;
      if (none) return { hidden: true, why: 'Starts this year', winners: [], n: 0, runners: [] };
      var pool = sr.students.filter(function (p) { return p.inShow && (p[a.stat] || 0) > 0 && (!a.firstYear || p.first) && (!a.min || (p.shifts >= a.min && p.notPresent === 0 && p.present === p.shifts)); })
        .sort(function (x, y) { return y[a.stat] - x[a.stat] || x.name.localeCompare(y.name) || x.key.localeCompare(y.key); });
      if (!pool.length) return { hidden: false, why: 'No one yet', winners: [], n: 0, runners: [] };
      var top = pool[0][a.stat], winners = pool.filter(function (p) { return p[a.stat] === top; });
      return { hidden: false, why: '', winners: winners.map(function (p) { return p.key; }), n: top,
        runners: pool.filter(function (p) { return p[a.stat] < top; }).slice(0, 3).map(function (p) { return { key: p.key, name: p.name, n: p[a.stat] }; }) };
    }
    /** The award list for the dashboard and Awards… (3474, 3475): the eight, then your own; your saved title, winners, words and order
     * over the suggestion. A winner left out of the show is never shown (3477). confirmed: in the show (your Confirm). */
    function seasonAwards(db, sr) {
      var saved = {}, inShow = {}, byKey = {};
      seasonAwardsSaved(db, sr.year).forEach(function (r) { saved[r.id] = r; });
      sr.students.forEach(function (p) { byKey[p.key] = p; if (p.inShow) inShow[p.key] = 1; });
      var list = SR_AWARDS.map(function (a, i) {
        var s = seasonSuggest(sr, a), r = saved[a.id];
        return { id: a.id, own: false, title: r && r.title ? r.title : a.title, base: a.title, rule: a.rule, stat: a.stat, unit: a.unit, hidden: s.hidden, why: s.why,
          suggested: s.winners, n: s.n, runners: s.runners, winners: (r ? r.winners : s.winners).filter(function (k) { return inShow[k]; }),
          line: r ? r.line : '', order: r && r.order ? r.order : i + 1, confirmed: !!(r && r.confirmedAt), saved: !!r };
      });
      Object.keys(saved).filter(function (id) { return /^own-\d+$/.test(id); }).forEach(function (id) {
        var r = saved[id];
        list.push({ id: id, own: true, title: r.title || 'Your award', base: '', rule: 'Your own award', stat: '', unit: null, hidden: false, why: '', suggested: [], n: 0, runners: [],
          winners: r.winners.filter(function (k) { return inShow[k]; }), line: r.line, order: r.order || 99, confirmed: !!r.confirmedAt, saved: true });
      });
      list.forEach(function (x) { x.names = x.winners.map(function (k) { return byKey[k] ? byKey[k].name : ''; }).filter(Boolean); x.count = x.stat && x.winners.length ? x.winners.map(function (k) { return byKey[k] ? byKey[k][x.stat] : 0; }) : []; });
      return list.sort(function (a, b) { return a.order - b.order || a.id.localeCompare(b.id); });
    }
    /** "24 shifts" for an award's number. */
    function seasonCount(a, n) { return a && a.unit ? K.plural(n, a.unit[0], a.unit[1]) : ''; }
    /** The next free id for your own award. */
    function seasonOwnId(list) { var max = 0; (list || []).forEach(function (a) { var m = /^own-(\d+)$/.exec(str(a.id)); if (m) max = Math.max(max, +m[1]); }); return 'own-' + (max + 1); }
    /* R-22 part 3a (3482): the march under the show, played from these notes by the browser's own synthesizer (no recording). The trio
     * tune of Elgar's Pomp and Circumstance March No. 1 (1901, public domain), in G, a melody over a walking bass; beats are quarter notes.
     * Typed in from memory (decision 3776): a note that sounds wrong is fixed here, nowhere else. */
    var SR_MARCH = { bpm: 76,
      melody: [['B4', 2], ['A4', 2 / 3], ['G4', 2 / 3], ['A4', 2 / 3], ['B4', 2], ['E4', 2],
        ['A4', 2], ['G4', 2 / 3], ['F#4', 2 / 3], ['G4', 2 / 3], ['A4', 2], ['D4', 2],
        ['G4', 2], ['F#4', 2 / 3], ['E4', 2 / 3], ['F#4', 2 / 3], ['G4', 1], ['A4', 1], ['B4', 1], ['C5', 1],
        ['D5', 3], ['B4', 1], ['A4', 4],
        ['B4', 2], ['A4', 2 / 3], ['G4', 2 / 3], ['A4', 2 / 3], ['B4', 2], ['E4', 2],
        ['C5', 2], ['B4', 2 / 3], ['A4', 2 / 3], ['B4', 2 / 3], ['C5', 2], ['E5', 2],
        ['D5', 2], ['B4', 1], ['G4', 1], ['A4', 2], ['F#4', 2],
        ['G4', 6], ['', 2]],
      bass: [['G2', 2], ['D3', 2], ['E2', 2], ['C3', 2], ['D2', 2], ['A2', 2], ['D2', 2], ['F#2', 2], ['E2', 2], ['B2', 2], ['C3', 2], ['A2', 2],
        ['D3', 2], ['G2', 2], ['D2', 2], ['D3', 2],
        ['G2', 2], ['D3', 2], ['E2', 2], ['C3', 2], ['A2', 2], ['E3', 2], ['C3', 2], ['A2', 2], ['B2', 2], ['E2', 2], ['D2', 2], ['D3', 2],
        ['G2', 4], ['G2', 2], ['', 2]] };
    /** A note's name ("F#4") → its frequency in Hz (A4 = 440); '' (a rest) → 0. */
    function seasonNoteHz(name) {
      var m = /^([A-G])(#|b)?(-?\d)$/.exec(str(name)); if (!m) return 0;
      var semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), midi = (+m[3] + 1) * 12 + semi;
      return Math.round(440 * Math.pow(2, (midi - 69) / 12) * 100) / 100;
    }
    /** The march as timed notes: [{ part: 'melody'|'bass', t, d, hz }] in seconds from its start (rests left out), and its length. */
    function seasonMarch(bpm) {
      var beat = 60 / (bpm || SR_MARCH.bpm), notes = [], len = 0;
      ['melody', 'bass'].forEach(function (part) {
        var t = 0;
        SR_MARCH[part].forEach(function (n) { var hz = seasonNoteHz(n[0]); if (hz) notes.push({ part: part, t: Math.round(t * beat * 1000) / 1000, d: Math.round(n[1] * beat * 1000) / 1000, hz: hz }); t += n[1]; });
        len = Math.max(len, t * beat);
      });
      return { notes: notes.sort(function (a, b) { return a.t - b.t || (a.part < b.part ? -1 : 1); }), length: Math.round(len * 1000) / 1000 };
    }
    return { SR_MARCH: SR_MARCH, seasonNoteHz: seasonNoteHz, seasonMarch: seasonMarch, SR_KEY: SR_KEY, SR_TAB: SR_TAB, SR_AWARDS: SR_AWARDS, SR_STAT_WORDS: SR_STAT_WORDS, seasonSetting: seasonSetting, seasonSettingValue: seasonSettingValue,
      seasonAwardRow: seasonAwardRow, seasonAwardsSaved: seasonAwardsSaved, seasonReview: seasonReview, seasonSuggest: seasonSuggest, seasonAwards: seasonAwards, seasonCount: seasonCount, seasonOwnId: seasonOwnId, seasonSlides: seasonSlides, seasonSteps: seasonSteps };
  };
  /*END LAZY-SEASON*/
