/* PiRaiders Scheduler — Library › Media › Graphics…: OGraf graphics for the NDI Playback Engine (docs/engine/GRAPHICS_1.md and GRAPHICS_2.md). The server takes each
 * .ograf.zip in from PiRaiders Imports and checks it (gas/Graphics.gs); here he says where each one goes: games or a sport, the playback system, the
 * output and the words he types. The rules are Core's (graphicPlace); a graphic with no place is "not assigned" and on the To-do. */
const GFX = {
  /** The button on Library › Media: while a playback system can take graphics, or one is here. */
  button() {
    const L = C.graphicList(App.M); if (!L.length && !C.graphicSystems(App.M).length) return '';
    const n = L.filter(g => !C.graphicAssigned(App.M, g)).length;
    return '<button class="btn" data-act="gfxOpen" data-fid="lib-graphics" title="Graphics the playback PC plays, like a matchup: which games, which output and the words on them">Graphics…' + (n ? ' <span class="muted">' + n + ' not assigned</span>' : '') + '</button>';
  },
  one(id) { return C.graphicList(App.M).find(g => g.id === id) || null; },
  sysName(k) { const b = App.M.boardByKey[k]; return b ? b.name : 'a playback system that was removed'; },
  placeWords(p) {
    const evs = (p.events || []).map(k => App.M.eventByKey[k]).filter(Boolean), more = evs.length - 2;
    return (p.sport ? 'Every ' + p.sport + ' game' : evs.length ? evs.slice(0, 2).map(e => e.name + ', ' + C.fmtDate(e.date, { weekday: false })).join('; ') + (more > 0 ? ' and ' + plural(more, 'more game', 'more games') : '') : 'Games that were removed') + ' · ' + GFX.sysName(p.system) + ' · Output ' + p.output;
  },
  /** Why it doesn't play yet although it is assigned, or ''. */
  notYet(system, needs) {
    if (!C.feedOn(App.M.settings)) return 'Nothing goes to the playback PC while the event feed is off (Settings › General › Playback Systems).';
    const L = MACH.list(); if (!L) return '';
    return C.graphicAble(system, needs, L.filter(m => m.paired)) ? '' : 'The playback PC for ' + GFX.sysName(system) + ' can’t play this graphic yet. You can assign it now: it goes there once the PC is up to date.';
  },
  /** Where a standings graphic gets its table, for the window that says where it goes. */
  standings(system) {
    const L = MACH.list(), S = C.standingsOf(App.M);
    if (L && !C.graphicAble(system, [], L.filter(m => m.paired), C.GRAPHIC_CONTRACT_2)) return 'The playback PC for ' + GFX.sysName(system) + ' can’t take the standings from the app yet. Until it is up to date, someone types them there.';
    return S && S.games.length ? 'It shows the table on Library › Standings, on ' + S.sport + ' games.' : 'There is no district table yet. Set it up on Library › Standings; until then this graphic is left out of its games.';
  },
  open() {
    const M = App.M, ro = App.readOnly(), s = App.tmp.gfx || {}, L = C.graphicList(M), look = s.look;
    const notes = [...new Set(L.flatMap(g => C.graphicOn(M, g).map(p => GFX.notYet(p.system, g.needs))).filter(Boolean))];
    const rows = L.map(g => {
      const on = C.graphicOn(M, g), ok = C.graphicAssigned(M, g), bad = C.graphicTrouble(M, g), f = 'gfx-' + g.id;
      return '<section class="gfx-row" data-gfx="' + esc(g.id) + '"><div class="row"><b class="gfx-name">' + esc(g.name) + '</b> <span class="muted">version ' + esc(g.version) + '</span>' + (ok ? '' : ' <span class="tag warn">Not assigned</span>') + '<span class="grow"></span>' +
        (ro ? '' : '<button class="btn sm' + (ok ? '' : ' primary') + '" data-act="gfxPlace" data-id="' + esc(g.id) + '" data-fid="' + esc(f) + '-add">' + (on.length ? 'Add a place…' : 'Say where it goes…') + '</button><button class="btn sm ghost" data-act="gfxRemove" data-id="' + esc(g.id) + '" data-fid="' + esc(f) + '-del" aria-label="' + esc('Remove ' + g.name) + '">Remove</button>') + '</div>' +
        (bad ? '<div class="note warn">' + esc(bad.words) + '</div>' : '') +
        on.map(p => '<div class="row gfx-on"><span class="grow">' + esc(GFX.placeWords(p)) + (C.graphicReaches(M, p) ? '' : ' <span class="tag warn">Plays nowhere</span>') + '</span>' + (ro ? '' : '<button class="btn xs ghost" data-act="gfxPlace" data-id="' + esc(g.id) + '" data-k="' + esc(p.k) + '" data-fid="' + esc(f + '-' + p.k) + '" aria-label="' + esc('Change where ' + g.name + ' goes: ' + GFX.placeWords(p)) + '">Change…</button>' +
          '<button class="btn xs ghost" data-act="gfxOff" data-id="' + esc(g.id) + '" data-k="' + esc(p.k) + '" data-fid="' + esc(f + '-' + p.k) + '-off" aria-label="' + esc('Take ' + g.name + ' off: ' + GFX.placeWords(p)) + '">Take off</button>') + '</div>').join('') + '</section>';
    }).join('');
    const said = s.busy ? 'Looking in PiRaiders Imports…' : s.error ? 'Couldn’t look in PiRaiders Imports: ' + s.error : look && !look.folder ? 'There is no PiRaiders Imports folder in your Drive yet. Make one, then put the graphic’s file in it.' : look ? 'Looked in PiRaiders Imports: ' + (look.added.length + look.changed.length ? [look.added.length ? plural(look.added.length, 'new graphic') : '', look.changed.length ? plural(look.changed.length, 'graphic') + ' changed' : ''].filter(Boolean).join(', ') + '.' : 'nothing new.') : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Graphics</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-gfx-win><p style="margin:0">Put a graphic’s .ograf.zip file in PiRaiders Imports in your Drive. The app checks it and lists it here. A new version takes the old one’s place on the same games.</p>' +
      '<div class="muted" role="status" data-gfx-said' + (s.busy ? ' aria-busy="true"' : '') + '>' + esc(said) + '</div>' +
      (look && look.refused.length && !s.busy ? '<div class="note warn" data-gfx-refused>' + look.refused.map(r => '<div><b>' + esc(r.name) + '</b> wasn’t taken. ' + esc(r.words) + '</div>').join('') + '</div>' : '') +
      notes.map(n => '<div class="note" data-gfx-notyet>' + esc(n) + '</div>').join('') + (rows || (s.busy ? '' : '<p class="muted" style="margin:0">No graphics yet.</p>')) + '</div>' +
      '<div class="modal-f"><span class="grow"></span>' + (ro ? '' : '<button class="btn" data-act="gfxLook" data-fid="gfx-look"' + (s.busy ? ' disabled' : '') + '>Check the folder</button>') + '<button class="btn primary" data-act="closeModal" data-fid="gfx-close">Close</button></div>', { tag: 'graphics', wide: true });
  },
  redraw() { if (UI.modalIs('graphics')) { const f = document.activeElement && document.activeElement.dataset.fid; GFX.open(); const b = f && $('#overlay [data-fid="' + cssv(f) + '"]'); if (b && !b.disabled) b.focus(); } },
  /** Look in the folder. ask: a new graphic asks where it goes when it is the only thing on screen. */
  async look(force) {
    const s = App.tmp.gfx = { busy: true }; GFX.redraw();
    try {
      const r = await Api.graphicsLook({ year: App.viewYear, force: !!force }); if (r.db) { const lost = Store.rebase(r.db, r.revision); App.rebuild(); if (lost.length) { s.busy = false; s.look = r.look; UI.render(); UI.conflictDialog([], lost); return; } }
      s.look = r.look;
    } catch (e) { s.error = (e && e.message) || String(e); }
    s.busy = false; if (s.look && (s.look.added.length || s.look.changed.length)) { SENDF.waitStale(); UI.render(); }  // Today's count of new files is asked again
    if (!UI.modalIs('graphics')) return;
    const fresh = s.look && s.look.added.find(id => { const g = GFX.one(id); return g && !C.graphicAssigned(App.M, g); });
    if (fresh) GFX.place(fresh); else GFX.redraw();
  },
  /* ---- Where it goes */
  place(id, k) {
    const g = GFX.one(id); if (!g || App.readOnly()) return;
    const M = App.M, was = C.graphicOn(M, g).find(p => p.k === k), sys = C.graphicSystems(M);
    App.tmp.gfxPlace = { id, k: was ? k : '', events: was ? (was.events || []).slice() : [], sport: was ? was.sport || '' : '', by: was && !was.sport ? 'games' : 'sport', system: was ? was.system : sys.length === 1 ? sys[0].key : '', output: was ? was.output : 1, sponsor: was ? was.sponsor || '' : '', typed: Object.assign({}, was && was.typed) };
    GFX.draw();
  },
  draw(why, field) {
    const M = App.M, d = App.tmp.gfxPlace, g = d && GFX.one(d.id); if (!g) { UI.closeModal(); return; }
    const games = d.system ? C.graphicGames(M, d.system) : [], picked = d.events.filter(k => !games.some(e => e.key === k) && C.graphicPlaysOn(M, k, d.system)).map(k => M.eventByKey[k]);
    const sports = [...new Set(games.map(e => e.type).concat(d.sport || []))].sort(), on = (a, b) => a === b ? ' selected' : '', ck = v => v ? ' checked' : '', bad = f => field === f ? ' aria-invalid="true" aria-describedby="gfxWhy"' : '';
    const pick = (v, label) => '<label class="check"><input type="radio" name="gfxBy" value="' + v + '" data-change="gfxDraw"' + ck(d.by === v) + '>' + label + '</label>';
    const where = !d.system ? '' : !games.length && !picked.length && !d.sport ? '<p class="muted" style="margin:0">No coming games play there.</p>' : d.by === 'sport'
      ? '<label class="field">Sport<select class="sel" data-gfx-f="sport" data-fid="gfx-sport"' + bad('where') + '><option value="">Pick a sport</option>' + sports.map(t => '<option' + on(t, d.sport) + '>' + esc(t) + '</option>').join('') + '</select></label>'
      : '<fieldset class="gfx-games"' + bad('where') + '><legend class="sr">Games</legend>' + picked.concat(games).map(e => '<label class="check"><input type="checkbox" data-gfx-ev="' + esc(e.key) + '"' + ck(d.events.indexOf(e.key) >= 0) + '>' + esc(e.name) + ' <span class="muted">' + esc(C.fmtDate(e.date)) + '</span></label>').join('') + '</fieldset>';
    const typed = g.fields.map(f => {
      const v = d.typed[f.n] || '', at = ' data-gfx-t="' + esc(f.n) + '" data-fid="gfx-t-' + esc(f.n) + '"' + bad(f.n), hint = f.d ? '<span class="hint">Blank keeps “' + esc(f.d) + '”</span>' : '';
      return '<label class="field">' + esc(f.l) + (f.k === 'dropdown' ? '<select class="sel"' + at + '><option value="">As designed</option>' + (f.o || []).map(o => '<option value="' + esc(o.v) + '"' + on(o.v, v) + '>' + esc(o.t) + '</option>').join('') + '</select>'
        : f.k === 'textarea' ? '<textarea class="inp" rows="2" maxlength="500"' + at + '>' + esc(v) + '</textarea>' + hint : '<input class="inp" maxlength="500" value="' + esc(v) + '"' + at + '>' + hint) + '</label>';
    }).join('');
    const table = g.needs.indexOf('standings') >= 0 && d.system ? GFX.standings(d.system) : '', not = d.system ? GFX.notYet(d.system, g.needs) : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Where does “' + esc(g.name) + '” go?</div><button class="icon-btn" data-act="gfxCancel" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-gfx-place><div class="grid-2"><label class="field">Playback system<select class="sel" data-gfx-f="system" data-change="gfxDraw" data-fid="gfx-system"' + bad('system') + '><option value="">Pick a playback system</option>' + C.graphicSystems(M).map(b => '<option value="' + esc(b.key) + '"' + on(b.key, d.system) + '>' + esc(b.name) + '</option>').join('') + '</select></label>' +
      '<label class="field">Output<select class="sel" data-gfx-f="output" data-fid="gfx-output"' + bad('output') + '>' + C.MEDIA_OUTPUTS.map(n => '<option value="' + n + '"' + on(n, +d.output) + '>Output ' + n + '</option>').join('') + '</select></label></div>' +
      (d.system ? '<div class="row" role="radiogroup" aria-label="Which games">' + pick('sport', 'Every game of a sport') + pick('games', 'Games you pick') + '</div>' : '') + where +
      (g.facts.indexOf('sponsorName') >= 0 ? '<label class="field">Sponsor<select class="sel" data-gfx-f="sponsor" data-fid="gfx-sponsor"' + bad('sponsor') + '><option value="">No sponsor</option>' + (M.sponsors || []).filter(s => s.active || s.key === d.sponsor).map(s => '<option value="' + esc(s.key) + '"' + on(s.key, d.sponsor) + '>' + esc(s.name) + '</option>').join('') + '</select></label>' : '') +
      (typed ? '<p class="muted" style="margin:0">School names, colors and the time fill in by themselves. A student’s name, number or photo doesn’t go here.</p>' + typed : '') +
      (g.needs.indexOf('person') >= 0 ? '<div class="note">Its player fields stay empty until someone types them at the playback PC.</div>' : '') + (table ? '<div class="note" data-gfx-standings>' + esc(table) + '</div>' : '') + (not ? '<div class="note" data-gfx-notyet>' + esc(not) + '</div>' : '') +
      '</div>' +
      '<div class="modal-f"><div id="gfxWhy" class="warn-text grow" role="alert" data-gfx-why>' + esc(why || '') + '</div><button class="btn" data-act="gfxCancel" data-fid="gfx-cancel">' + (C.graphicOn(M, g).length ? 'Cancel' : 'Not now') + '</button><button class="btn primary" data-act="gfxSave" data-fid="gfx-save">Save</button></div>', { tag: 'gfxplace', sticky: true });
  },
  /** What is in the window now. */
  take() {
    const d = App.tmp.gfxPlace, by = $('#overlay [name="gfxBy"]:checked'); if (!d) return null;
    $$('#overlay [data-gfx-f]').forEach(x => { d[x.dataset.gfxF] = x.value; }); $$('#overlay [data-gfx-t]').forEach(x => { d.typed[x.dataset.gfxT] = x.value; });
    if (by) d.by = by.value;
    const boxes = $$('#overlay [data-gfx-ev]'); if (boxes.length) d.events = d.events.filter(k => !boxes.some(b => b.dataset.gfxEv === k)).concat(boxes.filter(b => b.checked).map(b => b.dataset.gfxEv));
    return d;
  },
  save(label, g, k, place) {
    const key = C.GRAPHIC_ON_KEY + g.id, v = C.graphicOnValue(C.graphicPut(g, k, place));
    GFX.commit(label, tx => { if (tx.get('Settings', key)) tx.patch('Settings', key, { Value: v }); else tx.put('Settings', { Setting: key, Value: v, Notes: '' }); });
  },
  /** One step, and the open window follows its Undo and Redo. */
  commit(label, fn) {
    Store.commit(label, fn); const st = Store.undo[Store.undo.length - 1], again = () => setTimeout(() => GFX.redraw()); if (st && st.label === label) { st.onUndo = again; st.onRedo = again; }
  }
};
Object.assign(Act, {
  gfxOpen() { MACH.look(); App.tmp.gfx = {}; GFX.open(); if (!App.readOnly()) GFX.look(); },
  gfxLook() { GFX.look(true); },
  gfxPlace(el) { GFX.place(el.dataset.id, el.dataset.k); },
  gfxDraw(el) { const f = el.dataset.fid || '', v = el.value, by = el.name; GFX.take(); GFX.draw(); const b = f ? $('#overlay [data-fid="' + cssv(f) + '"]') : $('#overlay [name="' + cssv(by) + '"][value="' + cssv(v) + '"]'); if (b) b.focus(); },
  gfxSave() {
    const d = GFX.take(), g = d && GFX.one(d.id); if (!g) { UI.closeModal(); return; }
    const k = d.k || 'p' + (1 + Math.max(0, ...g.on.map(p => +String(p.k).slice(1) || 0))), r = C.graphicPlace(App.M, g, { k, system: d.system, output: d.output, sponsor: d.sponsor, sport: d.by === 'sport' ? d.sport : '', events: d.by === 'sport' ? [] : d.events, typed: d.typed });
    const no = (why, field) => { GFX.draw(why, field); const b = $('#overlay [aria-invalid]'); if (b) (b.matches('fieldset') ? b.querySelector('input') || b : b).focus(); };
    if (!r.place) return no(d.by === 'sport' && !d.sport ? 'Pick a sport.' : r.why, r.field);
    try { GFX.save('Graphic: ' + g.name + ' goes on ' + GFX.placeWords(r.place), g, k, r.place); } catch (e) { return no(e.message || String(e)); }
    App.tmp.gfxPlace = null; GFX.open(); UI.toast('Saved where “' + g.name + '” goes.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  gfxCancel() {
    const d = App.tmp.gfxPlace, g = d && GFX.one(d.id); App.tmp.gfxPlace = null; GFX.open();
    if (g && !C.graphicAssigned(App.M, g)) UI.toast('“' + g.name + '” is not assigned yet. It’s on your To-do.');
  },
  gfxOff(el) {
    const g = GFX.one(el.dataset.id); if (!g) return;
    GFX.save('Graphic: ' + g.name + ' off ' + GFX.placeWords(g.on.find(p => p.k === el.dataset.k) || {}), g, el.dataset.k, null); GFX.open();
    UI.toast('Took “' + g.name + '” off.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  gfxRemove(el) {
    const g = GFX.one(el.dataset.id); if (!g) return;
    GFX.commit('Remove the graphic ' + g.name, tx => { tx.del('Settings', C.GRAPHIC_KEY + g.id); if (tx.get('Settings', C.GRAPHIC_ON_KEY + g.id)) tx.del('Settings', C.GRAPHIC_ON_KEY + g.id); }); GFX.open();
    UI.toast('Removed “' + g.name + '”. Its file stays in your Drive; Check the folder brings it back.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
['gfxPlace', 'gfxSave', 'gfxOff', 'gfxRemove', 'gfxLook'].forEach(a => EDIT_ACTS.add(a));
