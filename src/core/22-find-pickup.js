/* PiRaiders Core, part 22: Find everywhere (R-81), the AV teachers' pickup email (R-82). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ Find everywhere (2.59.0, R-81, decisions 1657–1668)
   * One rule for every Find box: capitals and accents ignored, several words must all be there, in any order, anywhere in the row (1660). */
  function findFold(v) { var x = str(v).toLowerCase(); try { x = x.normalize('NFD'); } catch (e) { /* old engine */ } return x.replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"'); }  // backlog B-08: curly double quotes match straight ones too
  function findWords(q) { return findFold(q).split(/\s+/).map(function (w) { return w.trim(); }).filter(Boolean); }
  function findMatch(text, q) { var words = Array.isArray(q) ? q : findWords(q), t = findFold(text); return words.every(function (w) { return t.indexOf(w) >= 0; }); }
  /** Where each word sits in the text, for the highlight (1666): [[start, end]] merged, in the text's own letters (folding keeps the length). */
  function findSpans(text, q) {
    var words = Array.isArray(q) ? q : findWords(q), t = findFold(text), out = [];
    if (t.length !== str(text).length) return out;  // a letter that folds to two: no highlight rather than a wrong one
    words.forEach(function (w) { for (var i = t.indexOf(w); i >= 0 && w; i = t.indexOf(w, i + w.length)) out.push([i, i + w.length]); });
    out.sort(function (a, b) { return a[0] - b[0]; });
    var m = []; out.forEach(function (r) { var l = m[m.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push(r.slice()); });
    return m;
  }

  /* ------------------------------------------------------------------ the AV teachers' pickup email (2.58.0, R-82, decisions 1637–)
   * Each week, one email per school to its AV teachers (Home › Contacts › Hiring staff, Role AV teacher): the students who will stop by
   * for a camera kit for an offered independent game in the next 7 days (the pickup day is the equipment form's Camera out days before
   * the game), the game, the kit and the day it's due back, and the kits from that school already late. The hourly run emails them once
   * when a kit goes late (pickupLatePlan). Students by first name + last initial only; never a phone, an address or an ID. */
  var PICKUP_KEYS = ['Pickup Email', 'Pickup Email Day', 'Pickup Email Hour', 'Pickup Email Copy Me', 'Pickup Email Late'];
  /** Independent › Setup › AV teachers' email: off until you turn it on (1644), Monday 7 am (1638), not copied (1645), overdue on (1646). */
  function pickupOptions(S) {
    S = S || {};
    var day = str(S['Pickup Email Day']) ? dayIndex(S['Pickup Email Day']) : 0;
    var hour = str(S['Pickup Email Hour']) ? num(S['Pickup Email Hour']) : null; hour = hour === null ? 7 : Math.max(5, Math.min(21, Math.round(hour)));
    return { on: bool(S['Pickup Email']), day: day, dayName: WEEKDAY_NAMES[day], hour: hour, copy: bool(S['Pickup Email Copy Me']), late: str(S['Pickup Email Late']).toUpperCase() !== 'FALSE' };
  }
  /** 1637: the AV teachers at a school, from Hiring staff (Role AV teacher, an email that looks right, never a student's school email). */
  function pickupTeachers(M, school, bad) {
    var seen = {}, stu = {};
    Object.keys(bad || {}).forEach(function (e) { stu[e] = 1; });  // bug-check: the server's every student and applicant address (school and personal)
    ((M.db && M.db.Students) || []).forEach(function (r) { [r['Student Email'], r['Personal Email']].forEach(function (x) { var e = str(x).toLowerCase().trim(); if (e) stu[e] = 1; }); });  // the server's copy has personal emails too
    return ((M.db && M.db['Hiring Contacts']) || []).filter(function (c) {
      var e = str(c.Email).toLowerCase().trim();
      if (norm(c.Role) !== 'av teacher' || !school || norm(c.School) !== norm(school) || !EMAIL_OK.test(e) || stu[e] || seen[e]) return false;
      seen[e] = 1; return true;
    }).map(function (c) { return { name: str(c.Name), email: str(c.Email).toLowerCase().trim(), room: str(c.Room) }; });
  }
  function pickupGame(ev) { return fmtDate(ev.date) + ' ' + ev.type + (ev.away ? ' vs ' + ev.away : '') + (isTime(ev.start) ? ', ' + fmtTime(ev.start) : ''); }
  /** 1641: the kit on this game's checkout, a kit the student kept from an earlier game, or Any kit. */
  function pickupKit(M, ev, who) {
    var c = (M.equipment || []).filter(function (r) { return r.action === 'Checkout' && r.kit && !r.old && r.games.indexOf(ev.key) >= 0; }).pop();
    if (c) return { kit: c.kit, text: c.kit + ' (checked out ' + fmtDate(str(c.at).slice(0, 10)) + ')', out: true };
    var kept = who ? equipKitsOut(M).filter(function (k) { return k.student === who; })[0] : null;  // bug-check: a kit kept for this game isn't late (pickupLate)
    if (kept) return { kit: kept.kit, text: 'Has ' + kept.kit, kept: true };
    return { kit: '', text: 'Any kit' };
  }
  /** 1639: every pickup from `from` to `to`: offered, held, not cancelled games still to come whose pickup day falls in the range.
   * 1642: the student is who holds the game (a substitute once you confirm them). */
  function pickupRows(M, from, to) {
    var today = dayOf(M.now), out = [];
    M.events.forEach(function (ev) {
      if (!ev.independent || !ev.offered || ev.cancelled || ev.old || !ev.signup || !isDate(ev.date) || ev.date < today) return;
      var h = signupHolder(M, ev.signup); if (!h) return;  // a substitute waiting for your OK: the student before them (whose row has ended) still holds it
      var p = equipOutDue(M, ev.date); if (p < from || p > to) return;
      var k = pickupKit(M, ev, str(h.student));
      out.push({ key: ev.key, school: str(ev.home), pickup: p, date: ev.date, who: signupShort(M, h), student: str(h.student), game: pickupGame(ev), kit: k.text, kept: !!k.kept, due: equipDue(M, ev.date) });
    });
    return out.sort(function (a, b) { return (a.pickup + a.date + a.key).localeCompare(b.pickup + b.date + b.key); });
  }
  /** Kits past their return day, by the school of the game they went out for. key = late:<the checkout's record key>. */
  function pickupLate(M) {
    // bug-check: a kit its student keeps for a game of theirs still to come isn't late: they answered Keep the kit (Keeping Kit Yes) after the checkout
    // B-03 (backlog): the rule is equipKeeps, shared with Independent › Equipment and your "A kit is overdue" alert.
    return equipKitsOut(M).filter(function (k) { return k.late && !equipKeeps(M, k); }).map(function (k) {
      var evs = (k.games || []).map(function (g) { return M.eventByKey[g]; }).filter(Boolean).sort(function (a, b) { return a.date.localeCompare(b.date); }), ev = evs[evs.length - 1] || null, st = M.studentByKey[k.student];
      return { key: 'late:' + k.key, kit: k.kit, school: ev ? str(ev.home) : '', who: st ? weeklyName(st) : 'Someone', game: ev ? pickupGame(ev) : '', due: k.due };
    });
  }
  function pickupLateLine(x) { return x.kit + ' with ' + x.who + (x.game ? ' (' + x.game + ')' : '') + ', due back ' + fmtDate(x.due); }
  /** One school's email (text and html), plain and short. */
  function pickupMail(M, sc, rows, late, o) {
    var prog = str(M.settings['Program Name']) || 'PiRaiders', T = pickupTeachers(M, sc, o.bad), room = T.map(function (t) { return t.room; }).filter(Boolean)[0] || '', short = schoolShort(M, sc);
    var where = room || 'your room', range = fmtDate(o.from) + ' – ' + fmtDate(o.to);
    var subject = (o.test ? '[Test] ' : '') + prog + (o.update ? ': ' + (rows.length === 1 ? 'a new camera kit pickup' : rows.length + ' new camera kit pickups') + ' at ' + short : ': camera kit pickups at ' + short + ', ' + range);
    var intro = o.update ? 'Since this week’s email, ' + (rows.length === 1 ? 'this student signed up and will stop by ' : 'these students signed up and will stop by ') + where + ' to pick up a camera kit. They show you their district ID first.' : rows.length ? 'These students will stop by ' + where + ' this week to pick up a camera kit for an independent game. They show you their district ID first.' : 'No students are picking up a kit from ' + where + ' this week.';
    var T1 = ['Hi,', '', intro, ''];
    rows.forEach(function (r) { T1.push('- ' + fmtDate(r.pickup) + ' · ' + r.who + ' · ' + r.game + ' · ' + r.kit + ' · back by ' + fmtDate(r.due)); });
    if (late.length) { T1.push('', 'Still out past its return day:'); late.forEach(function (x) { T1.push('- ' + pickupLateLine(x)); }); }
    T1.push('', 'Questions? Reply to this email.', prog);
    var td = 'padding:6px 12px 6px 0;border-top:1px solid #d8dee4;vertical-align:top;text-align:left', th = 'padding:6px 12px 6px 0;text-align:left;font-size:13px;color:#57606a';
    var H = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:#1f2328;max-width:680px"><p style="margin:0 0 10px">Hi,</p><p style="margin:0 0 12px">' + htmlEsc(intro) + '</p>' +
      (rows.length ? '<table cellspacing="0" style="border-collapse:collapse;font-size:14px"><tr><th style="' + th + '">Pickup</th><th style="' + th + '">Student</th><th style="' + th + '">Game</th><th style="' + th + '">Kit</th><th style="' + th + '">Back by</th></tr>' +
        rows.map(function (r) { return '<tr><td style="' + td + ';white-space:nowrap"><b>' + htmlEsc(fmtDate(r.pickup)) + '</b></td><td style="' + td + '">' + htmlEsc(r.who) + '</td><td style="' + td + '">' + htmlEsc(r.game) + '</td><td style="' + td + '">' + htmlEsc(r.kit) + '</td><td style="' + td + ';white-space:nowrap">' + htmlEsc(fmtDate(r.due)) + '</td></tr>'; }).join('') + '</table>' : '') +
      (late.length ? '<p style="margin:16px 0 4px"><b>Still out past its return day:</b></p><ul style="margin:0;padding-left:20px">' + late.map(function (x) { return '<li>' + htmlEsc(pickupLateLine(x)) + '</li>'; }).join('') + '</ul>' : '') +
      '<p style="margin:16px 0 0">Questions? Reply to this email.<br>' + htmlEsc(prog) + '</p></div>';
    return { school: sc, short: short, teachers: T, rows: rows, late: late, subject: subject.slice(0, 200), text: T1.join('\n'), html: H, skip: !rows.length && !late.length };
  }
  /** The week's emails. o: { from (default today), test, options }. → { from, to, schools: [mail], missing: [schools with pickups and no AV teacher], count } */
  function pickupPlan(M, o) {
    o = o || {};
    var P = o.options || pickupOptions(M.settings), from = o.from || dayOf(M.now), to = addDays(from, 6), rows = pickupRows(M, from, to), late = P.late ? pickupLate(M) : [];
    var schools = []; rows.concat(late).forEach(function (r) { if (r.school && schools.indexOf(r.school) < 0) schools.push(r.school); });
    var mails = schools.map(function (sc) { return pickupMail(M, sc, rows.filter(function (r) { return r.school === sc; }), late.filter(function (x) { return x.school === sc; }), { from: from, to: to, test: !!o.test, bad: o.bad }); });
    return { from: from, to: to, schools: mails, missing: mails.filter(function (m) { return !m.teachers.length && m.rows.length; }).map(function (m) { return m.school; }), count: rows.length };
  }
  /** 1646: the hourly overdue email to the AV teachers: each late kit once (sent = the keys already sent), not in your alerts' quiet hours.
   * → { send: [{ school, teachers, items, subject, text, html }], held, keys (the record to keep: still late and sent) } */
  function pickupLatePlan(M, sent, o) {
    o = o || {};
    var P = pickupOptions(M.settings), A = alertOptions(M.settings), hour = +str(M.now).slice(11, 13), prog = str(M.settings['Program Name']) || 'PiRaiders';
    sent = Array.isArray(sent) ? sent : [];
    var late = pickupLate(M), still = {}; late.forEach(function (x) { still[x.key] = 1; });
    var keep = sent.filter(function (k) { return still[k]; });
    if (!P.on || !P.late) return { send: [], held: 0, keys: keep };
    var fresh = late.filter(function (x) { return x.school && keep.indexOf(x.key) < 0 && pickupTeachers(M, x.school, o.bad).length; });
    var quiet = A.quietFrom === A.quietTo ? false : A.quietFrom > A.quietTo ? (hour >= A.quietFrom || hour < A.quietTo) : (hour >= A.quietFrom && hour < A.quietTo);
    if (quiet) return { send: [], held: fresh.length, keys: keep };
    var schools = []; fresh.forEach(function (x) { if (schools.indexOf(x.school) < 0) schools.push(x.school); });
    var send = schools.map(function (sc) {
      var items = fresh.filter(function (x) { return x.school === sc; }), T = pickupTeachers(M, sc, o.bad);
      var subject = prog + ': ' + (items.length === 1 ? items[0].kit + ' is overdue' : items.length + ' kits are overdue') + ' (' + schoolShort(M, sc) + ')';
      var lines = items.map(function (x) { return x.kit + ' is overdue: ' + x.who + ' had it' + (x.game ? ' for ' + x.game : '') + '; due back ' + fmtDate(x.due) + '.'; });
      var text = 'Hi,\n\n' + lines.join('\n') + '\n\nIf it’s already back with you, the student hasn’t filled in the return on the equipment form yet. Questions? Reply to this email.\n' + prog;
      var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.45;color:#1f2328;max-width:640px"><p style="margin:0 0 10px">Hi,</p>' + lines.map(function (l) { return '<p style="margin:0 0 8px">' + htmlEsc(l) + '</p>'; }).join('') +
        '<p style="margin:12px 0 0">If it’s already back with you, the student hasn’t filled in the return on the equipment form yet. Questions? Reply to this email.<br>' + htmlEsc(prog) + '</p></div>';
      return { school: sc, teachers: T, items: items, subject: subject.slice(0, 200), text: text, html: html };
    });
    return { send: send, held: 0, keys: keep.concat(fresh.map(function (x) { return x.key; })) };
  }

  /** A pickup as the teachers were told it: the game and who holds it (a new holder is news too). */
  function pickupKey(r) { return 'pk:' + r.key + ':' + (r.student || r.who); }
  /** 1647 (your Change, Nov 5): a pickup that comes up after the week's email (a new sign-up, a confirmed substitute, a moved game) goes to
   * that school's AV teachers the same day, from the hourly run: pickups from today until the day before the next weekly send that they
   * weren't told about (told = the keys the week's email and earlier updates listed), not in your alerts' quiet hours.
   * o: { next: 'YYYY-MM-DD' (the next weekly send), bad }. → { send: [mail], held, keys (told, trimmed to pickups still ahead) } */
  function pickupUpdatePlan(M, told, o) {
    o = o || {};
    var P = pickupOptions(M.settings), A = alertOptions(M.settings), today = dayOf(M.now), hour = +str(M.now).slice(11, 13);
    told = Array.isArray(told) ? told : [];
    var ahead = {}; pickupRows(M, today, addDays(today, 60)).forEach(function (r) { ahead[pickupKey(r)] = 1; });
    var keep = told.filter(function (k) { return ahead[k]; });
    if (!P.on || !isDate(o.next) || o.next <= today) return { send: [], held: 0, keys: keep };
    var fresh = pickupRows(M, today, addDays(o.next, -1)).filter(function (r) { return r.school && keep.indexOf(pickupKey(r)) < 0 && pickupTeachers(M, r.school, o.bad).length; });
    var quiet = A.quietFrom === A.quietTo ? false : A.quietFrom > A.quietTo ? (hour >= A.quietFrom || hour < A.quietTo) : (hour >= A.quietFrom && hour < A.quietTo);
    if (quiet || !fresh.length) return { send: [], held: quiet ? fresh.length : 0, keys: keep };
    var schools = []; fresh.forEach(function (r) { if (schools.indexOf(r.school) < 0) schools.push(r.school); });
    var send = schools.map(function (sc) { return pickupMail(M, sc, fresh.filter(function (r) { return r.school === sc; }), [], { from: today, to: addDays(o.next, -1), update: true, bad: o.bad }); });
    return { send: send, held: 0, keys: keep.concat(fresh.map(pickupKey)) };
  }