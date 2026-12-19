/* R-166 part 3 (decisions 2944–2948; docs/roadmap/scopes/R-166.md): Claude and training, in Extras › Training.
 * Draft with Claude (a session's Deck): one call; the deck it writes opens in Edit slides as a draft (DECK.openDraft): nothing is saved until
 * Save, Cancel keeps the deck as it was, the window's Undo brings the old slides back. What goes: the agenda without who leads, the
 * materials' text, the session's notes without a note on a student; pictures never (2944).
 * Draft next year's training: after the roll-over (Settings › Training Draft: <year> = due; a Needs you row), a window says what goes and
 * about what it costs; Claude proposes changes (C.trainYearStep on the server, at most 8 steps a press); the review shows them in groups
 * (Add, Cut, Move, More time, Less time, Change), each a card with its reason: Apply (one change, one Undo, C.trainYearApply) or Skip.
 * Where the review stands is the setting itself, saved with each card, so Undo takes a card back with its change. Done reviewing ends it. */
const TRAI = {
  on() { return C.aiOptions(App.M.settings).on; },
  state() { return C.trainDraftState(App.M.settings, App.M.year); },
  /* ---------- Draft with Claude: the deck */
  async deck(key) {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to change its deck.', 'err'); return; }
    const s = TRN.session(key); if (!s) return;
    if (!this.on()) { UI.toast('AI is turned off in Settings › General › AI (Claude).', 'err'); return; }
    const O = C.aiOptions(App.M.settings), n = C.trainSendCounts(s, C.trainingNotes(App.M, s));
    const files = [n.agenda ? 'The agenda: ' + plural(n.agenda, 'row') + ' (not who leads)' : 'No agenda yet'].concat(s.materials.slice(0, 6).map(x => x.title || 'A material'), n.notes ? [plural(n.notes, 'note') + (n.studentNotes ? ' (not the ' + plural(n.studentNotes, 'note') + ' on a student)' : '')] : []);
    AIWAIT.start({ title: 'Claude is drafting the deck', what: s.n + ' · ' + s.name, files, model: C.aiModelLabel(O.models.trainDeck), effort: O.effort.trainDeck });
    let r = null, err = '';
    try { r = await Api.aiTrainDeck({ session: key }); } catch (e) { err = String(e.message || e); }
    AIWAIT.end(err ? 'fail' : 'done');
    const open = AIWAIT.isOpen();
    if (err) { if (open) UI.closeModal(); UI.toast(err, 'err', 12000); return; }
    const go = () => DECK.openDraft(key, r);
    if (open || !$('#overlay')) go(); else UI.toast('Claude’s deck for ' + s.name + ' is ready.', '', 20000, { label: 'Open', run: go });
  },
  /* ---------- Draft next year's training */
  /** The Needs you row, the Training page's button: the review when there is one, else the window that starts the draft. */
  year() {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year.', 'err'); return; }
    const st = this.state();
    if (!st || st.state === 'done') { UI.toast('Next year’s training draft starts after the roll-over copies the plan.', ''); return; }
    if (st.state === 'review') return this.review();
    this.intro();
  },
  head(title) { return '<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="tyClose" aria-label="Close">' + icon('x') + '</button></div>'; },
  /** What goes, in counts, and about what it costs (the server checks again: over $3 it asks first, 2948). */
  intro() {
    const M = App.M, plan = TRN.plan(), O = C.aiOptions(M.settings);
    if (!plan.length) { UI.toast('The ' + M.year + ' plan has no sessions yet.', 'err'); return; }
    let rows = 0, notes = 0, chars = 0;
    plan.forEach(s => { const ns = C.trainingNotes(M, s); rows += s.agenda.length + s.materials.length + s.slides.length; notes += C.trainSendCounts(s, ns).notes; chars += C.trainSendText(s, ns, true).length; });
    const est = C.trainYearEstimate(chars, O.models.trainYear);
    UI.modal(this.head('Draft next year’s training') + '<div class="modal-b stack" data-ty-win="intro">' +
      '<p>Claude reads <b>' + esc(M.year) + '’s plan</b> (copied at the roll-over) and this year’s training notes, and suggests what to add, cut, move, or give more or less time, each with its reason. <b>Nothing changes until you apply it.</b></p>' +
      '<div class="ty-goes"><div class="lbl">What goes to Claude</div><ul><li>' + plural(plan.length, 'session') + ' with ' + plural(rows, 'agenda row, material and slide', 'agenda rows, materials and slides') + ' (titles and words)</li><li>' + plural(notes, 'training note') + '</li></ul>' +
      '<div class="lbl">Never</div><ul class="muted"><li>Who leads a row, notes on a student, students’ names, pictures, attendance</li></ul></div>' +
      '<div class="muted" data-fid="ty-cost">' + esc(C.aiModelLabel(O.models.trainYear) + ', ' + O.effort.trainYear + ' effort · about $' + Math.max(0.1, est.dollars).toFixed(2) + ' at most · up to ' + C.TRAIN_YEAR_STEPS + ' steps') + '</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="tyClose">Cancel</button><button class="btn primary" data-act="tyRun" data-fid="ty-run">Draft it</button></div>', { tag: 'trnyear' });
  },
  async run(ok) {
    if (App.readOnly()) return;
    const M = App.M, O = C.aiOptions(M.settings), plan = TRN.plan();
    AIWAIT.start({ title: 'Claude is drafting next year’s training', what: M.year + ': ' + plural(plan.length, 'session'), files: plan.map(s => s.n + ' · ' + s.name), model: C.aiModelLabel(O.models.trainYear), effort: O.effort.trainYear });
    let r = null, err = '';
    try { r = await Api.aiTrainYear({ ok: !!ok }); } catch (e) { err = String(e.message || e); }
    AIWAIT.end(err ? 'fail' : 'done');
    const open = AIWAIT.isOpen();
    if (err) { if (open) UI.closeModal(); UI.toast(err, 'err', 12000); return; }
    if (r.ask) {  // 2948: over $3 asks first
      if (open || !$('#overlay')) return this.ask(r.dollars);
      return UI.toast('Next year’s training draft needs your OK first.', '', 20000, { label: 'Open', run: () => this.ask(r.dollars) });
    }
    const st = { state: 'review', cards: r.cards || [], done: {}, made: {}, at: App.now(), cost: r.cost || 0, summary: r.summary || '' };
    Store.commit('Next year’s training draft', tx => this.put(tx, st));
    App.tmp.ty = { line: [r.seconds ? r.seconds + ' s' : '', C.aiMoney(r.cost || 0)].filter(Boolean).join(' · '), errs: {} };
    if (open || !$('#overlay')) this.review(); else UI.toast('Next year’s training draft is ready.', '', 20000, { label: 'Open', run: () => this.review() });
  },
  ask(dollars) {
    UI.modal(this.head('Draft next year’s training') + '<div class="modal-b stack" data-ty-win="ask"><p>This draft is estimated at <b>about $' + esc(Number(dollars).toFixed(2)) + '</b>, over the $' + C.TRAIN_ASK_OVER + ' the app asks about first.</p><p class="muted">A long plan or many notes cost more. You can also set its effort lower in Settings › General › AI (Claude).</p></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="tyClose">Cancel</button><button class="btn primary" data-act="tyRunOk" data-fid="ty-runok">Draft it anyway</button></div>', { tag: 'trnyear' });
  },
  /** The setting (the review's state) in a change. */
  put(tx, st) {
    const k = C.TRAIN_DRAFT_PREFIX + App.M.year, v = st.state === 'review' ? C.trainDraftValue(st) : st.state;
    if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: 'Extras › Training › Draft next year’s training: where its review stands. The app keeps this.' });
  },
  /** The review: the cards in their groups, each with its reason and Apply / Skip; Undo on the newest you applied or skipped. */
  review(focus) {
    const st = this.state(); if (!st || st.state !== 'review') { this.close(); return; }
    const t = App.tmp.ty = App.tmp.ty || { summary: '', line: '', errs: {} }, ids = Object.keys(st.done), top = Store.undo[Store.undo.length - 1], steps = t.steps || {};
    const lastId = Object.keys(steps).filter(k => top && steps[k] === top)[0] || '';  // Undo follows the app's own Undo: on the card whose change is the newest
    const left = st.cards.filter(c => !st.done[c.id]), applied = ids.filter(k => st.done[k] === 'applied').length, skipped = ids.length - applied;
    const card = c => {
      const d = st.done[c.id], err = t.errs[c.id] || '';
      const tag = d === 'applied' ? '<span class="tag ok">Applied</span>' : d === 'skipped' ? '<span class="tag">Skipped</span>' : '';
      const btns = d ? (c.id === lastId ? '<button class="btn sm ghost" data-act="tyUndo" data-card="' + esc(c.id) + '" data-fid="ty-undo-' + esc(c.id) + '">' + icon('undo', 'ico-sm') + 'Undo</button>' : '') :
        '<button class="btn sm" data-act="tyApply" data-card="' + esc(c.id) + '" data-fid="ty-apply-' + esc(c.id) + '">Apply</button><button class="btn sm ghost" data-act="tySkip" data-card="' + esc(c.id) + '" data-fid="ty-skip-' + esc(c.id) + '">Skip</button>';
      return '<div class="assist-card ty-card" data-ty-card="' + esc(c.id) + '" data-state="' + esc(d || 'waiting') + '"><div class="ty-what"><b>' + esc(c.what) + '</b> ' + tag + '</div>' +
        (c.why ? '<div class="muted ty-why">Why: ' + esc(c.why) + '</div>' : '') + (err ? '<div class="ty-err" role="alert">' + esc(err) + '</div>' : '') + (btns ? '<div class="row ty-btns">' + btns + '</div>' : '') + '</div>';
    };
    const groups = C.trainDraftGroups(st.cards).map(g => '<section class="ty-group" data-ty-group="' + esc(g.group) + '"><h3 class="trn-h">' + esc(g.group) + ' <span class="muted">' + g.cards.length + '</span></h3>' + g.cards.map(card).join('') + '</section>').join('');
    const sum = st.cards.length ? plural(st.cards.length, 'change') + ' · ' + (left.length ? left.length + ' to apply or skip' : 'all done') + (applied ? ' · ' + applied + ' applied' : '') + (skipped ? ' · ' + skipped + ' skipped' : '') : 'Claude suggests no changes: the plan stays as it is.';
    UI.modal(this.head('Next year’s training draft · ' + App.M.year) + '<div class="modal-b stack ty-review" data-ty-win="review">' +
      '<div><b data-fid="ty-sum">' + esc(sum) + '</b>' + (t.line ? ' <span class="muted">' + esc(t.line) + '</span>' : '') + '</div>' +
      (st.summary ? '<div class="muted ty-summary">' + esc(st.summary) + '</div>' : '') + groups + '</div>' +
      '<div class="modal-f">' + (left.length > 1 ? '<button class="btn" data-act="tyApplyAll" data-fid="ty-all">Apply all ' + left.length + '</button>' : '') + '<span class="grow"></span>' +
      '<button class="btn" data-act="tyClose" data-fid="ty-close">Close</button><button class="btn primary" data-act="tyDone" data-fid="ty-done">Done reviewing</button></div>', { wide: true, sticky: true, tag: 'trnyear' });
    const f = focus && $('#overlay ' + focus) || $('#overlay [data-act="tyApply"]') || $('#overlay [data-fid="ty-done"]'); if (f) f.focus();
  },
  /** Apply one card: its change and the review's state in one save (one Undo). → true when applied. */
  apply(id) {
    const st = this.state(); if (!st || st.state !== 'review' || st.done[id]) return false;
    const c = st.cards.find(x => x.id === id); if (!c) return false;
    const used = [], res = C.trainYearApply(TRN.plan(), c, { made: st.made, now: App.now(), year: App.M.year, newKey: table => { const k = H.newKey(table, used); used.push(k); return k; } });
    const t = App.tmp.ty = App.tmp.ty || { errs: {} };
    if (res.err) { t.errs[id] = res.err; return false; }
    delete t.errs[id];
    const ref = c.tool === 'add_session' ? this.newRef(st, c) : '';
    Store.commit('Training draft: ' + c.what.slice(0, 60), tx => {
      res.ops.forEach(o => { if (o.op === 'put') tx.put(o.table, o.row); else if (o.op === 'del') tx.del(o.table, o.key); else tx.patch(o.table, o.key, o.patch); });
      const next = Object.assign({}, st, { done: Object.assign({}, st.done, { [id]: 'applied' }), made: Object.assign({}, st.made, ref && res.made ? { [ref]: res.made } : {}) });
      this.put(tx, next);
    });
    (t.steps = t.steps || {})[id] = Store.undo[Store.undo.length - 1];
    return true;
  },
  /** An added session's NEW key, as Claude was told it (NEW1, NEW2… in the order the add_session cards came). */
  newRef(st, c) { let n = 0, out = ''; st.cards.forEach(x => { if (x.tool === 'add_session') { n++; if (x === c) out = 'NEW' + n; } }); return out; },
  skip(id) {
    const st = this.state(); if (!st || st.state !== 'review' || st.done[id]) return;
    Store.commit('Training draft: skip a change', tx => this.put(tx, Object.assign({}, st, { done: Object.assign({}, st.done, { [id]: 'skipped' }) })));
    const t = App.tmp.ty = App.tmp.ty || { errs: {} }; delete t.errs[id]; (t.steps = t.steps || {})[id] = Store.undo[Store.undo.length - 1];
  },
  close() { delete App.tmp.ty; UI.closeModal(); }
};

Object.assign(Act, {
  trnDeckAi(el) { TRAI.deck(el.dataset.session); },
  trnYear() { TRAI.year(); },
  tyClose() { TRAI.close(); },
  tyRun() { TRAI.run(false); },
  tyRunOk() { TRAI.run(true); },
  tyApply(el) { const id = el.dataset.card; const ok = TRAI.apply(id); TRAI.review(ok ? '' : '[data-fid="ty-apply-' + H.css(id) + '"]'); },
  tySkip(el) { TRAI.skip(el.dataset.card); TRAI.review(); },
  tyApplyAll() {
    const st = TRAI.state(); if (!st || st.state !== 'review') return;
    let n = 0, no = 0;
    st.cards.filter(c => !st.done[c.id]).forEach(c => { if (TRAI.apply(c.id)) n++; else no++; });
    TRAI.review(); UI.toast(plural(n, 'change') + ' applied' + (no ? '; ' + no + ' can’t be (each says why)' : '') + '. Undo takes them back one at a time.', '', 8000);
  },
  tyUndo(el) { const t = App.tmp.ty, id = el.dataset.card; if (!t || !t.steps || !t.steps[id] || Store.undo[Store.undo.length - 1] !== t.steps[id]) return; Store.undoStep(); delete t.steps[id]; TRAI.review(); },
  tyDone() {
    const st = TRAI.state(); if (!st) { TRAI.close(); return; }
    Store.commit('Next year’s training: done reviewing', tx => TRAI.put(tx, { state: 'done' }));
    TRAI.close(); UI.toast('Done reviewing next year’s training.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
