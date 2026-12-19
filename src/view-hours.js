/* 2.78.0 (R-98, your Keep on 2020): Undo import on Crews › Hours › Import (the last import); the check screen says it saves at once and Undo import takes it back. */
/* 2.52.0 (1530): the same four cards as every Overview; a check has the shared .chk look; Crew done at … (1524). */
/* 2.27.1: "Skyward" and "the app" instead of "clocked" and "expected" (your Change on 830).
 * 2.27.0 (R-21): the HOURS workspace (its own button beside Home, Scheduler, Hiring and Independent: your Change on 775).
 * Skyward's Timesheet Weeks report, read in full once a month (your Change on 777), one row per student per week, compared with what the app
 * planned: crew shifts and independent games together. Checks · Weeks · Events · Import. The rules live in Core (hoursChecks, hoursImportPlan,
 * hoursEstimates); the PDF is read on the server, so employee numbers never reach this page (decision 780). */
'use strict';

const HRS = {
  /** Core.hoursChecks for the model on screen (worked out once per model). */
  data() { const M = App.M; if (!HRS._m || HRS._m !== M || HRS._rev !== Store.rev || HRS._pend !== Store.pending.size) { HRS._m = M; HRS._rev = Store.rev; HRS._pend = Store.pending.size; HRS._d = C.hoursChecks(M); } return HRS._d; },
  name(k) { const s = App.M.studentByKey[k]; return s ? s.name : k; },
  week(w) { return 'Week of ' + C.fmtDate(w); },
  h(v) { return v === null || v === undefined ? '—' : C.fmtHM(v); },
  lastImport() { return (App.M.db.Imports || []).filter(r => r.Kind === 'Skyward' && (!r['School Year'] || r['School Year'] === App.M.year)).sort((a, b) => String(b['Imported At']).localeCompare(String(a['Imported At'])))[0] || null; },
  /** 2.91.0 (R-118 slice 8, 2331): Hours is one Crews tab; its screens are views under the title (Import the report… opens the Import page). */
  VIEWS: [['k-checks', 'Checks'], ['k-weeks', 'Weeks'], ['k-events', 'Events'], ['k-report', 'Report']],
  views() {
    const t = App.ui.tab;
    return '<div class="seg hrs-views" role="group" aria-label="Hours views">' + HRS.VIEWS.map(([k, l]) => '<button class="' + (t === k ? 'on' : '') + '" data-act="tab" data-tab="' + esc(k) + '" data-hrs-view="' + esc(k) + '" aria-pressed="' + (t === k) + '">' + l + (k === 'k-checks' && HRS.openCount() ? ' <span class="badge">' + HRS.openCount() + '</span>' : '') + '</button>').join('') + '</div>';
  },
  head(title, extra) {
    const li = HRS.lastImport(), imp = App.ui.tab === 'k-import';
    return '<div class="page-head"><h1 class="page-title">' + esc(imp ? 'Import Skyward hours' : 'Hours') + '</h1>' + HRS.views() + '<span class="muted">' + (li ? 'Last import ' + esc(C.fmtDate(String(li['Imported At']).slice(0, 10), { year: true })) + ' · ' + esc(li.Notes || '') : 'No Skyward report imported yet') + '</span><span class="grow"></span>' +
      (extra || '') + (imp ? '' : '<button class="btn sm' + (HRS.none() ? '' : ' primary') + '" data-act="tab" data-tab="k-import"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('doc') + 'Import the report…</button>') + '</div>';  // 2.91.0: the Import page's own button is Choose the PDF…
  },
  /** R-45 part 4a (3741): nothing imported yet: the title row's Import goes plain and the empty screen carries the filled one. */
  none() { try { return !HRS.data().any; } catch (e) { return false; } },
  empty(text) {
    return '<section class="panel"><div class="panel-b"><div class="empty hrs-empty">' + icon('clock') + '<b>No Skyward hours yet.</b><span>' + text + '</span>' +
      (App.readOnly() ? '' : '<button class="btn primary" data-act="tab" data-tab="k-import" data-hrs-empty-import>' + icon('doc') + 'Import the report…</button>') + '</div></div></section>';
  },
  /** Open checks (Home's Needs you, the tab badge). */
  openCount() { try { return HRS.data().open.length; } catch (e) { return 0; } },
  settledMap() { return C.hoursSettled(App.M.settings, App.M.year); },
  settleKey() { return C.HOURS_SETTLED_PREFIX + App.M.year; }
};

/* ---------------- Crews › Hours › Checks */
Views['k-checks'] = {
  badge() { return HRS.openCount(); },
  render() {
    const D = HRS.data(), show = !!App.ui.hrsShowSettled, ro = App.readOnly();
    if (!D.any) return HRS.head('Hours') + HRS.empty('Run Skyward’s <b>Timesheet Weeks</b> report for the whole school year, save it as a PDF, and import it. The app matches your students, keeps one row per student per week, and lists here what to look at.');  // 2.27.1 bug-check: one button, the text in its own lines; R-45 part 4a: the button is here
    const list = D.checks.filter(c => show || !c.settled), settled = D.checks.filter(c => c.settled).length;
    const GROUPS = [['event', 'Event times to check', 'The whole crew’s Skyward hours are off the plan the same way: the event’s times are the likely mistake.'],
      ['noEvent', 'Weeks with no event', 'Several students have Skyward hours in a week the app has nothing for.'],
      ['student', 'Students', 'A week more than ' + C.fmtHours(D.options.close) + ' off the app’s hours in Skyward, or a crew week with no Skyward hours.'],
      ['unsubmitted', 'Not approved yet in Skyward', 'Check these in Skyward.']];
    // 2.35.0 (R-37, decision 1012): Looks right for a whole week, or one student's season, when there's more than one.
    const openStu = D.checks.filter(c => c.kind === 'student' && !c.settled), byWeek = {}, byStu = {};
    openStu.forEach(c => { byWeek[c.week] = (byWeek[c.week] || 0) + 1; byStu[c.student] = (byStu[c.student] || 0) + 1; });
    const card = c => {
      const who = c.student ? '<b>' + esc(HRS.name(c.student)) + '</b> · ' : '', when = c.week ? HRS.week(c.week) : c.date ? C.fmtDate(c.date) : '';
      const btns = [];
      if (c.kind === 'event' && c.suggestEnd && !c.settled) btns.push('<button class="btn xs primary" data-act="hrsMoveEnd" data-event="' + esc(c.event) + '" data-shift="' + esc(c.shift || '') + '" data-end="' + esc(c.suggestEnd) + '"' + (ro ? ' disabled' : '') + '>Crew done at ' + esc(C.fmtTime(c.suggestEnd)) + '</button>');
      if (c.kind === 'event') btns.push('<button class="btn xs' + (c.suggestEnd ? ' ghost' : '') + '" data-act="go" data-tab="' + esc(H.evTab(c.event)) + '" data-ui-event-key="' + esc(c.event) + '" data-ui-event-scope="season" data-ui-ev-view="list" data-to="' + esc('[data-fid="ev-Event End"]') + '">Fix the times</button>');  // 2.35.0: lands on the end time
      if (c.kind === 'noEvent') btns.push('<button class="btn xs" data-act="hrsAddEvent" data-d="' + esc(C.addDays(c.week, 5)) + '"' + (ro ? ' disabled' : '') + '>Add the event</button>');
      if (c.kind === 'student' || c.kind === 'unsubmitted') btns.push('<button class="btn xs" data-act="hrsShowWeek" data-student="' + esc(c.student) + '" data-week="' + esc(c.week) + '">Show me</button>');
      if (c.shift && c.kind === 'student') btns.push('<button class="btn xs ghost" data-act="gotoShift" data-shift="' + esc(c.shift) + '">The shift</button>');
      if (c.game && c.kind === 'student') btns.push('<button class="btn xs ghost" data-act="indOpen" data-event="' + esc(c.game) + '">The game</button>');  // QA: a game-only week
      if (c.kind === 'student' && !c.settled && !ro && byWeek[c.week] > 1) btns.push('<button class="btn xs ghost" data-act="hrsSettleMany" data-week="' + esc(c.week) + '">Looks right: the whole week (' + byWeek[c.week] + ')</button>');
      if (c.kind === 'student' && !c.settled && !ro && byStu[c.student] > 1) btns.push('<button class="btn xs ghost" data-act="hrsSettleMany" data-student="' + esc(c.student) + '">Looks right: all of ' + esc(HRS.name(c.student).split(' ')[0]) + '’s (' + byStu[c.student] + ')</button>');
      btns.push(c.settled ? '<button class="btn xs ghost" data-act="hrsSettle" data-id="' + esc(c.id) + '" data-on="0"' + (ro ? ' disabled' : '') + '>Bring it back</button>' :
        '<button class="btn xs ghost" data-act="hrsSettle" data-id="' + esc(c.id) + '" data-print="' + esc(c.print) + '" data-on="1"' + (ro ? ' disabled' : '') + (c.kind === 'unsubmitted' ? ' title="You know about it: it leaves the list until Skyward says something else about that week (approved weeks leave by themselves)"' : '') + '>' + (c.kind === 'noEvent' ? 'Not ours' : c.kind === 'event' ? 'Keep as is' : c.kind === 'unsubmitted' ? 'Hide until Skyward changes' : 'Looks right') + '</button>');  // 2.83.1 (Fix now #15, IH-14): an unsubmitted week isn't "right"
      return '<div class="hrs-check chk ' + (c.settled ? 'settled' : c.kind === 'unsubmitted' ? 'info' : 'warn') + '" data-check="' + esc(c.id) + '"><div class="hrs-ct chk-t">' + tag(c.title, c.settled ? 'outline' : c.kind === 'unsubmitted' ? 'info' : 'warn') + '<span class="muted">' + who + esc(when) + '</span></div>' +
        '<div class="hrs-cx chk-x">' + esc(c.text) + '</div><div class="hrs-cb chk-b">' + btns.join('') + '</div></div>';
    };
    // 2.52.0 (his note, decision 1530): the same summary cards as every other Overview, one per kind of check; a card lands on its list.
    const CARD = { event: ['warn', 'Event times', 'Crews whose Skyward hours are off the plan the same way.'], noEvent: ['warn', 'Weeks with no event', 'Skyward hours in a week the app has nothing for.'],
      student: ['warn', 'Students’ weeks', 'More than ' + C.fmtHours(D.options.close) + ' off, or no Skyward hours on a crew week.'], unsubmitted: ['info', 'Not approved', 'Weeks Skyward still has as not approved.'] };
    const cards = '<div class="attn ov-cards hrs-cards">' + GROUPS.map(([k]) => { const n = D.open.filter(c => c.kind === k).length, cl = n ? CARD[k][0] : 'ok';
      return '<button class="attn-card ' + cl + '" data-act="go" data-tab="k-checks" data-to="' + esc('[data-hgrp="' + H.css(k) + '"]') + '" data-miss="Nothing open there." data-card="' + esc(k) + '"><span class="attn-num tnum">' + (n || '✓') + '</span><span class="attn-t">' + esc(CARD[k][1]) + '</span><span class="attn-d">' + esc(CARD[k][2]) + '</span></button>'; }).join('') + '</div>';
    const body = GROUPS.map(([k, t, sub]) => { const l = list.filter(c => c.kind === k); return l.length ? '<section class="panel" data-hgrp="' + esc(k) + '"><div class="panel-h"><b>' + t + '</b><span class="muted">' + l.filter(c => !c.settled).length + ' to look at' + '</span></div><div class="panel-b"><p class="muted hrs-sub">' + esc(sub) + '</p>' + l.map(card).join('') + '</div></section>' : ''; }).join('');
    return HRS.head('Hours') +
      '<div class="row" style="margin:0 0 12px"><span class="muted">' + plural(D.open.length, 'check') + ' to look at' + (settled ? ' · ' + settled + ' settled' : '') + '. Weeks run Sunday to Saturday, like Skyward; crew shifts and independent games count together.</span><span class="grow"></span>' +
      (settled ? '<label class="check"><input type="checkbox" data-change="hrsShowSettled"' + (show ? ' checked' : '') + '>Show settled</label>' : '') + '</div>' + cards +
      (body || '<section class="panel"><div class="panel-b"><div class="note ok">' + icon('check') + ' Nothing to look at: every week is within ' + esc(C.fmtHours(D.options.close)) + ' of the app’s hours.</div></div></section>');
  }
};

/* ---------------- Crews › Hours › Weeks */
Views['k-weeks'] = {
  render() {
    const D = HRS.data(), M = App.M;
    if (!D.any) return HRS.head('Weeks') + HRS.empty('Weeks shows each student’s Skyward hours week by week beside the app’s, once you import the report.');  // 2.91.0 (5-second test); R-45 part 4a: its own button
    const weeks = Array.from(new Set(D.weeks.filter(r => r.clocked !== null || (r.week >= D.firstWeek && r.week <= D.lastWeek)).map(r => r.week))).sort();
    const studs = Array.from(new Set(D.weeks.map(r => r.student))).filter(k => M.studentByKey[k]).sort((a, b) => HRS.name(a).localeCompare(HRS.name(b)));
    const at = {}; D.weeks.forEach(r => { at[r.student + '|' + r.week] = r; });
    const open = {}; D.open.forEach(c => { if (c.student && c.week) open[c.student + '|' + c.week] = 1; });
    const fl = App.ui.hrsWho || '';
    const rows = studs.filter(k => !fl || k === fl).map(k => {
      let tc = 0, tp = 0;
      const cells = weeks.map(w => {
        const r = at[k + '|' + w]; if (!r) return '<td class="hrs-c none"></td>';
        tc += r.clocked || 0; tp += r.expected || 0;
        const cls = open[k + '|' + w] ? 'warn' : r.clocked === null ? 'miss' : 'ok', sel = App.ui.hrsWeek === w && App.ui.hrsSel === k ? ' sel' : '';
        return '<td class="hrs-c ' + cls + sel + '"><button class="hrs-cell" data-act="hrsCell" data-student="' + esc(k) + '" data-week="' + esc(w) + '" title="' + esc(HRS.week(w) + ': Skyward ' + HRS.h(r.clocked) + ', the app ' + HRS.h(r.expected)) + '">' +
          '<span class="tnum">' + HRS.h(r.clocked) + '</span><span class="tnum muted">' + HRS.h(r.expected) + '</span></button></td>';
      }).join('');
      const diff = Math.round((tc - tp) * 100) / 100;
      return '<tr data-hrs-row="' + esc(k) + '" data-find-text="' + esc(HRS.name(k)) + '"><th><button class="linkish" data-act="hrsWho" data-student="' + esc(k) + '">' + esc(HRS.name(k)) + '</button></th>' + cells + '<td class="tnum hrs-tot">' + HRS.h(tc) + '</td><td class="tnum hrs-tot">' + HRS.h(tp) + '</td><td class="tnum hrs-tot ' + (Math.abs(diff) >= D.options.close ? 'warn' : '') + '">' + (diff > 0 ? '+' : diff < 0 ? '−' : '') + HRS.h(Math.abs(diff)) + '</td></tr>';
    }).join('');
    const sel = App.ui.hrsSel && App.ui.hrsWeek ? at[App.ui.hrsSel + '|' + App.ui.hrsWeek] : null;  // QA: the cell you open is not a filter (hrsWho is)
    const detail = sel ? '<section class="panel" data-hrs-detail><div class="panel-h"><b>' + esc(HRS.name(sel.student)) + ' · ' + esc(HRS.week(sel.week)) + '</b><span class="grow"></span><button class="icon-btn" data-act="hrsCell" data-student="" data-week="" aria-label="Close">' + icon('x') + '</button></div><div class="panel-b">' +
      '<dl class="kv"><dt>Skyward</dt><dd>' + (sel.clocked === null ? 'No hours this week' : HRS.h(sel.clocked) + ' · ' + esc(sel.status || '') + (sel.edited ? ' · edited in Skyward' : '') + (sel.was ? ' · was ' + esc(sel.was) : '')) + '</dd>' +
      '<dt>The app</dt><dd>' + HRS.h(sel.expected) + (sel.expected !== sel.planned ? ' (planned ' + HRS.h(sel.planned) + '; an event the crew was off on counts at the crew’s hours)' : '') + '</dd></dl>' +
      (sel.items.length ? '<table class="tbl"><tbody>' + sel.items.map(i => '<tr><td>' + esc(C.fmtDate(i.date)) + '</td><td>' + (i.kind === 'game' ? tag('Independent', 'info') + ' ' : '') + '<button class="linkish" data-act="' + (i.kind === 'game' ? 'indOpen' : 'gotoShift') + '" data-shift="' + esc(i.key) + '" data-event="' + esc(i.event) + '">' + esc(i.label) + '</button>' + (i.status ? ' <span class="muted">(' + esc(i.status) + ')</span>' : '') + (i.noTime ? ' ' + tag('No start time', 'warn') : '') + '</td><td class="tnum">' + HRS.h(i.hours) + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">Nothing planned this week.</p>') + '</div></section>' : '';
    return HRS.head('Weeks', (fl ? '<button class="btn sm ghost" data-act="hrsWho" data-student="">All students</button>' : '') + FIND.box('hrs-weeks', 'a student')) +  // 2.59.0 (R-81)
      '<p class="muted" style="margin:0 0 8px">Each cell: hours in <b>Skyward</b> over hours in <b>the app</b> (crew shifts as credited by your attendance, or as scheduled when it isn’t recorded, plus independent games). Amber = a check to look at. Totals are the weeks shown.</p>' + detail +
      '<div class="scroll-x" data-keep="hrsweeks" data-find-scope="hrs-weeks"><table class="tbl hrs-grid"><thead><tr><th>Student</th>' + weeks.map(w => '<th class="tnum" title="' + esc(HRS.week(w)) + '">' + esc(C.fmtDate(w).replace(/^\w+ /, '')) + '</th>').join('') + '<th title="Their Skyward hours for these weeks">Skyward</th><th title="The app’s hours for the same weeks">The app</th><th title="Skyward minus the app">Difference</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
};

/* ---------------- Crews › Hours › Events */
Views['k-events'] = {
  render() {
    const D = HRS.data(), M = App.M, est = C.hoursEstimates(M, D);
    if (!D.any) return HRS.head('Events') + HRS.empty('Events shows each event’s crew in Skyward against the hours it planned, and better estimates by event type, once you import the report.');  // 2.91.0 (5-second test); R-45 part 4a: its own button
    const fits = Object.keys(D.fit).map(k => D.fit[k]).filter(f => M.eventByKey[f.event]).sort((a, b) => String(M.eventByKey[a.event].date).localeCompare(String(M.eventByKey[b.event].date)));
    const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + C.fmtHM(Math.abs(v));
    const rows = fits.map(f => { const ev = M.eventByKey[f.event]; return '<tr' + (f.flagged ? ' class="warn"' : '') + '><td>' + esc(C.fmtDate(ev.date)) + '</td><td><button class="linkish" data-act="openEvent" data-event="' + esc(ev.key) + '">' + esc(ev.name) + '</button>' + (f.flagged ? ' ' + tag('Check the times', 'warn') : '') + '</td><td class="tnum">' + HRS.h(f.planned) + '</td><td class="tnum">' + HRS.h(f.clocked) + '</td><td class="tnum">' + sign(f.median) + '</td><td class="tnum">' + f.n + '</td></tr>'; }).join('');
    const ests = Object.keys(est).map(t => '<li><b>' + esc(t) + ':</b> ' + esc(est[t].text) + (est[t].suggest ? ' <button class="linkish" data-act="go" data-tab="setup" data-ui-setup-view="types">Settings › Crews › Event types</button>' : '') + '</li>').join('');
    return HRS.head('Events', FIND.box('hrs-events', 'an event')) +  // 2.59.0 (R-81)
      '<section class="panel"><div class="panel-h"><b>Each event’s crew against its plan</b><span class="muted">Students who worked only that event that week</span></div><div class="panel-b"><div class="scroll-x" data-keep="hrsev" data-find-scope="hrs-events"><table class="tbl"><thead><tr><th>Date</th><th>Event</th><th title="The hours the app planned for the event">Planned</th><th title="The usual Skyward hours of the students who worked only this event that week">Crew in Skyward (typical)</th><th title="Skyward minus the plan">Difference</th><th title="How many students worked only this event that week">Students</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" class="muted">No week yet with a single event.</td></tr>') + '</tbody></table></div>' +
      '<p class="muted" style="margin:8px 0 0;font-size:13px">An event is flagged when ' + D.options.minCrew + ' or more students worked only it that week, the typical difference is ' + D.options.eventGap + ' minutes or more, and 3 of 4 are off the same way (Settings › Hours).</p></div></section>' +
      '<section class="panel"><div class="panel-h"><b>Better estimates</b><span class="muted">By event type, from 3 or more events; only when the difference reaches a half hour</span></div><div class="panel-b">' + (ests ? '<ul class="hrs-est">' + ests + '</ul>' : '<p class="muted">Not enough events yet.</p>') + '</div></section>';
  }
};

/* ---------------- Crews › Hours › Import */
Views['k-import'] = {
  render() {
    const ro = App.readOnly(), hist = (App.M.db.Imports || []).filter(r => r.Kind === 'Skyward').sort((a, b) => String(b['Imported At']).localeCompare(String(a['Imported At'])) || String(b['Source ID']).localeCompare(String(a['Source ID']))), undo = C.hoursUndoable(App.M.db);  // 2.78.0 (R-98, 2020)
    return HRS.head('Import') +
      '<section class="panel"><div class="panel-h"><b>Skyward’s Timesheet Weeks report</b></div><div class="panel-b stack">' +
      '<ol class="hrs-steps"><li>In Skyward, run <b>Timesheet Weeks</b> for the <b>whole school year</b> and save it as a PDF (once a month is enough).</li><li>Choose that PDF here. Nothing is saved until you check what it will do.</li></ol>' +
      '<div class="row"><label class="btn primary' + (ro ? ' disabled' : '') + '">' + icon('doc') + 'Choose the PDF…<input type="file" accept="application/pdf,.pdf" data-change="hrsPdf" hidden' + (ro ? ' disabled' : '') + '></label>' +
      (Api.demo ? '<button class="btn" data-act="hrsSample"' + (ro ? ' disabled' : '') + '>Try a sample report</button>' : '') + '</div>' +
      '<details class="hrs-paste"><summary>Or paste the report’s text</summary><p class="muted" style="margin:8px 0">Open the PDF, select all (Ctrl+A), copy, and paste here.</p><textarea class="inp" id="hrsText" rows="6" placeholder="Full Name  Emp Nbr  Start Date …"></textarea><div class="row" style="margin-top:8px"><button class="btn" data-act="hrsPasteGo"' + (ro ? ' disabled' : '') + '>Check the text</button></div></details>' +
      '<p class="muted" style="margin:0;font-size:13px">Repeat it as often as you like: a week already in is skipped, a changed week is updated (the old total is kept), and nothing is ever deleted. Employee numbers stay on the server; this page shows ••39.</p></div></section>' +
      (hist.length ? '<section class="panel"><div class="panel-h"><b>Earlier imports</b></div><div class="panel-b"><table class="tbl"><tbody>' + hist.slice(0, 12).map((r, i) => '<tr><td>' + esc(C.fmtDate(String(r['Imported At']).slice(0, 10), { year: true })) + ' ' + esc(C.fmtTime(String(r['Imported At']))) + '</td><td>' + plural(+r.Added || 0, 'new week') + ', ' + plural(+r.Updated || 0, 'changed week') + '</td><td class="muted">' + esc(r.Notes || '') + '</td><td>' + (i === 0 && undo && undo.src === r['Source ID'] && !ro ? '<button class="btn xs" data-act="hrsUndo" data-fid="hrs-undo">Undo import</button>' : '') + '</td></tr>').join('') + '</tbody></table></div></section>' : '');
  }
};

Object.assign(Act, {
  hrsShowSettled(el) { App.ui.hrsShowSettled = el.checked; UI.render(); },
  hrsWho(el) { App.ui.hrsWho = el.dataset.student || ''; App.ui.hrsWeek = ''; App.ui.hrsSel = ''; UI.render(); },
  hrsCell(el) { App.ui.hrsSel = el.dataset.student || ''; App.ui.hrsWeek = el.dataset.student ? el.dataset.week || '' : ''; UI.render(); },
  hrsShowWeek(el) { UI.goTo({ tab: 'k-weeks', ui: { hrsWho: '', hrsSel: el.dataset.student, hrsWeek: el.dataset.week }, to: '[data-hrs-detail]' }); },
  hrsAddEvent(el) { UI.setMode('sched'); App.ui.tab = 'events'; UI.render(); Act.newEvent({ dataset: { d: el.dataset.d } }); },
  /** Looks right / Not ours / Keep as is (790): kept in Settings › Hours Settled: <year> with what Skyward said, so a change brings it back. */
  hrsSettle(el) {
    const k = HRS.settleKey(), map = Object.assign({}, HRS.settledMap());
    if (el.dataset.on === '1') map[el.dataset.id] = el.dataset.print; else delete map[el.dataset.id];
    Act._settingDflt(k, Object.keys(map).length ? JSON.stringify(map) : '', !Object.keys(map).length, el.dataset.on === '1' ? 'Settle an Hours check' : 'Bring back an Hours check');
  },
  async hrsPdf(el) {
    const f = el.files && el.files[0]; if (!f) return;
    if (f.size > 8 * 1024 * 1024) { UI.toast('That file is too big for a Timesheet Weeks report.', 'err'); el.value = ''; return; }
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    el.value = '';
    Act._hrsCheck({ pdf: btoa(bin), name: f.name });
  },
  hrsPasteGo() { const t = ($('#hrsText') || {}).value || ''; if (!t.trim()) { UI.toast('Paste the report’s text first.', 'err'); return; } Act._hrsCheck({ text: t, name: 'Pasted text' }); },
  async hrsSample() { const r = await Api.hoursSample(); if (!r || !r.text) { UI.toast('No sample in this preview.'); return; } Act._hrsCheck({ text: r.text, name: 'Sample report' }); },
  /** The check screen (778, 779, 781): what the import will do, the students to pick, then Import. */
  async _hrsCheck(src) {
    if (!await IMPW.saveFirst()) return;  // 2.89.0 (R-118 slice 6, 2300): your unsaved edits are saved before the report is read (it reads the Sheet), instead of a refusal
    App.tmp.hrs = { src, picks: {}, fillFirst: true, plan: null, busy: true };
    UI.modal(IMPW.head('Import Skyward hours', { close: 'hrsClose' }) + '<div class="modal-b">' + IMPW.wait('Reading the report…') + '</div>', { wide: true, sticky: true });
    try { App.tmp.hrs.plan = await Api.hoursPreview(Object.assign({}, src, { picks: {} })); App.tmp.hrs.busy = false; Act._hrsDraw(); }
    catch (e) { UI.closeModal(); App.tmp.hrs = null; UI.toast(e.message, 'err', 9000); }
  },
  _hrsDraw() {
    const X = App.tmp.hrs; if (!X || !X.plan) return;
    const P = X.plan, M = App.M, studs = M.students.slice().sort((a, b) => a.name.localeCompare(b.name));
    const howWord = { number: 'Employee # on file', name: 'Last and first name', pick: 'You picked' };
    const rows = P.emps.map(x => {
      // QA: a last-name-only match is a guess (779: unsure means you pick): its weeks wait for your pick, the guess is named.
      const pick = X.picks[x.tag], guess = x.how === 'last' && !pick, cur = pick === 'not' ? 'not' : pick || (guess ? '' : x.student) || '';
      const need = !x.not && (!x.student || x.how === 'last' || x.clash);
      return '<tr' + (need && !pick ? ' class="warn"' : '') + '><td>' + esc(x.name) + ' <span class="muted tnum">' + esc(x.mask) + '</span></td><td class="tnum">' + x.weeks + '</td><td><select class="sel sm hrs-pick" data-change="hrsPick" data-tag="' + esc(x.tag) + '" aria-label="Student for ' + esc(x.name) + '">' +
        opt('', '— pick a student —', cur) + studs.map(s => opt(s.key, s.name + (s.status !== 'Active' ? ' (' + s.status + ')' : ''), cur)).join('') + opt('not', 'Not a PiRaiders student', cur) + '</select></td><td class="muted">' + esc(pick ? 'You picked' : x.not ? 'Not a PiRaiders student (remembered)' : x.clash ? 'Two numbers for one student: pick' : guess ? 'Same last name as ' + HRS.name(x.student) + ': pick to confirm' : howWord[x.how] || 'No match: pick') + '</td></tr>';
    }).join('');
    const unsure = P.emps.filter(x => !X.picks[x.tag] && !x.not && (!x.student || x.clash || x.how === 'last')).length;
    UI.modal(IMPW.head('Import Skyward hours', { close: 'hrsClose' }) + '<div class="modal-b stack hrs-modal">' +
      '<div class="row" style="gap:8px 16px">' + tag(plural(P.add.length, 'new week'), 'info') + tag(plural(P.change.length, 'changed week'), P.change.length ? 'warn' : 'outline') + tag(P.same + ' already in', 'outline') + (P.gone.length ? tag(plural(P.gone.length, 'week') + ' gone from Skyward', 'warn') : '') + '<span class="muted">' + esc(C.fmtDate(P.from, { year: true }) + ' to ' + C.fmtDate(P.to, { year: true })) + ' · ' + plural(P.rows, 'row') + (P.odd ? ' · ' + plural(P.odd, 'line') + ' not read' : '') + '</span></div>' +
      (P.change.length ? '<details><summary>Changed weeks</summary><ul>' + P.change.slice(0, 40).map(c => '<li>' + esc(HRS.name(c.key.split('|')[0])) + ', ' + esc(HRS.week(c.key.split('|')[1])) + ': ' + esc(HRS.h(c.after['Total In'])) + ' ' + esc(c.after.Status) + ' (was ' + esc(HRS.h(c.before['Total In'])) + ' ' + esc(c.before.Status) + ')</li>').join('') + '</ul></details>' : '') +
      (P.gone.length ? '<p class="note warn">On file but not in this report: ' + P.gone.slice(0, 8).map(g => esc(HRS.name(g.student)) + ' (' + esc(HRS.week(g.week)) + ')').join(', ') + (P.gone.length > 8 ? '…' : '') + '. They stay; check them in Skyward.</p>' : '') +
      '<div class="scroll-x"><table class="tbl"><thead><tr><th>In Skyward</th><th>Weeks</th><th>Student</th><th>How</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (P.firstNames.length ? '<label class="check"><input type="checkbox" data-change="hrsFirst"' + (X.fillFirst ? ' checked' : '') + '>Fill ' + plural(P.firstNames.length, 'blank First Name') + ' from Skyward (' + esc(P.firstNames.map(f => f.first).join(', ')) + ')</label>' : '') +
      IMPW.land(true) + '</div><div class="modal-f"><span class="grow muted" style="font-size:13px">' + (unsure ? plural(unsure, 'name') + ' still to pick: their weeks are left out until you do.' : 'Every name is matched.') + '</span><button class="btn" data-act="hrsClose">Cancel</button><button class="btn primary" data-act="hrsGo"' + (X.busy ? ' disabled' : '') + '>' + (X.busy ? 'Importing…' : P.add.length + P.change.length ? 'Import ' + plural(P.add.length + P.change.length, 'week') : 'Import') + '</button></div>', { wide: true, sticky: true });  // 2.89.0 (R-118 slice 6, 2303): the count on the button
  },
  async hrsPick(el) {
    const X = App.tmp.hrs; if (!X) return;
    if (el.value) X.picks[el.dataset.tag] = el.value; else delete X.picks[el.dataset.tag];
    X.busy = true; Act._hrsDraw();
    try { X.plan = await Api.hoursPreview(Object.assign({}, X.src, { picks: X.picks, fillFirst: X.fillFirst })); } catch (e) { UI.toast(e.message, 'err'); }
    X.busy = false; Act._hrsDraw();
  },
  hrsFirst(el) { const X = App.tmp.hrs; if (X) { X.fillFirst = el.checked; } },
  hrsClose() { App.tmp.hrs = null; UI.closeModal(); },
  /** 2.78.0 (R-98, your Keep on 2020): Undo import, the last Skyward import only. It saves at once, like the import. */
  async hrsUndo() {
    if (App.readOnly()) return;
    if (!await IMPW.saveFirst()) return;  // 2.89.0 (2300)
    const rec = C.hoursUndoable(App.M.db); if (!rec) { UI.toast('There is no Skyward import to undo.', 'err'); return; }
    const n = Object.keys(rec.add || {}).reduce((t, k) => t + rec.add[k].length, 0);
    if (!await UI.confirm('Undo the last Skyward import?', 'The ' + plural(n, 'week') + ' it added come out and the ' + plural((rec.chg || []).length, 'week') + ' it changed go back to what they were, with the students it matched. Import the report again afterwards if you need to.', 'Undo import', 'danger')) return;
    try { const r = await Api.hoursUndo({ year: App.viewYear }); App.accept(r); UI.render(); UI.toast(r.message, '', 9000); }
    catch (e) { UI.toast('Couldn’t undo: ' + (e.message || e), 'err', 9000); }
  },
  async hrsGo() {
    const X = App.tmp.hrs; if (!X || X.busy || App.readOnly()) return;
    X.busy = true; Act._hrsDraw();
    try {
      const r = await Api.hoursImport(Object.assign({}, X.src, { picks: X.picks, fillFirst: X.fillFirst, year: App.viewYear }));
      App.tmp.hrs = null; UI.closeModal(); App.accept(r); UI.goTo({ tab: 'k-checks', ui: {} });
      UI.toast(r.message, '', 9000, C.hoursUndoable(App.M.db) ? { label: 'Undo import…', run: () => Act.hrsUndo() } : null);  // 2.89.0 (2300): Undo import on its message too
    } catch (e) { X.busy = false; Act._hrsDraw(); UI.toast('Couldn’t import: ' + e.message, 'err', 9000); }
  }
});
