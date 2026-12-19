/* PiRaiders Core, part 18: what needs you (attention) and the To-do list (R-18, R-19). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ what needs you (2.10.0, R-18)
   * Home's cards and the weekly email count the same things with this one function, so they never disagree.
   * opts.month = one month (Home); otherwise opts.from..opts.until, dates inclusive (the email: the next 14 days).
   * opts.SK = the skills model (for notices); opts.trips = fieldTrips(M) when already worked out; opts.postMonths =
   * the months whose posting to check (Home: the month on screen). */
  /** Not over yet: ends after now, or (no times) is today or later. */
  function notOver(M, s) { return s.end ? s.end > M.now : s.date >= dayOf(M.now); }
  var PROBLEM_KINDS = ['overlap', 'daycap', 'double', 'inactive', 'unknown', 'monthcap', 'planmissed'];  // 2.43.0 (1268)
  function attention(M, opts) {
    opts = opts || {};
    var P = prefOptions(M.settings), today = dayOf(M.now), month = opts.month || '', from = opts.from || today, until = opts.until || addDays(today, P.lookAhead - 1);
    var inWin = function (s) { return month ? s.month === month : s.date >= from && s.date <= until; };
    var shifts = M.shifts.filter(function (s) { return inWin(s) && !s.cancelled; });
    var upcoming = shifts.filter(function (s) { return notOver(M, s); });
    var open = 0, openList = [];
    upcoming.forEach(function (s) {
      if (shiftStarted(M, s)) return;  // R-169 part 1: a seat on a shift that has started is worked out on the spot, not an open role
      var c = coverage(M, s); if (!c.open) return;
      var sl = slotsFor(M, s); open += c.open;
      openList.push({ shift: s, open: c.open, roles: s.needed.filter(function (k) { return !sl[k]; }) });
    });
    var conf = month ? conflicts(M, { month: month, upcomingOnly: true }) : conflicts(M, { upcomingOnly: true }).filter(function (c) {
      if (c.shift) { var sh = M.shiftByKey[c.shift]; return !!sh && inWin(sh); }
      return c.month ? c.month >= from.slice(0, 7) && c.month <= until.slice(0, 7) : true;
    });
    var decide = conf.filter(function (c) { return (c.kind === 'unavailable' || c.kind === 'noresponse') && !c.reviewed; });
    var problems = conf.filter(function (c) { return PROBLEM_KINDS.indexOf(c.kind) >= 0; });
    var nonResp = M.students.filter(function (st) { return st.active && upcoming.some(function (sh) { return sh.end && availability(M, st.key, sh.key).code === 'R'; }); });  // 2.11.0: a shift with no times can't be on a form yet
    var signupList = signupWarnings(M, month ? { month: month } : {}).filter(function (x) { return inWin(x.shift); });
    // 2.21.0 (decisions 604, 607): Setup › Preferences › Look ahead and Setup › To-do › Field trip forms: days before the shift.
    var soon = addDays(today, P.lookAhead), tripDays = opts.tripDays || todoOptions(M.settings).tripDays, tripsUntil = addDays(today, tripDays);
    var trips = (opts.trips || fieldTrips(M)).filter(function (r) { return r.date >= today && r.date <= tripsUntil && (r.status === 'To do' || r.changed || (r.withdrawn && r.status !== 'Not needed')); });  // 2.19.1 (QA): a form to withdraw needs you too
    var tasks = (M.db['Prep Tasks'] || []).filter(function (t) {
      var ev = M.eventByKey[str(t['Event Key'])], due = str(t['Due Date']).slice(0, 10);
      return !bool(t.Done) && due && due <= soon && ev && !ev.cancelled;
    });
    var overdue = tasks.filter(function (t) { return str(t['Due Date']).slice(0, 10) < today; });
    var health = healthCheck(M.db, M).filter(function (i) { return i.level === 'error'; });
    var notices = opts.SK ? unreadNotices(opts.SK) : [];
    var posting = (month ? [month] : (opts.postMonths || [])).map(function (mo) {
      var pubs = (M.db.Publications || []).filter(function (p) { return p.Month === mo && p.Kind === 'Published'; }).sort(function (a, b) { return (b.Version || 0) - (a.Version || 0); });
      // Q-025 (his bug report, Dec 1): a month with no crew shifts (or only cancelled ones) and no post has nothing to post
      var empty = !pubs.length && !M.shifts.some(function (s) { return s.month === mo && !s.cancelled; });
      return { month: mo, pubs: pubs, changes: pubs[0] ? diffSnapshots(pubs[0].Snapshot, snapshot(M, mo), M) : null, empty: empty };
    });
    var indFlags = equipStatus(M).flags;  // 2.15.0 (decision 371)
    return { shifts: shifts, upcoming: upcoming, open: open, openShifts: openList.length, openList: openList, decide: decide, problems: problems, nonResp: nonResp,
      signups: signupList, trips: trips, tasks: tasks, overdue: overdue, health: health, notices: notices, posting: posting, independent: indFlags, lookAhead: P.lookAhead, tripDays: tripDays };
  }

  /** What the app can see for the hiring checklist's automatic ticks (2.10.0: moved here from the Hiring screen, so the weekly email agrees). */
  function hiringFacts(db, H) {
    // Bug-check: everyone booked or interviewed, including those you've since decided on, so the steps stay ticked after Offer/Waitlist.
    var S = settingsMap(db), A = H.applicants, booked = A.filter(function (a) { return HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 1; });
    var interviewed = A.filter(function (a) { return HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 2; }), hires = H.hires || [], offered = H.offered || [];
    return { flyer: !!H.opt.flyer, flyerMade: !!str(S[FLYER_MADE + H.year]), target: H.opt.target !== null, contacts: (db['Hiring Contacts'] || []).length > 0,
      form: (db.Forms || []).some(function (f) { return str(f['School Year']) === H.year && str(f['Form Group']) === 'Hiring Application' && str(f.State) !== 'Closed'; }),
      fixes: A.length > 0 && !A.some(function (a) { return a.stage === 'Applied' && a.issues.some(function (i) { return i.fix; }); }), slots: H.slots.length > 0,
      invites: A.some(function (a) { return HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 0; }),
      refs: booked.length > 0 && booked.every(function (a) { return a.refsLive.every(function (r) { return r.status !== 'Not sent'; }); }),
      scored: interviewed.length > 0 && interviewed.every(function (a) { return a.scored >= a.of; }),
      closed: !!str(S['Hiring Form Closed At: ' + H.year]),
      decided: A.some(function (a) { return ['Offer', 'Waitlist', 'Accepted', 'Declined', 'On roster'].indexOf(a.stage) >= 0; }),
      offers: offered.length > 0 && !(H.toSend || []).length, replies: offered.length > 0 && !(H.openOffers || []).length,
      letters: offered.length > 0 && !H.lettersLocked && !(H.lettersDue || []).length && A.some(function (a) { return a.stage === 'Not selected'; }),
      pcf: hires.length > 0 && hires.every(function (a) { return a.pcfAt; }), roster: hires.length > 0 && hires.every(function (a) { return a.studentKey; }),
      nextsteps: hires.length > 0 && hires.every(function (a) { return a.nextSteps; }), payschedule: !!payScheduleUrl(S, H.forYear), parentsquare: hires.length > 0 && hires.every(function (a) { return a.parentSquare; }) };
  }

  /* ------------------------------------------------------------------ the To-do list (2.11.0, R-19)
   * One list on Home: your recurring tasks (Setup › To-do, table To-do Tasks), one-off tasks, event prep (Prep Tasks),
   * one item per shift still missing attendance, one per shift that needs a field trip form, and the hiring steps.
   * Ticks you make are rows in To-do Log (school year, item, due date); the app ticks what it can see by itself.
   * Pure: Home, Setup and the weekly email all read it from here. */
  var TODO_REPEATS = ['Every month', 'Every few weeks', 'Weeks after shifts', 'Every semester', 'Once a year', 'One time'];
  var TODO_AUTO = { posted: 'next month’s schedule is recorded as shared (Tell people › Post the schedule)', forms: 'every shift next month is on an availability form',
    notices: 'no skill notice is waiting', health: 'the Data check finds no errors', boxcast: 'every upcoming broadcast this semester is in BoxCast, unchanged' };
  var TODO_GO = [['', 'Nothing'], ['posting', 'Tell people › Post the schedule'], ['notice', 'Tell people › Changes since posting'], ['boxcast', 'Files › BoxCast import'], ['forms', 'Settings › Crews › Forms'],
    ['trips', 'Field trips'], ['health', 'Settings › Crews › Data check'], ['notices', 'People › Skill notices'], ['events', 'Events'], ['students', 'People › Roster'], ['hours', 'Hours › Report']];
  // Your starting list (owner, Oct 22, 2026; decisions 272–277): [task, repeats, every, day, days before, group, go, auto].
  var TODO_SEED = [
    ['Post next month’s schedule in ParentSquare', 'Every month', '', '25', '', 'Monthly', 'posting', 'posted'],
    ['Add next month’s shifts to the availability forms', 'Every month', '', '20', '', 'Monthly', 'forms', 'forms'],
    ['Review skill notices', 'Every month', '', '1', '', 'Monthly', 'notices', 'notices'],
    ['Run the Data check', 'Every month', '', '1', '', 'Monthly', 'health', 'health'],
    ['Approve last week’s hours', 'Weeks after shifts', '', 'Monday', '', 'Weekly', '', ''],
    ['Set up BoxCast for the semester', 'Every semester', '', '', 14, 'Each semester', 'boxcast', 'boxcast'],
    ['General gear check and organization', 'Once a year', '', '08-01', '', 'Summer', '', ''],
    ['Refresh rosters and graphics', 'Once a year', '', '07-25', '', 'Summer', '', ''],
    ['Load the new cheer, football and band videos onto the TriCaster', 'Once a year', '', '08-15', '', 'Summer', '', '']
  ];
  // The Prep templates the app started with (Migrate.gs): turned off, not deleted (decision 272).
  var OLD_PREP_TEMPLATES = ['Get rosters from both teams', 'Build roster and lineup graphics', 'Load sponsor reads and scoreboard', 'Create broadcast in BoxCast', 'Get schedule or heat sheet',
    'Build event graphics', 'Get recipient name list', 'Build name lower-thirds', 'Confirm camera positions with venue'];
  var FOOTBALL_PREP = [['Create the run of show', 2], ['Print the scripts', 1], ['Print the run of show', 1], ['Load this week’s sponsor ad on the TriCaster', 1]];
  /** 2.21.0 (R-28, decisions 607–614): Setup › Preferences › Home and Overviews (and Independent › Setup › Overview). Blank = today's numbers. */
  var PREF_KEYS = { lookAhead: 'Look Ahead Days', needsLines: 'Home Needs You Lines', nextUp: 'Next Up Shifts', fairPct: 'Fairness Percent', fairBy: 'Fairness By',
    indAhead: 'Independent Coming Up Days', indBack: 'Independent Played Days', weekStart: 'Week Starts On', todoFold: 'To-do Fold Days' };
  var PREF_LIMITS = { lookAhead: [14, 1, 60], needsLines: [1, 1, 10], nextUp: [8, 1, 30], fairPct: [50, 5, 100], indAhead: [21, 1, 120], indBack: [14, 0, 120], todoFold: [7, 0, 60] };
  function prefOptions(S) {
    S = S || {};
    var out = {};
    Object.keys(PREF_LIMITS).forEach(function (k) { var L = PREF_LIMITS[k], v = num(str(S[PREF_KEYS[k]])); out[k] = v === null ? L[0] : Math.max(L[1], Math.min(L[2], Math.round(v))); });
    out.fairBy = /year/i.test(str(S[PREF_KEYS.fairBy])) ? 'year' : 'month';
    out.weekStart = /^mon/i.test(str(S[PREF_KEYS.weekStart])) ? 1 : 0;  // 0 = Sunday (today's calendars), 1 = Monday
    out.everyCard = overviewEveryCard(S); out.schedNeedsOnly = !out.everyCard;  // 2.23.0 (your Change on 653): one box for both Overviews
    return out;
  }
  /** 2.21.0 (decision 625): each school's broadcast channel ('' = events with no home school). Blank setting = the old built-in pairs. */
  var SCHOOL_CHANNELS_KEY = 'School Broadcast Channels';
  var SCHOOL_CHANNELS_DEFAULT = { High: 'High Live Broadcasts', East: 'East Live Broadcasts', '': 'District Live Broadcasts' };
  function schoolChannels(S) {
    var v = str(S && S[SCHOOL_CHANNELS_KEY]), out = null;
    if (v) { try { out = JSON.parse(v); } catch (e) { out = null; } }
    if (!out || typeof out !== 'object' || Array.isArray(out) || !Object.keys(out).length) out = SCHOOL_CHANNELS_DEFAULT;  // {} = the built-in pairs
    var clean = {}; Object.keys(out).forEach(function (k) { clean[str(k)] = str(out[k]); });
    return clean;
  }
  function channelFor(map, home) { home = str(home); return Object.prototype.hasOwnProperty.call(map, home) ? map[home] : ''; }
  /** 2.21.0 (decision 611): the Fairness card and email part: students under pct% of the team average, this month or this school year. */
  function fairness(M, month, P) {
    P = P || prefOptions(M.settings);
    // 2.42.0 (R-30, decisions 1231, 1234): the hours that count (Auto-fill options › Worked hours), and the picked rate beside them
    var worked = !!autoOptionsOf(M.settings).workedHours;
    var mo = P.fairBy === 'year' ? '' : month, act = M.students.filter(function (s) { return s.active; });
    var hrs = act.map(function (s) { return balanceHours(M, s.key, mo, worked); }), avg = act.length ? round2(hrs.reduce(function (t, h) { return t + h; }, 0) / act.length) : 0;
    var PR = pickedRates(M, mo);
    return { by: P.fairBy, pct: P.fairPct, month: mo, avg: avg, max: Math.max.apply(null, hrs.concat([0])), zero: hrs.filter(function (h) { return !h; }).length, worked: worked,
      low: avg ? act.filter(function (s, i) { return hrs[i] < avg * P.fairPct / 100; }).map(function (s) { return s.key; }) : [],
      picked: PR, pickedLow: pickedLow(M, PR) };
  }
  /** 2.23.0 (653): Scheduler › Overview and Hiring › Overview fold their all-clear cards the same way: Settings › Overview Every Card
   * (blank = what Hiring › Overview's own box said before, else off = only the cards that need you). */
  var EVERY_CARD_KEY = 'Overview Every Card';
  function overviewEveryCard(S) { S = S || {}; return Object.prototype.hasOwnProperty.call(S, EVERY_CARD_KEY) && str(S[EVERY_CARD_KEY]) !== '' ? bool(str(S[EVERY_CARD_KEY]).toUpperCase()) : bool(str(S['Hiring Overview Every Card']).toUpperCase()); }
  function fairBelow(pct) { return pct === 50 ? 'Below half' : 'Below ' + pct + '%'; }

  /* ------------------------------------------------------------------ the Setup guide (row 25 part 3, his Keep on 3964–3967)
   * Settings › General › Setup guide: everything the app needs for a school year, what is set and what isn't, from the data (never a
   * guess). One row per thing: { id, ws, label, state, word, detail, go }. state: 'set' (✓ Set), 'own' (the app's own value, fine),
   * 'todo' (amber: word says how: Not set, Off, None yet, 2 of 3 built…) or 'notused' (you marked it Not used: it stops counting).
   * go = 'settings tab:section' (or a workspace tab) that the row's Open or Set it up goes to. opts.parts = { ind, hire } (default on):
   * a workspace that is off has no rows. Today › Needs you shows one row from it in the first 3 weeks of a school year (todoItems). */
  var SETUP_NOT_USED_PREFIX = 'Setup Guide Not Used: ';
  /** The ids marked Not used for a school year (a comma list in Settings › Setup Guide Not Used: <year>). */
  function setupNotUsed(S, year) { return str((S || {})[SETUP_NOT_USED_PREFIX + year]).split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  /** The setting's value after marking id Not used (on) or counting it again (off): sorted, no repeats; '' when none is left. */
  function setupNotUsedValue(S, year, id, on) {
    var L = setupNotUsed(S, year).filter(function (x) { return x !== id; });
    if (on) L.push(id);
    return L.sort().join(',');
  }
  function setupGuide(M, opts) {
    opts = opts || {};
    var parts = opts.parts || {}, ind = parts.ind !== false, hire = parts.hire !== false;
    var S = M.settings || {}, db = M.db || {}, yr = M.year, rows = [];
    var add = function (ws, id, label, ok, word, detail, go, own) {
      rows.push({ id: id, ws: ws, label: label, state: ok ? (own ? 'own' : 'set') : 'todo', word: ok ? (own ? 'The app’s own (fine)' : 'Set') : word, detail: detail, go: go });
    };
    var n = function (t) { return (db[t] || []).length; };
    var forms = function (groups) { return groups.filter(function (g) { return (db.Forms || []).some(function (f) { return str(f['School Year']) === yr && str(f['Form Group']) === g && str(f['Form ID']); }); }); };
    // General
    var d1 = str(S['First Day of Classes: ' + yr]).slice(0, 10), d2 = str(S['Last Day of Classes: ' + yr]).slice(0, 10), days = isDate(d1) && isDate(d2);
    add('General', 'calendar', 'First and last day of classes', days, 'Not set', days ? fmtDate(d1, { weekday: false, year: true }) + ' – ' + fmtDate(d2, { weekday: false, year: true }) : 'Field trips and school-day games need them for ' + yr, 'hm-settings:year');
    var off = daysOffList(S['Hiring Days Off']).filter(function (x) { return x.to >= M.season + '-07-01' && x.from <= (M.season + 1) + '-07-31'; });
    add('General', 'holidays', 'Holidays', off.length > 0, 'None yet', off.length ? plural(off.length, 'holiday') + ' this school year' : 'Check now in School calendar reads them from the district', 'hm-settings:year');
    add('General', 'bell', 'Bell schedule', n('Bell Schedule') > 0, 'None yet', n('Bell Schedule') ? plural(n('Bell Schedule'), 'period') : 'Release times on field trip forms need it', 'hm-settings:year');
    add('General', 'venues', 'Venues', n('Venues') > 0, 'None yet', n('Venues') ? plural(n('Venues'), 'venue') : 'Where events happen', 'hm-settings:places');
    var url = isAppUrl(S['App URL']);
    add('General', 'appurl', 'App URL', url, 'Not set', url ? 'The link emails use to open the app' : 'Emails have no link to open the app', 'hm-settings:program');
    var drive = !!str(S['PiRaiders Folder ID']);
    add('General', 'drive', 'Drive folder', drive, 'Not set', drive ? 'The app’s files are in one folder' : 'The app’s files are loose in My Drive', 'hm-settings:drive');
    var wk = bool(S['Weekly Email']);
    add('General', 'weekly', 'Weekly email', wk, 'Off', wk ? 'You get this week’s shifts and what needs you' : 'Nobody gets the weekly email yet', 'hm-settings:weekly');
    // Crews
    var types = Object.keys(M.types || {}).filter(function (t) { return !M.types[t].independent && !M.types[t].board; });
    add('Crews', 'types', 'Event types', types.length > 0, 'None yet', types.length ? plural(types.length, 'type') : 'Every event needs a type', 'setup:types');
    var rev = bool(S['Crew Templates Reviewed']);
    add('Crews', 'crew', 'Crews per event type', rev, 'Not looked over', rev ? 'You looked them over' : 'The rows other than football are first guesses: look them over and press These are right.', 'setup:crew');
    var act = (M.students || []).filter(function (s) { return s.active; }).length;
    add('Crews', 'roster', 'Roster', act > 0, 'None yet', act ? plural(act, 'active student') : 'Import students… on People › Roster', 'hm-students');
    var cf = forms(['Crew']);
    add('Crews', 'forms', 'Crew form', cf.length > 0, 'Not built', cf.length ? 'Built for ' + yr : 'Students answer every shift on it', 'setup:forms');
    // Independent
    if (ind) {
      var sports = Object.keys(M.types || {}).filter(function (t) { return M.types[t].independent; });
      add('Independent', 'sports', 'Sports', sports.length > 0, 'None yet', sports.length ? plural(sports.length, 'sport') : 'The games students film on their own', 'i-setup:sports');
      var links = (db['Schedule Links'] || []).filter(function (r) { return str(r['Link Key']) && (str(r['Calendar URL']) || str(r['Schedule URL'])); }).length;
      add('Independent', 'links', 'Calendar links', links > 0, 'None yet', links ? plural(links, 'link') : 'Games come in only by import until a link is added', 'i-setup:links');
      var eq = !!str(S['Equipment Form URL: ' + yr]);
      add('Independent', 'equip', 'Equipment form', eq, 'Not made', eq ? 'Made for ' + yr : 'Filmers fill it in when they take or return a kit', 'i-setup:equip');
    }
    // Hiring
    if (hire) {
      var a = str(S['Hiring Applications Open']).slice(0, 10), b = str(S['Hiring Applications Close']).slice(0, 10), season = isDate(a) && isDate(b);
      add('Hiring', 'season', 'Hiring season dates', season, 'Not set', season ? 'Applications ' + fmtDate(a, { weekday: false }) + ' – ' + fmtDate(b, { weekday: false, year: true }) : 'Every hiring step’s date counts from them', 'h-setup:season');
      var HG = ['Hiring Application', 'Interview Sign-up', 'Reference Check', 'Offer Reply'], hf = forms(HG);
      add('Hiring', 'hforms', 'Hiring forms', hf.length === HG.length, hf.length + ' of ' + HG.length + ' built', hf.length === HG.length ? 'All ' + HG.length + ' built for ' + yr : HG.filter(function (g) { return hf.indexOf(g) < 0; }).join(', ') + (HG.length - hf.length === 1 ? ' isn’t' : ' aren’t') + ' built', 'h-setup:forms');
      var rooms = Object.prototype.hasOwnProperty.call(S, 'Hiring Rooms');
      add('Hiring', 'rooms', 'Interview rooms', true, '', rooms ? 'Your rooms, by school' : 'The app’s usual rooms: each school’s library, conference room and AV room', 'h-setup:rooms', !rooms);
      add('Hiring', 'staff', 'Hiring staff', n('Hiring Contacts') > 0, 'None yet', n('Hiring Contacts') ? plural(n('Hiring Contacts'), 'staff contact') : 'APs, AV teachers and librarians for room heads-ups', 'hm-contacts');
    }
    var nu = setupNotUsed(S, yr);
    rows.forEach(function (r) { if (r.state !== 'set' && r.state !== 'own' && nu.indexOf(r.id) >= 0) { r.state = 'notused'; r.word = 'Not used'; } });
    var counted = rows.filter(function (r) { return r.state !== 'notused'; }), todo = rows.filter(function (r) { return r.state === 'todo'; });
    var groups = []; rows.forEach(function (r) { var g = groups.filter(function (x) { return x[0] === r.ws; })[0]; if (!g) groups.push(g = [r.ws, []]); g[1].push(r); });
    return { year: yr, rows: rows, groups: groups, of: counted.length, set: counted.length - todo.length, todo: todo, first: todo[0] || null };
  }
  /** The days Today › Needs you shows "Setup guide: N not set" (his Keep on 3967): from Jul 1 to 3 weeks after the first day of classes
   * (Sep 1 when that day isn't set), never in another part of the year, even with something still not set. */
  function setupGuideDue(M, today) {
    var from = M.season + '-07-01', d1 = str((M.settings || {})['First Day of Classes: ' + M.year]).slice(0, 10), until = isDate(d1) ? addDays(d1, 21) : M.season + '-09-01';
    return today >= from && today < until;
  }
