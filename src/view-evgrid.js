/* 2.100.1 (backlog B-01): Add on dates asks Ends after midnight? with the hours; Cancel brings the window back. */
/* 2.79.0 (R-103, 2037–2041): Import events… / Import games… takes a schedule PDF, photo or screenshot: Claude copies every line (_gAiRead, the window while Claude works), the same check screen decides; Upload… into PiRaiders Imports; a line Claude wasn't sure of starts unticked. */
/* 2.78.0 (R-98, your Keep on 2015–2026): Import events… (Import games… on Independent; was Import a file…) in the one import window: a link, which tab, Back from the check screen, the same go button and where-it-lands line. */
/* 2.52.0 (1522): Crew call and Crew done on every shift row (only the side you type turns custom). */
/* 2.42.0 (R-30, 1249): a Big game column and Set… › Big game.
 * 2.38.0: a Files column (R-34) and the school stripe on each row (R-51).
 * Events › Grid (2.12.0, R-04): every event of the year in one table you edit like a spreadsheet, with its shifts folded
 * under it. Quick add, Paste a schedule, Add on dates, bulk Set… / Move… / Duplicate… / Cancel / Delete, filters and
 * the checks (Problems). Date and time changes go through EvEdit, so a move students already saw asks first.
 * 2.33.0 (R-39): Independent › Games › Grid has a Signed up column after Opponent (the Crew column is the Scheduler's only).
 * On a phone (under 760 px) the rows become cards that open the same boxes.
 * 2.12.1: shift rows under the right headings; cursor fixes (add row, a row leaving the view, Enter once); Set… cleans and asks once.
 * 2.64.0 (R-87): Import media and scripts… beside Import a file… (src/view-mimport.js).
 * 2.13.0: Import a file… (R-05 option B: a CSV from the schedule import skill, or the calendar links) on the same check screen as Paste;
 * independent filming games (R-20) with no crew shift, the Crew / Independent filter, changed games from an updated schedule.
 * 2.21.0 (R-28): quick add and Add on dates use the type’s usual times (623); Auto channel from the schools list (625). */
'use strict';

const GCOLS = [
  { k: 'date', field: 'Event Date', label: 'Date', kind: 'date', cls: 'eg-date' },
  { k: 'day', label: 'Day', ro: true },
  { k: 'name', field: 'Event Name', label: 'Event', kind: 'text', cls: 'eg-name' },
  { k: 'type', field: 'Event Type', label: 'Type', kind: 'select' },
  { k: 'home', field: 'Home School', label: 'Home', kind: 'select' },
  { k: 'away', field: 'Away School', label: 'Opponent', kind: 'text' },
  { k: 'who', label: 'Signed up', ro: true, only: 'ind' },  // 2.33.0 (R-39): who has each game, where you see it without scrolling
  { k: 'venue', field: 'Venue', label: 'Venue', kind: 'select' },
  { k: 'start', field: 'Event Start', label: 'Starts', kind: 'time' },
  { k: 'end', field: 'Event End', label: 'Ends', kind: 'time' },
  { k: 'bc', field: 'Broadcast Needed', label: 'Broadcast', kind: 'check' , only: 'crew' },
  { k: 'chan', field: 'Broadcast Channel', label: 'Channel', kind: 'select' , only: 'crew' },
  { k: 'conf', field: 'Tentative', label: 'Confirmed', kind: 'check', inverse: true },
  { k: 'ft', field: 'Field Trip Needed', label: 'Field trip', kind: 'ft' , only: 'crew' },
  { k: 'big', field: 'Big Game', label: 'Big game', kind: 'check', only: 'crew' },  // 2.42.0 (R-30, 1249): Auto-fill uses Intermediate or better
  { k: 'offer', field: 'Offered', label: 'Offered', kind: 'check', only: 'ind' },
  { k: 'sday', field: 'School Day', label: 'School day', kind: 'select', only: 'ind' },
  { k: 'crew', label: 'Crew', ro: true, only: 'crew' },
  { k: 'files', label: 'Files', ro: true },  // 2.38.0 (R-34): opens the event's Files panel
  { k: 'prob', label: 'Problems', ro: true }
];
/** 2.16.0: the Grid's columns in this workspace (broadcast and field trips for crew events; Offered and School day for games). */
const GC = () => GCOLS.filter(c => !c.only || c.only === (App.ui.mode === 'ind' ? 'ind' : 'crew'));
/** Which Grid column fixes a problem's box (Show me). */
const GFIELD_COL = { 'Event Date': 'date', 'Event Start': 'start', 'Event End': 'end', Venue: 'venue', 'Away School': 'away', 'Broadcast Channel': 'chan', 'Field Trip Needed': 'ft', 'Event Type': 'type' };

Views.evgrid = {
  phone: () => window.innerWidth < 760,
  /** The events the filters keep, by date. */
  rows(allProblems) {  // backlog B-13: allProblems = every event the other filters keep (what Problems only counts)
    const M = App.M, u = App.ui, q = '', probs = C.eventProblems(M), today = M.now.slice(0, 10);
    return M.events.filter(e => {
      if (u.gScope === 'month' && e.month !== u.month && !e.shifts.some(s => s.month === u.month)) return false;
      if (u.gScope !== 'month' && u.gScope !== 'season' && !App.readOnly() && !((e.endDT || e.date) >= M.now || e.date >= today)) return false;  // 2.104.0: Upcoming is the default
      if (u.gType && H.scopeTypes().indexOf(u.gType) >= 0 && e.type !== u.gType) return false;  // 2.16.0: a type that moved to the other workspace no longer filters
      if (!Views.events.coverOk(e, u.gCover === undefined ? 'all' : u.gCover)) return false;  // 2.16.0: this workspace's events (decision 497)
      if (u.gProblems && !allProblems && !(probs[e.key] || []).length) return false;
      if (q && [e.name, e.away, e.venue, e.type, e.home, e.date].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.startDT || '').localeCompare(b.startDT || '') || a.key.localeCompare(b.key));
  },
  render() {
    const M = App.M, u = App.ui, rows = this.rows(), probs = C.eventProblems(M), allProbs = C.eventProblems(M, true), sel = App.tmp.gSel || (App.tmp.gSel = {});
    Object.keys(sel).forEach(k => { if (!rows.some(e => e.key === k)) delete sel[k]; });  // a ticked row the filters hide is unticked
    const nSel = Object.keys(sel).filter(k => sel[k]).length, ro = App.readOnly();
    // backlog B-13 (EV-04): the problems on the events these filters show (Upcoming, a month, a type…), so it reads beside the row count
    const probKeys = this.rows(true).map(e => e.key).filter(k => (probs[k] || []).length), nProb = probKeys.reduce((n, k) => n + probs[k].length, 0);
    const filters = '<div class="eg-bar row">' +
      UI.rangeSeg('gScope', 'gScope', u.gScope === 'month' || u.gScope === 'season' ? u.gScope : App.readOnly() ? 'season' : 'upcoming', [['upcoming', 'Upcoming'], 'MONTH', ['season', 'Whole year']]) +  // 2.104.0 (R-121 part 3, 2585)
      '<select class="sel sm" style="width:auto" data-change="gType" aria-label="Type" data-fid="gType">' + opt('', App.ui.mode === 'ind' ? 'All sports' : 'All types', u.gType) + H.scopeTypes().map(t => opt(t, t, u.gType)).join('') + '</select>' +
      (App.ui.mode === 'ind' ? '<select class="sel sm" style="width:auto" data-change="gCover" aria-label="Which games" data-fid="gCover">' + Views.events.COVERS.map(([k, l]) => opt(k, l, u.gCover === undefined ? 'all' : u.gCover)).join('') + '</select>' : '') +
      '<label class="check" title="The checks on these events only. Settings › Crews › Data check lists every problem in the app."><input type="checkbox" data-change="gProblems"' + (u.gProblems ? ' checked' : '') + '>Problems only' + (nProb ? ' (' + plural(nProb, 'problem') + ' on ' + plural(probKeys.length, App.ui.mode === 'ind' ? 'game' : 'event') + ')' : '') + '</label>' +  // 2.83.1 (Fix now #2): says what it counts; backlog B-13 (EV-04): problems and the events they're on, so it reads beside the row count
      (Object.keys(probs).some(k => M.eventByKey[k] && UI.inScope(M.eventByKey[k]) && probs[k].length) ? FIX.fixAllButton('grid', FIX.fixAllCount('grid')) : '') +  // 2.34.0 (R-37, decision 999); B-13: as before, any problem in this workspace
      '<span class="grow"></span><span class="muted" style="font-size:13px">' + plural(rows.length, App.ui.mode === 'ind' ? 'game' : 'event') + '</span>' + FIND.box('grid-' + App.ui.mode, App.ui.mode === 'ind' ? 'a game' : 'an event') + '</div>';  // 2.59.0 (R-81)
    const tools = '<div class="row eg-tools">' +
      '<button class="btn sm" data-act="gPaste"' + (ro ? ' disabled' : '') + '>' + icon('copy', 'ico-sm') + 'Paste a schedule…</button>' +
      '<button class="btn sm" data-act="gImport" data-fid="gImport"' + (ro ? ' disabled' : '') + '>' + icon('drive', 'ico-sm') + (App.ui.mode === 'ind' ? 'Import games…' : 'Import events…') + '</button>' +
      (App.ui.mode === 'ind' ? '' : '<button class="btn sm" data-act="mimpOpen" data-fid="gMediaImport"' + (ro ? ' disabled' : '') + ' title="Scripts, ads and videos from a Drive folder, an import list or files you pick, onto their events">' + icon('clip', 'ico-sm') + 'Import media and scripts…</button>') +  // 2.64.0 (R-87)
      '<button class="btn sm" data-act="gPick"' + (ro ? ' disabled' : '') + '>' + icon('cal', 'ico-sm') + 'Add on dates…</button>' +
      (this.phone() ? '' : '<button class="btn sm ghost" data-act="gFoldAll">' + (rows.some(e => (App.tmp.gOpen || {})[e.key]) ? 'Fold all shifts' : 'Show all shifts') + '</button>') +
      '<span class="grow"></span>' + (nSel ? this.bulkBar(nSel) : '<span class="muted" style="font-size:13px">Tick rows to change several at once.</span>') + '</div>';
    const body = this.phone() ? this.cards(rows, probs, allProbs, sel) : this.table(rows, probs, allProbs, sel);
    // R-136 part 3 (decision 3627): the line that says the text is editable (Contacts and Schools needed it to pass the 5-second test)
    const hint = ro || this.phone() ? '' : '<p class="stu-edit eg-hint" data-cell-hint><b>Click any cell to change it</b>, or move with the arrow keys and start typing. Enter keeps it, Esc puts it back. <span class="cell-add">Add</span> marks a missing date or name' + (App.ui.mode === 'ind' ? '' : ', or a crew event’s missing time') + '.</p>';
    return Views.events.head() + '<section class="panel eg-panel">' + filters + tools + hint + body + '</section>';
  },
  bulkBar(n) {
    return '<span class="eg-selbar"><b>' + n + ' selected</b>' +
      '<button class="btn xs" data-act="gBulk">Set…</button><button class="btn xs" data-act="gMove">Move…</button><button class="btn xs" data-act="gDup">Duplicate…</button>' +
      '<button class="btn xs danger" data-act="gCancel">Cancel</button><button class="btn xs danger" data-act="gDelete">Delete</button><button class="btn xs ghost" data-act="gSelNone">Clear</button></span>';
  },
  /** One cell. R-136 part 3 (decisions 3437–3450, 3448): on the table it reads as plain text and a click (or a key) opens the same box
   *  as before (CELL, app-base.js), so gCell saves it as it always did; the phone's cards keep their boxes (raw). */
  cell(e, c, ri, ci, raw) {
    const box = this.box(e, c, ri, ci);
    if (raw || !/^<(input|select) class="eg-in/.test(box)) return box;  // tick boxes, read-only text, Files and Problems stay as they are
    const shown = this.shown(e, c), need = c.k === 'date' || c.k === 'name' || ((c.k === 'start' || c.k === 'end') && !e.independent && !e.cancelled);  // decision 3624
    // the box keeps its data-fid: gCell's typing-mistake and Go back paths find the cell by it (the cell, first in the page, answers)
    const out = CELL.html(box, { fid: 'g-' + e.key + '-' + c.k, key: e.key, k: c.field, text: shown, label: c.label + ', ' + e.name, need, list: c.kind === 'select', table: 'Events', bold: c.k === 'name', cls: 'eg-cell' });
    // backlog B-13 (EV-04): Event and Opponent are capped in width so Starts and Ends fit at 1400 px; a name cut with … shows whole on pointing
    return (c.k === 'name' || c.k === 'away') && String(shown).length > 20 && out.indexOf(' title="') < 0 ? out.replace(' tabindex="0"', () => ' title="' + esc(shown) + '" tabindex="0"') : out;
  },
  /** What a closed cell shows: what its box shows. */
  shown(e, c) {
    const r = e.row;
    if (c.kind === 'date') return C.isDate(e.date) ? C.fmtDate(e.date, { weekday: false }) : e.date;
    if (c.kind === 'time') { const t = c.k === 'start' ? e.start : e.end; return C.isTime(t) ? C.fmtTime(t) : t; }
    if (c.kind === 'text') return r[c.field] || '';
    if (c.k === 'type') return e.type;
    if (c.k === 'home') return r['Home School'] || 'District';
    if (c.k === 'venue') return r.Venue || '';
    if (c.k === 'chan') return r['Broadcast Channel'] || 'Auto (' + H.autoChannel(e.home) + ')';
    if (c.k === 'sday') return e.schoolDayMark || 'Auto (' + (C.indSchoolDayAuto(App.M, e) ? 'yes' : 'no') + ')';
    return '';
  },
  /** One cell's box. */
  box(e, c, ri, ci) {
    const M = App.M, r = e.row, fid = 'g-' + e.key + '-' + c.k, base = ' data-event="' + esc(e.key) + '" data-k="' + esc(c.field || '') + '" data-gc="' + esc(c.k) + '" data-gr="' + esc(ri) + '" data-gi="' + esc(ci) + '" data-fid="' + esc(fid) + '" aria-label="' + esc(c.label + ': ' + e.name) + '"';
    const lists = k => M.db.Lists.map(l => l[k]).filter(Boolean);
    if (c.k === 'files') return FILES.cell(e);
    if (c.k === 'day') return '<span class="eg-ro">' + esc(C.isDate(e.date) ? C.fmtDate(e.date).split(' ')[0] : '') + '</span>';
    if (c.k === 'who') { const ro = '<span class="eg-ro" title="Who signed up (from the sign-up sheet)">' + (e.independent ? Views.events.indTag(e) : '—') + '</span>', f = e.independent ? Views.events.footLink(e) : '';  // 2.95.3 (R-119 #9, 2456): its footage folder
      return f ? '<span class="eg-who">' + ro + f + '</span>' : ro; }  // Q-031: the tag and the folder icon share one centre line
    if (c.k === 'crew' && e.independent && !e.shifts.length) return '<span class="eg-ro" title="A game students film on their own: no crew">' + Views.events.indTag(e) + '</span>';
    if (c.k === 'ft' && e.independent && !e.shifts.length) return '<span class="eg-ro faint" title="No crew, so no field trip form">—</span>';
    if (c.k === 'crew') { const cov = e.shifts.filter(s => !s.cancelled).reduce((a, s) => { const x = C.coverage(M, s); a.f += x.filled; a.n += x.needed; return a; }, { f: 0, n: 0 }); return '<span class="eg-ro tnum" title="Roles filled">' + (e.cancelled ? '—' : cov.f + '/' + cov.n) + '</span>'; }
    if (c.kind === 'date') return '<input class="eg-in" data-change="gCell"' + base + ' value="' + esc(C.isDate(e.date) ? C.fmtDate(e.date, { weekday: false }) : e.date) + '" title="' + esc(C.isDate(e.date) ? C.fmtDate(e.date, { year: true }) : '') + '">';
    if (c.kind === 'time') { const t = c.k === 'start' ? e.start : e.end; return '<input class="eg-in" data-change="gCell"' + base + ' value="' + esc(C.isTime(t) ? C.fmtTime(t) : t) + '">'; }
    if (c.kind === 'text') return '<input class="eg-in" data-change="gCell"' + base + ' value="' + esc(r[c.field]) + '"' + (c.k === 'away' ? ' placeholder="—"' : '') + '>';
    if (c.k === 'chan' && e.independent) return '<span class="eg-ro faint" title="Independent filming: never broadcast">—</span>';
    if (c.k === 'offer' && !e.independent) return '<span class="eg-ro faint" title="Crew events are always on the calendar">—</span>';  // 2.14.0: Offered for sign-up (Independent › Overview)
    if (c.kind === 'check' && c.field === 'Broadcast Needed' && e.independent) return '<span class="eg-ro faint" title="Independent filming: never broadcast">—</span>';
    if (c.kind === 'check') { const on = c.inverse ? !C.bool(r[c.field]) : C.bool(r[c.field]); return '<input type="checkbox" class="eg-cb" data-change="gCell"' + base + (on ? ' checked' : '') + '>'; }
    if (c.kind === 'ft') { const live = e.shifts.filter(s => !s.cancelled), n = live.filter(s => s.fieldTrip).length; return '<input type="checkbox" class="eg-cb" data-change="gCell"' + base + (live.length && n === live.length ? ' checked' : '') + (n && n < live.length ? ' data-indet="1"' : '') + '>'; }
    if (c.kind === 'select') {
      let opts = '';
      if (c.k === 'type') opts = H.scopeTypes().concat(H.scopeTypes().indexOf(e.type) >= 0 ? [] : [e.type]).map(t => opt(t, t, e.type)).join('');
      if (c.k === 'sday') { const auto = C.indSchoolDayAuto(M, e); opts = [['', 'Auto (' + (auto ? 'yes' : 'no') + ')'], ['Yes', 'Yes'], ['No', 'No']].map(([v, l]) => opt(v, l, e.schoolDayMark)).join(''); }  // 2.16.0 (decision 487)
      if (c.k === 'home') opts = opt('', 'District', r['Home School']) + lists('Schools').concat(r['Home School'] && lists('Schools').indexOf(r['Home School']) < 0 ? [r['Home School']] : []).map(x => opt(x, x, r['Home School'])).join('');
      if (c.k === 'venue') opts = opt('', '—', r.Venue) + Views.events.venues(r.Venue).map(x => opt(x, x, r.Venue)).join('');
      if (c.k === 'chan') { const auto = H.autoChannel(e.home); opts = opt('', 'Auto (' + auto + ')', r['Broadcast Channel']) + lists('Broadcast Channels').concat(r['Broadcast Channel'] && lists('Broadcast Channels').indexOf(r['Broadcast Channel']) < 0 ? [r['Broadcast Channel']] : []).map(x => opt(x, x, r['Broadcast Channel'])).join(''); }
      return '<select class="eg-in eg-sel" data-change="gCell"' + base + '>' + opts + '</select>';
    }
    return '';
  },
  probCell(e, ps, all) {
    const hid = (all || []).length - ps.length;
    if (!ps.length && !hid) return '<span class="eg-ro faint">—</span>';
    return '<button class="eg-prob' + (ps.length ? ' on' : '') + '" data-act="gProbs" data-event="' + esc(e.key) + '" data-fid="g-' + esc(e.key) + '-probs" title="' + esc(ps.map(p => p.text).join('\n') || plural(hid, 'hidden problem')) + '">' + (ps.length ? icon('warn', 'ico-sm') + ps.length : '<span class="faint">' + hid + ' hidden</span>') + '</button>';
  },
  table(rows, probs, allProbs, sel) {
    const M = App.M, open = App.tmp.gOpen || (App.tmp.gOpen = {}), ro = App.readOnly();
    const head = '<tr><th class="eg-tick"><input type="checkbox" data-change="gSelAll" aria-label="Tick every row"' + (rows.length && rows.every(e => sel[e.key]) ? ' checked' : '') + '></th><th class="eg-fold"></th>' + GC().map(c => '<th class="eg-h-' + c.k + '">' + esc(c.label) + '</th>').join('') + '</tr>';
    const body = rows.map((e, ri) => {
      const ps = probs[e.key] || [], mine = (p, k) => ps.some(x => GFIELD_COL[x.field] === k);
      const tr = '<tr data-find-row="1" class="eg-row' + (e.cancelled ? ' cancel' : '') + (sel[e.key] ? ' sel' : '') + (e.tentative ? ' tent' : '') + '" data-ev="' + esc(e.key) + '">' +
        '<td class="eg-tick">' + H.cov(e) + '<input type="checkbox" data-change="gTick" data-event="' + esc(e.key) + '"' + (sel[e.key] ? ' checked' : '') + ' aria-label="Tick ' + esc(e.name) + '"></td>' +
        '<td class="eg-fold"><button class="icon-btn sm" data-act="gFold" data-event="' + esc(e.key) + '" data-fid="' + esc('g-' + e.key + '-fold') + '" aria-expanded="' + !!open[e.key] + '" aria-label="' + (open[e.key] ? 'Hide' : 'Show') + ' shifts of ' + esc(e.name) + '" title="' + plural(e.shifts.length, 'shift') + '">' + icon(open[e.key] ? 'down' : 'right', 'ico-sm') + (e.shifts.length > 1 ? '<span class="eg-n">' + e.shifts.length + '</span>' : '') + '</button></td>' +
        GC().map((c, ci) => '<td class="eg-c-' + c.k + (mine(ps, c.k) ? ' eg-bad' : '') + '">' + (c.k === 'prob' ? this.probCell(e, ps, allProbs[e.key]) : this.cell(e, c, ri, ci)) + '</td>').join('') + '</tr>';
      return tr + (open[e.key] ? e.shifts.map(s => this.shiftRow(e, s)).join('') + (ro ? '' : e.independent && !e.shifts.length ? '<tr class="eg-shift" data-find-follow="1"><td></td><td></td><td colspan="' + GC().length + '" class="muted" style="font-size:13px">Independent filming: students sign up for it on their own, so it has no crew shift.</td></tr>' : '<tr class="eg-shift" data-find-follow="1"><td></td><td></td><td colspan="' + GC().length + '"><button class="btn xs ghost" data-act="addShift" data-event="' + esc(e.key) + '">' + icon('plus', 'ico-sm') + 'Add shift</button></td></tr>') : '');
    }).join('');
    return '<div class="scroll-x eg-scroll" data-keep="egrid" data-find-scope="grid-' + esc(App.ui.mode) + '"><table class="eg-tbl"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="' + (GC().length + 2) + '" class="empty">' + (App.ui.mode === 'ind' ? 'No games match.' : 'No events match.') + '</td></tr>') + '</tbody>' +
      (ro ? '' : '<tfoot>' + this.newRow(rows) + '</tfoot>') + '</table></div>' +
      '<div class="panel-b muted" style="font-size:13px;padding-top:8px">Enter or Tab keeps a cell and moves on, Esc puts it back. Dates: <i>Oct 16</i>, <i>10/16</i>. Times: <i>7pm</i>, <i>19:00</i>. Every edit is a draft until Save to Sheet; a date or time students already saw asks first.</div>';
  },
  shiftRow(e, s) {
    const r = s.row, k = s.key, custom = s.timing === 'Custom', b = ' data-shift="' + esc(k) + '" data-key="' + esc(k) + '"', fid = x => ' data-fid="' + esc('g-' + k + '-' + x) + '"';
    const hh = dt => C.isDT(dt) ? C.fmtTime(dt) : '';
    // R-136 part 3: the shift row's boxes are cells too (the same keys as the event row above them)
    const cell = (x, k, text, label, box, more) => CELL.html(box, Object.assign({ fid: 'g-' + k0 + '-' + x, key: k0, k, text, label: label + ', ' + s.label, table: 'Shifts', cls: 'eg-cell' }, more || {})), k0 = k;
    const timingOpts = [['Standard', 'Standard (' + e.typeRule.before + ' before, ' + e.typeRule.after + ' after)'], ['Event times', 'Same as the event'], ['Custom', 'Custom']];
    const formShown = r['Availability Form'] ? 'Form: ' + r['Availability Form'] : 'Form: auto (' + s.form + ')';
    return '<tr data-find-follow="1" class="eg-shift' + (s.cancelled ? ' cancel' : '') + '"><td></td><td class="eg-fold"><span class="eg-sh-mark" aria-hidden="true">↳</span></td>' +
      '<td class="eg-ro" colspan="2">' + esc(C.fmtDate(s.date)) + '</td>' +
      '<td>' + cell('name', 'Shift Name', r['Shift Name'] || '', 'Shift name', '<input class="eg-in" data-change="gShift"' + b + ' data-k="Shift Name"' + fid('name') + ' value="' + esc(r['Shift Name']) + '" aria-label="Shift name">') + '</td>' +
      '<td colspan="2">' + cell('timing', 'Timing', (timingOpts.find(x => x[0] === s.timing) || [, s.timing])[1], 'Work times', '<select class="eg-in eg-sel" data-change="gShift"' + b + ' data-k="Timing"' + fid('timing') + ' aria-label="Work times of ' + esc(s.label) + '">' +
        timingOpts.map(([v, l]) => opt(v, l, s.timing)).join('') + '</select>', { list: true }) + '</td>' +
      // 2.52.0 (his note, 1522): Crew call and Crew done on every shift row; typing one makes only that side custom
      '<td>' + cell('cstart', 'Custom Start', hh(s.start), 'Crew call', '<input class="eg-in" data-change="gShift"' + b + ' data-k="cstart"' + fid('cstart') + ' value="' + esc(hh(s.start)) + '" aria-label="Crew call: ' + esc(s.label) + '" title="Crew call (blank = the usual)" placeholder="call">', { cls: 'eg-cell' + (custom && C.isDT(r['Custom Start']) ? ' eg-custom' : '') }) + '</td>' +
      '<td>' + cell('cend', 'Custom End', hh(s.end), 'Crew done', '<input class="eg-in" data-change="gShift"' + b + ' data-k="cend"' + fid('cend') + ' value="' + esc(hh(s.end)) + '" aria-label="Crew done: ' + esc(s.label) + '" title="Crew done (blank = the usual)" placeholder="done">', { cls: 'eg-cell' + (custom && C.isDT(r['Custom End']) ? ' eg-custom' : '') }) + '</td>' +
      '<td class="eg-ro tnum">' + C.fmtHours(s.hours) + '</td>' +
      '<td colspan="2">' + cell('form', 'Availability Form', formShown, 'Availability form', '<select class="eg-in eg-sel" data-change="gShift"' + b + ' data-k="Availability Form"' + fid('form') + ' aria-label="Availability form">' + opt('', 'Form: auto (' + s.form + ')', r['Availability Form']) + ['Games', 'Extra Dates'].map(x => opt(x, 'Form: ' + x, r['Availability Form'])).join('') + '</select>', { list: true }) + '</td>' +
      '<td><label class="eg-cbl"><input type="checkbox" data-change="gShift"' + b + ' data-k="Cancelled"' + fid('cx') + (C.bool(r.Cancelled) ? ' checked' : '') + '>Cancelled</label></td><td></td>' +
      '<td class="eg-c-ft"><input type="checkbox" class="eg-cb" data-change="gShift"' + b + ' data-k="Field Trip Needed"' + fid('ft') + (C.bool(r['Field Trip Needed']) ? ' checked' : '') + ' aria-label="Field trip: ' + esc(s.label) + '"></td>' +
      '<td class="eg-c-big"></td>' +  // 2.42.0 bug-check: under Big game (an event's tick), so Crew sits under Crew
      '<td colspan="3"><button class="btn xs ghost" data-act="gotoShift" data-shift="' + esc(k) + '">Crew</button></td></tr>';  // under Crew, Files and Problems
  },
  /** Quick add (decision 293): the empty row at the bottom. What you leave blank comes from the row above. */
  newRow(rows) {
    const M = App.M, n = (App.tmp.gNew && App.tmp.gNew.mode === App.ui.mode ? App.tmp.gNew : {}), d = this.newDefaults(rows), lists = k => M.db.Lists.map(l => l[k]).filter(Boolean);
    const gi = k => GC().findIndex(c => c.k === k);
    const inp = (id, k, ph, cls) => '<input id="' + esc(id) + '" class="eg-in eg-new' + (cls ? ' ' + cls : '') + '" data-enter="gNewAdd" data-change="gNewField" data-k="' + esc(k) + '" data-fid="' + esc(id) + '" data-gc="' + esc(k) + '" data-gr="new" data-gi="' + gi(k) + '" value="' + esc(n[k] || '') + '" placeholder="' + esc(ph) + '" aria-label="New event: ' + esc(k) + '">';
    const sel = (id, k, opts) => '<select id="' + esc(id) + '" class="eg-in eg-sel eg-new" data-change="gNewField" data-k="' + esc(k) + '" data-fid="' + esc(id) + '" data-gc="' + esc(k) + '" data-gr="new" data-gi="' + gi(k) + '" aria-label="New event: ' + esc(k) + '">' + opts + '</select>';
    const cur = (k, dv) => n[k] !== undefined ? n[k] : dv;
    return '<tr class="eg-new-row" data-cell-foot="1"><td class="eg-tick">' + icon('plus', 'ico-sm') + '</td><td></td>' +
      '<td>' + inp('gnDate', 'date', 'Date') + '</td><td class="eg-ro" id="gnDay"></td>' +
      '<td>' + inp('gnName', 'name', 'New event name', 'eg-name') + '</td>' +
      '<td>' + sel('gnType', 'type', H.scopeTypes().map(t => opt(t, t, cur('type', d.type))).join('')) + '</td>' +
      '<td>' + sel('gnHome', 'home', opt('', 'District', cur('home', d.home)) + lists('Schools').map(x => opt(x, x, cur('home', d.home))).join('')) + '</td>' +
      '<td>' + inp('gnAway', 'away', 'Opponent') + '</td>' + (gi('who') >= 0 ? '<td class="eg-ro"></td>' : '') +  // 2.33.0 (QA): under Signed up
      '<td>' + sel('gnVenue', 'venue', opt('', '—', cur('venue', d.venue)) + Views.events.venues(cur('venue', d.venue)).map(x => opt(x, x, cur('venue', d.venue))).join('')) + '</td>' +
      '<td>' + inp('gnStart', 'start', d.start ? C.fmtTime(d.start) : 'Starts') + '</td><td>' + inp('gnEnd', 'end', d.end ? C.fmtTime(d.end) : 'Ends') + '</td>' +
      '<td colspan="' + (GC().length - 9 - (gi('who') >= 0 ? 1 : 0)) + '"><button class="btn xs primary" data-act="gNewAdd">Add</button> <span class="muted" style="font-size:13px">Blank boxes copy the row above.</span></td></tr>';
  },
  newDefaults(rows) {
    const last = (rows && rows.length ? rows : App.M.events.filter(e => UI.inScope(e))).slice(-1)[0], M = App.M;  // 2.16.0: this workspace's events
    if (!last) { const t = H.scopeTypes()[0] || '', tt = H.pickedTimes(t); return { type: t, start: tt.start, end: tt.end, home: '', venue: '' }; }  // 2.21.0: the type's usual times
    return { type: last.type, start: last.start, end: last.end, home: last.home, venue: last.venue };
  },
  /** Phone (decision 304): a card per event; tap to open the same boxes under it. */
  cards(rows, probs, allProbs, sel) {
    const open = App.tmp.gCard;
    return '<div class="eg-cards" data-find-scope="grid-' + esc(App.ui.mode) + '">' + (rows.map((e, ri) => {
      const ps = probs[e.key] || [];
      return '<div class="eg-card' + (e.cancelled ? ' cancel' : '') + (open === e.key ? ' open' : '') + '" data-find-row="1"><div class="eg-card-h"><input type="checkbox" data-change="gTick" data-event="' + esc(e.key) + '"' + (sel[e.key] ? ' checked' : '') + ' aria-label="Tick ' + esc(e.name) + '">' +
        '<button class="eg-card-b" data-act="gCard" data-event="' + esc(e.key) + '" aria-expanded="' + (open === e.key) + '">' + H.cov(e) + '<span class="tl-date"><b>' + esc((e.date || '').slice(8).replace(/^0/, '')) + '</b><span>' + esc(C.isDate(e.date) ? C.fmtDate(e.date).split(' ').slice(0, 2).join(' ') : '') + '</span></span>' +
        '<span style="min-width:0"><span class="tl-name">' + esc(e.name) + '</span><span class="tl-chips">' + tag(e.type, 'outline') + (e.start ? tag(C.fmtTime(e.start), 'outline') : '') + (e.tentative ? tag('Tentative', 'dashed') : '') + (ps.length ? tag(plural(ps.length, 'problem'), 'warn') : '') + '</span></span></button></div>' +
        (open === e.key ? '<div class="eg-card-body grid-2">' + GC().filter(c => !c.ro || c.k === 'crew' || c.k === 'who' || c.k === 'files').map((c, ci) => '<label class="field">' + esc(c.label) + this.cell(e, c, ri, ci, true) + '</label>').join('') +
          '<div class="stack" style="grid-column:1/-1">' + EvEdit.problemsNote(e) + '<div class="row"><button class="btn sm" data-act="openEvent" data-event="' + esc(e.key) + '">Open the event</button></div></div></div>' : '') + '</div>';
    }).join('') || '<div class="empty">' + (App.ui.mode === 'ind' ? 'No games match.' : 'No events match.') + '</div>') + '</div>';
  },
  after() {
    $$('#main .eg-cb[data-indet]').forEach(x => { x.indeterminate = true; });
    const n = App.tmp.gNext; App.tmp.gNext = null;
    // After the redraw has put the cursor back where it was: then move it to the next cell.
    const at = App.tmp.gNextAt; App.tmp.gNextAt = null;
    if (n) setTimeout(() => {
      if ($('#overlay')) return;
      let el = $('[data-fid="' + cssv(n) + '"]');
      if (!el && at) { const cells = $$('#main .eg-tbl [data-gr][data-gi]'), rows = [...new Set(cells.map(c => c.dataset.gr))].filter(r => r !== 'new'), r = rows[Math.min(Math.max(at.ri, 0), rows.length - 1)]; el = cells.find(c => c.dataset.gr === r && c.dataset.gi === String(at.gi)) || null; }
      if (el && el.classList.contains('cell')) { CELL.open(el, { at: 'all', list: false }); return; }  // R-136 part 3: a typing mistake: the cell open again, its text highlighted
      if (el) { el.focus(); if (el.select && el.tagName === 'INPUT' && el.type !== 'checkbox') el.select(); }
    }, 0);
    const d = $('#gnDate'), day = $('#gnDay');
    if (d && day) { const v = C.parseDateText(d.value, App.M.season); day.textContent = v ? C.fmtDate(v).split(' ')[0] : ''; }
  },
  /** Make new events from field sets (quick add, Paste, Add on dates): each gets one shift (none for an independent game) and its type's prep tasks. One Undo. */
  create(list, label) {
    const M = App.M, now = App.now(), usedE = [], usedS = [], made = [];
    // 2.23.0 (your Change on 675, 681): never a JV, freshman or away game. Refused with an error; the rest are added.
    const bad = list.filter(f => C.notOurGame(f, M)); if (bad.length) { UI.toast('Not added: ' + bad.map(f => (f.name || f.type) + ' is ' + C.notOurGame(f, M)).join('; ') + '. PiRaiders never schedules JV, freshman or away games.', 'err', 9000); list = list.filter(f => bad.indexOf(f) < 0); if (!list.length) return []; }
    list.forEach(f => {
      const ek = H.newKey('Events', usedE); usedE.push(ek); const sk = H.newKey('Shifts', usedS); usedS.push(sk);
      made.push(C.newEventRows(M, f, { event: ek, shift: sk }, now));
    });
    if (!Store.commit(label, tx => made.forEach(r => { tx.put('Events', r.event); if (r.shift) tx.put('Shifts', r.shift); }))) return [];  // 2.13.0: an independent game has no shift
    Views.evgrid.addTasks(made.map(r => r.event['Event Key']));
    return made.map(r => r.event['Event Key']);
  },
  /** The new events' prep tasks from Setup › Prep templates, folded into the same Undo step as the events. */
  addTasks(keys) {
    const km = App.boot.keyMax && App.boot.keyMax['Prep Tasks'], rows = [];
    keys.forEach(k => { const ev = App.M.eventByKey[k]; if (ev) rows.push(...C.tasksFromTemplates(App.M, ev, Store.rows('Prep Tasks').concat(rows, km ? [{ 'Task Key': km }] : []))); });
    if (rows.length && Store.commit('Add prep tasks', tx => rows.forEach(r => tx.put('Prep Tasks', r)), {})) {
      const t = Store.undo.pop(), e = Store.undo.pop(); Store.undo.push({ label: e.label, changes: e.changes.concat(t.changes) });  // one Undo removes the events and their tasks
    }
  },
  selected() { const sel = App.tmp.gSel || {}; return App.M.events.filter(e => sel[e.key]); },
  /* ---------- Paste a schedule (decision 294), and Import a file… (2.13.0: the same check screen for a file or the calendar links) */
  pasteModal() {
    const p = App.tmp.paste, src = p.source;
    const head = src ? '<p class="muted" style="margin:0">' + (src.kind === 'Calendar' ? 'From your calendar links' + (src.results && src.results.length ? ': ' + esc(src.results.map(r => r.label + (r.ok ? ' (' + plural(r.games, 'game') + ')' : ' (not read)')).join(', ')) : '') + '.'
      : (src.ai ? 'Read by Claude from <b>' : 'From <b>') + esc(src.name) + '</b>' + (src.tab ? ' › ' + esc(src.tab) : '') + (src.link ? ' (a link)' : ' in PiRaiders Imports') + '.') + ' You check every event before it’s added or changed.</p>' +
      // 2.79.0 (R-103, 2039): Claude copied every line; the app's rules decide; what Claude wasn't sure of starts unticked
      (src.ai ? '<div class="note" data-ai-sched style="font-size:13px">Claude copied every line on the schedule; the app’s own rules leave out JV, freshman, away and neutral games. Lines Claude wasn’t sure of start unticked: check them against the file. ' + esc([src.ai.model, src.ai.seconds ? src.ai.seconds + ' s' : '', src.ai.cost ? C.aiMoney(src.ai.cost) : ''].filter(Boolean).join(' · ')) + '</div>' + (src.ai.notes || []).map(t => '<div class="muted" style="font-size:13px">' + esc(t) + '</div>').join('') : '') + (src.results || []).filter(r => !r.ok || r.note).map(r => '<div class="note warn" style="font-size:13px">' + esc(r.label) + ': ' + esc(r.ok ? r.note : r.message) + '</div>').join('')
      : '<p class="muted" style="margin:0">Copy the rows from a spreadsheet, a web page or a PDF table (the district’s football schedule, say) and paste them here. You check every event before it’s added.</p>' +
      '<textarea id="pasteText" class="inp" style="min-height:120px;font-family:var(--font-mono);font-size:13px" data-input="gPasteText" placeholder="Date&#9;Opponent&#9;Time&#9;Location&#10;Fri 8/28&#9;Rockwall&#9;7:00&#9;Sample district Stadium" autofocus>' + esc(p.text) + '</textarea>';
    // 2.78.0 (R-98, 2015, 2020): the one import window's title bar, Back (to the file list), the line that says where it lands, and its footer.
    UI.modal(IMPW.head(src ? src.kind === 'Calendar' ? 'Check the calendar links' : this.importTitle() : 'Paste a schedule') + '<div class="modal-b stack">' + head +
      '<div id="pasteCounts">' + this.pasteCounts() + '</div><div id="pastePreview">' + this.pastePreview() + '</div>' + IMPW.land() + '</div>' +
      '<div class="modal-f">' + (src || p.fromImport ? '<button class="btn" data-act="gImport" data-fid="impw-back">Back</button>' : '') + '<span class="grow"></span>' +
      '<span class="muted impw-why" id="pasteWhy" data-impw-why style="font-size:13px">' + esc(this.pasteWhy()) + '</span>' +
      '<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="pasteGo" data-act="gPasteGo"' + (this.pasteWhy() ? ' disabled' : '') + '>' + esc(this.pasteGoLabel()) + '</button></div>', { wide: true, sticky: true });
  },
  /** 2.89.0 (R-118 slice 6, 2302): the counts line on top of the check screen ('' before anything is pasted). */
  pasteCounts() {
    const p = App.tmp.paste; if (!p || !p.rows || !p.rows.length) return '';
    const items = this.pasteItems(), on = items.filter((x, i) => this.pasteOn(x, i)), up = on.filter(x => x.change).length;
    return IMPW.counts({ add: on.length - up, update: up, left: items.filter(x => x.left && x.left !== 'other').length + items.filter((x, i) => !x.left && !this.pasteOn(x, i)).length, problems: items.filter(x => !x.left && x.problems.length).length });
  },
  /** 2.89.0 (2303): why the main button is greyed ('' when it isn't). A calendar check is recorded even when nothing is added. */
  pasteWhy() {
    const p = App.tmp.paste; if (!p) return '';
    if (p.source && p.source.kind === 'Calendar') return '';
    if (!p.rows || !p.rows.length) return 'Paste rows with a date first.';
    const items = this.pasteItems();
    return items.some((x, i) => this.pasteOn(x, i)) || items.some(x => x.link) || Object.keys(p.memoNew || {}).length ? '' : 'Nothing to add: tick a row, or everything here is already in the app.';
  },
  pasteItems() {
    const p = App.tmp.paste, M = App.M; if (!p || !p.rows || !p.rows.length) return [];
    return C.pasteEvents(M, p.rows, p.map, Object.assign({}, p.defaults, { memo: p.memo, passed: p.showPassed ? {} : C.calendarPassed(M.settings), fix: p.fix, fill: p.fill, scope: H.importScope() }), p.header);  // 2.16.0: this workspace's events
  },
  /** A row is ticked unless you untick it (2.14.0): new events and changes are. Rows already in the app (or twice in the
   * paste), a guess, and a row with a problem start unticked: fix it on the row, or tick it to import it anyway. */
  pasteOn(x, i) {
    const p = App.tmp.paste;
    if (x.left || !x.ok || p.pick[i] === false) return false;
    return p.pick[i] === true || !(x.duplicate || x.repeat || (x.change && x.change.guess) || (!x.change && x.problems.length) || (x.change && x.problems.some(t => /is outside/.test(t))) ||
      (p.source && p.source.ai && C.aiUnsure(x.check)));  // an update isn't held back by the row's other problems; 2.79.0 (2039): a line Claude wasn't sure of
  },
  pasteSame(x) { return !x.left && !!x.duplicate && !x.change; },
  pasteGoLabel() {
    const items = this.pasteItems(), on = items.filter((x, i) => this.pasteOn(x, i)), up = on.filter(x => x.change).length, add = on.length - up;
    return C.importGoLabel(add, up, 'Add events');  // 2.78.0 (R-98, 2015): the same words on every check screen
  },
  /** Names on the schedule that aren't spelled like yours (decision 378): pick yours once; the app remembers it. */
  pasteNames(items) {
    const p = App.tmp.paste, M = App.M, seen = {}, rows = [];
    items.forEach(x => { if (x.left || x.missing) return; ['home', 'venue'].forEach(k => { const n = x.names && x.names[k]; if (!n || (k === 'venue' && (x.newType || (x.independent && n.how !== 'close')))) return; const id = (k === 'home' ? 'school' : 'venue') + ':' + C.norm(n.text); if (seen[id]) return; seen[id] = 1; rows.push({ k, id, n }); }); });
    if (!rows.length) return '';
    const schools = M.db.Lists.map(l => l.Schools).filter(Boolean), venues = Views.events.venues('');
    return '<div class="paste-names"><span class="lbl">Names on the schedule</span>' + rows.map(r => {
      const list = r.k === 'home' ? schools : venues, cur = r.n.value || '';
      return '<label class="field inline"><span>' + esc(r.n.text) + (r.n.how === 'close' ? ' <span class="muted">(matched)</span>' : r.n.how === 'remembered' ? ' <span class="muted">(your pick)</span>' : '') + ' →</span><select class="sel sm" data-change="gPasteName" data-id="' + esc(r.id) + '" data-text="' + esc(r.n.text) + '" style="width:auto">' +
        (cur ? '' : opt('', r.k === 'home' ? 'Pick a school…' : 'Pick a venue…', '')) + list.map(v => opt(v, v, cur)).join('') + (r.k === 'venue' ? (App.readOnly() ? '' : opt('__new', 'Add “' + r.n.text + '” as a new venue', '')) + opt('__keep', 'Keep “' + r.n.text + '”', r.n.how === 'remembered' && !cur ? '__keep' : '') : opt('__none', 'District (no school)', r.n.how === 'remembered' && !cur ? '__none' : '')) + '</select></label>';
    }).join('') + '</div>';
  },
  pastePreview() {
    const p = App.tmp.paste, items = this.pasteItems(); if (!p.rows || !p.rows.length) return '';
    const w = p.rows.reduce((n, r) => Math.max(n, r.length), 0);
    const map = '<div class="paste-map"><span class="lbl">Columns</span>' + Array.from({ length: w }, (_, i) => '<label class="field inline">' + esc(p.header ? (p.rows[0][i] || 'Column ' + (i + 1)) : 'Column ' + (i + 1)) + '<select class="sel sm" data-change="gPasteMap" data-i="' + esc(i) + '" style="width:auto">' + C.PASTE_FIELDS.map(f => opt(f, f, p.map[i] || 'Skip')).join('') + '</select></label>').join('') +
      '<label class="check"><input type="checkbox" data-change="gPasteHead"' + (p.header ? ' checked' : '') + '>First row is headings</label></div>';
    const M = App.M, types = H.scopeTypes(), fx = i => (p.fix || {})[i] || {};
    // 2.14.0: a row with a problem is highlighted and starts unticked. Fix it on the row (the boxes below), or tick it to import it anyway:
    // it then shows the problem in Events › Grid › Problems. A row that can't be added (no date, no type) has its box greyed out until fixed.
    const fixIn = (i, f, val, ph, w) => '<input class="inp xs paste-fix" style="width:' + (w || 110) + 'px" data-change="gPasteFix" data-i="' + esc(i) + '" data-f="' + esc(f) + '" value="' + esc(val || '') + '" placeholder="' + esc(ph) + '" aria-label="' + esc(f + ' for row ' + (i + 1)) + '">';
    const typeSel = (i, cur) => '<select class="sel xs paste-fix" style="width:auto" data-change="gPasteFix" data-i="' + esc(i) + '" data-f="Type" aria-label="Type for row ' + (i + 1) + '">' + opt('', 'Pick a type…', cur) + types.map(t => opt(t, t, cur)).join('') + '</select>';
    const has = (x, re) => x.problems.some(t => re.test(t));
    const rowHtml = items.map((x, i) => {
      if (x.left) return '';
      const on = this.pasteOn(x, i), f = x.fields, ch = x.change, warn = x.ok && x.problems.length, mine = fx(i);
      const what = ch ? tag('Update', 'warn') + ' ' + ch.lines.map(t => '<div style="font-size:13px">' + esc(t) + '</div>').join('') : '';
      const needDate = !f.date || has(x, /isn’t a date|^No date|is outside/), needType = !x.newType && (!f.type || has(x, /isn’t in (Settings › Crews|Setup) › Event types: pick one|^No type/));
      const needTime = !x.independent && !ch && (!f.start || has(x, /isn’t a time/)), needOpp = has(x, /^No opponent/);
      const dateCell = needDate || 'Date' in mine ? fixIn(i, 'Date', mine.Date, 'Oct 16', 96) : esc(C.fmtDate(f.date));
      const typeCell = needType || 'Type' in mine ? typeSel(i, mine.Type || '') : esc(f.type) + (x.independent ? ' ' + tag('Independent', 'ind') : '');
      const timeCell = needTime || 'Starts' in mine ? fixIn(i, 'Starts', mine.Starts, '7pm', 76) : f.start ? esc(C.fmtTime(f.start)) + (f.end ? '–' + esc(C.fmtTime(f.end)) : '') : x.independent ? '<span class="muted">TBA</span>' : '—';
      const nameCell = '<b>' + esc(f.name) + '</b>' + (f.away && C.norm(f.name).indexOf(C.norm(f.away)) < 0 ? ' <span class="muted">vs ' + esc(f.away) + '</span>' : '') + (needOpp || 'Opponent' in mine ? '<div>' + fixIn(i, 'Opponent', mine.Opponent, 'Opponent', 140) + '</div>' : '');
      const status = !x.ok ? '<div class="bad-t" style="font-size:13px">' + icon('warn', 'ico-sm') + ' Can’t be added until it’s fixed.</div>'
        : warn ? '<div class="warn-t" style="font-size:13px">' + icon('warn', 'ico-sm') + ' ' + (on ? 'Ticked: it comes in with this problem (' + (App.ui.mode === 'ind' ? 'Games' : 'Events') + ' › Grid › Problems).' : 'Unticked: fix it here, or tick it to import it anyway.') + '</div>' : '';
      return '<tr class="' + (x.ok ? warn ? 'warn' : '' : 'bad') + (ch ? ' upd' : '') + (this.pasteSame(x) ? ' paste-same' : '') + '"><td><label class="cbx">' /* R-45 part 1c (3739): a 24 px target, as the other tables' tick boxes */ + '<input type="checkbox" data-change="gPastePick" data-i="' + esc(i) + '"' + (on ? ' checked' : '') + (x.ok ? '' : ' disabled') + ' aria-label="' + (ch ? 'Update' : 'Add') + ' row ' + (i + 1) + '"></label></td>' +
        '<td>' + dateCell + '</td><td>' + nameCell + '</td><td>' + typeCell + '</td><td class="tnum">' + timeCell + '</td><td>' + esc(f.venue || '—') + '</td>' +
        '<td>' + what + (x.duplicate ? tag('Already in the app', 'warn') + ' ' : '') +
        (x.newType ? '<div class="row" style="gap:8px;margin-bottom:4px"><span class="bad-t" style="font-size:13px">“' + esc(x.newType.name) + '” isn’t an event type yet.</span><button class="btn xs" data-act="gPasteAddType" data-type="' + esc(x.newType.name) + '">Add it as an independent filming type</button><button class="btn xs ghost" data-act="gPasteSkipSport" data-type="' + esc(x.newType.name) + '">We don’t film ' + esc(x.newType.name) + '</button></div>' : '') +
        x.problems.filter(t => !x.newType || t.indexOf('isn’t a sport yet (Settings › Independent › Sports)') < 0).map(t => '<div class="' + (x.ok ? 'warn-t' : 'bad-t') + '" style="font-size:13px">' + esc(t) + '</div>').join('') + status +
        (x.notes || []).concat(x.clash ? [x.clash + ' (Suggest picks skips it)'] : []).map(t => '<div class="muted" style="font-size:13px">' + esc(t) + '</div>').join('') +
        (x.check ? '<div class="muted" style="font-size:13px">' + icon('note', 'ico-sm') + ' ' + esc(x.check) + '</div>' : '') + '</td></tr>';
    });
    const sameN = items.filter(x => this.pasteSame(x)).length, open = !!p.sameOpen;
    const fresh = rowHtml.filter((h, i) => !this.pasteSame(items[i])).join('');
    const rows = (fresh || (sameN ? '<tr><td colspan="7" class="empty">Nothing new: every row is already in the app.</td></tr>' : '')) +
      (sameN ? '<tr class="paste-fold"><td colspan="7"><button class="btn xs ghost" data-act="gPasteSame" data-fid="paste-same" aria-expanded="' + open + '">' + (open ? '▾ ' : '▸ ') + 'Already in the app (' + sameN + ')</button> <span class="muted" style="font-size:13px">' + (open ? 'Unticked: tick one to bring it in anyway.' : 'Folded away so you see what’s new.') + '</span></td></tr>' +
        (open ? rowHtml.filter((h, i) => this.pasteSame(items[i])).join('') : '') : '');
    // One type, one time for every row that has none (a pasted football schedule has no Type column).
    const live = items.filter(x => !x.left), noType = live.filter(x => !x.typeText).length + (p.fill && p.fill.Type ? 1 : 0), noTime = live.filter(x => !x.independent && !x.change && !x.startText).length + (p.fill && p.fill.Starts ? 1 : 0);
    const fillBar = noType > 1 || noTime > 1 || (p.fill && (p.fill.Type || p.fill.Starts)) ? '<div class="paste-fill row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="lbl">Every row with none</span>' +
      (noType > 1 || (p.fill && p.fill.Type) ? '<label class="field inline">Type<select class="sel sm" style="width:auto" data-change="gPasteFill" data-f="Type" data-fid="pfType">' + opt('', 'Pick a type…', p.fill.Type || '') + types.map(t => opt(t, t, p.fill.Type || '')).join('') + '</select></label>' : '') +
      (noTime > 1 || (p.fill && p.fill.Starts) ? '<label class="field inline">Time (crew events)<input class="inp sm" style="width:90px" data-change="gPasteFill" data-f="Starts" data-fid="pfStart" value="' + esc(p.fill.Starts || '') + '" placeholder="7pm"></label>' : '') + '</div>' : '';
    const shown = items.filter(x => !x.left).length, left = C.pasteLeftText(items, H.importScope()), anyPassed = p.showPassed || items.some(x => x.left === 'passed');
    return (p.source && p.header ? '<details class="paste-defs"><summary>Columns (read from the file’s headings)</summary>' + map + '</details>' : map) + this.pasteNames(items) + fillBar + '<div class="scroll-x"><table class="tbl paste-tbl"><thead><tr><th></th><th>Date</th><th>Event</th><th>Type</th><th>Time</th><th>Venue</th><th>Check</th></tr></thead><tbody>' + (rows || '<tr><td colspan="7" class="empty">Nothing to add.</td></tr>') + '</tbody></table></div>' +
      '<p class="muted" style="margin:8px 0 0;font-size:13px">' + plural(shown, 'row') + ' to check.' + (left ? ' ' + esc(left) : '') + ' Rows already in the app start unticked, folded away under Already in the app. A row with a problem (highlighted) starts unticked too: fix it on the row, or tick it to import it anyway. A game whose date, time or venue changed shows Update (a guess, like a possible move, starts unticked).' + (p.source && p.source.kind === 'Calendar' ? ' New games you leave unticked aren’t offered again.' : '') + '</p>' +
      (anyPassed ? '<label class="check" style="margin-top:4px"><input type="checkbox" data-change="gPasteShowPassed"' + (p.showPassed ? ' checked' : '') + '>Show the games I passed on before</label>' : '');
  },
  pasteRefresh() {
    const a = document.activeElement, sig = a && a.closest && a.closest('#pastePreview') ? { sel: a.dataset && a.dataset.change ? '[data-change="' + cssv(a.dataset.change) + '"]' + (a.dataset.i !== undefined ? '[data-i="' + cssv(a.dataset.i) + '"]' + (a.dataset.f ? '[data-f="' + cssv(a.dataset.f) + '"]' : '') : a.dataset.f ? '[data-f="' + cssv(a.dataset.f) + '"]' : a.dataset.id ? '[data-id="' + cssv(a.dataset.id) + '"]' : a.dataset.k ? '[data-k="' + cssv(a.dataset.k) + '"]' : '') : '' } : null;
    const box = $('#pastePreview'); if (box) box.innerHTML = this.pastePreview(); const b = $('#pasteGo'); if (b) { b.textContent = this.pasteGoLabel(); b.disabled = !!this.pasteWhy(); }
    const cn = $('#pasteCounts'); if (cn) cn.innerHTML = this.pasteCounts(); const why = $('#pasteWhy'); if (why) why.textContent = this.pasteWhy();  // 2.89.0 (2302, 2303)
    if (sig && sig.sel) { const x = $('#pastePreview ' + sig.sel); if (x) x.focus(); }  // 2.12.1: the cursor stays on the box you changed
  },
  /** The check screen for rows that came from a file or the calendar links (2.13.0). */
  pasteFrom(rows, source) {
    const M = App.M, g = C.guessPasteColumns(rows, M.season);
    App.tmp.paste = { text: '', rows, map: g.map, header: g.header, pick: {}, source, memo: C.importMemo(M.settings), memoNew: {}, defaults: {}, fix: {}, fill: {} };  // 2.14.0: no defaults; a row that leaves something out is fixed on its row
    Views.evgrid.pasteModal();
  },
  /* ---------- Import events… (R-05 option B; was Import a file…, 2.78.0 the one import window, R-98): the files in PiRaiders Imports or a link, and the calendar links */
  importTitle() { return App.ui.mode === 'ind' ? 'Import games' : 'Import events'; },
  /** 2.89.0 (R-118 slice 6, 2305; DESIGN.md › Job chains, 7 → 9): after crew events come in, Next opens Crews › Schedule on the first one's month. */
  nextCrews(month) {
    return { label: 'Next: Build crews', run: () => UI.goTo({ tab: 'schedule', ui: App.M.months.indexOf(month) >= 0 ? { month } : {}, rebuild: true }) };
  },
  importModal() {
    const st = App.tmp.imp || {}, M = App.M, links = C.scheduleLinks(M.db).filter(l => l.feed), cal = C.calendarCheckState(M.settings);
    if (st.step === 'tab') {
      UI.modal(IMPW.head(this.importTitle()) + '<div class="modal-b stack">' + IMPW.tabs({ name: st.name, tabs: st.tabs, act: 'gImportTab' }) + '</div>' + IMPW.foot({ back: 'gImport' }), { wide: true, tag: 'imp' });
      return;
    }
    // 2.79.0 (R-103, 2038–2040): PDFs, photos and screenshots too (Read by Claude), and Upload… from this computer or a phone's camera
    const files = IMPW.pick({ kind: 'File', files: st.files, folder: st.folder, more: st.more, act: 'gImportOpen', linkAct: 'gImportLink', busy: st.busy, busyText: st.upBusy, error: st.error, upload: 'gImportUpload',
      filter: f => f.kind === 'csv' || f.kind === 'sheet' || f.kind === 'excel' || f.kind === 'pdf' || f.kind === 'image',
      linkHint: 'to a Google Sheet, an Excel file, a CSV, a PDF or a picture in Drive (Share › Copy link)',
      empty: 'No schedule files in PiRaiders Imports yet. Upload… the schedule (a PDF, a photo or a screenshot: Claude reads it), drop a spreadsheet in the folder, or paste a link below.',
      // 2.95.1 (2422): the lead says the one thing to press; a link, the calendar links and Upload… sit under Other ways in
      lead: !!(st.files || []).length && !st.busy, waysTitle: 'Other ways in', ways: '<div class="imp-cal"><b>Calendar links</b><div class="muted" style="font-size:13px">' + (links.length ? plural(links.length, 'team calendar') + ' in Settings › Independent › Calendar links.' + (cal ? ' Last checked by itself ' + esc(C.fmtDate(cal.at.slice(0, 10))) + (C.importCountText(App.ui.mode === 'ind' && cal.ind ? cal.ind : cal) ? ': ' + esc(C.importCountText(App.ui.mode === 'ind' && cal.ind ? cal.ind : cal)) : ': nothing new') + '.' : '') + (App.ui.mode === 'ind' ? ' This brings in the games filmed on their own.' : ' This brings in football and the other crew events.') : 'None yet. Add each team’s calendar link in Settings › Independent › Calendar links.') + '</div>' +
      '<div class="row" style="gap:8px;margin-top:8px">' + (links.length ? '<button class="btn sm" data-act="gImportCal" data-fid="gImportCal"' + BUSY.attr(st.calBusy) + '>' + icon('refresh', 'ico-sm') + (st.calBusy ? 'Reading…' : 'Check calendar links now') + '</button>' : '') +
      '<button class="btn sm ghost" data-act="go" data-tab="i-setup" data-ui-i-setup="links">Settings › Independent › Calendar links</button></div></div>',
      note: (st.files || []).length && !st.busy ? '<b>Press Open on the schedule file.</b> You check every event before it’s added (a PDF or a picture is read by Claude first).' : 'Open the schedule. You check every event before it’s added (a PDF or a picture is read by Claude first).' });  // 2.89.0 (R-118 slice 6): shorter, after the 5-second test (2308)
    UI.modal(IMPW.head(this.importTitle()) + '<div class="modal-b stack">' + files + '</div>' +
      // 2.89.0 (R-118 slice 6, 2303, 2304): Cancel like every Pick step, and Paste rows instead… for a schedule that isn't in a file
      IMPW.foot({ left: '<button class="btn ghost" data-act="gPaste" data-from="import" data-fid="impw-paste">' + icon('copy', 'ico-sm') + 'Paste rows instead…</button>' }), { wide: true, tag: 'imp' });
  },
  /* ---------- Add on dates (decision 295, your change: click dates on a calendar) */
  pickTypeTimes(el) {  // bug-check: the same rule as New event (H.pickedTimes), for every type
    const st = $('#pkStart'), en = $('#pkEnd'); if (!st || !en) return;
    const tt = H.pickedTimes(el.value); st.value = tt.start; en.value = tt.end;
  },
  pickModal() {
    const M = App.M, p = App.tmp.pick, d = this.newDefaults(), lists = k => M.db.Lists.map(l => l[k]).filter(Boolean);
    const pkT = M.types.Training && App.ui.mode !== 'ind' ? 'Training' : d.type, pkTT = H.pickedTimes(pkT);  // 2.21.0 (decision 623)
    UI.modal('<div class="modal-h"><div class="modal-t">Add on dates</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">One event on each date you click: training days, practices, a tournament week. They all get what you fill in below.</p>' +
      '<div class="grid-2"><label class="field">' + (App.ui.mode === 'ind' ? 'Game name' : 'Event name') + '<input id="pkName" class="inp sm" placeholder="' + (App.ui.mode === 'ind' ? 'East Volleyball vs Plano' : 'Training') + '" autofocus></label>' +
      '<label class="field">Type<select id="pkType" class="sel sm" data-change="pkType">' + H.scopeTypes().map(t => opt(t, t, pkT)).join('') + '</select></label>' +
      '<label class="field">Starts<input id="pkStart" class="inp sm" type="time" value="' + pkTT.start + '"></label><label class="field">Ends<input id="pkEnd" class="inp sm" type="time" value="' + pkTT.end + '"></label>' +
      '<label class="field">Home school<select id="pkHome" class="sel sm">' + opt('', 'District', '') + lists('Schools').map(x => opt(x, x, '')).join('') + '</select></label>' +
      '<label class="field">Venue<select id="pkVenue" class="sel sm">' + opt('', '—', d.venue) + Views.events.venues('').map(x => opt(x, x, d.venue)).join('') + '</select></label>' +
      '<label class="field">Opponent<input id="pkAway" class="inp sm" placeholder="Blank if not a game"></label>' +
      (App.ui.mode === 'ind' ? '' : '<label class="check" style="align-self:end"><input id="pkTrip" type="checkbox">Needs a field trip form</label>') + '</div>' +
      '<div id="pickCal">' + this.pickCal() + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" id="pickGo" data-act="gPickGo">' + this.pickGoLabel() + '</button></div>', { wide: true, sticky: true });
  },
  pickGoLabel() { const n = Object.keys(App.tmp.pick.dates).length; return n ? 'Add ' + plural(n, 'event') : 'Click dates first'; },
  /** Two months side by side; a dot marks a day that already has an event. */
  pickCal() {
    const p = App.tmp.pick, M = App.M, has = {}; M.events.forEach(e => { if (!e.cancelled) has[e.date] = (has[e.date] || []).concat(e.name); });
    const y = M.yearRow, first = y['First Day'] || '', last = y['Last Day'] || '';
    const month = mo => {
      const d1 = mo + '-01', w0 = (C.weekday(d1) - Views.evcal.ws() + 7) % 7, n = +C.addDays(C.addDays(d1, 32).slice(0, 7) + '-01', -1).slice(8);
      let cells = ''; for (let i = 0; i < w0; i++) cells += '<span></span>';
      for (let d = 1; d <= n; d++) {
        const ds = mo + '-' + C.pad(d), on = !!p.dates[ds], out = (first && ds < first) || (last && ds > last);
        cells += '<button class="pk-day' + (on ? ' on' : '') + (has[ds] ? ' has' : '') + ((C.weekday(ds) % 6) === 0 ? ' wknd' : '') + '" data-act="gPickDay" data-d="' + esc(ds) + '"' + (out ? ' disabled' : '') + ' aria-pressed="' + on + '" title="' + esc(C.fmtDate(ds) + (has[ds] ? ': ' + has[ds].join(', ') : '')) + '">' + d + '</button>';
      }
      return '<div class="pk-month"><b>' + esc(C.fmtMonth(mo)) + '</b><div class="pk-grid">' + Views.evcal.dows().map(x => '<span class="pk-dow">' + x.charAt(0) + '</span>').join('') + cells + '</div></div>';
    };
    const next = C.addDays(p.month + '-01', 32).slice(0, 7), prev = C.addDays(p.month + '-01', -1).slice(0, 7);
    const picked = Object.keys(p.dates).sort();
    return '<div class="row" style="justify-content:space-between"><button class="icon-btn sm" data-act="gPickMonth" data-v="' + esc(prev) + '" aria-label="Earlier months"' + (first && prev < first.slice(0, 7) ? ' disabled' : '') + '>' + icon('left') + '</button>' +
      '<span class="muted" style="font-size:13px">' + (picked.length ? plural(picked.length, 'date') + ': ' + esc(picked.map(d => C.fmtDate(d, { weekday: false })).join(', ')) : 'Click the dates. A dot means something is already on that day.') + '</span>' +
      '<button class="icon-btn sm" data-act="gPickMonth" data-v="' + esc(next) + '" aria-label="Later months"' + (last && next > last.slice(0, 7) ? ' disabled' : '') + '>' + icon('right') + '</button></div>' +
      '<div class="pk-months">' + month(p.month) + month(next) + '</div>' + (picked.length ? '<button class="btn xs ghost" data-act="gPickClear">Clear the dates</button>' : '');
  }
};

/* ---------------- keyboard. R-136 part 3 (3448): the table's cells use the shared keys (CELL, app-base.js: arrows, Enter, F2, Tab, Esc;
 * Down from the last row goes into the add row, data-cell-foot). Here only the add row's own: Up goes back to the cell above in the
 * same column, Esc puts back what was in its box. */
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.closest || !t.closest('.eg-tbl tr.eg-new-row') || $('#overlay') || e.ctrlKey || e.metaKey || e.altKey) return;
  const isText = t.tagName === 'INPUT' && t.type !== 'checkbox';
  if (e.key === 'Escape' && isText && t.value !== t.defaultValue) { e.preventDefault(); e.stopPropagation(); t.value = t.defaultValue; t.select(); return; }
  if (e.key !== 'ArrowUp' || t.tagName === 'SELECT') return;
  const td = t.closest('td'), x = CELL.col(td), tb = t.closest('table').tBodies[0], rows = tb ? Array.from(tb.rows).reverse() : [];
  for (const tr of rows) {
    if (tr.hidden || tr.classList.contains('find-out')) continue;
    const c = CELL.inside(CELL.at(tr, x)); if (!c) continue;
    e.preventDefault(); e.stopPropagation(); c.focus(); c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return;
  }
}, true);
/* A phone turned sideways (or a window resized) past 760 px switches between the table and the cards. */
let gWide = window.innerWidth >= 760;
window.addEventListener('resize', () => { const w = window.innerWidth >= 760; if (w !== gWide) { gWide = w; if (App.M && App.ui.tab === 'events' && App.ui.evView !== 'list' && !$('#overlay')) UI.render(); } });

Object.assign(Act, {
  pkType(el) { Views.evgrid.pickTypeTimes(el); },  // 2.21.0 (decision 623)
  gScope(el) { App.ui.gScope = el.dataset.v; App.persistUI(); UI.render(); },
  gType(el) { App.ui.gType = el.value; App.persistUI(); UI.render(); },
  gCover(el) { App.ui.gCover = el.value; App.persistUI(); UI.render(); },
  gProblems(el) { App.ui.gProblems = el.checked; App.persistUI(); UI.render(); },
  gQuery(el) { App.tmp.gQuery = el.value; UI.render(); },
  gTick(el) { const s = App.tmp.gSel || (App.tmp.gSel = {}); if (el.checked) s[el.dataset.event] = true; else delete s[el.dataset.event]; UI.render(); },
  gSelAll(el) { const s = App.tmp.gSel = {}, off = FIND.hidden('grid-' + App.ui.mode, 'ev'); if (el.checked) Views.evgrid.rows().forEach(e => { if (!off[e.key]) s[e.key] = true; }); UI.render(); },  // 2.59.0: only the rows Find shows
  gSelNone() { App.tmp.gSel = {}; UI.render(); },
  gFold(el) { const o = App.tmp.gOpen || (App.tmp.gOpen = {}); o[el.dataset.event] = !o[el.dataset.event]; UI.render(); },
  gFoldAll() { const rows = Views.evgrid.rows(), o = App.tmp.gOpen || (App.tmp.gOpen = {}), any = rows.some(e => o[e.key]); App.tmp.gOpen = {}; if (!any) rows.forEach(e => { App.tmp.gOpen[e.key] = true; }); UI.render(); },
  gCard(el) { App.tmp.gCard = App.tmp.gCard === el.dataset.event ? '' : el.dataset.event; UI.render(); },
  /** One event cell. Dates and times are typed like a spreadsheet; each goes through EvEdit (decision 290). */
  async gCell(el) {
    if (el.type !== 'checkbox') { if (el._gDone === el.value) return; el._gDone = el.value; }  // Enter sends the change, then the browser sends its own: once is enough
    const M = App.M, ev = M.eventByKey[el.dataset.event], k = el.dataset.k; if (!ev) return;
    const back = err => { if (err) App.tmp.gNext = el.dataset.fid; UI.render(true); };  // a typing mistake keeps the cursor there
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'Field Trip Needed') {
      const live = ev.shifts.filter(s => !s.cancelled), sent = !v ? Act._sentTrips(live.map(s => s.key)) : '';
      if (!live.length) { UI.toast(ev.name + ': every shift is cancelled, so there is no field trip to plan. Untick Cancelled on one of its shifts first.', 'err', 7000); return back(); }  // backlog B-08: never silently nothing
      if (sent && !await UI.confirm('No field trip needed?', sent + ' Withdraw them with the district; they stay listed in Field trips until you mark them Not needed.', 'Yes, not needed', 'danger')) return back();
      if (!Store.commit((v ? 'Field trip forms for ' : 'No field trip for ') + ev.name, tx => live.forEach(s => tx.patch('Shifts', s.key, { 'Field Trip Needed': v })))) back();
      return;
    }
    if (k === 'Event Date') { const d = C.parseDateText(v, M.season); if (!d) { UI.toast('Type a date like Oct 16, 10/16 or 2026-10-16.', 'err'); return back(true); } v = d; }
    if (k === 'Event Start' || k === 'Event End') {
      const old = k === 'Event Start' ? ev.start : ev.end, t = C.parseTimeText(v, (C.isTime(old) && C.timeMin(old) >= 720) || ev.independent);  // a game's "7" is 7 PM
      if (ev.independent && k === 'Event End' && !C.isTime(ev.start)) { UI.toast('Type the start first: the end is 2 hours after it.', 'err'); return back(true); }
      else if (!t) { UI.toast('Type a time like 7pm, 7:00 PM or 19:00.', 'err'); return back(true); } else v = t;
    }
    if (k === 'Tentative') v = !v;  // the box says Confirmed
    if (k === 'Event Name' || k === 'Away School') v = C.cleanText(v);  // no leading = + - @ (a formula in the field trip CSV)
    const cur = ev.row[k];
    if (k === 'Event Date' ? v === ev.date : (k === 'Event Start' || k === 'Event End') ? (v === '' ? !C.isTime(cur) : C.isTime(cur) && C.normTime(cur) === v) : el.type === 'checkbox' ? C.bool(cur) === v : String(cur === undefined || cur === null ? '' : cur) === String(v)) return back();
    const typed = el.value, ok = await EvEdit.apply({ event: ev.key, fields: { [k]: v } }, { label: 'Edit ' + ev.name + ': ' + k });
    if (!ok) { back(); if (k === 'Event Date' || k === 'Event Start' || k === 'Event End') EvEdit.goBack(el.dataset.fid, typed); }  // 2.12.2: Go back keeps what you typed
  },
  /** A shift row in the Grid: name, work times (Custom times typed like 4:30pm), form, field trip, cancelled. */
  async gShift(el) {
    if (el.type !== 'checkbox') { if (el._gDone === el.value) return; el._gDone = el.value; }
    const M = App.M, s = M.shiftByKey[el.dataset.shift], k = el.dataset.k; if (!s) return;
    const back = err => { if (err) App.tmp.gNext = el.dataset.fid; UI.render(true); };
    if (k === 'cstart' || k === 'cend') {  // 2.52.0 (1522): only the side you typed; blank = back to the usual
      const pm = x => C.isDT(x) && C.dtMin(x) % 1440 >= 720, side = k === 'cstart' ? 'start' : 'end';
      const t = String(el.value || '').trim() ? C.parseTimeText(el.value, pm(side === 'start' ? s.start : s.end)) : '';
      if (String(el.value || '').trim() && !t) { UI.toast('Type a time like 4:30pm or 16:30.', 'err'); return back(true); }
      const r = C.crewTimeFields(M, s.key, side, t); if (r.error) { UI.toast(r.error, 'err'); return back(true); }
      if (r.start === s.start && r.end === s.end && String(s.row['Custom Start'] || '') === r.fields['Custom Start'] && String(s.row['Custom End'] || '') === r.fields['Custom End']) return back();
      if (!await EvEdit.apply({ shift: s.key, fields: r.fields }, { label: (side === 'start' ? 'Crew call' : 'Crew done') + ' for ' + s.label })) { back(); EvEdit.goBack(el.dataset.fid, el.value); }
      return;
    }
    if (k === 'Cancelled' || k === 'Field Trip Needed') { Act.shCheck(el); return; }
    Act.shField(el);
  },
  gNewField(el) { if (!App.tmp.gNew || App.tmp.gNew.mode !== App.ui.mode) App.tmp.gNew = { mode: App.ui.mode }; const n = App.tmp.gNew; n[el.dataset.k] = el.value; if (el.dataset.k === 'date') Views.evgrid.after(); },
  /** Quick add (decision 293). */
  async gNewAdd() {
    const M = App.M, val = id => (($('#' + id) || {}).value || '').trim(), d = Views.evgrid.newDefaults(Views.evgrid.rows());
    const date = C.parseDateText(val('gnDate'), M.season), name = C.cleanText(val('gnName'));
    if (!date) { UI.toast(val('gnDate') ? 'Type a date like Oct 16 or 10/16.' : 'Type the date first.', 'err'); const x = $('#gnDate'); if (x) x.focus(); return; }
    if (!name) { UI.toast('Give the event a name.', 'err'); const x = $('#gnName'); if (x) x.focus(); return; }
    const y = M.yearRow; if (y['First Day'] && y['Last Day'] && (date < y['First Day'] || date > y['Last Day'])) { UI.toast(C.fmtDate(date, { year: true }) + ' is outside ' + M.year + '.', 'err'); return; }
    const pm = C.isTime(d.start) && C.timeMin(d.start) >= 720, type = val('gnType') || d.type, ind = !!(M.types[type] || {}).independent;
    let start = val('gnStart') ? C.parseTimeText(val('gnStart'), pm || ind) : (d.start && !ind ? C.normTime(d.start) : ''), end = val('gnEnd') ? C.endNear(start, val('gnEnd'), pm) : (d.end && !ind ? C.normTime(d.end) : '');  // 2.12.1: "10:30" after 7pm is 10:30 PM
    const autoEnd = ind && start && !end; if (autoEnd) end = C.addMin('2000-01-01T' + start, C.gameLen(M, { type })).slice(11, 16);  // the sport's game length (2.21.0)
    if (!start || !end) { UI.toast(ind ? 'Type a start like 7pm (the end is the game length later).' : 'Type a start and an end like 7pm.', 'err'); return; }  // your call on 416
    if (start && C.timeMin(start) === C.timeMin(end)) { UI.toast('The event starts and ends at the same time. Fix the end time.', 'err'); const x = $('#gnEnd'); if (x) x.focus(); return; }
    if (start && !autoEnd && C.timeMin(end) < C.timeMin(start) && !await UI.confirm('Ends after midnight?', 'Ending at ' + C.fmtTime(end) + ' with a ' + C.fmtTime(start) + ' start means the event runs into the next day (' + C.fmtHours((C.timeMin(end) + 1440 - C.timeMin(start)) / 60) + '). Is that right?', 'Yes, overnight')) return;
    const f = { name, date, start, end, type, home: $('#gnHome') ? $('#gnHome').value : d.home, away: val('gnAway'), venue: $('#gnVenue') ? $('#gnVenue').value : d.venue };
    App.tmp.gNew = { type: f.type, home: f.home, venue: f.venue, mode: App.ui.mode };  // the next row starts from this one (in this workspace)
    App.tmp.gNext = 'gnDate';
    if (Views.evgrid.create([f], 'Add ' + name).length) UI.toast(name + ' added on ' + C.fmtDate(date) + (ind ? ': independent filming, no crew shift' + (start ? '' : ', time to be confirmed') : ' with one shift') + '. Save to keep it.', '', 5000, { label: 'Undo' });
  },
  gProbs(el) {
    const M = App.M, ev = M.eventByKey[el.dataset.event], ps = (C.eventProblems(M, true)[ev.key] || []);
    UI.pop(el, '<div class="stack" style="gap:8px;max-width:340px"><b>' + esc(ev.name) + '</b>' + ps.map(p => '<div class="eg-pp' + (p.hidden ? ' hid' : '') + '"><div style="font-size:13px">' + esc(p.text) + '</div><div class="row" style="gap:8px">' +
      (p.hidden ? '<button class="btn xs" data-act="chkShow" data-event="' + esc(ev.key) + '" data-check="' + esc(p.id) + '">Show again</button>' :
        FIX.buttons({ src: 'grid', id: 'ev:' + ev.key + '|' + p.id, fx: C.fixFor(M, Object.assign({ ref: p.shift || ev.key }, p)) }) +  // 2.34.0 (R-37)
        (GFIELD_COL[p.field] || p.shift ? '<button class="btn xs ghost" data-act="gShowMe" data-event="' + esc(ev.key) + '" data-field="' + esc(p.field) + '" data-shift="' + esc(p.shift) + '">Show me</button>' : '') +
        '<button class="btn xs ghost" data-act="chkHide" data-event="' + esc(ev.key) + '" data-check="' + esc(p.id) + '">It’s fine</button>') + '</div></div>').join('') + '</div>');
  },
  gShowMe(el) {
    UI.closePop(); const d = el.dataset;
    if (d.shift) { App.tmp.gOpen = Object.assign({}, App.tmp.gOpen, { [d.event]: true }); UI.render(true); UI.flash('[data-fid="g-' + cssv(d.shift) + '-timing"]', true); return; }
    if (Views.evgrid.phone()) { App.tmp.gCard = d.event; UI.render(true); }
    UI.flash('[data-fid="g-' + cssv(d.event) + '-' + GFIELD_COL[d.field] + '"]', true);
  },
  /* ---------- bulk */
  gBulk() {
    const evs = Views.evgrid.selected(); if (!evs.length) return;
    App.tmp.bulk = { field: 'Venue' };
    UI.modal('<div class="modal-h"><div class="modal-t">Set for ' + plural(evs.length, 'event') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">What<select id="bkField" class="sel" data-change="gBulkField" autofocus>' + (App.ui.mode === 'ind' ? ['Event Type', 'Venue', 'Home School', 'Away School', 'Event Start', 'Event End', 'Offered', 'School Day', 'Confirmed'] : ['Event Type', 'Venue', 'Home School', 'Away School', 'Event Start', 'Event End', 'Broadcast Needed', 'Broadcast Channel', 'Field Trip Needed', 'Big Game', 'Confirmed']).map(k => opt(k, Act._bulkLabel(k), 'Venue')).join('') + '</select></label>' +
      '<label class="field">Value<span id="bkVal" style="display:block">' + Act._bulkValue('Venue') + '</span></label><p class="muted" style="margin:0;font-size:13px">' + esc(evs.slice(0, 6).map(e => e.name + ' (' + C.fmtDate(e.date, { weekday: false }) + ')').join(', ') + (evs.length > 6 ? ' and ' + (evs.length - 6) + ' more' : '')) + '</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="gBulkGo">Set it</button></div>');
  },
  _bulkLabel: k => ({ Offered: 'Offered', 'School Day': 'School day', 'Event Type': 'Type', 'Home School': 'Home school', 'Away School': 'Opponent', 'Event Start': 'Starts', 'Event End': 'Ends', 'Broadcast Needed': 'Broadcast', 'Broadcast Channel': 'Channel', 'Field Trip Needed': 'Field trip form', 'Big Game': 'Big game', Confirmed: 'Date confirmed' }[k] || k),
  _bulkValue(k) {
    const M = App.M, lists = x => M.db.Lists.map(l => l[x]).filter(Boolean);
    if (k === 'Event Type') return '<select id="bkVal1" class="sel">' + H.scopeTypes().map(t => opt(t, t, '')).join('') + '</select>';
    if (k === 'Venue') return '<select id="bkVal1" class="sel">' + opt('', '— (none)', '') + Views.events.venues('').map(x => opt(x, x, '')).join('') + '</select>';
    if (k === 'Home School') return '<select id="bkVal1" class="sel">' + opt('', 'District', '') + lists('Schools').map(x => opt(x, x, '')).join('') + '</select>';
    if (k === 'Broadcast Channel') return '<select id="bkVal1" class="sel">' + opt('', 'Automatic', '') + lists('Broadcast Channels').map(x => opt(x, x, '')).join('') + '</select>';
    if (k === 'Event Start' || k === 'Event End') return '<input id="bkVal1" class="inp" type="time" value="19:00">';
    if (k === 'Away School') return '<input id="bkVal1" class="inp" placeholder="Opponent (blank clears it)">';
    if (k === 'School Day') return '<select id="bkVal1" class="sel">' + opt('', 'Auto', '') + opt('Yes', 'Yes', '') + opt('No', 'No', '') + '</select>';  // 2.16.0
    return '<select id="bkVal1" class="sel">' + opt('yes', 'Yes', 'yes') + opt('no', 'No', '') + '</select>';
  },
  gBulkField(el) { const b = $('#bkVal'); if (b) b.innerHTML = Act._bulkValue(el.value); },
  async gBulkGo() {
    const evs = Views.evgrid.selected(), k = ($('#bkField') || {}).value, raw = ($('#bkVal1') || {}).value; if (!evs.length || !k) return;
    UI.closeModal();
    if (k === 'Field Trip Needed') {
      const v = raw === 'yes', sent = !v ? Act._sentTrips([].concat(...evs.map(e => e.shifts.filter(s => !s.cancelled).map(s => s.key)))) : '';
      if (sent && !await UI.confirm('No field trip needed?', sent + ' Withdraw them with the district; they stay listed in Field trips until you mark them Not needed.', 'Yes, not needed', 'danger')) return;
      Store.commit((v ? 'Field trip forms for ' : 'No field trip for ') + plural(evs.length, 'event'), tx => evs.forEach(e => e.shifts.filter(s => !s.cancelled).forEach(s => tx.patch('Shifts', s.key, { 'Field Trip Needed': v })))); return; }
    const field = k === 'Confirmed' ? 'Tentative' : k, v = k === 'Confirmed' ? raw !== 'yes' : k === 'Broadcast Needed' || k === 'Offered' || k === 'Big Game' ? raw === 'yes' : String(raw || '').trim();
    if ((k === 'Event Start' || k === 'Event End') && !C.isTime(v)) { UI.toast('Pick a time.', 'err'); return; }
    await EvEdit.applyMany(evs.map(e => ({ event: e.key, fields: { [field]: v } })), Act._bulkLabel(k) + ' for ' + plural(evs.length, 'event'));
  },
  gMove() {
    const evs = Views.evgrid.selected(); if (!evs.length) return;
    UI.modal('<div class="modal-h"><div class="modal-t">Move ' + plural(evs.length, 'event') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">Days later <span class="hint">Use a minus for earlier (−7 = a week earlier). Times stay; Custom shifts and unfinished prep tasks move with them.</span><input id="mvDays" class="inp" type="number" step="1" value="7" autofocus></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="gMoveGo">Move</button></div>');
  },
  async gMoveGo() {
    const evs = Views.evgrid.selected(), n = Math.round(Number(($('#mvDays') || {}).value)); UI.closeModal();
    if (!evs.length || !n || !isFinite(n)) return;
    await EvEdit.applyMany(evs.filter(e => C.isDate(e.date)).map(e => ({ event: e.key, fields: { 'Event Date': C.addDays(e.date, n) } })), 'Move ' + plural(evs.length, 'event') + ' ' + plural(Math.abs(n), 'day') + (n > 0 ? ' later' : ' earlier'));
  },
  gDup() {
    const evs = Views.evgrid.selected(); if (!evs.length) return;
    if (evs.length === 1) { Act.evDup({ dataset: { event: evs[0].key } }); return; }
    UI.modal('<div class="modal-h"><div class="modal-t">Duplicate ' + plural(evs.length, 'event') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Copies with the same names, types, times, venues and shifts. Crews, answers and prep tasks start empty (each gets its type’s prep tasks).</p>' +
      '<label class="field">Days later<input id="dupDays" class="inp" type="number" step="1" value="7" autofocus></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="gDupGo">Duplicate</button></div>');
  },
  gDupGo(el, at) {
    const M = App.M, one = el.dataset.event, evs = one ? [M.eventByKey[one]].filter(Boolean) : Views.evgrid.selected();
    const date = typeof at === 'string' ? at : ($('#dupDate') || {}).value, days = Math.round(Number(($('#dupDays') || {}).value));  // at: a Calendar Ctrl+drop
    // backlog B-13: 0 (or a blank) days used to close the window and say "Not copied (no date in …)"; the window stays and says what to change
    if (!one && evs.length && $('#dupDays') && !(days && isFinite(days))) { UI.toast('Days later can’t be 0: type how many days later the copies go (a minus for earlier).', 'err', 6000); const b = $('#dupDays'); if (b) b.focus(); return; }
    UI.closeModal(); if (!evs.length) return;
    const y = M.yearRow, now = App.now(), usedE = [], usedS = [], made = [], skipped = [];
    evs.forEach(e => {
      const d = one ? date : C.isDate(e.date) && days ? C.addDays(e.date, days) : '';
      if (!C.isDate(d) || (y['First Day'] && (d < y['First Day'] || d > y['Last Day']))) { skipped.push(e.name); return; }
      const ek = H.newKey('Events', usedE); usedE.push(ek);
      const sks = e.shifts.map(() => { const k = H.newKey('Shifts', usedS); usedS.push(k); return k; });
      made.push(C.copyEventRows(M, e.key, d, { event: ek, shifts: sks }, now));
    });
    if (skipped.length) UI.toast('Not copied (no date in ' + M.year + '): ' + skipped.join(', '), 'err', 6000);
    if (!made.length) return;
    if (Store.commit('Duplicate ' + plural(made.length, 'event'), tx => made.forEach(r => { tx.put('Events', r.event); r.shifts.forEach(s => tx.put('Shifts', s)); }))) {
      Views.evgrid.addTasks(made.map(r => r.event['Event Key']));
      if (one) { App.ui.eventKey = made[0].event['Event Key']; if (App.ui.evView === 'list') { const mo = made[0].event['Event Date'].slice(0, 7); if (App.M.months.indexOf(mo) >= 0) App.ui.month = mo; else App.ui.eventScope = 'season'; App.persistUI(); UI.render(); } }
      UI.toast(plural(made.length, 'copy', 'copies') + ' added. Save to keep ' + (made.length === 1 ? 'it' : 'them') + '.', '', 6000, { label: 'Undo' });
    }
  },
  async gCancel() {
    const M = App.M, evs = Views.evgrid.selected().filter(e => !e.cancelled); if (!evs.length) { UI.toast('Those are already cancelled.'); return; }
    const crew = {}; evs.forEach(e => e.shifts.forEach(s => C.crewOf(M, s).forEach(a => { crew[a.student] = 1; })));
    const sent = Act._sentTrips([].concat(...evs.map(e => e.shifts.map(s => s.key)))), bx = C.boxcastExported(M), inBx = evs.filter(e => bx[e.key]).map(e => e.name);
    if (!await UI.confirm('Cancel ' + plural(evs.length, 'event') + '?', (inBx.length ? 'Already in BoxCast: ' + inBx.join(', ') + '. Delete ' + (inBx.length === 1 ? 'it' : 'them') + ' there. ' : '') + (Object.keys(crew).length ? plural(Object.keys(crew).length, 'student is', 'students are') + ' scheduled on ' + (evs.length === 1 ? 'it' : 'them') + '. Their assignments stay in history but stop counting toward hours. Copy a notice from Tell people › Changes since posting afterwards. ' : '') + (sent ? sent + ' Withdraw them with the district.' : ''), 'Cancel ' + plural(evs.length, 'event'), 'danger')) return;
    Store.commit('Cancel ' + plural(evs.length, 'event'), tx => evs.forEach(e => tx.patch('Events', e.key, { Cancelled: true })));
  },
  async gDelete() {
    const M = App.M, evs = Views.evgrid.selected(); if (!evs.length) return;
    const ok = evs.filter(e => !C.deleteBlockers(M, e.key).length), no = evs.filter(e => C.deleteBlockers(M, e.key).length);
    if (!ok.length) { UI.toast('None of these can be deleted: they have crews, answers, field trips or a published schedule. Cancel them instead.', 'err', 7000); return; }
    if (!await UI.confirm('Delete ' + plural(ok.length, 'event') + '?', ok.map(e => e.name + ' (' + C.fmtDate(e.date, { weekday: false }) + ')').join(', ') + ' and their shifts and prep tasks go. ' + (no.length ? plural(no.length, 'other') + ' (' + no.map(e => e.name).join(', ') + ') can only be cancelled, so they stay. ' : '') + 'Undo brings them back until you save.', 'Delete', 'danger')) return;
    const rows = [].concat(...ok.map(e => C.deleteRows(M, e.key)));
    if (Store.commit('Delete ' + plural(ok.length, 'event'), tx => rows.forEach(r => tx.del(r.table, r.key)))) { App.tmp.gSel = {}; UI.toast(plural(ok.length, 'event') + ' deleted. Save to keep it.', '', 6000, { label: 'Undo' }); }
  },
  /* ---------- Paste a schedule */
  gPaste(el) {
    const M = App.M;
    App.tmp.paste = { text: '', rows: [], map: [], header: false, pick: {}, source: null, memo: C.importMemo(M.settings), memoNew: {}, defaults: {}, fix: {}, fill: {},
      fromImport: !!(el && el.dataset && el.dataset.from === 'import') };  // 2.89.0 (R-118 slice 6, 2304): from Import events…'s Paste rows instead…, Back goes there
    Views.evgrid.pasteModal();
  },
  gPasteText(el) {
    const p = App.tmp.paste; if (!p) return;
    const was = p.rows || [], wasHead = p.header; p.text = el.value; p.rows = C.parsePasted(p.text); const g = C.guessPasteColumns(p.rows, App.M.season); p.map = g.map; p.header = g.header;
    // 2.14.0 bug-check: a row you didn't change keeps its fixes and tick
    const same = i => wasHead === p.header && JSON.stringify(was[i + (p.header ? 1 : 0)]) === JSON.stringify(p.rows[i + (p.header ? 1 : 0)]);
    const keepOnly = o => { const n = {}; Object.keys(o || {}).forEach(i => { if (same(+i)) n[i] = o[i]; }); return n; };
    p.fix = keepOnly(p.fix); p.pick = keepOnly(p.pick);
    Views.evgrid.pasteRefresh();
  },
  gPasteMap(el) { const p = App.tmp.paste; p.map[+el.dataset.i] = el.value; p.pick = {}; Views.evgrid.pasteRefresh(); },
  gPasteHead(el) { const p = App.tmp.paste; p.header = el.checked; p.pick = {}; p.fix = {}; Views.evgrid.pasteRefresh(); },
  /** 2.14.0: a fix typed on a row of the check screen (its date, type, time or opponent). The row checks again at once. */
  gPasteFix(el) {
    const p = App.tmp.paste; if (!p) return;
    const i = +el.dataset.i, f = el.dataset.f, fx = p.fix[i] = p.fix[i] || {};
    fx[f] = String(el.value || '').trim();
    if (!fx[f]) delete fx[f];
    Views.evgrid.pasteRefresh(true);
  },
  /** 2.14.0: one type or time for every row that has none. */
  gPasteFill(el) { const p = App.tmp.paste; if (!p) return; const v = String(el.value || '').trim(); if (v) p.fill[el.dataset.f] = v; else delete p.fill[el.dataset.f]; Views.evgrid.pasteRefresh(true); },
  gPasteSame() {
    const p = App.tmp.paste; if (!p) return;
    const fold = () => { p.sameOpen = !p.sameOpen; Views.evgrid.pasteRefresh(); const b = $('#pastePreview [data-act="gPasteSame"]'); if (b) b.focus(); if (p.sameOpen) MFOLD.in(Array.from(document.querySelectorAll('#pastePreview tr.paste-same'))); };
    if (p.sameOpen) MFOLD.out(Array.from(document.querySelectorAll('#pastePreview tr.paste-same')), fold); else fold();
  },
  gPastePick(el) { const p = App.tmp.paste; p.pick[+el.dataset.i] = el.checked; Views.evgrid.pasteRefresh(); },  // 2.14.0: the row's status says ticked or not
  /** A name matched by hand (decision 378): used now, and saved for next time when you press Add. */
  gPasteName(el) {
    const p = App.tmp.paste; if (!p) return;
    if (el.value === '__new') {  // 2.35.0 (R-37): add the venue right here (its address later, with Edit venue… on the event or Data check)
      const name = C.cleanText(el.dataset.text || '').replace(/\s+/g, ' ');
      if (name && !(App.M.db.Venues || []).some(v => C.norm(v.Venue) === C.norm(name))) FIX.commit('Add venue ' + name, [[{ code: 'venue', venue: name }, { add: { Venue: name } }]]);
      p.memo[el.dataset.id] = name; p.memoNew[el.dataset.id] = name; Views.evgrid.pasteRefresh();
      UI.toast('Added ' + name + ' to your venues. Finish its address later with Edit venue….', '', 7000); return;
    }
    const v = el.value === '__keep' || el.value === '__none' ? '' : el.value;
    p.memo[el.dataset.id] = v; p.memoNew[el.dataset.id] = v;
    Views.evgrid.pasteRefresh();
  },
  /** A sport the app doesn't know yet becomes an independent filming type (decision 387): no crew, an opponent, no broadcast. */
  gPasteAddType(el) {
    const M = App.M, name = String(el.dataset.type || '').trim(); if (!name) return;
    if (Object.keys(M.types).some(t => C.norm(t) === C.norm(name))) { Views.evgrid.pasteRefresh(); return; }
    const base = (M.db['Event Types'] || []).find(t => t['Event Type'] === 'Other') || {};
    const rows = Views.evgrid.pasteItems().filter(x => x.newType && C.norm(x.newType.name) === C.norm(name)), opp = !rows.length || rows.some(x => x.fields.away);  // 2.14.0: a meet (cross country, golf) has no opponent
    Store.commit('Add event type ' + name, tx => {
      tx.put('Event Types', Object.assign({}, base, { 'Event Type': name, 'Staffing Mode': 'Independent', 'Default Timing': 'Event times', 'Work Before (min)': 30, 'Work After (min)': 60, 'Broadcast By Default': false,
        'Availability Form': 'Auto', 'Low Stakes': 'No', 'Backups Wanted': '', 'Has Opponent': opp, Notes: 'Independent filming (added from an import)' }));
      M.roles.forEach(r => tx.put('Crew Templates', { 'Event Type': name, 'Role Key': r.key, Included: false }));
    });
    UI.toast(name + ' added to Settings › Independent › Sports. Save to keep it.', '', 6000);
    Views.evgrid.pasteRefresh();
    const go = $('#pasteGo') || $('#overlay .modal-f .btn.primary'); if (go) go.focus();  // keyboard: carry on from the Add button
  },
  /** A sport you don't film (decision 423): left out of every import from now on; Independent › Setup brings it back. */
  gPasteSkipSport(el) {
    const p = App.tmp.paste, name = String(el.dataset.type || '').trim(); if (!p || !name) return;
    const k = 'type:' + C.norm(name); p.memo[k] = ''; p.memoNew[k] = '';  // your ticks stay: rows keep their places
    UI.toast(name + ' will be left out of imports once you press Add. Bring it back in Settings › Independent.', '', 6000);
    Views.evgrid.pasteRefresh();
    const go = $('#pasteGo'); if (go) go.focus();
  },
  gPasteShowPassed(el) { const p = App.tmp.paste; if (!p) return; p.showPassed = el.checked; Views.evgrid.pasteRefresh(); },
  async gPasteGo() {
    const p = App.tmp.paste; if (!p) return;
    const items = Views.evgrid.pasteItems(), chosen = items.filter((x, i) => Views.evgrid.pasteOn(x, i));
    // 2.13.1 (decision 435): new calendar games you leave unticked aren't offered again (Settings › Calendar Passed); a game you add comes off the list.
    const passedWas = C.calendarPassed(App.M.settings), passedNow = Object.assign({}, passedWas);
    items.forEach((x, i) => {
      if (!x.calId) return;
      if (x.change && x.change.guess) { const gk = (x.missing ? 'm:' + x.calId : 'g:' + x.calId + '>' + x.change.event); if (chosen.indexOf(x) < 0) passedNow[gk] = 1; else delete passedNow[gk]; return; }  // "not the same game" / "it isn't cancelled"
      if (x.change || x.duplicate || x.missing) return;
      if (chosen.indexOf(x) >= 0) delete passedNow[x.calId]; else if (!x.left && x.ok && !x.repeat && !(x.problems.length && p.pick[i] !== false)) passedNow[x.calId] = 1;  // 2.14.0: a row left unticked for its problem comes back next time
    });
    const passedJson = JSON.stringify(Object.keys(passedNow).sort()), passedChanged = passedJson !== JSON.stringify(Object.keys(passedWas).sort());
    const links = items.filter(x => x.link && !(x.change && chosen.indexOf(x) < 0 && x.change.guess));  // 2.13.1: the calendar's id goes on each game it matched
    const adds = chosen.filter(x => !x.change), ups = chosen.filter(x => x.change).map(x => ({ event: x.change.event, fields: Object.assign({}, x.change.fields) }));
    if (!chosen.length && !links.length && !Object.keys(p.memoNew).length && !passedChanged && !(p.source && p.source.kind === 'Calendar')) { UI.toast(p.source ? 'Nothing is ticked: everything here is already in the app.' : 'Paste rows with a date first.', 'err'); return; }  // a calendar check is recorded even when you add nothing
    UI.closeModal(); App.tmp.paste = null;
    const s0 = Store.undoSeq || 0;  // 2.13.1: everything below is one Undo step
    const keys = adds.length ? Views.evgrid.create(adds.map(x => x.fields), (p.source ? 'Import ' : 'Paste ') + plural(adds.length, 'event')) : [];
    let updated = 0;
    if (ups.length && await EvEdit.applyMany(ups, 'Update ' + plural(ups.length, 'event') + ' from the schedule')) updated = ups.length;
    // The import's record and the names you matched (Settings › Import Names) ride in the same Undo step as the events.
    const memoNew = Object.keys(p.memoNew).length ? JSON.stringify(Object.assign(C.importMemo(App.M.settings), p.memoNew)) : '';
    const rec = p.source && (keys.length || updated || p.source.kind === 'Calendar'), now = App.now(), id = p.source && p.source.kind === 'Calendar' ? Act._calId(now) : p.source ? p.source.id : '';
    const linkNow = links.filter(x => App.M.eventByKey[x.link.event] && App.M.eventByKey[x.link.event].calId !== x.link.calId);  // a re-issued id replaces the old one
    if ((rec || memoNew || linkNow.length || passedChanged) && Store.commit('Record the import', tx => {
      linkNow.forEach(x => tx.patch('Events', x.link.event, { 'Calendar ID': x.link.calId }));
      if (passedChanged) { if (tx.get('Settings', 'Calendar Passed')) tx.patch('Settings', 'Calendar Passed', { Value: passedJson }); else tx.put('Settings', { Setting: 'Calendar Passed', Value: passedJson, Notes: 'Calendar games you left unticked on an import (Events › Grid › Import events…). Written by the app.' }); }
      const irow = rec ? { 'Source ID': id, Kind: p.source.kind, Name: p.source.name, 'School Year': App.M.year, 'Imported At': now, Added: keys.length, Updated: updated, 'Left Out': items.filter(x => x.left && x.left !== 'other').length, Notes: H.importScope() === 'ind' ? 'Independent' : 'Crew' } : null;  // bug-check: a paste (no source) adding a venue  // 2.16.0: which workspace imported
      if (rec) { if (tx.get('Imports', id)) tx.patch('Imports', id, irow); else tx.put('Imports', irow); }  // the same file in the other workspace: the record shows the latest
      if (memoNew) { if (tx.get('Settings', 'Import Names')) tx.patch('Settings', 'Import Names', { Value: memoNew }); else tx.put('Settings', { Setting: 'Import Names', Value: memoNew, Notes: 'Names on imported schedules matched to yours (Events › Grid › Import events…).' }); }
    })) { /* folded below */ }
    const nSteps = Math.min((Store.undoSeq || 0) - s0, Store.undo.length);
    if (nSteps > 1) { const steps = Store.undo.splice(Store.undo.length - nSteps); Store.undo.push({ label: steps[0].label, changes: steps.reduce((a, t) => a.concat(t.changes), []) }); }
    // 2.89.0 (R-118 slice 6, 2194, 2298): saved to the Sheet at once; the message has Undo, and after crew events Next: Build crews (2305)
    if ((Store.undoSeq || 0) === s0) return;
    if (!keys.length && !updated) { IMPW.saved(linkNow.length ? plural(linkNow.length, 'game') + ' linked to the calendar' : 'Your choices are kept'); return; }
    App.ui.evView = 'grid'; App.ui.gScope = 'season'; App.persistUI(); UI.render();
    const crew = adds.filter(x => !x.independent && x.fields && x.fields.date).map(x => String(x.fields.date).slice(0, 7)).sort()[0];
    IMPW.saved([keys.length ? plural(keys.length, 'event') + ' added' + (adds.some(x => !x.independent) ? ' (crew events with one shift each)' : '') : '', updated ? plural(updated, 'event') + ' updated' : ''].filter(Boolean).join(', '),
      { next: crew ? Views.evgrid.nextCrews(crew) : null, file: p.source && p.source.kind === 'File' ? { kind: 'File', id: p.source.id, link: p.source.link } : null });  // R-141: the file to Done
  },
  /* ---------- Import a file… (R-05 option B) */
  async gImport() {
    App.tmp.imp = { busy: true }; Views.evgrid.importModal();
    try { const r = await Api.importFiles({ claude: true }); App.tmp.imp = { files: r.files, more: r.more, folder: r.folder }; }  // 2.79.0: PDFs and pictures too (bug-check 2057: only here)
    catch (e) { App.tmp.imp = { error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }
    if ($('#overlay') && App.tmp.imp) Views.evgrid.importModal();
  },
  gImportOpen(el) {
    const f = ((App.tmp.imp || {}).files || []).find(x => x.id === el.dataset.id);
    if (f && (f.kind === 'pdf' || f.kind === 'image')) { Act._gAiRead({ id: f.id }, f.name); return; }  // 2.79.0 (R-103): Claude reads it
    Act._gRead({ id: el.dataset.id }, el.dataset.name, el);
  },
  /** 2.79.0 (2038): Upload… saves the file in PiRaiders Imports, then opens it as if picked from the list. */
  gImportUpload() { const i = $('#overlay input[data-impw-upload]'); if (i) i.click(); },
  async gImportUploadFile(el) {
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (f.size > 15 * 1024 * 1024) { UI.toast(f.name + ' is over 15 MB. A schedule or a photo is usually much smaller: is it the right file?', 'err', 8000); return; }
    const mine = App.tmp.imp = Object.assign({}, App.tmp.imp || {}, { busy: true, upBusy: 'Uploading ' + f.name + ' to PiRaiders Imports…' }); Views.evgrid.importModal();
    let up = null, err = '';
    try { const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192)); up = await Api.importUpload({ name: f.name, mime: f.type, data: btoa(bin) }); }
    catch (e) { err = e.message || String(e); }
    if (App.tmp.imp !== mine || !UI.modalIs('imp')) return;  // closed while it uploaded
    App.tmp.imp = Object.assign({}, mine, { busy: false, upBusy: '', files: up ? [up].concat((mine.files || []).filter(x => x.id !== up.id)) : mine.files });
    if (err) { Views.evgrid.importModal(); App.tmp.impErr = UI.toast(err, 'err', 8000); return; }
    if (up.kind === 'pdf' || up.kind === 'image') { Act._gAiRead({ id: up.id }, up.name); return; }
    Views.evgrid.importModal(); Act._gRead({ id: up.id }, up.name, null);
  },
  /** 2.79.0 (R-103, 2039, 2041): Claude copies every game on a PDF or a picture; the same check screen as any file decides (the app's own rules),
   * with the sport and school from the title and the lines Claude wasn't sure of unticked. The window while Claude works, as Make rundown with AI…. */
  async _gAiRead(src, name) {
    if (App.tmp.impErr && App.tmp.impErr.remove) { App.tmp.impErr.remove(); App.tmp.impErr = null; }  // bug-check (2057): a refused upload's message never covers the next window
    if (App.tmp.aiSchedBusy) { UI.toast('Claude is still reading ' + App.tmp.aiSchedBusy + '.', 'err'); return; }
    const O = C.aiOptions(App.M.settings), mode = App.ui.mode;
    if ($('#overlay')) UI.closeModal();
    App.tmp.aiSchedBusy = name;
    AIWAIT.start({ title: 'Claude is reading the schedule', what: name, files: [name], model: C.aiModelLabel(O.models.schedule), effort: O.effort.schedule });
    let r = null, err = '';
    try { r = await Api.aiSchedule(src); } catch (e) { err = e.message || String(e); } finally { App.tmp.aiSchedBusy = ''; }
    const waiting = AIWAIT.isOpen();
    AIWAIT.end(err ? 'fail' : 'done');
    const show = () => Act._gAiDone(r, err, name, mode, src);
    if ($('#overlay') && !waiting) { App.tmp.aiSchedToast = UI.toast((err ? 'No games read from ' : 'The games from ') + name + (err ? ' this time.' : ' are ready to check.'), err ? 'err' : '', 600000, { label: 'Show', run: show }); return; }
    show();
  },
  _gAiDone(r, err, name, mode, src) {
    if ($('#overlay')) UI.closeModal();
    if (err) {
      UI.modal(IMPW.head('No games read') + '<div class="modal-b stack" data-ai-err><div class="note bad">' + esc(err) + '</div><div class="muted" style="font-size:13px">Nothing was added.</div></div>' +
        '<div class="modal-f">' + '<button class="btn" data-act="gImport" data-fid="impw-back">Back</button><span class="grow"></span>' + (/Settings › (General › )?AI/.test(err) ? '<button class="btn" data-act="aiGoSettings">Open Settings › General › AI</button>' : '') + '<button class="btn primary" data-act="closeModal">OK</button></div>');
      return;
    }
    if (App.ui.mode !== mode) UI.setMode(mode);  // you moved to the other workspace while Claude read: back to the one it was for
    const gt = mode === 'ind' ? 'i-games' : 'events';
    if (App.ui.tab !== gt || App.ui.evView !== 'grid') { App.ui.tab = gt; App.ui.evView = 'grid'; App.persistUI(); UI.render(); }
    const rows = C.aiApplyGuess(r.rows, C.aiScheduleGuess(App.M, r.name, r.title));
    Views.evgrid.pasteFrom(rows, { kind: 'File', id: IMPW.fileId(r, src), name: r.name || name, tab: '', link: !!r.link, ai: { model: r.model, seconds: r.seconds, cost: r.cost, notes: r.notes || [], title: r.title || '' } });
    if (r.dropped) UI.toast('Left out ' + plural(r.dropped, 'phone number or email cell', 'phone number or email cells') + ': a schedule doesn’t need them.', '', 7000);
  },
  gImportLink(el) { const url = IMPW.link(); if (url) Act._gRead({ url }, url, el); },
  gImportTab(el) { const st = App.tmp.imp; if (st && st.src) Act._gRead(Object.assign({}, st.src, { tab: el.dataset.tab }), st.name, el); },
  /** 2.78.0 (R-98): one read for a file in PiRaiders Imports, a link or a picked tab (2017, 2019). */
  async _gRead(src, name, el) {
    if (el) el.disabled = true;
    const mine = App.tmp.imp;
    try {
      const r = await Api.importRead(src);
      if (App.tmp.imp !== mine || !UI.modalIs('imp')) return;  // bug-check (2034): closed or replaced while it read: the late answer is dropped
      if (r.claude) { if (el) el.disabled = false; Act._gAiRead(src, r.name || name); return; }  // 2.79.0 (R-103): a link to a PDF or a picture
      if (r.needTab) { App.tmp.imp = Object.assign({}, App.tmp.imp, { step: 'tab', src, name: r.name, tabs: r.tabs || [] }); Views.evgrid.importModal(); return; }
      const rows = r.rows || C.parsePasted(r.text || '');
      if (!rows.length) { UI.toast((r.name || name) + ' is empty.', 'err'); if (el) el.disabled = false; return; }
      UI.closeModal(); Views.evgrid.pasteFrom(rows, { kind: 'File', id: IMPW.fileId(r, src), name: (r.name || name) + (r.tab ? ' › ' + r.tab : ''), tab: '', link: !!r.link });
      if (r.dropped) UI.toast('Left out ' + plural(r.dropped, 'phone number or email cell', 'phone number or email cells') + ' from the file: a schedule doesn’t need them.', '', 7000);
    } catch (e) { if (App.tmp.imp !== mine) return; if (el) el.disabled = false; UI.toast(e.message || String(e), 'err', 8000); }
  },
  /** Check calendar links now (decision 395): read every team's calendar and open what's new or changed on the check screen. */
  async gImportCal() {
    const st = App.tmp.imp = Object.assign({}, App.tmp.imp || {}, { calBusy: true }); if ($('#overlay')) Views.evgrid.importModal(); else UI.toast('Reading the calendar links…');
    try {
      const r = await Api.calendarRead({});
      st.calBusy = false;
      const items = r.rows.length > 1 ? C.pasteEvents(App.M, r.rows, C.guessPasteColumns(r.rows, App.M.season).map, { memo: C.importMemo(App.M.settings), scope: H.importScope() }, true) : [];
      const c = C.importCounts(items.map(x => Object.assign({}, x, { left: x.left || (C.inImportScope(x, H.importScope()) ? '' : 'other') })), H.importScope()), bad = r.results.filter(x => !x.ok);
      if (!c.add && !c.change && !c.cancel && !c.problems) {
        if ($('#overlay')) UI.closeModal();
        UI.toast('Calendar links: nothing new' + (r.rows.length > 1 ? ' (' + plural(r.rows.length - 1, 'game') + ' read, all in the app or left out)' : '') + '.' + (bad.length ? ' Not read: ' + bad.map(x => x.label + ' (' + x.message + ')').join('; ') : '') + r.results.filter(x => x.ok && x.note).map(x => ' ' + x.label + ': ' + x.note).join(''), bad.length ? 'err' : '', 9000);
        if (!bad.length) Act._calChecked(items);
        return;
      }
      if ($('#overlay')) UI.closeModal();
      const gt = App.ui.mode === 'ind' ? 'i-games' : 'events';  // 2.16.0: this workspace's Grid
      if (App.ui.tab !== gt || App.ui.evView !== 'grid') { App.ui.tab = gt; App.ui.evView = 'grid'; App.persistUI(); UI.render(); }  // only when there is something to check (2.13.0)
      Views.evgrid.pasteFrom(r.rows, { kind: 'Calendar', id: '', name: 'Calendar links', results: r.results });
    } catch (e) { st.calBusy = false; if ($('#overlay')) Views.evgrid.importModal(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  /** An import from the calendar links' record: CAL-<minute>, and -I for Independent's (2.16.0), so both workspaces can import in the same minute. */
  _calId(now) { return 'CAL-' + now.replace(/\D/g, '').slice(0, 12) + (H.importScope() === 'ind' ? '-I' : ''); },
  /** Nothing new on the calendar links: the To-do line for the last check ticks itself (an import row with nothing added). */
  _calChecked(items) {
    const links = (items || []).filter(x => x.link && App.M.eventByKey[x.link.event] && App.M.eventByKey[x.link.event].calId !== x.link.calId);
    const cal = C.calendarCheckState(App.M.settings), mine = cal && (H.importScope() === 'ind' && cal.ind ? cal.ind : cal); if (!links.length && (!mine || !(mine.add || mine.change || mine.cancel))) return;
    const now = App.now();
    Store.commit('Calendar links checked', tx => {
      links.forEach(x => tx.patch('Events', x.link.event, { 'Calendar ID': x.link.calId }));  // 2.13.1: the games it matched get their calendar id
      const id = Act._calId(now); if (!tx.get('Imports', id)) tx.put('Imports', { 'Source ID': id, Kind: 'Calendar', Name: 'Calendar links', 'School Year': App.M.year, 'Imported At': now, Added: 0, Updated: 0, 'Left Out': 0, Notes: (H.importScope() === 'ind' ? 'Independent' : 'Crew') + ': nothing new' });
    });
  },
  /* ---------- Add on dates */
  gPick() {
    const M = App.M, now = M.now.slice(0, 7), y = M.yearRow, m0 = (App.ui.calMonth || App.ui.month || now);
    App.tmp.pick = { dates: {}, month: y['First Day'] && m0 < y['First Day'].slice(0, 7) ? y['First Day'].slice(0, 7) : m0 };
    Views.evgrid.pickModal();
  },
  gPickDay(el) { const p = App.tmp.pick, d = el.dataset.d; if (p.dates[d]) delete p.dates[d]; else p.dates[d] = true; Act._pickRefresh(); },
  gPickMonth(el) { App.tmp.pick.month = el.dataset.v; Act._pickRefresh(); },
  gPickClear() { App.tmp.pick.dates = {}; Act._pickRefresh(); },
  _pickRefresh() {
    const a = document.activeElement, d = a && a.dataset ? (a.dataset.d ? '[data-d="' + cssv(a.dataset.d) + '"]' : a.dataset.act ? '[data-act="' + cssv(a.dataset.act) + '"]' : '') : '';
    const box = $('#pickCal'); if (box) box.innerHTML = Views.evgrid.pickCal(); const b = $('#pickGo'); if (b) b.textContent = Views.evgrid.pickGoLabel();
    const x = d && $('#pickCal ' + d); if (x) x.focus();  // 2.12.1: the cursor stays on the day or arrow you pressed
  },
  async gPickGo() {
    const p = App.tmp.pick, v = id => (($('#' + id) || {}).value || '').trim(), dates = Object.keys((p && p.dates) || {}).sort();
    if (!dates.length) { UI.toast('Click the dates on the calendar first.', 'err'); return; }
    const name = v('pkName'), st = v('pkStart'), en = v('pkEnd');
    if (!name) { UI.toast('Give the events a name.', 'err'); const x = $('#pkName'); if (x) x.focus(); return; }
    if (!C.isTime(st) || !C.isTime(en) || C.timeMin(st) === C.timeMin(en)) { UI.toast('Add a start and an end.', 'err'); return; }
    const f = { name, type: v('pkType'), start: st, end: en, home: v('pkHome'), venue: v('pkVenue'), away: v('pkAway'), trip: !!($('#pkTrip') || {}).checked };
    if (C.timeMin(en) < C.timeMin(st)) {  // backlog B-01: 10 PM – 1 AM asks first, as New event and the Grid's quick add do
      const keep = { pkName: name, pkType: f.type, pkStart: st, pkEnd: en, pkHome: f.home, pkVenue: f.venue, pkAway: f.away, pkTrip: f.trip };
      const op = UI._opener;  // the Add on dates button, for when the window closes for good
      if (!await UI.confirm('Ends after midnight?', 'Ending at ' + C.fmtTime(C.normTime(en)) + ' with a ' + C.fmtTime(C.normTime(st)) + ' start means each event runs into the next day (' + C.fmtHours((C.timeMin(en) + 1440 - C.timeMin(st)) / 60) + '). Is that right?', 'Yes, overnight')) {
        Views.evgrid.pickModal();  // back to the window with the dates and what you typed
        Object.keys(keep).forEach(id => { const el = $('#' + id); if (!el) return; if (el.type === 'checkbox') el.checked = keep[id]; else el.value = keep[id]; });
        UI._typed = true; UI._opener = op;  // bug-check: Esc still asks before losing what you typed; focus goes back to Add on dates at the end
        setTimeout(() => { const x = $('#pkEnd'); if (x) x.focus(); }, 0); return;
      }
    }
    UI.closeModal(); App.tmp.pick = null;
    const keys = Views.evgrid.create(dates.map(d => Object.assign({ date: d }, f)), 'Add ' + name + ' on ' + plural(dates.length, 'date'));
    if (keys.length) UI.toast(plural(keys.length, 'event') + ' added. Save to keep them.', '', 6000, { label: 'Undo' });
  }
});
