/* Search everything (Ctrl+K, or the magnifier in the top bar): one box that finds a student, game, school, sponsor, file, setting, contact,
 * applicant, piece of gear or screen, and opens it. The list is Core.searchEntries of what the page already holds. It is made when the box
 * first opens after a change, never when the app opens, and typing redraws only the results. */
const SEARCH = {
  RECENT: 'piraiders.search.v1',  // the last few picks on this computer: kinds and keys only, no names
  ICON: { student: 'users', event: 'cal', school: 'home', sponsor: 'award', file: 'film', setting: 'gear', contact: 'mail', applicant: 'doc', item: 'archive', screen: 'right' },
  list: null, model: null, settings: null, settingsFrom: null, timer: 0, hits: [], at: 0, all: '', q: '',
  el() { return $('#overlay [data-search]'); },
  key(e) { return (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && String(e.key).toLowerCase() === 'k'; },
  /** Ctrl+K, and everything inside the search window: allowed while the copy from the last visit is on screen (COPY.guard). */
  owns(e) { return (e.type === 'keydown' && this.key(e)) || !!(e.target && e.target.closest && e.target.closest('[data-search]')) || (e.type === 'keydown' && e.key === 'Escape' && !!this.el()); },
  entries() {
    if (this.model !== App.M) { this.list = this.screens().concat(C.searchEntries(App.M, App.HM)); this.model = App.M; }
    return this.settings ? this.list.concat(this.settings) : this.list;
  },
  screens() {
    const seen = {};
    return UI.allTabs().filter(([k]) => Views[k] && !seen[k] && (seen[k] = 1)).map(([k, l]) => {
      const place = SIDE.name(UI.face(k));
      return C.searchItem({ kind: 'screen', key: k, label: l, sub: place === l ? '' : place });
    });
  },
  /** The settings come from Find a setting, which draws every Settings screen once to read its labels: too slow to hold up a letter, so it
   * waits for a pause in typing, once a school year, and the results fill in under the rest. */
  settingsSoon() {
    clearTimeout(this.timer); if ((this.settings && this.settingsFrom === App.viewYear) || !this.q.trim()) return;
    this.timer = setTimeout(() => {
      const go = () => {
        if (!this.el() || SetFind.building) return;
        let l; try { l = SetFind.build(); } catch (e) { console.warn(e); return; }
        const seen = {}; this.settingsFrom = App.viewYear;
        this.settings = l.filter(x => { const id = C.norm(x.label) + '|' + x.where; return !seen[id] && (seen[id] = 1); })
          .map((x, i) => C.searchItem({ kind: 'setting', key: x.tab + '|' + i, label: x.label, sub: x.where, more: [x.hint, x.more], pick: x }));
        this.draw(true);
      };
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1000 }); else go();
    }, 500);
  },
  open() {
    if (this.el()) { UI.closeModal(); return; }
    if (!App.M || $('#overlay') || $('.deck-layer, .tour-layer')) return;  // never over a window you are typing in
    UI.closePop(); this.q = ''; this.all = '';
    const o = UI.modal('<div class="sx" data-search><div class="sx-h">' + icon('search') +
      '<input class="sx-in" type="search" role="combobox" aria-expanded="true" aria-controls="sxList" aria-autocomplete="list" aria-label="Search everything" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Student, game, school, file, setting…">' +
      '<button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="sx-list" id="sxList" role="listbox" aria-label="Results"></div>' +
      '<div class="sx-f"><kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</div></div>', { tag: 'search' });
    o.firstChild.classList.add('sx-win'); o.firstChild.setAttribute('aria-label', 'Search everything');
    const box = o.querySelector('.sx-in'), list = o.querySelector('.sx-list');
    box.addEventListener('input', () => { this.q = box.value; this.all = ''; this.draw(); this.settingsSoon(); });
    box.addEventListener('keydown', e => {
      if (e.isComposing) return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); e.stopPropagation(); this.move(this.at + step, true); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.pick(this.at); }
    });
    list.addEventListener('pointermove', e => { const b = e.pointerType === 'mouse' && e.target.closest('.sx-hit'); if (b) this.move(+b.dataset.i); });
    list.addEventListener('touchmove', () => box.blur(), { passive: true });  // scrolling the results puts a phone's keyboard away
    this.draw();
  },
  /** Nothing typed: what you opened last, then what is coming up. */
  start() {
    const list = this.entries(), out = [], byId = {}; list.forEach(x => { byId[x.kind + ':' + x.key] = x; });
    const last = store_.get(this.RECENT, []), recent = (Array.isArray(last) ? last : []).map(k => byId[k]).filter(Boolean);
    if (recent.length) out.push({ title: 'Opened last', items: recent, n: recent.length });
    const next = list.filter(x => x.kind === 'event' && !x.off && recent.indexOf(x) < 0).slice(0, 4);
    if (next.length) out.push({ title: 'Coming up', items: next, n: next.length });
    return out;
  },
  /** keep: the results changed by themselves (settings came in), so the one you are on stays picked. */
  draw(keep) {
    const root = this.el(); if (!root) return;
    const words = C.findWords(this.q), typed = words.length > 0, was = keep && this.hits[this.at], box = root.querySelector('.sx-list'), top = box.scrollTop;
    const groups = typed ? C.searchFind(this.entries(), this.q, { all: this.all }).groups : this.start(), hits = this.hits = [];
    const mark = s => { let h = '', at = 0; C.findSpans(s, words).forEach(([a, b]) => { h += esc(s.slice(at, a)) + '<mark class="find-hit">' + esc(s.slice(a, b)) + '</mark>'; at = b; }); return h + esc(s.slice(at)); };
    const row = (cls, html) => '<button class="sx-hit' + cls + '" role="option" tabindex="-1" id="sx-' + (hits.length - 1) + '" data-act="searchPick" data-i="' + (hits.length - 1) + '" aria-selected="false">' + html + '</button>';
    box.innerHTML = groups.map((g, i) => '<div role="group" aria-labelledby="sxg-' + i + '"><div class="lbl sx-g" id="sxg-' + i + '">' + esc(g.title) + '</div>' + g.items.map(x => {
      hits.push(x); return row(x.off ? ' off' : '', icon(this.ICON[x.kind], 'ico-sm') + '<span class="sx-t"><b>' + mark(x.label) + '</b>' + (x.sub ? '<span>' + esc(x.sub) + '</span>' : '') + '</span>');
    }).join('') + (g.n > g.items.length && this.all !== g.kind ? (hits.push({ whole: g.kind }), row(' sx-more', 'Show ' + (g.n > 100 ? 'the first 100 of ' + g.n : 'all ' + g.n))) : '') + '</div>').join('') ||
      '<div class="sx-none" role="status">' + (typed ? 'Nothing matches “' + esc(this.q.trim()) + '”.' : 'Type a name, a date or a word.') + '</div>';
    const same = was ? hits.findIndex(x => (was.whole ? x.whole === was.whole : x.kind === was.kind && x.key === was.key)) : -1;
    this.move(Math.max(0, same)); box.scrollTop = keep ? top : 0;
  },
  move(i, show) {
    const root = this.el(), n = this.hits.length; if (!root) return;
    const box = root.querySelector('.sx-in'), old = root.querySelector('.sx-hit.on'); if (old) { old.classList.remove('on'); old.setAttribute('aria-selected', 'false'); }
    if (!n) { this.at = 0; box.removeAttribute('aria-activedescendant'); return; }
    this.at = (i + n) % n;
    const b = root.querySelector('#sx-' + this.at); b.classList.add('on'); b.setAttribute('aria-selected', 'true'); box.setAttribute('aria-activedescendant', b.id);
    if (show) b.scrollIntoView({ block: 'nearest' });
  },
  pick(i) {
    const x = this.hits[i]; if (!x) return;
    if (x.whole) {  // the whole group, from its first entry; the cursor back in the box, unless that would bring a phone's keyboard up again
      this.all = x.whole; this.draw(); this.move(this.hits.findIndex(h => h.kind === x.whole), true);
      if (UI.inputKind === 'key' || (window.matchMedia && matchMedia('(pointer: fine)').matches)) this.el().querySelector('.sx-in').focus();
      return;
    }
    const id = x.kind + ':' + x.key, last = store_.get(this.RECENT, []);
    if (x.kind !== 'setting') store_.set(this.RECENT, [id].concat((Array.isArray(last) ? last : []).filter(k => k !== id)).slice(0, 5));
    UI._opener = null; UI.closeModal();  // the cursor belongs to what opens, not the magnifier
    this.go(x);
  },
  /** Each kind opens where its own screen's links open it; a filter or a Find left on that screen never hides it. */
  go(x) {
    const k = x.key, narrow = window.innerWidth < 900;
    switch (x.kind) {
      case 'student': FIND.clear('people'); UI.goTo({ tab: 'people', ui: { peopleView: 'students', personKey: k } }); if (narrow) { const c = $('.person'); if (c) c.scrollIntoView({ block: 'start' }); } return;
      case 'event': return Act.openEvent({ dataset: { event: k } });
      case 'school': FIND.clear('schools'); return UI.goTo({ tab: 'e-schools', ui: { schShow: 'az', schNoBoard: true }, to: '[data-sc-row="' + cssv(k) + '"]', focus: false });
      case 'sponsor': return SPON.open(k);
      case 'file': if (x.on) return Act.openEvent({ dataset: { event: x.on, etab: 'files' } }); FIND.clear('library'); return MEDIAGO.go(k);
      case 'contact': { const c = App.M.contacts.find(r => r.key === k); FIND.clear('contacts-all'); return UI.goTo({ tab: 'hm-contacts', ui: { ctFor: 'all', ctFilter: c && !c.active ? 'inactive' : 'active' }, to: '[data-ct="' + cssv(k) + '"]', focus: false }); }
      case 'applicant': return Act.openApp({ dataset: { key: k } });
      case 'item': return INV.open(k);
      case 'setting': App.tmp.setRes = [x.pick]; return Act.setFindPick({ dataset: { i: 0 } });
      default: return UI.goTo({ tab: k });
    }
  }
};
Object.assign(Act, {
  search() { SEARCH.open(); },
  searchPick(el) { SEARCH.pick(+el.dataset.i); }
});
window.addEventListener('keydown', e => { if (!SEARCH.key(e) || e.isComposing) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) SEARCH.open(); }, true);
