/* PiRaiders 2.45.0 (R-62, decisions 1309–1324): Tune Auto-fill.
 * A panel beside the schedule (a bottom sheet on a phone) replaces the Auto-fill options pop-up. Ten sliders, 0–200% (your Change on
 * 1311: smooth, Default = 100% = Auto-fill as it was), re-run Auto-fill about 0.2 s after a slider stops; the dashed slots redraw and the
 * results strip shows each number's change from Default. A move changes only these runs until Save weights; closing asks Save or Discard.
 * The panel lives outside #main (UI.render never replaces a slider you are dragging): TUNE.place() after each render shows, hides or
 * redraws it. The rules are Core.WEIGHTS / weightsOf / weightsShownNow / autoResults; the run is Act._autoRun (view-schedule.js). */
const TUNE = {
  /** The five boxes that stay boxes (1318), with Balance by under Even hours' row. */
  BOXES: [['includeNoResponse', 'Include students with no response', 'Off: only students who said Available are suggested.'],
    ['respectSkills', 'Follow skill levels', 'Lead seats need Intermediate (or the learning seat or a low-stakes try-out), year 1s stay on cameras until they have worked every one, Shadows first waits, Unavailable is never used.'],
    ['workedHours', 'Count worked hours', 'Even hours, the target and Fairness count what was worked: Absent or Excused counts 0, Left early half until its time is in. Crew shifts only.'],
    ['learningSeat', 'Learning seat (games with two lead seats)', 'One lead seat can go to a student still learning it when the other has someone Intermediate or better, once they’ve shadowed it. Never on a Big game.'],
    ['evenOut', 'Even-out pass', 'After the fill, swaps or hands on suggestions when every rule still holds and hours get more even or crews mix more. Never moves a year 1’s first turn on a camera.']],
  st() { return App.tmp.tune || null; },
  same(a, b) { return C.weightsValue(a) === C.weightsValue(b); },
  tsSame(a, b) { return C.tsValue(a, App.M) === C.tsValue(b, App.M); },  // Q-003: Turn sharing
  dirty() { const t = this.st(); return !!t && (!this.same(t.w, t.saved) || !this.tsSame(t.ts, t.tsSaved)); },
  /** Sliders and Turn sharing both as they are by default (the strip then shows no changes). */
  isDflt() { const t = this.st(); return !!t && this.same(t.w, C.weightsDefault()) && this.tsSame(t.ts, C.tsDefault(App.M)); },
  /** The schedule toolbar's sliders button. */
  open() {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to run Auto-fill.', 'err'); return; }
    if (typeof HELP !== 'undefined' && HELP.open) HELP.hide(false, false);  // row 25 bug-check: one panel at the right at a time (Help hides Tune while open)
    const opening = !this.st() || !document.documentElement.classList.contains('tune-open');
    if (!this.st()) { const w = H.autoWeights(), ts = H.turnSharing(); App.tmp.tune = { w: clone(w), saved: clone(w), ts: clone(ts), tsSaved: clone(ts), ver: 1, drawn: 0, last: null, base: null, baseKey: '' }; }
    if (opening && UI.inputKind !== 'key') this.st().slideIn = true;  // R-142 part 2, part 2: opened by a click it slides in, once (place() spends it)
    UI.render(); setTimeout(() => { const f = $('#tune .tune-x'); if (f) f.focus(); }, 0);
  },
  hint(x) { return x.hint.split('{leads}').join(C.leadWords(App.M)); },  // the lead seats by name (Settings › Crews › Roles › Lead)
  pct(v) { return v === 0 ? 'Off' : v + '%'; },  // 2.93.0 (2372): 100% shows as 100%, so the only "default" words are the Reset buttons
  /** After each render: the panel shows on Schedule only (it keeps its sliders while you look elsewhere). */
  place() {
    const t = this.st(), on = !!t && App.ui.tab === 'schedule' && !App.readOnly();
    document.documentElement.classList.toggle('tune-open', on);
    let el = document.getElementById('tune');
    if (!on) { if (el) { el.hidden = true; el.classList.remove('tune-in'); } if (t) { t.mine = null; t.slideIn = false; } return; }  // R-142 part 2: shown again by a tab switch, it is just there  // 2.49.1: away from Schedule, a later change in Setup is followed
    if (!el) {
      el = document.createElement('aside'); el.id = 'tune'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Tune Auto-fill'); el.dataset.fid = 'tune';
      // the % beside a slider follows it at once; the run waits for the slider to stop (Act.tuneSlide, after the app's input timer)
      el.addEventListener('input', e => { const r = e.target; if (r && r.type === 'range' && (r.dataset.w || r.dataset.ts)) { const o = document.getElementById(r.dataset.w ? 'tv-' + r.dataset.w : 'tv-ts'); if (o) o.textContent = this.pct(Number(r.value)); } });
      el.addEventListener('toggle', e => { const t2 = this.st(); if (t2 && e.target && e.target.classList && e.target.classList.contains('tune-more')) t2.moreOpen = e.target.open; if (t2 && e.target && e.target.classList && e.target.classList.contains('ts-how')) t2.tsHow = e.target.open; }, true);
      document.body.appendChild(el);
    }
    if (t.slideIn) { el.classList.add('tune-in'); t.slideIn = false; }  // R-142 part 2, part 2: before it shows, so it starts off the edge
    el.hidden = false;
    const was = t.saved, now = H.autoWeights();  // bug-check: Undo or Settings › Crews › Auto-fill can change the saved weights under the panel
    if (was && !this.same(was, now) && this.same(t.w, was) && !(t.mine && this.same(was, t.mine))) { t.w = JSON.parse(JSON.stringify(now)); t.ver = (t.ver || 0) + 1; }  // 2.49.1: sliders you hadn't moved follow what was saved elsewhere; Undo of the panel's own Save keeps your moves (2.45.0)
    t.saved = now;
    const tsWas = t.tsSaved, tsNow = H.turnSharing();  // Q-003: the same for Turn sharing
    if (tsWas && !this.tsSame(tsWas, tsNow) && this.tsSame(t.ts, tsWas) && !(t.tsMine && this.tsSame(tsWas, t.tsMine))) { t.ts = clone(tsNow); t.ver = (t.ver || 0) + 1; }
    t.tsSaved = tsNow;
    const ctx = App.ui.schedView + '|' + App.ui.month + '|' + (App.ui.schedView === 'month' ? '' : App.ui.shiftKey);
    if (t.ctx && t.ctx !== ctx) { t.last = null; t.base = null; t.baseKey = ''; }  // another month or shift: the strip waits for its own run
    t.ctx = ctx;
    const shownKey = C.weightsShownNow(App.M).map(x => x.id).join(',') + '|' + (App.ui.schedView === 'month' ? 'm' : H.autoOpts().scope) + '|' + H.autoOpts().balanceBy + '|' + C.autoOptionsValue(H.autoOpts()) + '|' + C.weightsValue(t.saved) + '|' + C.tsValue(t.tsSaved, App.M) + '|' + C.tsRoles(App.M).map(r => r.key + ':' + r.short).join(',');  // 2.49.1: the boxes and saved sliders too; Q-003: Turn sharing and its roles
    if (t.drawn !== t.ver || t.shownKey !== shownKey) {
      const b0 = t.drawn ? el.querySelector('.tune-body') : null, top = b0 ? b0.scrollTop : 0, f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.fid : '';
      t.shownKey = shownKey; t.drawn = t.ver; el.innerHTML = this.html();
      const b1 = el.querySelector('.tune-body'); if (b1) b1.scrollTop = top;
      if (f) { const g = el.querySelector('[data-fid="' + H.css(f) + '"]'); if (g) g.focus(); }  // bug-check: Fill and Even hours by keep your place
    }
    else this.strip();
  },
  html() {
    const t = this.st(), o = H.autoOpts(), month = App.ui.schedView === 'month';
    const sliders = C.weightsShownNow(App.M).map(x => {
      const v = C.weightsOf({ 'Auto-fill Weights': JSON.stringify(t.w) })[x.id];
      return '<div class="tune-w" data-w="' + esc(x.id) + '"><div class="tune-r"><label class="tune-l" for="tw-' + esc(x.id) + '">' + esc(x.label) + '</label><output class="tune-v tnum" id="tv-' + esc(x.id) + '" for="tw-' + esc(x.id) + '">' + this.pct(v) + '</output></div>' +
        '<input type="range" min="0" max="' + C.WEIGHT_MAX + '" step="5" value="' + v + '" id="tw-' + esc(x.id) + '" data-fid="tw-' + esc(x.id) + '" data-input="tuneSlide" data-w="' + esc(x.id) + '" list="tune-ticks" aria-describedby="th-' + esc(x.id) + '">' +
        '<div class="tune-h" id="th-' + esc(x.id) + '">' + esc(this.hint(x)) + '</div>' +
        (x.id === 'evenHours' ? '<div class="tune-r tune-by" style="justify-content:flex-start;gap:8px;margin-top:4px"' + (v > 0 ? '' : ' hidden') + '><span class="muted" style="font-size:13px">Even hours by</span><div class="seg sm" role="group" aria-label="Even hours by"><button class="' + (o.balanceBy === 'month' ? '' : 'on') + '" data-act="autoBalanceBy" data-pref="tune" data-v="year" data-fid="tune-by-year">School year</button><button class="' + (o.balanceBy === 'month' ? 'on' : '') + '" data-act="autoBalanceBy" data-pref="tune" data-v="month" data-fid="tune-by-month">Month</button></div></div>' : '') + '</div>';
    }).join('');
    const boxes = this.BOXES.map(([k, l, d]) => '<label class="opt"><input type="checkbox" data-change="autoOpt" data-k="' + esc(k) + '"' + (o[k] ? ' checked' : '') + '><span><span class="opt-t">' + esc(l) + '</span><div class="opt-d">' + esc(d) + '</div></span></label>').join('');
    return '<div class="tune-hd"><div class="tune-t">Tune Auto-fill</div><button class="icon-btn tune-x" data-act="tuneClose" aria-label="Close Tune Auto-fill">' + icon('x') + '</button></div>' +
      '<div class="tune-scope">' + (month ? '<span class="muted" style="font-size:13px">Fills the whole month (Month view)</span>' :
        '<span style="font-weight:600;font-size:14px">Fill</span><div class="seg sm" role="group" aria-label="Scope"><button class="' + (o.scope === 'shift' ? 'on' : '') + '" data-act="autoScope" data-pref="tune" data-v="shift" data-fid="tune-scope-shift">This shift</button><button class="' + (o.scope === 'month' ? 'on' : '') + '" data-act="autoScope" data-pref="tune" data-v="month" data-fid="tune-scope-month">Whole month</button></div>') + '</div>' +
      '<div id="tune-strip" class="tune-strip" aria-live="polite">' + this.stripHtml() + '</div>' +
      '<div class="tune-body"><datalist id="tune-ticks"><option value="100"></option></datalist>' + sliders +
        this.tsHtml() +
        '<details class="tune-more" data-fid="tune-more"' + (t.moreOpen ? ' open' : '') + '><summary>More options</summary>' + boxes + '</details>' +
        '<p class="muted" style="font-size:13px;margin:12px 0 0">Rules are never sliders: Not available, overlaps, the daily cap, Doubles OK, Big game, Shadows first and Unavailable always hold.</p></div>' +
      '<div class="tune-ft"><button class="btn sm" data-act="tuneDefault"' + (this.isDflt() ? ' disabled' : '') + '>Reset to default</button><button class="btn sm" data-act="tuneRun">Run</button><span class="grow"></span>' +
        '<button class="btn sm primary" data-act="tuneSave"' + (this.dirty() ? '' : ' disabled') + '>Save weights</button></div>';
  },
  /** Q-003 (his marks, Option A): Turn sharing under the sliders: how much each turn counts, a tick per rule and role (rules down the side,
   * the roles of Settings › Crews › Roles across in Fill order, not the camera rotation), the monthly cap's number, Big games skip. */
  tsHtml() {
    const t = this.st(), roles = C.tsRoles(App.M), ts = t.ts; if (!roles.length) return '';
    // Roles down the side, the four rules across: every role shows in the panel's width (the proposal's drawing had them the other way,
    // which showed 4 of 7 roles before scrolling), and a new role adds a row.
    const head = '<tr><td class="ts-rl"></td>' + C.TS_RULES.map(x => '<th scope="col">' + esc(x.label) + '</th>').join('') + '</tr>';
    const capSel = '<select class="ts-cap" data-change="tsCap" data-fid="ts-cap" aria-label="Monthly cap: most turns a month">' + Array.from({ length: C.TS_CAP_MAX }, (_, i) => i + 1).map(n => '<option value="' + n + '"' + (n === ts.cap ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
    const rows = roles.map(r => '<tr><th scope="row" class="ts-rl" title="' + esc(r.name) + '">' + esc(r.name) + '</th>' + C.TS_RULES.map(x => {
      const on = !!(ts.roles[r.key] || {})[x.id];
      return '<td><label class="ts-c"><input type="checkbox" data-change="tsTick" data-role="' + esc(r.key) + '" data-rule="' + esc(x.id) + '" data-fid="ts-' + esc(r.key) + '-' + esc(x.id) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(x.label + ': ' + r.name) + '"></label></td>';
    }).join('') + '</tr>').join('');
    return '<section class="ts" data-fid="tune-ts" aria-labelledby="ts-hd"><h3 class="ts-hd" id="ts-hd">Turn sharing</h3>' +
      '<p class="tune-h" style="margin:0 0 4px">Tick a rule under a role to use it there. A rule gives way only when nobody else who can run the seat is free.</p>' +
      '<div class="tune-w"><div class="tune-r"><label class="tune-l" for="ts-strength">How much each turn counts</label><output class="tune-v tnum" id="tv-ts" for="ts-strength">' + this.pct(ts.strength) + '</output></div>' +
        '<input type="range" min="0" max="' + C.TS_MAX + '" step="5" value="' + ts.strength + '" id="ts-strength" data-fid="ts-strength" data-input="tsSlide" data-ts="strength" aria-describedby="th-ts">' +
        '<div class="tune-h" id="th-ts">For Stronger sharing: each turn already worked this school year counts against them, 4 points a turn at 100%.</div></div>' +
      '<div class="ts-scroll"><table class="ts-grid"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tune-r ts-capr"><label class="tune-l" for="ts-cap-in">Monthly cap</label><span class="tune-h">' + capSel.replace('class="ts-cap"', 'class="ts-cap" id="ts-cap-in"') + ' turns a month</span></div>' +
      '<details class="ts-how" data-fid="ts-how"' + (t.tsHow ? ' open' : '') + '><summary>What each rule does</summary>' + C.TS_RULES.map(x => '<div class="tune-h"><b>' + esc(x.label) + ':</b> ' + esc(x.hint) + '</div>').join('') + '</details>' +
      '<label class="opt ts-big"><input type="checkbox" data-change="tsBig" data-fid="ts-big"' + (ts.big ? ' checked' : '') + '><span><span class="opt-t">Big games skip turn sharing</span><div class="opt-d">Events › Big game (Crosstown, playoffs): the strongest student can run it. The turn still counts afterwards.</div></span></label></section>';
  },
  /** 1314: the numbers of the last run, each with its change from Default. */
  stripHtml() {
    const t = this.st(); if (!t || !t.last) return '<div class="muted tune-empty" style="font-size:13px">Move a slider (or press Run) to see what Auto-fill suggests.</div>';
    const a = t.last, b = t.base || a;
    const d = (k, unit) => { if (a[k] === null || b[k] === null) return ''; const x = Math.round((a[k] - b[k]) * 10) / 10; return x ? '<span class="tune-d ' + (x > 0 ? 'up' : 'dn') + '">' + (x > 0 ? '+' : '−') + Math.abs(x) + (unit || '') + '</span>' : '<span class="tune-d">same</span>'; };
    const tile = (label, v, k, unit) => '<div class="tune-tile"><div class="tune-n tnum">' + v + (this.isDflt() ? '' : ' ' + d(k, unit)) + '</div><div class="tune-k">' + label + '</div></div>';
    return tile('seats filled', a.filled, 'filled') + tile('left open', a.open, 'open') + tile('hours gap', a.gap === null ? '–' : C.fmtHours(a.gap), 'gap', ' h') +
      tile('learners on lead seats', a.learners, 'learners') + tile('shadows', a.shadows, 'shadows') + tile('year 1s on a new camera', a.newCams, 'newCams') +
      (this.isDflt() ? '' : '<div class="tune-vs muted">Changes from the default</div>');
  },
  strip() { const s = document.getElementById('tune-strip'); if (s) s.innerHTML = this.stripHtml(); const f = $('#tune .tune-ft [data-act="tuneSave"]'); if (f) f.disabled = !this.dirty(); const d = $('#tune .tune-ft [data-act="tuneDefault"]'); if (d && this.st()) d.disabled = this.isDflt(); },
  /** One run with the sliders as they are, and (once per data and targets) the same run at Default for the strip's changes. */
  run() {
    const t = this.st(); if (!t) return;
    const r = Act._autoRun(t.w); if (r.err) { UI.toast(r.err); this.strip(); return; }
    t.last = C.autoResults(App.M, r.res); t.keys = Array.from(new Set((t.keys || []).concat(r.targets.map(s => s.key))));  // every shift the panel filled, for Discard
    const key = r.targets.map(s => s.key).join(',') + '|' + C.autoOptionsValue(r.o) + '|' + C.tsRoles(App.M).map(x => x.key).join(',');
    if (t.baseM !== App.M || t.baseKey !== key) {
      t.baseM = App.M; t.baseKey = key;
      t.base = this.isDflt() ? t.last : C.autoResults(App.M, Act._autoRun(C.weightsDefault(), true, undefined, undefined, C.tsDefault(App.M)).res);
    }
    Act._autoApply(r);
    UI.closePop();  // bug-check: an open Why would describe the old pick
    UI.render(); this.strip();
  },
  redraw() { const t = this.st(); if (t) { t.ver++; UI.render(); } },
  rerun() { const t = this.st(); if (t && t.last) this.run(); else this.redraw(); },
  close(force) {
    if (!force && this.dirty()) {
      UI.modal('<div class="modal-h"><div class="modal-t">Save these weights?</div></div><div class="modal-b"><p class="muted" style="margin:0">You moved sliders or changed Turn sharing. Save weights keeps them for every Auto-fill run (in the Sheet with your next Save). Discard goes back to the saved ones and runs Auto-fill again with them.</p></div>' +
        '<div class="modal-f"><button class="btn" data-act="modalNo">Keep tuning</button><button class="btn" data-act="tuneDiscard">Discard</button><button class="btn primary" data-act="tuneSaveClose" autofocus>Save weights</button></div>', {});
      return;
    }
    App.tmp.tune = null; UI.render();
    const b = $('[data-act="autoOptions"]'); if (b) b.focus();
  }
};

Object.assign(Act, {
  tuneSlide(el) {
    const t = TUNE.st(); if (!t) return;
    const live = (el.id && document.getElementById(el.id)) || el;  // bug-check: the app's input timer may hand over a slider a redraw replaced
    t.w[el.dataset.w] = Math.max(0, Math.min(C.WEIGHT_MAX, Math.round(Number(live.value) || 0)));
    if (el.dataset.w === 'evenHours') { const by = $('#tune .tune-by'); if (by) by.hidden = t.w.evenHours === 0; }  // Even hours by shows only while it counts (in place: a redraw would drop the slider being dragged)
    clearTimeout(TUNE.timer); TUNE.timer = setTimeout(() => TUNE.run(), 80);  // with the app's 120 ms input timer: about 0.2 s after it stops (1313)
  },
  tuneRun() { TUNE.run(); },
  tuneDefault() { const t = TUNE.st(); if (!t) return; t.w = C.weightsDefault(); t.ts = C.tsDefault(App.M); t.ver++; TUNE.rerun(); },
  tuneSave() { const t = TUNE.st(); if (!t) return; H.setAutoTune(t.w, t.ts, 'Save Auto-fill weights'); t.saved = clone(t.w); t.mine = clone(t.w); t.tsSaved = clone(t.ts); t.tsMine = clone(t.ts); TUNE.strip(); UI.toast('Weights kept for every Auto-fill run. Save to put them in the Sheet.'); },
  /** Q-003: Turn sharing's controls; each runs Auto-fill again, as a slider does. */
  tsTick(el) { const t = TUNE.st(); if (!t) return; const r = el.dataset.role, x = el.dataset.rule, o = Object.assign({}, t.ts.roles[r] || {}); if (el.checked) o[x] = true; else delete o[x]; const roles = Object.assign({}, t.ts.roles); if (Object.keys(o).length) roles[r] = o; else delete roles[r]; t.ts = Object.assign({}, t.ts, { roles }); TUNE.run(); },
  tsSlide(el) { const t = TUNE.st(); if (!t) return; const live = (el.id && document.getElementById(el.id)) || el; t.ts = Object.assign({}, t.ts, { strength: Math.max(0, Math.min(C.TS_MAX, Math.round(Number(live.value) || 0))) }); clearTimeout(TUNE.timer); TUNE.timer = setTimeout(() => TUNE.run(), 80); },
  tsCap(el) { const t = TUNE.st(); if (!t) return; t.ts = Object.assign({}, t.ts, { cap: Math.max(1, Math.min(C.TS_CAP_MAX, Math.round(Number(el.value) || 2))) }); TUNE.run(); },
  tsBig(el) { const t = TUNE.st(); if (!t) return; t.ts = Object.assign({}, t.ts, { big: !!el.checked }); TUNE.run(); },
  tuneSaveClose() { UI.closeModal(); Act.tuneSave(); TUNE.close(true); },
  tuneDiscard() { UI.closeModal(); const t = TUNE.st(); if (!t) return; const ran = !!t.last; t.w = clone(t.saved); t.ts = clone(t.tsSaved); App.tmp.tune = null; if (ran) { const r = Act._autoRun(t.w, false, t.keys); if (!r.err) Act._autoApply(r); } /* the shifts the panel last filled, at the saved weights */ UI.render(); },
  tuneClose() { TUNE.close(); }
});
