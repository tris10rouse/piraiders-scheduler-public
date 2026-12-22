/* PiRaiders Core, part 10: field trips: release and return times, the FieldTrips.ahk CSV. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ field trips
   * One district request per shift and school. Rules (all editable in Setup › Field trips):
   *  - Trip type: On Campus when the venue's Home School is the student's school, otherwise Day.
   *  - Class release = departure = work start minus the release lead (30 min), never before the
   *    earliest release (8:00 AM). Return = work end (next-day returns keep their own date).
   *  - Periods missed come from the optional Bell Schedule.
   * The fingerprint covers everything that goes on the form, so a later change is flagged. */
  var FIELD_TRIP_HEADERS = ['SchemaVersion', 'RequestID', 'EventDate', 'EventName', 'School', 'CampusName', 'CampusID', 'TripType', 'Venue', 'Address', 'City', 'State', 'Zip',
    'DepartureDate', 'ReleaseTime', 'DepartureTime', 'ReturnDate', 'ReturnTime', 'Periods', 'StudentCount', 'FacultyCount', 'NonStaffCount', 'SponsorID', 'SponsorLastName', 'SponsorCell',
    'Itinerary', 'TEKS', 'StudentGroup', 'StudentID', 'FirstName', 'LastName', 'SackLunch', 'RosterFile', 'FormURL', 'ExportHash'];
  var FT_DEFAULTS = { 'Field Trip Release Lead (min)': '30', 'Field Trip Earliest Release': '08:00', 'Field Trip Faculty Count': '2', 'Field Trip Non-Staff Count': '0',
    'Field Trip Itinerary': 'Setup, filming, takedown', 'Field Trip Form URL': 'https://forms.example.invalid/Forms/FieldTripRequestForm' };
  var FT_REQUIRED = ['Field Trip Sponsor ID', 'Field Trip Sponsor Last Name', 'Field Trip Sponsor Cell', 'Field Trip Form URL'];
  function ftSetting(M, k) {
    var v = str(M.settings[k]);
    if (v) return v;
    if (k === 'Field Trip TEKS' || k === 'Field Trip Student Group') return str(M.settings['Program Name']) || 'PiRaiders';
    return FT_DEFAULTS[k] || '';
  }
  function fileSafe(x) { return String(x).replace(/[<>:"\/\\|?*\x00-\x1f]/g, '_').replace(/\s+/g, ' ').slice(0, 150).replace(/[ .]+$/, ''); }
  function fieldTrips(M) {
    var venues = {}, campuses = {}, bells = {}, rows = {};
    (M.db.Venues || []).forEach(function (v) { if (str(v.Venue)) venues[norm(v.Venue)] = v; });
    (M.db.Campuses || []).forEach(function (c) { if (str(c.School)) campuses[str(c.School)] = c; });
    (M.db['Bell Schedule'] || []).forEach(function (b) {
      var k = str(b.School), st = str(b.Start), en = str(b.End);
      if (!k || !isTime(st) || !isTime(en)) return;
      (bells[k] = bells[k] || []).push({ period: str(b.Period), start: timeMin(st), end: timeMin(en) });
    });
    (M.db['Field Trips'] || []).forEach(function (r) { if (!str(r['School Year']) || str(r['School Year']) === M.year) rows[str(r['Shift Key']) + '|' + str(r.School)] = r; });
    var S = function (k) { return ftSetting(M, k); };
    var lead = num(S('Field Trip Release Lead (min)')); if (lead === null) lead = 30;
    var earliest = isTime(S('Field Trip Earliest Release')) ? normTime(S('Field Trip Earliest Release')) : '08:00';
    var missing = FT_REQUIRED.filter(function (k) { return !S(k); }).map(function (k) { return k.replace('Field Trip ', ''); });
    var out = [], today = str(M.now).slice(0, 10), sent = ['Exported', 'Submitted', 'Approved'];
    // 2.15.0: an independent game during the school day goes on a form once someone signs up. It has no shift, so it stands
    // in for one: the game's key, from its call time (30 minutes before the start) to its end, with the student who signed up.
    var units = M.shifts.slice();
    M.events.forEach(function (e) {
      var hasRow = Object.keys(rows).some(function (rk) { return rk.split('|')[0] === e.key; });
      if (!e.independent || !(indSchoolDay(M, e) || hasRow) || (!e.startDT && !hasRow)) return;
      var su = e.signup, crew = {}, h = su ? signupHolder(M, su) : null, old = h && h !== su ? h : null, who = old ? old.student : su && su.student;  // a substitute counts once you confirm it
      if (who) crew[who] = 1;
      units.push({ key: e.key, event: e, eventKey: e.key, name: e.name, label: e.name, date: e.date, month: e.month, distinct: false, independent: true, crewOf: crew,
        start: e.startDT ? addMin(e.startDT, -gameCall(M, e)) : e.date + 'T00:00', end: e.startDT ? e.endDT || addMin(e.startDT, gameLen(M, e)) : e.date + 'T23:59',  // no time now: only a form already sent shows, to withdraw
        cancelled: e.cancelled || !e.offered, fieldTrip: !!e.startDT && e.offered && indSchoolDay(M, e) && Object.keys(crew).length > 0 && leavingClass(old || su) });  // 2.16.0 (decision 489): only "Yes, field trip me"
    });
    units.forEach(function (s) {
      if (!s.start || !s.end) return;
      // A form already sent stays visible when its shift is cancelled or no longer needs one,
      // so you can withdraw it with the district.
      var mine = Object.keys(rows).filter(function (rk) { return rk.split('|')[0] === s.key; });
      var withdrawn = (!s.fieldTrip || s.cancelled) && mine.some(function (rk) { return sent.indexOf(str(rows[rk].Status)) >= 0; });
      if ((!s.fieldTrip || s.cancelled) && !withdrawn) return;
      var crew = withdrawn ? {} : s.crewOf || studentsOnShift(M, s), bySchool = {};
      Object.keys(crew).forEach(function (k) { var st = M.studentByKey[k]; if (!st) return; var sc = st.school || '(no school)'; (bySchool[sc] = bySchool[sc] || []).push(st); });
      // A request exported earlier stays visible after its students are removed, so you can withdraw it.
      mine.forEach(function (rk) { var sc = rk.split('|')[1]; if (!bySchool[sc] && str(rows[rk].Status) !== 'To do' && (!withdrawn || sent.indexOf(str(rows[rk].Status)) >= 0)) bySchool[sc] = []; });
      Object.keys(bySchool).sort().forEach(function (school) {
        var ev = s.event, row = rows[s.key + '|' + school] || null;
        var status = row ? (str(row.Status) || 'To do') : 'To do';
        var studs = bySchool[school].slice().sort(function (a, b) { return (a.last || a.name).localeCompare(b.last || b.name) || a.name.localeCompare(b.name); });
        var campus = campuses[school] || null, venue = venues[norm(ev.venue)] || null;
        var home = venue ? str(venue['Home School']) : '';
        var type = venue && home && home === school ? 'OnCampus' : 'Day';
        var day = s.start.slice(0, 10);
        var release = addMin(s.start, -lead);
        if (release.slice(0, 10) !== day || release.slice(11, 16) < earliest) release = day + 'T' + earliest;
        var ret = s.end.slice(0, 16), periods = '', bell = (bells[school] || []).slice().sort(function (a, b) { return a.start - b.start; });
        var ws = timeMin(s.start.slice(11, 16)), we = s.end.slice(0, 10) === day ? timeMin(s.end.slice(11, 16)) : 1440;
        if (bell.length && ws < bell[bell.length - 1].end && we > bell[0].start) {
          // Your v1 Field Tripper rule: students leave at the start of the class period the work starts in
          // and are back at the start of the next period after work ends (or at the end of the school day).
          var hm = function (m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
          var numeric = function (b) { return /^\d/.test(b.period); };
          // 2.19.1 (QA): work that starts between periods (or right as one ends) leaves from the next period, not the one already over.
          var cur = bell.filter(function (b) { return b.start <= ws && ws < b.end; }).pop() || bell.filter(function (b) { return b.start >= ws; })[0] || bell.filter(function (b) { return b.start <= ws; }).pop() || bell[0];
          release = day + 'T' + hm(cur.start);
          var nxt = bell.filter(function (b) { return b.start >= we; })[0];
          // Work that ends on a later day returns when it ends; the bell only decides a same-day return.
          ret = s.end.slice(0, 10) !== day ? s.end.slice(0, 16) : day + 'T' + hm(nxt ? nxt.start : Math.max.apply(null, bell.map(function (b) { return b.end; })));
          var sp = cur, ep = bell.filter(function (b) { return b.start <= we - 1; }).pop() || bell[0];
          if (!numeric(sp)) sp = bell.slice(bell.indexOf(sp)).filter(numeric)[0] || sp;   // Lunch counts as the period after it
          if (!numeric(ep)) ep = bell.slice(0, bell.indexOf(ep)).filter(numeric).pop() || ep; // ...or the one before it at the end
          var label = function (b) { var m = /^(\d+)/.exec(b.period); return m ? m[1] : b.period; };
          periods = bell.indexOf(sp) > bell.indexOf(ep) ? 'Lunch only' : label(sp) === label(ep) ? label(sp) : label(sp) + '-' + label(ep);
        }
        var multi = ev.shifts.length > 1;  // stable when a sibling shift is cancelled, so the fingerprint doesn't flag it
        var name = ev.name + (multi && s.distinct ? ' — ' + s.name : '');
        var past = day < today;
        var issues = [], notes = [], fixes = [];
        // fixes[i] (2.9.0): where issue i is fixed, so Files › Field trips can offer Show me. kind: school | campus | venue | address | id | legal | last | settings.
        var fix = function (o) { fixes[issues.length - 1] = o; };
        if (withdrawn) {
          if (status !== 'Not needed') issues.push((s.independent ? (ev.cancelled ? 'The game was cancelled' : !ev.offered ? 'The game isn’t offered any more' : 'The game no longer needs a field trip') : s.cancelled ? (ev.cancelled ? 'The event was cancelled' : 'This shift was cancelled') : 'This shift no longer needs a field trip') + ' after the form was ' + status.toLowerCase() + '. Withdraw it with the district, then mark it Not needed.');
        } else if (!studs.length) {
          if (status !== 'Not needed') issues.push('Nobody from ' + school + ' is scheduled any more. Withdraw the form if it was sent, then mark it Not needed.');
        } else if (!past) {
          if (school === '(no school)') { issues.push('Some students have no school in People › Roster.'); fix({ kind: 'school', student: (studs[0] || {}).key, students: studs.map(function (st) { return st.key; }) }); }
          else if (!campus || !str(campus['Campus Name']) || !str(campus['Campus ID'])) { issues.push('Add the campus name and number for ' + school + ' in Settings › General › Places › Campuses.'); fix({ kind: 'campus', school: school, field: campus && str(campus['Campus Name']) ? 'Campus ID' : 'Campus Name' }); }
          if (!venue) { issues.push(ev.venue ? 'Add the venue "' + ev.venue + '" in Settings › General › Places › Venues.' : 'The event has no venue.'); fix(ev.venue ? { kind: 'venueNew', venue: ev.venue } : { kind: 'eventVenue', event: ev.key }); }
          else if (type === 'Day' && !(str(venue['Street Address']) && str(venue.City) && str(venue.State) && str(venue.ZIP))) { issues.push('Finish the address for ' + str(venue.Venue) + ' in Settings › General › Places › Venues.'); fix({ kind: 'address', venue: str(venue.Venue), field: ['Street Address', 'City', 'State', 'ZIP'].filter(function (k) { return !str(venue[k]); })[0] }); }
          // 2.9.3: an Inactive, Graduated or Incoming student still on the crew would go on the district form.
          var gone = studs.filter(function (st) { return !st.active; });
          if (gone.length) { issues.push(gone.map(function (st) { return st.name; }).join(', ') + (gone.length > 1 ? ' are' : ' is') + ' not an active student. Take them off this shift, or set them Active in People › Roster.'); fix({ kind: 'student', field: 'Status', student: gone[0].key, students: gone.map(function (st) { return st.key; }) }); }
          var noId = studs.filter(function (st) { return !st.hasId; }).map(function (st) { return st.name; });
          if (noId.length) { issues.push('No district student ID for ' + noId.join(', ') + ' (People › their card › Show, then Edit).'); fix({ kind: 'id', student: studs.filter(function (st) { return !st.hasId; })[0].key }); }
          // The district form takes legal names; schedules and posts keep the names students go by.
          var noLegal = studs.filter(function (st) { return !st.firstName; }).map(function (st) { return st.name; });
          if (noLegal.length) { issues.push('No legal first name for ' + noLegal.join(', ') + '.'); var noLegalS = studs.filter(function (st) { return !st.firstName; }); fix({ kind: 'student', field: 'First Name', student: noLegalS[0].key, students: noLegalS.map(function (st) { return st.key; }) }); }
          var oddRe = /^[=+\-@\t\r]/, oddS = studs.filter(function (st) { return oddRe.test(st.firstName) || oddRe.test(st.last); }), odd = oddS.map(function (st) { return st.name; });
          if (odd.length) { issues.push('A name starts with a symbol (= + - @) for ' + odd.join(', ') + '. Fix it in People › Roster.'); fix({ kind: 'student', field: oddRe.test(oddS[0].firstName) ? 'First Name' : 'Last Name', student: oddS[0].key, sym: true, table: 'Students', keys: oddS.map(function (st) { return st.key; }), fields: ['First Name', 'Last Name'], what: odd.join(', ') }); }
          // 2.12.1: text from the Sheet goes into the CSV too; one starting with = + - @ would run as a formula in Excel.
          if (oddRe.test(str(ev.name))) { issues.push('The event name starts with a symbol (= + - @): "' + ev.name + '".'); fix({ kind: 'eventName', event: ev.key, sym: true, table: 'Events', keys: [ev.key], fields: ['Event Name'], what: 'the event name ' + ev.name }); }
          else if (venue && ['Form Name', 'Street Address', 'City'].some(function (k) { return oddRe.test(str(venue[k])); })) { var vk = ['Form Name', 'Street Address', 'City'].filter(function (k) { return oddRe.test(str(venue[k])); })[0]; issues.push('The ' + vk.toLowerCase() + ' of ' + str(venue.Venue) + ' starts with a symbol (= + - @). Fix it in Settings › General › Places › Venues.'); fix({ kind: 'address', venue: str(venue.Venue), field: vk, sym: true, table: 'Venues', keys: [str(venue.Venue)], fields: ['Form Name', 'Street Address', 'City'], what: str(venue.Venue) }); }
          var noLast = studs.filter(function (st) { return !st.last; }).map(function (st) { return st.name; });
          if (noLast.length) { issues.push('No last name for ' + noLast.join(', ') + '.'); fix({ kind: 'student', field: 'Last Name', student: studs.filter(function (st) { return !st.last; })[0].key }); }
          if (missing.length) { issues.push('Fill in ' + missing.join(', ') + ' in Settings › Crews › Field trip forms.'); fix({ kind: 'settings', missing: FT_REQUIRED.filter(function (k) { return !S(k); }) }); }
          // 2.49.1 (bug-check): every setting that goes into the CSV, not only names: one starting with = + - @ runs as a formula when the CSV is opened in Excel.
          var symK = Object.keys(M.settings || {}).filter(function (k) { return /^Field Trip /.test(k) && k !== 'Field Trip Form URL' && oddRe.test(str(M.settings[k])); });
          if (symK.length) { issues.push('A field trip setting starts with a symbol (= + - @): ' + symK.map(function (k) { return k.replace('Field Trip ', ''); }).join(', ') + '. Fix it in Settings › Crews › Field trip forms.'); fix({ kind: 'settings', missing: symK }); }
          // 2.19.1 (QA): FieldTrips.ahk turns away the whole batch for a count that isn't a whole number.
          var badCount = [['Field Trip Faculty Count', 'Faculty count'], ['Field Trip Non-Staff Count', 'Non-staff count']].filter(function (c) { return !/^\d+$/.test(str(S(c[0])).trim()); }).map(function (c) { return c[1]; });
          if (badCount.length) { issues.push(badCount.join(' and ') + ' must be a whole number (Settings › Crews › Field trip forms).'); fix({ kind: 'settings', setting: true, keys: [['Field Trip Faculty Count', 'Faculty count'], ['Field Trip Non-Staff Count', 'Non-staff count']].filter(function (c) { return badCount.indexOf(c[1]) >= 0; }).map(function (c) { return c[0]; }) }); }
          if (release >= ret) issues.push('The release time is not before the return time. Check the shift times.');
          // 2.25.1 bug-check: a date not confirmed yet isn't ready for the district form; neither is a Form URL typed in the Sheet that isn't a web address.
          if (ev.tentative && !ev.cancelled) { issues.push('The date isn’t confirmed yet. Tick Date confirmed in the event’s details first.'); fix({ kind: 'eventConfirm', event: ev.key }); }
          if (str(S('Field Trip Form URL')).trim() && !/^https:\/\/\S+$/i.test(str(S('Field Trip Form URL')).trim())) { issues.push('The Field Trip Form URL must start with https:// (Settings › Crews › Field trip forms).'); fix({ kind: 'settings', setting: true, keys: ['Field Trip Form URL'] }); }
          if (s.start.slice(11, 16) < earliest) notes.push('Call time ' + fmtTime(s.start) + ' is before the earliest release (' + fmtTime(earliest) + ').');
          if (bell.length && !periods) notes.push('Outside class periods. A form may not be needed.');
          var wd = weekday(day); if (wd === 0 || wd === 6) notes.push('Weekend. A form may not be needed.');
        }
        var vrow = venue || {}, crow = campus || {};
        var fp = hashText(JSON.stringify([day, name, school, type, str(crow['Campus Name']), str(crow['Campus ID']), str(vrow['Form Name']) || str(vrow.Venue), str(vrow['Street Address']), str(vrow.City), str(vrow.State), str(vrow.ZIP),
          release, ret, studs.map(function (st) { return st.key + ':' + st.firstName + ':' + st.last + ':' + st.idTail; }), S('Field Trip Faculty Count'), S('Field Trip Non-Staff Count'),
          S('Field Trip Itinerary'), S('Field Trip TEKS'), S('Field Trip Student Group'), S('Field Trip Sponsor ID'), S('Field Trip Sponsor Last Name'), S('Field Trip Sponsor Cell')]));
        // Past trips are history: settings changed later must not re-flag what was already filed.
        var changed = !past && !withdrawn && studs.length > 0 && !!(row && str(row['Export Hash']) && str(row['Export Hash']) !== fp && sent.indexOf(status) >= 0);
        if (changed) notes.unshift('Changed since it was exported' + (status === 'Exported' ? '' : ' and ' + status.toLowerCase()) + '. The district form may need a correction.');
        // Roster names keep the school and shift at the end, so two schools never share a file name.
        var stem = fileSafe(day + '_' + name).slice(0, 80).replace(/[ ._]+$/, '');
        out.push({ key: s.key + '|' + school, id: s.key + '-' + school.replace(/[^A-Za-z0-9]+/g, ''), shift: s, event: ev, school: school, campus: crow, venue: vrow, type: type,
          students: studs.map(function (st) { return { key: st.key, name: st.name, first: st.firstName, last: st.last, hasId: st.hasId, hasLegal: !!st.firstName }; }),
          date: day, release: release, depart: release, ret: ret, departDate: day, returnDate: ret.slice(0, 10), periods: periods, name: name,
          roster: stem + '_' + fileSafe(school) + '_' + s.key + '.xlsx', status: status, row: row, hash: fp, changed: changed, issues: issues, fixes: fixes, notes: notes,
          past: past, withdrawn: withdrawn, ready: !issues.length && !past && !withdrawn && studs.length > 0 });
      });
    });
    return out.sort(function (a, b) { return a.release.localeCompare(b.release) || a.school.localeCompare(b.school); });
  }
  /** Every value is one line: FieldTrips.ahk types values, and a line break would press Enter in the form. */
  function csvLine(row) { return row.map(function (v) { return '"' + String(v === undefined || v === null ? '' : v).replace(/\s*[\r\n]+\s*/g, ', ').replace(/\t/g, ' ').replace(/"/g, '""') + '"'; }).join(','); }
  /** The batch file FieldTrips.ahk reads: one line per student, UTF-8 with BOM, CRLF. ids = {studentKey: district ID} (server only). */
  function fieldTripCsv(M, reqs, ids) {
    var S = function (k) { return ftSetting(M, k); }, lines = [csvLine(FIELD_TRIP_HEADERS)];
    reqs.forEach(function (r) {
      r.students.forEach(function (st) {
        var rec = { SchemaVersion: '2', RequestID: r.id, EventDate: r.date, EventName: r.name, School: r.school, CampusName: str(r.campus['Campus Name']), CampusID: str(r.campus['Campus ID']),
          TripType: r.type, Venue: str(r.venue['Form Name']) || str(r.venue.Venue), Address: str(r.venue['Street Address']), City: str(r.venue.City), State: str(r.venue.State), Zip: str(r.venue.ZIP),
          DepartureDate: r.departDate, ReleaseTime: r.release.slice(11, 16), DepartureTime: r.depart.slice(11, 16), ReturnDate: r.returnDate, ReturnTime: r.ret.slice(11, 16), Periods: r.periods,
          StudentCount: r.students.length, FacultyCount: S('Field Trip Faculty Count'), NonStaffCount: S('Field Trip Non-Staff Count'), SponsorID: S('Field Trip Sponsor ID'),
          SponsorLastName: S('Field Trip Sponsor Last Name'), SponsorCell: S('Field Trip Sponsor Cell'), Itinerary: S('Field Trip Itinerary'), TEKS: S('Field Trip TEKS'), StudentGroup: S('Field Trip Student Group'),
          StudentID: str(ids[st.key]), FirstName: st.first, LastName: st.last, SackLunch: '', RosterFile: r.roster, FormURL: S('Field Trip Form URL'), ExportHash: r.hash };
        lines.push(csvLine(FIELD_TRIP_HEADERS.map(function (h) { return rec[h]; })));
      });
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }
  /** The roster the district form asks for, for filling a request by hand. */
  function fieldTripRosterCsv(r, ids) {
    return '﻿' + [csvLine(['Student ID#', 'Student First Name', 'Student Last Name', 'Sack Lunch'])].concat(r.students.map(function (st) { return csvLine([str(ids[st.key]), st.first, st.last, '']); })).join('\r\n') + '\r\n';
  }

  /** Build the CSV for chosen requests and the Field Trips rows that record the export.
   * Shared by Code.gs (real IDs) and the preview server (sample IDs). kind: 'batch' | 'roster'. */
  function fieldTripExport(db, M, keys, o) {
    o = o || {};
    var ids = {}; (db.Students || []).forEach(function (s) { ids[str(s['Student Key'])] = str(s['District Student ID']); });
    var want = {}; (keys || []).forEach(function (k) { want[k] = 1; });
    var pick = fieldTrips(M).filter(function (r) { return want[r.key]; });
    if (!pick.length) throw new Error('Nothing selected. Tick at least one request.');
    var bad = pick.filter(function (r) { return !r.ready; })[0];
    if (bad) throw new Error(bad.name + ' (' + bad.school + '): ' + (bad.issues[0] || (bad.past ? 'this trip is in the past.' : 'nothing to send.')));
    pick.forEach(function (r) {
      var seen = {};
      r.students.forEach(function (st) {
        var id = str(ids[st.key]);
        if (!id) throw new Error(st.name + ' has no district student ID in the Students tab.');
        if (seen[id]) throw new Error(st.name + ' and ' + seen[id] + ' have the same district student ID (ending ' + id.slice(-2) + '). Fix it on their People cards.');
        seen[id] = st.name;
      });
    });
    var stamp = str(o.now).replace(/\D/g, '');
    if (o.kind === 'roster') return { csv: fieldTripRosterCsv(pick[0], ids), filename: pick[0].roster.replace(/\.xlsx$/, '.csv'), changes: [], count: 1, students: pick[0].students.length };
    var changes = [];
    if (o.mark) pick.forEach(function (r) {
      var cur = r.row ? JSON.parse(JSON.stringify(r.row)) : null;
      var after = Object.assign({ 'Shift Key': r.shift.key, School: r.school, 'School Year': M.year, Status: 'To do', 'Exported At': '', 'Export Hash': '', 'Submitted At': '', Notes: '', 'Updated At': '' },
        cur || {}, { Status: 'Exported', 'Exported At': str(o.now), 'Export Hash': r.hash, 'Updated At': str(o.now) });
      changes.push({ table: 'Field Trips', key: r.shift.key + '|' + r.school, before: cur, after: after });
    });
    return { csv: fieldTripCsv(M, pick, ids), filename: 'FieldTrips_' + stamp.slice(0, 8) + '_' + stamp.slice(8, 12) + '.csv', changes: changes, count: pick.length,
      students: pick.reduce(function (n, r) { return n + r.students.length; }, 0) };
  }

  /* ---- R-138 part 1 (his Nov 12 approval, decision 3034): field trip attendance emailed to each high school's attendance office.
   * One email per school that had students field-tripped out for an event, from him, only on his press of Send: the event's
   * FieldTrips.ahk rows for that school's students plus an Attendance column. The server builds the file (real IDs) and sends;
   * the page sees IDs as ••12. Addresses: only on the district's domain, and only the ones in that school's setting. */
  var OFFICE_KEY = 'Attendance Office: ', OFFICE_READ_KEY = 'Attendance Office Read: ', OFFICE_PURPOSE = 'Attendance office';
  /** The district's web and staff email domain, from Hiring Staff Email Domain. No district is in the code, which is public. */
  function districtDomain(S) { var d = str((S || {})['Hiring Staff Email Domain']).trim().toLowerCase().replace(/^@+/, ''); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : 'example.invalid'; }
  function officeEastPage(S) { return 'https://wehs.' + districtDomain(S) + '/our-school/attendance-office'; }
  var OFFICE_WORDS = { Present: 'Present', Late: 'Present (late)', 'Left early': 'Present (left early)', Absent: 'Absent', Excused: 'Absent (excused)' };
  function officeOnDomain(a, S) { var at = a.lastIndexOf('@'); return at > 0 && a.slice(at + 1) === districtDomain(S) && /^[a-z0-9][a-z0-9._%+'-]*$/.test(a.slice(0, at)); }
  /** The school's attendance office addresses from its setting, lower case, only the district's own. */
  function officeAddresses(M, school) {
    return str(M.settings[OFFICE_KEY + school]).split(/[\s,;]+/).map(function (a) { return a.trim().toLowerCase(); }).filter(function (a, i, all) { return officeOnDomain(a, M.settings) && all.indexOf(a) === i; });
  }
  /** What in the school's setting isn't on the district's domain (shown under the box; never sent to). */
  function officeAddressBad(M, school) {
    return str(M.settings[OFFICE_KEY + school]).split(/[\s,;]+/).map(function (a) { return a.trim(); }).filter(function (a) { return a && !officeOnDomain(a.toLowerCase(), M.settings); });
  }
  /** true only for a district address that is in that school's attendance office setting. */
  function officeAddressOk(addr, school, M) {
    var a = str(addr).trim().toLowerCase();
    return officeAddresses(M, school).indexOf(a) >= 0;
  }
  /** East's attendance office page → the two clerks' addresses (first.last@ the district's domain), or [] when it shows anything but two
   * clerks or a name the rule can't turn into an address (then he types them). Reads the page's text only. */
  function officeNamesFromPage(html, S) {
    var text = str(html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(h\d|p|div|li|td|th|tr|span|strong|b|a|section|article|header|figcaption|dt|dd)>/gi, '\n')
      .replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#39;|&rsquo;|&#8217;/gi, '\'');
    var lines = text.split(/\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean), out = [], odd = false;
    lines.forEach(function (l, i) {
      if (!/^attendance clerk$/i.test(l) || i === 0) return;
      var parts = lines[i - 1].split(' ');
      if (parts.length !== 2 || !parts.every(function (p) { return /^[A-Za-z]+(-[A-Za-z]+)?$/.test(p); })) { odd = true; return; }
      out.push(parts.join('.').toLowerCase() + '@' + districtDomain(S));
    });
    return !odd && out.length === 2 && out[0] !== out[1] ? out : [];
  }
  /** The event's filed field trip requests by school, with each student's attendance. Returns [{ school, campus, reqs, rows:
   * [{ key, name, shift, shiftKey, mark, word, idTail }], unmarked, total, over (every shift has ended), sent (the last send or null) }]. */
  function officeTrips(M, eventKey, trips) {
    var filed = ['Exported', 'Submitted', 'Approved'], now = str(M.now).slice(0, 16), by = {};
    (trips || fieldTrips(M)).forEach(function (r) {
      if (!r.event || r.event.key !== eventKey || r.shift.independent || r.withdrawn || filed.indexOf(r.status) < 0 || !r.students.length || r.school === '(no school)') return;
      (by[r.school] = by[r.school] || []).push(r);
    });
    return Object.keys(by).sort().map(function (school) {
      var reqs = by[school], rows = [];
      reqs.forEach(function (r) {
        r.students.forEach(function (st) {
          var a = M.attendance[r.shift.key + '|' + st.key], mark = a ? str(a.Status) : '', stu = M.studentByKey[st.key] || {};
          rows.push({ key: st.key, name: st.name, first: st.first, last: st.last, shift: r.shift.distinct ? r.shift.name : r.shift.label || r.name, shiftKey: r.shift.key, mark: mark, word: OFFICE_WORDS[mark] || '', idTail: str(stu.idTail) });
        });
      });
      var c = reqs[0].campus || {};
      return { school: school, campus: str(c['Campus Name']) || school, reqs: reqs, rows: rows, total: rows.length,
        unmarked: rows.filter(function (x) { return !x.word; }).length, over: reqs.every(function (r) { return str(r.shift.end).slice(0, 16) <= now; }),
        sent: officeSent(M.db, eventKey, school) };
    });
  }
  /** The last send of this event's attendance to that school's office (from Messages), or null. */
  function officeSent(db, eventKey, school) {
    var mark = eventKey + '|' + school, last = null;
    ((db && db.Messages) || []).forEach(function (m) {
      if (str(m.Purpose) !== OFFICE_PURPOSE || str(m.Action) !== 'Emailed' || str(m.Notes).split(' · ')[0] !== mark) return;
      if (!last || str(m['Sent At']) > str(last.at)) last = { at: str(m['Sent At']), to: str(m.Recipients) };
    });
    return last;
  }
  /** The email: subject, body and the file's name (the same in the page's window, the server and the preview). */
  function officeMail(M, ev, o) {
    var when = fmtDate(ev.date);
    var n = o.rows.length, present = o.rows.filter(function (x) { return /^Present/.test(x.word); }).length;
    return { subject: 'Field trip attendance: ' + ev.name + ' (' + when + ') · ' + o.campus,
      body: 'Hello,\n\nAttached is the attendance for the ' + (str(M.settings['Program Name']) || 'PiRaiders') + ' students from ' + o.campus + ' who were field-tripped out for ' + ev.name + ' on ' + when + ': ' +
        n + ' student' + (n === 1 ? '' : 's') + ', ' + present + ' present. The last column, Attendance, says whether each student was there.\n\nThank you!',
      filename: fileSafe('Attendance_' + ev.date + '_' + ev.name).slice(0, 80).replace(/[ ._]+$/, '') + '_' + fileSafe(o.school) + '.csv' };
  }
  /** The file: exactly fieldTripCsv's columns and rows for those requests, plus Attendance; every cell neutralized against
   * formulas (this file is for Excel, not FieldTrips.ahk). ids = {studentKey: district ID} (server only). */
  function officeCsv(M, o, ids) {
    var S = function (k) { return ftSetting(M, k); }, lines = [FIELD_TRIP_HEADERS.concat(['Attendance']).map(csvCell).join(',')];
    o.reqs.forEach(function (r) {
      r.students.forEach(function (st) {
        var row = o.rows.filter(function (x) { return x.key === st.key && x.shiftKey === r.shift.key; })[0] || {};
        var rec = { SchemaVersion: '2', RequestID: r.id, EventDate: r.date, EventName: r.name, School: r.school, CampusName: str(r.campus['Campus Name']), CampusID: str(r.campus['Campus ID']),
          TripType: r.type, Venue: str(r.venue['Form Name']) || str(r.venue.Venue), Address: str(r.venue['Street Address']), City: str(r.venue.City), State: str(r.venue.State), Zip: str(r.venue.ZIP),
          DepartureDate: r.departDate, ReleaseTime: r.release.slice(11, 16), DepartureTime: r.depart.slice(11, 16), ReturnDate: r.returnDate, ReturnTime: r.ret.slice(11, 16), Periods: r.periods,
          StudentCount: r.students.length, FacultyCount: S('Field Trip Faculty Count'), NonStaffCount: S('Field Trip Non-Staff Count'), SponsorID: S('Field Trip Sponsor ID'),
          SponsorLastName: S('Field Trip Sponsor Last Name'), SponsorCell: S('Field Trip Sponsor Cell'), Itinerary: S('Field Trip Itinerary'), TEKS: S('Field Trip TEKS'), StudentGroup: S('Field Trip Student Group'),
          StudentID: str(ids[st.key]), FirstName: st.first, LastName: st.last, SackLunch: '', RosterFile: r.roster, FormURL: S('Field Trip Form URL'), ExportHash: r.hash };
        lines.push(FIELD_TRIP_HEADERS.map(function (h) { return rec[h]; }).concat([row.word || 'Not marked']).map(function (v) { return csvCell(String(v === undefined || v === null ? '' : v).replace(/\s*[\r\n]+\s*/g, ', ')); }).join(','));
      });
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }
