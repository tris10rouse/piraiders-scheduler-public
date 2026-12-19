/* 2.38.0 (R-51): the school stripe on the right edge of each event (the left edge is its type).
 * Events › Calendar (2.12.0, R-17): a month grid of events you can drag to a new day, and a Week view where you drag an
 * event to a new time or stretch its end. Click an event for the pop-up editor. Every move goes through EvEdit, so a
 * change students already saw asks first. On a phone: press and hold an event, then Move to…
 * 2.12.1: overnight end drag from midnight; the first week opens August; cancelled shown in Week.
 * 2.33.0 (R-39): on Independent › Games each game shows who has it, on the chip and in its hover text (Month and Week).
 * 2.13.0: independent filming games in their own outlined style, and the Crew / Independent filter (shared with the Grid).
 * 2.21.0 (R-28, decision 613): the week starts on your day (Setup › Preferences). */
'use strict';

const EC_HOUR = 40, EC_FROM = 6;  // Week view: 40 px an hour, from 6 AM to midnight

Views.evcal = {
  /** The school year's months, first to last. */
  months() {
    const y = App.M.yearRow, a = String(y['First Day'] || '').slice(0, 7), b = String(y['Last Day'] || '').slice(0, 7), out = [];
    if (!/^\d{4}-\d{2}$/.test(a) || !/^\d{4}-\d{2}$/.test(b)) return App.M.months.slice();
    for (let m = a; m <= b; m = C.addDays(m + '-01', 32).slice(0, 7)) out.push(m);
    return out;
  },
  month() {
    const ms = this.months(), u = App.ui, want = u.calMonth || UI.nowMonth();  // 2.104.0 (R-121 part 3): its own arrows only, opening on this month
    return ms.indexOf(want) >= 0 ? want : (ms.indexOf(App.M.now.slice(0, 7)) >= 0 ? App.M.now.slice(0, 7) : ms[0] || want);
  },
  /** 2.21.0 (decision 613): the first day of the week (Setup › Preferences › Week starts on: Sunday 0 or Monday 1). The name stays "sunday". */
  ws: () => C.prefOptions(App.M.settings).weekStart,
  sunday: d => C.addDays(d, -((C.weekday(d) - Views.evcal.ws() + 7) % 7)),
  dows: () => { const n = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], w = Views.evcal.ws(); return n.slice(w).concat(n.slice(0, w)); },
  week() {
    const u = App.ui, w = u.calWeek && C.isDate(u.calWeek) ? this.sunday(u.calWeek) : '';
    if (w) return w;
    const mo = this.month(), today = App.M.now.slice(0, 10);
    return this.sunday(today.slice(0, 7) === mo ? today : mo + '-01');
  },
  /** A colour per event type (Setup › Event types order). */
  tone(type) { const i = H.scopeTypes().indexOf(type); return 'ec-t' + ((i < 0 ? 7 : i) % 8); },  // 2.16.0: each workspace colours its own types
  /** The events the Crew / Independent filter keeps (2.13.0). */
  /** 2.14.0: a game you track but don't offer for sign-up stays off the Calendar unless you pick Everything we track. */
  shown() { return App.M.events.filter(e => Views.events.coverOk(e, App.ui.calCover || '')); },  // 2.16.0: this workspace's events (decision 497)
  render() {
    const u = App.ui, week = u.calView === 'week', mo = this.month(), wk = this.week(), ms = this.months();
    const label = week ? C.fmtDate(wk, { weekday: false }) + ' – ' + C.fmtDate(C.addDays(wk, 6), { weekday: false, year: true }) : C.fmtMonth(mo);
    const nav = '<div class="seg" role="group" aria-label="Calendar view"><button class="' + (week ? '' : 'on') + '" data-act="calView" data-v="month">Month</button><button class="' + (week ? 'on' : '') + '" data-act="calView" data-v="week">Week</button></div>' +
      '<div class="ec-nav"><button class="icon-btn" data-act="calStep" data-dir="-1" aria-label="' + (week ? 'Previous week' : 'Previous month') + '"' + ((week ? C.addDays(wk, -1).slice(0, 7) < ms[0] : ms.indexOf(mo) <= 0) ? ' disabled' : '') + '>' + icon('left') + '</button>' +
      '<span class="ec-label">' + esc(label) + '</span><button class="icon-btn" data-act="calStep" data-dir="1" aria-label="' + (week ? 'Next week' : 'Next month') + '"' + ((week ? C.addDays(wk, 7).slice(0, 7) > ms[ms.length - 1] : ms.indexOf(mo) >= ms.length - 1) ? ' disabled' : '') + '>' + icon('right') + '</button>' +
      '<button class="btn sm ghost" data-act="calToday">Today</button></div>';
    const legend = '<div class="ec-legend">' + H.scopeTypes().map(t => '<span><i class="' + this.tone(t) + '"></i>' + esc(t) + '</span>').join('') + '<span><i class="ec-dash"></i>Tentative</span><span>' + icon('warn', 'ico-sm') + 'Has a problem</span>' +
      (App.ui.mode === 'ind' ? '<select class="sel sm ec-cover" data-change="calCover" aria-label="Which games" data-fid="calCover">' + Views.events.COVERS.map(([k, l]) => opt(k, l, App.ui.calCover || '')).join('') + '</select>' : '') + '</div>';
    const hint = App.readOnly() ? '' : '<div class="panel-b muted" style="font-size:13px;padding-top:8px">' + (week ? 'Drag an event up or down to a new time, or to another day; drag its bottom edge to change the end (15-minute steps). Click it to edit.' :
      'Click an event to edit it. Drag it to another day to move it (hold Ctrl to copy). On a phone, press and hold, then Move to…') + ' A move students already saw asks first.</div>';
    return Views.events.head(nav, FIND.box('evcal-' + App.ui.mode, App.ui.mode === 'ind' ? 'a game' : 'an event')) + '<section class="panel ec-panel">' + legend + '<div data-find-scope="evcal-' + esc(App.ui.mode) + '">' + (week ? this.weekGrid(wk) : this.monthGrid(mo)) + '</div>' + hint + '</section>';  // 2.59.0 (R-81, your Change on 1657)
  },
  /** 2.33.0 (R-39): on Independent › Games, each game says who has it (or Open). */
  who(e) { const w = App.ui.mode === 'ind' && e.independent ? C.gameWho(App.M, e) : null; return w ? { short: w.state === 'sub' ? w.name + ' →?' : w.state === 'taken' ? w.name : w.state === 'open' ? 'Open' : '', state: w.state, text: w.text } : null; },
  chip(e, probs) {
    const p = (probs[e.key] || []).length, ro = App.readOnly(), w = this.who(e);
    return '<button data-find-row="1" data-find-text="' + esc([e.name, e.type, e.venue, w ? w.short : ''].filter(Boolean).join(' ')) + '" class="ec-chip ' + this.tone(e.type) + (e.tentative ? ' tent' : '') + (e.cancelled ? ' cancel' : '') + '" data-act="' + (ro ? 'openEvent' : 'evPop') + '" data-event="' + esc(e.key) + '"' + (ro ? '' : ' draggable="true" data-evdrag="' + esc(e.key) + '"') +
      ' title="' + esc(e.name + ' · ' + e.type + (e.startDT && e.endDT ? ' · ' + C.fmtRange(e.startDT, e.endDT) : e.start ? ' · ' + C.fmtTime(e.start) : '') + (e.venue ? ' · ' + e.venue : '') + (e.tentative ? ' · date not confirmed' : '') + (e.cancelled ? ' · cancelled' : '') + (w ? ' · ' + w.text : '') + (p ? ' · ' + plural(p, 'problem') : '')) + '">' + H.cov(e, 'r') +
      '<span class="ec-time">' + esc(e.start ? C.fmtTime(e.start).replace(':00', '').replace(' ', '').toLowerCase() : '') + '</span><span class="ec-name">' + esc(e.name) + '</span>' + (w && w.short ? '<span class="ec-who ec-who-' + esc(w.state) + '">' + esc(w.short) + '</span>' : '') + (p ? '<span class="ec-dot" aria-label="' + plural(p, 'problem') + '">' + icon('warn', 'ico-sm') + '</span>' : '') + '</button>';
  },
  monthGrid(mo) {
    const M = App.M, probs = C.eventProblems(M), today = M.now.slice(0, 10), by = {};
    this.shown().forEach(e => { if (C.isDate(e.date)) (by[e.date] = by[e.date] || []).push(e); });
    const first = this.sunday(mo + '-01'), y = M.yearRow, days = [];
    for (let d = first; d.slice(0, 7) <= mo || C.weekday(d) !== this.ws(); d = C.addDays(d, 1)) { days.push(d); if (days.length > 42) break; }
    const head = this.dows().map(x => '<div class="ec-dow" aria-hidden="true">' + x + '</div>').join('');
    // B-07: one day's + is a Tab stop (the one you used last, else today, else the month's first day you can add to); the arrow keys move
    // between days (Left/Right a day, Up/Down a week). It was 42 Tab stops before the first event.
    const addable = d => !(y['First Day'] && d < y['First Day']) && !(y['Last Day'] && d > y['Last Day']) && !App.readOnly(), inMo = d => d.slice(0, 7) === mo && addable(d);
    const stop = [App.tmp.ecAddAt, today].find(d => d && inMo(d)) || days.find(inMo) || '';
    const cells = days.map(d => {
      const out = d.slice(0, 7) !== mo, inYear = !(y['First Day'] && d < y['First Day']) && !(y['Last Day'] && d > y['Last Day']);
      const evs = (by[d] || []).slice().sort((a, b) => (a.startDT || '').localeCompare(b.startDT || ''));
      return '<div class="ec-day' + (out ? ' out' : '') + (d === today ? ' today' : '') + ((C.weekday(d) % 6) === 0 ? ' wknd' : '') + '"' + (inYear && !App.readOnly() ? ' data-calday="' + esc(d) + '"' : '') + ' role="group" aria-label="' + esc(C.fmtDate(d, { year: true })) + '">' +
        '<div class="ec-dh"><span class="ec-dn" aria-hidden="true">' + (+d.slice(8)) + '</span>' + (inYear && !App.readOnly() ? '<button class="ec-add" data-act="newEvent" data-d="' + esc(d) + '"' + (d === stop ? '' : ' tabindex="-1"') + ' aria-label="New event on ' + esc(C.fmtDate(d)) + '" title="New event on ' + esc(C.fmtDate(d)) + '">' + icon('plus', 'ico-sm') + '</button>' : '') + '</div>' +
        evs.map(e => this.chip(e, probs)).join('') + '</div>';
    }).join('');
    return '<div class="ec-month" role="group" aria-label="' + esc(C.fmtMonth(mo)) + '">' + head + cells + '</div>';  // B-07: a group of days, not a grid without rows and cells
  },
  /** Week view (decision 308): days across, hours down; events placed by time. */
  weekGrid(wk) {
    const M = App.M, probs = C.eventProblems(M), today = M.now.slice(0, 10), days = [0, 1, 2, 3, 4, 5, 6].map(i => C.addDays(wk, i)), y = M.yearRow, ro = App.readOnly();
    const hours = []; for (let h = EC_FROM; h < 24; h++) hours.push(h);
    const ruler = '<div class="ew-ruler">' + hours.map(h => '<div class="ew-hr" style="height:' + EC_HOUR + 'px"><span>' + (h % 12 || 12) + (h < 12 ? 'a' : 'p') + '</span></div>').join('') + '</div>';
    const cols = days.map(d => {
      const evs = this.shown().filter(e => e.date === d && e.startDT && e.endDT).sort((a, b) => a.startDT.localeCompare(b.startDT)), lanes = [];
      // Side by side when they overlap.
      const placed = evs.map(e => { let l = 0; while (lanes[l] && lanes[l] > e.startDT) l++; lanes[l] = e.endDT || e.startDT; return { e, l }; });
      const n = Math.max(1, lanes.length), inYear = !(y['First Day'] && d < y['First Day']) && !(y['Last Day'] && d > y['Last Day']);
      const blocks = placed.map(({ e, l }) => {
        const s = C.dtMin(e.startDT) % 1440, len = Math.max(15, e.endDT ? C.dtMin(e.endDT) - C.dtMin(e.startDT) : 60), from = EC_FROM * 60;
        const top = Math.max(0, (s - from) / 60 * EC_HOUR), h = Math.max(22, (Math.min(s + len, 1440) - Math.max(s, from)) / 60 * EC_HOUR), p = (probs[e.key] || []).length, w = this.who(e);
        return '<div data-find-row="1" data-find-text="' + esc([e.name, e.type, e.venue].filter(Boolean).join(' ')) + '" class="ew-ev ' + this.tone(e.type) + (e.tentative ? ' tent' : '') + (e.cancelled ? ' cancel' : '') + '" data-wkev="' + esc(e.key) + '" style="top:' + top + 'px;height:' + h + 'px;left:calc(' + (l * 100 / n) + '% + 2px);width:calc(' + (100 / n) + '% - 4px)">' + H.cov(e, 'r') +
          '<button class="ew-b" data-act="evPop" data-event="' + esc(e.key) + '" title="' + esc(e.name + ' · ' + C.fmtRange(e.startDT, e.endDT) + (e.cancelled ? ' · cancelled' : '') + (w ? ' · ' + w.text : '')) + '"><b>' + esc(C.fmtTime(e.start)) + '</b> ' + esc(e.name) + (w && w.short ? ' <span class="ec-who ec-who-' + esc(w.state) + '">' + esc(w.short) + '</span>' : '') + (p ? ' ' + icon('warn', 'ico-sm') : '') + '</button>' +
          (ro ? '' : '<span class="ew-rs" data-wkrs="' + esc(e.key) + '" title="Drag to change the end" aria-hidden="true"></span>') + '</div>';
      }).join('');
      return '<div class="ew-col' + (d === today ? ' today' : '') + (inYear ? '' : ' out') + '" data-wkday="' + esc(d) + '" style="height:' + (hours.length * EC_HOUR) + 'px">' + hours.map(() => '<div class="ew-slot" style="height:' + EC_HOUR + 'px"></div>').join('') + blocks + '</div>';
    }).join('');
    const head = '<div class="ew-head"><div></div>' + days.map(d => '<div class="ew-dh' + (d === today ? ' today' : '') + '">' + esc(C.fmtDate(d).split(' ')[0]) + ' <b>' + (+d.slice(8)) + '</b></div>').join('') + '</div>';
    // Events with no times (or no end) sit in a strip above the hours, so you can still open them.
    const loose = days.map(d => this.shown().filter(e => e.date === d && !(e.startDT && e.endDT)));
    const strip = loose.some(x => x.length) ? '<div class="ew-allday"><span>No time</span>' + loose.map(list => '<div>' + list.map(e => this.chip(e, probs)).join('') + '</div>').join('') + '</div>' : '';
    return '<div class="scroll-x" data-keep="ewgrid"><div class="ew-wrap">' + head + strip + '<div class="ew-body" data-wk="' + esc(wk) + '">' + ruler + cols + '</div></div></div>';
  },
  /** A new week opens scrolled to its first event (most are evenings); a redraw keeps where you were. */
  after() {
    const b = $('#main .ew-body'); if (!b) return;
    const seen = App.tmp.ewScroll || (App.tmp.ewScroll = {}), wk = b.dataset.wk;
    if (seen[wk] !== undefined) { b.scrollTop = seen[wk]; }
    else { const tops = $$('#main .ew-ev').map(x => x.offsetTop); b.scrollTop = tops.length ? Math.max(0, Math.min(...tops) - EC_HOUR) : 0; }
    b.onscroll = () => { seen[wk] = b.scrollTop; };
  }
};

/* ---------------- Month: the arrow keys move between the days' + buttons (B-07) */
document.addEventListener('keydown', e => {
  const b = e.target && e.target.closest && e.target.closest('.ec-add'); if (!b || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
  e.preventDefault();
  const grid = b.closest('.ec-month'), to = grid && grid.querySelector('.ec-add[data-d="' + C.addDays(b.dataset.d, step) + '"]'); if (!to) return;
  b.setAttribute('tabindex', '-1'); to.removeAttribute('tabindex'); App.tmp.ecAddAt = to.dataset.d; to.focus();
});

/* ---------------- Month: drag a chip to another day (Ctrl: copy) */
let ecDrag = null, ecSwallow = 0;
document.addEventListener('dragstart', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-evdrag]'); if (!el) return;
  ecDrag = { event: el.dataset.evdrag };
  try { e.dataTransfer.setData('text/plain', el.dataset.evdrag); e.dataTransfer.effectAllowed = 'copyMove'; } catch (x) { /* old browsers */ }
  UI.closePop();
});
document.addEventListener('dragover', e => {
  if (!ecDrag) return; const d = e.target.closest && e.target.closest('[data-calday]'); if (!d) return;
  e.preventDefault(); try { e.dataTransfer.dropEffect = e.ctrlKey || e.metaKey || e.altKey ? 'copy' : 'move'; } catch (x) { /* fine */ }
  if (!d.classList.contains('over')) { $$('.ec-day.over').forEach(x => x.classList.remove('over')); d.classList.add('over'); }
});
document.addEventListener('dragend', () => { ecDrag = null; $$('.ec-day.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('drop', e => {
  if (!ecDrag) return; const d = e.target.closest && e.target.closest('[data-calday]'); if (!d) return;
  e.preventDefault(); const k = ecDrag.event, copy = e.ctrlKey || e.metaKey || e.altKey; ecDrag = null; d.classList.remove('over');
  Act.calDrop({ dataset: { event: k, d: d.dataset.calday, copy: copy ? '1' : '' } });
});
/* Phone: press and hold an event, then Move to… (the pop-up with the cursor on the date). */
let ecPress = null, ecLong = false;
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  const el = e.target.closest && e.target.closest('.ec-chip, .ew-b'); if (!el || App.readOnly()) return;
  clearTimeout(ecPress && ecPress.t);
  ecPress = { x: e.clientX, y: e.clientY, t: setTimeout(() => { ecPress = null; ecLong = true; ecSwallow = performance.now() + 450; try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { /* not allowed */ } Act.evPop({ dataset: { event: el.dataset.event, focus: 'date' }, getBoundingClientRect: () => el.getBoundingClientRect() }); UI.toast('Move to: pick the new date, then Save.'); }, 500) };
}, true);
document.addEventListener('pointermove', e => { if (ecPress && Math.abs(e.clientX - ecPress.x) + Math.abs(e.clientY - ecPress.y) > 10) { clearTimeout(ecPress.t); ecPress = null; } }, true);
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if (ecPress) { clearTimeout(ecPress.t); ecPress = null; } else if (performance.now() < ecSwallow + 5000 && ecLong) { ecSwallow = performance.now() + 400; } ecLong = false; }, true));  // the tap as the finger lifts after a long press
document.addEventListener('click', e => { if (performance.now() < ecSwallow && e.target.closest && e.target.closest('.ec-chip, .ew-b')) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('contextmenu', e => { if (performance.now() < ecSwallow && e.target.closest && e.target.closest('.ec-chip, .ew-b')) e.preventDefault(); }, true);

/* ---------------- Week: drag an event to a new time or day; drag its bottom edge for a new end (mouse and pen) */
let ewDrag = null;
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' || e.button !== 0 || App.readOnly()) return;
  const rs = e.target.closest && e.target.closest('[data-wkrs]'), box = e.target.closest && e.target.closest('[data-wkev]'); if (!box) return;
  const ev = App.M.eventByKey[box.dataset.wkev]; if (!ev || !ev.startDT) return;
  const col = box.closest('[data-wkday]'), cols = $$('#main [data-wkday]');
  ewDrag = { el: box, ev, mode: rs ? 'end' : 'move', x0: e.clientX, y0: e.clientY, day: col.dataset.wkday, colW: col.getBoundingClientRect().width, cols, moved: false, dMin: 0, dDay: 0, h0: box.offsetHeight };
  if (rs) e.preventDefault();
}, true);
document.addEventListener('pointermove', e => {
  const g = ewDrag; if (!g) return;
  const dy = e.clientY - g.y0, dx = e.clientX - g.x0;
  if (!g.moved && Math.abs(dy) + Math.abs(dx) < 6) return;
  g.moved = true; e.preventDefault(); UI.closePop();
  g.dMin = Math.round(dy / EC_HOUR * 60 / 15) * 15;
  // stays on its day, and not above the grid's 6 AM (B-07: it was drawn as a stub at 6 AM); one that already starts earlier can stay where it is
  if (g.mode === 'move') { const s0 = C.dtMin(g.ev.startDT) % 1440; g.dMin = Math.max(Math.min(0, EC_FROM * 60 - s0), Math.min(1425 - s0, g.dMin)); }
  if (g.mode === 'move') {
    g.dDay = Math.round(dx / g.colW); const i = g.cols.findIndex(c => c.dataset.wkday === g.day); g.dDay = Math.max(-i, Math.min(g.cols.length - 1 - i, g.dDay));
    g.el.style.transform = 'translate(' + (g.dDay * g.colW) + 'px,' + (g.dMin / 60 * EC_HOUR) + 'px)';
  } else {
    const len = (g.ev.endDT ? C.dtMin(ewEnd(g.ev)) - C.dtMin(g.ev.startDT) : 60) + g.dMin; if (len < 15) g.dMin += 15 - len;
    g.el.style.height = Math.max(22, g.h0 + g.dMin / 60 * EC_HOUR) + 'px';
  }
  g.el.classList.add('dragging');
  const s = C.addMin(g.ev.startDT, g.mode === 'move' ? g.dMin : 0), en = C.addMin(g.mode === 'move' ? (g.ev.endDT || g.ev.startDT) : ewEnd(g.ev), g.dMin);
  g.el.dataset.tip = C.fmtTime(s) + ' – ' + C.fmtTime(en);
}, true);
/** 2.12.1: an overnight event is drawn to midnight, so dragging its bottom edge starts from midnight. */
const ewEnd = ev => ev.endDT && C.dayOf(ev.endDT) > ev.date ? C.addMin(ev.date + 'T00:00', 1440) : (ev.endDT || ev.startDT);
document.addEventListener('pointerup', () => {
  const g = ewDrag; ewDrag = null; if (!g || !g.moved) return;
  ecSwallow = performance.now() + 300;  // the click that ends a drag doesn't open the pop-up
  const ev = g.ev, f = {};
  if (g.mode === 'move') {
    const s = C.addMin(ev.startDT, g.dMin + g.dDay * 1440), en = C.addMin(ev.endDT || ev.startDT, g.dMin + g.dDay * 1440);
    if (C.dayOf(s) !== ev.date) f['Event Date'] = C.dayOf(s);
    if (s.slice(11) !== C.normTime(ev.start)) f['Event Start'] = s.slice(11);
    if (en.slice(11) !== C.normTime(ev.end)) f['Event End'] = en.slice(11);
  } else {
    const en = C.addMin(ewEnd(ev), g.dMin); if (en.slice(11) !== C.normTime(ev.end)) f['Event End'] = en.slice(11);
  }
  if (!Object.keys(f).length) { UI.render(); return; }
  EvEdit.apply({ event: ev.key, fields: f }, { label: (g.mode === 'move' ? 'Move ' : 'New end for ') + ev.name }).then(ok => { if (!ok) UI.render(true); });
}, true);
document.addEventListener('pointercancel', () => { if (ewDrag) { ewDrag = null; UI.render(); } }, true);

Object.assign(Act, {
  calCover(el) { App.ui.calCover = el.value; App.persistUI(); UI.render(); },
  calView(el) { App.ui.calView = el.dataset.v; if (el.dataset.v === 'week') App.ui.calWeek = Views.evcal.week(); App.persistUI(); UI.render(); },
  calStep(el) {
    const u = App.ui, dir = +el.dataset.dir;
    if (u.calView === 'week') {
      u.calWeek = C.addDays(Views.evcal.week(), 7 * dir);
      const ms = Views.evcal.months(), mid = C.addDays(u.calWeek, 3).slice(0, 7);
      u.calMonth = ms.indexOf(mid) >= 0 ? mid : mid < ms[0] ? ms[0] : ms[ms.length - 1];  // 2.12.1: the week of Aug 1 opens August, not today's month
    }
    else { const ms = Views.evcal.months(), i = ms.indexOf(Views.evcal.month()) + dir; if (ms[i]) { u.calMonth = ms[i]; u.calWeek = ''; } }
    App.persistUI(); UI.render();
  },
  calToday() { const t = App.M.now.slice(0, 10); App.ui.calMonth = t.slice(0, 7); App.ui.calWeek = Views.evcal.sunday(t); App.persistUI(); UI.render(); },
  /** A chip dropped on a day: move it (or copy it with Ctrl). */
  calDrop(el) {
    const M = App.M, ev = M.eventByKey[el.dataset.event], d = el.dataset.d; if (!ev || !C.isDate(d)) return;
    if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
    if (el.dataset.copy) { Act.gDupGo({ dataset: { event: ev.key } }, d); return; }
    if (d === ev.date) return;
    EvEdit.apply({ event: ev.key, fields: { 'Event Date': d } }, { label: 'Move ' + ev.name + ' to ' + C.fmtDate(d) }).then(ok => { if (!ok) UI.render(true); });
  }
});
