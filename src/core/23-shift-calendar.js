/* PiRaiders Core, part 23: shifts on students' own calendars, and the day-before reminder. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ shifts on students' calendars
   * Settings › Crews › Shifts on calendars. Both parts are off until you turn them on. Each student on a posted shift gets one Google
   * Calendar invitation for it, on your calendar with the student as the only guest. The events carry the shift and the student as private
   * properties, so Google's own list says what is out there: nothing about them is kept in the Sheet. Google never lets an organizer set a
   * guest's alerts, so the day-before reminder is an email. Plans name students by key; the server resolves addresses. */
  var SHIFT_CAL_KEYS = ['Shift Calendar', 'Shift Calendar ID', 'Shift Reminder', 'Shift Reminder Hour'];
  var SHIFT_CAL_SWEEP = 20;
  function shiftCalOptions(S) {
    S = S || {};
    var h = str(S['Shift Reminder Hour']) ? num(S['Shift Reminder Hour']) : null;
    return { on: bool(S['Shift Calendar']), calendar: str(S['Shift Calendar ID']) || 'primary', remind: bool(S['Shift Reminder']),
      hour: h === null || !isFinite(h) ? 16 : Math.max(5, Math.min(21, Math.round(h))) };
  }
  function shiftCalKey(shiftKey, studentKey) { return shiftKey + '|' + studentKey; }
  /** The shifts students are told about: crew shifts still on, not started, in a month you have posted. extra(shift) lets one more through. */
  function shiftCalShifts(M, extra) {
    var posted = {};
    return M.shifts.filter(function (sh) {
      if (sh.cancelled || !sh.event || sh.event.cancelled || sh.event.independent || sh.event.boardOnly || sh.event.old || shiftStarted(M, sh)) return false;
      if (!(sh.month in posted)) posted[sh.month] = !!latestPost(M, sh.month);
      return posted[sh.month] || !!(extra && extra(sh));
    });
  }
  function shiftCalRoles(M, roles) {
    var out = []; roles.forEach(function (k) { var n = roleName(M, k); if (n && out.indexOf(n) < 0) out.push(n); }); return out.join(' + ');
  }
  /** What one student's event says. Their own role only: never another student's name. */
  function shiftCalEvent(M, sh, studentKey, roles) {
    var prog = str(M.settings['Program Name']) || 'PiRaiders', role = shiftCalRoles(M, roles), ev = sh.event;
    var x = { key: shiftCalKey(sh.key, studentKey), shift: sh.key, student: studentKey, start: sh.start.slice(0, 16), end: sh.end.slice(0, 16), location: str(ev.venue),
      title: prog + ': ' + (role ? role + ' · ' : '') + sh.label + (ev.tentative ? ' (date not confirmed)' : ''),
      description: (role ? 'Your position: ' + role + '\n' : '') + (ev.start ? 'The event starts at ' + fmtTime(ev.start) + '.\n' : '') + (ev.tentative ? 'This date isn’t confirmed yet.\n' : '') +
        '\nThis follows the schedule: it moves or goes away when your shift does. Answering No here doesn’t take you off the shift, so if you can’t make it, tell your teacher.' };
    x.hash = hashText([x.title, x.start, x.end, x.location, x.description].join('|'));
    return x;
  }
  /** Bring the calendars in step. have: the events out there now, [{ id, cal, key, year, hash, start, end, to: [addresses] }] (start and end as wall time).
   * to(studentKey) → the address to invite, '' for none. → { add, change, remove, keep, noMail: [student keys], unread, sweep }. A shift already on a
   * calendar stays there while its new month waits to be posted. Another school year's events, and shifts that have started, are left alone. */
  function shiftCalPlan(M, have, to) {
    var out = { add: [], change: [], remove: [], keep: 0, noMail: [], unread: false, sweep: false }, by = {}, now = str(M.now).slice(0, 16), had = {};
    (have || []).forEach(function (h) {
      if (h.year !== M.year) return;
      if (by[h.key]) { if (h.start > now) out.remove.push(h); return; }  // a second event for the same shift and student
      by[h.key] = h; had[h.key.split('|')[0]] = 1;
    });
    var coming = (have || []).filter(function (h) { return h.year === M.year && h.start > now; }).length;
    // No shifts, no crew or no students at all while events are out there: a tab was misread or emptied. Never cancel everything because of that.
    if ((!M.shifts.length || !M.assignments.length || !M.students.some(function (s) { return s.active; })) && Object.keys(by).length) { out.unread = true; out.remove = []; return out; }
    shiftCalShifts(M, function (sh) { return !!had[sh.key]; }).forEach(function (sh) {
      if (!sh.start || !sh.end || sh.end <= sh.start) return;
      var crew = studentsOnShift(M, sh), post = !!latestPost(M, sh.month);
      Object.keys(crew).sort().forEach(function (k) {
        var st = M.studentByKey[k], key = shiftCalKey(sh.key, k), h = by[key]; if (!st || !st.active || (!post && !h)) return;
        var mail = str(to(k)).toLowerCase();
        if (!mail) { if (out.noMail.indexOf(k) < 0) out.noMail.push(k); return; }
        var x = shiftCalEvent(M, sh, k, crew[k]); x.to = mail; delete by[key];
        if (!h) out.add.push(x);
        else if (h.to.indexOf(mail) < 0) { out.remove.push(h); out.add.push(x); }  // their address changed: never hand an invitation over
        else if (h.hash !== x.hash || h.start !== x.start || h.end !== x.end) { x.id = h.id; x.cal = h.cal; out.change.push(x); }
        else out.keep++;
      });
    });
    Object.keys(by).forEach(function (k) { if (by[k].start > now) out.remove.push(by[k]); });
    out.sweep = out.remove.length >= SHIFT_CAL_SWEEP && out.remove.length > coming * 0.75;  // most of them at once: the hourly run leaves that to you
    out.add.sort(function (a, b) { return (a.start + a.key).localeCompare(b.start + b.key); });  // soonest first, so a run cut short did the ones that matter
    return out;
  }
  /** The day-before email for one student: every shift they have that day. */
  function shiftRemindMail(M, studentKey, date, list) {
    var st = M.studentByKey[studentKey], prog = str(M.settings['Program Name']) || 'PiRaiders', first = st ? (st.name || st.firstName || '').split(' ')[0] : '';
    var lines = list.map(function (x) {
      var sh = x.shift, role = shiftCalRoles(M, x.roles);
      return '- ' + sh.label + '\n  ' + (sh.start && sh.end ? fmtRange(sh.start, sh.end) : 'Time not set yet') + (sh.event.venue ? ' · ' + sh.event.venue : '') + (role ? '\n  Your position: ' + role : '') + (sh.event.tentative ? '\n  This date isn’t confirmed yet.' : '');
    });
    return { subject: prog + ': you’re working tomorrow, ' + fmtDate(date), text: 'Hi' + (first ? ' ' + first : '') + ',\n\nA reminder: you’re working tomorrow, ' + fmtDate(date) + '.\n\n' + lines.join('\n\n') + '\n\nIf something has changed, reply to this email today.' };
  }
  /** Who gets a day-before email now. sent = the students already emailed about that day. → { date, list: [{ student, subject, text }] } */
  function shiftRemindPlan(M, sent) {
    var date = addDays(dayOf(M.now), 1), by = {};
    shiftCalShifts(M).forEach(function (sh) {
      if (sh.date !== date) return;
      var crew = studentsOnShift(M, sh);
      Object.keys(crew).forEach(function (k) { var st = M.studentByKey[k]; if (st && st.active && (sent || []).indexOf(k) < 0) (by[k] = by[k] || []).push({ shift: sh, roles: crew[k] }); });
    });
    return { date: date, list: Object.keys(by).sort().map(function (k) {
      by[k].sort(function (a, b) { return str(a.shift.start).localeCompare(str(b.shift.start)); });
      return Object.assign({ student: k }, shiftRemindMail(M, k, date, by[k]));
    }) };
  }
  /** Send me a test: the next real shift someone is on (posted or not), or a made-up one, as a student would see both parts of it. */
  function shiftCalSample(M) {
    var sh = shiftCalShifts(M, function () { return true; }).filter(function (s) { return s.start && s.end && s.end > s.start && Object.keys(studentsOnShift(M, s)).some(function (k) { return M.studentByKey[k]; }); })
      .sort(function (a, b) { return a.start.localeCompare(b.start); })[0];
    var k = sh && Object.keys(studentsOnShift(M, sh)).filter(function (x) { return M.studentByKey[x]; })[0], roles = sh ? studentsOnShift(M, sh)[k] : [];
    if (!sh) {
      var d = addDays(dayOf(M.now), 1); k = '';
      sh = { key: 'TEST', label: 'Sample game', date: d, start: d + 'T17:00', end: d + 'T21:00', event: { venue: 'Sample venue', start: '18:00' } };
    }
    var x = shiftCalEvent(M, sh, k, roles), m = shiftRemindMail(M, '', sh.date, [{ shift: sh, roles: roles }]);
    x.title = '[Test] ' + x.title;
    return { event: x, subject: '[Test] ' + m.subject, text: 'Test: students get an email like this at the hour you set, the day before a shift. It names that student and lists their own shifts.\n\n----------\n\n' + m.text };
  }
