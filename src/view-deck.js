/* R-166 part 2 (decisions 2940–2943; docs/roadmap/scopes/R-166.md): a session's deck in Extras › Training.
 * Edit slides… is a window with a draft (nothing is saved until Save; Undo in the window steps back one change; Cancel throws the draft
 * away; Save is one change with one Undo, like any edit). Present fills the window with the deck: → / Space / a click shows the next point
 * or slide, ← goes back, S shows the speaker notes, F asks for full screen (refused: "press F11"), Esc ends; a swipe on a phone. It loads
 * every picture first (the logo reader's small copies, Api.logoImages) and keeps nothing once it ends or the tab closes.
 * Motion (2941, a recorded exception: the deck's content, not the app's screens): a point arrives with a fade and an 8 px rise
 * (--ease-out, --dur-3), slides cross-fade (--dur-2); Animations: off (per computer) stills it.
 * The rules (a slide's layout and points, the steps, the pictures, what Save writes) are core's: C.trainingSlide, C.trainingDeckSteps,
 * C.trainingDeckPictures, C.trainingSlidesSave. */
const DECK = {
  LAYOUTS: [['Title', 'Title'], ['Points', 'Points'], ['Picture', 'Picture and points']],
  ANIM_KEY: 'pr.deckAnim',  // 'off' on this computer: no motion in Present (try/catch: the browser may refuse storage)
  animOn() { try { return localStorage.getItem(this.ANIM_KEY) !== 'off'; } catch (e) { return true; } },
  setAnim(on) { try { if (on) localStorage.removeItem(this.ANIM_KEY); else localStorage.setItem(this.ANIM_KEY, 'off'); } catch (e) { /* kept for this time only */ } },
  session(key) { return TRN.session(key); },
  /** One slide drawn for the deck (Present and the window's small preview). shown = how many points show; pics = { id: data: URL }. */
  slideHtml(s, shown, pics) {
    const pts = s.points.map((p, i) => '<li class="dk-pt' + (i < shown ? '' : ' hid') + '"' + (i < shown ? '' : ' aria-hidden="true"') + '>' + esc(p) + '</li>').join('');
    if (s.layout === 'Title') return '<div class="dk-slide dk-title"><h2 class="dk-h">' + esc(s.title || 'Untitled') + '</h2>' + (s.points[0] ? '<p class="dk-sub">' + esc(s.points[0]) + '</p>' : '') + '</div>';
    const head = '<h2 class="dk-h">' + esc(s.title || 'Untitled') + '</h2>';
    if (s.layout === 'Points') return '<div class="dk-slide dk-points">' + head + (pts ? '<ul class="dk-ul">' + pts + '</ul>' : '') + '</div>';
    const src = s.picture && pics ? pics[s.picture] : '';
    const pic = src ? '<img class="dk-img" alt="" src="' + esc(src) + '">' : '<div class="dk-img dk-noimg">' + icon('image') + '<span>' + (s.picture ? 'This picture can’t be read' : 'No picture yet') + '</span></div>';
    return '<div class="dk-slide dk-pic' + (pts ? '' : ' solo') + '">' + head + '<div class="dk-two">' + (pts ? '<ul class="dk-ul">' + pts + '</ul>' : '') + '<div class="dk-frame">' + pic + '</div></div></div>';
  },
  /* ---------- Edit slides…: a draft in App.tmp.deck until Save */
  open(key) {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to change its deck.', 'err'); return; }
    const s = this.session(key); if (!s) return;
    const slides = s.slides.map(x => { const v = C.trainingSlide(x); return { key: x.key, layout: v.layout, title: x.title, body: x.body, picture: x.picture, notes: x.notes }; });
    App.tmp.deck = { session: key, slides, sel: 0, hist: [], step: '', pick: null, pics: {} };
    if (!slides.length) this.add();
    this.draw('[data-dk-f="title"]');
    this.loadThumbs();
  },
  /** R-166 part 3 (2945): Claude's deck as Edit slides' draft (r from Api.aiTrainDeck). The deck as saved stays one Undo away in the window;
   * nothing is saved until Save. */
  openDraft(key, r) {
    if (App.readOnly() || !this.session(key)) return;
    this.open(key);
    const t = App.tmp.deck; if (!t) return;
    this.keep(); t.slides = (r.slides || []).map(x => Object.assign({ key: '', layout: 'Points', title: '', body: '', picture: '', notes: '' }, x)); t.sel = 0;
    t.ai = { line: 'Claude’s draft: ' + plural(t.slides.length, 'slide') + [r.seconds ? r.seconds + ' s' : '', C.aiMoney(r.cost || 0)].filter(Boolean).map(x => ' · ' + x).join('') + '. Not saved until you press Save.',
      note: ['Undo or Cancel keeps your deck as it was.', r.note || '', (r.unread || []).length ? 'Not read: ' + r.unread.join(', ') + '.' : '', t.slides.some(x => x.layout === 'Picture' && !x.picture) ? 'Picture slides wait for your own picture.' : ''].filter(Boolean).join(' ') };
    this.draw('[data-fid="dk-save"]'); this.loadThumbs();
  },
  close() { delete App.tmp.deck; UI.closeModal(); },
  /** How many changes Save would write ("2 changes not saved"). */
  changes() {
    const t = App.tmp.deck, s = t && this.session(t.session); if (!s) return 0;
    const d = C.trainingSlidesSave(s.key, s.slides, t.slides, t.slides.filter(x => !x.key).map((x, i) => 'NEW' + i));
    return d.put.length + d.patch.length + d.del.length;
  },
  /** Before a change: keep the draft as it was, for the window's Undo. */
  keep() { const t = App.tmp.deck; t.hist.push(JSON.stringify({ slides: t.slides, sel: t.sel })); if (t.hist.length > 100) t.hist.shift(); },
  /** A new slide after the one showing (the first slide of a deck is a Title slide, the rest Points). */
  add() {
    const t = App.tmp.deck, at = t.slides.length ? t.sel + 1 : 0;
    t.slides.splice(at, 0, { key: '', layout: t.slides.length ? 'Points' : 'Title', title: '', body: '', picture: '', notes: '' });
    t.sel = at;
  },
  draw(focus) {
    const t = App.tmp.deck; if (!t) return;
    if (t.step === 'pick') return this.drawPick();
    const s = this.session(t.session); if (!s) { this.close(); return; }
    const x = t.slides[t.sel] || null, n = this.changes(), v = x ? C.trainingSlide(x) : null;
    const list = '<div class="dk-list" role="listbox" aria-label="Slides" data-fid="dk-list">' + t.slides.map((y, i) => {
      const w = C.trainingSlide(y);
      return '<button class="dk-li' + (i === t.sel ? ' on' : '') + '" role="option" aria-selected="' + (i === t.sel) + '" data-act="dkPick" data-i="' + esc(String(i)) + '" data-fid="dk-li-' + esc(String(i)) + '"><span class="dk-n">' + (i + 1) + '</span><span class="dk-lt"><b>' + esc(y.title || 'Untitled') + '</b><span class="muted">' + esc(w.layout === 'Picture' ? 'Picture' : w.layout) + '</span></span></button>';
    }).join('') + '<button class="btn sm dk-add" data-act="dkAdd" data-fid="dk-add">' + icon('plus', 'ico-sm') + 'Add a slide</button></div>';
    const most = x ? C.SLIDE_MAX[x.layout] || 6 : 6;
    const form = !x ? '<div class="muted">No slides. Add one.</div>' :
      '<div class="dk-form" data-fid="dk-form">' +
      '<div class="field"><span>Kind</span><div class="seg" role="group" aria-label="Kind of slide">' + this.LAYOUTS.map(([k, l]) => '<button class="' + (x.layout === k ? 'on' : '') + '" aria-pressed="' + (x.layout === k) + '" data-act="dkLayout" data-v="' + esc(k) + '" data-fid="dk-lay-' + esc(k.toLowerCase()) + '">' + l + '</button>').join('') + '</div></div>' +
      '<label class="field">Heading<input class="inp" data-dk-f="title" data-fid="dk-title" maxlength="200" autocomplete="off" value="' + esc(x.title) + '"></label>' +
      '<label class="field">' + (x.layout === 'Title' ? 'The line under it <span class="muted">optional</span>' : 'Points <span class="muted">one per line, up to ' + most + '</span>') +
        '<textarea class="inp" rows="' + (x.layout === 'Title' ? 1 : 4) + '" data-dk-f="body" data-fid="dk-body" maxlength="2000">' + esc(x.body) + '</textarea>' +
        '<span class="muted" data-dk-over' + (this.over(x) ? '' : ' hidden') + '>' + esc(this.overText(x)) + '</span></label>' +
      (x.layout === 'Picture' ? '<div class="field"><span>Picture <span class="muted">a picture in your Drive</span></span><div class="row dk-picrow"><input class="inp" data-dk-f="picture" data-fid="dk-picture" autocomplete="off" spellcheck="false" placeholder="Paste a Drive link" aria-label="The picture’s Drive link" value="' + esc(x.picture) + '">' +
        '<button class="btn sm" data-act="dkPickPic" data-fid="dk-pickpic">' + icon('drive', 'ico-sm') + 'Pick from PiRaiders › Training…</button></div></div>' : '') +
      '<label class="field">Speaker notes <span class="muted">only you see them (S while presenting)</span><textarea class="inp" rows="2" data-dk-f="notes" data-fid="dk-notes" maxlength="2000">' + esc(x.notes) + '</textarea></label>' +
      '<div class="row dk-acts"><button class="btn xs" data-act="dkMove" data-d="-1" data-fid="dk-up"' + (t.sel > 0 ? '' : ' disabled') + '>Move up</button>' +
        '<button class="btn xs" data-act="dkMove" data-d="1" data-fid="dk-down"' + (t.sel < t.slides.length - 1 ? '' : ' disabled') + '>Move down</button><span class="grow"></span>' +
        '<button class="btn xs ghost danger" data-act="dkRemove" data-fid="dk-remove">Remove this slide</button></div>' +
      '</div>';
    const thumb = v ? '<div class="dk-thumb" aria-hidden="true" data-dk-thumb>' + this.slideHtml(v, v.points.length, t.pics) + '</div>' : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Edit slides · ' + esc(s.n + ' · ' + s.name) + '</div><button class="icon-btn" data-act="dkCancel" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b dk-win" data-dk-win="edit">' + list + '<div class="dk-side">' + (t.ai ? '<div class="note dk-ai" data-fid="dk-ai" role="status"><b>' + esc(t.ai.line) + '</b>' + (t.ai.note ? ' <span class="muted">' + esc(t.ai.note) + '</span>' : '') + '</div>' : '') + thumb + form + '</div></div>' +
      '<div class="modal-f"><span class="muted" data-dk-count aria-live="polite">' + (n ? plural(n, 'change') + ' not saved' : 'No changes yet') + '</span>' +
      '<button class="btn sm" data-act="dkUndo" data-fid="dk-undo"' + (t.hist.length ? '' : ' disabled') + '>' + icon('undo', 'ico-sm') + 'Undo</button><span class="grow"></span>' +
      '<button class="btn" data-act="dkCancel" data-fid="dk-cancel">Cancel</button><button class="btn primary" data-act="dkSave" data-fid="dk-save">Save</button></div>', { wide: true, sticky: true, tag: 'deck' });
    this.wire(focus);
  },
  /** More lines typed than the slide shows (6 points; 3 beside a picture; 1 line under a title). */
  over(x) { return C.trainingSlide(x).points.length < String(x.body || '').split('\n').filter(l => l.trim()).length; },
  overText(x) { const m = C.SLIDE_MAX[x.layout] || 6; return x.layout === 'Title' ? 'Only the first line shows.' : 'Only the first ' + m + ' show.'; },
  wire(focus) {
    const t = App.tmp.deck;
    $$('#overlay [data-dk-f]').forEach(el => {
      let kept = false;
      el.addEventListener('focus', () => { kept = false; });
      el.addEventListener('input', () => {
        const cur = App.tmp.deck; if (!cur || !cur.slides[cur.sel]) return;
        if (!kept) { this.keep(); kept = true; const u = $('#overlay [data-fid="dk-undo"]'); if (u) u.disabled = false; }
        cur.slides[cur.sel][el.dataset.dkF] = el.value;
        this.refresh();
      });
      if (el.tagName === 'INPUT') el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); this.save(); } });
    });
    const f = focus && $('#overlay ' + focus); if (f) { f.focus(); if (f.setSelectionRange && f.value) f.setSelectionRange(f.value.length, f.value.length); }
    if (t && t.slides[t.sel]) { const li = $('#overlay [data-fid="dk-li-' + H.css(String(t.sel)) + '"]'); if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' }); }
  },
  /** After typing: the list's title, the small preview, the count and "Only the first 6 show" (no redraw, so the cursor stays put). */
  refresh() {
    const t = App.tmp.deck, x = t.slides[t.sel]; if (!x) return;
    const li = $('#overlay [data-fid="dk-li-' + H.css(String(t.sel)) + '"] b'); if (li) li.textContent = x.title || 'Untitled';
    const th = $('#overlay [data-dk-thumb]'); if (th) { const v = C.trainingSlide(x); th.innerHTML = this.slideHtml(v, v.points.length, t.pics); }
    const o = $('#overlay [data-dk-over]'); if (o) o.hidden = !this.over(x);
    const n = this.changes(), c = $('#overlay [data-dk-count]'); if (c) c.textContent = n ? plural(n, 'change') + ' not saved' : 'No changes yet';
    if (x.layout === 'Picture') this.loadThumbs();
  },
  /** The window's small preview reads its picture once (kept in the draft only). */
  async loadThumbs() {
    const t = App.tmp.deck; if (!t) return;
    const want = C.trainingDeckPictures(t.slides.map(x => C.trainingSlide(x))).filter(id => !(id in t.pics));
    if (!want.length) return;
    want.forEach(id => { t.pics[id] = ''; });  // asked for once (a picture that can't be read stays '')
    let r = null; try { r = await Api.logoImages({ ids: want.slice(0, 40) }); } catch (e) { r = null; }
    const cur = App.tmp.deck; if (cur !== t) return;
    want.forEach(id => { cur.pics[id] = (r && r.images && r.images[id]) || ''; });  // kept even when the picker is open (bug-check: Back showed "can't be read")
    if (!UI.modalIs('deck') || cur.step) return;
    const th = $('#overlay [data-dk-thumb]'), x = cur.slides[cur.sel]; if (th && x) { const v = C.trainingSlide(x); th.innerHTML = this.slideHtml(v, v.points.length, cur.pics); }
  },
  /** One change to the draft (kept for Undo), then a redraw; focus: a selector, or a function of the draft giving one. */
  change(fn, focus) { const t = App.tmp.deck; if (!t) return; this.keep(); fn(t); this.draw(typeof focus === 'function' ? focus(t) : focus); },
  save() {
    const t = App.tmp.deck; if (!t) return;
    const s = this.session(t.session); if (!s) { this.close(); return; }
    const fresh = t.slides.filter(x => !x.key), keys = [];
    fresh.forEach(() => keys.push(H.newKey(TRN.I, keys)));
    const d = C.trainingSlidesSave(s.key, s.slides, t.slides, keys);
    if (!d.put.length && !d.patch.length && !d.del.length) { this.close(); return; }
    Store.commit('Change the deck: ' + s.name, tx => { d.del.forEach(k => tx.del(TRN.I, k)); d.patch.forEach(p => tx.patch(TRN.I, p.key, p.patch)); d.put.forEach(r => tx.put(TRN.I, r)); });
    this.close(); UI.toast('Deck saved (' + plural(t.slides.length, 'slide') + ').', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Pick from PiRaiders › Training…: pictures only, one folder at a time, in the same window (Back returns to the slide). */
  async browse(folder) {
    const t = App.tmp.deck; if (!t) return;
    t.step = 'pick'; t.pick = { busy: true }; this.drawPick();
    let r;
    try {
      if (!folder) { const tf = await Api.trainingFolder(); if (!tf || !tf.folder) throw new Error((tf && tf.message) || 'The Training folder can’t be opened.'); t.home = tf.folder.id; folder = tf.folder.id; }
      r = await Api.mediaImportBrowse({ folder });
    } catch (e) { r = { message: String(e.message || e) }; }
    const cur = App.tmp.deck; if (cur !== t || cur.step !== 'pick') return;
    cur.pick = Object.assign({ busy: false }, r && r.folder ? r : { message: (r && r.message) || 'That folder can’t be opened.' });
    this.drawPick();
  },
  drawPick() {
    const t = App.tmp.deck, p = t.pick || {};
    const up = p.up && p.folder && p.folder.id !== t.home ? '<button class="btn xs ghost" data-act="dkPickOpen" data-id="' + esc(p.up.id) + '">↑ ' + esc(p.up.name) + '</button>' : '';
    const isPic = f => /^image\//i.test(String(f.mime || ''));
    const files = (p.files || []), pics = files.filter(isPic);
    UI.modal('<div class="modal-h"><div class="modal-t">Pick a picture</div><button class="icon-btn" data-act="dkCancel" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-dk-win="pick">' +
      (p.busy ? '<div class="muted">Opening the Training folder…</div>' : p.message ? '<div class="note bad">' + esc(p.message) + '</div>' :
        '<div class="row" style="gap:8px;align-items:center">' + up + '<b>' + esc(p.folder ? p.folder.name : '') + '</b></div>' +
        '<div class="mimp-browse trn-browse">' + (p.folders || []).map(f => '<button class="mimp-folder" data-act="dkPickOpen" data-id="' + esc(f.id) + '">' + icon('drive', 'ico-sm') + esc(f.name) + '</button>').join('') +
        pics.map(f => '<button class="trn-file" data-act="dkPickFile" data-id="' + esc(f.id) + '" data-url="' + esc(f.url || '') + '">' + icon('image', 'ico-sm') + esc(f.name) + '</button>').join('') +
        (!(p.folders || []).length && !pics.length ? '<div class="empty">No pictures here. Put them in PiRaiders › Training › Pictures in Drive, then come back.</div>' : '') + '</div>' +
        (files.length > pics.length ? '<div class="muted">' + plural(files.length - pics.length, 'file') + ' that ' + (files.length - pics.length === 1 ? 'isn’t a picture is' : 'aren’t pictures are') + ' left out.</div>' : '')) + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="dkBack" data-fid="dk-back">Back</button><span class="grow"></span><button class="btn" data-act="dkCancel">Cancel</button></div>', { wide: true, sticky: true, tag: 'deck' });
  },
  /* ---------- Present: a full-window layer over the app */
  pr: null,
  async present(key) {
    const s = this.session(key); if (!s) return;
    const slides = s.slides.map(x => C.trainingSlide(x));
    if (!slides.length) { UI.toast('This session has no slides yet. Press Edit slides… to add some.', 'err'); return; }
    if (this.pr) this.end();
    const L = document.createElement('div');
    L.className = 'deck-layer' + (this.animOn() ? '' : ' dk-still'); L.id = 'deck'; L.tabIndex = -1;
    L.setAttribute('role', 'dialog'); L.setAttribute('aria-modal', 'true'); L.setAttribute('aria-label', 'Presenting ' + s.name);
    const opener = document.activeElement;
    this.pr = { key, name: s.name, slides, steps: C.trainingDeckSteps(slides), i: 0, pics: {}, notes: false, L, opener, ready: false, msg: '' };
    const pics = C.trainingDeckPictures(slides);
    L.innerHTML = '<div class="dk-load" data-dk-load>' + (pics.length ? 'Loading ' + plural(pics.length, 'picture') + '…' : 'Opening the deck…') + '</div>';
    document.body.appendChild(L); document.documentElement.classList.add('dk-on'); L.focus();
    this.keys = e => this.key(e);
    window.addEventListener('keydown', this.keys, true);
    let x0 = null;
    L.addEventListener('touchstart', e => { x0 = e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    L.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (x0 === null || !t) return; const dx = t.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { this.go(dx < 0 ? 1 : -1); this.touched = performance.now(); } });
    L.addEventListener('click', e => this.click(e));
    const pr = this.pr;
    for (let i = 0; i < pics.length; i += 40) {
      let r = null; try { r = await Api.logoImages({ ids: pics.slice(i, i + 40) }); } catch (e) { r = null; }
      if (this.pr !== pr) return;  // ended while loading
      pics.slice(i, i + 40).forEach(id => { pr.pics[id] = (r && r.images && r.images[id]) || ''; });
    }
    pr.ready = true;
    L.innerHTML = '<div class="dk-bar" data-dk-bar><span class="dk-keys">→ next · ← back · S notes · F full screen · Esc end</span><span class="dk-tap">Tap the slide for next · swipe right to go back</span><span class="grow"></span>' +
      '<button class="dk-btn" data-dk-do="anim" data-fid="dk-anim">' + (this.animOn() ? 'Animations: on' : 'Animations: off') + '</button>' +
      '<button class="dk-btn" data-dk-do="notes" data-fid="dk-notes-btn" aria-pressed="false">Notes</button><button class="dk-btn" data-dk-do="full" data-fid="dk-full">Full screen</button>' +
      '<span class="dk-at" data-dk-at aria-live="polite"></span><button class="dk-btn" data-dk-do="end" data-fid="dk-end" aria-label="End the presentation">' + icon('x', 'ico-sm') + 'End</button></div>' +
      '<div class="dk-msg" data-dk-msg role="status" hidden></div><div class="dk-stage" data-dk-stage></div><div class="dk-notes" data-dk-notes hidden></div>';
    this.show(true);
  },
  /** Draw the current step: the same slide shows its next point (only that point moves); another slide cross-fades in. */
  show(first) {
    const pr = this.pr; if (!pr || !pr.ready) return;
    const st = pr.steps[pr.i], s = pr.slides[st.slide], stage = pr.L.querySelector('[data-dk-stage]');
    const cur = stage.querySelector('.dk-slide:not(.dk-out)');
    if (!first && cur && +cur.dataset.i === st.slide) {
      cur.querySelectorAll('.dk-pt').forEach((li, j) => { const on = j < st.shown; li.classList.toggle('hid', !on); if (on) li.removeAttribute('aria-hidden'); else li.setAttribute('aria-hidden', 'true'); });
    } else {
      if (cur) { cur.classList.add('dk-out'); cur.setAttribute('aria-hidden', 'true'); const gone = cur; setTimeout(() => gone.remove(), 400); }
      stage.insertAdjacentHTML('beforeend', this.slideHtml(s, st.shown, pr.pics));
      const el = stage.lastElementChild; el.dataset.i = st.slide; el.classList.add('dk-live');
    }
    pr.L.querySelector('[data-dk-at]').textContent = (st.slide + 1) + ' / ' + pr.slides.length;
    const n = pr.L.querySelector('[data-dk-notes]'); n.hidden = !pr.notes; n.textContent = 'Your notes: ' + (s.notes || 'none for this slide.');
  },
  go(d) {
    const pr = this.pr; if (!pr || !pr.ready) return;
    const j = Math.max(0, Math.min(pr.steps.length - 1, pr.i + d)); if (j === pr.i) return;
    pr.i = j; this.show(false);
  },
  /** To the start of a slide (Home, End, a slide number): its heading, no points yet. */
  toSlide(n) {
    const pr = this.pr; if (!pr || !pr.ready) return;
    const j = pr.steps.findIndex(x => x.slide === n); if (j < 0 || j === pr.i) return;
    pr.i = j; this.show(false);
  },
  say(text) { const pr = this.pr; if (!pr) return; const m = pr.L.querySelector('[data-dk-msg]'); if (!m) return; m.textContent = text; m.hidden = !text; clearTimeout(this._say); if (text) this._say = setTimeout(() => { m.hidden = true; }, 6000); },
  notes() { const pr = this.pr; if (!pr || !pr.ready) return; pr.notes = !pr.notes; const b = pr.L.querySelector('[data-dk-do="notes"]'); if (b) b.setAttribute('aria-pressed', String(pr.notes)); this.show(false); },
  full() {
    const pr = this.pr; if (!pr) return;
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* the browser keeps it */ } return; }
    const refused = () => this.say('Full screen isn’t allowed here: press F11 for the whole screen.');
    try { const p = pr.L.requestFullscreen ? pr.L.requestFullscreen() : null; if (!p) refused(); else p.catch(refused); } catch (e) { refused(); }
  },
  anim() {
    const pr = this.pr; if (!pr) return; const on = !this.animOn(); this.setAnim(on);
    pr.L.classList.toggle('dk-still', !on);
    const b = pr.L.querySelector('[data-dk-do="anim"]'); if (b) b.textContent = on ? 'Animations: on' : 'Animations: off';
  },
  click(e) {
    const b = e.target.closest && e.target.closest('[data-dk-do]');
    if (b) { const d = b.dataset.dkDo; if (d === 'end') this.end(); else if (d === 'notes') this.notes(); else if (d === 'full') this.full(); else if (d === 'anim') this.anim(); return; }
    if (e.target.closest && e.target.closest('.dk-bar, .dk-notes')) return;
    if (this.touched && performance.now() - this.touched < 600) return;  // the swipe already moved
    this.go(1);
  },
  key(e) {
    const pr = this.pr; if (!pr) return;
    const k = e.key, mod = e.ctrlKey || e.metaKey || e.altKey;
    if (k === 'Tab') return;  // the bar's buttons stay reachable by keyboard
    if ((k === 'Enter' || k === ' ') && e.target && e.target.closest && e.target.closest('.dk-bar button')) return;  // a focused bar button presses itself
    if (mod && k !== 'Escape') return;  // the browser's own (Ctrl+R, Ctrl+P…)
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (k === 'Escape') { if (document.fullscreenElement) return; this.end(); return; }
    if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter' || k === 'ArrowDown') this.go(1);
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace' || k === 'ArrowUp') this.go(-1);
    else if (k === 'Home') this.toSlide(0);
    else if (k === 'End') this.toSlide(pr.slides.length - 1);
    else if (k === 's' || k === 'S') this.notes();
    else if (k === 'f' || k === 'F') this.full();
  },
  /** Esc or End: the layer goes, the pictures are dropped, the keyboard goes back to Present. */
  end() {
    const pr = this.pr; if (!pr) return;
    this.pr = null; window.removeEventListener('keydown', this.keys, true); clearTimeout(this._say);
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* gone with the layer */ } }
    pr.L.remove(); pr.pics = null; document.documentElement.classList.remove('dk-on');
    const back = pr.opener && document.body.contains(pr.opener) ? pr.opener : $('[data-fid="trn-present-' + H.css(pr.key) + '"]'); if (back) back.focus();
  }
};

Object.assign(Act, {
  trnSlides(el) { DECK.open(el.dataset.session); },
  trnPresent(el) { DECK.present(el.dataset.session); },
  dkPick(el) { const t = App.tmp.deck; if (!t) return; t.sel = +el.dataset.i; DECK.draw('[data-fid="dk-li-' + H.css(String(t.sel)) + '"]'); },
  dkAdd() { DECK.change(() => DECK.add(), '[data-dk-f="title"]'); },
  dkLayout(el) { const t = App.tmp.deck; if (!t || !t.slides[t.sel] || t.slides[t.sel].layout === el.dataset.v) return; DECK.change(x => { x.slides[x.sel].layout = el.dataset.v; }, '[data-fid="dk-lay-' + el.dataset.v.toLowerCase() + '"]'); },
  dkMove(el) {
    const t = App.tmp.deck, d = +el.dataset.d; if (!t) return; const j = t.sel + d; if (j < 0 || j >= t.slides.length) return;
    // the cursor stays on the same Move button while it can still move that way, else on the slide in the list
    DECK.change(x => { const a = x.slides[x.sel]; x.slides[x.sel] = x.slides[j]; x.slides[j] = a; x.sel = j; }, x => (d < 0 ? x.sel > 0 : x.sel < x.slides.length - 1) ? '[data-fid="dk-' + (d < 0 ? 'up' : 'down') + '"]' : '[data-fid="dk-li-' + H.css(String(x.sel)) + '"]');
  },
  dkRemove() {
    const t = App.tmp.deck; if (!t || !t.slides[t.sel]) return;
    DECK.change(x => { x.slides.splice(x.sel, 1); x.sel = Math.max(0, Math.min(x.sel, x.slides.length - 1)); }, x => x.slides.length ? '[data-fid="dk-li-' + H.css(String(x.sel)) + '"]' : '[data-fid="dk-add"]');
  },
  dkUndo() {
    const t = App.tmp.deck; if (!t || !t.hist.length) return;
    const was = JSON.parse(t.hist.pop()); t.slides = was.slides; t.sel = Math.max(0, Math.min(was.sel, t.slides.length - 1));
    DECK.draw(t.hist.length ? '[data-fid="dk-undo"]' : '[data-dk-f="title"]');
  },
  dkSave() { DECK.save(); },
  dkCancel() { DECK.close(); },
  dkPickPic() { DECK.browse(''); },
  dkPickOpen(el) { DECK.browse(el.dataset.id); },
  dkPickFile(el) {
    const t = App.tmp.deck; if (!t || !t.slides[t.sel]) return;
    DECK.keep(); t.slides[t.sel].picture = el.dataset.url || el.dataset.id || ''; t.step = '';
    DECK.draw('[data-fid="dk-picture"]'); DECK.loadThumbs();
  },
  dkBack() { const t = App.tmp.deck; if (!t) return; t.step = ''; DECK.draw('[data-fid="dk-picture"]'); DECK.loadThumbs(); }
});
