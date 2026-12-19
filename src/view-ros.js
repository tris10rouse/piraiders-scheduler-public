/* 2.120.0 (R-148, decisions 2866–2874): the front page in the Preview and Edit rows' foot. */
/* 2.109.0 (R-124 part 2): the File pick on a game's open row, with Remember for every game (ROSED.filePick). */
/* 2.107.0 (R-123 part 3, decisions 2621, 2624, 2625, 2650–): Edit rows laid out like the page. */
/* 2.81.0: Template wording (1961); On game day (R-112). */
/* PiRaiders Scheduler 2.73.0 (R-92 part 1, your Keep on 1948–1960): the usual run of show, so a football game has a run of show without an AV sheet.
 * Crews › Setup › Events › Run of show (1948): each school's usual run of show (Edit rows…, Make from this year's games…), then Usual ad slots and
 * Video names, moved here from Sponsors (SPON.usual, SPON.videoNames still draw them). ROSED is the one row editor, for a school's usual one and for a
 * game's own copy (Edit rows on the run of show, 1953). The rules are in core (usualRos, usualRosValue, usualRosFrom, gameRundown, rosEditRow,
 * rundownFromUsual, scriptTimeData, rosEditView); this file only draws and saves. */
/* 2.107.0 (R-123 part 3): ROSED draws the rows as the printed page does (its columns, the part-of-the-night bands, yellow rows that play
 * something, ▶ numbers; the template has no Time and no File). One row is open at a time: click it, or ↑ ↓ to it and Enter. Its boxes and tools
 * (Move up, Move down, Row below, Remove, Shorten… on a long name) sit in its place. + Add a row to <part> under each part. The foot says
 * "Fits on N pages · rows · checks open" (Core.rosEditView, worked out from the rows before Save) and Preview the PDF shows them as the page.
 * The rows are kept in the order the page prints them (rosGroups), so Move up at the top of a part moves the row into the part above. */
const ROSED = {
  DISPLAYS: ['', 'Logo', 'Live', 'Video', 'Graphic'],
  /** Opens the editor. o: { what: 'usual' | 'game', school, event, rows } */
  open(o) {
    const m = App.tmp.rosEd = { what: o.what, school: o.school || '', event: o.event || '', fromUsual: o.fromUsual || '', rows: (o.rows || []).map(C.rosEditRow), open: -1, preview: false, short: null, assist: !!o.assist, assistIn: !!o.assist, green: [] };
    ASSIST.opened(m);  // R-147: cards from an editor closed without Save were thrown away with it
    if (!m.rows.length) { m.rows.push(C.rosEditRow({ section: 'Pregame' })); m.open = 0; }
    ROSED.order(m); m.start = ROSED.sig(m);
    ROSED.draw(m.assist ? '[data-assist-box]' : m.open >= 0 ? '[data-fid="ed-seg-0"]' : '[data-ed-row]');
  },
  /** The rows as text, to tell whether anything changed (bug-check: Save with nothing changed writes nothing; Esc asks once something did). */
  sig(m) { return JSON.stringify(m.rows.map(C.rosEditRow).filter(r => r.seg)); },
  title(m) { const ev = m.what === 'game' && App.M.eventByKey[m.event]; return m.what === 'usual' ? m.school + '’s run of show template' : 'Run of show: ' + (ev ? ev.name : ''); },
  /** The rows in the order the page prints them (the open row and Claude's suggestion follow their row). */
  order(m) {
    const openRow = m.rows[m.open], shortRow = m.short ? m.rows[m.short.i] : null, idx = [];
    C.rosGroups({ rows: m.rows }).forEach(g => g.idx.forEach(i => idx.push(i)));
    m.rows = idx.map(i => m.rows[i]);
    m.open = openRow ? m.rows.indexOf(openRow) : -1;
    if (m.short) { m.short.i = m.rows.indexOf(shortRow); if (m.short.i < 0) m.short = null; }
  },
  view(m) { return C.rosEditView(App.M, m.what === 'game' ? App.M.eventByKey[m.event] || null : null, m.rows, { school: m.school, now: App.now() }); },
  /** The parts of the night shown as bands: the ones with rows, and on a football game or a template every part from Pregame to the 4th Quarter (so each has its + Add). */
  parts(m) {
    const ev = m.what === 'game' ? App.M.eventByKey[m.event] : null, groups = C.rosGroups({ rows: m.rows }).map(g => ({ name: g.name, idx: g.idx, order: g.order }));
    if (m.what === 'usual' || (ev && /football/i.test(String(ev.type || ''))) || groups.some(g => /Quarter$/.test(g.name))) {
      C.ROS_SECTIONS.slice(0, 6).forEach((s, i) => { if (!groups.some(g => g.name === s)) groups.push({ name: s, idx: [], order: i * 10 }); });
      groups.sort((a, b) => a.order - b.order);
    }
    if (!groups.length) groups.push({ name: 'Pregame', idx: [], order: 0 });  // bug-check: every row removed on a contest still leaves + Add a row
    return groups;
  },
  /** The rows as the page (the window's or the Run of show tab's): { page, V, side }. fold: the open row folds open (a click). */
  table(m, fold) {
    const game = m.what === 'game', ev = game ? App.M.eventByKey[m.event] : null, ro = App.readOnly(), dis = ro ? ' disabled' : '', V = ROSED.view(m);
    const ai = C.aiOptions(App.M.settings).on, ncol = game ? 7 : 6;
    const secs = C.ROS_SECTIONS.slice(); m.rows.forEach(r => { if (r.section && secs.indexOf(r.section) < 0) secs.push(r.section); });
    const box = (i, k, label, field, hint) => '<label class="field ros-ed-f ros-ed-' + esc(k) + '"><span>' + esc(label) + (hint || k === 'seg' ? ' <span class="hint" data-ed-hint="' + esc(k) + '">' + esc(hint || '') + '</span>' : '') + '</span>' + field + '</label>';
    const inp = (i, k, v, ph, label) => '<input class="inp sm" data-ed="' + esc(k) + '" data-i="' + esc(String(i)) + '" data-change="rosEdBox" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '" aria-label="' + esc(label) + '" data-fid="ed-' + esc(k) + '-' + esc(String(i)) + '"' + dis + '>';
    const sel = (i, k, list, cur, label) => '<select class="sel sm" data-ed="' + esc(k) + '" data-i="' + esc(String(i)) + '" data-change="rosEdBox" aria-label="' + esc(label) + '" data-fid="ed-' + esc(k) + '-' + esc(String(i)) + '"' + dis + '>' + list.map(x => Array.isArray(x) ? opt(x[0], x[1], cur) : opt(x, x || '—', cur)).join('') + '</select>';
    const num = (x, i) => x.n ? '<span class="ros-ed-n" title="Its number under Media to load">▶ ' + esc(String(x.n)) + '</span>' : '';  // Q-027 part 1a: no "Already on the TriCaster"
    const playsTag = r => r.plays ? ' <span class="tag outline">' + esc((C.USUAL_PLAYS.find(p => p[0] === r.plays) || ['', ''])[1]) + '</span>' : '';
    const line = (r, i) => {
      const x = V.rows[i] || {}, nm = r.seg ? x.short : '';
      return '<tr class="ros-ed-row' + (x.roll ? ' roll' : '') + (m.green.indexOf(r) >= 0 ? ' assist-new' : '') + '" data-ed-row="' + esc(String(i)) + '" data-act="rosEdOpen" data-i="' + esc(String(i)) + '" tabindex="0" aria-expanded="false" aria-label="' + esc('Row ' + (i + 1) + ': ' + (r.seg || 'no segment yet') + '. Enter opens it.') + '">' +
        '<td class="ck">' + esc(r.clock) + '</td>' + (game ? '<td class="tt' + (x.auto ? ' auto' : '') + '"' + (x.auto ? ' title="Worked out from the kickoff"' : '') + '>' + esc(x.time || '') + '</td>' : '') +
        '<td class="sg">' + (nm ? esc(nm) : '<span class="muted">No segment yet</span>') + num(x, i) + playsTag(r) + (nm && nm !== r.seg ? '<span class="sr"> (' + esc(r.seg) + ')</span>' : '') + '</td>' +
        '<td class="da">' + esc(r.display) + '</td><td class="da">' + esc(r.audio) + '</td><td class="ln">' + esc(r.len) + '</td><td class="nt">' + esc(r.notes) + '</td></tr>';
    };
    const form = (r, i) => {
      const x = V.rows[i] || {}, auto = game && ev && !r.time ? C.rosClockTime(ev, r.section, r.clock) : '', sh = m.short && m.short.i === i ? m.short : null;
      const tools = ro ? '' : '<div class="row ros-ed-tools">' +
        (ai ? '<button class="btn sm" data-act="rosEdShort"' + (x.long && r.seg ? '' : ' hidden') + ' data-i="' + esc(String(i)) + '" data-fid="ed-short-' + esc(String(i)) + '"' + (sh && sh.busy ? ' disabled' : '') + ' title="Claude gives one shorter name for the printed page; you take it or not">' + (sh && sh.busy ? 'Asking Claude…' : 'Shorten…') + '</button>' : '') +
        '<button class="btn sm ghost" data-act="rosEdMove" data-i="' + esc(String(i)) + '" data-d="-1" data-fid="ed-up-' + esc(String(i)) + '"' + (i ? '' : ' disabled') + '>Move up</button>' +
        '<button class="btn sm ghost" data-act="rosEdMove" data-i="' + esc(String(i)) + '" data-d="1" data-fid="ed-down-' + esc(String(i)) + '"' + (i < m.rows.length - 1 ? '' : ' disabled') + '>Move down</button>' +
        '<button class="btn sm ghost" data-act="rosEdBelow" data-i="' + esc(String(i)) + '" data-fid="ed-below-' + esc(String(i)) + '">' + icon('plus', 'ico-sm') + 'Row below</button>' +
        '<button class="btn sm ghost" data-act="rosEdDel" data-i="' + esc(String(i)) + '" data-fid="ed-del-' + esc(String(i)) + '">' + icon('minus', 'ico-sm') + 'Remove</button>' +
        '</div>';
      // 5-second test round 1 (2656): the open row says which row it is, and Close row sits at its top (a phone kept it below the fold); Save is the window's.
      const head = '<div class="row ros-ed-form-h"><b>' + esc((r.seg ? 'Changing: ' + r.seg : 'New row') ) + '</b>' + num(x, i) + '<span class="grow"></span>' +
        '<span class="hint">' + (m.tab ? (r.seg ? 'Saved as you type' : 'Saved once it has a segment') : 'Kept when you press Save') + '</span><button class="btn sm" data-act="rosEdOpen" data-i="' + esc(String(i)) + '" data-fid="ed-done-' + esc(String(i)) + '">Close row</button></div>';
      const offer = sh && sh.name ? '<div class="note ros-ed-offer" data-ed-offer>Claude suggests <b>' + esc(sh.name) + '</b>' + (sh.note ? ' <span class="hint">' + esc(sh.note) + '</span>' : '') +
        ' <button class="btn sm primary" data-act="rosEdShortUse" data-fid="ed-short-use">Use it</button> <button class="btn sm" data-act="rosEdShortNo" data-fid="ed-short-no">Keep mine</button></div>' : '';
      return '<tr class="ros-ed-row is-open' + (x.roll ? ' roll' : '') + (fold ? ' ros-ed-fold' : '') + '" data-ed-row="' + esc(String(i)) + '" aria-expanded="true"><td colspan="' + ncol + '"><div class="ros-ed-form" role="group" aria-label="' + esc('Row ' + (i + 1)) + '">' +
        head + tools + offer + '<div class="ros-ed-boxes">' +
        box(i, 'seg', 'Segment', inp(i, 'seg', r.seg, 'Coin toss', 'Segment'), ROSED.segWords(r, x)) +
        box(i, 'section', 'Part', sel(i, 'section', secs, r.section, 'Part of the night')) + box(i, 'clock', 'Clock', inp(i, 'clock', r.clock, '38:00', 'Game clock'), 'game clock') +
        (game ? box(i, 'time', 'Time of day', inp(i, 'time', r.time, auto, 'Time of day (blank: from the kickoff)'), auto ? 'blank: from kickoff' : '') : '') +
        box(i, 'display', 'Display', sel(i, 'display', ROSED.DISPLAYS.map(d => [d, d || 'None']), r.display, 'Display')) + box(i, 'audio', 'Audio', inp(i, 'audio', r.audio, 'PA', 'Audio')) + box(i, 'len', 'Length', inp(i, 'len', r.len, '1:03', 'Length')) +
        box(i, 'plays', 'Game’s own video', sel(i, 'plays', C.USUAL_PLAYS.map(p => [p[0], p[0] ? p[1] : 'None']), r.plays, 'Plays the game’s own cheer, team or band video')) +
        (game ? box(i, 'media', 'File', ROSED.filePick(m, ev, r, i, inp)) : '') +
        box(i, 'notes', 'Cue', inp(i, 'notes', r.notes, 'Cam 5, on field', 'Cue')) + '</div></div></td></tr>';
    };
    const body = ROSED.parts(m).map(g => {
      const span = g.name === 'Pregame' && g.idx.length && /^\d{1,3}:\d{2}$/.test((m.rows[g.idx[0]] || {}).clock || '') ? m.rows[g.idx[0]].clock + ' to kickoff' : '';
      return '<tr class="ros-ed-sec" data-ed-sec="' + esc(g.name) + '"><td colspan="' + ncol + '">' + esc(g.name) + (span ? '<span class="sp">' + esc(span) + '</span>' : g.idx.length ? '' : '<span class="sp">Nothing scheduled</span>') + '</td></tr>' +
        g.idx.map(i => i === m.open ? form(m.rows[i], i) : line(m.rows[i], i)).join('') +
        (ro ? '' : '<tr class="ros-ed-add"><td colspan="' + ncol + '"><button class="linkish" data-act="rosEdAdd" data-sec="' + esc(g.name) + '" data-fid="ed-add-' + esc(g.name) + '">+ Add a row to ' + esc(g.name) + '</button></td></tr>');
    }).join('');
    const tip = game ? 'Click a row (or ↑ ↓ and Enter) to change it. A grey time is worked out from the kickoff; a yellow row plays a file (▶ its number).' :
      'Click a row (or ↑ ↓ and Enter) to change it. No times of day: each game works them out from its kickoff (38:00 before a 7:00 kickoff is 6:22 PM). Sponsor ads come from the ad slot template and Sponsors.';
    const cols = '<colgroup><col class="c-ck">' + (game ? '<col class="c-tt">' : '') + '<col class="c-sg"><col class="c-da"><col class="c-da"><col class="c-ln"><col></colgroup>';
    const page = m.preview ? '<div class="muted" style="font-size:13px">The page as it prints with these rows (not saved yet)' + (game ? '' : ', on a made-up 7:00 PM game') + '.</div><div class="ros-frame-wrap"><iframe class="ros-frame" title="Run of show preview" data-ros-frame></iframe></div>' :
      '<div class="muted" style="font-size:13px">' + esc(tip) + '</div>' +
      '<div class="scroll-x"><table class="ros-ed-page' + (game ? '' : ' tmpl') + '" data-ros-page>' + cols + '<thead><tr><th>Clock</th>' + (game ? '<th>Time</th>' : '') + '<th>Segment</th><th>Display</th><th>Audio</th><th>Length</th><th>Cue</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      (game && m.fromUsual ? '<div class="note" style="font-size:13px" data-ros-usual-note>' + (m.tab ? 'Your first change gives this game its own copy: it stops following ' + esc(m.fromUsual) + '’s run of show template. <b>More ▾ › Start over from the template</b> undoes it.' :
        'Saving gives this game its own copy: it stops following ' + esc(m.fromUsual) + '’s run of show template. <b>Start over from the template</b> undoes it.') + '</div>' : '');
    return { page, V, side: m.assist && !m.preview && ai && !ro };  // R-147 part 1 (2892): Ask Claude docked on the right
  },
  draw(focus, fold) {
    const m = App.tmp.rosEd; if (!m) return;
    const game = m.what === 'game', ro = App.readOnly(), dis = ro ? ' disabled' : '', ai = C.aiOptions(App.M.settings).on, T = ROSED.table(m, fold), page = T.page, V = T.V, side = T.side;
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(ROSED.title(m)) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b ' + (side ? 'ros-ed-split' : 'stack') + '" data-ros-ed="' + esc(m.what) + '">' + (side ? '<div class="stack ros-ed-main">' + page + '</div>' + ASSIST.panel(m) : page) + '</div>' +
      '<div class="modal-f"><span class="grow muted" style="font-size:13px" data-ed-foot>' + esc(C.rosEditFoot(V, !game)) + '</span>' +
      (ai && !ro && !side && !m.preview ? '<button class="btn" data-act="assistOpen" data-fid="ed-ask" title="Tell Claude in plain words what to change; each change is a card you Apply or Skip">Ask Claude</button>' : '') +
      '<button class="btn" data-act="rosEdPreview" data-fid="ed-preview">' + (m.preview ? 'Back to the rows' : 'Preview the PDF') + '</button>' +
      '<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="rosEdSave" data-fid="ed-save"' + dis + '>Save</button></div>', { wide: true, sticky: true });  // bug-check: Esc or a click outside asks before rows you changed are lost
    if (ROSED.sig(m) !== m.start) UI._typed = true;
    if (side) ASSIST.after(m);
    const fr = m.preview && $('#overlay [data-ros-frame]');
    if (fr) { fr.onload = () => { try { fr.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); UI.escSticky(); } }); } catch (e) { /* not reachable */ } }; fr.srcdoc = C.runOfShowHtml(V.D, LOGO.rosImgs(V.D), { preview: true }); }  // 2.112.2 (R-144): a preview keeps "(template slot)"
    const tb = $('#overlay [data-ros-page]'); if (tb) tb.addEventListener('keydown', ROSED.key);
    if (focus) { const el = $('#overlay ' + focus); if (el) el.focus(); }
  },
  /** 2.109.0 (R-124 part 2, 2672): a game row's File is a pick of the game's videos and graphics ("By the row's name" first, "Type a name…" kept), with
   * Remember for every game (on) under a file you picked: Save then also puts a Video alias on the list (one file per row, it asks before replacing). */
  filePick(m, ev, r, i, inp) {
    const files = ev ? C.aliasGameFiles(App.M, ev) : [], cur = String(r.media || ''), isFile = files.some(f => f.name === cur), ro = App.readOnly();
    if (m.typeRow === r || (cur && !isFile && !files.length)) return inp(i, 'media', cur, r.plays ? 'the game’s own file' : '', 'File to play (its name)');
    const o = [['', r.plays ? 'The game’s own video' : 'By the row’s name']].concat(files.map(f => [f.name, f.name]));
    if (cur && !isFile) o.push([cur, cur + ' (typed)']);
    o.push(['\u0001type', 'Type a name…']);
    const picked = isFile && (m.tab ? ROSTAB.picked(m, r) : m.picked && m.picked.indexOf(r) >= 0), rem = m.tab ? ROSTAB.remembered(r) : !m.forget || m.forget.indexOf(r) < 0;  // R-178 part 1: on the tab, what Video aliases holds
    return '<select class="sel sm" data-ed="media" data-i="' + esc(String(i)) + '" data-change="rosEdBox" aria-label="File to play" data-fid="ed-media-' + esc(String(i)) + '"' + (ro ? ' disabled' : '') + '>' + o.map(x => opt(x[0], x[1], cur)).join('') + '</select>' +
      (picked && r.seg ? '<label class="check ros-ed-rem" title="' + esc('Every game plays a file with “' + C.aliasWordsFor(cur) + '” on ' + r.seg + ' (Video aliases)') + '"><input type="checkbox" data-change="rosEdRemember" data-i="' + esc(String(i)) + '" data-fid="ed-rem-' + esc(String(i)) + '"' + (rem ? ' checked' : '') + (ro ? ' disabled' : '') + '>Remember for every game</label>' : '');
  },
  /** ↑ ↓ move between the rows, Home and End to the first and last; Enter or Space opens the row you're on (at once: no fold by key). */
  key(e) {
    const t = e.target; if (!t || !t.matches || !t.matches('tr[data-ed-row]')) return;
    const tb = t.closest('[data-ros-page]'), rows = tb ? Array.from(tb.querySelectorAll('tr[data-ed-row]')) : [], k = rows.indexOf(t);
    if (/^(ArrowUp|ArrowDown|Home|End)$/.test(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)));
      const to = rows[j]; if (to) { (to.matches('[tabindex]') ? to : to.querySelector('input, select') || to).focus(); to.scrollIntoView({ block: 'nearest' }); }
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.shiftKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); ROSED.toggle(+t.dataset.edRow, false); }
  },
  /** Opens row i (or closes it when it's the open one). fold: opened by a click (it folds open; by key it is just there). */
  toggle(i, fold) {
    const m = ROSED.cur(); if (!m) return;
    ROSED.read(m);
    const closing = m.open === i, target = m.rows[i]; if (!target) return;
    m.open = closing ? -1 : i; m.short = null; ROSED.order(m);
    if (closing) { ROSED.done(m, '[data-ed-row="' + H.css(String(m.rows.indexOf(target))) + '"]'); return; }
    ROSED.done(m, ROSED.fid('ed-seg-' + m.open), fold);
  },
  /** R-178 part 1 (3842): the editor being worked in: Edit rows' window (a school's template), else the event page's Run of show tab. */
  cur() { return App.tmp.rosEd && $('#overlay [data-ros-ed]') ? App.tmp.rosEd : ROSTAB.cur(); },
  /** Where the editor's boxes are: the window, or the tab. */
  sc(m) { return m && m.tab ? '[data-ros-tab] ' : '#overlay '; },
  /** After a change: the window draws itself again; the tab saves the rows at once (Autosave, 3843) and the page redraws. */
  done(m, focus, fold, label) { if (m && m.tab) ROSTAB.save(m, focus, label); else ROSED.draw(focus, fold); },
  /** The open row's boxes into App.tmp.rosEd.rows (before a redraw or Save). */
  read(m) {
    m = m || ROSED.cur(); if (!m) return;
    $$(ROSED.sc(m) + '[data-ed]').forEach(el => { const r = m.rows[+el.dataset.i]; if (r) r[el.dataset.ed] = el.value; });
  },
  fid(name) { return '[data-fid="' + H.css(name) + '"]'; },
  /** What the Segment box says under its label: how the name prints, or that it's long for the page. */
  segWords(r, x) { return x.long ? 'long for the page' : r.seg && x.short !== r.seg ? 'prints “' + x.short + '”' : ''; },
  /** After the name changed: its words and Shorten… again, in place. */
  segHint(i) {
    const m = ROSED.cur(), r = m && m.rows[i]; if (!r) return;
    const x = { short: C.rosShortName(r.seg), long: C.rosShortName(r.seg).length > C.ROS_LONG }, h = $(ROSED.sc(m) + '[data-ed-hint="seg"]'), b = $(ROSED.sc(m) + '[data-act="rosEdShort"]');
    if (h) h.textContent = ROSED.segWords(r, x);
    if (b) b.hidden = !(x.long && r.seg);
  },
  /** The foot's words again after a box changed (nothing else redraws, so the cursor stays where it is). */
  foot() {
    const m = ROSED.cur(), f = m && $(ROSED.sc(m) + '[data-ed-foot]'); if (!m || !f) return;
    f.textContent = C.rosEditFoot(ROSED.view(m), m.what !== 'game');
  }
};

/* R-178 part 1 (decisions 3841–3846, 3849–3852, 3854–3855): the event page's Run of show tab. Edit rows is the tab itself: the same rows
 * table as the window (ROSED.table), saved as you type (Autosave; Undo in the top bar takes a change back), no Save or Cancel. The rows always
 * come from the Sheet (the game's own rundown, else its school's template); the tab keeps only what is open, by what the row holds, and a new
 * row not saved yet (it has no segment). The top line: the version and its checks, Claude ▾, More ▾ and Print preview (the one filled
 * button). The rundown versions the app keeps are Stored copies at the bottom, folded. Once a version's PDF is saved, the next change
 * starts the next version, so Files keeps the PDF you handed out. */
const ROSTAB = {
  sig(r) { return JSON.stringify(C.rosEditRow(r || {})); },
  /** The tab's editor for the event page on screen, its rows fresh from the Sheet (null when no Run of show tab is up). */
  cur() { const t = $('[data-ros-tab]'), ev = t && App.M.eventByKey[t.dataset.rosTab]; return ev ? ROSTAB.state(ev) : null; },
  state(ev) {
    let m = App.tmp.rosTab;
    if (!m || m.event !== ev.key) m = App.tmp.rosTab = { what: 'game', tab: true, event: ev.key, openSig: '', pend: null, shortS: null, typeSig: '', pickedK: [], greenS: [] };
    const R = C.eventRundown(App.M, ev), U = R ? null : C.usualRundown(App.M, ev);
    m.fromUsual = U ? U.school : ''; m.rows = ASSISTF.rows(ev); m.open = -1; m.short = null; m.preview = false; m.assist = false;
    if (m.pend) { const at = m.pend.after ? m.rows.findIndex(r => ROSTAB.sig(r) === m.pend.after) : -1; m.rows.splice(at + 1, 0, m.pend.row); ROSED.order(m); }
    const find = s => s === '\u0001pend' ? m.rows.indexOf(m.pend && m.pend.row) : s ? m.rows.findIndex(r => ROSTAB.sig(r) === s) : -1;
    m.open = find(m.openSig);
    if (m.open >= 0 && m.openN && m.openSig !== '\u0001pend') { let n = m.openN; for (let i = m.open + 1; i < m.rows.length && n; i++) if (ROSTAB.sig(m.rows[i]) === m.openSig) { m.open = i; n--; } }
    if (m.shortS) { const i = find(m.shortS.sig); m.short = i >= 0 ? Object.assign({}, m.shortS, { i }) : null; }
    m.typeRow = m.typeSig ? m.rows[find(m.typeSig)] || null : null;
    m.green = m.rows.filter(r => m.greenS.indexOf(ROSTAB.sig(r)) >= 0);
    return m;
  },
  /** What the tab keeps between redraws, by what each row holds (the rows themselves are drawn again from the Sheet). */
  keep(m) {
    const open = m.rows[m.open];
    m.pend = open && !String(open.seg || '').trim() ? { row: open, after: ROSTAB.sig(m.rows.slice(0, m.open).filter(r => String(r.seg || '').trim()).pop()) } : null;
    if (m.pend && m.open > 0 && !String(m.rows[m.open - 1].seg || '').trim()) m.pend.after = '';
    m.openSig = !open ? '' : m.pend ? '\u0001pend' : ROSTAB.sig(open);
    m.openN = open && !m.pend ? m.rows.slice(0, m.open).filter(r => ROSTAB.sig(r) === m.openSig).length : 0;  // bug-check: two rows alike, the second stays open
    m.shortS = m.short && m.rows[m.short.i] ? Object.assign({}, m.short, { sig: ROSTAB.sig(m.rows[m.short.i]) }) : null;
    m.typeSig = m.typeRow && m.rows.indexOf(m.typeRow) >= 0 ? ROSTAB.sig(m.typeRow) : '';
    m.greenS = (m.green || []).filter(r => m.rows.indexOf(r) >= 0).map(ROSTAB.sig);
  },
  /** Autosave (3843): the rows as they are now become the game's run of show, as one Undo step. The first change to a game following its
   * template gives it its own copy; a change after this version's PDF was saved starts the next version (3854). more(tx): one more change in
   * the same step. Then the page redraws and the cursor goes to focus (or stays where Tab took it). */
  save(m, focus, label, more) {
    const ev = App.M.eventByKey[m.event]; if (!ev) return;
    ROSTAB.keep(m);
    const rows = m.rows.map(C.rosEditRow).filter(r => r.seg), was = ASSISTF.rows(ev).map(C.rosEditRow).filter(r => r.seg);
    const changed = JSON.stringify(rows) !== JSON.stringify(was);
    if (changed && !rows.length) { UI.toast('A run of show needs at least one row with a segment.', 'err'); UI.render(); return; }
    if (changed || more) {
      const R = C.eventRundown(App.M, ev), what = label || 'Edit the run of show: ' + ev.name;
      if (changed && R && C.rosPdfMadeFor(App.M, ev, 'v' + R.version)) {
        const v = R.version + 1, row = C.eventFileRow({ key: H.newKey('Event Files'), year: ev.row['School Year'] || App.M.year, event: ev.key, kind: 'Rundown', name: 'Rundown v' + v, link: '', driveId: '', now: App.now() });
        row.Version = v; row.Data = C.rundownData({ rows: rows, info: String((R.rd && R.rd.info) || ''), problems: [] }); row['Checks Cleared'] = String(R.row['Checks Cleared'] || '');
        row.Notes = String(R.row.Notes || '').indexOf(C.USUAL_COPY_NOTE) === 0 ? String(R.row.Notes) : '';
        Store.commit(what, tx => { tx.put('Event Files', row); if (more) more(tx); });
        UI.toast('Started v' + v + ': v' + R.version + '’s PDF stays in Files as you handed it out.', '', 8000);
      } else Act._rosOwn(ev, rows, null, what, more, { quiet: true });
    } else UI.render();
    if (focus) setTimeout(() => { const el = $('[data-ros-tab] ' + focus); if (el) el.focus({ preventScroll: true }); }, 0);
  },
  /** A file picked on a row (2672): saved with the row; with Remember for every game (on, as in the window) its Video alias comes in the same step. */
  async pick(m, r, focus) {
    const ev = App.M.eventByKey[m.event], names = ev ? C.aliasGameFiles(App.M, ev).map(f => f.name) : [];
    m.pickedK = (m.pickedK || []).filter(k => k.indexOf(r.seg + '\u0001') !== 0); if (r.media) m.pickedK.push(r.seg + '\u0001' + r.media);
    let more = null;
    if (r.media && r.seg && names.indexOf(r.media) >= 0) {
      const put = C.aliasPut(C.videoNames(App.M.settings), { words: C.aliasWordsFor(r.media), row: r.seg });
      const ok = put.list.length <= C.VIDEO_ALIAS_MAX && (!put.replaced || await UI.confirm(r.seg + ' plays ' + put.replaced.words, 'One file per row. Play ' + C.aliasWordsFor(r.media) + ' there instead on every game? ' + put.replaced.words + ' comes off Video aliases.', 'Play it on every game'));
      if (put.list.length > C.VIDEO_ALIAS_MAX) UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names: ' + r.seg + ' plays its file on this game only.', 'err', 8000);
      if (ok) more = ROSTAB.vnTx(put.list);
    }
    ROSTAB.save(m, focus, 'Run of show: ' + (r.seg || 'a row') + ' plays ' + (r.media || 'its own file'), more);
  },
  /** Is this row's file on Video aliases for this row (Remember for every game, ticked)? */
  remembered(r) { const w = C.importText(C.aliasWordsFor(r.media)).trim(), k = C.aliasRowKey(r.seg); return C.videoNames(App.M.settings).some(x => x.row && C.aliasRowKey(x.row) === k && C.importText(x.words).trim() === w); },
  picked(m, r) { return (m.pickedK || []).indexOf(r.seg + '\u0001' + r.media) >= 0; },
  /** Remember for every game, ticked or unticked on the tab: Video aliases changes at once (Undo takes it back). */
  remember(m, r, on) {
    const list = C.videoNames(App.M.settings), w = C.importText(C.aliasWordsFor(r.media)).trim(), k = C.aliasRowKey(r.seg);
    const next = on ? C.aliasPut(list, { words: C.aliasWordsFor(r.media), row: r.seg }).list : list.filter(x => !(x.row && C.aliasRowKey(x.row) === k && C.importText(x.words).trim() === w));
    if (next.length > C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names.', 'err'); UI.render(); return; }
    Act._vnSave(next, (on ? C.aliasWordsFor(r.media) + ' plays on ' + r.seg : C.aliasWordsFor(r.media) + ' no longer on ' + r.seg) + ' (Run of show)') || UI.render();
  },
  /** Video aliases as one step of a commit (Act._vnSave's write). */
  vnTx(list) {
    return tx => {
      const k = C.VIDEO_NAMES_KEY, v = C.videoNamesValue(list);
      if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: 'Settings › Crews › Run of show › Video aliases (JSON)' });
    };
  },
  /** The tab: its top line, the rows (or what to do when there are none yet), and Stored copies. */
  panel(ev) {
    const M = App.M, ro = App.readOnly(), R = C.gameRundown(M, ev), media = C.mediaFiles(M, ev).length, school = C.usualRosSchool(M, ev), ai = C.aiOptions(M.settings).on;
    const D = R || media ? C.runOfShow(M, ev, { now: App.now() }) : null, open = R ? D.checks.length : 0, slots = !R && D && D.sections.some(s => s.rows.length);
    const chip = R ? '<span class="tag outline" data-ros-ver' + (R.usual ? ' title="' + esc(R.school + '’s run of show template, with this game’s kickoff times, files and crew. Your first change gives the game its own copy.') + '"' : '') + '>' + esc(D.version) + '</span>' +
      (open ? '<button class="tag warn" data-act="rosChecks" data-event="' + esc(ev.key) + '" data-fid="ros-checks" title="Places where the school’s sheet and script disagree, or a file is missing. The run of show says DRAFT until you clear them.">Draft · ' + plural(open, 'check') + '</button>' :
        D.allChecks.length ? '<button class="tag ok" data-act="rosChecks" data-event="' + esc(ev.key) + '" data-fid="ros-checks" title="Every check is cleared. Click to see them again or untick one.">Final</button>' : '<span class="tag ok">Final</span>') : '';
    const claude = ai && !ro ?'<button class="btn sm" data-act="rosClaudeMenu" data-event="' + esc(ev.key) + '" data-fid="ros-claude" aria-haspopup="menu" title="Ask Claude, and Claude’s rundown tools">Claude ▾</button>' : '';
    const more = ROSTAB.moreItems(ev).length ? '<button class="btn sm" data-act="rosMoreMenu" data-event="' + esc(ev.key) + '" data-fid="ros-more" aria-haspopup="menu" title="Check the script’s times, the PDF without printing, ad copy, a rundown file">More ▾</button>' : '';
    const prev = R || slots ? '<button class="btn sm primary" data-act="rosPreview" data-event="' + esc(ev.key) + '" data-fid="ros-preview"' + (R ? ' title="The page as it prints; Print there also saves it in Files"' : ' title="No rundown yet: it shows the media in their template slots (Settings › Crews › Events › Run of show › Ad slot template)"') + '>Print preview</button>' : '';
    const head = '<div class="panel-h ros-tab-h"><span class="lbl">Run of show</span>' + chip + '<span class="grow"></span>' + claude + more + prev + '</div>';
    let rows = '';
    if (R) {  // its own rundown, or its school's template (a school with no template yet says where to make it)
      const m = ROSTAB.state(ev), T = ROSED.table(m, false);
      rows = T.page + '<div class="muted ds-2" data-ed-foot>' + esc(C.rosEditFoot(T.V, false)) + '</div>';
      setTimeout(() => { const tb = $('[data-ros-tab] [data-ros-page]'); if (tb && !tb._rosKey) { tb._rosKey = true; tb.addEventListener('keydown', ROSED.key); } }, 0);
    } else rows = '<div class="muted" data-ros-none>' + esc(FILES.rosNone(ev, R, school, ro)) + '</div>';
    return '<section class="panel" data-ros-tab="' + esc(ev.key) + '" data-ros="' + esc(ev.key) + '">' + head + '<div class="panel-b stack" style="gap:8px">' + rows + ROSTAB.stored(ev, ro) +
      '<input type="file" hidden data-change="efRundownFile" data-fid="ef-rundown-file" accept=".csv,.txt,text/csv,text/plain"></div></section>';
  },
  /** More ▾ (3846, 3849, 3855): the tools that don't use Claude. */
  moreItems(ev) {
    const M = App.M, ro = App.readOnly(), R = C.gameRundown(M, ev), school = C.usualRosSchool(M, ev), own = R && !R.usual ? R : null, scripts = C.rosScriptTimes(M, ev), ads = C.adCopyItems(M, ev), out = [];
    const made = FILES.list(ev).filter(f => f.made && f.kind === 'Run of show');
    if (R && scripts.scripts && !ro) out.push(['rosScriptTimes', 'ros-script-times', 'Check the script’s times', 'The app reads the script (no AI) and checks each time it gives against the run of show' + (scripts.checked ? '. Last read ' + C.fmtDate(scripts.checked.slice(0, 10)) + ' ' + C.fmtTime(scripts.checked.slice(11, 16)) : '')]);
    if (!ro && own && C.rundownFromUsual(own) && C.usualRundown(M, ev) && (M.db['Event Files'] || []).every(r => String(r['Event Key']) !== ev.key || C.fileKind(r.Kind) !== 'Rundown' || String(r.Notes || '').indexOf(C.USUAL_COPY_NOTE) === 0))
      out.push(['rosStartOver', 'ros-start-over', 'Start over from the template…', 'Take this game’s own copy off: it follows ' + school + '’s run of show template again']);
    if (R && !ro) { const D = C.runOfShow(M, ev, { now: App.now() }); out.push(['rosMake', 'ros-make', 'Save the PDF without printing', FILES.makeLabel(made, D) + ': saves the run of show' + (ads.length ? ' and the ad copy' : '') + ' as a PDF in Files. The app also makes it each morning for the next game.']); }
    if (ads.length) out.push(['adPrintAll', 'ros-adcopy', 'Print ad copy', 'Every ad read for this game, one per page, in play order']);
    if (!ro) out.push(['efRundown', 'ef-rundown', 'Import a rundown file (CSV)… (older way)', 'The file the PiRaiders run of show skill writes from the event’s script']);
    return out;
  },
  /** Claude ▾ (3846): everything here costs a Claude call. */
  claudeItems(ev) {
    const out = [], on = ASSISTF.on(ev.key);
    out.push([on ? 'assistFClose' : 'assistFOpen', 'ros-ask', on ? 'Close Ask Claude' : 'Ask Claude', 'Claude beside this tab: ask what the game still needs, or what to change; each change is a card you press']);
    if (App.tmp.aiRdBusy) out.push(['', 'ef-ai-rundown', 'Claude is reading…', 'Claude is reading the files for ' + App.tmp.aiRdBusy]);
    else if (FILES.aiAdjust(ev)) out.push(['aiRdPick', 'ef-ai-rundown', 'Adjust with Claude…', 'Claude reads the script against this game’s run of show and writes each change as a check. You check it before it’s added.']);
    else out.push(['aiRdPick', 'ef-ai-rundown', 'Make rundown with AI…', 'Claude reads the files on this event (the script, a packet or a timeline) and writes the rundown. You check it before it’s added.']);
    return out;
  },
  popMenu(el, which) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const items = which === 'claude' ? ROSTAB.claudeItems(ev) : ROSTAB.moreItems(ev);
    UI.pop(el, '<div role="menu" data-ros-menu="' + esc(which) + '">' + items.map(x => '<button role="menuitem" data-act="rosMenuGo" data-go="' + esc(x[0]) + '" data-event="' + esc(ev.key) + '" data-fid="' + esc(x[1]) + '" title="' + esc(x[3]) + '"' + (x[0] ? '' : ' disabled') + '>' + esc(x[2]) + '</button>').join('') + '</div>');
    const b = $('#pop [role="menuitem"]:not([disabled])'); if (b) b.focus();
  },
  /** Stored copies (3850): every rundown version the app keeps, folded at the bottom; Restore makes one the run of show again. */
  stored(ev, ro) {
    const rows = (App.M.db['Event Files'] || []).filter(r => String(r['Event Key']) === ev.key && C.fileKind(r.Kind) === 'Rundown').sort((a, b) => (Number(b.Version) || 1) - (Number(a.Version) || 1));
    if (!rows.length) return '';
    const R = C.eventRundown(App.M, ev), cur = R ? String(R.row['File Key']) : '';
    const line = r => '<div class="drop-line ds-2" data-stored="' + esc(r['File Key']) + '"><span class="tag outline">v' + esc(String(Number(r.Version) || 1)) + '</span><span class="grow">' + esc([r.Name, String(r['Added At'] || '').slice(0, 10) ? 'kept ' + C.fmtDate(String(r['Added At']).slice(0, 10)) : ''].filter(Boolean).join(' · ')) +
      (String(r['File Key']) === cur ? ' <span class="tag ok">In use</span>' : '') + '</span><span class="row" style="gap:8px">' +
      (r['Drive ID'] || r.Link ? FILES.open(C.eventFiles(App.M, ev).find(f => f.key === String(r['File Key'])) || { key: r['File Key'], kind: 'Rundown', name: r.Name, url: r.Link }, 'btn xs ghost') : '') +
      (ro || String(r['File Key']) === cur ? '' : '<button class="btn xs ghost" data-act="rosRestore" data-key="' + esc(r['File Key']) + '" data-fid="ros-restore-' + esc(r['File Key']) + '" title="Its rows become the run of show again, as the next version. Undo takes it back.">Restore</button>') + '</span></div>';
    return '<details class="ros-stored" data-ros-stored' + (App.tmp.rosStoredOpen === ev.key ? ' open' : '') + '><summary data-act="rosStoredToggle" data-event="' + esc(ev.key) + '" data-fid="ros-stored">Stored copies <span class="muted">' + rows.length + '</span></summary>' +
      '<div class="muted ds-2">The rundown versions the app keeps (the rows, from a file you imported, Claude or your changes). The run of show PDFs are in Files.</div>' + rows.map(line).join('') + '</details>';
  }
};

Object.assign(Views.setup, {
  /** 2.73.0 (R-92, 1948): Crews › Setup › Events › Run of show. */
  ros() {
    const M = App.M, ro = App.readOnly();
    const card = school => {
      const rows = C.usualRos(M.settings, school), from = C.usualRosFrom(M, school);
      const list = rows.length ? '<ol class="ros-usual" style="margin:0;padding-left:24px;font-size:13px">' + rows.slice(0, 40).map(r => '<li><span class="muted">' + esc([r.section === 'Pregame' ? r.clock : r.section, r.section === 'Pregame' ? '' : r.clock].filter(Boolean).join(' ')) + '</span> ' + esc(r.seg) +
        (r.plays ? ' <span class="tag outline">' + esc((C.USUAL_PLAYS.find(p => p[0] === r.plays) || ['', ''])[1]) + '</span>' : '') + '</li>').join('') + '</ol>' : '<div class="muted">None yet. ' + (from.games ? 'Make it from your ' + plural(from.games, 'home game') + ' with a run of show, or type the rows.' : 'No ' + esc(school) + ' home game has its own run of show yet (the one-time AV import puts one on each). You can type the rows.') + '</div>';
      return '<div class="panel" data-ros-usual="' + esc(school) + '" style="padding:12px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><b>' + esc(school) + '</b>' +
        (rows.length ? '<span class="muted">' + plural(rows.length, 'row') + '</span>' : '') + '<span class="grow"></span>' +
        (ro ? '' : '<button class="btn sm" data-act="usualFrom" data-school="' + esc(school) + '" data-fid="ros-from-' + esc(school) + '"' + (from.games ? '' : ' disabled title="No ' + esc(school) + ' home game has its own run of show yet"') + '>Make from this year’s games…</button>') +
        '<button class="btn sm' + (rows.length ? '' : ' primary') + '" data-act="usualEdit" data-school="' + esc(school) + '" data-fid="ros-edit-' + esc(school) + '">' + (ro ? 'Look at the rows' : 'Edit rows…') + '</button></div>' + list + '</div>';
    };
    return '<section class="panel" data-ros-section data-find="Run of show templates" data-find-hint="What happens at every home football game, by school (was Usual run of show)"><div class="panel-h"><span class="lbl">Run of show templates</span><span class="muted" style="font-size:13px">What happens at every home football game, by school</span></div>' +
      '<div class="panel-b stack" style="gap:12px">' + C.usualRosSchools(M).map(card).join('') +
      '<div class="note" style="font-size:13px">A home football game with no run of show of its own follows its school’s (a crosstown game: the home school’s), as version <b>Template</b>, with every pregame time worked out from its kickoff. <b>Edit rows</b> on a game gives it its own copy. The script’s extras come from Edit rows or <b>Adjust with Claude…</b> on the game’s Files (<b>Make rundown with AI…</b> on a game with no run of show yet).</div></div></section>' +
      Views.setup.rosPrint() + SPON.usual() + SPON.videoNames();
  },
  /** 2.81.0 (R-112, your Change on 1966): the run of show by email on game day, and the Print To-do. */
  rosPrint() {
    const M = App.M, ro = App.readOnly(), on = C.rosEmailOn(M.settings);
    return '<section class="panel" data-ros-print data-find="Email me the run of show on game day" data-find-hint="The run of show PDF to print, by email the morning of the game; Print the run of show on the To-do"><div class="panel-h"><span class="lbl">On game day</span><span class="muted" style="font-size:13px">The run of show to print</span></div>' +
      '<div class="panel-b stack" style="gap:8px"><label class="check"><input type="checkbox" data-change="settingBool" data-k="' + esc(C.ROS_EMAIL_KEY) + '" data-fid="ros-email"' + (on ? ' checked' : '') + (ro ? ' disabled' : '') + '>Email me the run of show on game day</label>' +
      '<div class="note" style="font-size:13px">From 6 AM on the day of a game or event with a run of show, the newest PDF the app made comes to your email (the weekly email’s addresses), ready to print; a newer version later that day comes too. Home’s To-do has <b>Print the run of show</b> with the PDF either way. PiRaiders › Next game holds only media and ad copy.</div>' +
      // R-148: page 1 is the event and the crew; the rundown starts on page 2 (on unless unticked)
      '<label class="check" data-find="Front page with the event and crew" data-find-hint="Page 1 of the run of show: the game, the schools and who is on which position"><input type="checkbox" data-change="settingBool" data-k="' + esc(C.ROS_FRONT_KEY) + '" data-fid="ros-front"' + (C.rosFrontOn(M.settings) ? ' checked' : '') + (ro ? ' disabled' : '') + '>Front page with the event and crew <span class="muted" style="font-weight:400">Page 1 of every copy you print; the rundown starts on page 2</span></label>' +
      // 2.105.0 (R-123 part 1, 2619): the crew on the printed page: Off (the usual), on a page of its own, or the strip at the top as before.
      '<label class="field" style="max-width:340px" data-find="Crew on the run of show">Crew on the run of show <span class="hint">A cue that names a camera still shows who’s on it</span><select class="inp" data-change="setting" data-k="' + esc(C.ROS_CREW_KEY) + '" data-fid="ros-crew"' + (ro ? ' disabled' : '') + '>' +
        C.ROS_CREW_MODES.map(v => '<option value="' + esc(v) + '"' + (C.rosCrewMode(M.settings) === v ? ' selected' : '') + '>' + esc({ Off: 'Off', 'Own page': 'On a page of its own', Top: 'At the top' }[v]) + '</option>').join('') + '</select></label>' +
      '</div></section>';
  }
});

Object.assign(Act, {
  usualEdit(el) { const s = el.dataset.school; ROSED.open({ what: 'usual', school: s, rows: C.usualRos(App.M.settings, s) }); },
  /** Make from this year's games… (1950): a check screen; the rows in at least half the games start ticked. */
  usualFrom(el) {
    const s = el.dataset.school, f = C.usualRosFrom(App.M, s); if (!f.games) { UI.toast('No ' + s + ' home game has its own run of show yet.', 'err'); return; }
    App.tmp.usualFrom = { school: s, rows: f.rows };
    const had = C.usualRos(App.M.settings, s).length;
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(s) + '’s run of show template from ' + plural(f.games, 'game') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-usual-from><div class="muted" style="font-size:13px">Ticked: in at least half of ' + esc(s) + '’s home games with a run of show. Sponsor ads and promos are left out (the ad slot template and Sponsors place them). Untick what isn’t in every game; tick what is.</div>' +
      f.rows.map((x, i) => '<label class="check" style="align-items:flex-start"><input type="checkbox" data-uf="' + esc(String(i)) + '"' + (x.keep ? ' checked' : '') + '><span><span class="muted">' + esc(x.row.section === 'Pregame' ? x.row.clock : x.row.section) + '</span> ' + esc(x.row.seg) +
        (x.row.plays ? ' <span class="tag outline">' + esc((C.USUAL_PLAYS.find(p => p[0] === x.row.plays) || ['', ''])[1]) + '</span>' : '') + ' <span class="hint">in ' + x.n + ' of ' + f.games + '</span></span></label>').join('') +
      (had ? '<div class="note" style="font-size:13px">This replaces the ' + plural(had, 'row') + ' ' + esc(s) + ' has now (Undo brings them back).</div>' : '') + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="usualFromGo" data-fid="uf-go">Save</button></div>', { wide: true });
  },
  usualFromGo() {
    const m = App.tmp.usualFrom; if (!m) return;
    const rows = $$('#overlay [data-uf]').filter(x => x.checked).map(x => m.rows[+x.dataset.uf].row);
    if (!rows.length) { UI.toast('Tick at least one row.', 'err'); return; }
    App.tmp.usualFrom = null; UI.closeModal();
    Act._usualSave(m.school, rows, m.school + '’s run of show template from this year’s games');
  },
  _usualSave(school, rows, label) {
    const k = C.USUAL_ROS_PREFIX + school, v = C.usualRosValue(rows), row = Store.get('Settings', k);
    if (String(row ? row.Value || '' : '') === v) { UI.render(); return; }
    Store.commit(label, tx => row ? tx.patch('Settings', k, { Value: v }) : tx.put('Settings', { Setting: k, Value: v, Notes: 'Settings › Crews › Events › Run of show: ' + school + '’s run of show template (JSON rows)' }));
    UI.toast(plural(C.usualRos(App.M.settings, school).length, 'row') + ' in ' + school + '’s run of show template. Save to keep it.');
  },
  /* 2.107.0 (R-123 part 3): the editor laid out like the page. A row opened by a click folds open (DESIGN.md › 9: --dur-2); by key it is just there. */
  rosEdOpen(el, e) { ROSED.toggle(+el.dataset.i, !!(e && typeof e === 'object' && e.detail > 0 && el.matches('tr'))); },
  rosEdBox(el) {
    const m = ROSED.cur(); if (!m) return;
    if (el.dataset.ed === 'section') { ROSED.read(m); const at = m.rows[+el.dataset.i]; ROSED.order(m); ROSED.done(m, ROSED.fid('ed-section-' + m.rows.indexOf(at)), false, 'Run of show: ' + (at && at.seg || 'a row') + ' moved to ' + (at && at.section)); return; }  // a new part moves the row to it
    if (el.dataset.ed === 'media' && el.tagName === 'SELECT') {  // 2.109.0 (R-124 part 2): the File pick
      const r = m.rows[+el.dataset.i]; if (!r) return;
      if (el.value === '\u0001type') { const keep = r.media; ROSED.read(m); r.media = keep; m.typeRow = r; ROSED.done(m, ROSED.fid('ed-media-' + el.dataset.i)); return; }  // bug-check: the row's other boxes kept
      ROSED.read(m); m.picked = (m.picked || []).filter(x => x !== r); if (r.media) { m.picked.push(r); r.plays = ''; }  // bug-check: a picked file plays (a Game's own video would put its own file over it, 2668)
      if (m.tab) { ROSTAB.pick(m, r, ROSED.fid('ed-media-' + el.dataset.i)); return; }  // R-178 part 1: the row and (Remember for every game) its alias in one save
      ROSED.draw(ROSED.fid('ed-media-' + el.dataset.i)); return;
    }
    ROSED.read(m);
    if (m.tab) { if (el.dataset.ed === 'media') m.typeRow = null; ROSTAB.save(m, null); return; }  // R-178 part 1 (3843): saved as you type; the cursor stays where Tab took it (a typed File shows in the pick again)
    ROSED.foot();
    if (el.dataset.ed === 'seg') ROSED.segHint(+el.dataset.i);  // in place: the cursor has already moved to the next box
  },
  /** Move up and Move down go one row up or down the page; at the top or bottom of a part the row moves into the part above or below. */
  rosEdMove(el) {
    const m = ROSED.cur(); ROSED.read(m); const i = +el.dataset.i, j = i + (+el.dataset.d); if (!m || j < 0 || j >= m.rows.length) return;
    const x = m.rows[i], y = m.rows[j];
    if (x.section === y.section) { m.rows[i] = y; m.rows[j] = x; } else x.section = y.section;
    m.open = m.rows.indexOf(x); ROSED.order(m);
    ROSED.done(m, ROSED.fid('ed-' + (+el.dataset.d < 0 ? 'up' : 'down') + '-' + m.open), false, 'Run of show: moved ' + (x.seg || 'a row') + (+el.dataset.d < 0 ? ' up' : ' down'));
  },
  rosEdDel(el) {
    const m = ROSED.cur(); if (!m) return; ROSED.read(m); const i = +el.dataset.i, gone = m.rows[i]; m.rows.splice(i, 1); m.open = -1; m.short = null;
    if (m.tab && m.pend && m.pend.row === gone) m.pend = null;  // a new row not saved yet: nothing to take out of the Sheet
    ROSED.done(m, m.rows.length ? '[data-ed-row="' + H.css(String(Math.min(i, m.rows.length - 1))) + '"]' : '[data-act="rosEdAdd"]', false, 'Run of show: removed ' + (gone && gone.seg || 'a row'));
  },
  /** + Add a row to <part> (a new row at the end of that part, open), or Row below (right after the open row, in its part). */
  rosEdAdd(el) {
    const m = ROSED.cur(); if (!m) return; ROSED.read(m); if (m.rows.length >= 120) { UI.toast('A run of show holds 120 rows.', 'err'); return; }
    const last = m.rows[m.rows.length - 1], row = C.rosEditRow({ section: (el && el.dataset && el.dataset.sec) || (last ? last.section : 'Pregame') });
    m.rows.push(row); m.open = m.rows.length - 1; m.short = null; ROSED.order(m);
    ROSED.done(m, ROSED.fid('ed-seg-' + m.open));
  },
  rosEdBelow(el) {
    const m = ROSED.cur(); if (!m) return; ROSED.read(m); if (m.rows.length >= 120) { UI.toast('A run of show holds 120 rows.', 'err'); return; }
    const i = +el.dataset.i, at = m.rows[i]; if (!at) return;
    m.rows.splice(i + 1, 0, C.rosEditRow({ section: at.section })); m.open = i + 1; m.short = null;
    ROSED.done(m, ROSED.fid('ed-seg-' + m.open));
  },
  /** Preview the PDF: the rows as the page prints them, before Save; Back to the rows returns. */
  rosEdPreview() { const m = App.tmp.rosEd; if (!m) return; ROSED.read(); m.preview = !m.preview; ROSED.draw('[data-fid="ed-preview"]'); },
  /** Shorten… (2621): Claude gives one shorter name for the printed page; Use it puts it in Segment, Keep mine leaves yours. Nothing changes by itself. */
  async rosEdShort(el) {
    let m = ROSED.cur(); if (!m) return; ROSED.read(m); const i = +el.dataset.i, row = m.rows[i]; if (!row || !row.seg) return;
    const tab = m.tab, sig = tab ? ROSTAB.sig(row) : '';
    m.short = { i, busy: true }; ROSED.done(m, ROSED.fid('ed-short-' + i));
    let r = null, err = ''; try { r = await Api.aiShortName({ name: row.seg }); } catch (e) { err = e.message || String(e); }
    if (tab) {  // R-178 part 1: the tab may have redrawn (or gone) while Claude worked: find the row again by what it holds
      m = ROSTAB.cur(); if (!m || !$('[data-ros-tab]')) { if (App.tmp.rosTab) App.tmp.rosTab.short = null; return; }
      ROSED.read(m); const k = m.rows.findIndex(x => ROSTAB.sig(x) === sig);
      m.short = err || k < 0 ? null : { i: k, name: r.name, note: r.note || '' };
      ROSED.done(m, m.short ? '[data-fid="ed-short-use"]' : k >= 0 ? ROSED.fid('ed-seg-' + k) : null); if (err) UI.toast(err, 'err', 8000); return;
    }
    if (App.tmp.rosEd !== m || !$('#overlay [data-ros-ed]')) return;  // the editor was closed while Claude worked
    ROSED.read(m); const k = m.rows.indexOf(row);
    if (err || k < 0) { m.short = null; ROSED.draw(k >= 0 ? ROSED.fid('ed-seg-' + k) : null); if (err) UI.toast(err, 'err', 8000); return; }
    m.short = { i: k, name: r.name, note: r.note || '' }; ROSED.draw('[data-fid="ed-short-use"]');
  },
  rosEdShortUse() {
    const m = ROSED.cur(); if (!m || !m.short || !m.short.name) return; ROSED.read(m);
    const i = m.short.i; if (m.rows[i]) m.rows[i].seg = m.short.name; m.short = null; ROSED.done(m, ROSED.fid('ed-seg-' + i), false, 'Run of show: Claude’s shorter name');
  },
  rosEdShortNo() { const m = ROSED.cur(); if (!m || !m.short) return; ROSED.read(m); const i = m.short.i; m.short = null; ROSED.done(m, ROSED.fid('ed-seg-' + i)); },
  rosEdRemember(el) {
    const m = ROSED.cur(), r = m && m.rows[+el.dataset.i]; if (!r) return;
    if (m.tab) { ROSTAB.remember(m, r, el.checked); return; }  // R-178 part 1: saved at once, like the rows
    m.forget = (m.forget || []).filter(x => x !== r); if (!el.checked) m.forget.push(r); UI._typed = true;
  },
  async rosEdSave() {
    ROSED.read(); const m = App.tmp.rosEd; if (!m) return;
    // 2.109.0 (R-124 part 2): a file picked with Remember for every game on becomes a Video alias of its row, saved with the rows
    const ev0 = m.what === 'game' ? App.M.eventByKey[m.event] : null, names = ev0 ? C.aliasGameFiles(App.M, ev0).map(f => f.name) : [];
    const remember = (m.picked || []).filter(r => m.rows.indexOf(r) >= 0 && r.seg && names.indexOf(r.media) >= 0 && (m.forget || []).indexOf(r) < 0).map(r => ({ words: C.aliasWordsFor(r.media), row: r.seg }));
    const rows = m.rows.map(C.rosEditRow).filter(r => r.seg);
    if (ROSED.sig(m) === m.start) { App.tmp.rosEd = null; UI.closeModal(); UI.toast('Nothing changed.'); return; }  // bug-check: the rows in page order are not a change
    ASSIST.saved(m);  // R-147: applied cards are kept with the rows
    if (m.what === 'usual') { App.tmp.rosEd = null; UI.closeModal(); Act._usualSave(m.school, rows, 'Edit ' + m.school + '’s run of show template'); return; }
    const ev = App.M.eventByKey[m.event]; if (!ev) { UI.closeModal(); return; }
    if (!rows.length) { UI.toast('A run of show needs at least one row with a segment.', 'err'); return; }
    App.tmp.rosEd = null; UI.closeModal();
    Act._rosOwn(ev, rows, null, 'Edit the run of show: ' + ev.name);
    for (const x of remember) {  // one file per row (2670): replacing another file's alias asks once
      const put = C.aliasPut(C.videoNames(App.M.settings), x);
      if (put.list.length > C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names: ' + x.row + ' plays its file on this game only.', 'err', 8000); continue; }
      if (put.replaced && !await UI.confirm(x.row + ' plays ' + put.replaced.words, 'One file per row. Play ' + x.words + ' there instead? ' + put.replaced.words + ' comes off Video aliases.', 'Play ' + x.words)) continue;
      UI.closeModal(); Act._vnSave(put.list, x.words + ' plays on ' + x.row);
    }
  },
  /** A game's own run of show (1953): the rows replace its own rundown's, or (following the usual one) become its own copy, v1 or the next version.
   * cleared: check ids to keep as cleared (the checks window on a usual one). */
  _rosOwn(ev, rows, cleared, label, more, o) {  // R-108 part 1: more(tx), one more change in the same commit (the Likely count). o.quiet (R-178 part 1): the Run of show tab saves as you type, without a toast each time
    const R = C.eventRundown(App.M, ev), data = rd => C.rundownData(rd);
    if (R) {
      const info = String((R.rd && R.rd.info) || ''), d = data({ rows: rows, info: info, problems: [] }), ch = { Data: d };
      if (cleared) ch['Checks Cleared'] = cleared.length ? JSON.stringify(cleared) : '';
      Store.commit(label, tx => { tx.patch('Event Files', R.key, ch); if (more) more(tx); });
      if (!(o && o.quiet)) UI.toast('Saved the run of show (' + 'v' + R.version + '). Save to keep it.');
      return;
    }
    const U = C.usualRundown(App.M, ev), v = C.rundownNextVersion(App.M, ev), school = U ? U.school : C.usualRosSchool(App.M, ev);
    const row = C.eventFileRow({ key: H.newKey('Event Files'), year: ev.row['School Year'] || App.M.year, event: ev.key, kind: 'Rundown', name: 'Rundown v' + v, link: '', driveId: '', now: App.now() });
    row.Version = v; row.Data = data({ rows: rows, info: (school ? school + '’s run of show template, ' : '') + 'edited in the app', problems: [] }); row['Checks Cleared'] = cleared && cleared.length ? JSON.stringify(cleared) : '';
    row.Notes = C.USUAL_COPY_NOTE + (school ? ' (' + school + ')' : '') + ' · ' + App.now().slice(0, 10);
    Store.commit(label, tx => { tx.put('Event Files', row); if (more) more(tx); });
    UI.toast(o && o.quiet ? 'This game has its own run of show now (v' + v + '): it stops following ' + (school || 'the') + '’s template. More ▾ › Start over from the template undoes it.' : 'This game has its own run of show now (v' + v + '). Save to keep it.', '', 8000);
  },
  /** Edit rows on a game's run of show: R-178 part 1 (3842), the event page's Run of show tab, its rows ready to change (every way in that opened
   * the Edit rows window lands there; data-assist="1" also opens Ask Claude beside it). */
  rosEdit(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    UI.closeModal(); UI.closePop();
    if (el.dataset.assist === '1' && C.aiOptions(App.M.settings).on) App.tmp.assistF = { event: ev.key, in: true };
    Act.openEvent({ dataset: { event: ev.key, etab: 'ros' } });
  },
  /** R-178 part 1 (3846): the tab's Claude ▾ and More ▾ menus. */
  rosClaudeMenu(el) { ROSTAB.popMenu(el, 'claude'); },
  rosMoreMenu(el) { ROSTAB.popMenu(el, 'more'); },
  /** Stored copies, opened or folded (kept while you stay on this event). */
  rosStoredToggle(el) { const k = el.dataset.event; App.tmp.rosStoredOpen = App.tmp.rosStoredOpen === k ? null : k; UI.render(); },
  /** A menu item: close the menu, then do what its button did. */
  rosMenuGo(el, e) { UI.closePop(); const go = el.dataset.go; if (Act[go]) Act[go]({ dataset: { event: el.dataset.event } }, e); },
  /** R-178 part 1 (3850): Restore a stored copy: its rows become the run of show again, as the next version (the one in use stays stored). */
  rosRestore(el) {
    const row = Store.get('Event Files', el.dataset.key), ev = row && App.M.eventByKey[String(row['Event Key'])]; if (!ev) return;
    const v = C.rundownNextVersion(App.M, ev), old = Number(row.Version) || 1;
    const add = C.eventFileRow({ key: H.newKey('Event Files'), year: ev.row['School Year'] || App.M.year, event: ev.key, kind: 'Rundown', name: 'Rundown v' + v, link: '', driveId: '', now: App.now() });
    add.Version = v; add.Data = String(row.Data || ''); add['Checks Cleared'] = String(row['Checks Cleared'] || '');
    add.Notes = String(row.Notes || '').indexOf(C.USUAL_COPY_NOTE) === 0 ? String(row.Notes) : '';  // Start over from the template still finds a copy of the template
    App.tmp.rosTab = null;
    Store.commit('Run of show: restored v' + old + ' as v' + v + ' (' + ev.name + ')', tx => tx.put('Event Files', add));
    UI.toast('v' + old + '’s rows are the run of show again, as v' + v + '. Undo takes it back.');
  },
  /** R-178 part 1 (3854): Print in Print preview: prints, and saves this version's PDF in Files when it isn't saved as it prints now. */
  async rosPrintSave(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    Act.rosPrint(el);
    const D = C.runOfShow(App.M, ev, { now: App.now() });
    if (el.dataset.chain !== '17') UI.closeModal();  // printed: the window's job is done (the chain's window keeps its Next)
    if (App.readOnly() || !D.rundown || C.rosPdfCurrent(App.M, ev, D)) return;
    await Act.rosMake(el);
  },
  async rosStartOver(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const mine = (App.M.db['Event Files'] || []).filter(r => String(r['Event Key']) === ev.key && C.fileKind(r.Kind) === 'Rundown' && String(r.Notes || '').indexOf(C.USUAL_COPY_NOTE) === 0);
    if (!mine.length) return;
    if (!(await UI.confirm('Start over from the template?', 'This game’s own run of show (' + plural(mine.length, 'version') + ' made with Edit rows) is taken off, and it follows its school’s run of show template again. Undo brings it back.', 'Start over'))) return;
    Store.commit('Start over from the run of show template: ' + ev.name, tx => mine.forEach(r => tx.del('Event Files', r['File Key'])));
  },
  /** Check the script's times (1954): the server reads each script (no AI) and the page keeps each one's times on its row. */
  async rosScriptTimes(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0 || k.indexOf('Settings\u0001' + C.USUAL_ROS_PREFIX) === 0)) { await App.save(); if (Store.pending.size) return; }
    const wait = UI.toast('Reading the script’s times…', '', 60000);
    let r; try { r = await Api.scriptTimes({ year: ev.row['School Year'] || App.M.year, event: ev.key }); } catch (e) { r = { error: e.message || String(e) }; } finally { wait.remove(); }
    if (r.error) { UI.toast(r.error, 'err', 9000); return; }
    const cur = App.M.eventByKey[ev.key]; if (!cur) return;
    const ch = (r.scripts || []).filter(x => Store.get('Event Files', x.key) && String(Store.get('Event Files', x.key).Data || '') !== x.data);
    // 2.83.1 (Fix now #6, GD-7): the times it read are saved at once (no unsaved edit left behind a "check"), and the toast says where the new checks are.
    if (ch.length) { const had = Store.pending.size; Store.commit('Check the script’s times: ' + cur.name, tx => ch.forEach(x => tx.patch('Event Files', x.key, { Data: x.data }))); if (!had && !App.readOnly()) await App.save(); }  // your other unsaved edits stay yours to save
    const n = C.runOfShow(App.M, cur, { now: App.now() }).allChecks.filter(c => /^Script: /.test(c.text)).length;
    UI.toast((r.read ? plural(r.found, 'time') + ' found in the script' + (n ? '; ' + (n === 1 ? 'one differs' : n + ' differ') + ' from the run of show: ' + (n === 1 ? 'it’s' : 'they’re') + ' in the run of show’s checks (the Draft · checks button), not Media checks' : '; they match the run of show') + '.' : 'No script could be read.') + ((r.notes || []).length ? ' ' + r.notes.join(' ') : ''), r.read ? '' : 'err', 10000,
      n ? { label: 'Show the checks', run: () => { const b = $('[data-fid="ros-checks"]'); if (b) b.click(); } } : undefined);
  }
});
['rosRestore', 'usualFromGo', 'rosEdSave', 'rosEdRemember', 'rosStartOver', 'rosScriptTimes', 'rosEdAdd', 'rosEdDel', 'rosEdMove', 'rosEdBelow', 'rosEdShort', 'rosEdShortUse'].forEach(a => EDIT_ACTS.add(a));
