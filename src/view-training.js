/* R-166 part 1 (decisions 2935–2950): Extras › Training, and the Training strip on an event's page.
 * This year's plan as sessions (a topic you teach), each with its agenda rows and its materials (Google Drive links), the events it is
 * on and the scratch pad's notes that follow it (on its events or with its tags). The rules (order, minutes, what an event holds, the
 * roll-over copy) are core's (C.trainingPlan, C.trainingFor, C.trainingDaysAtGlance, C.trainingNotes, C.trainingMove); this file only
 * draws them and saves through Store (the save chip, Undo, Save to Sheet). The deck (Edit slides…, Present) is view-deck.js (part 2); Claude is part 3.
 * Who leads an agenda row is yours: it never goes to Claude (2938). */
const TRN = {
  S: 'Training Sessions', I: 'Training Items',
  plan() { return C.trainingPlan(App.M, App.M.year); },
  session(key) { return this.plan().find(s => s.key === key) || null; },
  /** The words for an event a session is on: "Training day 2 · Sat Aug 8" or "Fri Nov 20 · East Playoff". */
  evLabel(ev) { return C.noteOnLabel(App.M, { eventKey: ev.key }); },
  close() { delete App.tmp.trn; UI.closeModal(); },
  head(title) { return '<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="trnCancel" aria-label="Close">' + icon('x') + '</button></div>'; },
  foot(main, label, back) {
    return '<div class="modal-f">' + (back ? '<button class="btn" data-act="trnBack" data-fid="trn-back">Back</button>' : '') + '<span class="grow"></span><button class="btn" data-act="trnCancel">Cancel</button>' +
      '<button class="btn primary" data-act="' + esc(main) + '" data-fid="trn-save">' + esc(label) + '</button></div>';
  },
  why(text) { const w = $('#overlay [data-trn-why]'); if (w) w.textContent = text; },
  /** Keep what is typed in the window's boxes (a redraw keeps it). */
  grab() {
    const t = App.tmp.trn; if (!t) return;
    $$('#overlay [data-trn-f]').forEach(x => { t.f[x.dataset.trnF] = x.value; });
  },
  /* ---------- a session: New session / Edit session (name, tags, the events it is on) */
  openSession(key) {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to change its training.', 'err'); return; }
    const s = key ? this.session(key) : null; if (key && !s) return;
    App.tmp.trn = { kind: 'session', key: key || '', f: { name: s ? s.name : '', tags: s ? s.tags.map(g => '#' + g).join(' ') : '', q: '' }, on: s ? s.eventKeys.slice() : [] };
    this.drawSession('[data-trn-f="name"]');
  },
  drawSession(focus) {
    const t = App.tmp.trn, M = App.M, today = M.now.slice(0, 10);
    const evs = M.events.filter(e => !e.boardOnly);
    const train = evs.filter(e => e.type === 'Training').sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const games = evs.filter(e => e.type !== 'Training');
    const coming = games.filter(e => String(e.date) >= today).sort((a, b) => String(a.date).localeCompare(String(b.date))), past = games.filter(e => String(e.date) < today).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const box = e => '<label class="check trn-ev" data-pick-text="' + esc((this.evLabel(e) + ' ' + e.name).toLowerCase()) + '"><input type="checkbox" data-change="trnOnEvent" data-key="' + esc(e.key) + '"' + (t.on.indexOf(e.key) >= 0 ? ' checked' : '') + '>' +
      '<span>' + esc(e.type === 'Training' ? this.evLabel(e) : e.name) + (e.type === 'Training' ? '' : ' <span class="muted">' + esc(C.fmtDate(e.date)) + (e.cancelled ? ' · cancelled' : '') + '</span>') + '</span></label>';
    const group = (name, list) => list.length ? '<div class="trn-evg" data-pick-group><div class="lbl">' + esc(name) + '</div>' + list.map(box).join('') + '</div>' : '';
    UI.modal(this.head(t.key ? 'Edit the session' : 'New session') + '<div class="modal-b stack" data-trn-win="session">' +
      '<label class="field">Name <span class="muted">a topic you teach</span><input class="inp" data-trn-f="name" data-fid="trn-name" maxlength="120" autocomplete="off" value="' + esc(t.f.name) + '"></label>' +
      '<label class="field">Tags <span class="muted">optional: scratch pad notes with these #tags show on the session</span><input class="inp" data-trn-f="tags" data-fid="trn-tags" autocomplete="off" spellcheck="false" value="' + esc(t.f.tags) + '"></label>' +
      '<div class="field"><span>On <span class="muted">' + (t.on.length ? plural(t.on.length, 'event') + ' ticked' : 'optional: the training days, scrimmages or games it is taught at') + '</span></span>' +
        '<input class="inp sm" type="search" data-trn-f="q" data-trn-find data-fid="trn-find" autocomplete="off" spellcheck="false" placeholder="Find an event…" aria-label="Find an event" value="' + esc(t.f.q) + '">' +
        '<div class="trn-evlist">' + group('Training days', train) + group('Coming up', coming) + group('Earlier this year', past) + (evs.length ? '' : '<div class="muted">No events this school year yet.</div>') + '</div>' +
        '<div class="muted" data-pick-none hidden>Nothing matches.</div></div>' +
      '<div class="muted" data-trn-why aria-live="polite"></div></div>' + this.foot('trnSaveSession', t.key ? 'Save the session' : 'Add the session'), { sticky: true, tag: 'trn' });
    this.after(focus);
  },
  after(focus) {
    const fi = $('#overlay [data-trn-find]');
    if (fi) { fi.addEventListener('input', () => { if (App.tmp.trn) App.tmp.trn.f.q = fi.value; this.filter(); }); this.filter(); }
    $$('#overlay input[data-trn-f]:not([data-trn-find]), #overlay textarea[data-trn-f]').forEach(x => x.addEventListener('keydown', e => {
      if (e.key === 'Enter' && x.tagName === 'INPUT' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); const b = $('#overlay [data-fid="trn-save"]'); if (b) b.click(); }
    }));
    const f = focus && $('#overlay ' + focus); if (f) { f.focus(); if (f.setSelectionRange && f.value) f.setSelectionRange(f.value.length, f.value.length); }
  },
  filter() {
    const q = String(((App.tmp.trn || {}).f || {}).q || '').toLowerCase().trim(); let any = false;
    $$('#overlay [data-pick-group]').forEach(g => { let n = 0; g.querySelectorAll('[data-pick-text]').forEach(b => { const hit = !q || b.dataset.pickText.indexOf(q) >= 0; b.hidden = !hit; if (hit) n++; }); g.hidden = !n; if (n) any = true; });
    const none = $('#overlay [data-pick-none]'); if (none) none.hidden = any || !$$('#overlay [data-pick-group]').length;
  },
  saveSession() {
    const t = App.tmp.trn; if (!t) return; this.grab();
    const name = String(t.f.name || '').replace(/\s+/g, ' ').trim();
    if (!name) { this.why('Give the session a name.'); const n = $('#overlay [data-trn-f="name"]'); if (n) n.focus(); return; }
    const now = App.now(), M = App.M;
    if (t.key) {
      const cur = Store.get(this.S, t.key); if (!cur) { this.close(); return; }
      const row = C.trainingSessionRow({ key: t.key, year: cur['School Year'], order: cur.Order, name, eventKeys: t.on, tags: t.f.tags, now });
      const patch = {}; ['Name', 'Event Keys', 'Tags'].forEach(k => { if (String(cur[k] || '') !== String(row[k])) patch[k] = row[k]; });
      if (!Object.keys(patch).length) { this.close(); return; }
      patch['Changed At'] = row['Changed At'];
      Store.commit('Change a training session', tx => tx.patch(this.S, t.key, patch));
      this.close(); UI.toast('Session saved.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
      return;
    }
    const key = H.newKey(this.S), order = this.plan().reduce((m, s) => Math.max(m, s.order), 0) + 1;
    App.ui.trnOpen = key; App.persistUI();  // the new session opens (set before the commit draws the page)
    Store.commit('Add a training session', tx => tx.put(this.S, C.trainingSessionRow({ key, year: M.year, order, name, eventKeys: t.on, tags: t.f.tags, now })));
    this.close(); UI.toast('Session added. Add its agenda and materials.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Remove a session with its agenda, materials and slides (one Undo). */
  removeSession(key) {
    const r = Store.get(this.S, key); if (!r || App.readOnly()) return;
    const items = (App.M.training.items || []).filter(x => x.session === key);
    Store.commit('Remove a training session', tx => { items.forEach(x => tx.del(this.I, x.key)); tx.del(this.S, key); });
    UI.toast('Session removed' + (items.length ? ' with its ' + plural(items.length, 'row') : '') + '. Undo brings it back.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Move a session, or an item among its own kind, up or down (one Undo). */
  move(table, list, key, dir) {
    const p = C.trainingMove(list, key, dir); if (!p.length) return;
    Store.commit(table === this.S ? 'Move a training session' : 'Move a training row', tx => p.forEach(x => tx.patch(table, x.key, { Order: x.order })));
  },
  /* ---------- an agenda row */
  openAgenda(session, key) {
    if (App.readOnly()) return;
    const s = this.session(session); if (!s) return;
    const x = key ? s.agenda.find(a => a.key === key) : null; if (key && !x) return;
    App.tmp.trn = { kind: 'agenda', session, key: key || '', f: { time: x ? x.time : '', minutes: x && x.minutes ? String(x.minutes) : '', title: x ? x.title : '', leads: x ? x.leads : '', notes: x ? x.notes : '' } };
    const f = App.tmp.trn.f;
    UI.modal(this.head(key ? 'Change the agenda row' : 'Add an agenda row') + '<div class="modal-b stack" data-trn-win="agenda">' +
      '<div class="muted">' + esc(s.n + ' · ' + s.name) + '</div>' +
      '<label class="field">What<input class="inp" data-trn-f="title" data-fid="trn-title" maxlength="200" autocomplete="off" value="' + esc(f.title) + '"></label>' +
      '<div class="row trn-two"><label class="field">Time <span class="muted">optional</span><input class="inp" data-trn-f="time" data-fid="trn-time" maxlength="20" autocomplete="off" value="' + esc(f.time) + '"></label>' +
        '<label class="field">Minutes<input class="inp" type="number" min="0" max="600" step="5" data-trn-f="minutes" data-fid="trn-min" value="' + esc(f.minutes) + '"></label></div>' +
      '<label class="field">Who leads <span class="muted">yours only: never sent to Claude</span><input class="inp" data-trn-f="leads" data-fid="trn-leads" maxlength="80" autocomplete="off" value="' + esc(f.leads) + '"></label>' +
      '<label class="field">Notes <span class="muted">optional</span><textarea class="inp" rows="2" data-trn-f="notes" data-fid="trn-notes" maxlength="2000">' + esc(f.notes) + '</textarea></label>' +
      '<div class="muted" data-trn-why aria-live="polite"></div></div>' + this.foot('trnSaveItem', key ? 'Save the row' : 'Add the row'), { sticky: true, tag: 'trn' });
    this.after('[data-trn-f="title"]');
  },
  /* ---------- a material: a Drive link, pasted or picked from PiRaiders › Training */
  openMaterial(session, key) {
    if (App.readOnly()) return;
    const s = this.session(session); if (!s) return;
    const x = key ? s.materials.find(a => a.key === key) : null; if (key && !x) return;
    App.tmp.trn = { kind: 'material', session, key: key || '', f: { title: x ? x.title : '', link: x ? x.link : '' }, step: '', pick: null };
    this.drawMaterial('[data-trn-f="' + (key ? 'title' : 'link') + '"]');
  },
  drawMaterial(focus) {
    const t = App.tmp.trn; if (!t) return;
    if (t.step === 'pick') return this.drawPick();
    const s = this.session(t.session) || { n: '', name: '' }, f = t.f;
    UI.modal(this.head(t.key ? 'Change the material' : 'Add a material') + '<div class="modal-b stack" data-trn-win="material">' +
      '<div class="muted">' + esc(s.n + ' · ' + s.name) + '</div>' +
      '<label class="field">Drive link <span class="muted">a Google Doc, Slides, Sheet, Form, file or folder</span><input class="inp" data-trn-f="link" data-fid="trn-link" autocomplete="off" spellcheck="false" placeholder="https://docs.google.com/…" value="' + esc(f.link) + '"></label>' +
      '<div class="row" style="gap:8px;align-items:center"><span class="muted">or</span><button class="btn sm" data-act="trnPick" data-fid="trn-pick">' + icon('drive', 'ico-sm') + 'Pick from PiRaiders › Training…</button></div>' +
      '<label class="field">Name <span class="muted">optional: blank, it’s called by its kind (Doc, Slides…)</span><input class="inp" data-trn-f="title" data-fid="trn-title" maxlength="200" autocomplete="off" value="' + esc(f.title) + '"></label>' +
      '<div class="muted" data-trn-why aria-live="polite"></div></div>' + this.foot('trnSaveItem', t.key ? 'Save the material' : 'Add the material'), { sticky: true, tag: 'trn' });
    this.after(focus);
  },
  /** Pick from PiRaiders › Training…: the folder (made on first use), one folder at a time, in the same window with Back. */
  async browse(folder) {
    const t = App.tmp.trn; if (!t) return;
    this.grab(); t.step = 'pick'; t.pick = { busy: true }; this.drawPick();
    let r;
    try {
      if (!folder) { const tf = await Api.trainingFolder(); if (!tf || !tf.folder) throw new Error((tf && tf.message) || 'The Training folder can’t be opened.'); t.home = tf.folder.id; folder = tf.folder.id; }
      r = await Api.mediaImportBrowse({ folder });
    } catch (e) { r = { message: String(e.message || e) }; }
    const cur = App.tmp.trn; if (!cur || cur.step !== 'pick') return;
    cur.pick = Object.assign({ busy: false }, r && r.folder ? r : { message: (r && r.message) || 'That folder can’t be opened.' });
    this.drawPick();
  },
  drawPick() {
    const t = App.tmp.trn, p = t.pick || {};
    const up = p.up && p.folder && p.folder.id !== t.home ? '<button class="btn xs ghost" data-act="trnPickOpen" data-id="' + esc(p.up.id) + '">↑ ' + esc(p.up.name) + '</button>' : '';
    UI.modal(this.head('Pick a material') + '<div class="modal-b stack" data-trn-win="pick">' +
      (p.busy ? '<div class="muted">Opening the Training folder…</div>' : p.message ? '<div class="note bad">' + esc(p.message) + '</div>' :
        '<div class="row" style="gap:8px;align-items:center">' + up + '<b>' + esc(p.folder ? p.folder.name : '') + '</b></div>' +
        '<div class="mimp-browse trn-browse">' + (p.folders || []).map(f => '<button class="mimp-folder" data-act="trnPickOpen" data-id="' + esc(f.id) + '">' + icon('drive', 'ico-sm') + esc(f.name) + '</button>').join('') +
        (p.files || []).map(f => '<button class="trn-file" data-act="trnPickFile" data-url="' + esc(f.url) + '" data-name="' + esc(f.name) + '"' + (f.refused || !f.url ? ' disabled' : '') + '>' + icon('doc', 'ico-sm') + esc(f.name) + '</button>').join('') +
        (!(p.folders || []).length && !(p.files || []).length ? '<div class="empty">This folder is empty. Put your training files in it in Drive, then come back.</div>' : '') + '</div>' +
        (p.folder && p.folder.url ? '<button class="linkish" data-act="trnPickFile" data-url="' + esc(p.folder.url) + '" data-name="' + esc(p.folder.name) + '">Use this whole folder</button>' : '')) + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="trnBack" data-fid="trn-back">Back</button><span class="grow"></span><button class="btn" data-act="trnCancel">Cancel</button></div>', { wide: true, sticky: true, tag: 'trn' });
  },
  /** Save an agenda row or a material (new or changed). */
  saveItem() {
    const t = App.tmp.trn; if (!t) return; this.grab();
    const s = this.session(t.session); if (!s) { this.close(); return; }
    const f = t.f, kind = t.kind === 'material' ? 'Material' : 'Agenda';
    if (kind === 'Agenda' && !String(f.title || '').trim()) { this.why('Say what the row is.'); const n = $('#overlay [data-trn-f="title"]'); if (n) n.focus(); return; }
    if (kind === 'Material') {
      const L = C.trainingLink(f.link);
      if (!L.ok) { this.why('Paste a Google Drive link (a Doc, Slides, Sheet, Form, file or folder), or pick one from the Training folder.'); const n = $('#overlay [data-trn-f="link"]'); if (n) n.focus(); return; }
      if (!String(f.title || '').trim()) f.title = L.kind;
    }
    const list = kind === 'Material' ? s.materials : s.agenda;
    if (t.key) {
      const cur = Store.get(this.I, t.key); if (!cur) { this.close(); return; }
      const row = C.trainingItemRow(Object.assign({}, { key: t.key, session: s.key, kind, order: cur.Order }, f));
      const cols = kind === 'Material' ? ['Title', 'Link'] : ['Time', 'Minutes', 'Title', 'Leads', 'Notes'];
      const patch = {}; cols.forEach(k => { if (String(cur[k] === undefined || cur[k] === null ? '' : cur[k]) !== String(row[k])) patch[k] = row[k]; });
      if (!Object.keys(patch).length) { this.close(); return; }
      Store.commit(kind === 'Material' ? 'Change a training material' : 'Change an agenda row', tx => tx.patch(this.I, t.key, patch));
      this.close(); UI.toast('Saved.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
      RETIRE.auto(C.materialRetireList(App.M, cur, Store.get(this.I, t.key)));  // Q-053: a material changed to another file: the old one retires by itself
      return;
    }
    const key = H.newKey(this.I), order = list.reduce((m, x) => Math.max(m, x.order), 0) + 1;
    Store.commit(kind === 'Material' ? 'Add a training material' : 'Add an agenda row', tx => tx.put(this.I, C.trainingItemRow(Object.assign({}, f, { key, session: s.key, kind, order }))));
    this.close(); UI.toast(kind === 'Material' ? 'Material added.' : 'Agenda row added.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  removeItem(key) {
    const r = Store.get(this.I, key); if (!r || App.readOnly()) return;
    Store.commit('Remove a training row', tx => tx.del(this.I, key));
    UI.toast('Removed. Undo brings it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    RETIRE.auto(C.materialRetireList(App.M, r, null));  // Q-053: a removed material's file retires by itself
  },
  /** Q-053: a material's file is retired (from Settings › Retired Files), and may it be retired by hand (a Drive file, not a folder or a link elsewhere; the four folders on). */
  retired(x) { const id = C.driveFileId(x && x.link); return !!id && !!C.retiredIds(App.M.settings)[id]; },
  retirable(x) { const L = C.trainingLink(x && x.link); return L.ok && L.kind !== 'Folder' && !!C.driveFileId(x.link) && C.dlOn(App.M.settings) && !this.retired(x); },
  /** Q-053: Retire in a material's … (by hand, nothing replaces it): its file retires and it stays on the session with a Retired tag. */
  retireItem(key) {
    const r = Store.get(this.I, key), id = r ? C.driveFileId(r.Link) : ''; if (!id || App.readOnly()) return;
    RETIRE.run([{ id, name: r.Title || 'Training material', what: 'material' }]);
  },
  /** What a session holds, in one line: "5 agenda rows (90 min) · 3 materials · 6 notes". */
  counts(s, notes) {
    return [s.agenda.length ? plural(s.agenda.length, 'agenda row') + (s.minutes ? ' (' + s.minutes + ' min)' : '') : 'no agenda yet', plural(s.materials.length, 'material'), s.slides && s.slides.length ? plural(s.slides.length, 'slide') : '', notes ? plural(notes, 'note') : ''].filter(Boolean).join(' · ');
  },
  /** The Training strip on an event's page (2937): each session on this event, its counts and Open in Training. '' when none. */
  strip(ev) {
    const list = ev ? C.trainingFor(App.M, ev.key) : []; if (!list.length) return '';
    return list.map(s => '<div class="note row trn-strip" data-trn-strip="' + esc(s.key) + '">' + icon('users', 'ico-sm') + '<span><b>Training: ' + esc(s.n + ' · ' + s.name) + '</b> <span class="muted">' + esc(this.counts(s, 0)) + '</span></span><span class="grow"></span>' +
      '<button class="btn sm" data-act="trnGo" data-key="' + esc(s.key) + '" data-fid="trn-strip-' + esc(s.key) + '">Open in Training</button></div>').join('');
  }
};

Views['x-training'] = {
  render() {
    const M = App.M, ro = App.readOnly(), plan = TRN.plan(), days = C.trainingDaysAtGlance(M);
    const open = plan.some(s => s.key === App.ui.trnOpen) ? App.ui.trnOpen : '';
    const dayLine = '<div class="trn-days" data-fid="trn-days"><span class="lbl">Training days</span>' + (days.length ? days.map(d =>
      '<button class="trn-day linkish" data-act="openEvent" data-event="' + esc(d.key) + '">' + esc(d.label + ' · ' + C.fmtDate(d.date)) + '</button><span class="muted">' + (d.cancelled ? 'cancelled' : d.came ? d.came + ' came' : '') + '</span>').join('') :
      '<span class="muted">None this school year yet: add one in Events (type Training).</span>') + '</div>';
    const card = s => {
      const notes = C.trainingNotes(M, s), isOpen = s.key === open, on = s.events.map(e => '<button class="linkish" data-act="openEvent" data-event="' + esc(e.key) + '">' + esc(TRN.evLabel(e)) + '</button>').join(', ');
      const more = ro ? '' : '<button class="btn sm icon-only" data-act="trnMore" data-key="' + esc(s.key) + '" data-fid="trn-more-' + esc(s.key) + '" aria-haspopup="true" aria-label="More for this session" title="Edit, move, remove">…</button>';
      const headBtn = '<button class="trn-name" data-act="trnToggle" data-key="' + esc(s.key) + '" aria-expanded="' + isOpen + '" data-fid="trn-open-' + esc(s.key) + '">' + esc(s.n + ' · ' + s.name) + '</button>';
      const meta = '<div class="trn-meta muted">' + (on ? 'On: ' + on : 'Not on an event yet') + (s.tags.length ? ' · ' + esc(s.tags.map(g => '#' + g).join(' ')) : '') + '</div>';
      if (!isOpen) return '<section class="panel trn-card" data-find-row data-trn="' + esc(s.key) + '"><div class="panel-h">' + '<div class="trn-hd">' + headBtn + meta + '</div><span class="grow"></span><span class="muted trn-sum">' + esc(TRN.counts(s, notes.length)) + '</span>' + more + '</div></section>';
      const rowMore = (x, list) => ro ? '' : '<button class="btn xs icon-only" data-act="trnItemMore" data-key="' + esc(x.key) + '" data-session="' + esc(s.key) + '" data-fid="trn-im-' + esc(x.key) + '" aria-haspopup="true" aria-label="More for ' + esc(x.title || 'this row') + '" title="Change, move, remove">…</button>';
      const agenda = s.agenda.length ? '<div class="trn-agenda"><div class="trn-arow trn-ahead muted" aria-hidden="true"><span>Time</span><span>What</span><span>Minutes</span><span>Who leads</span><span></span></div>' + s.agenda.map(x => '<div class="trn-arow" data-trn-item="' + esc(x.key) + '"><span class="trn-time">' + esc(x.time) + '</span><span class="trn-what"><b>' + esc(x.title) + '</b>' + (x.notes ? '<span class="muted">' + esc(x.notes) + '</span>' : '') + '</span>' +
        '<span class="trn-min">' + (x.minutes ? x.minutes + ' min' : '') + '</span><span class="muted trn-leads">' + esc(x.leads) + '</span>' + rowMore(x) + '</div>').join('') + '</div>' : '<div class="muted">No agenda yet.</div>';
      const mats = s.materials.length ? '<div class="trn-mats">' + s.materials.map(x => { const L = C.trainingLink(x.link); return '<div class="trn-mat" data-trn-item="' + esc(x.key) + '">' + icon(L.kind === 'Folder' ? 'drive' : 'doc', 'ico-sm') +
        (L.ok ? '<a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.title || L.kind) + '</a>' : '<span>' + esc(x.title) + '</span>') + '<span class="muted">' + esc(L.kind) + '</span>' + (TRN.retired(x) ? tag('Retired', 'outline') : '') + '<span class="grow"></span>' + rowMore(x) + '</div>'; }).join('') + '</div>' : '<div class="muted">No materials yet.</div>';
      const nlist = notes.length ? '<div class="nt-list">' + notes.slice(0, 5).map(n => NOTE.item(n, { date: true })).join('') + '</div>' + (notes.length > 5 ? '<div class="muted">' + (notes.length - 5) + ' more in Extras › Scratch pad.</div>' : '') :
        '<div class="muted">No notes yet. Notes on its events' + (s.tags.length ? ' or tagged ' + esc(s.tags.map(g => '#' + g).join(' ')) : '') + ' show here (press N to write one).</div>';
      // R-166 part 2 (2940–2943): the deck: its slides' headings in order, Edit slides… and Present (Present also in a closed year)
      const deck = s.slides.length ? '<ol class="trn-deck" data-fid="trn-deck-' + esc(s.key) + '">' + s.slides.map(x => { const v = C.trainingSlide(x); return '<li><span>' + esc(x.title || 'Untitled') + '</span> <span class="muted">' + esc(v.layout) + '</span></li>'; }).join('') + '</ol>' :
        '<div class="muted">No slides yet.' + (ro ? '' : ' Press Edit slides… to make a deck you can present here.') + '</div>';
      const deckBtns = (ro ? '' : '<button class="btn sm" data-act="trnSlides" data-session="' + esc(s.key) + '" data-fid="trn-slides-' + esc(s.key) + '">' + icon('edit', 'ico-sm') + 'Edit slides…</button>') +
        (ro || !TRAI.on() ? '' : '<button class="btn sm" data-act="trnDeckAi" data-session="' + esc(s.key) + '" data-fid="trn-deckai-' + esc(s.key) + '" title="Claude writes the slides from the agenda, materials and notes; you check them in Edit slides">' + icon('spark', 'ico-sm') + (s.slides.length ? 'Redraft with Claude…' : 'Draft with Claude…') + '</button>') +
        (s.slides.length ? '<button class="btn sm" data-act="trnPresent" data-session="' + esc(s.key) + '" data-fid="trn-present-' + esc(s.key) + '">' + icon('film', 'ico-sm') + 'Present</button>' : '');
      const sec = (title, n, add, body) => '<div class="trn-sec"><div class="trn-sech"><h3 class="trn-h">' + esc(title) + '</h3>' + (n ? '<span class="muted">' + esc(n) + '</span>' : '') + '<span class="grow"></span>' + add + '</div>' + body + '</div>';
      const addBtn = (act, label, fid) => ro ? '' : '<button class="btn sm" data-act="' + esc(act) + '" data-session="' + esc(s.key) + '" data-fid="' + esc(fid) + '">' + icon('plus', 'ico-sm') + label + '</button>';
      return '<section class="panel trn-card open" data-find-row data-trn="' + esc(s.key) + '"><div class="panel-h"><div class="trn-hd">' + headBtn + meta + '</div><span class="grow"></span>' + more + '</div><div class="panel-b trn-body">' +
        sec('Agenda', s.agenda.length ? s.minutes + ' min' : '', addBtn('trnAgendaAdd', 'Add a row', 'trn-agenda-add'), agenda) +
        sec('Materials', s.materials.length ? String(s.materials.length) : '', addBtn('trnMatAdd', 'Add a material', 'trn-mat-add'), mats) +
        sec('Deck', s.slides.length ? plural(s.slides.length, 'slide') : '', deckBtns, deck) +
        sec('Notes', notes.length ? String(notes.length) : '', '', nlist) + '</div></section>';
    };
    const body = plan.length ? plan.map(card).join('') : '<div class="empty-line muted">No training plan for ' + esc(M.year) + ' yet. Add a session for each topic you teach (cameras, replay, graphics…), then its agenda and materials.</div>';
    const lead = plan.length ? '<p class="trn-lead"><b>' + plural(plan.length, 'session') + ' this school year.</b> Open one for its agenda, materials, deck and notes; put it on the events it is taught at, and it shows on their pages.</p>' : '';
    return '<div class="ds trn-page"><div class="page-head"><h1 class="page-title">Training</h1><span class="grow"></span>' +
      (() => { const st = ro || !plan.length || !TRAI.on() ? null : TRAI.state(); return st && st.state !== 'done' ? '<button class="btn" data-act="trnYear" data-fid="trn-year">' + icon('spark', 'ico-sm') + (st.state === 'review' ? 'Review next year’s training draft…' : 'Draft next year’s training…') + '</button>' : ''; })() +  // R-166 part 3 (2946): after the roll-over
      '<button class="btn primary" data-act="trnNew" data-fid="trn-new"' + (ro ? ' disabled' : '') + '>' + icon('plus', 'ico-sm') + 'New session</button></div>' +
      dayLine + lead + '<div class="trn-list" data-find-scope="training">' + body + '</div></div>';
  }
};

Object.assign(Act, {
  trnNew() { TRN.openSession(''); },
  trnGo(el) { App.ui.trnOpen = el.dataset.key || ''; App.persistUI(); UI.goTo({ tab: 'x-training' }); },
  trnToggle(el) { const k = el.dataset.key || ''; App.ui.trnOpen = App.ui.trnOpen === k ? '' : k; App.persistUI(); UI.render(); },
  trnMore(el) {
    const k = el.dataset.key, plan = TRN.plan(), i = plan.findIndex(s => s.key === k);
    UI.pop(el, '<button data-act="trnEdit" data-key="' + esc(k) + '" data-fid="trn-edit">' + icon('edit', 'ico-sm') + 'Edit: name, tags, events</button>' +
      (i > 0 ? '<button data-act="trnMoveS" data-key="' + esc(k) + '" data-d="-1" data-fid="trn-up">Move up</button>' : '') +
      (i >= 0 && i < plan.length - 1 ? '<button data-act="trnMoveS" data-key="' + esc(k) + '" data-d="1" data-fid="trn-down">Move down</button>' : '') +
      '<button data-act="trnRemove" data-key="' + esc(k) + '" data-fid="trn-remove">Remove the session</button>');
  },
  trnEdit(el) { UI.closePop(); TRN.openSession(el.dataset.key); },
  trnMoveS(el) { UI.closePop(); TRN.move(TRN.S, TRN.plan(), el.dataset.key, +el.dataset.d); },
  trnRemove(el) { UI.closePop(); TRN.removeSession(el.dataset.key); },
  trnSaveSession() { TRN.saveSession(); },
  trnOnEvent(el) { const t = App.tmp.trn; if (!t) return; const k = el.dataset.key; t.on = t.on.filter(x => x !== k); if (el.checked) t.on.push(k); TRN.grab(); const sp = el.closest('.field') && el.closest('.field').querySelector('span .muted'); if (sp) sp.textContent = t.on.length ? plural(t.on.length, 'event') + ' ticked' : 'optional: the training days, scrimmages or games it is taught at'; },
  trnAgendaAdd(el) { TRN.openAgenda(el.dataset.session, ''); },
  trnMatAdd(el) { TRN.openMaterial(el.dataset.session, ''); },
  trnItemMore(el) {
    const k = el.dataset.key, s = TRN.session(el.dataset.session); if (!s) return;
    const x = s.agenda.concat(s.materials).find(a => a.key === k); if (!x) return;
    const list = x.kind === 'Material' ? s.materials : s.agenda, i = list.indexOf(x);
    UI.pop(el, '<button data-act="trnItemEdit" data-key="' + esc(k) + '" data-session="' + esc(s.key) + '" data-fid="trn-iedit">' + icon('edit', 'ico-sm') + 'Change</button>' +
      (i > 0 ? '<button data-act="trnItemMove" data-key="' + esc(k) + '" data-session="' + esc(s.key) + '" data-d="-1" data-fid="trn-iup">Move up</button>' : '') +
      (i < list.length - 1 ? '<button data-act="trnItemMove" data-key="' + esc(k) + '" data-session="' + esc(s.key) + '" data-d="1" data-fid="trn-idown">Move down</button>' : '') +
      (x.kind === 'Material' && TRN.retirable(x) ? '<button data-act="trnItemRetire" data-key="' + esc(k) + '" data-fid="trn-iretire" title="Moves its file to Persistent Library › Retired. It stays on this session, marked Retired; Undo brings it back.">' + icon('archive', 'ico-sm') + 'Retire</button>' : '') +  // Q-053
      '<button data-act="trnItemRemove" data-key="' + esc(k) + '" data-fid="trn-iremove">Remove</button>');
  },
  trnItemRetire(el) { UI.closePop(); TRN.retireItem(el.dataset.key); },
  trnItemEdit(el) {
    UI.closePop(); const s = TRN.session(el.dataset.session); if (!s) return;
    if (s.materials.some(x => x.key === el.dataset.key)) TRN.openMaterial(s.key, el.dataset.key); else TRN.openAgenda(s.key, el.dataset.key);
  },
  trnItemMove(el) {
    UI.closePop(); const s = TRN.session(el.dataset.session); if (!s) return;
    const list = s.materials.some(x => x.key === el.dataset.key) ? s.materials : s.agenda;
    TRN.move(TRN.I, list, el.dataset.key, +el.dataset.d);
  },
  trnItemRemove(el) { UI.closePop(); TRN.removeItem(el.dataset.key); },
  trnSaveItem() { TRN.saveItem(); },
  trnPick() { TRN.browse(''); },
  trnPickOpen(el) { TRN.browse(el.dataset.id); },
  trnPickFile(el) {
    const t = App.tmp.trn; if (!t) return;
    t.f.link = el.dataset.url || ''; if (!String(t.f.title || '').trim()) t.f.title = String(el.dataset.name || '').replace(/\.[A-Za-z0-9]{2,4}$/, '');
    t.step = ''; TRN.drawMaterial('[data-trn-f="title"]');
  },
  trnBack() { const t = App.tmp.trn; if (!t) return; t.step = ''; TRN.drawMaterial('[data-trn-f="link"]'); },
  trnCancel() { TRN.close(); }
});
