/* R-147 part 1 (decisions 2892–2907): Ask Claude in Edit rows. The panel docked on the right of Edit rows (at 700 px or less it covers the window,
 * ✕ returns). He types what to change; the page sends what is on screen (C.assistState) and the conversation (never kept: App.tmp.assist, gone on a
 * reload, 2903); each change Claude asks for is a card (C.assistCards) with Apply and Skip; Apply changes Edit rows' draft only (the row turns green),
 * Undo takes that card back, and Save and Cancel stay his (2895). The rules are in core; this file only draws and keeps the conversation. */
const ASSIST = {
  n: 0,
  STATES: { waiting: ['Waiting', 'info'], applied: ['Applied', 'ok'], skipped: ['Skipped', 'outline'], saved: ['Saved', 'ok'], thrown: ['Thrown away with Cancel', 'outline'], old: ['From before: ask again', 'outline'], gone: ['Its row is gone', 'warn'] },
  key(m) { return m.what === 'game' ? m.event : 'usual:' + m.school; },
  conv(m) { const all = App.tmp.assist = App.tmp.assist || {}, k = ASSIST.key(m); return all[k] = all[k] || { msgs: [], items: [], draft: '', busy: false, cost: null }; },
  /** A new Edit rows: cards applied in one closed without Save were thrown away with its draft; cards still waiting point at rows that are gone. */
  opened(m) {
    const c = (App.tmp.assist || {})[ASSIST.key(m)]; if (!c) return;
    c.items.forEach(x => { if (x.card && x.card.state === 'applied') x.card.state = 'thrown'; else if (x.card && x.card.state === 'waiting') x.card.state = 'old'; });
  },
  /** Save: what was applied is kept with the rows. */
  saved(m) {
    if (m.what === 'game' && !m.rows.some(r => String(r.seg || '').trim())) return;  // Save refuses an empty run of show
    const c = (App.tmp.assist || {})[ASSIST.key(m)]; if (c) c.items.forEach(x => { if (x.card && x.card.state === 'applied') x.card.state = 'saved'; });
  },
  files(m) { const ev = m.what === 'game' ? App.M.eventByKey[m.event] : null; return ev ? C.mediaFiles(App.M, ev).filter(f => f.playsAs !== 'Audio' && !f.board).map(f => f.name) : []; },
  money(v) { v = +v || 0; return v < 0.01 ? 'under 1¢' : v < 1 ? Math.round(v * 100) + '¢' : '$' + v.toFixed(2); },
  panel(m) {
    const c = ASSIST.conv(m), cap = C.aiOptions(App.M.settings).assistCap;
    const applied = c.items.filter(x => x.card && x.card.state === 'applied').length, top = ASSIST.top(m), waiting = c.items.filter(x => x.card && x.card.state === 'waiting').length;
    const card = x => {
      const k = x.card, st = ASSIST.STATES[k.state] || ['', ''];
      const btns = k.state === 'waiting' ? '<button class="btn sm" data-act="assistApply" data-card="' + esc(k.uid) + '" data-fid="as-apply-' + esc(k.uid) + '">Apply</button><button class="btn sm ghost" data-act="assistSkip" data-card="' + esc(k.uid) + '" data-fid="as-skip-' + esc(k.uid) + '">Skip</button>' :
        k.state === 'applied' && k === top ? '<button class="btn sm ghost" data-act="assistUndo" data-card="' + esc(k.uid) + '" data-fid="as-undo-' + esc(k.uid) + '">Undo</button>' : '';
      return '<div class="assist-card" data-assist-card="' + esc(k.uid) + '" data-state="' + esc(k.state) + '"><div class="assist-k">' + esc(k.label) + ' <span class="tag ' + esc(st[1]) + '">' + esc(st[0]) + '</span></div>' +
        '<div class="assist-w">' + esc(k.words || '') + '</div>' + (btns ? '<div class="row assist-r">' + btns + '</div>' : '') + '</div>';
    };
    const item = x => x.t === 'me' ? '<div class="assist-me">' + esc(x.text) + '</div>' : x.t === 'claude' ? '<div class="assist-ai">' + esc(x.text) + (x.preview ? ' <span class="tag outline">Preview: made-up answer</span>' : '') + '</div>' :
      x.t === 'card' ? card(x) : '<div class="assist-line muted">' + esc(x.text) + '</div>';
    const log = c.items.length ? c.items.map(item).join('') : '<div class="muted assist-empty">Tell Claude what to change in plain words, like “Move the coin toss to 6:55” or “Add the senior walk after the anthem, 3 minutes”. Each change comes back as a card: nothing changes until you press Apply, and Save is still yours.</div>';
    const cost = c.cost ? 'This message ' + ASSIST.money(c.cost.msg) + ' · this month ' + C.aiMoney(c.cost.used) + ' of $' + c.cost.cap + ' · students’ names never go to Claude' :
      'About 2 to 4¢ a message (up to $' + cap + ' a month) · students’ names never go to Claude';
    return '<aside class="assist' + (m.assistIn ? ' assist-in' : '') + '" data-assist aria-label="Ask Claude"><div class="row assist-h"><b>Ask Claude</b><span class="grow"></span>' +
      (waiting > 1 ? '<button class="btn sm" data-act="assistApplyAll" data-fid="as-apply-all">Apply all ' + waiting + '</button>' : '') +
      '<button class="icon-btn" data-act="assistClose" aria-label="Close Ask Claude" data-fid="as-close">' + icon('x') + '</button></div>' +
      '<div class="assist-b" data-assist-log aria-live="polite">' + log + (c.busy ? '<div class="assist-line muted" data-assist-busy>Claude is reading the rows…</div>' : '') + '</div>' +
      '<div class="assist-f"><div class="row" style="gap:8px"><input class="inp" data-assist-box placeholder="Tell Claude what to change…" aria-label="Tell Claude what to change" data-fid="as-box" maxlength="1000" value="' + esc(c.draft) + '"' + (c.busy ? ' disabled' : '') + '>' +
      (c.busy ? '' : VOICE.btn('ed')) + '<button class="btn" data-act="assistSend" data-fid="as-send"' + BUSY.attr(c.busy) + '>Send</button></div>' + VOICE.hint('ed') + '<div class="hint" data-assist-cost>' + esc(cost) + '</div>' +
      (applied ? '<div class="note ok assist-kept" data-assist-kept>' + esc(plural(applied, 'change') + ' applied in the rows (green). Save keeps ' + (applied === 1 ? 'it' : 'them') + '; Cancel throws ' + (applied === 1 ? 'it' : 'them') + ' away.') + '</div>' : '') +
      '<button class="btn assist-back" data-act="assistClose" data-fid="as-back">Back to the rows and Save</button></div></aside>';  // 5-second test round 1: on a phone the rows and Save were out of sight
  },
  /** After a draw: the newest line in view, Enter sends, what he typed is kept across redraws, the wider window. */
  after(m) {
    m.assistIn = false;
    const md = $('#overlay .modal'); if (md) md.classList.add('xwide');
    const log = $('#overlay [data-assist-log]'); if (log) log.scrollTop = log.scrollHeight;
    const box = $('#overlay [data-assist-box]'); if (!box) return;
    box.addEventListener('input', () => { ASSIST.conv(m).draft = box.value; });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); Act.assistSend(); } });
  },
  find(m, uid) { const x = ASSIST.conv(m).items.find(y => y.card && y.card.uid === uid); return x ? x.card : null; },
  /** Apply one card to the draft (the row it changed turns green). Returns false when its row is no longer there. */
  apply(m, k) {
    const r = C.assistApply(m.rows, k); if (!r) { k.state = 'gone'; return false; }
    m.rows = r.rows; k.undo = r.undo; k.state = 'applied'; k.seq = ++ASSIST.n;  // Undo goes newest first (bug-check: out of order left values never applied)
    if (r.undo.row && k.kind !== 'remove_row' && m.green.indexOf(r.undo.row) < 0) m.green.push(r.undo.row);
    return true;
  },
  /** openRow: the row that was open before the list changed (bug-check: the open row stays the same row, and closes only when it was removed). */
  redraw(m, focus, openRow) { m.open = openRow ? m.rows.indexOf(openRow) : -1; ROSED.order(m); ROSED.draw(focus || '[data-assist-box]'); },
  /** The applied card Undo is offered on: the newest one (cards undo in the order they went on). */
  top(m) { let t = null; ASSIST.conv(m).items.forEach(x => { if (x.card && x.card.state === 'applied' && (!t || x.card.seq > t.seq)) t = x.card; }); return t; },
  /** What happened to each card of Claude's last answer, for the next message (CopilotKit: the assistant sees what he did without being told). */
  results(c) {
    const last = [...c.msgs].reverse().find(x => x.role === 'assistant'); if (!last) return [];
    const words = { waiting: 'not decided yet', applied: 'applied', saved: 'applied and saved', skipped: 'skipped', thrown: 'applied, then thrown away with Cancel', old: 'not decided (Edit rows was closed)', gone: 'could not be applied: its row is gone' };
    return last.content.filter(b => b.type === 'tool_use').map(b => {
      const x = c.items.find(y => y.card && y.card.id === b.id), dropped = c.items.find(y => y.t === 'line' && y.tool === b.id);
      return { type: 'tool_result', tool_use_id: b.id, content: x ? words[x.card.state] || 'not decided yet' : dropped ? 'not shown: ' + dropped.text : 'not shown' };
    });
  }
};

Object.assign(Act, {
  assistOpen() { const m = App.tmp.rosEd; if (!m) return; ROSED.read(); m.assist = true; m.assistIn = true; m.preview = false; ROSED.draw('[data-assist-box]'); },
  assistClose() { const m = App.tmp.rosEd; if (!m) return; ROSED.read(); m.assist = false; ROSED.draw('[data-fid="ed-ask"]'); },
  async assistSend() {
    const m = App.tmp.rosEd; if (!m) return; ROSED.read();
    const c = ASSIST.conv(m), box = $('#overlay [data-assist-box]'), text = String(box ? box.value : c.draft).trim();
    if (c.busy) return;
    if (!text) { UI.toast('Type what you want to change first.', 'err'); return; }
    const ev = m.what === 'game' ? App.M.eventByKey[m.event] : null, rowsAtSend = m.rows.slice(), files = ASSIST.files(m);
    const state = C.assistState(App.M, ev, m.rows, { school: m.school, now: App.now() });
    c.msgs.push({ role: 'user', content: ASSIST.results(c).concat([{ type: 'text', text }]) });
    c.items.push({ t: 'me', text }); c.draft = ''; c.busy = true; ROSED.draw('[data-assist-log]');
    let r = null, err = '';
    try { r = await Api.aiAssist({ event: ASSIST.key(m), messages: c.msgs, state }); } catch (e) { err = e.message || String(e); }
    c.busy = false;
    const here = App.tmp.rosEd === m && $('#overlay [data-ros-ed]');
    if (err || !r || r.capped) {
      c.msgs.pop(); c.draft = text;
      c.items.push({ t: 'line', text: err || (r && r.capped ? 'This month’s cap for the assistant ($' + r.cap + ') is used up, so nothing was sent. Raise it in Settings › General › AI (Claude); your other Claude features keep working.' : 'Claude didn’t answer. Try again.') });
    } else {
      c.msgs.push({ role: 'assistant', content: (r.text ? [{ type: 'text', text: r.text }] : []).concat((r.toolUses || []).map(t => ({ type: 'tool_use', id: t.id, name: t.name, input: t.input }))) });
      if (!c.msgs[c.msgs.length - 1].content.length) c.msgs.pop();
      if (r.text) c.items.push({ t: 'claude', text: r.text, preview: !!r.preview });
      const got = C.assistCards(r.toolUses || [], rowsAtSend, { files });
      got.cards.forEach((k, i) => { k.uid = 'c' + (++ASSIST.n) + '-' + i; k.state = here ? 'waiting' : 'old'; c.items.push({ t: 'card', card: k }); });
      (r.toolUses || []).forEach(t => { if (!got.cards.some(k => k.id === t.id)) c.items.push({ t: 'line', tool: t.id, text: got.lines.shift() || 'Claude asked for something Ask Claude can’t do here.' }); });
      if (!r.text && !(r.toolUses || []).length) c.items.push({ t: 'line', text: 'Claude had nothing to add. Say it another way?' });
      c.cost = { msg: r.cost, used: r.used, cap: r.cap };
    }
    if (here) ROSED.draw('[data-assist-box]');
  },
  assistApply(el) {
    const m = App.tmp.rosEd; if (!m) return; ROSED.read(); const k = ASSIST.find(m, el.dataset.card); if (!k || k.state !== 'waiting') return;
    const openRow = m.rows[m.open];
    if (!ASSIST.apply(m, k)) UI.toast('That row is no longer in Edit rows.', 'err');
    ASSIST.redraw(m, ASSIST.nextFocus(m), openRow);
  },
  assistApplyAll() {
    const m = App.tmp.rosEd; if (!m) return; ROSED.read(); let gone = 0; const openRow = m.rows[m.open];
    ASSIST.conv(m).items.forEach(x => { if (x.card && x.card.state === 'waiting' && !ASSIST.apply(m, x.card)) gone++; });
    if (gone) UI.toast(plural(gone, 'card') + ' couldn’t be applied: ' + (gone === 1 ? 'its row is' : 'their rows are') + ' gone.', 'err');
    ASSIST.redraw(m, null, openRow);
  },
  assistSkip(el) { const m = App.tmp.rosEd; if (!m) return; ROSED.read(); const k = ASSIST.find(m, el.dataset.card); if (!k || k.state !== 'waiting') return; k.state = 'skipped'; ASSIST.redraw(m, ASSIST.nextFocus(m), m.rows[m.open]); },
  assistUndo(el) {
    const m = App.tmp.rosEd; if (!m) return; ROSED.read(); const k = ASSIST.find(m, el.dataset.card); if (!k || k.state !== 'applied' || k !== ASSIST.top(m)) return;
    const openRow = m.rows[m.open];
    m.rows = C.assistUndo(m.rows, k.undo); k.state = 'waiting';
    const still = ASSIST.conv(m).items.some(x => x.card && x.card !== k && x.card.state === 'applied' && x.card.undo && x.card.undo.row === k.undo.row);
    if (!still) m.green = m.green.filter(r => r !== k.undo.row);
    ASSIST.redraw(m, '[data-fid="as-apply-' + H.css(k.uid) + '"]', openRow);
  }
});
/** After Apply or Skip, the keyboard goes on to the next card's Apply, or back to the box. */
ASSIST.nextFocus = m => { const k = ASSIST.conv(m).items.find(x => x.card && x.card.state === 'waiting'); return k ? '[data-fid="as-apply-' + H.css(k.card.uid) + '"]' : '[data-assist-box]'; };
['assistApply', 'assistApplyAll', 'assistUndo', 'assistSend'].forEach(a => EDIT_ACTS.add(a));

/* R-147 part 2 (decisions 2892, 2893, 2896–2898): Ask Claude on a game's Files and run of show tab (the event page). The same panel, docked on the
 * right of the tab (at 700 px or less it covers the tab, ✕ returns), with Still needs at its top: worked out again from the app's own checks on
 * every draw (C.assistNeeds), so an item ticks itself when its check clears (C.assistNeedsView), never on Claude's say-so (2896). Claude's cards
 * here: the row changes, which open Edit rows with the change in its draft (Save there is his, 2895); Open it (the window he already uses; when it
 * closes the card says what changed in Still needs, C.assistChanged, 2897); When a file plays (an ordinary unsaved change, Undo); Check the
 * script's times and Make the PDF, exactly as their buttons (2898). The conversation is kept like Edit rows' (App.tmp.assist, never stored). */
const ASSISTF = {
  WORDS: { waiting: ['Waiting for you', 'info'], inrows: ['In Edit rows', 'ok'], saved: ['Saved', 'ok'], thrown: ['Thrown away with Cancel', 'outline'], applied: ['Applied', 'ok'], undone: ['Undone', 'outline'], skipped: ['Skipped', 'outline'], open: ['Open: finish there', 'info'], done: ['Window closed', 'outline'], ran: ['Done', 'ok'], old: ['From before: ask again', 'outline'], gone: ['The rows changed: ask again', 'warn'] },
  key: evKey => 'files:' + evKey,
  on(evKey) { const f = App.tmp.assistF; return !!(f && f.event === evKey); },
  conv(evKey) { const all = App.tmp.assist = App.tmp.assist || {}, k = ASSISTF.key(evKey); return all[k] = all[k] || { msgs: [], items: [], draft: '', busy: false, cost: null, seen: {} }; },
  /** The rows exactly as Edit rows starts them (Act.rosEdit, then ROSED.order), so a card's row number is the same row there. */
  rows(ev) {
    const R = C.eventRundown(App.M, ev), U = R ? null : C.usualRundown(App.M, ev);
    const rows = (R ? R.rd.rows : U ? C.usualRos(App.M.settings, U.school) : []).map(C.rosEditRow), idx = [];
    C.rosGroups({ rows }).forEach(g => g.idx.forEach(i => idx.push(i)));
    return idx.map(i => rows[i]);
  },
  needs(ev) { return C.assistNeeds(App.M, ev, { now: App.now() }); },
  media(ev) { return C.mediaFiles(App.M, ev).filter(f => f.playsAs !== 'Audio' && !f.board).map(f => ({ key: f.key, name: f.name, when: String(f.when || '') })); },
  fixBtn(ev, x) {
    const b = (act, data, label, fid) => ' <button class="btn xs" data-act="' + esc(act) + '" ' + data + ' data-fid="asf-fix-' + esc(fid) + '">' + esc(label) + '</button>';
    if (x.check && (x.check.n === 1 && x.check.seg)) return FILES.aliasCheckBtn(ev, x.check);
    const sendW = C.sendNeedPlace(x);  // R-114 part 2b: a file from this computer, for this game and this item
    if (x.fix === 'import_media') return b('mimpOpen', 'data-event="' + esc(ev.key) + '"', 'Import media and scripts…', x.id) + (sendW ? b('sendNeedFile', 'data-event="' + esc(ev.key) + '" data-where="' + esc(sendW) + '"', sendW === 'script' ? 'Script from this computer…' : 'File from this computer…', 'send-' + x.id) : '');
    if (x.fix === 'ad_copy') return b('efAdCopy', 'data-key="' + esc(x.key) + '"', 'Ad copy…', x.id);
    if (x.fix === 'ros_checks') return b('rosChecks', 'data-event="' + esc(ev.key) + '"', 'Show the checks', x.id);
    if (x.fix === 'make_pdf') return b('rosMake', 'data-event="' + esc(ev.key) + '"', 'Make PDF', x.id);
    return '';
  },
  /** The cards' state that depends on Edit rows: a row card put in a draft is Saved once that Edit rows saved, Thrown away once it closed without. */
  state(k) { if (k.state === 'inrows' && k.ed) { if (k.ed.savedOk) k.state = 'saved'; else if (App.tmp.rosEd !== k.ed) k.state = 'thrown'; } return k.state; },
  panel(ev) {
    const c = ASSISTF.conv(ev.key), cap = C.aiOptions(App.M.settings).assistCap, f = App.tmp.assistF || {}, ro = App.readOnly();
    const now = ASSISTF.needs(ev), list = C.assistNeedsView(c.seen, now);
    now.forEach(x => { c.seen[x.id] = x.text; });  // what was open while the panel showed; it ticks when it clears
    const need = x => '<li class="asf-need' + (x.done ? ' done' : '') + '" data-asf-need="' + esc(x.id) + '">' + (x.done ? icon('check', 'ico-sm') + '<s>' + esc(x.text) + '</s> <span class="muted">done</span>' :
      '<span class="asf-dot" aria-hidden="true"></span><span title="' + esc(x.why || '') + '">' + esc(x.text) + '</span>' + (ro ? '' : ASSISTF.fixBtn(ev, x))) + '</li>';
    const needs = '<div class="asf-needs" data-asf-needs><div class="row" style="gap:8px;align-items:center"><b>Still needs</b>' + (now.length ? '<span class="tag warn">' + now.length + '</span>' : '<span class="tag ok">Nothing: ready</span>') + '</div>' +
      (list.length ? '<ul class="asf-list">' + list.map(need).join('') + '</ul>' : '') + '<div class="hint">The app ticks each one when its check clears.</div></div>';
    const waiting = c.items.filter(x => x.card && x.card.state === 'waiting' && x.card.inRows).length;
    const card = x => {
      const k = x.card, st = ASSISTF.WORDS[ASSISTF.state(k)] || ['', ''];
      const go = k.inRows ? 'Apply' : k.open ? 'Open it' : k.kind === 'make_pdf' ? 'Make PDF' : k.kind === 'check_script_times' ? 'Check' : 'Apply';
      const btns = k.state === 'waiting' && !ro ? '<button class="btn sm" data-act="assistFApply" data-card="' + esc(k.uid) + '" data-fid="asf-apply-' + esc(k.uid) + '">' + go + '</button><button class="btn sm ghost" data-act="assistFSkip" data-card="' + esc(k.uid) + '" data-fid="asf-skip-' + esc(k.uid) + '">Skip</button>' :
        k.state === 'applied' && (k.setWhen || k.remember) ? '<button class="btn sm ghost" data-act="assistFUndo" data-card="' + esc(k.uid) + '" data-fid="asf-undo-' + esc(k.uid) + '">Undo</button>' : '';
      const said = k.said ? '<div class="assist-w muted" data-asf-said>' + esc(k.said) + '</div>' : k.state === 'inrows' ? '<div class="hint">Green in Edit rows: Save there keeps it.</div>' :
        k.state === 'waiting' && k.setWhen ? '<div class="hint">Apply makes it an unsaved change, like changing it yourself: Save to Sheet keeps it, Undo here takes it back.</div>' :  // 5-second test round 2
        k.state === 'waiting' && k.remember ? '<div class="hint">Apply teaches every game to find this file there. It saves with your other changes; Undo here takes it back.</div>' : '';  // R-108 part 2 (5-second test: fewer words)
      return '<div class="assist-card" data-assist-card="' + esc(k.uid) + '" data-state="' + esc(k.state) + '"><div class="assist-k">' + esc(k.label) + ' <span class="tag ' + esc(st[1]) + '">' + esc(st[0]) + '</span></div>' +
        '<div class="assist-w">' + esc(k.words || '') + '</div>' + said + (btns ? '<div class="row assist-r">' + btns + '</div>' : '') + '</div>';
    };
    const item = x => x.t === 'me' ? '<div class="assist-me">' + esc(x.text) + '</div>' : x.t === 'claude' ? '<div class="assist-ai">' + esc(x.text) + (x.preview ? ' <span class="tag outline">Preview: made-up answer</span>' : '') + '</div>' :
      x.t === 'card' ? card(x) : '<div class="assist-line muted">' + esc(x.text) + '</div>';
    const log = c.items.length ? c.items.map(item).join('') : '<div class="muted assist-empty">Ask in plain words, like “What does this game still need?” or “Play the hype video at halftime”. Each change comes back as a card: nothing happens until you press it.</div>';
    const cost = c.cost ? 'This message ' + ASSIST.money(c.cost.msg) + ' · this month ' + C.aiMoney(c.cost.used) + ' of $' + c.cost.cap + ' · students’ names never go to Claude' :
      'About 2 to 4¢ a message (up to $' + cap + ' a month) · students’ names never go to Claude';
    return '<aside class="assist asf' + (f.in ? ' assist-in' : '') + '" data-assist data-asf="' + esc(ev.key) + '" aria-label="Ask Claude"><div class="row assist-h"><b>Ask Claude</b><span class="grow"></span>' +
      (waiting > 1 && !ro ? '<button class="btn sm" data-act="assistFApplyAll" data-fid="asf-apply-all">Apply all ' + waiting + '</button>' : '') +
      '<button class="icon-btn" data-act="assistFClose" aria-label="Close Ask Claude" data-fid="asf-close">' + icon('x') + '</button></div>' + needs +
      '<div class="assist-b" data-assist-log aria-live="polite">' + log + (c.busy ? '<div class="assist-line muted" data-assist-busy>Claude is reading the game…</div>' : '') + '</div>' +
      '<div class="assist-f"><div class="row" style="gap:8px"><input class="inp" data-asf-box placeholder="Ask about this game…" aria-label="Ask Claude about this game" data-fid="asf-box" maxlength="1000" value="' + esc(c.draft) + '"' + (c.busy || ro ? ' disabled' : '') + '>' +
      (c.busy || ro ? '' : VOICE.btn('files')) + '<button class="btn" data-act="assistFSend" data-fid="asf-send"' + (c.busy ? BUSY.attr(1) : ro ? ' disabled' : '') + '>Send</button></div>' + VOICE.hint('files') + '<div class="hint" data-assist-cost>' + esc(cost) + '</div>' +
      '<button class="btn assist-back" data-act="assistFClose" data-fid="asf-back">Back to the files</button></div></aside>';
  },
  /** The tab with the panel beside it (the event page's Files and run of show tab). */
  wrap(ev, html) {
    if (!ASSISTF.on(ev.key)) return html;
    setTimeout(() => { const l = $('[data-asf] [data-assist-log]'); if (l) l.scrollTop = l.scrollHeight; if (App.tmp.assistF) App.tmp.assistF.in = false; }, 0);
    return '<div class="asf-wrap" data-asf-wrap><div class="asf-main">' + html + '</div>' + ASSISTF.panel(ev) + '</div>';
  },
  /** The box shows the conversation's draft (a redraw keeps the box being typed in as it was, so a sent message is cleared here). */
  boxIs(v) { const b = $('[data-asf-box]'); if (b) b.value = v; },
  /** The whole panel in view after it grows (it then stays put, sticky, as the page scrolls). */
  inView() { const a = $('[data-asf]'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); },
  find(evKey, uid) { const x = ASSISTF.conv(evKey).items.find(y => y.card && y.card.uid === uid); return x ? x.card : null; },
  focus(sel) { setTimeout(() => { const e = $(sel) || $('[data-asf-box]'); if (e && !e.disabled) e.focus({ preventScroll: true }); }, 0); },  // the page stays where you were reading
  /** Row cards into Edit rows' draft (opened if it isn't): each card's row is found by its place in the rows Claude read; a row that changed since
   * makes the card "ask again" (never a change on the wrong row). Returns how many went in. */
  intoRows(ev, cards) {  // R-178 part 1 (3843): the rows are the Run of show tab, saved as you go: an applied card is saved at once (Undo takes it back)
    const m = ROSTAB.state(ev);
    const sig = r => JSON.stringify(C.rosEditRow(r || {})); let n = 0;
    m.green = [];
    cards.forEach(k => {
      const row = k.rowIdx >= 0 ? m.rows[k.rowIdx] : null, after = k.afterIdx >= 0 ? m.rows[k.afterIdx] : null;
      if ((k.rowIdx >= 0 && (!row || sig(row) !== k.rowSig)) || (k.afterIdx >= 0 && (!after || sig(after) !== k.afterSig))) { k.state = 'gone'; return; }
      const copy = Object.assign({}, k, { row: row, afterRow: after });
      const r = C.assistApply(m.rows, copy); if (!r) { k.state = 'gone'; return; }
      m.rows = r.rows; if (r.undo.row && k.kind !== 'remove_row' && m.green.indexOf(r.undo.row) < 0) m.green.push(r.undo.row);
      k.state = 'applied'; n++;
    });
    if (!n) { UI.render(); return 0; }
    m.open = -1; m.short = null; ROSED.order(m);
    if (EVP.shown() && App.ui.evTab !== 'ros') { App.ui.evTab = 'ros'; App.persistUI(); }  // the change shows where it is: green on the Run of show tab
    ROSTAB.save(m, null, 'Ask Claude: ' + plural(n, 'change') + ' to the run of show (' + ev.name + ')');
    return n;
  },
  /** R-108 part 2: a Remember a video card, applied: the same save as a Media check's Yes (Video aliases for every game, one file per row asks
   * first), counted as Claude's pick. Keeps both settings' values before and after, for the card's Undo. Returns true when saved. */
  async remember(ev, k) {
    const x = k.remember;
    if (!C.aliasGameFiles(App.M, ev).some(f => f.key === x.key)) { k.state = 'gone'; UI.render(); return false; }
    const entry = x.row ? { words: x.words, row: x.row } : { words: x.words, kind: x.kind }, put = C.aliasPut(C.videoNames(App.M.settings), entry);
    if (put.list.length > C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names. Remove one in Settings › Crews › Run of show first.', 'err'); return false; }
    if (put.replaced && !await UI.confirm(x.row + ' plays ' + put.replaced.words, 'One file per row. Play ' + x.words + ' there instead? ' + put.replaced.words + ' comes off Video aliases.', 'Play ' + x.words)) return false;
    if (k.state !== 'waiting') return false;  // pressed twice while the question was up
    const ck = C.ALIAS_COUNT_PREFIX + (App.viewYear || App.M.year), val = key => { const r = Store.get('Settings', key); return r ? String(r.Value || '') : null; };
    const was = { names: val(C.VIDEO_NAMES_KEY), count: val(ck) }, L = C.aliasLikely(App.M, ev, { fileKey: x.key });
    const what = x.kind ? x.words + ' is ' + (C.VIDEO_NAME_KINDS.find(y => y[0] === x.kind) || ['', x.kind])[1] : x.words + ' plays on ' + x.row;
    if (!Act._vnSave(put.list, what + ' (Ask Claude)', Act._aliasCount(L && L.pick, x.pick, true))) { k.state = 'gone'; UI.render(); return false; }
    k.undo = { ck, was, now: { names: val(C.VIDEO_NAMES_KEY), count: val(ck) } }; k.state = 'applied'; UI.render();
    return true;
  },
  /** The card's Undo: both settings back as they were, only while nothing else changed them since (false: it says so). */
  forget(k) {
    const u = k.undo; if (!u) return false;
    const val = key => { const r = Store.get('Settings', key); return r ? String(r.Value || '') : null; };
    if (String(val(C.VIDEO_NAMES_KEY) || '') === String(u.was.names || '') && String(val(u.ck) || '') === String(u.was.count || '')) return true;  // bug-check: Ctrl+Z took it back already
    if (val(C.VIDEO_NAMES_KEY) !== u.now.names || val(u.ck) !== u.now.count) return false;
    Store.commit('Video aliases: undo ' + k.remember.words + ' (Ask Claude)', tx => [[C.VIDEO_NAMES_KEY, u.was.names], [u.ck, u.was.count]].forEach(p => { if (Store.get('Settings', p[0])) tx.patch('Settings', p[0], { Value: p[1] || '' }); }));
    return true;
  },
  /** An Open it card: the window he already uses. When it closes, the card says what changed in Still needs. */
  open(ev, k) {
    const before = ASSISTF.needs(ev);
    if (k.open.window === 'import_media') Act.mimpOpen({ dataset: { event: ev.key } });
    else if (k.open.window === 'ad_copy') Act.efAdCopy({ dataset: { key: k.open.key } });
    else if (k.open.window === 'rundown_ai') Act.aiRdPick({ dataset: { event: ev.key } });
    if (!$('#overlay')) return false;  // it said why (Save first, no script…)
    k.state = 'open'; k.before = before;
    const ob = new MutationObserver(() => {
      if ($('#overlay')) return;
      ob.disconnect();
      setTimeout(() => { const cur = App.M.eventByKey[ev.key]; k.state = 'done'; k.said = C.assistChanged(k.before, cur ? ASSISTF.needs(cur) : []); if (ASSISTF.on(ev.key)) UI.render(); }, 300);
    });
    ob.observe(document.body, { childList: true });
    return true;
  }
};
/* R-147 part 2: the conversation for one more place (the Files tab); ASSIST.saved marks the Edit rows draft its row cards went into. */
const _assistSaved = ASSIST.saved;
ASSIST.saved = m => { _assistSaved(m); if (m && m.what === 'game' && m.rows.some(r => String(r.seg || '').trim())) m.savedOk = true; };

Object.assign(Act, {
  assistFOpen(el) { const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; App.tmp.assistF = { event: ev.key, in: true }; UI.render(); ASSISTF.inView(); ASSISTF.focus('[data-asf-box]'); },  // 5-second test: the whole panel in view (it then stays, sticky)
  assistFClose() { App.tmp.assistF = null; UI.render(); ASSISTF.focus('[data-fid="ros-ask"], [data-fid="ros-claude"]'); },  // R-178 part 1: Ask Claude is in the Run of show tab's Claude ▾
  async assistFSend() {
    const f = App.tmp.assistF, ev = f && App.M.eventByKey[f.event]; if (!ev) return;
    const c = ASSISTF.conv(ev.key), box = $('[data-asf-box]'), text = String(box ? box.value : c.draft).trim();
    if (c.busy) return;
    if (!text) { UI.toast('Type what you want to ask first.', 'err'); return; }
    const rowsAtSend = ASSISTF.rows(ev), media = ASSISTF.media(ev), R = C.gameRundown(App.M, ev);
    const state = C.assistState(App.M, ev, rowsAtSend, { now: App.now(), where: 'files' });
    c.msgs.push({ role: 'user', content: ASSIST.results(c).concat([{ type: 'text', text }]) });
    c.items.push({ t: 'me', text }); c.draft = ''; c.busy = true; UI.render(); ASSISTF.boxIs(c.draft); ASSISTF.focus('[data-asf-box]');
    let r = null, err = '';
    try { r = await Api.aiAssist({ event: ev.key, where: 'files', messages: c.msgs, state }); } catch (e) { err = e.message || String(e); }
    c.busy = false;
    if (err || !r || r.capped) {
      c.msgs.pop(); c.draft = text;
      c.items.push({ t: 'line', text: err || (r && r.capped ? 'This month’s cap for the assistant ($' + r.cap + ') is used up, so nothing was sent. Raise it in Settings › General › AI (Claude); your other Claude features keep working.' : 'Claude didn’t answer. Try again.') });
    } else {
      c.msgs.push({ role: 'assistant', content: (r.text ? [{ type: 'text', text: r.text }] : []).concat((r.toolUses || []).map(t => ({ type: 'tool_use', id: t.id, name: t.name, input: t.input }))) });
      if (!c.msgs[c.msgs.length - 1].content.length) c.msgs.pop();
      if (r.text) c.items.push({ t: 'claude', text: r.text, preview: !!r.preview });
      const D = R ? C.runOfShow(App.M, ev, { now: App.now() }) : null;
      const got = C.assistFileCards(r.toolUses || [], rowsAtSend, { files: media.map(x => x.name), media, scripts: C.rosScriptTimes(App.M, ev).scripts > 0, rundown: !!R, version: D ? D.version : '',
        videos: C.aliasGameFiles(App.M, ev), aliasRows: C.aliasGameRows(App.M, ev), aliases: C.videoNames(App.M.settings) });  // R-108 part 2
      const sig = x => x ? JSON.stringify(C.rosEditRow(x)) : '';
      got.cards.forEach((k, i) => { k.uid = 'f' + (++ASSIST.n) + '-' + i; k.state = 'waiting'; k.rowSig = sig(k.row); k.afterSig = sig(k.afterRow); c.items.push({ t: 'card', card: k }); });
      (r.toolUses || []).forEach(t => { if (!got.cards.some(k => k.id === t.id)) c.items.push({ t: 'line', tool: t.id, text: got.lines.shift() || 'Claude asked for something Ask Claude can’t do here.' }); });
      if (!r.text && !(r.toolUses || []).length) c.items.push({ t: 'line', text: 'Claude had nothing to add. Say it another way?' });
      c.cost = { msg: r.cost, used: r.used, cap: r.cap };
    }
    if (App.tmp.assistF && App.tmp.assistF.event === ev.key) { UI.render(); ASSISTF.boxIs(c.draft); setTimeout(ASSISTF.inView, 0); ASSISTF.focus('[data-asf-box]'); }
  },
  async assistFApply(el) {
    const f = App.tmp.assistF, ev = f && App.M.eventByKey[f.event]; if (!ev || App.readOnly()) return;
    const k = ASSISTF.find(ev.key, el.dataset.card); if (!k || k.state !== 'waiting') return;
    if (k.inRows) { if (!ASSISTF.intoRows(ev, [k])) UI.toast('The rows changed since Claude read them. Ask again.', 'err'); return; }
    if (k.open) { if (ASSISTF.open(ev, k)) { const d = $('[data-asf] [data-assist-card="' + H.css(k.uid) + '"]'); if (d) { d.dataset.state = 'open'; const t = d.querySelector('.tag'); if (t) { t.className = 'tag info'; t.textContent = ASSISTF.WORDS.open[0]; } const r = d.querySelector('.assist-r'); if (r) r.remove(); } } return; }  // the window is open over the tab: the card changes in place (no redraw under it)
    if (k.setWhen) {
      const row = Store.get('Event Files', k.setWhen.key); if (!row || String(row.When || '') !== k.setWhen.was) { k.state = 'gone'; UI.render(); return; }
      FILES.saveWhen(k.setWhen.key, k.setWhen.when); k.state = 'applied'; UI.render(); ASSISTF.focus('[data-fid="asf-undo-' + H.css(k.uid) + '"]'); return;
    }
    if (k.remember) { if (await ASSISTF.remember(ev, k)) ASSISTF.focus('[data-fid="asf-undo-' + H.css(k.uid) + '"]'); return; }
    k.state = 'ran'; UI.render();
    if (k.kind === 'check_script_times') await Act.rosScriptTimes({ dataset: { event: ev.key } });
    else if (k.kind === 'make_pdf') await Act.rosMake({ dataset: { event: ev.key } });
    if (ASSISTF.on(ev.key)) UI.render();
  },
  assistFApplyAll() {
    const f = App.tmp.assistF, ev = f && App.M.eventByKey[f.event]; if (!ev || App.readOnly()) return;
    const ks = ASSISTF.conv(ev.key).items.filter(x => x.card && x.card.state === 'waiting' && x.card.inRows).map(x => x.card);
    const n = ASSISTF.intoRows(ev, ks); if (n < ks.length) UI.toast(plural(ks.length - n, 'card') + ' couldn’t go in: the rows changed since Claude read them. Ask again.', 'err');
  },
  assistFSkip(el) { const f = App.tmp.assistF; if (!f) return; const k = ASSISTF.find(f.event, el.dataset.card); if (!k || k.state !== 'waiting') return; k.state = 'skipped'; UI.render(); ASSISTF.focus(ASSISTF.nextFocus(f.event)); },
  assistFUndo(el) {
    const f = App.tmp.assistF; if (!f) return; const k = ASSISTF.find(f.event, el.dataset.card); if (!k || k.state !== 'applied' || !(k.setWhen || k.remember)) return;
    if (k.remember) { if (!ASSISTF.forget(k)) { UI.toast('Video aliases changed since. Change it in Settings › Crews › Run of show › Video aliases.', 'err', 8000); return; } k.state = 'undone'; UI.render(); ASSISTF.focus('[data-asf-box]'); return; }
    const row = Store.get('Event Files', k.setWhen.key);
    if (row && String(row.When || '') === k.setWhen.when) FILES.saveWhen(k.setWhen.key, k.setWhen.was);
    k.state = 'undone'; UI.render(); ASSISTF.focus('[data-asf-box]');
  }
});
ASSISTF.nextFocus = evKey => { const k = ASSISTF.conv(evKey).items.find(x => x.card && x.card.state === 'waiting'); return k ? '[data-fid="asf-apply-' + H.css(k.card.uid) + '"]' : '[data-asf-box]'; };
['assistFApply', 'assistFApplyAll', 'assistFUndo', 'assistFSend'].forEach(a => EDIT_ACTS.add(a));
document.addEventListener('input', e => { const t = e.target, f = App.tmp.assistF; if (f && t && t.matches && t.matches('[data-asf-box]')) ASSISTF.conv(f.event).draft = t.value; });  // what he types is kept at once (a redraw draws it from here)
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Enter' || e.shiftKey || !t || !t.matches || !t.matches('[data-asf-box]')) return;
  e.preventDefault(); e.stopPropagation(); const f = App.tmp.assistF; if (f) ASSISTF.conv(f.event).draft = t.value; Act.assistFSend();
}, true);

/* R-147 part 3 (decision 2904): talk instead of typing. A mic beside Send in both Ask Claude panels uses Chrome's own speech-to-text
 * (window.SpeechRecognition / webkitSpeechRecognition: Chrome sends the audio to Google, which sends back the words). The words go into the box
 * (C.voiceJoin) and he presses Send, as with typed words; nothing is sent by itself and the app keeps no recording. The button is hidden where the
 * browser has no speech-to-text, and from the moment Chrome or the district refuses the microphone (not-allowed / service-not-allowed,
 * C.voiceError) until the app is opened again. Sending, closing the panel or a busy panel stops listening. No motion: listening is shown by
 * colour and words. */
const VOICE = {
  rec: null, where: '', err: null,
  api() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; },
  can() { return !!VOICE.api() && !App.tmp.voiceOff; },
  btn(where) {
    if (!VOICE.can()) return '';
    const on = !!VOICE.rec && VOICE.where === where, fid = (where === 'files' ? 'asf' : 'as') + '-mic';
    return '<button class="btn ghost voice-mic' + (on ? ' voice-on' : '') + '" data-act="voiceMic" data-where="' + esc(where) + '" data-fid="' + esc(fid) + '" aria-pressed="' + on + '"' +
      ' aria-label="' + (on ? 'Stop listening' : 'Speak instead of typing') + '" title="' + (on ? 'Listening: press to stop. Then press Send.' : 'Speak instead of typing: Chrome turns your voice into words (the audio goes to Google). Then press Send.') + '">' +
      icon('mic', 'ico-sm') + (on ? 'Stop' : 'Speak') + '</button>';  // 5-second test: an icon alone read as decoration (round 1); round 2 (4/4) asked for Stop on the red mic
  },
  /** While it listens, a line under the box says so (5-second test: "Listening…" on the button squeezed the box to a few words on a phone). */
  hint(where) { return VOICE.rec && VOICE.where === where && VOICE.can() ? '<div class="hint voice-hint" data-voice-hint role="status">Listening… speak, then press Stop. Nothing is sent until you press Send.</div>' : ''; },
  box(where) { return $(where === 'files' ? '[data-asf-box]' : '#overlay [data-assist-box]'); },
  /** The button and its line as they are now, without a redraw (a redraw would lose the place he is typing in). */
  paint() {
    $$('[data-act="voiceMic"]').forEach(b => {
      const where = b.dataset.where, html = VOICE.btn(where), row = b.parentNode, old = row && row.nextElementSibling && row.nextElementSibling.matches('[data-voice-hint]') ? row.nextElementSibling : null;
      if (old) old.remove();
      if (!html) { b.remove(); return; }
      const t = document.createElement('div'); t.innerHTML = html; const n = t.firstChild;
      const had = document.activeElement === b; b.replaceWith(n); if (had) n.focus();
      const h = VOICE.hint(where); if (h && row) row.insertAdjacentHTML('afterend', h);
    });
  },
  /** Stop listening and drop whatever is still on its way (Send, closing the panel). */
  cancel() {
    const r = VOICE.rec; if (!r) return;
    VOICE.rec = null; r.onresult = null; r.onerror = null; r.onend = null;
    try { r.abort(); } catch (e) { /* already stopped */ }
    VOICE.paint();
  }
};
Object.assign(Act, {
  voiceMic(el) {
    if (VOICE.rec) { const r = VOICE.rec; try { r.stop(); } catch (e) { VOICE.cancel(); } return; }  // a second press: stop, keep what it heard
    const where = el && el.dataset ? el.dataset.where : 'ed', box = VOICE.box(where), R = VOICE.api();
    if (!box || box.disabled || !R) return;
    const m = App.tmp.rosEd, evKey = App.tmp.assistF ? App.tmp.assistF.event : '';
    const conv = where === 'files' ? (evKey ? ASSISTF.conv(evKey) : null) : (m ? ASSIST.conv(m) : null);
    let r; try { r = new R(); } catch (e) { App.tmp.voiceOff = true; VOICE.paint(); return; }
    const base = box.value;
    r.lang = 'en-US'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = e => {
      let said = ''; for (let i = 0; i < e.results.length; i++) said += ' ' + ((e.results[i][0] || {}).transcript || '');
      const b = VOICE.box(where); if (!b) { VOICE.cancel(); return; }  // verifier: the panel closed another way (Esc on Edit rows): stop listening, change nothing
      const v = C.voiceJoin(base, said); b.value = v; if (conv) conv.draft = v;
    };
    r.onerror = e => { VOICE.err = C.voiceError(e && e.error); };
    r.onend = () => {
      const x = VOICE.err; VOICE.err = null; if (VOICE.rec === r) VOICE.rec = null;
      if (x && x.hide) App.tmp.voiceOff = true;
      VOICE.paint(); if (x && x.text) UI.toast(x.text, 'err');
      const b = VOICE.box(where); if (b && !b.disabled && !(x && !x.hide && x.text)) b.focus();  // back to the box: Enter sends
    };
    VOICE.rec = r; VOICE.where = where; VOICE.err = null;
    try { r.start(); } catch (e) { VOICE.rec = null; UI.toast(C.voiceError('').text, 'err'); return; }
    VOICE.paint();
  }
});
['assistSend', 'assistClose', 'assistFSend', 'assistFClose', 'assistOpen', 'assistFOpen'].forEach(a => { const f = Act[a]; Act[a] = function () { VOICE.cancel(); return f.apply(this, arguments); }; });
/* Bug-check: typing while it listens stops listening (what he typed is kept; a late result never writes over it). */
document.addEventListener('input', e => { const t = e.target; if (VOICE.rec && t && t.matches && t.matches('[data-asf-box], [data-assist-box]')) VOICE.cancel(); }, true);
