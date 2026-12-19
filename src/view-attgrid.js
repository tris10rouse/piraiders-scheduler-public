/* PiRaiders Scheduler 2.52.0: the Attendance grid (his Nov 3 note, decision 1528): Events › Attendance.
 * Every crew shift in the month (or the year) across the top, every student who was on a crew down the side, the mark in each cell.
 * The rule is Core.attendanceGrid; a cell's mark goes through Act.attPick (the same rule as Events › Attendance and Schedule › Shift). */
Views.attgrid = {
  opts() { const u = App.ui; return { scope: u.attScope === 'year' ? 'year' : 'month', upcoming: !!u.attUp, who: u.attAll ? 'all' : 'crew' }; },
  render() {
    const M = App.M, o = this.opts(), ro = App.readOnly(), today = M.now.slice(0, 10);
    const G = C.attendanceGrid(M, { month: o.scope === 'month' ? App.ui.month : '', upcoming: o.upcoming, today, who: o.who });
    // 2.104.0 (R-121 part 3, 2604): ‹ month › · Whole year (the arrows step the shared month; attendance is about shifts that happened, so no Upcoming)
    const seg = UI.rangeSeg('attScope', 'agScope', o.scope, ['MONTH', ['year', 'Whole year']], 'Which shifts');
    const ctl = '<div class="row ag-ctl" style="gap:8px 16px;flex-wrap:wrap;align-items:center">' + seg +
      '<label class="check"><input type="checkbox" data-change="agUp" data-fid="ag-up"' + (o.upcoming ? ' checked' : '') + '>Shifts still to come</label>' +
      '<label class="check"><input type="checkbox" data-change="agAll" data-fid="ag-all"' + (o.who === 'all' ? ' checked' : '') + '>Every active student</label>' +
      '<span class="grow"></span><span class="ag-legend muted">' + C.ATT_MARKS.map(m => '<span class="ag-k ag-' + C.ATT_SHORT[m] + '">' + C.ATT_SHORT[m] + '</span>' + esc(m)).join(' ') +
      ' <span class="ag-k ag-none">·</span>On the crew, not marked</span>' + FIND.box('att', 'a student') + '</div>';  // 2.59.0 (R-81)
    if (!G.shifts.length) return Views.events.head() + '<section class="panel"><div class="panel-b">' + ctl + '<div class="empty" style="padding:12px">No crew shifts ' + (o.scope === 'month' ? 'in ' + esc(C.fmtMonth(App.ui.month)) : 'this year') + (o.upcoming ? '' : ' have started yet') + '.</div></div></section>';
    const head = '<tr><th class="ag-name">Student</th>' + G.shifts.map(c => '<th class="ag-sh' + (c.date > today ? ' ag-later' : '') + '"><button class="ag-hd" data-act="attGoEvents" data-event="' + esc(c.event) + '" data-shift="' + esc(c.key) + '" title="' + esc(c.label + ', ' + C.fmtDate(c.date) + ': open its Attendance') + '">' +
      '<span class="ag-d">' + esc(C.fmtDate(c.date, { weekday: false })) + '</span><span class="ag-n">' + esc(c.label) + '</span><span class="ag-c tnum' + (c.open && c.marked < c.total ? ' warn-t' : '') + '">' + c.marked + '/' + c.total + '</span></button></th>').join('') +
      '<th class="ag-tot" title="Shifts on a crew">Crew</th><th class="ag-tot" title="Present, Late or Left early">Came</th><th class="ag-tot">Absent</th><th class="ag-tot">Excused</th><th class="ag-tot" title="On the crew, not marked yet">Not marked</th><th class="ag-tot" title="Hours as credited on the shifts shown (the shift’s hours, or the times or hours you recorded); a shift worked off the crew counts too">Hours</th></tr>';
    const body = G.rows.map(r => '<tr data-find-text="' + esc(r.name) + '"><th class="ag-name" scope="row"><button class="linkish" data-act="openPerson" data-student="' + esc(r.student) + '">' + esc(r.name) + '</button></th>' + G.shifts.map(c => {
      const x = r.cells[c.key]; if (!x) return '<td class="ag-cell ag-off"></td>';
      const cls = x.short ? 'ag-' + x.short : x.on && x.open ? 'ag-none' : 'ag-wait', txt = x.short || (x.on && x.open ? '·' : '');
      const tip = H.stu(r.student).name + ' · ' + c.label + ': ' + (x.mark || (x.open ? 'not marked' : 'not marked yet (the shift hasn’t started)')) + (x.on ? '' : ' (not on the crew)') + (x.roles.length ? ' · ' + x.roles.join(', ') : '') + (x.hours ? ' · ' + C.fmtHours(x.hours) : '');
      return '<td class="ag-cell ' + cls + (x.on ? '' : ' ag-extra') + '"><button class="ag-b" data-act="attCell" data-shift="' + esc(c.key) + '" data-student="' + esc(r.student) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' + (ro || !x.open ? ' data-ro="1"' : '') + '>' + esc(txt) + '</button></td>';
    }).join('') + '<td class="ag-tot tnum">' + r.n.crew + '</td><td class="ag-tot tnum">' + (r.n.P + r.n.L + r.n.LE) + '</td><td class="ag-tot tnum' + (r.n.A ? ' bad-t' : '') + '">' + r.n.A + '</td><td class="ag-tot tnum">' + r.n.E + '</td><td class="ag-tot tnum' + (r.n.none ? ' warn-t' : '') + '">' + r.n.none + '</td><td class="ag-tot tnum">' + C.fmtHours(r.n.hours) + '</td></tr>').join('');
    const T = G.totals, sum = plural(G.rows.length, 'student') + ' · ' + plural(G.shifts.length, 'shift') + ' · ' + (T.P + T.L + T.LE) + ' came · ' + T.A + ' absent · ' + T.E + ' excused' + (T.none ? ' · ' + T.none + ' not marked' : '');
    // 2.95.0 (fresh-eyes check, Events › Attendance 0/4; decision 2399): the oldest event that's over and not recorded leads, with its filled
    // button (the same place job 14's Next goes: the event's Crew tab); none left: one line says so. New event is outlined here.
    const nx = App.readOnly() ? null : C.attendanceToRecord(App.M, App.M.now.slice(0, 10))[0];
    const lead = '<div class="row ag-lead" style="gap:8px;margin-bottom:12px;flex-wrap:wrap" data-att-lead>' + (nx ? '<span>' + esc(C.fmtDate(nx.date) + ' ' + nx.label) + ' is over and not recorded yet.</span><button class="btn sm primary" data-act="openEvent" data-event="' + esc(nx.eventKey) + '" data-shift="' + esc(nx.key) + '" data-etab="crew">Record ' + esc(C.fmtDate(nx.date)) + ' attendance</button>' :
      '<span class="muted">Attendance is up to date. Click a cell to change one student’s mark.</span>') + '</div>';
    return Views.events.head(null, null, !!nx) + '<section class="panel ag-panel"><div class="panel-h"><span class="lbl">Attendance</span><span class="muted" style="font-size:13px">' + esc(sum) + '</span></div><div class="panel-b">' + lead + ctl +
      '<div class="scroll-x ag-scroll" data-keep="agrid" data-find-scope="att"><table class="ag-tbl"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="muted" style="font-size:13px;margin-top:8px">Click a cell to mark it (from the shift’s day); click a shift to open its Attendance in the event, with hours and check-in times. Marks here are the same as in Events › Attendance and Crews › Schedule.</div></div></section>';
  }
};

Object.assign(Act, {
  agScope(el) { App.ui.attScope = el.dataset.v === 'year' ? 'year' : 'month'; App.persistUI(); UI.render(); },
  agUp(el) { App.ui.attUp = !!el.checked; App.persistUI(); UI.render(); },
  agAll(el) { App.ui.attAll = !!el.checked; App.persistUI(); UI.render(); },
  /** A cell: the five marks and Clear (one Undo each), or why it can't be marked yet. */
  attCell(el) {
    const M = App.M, sh = M.shiftByKey[el.dataset.shift], k = el.dataset.student; if (!sh || !k) return;
    const a = M.attendance[sh.key + '|' + k] || {}, cur = a.Status || '', name = H.stu(k).name;
    const go = '<button class="btn xs ghost" data-act="attGoEvents" data-event="' + esc(sh.event.key) + '" data-shift="' + esc(sh.key) + '">Hours and times in Events › Attendance</button>';
    if (App.readOnly() || el.dataset.ro) {
      UI.pop(el, '<div class="stack" style="gap:8px;max-width:280px"><b>' + esc(name) + '</b><div class="muted" style="font-size:13px">' + esc(sh.label + ', ' + C.fmtDate(sh.date)) + '</div><div>' + esc(cur || (App.readOnly() ? 'Not marked' : 'Marks open on the shift’s day.')) + '</div>' + go + '</div>');
      return;
    }
    UI.pop(el, '<div class="stack" style="gap:8px;max-width:300px"><b>' + esc(name) + '</b><div class="muted" style="font-size:13px">' + esc(sh.label + ', ' + C.fmtDate(sh.date)) + '</div>' +
      '<div class="row" style="gap:4px;flex-wrap:wrap">' + C.ATT_MARKS.map(m => '<button class="btn xs ag-pick ag-' + C.ATT_SHORT[m] + (cur === m ? ' on' : '') + '" data-act="attCellSet" data-shift="' + esc(sh.key) + '" data-student="' + esc(k) + '" data-v="' + esc(m) + '" aria-pressed="' + (cur === m) + '">' + esc(m) + '</button>').join('') +
      (cur ? '<button class="btn xs ghost" data-act="attCellSet" data-shift="' + esc(sh.key) + '" data-student="' + esc(k) + '" data-v="">Clear</button>' : '') + '</div>' + go + '</div>');
  },
  attCellSet(el) { UI.closePop(); Act.attPick({ dataset: { shift: el.dataset.shift, student: el.dataset.student }, value: el.dataset.v }); }
});
EDIT_ACTS.add('attCellSet');
