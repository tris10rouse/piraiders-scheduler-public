/* Game day: tonight's event on one phone page. It shows what the night needs now: before and during, the crew (one tap = here), open seats, media
 * to load, the run of show and a box for problems; once it is over, attendance, hours, the gear check and notes for next time, in that order.
 * A part that is done folds to one line. The rules are core's (34-game-day.js); every tick here is the same row the other screens use, so
 * the event's page, the Media Router, Inventory and the Scratch pad always agree. */
'use strict';

const GD = {
  iv: null, drawn: '',
  days() { return C.gameDays(App.M, App.now()); },
  /** The event on the page. It stays put while he works on it (picked, or the one the page opened on), until another one gets under way or a
   * new day starts with nothing left to wrap up on it; then it is the one the night points at. */
  ev(D) {
    const s = App.tmp.gdAt, x = s && s.hot === D.hot && D.list.find(y => y.ev.key === s.key), now = App.now();
    if (x && (s.day === now.slice(0, 10) || (x.phase === 'after' && C.gameLeft(App.M, x.ev, now.slice(0, 16)).any))) return x.ev;
    return App.M.eventByKey[D.pick] || null;
  },
  show_(ev, D) { const s = App.tmp.gdAt; if (!s || s.key !== ev.key) App.tmp.gdOpen = {}; if (!s || s.key !== ev.key || s.hot !== D.hot) App.tmp.gdAt = { key: ev.key, hot: D.hot, day: App.now().slice(0, 10) }; },
  hhmm(dt) { return dt ? C.fmtTime(dt) : ''; },
  /** "in 25 min", "in 2 h 10 min"; '' when it is a day or more away. */
  until(to, now) {
    const m = Math.round(C.hoursBetween(now, to) * 60); if (m <= 0 || m >= 1440) return '';
    return 'in ' + (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''));
  },
  isOpen(id, dflt) { const o = App.tmp.gdOpen || {}; return Object.prototype.hasOwnProperty.call(o, id) ? o[id] : dflt; },
  /** One part of the page. o: { done (folds to one line), sub, step (its number in the wrap-up) }. */
  part(id, title, body, o) {
    o = o || {}; const open = this.isOpen(id, !o.done), fold = o.done || o.step;
    const head = (o.done ? '<span class="gd-ok">' + icon('check', 'ico-sm') + '</span>' : o.step ? '<span class="gd-step">' + o.step + '</span>' : '') + '<b>' + esc(title) + '</b><span class="gd-sub">' + esc(o.sub || '') + '</span>';
    return '<section class="gd-part' + (o.done ? ' done' : '') + (open ? ' open' : '') + '" data-gd-part="' + id + '">' +
      (fold ? '<h2><button class="gd-h" data-act="gdFold" data-v="' + id + '" data-on="' + (open ? '1' : '') + '" data-fid="gd-h-' + id + '" aria-expanded="' + open + '">' + head + icon('right', 'ico-sm gd-chev') + '</button></h2>' : '<h2 class="gd-h">' + head + '</h2>') +
      (open ? '<div class="gd-b">' + body + '</div>' : '') + '</section>';
  },
  /* ---- the top: which event, and the night's times with the next one counted down */
  hero(ev, D, phase, now, left) {
    const t = C.gameTimes(ev, now), day = (t.call || ev.date).slice(0, 10), today = now.slice(0, 10), tom = C.addDays(today, 1), c = C.coverColor(App.M, ev);
    const word = phase === 'live' ? 'On now' : phase === 'pre' ? 'Setting up' : phase === 'after' ? (left.any ? 'Wrap up' : 'All wrapped up') : day === today ? 'Today' : day === tom ? 'Tomorrow' : C.fmtDate(day);
    const times = [['Call', t.call], [/football/i.test(ev.type) ? 'Kickoff' : 'Start', t.start !== t.call ? t.start : ''], ['Done', t.done]].filter(x => x[1]);
    const next = times.findIndex(x => x[1] > now);
    const pick = D.list.length > 1 ? '<label class="gd-pick"><span class="sr">Event</span><select data-change="gdEvent" data-fid="gd-event">' + D.list.map(x => opt(x.ev.key, (x.day === today ? 'Today' : C.fmtDate(x.day)) + ': ' + x.ev.name, ev.key)).join('') + '</select><span class="gd-pick-l" aria-hidden="true">' + (D.list.length - 1) + ' more' + icon('right', 'ico-sm') + '</span></label>' : '';
    return '<header class="gd-top" style="--gd-a:' + esc((c && c.a) || 'var(--tally)') + ';--gd-b:' + esc((c && (c.b || c.a)) || 'var(--tally)') + '"><div class="gd-row1"><span class="gd-word' + (phase === 'live' ? ' on' : '') + '">' + esc(word) + '</span>' + pick + '</div>' +
      '<div class="gd-title"><h1>' + esc(ev.name) + '</h1></div>' + (ev.venue ? '<div class="gd-venue">' + esc(ev.venue) + '</div>' : '') +
      (times.length ? '<ol class="gd-times">' + times.map((x, i) => { const u = i === next ? GD.until(x[1], now) : ''; return '<li class="' + (x[1] <= now ? 'past' : i === next ? 'next' : '') + '"><span>' + x[0] + '</span><b>' + esc(GD.hhmm(x[1])) + '</b>' + (u ? '<em>' + esc(u) + '</em>' : '') + '</li>'; }).join('') + '</ol>' : '') + '</header>';
  },
  /* ---- the crew */
  mark(sh, k) { const a = App.M.attendance[sh.key + '|' + k]; return a ? String(a.Status || '') : ''; },
  roles(sh, list) { return !list.length ? 'Helped' : sh.mode === 'Everyone' ? (list.indexOf('TASST') >= 0 ? 'Assistant' : '') : list.map(r => H.role(r).name).join(' + '); },
  person(sh, st, roles, canMark) {
    const m = this.mark(sh, st.key), here = m === 'Present', no = !m && H.avail(st.key, sh.key).code === 'N', d = ' data-shift="' + esc(sh.key) + '" data-student="' + esc(st.key) + '"', id = esc(sh.key + '-' + st.key);
    const text = '<span class="gd-name"><b>' + esc(st.name) + '</b><span>' + esc(this.roles(sh, roles)) + (no ? '<i class="bad">Said they can’t come</i>' : '') + '</span></span>';
    if (!canMark) return '<div class="gd-line">' + (App.readOnly() ? '<div class="gd-tap">' + text + (m ? '<span class="gd-mark">' + esc(m) + '</span>' : '') + '</div>' : '<button class="gd-tap" data-act="gdPerson"' + d + ' data-fid="gd-p-' + id + '">' + text + icon('right', 'ico-sm gd-go') + '</button>') + '</div>';
    return '<div class="gd-line' + (here ? ' here' : m ? ' off' : '') + '"><button class="gd-tap" data-act="' + (m && !here ? 'gdPerson' : 'gdHere') + '"' + d + ' data-fid="gd-p-' + id + '" aria-pressed="' + here + '">' +
      '<span class="gd-tick" aria-hidden="true">' + (here ? icon('check') : '') + '</span>' + text + (m && !here ? '<span class="gd-mark">' + esc(m) + '</span>' : '') + '</button>' +
      '<button class="gd-dots" data-act="gdPerson"' + d + ' data-fid="gd-m-' + id + '" aria-label="Late, absent or a swap: ' + esc(st.name) + '">…</button></div>';
  },
  /** Each shift's crew. o.wrap: the wrap-up's attendance (no seats to fill). */
  crew(ev, now, o) {
    const M = App.M, ro = App.readOnly(), today = now.slice(0, 10), shifts = ev.shifts.filter(s => !s.cancelled); let open = 0, rest = 0, total = 0, marked = 0; const n = {};
    const body = shifts.map(s => {
      const on = o && o.wrap ? C.gameWorkers(M, s) : C.studentsOnShift(M, s), can = !ro && C.attendanceOpen(s, today, false), c = C.attendanceCount(M, s), slots = C.slotsFor(M, s);
      const people = Object.keys(on).map(k => H.stu(k)).sort((a, b) => a.name.localeCompare(b.name));
      people.forEach(p => { const m = this.mark(s, p.key); if (m) n[m] = (n[m] || 0) + 1; });
      const seats = o && o.wrap || s.mode === 'Everyone' || String(s.end) <= now ? [] : s.needed.filter(r => !slots[r]);
      open += seats.length; total += c.total; marked += c.marked; rest += c.rest.length;
      return (shifts.length > 1 ? '<h3>' + esc((s.distinct ? s.name : s.label) + ', ' + C.fmtRange(s.start, s.end)) + '</h3>' : '') +
        seats.map(r => '<div class="gd-line seat"><button class="gd-tap" data-act="gdSeat" data-shift="' + esc(s.key) + '" data-role="' + esc(r) + '" data-fid="gd-s-' + esc(s.key + '-' + r) + '"' + (ro ? ' disabled' : '') + '><span class="gd-tick" aria-hidden="true"></span><span class="gd-name"><b>' + esc(H.role(r).name) + '</b><span>Open seat</span></span><span class="gd-fill">Fill</span></button></div>').join('') +
        people.map(p => this.person(s, p, on[p.key], can)).join('') +
        (can && c.rest.length > 1 ? '<button class="btn gd-all" data-act="gdAll" data-shift="' + esc(s.key) + '" data-fid="gd-all-' + esc(s.key) + '">' + (c.marked ? 'The other ' + c.rest.length + ' are here' : 'Everyone is here') + (shifts.length > 1 ? '<span class="sr">, ' + esc(s.distinct ? s.name : s.label) + '</span>' : '') + '</button>' : '') +
        (o && o.wrap && can && s.mode !== 'Everyone' ? '<button class="gd-link" data-act="wlHelper" data-shift="' + esc(s.key) + '" data-fid="gd-helper-' + esc(s.key) + '">Someone else helped</button>' : '');
    }).join('');
    const here = (n.Present || 0) + (n.Late || 0) + (n['Left early'] || 0), out = (n.Absent || 0) + (n.Excused || 0);
    const sub = o && o.wrap && rest ? rest + ' to mark' : marked ? here + ' of ' + total + ' here' + (out ? ', ' + out + ' out' : '') : total + ' on the crew';
    return { body: body || '<p class="gd-none">Nobody is on this crew yet.</p>', sub: sub + (open ? ' · ' + plural(open, 'open seat') : ''), done: total > 0 && !rest && !open, open, total };
  },
  /* ---- media */
  health(ev) {
    if (typeof MACH === 'undefined' || !(App.M.boards || []).length) return [];
    const bd = C.schoolBoardOf(App.M, ev); if (!bd) return [];
    const L = MACH.list(); if (!L) return [];
    return (C.boardIsMachine(bd) ? [bd] : C.playbackLoaders(App.M, bd.key)).filter(b => C.boardHasCourier(b)).map(b => ({ b, h: C.playbackHealth(App.M, b, L, App.now(), App.tmp.machines && App.tmp.machines.error) })).filter(x => x.h.state === 'bad' || x.h.state === 'warn').map(x => x.b.name + ': ' + x.h.line);
  },
  media(ev, now) {
    const x = C.gameMedia(App.M, ev, now), bad = this.health(ev), ro = App.readOnly(); if (!x.any && !bad.length) return '';
    const body = bad.concat(x.warns).map(t => '<p class="gd-warn">' + icon('warn', 'ico-sm') + '<span>' + esc(t) + '</span></p>').join('') +
      x.items.map(m => '<div class="gd-line' + (m.on ? ' here' : '') + '"><button class="gd-tap" data-act="gdLoaded" data-kind="' + m.kind + '" data-keys="' + esc(m.keys.join(',')) + '" data-event="' + esc(ev.key) + '" data-on="' + (m.on ? '1' : '') + '" data-fid="gd-l-' + esc(m.key) + '" aria-pressed="' + m.on + '"' + (ro || m.all ? ' disabled' : '') + '><span class="gd-tick" aria-hidden="true">' + (m.on ? icon('check') : '') + '</span><span class="gd-name"><b>' + esc(m.label) + '</b></span></button></div>').join('');
    const n = x.warns.length + bad.length;
    return this.part('media', 'Media', body, { done: !x.left && !n, sub: [x.items.length ? (x.left ? (x.items.length - x.left) + ' of ' + x.items.length + ' loaded' : 'all loaded') : '', n ? plural(n, 'problem') : ''].filter(Boolean).join(' · ') });
  },
  /* ---- the run of show: the cue now, the next two, and a big Next */
  pos(ev) { const p = App.ui.gdCue; return p && p.ev === ev.key ? p : null; },
  cue(c, cls, tapTo) {
    const when = c.time || c.clock, bits = [c.media ? '▶ ' + c.media : '', c.display, c.audio, c.len].filter(Boolean).join(' · ');
    const inner = '<span class="gd-when">' + esc(when) + '</span><span class="gd-cue-t"><b>' + esc(c.seg) + '</b>' + (bits ? '<span>' + esc(bits) + '</span>' : '') + (c.notes ? '<span>' + esc(c.notes) + '</span>' : '') + '</span>';
    return tapTo ? '<button class="gd-cue ' + cls + '" data-act="gdCue" data-i="' + c.i + '" data-fid="gd-c-' + c.i + '"' + (cls === 'now' ? ' aria-current="step"' : '') + '>' + inner + '</button>' : '<div class="gd-cue ' + cls + '"' + (cls === 'now' ? ' aria-current="step"' : '') + '>' + inner + '</div>';
  },
  show(ev, now) {
    const R = C.gameCues(App.M, ev, now, this.pos(ev)); if (!R.cues.length) return '';
    const all = !!App.tmp.gdAllCues, cur = R.cues[R.cur], end = R.cur >= R.cues.length - 1; let sec = '';
    const list = all ? R.cues.map(c => { const h = c.section !== sec ? '<h3>' + esc(c.section) + '</h3>' : ''; sec = c.section; return h + this.cue(c, c.i === R.cur ? 'now' : c.i < R.cur ? 'past' : '', true); }).join('')
      : (cur ? this.cue(cur, 'now') : '') + R.cues.slice(R.cur + 1, R.cur + 3).map(c => this.cue(c, '')).join('');
    return this.part('show', 'Run of show', '<div class="gd-cues' + (all ? ' all' : '') + '">' + list + '</div>' + (C.gamePhase(ev, now) === 'before' ? '' : '<div class="gd-cue-b">' +
      '<button class="btn gd-back" data-act="gdCue" data-i="' + (R.cur - 1) + '" data-fid="gd-prev"' + (R.cur < 0 ? ' disabled' : '') + ' aria-label="Back one cue">' + icon('left') + '</button>' +
      '<button class="btn primary gd-next" data-act="gdCue" data-i="' + (R.cur + 1) + '" data-fid="gd-next"' + (end ? ' aria-disabled="true"' : '') + '>' + (end ? 'Last cue' : R.cur < 0 ? 'Start' : 'Next') + '</button></div>') +
      (R.cues.length > 3 ? '<button class="gd-link" data-act="gdAllCues" data-fid="gd-cues-all" aria-expanded="' + all + '">' + (all ? 'Show less' : 'See all ' + R.cues.length + ' cues') + '</button>' : ''), { sub: cur ? cur.section : '' });
  },
  /* ---- notes: a problem tonight, a note for next time */
  notes(ev, tag) { return C.notesFor(App.M, { eventKey: ev.key, tag }).slice().reverse(); },
  noteList(list) { return list.map(n => '<div class="gd-note"><p>' + esc(n.text) + '</p>' + (App.readOnly() ? '' : '<button class="gd-dots" data-act="noteEdit" data-key="' + esc(n.key) + '" data-fid="gd-n-' + esc(n.key) + '" aria-label="Change this note">' + icon('edit', 'ico-sm') + '</button>') + '</div>').join(''); },
  box(id, tag, label, ev) {
    return App.readOnly() ? '' : '<div class="gd-box"><input class="inp" id="' + id + '" data-draft data-fid="' + id + '" data-enter="gdNote" data-tag="' + tag + '" data-event="' + esc(ev.key) + '" maxlength="1000" autocomplete="off" enterkeyhint="done" placeholder="' + esc(label) + '" aria-label="' + esc(label) + '">' +
      '<button class="btn" data-act="gdNote" data-for="' + id + '" data-tag="' + tag + '" data-event="' + esc(ev.key) + '" data-fid="' + id + '-add">Add</button></div>';
  },
  problems(ev) { const L = this.notes(ev, C.GAME_PROBLEM_TAG); return this.part('problems', 'Problems', this.noteList(L) + this.box('gdProblem-' + ev.key, C.GAME_PROBLEM_TAG, 'What went wrong?', ev), { sub: L.length ? String(L.length) : '' }); },
  lastTime(ev) {
    const L = C.gameLastTime(App.M, ev); if (!L) return '';
    const long = L.notes.reduce((n, x) => n + x.text.length, 0) > 180, all = !!App.tmp.gdLast;
    return '<aside class="gd-last' + (long && !all ? ' cut' : '') + '"><b>From last time, ' + esc(C.fmtDate(L.ev.date)) + '</b>' + L.notes.slice().reverse().map(n => '<p>' + esc(n.text) + '</p>').join('') + (long ? '<button class="gd-link" data-act="gdMoreLast" data-fid="gd-last-more" aria-expanded="' + all + '">' + (all ? 'Show less' : 'Show all of it') + '</button>' : '') + '</aside>';
  },
  /* ---- after: attendance, hours, gear, next time */
  hours(ev, left, step, now) {
    const M = App.M, ro = App.readOnly(), all = !!App.tmp.gdAllHours; let same = 0, hid = 0;
    const shifts = ev.shifts.filter(s => !s.cancelled && C.attendanceOpen(s, now.slice(0, 10), false));
    const rows = shifts.map(s => {
      const list = Object.keys(C.gameWorkers(M, s)).map(k => ({ st: H.stu(k), c: C.credit(M, s, k) })).filter(x => x.c.recorded && !/^(Absent|Excused)$/.test(x.c.status)).sort((a, b) => a.st.name.localeCompare(b.st.name));
      const show = list.filter(x => { const odd = x.c.unsure || x.c.hours !== s.hours; if (!odd) same++; if (!odd && !all) hid++; return odd || all; });
      return (shifts.length > 1 && show.length ? '<h3>' + esc(s.distinct ? s.name : s.label) + '</h3>' : '') + show.map(x => this.stepper(s, x.st, x.c, ro)).join('');
    }).join('');
    const lens = shifts.map(s => s.hours).filter((h, i, a) => a.indexOf(h) === i);
    return this.part('hours', 'Hours', (hid ? '<p class="gd-none">' + plural(same, 'person', 'people') + ' worked the whole ' + (lens.length === 1 ? C.fmtHours(lens[0]).replace(/h$/, ' h') : 'shift') + '.</p>' : '') + rows +
      (hid || all ? '<button class="gd-link" data-act="gdAllHours" data-fid="gd-hours-all" aria-expanded="' + all + '">' + (all ? 'Show only the changes' : 'Change someone’s hours') + '</button>' : ''),
    { step, done: !left.att && !left.unsure && left.total > 0, sub: left.unsure ? plural(left.unsure, 'guess', 'guesses') + ' to check' : left.hours ? C.fmtHours(left.hours).replace(/h$/, ' h') + ' in all' : '' });
  },
  stepper(s, st, c, ro, name) {
    const d = ' data-shift="' + esc(s.key) + '" data-student="' + esc(st.key) + '"', id = esc(s.key + '-' + st.key), b = (v, l, a) => '<button class="gd-pm" data-act="gdHours"' + d + ' data-v="' + v + '" data-fid="gd-h' + (v < 0 ? 'm' : v > 0 ? 'p' : 'k') + '-' + id + '" aria-label="' + esc(a + ' for ' + st.name) + '">' + l + '</button>';
    return '<div class="gd-line gd-hr' + (c.unsure ? ' guess' : '') + '"><span class="gd-name"><b>' + esc(name || st.name) + '</b><span>' + esc([!name && c.status !== 'Present' ? c.status : '', c.unsure ? 'a guess' : ''].filter(Boolean).join(', ')) + '</span></span>' +
      (ro ? '<output>' + c.hours + '</output>' : b(-0.25, '−', 'Quarter hour less') + '<output>' + c.hours + '</output>' + b(0.25, '+', 'Quarter hour more') + (c.unsure ? b(0, icon('check', 'ico-sm'), 'These hours are right') : '')) + '</div>';
  },
  gear(ev, left, step) {
    if (!left.gearTotal) return '';
    const g = C.invGearCheck(App.M, ev.key), ro = App.readOnly();
    const body = g.items.map(x => { const ok = x.state === 'ok', bad = x.state && !ok, d = ' data-event="' + esc(ev.key) + '" data-key="' + esc(x.it.key) + '"';
      return '<div class="gd-line' + (ok ? ' here' : bad ? ' off' : '') + '"><button class="gd-tap" data-act="' + (bad ? 'invGearProblem' : 'invGearOk') + '"' + d + ' data-fid="gd-g-' + esc(x.it.key) + '" aria-pressed="' + ok + '"' + (ro ? ' disabled' : '') + '><span class="gd-tick" aria-hidden="true">' + (ok ? icon('check') : '') + '</span><span class="gd-name"><b>' + esc(x.it.name) + '</b><span>' + esc(bad ? x.text : x.it.tag || '') + '</span></span></button>' +
        (ro ? '' : '<button class="gd-dots" data-act="invGearProblem"' + d + ' data-fid="gd-gp-' + esc(x.it.key) + '" aria-label="Problem with ' + esc(x.it.name) + '">…</button>') + '</div>'; }).join('') +
      (left.gear > 1 && !ro ? '<button class="btn gd-all" data-act="invGearAll" data-event="' + esc(ev.key) + '" data-fid="gd-gear-all">' + (g.done ? 'The rest is fine' : 'All of it is fine') + '</button>' : '');
    return this.part('gear', 'Gear check', body, { step, done: !left.gear, sub: left.gear ? left.gear + ' of ' + left.gearTotal + ' to look over' : 'all looked over' });
  },
  wrap(ev, now, left) {
    const crew = this.crew(ev, now, { wrap: true }), held = document.getElementById('gdProblem-' + ev.key), probs = this.notes(ev, C.GAME_PROBLEM_TAG), next = this.notes(ev, C.GAME_NEXT_TAG); let n = 0;
    // one open at a time: the first with something left; the others are a line he can open
    const cur = left.att ? 'att' : left.unsure ? 'hours' : left.gear ? 'gear' : '', was = App.tmp.gdOpen || {}, dflt = {}; ['att', 'hours', 'gear'].forEach(k => { dflt[k] = k === cur; });
    App.tmp.gdOpen = Object.assign(dflt, was);
    try {
      return this.part('att', 'Attendance', crew.body, { step: ++n, done: !left.att && left.total > 0, sub: crew.sub }) +
        this.hours(ev, left, ++n, now) + this.gear(ev, left, left.gearTotal ? ++n : n) +
        this.part('next', 'For next time', (held && held.value ? this.box('gdProblem-' + ev.key, C.GAME_PROBLEM_TAG, 'What went wrong?', ev) : '') + (probs.length ? '<h3>Problems tonight</h3>' + this.noteList(probs) + (next.length ? '<h3>Notes</h3>' : '') : '') + this.noteList(next) + this.box('gdNext-' + ev.key, C.GAME_NEXT_TAG, 'What should you remember?', ev), {});
    } finally { App.tmp.gdOpen = was; }
  },
  html() {
    const now = App.now().slice(0, 16), D = this.days(), ev = this.ev(D);
    if (!ev) return '<div class="gd" data-gd><header class="gd-top"><div class="gd-title"><h1>No event coming up</h1></div><div class="gd-venue">The next one with a crew shows here by itself.</div></header></div>';
    const phase = C.gamePhase(ev, now), left = C.gameLeft(App.M, ev, now), top = this.hero(ev, D, phase, now, left);
    let body;
    if (phase === 'after') body = this.wrap(ev, now, left);
    else {
      const c = this.crew(ev, now), crew = this.part('crew', 'Crew', c.body, { done: c.done, sub: c.sub }), media = this.media(ev, now), show = this.show(ev, now), prob = this.problems(ev);
      body = phase === 'live' ? show + prob + crew + media : this.lastTime(ev) + (phase === 'pre' && c.done ? show + media + crew : crew + media + show) + (phase === 'pre' ? prob : '');
    }
    return '<div class="gd" data-gd="' + esc(ev.key) + '" data-gd-phase="' + phase + '">' + top + body + '</div>';
  },
  /** While the page is up: the countdown, the cue and the part of the night follow the clock. Never under his thumb, a window or a typed word. */
  watch() { if (!this.iv) this.iv = setInterval(() => this.tick(), 15000); },
  tick() {
    if (App.ui.tab !== 'game' || !App.M) { clearInterval(this.iv); this.iv = null; return false; }
    const a = document.activeElement;
    if (document.hidden || UI.pointerDown || $('#overlay') || $('#pop') || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#main')) || $$('#main [data-draft]').some(x => x.value)) return false;
    if (this.html() === this.drawn) return false;
    App.rebuild(); UI.render(); return true;
  },
  /** The app opening: once, as the first screen is drawn. When the last visit's copy was drawn first and he has moved since, he stays where he is. */
  land(copy) {
    if (this.landed || location.hash.slice(1) || App.ui.tab !== 'home' || (!copy && $('#main h1') && window.scrollY > 0) || $('#overlay') || !this.landHere()) return;
    this.landed = true; LAND.quiet = true; UI.setMode('sched'); App.ui.tab = 'game'; LAND.quiet = false;
  },
  /** On a phone, the app opens here from 3 hours before call until the event is over (an address that names a screen still wins). */
  landHere() {
    if (window.innerWidth > 720) return false;
    const D = this.days(), x = D.list.find(y => y.ev.key === D.pick), now = App.now().slice(0, 16);
    return !!x && (x.phase === 'pre' || x.phase === 'live' || (x.phase === 'before' && !!x.t.call && C.hoursBetween(now, x.t.call) <= 3));
  },
  /** Today's line on the day of an event, and while one is still to wrap up. */
  line() {
    const now = App.now().slice(0, 16), D = this.days(), x = D.list.find(y => y.ev.key === D.pick); if (!x || App.readOnly()) return '';
    const wrap = x.phase === 'after'; if (wrap ? !C.gameLeft(App.M, x.ev, now).any : x.day > now.slice(0, 10)) return '';
    return '<button class="gd-line-in" data-act="gdOpenEvent" data-event="' + esc(x.ev.key) + '" data-fid="gd-open">' + icon('stadium') + '<span><b>' + (wrap ? 'Wrap up ' : 'Game day: ') + esc(x.ev.name) + '</b>' + (wrap || !x.t.call ? '' : ' <span class="muted">call ' + esc(this.hhmm(x.t.call)) + '</span>') + '</span>' + icon('right', 'ico-sm') + '</button>';
  },
  /* ---- the sheets: one person, one seat */
  sheet(title, sub, body, foot) {
    const a = document.activeElement, fid = a && a.closest('#overlay') ? a.dataset.fid : '';  // redrawn after a tap in it: the cursor stays on that button
    UI.modal('<div class="modal-h" data-gd-sheet><div><div class="modal-t">' + esc(title) + '</div><div class="muted">' + esc(sub) + '</div></div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' + body + '</div>' + (foot ? '<div class="modal-f">' + foot + '</div>' : ''), { tag: 'gd' });
    const b = fid && $('#overlay [data-fid="' + cssv(fid) + '"]'); if (b) b.focus();
  },
  personSheet(shKey, k) {
    const M = App.M, s = M.shiftByKey[shKey], on = s && C.gameWorkers(M, s)[k]; if (!on) { UI.closeModal(); return; }
    const now = App.now().slice(0, 16), st = H.stu(k), m = this.mark(s, k), can = C.attendanceOpen(s, now.slice(0, 10), false), c = C.credit(M, s, k), d = ' data-shift="' + esc(shKey) + '" data-student="' + esc(k) + '"';
    const timed = m === 'Late' || m === 'Left early', swap = s.mode !== 'Everyone' && String(s.end) > now ? on : [];
    this.sheet(st.name, this.roles(s, on), (can ? '<div class="gd-marks" role="group" aria-label="Attendance">' + C.ATT_MARKS.map(x => '<button class="' + (m === x ? 'on' : '') + '" data-act="gdMark"' + d + ' data-v="' + x + '" data-fid="gd-mk-' + x + '" aria-pressed="' + (m === x) + '">' + (x === 'Present' ? 'Here' : x) + '</button>').join('') + '</div>' : '') +
      (can && timed ? this.stepper(s, st, c, false, 'Hours worked') : '') +
      swap.map(r => '<button class="btn gd-all" data-act="gdSwap"' + d + ' data-role="' + esc(r) + '">Find someone else for ' + esc(H.role(r).name) + '…</button>').join('') + (!can && !swap.length ? '<p class="gd-none">Attendance opens on the day.</p>' : ''),
    timed ? '<button class="btn primary" data-act="closeModal">Done</button>' : '');
  },
  seatSheet(shKey, role) {
    const M = App.M, s = M.shiftByKey[shKey]; if (!s) return;
    const all = C.coverCandidates(M, s, role, '', App.SK), more = App.tmp.gdMore === shKey + '|' + role, list = more ? all : all.slice(0, 8);
    this.sheet(H.role(role).name, all.length ? 'Who can fill in? Said yes first.' : '', list.map(x => '<div class="gd-line"><button class="gd-tap" data-act="gdPlace" data-shift="' + esc(shKey) + '" data-role="' + esc(role) + '" data-student="' + esc(x.key) + '">' + dot(x.code) + '<span class="gd-name"><b>' + esc(x.name) + '</b><span>' +
      esc([x.code === 'A' ? 'Available' : 'No answer', x.skill && !/^(Unavailable|Open)$/.test(x.skill) ? x.skill : x.canDo ? '' : 'hasn’t learned it', x.sameDay ? 'also works today' : ''].filter(Boolean).join(' · ')) + '</span></span></button></div>').join('') +
      (all.length > list.length ? '<button class="gd-link" data-act="gdSeatMore" data-shift="' + esc(shKey) + '" data-role="' + esc(role) + '">Show ' + (all.length - list.length) + ' more</button>' : '') + (all.length ? '' : '<p class="gd-none">Everyone else is busy or said no.</p>'));
  }
};

Views.game = {
  render() { const D = GD.days(), ev = GD.ev(D); if (ev) GD.show_(ev, D); return (GD.drawn = GD.html()); },
  after() {
    GD.watch(); const f = App.tmp.gdFocus; App.tmp.gdFocus = '';  // the button pressed is gone (a seat filled, everyone marked): the keyboard goes to its part's title
    if (f && UI.inputKind === 'key') setTimeout(() => { const a = document.activeElement, h = $('[data-gd-part="' + f + '"] .gd-h'); if (h && (!a || a === document.body)) { h.tabIndex = h.tagName === 'BUTTON' ? 0 : -1; h.focus(); } }, 0);
  }
};

Object.assign(Act, {
  gdEvent(el) { App.tmp.gdAt = { key: el.value, hot: GD.days().hot, day: App.now().slice(0, 10) }; App.tmp.gdOpen = {}; App.tmp.gdAllCues = App.tmp.gdAllHours = false; el.blur(); UI.render(); window.scrollTo(0, 0); },
  gdOpenEvent(el) { App.tmp.gdAt = { key: el.dataset.event, hot: GD.days().hot, day: App.now().slice(0, 10) }; App.tmp.gdOpen = {}; UI.goTo({ tab: 'game' }); },
  gdMoreLast() { App.tmp.gdLast = !App.tmp.gdLast; UI.render(); },
  gdFold(el) { App.tmp.gdOpen = Object.assign({}, App.tmp.gdOpen, { [el.dataset.v]: !el.dataset.on }); UI.render(); },
  gdAllCues() { App.tmp.gdAllCues = !App.tmp.gdAllCues; UI.render(); },
  gdAllHours() { App.tmp.gdAllHours = !App.tmp.gdAllHours; UI.render(); },
  /** One tap: here. A tap on someone here takes the mark off again. */
  gdHere(el) { Act.attSet({ dataset: { shift: el.dataset.shift, student: el.dataset.student, v: 'Present' } }); },
  gdAll(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift]; if (!s) return;
    const rest = C.attendanceCount(M, s).rest, now = App.now(); if (!rest.length) return;
    App.tmp.gdFocus = $('[data-gd-part="crew"]') ? 'crew' : 'att';
    if (Store.commit('Mark ' + plural(rest.length, 'student') + ' present', tx => rest.forEach(k => tx.put('Attendance', C.attendanceRow(null, s, k, M.year, 'Present', now))))) UI.toast(plural(rest.length, 'student') + ' marked here.', '', 5000, { label: 'Undo' });
  },
  gdPerson(el) { GD.personSheet(el.dataset.shift, el.dataset.student); },
  gdMark(el) {
    const d = el.dataset; Act.attSet(el);
    if (/^(Late|Left early)$/.test(GD.mark(App.M.shiftByKey[d.shift], d.student))) GD.personSheet(d.shift, d.student); else UI.closeModal();
  },
  /** A quarter hour less or more; 0 keeps the hours shown (a guess he agrees with). The whole shift is kept blank, so it follows the shift. */
  gdHours(el) {
    const M = App.M, d = el.dataset, s = M.shiftByKey[d.shift]; if (!s) return;
    const c = C.credit(M, s, d.student), v = Math.max(0, Math.min(24, Math.round((c.hours + Number(d.v)) * 100) / 100)), whole = v === s.hours && c.status === 'Present' && !(M.workLog[s.key + '|' + d.student] || []).length;
    Act.attHours({ dataset: { shift: d.shift, student: d.student }, value: whole ? '' : String(v) });
    if (UI.modalIs('gd')) GD.personSheet(d.shift, d.student);
  },
  gdSeat(el) { App.tmp.gdMore = ''; GD.seatSheet(el.dataset.shift, el.dataset.role); },
  gdSeatMore(el) { App.tmp.gdMore = el.dataset.shift + '|' + el.dataset.role; GD.seatSheet(el.dataset.shift, el.dataset.role); },
  gdPlace(el) { const d = el.dataset; App.tmp.gdFocus = 'crew'; UI.closeModal(); return Act._place(d.shift, d.role, d.student, null); },
  /** Someone isn't coming: a name students saw asks who covers (COVER), else the seat opens and the list of who can fill it comes up. */
  gdSwap(el) {
    const M = App.M, d = el.dataset, a = C.crewOf(M, M.shiftByKey[d.shift]).filter(x => x.student === d.student && x.role === d.role)[0]; if (!a) return;
    if (a.locked) { UI.toast(H.stu(a.student).name + ' is locked in this seat. Unlock it on Schedule first.', 'err'); return; }
    UI.closeModal();
    if (COVER.posted(a)) return COVER.ask(a).then(() => UI.render());
    if (Store.commit('Remove ' + H.stu(a.student).name + ' to replace', tx => H.unassign(tx, a.key))) { UI.toast(H.role(a.role).name + ' is open.', '', 6000, { label: 'Undo' }); App.tmp.gdMore = ''; GD.seatSheet(a.shift, a.role); }
  },
  gdLoaded(el) {
    const d = el.dataset, on = !d.on;
    if (d.kind === 'set') Act.bdSeasonLoaded({ dataset: { key: d.keys }, checked: on }); else Act.bdOnBoard({ dataset: { keys: d.keys }, checked: on });
  },
  gdCue(el) {
    const now = App.now().slice(0, 16), D = GD.days(), ev = GD.ev(D); if (!ev) return;
    const R = C.gameCues(App.M, ev, now, GD.pos(ev)), i = Math.max(-1, Math.min(R.cues.length - 1, Number(el.dataset.i)));
    App.ui.gdCue = { ev: ev.key, i, seg: i < 0 ? '' : R.cues[i].seg, auto: R.auto }; App.persistUI(); UI.render();
    if (App.tmp.gdAllCues) { const c = $('.gd-cue.now'); if (c) c.scrollIntoView({ block: 'center' }); }
  },
  gdNote(el) {
    const box = el.dataset.for ? document.getElementById(el.dataset.for) : el, text = box ? box.value.trim() : ''; if (!text) { if (box) box.focus(); return; }
    const was = box.value; box.value = '';
    const n = Store.commit('Add a note', tx => tx.put(NOTE.TABLE, C.noteRow({ key: H.newKey(NOTE.TABLE), text, tags: [el.dataset.tag], eventKey: el.dataset.event, studentKey: '', year: App.M.year, now: App.now() })));
    if (!n) box.value = was;
  }
});
['gdHere', 'gdAll', 'gdPerson', 'gdMark', 'gdHours', 'gdSeat', 'gdPlace', 'gdSwap', 'gdLoaded', 'gdNote'].forEach(a => EDIT_ACTS.add(a));
