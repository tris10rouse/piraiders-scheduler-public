/* PiRaiders Core, part 31: the Home calendar (R-25). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ the Home calendar (2.18.0, R-25, decisions 542–551)
   * One list of what's on each day: crew events (with their shifts and how full the crew is), independent games (with who
   * signed up) and booked hiring interviews. The page draws it; the view settings switch each kind on or off. */
  var HOME_CAL_KINDS = ['crew', 'ind', 'int', 'hdate', 'slot', 'kit', 'board'];  // 2.67.0 (R-88, 1873): board-only events
  /** 2.20.0 (R-26, decisions 575–576, 589–590, 598): which kinds each calendar can show. home = Home (everything that needs a date),
   * crew = Scheduler › Overview, hire = Hiring › Overview (interviews, the season's dates, open times), ind = Independent › Overview (games, kits due back). */
  // 2.85.0 (R-118 slice 2, decision 2239): Today's calendar is the only one, so it can show open interview times too (off until you tick them).
  var HOME_CAL_SCOPES = { home: ['crew', 'ind', 'int', 'hdate', 'slot', 'kit', 'board'], crew: ['crew', 'board'], hire: ['int', 'hdate', 'slot'], ind: ['ind', 'kit'] };
  /** The view settings, with their defaults: every kind the calendar can show on, shifts shown, offered games only, cancelled hidden.
   * scope (or u.scope): home, crew, hire or ind; a kind the calendar can't show is always off. */
  function homeCalOptions(u, scope) {
    u = u || {}; scope = HOME_CAL_SCOPES[scope] ? scope : HOME_CAL_SCOPES[u.scope] ? u.scope : 'home';
    var can = HOME_CAL_SCOPES[scope], on = function (k) { return can.indexOf(k) >= 0 && u[k] !== false; };
    return { view: u.view === 'week' ? 'week' : 'month', scope: scope, crew: on('crew'), ind: on('ind'), int: on('int'), hdate: on('hdate'), slot: scope === 'home' ? can.indexOf('slot') >= 0 && u.slot === true : on('slot'), kit: on('kit'), board: on('board'),
      shifts: u.shifts !== false, indAll: u.indAll === true, cancelled: u.cancelled === true, setOnly: u.setOnly === true };
  }
  /** "Ava R." from a first and last name (the calendar never shows a full last name). */
  function shortName(first, last) {
    // 2.18.0 (QA): what an applicant typed may be an email or a full name; only a first name and an initial ever show.
    first = str(first); last = str(last);
    if (/[@\d]/.test(first)) first = first.split(/[@._\d\s]+/).filter(Boolean)[0] || '';
    if (/[@\d]/.test(last)) last = /^[A-Za-z\u00C0-\u024F]/.test(last) ? last.charAt(0) : '';
    if (!/\p{L}/u.test(first)) return '';  // 2.20.0 (QA): "(" or "-" left from a phone number typed as a name is no name
    return weeklyName({ name: first, last: last, key: '' });
  }
  /** Items from `from` to `to` (dates, both included), sorted by day, then time. HM (the hiring model) may be null. */
  function homeCalendar(M, HM, from, to, opt) {
    opt = homeCalOptions(opt);
    var now = str(M.now).slice(0, 16), items = [];
    var inRange = function (d) { return isDate(d) && d >= from && d <= to; };
    var over = function (end, date) { return (end || (date + 'T23:59')) <= now; };
    if (opt.crew) M.events.forEach(function (e) {
      if (e.independent || !inRange(e.date) || (e.cancelled && !opt.cancelled)) return;
      var open = 0, needed = 0, everyone = 0, upcomingOpen = 0, anyEveryone = false;
      var shifts = e.shifts.filter(function (s) { return opt.cancelled || !s.cancelled; }).map(function (s) {
        var c = coverage(M, s), done = over(s.end, s.date);
        if (s.cancelled) { /* listed, not counted */ } else if (s.mode === 'Everyone') { everyone += c.filled; anyEveryone = true; } else { open += c.open; needed += c.needed; if (!done) upcomingOpen += c.open; }
        return { key: s.key, label: s.distinct ? s.name : 'Crew', start: s.start, end: s.end,
          text: s.cancelled ? 'Cancelled' : s.mode === 'Everyone' ? c.filled + ' attending' : c.open ? c.open + ' open' : 'Crew set',
          level: s.cancelled ? 'cancel' : done ? 'past' : s.mode !== 'Everyone' && c.open ? 'warn' : 'ok' };
      });
      var live = e.shifts.filter(function (s) { return !s.cancelled; }), done = over(e.endDT, e.date);
      // 2.18.0 (QA): an event whose shifts are all cancelled says so; open positions on shifts already over don't count once the next one is coming.
      var openShown = done ? open : upcomingOpen;
      items.push({ kind: 'crew', key: e.key, date: e.date, start: e.startDT || '', end: e.endDT || '', time: e.start || '', type: e.type, title: e.name,
        sub: e.cancelled ? 'Cancelled' : !e.shifts.length ? 'No shifts yet' : !live.length ? 'All shifts cancelled' : needed ? (openShown ? openShown + ' open' : 'Crew set') : anyEveryone ? everyone + ' attending' : 'Crew set',
        level: e.cancelled || (e.shifts.length && !live.length) ? 'cancel' : done ? 'past' : upcomingOpen || !e.shifts.length ? 'warn' : 'ok',
        tentative: !!e.tentative, shifts: opt.shifts ? shifts : [] });
    });
    if (opt.ind) M.events.forEach(function (e) {
      if (!e.independent || !inRange(e.date)) return;
      if (e.cancelled ? !opt.cancelled : (!e.offered && !opt.indAll)) return;  // 2.18.0 (QA): a cancelled game shows with Cancelled on, offered or not
      var su = e.signup ? signupHolder(M, e.signup) : null, st = su ? M.studentByKey[su.student] : null;
      var sub = e.cancelled ? 'Cancelled' : !e.offered ? 'Not offered' : st ? weeklyName(st) : su ? 'Signed up' : 'Open for sign-up';
      items.push({ kind: 'ind', key: e.key, date: e.date, start: e.startDT || '', end: e.endDT || '', time: e.start || '', type: e.type, title: e.name, sub: sub, email: st && !e.cancelled ? st.email : '', who: st ? weeklyName(st) : '',
        level: e.cancelled ? 'cancel' : over(e.endDT, e.date) ? 'past' : !e.offered ? 'off' : su ? 'ok' : 'open', tentative: !!e.tentative, shifts: [] });
    });
    if (opt.int && HM && HM.slots) HM.slots.forEach(function (s) {
      if (s.status !== 'Booked' || !inRange(s.date)) return;
      var a = (HM.byKey && HM.byKey[s.applicant]) || null;
      items.push({ kind: 'int', key: s.key, date: s.date, start: s.start, end: s.end, time: s.start ? s.start.slice(11, 16) : '', type: 'Interview', email: a ? a.email : '', who: a ? shortName(a.first, a.last) : '',
        title: 'Interview' + (a && shortName(a.first, a.last) ? ': ' + shortName(a.first, a.last) : ''), sub: (s.room || s.pref) ? (s.room || s.pref) + (s.room && s.roomOk ? '' : ' (not confirmed)') : 'Room not set',
        level: over(s.end, s.date) ? 'past' : s.room && s.roomOk ? 'ok' : 'warn', tentative: false, shifts: [] });
    });
    // 2.20.0 (decision 575): the hiring season's four dates (Hiring › Setup › Season), as all-day markers.
    if (opt.hdate && HM && HM.dates) [['open', 'Applications open'], ['close', 'Applications close'], ['interviews', 'Last interview day'], ['decisions', 'Decisions by']].forEach(function (p) {
      var d = HM.dates[p[0]]; if (!inRange(d) || (opt.setOnly && !(HM.dates.set && HM.dates.set[p[0]]))) return;  // a closed year shows only dates you set (QA)
      items.push({ kind: 'hdate', key: 'HDATE-' + p[0], date: d, start: '', end: '', time: '', type: 'Hiring date', title: p[1], sub: HM.dates.set && HM.dates.set[p[0]] ? 'Hiring ' + str(HM.forYear) : 'the usual date: set yours in Settings › Hiring',
        level: d < now.slice(0, 10) ? 'past' : 'ok', tentative: !(HM.dates.set && HM.dates.set[p[0]]), shifts: [], field: p[0] });
    });
    // 2.20.0 (decision 589): open interview times, one item per day; "can book" when students can pick them on the form today.
    if (opt.slot && HM && HM.slots) {
      var canBook = {}; try { bookableSlots(HM).forEach(function (s) { canBook[s.key] = 1; }); } catch (e) { /* an older model */ }
      var openBy = {};
      HM.slots.forEach(function (s) { if (s.status === 'Open' && s.start && inRange(s.date)) (openBy[s.date] = openBy[s.date] || []).push(s); });
      Object.keys(openBy).forEach(function (d) {
        var l = openBy[d].sort(function (a, b) { return a.start.localeCompare(b.start); }), book = l.filter(function (s) { return canBook[s.key]; }).length, done = l.every(function (s) { return over(s.end, s.date); });
        items.push({ kind: 'slot', key: 'SLOTS-' + d, first: l[0].key, n: l.length, date: d, start: l[0].start, end: l[l.length - 1].end, time: l[0].start.slice(11, 16), type: 'Open times', title: plural(l.length, 'open time'),
          sub: done ? 'Not booked' : book === l.length ? 'Students can book them' : book ? book + ' can be booked now' : 'Not open for booking yet', level: done ? 'past' : book ? 'open' : 'off', tentative: false, shifts: [] });
      });
    }
    // 2.20.0 (decision 590): kits out, on the day they're due back; one that's late shows today, "was due …".
    if (opt.kit && M.equipment) equipKitsOut(M).forEach(function (c) {
      var st = M.studentByKey[c.student], today = now.slice(0, 10), d = c.late ? today : c.due; if (!inRange(d)) return;
      items.push({ kind: 'kit', key: 'KIT-' + c.kit, date: d, start: '', end: '', time: '', type: 'Kit due back', title: c.kit + ' due back', email: st ? st.email : '', who: st ? weeklyName(st) : '',
        sub: (st ? weeklyName(st) : 'Someone') + (c.late ? ' · was due ' + fmtDate(c.due) : ''), level: c.late ? 'warn' : 'ok', tentative: false, shifts: [] });
    });
    // 2.67.0 (R-88, 1873): events with nothing but board work (the drumline button); a game with board work is already there as itself.
    if (opt.board) (M.boardEvents || []).forEach(function (e) {
      if (!inRange(e.date) || e.old || (e.cancelled && !opt.cancelled)) return;
      var w = boardWork(M, e), bs = boardStatus(M, e, w);
      items.push({ kind: 'board', key: e.key, date: e.date, start: e.startDT || '', end: e.endDT || '', time: e.start || '', type: 'Display', title: e.name,
        sub: (w.board ? w.board.name + ' · ' : '') + bs.text, level: bs.level === 'late' ? 'warn' : bs.level, tentative: !!e.tentative, shifts: [] });
    });
    // 2.68.0 (your Change on 1892): a game or crew event with board work keeps one chip, with a small board mark that says where it stands
    // (board: { level ok|warn|late|past|cancel, text }). It goes with the Board events layer.
    if (opt.board) items.forEach(function (x) {
      if (x.kind !== 'crew' && x.kind !== 'ind') return;
      var e = M.eventByKey[x.key], w = e ? boardWork(M, e) : null; if (!w || !w.any) return;
      var bs = boardStatus(M, e, w); x.board = { level: bs.level, text: 'Display: ' + bs.text };
    });
    var order = { hdate: -1, crew: 0, ind: 1, 'int': 2, slot: 3, kit: 4, board: 5 };
    items.sort(function (a, b) { return a.date.localeCompare(b.date) || (a.start || a.date + 'T99').localeCompare(b.start || b.date + 'T99') || order[a.kind] - order[b.kind] || a.key.localeCompare(b.key); });
    var byDate = {}; items.forEach(function (x) { (byDate[x.date] = byDate[x.date] || []).push(x); });
    var counts = {}; HOME_CAL_KINDS.forEach(function (k) { counts[k] = items.filter(function (x) { return x.kind === k; }).reduce(function (n, x) { return n + (x.n || 1); }, 0); });  // open times count each time, not each day (QA)
    return { items: items, byDate: byDate, counts: counts };
  }
