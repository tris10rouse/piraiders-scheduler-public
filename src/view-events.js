/* 2.100.1 (backlog B-01): the Ends after midnight? question says how long the event runs. */
/* 2.81.0: Rolls over Same date / Date to be set / No (1996); no prep Owner (1998). */
/* 2.75.0 (R-95, 1983): Rolls over next year: Yes, same weekday / Yes, same date / No. */
/* 2.72.0 (R-74 rung 8): the gear check panel (INV.gearPanel) under Attendance on a crew event that is over. */
/* 2.67.0 (R-88): a Board part on every event’s details (src/view-board.js); a Board only event opens in the Media Router. */
/* Events tab: event details, shifts, prep checklist, field trip paperwork and attendance.
 * 2.52.0 (his Nov 3 notes): the boxes in four groups, Crew call and Crew done (crewBox, shCrew), dates and times save when you leave the box (data-hold), Grid · List · Calendar · Attendance, prepGo.
 * 2.47.0 (R-65, 1379): a game filmed on its own is a two-column card in the List: time and sign-up on a line under the name (.ev-ind).
 * 2.43.0 (R-61, 1248, 1286): Trains positions on a training day (matches the Sheet's words in any case; the note shows 2 decimals).
 * 2.42.0 (R-30, 1249): a Big game tick on crew events.
 * 2.40.0 (R-52, R-58): the Contacts panel and Rolls over on an event; attendance marks use Core.attendanceRow (shared with Schedule › Shift).
 * 2.38.0 (R-34, R-51): the Files panel under an event (FILES.panel), a paperclip and the school stripe on List items, files in the pop-up.
 * 2.37.0 (R-47): Independent filming training, a tick on a crew event's details.
 * 2.33.0 (R-39): an independent game's tag on the List says who has it (the student, a substitute waiting, Open or Not offered).
 * 2.12.0 (R-04 + R-17): a switch for List, Grid (view-evgrid.js) and Calendar (view-evcal.js); EvEdit checks and applies a
 * change of date or time everywhere (the details, the Grid, the pop-up, a drag) and asks first when students already saw it.
 * 2.12.1: the details wait for you to finish typing a date or time; the pop-up keeps your other changes when you keep the old date; Schedule follows a moved shift.
 * 2.12.2: the move warning in three parts; Go back saves nothing and returns you to what you typed (EvEdit.goBack).
 * 2.13.0: independent filming games (no crew shift) in New event and the details.
 * 2.21.0 (R-28): New event uses the type’s usual start and length (623); the Automatic channel comes from the schools list (625). */
'use strict';

/* ================================================================ EvEdit: one way to change an event's date or times (2.12.0) */
const EvEdit = {
  /** Check and apply a change. target: { event: key, fields } or { shift: key, fields }. opts: { label, noAsk }.
   * Resolves true once applied (a draft until Save to Sheet). */
  apply(target, opts) {
    // Save (Ctrl+S) waits for an edit still being checked, so the box you were typing in is saved too.
    const p = EvEdit._apply(target, opts); EvEdit.inflight = p;
    p.then(() => { if (EvEdit.inflight === p) EvEdit.inflight = null; }, () => { if (EvEdit.inflight === p) EvEdit.inflight = null; });
    return p;
  },
  inflight: null,
  /** 2.23.0 bug-check (685, 686): renaming an event, or changing its opponent or type, can't make it a JV, freshman or away game. */
  notOurs(ev, f) {
    if (!ev || ev.cancelled || !['Event Name', 'Away School', 'Event Type'].some(k => k in f)) return '';
    const pick = (k, v) => k in f ? String(f[k] === undefined || f[k] === null ? '' : f[k]) : v;
    if (C.notOurGame({ name: ev.name, away: ev.away, type: ev.type }, App.M)) return '';  // already flagged by Data check: let you fix it one box at a time
    const name = pick('Event Name', ev.name), why = C.notOurGame({ name, away: pick('Away School', ev.away), type: pick('Event Type', ev.type) }, App.M);
    return why ? name + ' would look like ' + why + '. PiRaiders never schedules JV, freshman or away games.' : '';
  },
  async _apply(target, opts) {
    opts = opts || {};
    const M = App.M, f = Object.assign({}, target.fields || {});
    const ev = target.event ? M.eventByKey[target.event] : (M.shiftByKey[target.shift] || {}).event;
    if (!ev) { UI.toast('That event no longer exists.', 'err'); return false; }
    const no = target.event ? EvEdit.notOurs(ev, f) : ''; if (no) { UI.toast(no, 'err', 9000); return false; }
    if (target.event) {
      if (!await EvEdit.check(ev, f)) return false;
    }
    const plan = C.planMove(Store.work, M, { event: target.event, shift: target.shift, fields: f });
    if (!plan.impact) return false;
    if (plan.impact.ask && !opts.noAsk && !await EvEdit.ask([plan.impact])) return false;
    if (App.ui.shiftKey && ev.shifts.some(s => s.key === App.ui.shiftKey)) App.tmp.followShift = App.ui.shiftKey;
    const label = opts.label || (target.event ? 'Edit ' + ev.name + ': ' + Object.keys(f).join(', ') : 'Edit shift: ' + Object.keys(f).join(', '));
    const n = Store.commit(label, tx => {
      plan.patches.forEach(p => tx.patch(p.table, p.key, p.fields));
      if (target.event && 'Event Name' in f) ev.shifts.forEach(s => { if (!s.distinct || C.norm(s.name) === C.norm(ev.name)) tx.patch('Shifts', s.key, { 'Shift Name': f['Event Name'] }); });
    });
    if (!n) return false;
    EvEdit.after([plan.impact], opts);
    return true;
  },
  /** Several at once (the Grid's Move by N days and Set…): one question, one Undo step. */
  async applyMany(targets, label) {
    const M = App.M, plans = [];
    EvEdit._night = false;  // one "Ends after midnight?" for the whole batch
    for (const t0 of targets) {
      const t = Object.assign({}, t0, { fields: Object.assign({}, t0.fields) }), ev = t.event ? M.eventByKey[t.event] : null;
      const no = EvEdit.notOurs(ev, t.fields); if (no) { UI.toast(no, 'err', 9000); return false; }
      if (ev && !await EvEdit.check(ev, t.fields, true)) return false;  // check cleans the fields; the plan uses the cleaned ones (decision 332)
      const p = C.planMove(Store.work, M, t); if (p.impact) plans.push({ t, p, ev });
    }
    const ask = plans.filter(x => x.p.impact.ask).map(x => x.p.impact);
    if (ask.length && !await EvEdit.ask(ask)) return false;
    const n = Store.commit(label, tx => plans.forEach(x => {
      x.p.patches.forEach(p => tx.patch(p.table, p.key, p.fields));
      if (x.ev && 'Event Name' in x.t.fields) x.ev.shifts.forEach(s => { if (!s.distinct || C.norm(s.name) === C.norm(x.ev.name)) tx.patch('Shifts', s.key, { 'Shift Name': x.t.fields['Event Name'] }); });
    }));
    if (n) EvEdit.after(plans.map(x => x.p.impact), {});
    return !!n;
  },
  /** The rules every event edit keeps: a name, a date and both times; a date outside the school year and an end after
   * midnight are asked about. Changes f in place (times as HH:MM). many: skip the questions already asked once. */
  async check(ev, f, many) {
    const M = App.M;
    ['Event Start', 'Event End', 'Broadcast Start Override', 'Broadcast End Override'].forEach(k => { if (f[k]) f[k] = C.normTime(f[k]); });
    ['Event Name', 'Away School'].forEach(k => { if (k in f) f[k] = C.cleanText(f[k]); });  // no leading = + - @ (decision 332)
    if ('Event Name' in f && !String(f['Event Name']).trim()) { UI.toast('An event needs a name.', 'err'); return false; }
    if (ev.independent && f['Event Start'] && C.isTime(f['Event Start']) && !f['Event End'] && !C.isTime(ev.end)) f['Event End'] = C.addMin('2000-01-01T' + f['Event Start'], C.gameLen(App.M, ev)).slice(11, 16);  // a start alone gets the sport's game length (2.21.0, decision 624)
    if (ev.independent && 'Event End' in f && !('Event Start' in f) && !C.isTime(ev.start)) { UI.toast('Type the start first: the end is the game length after it.', 'err'); return false; }
    if (['Event Date', 'Event Start', 'Event End'].some(k => k in f && !f[k])) { UI.toast('An event needs a date, a start and an end.', 'err'); return false; }  // your call on 416: a time is required when you type one in
    if ('Event Date' in f && !C.isDate(f['Event Date'])) { UI.toast('That isn’t a date.', 'err'); return false; }
    if (['Event Start', 'Event End'].some(k => k in f && !C.isTime(f[k]))) { UI.toast('That isn’t a time.', 'err'); return false; }
    const y = M.yearRow, v = f['Event Date'];
    if (v && y['First Day'] && y['Last Day'] && (v < y['First Day'] || v > y['Last Day']) &&
      (many || !await UI.confirm('Outside ' + M.year + '?', C.fmtDate(v, { year: true }) + ' is outside this school year (' + C.fmtDate(y['First Day'], { year: true }) + ' – ' + C.fmtDate(y['Last Day'], { year: true }) + '). Keep it anyway?', 'Keep date'))) {
      if (many) UI.toast(ev.name + ': ' + C.fmtDate(v, { year: true }) + ' is outside ' + M.year + '.', 'err');
      return false;
    }
    if ('Event Start' in f || 'Event End' in f) {
      const st = 'Event Start' in f ? f['Event Start'] : ev.start, en = 'Event End' in f ? f['Event End'] : ev.end;
      if (C.isTime(st) && C.isTime(en) && C.timeMin(en) === C.timeMin(st)) { UI.toast('The event starts and ends at the same time. Fix the end time.', 'err'); return false; }
      if (C.isTime(st) && C.isTime(en) && C.timeMin(en) < C.timeMin(st) && !(C.timeMin(ev.end) < C.timeMin(ev.start)) && !(many && EvEdit._night) &&
        !(EvEdit._night = await UI.confirm('Ends after midnight?', 'Ending at ' + C.fmtTime(en) + ' with a ' + C.fmtTime(st) + ' start means the event runs into the next day (' + C.fmtHours((C.timeMin(en) + 1440 - C.timeMin(st)) / 60) + '). Is that right?', 'Yes, overnight'))) return false;
    }
    return true;
  },
  /** The question before a move that students already saw (decisions 309–310). Resolves true to go ahead. */
  /** 2.12.2: one warning with three parts (what you're changing, what students already saw, what to do after) and two
   * buttons. Go back saves nothing and returns you to what you typed; Confirm change saves, and the follow-ups go on
   * Home's To-do list until they're done. Enter = Go back, so a stray key never confirms. */
  ask(impacts) {
    const M = App.M, one = impacts.length === 1, im = impacts[0];
    const title = one ? 'Students already saw ' + im.name : 'Students already saw ' + plural(impacts.length, 'of these events', 'of these events');
    const sums = impacts.map(x => Object.assign({ name: x.name }, C.moveSummary(M, x)));
    const ul = (items, cls) => items.length ? '<ul class="mv-list' + (cls ? ' ' + cls : '') + '">' + items.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '';
    const after = []; sums.forEach(x => x.after.forEach(l => { if (after.indexOf(l) < 0) after.push(l); }));
    const body = (one ? '<p class="mv-h">You’re changing</p>' + ul(sums[0].changes) + '<p class="mv-h">Students already saw it</p>' + ul(sums[0].touches) :
      sums.slice(0, 8).map(x => '<p class="mv-h">' + esc(x.name) + '</p>' + ul(x.changes) + ul(x.touches, 'muted')).join('') + (sums.length > 8 ? '<p class="muted">…and ' + (sums.length - 8) + ' more.</p>' : '')) +
      (after.length ? '<p class="mv-h">If you confirm, you’ll need to</p>' + ul(after) + '<p class="muted" style="margin:4px 0 0;font-size:13px">These go on Home’s To-do list until they’re done.</p>' : '') +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Changed it by mistake? <b>Go back</b> saves nothing and puts you back where you were typing.</p>';
    return new Promise(res => {
      UI.modal('<div class="modal-h"><div class="modal-t">' + icon('warn') + ' ' + esc(title) + '</div></div><div class="modal-b">' + body + '</div>' +
        '<div class="modal-f"><button class="btn" data-act="modalNo" autofocus>Go back</button><button class="btn primary" data-act="modalYes">Confirm change</button></div>', { wide: true });
      UI._resolve = res;
    });
  },
  /** Leaving a box Go back filled saves it again (and asks again); Esc puts the saved value back. */
  _pendingWired: (() => {
    document.addEventListener('focusout', e => {
      const x = e.target; if (!x || !x.dataset || x.dataset.pending !== '1' || $('#overlay')) return;
      delete x.dataset.pending; x.classList.remove('unsaved');
      if (x.value !== x.defaultValue && x.isConnected) x.dispatchEvent(new Event('change', { bubbles: true }));
    }, true);
    document.addEventListener('keydown', e => {
      const x = e.target; if (e.key !== 'Escape' || !x || !x.dataset || x.dataset.pending !== '1') return;
      e.preventDefault(); e.stopPropagation(); delete x.dataset.pending; x.classList.remove('unsaved'); x.value = x.defaultValue; x.title = '';
    }, true);
    return true;
  })(),
  /** Go back (2.12.2): put what you typed back in its box, not saved, with the cursor in it. Leaving the box saves it again
   * (and asks again); Esc puts the old value back. */
  goBack(fid, value) {
    setTimeout(() => {
      let x = fid && !$('#overlay') && $('[data-fid="' + cssv(fid) + '"]'); if (!x) return;
      if (x.classList.contains('cell')) x = CELL.open(x, { list: false });  // R-136 part 3: a Grid cell opens its box again for what you typed
      if (!x || x.value === value) return;
      x.value = value; x.dataset.pending = '1'; x.classList.add('unsaved'); x.title = 'Not saved. Leave the box to try again, or press Esc to put it back.';
      x.focus(); if (x.select && x.type !== 'date' && x.type !== 'time') x.select();
    }, 0);
  },
  /** After a move: a toast with Undo, Change notice (a published month) and Email the crew (decision 315). Never sends anything. */
  after(impacts, opts) {
    const moved = impacts.filter(x => x && x.changed); if (!moved.length || (opts && opts.quiet)) return;
    if (moved.every(x => x.quiet)) { UI.toast((moved.length === 1 ? moved[0].name + ': times corrected' : plural(moved.length, 'event') + ' corrected') + '. Planned hours update.' + EvEdit.keep(), '', 7000, [{ label: 'Undo' }]); return; }  // 2.36.0 (R-49): over or underway
    const M = App.M, months = [], crew = [];
    moved.forEach(x => { x.published.forEach(m => { if (months.indexOf(m) < 0) months.push(m); }); x.crew.forEach(k => { if (crew.indexOf(k) < 0) crew.push(k); }); });
    const what = moved.length === 1 ? moved[0].name + ' now ' + (moved[0].shifts[0] ? moved[0].shifts[0].to : C.fmtDate(moved[0].toDate)) : plural(moved.length, 'event') + ' moved';
    const acts = [{ label: 'Undo' }];
    if (months.length) acts.push({ label: 'Change notice', run: () => { if (App.M.months.indexOf(months[0]) >= 0) App.ui.month = months[0]; Act.goExport({ dataset: { v: 'notice' } }); } });
    if (crew.length) acts.push({ label: 'Email the crew', run: () => EvEdit.emailCrew(moved, crew) });
    UI.toast(what + '.' + EvEdit.keep(), '', 9000, acts);
  },
  /** Backlog B-08: " Save to keep it." only when it isn't already saving (Ctrl+S pressed while the move question was open saves it next). */
  keep() { return App.saveSoon || App.busy ? ' Saving now.' : Store.pending.size ? ' Save to keep it.' : ''; },
  /** The message composer with the crew on Bcc and the change written out. Nothing goes until you press Send. */
  emailCrew(moved, crew) {
    const lines = moved.map(x => x.shifts.map(s => s.label + ': now ' + s.to + ' (was ' + s.from + ').').join('\n')).join('\n');
    Compose.open({ purpose: 'Students', month: App.ui.month, since: '9999', title: 'Email the crew · ' + (moved.length === 1 ? moved[0].name : plural(moved.length, 'event')), body: null, students: crew,
      copy: 'Copy text', email: 'Email the crew', defaults: (() => { const T = C.msgText(App.M.settings, 'moved'), v = { program: String(App.M.settings['Program Name'] || 'PiRaiders'), event: moved.length === 1 ? moved[0].name : '' };  // 2.22.0 (decision 617); several events: no name, as before ("PiRaiders schedule change")
        return { subject: C.fillMsg(T.subject, v).replace(/[\s:·–-]+$/, '').trim(), intro: [C.fillMsg(T.above, v).trim(), lines, C.fillMsg(T.below, v).trim()].filter(Boolean).join('\n\n'), closing: '' }; })() });
  },
  /** One event's problems for its details and pop-up: It’s fine, and Show again for hidden ones. */
  problemsNote(ev) {
    const ps = (C.eventProblems(App.M, true)[ev.key] || []);
    if (!ps.length) return '';
    const live = ps.filter(p => !p.hidden), hid = ps.filter(p => p.hidden);
    // 2.34.0 (R-37): each problem gets its Fix or Choose buttons here too (decision 1002).
    const fixBtns = p => UI.inScope(ev) ? FIX.buttons({ src: 'grid', id: 'ev:' + ev.key + '|' + p.id, fx: C.fixFor(App.M, Object.assign({ ref: p.shift || ev.key }, p)) }) : '';
    return (live.length ? '<div class="note warn ev-probs">' + live.map(p => '<div class="row" style="gap:8px 8px"><span style="flex:1 1 260px">' + esc(p.text) + '</span>' + fixBtns(p) + '<button class="btn xs ghost" data-act="chkHide" data-event="' + esc(ev.key) + '" data-check="' + esc(p.id) + '" title="Hide this one problem on this event">It’s fine</button></div>').join('') + '</div>' : '') +
      (hid.length ? '<div class="muted ev-probs-hid" style="font-size:13px">' + plural(hid.length, 'problem') + ' marked It’s fine: ' + hid.map(p => esc(p.name || p.code) + ' <button class="btn xs ghost" data-act="chkShow" data-event="' + esc(ev.key) + '" data-check="' + esc(p.id) + '">Show again</button>').join(' ') + '</div>' : '');
  }
};

Views.events = {
  /** The page head every Events view shares: List, Grid, Calendar (2.12.0). */
  head(extra, find, quiet) {  // quiet (2.86.0, 2259): the event page under it has the screen's blue button, so New event is outlined
    const ind = App.ui.mode === 'ind', v = App.ui.evView || (ind ? 'ind' : 'grid');  // 2.16.0: Independent › Games has Pick games first
    // R-158 part 1 (3070): on Crews' Events the views are the tab row (EVT_VIEWS); Independent › Games keeps its switch here
    if (ind) return this.indHead(v, extra, find, quiet);
    const un = Views.events.unstaffed();
    return '<div class="page-head"><h1 class="page-title">' + (ind ? 'Games' : 'Events') + '</h1>' + (ind ? '<div class="seg" role="group" aria-label="View">' +
      [['ind', 'Pick games']].concat([['grid', 'Grid'], ['list', 'List'], ['cal', 'Calendar']]).map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="evView" data-v="' + esc(k) + '" aria-pressed="' + (v === k) + '">' + l + '</button>').join('') + '</div>' : '') +
      (extra || '') + '<span class="grow"></span>' + (find || '') + un.btn +
      // B-10 (IN-9): Import games… (and Paste rows instead… inside it) on every Games view, not only the Grid's tool row
      (ind && v !== 'grid' && !App.readOnly() ? '<button class="btn sm ghost" data-act="gImport" data-fid="indImport">' + icon('drive', 'ico-sm') + 'Import games…</button>' : '') + (v === 'list' ? '<button class="btn sm ghost" data-act="jumpNow" title="The ' + (ind ? 'game' : 'event') + ' happening now, or the next one">' + icon('clock', 'ico-sm') + (ind ? 'Show the next game' : 'Show the next event') + '</button>' : '') + (  // 2.103.0 (R-121 part 2, 2582): Board left Events for a place of its own (Views.board.head)
        '<button class="btn' + (quiet ? '' : ' primary') + '" data-act="newEvent"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('plus') + (ind ? 'New game' : 'New event') + '</button></div>') +
      (ind ? Views.events.footageNote() : un.list);  // 2.95.3 (R-119 #9, 2456)
  },
  /** R-45 part 1b (3733): Independent › Games' one title row. Games, the view switch, then … and New game at the top right on all four
   * views (Import games… and, on List, Show the next game are under the …; the Grid keeps Import games… on its tool row); a view's own
   * pickers and Find a game go on the line under it, so New game never moves down when they don't fit beside it. */
  indHead(v, extra, find, quiet) {
    const ro = App.readOnly(), items = (v !== 'grid' && !ro ? 1 : 0) + (v === 'list' ? 1 : 0);
    const more = items ? '<button class="btn sm icon-only" data-act="indHeadMore" data-fid="indHeadMore" aria-haspopup="true" aria-label="More for Games" title="' + (v === 'list' ? 'Import games…, Show the next game' : 'Import games…') + '">…</button>' : '';
    const sub = (extra || '') + (find || '');
    return '<div class="page-head" data-ind-head><h1 class="page-title">Games</h1><div class="seg" role="group" aria-label="View">' +
      [['ind', 'Pick games'], ['grid', 'Grid'], ['list', 'List'], ['cal', 'Calendar']].map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="evView" data-v="' + esc(k) + '" aria-pressed="' + (v === k) + '">' + l + '</button>').join('') + '</div>' +
      '<span class="grow"></span>' + more + FILMERS.btn() +  // Q-035: Ask for filmers… beside New game
      '<button class="btn' + (quiet ? '' : ' primary') + '" data-act="newEvent" data-fid="indNewGame"' + (ro ? ' disabled' : '') + '>' + icon('plus') + 'New game</button>' +
      (sub ? '<div class="ph-sub">' + (extra || '') + '<span class="grow"></span>' + (find || '') + '</div>' : '') + '</div>' + Views.events.footageNote();
  },
  /** 2.95.3 (R-119 #9, 2456): a game's footage folder in Drive, where one is known (its row's Footage Folder ID). */
  footLink(e) {
    return e.footage ? '<a class="icon-btn sm ev-foot" href="https://drive.google.com/drive/folders/' + esc(e.footage) + '" target="_blank" rel="noopener" data-foot="' + esc(e.key) + '" aria-label="' + esc('Footage folder: ' + e.name) + '" title="Footage folder (Drive)">' + icon('drive', 'ico-sm') + '</a>' : '';
  },
  /** R-155 part 1 (3313–3320): the drop-offs placed on a game: where, when, how much, who placed it; Open in Drive and Not this game. */
  dropLines(ev) {
    const M = App.M, f = C.dropFootage(M)[ev.key], ro = App.readOnly(); if (!f) return '';
    return '<div class="stack" style="gap:4px" data-drop-lines="' + esc(ev.key) + '"><div><b>Dropped off</b> <span class="muted">' + esc(plural(f.files, 'file') + ', ' + C.dropSize(f.bytes)) + '</span></div>' +
      f.drops.map(d => '<div class="drop-line ds-2" data-drop="' + esc(d.key) + '"><span class="grow">' + esc(C.dropLine(M, d)) + '</span><span class="row" style="gap:8px">' + Views.events.dropOpen(d) +
        (ro ? '' : '<button class="btn sm" data-act="dropNotThis" data-key="' + esc(d.key) + '">Not this game</button>') + '</span></div>').join('') + '</div>';
  },
  /** A drop-off in Drive (a folder or a file); the preview's made-up ones say what the app would do. */
  dropOpen(d) {
    if (/^demo-/.test(d.id)) return '<button class="btn sm" data-act="dropOpen" data-id="' + esc(d.id) + '">Open in Drive</button>';
    const g = C.dropDayGroup(d.id);  // R-183: a day's loose files in a sport folder open that folder
    const url = d.kind === 'File' ? 'https://drive.google.com/file/d/' + encodeURIComponent(d.id) + '/view' : 'https://drive.google.com/drive/folders/' + encodeURIComponent(g ? g.folder : d.id);
    return '<a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener">Open in Drive</a>';
  },
  /** 2.95.3 (R-119 #9, 2456): on every Games view, why games get no footage folder (Core.footageFolderNote), with the way to fix it. */
  footageNote() {
    const n = C.footageFolderNote(App.M.settings, !!IND.sheetId()); if (!n) return '';
    return '<div class="note warn row" data-fid="ind-footage-note" data-why="' + esc(n.why) + '"><span class="grow">' + esc(n.text) + '</span>' +
      '<button class="btn sm" data-act="go" data-tab="i-setup" data-ui-i-setup="sheet" data-to="[data-fid=&quot;suFolder&quot;]">Open the footage folder setting</button></div>';
  },
  /** Q-172: Events' way to the Unstaffed events (no crew, so never a row of its views): a button with how many are coming; pressed, their list under
   * the title row (App.ui.evUnstaffed), each opened in the Media Router. '' when there are none and no event type for one. */
  unstaffed() {
    const on = !!App.ui.evUnstaffed, list = PBS.unstaffed({ events: true }); if (!list) return { btn: '', list: '' };
    const n = C.playbackUnstaffed(App.M).coming.filter(e => !e.cancelled).length;
    return { btn: '<button class="btn sm' + (on ? ' on' : ' ghost') + '" data-act="evUnstaffed" aria-expanded="' + on + '"' + (on ? ' aria-controls="unstaffedEvents"' : '') + ' data-fid="ev-unstaffed" title="Events with nothing but media to load on a playback system: no crew">Unstaffed events' + (n ? ' · ' + n : '') + '</button>', list: on ? list : '' };
  },
  after() {
    if (typeof BOARD !== 'undefined' && document.querySelector('[data-bd-thumb]')) BOARD.thumbs();  // R-158 part 1: the event page's Board and media tab
    const v = App.ui.evView; if (v === 'grid' && Views.evgrid.after) Views.evgrid.after(); if (v === 'cal' && Views.evcal.after) Views.evcal.after();
    if (App.tmp.evReveal) {  // 2.36.0 (R-50): Jump to now scrolls the list (not the page) to the event, after the redraw puts the old scroll back
      App.tmp.evReveal = false;
      setTimeout(() => { const list = $('.ev-list'), on = list && list.querySelector('.ev-item.on'); if (!on) return;
        if (list.scrollHeight > list.clientHeight + 4) list.scrollTop += on.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2 + on.offsetHeight / 2;
        else if (on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); }, 0);
    }
  },
  render() {
    if (App.ui.evView === 'grid') return Views.evgrid.render();
    if (App.ui.evView === 'cal') return Views.evcal.render();
    if (App.ui.evView === 'att' && App.ui.mode !== 'ind') return Views.attgrid.render();  // 2.52.0 (1528)
    if (App.ui.evView === 'ind' && App.ui.mode === 'ind') return Views.evind.render();  // 2.14.0; 2.16.0: Independent › Games › Pick games
    const M = App.M, u = App.ui, anyInd = App.ui.mode === 'ind';
    // Needs sign-ups (2.9.0, R-03): events with an upcoming shift that is short on Yes answers or has no backup, whole season.
    const need = e => e.shifts.some(s => ['short', 'nobackup'].indexOf(H.sign(s).level) >= 0);
    // 2.104.0 (R-121 part 3, 2585): Upcoming (what hasn't ended yet, the default) · ‹ month › · Whole year · Needs sign-ups
    const today = M.now.slice(0, 10), scope = /^(month|season|signups)$/.test(u.eventScope) ? u.eventScope : App.readOnly() ? 'season' : 'upcoming';  // bug-check: a closed year has nothing to come
    const list = M.events.filter(e => scope === 'signups' ? need(e) : scope === 'season' || (scope === 'upcoming' ? (e.endDT || e.date) >= M.now || e.date >= today : e.month === u.month || e.shifts.some(s => s.month === u.month)))
      .filter(e => (e.key === u.eventKey && UI.inScope(e)) || Views.events.coverOk(e, u.listCover || ''));  // 2.14.0: a game you track but don't offer stays out unless you ask (2.15.0: the filter, your change on 444)
    if (!M.eventByKey[u.eventKey] || !UI.inScope(M.eventByKey[u.eventKey]) || (scope !== 'season' && list.indexOf(M.eventByKey[u.eventKey]) < 0)) {  // 2.16.0: never the other workspace's event
      const next = list.find(e => !e.cancelled && (e.endDT || e.date) >= M.now) || list[0];
      u.eventKey = next ? next.key : '';
    }
    const ev = M.eventByKey[u.eventKey];
    const items = list.map(e => {
      const cov = e.shifts.filter(s => !s.cancelled).reduce((a, s) => { const c = C.coverage(M, s); a.filled += c.filled; a.needed += c.needed; return a; }, { filled: 0, needed: 0 });
      cov.pct = cov.needed ? cov.filled / cov.needed : 1;
      const first = e.shifts.find(s => !s.cancelled) || e.shifts[0];
      // 2.47.0 (R-65): a game filmed on its own has two columns: the date, then the name, a line with its time and who signed up, and its tags.
      // (2.36.0 put the time and the sign-up in a third column, which squeezed the name to a word a line in a narrow list.)
      const indCard = e.independent;  // 2.49.1 (bug-check): a game switched to Independent that still has shifts keeps its sign-up line too
      const side = e.cancelled ? '' : indCard ? '<span class="ind-side">' + (C.isTime(e.start) ? '<span class="ind-time">' + esc(C.fmtTime(e.start)) + '</span>' : '') + Views.events.indTag(e) + IND.remindLine(e).replace(/<(\/?)div/g, '<$1span') + '</span>' : '';  // Q-103
      return '<div class="ev-wrap" data-find-row="1"><button class="ev-item' + (indCard ? ' ev-ind' : '') + (e.key === u.eventKey ? ' on' : '') + (e.cancelled ? ' cancel' : '') + '" data-act="pickEvent" data-event="' + esc(e.key) + '" data-etype="' + esc(e.type) + '"' + (first ? ' data-dbl="gotoShift" data-shift="' + esc(first.key) + '" data-dbl-tip="open its crew in Schedule"' : '') + '>' + H.cov(e) +
        '<span class="tl-date"><b>' + esc(e.date.slice(8).replace(/^0/, '')) + '</b><span>' + esc(C.fmtDate(e.date).split(' ').slice(0, 2).join(' ')) + '</span></span>' +
        '<span style="min-width:0"><span class="tl-name">' + esc(e.name) + '</span>' + side + '<span class="tl-chips">' + ONAIR.tag(e) + tag(e.type, 'outline') + FILES.clip(e) + (e.cancelled ? tag('Cancelled', 'bad') : e.status === 'Completed' ? tag('Done', 'outline') : '') + (e.tentative ? tag('Tentative', 'dashed') : '') + e.shifts.map(s => H.signTag(s)).filter(Boolean).slice(0, 1).join('') + '</span></span>' +
        (e.cancelled || indCard ? '' : H.ring(cov)) + '</button>' +
        (App.readOnly() ? '' : '<button class="icon-btn sm ev-quick" data-act="evPop" data-event="' + esc(e.key) + '" aria-label="Quick edit: ' + esc(e.name) + '" title="Quick edit (date, times, venue)">' + icon('edit', 'ico-sm') + '</button>') +
        (indCard ? Views.events.footLink(e) : '') + '</div>';  // 2.95.3 (R-119 #9, 2456)
    }).join('');
    const page = ev ? this.detail(ev) : '<div class="panel empty">Pick an event, or add one.</div>';  // 2.86.0 (R-118 slice 3): the event page
    return this.head(UI.rangeSeg('eventScope', 'eventScope', scope, [['upcoming', 'Upcoming'], 'MONTH', ['season', 'Whole year']].concat(anyInd ? [] : [['signups', 'Needs sign-ups', 'Upcoming shifts with fewer Yes answers than positions, or no backup']])) +
      (anyInd ? '<select class="sel sm" style="width:auto" data-change="listCover" data-fid="listCover" aria-label="Which events">' + Views.events.COVERS.map(([v, l]) => opt(v, l, u.listCover || '')).join('') + '</select>' : ''), FIND.box('list-' + App.ui.mode, anyInd ? 'a game' : 'an event'), /\bclass="[^"]*\bprimary\b/.test(page) || /data-prep-lead/.test(page)) +  // 2.95.1 (2414): a Prep tab with tasks to tick keeps New event outlined too.  // 2.59.0 (R-81)
      '<div class="split"><section class="panel ev-panel" style="flex:1 1 300px;max-width:100%;overflow:hidden"><div class="ev-list" data-keep="evlist" data-find-scope="list-' + esc(App.ui.mode) + '">' + (items || '<div class="empty">' + (scope === 'signups' ? 'No upcoming shift is short on Yes answers.' : (anyInd ? 'No games ' : 'No events ') + (scope === 'season' ? 'this school year.' : scope === 'upcoming' ? 'still to come this school year.' : 'in ' + esc(C.fmtMonth(u.month)) + '.')) + '</div>') + '</div></section>' +
      '<div class="evp-col" style="flex:999 1 620px;min-width:0;display:flex;flex-direction:column;gap:16px">' + page + '</div></div>';
  },
  /** 2.15.0 (your change on 444): which events the List shows, like the Grid's filter. */
  COVERS: [['', 'Offered games'], ['open', 'Offered, nobody signed up'], ['tracked', 'Not offered'], ['all', 'Every game we track']],
  /** 2.16.0 (decision 497): the Scheduler shows crew events only; Independent its games, offered ones unless you ask for more. */
  coverOk(e, c) {
    if (!UI.inScope(e)) return false;
    if (App.ui.mode !== 'ind' || c === 'all') return true;
    if (c === 'open') return e.offered && !e.signup && !e.cancelled;
    if (c === 'tracked') return !e.offered;
    return !!e.offered;
  },
  /** An independent game's tag: green with a check once someone signed up (covered). */
  /** 2.33.0 (R-39): who has the game, right on it: the student (a check), a substitute waiting (→ name?), Open, or Not offered. */
  indTag(e) {
    const w = C.gameWho(App.M, e) || {};
    if (w.state === 'sub') return '<span class="tag warn ind-who" data-who="sub" title="' + esc(w.text) + '">' + icon('check', 'ico-sm') + esc(w.name) + ' → ' + esc(w.sub) + '?</span>';
    if (w.state === 'taken') return '<span class="tag ok ind-who" data-who="taken" title="' + esc(w.text + ' signed up') + '">' + icon('check', 'ico-sm') + esc(w.name) + '</span>';
    return e.offered ? '<span class="tag ind ind-who" data-who="open" title="Offered, nobody signed up yet">Open</span>' : '<span class="tag outline ind-who" data-who="none" title="Tracked, not offered for sign-up">Not offered</span>';
  },
  detail(ev) {
    const M = App.M, types = H.scopeTypes().concat(H.scopeTypes().indexOf(ev.type) >= 0 ? [] : [ev.type]), r = ev.row;  // 2.16.0: a game's type is one of the sports
    const lists = k => M.db.Lists.map(l => l[k]).filter(Boolean);
    const f = (label, k, type, extra) => '<label class="field">' + label + '<input class="inp" type="' + type + '" value="' + esc(r[k]) + '" data-change="evField" data-event="' + esc(ev.key) + '" data-k="' + esc(k) + '" data-fid="ev-' + esc(k) + '"' + (/^(date|time)$/.test(type) ? ' data-hold="1"' : '') + (extra || '') + '></label>';  // 2.49.1: the box names its event; 2.52.0 (1531): dates and times save when you leave the box
    const sel = (label, k, options, allowBlank) => '<label class="field">' + label + '<select class="sel" data-change="evField" data-event="' + esc(ev.key) + '" data-k="' + esc(k) + '" data-fid="ev-' + esc(k) + '">' + (allowBlank ? opt('', allowBlank, r[k]) : '') + options.map(o => opt(o, o, r[k])).join('') + '</select></label>';
    const chk = (label, k, inverse) => '<label class="check"><input type="checkbox" data-change="evCheck" data-k="' + esc(k) + '"' + (inverse ? ' data-inverse="1"' : '') + ((inverse ? !C.bool(r[k]) : C.bool(r[k])) ? ' checked' : '') + '>' + label + '</label>';
    const info = '<div class="facts"><div><span class="k">Status </span><b>' + esc(ev.status) + '</b></div>' +
      (ev.broadcast ? '<div><span class="k">Broadcast </span><b>' + esc(C.fmtRange(ev.bStart, ev.bEnd)) + '</b> <span class="k">on</span> <b>' + esc(ev.channel || 'no channel') + '</b></div>' : '<div><span class="k">Broadcast </span><b>None</b></div>') +
      ev.shifts.map(s => '<div><span class="k">' + esc(s.distinct ? s.name : 'Crew') + ' </span><b>' + esc(C.fmtRange(s.start, s.end)) + '</b> <span class="k">(' + C.fmtHours(s.hours) + ')</span></div>').join('') + '</div>';
    // 2.52.0 (his note, decision 1523): the boxes in four groups (Event, When, Broadcast, More); the crew's call and done times sit with the
    // event's times when the event has one shift (several shifts: each one's in Shifts, below).
    const live = ev.shifts.filter(s => !s.cancelled), one = !ev.independent && ev.shifts.length === 1 && live.length === 1;
    const grp = (h, body, fid) => '<div class="ev-grp"' + (fid ? ' data-fid="' + esc(fid) + '"' : '') + '><div class="ev-grp-h">' + h + '</div>' + body + '</div>';
    // 2.86.0 (R-118 slice 3): the name and tags are the event page's head; Open in Schedule is each shift's Schedule on the Crew tab.
    const main = '<section class="panel"><div class="panel-h"><span class="lbl">Details</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="evDup" data-event="' + esc(ev.key) + '">' + icon('copy', 'ico-sm') + 'Duplicate…</button>' +
      (C.deleteBlockers(M, ev.key).length ? '' : '<button class="btn sm danger" data-act="evDelete" data-event="' + esc(ev.key) + '">' + icon('trash', 'ico-sm') + 'Delete</button>') +
      '</div><div class="panel-b stack">' + EvEdit.problemsNote(ev) + info +
      grp('Event', '<div class="grid-2">' + f('Event name', 'Event Name', 'text') + sel('Type', 'Event Type', types) +
        sel('Home school', 'Home School', lists('Schools'), 'None (district)') + f('Opponent', 'Away School', 'text', ' placeholder="Blank for non-games"') +
        // 2.34.0 (R-37, decision 1003): New venue… in the list and Edit venue… beside it, so a venue is fixed where it's used.
        '<div class="field ev-venue">' + sel('Venue', 'Venue', Views.events.venues(r.Venue), 'Choose a venue').replace('</select></label>', (App.readOnly() ? '' : opt('__new', 'New venue…', '')) + '</select></label>') +
          (r.Venue && !App.readOnly() ? '<button class="linkish" data-act="fixVenue" data-venue="' + esc(r.Venue) + '" data-event="' + esc(ev.key) + '" style="font-size:13px;align-self:flex-start">Edit venue…</button>' : '') + '</div></div>') +
      // 2.95.3 (R-119 #8, 2455): When reads as one plain line ("Fri, Oct 9 · 7–9:30 PM") with Edit, which opens the boxes (as before);
      // an event with no date, a closed year's Edit, and Find or a flash aimed at a box (EVP.seek) open them too.
      grp('When', (!Views.events.whenOpen(ev) ? Views.events.whenLine(ev, one ? live[0] : null) :
        '<div class="grid-2 ev-when">' + f('Date', 'Event Date', 'date') + f('Starts', 'Event Start', 'time') + f('Ends', 'Event End', 'time') +
          (one ? Views.events.crewBox(live[0], 'start') + Views.events.crewBox(live[0], 'end') : '') + '</div>' +
        (one || ev.independent ? '' : '<div class="muted" style="font-size:13px">Crew call and done times are per shift, under Shifts.</div>') +
        (!App.readOnly() && C.copiesNeedDate(App.M).some(x => x.event.key === ev.key) ? '<div class="row"><button class="btn sm" data-act="fdOpen" data-event="' + esc(ev.key) + '" data-fid="ev-find-date">Find a date…</button><span class="muted ds-sm">from last year’s copy</span></div>' : '') +  // R-109 part 1 (3047)
        (App.tmp.evWhen === ev.key && C.isDate(String(r['Event Date'] || '')) ? '<div class="row"><button class="btn sm" data-act="evWhenDone" data-fid="ev-when-done">Done</button></div>' : '')) +  // bug-check: back to the line
        '<div class="row">' + chk('Date confirmed', 'Tentative', true) + chk('Cancelled', 'Cancelled') + '</div>', 'ev-when') +
      grp('Broadcast', '<div class="row">' + (ev.independent ? '<span class="muted" style="font-size:13px">No broadcast (independent filming)</span>' : chk('Broadcast this event', 'Broadcast Needed')) + '</div>' +
        '<div class="grid-2">' + sel('Broadcast channel', 'Broadcast Channel', lists('Broadcast Channels'), 'Automatic (' + H.autoChannel(ev.home) + ')') + f('Broadcast start override', 'Broadcast Start Override', 'time') + f('Broadcast end override', 'Broadcast End Override', 'time') + '</div>' +
        '<label class="field">Broadcast description <span class="hint">Shown publicly in BoxCast.</span><textarea class="inp" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Broadcast Description" data-fid="ev-desc" style="min-height:64px">' + esc(r['Broadcast Description']) + '</textarea></label>') +
      (ev.independent ? '' : grp('More', '<div class="grid-2">' +
          // 2.40.0 (R-52, decision 1177): does the year-end rollover copy it? Blank = its type's choice.
          // 2.75.0 (R-95, 1983): Yes = the same weekday 52 weeks on; Same date = the same calendar date (Veterans Day)
          '<label class="field">Rolls over next year<select class="sel" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Rolls Over" data-fid="ev-Rolls Over" title="The year-end rollover copies it to next year as tentative, with its contacts and notes: on the same date, or with no date until you set it">' +
            opt('', 'Same as ' + ev.type + ' (' + C.typeRollWord(M, ev.type) + ')', C.rollMarkOf(r['Rolls Over'])) + C.ROLL_CHOICES.map(v => opt(v, C.rollMarkLabel(v), C.rollMarkOf(r['Rolls Over']))).join('') + '</select></label></div>' +  // 2.81.0 (1996): Same date / Date to be set / No
        '<div class="row">' +
          // 2.37.0 (R-47, decision 1060): a crew event (a Training day) can be the independent filming training
          chk('Independent filming training', 'Independent Training').replace('<input ', '<input data-fid="ev-indtrain" title="Everyone marked Present or Late here counts as Training done on Independent › Filmers" ') +
          // 2.42.0 (R-30, decision 1249): a playoff or other big game: Auto-fill picks only Intermediate or better, no learning seat
          chk('Big game', 'Big Game').replace('<input ', '<input data-fid="ev-big" title="Auto-fill picks only Intermediate or better for every seat on this game, and the learning seat is off" ') + '</div>' +
        (ev.typeRule && ev.typeRule.mode === 'Everyone' ? Views.events.trainsField(ev) : ''))) +  // 2.43.0 (R-61, decision 1248)
      '<label class="field">Notes<textarea class="inp" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Notes" data-fid="ev-notes" style="min-height:56px">' + esc(r.Notes) + '</textarea></label></div></section>';
    return EVP.page(ev, main);  // 2.86.0 (R-118 slice 3): one page in tabs (was: details, contacts, Files, Board, Shifts, Prep, Field trips, Attendance, Gear check stacked)
  },
  /** 2.95.3 (R-119 #8, 2455): are the When boxes open? Only after Edit on this event (or when it has no date yet: nothing to read). */
  whenOpen(ev) { return !C.isDate(String(ev.row['Event Date'] || '')) || App.tmp.evWhen === ev.key; },
  /** The When line: the day, the event's times, and (one shift) the crew's call and done, then Edit. */
  whenLine(ev, s) {
    const t = ev.startDT && ev.endDT ? C.fmtRange(ev.startDT, ev.endDT) : ev.startDT ? C.fmtTime(ev.startDT) : 'no times yet';
    return '<div class="row ev-when-line" data-fid="ev-when-line"><span class="grow"><b>' + esc(C.fmtDate(ev.date) + ' · ' + t) + '</b>' +
      (s && s.start && s.end ? '<span class="muted ds-2"> · Crew ' + esc(C.fmtRange(s.start, s.end)) + '</span>' : '') + '</span>' +
      (App.readOnly() ? '' : '<button class="btn sm" data-act="evWhenEdit" data-event="' + esc(ev.key) + '" data-fid="ev-when-edit" aria-label="Edit the date and times">Edit</button>') + '</div>';
  },
  /** 2.52.0 (his note, decisions 1522, 1523): Crew call or Crew done for one shift: a time box (saves when you leave it), what the usual time is,
   * and Use the usual when it's custom. side: 'start' (call) or 'end' (done). */
  crewBox(s, side) {
    const M = App.M, u = C.usualTimes(M, s), v = side === 'start' ? s.start : s.end, ck = side === 'start' ? 'Custom Start' : 'Custom End';
    const custom = s.timing === 'Custom' && C.isDT(s.row[ck]), t = s.event.typeRule, std = s.timing === 'Standard' || (s.timing === 'Custom' && t.timing !== 'Event times');
    const how = std ? (side === 'start' ? t.before + ' min before the start' : t.after + ' min after the end') : (side === 'start' ? 'the event’s start' : 'the event’s end');
    const lbl = (side === 'start' ? 'Crew call' : 'Crew done') + (s.distinct ? ' (' + s.name + ')' : '');
    const day = v && v.slice(0, 10) !== s.event.date ? ' <span class="muted">(' + esc(C.fmtDate(v.slice(0, 10))) + ')</span>' : '';
    return '<div class="field ev-crewtime"><label class="field" style="margin:0">' + esc(lbl) + day + '<input class="inp" type="time" data-hold="1" value="' + esc(v ? v.slice(11, 16) : '') + '" data-change="shCrew" data-key="' + esc(s.key) + '" data-side="' + esc(side) + '" data-fid="sh-' + esc(side) + '-' + esc(s.key) + '" aria-label="' + esc(lbl) + '"' + (App.readOnly() ? ' disabled' : '') + '></label>' +
      '<span class="ev-usual">' + (custom ? 'Usual: ' + esc(u[side] ? C.fmtTime(u[side].slice(11, 16)) : '—') + ' (' + esc(how) + ') · <button class="linkish" data-act="shCrewUsual" data-key="' + esc(s.key) + '" data-side="' + esc(side) + '"' + (App.readOnly() ? ' disabled' : '') + '>Use the usual</button>' : 'The usual: ' + esc(how)) + '</span></div>';
  },
  /** 2.43.0 (R-61, decision 1248): an advanced training day: the positions its hours count toward (Events › Trains Positions). */
  trainsField(ev) {
    const M = App.M, groups = M.rulesList.map(r => r.group).filter(g => g !== 'Training' && !(M.assistOf || {})[g]), on = C.listOf(ev.row['Trains Positions']), usual = M.rulesList.filter(r => r.training && !(M.assistOf || {})[r.group]).map(r => r.group);  // 2.53.0 bug-check: no assistant seats
    const sh = ev.shifts.find(s => !s.cancelled), tr = sh ? C.trainsOf(M, sh) : null;
    return '<div class="field" data-fid="ev-trains"><span>Trains positions <span class="hint">An advanced training day: pick the positions it trains. Each attendee’s hours count as training on them, split evenly, toward Novice and Intermediate; Advanced still takes real shifts. None picked: the usual (' + esc(usual.join(', ') || 'none') + ', from Settings › Crews › Skills › Training counts).</span></span>' +
      '<div class="row" style="gap:4px 16px;flex-wrap:wrap">' + groups.map(g => '<label class="check"><input type="checkbox" data-change="evTrains" data-g="' + esc(g) + '" data-fid="ev-trains-' + esc(g.replace(/\s+/g, '-')) + '"' + (on.some(x => x.toLowerCase() === g.toLowerCase()) ? ' checked' : '') + (App.readOnly() ? ' disabled' : '') + '>' + esc(g) + '</label>').join('') + '</div>' +
      (tr && tr.picked ? '<div class="muted" style="font-size:13px" data-fid="ev-trains-note">' + esc(C.fmtHours(sh.hours) + ' shift: ' + (Math.round(tr.each * 100) / 100) + 'h of training on each of ' + tr.groups.join(', ') + ' for everyone who attends.') + '</div>' : '') + '</div>';
  },
  /** Venue choices: the Venues table, plus the current value if it is not listed (yet). */
  venues(cur) {
    const list = (App.M.db.Venues || []).map(v => v.Venue).filter(Boolean).sort((a, b) => a.localeCompare(b));
    return cur && list.indexOf(cur) < 0 ? list.concat(cur) : list;
  },
  shifts(ev) {
    const M = App.M, several = !(ev.shifts.length === 1 && !ev.shifts[0].cancelled);  // 2.52.0 (1523)
    const rows = ev.shifts.map(s => {
      const r = s.row;
      const custom = s.timing === 'Custom';
      return '<div style="padding:12px 0;border-top:1px solid var(--line-soft)" class="stack"><div class="row"><b data-dbl="gotoShift" data-shift="' + esc(s.key) + '" data-dbl-tip="open its crew in Schedule">' + esc(s.distinct ? s.name : s.label) + '</b><span class="muted">' + esc(C.fmtDate(s.date)) + ', ' + esc(C.fmtRange(s.start, s.end)) + ' · ' + C.fmtHours(s.hours) + '</span>' +
        (s.cancelled ? tag('Cancelled', 'bad') : '') + (s.override ? tag('Custom roles', 'warn') : '') + H.signTag(s) + '<span class="grow"></span>' + H.remindBtn(s) +  // 2.86.0: its Schedule button is in Who's on it, above

        (ev.shifts.length > 1 && !C.deleteBlockers(M, s.key).length ? '<button class="icon-btn sm" data-act="evDelete" data-shift="' + esc(s.key) + '" aria-label="Delete shift ' + esc(s.distinct ? s.name : s.label) + '" title="Delete this shift (nothing points at it yet)">' + icon('trash', 'ico-sm') + '</button>' : '') + '</div>' +
        '<div class="grid-2"><label class="field">Shift name<input class="inp sm" value="' + esc(r['Shift Name']) + '" data-change="shField" data-key="' + esc(s.key) + '" data-k="Shift Name" data-fid="sh-n-' + esc(s.key) + '"></label>' +
        '<label class="field">Usual work times<select class="sel sm" data-change="shField" data-key="' + esc(s.key) + '" data-k="Timing" data-fid="sh-t-' + esc(s.key) + '">' +
          [['Standard', 'Standard (' + ev.typeRule.before + ' min before, ' + ev.typeRule.after + ' after)'], ['Event times', 'Same as the event'], ['Custom', 'Custom']].map(([v, l]) => opt(v, l, s.timing)).join('') + '</select></label>' +
        // 2.52.0 (1523): Crew call and Crew done here when the event has several shifts (one shift: they're with the event's times)
        (several ? Views.events.crewBox(s, 'start') + Views.events.crewBox(s, 'end') : '') +
        (custom ? '<details class="field" style="grid-column:1/-1"' + (s.date !== ev.date ? ' open' : '') + '><summary class="muted" style="font-size:13px;cursor:pointer">Another day…</summary><div class="grid-2" style="margin-top:8px"><label class="field">Call (date and time)<input class="inp sm" type="datetime-local" data-hold="1" value="' + esc(String(r['Custom Start'] || s.start).slice(0, 16)) + '" data-change="shField" data-key="' + esc(s.key) + '" data-k="Custom Start" data-fid="sh-cs-' + esc(s.key) + '"></label>' +
          '<label class="field">Done (date and time)<input class="inp sm" type="datetime-local" data-hold="1" value="' + esc(String(r['Custom End'] || s.end).slice(0, 16)) + '" data-change="shField" data-key="' + esc(s.key) + '" data-k="Custom End" data-fid="sh-ce-' + esc(s.key) + '"></label></div></details>' : '') +
        '<label class="field">Availability form<select class="sel sm" data-change="shField" data-key="' + esc(s.key) + '" data-k="Availability Form" data-fid="sh-f-' + esc(s.key) + '">' + opt('', 'Automatic (' + s.form + ')', r['Availability Form']) + ['Games', 'Extra Dates'].map(x => opt(x, x, r['Availability Form'])).join('') + '</select></label></div>' +
        '<div class="row"><label class="check"><input type="checkbox" data-change="shCheck" data-key="' + esc(s.key) + '" data-k="Field Trip Needed"' + (C.bool(r['Field Trip Needed']) ? ' checked' : '') + '>Needs a field trip form</label>' +
        '<label class="check"><input type="checkbox" data-change="shCheck" data-key="' + esc(s.key) + '" data-k="Cancelled"' + (C.bool(r.Cancelled) ? ' checked' : '') + '>Shift cancelled</label></div></div>';
    }).join('');
    if (ev.independent && !ev.shifts.length) {  // 2.14.0: offered or not, who signed up, the footage folder
      const su = ev.signup, ro = App.readOnly(), past = M.signups.filter(s => s.event === ev.key && s.to);
      const who = su ? '<b>' + esc(C.signupShown(M, su)) + '</b>' + (su.student ? '' : ' <span class="bad-t">(not one of your students)</span>') + (su.replaces && !su.confirmed ? ' ' + tag('Substitute to confirm', 'warn') : '') + ' <span class="muted">since ' + esc(C.fmtDate(String(su.from || '').slice(0, 10))) + '</span>' : ev.offered ? '<span class="muted">Nobody yet</span>' : '<span class="muted">Not offered</span>';
      return '<section class="panel"><div class="panel-h"><span class="lbl">Sign-up</span>' + tag('Independent filming', 'ind') + '</div><div class="panel-b stack" style="gap:8px">' +
        '<label class="check"><input type="checkbox" data-change="indOffer" data-event="' + esc(ev.key) + '"' + (ev.offered ? ' checked' : '') + (ro ? ' disabled' : '') + '>Offer this game on the sign-up sheet</label>' +
        '<div>Signed up: ' + who + '</div>' + (past.length ? '<div class="muted" style="font-size:13px">Before: ' + past.map(s => esc(C.signupShown(M, s))).join(', ') + '</div>' : '') +
        (ev.footage ? '<div><a href="https://drive.google.com/drive/folders/' + esc(ev.footage) + '" target="_blank" rel="noopener">Footage folder</a></div>' : '') +
        Views.events.dropLines(ev) +  // R-155 part 1
        '<div class="note">Juniors and seniors film this game on their own (' + esc(ev.type) + ' is a sport filmed on its own: Settings › Independent › Sports), so it has no crew shift, availability question or field trip form. Pick games and see every sign-up in Independent › Sign-ups.</div></div></section>';
    }
    return '<section class="panel" data-shifts="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Shifts</span><span class="muted" style="font-size:13px">Split long events (like WMI) into shifts with different times.</span><span class="grow"></span><button class="btn sm" data-act="addShift" data-event="' + esc(ev.key) + '">' + icon('plus') + 'Add shift</button></div>' +
      '<div class="panel-b">' + (rows || '<div class="note warn">No shifts yet, so nobody can be scheduled. Add one.</div>') + '</div></section>';
  },
  prep(ev) {
    const M = App.M, tasks = C.prepFor(M, ev.key).slice().sort((a, b) => (a['Due Date'] || '').localeCompare(b['Due Date'] || ''));
    const today = M.now.slice(0, 10);
    const rows = tasks.map(t => {
      const done = C.bool(t.Done), late = !done && t['Due Date'] && t['Due Date'] < today;
      return '<div class="task' + (done ? ' done' : '') + '"><label class="cbx" style="min-width:36px"><input type="checkbox" data-change="taskDone" data-key="' + esc(t['Task Key']) + '"' + (done ? ' checked' : '') + ' aria-label="Done: ' + esc(t.Task) + '"></label>' +
        '<span class="task-t">' + esc(t.Task) + (C.prepNote(t.Notes) ? ' <span class="muted" style="font-size:13px">· ' + esc(C.prepNote(t.Notes)) + '</span>' : '') + '</span>' +
        '<span class="tag ' + (late ? 'bad' : done ? 'ok' : 'outline') + '">' + (t['Due Date'] ? 'Due ' + esc(C.fmtDate(t['Due Date'], { weekday: false })) : 'No date') + '</span>' +
        '<button class="icon-btn sm" data-act="taskDel" data-key="' + esc(t['Task Key']) + '" aria-label="Remove task" title="Remove task">' + icon('minus', 'ico-sm') + '</button></div>';
    }).join('');
    const tpl = (M.db['Task Templates'] || []).filter(t => t['Event Type'] === ev.type && C.bool(t.Active)).length;
    // 2.95.1 (R-118 step 6 release 4b, 2414): one line says what's left and what to do; ticking is the work, so no button is filled then
    const open = tasks.filter(t => !C.bool(t.Done)), late = open.filter(t => t['Due Date'] && t['Due Date'] < today).length;
    const lead = !tasks.length ? '' : '<p class="prep-lead" data-prep-lead style="margin:0 0 8px">' + (open.length ? '<b>' + plural(open.length, 'task') + ' left' + (C.isDate(ev.date) ? ' before ' + esc(C.fmtDate(ev.date)) : '') + (late ? ' · ' + late + ' overdue' : '') + '.</b> Tick each one when it’s done.' : '<b>All ' + plural(tasks.length, 'task') + ' done.</b>') + '</p>';
    return '<section class="panel" data-prep="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Prep checklist</span><span class="muted" style="font-size:13px">Rosters, graphics, BoxCast setup</span><span class="grow"></span>' +
      (tpl ? '<button class="btn sm" data-act="taskTemplates" data-event="' + esc(ev.key) + '">Add ' + esc(ev.type) + ' defaults</button>' : '') + '</div><div class="panel-b">' + lead + (rows || '<div class="muted">No prep tasks yet.</div>') +
      '<div class="row" style="margin-top:12px"><label class="field inline" for="newTask">New task</label><input id="newTask" class="inp sm" style="flex:1 1 220px" placeholder="e.g. Get lineups from coach" data-fid="newTask" data-enter="taskAdd" data-event="' + esc(ev.key) + '"><input id="newTaskDue" class="inp sm" style="width:auto" type="date" aria-label="Due date" value="' + esc(C.addDays(ev.date, -1)) + '"><button class="btn sm" data-act="taskAdd" data-event="' + esc(ev.key) + '">Add</button></div></div></section>';
  },
  trips(ev) {
    const need = ev.shifts.filter(s => s.fieldTrip && !s.cancelled);
    if (!need.length) return '';
    return '<section class="panel" data-trips="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Field trip forms</span><span class="muted" style="font-size:13px">One district request per shift and school</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="ftOpen" data-date="' + esc(ev.date) + '">' + icon('down') + 'Field trip export</button></div><div class="panel-b stack">' + need.map(s => {
      const reqs = FT.forShift(s.key);
      return '<div class="stack" style="gap:8px"><div class="row"><b>' + esc(s.distinct ? s.name : s.label) + '</b><span class="muted">' + esc(C.fmtDate(s.date)) + '</span></div>' +
        (reqs.length ? reqs.map(r => '<div class="row" style="gap:8px;padding-left:12px">' + tag(r.school, 'outline') + tag(FT.label[r.type], r.type === 'Day' ? 'info' : 'outline') +
          '<span class="muted" style="font-size:14px">' + plural(r.students.length, 'student') + ' · ' + esc(C.fmtTime(r.release)) + ' → ' + esc(C.fmtTime(r.ret)) + '</span>' +
          (r.issues.length ? tag(plural(r.issues.length, 'thing') + ' to fix', 'bad') : r.changed ? tag('Changed since export', 'bad') : '') + '<span class="grow"></span>' +
          '<select class="sel sm" style="width:auto" aria-label="Field trip status ' + esc(r.school) + '" data-change="ftStatus" data-key="' + esc(r.key) + '">' + FT.statuses.map(x => opt(x, x, r.status)).join('') + '</select></div>').join('') :
          '<div class="muted" style="font-size:14px;padding-left:12px">Schedule the crew first; requests appear per school.</div>') + '</div>';
    }).join('') + OFC.button(ev) + '</div></section>';  // R-138: Email attendance to the offices…
  },
  /** One line describing a Work Log entry: "Cam 3 2.5h → Replay 3.5h · shadowed Director". */
  wlSummary(shKey, k) {
    const rows = App.M.workLog[shKey + '|' + k] || []; if (!rows.length) return '';
    const w = rows.filter(r => r.kind === 'Worked').map(r => H.role(r.role).name + (r.hours !== null ? ' ' + C.fmtHours(r.hours) : ''));
    const sh = rows.filter(r => r.kind === 'Shadow').map(r => H.role(r.role).name);
    return [w.length ? 'Worked ' + w.join(' → ') : '', sh.length ? 'Shadowed ' + sh.join(', ') : ''].filter(Boolean).join(' · ');
  },
  wlModal() {
    const M = App.M, w = App.tmp.wl; if (!w) return;
    const s = M.shiftByKey[w.shift], st = H.stu(w.student), c = C.credit(M, s, w.student);
    const roles = M.roles.filter(r => r.active && (!C.isTrainRole(r.key) || s.mode === 'Everyone'));
    const total = w.rows.filter(r => r.kind === 'Worked' && r.hours !== '').reduce((t, r) => t + Number(r.hours || 0), 0);
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(st.name) + ' · ' + esc(s.label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0;font-size:14px">Planned: <b>' + esc(c.planned.map(r => H.role(r).name).join(' + ') || 'not on the crew') + '</b>. Credited ' + C.fmtHours(c.hours) + ' (' + esc(C.fmtRange(s.start, s.end)) + '). List what they actually did; these rows replace the planned role for skills. Leave hours blank to split the rest evenly.</p>' +
      '<div class="scroll-x"><table class="tbl wl-tbl"><thead><tr><th>What</th><th>Position</th><th>Hours</th><th></th></tr></thead><tbody>' + w.rows.map((r, i) =>
        '<tr><td><select class="sel sm" data-change="wlEdit" data-i="' + esc(i) + '" data-k="kind" aria-label="Worked or shadowed">' + opt('Worked', 'Worked', r.kind) + opt('Shadow', 'Shadowed', r.kind) + '</select></td>' +
        '<td><select class="sel sm" data-change="wlEdit" data-i="' + esc(i) + '" data-k="role" aria-label="Position">' + roles.map(x => opt(x.key, x.name, r.role)).join('') + '</select></td>' +
        '<td><input class="inp sm" type="number" step="0.25" min="0" style="width:84px" value="' + esc(r.hours) + '" placeholder="auto" data-change="wlEdit" data-i="' + esc(i) + '" data-k="hours" aria-label="Hours"></td>' +
        '<td><button class="icon-btn sm" data-act="wlDel" data-i="' + esc(i) + '" aria-label="Remove row" title="Remove row">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('') + '</tbody></table></div>' +
      '<div class="row"><button class="btn sm" data-act="wlAdd" data-kind="Worked">' + icon('plus', 'ico-sm') + 'Switched to or covered a position</button><button class="btn sm" data-act="wlAdd" data-kind="Shadow">' + icon('eye', 'ico-sm') + 'Shadowed a position</button>' +
      (c.planned.length === 1 ? '<button class="btn sm ghost" data-act="wlHalf">Switched halfway</button>' : '') + '</div>' +
      (total > c.hours + 0.01 && w.rows.some(r => r.kind === 'Worked') ? '<div class="note warn">The worked hours add up to ' + C.fmtHours(total) + ', more than the ' + C.fmtHours(c.hours) + ' credited.</div>' : '') +
      '</div><div class="modal-f">' + ((M.workLog[w.shift + '|' + w.student] || []).length ? '<button class="btn danger" data-act="wlClear">Reset to the plan</button><span class="grow"></span>' : '') +
      '<button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="wlSave">Save</button></div>', { wide: true, sticky: true });
  },
  attendance(ev) {
    const M = App.M, today = M.now.slice(0, 10);
    const shifts = ev.shifts.filter(s => !s.cancelled && C.crewOf(M, s).length);
    if (!shifts.length) return '';
    const open = App.ui.attOpen || {};
    return '<section class="panel" data-attendance="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Attendance</span><span class="muted" style="font-size:13px">Credited hours feed the hours report and skills. Leave hours blank to credit the full shift. Use Roles… when someone switched halfway, covered for someone, or shadowed.</span></div><div class="panel-b stack">' +
      shifts.map(s => {
        if (!C.attendanceOpen(s, today, open[s.key])) return '<div class="row"><b>' + esc(s.distinct ? s.name : s.label) + '</b><span class="muted">Opens on ' + esc(C.fmtDate(s.date)) + '</span><button class="btn xs ghost" data-act="attOpen" data-shift="' + esc(s.key) + '">Record early</button></div>';
        const crew = C.studentsOnShift(M, s);
        const rows = Object.keys(crew).map(k => H.stu(k)).sort((a, b) => a.name.localeCompare(b.name)).map(st => {
          const a = M.attendance[s.key + '|' + st.key] || {}, cur = a.Status || '';
          return '<div class="att-row"><div data-dbl="openPerson" data-student="' + esc(st.key) + '" data-dbl-tip="open their People card"><b>' + esc(st.name) + '</b> <span class="muted" style="font-size:13px">' + esc(crew[st.key].map(r => H.role(r).short).join(' + ')) + '</span></div>' +
            '<div class="att-btns">' + C.ATT_MARKS.map(x => '<button class="' + (cur === x ? 'on ' + x.split(' ')[0] : '') + '" data-act="attSet" data-shift="' + esc(s.key) + '" data-student="' + esc(st.key) + '" data-v="' + esc(x) + '" aria-pressed="' + (cur === x) + '">' + x + '</button>').join('') +
            '<input class="inp sm" style="width:84px" type="number" step="0.25" min="0" aria-label="Hours credited for ' + esc(st.name) + '" placeholder="' + s.hours + '" value="' + esc(a['Hours Credited']) + '" data-change="attHours" data-shift="' + esc(s.key) + '" data-student="' + esc(st.key) + '">' +
            '<button class="btn xs' + (Views.events.wlSummary(s.key, st.key) ? ' on' : '') + '" data-act="wlOpen" data-shift="' + esc(s.key) + '" data-student="' + esc(st.key) + '">' + icon('swap', 'ico-sm') + 'Roles…</button></div>' +
            (Views.events.wlSummary(s.key, st.key) ? '<div class="wl-sum">' + esc(Views.events.wlSummary(s.key, st.key)) + '</div>' : '') + '</div>';
        }).join('');
        const extra = Object.keys(M.logByShift[s.key] || {}).filter(k => !crew[k]).map(k => '<div class="att-row"><div><b>' + esc(H.stu(k).name) + '</b> <span class="muted" style="font-size:13px">not on the crew</span></div><div class="att-btns"><button class="btn xs on" data-act="wlOpen" data-shift="' + esc(s.key) + '" data-student="' + esc(k) + '">' + icon('swap', 'ico-sm') + 'Roles…</button></div><div class="wl-sum">' + esc(Views.events.wlSummary(s.key, k)) + '</div></div>').join('');
        const recorded = Object.keys(crew).filter(k => M.attendance[s.key + '|' + k]).length;
        return '<div><div class="row"><b>' + esc(s.distinct ? s.name : s.label) + '</b><span class="muted">' + recorded + ' of ' + Object.keys(crew).length + ' recorded</span><span class="grow"></span><button class="btn xs ghost" data-act="wlHelper" data-shift="' + esc(s.key) + '">Someone else helped</button><button class="btn xs" data-act="attAll" data-shift="' + esc(s.key) + '">Mark the rest present</button></div>' + rows + extra + '</div>';
      }).join('') + '</div></section>';
  }
};

Object.assign(Act, {
  listCover(el) { App.ui.listCover = el.value; App.persistUI(); UI.render(); },  // 2.15.0 (444)
  eventScope(el) { App.ui.eventScope = el.dataset.v; App.persistUI(); UI.render(); },
  /** 2.95.3 (R-119 #8, 2455): the When line's Edit opens the date and time boxes, the date box focused. */
  evWhenEdit(el) { App.tmp.evWhen = el.dataset.event; UI.render(); const d = $('#main [data-fid="ev-Event Date"]'); if (d) d.focus(); },
  /** Done: back to the When line (a box being typed in saves as you leave it, as before). */
  evWhenDone() { App.tmp.evWhen = ''; UI.render(); const b = $('#main [data-fid="ev-when-edit"]'); if (b) b.focus(); },
  pickEvent(el) {
    App.ui.eventKey = el.dataset.event; App.persistUI(); UI.render();
    // On a phone the event sits below the whole list: bring it into view (as People does).
    const d = $('#main .split > div:last-child'); if (d && window.innerWidth < 900 && d.scrollIntoView) { d.style.scrollMarginTop = '64px'; d.scrollIntoView({ block: 'start' }); }  // clear of the sticky tabs
  },
  evUnstaffed() { App.ui.evUnstaffed = !App.ui.evUnstaffed; App.persistUI(); UI.render(); const b = $('[data-fid="ev-unstaffed"]'); if (b) b.focus(); },
  openEvent(el) {
    const ev = App.M.eventByKey[el.dataset.event];
    if (!ev) { UI.setMode('sched'); App.ui.tab = 'events'; App.persistUI(); UI.render(); return; }
    UI.closePop();
    if (ev.boardOnly) { UI.goTo(PBS.spec({ event: ev.key })); return; }  // 2.67.0 (R-88): nothing but board work: the Media Router (Q-172)
    const tab = ev.independent ? 'i-games' : 'events'; UI.setMode(UI.modeOf(tab));  // 2.16.0: an independent game opens in Independent › Games
    Object.assign(App.ui, { tab, eventKey: ev.key, eventScope: 'month', evView: 'list', evTab: el.dataset.etab || 'summary' });  // 2.12.0: the details live on List; 2.86.0 (2260): its page, at the tab for the work
    if (el.dataset.shift) App.ui.evShiftKey = el.dataset.shift;  // 2.95.0 (2399): Events › Attendance's lead opens the shift to record
    if (App.M.months.indexOf(ev.month) >= 0) App.ui.month = ev.month; else App.ui.eventScope = 'season';
    App.persistUI(); UI.render(); window.scrollTo(0, 0);
  },
  /** 2.52.0 (his note, decision 1526): Prep tasks due (Crews › Overview, and a prep task on the To-do) opens the event at its Prep checklist,
   * scrolled to and outlined in green, as the other cards land on the first thing to do. */
  prepGo(el) {
    const k = el.dataset.event; if (!k || !App.M.eventByKey[k]) return Act.openEvent({ dataset: { event: k || '' } });
    Act.openEvent({ dataset: { event: k, etab: 'prep' } });  // 2.86.0: its page's Prep tab
    setTimeout(() => UI.flash('[data-prep="' + cssv(k) + '"]'), 0);
  },
  evView(el) { App.ui.evView = el.dataset.v;
    if (App.ui.mode !== 'ind' && App.ui.tab !== 'events') { UI.setMode('sched'); App.ui.tab = 'events'; }  // R-158 part 1 (3070): a view tab from anywhere opens Events on it
    App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  /** An event box in the details: a date or time change goes through EvEdit (asks first when students saw it, decision 309). */
  async evField(el) {
    const k = el.dataset.k, ev = App.M.eventByKey[el.dataset.event || App.ui.eventKey]; if (!ev) return;
    // 2.52.0 (1531): a date or time box saves when you leave it or press Enter (data-hold, UI.holdTyped), not after a pause in typing.
    if (k === 'Venue' && el.value === '__new') { el.value = ev.row.Venue || ''; return Act.fixVenue({ dataset: { venue: '', event: ev.key } }); }  // 2.34.0 (decision 1003)
    const typed = k === 'Event Name' ? C.noLeadSym(el.value) : el.value, fid = el.dataset.fid;  // 2.34.0 (decision 1005): = + - @ come off as you type
    const ok = await EvEdit.apply({ event: ev.key, fields: { [k]: typed } }, { label: 'Edit ' + ev.name + ': ' + k });
    if (!ok) { UI.render(true); if (k === 'Event Date' || k === 'Event Start' || k === 'Event End') EvEdit.goBack(fid, typed); return; }
    // Keep the edited event on screen when its new date falls in another month.
    const v = (App.M.eventByKey[ev.key] || {}).date;
    // 2.104.0 (R-121 part 3): on Upcoming, only a move into the past leaves the list (it switches to the whole year)
    if (k === 'Event Date' && App.ui.evView !== 'grid' && App.ui.evView !== 'cal' && App.ui.eventScope === 'upcoming' && v && v < App.M.now.slice(0, 10)) { App.ui.eventScope = 'season'; App.ui.eventKey = ev.key; App.persistUI(); UI.render(); return; }
    if (k === 'Event Date' && App.ui.evView !== 'grid' && App.ui.evView !== 'cal' && App.ui.eventScope === 'month' && v && v.slice(0, 7) !== App.ui.month) {
      if (App.M.months.indexOf(v.slice(0, 7)) >= 0) App.ui.month = v.slice(0, 7); else App.ui.eventScope = 'season';
      App.ui.eventKey = ev.key; App.rebuild(); App.persistUI(); UI.render();
      UI.toast('Moved to ' + C.fmtMonth(v.slice(0, 7)) + '. The list now shows that month.');
    }
  },
  async evCheck(el) {
    const ev = App.M.eventByKey[el.dataset.event || App.ui.eventKey], k = el.dataset.k, v = el.dataset.inverse ? !el.checked : el.checked;  // 2.34.0: Cancel it from a problem names its event
    if (!ev) return;
    if (k === 'Cancelled' && v) {
      const crew = {}; ev.shifts.forEach(s => C.crewOf(App.M, s).forEach(a => { crew[a.student] = 1; }));
      const names = Object.keys(crew).map(x => H.stu(x).name), sent = Act._sentTrips(ev.shifts.map(s => s.key)), inBx = !!C.boxcastExported(App.M)[ev.key];
      if ((names.length || sent || inBx) && !await UI.confirm('Cancel ' + ev.name + '?', (inBx ? 'Already in BoxCast: delete it there. ' : '') + (names.length ? names.length + ' scheduled: ' + names.join(', ') + '. Their assignments stay in history but stop counting toward hours. Copy a notice from Tell people › Changes since posting afterwards.' : '') +
        (sent ? ' ' + sent + ' Withdraw them with the district; they stay listed in Field trips until you mark them Not needed.' : ''), 'Cancel event', 'danger')) { UI.render(); return; }
    }
    Store.commit((v ? 'Mark ' : 'Unmark ') + k.toLowerCase() + ': ' + ev.name, tx => tx.patch('Events', ev.key, { [k]: v }));
  },
  /** 2.43.0 (R-61): tick or untick a position an advanced training day trains. */
  evTrains(el) {
    const ev = App.M.eventByKey[el.dataset.event || App.ui.eventKey], g = el.dataset.g; if (!ev || !g) return;
    const groups = App.M.rulesList.map(r => r.group), cur = C.listOf(ev.row['Trains Positions']).filter(x => x.toLowerCase() !== g.toLowerCase()), next = el.checked ? cur.concat(g) : cur;
    const v = groups.filter(x => next.some(n => n.toLowerCase() === x.toLowerCase())).join(', ');  // in the Skill rules' order (2.43.0 bug-check: whatever case the Sheet had)
    Store.commit((el.checked ? 'Trains ' : 'No longer trains ') + g + ': ' + ev.name, tx => tx.patch('Events', ev.key, { 'Trains Positions': v }));
  },
  /** 2.52.0 (1522, 1523): Crew call / Crew done: only that side becomes custom; the other keeps following the event. */
  shCrew(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.key]; if (!s) return;
    const r = C.crewTimeFields(M, s.key, el.dataset.side, el.value);
    if (r.error) { UI.toast(r.error, 'err'); UI.render(true); return; }
    const f = r.fields, same = String(s.row['Custom Start'] || '') === f['Custom Start'] && String(s.row['Custom End'] || '') === f['Custom End'] && (s.row.Timing || s.timing) === f.Timing;
    if (same && r.start === s.start && r.end === s.end) { UI.render(true); return; }
    const what = (el.dataset.side === 'start' ? 'Crew call' : 'Crew done') + ' for ' + s.label + ': ' + (el.value ? C.fmtTime(el.value) : 'the usual');
    EvEdit.apply({ shift: s.key, fields: f }, { label: what }).then(ok => { if (!ok) UI.render(true); });
  },
  shCrewUsual(el) { Act.shCrew({ dataset: el.dataset, value: '' }); },
  shField(el) {
    let v = el.value; const k = el.dataset.k, s = App.M.shiftByKey[el.dataset.key];
    if (k === 'Timing' && v === 'Custom' && !s.row['Custom Start']) {
      Store.commit('Custom times for ' + s.label, tx => tx.patch('Shifts', s.key, { Timing: 'Custom', 'Custom Start': s.start, 'Custom End': s.end })); return;
    }
    if ((k === 'Custom Start' || k === 'Custom End') && v) v = v.slice(0, 16);
    if ((k === 'Custom Start' || k === 'Custom End') && !v) return Act.shCrew({ dataset: { key: s.key, side: k === 'Custom Start' ? 'start' : 'end' }, value: '' });  // 2.52.0 (1522): a blank side = the usual
    const cs = k === 'Custom Start' ? v : (s.row['Custom Start'] || s.start), ce = k === 'Custom End' ? v : (s.row['Custom End'] || s.end);
    if ((k === 'Custom Start' || k === 'Custom End') && ce <= cs) { UI.toast('The shift has to end after it starts.', 'err'); UI.render(true); return; }
    if ((k === 'Custom Start' || k === 'Custom End') && C.hoursBetween(cs, ce) > 16) { UI.toast('That shift would be ' + C.fmtHours(C.hoursBetween(cs, ce)) + ' long. Check the dates.', 'err'); UI.render(true); return; }
    if (k === 'Custom Start' || k === 'Custom End' || k === 'Timing') { EvEdit.apply({ shift: s.key, fields: { [k]: v } }, { label: 'Edit shift: ' + k }).then(ok => { if (!ok) UI.render(true); }); return; }
    Store.commit('Edit shift: ' + k, tx => tx.patch('Shifts', s.key, { [k]: v }));
  },
  _sentTrips(shiftKeys) {
    const sent = FT.all().filter(r => shiftKeys.indexOf(r.shift.key) >= 0 && ['Exported', 'Submitted', 'Approved'].indexOf(r.status) >= 0);
    return sent.length ? 'Field trip forms already ' + (sent.some(r => r.status !== 'Exported') ? 'filed' : 'exported') + ': ' + sent.map(r => r.school + ' (' + r.status.toLowerCase() + ')').join(', ') + '.' : '';
  },
  async shCheck(el) {
    const s0 = App.M.shiftByKey[el.dataset.key], k = el.dataset.k;
    const off = (k === 'Field Trip Needed' && !el.checked) || (k === 'Cancelled' && el.checked), sent = off ? Act._sentTrips([s0.key]) : '';
    if (sent && !await UI.confirm(k === 'Cancelled' ? 'Cancel this shift?' : 'No field trip needed?', sent + ' Withdraw them with the district; they stay listed in Field trips until you mark them Not needed.', k === 'Cancelled' ? 'Cancel shift' : 'Yes, not needed', 'danger')) { UI.render(true); return; }
    Act._shCheck(el);
  },
  _shCheck(el) { const s = App.M.shiftByKey[el.dataset.key]; Store.commit((el.checked ? 'Set ' : 'Clear ') + el.dataset.k.toLowerCase(), tx => tx.patch('Shifts', s.key, { [el.dataset.k]: el.checked })); },
  addShift(el) {
    const ev = App.M.eventByKey[el.dataset.event], n = ev.shifts.length + 1, now = App.now();
    const first = ev.shifts[0];
    if (Store.commit('Add shift to ' + ev.name, tx => tx.put('Shifts', { 'Shift Key': H.newKey('Shifts'), 'Event Key': ev.key, 'Shift Name': ev.name + ' Shift ' + n, Timing: 'Custom',
      'Custom Start': first ? first.start : ev.startDT, 'Custom End': first ? first.end : ev.endDT, 'Availability Form': '', 'Field Trip Needed': first ? C.bool(first.row['Field Trip Needed']) : false,
      Cancelled: false, 'Roles Override': '', Notes: '', 'Created At': now, 'Updated At': now })))
      UI.toast('Shift added with custom times. Adjust its start and end below.');
  },
  /** 2.21.0 (decision 623): picking a type in New event fills its usual start and end. */
  neType(el) { const st = $('#neStart'), en = $('#neEnd'); if (!st || !en) return; const tt = H.pickedTimes(el.value); st.value = tt.start; en.value = tt.end; },  // bug-check: every type, from its own times or the fallback, never the old boxes
  newEvent(el) {
    const M = App.M, lists = k => M.db.Lists.map(l => l[k]).filter(Boolean), today = M.now.slice(0, 10);
    const d = el && el.dataset && C.isDate(el.dataset.d) ? el.dataset.d : App.ui.month === today.slice(0, 7) ? today : App.ui.month + '-15';  // 2.12.0: a day's + on the Calendar; B-11 (EV-10): this month starts on today, not the 15th
    const ind = App.ui.mode === 'ind', types = H.scopeTypes();  // 2.16.0: Independent › Games makes games of its sports
    if (!types.length) { UI.toast(ind ? 'Add a sport first: Settings › Independent › Sports.' : 'Add an event type first: Settings › Crews › Event types.', 'err', 6000); return; }
    const t0 = ind || types.indexOf('Football') < 0 ? types[0] : 'Football', tt = H.pickedTimes(t0);  // 2.21.0 (decision 623): the type's usual start and length
    UI.modal('<div class="modal-h"><div class="modal-t">' + (ind ? 'New game' : 'New event') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">Name<input id="neName" class="inp" placeholder="' + (ind ? 'East Volleyball vs Sachse' : 'High vs Rockwall') + '" autofocus></label>' +
      '<div class="grid-2"><label class="field">Type<select id="neType" class="sel" data-change="neType">' + types.map(t => opt(t, t, t0)).join('') + '</select></label>' +
      '<label class="field">Date<input id="neDate" class="inp" type="date" value="' + esc(d) + '"></label>' +
      '<label class="field">Starts<input id="neStart" class="inp" type="time" value="' + tt.start + '"></label><label class="field">Ends<input id="neEnd" class="inp" type="time" value="' + tt.end + '"></label>' +
      '<label class="field">Home school<select id="neHome" class="sel">' + opt('', 'None (district)', '') + lists('Schools').map(x => opt(x, x, '')).join('') + '</select></label>' +
      '<label class="field">Opponent<input id="neAway" class="inp" placeholder="Blank if not a game"></label>' +
      '<label class="field">Venue <span class="hint">Add new ones in Settings › General › Places › Venues</span><select id="neVenue" class="sel">' + Views.events.venues('').map(x => opt(x, x, '')).join('') + '</select></label></div>' +
      (ind ? '' : '<label class="check"><input id="neTasks" type="checkbox" checked>Add the default prep tasks for this type</label>' +
      '<label class="check"><input id="neTrip" type="checkbox">Needs a field trip form</label>') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="createEvent">' + (ind ? 'Add the game' : 'Add the event') + '</button></div>');
  },
  async createEvent() {
    const v = id => ($('#' + id) || {}).value || '', M = App.M;
    const name = v('neName').trim(), type = v('neType'), date = v('neDate'), ind = !!(M.types[type] || {}).independent;
    let st = v('neStart'), en = v('neEnd');
    const autoEnd = ind && C.isTime(st) && !C.isTime(en);
    if (autoEnd) en = C.addMin('2000-01-01T' + C.normTime(st), C.gameLen(M, { type })).slice(11, 16);  // the sport's game length (2.21.0)
    if (!name || !C.isDate(date) || !C.isTime(st) || !C.isTime(en)) { UI.toast(ind ? 'Add a name, date and start (the end is the game length later if you leave it blank).' : 'Add a name, date, start and end.', 'err'); return; }  // your call on 416
    if (st && C.timeMin(C.normTime(en)) === C.timeMin(C.normTime(st))) { UI.toast('The event starts and ends at the same time. Fix the end time.', 'err'); return; }
    if (st && !autoEnd && C.timeMin(C.normTime(en)) < C.timeMin(C.normTime(st))) {
      // Ask without losing the form: the confirm dialog replaces this one, so keep its values.
      const keep = { neName: v('neName'), neType: type, neDate: date, neStart: st, neEnd: en, neHome: v('neHome'), neAway: v('neAway'), neVenue: v('neVenue'), neTasks: ($('#neTasks') || {}).checked, neTrip: ($('#neTrip') || {}).checked };
      const ok = await UI.confirm('Ends after midnight?', 'Ending at ' + C.fmtTime(C.normTime(en)) + ' with a ' + C.fmtTime(C.normTime(st)) + ' start means the event runs into the next day (' + C.fmtHours((C.timeMin(C.normTime(en)) + 1440 - C.timeMin(C.normTime(st))) / 60) + '). Is that right?', 'Yes, overnight');
      Act.newEvent();
      Object.keys(keep).forEach(id => { const el = $('#' + id); if (!el) return; if (el.type === 'checkbox') el.checked = keep[id]; else el.value = keep[id]; });
      if (!ok) { const el = $('#neEnd'); if (el) el.focus(); return; }
    }
    const yr = M.yearRow;
    if (yr['First Day'] && yr['Last Day'] && (date < yr['First Day'] || date > yr['Last Day'])) { UI.toast(C.fmtDate(date, { year: true }) + ' is outside ' + M.year + '. Pick a date in this school year.', 'err'); return; }
    const rule = M.types[type] || {}, now = App.now(), ek = H.newKey('Events'), sk = H.newKey('Shifts');
    const home = v('neHome'), away = v('neAway').trim(), venue = v('neVenue'), trip = !!($('#neTrip') || {}).checked, withTasks = ($('#neTasks') || { checked: true }).checked;
    const why = C.notOurGame({ name, away, type }, M); if (why) { UI.toast(name + ' looks like ' + why + '. PiRaiders never schedules JV, freshman or away games.', 'err', 9000); return; }  // 2.23.0 (675, 681)
    UI.closeModal();  // read every field before the dialog is removed
    const rows = C.newEventRows(M, { name, type, date, start: st, end: en, home, away, venue, trip }, { event: ek, shift: sk }, now);
    Store.commit('Add ' + name, tx => { tx.put('Events', rows.event); if (rows.shift) tx.put('Shifts', rows.shift); });  // 2.13.0: an independent game has no shift
    if (withTasks) {
      const ev = App.M.eventByKey[ek];
      if (ev) { const rows = C.tasksFromTemplates(App.M, ev, Store.rows('Prep Tasks').concat((App.boot.keyMax && App.boot.keyMax['Prep Tasks']) ? [{ 'Task Key': App.boot.keyMax['Prep Tasks'] }] : [])); if (rows.length && Store.commit('Add prep tasks', tx => rows.forEach(r => tx.put('Prep Tasks', r)), {})) {
        const t = Store.undo.pop(), e = Store.undo.pop(); Store.undo.push({ label: e.label, changes: e.changes.concat(t.changes) });  // one Undo removes the event and its tasks
      } }
    }
    App.ui.eventKey = ek; App.ui.month = date.slice(0, 7);
    if (App.ui.eventScope === 'upcoming' && date < App.M.now.slice(0, 10)) App.ui.eventScope = 'season';  // 2.104.0 bug-check: a new event in the past stays on screen
    App.rebuild(); App.persistUI(); UI.render();
    // B-11 (EV-10): "It goes on the Games form" named the form but not what it is
    UI.toast(rows.shift ? name + ' created with one shift. Students see it on the ' + (App.M.shiftByKey[sk] ? App.M.shiftByKey[sk].form + ' ' : '') + 'availability form (Availability › Forms) the next time you add new shifts to it.' : name + ' created: an independent filming game, so no crew shift' + (trip ? ' or field trip form' : '') + (st ? '' : ', time to be confirmed') + '.');
  },
  taskDone(el) { const t = Store.get('Prep Tasks', el.dataset.key); Store.commit((el.checked ? 'Done: ' : 'Not done: ') + t.Task, tx => tx.patch('Prep Tasks', t['Task Key'], { Done: el.checked, 'Done At': el.checked ? App.now() : '' })); },
  taskOwner(el) { Store.commit('Change task owner', tx => tx.patch('Prep Tasks', el.dataset.key, { Owner: el.value })); },
  taskDel(el) { const t = Store.get('Prep Tasks', el.dataset.key); Store.commit('Remove task: ' + t.Task, tx => tx.del('Prep Tasks', t['Task Key'])); UI.toast('Task removed.', '', 4000, { label: 'Undo', run: () => Store.undoStep() }); },
  taskAdd(el) {
    const text = ($('#newTask') || {}).value || '', due = ($('#newTaskDue') || {}).value || '';
    if (!text.trim()) { UI.toast('Type the task first.'); return; }
    Store.commit('Add task', tx => tx.put('Prep Tasks', { 'Task Key': H.newKey('Prep Tasks'), 'School Year': App.M.year, 'Event Key': el.dataset.event, Task: text.trim(), 'Due Date': due, Owner: '', Done: false, 'Done At': '', Notes: '' }));
  },
  taskTemplates(el) {
    const ev = App.M.eventByKey[el.dataset.event], have = C.prepFor(App.M, ev.key).map(t => C.norm(t.Task));
    const km = App.boot.keyMax && App.boot.keyMax['Prep Tasks'];
    const rows = C.tasksFromTemplates(App.M, ev, Store.rows('Prep Tasks').concat(km ? [{ 'Task Key': km }] : [])).filter(r => have.indexOf(C.norm(r.Task)) < 0);
    if (!rows.length) { UI.toast('The defaults are already on the list.'); return; }
    Store.commit('Add ' + plural(rows.length, 'default task'), tx => rows.forEach(r => tx.put('Prep Tasks', r)));
  },
  ftOpen(el) {
    const d = el && el.dataset && el.dataset.date;
    UI.setMode('sched'); App.ui.tab = 'trips';  // 2.16.0: field trips stay in Crews (decision 498); 2.84.0: Crews › Files; 2.103.0 (R-121 part 2, 2581): Field trips
    if (d && d < App.M.now.slice(0, 10)) App.ui.ftScope = 'all';
    else if (d && App.ui.ftScope === 'month' && d.slice(0, 7) !== App.ui.month) App.ui.ftScope = 'upcoming';  // B-03 (backlog, 2601): an event in another month shows (as from Today), the shared month stays
    App.persistUI(); UI.render(); window.scrollTo(0, 0);
  },
  copyRoster(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift], crew = C.studentsOnShift(M, s);
    const lines = Object.keys(crew).map(k => H.stu(k)).sort((a, b) => a.name.localeCompare(b.name)).map(st => [st.name, st.last, st.school, st.grade || ''].join('\t'));
    UI.copy('First\tLast\tSchool\tGrade\n' + lines.join('\n'), null, 'Roster');
  },
  attOpen(el) { App.ui.attOpen = Object.assign({}, App.ui.attOpen, { [el.dataset.shift]: true }); UI.render(); },
  attSet(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift], k = el.dataset.student, cur = Store.get('Attendance', s.key + '|' + k), v = el.dataset.v, now = App.now();
    if (cur && cur.Status === v) { Store.commit('Clear attendance', tx => tx.del('Attendance', s.key + '|' + k)); return; }
    const row = C.attendanceRow(cur, s, k, M.year, v, now);  // 2.40.0 (R-58): the one rule, shared with Schedule › Shift
    if (!row) return;
    Store.commit(H.stu(k).name + ': ' + v, tx => tx.put('Attendance', row));
  },
  attHours(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift], k = el.dataset.student, cur = Store.get('Attendance', s.key + '|' + k);
    const v = el.value === '' ? '' : Math.max(0, Math.min(24, Number(el.value)));
    const row = Object.assign({ 'Shift Key': s.key, 'Student Key': k, 'School Year': M.year, Status: 'Present', 'Check In': '', 'Check Out': '', Notes: '' }, cur || {}, { 'Hours Credited': v, 'Recorded At': App.now() });
    Store.commit('Credit hours for ' + H.stu(k).name, tx => tx.put('Attendance', row));
  },
  wlOpen(el) {
    UI.closePop();
    const M = App.M, sk = el.dataset.shift, k = el.dataset.student, s = M.shiftByKey[sk];
    const cur = (M.workLog[sk + '|' + k] || []).map(r => ({ kind: r.kind, role: r.role, hours: r.hours === null ? '' : r.hours, notes: r.notes }));
    const planned = C.crewOf(M, s).filter(a => a.student === k);
    const rows = cur.length ? cur : planned.length ? planned.map(a => ({ kind: 'Worked', role: a.role, hours: '', notes: '' })) : [{ kind: 'Worked', role: s.mode === 'Everyone' ? 'TRAIN' : 'CAM1', hours: '', notes: '' }];
    App.tmp.wl = { shift: sk, student: k, rows: rows };
    Views.events.wlModal();
  },
  wlEdit(el) {
    if (!App.tmp.wl) return;  // the dialog already closed
    const r = App.tmp.wl.rows[+el.dataset.i], key = el.dataset.k; if (!r) return;
    r[key] = key === 'hours' ? (el.value === '' ? '' : Math.max(0, Math.min(24, Number(el.value)))) : el.value;
    // Hours commit on blur, often because Save was clicked: rebuilding the dialog then would swallow that click.
    if (key !== 'hours') Views.events.wlModal();
  },
  wlAdd(el) {
    const w = App.tmp.wl, planned = C.crewOf(App.M, App.M.shiftByKey[w.shift]).filter(a => a.student === w.student).map(a => a.role);
    const other = App.M.shiftByKey[w.shift].needed.filter(r => planned.indexOf(r) < 0)[0] || 'REPLAY';
    w.rows.push({ kind: el.dataset.kind, role: other, hours: '', notes: '' });
    Views.events.wlModal();
  },
  wlDel(el) { App.tmp.wl.rows.splice(+el.dataset.i, 1); Views.events.wlModal(); },
  wlHalf() {
    const w = App.tmp.wl, s = App.M.shiftByKey[w.shift], c = C.credit(App.M, s, w.student), half = Math.round(c.hours * 2) / 4;
    const first = c.planned[0], other = s.needed.filter(r => r !== first)[0] || 'REPLAY';
    w.rows = [{ kind: 'Worked', role: first, hours: half, notes: '' }, { kind: 'Worked', role: other, hours: Math.round((c.hours - half) * 100) / 100, notes: '' }].concat(w.rows.filter(r => r.kind === 'Shadow'));
    Views.events.wlModal();
  },
  wlClear() {
    const w = App.tmp.wl, M = App.M;
    const onCrew = C.crewOf(M, M.shiftByKey[w.shift]).some(a => a.student === w.student), att = Store.get('Attendance', w.shift + '|' + w.student);
    Store.commit(H.stu(w.student).name + ': back to the planned role', tx => {
      (M.workLog[w.shift + '|' + w.student] || []).forEach(r => tx.del('Work Log', [w.shift, w.student, r.role, r.kind].join('|')));
      if (!onCrew && att && /Helped without being on the crew/.test(att.Notes || '')) tx.del('Attendance', w.shift + '|' + w.student);
    });
    App.tmp.wl = null; UI.closeModal();
  },
  wlSave() {
    const w = App.tmp.wl, M = App.M, s = M.shiftByKey[w.shift], now = App.now();
    const seen = {}, rows = w.rows.filter(r => { const k = r.role + '|' + r.kind; if (seen[k] || !M.roleByKey[r.role]) return false; seen[k] = 1; return true; });
    const planned = C.crewOf(M, s).filter(a => a.student === w.student).map(a => a.role);
    const asPlanned = rows.length === planned.length && rows.every(r => r.kind === 'Worked' && planned.indexOf(r.role) >= 0 && r.hours === '');
    Store.commit(H.stu(w.student).name + ' on ' + s.label + ': ' + (asPlanned ? 'as planned' : rows.map(r => (r.kind === 'Shadow' ? 'shadowed ' : '') + H.role(r.role).short).join(', ')), tx => {
      (M.workLog[w.shift + '|' + w.student] || []).forEach(r => { if (!rows.some(x => x.role === r.role && x.kind === r.kind)) tx.del('Work Log', [w.shift, w.student, r.role, r.kind].join('|')); });
      if (asPlanned) { rows.forEach(r => tx.del('Work Log', [w.shift, w.student, r.role, r.kind].join('|'))); return; }
      rows.forEach(r => tx.put('Work Log', { 'Shift Key': w.shift, 'Student Key': w.student, 'Role Key': r.role, Kind: r.kind, 'School Year': M.year, Hours: r.hours, Notes: r.notes || '', 'Recorded At': now }));
      if (!planned.length && !tx.get('Attendance', w.shift + '|' + w.student)) tx.put('Attendance', { 'Shift Key': w.shift, 'Student Key': w.student, 'School Year': M.year, Status: 'Present', 'Check In': '', 'Check Out': '', 'Hours Credited': '', Notes: 'Helped without being on the crew.', 'Recorded At': now });
    });
    App.tmp.wl = null; UI.closeModal();
  },
  wlHelper(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift], on = C.studentsOnShift(M, s);
    const list = M.students.filter(x => x.active && !on[x.key]);
    UI.pop(el, '<div class="stack" style="gap:4px;max-height:320px;overflow:auto;min-width:220px"><b>Who helped?</b>' + list.map(x => '<button class="opt" data-act="wlOpen" data-shift="' + esc(s.key) + '" data-student="' + esc(x.key) + '"><span class="opt-t">' + esc(x.name) + '</span></button>').join('') + '</div>');
  },
  attAll(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift]; if (!s) return;
    const crew = C.attendanceCount(M, s).rest, now = App.now();
    if (!crew.length) { UI.toast('Everyone on this shift is already recorded.'); return; }
    if (!Store.commit('Mark ' + plural(crew.length, 'student') + ' present', tx => crew.forEach(k => tx.put('Attendance', C.attendanceRow(null, s, k, M.year, 'Present', now))))) return;
    // 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 14): Next opens the next event with attendance to record, oldest first, where you
    // record it now (the event page's Crew tab, or the shift beside the month); it never marks anyone itself.
    const nx = C.attendanceToRecord(App.M, App.M.now.slice(0, 10)).filter(x => x.key !== s.key)[0], acts = [{ label: 'Undo', run: () => Store.undoStep() }];
    const onPage = App.ui.tab === 'events' || App.ui.tab === 'i-games';
    // 2.95.2 (2436): on Schedule beside the month, the Next is on the title row's done line (the panel's shift is this one), so the
    // message is one short line with Undo: the toast, the lead and the panel no longer say the same thing three times
    const ps = App.ui.tab === 'schedule' ? Views.schedule.panelShift() : null, onSched = !!ps && ps.key === s.key && !!Views.schedule.attDone(ps) && !(App.suggestions.length + App.shadowSugg.length);
    if (onSched) { UI.toast(plural(crew.length, 'student') + ' marked present on ' + C.fmtDate(s.date) + '.', '', 9000, acts); return; }
    if (nx) acts.push({ label: 'Next: ' + C.fmtDate(nx.date) + ' attendance', run: () => {
      if (onPage) { Act.openEvent({ dataset: { event: nx.eventKey, etab: 'crew' } }); App.ui.evShiftKey = nx.key; UI.render(); UI.flash('[data-fid="evp-att-lead"]||[data-act="attAll"][data-shift="' + cssv(nx.key) + '"]', true); }
      else UI.goTo({ tab: 'schedule', ui: { month: nx.month, shiftKey: nx.key, schedView: 'shift', sel: '' }, rebuild: true, to: '[data-fid="sh-att-all"]' });
    } });
    UI.toast(plural(crew.length, 'student') + ' marked present on ' + C.fmtDate(s.date) + '. ' + (nx ? 'Next to record: ' + C.fmtDate(nx.date) + ' ' + nx.label + '.' : 'Attendance is up to date.') + ' Save to keep it.', '', 9000, acts);
  }
});

/* ---------------- 2.12.0: the event pop-up (edit in place, R-17), It’s fine, Duplicate, Delete */
Object.assign(Act, {
  /** The small editor: name, date, times, venue, opponent, date confirmed (decision 306). From the Calendar, the Events list,
   * Schedule › (shift) and Home › Next up. data-focus="date" puts the cursor on the date (a long press on the Calendar: Move to…). */
  evPop(el) {
    const M = App.M, ev = M.eventByKey[el.dataset.event]; if (!ev) return;
    if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
    const r = ev.row, venues = Views.events.venues(r.Venue);
    App.tmp.evPop = { event: ev.key };
    UI.pop(el, '<div class="evpop stack" style="gap:8px" data-evpop="' + esc(ev.key) + '" role="dialog" aria-label="' + esc(ev.name) + '"><div class="pop-h"><b class="evpop-t">' + esc(ev.name) + '</b>' + (ev.cancelled ? tag('Cancelled', 'bad') : '') + '</div>' +
      '<label class="field">Event name<input id="epName" class="inp sm" value="' + esc(r['Event Name']) + '" data-enter="evPopSave"></label>' +
      '<div class="evpop-2"><label class="field">Date<input id="epDate" class="inp sm" type="date" value="' + esc(ev.date) + '" data-enter="evPopSave"></label>' +
      '<label class="field">Starts<input id="epStart" class="inp sm" type="time" value="' + esc(C.isTime(ev.start) ? C.normTime(ev.start) : '') + '" data-enter="evPopSave"></label>' +
      '<label class="field">Ends<input id="epEnd" class="inp sm" type="time" value="' + esc(C.isTime(ev.end) ? C.normTime(ev.end) : '') + '" data-enter="evPopSave"></label></div>' +
      '<label class="field">Venue<select id="epVenue" class="sel sm">' + opt('', 'Choose a venue', r.Venue) + venues.map(v => opt(v, v, r.Venue)).join('') + '</select></label>' +
      '<label class="field">Opponent<input id="epAway" class="inp sm" value="' + esc(r['Away School']) + '" placeholder="Blank for non-games" data-enter="evPopSave"></label>' +
      '<label class="check"><input id="epConfirmed" type="checkbox"' + (ev.tentative ? '' : ' checked') + '>Date confirmed</label>' +
      FILES.links(ev, { size: 'xs' }) +  // 2.38.0 (R-34)
      '<div class="row evpop-f"><button class="btn sm primary" data-act="evPopSave">Save</button><button class="btn sm ghost" data-act="openEvent" data-event="' + esc(ev.key) + '">Open the event</button></div></div>');
    const f = $(el.dataset.focus === 'date' ? '#epDate' : '#epName'); if (f) { f.focus(); if (f.select && el.dataset.focus !== 'date') f.select(); }
  },
  async evPopSave() {
    const p = App.tmp.evPop, ev = p && App.M.eventByKey[p.event]; if (!ev) { UI.closePop(); return; }
    const v = id => { const x = $('#' + id); return x ? (x.type === 'checkbox' ? x.checked : x.value) : null; };
    const want = { 'Event Name': v('epName'), 'Event Date': v('epDate'), 'Event Start': v('epStart'), 'Event End': v('epEnd'), Venue: v('epVenue'), 'Away School': v('epAway'), Tentative: v('epConfirmed') === null ? null : !v('epConfirmed') };
    const r = ev.row, f = {};
    Object.keys(want).forEach(k => {
      if (want[k] === null) return;
      const cur = k === 'Tentative' ? C.bool(r.Tentative) : k === 'Event Start' || k === 'Event End' ? (C.isTime(r[k]) ? C.normTime(r[k]) : '') : String(r[k] === undefined || r[k] === null ? '' : r[k]);
      if (k === 'Tentative' ? want[k] !== cur : String(want[k]).trim() !== String(cur).trim()) f[k] = typeof want[k] === 'string' ? want[k].trim() : want[k];
    });
    if (!Object.keys(f).length) { UI.closePop(); App.tmp.evPop = null; return; }
    // Typing mistakes keep the pop-up open with what you typed (QA: one bad box used to throw away the rest).
    ['Event Name', 'Away School'].forEach(k => { if (k in f) f[k] = C.cleanText(f[k]); });  // checked here so the pop-up stays open
    const bad = 'Event Name' in f && !f['Event Name'] ? ['epName', 'An event needs a name.'] :
      ('Event Start' in f || 'Event End' in f) && C.isTime(want['Event Start']) !== C.isTime(want['Event End']) && !(ev.independent && C.isTime(want['Event Start'])) ? [C.isTime(want['Event Start']) ? 'epEnd' : 'epStart', 'An event needs a start and an end.'] : 'Event Date' in f && !C.isDate(f['Event Date']) ? ['epDate', 'Pick a date.'] :
      ['Event Start', 'Event End'].some(k => k in f && !C.isTime(f[k])) ? ['epStart', 'An event needs a start and an end.'] :
      C.isTime(want['Event Start']) && C.isTime(want['Event End']) && C.timeMin(want['Event Start']) === C.timeMin(want['Event End']) ? ['epEnd', 'The event starts and ends at the same time.'] : null;
    if (bad) { UI.toast(bad[1], 'err'); const x = $('#' + bad[0]); if (x) x.focus(); return; }
    const typed = {}; ['epName', 'epDate', 'epStart', 'epEnd', 'epVenue', 'epAway', 'epConfirmed'].forEach(id => { const x = $('#' + id); if (x) typed[id] = x.type === 'checkbox' ? x.checked : x.value; });
    const anchor = UI._popAnchor;
    UI.closePop(true); App.tmp.evPop = null;
    if (await EvEdit.apply({ event: ev.key, fields: f }, { label: 'Edit ' + ev.name })) return;
    // 2.12.2 (decision 346, your Change): Go back saves nothing and opens the pop-up again with everything you typed.
    setTimeout(() => {
      const a = anchor && anchor.isConnected ? anchor : $('[data-act="evPop"][data-event="' + cssv(ev.key) + '"]'); if (!a || $('#overlay')) return;
      Act.evPop(a);
      Object.keys(typed).forEach(id => { const x = $('#' + id); if (!x) return; if (x.type === 'checkbox') x.checked = typed[id]; else x.value = typed[id]; });
      const p = $('#pop .evpop'); if (p && !p.querySelector('.evpop-unsaved')) p.insertAdjacentHTML('afterbegin', '<div class="note warn evpop-unsaved" style="margin:0 0 8px;font-size:13px">Not saved. Fix the date or time, then Save.</div>');
      const d = $('#epDate'); if (d) d.focus();
    }, 0);
  },
  /** It’s fine: hide one problem on one event (decision 302). Stored in Events › Checks Hidden. */
  chkHide(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const list = ev.hidden.concat(el.dataset.check).filter((x, i, a) => x && a.indexOf(x) === i);
    UI.closePop(true);  // B-07: the cursor goes back to what opened the pop-up (Events › Grid's Problems button)
    if (Store.commit('It’s fine: ' + ev.name, tx => tx.patch('Events', ev.key, { 'Checks Hidden': list.join(',') })))
      UI.toast('Hidden on ' + ev.name + '. Settings › Crews › Data check lists it under Hidden.', '', 6000, { label: 'Undo' });
  },
  chkShow(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    UI.closePop(true);  // B-07: as It’s fine
    Store.commit('Show again: ' + ev.name, tx => tx.patch('Events', ev.key, { 'Checks Hidden': ev.hidden.filter(x => x !== el.dataset.check).join(',') }));
  },
  /** Delete an event (with its shifts and prep tasks) or one shift, only while nothing points at it (decision 296). */
  async evDelete(el) {
    const M = App.M, ref = el.dataset.event || el.dataset.shift, ev = M.eventByKey[ref], sh = M.shiftByKey[ref];
    const what = ev ? ev.name + ' (' + C.fmtDate(ev.date) + ')' : sh ? sh.label : ''; if (!what) return;
    const why = C.deleteBlockers(M, ref);
    if (why.length) { UI.toast('Can’t delete ' + what + ': it has ' + why.join(', ') + '. Cancel it instead.', 'err', 8000); return; }
    if (!await UI.confirm('Delete ' + what + '?', ev ? 'The event, its ' + plural(ev.shifts.length, 'shift') + ' and its prep tasks go. Nothing else points at it yet. Undo brings it back until you save.' : 'This shift goes. Nothing points at it yet.', 'Delete', 'danger')) return;
    const rows = C.deleteRows(M, ref);
    if (Store.commit('Delete ' + what, tx => rows.forEach(r => tx.del(r.table, r.key)))) {
      if (ev && App.ui.eventKey === ev.key) App.ui.eventKey = '';
      UI.toast('Deleted ' + what + '. Save to keep it.', '', 6000, { label: 'Undo' });
    }
  },
  /** Duplicate: one event to a date you pick (the Grid's Duplicate handles several). */
  evDup(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    UI.closePop();
    UI.modal('<div class="modal-h"><div class="modal-t">Duplicate ' + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">A copy with the same name, type, times, venue and shifts, on the date you pick. Its crew, answers and prep tasks start empty (it gets its type’s prep tasks).</p>' +
      '<label class="field">New date<input id="dupDate" class="inp" type="date" value="' + esc(C.addDays(ev.date, 7)) + '" autofocus></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="gDupGo" data-event="' + esc(ev.key) + '">Duplicate</button></div>');
  }
});
