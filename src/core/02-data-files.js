/* PiRaiders Core, part 02: Export data, Import data (past years), Merge into… / Delete, Import students. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- Export data… (732, 733) */
  var DATA_PARTS = [['students', 'Students', ['Students']], ['events', 'Events and shifts', ['Events', 'Shifts', 'Event Files']], ['crews', 'Crews', ['Assignments']], ['answers', 'Availability answers', ['Availability', 'Availability Overrides', 'Form Map']], ['posts', 'Posted schedules', ['Publications']], ['hours', 'Attendance and hours', ['Attendance', 'Work Log', 'Skyward Hours']],
    ['skills', 'Skills', ['Skills']], ['applicants', 'Applicants and scores', ['Applicants', 'Hiring Scores']], ['signups', 'Sign-ups and equipment', ['Signups', 'Equipment']],
    ['contacts', 'Contacts and sponsors', ['Contacts', 'Sponsors']], ['inventory', 'Inventory and repairs', ['Inventory', 'Item Log', 'Repairs']]];  // 2.51.0 (R-71)  // 2.40.0 (R-52, 1186)  // 2.46.0 (R-56, 1346): Sponsors
  var DATA_PRIVATE = { Students: ['Phone', 'Personal Email', 'District Student ID', 'Employee Number', 'Agreement File ID', 'Agreement File Name'],  // 2.37.0 (decision 1059): an agreement copy's link only with Private details
  Applicants: ['Personal Email', 'Phone', 'District Student ID', 'Ref 1 Email', 'Ref 2 Email'] };  // bug-check: references' emails too
  var DATA_NEVER = { Applicants: ['Response Edit URL'] };  // a link that edits the student's own answers
  /** A cell for a Sheet the app writes: text that Sheets would read as a formula gets a leading apostrophe. */
  function sheetCell(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number' || typeof v === 'boolean') return v;
    if (typeof v === 'object') return JSON.stringify(v);
    var t = String(v);
    return /^[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t) ? "'" + t : t;
  }
  /** The tabs of a data export for one school year (732): [{ tab, table, headers, rows }]. columns = {table: [header, …]} (from the
   * Sheet layout). Private columns only with o.private (733); an applicant's edit link never. */
  function dataExport(db, year, parts, columns, o) {
    o = o || {}; year = str(year);
    var want = {}; (parts || []).forEach(function (p) { want[p] = 1; });
    var evs = {}; (db.Events || []).forEach(function (e) { if (str(e['School Year']) === year) evs[str(e['Event Key'])] = 1; });
    var active = {}; ['Assignments', 'Attendance', 'Work Log', 'Signups', 'Equipment', 'Availability'].forEach(  // 2.29.0 QA: a student with answers only comes along too
      function (t) { (db[t] || []).forEach(function (r) { if (str(r['School Year']) === year) active[str(r['Student Key'])] = 1; }); });
    var out = [];
    DATA_PARTS.forEach(function (p) {
      if (!want[p[0]]) return;
      p[2].forEach(function (table) {
        var rows = db[table] || [], cols = (columns && columns[table]) || (function () { var seen = {}, list = []; rows.forEach(function (r) { Object.keys(r || {}).forEach(function (c) { if (!seen[c]) { seen[c] = 1; list.push(c); } }); }); return list; })();  // 2.42.0 bug-check: every row's columns (a column only some rows have, Big Game, still comes along)
        if (table === 'Shifts') rows = rows.filter(function (r) { return evs[str(r['Event Key'])]; });
        else if (table === 'Event Files') rows = rows.filter(function (r) { return evs[str(r['Event Key'])] || (!str(r['Event Key']) && str(r['School Year']) === year); });  // 2.38.0 (1081): this year's events' files; 2.46.0: and this year's ads on their sponsors
        else if (table === 'Students' || table === 'Skills') rows = rows.filter(function (r) { var s = table === 'Students' ? r : null; return active[str(r['Student Key'])] || (s ? str(s.Status) !== 'Graduated' : true); });
        else if (table === 'Applicants') rows = rows.filter(function (r) { return str(r['School Year']) === year; });
        else rows = rows.filter(function (r) { return !('School Year' in r) || str(r['School Year']) === year; });
        var drop = (DATA_NEVER[table] || []).concat(o.private ? [] : (DATA_PRIVATE[table] || []));
        cols = cols.filter(function (c) { return drop.indexOf(c) < 0; });
        out.push({ tab: table, table: table, part: p[1], headers: cols, rows: rows.map(function (r) { return cols.map(function (c) { return sheetCell(r[c]); }); }) });
      });
    });
    return out;
  }
  function dataFileName(S, year, now, priv, monthly) {
    return ((str((S || {})['Program Name']) || 'PiRaiders') + ' data ' + str(year) + ' ' + str(now).replace('T', ' ').slice(0, 16).replace(/:/, '') + (priv ? ' (private)' : '') + (monthly ? ' (monthly backup)' : '')).replace(/[\\\/:*?"<>|]/g, '-');
  }

  /* ---- Q-026 (his Keep on all 7, Dec 1, 2026): the monthly backup. On the 1st of each month, overnight (1 to 5 AM), the hourly job
   * makes the same file as Export data (every part, this school year, no private details) by itself; the newest 12 are kept, older
   * ones go to the Drive trash. Settings › General › Backup and move shows the last one and an On/Off switch; a failure is one
   * To-do line until the next one works. The To-do's old monthly "Back up your data" is gone. */
  var MONTHLY_BACKUP_KEYS = { on: 'Monthly Backup', last: 'Monthly Backup Last', files: 'Monthly Backup Files', problem: 'Monthly Backup Problem' };
  var MONTHLY_BACKUP_KEEP = 12;
  /** S: the Settings map. → { on, last: { at, name } | null, files: [Drive ids, newest first], problem: { day, why } | null }. */
  function monthlyBackupOptions(S) {
    S = S || {};
    var K = MONTHLY_BACKUP_KEYS, on = str(S[K.on]).toUpperCase(), last = str(S[K.last]), prob = str(S[K.problem]), bar = last.indexOf('|'), pb = prob.indexOf('|');
    return {
      on: on !== 'FALSE' && on !== 'NO' && on !== 'OFF',
      last: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(last) ? { at: last.slice(0, 16), name: bar > 0 ? last.slice(bar + 1).replace(/\|shared$/, '') : '', shared: /\|shared$/.test(last) } : null,  // a file name never holds | (dataFileName)
      files: str(S[K.files]).split(',').map(function (x) { return x.trim(); }).filter(Boolean),
      problem: /^\d{4}-\d{2}-\d{2}\|/.test(prob) ? { day: prob.slice(0, 10), why: prob.slice(pb + 1) } : null
    };
  }
  /** Is a monthly backup due now ('YYYY-MM-DDTHH:MM…', the Sheet's time zone)? Switched on, between 1 and 5 AM, none made this month yet.
   * A failed night tries again the next hour, and the next night, until one is made. */
  function monthlyBackupDue(S, now) {
    var o = monthlyBackupOptions(S), hour = Number(str(now).slice(11, 13));
    if (!o.on || !/^\d{4}-\d{2}-\d{2}T\d{2}/.test(str(now)) || hour < 1 || hour > 5) return false;
    return !o.last || o.last.at.slice(0, 7) !== str(now).slice(0, 7);
  }
  /** After a new backup (id): the list to keep, newest first, and the ones to put in the Drive trash. */
  function monthlyBackupKeep(files, id, keep) {
    var all = [str(id)].concat((files || []).map(str).filter(function (x) { return x && x !== str(id); }));
    keep = keep || MONTHLY_BACKUP_KEEP;
    return { files: all.slice(0, keep), trash: all.slice(keep) };
  }

  /* ---- Import data… (R-15 Past years' data, 2.29.0, decisions 865–897) */
  var OLD_TAG = 'Imported from old data';
  /** A row brought in by Import data from old sheets (869): its Notes (or an answer's Source Form, a score's Note) carry the tag, or an
   * old equipment answer's Response ID starts OLD-. The app stays quiet about what such a row can't have (870). */
  function isOld(r) {
    r = r || {};
    return [r.Notes, r['Source Form'], r.Note].some(function (v) { return str(v).indexOf(OLD_TAG) >= 0; }) || /^OLD-/.test(str(r['Response ID']));
  }
  /* The tables Import data reads, in the order they're matched (a crew needs its shift, a shift its event). */
  var DATA_TABLES = ['School Years', 'Event Types', 'Students', 'Events', 'Shifts', 'Assignments', 'Work Log', 'Attendance', 'Availability', 'Signups', 'Equipment', 'Applicants', 'Hiring Scores', 'Sponsors', 'Contacts'];  // 2.46.0: a sponsor before the contacts that name it
  var DATA_NOUN = { 'School Years': ['school year', 'school years'], 'Event Types': ['event type', 'event types'], Students: ['student', 'students'], Events: ['event', 'events'],
    Shifts: ['shift', 'shifts'], Assignments: ['crew spot', 'crew spots'], 'Work Log': ['shared position', 'shared positions'], Attendance: ['attendance mark', 'attendance marks'], Availability: ['availability answer', 'availability answers'],
    Signups: ['sign-up', 'sign-ups'], Equipment: ['equipment answer', 'equipment answers'], Applicants: ['applicant', 'applicants'], 'Hiring Scores': ['interview score', 'interview scores'], Contacts: ['contact', 'contacts'], Sponsors: ['sponsor', 'sponsors'] };
  var DATA_GLOBAL = ['School Years', 'Event Types', 'Students', 'Contacts', 'Sponsors'];  // 2.46.0: Sponsors too  // one part for every year (2.40.0: Contacts too)
  var LAST_IMPORT_KEY = 'Last Data Import';
  // Rows that hang off another row: [parent table, which part of the row's key is the parent's key].
  var DATA_PARENT = { 'Work Log': ['Shifts', 0], Attendance: ['Shifts', 0], Availability: ['Shifts', 1], 'Hiring Scores': ['Applicants', 0], 'Crew Templates': ['Event Types', 0] };
  /** 2.29.0 QA: on Undo import, rows on a removed event or shift go too, even ones added after the import. */
  var DATA_CASCADE = { Shifts: ['Events', 'Event Key'], Assignments: ['Shifts', 'Shift Key'], Signups: ['Events', 'Event Key'], 'Event Files': ['Events', 'Event Key'] };  // 2.38.0 bug-check: a file added later on an imported event goes with it
  function dataNoun(table, n) { var w = DATA_NOUN[table] || [table, table]; return plural(n, w[0], w[1]); }
  /** A data file's tabs ({tab: [[header…], [cells…]]}) as rows, only for the tables above and only their Sheet columns (cols = {table: [header]}).
   * Private columns (DATA_PRIVATE) and an applicant's edit link are never read, whatever the file holds. Returns { tables, dropped, about, kind }. */
  function dataFileRows(grids, cols) {
    var out = { tables: {}, dropped: {}, about: {}, kind: '' };
    Object.keys(grids || {}).forEach(function (tab) {
      var g = grids[tab] || [], head = (g[0] || []).map(function (h) { return str(h); });
      if (norm(tab) === 'about') { g.slice(1).forEach(function (r) { if (str(r[0])) out.about[str(r[0])] = str(r[1]); }); return; }
      var table = DATA_TABLES.filter(function (t) { return norm(t) === norm(tab); })[0]; if (!table) return;
      var allowed = (cols && cols[table]) || null, never = (DATA_PRIVATE[table] || []).concat(DATA_NEVER[table] || []);
      var take = head.map(function (h) { return h && (!allowed || allowed.indexOf(h) >= 0) && never.indexOf(h) < 0 ? h : ''; });
      var drop = head.filter(function (h, i) { return h && !take[i]; }); if (drop.length) out.dropped[table] = drop;
      out.tables[table] = g.slice(1).filter(function (r) { return (r || []).some(function (c) { return str(c) !== ''; }); }).map(function (r) {
        var o = {}; take.forEach(function (h, i) { if (h) o[h] = r[i] === undefined || r[i] === null ? '' : typeof r[i] === 'string' ? r[i].replace(/^'(?=[=+\-@])/, '') : r[i]; }); return o;
      });
    });
    out.kind = out.about.Kind || '';
    return out;
  }
  /** Import data's plan (865–868): every row of the file matched to what the Sheet already has, by what the row is, never by its key.
   * A match fills only blank fields (never Notes, Status or a stage); a new row gets a new key and its links point at the matched or new rows;
   * nothing is ever deleted. Rows it can't place are left out with the reason. db = the whole Sheet (the server reads it).
   * Returns { parts: [{id, year, table, add, fill, same, unsure}], unsure: [{year, table, label, why}], add: {table: [{part, row, deps}]}, fill: [...] }. */
  function dataImportPlan(db, file, o) {
    o = o || {}; var now = str(o.now), T = (file && file.tables) || {};
    // Q-093 bug-check: an older file's Board only type and the rows naming it come in as Unstaffed (on a copy; the file is left as it is).
    if ((T['Event Types'] || []).some(function (t) { return str(t['Event Type']) === OLD_BOARD_MODE || str(t['Staffing Mode']) === OLD_BOARD_MODE; })) { T = JSON.parse(JSON.stringify(T)); unstaffedRename(T); }
    var plan = { parts: [], unsure: [], add: {}, fill: [], map: {} }, parts = {}, used = {}, map = plan.map;
    var S = settingsMap(db), active = str(S['Active School Year']);
    var partOf = function (year, table) {
      var y = DATA_GLOBAL.indexOf(table) >= 0 ? '' : str(year), id = (y || 'all') + '|' + table;
      if (!parts[id]) { parts[id] = { id: id, year: y, table: table, add: 0, fill: 0, same: 0, unsure: 0 }; plan.parts.push(parts[id]); }
      return parts[id];
    };
    var held = keysHeld(db);  // B-15: never a key a To-do tick or the last import still names
    var newKey = function (table) { used[table] = used[table] || (held[table] || []).slice(); var k = nextKey(table, db[table] || [], used[table]); used[table].push(k); return k; };
    var setMap = function (t, fk, rk) { (map[t] = map[t] || {})[str(fk)] = rk; };
    var mapOf = function (t, fk) { return map[t] && Object.prototype.hasOwnProperty.call(map[t], str(fk)) ? map[t][str(fk)] : undefined; };
    var isNew = {}, markNew = function (t, k) { isNew[t + '|' + k] = 1; };
    var unsure = function (year, table, label, why) { partOf(year, table).unsure++; plan.unsure.push({ year: DATA_GLOBAL.indexOf(table) >= 0 ? '' : str(year), table: table, label: label, why: why }); };
    var add = function (year, table, row, deps) { var p = partOf(year, table); (plan.add[table] = plan.add[table] || []).push({ part: p.id, row: row, deps: (deps || []).filter(function (d) { return isNew[d]; }) }); p.add++; };
    var fillIn = function (year, table, cur, row, fields, deps) {
      var f = {}, p = partOf(year, table);
      fields.forEach(function (k) { if (k in row && str(cur[k]) === '' && str(row[k]) !== '') f[k] = row[k]; });
      if (Object.keys(f).length) { plan.fill.push({ part: p.id, table: table, key: rowKey(table, cur), fields: f, deps: (deps || []).filter(function (d) { return isNew[d]; }) }); p.fill++; } else p.same++;
    };
    // 2.29.0 QA: a key the file doesn't explain (its own tab has no such row) is never taken as this Sheet's key; only a file without that tab may name this Sheet's rows.
    var hasTab = function (tb) { return Object.prototype.hasOwnProperty.call(T, tb) && rows(tb).length > 0; };
    var fold = function (v) { v = norm(v); try { v = v.normalize('NFD'); } catch (e) { /* old engines */ } return v.replace(/[̀-ͯ]/g, '').replace(/['’‘`.]/g, ''); };
    var rows = function (t) { return (T[t] || []).filter(function (r) { return r && typeof r === 'object'; }); };

    /* School Years: a new one is Closed when it ended before the active year, else Planning (never Active by an import). */
    rows('School Years').forEach(function (r) {
      var y = str(r['School Year']); if (!/^\d{4}-\d{4}$/.test(y)) { unsure('', 'School Years', y || '(blank)', 'not a school year like 2024-2025'); return; }
      var cur = (db['School Years'] || []).filter(function (x) { return str(x['School Year']) === y; })[0];
      if (cur) { fillIn('', 'School Years', cur, r, ['Season Start Year', 'First Day', 'Last Day']); return; }
      add('', 'School Years', Object.assign({}, r, { Status: active && y < active ? 'Closed' : 'Planning', 'Closed At': '', 'Archive URL': '' }));
    });
    /* Event types: a missing one is added (with crew templates that include no position); yours are never changed. */
    var types = {}; (db['Event Types'] || []).forEach(function (t) { types[norm(t['Event Type'])] = { name: str(t['Event Type']), independent: str(t['Staffing Mode']) === 'Independent', opponent: bool(t['Has Opponent']) || hasOpponentValue(str(t['Event Type'])) }; });
    rows('Event Types').forEach(function (r) {
      var n = str(r['Event Type']); if (!n) return;
      if (types[norm(n)]) { partOf('', 'Event Types').same++; return; }
      var mode = unstaffedMode(r['Staffing Mode']) ? BOARD_MODE : ['Roles', 'Everyone', 'Independent'].indexOf(str(r['Staffing Mode'])) >= 0 ? str(r['Staffing Mode']) : 'Roles';  // Q-093: the old Board only reads as Unstaffed
      var row = Object.assign({ 'Default Timing': mode === 'Independent' ? 'Event times' : 'Standard', 'Availability Form': 'Auto', 'Low Stakes': 'No' }, r, { 'Staffing Mode': mode });
      types[norm(n)] = { name: n, independent: mode === 'Independent', opponent: bool(r['Has Opponent']) };
      add('', 'Event Types', row); markNew('Event Types', n);
      (db.Roles || []).forEach(function (ro) { add('', 'Crew Templates', { 'Event Type': n, 'Role Key': str(ro['Role Key']), Included: false }, ['Event Types|' + n]); });
    });
    var typeName = function (t) { var x = types[norm(t)]; return x ? x.name : ''; };
    /* Students: school email, then first + last + class, then first + last initial + class (the app often keeps an initial), then a full name only one student has. */
    var studs = (db.Students || []).slice(), byEmail = {}, byName = {}, names = studs.map(function (s) { return norm(s['Scheduling Name']); });
    var indexStudent = function (s) {
      var e = str(s['Student Email']).toLowerCase(); if (e && !byEmail[e]) byEmail[e] = s;
      var f = [fold(s['First Name']), fold(s['Scheduling Name'])].filter(Boolean), l = fold(s['Last Name']), g = str(s['Graduation Year']);
      f.forEach(function (fn, i) { if (i && fn === f[0]) return; [fn + '|' + l + '|' + g, fn + '|' + l, l.length === 1 ? fn + '|' + l + '|' + g + '|i' : ''].forEach(function (k) { if (k) (byName[k] = byName[k] || []).push(s); }); });
    };
    studs.forEach(indexStudent);
    var one = function (l) { l = (l || []).filter(function (x, i, a) { return a.indexOf(x) === i; }); return l.length === 1 ? l[0] : l.length > 1 ? 'many' : null; };
    rows('Students').forEach(function (r) {
      var fk = str(r['Student Key']), email = str(r['Student Email']).toLowerCase(), f = fold(r['First Name'] || r['Scheduling Name']), l = fold(r['Last Name']), g = str(r['Graduation Year']);
      var label = (str(r['First Name']) || str(r['Scheduling Name'])) + (str(r['Last Name']) ? ' ' + str(r['Last Name']).charAt(0) + '.' : '') + (g ? ', class of ' + g : '');
      var s = email ? byEmail[email] : null;
      var fAlt = fold(r['Scheduling Name']);  // 2.30.0 (R-36): the old sheets' first name may differ from the app's (Hoang, called Lam): the scheduling name is tried too
      if (!s && f) {
        var tries = [];
        [f, fAlt].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).forEach(function (fn) { tries.push(g ? fn + '|' + l + '|' + g : '', g && l ? fn + '|' + l.charAt(0) + '|' + g + '|i' : '', l ? fn + '|' + l : '', !l && !g ? fn + '|' : ''); });
        tries = tries.filter(Boolean);  // 2.29.0 QA: a first name alone matches a student with no last name
        for (var i = 0; i < tries.length && !s; i++) { var hit = one(byName[tries[i]]); if (hit === 'many') { unsure('', 'Students', label, 'two students match'); setMap('Students', fk, null); return; } if (hit) s = hit; }
        if (s && email && str(s['Student Email']) && str(s['Student Email']).toLowerCase() !== email) { unsure('', 'Students', label, 'same name as ' + str(s['Scheduling Name']) + ' but another school email'); setMap('Students', fk, null); return; }
        if (s && g && str(s['Graduation Year']) && str(s['Graduation Year']) !== g) { unsure('', 'Students', label, 'same name as ' + str(s['Scheduling Name']) + ' but class of ' + str(s['Graduation Year'])); setMap('Students', fk, null); return; }  // 2.32.0 bug-check: another class is another person
      }
      if (s) { setMap('Students', fk, str(s['Student Key'])); fillIn('', 'Students', s, r, ['First Name', 'Last Name', 'School', 'Graduation Year', 'First Season Year', 'Student Email']); return; }
      if (!f) { unsure('', 'Students', fk || '(no name)', 'no name'); setMap('Students', fk, null); return; }
      var nm = str(r['Scheduling Name']) || str(r['First Name']), base;
      if (names.indexOf(norm(nm)) >= 0 && str(r['Last Name'])) nm = nm + ' ' + str(r['Last Name']).charAt(0) + '.';
      base = nm; for (var n = 2; names.indexOf(norm(nm)) >= 0; n++) nm = base + ' ' + n;
      names.push(norm(nm));
      var key = newKey('Students'), st = ['Active', 'Incoming', 'Inactive', 'Graduated'].indexOf(str(r.Status)) >= 0 && str(r.Status) !== 'Active' && str(r.Status) !== 'Incoming' ? str(r.Status) : (num(g) && num(g) <= +active.slice(0, 4) ? 'Graduated' : 'Inactive');
      var row = Object.assign({ 'Doubles OK': 'Ask', 'Monthly Hours Cap': '' }, r, { 'Student Key': key, 'Scheduling Name': nm, Status: st, 'Updated At': now });
      DATA_PRIVATE.Students.forEach(function (c) { delete row[c]; });
      setMap('Students', fk, key); markNew('Students', key); indexStudent(row); add('', 'Students', row);
    });
    var stuOf = function (fk) { var k = mapOf('Students', fk); return k === undefined ? (!hasTab('Students') && studs.some(function (s) { return str(s['Student Key']) === str(fk); }) ? str(fk) : null) : k; };
    /* Events: same school year, date, type and school, and the same opponent (or name). A new game must pass the no-away, no-JV rule (685). */
    var MT = { types: {} }; Object.keys(types).forEach(function (k) { MT.types[types[k].name] = types[k]; }); MT.venues = db.Venues || []; MT.db = db;
    var evIdx = {}; (db.Events || []).forEach(function (e) { var k = str(e['School Year']) + '|' + str(e['Event Date']); (evIdx[k] = evIdx[k] || []).push(e); });
    rows('Events').forEach(function (r) {
      var fk = str(r['Event Key']), y = str(r['School Year']), d = str(r['Event Date']).slice(0, 10), ty = typeName(r['Event Type']);
      var label = (d ? fmtDate(d) + ' ' : '') + str(r['Event Name']);
      if (!isDate(d) || !/^\d{4}-\d{4}$/.test(y)) { unsure(y, 'Events', label, 'no date or school year'); setMap('Events', fk, null); return; }
      if (!ty) { unsure(y, 'Events', label, 'its event type (' + str(r['Event Type']) + ') isn’t in Settings › Crews › Event types and isn’t in the file'); setMap('Events', fk, null); return; }
      var cands = (evIdx[y + '|' + d] || []).filter(function (e) { return norm(e['Event Type']) === norm(ty) && norm(e['Home School']) === norm(r['Home School']); });
      var hit = cands.filter(function (e) { return (str(r['Away School']) && sameOpponent(e['Away School'], r['Away School'])) || norm(e['Event Name']) === norm(r['Event Name']); });
      // One event of that type that day on each side, no opponent, and names that share a word (or one is blank): the same event (2.29.0 QA: never two different ones).
      var common = norm(ty + ' ' + str(r['Home School']) + ' high school varsity game home').split(/[^a-z0-9]+/);  // 2.32.0 bug-check: "High Football vs Rowlett" and "High Football vs Garland" share only these
      var words = function (n) { return norm(n).split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3 && common.indexOf(w) < 0; }); };
      var share = function (a, b) { var wa = words(a), wb = words(b); return !wa.length || !wb.length || wa.some(function (w) { return wb.indexOf(w) >= 0; }); };
      var fileSame = rows('Events').filter(function (x) { return str(x['School Year']) === y && str(x['Event Date']).slice(0, 10) === d && norm(typeName(x['Event Type'])) === norm(ty) && norm(x['Home School']) === norm(r['Home School']); }).length;
      if (!hit.length && cands.length === 1 && fileSame === 1 && !str(r['Away School']) && !str(cands[0]['Away School']) && share(cands[0]['Event Name'], r['Event Name'])) hit = cands;
      if (hit.length > 1) { unsure(y, 'Events', label, 'more than one event matches'); setMap('Events', fk, null); return; }
      if (hit.length) { setMap('Events', fk, str(hit[0]['Event Key'])); fillIn(y, 'Events', hit[0], r, ['Event Start', 'Event End', 'Venue']); return; }
      var why = notOurGame({ name: str(r['Event Name']), away: str(r['Away School']), type: ty }, MT);
      if (why) { unsure(y, 'Events', label, 'it reads as ' + why); setMap('Events', fk, null); return; }
      var key = newKey('Events'), row = Object.assign({}, r, { 'Event Key': key, 'Event Type': ty, 'Created At': now, 'Updated At': now, 'Footage Folder ID': '', 'Calendar ID': str(r['Calendar ID']) });
      setMap('Events', fk, key); markNew('Events', key); add(y, 'Events', row, ['Event Types|' + ty]);
      (evIdx[y + '|' + d] = evIdx[y + '|' + d] || []).push(row);
    });
    var eventOf = function (fk) { var k = mapOf('Events', fk); return k === undefined ? (!hasTab('Events') && (db.Events || []).some(function (e) { return str(e['Event Key']) === str(fk); }) ? str(fk) : null) : k; };
    var evYear = {}; (db.Events || []).forEach(function (e) { evYear[str(e['Event Key'])] = str(e['School Year']); }); (plan.add.Events || []).forEach(function (a) { evYear[a.row['Event Key']] = a.row['School Year']; });
    /* Shifts: within the event, by name; an event with one shift on each side is the same shift. */
    var shIdx = {}; (db.Shifts || []).forEach(function (x) { (shIdx[str(x['Event Key'])] = shIdx[str(x['Event Key'])] || []).push(x); });
    var fileShifts = {}; rows('Shifts').forEach(function (r) { (fileShifts[str(r['Event Key'])] = fileShifts[str(r['Event Key'])] || []).push(r); });
    rows('Shifts').forEach(function (r) {
      var fk = str(r['Shift Key']), ek = eventOf(r['Event Key']), y = ek ? evYear[ek] : '';
      if (!ek) { unsure(y, 'Shifts', str(r['Shift Name']), 'its event was left out'); setMap('Shifts', fk, null); return; }
      var mine = shIdx[ek] || [], hit = mine.filter(function (x) { return norm(x['Shift Name']) === norm(r['Shift Name']); });
      if (!hit.length && mine.length === 1 && (fileShifts[str(r['Event Key'])] || []).length === 1) hit = mine;
      if (hit.length) { setMap('Shifts', fk, str(hit[0]['Shift Key'])); partOf(y, 'Shifts').same++; return; }
      var key = newKey('Shifts'), row = Object.assign({}, r, { 'Shift Key': key, 'Event Key': ek, 'Created At': now, 'Updated At': now });
      setMap('Shifts', fk, key); markNew('Shifts', key); add(y, 'Shifts', row, ['Events|' + ek]);
      (shIdx[ek] = shIdx[ek] || []).push(row);
    });
    var shiftOf = function (fk) { var k = mapOf('Shifts', fk); return k === undefined ? (!hasTab('Shifts') && (db.Shifts || []).some(function (x) { return str(x['Shift Key']) === str(fk); }) ? str(fk) : null) : k; };
    var shEvent = {}; Object.keys(shIdx).forEach(function (ek) { shIdx[ek].forEach(function (s) { shEvent[str(s['Shift Key'])] = ek; }); });
    var yearOfShift = function (sk) { return evYear[shEvent[sk]] || ''; };
    var nameOf = function (sk) { var s = studs.filter(function (x) { return str(x['Student Key']) === sk; })[0] || ((plan.add.Students || []).filter(function (a) { return a.row['Student Key'] === sk; })[0] || {}).row; return s ? str(s['Scheduling Name']) : sk; };
    /* Crews: a student already on that shift (any position) is the same crew spot. */
    var crewOn = {}; (db.Assignments || []).forEach(function (a) { crewOn[str(a['Shift Key']) + '|' + str(a['Student Key'])] = 1; });
    var roles = {}; (db.Roles || []).forEach(function (ro) { roles[str(ro['Role Key'])] = 1; });
    rows('Assignments').forEach(function (r) {
      var sk = shiftOf(r['Shift Key']), st = stuOf(r['Student Key']), y = sk ? yearOfShift(sk) : str(r['School Year']);
      var label = str(r['Role Key']) + ' on ' + str(r['Shift Key']);
      if (!sk) { unsure(y, 'Assignments', label, 'its shift was left out'); return; }
      if (!st) { unsure(y, 'Assignments', label, 'its student was left out'); return; }
      if (!roles[str(r['Role Key'])]) { unsure(y, 'Assignments', nameOf(st) + ' as ' + str(r['Role Key']), 'no such position in Settings › Crews › Roles'); return; }
      if (crewOn[sk + '|' + st]) { partOf(y, 'Assignments').same++; return; }
      crewOn[sk + '|' + st] = 1;
      add(y, 'Assignments', Object.assign({}, r, { 'Assignment Key': newKey('Assignments'), 'School Year': y, 'Shift Key': sk, 'Student Key': st, 'Student Name': nameOf(st), 'Created At': now, 'Updated At': now }), ['Shifts|' + sk, 'Students|' + st]);
    });
    /* Work Log (a second student in a shared position): one per shift, student, position and kind. */
    var logOn = {}; (db['Work Log'] || []).forEach(function (w) { logOn[rowKey('Work Log', w)] = 1; });
    rows('Work Log').forEach(function (r) {
      var sk = shiftOf(r['Shift Key']), st = stuOf(r['Student Key']), y = sk ? yearOfShift(sk) : str(r['School Year']);
      if (!sk || !st) { unsure(y, 'Work Log', str(r['Role Key']) + ' on ' + str(r['Shift Key']), !sk ? 'its shift was left out' : 'its student was left out'); return; }
      if (!roles[str(r['Role Key'])]) { unsure(y, 'Work Log', nameOf(st) + ' as ' + str(r['Role Key']), 'no such position in Settings › Crews › Roles'); return; }
      var row = Object.assign({}, r, { 'Shift Key': sk, 'Student Key': st, 'School Year': y, Kind: str(r.Kind) || 'Worked', 'Recorded At': str(r['Recorded At']) || now }), k = rowKey('Work Log', row);
      if (logOn[k]) { partOf(y, 'Work Log').same++; return; } logOn[k] = 1;
      add(y, 'Work Log', row, ['Shifts|' + sk, 'Students|' + st]);
    });
    /* Attendance and availability answers: one per shift and student. */
    var attOn = {}; (db.Attendance || []).forEach(function (a) { attOn[str(a['Shift Key']) + '|' + str(a['Student Key'])] = a; });
    rows('Attendance').forEach(function (r) {
      var sk = shiftOf(r['Shift Key']), st = stuOf(r['Student Key']), y = sk ? yearOfShift(sk) : str(r['School Year']);
      if (!sk || !st) { unsure(y, 'Attendance', str(r.Status) + ' on ' + str(r['Shift Key']), !sk ? 'its shift was left out' : 'its student was left out'); return; }
      var cur = attOn[sk + '|' + st]; if (cur) { fillIn(y, 'Attendance', cur, r, ['Status', 'Check In', 'Check Out', 'Hours Credited']); return; }
      var row = Object.assign({}, r, { 'Shift Key': sk, 'Student Key': st, 'School Year': y, 'Recorded At': str(r['Recorded At']) || now }); attOn[sk + '|' + st] = row;
      add(y, 'Attendance', row, ['Shifts|' + sk, 'Students|' + st]);
    });
    var ansOn = {}; (db.Availability || []).forEach(function (a) { ansOn[str(a['Student Key']) + '|' + str(a['Shift Key'])] = 1; });
    rows('Availability').forEach(function (r) {
      var sk = shiftOf(r['Shift Key']), st = stuOf(r['Student Key']), y = sk ? yearOfShift(sk) : str(r['School Year']);
      if (!sk || !st) { unsure(y, 'Availability', str(r.Answer) + ' on ' + str(r['Shift Key']), !sk ? 'its shift was left out' : 'its student was left out'); return; }
      if (ansOn[st + '|' + sk]) { partOf(y, 'Availability').same++; return; } ansOn[st + '|' + sk] = 1;
      add(y, 'Availability', Object.assign({}, r, { 'Student Key': st, 'Shift Key': sk, 'School Year': y, Email: '' }), ['Shifts|' + sk, 'Students|' + st]);
    });
    /* Sign-ups: one per game and student. */
    var suOn = {}; (db.Signups || []).forEach(function (s) { suOn[str(s['Event Key']) + '|' + str(s['Student Key'])] = str(s['Signup Key']); });
    rows('Signups').forEach(function (r) {
      var fk = str(r['Signup Key']), ek = eventOf(r['Event Key']), st = stuOf(r['Student Key']), y = ek ? evYear[ek] : str(r['School Year']);
      if (!ek || !st) { var nw = str(r.Name).replace(/\S+@\S+/g, '').trim().split(/\s+/); unsure(y, 'Signups', nw[0] + (nw.length > 1 ? ' ' + nw[nw.length - 1].charAt(0) + '.' : ''), !ek ? 'its game was left out' : 'its student was left out'); setMap('Signups', fk, null); return; }  // 2.29.0 QA: first name + initial
      if (suOn[ek + '|' + st]) { setMap('Signups', fk, suOn[ek + '|' + st]); partOf(y, 'Signups').same++; return; }
      var key = newKey('Signups'); suOn[ek + '|' + st] = key; setMap('Signups', fk, key); markNew('Signups', key);
      add(y, 'Signups', Object.assign({}, r, { 'Signup Key': key, 'Event Key': ek, 'Student Key': st, 'School Year': y }), ['Events|' + ek, 'Students|' + st]);
    });
    (plan.add.Signups || []).forEach(function (a) { var rp = str(a.row.Replaces); if (rp) a.row.Replaces = mapOf('Signups', rp) || ''; });  // a new target that isn't brought in is blanked when applied
    /* Equipment answers: one per form response. */
    var eqOn = {}; (db.Equipment || []).forEach(function (e) { if (str(e['Response ID'])) eqOn[str(e['Response ID'])] = 1; });
    rows('Equipment').forEach(function (r) {
      var rid = str(r['Response ID']), y = str(r['School Year']), st = str(r['Student Key']) ? stuOf(r['Student Key']) : '';
      var label = str(r.Action) + ' ' + str(r['Submitted At']).slice(0, 10);
      if (!/^\d{4}-\d{4}$/.test(y)) { unsure('', 'Equipment', label, 'no school year'); return; }  // 2.29.0 QA
      if (!rid) { unsure(y, 'Equipment', label, 'no Response ID'); return; }
      if (eqOn[rid]) { partOf(y, 'Equipment').same++; return; } eqOn[rid] = 1;
      var games = str(r.Games).split(/\s*,\s*/).filter(Boolean).map(eventOf).filter(Boolean);
      add(y, 'Equipment', Object.assign({}, r, { 'Record Key': newKey('Equipment'), 'Student Key': st || '', Games: games.join(', '), Email: '' }),  // 2.29.0 QA: no address from a file
        games.map(function (k) { return 'Events|' + k; }).concat(st ? ['Students|' + st] : []));
    });
    /* Applicants: same hiring year, school email, then first + last + class. Scores: one per applicant and criterion. */
    var apIdx = {}; (db.Applicants || []).forEach(function (a) { var y = str(a['School Year']); [str(a['School Email']).toLowerCase(), fold(a['First Name']) + '|' + fold(a['Last Name']) + '|' + str(a['Graduation Year'])].forEach(function (k) { if (k && k !== '||') apIdx[y + '|' + k] = a; }); });
    rows('Applicants').forEach(function (r) {
      var fk = str(r['Applicant Key']), y = str(r['School Year']), email = str(r['School Email']).toLowerCase();
      var label = shortName(r['First Name'], r['Last Name']) + (str(r['Hiring For']) ? ' (for ' + str(r['Hiring For']) + ')' : '');
      if (!/^\d{4}-\d{4}$/.test(y)) { unsure(y, 'Applicants', label, 'no school year'); setMap('Applicants', fk, null); return; }
      var cur = (email && apIdx[y + '|' + email]) || apIdx[y + '|' + fold(r['First Name']) + '|' + fold(r['Last Name']) + '|' + str(r['Graduation Year'])];
      if (cur) {  // 2.29.0 QA: the file's Student Key goes through the same student matching (never the file's raw key)
        var sk2 = str(r['Student Key']) ? stuOf(r['Student Key']) : '';
        setMap('Applicants', fk, str(cur['Applicant Key'])); fillIn(y, 'Applicants', cur, Object.assign({}, r, { 'Student Key': sk2 || '' }), ['Applied At', 'Preferred Name', 'School', 'Graduation Year', 'Student Key'], sk2 ? ['Students|' + sk2] : []); return;
      }
      var st = str(r['Student Key']) ? stuOf(r['Student Key']) : '';
      if (str(r['Student Key']) && !st) { unsure(y, 'Applicants', label, 'its student was left out'); setMap('Applicants', fk, null); return; }
      var key = newKey('Applicants'), row = Object.assign({}, r, { 'Applicant Key': key, 'Student Key': st || '', 'Updated At': now });
      if (HIRING_STAGES.indexOf(str(row.Stage)) < 0) row.Stage = 'Not selected';
      DATA_PRIVATE.Applicants.concat(DATA_NEVER.Applicants).forEach(function (c) { delete row[c]; });
      setMap('Applicants', fk, key); markNew('Applicants', key); apIdx[y + '|' + (email || fk)] = row;
      add(y, 'Applicants', row, st ? ['Students|' + st] : []);
    });
    var scOn = {}; (db['Hiring Scores'] || []).forEach(function (s) { scOn[str(s['Applicant Key']) + '|' + norm(s.Criterion)] = 1; });
    var apYear = {}; (db.Applicants || []).forEach(function (a) { apYear[str(a['Applicant Key'])] = str(a['School Year']); }); (plan.add.Applicants || []).forEach(function (a) { apYear[a.row['Applicant Key']] = a.row['School Year']; });
    rows('Hiring Scores').forEach(function (r) {
      var ak = mapOf('Applicants', r['Applicant Key']); if (ak === undefined) ak = !hasTab('Applicants') && (db.Applicants || []).some(function (a) { return str(a['Applicant Key']) === str(r['Applicant Key']); }) ? str(r['Applicant Key']) : null;
      var y = ak ? apYear[ak] : str(r['School Year']);
      if (!ak) { unsure(y, 'Hiring Scores', str(r.Criterion), 'its applicant was left out'); return; }
      if (scOn[ak + '|' + norm(r.Criterion)]) { partOf(y, 'Hiring Scores').same++; return; } scOn[ak + '|' + norm(r.Criterion)] = 1;
      add(y, 'Hiring Scores', Object.assign({}, r, { 'Applicant Key': ak, 'School Year': y, 'Updated At': now }), ['Applicants|' + ak]);
    });
    /* 2.46.0 (R-56, 1346): Sponsors by name; a match fills blanks only. */
    var spRows = (db.Sponsors || []).slice();
    rows('Sponsors').forEach(function (r0) {
      var nm = cleanText(r0.Name); if (!nm) return;
      if (str(r0.Active) === '') { r0 = Object.assign({}, r0); delete r0.Active; }  // bug-check: a blank tick = not given (Active)
      var cur = spRows.filter(function (x) { return norm(x.Name) === norm(nm); })[0];
      if (cur) { fillIn('', 'Sponsors', cur, r0, ['Kind', 'School', 'Event Types', 'Season From', 'Season To', 'When', 'Plays On', 'Notes']); return; }
      var row = Object.assign({ Kind: 'Sponsor', Active: true }, r0, { Name: nm, 'Sponsor Key': newKey('Sponsors'), 'Updated At': now });
      spRows.push(row); add('', 'Sponsors', row);
    });
    /* 2.40.0 (R-52, 1186): Contacts by email, then name + school; a match fills blanks only. A student's school email is never a contact. */
    var ctRows = (db.Contacts || []).slice(), ctKnown = contactKnownPeople(db), ctTaken = {};
    rows('Contacts').forEach(function (r0) {
      var r = {}; Object.keys(r0).forEach(function (k) { if (!(['Dates', 'Files', 'Active', 'Check Each Year'].indexOf(k) >= 0 && str(r0[k]) === '')) r[k] = r0[k]; });  // a blank tick = not given
      if (r.Email) r.Email = str(r.Email).toLowerCase();
      var nm = str(r.Name), em = str(r.Email); if (!nm && !em) return;
      if (contactIsStudent(r0, S, ctKnown)) { unsure('', 'Contacts', nm || '(no name)', 'a student, not staff'); return; }  // verification round: known students too
      var cur = contactMatch(ctRows, r, ctTaken); if (cur) ctTaken[str(cur['Contact Key'])] = 1;
      if (cur) { fillIn('', 'Contacts', cur, r, ['Title', 'School', 'Email', 'Work Phone', 'Event Type', 'Events', 'Source']); return; }
      var row = Object.assign({ Dates: true, Files: true, Active: true }, r, { 'Contact Key': newKey('Contacts'), 'Updated At': now });
      ctRows.push(row); ctTaken[row['Contact Key']] = 1; add('', 'Contacts', row);
    });
    plan.parts.sort(function (a, b) { return (a.year || '0').localeCompare(b.year || '0') || DATA_TABLES.indexOf(a.table) - DATA_TABLES.indexOf(b.table); });
    plan.parts = plan.parts.filter(function (p) { return p.table !== 'Crew Templates'; });
    plan.years = plan.parts.map(function (p) { return p.year; }).filter(function (y, i, a) { return a.indexOf(y) === i; });
    plan.total = { add: plan.parts.reduce(function (n, p) { return n + p.add; }, 0), fill: plan.fill.length, unsure: plan.unsure.length };
    return plan;
  }
  /** The plan for the page: counts and the unsure list only (never the rows). */
  function dataPlanSummary(plan) {
    return { parts: plan.parts.map(function (p) { return { id: p.id, year: p.year, table: p.table, add: p.add, fill: p.fill, same: p.same, unsure: p.unsure, text: dataPartText(p) }; }),
      unsure: plan.unsure.slice(0, 300), unsureMore: Math.max(0, plan.unsure.length - 300), years: plan.years, total: plan.total };
  }
  function dataPartText(p) {
    var bits = [p.add ? dataNoun(p.table, p.add) + ' to add' : '', p.fill ? plural(p.fill, 'blank') + ' to fill' : '', p.unsure ? p.unsure + ' left out' : ''].filter(Boolean);
    return bits.length ? bits.join(', ') : p.same ? 'already here' : 'nothing';
  }
  /** Apply the ticked parts (picks: {partId: true}) to db, in place. A row whose new parent wasn't brought in stays out too.
   * Returns { added: {table: [keys or composite keys]}, fills: [[table, key, field, value]], counts: {partId: n}, touched: [tables], record } —
   * record is what Undo import needs (Settings › Last Data Import). */
  function dataImportApply(db, plan, picks, o) {
    o = o || {}; picks = picks || {};
    var done = {}, added = {}, fills = [], counts = {}, touched = {};
    DATA_TABLES.concat(['Crew Templates']).forEach(function (t) {
      ((plan.add || {})[t] || []).forEach(function (a) {
        var partId = a.part, partTable = partId.split('|')[1];
        if (!picks[t === 'Crew Templates' ? 'all|Event Types' : partId]) return;
        if (a.deps.some(function (d) { return !done[d]; })) return;
        db[t] = db[t] || []; db[t].push(a.row);
        var k = rowKey(t, a.row); done[t + '|' + k] = 1; (added[t] = added[t] || []).push(k);
        if (t !== 'Crew Templates') counts[partId] = (counts[partId] || 0) + 1;
        touched[t] = 1; void partTable;
      });
    });
    var newSu = {}; ((plan.add || {}).Signups || []).forEach(function (a) { newSu[str(a.row['Signup Key'])] = 1; });
    ((plan.add || {}).Signups || []).forEach(function (a) { var rp = str(a.row.Replaces); if (rp && newSu[rp] && !done['Signups|' + rp]) a.row.Replaces = ''; });  // 2.29.0 QA: never pointing at a sign-up that wasn't brought in
    (plan.fill || []).forEach(function (f) {
      if (!picks[f.part]) return;
      if ((f.deps || []).some(function (d) { return !done[d]; })) return;
      var row = (db[f.table] || []).filter(function (r) { return rowKey(f.table, r) === f.key; })[0]; if (!row) return;
      Object.keys(f.fields).forEach(function (k) { if (str(row[k]) === '') { row[k] = f.fields[k]; fills.push([f.table, f.key, k, f.fields[k]]); touched[f.table] = 1; } });
    });
    var record = { at: str(o.now), file: str(o.file), added: {}, fills: fills };
    // A row that hangs off a row this import added (an answer on a new shift, a score of a new applicant) goes with its parent on Undo, so it isn't listed.
    var gone = {}; Object.keys(added).forEach(function (t) { added[t].forEach(function (k) { gone[t + '|' + k] = 1; }); });
    Object.keys(added).forEach(function (t) {
      var par = DATA_PARENT[t];
      var list = par ? added[t].filter(function (k) { return !gone[par[0] + '|' + k.split('|')[par[1]]]; }) : added[t];
      if (list.length) record.added[t] = KEYS[t] && KEYS[t].length === 1 ? keyRanges(list) : list;
    });
    return { added: added, fills: fills, counts: counts, touched: Object.keys(touched), record: record };
  }
  /** "EV0030–EV0204" ranges for a list of keys like EV0030 (the Undo record stays small). */
  function keyRanges(keys) {
    var out = [], ks = keys.slice().sort(), run = null;
    ks.forEach(function (k) {
      var m = /^([A-Z]+)(\d+)$/.exec(k);
      if (m && run && run.p === m[1] && +m[2] === run.to + 1 && m[2].length === run.w) { run.to = +m[2]; return; }
      if (run) out.push(run.to === run.from ? run.p + pad(run.from, run.w) : run.p + pad(run.from, run.w) + '..' + run.p + pad(run.to, run.w));
      run = m ? { p: m[1], from: +m[2], to: +m[2], w: m[2].length } : null;
      if (!m) out.push(k);
    });
    if (run) out.push(run.to === run.from ? run.p + pad(run.from, run.w) : run.p + pad(run.from, run.w) + '..' + run.p + pad(run.to, run.w));
    return out;
    function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  }
  function keyExpand(list) {
    var out = [];
    (list || []).forEach(function (k) {
      var m = /^([A-Z]+)(\d+)\.\.([A-Z]+)(\d+)$/.exec(str(k));
      if (!m) { out.push(str(k)); return; }
      for (var i = +m[2]; i <= +m[4] && out.length < 100000; i++) { var s = String(i); while (s.length < m[2].length) s = '0' + s; out.push(m[1] + s); }
    });
    return out;
  }
  /** Undo import (897): removes the rows that import added and blanks the fields it filled, when they still hold what it wrote.
   * Rows you changed since are still removed (they came from the file); what you typed into a filled field stays. Returns { removed, touched }. */
  function dataImportUndo(db, record) {
    var removed = {}, touched = {}, gone = {};
    var order = DATA_TABLES.concat(['Crew Templates']).filter(function (t) { return !DATA_PARENT[t]; }).concat(Object.keys(DATA_PARENT)).concat(['Event Files']);
    order.forEach(function (t) {
      var par = DATA_PARENT[t];
      var cas = DATA_CASCADE[t];
      if (cas) {  // 2.29.0 QA: a row you added later on a removed event or shift goes with it (never left pointing at nothing)
        var b1 = (db[t] || []).length;
        db[t] = (db[t] || []).filter(function (r) { if (!gone[cas[0] + '|' + str(r[cas[1]])]) return true; gone[t + '|' + rowKey(t, r)] = 1; return false; });
        if (db[t].length !== b1) { removed[t] = (removed[t] || 0) + b1 - db[t].length; touched[t] = 1; }
      }
      if (t === 'Event Files') {  // 2.46.0 bug-check: an ad added later for a removed sponsor goes too (a later sponsor never inherits it)
        var b2 = (db[t] || []).length;
        db[t] = (db[t] || []).filter(function (r) { return !(str(r['Sponsor Key']) && gone['Sponsors|' + str(r['Sponsor Key'])]); });
        if (db[t].length !== b2) { removed[t] = (removed[t] || 0) + b2 - db[t].length; touched[t] = 1; }
      }
      if (par) {  // rows on a removed parent go too
        var before0 = (db[t] || []).length;
        db[t] = (db[t] || []).filter(function (r) { return !gone[par[0] + '|' + str(r[KEYS[t][par[1]]])]; });
        if (db[t].length !== before0) { removed[t] = (removed[t] || 0) + before0 - db[t].length; touched[t] = 1; }
      }
      if (!record || !record.added || !record.added[t]) return;
      var keys = KEYS[t] && KEYS[t].length === 1 ? keyExpand(record.added[t]) : record.added[t], want = {};
      keys.forEach(function (k) { want[k] = 1; });
      var before = (db[t] || []).length;
      db[t] = (db[t] || []).filter(function (r) { return !want[rowKey(t, r)]; });
      keys.forEach(function (k) { gone[t + '|' + k] = 1; });
      if (db[t].length !== before) { removed[t] = (removed[t] || 0) + before - db[t].length; touched[t] = 1; }
    });
    ((record && record.fills) || []).forEach(function (f) {
      var row = (db[f[0]] || []).filter(function (r) { return rowKey(f[0], r) === f[1]; })[0];
      if (row && str(row[f[2]]) === str(f[3])) { row[f[2]] = ''; touched[f[0]] = 1; }
    });
    return { removed: removed, touched: Object.keys(touched) };
  }
  /** 893–895: a scan of an old drop-off folder ([{path: [names], files, bytes, first, last}], files counted in that folder only) matched to the old
   * independent games: by the folder name the old sign-up sheet gave (an event's Notes "Old folder: …"), else by school, sport and opponent (and the date
   * when the name has one). A matched folder's subfolders count toward it. Games of the same school years with a sign-up and no folder get 0 (895).
   * Returns { updates: [{key, count, note}], matched, zeros, unmatched: [folder names], years }. Never opens a file. */
  function footageScanPlan(db, folders, o) {
    o = o || {};
    var tidy = function (t) { return norm(t).replace(/[^a-z0-9]+/g, ' ').trim(); };
    var evs = (db.Events || []).filter(function (e) { return isOld(e) && str(e['Event Date']); });
    var types = {}; (db['Event Types'] || []).forEach(function (t) { types[str(t['Event Type'])] = str(t['Staffing Mode']) === 'Independent'; });
    evs = evs.filter(function (e) { return types[str(e['Event Type'])]; });
    var byName = {}; evs.forEach(function (e) { var m = /Old folder: (.+?)(?:\s+Old footage:|$)/.exec(str(e.Notes)); if (m && tidy(m[1])) byName[tidy(m[1])] = e; });
    var guess = function (name) {
      var t = norm(name), lead = t.split(/\bvs\.?\s/)[0], home = /\bwehs\b|\beast\b/.test(lead) ? 'East' : /\bwhs\b|\bhigh\b/.test(lead) ? 'High' : '', vs = /\bvs\.?\s+(.+?)(?:\s+-\s+|$)/.exec(name), dm = /\b(20\d\d)(\d\d)(\d\d)\b/.exec(t);
      if (vs) vs[1] = /^wehs$/i.test(vs[1].trim()) ? 'Wylie East' : /^whs$/i.test(vs[1].trim()) ? 'Wylie High' : vs[1];  // 2.29.0 QA: the school comes from before "vs"
      var gender = /\b(girls|women|womens|lady)\b/.test(t) ? 'Women' : /\b(boys|men|mens)\b/.test(t) ? 'Men' : '';
      var cands = evs.filter(function (e) {
        var ty = norm(e['Event Type']), bare = ty.replace(/^(women's|men's)\s+/, '');
        return (!home || str(e['Home School']) === home) && t.indexOf(bare) >= 0 && (!gender || ty.indexOf(gender.toLowerCase()) === 0 || bare === ty) &&
          (!vs || sameOpponent(e['Away School'], vs[1])) && (!dm || str(e['Event Date']) === dm[1] + '-' + dm[2] + '-' + dm[3]);
      });
      return home && vs && cands.length === 1 ? cands[0] : null;
    };
    var sorted = (folders || []).slice().sort(function (a, b) { return a.path.length - b.path.length; }), owner = {}, totals = {}, unmatched = [];
    sorted.forEach(function (f) {
      var p = f.path.join('/'), parent = f.path.slice(0, -1).join('/');
      var ev = owner[parent] ? owner[parent] : levelOf(f.path[f.path.length - 1]) === 'sub' ? null : (byName[tidy(f.path[f.path.length - 1])] || guess(f.path[f.path.length - 1]));  // 2.32.0 bug-check: a JV folder is never the varsity game's
      if (ev) {
        owner[p] = ev; var k = str(ev['Event Key']), T = totals[k] = totals[k] || { files: 0, bytes: 0, first: '', last: '' };
        T.files += f.files || 0; T.bytes += f.bytes || 0;
        if (f.first && (!T.first || f.first < T.first)) T.first = f.first; if (f.last && (!T.last || f.last > T.last)) T.last = f.last;
      } else if ((f.files || 0) > 0) unmatched.push(f.path[f.path.length - 1]);
    });
    var years = {}; evs.forEach(function (e) { if (totals[str(e['Event Key'])]) years[str(e['School Year'])] = 1; });
    var withSignup = {}; (db.Signups || []).forEach(function (s) { if (!str(s.To)) withSignup[str(s['Event Key'])] = 1; });
    var gb = function (b) { return b >= 1e9 ? (Math.round(b / 1e8) / 10) + ' GB' : (Math.round(b / 1e5) / 10) + ' MB'; };
    var updates = [], zeros = 0;
    evs.forEach(function (e) {
      var k = str(e['Event Key']), T = totals[k];
      if (!T && !(years[str(e['School Year'])] && withSignup[k])) return;
      if (!T && (num(e['Footage Count']) > 0 || /Old footage: \d/.test(str(e.Notes)))) return;  // 2.29.0 QA: an earlier scan's count stays (one folder per sport)
      if (!T) zeros++;
      var note = T ? 'Old footage: ' + plural(T.files, 'file') + ', ' + gb(T.bytes) + (T.first ? ', uploaded ' + fmtDate(T.first, { year: true }) + (T.last && T.last !== T.first ? ' to ' + fmtDate(T.last, { year: true }) : '') : '') + '.' : 'Old footage: no folder found.';
      updates.push({ key: k, count: T ? T.files : 0, note: note });
    });
    return { updates: updates, matched: Object.keys(totals).length, zeros: zeros, unmatched: unmatched, years: Object.keys(years).sort() };
  }
  /** 2.29.0 QA: a drop-off folder's name for the page, with the student's name at the end cut to first name + initial ("… - vs Rowlett - Tuan N."). */
  function footageLabel(name) { var p = str(name).split(' - '); if (p.length < 2) return str(name); var w = p[p.length - 1].trim().split(/\s+/); p[p.length - 1] = w[0] + (w.length > 1 ? ' ' + w[w.length - 1].charAt(0) + '.' : ''); return p.join(' - '); }
  /** The Notes of an old game with the scan's line in place of an earlier one. */
  function footageNote(notes, line) { var base = str(notes).replace(/\s*Old footage: .*?\.(?=\s|$)/g, '').trim(); return base ? base + (/[.!?]$/.test(base) ? ' ' : '. ') + line : line; }
  /* ---------- 2.30.0 (R-36): Merge into… / Delete permanently, for one student (Setup › Students). Runs on the server over every
   * school year (the page holds one). Never touches another student's rows except to fill blanks on the student you merge into. */
  var STUDENT_TABLES = ['Assignments', 'Work Log', 'Attendance', 'Availability', 'Availability Overrides', 'Availability Reviews', 'Self Reports', 'Notice States', 'Skills', 'Skyward Hours', 'Signups', 'Equipment', 'Applicants', 'Scratch Pad', 'Drop-offs', 'Skill Changes'];  // R-155: a student's drop-offs follow a merge  // R-165 (bug-check): your notes on a student follow a merge; a delete takes them (a note also on a game stays on the game)
  var STUDENT_NOUN = { Assignments: ['crew spot', 'crew spots'], 'Work Log': ['Work Log line', 'Work Log lines'], Attendance: ['attendance mark', 'attendance marks'], Availability: ['availability answer', 'availability answers'],
    'Availability Overrides': ['recorded answer', 'recorded answers'], 'Availability Reviews': ['answer review', 'answer reviews'], 'Self Reports': ['self-report', 'self-reports'], 'Notice States': ['skill notice', 'skill notices'],
    Skills: ['skill level', 'skill levels'], 'Skyward Hours': ['Skyward week', 'Skyward weeks'], Signups: ['sign-up', 'sign-ups'], Equipment: ['equipment answer', 'equipment answers'], Applicants: ['application', 'applications'], 'Scratch Pad': ['note', 'notes'], 'Drop-offs': ['drop-off', 'drop-offs'], 'Season Awards': ['award won', 'awards won'], 'Skill Changes': ['skill level change', 'skill level changes'],
    'Hiring Scores': ['interview score', 'interview scores'], References: ['reference', 'references'], 'Interview Slots': ['interview booking (the time opens again)', 'interview bookings (the times open again)'] };
  var STUDENT_TEXT_TABLES = STUDENT_TABLES.concat(['Hiring Scores', 'References', 'Interview Slots']);
  var LAST_STUDENT_KEY = 'Last Student Change';
  /** Merge student `from` into `to` (to = '' deletes `from` and every row about them). In place on db.
   * Returns { counts: {table: {moved, merged, removed}}, record, touched, error }. A row the other student already has (the same shift,
   * game, week or position) is combined: blanks on theirs are filled from it, then it goes. record is what Undo needs (it holds the
   * removed rows whole, private columns included, so it is kept on the server only). */
  function studentChange(db, from, to, o) {
    o = o || {}; from = str(from); to = str(to);
    var stu = function (k) { return (db.Students || []).filter(function (s) { return str(s['Student Key']) === k; })[0] || null; };
    var A = stu(from), B = to ? stu(to) : null;
    if (!A) return { error: 'That student is no longer in the Sheet.' };
    if (to && to === from) return { error: 'Pick a different student to merge into.' };
    if (to && !B) return { error: 'Pick the student to merge into.' };
    var rec = { at: str(o.now), kind: to ? 'merge' : 'delete', from: { key: from, name: str(A['Scheduling Name']) }, to: B ? { key: to, name: str(B['Scheduling Name']) } : null, moved: [], changed: [], removed: {} };
    var counts = {}, touched = {};
    var cnt = function (t, k) { counts[t] = counts[t] || { moved: 0, merged: 0, removed: 0 }; counts[t][k]++; touched[t] = 1; };
    var gone = function (t, r) { (rec.removed[t] = rec.removed[t] || []).push(r); };
    var fill = function (t, twin, r, skip) {
      Object.keys(r).forEach(function (f) {
        if (skip.indexOf(f) >= 0 || str(twin[f]) !== '' || str(r[f]) === '') return;
        rec.changed.push([t, rowKey(t, twin), f, '', r[f]]); twin[f] = r[f];
      });
    };
    STUDENT_TABLES.forEach(function (t) {
      var rows = db[t] || [], ks = KEYS[t] || [], composite = ks.indexOf('Student Key') >= 0, out = [];
      rows.forEach(function (r) {
        if (str(r['Student Key']) !== from) { out.push(r); return; }
        if (!to && t === 'Scratch Pad' && str(r['Event Key'])) { rec.changed.push([t, rowKey(t, r), 'Student Key', from, '']); r['Student Key'] = ''; out.push(r); cnt(t, 'moved'); return; }  // R-165: still on its game
        if (!to) { gone(t, r); cnt(t, 'removed'); return; }
        var twin = null;
        if (composite) {
          var pk = rowKey(t, Object.assign({}, r, { 'Student Key': to }));
          twin = rows.filter(function (x) { return x !== r && str(x['Student Key']) === to && rowKey(t, x) === pk; })[0] || null;
        } else if (t === 'Assignments' && str(r.Status) !== 'Removed') {
          twin = rows.filter(function (x) { return str(x['Student Key']) === to && str(x['Shift Key']) === str(r['Shift Key']) && str(x.Status) !== 'Removed'; })[0] || null;
          if (twin && str(twin['Role Key']) !== str(r['Role Key'])) (rec.opened = rec.opened || []).push(str(r['Shift Label'] || r['Shift Key']) + ' (' + str(r['Role Name'] || r['Role Key']) + ')');  // 2.32.0 bug-check: the plan says which role opens up
        } else if (t === 'Signups' && !str(r.To)) {
          twin = rows.filter(function (x) { return str(x['Student Key']) === to && str(x['Event Key']) === str(r['Event Key']) && !str(x.To); })[0] || null;
        }
        if (twin) { fill(t, twin, r, ks.concat(['Student Key', 'Student Name', 'Assignment Key', 'Signup Key', 'Record Key', 'Applicant Key', 'Override Key', 'Created At', 'Updated At'])); gone(t, r); cnt(t, 'merged'); return; }
        r['Student Key'] = to;
        if (t === 'Assignments' && 'Student Name' in r && str(r['Student Name']) !== rec.to.name) { rec.changed.push([t, rowKey(t, r), 'Student Name', str(r['Student Name']), rec.to.name]); r['Student Name'] = rec.to.name; }
        rec.moved.push([t, rowKey(t, r)]); out.push(r); cnt(t, 'moved');
      });
      if (out.length !== rows.length) db[t] = out;
    });
    // R-22 part 1: Season Awards › Winners follow a merge, leave with a delete
    (db['Season Awards'] || []).forEach(function (r) {
      var w = str(r.Winners).split('|').map(str).filter(Boolean); if (w.indexOf(from) < 0) return;
      var nw = []; w.forEach(function (k) { k = k === from ? to : k; if (k && nw.indexOf(k) < 0) nw.push(k); });
      rec.changed.push(['Season Awards', rowKey('Season Awards', r), 'Winners', str(r.Winners), nw.join('|')]); r.Winners = nw.join('|'); cnt('Season Awards', to ? 'moved' : 'removed');
    });
    // 2.35.0 bug-check: a sign-up name you told the app (Settings › Sign-up Names) follows a merge and goes with a delete (Undo puts it back).
    var sn = (db.Settings || []).filter(function (x) { return str(x.Setting) === SIGNUP_NAMES_KEY; })[0];
    if (sn) {
      var snMap = null; try { snMap = JSON.parse(str(sn.Value) || '{}'); } catch (e) { snMap = null; }
      if (snMap && typeof snMap === 'object' && !Array.isArray(snMap)) {
        var snHit = false; Object.keys(snMap).forEach(function (k) { if (str(snMap[k]) === from) { snHit = true; if (to) snMap[k] = to; else delete snMap[k]; } });
        if (snHit) { var nv = JSON.stringify(snMap); rec.changed.push(['Settings', SIGNUP_NAMES_KEY, 'Value', str(sn.Value), nv]); sn.Value = nv; touched.Settings = 1; }
      }
    }
    if (!to) {  // 2.32.0 bug-check: their applications' scores and references go too, and a booked interview time opens again (Undo brings all back)
      var gk = {}; (rec.removed.Applicants || []).forEach(function (a) { gk[str(a['Applicant Key'])] = 1; });
      if (Object.keys(gk).length) {
        ['Hiring Scores', 'References'].forEach(function (t) {
          var rows = db[t] || [], out = rows.filter(function (r) { if (!gk[str(r['Applicant Key'])]) return true; gone(t, r); cnt(t, 'removed'); return false; });
          if (out.length !== rows.length) db[t] = out;
        });
        (db['Interview Slots'] || []).forEach(function (s) {
          if (!gk[str(s['Applicant Key'])]) return;
          var k = rowKey('Interview Slots', s);
          [['Status', 'Open'], ['Applicant Key', ''], ['Booked At', ''], ['Room Preference', ''], ['Reminder Sent At', '']].forEach(function (p) { if (str(s[p[0]]) !== p[1]) { rec.changed.push(['Interview Slots', k, p[0], s[p[0]], p[1]]); s[p[0]] = p[1]; } });
          cnt('Interview Slots', 'removed');
        });
      }
    }
    if (B) {  // blanks on the student you keep come from the duplicate; the earlier first season wins
      // 2.37.0 bug-check: a duplicate's tick (Yes/No) never overrules the kept student's date, and an agreement copy comes as id and name together.
      // 2.111.1 (backlog B-23, decision 2501): what the kept student showed for each requirement before the merge (its own date, or a copy)
      var hasMark = function (r, id) { var cc = IND_CLEAR_COLS[id]; return str(r[cc[0]]) !== '' || (id === 'agreement' && (str(r['Agreement File ID']) !== '' || bool(r['Agreement Paper']))); };
      var ownMark = {}, dupMark = {}; Object.keys(IND_CLEAR_COLS).forEach(function (id) { var c = IND_CLEAR_COLS[id][1]; ownMark[c] = hasMark(B, id); dupMark[c] = hasMark(A, id); });
      fill('Students', B, A, ['Student Key', 'Scheduling Name', 'Status', 'Notes', 'Updated At', 'First Season Year', 'Agreement Done', 'Clock-in Done', 'Training Done', 'Agreement File ID', 'Agreement File Name']);
      if (!str(B['Agreement File ID']) && str(A['Agreement File ID'])) ['Agreement File ID', 'Agreement File Name'].forEach(function (c) { rec.changed.push(['Students', to, c, B[c] === undefined ? '' : B[c], A[c]]); B[c] = A[c]; });
      // 2.111.1 (backlog B-23, decision 2501): an untick (No) on the one you delete comes along when the date or copy it unticked came along
      // too (the kept student had none of its own), so the kept student never reads as done on the duplicate's date. The kept student's
      // own tick, date or copy still decides.
      ['Agreement Done', 'Clock-in Done', 'Training Done'].forEach(function (c) {
        if (norm(A[c]) !== 'no' && norm(A[c]) !== 'false') return;
        if (str(B[c]) !== '' || ownMark[c] || !dupMark[c]) return;  // bug-check: a No with nothing of its own to untick stays behind
        rec.changed.push(['Students', to, c, B[c] === undefined ? '' : B[c], A[c]]); B[c] = A[c];
      });
      var fa = num(A['First Season Year']), fb = num(B['First Season Year']);
      if (fa && fb && fa < fb) { rec.changed.push(['Students', to, 'First Season Year', B['First Season Year'], A['First Season Year']]); B['First Season Year'] = A['First Season Year']; }
      else if (fa && !fb) { rec.changed.push(['Students', to, 'First Season Year', '', A['First Season Year']]); B['First Season Year'] = A['First Season Year']; }
    }
    db.Students = (db.Students || []).filter(function (s) { return s !== A; }); gone('Students', A); touched.Students = 1;
    return { counts: counts, record: rec, touched: Object.keys(touched) };
  }
  /** What a merge or delete will do, in words ("Moves 15 crew spots and 11 attendance marks to Lam."), from studentChange's counts. */
  function studentChangeText(res) {
    var w = function (t, n) { var x = STUDENT_NOUN[t] || [t + ' row', t + ' rows']; return plural(n, x[0], x[1]); };
    var list = function (k) { return STUDENT_TEXT_TABLES.filter(function (t) { return res.counts[t] && res.counts[t][k]; }).map(function (t) { return w(t, res.counts[t][k]); }); };
    var join = function (a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || ''; };
    var r = res.record, out = [];
    if (r.kind === 'merge') {
      var mv = list('moved'), mg = list('merged');
      out.push(mv.length ? 'Moves ' + join(mv) + ' to ' + r.to.name + '.' : 'Nothing to move: ' + r.from.name + ' has no rows of their own.');
      if (mg.length) out.push(r.to.name + ' already has ' + join(mg) + ' for the same shifts or games: those are combined (blanks filled), not doubled.');
      if (r.opened && r.opened.length) out.push('Where they had different roles on the same shift, ' + r.to.name + ' keeps theirs and this one opens up: ' + r.opened.slice(0, 5).join(', ') + (r.opened.length > 5 ? ' and ' + (r.opened.length - 5) + ' more' : '') + '.');
      out.push('Then ' + r.from.name + ' is deleted.');
    } else {
      var rm = list('removed');
      out.push('Deletes ' + r.from.name + (rm.length ? ' and ' + join(rm) : '') + '.');
    }
    return out.join(' ');
  }
  /** Undo the last merge or delete (the record from studentChange): rows come back, moved rows go back, filled blanks are blanked
   * if they still hold what was written. A row with that key already back in the Sheet is left as it is. */
  function studentChangeUndo(db, rec) {
    var touched = {}, find = function (t, k) { return (db[t] || []).filter(function (x) { return rowKey(t, x) === k; })[0] || null; };
    var rebooked = {}; ((rec && rec.changed) || []).forEach(function (c) { if (c[0] === 'Interview Slots') { var row = find(c[0], c[1]); if (row && str(row['Applicant Key'])) rebooked[c[1]] = 1; } });  // 2.32.0 bug-check: a time someone else booked since is theirs
    ((rec && rec.changed) || []).slice().reverse().forEach(function (c) { if (c[0] === 'Interview Slots' && rebooked[c[1]]) return; var row = find(c[0], c[1]); if (row && str(row[c[2]]) === str(c[4])) { row[c[2]] = c[3]; touched[c[0]] = 1; } });
    ((rec && rec.moved) || []).forEach(function (m) { var row = find(m[0], m[1]); if (row && rec.to && str(row['Student Key']) === rec.to.key) { row['Student Key'] = rec.from.key; touched[m[0]] = 1; } });
    Object.keys((rec && rec.removed) || {}).forEach(function (t) {
      rec.removed[t].forEach(function (r) { if (!find(t, rowKey(t, r))) { (db[t] = db[t] || []).push(r); touched[t] = 1; } });
    });
    return { touched: Object.keys(touched) };
  }
  /** Settings › Last Student Change: { at, kind, from, to, file } (names and a file id only; the record itself is in Drive, or inline in the preview). */
  function lastStudentChange(S) { var v = str((S || {})[LAST_STUDENT_KEY]), o = null; if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } } return o && o.kind ? o : null; }

  /** The last import's Undo record, or null (Settings › Last Data Import, this workbook's own). */
  function lastDataImport(S) { var v = str((S || {})[LAST_IMPORT_KEY]), o = null; if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } } return o && o.added ? o : null; }
  /** 896: an application from a student already on the crew (Active or Incoming), by school email, else first + last name + class.
   * They never need to apply again, so the hiring sync sets it aside (Withdrew, "Already on the crew") and sends nothing. Returns the Students row or null. */
  function crewReapplicant(db, a) {
    var email = str(a && a['School Email']).toLowerCase(), f = norm(a && a['First Name']), l = norm(a && a['Last Name']), g = str(a && a['Graduation Year']);
    var crew = (db.Students || []).filter(function (s) { var st = str(s.Status) || 'Active'; return st === 'Active' || st === 'Incoming'; });
    var hit = email ? crew.filter(function (s) { return str(s['Student Email']).toLowerCase() === email; }) : [];
    if (!hit.length && f && l && g) hit = crew.filter(function (s) { return [norm(s['First Name']), norm(s['Scheduling Name'])].indexOf(f) >= 0 && norm(s['Last Name']) === l && str(s['Graduation Year']) === g; });
    return hit.length === 1 ? hit[0] : null;
  }
  var CREW_REAPPLY_REASON = 'Already on the crew';
  /** Experience totals from school years before `year` (the same as the server's history for that year). */
  function historyBefore(db, year) {
    var h = {};
    (db['School Years'] || []).forEach(function (y) {
      var yy = str(y['School Year']);
      if (!yy || yy >= year || !(db.Events || []).some(function (e) { return str(e['School Year']) === yy; })) return;
      experienceTotals(experience(buildModel(db, { year: yy })), h);
    });
    return h;
  }
  /** Spearman's rank correlation of two equal lists (ties get their average rank); null under 3 pairs. */
  function rankCorr(x, y) {
    var n = x.length; if (n < 3 || y.length !== n) return null;
    var ranks = function (v) { var idx = v.map(function (val, i) { return [val, i]; }).sort(function (a, b) { return a[0] - b[0]; }), r = []; for (var i = 0; i < n;) { var j = i; while (j + 1 < n && idx[j + 1][0] === idx[i][0]) j++; for (var k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
    var rx = ranks(x), ry = ranks(y), mx = (n + 1) / 2, sxy = 0, sxx = 0, syy = 0;
    for (var i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - mx); sxx += (rx[i] - mx) * (rx[i] - mx); syy += (ry[i] - mx) * (ry[i] - mx); }
    return sxx && syy ? Math.round(sxy / Math.sqrt(sxx * syy) * 100) / 100 : null;
  }
  var PREDICT_FEW = 15;
  /** "Did the score predict the hire?" (561/565, 888–890): each past hire's interview score (today's criteria and weights, 888) beside
   * the season they were hired for (890): shifts on their schedule, shifts worked, on time, taken off, independent games (with footage),
   * hours and skill levels reached. Runs on the server (it needs other school years). Names are first name + last initial only. */
  function hirePredict(db, o) {
    o = o || {};
    var S = settingsMap(db), active = str(S['Active School Year']), now = o.now || nowIn(S['Time Zone'] || 'America/Chicago');
    var hires = (db.Applicants || []).filter(function (a) { return ['On roster', 'Accepted'].indexOf(str(a.Stage)) >= 0 && str(a['Student Key']) && /^\d{4}-\d{4}$/.test(hiredFor(a)) && hiredFor(a) <= active; });  // 2.29.0 QA: a blank Hiring For = the next year
    var models = {}, hm = {}, out = { rows: [], summary: '', few: false, n: 0 };
    var season = function (y) {
      if (models[y]) return models[y];
      var M = buildModel(db, { year: y, now: now }), E = experience(M), SK = skills(M, historyBefore(db, y));
      return (models[y] = { M: M, E: E, SK: SK });
    };
    hires.forEach(function (a) {
      var hy = str(a['School Year']), fy = hiredFor(a), sk = str(a['Student Key']);
      var H = hm[hy] = hm[hy] || hiringModel(db, { year: hy, now: now }), x = H.byKey[str(a['Applicant Key'])] || {};
      var m = /Old final score (\d+(?:\.\d+)?)/.exec(str(a.Notes)), Y = season(fy), M = Y.M;
      var r = { key: str(a['Applicant Key']), student: sk, name: shortName(str(a['Preferred Name']) || str(a['First Name']), str(a['Last Name'])), hiredFor: fy, current: fy === active,
        score: x.shown === undefined ? null : x.shown, old: m ? Number(m[1]) : null, scheduled: 0, worked: 0, late: 0, absent: 0, takenOff: 0, ind: 0, footage: 0, noFootage: 0, hours: 0, levels: 0, old2: isOld(a) };
      M.shifts.forEach(function (sh) {
        if (sh.cancelled || !sh.end || sh.end > now) return;
        var on = crewOf(M, sh).some(function (c) { return c.student === sk; }), at = M.attendance[sh.key + '|' + sk] || null, st = at ? str(at.Status) : '';
        var logged = (M.workLog[sh.key + '|' + sk] || []).some(function (w) { return w.kind === 'Worked'; });
        if (at && st === 'Excused' && /taken off/i.test(str(at.Notes))) { r.scheduled++; r.takenOff++; return; }
        if (!on && !logged) { if (st === 'Present' || st === 'Late' || st === 'Left early') r.extra = (r.extra || 0) + 1; return; }  // 2.29.0 QA: worked off the crew isn't counted against what they were scheduled for
        r.scheduled++;
        if (st === 'Absent') r.absent++; else if (st === 'Excused') r.takenOff++; else { r.worked++; if (st === 'Late') r.late++; }
      });
      (M.signups || []).forEach(function (su) {
        var ev = M.eventByKey[su.event]; if (!ev || su.to || su.student !== sk || ev.cancelled || ev.date > now.slice(0, 10)) return;
        r.ind++; if (ev.footageCount > 0) r.footage++; else if (ev.footageAt) r.noFootage++;
      });
      r.hours = round2((Y.E[sk] || {}).hours || 0);
      var g = ((Y.SK.byStudent || {})[sk] || {}).groups || {};
      r.levels = Object.keys(g).filter(function (k) { return levelRank(g[k].computed) >= 2; }).length;  // Intermediate or Advanced from that season's hours (not a level you set)
      r.workedPct = r.scheduled ? Math.round(100 * r.worked / r.scheduled) : null;
      r.onTimePct = r.worked ? Math.round(100 * (r.worked - r.late) / r.worked) : null;
      out.rows.push(r);
    });
    out.rows.sort(function (a, b) { return b.hiredFor.localeCompare(a.hiredFor) || (b.score === null ? -1 : a.score === null ? 1 : b.score - a.score) || a.name.localeCompare(b.name); });
    // The summary: hires with a full season behind them and a score (888); this season's hires show "so far" and don't count.
    var done = out.rows.filter(function (r) { return !r.current && r.score !== null && r.scheduled; });
    out.n = done.length; out.few = done.length < PREDICT_FEW;
    if (done.length >= 3) {
      var rho = rankCorr(done.map(function (r) { return r.score; }), done.map(function (r) { return r.workedPct; }));
      var rhoH = rankCorr(done.map(function (r) { return r.score; }), done.map(function (r) { return r.hours; }));
      var word = function (v) { return v === null ? 'had no clear link to' : v >= 0.4 ? 'went with more' : v <= -0.4 ? 'went with fewer' : Math.abs(v) < 0.2 ? 'had no clear link to' : v > 0 ? 'went slightly with more' : 'went slightly with fewer'; };
      out.rho = rho; out.rhoHours = rhoH;
      out.summary = 'Across ' + plural(done.length, 'past hire') + ', a higher interview score ' + word(rho).replace(/ to$/, '') + (/link/.test(word(rho)) ? ' to the share of scheduled shifts worked' : ' of their scheduled shifts worked') +
        ', and ' + word(rhoH).replace(/ to$/, '') + (/link/.test(word(rhoH)) ? ' to hours' : ' hours') + '.' + (out.few ? ' Too few hires to be sure.' : '');
    } else if (out.rows.length) out.summary = 'Not enough past hires with a score and a finished season to compare yet.';
    return out;
  }


  /* ---- Import students… (734) */
  var ROSTER_FIELDS = ['first', 'last', 'name', 'school', 'grad', 'grade', 'status', 'email'];
  // Bug-check: anything about a family member, a contact, money, lunch, health, language or a login is never read, whatever else its header says.
  var ROSTER_NEVER = /phone|cell|mobile|\bid\b|student id|student number|number|district id|parent|guardian|mother|father|\bmom\b|\bdad\b|emergency|contact|sibling|personal|home (e-?mail|phone|address)|\balt\b|alternate|secondary|address|birth|dob|income|lunch|meal|language|pronoun|login|updated|special|504|iep|ethnic|race|gender|health|medical/;
  var FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|zoho)\./i;
  /** Which column holds what in a roster sheet's header row. Phone, ID, family, contact and personal email columns are never picked. */
  function rosterColumns(header) {
    var m = {}, h = (header || []).map(function (x) { return norm(x).replace(/[_.:#]+/g, ' ').replace(/\s+/g, ' ').trim(); });
    var take = function (k, i) { if (m[k] === undefined) m[k] = i; };
    h.forEach(function (x, i) {
      if (/^(student |school )?e-?mail( address)?$/.test(x)) { if (m.email === undefined || (/school|student/.test(x) && !m.emailSchool)) { m.email = i; m.emailSchool = /school|student/.test(x); } return; }  // re-check: "Email Address"
      if (!x || ROSTER_NEVER.test(x)) return;
      if (/e-?mail/.test(x)) { if (/school|student|district/.test(x) || m.email === undefined) { if (m.email === undefined || (/school|student|district/.test(x) && !m.emailSchool)) { m.email = i; m.emailSchool = /school|student|district/.test(x); } } return; }
      if (/^(student |legal )?(first|given|preferred)( ?names?)?$/.test(x)) return take('first', i);
      if (/^(student |legal )?(last|family|sur)( ?names?)?$/.test(x)) return take('last', i);
      if (/^(current )?grade( level)?$|^gr$/.test(x)) return take('grade', i);
      if (/^(grad(uation)?( year)?|class( of)?|cohort|year of graduation)$/.test(x)) return take('grad', i);
      if (/^(school|campus|building|home campus|school name|campus name)$/.test(x)) return take('school', i);
      if (/^(enrollment |student )?status$/.test(x)) return take('status', i);
      if (/^(student |full |legal )?name$|^student$/.test(x)) return take('name', i);
    });
    delete m.emailSchool;
    return m;
  }
  /** Roster rows as plain objects with only the fields above (the server calls this, so nothing else reaches the page).
   * An email is kept only when it looks like a school email: o.domain (Hiring Student Email Domain) when set, else the column says
   * school or student and it isn't a free mail address. Status comes through only as Active, Incoming, Inactive or Graduated. */
  function rosterRows(rows, o) {
    o = o || {};
    var head = rows[0] || [], m = rosterColumns(head), out = [], dropped = 0;
    var schoolCol = m.email !== undefined && /school|student|district/.test(norm(head[m.email])), dom = str(o.domain).replace(/^@/, '').toLowerCase();
    var status = function (t) { t = norm(t); return t === 'active' || t === 'enrolled' ? 'Active' : t === 'incoming' ? 'Incoming' : t === 'inactive' || t === 'withdrawn' ? 'Inactive' : t === 'graduated' ? 'Graduated' : ''; };
    rows.slice(1).forEach(function (r) {
      var get = function (k) { return m[k] === undefined ? '' : str(r[m[k]]); };
      var x = {}; ROSTER_FIELDS.forEach(function (k) { x[k] = get(k); });
      if (x.name && !x.first && !x.last) {
        var nm = x.name; if (/,/.test(nm)) { x.last = str(nm.split(',')[0]); x.first = str(nm.split(',').slice(1).join(',')); } else { var w = nm.split(/\s+/); x.first = w[0]; x.last = w.slice(1).join(' '); }
      }
      delete x.name;
      x.status = status(x.status);
      var e = x.email.toLowerCase(), at = e.split('@')[1] || '';
      if (e && (!EMAIL_OK.test(e) || (dom ? !(at === dom || at.slice(-(dom.length + 1)) === '.' + dom) : !schoolCol || FREE_MAIL.test(e)))) { x.email = ''; dropped++; } else x.email = e;
      if (!x.first && !x.last && !x.email) return;
      out.push(x);
    });
    return { rows: out, dropped: dropped, columns: Object.keys(m).filter(function (k) { return k !== 'name' || (m.first === undefined && m.last === undefined); }) };
  }
  function studentImportPlan(db, roster, o) {
    o = o || {};
    var studs = db.Students || [], byEmail = {}, byName = {}, byFirst = {}, out = [], used = [], names = studs.map(function (s) { return norm(s['Scheduling Name']); });
    // Matched by school email, then first + last name + class, then first name + last initial + class (the app often keeps only
    // an initial), then a first + last name that only one student has (bug-check: rosters with no grade or email).
    // 2.27.1 bug-check: accents and apostrophes fold (José García = Jose Garcia), as the Overview and Skyward imports do.
    var fold = function (v) { v = norm(v); try { v = v.normalize('NFD'); } catch (e) { /* old engines */ } return v.replace(/[\u0300-\u036f]/g, '').replace(/['’‘`]/g, ''); };
    var first = function (s) { return fold(s['First Name']) || fold(s['Scheduling Name']).split(' ')[0]; };
    var index = function (s) {
      var e = str(s['Student Email']).toLowerCase(); if (e && !byEmail[e]) byEmail[e] = s;
      var l = fold(s['Last Name']).replace(/\.$/, ''), g = str(s['Graduation Year']);
      [first(s) + '|' + l + '|' + g, first(s) + '|' + l].forEach(function (k) { (byName[k] = byName[k] || []).push(s); });
      if (l.length === 1) (byName[first(s) + '|' + l + '|' + g + '|i'] = byName[first(s) + '|' + l + '|' + g + '|i'] || []).push(s);  // 2.27.1 bug-check: only a student kept as an initial matches by initial (Sofia M. = Sofia Morales; Sofia Martinez ≠)
    };
    studs.forEach(index);
    var schools = (o.schools || []).map(str), season = num(o.season) || 0;
    var school = function (t) {
      t = str(t); if (!t) return '';
      // 2.27.1 bug-check: "Wylie East High School" is East, not High: the words "High School" are read last.
      var bare = (' ' + norm(t).replace(/\b(high school|hs|school)\b/g, ' ') + ' ').replace(/\s+/g, ' ');
      var words = schools.filter(function (s) { return norm(s) && bare.indexOf(' ' + norm(s) + ' ') >= 0; }), word = words.filter(function (s) { return norm(s) !== 'high'; })[0] || words[0];  // "East High" is East
      var hit = word || schools.filter(function (s) { return norm(s) === norm(t) || norm(t).indexOf(norm(s)) >= 0 || norm(s).indexOf(norm(t)) === 0; })[0];
      return hit || t;
    };
    var status = function (t) { t = norm(t); return t === 'active' ? 'Active' : t === 'incoming' ? 'Incoming' : t === 'inactive' ? 'Inactive' : t === 'graduated' ? 'Graduated' : ''; };
    var one = function (k) { var l = byName[k] || []; return l.length === 1 ? l[0] : l.length > 1 ? 'many' : null; };
    var seenRow = {};
    (roster || []).forEach(function (r, i) {
      var gm = str(r.grad).match(/(?:19|20)\d\d/), gr = parseInt(str(r.grade), 10);
      var grad = gm ? Number(gm[0]) : gr >= 1 && gr <= 12 && season ? season + 1 + (12 - gr) : null;
      var email = str(r.email).toLowerCase(), f = fold(r.first), l = fold(r.last).replace(/\.$/, '');
      var full = (str(r.first) + ' ' + str(r.last)).trim() || email;
      var s = email && byEmail[email] || null, how = s ? 'email' : '';
      if (!s && f) {
        var tries = grad ? [f + '|' + l + '|' + grad, f + '|' + l.charAt(0) + '|' + grad + '|i'] : [];
        tries.push(f + '|' + l);  // 2.32.0 bug-check: a first name alone matches a student with no last name (no Zelda 2, Zelda 3)
        for (var t = 0; t < tries.length && !s; t++) { var hit = one(tries[t]); if (hit === 'many') { out.push({ id: 'row' + i, kind: 'unsure', name: full, label: full + ': two students match (left as it is)' }); return; } if (hit) { s = hit; how = 'name'; } }
      }
      // A name match whose school email differs is another person with the same name (bug-check): left alone.
      if (s && how === 'name' && email && str(s['Student Email']) && str(s['Student Email']).toLowerCase() !== email) { out.push({ id: 'row' + i, kind: 'unsure', name: full, label: full + ': same name as ' + str(s['Scheduling Name']) + ' but another school email (left as it is)' }); return; }
      if (s && seenRow[str(s['Student Key'])]) { out.push({ id: 'row' + i, kind: 'unsure', name: full, label: full + ': on the sheet twice; the first row is used' }); return; }
      var want = {};
      if (str(r.first)) want['First Name'] = str(r.first);
      if (str(r.last)) want['Last Name'] = str(r.last);
      if (str(r.school)) want.School = school(r.school);
      if (grad) want['Graduation Year'] = grad;
      if (status(r.status)) want.Status = status(r.status);
      if (email && !(s && byEmail[email] && byEmail[email] !== s)) want['Student Email'] = email;
      if (s) {
        seenRow[str(s['Student Key'])] = 1;
        var fields = Object.keys(want).filter(function (fl) { return setDiffer(s[fl], want[fl]); });
        if (!fields.length) { out.push({ id: 'row' + i, kind: 'same', key: str(s['Student Key']), name: str(s['Scheduling Name']) }); return; }
        var after = Object.assign({}, s, want, { 'Updated At': o.now || s['Updated At'] || '' });
        out.push({ id: 'row' + i, kind: 'change', key: str(s['Student Key']), name: str(s['Scheduling Name']), before: s, after: after, fields: fields,
          label: str(s['Scheduling Name']) + ': ' + fields.map(function (fl) { return fl + ' ' + setShort(s[fl]) + ' → ' + setShort(want[fl]); }).join('; ') });
        return;
      }
      var fn = str(r.first) || str(r.last) || 'New student', nm = fn;
      if (names.indexOf(norm(nm)) >= 0 && str(r.last)) nm = fn + ' ' + str(r.last).charAt(0) + '.';
      var base = nm, n = 2; while (names.indexOf(norm(nm)) >= 0) nm = base + ' ' + n++;
      names.push(norm(nm));
      var key = o.newKey ? o.newKey('Students', used) : nextKey('Students', studs, used); used.push(key);
      var row = { 'Student Key': key, 'Scheduling Name': nm, 'First Name': str(r.first), 'Last Name': str(r.last), School: want.School || '', 'Graduation Year': grad || '', 'First Season Year': season || '',
        Status: want.Status || 'Active', 'Student Email': want['Student Email'] || '', 'Doubles OK': 'Ask', 'Monthly Hours Cap': '', Notes: 'Added by Import students….', 'Updated At': o.now || '' };
      index(row); seenRow[key] = 1;  // bug-check: the same student on the next row is a repeat, not another new student
      out.push({ id: 'row' + i, kind: 'add', key: key, name: nm, after: row, label: nm + (str(r.last) ? ' (' + full + ')' : '') + ': added' + (want.School ? ', ' + want.School : '') + (grad ? ', class of ' + grad : '') });
    });
    return { items: out, add: out.filter(function (x) { return x.kind === 'add'; }).length, change: out.filter(function (x) { return x.kind === 'change'; }).length,
      same: out.filter(function (x) { return x.kind === 'same'; }).length, unsure: out.filter(function (x) { return x.kind === 'unsure'; }).length };
  }

