/* Today and Needs you (2.85.0, R-118 slice 2: decisions 2186 (U-21), 2229–2245; built to docs/DESIGN.md).
 * 2.118.1 (R-159, 2842–2843): the Open roles row carries its seats; C.needsList drops a shift with its own seat row; Fill roles on that row's ….
 * 2.104.0 (R-121 part 3, 2584): Today, Needs you and the To-do go by today's month (UI.nowMonth), never the month picked elsewhere.
 * Home's first tab is Today: the New school year checklist while it shows, one Needs you list for every workspace, Next up and
 * Fairness (they were on Crews › Overview), then the calendar. Each workspace's first tab opens with a strip of its own rows
 * (NEEDS.strip, put under the page title by UI.render). The four Overviews are gone: Hiring › Overview's plan is Hiring › Season,
 * Independent's game tables are on Sign-ups, Inventory's gear panels on Items (docs/notes/home-todo-email.md › 2.85.0).
 *  - What shows once and what counts is core's (C.needsList): the To-do (C.todoList) plus the checks the app sees now, gathered here
 *    from the rules that were the Overview cards (C.attention, the hiring needs, C.equipStatus, C.subsToConfirm, HRS, C.invModel).
 *  - A row: what it is, when it's due, its workspace, one button that opens the exact work; anything else it can do sits behind its …
 *    (NEEDS.more). A To-do item keeps its tick. The same count is on Today's title, the strips and the workspace buttons. */
'use strict';

const NEEDS = {
  /** Each workspace: [its name, its first tab (the strip's place)]. */
  WS: { crew: ['Crews', 'schedule'], hire: ['Hiring', 'h-applicants'], ind: ['Independent', 'i-games'], hours: ['Hours', 'k-checks'], inv: ['Inventory', 'v-items'] },
  firstTab(ws) { return (NEEDS.WS[ws] || [])[1] || ''; },
  /** 2.91.0 (R-118 slice 8, 5-second test): Hours is a Crews tab, and its rows are that screen's own work (the checks, the import), so Crews › Hours
   * draws no strip of them (they read as a second Import button); Today still lists them. */
  wsOfTab(tab) { return Object.keys(NEEDS.WS).filter(w => w !== 'hours' && NEEDS.WS[w][1] === tab)[0] || ''; },
  /** A button: { label, act, data: {…} } or attrs (a ready attribute string). */
  btn(label, act, data, attrs) { return { label, act, data: data || {}, attrs: attrs || '' }; },
  /** R-159: Fill roles for one shift: Crews › Schedule's month, on that shift's empty seat (where Auto-fill suggests people). */
  /** R-152 part 2 (2757): Email who's free… for one shift (its first open role ticked; the window lists the others). */
  emailFree(s, named) { return NEEDS.btn(named ? 'Email who’s free: ' + C.fmtDate(s.date, { weekday: false }) + ' ' + s.label + '…' : 'Email who’s free…', 'openShiftEmail', { shift: s.key, role: '*' }); },
  fillRoles(s) { return NEEDS.goTo('Fill roles', 'schedule', { schedView: 'month', month: s.month }, '.mcell.empty[data-shift2="' + cssv(s.key) + '"]'); },
  goTo(label, tab, ui, to) {
    // 2.104.0 bug-check (R-121 part 3): Today counts by today's month, so a row's button opens a per-month screen on that month too
    if (/^(schedule|availability|tell|files)$/.test(tab) && !(ui && ui.month)) ui = Object.assign({ month: UI.nowMonth() }, ui);
    const d = { tab }; Object.keys(ui || {}).forEach(k => { d['ui-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())] = ui[k]; }); if (to) d.to = to; return NEEDS.btn(label, 'go', d); },
  /* ---- The checks the app sees right now (each rule is where it was; these only turn them into rows) */
  /** Crews (Crews › Overview's cards): open roles, decisions, sign-ups, answers, problems, the post, field trip forms, prep tasks, Data check.
   * Skill notices (information: People's badge) and Unsaved changes (the top bar) are not rows (decisions 2232, 2240). */
  crew() {
    const M = App.M, out = [], clear = []; if (!M.shifts.length) return { out, clear, hidden: [] };
    // R-169 part 2: what you marked It's fine is left out here (core's rule, C.needsFineApply); it is listed under Show hidden
    const f0 = Views.home.facts(), f = C.needsFineApply(M, f0, C.checksFine(M.settings, M.year)), month = UI.nowMonth(), today = M.now.slice(0, 10), ro = App.readOnly();
    f.pubs = f.posting[0].pubs; f.changes = f.posting[0].changes;
    const postFine = !!f.posting[0].postFine, noticeFine = !!(f.posting[0].changesFine && !f.changes.length), hid = {}; f.fineHidden.forEach(h => { hid[h.topic] = 1; });
    NEEDS._tripN = f.trips.length;  // 2.103.0 (R-121 part 2): Field trips' count in the side menu is this row's number
    const add = (topic, level, title, sub, due, b) => out.push({ id: 'crew:' + topic, ws: 'crew', topic, level, title, sub, due: due || today, btn: b });
    const firstOpen = f.openList[0] && f.openList[0].shift;  // R-169 bug-check: the first counted seat (a started shift isn't one)
    // R-159: the row carries the seats it counts, so a shift with its own "Fill N open seats" To-do row isn't counted twice (C.needsList)
    if (f.open) { const tx = C.openRolesText(f.openList); add('open', 'bad', tx.title, tx.sub, firstOpen && firstOpen.date,
      NEEDS.goTo('Fill roles', 'schedule', { schedView: 'month' }, firstOpen ? '.mcell.empty[data-shift2="' + cssv(firstOpen.key) + '"]' : '.mcell.empty'));
      out[out.length - 1].seats = f.openList.map(x => ({ key: x.shift.key, open: x.open, due: x.shift.date, btn: NEEDS.fillRoles(x.shift) })); 
      // R-152 part 2 (2757): Email who's free… beside each open shift that can still be emailed about, soonest first
      if (!ro) out[out.length - 1].more = f.openList.filter(x => C.openShiftRoles(M, x.shift).length).map(x => NEEDS.emailFree(x.shift, true)); } else if (!hid.open) clear.push('every role filled');
    if (f.decide.length) add('decide', 'bad', 'Need a decision: ' + f.decide.length, 'Scheduled people who are not confirmed available.', '', NEEDS.goTo('Decide', 'availability', { availView: 'decide' }, '.col-main .conf[data-dbl]')); else if (!hid.decide) clear.push('everyone scheduled said yes');
    if (f.signups.length) { const short = f.signups.filter(x => x.s.level === 'short'), first = f.signups[0];
      add('signups', short.length ? 'bad' : 'warn', 'Need sign-ups: ' + f.signups.length, short.length ? plural(short.length, 'shift') + ' with fewer Yes answers than positions.' : plural(f.signups.length, 'shift') + ' with fewer backups than you want.', first.shift.date,
        NEEDS.goTo('Open sign-ups','availability', { availView: 'responses', onlyShort: '1' }, '.colhead[data-shift="' + cssv(first.shift.key) + '"]')); } else if (!hid.signups) clear.push('enough sign-ups');
    if (f.nonResp.length) add('answers', 'warn', 'Haven’t answered: ' + f.nonResp.length, 'Students missing answers for upcoming shifts.', '', NEEDS.goTo('Open the answers','availability', { availView: 'responses' }, '[data-act="remindNonResp"]')); else if (!hid.answers) clear.push('everyone has answered');
    if (f.problems.length) add('problems', 'warn', 'Scheduling problems: ' + f.problems.length, 'Overlaps, long days, doubles, inactive students, or a shift someone’s skills counted on that fell through.', '', NEEDS.goTo('Open the problems','availability', { availView: 'decide' }, '.col-side .conf')); else if (!hid.problems) clear.push('no scheduling problems');
    const postEmpty = !!f.posting[0].empty;  // Q-025: no crew shifts this month, nothing to post
    if (!f.pubs.length) { if (postEmpty) clear.push('nothing to post'); else if (postFine) { /* R-169 part 2: marked It's fine */ } else if (!ro) add('posting', 'warn', 'Not posted yet: ' + C.fmtMonth(month), 'Share ' + C.fmtMonth(month) + ' in ParentSquare.', '', NEEDS.goTo('Tell people', 'tell', { tellStep: 'post' })); else clear.push('nothing to post'); }
    else if (f.changes && f.changes.length) add('notice', 'warn', 'Changes since posting: ' + f.changes.length, 'Compared with v' + f.pubs[0].Version + ' (' + C.fmtDate(f.pubs[0]['Recorded At']) + ').', '', NEEDS.goTo('Open the changes','tell', { tellStep: 'changes' }));
    if (out.length && out[out.length - 1].topic === 'notice') out[out.length - 1].more = [NEEDS.btn('List the changes…', 'sinceList', {})];  // 2.28.0's list window
    else if (!noticeFine && !postFine && !postEmpty) clear.push('the post matches');
    if (f.trips.length) add('trips', 'warn', 'Field trip forms: ' + f.trips.length, 'Requests in the next ' + plural(f.tripDays, 'day') + ' that still need a form' + (f.trips.some(r => r.changed) ? ' (some changed after export)' : '') + '.', '', NEEDS.btn('Field trips', 'ftOpen', {})); else if (!hid.trips) clear.push('no field trip forms due');
    if (f.tasks.length) { const first = f.tasks.slice().sort((a, b) => String(a['Due Date']).localeCompare(b['Due Date']))[0];
      add('prep', f.overdue.length ? 'bad' : 'warn', 'Prep tasks due: ' + f.tasks.length, f.overdue.length ? f.overdue.length + ' overdue. Rosters, graphics and BoxCast setup.' : 'Due in the next ' + plural(f.lookAhead, 'day') + '.', String(first['Due Date'] || '').slice(0, 10), NEEDS.btn('Prep tasks', 'prepGo', { event: first['Event Key'] })); } else clear.push('no prep tasks due');
    const dc = Views.setup.dataCount();
    if (dc.shown) add('health', dc.errors ? 'bad' : 'warn', dc.errors ? 'Data check: ' + plural(dc.errors, 'error') : 'Data check: ' + dc.shown + ' to look at', dc.errors ? 'Broken links between tables.' : 'Warnings, not errors.', '', NEEDS.goTo('Data check', 'setup', { setupView: 'health' }, '.conf')); else clear.push('Data check passed');
    // R-172 part 2 (3133): logos the overnight run linked, until Check them or 7 days; Undo takes them all off
    const lf = C.logoFoundOvernight(M, M.now);
    if (lf && !ro) { add('logos', 'warn', plural(lf.schools.length, 'logo') + ' linked online overnight', lf.schools.map(s => s.name).join(', ') + '. Found online with their source; check they’re right.', '', NEEDS.btn('Check them', 'lfSeen', { run: lf.run }));
      out[out.length - 1].more = [NEEDS.btn('Undo', 'lfUndoNight', { run: lf.run })]; }
    // R-172 part 3 (3300): the overnight run stopped at this school year's logo budget with new schools left
    const lb = C.logoBudgetLine(M);
    if (lb && !ro) add('logo budget', 'warn', plural(lb.n, 'new school') + ' without a logo', 'The logo finder stopped: this year’s budget is used.', '', NEEDS.btn('Find logos online…', 'lfOpen', {}));  // 5-second test: plainer title, a short line
    // R-169 part 2 (decision D-g): It's fine behind the … of the eight Crews check rows (not Prep tasks: a To-do tick; not Data check: its own This is fine)
    if (!ro) out.forEach(c => { if (C.NEEDS_FINE.some(t => t[0] === c.topic)) c.more = [NEEDS.btn('It’s fine', 'needFine', { topic: c.topic })].concat(c.more || []); });  // 5-second test: first, above a long Email who's free list
    return { out, clear, hidden: f.fineHidden };
  },
  /** Hiring (Hiring › Overview's cards that need you; In the queue and Interviews this week were information: Applicants › Queue, Interviews). */
  HIRE_BTN: { 'fix requests': 'Send fix links', 'fix dates': 'Open overdue fixes', rooms: 'Confirm rooms', references: 'Chase references', invites: 'Update invites', offers: 'Open loose ends', scorecards: 'Finish scorecards', seniors: 'Open seniors', 'offer replies': 'Open offers', 'the waitlist': 'Offer the next' },
  HIRE_CLEAR: { 'fix requests': 'no rule problems waiting', 'fix dates': 'nobody past a fix date', rooms: 'every booked room confirmed', references: 'no references waiting', invites: 'invites up to date', offers: 'offers are clean', scorecards: 'every interviewed applicant scored', seniors: 'seniors on plan', 'offer replies': 'every offer answered', 'the waitlist': 'no place to fill' },
  /** Bug-check (2.85.0): the Hiring step that is the same work as a card; the card's row stands for both (it has the button that does it). */
  HIRE_STEP: { 'fix requests': 'fixes', references: 'refs', scorecards: 'score', invites: 'invite', 'offer replies': 'replies' },
  hire() {
    const out = [], clear = []; if (!App.HM || !Views['h-season']) return { out, clear };
    Views['h-season'].cardSpecs().forEach(c => {
      if (c.cls !== 'bad' && c.cls !== 'warn') { if (c.cls === 'ok' && NEEDS.HIRE_CLEAR[c.topic]) clear.push(NEEDS.HIRE_CLEAR[c.topic]); return; }  // what is clear, never a problem's name (2.83.2's rule)
      out.push({ id: 'hire:' + c.topic, ws: 'hire', item: NEEDS.HIRE_STEP[c.topic] ? 'HIRE-' + NEEDS.HIRE_STEP[c.topic] : '', level: c.cls, title: c.title + (c.num ? ': ' + c.num : ''), sub: c.desc, btn: NEEDS.btn(NEEDS.HIRE_BTN[c.topic] || 'Open', c.act, {}, c.extra) });
    });
    return { out, clear };
  },
  /** Independent: the equipment and sign-up flags (It's handled behind …) and substitutes to confirm. */
  ind() {
    const out = []; if (!IND.anySport()) return { out, clear: [] };
    const M = App.M, EQ = C.equipStatus(M), ro = App.readOnly();
    EQ.flags.forEach(f => {
      if (f.code === 'gameChanged') return;  // Q-102 (his Dec 10 "showing up twice"): the To-do's "Tell … the new time" is this row (with Email the new time…)
      const it = C.equipItem(f), show = f.code === 'notCleared' && f.student && M.studentByKey[f.student] && C.indEligible(M, M.studentByKey[f.student]);
      const b = f.event ? NEEDS.btn('Open game', 'indOpen', { event: f.event, evtab: 'crew' }) : show ? NEEDS.goTo('Show me', 'i-students', {}, '[data-ind-stu="' + cssv(f.student) + '"]') : null;
      out.push({ id: 'ind:' + it, ws: 'ind', item: it, level: f.level === 'bad' ? 'bad' : 'warn', title: f.text.charAt(0).toUpperCase() + f.text.slice(1), sub: f.level === 'bad' ? 'A problem from sign-ups or the equipment form.' : 'From sign-ups or the equipment form.', btn: b,
        more: [show && f.event ? NEEDS.goTo('Show me', 'i-students', {}, '[data-ind-stu="' + cssv(f.student) + '"]') : null, f.todo && !ro ? NEEDS.btn('It’s handled', 'indFlagHandled', { item: it }) : null].filter(Boolean) });
    });
    const first = x => { const st = x && M.studentByKey[x.student]; return st ? String(st.name).split(' ')[0] : C.signupShort(M, x); };  // the To-do's words (never a typed email or phone whole)
    C.subsToConfirm(M).forEach(s => {
      const ev = M.eventByKey[s.event], old = M.signupByKey[s.replaces];
      out.push({ id: 'ind:SUB-' + s.key, ws: 'ind', item: 'SUB-' + s.key, level: 'warn', title: 'Confirm the substitute: ' + first(s) + ' for ' + (old ? first(old) : '—'), sub: ev ? ev.name + ', ' + C.fmtDate(ev.date) : '', due: ev && C.isDate(ev.date) && ev.date < M.now.slice(0, 10) ? ev.date : '',
        btn: ro ? null : NEEDS.btn('Confirm', 'indConfirm', { key: s.key }), more: ev ? [NEEDS.btn('Open game', 'indOpen', { event: s.event, evtab: 'crew' })] : [] });
    });
    return { out, clear: [] };
  },
  /** Hours: Skyward's weeks that differ from the app, by kind (Crews › Hours › Checks). */
  hours() {
    const out = [], HD = HRS.data(); if (!HD.any) return { out, clear: [] };
    [['event', 'Event times to check'], ['noEvent', 'Weeks with no event'], ['student', 'Student weeks to look at'], ['unsubmitted', 'Not approved in Skyward']].forEach(([k, l]) => {
      const n = HD.open.filter(c => c.kind === k).length;
      if (n) out.push({ id: 'hours:' + k, ws: 'hours', level: 'warn', title: l + ': ' + n, sub: 'Skyward and the app differ.', btn: NEEDS.goTo('Hours › Checks', 'k-checks', {}, '[data-check]') });
    });
    return { out, clear: [] };
  },
  /** Inventory: gear back damaged or missing, problems, late, long repairs, a gear check, crew gear not ready. */
  inv() {
    const out = [], M = App.M; if (!C.invItems(M).length) return { out, clear: [] };
    const V = INV.V(), ro = INV.ro();
    V.flags.forEach(f => {
      const it = C.invTodoItem(f), more = [];
      if (f.item && (f.code === 'missing' || f.code === 'damaged' || f.code === 'problem') && !ro) more.push(NEEDS.btn('Start a repair', 'invRepairOpen', { key: f.item }), NEEDS.btn('It’s fine', 'invSettle', { key: f.item, v: 'fine' }), NEEDS.btn('Mark missing', 'invSettle', { key: f.item, v: 'missing' }));
      if (f.code === 'lentLate' && !ro) more.push(NEEDS.btn('It’s back', 'invBack', { key: f.item }));
      if (f.code === 'repairLong' || f.code === 'repairOut') more.push(NEEDS.btn('Repairs', 'tab', { tab: 'v-repairs' }));
      const nr = !f.item && f.code !== 'gearCheck' ? V.notReady[0] : null;
      const b = f.code === 'gearCheck' ? NEEDS.btn('Gear check', 'invGearGo', { event: f.event }) : f.item ? NEEDS.btn('Open ' + ((C.invItems(M).find(i => i.key === f.item) || {}).tag || 'the item'), 'invOpen', { key: f.item }) : nr ? NEEDS.btn('Open ' + (nr.tag || nr.name), 'invOpen', { key: nr.key }) : null;
      out.push({ id: 'inv:' + it, ws: 'inv', item: it, level: f.level === 'bad' ? 'bad' : 'warn', title: f.text.charAt(0).toUpperCase() + f.text.slice(1), sub: f.brk ? f.brk.rest : '', btn: b, more });
    });
    return { out, clear: [] };
  },
  /** R-114 part 2a: files waiting in PiRaiders Imports (sent or uploaded, not used yet). The count is fetched after the page is drawn
   * (SENDF.waitLook); the row opens Send to PiRaiders with them. Never on a past school year. */
  sendWait(today) {
    if (App.readOnly() || typeof SENDF === 'undefined') return { out: [], clear: [] };
    SENDF.waitLook();
    const c = C.sendWaitCheck(App.tmp.sendWait, today);
    return { out: c ? [Object.assign(c, { btn: NEEDS.btn('Go through them…', 'sendWaitOpen', {}) })] : [], clear: [] };
  },
  /** Q-039 (decision F): a paired machine not heard from in 2 hours (core's rule); the row opens its row in Settings › General › Playback Systems. */
  machines() {
    if (App.readOnly() || typeof MACH === 'undefined') return { out: [], clear: [] };
    const L = MACH.list(), t = App.tmp.machines;
    const eheld = C.engineHeldRows(App.M, (t && t.engineHeld) || [], App.now()).map(r => Object.assign(r, { btn: NEEDS.btn('Send now', 'engHeldSend', { ev: r.eventKey, sel: r.selectionId, gen: r.generationSequence }),
      more: [NEEDS.btn('Wait until after', 'engHeldWait', { ev: r.eventKey, sel: r.selectionId, gen: r.generationSequence })] }));
    if (!L || !L.length) return { out: eheld, clear: [] };
    const silent = C.machineSilentRows(L.map(m => Object.assign({}, m, { name: MACH.name(m) })), App.now()).map(r => Object.assign(r, { btn: NEEDS.goTo('Open its row', 'hm-settings', { hmSet: 'playback' }, '[data-machine-id="' + cssv(r.machine) + '"]') }));
    // Q-056 (decision G): a file a board's courier holds until a game ends: Send now (copy it during the game) or Wait until after.
    const held = C.courierHeldRows(App.M, L, App.now()).map(r => Object.assign(r, { btn: NEEDS.btn('Send now', 'heldSend', { board: r.board, file: r.fileKey, version: r.version }),
      more: [NEEDS.btn('Wait until after', 'heldWait', { board: r.board, file: r.fileKey, version: r.version })] }));
    // Q-058: the courier's failures (a folder missing, no space, a file not copied, a file no machine takes): open the machine's row.
    const named = L.map(m => Object.assign({}, m, { name: MACH.name(m) }));
    const fails = C.courierProblemRows(App.M, named, App.now()).map(r => Object.assign(r, { btn: NEEDS.goTo('Open its row', 'hm-settings', { hmSet: 'playback' }, '[data-machine-id="' + cssv(r.machine) + '"]') }));
    // Q-069: an Engine machine whose row serves no scoreboard (the Engine is sent nothing): open its row to tick them.
    const none = C.engineServesNothingRows(App.M, named, App.now()).map(r => Object.assign(r, { btn: NEEDS.goTo('Open its row', 'hm-settings', { hmSet: 'playback' }, '[data-machine-id="' + cssv(r.machine) + '"]') }));
    // Q-107 (his Dec 11 decision): a paired Daktronics whose row serves no scoreboard in use gets no files: add the venue's scoreboard and tick it
    // (or tick the one there), with Undo; Open its row beside it. A row with no Venue: Open its row only.
    const open = r => NEEDS.goTo('Open its row', 'hm-settings', { hmSet: 'playback' }, '[data-machine-id="' + cssv(r.machine) + '"]');
    const dak = C.dakServesNothingRows(App.M, named, App.now()).map(r => Object.assign(r, r.fix.kind === 'venue' ? { btn: open(r) }
      : { btn: NEEDS.btn(r.fix.label, 'dakServesFix', { board: r.board, fid: 'dak-serves-fix-' + r.board }), more: [open(r)] }));
    return { out: silent.concat(none, dak, held, eheld, fails), clear: [] };
  },
  /** Q-053: files the app retired by themselves (several at once, or from an import): one row until he opens the list (core's rule). */
  retired() {
    const r = typeof RETIRE === 'undefined' ? null : C.retiredCheckRow(App.M);
    return { out: r ? [Object.assign(r, { btn: NEEDS.btn('Open the list', 'retCheckOpen', {}) })] : [], clear: [] };
  },
  /** Everything, through core's one rule (C.needsList). Kept until the data, the month or the year changes. */
  key() { return [Store.rev, Store.pending.size, UI.nowMonth(), App.viewYear, App.readOnly(), App.SK ? 1 : 0, App.HM ? App.HM.forYear : ''].join('|'); },
  current() { return !!NEEDS._d && NEEDS._m === App.M && NEEDS._hm === App.HM && NEEDS._k === NEEDS.key(); },
  data() {
    if (NEEDS.current()) return NEEDS._d;
    const M = App.M, key = NEEDS.key();
    NEEDS._tripN = 0;
    const month = UI.nowMonth(), today = M.now.slice(0, 10), parts = [NEEDS.crew(), NEEDS.hire(), NEEDS.ind(), NEEDS.hours(), NEEDS.inv(), NEEDS.sendWait(today), NEEDS.machines(), NEEDS.retired()];
    const L = C.todoList(M, { month, SK: App.SK, trips: FT.all(), HM: App.HM, hiringFacts: C.hiringFacts(Store.work, App.HM) });
    const fold = C.prefOptions(M.settings).todoFold;
    const list = C.needsList(L.items, parts.reduce((a, p) => a.concat(p.out), []), { today, fold, thisMonth: month === today.slice(0, 7) });
    NEEDS._m = M; NEEDS._hm = App.HM; NEEDS._k = key;
    NEEDS._d = { list, clear: parts.reduce((a, p) => a.concat(p.clear), []), month, today, trips: NEEDS._tripN || 0, hidden: parts[0].hidden || [] };
    return NEEDS._d;
  },
  /** An edit shows first and what needs you follows a moment later: while run() draws, the top bar's counts, the side menu's and the
   * strip stay as they were, unless the edit came from the strip itself or the screen lists what needs you (Today: worked out already). */
  later(run) {
    const a = document.activeElement;
    NEEDS._keep = a && a.closest && a.closest('[data-need-strip]') ? null : NEEDS._d; NEEDS._stale = false;
    try { return run(); } finally {
      NEEDS._keep = null;
      if (NEEDS._stale) { clearTimeout(NEEDS._soon); NEEDS._soon = setTimeout(NEEDS.catchUp, 30); }
    }
  },
  /** The counts and the strip now; each is drawn again only when it changed. */
  catchUp() {
    if (!App.M) return;
    if (UI.pointerDown) { NEEDS._soon = setTimeout(NEEDS.catchUp, 120); return; }  // never swap a button while it is being pressed
    const was = NEEDS._shown, D = NEEDS.data(), sum = d => JSON.stringify([d.trips, d.list.count, d.list.byWs]);
    if (!was || sum(was) !== sum(D)) UI.renderMast();
    const ws = NEEDS.wsOfTab(App.ui.tab), old = NEEDS._strip; if (!ws || App.ui.mode === 'home' || !old || old.ws !== ws) return;
    const html = NEEDS.strip(ws); if (html === old.html) return;
    const el = $('#main [data-need-strip]');
    if (el && html && !el.contains(document.activeElement)) el.outerHTML = html; else UI.render();
  },
  /** What the counts are read from: the last ones while an edit is being drawn (later). */
  forCount() {
    if (NEEDS._keep && !NEEDS.current()) { NEEDS._stale = true; return (NEEDS._shown = NEEDS._keep); }
    return NEEDS.data();
  },
  /** The count on Today, a strip and a workspace button (the same rule everywhere). */
  count(ws) { try { const L = NEEDS.forCount().list; return ws ? L.byWs[ws] || 0 : L.count; } catch (e) { return 0; } },
  row(id) { return NEEDS.data().list.rows.find(r => r.id === id) || null; },
  /** 2.103.0 (R-121 part 2, 2581): Field trips' count (the side menu, its tab): requests in the next days that still need a form, the
   * same number as Today's Field trip forms row. */
  tripCount() { try { return NEEDS.forCount().trips || 0; } catch (e) { return 0; } },
  /** A red count, grey on the place you're in (2.95.3, 2449). */
  badge(n, on) { return n ? '<span class="badge' + (on ? ' quiet' : '') + '" aria-label="' + esc(plural(n, 'thing') + ' need you') + '">' + n + '</span>' : ''; },
  /* ---- A To-do item's buttons */
  TODO_LABEL: { droplace: 'Place them', hlpass: 'Open the pass', payroll: 'Check it…', paypaste: 'Paste the link', footage: 'Open the folder', posting: 'Tell people', notice: 'Changes since posting', boxcast: 'BoxCast', forms: 'Forms', availforms: 'Forms', trips: 'Field trips', health: 'Data check', notices: 'Notices', events: 'Events', students: 'Students', hours: 'Hours report', hoursimport: 'Import', hourschecks: 'Checks', hiring: 'Hiring steps', import: 'Import', indimport: 'Import', independent: 'Independent', newgames: 'Write it', contacts: 'Contacts', sponsors: 'Sponsors', inventory: 'Inventory', gearcheck: 'Gear check', shift: 'Shift', yearend: 'Year-end checklist', newyear: 'Checklist', answers: 'Remind them…', backup: 'Export data', board: 'Board', boards: 'Recurring media', rosprint: 'Open the PDF', checkin: 'Check-in', schoolcal: 'School calendar', appurl: 'App URL', setupguide: 'Setup guide', office: 'Email attendance…', offices: 'Attendance offices', boardmail: 'Email the media…', copydates: 'Find dates…', boardusual: 'Add them…', deckcheck: 'Check it', hype: 'Check them…', dakbtn: 'Copy the names…', btnmap: 'See the changes…', graphic: 'Open it…', standings: 'Enter winners', hypeproj: 'Open it', hypekick: 'Write it…', hypedrop: 'Pick programs…', logos: 'Open Logos' },
  todoGo(x) { if (x.source === 'invcount' && !x.done && !App.readOnly()) return NEEDS.btn('Count…', 'invCountStart', {});  // 2.85.0 (5-second test): the work itself, not the workspace's name
    if (/^TELL-/.test(x.item) && !x.done && !App.readOnly()) { const m = C.indMovedMail(App.M, x.key); if (m && m.item === x.item && (App.M.signupByKey[x.key] || {}).student === m.student) return NEEDS.btn('Email the new time…', 'indMovedEmail', { key: x.key }); }  // Q-101: the To-do's "Tell … the new time" emails them too
    if (x.source === 'prep' && x.key && App.M.db['Prep Tasks']) { const t = Store.get('Prep Tasks', x.key); if (t) return NEEDS.btn('Prep tasks', 'prepGo', { event: t['Event Key'] }); }  // the event at its Prep checklist (2.52.0, 1526)
    if (!x.go) return null; const g = String(x.go), sx = g.indexOf('event:') === 0 ? EVP.SRC[x.source] : null;  // 2.86.0 (2262): an event row says which tab of its page it opens
    return NEEDS.btn(NEEDS.TODO_LABEL[g.split(':')[0]] || (sx ? sx[1] : g.indexOf('event:') === 0 ? 'Event' : 'Open'), 'todoGo', sx ? { go: g, due: x.due, etab: sx[0] } : { go: g, due: x.due }); },
  /** 2.35.0 (R-37): an item's own fix: Mark the rest present, the Crew form's Fix, This is…, Confirm, the dates email, returning sponsors. */
  todoFix(x) {
    const M = App.M, it = String(x.item || '');
    if (/^ATT-/.test(it) && M.shiftByKey[it.slice(4)]) return NEEDS.btn('Mark the rest present', 'attAll', { shift: it.slice(4) });
    if (/^FORMCHK-/.test(it)) {  // only when the last check found something the Crew form's Fix can do
      const live = App.tmp.crewCheck && App.tmp.crewCheck.year === App.viewYear ? App.tmp.crewCheck.res : null, saved = C.crewCheckSaved(M.settings, App.viewYear);
      const res = live && (!saved || String(live.at) >= String(saved.at)) ? live : saved || live;
      return res && (res.problems || []).some(p => p.fix === 'fix' || p.fix === 'build') ? NEEDS.btn('Fix…', 'todoCrewFix', {}) : null;
    }
    if (/^WHO-/.test(it) && M.signupByKey[it.slice(4)]) return NEEDS.btn('This is…', 'fixWho', { key: it.slice(4) });
    if (/^SUB-/.test(it) && M.signupByKey[it.slice(4)]) return NEEDS.btn('Confirm', 'indConfirm', { key: it.slice(4) });
    if (/^ASKD-CT/.test(it)) return { html: CT.askBtn(x.contact || it.slice(5)) };  // 2.40.0 (R-52): the mailto link to ask for dates
    if (x.source === 'hypemail' && x.mail && x.key) { const p = C.hypeProjects(M, App.now().slice(0, 10)).find(q => q.key === x.key); if (p) return { html: HYPEP.mailBtn(p, x.mail, 'Write email', 'primary') }; }  // Q-028: the reminder's Outlook draft
    if (/^SPON-/.test(it) && SPON.returning(SPON.idx()).length) return NEEDS.btn('Copy returning sponsors…', 'spReturning', {});
    return null;
  },
  CAP: 0,  // 0 = every row (decision 2247: tried 10 with Show N more; it hid the rows links and jobs land on)
  SKIP: ['task', 'once', 'attendance', 'trip', 'office', 'boardmail', 'yearend', 'seats', 'nosign', 'script', 'invcount', 'backup', 'noans'],
  /** A row's one button and the rest (behind …). */
  acts(r) {
    const ro = App.readOnly();
    if (r.kind === 'check') return { main: r.check.btn || null, more: (r.check.more || []).slice() };
    const x = r.todo, go = NEEDS.todoGo(x), fix = x.done || ro ? null : NEEDS.todoFix(x), skip = !x.done && !ro && NEEDS.SKIP.indexOf(x.source) >= 0 ? NEEDS.btn('Skip', 'todoSkip', { id: x.id }) : null;
    // The fix is the work itself for a dates email, a substitute, a sign-up name or the Crew form; Mark the rest present and returning sponsors are shortcuts.
    const fixFirst = fix && !/^(ATT|SPON)-/.test(String(x.item || ''));
    const main = fixFirst ? fix : go || fix, more = [];
    if (fixFirst && go) more.push(go);
    const seatShift = x.source === 'seats' && !x.done ? App.M.shiftByKey[x.key] : null;  // R-159: the Open roles row's button, now on the seat row's …
    if (seatShift) more.push(NEEDS.fillRoles(seatShift));
    if (seatShift && !ro && C.openShiftRoles(App.M, seatShift).length) more.push(NEEDS.emailFree(seatShift));  // R-152 part 2 (2757)
    if (C.needsTopic(x) === 'notice' && !x.done) more.push(NEEDS.btn('List the changes…', 'sinceList', {}));  // 2.28.0's list window
    if (/^DIST-/.test(String(x.item || '')) && !x.done && !ro && App.M.settings[C.DISTRICT_READ_KEY]) more.unshift(NEEDS.btn('It’s fine', 'distFine', {}));  // R-174 (3310): marks the dates as looked at
    if (fix && fix !== main) more.push(fix);
    if (skip) more.push(skip);
    return { main, more };
  },
  btnHtml(b, cls) {
    if (!b) return '';
    if (b.html) return b.html;
    return '<button class="' + cls + '" data-act="' + esc(b.act) + '"' + Object.keys(b.data).map(k => ' data-' + k + '="' + esc(b.data[k]) + '"').join('') + (b.attrs || '') + '>' + esc(b.label) + '</button>';
  },
  when(r, today) {
    if (r.kind === 'check') return r.due > today ? 'before ' + C.fmtDate(r.due) : r.due < today ? 'since ' + C.fmtDate(r.due) : '';  // R-45 part 2 (3740): due now says nothing, so no "now ·"
    const x = r.todo;
    return x.carried ? 'was due ' + C.fmtDate(x.due) : x.done ? 'due ' + C.fmtDate(x.due) : (x.overdue ? 'was due ' : x.due === today ? 'due today' : 'due ') + (x.due === today && !x.overdue ? '' : C.fmtDate(x.due));
  },
  /** One row. o.primary: its button is the screen's blue one. o.ws: show the workspace word (Today, not a strip). */
  rowHtml(r, o) {
    o = o || {}; const ro = App.readOnly(), D = NEEDS.data(), a = NEEDS.acts(r), x = r.todo;
    const st = x && x.state === 'auto' ? 'ticked by the app' : x && x.state === 'skipped' ? 'skipped' : '';
    const sub = [NEEDS.when(r, D.today), o.ws ? (NEEDS.WS[r.ws] || [''])[0] : '', x ? x.note : r.check.sub, st, x && !x.done && x.autoText ? 'ticks itself when ' + x.autoText : ''].filter(Boolean).join(' · ');
    const tick = x ? '<label class="cbx"><input type="checkbox" data-change="todoTick" data-id="' + esc(x.id) + '"' + (x.done ? ' checked' : '') + (x.state === 'auto' || ro ? ' disabled' : '') +
      (x.state === 'auto' ? ' title="Done: the app can see this"' : '') + ' aria-label="Done: ' + esc(x.title) + '"></label>' : '<span class="need-ico" aria-hidden="true">' + icon('warn', 'ico-sm') + '</span>';
    return '<div class="need-row lv-' + (r.done ? 'done' : r.level) + (r.done ? ' done' : '') + (o.slim ? ' slim' : '') + (o.hide ? ' find-later' : '') + '" data-need="' + esc(r.id) + '" data-need-ws="' + esc(r.ws) + '" data-find-row="1"' + (x ? ' data-todo="' + esc(x.id) + '"' : '') + '>' + tick +
      '<div class="need-t"><b>' + esc(r.title) + '</b><div class="need-s">' + esc(sub) + '</div></div>' +
      (r.done ? '' : NEEDS.btnHtml(a.main, 'btn sm' + (o.primary ? ' primary' : ''))) +
      (!r.done && a.more.length ? '<button class="btn sm icon-only need-more" data-act="needMore" data-id="' + esc(r.id) + '" aria-label="More for ' + esc(r.title) + '" title="More">…</button>' : '') + '</div>';
  },
  /** R-130 part 1: a group's heading (a fold button: "Prep for Fri Oct 16 Football vs Wylie · 6 · 2 overdue") and its rows. */
  groupHtml(g, isOpen, one) {
    const k = 'g:' + g.id, lv = g.overdue ? 'bad' : 'warn';
    // 5-second test round 1 (decision 2481): the heading reads as a control (a Show N / Hide label on the right), says "3 tasks · all overdue"
    // instead of "3 · 3 overdue", and an open group's rows sit inside its box under the heading.
    const od = g.overdue ? (g.overdue === g.count ? 'all overdue' : g.overdue + ' overdue') : '';
    return '<div class="need-group lv-' + lv + (isOpen ? ' open' : '') + '" data-need-group="' + esc(g.id) + '" data-find-group>' +
      '<button class="need-gh" data-act="needFold" data-k="' + esc(k) + '" data-need-ws="' + esc(g.ws) + '" aria-expanded="' + isOpen + '">' + icon('right', 'ico-sm need-chev') +
      '<span class="need-gt"><b>' + esc(g.label) + '</b> <span class="need-gc tnum">· ' + esc(plural(g.count, 'task')) + (od ? ' · <span class="need-od">' + esc(od) + '</span>' : '') + '</span>' +
      '<span class="need-s">' + esc([NEEDS.groupWhen(g), (NEEDS.WS[g.ws] || [''])[0]].filter(Boolean).join(' · ')) + '</span></span>' +
      '<span class="need-gb">' + (isOpen ? 'Hide' : 'Show ' + g.count) + '</span></button>' +
      g.rows.map(r => one(r, !isOpen)).join('') + '</div>';
  },
  /** B-05 (2.107.1): a group heading's date is its earliest row's, and says so ("oldest was due Oct 2", "first due Oct 16"). */
  groupWhen(g) {
    const today = NEEDS.data().today, dueOf = r => String((r.todo ? r.todo.due : r.due) || '9999');
    const r = g.rows.slice().sort((a, b) => dueOf(a) < dueOf(b) ? -1 : dueOf(a) > dueOf(b) ? 1 : 0)[0], w = NEEDS.when(r, today);
    return g.rows.length < 2 ? w : w.replace(/^was due /, 'oldest was due ').replace(/^since /, 'oldest since ').replace(/^due (?!today)/, 'first due ').replace(/^before /, 'first before ');
  },
  /** R-130 part 1: open the group a row sits in (a link to that row, the weekly email's line). */
  openGroupOf(id) {
    const D = NEEDS.data(), e = C.needsGroups(D.list.open, { events: App.M.eventByKey }).find(x => x.group && x.group.rows.some(r => r.id === id || (r.todo && r.todo.id === id)));
    if (e) App.tmp.needOpen = Object.assign({}, App.tmp.needOpen, { ['g:' + e.group.id]: true });
    return !!e;
  },
  checkingHtml() {
    const what = [typeof MACH !== 'undefined' && MACH._looking && !App.tmp.machines ? 'your playback machines' : '',
      typeof SENDF !== 'undefined' && SENDF._looking && !App.tmp.sendWait ? 'files waiting in Send to PiRaiders' : ''].filter(Boolean);
    return what.length ? '<div class="need-checking ds-2 muted" data-needs-checking role="status">Checking ' + esc(what.join(' and ')) + '…</div>' : '';
  },
  checkingSync() {
    const el = $('[data-needs-checking]'); if (!el) return;
    const h = NEEDS.checkingHtml(); if (h) el.outerHTML = h; else el.remove();
  },
  /** Today's list (the To-do's place too: data-todo-panel, so old links land here). */
  list() {
    const M = App.M, D = NEEDS.data(), L = D.list, ro = App.readOnly(), month = D.month, cur = month === D.today.slice(0, 7), open = App.tmp.needOpen || {};
    const offer = App.viewYear === App.boot.activeYear ? C.todoPrepOffer(M) : { show: false };
    const ob = offer.show ? '<div class="note info need-offer"><span><b>New football prep tasks.</b> ' + [offer.addCount ? 'Add your four to ' + plural(offer.add.length, 'upcoming game') + ' (' + plural(offer.addCount, 'task') + ').' : '', offer.remove.length ? plural(offer.remove.length, 'unfinished task') + ' from the old prep templates ' + (offer.remove.length === 1 ? 'is' : 'are') + ' still on upcoming events.' : ''].filter(Boolean).join(' ') + '</span>' +
      '<span class="row">' + (offer.addCount ? '<button class="btn sm" data-act="todoPrepAdd">Add ' + plural(offer.addCount, 'task') + '</button>' : '') + (offer.remove.length ? '<button class="btn sm" data-act="todoPrepRemove">Remove the ' + plural(offer.remove.length, 'old task') + '</button>' : '') + '<button class="btn sm ghost" data-act="todoPrepDismiss">Not now</button></span></div>' : '';
    // 2.85.0 (5-second test, decision 2247): the first 10, then "Show N more": a long list reads as "start here", not as a wall.
    // The rest are drawn but hidden (find-later), so Find still finds them.
    const CAP = NEEDS.CAP, cut = !CAP || open.rest || L.open.length <= CAP + 2 ? L.open.length : CAP, restN = L.open.length - cut;
    // R-130 part 1 (decisions 2475–2481): rows of one kind fold under one heading, closed by default (C.needsGroups). Closed rows are
    // drawn hidden (find-later) so Find still finds them; the blue button is the first row you can see.
    let i = 0, blue = false;
    const one = (r, hide) => { const h = NEEDS.rowHtml(r, { primary: !hide && !blue && i < cut, ws: true, hide: hide || i >= cut }); if (!hide && i < cut) blue = true; i++; return h; };
    const rows = C.needsGroups(L.open, { events: M.eventByKey }).map(e => e.row ? one(e.row, false) : NEEDS.groupHtml(e.group, !!open['g:' + e.group.id], one)).join('') +
      (restN ? '<button class="btn sm ghost need-fold" data-act="needFold" data-k="rest" aria-expanded="false">Show ' + restN + ' more</button>' : CAP && open.rest && L.open.length > CAP + 2 ? '<button class="btn sm ghost need-fold" data-act="needFold" data-k="rest" aria-expanded="true">Show the first ' + CAP + ' only</button>' : '');
    const lead = L.open.length > 1 ? '<p class="need-lead muted ds-2">Overdue and problems first. Start with the blue button.</p>' : '';
    const later = L.later.length ? L.later.map(r => NEEDS.rowHtml(r, { ws: true, hide: !open.later })).join('') + '<button class="btn sm ghost need-fold" data-act="needFold" data-k="later" aria-expanded="' + !!open.later + '">' + (open.later ? 'Hide the ' + L.later.length + ' later this month' : L.later.length + ' more later this month') + '</button>' : '';
    const done = L.done.length ? L.done.map(r => NEEDS.rowHtml(r, { ws: true, hide: !open.done })).join('') + '<button class="btn sm ghost need-fold" data-act="needFold" data-k="done" aria-expanded="' + !!open.done + '">' + (open.done ? 'Hide the ' + L.done.length + ' done' : L.done.length + ' done ' + (cur ? 'this month' : 'in ' + C.fmtMonth(month))) + '</button>' : '';
    const empty = !L.open.length ? '<div class="need-empty"><b>' + icon('check', 'ico-sm') + 'Nothing needs you' + (cur ? ' right now' : ' in ' + esc(C.fmtMonth(month))) + '.</b> Add a task for anything you want to remember.</div>' : '';
    // R-155 part 1 (3164): what the app placed by itself in the last week, with Undo (they wait in To place)
    const dp = ro ? [] : C.dropPlacedRecently(M);
    const placed = dp.length ? '<div class="need-note slim lv-done" data-drop-placed><span class="need-ico" aria-hidden="true">' + icon('check', 'ico-sm') + '</span><div class="need-t"><b>' + esc(plural(dp.length, 'drop-off') + ' placed by the app') + '</b><div class="need-s">' +
      esc(dp.map(d => { const e = M.eventByKey[d.event]; return C.fmtDate(e.date) + ' ' + e.name; }).join(' · ') + ' · Independent') + '</div></div>' +
      '<button class="btn sm ghost" data-act="indOpen" data-event="' + esc(dp[0].event) + '">Open game</button><button class="btn sm ghost" data-act="dropUndo">Undo</button></div>' : '';
    const checking = ro ? '' : NEEDS.checkingHtml();
    const clear = D.clear.length ? '<div class="need-clear ds-2 muted">' + icon('check', 'ico-sm') + 'All clear: ' + esc(D.clear.join(', ')) + '.</div>' : '';
    // R-169 part 2: what you marked It's fine, at the foot, folded, each with Show again
    const hidden = D.hidden.length ? D.hidden.map(h => '<div class="need-row slim lv-done' + (open.hidden ? '' : ' find-later') + '" data-need-hidden="' + esc(h.topic) + '" data-find-row="1"><span class="need-ico" aria-hidden="true">' + icon('check', 'ico-sm') + '</span>' +
      '<div class="need-t"><b>' + esc(h.label + ': ' + h.n) + '</b><div class="need-s">' + esc('marked It’s fine · Crews · back by itself when something new comes up') + '</div></div>' +
      (ro ? '' : '<button class="btn sm ghost" data-act="needFineAgain" data-topic="' + esc(h.topic) + '">Show again</button>') + '</div>').join('') +
      '<button class="btn sm ghost need-fold" data-act="needFold" data-k="hidden" aria-expanded="' + !!open.hidden + '">' + (open.hidden ? 'Hide the ' + D.hidden.length + ' marked It’s fine' : 'Show hidden (' + D.hidden.length + ')') + '</button>' : '';
    return '<section class="panel need" data-todo-panel data-needs-list><div class="need-h"><h2 class="ds-h2">Needs you</h2><span class="need-n tnum" data-needs-count aria-label="' + esc(plural(L.count, 'thing') + ' need you') + '">' + L.count + '</span>' +
      (cur ? '' : '<span class="muted ds-2">' + esc(C.fmtMonth(month)) + '</span>') + '<span class="grow"></span>' + FIND.box('needs', 'a row') +
      (ro ? '' : '<button class="btn sm ghost" data-act="sendOpen" data-fid="send-open" title="Send files from this computer, or paste a page’s address, and pick where each goes">Send a file or link…</button>') +  // R-113 part 1 (2098); R-114 part 1 (3237)
      (ro ? '' : '<button class="btn sm' + (blue ? '' : ' primary') + '" data-act="todoAddOpen">' + icon('plus') + 'Add a task</button>') +
      '<button class="btn sm ghost" data-act="go" data-tab="hm-settings" data-ui-hm-set="todo">Your to-do</button></div>' +
      '<div class="need-b" data-find-scope="needs">' + lead + rows + empty + checking + ob + later + done + placed + clear + hidden + '</div></section>';
  },
  /** A workspace's strip, under its first tab's title (decision 2234). Nothing when nothing needs you there. */
  strip(ws) {
    if (NEEDS._keep && !NEEDS.current() && NEEDS._strip && NEEDS._strip.ws === ws) { NEEDS._stale = true; return NEEDS._strip.html; }
    const html = NEEDS.stripHtml(ws); NEEDS._strip = { ws, html };
    return html;
  },
  stripHtml(ws) {
    const L = NEEDS.data().list, rows = L.open.filter(r => r.ws === ws); if (!rows.length) return '';
    const n = C.prefOptions(App.M.settings).needsLines, top = rows.slice(0, n), more = rows.length - top.length, one = top.length === 1;
    const go = '<button class="btn sm ghost" data-act="go" data-tab="home" data-to="[data-needs-list]">' + (more > 0 ? '+' + more + ' more on Today' : 'All on Today') + '</button>';
    // 2.85.0 (5-second test, decision 2246): one row sits on the title's line, so the strip is one quiet line above the screen's own work.
    return '<section class="need-strip ds' + (one ? ' one' : '') + '" data-need-strip="' + esc(ws) + '"><div class="need-h"><h2 class="ds-h2">Needs you</h2><span class="need-n tnum">' + rows.length + '</span>' +
      (one ? '' : '<span class="grow"></span>' + go) + '</div>' +
      '<div class="need-b">' + top.map(r => NEEDS.rowHtml(r, { slim: true })).join('') + '</div>' + (one ? '<div class="need-go">' + go + '</div>' : '') + '</section>';
  },
  /** UI.render: the strip goes right after the first page title of a workspace's first tab. */
  place(html, tab) {
    const ws = NEEDS.wsOfTab(tab); if (!ws || App.ui.mode === 'home') return html;
    const s = NEEDS.strip(ws); if (!s) return html;
    const i = html.indexOf('<div class="page-head"'); if (i < 0) return s + html;
    let depth = 0, j = i;
    const re = /<\/?div\b/g; re.lastIndex = i;
    for (let m = re.exec(html); m; m = re.exec(html)) { depth += m[0] === '<div' ? 1 : -1; if (!depth) { j = html.indexOf('>', m.index) + 1; break; } }
    return j > i ? html.slice(0, j) + s + html.slice(j) : s + html;
  }
};

Object.assign(Act, {
  /** A row's …: the rest of what it can do (each closes the pop as it runs). */
  needMore(el) {
    const r = NEEDS.row(el.dataset.id); if (!r) { UI.render(); return; }
    const a = NEEDS.acts(r); if (!a.more.length) return;
    UI.pop(el, a.more.map(b => b.html || NEEDS.btnHtml(b, '')).join(''));
    const p = $('#pop'); if (p) p.addEventListener('click', e => { if (e.target.closest && e.target.closest('button, a')) setTimeout(() => UI.closePop(), 0); });
  },
  /** R-169 part 2: It's fine on a Crews check row: what it counts now joins Settings › Checks Fine (only hides: nothing is marked as told). */
  needFine(el) {
    const M = App.M, t = el.dataset.topic, lab = (C.NEEDS_FINE.find(x => x[0] === t) || [])[1]; if (!lab || App.readOnly()) return;
    // 5-second test: Open roles marks only the seats the row counted (a shift with its own "Fill N open seats" row isn't in it, R-159)
    const row = NEEDS.row('crew:' + t), seats = row && row.check && row.check.seats ? row.check.seats.map(s => s.key) : null;
    const ids = (C.needsFineIds(M, Views.home.facts())[t] || []).filter(x => !seats || seats.indexOf(x.id.split(':')[2]) >= 0).map(x => x.id); if (!ids.length) { UI.render(); return; }
    const v = C.needsFineValue(M, ids, []);
    Act._settingDflt(C.CHECKS_FINE_PREFIX + M.year, v, v === '', 'It’s fine: ' + lab);
    UI.toast('Hidden: ' + lab + '. Show hidden at the foot of Needs you brings it back.', '', 6000, { label: 'Undo' });
  },
  /** Show again: the row counts everything it sees again. */
  needFineAgain(el) {
    const M = App.M, t = el.dataset.topic, lab = (C.NEEDS_FINE.find(x => x[0] === t) || [])[1]; if (!lab || App.readOnly()) return;
    const ids = (C.needsFineIds(M, Views.home.facts())[t] || []).map(x => x.id), v = C.needsFineValue(M, [], ids);
    Act._settingDflt(C.CHECKS_FINE_PREFIX + M.year, v, v === '', 'Show again: ' + lab);
  },
  needFold(el) { const k = el.dataset.k; App.tmp.needOpen = Object.assign({}, App.tmp.needOpen, { [k]: !(App.tmp.needOpen || {})[k] }); UI.render(); }
});

/* ---- Today (Home's first tab) */
Object.assign(Views.home, {
  /** Next up (2.12.0; was Crews › Overview): the next shifts, all months, with the quick edit pencil. */
  nextItems(P) {
    const M = App.M;
    return M.activeShifts.filter(s => C.notOver(M, s)).slice(0, P.nextUp).map(s => {
      const c = C.coverage(M, s), conf = C.conflicts(M, {}).filter(x => x.shift === s.key && !x.reviewed && x.kind !== 'noresponse' && x.level !== 'info').length;
      const ft = s.fieldTrip ? FT.summary(s) : null, tasks = C.prepFor(M, s.eventKey), done = tasks.filter(t => C.bool(t.Done)).length;
      const chips = [s.mode === 'Everyone' ? tag(c.filled + ' attending', 'outline') : tag(c.open ? c.open + ' open' : 'Crew set', c.open ? 'warn' : 'ok'),
        conf ? tag(plural(conf, 'conflict'), 'bad') : '', ft ? tag('Field trip: ' + ft.text, ft.cls) : '',
        tasks.length ? tag('Prep ' + done + '/' + tasks.length, done === tasks.length ? 'ok' : 'outline') : '', s.event.broadcast ? tag(s.event.channel.replace(' Live Broadcasts', '') + ' broadcast', 'outline') : '',
        s.event.tentative ? tag('Date not confirmed', 'dashed') : '', !c.open && H.sign(s).level === 'short' ? '' : H.signTag(s)].join('');  // B-10 (TD1): a set crew never also says "Short by 1" (No backup still shows: it matters most when the crew is full)
      return '<div class="tl-wrap">' + (App.readOnly() ? '' : '<button class="icon-btn sm tl-quick" data-act="evPop" data-event="' + esc(s.eventKey) + '" aria-label="Quick edit: ' + esc(s.event.name) + '" title="Quick edit: date, times, venue">' + icon('edit', 'ico-sm') + '</button>') + '<button class="tl-item" data-act="gotoShift" data-shift="' + esc(s.key) + '">' + H.cov(s.event) + '<span class="tl-date"><b>' + C.fmtDate(s.date, { weekday: false }).split(' ')[1] + '</b><span>' + esc(C.fmtDate(s.date).split(' ').slice(0, 2).join(' ')) + '</span></span>' +
        '<span class="tl-mid"><span class="tl-name">' + esc(s.label) + '</span><span class="muted tl-time"> · ' + esc(C.fmtRange(s.start, s.end)) + '</span><span class="tl-chips">' + ONAIR.tag(s.event) + chips + '</span></span>' + H.ring(c) + '</button></div>';
    }).join('');
  },
  panelOf(p, P) {
    const M = App.M, month = UI.nowMonth();
    if (p === 'next') return '<section class="panel col-main" data-panel="next"><div class="panel-h"><h2 class="ds-h2">Next up</h2><span class="muted ds-2">The next ' + plural(P.nextUp, 'shift') + ', all months</span></div><div class="timeline">' +
      (this.nextItems(P) || '<div class="empty">' + (App.readOnly() ? 'A closed school year: nothing coming up.' : 'No upcoming shifts. Add them in Events.') + '</div>') + '</div></section>';
    const F = C.fairness(M, month, P), low = F.low.map(k => H.stu(k).name);
    return '<section class="panel col-side" data-panel="fair"><div class="panel-h"><h2 class="ds-h2">Fairness · ' + esc(F.by === 'year' ? App.viewYear : C.fmtMonth(month)) + '</h2></div><div class="panel-b stack">' +
      '<dl class="kv"><dt>Team average</dt><dd class="tnum">' + C.fmtHours(F.avg) + (F.worked ? ' <span class="muted" title="Worked hours: an Absent or Excused shift counts 0; crew shifts only (Tune Auto-fill › More options › Count worked hours)">worked</span>' : '') + '</dd><dt>Highest</dt><dd class="tnum">' + C.fmtHours(F.max) + '</dd><dt>No hours yet</dt><dd>' + plural(F.zero, 'student') + '</dd>' +
      (F.picked.team.rate !== null ? '<dt title="Crew shifts students got, of the ones they said Available for (shifts already over)">Picked rate</dt><dd class="tnum" data-fid="fair-picked">' + Math.round(F.picked.team.rate * 100) + '% <span class="muted">(' + F.picked.team.got + ' of ' + F.picked.team.yes + ' yes-shifts)</span></dd>' : '') + '</dl>' +
      (low.length && !App.readOnly() ? '<div class="note warn">' + esc(C.fairBelow(F.pct)) + ' of the average: ' + esc(low.slice(0, 10).join(', ')) + (low.length > 10 ? ' and ' + (low.length - 10) + ' more' : '') + '. Auto-fill with Balance hours picks them first.</div>' : '<div class="note ok">Nobody is far below average.</div>') +
      (F.pickedLow.length && !App.readOnly() ? '<div class="note warn" data-fid="fair-picked-low">Picked for under 3/4 of the team’s share: ' + esc(F.pickedLow.slice(0, 8).map(k => H.stu(k).name + ' ' + C.pickedText(F.picked.by[k])).join(', ')) + (F.pickedLow.length > 8 ? ' and ' + (F.pickedLow.length - 8) + ' more' : '') + '.</div>' : '') +
      '<div><button class="btn sm" data-act="goSchedMonth">Open Schedule’s hours</button></div></div></section>';
  },
  /** Today (2.85.0): Needs you first, then Next up and Fairness, then the calendar; the New school year checklist on top while it shows. */
  render() {
    const M = App.M, ny = this.newYear(), P = C.prefOptions(M.settings);
    return '<div class="ds today"><div class="ds-head"><h1 class="ds-title">Today</h1><span class="muted">' + esc(C.fmtDate(M.now, { year: true })) + ' · ' + esc(App.viewYear) + (App.readOnly() ? ' (closed)' : '') + '</span><span class="grow"></span>' +
      LAY.btn('home') + '<button class="btn sm" data-act="shortcuts">' + icon('info') + 'Shortcuts</button></div>' +
      GD.line() +  // the day of an event, and until it is wrapped up: one line to Game day
      WHATSNEW.note() +  // R-163: after an update, one line saying what it changed
      LAY.page('home', { newyear: () => ny, needs: () => NEEDS.list(),
        nextfair: { part: p => M.shifts.length ? this.panelOf(p, P) : '', row: ps => !M.shifts.length ? '' : ps.length > 1 ? '<div class="split">' + ps.map(p => this.panelOf(p, P)).join('') + '</div>' : this.panelOf(ps[0], P) },
        calendar: () => this.calendar('home') }) + '</div>';
  }
});

['needFine', 'needFineAgain'].forEach(a => EDIT_ACTS.add(a));  // R-169 part 2: a closed year has no It's fine
