/* 2.81.0 (R-111): Check-in › Summary through a month, new or changed answers. */
/* 2.80.0 (R-107, 2046–2047): People › Check-in › Monthly summary (ckSum, ckMake): Claude's summary of the "Anything else?" answers, without names. */
/* 2.54.0 (his notes on 1560): the header row follows the PAGE as you scroll (PINHEAD), with or without Batch edit; Edit several is now
 *   Batch edit.
 * 2.53.0 (R-79, his Nov 4 notes): the skills board's header row and names stay put as you scroll; Edit several (a tick box on each cell,
 * one level for all of them, one Undo); the Crew form's check-in beside the board (a mark where a student rates themselves differently)
 * and People › Check-in (answers by position, who hasn't answered, a chart of says vs the board); no Camera 5 Assistant or Camera
 * Assistant column (their turns count on Camera 5 and Camera, Core.assistGroups).
 * 2.52.0 (1525): no Monthly cap… button. */
/* People tab: one card per student (contact, availability, attendance, hours, skills, what they did)
 * 2.43.0 (R-30, 1242, 1289): People › Crewmates (light text only on the darkest cells, .cm-hi).
 * 2.42.0 (R-30, 1234): Hours shows Picked (got X of the Y shifts they said yes to) and Pace against the Monthly hours target.
 * and the skills board, where levels update themselves from attendance, the Work Log and shadowing.
 * 2.33.0: Email takes a message picked with Tell people › Sent › Reuse.
 * 2.11.0: a shift with no times counts as upcoming until its day is over (Core.notOver). */
'use strict';

/* Skill words, low to high: Unavailable · Open · Novice · Intermediate · Advanced.
 * Unavailable and Open say whether the position has opened for the student; the other three are levels. */
const LV = {
  cls: l => l === 'Advanced' ? 'lv-lead' : l === 'Intermediate' ? 'lv-ready' : l === 'Novice' ? 'lv-learn' : 'lv-none',
  src: gi => gi.closed ? 'Closed by you' : gi.pinned ? 'Pinned by you' : gi.raised ? 'Auto from experience' : gi.access === 'Open' && !gi.level ? 'Opened by you' : gi.source === 'You' ? 'Set by you' : gi.source ? gi.source : gi.level ? 'Auto from experience' : gi.unlocked ? 'Opened by the skill rules' : '',
  chip: (gi, compact) => {
    if (!gi) return '';
    const label = C.skillLabel(gi), shown = gi.closed ? '' : gi.level;
    return '<span class="lv ' + LV.cls(shown) + (shown ? '' : label === 'Open' ? ' open' : ' locked') + '">' + esc(label) + (gi.raised ? '<b class="lv-up" title="Raised automatically">↑</b>' : '') + (gi.pinned || gi.closed ? icon('lock', 'ico-xs') : '') + '</span>';
  }
};

const SKILL_HELP = {
  '': 'Auto: the skill rules and experience decide (removes your choice)',
  Unavailable: 'Closed for this student: auto-fill never puts them here, whatever the rules or hours say',
  Open: 'Open to learn now, even if the rules would wait (a year, the camera rotation…)',
  Novice: 'Has started: shadowed or worked it a little',
  Intermediate: 'Can work it on their own',
  Advanced: 'Can run it and teach it'
};

Views.people = {
  /** 2.16.0 (decision 503): one line about independent filming; double-click opens them in Independent › Students. */
  indLine(st) {
    const M = App.M, today = M.now.slice(0, 10), mine = C.heldSignups(M).filter(s => s.student === st.key).map(s => M.eventByKey[s.event]).filter(e => e && !e.cancelled);
    if (!mine.length && !(C.indEligible(M, st) && Object.keys(M.types).some(t => M.types[t].independent))) return '';
    const up = mine.filter(e => !C.isDate(e.date) || e.date >= today).length;
    return '<dt>Independent filming</dt><dd class="tnum"><button class="namebtn" data-act="indStu" data-key="' + esc(st.key) + '" data-dbl="indStu" data-dbl-tip="open them in Independent › Filmers">' + plural(mine.length, 'game') + (up ? ' <span class="muted" style="font-weight:400">(' + up + ' still to come)</span>' : '') + '</button></dd>';
  },
  badge() { return App.SK ? C.unreadNotices(App.SK).length : 0; },
  render() {
    const u = App.ui, v = u.peopleView || 'students', n = this.badge();
    const segs = [['students', 'Students'], ['skills', 'Skills board'], ['checkin', 'Check-in'], ['crewmates', 'Crewmates'], ['notices', 'Skill notices']];  // 2.43.0 (R-30, 1242): Crewmates; 2.53.0 (R-79): Check-in
    return '<div class="page-head"><h1 class="page-title">Skills</h1><div class="seg" role="group" aria-label="View">' +
      segs.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="peopleView" data-v="' + esc(k) + '">' + l + (k === 'notices' && n ? ' <span class="badge">' + n + '</span>' : '') + '</button>').join('') + '</div></div>' +  // row 25 part 2 (3961): each view's line under the title is Skills' Help now
      (v === 'skills' ? this.board() : v === 'checkin' ? this.checkin() : v === 'crewmates' ? this.crewmates() : v === 'notices' ? this.notices() : this.students());
  },

  /* ---------------- roster + student card */
  rowData(st) {
    const M = App.M, S = App.SK.byStudent[st.key], u = App.ui, month = u.month, byMonth = u.pPeriod === 'month', P = byMonth ? month : '';
    const rel = C.attendanceFor(M, st.key, P);
    const up = M.activeShifts.filter(s => C.notOver(M, s) && (!byMonth || s.month === month));
    const ans = up.map(s => H.avail(st.key, s.key).code), answered = ans.filter(c => c !== 'R').length;
    const groups = S ? Object.keys(S.groups).map(g => S.groups[g]) : [];
    const acts = S ? S.notices.filter(n => n.level === 'act' && !n.state).length : 0;
    const mine = C.shiftsOfStudent(M, st.key).filter(s => !s.cancelled && (!P || s.month === P));
    const planned = C.shiftsOfStudent(M, st.key).filter(s => !s.cancelled && C.notOver(M, s)).reduce((t, s) => t + s.hours, 0);
    const worked = S ? (P ? S.exp.log.filter(e => String(e.date).slice(0, 7) === P).reduce((t, e) => t + (e.hours || 0), 0) : S.hours) : 0;
    return { st, S, rel, up, answered, missing: up.length - answered, groups, acts, planned, shifts: mine.length, sched: C.round2(mine.reduce((t, s) => t + s.hours, 0)), worked: C.round2(worked),
      month: C.hoursIn(M, st.key, month), show: rel.score, ready: groups.filter(g => C.levelRank(g.level) >= 2).length, lead: groups.filter(g => g.level === 'Advanced').length };
  },
  /** 2.42.0 (R-30, 1234): picked rate (got X of the Y shifts they said yes to) and pace against the Monthly hours target. */
  pickedLines(st) {
    const M = App.M, PR = App.tmp.picked && App.tmp.picked.M === M ? App.tmp.picked.PR : (App.tmp.picked = { M, PR: C.pickedRates(M) }).PR, r = PR.by[st.key], t = PR.team.rate, pc = st.active ? C.pace(M, st.key) : null;  // 2.42.0 bug-check: no pace for someone off the crew
    return (r && r.yes ? '<dt title="Crew shifts they got, of the ones they said Available for (shifts already over this school year)">Picked</dt><dd class="tnum" data-fid="pp-picked">' + esc(C.pickedText(r)) + (t !== null ? ' <span class="muted" style="font-weight:400">(team ' + Math.round(t * 100) + '%)</span>' : '') + '</dd>' : '') +
      (pc ? '<dt title="Hours so far (worked shifts and independent games played) against the Monthly hours target times the months so far">Pace</dt><dd class="tnum" data-fid="pp-pace">' + C.fmtHours(pc.done) + ' of ' + C.fmtHours(pc.due) + ' <span class="muted" style="font-weight:400">(' + C.fmtHours(pc.target) + ' × ' + plural(pc.months, 'month') + '; ' + (Math.abs(pc.diff) < 0.5 ? 'on pace' : C.fmtHours(Math.abs(pc.diff)) + (pc.diff < 0 ? ' behind' : ' ahead')) + ')</span></dd>' : '');
  },
  /** The roster after your filters, in your sort order. */
  rosterList() {
    const M = App.M, u = App.ui, f = u.peopleFilter || 'Active', pf = u.pf || {}, q = '';  // 2.59.0 (R-81): Find is FIND's
    let list = M.students.filter(s => f === 'All' ? true : f === 'Active' ? s.active : !s.active)
      .filter(s => !pf.year || (pf.year === '4' ? (s.year || 0) >= 4 : String(s.year || '') === pf.year))
      .filter(s => !pf.grade || String(s.grade || '') === pf.grade)
      .filter(s => !pf.school || s.school === pf.school)
      .filter(s => !q || C.norm([s.name, s.last, s.firstName, s.email, s.school].join(' ')).indexOf(q) >= 0)
      .map(st => this.rowData(st));
    if (pf.notices) list = list.filter(r => r.acts);
    if (pf.missing) list = list.filter(r => r.missing > 0);
    const k = (u.pSort && u.pSort.k) || 'name', dir = (u.pSort && u.pSort.dir) || 1;
    const val = { name: r => r.st.name.toLowerCase(), year: r => r.st.year || 0, grade: r => r.st.grade || 0, shifts: r => r.shifts, sched: r => r.sched, worked: r => r.worked,
      show: r => r.show === null ? -1 : r.show, absent: r => r.rel.absent, answered: r => r.up.length ? r.answered / r.up.length : -1, notices: r => r.acts }[k] || (r => r.st.name);
    return list.sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || a.st.name.localeCompare(b.st.name); });
  },
  students() {
    const M = App.M, u = App.ui, f = u.peopleFilter || 'Active', pf = u.pf || {}, byMonth = u.pPeriod === 'month', sel = App.tmp.peopleSel || {};
    const list = this.rosterList();
    if (!u.personKey || !M.studentByKey[u.personKey]) u.personKey = list[0] ? list[0].st.key : '';
    const chosen = Object.keys(sel).filter(k => sel[k] && M.studentByKey[k]), shownSel = list.filter(r => sel[r.st.key]).length;
    const rows = list.map(r => {
      const att = r.show === null ? '—' : Math.round(r.show * 100) + '%';
      return '<tr class="' + (u.personKey === r.st.key ? 'sel ' : '') + (sel[r.st.key] ? 'chk ' : '') + 'pick" data-act="pickPerson" data-student="' + esc(r.st.key) + '">' +
        '<td class="cb" data-act="none"><label class="cbx"><input type="checkbox" data-change="pSel" data-fid="psel-' + esc(r.st.key) + '" data-student="' + esc(r.st.key) + '"' + (sel[r.st.key] ? ' checked' : '') + ' aria-label="Select ' + esc(r.st.name) + '"></label></td>' +
        '<td><button class="namebtn" data-act="pickPerson" data-student="' + esc(r.st.key) + '"><b>' + esc(r.st.name) + '</b></button> <span class="muted" style="font-size:13px">' + esc(r.st.last) + '</span><div class="muted" style="font-size:13px">' + esc(r.st.school) + (r.st.active ? '' : ' · ' + esc(r.st.status)) + '</div></td>' +
        '<td class="num">' + (r.st.year || '—') + '</td><td class="num">' + (r.st.grade || '—') + '</td>' +
        '<td class="num">' + r.shifts + '</td><td class="num more">' + C.fmtHours(r.sched) + '</td><td class="num">' + C.fmtHours(r.worked) + '</td>' +
        '<td class="num" title="' + esc(r.rel.present + ' present, ' + r.rel.late + ' late, ' + r.rel.absent + ' absent, ' + r.rel.excused + ' excused') + '">' + att + '</td>' +
        '<td class="num more">' + (r.rel.absent ? '<span style="color:var(--bad);font-weight:600">' + r.rel.absent + '</span>' : '') + '</td>' +
        '<td class="num more">' + (r.up.length ? r.answered + '/' + r.up.length : '—') + '</td>' +
        '<td>' + this.rotationBoxes(r.st.key) + '<div class="muted" style="font-size:12px">' + (r.ready ? 'Intermediate+ on ' + r.ready : 'Novice') + (r.lead ? ' · Advanced on ' + r.lead : '') + '</div></td>' +
        '<td>' + (r.acts ? tag(plural(r.acts, 'notice'), 'info') : '') + '</td></tr>';
    }).join('');
    const th = (k, label, num, more) => { const on = ((u.pSort && u.pSort.k) || 'name') === k, dir = (u.pSort && u.pSort.dir) || 1;
      return '<th class="' + (num ? 'num ' : '') + (more ? 'more ' : '') + 'sortable' + (on ? ' on' : '') + '" aria-sort="' + (on ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button class="th-btn" data-act="pSort" data-fid="psort-' + esc(k) + '" data-k="' + esc(k) + '" title="Sort by ' + esc(label.toLowerCase()) + '">' + esc(label) + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>'; };
    const schools = M.db.Lists.map(l => l.Schools).filter(Boolean), years = Array.from(new Set(M.students.map(s => s.year).filter(Boolean))).sort((a, b) => a - b);
    const grades = Array.from(new Set(M.students.map(s => s.grade).filter(Boolean))).sort((a, b) => a - b);
    const selBox = (k, label, options) => '<label class="field inline">' + label + '<select class="sel sm" data-change="pFilter" data-fid="pf-' + esc(k) + '" data-k="' + esc(k) + '">' + opt('', 'All', pf[k] || '') + options.map(o => opt(o[0], o[1], pf[k] || '')).join('') + '</select></label>';
    const filters = '<div class="filters">' +
      '<div class="seg sm" role="group" aria-label="Status">' + ['Active', 'Inactive', 'All'].map(k => '<button class="' + (f === k ? 'on' : '') + '" data-act="peopleFilter" data-v="' + esc(k) + '">' + k + '</button>').join('') + '</div>' +
      selBox('year', 'Program year', years.map(y => [String(y >= 4 ? 4 : y), y >= 4 ? '4+' : 'Year ' + y]).filter((x, i, a) => a.findIndex(z => z[0] === x[0]) === i)) +
      selBox('grade', 'Grade', grades.map(g => [String(g), g > 12 ? 'Past 12' : String(g)])) +
      (schools.length > 1 ? selBox('school', 'School', schools.map(s => [s, s])) : '') +
      '<label class="check"><input type="checkbox" data-change="pFilterChk" data-k="notices"' + (pf.notices ? ' checked' : '') + '>Has notices</label>' +
      '<label class="check"><input type="checkbox" data-change="pFilterChk" data-k="missing"' + (pf.missing ? ' checked' : '') + '>Missing answers</label>' +
      '<span class="grow"></span><span class="muted" style="font-size:13px">Numbers for</span><div class="seg sm" role="group" aria-label="Numbers for"><button class="' + (byMonth ? '' : 'on') + '" data-act="pPeriod" data-v="year">School year</button><button class="' + (byMonth ? 'on' : '') + '" data-act="pPeriod" data-v="month">' + esc(C.fmtMonth(u.month).split(' ')[0]) + '</button></div>' +
      (pf.year || pf.grade || pf.school || pf.notices || pf.missing ? '<button class="btn xs ghost" data-act="pClear">Clear filters</button>' : '') + '<button class="btn xs ghost" data-act="pMore" data-fid="p-more" aria-pressed="' + !!u.pMore + '">' + (u.pMore ? 'Fewer columns' : 'More columns') + '</button></div>';  // 2.59.0 (R-81): the one Find (on the card's title row since R-45 part 4a)
    const bulk = chosen.length ? '<div class="bulkbar" role="region" aria-label="Selected students"><b>' + plural(chosen.length, 'student') + ' selected</b>' + (shownSel < chosen.length ? '<span class="muted" style="font-size:13px">(' + (chosen.length - shownSel) + ' hidden by filters)</span>' : '') +
      '<button class="btn xs primary" data-act="pEmail">' + icon('mail') + 'Email…</button><button class="btn xs" data-act="pCopyEmails">' + icon('copy') + 'Copy school emails</button>' +
      '<select class="sel sm" data-change="pBulk" data-k="Status" aria-label="Set status for selected">' + opt('', 'Set status…', '') + ['Active', 'Incoming', 'Inactive', 'Graduated'].map(x => opt(x, x, '')).join('') + '</select>' +
      '<select class="sel sm" data-change="pBulk" data-k="Doubles OK" aria-label="Set doubles for selected">' + opt('', 'Doubles…', '') + [['Ask', 'Ask'], ['Yes', 'Yes, two shifts a day'], ['No', 'No doubles']].map(x => opt(x[0], x[1], '')).join('') + '</select>' +
      '<button class="btn xs" data-act="pSkillPop">Skill…</button><button class="btn xs ghost" data-act="pSelNone">Clear selection</button></div>' : '';
    const allShown = list.length && list.every(r => sel[r.st.key]);
    return '<div class="split"><section class="panel col-main" style="flex:1.6 1 640px"><div class="panel-h"><span class="lbl">Pick a student</span><span class="muted" style="font-size:13px">' + plural(list.length, 'student') + (list.length !== M.students.filter(s => f === 'All' ? true : f === 'Active' ? s.active : !s.active).length ? ' match' : '') + '</span>' +
      FIND.box('people', 'a student') + '</div>' +  // R-45 part 4a (3741): Find on the card's first row, beside "19 students" (on the filter row it fell to a second line)
      '<div class="panel-b" style="padding-bottom:8px">' +
        // 2.95.1 (R-118 step 6 release 4b, 2416): one line says what to do here; Scheduled, No-shows and Answered sit behind More columns
        // (the student's card shows them) so the table fits beside the card
        '<p class="people-lead" data-people-lead style="margin:0 0 12px"><b>Pick a student to see their hours, answers and skills.</b> Tick students to email them or change them all at once; set levels on the Skills board.</p>' + filters + bulk + '</div>' +
      '<div class="scroll-x" data-keep="people" data-find-scope="people"><table class="tbl people-tbl' + (u.pMore || /^(sched|absent|answered)$/.test((u.pSort && u.pSort.k) || '') ? '' : ' people-less') + '"><thead><tr><th class="cb"><label class="cbx"><input type="checkbox" id="pSelAll" data-fid="pSelAll" data-change="pSelAll"' + (allShown ? ' checked' : '') + ' aria-label="Select every student shown"></label></th>' +
        th('name', 'Student') + th('year', 'Yr', 1) + th('grade', 'Gr', 1) + th('shifts', 'Shifts', 1) + th('sched', 'Scheduled', 1, 1) + th('worked', 'Worked', 1) + th('show', 'Showed up', 1) + th('absent', 'No-shows', 1, 1) + th('answered', 'Answered', 1, 1) + '<th>Cameras · skills</th>' + th('notices', 'Notices') + '</tr></thead><tbody>' +
      (rows || '<tr><td colspan="12" class="empty">Nobody matches. ' + (pf.q || pf.year || pf.grade || pf.school || pf.notices || pf.missing ? '<button class="btn xs" data-act="pClear">Clear filters</button>' : '') + '</td></tr>') + '</tbody></table></div>' +
      '<div class="panel-b muted" style="font-size:13px">Click a column to sort; click again to reverse. Numbers are for ' + (byMonth ? esc(C.fmtMonth(u.month)) : 'the school year so far') + ': Scheduled = hours on the crew, Worked = credited hours on finished shifts (attendance and the Work Log; unrecorded shifts count as worked), Showed up = attendance recorded. Answered = upcoming shifts' + (byMonth ? ' this month' : '') + ' with an answer. Tick students for email or changes to all of them at once. The five boxes are Cam 1–5: filled = worked, outlined = scheduled.</div></section>' +
      '<div class="col-side">' + (u.personKey ? this.card(u.personKey) : '<section class="panel empty">Pick a student.</section>') + '</div></div>';
  },
  after() { const a = $('#pSelAll'), sel = App.tmp.peopleSel || {}; if (a && App.ui.peopleView !== 'skills') { const l = this.rosterList(), n = l.filter(r => sel[r.st.key]).length; a.indeterminate = n > 0 && n < l.length; } },
  rotationBoxes(k) {
    const S = App.SK.byStudent[k]; if (!S) return '';
    return '<span class="rot" title="Camera rotation">' + App.M.rotation.map(r => {
      const done = S.rotation.done.indexOf(r) >= 0, plan = S.rotation.planned.indexOf(r) >= 0;
      return '<i class="' + (done ? 'done' : plan ? 'plan' : '') + '" title="' + esc(H.role(r).name + (done ? ': worked' : plan ? ': scheduled' : ': not yet')) + '">' + esc(H.role(r).short.replace(/\D/g, '') || H.role(r).short.slice(0, 1)) + '</i>';
    }).join('') + '</span>';
  },
  /** R-165 part 1 (2918): the student's notes (only you see them) and Add a note. */
  notesPart(k) {
    const sec = NOTE.section({ studentKey: k });
    return '<div data-stunotes><div class="row" style="margin-bottom:8px"><span class="lbl">Notes' + (sec.n ? ' (' + sec.n + ')' : '') + '</span><span class="grow"></span>' + sec.add.replace('class="btn sm"', 'class="btn xs"') + '</div>' + sec.body + '</div>';
  },
  card(k) {
    const M = App.M, st = H.stu(k), S = App.SK.byStudent[k], r = this.rowData(st), u = App.ui;
    const contact = (App.tmp.contact || {})[k], editing = App.tmp.contactEdit === k;
    const strip = H.monthShifts().filter(s => !s.cancelled).map(s => {
      const a = H.avail(k, s.key), roles = (C.studentsOnShift(M, s)[k] || []);
      return '<button class="strip-c" data-act="gotoShift" data-shift="' + esc(s.key) + '" title="' + esc(s.label + ' — ' + H.availLabel(a) + (a.double ? ' (both shifts)' : '') + (roles.length ? ' · ' + roles.map(x => H.role(x).name).join(', ') : '')) + '">' +
        '<span>' + esc(s.date.slice(5).replace('-', '/')) + '</span>' + dot(a.code) + '<b>' + esc(roles.map(x => H.role(x).short).join('+')) + '</b></button>';
    }).join('');
    const doubleAsk = M.shifts.some(s => H.avail(k, s.key).double);
    const contactHtml = editing ?
      '<div class="stack" style="gap:8px"><label class="field">Phone<input class="inp" id="ctPhone" data-draft data-fid="ct-phone" value="' + esc(contact ? contact.phone : '') + '" autocomplete="off"></label>' +
      '<label class="field">Personal email<input class="inp" id="ctMail" data-draft data-fid="ct-mail" type="email" value="' + esc(contact ? contact.personalEmail : '') + '" autocomplete="off"></label>' +
      '<label class="field">District ID <span class="hint">Field trip forms need it</span><input class="inp" id="ctId" data-draft data-fid="ct-id" inputmode="numeric" value="' + esc(contact ? contact.studentId || '' : '') + '" autocomplete="off"></label>' +
      '<div class="row"><button class="btn sm primary" data-act="saveContact" data-student="' + esc(k) + '">Save to the Sheet</button><button class="btn sm" data-act="contactEdit" data-student="">Cancel</button></div></div>' :
      '<dl class="kv"><dt>Legal first name</dt><dd><input class="inp sm" style="width:150px" value="' + esc(st.firstName) + '" placeholder="Needed for field trips" data-change="stuField" data-key="' + esc(k) + '" data-k="First Name" aria-label="' + esc(st.name + ' legal first name') + '" data-fid="pp-legal-' + esc(k) + '"></dd>' +
      '<dt>School email</dt><dd class="row" style="gap:8px"><span style="word-break:break-all">' + esc(st.email || '—') + '</span>' + (st.email ? '<button class="icon-btn sm" data-act="copyText" data-text="' + esc(st.email) + '" aria-label="Copy school email">' + icon('copy', 'ico-sm') + '</button>' : '') + '</dd>' +
      (contact ? '<dt>Phone</dt><dd class="row" style="gap:8px">' + esc(contact.phone || '—') + (contact.phone ? '<button class="icon-btn sm" data-act="copyText" data-text="' + esc(contact.phone) + '" aria-label="Copy phone">' + icon('copy', 'ico-sm') + '</button>' : '') + '</dd>' +
        '<dt>Personal email</dt><dd class="row" style="gap:8px"><span style="word-break:break-all">' + esc(contact.personalEmail || '—') + '</span>' + (contact.personalEmail ? '<button class="icon-btn sm" data-act="copyText" data-text="' + esc(contact.personalEmail) + '" aria-label="Copy personal email">' + icon('copy', 'ico-sm') + '</button>' : '') + '</dd>' : '') +
      '<dt>District ID</dt><dd class="row" style="gap:8px">' + (contact && contact.studentId ? '<span class="tnum">' + esc(contact.studentId) + '</span><button class="icon-btn sm" data-act="copyText" data-text="' + esc(contact.studentId) + '" aria-label="Copy district ID">' + icon('copy', 'ico-sm') + '</button>' :
        st.hasId ? tag('On file ' + esc((M.db.Students.find(x => x['Student Key'] === k) || {})['District Student ID'] || ''), 'ok') : tag('Missing', 'warn')) + '</dd></dl>' +
      '<div class="row">' + (contact ? '<button class="btn xs" data-act="contactEdit" data-student="' + esc(k) + '">Edit</button><button class="btn xs ghost" data-act="hideContact" data-student="' + esc(k) + '">Hide</button>' :
        '<button class="btn xs" data-act="showContact" data-student="' + esc(k) + '">' + icon('info', 'ico-sm') + 'Show phone, personal email and ID</button>') + '</div>' +
      (contact && contact.sample ? '<div class="note" style="font-size:13px">Preview: real phone numbers, personal emails and district IDs are not in this copy. In the Apps Script app they come from the Students tab when you press Show, and are never kept in the page.</div>' : '');
    const byGroup = S ? App.SK.order.map(g => S.groups[g]).filter(Boolean) : [];
    const maxH = Math.max(1, ...byGroup.map(g => g.live));
    const skillRows = byGroup.map(g => '<tr><td><b>' + esc(g.group) + '</b>' + (g.self ? '<div class="muted" style="font-size:12px">Says: ' + esc(g.self) + (g.interest ? ' · ' + esc(g.interest) : '') + '</div>' : '') + '</td>' +
      '<td><button class="lv-btn" data-act="skillPop" data-student="' + esc(k) + '" data-group="' + esc(g.group) + '" aria-label="' + esc(st.name + ' ' + g.group + ': ' + C.skillLabel(g)) + '">' + LV.chip(g) + '</button><div class="muted" style="font-size:12px">' + esc(LV.src(g)) + '</div></td>' +
      '<td class="num"><span class="hbar"><i style="width:' + Math.round(g.live / maxH * 100) + '%"></i></span>' + C.fmtHours(g.live) + (g.trainH ? '<div class="muted" style="font-size:12px">' + C.fmtHours(g.trainH) + ' training</div>' : '') + '</td>' +
      '<td class="num">' + (g.shadowN ? g.shadowN + (g.shadowH ? '<div class="muted" style="font-size:12px">' + C.fmtHours(g.shadowH) + '</div>' : '') : '—') + '</td>' +
      '<td style="font-size:13px">' + esc(g.next || (g.level === 'Advanced' ? 'Can teach it' : '')) + '</td></tr>').join('');
    const log = S ? S.exp.log.slice().reverse().slice(0, 8) : [];
    const logHtml = log.map(e => '<div class="log-row"><span class="tnum muted">' + esc(C.fmtDate(e.date)) + '</span><span><b>' + esc(e.label) + '</b><span class="muted"> · ' +
      (e.hours ? Object.keys(e.worked).map(r2 => esc(H.role(r2).short) + ' ' + C.fmtHours(e.worked[r2])).join(' + ') + (Object.keys(e.shadow).length ? ' · shadowed ' + Object.keys(e.shadow).map(r2 => esc(H.role(r2).short)).join(', ') : '') : esc(e.status)) +
      (e.recorded ? '' : ' · not recorded') + '</span></span></div>').join('');
    return '<section class="panel person"><div class="panel-h" style="flex-wrap:wrap"><span style="font-size:26px;font-weight:700;line-height:1">' + esc(st.name) + '</span><span class="muted">' + esc([st.last, H.stuMeta(st)].filter(Boolean).join(' · ')) + '</span>' +
      (st.active ? '' : tag(st.status, 'warn')) + (S && S.senior && st.active ? tag('Senior fast track', 'info') : '') + '<span class="grow"></span><button class="btn xs" data-act="schedStudent" data-student="' + esc(k) + '">Schedule</button><button class="btn xs ghost" data-act="editStudent" data-student="' + esc(k) + '">Edit</button></div>' +
      '<div class="panel-b stack">' +
      (S && S.notices.some(n => n.state !== 'Removed') ? '<div class="stack" style="gap:8px">' + S.notices.filter(n => n.kind !== 'raised' && n.state !== 'Removed').slice(0, 4).map(n => '<div class="note ' + (n.level === 'act' ? 'info' : '') + '" style="font-size:13px"><b>' + esc(n.text) + '.</b> ' + esc(n.detail) + '</div>').join('') + '</div>' : '') +
      '<div><div class="lbl" style="margin-bottom:8px">Contact</div>' + contactHtml + '</div>' +
      '<div><div class="lbl" style="margin-bottom:8px">Hours</div><dl class="kv"><dt>' + esc(C.fmtMonth(u.month).split(' ')[0]) + '</dt><dd class="tnum">' + C.fmtHours(r.month) + ' <span class="muted" style="font-weight:400">(team average ' + C.fmtHours(C.teamAverage(M, u.month)) + (st.cap ? ', cap ' + st.cap + 'h' : '') + ')</span></dd>' +
        '<dt>Worked so far</dt><dd class="tnum">' + C.fmtHours(S ? S.hours : 0) + ' · ' + plural(S ? S.shifts : 0, 'shift') + (S && S.unconfirmed ? ' <span class="muted" style="font-weight:400">(' + S.unconfirmed + ' without attendance)</span>' : '') + '</dd>' +
        '<dt>Still scheduled</dt><dd class="tnum">' + C.fmtHours(r.planned) + '</dd>' + Views.people.indLine(st) + this.pickedLines(st) + '</dl></div>' +
      '<div><div class="lbl" style="margin-bottom:8px">Showed up</div>' + (r.rel.recorded ? '<div class="row" style="gap:8px">' + tag(r.rel.present + ' present', 'ok') + (r.rel.late ? tag(r.rel.late + ' late or left early', 'warn') : '') + (r.rel.absent ? tag(r.rel.absent + ' absent', 'bad') : '') + (r.rel.excused ? tag(r.rel.excused + ' excused', 'outline') : '') + '</div>' : '<span class="muted">No attendance recorded yet.</span>') + '</div>' +
      '<div><div class="lbl" style="margin-bottom:8px">' + esc(C.fmtMonth(u.month)) + ' answers</div><div class="strip">' + (strip || '<span class="muted">No shifts this month.</span>') + '</div>' +
        '<div class="muted" style="font-size:13px;margin-top:8px">Doubles: ' + esc(st.doubles === 'Yes' ? 'happy to work two shifts in a day' : st.doubles === 'No' ? 'prefers one shift a day' : 'not asked yet') + (doubleAsk ? ' · asked to work both shifts at least once' : '') + '</div></div>' +
      '<div><div class="row" style="margin-bottom:8px"><span class="lbl">Skills</span><span class="grow"></span>' + this.rotationBoxes(k) + '</div>' +
        '<div class="scroll-x"><table class="tbl skill-tbl"><thead><tr><th>Position</th><th>Level</th><th class="num">Live</th><th class="num">Shadowed</th><th>Next</th></tr></thead><tbody>' + skillRows + '</tbody></table></div></div>' +
      (logHtml ? '<div><div class="lbl" style="margin-bottom:8px">Recent shifts</div><div class="stack" style="gap:4px">' + logHtml + '</div></div>' : '') +
      this.notesPart(k) +  // R-165 part 1 (2918)
      '</div></section>';
  },

  /* ---------------- crewmates (2.43.0, R-30 Part 2, decision 1242): a screen only; no rule keeps two students apart */
  crewmates() {
    const M = App.M, X = App.tmp.crewmates && App.tmp.crewmates.M === M ? App.tmp.crewmates.X : (App.tmp.crewmates = { M, X: C.crewmates(M) }).X;
    const nm = k => H.stu(k).name, max = Math.max(1, X.max);
    if (X.students.length < 2) return '<section class="panel"><div class="panel-b muted">Crewmates needs at least two active students.</div></section>';
    // R-134 part 2: quick facts on top, then the grid after its sort and filters (kept on this computer: App.ui.cm)
    const o = Object.assign({ sort: 'name', year: 'all', school: '' }, App.ui.cm), V = C.crewmateView(M, X, o), F = V.facts, ks = V.keys, top = F.top;
    const seg = (k, label, opts) => '<span class="cm-f"><span class="muted" style="font-size:13px">' + label + '</span><div class="seg sm" role="group" aria-label="' + esc(label) + '">' +
      opts.map(([v, l]) => '<button class="' + (o[k] === v ? 'on' : '') + '" data-act="cmSet" data-k="' + esc(k) + '" data-v="' + esc(v) + '" aria-pressed="' + (o[k] === v) + '">' + l + '</button>').join('') + '</div></span>';
    const schools = Array.from(new Set(X.students.map(k => H.stu(k).school).filter(Boolean))).sort();
    const filtered = o.year !== 'all' || !!o.school;
    const bar = '<div class="filters cm-bar">' + seg('sort', 'Sort', [['name', 'Name'], ['most', 'Most crews'], ['fewest', 'Fewest crewmates']]) +
      seg('year', 'Year', [['all', 'All'], ['y1', 'Year 1'], ['y2', 'Year 2+']]) +
      (schools.length > 1 ? '<label class="field inline">School<select class="sel sm" data-change="cmSchool" data-fid="cm-school">' + opt('', 'All', o.school) + schools.map(s => opt(s, s, o.school)).join('') + '</select></label>' : '') +
      (filtered ? '<button class="btn xs ghost" data-act="cmClear">Clear filters</button>' : '') +
      FIND.box('crewmates', 'a student') + '<span class="muted" data-fid="cm-count" style="font-size:13px">' + plural(ks.length, 'student') + '</span></div>';
    if (ks.length < 2) return '<section class="panel" data-fid="crewmates"><div class="panel-b stack">' + bar + '<p class="muted">Fewer than two students match these filters. <button class="btn xs" data-act="cmClear">Clear filters</button></p></div></section>';
    const names = (list, n) => list.slice(0, n).map(nm).join(', ') + (list.length > n ? ' and ' + (list.length - n) + ' more' : '');
    const per = F.per, pick = per[o.per] ? o.per : ks[0], P = per[pick];
    const neverCard = '<div class="cm-card" data-fid="cm-never"><div class="cm-card-t">Never together</div>' +
      '<div class="cm-card-n">' + (F.never.length ? esc(plural(F.never.length, 'pair') + (F.never.length === 1 ? ' has' : ' have') + ' never shared a crew') : 'Every pair shown has worked together at least once') + '</div>' + (F.never.length ? '' : '<div class="muted cm-card-s">' + esc(F.neverSmall ? 'On small crews (' + C.SMALL_CREW + ' or fewer) it’s different: ' + plural(F.neverSmall, 'pair') + ' never together there (dashed boxes in the grid below).' : 'Every pair has shared a small crew too.') + '</div>') +
      (F.never.length ? '<div class="muted cm-card-s">' + esc('Most: ' + F.neverOrder.slice(0, 3).map(k => nm(k) + ' (' + per[k].never.length + ')').join(', ')) + '</div>' +
        '<details class="cm-more"><summary>Show who</summary><ul class="cm-list">' + F.neverOrder.map(k => '<li><b>' + esc(nm(k)) + '</b> <span class="muted">never with ' + esc(per[k].never.map(nm).join(', ')) + '</span></li>').join('') + '</ul></details>' : '') + '</div>';
    const pairLine = p => '<li><b>' + esc(nm(p.a) + ' and ' + nm(p.b)) + '</b> <span class="muted tnum">' + esc(p.n + ' of ' + plural(p.of, 'crew')) + '</span></li>';
    const alwaysCard = '<div class="cm-card" data-fid="cm-always"><div class="cm-card-t">Always together</div>' +
      '<div class="cm-card-n">' + (F.always.length ? esc(plural(F.always.length, 'pair') + (F.always.length === 1 ? ' is' : ' are') + ' almost always on the same crew') : 'No pair is almost always on the same crew') + '</div>' +
      (F.always.length ? '<ul class="cm-list">' + F.always.slice(0, 3).map(pairLine).join('') + '</ul>' + (F.always.length > 3 ? '<details class="cm-more"><summary>' + esc((F.always.length - 3) + ' more') + '</summary><ul class="cm-list">' + F.always.slice(3).map(pairLine).join('') + '</ul></details>' : '') :
        '<div class="muted cm-card-s">' + esc('Almost always = ' + C.CM_ALWAYS + ' or more crews together, and 9 of every 10 crews of the one with fewer.') + '</div>') + '</div>';
    const perLine = esc(plural(P.crews, 'crew') + ' · worked with ' + P.withN + ' of ' + P.of + (P.never.length ? ' · never with: ' + names(P.never, 5) : '') + (P.most ? ' · most with ' + nm(P.most.key) + ' (' + P.most.n + ')' : ''));
    const perCard = '<div class="cm-card" data-fid="cm-per"><label class="cm-card-t" for="cm-per-pick">Per student</label>' +
      '<select class="sel sm" id="cm-per-pick" data-change="cmPer" data-fid="cm-per-pick">' + ks.map(k => opt(k, nm(k), pick)).join('') + '</select>' +
      '<div class="cm-card-s" data-fid="cm-per-line">' + perLine + '</div></div>';
    const cell = (a, b) => {
      if (a === b) return '<td class="cm-self" aria-hidden="true"></td>';
      const pk = C.pairKey(a, b), n = X.count[pk] || 0, sm = X.small[pk] || 0, last = X.last[pk];
      const tip = nm(a) + ' and ' + nm(b) + ': ' + (n ? plural(n, 'crew') + (sm ? ' (' + sm + ' small)' : ', none of them small') + ', last ' + C.fmtDate(last) : 'never on a crew together');
      return '<td class="cm-c tnum' + (sm ? '' : ' cm-ns') + (max && n / max >= 0.75 ? ' cm-hi' : '') + '" style="--cm:' + Math.round(n / max * 100) / 100 + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + (n || '') + '</td>';
    };
    const head = '<tr><th class="rh"></th>' + ks.map(k => '<th class="cm-h" title="' + esc(nm(k)) + '"><span>' + esc(nm(k)) + '</span></th>').join('') + '</tr>';
    const body = ks.map(a => '<tr data-find-text="' + esc(nm(a)) + '"><th class="rh" scope="row"><button class="namebtn" data-act="openPerson" data-student="' + esc(a) + '">' + esc(nm(a)) + '</button></th>' + ks.map(b => cell(a, b)).join('') + '</tr>').join('');
    return '<section class="panel" data-fid="crewmates"><div class="panel-b stack">' + bar +
      '<div class="cm-cards">' + neverCard + alwaysCard + perCard + '</div>' +
      '<div data-fid="cm-summary">' + esc(F.neverSmall + ' of ' + F.pairs + ' pairs have never shared a small crew (' + C.SMALL_CREW + ' students or fewer).' + (top ? ' Most together: ' + nm(top.a) + ' and ' + nm(top.b) + ', ' + plural(top.n, 'crew') + '.' : '')) + '</div>' +
      '<div class="scroll-x cm-wrap"><table class="cm-tbl" data-find-scope="crewmates"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="note" style="font-size:13px">Crews shared this school year, scheduled or worked (crew events; training days don’t count). Darker = more. A dashed box = never together on a small crew. A screen only: nothing ever keeps two students apart. Auto-fill’s even-out pass (Tune Auto-fill › More options) also weighs more mixed crews.</div>' +
      '</div></section>';
  },

  /* ---------------- skills board */
  /** 2.53.0 (R-79): the check-in compared with the board, once per redraw. */
  ci() { const t = App.tmp; if (!t.ci || t.ci.M !== App.M || t.ci.SK !== App.SK) t.ci = { M: App.M, SK: App.SK, X: C.checkinCompare(App.M, App.SK) }; return t.ci.X; },
  ciMark(x) {
    if (!x || !x.diff) return '';
    const word = r => r ? C.LEVELS[r] : 'no level';
    const t = 'Check-in: says “' + x.says + '” (' + word(x.sayRank) + '); the board says ' + word(x.boardRank) + (x.interest ? ' · ' + x.interest : '');
    return '<span class="ci-mark ' + (x.diff > 0 ? 'up' : 'down') + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' + (x.diff > 0 ? '▲' : '▼') + '</span>';
  },
  boardStudents() { const M = App.M, f = App.ui.boardFilter || 'all'; return M.students.filter(s => s.active && (f === 'all' || (f === 'y1' ? (s.year || 1) === 1 : (s.year || 1) > 1))); },
  board() {
    const M = App.M, SK = App.SK, f = App.ui.boardFilter || 'all', ed = App.tmp.boardEdit, sel = ed ? ed.sel : {}, CI = this.ci(), ro = App.readOnly();
    const groups = SK.order;
    const studs = this.boardStudents();
    const colAll = g => studs.length && studs.every(s => sel[s.key + '|' + g]), rowAll = k => groups.every(g => sel[k + '|' + g]);
    const head = '<tr><th class="rh" style="text-align:left">Student</th><th>Cameras</th>' + groups.map(g => '<th title="' + esc(this.ruleText(M.rules[g])) + '">' +
      (ed ? '<label class="cbx bd-col"><input type="checkbox" data-change="bdCol" data-group="' + esc(g) + '"' + (colAll(g) ? ' checked' : '') + ' aria-label="' + esc('Tick ' + g + ' for every student shown') + '"></label>' : '') + esc(g) + '</th>').join('') + '</tr>';
    const body = studs.map(s => {
      const S = SK.byStudent[s.key];
      return '<tr><td class="rh">' + (ed ? '<label class="cbx bd-rowck"><input type="checkbox" data-change="bdRow" data-student="' + esc(s.key) + '"' + (rowAll(s.key) ? ' checked' : '') + ' aria-label="' + esc('Tick every position for ' + s.name) + '"></label>' : '') +
        '<button class="namebtn" data-act="openPerson" data-student="' + esc(s.key) + '"><b>' + esc(s.name) + '</b></button> <span class="muted" style="font-size:12px">Yr ' + (s.year || '?') + (S.senior ? ' · senior' : '') + '</span></td><td>' + this.rotationBoxes(s.key) + '</td>' +
        groups.map(g => {
          const gi = S.groups[g], k = s.key + '|' + g, hrs = '<span class="lv-h">' + (gi.live ? C.fmtHours(gi.live) : '') + (gi.shadowN ? ' · ' + gi.shadowN + ' sh' : '') + '</span>';
          if (ed) return '<td class="bd-cell' + (sel[k] ? ' on' : '') + '"><label class="lv-cell bd-edit"><input type="checkbox" data-change="bdTick" data-student="' + esc(s.key) + '" data-group="' + esc(g) + '"' + (sel[k] ? ' checked' : '') + ' aria-label="' + esc(s.name + ' ' + g + ': ' + C.skillLabel(gi)) + '">' + LV.chip(gi, true) + hrs + '</label></td>';
          return '<td><button class="lv-cell" data-act="skillPop" data-student="' + esc(s.key) + '" data-group="' + esc(g) + '" aria-label="' + esc(s.name + ' ' + g + ': ' + C.skillLabel(gi)) + '"><span class="lv-top">' + LV.chip(gi, true) + this.ciMark(CI.cells[k]) + '</span>' + hrs + '</button></td>';
        }).join('') + '</tr>';
    }).join('');
    const counts = {}; SK.notices.forEach(n => { counts[n.kind] = (counts[n.kind] || 0) + 1; });
    const nSel = Object.keys(sel).filter(k => sel[k]).length, marks = Object.keys(CI.cells).some(k => CI.cells[k].diff);
    const bar = ed ? '<div class="bulkbar bd-bar" role="region" aria-label="Batch edit" data-fid="bd-bar"><b>' + plural(nSel, 'cell') + ' ticked</b><span class="muted" style="font-size:13px">Tick cells, a row (the box by a name) or a column (the box in its heading).</span>' +
      '<label class="row" style="gap:8px;font-size:14px">Set to<select class="sel sm" style="width:auto" id="bdLevel" data-fid="bd-level">' + [['', 'Auto (the rules decide)']].concat(C.SKILL_SCALE.map(x => [x, x])).map(x => opt(x[0], x[1], App.tmp.boardEdit.level || 'Open')).join('') + '</select></label>' +
      '<button class="btn xs primary" data-act="bdApply" data-fid="bd-apply"' + (nSel ? '' : ' disabled') + '>Apply</button><button class="btn xs ghost" data-act="bdClear"' + (nSel ? '' : ' disabled') + '>Clear ticks</button><span class="grow"></span><button class="btn xs" data-act="bdDone" data-fid="bd-done">Done</button></div>' : '';
    const legend = '<div class="legend">' + ['Advanced', 'Intermediate', 'Novice'].map(l => '<span>' + LV.chip({ level: l }) + '</span>').join('') + '<span><span class="lv lv-none open">Open</span> ready to learn</span><span><span class="lv lv-none locked">Unavailable</span> not open yet</span><span>' + icon('lock', 'ico-xs') + ' pinned by you</span><span>sh = shadow shifts</span>' +
      (marks ? '<span><span class="ci-mark up">▲</span><span class="ci-mark down">▼</span> their check-in says higher or lower (Skills › Check-in)</span>' : '') + '</div>';
    return '<section class="panel" style="overflow:hidden"><div class="panel-h"><span class="lbl">Skills board</span><span class="muted" style="font-size:13px">' + plural(studs.length, 'student') + (counts.raised ? ' · ' + plural(counts.raised, 'level') + ' raised from experience' : '') + '</span><span class="grow"></span>' +
      '<div class="seg" role="group" aria-label="Filter">' + [['all', 'Everyone'], ['y1', 'Year 1'], ['y2', 'Year 2+']].map(([k, l]) => '<button class="' + (f === k ? 'on' : '') + '" data-act="boardFilter" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>' +
      (ed ? '' : '<button class="btn sm" data-act="bdEdit" data-fid="bd-edit" title="Tick several cells and set them to one level at once"' + (ro ? ' disabled' : '') + '>Batch edit</button>') +
      '<button class="btn sm" data-act="goSkillRules" title="Settings › Crews › Skills: thresholds, when positions open, shadowing, seniors">' + icon('sliders', 'ico-sm') + 'Skill rules</button>' + FIND.box('board', 'a student') + '</div>' + bar +
      // 2.95.1 (R-118 step 6 release 4b, 2428): one line says how to read and change the board, with its key above the table (it was under 19 rows)
      '<div class="panel-b" style="padding-bottom:8px" data-board-lead><p style="margin:0 0 8px"><b>Each student’s level in each position.</b> Click a level to change or pin it; <b class="lv-up">↑</b> marks one raised from experience.</p>' + legend + '</div>' +
      '<div class="scroll-x board-scroll" data-keep="board" data-fid="board-scroll" data-pinhead="1" data-find-scope="board"><table class="ttable board' + (ed ? ' editing' : '') + '"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="panel-b"><details class="set-how" style="margin-top:0"><summary>How levels rise</summary>' +
      '<div class="note">Hours are live hours this season and earlier ones (training and scrimmages count toward cameras). Year 1s open other positions after they have worked every camera (' + esc(M.rotation.map(r => H.role(r).short).join(', ')) + '); year 2 opens everything. Year 1 seniors get a fast track, and low-stakes shifts (event types you mark Yes in Settings › Crews › Event types) are where auto-fill lets students try positions.' +
        (Object.keys(SK.assistOf || {}).length ? ' ' + esc(Object.keys(SK.assistOf).map(a => a + ' counts on ' + SK.assistOf[a]).join('; ')) + ': a turn there is a turn on that position (the first one also its shadow), and on a training day a shadow.' : '') + '</div></details></div></section>';
  },
  /* ---------------- 2.53.0 (R-79): the Crew form's skills check-in next to the board */
  checkin() {
    const M = App.M, X = this.ci(), act = M.students.filter(s => s.active), nm = k => H.stu(k).name;
    const f = (M.db.Forms || []).find(x => x['School Year'] === M.year && (x['Form Group'] === 'Crew' || x['Form Group'] === 'Skills Check-in'));
    // 2.95.1 (R-118 step 6 release 4b, 2427): the empty state says why it's empty for you now (the Crew form's state) and where that's set
    // 2.95.2 (bug-check, 2437): the reason follows the app's own rule for a form's state (C.formState: a blank or lower-case State is
    // linked), not the word "Linked" alone, and Building and Closed say their own words
    const st = f ? C.formState(f) : '';
    const why = !f ? 'Build the Crew form first: its last page is the check-in.' : st === 'testing' ? 'The Crew form is Testing only this school year, so students don’t see it yet.' :
      st === 'building' ? 'The Crew form is marked Building; answers show here once students fill in its last page.' : st === 'closed' ? 'The Crew form is Closed, so students can’t fill it in now.' :
      'Students see the Crew form now; answers show here as they fill in its last page.';
    if (!X.answered.length) return '<section class="panel" data-fid="ci-empty"><div class="panel-b stack" style="gap:8px"><p style="margin:0" data-ci-why><b>No check-in answers yet.</b> ' + esc(why) + '</p>' +
      '<p class="muted" style="margin:0;font-size:13px">On the Crew form’s last page students rate each position (Haven’t tried it → Could teach it) and say which they want more of; answers show here and as marks on the Skills board.</p>' +
      '<div class="row" style="gap:8px"><button class="btn sm" data-act="go" data-tab="setup" data-ui-setup-view="forms" data-fid="ci-forms">Open Settings › Crews › Forms</button>' +
      (Api.demo ? '<button class="btn sm ghost" data-act="sampleSelf" data-fid="ci-sample">Try sample answers (preview only)</button>' : '') + '</div></div></section>';
    const missing = X.missing.map(nm).sort();
    const top = '<div class="attn" style="margin-bottom:16px">' +
      '<div class="attn-card ' + (X.missing.length ? 'warn' : 'ok') + '" data-fid="ci-answered"><span class="attn-num tnum">' + X.answered.length + '/' + act.length + '</span><span class="attn-t">Answered</span><span class="attn-d">' + (X.missing.length ? X.missing.length + ' haven’t yet' : 'everyone') + '</span></div>' +
      ['higher', 'lower'].map(k => { const n = X.groups.reduce((t, g) => t + X.by[g][k], 0); return '<div class="attn-card"><span class="attn-num tnum">' + n + '</span><span class="attn-t">Say ' + k + '</span><span class="attn-d">than the board, all positions</span></div>'; }).join('') + '</div>';
    const who = X.missing.length ? '<section class="panel" data-fid="ci-missing"><div class="panel-h"><span class="lbl">Haven’t answered</span><span class="muted" style="font-size:13px">' + plural(X.missing.length, 'active student') + '</span><span class="grow"></span>' +
      '<button class="btn xs" data-act="ciEmail" data-fid="ci-email">' + icon('mail', 'ico-sm') + 'Email them…</button></div><div class="panel-b" style="font-size:14px">' + esc(missing.join(', ')) + '</div></section>' : '';
    // the chart: per position, how many say lower, the same, higher than the board (a diverging bar, gray in the middle)
    const maxN = Math.max(1, ...X.groups.map(g => X.by[g].n));
    const seg = (cls, n, tot, label) => n ? '<i class="ci-seg ' + cls + '" style="flex:' + n + ' 1 0" title="' + esc(n + ' of ' + tot + ' ' + label) + '"></i>' : '';
    const rows = X.groups.filter(g => X.by[g].n).map(g => { const b = X.by[g];
      return '<div class="ci-row" data-ci-group="' + esc(g) + '"><span class="ci-g">' + esc(g) + '</span><span class="ci-bar" style="width:' + Math.max(8, Math.round(b.n / maxN * 100)) + '%" role="img" aria-label="' + esc(g + ': ' + b.lower + ' say lower, ' + b.same + ' the same, ' + b.higher + ' say higher') + '">' +
        seg('down', b.lower, b.n, 'say lower than the board') + seg('same', b.same, b.n, 'say the same as the board') + seg('up', b.higher, b.n, 'say higher than the board') + '</span>' +
        '<span class="ci-num tnum muted">' + b.lower + ' · ' + b.same + ' · ' + b.higher + '</span></div>'; }).join('');
    const chart = '<section class="panel" data-fid="ci-chart"><div class="panel-h"><span class="lbl">Says vs the board</span><span class="muted" style="font-size:13px">by position: lower · the same · higher</span></div><div class="panel-b">' +
      '<div class="legend" style="margin-bottom:8px"><span><i class="ci-key down"></i>Say lower</span><span><i class="ci-key same"></i>Same as the board</span><span><i class="ci-key up"></i>Say higher</span></div>' + rows + '</div></section>';
    const lv = ['None', 'Novice', 'Intermediate', 'Advanced'];
    const table = '<section class="panel" data-fid="ci-table"><div class="panel-h"><span class="lbl">By position</span><span class="muted" style="font-size:13px">how many at each level: what they say / the board</span></div><div class="scroll-x"><table class="tbl"><thead><tr><th>Position</th><th class="num">Answered</th>' + lv.map(l => '<th class="num">' + l + '</th>').join('') + '<th class="num">Want more</th><th class="num">Prefer not</th></tr></thead><tbody>' +
      X.groups.map(g => { const b = X.by[g]; return '<tr><td><b>' + esc(g) + '</b></td><td class="num">' + b.n + '</td>' + lv.map((l, i) => '<td class="num tnum">' + b.says[i] + ' / ' + b.board[i] + '</td>').join('') + '<td class="num">' + (b.want || '') + '</td><td class="num">' + (b.not || '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    const diffs = Object.keys(X.cells).filter(k => X.cells[k].diff).map(k => { const [s, g] = [k.split('|')[0], k.split('|').slice(1).join('|')]; return { s, g, x: X.cells[k] }; }).sort((a, b) => nm(a.s).localeCompare(nm(b.s)) || a.g.localeCompare(b.g));
    const list = diffs.length ? '<section class="panel" data-fid="ci-diffs"><div class="panel-h"><span class="lbl">Where they differ</span><span class="muted" style="font-size:13px">' + plural(diffs.length, 'answer') + '. Click to set the level on the board.</span></div><div class="scroll-x"><table class="tbl"><thead><tr><th>Student</th><th>Position</th><th>Says</th><th>The board</th><th></th></tr></thead><tbody>' +
      diffs.map(d => '<tr><td><button class="namebtn" data-act="openPerson" data-student="' + esc(d.s) + '">' + esc(nm(d.s)) + '</button></td><td>' + esc(d.g) + '</td><td>' + esc(d.x.says) + (d.x.interest ? ' <span class="muted">· ' + esc(d.x.interest) + '</span>' : '') + '</td><td><button class="lv-btn" data-act="skillPop" data-student="' + esc(d.s) + '" data-group="' + esc(d.g) + '">' + LV.chip(App.SK.byStudent[d.s].groups[d.g]) + '</button></td><td>' + this.ciMark(d.x) + '</td></tr>').join('') + '</tbody></table></div></section>' : '';
    return top + '<div class="stack" style="gap:16px">' + who + this.ckSum() + chart + table + list + '<div class="note" style="font-size:13px">Says = the check-in answer as a level: Haven’t tried it = none, Still learning = Novice, Comfortable = Intermediate, Could teach it = Advanced. An answer never changes a level; you set levels on the skills board. ' + (f ? '' : 'The check-in is the last page of the Crew form (Settings › Crews › Forms).') + '</div></div>';
  },
  /** 2.80.0 (R-107, 2046–2047): the monthly summary of the "Anything else?" answers, by Claude, without names (off until you switch it on). */
  ckSum() {
    const S = App.M.settings, O = C.aiOptions(S); if (!O.on || App.readOnly()) return '';
    if (!O.checkin) return '<section class="panel" data-fid="ci-sum-off"><div class="panel-b row" style="gap:8px;flex-wrap:wrap"><span class="grow muted" style="font-size:13px">Claude can sum up the “Anything else?” answers for you, without names, once a year or as often as you pick (about a cent each time). It’s off until you switch it on.</span><button class="btn xs" data-act="aiGoSettings" data-fid="ci-sum-on">Settings › General › AI…</button></div></section>';
    const all = C.checkinSummaries(S), months = Object.keys(all).filter(k => /^\d{4}-\d{2}$/.test(k)).sort().reverse();
    const m = months.indexOf(App.ui.ckMonth) >= 0 ? App.ui.ckMonth : months[0], e = m ? all[m] : null, busy = App.tmp.ckBusy;
    const pick = months.length > 1 ? '<select class="sel sm" style="width:auto" data-change="ckMonth" data-fid="ci-sum-month" aria-label="Through">' + months.map(k => opt(k, 'Through ' + C.fmtMonth(k), m)).join('') + '</select>' : (m ? '<span class="muted" style="font-size:13px">Through ' + esc(C.fmtMonth(m)) + '</span>' : '');
    const wants = e && e.wants ? Object.keys(e.wants).sort((a, b) => e.wants[b] - e.wants[a] || a.localeCompare(b)).map(g => g + ' ' + e.wants[g]).join(', ') : '';
    const body = !e ? '<p class="muted" style="margin:0">The first summary comes ' + esc(C.checkinNextWords(S)) + '. Make it now sums up the answers so far.</p>'
      : e.error ? '<div class="note bad" data-ci-sum-err>Couldn’t make it on ' + esc(C.fmtDate(String(e.at).slice(0, 10))) + ': ' + esc(e.error) + '</div>'
      : e.few ? '<p class="muted" style="margin:0" data-ci-sum-few>' + (e.n ? 'Only ' + plural(e.n, 'new or changed answer') : 'No new or changed answers') + ' to “Anything else?” since the last summary: a summary needs ' + C.CHECKIN_SUM_MIN + ' or more, so no one’s answer stands out. They wait for the next one.</p>'
      : '<ul class="ci-sum" style="margin:0;padding-left:16px" data-ci-sum>' + (e.points || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><div class="muted" style="font-size:13px;margin-top:8px">From ' + plural(e.n, 'new or changed answer') + ', made ' + esc(C.fmtDate(String(e.at).slice(0, 10))) + ' by Claude, without names. Read the answers themselves on each student’s page.</div>';
    return '<section class="panel" data-fid="ci-sum"><div class="panel-h"><span class="lbl">Summary</span>' + pick + '<span class="grow"></span><button class="btn xs" data-act="ckMake" data-fid="ci-sum-make"' + (busy ? ' disabled' : '') + ' title="Sums up the “Anything else?” answers that are new or changed since the last summary">' + (busy ? 'Claude is reading…' : 'Make it now') + '</button></div><div class="panel-b">' + body +
      (wants ? '<div style="font-size:13px;margin-top:8px" data-ci-sum-wants><b>Want more of this</b> (counted by the app): ' + esc(wants) + '</div>' : '') + '</div></section>';
  },
  ruleText(rule) {
    if (!rule) return '';
    return 'Opens: ' + (rule.unlockedBy === 'Start' ? 'from the start' : rule.unlockedBy === 'Camera Intermediate' ? 'once Intermediate on cameras' : 'after every camera position') + (rule.fromYear < 99 && rule.unlockedBy !== 'Start' ? ', or in program year ' + rule.fromYear : '') +
      '. Intermediate at ' + rule.readyH + 'h, Advanced at ' + rule.leadH + 'h' + (rule.shadowsFirst ? '. Shadow ' + plural(rule.shadowsFirst, 'shift') + ' first' : '') + '.';
  },
  skillPop(k, g) {
    const S = App.SK.byStudent[k], gi = S && S.groups[g], st = H.stu(k); if (!gi) return '';
    const mine = gi.access || gi.stored || '';
    // 2.95.0 (fresh-eyes check, 11 skill pop-ups failed the 5-second test; decision 2393): what to do comes first, why folds below.
    // 2.95.1 (R-118 step 6 release 4b, 2426): the question is the pop-up's title (it read as part of the panel under it), the level now under it
    return '<div class="lbl pop-q" style="margin:0">Set ' + esc(st.name.split(' ')[0]) + '’s ' + esc(g) + ' level</div>' +
      '<div class="pop-h muted" style="font-size:13px"><span>' + esc(st.name) + ' · ' + esc(g) + ' · now</span>' + LV.chip(gi) + '</div><div class="seg wrap" role="group" aria-label="Level">' + [['', 'Auto'], ['Unavailable', 'Unavailable'], ['Open', 'Open'], ['Novice', 'Novice'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']].map(([v, l]) =>
        '<button class="' + (mine === v ? 'on' : '') + '" title="' + esc(SKILL_HELP[v]) + '" data-act="setSkill" data-student="' + esc(k) + '" data-group="' + esc(g) + '" data-v="' + esc(v) + '">' + l + '</button>').join('') + '</div>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-change="pinSkill" data-student="' + esc(k) + '" data-group="' + esc(g) + '"' + (gi.pinned ? ' checked' : '') + (gi.stored ? '' : ' disabled') + '>Pin it (the app never changes a pinned level)</label>' +
      '<details class="pop-why"><summary>Why ' + esc(gi.computed || mine || 'no level yet') + '</summary>' +
      '<dl class="kv" style="font-size:13px;margin-top:8px"><dt>From experience</dt><dd>' + esc(gi.computed || 'No level yet') + '</dd><dt>Your choice</dt><dd>' + esc(mine || 'None (the app decides)') + (gi.pinned ? ' (pinned)' : '') + (gi.source && gi.source !== 'You' ? ' <span class="muted" style="font-weight:400">' + esc(gi.source) + '</span>' : '') + '</dd>' +
      '<dt>Live</dt><dd>' + C.fmtHours(gi.live) + (gi.trainH ? ' (incl. ' + C.fmtHours(gi.trainH) + ' training)' : '') + ' · ' + plural(gi.shifts, 'shift') + (gi.planned ? ' · ' + gi.planned + ' scheduled' : '') + '</dd>' +
      '<dt>Shadowed</dt><dd>' + (gi.shadowN ? plural(gi.shadowN, 'shift') + (gi.shadowH ? ', ' + C.fmtHours(gi.shadowH) : '') : 'Not yet') + (gi.plannedShadow ? ' · ' + gi.plannedShadow + ' planned' : '') + '</dd>' +
      '<dt>Open</dt><dd>' + (gi.closed ? 'No: you marked it Unavailable' : gi.unlocked ? 'Yes: ' + esc(gi.unlockReason) : 'Not yet') + '</dd>' + (gi.next ? '<dt>Next</dt><dd>' + esc(gi.next) + '</dd>' : '') +
      (gi.self ? '<dt>Says</dt><dd>' + esc(gi.self) + (gi.interest ? ' · ' + esc(gi.interest) : '') + '</dd>' : '') + '</dl>' +
      '<div class="muted" style="font-size:12px;margin-top:4px">' + esc(this.ruleText(gi.rule)) + '</div>' + '</details>';
  },

  /* ---------------- notices (2.120.0, R-134 part 1: grouped by Type, Student or Position; each group closed with its count) */
  noticeBy() { const b = App.ui.noticeBy; return b === 'student' || b === 'position' ? b : 'kind'; },
  noticeOpenSet(by) { const o = App.ui.noticeOpen && App.ui.noticeOpen[by]; return o && typeof o === 'object' ? o : {}; },
  notices() {
    const SK = App.SK, by = this.noticeBy(), groups = C.noticeGroups(SK, App.M, by), opened = this.noticeOpenSet(by), lone = groups.length === 1;
    const removed = SK.notices.filter(n => n.state === 'Removed'), unread = C.unreadNotices(SK), info = SK.notices.filter(n => !n.state && n.level !== 'act').length;
    const act = C.noticeAct;
    const item = n => '<div class="conf' + (n.state ? ' read' : '') + '" style="padding:8px 0" data-dbl="openPerson" data-student="' + esc(n.student) + '" data-dbl-tip="open their People card"><div class="conf-who"><b style="font-size:14px">' + esc(n.text) + (n.state === 'Read' ? ' ' + tag('Read', 'outline') : '') + '</b><span class="muted" style="font-size:13px">' + esc(n.detail) + '</span></div><div class="conf-act">' +
      '<button class="btn xs" data-act="openPerson" data-student="' + esc(n.student) + '">Student</button>' + (act(n.kind) || n.kind === 'rotation' ? '<button class="btn xs" data-act="schedStudent" data-student="' + esc(n.student) + '">Find a shift</button>' : '') +
      (n.state === 'Removed' ? '<button class="btn xs" data-act="noticeSet" data-id="' + esc(n.id) + '" data-v="">Restore</button>' :
        (n.state === 'Read' ? '<button class="btn xs ghost" data-act="noticeSet" data-id="' + esc(n.id) + '" data-v="" title="Count it in the red badge again">Mark unread</button>' : '<button class="icon-btn sm" data-act="noticeSet" data-id="' + esc(n.id) + '" data-v="Read" aria-label="Mark read: ' + esc(n.text) + '" title="Mark read: stays here, leaves the red count">' + icon('check', 'ico-sm') + '</button>') +
        '<button class="icon-btn sm" data-act="noticeSet" data-id="' + esc(n.id) + '" data-v="Removed" aria-label="Remove: ' + esc(n.text) + '" title="Remove: hidden for good (Restore from the bottom of this page)">' + icon('minus', 'ico-sm') + '</button>') + '</div></div>';
    let firstAll = true;  // 2.95.0 (2352): the first group's Mark all read is the screen's one filled button
    const html = groups.map(g => {
      const open = lone || Object.prototype.hasOwnProperty.call(opened, g.key), lead = g.fresh && firstAll && !App.readOnly(); if (lead) firstAll = false;
      const kinds = g.kinds.length ? g.kinds.map(k => k[0] + ': ' + k[1]).join(' · ') : g.sub;
      return '<section class="panel nt-group" data-nt-group="' + esc(g.key) + '"><div class="panel-h">' +
        '<button class="nt-fold" data-act="noticeFold" data-g="' + esc(g.key) + '" aria-expanded="' + open + '"' + (lone ? ' disabled' : '') + '><span class="nt-chev" aria-hidden="true">' + (open ? '▾' : '▸') + '</span><span class="nt-title">' + esc(g.title) + '</span></button>' +
        tag(g.fresh ? g.fresh + ' new' : String(g.total), g.act ? 'info' : 'outline') + (g.fresh && g.fresh < g.total ? '<span class="muted" style="font-size:13px">of ' + g.total + '</span>' : '') +
        (kinds ? '<span class="muted nt-kinds" style="font-size:13px">' + esc(kinds) + '</span>' : '') + '<span class="grow"></span>' +
        (g.fresh ? '<button class="btn xs' + (lead ? ' primary' : ' ghost') + '" data-act="noticeAll" data-by="' + esc(by) + '" data-g="' + esc(g.key) + '" data-v="Read" aria-label="' + esc('Mark all read: ' + g.title) + '">Mark all read</button>' : '') +
        '<button class="btn xs ghost" data-act="noticeDelAll" data-by="' + esc(by) + '" data-g="' + esc(g.key) + '" aria-label="' + esc('Remove all: ' + g.title) + '" title="Remove every notice here (Restore from the bottom of this page; Undo takes it all back)">Remove all</button>' +  // 2.36.0 (R-50)
        '</div>' + (open ? '<div class="panel-b" style="padding-top:4px">' + g.list.map(item).join('') + '</div>' : '') + '</section>';
    }).join('');
    const allOpen = groups.length > 1 && groups.every(g => Object.prototype.hasOwnProperty.call(opened, g.key));
    const pick = '<div class="row nt-bar" style="margin-bottom:12px"><span class="muted" style="font-size:13px">Group by</span><div class="seg" role="group" aria-label="Group notices by">' +
      [['kind', 'Type'], ['student', 'Student'], ['position', 'Position']].map(([k, l]) => '<button class="' + (by === k ? 'on' : '') + '" data-act="noticeBy" data-v="' + esc(k) + '" aria-pressed="' + (by === k) + '">' + l + '</button>').join('') + '</div>' +
      (groups.length > 1 ? '<button class="btn xs ghost" data-act="noticeFoldAll" data-v="' + (allOpen ? '' : '1') + '">' + (allOpen ? 'Close all' : 'Open all') + '</button>' : '') +
      '<span class="muted" style="font-size:13px">' + plural(groups.length, by === 'student' ? 'student' : by === 'position' ? 'position' : 'group') + '</span></div>';
    const head = '<div class="row" style="margin-bottom:12px">' + tag(plural(unread.length, 'notice') + ' waiting on you', unread.length ? 'info' : 'ok') + (info ? tag(info + ' for your information', 'outline') : '') + '<span class="muted nt-help" style="font-size:13px">✓ marks a notice read: it stays here but leaves the red count. − removes it (Restore at the bottom). A notice that changes (a new level, a new position) comes back as new.</span></div>';
    return head + (groups.length ? pick : '') + (html || '<section class="panel empty">No skill notices right now.</section>') +
      (removed.length ? '<section class="panel"><div class="panel-h"><button class="btn xs ghost" data-act="toggleRemoved">' + (App.ui.showRemoved ? 'Hide' : 'Show') + ' ' + plural(removed.length, 'removed notice') + '</button></div>' + (App.ui.showRemoved ? '<div class="panel-b" style="padding-top:4px">' + removed.map(item).join('') + '</div>' : '') + '</section>' : '');
  }
};

Object.assign(Act, {
  /* roster filters, sorting and selection */
  pSort(el) { const k = el.dataset.k, cur = App.ui.pSort || { k: 'name', dir: 1 }; App.ui.pSort = { k, dir: cur.k === k ? -cur.dir : (k === 'name' ? 1 : -1) }; App.persistUI(); UI.render(); },
  pFilter(el) { App.ui.pf = Object.assign({}, App.ui.pf, { [el.dataset.k]: el.value }); App.persistUI(); UI.render(); },
  pFilterChk(el) { App.ui.pf = Object.assign({}, App.ui.pf, { [el.dataset.k]: el.checked }); App.persistUI(); UI.render(); },
  // R-134 part 2: Crewmates' sort, Year, School and Per student pick, kept on this computer
  cmSet(el) { App.ui.cm = Object.assign({}, App.ui.cm, { [el.dataset.k]: el.dataset.v }); App.persistUI(); UI.render(); },
  cmSchool(el) { App.ui.cm = Object.assign({}, App.ui.cm, { school: el.value }); App.persistUI(); UI.render(); },
  cmPer(el) { App.ui.cm = Object.assign({}, App.ui.cm, { per: el.value }); App.persistUI(); UI.render(); },
  cmClear() { App.ui.cm = Object.assign({}, App.ui.cm, { year: 'all', school: '' }); App.persistUI(); UI.render(); },
  pSearch(el) { App.ui.pf = Object.assign({}, App.ui.pf, { q: el.value }); UI.render(); },
  pMore() { App.ui.pMore = !App.ui.pMore; App.persistUI(); UI.render(); },  // 2.95.1 (2416)
  pPeriod(el) { App.ui.pPeriod = el.dataset.v === 'month' ? 'month' : 'year'; App.persistUI(); UI.render(); },
  pClear() { App.ui.pf = {}; App.persistUI(); UI.render(); },
  pSel(el) { App.tmp.peopleSel = Object.assign({}, App.tmp.peopleSel, { [el.dataset.student]: el.checked }); UI.render(); },
  pSelAll(el) {
    const sel = Object.assign({}, App.tmp.peopleSel), off = FIND.hidden('people', 'student'); Views.people.rosterList().forEach(r => { if (!off[r.st.key]) sel[r.st.key] = el.checked; });  // 2.59.0: only the rows Find shows
    App.tmp.peopleSel = sel; UI.render();
  },
  pSelNone() { App.tmp.peopleSel = {}; UI.render(); },
  _pChosen() { const sel = App.tmp.peopleSel || {}; return Object.keys(sel).filter(k => sel[k] && App.M.studentByKey[k]); },
  pEmail() {
    const keys = Act._pChosen(); if (!keys.length) return;
    Compose.open({ purpose: 'Students', month: '', reuse: Compose.take('Students'), title: 'Email ' + plural(keys.length, 'student'), body: null, students: keys, copy: 'Copy text', email: 'Send',
      defaults: { subject: (App.M.settings['Program Name'] || 'PiRaiders'), intro: '', closing: '' } });
  },
  pCopyEmails() {
    const keys = Act._pChosen(), list = keys.map(k => App.M.studentByKey[k].email).filter(Boolean);
    if (!list.length) { UI.toast('None of them has a school email on file.', 'err'); return; }
    UI.copy(list.join(', '), null, plural(list.length, 'school email'));
  },
  pBulk(el) {
    const k = el.dataset.k, v = el.value, keys = Act._pChosen(); if (!v || !keys.length) return;
    const n = Store.commit(k + ': ' + v + ' for ' + plural(keys.length, 'student'), tx => keys.forEach(key => { const r = tx.get('Students', key); if (r && r[k] !== v) tx.patch('Students', key, { [k]: v }); }));
    UI.toast(n ? plural(n, 'student') + ' set to ' + v + '. Save to keep it.' : 'Nothing to change.', '', 6000, n ? { label: 'Undo', run: () => Store.undoStep() } : null);
  },
  // 2.52.0 (1525): Monthly cap… and its pop-up are gone

  pSkillPop(el) {
    UI.pop(el, '<div class="stack" style="gap:8px;max-width:300px"><b>Set a position for ' + plural(Act._pChosen().length, 'student') + '</b>' +
      '<label class="field">Position<select class="sel" id="pSkG">' + App.SK.order.map(g => opt(g, g, '')).join('') + '</select></label>' +
      '<label class="field">Set to<select class="sel" id="pSkL">' + [['', 'Auto (the rules decide)']].concat(C.SKILL_SCALE.map(x => [x, x])).map(x => opt(x[0], x[1], 'Open')).join('') + '</select></label>' +
      '<div class="muted" style="font-size:13px">Open lets them start learning now; Unavailable keeps them off it. A level lower than their experience is pinned.</div><button class="btn sm primary" data-act="pSkillSet">Apply</button></div>');
  },
  pSkillSet() {
    const g = ($('#pSkG') || {}).value, v = ($('#pSkL') || {}).value, keys = Act._pChosen(); UI.closePop(); if (!g) return;
    const n = Store.commit(g + ': ' + (v || 'auto') + ' for ' + plural(keys.length, 'student'), tx => keys.forEach(k => {
      const key = k + '|' + g, cur = tx.get('Skills', key), gi = (App.SK.byStudent[k] || { groups: {} }).groups[g];
      const op = C.skillSetRow(gi, cur, k, g, v, App.now());  // 2.53.0: the same rule as the cell's pop-up and Batch edit
      if (op && op.del) tx.del('Skills', op.del); else if (op) tx.put('Skills', op.row);
    }));
    if (n) UI.toast(g + ' set for ' + plural(keys.length, 'student') + '. Save to keep it.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /* skill notices: read, remove, restore */
  noticeSet(el) {
    const n = App.SK.notices.find(x => x.id === el.dataset.id); if (!n) return;
    Act._noticeState([n], el.dataset.v);
  },
  /** 2.121.0 (R-134 part 1): a group's notices, by the grouping on screen. */
  _noticeGroup(el) { const g = C.noticeGroups(App.SK, App.M, el.dataset.by).find(x => x.key === el.dataset.g); return g ? g.list : []; },
  noticeAll(el) { Act._noticeState(Act._noticeGroup(el).filter(n => !n.state), el.dataset.v); },
  /** 2.36.0 (R-50): Delete all in one group: asks first, one Undo. They go to Removed (Restore brings one back). */
  async noticeDelAll(el) {
    const list = Act._noticeGroup(el); if (!list.length) return;
    if (!await UI.confirm('Remove ' + plural(list.length, 'notice') + '?', 'They leave this list. Restore brings one back from the bottom of this page, and Undo takes it all back.', 'Remove all')) return;
    Act._noticeState(list, 'Removed');
  },
  noticeBy(el) { App.ui.noticeBy = el.dataset.v; App.persistUI(); UI.render(); },
  noticeFold(el) {
    const by = Views.people.noticeBy(), all = Object.assign({}, App.ui.noticeOpen), o = Object.assign({}, Views.people.noticeOpenSet(by)), k = el.dataset.g;
    if (Object.prototype.hasOwnProperty.call(o, k)) delete o[k]; else o[k] = 1;
    all[by] = o; App.ui.noticeOpen = all; App.persistUI(); UI.render();
  },
  noticeFoldAll(el) {
    const by = Views.people.noticeBy(), all = Object.assign({}, App.ui.noticeOpen), o = {};
    if (el.dataset.v) C.noticeGroups(App.SK, App.M, by).forEach(g => { o[g.key] = 1; });
    all[by] = o; App.ui.noticeOpen = all; App.persistUI(); UI.render();
  },
  _noticeState(list, v) {
    const M = App.M;
    Store.commit((v === 'Removed' ? 'Remove ' : v === 'Read' ? 'Mark read: ' : 'Restore ') + plural(list.length, 'notice'), tx => list.forEach(n => {
      const key = M.year + '|' + n.id;
      if (!v) tx.del('Notice States', key);
      else tx.put('Notice States', { 'School Year': M.year, 'Notice ID': n.id, 'Student Key': n.student, State: v, Text: n.text, 'Updated At': App.now() });
    }));
  },
  toggleRemoved() { App.ui.showRemoved = !App.ui.showRemoved; App.persistUI(); UI.render(); },
  peopleView(el) { App.ui.peopleView = el.dataset.v; App.persistUI(); UI.render(); },
  peopleFilter(el) { App.ui.peopleFilter = el.dataset.v; App.persistUI(); UI.render(); },
  boardFilter(el) { App.ui.boardFilter = el.dataset.v; App.persistUI(); UI.render(); },
  pickPerson(el) {
    App.ui.personKey = el.dataset.student; App.persistUI(); UI.render();
    const c = $('.person'); if (c && window.innerWidth < 900 && c.scrollIntoView) c.scrollIntoView({ block: 'start' });  // on a phone the card sits below the roster
  },
  openPerson(el) { Object.assign(App.ui, { tab: 'people', peopleView: 'students', personKey: el.dataset.student }); App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  goPeople(el) { Object.assign(App.ui, { tab: 'people', peopleView: el.dataset.v || 'students' }); App.persistUI(); UI.render(); },
  goSkillRules() { Object.assign(App.ui, { tab: 'setup', setupView: 'skills' }); App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  schedStudent(el) { Object.assign(App.ui, { tab: 'schedule', schedView: 'month', sel: el.dataset.student }); App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  async showContact(el) {
    const k = el.dataset.student;
    try { const c = await Api.contact(k); App.tmp.contact = Object.assign({}, App.tmp.contact, { [k]: c }); UI.render(); }
    catch (e) { UI.toast('Couldn’t load contact details: ' + e.message, 'err'); }
  },
  hideContact(el) { const c = Object.assign({}, App.tmp.contact); delete c[el.dataset.student]; App.tmp.contact = c; App.tmp.contactEdit = ''; UI.render(); },
  contactEdit(el) { App.tmp.contactEdit = el.dataset.student; UI.render(); },
  async saveContact(el) {
    const k = el.dataset.student, phone = ($('#ctPhone') || {}).value || '', mail = ($('#ctMail') || {}).value || '', id = ($('#ctId') || {}).value;
    try {
      const c = await Api.setContact({ key: k, phone: phone, personalEmail: mail, studentId: id === undefined ? undefined : id.trim() });
      App.tmp.contact = Object.assign({}, App.tmp.contact, { [k]: c }); App.tmp.contactEdit = '';
      // The page only ever holds the "••12" marker; refresh it so field trip checks see the new ID now.
      [Store.base, Store.work].forEach(db => { const r = (db.Students || []).find(x => x['Student Key'] === k); if (r) r['District Student ID'] = c.masked || ''; });
      App.rebuild(); UI.render(); UI.toast('Saved to the Students tab.');
    } catch (e) { UI.toast(e.message, 'err'); }
  },
  skillPop(el) { const html = Views.people.skillPop(el.dataset.student, el.dataset.group); if (html) UI.pop(el, '<div class="stack" style="gap:8px;max-width:340px">' + html + '</div>', { beside: el.closest('.col-side'), quiet: true }); },  // 2.95.2 (2433): beside the student's card, not over it
  setSkill(el) {
    const k = el.dataset.student, g = el.dataset.group, v = el.dataset.v, key = k + '|' + g, cur = Store.get('Skills', key);
    const gi = App.SK.byStudent[k].groups[g];
    // A level below what the experience shows only sticks when it is pinned. Open and Unavailable are never pinned (Core.skillSetRow, 2.53.0).
    const op = C.skillSetRow(gi, cur, k, g, v, App.now()), pin = !!(op && op.row && op.row.Pinned);
    if (op) Store.commit(H.stu(k).name + ' · ' + g + ': ' + (v || 'auto'), tx => { if (op.del) tx.del('Skills', op.del); else tx.put('Skills', op.row); });
    UI.closePop();
    if (pin && !(cur && C.bool(cur.Pinned))) UI.toast('Pinned at ' + v + ', so experience will not raise it. Untick Pin to let it update again.', '', 6000);
  },
  /* 2.53.0 (R-79): Batch edit on the skills board (Edit several before 2.54.0) */
  bdEdit() { App.tmp.boardEdit = { sel: {}, level: 'Open' }; UI.render(); },
  bdDone() { App.tmp.boardEdit = null; UI.render(); },
  bdClear() { if (App.tmp.boardEdit) App.tmp.boardEdit.sel = {}; UI.render(); },
  bdTick(el) { const e = App.tmp.boardEdit; if (!e) return; e.sel[el.dataset.student + '|' + el.dataset.group] = el.checked; UI.render(); },
  bdRow(el) { const e = App.tmp.boardEdit; if (!e) return; App.SK.order.forEach(g => { e.sel[el.dataset.student + '|' + g] = el.checked; }); UI.render(); },
  bdCol(el) { const e = App.tmp.boardEdit; if (!e) return; Views.people.boardStudents().forEach(s => { e.sel[s.key + '|' + el.dataset.group] = el.checked; }); UI.render(); },
  bdApply() {
    const e = App.tmp.boardEdit; if (!e) return; const v = ($('#bdLevel') || {}).value || '';
    const shown = {}; Views.people.boardStudents().forEach(s => { shown[s.key] = 1; });
    const cells = Object.keys(e.sel).filter(k => e.sel[k] && shown[k.split('|')[0]]);
    if (!cells.length) { UI.toast('Tick a cell first.', 'err'); return; }
    const ops = C.skillBatchOps(App.SK, cells, v, App.now(), key => Store.get('Skills', key));
    e.level = v; e.sel = {};  // bug-check: cleared before the commit redraws the board
    if (!ops.length) { UI.render(); UI.toast('Nothing to change: ' + plural(cells.length, 'cell') + ' already ' + (v || 'Auto') + '.'); return; }
    Store.commit((v || 'Auto') + ' on ' + plural(ops.length, 'skill'), tx => ops.forEach(o => { if (o.del) tx.del('Skills', o.del); else tx.put('Skills', o.row); }));
    const pinned = ops.filter(o => o.row && o.row.Pinned).length;
    UI.toast(plural(ops.length, 'cell') + ' set to ' + (v || 'Auto') + (pinned ? ' (' + pinned + ' pinned: below their experience)' : '') + '. Save to keep it.', '', 7000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** 2.53.0 (R-79): People › Check-in › Email them…: the students who haven't answered (school emails, Bcc, as Email… does). */
  ckMonth(el) { App.ui.ckMonth = el.value; App.persistUI(); UI.render(); },
  async ckMake() {
    if (App.tmp.ckBusy) return; App.tmp.ckBusy = true; UI.render();
    let r = null, err = ''; try { r = await Api.aiCheckin({}); } catch (e) { err = e.message || String(e); } finally { App.tmp.ckBusy = false; }
    if (r) {  // the server saved it in Settings: the page takes the same row as saved (it never edits that setting), so the To-do and this panel see it now
      [Store.base, Store.work].forEach(db => { const rows = db.Settings = db.Settings || [], x = rows.find(y => y.Setting === C.CHECKIN_SUM_KEY); if (x) x.Value = r.value; else rows.push({ Setting: C.CHECKIN_SUM_KEY, Value: r.value, Notes: '' }); });
      Store.reindex('Settings'); App.ui.ckMonth = r.month; App.persistUI(); App.rebuild();
    }
    UI.render(); UI.toast(err ? err : r.entry.few ? 'Not enough answers in ' + C.fmtMonth(r.month) + ' to sum up.' : C.fmtMonth(r.month) + '’s summary is ready.', err ? 'err' : '', err ? 9000 : 4000);
  },
  ciEmail() {
    const keys = Views.people.ci().missing; if (!keys.length) return;
    Compose.open({ purpose: 'Students', month: '', reuse: Compose.take('Students'), title: 'Email ' + plural(keys.length, 'student'), body: null, students: keys, copy: 'Copy text', email: 'Send',
      defaults: { subject: (App.M.settings['Program Name'] || 'PiRaiders') + ': the skills check-in', intro: 'Please fill in the skills check-in on the last page of the Crew form.', closing: '' } });
  },
  pinSkill(el) {
    const k = el.dataset.student, g = el.dataset.group, key = k + '|' + g, cur = Store.get('Skills', key); if (!cur) return;
    Store.commit((el.checked ? 'Pin ' : 'Unpin ') + H.stu(k).name + ' · ' + g, tx => tx.patch('Skills', key, { Pinned: el.checked }));
    UI.closePop();
  }
});

Object.assign(Act, {
  /** People card › Independent filming: the student's row in Independent › Students. */
  indStu(el) { if (!UI.goTo({ tab: 'i-students', to: '[data-ind-stu="' + cssv(el.dataset.key) + '"]', focus: false })) UI.toast('Independent › Filmers lists active students in grade ' + C.indClearing(App.M.settings).grade + ' and up.'); }
});
['bdEdit', 'bdApply', 'bdTick', 'bdRow', 'bdCol', 'ckMake'].forEach(a => EDIT_ACTS.add(a));  // 2.53.0 (R-79); 2.80.0: ckMake
