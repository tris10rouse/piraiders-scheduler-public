/* PiRaiders Core, part 15: the Crew form and Drive (R-23). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.2 (R-116, 2101, 2104): driveMine, driveSharedWithOthers, importCopyTag, eventFilesExtras. */
  /* ------------------------------------------------------------------ the Crew form and Drive (2.31.0, R-23, decisions 920–945)
   * One Crew form per school year: a section per month (shifts in date order), then the skills check-in. Replaces the
   * Games and Extra Dates forms and the separate check-in. A form in State Testing is read but never sent to students. */
  var CREW_GROUP = 'Crew', AVAIL_GROUPS = ['Crew', 'Games', 'Extra Dates'], CREW_CHECKIN_PAGE = 'Skills check-in';
  /** 2.52.1 (his note, decision 1551): a shift that is over moves to this last page, which the form skips (the check-in submits). */
  var CREW_PAST_PAGE = 'Shifts that are over';
  var CREW_TEXT = {  // the intro says only what the app does: shifts that are over stop being required within the hour (hourly sync)
    intro: 'How this form works',
    introHelp: 'Use your school Google account.\n\nEach month has its own page. For every shift, pick Available or Not Available. The time under each shift is when you work, not when the game starts.\n\nYou can come back and change your answers any time: your earlier answers stay filled in. Shifts that are over come off the form within the hour.\n\nThe last page is the skills check-in.',
    description: 'Tell us which shifts you can work, one month per page, and how ready you feel on each position. Come back and change your answers whenever your plans change.',
    thanks: 'Thanks! Come back and edit your answers any time your plans change.',
    monthHelp: 'Pick Available or Not Available for each shift.',
    pastHelp: 'Students never see this page: the form ends after the skills check-in. Shifts that are over are kept here so their answers stay with them.',
    checkinHelp: 'There are no wrong answers. This helps decide who shadows and learns which position next.'
  };
  /** A form's State as the app reads it: 'closed', 'testing', 'building' or 'linked' (hand-typed, any case). */
  function formState(f) { var s = str(f && f.State).toLowerCase(); return s === 'closed' || s === 'testing' || s === 'building' ? s : 'linked'; }
  /** Availability forms: the Crew form and the older Games and Extra Dates forms. */
  function isAvailForm(group) { return AVAIL_GROUPS.indexOf(str(group)) >= 0; }
  /** A form students may be sent: not Closed, not Testing, with a link (decision 939). */
  function formForStudents(f) { var st = formState(f); return !!f && st !== 'closed' && st !== 'testing' && /^https:\/\/\S+$/.test(str(f['Responder URL'])); }  // bug-check: a hand-typed "testing" counts
  /** The year's Crew form row, or null. */
  function crewFormOf(db, year) { return (db.Forms || []).filter(function (f) { return str(f['School Year']) === str(year) && str(f['Form Group']) === CREW_GROUP && str(f['Form ID']); })[0] || null; }
  /** 2.126.0 (R-133, decision 2959): the year's older forms (Games, Extra Dates, the Skills check-in) that the Crew form replaced: Closed
   * while the year has a Crew form that isn't closed. Crews › Availability › Forms and Settings › Crews › Forms fold them into one line. */
  function formsReplaced(db, year) {
    var crew = crewFormOf(db, year); if (!crew || formState(crew) === 'closed') return [];
    return (db.Forms || []).filter(function (f) { return str(f['School Year']) === str(year) && str(f['Form ID']) && ['Games', 'Extra Dates', 'Skills Check-in'].indexOf(str(f['Form Group'])) >= 0 && formState(f) === 'closed'; });
  }
  /** A shift's question on the Crew form. 2.32.0 (your Change on 944): the old titles, "Fri, Oct 30, 2026 | High vs Princeton | Work: 4:30 – 10:30 PM". */
  function crewQuestion(s) {
    var venue = s.event && s.event.venue ? str(s.event.venue) : '';
    return { title: fmtDate(s.date, { year: true }) + ' | ' + s.label + ' | Work: ' + fmtRange(s.start, s.end), help: 'Work ' + fmtRange(s.start, s.end) + (venue ? ' at ' + venue : '') + '.' };
  }
  function crewMonthTitle(month) { return fmtMonth(month); }
  /** "October 2026" → "2026-10" ('' for any other title). */
  function crewMonthOf(title) {
    var m = /^([A-Za-z]+) (\d{4})$/.exec(str(title).trim()); if (!m) return '';
    var i = MONTH_LONG.map(function (x) { return x.toLowerCase(); }).indexOf(m[1].toLowerCase());
    return i < 0 ? '' : m[2] + '-' + (i < 9 ? '0' : '') + (i + 1);
  }
  /** Where a shift's question goes on the Crew form. layout = the form's items in order, each {kind: 'month', month} |
   * {kind: 'shift', start} | {kind: 'checkin'} | {kind: 'other'}. Returns {header, at}: header = where a new month page
   * goes (-1 when the month has one), at = where the question goes (counted after the header is in). */
  function crewSlot(layout, start) {
    var m = str(start).slice(0, 7), hi = -1, i;
    for (i = 0; i < layout.length; i++) if (layout[i].kind === 'month' && layout[i].month === m) { hi = i; break; }
    if (hi >= 0) {
      var at = hi + 1;
      for (i = hi + 1; i < layout.length && layout[i].kind !== 'month' && layout[i].kind !== 'checkin' && layout[i].kind !== 'past'; i++) {
        if (layout[i].kind === 'shift' && str(layout[i].start) > str(start)) break;
        at = i + 1;
      }
      return { header: -1, at: at };
    }
    var h = layout.length;
    for (i = 0; i < layout.length; i++) if ((layout[i].kind === 'month' && layout[i].month > m) || layout[i].kind === 'checkin' || layout[i].kind === 'past') { h = i; break; }
    return { header: h, at: h + 1 };
  }
  /** The shifts a form build puts on the Crew form, and the Added At each new question keeps: a shift already asked on an
   * older form with the same times keeps that question's date, so answers given there still count (decision 940). */
  function crewWants(M, db, formId) {
    var map = db['Form Map'] || [], mine = {}, before = {};
    map.forEach(function (q) {
      var sk = str(q['Shift Key']);
      if (str(q['Form ID']) === str(formId)) mine[sk] = q; else if (!before[sk] || str(q['Added At']) > str(before[sk]['Added At'])) before[sk] = q;
    });
    return M.activeShifts.filter(function (s) { return isAvailForm(s.form) && !s.event.tentative && s.start && s.end && s.end > M.now; })
      .sort(function (a, b) { return a.start.localeCompare(b.start) || a.key.localeCompare(b.key); })
      .map(function (s) {
        var q = mine[s.key], b = before[s.key], same = b && str(b['Work Start']).slice(0, 16) === s.start && str(b['Work End']).slice(0, 16) === s.end;
        var moved = !!q && (str(q['Work Start']).slice(0, 16) !== s.start || str(q['Work End']).slice(0, 16) !== s.end);
        return { shift: s, q: q || null, moved: moved, words: !!q && !moved && str(q['Question Title']) !== crewQuestion(s).title, keepAdded: !q && same ? str(b['Added At']) : null };
      }).filter(function (x) { return !x.q || x.moved || x.words; });  // 2.32.0: words = only the title changed (a renamed event, or 944's old titles): answers stay
  }
  /* R-133 part 2 (row 16b, decisions 3379–3390): the Crew form as a student sees it. The choices and check-in words are the
   * ones gas/Forms.gs puts on the form (its FORM_CHOICES, FORM_BOTH, CHECKIN_TITLES, CHECKIN_DOUBLES: a gas check keeps them equal). */
  var CREW_CHOICES = ['Available', 'Not Available'], CREW_BOTH = 'Available for both shifts (a double)';
  var CHECKIN_TITLES = { comfort: 'How comfortable are you running each position on your own?', interest: 'Which positions do you want more of?',
    doubles: 'Would you work a double (two shifts in one day, like both WMI shifts, 8 AM–11 PM)?', notes: 'Anything else? Positions you want to shadow, days that are hard, etc.' };
  var CHECKIN_DOUBLE_CHOICES = ['Yes, happy to', 'Ask me first', 'No'];
  /** Position groups the check-in rates: every active role but Training, never an assistant seat (2.53.0, R-79). The server's build uses it too. */
  function checkinGroups(M) {
    return (M.roles || []).filter(function (r) { return r.active && r.group !== 'Training' && !(M.assistOf && M.assistOf[r.group]); }).map(function (r) { return r.group; }).filter(function (g, i, a) { return a.indexOf(g) === i; });
  }
  /** A shift question's choices: a double is offered when the event has two or more shifts that day (as the build makes them). */
  function crewChoices(s) {
    var same = !!s && !!s.event && (s.event.shifts || []).filter(function (x) { return !x.cancelled && x.date === s.date; }).length > 1;
    return same ? [CREW_CHOICES[0], CREW_BOTH, CREW_CHOICES[1]] : CREW_CHOICES.slice();
  }
  /** The pages a student would see on the year's Crew form, in order: How this form works, a page per month (shifts in time order),
   * then the Skills check-in. Drawn from the Form Map when the form is made (its questions word for word; shifts that are over are
   * left out and counted, as students never reach that page), else from what Make would build (crewWants). Per question, for him
   * only: isNew (added in the last 7 days) and retimed (the shift's times changed since students answered). Never a student's details. */
  function crewPicture(M, db, year) {
    year = str(year || M.year);
    var rec = crewFormOf(db, year), made = !!rec, now = str(M.now), weekAgo = addDays(dayOf(now), -7);
    var out = { made: made, testing: made && formState(rec) === 'testing', closed: made && formState(rec) === 'closed', url: made && /^https:\/\//.test(str(rec['Responder URL'])) ? str(rec['Responder URL']) : '',
      title: (str((M.settings || {})['Program Name']) || 'PiRaiders') + ' ' + year + ' Crew form', description: CREW_TEXT.description, over: 0, questions: 0, pages: [] };
    var qs = [];
    if (made) {
      var fid = str(rec['Form ID']), seen = {};
      (db['Form Map'] || []).forEach(function (q) {
        if (str(q['Form ID']) !== fid || seen[str(q['Question ID'])]) return; seen[str(q['Question ID'])] = 1;
        var ws = str(q['Work Start']).slice(0, 16), we = str(q['Work End']).slice(0, 16), s = M.shiftByKey ? M.shiftByKey[str(q['Shift Key'])] : null;
        if (!isDT(ws)) return;
        if (we && we <= now) { out.over++; return; }
        var venue = s && s.event && s.event.venue ? str(s.event.venue) : '';
        qs.push({ key: str(q['Shift Key']), start: ws, title: str(q['Question Title']) || (s ? crewQuestion(s).title : ''), help: 'Work ' + fmtRange(ws, we) + (venue ? ' at ' + venue : '') + '.',
          choices: crewChoices(s), isNew: dayOf(q['Added At']) >= weekAgo && isDT(str(q['Added At']).slice(0, 16)), retimed: !!s && !!s.start && (ws !== s.start || we !== s.end) });
      });
    } else {
      crewWants(M, db, '').forEach(function (w) { var s = w.shift, cq = crewQuestion(s); qs.push({ key: s.key, start: s.start, title: cq.title, help: cq.help, choices: crewChoices(s), isNew: false, retimed: false }); });
    }
    qs.sort(function (a, b) { return a.start.localeCompare(b.start) || a.key.localeCompare(b.key); });
    out.questions = qs.length;
    out.pages.push({ kind: 'intro', title: CREW_TEXT.intro, help: CREW_TEXT.introHelp, questions: [] });
    qs.forEach(function (q) {
      var m = q.start.slice(0, 7), last = out.pages[out.pages.length - 1];
      if (last.kind !== 'month' || last.month !== m) out.pages.push(last = { kind: 'month', month: m, title: crewMonthTitle(m), help: CREW_TEXT.monthHelp, questions: [] });
      last.questions.push(q);
    });
    var groups = checkinGroups(M);
    out.pages.push({ kind: 'checkin', title: CREW_CHECKIN_PAGE, help: CREW_TEXT.checkinHelp, questions: [], groups: groups, items: [
      { kind: 'grid', title: CHECKIN_TITLES.comfort, rows: groups, cols: SELF_COMFORT.slice(), required: true },
      { kind: 'grid', title: CHECKIN_TITLES.interest, rows: groups, cols: SELF_INTEREST.slice(), required: false },
      { kind: 'choice', title: CHECKIN_TITLES.doubles, choices: CHECKIN_DOUBLE_CHOICES.slice(), required: true },
      { kind: 'text', title: CHECKIN_TITLES.notes, required: false }] });
    return out;
  }
  /** The open availability forms students can be sent this year, Crew first (the reminder, Remind them…, the welcome email). */
  function studentAvailForms(M) {
    var order = function (g) { return AVAIL_GROUPS.indexOf(str(g)); };
    return (M.db.Forms || []).filter(function (f) { return str(f['School Year']) === M.year && isAvailForm(f['Form Group']) && formForStudents(f); })
      .sort(function (a, b) { return order(a['Form Group']) - order(b['Form Group']); });
  }
  /* 2.33.0 (R-42): Check the Crew form. The server reads the form (facts); this decides what is wrong and what Fix does.
   * f: { opened, error, items: [{ id, type: 'PAGE_BREAK'|'MULTIPLE_CHOICE'|…, title, choices (B-20: a multiple-choice question the app never recorded) }] in form order, accepting, published, requireLogin, verified,
   *      checkinTitles: [the check-in's question titles], others: [{ id, name, url, responses }] (Crew forms for this year the app doesn't use) }.
   * Returns { ok, problems: [{ code, level: 'bad'|'warn', text, fix: 'fix'|'build'|'trash'|'open'|'', n, ids }], adopt: [{ q: Form Map row }], forget: [Question IDs], questions }. */
  var CREW_CHECK_KEY = 'Crew Form Check: ', CREW_CHECK_TODO = ['open', 'gone', 'stray', 'twice', 'checkin', 'published', 'closed', 'extra'];
  function crewCheckKey(year) { return CREW_CHECK_KEY + str(year); }
  function crewCheck(M, db, rec, f) {
    var out = { ok: true, problems: [], adopt: [], forget: [], questions: 0, year: M.year };
    var add = function (code, level, text, fix, n, ids) { out.problems.push({ code: code, level: level, text: text, fix: fix || '', n: n || 0, ids: ids || [] }); };
    if (!rec) { out.none = true; return out; }
    if (!f || !f.opened) { add('open', 'bad', 'The Crew form can’t be opened (deleted, in the trash, or not yours)' + (f && f.error ? ': ' + f.error : '') + '. On the Forms tab of the Sheet, delete its row, then press Build to make a new one.', ''); out.ok = false; return out; }
    var fid = str(rec['Form ID']), items = f.items || [], byId = {}, today = dayOf(M.now);
    items.forEach(function (it) { byId[str(it.id)] = it; });
    var map = (db['Form Map'] || []).filter(function (q) { return str(q['Form ID']) === fid; }), mapped = {}, perShift = {};
    map.forEach(function (q) { mapped[str(q['Question ID'])] = q; (perShift[str(q['Shift Key'])] = perShift[str(q['Shift Key'])] || []).push(q); });
    out.questions = items.filter(function (it) { return mapped[str(it.id)]; }).length;
    // Questions deleted from the form: those shifts can't be answered. Fix forgets them, so Build asks them again.
    var asked = function (sk) { var s = M.shiftByKey[sk]; return !!s && !s.cancelled && M.activeShifts.indexOf(s) >= 0 && !s.event.tentative && !!s.start && s.end > M.now; };  // QA: a cancelled, past or tentative shift needs no question
    var gone = map.filter(function (q) { return !byId[str(q['Question ID'])] && asked(str(q['Shift Key'])); });
    if (gone.length) out.forget = gone.map(function (q) { return str(q['Question ID']); });
    // Questions on the form the app never recorded (a build that stopped part-way, or one added by hand).
    var checkin = (f.checkinTitles || []).map(norm), wants = crewWants(M, db, fid), byTitle = {}, keep = {};
    wants.forEach(function (w) { if (!w.q) keep[w.shift.key] = w.keepAdded; });  // QA: an adopted question keeps the older form's Added At (decision 940), else blank, so answers already given still count
    M.activeShifts.forEach(function (s) { if (s.start && s.end) byTitle[crewQuestion(s).title] = s; });
    var stray = items.filter(function (it) { return it.type === 'MULTIPLE_CHOICE' && !mapped[str(it.id)] && checkin.indexOf(norm(it.title)) < 0; });
    // B-20: a question deleted and typed again by hand with the same words. Its shift has only deleted questions on this form (same times).
    var loose = function (t) { return norm(t).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/ ?- ?/g, '-').trim(); };
    var fits = function (c) { return Array.isArray(c) && CREW_CHOICES.every(function (x) { return c.indexOf(x) >= 0; }); };
    var twin = {}, was = {};
    gone.forEach(function (q) {
      var sk = str(q['Shift Key']), s = M.shiftByKey[sk];
      if (perShift[sk].some(function (x) { return byId[str(x['Question ID'])]; }) || str(q['Work Start']).slice(0, 16) !== s.start || str(q['Work End']).slice(0, 16) !== s.end) return;
      twin[loose(crewQuestion(s).title)] = s; if (!was[sk] || str(q['Added At']) > str(was[sk]['Added At'])) was[sk] = q;
    });
    var used = {}, retyped = {}, nRe = 0;
    var row = function (it, s, added) { return { 'School Year': M.year, 'Form Group': CREW_GROUP, 'Form ID': fid, 'Question ID': str(it.id), 'Shift Key': s.key, 'Question Title': str(it.title), 'Work Start': s.start, 'Work End': s.end, 'Event Key': s.eventKey, 'Added At': added }; };
    stray.forEach(function (it) {
      var s = byTitle[str(it.title)];
      if (s && !perShift[s.key] && !used[s.key] && s.end > M.now) { used[s.key] = 1; out.adopt.push(row(it, s, keep[s.key] ? keep[s.key] : '')); return; }
      var t = twin[loose(it.title)];
      if (t && !used[t.key] && fits(it.choices)) { used[t.key] = 1; retyped[t.key] = 1; nRe++; out.adopt.push(row(it, t, str(was[t.key]['Added At']))); }
    });
    var left = gone.filter(function (q) { return !retyped[str(q['Shift Key'])]; }).length;
    if (left) add('gone', 'bad', plural(left, 'upcoming shift question') + ' ' + (left === 1 ? 'was' : 'were') + ' deleted from the form, so students can’t answer ' + (left === 1 ? 'that shift' : 'those shifts') + '. Fix asks ' + (left === 1 ? 'it' : 'them') + ' again.', 'fix', left);
    var odd = stray.length - out.adopt.length, nA = out.adopt.length - nRe;
    if (nA) add('stray', 'bad', plural(nA, 'question') + ' on the form ' + (nA === 1 ? 'isn’t' : 'aren’t') + ' recorded in the app (a build that stopped part-way). Fix records ' + (nA === 1 ? 'it' : 'them') + ', so the next build doesn’t ask ' + (nA === 1 ? 'that shift' : 'those shifts') + ' twice.', 'fix', nA, out.adopt.filter(function (q) { return !retyped[q['Shift Key']]; }).map(function (q) { return q['Question ID']; }));
    if (nRe) add('stray', 'bad', plural(nRe, 'question') + ' on the form ' + (nRe === 1 ? 'was' : 'were') + ' deleted and typed again by hand. Fix records the ' + (nRe === 1 ? 'one' : 'ones') + ' you typed, so ' + (nRe === 1 ? 'that shift isn’t' : 'those shifts aren’t') + ' asked twice.', 'fix', nRe, out.adopt.filter(function (q) { return retyped[q['Shift Key']]; }).map(function (q) { return q['Question ID']; }));
    if (odd > 0) add('odd', 'warn', plural(odd, 'question') + ' on the form ' + (odd === 1 ? 'isn’t' : 'aren’t') + ' one of the app’s (added by hand?). The app doesn’t read ' + (odd === 1 ? 'it' : 'them') + '; delete ' + (odd === 1 ? 'it' : 'them') + ' in Google Forms if not needed.', 'open', odd, stray.filter(function (it) { return !out.adopt.some(function (q) { return q['Question ID'] === str(it.id); }); }).map(function (it) { return str(it.id); }));
    // A shift asked twice on this form (both questions still there).
    var twice = Object.keys(perShift).filter(function (k) { return perShift[k].filter(function (q) { return byId[str(q['Question ID'])]; }).length > 1; });
    if (twice.length) add('twice', 'warn', plural(twice.length, 'shift') + ' ' + (twice.length === 1 ? 'is' : 'are') + ' asked twice on the form. Students answer both; the app reads the newest. Delete the older question in Google Forms.', 'open', twice.length);
    // Not yet on the form (new shifts, new times or words): the usual Add new shifts.
    var behind = wants.filter(function (w) { return !w.q || w.moved || w.words; }).filter(function (w) { return !w.q || byId[str(w.q['Question ID'])]; });
    var adoptKeys = {}; out.adopt.forEach(function (q) { adoptKeys[q['Shift Key']] = 1; });
    behind = behind.filter(function (w) { return !adoptKeys[w.shift.key]; });
    if (behind.length) add('behind', 'warn', plural(behind.length, 'upcoming shift') + ' ' + (behind.length === 1 ? 'isn’t' : 'aren’t') + ' on the form yet, or changed since it was built. Build adds or updates ' + (behind.length === 1 ? 'it' : 'them') + '.', 'build', behind.length);
    // The order: each shift under its own month's page, everything before the check-in.
    var page = '', after = false, past = false, wrong = 0, ci = -1;
    items.forEach(function (it, i) {
      if (it.type === 'PAGE_BREAK') { var mo = crewMonthOf(it.title); if (mo) page = mo; else if (str(it.title) === CREW_CHECKIN_PAGE) { after = true; if (ci < 0) ci = i; } else if (str(it.title) === CREW_PAST_PAGE) past = true; return; }
      var q = mapped[str(it.id)];
      if (q && past) { if (str(q['Work End']).slice(0, 16) > M.now) wrong++; return; }  // 2.52.1 (1551): only shifts that are over belong on the hidden last page
      if (q && (after || page !== str(q['Work Start']).slice(0, 7))) wrong++;
    });
    if (wrong) add('order', 'warn', plural(wrong, 'question') + ' ' + (wrong === 1 ? 'is' : 'are') + ' under the wrong month or after the check-in. Build puts ' + (wrong === 1 ? 'it' : 'them') + ' back.', 'build', wrong);
    // The check-in, last, with its questions word for word (the app reads them by title).
    if (ci < 0) add('checkin', 'bad', 'The skills check-in page is missing. Build adds it back at the end.', 'build');
    else {
      var after2 = items.slice(ci + 1).map(function (it) { return norm(it.title); }), miss = (f.checkinTitles || []).filter(function (t) { return after2.indexOf(norm(t)) < 0; });
      if (miss.length) add('checkin', 'bad', 'The check-in page is missing ' + plural(miss.length, 'question') + ' (' + miss.map(function (t) { return '“' + t + '”'; }).join(', ') + '). The app reads them by their exact words: put ' + (miss.length === 1 ? 'it' : 'them') + ' back in Google Forms, word for word.', 'open', miss.length);
    }
    // Settings Google keeps on the form.
    if (f.published === false) add('published', 'bad', 'The form isn’t published, so nobody can open it. Publish it in Google Forms.', 'open');
    if (f.accepting === false && formState(rec) !== 'closed') add('closed', 'bad', 'The form isn’t taking answers (turned off in Google Forms). Turn on Accepting responses there, or students get “This form is no longer accepting responses.”', 'open');
    if (f.requireLogin === false || f.verified === false) add('school', 'warn', 'The form doesn’t ask for a school sign-in. Build sets it to school accounts only again.', 'build');
    // Another Crew form for this year that the app doesn't use (a build stopped before it was recorded).
    (f.others || []).forEach(function (o) {
      var nr = num(o.responses);
      add('extra', 'warn', 'Another Crew form for ' + M.year + ' is in your Drive (“' + str(o.name) + '”) but the app doesn’t use it' + (nr === null || nr < 0 ? ': the app couldn’t count its answers, so open it and check before you delete it.' : nr ? ': it has ' + plural(nr, 'answer') + ', so open it and check before you delete it.' : ', probably from a build that stopped part-way. It has no answers.'),
        nr === 0 ? 'trash' : 'open', 1, [str(o.id)]);
      var p = out.problems[out.problems.length - 1]; p.url = str(o.url);
    });
    out.ok = !out.problems.length;
    return out;
  }
  /** One line for a toast. */
  function crewCheckSummary(res) {
    if (!res || res.none) return 'There is no Crew form for this school year yet.';
    var bad = (res.problems || []).filter(function (p) { return p.level === 'bad'; }).length, warn = (res.problems || []).length - bad;
    return res.ok ? 'Crew form checked: all good (' + plural(res.questions || 0, 'shift question') + ', the check-in last).' : 'Crew form checked: ' + [bad ? plural(bad, 'problem') : '', warn ? plural(warn, 'thing') + ' to look at' : ''].filter(Boolean).join(' and ') + '. See Settings › General › Drive and forms.';
  }
  /** What the hourly check saved: { at, problems: [{ code, level, text, fix }] } or null. */
  function crewCheckSaved(S, year) {
    var v = str(S && S[crewCheckKey(year)]); if (!v) return null;
    try { var o = JSON.parse(v); return o && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(str(o.at)) ? { at: str(o.at).slice(0, 16), problems: Array.isArray(o.p) ? o.p.map(function (p) { return { code: str(p.c), level: str(p.l) === 'bad' ? 'bad' : 'warn', text: str(p.t), fix: str(p.f) }; }) : [] } : null; } catch (e) { return null; }
  }
  /** The value saved in Settings (no ids, links or student names: the texts name events and counts only). */
  function crewCheckValue(res, at) { return JSON.stringify({ at: str(at).slice(0, 16), p: (res.problems || []).map(function (p) { return { c: p.code, l: p.level, t: str(p.text).slice(0, 400), f: p.fix }; }) }); }
  /** Once a day (the hourly sync). A kept result dated later than now (typed by hand) counts as due. The page checks after each build. */
  function crewCheckDue(S, year, now) { var s = crewCheckSaved(S, year), n = str(now).slice(0, 16); return !s || s.at > n || addMin(s.at, 20 * 60) <= n; }
  /* 2.33.0 (R-43): every export has its own folder: <PiRaiders folder> › <school year> › Exports › <kind>. Before the PiRaiders folder
   * exists (or while it's shared): PiRaiders Exports › <school year> › <kind>, beside the workbook (the tidy-up moves it in). */
  var EXPORTS_FOLDER = 'Exports', EXPORTS_LOOSE = 'PiRaiders Exports';
  var EXPORT_FOLDERS = { trips: 'Field trips', boxcast: 'BoxCast', ics: 'Calendar files', hours: 'Hours reports', data: 'Data exports', other: 'Other exports' };
  function exportFolderName(kind) { return EXPORT_FOLDERS[str(kind)] || EXPORT_FOLDERS.other; }
  /** "PiRaiders › 2026-2027 › Exports › Field trips", the words the app shows. main = the PiRaiders folder's name, or '' before it exists. */
  function exportFolderPath(kind, year, main) { return (main ? [main, str(year), EXPORTS_FOLDER] : [EXPORTS_LOOSE, str(year)]).concat([exportFolderName(kind)]).join(' › '); }
  /** "Crew form: https://…" lines. */
  function formLinkLines(forms) { return forms.map(function (f) { return str(f['Form Group']) + ' form: ' + str(f['Responder URL']); }).join('\n'); }

  /* Drive: one PiRaiders folder (decisions 920–927, 941–943). */
  var DRIVE_MAIN_KEY = 'PiRaiders Folder ID', DRIVE_UNDO_KEY = 'Last Drive Move';
  var FORM_NAMES = { Crew: 'Crew form', Games: 'Games availability form', 'Extra Dates': 'Extra Dates availability form', 'Skills Check-in': 'Skills check-in form', 'Hiring Application': 'Hiring application form',
    'Reference Check': 'Reference check form', 'Interview Sign-up': 'Interview sign-up form', 'Offer Reply': 'Offer reply form' };
  /** A Drive file id from a link or an id. */
  function driveFileId(v) {
    var t = str(v), m = /\/d\/([A-Za-z0-9_-]{10,})/.exec(t) || /[?&]id=([A-Za-z0-9_-]{10,})/.exec(t);
    return m ? m[1] : /^[A-Za-z0-9_-]{10,}$/.test(t) ? t : '';
  }
  /** Everything the tidy-up looks after that the Sheet knows about, and where it belongs: year '' = the PiRaiders folder,
   * else that school year's folder. The server adds the workbook and the PiRaiders Updates, Imports and Backups folders. */
  function driveItems(db, S) {
    S = S || settingsMap(db);
    var out = [], seen = {};
    var add = function (id, type, what, year) { id = str(id); if (!id || seen[id] || /^demo-/.test(id)) return; seen[id] = 1; out.push({ id: id, type: type, what: what, year: str(year) }); };
    add(driveFolderId(S['Hiring PCF Folder']), 'folder', 'PCF folder (Settings › Hiring › Offers and new hires)', str(S['Active School Year'])); if (out.length && out[out.length - 1].what.indexOf('PCF folder') === 0) out[out.length - 1].pcf = true;  // the server reads its year from its name (pcfYearOf)  // 2.35.0 (your note on 1020): in its school year's folder
    add(driveFolderId(S['Footage Folder ID']), 'folder', 'Footage folder (Settings › Independent › Sign-up sheet; stays shared with students)', '');
    add(driveFolderId(S['Archive Folder ID']), 'folder', 'Archive folder (Settings › General › Program)', '');
    (db.Forms || []).forEach(function (f) { add(f['Form ID'], 'file', FORM_NAMES[str(f['Form Group'])] || str(f['Form Group']) + ' form', f['School Year']); });
    Object.keys(S).sort().forEach(function (k) {
      var m = /^Equipment Form ID: (\d{4}-\d{4})$/.exec(k); if (m) add(S[k], 'file', 'Equipment form', m[1]);
      m = /^Signup Sheet ID: (\d{4}-\d{4})$/.exec(k); if (m) add(S[k], 'file', 'Independent filming sign-up sheet', m[1]);
    });
    add(S[SPS_KEYS.id], 'file', 'Shared sponsor sheet', '');
    (db['School Years'] || []).forEach(function (y) { add(driveFileId(y['Archive URL']), 'file', 'Archive copy of the workbook', y['School Year']); });
    return out;
  }
  /** The tidy-up's record for Restore (ids and old folders only). */
  function driveUndoRead(S) { try { var r = JSON.parse(str(S[DRIVE_UNDO_KEY]) || 'null'); return r && r.items ? r : null; } catch (e) { return null; } }
  /* 2.81.2 (R-116, decision 2101): your own other Google accounts (Home › Settings › Drive and forms › My other accounts) don't count as sharing. */
  var DRIVE_MINE_KEY = 'My Other Accounts', DRIVE_MOVE_KEY = 'Last Event Files Move';
  /** The addresses in Settings › My Other Accounts, lowercase, one each (commas, spaces, semicolons or lines between them). */
  function driveMine(S) {
    var out = [];
    str((S || {})[DRIVE_MINE_KEY]).split(/[\s,;]+/).forEach(function (a) { a = a.toLowerCase().trim(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a) && out.indexOf(a) < 0) out.push(a); });
    return out;
  }
  /** Is a folder or file shared with someone other than you? access: Drive's sharing access ('PRIVATE' = only the people added);
   * people: the editors' and viewers' addresses; mine: driveMine(S) (and your own address). A link anyone can open always counts. */
  function driveSharedWithOthers(access, people, mine) {
    if (str(access) && str(access).toUpperCase() !== 'PRIVATE') return true;
    var own = (mine || []).map(driveMailKey);
    return (people || []).some(function (p) { var a = driveMailKey(p); return !a || own.indexOf(a) < 0; });  // an address we can't read counts as someone else
  }
  /** R-150: one account, however its address is written. Case never matters; a Gmail address also ignores dots, a +tag and googlemail.com
   * (Gmail delivers all of them to the same account). Every other domain is compared exactly. */
  function driveMailKey(a) {
    a = str(a).toLowerCase().trim();
    var m = /^([^@\s]+)@(gmail\.com|googlemail\.com)$/.exec(a);
    return m ? m[1].split('+')[0].replace(/\./g, '') + '@gmail.com' : a;
  }
  /** 2.81.2 (R-116, 2103): what the importer writes in a copy's description, so a second run finds the copy it made before. */
  var IMPORT_COPY_TAG = 'PiRaiders import: copy of ';
  function importCopyTag(id) { return IMPORT_COPY_TAG + str(id); }
  /** 2.81.2 (R-116, 2104): the extra copies in a game folder. files: [{ id, name, size, created, shortcut }] in one folder; keep: ids the Sheet
   * uses. Same name and same size = the same file made again. Keeps the one the Sheet uses (else the oldest); returns the others. */
  function eventFilesExtras(files, keep) {
    var groups = {}, out = []; keep = keep || [];
    (files || []).forEach(function (f) { if (f.shortcut || !str(f.name)) return; var k = str(f.name) + '|' + (num(f.size) || 0); (groups[k] = groups[k] || []).push(f); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k]; if (g.length < 2) return;
      g.sort(function (a, b) { var ka = keep.indexOf(str(a.id)) >= 0 ? 0 : 1, kb = keep.indexOf(str(b.id)) >= 0 ? 0 : 1; return ka - kb || str(a.created).localeCompare(str(b.created)) || str(a.id).localeCompare(str(b.id)); });
      g.slice(1).forEach(function (f) { if (keep.indexOf(str(f.id)) < 0) out.push(f); });  // a copy the Sheet uses is never an extra
    });
    return out;
  }
  var HIRED = ['Accepted', 'On roster'];
  /** The offer reply form, question by question (Hiring.gs builds it and reads answers back by title). */
  var OFFER_FORM = [
    { key: 'Reply', title: 'Do you accept the PiRaiders position?', type: 'choice', choices: ['Yes, I accept', 'No, I decline'], required: true, branch: { 'No, I decline': 'Before you go' } },
    { page: 'Your details', help: 'The district HR office needs these to set you up as a student worker. Only I see them.' },
    { key: 'Preferred Name', title: 'Preferred first name (if it is different from your legal first name)', type: 'text', required: false },
    { key: 'Phone', title: 'Your cell phone number', type: 'phone', required: true },
    { key: 'District Student ID', title: 'Your district student ID number', type: 'studentId', required: true },
    { key: 'Personal Email', title: 'A personal email I can reach you at over the summer', type: 'email', required: true },
    { page: 'Before you go', help: 'Thank you for letting me know.', submitBefore: true },
    { key: 'Decline Note', title: 'Anything you\'d like to tell me? (optional)', type: 'para', required: false }
  ];
  var PHONE_RE = /^[\d\s().+\-]{7,25}$/, STUDENT_ID_RE = /^[A-Za-z0-9-]{1,20}$/;  // RE2-safe: Google Forms validates with these
  /** A phone number with at least 7 digits (PHONE_RE alone lets "-------" through). */
  function phoneOk(p) { return PHONE_RE.test(str(p)) && str(p).replace(/\D/g, '').length >= 7; }
  /** "9725550123" -> "972-555-0123"; anything else as typed (trimmed). */
  function phoneFmt(p) {
    var t = str(p), d = t.replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    return d.length === 10 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : t;
  }
  /** What the reply form's first answer means. */
  function offerReply(v) { v = str(v); return /^yes/i.test(v) ? 'Accepted' : /^no/i.test(v) ? 'Declined' : ''; }
  /** The offer, reply and onboarding columns of one applicant (the page sees "on file" for phone and ID). */
  function hiringOfferFields(x, a) {
    x.offerSent = str(a['Offer Sent At']); x.replyBy = str(a['Reply By']).slice(0, 10); x.reply = str(a.Reply); x.repliedAt = str(a['Replied At']);
    x.preferred = str(a['Preferred Name']); x.nextSteps = str(a['Next Steps Sent At']); x.hasPhone = !!str(a.Phone); x.hasId = !!str(a['District Student ID']);
    x.letterSent = str(a['Letter Sent At']); x.studentKey = str(a['Student Key']); x.pcfAt = str(a['PCF Filed At']); x.pcfFile = str(a['PCF File']);
    x.hrOnline = str(a['HR Online At']); x.hrInPerson = str(a['HR In Person At']); x.parentSquare = str(a['ParentSquare At']);
    x.hired = HIRED.indexOf(x.stage) >= 0;
    return x;
  }
  /** Offers, the waitlist and the letters, for the Offers tab and the Overview. */
  function hiringOffers(H) {
    var A = H.applicants;
    // The waitlist in the order you'd offer: best score first, then who applied first (#171).
    H.waitlist = A.filter(function (a) { return a.stage === 'Waitlist'; }).sort(function (a, b) {
      var x = a.shown === null ? -1 : a.shown, y = b.shown === null ? -1 : b.shown;
      return y - x || (a.appliedAt || '9').localeCompare(b.appliedAt || '9') || a.key.localeCompare(b.key);
    });
    H.waitlist.forEach(function (a, i) { a.waitPos = i + 1; });
    H.offered = A.filter(function (a) { return ['Offer', 'Accepted', 'Declined', 'On roster'].indexOf(a.stage) >= 0; });
    H.toSend = A.filter(function (a) { return a.stage === 'Offer' && !a.offerSent; });
    H.openOffers = A.filter(function (a) { return a.stage === 'Offer'; });  // sent or not, nobody has answered yet
    H.overdue = H.openOffers.filter(function (a) { return a.replyOverdue; });
    H.declined = A.filter(function (a) { return a.stage === 'Declined'; });
    H.hires = A.filter(function (a) { return a.hired; });
    H.lettersDue = A.filter(function (a) { return a.stage === 'Not selected' && !a.letterSent && !!a.email; });
    H.lettersLocked = H.openOffers.length > 0;  // rejections wait until every offer is answered (#172)
    // Room for one more: suggest the next one on the waitlist (#171). With a hire target, room = fewer offers out
    // and hires than the target.
    var target = H.opt.target, filled = H.openOffers.length + H.hires.length;
    // 2.9.3: without a target, each decline opens one place and each offer made after the first decline fills one
    // (two declines and one replacement offered = room for one more; it used to say none).
    var firstNo = H.declined.map(function (a) { return a.repliedAt || a.stageAt; }).filter(Boolean).sort()[0] || '';
    var refills = A.filter(function (a) { var at = a.offerSent || (a.stage === 'Offer' ? a.stageAt : /from the waitlist/i.test(a.reason) ? a.repliedAt || a.stageAt : '');  /* 2.25.1 bug-check: a waitlist offer with no Offer Sent At, answered by a reply you recorded, counts when they answered */ return (a.stage === 'Offer' || a.hired || a.stage === 'Declined') && at && firstNo && at > firstNo; }).length;
    H.room = target !== null ? Math.max(0, target - filled) : firstNo ? Math.max(0, H.declined.length - refills) : 0;
    H.nextUp = H.waitlist.length && H.room > 0 ? H.waitlist[0] : null;
    return H;
  }
  /** Which not-selected letter a student gets, and its placeholders (#172, #173). 2.22.0 (decision 634): the "apply again" line is
   * Hiring › Setup's own text (opt.applyAgain); blank leaves it out. Only students who aren't seniors next year get it. */
  function letterFor(a, opt) {
    var line = opt && opt.applyAgain !== undefined ? opt.applyAgain : HIRING_APPLY_AGAIN;
    return { text: a && a.interviewed ? 'Not selected (interviewed)' : 'Not selected (not interviewed)',
      applyAgain: a && a.gradeNext && a.gradeNext < 12 && str(line) ? '\n\n' + str(line) : '' };
  }

  /* ---- Q-045 part 1 (Q-027's proposal, his marks Dec 2, 2026): the four-folder Drive layout. PiRaiders holds Current year, Persistent Library,
   * Archives and AppData; folders keep their place and link every year and only Current year's contents are swept into Archives › <year>.
   * Until Settings › Drive Layout says DL_ON (written by Reorganize the Drive folder…'s Move, cleared by its Undo) the app files the old way.
   * Pure: dlHome says where a kind of thing goes; dlPlan turns a listing of today's PiRaiders folder into the moves. A move never renames
   * (the starter finds PiRaiders Updates by name, the app finds PiRaiders Imports and Backups by name, the Engine its Exchange). */
  var DL_KEY = 'Drive Layout', DL_ON = 'Four folders';
  var DL_CUR = 'Current year', DL_LIB = 'Persistent Library', DL_ARCH = 'Archives', DL_APP = 'AppData', DL_TOPS = [DL_CUR, DL_LIB, DL_ARCH, DL_APP];
  var DL_VENUES = ['Stadium', 'Montgomery Center', 'William Center'], DL_VLIB = 'Library', DL_VLIB_SUBS = ['Promos', 'Graphics', 'Slideshows', 'Hype Videos'], DL_DOCS = 'Docs';
  var DL_LIB_SUBS = ['Sponsors', 'Logos', 'Hiring', 'Graphics', 'Equipment', 'Training', 'Templates', 'Retired'];
  var DL_IND = 'Independent', DL_IND_SUBS = ['Drop Off', 'Footage', 'Highlights'], DL_SCHED = 'Scheduling', DL_HIRING = 'Hiring', DL_TANG = 'Tang Drop Off';
  /** Is the four-folder layout in use? (Settings › Drive Layout; in SET_OWN: the app writes it.) */
  function dlOn(S) { return str((S || {})[DL_KEY]) === DL_ON; }
  /** Every folder the layout has, top down (Mockup 2), each as a path of names inside PiRaiders. */
  function dlSkeleton() {
    var out = [], add = function (p) { out.push(p); };
    DL_TOPS.forEach(function (t) { add([t]); });
    DL_VENUES.forEach(function (v) { add([DL_CUR, v]); add([DL_CUR, v, DL_VLIB]); DL_VLIB_SUBS.forEach(function (s) { add([DL_CUR, v, DL_VLIB, s]); }); add([DL_CUR, v, DL_DOCS]); });
    add([DL_CUR, DL_SCHED]); add([DL_CUR, DL_HIRING]); add([DL_CUR, DL_IND]); DL_IND_SUBS.forEach(function (s) { add([DL_CUR, DL_IND, s]); }); add([DL_CUR, DL_TANG]);
    DL_LIB_SUBS.forEach(function (s) { add([DL_LIB, s]); });
    return out;
  }
  var DL_KINDS = {
    sheet: [DL_APP], imports: [DL_APP], backups: [DL_APP], exchange: [DL_APP], updates: [DL_APP], bugs: [DL_APP], 'data-exports': [DL_APP],
    logos: [DL_LIB], training: [DL_LIB], templates: [DL_LIB], sponsors: [DL_LIB], inventory: [DL_LIB, 'Equipment'], 'inventory-form': [DL_LIB, 'Equipment'],
    scheduling: [DL_CUR, DL_SCHED], exports: [DL_CUR, DL_SCHED], hiring: [DL_CUR, DL_HIRING], pcf: [DL_CUR, DL_HIRING], flyer: [DL_CUR, DL_HIRING],
    independent: [DL_CUR, DL_IND], signups: [DL_CUR, DL_IND], 'equipment-form': [DL_CUR, DL_IND], agreements: [DL_CUR, DL_IND],
    drop: [DL_CUR, DL_IND], footage: [DL_CUR, DL_IND], highlights: [DL_CUR, DL_IND], tang: [DL_CUR], 'year-loose': [DL_CUR],
    'hiring-library': [DL_LIB]  // Q-052: the folder that holds Persistent Library › Hiring (the flyer template)
  };
  /** Where a kind of thing goes: the path (inside PiRaiders) of the folder it sits in. o: { group (a form's Form Group), sub (an export's kind,
   * a venue's Library part or 'Docs'), venue, year (the thing's school year), active (Active School Year) }. A Current year thing of an older
   * school year goes to the same place under Archives › <year>. Returns null for a kind the layout doesn't know. */
  function dlHome(kind, o) {
    o = o || {}; kind = str(kind);
    var p;
    if (kind === 'form') p = HIRING_FORM_GROUPS.indexOf(str(o.group)) >= 0 ? [DL_CUR, DL_HIRING] : [DL_CUR, DL_SCHED];
    else if (kind === 'export') p = str(o.sub) === 'data' ? [DL_APP, EXPORT_FOLDERS.data] : [DL_CUR, DL_SCHED, exportFolderName(o.sub)];
    else if (kind === 'venue') { var v = DL_VENUES.indexOf(str(o.venue)) >= 0 ? str(o.venue) : DL_VENUES[0]; p = str(o.sub) === DL_DOCS ? [DL_CUR, v, DL_DOCS] : [DL_CUR, v, DL_VLIB, DL_VLIB_SUBS.indexOf(str(o.sub)) >= 0 ? str(o.sub) : DL_VLIB_SUBS[0]]; }
    else if (kind === 'retired' || kind === 'archive') { var yr = str(o.year || o.active); if (!/^\d{4}-\d{4}$/.test(yr)) return null; p = kind === 'retired' ? [DL_LIB, 'Retired', yr] : [DL_ARCH, yr]; }  // bug-check: never a blank folder name
    else if (dlHas(DL_KINDS, kind)) p = DL_KINDS[kind].slice();
    else return null;
    return p[0] === DL_CUR && dlOlder(o.year, o.active) ? [DL_ARCH, str(o.year)].concat(p.slice(1)) : p;
  }
  /** Is school year a before school year b ("2025-2026" < "2026-2027")? */
  /** bug-check: a name like "constructor" is not a kind (own keys only). */
  function dlHas(map, k) { return Object.prototype.hasOwnProperty.call(map, k); }
  function dlOlder(a, b) { return /^\d{4}-\d{4}$/.test(str(a)) && /^\d{4}-\d{4}$/.test(str(b)) && str(a) < str(b); }
  /** The words the app shows for a path: "PiRaiders › Current year › Scheduling". */
  function dlWhere(path, main) { return [str(main) || 'PiRaiders'].concat((path || []).map(str)).join(' › '); }
  /** Q-046 (his row 3, Dec 2): may a file be retired? path = the folder names from inside PiRaiders down to its folder. Anywhere in Persistent
   * Library but Retired (a retired file is retired already); never Current year, Archives or AppData. */
  function dlRetirable(path) { path = (path || []).map(str); return path[0] === DL_LIB && path[1] !== 'Retired'; }
  /** Q-046: is a file (by its folder path) in Persistent Library › Retired? Undo moves only such a file back. */
  function dlRetired(path) { path = (path || []).map(str); return path[0] === DL_LIB && path[1] === 'Retired'; }
  // Folders the app made at the top of PiRaiders (or inside a year folder) and where each goes; anything else of his is left alone at the top.
  var DL_TOP_NAMES = { 'PiRaiders Imports': 'imports', 'PiRaiders Backups': 'backups', 'PiRaiders Broadcast Exchange': 'exchange', 'PiRaiders Updates': 'updates', 'Bug reports': 'bugs',
    Logos: 'logos', Training: 'training', Inventory: 'inventory', 'Independent agreements': 'agreements', 'Independent agreements (private)': 'agreements', 'Tang Drop Off': 'tang', Hiring: 'library-merge' };  // bug-check: PiRaiders › Hiring holds the flyer template (flyerFolder_ with no year): Persistent Library › Hiring
  var DL_YEAR_NAMES = { 'Drop Off': 'drop', Footage: 'footage', Highlights: 'highlights', Hiring: 'hiring-merge', 'Independent agreements': 'agreements', 'Independent agreements (private)': 'agreements' };
  // Part 1c (the venue folders) plans these; until then Reorganize leaves them where they are.
  function dlLater() { return [EVENT_FILES_FOLDER, EVENT_FILES_FOLDER + ' (private)', MEDIA_FOLDER_NAME, NEXT_GAME_FOLDER, 'Quick Edits']; }  // a function: those names are set in later parts
  /** The one-time Reorganize the Drive folder… plan (Q-045; his row 5: the list first, then Move, then Undo). Changes nothing.
   * scan (the server's listing): { items: [{ id, name, type ('file' | 'folder'), parent (its folder's id), path (folder names from inside
   * PiRaiders down to its folder: [] at the top, ['2026-2027'] inside the year folder, ['2026-2027', 'Exports'] one deeper) }] }.
   * o: { active (Active School Year), workbook (the Sheet's id), known: { id: { kind, group, year } } (what the Sheet links: forms, the
   * sign-up sheet, the PCF folder…) }.
   * Returns { make: [paths], moves: [{ id, name, type, from, to, why }], stays: [{ id, name, from, why }], later: [{ id, name, from }],
   * emptied: [{ id, name, from }] } — to = the folder path it goes into (a folder of the same name there takes its contents).
   * A folder that moves into a skeleton place IS that folder (bug-check: this year's Drop Off, shared with students, moves to
   * Current year › Independent › Drop Off whole; the skeleton never makes an empty twin there for it to be poured into), so make
   * leaves out every path a folder move fills. An item the server lists as shared keeps shared: true on its move. */
  function dlPlan(scan, o) {
    o = o || {}; scan = scan || {};
    var active = /^\d{4}-\d{4}$/.test(str(o.active)) ? str(o.active) : '', known = o.known || {}, items = scan.items || [], seen = {};
    var out = { make: dlSkeleton(), moves: [], stays: [], later: [], emptied: [], asks: [] };
    // Q-051: with the model (o.M), this year's Media, Event files and Quick Edits are planned into the venue folders (dlMediaPlan); without it they wait in later.
    var M = o.M || null, mediaTops = [EVENT_FILES_FOLDER, EVENT_FILES_FOLDER + ' (private)', MEDIA_FOLDER_NAME, MEDIA_MINE], mediaItems = [];
    var isMediaTop = function (name, folder) { return !!(M && active && folder && mediaTops.indexOf(name) >= 0); };
    var from = function (it) { return dlWhere(it.path || []); };
    var move = function (it, to, why) { var m = { id: str(it.id), name: str(it.name), type: it.type === 'folder' ? 'folder' : 'file', from: from(it), to: to, why: why }; if (it.shared) m.shared = true; out.moves.push(m); };
    var stay = function (it, why) { out.stays.push({ id: str(it.id), name: str(it.name), from: from(it), why: why }); };
    var byKnown = function (it) {
      var k = dlHas(known, str(it.id)) ? known[str(it.id)] : null; if (!k) return false;
      var to = dlHome(k.kind, { group: k.group, sub: k.sub, year: k.year, active: active }); if (!to) return false;
      move(it, to, k.what || 'the app’s ' + str(k.kind)); return true;
    };
    var hiringTo = function (year) { var h = dlHome('hiring', { year: year, active: active }); return h.slice(0, -1); };  // a Hiring folder merges into Current year › Hiring
    items.forEach(function (it) {
      if (!it || !str(it.id) || seen[str(it.id)]) return;  // bug-check: an item listed twice moves once
      seen[str(it.id)] = 1;
      var path = (it.path || []).map(str), name = str(it.name), folder = it.type === 'folder';
      if (M && active && path.length >= 2 && path[0] === active && mediaTops.indexOf(path[1]) >= 0) { mediaItems.push(it); return; }
      if (M && active && path.length === 1 && path[0] === MEDIA_MINE) { move(it, [DL_CUR, DL_VENUES[0], DL_VLIB, 'Promos'], 'Quick Edits’ poster was for promos at the stadium'); return; }
      if (path.length <= 1 && (!path.length || path[0] === active) && isMediaTop(name, folder) && (path.length || name === MEDIA_MINE)) { out.emptied.push({ id: str(it.id), name: name, from: from(it) }); return; }
      if (!path.length) {  // the top of PiRaiders
        if (folder && DL_TOPS.indexOf(name) >= 0) return;  // already the new layout
        if (str(it.id) === str(o.workbook)) { move(it, [DL_APP], 'the Sheet (you open the app, not the Sheet)'); return; }
        if (byKnown(it)) return;
        if (folder && /^\d{4}-\d{4}$/.test(name)) {
          if (!active) { stay(it, 'no school year is set in Settings, so year folders stay'); return; }
          if (name === active) { out.emptied.push({ id: str(it.id), name: name, from: from(it) }); return; }  // its contents are planned one by one below
          if (dlOlder(name, active)) { move(it, [DL_ARCH], 'an older school year'); return; }
          stay(it, 'next school year’s folder: it stays until that year starts'); return;
        }
        var k = folder && dlHas(DL_TOP_NAMES, name) ? DL_TOP_NAMES[name] : '';
        if (k === 'library-merge') { move(it, [DL_LIB], 'the app’s Hiring folder (the flyer template)'); return; }
        if (folder && dlLater().indexOf(name) >= 0) { out.later.push({ id: str(it.id), name: name, from: from(it) }); return; }  // bug-check: PiRaiders › Next game is the app's
        if (k) { move(it, dlHome(k, { active: active }), 'the app’s ' + name + ' folder'); return; }
        stay(it, 'yours: it stays at the top of PiRaiders'); return;
      }
      if (path.length === 1 && path[0] === active) {  // inside this year's folder
        if (dlLater().indexOf(name) >= 0) { out.later.push({ id: str(it.id), name: name, from: from(it) }); return; }
        if (byKnown(it)) return;
        if (folder && name === EXPORTS_FOLDER) { out.emptied.push({ id: str(it.id), name: name, from: from(it) }); return; }
        var y = folder && dlHas(DL_YEAR_NAMES, name) ? DL_YEAR_NAMES[name] : '';
        if (y === 'hiring-merge') { move(it, hiringTo(active), 'this year’s Hiring folder'); return; }
        if (y) { move(it, dlHome(y, { active: active }), 'this year’s ' + name + ' folder'); return; }
        move(it, dlHome('year-loose', { active: active }), 'in ' + active + ': it stays with this school year'); return;
      }
      if (path.length === 2 && path[0] === active && path[1] === EXPORTS_FOLDER) {  // this year's Exports › <kind>
        if (byKnown(it)) return;
        var kind = Object.keys(EXPORT_FOLDERS).filter(function (x) { return EXPORT_FOLDERS[x] === name; })[0];
        if (folder && kind) { move(it, dlHome('export', { sub: kind, active: active }).slice(0, -1), 'this year’s ' + name); return; }
        move(it, dlHome('exports', { active: active }), 'this year’s exports'); return;
      }
    });
    if (M && mediaItems.length) {
      var rowsOf = {}; ((M.db && M.db['Event Files']) || []).forEach(function (r) { var id = str(r['Drive ID']); if (id) (rowsOf[id] = rowsOf[id] || []).push(r); });
      dlMediaPlan(M, mediaItems, rowsOf, active, out);
    }
    var filled = {}; out.moves.forEach(function (m) { if (m.type === 'folder') filled[m.to.concat([m.name]).join('\n')] = 1; });
    out.make = out.make.filter(function (p) { return !filled[p.join('\n')]; });
    return out;
  }

  /* ---- Q-052 (Q-045 part 1d): the server files into the layout, and Reorganize the Drive folder… moves today's folder into it. */
  var DL_MOVE_KEY = 'Drive Layout Move';
  /** What the Sheet links, for Reorganize's plan (dlPlan's o.known): { Drive id: { kind, group, year, what } }. Forms by their Form Group and
   * school year, each year's equipment form and sign-up sheet, the QR report form, the PCF folder and each year's archive copy of the workbook. */
  function dlKnown(db, S) {
    db = db || {}; S = S || settingsMap(db);
    var out = {}, add = function (id, k) { id = str(id); if (id && !/^demo-/.test(id) && !dlHas(out, id)) out[id] = k; };
    var active = str(S['Active School Year']);
    (db.Forms || []).forEach(function (f) { add(f['Form ID'], { kind: 'form', group: str(f['Form Group']), year: str(f['School Year']), what: FORM_NAMES[str(f['Form Group'])] || str(f['Form Group']) + ' form' }); });
    Object.keys(S).sort().forEach(function (k) {
      var m = /^Equipment Form ID: (\d{4}-\d{4})$/.exec(k); if (m) add(S[k], { kind: 'equipment-form', year: m[1], what: 'the equipment form' });
      m = /^Signup Sheet ID: (\d{4}-\d{4})$/.exec(k); if (m) add(S[k], { kind: 'signups', year: m[1], what: 'the sign-up sheet' });
    });
    add(S[SPS_KEYS.id], { kind: 'sponsors', what: 'the shared sponsor sheet' });
    add(S['Gear Report Form ID'], { kind: 'inventory-form', what: 'the QR report form' });
    add(driveFolderId(S['Hiring PCF Folder']), { kind: 'pcf', year: active, what: 'the PCF folder' });
    (db['School Years'] || []).forEach(function (y) { if (/^\d{4}-\d{4}$/.test(str(y['School Year']))) add(driveFileId(y['Archive URL']), { kind: 'archive', year: str(y['School Year']), what: 'the workbook’s ' + str(y['School Year']) + ' archive copy' }); });
    return out;
  }
  /** Reorganize's summary (Settings › Drive Layout Move): { at, file (the record file's Drive id: every move with its old folder and name, read
   * back by Undo), count (how many things Undo puts back), finished (the time Move finished) } or null. The record itself is a file because a
   * Sheet cell holds at most 50,000 characters. */
  function dlMoveRead(S) {
    try { var r = JSON.parse(str((S || {})[DL_MOVE_KEY]) || 'null'); return r && typeof r === 'object' && !Array.isArray(r) && str(r.file) ? r : null; } catch (e) { return null; }
  }
  /** The Settings line for Reorganize: { on, at, finished, started, count }. */
  function dlState(S) {
    var r = dlMoveRead(S);
    return { on: dlOn(S), at: r ? str(r.at) : '', finished: r ? str(r.finished) : '', started: !!r, count: r ? Math.max(0, Number(r.count) || 0) : 0 };
  }

  /* ---- Q-047 (Q-027 part 3; his rows 4, 6, 7, 8): Start the next school year's Archive last year line. Current year's contents go into
   * Archives › <year> at the same place; the Current year folders themselves never move (their links stay). Settings › Archive Sweep: <year>
   * holds the summary (dlMoveRead's shape: the record file holds every move, read back by Undo). */
  var DL_SWEEP_KEY = 'Archive Sweep';
  /** The day after which a file is summer work for next year (his row 6): Settings › Last Day of Classes: <year>, else the year's Last Day. */
  function dlSweepCutoff(S, db, year) {
    var d = str((S || {})['Last Day of Classes: ' + year]).slice(0, 10);
    if (isDate(d)) return d;
    var y = ((db || {})['School Years'] || []).filter(function (r) { return str(r['School Year']) === str(year); })[0];
    return y && isDate(str(y['Last Day']).slice(0, 10)) ? str(y['Last Day']).slice(0, 10) : '';
  }
  /** The sweep's plan. Changes nothing. scan: { items: [{ id, name, type, path (folder names from inside PiRaiders: ['Current year', …]),
   * created (YYYY-MM-DD), shared (a folder with its own sharing) }] }, every item under Current year. o: { year (the year being archived),
   * cutoff (dlSweepCutoff), keep: { id: why } (next year's forms and sheets, files copied in an earlier sweep) }.
   * The layout's folders and a shared folder stay (their links: students' Drop Off school folders) and only what is in them moves; any other folder
   * moves whole, unless something in it stays. Tang Drop Off sweeps into its own Archive (the Hype videos line), so it is left alone here.
   * Returns { moves: [{ id, name, type, from, to }], stays: [{ id, name, from, why }], files, folders } (files and folders count what goes,
   * inside moved folders too); to is the folder path the item goes into. */
  function dlSweepPlan(scan, o) {
    o = o || {}; scan = scan || {};
    var year = str(o.year), cut = isDate(str(o.cutoff)) ? str(o.cutoff) : '', keep = o.keep || {}, items = scan.items || [];
    var out = { moves: [], stays: [], files: 0, folders: 0 };
    if (!/^\d{4}-\d{4}$/.test(year)) return out;
    // bug-check: Drive allows two folders of one name side by side, so an item's folder is its parent's id ('i:' key); only an item the listing
    // gives no parent is placed by its names ('p:' key). '\u0001' joins names (a name may hold a line break).
    var J = function (p) { return p.map(str).join('\u0001'); }, skel = {}, kids = {}, seen = {};
    dlSkeleton().forEach(function (p) { if (p[0] === DL_CUR) skel[J(p)] = 1; });
    var under = function (it, path) { return path.length === 1 ? 'R' : str(it.parent) ? 'i:' + str(it.parent) : 'p:' + J(path); };
    items.forEach(function (it) {
      if (!it || !str(it.id) || seen[str(it.id)]) return; seen[str(it.id)] = 1;
      var path = (it.path || []).map(str); if (path[0] !== DL_CUR || path[1] === DL_TANG) return;
      var k = under(it, path); (kids[k] = kids[k] || []).push(it);
    });
    /** What is in a folder: by its id, and by its names for items listed with no parent. */
    var inside = function (it, full) { return (it ? kids['i:' + str(it.id)] || [] : []).concat(kids[full.length === 1 ? 'R' : 'p:' + J(full)] || []); };
    var late = function (it) { return !!(cut && /^\d{4}-\d{2}-\d{2}/.test(str(it.created)) && str(it.created).slice(0, 10) > cut); };
    var whyStay = function (it) {
      if (dlHas(keep, str(it.id))) return str(keep[str(it.id)]) || 'it belongs to next school year';
      return late(it) ? 'added ' + fmtDate(str(it.created).slice(0, 10), { weekday: false, year: true }) + ', after the last day of school: summer work stays' : '';
    };
    // Does anything in this folder (any depth) stay? Then the folder is opened and judged item by item.
    var holds = {}, holdsStay = function (f, full) {
      var k = str(f.id); if (dlHas(holds, k)) return holds[k];
      holds[k] = false;
      holds[k] = inside(f, full).some(function (it) { return whyStay(it) || (it.type === 'folder' && (it.shared || holdsStay(it, full.concat([str(it.name)])))); });
      return holds[k];
    };
    var counted = {}, count = function (f, full) { if (counted[str(f.id)]) return; counted[str(f.id)] = 1; inside(f, full).forEach(function (it) { if (it.type === 'folder') { out.folders++; count(it, full.concat([str(it.name)])); } else out.files++; }); };
    var done = {}, walk = function (f, path, inShared) {  // f: the folder's item (null when the listing left it out); inShared: a folder inside a shared one shares it too (students' school folders in Drop Off)
      var here = inside(f, path), listed = {};
      here.forEach(function (it) { if (it.type === 'folder') listed[str(it.name)] = 1; });
      Object.keys(skel).forEach(function (k) { var p = k.split('\u0001'); if (p.length === path.length + 1 && J(p.slice(0, -1)) === J(path) && !listed[p[p.length - 1]]) walk(null, p, inShared); });  // a layout folder the listing left out
      here.forEach(function (it) {
        if (done[str(it.id)]) return; done[str(it.id)] = 1;  // bug-check: each item once, however it was reached
        var name = str(it.name), full = path.concat([name]), folder = it.type === 'folder', why = whyStay(it);
        if (folder && (skel[J(full)] || it.shared || inShared || (!why && holdsStay(it, full)))) { walk(it, full, inShared || !!it.shared); return; }
        if (why) { out.stays.push({ id: str(it.id), name: name, from: dlWhere(path), why: why }); return; }
        out.moves.push({ id: str(it.id), name: name, type: folder ? 'folder' : 'file', from: dlWhere(path), to: [DL_ARCH, year].concat(path.slice(1)) });
        if (folder) { out.folders++; count(it, full); } else out.files++;
      });
    };
    walk(null, [DL_CUR]);
    return out;
  }
  /** A year's sweep summary (Settings › Archive Sweep: <year>): dlMoveRead's { at, file, count, finished } plus { moved, copied, left }, or null. */
  function dlSweepRead(S, year) { var o = {}; o[DL_MOVE_KEY] = (S || {})[DL_SWEEP_KEY + ': ' + str(year)]; return dlMoveRead(o); }
  /** The newest year with a sweep summary, for Settings › Backup and move: { year, rec } or null. */
  function dlSweepLast(S) {
    var ys = Object.keys(S || {}).map(function (k) { var m = /^Archive Sweep: (\d{4}-\d{4})$/.exec(k); return m && dlSweepRead(S, m[1]) ? m[1] : ''; }).filter(Boolean).sort();
    return ys.length ? { year: ys[ys.length - 1], rec: dlSweepRead(S, ys[ys.length - 1]) } : null;
  }
  /** The line's words: "Archive last year: 1,240 files, 38 folders". */
  function dlSweepWords(n) {
    n = n || {};
    var f = Math.max(0, Number(n.files) || 0), d = Math.max(0, Number(n.folders) || 0), fmtNum = function (v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
    return 'Archive last year: ' + (f || d ? fmtNum(f) + (f === 1 ? ' file' : ' files') + (d ? ', ' + fmtNum(d) + (d === 1 ? ' folder' : ' folders') : '') + (n.more ? ' or more' : '') : 'nothing to move');
  }

  /* ---- Q-051 (Q-045 part 1c): Event files and Media into the venue folders. Game folders go away (his words: no game folders): an event's run of
   * show, scripts and docs go to <venue> › Docs (the game date in the file name), its graphics to <venue> › Library › Graphics, slides to <venue> ›
   * Library › Slideshows › <deck>; a sponsor's ads to Persistent Library › Sponsors › <sponsor>; Quick Edits' poster to Stadium › Library › Promos.
   * Arena Playback serves two buildings: an event's Venue says which; with no event the app asks (never a guess). */
  var DL_SLIDES = 'Slideshows', DL_SPONSORS = 'Sponsors';
  /** The venue folder an event plays in: its Venue names Montgomery Center or William Center; else a stadium event (mediaVenue) is Stadium; an
   * arena event with no such Venue is '' (asked). */
  function dlVenueOf(ev) {
    if (!ev) return '';
    var v = norm(str(ev.venue));
    if (/montgomery/.test(v)) return DL_VENUES[1];
    if (/william/.test(v)) return DL_VENUES[2];
    return mediaVenue(ev) === MEDIA_VENUES[0] ? DL_VENUES[0] : '';
  }
  /** An old media-folder place (what mediaAttachHome and mediaHomeFor answer: [venue, sub, …], [Scripts and Docs, game] or [Quick Edits]) → its
   * folder in the four-folder layout, or null when the venue isn't known (the caller files the old way, or Reorganize asks). ev: the event it is
   * for, or null. o: { deck (slides: the deck's name), year, active } — a thing of an older school year goes under Archives › <year>. A venue's
   * 'Slideshows' is understood too (slides to pictures). */
  function dlFromMedia(path, ev, o) {
    path = (path || []).map(str); o = o || {};
    var head = path[0] || '', sub = path[1] || '', v = dlVenueOf(ev), p = null;
    if (head === MEDIA_MINE) p = [DL_CUR, DL_VENUES[0], DL_VLIB, 'Promos'];
    else if (head === MEDIA_DOCS) p = v ? [DL_CUR, v, DL_DOCS] : null;
    else if (MEDIA_VENUES.indexOf(head) >= 0) {
      if (sub === 'Ads') p = path[2] ? [DL_LIB, DL_SPONSORS, mediaSafeName(path[2])] : null;  // a loose ad naming no sponsor is asked
      else {
        if (!v && head === MEDIA_VENUES[0] && !ev) v = DL_VENUES[0];  // Stadium Playback with no event: the stadium (it has one building)
        if (!v && head === MEDIA_VENUES[0] && ev && mediaVenue(ev) === MEDIA_VENUES[0]) v = DL_VENUES[0];
        if (v && (sub === 'Promos' || sub === 'Hype Videos')) p = [DL_CUR, v, DL_VLIB, sub];
        else if (v && sub === 'Events') p = [DL_CUR, v, DL_VLIB, 'Graphics'];
        else if (v && sub === DL_SLIDES) p = [DL_CUR, v, DL_VLIB, DL_SLIDES].concat(str(o.deck) ? [slideFolderName(o.deck)] : []);
      }
    }
    if (!p) return null;
    return p[0] === DL_CUR && dlOlder(o.year, o.active) ? [DL_ARCH, str(o.year)].concat(p.slice(1)) : p;
  }
  /** Does a file name carry the game's date? A Docs file without it gets "<date> " in front on Reorganize. */
  function dlDocName(name, ev) { var d = str(ev && ev.date); name = str(name); return !isDate(d) || name.indexOf(d) >= 0 ? name : d + ' ' + name; }
  /** The choices when Reorganize isn't sure where a file goes (mediaChoices' style): Leave it, each active sponsor, each venue's Promos and
   * Hype Videos, each event's Graphics and Docs. */
  function dlChoices(M) {
    var out = [{ label: 'Leave it where it is', to: null }];
    ((M && M.sponsors) || []).filter(function (sp) { return sp.active && sp.kind === 'Sponsor'; }).forEach(function (sp) { var to = [DL_LIB, DL_SPONSORS, mediaSafeName(sp.name)]; out.push({ label: to.join(' › '), to: to }); });
    DL_VENUES.forEach(function (v) { ['Promos', 'Hype Videos', 'Graphics'].forEach(function (s) { var to = [DL_CUR, v, DL_VLIB, s]; out.push({ label: to.join(' › '), to: to }); }); });
    DL_VENUES.forEach(function (v) { var to = [DL_CUR, v, DL_DOCS]; out.push({ label: to.join(' › '), to: to }); });
    return out;
  }
  var DL_DOC_MIME = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml|application\/vnd\.google-apps\.document|text\/)/;
  var DL_DECK_MIME = /^(application\/vnd\.google-apps\.presentation|application\/vnd\.openxmlformats-officedocument\.presentationml|application\/vnd\.ms-powerpoint)/;
  /** Where one file of an event goes (it sat in the event's game folder): the old media rule first (a sponsor's ad, a hype video, a script),
   * then by type: a document → Docs, a slide deck → Slideshows, anything else → Graphics. null: the venue isn't known. */
  function dlEventFile(M, it, ev, rows) {
    rows = rows || [];
    var kind = rows.length ? fileKind(rows[0].Kind) : '', made = rows.some(function (r) { return str(r.Notes).indexOf(ROS_MADE_NOTE) === 0; });
    var v = dlVenueOf(ev); if (!v) return null;
    if (made || kind === 'Script' || kind === 'Run of show' || kind === 'Rundown' || (!kind && DL_DOC_MIME.test(str(it.mime)))) return [DL_CUR, v, DL_DOCS];
    var home = mediaHomeFor(M, { name: it.name, path: [], rows: rows });
    if (home && home[1] === 'Ads') return [DL_LIB, DL_SPONSORS, home[2]];
    if (home && home[1] === 'Hype Videos') return [DL_CUR, v, DL_VLIB, 'Hype Videos'];
    if (DL_DECK_MIME.test(str(it.mime)) || /\.(pptx?|ppsx?|odp)$/i.test(str(it.name))) return [DL_CUR, v, DL_VLIB, DL_SLIDES];
    return [DL_CUR, v, DL_VLIB, 'Graphics'];
  }
  /** Reorganize's plan for this year's Media and Event files (dlPlan calls it with o.M, the model). items: the scan's items under
   * [active, 'Media' | 'Event files' | 'Event files (private)']; rowsOf: { Drive id: [Event Files rows] }. Adds to out.moves (with rename when a
   * Docs file gets the game date), out.emptied (folders that are left empty: the game folders, Media and its venue folders) and out.asks. */
  function dlMediaPlan(M, items, rowsOf, active, out) {
    var skip = {}, evOf = {}, byId = {};
    items.forEach(function (it) { byId[str(it.id)] = it; });
    var from = function (it) { return dlWhere(it.path || []); };
    var mv = function (it, to, why, ev) {
      var m = { id: str(it.id), name: str(it.name), type: it.type === 'folder' ? 'folder' : 'file', from: from(it), to: to, why: why };
      if (m.type === 'file' && to[to.length - 1] === DL_DOCS && ev) { var nn = dlDocName(m.name, ev); if (nn !== m.name) m.rename = nn; }
      if (it.shared) m.shared = true; out.moves.push(m);
      if (m.type === 'folder') skip[m.id] = 1;
    };
    var empty = function (it) { out.emptied.push({ id: str(it.id), name: str(it.name), from: from(it) }); };
    var ask = function (it, why) { out.asks.push({ id: str(it.id), name: str(it.name), type: it.type === 'folder' ? 'folder' : 'file', from: from(it), why: why, choices: dlChoices(M) }); if (it.type === 'folder') skip[str(it.id)] = 1; };
    var rowEv = function (id) { var evs = []; (rowsOf[str(id)] || []).forEach(function (r) { var e = M.eventByKey[str(r['Event Key'])]; if (e && evs.indexOf(e) < 0) evs.push(e); }); return evs.length === 1 ? evs[0] : null; };
    var byMedia = function (it, path, ev, why) {  // the old rule's answer, turned into the layout's place
      var home = mediaHomeFor(M, { name: it.name, path: path, rows: rowsOf[str(it.id)] || [] });
      var e = ev || rowEv(it.id) || (home && home[0] === MEDIA_DOCS && home[1] ? mediaEventPool(M).filter(function (x) { return gameFolderName(x) === home[1]; })[0] : null) || null;
      if (!home && path.length >= 2 && (path[1] === 'Promos' || path[1] === 'Hype Videos')) home = path.slice(0, 2);  // already in its place in the old layout
      var to = home ? dlFromMedia(home, e, {}) : null;
      // bug-check: with no event and no venue folder of its own, mediaHomeFor's Stadium is only its default: a venue place is asked, never guessed
      if (to && !e && to[0] === DL_CUR && MEDIA_VENUES.indexOf(str(path[0])) < 0) to = null;
      if (to) mv(it, to, why || 'its place in the new layout', e); else ask(it, 'the app isn’t sure where it goes');
    };
    // Shallow first, so a folder that moves or is asked whole takes what's inside it.
    items.slice().sort(function (a, b) { return (a.path || []).length - (b.path || []).length; }).forEach(function (it) {
      var id = str(it.id), path = (it.path || []).map(str), name = str(it.name), folder = it.type === 'folder';
      if (dlHas(skip, str(it.parent))) { skip[id] = 1; return; }
      var top = path[1], r = path.slice(2);
      var ev = dlHas(evOf, str(it.parent)) ? evOf[str(it.parent)] : null;  // bug-check: own keys only ("constructor")
      if (top === MEDIA_FOLDER_NAME) {
        if (!r.length) {
          if (folder && (MEDIA_VENUES.indexOf(name) >= 0 || name === MEDIA_DOCS || name === MEDIA_MINE)) { empty(it); return; }
          if (folder) { var fe = mediaFolderEvent(M, name); if (fe && dlVenueOf(fe)) { evOf[id] = fe; empty(it); return; } ask(it, 'a folder of yours in Media'); return; }
          byMedia(it, [], null); return;
        }
        if (r[0] === MEDIA_MINE) { if (r.length === 1) mv(it, [DL_CUR, DL_VENUES[0], DL_VLIB, 'Promos'], 'Quick Edits’ poster was for promos at the stadium'); return; }
        if (r[0] === MEDIA_DOCS) {
          if (r.length === 1 && folder) { var de = mediaFolderEvent(M, name); if (de && dlVenueOf(de)) { evOf[id] = de; empty(it); return; } ask(it, 'a Scripts and Docs folder for no one event'); return; }
          var dev = ev || rowEv(id);
          if (folder) { var dv = dlVenueOf(dev); if (dv) mv(it, [DL_CUR, dv, DL_DOCS], 'a folder of ' + dev.name + ' docs'); else ask(it, 'which venue isn’t known'); return; }
          if (dlVenueOf(dev)) mv(it, [DL_CUR, dlVenueOf(dev), DL_DOCS], 'a doc for ' + dev.name, dev); else ask(it, 'a doc for no one event');
          return;
        }
        if (ev && r[0] !== MEDIA_DOCS) { var to = folder ? [DL_CUR, dlVenueOf(ev), DL_VLIB, /slides$/i.test(name) ? DL_SLIDES : 'Graphics'] : dlEventFile(M, it, ev, rowsOf[id]); if (to) mv(it, to, 'on ' + ev.name, ev); else ask(it, 'which venue isn’t known'); return; }  // in an event's folder
        if (MEDIA_VENUES.indexOf(r[0]) < 0) return;  // inside a folder of his that was asked (skipped above)
        if (r.length === 1) {  // directly inside a venue
          if (folder && MEDIA_SUBS.indexOf(name) >= 0) { empty(it); return; }
          if (folder) { var ve = mediaFolderEvent(M, name); if (ve && dlVenueOf(ve)) { evOf[id] = ve; empty(it); return; } ask(it, 'a folder for no one event'); return; }
          byMedia(it, r, null); return;
        }
        if (r[1] === 'Ads' && r.length === 2) {
          if (folder) { mv(it, [DL_LIB, DL_SPONSORS], 'a sponsor’s ads'); return; }
          byMedia(it, r, null); return;
        }
        if ((r[1] === 'Promos' || r[1] === 'Hype Videos') && r.length === 2) {
          var pv = r[0] === MEDIA_VENUES[0] ? DL_VENUES[0] : dlVenueOf(rowEv(id));
          if (pv) mv(it, [DL_CUR, pv, DL_VLIB, r[1]], 'this year’s ' + r[1].toLowerCase()); else ask(it, 'Arena Playback serves two buildings and no event says which');
          return;
        }
        if (r[1] === 'Events' && r.length === 2) {
          if (folder) { var ge = mediaFolderEvent(M, name); if (ge && dlVenueOf(ge)) { evOf[id] = ge; empty(it); return; } ask(it, ge ? 'Arena Playback serves two buildings and the event’s Venue doesn’t say which' : 'a folder for no one event'); return; }
          byMedia(it, r, null); return;
        }
        return;
      }
      if (top === MEDIA_MINE) { if (!r.length) mv(it, [DL_CUR, DL_VENUES[0], DL_VLIB, 'Promos'], 'Quick Edits’ poster was for promos at the stadium'); return; }
      // Event files (and Event files (private)): a game folder per event, Media for files on several games.
      if (!r.length) {
        if (folder && name === MEDIA_FOLDER) { empty(it); evOf[id] = null; return; }
        if (folder) { var gf = mediaFolderEvent(M, name); if (gf && dlVenueOf(gf)) { evOf[id] = gf; empty(it); return; } ask(it, gf ? 'Arena Playback serves two buildings and the event’s Venue doesn’t say which' : 'a game folder for no event this year'); return; }
        byMedia(it, [], null); return;
      }
      if (r.length === 1 && r[0] === MEDIA_FOLDER) { if (folder) { ask(it, 'a folder in Event files › Media'); return; } byMedia(it, [], null, 'a file on several games'); return; }
      if (ev && r.length === 1) {
        var t = folder ? [DL_CUR, dlVenueOf(ev), DL_VLIB, /slides$/i.test(name) ? DL_SLIDES : 'Graphics'] : dlEventFile(M, it, ev, rowsOf[id]);
        if (t) mv(it, t, 'on ' + ev.name, ev); else ask(it, 'which venue isn’t known');
      }
    });
  }
