/* 2.24.0 (R-29, decisions 693–709): Arrange Home and the Overviews.
 * The rule lives in core (Core.LAYOUTS, layoutRead, layoutValue, layoutMove, layoutHide). This file:
 *  - LAY.page(screen, secs) draws a screen's sections in your order; a hidden section is drawn inside a hidden box so a link
 *    or Show me can still find it (UI.flash calls LAY.peekAt, which shows it for this visit: decision 704);
 *  - Arrange mode: the bar, one line per section with a drag handle, ↑ ↓, Hide / Show, Arrange cards (decisions 693, 694, 699–701);
 *  - dragging with any pointer (mouse, finger, pen): LAYDRAG;
 *  - the Hidden here line (703) and Setup › Preferences › Home and Overviews › Layouts (705, LAY.prefs).
 * Every change is one Settings row per screen, written like any setting: one Undo step, Save to Sheet writes it (696). */
'use strict';

const LAY = {
  TAB: { home: 'home', hire: 'h-season' },  // 2.85.0 (R-118 slice 2, 2243): Today and Hiring › Season; Crews' and Independent's Overviews are gone
  read(screen) { return C.layoutRead(App.M.settings, screen); },
  /** Is Arrange on for this screen? Off in a closed school year (697) and as soon as you leave the screen. */
  arranging(screen) {
    const a = App.tmp.arrange;
    return !!(a && a.screen === screen && a.tab === App.ui.tab && !App.readOnly());
  },
  slug(s) { return String(s).replace(/[^A-Za-z0-9_-]+/g, '-'); },
  /** The Arrange button on a screen's title line. */
  btn(screen) {
    const ro = App.readOnly(), on = LAY.arranging(screen);
    return '<button class="btn sm lay-open' + (on ? ' on' : '') + '" data-act="layArrange" data-screen="' + esc(screen) + '" data-fid="lay-arr-' + esc(screen) + '" aria-pressed="' + on + '" title="' +
      (ro ? 'Switch to this school year to arrange' : 'Put this screen’s sections in your order, or hide some') + '">' + icon('sliders') + 'Arrange</button>';
  },
  peeked(screen, key) { const p = App.tmp.layPeek; return !!(p && p.tab === App.ui.tab && p.keys[screen + ':' + key]); },
  /** A link or Show me landed on a hidden section: show it for this visit (decision 704). key = "screen:id" or "screen:id.part". */
  peekAt(full) {
    const p = App.tmp.layPeek && App.tmp.layPeek.tab === App.ui.tab ? App.tmp.layPeek : { tab: App.ui.tab, keys: {} };
    p.keys[full] = true; App.tmp.layPeek = p;
  },
  hiddenBox(screen, key, html) {
    if (!html) return '';
    html = html.replace(/(<details class="hc-more") open/g, '$1');  // bug-check: a hidden calendar's View settings is never the open one (Esc, outside clicks)
    return '<div class="lay-hid" data-lay-hidden="' + esc(screen) + ':' + esc(key) + '" hidden>' + html + '</div>';
  },
  peekNote(screen, key, name) {
    return '<div class="note info lay-peek" data-lay-peek="' + esc(key) + '"><span><b>' + esc(name) + '</b> is hidden in your layout; it shows for this visit.</span>' +
      '<button class="btn xs" data-act="layShow" data-screen="' + esc(screen) + '" data-key="' + esc(key) + '" data-fid="lay-peek-' + LAY.slug(key) + '"' + (App.readOnly() ? ' title="Switch to the current school year to change your layout"' : '') + '>Show it always</button></div>';
  },
  partName(s, p) { const x = (s.parts || []).filter(q => q[0] === p)[0]; return x ? x[1] : p; },
  /** Draw a screen. secs: { id: () => html } or, for a side-by-side row, { id: { part: pid => html, row: [pids] => html } }.
   * A function may return '' (nothing to show right now): the section is left out. */
  page(screen, secs) {
    if (LAY.arranging(screen)) return LAY.arrange(screen);
    const L = LAY.read(screen), off = [];
    let out = '';
    L.order.forEach(id => {
      const s = C.layoutSection(screen, id), f = secs[id]; if (!s || !f) return;
      if (s.parts) {
        const order = L.parts[id] || [], hid = p => !!L.hidden[id + '.' + p], peek = p => hid(p) && LAY.peeked(screen, id + '.' + p);
        const show = order.filter(p => !hid(p) || peek(p)), gone = order.filter(p => hid(p) && !peek(p));
        gone.forEach(p => off.push(LAY.partName(s, p)));
        const html = show.length ? f.row(show) : '';
        if (html) out += '<div class="lay-sec" data-lay-sec="' + esc(id) + '">' + show.filter(peek).map(p => LAY.peekNote(screen, id + '.' + p, LAY.partName(s, p))).join('') + html + '</div>';
        out += gone.map(p => LAY.hiddenBox(screen, id + '.' + p, f.part(p))).join('');
        return;
      }
      if (L.hidden[id] && !LAY.peeked(screen, id)) { off.push(s.name); out += LAY.hiddenBox(screen, id, f()); return; }
      const html = f(); if (!html) return;
      out += '<div class="lay-sec" data-lay-sec="' + esc(id) + '">' + (L.hidden[id] ? LAY.peekNote(screen, id, s.name) : '') + html + '</div>';
    });
    if (off.length) out += '<div class="lay-off muted" data-lay-off="' + esc(screen) + '">Hidden here: ' + esc(off.join(', ')) + ' · <button class="linkish" data-act="layArrange" data-screen="' + esc(screen) + '">Arrange</button></div>';
    return out;
  },
  /** Cards in your order (Scheduler and Hiring cardSpecs, Independent's counts, Home's workspace boxes). */
  sortCards(screen, sec, items, idOf) { return C.layoutSort(items, (LAY.read(screen).cards || {})[sec], idOf); },
  /* ---- Arrange mode */
  mv(screen, what, sec, id, dir, name, first, last, fidPre) {
    const up = what === 'card' ? '←' : '↑', down = what === 'card' ? '→' : '↓', w = what === 'card' ? ['earlier', 'later'] : ['up', 'down'];
    const b = (d, txt, dis, word) => '<button class="icon-btn sm lay-mv" data-act="layMove" data-screen="' + esc(screen) + '" data-what="' + esc(what) + '" data-sec="' + esc(sec) + '" data-id="' + esc(id) + '" data-dir="' + esc(d) + '"' +
      ' data-fid="' + fidPre + (d < 0 ? 'up' : 'dn') + '-' + LAY.slug(sec ? sec + '-' + id : id) + '" aria-label="Move ' + esc(name) + ' ' + word + '"' + (dis ? ' aria-disabled="true"' : '') + '>' + txt + '</button>';
    return '<span class="lay-btns">' + b(-1, up, first, w[0]) + b(1, down, last, w[1]) + '</span>';
  },
  hideBtn(screen, key, name, hidden) {
    return '<button class="btn xs lay-hide' + (hidden ? ' primary' : '') + '" data-act="layHide" data-screen="' + esc(screen) + '" data-key="' + esc(key) + '" data-on="' + (hidden ? '0' : '1') + '" data-fid="lay-hide-' + LAY.slug(key) + '"' +
      ' aria-label="' + (hidden ? 'Show ' : 'Hide ') + esc(name) + '">' + (hidden ? 'Show' : 'Hide') + '</button>';
  },
  grip(name) { return '<span class="lay-grip" data-lay-grip title="Drag to move" aria-hidden="true">' + icon('grip') + '</span>'; },
  arrange(screen) {
    const def = C.LAYOUTS[screen], L = LAY.read(screen), a = App.tmp.arrange, usual = !C.layoutValue(L), n = L.order.length;
    const bar = '<div class="lay-bar" role="region" aria-label="Arrange ' + esc(def.name) + '"><div class="lay-bar-t"><b>Arranging ' + esc(def.name) + '</b>' +
      '<span class="muted">Drag a section by its handle, or use ↑ ↓. Changes save with Save to Sheet.</span></div><span class="grow"></span>' +
      '<button class="btn sm" data-act="layReset" data-screen="' + esc(screen) + '" data-fid="lay-reset"' + (usual ? ' disabled title="Already the default layout"' : '') + '>Reset to default</button>' +
      '<button class="btn sm primary" data-act="layDone" data-fid="lay-done">Done</button></div>';
    const items = L.order.map((id, i) => {
      const s = C.layoutSection(screen, id), hid = !!L.hidden[id], cardsOpen = a.cards === id;
      const note = [hid ? 'hidden' : '', s.note || ''].filter(Boolean).join(' · ');
      const lock = (t, tip) => '<span class="lay-lock muted" title="' + tip + '">' + icon('lock', 'ico-sm') + '<span class="lay-lock-t">' + t + '</span></span>';
      const right = s.own ? lock('Own Hide button', 'Hide it with Hide this checklist on the checklist itself') : s.lock ? lock('Can’t hide', 'It tells you about problems, so it always shows') : s.parts ? '' : LAY.hideBtn(screen, id, s.name, hid);
      let sub = '';
      if (s.parts) {
        const po = L.parts[id], fixed = !!s.fixed;
        sub = '<ol class="lay-list lay-parts" data-lay-list="part" data-screen="' + esc(screen) + '" data-sec="' + esc(id) + '" aria-label="' + esc(s.name) + ': panels">' + po.map((p, j) => {
          const pn = LAY.partName(s, p), ph = !!L.hidden[id + '.' + p], pin = fixed || (s.fixedFirst && j === 0);
          return '<li class="lay-item lay-part' + (ph ? ' off' : '') + '" data-lay-item="' + esc(p) + '"><div class="lay-row">' + (pin ? '<span class="lay-grip-gap"></span>' : LAY.grip(pn)) +
            '<span class="lay-name"><b>' + esc(pn) + '</b>' + (ph ? ' <span class="muted">hidden</span>' : '') + (s.fixedFirst && j === 0 ? ' <span class="muted">· always first</span>' : '') + '</span>' +
            (pin ? '' : LAY.mv(screen, 'part', id, p, 0, pn, j <= (s.fixedFirst ? 1 : 0), j === po.length - 1, 'lay-p')) + LAY.hideBtn(screen, id + '.' + p, pn, ph) + '</div></li>';
        }).join('') + '</ol>';
      }
      if (s.cards && cardsOpen) {
        const co = L.cards[id];
        sub = '<ol class="lay-cards" data-lay-list="card" data-axis="xy" data-screen="' + esc(screen) + '" data-sec="' + esc(id) + '" aria-label="' + esc(s.name) + ': cards">' + co.map((c, j) => {
          const cn = (s.cards.filter(x => x[0] === c)[0] || [c, c])[1];
          return '<li class="lay-card" data-lay-item="' + esc(c) + '">' + LAY.grip(cn) + '<span class="lay-cn">' + esc(cn) + '</span>' + LAY.mv(screen, 'card', id, c, 0, cn, j === 0, j === co.length - 1, 'lay-c') + '</li>';
        }).join('') + '</ol><p class="muted lay-cards-note">Cards never hide: the ones with nothing for you fold into the All clear line unless Show every card is ticked.</p>';
      }
      return '<li class="lay-item' + (hid ? ' off' : '') + '" data-lay-item="' + esc(id) + '"><div class="lay-row">' + LAY.grip(s.name) +
        '<span class="lay-name"><b>' + esc(s.name) + '</b>' + (L.isNew[id] ? ' ' + tag('New', 'info') : '') + (note ? ' <span class="muted lay-note">' + esc(note) + '</span>' : '') + '</span>' +
        (s.cards ? '<button class="btn xs" data-act="layCards" data-sec="' + esc(id) + '" data-fid="lay-cards-' + esc(id) + '" aria-expanded="' + cardsOpen + '">' + (cardsOpen ? 'Close cards' : 'Arrange cards') + '</button>' : '') +
        LAY.mv(screen, 'section', '', id, 0, s.name, i === 0, i === n - 1, 'lay-') + right + '</div>' + sub + '</li>';
    }).join('');
    return bar + '<ol class="lay-list" data-lay-list="section" data-screen="' + esc(screen) + '" aria-label="Sections of ' + esc(def.name) + '">' + items + '</ol>';
  },
  /** Change one screen's layout (fn: layout → new layout). Back to the default leaves no Settings row behind. */
  apply(screen, fn, label) {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return false; }
    const def = C.LAYOUTS[screen]; if (!def) return false;
    const L = LAY.read(screen), v = C.layoutValue(fn(L));
    if (v === C.layoutValue(L) && (v || !String(App.M.settings[def.key] || '').trim())) { UI.render(); return false; }
    Act._settingDflt(def.key, v, v === '', label || ('Arrange ' + def.name));
    return true;
  },
  sayPlace(screen, what, sec, id, lead) {
    const L = LAY.read(screen), list = what === 'section' ? L.order : what === 'card' ? L.cards[sec] : L.parts[sec];
    if (list) LAY.say(lead + ': ' + (list.indexOf(id) + 1) + ' of ' + list.length + '.');
  },
  /** Tell a screen reader what just happened (a polite live region that stays across redraws). */
  say(text) {
    let el = document.getElementById('layLive');
    if (!el) { el = document.createElement('div'); el.id = 'layLive'; el.className = 'sr'; el.setAttribute('aria-live', 'polite'); el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = ''; setTimeout(() => { el.textContent = text; }, 60);
  },
  /** After a redraw that removed or disabled the button you pressed: put the cursor on the first of these that exists. */
  focusOn(...fids) { setTimeout(() => { for (const f of fids) { const b = $('[data-fid="' + cssv(f) + '"]'); if (b && !b.disabled) { b.focus(); return; } } }, 0); },
  /** Setup › Preferences › Home and Overviews › Layouts. */
  prefs() {
    const S = App.M.settings, ro = App.readOnly();
    const rows = C.LAYOUT_SCREENS.map(sc => {
      const m = C.layoutSummary(C.layoutRead(S, sc)), can = sc !== 'hire' || !!App.HM;
      return '<tr data-lay-pref="' + esc(sc) + '"><td><b>' + esc(m.name) + '</b>' + (m.custom ? ' ' + tag('Yours', 'info') : '') + '</td><td>' + esc(m.shown.join(' · ')) +
        (m.hidden.length ? '<div class="muted" style="font-size:13px">Hidden: ' + esc(m.hidden.join(', ')) + '</div>' : '') + '</td>' +
        '<td class="lay-pref-b"><button class="btn xs" data-act="layArrange" data-screen="' + esc(sc) + '" data-fid="lay-parr-' + esc(sc) + '"' + (can ? '' : ' disabled title="Hiring has no season yet"') + '>Arrange</button>' +
        '<button class="btn xs ghost" data-act="layReset" data-screen="' + esc(sc) + '" data-fid="lay-preset-' + esc(sc) + '"' + (m.custom ? '' : ' disabled') + '>Reset to default</button></td></tr>';
    }).join('');
    const any = C.LAYOUT_SCREENS.some(sc => String(S[C.LAYOUTS[sc].key] || '').trim());
    return '<div class="field lay-prefs" data-find="Layouts" data-find-hint="Arrange: the order of the sections on Today and Hiring › Season, what’s hidden, Reset to default" data-fid="pref-layouts" data-set-key="Layout: …">' +
      'Layouts <span class="hint">The order of the sections on Today and Hiring › Season. Change it with Arrange on that screen. Same on every computer (Settings sheet › Layout: …)</span>' +
      '<div class="scroll-x"><table class="tbl lay-tbl"><thead><tr><th>Screen</th><th>Sections, in order</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn xs ghost" data-act="layResetAll" data-fid="lay-reset-all"' + (any && !ro ? '' : ' disabled') + '>Reset all to default</button></div></div>';
  }
};

['layArrange', 'layMove', 'layHide', 'layShow', 'layReset', 'layResetAll'].forEach(a => EDIT_ACTS.add(a));

Object.assign(Act, {
  layArrange(el) {
    const sc = el.dataset.screen, tab = LAY.TAB[sc]; if (!tab) return;
    if (sc === 'hire' && !App.HM) { UI.toast('Hiring has nothing to arrange yet.'); return; }
    if (LAY.arranging(sc) && App.ui.tab === tab && el.dataset.fid === 'lay-arr-' + sc) { Act.layDone(); return; }  // the title-line button again = Done
    if (App.ui.tab !== tab) UI.goTo({ tab });
    App.tmp.arrange = { screen: sc, tab, cards: '' }; App.tmp.layPeek = null;
    UI.render(); window.scrollTo(0, 0);
    setTimeout(() => { const d = $('[data-fid="lay-done"]'); if (d) d.focus(); }, 0);
  },
  layDone() {
    const a = App.tmp.arrange; App.tmp.arrange = null; UI.render();
    if (a) setTimeout(() => { const b = $('[data-fid="lay-arr-' + cssv(a.screen) + '"]'); if (b) b.focus(); }, 0);
  },
  layCards(el) { const a = App.tmp.arrange; if (!a) return; a.cards = a.cards === el.dataset.sec ? '' : el.dataset.sec; UI.render(); },
  layMove(el) {
    if (el.getAttribute('aria-disabled') === 'true') return;
    const d = el.dataset, s = C.layoutSection(d.screen, d.what === 'section' ? d.id : d.sec);
    const name = d.what === 'card' ? ((s && s.cards || []).filter(x => x[0] === d.id)[0] || [0, d.id])[1] : d.what === 'part' ? LAY.partName(s, d.id) : s ? s.name : d.id;
    const word = +d.dir < 0 ? (d.what === 'card' ? 'earlier' : 'up') : (d.what === 'card' ? 'later' : 'down');
    if (LAY.apply(d.screen, L => C.layoutMove(L, d.what, d.sec || '', d.id, { dir: +d.dir }), 'Arrange: move ' + name + ' ' + word)) LAY.sayPlace(d.screen, d.what, d.sec || '', d.id, name + ' moved ' + word);
  },
  layHide(el) {
    const d = el.dataset, on = d.on === '1', bits = d.key.split('.'), s = C.layoutSection(d.screen, bits[0]), name = bits[1] ? LAY.partName(s, bits[1]) : s ? s.name : d.key;
    if (LAY.apply(d.screen, L => C.layoutHide(L, d.key, on), (on ? 'Hide ' : 'Show ') + name)) LAY.say(name + (on ? ' hidden' : ' shown'));
  },
  layShow(el) {
    const d = el.dataset, bits = d.key.split('.'), s = C.layoutSection(d.screen, bits[0]);
    if (LAY.apply(d.screen, L => C.layoutHide(L, d.key, false), 'Show ' + (bits[1] ? LAY.partName(s, bits[1]) : s ? s.name : d.key))) { LAY.say('Shown always'); LAY.focusOn('lay-arr-' + d.screen); }  // the note and its button are gone
  },
  layReset(el) {
    const sc = el.dataset.screen; if (!C.layoutRead({}, sc)) return;
    if (LAY.apply(sc, () => C.layoutRead({}, sc), 'Reset ' + C.LAYOUTS[sc].name + ' to default')) { LAY.say(C.LAYOUTS[sc].name + ': back to the default layout'); LAY.focusOn('lay-done', 'lay-parr-' + sc); }  // the Reset button is now off
  },
  layResetAll() {
    if (App.readOnly()) return;
    const base = k => (Store.base.Settings || []).some(r => r.Setting === k);
    Store.commit('Reset every layout to default', tx => C.LAYOUT_SCREENS.forEach(sc => {
      const k = C.LAYOUTS[sc].key, cur = tx.get('Settings', k); if (!cur) return;
      if (base(k)) { if (String(cur.Value || '') !== '') tx.patch('Settings', k, { Value: '' }); } else tx.del('Settings', k);
    }));
    UI.render(); LAY.say('Every layout is back to the default'); LAY.focusOn('lay-parr-home');
  }
});

/* ---- Dragging a section, a panel or a card (any pointer: mouse, finger, pen). The handle has touch-action: none. */
const LAYDRAG = {
  s: null,
  items(list) { return Array.from(list.children).filter(x => x.matches && x.matches('[data-lay-item]')); },
  /** Where it would land: how many of the other items come before the pointer (in reading order for a wrap of cards). */
  slot(list, me, x, y) {
    const its = LAYDRAG.items(list), l0 = its.length ? its[0].getBoundingClientRect().left : 0;
    const xy = list.dataset.axis === 'xy' && its.some(o => Math.abs(o.getBoundingClientRect().left - l0) > 2);  // bug-check: cards in one column (a phone) go by top and bottom halves
    list.classList.toggle('lay-1col', list.dataset.axis === 'xy' && !xy);
    return LAYDRAG.items(list).filter(o => o !== me).filter(o => {
      const r = o.getBoundingClientRect();
      return xy ? (y > r.bottom || (y >= r.top && x > r.left + r.width / 2)) : y > r.top + r.height / 2;
    }).length;
  },
  mark(list, me, to) {
    LAYDRAG.unmark();
    const others = LAYDRAG.items(list).filter(o => o !== me);
    if (to < others.length) others[to].classList.add('lay-before'); else if (others.length) others[others.length - 1].classList.add('lay-after');
  },
  /** The page was redrawn mid-drag: find the same list and item again (by screen, kind, section and id). */
  refind(s) {
    const sel = '[data-lay-list="' + cssv(s.d.layList) + '"][data-screen="' + cssv(s.d.screen) + '"]' + (s.d.sec ? '[data-sec="' + cssv(s.d.sec) + '"]' : '');
    const list = $(sel), item = list && LAYDRAG.items(list).filter(x => x.dataset.layItem === s.id)[0];
    if (list && item) { s.list = list; s.item = item; item.classList.add('lay-dragging'); }
  },
  unmark() { $$('.lay-before, .lay-after').forEach(x => x.classList.remove('lay-before', 'lay-after')); },
  end() { LAYDRAG.unmark(); $$('.lay-dragging').forEach(x => x.classList.remove('lay-dragging')); if (LAYDRAG.raf) cancelAnimationFrame(LAYDRAG.raf); LAYDRAG.raf = 0; LAYDRAG.s = null; },
  /** Near the window's top or bottom edge: keep scrolling while the pointer stays there (a long list, a phone). */
  edge() {
    const s = LAYDRAG.s; LAYDRAG.raf = 0; if (!s || !s.edge) return;
    window.scrollBy(0, 12 * s.edge);
    if (s.list.isConnected) { s.to = LAYDRAG.slot(s.list, s.item, s.px, s.py); LAYDRAG.mark(s.list, s.item, s.to); }
    LAYDRAG.raf = requestAnimationFrame(LAYDRAG.edge);
  }
};
document.addEventListener('pointerdown', e => {
  const g = e.target && e.target.closest ? e.target.closest('[data-lay-grip]') : null;
  if (!g || (e.pointerType === 'mouse' && e.button !== 0) || App.readOnly()) return;
  const item = g.closest('[data-lay-item]'), list = item && item.parentElement;
  if (!list || !list.dataset || !list.dataset.layList) return;
  e.preventDefault();
  LAYDRAG.s = { item, list, id: item.dataset.layItem, pid: e.pointerId, from: LAYDRAG.items(list).indexOf(item), to: null, x: e.clientX, y: e.clientY, d: Object.assign({}, list.dataset), edge: 0 };
  try { g.setPointerCapture(e.pointerId); } catch (x) { /* an old browser: the document still hears the moves */ }
  item.classList.add('lay-dragging');
});
document.addEventListener('pointermove', e => {
  const s = LAYDRAG.s; if (!s || e.pointerId !== s.pid) return;
  if (e.pointerType === 'mouse' && !e.buttons) { LAYDRAG.end(); return; }  // bug-check: the button came up somewhere we didn't hear
  if (s.to === null && Math.abs(e.clientX - s.x) + Math.abs(e.clientY - s.y) < 4) return;  // a tap is not a drag
  e.preventDefault();
  s.px = e.clientX; s.py = e.clientY;
  if (!s.list.isConnected) LAYDRAG.refind(s);
  s.to = LAYDRAG.slot(s.list, s.item, e.clientX, e.clientY); LAYDRAG.mark(s.list, s.item, s.to);
  // Near the top or bottom of the window: keep scrolling, so a long list (or a phone) can reach every place.
  s.edge = e.clientY < 70 ? -1 : e.clientY > window.innerHeight - 50 ? 1 : 0;
  if (s.edge && !LAYDRAG.raf) LAYDRAG.raf = requestAnimationFrame(LAYDRAG.edge);
});
document.addEventListener('pointerup', e => {
  const s = LAYDRAG.s; if (!s || e.pointerId !== s.pid) return;
  LAYDRAG.end();
  if (s.to === null || s.to === s.from) return;
  // bug-check: the list's own data, kept from the start, so a redraw during the drag doesn't lose the drop
  const d = s.d, what = d.layList, sec = d.sec || '', sn = C.layoutSection(d.screen, what === 'section' ? s.id : sec);
  const name = what === 'card' ? ((sn && sn.cards || []).filter(x => x[0] === s.id)[0] || [0, s.id])[1] : what === 'part' ? LAY.partName(sn, s.id) : sn ? sn.name : s.id;
  if (LAY.apply(d.screen, L => C.layoutMove(L, what, sec, s.id, { to: s.to }), 'Arrange: move ' + name)) LAY.sayPlace(d.screen, what, sec, s.id, name + ' moved');
});
document.addEventListener('pointercancel', e => { if (LAYDRAG.s && e.pointerId === LAYDRAG.s.pid) LAYDRAG.end(); });
window.addEventListener('blur', () => { if (LAYDRAG.s) LAYDRAG.end(); });  // bug-check: leaving the window ends a drag
document.addEventListener('visibilitychange', () => { if (document.hidden && LAYDRAG.s) LAYDRAG.end(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (LAYDRAG.s) { LAYDRAG.end(); e.stopImmediatePropagation(); return; }
  if (App.tmp && App.tmp.arrange && LAY.arranging(App.tmp.arrange.screen) && !$('#overlay') && !$('#pop')) { e.preventDefault(); e.stopImmediatePropagation(); Act.layDone(); }  // bug-check: one press, one thing (not also Clear selection)
}, true);  // capture: before the app's own Esc, so one press does one thing
