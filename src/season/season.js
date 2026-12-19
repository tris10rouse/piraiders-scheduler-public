/* R-22 part 1 (decisions 3471–3487; the build's calls D-a…): Extras › Season in review, the dashboard and Awards…. Loaded only when the
 * screen first opens (src/view-season.js asks apiSeasonAssets; tools/build.js puts this file in SeasonReview.html with core's rules).
 * The rules are core's (C.seasonReview, C.seasonAwards, C.seasonSuggest); this file only draws them. Awards save like every other
 * change (Season Awards rows; who is left out and your words in the setting "Season in review: <year>"). Students are minors: only
 * short names (first name and last initial), only on this screen; nothing here is sent, printed or exported (3485).
 * Motion: the second named exception in DESIGN.md › 9 (3480): confetti once when the screen opens, numbers counting up once, award
 * cards tilting toward the mouse with a shine, crew cards turning over. */
window.SR = {
  played: false, counted: false,
  mouse() { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); },
  data() {
    const M = App.M, sr = C.seasonReview(M.db, M.year, { M }), aw = C.seasonAwards(M.db, sr);
    return { M, sr, aw };
  },
  yearName(y) { return String(y || '').replace(/^(\d{4})-\d{2}(\d{2})$/, '$1–$2'); },
  /** Drawn by the app (3480): a trophy, gold or silver, never a picture. */
  trophy(w, silver) {
    const id = 'srg' + (silver ? 's' : 'g'), stops = silver ? [['0', '#5D6570'], ['.3', '#D6DAE0'], ['.45', '#FFFFFF'], ['.65', '#9BA3AE'], ['1', '#5D6570']] :
      [['0', '#7A5414'], ['.25', '#E9C766'], ['.42', '#FFF3C4'], ['.6', '#B8892B'], ['.8', '#E9C766'], ['1', '#7A5414']];
    return '<svg width="' + w + '" height="' + Math.round(w * 110 / 120) + '" viewBox="0 0 120 110" aria-hidden="true" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>').join('') + '</linearGradient></defs>' +
      '<path d="M30 8h60v10c0 26-12 44-30 48C42 62 30 44 30 18z" fill="url(#' + id + ')"/><path d="M30 14H14c0 16 8 26 20 28M90 14h16c0 16-8 26-20 28" fill="none" stroke="url(#' + id + ')" stroke-width="6"/>' +
      '<rect x="52" y="64" width="16" height="16" fill="url(#' + id + ')"/><path d="M38 80h44l6 14H32z" fill="url(#' + id + ')"/><rect x="28" y="94" width="64" height="12" rx="2" fill="#2A1A0A" stroke="url(#' + id + ')" stroke-width="2"/>' +
      '<path d="M44 14c0 18 6 32 14 38" stroke="#FFF8DD" stroke-width="3" fill="none" opacity=".75"/></svg>';
  },
  fmtN(n) { n = Math.round(+n || 0); return n.toLocaleString('en-US'); },
  render() {
    const { M, sr, aw } = this.data(), shown = aw.filter(a => !a.hidden), conf = shown.filter(a => a.confirmed).length;
    const inShow = sr.students.filter(p => p.inShow).length, ro = App.readOnly();
    const head = '<div class="sr-head">' + this.trophy(54) + '<div><h1 class="sr-gold">Season in review</h1><div class="sr-yr sr-caps">' + esc(M.settings['Program Name'] || 'PiRaiders') + ' · ' + esc(this.yearName(M.year)) + '</div></div>' +
      '<span class="grow"></span><button class="sr-btn" data-act="srAwardsOpen" data-fid="sr-awards"' + (ro ? ' disabled title="This school year is closed"' : '') + '>Awards…</button>' +
      '<button class="sr-btn" data-act="srWords" data-fid="sr-words"' + (ro ? ' disabled title="This school year is closed"' : '') + '>Edit the words…</button>' +
      '<button class="sr-btn sr-main" data-act="srLaunch" data-fid="sr-launch"><span aria-hidden="true">▶ </span>Launch presentation</button></div>';
    const lead = ro ? '<p class="sr-lead"><b>A closed school year, as it was.</b> Its numbers and the awards the app suggests from them' + (conf ? ', with the ' + C.plural(conf, 'award') + ' you confirmed then' : '') + '. Awards are confirmed in their own year; the show plays that year’s numbers' + (conf ? ' and those awards' : '') + '.</p>' :  // part 3b (3484): a past year from the School year picker
      '<p class="sr-lead"><b>' + conf + ' of ' + shown.length + ' awards confirmed for the show.</b> ' + (conf < shown.length ? 'Confirm the ones you want, or pick someone else with Awards…; only confirmed awards are in the show.' : 'Every award is confirmed.') + '</p>';
    const tiles = '<div class="sr-tiles">' + sr.tiles.map((t, i) => '<div class="sr-tile" data-fid="sr-tile-' + esc(t.id) + '"><b class="' + (i < 3 ? 'sr-gold' : 'sr-silver') + '" data-sr-n="' + (t.none ? '' : Math.round(t.n)) + '">' + (t.none ? '–' : this.fmtN(t.n)) + '</b><span>' + esc(t.label) + '</span>' + (t.sub ? '<em>' + esc(t.sub) + '</em>' : '') + '</div>').join('') + '</div>';
    const card = a => {
      if (a.hidden) return '<div class="sr-aw none" data-sr-aw="' + esc(a.id) + '">' + this.trophy(64, true) + '<div class="t sr-silver">' + esc(a.title) + '</div><div class="n">' + esc(a.why) + '</div></div>';
      const who = a.names.length ? a.names.join(' & ') : '', cnt = a.count.length ? C.seasonCount(a, a.count[0]) : '';
      if (a.confirmed) return '<div class="sr-aw" data-sr-aw="' + esc(a.id) + '">' + this.trophy(84) + '<div class="t sr-gold">' + esc(a.title) + '</div><div class="w">' + esc(who || 'No winner picked') + '</div>' +
        '<div class="n">' + esc(cnt || a.line || '') + '</div><span class="sr-chip">Confirmed</span></div>';
      return '<div class="sr-aw sug" data-sr-aw="' + esc(a.id) + '">' + this.trophy(84, true) + '<div class="t sr-silver">' + esc(a.title) + '</div><div class="w">' + esc(who || 'No one yet') + '</div>' +
        '<div class="n">' + (who ? 'Suggested · ' + esc(cnt) : esc(a.rule)) + '</div>' +
        (ro ? '' : '<div class="acts">' + (who ? '<button class="sr-btn sm" data-act="srConfirm" data-v="' + esc(a.id) + '" data-fid="sr-confirm-' + esc(a.id) + '">Confirm</button>' : '') +
          '<button class="sr-btn sm" data-act="srAwardsOpen" data-v="' + esc(a.id) + '" data-fid="sr-pick-' + esc(a.id) + '">' + (who ? 'Pick someone else' : 'Pick someone') + '</button></div>') + '</div>';
    };
    const awards = '<div class="sr-sec"><h2>Awards</h2><small>' + conf + ' of ' + shown.length + ' confirmed · only confirmed awards are in the show</small></div><div class="sr-awards">' +
      aw.map(card).join('') + (ro ? '' : '<button class="sr-aw sug add" data-act="srAwardsOpen" data-v="new" data-fid="sr-add"><span class="plus" aria-hidden="true">＋</span><span class="n">Add your own award</span></button>') + '</div>';
    const won = {}; aw.filter(a => a.confirmed).forEach(a => a.winners.forEach(k => { (won[k] = won[k] || []).push(a.title); }));
    const flip = App.tmp.srFlip || '';
    const crew = sr.students.filter(p => p.worked || p.ind).map(p => {
      const f = flip === p.key, aws = won[p.key] || [];
      const front = '<b>' + esc(p.name) + '</b>' + (aws.length ? '<div><span class="sr-medal" aria-hidden="true"></span><span class="k">' + esc(aws.join(', ')) + '</span></div>' : '') +
        '<div>' + C.plural(p.shifts, 'shift') + ' · ' + esc(String(Math.round(p.hours))) + ' h</div>' + (p.first ? '<div class="k">first year</div>' : p.positions ? '<div class="k">' + C.plural(p.positions, 'position') + '</div>' : '');
      const back = '<b>' + esc(p.name) + '’s season</b><div>' + C.plural(p.shifts, 'shift') + ' · ' + esc(String(p.hours)) + ' hours</div>' +
        (p.posList.length ? '<div class="k">' + esc(p.posList.join(', ')) + '</div>' : '') +
        [[p.movedUp, 'move up a level', 'moves up a level'], [p.ind, 'game filmed alone', 'games filmed alone'], [p.covers, 'shift taken after posting', 'shifts taken after posting'], [p.board, 'board load', 'board loads']]
          .filter(x => x[0]).map(x => '<div>' + C.plural(x[0], x[1], x[2]) + '</div>').join('') + (aws.length ? '<div><span class="sr-medal" aria-hidden="true"></span>' + esc(aws.join(', ')) + '</div>' : '');
      return '<div class="sr-cardw' + (p.inShow ? '' : ' out') + (f ? ' flipped' : '') + '" data-sr-card="' + esc(p.key) + '"><button class="sr-card' + (f ? ' flip' : '') + '" data-act="srFlip" data-v="' + esc(p.key) + '" data-fid="sr-card-' + esc(p.key) + '" aria-pressed="' + f + '" aria-label="' + esc(p.name) + ': ' + (f ? 'their season' : 'turn over for their season') + '">' +
        '<span class="sr-face front">' + front + '</span><span class="sr-face back">' + back + '</span></button>' +
        (ro ? '' : '<label class="sr-tick"><input type="checkbox" data-change="srInShow" data-v="' + esc(p.key) + '" data-fid="sr-in-' + esc(p.key) + '"' + (p.inShow ? ' checked' : '') + '> In the show</label>') + '</div>';
    }).join('');
    const crewSec = '<div class="sr-sec"><h2>The crew</h2><small>' + C.plural(inShow, 'student') + ' in the show · pick a card to see their season · untick to leave someone out</small></div>' +
      (crew ? '<div class="sr-cards">' + crew + '</div>' : '<p class="sr-none">No one has worked a shift this school year yet.</p>');
    return '<div class="ds sr-page"><div class="season" data-sr>' + head + lead + tiles + awards + crewSec + '</div></div>';
  },
  after() {
    const root = document.querySelector('[data-sr]'); if (!root) return;
    if (!this.counted) {  // the numbers count up once a visit (3480)
      this.counted = true;
      root.querySelectorAll('[data-sr-n]').forEach(el => {
        const to = +el.dataset.srN; if (!el.dataset.srN || !to) return;
        const t0 = performance.now(), dur = 1200, step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); if (!el.isConnected) return; el.textContent = SR.fmtN(to * e); if (k < 1) requestAnimationFrame(step); };
        el.textContent = '0'; requestAnimationFrame(step);
      });
    }
    if (!this.played) { this.played = true; if (!document.hidden) this.confetti(); }
    if (this.mouse()) root.querySelectorAll('.sr-aw:not(.add)').forEach(el => {  // the tilt toward the mouse, with a shine (3480)
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = 'perspective(700px) rotateX(' + ((0.5 - y) * 12).toFixed(1) + 'deg) rotateY(' + ((x - 0.5) * 16).toFixed(1) + 'deg) translateY(-4px)';
        el.style.setProperty('--sr-mx', Math.round(x * 100) + '%'); el.classList.add('sr-on'); });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; el.classList.remove('sr-on'); });
    });
  },
  /** Confetti with physics, once when the screen opens (3480): gold, silver, burgundy and navy pieces that tumble, flutter and fall. */
  confetti(n, host, burst) {  // part 2: host = the show's layer (it sits above the app); burst = pieces thrown up from the middle (an award reveal)
    const cv = document.createElement('canvas'); cv.className = 'sr-confetti' + (host ? ' in' : ''); cv.setAttribute('aria-hidden', 'true'); cv.dataset.srConfetti = '1';
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, Hh = window.innerHeight; cv.width = W * dpr; cv.height = Hh * dpr;
    (host || document.body).appendChild(cv);
    const g = cv.getContext && cv.getContext('2d'); if (!g) { cv.remove(); return; }
    g.scale(dpr, dpr);
    const cols = ['#E9C766', '#FFF3C4', '#B8892B', '#D6DAE0', '#FFFFFF', '#9E1B3A', '#2F4C9C'], P = [];
    for (let i = 0; i < (n || 400); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, sp = 7 + Math.random() * 9;
      P.push(burst ? { x: W / 2 + (Math.random() - 0.5) * 80, y: Hh * 0.55, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 10 + Math.random() * 10, c: cols[i % cols.length], f: Math.random() * 6.28 } :
        { x: Math.random() * W, y: -20 - Math.random() * Hh * 0.6, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
          w: 6 + Math.random() * 6, h: 10 + Math.random() * 10, c: cols[i % cols.length], f: Math.random() * 6.28 });
    }
    const t0 = performance.now();
    const tick = t => {
      const age = t - t0; g.clearRect(0, 0, W, Hh);
      if (age > 4500 || !cv.isConnected) { cv.remove(); return; }
      g.globalAlpha = age > 3500 ? Math.max(0, (4500 - age) / 1000) : 1;
      P.forEach(p => { p.vy += burst ? 0.16 : 0.05; p.vx *= 0.99; p.vy *= 0.99; p.f += 0.1; p.x += p.vx + Math.sin(p.f) * 0.6; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.abs(Math.cos(p.f))); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
  /* ---------- R-22 part 2: the presentation (3478, 3480, 3481, 3483). A full-window layer over the app in the same ceremony look: the
   * curtains part, one slide at a time (a number that counts up and its line; an award, then → its winner with confetti; the closing roll).
   * → Space Enter or a click: next; ←: back; F: full screen (refused: "press F11"); Esc: back to the dashboard. Effects: full · lighter · off,
   * remembered on this computer; with nothing chosen yet the show times its first 2 seconds and steps down by itself (3481).
   * Nothing is sent or saved by the show. */
  FX_KEY: 'pr.srFx',
  fxGet() { try { const v = localStorage.getItem(this.FX_KEY); return v === 'lighter' || v === 'off' || v === 'full' ? v : ''; } catch (e) { return ''; } },
  fxSet(v) { try { localStorage.setItem(this.FX_KEY, v); } catch (e) { /* the browser may refuse storage: this show only */ } },
  fxNow() { return this.fxGet() || 'full'; },
  laurel(w) {
    const leaf = (cx, cy, rx, ry, a) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + a + ' ' + cx + ' ' + cy + ')"/>';
    const half = '<path d="M60 110C25 100 10 70 14 30" fill="none" stroke="url(#srlg)" stroke-width="3"/><g fill="url(#srlg)">' + [[16, 40, -20], [20, 58, -35], [28, 75, -50], [40, 90, -65], [54, 101, -80]].map(l => leaf(l[0], l[1], 5, 11, l[2])).join('') +
      [[28, 34, 25], [34, 52, 10], [42, 69, -5], [54, 84, -25]].map(l => leaf(l[0], l[1], 4, 10, l[2])).join('') + '</g>';
    return '<svg class="srs-laurel" width="' + w + '" height="' + Math.round(w / 2) + '" viewBox="0 0 240 120" aria-hidden="true" focusable="false"><defs><linearGradient id="srlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A5414"/><stop offset=".3" stop-color="#E9C766"/><stop offset=".45" stop-color="#FFF3C4"/><stop offset=".7" stop-color="#B8892B"/><stop offset="1" stop-color="#7A5414"/></linearGradient></defs>' +
      half + '<g transform="translate(240 0) scale(-1 1)">' + half + '</g></svg>';
  },
  rosette(w) {
    return '<svg width="' + w + '" height="' + Math.round(w * 110 / 96) + '" viewBox="0 0 96 110" aria-hidden="true" focusable="false"><defs><linearGradient id="srrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A5414"/><stop offset=".3" stop-color="#E9C766"/><stop offset=".45" stop-color="#FFF3C4"/><stop offset=".7" stop-color="#B8892B"/><stop offset="1" stop-color="#7A5414"/></linearGradient></defs>' +
      '<g fill="#8A1C3D"><path d="M40 60l-12 40 14-8 6 14 4-44z"/><path d="M56 60l12 40-14-8-6 14-4-44z"/></g><circle cx="48" cy="48" r="36" fill="url(#srrg)"/><circle cx="48" cy="48" r="28" fill="#6B1730" stroke="#FFF3C4" stroke-width="1.5"/><circle cx="48" cy="48" r="22" fill="url(#srrg)"/></svg>';
  },
  sh: null,
  /** Launch presentation: last year's numbers (to the same date) are asked for first, for the lines; 3 seconds at most, then without. */
  launch() {
    if (this.sh) return;
    const { M, sr, aw } = this.data(), opener = document.activeElement;
    const go = last => { if (this.sh || App.ui.tab !== 'x-season') return; this.open(C.seasonSlides(sr, aw, { last }), M, opener); };
    let done = false; const fin = r => { if (done) return; done = true; go(r && r.sofar ? r.sofar : null); };
    setTimeout(() => fin(null), 3000);
    Promise.resolve().then(() => Api.yearNumbers({ year: M.year })).then(fin, () => fin(null));
  },
  open(slides, M, opener) {
    const fx = this.fxNow(), L = document.createElement('div');
    L.className = 'season srs fx-' + fx; L.id = 'srs'; L.tabIndex = -1;
    L.setAttribute('role', 'dialog'); L.setAttribute('aria-modal', 'true'); L.setAttribute('aria-label', 'Season in review: the presentation');
    this.sh = { slides, steps: C.seasonSteps(slides), i: 0, L, opener, fx, year: M.year, program: M.settings['Program Name'] || 'PiRaiders', touched: 0 };
    L.innerHTML = '<div class="srs-prog" aria-hidden="true">' + slides.map(() => '<i></i>').join('') + '</div>' +
      '<div class="srs-bar"><span class="srs-keys">→ next · ← back · F full screen · Esc back to the dashboard</span><span class="srs-tap">Tap for next · swipe right to go back</span><span class="grow"></span>' +
      '<button class="srs-btn" data-srs-do="fx" data-fid="srs-fx" title="Effects on this computer">' + this.fxLabel(fx) + '</button>' +
      '<button class="srs-btn" data-srs-do="full" data-fid="srs-full">Full screen</button><span class="srs-at" data-srs-at aria-live="polite"></span>' +
      '<button class="srs-btn" data-srs-do="end" data-fid="srs-end" aria-label="End the presentation">✕ End</button></div>' +
      '<div class="srs-msg" data-srs-msg role="status" hidden></div><div class="srs-stage" data-srs-stage></div>' +
      (fx === 'off' ? '' : '<div class="srs-curt l" aria-hidden="true"></div><div class="srs-curt r" aria-hidden="true"></div><div class="srs-val" aria-hidden="true"></div>');
    document.body.appendChild(L); document.documentElement.classList.add('dk-on'); L.focus();
    this.keys = e => this.key(e); window.addEventListener('keydown', this.keys, true);
    let x0 = null;
    L.addEventListener('touchstart', e => { x0 = e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    L.addEventListener('touchend', e => { const t = e.changedTouches[0]; if (x0 === null || !t) return; const dx = t.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { this.go(dx < 0 ? 1 : -1); this.sh && (this.sh.touched = performance.now()); } });
    L.addEventListener('click', e => this.click(e));
    this.show(true);
    if (fx !== 'off') requestAnimationFrame(() => requestAnimationFrame(() => { if (this.sh && this.sh.L === L) L.classList.add('srs-up'); }));  // the curtains part
    else L.classList.add('srs-up');
    if (fx !== 'off' && !this.fxGet()) this.time(L);
  },
  fxLabel(fx) { return 'Effects: ' + (fx === 'off' ? 'off' : fx === 'lighter' ? 'lighter' : 'full'); },
  /** 3481: the first 2 seconds of frames on this computer; under 45 a second, the show steps down to lighter effects by itself. */
  time(L) {
    let n = 0; const t0 = performance.now();
    const tick = t => { if (!this.sh || this.sh.L !== L) return; n++; if (t - t0 < 2000) { requestAnimationFrame(tick); return; }
      const fps = n * 1000 / (t - t0); this.sh.fps = Math.round(fps);
      if (fps < 45 && this.sh.fx === 'full' && !this.fxGet()) { this.setFx('lighter', true); this.say('Lighter effects (this computer): the show runs smoother this way. Effects changes it.'); } };
    requestAnimationFrame(tick);
  },
  setFx(fx, keep) {
    const sh = this.sh; if (!sh) return;
    sh.fx = fx; if (!keep) this.fxSet(fx);  // part 3a bug-check: the automatic step-down is for this show only; Effects is what you choose for this computer
    sh.L.classList.remove('fx-full', 'fx-lighter', 'fx-off'); sh.L.classList.add('fx-' + fx);
    if (fx === 'off') sh.L.querySelectorAll('.sr-confetti, .srs-curt, .srs-val').forEach(x => x.remove());
    const b = sh.L.querySelector('[data-srs-do="fx"]'); if (b) b.textContent = this.fxLabel(fx);
    if (!keep) this.say(this.fxLabel(fx) + ' on this computer.');
  },
  cycleFx() { const sh = this.sh; if (!sh) return; this.setFx(sh.fx === 'full' ? 'lighter' : sh.fx === 'lighter' ? 'off' : 'full'); },
  pieces() { const fx = this.sh && this.sh.fx; return fx === 'full' ? 400 : fx === 'lighter' ? 150 : 0; },
  /** One slide, at one step (an award: 0 the award, 1 the winner). Words come from core (C.seasonSlides); names are short names. */
  slideHtml(s, step) {
    const nm = v => esc(String(v));
    if (s.kind === 'open') return '<div class="srs-slide open"><div class="srs-spot"></div><div class="srs-floor"></div><div class="srs-c"><div class="srs-crest">' + this.laurel(230) + '<span class="srs-ros">' + this.rosette(80) + '</span></div>' +
      '<div class="srs-pre sr-caps">' + nm(this.sh.program) + ' presents</div><h2 class="srs-h1 sr-gold">' + nm(s.title) + '</h2><div class="srs-sub sr-silver sr-caps">' + nm(s.line) + '</div><div class="srs-hint">→ or click to begin</div></div></div>';
    if (s.kind === 'number') return '<div class="srs-slide num"><div class="srs-c"><div class="srs-pre sr-caps">' + nm(s.pre) + '</div><div class="srs-big sr-gold" data-srs-n="' + Math.round(s.n) + '">' + this.fmtN(s.n) + '</div>' +
      '<div class="srs-lab">' + nm(s.lab) + '</div>' + (s.line ? '<p class="srs-blurb">“' + nm(s.line) + '”</p>' : '') + '</div></div>';
    if (s.kind === 'award') {
      const head = '<div class="srs-crest big">' + this.laurel(300) + '<span class="srs-tro">' + this.trophy(190, !step) + '</span></div>';
      if (!step) return '<div class="srs-slide aw"><div class="srs-c">' + head + '<div class="srs-pre sr-caps">And now</div><h2 class="srs-h2 sr-silver">' + nm(s.title) + '</h2>' +
        (s.pre ? '<div class="srs-sub">' + nm(s.pre) + '</div>' : '') + '<div class="srs-hint">→ for the winner</div></div></div>';
      return '<div class="srs-slide aw won"><div class="srs-c">' + head + '<div class="srs-pre sr-caps">The ' + nm(s.title) + ' award goes to</div><h2 class="srs-win sr-gold">' + nm(s.names.join(' & ')) + '</h2>' +
        (s.line ? '<div class="srs-sub">' + nm(s.line) + '</div>' : '') + '</div></div>';
    }
    const max = window.innerWidth <= 600 ? 30 : 60, names = s.names.slice(0, max);
    return '<div class="srs-slide close"><div class="srs-spot"></div><div class="srs-c">' + this.rosette(90) + '<h2 class="srs-h1 sr-gold">' + nm(s.title) + '</h2>' + (s.line ? '<div class="srs-sub">' + nm(s.line) + '</div>' : '') +
      (names.length ? '<div class="srs-roll' + (names.length > 24 ? ' many' : '') + '">' + names.map(x => '<span>' + nm(x) + '</span>').join('') + (s.names.length > max ? '<span>…and ' + (s.names.length - max) + ' more</span>' : '') + '</div>' : '') + '</div></div>';
  },
  show(first, back) {
    const sh = this.sh; if (!sh) return;
    const st = sh.steps[sh.i], s = sh.slides[st.slide], stage = sh.L.querySelector('[data-srs-stage]');
    stage.querySelectorAll('.srs-slide.srs-in').forEach(cur => { cur.classList.remove('srs-in'); cur.classList.add(back ? 'srs-out-r' : 'srs-out'); cur.setAttribute('aria-hidden', 'true'); setTimeout(() => cur.remove(), 700); });
    stage.insertAdjacentHTML('beforeend', this.slideHtml(s, st.step));
    const el = stage.lastElementChild; el.classList.add('srs-in', back ? 'from-l' : 'from-r'); if (first) el.classList.add('first');
    sh.L.querySelectorAll('.srs-prog i').forEach((b, j) => { b.className = j < st.slide ? 'd' : j === st.slide ? 'c' : ''; });
    sh.L.querySelector('[data-srs-at]').textContent = (st.slide + 1) + ' / ' + sh.slides.length;
    const n = el.querySelector('[data-srs-n]');
    if (n && sh.fx !== 'off' && !back) {  // the number counts up (3480)
      const to = +n.dataset.srsN, t0 = performance.now(), dur = sh.fx === 'full' ? 1600 : 900;
      n.textContent = '0';
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4); if (!n.isConnected) return; n.textContent = SR.fmtN(to * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    const burst = (s.kind === 'award' && st.step === 1) || s.kind === 'close' || (first && s.kind === 'open');
    if (burst && !back && this.pieces()) this.confetti(this.pieces(), sh.L, s.kind === 'award');
  },
  go(d) {
    const sh = this.sh; if (!sh) return;
    const j = Math.max(0, Math.min(sh.steps.length - 1, sh.i + d)); if (j === sh.i) return;
    sh.i = j; this.show(false, d < 0);
  },
  say(text) { const sh = this.sh; if (!sh) return; const m = sh.L.querySelector('[data-srs-msg]'); if (!m) return; m.textContent = text; m.hidden = !text; clearTimeout(this._say); if (text) this._say = setTimeout(() => { m.hidden = true; }, 6000); },
  full() {
    const sh = this.sh; if (!sh) return;
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* the browser keeps it */ } return; }
    const refused = () => this.say('Full screen isn’t allowed here: press F11 for the whole screen.');
    try { const p = sh.L.requestFullscreen ? sh.L.requestFullscreen() : null; if (!p) refused(); else p.catch(refused); } catch (e) { refused(); }
  },
  click(e) {
    const b = e.target.closest && e.target.closest('[data-srs-do]');
    if (b) { const d = b.dataset.srsDo; if (d === 'end') this.end(); else if (d === 'full') this.full(); else if (d === 'fx') this.cycleFx(); return; }
    if (e.target.closest && e.target.closest('.srs-bar')) return;
    if (this.sh && this.sh.touched && performance.now() - this.sh.touched < 600) return;  // the swipe already moved
    this.go(1);
  },
  key(e) {
    const sh = this.sh; if (!sh) return;
    const k = e.key, mod = e.ctrlKey || e.metaKey || e.altKey;
    const stop = () => { e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); };  // bug-check: the app behind never sees a key
    if (k === 'Tab') {  // bug-check: Tab cycles the bar's buttons and never reaches the app behind the show
      const bs = Array.prototype.slice.call(sh.L.querySelectorAll('.srs-bar button')), j = bs.indexOf(document.activeElement);
      e.preventDefault(); stop(); if (bs.length) bs[j < 0 ? (e.shiftKey ? bs.length - 1 : 0) : (j + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
      return;
    }
    if ((k === 'Enter' || k === ' ') && e.target && e.target.closest && e.target.closest('.srs-bar button')) { stop(); return; }  // the button presses itself
    if (mod && k !== 'Escape') {  // the browser's own (Ctrl+R, Ctrl+P…) still work; the app's (Undo, Find, Back) don't, behind the show
      stop(); if (/^(z|y|k|s)$/i.test(k) || /^Arrow/.test(k)) e.preventDefault();
      return;
    }
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (k === 'Escape') { if (document.fullscreenElement) return; this.end(); return; }
    if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter' || k === 'ArrowDown') this.go(1);
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace' || k === 'ArrowUp') this.go(-1);
    else if (k === 'Home') { sh.i = 0; this.show(false, true); }
    else if (k === 'End') { sh.i = sh.steps.length - 1; this.show(false); }
    else if (k === 'f' || k === 'F') this.full();
  },
  /** Esc or End: back to the dashboard, the keyboard back on Launch presentation. */
  end() {
    const sh = this.sh; if (!sh) return;
    this.sh = null; window.removeEventListener('keydown', this.keys, true); clearTimeout(this._say);
    if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { /* gone with the layer */ } }
    sh.L.remove(); document.documentElement.classList.remove('dk-on');
    const back = sh.opener && document.body.contains(sh.opener) ? sh.opener : document.querySelector('[data-fid="sr-launch"]'); if (back) back.focus();
  },
  /* ---------- Edit the words… (3479): every slide's line, the app's words shown until you write your own; empty goes back to the app's. */
  openWords() {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to change the words.', 'err'); return; }
    const { sr, aw } = this.data(), slides = C.seasonSlides(sr, aw).filter(s => s.kind !== 'open');
    const rows = slides.map((s, i) => {
      const what = s.id === 'month' ? s.pre.replace(/^The busiest/, 'Busiest') : s.kind === 'number' ? this.fmtN(s.n) + ' ' + s.lab : s.kind === 'award' ? s.title + ' (winner)' : s.title;
      return '<tr><td class="sw-n"><b>' + esc(what) + '</b></td><td class="sw-app">' + (s.template ? esc(s.template) : '<span class="muted">none</span>') + '</td>' +
        '<td><input class="inp" data-srw="' + esc(s.id) + '" data-srw-app="' + esc(s.template || '') + '" data-fid="srw-' + esc(s.id) + '" maxlength="300" value="' + esc(s.edited ? s.line : '') + '" placeholder="Keep the app’s line" aria-label="Your line for ' + esc(what) + '">' +
        '<div class="sw-ai" data-srw-ai="' + esc(s.id) + '" hidden></div></td></tr>';  // part 3b: Claude's suggestion shows here, with Use
    }).join('');
    UI.modal('<div class="modal-h"><div class="modal-t">Edit the words · ' + esc(this.yearName(App.M.year)) + '</div><button class="icon-btn" data-act="srWordsCancel" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack sr-words"><p><b>Each slide shows one line under its number.</b> Type your own to replace the app’s; leave a box empty to keep the app’s. ' +
        '<b>Polish the words with Claude…</b> puts a suggestion under each box; <b>Use</b> copies it into your box. Nothing changes until you press Save the words.</p><p class="sw-msg" data-srw-msg role="status" hidden></p>' +
      '<table><thead><tr><th>Slide</th><th>The app’s line</th><th>Your line</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="modal-f"><button class="btn" data-act="srPolish" data-fid="srw-polish" title="Claude suggests a line for each slide; nothing changes until you press Use">Polish the words with Claude…</button>' +
      '<button class="btn" data-act="srUseAll" data-fid="srw-useall" hidden>Use all</button><span class="grow"></span><button class="btn" data-act="srWordsCancel">Cancel</button><button class="btn primary" data-act="srWordsSave" data-fid="srw-save">Save the words</button></div>', { wide: true, sticky: true, tag: 'sr-words' });
    const f = document.querySelector('#overlay [data-srw]'); if (f) f.focus();
  },
  saveWords() {
    const M = App.M, key = C.SR_KEY + M.year, cur = C.seasonSetting(M.settings, M.year), lines = {};
    Object.keys(cur.lines).forEach(k => { lines[k] = cur.lines[k]; });
    document.querySelectorAll('#overlay [data-srw]').forEach(el => { const v = el.value.trim(); if (v) lines[el.dataset.srw] = v.slice(0, 300); else delete lines[el.dataset.srw]; });
    const v = C.seasonSettingValue({ out: cur.out, lines }), was = C.seasonSettingValue(cur);
    UI.closeModal();
    if (v === was) { UI.toast('Nothing changed.'); return; }
    Store.commit('Words for the show', tx => tx.get('Settings', key) ? tx.patch('Settings', key, { Value: v }) :
      tx.put('Settings', { Setting: key, Value: v, Notes: 'Season in review (Extras): who is left out of the show and your own words. Written by the app.' }));
    UI.toast('Words saved: ' + C.plural(Object.keys(lines).length, 'slide') + ' with your own line.');
  },
  /* ---------- Awards… (3475): every award with its winner, its numbers and its runners-up; rename, reorder, add your own. */
  openAwards(focus) {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to change the awards.', 'err'); return; }
    const { sr, aw } = this.data();
    const rows = aw.map(a => ({ id: a.id, own: a.own, on: a.confirmed, title: a.title, base: a.base, winners: a.winners.slice(), line: a.line, hidden: a.hidden, why: a.why, rule: a.rule, stat: a.stat, unit: a.unit, runners: a.runners, suggested: a.suggested }));
    if (focus === 'new') rows.push({ id: C.seasonOwnId(rows), own: true, on: true, title: '', base: '', winners: [], line: '', hidden: false, why: '', rule: 'Your own award', stat: '', unit: null, runners: [], suggested: [], fresh: true });
    App.tmp.srAw = { rows, focus: focus === 'new' ? rows[rows.length - 1].id : focus || '', sr };
    this.drawAwards();
  },
  drawAwards() {
    const t = App.tmp.srAw; if (!t) return;
    const by = {}; t.sr.students.forEach(p => { by[p.key] = p; });
    const pool = t.sr.students.filter(p => p.inShow);
    const row = (r, i) => {
      const stat = r.stat, num = k => stat && by[k] ? ' — ' + C.seasonCount(r, by[k][stat] || 0) : '';
      const opts = pool.filter(p => r.winners.indexOf(p.key) < 0).slice().sort((a, b) => (stat ? (b[stat] || 0) - (a[stat] || 0) : 0) || a.name.localeCompare(b.name))
        .map(p => '<option value="' + esc(p.key) + '">' + esc(p.name + num(p.key)) + '</option>').join('');
      const chips = r.winners.map(k => '<span class="sr-chipw">' + esc((by[k] || {}).name || '') + '<button class="icon-btn xs" data-act="srAwWinOff" data-i="' + i + '" data-v="' + esc(k) + '" aria-label="Take ' + esc((by[k] || {}).name || '') + ' off ' + esc(r.title || 'this award') + '">' + icon('x', 'ico-xs') + '</button></span>').join('');
      const nums = r.hidden ? r.why : r.own ? '' : (r.winners.length && stat ? r.winners.map(k => C.seasonCount(r, (by[k] || {})[stat] || 0)).filter((v, j, a) => a.indexOf(v) === j).join(', ') + ' · ' : '') + r.rule;
      const runners = r.runners.length ? r.runners.map(x => esc(x.name) + ' ' + x.n).join(' · ') : '—';
      return '<tr class="' + (r.on && !r.hidden ? '' : 'off') + '" data-sr-row="' + esc(r.id) + '">' +
        '<td><label class="row-check"><input type="checkbox" data-change="srAwIn" data-i="' + i + '" data-fid="sr-aw-in-' + esc(r.id) + '"' + (r.on ? ' checked' : '') + (r.hidden ? ' disabled' : '') + ' aria-label="' + esc((r.title || 'This award') + ' in the show') + '"></label></td>' +
        '<td><input class="inp" data-sr-title data-i="' + i + '" data-fid="sr-aw-title-' + esc(r.id) + '" maxlength="80" value="' + esc(r.title) + '" placeholder="' + (r.own ? 'Name your award' : esc(r.base)) + '" aria-label="Award name"></td>' +
        '<td>' + (r.hidden ? '<span class="muted">' + esc(r.why) + '</span>' : '<div class="sr-who">' + chips + (opts ? '<select class="inp sm" data-sr-add data-i="' + i + '" data-fid="sr-aw-add-' + esc(r.id) + '" aria-label="Add a winner to ' + esc(r.title || 'this award') + '"><option value="">' + (r.winners.length ? 'Add a co-winner…' : 'Pick a winner…') + '</option>' + opts + '</select>' : '') + '</div>') + '</td>' +
        '<td>' + (r.own ? '<input class="inp" data-sr-line data-i="' + i + '" data-fid="sr-aw-line-' + esc(r.id) + '" maxlength="300" value="' + esc(r.line) + '" placeholder="A line about why" aria-label="Why">' : '<span class="muted">' + esc(nums) + '</span>') + '</td>' +
        '<td class="muted">' + (r.hidden ? '' : runners) + '</td>' +
        '<td><span class="sr-ord"><button class="icon-btn xs" data-act="srAwMove" data-i="' + i + '" data-v="-1" aria-label="Move ' + esc(r.title || 'this award') + ' up"' + (i ? '' : ' disabled') + '>' + icon('up', 'ico-xs') + '</button>' +
        '<button class="icon-btn xs" data-act="srAwMove" data-i="' + i + '" data-v="1" aria-label="Move ' + esc(r.title || 'this award') + ' down"' + (i < t.rows.length - 1 ? '' : ' disabled') + '>' + icon('down', 'ico-xs') + '</button>' +
        (r.own ? '<button class="icon-btn xs" data-act="srAwDrop" data-i="' + i + '" aria-label="Remove ' + esc(r.title || 'this award') + '">' + icon('trash', 'ico-xs') + '</button>' : '') + '</span></td></tr>';
    };
    const n = t.rows.filter(r => r.on && !r.hidden).length;
    UI.modal('<div class="modal-h"><div class="modal-t">Awards · ' + esc(SR.yearName(App.M.year)) + '</div><button class="icon-btn" data-act="srAwCancel" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack sr-awin"><p><b>Tick the awards you want in the show (' + n + ' now).</b> The app suggests each winner from the year’s numbers; ties are co-winners. Only students in the show can be picked.</p>' +
      '<table><thead><tr><th>In</th><th>Award</th><th>Winner</th><th>Why (the numbers)</th><th>Runners-up</th><th>Order</th></tr></thead><tbody>' + t.rows.map(row).join('') + '</tbody></table>' +
      '<div><button class="btn" data-act="srAwAdd" data-fid="sr-aw-new">＋ Add your own award</button></div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="srAwCancel">Cancel</button><button class="btn primary" data-act="srAwSave" data-fid="sr-aw-save">Save awards</button></div>', { wide: true, sticky: true, tag: 'sr-awards' });
    const ov = document.getElementById('overlay'); if (!ov) return;
    ov.querySelectorAll('[data-sr-title]').forEach(el => el.addEventListener('input', () => { t.rows[+el.dataset.i].title = el.value; }));
    ov.querySelectorAll('[data-sr-line]').forEach(el => el.addEventListener('input', () => { t.rows[+el.dataset.i].line = el.value; }));
    ov.querySelectorAll('[data-sr-add]').forEach(el => el.addEventListener('change', () => { const r = t.rows[+el.dataset.i]; if (el.value && r.winners.indexOf(el.value) < 0) { r.winners.push(el.value); r.on = true; } t.focus = r.id; SR.drawAwards(); }));
    const f = t.focus && ov.querySelector('[data-sr-row="' + (window.CSS && CSS.escape ? CSS.escape(t.focus) : t.focus) + '"] ' + (t.rows.some(r => r.id === t.focus && r.fresh && !r.title) ? '[data-sr-title]' : 'select, [data-sr-title]'));
    if (f) f.focus();
    t.focus = '';
  },
  /** Save awards: a Season Awards row for every award you changed or confirmed; your own awards you removed go. */
  saveAwards() {
    const t = App.tmp.srAw; if (!t) return;
    const M = App.M, saved = {}; C.seasonAwardsSaved(M.db, M.year).forEach(r => { saved[r.id] = r; });
    const def = {}; C.SR_AWARDS.forEach((a, i) => { def[a.id] = i + 1; });
    const now = App.now().slice(0, 16);
    if (t.rows.some(r => r.own && r.on && !String(r.title).trim())) { UI.toast('Name your own award first (or untick it).', 'err'); return; }
    const n = Store.commit('Awards saved', tx => {
      t.rows.forEach((r, i) => {
        if (r.own && !String(r.title).trim()) { if (saved[r.id]) tx.del(C.SR_TAB, M.year + '|' + r.id); return; }
        const was = saved[r.id], winners = r.hidden ? [] : r.winners, on = !!r.on && !r.hidden;
        const same = !was && !on && (r.own ? false : String(r.title).trim() === r.base) && def[r.id] === i + 1 && winners.join('|') === r.suggested.join('|');
        if (same) return;  // a suggestion you left alone stays a suggestion: no row
        tx.put(C.SR_TAB, C.seasonAwardRow({ year: M.year, id: r.id, title: String(r.title).trim() || r.base, winners, line: r.line, order: i + 1, confirmedAt: on ? (was && was.confirmedAt) || now : '' }));
      });
      Object.keys(saved).forEach(id => { if (!t.rows.some(r => r.id === id)) tx.del(C.SR_TAB, M.year + '|' + id); });
    });
    delete App.tmp.srAw; UI.closeModal();
    UI.toast(n ? 'Awards saved: ' + C.plural(t.rows.filter(r => r.on && !r.hidden).length, 'award') + ' in the show.' : 'Nothing changed.');
    UI.render();
  }
};
Views['x-season'] = { render: () => SR.render(), after: () => SR.after() };
Object.assign(Act, {
  srAwardsOpen(el) { SR.openAwards(el && el.dataset ? el.dataset.v || '' : ''); },
  srConfirm(el) {
    const { M, aw } = SR.data(), a = aw.find(x => x.id === el.dataset.v); if (!a || !a.winners.length) return;
    Store.commit('Award confirmed', tx => tx.put(C.SR_TAB, C.seasonAwardRow({ year: M.year, id: a.id, title: a.title, winners: a.winners, line: a.line, order: a.order, confirmedAt: App.now().slice(0, 16) })));
    UI.toast(a.title + ' confirmed for the show: ' + a.names.join(' & ') + '.');
  },
  /** A card turns over in place (a redraw would skip the turn); the tick hides while it shows the back. */
  srFlip(el) {
    const k = el.dataset.v, was = App.tmp.srFlip || ''; App.tmp.srFlip = was === k ? '' : k;
    document.querySelectorAll('[data-sr-card]').forEach(w => { const on = w.dataset.srCard === App.tmp.srFlip, b = w.querySelector('.sr-card');
      w.classList.toggle('flipped', on); if (b) { b.classList.toggle('flip', on); b.setAttribute('aria-pressed', String(on)); } });
  },
  srInShow(el, ev) {
    if (!ev || typeof ev !== 'object') return;
    const M = App.M, k = el.dataset.v, key = C.SR_KEY + M.year, cur = C.seasonSetting(M.settings, M.year), on = el.checked;
    const out = cur.out.filter(x => x !== k).concat(on ? [] : [k]), v = C.seasonSettingValue({ out, lines: cur.lines });
    Store.commit(on ? 'Back in the show' : 'Left out of the show', tx => tx.get('Settings', key) ? tx.patch('Settings', key, { Value: v }) :
      tx.put('Settings', { Setting: key, Value: v, Notes: 'Season in review (Extras): who is left out of the show and your own words. Written by the app.' }));
  },
  srAwIn(el) { const r = App.tmp.srAw && App.tmp.srAw.rows[+el.dataset.i]; if (!r) return; r.on = el.checked; if (r.on && !r.winners.length && r.suggested.length) r.winners = r.suggested.slice(); SR.drawAwards(); },
  srAwWinOff(el) { const t = App.tmp.srAw, r = t && t.rows[+el.dataset.i]; if (!r) return; r.winners = r.winners.filter(k => k !== el.dataset.v); t.focus = r.id; SR.drawAwards(); },
  srAwMove(el) { const t = App.tmp.srAw; if (!t) return; const i = +el.dataset.i, j = i + (+el.dataset.v); if (j < 0 || j >= t.rows.length) return; const x = t.rows[i]; t.rows[i] = t.rows[j]; t.rows[j] = x; SR.drawAwards(); },
  srAwAdd() { const t = App.tmp.srAw; if (!t) return; const id = C.seasonOwnId(t.rows); t.rows.push({ id, own: true, on: true, title: '', base: '', winners: [], line: '', hidden: false, why: '', rule: 'Your own award', stat: '', unit: null, runners: [], suggested: [], fresh: true }); t.focus = id; SR.drawAwards(); },
  srAwDrop(el) { const t = App.tmp.srAw; if (!t) return; t.rows.splice(+el.dataset.i, 1); SR.drawAwards(); },
  srAwCancel() { delete App.tmp.srAw; UI.closeModal(); },
  srAwSave() { SR.saveAwards(); },
  srLaunch() { SR.launch(); },
  srWords() { SR.openWords(); },
  srWordsCancel() { UI.closeModal(); },
  srWordsSave() { SR.saveWords(); },
  srSound() { SR.soundToggle(); },
  srPolish() { SR.polish(); },
  srUse(el) { SR.useLine(el.dataset.v); },
  srUseAll() { document.querySelectorAll('#overlay [data-srw-ai]:not([hidden])').forEach(d => { if (d.querySelector('[data-act="srUse"]')) SR.useLine(d.dataset.srwAi); }); }
});
/* ---------- R-22 part 3b (3479): Polish the words with Claude, in Edit the words…. The lines as they stand (yours, or the app's) go to
 * the server, which takes every student's name out before and after; Claude's line shows under each box with Use; Use all; nothing is
 * saved until Save the words. A slide Claude has nothing better for keeps no suggestion. */
Object.assign(SR, {
  async polish() {
    const ov = document.getElementById('overlay'), b = ov && ov.querySelector('[data-fid="srw-polish"]'); if (!b || b.disabled) return;
    const lines = Array.prototype.map.call(ov.querySelectorAll('[data-srw]'), el => ({ id: el.dataset.srw, line: el.value.trim() || el.dataset.srwApp || '' })).filter(x => x.line);
    if (!lines.length) { UI.toast('There are no lines to polish yet.', 'err'); return; }
    b.disabled = true; const was = b.textContent; b.textContent = 'Asking Claude…';
    let r = null, err = ''; try { r = await Api.aiSeasonLines({ lines }); } catch (e) { err = e.message || String(e); }
    if (!b.isConnected) return;  // the window was closed meanwhile: nothing to show
    b.disabled = false; b.textContent = was;
    if (err || !r) { UI.toast(err || 'Claude didn’t answer.', 'err'); return; }
    let n = 0;
    ov.querySelectorAll('[data-srw-ai]').forEach(d => {
      const t = r.lines && r.lines[d.dataset.srwAi]; delete d.dataset.used; if (!t) { d.hidden = true; d.innerHTML = ''; return; }
      n++; d.hidden = false;
      d.innerHTML = '<span class="sw-k">Claude:</span> <span class="sw-t" data-srw-t>' + esc(t) + '</span> <button class="btn sm" data-act="srUse" data-v="' + esc(d.dataset.srwAi) + '" data-fid="srw-use-' + esc(d.dataset.srwAi) + '">Use</button>';
    });
    const all = ov.querySelector('[data-fid="srw-useall"]'); if (all) all.hidden = n < 2;
    // 5-second test: the result says itself in the window (a toast at the corner was missed)
    const msg = ov.querySelector('[data-srw-msg]');
    if (msg) { msg.hidden = false; msg.textContent = n ? 'Claude suggested ' + C.plural(n, 'line') + ' (under the boxes). Use copies one into your box; Save the words keeps them.' + (r.note ? ' ' + r.note : '') : 'Claude had nothing better to offer. Your lines stay as they are.'; }
  },
  useLine(id) {
    const ov = document.getElementById('overlay'); if (!ov) return;
    const q = window.CSS && CSS.escape ? CSS.escape(id) : id, d = ov.querySelector('[data-srw-ai="' + q + '"]'), box = ov.querySelector('[data-srw="' + q + '"]');
    const t = d && d.querySelector('[data-srw-t]'); if (!t || !box) return;
    box.value = t.textContent.slice(0, 300); d.innerHTML = '<span class="sw-k">✓ In your box.</span> Save the words to keep it.'; d.dataset.used = '1';  // 5-second test: Use shows what it did
    const all = ov.querySelector('[data-fid="srw-useall"]'); if (all && !ov.querySelector('[data-srw-ai]:not([hidden]) [data-act="srUse"]')) all.hidden = true;
  }
});
/* ---------- R-22 part 3a (3481, 3482): the sound and the WebGL shine.
 * Sound: off at first; the switch (Sound: off / on on the dashboard and in the show's bar, S in the show) is remembered on this computer.
 * With it on, the show plays the march from core's notes (C.seasonMarch) with the browser's synthesizer, round and round under the show,
 * swelling on each award's winner; it stops when the show ends. Nothing is downloaded or recorded.
 * Shine: with Effects full, a WebGL layer sweeps a light across the show and glints on its gold; no WebGL (or lighter, off,
 * a slow computer) → the gold's own CSS shine is all there is. */
Object.assign(SR, {
  SOUND_KEY: 'pr.srSound',
  soundOn() { if (this._soundNoStore) return !!this._soundMem; try { return localStorage.getItem(this.SOUND_KEY) === 'on'; } catch (e) { return !!this._soundMem; } },
  soundLabel() { return 'Sound: ' + (this.soundOn() ? 'on' : 'off'); },
  soundToggle() {
    const on = !this.soundOn();
    this._soundMem = on;
    try { localStorage.setItem(this.SOUND_KEY, on ? 'on' : 'off'); } catch (e) { this._soundNoStore = true; /* bug-check: the browser refused storage: this visit only */ }
    document.querySelectorAll('[data-fid="sr-sound"], [data-srs-do="sound"]').forEach(b => { b.textContent = this.soundLabel(); b.setAttribute('aria-pressed', String(this.soundOn())); });
    if (this.sh) { if (this.soundOn()) { if (!this.play()) return; } else this.hush(); this.say(this.soundOn() ? 'Sound on: the march plays under the show. S turns it off.' : 'Sound off.'); }
    else if (window.UI && UI.toast) UI.toast(on ? 'Sound on for the show on this computer. It plays when you launch the presentation.' : 'Sound off for the show on this computer.');
  },
  /** The march, round and round: every note scheduled ahead on the audio clock; a timer queues the next time round. */
  play() {
    if (this.au) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { this.say('This browser can’t play sound.'); return false; }
    let ctx; try { ctx = new AC(); } catch (e) { this.say('This browser can’t play sound.'); return false; }
    const out = ctx.createGain(), tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 2400; out.gain.value = 0.0001; out.connect(tone); tone.connect(ctx.destination);
    out.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 1.2);
    const m = C.seasonMarch(), au = this.au = { ctx, out, m, timer: 0, oscs: [] };
    if (ctx.resume) { try { ctx.resume(); } catch (e) { /* plays once the browser allows it */ } }
    const voice = (n, t0) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = t0 + n.t, d = Math.max(0.08, n.d * 0.92), pk = n.part === 'bass' ? 0.5 : 0.42;
      o.type = n.part === 'bass' ? 'sine' : 'triangle'; o.frequency.value = n.hz;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(pk, at + 0.04); g.gain.exponentialRampToValueAtTime(pk * 0.6, at + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + d + 0.05);
      au.oscs.push(o); o.onended = () => { const j = au.oscs.indexOf(o); if (j >= 0) au.oscs.splice(j, 1); };
    };
    const round = t0 => {
      if (this.au !== au) return;
      au.m.notes.forEach(n => voice(n, t0));
      au.timer = setTimeout(() => round(t0 + au.m.length), Math.max(0, (t0 + au.m.length - ctx.currentTime - 1.5) * 1000));
    };
    round(ctx.currentTime + 0.15);
    return true;
  },
  /** On an award's winner (3482): the march swells, then settles. */
  swell() {
    const au = this.au; if (!au) return;
    const g = au.out.gain, t = au.ctx.currentTime;
    try { g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(0.32, t + 0.6); g.linearRampToValueAtTime(0.16, t + 3.6); } catch (e) { /* keeps its level */ }
  },
  hush() {
    const au = this.au; if (!au) return; this.au = null; clearTimeout(au.timer);
    try { const t = au.ctx.currentTime; au.out.gain.cancelScheduledValues(t); au.out.gain.setValueAtTime(Math.max(0.0001, au.out.gain.value), t); au.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); } catch (e) { /* closes anyway */ }
    setTimeout(() => { au.oscs.slice().forEach(o => { try { o.stop(); } catch (e) { /* already stopped */ } }); try { au.ctx.close(); } catch (e) { /* gone */ } }, 450);
  },
  /** The shine layer: WebGL when the browser gives it, Effects are full; else nothing (the CSS shine stays). */
  glOn(L) {
    const sh = this.sh; if (!sh || sh.L !== L || sh.fx !== 'full' || L.querySelector('.srs-gl')) return;
    const cv = document.createElement('canvas'); cv.className = 'srs-gl'; cv.setAttribute('aria-hidden', 'true');
    let gl = null; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }) || cv.getContext('experimental-webgl'); } catch (e) { gl = null; }
    L.dataset.srsShine = gl ? 'webgl' : 'css'; if (!gl) return;
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    // a slow diagonal sweep of warm light, and glints that twinkle where the light passes; drawn added to the show (screen blend)
    const fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec2 r;uniform float t;' +
      'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}' +
      'void main(){vec2 u=gl_FragCoord.xy/r;float s=fract(t*.06);float x=u.x+u.y*.55-(s*2.6-.6);' +
      'float band=exp(-x*x*70.)*.16+exp(-x*x*6.)*.025;vec2 g=floor(gl_FragCoord.xy/34.);float k=h(g);vec2 f=fract(gl_FragCoord.xy/34.)-.5;' +
      'float tw=pow(max(0.,sin(t*2.2+k*40.)),24.)*step(.95,k)*(.3+exp(-x*x*6.));' +
      'float sp=exp(-dot(f,f)*260.)+.6*(exp(-abs(f.x)*60.)*exp(-abs(f.y)*9.)+exp(-abs(f.y)*60.)*exp(-abs(f.x)*9.));' +
      'vec3 c=vec3(1.,.82,.42)*band+vec3(1.,.95,.78)*tw*sp;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}';
    const sh2 = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const v = sh2(gl.VERTEX_SHADER, vs), f = sh2(gl.FRAGMENT_SHADER, fs), pr = v && f && gl.createProgram();
    if (!pr) { L.dataset.srsShine = 'css'; return; }
    gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { L.dataset.srsShine = 'css'; return; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
    L.appendChild(cv);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1), t0 = performance.now(), MAXPX = 1.2e6;  // bug-check: a soft light needs few pixels: at most 1.2 million, stretched (a 4K projector would be 8 million)
    const frame = now => {
      if (!cv.isConnected || !this.sh || this.sh.L !== L) return;
      if (!document.hidden) {
        const k = Math.min(dpr, Math.sqrt(MAXPX / Math.max(1, L.clientWidth * L.clientHeight))), w = Math.round(L.clientWidth * k), hh = Math.round(L.clientHeight * k);
        if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); }
        gl.uniform2f(ur, w, hh); gl.uniform1f(ut, ((now - t0) / 1000) % 500);  /* 500 s: whole sweeps, so the light never jumps; a small number keeps the shader exact */ gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  glOff(L) {
    const c = L && L.querySelector('.srs-gl');
    if (c) { try { const g = c.getContext('webgl') || c.getContext('experimental-webgl'), x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { /* the browser frees it later */ } c.remove(); }  // bug-check: give the context back at once
    if (L) L.dataset.srsShine = 'css';
  }
});
/* Part 3a hooks into part 2's show: the Sound switch in the bar and S; the march starts and stops with the show; the shine follows Effects. */
(function () {
  const open = SR.open, end = SR.end, setFx = SR.setFx, show = SR.show, key = SR.key, click = SR.click, render = SR.render;
  SR.open = function (slides, M, opener) {
    open.call(this, slides, M, opener);
    const L = this.sh && this.sh.L; if (!L) return;
    const fxb = L.querySelector('[data-srs-do="fx"]');
    if (fxb) fxb.insertAdjacentHTML('afterend', '<button class="srs-btn" data-srs-do="sound" data-fid="srs-sound" aria-pressed="' + this.soundOn() + '" title="The march, on this computer (S)">' + esc(this.soundLabel()) + '</button>');
    const keys = L.querySelector('.srs-keys'); if (keys) keys.textContent = '→ next · ← back · S sound · F full screen · Esc back to the dashboard';
    L.dataset.srsShine = 'css'; this.glOn(L);
    if (this.soundOn()) this.play();
  };
  SR.end = function () { this.hush(); if (this.sh) this.glOff(this.sh.L); return end.apply(this, arguments); };
  SR.setFx = function (fx, keep) { setFx.call(this, fx, keep); const sh = this.sh; if (!sh) return; if (sh.fx === 'full') this.glOn(sh.L); else this.glOff(sh.L); };
  SR.show = function (first, back) {
    show.call(this, first, back);
    const sh = this.sh; if (!sh) return; const st = sh.steps[sh.i], s = sh.slides[st.slide];
    if (!back && s && s.kind === 'award' && st.step === 1) this.swell();
  };
  SR.key = function (e) {
    if (this.sh && (e.key === 's' || e.key === 'S') && !(e.ctrlKey || e.metaKey || e.altKey)) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); this.soundToggle(); return; }
    return key.call(this, e);
  };
  SR.click = function (e) {
    const b = e.target.closest && e.target.closest('[data-srs-do="sound"]');
    if (b) { this.soundToggle(); return; }
    return click.call(this, e);
  };
  SR.render = function () {
    return render.call(this).replace('<button class="sr-btn sr-main" data-act="srLaunch"', '<button class="sr-btn" data-act="srSound" data-fid="sr-sound" aria-pressed="' + this.soundOn() + '" title="The march under the show, on this computer">' + esc(this.soundLabel()) + '</button><button class="sr-btn sr-main" data-act="srLaunch"');
  };
})();
['srConfirm', 'srInShow', 'srAwSave', 'srWordsSave'].forEach(a => EDIT_ACTS.add(a));  // a closed school year: these say so instead of changing anything
