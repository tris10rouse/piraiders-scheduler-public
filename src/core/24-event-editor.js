/* PiRaiders Core, part 24: the event editor (R-04, R-17), typed dates and times. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0 (1996): giving an undated copy its date puts its copied times back and dates its prep. */
  /* 2.86.0 (R-118 slice 3, 2258): eventPageTabs, the event page's five tabs and when each needs you (at the end of this part). */
  /* ------------------------------------------------------------------ event editor (2.12.0, R-04 + R-17)
   * The Grid, the Calendar and the event details share these: the checks (decisions 297–303), a move and what it
   * touches (309–314), new event rows (293–295), delete (296) and pasted schedules (294). */
  var OPPONENT_TYPES = ['Football'];  // your General Sport events this year (WMI, Special Olympics, track meets) have no opponent
  /** Event Types › Has Opponent (2.12.0). Blank (a workbook from before 2.12.0) = on for Football only. */
  function hasOpponentValue(type, v) { return v === undefined || v === null || v === '' ? OPPONENT_TYPES.indexOf(str(type)) >= 0 : bool(v); }
  var CHECK_NAMES = { noVenue: 'No venue', noOpponent: 'No opponent', noChannel: 'Broadcast with no channel', pastTentative: 'Past and still tentative', copyHoliday: 'Copy on a holiday',
    shiftOutside: 'Shift outside its event', schoolDay: 'School day, no field trip', duplicate: 'Possible duplicate', overlap: 'Two events at once', imported: 'Imported with a problem', longDay: 'A very long day', sponsorAd: 'Sponsor ad missing', media: 'Media and scripts' };  // 2.65.0 (R-87 part 2, 1810)  // 2.46.0 (R-56, 1338)
  /** The first and last day of classes (Setup › School year), else the school year's own dates. */
  /** 2.21.0 bug-check: a copy of the School Years row with a blank First Day / Last Day filled in as Aug 1 / Jul 31 (the hint's promise). */
  function yearBounds(row, year) {
    var out = Object.assign({}, row || {}), m = /^(\d{4})-(\d{4})$/.exec(str(year));
    if (!m) return out;
    if (!isDate(str(out['First Day']).slice(0, 10))) out['First Day'] = m[1] + '-08-01'; else out['First Day'] = str(out['First Day']).slice(0, 10);
    if (!isDate(str(out['Last Day']).slice(0, 10))) out['Last Day'] = m[2] + '-07-31'; else out['Last Day'] = str(out['Last Day']).slice(0, 10);
    return out;
  }
  function classDays(M) {
    var a = str(M.settings['First Day of Classes: ' + M.year]), b = str(M.settings['Last Day of Classes: ' + M.year]);
    var flip = isDate(a) && isDate(b) && a > b;  // backlog B-01: a first day after the last is a typo: the school year's own dates count until it's fixed
    return { from: isDate(a) && !flip ? a : str(M.yearRow['First Day']), to: isDate(b) && !flip ? b : str(M.yearRow['Last Day']), set: isDate(a) && isDate(b) && !flip, flip: flip, first: isDate(a), last: isDate(b) };
  }
  /** When the school day ends for a school: the latest period end in Setup › Field trips › Bell schedule (any school when
   * blank), else 4:00 PM. Minutes after midnight. */
  function lastBell(M, school) {
    var all = 0, mine = 0;
    (M.db['Bell Schedule'] || []).forEach(function (b) {
      if (!isTime(b.End)) return; var e = timeMin(b.End);
      all = Math.max(all, e); if (school && str(b.School) === school) mine = Math.max(mine, e);
    });
    return mine || all || 16 * 60;
  }
  /** A school day: Monday–Friday, between the first and last day of classes, not in the school holidays (Hiring › Setup ›
   * Season and dates › School holidays). */
  function isSchoolDay(M, date, cd, off) {
    if (!isDate(date)) return false;
    var w = weekday(date); if (w === 0 || w === 6) return false;
    cd = cd || classDays(M); off = off || daysOffSet(M.settings['Hiring Days Off']);
    return !!(cd.from && cd.to && date >= cd.from && date <= cd.to && !off[date]);
  }
  /** Problems with this year's events (R-04). Each: { id, code, level, event, shift, text, field, hidden }.
   * id is what Events › Checks Hidden stores when you mark one This is fine. */
  function eventChecks(M) {
    var out = [], today = dayOf(M.now), cd = classDays(M), off = daysOffSet(M.settings['Hiring Days Off']);
    var add = function (ev, code, level, text, field, other) {
      var id = code + (other ? ':' + other : '');
      out.push({ id: id, code: code, name: CHECK_NAMES[code], level: level, event: ev.key, shift: other && M.shiftByKey[other] ? other : '', other: other || '', text: text, field: field || '', hidden: ev.hidden.indexOf(id) >= 0 });
    };
    M.events.forEach(function (ev) {
      if (ev.cancelled || ev.old) return;  // R-15 (870): old data is never checked
      if (!ev.venue) add(ev, 'noVenue', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') has no venue.', 'Venue');
      if (ev.typeRule.opponent && !ev.away) add(ev, 'noOpponent', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') is a ' + ev.type + ' event with no opponent.', 'Away School');
      var openNote = importNoteOpen(M, ev); if (openNote) add(ev, 'imported', 'warn', ev.name + ' (' + fmtDate(ev.date) + '): imported with a problem: ' + openNote, '');  // 2.34.0 (decision 1005): a part whose problem is gone clears itself  // 2.14.0: you ticked it anyway on the check screen
      if (ev.broadcast && !ev.channel) add(ev, 'noChannel', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') is broadcast but has no channel.', 'Broadcast Channel');
      // 2.36.0 (R-50, your screenshot: Pre Training 8:00 AM – 10:30 PM): an event of 12 hours or more is usually a typo in a time
      if (!ev.independent && ev.startDT && ev.endDT && hoursBetween(ev.startDT, ev.endDT) >= 12 && !ev.shifts.some(function (x) { return !x.cancelled && x.timing === 'Custom'; }) && ev.shifts.filter(function (x) { return !x.cancelled; }).length <= 1) add(  // a long day split into shifts is on purpose
        ev, 'longDay', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') runs ' + fmtRange(ev.startDT, ev.endDT) + ' (' + hrsWord(hoursBetween(ev.startDT, ev.endDT)) + '). Is the end time right?', 'Event End');
      // 2.76.0 (R-95, 1994): last year's copy, still to confirm, landed on one of your school holidays
      if (ev.tentative && isDate(ev.date) && ev.date >= today && off[ev.date] && ROLL_COPY_RE.test(ev.notes)) { var hol = daysOffList(M.settings['Hiring Days Off']).filter(function (r) { return r.from <= ev.date && r.to >= ev.date; })[0];
        add(ev, 'copyHoliday', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') was copied from last year and lands on ' + (hol && hol.name ? hol.name + ', a school holiday' : 'a school holiday') + '. Check its date.', 'Event Date'); }
      if (ev.tentative && isDate(ev.date) && (ev.date < today || (ev.date === today && ev.endDT && ev.endDT <= str(M.now).slice(0, 16)))) add(  // backlog B-01: one that ended earlier today is over too
       ev, 'pastTentative', 'warn', ev.name + ' (' + fmtDate(ev.date) + ') is over, but its date was never confirmed.', 'Event Date');
      if (ev.startDT && ev.endDT) ev.shifts.forEach(function (s) {
        if (s.cancelled || !s.start || !s.end) return;
        if (s.end <= addMin(ev.startDT, -180) || s.start >= addMin(ev.endDT, 180))
          add(ev, 'shiftOutside', 'warn', s.label + ': its work time (' + fmtDate(s.date) + ', ' + fmtRange(s.start, s.end) + ') is more than 3 hours away from the event (' + fmtDate(ev.date) + ', ' + fmtRange(ev.startDT, ev.endDT) + ').', 'Timing', s.key);
      });
      var live = ev.shifts.filter(function (s) { return !s.cancelled && s.start; });
      var during = live.filter(function (s) { return isSchoolDay(M, s.date, cd, off) && timeMin(s.start.slice(11)) < lastBell(M, ev.home); });
      if (during.length && !live.some(function (s) { return s.fieldTrip; })) {
        var first = during[0];
        add(ev, 'schoolDay', 'warn', ev.name + ' (' + fmtDate(first.date) + '): work starts at ' + fmtTime(first.start) + ', before the last bell (' + fmtTime(pad(lastBell(M, ev.home) / 60 | 0) + ':' + pad(lastBell(M, ev.home) % 60)) + '), and no shift needs a field trip form.' + (cd.set ? '' : cd.flip ? ' The first day of classes is after the last day: fix them in Settings › General › School calendar.' : ' Set the ' + (cd.first ? 'last day' : cd.last ? 'first day' : 'first and last day') + ' of classes in Settings › General › School calendar so summer days don’t count.'), 'Field Trip Needed');
      }
    });
    // 2.46.0 (R-56, 1338): a game that fits an Every-game-that-fits sponsor but doesn't have its ad. Add puts it on (never by itself).
    if ((M.sponsors || []).some(function (sp) { return sp.every && sp.active; })) {
      var adIdx = sponsorAdIndex(M);
      M.events.forEach(function (ev) {
        if (ev.cancelled || ev.old || ev.independent) return;
        sponsorGaps(M, ev, adIdx).forEach(function (g) {
          var what = g.all === 1 ? 'its ad isn’t' : g.ads.length === g.all ? 'its ads aren’t' : g.ads.length + ' of its ' + g.all + ' ads ' + (g.ads.length === 1 ? 'isn’t' : 'aren’t');
          add(ev, 'sponsorAd', 'warn', ev.name + ' (' + fmtDate(ev.date) + '): ' + g.sponsor.name + ' plays on every game that fits, but ' + what + ' on this one.', 'Files', g.sponsor.key);
        });
      });
    }
    // 2.65.0 (R-87 part 2, 1810): the media checks on each game to come (Warn or Info; This is fine hides one). Check 7 stays in the game's Media checks box (1849): the To-do already asks for the script.
    M.events.forEach(function (ev) { mediaChecks(M, ev).forEach(function (c) { if (c.n !== 7) add(ev, 'media', c.level, ev.name + ' (' + fmtDate(ev.date) + '): ' + c.text, 'Files', c.id); }); });
    // backlog B-01: an event with no times (or start = end) is compared too: no times on both = the same day; one moment = overlapping when it falls inside the other
    var timed = M.events.filter(function (e) { return !e.cancelled && !e.old && isDate(e.date); });
    var meets = function (a, b) {
      if (!(a.startDT && a.endDT) || !(b.startDT && b.endDT)) return !(a.startDT && a.endDT) && !(b.startDT && b.endDT) && a.date === b.date;
      return a.startDT === b.startDT || (a.startDT < b.endDT && b.startDT < a.endDT) || (a.startDT === a.endDT && a.startDT > b.startDT && a.startDT < b.endDT) || (b.startDT === b.endDT && b.startDT > a.startDT && b.startDT < a.endDT);
    };
    timed.forEach(function (a) {
      timed.forEach(function (b) {
        if (a === b || a.key < b.key || !meets(a, b)) return;  // once per pair, on the newer event (usually the copy)
        if (a.type === b.type && a.date === b.date && (a.home === b.home || (a.away && norm(a.away) === norm(b.away)))) add(a, 'duplicate',  // 2.13.0: the same school (or opponent): two schools' games on one night aren't copies
           'warn', a.name + ' and ' + b.name + ' are both ' + a.type + ' on ' + fmtDate(a.date) + (a.startDT && b.startDT ? ' at overlapping times' : ' with no times') + '. Is one a copy?', 'Event Date', b.key);
        else if (a.startDT && b.startDT && !a.independent && !b.independent) add(a, 'overlap', 'info', a.name + ' overlaps ' + b.name + ' on ' + fmtDate(a.date) + '. One crew can’t work both.', '', b.key);  // 2.13.0: a game students film on their own needs no crew
      });
    });
    return out;
  }
  /** Event checks by event key (the Grid's Problems column, the Calendar's dot). Hidden ones are left out unless asked. */
  function eventProblems(M, withHidden) {
    var by = {}; eventChecks(M).forEach(function (p) { if (!p.hidden || withHidden) (by[p.event] = by[p.event] || []).push(p); }); return by;
  }

  /** Rows for a new event and its one shift (New event, the Grid's quick add, Paste, Add on dates, Duplicate).
   * f: { name, type, date, start, end, home, away, venue, trip, broadcast, tentative, notes }. keys: { event, shift }.
   * 2.13.0: an Independent type's event has no shift (shift: null). */
  /** Text typed or pasted into an event: a leading = + - @ is taken off, so a CSV opened in Excel never runs it as a formula. */
  function cleanText(v) { return str(v).replace(/^[=+\-@\uFF1D\uFF0B\uFF0D\uFF20\t\r\s]+/, '').trim(); }  // backlog B-01: the full-width ＝ ＋ － ＠ too
  /** Notes and Venue (backlog B-01): a leading "-" is kept ("- bring the long lens"); the Sheet and every CSV write it as text anyway. */
  function cleanNote(v) { return str(v).replace(/^[=+@\uFF1D\uFF0B\uFF20\t\r\s]+/, '').trim(); }
  function newEventRows(M, f, keys, now) {
    var rule = M.types[str(f.type)] || {};
    f = Object.assign({}, f, { name: cleanText(f.name), away: cleanText(f.away), venue: cleanNote(f.venue), notes: cleanNote(f.notes) });
    var ev = { 'Event Key': keys.event, 'School Year': M.year, 'Event Date': str(f.date), 'Event Name': str(f.name), 'Event Type': str(f.type), 'Home School': str(f.home), 'Away School': str(f.away), Venue: str(f.venue),
      'Event Start': isTime(f.start) ? normTime(f.start) : '', 'Event End': isTime(f.end) ? normTime(f.end) : '', 'Broadcast Needed': rule.independent ? false : f.broadcast === undefined ? !!rule.broadcast : !!f.broadcast, 'Broadcast Channel': '',
      'Broadcast Start Override': '', 'Broadcast End Override': '', 'Broadcast Description': '', Cancelled: false, Tentative: !!f.tentative, Notes: str(f.notes), 'Checks Hidden': '', 'Calendar ID': str(f.calId), 'Import Note': str(f.importNote), 'Created At': now, 'Updated At': now };
    if (rule.independent) return { event: ev, shift: null };  // 2.13.0: a game students film on their own gets no crew shift
    if (!isTime(f.start) || !isTime(f.end)) return { event: ev, shift: null };  // 2.14.0: imported anyway with no time: Data check asks for one, then Add shift
    var sh = { 'Shift Key': keys.shift, 'Event Key': keys.event, 'Shift Name': str(f.name), Timing: rule.timing || 'Standard', 'Custom Start': '', 'Custom End': '', 'Availability Form': '', 'Field Trip Needed': !!f.trip,
      Cancelled: false, 'Roles Override': '', Notes: '', 'Created At': now, 'Updated At': now };
    return { event: ev, shift: sh };
  }
  /** A copy of an event on another date: the event row and every shift (Custom times move with it). keys: { event, shifts: [..] }. */
  function copyEventRows(M, evKey, date, keys, now) {
    var ev = M.eventByKey[evKey]; if (!ev) return null;
    var days = isDate(ev.date) && isDate(date) ? Math.round((dtMin(date + 'T00:00') - dtMin(ev.date + 'T00:00')) / 1440) : 0;
    var row = Object.assign({}, ev.row, COPY_CLEAN, { 'Event Key': keys.event, 'Event Date': date, Cancelled: false, 'Created At': now, 'Updated At': now });  // 2.75.0 (R-95, 1981): one copy rule with the rollover (COPY_CLEAN), the import warning too  // 2.67.0 bug-check: a copy has nothing loaded on the board yet  // 2.16.0 bug-check: a copy has no footage yet
    var shifts = ev.shifts.map(function (s, i) {
      var r = Object.assign({}, s.row, { 'Shift Key': keys.shifts[i], 'Event Key': keys.event, 'Created At': now, 'Updated At': now });  // a shift you dropped stays dropped
      if (str(r.Timing) === 'Custom') ['Custom Start', 'Custom End'].forEach(function (k) { if (isDT(r[k])) r[k] = addMin(str(r[k]).slice(0, 16), days * 1440); });  // 2.52.0 (1522): one side or both
      return r;
    });
    return { event: row, shifts: shifts };
  }

  /** What still points at an event or a shift, so it can only be cancelled, not deleted (decision 296). [] = it can go. */
  function deleteBlockers(M, ref) {
    var ev = M.eventByKey[ref], sh = M.shiftByKey[ref], keys = ev ? ev.shifts.map(function (s) { return s.key; }) : sh ? [sh.key] : [], out = [];
    if (!keys.length && !ev) return ['It no longer exists.'];
    if (ev) keys = keys.concat([ev.key]);  // bug-check: an independent game's field trip row is keyed by the game
    var has = function (k) { return keys.indexOf(str(k)) >= 0; }, db = M.db;
    var n = (db.Assignments || []).filter(function (a) { return has(a['Shift Key']) && str(a.Status) !== 'Removed'; }).length;  // taken off the crew = gone (a published month blocks on its own)
    if (n) out.push(plural(n, 'crew assignment') + ' (also past ones)');
    var att = (db.Attendance || []).filter(function (a) { return has(a['Shift Key']); }).length + (db['Work Log'] || []).filter(function (a) { return has(a['Shift Key']); }).length;
    if (att) out.push('attendance on file');
    var ans = (db.Availability || []).filter(function (a) { return has(a['Shift Key']) && str(a.Answer); }).length + (db['Availability Overrides'] || []).filter(function (a) { return has(a['Shift Key']); }).length;
    if (ans) out.push(plural(ans, 'availability answer'));
    if ((db['Form Map'] || []).some(function (q) { return has(q['Shift Key']); })) out.push('a question on an availability form');
    var ft = (db['Field Trips'] || []).filter(function (r) { return has(r['Shift Key']) && ['Exported', 'Submitted', 'Approved'].indexOf(str(r.Status)) >= 0; }).length;
    if (ft) out.push(plural(ft, 'field trip request') + ' exported or filed');
    var pub = (db.Publications || []).some(function (p) {
      if (str(p.Kind) !== 'Published') return false;
      var snap = p.Snapshot; if (typeof snap === 'string') { try { snap = JSON.parse(snap); } catch (e) { snap = null; } }
      return !!(snap && (snap.shifts || []).some(function (s) { return has(s.key); }));
    });
    if (pub) out.push('a published ParentSquare schedule');
    if (ev && boxcastExported(M)[ev.key]) out.push('a BoxCast export');
    if (ev && (db.Signups || []).some(function (r) { return str(r['Event Key']) === ev.key; })) out.push('a sign-up from the sign-up sheet');  // 2.16.0 bug-check: an independent game
    if (ev && (db.Equipment || []).some(function (r) { return str(r.Games).split(/\s*,\s*/).indexOf(ev.key) >= 0; })) out.push('equipment form answers');
    return out;
  }
  /** Row deletes for an event (with its shifts, prep tasks and unsent field trip rows) or one shift: [{table, key}]. */
  function deleteRows(M, ref) {
    var ev = M.eventByKey[ref], sh = M.shiftByKey[ref], out = [];
    var keys = ev ? ev.shifts.map(function (s) { return s.key; }) : sh ? [sh.key] : [];
    if (ev) { out.push({ table: 'Events', key: ev.key }); (M.db['Prep Tasks'] || []).forEach(function (t) { if (str(t['Event Key']) === ev.key) out.push({ table: 'Prep Tasks', key: str(t['Task Key']) }); });
      (M.db['Event Files'] || []).forEach(function (f) { if (str(f['Event Key']) === ev.key) out.push({ table: 'Event Files', key: str(f['File Key']) }); }); }  // 2.38.0 (decision 1079): the rows, never the files
    keys.forEach(function (k) { out.push({ table: 'Shifts', key: k }); });
    var ftKeys = ev ? keys.concat([ev.key]) : keys;  // bug-check: an independent game's unsent field trip row goes with it
    (M.db['Field Trips'] || []).forEach(function (r) { if (ftKeys.indexOf(str(r['Shift Key'])) >= 0) out.push({ table: 'Field Trips', key: rowKey('Field Trips', r) }); });
    ['Availability', 'Availability Reviews'].forEach(function (t) { (M.db[t] || []).forEach(function (r) { if (keys.indexOf(str(r['Shift Key'])) >= 0) out.push({ table: t, key: rowKey(t, r) }); }); });  // blank answers, old decisions
    (M.db.Assignments || []).forEach(function (r) { if (keys.indexOf(str(r['Shift Key'])) >= 0 && str(r.Status) === 'Removed') out.push({ table: 'Assignments', key: rowKey('Assignments', r) }); });  // taken off the crew
    return out;
  }

  /** A change to an event's date or times (and anything else in fields), worked out in full (decisions 309–314):
   *  - Custom shift times move with a new date and with a new start (by the same minutes);
   *  - unfinished prep tasks move by the same number of days;
   *  - impact: what students already saw (published month, form answers, field trips, BoxCast), the crew and who now clashes.
   * target: { event: key, fields: {Events fields} } or { shift: key, fields: {Shifts fields} }.
   * Returns { patches: [{table, key, fields}], impact } (impact.ask = ask before applying). */
  function planMove(db, M, target, opts) {
    opts = opts || {};
    var patches = [], fields = target.fields || {}, ev, shiftKeys = [];
    if (target.shift) {
      var s0 = M.shiftByKey[target.shift]; if (!s0) return { patches: [], impact: null };
      ev = s0.event; shiftKeys = [s0.key]; patches.push({ table: 'Shifts', key: s0.key, fields: fields });
    } else {
      ev = M.eventByKey[target.event]; if (!ev) return { patches: [], impact: null };
      shiftKeys = ev.shifts.map(function (s) { return s.key; });
      patches.push({ table: 'Events', key: ev.key, fields: fields });
      var nd = fields['Event Date'] !== undefined ? str(fields['Event Date']) : ev.date;
      var ns = fields['Event Start'] !== undefined ? str(fields['Event Start']) : ev.start;
      var days = isDate(ev.date) && isDate(nd) ? Math.round((dtMin(nd + 'T00:00') - dtMin(ev.date + 'T00:00')) / 1440) : 0;
      var mins = isTime(ev.start) && isTime(ns) && fields['Event Start'] !== undefined ? timeMin(ns) - timeMin(ev.start) : 0;
      var shift = days * 1440 + mins;
      if (shift) ev.shifts.forEach(function (s) {
        if (s.timing !== 'Custom' || (!isDT(s.row['Custom Start']) && !isDT(s.row['Custom End']))) return;
        var cf = {}; ['Custom Start', 'Custom End'].forEach(function (k) { if (isDT(s.row[k])) cf[k] = addMin(str(s.row[k]).slice(0, 16), shift); });  // 2.52.0 (1522): one side or both
        patches.push({ table: 'Shifts', key: s.key, fields: cf, custom: true });
      });
      if (days) (db['Prep Tasks'] || []).forEach(function (t) {
        if (str(t['Event Key']) !== ev.key || bool(t.Done) || !isDate(t['Due Date'])) return;
        patches.push({ table: 'Prep Tasks', key: str(t['Task Key']), fields: { 'Due Date': addDays(str(t['Due Date']), days) }, prep: true });
      });
      // backlog B-01: the crew's Shift Label ("2026-10-09 Football") moves with the date, so Change history names the new day
      if (days) (db.Assignments || []).forEach(function (r) {
        var lb = str(r['Shift Label']); if (shiftKeys.indexOf(str(r['Shift Key'])) < 0 || !isDate(lb.slice(0, 10))) return;
        patches.push({ table: 'Assignments', key: rowKey('Assignments', r), fields: { 'Shift Label': addDays(lb.slice(0, 10), days) + lb.slice(10) }, label: true });
      });
      // 2.81.0 (your Change on 1996): a copy with no date gets one: its shifts' copied times come back on that day, and its prep tasks get their due dates.
      if (!isDate(ev.date) && isDate(nd)) {
        ev.shifts.forEach(function (s) { var cf = copyTimesBack(s.row, nd); if (cf) patches.push({ table: 'Shifts', key: s.key, fields: cf, custom: true }); });
        var tpl = (db['Task Templates'] || []).filter(function (t) { return str(t['Event Type']) === ev.type; });
        (db['Prep Tasks'] || []).forEach(function (t) {
          if (str(t['Event Key']) !== ev.key || bool(t.Done) || isDate(t['Due Date'])) return;
          var m = tpl.filter(function (x) { return str(x.Task) === str(t.Task); })[0];
          patches.push({ table: 'Prep Tasks', key: str(t['Task Key']), fields: { 'Due Date': addDays(nd, -(m ? num(m['Days Before']) || 0 : 0)) }, prep: true });
        });
      }
    }
    // The world after the change, to compare with.
    var db2 = {}; Object.keys(db).forEach(function (t) { db2[t] = db[t]; });
    var byTable = {}; patches.forEach(function (p) { (byTable[p.table] = byTable[p.table] || {})[p.key] = p.fields; });
    Object.keys(byTable).forEach(function (t) {
      db2[t] = (db[t] || []).map(function (r) { var f = byTable[t][rowKey(t, r)]; return f ? Object.assign({}, r, f) : r; });
    });
    var M2 = buildModel(db2, { year: M.year, now: M.now });
    var im = { event: ev.key, name: ev.name, shifts: [], crew: [], clashes: [], answered: 0, forms: [], published: [], trips: [], boxcast: false,
      prepMoved: patches.filter(function (p) { return p.prep; }).length, customMoved: patches.filter(function (p) { return p.custom; }).length, changed: false };
    var ev2 = M2.eventByKey[ev.key];
    im.fromDate = ev.date; im.toDate = ev2 ? ev2.date : ev.date;
    var pubs = (db.Publications || []).filter(function (p) { return str(p.Kind) === 'Published' && (!str(p['School Year']) || str(p['School Year']) === M.year); });
    var seenStu = {}, seenAns = {}, sent =['Exported', 'Submitted', 'Approved'];
    shiftKeys.forEach(function (k) {
      var a = M.shiftByKey[k], b = M2.shiftByKey[k]; if (!a || !b) return;
      if (a.start === b.start && a.end === b.end && a.date === b.date) return;  // an event with no times can still change date
      im.changed = true;
      im.shifts.push({ key: k, label: a.label, from: a.start ? fmtDate(a.date) + ', ' + fmtRange(a.start, a.end) : fmtDate(a.date), to: b.start ? fmtDate(b.date) + ', ' + fmtRange(b.start, b.end) : fmtDate(b.date), fromMonth: a.month, toMonth: b.month });
      if (a.cancelled) return;
      Object.keys(studentsOnShift(M, a)).forEach(function (st) {
        if (!seenStu[st]) { seenStu[st] = 1; im.crew.push(st); }
        if (clashes(M2, st, b).overlap.length && im.clashes.indexOf(st) < 0) im.clashes.push(st);
      });
      // backlog B-08: a student who answered for both shifts of a two-shift event counts once ("2 students", not 4)
      var ans = M.students.filter(function (st) { return availability(M, st.key, k).source === 'form'; });
      ans.forEach(function (st) { if (!seenAns[st.key]) { seenAns[st.key] = 1; im.answered++; } });
      if (ans.length && im.forms.indexOf(a.form) < 0) im.forms.push(a.form);
      [a.month, b.month].forEach(function (mo) {
        if (im.published.indexOf(mo) >= 0) return;
        if (pubs.some(function (p) {
          if (str(p.Month) !== mo) return false;
          var snap = p.Snapshot; if (typeof snap === 'string') { try { snap = JSON.parse(snap); } catch (e) { snap = null; } }
          return !snap || !snap.shifts || mo !== a.month || snap.shifts.some(function (x) { return x.key === k; });
        })) im.published.push(mo);
      });
      (db['Field Trips'] || []).forEach(function (r) {
        if (str(r['Shift Key']) === k && sent.indexOf(str(r.Status)) >= 0 && (!str(r['School Year']) || str(r['School Year']) === M.year)) im.trips.push({ shift: k, school: str(r.School), status: str(r.Status) });
      });
    });
    // The event itself (an event with no shifts moves too); BoxCast only when what BoxCast has changed (date, broadcast times).
    if (ev2 && (ev2.date !== ev.date || ev2.startDT !== ev.startDT || ev2.endDT !== ev.endDT)) {
      if (!im.changed) im.shifts.push({ key: '', label: ev.name, from: fmtDate(ev.date) + (ev.startDT ? ', ' + fmtRange(ev.startDT, ev.endDT) : ''), to: fmtDate(ev2.date) + (ev2.startDT ? ', ' + fmtRange(ev2.startDT, ev2.endDT) : ''), fromMonth: ev.month, toMonth: ev2.month });
      im.changed = true;
    }
    // 2.15.0: a field trip form already sent for a school-day independent game (keyed by the game).
    if (ev2 && ev.independent && (ev2.date !== ev.date || ev2.start !== ev.start || ev2.end !== ev.end || ev2.schoolDayMark !== ev.schoolDayMark || !!ev2.cancelled !== !!ev.cancelled)) (db['Field Trips'] || []).forEach(function (r) {  // 2.32.0 bug-check: the form's return time follows the end
      if (str(r['Shift Key']) === ev.key && sent.indexOf(str(r.Status)) >= 0 && (!str(r['School Year']) || str(r['School Year']) === M.year)) { im.trips.push({ shift: ev.key, school: str(r.School), status: str(r.Status) }); im.changed = true; }
    });
    // 2.14.0 (decision 355): a student signed up to film this independent game.
    if (ev2 && ev.independent && ev.signup && (ev2.date !== ev.date || ev2.start !== ev.start || !!ev2.cancelled !== !!ev.cancelled)) { im.signup = { name: ev.signup.name, first: ev.signup.name.split(' ')[0], cancelled: !!ev2.cancelled, back: !ev2.cancelled && !!ev.cancelled }; im.changed = true; }
    if (ev2 && ev.broadcast && !ev.cancelled && boxcastExported(M)[ev.key] && (ev2.date !== ev.date || ev2.bStart !== ev.bStart || ev2.bEnd !== ev.bEnd)) im.boxcast = true;
    // 2.36.0 (R-49): a new time on the same day. Answers stay (only a new date asks again). An event that's over or underway is a
    // correction: no question at all. One coming up: a new end asks only about a real clash or something outside the app to correct
    // (a field trip form, BoxCast); a new start is the bigger deal (who said they were free at the old time, the posted schedule).
    var sameDay = im.changed && im.fromDate === im.toDate && shiftKeys.every(function (k) { var a = M.shiftByKey[k], b = M2.shiftByKey[k]; return !a || !b || a.date === b.date; });
    if (sameDay) {
      // bug-check: over / underway / coming from the shifts that change (not a setup shift on another day, never a cancelled one);
      // an event with no times yet goes by its new ones.
      var moving = shiftKeys.map(function (k) { return M.shiftByKey[k]; }).filter(function (x) { var y = x && M2.shiftByKey[x.key]; return x && !x.cancelled && y && (x.start !== y.start || x.end !== y.end); });
      var onDay = moving.filter(function (x) { return x.date === ev.date; }); if (onDay.length && !target.shift) moving = onDay;  // a setup shift on another day moves along, but the game's day decides
      var st0 = '', en0 = '';
      moving.forEach(function (x) { var y = M2.shiftByKey[x.key], a0 = x.start || y.start, b0 = x.end || y.end; if (a0 && (!st0 || a0 < st0)) st0 = a0; if (b0 && b0 > en0) en0 = b0; });
      if (!st0) { st0 = ev.startDT || (ev2 && ev2.startDT) || ''; en0 = ev.endDT || (ev2 && ev2.endDT) || ''; }
      var begun = st0 ? M.now >= st0 : ev.date <= dayOf(M.now);
      im.when = !begun ? 'coming' : (en0 && M.now >= en0) || (!en0 && ev.date < dayOf(M.now)) ? 'over' : 'underway';
      im.sameDay = true;
      im.startMoved = shiftKeys.some(function (k) { var a = M.shiftByKey[k], b = M2.shiftByKey[k]; return a && b && a.start !== b.start; }) || (!!ev2 && ev2.startDT !== ev.startDT);
      im.answered = 0; im.forms = [];
      im.free = [];
      if (im.startMoved) shiftKeys.forEach(function (k) { var a = M.shiftByKey[k]; if (!a || a.cancelled) return; M.students.forEach(function (stu) { var av = availability(M, stu.key, k); if (av.code === 'A' && (av.source === 'form' || av.source === 'override') && im.free.indexOf(stu.key) < 0) im.free.push(stu.key); }); });
      if (im.when !== 'coming') { im.quiet = true; im.clashes = []; im.free = []; im.ask = false; return { patches: patches, impact: im }; }
      im.ask = !!(im.clashes.length || im.trips.length || im.boxcast || (im.startMoved && (im.published.length || im.free.length || im.signup)));
      return { patches: patches, impact: im };
    }
    im.ask = im.changed && !!(im.published.length || im.answered || im.trips.length || im.boxcast || im.signup);
    return { patches: patches, impact: im };
  }
  /** The move question's lines, in plain words (decision 310). Names are first name and last initial. */
  function moveLines(M, im) {
    if (!im || !im.changed) return [];
    var out = [], name = function (k) { return weeklyName(M.studentByKey[k]); };
    im.shifts.forEach(function (s) { out.push(s.label + ': ' + s.from + ' → ' + s.to + '.'); });
    if (im.crew.length) out.push(plural(im.crew.length, 'student') + ' on the crew.' + (im.clashes.length ? ' ' + im.clashes.length + (im.clashes.length === 1 ? ' has' : ' have') + ' another shift then: ' + im.clashes.map(name).join(', ').replace(/\.$/, '') + '.' : ''));
    if (im.answered) out.push(plural(im.answered, 'student') + ' answered the ' + im.forms.join(' and ') + ' form for the old time. Their answers will count as No response until Add new shifts to forms asks again with the new time.');
    if (im.free && im.free.length) out.push(plural(im.free.length, 'student') + ' said they were free at the old time: ' + im.free.map(name).join(', ').replace(/\.$/, '') + '. Their answers stay.');
    im.trips.forEach(function (t) { out.push('Field trip for ' + t.school + ': ' + t.status + '. The district form will need a correction.'); });
    if (im.boxcast) out.push('Already in BoxCast: update it there.');
    im.published.forEach(function (mo) { out.push(fmtMonth(mo) + ' is published on ParentSquare: the Change notice will list this.'); });
    if (im.prepMoved) out.push(plural(im.prepMoved, 'unfinished prep task') + (im.prepMoved === 1 ? ' moves' : ' move') + ' with it.');
    if (im.customMoved) out.push(plural(im.customMoved, 'custom shift time') + (im.customMoved === 1 ? ' moves' : ' move') + ' with it.');
    return out;
  }

  /** 2.12.2: the move question in three parts. changes = what you are changing (from → to); touches = what students
   * already saw; after = what to do once you confirm (these also go on Home's To-do list until done). */
  function moveSummary(M, im) {
    var out = { changes: [], touches: [], after: [] };
    if (!im || !im.changed) return out;
    var name = function (k) { return weeklyName(M.studentByKey[k]); };
    im.shifts.forEach(function (s) { out.changes.push(s.label + ': ' + s.from + ' → ' + s.to); });
    if (im.crew.length) out.touches.push(plural(im.crew.length, 'student') + ' on the crew' + (im.clashes.length ? '; ' + im.clashes.length + (im.clashes.length === 1 ? ' has' : ' have') + ' another shift at the new time: ' + im.clashes.map(name).join(', ').replace(/\.$/, '') : '') + '.');
    if (im.answered) out.touches.push(plural(im.answered, 'student') + ' answered the ' + im.forms.join(' and ') + ' form for the old time.');
    if (im.free && im.free.length) out.touches.push(plural(im.free.length, 'student') + ' said they were free at the old time: ' + im.free.map(name).join(', ').replace(/\.$/, '') + '. Check they still are (their answers stay).');
    im.published.forEach(function (mo) { out.touches.push(fmtMonth(mo) + ' is posted on ParentSquare.'); });
    im.trips.forEach(function (t) { out.touches.push('Field trip for ' + t.school + ' is ' + t.status.toLowerCase() + '.'); });
    if (im.boxcast) out.touches.push('It is already in BoxCast.');
    if (im.signup) out.touches.push(im.signup.name + ' signed up to film it.');
    if (im.prepMoved) out.touches.push(plural(im.prepMoved, 'unfinished prep task') + (im.prepMoved === 1 ? ' moves' : ' move') + ' with it.');
    if (im.customMoved) out.touches.push(plural(im.customMoved, 'custom shift time') + (im.customMoved === 1 ? ' moves' : ' move') + ' with it.');
    im.published.forEach(function (mo) { out.after.push('Send a change notice for ' + fmtMonth(mo) + ' (Tell people › Changes since posting), then record the new version.'); });
    if (im.answered) out.after.push('Ask again with the new time (Availability › Forms › Add new shifts to forms), or record their answers by hand in Availability.');
    if (im.trips.length) out.after.push('Correct the field trip form with the district.');
    if (im.boxcast) out.after.push('Update the broadcast in BoxCast.');
    if (im.crew.length) out.after.push('Tell the crew (Email the crew, right after you confirm).');
    if (im.signup) out.after.push('Tell ' + im.signup.first + (im.signup.cancelled ? ' the game is cancelled.' : im.signup.back ? ' the game is back on.' : ' the new time (the sign-up sheet shows it within the hour).'));
    return out;
  }

  /* ---------- typed dates and times (the Grid, Paste a schedule) */
  /** "7:00 PM", "7 pm", "7p", "19:00", "1900", "noon" → "HH:MM"; '' when it isn't a time. */
  function parseTimeText(t, preferPM) {
    t = str(t).toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
    if (!t) return '';
    if (t === 'noon') return '12:00';
    if (t === 'midnight') return '00:00';
    var m = /^(\d{1,2})(?::?(\d{2}))?(?::\d{2})?\s*(a|am|p|pm)?$/.exec(t);  // "7:00:00 PM" (Google Sheets) too
    if (!m) return '';
    var h = +m[1], mi = m[2] ? +m[2] : 0, ap = m[3] ? m[3].charAt(0) : '';
    if (!m[2] && !ap && t.length > 2) return '';
    if (mi > 59 || h > 23 || (ap && (h < 1 || h > 12))) return '';
    if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
    if (!ap && preferPM && h >= 1 && h <= 9 && m[1].charAt(0) !== '0') h += 12;  // "7:00" on a game schedule is the evening; "10:00" a Saturday morning, "08:00" a 24-hour time (2.13.0)
    return pad(h) + ':' + pad(mi);
  }
  /** An end time typed after a start: "11:00" after 9:00 AM is 11 AM; "10:30" after 7 PM is 10:30 PM. With no AM/PM
   * the end is whichever of the two comes soonest after the start (2.12.1). '' when it isn't a time. */
  function endNear(start, text, preferPM) {
    var e = parseTimeText(text, preferPM); text = str(text);
    if (!e || !isTime(start) || /[ap]\.?m?\.?\s*$/i.test(text) || !/^\d/.test(text) || +(/\d{1,2}/.exec(text) || ['99'])[0] > 12) return e;
    var a = parseTimeText(text), bm = (timeMin(a) + 720) % 1440, b = pad(bm / 60 | 0) + ':' + pad(bm % 60);
    return (bm - timeMin(start) + 1440) % 1440 < (timeMin(a) - timeMin(start) + 1440) % 1440 ? b : a;
  }
  var MONTH_WORDS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  /** A month's word ("oct", "october", "sept") → 1–12, or 0. */
  function monthWord(w) { w = str(w).toLowerCase(); var k = MONTH_WORDS.indexOf(w.slice(0, 3)); return k >= 0 && /^[a-z]+$/.test(w) && (w.length === 3 || 'january february march april may june july august september october november december sept'.split(' ').indexOf(w) >= 0) ? k + 1 : 0; }
  /** B-19: a schedule's time cell → { start, end } as texts parseTimeText reads: "7:00 PM CT" → 7:00 PM (only Central's labels are dropped);
   * "7:00-9:00 PM" → 7:00 PM and 9:00 PM (a start with no AM/PM takes the end's, unless that puts it after the end). */
  function pasteTimeParts(t) {
    t = str(t).replace(/\s*\(?\b(?:c[sd]?t|central(?: time)?)\b\.?\)?\s*$/i, '').trim();
    var one = '(\\d{1,2}(?::\\d{2})?\\s*(?:[ap]\\.?(?:m\\.?)?)?)', m = new RegExp('^' + one + '\\s*(?:[-–—]|\\bto\\b)\\s*' + one + '$', 'i').exec(t);
    if (!m || !/[:apm]/i.test(t)) return { start: t, end: '' };
    var a = m[1].trim(), b = m[2].trim(), ap = /[ap]\.?(?:m\.?)?$/i.exec(b);
    if (ap && !/[ap]\.?(?:m\.?)?$/i.test(a)) {
      var same = parseTimeText(a + ' ' + ap[0]), e = parseTimeText(b), other = /^p/i.test(ap[0]) ? 'AM' : 'PM';
      a = same && e && timeMin(same) >= timeMin(e) && parseTimeText(a + ' ' + other) ? a + ' ' + other : a + ' ' + ap[0];
    }
    return { start: a, end: b };
  }
  /** "2026-09-04", "9/4/2026", "9/4/26", "9/4", "Sep 4", "Fri, September 4", "4 Sep 2026" → "YYYY-MM-DD"; '' if not a date.
   * A date with no year goes in the school year that starts in `season` (August–December = that year, January–July = the next). */
  function parseDateText(t, season) {
    t = str(t).toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[,.]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    var y = 0, mo = 0, d = 0, m;
    t = t.replace(/[–—]/g, '-');
    if ((m = /^(\d{4})([-\/])(\d{1,2})\2(\d{1,2})/.exec(t))) { y = +m[1]; mo = +m[3]; d = +m[4]; }  // B-19: 2026/10/16 too
    else if ((m = /^(?:(?:mon|tue|wed|thu|fri|sat|sun)[a-z]* )?(\d{1,2})-([a-z]{3,9})(?:-(\d{4}|\d{2}))?(?:\s|$)/.exec(t)) && monthWord(m[2])) { d = +m[1]; mo = monthWord(m[2]); y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 0; }  // B-19: 16-Oct, 16-Oct-26 (a spreadsheet's date)
    else if ((m = /(?:^|\s)(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:\s|$|-)/.exec(t))) { mo = +m[1]; d = +m[2]; y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : 0; }
    else {
      var words = t.split(' '), mi = -1;
      words.forEach(function (w, i) { var k = monthWord(w); if (mi < 0 && k) { mi = i; mo = k; } });
      if (mi < 0) return '';
      var after = str(words[mi + 1]).replace(/-.*$/, ''), before = str(words[mi - 1]).replace(/-.*$/, '');  // B-19: "Sep 4-5" is read as its first day, as "Sep 4 - 5" always was
      if (/^\d{1,2}$/.test(after || '')) { d = +after; if (/^\d{4}$/.test(words[mi + 2] || '')) y = +words[mi + 2]; }
      else if (/^\d{1,2}$/.test(before || '')) { d = +before; if (/^\d{4}$/.test(after || '')) y = +after; }
      else return '';
    }
    if (!y) { var s = +season || new Date().getFullYear(); y = mo >= 8 ? s : s + 1; }  // the school year runs August to July
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    var out = y + '-' + pad(mo) + '-' + pad(d);
    return addDays(out, 0) === out ? out : '';  // Feb 30 is not a date
  }
  /** Cells from pasted text: tab-separated (a spreadsheet or web table), else CSV with quotes. Blank lines dropped. */
  function parsePasted(text) {
    text = str(text).replace(/\r\n?/g, '\n');
    var rows = parseCells(text, true);
    if (rows === null) rows = parseCells(text, false);  // a quote that never closes: read the quotes as plain text
    // A table copied out of a PDF often arrives as plain lines ("Fri 9/4 Rockwall 6:00 PM"): split each line itself.
    if (rows.length && rows.every(function (r) { return r.length === 1; })) {
      var loose = rows.map(function (r) { return looseLine(r[0]); });
      if (loose.filter(Boolean).length >= Math.ceil(rows.length * 0.6)) rows = looseTidy(rows.map(function (r, i) { return loose[i] || r; }), loose);
    } else if (text.indexOf('\t') < 0 && rows.length) {
      // "Fri, Sep 4, 2026  Rockwall  7 PM": commas inside the date, not columns. Read the lines loose when their first cell isn't a date.
      var lines = text.split('\n').map(str).filter(Boolean), lz = lines.map(looseLine);
      var firstDates = rows.filter(function (r) { return parseDateText(r[0], 0); }).length;
      if (lz.filter(function (x) { return x && x[2]; }).length >= Math.ceil(lines.length * 0.6) && (firstDates < Math.ceil(rows.length * 0.6) || rows.filter(function (r) { return /^\d{4}\b/.test(str(r[1])); }).length >= Math.ceil(rows.length * 0.6))) rows = looseTidy(lines.map(function (l, i) { return lz[i] || [l]; }), lz);
    }
    return rows;
  }
  /** B-19: lines read loose. A heading line ("Date Opponent Time": no date, no digit, every word a heading) is dropped: the loose columns are
   * date, the rest, start, end whatever it says. A column no line fills (a list of dates only) is dropped too. */
  var LOOSE_HEAD = /^(day|date|dates|when|opponent|opponents|vs\.?|versus|team|teams|event|events|game|games|time|times|start|end|kickoff|location|site|place|venue|where|h\/a|home\/away|home|away|level|sport|type|result|results|score|notes?)$/i;
  function looseTidy(rows, loose) {
    rows = rows.filter(function (r, i) { if (loose[i] || r.length !== 1 || /\d/.test(r[0])) return true; var ws = str(r[0]).split(/[\s,;|]+/).filter(Boolean); return !(ws.length >= 2 && ws.every(function (w) { return LOOSE_HEAD.test(w); })); });
    var w = rows.reduce(function (n, r) { return Math.max(n, r.length); }, 0);
    for (var c = w - 1; c >= 1; c--) { if (rows.every(function (r) { return !str(r[c]); })) rows = rows.map(function (r) { return r.length > c ? r.slice(0, c).concat(r.slice(c + 1)) : r; }); }
    return rows;
  }
  var LOOSE_MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?', LOOSE_TO = '(?:\\s*[-–—]\\s*(?:' + LOOSE_MON + '\\s*)?\\d{1,2}(?:\\/\\d{1,2})?(?:\\/\\d{2,4})?(?:st|nd|rd|th)?(?!\\s*(?::|[ap]\\.?m|\\d)))?';  // B-19: "-5", "-9/5", " - Sep 5"; never a time ("10/16 - 7 PM")
  var LOOSE_DATE = new RegExp('(?:^|\\s)((?:\\d{4}[-\\/]\\d{1,2}[-\\/]\\d{1,2})|(?:\\d{1,2}-' + LOOSE_MON + '(?:-\\d{2,4})?)|(?:\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?' + LOOSE_TO + ')|(?:' + LOOSE_MON + '\\s+\\d{1,2}(?:st|nd|rd|th)?' + LOOSE_TO + '(?:,?\\s+\\d{4})?))(?=\\s|,|$)', 'i');
  var LOOSE_TIME = /(?:^|\s|[-–])(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)|\d{1,2}:\d{2}|tba|tbd|noon)(?=\s|$|-|–)/ig;
  /** One line of text → [date, the rest, start, end], or null when it has no date. */
  function looseLine(line) {
    line = str(line);
    var parts = line.split(/\s{2,}/);
    if (parts.length >= 3) return parts.map(str);  // columns kept apart by runs of spaces
    var dm = LOOSE_DATE.exec(line); if (!dm) return null;
    var rest = (line.slice(0, dm.index) + ' ' + line.slice(dm.index + dm[0].length)), times = [], m;
    rest = rest.replace(/(\d|[ap]\.?m\.?)\s*\(?(?:\bc[sd]?t\b|\bcentral(?: time)?(?=\s*(?:\)|,|$)))\)?/ig, '$1');  // B-19: "6:00 PM CT": the zone's label isn't the team ("7:00 PM Central Catholic" keeps its team)
    LOOSE_TIME.lastIndex = 0;
    while ((m = LOOSE_TIME.exec(rest))) times.push(m[1]);
    times.forEach(function (t) { rest = rest.replace(t, ' '); });
    rest = rest.replace(/\b(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(day|nesday|sday|urday)?\b\.?,?/ig, ' ').replace(/\s*[-–]\s*$/, '').replace(/^\s*[-–,]\s*/, '').replace(/\s+/g, ' ').trim();
    return [str(dm[1]), rest, times[0] || '', times[1] || ''];
  }
  function parseCells(text, quotes) {
    var firstLine = (str(text).split(/\r?\n/).filter(function (l) { return l.trim(); })[0] || '');  // 2.19.1 (QA): one stray tab in a note doesn't make a CSV tab-separated
    var bare = firstLine.replace(/(^|[\t,]) *"(?:[^"]|"")*"(?= *(?:[\t,]|$))/g, '$1');  // 2.61.1 (bug-check, fuzzing): a tab inside a quoted cell isn't the separator (verification: only a whole quoted cell; Monitor 7" stays)
    var sep = bare.indexOf('\t') >= 0 ? '\t' : ',', rows = [], cells = [], cur = '', q = false, start = true;
    // One pass that knows quotes, so a quoted cell may hold the separator or a line break (a spreadsheet note).
    for (var i = 0; i <= text.length; i++) {
      var c = i < text.length ? text.charAt(i) : '\n';
      if (q) {
        if (c === '"' && text.charAt(i + 1) === '"') { cur += '"'; i++; }
        else if (c === '"') { var nx = text.charAt(i + 1); if (nx && nx !== sep && nx !== '\n' && nx !== ' ') return null; q = false; }  // "a"b: these quotes are text
        else cur += c;
        continue;
      }
      if (c === '"' && start && quotes) { q = true; start = false; continue; }
      if (c === sep) { cells.push(str(cur)); cur = ''; start = true; continue; }
      if (c === '\n') { cells.push(str(cur)); if (cells.some(function (x) { return x; })) rows.push(cells); cells = []; cur = ''; start = true; continue; }
      cur += c; if (c !== ' ') start = false;
    }
    return q ? null : rows;
  }
  var PASTE_FIELDS = ['Skip', 'Date', 'Event name', 'Opponent', 'Starts', 'Ends', 'Venue', 'Type', 'Home school', 'Notes', 'Level', 'Home or away', 'Coverage', 'Check', 'Calendar ID'];
  /** The schedule import file (R-05 option B, 2.13.0): the columns the PiRaiders schedule import skill writes, in order.
   * Paste a schedule… and Import a file… read it the same way (decision 377). */
  var IMPORT_HEADERS = ['Date', 'Event name', 'Type', 'Level', 'Opponent', 'Home school', 'Home or away', 'Venue', 'Starts', 'Ends', 'Coverage', 'Notes', 'Check'];
  /** Which column is which (Paste a schedule): by its heading, else by what is in it. Returns { header: bool, map: [field per column] }. */
  function guessPasteColumns(rows, season) {
    var w = rows.reduce(function (n, r) { return Math.max(n, r.length); }, 0), first = rows[0] || [];
    var byHead = function (h) {
      h = norm(h);
      if (/^(home or away|home\/away|home away|h\/a|home or away\?|site type)$/.test(h)) return 'Home or away';  // 2.13.0, before Opponent ("away") and Home school ("home")
      if (/^(level|team level)$/.test(h)) return 'Level';
      if (/^coverage$/.test(h)) return 'Coverage';
      if (/^(check|checks|claude check)$/.test(h)) return 'Check';
      if (/^(calendar id|uid|source id|event id)$/.test(h)) return 'Calendar ID';  // 2.13.1: a calendar link's own id for each game
      if (/^(date|when)\b|date$/.test(h)) return 'Date';
      if (/^day$/.test(h)) return '';  // "Day" is usually Fri, Sat: what is in it decides
      if (/opponent|vs|versus|against|visitor|visiting|guest|^away\b|^team$|^teams$/.test(h)) return 'Opponent';
      if (/^(event|name|title|event name|game|description)$/.test(h)) return 'Event name';
      if (/^(time|start|starts|start time|kick ?off|kickoff|game time|game start|tip ?off|first pitch|match time|event time)$/.test(h)) return 'Starts';  // 2.27.1 bug-check: Game Time
      if (/\b(bus|depart|departs|departure|leave|leaves|call time|report time|arrive|arrival|dismiss|dismissal|release)\b/.test(h)) return '-';  // not the game's time: never guessed as Starts or Ends
      if (/^(end|ends|end time)$/.test(h)) return 'Ends';
      if (/venue|location|site|stadium|field|place|where/.test(h)) return 'Venue';
      if (/^(type|sport|event type)$/.test(h)) return 'Type';
      if (/home|host|school/.test(h)) return 'Home school';
      if (/note|comment/.test(h)) return 'Notes';
      return '';
    };
    var header = first.some(function (c) { var b = byHead(c); return b && b !== '-'; }) && !first.some(function (c) { return parseDateText(c, season); });
    var body = header ? rows.slice(1) : rows, map = [], skipCol = {}, i;
    // Headed columns first, so a column you named keeps its name; then the rest by what is in them.
    for (i = 0; i < w; i++) { var hf = header ? byHead(first[i]) : ''; if (hf === '-') { skipCol[i] = 1; map.push('Skip'); continue; } map.push(hf && map.indexOf(hf) < 0 ? hf : ''); }
    for (i = 0; i < w; i++) {
      if (map[i] || skipCol[i]) continue;
      var vals = body.map(function (r) { return str(r[i]); }).filter(Boolean), f = '';
      var all = function (fn) { return vals.length && vals.filter(fn).length >= Math.ceil(vals.length * 0.6); };
      if (all(function (v) { return parseDateText(v, season); })) f = 'Date';
      else if (all(function (v) { return ((/[:apm]/i.test(v) || /^\d{4}$/.test(v)) && parseTimeText(pasteTimeParts(v).start)) || /^(tb[ad]|noon|midnight)$/i.test(v); })) f = map.indexOf('Starts') < 0 ? 'Starts' : 'Ends';  // a bare 1, 2, 3 is a week number, not a time
      else if (all(function (v) { return /^(vs\.?|@|at\s)/i.test(v); })) f = 'Opponent';
      else if (all(function (v) { return /^(home|away|neutral|h|a|n)$/i.test(v); })) f = 'Home or away';  // 2.13.0: was skipped
      else if (all(function (v) { return levelOf(v) !== ''; })) f = 'Level';
      if (f && map.indexOf(f) >= 0) f = '';
      if (!f && all(function (v) { return /^(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?$/i.test(v) || /^[a-z]\.?$/i.test(v) || /^(home|away|h\/a)$/i.test(v); })) f = 'Skip';  // a weekday or H/A column
      // 2.19.1 (QA): a named column we don't know (Result, Bus) is skipped, never read as the event's name.
      map[i] = f || (header && str(first[i]) ? 'Skip' : map.indexOf('Event name') >= 0 || vals.every(function (v) { return /^\d+$/.test(v); }) ? 'Skip' : 'Event name');
    }
    return { header: header, map: map };
  }
  /* 2.86.0 (R-118 slice 3, decisions 2257, 2258): the event page's tabs. One rule says what each tab holds and when it needs you;
   * the view draws it (the counts, the amber dot, Summary's "Next: …"). o.now (default M.now). Returns
   * { tabs: [{ key, label, count, need, why }], next } with key summary|crew|files|ros|board|prep|notes; next = the first tab that needs you, or ''.
   *   ros (R-178 part 1, 3841, 3852; not on a game filmed on its own): the run of show's open checks, needing you while the event is still to come;
   *   crew: a role open on a shift still to come, or attendance left to record on one that has started (count: filled/needed);
   *         a game filmed on its own: Sign-up, needing you when it's offered, still to come and nobody has signed up;
   *   files: a media check warning you haven't hidden (count: its files, board buttons left out);
   *   board: board work not loaded, late or due to load within 7 days (count: its buttons);
   *   prep: a prep task late or due within 7 days, or crew gear left to check after the event (count: tasks not done). */
  function eventPageTabs(M, ev, o) {
    o = o || {};
    var now = str(o.now || M.now).slice(0, 16), today = now.slice(0, 10), soon = addDays(today, 7), hidden = (ev && ev.hidden) || [];
    var tab = function (key, label, count, need, why) { return { key: key, label: label, count: count, need: !!need, why: why || '' }; };
    if (!ev) return { tabs: [], next: '' };
    var live = (ev.shifts || []).filter(function (s) { return !s.cancelled; }), over = isDate(ev.date) && eventOverAt(ev) <= now, coming = !ev.cancelled && !over;
    var filled = 0, needed = 0, open = 0, att = 0;
    live.forEach(function (s) {
      var c = coverage(M, s); filled += c.filled; needed += c.needed;
      if (!ev.cancelled && str(s.end || s.start).slice(0, 16) > now) open += c.open;
      if (attendanceOpen(s, today, false) && str(s.start).slice(0, 16) <= now) {
        Object.keys(studentsOnShift(M, s)).forEach(function (k) { if (!(M.attendance || {})[s.key + '|' + k]) att++; });
      }
    });
    var crew;
    if (ev.independent && !live.length) crew = tab('crew', 'Sign-up', ev.signup ? 1 : 0, coming && ev.offered && !ev.signup, coming && ev.offered && !ev.signup ? 'nobody signed up' : '');
    else crew = tab('crew', 'Crew', needed ? filled + '/' + needed : '', att > 0 || open > 0, att ? plural(att, 'mark') + ' to record' : open ? plural(open, 'role') + ' open' : '');
    var warn = mediaChecks(M, ev, { now: now }).filter(function (c) { return c.level === 'warn' && hidden.indexOf('media:' + c.id) < 0; }).length;
    var nFiles = eventFiles(M, ev).filter(function (f) { return f.kind !== 'Board' && f.kind !== 'Rundown'; }).length;  // R-178 part 1 (3852): the stored rundown copies live on Run of show
    var files = tab('files', 'Files', nFiles || '', warn > 0, warn ? plural(warn, 'media warning') : '');  // R-178 part 1 (3841): was "Files and run of show"
    // R-178 part 1 (3841, 3852): Run of show, on every event that isn't filmed on its own; its count is the open checks, which need you while it's still to come
    var R = ev.independent ? null : gameRundown(M, ev), checks = R ? runOfShow(M, ev, { now: now }).checks.length : 0;
    var ros = ev.independent ? null : tab('ros', 'Run of show', checks ? plural(checks, 'check') : '', checks > 0 && coming, checks && coming ? plural(checks, 'run of show check') + ' open' : '');
    var w = boardWork(M, ev), bst = w.any ? boardStatus(M, ev, w) : null, by = w.any ? boardLoadBy(M, ev) : '';
    var bneed = !!bst && (bst.level === 'late' || (bst.level === 'warn' && !!by && by <= soon));
    var reload = w.buttons.filter(function (b) { return b.updated; }).length;  // R-158 part 1 (3076): a button to reload needs you too
    if (reload && !bneed && !ev.cancelled) { bneed = true; bst = { text: reload + ' to reload' }; }
    var board = tab('board', 'Display and media', w.buttons.length || '', bneed, bneed ? bst.text : '');  // R-158 part 1 (3081): was Board
    var tasks = prepFor(M, ev.key).filter(function (t) { return !bool(t.Done); });
    var late = tasks.filter(function (t) { return isDate(t['Due Date']) && t['Due Date'] < today; }).length, due = tasks.filter(function (t) { return isDate(t['Due Date']) && t['Due Date'] >= today && t['Due Date'] <= soon && !(prepShowFrom(M, ev, t) > today); }).length;  // 2.99.0 (R-130 part 2): not before its Show from day
    var g = ev.independent ? null : invGearCheck(M, ev.key), gear = g && g.ended && g.total && addDays(dayOf(g.end), 14) >= today ? g.total - g.done : 0;  // the Gear check panel's own window
    if (ev.cancelled) { late = 0; due = 0; }  // bug-check: a cancelled event needs nothing from you, as Crew, Files and Board already say
    var prep = tab('prep', 'Prep', tasks.length || '', late + due + gear > 0, late ? plural(late, 'task') + ' late' : due ? plural(due, 'task') + ' due this week' : gear ? plural(gear, 'crew item') + ' to check' : '');
    var notes = tab('notes', 'Notes', (M.notes || []).filter(function (x) { return x.eventKey === ev.key; }).length || '', false, '');  // R-165 part 1 (2917): your notes on it; never needs you
    var tabs = [tab('summary', 'Summary', '', false, ''), crew, files].concat(ros ? [ros] : []).concat([board, prep, notes]);
    var first = tabs.filter(function (t) { return t.need; })[0];
    return { tabs: tabs, next: first ? first.key : '' };
  }
