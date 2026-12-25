/* PiRaiders Core, part 21: email alerts (R-83). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ 2.57.0 (R-83, decisions 1603–1622): email alerts for what can't wait.
   * Pure: alertsDue lists what is urgent now (from the To-do items, so an alert and its To-do line never disagree); alertPlan drops what was
   * sent, what is switched off and what falls in the quiet hours, and words the one email. The hourly run (gas/Alerts.gs) sends it. */
  var ALERT_KEEP = 150;  // the record keeps the newest 150 plus anything still due (a Sheet cell holds 50,000 characters); the page lists 50
  var ALERT_MAX = 40;  // one email lists at most 40; the rest go in the next hour's (bug-check: a big first batch)
  /** The sent record, trimmed: every key still due stays (or it would go again), then the newest others up to ALERT_KEEP. */
  function alertsTrim(rec, due) {
    var live = {}; (due || []).forEach(function (a) { live[typeof a === 'string' ? a : a.key] = 1; });
    var nLive = rec.filter(function (r) { return live[r.k]; }).length, drop = rec.length - nLive - Math.max(0, ALERT_KEEP - nLive);
    return rec.filter(function (r) { if (live[r.k] || drop <= 0) return true; drop--; return false; });
  }
  var ALERT_GO_RE = /^[a-z]+(:[A-Za-z0-9-]{1,40})?$/;  // the app's ?go= rule (appPage_ in Code.gs)
  var ALERT_KEY = 'Email Alerts', ALERT_SET_KEY = 'Email Alert Settings', ALERT_SENT_KEY = 'Email Alerts Sent';
  // [id, label, what sets it off, how-soon unit ('days' before, 'hour' of the day, '' = at once), default]
  var ALERT_KINDS = [
    ['nosign', 'Nobody has this game', 'an offered independent game with no sign-up', 'days', 3],
    ['sub', 'A substitute isn’t confirmed', 'a substitute waiting for your OK', 'days', 1],
    ['calchange', 'The calendar moved or cancelled a game', 'the calendar links found a moved or cancelled game; or a game someone signed up for moved', '', 0],
    ['seats', 'A crew shift is short', 'a crew shift with open seats', 'days', 2],
    ['uncovered', 'Taken off after posting, no cover', 'a student came off a shift you posted and the seat is still open', 'days', 3],
    ['kitlate', 'A kit is overdue', 'a kit isn’t back by its return day', '', 0],
    ['offload', 'Footage not offloaded', 'no offload 48 hours after a game, or its footage folder is empty a day after', '', 0],
    ['trip', 'A field trip form isn’t filed', 'a shift’s field trip request is still To do', 'days', 7],
    ['crewform', 'The Crew form has a problem', 'the daily Crew form check found something students would hit', '', 0],
    ['update', 'An update didn’t install', 'an automatic update tried and failed', '', 0],
    ['room', 'Tomorrow’s interview has no room', 'a booked interview tomorrow whose room isn’t confirmed', 'hour', 15],
    ['district', 'The district calendar changed', 'the district calendar check found changed dates', '', 0],
    ['board', 'Not loaded on the display', 'an event with display work that isn’t marked loaded yet', 'days', 1],  // 2.67.0 (R-88, 1872)
    ['standings', 'District winners to enter', 'the week’s district games are over and one still has no winner on Standings', 'hour', 9]
  ];
  /** Home › Settings › Email alerts: { on, off: {id: true}, n: {id: number}, quietFrom, quietTo }. Blank = all on, the defaults, 9 PM–6 AM. */
  function alertOptions(S) {
    S = S || {}; var j = {}; try { j = JSON.parse(str(S[ALERT_SET_KEY]) || '{}') || {}; } catch (e) { j = {}; }
    var off = {}, n = {}, clampH = function (v, d) { v = num(v); return v === null ? d : Math.max(0, Math.min(23, Math.round(v))); };
    (Array.isArray(j.off) ? j.off : []).forEach(function (id) { off[str(id)] = true; });
    ALERT_KINDS.forEach(function (k) { var v = j.n && typeof j.n === 'object' ? num(j.n[k[0]]) : null; n[k[0]] = k[3] === 'days' ? (v === null ? k[4] : Math.max(0, Math.min(30, Math.round(v)))) : k[3] === 'hour' ? clampH(v, k[4]) : 0; });
    return { on: str(S[ALERT_KEY]).toUpperCase() !== 'FALSE', off: off, n: n, quietFrom: clampH(j.quietFrom, 21), quietTo: clampH(j.quietTo, 6) };
  }
  /** The value to save for the settings (only what differs from the defaults). */
  function alertSettingsValue(o) {
    var out = {}, off = Object.keys(o.off || {}).filter(function (k) { return o.off[k]; }), n = {};
    if (off.length) out.off = off.sort();
    ALERT_KINDS.forEach(function (k) { if (k[3] && o.n && o.n[k[0]] !== undefined && +o.n[k[0]] !== k[4]) n[k[0]] = +o.n[k[0]]; });
    if (Object.keys(n).length) out.n = n;
    if (o.quietFrom !== undefined && +o.quietFrom !== 21) out.quietFrom = +o.quietFrom;
    if (o.quietTo !== undefined && +o.quietTo !== 6) out.quietTo = +o.quietTo;
    return Object.keys(out).length ? JSON.stringify(out) : '';
  }
  /** What was sent: [{ k, at, t }] newest last (Settings › Email Alerts Sent, this workbook's own). */
  function alertsSent(S) { var v = []; try { v = JSON.parse(str((S || {})[ALERT_SENT_KEY]) || '[]'); } catch (e) { v = []; } return Array.isArray(v) ? v.filter(function (x) { return x && x.k; }) : []; }
  /** Everything urgent right now, before the switches, the record and the quiet hours. opts: the todoItems options (HM for interviews)
   * plus facts: { update: { error, at, version } } from the server. → [{ key, kind, title, when, item (To-do item id or ''), place }] */
  function alertsDue(M, opts) {
    opts = opts || {};
    var A = alertOptions(M.settings), today = dayOf(M.now), out = [], db = opts.db || M.db;
    if (M.readOnly) return out;
    var items = opts.items || todoItems(M, opts), open = items.filter(function (x) { return !x.done && !x.superseded; });
    var whenOf = function (n) { return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'; };
    var daysTo = function (d) { return isDate(d) ? Math.round((Date.parse(d) - Date.parse(today)) / 864e5) : 99; };
    var add = function (kind, key, title, when, x, place) { out.push({ key: kind + ':' + key, kind: kind, title: title, when: when, item: x ? x.item : '', place: place || (x ? 'item:' + x.item : 'home') }); };
    open.forEach(function (x) {
      var ev = M.eventByKey[x.key], it = str(x.item);
      if (/^NOSIGN-/.test(it) && ev && daysTo(ev.date) >= 0 && daysTo(ev.date) <= A.n.nosign) {
        var last = M.signups.filter(function (su) { return su.event === ev.key && su.to; }).map(function (su) { return su.to; }).sort().pop() || 'never';
        add('nosign', ev.key + ':' + (last === 'never' ? '0' : last.replace(/\D/g, '').slice(0, 12)), 'Nobody has ' + ev.type + ' ' + fmtDate(ev.date) + (isTime(ev.start) ? ', ' + fmtTime(ev.start) : ''), whenOf(daysTo(ev.date)), x);
      }
      if (/^SUB-/.test(it)) {
        var su = M.signupByKey[x.key], sev = su && M.eventByKey[su.event];
        if (sev && daysTo(sev.date) >= 0 && daysTo(sev.date) <= A.n.sub) add('sub', su.key, 'Confirm the substitute for ' + sev.type + ' ' + fmtDate(sev.date) + ': ' + signupShort(M, su), whenOf(daysTo(sev.date)), x);
      }
      if (/^(CAL|CALI)-/.test(it)) {  // moved or cancelled games only (new ones wait for the To-do)
        var cst = calendarCheckState(M.settings), cc = cst && (/^CALI-/.test(it) ? (cst.ind || null) : cst);
        if (cc && (cc.change || cc.cancel)) add('calchange', it, x.title + ': ' + [cc.change ? plural(cc.change, 'change') : '', cc.cancel ? plural(cc.cancel, 'cancellation') : ''].filter(Boolean).join(', '), 'now', x);
      }
      if (/^TELL-/.test(it)) add('calchange', it, x.title + ' (' + str(x.note) + ')', 'now', x);
      if (/^SEATS-/.test(it)) {
        var sh = M.shiftByKey[x.key];
        if (sh && daysTo(sh.date) >= 0 && daysTo(sh.date) <= A.n.seats) { var c = coverage(M, sh); add('seats', sh.key + ':' + c.open, c.open + ' open on ' + fmtDate(sh.date) + ' ' + sh.label, whenOf(daysTo(sh.date)), x); }
      }
      if (/^EQ-returnLate-/.test(it)) add('kitlate', it, x.title, 'now', x);
      if (/^EQ-(noOffload|footage)-/.test(it)) add('offload', it, x.title, 'now', x);
      if (/^TRIP-/.test(it)) { var ts = M.shiftByKey[x.key] || (M.eventByKey[x.key] ? { date: M.eventByKey[x.key].date } : null); if (ts && daysTo(ts.date) >= 0 && daysTo(ts.date) <= A.n.trip) add('trip', x.key, x.title, whenOf(daysTo(ts.date)), x); }
      if (/^FORMCHK-/.test(it)) add('crewform', it, x.title + (x.note ? ': ' + str(x.note).slice(0, 140) : ''), 'now', x);
      if (/^DIST-/.test(it)) add('district', it, x.title + (x.changes ? ': ' + x.changes : ''), 'now', x);  // R-174: the changes themselves, up to 3
      if (/^STAND-/.test(it) && +str(M.now).slice(11, 13) >= A.n.standings) add('standings', it, x.title, 'now', x, 'standings');  // once a week, the morning after its last game
      if (/^BOARD-/.test(it) && ev && daysTo(ev.date) >= 0 && daysTo(ev.date) <= A.n.board) add('board', ev.key + ':' + ev.date, ev.name + ' isn’t loaded on the ' + (ev.boardKey && M.boardByKey[ev.boardKey] ? M.boardByKey[ev.boardKey].name : 'display') + (x.note ? ' (' + x.note + ')' : ''), whenOf(daysTo(ev.date)), x);  // 2.67.0 (R-88, 1872)
    });
    // 1615: a student taken off a shift you posted, the seat still open, N days before
    M.months.forEach(function (mo) {
      if (lastDayOf(mo) < today) return;
      sinceChanges(M, mo).items.forEach(function (d) {
        var sh = M.shiftByKey[d.shift], uev = sh && sh.event; if (!sh || !d.role || !d.fromKey || d.toKey || !notOver(M, sh) || sh.cancelled || (uev && (uev.old || uev.cancelled)) || daysTo(sh.date) > A.n.uncovered) return;
        if (slotsFor(M, sh)[d.role]) return;
        var who = M.studentByKey[d.fromKey], role = (M.roleByKey[d.role] || {}).name || d.role;
        add('uncovered', sh.key + ':' + d.role + ':' + d.fromKey, role + ' is open on ' + fmtDate(sh.date) + ' ' + sh.label + (who ? ' (' + weeklyName(who) + ' came off after you posted)' : ''), whenOf(daysTo(sh.date)), null, 'shift:' + sh.key);
      });
    });
    // 1620: an update that failed (the server's record)
    var up = opts.facts && opts.facts.update;
    if (up && up.error) add('update', hashText(str(up.error)).slice(0, 10), 'An update didn’t install: ' + str(up.error).slice(0, 160), 'now', null, 'updates');
    // 1621: tomorrow's interview whose room isn't confirmed, from the hour you chose
    var HM = opts.HM;
    if (HM && +str(M.now).slice(11, 13) >= A.n.room) (HM.slots || []).forEach(function (sl) {
      if (sl.status !== 'Booked' || sl.date !== addDays(today, 1) || sl.roomOk) return;
      add('room', sl.key, 'Tomorrow’s interview at ' + fmtTime(sl.start.slice(11, 16)) + (sl.school ? ', ' + sl.school : '') + (sl.where ? ' (' + sl.where + ')' : '') + ' has no confirmed room', 'tomorrow', null, 'invites');
    });
    // A shift short because someone came off after you posted is one alert, not two (the open-seats one waits while it's due).
    var off = {}; out.forEach(function (a) { if (a.kind === 'uncovered') off[a.key.split(':')[1]] = 1; });
    return out.filter(function (a) { return !(a.kind === 'seats' && off[a.key.split(':')[1]]); });
  }
  /** One run: what to send now. → { send: [due], held: n (quiet hours), sent: the record to save, subject, text, html } (send empty = nothing). */
  function alertPlan(M, due, o) {
    o = o || {};
    var A = alertOptions(M.settings), rec = alertsSent(M.settings).concat(o.also || []), seen = {}, hour = +str(M.now).slice(11, 13);
    var most = {};  // 1614: a short crew goes again only when more seats open than the most already sent (bug-check: filling one sent it again)
    rec.forEach(function (r) { seen[r.k] = 1; var m = /^seats:([^:]+):(\d+)$/.exec(r.k); if (m) most[m[1]] = Math.max(most[m[1]] || 0, +m[2]); });
    (due || []).forEach(function (a) { var m = /^seats:([^:]+):(\d+)$/.exec(a.key); if (m && most[m[1]] >= +m[2]) seen[a.key] = 1; });
    var fresh = (due || []).filter(function (a) { return A.on && !A.off[a.kind] && !seen[a.key]; });
    var quiet = A.quietFrom === A.quietTo ? false : A.quietFrom > A.quietTo ? (hour >= A.quietFrom || hour < A.quietTo) : (hour >= A.quietFrom && hour < A.quietTo);
    if (quiet && !o.test) return { send: [], held: fresh.length, sent: rec };
    var all = o.test ? (due || []) : fresh, send = all.slice(0, ALERT_MAX), later = all.length - send.length;
    var at = str(M.now).slice(0, 16), added = o.test ? [] : send.map(function (a) { return { k: a.key, at: at, t: a.title.slice(0, 100) }; }), next = alertsTrim(rec.concat(added), due);
    var prog = str(M.settings['Program Name']) || 'PiRaiders', base = /^https:\/\/\S+$/.test(str(o.appUrl)) ? str(o.appUrl).split('#')[0] : '';
    var link = function (a) { var g = ALERT_GO_RE.test(a.place) ? a.place : 'home'; return base ? base + (base.indexOf('?') >= 0 ? '&' : '?') + 'go=' + encodeURIComponent(g) : ''; };
    var label = function (a) { var k = ALERT_KINDS.filter(function (x) { return x[0] === a.kind; })[0]; return k ? k[1] : a.kind; };
    var subject = (o.test ? '[Test] ' : '') + prog + ' alert: ' + (send.length ? send[0].title + (all.length > 1 ? ' (and ' + (all.length - 1) + ' more)' : '') : 'nothing urgent right now');
    var lines = send.map(function (a) { var u = link(a); return '- ' + label(a) + ': ' + a.title + (a.when && a.when !== 'now' ? ' (' + a.when + ')' : '') + (u ? '\n  ' + u : ''); });
    var text = (o.test ? 'A test of your email alerts (Settings › General › Email alerts). ' + (send.length ? 'These would go out now:' : 'Nothing would go out right now.') + '\n\n' : '') + lines.join('\n') + (later ? '\n\nAnd ' + later + ' more in the next email.' : '') + (base ? '' : '\n\n' + NO_APP_LINK_TEXT) + '\n\nChange your alerts in Settings › General › Email alerts.' + (base ? '\n' + link({ place: 'alerts' }) : '');
    var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:#1f2328;max-width:640px">' + (o.test ? '<p style="color:#57606a">A test of your email alerts. ' + htmlEsc(send.length ? 'These would go out now:' : 'Nothing would go out right now.') + '</p>' : '') +
      '<ul style="margin:0;padding-left:20px">' + send.map(function (a) { var u = link(a); return '<li style="margin:0 0 10px"><b>' + htmlEsc(label(a)) + ':</b> ' + htmlEsc(a.title) + (a.when && a.when !== 'now' ? ' <span style="color:#57606a">(' + htmlEsc(a.when) + ')</span>' : '') + (u ? '<br><a href="' + htmlEsc(u) + '" style="color:#0b57d0">Open it in the app</a>' : '') + '</li>'; }).join('') + '</ul>' + (later ? '<p style="margin:10px 0 0">And ' + later + ' more in the next email.</p>' : '') + (base ? '' : '<p style="margin:14px 0 0">' + htmlEsc(NO_APP_LINK_TEXT) + '</p>') +  // R-145 (D-a): no dead link: say where to open it
      '<p style="margin:20px 0 0;font-size:13px;color:#57606a">' + (base ? '<a href="' + htmlEsc(link({ place: 'alerts' })) + '" style="color:#57606a">Change your alerts</a> in' : 'Change your alerts in') + ' Settings › General › Email alerts.</p></div>';
    return { send: send, held: 0, added: added, sent: next, subject: subject.slice(0, 200), text: text, html: html };
  }
  /** The one-time offer on Home (decision 272): the four football prep tasks for upcoming games that don't have them, and the
   * unfinished prep tasks from the old templates on upcoming events. */
  function todoPrepOffer(M) {
    var today = dayOf(M.now), names = FOOTBALL_PREP.map(function (p) { return norm(p[0]); }), old = OLD_PREP_TEMPLATES.map(norm);
    var rows = (M.db['Prep Tasks'] || []).filter(function (t) { return !str(t['School Year']) || str(t['School Year']) === M.year; });
    var tpl = (M.db['Task Templates'] || []).filter(function (t) { return bool(t.Active) && names.indexOf(norm(t.Task)) >= 0; });
    var events = M.events.filter(function (e) { return !e.cancelled && e.date >= today && tpl.some(function (t) { return str(t['Event Type']) === e.type; }); });
    var add = events.map(function (e) {
      var have = rows.filter(function (t) { return str(t['Event Key']) === e.key; }).map(function (t) { return norm(t.Task); });
      var names = [];
      tpl.forEach(function (t) { if (str(t['Event Type']) === e.type && have.indexOf(norm(t.Task)) < 0 && names.map(norm).indexOf(norm(t.Task)) < 0) names.push(str(t.Task)); });  // a template listed twice is added once
      return { event: e, tasks: names };
    }).filter(function (x) { return x.tasks.length; });
    var remove = rows.filter(function (t) { var ev = M.eventByKey[str(t['Event Key'])]; return ev && !ev.cancelled && ev.date >= today && !bool(t.Done) && old.indexOf(norm(t.Task)) >= 0; }).map(function (t) { return str(t['Task Key']); });
    var addCount = add.reduce(function (n, x) { return n + x.tasks.length; }, 0);
    return { add: add, addCount: addCount, remove: remove, show: !/^done$/i.test(todoOptions(M.settings).prepOffer) && !M.readOnly && (addCount > 0 || remove.length > 0) };
  }
  /** What ticks a hiring step by itself, in plain words (Hiring › Setup › To-do). */
  var HIRING_FACT_TEXT = { flyerMade: 'you make this year’s flyer (Make this year’s flyer)', form: 'the application form is built', fixes: 'no application with a rule problem is waiting for a fix request', slots: 'there are interview times',
    invites: 'someone is invited', refs: 'every booked applicant’s reference requests are sent', scored: 'every interviewed applicant is scored', closed: 'the application form is closed',
    decided: 'someone is set to Offer or Waitlist', offers: 'every offer email is sent', replies: 'every offer is answered', letters: 'every not-selected letter is sent',
    pcf: 'every hire has a PCF on file', roster: 'every hire is on the roster', nextsteps: 'every hire got the next-steps email', parentsquare: 'every hire is on ParentSquare', payschedule: 'next school year’s pay schedule link is in Settings › Hiring › Offers and new hires' };
  var HIRING_DATE_NAMES = { open: ['Applications open', 'Hiring Applications Open'], close: ['Applications close', 'Hiring Applications Close'], interviews: ['Last interview day', 'Hiring Interviews Until'], decisions: ['Decisions by', 'Hiring Decisions By'] };
  /** The hiring steps with their rules, for Hiring › Setup › To-do: [{id, phase, task, rule, setting, autoText, due}]. */
  function hiringSteps(db, H, facts) {
    var list = hiringChecklist(db, H, facts || {}, { all: true }), hid = (H.opt && H.opt.hiddenSteps) || [];
    return HIRING_TASKS.map(function (t) {
      var n = t[3][1], base = HIRING_DATE_NAMES[t[3][0]], row = list.filter(function (x) { return x.id === t[0]; })[0] || {};
      return { id: t[0], phase: t[1], task: row.task || t[2], defaultTask: t[2], rule: (n ? plural(Math.abs(n), 'day') + (n < 0 ? ' before ' : ' after ') : 'On ') + base[0], setting: base[1],
        ruleDue: addDays(H.dates[t[3][0]], n), due: row.due || '', moved: !!row.due && row.due !== addDays(H.dates[t[3][0]], n), autoText: t[4] ? HIRING_FACT_TEXT[t[4]] || '' : '', key: row.key || '', done: !!row.done, hidden: hid.indexOf(t[0]) >= 0 };
    });
  }
