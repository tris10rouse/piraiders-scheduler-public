/* Show me and Walk me through (R-46 with R-137, row 25 part 4; his Nov 23 answer: every call of the proposal at its lean, 3959, 3963, 3964).
 * Show me: a tour of 3 to 6 steps inside a weekly screen's Help panel. Each step lights one part of the screen (the rest dimmed) with a
 * card beside it: Step 2 of 5, what the part is, Back, Next and End the tour. Only the weekly screens have one (3963).
 * Walk me through: on Settings › General › Setup guide, it steps through only the things not set, one at a time: each step opens the
 * place that thing is set, with a card docked at the bottom right (Back, Skip for now, Next). The card never changes a setting: what
 * you change on the page saves like any other edit, through the save chip.
 * The words are written ahead, never by AI, and name no student (AGENTS.md, hard rule 3). Motion (DESIGN.md › 9): the card fades in
 * when a tour starts by a click (--dur-2), and nothing moves between steps (he is reading); by a key it is there at once. */
'use strict';

/* One tour per weekly screen, keyed by its tab id: [where, title, words]. `where` is a CSS selector (the first one shown counts) or
 * { h: 'heading' } for the section whose heading starts with those words. A step whose part isn't on screen right now (a list that is
 * empty, a note that isn't owed) is left out of that tour. The browser suite fails if a step's part is missing on the preview's data. */
const TOUR_STEPS = {
  home: [
    ['#main .need-h', 'Needs you', 'Everything that waits on you, from every workspace, overdue and problems first. The count says how many.'],
    ['#main .need-b .need-row', 'Start at the top', 'The first row is the most urgent. Its button opens the exact place to fix it; the … beside a row holds its other choices, such as Skip. A row ticks itself when the work is done.'],
    ['#main [data-act="todoAddOpen"]', 'Add a task', 'A task of your own goes in the same list, beside the ones the app adds.'],
    ['#main section.col-main', 'Next up', 'The crew shifts coming up and how full each crew is. Click one to open it on Crews › Schedule.'],
    ['#main [data-act="layArrange"]', 'Arrange', 'Move or hide the sections of this screen. Sections that warn you can’t be hidden.']
  ],
  schedule: [
    ['#main .month-step', 'The month', 'The month you are building. Tell people and Availability follow the same month.'],
    ['#main .sched-grid', 'The grid', 'One column per shift, one row per role. A dashed name is a suggestion from Auto-fill that isn’t kept yet. Click a cell or a shift’s heading to open that shift beside the grid.'],
    ['#main .sched-side', 'The shift', 'The shift you opened: its roles, who is available and who could fill an open role. Click a name, then a role, or drag a name onto a cell.'],
    ['#main [data-fid="sched-pool"]', 'Students', 'The students you can place. Click a name, then an empty position.'],
    ['#main [data-fid="sched-autofill"]', 'Auto-fill month', 'The blue button: a suggested crew for every open role this month. Accept all takes the suggestions; they are kept once they’re saved to the Sheet.'],
    ['#main [data-act="autoOptions"]', 'Tune Auto-fill', 'How much Auto-fill weighs skills, balance of hours and the rest.']
  ],
  events: [
    ['#tabs .tabs-in', 'Grid, List, Calendar, Attendance', 'Four ways to see the same events. Grid is a table you change in place, List opens one event’s page, Calendar shows the month and Attendance shows each shift’s marks.'],
    ['#main .eg-bar .range-seg', 'Which events', 'Upcoming, one month or the whole year. Events opens on Upcoming.'],
    ['#main .eg-tbl', 'Change in place', 'Click a cell and type: Enter keeps it, Esc puts it back. Tick rows to change several at once.'],
    ['#main .eg-tools', 'A whole season at once', 'Paste a schedule… or Import events… adds a season’s events; you check the rows before anything is added.'],
    ['#main [data-act="newEvent"]', 'New event', 'The blue button adds one event by hand.']
  ],
  tell: [
    ['#main .tell-steps > .tell-step:nth-child(1)', '1 Post the schedule', 'Copy for ParentSquare copies the post as the preview shows it. Paste it into ParentSquare, then press I posted it: the app records it only when you say it went.'],
    ['#main .tell-steps > .tell-step:nth-child(2)', '2 Email students their shifts', 'One email per student with only their own shifts, to their school email. You see counts, never addresses.'],
    ['#main .tell-steps > .tell-step:nth-child(3)', '3 Changes since posting', 'After you post, every change to a crew shows here: tell the students who were added or taken off.'],
    ['#main .tell-doc', 'The preview', 'Exactly what you copy for ParentSquare, one card per shift. Edit the words… changes the sentences around the cards.'],
    ['#main .tell-steps > .tell-step.now', 'NEXT', 'The step marked NEXT holds the blue button: that is what to do now.']
  ],
  files: [
    ['#main .files .ds-head .seg', 'Two files', 'BoxCast import makes the CSV for BoxCast’s Bulk Import; Calendar file makes an .ics of the shifts for Outlook or Google Calendar.'],
    ['#main .files .range-seg', 'Range', 'Which broadcasts go in the file: the month, this semester or the rest of the season.'],
    ['#main .files table.tbl', 'Tick the broadcasts', 'One row per broadcast. Tick the ones to put in the file; Check says what is missing, such as a logo or a description.'],
    ['#main .files .ds-head .btn.primary', 'Download', 'The blue button makes the file with the ticked broadcasts.'],
    ['#main [data-act="bxRecord"]', 'After you upload', 'Mark selected as already in BoxCast, so they aren’t offered again.']
  ],
  'h-interviews': [
    ['#main .h-book-steps > .tell-step:nth-child(1)', '1 Add slots', 'Times you can interview, at either school’s room. Add slots… adds them by day and period.'],
    ['#main .h-book-steps > .tell-step:nth-child(2)', '2 Sign-up form', 'Refresh times puts the open slots on the sign-up form. Copy link copies the form’s link.'],
    ['#main .h-book-steps > .tell-step:nth-child(3)', '3 Invite', 'Invite the next… emails the next applicants in the queue the sign-up link. The step marked NEXT holds the blue button.'],
    ['#main .h-book .ds-head .seg', 'Week, List, Past, All', 'How the slots show. The week grid is colour-coded, with the key above it.'],
    ['#main [data-act="hCalendar"]', 'Update invites', 'After you change a time or room, save, then press it: it sends or updates the Outlook invites. The amber note says when invites are owed.']
  ],
  'i-signups': [
    [{ h: 'To place' }, 'To place', 'Drop-offs the app couldn’t match to a game for sure. Place puts one on its likely game; Place on… lets you pick the game.'],
    [{ h: 'Substitutes to confirm' }, 'Substitutes to confirm', 'A student asked someone else to film their game. It stays with the first student until you press Confirm.'],
    [{ h: 'Coming up' }, 'Coming up', 'Offered games in the next 21 days, who signed up and each game’s five steps, from Signed up to the Completion Report.'],
    ['#main .page-head .findbar', 'Find a student or game', 'Narrows the lists to a name or a game.']
  ]
};

const TOUR = {
  on: null,  // { key, steps: [[where, title, words]], i }
  shown(x) { return !!x && !!(x.offsetWidth || x.offsetHeight || x.getClientRects().length) && x.getBoundingClientRect().width > 0; },
  /** The element a step points at, or null when it isn't on screen. */
  find(w) {
    if (typeof w === 'string') return Array.prototype.find.call(document.querySelectorAll(w), x => this.shown(x)) || null;
    const h = Array.prototype.find.call(document.querySelectorAll('#main h2, #main h3'), x => this.shown(x) && (x.textContent || '').replace(/\s+/g, ' ').trim().indexOf(w.h) === 0);
    return h ? (h.closest('section, .panel') || h) : null;
  },
  /** This screen's steps whose part is on screen now. */
  steps(k) { return (TOUR_STEPS[k] || []).filter(s => !!this.find(s[0])); },
  has(k) { return this.steps(k).length >= 2; },
  /** Show me in the Help panel (byKey: there at once). Help closes so the screen is in full view; End the tour gives the cursor back to ? Help. */
  start(k, byKey) {
    const steps = this.steps(k); if (steps.length < 2) return;
    if (typeof HELP !== 'undefined' && HELP.open) HELP.hide(true, false);
    this.end(true);
    this.on = { key: k, steps, i: 0 };
    const L = document.createElement('div'); L.id = 'tourLayer'; L.className = 'tour-layer';
    L.innerHTML = '<div class="tour-veil" data-act="tourVeil"></div><div class="tour-hole" aria-hidden="true"></div>' +
      '<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourT" aria-describedby="tourD"></div>';
    document.body.appendChild(L);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('resize', this.onMove); window.addEventListener('scroll', this.onMove, true);
    this.show(0, true);
    if (!byKey) this.fade(L.querySelector('.tour-card'));
  },
  /** The card fades in from where it sits (opacity and a slight scale, never from nothing). */
  fade(c) {
    if (!c || !c.animate) return;
    const ms = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--dur-2'), 10) || 180;
    const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim() || 'cubic-bezier(.23, 1, .32, 1)';
    c.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }], { duration: ms, easing: ease });
  },
  show(i, first) {
    const o = this.on; if (!o) return;
    o.i = Math.max(0, Math.min(o.steps.length - 1, i));
    const [, title, words] = o.steps[o.i], n = o.steps.length, last = o.i === n - 1;
    const c = document.querySelector('#tourLayer .tour-card'); if (!c) return;
    c.innerHTML = '<p class="tour-n">Show me · Step ' + (o.i + 1) + ' of ' + n + '</p><h2 class="tour-t" id="tourT">' + esc(title) + '</h2><p class="tour-d" id="tourD">' + esc(words) + '</p>' +
      '<div class="tour-f"><button class="btn sm ghost" data-act="tourEnd">End the tour</button><span class="grow"></span>' +
      (o.i > 0 ? '<button class="btn sm" data-act="tourBack">Back</button>' : '') +
      '<button class="btn sm primary" data-act="tourNext">' + (last ? 'Done' : 'Next') + '</button></div>';
    this.place(true);
    const b = c.querySelector('[data-act="tourNext"]'); if (b) b.focus({ preventScroll: true });
    if (first) c.dataset.key = o.key;
  },
  /** Lights the step's part and puts the card where it doesn't cover it: under it, else beside it, else at the bottom of the window
   * (on a phone, docked at the bottom). scroll: bring the part into the space the card leaves, under the dark bar at the top. */
  place(scroll) {
    const o = this.on, L = document.getElementById('tourLayer'); if (!o || !L) return;
    const el = this.find(o.steps[o.i][0]), hole = L.querySelector('.tour-hole'), c = L.querySelector('.tour-card');
    const vw = window.innerWidth, vh = window.innerHeight, G = 16;
    const head = Math.max(0, ...['.mast', '#tabs'].map(s => { const e = document.querySelector(s); return e && getComputedStyle(e).position !== 'static' ? e.getBoundingClientRect().bottom : 0; }));
    // Bug-check: the card never covers the part it lights. The layout is picked first: 'below' (the part, then the card under it, when
    // both fit the window), 'side' (a tall part with room beside it) or 'bottom' (the card at the window's bottom, always on a phone);
    // the part scrolls into the space the card leaves, and with 'bottom' the lit area stops above the card.
    const dock = vw < 600, P = 6, GAP = 12;
    c.classList.toggle('dock', dock); if (dock) { c.style.left = c.style.top = ''; }
    const w = c.offsetWidth, h = c.offsetHeight;
    if (!el) { hole.style.display = 'none'; if (!dock) { c.style.left = Math.round((vw - w) / 2) + 'px'; c.style.top = Math.round(vh - h - G) + 'px'; } return; }
    const inTabs = !!(el.closest && el.closest('#tabs')), top0 = inTabs ? 0 : head + G, room = vh - top0 - G;
    let r = el.getBoundingClientRect();
    const side = () => vw - (r.right + P) >= w + 2 * G ? r.right + P + GAP : r.left - P >= w + 2 * G ? r.left - P - GAP - w : null;
    let mode = dock ? 'bottom' : r.height + 2 * P + GAP + h <= room ? 'below' : side() !== null ? 'side' : 'bottom';
    const cardTop = () => mode === 'bottom' ? (dock ? c.getBoundingClientRect().top : vh - h - G) : vh;
    if (scroll && !inTabs) {
      const tall = r.height + 2 * P, avail = mode === 'bottom' ? cardTop() - GAP - top0 : room;
      const want = mode === 'below' ? top0 + P + (room - (tall + GAP + h)) / 2 : tall <= avail ? top0 + P + (avail - tall) / 2 : top0 + P;
      if (Math.abs(r.top - want) > 1) { window.scrollBy(0, r.top - want); r = el.getBoundingClientRect(); }
    }
    const t = Math.max(r.top - P, inTabs ? 0 : head), l = Math.max(r.left - P, 0), rt = Math.min(r.right + P, vw);
    let b = Math.min(r.bottom + P, vh);
    let x = Math.min(Math.max(l, G), vw - w - G), y = 0;
    if (mode === 'below') {
      // The page may not scroll far enough (its end): under the part, else over it, else beside it, else at the bottom.
      if (b + GAP + h <= vh - G) y = b + GAP; else if (t - GAP - h >= head + G) y = t - GAP - h;
      else if (side() !== null) mode = 'side'; else mode = 'bottom';
    }
    if (mode === 'side') { x = side(); y = Math.min(Math.max(r.top, head + 8), vh - h - G); }
    if (mode === 'bottom') { b = Math.min(b, cardTop() - P); y = vh - h - G; }
    hole.style.display = ''; hole.style.top = t + 'px'; hole.style.left = l + 'px'; hole.style.width = Math.max(0, rt - l) + 'px'; hole.style.height = Math.max(0, b - t) + 'px';
    if (!dock) { c.style.left = Math.round(x) + 'px'; c.style.top = Math.round(Math.max(head + 8, y)) + 'px'; }
  },
  next() { const o = this.on; if (!o) return; if (o.i >= o.steps.length - 1) this.end(); else this.show(o.i + 1); },
  back() { const o = this.on; if (o && o.i > 0) this.show(o.i - 1); },
  /** quiet: no focus moves (another tour starts, or the screen changed under it). */
  end(quiet) {
    const L = document.getElementById('tourLayer'), was = this.on; this.on = null;
    window.removeEventListener('keydown', this.onKey, true); window.removeEventListener('resize', this.onMove); window.removeEventListener('scroll', this.onMove, true);
    if (L) L.remove();
    if (was && !quiet) { const b = document.querySelector('#main .help-btn'); if (b) b.focus({ preventScroll: true }); }
  },
  /** The tour has the keys while it is on: Esc ends it, ← and → step, Tab stays in its card, Enter and Space press the button you're on;
   * nothing else reaches the page. */
  onKey(e) {
    const o = TOUR.on; if (!o) return;
    const c = document.querySelector('#tourLayer .tour-card');
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); TOUR.end(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'ArrowRight') TOUR.next(); else TOUR.back(); return; }
    if (e.key === 'Tab' && c) {
      const b = Array.prototype.slice.call(c.querySelectorAll('button')); e.preventDefault(); e.stopImmediatePropagation();
      if (!b.length) return; const k = b.indexOf(document.activeElement);
      b[(k < 0 ? 0 : k + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); return;
    }
    e.stopImmediatePropagation();
    if ((e.key === 'Enter' || e.key === ' ') && c && c.contains(document.activeElement)) return;  // the button's own press
    if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) e.preventDefault();
  },
  onMove() { if (TOUR.on) TOUR.place(false); },
  /** After every redraw: a tour follows its part (a redraw replaces it); a different screen ends it. */
  after() {
    const o = this.on; if (!o) return;
    if (typeof HELP === 'undefined' || HELP.key() !== o.key) { this.end(true); return; }
    this.place(false);
  }
};

/* Walk me through: the Setup guide's things not set when it starts, in its order. Back and Next go through the same list, so a thing you
 * set on the way stays in it (its card then says Set). */
const WALK = {
  on: null,  // { ids, i }
  rows() { return C.setupGuide(App.M).rows; },
  start() {
    const g = C.setupGuide(App.M); if (!g.todo.length) return;
    this.on = { ids: g.todo.map(r => r.id), i: 0, year: App.M.year }; this.go(0);
  },
  row(id) { return this.rows().find(r => r.id === id) || null; },
  go(i) {
    const o = this.on; if (!o) return;
    o.i = Math.max(0, Math.min(o.ids.length - 1, i));
    const r = this.row(o.ids[o.i]); if (!r) { this.end(); return; }
    Act.sgGo({ dataset: { go: r.go } });
    this.draw(true);
  },
  card() {
    let c = document.getElementById('walkCard');
    if (!c) { c = document.createElement('section'); c.id = 'walkCard'; c.className = 'walk-card'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Walk me through'); document.body.appendChild(c);
      // bug-check (DESIGN.md › Keyboard, Esc closes): Esc with the cursor on the card stops the walk; elsewhere Esc stays the page's.
      c.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); WALK.end(); } }); }
    return c;
  },
  /** The card: Set up the app · step 2 of 4, a bar, the thing's name, Set or what is missing, then Back, Skip for now (while it isn't
   * set) or Next (once it is), and × to stop. focus: the cursor goes to its first button (a step by a click or key on the card). */
  draw(focus) {
    const o = this.on; if (!o) return;
    const n = o.ids.length, r = this.row(o.ids[o.i]); if (!r) { this.end(); return; }
    const done = r.state !== 'todo', last = o.i === n - 1, nx = last ? null : this.row(o.ids[o.i + 1]);
    const st = r.state === 'set' || r.state === 'own' ? '<span class="ok-t">' + icon('check', 'ico-sm') + 'Set</span>' : r.state === 'notused' ? '<span class="muted">Not used</span>' : '<span class="warn-t">' + esc(r.word) + '</span>';
    const go = last ? 'Done' : 'Next: ' + esc(nx ? nx.label : '');
    const c = this.card();
    c.innerHTML = '<div class="walk-bar" role="progressbar" aria-label="Walk me through" aria-valuemin="1" aria-valuemax="' + n + '" aria-valuenow="' + (o.i + 1) + '"><span style="width:' + Math.round((o.i + 1) / n * 100) + '%"></span></div>' +
      '<div class="walk-h"><p class="walk-n">Set up the app · step ' + (o.i + 1) + ' of ' + n + '</p><button class="icon-btn sm" data-act="walkEnd" aria-label="Stop walking through">' + icon('x') + '</button></div>' +
      '<h2 class="walk-t" data-walk="' + esc(r.id) + '">' + esc(r.label) + '</h2><p class="walk-s">' + st + ' · <span class="muted">' + esc(r.detail) + '</span></p>' +
      '<div class="walk-f">' + (o.i > 0 ? '<button class="btn sm" data-act="walkBack">Back</button>' : '') + '<span class="grow"></span>' +
      (done ? '<button class="btn sm primary" data-act="walkNext">' + go + '</button>' : '<button class="btn sm" data-act="walkNext" data-skip="1">' + (last ? 'Skip for now and finish' : 'Skip for now') + '</button>') + '</div>';
    document.documentElement.style.setProperty('--walk-h', c.offsetHeight + 'px');  // bug-check: toasts sit above the card
    if (focus) { const b = c.querySelector('[data-act="walkNext"]'); if (b) b.focus({ preventScroll: true }); }
  },
  next() { const o = this.on; if (!o) return; if (o.i >= o.ids.length - 1) { this.end(); UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'guide' } }); } else this.go(o.i + 1); },
  back() { const o = this.on; if (o && o.i > 0) this.go(o.i - 1); },
  end() { this.on = null; const c = document.getElementById('walkCard'); if (c) c.remove(); },
  /** After every redraw: the card says whether the thing is set now. A new school year ends the walk. */
  after() {
    if (!this.on) return;
    if (App.M.year !== this.on.year) { this.end(); return; }  // bug-check: another school year (a closed one is read only) ends the walk
    const c = document.getElementById('walkCard'), f = c && c.contains(document.activeElement); this.draw(f); }
};

Object.assign(Act, {
  /** Show me in the Help panel: this screen's tour. */
  tourStart(el, byKey) { TOUR.start(HELP.key(), byKey === true); },
  tourNext() { TOUR.next(); },
  tourBack() { TOUR.back(); },
  tourEnd() { TOUR.end(); },
  tourVeil() {},  // a click on the dimmed page does nothing: End the tour or Esc ends it
  /** Walk me through the N not set (Settings › General › Setup guide). */
  walkStart() { WALK.start(); },
  walkNext() { WALK.next(); },
  walkBack() { WALK.back(); },
  walkEnd() { WALK.end(); }
});
