/* PiRaiders Core, part 14: the hiring model: dates, scores, interviews, rooms, invites. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- the model */
  function hiringDates(S, season) {
    var y = season + 1, inSeason = function (v) { v = str(v).slice(0, 10); return isDate(v) && v >= season + '-08-01' && v <= y + '-07-31' ? v : ''; };
    return { open: inSeason(S['Hiring Applications Open']) || y + '-02-01', close: inSeason(S['Hiring Applications Close']) || y + '-03-05',
      interviews: inSeason(S['Hiring Interviews Until']) || y + '-04-16', decisions: inSeason(S['Hiring Decisions By']) || y + '-05-21',
      set: { open: !!inSeason(S['Hiring Applications Open']), close: !!inSeason(S['Hiring Applications Close']), interviews: !!inSeason(S['Hiring Interviews Until']), decisions: !!inSeason(S['Hiring Decisions By']) } };
  }
  function domainOf(e) { e = str(e).toLowerCase(); var i = e.lastIndexOf('@'); return i < 0 ? '' : e.slice(i + 1); }
  var EMAIL_OK = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;
  var FAMILY_RE = /\b(moms?|mothers?|mama|mum|dads?|daddy|fathers?|papa|parents?|guardians?|step-?(mom|dad|mother|father|parent)s?|aunts?|auntie|uncles?|grand(ma|pa|mother|father|parent|dad|mom)s?|nana|brothers?|sisters?|siblings?|cousins?|relatives?|family)\b/i;
  var FAMILY_WORD_RE = /^(my\s+)?(mom|mother|mama|mum|dad|daddy|father|papa|parent|guardian|step-?(mom|dad|mother|father|parent)|aunt|auntie|uncle|grand(ma|pa|mother|father|parent|dad|mom)|nana|brother|sister|sibling|cousin)$/i;
  // Names of places and jobs that contain a family word but are not relatives ("Manager at Family Dollar", "Parent liaison").
  var NOT_FAMILY_RE = /\bfamily\s+(friends?|dollar|video|and\s+consumer|consumer|medicine|practice|services?|centers?|church|fun|dentist|doctor|clinic|restaurant)\b|\bparents?\s+(liaisons?|volunteers?|coordinators?|teacher\s+association)\b|\bpta\b/gi;
  var PEER_RE = /\b(friend|best friend|classmate|class mate|peer|boyfriend|girlfriend|bf|gf)\b/i;
  /** Rule check for one application (raw Applicants row). Returns [{code, text, fix}] where fix = the student can fix it by editing. */
  /** What the page shows instead of a reference email that is the student's own personal email (Code.gs hides it). */
  var OWN_EMAIL_MASK = '(the student\'s own personal email)';
  function hiringIssues(a, o) {
    o = o || {};
    var out = [], staff = str(o.staffDomain || 'example.invalid').toLowerCase(), student = str(o.studentDomain || 'apps.example.invalid').toLowerCase(), season = o.season || 2026;
    var own = [str(a['School Email']).toLowerCase(), str(a['Personal Email']).toLowerCase()].filter(Boolean);
    var add = function (code, text, fix) { out.push({ code: code, text: text, fix: fix !== false }); };
    [1, 2].forEach(function (n) {
      var name = str(a['Ref ' + n + ' Name']), mail = str(a['Ref ' + n + ' Email']).toLowerCase(), rel = str(a['Ref ' + n + ' Relationship']);
      if (!name || !mail) return add('ref' + n + '-missing', 'Reference ' + n + ' needs a name and an email.');
      if (mail === OWN_EMAIL_MASK.toLowerCase()) return add('ref' + n + '-own', 'Reference ' + n + ' is your own email. List the adult\'s email instead.');  // the server hid it
      if (!EMAIL_OK.test(mail)) return add('ref' + n + '-email', 'Reference ' + n + '\'s email doesn\'t look right (' + mail + ').');
      if (own.indexOf(mail) >= 0) return add('ref' + n + '-own', 'Reference ' + n + ' is your own email. List the adult\'s email instead.');
      // The relationship says it; the name only when it is just a family word ("My mom"), so a surname like Brother is fine.
      if (FAMILY_RE.test(rel.replace(NOT_FAMILY_RE, ' ')) || FAMILY_WORD_RE.test(name.trim())) add('ref' + n + '-family', 'Reference ' + n + ' looks like a family member. References can\'t be your parent, guardian or relative.');
      else if (PEER_RE.test(rel.replace(/family\s+friend/i, 'adult'))) add('ref' + n + '-peer', 'Reference ' + n + ' looks like a friend or classmate. References must be adults (18 or older).');
      if (n === 1 && domainOf(mail) !== staff) add('ref1-staff', 'Reference 1 must be a Sample district teacher or staff member, using their work email ending in @' + staff + (domainOf(mail) === student ? ' (not their @' + student + ' address)' : '') + '.');
    });
    var m1 = str(a['Ref 1 Email']).toLowerCase(), m2 = str(a['Ref 2 Email']).toLowerCase();
    if (m1 && m1 === m2) add('ref-same', 'Both references have the same email. List two different people.');
    var grad = num(a['Graduation Year']);
    if (grad !== null) { var g = 13 + season + 1 - grad; if (g < 10 || g > 12) add('grade', 'Only students going into 10th, 11th or 12th grade next year can apply.', false); }
    return out;
  }
  /** 2.19.0 (R-10, decision 556): a problem in a few words for Hiring › Applicants › Rules ("Ref 1 not staff"). */
  var ISSUE_SHORT = { missing: 'missing', own: 'is own email', email: 'email looks wrong', family: 'family member', peer: 'not an adult', staff: 'not staff' };
  function issueShort(i) {
    var c = str(i && i.code), m = /^ref(\d)-(\w+)$/.exec(c);
    if (m && ISSUE_SHORT[m[2]]) return 'Ref ' + m[1] + ' ' + ISSUE_SHORT[m[2]];
    if (c === 'ref-same') return 'Same ref twice';
    if (c === 'grade') return 'Grade';
    var w = str(i && i.text).replace(/[.:].*$/, '').split(/\s+/).filter(Boolean);
    return w.slice(0, 4).join(' ') + (w.length > 4 ? '…' : '');
  }
  /** 2.19.0 (R-10, decision 557): each stage's colour class, in order along the way. */
  function stageClass(stage) { return 'stg stg-' + str(stage).toLowerCase().replace(/[^a-z]+/g, '-'); }
  /** Everything the Hiring workspace shows, for one school year. */
  function hiringModel(db, opts) {
    opts = opts || {};
    var S = settingsMap(db), tz = S['Time Zone'] || 'America/Chicago', year = opts.year || S['Active School Year'];
    var now = opts.now || nowIn(tz), yearRow = (db['School Years'] || []).filter(function (y) { return str(y['School Year']) === year; })[0] || {};
    var season = num(yearRow['Season Start Year']) || +String(year).slice(0, 4);
    var H = { year: year, forYear: nextYearName(year), season: season, now: now, today: now.slice(0, 10), settings: S, tz: tz };
    H.dates = hiringDates(S, season);
    H.periods = hiringPeriods(S);
    H.off = daysOffSet(S['Hiring Days Off']);
    var refDays = str(S['Hiring Reference Days'] || '3,7,14').split(/[,\s]+/).map(Number).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });  // typed out of order in the Sheet still means first, second, third
    H.opt = { staffDomain: str(S['Hiring Staff Email Domain']) || 'example.invalid', studentDomain: str(S['Hiring Student Email Domain']) || 'apps.example.invalid',
      maxSeniors: num(S['Hiring Most Seniors']) === null ? 2 : num(S['Hiring Most Seniors']), limit: num(S['Hiring Interview Limit']), target: num(S['Hiring Target']),
      autoQueue: str(S['Hiring Auto Queue']) === '' ? true : bool(S['Hiring Auto Queue']), personalToo: !offWord(S['Hiring Email Personal Too']),  // 2.21.0 (decision 605)
      fixDays: num(S['Hiring Fix Days']) || 5,
      refDays: refDays.length === 3 ? refDays : [3, 7, 14], inviteTo: str(S['Hiring Calendar Invites To']), busyUrl: str(S['Hiring Outlook Busy URL']),
      reminderHour: num(S['Hiring Reminder Hour']) === null ? 15 : num(S['Hiring Reminder Hour']), notice: num(S['Hiring Booking Notice (hours)']) === null ? 12 : num(S['Hiring Booking Notice (hours)']),
      window: 'Hiring Booking Window (days)' in S ? (num(S['Hiring Booking Window (days)']) || null) : 14, dailyLimit: num(S['Hiring Daily Limit']) || null, gap: Math.max(0, num(S['Hiring Gap (minutes)']) || 0),
      flyer: str(S['Hiring Flyer Link']), fromName: str(S['Hiring Email From Name']) || 'PiRaiders', season: season,
      staffSignature: str(S['Hiring Staff Signature']).replace(/\\n/g, '\n') || str(S['Hiring Email From Name']) || 'PiRaiders',
      replyDays: Math.max(1, Math.min(30, num(S['Hiring Reply Days']) || 7)), pcfFolder: str(S['Hiring PCF Folder']),
      hrForms: str(S['Hiring HR Forms URL']), hrGuide: str(S['Hiring HR Guide URL']), psJoin: str(S['ParentSquare Join URL']) };
    hiringOptMore(H.opt, S);  // 2.22.0 (R-28 part 2, decisions 628–636)
    H.criteria = (db['Hiring Criteria'] || []).filter(function (c) { return str(c.Criterion); }).map(function (c) {
      var source = str(c.Source) || 'Manual', def = HIRING_CRITERIA.filter(function (d) { return d[0] === str(c.Criterion); })[0];
      var rated = RATED.indexOf(str(c.Rated)) >= 0 ? str(c.Rated) : source === 'References' ? RATED[2] : source === 'Grade' ? RATED[0] : def ? def[5] : RATED[0];
      return { name: str(c.Criterion), order: num(c.Order) === null ? 99 : num(c.Order), weight: num(c.Weight) || 0, source: source, low: str(c['Score 1 Means']), high: str(c['Score 5 Means']),
        rated: rated, questions: String(c.Questions === undefined || c.Questions === null ? '' : c.Questions).replace(/\\n/g, '\n').split('\n').map(str).filter(Boolean),
        active: c.Active === '' || c.Active === undefined ? true : bool(c.Active), row: c };
    }).sort(function (a, b) { return a.order - b.order || a.name.localeCompare(b.name); });
    H.activeCriteria = H.criteria.filter(function (c) { return c.active && c.weight > 0; });
    var mine = function (r) { return !str(r['School Year']) || str(r['School Year']) === year; };
    // References, grouped by applicant.
    H.refs = (db.References || []).filter(mine).filter(function (r) { return str(r['Reference Key']); }).map(function (r) { return hiringRef(r, H); });
    var refsBy = {}; H.refs.forEach(function (r) { (refsBy[r.applicant] = refsBy[r.applicant] || []).push(r); });
    var scoreRows = {}; (db['Hiring Scores'] || []).filter(mine).forEach(function (r) { (scoreRows[str(r['Applicant Key'])] = scoreRows[str(r['Applicant Key'])] || {})[str(r.Criterion)] = r; });
    H.slots = (db['Interview Slots'] || []).filter(mine).filter(function (s) { return str(s['Slot Key']); }).map(function (s) {
      var date = str(s.Date).slice(0, 10), st = str(s.Start), en = str(s.End);
      return { key: str(s['Slot Key']), date: date, start: isDate(date) && isTime(st) ? date + 'T' + normTime(st) : '', end: isDate(date) && isTime(en) ? date + 'T' + normTime(en) : '',
        label: str(s.Label), school: str(s.School), room: str(s.Room), pref: str(s['Room Preference']), roomOk: bool(s['Room Confirmed']), status: str(s.Status) || 'Open', applicant: str(s['Applicant Key']), bookedAt: str(s['Booked At']),
        eventId: str(s['Calendar Event ID']), reminded: str(s['Reminder Sent At']), notes: str(s.Notes), row: s };
    }).map(function (x) {
      x.period = periodOf(H.periods, x.start.slice(11));  // from the clock, never the label (a label can be stale or your own words)
      x.where = x.room || x.pref;
      x.roomOff = !!x.where && x.status !== 'Cancelled' && !roomAllowed(S, x.where, x.school, x.period);  // e.g. an East student asks for your office at lunch
      x.place = roomPlace(S, x.where);
      return x;
    }).sort(function (a, b) { return (a.start || a.date).localeCompare(b.start || b.date) || a.room.localeCompare(b.room) || a.key.localeCompare(b.key); });
    H.slotByKey = {}; H.slots.forEach(function (s) { H.slotByKey[s.key] = s; });
    var slotOf = {}; H.slots.forEach(function (s) { if (s.applicant && s.status === 'Booked') slotOf[s.applicant] = s; });
    H.applicants = (db.Applicants || []).filter(mine).filter(function (a) { return str(a['Applicant Key']); }).map(function (a) {
      var grad = num(a['Graduation Year']), gradeNext = grad ? 13 + season + 1 - grad : null;
      var x = { key: str(a['Applicant Key']), row: a, first: str(a['First Name']), last: str(a['Last Name']), email: str(a['School Email']).toLowerCase(), school: str(a.School), grad: grad,
        gradeNext: gradeNext, senior: gradeNext === 12, stage: HIRING_STAGES.indexOf(str(a.Stage)) >= 0 ? str(a.Stage) : 'Applied', reason: str(a['Stage Reason']), stageAt: str(a['Stage At']),
        appliedAt: str(a['Applied At']), fixRequested: str(a['Fix Requested At']), fixDue: str(a['Fix Due']).slice(0, 10), invitedAt: str(a['Invited At']), notes: str(a.Notes) };
      hiringOfferFields(x, a);
      x.name = (x.first + ' ' + x.last).trim() || x.key;
      x.issues = hiringIssues(a, { staffDomain: H.opt.staffDomain, studentDomain: H.opt.studentDomain, season: season });
      // The server's check also sees the personal email (hidden from the page): keep what only it found.
      str(a['Rule Check']).split('\n').map(str).filter(Boolean).forEach(function (t) { if (!x.issues.some(function (i) { return i.text === t; })) x.issues.push({ code: 'server', text: t, fix: !/grade/i.test(t) }); });
      x.fixOverdue = HIRING_CLOSED.indexOf(x.stage) < 0 && !!x.fixDue && H.today > x.fixDue && (x.stage === 'Needs fix' || (!!str(a['Fix Requested At']) && x.issues.some(function (i) { return i.fix; })));  // a later-stage fix request counts too
      x.refs = (refsBy[x.key] || []).sort(function (p, q) { return p.slot - q.slot; });
      x.refsLive = x.refs.filter(function (r) { return r.status !== 'Replaced'; });
      x.refsBack = x.refsLive.filter(function (r) { return r.status === 'Replied'; }).length;
      x.slot = slotOf[x.key] || null;
      var sc = hiringScore(x, H.activeCriteria, scoreRows[x.key] || {});
      x.scores = sc.scores; x.final = sc.final; x.scored = sc.scored; x.of = sc.of; x.rated = sc.rated;
      x.shown = sc.rated ? sc.final : null;  // the score shows once you rated something yourself (grade alone isn't a score)
      x.closed = HIRING_CLOSED.indexOf(x.stage) >= 0;
      // Interview criteria open once you've met them: the interview has started, or they're past it.
      x.metYou = ['Interviewed', 'Offer', 'Waitlist', 'Accepted', 'Declined', 'On roster'].indexOf(x.stage) >= 0 || x.closed || (!!x.slot && !!x.slot.start && x.slot.start <= now.slice(0, 16));
      // What's still blank on the scorecard (references that haven't answered are listed apart: they aren't yours to fill).
      x.missing = H.activeCriteria.filter(function (c) { var v = x.scores[c.name]; return (!v || v.value === null) && c.source !== 'References'; }).map(function (c) { return c.name; });
      x.refWait = H.activeCriteria.some(function (c) { var v = x.scores[c.name]; return c.source === 'References' && (!v || v.value === null); });
      // Heading for an offer with something unfinished: a rule problem, a blank score, or references still out.
      x.looseEnds = ['Offer', 'Waitlist', 'Accepted'].indexOf(x.stage) < 0 ? [] :
        x.issues.map(function (i) { return i.text; }).concat(x.missing.length ? ['Scorecard not finished: ' + x.missing.join(', ')] : [])
          .concat(x.refsLive.length > x.refsBack ? [(x.refsLive.length - x.refsBack) + ' reference' + (x.refsLive.length - x.refsBack > 1 ? 's' : '') + ' not back'] : []);
      // Interviewed = they sat an interview: a booked time that has started, or a stage or reason that says so (#173).
      x.interviewed = ['Interviewed', 'Offer', 'Waitlist', 'Accepted', 'Declined', 'On roster'].indexOf(x.stage) >= 0 || (!!x.slot && !!x.slot.start && x.slot.start <= now.slice(0, 16)) || /^Not chosen after the interview/.test(x.reason);
      x.replyOverdue = x.stage === 'Offer' && !!x.offerSent && !x.reply && !!x.replyBy && H.today > x.replyBy;
      return x;
    });
    H.applicants.sort(function (a, b) { return (a.appliedAt || '9').localeCompare(b.appliedAt || '9') || a.key.localeCompare(b.key); });
    H.byKey = {}; H.applicants.forEach(function (a) { H.byKey[a.key] = a; });
    H.refs.forEach(function (r) { r.app = H.byKey[r.applicant] || null; });
    // The interview queue: eligible applicants, first come first served.
    H.queue = H.applicants.filter(function (a) { return a.stage === 'Eligible'; });
    H.queue.forEach(function (a, i) { a.queuePos = i + 1; });
    H.counts = {}; HIRING_STAGES.forEach(function (s) { H.counts[s] = 0; });
    H.applicants.forEach(function (a) { H.counts[a.stage]++; });
    // Anyone invited or further counts, and so does someone closed after an invite (they took an interview place).
    H.interviewing = H.applicants.filter(function (a) { return HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 0 || (a.closed && !!a.invitedAt); }).length;
    H.limitLeft = H.opt.limit === null ? null : Math.max(0, H.opt.limit - H.interviewing);
    H.seniorsPicked = H.applicants.filter(function (a) { return a.senior && ['Offer', 'Accepted', 'On roster'].indexOf(a.stage) >= 0; }).length;
    // Seniors get one season: at most "Most seniors", and one from each school (your call on #103). Warnings, never blocks.
    H.seniorsIn = H.applicants.filter(function (a) { return a.senior && !a.closed && HIRING_INTERVIEW_STAGES.indexOf(a.stage) >= 0; });
    H.applicants.forEach(function (a) {
      a.seniorTwins = H.seniorsIn.indexOf(a) < 0 ? [] : H.seniorsIn.filter(function (b) { return b !== a && b.school === a.school; }).map(function (b) { return b.key; });
    });
    var bySchool = {}; H.seniorsIn.forEach(function (a) { (bySchool[a.school] = bySchool[a.school] || []).push(a.key); });
    H.seniorWarnings = [];
    if (H.seniorsIn.length > H.opt.maxSeniors) H.seniorWarnings.push({ kind: 'max', count: H.seniorsIn.length, keys: H.seniorsIn.map(function (a) { return a.key; }) });
    Object.keys(bySchool).sort().forEach(function (sc) { if (bySchool[sc].length > 1) H.seniorWarnings.push({ kind: 'school', school: sc, count: bySchool[sc].length, keys: bySchool[sc] }); });
    hiringOffers(H);
    return H;
  }
  /** One reference with its follow-up timer. Thresholds shrink as Decisions By gets close. */
  function hiringRef(r, H) {
    var x = { key: str(r['Reference Key']), applicant: str(r['Applicant Key']), slot: num(r.Slot) || 1, name: str(r.Name), relationship: str(r.Relationship), email: str(r.Email).toLowerCase(),
      code: str(r.Code), status: str(r.Status) || 'Not sent', requested: str(r['Requested At']), reminded: str(r['Reminded At']), asked: str(r['Student Asked At']), replied: str(r['Replied At']),
      ratings: ['Reliability', 'Work Ethic', 'Teamwork'].map(function (k) { return num(r[k]); }), comment: str(r.Comment), link: str(r['Form Link']), notes: str(r.Notes), row: r };
    var rated = x.ratings.filter(function (v) { return v !== null; });
    x.avg = rated.length ? round2(rated.reduce(function (t, v) { return t + v; }, 0) / rated.length) : null;
    x.timer = refTimer(x, H);
    return x;
  }
  function refTimer(x, H) {
    if (x.status === 'Replied') return { level: 'done', days: 0, text: 'Replied' + (x.replied ? ' ' + fmtDate(x.replied) : '') };
    if (x.status === 'Declined') return { level: 'done', days: 0, text: 'Declined' };
    if (x.status === 'Replaced') return { level: 'done', days: 0, text: 'Replaced' };
    if (x.status !== 'Requested' || !x.requested) return { level: 'todo', days: 0, text: 'Not sent' };
    var d = H.opt.refDays, days = schoolDays(x.requested, H.today, H.off), left = schoolDays(H.today, H.dates.decisions, H.off);
    var amber = d[0], remind = d[1], ask = d[2];
    if (left < ask) {  // near the deadline everything comes sooner
      var f = Math.max(0, left - 1) / ask;  // leave a school day before the deadline
      amber = Math.max(1, Math.round(d[0] * f)); remind = Math.max(amber + 1, Math.round(d[1] * f)); ask = Math.max(remind + 1, Math.round(d[2] * f));
    }
    var level = days >= ask ? 'ask' : days >= remind ? 'remind' : days >= amber ? 'amber' : 'ok';
    if (level === 'ask' && x.asked) level = 'remind';    // you asked the student: next, a reminder if none went yet
    if (level === 'remind' && x.reminded) level = 'amber';
    var text = days === 0 ? 'Sent today' : plural(days, 'school day') + ' waiting';
    return { level: level, days: days, text: text, thresholds: [amber, remind, ask], soon: left < d[2] };
  }
  /** Weighted score from the criteria you rated (and the ones the app works out). final is 0..1; null until anything is scored. */
  function hiringScore(x, criteria, rows) {
    var scores = {}, wsum = 0, tot = 0, scored = 0, rated = 0;
    criteria.forEach(function (c) {
      var r = rows[c.name], manual = r && num(r.Score) !== null ? num(r.Score) : null, auto = null;
      if (c.source === 'Grade' && x.gradeNext) auto = x.gradeNext <= 10 ? 5 : x.gradeNext === 11 ? 4 : 3;
      if (c.source === 'References') {
        var back = (x.refs || []).filter(function (f) { return f.status === 'Replied' && f.avg !== null; });
        if (back.length) auto = round2(back.reduce(function (t, f) { return t + f.avg; }, 0) / back.length);
      }
      var v = manual !== null ? Math.max(0, Math.min(5, manual)) : auto;
      scores[c.name] = { value: v, manual: manual !== null, auto: auto, note: r ? str(r.Note) : '' };
      if (manual !== null) rated++;
      if (v === null) return;
      scored++; wsum += c.weight; tot += c.weight * v / 5;
    });
    return { scores: scores, final: wsum ? round2(tot / wsum) : null, scored: scored, of: criteria.length, rated: rated };
  }
  /** Graduating this spring and next spring, and the suggested number of hires. */
  function hireTarget(M, H) {
    var act = (M.students || []).filter(function (s) { return s.active; });
    var now = act.filter(function (s) { return s.grad === H.season + 1; }).length, next = act.filter(function (s) { return s.grad === H.season + 2; }).length;
    var cushion = Math.ceil(next / 2);  // half of next year's seniors, hired a year early, so no single year needs 10+ hires
    return { graduating: now, nextYear: next, cushion: cushion, suggested: now + cushion, target: H.opt.target !== null ? H.opt.target : now + cushion, set: H.opt.target !== null, returning: act.length - now };
  }
  /** Checklist rows: the defaults (with due dates from your season dates) merged with the saved rows. */
  function hiringChecklist(db, H, facts, opts) {
    facts = facts || {}; var hide = opts && opts.all ? [] : (H.opt && H.opt.hiddenSteps) || [];  // 2.22.0 (633): a hidden built-in step is left out (Settings › Hiring › Hiring steps still lists it)
    var saved = {}; (db['Hiring Checklist'] || []).forEach(function (r) { if (str(r['School Year']) === H.year) saved[str(r.Auto) || str(r['Task Key'])] = r; });
    var base = { open: H.dates.open, close: H.dates.close, interviews: H.dates.interviews, decisions: H.dates.decisions };
    var out = HIRING_TASKS.filter(function (t) { return hide.indexOf(t[0]) < 0; }).map(function (t, i) {
      var r = saved[t[0]], due = r && isDate(str(r['Due Date']).slice(0, 10)) ? str(r['Due Date']).slice(0, 10) : addDays(base[t[3][0]], t[3][1]);
      var auto = t[4] ? !!facts[t[4]] : false;
      return { id: t[0], phase: t[1], task: r && str(r.Task) ? str(r.Task) : t[2], due: due, done: (r ? bool(r.Done) : false) || auto, auto: auto, manual: r ? bool(r.Done) : false,
        doneAt: r ? str(r['Done At']) : '', key: r ? str(r['Task Key']) : '', order: i + 1, notes: r ? str(r.Notes) : '', custom: false };
    }).map(function (t) {
      // R-153 (3032): the district's Payroll page couldn't be read twice running: the pay schedule step says why
      var why = t.id === 'payschedule' && !t.done ? payrollUnread(H.settings, H.forYear) : '';
      if (why) { t.task += ' · The app couldn’t read the district’s Payroll page (' + why + '): open it and paste the link'; t.payroll = why; }
      return t;
    });
    (db['Hiring Checklist'] || []).forEach(function (r) {
      if (str(r['School Year']) !== H.year || !str(r['Task Key']) || HIRING_TASKS.some(function (t) { return t[0] === str(r.Auto); })) return;
      out.push({ id: str(r['Task Key']), phase: str(r.Phase) || 'Other', task: str(r.Task), due: str(r['Due Date']).slice(0, 10), done: bool(r.Done), auto: false, manual: bool(r.Done), doneAt: str(r['Done At']),
        key: str(r['Task Key']), order: num(r.Order) || 99, notes: str(r.Notes), custom: true });
    });
    return out.sort(function (a, b) { return (a.due || '9').localeCompare(b.due || '9') || a.order - b.order; });
  }
  /** Rooms per school from Hiring › Setup › Rooms: {High: ['WHS Library', …], East: […]}. */
  function hiringRooms(S) {
    var out = {}, spec = S && 'Hiring Rooms' in S ? S['Hiring Rooms'] : HIRING_SETTINGS.filter(function (x) { return x[0] === 'Hiring Rooms'; })[0][1];
    str(spec).split(/[;\n]+/).forEach(function (part) {
      var i = part.indexOf(':'); if (i < 0) return;
      var school = str(part.slice(0, i)), rooms = part.slice(i + 1).split('|').map(str).filter(Boolean);
      if (school && rooms.length) out[school] = rooms;
    });
    return out;
  }
  /** Named times of day from Hiring › Setup › Interview times: [{name, start, end}] in day order. */
  function hiringPeriods(S) {
    if (S && /^none$/i.test(str(S['Hiring Interview Times']))) return [];  // you removed every time
    var spec = S && str(S['Hiring Interview Times']) ? S['Hiring Interview Times'] : HIRING_SETTINGS.filter(function (x) { return x[0] === 'Hiring Interview Times'; })[0][1];
    var out = [];
    str(spec).split(/[;\n]+/).forEach(function (part) {
      var m = /^\s*(.+?)\s+(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})\s*$/.exec(part);
      if (m && isTime(m[2]) && isTime(m[3]) && normTime(m[3]) > normTime(m[2])) out.push({ name: str(m[1]), start: normTime(m[2]), end: normTime(m[3]) });
    });
    return out.sort(function (a, b) { return a.start.localeCompare(b.start); });
  }
  /** The named time a slot starting at hh:mm falls in ('' when none). */
  function periodOf(periods, hhmm) {
    hhmm = isTime(hhmm) ? normTime(hhmm) : '';
    var p = (periods || []).filter(function (x) { return hhmm && hhmm >= x.start && hhmm < x.end; })[0];
    return p ? p.name : '';
  }
  /** Rooms open to both schools (your office): [{room, place, allow: {High: ['A lunch', …], East: […]}}]. */
  function hiringSharedRooms(S) {
    var spec = S && 'Hiring Shared Rooms' in S ? S['Hiring Shared Rooms'] : HIRING_SETTINGS.filter(function (x) { return x[0] === 'Hiring Shared Rooms'; })[0][1];
    var out = [];
    str(spec).split(/[;\n]+/).forEach(function (part) {
      var bits = part.split('|').map(str), head = bits.shift() || '', at = head.indexOf('@');
      var room = str(at >= 0 ? head.slice(0, at) : head), place = at >= 0 ? str(head.slice(at + 1)) : '';
      if (!room) return;
      var allow = {};
      bits.forEach(function (b) { var i = b.indexOf(':'); if (i < 0) return; var school = str(b.slice(0, i)); if (school) allow[school] = b.slice(i + 1).split(',').map(str).filter(Boolean); });
      out.push({ room: room, place: place, allow: allow });
    });
    return out;
  }
  /** Rooms a slot at this school and time can use: the school's own rooms, then shared rooms open then.
   * No time given (a slot outside every named time): shared rooms open to that school at any time. */
  function roomsFor(S, school, period) {
    var own = (hiringRooms(S)[school] || []).slice();
    hiringSharedRooms(S).forEach(function (r) {
      var times = (r.allow[school] || []).map(norm);
      if (times.length && (!period || times.indexOf(norm(period)) >= 0) && own.indexOf(r.room) < 0) own.push(r.room);
    });
    return own;
  }
  /** Is this room offered for a slot at this school and time? Rooms not on any list are left to you (true). */
  function roomAllowed(S, room, school, period) {
    if (!str(room)) return true;
    var shared = hiringSharedRooms(S).filter(function (r) { return norm(r.room) === norm(room); })[0];
    if (shared) { var t = (shared.allow[school] || []).map(norm); return t.length > 0 && (!period || t.indexOf(norm(period)) >= 0); }
    var mine = hiringRooms(S), known = Object.keys(mine).some(function (k) { return mine[k].some(function (x) { return norm(x) === norm(room); }); });
    return !known || (mine[school] || []).some(function (x) { return norm(x) === norm(room); });
  }
  /** Where a room is, for invites: a shared room's place, else ''. */
  function roomPlace(S, room) {
    var r = hiringSharedRooms(S).filter(function (x) { return norm(x.room) === norm(room); })[0];
    return r ? r.place : '';
  }
  /** Plain words for the sign-up form: who can use each shared room, and when. */
  function sharedRoomsHelp(S, campusName) {
    return hiringSharedRooms(S).map(function (r) {
      var parts = Object.keys(r.allow).filter(function (k) { return r.allow[k].length; }).map(function (k) { return (campusName ? campusName(k) : k) + ': ' + r.allow[k].join(', '); });
      return r.room + (r.place ? ' (' + r.place + ')' : '') + (parts.length ? ' — ' + parts.join(' · ') : '');
    }).join('\n');
  }
  function slotText(s, o) {
    o = o || {};
    var when = fmtDate(s.date) + ' · ' + fmtRange(s.start, s.end) + (s.label ? ' (' + s.label + ')' : '');
    if (o.where === false) return when;
    var room = s.room ? s.room + (s.roomOk || o.confirmedOnly === false ? '' : ' (to be confirmed)') : s.pref ? s.pref + ' (requested)' : '';
    return when + (room || s.school ? ' · ' + (room || s.school) : '');
  }
  /** A slot's notes hold your lines plus at most one "Student: …" line from the sign-up form. The student's
   * line goes with them when they move or leave, so the next booker never sees it; your lines stay. */
  function slotNote(notes) {
    var m = str(notes).split('\n').filter(function (l) { return /^Student: /.test(l); })[0];
    return m ? m.slice(9) : '';
  }
  function slotWithNote(notes, note) {
    var keep = str(notes).split('\n').filter(function (l) { return l && !/^Student: /.test(l); });
    note = str(note).replace(/\s*\n\s*/g, ' ');
    if (note) keep.push(('Student: ' + note).slice(0, 1000));
    return keep.join('\n');
  }
  /** What a slot overlaps: PiRaiders shifts, Outlook busy times and your other slots. */
  function slotClashes(s, M, busy, slots) {
    var out = [];
    if (!s.start || !s.end || s.status === 'Cancelled') return out;
    ((M && M.shifts) || []).forEach(function (sh) { if (!sh.cancelled && sh.start && sh.start < s.end && sh.end > s.start) out.push({ kind: 'shift', text: 'PiRaiders: ' + sh.label + ' (' + fmtRange(sh.start, sh.end) + ')' }); });
    (busy || []).forEach(function (b) { if (b.start < s.end && b.end > s.start) out.push({ kind: 'busy', text: 'Outlook: busy ' + (b.allDay ? 'all day' : fmtRange(b.start, b.end)) }); });
    (slots || []).forEach(function (o) { if (o.key !== s.key && o.status !== 'Cancelled' && o.start < s.end && o.end > s.start) out.push({ kind: 'slot', text: 'Overlaps your slot ' + fmtRange(o.start, o.end) + (o.room ? ' in ' + o.room : '') }); });
    return out;
  }
  /** Start and end times for back-to-back interviews of len minutes from st to en ([[start, end], …]).
   * Only whole interviews: 12:40–13:10 in 15-minute interviews is 12:40 and 12:55. No length = one slot. */
  function splitTimes(st, en, len) {
    if (!isTime(st) || !isTime(en)) return [];
    var a = timeMin(normTime(st)), e = timeMin(normTime(en)), out = [], hm = function (m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
    if (e <= a) return [];
    if (!len) return [[hm(a), hm(e)]];
    len = Math.floor(Number(len));
    if (!(len >= 5)) return [];  // shorter than 5 minutes (or not a number) is a typo
    for (; a + len <= e && out.length < 60; a += len) out.push([hm(a), hm(a + len)]);
    return out;
  }
  /** Why an open slot is not on the sign-up form right now ('' = it is): too soon, too far ahead,
   * the day is full (daily limit), or too close to a booked interview (gap). Like Calendly's limits. */
  function slotHold(H, s, mover) {
    if (s.status !== 'Open' || !s.start) return s.status === 'Open' ? 'No time set' : '';
    if (s.start < addMin(H.now.slice(0, 16), H.opt.notice * 60)) return 'Too soon to book (' + H.opt.notice + ' hours’ notice)';
    if (H.opt.window && s.date > addDays(H.today, H.opt.window)) return 'Goes on the form ' + fmtDate(addDays(s.date, -H.opt.window));
    var booked = H.slots.filter(function (b) { return b.status === 'Booked' && b.date === s.date && b.start && !(mover && b.applicant === mover); });  // a student moving their own time doesn't block themselves
    if (H.opt.dailyLimit && booked.length >= H.opt.dailyLimit) return 'Day is full (' + H.opt.dailyLimit + ' a day)';
    if (booked.some(function (b) { return b.start < s.end && b.end > s.start; })) return 'Overlaps a booked interview';  // even with no gap: you can't be in two at once
    if (H.opt.gap && booked.some(function (b) { return b.start < addMin(s.end, H.opt.gap) && addMin(b.end, H.opt.gap) > s.start; })) return 'Too close to a booked interview (' + H.opt.gap + '-minute gap)';
    return '';
  }
  /** Slots a student can still pick on the sign-up form. */
  function bookableSlots(H, mover) {
    return H.slots.filter(function (s) { return s.status === 'Open' && s.start && !slotHold(H, s, mover); });
  }
  /** 2.90.0 (R-118 slice 7, 2319): applicants whose scorecard waits on you (interviewed or further, a criterion not scored). */
  var SCORE_STAGES = ['Interviewed', 'Offer', 'Waitlist', 'Accepted'];
  function hiringToScore(H) {
    return (H && H.applicants || []).filter(function (a) { return SCORE_STAGES.indexOf(a.stage) >= 0 && (a.missing || []).length > 0; });
  }
  /** 2.90.0 (R-118 slice 7, 2313): which step of Hiring › Interviews' Book interviews is next.
   * o = { form: the sign-up form exists, open: bookable times (saved or not), unsaved: new slots not saved yet,
   *       queue: applicants waiting, limitLeft: room under the limit (null = no limit) }
   * → 'form' (build it, or put new slots on it), 'slots' (add some), 'invite' (someone waits and there is room), else 'slots'. */
  function bookingStep(o) {
    o = o || {};
    if (!o.form) return 'form';
    if (!(o.open > 0)) return 'slots';
    if (o.unsaved > 0) return 'form';
    if (o.queue > 0 && o.limitLeft !== 0) return 'invite';
    return 'slots';
  }
  function slotChoice(s) { return slotText(s) + ' [' + s.key + ']'; }
  function slotFromChoice(text) { var m = /\[(IS\d+)\]\s*$/.exec(str(text)); return m ? m[1] : ''; }
  /** A fingerprint of what a slot's calendar invite says. Interview Slots › Invite Sent keeps the one last sent,
   * so the app can tell which invites your changes haven't reached yet (you send them with Update invites). */
  function inviteHash(s, H) {
    var a = s.applicant && H && H.byKey ? H.byKey[s.applicant] : null;
    if (s.status !== 'Booked' || !s.start || !a) return '';  // no student on file: the server sends nothing, so nothing is owed
    // Starts with the student's key, so a leftover invite is never handed to the next student (inviteOwner).
    return s.applicant + ':' + hashText([s.date, s.start, s.end, s.room, s.roomOk ? 1 : 0, s.pref, s.school, s.place, s.label, slotNote(s.notes), a.name, a.email, a.gradeNext, H.opt ? H.opt.inviteTo : ''].join('|') + (H.opt && (H.opt.inviteTitleCustom || H.opt.inviteTextCustom) ? '|' + H.opt.inviteTitle + '|' + H.opt.inviteText : ''));  // 2.22.0 (635): your own invite text changes the fingerprint only once you change it
  }
  /** Google's error text with any email address taken out, so a personal address never reaches the page. */
  function noAddresses(text) { return String(text || '').replace(/[^\s@<>,;]+@[^\s@<>,;]+/g, function (m) { var h = /^[("'\[]+/.exec(m), t = /[.)"':\]]+$/.exec(m); return (h ? h[0] : '') + '[an address]' + (t ? t[0] : ''); }); }  // the whole address, apostrophes too (d'angelo@…)
  /** Whose invite a slot's calendar event is (the key in Invite Sent), or '' when unknown. */
  function inviteOwner(sent) { var m = /^(AP\d+):/.exec(str(sent)); return m ? m[1] : ''; }
  /** Invites and room heads-ups that don't match the slots yet. holds: heads-ups to send, change or cancel. */
  function invitesPending(H, db) {
    var slots = H.slots.filter(function (s) {
      var want = inviteHash(s, H), sent = str(s.row && s.row['Invite Sent']);
      return want ? want !== sent || !s.eventId : !!s.eventId;  // booked and out of date, or no longer booked but still has an invite
    }).map(function (s) { return s.key; });
    var said = holdSent(db, H.year), want = {};
    roomHolds(H, db['Hiring Contacts'] || []).forEach(function (h) { want[h.key] = h.start.slice(11) + '|' + h.end.slice(11) + '|' + h.guests.join(',') + '|' + (said[h.key] === undefined ? '' : holdHash(H, h)); });
    var have = {}; (db['Room Holds'] || []).filter(function (r) { return str(r['School Year']) === H.year && str(r['Calendar Event ID']); }).forEach(function (r) { var k = str(r.Date).slice(0, 10) + '|' + str(r.Room); have[k] = str(r.Start) + '|' + str(r.End) + '|' + str(r.Guests) + '|' + (said[k] === undefined ? '' : str(said[k])); });
    var holds = Object.keys(want).filter(function (k) { return have[k] !== want[k]; }).length + Object.keys(have).filter(function (k) { return !(k in want); }).length;
    return { slots: slots, holds: holds, total: slots.length + holds };
  }
  /** Room heads-ups: one invite per day and room, from the first slot's start to the last slot's end. */
  function roomHolds(H, contacts) {
    var by = {};
    H.slots.forEach(function (s) {
      if (s.status === 'Cancelled' || !s.room || !s.roomOk || !s.start) return;  // only rooms you confirmed
      var k = s.date + '|' + s.room, h = by[k] || (by[k] = { date: s.date, room: s.room, school: s.school, start: s.start, end: s.end, slots: 0 });
      if (s.start < h.start) h.start = s.start; if (s.end > h.end) h.end = s.end; h.slots++;
    });
    return Object.keys(by).sort().map(function (k) {
      var h = by[k], shared = hiringSharedRooms(H.settings).some(function (r) { return norm(r.room) === norm(h.room); }), who = (contacts || []).filter(function (c) { return bool(c['Room Heads-up']) && EMAIL_OK.test(str(c.Email)) && norm(c.Room) === norm(h.room) && (shared || !str(c.School) || !h.school || str(c.School) === h.school); });
      h.place = roomPlace(H.settings, h.room);
      h.key = k;
      h.guests = who.map(function (c) { return str(c.Email).toLowerCase(); }).sort();
      h.names = who.map(function (c) { return str(c.Name); });
      return h;
    }).filter(function (h) { return h.guests.length; });
  }

  /* ------------------------------------------------------------------ hiring, Part 2 (2.7.0)
   * Offers and the reply form, the waitlist, not-selected letters, onboarding, Add to roster,
   * the new hire forms (PCF) CSV for NewHires.ahk and the welcome email. */
  var HIRING_FORM_GROUPS = ['Hiring Application', 'Reference Check', 'Interview Sign-up', 'Offer Reply'];
  /** Hiring forms are read by the hiring sync, never by the availability sync. */
  function isHiringForm(group) { return HIRING_FORM_GROUPS.indexOf(str(group)) >= 0; }
