/* PiRaiders Core, part 08: Data check and Fix it for me (R-37). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0 (1996): an undated rollover copy is info (dateTbs), not a missing date. */
  /* ------------------------------------------------------------------ data check */
  function healthCheck(db, M) {
    var out = [];
    // field (2.9.0): the box that fixes it, so Setup › Data check can put the cursor there.
    // 2.34.0 (R-37): every problem has a code and a stable id, so This is fine (decision 1007) and the fixes find it again.
    var fine = checksFine(M.settings, M.year);
    var add = function (level, area, text, ref, field, code, extra) {
      var id = (code || 'misc') + ':' + (ref || '') + (extra ? '|' + extra : ''), hide = level !== 'error' && fine[id];
      out.push({ level: hide ? 'hidden' : level, was: level, area: area, text: text, ref: ref || '', field: field || '', code: code || '', id: id, extra: extra || '', fine: !!hide });
    };
    Object.keys(KEYS).forEach(function (t) {
      if (t === 'Settings' || !db[t]) return;
      var seen = {};
      db[t].forEach(function (r) {
        var k = rowKey(t, r); if (!k.replace(/\|/g, '')) return;
        if (seen[k]) add('error', t, 'Duplicate key ' + k + ' in ' + t + '.', k, '', 'dupKey', t + '#' + seen[k]);
        seen[k] = (seen[k] || 0) + 1;
      });
    });
    var emails = {};
    M.students.forEach(function (s) {
      if (!s.active) return;
      if (!s.email) add('warn', 'Students', s.name + ' has no student email, so form answers cannot be matched.', s.key, 'Student Email', 'noEmail');
      else if (emails[s.email]) add('error', 'Students', s.name + ' and ' + emails[s.email].name + ' share ' + s.email + '.', s.key, 'Student Email', 'sharedEmail', emails[s.email].key);
      else emails[s.email] = s;
      if (!s.grad) add('warn', 'Students', s.name + ' has no graduation year, so grade cannot be shown.', s.key, 'Graduation Year', 'noGrad');
      if (s.active && !s.first) add('warn', 'Students', s.name + ' has no first season year, so the year 1 rules (camera rotation, senior fast track) skip them.', s.key, 'First Season Year', 'noFirst');
    });
    // B-05 (2.107.1): a Students row with a name but no Student Key is skipped by the whole app; say so instead of nothing
    (db.Students || []).forEach(function (r) {
      if (str(r['Student Key'])) return;
      var nm = str(r['Scheduling Name']) || [str(r['First Name']), str(r['Last Name'])].filter(Boolean).join(' ');
      if (nm) add('warn', 'Students', nm + ' has no Student Key, so the app skips that row (no crews, answers or hours). Type a key in the Students tab of the Sheet, or remove the row and add them again in Settings › People.', '', '', 'noKey', nm);
    });
    // B-05 (2.107.1): Hours Credited counts as typed; flag a negative number (the Hours report takes it off) and one far above the shift
    Object.keys(M.attendance).forEach(function (k) {
      var a = M.attendance[k], sh = M.shiftByKey[k.split('|')[0]], st = M.studentByKey[k.split('|')[1]], hc = str(a['Hours Credited']).trim();
      if (!sh || !st || !/^-?\d*\.?\d+$/.test(hc)) return;
      var h = Number(hc), cap = sh.hours ? sh.hours + 2 : 16;
      if (h < 0) add('warn', 'Attendance', st.name + ' on ' + sh.label + ' (' + fmtDate(sh.date) + ') has ' + hc + ' hours credited. A negative number takes hours off in the Hours report; type the hours they worked.', sh.key, '', 'hoursNeg', st.key);
      else if (h > cap) add('warn', 'Attendance', st.name + ' on ' + sh.label + ' (' + fmtDate(sh.date) + ') has ' + hc + ' hours credited' + (sh.hours ? ' on a ' + fmtHours(sh.hours) + ' shift' : '') + '. Check it isn’t a typo; it counts as typed.', sh.key, '', 'hoursHigh', st.key);
    });
    Object.keys(M.attendance).forEach(function (k) {
      var a = M.attendance[k], sh = M.shiftByKey[k.split('|')[0]], st = M.studentByKey[k.split('|')[1]];
      if (!sh || !st || str(a.Status) !== 'Left early' || str(a['Hours Credited']).trim() !== '' || isDT(a['Check Out'])) return;  // 2.52.0 bug-check: a space isn't hours
      add('warn', 'Attendance', st.name + ' left early on ' + sh.label + ' (' + fmtDate(sh.date) + '). Add a check-out time or hours credited; it counts as half the shift until then.', sh.key, '', 'leftEarly', st.key);
    });
    var venueSet = {}; (db.Venues || []).forEach(function (v) { venueSet[norm(v.Venue)] = 1; });
    M.events.forEach(function (e) {
      if (e.old) return;  // 2.29.0 QA (869): old data is shown as far as it goes, never a Data check problem
      if (!isDate(e.date) && e.tentative && !e.cancelled && ROLL_COPY_RE.test(e.notes)) add('info', 'Events', e.name + ': date to be set (copied from last year). Set it on the event, or let Ask for dates or the district calendar’s Check now find it.', e.key, 'Event Date', 'dateTbs');  // 2.81.0 (your Change on 1996)
      else if (!isDate(e.date)) add('error', 'Events', e.name + ' has no event date.', e.key, 'Event Date', 'noDate');
      var notOurs = e.cancelled ? '' : notOurGame({ name: e.name, away: e.away, type: e.type }, M);  // 2.23.0 (675, 681)
      if (notOurs) add('error', 'Events', e.name + ' looks like ' + notOurs + '. PiRaiders never schedules JV, freshman or away games: cancel it or delete it.', e.key, 'Event Name', 'notOurs');
      if ((db.Venues || []).length && e.venue && !venueSet[norm(e.venue)] && !e.cancelled) add('warn', 'Events', e.name + ': venue "' + e.venue + '" is not in Settings › General › Places › Venues.', e.key, 'Venue', 'venueUnknown');
      if (e.independent && !isTime(e.start)) { if (!e.cancelled) add('info', 'Events', e.name + ' (' + fmtDate(e.date) + '): time to be confirmed.', e.key, 'Event Start', 'timeTbc'); }  // 2.13.0: an independent game waits for its time
      else if (!isTime(e.start) || !isTime(e.end)) add('error', 'Events', e.name + ' needs a start and end time.', e.key, isTime(e.start) ? 'Event End' : 'Event Start', 'noTimes');  // 2.29.0 QA: old data often has no end time (869)
      if (!M.types[e.type]) add('warn', 'Events', e.name + ' uses event type "' + e.type + '", which is not in Event Types.', e.key, 'Event Type', 'typeUnknown');
      if (!e.shifts.length && !e.cancelled && !e.independent) add('warn', 'Events', e.name + ' has no shifts, so nobody can be scheduled.', e.key, '', 'noShifts');
      if (e.independent && !e.cancelled && e.shifts.some(function (s) { return !s.cancelled && s.status !== 'Completed'; })) add('warn', 'Events', e.name + ' (' + fmtDate(e.date) + ') is independent filming but still has crew shifts. Cancel them in the game’s details (Independent › Games › List), or move ' + e.type + ' back to Crews in Settings › Independent › Sports › Staffing.', e.key, '', 'indShifts');  // 2.13.0: a type switched to Independent
      if (e.tentative && !e.cancelled && isDate(e.date) && !(e.date < dayOf(M.now))) add('info', 'Events', e.name + ' (' + fmtDate(e.date) + ') is tentative. Confirm the date.', e.key, 'Event Date', 'tentative');  // a past one: eventChecks
      if (e.broadcast && !e.cancelled && e.bStart && e.bEnd && dayOf(e.bStart) !== dayOf(e.bEnd)) add('warn', 'Events', e.name + ': broadcast crosses midnight; BoxCast import needs a same-day end.', e.key, '', 'bcMidnight');
      if (e.broadcast && !e.cancelled && e.bStart && e.bEnd && e.bEnd <= e.bStart) add('error', 'Events', e.name + ': broadcast ends before it starts. Check the event type\'s fixed end or the overrides.', e.key, '', 'bcBackwards');
      var yr = M.yearRow;
      if (isDate(e.date) && isDate(yr['First Day']) && isDate(yr['Last Day']) && (e.date < yr['First Day'] || e.date > yr['Last Day'])) add('warn', 'Events', e.name + ' (' + e.date + ') falls outside ' + M.year + '.', e.key, 'Event Date', 'outsideYear');
      var groups = {};
      e.shifts.forEach(function (s) {
        var k = s.start + s.end; if (s.cancelled || !k) return;
        if (groups[k]) add('warn', 'Shifts', e.name + ': ' + groups[k] + ' and ' + (s.name || s.key) + ' have identical times. Split them if they are different halves.', s.key, '', 'sameTimes');
        groups[k] = s.name || s.key;
      });
    });
    M.shifts.forEach(function (s) {
      if (s.event && s.event.old) return;  // 2.29.0 QA (869)
      if (!s.start || !s.end) add('error', 'Shifts', s.label + ' has no work times.', s.key, 'Timing', 'shiftNoTimes');
      else if (s.end <= s.start) add('error', 'Shifts', s.label + ' ends before it starts.', s.key, 'Timing', 'shiftBackwards');
      if (s.mode !== 'Everyone' && !s.needed.length && !s.cancelled) add('warn', 'Crew', s.label + ' needs no roles. Check Crew Templates for ' + s.event.type + '.', s.key, '', 'noRoles');
    });
    // Q-099: a type a calendar sent with web codes in its name ("Track &amp; Field"): Rename it puts it right (typeRenameOps).
    // Review: a type other school years still use keeps its row (the page holds one year), so once renamed it is listed no more.
    (db['Event Types'] || []).forEach(function (t) {
      var name = str(t['Event Type']), fixed = typeEntityName(name); if (!fixed) return;
      var kept = typeKeptForPast(M, name);
      if (kept && M.types[fixed] && !typeUsedThisYear(db, M, name)) return;
      add('warn', 'Event Types', 'The event type “' + name + '” came in from a calendar with web code in its name. It should read “' + fixed + '”' +
        (M.types[fixed] ? ', which you already have: Rename it moves its games and calendar links there.' : '.') +
        (kept ? ' Other school years’ games keep the old name, so it stays in your list for them.' : ''), name, '', 'typeEntity', fixed);
    });
    var mapped = {};
    (db['Form Map'] || []).forEach(function (q) { mapped[str(q['Shift Key'])] = 1; });
    M.activeShifts.forEach(function (s) {
      if (!mapped[s.key] && !s.event.tentative && s.end > M.now) add('warn', 'Forms', s.label + ' (' + fmtDate(s.date) + ') is not on the ' + s.form + ' form yet. Use Availability › Forms › Add new shifts to forms.', s.key, '', 'notOnForm');
    });
    var movedSaid = {};
    (db['Form Map'] || []).forEach(function (q) {
      var s = M.shiftByKey[str(q['Shift Key'])];
      if (str(q['School Year']) !== M.year) return;
      if (!s) add('warn', 'Forms', 'A form question points to shift ' + q['Shift Key'] + ', which no longer exists.', str(q['Shift Key']), '', 'formOrphan', str(q['Form ID']) + '|' + str(q['Question ID']));
      else if ((M.formRetimed || {})[s.key] && !movedSaid[s.key] && (movedSaid[s.key] = 1)) add('warn', 'Forms', (M.formMoved || {})[s.key] ? s.label + ' times changed after students answered. Availability › Forms › Add new shifts to forms puts the new time on its question.' :
        s.label + ': the form question still shows the old time (answers stay). Availability › Forms › Add new shifts to forms puts the new time on it.', s.key, '', 'formMoved');  // 2.36.0 (R-49)
    });
    Object.keys(M.templates).forEach(function (t) {
      M.templates[t].forEach(function (k) { if (!M.roleByKey[k]) add('warn', 'Crew', 'Crew template ' + t + ' lists unknown role ' + k + '.', k, '', 'tplRole', t); });
    });
    M.issues.forEach(function (i) { add(i.level, 'Assignments', i.text, i.shift, '', 'crewIssue', hashText(i.text)); });
    // 2.12.0 (R-04): the event checks the Grid shows. One you marked This is fine is listed as hidden.
    eventChecks(M).forEach(function (p) { var x = { level: p.hidden ? 'hidden' : p.level, was: p.level, area: p.shift ? 'Shifts' : 'Events', text: p.text, ref: p.shift || p.event, field: p.field, check: p.id, event: p.event, code: p.code, other: p.other || '', id: 'ev:' + p.event + '|' + p.id }; out.push(x); });
    // R-181 (row 24u): a sponsor's ad and the same file kept apart (on games with no sponsor, or a second ad of the same sponsor)
    if (M.sponsorByKey) sponsorTwins(M).forEach(function (t) {
      var sp = M.sponsorByKey[t.sponsor]; if (!sp) return;
      var onG = t.otherGames ? ' on ' + plural(t.otherGames, 'game') : '';
      add('warn', 'Sponsors', sp.name + ': “' + t.name + '” is one of its ads' + (t.keepGames ? ' (on ' + plural(t.keepGames, 'game') + ')' : '') + (t.sure ? ', and the same file is also ' : ', and a file with the same name is ') +
        (t.otherHasSponsor ? 'a second ad' + onG : onG.slice(1) + (t.sure ? ' as a separate file' : ' with no sponsor')) + '. Make them one?', t.keep, '', 'sponsorTwin', t.other);
    });
    var actives = (db['School Years'] || []).filter(function (y) { return str(y.Status) === 'Active'; });
    if (actives.length !== 1) add('error', 'School Years', 'Exactly one school year should be Active (found ' + actives.length + ').', '', '', 'activeYears');
    return out;
  }

  /* ------------------------------------------------------------------ fixes (2.34.0, R-37)
   * Every problem gets one of three buttons (decision 997): Fix (the app changes it, no question), Choose (one answer
   * on the spot) or Show me (lands on the box that fixes it). fixFor / tripFix / boxFix describe the button; fixOps turns a
   * Fix, or a Choose with its answer, into row changes the page commits as unsaved changes with Undo (decision 998).
   * Fix all (decision 999) runs only kind 'fix', plus Choose groups you answer on its check screen; it never touches what
   * students, the district or BoxCast saw, emails, deletes a row you made, or decides a fact only you know (1000, 1006). */
  var CHECKS_FINE_PREFIX = 'Checks Fine: ';
  /** This is fine on a Data check warning (decision 1007): Settings › "Checks Fine: <year>" = JSON list of problem ids. */
  function checksFine(S, year) {
    var o = {}, v = str(S && S[CHECKS_FINE_PREFIX + year]);
    if (v) { try { (JSON.parse(v) || []).forEach(function (id) { if (str(id)) o[str(id)] = 1; }); } catch (e) { /* hand-typed: ignore */ } }
    return o;
  }
  function checksFineValue(S, year, id, on) {
    var o = checksFine(S, year); if (on) o[str(id)] = 1; else delete o[str(id)];
    var a = Object.keys(o).sort(); return a.length ? JSON.stringify(a) : '';
  }
  /** = + - @ (and tab) at the start of a name: a spreadsheet would run it as a formula (decision 1005: removed as you type). */
  var LEAD_SYM_RE = /^[=+\-@\uFF1D\uFF0B\uFF0D\uFF20\t\r]/;  // backlog B-01: the full-width ＝ ＋ － ＠ too
  function noLeadSym(v) { return str(v).replace(/^[=+\-@\uFF1D\uFF0B\uFF0D\uFF20\t\r\s]+/, ''); }  // bug-check: "= -Ana" → "Ana" in one go
  /** The parts of an event's Import Note that still apply (decision 1005): a part whose problem is gone clears itself. */
  function importNoteOpen(M, ev) {
    var note = str(ev && ev.importNote).trim(); if (!note) return '';
    var schools = {}; (M.db.Lists || []).forEach(function (l) { if (str(l.Schools)) schools[norm(l.Schools)] = 1; });
    var venues = {}; (M.db.Venues || []).forEach(function (v) { if (str(v.Venue)) venues[norm(v.Venue)] = 1; });
    // bug-check: the known parts are matched whole first ("St. Mark Stadium" has a full stop inside); the rest is kept as written.
    var parts = [], rest = note;
    [/Venue "[^"]*" isn’t in [^.]*\./g, /Home school "[^"]*" isn’t in [^.]*\./g, /No start time[^.]*\./g, /Marked cancelled on the schedule\./g].forEach(function (re) {
      rest = rest.replace(re, function (m) { parts.push(m.trim()); return ' '; });
    });
    rest = rest.replace(/\s+/g, ' ').trim(); if (rest) parts.push(rest);
    return parts.filter(function (p) {
      var m = /^Venue "(.+)" isn’t in /.exec(p);
      if (m) return !ev.venue || (norm(ev.venue) === norm(m[1]) && !venues[norm(ev.venue)]);  // gone once that venue is listed, or the event uses another (verification)
      m = /^Home school "(.+)" isn’t in /.exec(p);
      if (m) return !ev.home || !schools[norm(ev.home)];  // gone once the event has a home school from your list
      if (/^No start time\b/.test(p)) return !(ev.start && (ev.independent || ev.shifts.length));
      if (/^Marked cancelled on the schedule\b/.test(p)) return !ev.cancelled;
      return true;
    }).join(' ');
  }
  /** The live shifts of an event that start before the last bell on a school day (the schoolDay check). */
  function schoolDayShifts(M, ev) {
    var cd = classDays(M), off = daysOffSet(M.settings['Hiring Days Off']);
    return ev.shifts.filter(function (s) { return !s.cancelled && s.start && isSchoolDay(M, s.date, cd, off) && timeMin(s.start.slice(11)) < lastBell(M, ev.home); });
  }
  /** The fix button for a Data check problem (a healthCheck row). null = nothing to offer but Open. */
  function fixFor(M, p) {
    var ev = M.eventByKey[p.event || p.ref] || (M.shiftByKey[p.ref] ? M.shiftByKey[p.ref].event : null), c = p.code;
    if (c === 'noShifts' && ev && ev.startDT && ev.endDT) return { kind: 'fix', code: 'addShift', event: ev.key, label: 'Add a shift', group: 'addShift', what: ev.name + ' (' + fmtDate(ev.date) + '): add a shift with its type’s crew and times' };
    if (c === 'tplRole') return { kind: 'fix', code: 'tplRole', type: p.extra, role: p.ref, label: 'Remove it', group: 'tplRole', what: p.extra + ' crew template: take out the role ' + p.ref };
    if (c === 'formOrphan') return { kind: 'fix', code: 'formForget', shift: p.ref, q: p.extra, label: 'Forget it', group: 'formForget', what: 'Stop reading the form question for deleted shift ' + p.ref + ' (it stays on the Google Form)' };
    if (c === 'imported' && ev) return { kind: 'choose', code: 'clearNote', event: ev.key, label: 'Clear the note', what: ev.name + ' (' + fmtDate(ev.date) + '): clear its import note' };  // bug-check: a part still open is yours to judge, never Fix all
    if (c === 'venueUnknown' && ev) return { kind: 'choose', code: 'venue', venue: ev.venue, group: 'venue:' + norm(ev.venue), groupText: 'Venue "' + ev.venue + '" isn’t in your Venues list' };
    if ((c === 'tentative' || c === 'pastTentative') && ev) return { kind: 'choose', code: 'confirm', event: ev.key, group: 'confirm:' + c, groupText: c === 'tentative' ? 'Dates not confirmed yet' : 'Over, but the date was never confirmed' };
    if (c === 'notOurs' && ev) return { kind: 'choose', code: 'notOurs', event: ev.key };
    if (c === 'typeUnknown' && ev) return { kind: 'choose', code: 'type', type: ev.type, group: 'type:' + ev.type, groupText: 'Event type "' + ev.type + '" isn’t in Event Types' };
    if (c === 'noChannel' && ev) return { kind: 'choose', code: 'channel', event: ev.key, school: ev.home, group: 'channel:' + ev.home, groupText: 'Broadcast with no channel' + (ev.home ? ' (' + ev.home + ')' : '') };
    if (c === 'duplicate' && ev && M.eventByKey[p.other]) return { kind: 'choose', code: 'duplicate', event: ev.key, other: p.other };
    if (c === 'schoolDay' && ev) return { kind: 'choose', code: 'schoolDay', event: ev.key, group: 'schoolDay', groupText: 'School-day shifts with no field trip form', what: ev.name + ' (' + fmtDate(ev.date) + '): needs a field trip form' };
    if (c === 'notOnForm' || c === 'formMoved') return { kind: 'choose', code: 'forms', group: 'forms', groupText: c === 'notOnForm' ? 'Shifts not on the form yet' : 'Shift times changed after students answered' };
    if (c === 'leftEarly') return { kind: 'choose', code: 'leftEarly', shift: p.ref, student: p.extra };
    if (c === 'sponsorAd' && ev && M.sponsorByKey && M.sponsorByKey[p.other]) return { kind: 'fix', code: 'sponsorAd', event: ev.key, sponsor: p.other, label: 'Add', group: 'sponsorAd', what: ev.name + ' (' + fmtDate(ev.date) + '): put ' + M.sponsorByKey[p.other].name + '’s ad on it' };  // 2.46.0 (1338)
    if (c === 'typeEntity' && p.extra) return { kind: 'choose', code: 'typeEntity', type: p.ref, to: p.extra, label: 'Rename it', what: 'Rename the event type “' + p.ref + '” to “' + p.extra + '”' };  // Q-099: yours to press (it can fold into a type you have)
    if (c === 'sponsorTwin') return { kind: 'choose', code: 'sponsorTwin', keep: p.ref, other: p.extra, label: 'Make them one', what: 'Make the two sponsor files one ad' };  // R-181: yours to press (never Fix all: a same-name match is a guess)
    return { kind: 'show', code: c };
  }
  /** The fix for field trip problem i on request r (Files › Field trips). f is r.fixes[i]. */
  function tripFix(M, r, f, text) {
    if (r.withdrawn || /mark it Not needed\.$/.test(str(text))) return { kind: 'choose', code: 'ftNotNeeded', req: r.key, never: true };
    if (!f) return null;
    if (f.sym) return { kind: 'fix', code: 'symbol', table: f.table, keys: f.keys, fields: f.fields, label: 'Remove the symbol', group: 'symbol', what: 'Take = + - @ off the start of ' + f.what };
    if (f.setting) return { kind: 'fix', code: 'ftDefault', keys: f.keys, label: 'Use the default', group: 'ftDefault', what: f.keys.map(function (k) { return k.replace('Field Trip ', '') + ' back to ' + (FT_DEFAULTS[k] || ''); }).join(', ') };
    if (f.kind === 'venueNew') return { kind: 'choose', code: 'venue', venue: f.venue, group: 'venue:' + norm(f.venue), groupText: 'Venue "' + f.venue + '" isn’t in your Venues list' };
    if (f.kind === 'address') return { kind: 'choose', code: 'venueEdit', venue: f.venue, field: f.field, group: 'venueEdit:' + norm(f.venue), groupText: 'Finish the address for ' + f.venue };
    if (f.kind === 'eventConfirm') return { kind: 'choose', code: 'confirm', event: f.event, group: 'confirm:tentative', groupText: 'Dates not confirmed yet' };
    if (f.kind === 'student' && f.field === 'Status') return { kind: 'choose', code: 'ftInactive', students: f.students || [f.student], shift: r.shift.key, req: r.key, what: 'Set ' + (f.students || [f.student]).map(function (k) { return (M.studentByKey[k] || {}).name || k; }).join(', ') + ' Active' };
    if (f.kind === 'school' || (f.kind === 'student' && f.field === 'First Name')) return { kind: 'choose', code: 'ftPeople', students: f.students || [f.student], group: 'ftPeople' };
    return { kind: 'show', code: f.kind };
  }
  /** The fix for one BoxCast error. */
  function boxFix(M, e, text) {
    if (/Override isn’t a time/.test(text) && isDate(e.event.date)) return { kind: 'fix', code: 'bcOverride', event: e.key, label: 'Clear the override', group: 'bcOverride', what: e.name + ': clear its Broadcast Start/End Override' };
    var own = str(e.event.row['Broadcast Channel']);  // bug-check: the event's own channel wins over its school's, so that's the one to change
    if (/is not in Lists/.test(text) && own) return { kind: 'choose', code: 'channel', event: e.key, school: '', group: 'channelBad:' + norm(own), groupText: 'Channel "' + own + '" isn’t in your channel list' };
    if (/^Pick a broadcast channel|is not in Lists/.test(text)) return { kind: 'choose', code: 'channel', event: e.key, school: e.event.home, group: 'channel:' + e.event.home, groupText: 'Broadcast with no channel' + (e.event.home ? ' (' + e.event.home + ')' : '') };
    return { kind: 'show', code: 'boxcast', event: e.key, field: /Crosses midnight/.test(text) ? 'Broadcast End Override' : 'Event Start' };
  }
  /** Row changes for a fix. fx: from fixFor/tripFix/boxFix. ans: the answer for a Choose (see each code).
   * o.key(table) gives a new key (the page's H.newKey); o.now is the time stamp. Returns [{ t: 'put'|'patch'|'del', table, key, row|fields }]. */
  function fixOps(M, fx, ans, o) {
    o = o || {}; ans = ans || {};
    var ops = [], now = o.now || M.now, db = M.db;
    var patch = function (table, key, fields) { ops.push({ t: 'patch', table: table, key: key, fields: fields }); };
    var setRow = function (k, v) { var cur = (db.Settings || []).filter(function (x) { return str(x.Setting) === k; })[0]; if (cur) patch('Settings', k, { Value: v }); else ops.push({ t: 'put', table: 'Settings', key: k, row: { Setting: k, Value: v, Notes: '' } }); };
    var ev = M.eventByKey[fx.event];
    switch (fx.code) {
      case 'addShift': {
        if (!ev || !ev.startDT || !ev.endDT || ev.shifts.length) return [];
        var rows = newEventRows(M, { name: ev.name, type: ev.type, date: ev.date, start: str(ev.row['Event Start']), end: str(ev.row['Event End']) }, { event: ev.key, shift: o.key ? o.key('Shifts') : nextKey('Shifts', db.Shifts || [], []) }, now);
        if (rows.shift) ops.push({ t: 'put', table: 'Shifts', key: rows.shift['Shift Key'], row: rows.shift });
        break;
      }
      case 'tplRole': patch('Crew Templates', fx.type + '|' + fx.role, { Included: false }); break;
      case 'formForget':
        (db['Form Map'] || []).forEach(function (q) { if (str(q['Shift Key']) === fx.shift && !M.shiftByKey[fx.shift] && str(q['School Year']) === M.year && (!fx.q || fx.q === str(q['Form ID']) + '|' + str(q['Question ID']))) ops.push({ t: 'del', table: 'Form Map', key: str(q['Form ID']) + '|' + str(q['Question ID']) }); });
        break;
      case 'clearNote': if (ev) patch('Events', ev.key, { 'Import Note': '' }); break;
      case 'symbol':
        (fx.keys || []).forEach(function (k) {
          var row = rowByKey(db, fx.table, k); if (!row) return; var f = {};
          (fx.fields || []).forEach(function (c) { if (LEAD_SYM_RE.test(str(row[c])) && noLeadSym(row[c])) f[c] = noLeadSym(row[c]); });  // never to blank: that's a box for you
          if (Object.keys(f).length) patch(fx.table, k, f);
        });
        break;
      case 'ftDefault': (fx.keys || []).forEach(function (k) { setRow(k, FT_DEFAULTS[k] || ''); }); break;
      case 'bcOverride': if (ev && isDate(ev.date)) { var bf = {}; ['Broadcast Start Override', 'Broadcast End Override'].forEach(function (c) { var v = str(ev.row[c]); if (v && !isDT(ev.date + 'T' + normTime(v))) bf[c] = ''; }); if (Object.keys(bf).length) patch('Events', ev.key, bf); } break;  // the same rule as the BoxCast error (bBad)
      case 'confirm': (ans.events || [fx.event]).forEach(function (k) { var e = M.eventByKey[k]; if (e && e.tentative) patch('Events', k, { Tentative: false }); }); break;
      case 'venue': {
        // ans.add: { Venue, 'Form Name', 'Home School', 'Street Address', City, State, ZIP } (a new row) · ans.pick: an existing venue's name
        var on = M.events.filter(function (e) { return !e.old && norm(e.venue) === norm(fx.venue); });
        if (ans.add) {
          var name = cleanText(ans.add.Venue || fx.venue);
          if (!(db.Venues || []).some(function (v) { return norm(v.Venue) === norm(name); }))
            ops.push({ t: 'put', table: 'Venues', key: name, row: { Venue: name, 'Form Name': noLeadSym(ans.add['Form Name'] || name), 'Home School': str(ans.add['Home School']), 'Street Address': noLeadSym(ans.add['Street Address']), City: noLeadSym(ans.add.City), State: str(ans.add.State).toUpperCase(), ZIP: str(ans.add.ZIP), Notes: '' } });
          if (name !== fx.venue) on.forEach(function (e) { patch('Events', e.key, { Venue: name }); });
          if (fx.setEvent && M.eventByKey[fx.setEvent] && str(M.eventByKey[fx.setEvent].row.Venue) !== name && !on.some(function (e) { return e.key === fx.setEvent; })) patch('Events', fx.setEvent, { Venue: name });  // New venue… from an event's Venue box
        } else if (ans.pick) {
          var hit = (db.Venues || []).filter(function (v) { return norm(v.Venue) === norm(ans.pick); })[0];
          if (hit) on.forEach(function (e) { if (str(e.row.Venue) !== str(hit.Venue)) patch('Events', e.key, { Venue: str(hit.Venue) }); });
          // 2.47.0 (R-67): Match to a venue I already have is remembered (Settings › Import Names), so later imports that say this name match it by themselves.
          if (hit && ans.remember !== false && norm(fx.venue) && norm(fx.venue) !== norm(hit.Venue)) {
            var vm = importMemo(o.settings || M.settings); if (vm['venue:' + norm(fx.venue)] !== str(hit.Venue)) { vm['venue:' + norm(fx.venue)] = str(hit.Venue); setRow('Import Names', JSON.stringify(vm)); }
          }
        }
        break;
      }
      case 'venueEdit': {
        var vr = (db.Venues || []).filter(function (v) { return norm(v.Venue) === norm(fx.venue); })[0]; if (!vr) break;
        var vf = {}; ['Form Name', 'Home School', 'Street Address', 'City', 'State', 'ZIP'].forEach(function (c) { if (ans[c] !== undefined && str(ans[c]) !== str(vr[c])) vf[c] = c === 'State' ? str(ans[c]).toUpperCase() : c === 'Home School' || c === 'ZIP' ? str(ans[c]) : noLeadSym(ans[c]); });
        if (Object.keys(vf).length) patch('Venues', str(vr.Venue), vf);
        break;
      }
      case 'type': {
        if (!ans.type || !M.types[ans.type]) break;
        M.events.forEach(function (e) { if (!e.old && e.type === fx.type) patch('Events', e.key, { 'Event Type': ans.type }); });
        break;
      }
      case 'channel': {
        if (!ans.channel) break;
        if (ans.scope === 'school' && fx.school) {
          // bug-check: Fix all passes the map as already answered, so two schools' answers both stay.
          var map = schoolChannels(o.settings || M.settings); map[fx.school] = ans.channel; setRow(SCHOOL_CHANNELS_KEY, JSON.stringify(map));  // every event of that school with no channel of its own
        } else (ans.events || [fx.event]).forEach(function (k) { if (M.eventByKey[k]) patch('Events', k, { 'Broadcast Channel': ans.channel }); });
        break;
      }
      case 'schoolDay': (ans.events || [fx.event]).forEach(function (k) { var e = M.eventByKey[k]; if (e) schoolDayShifts(M, e).forEach(function (s) { if (!s.fieldTrip) patch('Shifts', s.key, { 'Field Trip Needed': true }); }); }); break;
      case 'signupWho': {  // ans.student: the student this sign-up name is (remembered for the next time it's typed)
        var su = M.signupByKey ? M.signupByKey[fx.signup] : null, stu = M.studentByKey[ans.student]; if (!su || !stu) break;
        patch('Signups', su.key, { 'Student Key': stu.key });
        var names = signupNames(o.settings || M.settings), nk = norm(su.name).replace(/\s+/g, ' '); if (nk && names[nk] !== stu.key) { names[nk] = stu.key; setRow(SIGNUP_NAMES_KEY, JSON.stringify(names)); }
        break;
      }
      case 'sponsorAd': {  // 2.46.0 (R-56, 1338): the sponsor's ads this game lacks, as copies of their rows on the sponsor
        var spx = M.sponsorByKey && M.sponsorByKey[fx.sponsor]; if (!ev || !spx) break;
        var fkUsed = [], fkey = function () { var k = o.key ? o.key('Event Files') : nextKey('Event Files', db['Event Files'] || [], fkUsed); fkUsed.push(k); return k; };
        (sponsorGaps(M, ev).filter(function (g) { return g.sponsor.key === spx.key; })[0] || { ads: [] }).ads.forEach(function (ad) {
          adOnGameRows(M, ad, [ev.key], fkey, now).forEach(function (r) { ops.push({ t: 'put', table: 'Event Files', key: str(r['File Key']), row: r }); });
        });
        break;
      }
      case 'sponsorTwin': ops = ops.concat(sponsorMergeOps(M, fx.keep, fx.other)); break;  // R-181 (row 24u)
      case 'typeEntity': if (typeEntityName(fx.type) === fx.to) ops = ops.concat(typeRenameOps(db, fx.type, fx.to, o.settings || M.settings, typeKeptForPast(M, fx.type))); break;  // Q-099
      case 'ftInactive': if (ans.active) (fx.students || []).forEach(function (k) { if (M.studentByKey[k]) patch('Students', k, { Status: 'Active' }); }); break;
      case 'ftPeople':
        // ans: { <student key>: { School, 'First Name' } } (blank = leave it)
        Object.keys(ans).forEach(function (k) { var st = M.studentByKey[k], a = ans[k] || {}, f = {}; if (!st) return;
          if (str(a.School) && !st.school) f.School = str(a.School);
          if (noLeadSym(a['First Name']) && !st.firstName) f['First Name'] = noLeadSym(a['First Name']);
          if (Object.keys(f).length) patch('Students', k, f); });
        break;
      default: break;
    }
    return ops;
  }
  /** 2.34.0 (decision 996): a new PCF folder's name, for the hires of the spring of this school year: "PCF 2027". */
  /** 2.35.0 verification: the school year a PCF folder belongs to, from its name ("PCF 2027" → 2026-2027), else Active School Year. */
  function pcfYearOf(name, S) { var m = /\bPCF (\d{4})\b/.exec(str(name)); return m ? (Number(m[1]) - 1) + '-' + m[1] : str(S && S['Active School Year']); }
  function pcfFolderName(S) { var m = /^(\d{4})-(\d{4})$/.exec(str(S && S['Active School Year'])); return 'PCF' + (m ? ' ' + m[2] : ''); }
  /** Q-099: a type name with web code in it ("Track &amp; Field") → the name it should have (Track & Field); '' when it has none. */
  function typeEntityName(name) { var s = str(name), d = htmlDecode(s).replace(/\s+/g, ' ').trim(); return d && d !== s.trim() ? d : ''; }
  /** Q-099 review: the event type names other school years' Events, Event Files and Hype Videos use (the page holds one year, so the
   * server sends this list as otherYearTypes). Type names only. */
  function typesOtherYears(db, year) {
    var seen = {}, add = function (v) { v = str(v).trim(); if (v) seen[v] = 1; }, other = function (r) { return str(r['School Year']) !== str(year); };
    (db.Events || []).filter(other).forEach(function (r) { add(r['Event Type']); });
    (db['Hype Videos'] || []).filter(other).forEach(function (r) { add(r.Sport); });
    (db['Event Files'] || []).filter(other).forEach(function (r) { str(r['Event Types']).split(/\s*[;\n]+\s*/).forEach(add); });
    return Object.keys(seen).sort();
  }
  /** Q-099 review: whether type `name` keeps its Event Types row and crew roles when renamed, because another school year's rows may
   * still name it (M.otherYearTypes, from the server; not known → kept, the safe side). */
  function typeKeptForPast(M, name) { var l = M && M.otherYearTypes; return !Array.isArray(l) || l.indexOf(str(name)) >= 0; }
  /** Q-099 review: whether this year's rows (M.year's Events, Event Files, Hype Videos, and the tables every year shares) still name type `name`. */
  function typeUsedThisYear(db, M, name) {
    var d = {}, mine = function (r) { return str(r['School Year']) === str(M.year); };
    Object.keys(db).forEach(function (t) { d[t] = db[t]; });
    ['Events', 'Event Files', 'Hype Videos'].forEach(function (t) { d[t] = (db[t] || []).filter(mine); });
    return typeRenameOps(d, name, name + ' ', {}, true).some(function (op) { return op.table !== 'Event Types' && op.table !== 'Crew Templates' && op.table !== 'Settings'; });
  }
  /** Q-099: every row on hand that names event type `from` names `to` instead: its Event Types row (renamed, or dropped when `to` is
   * already a type: that row's settings win), Crew Templates (a role `to` already has stays as it is), Events, Task Templates,
   * Schedule Links, Contacts, Hype Videos, the "; " type lists on Sponsors, Board Buttons and Event Files, and Import Names answers.
   * On the page that is this school year's Events, Event Files and Hype Videos only, so keep (typeKeptForPast) leaves the old type's
   * row and crew roles for other years' games, and `to` gets copies. Keys other than the type's own are unchanged. Returns fixOps' ops. */
  function typeRenameOps(db, from, to, S, keep) {
    var ops = [], has = function (t, f) { return (db[t] || []).filter(function (r) { return str(r[f]) === from; }); };
    if (!from || !to || from === to) return ops;
    var mine = (db['Event Types'] || []).some(function (t) { return str(t['Event Type']) === to; });
    has('Event Types', 'Event Type').forEach(function (r) {
      if (!keep) ops.push({ t: 'del', table: 'Event Types', key: from });
      if (!mine) { var row = JSON.parse(JSON.stringify(r)); row['Event Type'] = to; ops.push({ t: 'put', table: 'Event Types', key: to, row: row }); mine = true; }
    });
    var roles = {}; (db['Crew Templates'] || []).forEach(function (r) { if (str(r['Event Type']) === to) roles[str(r['Role Key'])] = 1; });
    has('Crew Templates', 'Event Type').forEach(function (r) {
      if (!keep) ops.push({ t: 'del', table: 'Crew Templates', key: rowKey('Crew Templates', r) });
      if (roles[str(r['Role Key'])]) return;
      var row = JSON.parse(JSON.stringify(r)); row['Event Type'] = to; ops.push({ t: 'put', table: 'Crew Templates', key: rowKey('Crew Templates', row), row: row });
    });
    [['Events', 'Event Type'], ['Task Templates', 'Event Type'], ['Schedule Links', 'Event Type'], ['Contacts', 'Event Type'], ['Hype Videos', 'Sport']].forEach(function (tf) {
      has(tf[0], tf[1]).forEach(function (r) { var f = {}; f[tf[1]] = to; ops.push({ t: 'patch', table: tf[0], key: rowKey(tf[0], r), fields: f }); });
    });
    ['Sponsors', 'Board Buttons', 'Event Files'].forEach(function (t) {
      (db[t] || []).forEach(function (r) {
        var v = str(r['Event Types']), raw = v.split(/\s*[;\n]+\s*/); if (raw.indexOf(from) < 0) return;
        var seen = {}, parts = raw.map(function (x) { return x === from ? to : x; }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; });
        var nv = parts.join('; '); if (nv !== v) ops.push({ t: 'patch', table: t, key: rowKey(t, r), fields: { 'Event Types': nv } });
      });
    });
    // Where a graphic goes names its sport too (34-graphics.js).
    (db.Settings || []).forEach(function (r) {
      if (str(r.Setting).indexOf(GRAPHIC_ON_KEY) !== 0) return;
      var hit = false, L = graphicPlaces(r.Value); L.forEach(function (p) { if (p.sport === from && (!keep || p.year === str(S && S['Active School Year']))) { p.sport = to; hit = true; } });
      if (hit) ops.push({ t: 'patch', table: 'Settings', key: str(r.Setting), fields: { Value: JSON.stringify(L) } });
    });
    var memo = importMemo(S), moved = false;
    Object.keys(memo).forEach(function (k) { if (/^type:/.test(k) && memo[k] === from) { memo[k] = to; moved = true; } });
    if (moved) {
      var cur = (db.Settings || []).some(function (x) { return str(x.Setting) === 'Import Names'; });
      ops.push(cur ? { t: 'patch', table: 'Settings', key: 'Import Names', fields: { Value: JSON.stringify(memo) } } : { t: 'put', table: 'Settings', key: 'Import Names', row: { Setting: 'Import Names', Value: JSON.stringify(memo), Notes: '' } });
    }
    return ops;
  }
  function rowByKey(db, table, key) { var out = null; (db[table] || []).forEach(function (r) { if (!out && rowKey(table, r) === key) out = r; }); return out; }
  /** Closest venue names in your list (Edit venue…'s "It's one I already have", decision 1003): the best few by shared words, then letters. */
  function venueGuesses(M, name, n) {
    var words = function (x) { return norm(x).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && ['the', 'of', 'at', 'and', 'hs', 'isd'].indexOf(w) < 0; }); };
    var mine = words(name);
    return (M.db.Venues || []).map(function (v) {
      var them = words(v.Venue), shared = mine.filter(function (w) { return them.indexOf(w) >= 0; }).length;
      return { name: str(v.Venue), score: shared * 10 - Math.abs(str(v.Venue).length - str(name).length) / 10 };
    }).filter(function (x) { return x.name; }).sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); }).slice(0, n || 3).map(function (x) { return x.name; });
  }
  /** Fix all's list (decision 999): items = [{ id, text, fx, ... }] from one screen. Groups the same problem (decision 1001)
   * and splits them into fixes (ticked), answers (Choose groups that can be answered on the check screen) and you (the rest). */
  var FIXALL_ANSWERS = ['venue', 'type', 'channel', 'schoolDay'];  // never: confirm (a fact only you know), notOurs, forms, ftNotNeeded (students or the district saw)
  function fixAllPlan(items) {
    var fixes = [], answers = {}, you = {}, order = [], seenFix = {};
    items.forEach(function (it) {
      var fx = it.fx; if (!fx) return;
      if (fx.kind === 'fix') {  // bug-check: the same change once, however many requests show it
        var sig = JSON.stringify([fx.code, fx.event, fx.type, fx.role, fx.shift, fx.q, fx.table, fx.keys, fx.fields, fx.sponsor]);  // 2.46.0: two sponsors on one game are two fixes
        if (!seenFix[sig]) { seenFix[sig] = 1; fixes.push(it); } return;
      }
      if (fx.kind === 'choose' && FIXALL_ANSWERS.indexOf(fx.code) >= 0 && !fx.never) {
        var g = fx.group || fx.code + ':' + it.id;
        if (!answers[g]) { answers[g] = { group: g, code: fx.code, fx: fx, text: fx.groupText || it.text, items: [] }; order.push(g); }
        answers[g].items.push(it); return;
      }
      var k = fx.kind === 'choose' ? 'Needs your answer on the problem' : 'Needs you';
      var y = (it.area || 'Other') + '|' + (fx.code || '');
      if (!you[y]) you[y] = { key: y, area: it.area || '', code: fx.code || '', why: k, items: [] };
      you[y].items.push(it);
    });
    return { fixes: fixes, answers: order.map(function (g) { return answers[g]; }), you: Object.keys(you).map(function (k) { return you[k]; }) };
  }
