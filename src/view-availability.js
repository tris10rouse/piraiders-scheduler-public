/* 2.80.0 (R-107): the preview's sample check-in answers include a few "Anything else?" answers from last month. */
/* 2.53.0 (R-79): sample check-in answers for the board's positions only.
 * Availability tab: decisions on conflicts, the answer grid, recorded overrides and the forms.
 * 2.43.0 (1268): Needs a decision lists a pick whose planned progress fell through (planmissed).
 * 2.33.0 (R-42): Add new shifts checks the Crew form afterwards.
 * 2.9.0: Only shifts that need sign-ups (R-03) and Remind them… (R-06).
 * 2.11.0: a past shift with no times is past in Decide (Core.notOver). Answers, reminders and the forms card still need times: a shift without them can't be on a form.
 * 2.12.0: answers given before a shift's date or time changed show as answered for the old time (Core.availability source 'stale').
 * 2.28.0 (R-07): Remove to replace asks who covers for a posted name.
 */
'use strict';

Views.availability = {
  badge() {
    if (!App.M) return 0;
    return C.conflicts(App.M, { upcomingOnly: true }).filter(c => (c.kind === 'unavailable' && !c.reviewed) || c.kind === 'overlap' || c.kind === 'inactive').length;
  },
  render() {
    const v = App.ui.availView;
    const tabs = [['decide', 'Needs a decision'], ['responses', 'Responses'], ['overrides', 'Recorded by you'], ['forms', 'Forms']];
    return '<div class="page-head"><h1 class="page-title">Availability</h1>' + UI.monthCtl() + '<div class="seg" role="group" aria-label="Availability views">' +
      tabs.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="availView" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div><span class="grow"></span>' +
      (Api.demo ? '' : '<button class="btn sm" data-act="syncForms">' + icon('refresh') + 'Sync answers now</button>') + '</div>' +
      (v === 'responses' ? this.responses() : v === 'overrides' ? this.overrides() : v === 'forms' ? this.forms() : this.decide());
  },

  /* ---------------- decisions */
  decide() {
    const M = App.M, u = App.ui, scopeMonth = u.decideScope !== 'all' && u.decideScope !== 'year', wholeYear = u.decideScope === 'year';
    const all = C.conflicts(M, { upcomingOnly: !wholeYear, month: scopeMonth ? u.month : '' });
    const avail = all.filter(c => c.kind === 'unavailable' || c.kind === 'noresponse');
    const open = C.openConflicts(M, { upcomingOnly: !wholeYear, month: scopeMonth ? u.month : '' });  // 2.94.0 (2349): one rule, the same order Next follows
    const done = avail.filter(c => c.reviewed);
    const probs = all.filter(c => ['overlap', 'daycap', 'double', 'inactive', 'unneeded', 'monthcap', 'unknown', 'planmissed'].indexOf(c.kind) >= 0);  // 2.43.0 (1268)
    const head = '<div class="row" style="margin-bottom:12px"><div class="seg" role="group" aria-label="Range"><button class="' + (scopeMonth ? 'on' : '') + '" data-act="decideScope" data-v="month">' + esc(C.fmtMonth(u.month)) + '</button><button class="' + (!scopeMonth && !wholeYear ? 'on' : '') + '" data-act="decideScope" data-v="all">All upcoming</button><button class="' + (wholeYear ? 'on' : '') + '" data-act="decideScope" data-v="year">Whole year</button></div>' +
      '<span class="muted" style="font-size:14px">' + (wholeYear ? 'Past and upcoming shifts. On a past shift, It’s fine records that it happened as scheduled.' : 'Only upcoming shifts are listed.') + ' A decision holds until the student’s answer changes.</span></div>';
    const item = c => {
      const sh = M.shiftByKey[c.shift], st = H.stu(c.student), av = H.avail(c.student, c.shift);
      const src = av.source === 'override' ? 'Recorded ' + C.fmtDate(av.at) + (av.note ? ': “' + av.note + '”' : '') : av.source === 'form' ? 'Form answer ' + C.fmtDate(av.at) : av.source === 'stale' ? 'Answered ' + C.fmtDate(av.at) + (av.was ? ', before its date or time changed' : ', before this shift was on the form') : 'No answer on the ' + sh.form + ' form';
      const past = !C.notOver(M, sh);
      const acts = c.reviewed ? '<button class="btn xs ghost" data-act="unreview" data-student="' + esc(c.student) + '" data-shift="' + esc(c.shift) + '">Undo</button>' :
        past ? '<button class="btn sm" data-act="review" data-student="' + esc(c.student) + '" data-shift="' + esc(c.shift) + '" data-d="Keep anyway">It’s fine</button><button class="btn sm ghost" data-act="gotoShift" data-shift="' + esc(c.shift) + '">Open shift</button>' :
        (c.kind === 'unavailable' ? '<button class="btn sm" data-act="review" data-student="' + esc(c.student) + '" data-shift="' + esc(c.shift) + '" data-d="Keep anyway">It’s fine</button>' :
          '<button class="btn sm" data-act="confirmByText" data-student="' + esc(c.student) + '" data-shift="' + esc(c.shift) + '">They confirmed</button>') +
        '<button class="btn sm" data-act="unassign" data-key="' + esc(c.assignment) + '">Remove</button><button class="btn sm primary" data-act="replace" data-key="' + esc(c.assignment) + '">Find replacement</button>';
      return '<div class="conf" data-conf="' + esc(c.student + '|' + c.shift) + '" data-dbl="openShiftRole" data-shift="' + esc(c.shift) + '" data-role="' + esc(c.role) + '" data-dbl-tip="open the shift">' + dot(c.kind === 'unavailable' ? 'N' : 'R') + '<div class="conf-who"><b>' + esc(st.name) + ' <span style="font-weight:600;color:var(--ink-2)">· ' + esc(H.role(c.role).name) + '</span></b>' +
        '<span>' + esc(C.fmtDate(sh.date)) + ' · ' + esc(sh.label) + ' · ' + esc(C.fmtRange(sh.start, sh.end)) + '</span><span class="muted" style="font-size:13px">' + esc(src) + '</span></div>' +
        (c.reviewed ? tag(c.decision === 'Keep anyway' ? 'It’s fine' : c.decision || 'Reviewed', 'outline') : tag(c.text, c.kind === 'unavailable' ? 'N' : 'R')) + '<div class="conf-act">' + acts + '</div></div>';
    };
    const probItem = c => {
      const sh = c.shift ? M.shiftByKey[c.shift] : null;
      return '<div class="conf"' + (sh ? ' data-dbl="openShiftRole" data-shift="' + esc(sh.key) + '" data-role="' + esc(c.role || '') + '" data-dbl-tip="open the shift"' : '') + '>' + icon('warn') + '<div class="conf-who"><b>' + esc(c.text) + '</b>' + (sh ? '<span>' + esc(C.fmtDate(sh.date)) + ' · ' + esc(sh.label) + '</span>' : '') + '</div><div class="conf-act">' +
        (sh ? '<button class="btn sm" data-act="gotoShift" data-shift="' + esc(sh.key) + '">Open shift</button>' : '') + (c.kind === 'inactive' && c.assignment ? '<button class="btn sm" data-act="unassign" data-key="' + esc(c.assignment) + '">Remove</button>' : '') + '</div></div>';
    };
    return head + '<div class="split"><section class="panel col-main" style="gap:0"><div class="panel-h"><span class="lbl">Not confirmed available</span><span class="badge ' + (open.length ? '' : 'soft') + '">' + open.length + '</span></div>' +
      (open.length ? open.map(item).join('') : '<div class="panel-b"><div class="note ok">Everyone scheduled ' + (scopeMonth ? 'in ' + C.fmtMonth(u.month) : 'on upcoming shifts') + ' has said yes, or you have decided.</div></div>') +
      (done.length ? '<div class="panel-h" style="border-top:1px solid var(--line-soft)"><button class="btn xs ghost" data-act="toggleAcked">' + (u.showAcked ? 'Hide' : 'Show') + ' ' + plural(done.length, 'decision') + ' you made</button></div>' + (u.showAcked ? done.map(item).join('') : '') : '') + '</section>' +
      '<section class="panel col-side" style="gap:0"><div class="panel-h"><span class="lbl">Scheduling problems</span><span class="badge ' + (probs.length ? '' : 'soft') + '">' + probs.length + '</span></div>' +
      (probs.length ? probs.map(probItem).join('') : '<div class="panel-b"><div class="note ok">No overlaps, long days, unwanted doubles or inactive students.</div></div>') + '</section></div>';
  },

  /* ---------------- response grid */
  responses() {
    const M = App.M, u = App.ui, all = H.monthShifts().filter(s => !s.cancelled);
    if (!all.length) return '<div class="panel empty">No shifts in ' + C.fmtMonth(u.month) + '.</div>';
    // Only shifts that need sign-ups (2.9.0, R-03): short, or no backup.
    const sign = {}; all.forEach(sh => { sign[sh.key] = H.sign(sh); });
    const needy = all.filter(sh => sign[sh.key].level === 'short' || sign[sh.key].level === 'nobackup');
    const shifts = u.onlyShort ? needy : all;
    const upcoming = all.filter(s => s.end && C.notOver(M, s));
    let students = M.students.filter(s => s.active && (u.availSchool === 'All' || s.school === u.availSchool));
    const missing = s => upcoming.filter(sh => H.avail(s.key, sh.key).code === 'R').length;
    if (u.onlyMissing) students = students.filter(s => missing(s) > 0);
    const nonResp = M.students.filter(s => s.active && missing(s) > 0);
    const head = '<tr><th class="rh" style="min-width:150px"><span class="lbl">Student</span></th><th style="min-width:96px"><span class="lbl">Answered</span></th>' + shifts.map(sh => {
      const n = M.students.filter(s => s.active && H.avail(s.key, sh.key).code === 'A').length;
      return '<th style="min-width:92px"><button class="colhead" data-act="gotoShift" data-shift="' + esc(sh.key) + '"><span class="coldate">' + esc(C.fmtDate(sh.date)) + '</span><span class="colname">' + esc(sh.label) + '</span><span class="colfill">' + n + ' available</span>' + (H.signTag(sh, sign[sh.key]) ? '<span class="colsign">' + H.signTag(sh, sign[sh.key]) + '</span>' : '') + '</button></th>';
    }).join('') + '</tr>';
    const body = students.map(s => {
      const answered = shifts.filter(sh => H.avail(s.key, sh.key).code !== 'R').length;
      const last = shifts.map(sh => (M.formAnswers[s.key + '|' + sh.key] || {})['Response At'] || '').sort().pop();
      return '<tr><td class="rh" data-dbl="openPerson" data-student="' + esc(s.key) + '" data-dbl-tip="open their People card"><b>' + esc(s.name) + '</b> <span class="muted" style="font-size:13px">' + esc(s.school) + '</span></td>' +
        // R-45 part 4a (3741): "7 of 7" only when something is missing; a student who answered every shift shows only the day they last answered
        '<td style="padding:0 8px;font-size:13px"' + (answered === shifts.length ? ' data-resp-all' : '') + '>' + (answered === shifts.length ? '' : '<span class="tag ' + (answered ? 'outline' : 'R') + '">' + answered + ' of ' + shifts.length + '</span>') + (last ? '<div class="muted" style="font-size:12px;margin-top:2px">' + esc(C.fmtDate(last, { weekday: false })) + '</div>' : '') + '</td>' +
        shifts.map(sh => {
          const a = H.avail(s.key, sh.key), asg = C.studentsOnShift(M, sh)[s.key];
          const label = s.name + ', ' + C.fmtDate(sh.date) + ': ' + H.availLabel(a) + (a.double ? ' (asked to work both shifts)' : '') + (asg ? ' — scheduled' : '');
          return '<td><button class="rcell' + (a.source === 'override' ? ' man' : '') + (asg ? ' asg' : '') + '" data-act="respCell" data-student="' + esc(s.key) + '" data-shift="' + esc(sh.key) + '" data-dbl="openShiftRole" data-dbl-tip="open the shift" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + dot(a.code + ' big') + (a.double ? '<span class="dbl" aria-hidden="true">×2</span>' : '') + '</button></td>';
        }).join('') + '</tr>';
    }).join('');
    return '<section class="panel" style="overflow:hidden"><div class="panel-h"><span class="lbl">' + esc(C.fmtMonth(u.month)) + '</span>' +
      // 2.95.0 (fresh-eyes check, CR13, 1/4; 2402): with everyone answered the line says so and the two buttons for chasing answers step aside
      (nonResp.length ? '<span class="muted" style="font-size:14px">' + plural(nonResp.length, 'student') + ' still missing answers for upcoming shifts</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="copyNonResp">' + icon('copy') + 'Copy their emails' + (u.availSchool && u.availSchool !== 'All' ? ' (' + esc(u.availSchool) + ')' : '') + '</button>' +
      '<button class="btn sm primary" data-act="remindNonResp">' + icon('mail') + 'Remind them…</button></div>' :
      '<span class="muted" style="font-size:14px" data-all-answered>Everyone has answered for upcoming shifts: nothing to chase. The grid shows who can work each shift.</span></div>') +
      Views.availability.lastReminder() +
      '<div class="panel-b row" style="padding-bottom:8px"><div class="seg" role="group" aria-label="School">' + ['All'].concat(M.db.Lists.map(l => l.Schools).filter(Boolean)).map(k => '<button class="' + (u.availSchool === k ? 'on' : '') + '" data-act="availSchool" data-v="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
      '<label class="check"><input type="checkbox" data-change="onlyMissing"' + (u.onlyMissing ? ' checked' : '') + '>Only students missing answers</label>' +
      '<label class="check"><input type="checkbox" data-change="onlyShort"' + (u.onlyShort ? ' checked' : '') + '>Only shifts that need sign-ups' + (needy.length ? ' (' + needy.length + ')' : '') + '</label>' +
      '<div class="legend"><span>' + dot('A') + 'Available</span><span>' + dot('R') + 'No response</span><span>' + dot('N') + 'Not available</span><span><span class="dot" style="background:var(--tally);width:6px;height:6px"></span>Recorded by you</span><span><span class="dot" style="box-shadow:0 0 0 2px var(--accent-text)"></span>Scheduled</span><span><span class="dbl" style="position:static">×2</span> asked for both shifts</span></div></div>' +
      (u.onlyShort && !shifts.length ? '<div class="panel-b"><div class="note ok">No upcoming ' + esc(C.fmtMonth(u.month)) + ' shift is short on Yes answers.</div></div>' :
      '<div class="scroll-x" data-keep="rgrid"><table class="rtable' + (shifts.length < 5 ? ' few' : '') + '"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="99" class="empty">Nobody matches the filter.</td></tr>') + '</tbody></table></div>') +
      '<div class="panel-b muted" style="font-size:13px;padding-top:8px">Click a dot to record an answer someone gave you outside the form. Your entry wins over the form until you clear it.</div></section>';
  },

  /* ---------------- overrides */
  overrides() {
    const M = App.M, rows = (M.db['Availability Overrides'] || []).slice().sort((a, b) => (b['Recorded At'] || '').localeCompare(a['Recorded At'] || ''));
    const r = App.ui.ovr || {};
    const upcoming = M.activeShifts.filter(s => s.end && C.notOver(M, s));
    const form = '<section class="panel col-side"><div class="panel-h"><span class="lbl">Record an answer</span></div><div class="panel-b stack">' +
      '<p class="muted" style="margin:0;font-size:14px">For a text, email, ParentSquare message or hallway conversation. It overrides the form answer for that one shift.</p>' +
      '<label class="field">Student<select id="ovStu" class="sel" data-change="ovr" data-k="stu" data-fid="ovStu">' + opt('', 'Choose a student', r.stu) + M.students.filter(s => s.active).map(s => opt(s.key, s.name + ' (' + s.school + ')', r.stu)).join('') + '</select></label>' +
      '<label class="field">Shift<select id="ovSh" class="sel" data-change="ovr" data-k="sh" data-fid="ovSh">' + opt('', 'Choose a shift', r.sh) + upcoming.map(s => opt(s.key, C.fmtDate(s.date) + ' — ' + s.label, r.sh)).join('') + '</select></label>' +
      '<div class="grid-2"><label class="field">Answer<select id="ovAns" class="sel" data-change="ovr" data-k="ans" data-fid="ovAns">' + ['Not Available', 'Available'].map(x => opt(x, x, r.ans || 'Not Available')).join('') + '</select></label>' +
      '<label class="field">How they told you<select id="ovCh" class="sel" data-change="ovr" data-k="ch" data-fid="ovCh">' + ['Text', 'Email', 'In person', 'ParentSquare', 'Other'].map(x => opt(x, x, r.ch || 'Text')).join('') + '</select></label></div>' +
      '<label class="field">Note <span class="hint">Optional, e.g. "family trip"</span><input id="ovNote" class="inp" data-change="ovr" data-k="note" data-fid="ovNote" value="' + esc(r.note || '') + '"></label>' +
      (r.stu && r.sh ? '<div class="note">Form answer now: ' + esc(H.availLabel(H.avail(r.stu, r.sh))) + (C.studentsOnShift(M, M.shiftByKey[r.sh])[r.stu] ? ' · scheduled on this shift' : '') + '</div>' : '') +
      '<button class="btn primary" data-act="saveOverride"' + (r.stu && r.sh ? '' : ' disabled') + '>Record answer</button></div></section>';
    const list = '<section class="panel col-main"><div class="panel-h"><span class="lbl">Recorded answers</span><span class="badge soft">' + rows.length + '</span></div>' +
      (rows.length ? '<div class="scroll-x"><table class="tbl"><thead><tr><th>Student</th><th>Shift</th><th>Answer</th><th>How</th><th>Note</th><th>Recorded</th><th></th></tr></thead><tbody>' +
        rows.map(o => { const sh = M.shiftByKey[o['Shift Key']]; const act = o.Status === 'Active';
          return '<tr' + (act ? '' : ' style="opacity:.6"') + '><td><b>' + esc(H.stu(o['Student Key']).name) + '</b></td><td>' + (sh ? esc(C.fmtDate(sh.date)) + ' · ' + esc(sh.label) : esc(o['Shift Key'])) + '</td><td>' + tag(o.Answer, o.Answer === 'Available' ? 'A' : 'N') + '</td><td>' + esc(o.Channel) + '</td><td>' + esc(o.Note) + '</td><td>' + esc(C.fmtDate(o['Recorded At'])) + '</td>' +
            '<td><button class="btn xs" data-act="toggleOverride" data-key="' + esc(o['Override Key']) + '">' + (act ? 'Resolve' : 'Reopen') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' :
        '<div class="panel-b muted">Nothing recorded yet.</div>') + '</section>';
    return '<div class="split">' + list + form + '</div>';
  },

  /* ---------------- skills check-in (self-report) */
  checkin() {
    const M = App.M, f = (M.db.Forms || []).find(x => x['School Year'] === M.year && x['Form Group'] === 'Skills Check-in');
    const who = Object.keys(M.selfReports), act = M.students.filter(s => s.active).length;
    const doubles = M.students.filter(s => s.active && (M.selfReports[s.key] || {}).Doubles);
    return '<section class="panel" style="flex:1 1 380px"' + Views.availability.formDbl('Skills Check-in') + '><div class="panel-h"><span class="dbl-n" style="font-size:20px;font-weight:700">Skills check-in</span>' + (f ? tag(f.State || 'Linked', 'ok') : tag('Not created', 'outline')) + '</div><div class="panel-b stack">' +
      '<p class="muted" style="margin:0;font-size:14px">Students rate each position (haven’t tried it → could teach it), say which they want more of, and answer whether they would work a double like both WMI shifts. Answers show on the People tab, nudge auto-fill toward what they want to learn, and the doubles answer updates Doubles OK.</p>' +
      '<dl class="kv"><dt>Answered</dt><dd>' + who.length + ' of ' + act + '</dd><dt>Doubles answers</dt><dd>' + doubles.length + '</dd></dl>' +
      '<div class="row">' + (f && /^https:\/\//.test(f['Responder URL']) ? '<a class="btn sm" href="' + esc(f['Responder URL']) + '" target="_blank" rel="noopener">Open form</a><button class="btn sm" data-act="copyText" data-text="' + esc(f['Responder URL']) + '" data-label="Form link">' + icon('copy') + 'Copy link</button>' :
        '<button class="btn sm primary" data-act="buildSelfReport">' + icon('plus') + 'Make the check-in form</button>') +
        (Api.demo && !who.length ? '<button class="btn sm ghost" data-act="sampleSelf">Try sample answers (preview only)</button>' : '') + '</div>' +
      (Api.demo && who.length ? '<div class="note" style="font-size:13px">Sample answers are in this preview copy. Discard or Reset demo removes them.</div>' : '') + '</div></section>';
  },

  /** The reminder (R-06): who gets it and the text. With a shift, only its students who haven't answered;
   * otherwise everyone missing an answer for an upcoming shift this month. Shifts short on Yes answers are named first. */
  reminder(sh) {
    const M = App.M, school = App.ui.availSchool || 'All';
    // 2.31.0 bug-check: only shifts a form students can get asks about (or a shift with no question anywhere).
    const sendIds = {}; C.studentAvailForms(M).forEach(f => { sendIds[f['Form ID']] = 1; });
    const askedOk = {}, anyQ = {}; (M.db['Form Map'] || []).forEach(q => { anyQ[q['Shift Key']] = 1; if (sendIds[q['Form ID']]) askedOk[q['Shift Key']] = 1; });
    const up = (sh ? [sh] : H.monthShifts().filter(s => !s.cancelled && s.end && C.notOver(M, s) && !s.event.tentative)).filter(x => askedOk[x.key] || !anyQ[x.key]);
    const missing = s => up.filter(x => H.avail(s.key, x.key).code === 'R');
    const students = M.students.filter(s => s.active && (sh || school === 'All' || s.school === school) && missing(s).length).map(s => s.key);
    const open = up.filter(x => students.some(k => H.avail(k, x.key).code === 'R'));
    const need = x => { const g = H.sign(x); return g.level === 'short' ? ' (we need ' + plural(g.short, 'more Yes', 'more Yes answers') + ')' : g.level === 'nobackup' ? (g.spare ? ' (we’d like ' + (g.want - g.spare) + ' more Yes)' : ' (no backup yet)') : ''; };
    // 2.31.0: only forms students may get (never one in testing), that ask about one of these shifts.
    const asks = {}; (M.db['Form Map'] || []).forEach(q => { (asks[q['Form ID']] = asks[q['Form ID']] || {})[q['Shift Key']] = 1; });
    const forms = C.studentAvailForms(M).filter(f => open.some(x => (asks[f['Form ID']] || {})[x.key]));
    const month = C.fmtMonth(App.ui.month).split(' ')[0];
    // 2.22.0 (decision 618): one reminder text, the automatic reminder's (Setup › Scheduled emails): {program}, {forms} (the links) and {shifts} (what's still open).
    const R = C.reminderOptions(M.settings), prog = String(M.settings['Program Name'] || 'PiRaiders');
    const shiftList = (sh ? [sh] : open).map(x => '- ' + C.fmtDate(x.date) + ': ' + x.label + need(x)).join('\n');
    const links = C.formLinkLines(forms) || '(no open availability form)';
    let text = String(R.message).replace(/\{program\}/g, () => prog).replace(/\{forms\}/g, () => links).replace(/\{shifts\}/g, () => shiftList);
    if (R.message.indexOf('{shifts}') < 0 && shiftList) {  // before a short sign-off ("Thanks!"), not after it (bug-check)
      const parts = text.split(/\n\n/), last = parts.length > 1 && parts[parts.length - 1].length <= 40 && !/https?:/.test(parts[parts.length - 1]) ? parts.pop() : '';
      text = parts.concat(['Still waiting on answers for:\n' + shiftList]).concat(last ? [last] : []).join('\n\n');
    }
    if (R.message.indexOf('{forms}') < 0 && forms.length) text += '\n\n' + links;
    const subject = String(R.subject).replace(/\{program\}/g, () => prog);
    return { students, shifts: open, text, subject, forms };
  },
  /** When you last emailed a reminder this month (from the Messages tab). */
  lastReminder() {
    const r = Compose.rows('Reminder').filter(x => x.Month === App.ui.month && x.Action === 'Emailed')[0];
    return r ? '<div class="panel-b muted" style="font-size:13px;padding-top:0">Last reminder emailed ' + esc(C.fmtDate(String(r['Sent At'] || r['Updated At']).slice(0, 10))) + (r.Recipients ? ' · ' + esc(r.Recipients) : '') + '.</div>' : '';
  },
  /** Double-click a form card: Setup › Google Forms and Drive, on that form's row (2.9.0). */
  formDbl(g) { return ' data-dbl="go" data-tab="setup" data-ui-setup-view="forms" data-to="' + esc('.fh-row[data-fh="' + cssv(g) + '"]') + '" data-dbl-tip="Settings › Crews › Forms"'; },

  /* ---------------- forms */
  forms() {
    const M = App.M, forms = (M.db.Forms || []).filter(f => f['School Year'] === M.year && !C.isHiringForm(f['Form Group']));  // hiring forms live in Hiring
    const map = M.db['Form Map'] || [], crew = C.crewFormOf(M.db, M.year), act = M.students.filter(s => s.active).length;
    const upcoming = M.activeShifts.filter(s => s.end && C.notOver(M, s) && !s.event.tentative);
    const keysOn = f => { const k = {}; if (f) map.forEach(q => { if (q['Form ID'] === f['Form ID']) k[q['Shift Key']] = 1; }); return k; };
    // 2.31.0 (R-23): the Crew form, then any older Games or Extra Dates form this year still has.
    // 2.126.0 (R-133, 2959, 2960): an older form the Crew form replaced gets no card of its own: one line on the Crew form's card that opens to them.
    const replaced = C.formsReplaced(M.db, M.year), repIds = new Set(replaced.map(f => f['Form ID']));
    const groups = ['Crew'].concat(['Games', 'Extra Dates'].filter(g => forms.some(f => f['Form Group'] === g && !repIds.has(f['Form ID']))));
    const answered = g => new Set((M.db.Availability || []).filter(a => a['Source Form'] === g).map(a => a['Student Key'])).size;
    const oldName = g => g === 'Skills Check-in' ? 'the skills check-in' : g;
    const names = replaced.map(f => oldName(f['Form Group'])).filter((n, i, a) => a.indexOf(n) === i),  // bug-check: a group twice reads once
      nameList = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    const oldLine = !replaced.length ? '' : '<div class="note" data-av-replaced>Replaces ' + esc(nameList) + ' (closed). Their answers stay.' +
      '<details class="set-how" style="margin-top:4px" data-det="av-old"' + (HR.det('av-old') ? ' open' : '') + '><summary>Show the old forms</summary><ul style="margin:4px 0 0;padding-left:16px">' + replaced.map(f => '<li data-av-old="' + esc(f['Form Group']) + '"><b>' + esc(f['Form Group'] === 'Skills Check-in' ? 'Skills check-in' : f['Form Group']) + '</b> · closed' + (f['Form Group'] === 'Skills Check-in' ? '' : ' · ' + plural(answered(f['Form Group']), 'student') + ' answered') +
        (/^https:\/\//.test(f['Responder URL']) ? ' <a class="btn xs" href="' + esc(f['Responder URL']) + '" target="_blank" rel="noopener">Open form</a>' : '') + '</li>').join('') + '</ul></details></div>';
    const cards = groups.map(g => {
      const f = forms.find(x => x['Form Group'] === g && !repIds.has(x['Form ID'])), on = keysOn(f), isCrew = g === 'Crew';
      const q = Object.keys(on).length;
      const emails = new Set((M.db.Availability || []).filter(a => a['Source Form'] === g).map(a => a['Student Key'])).size;
      const miss = f && C.formState(f) !== 'closed' ? upcoming.filter(s => (isCrew || s.form === g) && (!on[s.key] || (M.formRetimed && M.formRetimed[s.key]))) : [];
      const st = !f ? tag('Not created', 'warn') : C.formState(f) === 'testing' ? tag('Testing only', 'warn') : tag(f.State || 'Linked', f.State === 'Linked' ? 'ok' : 'outline');
      const desc = isCrew ? 'One form for every shift: a page per month, then the skills check-in.' : g === 'Games' ? 'Games against another school.' : 'Training, ceremonies, tournaments and other one-off dates.';
      const note = !f ? (isCrew ? '<div class="note">Make it below. It replaces the Games, Extra Dates and skills check-in forms.</div>' : '') :
        C.formState(f) === 'closed' ? '<div class="note">Closed' + (!isCrew && crew && C.formState(crew) !== 'closed' ? ': replaced by the Crew form' : '') + '. Answers it gave stay.</div>' :
        (C.formState(f) === 'testing' ? '<div class="note warn">Testing only: students aren’t sent this link. <button class="linkish" data-act="go" data-tab="setup" data-ui-setup-view="forms" data-to=".fh-row[data-fh=&quot;Crew&quot;]">Settings › Crews › Forms</button></div>' : '') +
        (miss.length ? '<div class="note warn">' + plural(miss.length, 'upcoming shift is', 'upcoming shifts are') + ' not on this form (or ' + (miss.length === 1 ? 'has' : 'have') + ' a new time): ' + esc(miss.slice(0, 4).map(s => C.fmtDate(s.date, { weekday: false }) + ' ' + s.label).join(', ')) + (miss.length > 4 ? '…' : '') + '</div>' : '<div class="note ok">Every upcoming ' + (isCrew ? '' : g.toLowerCase() + ' ') + 'shift is on the form.</div>');
      const checkin = isCrew && f ? '<dt>Skills check-in</dt><dd>' + Object.keys(M.selfReports).length + ' of ' + act + '</dd>' : '';
      return '<section class="panel" style="flex:1 1 380px"' + Views.availability.formDbl(g) + '><div class="panel-h"><span class="dbl-n" style="font-size:20px;font-weight:700">' + esc(isCrew ? 'Crew form' : g) + '</span>' + st + '</div><div class="panel-b stack">' +
        '<p class="muted" style="margin:0;font-size:14px">' + desc + '</p>' +
        '<dl class="kv"><dt>Shift questions</dt><dd>' + q + '</dd><dt>Students answered</dt><dd>' + emails + ' of ' + act + '</dd>' + checkin + '<dt>Last synced</dt><dd>' + esc(f && f['Last Synced At'] ? C.fmtDate(f['Last Synced At']) + ' ' + C.fmtTime(f['Last Synced At']) : '—') + '</dd></dl>' + note +
        '<div class="row">' + (isCrew ? '<button class="btn sm" data-act="formPic" data-fid="av-formpic">' + (f ? 'See it as a student…' : 'See what students would get…') + '</button>' : '') +  // R-133 part 2 (3379, 3386)
        (f && /^https:\/\//.test(f['Responder URL']) ? '<a class="btn sm" href="' + esc(f['Responder URL']) + '" target="_blank" rel="noopener">Open form</a><button class="btn sm" data-act="copyText" data-text="' + esc(f['Responder URL']) + '" data-label="Form link">' + icon('copy') + 'Copy link</button>' : '') +
        (f && /^https:\/\//.test(f['Edit URL']) ? '<a class="btn sm ghost" href="' + esc(f['Edit URL']) + '" target="_blank" rel="noopener">Edit in Forms</a>' : '') + '</div>' + (isCrew ? oldLine : '') + '</div></section>';  // 5-second test: under the Crew form's own buttons
    }).join('');
    const crewMiss = crew ? upcoming.filter(s => { const on = keysOn(crew); return !on[s.key] || (M.formRetimed && M.formRetimed[s.key]); }).length : 0;
    return '<div class="row" style="align-items:stretch;gap:16px">' + cards + (crew ? '' : this.checkin()) + '</div>' +
      '<section class="panel" style="margin-top:16px"><div class="panel-h"><span class="lbl">Keep forms current</span></div><div class="panel-b stack">' +
      '<p style="margin:0">Students answer once and can edit later. <b>Add new shifts</b> puts each upcoming shift that isn’t on the Crew form yet on its month’s page, and puts the new time on the question of a shift that moved (answers are never touched; answers for the old time stay marked until the student answers again). Shifts that are over stop being required. <b>Sync answers now</b> reads new and edited responses straight from Google Forms; it also runs on its own when the app opens if the last sync is over 10 minutes old.</p>' +
      '<div class="row"><button class="btn primary" data-act="buildForms"' + (crew && C.formState(crew) === 'closed' ? ' disabled title="The Crew form is closed"' : '') + '>' + icon('plus') + (crew ? 'Add ' + plural(crewMiss, 'new shift') + ' to the Crew form' : 'Make the ' + esc(M.year) + ' Crew form') + '</button><button class="btn" data-act="syncForms">' + icon('refresh') + 'Sync answers now</button></div>' +
      '<p class="muted" style="margin:0;font-size:13px">Tentative events (dates not confirmed) stay off the forms until you confirm them in Events.</p></div></section>';
  }
};

Object.assign(Act, {
  availView(el) { App.ui.availView = el.dataset.v; App.persistUI(); UI.render(); },
  decideScope(el) { App.ui.decideScope = el.dataset.v; App.persistUI(); UI.render(); },
  toggleAcked() { App.ui.showAcked = !App.ui.showAcked; UI.render(); },
  availSchool(el) { App.ui.availSchool = el.dataset.v; App.persistUI(); UI.render(); },
  onlyMissing(el) { App.ui.onlyMissing = el.checked; App.persistUI(); UI.render(); },
  review(el) {
    const k = el.dataset.student, sh = el.dataset.shift, av = H.avail(k, sh);
    const n = Store.commit((el.dataset.d === 'Keep anyway' ? 'It’s fine' : el.dataset.d) + ': ' + H.stu(k).name, tx => tx.put('Availability Reviews', { 'Student Key': k, 'Shift Key': sh, 'School Year': App.M.year, 'Reviewed Answer': av.answer, Decision: el.dataset.d, 'Reviewed At': App.now() }));
    if (n && el.closest && el.closest('[data-conf]')) Act._nextConflict(sh, 'Done: ' + H.short(k) + ', ' + (el.dataset.d === 'Keep anyway' ? 'it’s fine' : el.dataset.d) + '.');  // 2.94.0 (2349; 5-second test: says it's done)
  },
  unreview(el) { Store.commit('Undo decision', tx => tx.del('Availability Reviews', el.dataset.student + '|' + el.dataset.shift)); },
  confirmByText(el) { Act._override(el.dataset.student, el.dataset.shift, 'Available', 'Text', 'Confirmed outside the form', !!(el.closest && el.closest('[data-conf]'))); },
  _override(stu, sh, answer, channel, note, chain, said) {  // R-129 part 3: said = the message Schedule's menu shows instead
    const M = App.M;
    const n = Store.commit('Record ' + answer.toLowerCase() + ' for ' + H.stu(stu).name, tx => {
      (M.db['Availability Overrides'] || []).filter(o => o['Student Key'] === stu && o['Shift Key'] === sh && o.Status === 'Active').forEach(o => tx.patch('Availability Overrides', o['Override Key'], { Status: 'Resolved', 'Resolved At': App.now() }));
      tx.put('Availability Overrides', { 'Override Key': H.newKey('Availability Overrides'), 'School Year': M.year, 'Student Key': stu, 'Shift Key': sh, Answer: answer, Channel: channel, Note: note || '', Status: 'Active', 'Recorded At': App.now(), 'Resolved At': '' });
    });
    if (n && chain) { Act._nextConflict(sh, 'Done: ' + H.short(stu) + ', ' + answer.toLowerCase() + ' recorded.'); return; }  // 2.94.0 (2349)
    if (n) UI.toast(said || H.stu(stu).name + ': ' + answer + ' recorded for ' + M.shiftByKey[sh].label + '.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 8): after a decision on Needs a decision, its message offers Next: the next conflict
   * (first name, last initial, the shift), in the list's own order and range; when none is left and a Remove opened a role on the way, Next opens
   * that role on Crews › Schedule. Next only opens; it never decides anything. said = what the decision did (the message's first words). */
  _nextConflict(shKey, said, opened) {
    const M = App.M, u = App.ui, scopeMonth = u.decideScope !== 'all' && u.decideScope !== 'year';
    if (opened) App.tmp.decOpened = (App.tmp.decOpened || []).concat([opened]);
    const left = C.openConflicts(M, { upcomingOnly: u.decideScope !== 'year', month: scopeMonth ? u.month : '' }), acts = [{ label: 'Undo', run: () => Store.undoStep() }];
    if (left.length) {
      const c = left[0], s2 = M.shiftByKey[c.shift];
      acts.push({ label: 'Next: ' + H.short(c.student) + ', ' + C.fmtDate(s2.date) + ' ' + s2.label, run: () => UI.goTo({ tab: 'availability', ui: { availView: 'decide' }, to: '.conf[data-conf="' + cssv(c.student + '|' + c.shift) + '"]' }) });
      UI.toast(said + ' ' + plural(left.length, 'conflict') + ' left: ' + H.short(c.student) + ' is next.', '', 9000, acts); return;
    }
    const role = (App.tmp.decOpened || []).map(o => ({ o, sh: M.shiftByKey[o.shift] })).filter(x => x.sh && !x.sh.cancelled && C.notOver(M, x.sh) && !C.slotsFor(M, x.sh)[x.o.role])[0];
    App.tmp.decOpened = null;
    if (role) acts.push({ label: 'Next: fill ' + H.role(role.o.role).name + ' on ' + C.fmtDate(role.sh.date), run: () => UI.goTo({ tab: 'schedule', ui: { month: role.sh.month, shiftKey: role.sh.key, schedView: 'shift', sel: '' }, rebuild: true, to: '.slot[data-shift="' + cssv(role.sh.key) + '"][data-role="' + cssv(role.o.role) + '"]' }) });
    UI.toast(said + ' All conflicts decided.', '', 9000, acts);
  },
  replace(el) {
    const a = App.M.assignments.find(x => x.key === el.dataset.key); if (!a) return;
    const sh = App.M.shiftByKey[a.shift];
    const open = () => {
      // The open role is outlined in green (2.9.0); the cursor goes to the student search.
    UI.goTo({ tab: 'schedule', ui: { schedView: 'shift', month: sh.month, shiftKey: sh.key, sel: '', poolSort: 'hours', showUnavailable: false, poolQuery: '' }, to: '.slot[data-shift="' + cssv(sh.key) + '"][data-role="' + cssv(a.role) + '"]', focus: false });
    const q = $('#poolSearch'); if (q) try { q.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
    UI.toast(H.role(a.role).name + ' is open. Students at the top of the list have the fewest hours.', '', 5000, { label: 'Undo', run: () => Store.undoStep() });
    };
    // 2.28.0 (R-07, decision 859): a posted name asks who covers; left open, you land on the shift as before.
    if (COVER.posted(a)) { COVER.ask(a).then(ok => { const s = C.slotsFor(App.M, App.M.shiftByKey[a.shift])[a.role]; if (ok && !s) open(); else UI.render(); }); return; }
    Store.commit('Remove ' + H.stu(a.student).name + ' to replace', tx => H.unassign(tx, a.key));
    open();
  },
  respCell(el) {
    const k = el.dataset.student, sh = el.dataset.shift, M = App.M, a = H.avail(k, sh), f = M.formAnswers[k + '|' + sh];
    UI.pop(el, '<div class="pop-t">' + esc(H.stu(k).name) + ' · ' + esc(M.shiftByKey[sh].label) + '<br>Form: ' + esc(f ? f.Answer + ' (' + C.fmtDate(f['Response At']) + ')' : 'no answer') + (a.source === 'override' ? '<br>Recorded by you: ' + esc(a.answer) : '') + '</div>' +
      '<button data-act="quickOverride" data-student="' + esc(k) + '" data-shift="' + esc(sh) + '" data-v="Not Available">' + dot('N') + 'Record Not available</button>' +
      '<button data-act="quickOverride" data-student="' + esc(k) + '" data-shift="' + esc(sh) + '" data-v="Available">' + dot('A') + 'Record Available</button>' +
      (a.source === 'override' ? '<button data-act="clearOverride" data-student="' + esc(k) + '" data-shift="' + esc(sh) + '">' + icon('minus') + 'Remove my entry (use the form)</button>' : ''));
  },
  quickOverride(el) { UI.closePop(); Act._override(el.dataset.student, el.dataset.shift, el.dataset.v, 'Other', ''); },
  clearOverride(el) {
    UI.closePop();
    const rows = (App.M.db['Availability Overrides'] || []).filter(o => o['Student Key'] === el.dataset.student && o['Shift Key'] === el.dataset.shift && o.Status === 'Active');
    Store.commit('Remove recorded answer', tx => rows.forEach(o => tx.patch('Availability Overrides', o['Override Key'], { Status: 'Resolved', 'Resolved At': App.now() })));
  },
  ovr(el) { App.ui.ovr = Object.assign({}, App.ui.ovr, { [el.dataset.k]: el.value }); UI.render(); },
  saveOverride() { const r = App.ui.ovr || {}; if (!r.stu || !r.sh) return; Act._override(r.stu, r.sh, r.ans || 'Not Available', r.ch || 'Text', r.note || ''); App.ui.ovr = { ch: r.ch, ans: r.ans }; UI.render(); },
  toggleOverride(el) {
    const o = Store.get('Availability Overrides', el.dataset.key); if (!o) return;
    const act = o.Status === 'Active';
    Store.commit((act ? 'Resolve' : 'Reopen') + ' recorded answer', tx => {
      // Only one recorded answer per student and shift is active at a time.
      if (!act) (App.M.db['Availability Overrides'] || []).filter(x => x !== o && x['Student Key'] === o['Student Key'] && x['Shift Key'] === o['Shift Key'] && x.Status === 'Active').forEach(x => tx.patch('Availability Overrides', x['Override Key'], { Status: 'Resolved', 'Resolved At': App.now() }));
      tx.patch('Availability Overrides', o['Override Key'], { Status: act ? 'Resolved' : 'Active', 'Resolved At': act ? App.now() : '' });
    });
  },
  copyNonResp() {
    const M = App.M, up = H.monthShifts().filter(s => !s.cancelled && s.end && C.notOver(M, s));
    const school = App.ui.availSchool || 'All';
    const list = M.students.filter(s => s.active && (school === 'All' || s.school === school) && up.some(sh => H.avail(s.key, sh.key).code === 'R'));
    if (!list.length) { UI.toast('Everyone' + (school === 'All' ? '' : ' at ' + school) + ' has answered.'); return; }
    UI.copy(list.map(s => s.email).filter(Boolean).join(', '), null, plural(list.length, 'email address', 'email addresses'));
  },
  onlyShort(el) { App.ui.onlyShort = el.checked; App.persistUI(); UI.render(); },
  /** R-06 (2.9.0): remind students who haven't answered, from the message composer (Copy for ParentSquare, or email on Bcc).
   * data-shift: only that shift's students; otherwise everyone missing an answer for an upcoming shift this month (and school filter). */
  remindNonResp(el) {
    const M = App.M, sh = el && el.dataset && el.dataset.shift ? M.shiftByKey[el.dataset.shift] : null;
    const r = Views.availability.reminder(sh);
    if (r.students.length && !r.forms.length) { const crew = C.crewFormOf(M.db, M.year); UI.toast(crew && String(crew.State).toLowerCase() === 'testing' ? 'The Crew form is in testing, so there is no link to send students. Let students see it in Settings › Crews › Forms.' : 'No open form asks about these shifts (Settings › Crews › Forms).', 'err', 9000); return; }  // bug-check
    if (!r.students.length) { UI.toast(sh ? 'Everyone has answered for ' + sh.label + '.' : 'Everyone' + (App.ui.availSchool && App.ui.availSchool !== 'All' ? ' at ' + App.ui.availSchool : '') + ' has answered.'); return; }
    Compose.open({ purpose: 'Reminder', month: App.ui.month, since: '9999', reuse: Compose.take('Reminder'), title: 'Remind ' + plural(r.students.length, 'student') + (sh ? ' · ' + sh.label : ''), body: null, students: r.students,
      copy: 'Copy text', email: 'Email the reminder', defaults: { subject: r.subject, intro: r.text, closing: '' } });
  },
  copyText(el) { UI.copy(el.dataset.text, null, el.dataset.label); },
  async buildForms() {
    UI.toast('Updating forms…');
    try { const r = await Api.buildForms(App.viewYear); if (r.db) { Store.rebase(r.db, r.revision); App.rebuild(); } UI.render(); UI.toast(r.message || 'Forms updated.'); Act.crewAfterBuild(false); }
    catch (e) { UI.toast('Couldn’t update forms: ' + e.message, 'err'); Act.crewAfterBuild(true); }  // 2.33.0 (R-42): check the Crew form either way
  },
  syncForms() { App.syncForms(false); },
  async buildSelfReport() {
    UI.toast('Making the check-in form…');
    try { const r = await Api.buildSelfReport(App.viewYear); if (r.db) { Store.rebase(r.db, r.revision); App.rebuild(); } UI.render(); UI.toast(r.message || 'Done.', '', 9000); }
    catch (e) { UI.toast('Couldn’t make the form: ' + e.message, 'err'); }
  },
  /** Preview only: made-up check-in answers so you can see how self-reports show up. Never in the real app. */
  sampleSelf() {
    if (!Api.demo) return;
    const M = App.M, now = App.now(), comfort = C.SELF_COMFORT, interest = C.SELF_INTEREST;
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    Store.commit('Sample check-in answers (preview)', tx => M.students.filter(s => s.active).forEach(s => {
      const S = App.SK.byStudent[s.key];
      App.SK.order.forEach(g => {  // 2.53.0 (R-79): the board's positions (an assistant seat has no level of its own)
        const gi = S.groups[g], lvl = C.levelRank(gi.level), drift = rnd() < 0.25 ? 1 : rnd() < 0.15 ? -1 : 0;
        tx.put('Self Reports', { 'Student Key': s.key, 'School Year': M.year, Topic: g, Answer: comfort[Math.max(0, Math.min(3, lvl + drift))], Interest: interest[gi.unlocked && lvl < 2 ? (rnd() < 0.6 ? 0 : 1) : rnd() < 0.2 ? 2 : 1], 'Response At': now, Email: s.email, 'Synced At': now });
      });
      const ix = parseInt(s.key.replace(/\D/g, ''), 10) || 0, note = ['I want to shadow Replay', 'Thursdays are hard (practice)', 'More Graphics please', 'Can I try Director?', 'I want to shadow Replay'][ix % 5];  // no rnd(): the other sample answers stay as they were  // 2.80.0 (R-107): "Anything else?" (last month, for the monthly summary)
      if (ix % 2) tx.put('Self Reports', { 'Student Key': s.key, 'School Year': M.year, Topic: 'Notes', Answer: note, Interest: '', 'Response At': C.addDays(now.slice(0, 8) + '01', -5) + 'T08:00', Email: s.email, 'Synced At': now });
      tx.put('Self Reports', { 'Student Key': s.key, 'School Year': M.year, Topic: 'Doubles', Answer: ['Yes, happy to', 'Ask me first', 'No'][s.doubles === 'Yes' ? 0 : rnd() < 0.7 ? 1 : 2], Interest: '', 'Response At': now, Email: s.email, 'Synced At': now });
    }));
    UI.toast('Sample answers added to this preview. Look at People › Skills board and Skill notices.', '', 7000);
  }
});
