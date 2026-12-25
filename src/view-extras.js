/* R-165 part 1 (decisions 2908–2922): Extras › Scratch pad, ✎ Note and the key N, the Notes tab on an event's page and the Notes
 * part of a student's card on Skills. A note is a row of the Scratch Pad tab; the rules (tags, filters, what it is on, the default)
 * are core's (C.noteTags, C.notesFor, C.noteOnLabel, C.noteDefaultOn); this file only draws them. A note saves like every other change
 * (the save chip, Undo, Save to Sheet). Only the owner sees notes: never in an email, a report, a print, the preview's students or a
 * Claude call; the Change Log says "Note added" without the words (core 17-saving.js, gas/Db.gs). */
const NOTE = {
  TABLE: 'Scratch Pad',
  /** What a new note starts on (2913): the event page on screen, the student whose card is open on Skills › Students, else Loose. */
  onNow() {
    const u = App.ui, ev = typeof EVP !== 'undefined' && EVP.shown() ? u.eventKey || '' : '';
    const st = u.tab === 'people' && (u.peopleView || 'students') === 'students' ? u.personKey || '' : '';
    return C.noteDefaultOn(App.M, { eventKey: ev, studentKey: st });
  },
  get(key) { return (App.M.notes || []).find(n => n.key === key) || null; },
  /** The Note window. o: { key } to change a note, else { eventKey, studentKey } for a new one. */
  open(o) {
    if (!App.M) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to write a note.', 'err'); return; }
    o = o || {};
    const cur = o.key ? this.get(o.key) : null;
    if (o.key && !cur) return;
    App.tmp.note = cur ? { key: cur.key, text: cur.text, tags: cur.tags.slice(), eventKey: cur.eventKey, studentKey: cur.studentKey, step: o.step || '', pick: '' } :
      { key: '', text: '', tags: [], eventKey: o.eventKey || '', studentKey: o.studentKey || '', step: '', pick: '' };
    this.draw(o.step === 'on' ? '' : 'text');
  },
  close() { delete App.tmp.note; UI.closeModal(); },
  /** The window: Note, Tags, On; or (step 'on') the picker for what it is on, in the same window with Back. */
  draw(focus) {
    const t = App.tmp.note; if (!t) return;
    const M = App.M, title = t.key ? 'Change the note' : 'Write a note';
    const head = '<div class="modal-h"><div class="modal-t">' + (t.step === 'on' ? 'What is the note on?' : title) + '</div><button class="icon-btn" data-act="noteCancel" aria-label="Close">' + icon('x') + '</button></div>';
    if (t.step === 'on') { UI.modal(head + this.pickBody(t) + '<div class="modal-f"><button class="btn" data-act="noteOnBack" data-fid="nt-on-back">Back</button><span class="grow"></span><button class="btn primary" data-act="noteOnLoose" data-fid="nt-on-loose">Loose: on nothing</button></div>', { sticky: true, tag: 'note' }); this.after('[data-note-pick]'); return; }
    const used = C.noteTagCounts(M.notes, '').filter(x => t.tags.indexOf(x.tag) < 0).slice(0, 6);
    const chips = t.tags.map(g => '<span class="nt-tag on">#' + esc(g) + '<button class="icon-btn xs" data-act="noteTagOff" data-v="' + esc(g) + '" aria-label="Remove tag ' + esc(g) + '" title="Remove tag">' + icon('minus', 'ico-xs') + '</button></span>').join('');
    const on = C.noteOnLabel(M, t), loose = !t.eventKey && !t.studentKey;
    UI.modal(head + '<div class="modal-b stack nt-win" data-note-win>' +
      '<label class="field">Note<textarea class="inp nt-text" rows="4" maxlength="5000" data-note-text data-fid="nt-text" placeholder="What did you notice?">' + esc(t.text) + '</textarea></label>' +
      '<div class="field"><span id="ntTagsL">Tags</span><div class="nt-tags" role="group" aria-labelledby="ntTagsL">' + chips +
        '<input class="inp sm nt-tagin" data-note-tag data-fid="nt-tag" maxlength="' + C.NOTE_TAG_MAX + '" autocomplete="off" spellcheck="false" placeholder="' + (t.tags.length ? 'Another tag' : 'Type a tag, then a space') + '" aria-label="Add a tag"></div>' +
        (used.length ? '<div class="nt-used"><span class="muted">Used before:</span>' + used.map(x => '<button class="nt-tag" data-act="noteTagOn" data-v="' + esc(x.tag) + '" data-fid="nt-used-' + esc(x.tag) + '">#' + esc(x.tag) + '</button>').join('') + '</div>' : '') + '</div>' +
      '<div class="field"><span>On</span><div class="row nt-on"><b data-note-on>' + esc(on) + '</b><span class="grow"></span>' +
        '<button class="btn sm" data-act="noteOnPick" data-fid="nt-on-change">Change…</button>' + (loose ? '' : '<button class="btn sm" data-act="noteOnLoose" data-fid="nt-on-clear" title="Loose: on no game, training day or student">Loose</button>') + '</div></div>' +
      '<div class="muted nt-why" data-note-why aria-live="polite"></div></div>' +
      '<div class="modal-f"><span class="muted nt-keys">Enter saves · Shift+Enter: a new line</span><span class="grow"></span><button class="btn" data-act="noteCancel">Cancel</button>' +
      '<button class="btn primary" data-act="noteSave" data-fid="nt-save">' + (t.key ? 'Save the note' : 'Add the note') + '</button></div>', { sticky: true, tag: 'note' });
    this.after(focus === 'tag' ? '[data-note-tag]' : '[data-note-text]');
  },
  /** After a draw: the box's own keys, and the cursor where it was. */
  after(sel) {
    const ta = $('#overlay [data-note-text]'), ti = $('#overlay [data-note-tag]'), pk = $('#overlay [data-note-pick]');
    if (ta) {
      ta.addEventListener('input', () => { if (App.tmp.note) App.tmp.note.text = ta.value; });
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); NOTE.save(); } });
    }
    if (ti) {
      ti.addEventListener('input', () => { if (/[\s,]/.test(ti.value)) NOTE.addTags(ti.value); });
      ti.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); const v = ti.value; if (C.noteTags(v).length) { App.tmp.note.tags = App.tmp.note.tags.concat(C.noteTags(v).filter(g => App.tmp.note.tags.indexOf(g) < 0)); ti.value = ''; } NOTE.save(); }
        else if (e.key === 'Backspace' && !ti.value && App.tmp.note.tags.length) { e.preventDefault(); App.tmp.note.tags.pop(); NOTE.draw('tag'); }
      });
    }
    if (pk) pk.addEventListener('input', () => { if (App.tmp.note) { App.tmp.note.pick = pk.value; NOTE.filterPick(); } });
    if (pk) pk.addEventListener('keydown', e => {  // bug-check: Enter picks the first match (never the footer's Loose)
      if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); e.stopPropagation();
      const b = $$('#overlay .nt-pick').find(x => !x.hidden && !x.closest('[hidden]')); if (b) b.click();
    });
    const f = sel && $('#overlay ' + sel); if (f) { f.focus(); if (f.setSelectionRange && f.value) f.setSelectionRange(f.value.length, f.value.length); }
    if (pk) this.filterPick();
  },
  /** Typing a space, a comma or a # after a word makes the word a tag. */
  addTags(text) {
    const t = App.tmp.note; if (!t) return;
    const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value;
    t.tags = t.tags.concat(C.noteTags(text).filter(g => t.tags.indexOf(g) < 0));
    this.draw('tag');
  },
  /** The picker: training days, then this year's games and events (coming first, then past), then active students; a box narrows it. */
  pickBody(t) {
    const M = App.M, today = M.now.slice(0, 10);
    const evs = M.events.filter(e => !e.boardOnly);
    const train = evs.filter(e => e.type === 'Training').sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const games = evs.filter(e => e.type !== 'Training');
    const coming = games.filter(e => String(e.date) >= today).sort((a, b) => String(a.date).localeCompare(String(b.date))), past = games.filter(e => String(e.date) < today).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const btn = (kind, key, label, sub, on) => '<button class="nt-pick' + (on ? ' on' : '') + '" data-act="notePickOne" data-kind="' + esc(kind) + '" data-key="' + esc(key) + '" data-pick-text="' + esc((label + ' ' + sub).toLowerCase()) + '" aria-pressed="' + !!on + '">' +
      '<span class="nt-pick-l">' + esc(label) + '</span>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</button>';
    const group = (name, list) => list.length ? '<div class="nt-pick-g" data-pick-group><div class="lbl">' + esc(name) + '</div>' + list.join('') + '</div>' : '';
    const ev = e => btn('event', e.key, e.type === 'Training' ? C.noteOnLabel(M, { eventKey: e.key }) : e.name, e.type === 'Training' ? '' : C.fmtDate(e.date) + (e.cancelled ? ' · cancelled' : ''), t.eventKey === e.key);
    const studs = M.students.filter(s => s.active || s.key === t.studentKey).map(s => btn('student', s.key, s.name, s.school || '', t.studentKey === s.key));
    return '<div class="modal-b stack" data-note-pickbox><div class="muted">A note can be on one game or training day and one student. Pick one; the other stays as it is.</div>' +
      '<input class="inp" type="search" data-note-pick data-fid="nt-pick" autocomplete="off" spellcheck="false" placeholder="Find a game, a training day or a student…" aria-label="Find a game, a training day or a student" value="' + esc(t.pick || '') + '">' +
      '<div class="nt-pick-list">' + group('Training days', train.map(ev)) + group('Coming up', coming.map(ev)) + group('Earlier this year', past.map(ev)) + group('Students', studs) + '</div>' +
      '<div class="muted" data-pick-none hidden>Nothing matches.</div></div>';
  },
  filterPick() {
    const q = String((App.tmp.note || {}).pick || '').toLowerCase().trim(); let any = false;
    $$('#overlay [data-pick-group]').forEach(g => { let n = 0; g.querySelectorAll('.nt-pick').forEach(b => { const hit = !q || b.dataset.pickText.indexOf(q) >= 0; b.hidden = !hit; if (hit) n++; }); g.hidden = !n; if (n) any = true; });
    const none = $('#overlay [data-pick-none]'); if (none) none.hidden = any;
  },
  save() {
    const t = App.tmp.note; if (!t) return;
    const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value;
    const ti = $('#overlay [data-note-tag]'); if (ti && C.noteTags(ti.value).length) t.tags = t.tags.concat(C.noteTags(ti.value).filter(g => t.tags.indexOf(g) < 0));
    if (!String(t.text).trim()) { const w = $('#overlay [data-note-why]'); if (w) w.textContent = 'Type the note first.'; if (ta) ta.focus(); return; }
    const now = App.now(), M = App.M;
    if (t.key) {
      const cur = Store.get(this.TABLE, t.key); if (!cur) { this.close(); return; }
      const row = C.noteRow({ key: t.key, text: t.text, tags: t.tags, eventKey: t.eventKey, studentKey: t.studentKey, year: cur['School Year'], written: cur['Written At'], now });
      const patch = {}; ['Text', 'Tags', 'Event Key', 'Student Key'].forEach(k => { if (String(cur[k] || '') !== row[k]) patch[k] = row[k]; });
      if (!Object.keys(patch).length) { this.close(); return; }
      patch['Changed At'] = row['Changed At'];
      Store.commit('Change a note', tx => tx.patch(this.TABLE, t.key, patch));
      this.close(); UI.toast('Note changed.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
      return;
    }
    const key = H.newKey(this.TABLE);
    Store.commit('Add a note', tx => tx.put(this.TABLE, C.noteRow({ key, text: t.text, tags: t.tags, eventKey: t.eventKey, studentKey: t.studentKey, year: M.year, now })));
    this.close(); UI.toast('Note added' + (t.eventKey || t.studentKey ? ' to ' + C.noteOnLabel(App.M, t) : '') + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  remove(key) {
    const r = Store.get(this.TABLE, key); if (!r || App.readOnly()) return;
    Store.commit('Remove a note', tx => tx.del(this.TABLE, key));
    UI.toast('Note removed. Undo brings it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** One note: its words, then its tags and what it is on (a link), and its … menu. o.date: say the day (lists not grouped by day). */
  item(n, o) {
    o = o || {};
    const M = App.M, on = C.noteOnLabel(M, n), ev = n.eventKey && M.eventByKey[n.eventKey], st = n.studentKey && M.studentByKey[n.studentKey];
    const link = ev && !o.noEvent ? '<button class="linkish" data-act="openEvent" data-event="' + esc(n.eventKey) + '" data-etab="notes">' + esc(C.noteOnLabel(M, { eventKey: n.eventKey })) + '</button>' : '';
    const slink = st && !o.noStudent ? '<button class="linkish" data-act="openPerson" data-student="' + esc(n.studentKey) + '">' + esc(st.name) + '</button>' : '';
    const where = [link, slink].filter(Boolean).join(' and ') || (on === 'Loose' || (o.noEvent && !n.studentKey) || (o.noStudent && !n.eventKey) ? '' : esc(on));
    const when = o.date ? C.fmtDate(n.written) + ' · ' : '';
    const meta = [when + C.fmtTime(n.written), n.tags.map(g => '#' + g).join(' '), where].filter(Boolean);
    return '<div class="nt-item" data-find-row data-note="' + esc(n.key) + '"><div class="nt-body"><div class="nt-words">' + esc(n.text) + '</div>' +
      '<div class="nt-meta muted">' + meta.join(' · ') + '</div></div>' +
      (App.readOnly() ? '' : '<button class="btn sm icon-only" data-act="noteMore" data-key="' + esc(n.key) + '" data-fid="nt-more-' + esc(n.key) + '" aria-haspopup="true" aria-label="More for this note" title="Edit, change what it’s on, remove">…</button>') + '</div>';
  },
  /** The Notes part of an event's page or a student's card: Add a note, then their notes (newest first). */
  section(f) {
    const M = App.M, list = C.notesFor(M, f), ro = App.readOnly(), what = f.eventKey ? 'this event' : 'this student';
    const add = '<button class="btn sm" data-act="noteAdd" data-event="' + esc(f.eventKey || '') + '" data-student="' + esc(f.studentKey || '') + '" data-fid="nt-add"' + (ro ? ' disabled' : '') + ' title="Write a note (N)">' + icon('edit', 'ico-sm') + 'Add a note</button>';
    const body = list.length ? '<div class="nt-list">' + list.map(n => this.item(n, { date: true, noEvent: !!f.eventKey, noStudent: !!f.studentKey })).join('') + '</div>' :
      '<div class="muted">No notes on ' + what + ' yet. Add a note, or press N on this screen.</div>';
    return { n: list.length, add, body };
  }
};

Views['x-notes'] = {
  KINDS: [['game', 'On a game'], ['training', 'On a training day'], ['student', 'On a student'], ['loose', 'Loose']],
  render() {
    const M = App.M, u = App.ui, all = u.ntYears === 'all', year = all ? '' : M.year;
    const chip = String(u.ntChip || ''), tag = chip.indexOf('tag:') === 0 ? chip.slice(4) : '', kind = chip.indexOf('kind:') === 0 ? chip.slice(5) : '';
    const base = C.notesFor(M, { year }), counts = C.noteTagCounts(M.notes, year);
    const list = C.notesFor(M, { year, tag, kind });
    const ch = (v, label, n) => '<button class="nt-chip' + (chip === v ? ' on' : '') + '" data-act="ntChip" data-v="' + esc(v) + '" aria-pressed="' + (chip === v) + '" data-fid="nt-chip-' + esc(v || 'all') + '">' + esc(label) + '<span class="nt-n">' + n + '</span></button>';
    const kindN = k => base.filter(n => C.noteKinds(M, n).indexOf(k) >= 0).length;
    const chips = '<div class="nt-chips" role="group" aria-label="Show only">' + ch('', 'All', base.length) + counts.map(x => ch('tag:' + x.tag, '#' + x.tag, x.n)).join('') +
      '<span class="nt-sep" aria-hidden="true"></span>' + this.KINDS.map(([k, l]) => kindN(k) ? ch('kind:' + k, l, kindN(k)) : '').join('') + '</div>';
    const seg = '<div class="seg" role="group" aria-label="Which notes">' + [['', 'This year'], ['all', 'All years']].map(([k, l]) => '<button class="' + ((u.ntYears || '') === k ? 'on' : '') + '" data-act="ntYears" data-v="' + esc(k) + '" aria-pressed="' + ((u.ntYears || '') === k) + '" data-fid="nt-years-' + esc(k || 'year') + '">' + l + '</button>').join('') + '</div>';
    const days = []; list.forEach(n => { const d = String(n.written).slice(0, 10); const g = days[days.length - 1]; if (g && g.d === d) g.l.push(n); else days.push({ d, l: [n] }); });
    const yr = d => d.slice(0, 4) !== M.now.slice(0, 4);
    const body = list.length ? days.map(g => '<section class="nt-day" data-find-group><h2 class="nt-dayh">' + esc(g.d ? C.fmtDate(g.d, { year: yr(g.d) }) : 'No date') + '</h2>' + g.l.map(n => NOTE.item(n)).join('') + '</section>').join('') :
      base.length ? '<div class="empty-line muted">No note matches. <button class="btn xs" data-act="ntChip" data-v="">Show all</button></div>' :
      '<div class="empty-line muted">No notes ' + (all ? 'yet' : 'this school year yet') + '. Press N on any screen, or New note.</div>';
    const ro = App.readOnly();
    return '<div class="ds nt-page"><div class="page-head"><h1 class="page-title">Scratch pad</h1><span class="grow"></span>' +
      '<button class="btn primary" data-act="noteNew" data-fid="nt-new"' + (ro ? ' disabled' : '') + ' title="Write a note (N)">' + icon('edit', 'ico-sm') + 'New note</button></div>' +
      '<div class="row nt-tools">' + seg + FIND.box('notes', 'notes') + '</div>' + chips +
      '<div class="nt-all" data-find-scope="notes">' + body + '</div></div>';
  }
};

/* R-165 part 2 (2920), redone in R-173 part 1 (decisions 3264–3270, 3276–3278): Extras › Charts and numbers. A read-only report
 * (DESIGN.md's exceptions: no filled button). One page in parts with chips that jump to each (3264): Crew health and Program at a
 * glance (part 1). Every number comes from C.yearNumbers (the app's one rule per year); last year's are counted on the server
 * (Api.yearNumbers: numbers only, the page holds one year) and shown beside this year's when Next to <last year> is on (3265).
 * So far counts last year to the same date. Show as a table lists every number (3278). A month's bar can be picked to list its
 * events, or its no-shows (your screen only) (3277). */
const CHART = {
  pc: v => v === null || v === undefined ? '–' : v + '%',
  short: y => { const m = /^(\d{4})-\d{2}(\d{2})$/.exec(String(y || '')); return m ? m[1] + '-' + m[2] : String(y || ''); },
  /** Last year's numbers: fetched once per year on screen; { state: 'loading' | 'ok' | 'err', year, data }. */
  past() {
    const yr = String(App.viewYear || App.M.year), p = App.tmp.chPast;
    if (p && p.forYear === yr && !(p.state === 'err' && Date.now() - p.at > 5000)) return p;  // bug-check: a failed count is tried again when the page is drawn later
    const me = App.tmp.chPast = { forYear: yr, state: 'loading' };
    Promise.resolve().then(() => Api.yearNumbers({ year: yr })).then(r => { me.state = r && r.year ? 'ok' : 'none'; me.data = r || null; },
      () => { me.state = 'err'; me.at = Date.now(); }).then(() => { if (App.tmp.chPast === me && App.ui.tab === 'x-charts') UI.render(); });
    return me;
  },
  /** "▲ 6 pts vs 87% last year" / "▼ 2 vs 9 last year" / "same as last year (9)"; "Starts this year" when last year kept none (3267). */
  delta(cur, last, o) {
    o = o || {};
    if (o.starts) return '<span class="ch-new">Starts this year</span>';
    if (last === null || last === undefined || cur === null || cur === undefined) return '';
    const d = cur - last, lv = o.pct ? last + '%' : String(last);
    if (!d) return '<span class="ch-d">same as last year (' + esc(lv) + ')</span>';
    return '<span class="ch-d"><b>' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(o.pct ? d : Math.round(d * 100) / 100) + (o.pct ? ' pts' : '') + '</b> vs ' + esc(lv) + ' last year</span>';
  }
};
Views['x-charts'] = {
  render() {
    const M = App.M, all = App.ui.chScope === 'year', cmpOn = !App.ui.chNoLast, table = !!App.ui.chTable;
    const n = C.yearNumbers(M.db, M.year, { M: M, until: all ? '' : C.dayOf(M.now) }), cr = n.crew, pg = n.program;
    // R-173 part 3: the server's answer also holds Claude this year (the page never holds the AI Log), so it is asked for either way
    const P0 = CHART.past(), P = cmpOn ? P0 : null, ok = !!P && P.state === 'ok', L = ok ? (all ? P.data.whole : P.data.sofar) : null;
    const AI = P0.data && P0.data.ai ? P0.data.ai : null, AL = cmpOn && P0.data && P0.data.aiLast ? (all ? P0.data.aiLast.whole : P0.data.aiLast.sofar) : null;
    const lyName = ok ? CHART.short(P.data.year) : P && P.state === 'loading' ? 'last year' : '', tyName = CHART.short(M.year);
    const lc = L && L.crew, lp = L && L.program, lg = L && L.growth, gr = n.growth, pc = CHART.pc, when = all ? 'this school year' : 'so far this school year';
    const sameDay = all ? '' : C.fmtDate(C.sameDayYearBefore(C.dayOf(M.now)), { weekday: false });
    const seg = '<div class="seg" role="group" aria-label="Which events">' + [['', 'So far'], ['year', 'Whole school year']].map(([k, l]) =>
      '<button class="' + ((App.ui.chScope || '') === k ? 'on' : '') + '" data-act="chScope" data-v="' + esc(k) + '" aria-pressed="' + ((App.ui.chScope || '') === k) + '" data-fid="ch-scope-' + esc(k || 'sofar') + '">' + l + '</button>').join('') + '</div>';
    const tog = (act, fid, on, label) => '<button class="btn ch-tog' + (on ? ' on' : '') + '" data-act="' + esc(act) + '" aria-pressed="' + on + '" data-fid="' + esc(fid) + '"><span class="ch-box" aria-hidden="true"></span>' + esc(label) + '</button>';
    const head = '<div class="page-head ch-head"><h1 class="page-title">Charts and numbers</h1>' + seg +
      tog('chLast', 'ch-last', cmpOn, 'Next to ' + (ok ? lyName : 'last year')) + '<span class="grow"></span>' + tog('chTable', 'ch-table', table, 'Show as a table') +
      // R-173 part 3 (3275): a plain button (a read-only report has no filled one)
      '<button class="btn" data-act="chPrint" data-fid="ch-print" title="One page of counts for your principal: no student’s name or details">' + icon('print', 'ico-sm') + 'Print for admin…</button></div>';
    const chips = '<nav class="nt-chips ch-chips" aria-label="Parts of this page">' + [['crew', 'Crew health'], ['growth', 'Student growth'], ['program', 'Program at a glance'], ['gear', 'Gear, sponsors and Claude']].map(([k, l]) =>
      '<button class="nt-chip" data-act="chJump" data-v="' + esc(k) + '" data-fid="ch-chip-' + esc(k) + '">' + l + '</button>').join('') + '</nav>';
    // The lead: this year's seats, then last year's to the same date (3265).
    let lead = cr.seats.needed ? '<b>' + pc(cr.seats.pct) + ' of seats filled ' + when : '<b>No crew seats ' + when + ' yet';
    if (lc && cr.seats.needed && lc.seats.needed) lead += lc.seats.pct === cr.seats.pct ? ', the same as ' + (all ? 'last year' : 'by ' + sameDay + ' last year') :
      (cr.seats.pct > lc.seats.pct ? ', up from ' : ', down from ') + pc(lc.seats.pct) + (all ? ' last year' : ' by ' + sameDay + ' last year');
    lead += '.</b> <span class="muted">' + (lc && !all ? 'Last year is counted to the same date. ' : '') + 'Cancelled events and training days aren’t counted.' +
      (P && P.state === 'loading' ? ' Counting last year…' : P && P.state === 'err' ? ' Last year’s numbers didn’t load; open this page again to try again.' : P && P.state === 'none' ? ' There’s no earlier school year to compare with.' : '') + '</span>';
    const tile = (id, num, label, sub, d) => '<div class="ch-tile" data-fid="ch-' + esc(id) + '"><div class="ch-num">' + esc(String(num)) + '</div><div class="ch-l">' + esc(label) + '</div>' +
      (sub || d ? '<div class="ch-sub muted">' + esc(sub || '') + (sub && d ? ' · ' : '') + (d || '') + '</div>' : '') + '</div>';
    const have = lc ? lc.have : null;
    const crewTiles = '<div class="ch-tiles">' +
      tile('seats', pc(cr.seats.pct), 'Seats filled', cr.seats.needed ? cr.seats.filled + ' of ' + cr.seats.needed : 'no seats yet', lc ? CHART.delta(cr.seats.pct, lc.seats.pct, { pct: true }) : '') +
      tile('covers', cr.covers, 'Covers after posting', 'students taken off a posted crew', lc ? CHART.delta(cr.covers, lc.covers, { starts: !have.covers }) : '') +
      tile('noshows', cr.noShows, 'No-shows', 'absent, not excused' + (cr.lates ? '; ' + cr.lates + ' late or left early' : ''), lc ? CHART.delta(cr.noShows, lc.noShows) : '') +
      tile('late', cr.lateChanges, 'Late changes', 'crew changed in the last 2 days', lc ? CHART.delta(cr.lateChanges, lc.lateChanges, { starts: !have.lateChanges }) : '') + '</div>';
    const progTiles = '<div class="ch-tiles ch-tiles5">' +
      tile('events', pg.events, 'Events crewed', 'not cancelled', lp ? CHART.delta(pg.events, lp.events) : '') +
      tile('broadcasts', pg.broadcasts, 'Broadcasts', 'events with a broadcast', lp ? CHART.delta(pg.broadcasts, lp.broadcasts) : '') +
      tile('ind', pg.ind.of ? pg.ind.filmed + ' of ' + pg.ind.of : '0', 'Independent games filmed', pg.ind.of ? 'games someone took' : 'none offered yet', lp ? CHART.delta(pg.ind.filmed, lp.ind.filmed) : '') +
      tile('hours', pg.crewHours, 'Crew hours', 'the app’s hours, shifts done', lp ? CHART.delta(pg.crewHours, lp.crewHours) : '') +
      tile('students', pg.students, 'Students on crew', 'on at least one crew', lp ? CHART.delta(pg.students, lp.students) : '') + '</div>';
    // Months shown: the first to the last with anything in either year.
    const any = i => cr.byMonth[i].needed || cr.byMonth[i].events || (lc && (lc.byMonth[i].needed || lc.byMonth[i].events));
    let a = 0, b = 11; while (a <= 11 && !any(a)) a++; while (b >= a && !any(b)) b--;
    const idx = []; for (let i = a; i <= b; i++) idx.push(i);
    const pick = App.tmp.chPick || null, legend = '<div class="ch-legend"><span><i class="ty"></i>' + esc(tyName) + '</span>' + (lc ? '<span><i class="ly"></i>' + esc(lyName) + '</span>' : '') + '</div>';
    const MONTH_NAME = mm => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+mm - 1];
    /** A month column chart: this year's bar beside last year's, labelled; each month a button that lists what's behind it. */
    // lastOk false: last year kept none of this (Starts this year, 3267), so no gray bars (R-173 part 2).
    const cols = (id, get, fmt, max, act, lastOk) => idx.length ? '<div class="ch-cols" role="list">' + idx.map(i => {
      const ly = !!lc && lastOk !== false, t = cr.byMonth[i], tv = get(cr.byMonth[i], pg.byMonth[i], gr.byMonth[i], i, false), lv = ly ? get(lc.byMonth[i], lp.byMonth[i], lg && lg.byMonth[i], i, true) : null, h = v => v === null || v === undefined ? 0 : Math.max(2, Math.round(100 * v / (max || 1)));
      const tip = MONTH_NAME(t.mm) + ': ' + tyName + ' ' + fmt(tv) + (ly ? ', ' + lyName + ' ' + fmt(lv) : '');
      const on = pick && pick.chart === id && pick.mm === t.mm;
      return '<button class="ch-col' + (on ? ' on' : '') + '" role="listitem" data-act="' + esc(act) + '" data-chart="' + esc(id) + '" data-v="' + esc(t.mm) + '" data-fid="' + esc(id + '-' + t.mm) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '" aria-pressed="' + on + '">' +
        '<span class="ch-colbars">' + (ly ? '<i class="ly" style="height:' + h(lv) + '%"></i>' : '') + '<i class="ty" style="height:' + h(tv) + '%"><em>' + esc(fmt(tv)) + '</em></i></span><span class="ch-coll">' + esc(t.label) + '</span></button>';
    }).join('') + '</div>' : '<div class="muted">Nothing ' + when + ' yet.</div>';
    const evMax = Math.max(1, ...idx.map(i => Math.max(pg.byMonth[i].events, lp ? lp.byMonth[i].events : 0)));
    const nsMax = Math.max(1, ...idx.map(i => Math.max(cr.byMonth[i].noShows, lc ? lc.byMonth[i].noShows : 0)));
    const seatsChart = cols('ch-m', x => x.pct, pc, 100, 'chMonth'), evChart = cols('ch-e', (x, p) => p.events, v => v === null ? '–' : String(v), evMax, 'chMonth'),
      nsChart = cols('ch-n', x => x.noShows, v => v === null ? '–' : String(v), nsMax, 'chMonth');
    // R-173 part 2 (3271, 3272): Student growth. Moved up and Skyward by month; last year's gray only where it kept them.
    const num0 = v => v === null || v === undefined ? '–' : String(v), lvOk = !!(lg && lg.have.levels), skOk = !!(lg && lg.have.skyward);
    const upMax = Math.max(1, ...idx.map(i => Math.max(gr.byMonth[i].movedUp, lvOk ? lg.byMonth[i].movedUp : 0)));
    const upChart = cols('ch-g', (x, p, g) => g ? g.movedUp : null, num0, upMax, 'chMonth', lvOk), skyChart = cols('ch-s', (x, p, g) => g ? g.skyPct : null, pc, 100, 'chMonth', skOk);
    const legendOnly = '<div class="ch-legend"><span><i class="ty"></i>' + esc(tyName) + '</span></div>', legendIf = ok2 => ok2 ? legend : legendOnly;
    const leadGroups = (App.SK.order || []).filter(g => M.roles.some(r => r.lead && r.active !== false && C.skillGroupOf(M, r.group) === g));
    const ready = C.readyToLead(M, App.SK), readyN = ready.reduce((o, r) => { o[r.student] = 1; return o; }, {}), readyCount = Object.keys(readyN).length;
    const POS = ['1 position', '2 positions', '3 positions', '4 positions', '5 or more'], dist = gr.positions.dist, ldist = lg ? lg.positions.dist : null;
    const distMax = Math.max(1, ...dist, ...(ldist || [0])), pl2 = (k, w) => k + ' ' + w + (k === 1 ? '' : 's');
    const posRows = () => gr.students ? dist.map((k, i) => bar('ch-pos-' + (i + 1), POS[i], Math.round(100 * k / distMax), pl2(k, 'student') + (ldist ? ' · was ' + ldist[i] : ''),
      POS[i] + ': ' + pl2(k, 'student') + (ldist ? '; ' + lyName + ' ' + ldist[i] : ''), ldist ? Math.round(100 * ldist[i] / distMax) : null)) : [];
    const readyList = ready.length ? '<ul class="ch-ready">' + ready.map(r => { const s = M.studentByKey[r.student];
      return '<li><button class="namebtn" data-act="openPerson" data-student="' + esc(r.student) + '" data-fid="ch-ready-' + esc(r.student + '-' + r.group) + '">' + esc(s ? s.name : r.student) + '</button> <span class="muted">· ' + esc(r.group) + '</span></li>'; }).join('') + '</ul>' :
      '<div class="muted">No one yet. Someone Advanced on a lead position' + (leadGroups.length ? ' (' + esc(leadGroups.join(', ')) + ')' : '') + ' shows here.</div>';
    /** A bar with last year's thin mark on it (3270). */
    const bar = (fid, label, pct, right, aria, lastPct) => '<div class="ch-row" data-fid="' + esc(fid) + '"><span class="ch-name">' + esc(label) + '</span>' +
      '<span class="ch-bar" role="img" aria-label="' + esc(aria) + '"><i style="width:' + Math.max(0, Math.min(100, pct || 0)) + '%"></i>' +
      (lastPct !== null && lastPct !== undefined ? '<u style="left:' + Math.max(0, Math.min(100, lastPct)) + '%"></u>' : '') + '</span><span class="ch-val">' + esc(right) + '</span></div>';
    const lastOf = (list, key) => { const x = lc ? (list || []).filter(y => y.key === key)[0] : null; return x ? x.pct : null; };
    const withLast = (p, lp2) => pc(p) + (lp2 !== null && lp2 !== undefined ? ' · was ' + pc(lp2) : '');  // 5-second test: which number is which year
    const sports = cr.bySport.map(x => { const l = lastOf(lc && lc.bySport, x.key); return bar('ch-sport-' + x.key, x.label, x.pct, withLast(x.pct, l), x.label + ': ' + x.filled + ' of ' + x.needed + ' seats filled' + (l !== null ? '; ' + lyName + ' ' + l + '%' : ''), l); });
    const schools = cr.bySchool.map(x => { const l = lastOf(lc && lc.bySchool, x.key); return bar('ch-school-' + (x.key || 'other'), x.label, x.pct, withLast(x.pct, l), x.label + ': ' + x.filled + ' of ' + x.needed + ' seats filled' + (l !== null ? '; ' + lyName + ' ' + l + '%' : ''), l); })
      .concat(cr.board.of ? [bar('ch-school-board', 'Display work', cr.board.pct, pc(cr.board.pct) + ' loaded', 'Display work: ' + cr.board.loaded + ' of ' + cr.board.of + ' events loaded', null)] : []);
    const top = cr.hardest.length ? cr.hardest[0].open : 0;
    const hard = cr.hardest.map(h => bar('ch-hard-' + h.role, h.label, Math.round(100 * h.open / top), h.open + ' open', h.label + ': ' + h.open + ' open', null));
    const panel = (id, title, body, extra) => '<section class="panel ch-panel" data-fid="' + esc(id) + '"><div class="panel-h ch-ph"><h3 class="ch-h">' + esc(title) + '</h3>' + (extra || '') + '</div><div class="panel-b">' + body + '</div></section>';
    const rows = (list, empty) => list.length ? list.join('') : '<div class="muted">' + esc(empty) + '</div>';
    // R-45 part 4a (3741): a card with nothing to show yet is one line (its title and why), across the page, after the cards that have numbers
    const one = (id, title, text) => ({ e: 1, h: '<section class="panel ch-panel ch-empty" data-fid="' + esc(id) + '" data-ch-empty><div class="panel-h ch-ph"><h3 class="ch-h">' + esc(title) + '</h3><span class="muted ch-empty-t">' + esc(text) + '</span></div></section>' });
    const card = (id, title, body, extra) => ({ e: 0, h: panel(id, title, body, extra) });
    // (an odd one out of the cards with numbers takes the whole row, so no gap is left beside it)
    const cards = list => { const full = list.filter(c => !c.e);
      return '<div class="ch-panels">' + full.map((c, i) => full.length % 2 && i === full.length - 1 ? c.h.replace('class="panel ch-panel"', 'class="panel ch-panel ch-wide"') : c.h).join('') + list.filter(c => c.e).map(c => c.h).join('') + '</div>'; };
    // What a picked month holds (3277): its events with their seats, or its no-shows (names: your screen only).
    let side = '';
    if (pick && idx.some(i => cr.byMonth[i].mm === pick.mm)) {
      const mo = cr.byMonth.filter(x => x.mm === pick.mm)[0], name = MONTH_NAME(pick.mm);
      if (pick.chart === 'ch-n') {
        const who = cr.who.filter(w => w.mm === pick.mm);
        side = '<div class="ch-side" data-fid="ch-side"><h4>' + esc(name) + ': ' + who.length + ' no-show' + (who.length === 1 ? '' : 's') + '</h4>' + (who.length ? '<ul>' + who.map(w => {
          const ev = M.eventByKey[w.event], s = M.studentByKey[w.student];
          return '<li>' + esc(s ? s.name : 'A student no longer on the roster') + ' <span class="muted">· ' + esc(ev ? C.fmtDate(ev.date) + ' · ' + ev.name : '') + '</span></li>';
        }).join('') + '</ul>' : '<div class="muted">None.</div>') + '</div>';
      } else if (pick.chart === 'ch-g') {
        // R-173 part 2: who moved up that month, on which position (your screen only).
        const ups = (M.db[C.SKILL_TAB] || []).map(C.skillChangeOf).filter(c => c.year === M.year && C.skillMovedUp(c) && c.when.slice(5, 7) === pick.mm && (all || c.when.slice(0, 10) <= C.dayOf(M.now)))
          .sort((x, y) => x.when.localeCompare(y.when));
        side = '<div class="ch-side" data-fid="ch-side"><h4>' + esc(name) + ': ' + ups.length + ' moved up</h4>' + (ups.length ? '<ul>' + ups.map(c => {
          const s = M.studentByKey[c.student];
          return '<li>' + esc(s ? s.name : 'A student no longer on the roster') + ' <span class="muted">· ' + esc(c.group + ': ' + (c.from || 'none') + ' → ' + c.to + (c.why === C.SKILL_WHY.you ? ' (set by you)' : '')) + '</span></li>';
        }).join('') + '</ul>' : '<div class="muted">None.</div>') + '</div>';
      } else if (pick.chart === 'ch-s') {
        const g = gr.byMonth.filter(x => x.mm === pick.mm)[0];
        side = '<div class="ch-side" data-fid="ch-side"><h4>' + esc(name) + ': ' + (g.skyOf ? g.skyMatch + ' of ' + g.skyOf + ' weeks close to the plan' : 'no Skyward weeks to check') + '</h4>' +
          '<div class="muted">Each student’s week counts once. Hours lists the ones that aren’t.</div><button class="btn sm" data-act="chHours" data-fid="ch-side-hours">Open Hours</button></div>';
      } else {
        const evs = mo.keys.map(k => M.eventByKey[k]).filter(Boolean).sort((x, y) => String(x.date).localeCompare(String(y.date)));
        side = '<div class="ch-side" data-fid="ch-side"><h4>' + esc(name) + ': ' + evs.length + ' event' + (evs.length === 1 ? '' : 's') + '</h4>' + (evs.length ? '<ul>' + evs.map(ev => {
          let f = 0, d = 0; (ev.shifts || []).forEach(sh => { if (sh.cancelled || sh.mode === 'Everyone' || !sh.needed.length) return; const c = C.coverage(M, sh); f += c.filled; d += c.needed; });
          return '<li>' + esc(C.fmtDate(ev.date) + ' · ' + ev.name) + ' <span class="muted">· ' + (d ? f + ' of ' + d + ' seats' : 'no seats') + '</span></li>';
        }).join('') + '</ul>' : '<div class="muted">None.</div>') + '</div>';
      }
    }
    const sideFor = id => pick && pick.chart === id ? side : '';
    const hint = '<div class="muted ch-hint">Hover a month for its numbers; pick one to list what’s behind it.</div>';
    let crewBody, progBody, growBody, gearBody;
    // R-173 part 3 (3273, 3274): Gear, sponsors and Claude. Repairs and ads from C.yearNumbers; gear out now as Inventory and
    // Independent show it (C.yearEndKitsOut: counted only here); Claude from the server's AI Log counts (P0.data.ai).
    const ge = n.gear, lge = L && L.gear, outNow = C.yearEndKitsOut(M), outKits = outNow.filter(x => x.kind === 'kit').length, outLate = outNow.filter(x => x.late).length;
    const aiOk = !!(AL && AL.have), aiWait = P0.state === 'loading', money = v => C.aiMoney(v);
    const gearTiles = '<div class="ch-tiles">' +
      tile('repairs', ge.repairs, 'Repairs opened', ge.repairs ? '$' + (+ge.spent).toFixed(2).replace(/\.00$/, '') + ' spent' : 'none ' + when, lge ? CHART.delta(ge.repairs, lge.repairs, { starts: !lge.have.repairs }) : '') +
      tile('out', outNow.length, 'Gear out now', outNow.length ? pl2(outKits, 'kit') + ', ' + pl2(outNow.length - outKits, 'item') + (outLate ? '; ' + outLate + ' late' : '') : 'everything is back', '') +
      tile('ads', ge.ads, 'Sponsor ads on games', ge.ads ? pl2(ge.sponsors, 'sponsor') + ' on ' + pl2(ge.games, 'game') : 'none put on games ' + when, lge ? CHART.delta(ge.ads, lge.ads, { starts: !lge.have.ads }) : '') +
      tile('ai', AI ? money(AI.cost) : aiWait ? '…' : '–', 'Claude this school year', AI ? (AI.calls ? pl2(AI.calls, 'call') + ' since August' : 'no calls yet') : aiWait ? 'counting…' : 'didn’t load', AI && AL ? (aiOk ? '<span class="ch-d">vs ' + esc(money(AL.cost)) + ' last year</span>' : CHART.delta(0, 0, { starts: true })) : '') + '</div>';
    const aiMax = AI ? Math.max(0.01, ...idx.map(i => Math.max(AI.byMonth[i].cost, aiOk ? AL.byMonth[i].cost : 0))) : 1;
    const aiChart = AI ? cols('ch-ai', (x, p, g, i, last) => last ? (AL ? AL.byMonth[i].cost : null) : AI.byMonth[i].cost, v => v === null || v === undefined ? '–' : money(v), aiMax, 'chMonth', aiOk) : '';
    const feats = AI ? AI.byFeature.slice(0, 6).map(f => bar('ch-feat-' + f.feature, f.label, Math.round(100 * f.cost / Math.max(0.0001, AI.byFeature[0].cost)), money(f.cost), f.label + ': ' + money(f.cost) + ', ' + pl2(f.calls, 'call'), null)) : [];
    const spTop = (ge.bySponsor || []).slice(0, 5), spMax = spTop.length ? spTop[0].n : 1;
    const sps = spTop.map(x => { const sp = (M.sponsorByKey || {})[x.key]; const nm = sp ? sp.name : 'A sponsor no longer listed';
      return bar('ch-sp-' + x.key, nm, Math.round(100 * x.n / spMax), pl2(x.n, 'ad'), nm + ': ' + pl2(x.n, 'ad') + ' on games', null); });
    // R-173 part 2 (3271, 3272): Student growth's tiles.
    const growTiles = '<div class="ch-tiles">' +
      tile('up', gr.have.levels ? gr.movedUp : '–', 'Moved up a level', gr.have.levels ? 'a position, one level up' : 'counted from your next save', lg ? CHART.delta(gr.movedUp, lg.movedUp, { starts: !lvOk }) : '') +
      tile('per', num0(gr.positions.per), 'Positions per student', gr.students ? 'on average, of ' + pl2(gr.students, 'student') + ' who worked a seat' : 'no seats worked yet', lg && lg.positions.per !== null && gr.positions.per !== null ? CHART.delta(gr.positions.per, lg.positions.per) : '') +
      tile('sky', pc(gr.skyward.pct), 'Skyward matches the plan', gr.skyward.of ? gr.skyward.match + ' of ' + gr.skyward.of + ' weeks, student by student' : 'no Skyward weeks to check yet', lg ? CHART.delta(gr.skyward.pct, lg.skyward.pct, { pct: true, starts: !skOk }) : '') +
      tile('ready', readyCount, 'Ready to lead', 'Advanced on a lead position', '') + '</div>';
    if (!table) {
      const pos = posRows();
      crewBody = crewTiles + cards([
        card('ch-by-month', 'Seats filled, by month', seatsChart + hint + sideFor('ch-m'), legend),
        sports.length || schools.length ? card('ch-by-sport', 'By sport', rows(sports, 'No crew seats ' + when + ' yet.') + '<h3 class="ch-h ch-h2">By school</h3>' + rows(schools, 'No crew seats ' + when + ' yet.'), lc ? '<span class="muted ch-key">│ and “was” = ' + esc(lyName) + '</span>' : '') :
          one('ch-by-sport', 'By sport', 'No crew seats ' + when + ' yet.'),
        hard.length ? card('ch-hardest', 'Hardest seats to fill', rows(hard, '')) : one('ch-hardest', 'Hardest seats to fill', cr.seats.needed ? 'Every seat is filled.' : 'No crew seats ' + when + ' yet.'),
        card('ch-noshow-month', 'No-shows, by month', nsChart + '<div class="muted ch-hint">Pick a month to see who and which events (your screen only).' + (cr.lateChanges ? ' Late changes: ' + cr.byMonth.filter(x => x.lateChanges).map(x => x.label + ' ' + x.lateChanges).join(', ') + '.' : '') + '</div>' + sideFor('ch-n'), legend)]);
      growBody = growTiles + cards([
        pos.length ? card('ch-positions', 'Students by positions worked', rows(pos, ''), ldist ? '<span class="muted ch-key">│ and “was” = ' + esc(lyName) + '</span>' : '') : one('ch-positions', 'Students by positions worked', 'No seats worked ' + when + ' yet.'),
        ready.length ? card('ch-ready-list', 'Ready to lead', readyList + '<div class="muted ch-hint">On your screen only. Pick a name to open their skills.</div>') :
          one('ch-ready-list', 'Ready to lead', 'No one yet. Someone Advanced on a lead position' + (leadGroups.length ? ' (' + leadGroups.join(', ') + ')' : '') + ' shows here.'),
        gr.have.levels ? card('ch-up-month', 'Moved up a level, by month', upChart + '<div class="muted ch-hint">Pick a month to see who moved up (your screen only).</div>' + sideFor('ch-g'), legendIf(lvOk)) :
          one('ch-up-month', 'Moved up a level, by month', 'The app keeps skill level changes from your next save on; this chart fills in from then.'),
        gr.have.skyward ? card('ch-sky-month', 'Skyward and the app, by month', skyChart + hint + sideFor('ch-s'), legendIf(skOk)) :
          one('ch-sky-month', 'Skyward and the app, by month', 'No Skyward hours yet. Once you import them on Hours › Import, each month shows how many students’ weeks were close to the plan.')]);
      progBody = progTiles + '<div class="ch-panels ch-panels1">' + panel('ch-ev-month', 'Events crewed, by month', evChart + hint + sideFor('ch-e'), legend) + '</div>';
      gearBody = gearTiles + cards([
        AI && AI.cost > 0 ? card('ch-ai-month', 'Claude, by month', aiChart + '<div class="muted ch-hint">From Settings › General › AI’s log: what each call cost.</div>', legendIf(aiOk)) :
          one('ch-ai-month', 'Claude, by month', aiWait ? 'Counting…' : AI ? (AI.calls ? 'Nothing has cost anything yet (' + pl2(AI.calls, 'free call') + ').' : 'No Claude calls this school year yet.') : 'Claude’s numbers didn’t load; open this page again to try again.'),
        feats.length && AI.cost > 0 ? card('ch-ai-feat', 'Claude, by feature', rows(feats, '')) : one('ch-ai-feat', 'Claude, by feature', aiWait ? 'Counting…' : AI && AI.calls ? 'Nothing has cost anything yet.' : 'No Claude calls this school year yet.'),
        sps.length ? card('ch-sponsors', 'Sponsors with the most ads on games', rows(sps, '') + '<div class="muted ch-hint">An ad put on a game’s media (the app keeps no record of what actually aired).</div>') :
          one('ch-sponsors', 'Sponsors with the most ads on games', 'No sponsor ads on games ' + when + ' yet.')]);
    } else {
      // Show as a table (3278): every number on the page, this year and last.
      const th = '<th scope="col">' + esc(tyName) + '</th>' + (lc ? '<th scope="col">' + esc(lyName) + '</th>' : '');
      const tr = (label, t, l) => '<tr><th scope="row">' + esc(label) + '</th><td>' + esc(String(t)) + '</td>' + (lc ? '<td>' + esc(String(l)) + '</td>' : '') + '</tr>';
      const tbl = (id, cap, head2, body) => '<table class="ch-tbl" data-fid="' + esc(id) + '"><caption>' + esc(cap) + '</caption><thead><tr><th scope="col">' + esc(head2) + '</th>' + th + '</tr></thead><tbody>' + body + '</tbody></table>';
      const starts = (h, v) => h ? v : 'Starts this year', pl = (k, w) => k + ' ' + w + (k === 1 ? '' : 's');
      crewBody = '<div class="ch-tbls">' + tbl('ch-t-crew', 'The numbers', 'Number',
        tr('Seats filled', pc(cr.seats.pct) + ' (' + cr.seats.filled + ' of ' + cr.seats.needed + ')', lc ? pc(lc.seats.pct) + ' (' + lc.seats.filled + ' of ' + lc.seats.needed + ')' : '') +
        tr('Covers after posting', cr.covers, lc ? starts(have.covers, lc.covers) : '') + tr('No-shows', cr.noShows, lc ? lc.noShows : '') + tr('Late or left early', cr.lates, lc ? lc.lates : '') +
        tr('Late changes', cr.lateChanges, lc ? starts(have.lateChanges, lc.lateChanges) : '') + (cr.board.of ? tr('Display work loaded', pc(cr.board.pct) + ' (' + cr.board.loaded + ' of ' + cr.board.of + ')', lc ? pc(lc.board.pct) : '') : '')) +
        tbl('ch-t-month', 'By month', 'Month', idx.map(i => tr(cr.byMonth[i].label, pc(cr.byMonth[i].pct) + ' seats · ' + pl(cr.byMonth[i].events, 'event') + ' · ' + pl(cr.byMonth[i].noShows, 'no-show') + ' · ' + pl(cr.byMonth[i].lateChanges, 'late change'),
          lc ? pc(lc.byMonth[i].pct) + ' seats · ' + pl(lc.byMonth[i].events, 'event') + ' · ' + pl(lc.byMonth[i].noShows, 'no-show') : '')).join('')) +
        tbl('ch-t-sport', 'By sport', 'Sport', cr.bySport.map(x => tr(x.label, pc(x.pct) + ' (' + x.filled + ' of ' + x.needed + ')', lc ? pc(lastOf(lc.bySport, x.key)) : '')).join('')) +
        tbl('ch-t-school', 'By school', 'School', cr.bySchool.map(x => tr(x.label, pc(x.pct) + ' (' + x.filled + ' of ' + x.needed + ')', lc ? pc(lastOf(lc.bySchool, x.key)) : '')).join('')) +
        tbl('ch-t-hard', 'Hardest seats to fill', 'Position', cr.hardest.map(h => tr(h.label, h.open + ' open', lc ? ((lc.hardest.filter(y => y.role === h.role)[0] || { open: 0 }).open + ' open') : '')).join('')) + '</div>';
      growBody = '<div class="ch-tbls">' + tbl('ch-t-growth', 'The numbers', 'Number',
        tr('Moved up a level', gr.have.levels ? gr.movedUp : 'Starts with your next save', lg ? starts(lvOk, lg.movedUp) : '') +
        tr('Positions per student', num0(gr.positions.per), lg ? num0(lg.positions.per) : '') +
        tr('Skyward matches the plan', gr.skyward.of ? pc(gr.skyward.pct) + ' (' + gr.skyward.match + ' of ' + gr.skyward.of + ' weeks)' : 'No Skyward weeks yet', lg ? starts(skOk, pc(lg.skyward.pct)) : '') +
        tr('Ready to lead', readyCount, lg ? '–' : '')) +
        tbl('ch-t-positions', 'Students by positions worked', 'Positions', dist.map((k, i) => tr(POS[i], pl2(k, 'student'), ldist ? pl2(ldist[i], 'student') : '')).join('')) +
        // 5-second test: one number per cell; a table per chart (moved up; Skyward only once it has weeks).
        tbl('ch-t-growth-month', 'Moved up a level, by month', 'Month', idx.map(i => tr(gr.byMonth[i].label, gr.have.levels ? gr.byMonth[i].movedUp : '–', lg ? (lvOk ? lg.byMonth[i].movedUp : '–') : '')).join('')) +
        (gr.have.skyward || skOk ? tbl('ch-t-sky-month', 'Skyward matches the plan, by month', 'Month', idx.map(i => tr(gr.byMonth[i].label, gr.byMonth[i].skyOf ? pc(gr.byMonth[i].skyPct) + ' (' + gr.byMonth[i].skyMatch + ' of ' + gr.byMonth[i].skyOf + ')' : '–',
          lg ? (skOk && lg.byMonth[i].skyOf ? pc(lg.byMonth[i].skyPct) : '–') : '')).join('')) : '') + '</div>';
      progBody = '<div class="ch-tbls">' + tbl('ch-t-prog', 'The numbers', 'Number', tr('Events crewed', pg.events, lp ? lp.events : '') + tr('Broadcasts', pg.broadcasts, lp ? lp.broadcasts : '') +
        tr('Independent games filmed', pg.ind.filmed + ' of ' + pg.ind.of, lp ? lp.ind.filmed + ' of ' + lp.ind.of : '') + tr('Crew hours', pg.crewHours, lp ? lp.crewHours : '') + tr('Students on crew', pg.students, lp ? lp.students : '')) + '</div>';
      // R-173 part 3: Gear, sponsors and Claude, every number
      gearBody = '<div class="ch-tbls">' + tbl('ch-t-gear', 'The numbers', 'Number',
        tr('Repairs opened', ge.repairs + ' ($' + (+ge.spent).toFixed(2) + ')', lge ? starts(lge.have.repairs, lge.repairs + ' ($' + (+lge.spent).toFixed(2) + ')') : '') +
        tr('Gear out now', outNow.length + ' (' + pl(outKits, 'kit') + ', ' + pl(outNow.length - outKits, 'item') + ')', lc ? '–' : '') +
        tr('Sponsor ads on games', ge.ads + ' (' + pl(ge.sponsors, 'sponsor') + ')', lge ? starts(lge.have.ads, lge.ads + ' (' + pl(lge.sponsors, 'sponsor') + ')') : '') +
        tr('Claude this school year', AI ? money(AI.cost) + ' (' + pl(AI.calls, 'call') + ')' : '–', lc ? (AL ? starts(aiOk, money(AL.cost)) : '–') : '')) +
        (AI && AI.calls ? tbl('ch-t-ai-month', 'Claude, by month', 'Month', idx.map(i => tr(AI.byMonth[i].label, money(AI.byMonth[i].cost), lc ? (aiOk ? money(AL.byMonth[i].cost) : '–') : '')).join('')) +
          tbl('ch-t-ai-feat', 'Claude, by feature', 'Feature', AI.byFeature.map(f => tr(f.label, money(f.cost) + ' (' + pl(f.calls, 'call') + ')', lc ? '–' : '')).join('')) : '') + '</div>';
    }
    return '<div class="ds ch-page">' + head + chips + '<p class="ch-lead">' + lead + '</p>' +
      '<section class="ch-sec" id="ch-crew" data-fid="ch-crew"><h2 class="ch-sh">Crew health</h2>' + crewBody + '</section>' +
      '<section class="ch-sec" id="ch-growth" data-fid="ch-growth"><h2 class="ch-sh">Student growth</h2>' + growBody + '</section>' +
      '<section class="ch-sec" id="ch-program" data-fid="ch-program"><h2 class="ch-sh">Program at a glance</h2>' + progBody + '</section>' +
      '<section class="ch-sec" id="ch-gear" data-fid="ch-gear"><h2 class="ch-sh">Gear, sponsors and Claude</h2>' + gearBody + '</section>' +
      '<p class="muted ch-foot">Who worked most, and each student’s shifts, stay on People › Roster.</p></div>';
  }
};

Object.assign(Act, {
  chScope(el) { App.ui.chScope = el.dataset.v === 'year' ? 'year' : ''; App.tmp.chPick = null; App.persistUI(); UI.render(); },
  /** R-173 part 1: Next to last year (on by default, 3265) and Show as a table (3278); both remembered. */
  chLast() { App.ui.chNoLast = !App.ui.chNoLast; App.persistUI(); UI.render(); },
  chTable() { App.ui.chTable = !App.ui.chTable; App.tmp.chPick = null; App.persistUI(); UI.render(); },
  /** A chip glides to its part by a click and jumps by a key (DESIGN.md › 9: UI.flash). */
  chJump(el) {
    const sec = $('#ch-' + (['program', 'growth', 'gear'].indexOf(el.dataset.v) >= 0 ? el.dataset.v : 'crew')); if (!sec) return;
    sec.scrollIntoView({ block: 'start', behavior: UI.inputKind === 'key' ? 'auto' : 'smooth' });  // a section is tall: its heading at the top
    const h = sec.querySelector('.ch-sh'); if (h) { h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } }
  },
  /** R-173 part 3 (3275): Print for admin…: one Letter page of counts, as the page is set (So far or Whole school year; next to
   * last year when that's on). C.adminPrintHtml takes numbers only; the print window's Save as PDF makes the file. */
  chPrint() {
    const M = App.M, all = App.ui.chScope === 'year', P0 = CHART.past(), cmpOn = !App.ui.chNoLast, today = C.dayOf(M.now);
    const L = cmpOn && P0.state === 'ok' ? (all ? P0.data.whole : P0.data.sofar) : null;
    const ty = C.yearNumbers(M.db, M.year, { M: M, until: all ? '' : today, counts: true });
    const ready = {}; C.readyToLead(M, App.SK).forEach(r => { ready[r.student] = 1; });
    FILES.printHtml(C.adminPrintHtml({ ty: ty, ly: L, ready: Object.keys(ready).length, gearOut: C.yearEndKitsOut(M).length },
      { year: M.year, lastYear: L ? P0.data.year : '', sofar: !all, until: today, lastUntil: C.sameDayYearBefore(today), made: today }));
  },
  /** R-173 part 2: from a Skyward month to Hours › Checks. */
  chHours() { UI.goTo({ tab: 'k-checks' }); },
  /** Pick a month's bar: list what's behind it beside the chart; pick it again to close (3277). */
  chMonth(el) {
    const p = App.tmp.chPick, v = { chart: el.dataset.chart, mm: el.dataset.v };
    App.tmp.chPick = p && p.chart === v.chart && p.mm === v.mm ? null : v; UI.render();
  },
  /** ✎ Note, the key N and New note: a note on what is on screen (2913). */
  noteNew() { NOTE.open(NOTE.onNow()); },
  noteAdd(el) { NOTE.open({ eventKey: el.dataset.event || '', studentKey: el.dataset.student || '' }); },
  noteSave() { NOTE.save(); },
  noteCancel() { NOTE.close(); },
  noteTagOn(el) { const t = App.tmp.note; if (!t) return; const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value; if (t.tags.indexOf(el.dataset.v) < 0) t.tags.push(el.dataset.v); NOTE.draw('tag'); },
  noteTagOff(el) { const t = App.tmp.note; if (!t) return; const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value; t.tags = t.tags.filter(g => g !== el.dataset.v); NOTE.draw('tag'); },
  noteOnPick() { const t = App.tmp.note; if (!t) return; const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value; t.step = 'on'; t.pick = ''; NOTE.draw(); },
  noteOnBack() { const t = App.tmp.note; if (!t) return; t.step = ''; NOTE.draw('text'); },
  noteOnLoose() { const t = App.tmp.note; if (!t) return; const ta = $('#overlay [data-note-text]'); if (ta) t.text = ta.value; t.eventKey = ''; t.studentKey = ''; t.step = ''; NOTE.draw('text'); },
  notePickOne(el) { const t = App.tmp.note; if (!t) return; if (el.dataset.kind === 'student') t.studentKey = el.dataset.key; else t.eventKey = el.dataset.key; t.step = ''; NOTE.draw('text'); },
  /** A note's …: Edit, Change what it's on, Remove (Undo). */
  noteMore(el) {
    const k = el.dataset.key;
    UI.pop(el, '<button data-act="noteEdit" data-key="' + esc(k) + '" data-fid="nt-edit">' + icon('edit', 'ico-sm') + 'Edit</button>' +
      '<button data-act="noteMove" data-key="' + esc(k) + '" data-fid="nt-move">Change what it’s on…</button>' +
      '<button data-act="noteRemove" data-key="' + esc(k) + '" data-fid="nt-remove">Remove</button>');
  },
  noteEdit(el) { UI.closePop(); NOTE.open({ key: el.dataset.key }); },
  noteMove(el) { UI.closePop(); NOTE.open({ key: el.dataset.key, step: 'on' }); },
  noteRemove(el) { UI.closePop(); NOTE.remove(el.dataset.key); },
  ntChip(el) { const v = el.dataset.v || ''; App.ui.ntChip = App.ui.ntChip === v ? '' : v; App.persistUI(); UI.render(); },
  ntYears(el) { App.ui.ntYears = el.dataset.v === 'all' ? 'all' : ''; App.ui.ntChip = ''; App.persistUI(); UI.render(); }
});

/* R-164 part 1 (decisions 3691–3693): Extras › Themes, a card per theme with its picture (light and dark, drawn in CSS: .thm-pic) and Use
 * this theme. The choice is this computer's (App.ui.look), the same one as Settings › General › This computer › Theme (Act.look). */
const THEME_INFO = {
  standard: 'Today’s look: a dark masthead over a light working floor, blue main buttons.',
  onair: 'Studio black with warm lettering; red only for what is live. Light or dark still follows Settings › General › This computer.'
};
Views['x-themes'] = {
  render() {
    const cur = App.ui.look || 'standard';
    const pic = (k, mode) => '<div class="thm-pic thm-' + k + ' thm-' + mode + '" aria-hidden="true"><div class="thm-mast"><i class="thm-dot"></i><b></b></div>' +
      '<div class="thm-floor"><div class="thm-panel"><b></b><b></b><b class="short"></b><i class="thm-btn"></i></div></div></div>';
    const card = ([k, name]) => '<section class="panel thm-card" data-theme-card="' + esc(k) + '" data-find-row><div class="panel-h"><h2 class="ds-h2">' + esc(name) + '</h2>' +
      (k === cur ? '<span class="tag ok" data-theme-on>' + icon('check', 'ico-xs') + 'In use</span>' : '') + '<span class="grow"></span>' +
      (k === cur ? '' : '<button class="btn primary" data-act="look" data-v="' + esc(k) + '" data-fid="thm-use-' + esc(k) + '">Use this theme</button>') + '</div>' +
      '<div class="panel-b"><p class="muted thm-what">' + esc(THEME_INFO[k] || '') + '</p><div class="thm-pics">' + pic(k, 'light') + pic(k, 'dark') + '</div>' +
      '<div class="thm-cap muted"><span>Light</span><span>Dark</span></div></div></section>';
    return '<div class="ds thm-page"><div class="page-head"><h1 class="page-title">Themes</h1></div>' +
      '<div class="thm-grid">' + C.THEMES.map(card).join('') + '</div></div>';
  }
};
