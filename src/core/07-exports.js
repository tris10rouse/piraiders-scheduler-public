/* PiRaiders Core, part 07: exports: ParentSquare, BoxCast, the calendar file, Skyward. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ exports */
  function icsEscape(v) { return String(v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,'); }
  function icsFold(line) {
    var parts = [], part = '', bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i], cp = ch.charCodeAt(0), size = cp < 128 ? 1 : cp < 2048 ? 2 : 3;
      if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < line.length) { ch += line[++i]; size = 4; }
      if (bytes + size > 75) { parts.push(part); part = ' '; bytes = 1; }
      part += ch; bytes += size;
    }
    parts.push(part); return parts.join('\r\n');
  }
  function icsStamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); }
  /** entries: [{uid, title, start, end, location, description}] with wall-clock start/end. */
  function ics(entries, opts) {
    opts = opts || {};
    var tz = opts.tz || 'America/Chicago', stamp = icsStamp(opts.generatedAt ? new Date(opts.generatedAt) : new Date());
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PiRaiders//Scheduler ' + VERSION + '//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEscape(opts.name || 'PiRaiders work')];
    entries.forEach(function (e) {
      lines.push('BEGIN:VEVENT', 'UID:' + e.uid, 'DTSTAMP:' + stamp, 'DTSTART:' + icsStamp(wallToUtc(e.start, tz)), 'DTEND:' + icsStamp(wallToUtc(e.end, tz)),
        'SUMMARY:' + icsEscape(e.title));
      if (e.location) lines.push('LOCATION:' + icsEscape(e.location));
      if (e.description) lines.push('DESCRIPTION:' + icsEscape(e.description));
      lines.push('STATUS:' + (e.cancelled ? 'CANCELLED' : e.tentative ? 'TENTATIVE' : 'CONFIRMED'), 'TRANSP:' + (opts.free ? 'TRANSPARENT' : 'OPAQUE'), 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(icsFold).join('\r\n') + '\r\n';
  }
  function calendarEntries(M, opts) {
    opts = opts || {};
    var out = [];
    M.shifts.forEach(function (sh) {
      if (!sh.start || (sh.end && sh.end <= sh.start) || (opts.month && sh.month !== opts.month)) return;  // 2.32.0 bug-check: an end before the start (Data check flags it) never goes in a calendar
      if (sh.cancelled && !opts.includeCancelled) return;
      var crew = studentsOnShift(M, sh);
      if (opts.student) {
        if (!crew[opts.student]) return;
        var roles = crew[opts.student].map(function (k) { return roleName(M, k); }).join(' + ');
        out.push({ uid: 'piraider-' + hashText(['v2', opts.student, sh.key].join('|')) + '@piraiders', title: (M.settings['Program Name'] || 'PiRaiders') + ': ' + roles + ' · ' + sh.label,
          start: sh.start, end: sh.end, location: sh.event.venue, cancelled: sh.cancelled, tentative: !!sh.event.tentative, shift: sh.key, custom: sh.timing === 'Custom',
          description: 'Role: ' + roles + '\nEvent starts ' + fmtTime(sh.event.start) + '\nSchool year ' + M.year });
      } else {
        var lines = sh.mode === 'Everyone' ? Object.keys(crew).map(function (k) { return (M.studentByKey[k] || { name: k }).name; }).sort().map(function (n) { return 'Attending: ' + n; }) :
          M.roles.filter(function (r) { return slotsFor(M, sh)[r.key]; }).map(function (r) { return r.name + ': ' + ((M.studentByKey[slotsFor(M, sh)[r.key].student] || {}).name || 'Open'); });  // 2.27.1 bug-check: a deleted student is no "undefined"
        out.push({ uid: 'piraider-' + hashText(['v2', 'crew', sh.key].join('|')) + '@piraiders', title: (M.settings['Program Name'] || 'PiRaiders') + ': ' + sh.label,
          start: sh.start, end: sh.end, location: sh.event.venue, cancelled: sh.cancelled, tentative: !!sh.event.tentative, shift: sh.key, custom: sh.timing === 'Custom',
          description: (lines.length ? lines.join('\n') : 'Crew not set yet') + '\nSchool year ' + M.year });
      }
    });
    return out;
  }
  function csvCell(v) {
    var t = String(v === null || v === undefined ? '' : v);
    if (/^[=+\-@\uFF1D\uFF0B\uFF0D\uFF20\t\r\n]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = "'" + t;  // Excel would run it as a formula (2.61.1: a leading line break too)
    return '"' + t.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n').replace(/"/g, '""') + '"';
  }
  function csv(rows) { return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }

  var BOXCAST_HEADERS = ['Name', 'Description', 'Source', 'Date', 'Start Time', 'End Time', 'Broadcast Type', 'Channels', 'Video Resolution'];
  /** Upcoming broadcasts with row-level problems listed, ready for the BoxCast bulk import. */
  function boxcastEntries(M, opts) {
    opts = opts || {};
    var channels = (M.db.Lists || []).map(function (r) { return str(r['Broadcast Channels']); }).filter(Boolean);
    return M.events.filter(function (e) {
      return e.broadcast && !e.cancelled && (!opts.month || e.month === opts.month) && (!opts.from || e.date >= opts.from) && (!opts.to || e.date <= opts.to) && (opts.includePast || !e.bStart || e.bStart > M.now);
    }).map(function (e) {
      var errors = [], warnings = [];
      if (e.bBad) errors.push('A Broadcast Start or End Override isn’t a time (use 7:00 PM): fix it in the event.');
      if (!e.bStart || !e.bEnd) errors.push('Add the event date, start and end times.');
      else {
        if (e.bEnd <= e.bStart) errors.push('Broadcast end is before the start.');
        if (dayOf(e.bStart) !== dayOf(e.bEnd)) errors.push('Crosses midnight. Set a Broadcast End Override, or schedule this one directly in BoxCast.');
      }
      if (!e.channel) errors.push('Pick a broadcast channel (' + (e.home ? e.home + ' has none in Settings › Crews › BoxCast › Broadcast channel for each school' : 'no channel for events with no home school') + ').');
      else if (channels.length && channels.map(norm).indexOf(norm(e.channel)) < 0) errors.push('Channel "' + e.channel + '" is not in Lists > Broadcast Channels.');
      if (e.name.length > 255) errors.push('Name is longer than 255 characters.');
      if (e.tentative) warnings.push('Date not confirmed yet.');
      var bd = boxDescription(M, e);  // 2.61.0 (R-85): typed, or the template from the notes
      if (bd.why) warnings.push(bd.why); else if (!bd.text) warnings.push('No description.');
      return { key: e.key, event: e, name: e.name, description: bd.text, descFrom: bd.from, date: e.bStart ? dayOf(e.bStart) : e.date,
        start: e.bStart, end: e.bEnd, channel: e.channel, errors: errors, warnings: warnings };
    });
  }
  /** What BoxCast gets for one broadcast (2.11.0): a change to any of these after an export means "update it in BoxCast". */
  function boxcastHash(e) { return hashText([e.name, e.description, e.date, str(e.start).slice(11, 16), str(e.end).slice(11, 16), e.channel].join('|')); }
  /** Broadcasts already in a BoxCast export (decision 273): Publications rows with Kind BoxCast, Snapshot {entries: {EV…: hash}}.
   * Returns {eventKey: {at, hash}}, the newest export of each. */
  function boxcastExported(M) {
    var out = {};
    (M.db.Publications || []).filter(function (p) { return str(p.Kind) === 'BoxCast' && (!str(p['School Year']) || str(p['School Year']) === M.year); })
      .sort(function (a, b) { return str(a['Recorded At']).localeCompare(str(b['Recorded At'])); }).forEach(function (p) {
        var snap = p.Snapshot; if (typeof snap === 'string') { try { snap = JSON.parse(snap); } catch (e) { snap = null; } }
        var en = snap && snap.entries; if (!en || typeof en !== 'object') return;
        Object.keys(en).forEach(function (k) { out[k] = { at: str(p['Recorded At']).slice(0, 10), hash: str(en[k]) }; });
      });
    return out;
  }
  function boxcastCsv(entries, settings) {
    var rows = [BOXCAST_HEADERS];
    entries.forEach(function (x) {
      if (x.errors.length) throw new Error(x.name + ': ' + x.errors.join(' '));
      var d = x.date.split('-');
      rows.push([x.name, x.description, settings.source, (+d[1]) + '/' + (+d[2]) + '/' + d[0], fmtTime(x.start), fmtTime(x.end), settings.type, x.channel, settings.resolution]);
    });
    return csv(rows);
  }
  /** Scheduled vs. credited hours per student for a month (or the year). */
  function hoursReport(M, month, ind) {
    return M.students.filter(function (s) { return s.active || hoursIn(M, s.key, month) > 0 || (!!ind && indPlannedOf(M, s.key, month).played > 0); }).map(function (st) {
      var ig = indPlannedOf(M, st.key, month);
      var shifts = shiftsOfStudent(M, st.key).filter(function (sh) { return !sh.cancelled && (!month || sh.month === month); });
      // Shifts where they only appear in the Work Log (helped without being on the crew): credited, not scheduled.
      var helped = [];
      Object.keys(M.logByShift).forEach(function (sk) {
        var x = M.shiftByKey[sk];
        if (M.logByShift[sk][st.key] && x && !x.cancelled && (!month || x.month === month) && !shifts.some(function (y) { return y.key === sk; })) helped.push(x);
      });
      var credited = 0, creditedPast = 0, recorded = 0, absences = 0;
      shifts.concat(helped).forEach(function (sh) {
        var a = M.attendance[sh.key + '|' + st.key], over = !!(sh.end && sh.end <= M.now);
        if (!a) {
          if (helped.indexOf(sh) >= 0 || (sh.event.old && over)) { var hc = credit(M, sh, st.key).hours; credited += hc; if (over) creditedPast += hc; }
          if (sh.event.old && over && helped.indexOf(sh) < 0) recorded++;  // 2.29.0 QA: an old shift with no attendance counts as worked, the way skills count it, and never as not recorded
          return;
        }
        if (sh.end && sh.end <= M.now && helped.indexOf(sh) < 0) recorded++;  // "not recorded" counts crew shifts only
        var s = str(a.Status);
        if (s === 'Absent' || s === 'Excused') { if (s === 'Absent') absences++; return; }
        var ch = credit(M, sh, st.key).hours; credited += ch; if (over) creditedPast += ch;  // bug-check: Difference compares shifts already over
      });
      var past = shifts.filter(function (sh) { return sh.end && sh.end <= M.now; });
      // 2.36.0 (1048): back to back, the shared time counts once, scheduled and credited alike (credited only where it's the plan)
      var fullCredit = function (list) { return list.filter(function (sh) { var a = M.attendance[sh.key + '|' + st.key]; return a && ['Absent', 'Excused'].indexOf(str(a.Status)) < 0 && credit(M, sh, st.key).hours === sh.hours; }); };
      credited -= b2bShared(fullCredit(shifts)); creditedPast -= b2bShared(fullCredit(past));
      return { student: st.key, name: st.name, last: st.last, school: st.school, shifts: shifts.length, helped: helped.length, scheduled: round2(shifts.reduce(function (t, s) { return t + s.hours; }, 0) - b2bShared(shifts)),
        scheduledPast: round2(past.reduce(function (t, s) { return t + s.hours; }, 0) - b2bShared(past)),  // what Difference compares: shifts already worked
        credited: round2(credited), creditedPast: round2(creditedPast), recorded: recorded, unrecorded: Math.max(0, past.length - recorded), absences: absences, games: ig.played, gameHours: ig.hours, gamesNoTime: ig.noTime };
    }).sort(function (a, b) { return b.scheduled - a.scheduled || a.name.localeCompare(b.name); });
  }

  /** 2.52.0 (decision 1522): a shift's usual work times: what it gets with no custom time (its type's Standard or Event times). */
  function usualTimes(M, sh) {
    var ev = sh && sh.event; if (!ev || !ev.startDT || !ev.endDT) return { start: '', end: '' };
    var t = sh.timing === 'Custom' ? (ev.typeRule.timing === 'Custom' ? 'Standard' : ev.typeRule.timing || 'Standard') : sh.timing;
    return { start: addMin(ev.startDT, t === 'Standard' ? -ev.typeRule.before : 0), end: addMin(ev.endDT, t === 'Standard' ? ev.typeRule.after : 0) };
  }
  /** 2.52.0 (decisions 1522, 1523): Events' Crew call and Crew done boxes. side 'start' or 'end', hhmm "HH:MM" ('' = back to the usual).
   * Only that side changes; the other keeps what it is (the usual one keeps following the event). The call is on the shift's day; a done time
   * at or before the call is the next day. Typing the usual time clears the custom side. Returns { fields } (Shifts) or { error }. */
  function crewTimeFields(M, shiftKey, side, hhmm) {
    var sh = M.shiftByKey[shiftKey]; if (!sh) return { error: 'That shift no longer exists.' };
    var u = usualTimes(M, sh), row = sh.row || {}, date = dayOf(sh.start) || sh.date || sh.event.date;
    if (!isDate(date)) return { error: 'The event needs a date first.' };
    var t = str(hhmm) ? normTime(hhmm) : '';
    if (str(hhmm) && !(isTime(t) && +t.split(':')[0] < 24 && +t.split(':')[1] < 60)) return { error: 'Type a time like 4:30pm or 16:30.' };
    var cur = { start: sh.timing === 'Custom' && isDT(row['Custom Start']) ? str(row['Custom Start']).slice(0, 16) : '', end: sh.timing === 'Custom' && isDT(row['Custom End']) ? str(row['Custom End']).slice(0, 16) : '' };
    // a shift on Event times (or Standard) that isn't its type's usual: keep the side you didn't type as it is now
    if (sh.timing !== 'Custom' && (sh.start !== u.start || sh.end !== u.end)) cur = { start: sh.start, end: sh.end };
    var v = '';
    if (t && side === 'start') v = date + 'T' + t;
    if (t && side === 'end') {  // bug-check: on the usual end's day (the event's), the next day only when that's at or before the call
      var st = cur.start || u.start, d0 = dayOf(u.end) || sh.event.date || date; v = d0 + 'T' + t;
      if (st && v <= st) v = addDays(d0, 1) + 'T' + t;
      if (st && hoursBetween(st, v) > 16 && d0 !== (sh.event.date || date)) { var alt = addDays(d0, -1) + 'T' + t; if (alt > st) v = alt; }  // an overnight usual end, a done time typed for the same evening
    }
    if (v && v === u[side]) v = '';  // the usual time: no custom side
    cur[side] = v;
    var s2 = cur.start || u.start, e2 = cur.end || u.end;
    if (s2 && e2 && e2 <= s2) return { error: side === 'start' ? 'The crew call has to be before the crew is done (' + fmtTime(e2.slice(11, 16)) + ').' : 'The crew has to be done after the call (' + fmtTime(s2.slice(11, 16)) + ').' };
    if (s2 && e2 && hoursBetween(s2, e2) > 16) return { error: 'That shift would be over 16 hours. Check the times.' };
    var any = !!(cur.start || cur.end);
    return { fields: { Timing: any ? 'Custom' : (sh.timing === 'Custom' ? (sh.event.typeRule.timing === 'Custom' ? 'Standard' : sh.event.typeRule.timing || 'Standard') : sh.timing), 'Custom Start': cur.start, 'Custom End': cur.end }, start: s2, end: e2, hours: s2 && e2 ? hoursBetween(s2, e2) : 0 };
  }
  /** A quick time change for one shift (Files › Calendar file › When): returns the Shifts fields to write,
   * or { error }. start and end are "HH:MM" on the shift's own date; an end at or before the start is the next day. */
  function customTimes(M, shiftKey, start, end) {
    var sh = M.shiftByKey[shiftKey]; if (!sh) return { error: 'That shift no longer exists.' };
    var ok = function (t) { return isTime(t) && +str(t).split(':')[0] < 24 && +str(t).split(':')[1] < 60; };
    if (!ok(start) || !ok(end)) return { error: 'Enter a start and an end time.' };
    var date = sh.date || sh.event.date; if (!isDate(date)) return { error: 'The event needs a date first.' };
    var cs = date + 'T' + normTime(start), ce = (timeMin(end) <= timeMin(start) ? addDays(date, 1) : date) + 'T' + normTime(end);
    var h = hoursBetween(cs, ce);
    if (h > 16) return { error: 'That shift would be over 16 hours (' + Math.floor(h) + ' h ' + Math.round((h - Math.floor(h)) * 60) + ' min). Check the times.' };
    return { fields: { Timing: 'Custom', 'Custom Start': cs, 'Custom End': ce }, hours: h, overnight: dayOf(ce) !== date };
  }
  /* ---- R-86 (row 24j, decisions 3681–3690): matchup pictures for BoxCast. The page draws each broadcast's pre-broadcast thumbnail (1280 × 720 PNG)
   * from what Library › Schools already has: your school's logo left, the opponent's right (each on a white card), VS, the school and mascot under
   * each, the sport (and a short note) on top, the date, start time and place along the bottom, on your background picture. Kept as an Event Files
   * row of Kind "BoxCast picture" whose Data holds what it was drawn from ({ hash, parts }), so the screen can say when one is out of date and why.
   * Only schools, logos, the event's type, name, date, time, place and a short note: never anything about a student. */
  var MATCHUP_KIND = 'BoxCast picture', MATCHUP_W = 1280, MATCHUP_H = 720, MATCHUP_FOLDER = 'Matchup pictures', MATCHUP_NOTE_MAX = 30;
  var MATCHUP_KEYS = { bg: 'Matchup Background', top: 'Matchup Top', under: 'Matchup Under', bottom: 'Matchup Bottom' };
  var MATCHUP_WORDS = { name: 'the broadcast’s name', date: 'the date', time: 'the time', place: 'the place', home: 'your school', away: 'the opponent', logos: 'a logo', top: 'the top line', bg: 'the background', look: 'the picture’s choices' };
  var MATCHUP_PARTS = ['name', 'date', 'time', 'place', 'home', 'away', 'logos', 'top', 'bg', 'look'];
  /** The three choices and the background (Settings › Crews › BoxCast › Matchup pictures). top: sport | school | none; under: mascot | school;
   * bottom: place | time; bg: a Drive file id ('' = a plain dark background). */
  function matchupOptions(S) {
    S = S || {};
    var top = str(S[MATCHUP_KEYS.top]).toLowerCase(), under = str(S[MATCHUP_KEYS.under]).toLowerCase(), bottom = str(S[MATCHUP_KEYS.bottom]).toLowerCase();
    return { top: ['sport', 'school', 'none'].indexOf(top) >= 0 ? top : 'sport', under: under === 'school' ? 'school' : 'mascot', bottom: bottom === 'time' ? 'time' : 'place', bg: driveFileId(S[MATCHUP_KEYS.bg]) || '' };
  }
  /** The event's note on the top line: only one short line (3683: a long note would crowd the picture). */
  function matchupNote(v) { var t = str(v).trim(); return t && t.length <= MATCHUP_NOTE_MAX && !/[\r\n]/.test(t) ? t : ''; }
  /** The picture's file name: the date, then the broadcast's name as the CSV gives BoxCast (3688), so the folder sorts like BoxCast's list. */
  function matchupFileName(date, name) {
    var n = str(name).replace(/[\u0000-\u001f\u007f\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 150) || 'Broadcast';
    return (isDate(str(date)) ? str(date) + ' ' : '') + n + '.png';
  }
  /** What one broadcast's picture shows. entry: a boxcastEntries row. → { key, kind: 'match' | 'one', top, left, right, title, when, place,
   * fileName, parts, hash, missing: [{ name, key }] }; left / right: { key, name, mascot, logo: { id, link, girls } | null } (left null: no home school). */
  function matchupPlan(M, entry, S) {
    var ev = (entry && entry.event) || (M.eventByKey || {})[str(entry && entry.key)] || {}, o = matchupOptions(S || M.settings), t = eventSchools(M, ev);
    var side = function (s, name) {
      var l = s ? schoolLogoFor(M, s, ev) : null;
      return { key: s ? s.key : '', name: s ? s.name : str(name).trim(), mascot: s && o.under === 'mascot' ? str(s.mascot) : '', logo: l ? { id: str(l.id), link: str(l.link), girls: !!l.girls } : null };
    };
    var left = str(ev.home) ? side(t.home, ev.home) : null;
    var right = left && str(ev.away) && !(t.home && t.away && t.home.key === t.away.key) ? side(t.away, ev.away) : null;  // bug-check: no home school = the one-picture layout, never half a matchup  // 3684: no opponent = one logo and the event's name
    var note = matchupNote(ev.notes);
    var top = o.top === 'none' ? '' : o.top === 'school' ? (left ? left.name : '') : [/^other$/i.test(str(ev.type)) ? '' : str(ev.type), note].filter(Boolean).join(' · ');  // "Other" says nothing on a picture
    var when = [str(ev.date) ? fmtDate(ev.date).toUpperCase() : '', isTime(str(ev.start)) ? fmtTime(ev.start) : ''].filter(Boolean).join(' · ');  // the event's start, not the broadcast's
    var place = o.bottom === 'place' ? str(ev.venue).trim() : '';
    var missing = [left, right].filter(function (x) { return x && !x.logo; }).map(function (x) { return { name: x.name, key: x.key }; });
    var lg = function (x) { return x && x.logo ? x.logo.id || x.logo.link : ''; };
    var parts = { name: str(entry && entry.name), date: str(ev.date), time: str(ev.start), place: place, home: left ? left.name + '|' + left.mascot : '', away: right ? right.name + '|' + right.mascot : '',
      logos: lg(left) + '|' + lg(right), top: top, bg: o.bg, look: o.top + '|' + o.under + '|' + o.bottom };
    return { key: str(ev.key || (entry && entry.key)), kind: right ? 'match' : 'one', top: top, left: left, right: right, title: right ? '' : str(ev.name), when: when, place: place,
      fileName: matchupFileName(ev.date, entry && entry.name), parts: parts, hash: hashText(MATCHUP_PARTS.map(function (k) { return parts[k]; }).join('\u0001')), missing: missing };
  }
  /** An event's picture row (Event Files, Kind BoxCast picture): the newest. */
  function matchupRow(M, eventKey) {
    var rows = ((M && M.db && M.db['Event Files']) || []).filter(function (r) { return str(r['Event Key']) === str(eventKey) && fileKind(r.Kind) === MATCHUP_KIND; });
    return rows.sort(function (a, b) { return str(b['Added At']).localeCompare(str(a['Added At'])); })[0] || null;
  }
  function matchupData(row) { var d = row && row.Data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } } return d && typeof d === 'object' && str(d.hash) ? d : null; }
  /** made | stale (changed: what changed, in his words) | nologo (a school has no logo: nothing is made, 3686) | none (not made yet). */
  function matchupState(M, entry, plan) {
    plan = plan || matchupPlan(M, entry);
    var row = matchupRow(M, entry.key), d = row ? matchupData(row) : null;
    if (row && d && d.hash === plan.hash && str(row['Drive ID'])) return { state: 'made', row: row, changed: [] };
    var changed = row && d && d.parts ? MATCHUP_PARTS.filter(function (k) { return str(d.parts[k]) !== str(plan.parts[k]); }).map(function (k) { return MATCHUP_WORDS[k]; }) : [];
    if (plan.missing.length) return { state: 'nologo', row: row, changed: changed };
    return { state: row ? 'stale' : 'none', row: row, changed: changed };
  }
  /** "Picture out of date: the time and the place changed". */
  function matchupStaleWords(changed) { return 'Picture out of date' + (changed && changed.length ? ': ' + joinAnd(changed) + ' changed' : ''); }
  /** The Event Files row for a picture just made (new: o.key; again: the same row, its file and Data replaced). made: { id, url }. */
  function matchupRowFor(o) {
    o = o || {};
    var row = eventFileRow({ key: o.key, year: o.year, event: o.event, kind: MATCHUP_KIND, name: str(o.plan && o.plan.fileName).replace(/\.png$/i, ''), driveId: str(o.made && o.made.id), link: str(o.made && o.made.url), now: o.now });
    row.Data = JSON.stringify({ hash: str(o.plan && o.plan.hash), parts: (o.plan && o.plan.parts) || {} });
    return row;
  }
  /** The zip's name (3690): "PiRaiders BoxCast pictures Fall 2026.zip". */
  function matchupZipName(prog, label) { return (str(prog) || 'PiRaiders') + ' BoxCast pictures' + (str(label) ? ' ' + str(label) : '') + '.zip'; }
