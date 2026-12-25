/* 2.83.2 (R-118 step 2b, 2201): Crews › Overview’s All clear line names what is clear (clearText). */
/* 2.81.0 (R-112): the To-do’s Print the run of show opens the PDF (the preview’s pretend one opens the event). */
/* 2.80.0 (R-107): the To-do's Read <month>'s check-in summary opens People › Check-in. */
/* 2.75.0 (R-95, 1991): the New school year checklist's Check the school calendar opens Home › Settings › School calendar. */
/* 2.72.0 (R-74 rung 8): the To-do and weekly email place gearcheck:<event> opens the event at its gear check. */
/* 2.68.0: the board mark on a game's chip (1892); Recurring buttons. */
/* 2.67.0 (R-88): the calendar’s board chip and Board events switch; the To-do’s Board and Season buttons buttons; the weekly email’s board lines. */
/* 2.56.0 (R-78 part 2): a New school year item ticks Home's checklist (nyTick); To-do buttons for shift, answers, yearend, newyear, backup, hiring:onboard; Skip on the new kinds. */
/* 2.52.0 (1526): Prep tasks due and a prep task on the To-do land on the event's Prep checklist (Act.prepGo). */
/* Home tab: what needs attention this month, and the next two weeks at a glance.
 * 2.51.0 (R-71): Needs you has an Inventory card; the To-do and weekly email place inventory (and inventory:<item key>) open Inventory.
 * 2.50.0 (R-70): the To-do place schoolcal (Home › Settings › School calendar › Check now).
 * 2.46.0 (R-56): To-do places sponsors (Setup › Sponsors) and sponsors:returning (its Copy returning sponsors… button).
 * 2.43.0 (R-30 Part 2): the Auto-fill card's text.
 * 2.42.0 (R-30, 1231, 1234): Fairness counts worked hours and shows the picked rate and who's picked for under 3/4 of the team's share.
 * 2.40.0 (R-52): Write email on an Ask for dates item; the New school year steps Ask contacts for dates and Check the head coaches.
 * 2.38.0 (R-51): the school stripe on Next up and on crew events and games in the calendars (calCov).
 * 2.33.0 (R-40): the To-do's Write it (go newgames) opens the new games message; a tick on it records the games told (To-do Log Notes).
 * 2.28.0 (R-07, decision 863): the Changes since posting card opens the list (Act.sinceList).
 * 2.27.0 (R-21): Needs you has an Hours card once a Skyward report is in; ?go=hours and hoursimport.
 * 2.25.1: Substitutes to confirm come from Core.subsToConfirm (a sport set back to crew has none).
 * 2.8.0: after the year-end rollover, the new school year checklist sits on top until it is done.
 * 2.9.0: Need sign-ups card (R-03); cards and checklist buttons land on the first thing to do (R-16).
 * 2.10.0: the counts come from Core.attention (shared with the weekly email); goPlace opens a weekly email link.
 * 2.11.0: the To-do panel (R-19) under the cards: your recurring tasks, attendance, event prep, field trip forms and hiring steps (Core.todoList).
 * 2.12.0: Next up has a quick edit pencil (the event pop-up, R-17).
 * 2.18.0: the Calendar (R-25): crew events and shifts, independent games and interviews, with view settings.
 * 2.19.0: View settings is a pop-out; Week has an Email button per interview and game.
 * 2.20.0 (R-26, decisions 572–578, 588–601): Home is its own place, left of the three workspaces: Needs you per workspace, the
 * combined To-do (grouped by workspace) and the combined calendar. What Home showed before is Scheduler › Overview (Views['s-overview']).
 * The calendar and the To-do panel take a scope (home/all, crew, hire, ind), so each Overview shows its own.
 * 2.21.0 (R-28): Needs you lines, Next up, Fairness, To-do folding, Only the cards that need you and the week start follow Setup › Preferences (607–614).
 * 2.24.0 (R-29, decisions 693–709): Home and Scheduler › Overview draw their sections in your layout (LAY.page, view-layout.js), with an
 * Arrange button; the cards and Home's workspace boxes follow your card order; Home's Needs you lines stay red first, then your order (702). */
'use strict';

Views.home = {
  facts() {
    // 2.10.0: one rule for Home and the weekly email (Core.attention).
    const M = App.M, month = UI.nowMonth(), f = C.attention(M, { month, SK: App.SK, trips: FT.all() }), p = f.posting[0];
    return Object.assign(f, { pubs: p.pubs, changes: p.changes });
  },
  /** Where a link in the weekly email lands (2.10.0): the same screens and boxes as Home's cards. place = name or name:key. */
  goPlace(place) {
    const M = App.M, parts = String(place || '').split(':'), name = parts[0], key = parts[1] || '', sh = key ? M.shiftByKey[key] : null;
    const go = (tab, ui, to) => { if (!UI.goTo({ tab, ui, to, rebuild: !!ui.month }) && to) UI.toast('That item isn’t on the list any more.'); };
    const month = sh ? { month: sh.month } : {};
    if (['hiring', 'invites', 'independent', 'indimport', 'newgames', 'home', 'todo', 'overview', 'hours', 'hoursimport', 'item', 'weekly', 'alerts', 'ai', 'updates', 'inventory', 'gearcheck', 'pickup', 'gameday'].indexOf(name) < 0 && name) UI.setMode('sched');  // 2.49.1: weekly opens Settings › General  // the Act helpers below set the tab, not the workspace
    switch (name) {
      case 'shift': if (sh) Act.gotoShift({ dataset: { shift: key } }); else { go('home', {}, '[data-needs-list]'); UI.toast('That shift isn’t in the schedule any more.'); } return;
      case 'open': return go('schedule', Object.assign({ schedView: 'month' }, month), sh ? '.mcell.empty[data-shift2="' + cssv(key) + '"]' : '.mcell.empty');
      case 'decide': return go('availability', Object.assign({ availView: 'decide' }, month), '.col-main .conf[data-dbl]');
      case 'problems': return go('availability', Object.assign({ availView: 'decide' }, month), '.col-side .conf');
      case 'signups': return go('availability', Object.assign({ availView: 'responses', onlyShort: '1' }, month), sh ? '.colhead[data-shift="' + cssv(key) + '"]' : '.colhead[data-shift]');
      case 'answers': return go('availability', { availView: 'responses' }, '[data-act="remindNonResp"]');
      case 'posting': if (/^\d{4}-\d{2}$/.test(key) && M.months.indexOf(key) >= 0) App.ui.month = key; else if (key) UI.toast('That month isn’t in this school year.'); return Act.goExport({ dataset: { v: 'parentsquare' } });
      case 'trips': return Act.ftOpen({ dataset: {} });
      case 'task': if (!M.eventByKey[key]) { UI.toast('That event isn’t in the schedule any more.'); return Act.openEvent({ dataset: { event: key } }); } return Act.prepGo({ dataset: { event: key } });  // 2.52.0 (1526)
      case 'notices': return Act.goPeople({ dataset: { v: 'notices' } });
      case 'health': return go('setup', { setupView: 'health' }, '.conf');
      case 'hiring': return go('home', {}, '[data-need-ws="hire"]||[data-needs-list]');  // 2.85.0 (R-118 slice 2): Hiring's rows on Today
      case 'invites': return go('h-interviews', {}, '[data-act="hCalendar"]');
      case 'weekly': return go('hm-settings', { hmSet: 'weekly' });
      case 'alerts': return go('hm-settings', { hmSet: 'alerts' });
      case 'ai': return go('hm-settings', { hmSet: 'ai' });  // 2.60.0 (R-55): the weekly email's Claude line  // 2.57.0 (R-83): an alert email's footer
      case 'updates': return go('hm-settings', { hmSet: 'updates' });  // 2.57.0 (1620): an update didn't install
      case 'pickup': return go('i-setup', { iSetup: 'pickup' });  // 2.58.0 (R-82): the weekly email's Kit pickups line
      case 'reminder': return go('setup', { setupView: 'reminder' });  // 2.48.0 bug-check: the weekly email's reminder line
      case 'todo': return go('home', {}, '[data-todo-panel]');  // Today's Needs you: every workspace (old links land here too)
      case 'overview': return go('home', {}, '[data-need-ws="crew"]||[data-todo-panel]');  // 2.20.0 (decision 578): a crew To-do line in the weekly email, on its month (2.85.0: on Today)
      case 'import': UI.goTo({ tab: 'events', ui: { evView: 'grid' } }); return Act.gImportCal();  // 2.13.0 (2.16.0: on Crews’ Grid first)
      case 'indimport': UI.goTo({ tab: 'i-games', ui: { evView: 'grid' } }); return Act.gImportCal();  // 2.16.0: Independent's games
      case 'independent': return go('home', {}, '[data-need-ws="ind"]||[data-needs-list]');  // 2.16.0: the Independent workspace (2.85.0: its rows on Today)
      case 'hours': return go('k-checks', {});  // 2.27.0 (R-21)
      case 'board': return UI.goTo(PBS.spec({ event: key }));  // Q-172: the Media Router  // 2.67.0 (R-88): the weekly email's On the board lines
      case 'hoursimport': return go('k-import', {});
      case 'gameday': return UI.goTo({ tab: 'game' });
      case 'standings': return Act.stGo();  // the email about district winners to type in
      case 'inventory': if (key && C.invItems(M).some(it => it.key === key)) return INV.open(key); return go('home', {}, '[data-need-ws="inv"]||[data-needs-list]');  // 2.51.0 (R-71); 2.85.0: Inventory's rows on Today
      case 'gearcheck': return Act.invGearGo({ dataset: { event: key } });  // 2.72.0 (R-74 rung 8): the event's page, at its gear check
      case 'item': {  // 2.35.0 (R-37): a weekly email To-do line lands on the item itself, in its workspace's Overview (decision 578)
        // bug-check: the open one nearest today (a recurring task's done months come later in the list)
        const all = C.todoItems(M, { SK: App.SK, trips: FT.all(), HM: App.HM, hiringFacts: C.hiringFacts(Store.work, App.HM) }).filter(t => t.item === key);
        const x = all.filter(t => !t.done).sort((a, b) => a.due.localeCompare(b.due))[0] || all[all.length - 1];
        if (!x) { go('home', {}, '[data-todo-panel]'); UI.toast('That Needs you row is done or gone.'); return; }
        if (x.ws === 'hours') return go(x.go === 'hoursimport' ? 'k-import' : 'k-checks', {}, x.go === 'hourschecks' ? '[data-check^="U-"]' : '');
        // 2.85.0 (R-118 slice 2): every workspace's line lands on its row on Today (a flag or a substitute is a row by its own Item)
        const m = (x.overdue ? M.now : x.due).slice(0, 7);
        if (M.months.indexOf(m) >= 0) App.ui.month = m;
        NEEDS.openGroupOf(x.id);  // R-130 part 1: a row inside a closed group opens its group first
        return go('home', {}, '[data-todo="' + cssv(x.id) + '"]||[data-todo^="' + cssv(key + '|') + '"]||[data-need$=":' + cssv(key) + '"]||[data-todo-panel]');  // the line with that due date first
      }
      case 'newgames': go('i-signups', {}); return Act.newGamesOpen();  // 2.33.0 (R-40): the weekly email's line opens the message
      default: return go('home', {});
    }
  },
  newYear() {
    if (App.readOnly() || !App.boot || App.viewYear !== App.boot.activeYear) return '';
    const ny = C.newYearChecklist(App.M, App.HM, C.hiringOnboarding(Store.work, App.HM, App.M)); if (!ny.show) return '';
    // Each step's button lands on the exact thing to do (2.9.0): the first form not built, the first blank link, the first hire with steps left.
    const sel = x => ' data-to="' + esc(x) + '"', S = App.M.settings, ob = C.hiringOnboarding(Store.work, App.HM, App.M);
    const formMiss = FH.missing('setup')[0], linkMiss = ['Hiring HR Forms URL', 'Hiring HR Guide URL', 'ParentSquare Join URL'].find(k => !/^https?:\/\//i.test(String(S[k] || '')));
    const hire = ((ob && ob.hires) || []).find(h => h.onboardDone < h.onboardOf);
    const stu = (App.M.db.Students || []).find(r => r.Status === 'Graduated' || r.Status === 'Incoming');
    const evGo = type => ['go', ' data-tab="events" data-ui-event-scope="season" data-ui-ev-view="list"' + sel('.ev-item[data-etype="' + cssv(type) + '"]||[data-act="newEvent"]'), 'Events'];
    const GO = { training: evGo('Training'), football: evGo('Football'),
      forms: ['go', ' data-tab="setup" data-ui-setup-view="forms"' + (formMiss ? sel('.fh-row[data-fh="' + cssv(formMiss.group) + '"]') : ''), 'Settings › Crews › Forms'],
      links: ['go', ' data-tab="h-setup" data-ui-h-setup="offers"' + sel('[data-change="hSetting"][data-k="' + (linkMiss || 'Hiring HR Forms URL') + '"]'), 'Settings › Hiring'],
      welcome: ['hWelcome', '', 'Write the welcome email…'],
      hires: ['go', ' data-tab="h-offers" data-ui-o-view="onboard"' + (hire ? sel('[data-hire="' + cssv(hire.key) + '"]') : ''), 'New hires'],
      students: ['go', ' data-tab="setup" data-ui-setup-view="students" data-ui-stu-filter="All"' + (stu ? sel('[data-stu-row="' + cssv(stu['Student Key']) + '"]') : ''), 'People › Roster'],
      // 2.40.0 (R-52, decision 1184)
      askdates: ['go', ' data-tab="home"' + sel('[data-todo-panel]'), 'To-do'],
      coaches: ['go', ' data-tab="setup" data-ui-setup-view="contacts" data-ui-ct-filter="check"' + sel('[data-ct-section]'), 'People › Contacts'],
      calendar: ['go', ' data-tab="hm-settings" data-ui-hm-set="year"' + sel('[data-fid="set-classes-from"]'), 'School calendar'] };  // 2.75.0 (R-95, 1991)
    const done = ny.items.filter(x => x.done).length, ready = !!OF.welcomeReady();
    const rows = ny.items.map(x => { const g = GO[x.id] || GO[x.go];
      return '<div class="ny-row' + (x.done ? ' done' : '') + '"><label class="cbx"><input type="checkbox" data-change="nyTick" data-id="' + esc(x.id) + '"' + (x.done ? ' checked' : '') + (x.auto ? ' disabled title="Done: the app can see this"' : '') + ' aria-label="' + esc(x.title) + '"></label>' +
        '<div class="ny-t"><b>' + esc(x.title) + '</b><div class="muted">' + esc(x.note) + (x.auto ? ' · ticked by the app' : '') + '</div></div>' +
        (g && !(x.done && x.go !== 'welcome') ? '<button class="btn xs" data-act="' + esc(g[0]) + '"' + g[1] + (x.go === 'welcome' && !ready ? ' disabled title="Needs the two training days on the calendar, still ahead"' : '') + '>' + esc(x.id === 'parentsquare' ? 'Open the welcome email…' : g[2]) + '</button>' : '') + '</div>'; }).join('');
    // 2.85.0 (R-118 slice 2): on Today it folds to one line (its open steps are Needs you rows already: the To-do's NY- items); open it for the whole list.
    return '<details class="panel ny" data-ny' + (App.tmp.nyOpen ? ' open' : '') + '><summary class="panel-h"><h2 class="ds-h2">New school year</h2><span class="muted ds-2">' + done + ' of ' + ny.items.length + ' done · ' + esc(App.viewYear) + '</span><span class="grow"></span>' +
      '<span class="btn sm ghost ny-show" aria-hidden="true">' + (App.tmp.nyOpen ? 'Hide the steps' : 'Show the steps') + '</span></summary><div class="panel-b">' + rows + '<div class="ny-foot"><button class="btn sm ghost" data-act="nyHide">Hide this checklist</button></div></div></details>';
  },
  /* ---- The calendar (2.18.0, R-25): crew events and shifts, independent games, hiring interviews; view settings switch
   * each on or off. Read-only here: a click opens the event, game or interview where you edit it. */
  /** Each calendar keeps its own switches (o) and its own Month/Week and place (p + View/Month/Week, in NAV_TAB_KEYS). */
  CAL: { home: { o: 'hc', p: 'hc' }, crew: { o: 'hcCrew', p: 'sc' }, hire: { o: 'hcHire', p: 'hh' }, ind: { o: 'hcInd', p: 'ic' } },
  calScope(sc) { return this.CAL[sc] ? sc : 'home'; },
  calOpts(sc) { sc = this.calScope(sc); const c = this.CAL[sc]; return C.homeCalOptions(Object.assign({}, App.ui[c.o], { view: App.ui[c.p + 'View'] }), sc); },  // 2.18.0 (QA): Month/Week is its own key, so Back restores it
  calMonth(sc) {
    const p = this.CAL[this.calScope(sc)].p, ms = Views.evcal.months(), want = App.ui[p + 'Month'] || App.M.now.slice(0, 7);
    const page = App.ui.month || UI.nowMonth();  // backlog B-08: a closed year opens on the month the page names, not its first month
    return ms.indexOf(want) >= 0 ? want : ms.indexOf(App.M.now.slice(0, 7)) >= 0 ? App.M.now.slice(0, 7) : ms.indexOf(page) >= 0 ? page : ms[0] || want;
  },
  calWeek(sc) {
    const p = this.CAL[this.calScope(sc)].p, w = App.ui[p + 'Week'], ms = Views.evcal.months();
    // 2.18.0 (QA): a week kept from another school year falls back to this year's month.
    if (w && C.isDate(w) && (!ms.length || (C.addDays(Views.evcal.sunday(w), 6).slice(0, 7) >= ms[0] && Views.evcal.sunday(w).slice(0, 7) <= ms[ms.length - 1]))) return Views.evcal.sunday(w);
    const mo = this.calMonth(sc), today = App.M.now.slice(0, 10);
    return Views.evcal.sunday(today.slice(0, 7) === mo ? today : mo + '-01');
  },
  /** The colour class of an item. */
  calCls(x) { return x.kind === 'ind' ? 'ec-ind' : x.kind === 'int' ? 'hc-int' : x.kind === 'hdate' ? 'hc-hdate' : x.kind === 'slot' ? 'hc-slot' : x.kind === 'kit' ? 'hc-kit' : x.kind === 'board' ? 'hc-board' : Views.evcal.tone(x.type); },  // 2.67.0 (R-88): board-only events, outlined
  /** 2.68.0 (your Change on 1892): a game with board work gets a small board mark, coloured by where it stands (no second chip). */
  calBoard(x) { return x.board ? '<span class="hc-bd bd-' + esc(x.board.level) + '" title="' + esc(x.board.text) + '" aria-label="' + esc(x.board.text) + '">' + icon('board', 'ico-sm') + '</span>' : ''; },
  calChip(x) {
    const cls = this.calCls(x);
    const tip = [x.title, ['Interview', 'Hiring date', 'Open times', 'Kit due back'].indexOf(x.type) < 0 ? x.type : '', x.start && x.end ? C.fmtRange(x.start, x.end) : x.time ? C.fmtTime(x.time) : x.kind === 'crew' || x.kind === 'ind' ? 'Time to be confirmed' : '', x.sub, x.board ? x.board.text : '', x.tentative && x.kind !== 'hdate' ? 'date not confirmed' : ''].filter(Boolean).join(' · ');
    const t = x.time ? C.fmtTime(x.time).replace(':00', '').replace(' ', '').toLowerCase() : '', ts = t.replace(/m$/, '');  // 2.18.0 (QA): "12:40p" on a phone
    return '<button data-find-row="1" class="ec-chip hc-chip ' + cls + (x.tentative ? ' tent' : '') + ' lv-' + x.level + '" ' + this.calAct(x) + ' title="' + esc(tip) + '">' + this.calCov(x) + this.calBoard(x) +
      '<span class="ec-time"><span class="t-l">' + esc(t) + '</span><span class="t-s" aria-hidden="true">' + esc(ts) + '</span></span><span class="ec-name">' + esc(x.title) + '</span>' + (x.level === 'warn' ? '<span class="ec-dot" aria-label="Needs a look">' + icon('warn', 'ico-sm') + '</span>' : '') + '</button>';
  },
  /** 2.19.0 (your change on 548): a small Email button opens Outlook to the student's school email, without showing it. */
  calMail(x) {
    if (!x.email || !C.EMAIL_OK.test(x.email)) return '';
    const subj = x.kind === 'int' ? 'Your ' + (App.M.settings['Program Name'] || 'PiRaiders') + ' interview, ' + C.fmtDate(x.date) + (x.time ? ' at ' + C.fmtTime(x.time) : '') : x.kind === 'kit' ? x.title + ' (' + C.fmtDate(x.date) + ')' : x.title + ', ' + C.fmtDate(x.date);
    return '<a class="hc-mail" href="mailto:' + encodeURIComponent(x.email).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subj) + '" aria-label="Email ' + esc(x.who || 'the student') + '" title="Email ' + esc(x.who || 'the student') + ' (Outlook)">' + icon('mail', 'ico-sm') + '</a>';
  },
  /** Where a click lands: the event, game or interview where you edit it; a hiring date in Hiring › Setup › Season; open times on
   * Hiring › Interviews that week; a kit on Independent › Equipment (2.20.0). */
  /** 2.38.0 (R-51): a crew event's or game's school stripe (right edge: the left edge is its type). */
  calCov(x) { return x.kind === 'crew' || x.kind === 'ind' ? H.cov(App.M.eventByKey[x.key], 'r') : ''; },
  calAct(x) {
    if (x.kind === 'int') return 'data-act="hcInterview" data-key="' + esc(x.key) + '" data-d="' + esc(x.date) + '"';
    if (x.kind === 'slot') return 'data-act="hcInterview" data-key="' + esc(x.first || '') + '" data-d="' + esc(x.date) + '"';
    if (x.kind === 'hdate') return 'data-act="go" data-tab="h-setup" data-ui-h-setup="season" data-to="' + esc('[data-k="' + ({ open: 'Hiring Applications Open', close: 'Hiring Applications Close', interviews: 'Hiring Interviews Until', decisions: 'Hiring Decisions By' }[x.field] || '') + '"]') + '"';
    if (x.kind === 'kit') return 'data-act="go" data-tab="i-equipment" data-to="' + esc('[data-kit="' + cssv(x.key.replace(/^KIT-/, '')) + '"]') + '"';
    return 'data-act="openEvent" data-event="' + esc(x.key) + '"';
  },
  /** The calendar panel. sc: home (everything), crew (Scheduler › Overview), hire (Hiring › Overview), ind (Independent › Overview). */
  calendar(sc) {
    sc = this.calScope(sc);
    const M = App.M, o = this.calOpts(sc), week = o.view === 'week', ms = Views.evcal.months(), mo = this.calMonth(sc), wk = this.calWeek(sc), today = M.now.slice(0, 10), dc = ' data-cal="' + esc(sc) + '"';
    const can = C.HOME_CAL_SCOPES[sc], hasInd = Object.keys(M.types).some(t => M.types[t].independent), hasInt = !!(App.HM && App.HM.slots && App.HM.slots.length);
    const avail = { crew: true, ind: hasInd, int: hasInt, hdate: !!(App.HM && App.HM.dates), slot: hasInt, kit: hasInd && !!(M.equipment && M.equipment.length), board: C.boardEvents(M).length > 0 };  // 2.67.0 (R-88, 1873); 2.68.0 bug-check: any board work (a game's mark needs no board-only event)
    const last = C.addDays(C.addDays(mo + '-01', 31).slice(0, 7) + '-01', -1), from = week ? wk : Views.evcal.sunday(mo + '-01'), to = week ? C.addDays(wk, 6) : C.addDays(Views.evcal.sunday(last), 6);
    const use = Object.assign({}, o, { setOnly: App.readOnly() }); C.HOME_CAL_KINDS.forEach(k => { use[k] = !!(o[k] && avail[k]); });  // a closed year: only hiring dates you set (QA)
    const cal = C.homeCalendar(M, App.HM, from, to, use);
    const label = week ? C.fmtDate(wk, { weekday: false }) + ' – ' + C.fmtDate(C.addDays(wk, 6), { weekday: false, year: true }) : C.fmtMonth(mo);
    const prevOff = week ? C.addDays(wk, -1).slice(0, 7) < ms[0] : ms.indexOf(mo) <= 0, nextOff = week ? C.addDays(wk, 7).slice(0, 7) > ms[ms.length - 1] : ms.indexOf(mo) >= ms.length - 1;
    const nav = '<div class="seg sm" role="group" aria-label="Calendar view"><button class="' + (week ? '' : 'on') + '" data-act="hcView" data-v="month"' + dc + '>Month</button><button class="' + (week ? 'on' : '') + '" data-act="hcView" data-v="week"' + dc + '>Week</button></div>' +
      '<div class="ec-nav"><button class="icon-btn" data-act="hcStep" data-dir="-1"' + dc + ' aria-label="' + (week ? 'Previous week' : 'Previous month') + '"' + (prevOff ? ' disabled' : '') + '>' + icon('left') + '</button>' +
      '<span class="ec-label hc-label">' + esc(label) + '</span><button class="icon-btn" data-act="hcStep" data-dir="1"' + dc + ' aria-label="' + (week ? 'Next week' : 'Next month') + '"' + (nextOff ? ' disabled' : '') + '>' + icon('right') + '</button>' +
      '<button class="btn sm ghost" data-act="hcToday"' + dc + '>Today</button></div>';
    // In view: what each kind's count means is the visible range (this month's grid, or this week).
    const n = k => cal.counts[k];
    const LAYERS = { crew: ['Crew events', 'hc-sw-crew'], ind: ['Independent games', 'hc-sw-ind'], int: ['Interviews', 'hc-sw-int'], hdate: ['Hiring dates', 'hc-sw-hdate'], slot: ['Open interview times', 'hc-sw-slot'], kit: ['Kits due back', 'hc-sw-kit'], board: ['Display events', 'hc-sw-board'] };
    const layer = k => can.indexOf(k) >= 0 && avail[k] ? '<label class="check hc-layer"><input type="checkbox" data-change="hcSet" data-k="' + esc(k) + '" data-fid="hc-' + esc(k) + '"' + dc + (o[k] ? ' checked' : '') + '><i class="hc-sw ' + LAYERS[k][1] + '"></i>' + esc(LAYERS[k][0]) + (o[k] ? ' <span class="faint tnum">' + n(k) + '</span>' : '') + '</label>' : '';
    // 2.19.0: View settings is a small pop-out by the arrows (a sheet across the panel on a phone), so the calendar doesn't jump.
    const opts = (can.indexOf('crew') >= 0 ? '<label class="check"><input type="checkbox" data-change="hcSet" data-k="shifts" data-fid="hc-shifts"' + dc + (o.shifts ? ' checked' : '') + '>Shifts under each crew event (Week)</label>' : '') +
      (can.indexOf('ind') >= 0 && hasInd ? '<label class="check"><input type="checkbox" data-change="hcSet" data-k="indAll" data-fid="hc-indAll"' + dc + (o.indAll ? ' checked' : '') + '>Games not offered for sign-up too</label>' : '') +
      (can.indexOf('crew') >= 0 || (can.indexOf('ind') >= 0 && hasInd) ? '<label class="check"><input type="checkbox" data-change="hcSet" data-k="cancelled" data-fid="hc-cancelled"' + dc + (o.cancelled ? ' checked' : '') + '>Cancelled ' + (can.indexOf('crew') >= 0 ? 'events and shifts' : 'games') + '</label>' : '');
    const more = opts ? '<details class="hc-more"' + (App.tmp.hcMore ? ' open' : '') + ' data-hc-more><summary class="btn sm ghost">' + icon('sliders') + 'View settings</summary><div class="hc-more-b" role="group" aria-label="View settings">' + opts +
      '<button class="btn xs ghost" data-act="hcReset"' + dc + '>Reset to default</button><p class="muted hc-local">These and the switches are kept on this computer.</p></div></details>' : '';  // 2.21.0 (decision 622)
    const layers = can.map(layer).join('');
    const bar = '<div class="hc-bar">' + layers +
      '<span class="hc-keys">' + (can.indexOf('crew') >= 0 || can.indexOf('ind') >= 0 ? '<span class="hc-key"><i class="ec-dash"></i>Date not confirmed</span>' : can.indexOf('hdate') >= 0 ? '<span class="hc-key"><i class="ec-dash"></i>Usual date, not set yet</span>' : '') + '<span class="hc-key">' + icon('warn', 'ico-sm') + 'Needs a look</span></span></div>';
    let body;
    const itemSub = x => [['int', 'hdate', 'slot', 'kit'].indexOf(x.kind) >= 0 ? '' : x.type, x.sub].filter(Boolean).join(' · ');
    const itemTime = x => x.start && x.end ? C.fmtRange(x.start, x.end) : x.time ? C.fmtTime(x.time) : x.kind === 'hdate' ? 'All day' : x.kind === 'kit' ? 'Due back' : 'Time to be confirmed';
    if (!week) {
      const days = []; for (let d = from; d <= to; d = C.addDays(d, 1)) days.push(d);
      const head = Views.evcal.dows().map(x => '<div class="ec-dow">' + x + '</div>').join('');  // 2.21.0 (decision 613)
      body = '<div class="ec-month hc-month" role="grid" aria-label="' + esc(C.fmtMonth(mo)) + '">' + head + days.map(d => {
        const list = cal.byDate[d] || [], out = d.slice(0, 7) !== mo, cap = 4, extra = list.length > cap ? list.length - (cap - 1) : 0;
        return '<div class="ec-day' + (out ? ' out' : '') + (d === today ? ' today' : '') + ((C.weekday(d) % 6) === 0 ? ' wknd' : '') + '" data-hcday="' + esc(d) + '"><div class="ec-dh"><span class="ec-dn">' + (+d.slice(8)) + '</span></div>' +
          (extra ? list.slice(0, cap - 1) : list).map(x => this.calChip(x)).join('') +
          (extra ? '<button class="hc-plus" data-act="hcDay" data-d="' + esc(d) + '"' + dc + ' aria-label="' + esc(plural(extra, 'more item') + ' on ' + C.fmtDate(d)) + '">+' + extra + ' more</button>' : '') + '</div>';
      }).join('') + '</div>';
    } else {
      const days = [0, 1, 2, 3, 4, 5, 6].map(i => C.addDays(wk, i));
      body = '<div class="hc-week">' + days.map(d => {
        const list = cal.byDate[d] || [];
        return '<div class="hc-wd' + (d === today ? ' today' : '') + (list.length ? '' : ' empty') + '" data-hcday="' + esc(d) + '"><div class="hc-wdh"><b>' + esc(C.fmtDate(d).split(' ')[0]) + '</b> ' + esc(C.fmtDate(d, { weekday: false })) + '</div>' +
          (list.length ? list.map(x => '<div class="hc-wrap" data-find-row="1">' + '<button class="hc-item ' + this.calCls(x) + (x.tentative ? ' tent' : '') + ' lv-' + x.level + (x.email && C.EMAIL_OK.test(x.email) ? ' has-mail' : '') + '" ' + this.calAct(x) + '>' + this.calCov(x) +
            '<span class="hc-it"><b>' + esc(itemTime(x)) + '</b>' + this.calBoard(x) + (x.level === 'warn' ? ' ' + icon('warn', 'ico-sm') : '') + '</span>' +
            '<span class="hc-in">' + esc(x.title) + '</span><span class="hc-is">' + esc(itemSub(x)) + '</span>' +
            (x.shifts.length > 1 || (x.shifts.length === 1 && x.shifts[0].label !== 'Crew') ? '<span class="hc-sh">' + x.shifts.map(s => '<span class="hc-s lv-' + s.level + '">' + esc(s.label + (s.start ? ' ' + C.fmtTime(s.start.slice(11)) : '') + ': ' + s.text) + '</span>').join('') + '</span>' : '') +
            '</button>' + this.calMail(x) + '</div>').join('') : '<span class="muted hc-none">Nothing</span>') + '</div>';
      }).join('') + '</div>';
    }
    const shown = cal.items.length, hidden = !can.some(k => use[k]);
    const where = { home: 'crew events in Events, games in Independent › Games, interviews in Hiring › Interviews, hiring dates in Settings › Hiring, kits in Independent › Equipment',
      crew: 'crew events open in Events', hire: 'interviews and open times open Hiring › Interviews on their week; a hiring date opens Settings › Hiring › Season and dates', ind: 'games open in Independent › Games; a kit opens Independent › Equipment' }[sc];
    const names = can.filter(k => avail[k]).map(k => LAYERS[k][0]);
    return '<section class="panel hc" data-home-cal data-cal-scope="' + esc(sc) + '" style="margin-top:16px"><div class="panel-h"><span class="lbl">Calendar</span>' + nav + more + FIND.box('cal-' + sc, 'on the calendar') + '</div>' + bar + '<div data-find-scope="cal-' + esc(sc) + '">' + body + '</div>' +
      '<div class="panel-b muted" style="font-size:13px;padding-top:8px">' + (!names.length ? 'Nothing to show yet.' : hidden ? 'Everything is switched off: tick ' + esc(names.join(', ').replace(/, ([^,]*)$/, ' or $1')) + ' above.' : !shown ? 'Nothing ' + (week ? 'this week' : 'in ' + esc(C.fmtMonth(mo))) + ' with these settings.' :
        'Click an item to open it where you edit it: ' + esc(where) + '.') + '</div></section>';
  },
};

Object.assign(Act, {
  /* ---- The calendars (2.18.0, R-25; 2.20.0: one per Overview, each with its own settings: data-cal). The view settings are kept in this browser, like other filters (decision 547). */
  _hc(el) { const sc = Views.home.calScope(el && el.dataset ? el.dataset.cal : ''); return { sc, c: Views.home.CAL[sc] }; },
  hcSet(el) { const { sc, c } = Act._hc(el), o = C.homeCalOptions(App.ui[c.o], sc); o[el.dataset.k] = !!el.checked; delete o.view; delete o.scope; App.ui[c.o] = o; App.persistUI(); UI.render(); },
  hcReset(el) { const { sc, c } = Act._hc(el), o = C.homeCalOptions({}, sc); delete o.view; delete o.scope; App.ui[c.o] = o; App.tmp.hcMore = false; App.persistUI(); UI.render();
    setTimeout(() => { const f = $('[data-hc-more] summary'); if (f) f.focus(); }, 0); },  // 2.18.0 (QA): the cursor stays on View settings
  hcView(el) { const { sc, c } = Act._hc(el); App.ui[c.p + 'View'] = el.dataset.v === 'week' ? 'week' : 'month';
    if (App.ui[c.p + 'View'] === 'week') App.ui[c.p + 'Week'] = Views.home.calWeek(sc); App.persistUI(); UI.render(); },
  hcStep(el) {
    const { sc, c } = Act._hc(el), u = App.ui, dir = +el.dataset.dir || 0, ms = Views.evcal.months();
    if (Views.home.calOpts(sc).view === 'week') {
      u[c.p + 'Week'] = C.addDays(Views.home.calWeek(sc), 7 * dir);
      const mid = C.addDays(u[c.p + 'Week'], 3).slice(0, 7);
      u[c.p + 'Month'] = ms.indexOf(mid) >= 0 ? mid : mid < ms[0] ? ms[0] : ms[ms.length - 1];
    } else { const i = ms.indexOf(Views.home.calMonth(sc)) + dir; if (ms[i]) { u[c.p + 'Month'] = ms[i]; u[c.p + 'Week'] = ''; } }
    App.persistUI(); UI.render();
  },
  hcToday(el) { const { c } = Act._hc(el), t = App.M.now.slice(0, 10); App.ui[c.p + 'Month'] = t.slice(0, 7); App.ui[c.p + 'Week'] = Views.evcal.sunday(t); App.persistUI(); UI.render(); },
  /** "+3 more" on a busy day: that week, in Week view. */
  hcDay(el) { const { c } = Act._hc(el), d = el.dataset.d; if (!C.isDate(d)) return; App.ui[c.p + 'View'] = 'week'; App.ui[c.p + 'Week'] = Views.evcal.sunday(d); App.persistUI(); UI.render(); },
  /** An interview opens Hiring › Interviews on its week, with its slot outlined. */
  hcInterview(el) {
    const k = el.dataset.key, d = el.dataset.d;
    if (!UI.goTo({ tab: 'h-interviews', ui: { iView: 'week', iWeek: C.isDate(d) ? C.addDays(d, -((C.weekday(d) + 6) % 7)) : '' }, to: '[data-act="hSlotPop"][data-key="' + cssv(k) + '"]' })) UI.toast('That interview isn’t on the calendar any more.');
  },
  /* ---- To-do (2.11.0) */
  _todoItem(id) { return C.todoItems(App.M, { SK: App.SK, trips: FT.all(), HM: App.HM, hiringFacts: C.hiringFacts(Store.work, App.HM) }).find(x => x.id === id); },
  _todoLog(tx, x, state) {
    const key = App.viewYear + '|' + x.item + '|' + x.due;
    if (!state) {  // bug-check: an item ticked by Item (After a change, calendar checks) may have been ticked on another day
      tx.del('To-do Log', key);
      (x.logDues || []).forEach(d => { if (d !== x.due) tx.del('To-do Log', App.viewYear + '|' + x.item + '|' + d); });  // B-15: a tick carried from an earlier date goes too
      if (x.byItem) (Store.work['To-do Log'] || []).filter(r => String(r['School Year']) === App.viewYear && String(r.Item) === x.item && String(r['Due Date']) !== x.due)
        .forEach(r => tx.del('To-do Log', App.viewYear + '|' + x.item + '|' + r['Due Date']));
      return;
    }
    tx.put('To-do Log', { 'School Year': App.viewYear, Item: x.item, 'Due Date': x.due, State: state, 'Done At': App.now(), Notes: x.item.indexOf(C.NEWG_PREFIX) === 0 ? String(x.key || '') : '' });  // 2.33.0 (R-40): which games were told
  },
  todoTick(el) {
    const x = Act._todoItem(el.dataset.id); if (!x) { UI.render(); return; }
    const on = el.checked, label = (on ? 'Done: ' : 'Not done: ') + x.title;
    if (x.source === 'prep') { Store.commit(label, tx => tx.patch('Prep Tasks', x.key, { Done: on, 'Done At': on ? App.now() : '' })); return; }
    if (x.source === 'hiring') { Act.hTask({ checked: on, dataset: { id: x.hireId, key: x.key || '' } }); return; }
    if (x.source === 'newyear') { Act.nyTick({ checked: on, dataset: { id: x.nyId } }); return; }  // 2.55.0 (1587): the same tick as Home's checklist
    Store.commit(label, tx => Act._todoLog(tx, x, on ? 'Done' : ''));
    if (on && x.due < UI.nowMonth() + '-01') UI.toast(label + '. It leaves the list.', '', 5000, { label: 'Undo' });  // an earlier item drops off once done
  },
  todoSkip(el) { const x = Act._todoItem(el.dataset.id); if (x) Store.commit('Skip: ' + x.title, tx => Act._todoLog(tx, x, 'Skipped')); },
  todoMore(el) { App.tmp.todoMore = Object.assign({}, App.tmp.todoMore, { [el.dataset.g]: !(App.tmp.todoMore || {})[el.dataset.g] }); UI.render(); },
  todoHide(el) { App.ui.todoHide = el.checked; App.persistUI(); UI.render(); },
  todoGo(el) {
    const g = String(el.dataset.go || ''), parts = g.split(':'), kind = parts[0], arg = parts.slice(1).join(':'), M = App.M;
    const nextMo = el.dataset.due ? C.nextMonthOf(el.dataset.due.slice(0, 7)) : '';
    const exp = (v, ui) => { Object.assign(App.ui, ui || {}); Act.goExport({ dataset: { v } }); };
    switch (kind) {
      case 'posting': return exp('parentsquare', M.months.indexOf(nextMo) >= 0 ? { month: nextMo } : {});
      case 'notice': return exp('notice', /^\d{4}-\d{2}$/.test(arg) && M.months.indexOf(arg) >= 0 ? { month: arg } : {});
      case 'availforms': return UI.goTo({ tab: 'availability', ui: { availView: 'forms' }, to: '[data-act="buildForms"]' });  // 2.12.2: ask again with the new time
      case 'boxcast': return exp('boxcast', { boxScope: 'semester' });
      case 'hours': return exp('hours');
      case 'hoursimport': return UI.goTo({ tab: 'k-import' });
      case 'gearcheck': return Act.invGearGo({ dataset: { event: arg } });  // 2.72.0
      case 'rosprint': {  // 2.81.0 (R-112): the newest run of show PDF the app made (the preview's pretend one opens the event)
        const ev = M.eventByKey[arg], f = ev && C.rosPrintDue(M, { demo: true }).filter(x => x.ev.key === arg).map(x => x.f)[0];
        if (f && f.driveId && !f.demo) { window.open('https://drive.google.com/file/d/' + encodeURIComponent(f.driveId) + '/view', '_blank', 'noopener'); return; }
        return Act.openEvent({ dataset: { event: arg, etab: 'ros' } });  // R-178 part 1: its Run of show tab (Print preview)
      }
      case 'hlpass': return HLP.open();  // R-161 part 2 (3192): the summer highlights pass window
      case 'droplace': return UI.goTo({ tab: 'i-signups', to: '[data-drop-place] [data-act="dropPlace"]||[data-drop-place] [data-act="dropPlaceOn"]||[data-drop-place]' });  // R-155 part 2 (3173): To place
      case 'footage': {  // 2.114.0 (R-128): the game's footage folder in Drive; the preview's made-up folders open the game in Independent
        const ev = M.eventByKey[arg];
        if (ev && ev.footage && !Api.demo && !/^demo-/.test(ev.footage)) { window.open('https://drive.google.com/drive/folders/' + encodeURIComponent(ev.footage), '_blank', 'noopener'); return; }
        const dr = ev && !ev.footage && (C.dropFootage(M)[ev.key] || {}).drops;  // R-155 part 1: a game with only drop-offs opens its first one
        if (dr && dr.length && !Api.demo && !/^demo-/.test(dr[0].id)) { window.open(dr[0].kind === 'File' ? 'https://drive.google.com/file/d/' + encodeURIComponent(dr[0].id) + '/view' : 'https://drive.google.com/drive/folders/' + encodeURIComponent(dr[0].id), '_blank', 'noopener'); return; }
        if (Api.demo) UI.toast('In the app this opens the game’s footage folder in Drive.');
        return UI.goTo({ tab: 'i-games' });
      }
      case 'inventory': if (arg && C.invItems(M).some(it => it.key === arg)) return INV.open(arg); return UI.goTo({ tab: 'v-items' });  // 2.51.0 (R-71)  // 2.27.0 (QA): the monthly Skyward import
      case 'hourschecks': return UI.goTo({ tab: 'k-checks', to: '[data-check^="U-"]' });  // 2.27.0 (QA): weeks not approved in Skyward
      case 'forms': return UI.goTo({ tab: 'setup', ui: { setupView: 'forms' }, to: '.fh-row[data-fh="Crew"] [data-act="fhCheckFix"]||.fh-row[data-fh="Crew"]' });  // 2.35.0 (decision 1004): the Crew form's row
      case 'health': return UI.goTo({ tab: 'setup', ui: { setupView: 'health' } });
      case 'students': return UI.goTo({ tab: 'setup', ui: { setupView: 'students' } });
      case 'notices': return Act.goPeople({ dataset: { v: 'notices' } });
      case 'checkin': return Act.goPeople({ dataset: { v: 'checkin' } });  // 2.80.0 (R-107): the monthly summary
      case 'events': return UI.goTo({ tab: 'events' });
      case 'setupguide': return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'guide' }, to: '[data-sg-state="todo"] .btn.primary||[data-fid="setup-guide"]' });  // row 25 part 3 (3967)
      case 'appurl': return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'program' }, to: '[data-act="appUrlUseOpen"]||[data-fid="set-App URL"]' });  // R-145 part 2 (D-c)
      case 'payroll': case 'paypaste': {  // R-153 (3026–3032): Hiring settings › Offers and new hires, next year's pay schedule box; Check it… opens the window too
        UI.goTo({ tab: 'h-setup', ui: { hSetup: 'offers' }, to: '[data-k="' + cssv(C.PAY_SCHEDULE_PREFIX + App.HM.forYear) + '"]' });
        if (kind === 'payroll' && C.payrollOffer(M.settings, App.HM.forYear)) Act.payOpen();
        return;
      }
      case 'schoolcal': return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'year' }, to: '[data-fid="dist-check"]||[data-fid="dist-url"]' });  // 2.50.0 (R-70): the district calendar's Check now
      case 'trips': App.ui.ftScope = 'upcoming'; return Act.ftOpen({ dataset: { date: arg } });  // not the month on screen: a carried trip may be in another month (a past one switches to the whole year)
      case 'office': {  // R-138 part 2 (3106): the event's Prep tab with Email attendance to the offices… open
        if (!M.eventByKey[arg]) return UI.goTo({ tab: 'home', to: '[data-needs-list]' });
        Act.openEvent({ dataset: { event: arg, etab: 'prep' } });
        return Act.ofOpen({ dataset: { event: arg } });
      }
      case 'training': UI.goTo({ tab: 'x-training' }); return TRAI.year();  // R-166 part 3 (2946): Draft next year's training / its review
      case 'offices': return UI.goTo({ tab: 'setup', ui: { setupView: 'trips' }, to: '[data-fid="of-East"]' });  // R-138 part 2 (3108): Settings › Crews › Field trip forms › Attendance offices
      case 'event': return Act.openEvent({ dataset: { event: arg, etab: el.dataset.etab || '' } });  // 2.86.0 (2260): at the tab for the work
      case 'board': return UI.goTo(PBS.spec({ event: arg }));  // Q-172: the game, in the Media Router  // 2.67.0 (R-88)
      case 'boardmail': return Act.bmOpen({ dataset: { event: arg } });  // R-96: the button email's window
      case 'deckcheck': return UI.goTo(PBS.spec({ event: arg }));  // R-176 part 3b: a deck the app drew again by itself, on its event's board
      case 'boards': {  // R-180 part 1 (3869): the season item opens the Media Router on the sport whose set waits (Settings › Places when none)
        const s = C.boardSports(M).sports.find(x => x.board.key === arg && x.left);
        if (s) return UI.goTo(PBS.spec({ sport: s.id }));
        return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'playback' }, to: '[data-bd-season]' });  // Q-077
      }
      case 'hiring': if (arg === 'onboard') return UI.goTo({ tab: 'h-offers', ui: { mode: 'hire', oView: 'onboard' } }); return UI.goTo({ tab: 'h-season', ui: { mode: 'hire' }, to: (x => x ? '[data-fid="ht-' + cssv(x) + '"]||.h-check' : '.h-check')(arg) });  // 2.85.0: Hiring › Season's steps  // 2.55.0: New hires
      case 'import': UI.goTo({ tab: 'events', ui: { evView: 'grid' } }); return Act.gImportCal();  // 2.13.0: the calendar links' changes, in the check screen
      case 'indimport': UI.goTo({ tab: 'i-games', ui: { evView: 'grid' } }); return Act.gImportCal();  // 2.16.0
      case 'independent': return UI.goTo({ tab: 'i-games' });  // 2.16.0: the Independent workspace
      case 'newgames': UI.goTo({ tab: 'i-signups' }); return Act.newGamesOpen();  // 2.33.0 (R-40)
      case 'copydates': return Act.fdOpen();  // R-109 part 1 (3047): Find dates for last year's copies
      case 'boardusual': return Act.buOpen();  // R-109 part 3 (3054): Board work these events usually have
      case 'hype': return Act.hypeOpen();  // Q-022: new videos in the Hype Videos folder
      case 'dakbtn': return Act.dakOpen({ dataset: { item: arg } });  // Q-055 (decision N): the new button's name and file name, to copy
      case 'graphic': { const g = GFX.one(arg); if (!g) return UI.toast('That graphic isn’t here any more.'); App.tmp.gfx = {}; GFX.open(); return C.graphicAssigned(M, g) ? undefined : GFX.place(arg); }  // a graphic on no game yet, or one with a problem
      case 'standings': return Act.stGo();  // district winners to type in
      case 'btnmap': return Act.bmapOpen({ dataset: { board: arg } });  // Q-055 (decision M): a machine's button changes, with Undo
      case 'hypeproj': UI.goTo({ tab: 'e-hype', to: '[data-hp="' + cssv(arg) + '"]' }); return HYPEP.open(arg);  // Q-024: a program's window on Hype videos
      case 'hypekick': UI.goTo({ tab: 'e-hype', to: '[data-hp-wave]' }); return HYPEP.kickoff();  // Q-028: the kickoff wave's window
      case 'hypedrop': UI.goTo({ tab: 'e-hype' }); return Act.hypeDropOpen();  // Q-029: pick the program for the videos Tang Drop Off couldn't place
      case 'logos': return UI.goTo(PBS.spec({ logos: arg }));  // Q-042 (row 4): the board's Logos part
      case 'contacts': App.ui.ctFilter = arg === 'check' ? 'check' : 'active'; return UI.goTo({ tab: 'setup', ui: { setupView: 'contacts' }, to: '[data-ct-section]' });  // 2.40.0 (R-52)
      // 2.55.0 (R-78 part 2)
      case 'shift': return Views.home.goPlace('shift:' + arg);
      case 'answers': return Views.home.goPlace('answers');
      case 'yearend': return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'year' }, to: '[data-act="roStart"]||[data-act="roStep"]' });
      case 'newyear': return UI.goTo({ tab: 'home', to: '.panel.ny' });
      case 'backup': return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'backup' }, to: '[data-fid="bk-data"]' });
      case 'sponsors': App.ui.spFilter = 'active'; return UI.goTo({ tab: 'e-sponsors', ui: { sponsorKey: '' }, to: arg === 'returning' ? '[data-fid="sp-returning"]||[data-sp-section]' : '[data-sp-section]' });  // 2.46.0 (R-56)
      default: return UI.goTo({ tab: 'home', to: '[data-needs-list]' });
    }
  },
  todoAddOpen() {
    const today = App.M.now.slice(0, 10), m = UI.nowMonth(), d = m === today.slice(0, 7) || m < today.slice(0, 7) ? today : m + '-01';
    UI.modal('<div class="modal-h"><div class="modal-t">Add a task</div></div><div class="modal-b stack"><label class="field">Task<input class="inp" id="tdNew" autofocus data-enter="todoAdd" placeholder="e.g. Order new tripod plates"></label>' +
      '<label class="field">Due<input class="inp" type="date" id="tdNewDue" value="' + esc(d) + '"></label><p class="muted" style="margin:0;font-size:13px">A one-off task. For one that repeats, use Settings › General › Your to-do.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="todoAdd">Add</button></div>');
  },
  todoAdd() {
    const t = (($('#tdNew') || {}).value || '').trim(), d = ($('#tdNewDue') || {}).value || '';
    if (!t) { UI.toast('Type the task first.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { UI.toast('Pick the date it’s due.'); return; }
    UI.closeModal();
    Store.commit('Add task: ' + t, tx => tx.put('To-do Tasks', { 'Task Key': H.newKey('To-do Tasks'), Task: t, Repeats: 'One time', Every: '', Day: d, 'Days Before': '', Starts: '', Group: 'Yours', Go: '', Auto: '', Active: true, Order: 99, Notes: '' }));
    if (d.slice(0, 7) !== UI.nowMonth()) UI.toast('Added for ' + C.fmtDate(d) + ' (' + C.fmtMonth(d.slice(0, 7)) + ').');
  },
  todoPrepAdd() {
    const M = App.M, offer = C.todoPrepOffer(M), km = App.boot.keyMax && App.boot.keyMax['Prep Tasks'];
    let pool = Store.rows('Prep Tasks').concat(km ? [{ 'Task Key': km }] : []); const out = [];
    offer.add.forEach(x => { const seen = new Set(); C.tasksFromTemplates(M, x.event, pool.concat(out)).filter(r => x.tasks.map(C.norm).indexOf(C.norm(r.Task)) >= 0 && !seen.has(C.norm(r.Task)) && seen.add(C.norm(r.Task))).forEach(r => out.push(r)); });
    if (!out.length) { UI.render(); return; }
    Store.commit('Add ' + plural(out.length, 'football prep task'), tx => out.forEach(r => tx.put('Prep Tasks', r)));
    UI.toast('Added ' + plural(out.length, 'prep task') + '. Save to keep them.', '', 6000, { label: 'Undo' });
  },
  todoPrepRemove() {
    const keys = C.todoPrepOffer(App.M).remove; if (!keys.length) return;
    Store.commit('Remove ' + plural(keys.length, 'old prep task'), tx => keys.forEach(k => tx.del('Prep Tasks', k)));
    UI.toast('Removed ' + plural(keys.length, 'old prep task') + '. Save to keep it that way.', '', 6000, { label: 'Undo' });
  },
  todoPrepDismiss() { Act._setting('To-do Prep Offer', 'done', 'Hide the football prep offer'); },
  goSchedMonth() { App.ui.tab = 'schedule'; App.ui.schedView = 'month'; App.persistUI(); UI.render(); },
  goAvail(el) { App.ui.tab = 'availability'; App.ui.availView = el.dataset.v || 'decide'; App.persistUI(); UI.render(); },
  goExport(el) { UI.goTo({ tab: 'export', ui: { exportView: el.dataset.v || 'parentsquare' } }); },  // 2.84.0: Export's old places land on Tell people, Files, Crews › Hours › Report or Hiring › Offers (MOVED.EXPORT_TO)
  goSetup(el) { App.ui.tab = 'setup'; App.ui.setupView = el.dataset.v || 'crew'; App.persistUI(); UI.render(); },
  goEventsTrips() { App.ui.tab = 'events'; App.persistUI(); UI.render(); },
  /** A step you tick yourself on the new school year checklist (kept in Settings › New Year Checklist: <year>). */
  nyTick(el) {
    const ny = C.newYearChecklist(App.M, App.HM, null), id = el.dataset.id, ticks = ny.ticks.filter(t => t !== id && t !== 'started');
    if (el.checked) ticks.push(id);
    Act._setting(ny.key, ['started'].concat(ticks).join(','), (el.checked ? 'Done: ' : 'Not done: ') + (ny.items.find(x => x.id === id) || { title: id }).title);
  },
  async nyHide() {
    const ny = C.newYearChecklist(App.M, App.HM, null);
    if (!await UI.confirm('Hide the new school year checklist?', 'It won’t come back until next year’s rollover. Save to keep it hidden.', 'Hide it')) return;
    Act._setting(ny.key, ['started'].concat(ny.ticks.filter(t => t !== 'started'), ['hidden']).join(','), 'Hide the new school year checklist');
  }
});

// 2.85.0: the New school year checklist stays open or folded across redraws.
document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('[data-ny]')) { const was = !!App.tmp.nyOpen; App.tmp.nyOpen = d.open; if (was !== d.open) { const t = d.querySelector('.ny-show'); if (t) t.textContent = d.open ? 'Hide the steps' : 'Show the steps'; } } }, true);
// The calendar's "View settings" stays open across redraws (2.18.0).
document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('[data-hc-more]')) App.tmp.hcMore = d.open; }, true);
// 2.19.0: the pop-out closes on a click outside it, or Esc (the cursor goes back to View settings).
document.addEventListener('click', e => { const d = $('[data-hc-more][open]'); if (d && !d.contains(e.target)) { d.open = false; App.tmp.hcMore = false; } }, true);
document.addEventListener('focusout', e => {  // Tab past the last option closes it too
  if (!(e.target && e.target.closest && e.target.closest('[data-hc-more][open]'))) return;
  // The live pop-out (a tick redraws the page, so the old one is gone); focus on nothing (BODY) during a redraw doesn't count.
  setTimeout(() => { const d = $('[data-hc-more][open]'), a = document.activeElement; if (d && a && a !== document.body && !d.contains(a)) { d.open = false; App.tmp.hcMore = false; } }, 0);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return; const d = $('[data-hc-more][open]'); if (!d) return;
  e.preventDefault(); e.stopPropagation(); d.open = false; App.tmp.hcMore = false; const s = d.querySelector('summary'); if (s) s.focus();
}, true);
