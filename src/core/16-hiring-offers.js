/* PiRaiders Core, part 16: hiring texts, offers, onboarding, Add to roster, the PCF CSV, the welcome email, repeat applicants. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- 2.22.0 (R-28 part 2): the hiring texts and choices around the fifteen emails (decisions 628–637) */
  var HIRING_APPLY_AGAIN = 'I hope you\'ll apply again next year. Applications open in the spring.';
  var HIRING_FORM_INTRO = 'PiRaiders is a team of paid student workers ({pay} an hour) who run the video boards at Wylie Stadium and the William and Montgomery Centers. ' +
    'No experience needed. Open to students going into 10th, 11th or 12th grade in {hiringFor}. Applications close {close}.\n\n' +
    'Sign in with your school Google account. Read every question: applications that skip a rule (references!) can\'t move forward until they\'re fixed.';
  var HIRING_FORM_THANKS = 'Thanks for applying! Keep an eye on your school email. If anything needs fixing, or when it\'s time to pick an interview time, you\'ll hear from me there.';
  var HIRING_INVITE_TITLE = 'PiRaiders interview: {student}';
  var HIRING_INVITE_TEXT = 'PiRaiders {hiringFor} interview with {student}{grade}.\n{time}{note}Booked through the PiRaiders sign-up form.';
  var HIRING_HOLD_TITLE = 'PiRaiders interviews: {room}';
  var HIRING_HOLD_TEXT = '{name} will be interviewing PiRaiders applicants in {room} at these times ({slots}). Thank you for sharing the room! Reply to this invite if it doesn\'t work.';
  /** Settings for these texts, the boxes in Hiring › Setup and their defaults. A text setting that is in the Sheet but blank means "blank". */
  var HIRING_TEXT_KEYS = { appIntro: ['Hiring Application Intro', HIRING_FORM_INTRO], appThanks: ['Hiring Application Thanks', HIRING_FORM_THANKS], applyAgain: ['Hiring Apply Again Text', HIRING_APPLY_AGAIN],
    inviteTitle: ['Hiring Invite Title', HIRING_INVITE_TITLE], inviteText: ['Hiring Invite Text', HIRING_INVITE_TEXT], holdTitle: ['Hiring Room Heads-up Title', HIRING_HOLD_TITLE], holdText: ['Hiring Room Heads-up Text', HIRING_HOLD_TEXT] };
  var HIRING_REMINDER_DAYS = [['day', 'The day before'], ['school', 'The school day before'], ['off', 'Off']];
  function hiringOptMore(o, S) {
    var n = function (k, d, lo, hi) { var v = num(S[k]); return v === null ? d : Math.max(lo, Math.min(hi, v)); };
    o.pay = n('Hiring Hourly Pay', 14.25, 0, 999);
    o.autoClose = bool(S['Hiring Auto Close']);
    o.slotLen = Math.round(n('Hiring Slot Length (min)', 30, 5, 240));
    o.slotTime = str(S['Hiring Slot Time']) || 'A lunch';
    o.pickDays = Math.round(n('Hiring Pick Days', 3, 1, 30));
    var rd = str(S['Hiring Reminder Day']).toLowerCase();
    o.reminderDay = rd === 'off' || offWord(rd) ? 'off' : /school/.test(rd) ? 'school' : 'day';
    o.hiddenSteps = str(S['Hiring Steps Hidden']).split(/[,;\s]+/).filter(Boolean);
    var due = str(S['Hiring HR Forms Due']).slice(0, 10); o.hrDue = isDate(due) && addDays(due, 0) === due ? due : '';  // a real date only (not 2027-02-30)
    Object.keys(HIRING_TEXT_KEYS).forEach(function (k) { var e = HIRING_TEXT_KEYS[k], has = Object.prototype.hasOwnProperty.call(S, e[0]);
      o[k] = has && (k === 'applyAgain' || str(S[e[0]])) ? String(S[e[0]]).replace(/\\n/g, '\n') : e[1]; o[k + 'Custom'] = has && o[k] !== e[1]; });
    return o;
  }
  /** "$14.25", "$15". */
  function payText(p) { p = Number(p) || 0; return '$' + (Math.round(p * 100) % 100 ? p.toFixed(2) : String(Math.round(p))); }
  /** The application form's description and thank-you message (628), filled in. Only these change on a form already made, never a question. */
  function hiringFormTexts(H) {
    var v = { pay: payText(H.opt.pay), hiringFor: H.forYear, close: fmtDate(H.dates.close), season: H.forYear };
    return { description: fillText(H.opt.appIntro, v), thanks: fillText(H.opt.appThanks, v) };
  }
  /** The calendar invite you and the student get (635). */
  function inviteText(H, slot, a) {
    var v = { student: a ? a.name : 'applicant', first: a ? a.first : '', grade: a && a.gradeNext ? ' (grade ' + a.gradeNext + ' next year)' : '', hiringFor: H.forYear,
      time: slot.label ? slot.label + '\n' : '', note: slotNote(slot.notes) ? 'Student\'s note: ' + slotNote(slot.notes) + '\n' : '', room: slot.room || slot.pref || '' };
    return { summary: fillText(H.opt.inviteTitle, v).replace(/[\r\n]+/g, ' ').trim() || 'PiRaiders interview', description: fillText(H.opt.inviteText, v) };
  }
  /** The room heads-up to staff (635). It never names a student: only the room, the count and your name. */
  /** 2.25.1 bug-check: what a room heads-up says, so a new title or text in Hiring › Setup updates the ones already sent.
   * Kept in Settings › Room Heads-up Sent: <year> (JSON day|room → hash), written by the calendar sync. */
  function holdHash(H, h) { var t = holdText(H, h); return hashText(t.summary + '|' + t.description); }
  function holdSentKey(year) { return 'Room Heads-up Sent: ' + year; }
  function holdSent(db, year) { var row = (db.Settings || []).filter(function (r) { return str(r.Setting) === holdSentKey(year); })[0]; try { var o = row ? JSON.parse(str(row.Value)) : {}; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function holdText(H, h) {
    var v = { room: h.room, slots: plural(h.slots, 'slot'), name: H.opt.fromName, hiringFor: H.forYear };
    return { summary: fillText(H.opt.holdTitle, v).replace(/[\r\n]+/g, ' ').trim() || 'PiRaiders interviews', description: fillText(H.opt.holdText, v) };
  }
  /** "Pick a time by" for the invite email (631). */
  function hiringPickBy(H) { return addSchoolDays(H.today, H.opt.pickDays, H.off); }
  /** 2.83.1 (Fix now #11, HH-11): the invite's {length}: Hiring › Setup › Times and booking › interview length, in words. */
  function hiringLengthWords(H) { var n = H && H.opt ? num(H.opt.slotLen) : null; return n ? n + ' minutes' : 'a few minutes'; }
  /** "tomorrow", or "on Mon Oct 12" when the interview is further off (the reminder's {day}). */
  function dayWord(today, date) { return !isDate(date) ? 'soon' : date === addDays(today, 1) ? 'tomorrow' : date === today ? 'today' : 'on ' + fmtDate(date); }
  /** The interview day today's reminders are for (632): tomorrow, the next school day, or '' when off. */
  /** 2.25.1 bug-check: is an interview on this date reminded today? The day before, or (school day before) every day up to the next
   * school day, so a slot on a weekend or holiday is reminded on the last school day before it; never on the day itself. */
  function hiringRemindsOn(H, date) { var last = hiringReminderFor(H); return !!(last && isDate(date) && date > H.today && date <= last); }
  /** The booking confirmation's promise of a reminder matches Hiring › Setup (off: left out; school day before: says so). */
  function hiringReminderWords(H, text) {
    var re = /You(?:'|’)ll get a reminder the day before\.\s*/;
    return H.opt.reminderDay === 'off' ? String(text).replace(re, '') : H.opt.reminderDay === 'school' ? String(text).replace(/(You(?:'|’)ll get a reminder) the day before\./, '$1 the school day before.') : String(text);
  }
  function hiringReminderFor(H) { return H.opt.reminderDay === 'off' ? '' : H.opt.reminderDay === 'school' ? addSchoolDays(H.today, 1, H.off) : addDays(H.today, 1); }
  /** Close the application form by itself (629)? Once the close date is over, once a season (opening it again by hand keeps it open). */
  function hiringAutoCloseDue(H, S) {
    return !!(H.opt.autoClose && H.dates.close && H.today > H.dates.close && !str(S['Hiring Form Closed At: ' + H.year]) && !str(S['Hiring Form Auto Closed: ' + H.year]));
  }

  /** The school year an applicant was hired for: Hiring For, or (blank) the year after they applied. */
  function hiredFor(a) { var sy = str(a && a['School Year']); return str(a && a['Hiring For']) || (/^\d{4}-\d{4}$/.test(sy) ? nextYearName(sy) : ''); }
  /* ---- onboarding */
  var ONBOARD_STEPS = [
    ['accepted', 'Accepted', 'auto'], ['details', 'Details in', 'auto'], ['nextSteps', 'Next steps emailed', 'Next Steps Sent At'], ['pcf', 'PCF filed', 'PCF Filed At'], ['hrOnline', 'HR online forms', 'HR Online At'],
    ['hrInPerson', 'HR in person', 'HR In Person At'], ['roster', 'On the roster', 'auto'], ['parentSquare', 'ParentSquare', 'ParentSquare At'], ['train1', 'Training day 1', 'auto'], ['train2', 'Training day 2', 'auto']];
  /** The first two Training events of a school year (not cancelled, and confirmed: the rollover's tentative copies don't count), from the model of that year. */
  function trainingDays(M) {
    return ((M && M.events) || []).filter(function (e) { return e.type === 'Training' && !e.cancelled && !e.tentative; }).sort(function (a, b) { return a.date.localeCompare(b.date); }).slice(0, 2);
  }
  /** Every hire being onboarded in this view: this year's hires (hiring for next year) and, after the
   * rollover, last spring's hires (hiring for this year), so the ticks still work in August (#183). */
  function hiringOnboarding(db, H, M) {
    var days = M && M.year === H.year ? trainingDays(M) : [], out = [];
    var came = function (studentKey, ev) {
      return !!studentKey && ev.shifts.some(function (sh) { var r = M.attendance[sh.key + '|' + studentKey]; return r && (str(r.Status) === 'Present' || str(r.Status) === 'Late'); });
    };
    (db.Applicants || []).forEach(function (a) {
      var sy = str(a['School Year']), mineNow = !sy || sy === H.year, mineNext = (str(a['Hiring For']) || (sy ? nextYearName(sy) : '')) === H.year;  // same rows as hiringModel; a blank Hiring For is the year after
      if (!(mineNow || mineNext) || HIRED.indexOf(str(a.Stage)) < 0) return;
      var x = mineNow && H.byKey[str(a['Applicant Key'])] ? H.byKey[str(a['Applicant Key'])] : hiringOfferFields({ key: str(a['Applicant Key']), row: a, first: str(a['First Name']), last: str(a['Last Name']), stage: str(a.Stage),
        email: str(a['School Email']).toLowerCase(), school: str(a.School), reply: str(a.Reply) }, a);
      x.name = x.name || (x.first + ' ' + x.last).trim() || x.key;
      var forYear = hiredFor(a), trainYear = forYear === H.year;  // training happens in the year they were hired for
      var st = (M && M.studentByKey && x.studentKey && M.studentByKey[x.studentKey]) || null;
      var steps = ONBOARD_STEPS.map(function (d, i) {
        var o = { id: d[0], label: d[1], col: d[2] === 'auto' ? '' : d[2], auto: d[2] === 'auto', done: false, at: '', note: '' };
        if (d[0] === 'accepted') { o.done = x.reply === 'Accepted' || x.hired; o.at = x.repliedAt; o.note = x.reply === 'Accepted' ? 'Reply form' : 'You marked them'; }
        else if (d[0] === 'details') { o.done = x.hasPhone && x.hasId; o.note = o.done ? 'Phone and student ID on file' : !x.hasPhone && !x.hasId ? 'No phone or student ID yet' : !x.hasPhone ? 'No phone yet' : 'No student ID yet'; }
        else if (d[0] === 'roster') { o.done = !!x.studentKey; o.note = st ? st.status : ''; }
        else if (d[0] === 'train1' || d[0] === 'train2') {
          var ev = days[d[0] === 'train1' ? 0 : 1];
          o.later = !trainYear || !ev;
          o.done = !o.later && came(x.studentKey, ev);
          o.note = !trainYear ? 'August, after the rollover' : ev ? fmtDate(ev.date) : 'No confirmed Training event yet';
          o.event = ev ? ev.key : '';
        } else { o.at = str(a[d[2]]); o.done = !!o.at; if (d[0] === 'pcf' && x.pcfFile) { o.note = 'From the PCF folder'; o.file = x.pcfFile; } }
        return o;
      });
      // R-15 (870): a hire brought in from old sheets has no onboarding dates; nothing is asked of them.
      if (isOld(a)) { x.old = true; steps.forEach(function (o) { if (!o.done) { o.later = true; o.note = 'Not in the old data'; } }); }
      x.onboard = steps;
      x.onboardDone = steps.filter(function (o) { return o.done; }).length;
      x.onboardOf = steps.filter(function (o) { return !o.later; }).length;
      x.forYear = forYear; x.lastCycle = !mineNow;
      out.push(x);
    });
    return { hires: out.sort(function (p, q) { return p.name.localeCompare(q.name); }), days: days, steps: ONBOARD_STEPS };
  }

  /* ---- Add to roster */
  /** A Students row for a hire: Incoming, starting the season they were hired for (#174). The server adds
   * the phone, personal email and student ID. names = scheduling names already in use. */
  function hireStudentRow(a, o) {
    o = o || {};
    var first = cleanText(a['Preferred Name']) || cleanText(a['First Name']), last = cleanText(a['Last Name']), used = (o.names || []).map(norm), name = first || last || 'New hire';  // 2.32.0 bug-check: a typed name never starts with = + - @ (CSV files)
    if (used.indexOf(norm(name)) >= 0 && last && first) name = first + ' ' + last.charAt(0) + '.';
    var base = name, n = 2; while (used.indexOf(norm(name)) >= 0) name = base + ' ' + n++;
    var forYear = str(a['Hiring For']), season = num(forYear.slice(0, 4)) || (num(str(a['School Year']).slice(0, 4)) || 0) + 1;
    return { 'Student Key': o.key, 'Scheduling Name': name, 'First Name': cleanText(a['First Name']), 'Last Name': last, School: str(a.School), 'Graduation Year': num(a['Graduation Year']) || '',
      'First Season Year': season, Status: 'Incoming', 'Student Email': str(a['School Email']).toLowerCase(), 'Doubles OK': 'Ask', 'Monthly Hours Cap': '',
      Notes: 'Added in Hiring › Offers (hired for ' + (forYear || season + '-' + (season + 1)) + ').', 'Updated At': o.now || '' };
  }

  /** 2.111.1 (backlog B-23, decision 2519): students already on file who may be this hire: no school email on file (so the email can't
   * tell), not Graduated, and the same last name and first name (legal, preferred or scheduling name; accents and case don't matter).
   * students = Students rows. → [{ key, name, status, grad }] (no private columns). */
  function rosterTwins(students, a) {
    var last = fold(a && a['Last Name']), firsts = [a && a['First Name'], a && a['Preferred Name']].map(fold).filter(Boolean);
    if (!last || !firsts.length) return [];
    var first1 = function (v) { return fold(str(v).replace(/\s+[A-Za-z]\.?$/, '')); };  // "Ana R." is Ana
    return (students || []).filter(function (s) {
      if (str(s['Student Email']).trim() || str(s.Status) === 'Graduated' || fold(s['Last Name']) !== last) return false;
      return [fold(s['First Name']), first1(s['Scheduling Name'])].some(function (f) { return f && firsts.indexOf(f) >= 0; });
    }).map(function (s) { return { key: str(s['Student Key']), name: str(s['Scheduling Name']) || str(s['First Name']), status: str(s.Status), grad: str(s['Graduation Year']) }; });
  }

  /* ---- PCF folder */
  /** Match PCF PDFs to hires: a file whose name has the hire's first (or preferred) and last name (#176).
   * hires: [{key, first, last, preferred}], files: [{name, url, at}]. Returns {key: file}; each file used once. */
  function pcfMatch(hires, files) {
    // Accents and apostrophes don't matter ("José Muñoz", "O'Brien"); whole words only ("Allee" is not "Al Lee").
    var clean = function (t) { t = str(t).toLowerCase(); if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return t.replace(/\.pdf$/i, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
    var words = function (t) { return ' ' + clean(t) + ' '; };
    var has = function (w, part) { part = clean(part); return !!part && w.indexOf(' ' + part + ' ') >= 0; };
    var out = {}, used = {};
    var pick = function (exact) {
      (hires || []).forEach(function (h) {
        if (out[h.key]) return;
        var firsts = [h.first, h.preferred].filter(function (x) { return !!clean(x); });
        var hit = (files || []).filter(function (f) {
          if (used[f.url]) return false;
          var w = words(f.name);
          if (!has(w, h.last) || !firsts.some(function (fn) { return has(w, fn); })) return false;
          // First pass: no other name words in between (so "Mary Smith" leaves "Mary Jane Smith" for Mary Jane).
          return !exact || firsts.some(function (fn) { return w.indexOf(' ' + clean(fn) + ' ' + clean(h.last) + ' ') >= 0 || w.indexOf(' ' + clean(h.last) + ' ' + clean(fn) + ' ') >= 0; });
        }).sort(function (p, q) { return str(q.at).localeCompare(str(p.at)); })[0];
        if (hit) { out[h.key] = hit; used[hit.url] = 1; }
      });
    };
    pick(true); pick(false);
    return out;
  }
  /** A Drive folder ID from a pasted link or the ID itself. */
  function driveFolderId(v) {
    var t = str(v), m = /\/folders\/([A-Za-z0-9_-]{10,})/.exec(t) || /[?&]id=([A-Za-z0-9_-]{10,})/.exec(t);
    return m ? m[1] : /^[A-Za-z0-9_-]{10,}$/.test(t) ? t : '';
  }

  /* ---- New hire forms (PCF) CSV for NewHires.ahk */
  var NEW_HIRE_HEADERS = ['SchemaVersion', 'HireID', 'FirstName', 'LastName', 'PreferredName', 'Phone', 'StudentID', 'SchoolEmail', 'School', 'CampusName', 'GradeNextYear',
    'Campus', 'EmploymentType', 'Position', 'Degree', 'YearsExperience', 'StartDate', 'InterviewCommittee', 'Ref1Name', 'Ref1Title', 'Ref1Notes', 'Ref2Name', 'Ref2Title', 'Ref2Notes', 'FormURL', 'ExportHash'];
  var PCF_REQUIRED = [['Hiring PCF Form URL', 'the PCF form link'], ['Hiring PCF Start Date', 'the start date'], ['Hiring PCF Interview Committee', 'the interview committee'],
    ['Hiring PCF Campus', 'the campus'], ['Hiring PCF Employment Type', 'the employment type'], ['Hiring PCF Position', 'the position']];
  /** One line of what a reference wrote, for the PCF's notes box (#179). */
  function refNote(r) {
    var t = str(r && (r.Comment !== undefined ? r.Comment : r.comment)).replace(/^Recommends:\s*/i, 'Recommends: ').replace(/\s*[\r\n]+\s*/g, '; ');
    return t.length > 240 ? t.slice(0, 237) + '...' : t;
  }
  /** What stops the CSV for everyone: settings in Hiring › Setup › Offers and new hires. */
  /** 2.75.0 bug-check: the school year a batch of new hires starts in, by the one rule (Core.hiredFor: a blank Hiring For is the year after);
   * with hires for two years, the later one (the stricter check on the PCF start date). rows = their Applicants rows. */
  function pcfForYear(rows) { return (rows || []).map(function (a) { return hiredFor(a); }).filter(function (y) { return /^\d{4}-\d{4}$/.test(str(y)); }).sort().pop() || ''; }
  function pcfSetupProblems(S, forYear) {
    var out = PCF_REQUIRED.filter(function (k) { return !str(S[k[0]]); }).map(function (k) { return 'Add ' + k[1] + ' in Settings › Hiring › Offers and new hires.'; });
    var url = str(S['Hiring PCF Form URL']);
    if (url && !/^https:\/\/\S+$/i.test(url)) out.push('The PCF form link must start with https://.');
    var d = str(S['Hiring PCF Start Date']).slice(0, 10);
    if (str(S['Hiring PCF Start Date']) && !isDate(d)) out.push('The PCF start date is not a date.');
    // 2.75.0 (R-95, 1986): a start date from an earlier hiring year never reaches a PCF (hires for 2028-2029 start in 2028).
    var fy = /^(\d{4})-\d{4}$/.exec(str(forYear));
    if (fy && isDate(d) && d < fy[1] + '-01-01') out.push('The PCF start date (' + fmtDate(d, { weekday: false, year: true }) + ') is from an earlier hiring year: hires for ' + str(forYear) + ' start in ' + fy[1] + '. Fix it in Settings › Hiring › Offers and new hires.');
    return out;
  }
  /** The batch NewHires.ahk reads: one line per hire, UTF-8 with BOM, CRLF. hires carry the private
   * phone and student ID, so this runs on the server (or the preview with sample values) (#177).
   * hires: [{key, first, last, preferred, phone, id, email, school, campusName, gradeNext, refs: [{name, relationship, comment}]}] */
  function newHireCsv(hires, S, o) {
    o = o || {};
    var setup = pcfSetupProblems(S, o.forYear), lines = [csvLine(NEW_HIRE_HEADERS)], problems = [], count = 0;
    var fixed = { Campus: str(S['Hiring PCF Campus']), EmploymentType: str(S['Hiring PCF Employment Type']), Position: str(S['Hiring PCF Position']), Degree: str(S['Hiring PCF Degree']),
      YearsExperience: str(S['Hiring PCF Years Experience']), StartDate: str(S['Hiring PCF Start Date']).slice(0, 10), InterviewCommittee: str(S['Hiring PCF Interview Committee']), FormURL: str(S['Hiring PCF Form URL']) };
    (hires || []).forEach(function (h) {
      var miss = [];
      if (!str(h.phone)) miss.push('no phone'); else if (!phoneOk(h.phone)) miss.push('a phone number that doesn\'t look right');
      if (!str(h.id)) miss.push('no student ID');
      if (!str(h.first) || !str(h.last)) miss.push('no first or last name');
      // 2.12.1: names come from the application and reference forms; one starting with = + - @ would run as a formula.
      var oddRe = /^[=+\-@\t\r]/;
      if ([h.first, h.last, h.preferred].some(function (v) { return oddRe.test(str(v)); })) miss.push('a name that starts with a symbol (= + - @)');
      if ((h.refs || []).slice(0, 2).some(function (r) { return oddRe.test(str(r.name)); })) miss.push('a reference name that starts with a symbol (= + - @)');
      if (miss.length) { problems.push({ key: h.key, name: (str(h.first) + ' ' + str(h.last)).trim() || h.key, text: miss.join(', ') }); return; }
      var refs = (h.refs || []).slice(0, 2);
      var rec = Object.assign({ SchemaVersion: '1', HireID: h.key, FirstName: str(h.first), LastName: str(h.last), PreferredName: str(h.preferred), Phone: phoneFmt(h.phone), StudentID: str(h.id),
        SchoolEmail: str(h.email), School: str(h.school), CampusName: str(h.campusName), GradeNextYear: h.gradeNext || '',
        Ref1Name: refs[0] ? str(refs[0].name) : '', Ref1Title: refs[0] ? cleanText(refs[0].relationship) : '', Ref1Notes: refs[0] ? cleanText(refNote(refs[0])) : '',
        Ref2Name: refs[1] ? str(refs[1].name) : '', Ref2Title: refs[1] ? cleanText(refs[1].relationship) : '', Ref2Notes: refs[1] ? cleanText(refNote(refs[1])) : '' }, fixed);
      rec.ExportHash = hashText(NEW_HIRE_HEADERS.slice(0, -1).map(function (k) { return str(rec[k]); }).join('|'));
      lines.push(csvLine(NEW_HIRE_HEADERS.map(function (k) { return rec[k]; })));
      count++;
    });
    return { csv: setup.length ? '' : '﻿' + lines.join('\r\n') + '\r\n', count: setup.length ? 0 : count, problems: problems, setup: setup,
      filename: 'New hires ' + (o.forYear || '') + ' ' + str(o.now).slice(0, 10) + '.csv' };
  }

  /* ---- Welcome and training email (#181) */
  /** 2.50.0 (R-53): the district pay schedule for a school year (Hiring › Setup › Offers and new hires), a link; '' when there is none yet. */
  var PAY_SCHEDULE_PREFIX = 'Hiring Pay Schedule URL: ';
  function payScheduleUrl(S, year) { var v = str((S || {})[PAY_SCHEDULE_PREFIX + year]); return /^https?:\/\/\S+$/i.test(v) ? v : ''; }
  /** The welcome email's {paySchedule} part: its own numbered section with the link, or nothing at all (no empty heading) when there is no link yet. */
  function payScheduleText(S, year) { var u = payScheduleUrl(S, year); return u ? '5. PAY SCHEDULE\n- Pay days and when your hours are due for ' + String(year).replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2') + ': ' + u : ''; }
  /* ---- R-153 (2.142.0, decisions 3026–3033): the district's Payroll page, watched for next school year's pay schedule. The buttons'
   * words carry no year, so the app watches what the Monthly Payroll Cutoff Calendar button points at (3026), calls a different file
   * "may be out" (3027), and saves nothing until he presses Use it (3030). The PDF is never opened (3031); no Claude (3032). */
  function payrollPage(S) { return 'https://www.' + districtDomain(S) + '/departments/payroll'; }
  var PAYROLL_SEEN_PREFIX = 'Hiring Payroll Seen: ';          // per target year: { at, state, url, words, base, why, fails } (SET_OWN_RE)
  var PAYROLL_DECLINED_PREFIX = 'Hiring Payroll Declined: ';  // per target year: the link he said Not that one to (SET_OWN_RE)
  function payrollText_(s) {
    return str(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&#39;|&rsquo;|&#8217;/gi, '\'').replace(/&quot;/gi, '"').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  }
  /** The page's links as [{ words, url }] (plain text parse, no DOM): a link's own text, else its aria-label or title. Only http(s); a link
   * that starts with / is on the district's site. */
  function payrollLinks(html, S) {
    var out = [], re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
    html = str(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ');
    while ((m = re.exec(html))) {
      var attrs = m[1], h = /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
      if (!h) continue;
      var url = payrollText_(h[1] !== undefined ? h[1] : h[2] !== undefined ? h[2] : h[3]).replace(/ /g, '%20');
      if (/^\/\//.test(url)) url = 'https:' + url;  // bug-check: a link without its https:
      else if (/^\/[^/]/.test(url)) url = 'https://www.' + districtDomain(S) + url;
      if (!/^https?:\/\/\S+$/i.test(url)) continue;
      var words = payrollText_(m[2]);
      if (!words) { var al = /(?:^|\s)(?:aria-label|title)\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs); words = al ? payrollText_(al[1] !== undefined ? al[1] : al[2]) : ''; }
      out.push({ words: words, url: url });
    }
    return out;
  }
  /** The Monthly Payroll Cutoff Calendar's link (3028): words with "monthly" and "calendar", never "semi"; the exact words first. */
  function payrollPick(links) {
    var ok = (links || []).filter(function (l) { return /\bmonthly\b/i.test(l.words) && /\bcalendar\b/i.test(l.words) && !/\bsemi/i.test(l.words); });
    return ok.filter(function (l) { return /^monthly payroll cutoff calendar$/i.test(l.words); })[0] || ok[0] || null;
  }
  function payrollSeen(S, year) { try { var v = JSON.parse(str((S || {})[PAYROLL_SEEN_PREFIX + year]) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function payrollHost_(u) { var m = /^https?:\/\/([^/?#]+)/i.exec(str(u)); return m ? m[1].toLowerCase() : ''; }
  /** One look at the page → what to save in PAYROLL_SEEN_PREFIX + year (year: the school year whose box it fills, next year's).
   * res: { code, html, error } from the server's fetch. "new" = the button points at a file other than this year's (thisYear's box, when it
   * holds a link on the same site; else the file the first look of the year saw, 3199), next year's box and the one he turned down (3027). */
  function payrollLook(S, year, thisYear, res, now) {
    S = S || {}; res = res || {};
    var prev = payrollSeen(S, year), at = str(now).slice(0, 16), fails = (prev.state === 'unread' || prev.state === 'none' ? num(prev.fails) || 1 : num(prev.fails)) + 1;
    if (res.error || num(res.code) !== 200) {
      var why = res.error ? 'the page didn’t answer (' + str(res.error).slice(0, 80) + ')' : 'the page answered ' + (num(res.code) || 'nothing');
      // bug-check: a failed look keeps a file still waiting for his answer (the row and the window stay)
      return { at: at, state: prev.state === 'new' ? 'new' : 'unread', url: str(prev.url), words: str(prev.words), base: str(prev.base), why: why, fails: fails };
    }
    var picked = payrollPick(payrollLinks(res.html, S));
    if (!picked) return { at: at, state: prev.state === 'new' ? 'new' : 'none', url: str(prev.url), words: str(prev.words), base: str(prev.base), why: 'the page has no Monthly Payroll Cutoff Calendar button', fails: fails };
    var mine = payScheduleUrl(S, thisYear), base = mine && payrollHost_(mine) === payrollHost_(picked.url) ? mine : str(prev.base) || picked.url;
    var same = picked.url === base || picked.url === payScheduleUrl(S, year) || picked.url === str(S[PAYROLL_DECLINED_PREFIX + year]);
    return { at: at, state: same ? 'same' : 'new', url: picked.url, words: picked.words, base: base, why: '', fails: 0 };
  }
  /** Look now and the weekly job only while next year's box is blank (3029). */
  function payrollDue(S, year) { return !payScheduleUrl(S, year); }
  /** The file to offer for next year (the window and the Needs you row), or null: a new file, next year's box blank, not turned down. */
  function payrollOffer(S, year) {
    var v = payrollSeen(S, year);
    if (v.state !== 'new' || !/^https?:\/\/\S+$/i.test(str(v.url)) || payScheduleUrl(S, year) || str((S || {})[PAYROLL_DECLINED_PREFIX + year]) === v.url) return null;
    return v;
  }
  /** Why the page couldn't be read twice running (3032), or '' (next year's box blank only). */
  function payrollUnread(S, year) { var v = payrollSeen(S, year); return payScheduleUrl(S, year) || num(v.fails) < 2 ? '' : str(v.why) || 'the page couldn’t be read'; }
  /** The grey line under next year's box. */
  function payrollLine(S, year) {
    var v = payrollSeen(S, year), when = v.at ? fmtDate(dayOf(v.at), { weekday: false }) : '';
    if (!v.at) return 'The app hasn’t looked at the district’s Payroll page yet. It looks after the roll-over and every week while this box is blank.';
    if (v.state === 'unread' || v.state === 'none') return 'Looked ' + when + ': couldn’t read it (' + v.why + '). Open the Payroll page and paste the link.';
    if (payrollOffer(S, year)) return 'Looked ' + when + ': a new pay schedule may be out.';
    if (v.url && v.url === str((S || {})[PAYROLL_DECLINED_PREFIX + year])) return 'Looked ' + when + ': still the file you said Not that one to. The app tells you when it changes.';
    return 'Looked ' + when + ': the Monthly Payroll Cutoff Calendar is the same file as before.';
  }
  /** A hiring text filled in, where an empty {paySchedule} takes its own line and the blank lines around it away,
   * and nothing else of yours is touched (bug-check: your own extra blank lines stay). */
  function welcomeText(t, vars) {
    t = String(t || '');
    if (vars && vars.paySchedule === '') {
      var lines = t.split('\n'), blank = function (x) { return x === undefined || !/\S/.test(x); };
      for (var i = lines.length - 1; i >= 0; i--) {
        if (lines[i].trim() !== '{paySchedule}') continue;
        lines.splice(i, 1);
        while (i < lines.length && blank(lines[i]) && (i === 0 || blank(lines[i - 1]))) lines.splice(i, 1);  // the gap it leaves is one gap, as wide as the wider side
      }
      t = lines.join('\n');
    }
    return fillText(t, vars);
  }
  /** The placeholders of the welcome email, from this school year's calendar and forms. */
  function welcomeVars(M, H) {
    var db = M.db, days = trainingDays(M), ev1 = days[0], ev2 = days[1], venue = null;
    if (ev1) venue = (db.Venues || []).filter(function (v) { return norm(v.Venue) === norm(ev1.venue); })[0] || null;
    var shift = ev1 && ev1.shifts[0], times = shift && shift.start && shift.end ? fmtRange(shift.start, shift.end) : '';
    var typeRow = (db['Event Types'] || []).filter(function (t) { return str(t['Event Type']) === 'Football'; })[0], group = typeRow ? str(typeRow['Availability Form']) : '';
    var form = function (g) { var f = (db.Forms || []).filter(function (x) { return str(x['School Year']) === M.year && str(x['Form Group']) === g && formForStudents(x); })[0]; return f ? str(f['Responder URL']) : ''; };
    var crew = form(CREW_GROUP);  // 2.31.0: one Crew form is all three links (decision 928)
    var signup = crew || (group ? form(group) : ''), checkin = crew || form('Skills Check-in'), extra = crew || form('Extra Dates'), season = +String(M.year).slice(0, 4);
    var S = M.settings || settingsMap(db), link = function (k) { var v = str(S[k]); return /^https?:\/\//i.test(v) ? v : ''; };
    var hrForms = link('Hiring HR Forms URL'), hrGuide = link('Hiring HR Guide URL'), psJoin = link('ParentSquare Join URL');
    var missing = [];
    if (days.length < 2) missing.push('two confirmed Training events this school year (Events; the rollover\'s copies stay tentative until you confirm them)');
    if (ev1 && !venue) missing.push('the training venue in Settings › General › Places › Venues');
    var crewRow = crewFormOf(db, M.year);
    if (crewRow && !crew) missing.push(formState(crewRow) === 'testing' ? 'students’ access to the Crew form (it is in testing: Settings › General › Drive and forms)' : 'an open Crew form (Settings › General › Drive and forms)');
    else if (!crewRow && (!signup || !extra || !checkin)) missing.push('this year\'s Crew form (Settings › General › Drive and forms)');
    if (!hrForms) missing.push('the HR forms link (Settings › Hiring › Offers and new hires)');
    if (!hrGuide) missing.push('your HR forms guide link (Settings › Hiring › Offers and new hires)');
    if (!psJoin) missing.push('the ParentSquare join link (Settings › Hiring › Offers and new hires)');
    var addr = venue ? [str(venue['Street Address']), str(venue.City), [str(venue.State), str(venue.ZIP)].filter(Boolean).join(' ')].filter(Boolean).join(', ') : '';
    return { vars: { year: String(M.year).replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2'), trainingDates: ev1 && ev2 ? fmtDate(ev1.date, { weekday: false }) + (ev1.date === ev2.date ? '' : ev1.date.slice(0, 7) === ev2.date.slice(0, 7) ? '–' + +ev2.date.slice(8) : ' and ' + fmtDate(ev2.date, { weekday: false })) : '{trainingDates}',
      day1: ev1 ? fmtDate(ev1.date) : '{day1}', day2: ev2 ? fmtDate(ev2.date) : '{day2}', trainingTime: times || '{trainingTime}', venue: venue ? str(venue['Form Name']) || str(venue.Venue) : ev1 ? ev1.venue || '{venue}' : '{venue}',
      address: addr || '{address}', signupBy: ev2 ? 'the end of training day 2 (' + fmtDate(ev2.date) + ')' : '{signupBy}', signupLink: signup || '{signupLink}', checkinLink: checkin || '{checkinLink}',
      extraLink: extra || '{extraLink}', hrFormsLink: hrForms || '{hrFormsLink}', hrGuideLink: hrGuide || '{hrGuideLink}', parentSquareLink: psJoin || '{parentSquareLink}', paySchedule: payScheduleText(S, M.year), payScheduleLink: payScheduleUrl(S, M.year) || '{payScheduleLink}',
      hrBy: fmtDate(H && H.opt.hrDue ? H.opt.hrDue : dayOf(M.now || '') > season + '-07-01' ? addDays(dayOf(M.now), 7) : season + '-07-01', { weekday: false }), myEmail: H && H.opt.inviteTo ? H.opt.inviteTo : '{myEmail}', signature: H ? H.opt.fromName : 'PiRaiders' }, missing: missing, days: days, payMissing: !payScheduleUrl(S, M.year) };
  }

  /* ---- New school year checklist (2.8.0) */
  var NEW_YEAR_PREFIX = 'New Year Checklist: ';
  /** The steps at the start of a school year, for Home. Shown after a rollover (the rollover adds the setting)
   * until every step is done or you hide it. ob = hiringOnboarding(...) of this year (last spring's hires). */
  function newYearChecklist(M, H, ob) {
    var db = M.db, S = M.settings || settingsMap(db), key = NEW_YEAR_PREFIX + M.year, has = (db.Settings || []).some(function (x) { return str(x.Setting) === key; });
    var ticks = str(S[key]).split(/[\s,]+/).filter(Boolean), ticked = function (id) { return ticks.indexOf(id) >= 0; };
    var real = function (type) { return (M.events || []).filter(function (e) { return e.type === type && !e.cancelled && !e.tentative; }); };
    var trainings = real('Training').sort(function (a, b) { return a.date.localeCompare(b.date); }), games = real('Football');
    var formOf = function (g) { return (db.Forms || []).some(function (f) { return str(f['School Year']) === M.year && str(f['Form Group']) === g && str(f['Form ID']) && formForStudents(f); }); };  // bug-check: a hand-typed "closed" or "testing" counts
    var crewRow0 = crewFormOf(db, M.year), crewTest = crewRow0 && formState(crewRow0) === 'testing' && /^https:\/\//.test(str(crewRow0['Responder URL']));
    var formsMissing = formOf(CREW_GROUP) || crewTest ? [] : crewRow0 ? ['an open Crew form (it is closed or has no link)'] : [['Games'], ['Extra Dates'], ['Skills Check-in']].some(function (g) { return !formOf(g[0]); }) ? ['the Crew form'] : [];  // bug-check: Setup offers only the Crew form now
    var link = function (k) { return /^https?:\/\//i.test(str(S[k])); };
    var linksMissing = [['Hiring HR Forms URL', 'HR forms'], ['Hiring HR Guide URL', 'HR guide'], ['ParentSquare Join URL', 'ParentSquare join'], [PAY_SCHEDULE_PREFIX + M.year, 'pay schedule']].filter(function (k) { return !link(k[0]); }).map(function (k) { return k[1]; });  // 2.50.0 (R-53): this year's pay schedule too
    var msgs = (db.Messages || []).filter(function (r) { return str(r['School Year']) === M.year && str(r.Purpose) === 'Welcome'; });
    var emailed = msgs.filter(function (r) { return str(r.Action) === 'Emailed'; }).sort(function (a, b) { return str(b['Updated At']).localeCompare(str(a['Updated At'])); })[0];
    var hires = ((ob && ob.hires) || []).filter(function (h) { return h.lastCycle || h.forYear === M.year; });
    var hiresDone = hires.filter(function (h) { return h.onboardDone >= h.onboardOf; }).length;
    var ad = askDates(M), coaches = coachesToCheck(M);
    var classDaysSet = isDate(str(S['First Day of Classes: ' + M.year]).slice(0, 10)) && isDate(str(S['Last Day of Classes: ' + M.year]).slice(0, 10));
    var items = [
      { id: 'training', title: 'Confirm the two training days', auto: trainings.length >= 2, go: 'events',
        note: trainings.length >= 2 ? fmtDate(trainings[0].date) + ' and ' + fmtDate(trainings[1].date) : 'Events › add them as Training events, or confirm the dates the rollover copied (they are tentative until you do).' },
      { id: 'football', title: 'Add this season\'s football games', auto: games.length > 0, go: 'events', note: games.length ? plural(games.length, 'game') + ' on the calendar' : 'Events › add the games (type Football).' },
      // 2.75.0 (R-95, 1991): the days of classes (field trip and school-day checks use them; blank = the whole school year)
      { id: 'calendar', title: 'Check the school calendar', auto: classDaysSet, go: 'calendar', note: classDaysSet ? 'Classes ' + fmtDate(str(S['First Day of Classes: ' + M.year]).slice(0, 10)) + ' to ' + fmtDate(str(S['Last Day of Classes: ' + M.year]).slice(0, 10)) : 'Settings › General › School calendar: the first and last day of classes and the holidays (Check now reads the district calendar)' },
      // 2.40.0 (R-52, decision 1184): the rolled-over events' dates, and the head coaches
      { id: 'askdates', title: 'Ask contacts for this year\'s dates', auto: !ad.copies.length || ad.confirmed === ad.copies.length, go: 'contacts',
        note: ad.copies.length ? ad.confirmed + ' of ' + plural(ad.copies.length, 'rolled-over event') + ' confirmed (the To-do has one Ask for dates per contact).' : 'Nothing rolled over this year.' },
      { id: 'coaches', title: 'Check the head coaches', auto: !coaches.length, go: 'contacts', note: coaches.length ? plural(coaches.length, 'contact') + ' to check for ' + M.year + ' (People › Contacts, or Import contacts…).' : 'Every contact you check each year is checked for ' + M.year + '.' },
      { id: 'forms', title: 'Build this year\'s Google Forms', auto: !formsMissing.length, go: 'forms', note: formsMissing.length ? 'Missing: ' + formsMissing.join(', ') + ' (Settings › General › Drive and forms).' : crewFormOf(db, M.year) ? (formState(crewFormOf(db, M.year)) === 'testing' ? 'The Crew form is built; it is in testing, so students don’t get its link until you let them see it.' : 'The Crew form is ready.') : 'Games, Extra Dates and the skills check-in are ready.' },
      { id: 'links', title: 'Check the links in the welcome email', auto: !linksMissing.length, go: 'links', note: linksMissing.length ? 'Missing: ' + linksMissing.join(', ') + ' link (Settings › Hiring › Offers and new hires).' : 'HR forms, your guide and ParentSquare.' },
      { id: 'welcome', title: 'Send the welcome and training email', auto: !!emailed, go: 'welcome', note: emailed ? 'Sent ' + fmtDate(str(emailed['Sent At'] || emailed['Updated At']).slice(0, 10)) : 'To every active and incoming student, with the training dates and sign-up links.' },
      { id: 'parentsquare', title: 'Post the welcome on ParentSquare', auto: false, go: 'welcome', note: 'Open the welcome email and press Copy for ParentSquare, then paste it into a ParentSquare post.' },
      { id: 'hires', title: 'Finish the new hires\' onboarding', auto: !hires.length || hiresDone === hires.length, go: 'hires',
        note: hires.length ? hiresDone + ' of ' + plural(hires.length, 'new hire') + ' done (HR forms, HR in person, ParentSquare, training days).' : 'No new hires this year.' },
      { id: 'roster', title: 'Check People › Roster', auto: false, go: 'students', note: 'Graduates are gone, new hires are Active, and everyone\'s school is right.' }
    ];
    items.forEach(function (x) { x.manual = ticked(x.id); x.done = x.auto || x.manual; });
    var left = items.filter(function (x) { return !x.done; }).length;
    return { key: key, items: items, left: left, show: has && !ticked('hidden') && left > 0, hidden: ticked('hidden'), started: has, ticks: ticks };
  }

  /* ---- Repeat applicants (2.8.0, decision 182) */
  /** This year's applicants who applied in an earlier year: {applicantKey: [{year, forYear, stage, reason, notes, interviewed, score, letter}]},
   * newest first. Matched by school email, or by first and last name with the same graduation year. Built on the server (the page only
   * has this year's rows). */
  function priorApplications(db, year, now) {
    var rows = db.Applicants || [], out = {}, models = {};
    var cur = rows.filter(function (r) { return str(r['School Year']) === year; }), old = rows.filter(function (r) { var y = str(r['School Year']); return y && y < year; });
    if (!cur.length || !old.length) return out;
    var nameKey = function (r) { var f = norm(r['First Name']), l = norm(r['Last Name']), g = str(r['Graduation Year']); return f && l && g ? f + '|' + l + '|' + g : ''; };
    var model = function (y) { if (!models[y]) models[y] = hiringModel(db, { year: y, now: now }); return models[y]; };
    var byEmail = {}, byName = {}, add = function (map, k, o) { if (k) (map[k] = map[k] || []).push(o); };
    old.forEach(function (o) { add(byEmail, str(o['School Email']).toLowerCase(), o); add(byName, nameKey(o), o); });  // indexed once: fast with many years
    cur.forEach(function (c) {
      var email = str(c['School Email']).toLowerCase(), nk = nameKey(c);
      var hits = (email && byEmail[email] || []).concat((nk && byName[nk] || []).filter(function (o) { return !(email && str(o['School Email']).toLowerCase() === email); }));
      if (!hits.length) return;
      out[str(c['Applicant Key'])] = hits.sort(function (a, b) { return str(b['School Year']).localeCompare(str(a['School Year'])); }).map(function (o) {
        var x = model(str(o['School Year'])).byKey[str(o['Applicant Key'])] || {};
        return { year: str(o['School Year']), forYear: str(o['Hiring For']), stage: str(o.Stage), reason: str(o['Stage Reason']), notes: str(o.Notes),
          interviewed: !!x.interviewed, score: x.shown === undefined ? null : x.shown, letter: !!str(o['Letter Sent At']) };
      });
    });
    return out;
  }


  var WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  /** Busy intervals [{start, end, allDay}] (wall clock in tz) between from and to (dates). Reads DTSTART/DTEND/
   * DURATION; DAILY, WEEKLY (BYDAY, WKST), MONTHLY (BYMONTHDAY, 2TU / -1FR) and YEARLY repeats with INTERVAL, COUNT
   * and UNTIL; EXDATE and moved occurrences. Skips free, cancelled and transparent events and alarms. Times with a
   * TZID are taken as your own time zone; a series set in UTC repeats in UTC (so it keeps its time across DST). */
  function parseIcsBusy(text, tz, from, to) {
    var lines = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/), events = [], cur = null, alarm = false;
    var colon = function (ln) { var q = false; for (var i = 0; i < ln.length; i++) { var ch = ln.charAt(i); if (ch === '"') q = !q; else if (ch === ':' && !q) return i; } return -1; };
    lines.forEach(function (ln) {
      if (ln === 'BEGIN:VEVENT') { cur = { ex: [] }; alarm = false; return; }
      if (ln === 'END:VEVENT') { if (cur) events.push(cur); cur = null; return; }
      if (ln === 'BEGIN:VALARM') { alarm = true; return; }
      if (ln === 'END:VALARM') { alarm = false; return; }
      if (!cur || alarm) return;
      var i = colon(ln); if (i < 0) return;
      var head = ln.slice(0, i), val = ln.slice(i + 1), name = head.split(';')[0].toUpperCase(), params = head.toUpperCase();
      if (name === 'DTSTART' || name === 'DTEND' || name === 'RECURRENCE-ID') cur[name] = { v: val.trim(), p: params };
      else if (name === 'EXDATE') val.split(',').forEach(function (v) { cur.ex.push({ v: v.trim(), p: params }); });
      else if (name === 'RRULE' || name === 'DURATION' || name === 'STATUS' || name === 'TRANSP' || name === 'UID' || name === 'X-MICROSOFT-CDO-BUSYSTATUS') cur[name] = val.trim();
    });
    var parts = function (o) { return o ? /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(o.v) : null; };
    var utcToLocal = function (dt) { return minDT(dtMin(dt) + tzOffsetMin(dtMin(dt) * 60000, tz)); };
    /** As written (UTC stays UTC): the space a series repeats in. */
    var raw = function (o) { var m = parts(o); if (!m) return ''; return m[1] + '-' + m[2] + '-' + m[3] + 'T' + (m[4] ? m[4] + ':' + m[5] : '00:00'); };
    var isZ = function (o) { var m = parts(o); return !!(m && m[7]); };
    var wall = function (o) { var r = raw(o); return r && isZ(o) ? utcToLocal(r) : r; };
    var durMin = function (d) {
      var m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(str(d)); if (!m) return 0;
      return (+m[2] || 0) * 10080 + (+m[3] || 0) * 1440 + (+m[4] || 0) * 60 + (+m[5] || 0);
    };
    var lo = from + 'T00:00', hi = addDays(to, 1) + 'T00:00', out = [], moved = {};
    var monthAdd = function (y, m, k) { var t = y * 12 + (m - 1) + k; return [Math.floor(t / 12), t % 12 + 1]; };
    var dim = function (y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
    var ymd = function (y, m, d) { return y + '-' + pad(m) + '-' + pad(d); };
    events.forEach(function (e) { if (e['RECURRENCE-ID'] && e.UID) moved[e.UID + '|' + wall(e['RECURRENCE-ID'])] = 1; });
    events.forEach(function (e) {
      if (/^CANCELLED$/i.test(e.STATUS || '') || /^TRANSPARENT$/i.test(e.TRANSP || '') || /^FREE$/i.test(e['X-MICROSOFT-CDO-BUSYSTATUS'] || '')) return;
      var base = raw(e.DTSTART); if (!base) return;
      var z = isZ(e.DTSTART), local = function (b) { return z ? utcToLocal(b) : b; };
      var allDay = /VALUE=DATE(?!-)/.test(e.DTSTART.p) || /^\d{8}$/.test(e.DTSTART.v);
      var endBase = e.DTEND ? (z === isZ(e.DTEND) ? raw(e.DTEND) : '') : '';
      if (!endBase && e.DTEND) endBase = z ? '' : wall(e.DTEND);
      var len = endBase ? dtMin(endBase) - dtMin(base) : e.DURATION ? durMin(e.DURATION) : allDay ? 1440 : 0;
      if (!endBase && e.DTEND && z) len = dtMin(wall(e.DTEND)) - dtMin(local(base));
      if (len <= 0) return;
      var ex = {}; e.ex.forEach(function (x) { ex[wall(x)] = 1; });
      var push = function (b) {
        var s = local(b), en = local(addMin(b, len)); if (en <= s) en = addMin(s, len);
        if (s < hi && en > lo && !ex[s] && !(e.UID && !e['RECURRENCE-ID'] && moved[e.UID + '|' + s])) out.push({ start: s, end: en, allDay: allDay });
      };
      if (!e.RRULE || e['RECURRENCE-ID']) { push(base); return; }
      var R = {}; e.RRULE.split(';').forEach(function (p) { var kv = p.split('='); R[kv[0].toUpperCase()] = kv[1]; });
      var freq = R.FREQ, step = Math.max(1, +R.INTERVAL || 1), count = +R.COUNT || 0;
      var until = '';
      if (R.UNTIL) { var u = { v: R.UNTIL, p: '' }, ur = raw(u); until = /^\d{8}$/.test(R.UNTIL) ? ur.slice(0, 10) + 'T23:59' : (z === isZ(u) ? ur : z ? ur : wall(u)); }
      if (['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].indexOf(freq) < 0) { push(base); return; }
      var d0 = base.slice(0, 10), time = base.slice(10), y0 = +d0.slice(0, 4), m0 = +d0.slice(5, 7), day0 = +d0.slice(8, 10);
      var byday = R.BYDAY ? R.BYDAY.split(',').map(function (d) { var m = /^([+-]?\d+)?([A-Z]{2})$/.exec(d.trim().toUpperCase()); return m && WD[m[2]] !== undefined ? { n: m[1] ? +m[1] : 0, wd: WD[m[2]] } : null; }).filter(Boolean) : [];
      var wkst = R.WKST && WD[R.WKST.toUpperCase()] !== undefined ? WD[R.WKST.toUpperCase()] : 1;
      var weekStart = addDays(d0, -((weekday(d0) - wkst + 7) % 7));
      var offs = (byday.length ? byday.map(function (b) { return b.wd; }) : [weekday(d0)]).map(function (wd) { return (wd - wkst + 7) % 7; }).sort(function (a, b) { return a - b; });
      var monthDays = function (y, m) {
        var n = dim(y, m), out2 = [];
        if (R.BYMONTHDAY) R.BYMONTHDAY.split(',').forEach(function (x) { var v = +x; if (v < 0) v = n + v + 1; if (v >= 1 && v <= n) out2.push(v); });
        else if (byday.length) byday.forEach(function (b) {
          var first = (b.wd - weekday(ymd(y, m, 1)) + 7) % 7 + 1, all = [];
          for (var d = first; d <= n; d += 7) all.push(d);
          if (!b.n) all.forEach(function (d) { out2.push(d); }); else { var pick = b.n > 0 ? all[b.n - 1] : all[all.length + b.n]; if (pick) out2.push(pick); }
        });
        else if (day0 <= n) out2.push(day0);
        return out2.sort(function (a, b) { return a - b; });
      };
      // With no COUNT, jump close to the window so an old series is still read.
      var k0 = 0;
      if (!count && base < lo) {
        var gap = Math.floor((dtMin(lo) - dtMin(base)) / 1440);
        k0 = Math.max(0, Math.floor(gap / ({ DAILY: 1, WEEKLY: 7, MONTHLY: 31, YEARLY: 366 }[freq] * step)) - 1);
      }
      var n = 0;
      for (var k = k0, guard = 0; guard < 3000; k++, guard++) {
        var cands;
        if (freq === 'DAILY') cands = [addDays(d0, k * step)];
        else if (freq === 'WEEKLY') cands = offs.map(function (o) { return addDays(weekStart, k * 7 * step + o); });
        else if (freq === 'MONTHLY') { var ym = monthAdd(y0, m0, k * step); cands = monthDays(ym[0], ym[1]).map(function (d) { return ymd(ym[0], ym[1], d); }); }
        else { var yy = y0 + k * step; cands = day0 <= dim(yy, m0) ? [ymd(yy, m0, day0)] : []; }
        var stop = false;
        for (var c = 0; c < cands.length; c++) {
          var b = cands[c] + time;
          if (b < base) continue;
          if (until && b > until) { stop = true; break; }
          if (count && n >= count) { stop = true; break; }
          n++;
          if (local(b) >= hi) { stop = true; break; }
          push(b);
        }
        if (stop) break;
      }
    });
    return out.sort(function (a, b) { return a.start.localeCompare(b.start); });
  }
