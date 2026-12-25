/* Help (R-46 with R-137, row 25 part 1; his Nov 23 answer: every call of the proposal at its lean).
 * ? Help at the right of a screen's title row, or F1, opens a panel beside the screen: what the screen is for, when you use it, each part,
 * its blue button and what comes next. Print prints this screen's Help, or every screen's as one booklet. Part 1 writes Help for the
 * screens he uses weekly (HELP_TEXT); part 2 the rest of the screens, part 3 the Setup guide, part 4 the Show me tours (src/view-tour.js).
 * Help's words are written ahead, never by AI, and name no student (AGENTS.md, hard rule 3). The panel is #helpPanel in src/shell.html:
 * it slides in by a click and is there at once by a key (DESIGN.md › 9. Motion); closed, it is inert. */
'use strict';

/* One entry per screen, keyed by its tab id. `btns` are the buttons and parts the words name: the browser suite fails if one isn't on
 * its screen (the preview's data), so Help never describes a button that has gone. `ws` is the workspace it sits under in the booklet. */
const HELP_TEXT = {
  home: { title: 'Today', ws: 'Today',
    for: 'Everything that waits on you, in one list, from every workspace: crews, Independent, Hiring and Inventory. Start here each time you open the app.',
    when: 'Every time you open the app, and whenever the red count in the side menu goes up.',
    parts: [
      ['New school year', 'In August, the steps a new school year needs (the school calendar, contacts, forms, the welcome email), with a tick as each is done. Hide this checklist puts it away once you’re done.'],
      ['Needs you', 'One row per thing to do, overdue and problems first. Each row says what it is, when it’s due and which workspace it belongs to, and its button opens the exact place to fix it. A row ticks itself when the work is done (a shift filled, a form built). The … beside a row holds its other choices, such as Skip or It’s fine.'],
      ['Add a task', 'Adds a task of your own to Needs you, beside the ones the app adds (prep, field trips, attendance).'],
      ['Your to-do', 'Opens Settings › General › Your to-do, the list of your own tasks and how often each comes back.'],
      ['Send a file or link…', 'Pick files from this computer or paste a page’s address; the app says where each can go (an event’s files, its media, a sponsor’s ad) and opens that screen with it. Nothing is sent to anyone.'],
      ['Next up', 'The crew shifts coming up, each with how full its crew is, its prep and its broadcast. Click one to open it on Crews › Schedule; the pencil beside it changes its date, times or venue.'],
      ['Fairness', 'The team’s average hours this month, the highest, who has none yet and the picked rate, with the students under the average named, so you can even things out when you build crews.'],
      ['Arrange', 'Move or hide the sections of this screen. Sections that warn you can’t be hidden.']
    ],
    main: 'The first row of Needs you has the blue button: the most urgent thing, opened where you fix it.',
    next: 'Work down Needs you from the top. When it’s empty, Crews › Schedule builds next month’s crews.',
    btns: ['Needs you', 'Next up', 'Fairness', 'Arrange', 'Add a task', 'Your to-do', 'Send a file or link…', 'Hide this checklist'] },

  schedule: { title: 'Schedule', ws: 'Crews',
    for: 'Build each month’s crews: who works which role at each event. The month is a grid of roles by event; a shift opens beside it.',
    when: 'Once a month to build next month’s crews (before you post them), and any time someone can’t come.',
    parts: [
      ['‹ month ›', 'The month on screen. Tell people and Availability follow the same month.'],
      ['The grid', 'One column per shift, one row per role. A dashed name is a suggestion from Auto-fill that isn’t kept yet. Click a cell or a shift’s heading to open that shift in the panel at the right; − on a cell removes that student.'],
      ['The panel', 'One shift: its roles, who is available, and the students who could fill an open role. Click a name, then a role, or drag a name onto a cell.'],
      ['Needs you', 'This workspace’s rows: a decision about someone scheduled but not confirmed available, a shift short of sign-ups.'],
      ['Tune Auto-fill', 'The sliders button beside Auto-fill month: how much Auto-fill weighs skills, balance of hours and the rest.'],
      ['More', 'Remove this month’s crews still to come (locked picks stay), and the keyboard shortcuts. A shift’s own tools (Auto-fill this shift, Copy crew from another shift) are on the … in its panel.']
    ],
    main: 'Auto-fill month suggests a crew for every open role this month, from who said they’re available, skills and fairness. Then Accept all takes the suggestions into your changes (Discard suggestions drops them); they are kept once they’re saved to the Sheet.',
    next: 'Crews › Tell people: post the month on ParentSquare, then email each student their shifts.',
    btns: ['Auto-fill month', 'Tune Auto-fill', 'More'] },

  events: { title: 'Events', ws: 'Events',
    for: 'Every event of the school year: games, meets, contests and other events, with their times, venue, broadcast and crew.',
    when: 'When a schedule comes out (import it), when a game moves, and before each event to check its files and prep.',
    parts: [
      ['Grid, List, Calendar, Attendance', 'Four ways to see the same events. Grid is a table you change in place: click a cell, type, Enter keeps it and Esc puts it back. List opens one event’s page (Summary, Crew, Files and run of show, Display, Prep). Calendar shows the month; drag an event to move it. Attendance shows every crew shift’s marks, a row per student, and a cell sets one mark.'],
      ['Unstaffed events', 'Events with nothing but media to load on a playback system have no crew, so they aren’t in the four views. This button lists them, coming then past; Open shows one in the Media Router with its media, name, date, venue, contacts and files. New unstaffed event adds one.'],
      ['Upcoming · ‹ month › · Whole year', 'Which events show. Events opens on Upcoming.'],
      ['Problems only', 'On the Grid: shows only events with a problem (a missing time, a venue the app doesn’t know). Fix all fixes the ones that have one sure fix.'],
      ['Paste a schedule…', 'On the Grid: paste rows copied from a schedule; you check them before anything is added.'],
      ['Import events…', 'On the Grid: reads a schedule file or your calendar links. You tick what to add; it saves at once with Undo.'],
      ['Import media and scripts…', 'On the Grid: brings games’ videos, graphics and scripts in from Drive.']
    ],
    main: 'New event adds one event by hand. For a whole season, Import events… or Paste a schedule… on the Grid is faster.',
    next: 'After new events, Crews › Schedule on their month builds the crews.',
    btns: ['New event', 'Grid', 'List', 'Calendar', 'Attendance', 'Upcoming', 'Whole year', 'Problems only', 'Fix all', 'Paste a schedule…', 'Import events…', 'Import media and scripts…'] },

  tell: { title: 'Tell people', ws: 'Crews',
    for: 'Tell students and parents the month’s crews, in three steps: post the schedule, email each student their shifts, then tell people what changed after posting.',
    when: 'Once a month after the crews are built, and again whenever a crew changes after you posted.',
    parts: [
      ['1 Post the schedule', 'Copy for ParentSquare copies the post exactly as the preview below shows it. Paste it into ParentSquare, then press I posted it: the app records it only when you say it went.'],
      ['2 Email students their shifts', 'One email per student with only their own shifts, to their school email. You see counts, never addresses.'],
      ['3 Changes since posting', 'After you post, every change to a crew shows here: tell the students who were added or taken off, then post the change notice.'],
      ['The preview', 'What you copy for ParentSquare, one card per shift. Edit the words… changes the sentences above and below the cards.'],
      ['NEXT', 'The step marked NEXT holds the blue button: that is what to do now.']
    ],
    main: 'The blue button sits in the step marked NEXT. Before you post it is Copy for ParentSquare, then I posted it. After posting, changes to the crews come first (step 3), then the students’ emails (step 2).',
    next: 'When everything is sent the page says so. Changes after that come back here as step 3.',
    btns: ['Post the schedule', 'Email students their shifts', 'Changes since posting', 'Copy for ParentSquare', 'I posted it', 'Edit the words…'] },

  files: { title: 'Files', ws: 'Crews',
    for: 'Files you make from the schedule for other programs: the BoxCast import and a calendar file of the shifts.',
    when: 'BoxCast import: before broadcasts, so BoxCast has them scheduled. Calendar file: when you want the shifts in Outlook or Google Calendar.',
    parts: [
      ['BoxCast import', 'A CSV for BoxCast › Schedule › Bulk Import: one row per broadcast in the range you pick, with its channel and picture. Tick the broadcasts to put in the file; Check says what is missing (a logo, a description).'],
      ['Calendar file', 'An .ics file of the shifts for Outlook or Google Calendar.'],
      ['Range', 'Which broadcasts or shifts go in the file. BoxCast import: the month, this semester or the rest of the season. Calendar file: the month or the rest of the season.'],
      ['Make matchup pictures', 'Makes each game’s picture from the two schools’ logos, for BoxCast.']
    ],
    main: 'Download BoxCast CSV (with how many broadcasts are ticked) makes the file; on Calendar file it is Download calendar file. Greyed, it says why beside it.',
    next: 'Upload the CSV in BoxCast › Schedule › Bulk Import, then Mark selected as already in BoxCast so it isn’t offered again.',
    btns: ['BoxCast import', 'Calendar file', 'Download BoxCast CSV', 'Make matchup pictures', 'Mark selected as already in BoxCast'] },

  'h-interviews': { title: 'Interviews', ws: 'Hiring',
    for: 'Book interview times with applicants and send their invites, in three steps: add slots, put them on the sign-up form, invite the next students in the queue.',
    when: 'From when applications close until everyone is interviewed.',
    parts: [
      ['1 Add slots', 'Times you can interview (before school, lunches, after school), at either school’s room. Add slots… adds them by day and period.'],
      ['2 Sign-up form', 'Refresh times puts the open slots (at least 12 hours away) on the sign-up form, saving your edits first. Copy link copies the form’s link.'],
      ['3 Invite', 'Invite the next… emails the next applicants in the queue the sign-up link (3 at a time, or fewer when your limit of interviews is close). Open the queue shows who is waiting and in what order.'],
      ['Week, List, Past, All', 'How the slots show. The week grid is colour-coded, with the words in the key above it: Booked, Open, Not on the form yet, Room to confirm, Clash or room not offered.'],
      ['Update invites', 'Sends or updates the Outlook calendar invites now: to you, the student and the room’s staff. After you change a time or room, save, then press it; bookings on the form send their own. An amber note beside it says when invites are owed.'],
      ['How invites go out', 'A fold that says where the calendar invites go (your Outlook address, set in Settings › Hiring › Outlook and automation).']
    ],
    main: 'The blue button sits in the step marked NEXT: usually Invite the next… once there are open slots on the form.',
    next: 'After interviews, Hiring › References, then Offers.',
    btns: ['Add slots', 'Sign-up form', 'Add slots…', 'Refresh times', 'Copy link', 'Invite the next', 'Open the queue', 'Update invites', 'How invites go out', 'Week', 'List', 'Past', 'All'] },

  'i-signups': { title: 'Sign-ups', ws: 'Independent',
    for: 'Who is filming which Independent game, and how each game’s steps are going, from sign-up to the completion report.',
    when: 'Weekly, to place footage the app couldn’t match, confirm substitutes and see what’s coming up.',
    parts: [
      ['To place', 'Drop-offs the app couldn’t match to a game for sure. Place puts one on its likely game; Place on… lets you pick the game.'],
      ['Substitutes to confirm', 'A student asked someone else to film their game. The game stays with the first student until you press Confirm.'],
      ['Coming up', 'Offered games in the next 21 days, who signed up, and five steps for each: Signed up, Camera out, Offloaded, Returned, Completion Report.'],
      ['Find a student or game', 'Narrows the lists to a name or a game.']
    ],
    main: 'The blue button is the first drop-off’s Place (or Place on… when the app has no guess). Work down To place, then Substitutes to confirm.',
    next: 'Independent › Equipment for cameras going out and coming back.',
    btns: ['To place', 'Place', 'Substitutes to confirm', 'Confirm', 'Coming up', 'Find a student or game'] }
};

const HELP = {
  open: false,
  /** The screen's Help key: its tab id, or for a Settings tab with sections 'tab:section' (the section lit in its list on screen). */
  key() {
    const t = App.ui && App.ui.tab || '';
    if (HELP.SECTIONED.indexOf(t) < 0) return t;
    const b = document.querySelector('#main .sub-nav button.on[data-v]');
    return b ? t + ':' + b.dataset.v : t;
  },
  /** The Settings tabs whose Help is one entry per section (Hours and Inventory settings are one page each). */
  SECTIONED: ['hm-settings', 'setup', 'i-setup', 'h-setup'],
  has(k) { return Object.prototype.hasOwnProperty.call(HELP_TEXT, k); },
  el() { return document.getElementById('helpPanel'); },
  /** The ? Help button at the right of the screen's title row (the h1's row), after its blue button. Only on a screen with Help. */
  mount() {
    const h = document.querySelector('#main h1'); if (!h || !this.has(this.key())) return;
    // 2.186.0: a title in a block of its own inside the title row (Season in review's header: the title over its year) puts ? Help on
    // that row, so it sits on the title's line.
    const fl = x => !!x && /flex/.test(getComputedStyle(x).display);
    let row = h.parentElement; if (row && !fl(row) && fl(row.parentElement) && row.parentElement.id !== 'main') row = row.parentElement;
    if (!row || row.querySelector('.help-btn')) return;
    if (!row.querySelector(':scope > .grow')) { const g = document.createElement('span'); g.className = 'grow'; row.appendChild(g); }
    const b = document.createElement('button');
    b.className = 'btn sm help-btn'; b.dataset.act = 'help'; b.setAttribute('aria-controls', 'helpPanel'); b.setAttribute('aria-expanded', String(this.open));
    b.title = 'How this screen works (F1)'; b.innerHTML = '<span class="help-q" aria-hidden="true">?</span><span class="help-w">Help</span>';
    // 2.186.0: a title row that ends in a line of its own under it (.ph-sub, e.g. Independent › Games' List and Calendar) gets ? Help
    // before that line, so it stays on the title's line and the row's buttons keep their place on every view.
    row.insertBefore(b, row.querySelector(':scope > .ph-sub'));
  },
  sections(t) {
    return '<p class="help-for"><b>' + esc(t.for) + '</b></p>' +
      '<h3>When you use it</h3><p>' + esc(t.when) + '</p>' +
      '<h3>On this screen</h3><dl class="help-parts">' + t.parts.map(([n, d]) => '<dt>' + esc(n) + '</dt><dd>' + esc(d) + '</dd>').join('') + '</dl>' +
      '<h3>The blue button</h3><p>' + esc(t.main) + '</p>' +
      '<h3>What comes next</h3><p>' + esc(t.next) + '</p>';
  },
  body() {
    const k = this.key(), t = this.has(k) ? HELP_TEXT[k] : null;
    const head = '<div class="help-h"><h2 class="help-t" tabindex="-1">' + (t ? 'Help: ' + esc(t.title) : 'Help') + '</h2><button class="icon-btn" data-act="helpClose" aria-label="Close Help">' + icon('x') + '</button></div>';
    // Part 4 (3959, 3963): a weekly screen's Help starts with Show me, its tour (src/view-tour.js), with how many steps it has now.
    const n = t && typeof TOUR !== 'undefined' ? TOUR.steps(k).length : 0;
    const show = n >= 2 ? '<p class="help-show"><button class="btn sm" data-act="tourStart">Show me (' + n + ' steps)</button></p>' : '';
    const main = t ? show + this.sections(t) : '<p class="help-none">This view has no Help of its own. Print all help prints every screen’s and every Settings section’s.</p>';
    return head + '<div class="help-b" data-help-key="' + esc(k) + '">' + main + '</div>' +
      '<div class="help-f">' + (t ? '<button class="btn sm" data-act="helpPrint">' + icon('print') + 'Print</button>' : '') + '<button class="btn sm" data-act="helpPrintAll">Print all help</button></div>';
  },
  /** Open (byKey: there at once, as a key does; by a click it slides in). The cursor goes to its title. */
  show(byKey) {
    const p = this.el(); if (!p) return;
    document.documentElement.classList.toggle('help-key', !!byKey);
    p.innerHTML = this.body(); p.removeAttribute('inert'); p.removeAttribute('aria-hidden');
    this.open = true; document.documentElement.classList.add('help-open'); this.syncBtn();
    // Bug-check: F1 in an open table cell: the cell keeps what was typed (as leaving it does), then the cursor goes to Help's title.
    const a = document.activeElement; if (a && a.classList && a.classList.contains('cell-box')) a.blur();
    const t = p.querySelector('.help-t'); if (t) t.focus({ preventScroll: true });
    setTimeout(() => { const t2 = p.querySelector('.help-t'); if (this.open && t2 && !p.contains(document.activeElement)) t2.focus({ preventScroll: true }); }, 0);
  },
  hide(byKey, back) {
    const p = this.el(); if (!p || !this.open) return;
    document.documentElement.classList.toggle('help-key', !!byKey);
    this.open = false; document.documentElement.classList.remove('help-open'); p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true'); this.syncBtn();
    if (back) { const b = document.querySelector('#main .help-btn'); if (b) b.focus(); }
  },
  syncBtn() { document.querySelectorAll('#main .help-btn').forEach(b => b.setAttribute('aria-expanded', String(this.open))); },
  /** After every redraw: the button on the title row, and an open panel follows the screen you're on. */
  after() {
    this.mount();
    if (typeof TOUR !== 'undefined') { TOUR.after(); WALK.after(); }  // part 4: a tour follows its part; the walk's card says what is set now
    const p = this.el(); if (!p || !this.open) return;
    const b = p.querySelector('.help-b'); if (b && b.dataset.helpKey !== this.key()) { const f = p.contains(document.activeElement); p.innerHTML = this.body(); if (f) { const t = p.querySelector('.help-t'); if (t) t.focus({ preventScroll: true }); } }
  },
  /** A printed page: the light colours (DESIGN.md › 3: what leaves the app uses the light values), one screen per page. */
  page(keys) {
    const one = k => { const t = HELP_TEXT[k]; return '<section><p class="ws">' + esc(t.ws) + '</p><h1>' + esc(t.title) + '</h1>' + this.sections(t) + '</section>'; };
    return '<!doctype html><html><head><meta charset="utf-8"><title>PiRaiders Scheduler help</title><style>' +
      'body{font:14px/20px Barlow,Arial,sans-serif;color:#15171A;margin:32px}h1{font-size:20px;margin:0 0 8px}h3{font-size:14px;margin:16px 0 4px}' +
      'p{margin:0 0 8px}dl{margin:0}dt{font-weight:700;margin-top:8px}dd{margin:0 0 4px 0}.ws{color:#575D67;font-size:12px;text-transform:uppercase;letter-spacing:.05em;margin:0}' +
      'section{page-break-after:always}section:last-child{page-break-after:auto}.cover h1{font-size:26px}' +
      '</style></head><body>' + (keys.length > 1 ? '<section class="cover"><h1>PiRaiders Scheduler help</h1><p>Version ' + esc(C.VERSION) + '. One page per screen, by workspace.</p><ol>' + keys.map(k => '<li>' + esc(HELP_TEXT[k].ws + ' › ' + HELP_TEXT[k].title) + '</li>').join('') + '</ol></section>' : '') +
      keys.map(one).join('') + '</body></html>';
  },
  /** Every screen with Help, by workspace in the side menu's order, then Settings by its tabs' order. */
  WS: ['Today', 'Game day', 'Crews', 'Events', 'Media Router', 'Library', 'Hype videos', 'Sponsors', 'Field trips', 'Independent', 'Hiring', 'Inventory', 'People', 'Extras',  // Q-074: Playback Systems
    'Settings › General', 'Settings › Crews', 'Settings › Independent', 'Settings › Hiring', 'Settings › Hours', 'Settings › Inventory'],
  all() {
    const WS = this.WS;
    return Object.keys(HELP_TEXT).map((k, i) => [WS.indexOf(HELP_TEXT[k].ws), i, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
};

Object.assign(Act, {
  /** ? Help on the title row, or F1 (byKey): opens or closes the panel. */
  help(el, byKey) { if (HELP.open) HELP.hide(byKey === true, true); else HELP.show(byKey === true); },
  helpClose() { HELP.hide(false, true); },
  helpPrint() { const k = HELP.key(); if (HELP.has(k)) FILES.printHtml(HELP.page([k])); },
  helpPrintAll() { FILES.printHtml(HELP.page(HELP.all())); }
});
