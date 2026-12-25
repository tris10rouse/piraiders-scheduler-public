/* PiRaiders Core, part 23: the weekly email (R-18), the automatic availability reminder. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ the weekly email (2.10.0, R-18)
   * One email to you each week: this week's shifts and every Home notice that needs you, each with a link that
   * opens the app on it. Built here (pure) so the page's Preview and the server's send are the same email.
   * Never a phone, email address or district ID; students by first name + last initial unless you chose full names. */
  var WEEKLY_PARTS = [['week', 'This week', 1], ['pickups', 'Kit pickups', 1], ['board', 'On the display', 1], ['todo', 'To-do', 1], ['open', 'Open roles', 1], ['decide', 'Need a decision', 1], ['signups', 'Need sign-ups', 1], ['answers', 'Haven’t answered', 1],
    ['problems', 'Scheduling problems', 1], ['posting', 'Posting', 1], ['trips', 'Field trip forms', 1], ['tasks', 'Prep tasks', 1], ['notices', 'Skill notices', 1],
    ['health', 'Data errors', 1], ['hiring', 'Hiring', 1], ['next', 'Next week', 0], ['fairness', 'Fairness', 0]];
  var WEEKLY_MAX_ITEMS = 8;  // per part; the rest is "and N more", a link to the full list
  var WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var WEEKLY_KEYS = ['Weekly Email', 'Weekly Email Day', 'Weekly Email Hour', 'Weekly Email To', 'Weekly Email Parts', 'Weekly Email Quiet Weeks', 'Weekly Email Names', 'Weekly Email Next Week From'];
  /** Setup › Scheduled emails, read from Settings with the defaults (decisions 232, 235–237). */
  /** Monday = 0 … Sunday = 6, from a day typed any way ("friday", "Fri"); Monday when it can't be read. */
  function dayIndex(v) { var i = dayMatch(v); return i < 0 ? 0 : i; }
  /** B-05 (2.107.1): the day typed, or -1. Three letters or more match by their first three ("Tue", "Thurs"); two letters
   * match when only one day starts with them ("Tu", "Th", "Sa", "Su"; "T" or "S" alone is -1). */
  function dayMatch(v) {
    var t = str(v).toLowerCase().replace(/[^a-z]/g, ''), i;
    if (t.length >= 3) { for (i = 0; i < WEEKDAY_NAMES.length; i++) if (WEEKDAY_NAMES[i].toLowerCase().slice(0, 3) === t.slice(0, 3)) return i; return -1; }
    var hits = t.length === 2 ? WEEKDAY_NAMES.filter(function (d) { return d.toLowerCase().indexOf(t) === 0; }) : [];
    return hits.length === 1 ? WEEKDAY_NAMES.indexOf(hits[0]) : -1;
  }
  function weeklyOptions(S) {
    S = S || {};
    var day = dayIndex(S['Weekly Email Day']);
    var hour = str(S['Weekly Email Hour']) ? num(S['Weekly Email Hour']) : null; hour = hour === null ? 6 : Math.max(5, Math.min(21, Math.round(hour)));
    var to = str(S['Weekly Email To']).toLowerCase(); if (['google', 'outlook', 'both'].indexOf(to) < 0) to = 'google';
    var spec = str(S['Weekly Email Parts']), parts = {};
    WEEKLY_PARTS.forEach(function (p) { parts[p[0]] = spec ? false : !!p[2]; });
    if (spec && spec !== '-') spec.split(',').forEach(function (k) { k = str(k).toLowerCase(); if (Object.prototype.hasOwnProperty.call(parts, k)) parts[k] = true; });
    return { on: bool(S['Weekly Email']), day: day, dayName: WEEKDAY_NAMES[day], hour: hour, to: to, parts: parts,
      quiet: /^skip$/i.test(str(S['Weekly Email Quiet Weeks'])) ? 'skip' : 'send', names: /^full$/i.test(str(S['Weekly Email Names'])) ? 'full' : 'short',
      nextFrom: dayMatch(S['Weekly Email Next Week From']) >= 0 ? dayMatch(S['Weekly Email Next Week From']) : 4 };  // 2.21.0 (decision 616): Friday = today's rule, also for a day it can't read (QA)
  }
  /** The parts setting for a set of ticks: '' = the defaults, '-' = none. */
  function weeklyPartsValue(parts) {
    var on = WEEKLY_PARTS.filter(function (p) { return parts[p[0]]; }).map(function (p) { return p[0]; });
    var dflt = WEEKLY_PARTS.filter(function (p) { return p[2]; }).map(function (p) { return p[0]; });
    return on.join(',') === dflt.join(',') ? '' : on.length ? on.join(',') : '-';
  }
  /** Which week an email sent on this day covers (decision 233): Monday–Thursday that week, Friday–Sunday the coming one.
   * 2.21.0 (decision 616): nextFrom = the first day (Monday 0 … Sunday 6) that covers the coming week; 4 (Friday) when left out. */
  function weeklyWeek(today, nextFrom) {
    today = dayOf(today); nextFrom = nextFrom === undefined || nextFrom === null ? 4 : nextFrom;
    var dow = (weekday(today) + 6) % 7, start = dow < nextFrom ? addDays(today, -dow) : addDays(today, 7 - dow);
    return { from: start, to: addDays(start, 6) };
  }
  /** The next scheduled send at or after now: 'YYYY-MM-DDTHH:00' (Google runs it within that hour). */
  function weeklyNext(now, day, hour, lastSent) {
    var today = dayOf(now), dow = (weekday(today) + 6) % 7, d = addDays(today, (day - dow + 7) % 7), at = d + 'T' + pad(hour) + ':00';
    // Already sent in this hour: the next one is a week on.
    if (at.slice(0, 13) < str(now).slice(0, 13) || (at.slice(0, 13) === str(now).slice(0, 13) && str(lastSent).slice(0, 13) === at.slice(0, 13))) at = addDays(d, 7) + 'T' + pad(hour) + ':00';
    return at;
  }
  /** "6–7 am": the hour Google picks the minute in. */
  function hourRange(h) {
    var f = function (x) { return (x % 12) || 12; }, ap = function (x) { return (x % 24) < 12 ? 'am' : 'pm'; };
    return ap(h) === ap(h + 1) ? f(h) + '–' + f(h + 1) + ' ' + ap(h) : f(h) + ' ' + ap(h) + '–' + f(h + 1) + ' ' + ap(h + 1);
  }
  /** A student's name in the email (decision 236): first name + last initial, or the full name. */
  function weeklyName(st, full) {
    // From the name the app shows (Scheduling Name), never the legal first name. A trailing initial ("Raven D."),
    // the last name itself, or (with no Last Name on file) a second word is taken off, then the initial or last name added.
    if (!st) return '';
    if (!str(st.name) || st.name === st.key) return str(st.key);  // no Scheduling Name: the key, never a legal name
    var name = str(st.name), last = str(st.last), toks = name.split(/\s+/).filter(Boolean), init = last.charAt(0);
    if (toks.length > 1) {
      var lt = toks[toks.length - 1];
      // 2.12.0 (QA): O’Brien = O'Brien, García = Garcia, Smith-Jones = Smith–Jones.
      var fold = function (x) { x = str(x).toLowerCase(); try { x = x.normalize('NFD'); } catch (e) { /* old engine */ } return x.replace(/[\u0300-\u036f'\u2018\u2019`\-\u2010-\u2015\s.]/g, ''); };
      // 2.18.0 (QA): the last name may be several words ("De La Cruz"), double ("Smith-Jones"), or only part of what's typed.
      var PART = /^(de|del|della|la|le|los|las|da|das|do|dos|di|du|van|von|der|den|ten|ter|st|saint|bin|ibn|al|el|mac|mc|o)$/;
      var lastWords = last.split(/\s+/).filter(Boolean).map(fold), lf = lastWords[0] || '';
      var cut = -1;
      if (/^[A-Za-z]\.?$/.test(lt)) cut = toks.length - 1;  // "Raven D."
      else if (!last) cut = toks.length - 1;  // no Last Name on file: the second word goes
      else for (var k = 1; k < toks.length; k++) {
        var tk = fold(toks[k]);
        if (lastWords.indexOf(tk) >= 0 || fold(toks.slice(k).join('')) === fold(last) || (tk.length >= 4 && (lf.indexOf(tk) === 0 || tk.indexOf(lf) === 0) && lf.length >= 2)) { cut = k; break; }
      }
      if (cut > 0) {
        while (cut > 1 && PART.test(fold(toks[cut - 1]))) cut--;  // "De La" before "Cruz" goes too
        if (!init) init = toks[cut].replace(/[^A-Za-z\u00C0-\u024F]/g, '').charAt(0);
        toks = toks.slice(0, cut);
      }
    }
    var base = toks.join(' ') || name;
    if (full) return last ? base + ' ' + last : name;
    return base + (init ? ' ' + init.toUpperCase() + '.' : '');
  }
  function htmlEsc(v) { return str(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  var WE_TAG = { bad: 'background:#fdecea;color:#b42318', warn: 'background:#fff4e0;color:#8a4b00', ok: 'background:#e7f6ec;color:#1a7f37', info: 'background:#eef1f4;color:#3d4752' };
  /** Build the week's email. opts: { options (weeklyOptions), SK, HM (hiring model), db, hiringFacts, trips, appUrl, test }.
   * Returns { subject, html, text, skip, quiet, week, shifts, needs, parts }. */
  function weeklyEmail(M, opts) {
    opts = opts || {};
    var o = opts.options || weeklyOptions(M.settings), P = o.parts, today = dayOf(M.now), wk = weeklyWeek(today, o.nextFrom), db = opts.db || M.db, PR = prefOptions(M.settings);
    var full = o.names === 'full', nm = function (k) { return weeklyName(M.studentByKey[k], full) || 'Someone'; };
    var trips = opts.trips || fieldTrips(M), prog = str(M.settings['Program Name']) || 'PiRaiders';
    var appUrl = /^https:\/\/\S+$/.test(str(opts.appUrl)) ? str(opts.appUrl).split('#')[0] : '';
    var link = function (place) { return appUrl ? appUrl + (appUrl.indexOf('?') >= 0 ? '&' : '?') + 'go=' + encodeURIComponent(place) : ''; };
    var a = function (text, place, bold) {
      var u = link(place), t = htmlEsc(text);
      return '<a href="' + htmlEsc(u || '#') + '" data-go="' + htmlEsc(place) + '" style="color:#0b57d0;text-decoration:' + (u ? 'underline' : 'none') + (bold ? ';font-weight:700' : '') + '">' + t + '</a>';
    };
    var tagH = function (text, cls) { return '<span style="display:inline-block;padding:1px 8px;margin:2px 4px 2px 0;border-radius:10px;font-size:12px;' + WE_TAG[cls || 'info'] + '">' + htmlEsc(text) + '</span>'; };
    var d = function (date) { return fmtDate(date); };
    var times = function (s) { return s.start && s.end ? fmtRange(s.start, s.end) : 'Time not set'; };
    var weekShifts = M.shifts.filter(function (s) { return s.date >= wk.from && s.date <= wk.to && !s.cancelled && notOver(M, s); });
    var postMonths = []; weekShifts.forEach(function (s) { if (postMonths.indexOf(s.month) < 0) postMonths.push(s.month); });
    var A = attention(M, { from: today, until: addDays(today, PR.lookAhead - 1), SK: opts.SK, trips: trips, postMonths: postMonths });
    A = needsFineApply(M, A, checksFine(M.settings, M.year));  // R-169 part 2: what you marked It's fine on Needs you stays out (the same rule)
    var fineT = {}; A.fineHidden.forEach(function (h) { fineT[h.topic] = true; });  // bug-check: a check marked It's fine is never called "All clear"
    // A heading links to its first item, so it opens the right month when the 14 days cross into the next one.
    var needs = [], clear = [], add = function (id, x) { x.id = id; if (x.items.length && /^(open|decide|signups|problems)$/.test(x.place)) x.place = x.items[0].place; needs.push(x); };

    if (P.todo) {
      // 2.11.0 (R-19): overdue, then due this week; hiring steps have their own part. The heading opens Home's To-do; each line its workspace's Overview (2.20.0).
      var TD = todoList(M, { from: today, until: wk.to, SK: opts.SK, trips: trips, db: db, hiring: false });
      // 2.20.0 (QA): independent filming lines are rebuilt here, so a student's free-text note, a name as typed on the sign-up sheet
      // or a legal first name never reaches the email; students appear only through weeklyName.
      var tdTitle = function (x) {
        var su = M.signupByKey ? M.signupByKey[x.key] : null, ev = su ? M.eventByKey[su.event] : M.eventByKey[x.key], where = ev ? ev.name + ', ' + fmtDate(ev.date) : '';
        if (/^EQ-/.test(x.item)) return 'Equipment form: something to check' + (where ? ' (' + where + ')' : '');
        if (/^SCRIPT-/.test(x.item) && ev) return 'Ask a contact for the script: ' + fmtDate(ev.date) + ' ' + ev.name;  // 2.56.0 bug-check: no contact's name in the email (as Ask for dates, 1172)
        if (/^SUB-/.test(x.item) && su) { var old = M.signupByKey[su.replaces]; return 'Confirm the substitute: ' + nm(su.student) + (old ? ' for ' + nm(old.student) : ''); }
        if (/^TELL-/.test(x.item) && su) return 'Tell ' + nm(su.student) + (ev && ev.cancelled ? ' the game is cancelled' : ' the new time');
        if (/^WHO-/.test(x.item)) return 'A name on the sign-up sheet isn’t one of your students';
        if (/^ASKD-CT/.test(x.item)) return 'Ask a contact for ' + M.year + ' dates' + x.title.replace(/^Ask .*? for \d{4}-\d{4} dates/, '');  // bug-check (1172): no contact's name in the weekly email
        return x.title;
      };
      var tdMonth = function (x) { return (x.overdue ? today : x.due).slice(0, 7); };  // the month whose list shows the line (an overdue one carries into this month)
      // R-159: a shift in the Open roles part (it names the roles) isn't listed again here as "Fill N open seats"
      var openKeys = {}; if (P.open) A.openList.forEach(function (x) { openKeys[x.shift.key] = true; });
      // B-22 (decision 2514): a prep task in the Prep tasks part, or a shift's field trip forms in the Field trip forms part, isn't listed again here
      var taskKeys = {}, tripKeys = {};
      if (P.tasks) A.tasks.forEach(function (t) { taskKeys[str(t['Task Key'])] = true; });
      if (P.trips) A.trips.forEach(function (r) { if (r.shift) tripKeys[r.shift.key] = true; });
      var titems = TD.items.filter(function (x) { return !x.done && !(x.source === 'seats' && openKeys[x.key]) && !(x.source === 'prep' && taskKeys[x.key]) && !(x.source === 'trip' && tripKeys[x.key]) &&!/^INV-/.test(x.item) && !(/^APPURL-/.test(x.item) && !opts.appUrl); /* R-145 part 2: with no link, the email's own line already says where to paste it */ /* 2.56.0 bug-check: INV- flags only (Count Inventory stays) */ }).map(function (x) {  // 2.51.0: Inventory has its own part below
        var note = x.source === 'prep' || /^(EQ|HRSU|FOOT)-/.test(x.item) ? '' : x.note;  // 2.114.0 (R-128): FOOT's note names the student  // a prep task's note is its owner's name, HRSU's the students' (2.27.0): students appear only through weeklyName
        return { text: (x.overdue ? 'Overdue: ' : fmtDate(x.due) + ': ') + tdTitle(x) + (x.overdue ? ' (due ' + fmtDate(x.due, { weekday: false }) + (note ? ', ' + note : '') + ')' : note ? ' (' + note + ')' : ''),
          place: /^[A-Za-z0-9-]{1,20}$/.test(x.item) ? 'item:' + x.item : x.ws === 'hours' ? (x.go === 'hoursimport' ? 'hoursimport' : 'hours') : (x.ws === 'ind' ? 'independent' : x.ws === 'hire' ? 'hiring' : 'overview') + (x.ws === 'hire' ? '' : ':' + tdMonth(x)) };  // 2.35.0 (R-37): the line lands on the item itself  // 2.27.0: Hours lines open Hours  // 2.20.0 (decision 578): its workspace's Overview, on the right month
      });
      var tOver = titems.filter(function (t) { return /^Overdue: /.test(t.text); }).length;  // R-159: what the part lists (TD.overdue also counted lines left out)
      if (titems.length) add('todo', { title: 'To-do: ' + titems.length, sub: tOver ? tOver + ' overdue' : 'due this week', place: 'todo:' + today.slice(0, 7), items: titems });
      else clear.push('To-do');
    }
    if (P.todo) {  // 2.51.0 (R-71, 1483): one Inventory part; gear names and "Ava R." only
      var IVF = invModel(M).flags;
      if (IVF.length) add('inventory', { title: 'Inventory: ' + IVF.length, sub: plural(IVF.length, 'thing') + ' to settle', place: 'inventory', items: IVF.map(function (f) { var t = f.short || f.text; return { text: t.charAt(0).toUpperCase() + t.slice(1), place: f.code === 'gearCheck' ? 'gearcheck:' + f.event : 'inventory' }; }) });  // 2.72.0 bug-check: a gear check opens its event  // bug-check: never a student's free text
    }
    if (P.board) {  // 2.67.0 (R-88, 1873): every event this week with board work, loaded or not
      var onBoard = function (e) { var w = boardWork(M, e), g = groupWork(M, e); return (w.loaded || (!w.buttons.length && g.length > 0)) && g.every(function (b) { return b.onBoard; }); };  // its sport's media too
      var bwk = (M.events || []).concat(M.boardEvents || []).filter(function (e) { return !e.old && (boardWork(M, e).any || groupWork(M, e).length > 0); }).sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); }).filter(function (e) { return !e.cancelled && e.date >= wk.from && e.date <= wk.to; });
      if (bwk.length) add('board', { title: 'On the display this week: ' + bwk.length, sub: plural(bwk.filter(function (e) { return !onBoard(e); }).length, 'event') + ' not loaded yet', place: 'board', items: bwk.map(function (e) {
        var w = boardWork(M, e); return { text: d(e.date) + ' · ' + e.name + (w.board ? ' · ' + w.board.name : '') + ' · ' + (onBoard(e) ? 'loaded' : 'not loaded yet'), place: 'board:' + e.key }; }) });
    }
    if (P.open) { if (A.openShifts) add('open', { title: 'Open roles: ' + A.open, sub: 'across ' + plural(A.openShifts, 'shift'), place: 'open', items: A.openList.map(function (x) { return { text: d(x.shift.date) + ' · ' + x.shift.label + ': ' + x.roles.map(function (k) { return roleName(M, k); }).join(', '), place: 'open:' + x.shift.key }; }) }); else if (!fineT.open) clear.push('Open roles'); }
    if (P.decide) {
      if (A.decide.length) add('decide', { title: 'Need a decision: ' + A.decide.length, sub: 'scheduled but not confirmed available', place: 'decide', items: A.decide.map(function (c) { var sh = M.shiftByKey[c.shift]; return { text: nm(c.student) + ' · ' + d(sh.date) + ' ' + sh.label + ' (' + roleName(M, c.role) + '): ' + (c.kind === 'unavailable' ? 'said no' : 'no answer'), place: 'decide:' + c.shift }; }) });
      else if (!fineT.decide) clear.push('Need a decision');
    }
    if (P.signups) {
      if (A.signups.length) add('signups', { title: 'Need sign-ups: ' + A.signups.length, sub: '', place: 'signups', items: A.signups.map(function (x) { return { text: d(x.shift.date) + ' ' + x.shift.label + ': ' + x.s.text.toLowerCase().replace(/^(\w)/, function (m) { return m.toUpperCase(); }) + ' (' + x.s.yes + ' Yes for ' + plural(x.s.positions, 'position') + ')', place: 'signups:' + x.shift.key }; }) });
      else if (!fineT.signups) clear.push('Sign-ups');
    }
    if (P.answers) { if (A.nonResp.length) add('answers', { title: 'Haven’t answered: ' + plural(A.nonResp.length, 'student'), sub: 'for upcoming shifts', place: 'answers', items: [], action: 'Remind them…' }); else if (!fineT.answers) clear.push('Everyone answered'); }
    if (P.problems) {
      var probText = function (c) {
        var sh = M.shiftByKey[c.shift], when = sh ? ' (' + d(sh.date) + ' ' + sh.label + ')' : '', who = c.student ? nm(c.student) : 'Someone';
        if (c.kind === 'overlap') return who + ': two overlapping shifts' + when;
        if (c.kind === 'daycap') return who + ': a long day, over the daily cap' + when;
        if (c.kind === 'double') return who + ' asked not to work doubles' + when;
        if (c.kind === 'inactive') { var st = M.studentByKey[c.student]; return who + ' is ' + (st ? st.status.toLowerCase() : 'not active') + ' but scheduled' + when; }
        if (c.kind === 'monthcap') return who + ': over their monthly cap in ' + fmtMonth(c.month);
        if (c.kind === 'planmissed') return who + ': on ' + roleName(M, c.role) + ' counting on an earlier shift that fell through' + when;  // 2.43.0 bug-check (1268)
        return 'A student who isn’t on the roster is scheduled' + when;
      };
      if (A.problems.length) add('problems', { title: 'Scheduling problems: ' + A.problems.length, sub: '', place: 'problems', items: A.problems.map(function (c) { return { text: probText(c), place: c.shift ? 'problems:' + c.shift : 'problems' }; }) });
      else if (!fineT.problems) clear.push('Scheduling problems');
    }
    if (P.posting && A.posting.length) {
      var postItems = [], okText = [];
      A.posting.forEach(function (p) {
        if (p.empty || p.postFine || (p.changesFine && !p.changes.length)) return;  // Q-025: a month with no crew shifts has nothing to post  // R-169 part 2: marked It's fine (neither listed nor "matches")
        if (!p.pubs.length) postItems.push({ text: fmtMonth(p.month) + ': not published yet', place: 'posting:' + p.month });
        else if (p.changes && p.changes.length) postItems.push({ text: fmtMonth(p.month) + ': ' + plural(p.changes.length, 'change') + ' since posting v' + p.pubs[0].Version, place: 'posting:' + p.month });
        else okText.push(MONTH_LONG[+p.month.slice(5, 7) - 1] + ' matches v' + p.pubs[0].Version);
      });
      if (postItems.length) add('posting', { title: 'Posting: ' + postItems.length, sub: 'ParentSquare', place: 'posting:' + postItems[0].place.split(':')[1], items: postItems });
      if (okText.length) clear.push('Posting (' + okText.join(', ') + ')');
    }
    if (P.trips) {
      if (A.trips.length) add('trips', { title: 'Field trip forms: ' + A.trips.length, sub: 'in the next ' + plural(A.tripDays, 'day'), place: 'trips', items: A.trips.map(function (r) { return { text: r.shift.label + ' (' + d(r.date) + (r.school ? ', ' + r.school : '') + '): ' + (r.changed ? 'changed after export' : 'still To do'), place: 'trips' }; }) });
      else if (!fineT.trips) clear.push('Field trip forms');
    }
    if (P.tasks) {
      var tl = A.tasks.slice().sort(function (x, y) { return str(x['Due Date']).localeCompare(str(y['Due Date'])); });
      if (tl.length) add('tasks', { title: 'Prep tasks: ' + tl.length, sub: A.overdue.length ? A.overdue.length + ' overdue' : 'due in the next ' + plural(A.lookAhead, 'day'), place: 'task:' + str(tl[0]['Event Key']), items: tl.map(function (t) {
        var due = str(t['Due Date']).slice(0, 10), ev = M.eventByKey[str(t['Event Key'])];
        return { text: str(t.Task) + (ev ? ' · ' + ev.name : '') + ' (due ' + fmtDate(due, { weekday: false }) + (due < today ? ', overdue' : '') + ')', place: 'task:' + str(t['Event Key']) }; }) });
      else clear.push('Prep tasks');
    }
    if (P.notices) {
      var nk = function (kind) { return A.notices.filter(function (x) { return x.kind === kind; }).length; };
      var nparts = [nk('training') ? nk('training') + ' missed training' : '', nk('senior') ? nk('senior') + ' senior' + (nk('senior') > 1 ? 's' : '') + ' with positions to try' : '',
        nk('tryLive') ? nk('tryLive') + ' ready for a first live shift' : '', nk('learn') ? nk('learn') + ' ready to learn a position' : ''].filter(Boolean);
      if (A.notices.length) add('notices', { title: 'Skill notices: ' + A.notices.length, sub: nparts.join(' · '), place: 'notices', items: [] });
      else clear.push('Skill notices');
    }
    if (P.health) { if (A.health.length) add('health', { title: 'Data errors: ' + A.health.length, sub: 'fix them in Settings › Crews › Data check', place: 'health', items: [] }); else clear.push('Data check'); }
    if (P.hiring && opts.HM) {
      // Decisions 240 and 245: only when a step is due in 7 days or overdue by up to 30 days, or invites wait to be sent.
      var HM = opts.HM, until7 = addDays(today, 7), since30 = addDays(today, -30);
      var steps = hiringChecklist(db, HM, opts.hiringFacts || hiringFacts(db, HM)).filter(function (t) { return !t.done && t.due && t.due <= until7 && t.due >= since30; });
      var inv = invitesPending(HM, db).total, hitems = steps.map(function (t) { return { text: t.task + ' (' + (t.due < today ? 'overdue since ' : 'due ') + fmtDate(t.due, { weekday: false }) + ')', place: 'hiring' }; });
      if (inv) hitems.push({ text: plural(inv, 'invite change') + ' not sent: press Update invites', place: 'invites' });
      if (hitems.length) add('hiring', { title: 'Hiring: ' + plural(hitems.length, 'step'), sub: '', place: hitems[0].place, items: hitems });
    }

    var trip = function (s) {
      var reqs = trips.filter(function (r) { return r.shift.key === s.key; }); if (!reqs.length) return null;
      if (reqs.some(function (r) { return r.changed; })) return ['Field trip: Changed', 'bad'];
      var sts = ['To do', 'Exported', 'Submitted', 'Approved'], cls = { 'To do': 'warn', Exported: 'info', Submitted: 'info', Approved: 'ok' };
      for (var i = 0; i < sts.length; i++) if (reqs.some(function (r) { return r.status === sts[i]; })) return ['Field trip: ' + sts[i], cls[sts[i]]];
      return null;
    };
    var weekRows = weekShifts.map(function (s) {
      var c = coverage(M, s), tasks = prepFor(M, s.eventKey), done = tasks.filter(function (t) { return bool(t.Done); }).length, sg = signups(M, s), ft = trip(s);
      var crew = s.mode === 'Everyone' ? [c.filled + ' attending', 'info'] : c.open ? [c.open + ' open', 'bad'] : ['Crew set', 'ok'];
      var also = [s.event.broadcast ? [(s.event.channel ? s.event.channel.replace(' Live Broadcasts', '') + ' broadcast' : 'Broadcast'), 'info'] : null, ft,
        tasks.length ? ['Prep ' + done + '/' + tasks.length, done === tasks.length ? 'ok' : 'info'] : null,
        sg.level === 'short' || sg.level === 'nobackup' ? [sg.text, sg.level === 'short' ? 'bad' : 'warn'] : null, s.event.tentative ? ['Date not confirmed', 'warn'] : null].filter(Boolean);
      return { shift: s, crew: crew, also: also };
    });
    var nextWk = { from: addDays(wk.to, 1), to: addDays(wk.to, 7) };
    var nextShifts = P.next ? M.shifts.filter(function (s) { return s.date >= nextWk.from && s.date <= nextWk.to && !s.cancelled; }) : [];
    var fair = null;
    if (P.fairness) {
      var FR = fairness(M, today.slice(0, 7), PR);  // 2.21.0 (decision 611)
      fair = { month: FR.month, by: FR.by, pct: FR.pct, avg: FR.avg, low: FR.low.map(function (k) { return nm(k); }),
        team: FR.picked.team.rate, plow: FR.pickedLow.map(function (k) { return nm(k) + ' ' + pickedText(FR.picked.by[k]); }) };  // 2.42.0 (R-30, 1234)
    }

    var quiet = !needs.length && !weekShifts.length, range = d(wk.from) + ' – ' + d(wk.to);
    var out = { week: wk, shifts: weekShifts.length, needs: needs.length, parts: needs.map(function (x) { return x.id; }), quiet: quiet, skip: false };
    if (quiet && o.quiet === 'skip' && !opts.test) { out.skip = true; out.subject = ''; out.html = ''; out.text = ''; return out; }
    out.subject = (opts.test ? '[Test] ' : '') + prog + ' · Week of ' + fmtDate(wk.from, { weekday: false }) + ': ' +
      (quiet ? 'nothing needs you' : (P.week ? plural(weekShifts.length, 'shift') + ', ' : '') + (needs.length ? plural(needs.length, 'thing') + ' need' + (needs.length === 1 ? 's' : '') + ' you' : 'nothing needs you'));

    var H = [], T = [], h3 = function (t) { H.push('<h3 style="font-size:16px;margin:20px 0 8px">' + htmlEsc(t) + '</h3>'); T.push('', t.toUpperCase()); };
    H.push('<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:#1f2328;max-width:680px">');
    H.push('<h2 style="font-size:20px;margin:0 0 2px">' + htmlEsc(prog + ' · Week of ' + range) + '</h2>');
    H.push('<div style="font-size:13px;color:#57606a">' + (opts.test ? 'Test email · ' : '') + 'Made ' + htmlEsc(fmtDate(today) + ', ' + fmtTime(str(M.now).slice(11, 16))) + '</div>');
    T.push(prog + ' · Week of ' + range);
    if (quiet) {
      var nx = M.shifts.filter(function (s) { return !s.cancelled && notOver(M, s); })[0];
      H.push('<p style="margin:16px 0">Nothing needs you, and there are no shifts this week.' + (nx ? ' Next up: ' + a(d(nx.date) + ' · ' + nx.label, 'shift:' + nx.key) + '.' : '') + '</p>');
      T.push('', 'Nothing needs you, and there are no shifts this week.' + (nx ? ' Next up: ' + d(nx.date) + ' · ' + nx.label + '.' : ''));
    }
    if (needs.length) {
      h3('Needs you (' + needs.length + ')');
      H.push('<ul style="margin:0;padding-left:20px">');
      needs.forEach(function (x) {
        H.push('<li style="margin:0 0 8px">' + a(x.title, x.place, true) + (x.sub ? ' <span style="color:#57606a">' + htmlEsc(x.sub) + '</span>' : '') + (x.action ? ' · ' + a(x.action, x.place) : '') +
          (x.items.length ? '<ul style="margin:4px 0 0;padding-left:18px">' + x.items.slice(0, WEEKLY_MAX_ITEMS).map(function (it) { return '<li style="margin:2px 0">' + a(it.text, it.place) + '</li>'; }).join('') +
            (x.items.length > WEEKLY_MAX_ITEMS ? '<li style="margin:2px 0">' + a('and ' + (x.items.length - WEEKLY_MAX_ITEMS) + ' more', x.place) + '</li>' : '') + '</ul>' : '') + '</li>');
        T.push('- ' + x.title + (x.sub ? ' (' + x.sub + ')' : ''));
        x.items.slice(0, WEEKLY_MAX_ITEMS).forEach(function (it) { T.push('    · ' + it.text); });
        if (x.items.length > WEEKLY_MAX_ITEMS) T.push('    · and ' + (x.items.length - WEEKLY_MAX_ITEMS) + ' more');
      });
      H.push('</ul>');
    }
    // 2.10.1: the availability reminder to students, when one goes out in the covered week.
    var ro = reminderOptions(M.settings), rn = ro.on ? reminderNext(M.now, ro, opts.reminderLastSent) : '';
    if (rn && reminderPlan(M, ro).skip) rn = '';  // it would not go (no form, no shifts ahead, everyone answered): say nothing
    var remLine = rn && rn.slice(0, 10) >= wk.from && rn.slice(0, 10) <= wk.to ? 'Availability reminder to students: ' + d(rn.slice(0, 10)) + ', ' + hourRange(+rn.slice(11, 13)) + ' (' + (ro.who === 'missing' ? 'those missing answers' : 'everyone') + ').' : '';
    if (P.week && weekShifts.length) {
      h3('This week · ' + range);
      var stripes = schoolColoursOn(M.settings), pcol = postColors(M.settings);
      H.push('<table cellspacing="0" style="border-collapse:collapse;width:100%;font-size:14px">');
      weekRows.forEach(function (r) {
        var s = r.shift, td = 'padding:8px 10px 8px 0;border-top:1px solid #d8dee4;vertical-align:top';
        // 2.38.0 (R-51, decision 1085): a thin stripe in the school's colour; the crosstown game has one of each (two 2 px cells, no blends in email)
        var cc = stripes ? coverColor(M, s.event, pcol) : null, st = function (c) { return '<td bgcolor="' + c + '" style="width:2px;padding:0;border-top:1px solid #d8dee4;background:' + c + '"></td>'; };
        H.push('<tr>' + (cc ? st(cc.a) + st(cc.b || cc.a) + '<td style="width:8px;padding:0;border-top:1px solid #d8dee4"></td>' : '') + '<td style="' + td + ';white-space:nowrap"><b>' + htmlEsc(d(s.date)) + '</b><br><span style="color:#57606a">' + htmlEsc(times(s)) + '</span></td>' +
          '<td style="' + td + '">' + a(s.label, 'shift:' + s.key, true) + (s.event.venue ? '<br><span style="color:#57606a">' + htmlEsc(s.event.venue) + '</span>' : '') + '</td>' +
          '<td style="' + td + '">' + [r.crew].concat(r.also).map(function (t) { return tagH(t[0], t[1]); }).join('') + '</td></tr>');
        T.push('- ' + d(s.date) + ' · ' + times(s) + ' · ' + s.label + (s.event.venue ? ' · ' + s.event.venue : '') + ' · ' + [r.crew].concat(r.also).map(function (t) { return t[0]; }).join(' · '));
      });
      H.push('</table>');
    }
    if (P.week && remLine) { H.push('<p style="margin:10px 0 0">' + a(remLine, 'reminder') + '</p>'); T.push(remLine); }
    // 2.58.0 (R-82, 1648): the kit pickups in the email's week, both schools (what the AV teachers' email says); 1649: a school with no AV teacher
    var pk = P.pickups ? pickupRows(M, wk.from, wk.to) : [];
    if (pk.length) {
      h3('Kit pickups · ' + range);
      H.push('<ul style="margin:0;padding-left:20px">' + pk.map(function (r) { return '<li style="margin:2px 0">' + htmlEsc(d(r.pickup) + ' · ' + schoolShort(M, r.school) + ' · ' + (r.student ? nm(r.student) : r.who) + ' · ' + r.game + ' · ' + r.kit) + '</li>'; }).join('') + '</ul>');
      pk.forEach(function (r) { T.push('- ' + d(r.pickup) + ' · ' + schoolShort(M, r.school) + ' · ' + (r.student ? nm(r.student) : r.who) + ' · ' + r.game + ' · ' + r.kit); });
      var pkNo = []; pk.forEach(function (r) { if (r.school && pkNo.indexOf(r.school) < 0 && !pickupTeachers(M, r.school).length) pkNo.push(r.school); });
      var pkLine = pickupOptions(M.settings).on && pkNo.length ? 'No AV teacher on file at ' + pkNo.join(' or ') + ' (People › Contacts › Hiring staff), so ' + (pkNo.length === 1 ? 'that school gets' : 'those schools get') + ' no pickup email.' : '';
      if (pkLine) { H.push('<p style="margin:6px 0 0">' + a(pkLine, 'pickup') + '</p>'); T.push(pkLine); }
    }
    if (P.next) {
      h3('Next week · ' + d(nextWk.from) + ' – ' + d(nextWk.to));
      if (nextShifts.length) { H.push('<ul style="margin:0;padding-left:20px">' + nextShifts.map(function (s) { return '<li style="margin:2px 0">' + htmlEsc(d(s.date) + ' · ' + times(s) + ' · ') + a(s.label, 'shift:' + s.key) + '</li>'; }).join('') + '</ul>'); nextShifts.forEach(function (s) { T.push('- ' + d(s.date) + ' · ' + times(s) + ' · ' + s.label); }); }
      else { H.push('<p style="margin:0;color:#57606a">No shifts.</p>'); T.push('No shifts.'); }
    }
    if (fair) {
      h3('Fairness · ' + (fair.by === 'year' ? 'school year ' + M.year : fmtMonth(fair.month)));
      var ft = !fair.avg ? 'No hours yet ' + (fair.by === 'year' ? 'this school year.' : 'this month.') : 'Team average ' + fmtHours(fair.avg) + '. ' + (fair.low.length ? fairBelow(fair.pct) + ' of it: ' + fair.low.join(', ').replace(/\.$/, '') + '.' : 'Nobody is far below average.');  // QA: "Lily I.." 
      H.push('<p style="margin:0">' + htmlEsc(ft) + '</p>'); T.push(ft);
      if (fair.plow.length) {  // 2.42.0 (R-30, 1234): picked for well under the team's share of the shifts they said yes to
        var pt = 'Picked rate under 3/4 of the team’s ' + Math.round(fair.team * 100) + '%: ' + fair.plow.join(', ') + '.';
        H.push('<p style="margin:6px 0 0">' + htmlEsc(pt) + '</p>'); T.push(pt);
      }
    }
    // 2.60.0 (R-55, 1688): what the Claude API cost this month, from the AI Log (the server passes it; nothing when there were no calls)
    var am = opts.aiMonth;
    if (am && am.calls) { var aiT = 'Claude this month: ' + plural(am.calls, 'call') + ', ' + aiMoney(am.cost) + (am.failed ? ' (' + am.failed + ' failed)' : '') + '.'; H.push('<p style="margin:16px 0 0;color:#57606a">' + a(aiT, 'ai') + '</p>'); T.push('', aiT); }
    if (clear.length && !quiet) { H.push('<p style="margin:20px 0 0;color:#57606a">All clear: ' + htmlEsc(clear.join(' · ')) + '</p>'); T.push('', 'All clear: ' + clear.join(' · ')); }
    var openU = link('home');
    H.push('<p style="margin:20px 0 0;font-size:13px;color:#57606a">' + (openU ? a('Open the scheduler', 'home') : htmlEsc(NO_APP_LINK_TEXT)) +  // R-145 (D-a)
      ' · Change this email in ' + a('Settings › General › Weekly email', 'weekly') + '</p></div>');
    T.push('', (openU ? 'Open the scheduler: ' + openU : NO_APP_LINK_TEXT), 'Change this email in Settings › General › Weekly email.');
    out.html = H.join(''); out.text = T.join('\n');
    return out;
  }

  /* ------------------------------------------------------------------ automatic availability reminder (2.10.1)
   * A reminder to students, on a schedule you set in Setup › Scheduled emails, to update their availability form (the Crew form since 2.31.0)
   * (Games and Extra Dates) with their most up-to-date availability. Students on Bcc, you in To, school emails
   * (personal ones only if you tick them). The schedule rides on the starter's scheduled run (a weekly trigger on the
   * chosen day and hour); reminderDue decides whether this week is a sending week. */
  var REMINDER_EVERY = [['1w', 'Every week'], ['2w', 'Every 2 weeks'], ['3w', 'Every 3 weeks'], ['4w', 'Every 4 weeks'], ['2m', 'Twice a month (1st and 3rd)'], ['1m', 'Once a month (the first)']];
  var REMINDER_KEYS = ['Student Reminder', 'Student Reminder Every', 'Student Reminder Day', 'Student Reminder Hour', 'Student Reminder Start', 'Student Reminder Who',
    'Student Reminder Personal', 'Student Reminder Only With Shifts', 'Student Reminder Subject', 'Student Reminder Message', 'Student Reminder Weeks Ahead'];
  var REMINDER_SUBJECT = '{program}: please update your availability';
  var REMINDER_MESSAGE = 'Hi {program}!\n\nPlease take a minute to update the availability form with your most up-to-date availability. Answer every date, even if it’s a no, and change your answers any time your plans change.\n\n{forms}\n\nThanks!';
  var REMINDER_ANCHOR = '2026-01-05';  // a Monday: "every N weeks" counts from here unless you pick a start week
  var REMINDER_AHEAD = 42;             // days of upcoming shifts that make a reminder worth sending (2.21.0: Student Reminder Weeks Ahead, decision 615)
  function reminderOptions(S) {
    S = S || {};
    // Typed by hand in the Sheet: the labels ("Every 3 weeks") and any day spelling ("friday", "Fri") work too.
    var every = str(S['Student Reminder Every']).toLowerCase(); REMINDER_EVERY.forEach(function (e) { if (e[1].toLowerCase() === every) every = e[0]; });
    if (!REMINDER_EVERY.some(function (e) { return e[0] === every; })) every = '2w';
    var day = dayIndex(S['Student Reminder Day']);
    var hour = str(S['Student Reminder Hour']) ? num(S['Student Reminder Hour']) : null; hour = hour === null ? 7 : Math.max(5, Math.min(21, Math.round(hour)));
    // A real date (2026-02-30 is not), and only for every 2–4 weeks (a start left from those can't hold up the others).
    var start = str(S['Student Reminder Start']).slice(0, 10); if (!isDate(start) || addDays(start, 0) !== start || ['2w', '3w', '4w'].indexOf(every) < 0) start = '';
    var only = str(S['Student Reminder Only With Shifts']);
    return { on: bool(S['Student Reminder']), every: every, everyLabel: REMINDER_EVERY.filter(function (e) { return e[0] === every; })[0][1], day: day, dayName: WEEKDAY_NAMES[day], hour: hour, start: start,
      who: /^missing$/i.test(str(S['Student Reminder Who'])) ? 'missing' : 'all', personal: bool(S['Student Reminder Personal']), onlyWithShifts: only === '' ? true : bool(only),
      subject: str(S['Student Reminder Subject']) || REMINDER_SUBJECT, message: str(S['Student Reminder Message']) || REMINDER_MESSAGE,
      weeks: num(str(S['Student Reminder Weeks Ahead'])) === null ? REMINDER_AHEAD / 7 : Math.max(1, Math.min(26, Math.round(num(S['Student Reminder Weeks Ahead'])))) };
  }
  function mondayOf(date) { return addDays(date, -((weekday(date) + 6) % 7)); }
  /** Is this date a sending day? Its weekday, and the cadence (every N weeks from the start week, or the 1st/3rd such day of the month). */
  function reminderDue(date, o) {
    date = dayOf(date);
    if ((weekday(date) + 6) % 7 !== o.day) return false;
    // A start date counts from the first chosen weekday on or after it (Start Wed Oct 7, Mondays: first send Mon Oct 12).
    var first = o.start ? addDays(o.start, (o.day - (weekday(o.start) + 6) % 7 + 7) % 7) : '';
    if (first && date < first) return false;
    var dom = +date.slice(8, 10);
    if (o.every === '1m') return dom <= 7;
    if (o.every === '2m') return dom <= 7 || (dom >= 15 && dom <= 21);
    var n = +o.every.charAt(0), weeks = Math.round((dtMin(mondayOf(date) + 'T00:00') - dtMin(mondayOf(first || REMINDER_ANCHOR) + 'T00:00')) / (7 * 1440));
    return ((weeks % n) + n) % n === 0;
  }
  /** The next send at or after now ('YYYY-MM-DDTHH:00'); lastSent = the last scheduled send (a send this hour moves it on). */
  function reminderNext(now, o, lastSent) {
    var today = dayOf(now);
    for (var i = 0; i < 400; i++) {
      var d = addDays(today, i), at = d + 'T' + pad(o.hour) + ':00';
      if (!reminderDue(d, o) || at.slice(0, 13) < str(now).slice(0, 13) || str(lastSent).slice(0, 10) === d) continue;
      return at;
    }
    return '';
  }
  /** The open availability forms (Games, Extra Dates) for this school year, with their links. */
  function reminderForms(M) {
    return studentAvailForms(M);  // 2.31.0: the Crew form first; a form in testing is never sent (decision 939)
  }
  /** Who gets it, why it might not go, and the text. Student keys only: the server turns them into addresses. */
  function reminderPlan(M, o) {
    o = o || reminderOptions(M.settings);
    var today = dayOf(M.now), until = addDays(today, (o.weeks || REMINDER_AHEAD / 7) * 7), forms = reminderForms(M), prog = str(M.settings['Program Name']) || 'PiRaiders';
    // Only shifts students can answer: on a form already (a question, or anyone's answer). A new game not on a form yet doesn't count.
    var asks = {}, anyQ = {}; (M.db['Form Map'] || []).forEach(function (q) { anyQ[str(q['Shift Key'])] = 1; if (forms.some(function (f) { return str(f['Form ID']) === str(q['Form ID']); })) asks[str(q['Shift Key'])] = 1; });
    var onForm = function (sh) { return asks[sh.key] || !anyQ[sh.key] && M.students.some(function (st) { var src = availability(M, st.key, sh.key).source; return src === 'form' || src === 'stale'; }); };  // a coach's override isn't a form
    var ahead = M.shifts.filter(function (s) { return !s.cancelled && !s.event.tentative && s.date <= until && notOver(M, s) && onForm(s); });
    var active = M.students.filter(function (st) { return st.active; });
    var students = (o.who === 'missing' ? active.filter(function (st) { return ahead.some(function (sh) { return availability(M, st.key, sh.key).code === 'R'; }); }) : active).map(function (st) { return st.key; });
    var skip = !forms.length ? (crewFormOf(M.db, M.year) && formState(crewFormOf(M.db, M.year)) === 'testing' ? 'The Crew form is in testing, so students aren’t sent its link (Settings › General › Drive and forms).' : 'There is no open availability form this school year (Settings › General › Drive and forms).') :
      o.onlyWithShifts && !ahead.length ? 'No shifts in the next ' + plural(o.weeks || 6, 'week') + '.' :
      !students.length ? (o.who === 'missing' ? 'Everyone has answered for the next ' + plural(o.weeks || 6, 'week') + '.' : 'No active students.') : '';
    var links = formLinkLines(forms) || '(no open availability form)';
    var fill = function (t) { return str(t).replace(/\{program\}/g, function () { return prog; }).replace(/\{forms\}/g, function () { return links; }).replace(/\n*\{shifts\}\n*/g, '\n\n').replace(/\n{3,}/g, '\n\n').trim(); };  // no $ patterns; {shifts} is for Remind them… by hand (2.22.0)
    var text = fill(o.message);
    if (o.message.indexOf('{forms}') < 0 && forms.length) text += '\n\n' + links;  // the links always go in
    return { students: students, forms: forms.length, shiftsAhead: ahead.length, skip: skip, subject: fill(o.subject).replace(/[\r\n]+/g, ' ').slice(0, 200), text: text.slice(0, 20000) };
  }
