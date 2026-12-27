/* PiRaiders Core, part 01: settings files (Backup and move, R-24). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.2 (R-116): My Other Accounts and Last Event Files Move stay with this workbook (SET_OWN). */
  /* ------------------------------------------------------------------ settings file (2.25.0, R-24, decisions 718–736)
   * Export settings writes one .json file (718): Settings rows and the setup tables, in eight parts (719), never anything
   * about a student (720), never this workbook's own links (721). Import plans the changes part by part (728), adds and
   * updates, and removes only what you tick (729). Copy setup from another PiRaiders workbook… uses the same plan (727). */
  var SETTINGS_FILE_KIND = 'PiRaiders settings', SETTINGS_FILE_FORMAT = 1;
  var SET_PARTS = [['prefs', 'Program and Home settings'], ['messages', 'Messages'], ['layouts', 'Layouts'], ['sched', 'Crews setup'], ['calendar', 'School calendar'],
    ['hiring', 'Settings › Hiring'], ['ind', 'Settings › Independent'], ['local', 'This computer']];
  // Each workbook's own (721): links to its forms, sheets and folders, and the app's bookkeeping. Never in a file, never imported.
  var SET_OWN = ['Stays On Playback Computers', 'Sponsor Sheet ID', 'Sponsor Sheet On', 'Shift Calendar ID', 'Tang Drop Off Folder', 'Email Alerts Sent','Footage Folder Problem', 'Last Data Export', 'Monthly Backup Last', 'Monthly Backup Files', 'Monthly Backup Problem', 'Time Zone', 'Footage Folder ID', 'Hiring PCF Folder', 'Demo Note', 'Last Data Import', 'Last Student Change', 'PiRaiders Folder ID', 'Last Drive Move', 'Drive Layout', 'Drive Layout Move', 'Demo Crew Form', 'Demo PCF Inside', 'Next Game Folder ID', 'Media Import Names', 'Gear Report Form ID', 'Gear Report Form URL', 'Gear Report Entry', 'Gear Report Read', 'Gear Report Unmatched', 'Hours Last Import', 'Check-in Summaries', 'My Other Accounts', 'Last Event Files Move', 'Demo Outside', 'Last Media Tidy', 'Last Drop Tidy', 'Demo Media Tidy', 'Media Move From', 'Logos Folder ID', 'Logo Filing', 'App URL Seen', 'Logo Finder Budget Used', 'Drop-off School Folders', 'Drop-off Last Look', 'Drop-off Share', 'Drop-off Make Folders', 'Hiring Flyer Picture', 'Hiring Flyer Template', 'Hiring Flyer Link', 'Matchup Background', 'Event Feed Folder ID', 'Event Feed Off', 'Hype Drop Shared', 'Hype Drop Last', 'Hype Drop Share', 'Tang Invoices Folder', 'Retired Files'];  // Q-053: what this workbook's app retired in its Drive folder  // Q-029: who Tang Drop Off is shared with, and its last look  // R-176 part 1b: this workbook's own exchange folder for the Broadcast Engine (a copy makes its own, contract 4.1)  // R-86: the matchup pictures' background is this workbook's own Drive file  // R-140: the flyer's picture and template are this workbook's own Drive files  // R-155 part 1: this workbook's own Drop Off folder look  // R-172 part 3: the overnight logo finder's budget mark  // R-145 part 2 (D-b): the link this workbook's app was last open at  // 2.111.0 (R-125 part 2): the folder Import logos from Drive… looked in  // 2.81.2 (R-116, 2101, 2105): your own accounts and the Bring in record stay with this workbook  // 2.80.0 (R-107): this workbook's own monthly check-in summaries  // 2.78.0 (R-98, 2020): Skyward hours' Undo import record  // 2.71.0 (R-74 rung 7): the QR report form is this workbook's own  // 2.39.0 (R-35): PiRaiders › Next game  // 2.31.0: the Drive tidy-up's folder and Put back record  // 2.29.0: Import data's Undo record; 2.30.0: Merge into… / Delete's
  var SET_OWN_RE = /^(Button Map: |Engine Graphic( Games)?: |Archive Sweep: |Highlights (Look|Folder): |Drop Off (Folder|Last Year|Sport Folders): |Footage (Folder|Roll): |Media Folder: |Inventory Counted: |District Calendar (Check|Seen|Read)$|Equipment Kit Pages: |Crew Form Check: |Signup Sheet |Equipment Form (ID|Read|Since|URL): |Equipment Game Labels: |Hiring Form Auto Closed: |Room Heads-up Sent: |Hours Settled: |Hours Not Ours$|Checks Fine: |Sign-up Names$|Next Game: |Contacts Asked: |Attendance Office Read: |Hiring Payroll (Seen|Declined): |Training Draft: |Hiring Flyer (Made|Files): |Video Alias Counts: |Usual Board Skipped: |Season in review: |Hype (Videos Folder|Videos Skipped|Load Steps|Coach Form (ID|URL|Entry|Read)|Drop (Seen|Waiting)|Shared Sheet|Shared Sheet Base):|Board Logos: )/;  // Q-028: each year's hype video coach form  // Q-042: each board's logos-folder ticks this school year  // Q-022: this workbook's Hype Videos folder and what it did with its videos  // R-22 part 1  // R-109 part 3: Not this year on Board work these events usually have  // R-108 part 1: the Likely count  // R-140: each year's flyer files and when it was made  // R-166 part 3: where next year's training draft stands  // R-153: the Payroll page's last look and the file you turned down  // R-138: when the app last read East's attendance office page  // 2.40.0 (R-52): when you asked each contact for dates  // 2.39.0 (R-35): what the app put in Next game  // 2.34.0: This is fine on Data check warnings  // 2.27.0: Hours' own bookkeeping
  // For someone else (723): your own details stay out, and so does any value holding an email address.
  var SET_MINE = ['Field Trip Sponsor ID', 'Field Trip Sponsor Last Name', 'Field Trip Sponsor Cell', 'Hiring Outlook Busy URL', 'Hiring Staff Signature', 'Hiring Email From Name', 'Hiring Calendar Invites To', 'Weekly Email To',
    'Hiring PCF Interview Committee', 'Equipment Staff'];  // bug-check: the committee and the equipment staff list are seeded with your own name
  var SET_EMAILISH = /[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}/i;
  // Bug-check: For someone else also takes email addresses and phone numbers out of every other text (notes, message wording, links).
  var SET_EMAIL_ALL = /[^\s@<>,;:"'()]+@[^\s@<>,;:"'()]+\.[a-z]{2,}/gi, SET_PHONE_ALL = /(?<!\d)(\+?1[\s.-]?)?(\(\d{3}\)\s*|\d{3}[\s.\/-]?)\d{3}[\s.-]?\d{4}(?!\d)/g;  // 2.25.1 bug-check: (972)555-0123, 9725550123, 972-5550123 too
  function setScrub(v) { return typeof v === 'string' ? v.replace(/[^\s\/?&=]+%40[^\s\/?&=]+/gi, '(left out)').replace(SET_EMAIL_ALL, '(left out)').replace(SET_PHONE_ALL, '(left out)') : v; }
  function setScrubRow(r) { var o = {}; Object.keys(r || {}).forEach(function (k) { o[k] = setScrub(r[k]); }); return o; }
  // Re-check: a calendar link with someone's address or a private token in it is a key to that calendar: For someone else leaves it blank.
  function setScrubLink(r) { var o = setScrubRow(r); ['Calendar URL', 'Schedule URL'].forEach(function (k) { if (/private-|%40|@|\(left out\)/i.test(str(r[k]))) o[k] = ''; }); return o; }
  // Settings that change who gets an email: the check screen names them up front (bug-check).
  var SET_MAIL_KEYS = ['Hiring Student Email Domain', 'Weekly Email To', 'Hiring Calendar Invites To', 'Hiring Email Personal Too', 'Student Reminder Personal', 'Student Reminder Who', 'Weekly Email', 'Email Alerts', 'Pickup Email', 'Filmer Reminder', 'Filmer Reminder Personal', 'Shift Calendar', 'Shift Reminder'];  // 2.58.0: the AV teachers' email; Q-103: the filmer reminders
  // A blank row means something for these (blank = left out), so a missing row and a blank one differ.
  var SET_BLANK_MEANS = ['Hiring Apply Again Text'];
  var SET_YEAR_FIELDS = ['School Year', 'Season Start Year', 'First Day', 'Last Day'];
  // Tables keyed by a number (TD0004): the same thing in another workbook may have another number, so they match by these.
  var SET_IDENT = { 'Task Templates': ['Event Type', 'Task'], 'Hiring Contacts': ['Email'], 'To-do Tasks': ['Task'], 'Schedule Links': ['Event Type', 'School'], Contacts: ['Name', 'School', 'Event Type', 'Email', 'Sponsor'], Sponsors: ['Name'] };  // 2.46.0: a sponsor by its name  // bug-check: one person on two sports is two rows; a nameless one by email
  var SET_NOUN = { Roles: 'Role', 'Event Types': 'Event type', 'Crew Templates': 'Crew', 'Skill Rules': 'Skill rule', Venues: 'Venue', Campuses: 'Campus', 'Bell Schedule': 'Bell schedule',
    'Task Templates': 'Prep template', 'Hiring Criteria': 'Scorecard criterion', 'Hiring Contacts': 'Staff contact', Contacts: 'Contact', Sponsors: 'Sponsor', Schools: 'School', 'To-do Tasks': 'To-do task', 'Schedule Links': 'Calendar link', 'School Years': 'School year' };
  // R-164 part 1 (3691–3693, 3701): the themes you can switch on (Settings › General › This computer › Theme, Extras › Themes). Kept on this
  // computer only (App.ui.look, data-look on the page); never in the Sheet and never in a settings file, so not in LOCAL_KEYS (3693).
  var THEMES = [['standard', 'Standard'], ['onair', 'ON AIR']];
  // The pairs every theme must pass in light and dark (DESIGN.md › 3. Colour: 4.5:1 text, 3:1 a mark): [text role, background role, least ratio, what it is].
  var THEME_PAIRS = [['--ink', '--surface', 4.5, 'ink on a panel'], ['--ink', '--bg', 4.5, 'ink on the page'], ['--ink-2', '--surface', 4.5, 'second ink'],
    ['--muted', '--surface', 4.5, 'muted on a panel'], ['--muted', '--surface-2', 4.5, 'muted on a quiet band'], ['--accent-ink', '--accent', 4.5, 'the main button'],
    ['--accent-text', '--surface', 4.5, 'links'], ['--ink', '--accent-soft', 4.5, 'ink on the selected row'], ['--ok', '--ok-soft', 4.5, 'OK'],
    ['--warn', '--warn-soft', 4.5, 'Needs you'], ['--bad', '--bad-soft', 4.5, 'Error'], ['--header-ink', '--header', 4.5, 'masthead words'],
    ['--header-muted', '--header', 4.5, 'masthead muted'], ['--tally', '--surface', 3, 'the live red as a mark'], ['#ffffff', '--badge', 4.5, 'a count badge'], ['--sign-ink', '--badge', 4.5, 'the sign’s letters']];  // R-164 part 2: the lit sign
  /** WCAG contrast of two colours given as #rgb, #rrggbb or rgb(r, g, b); 0 when either can't be read. */
  function contrastRatio(a, b) {
    function rgb(c) {
      c = String(c || '').trim().toLowerCase(); var m;
      if ((m = /^#([0-9a-f]{3})$/.exec(c))) c = '#' + m[1].split('').map(function (x) { return x + x; }).join('');
      if ((m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(c))) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
      if ((m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(c))) return [+m[1], +m[2], +m[3]];
      return null;
    }
    function lum(v) { return v.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce(function (s, x, i) { return s + x * [0.2126, 0.7152, 0.0722][i]; }, 0); }
    var x = rgb(a), y = rgb(b); if (!x || !y) return 0;
    var l1 = lum(x), l2 = lum(y); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  }
  /** The pairs that fail, given a role → colour lookup (get('--ink') → '#F4ECE2'); [] when every pair passes (3701). */
  function themePairsFailing(get) {
    return THEME_PAIRS.map(function (p) {
      var fg = p[0].charAt(0) === '#' ? p[0] : get(p[0]), bg = get(p[1]), r = contrastRatio(fg, bg);
      return r >= p[2] ? null : { what: p[3], fg: p[0], bg: p[1], ratio: r, need: p[2] };
    }).filter(Boolean);
  }
  // This computer (722): the view settings a browser keeps. Scope keys belong to the Scheduler's or Independent's Events screens.
  // Never a key that can hold a student (the calendar file's Who, Independent's and Equipment's student pickers): decision 720.
  var LOCAL_KEYS = ['theme', 'hc', 'hcCrew', 'hcHire', 'hcInd', 'hcView', 'scView', 'hhView', 'icView', 'todoHide', 'showUnavailable', 'showAcked', 'showRemoved', 'poolSort', 'poolSchool',
    'availSchool', 'onlyMissing', 'onlyShort', 'peopleFilter', 'stuFilter', 'boardFilter', 'pSort', 'hSort', 'hrSort', 'hoursBy', 'iView', 'icsScope', 'icsBusy', 'hoursScope',
    'indShow', 'indAll', 'decideScope', 'schedView', 'availView', 'rView', 'hView', 'postView', 'noticeView', 'aiSound'];  // 2.26.0 (R-32): Cards or Table / List; 2.66.0 (R-91): the sound when Claude is done
  var LOCAL_SCOPE_KEYS = ['evView', 'calView', 'listCover', 'calCover', 'gCover', 'gProblems', 'gScope', 'gType'];
  var LOCAL_NAMES = { theme: 'Light or dark',  // R-164 part 1 bug-check: Theme is now Standard or ON AIR, never in a settings file
    hc: 'Home calendar', hcCrew: 'Crews › Overview calendar', hcHire: 'Hiring › Overview calendar', hcInd: 'Independent › Overview calendar',
    todoHide: 'To-do › Hide done', aiSound: 'Sound when Claude is done', icsScope: 'Calendar file', icsBusy: 'Calendar file' };
  /** Only the view settings this file may carry (the page's copy is filtered again here). */
  function localOnly(l) {
    if (!l || typeof l !== 'object') return null;
    var out = {};
    LOCAL_KEYS.forEach(function (k) { if (l[k] !== undefined) out[k] = JSON.parse(JSON.stringify(l[k])); });
    ['sched', 'ind'].forEach(function (w) { if (l[w] && typeof l[w] === 'object') { out[w] = {}; LOCAL_SCOPE_KEYS.forEach(function (k) { if (l[w][k] !== undefined) out[w][k] = JSON.parse(JSON.stringify(l[w][k])); }); } });
    return out;
  }

  /** 2.25.1 (your Change on 739, decision 755): a short tag for a workbook (a hash of its spreadsheet id, never the id itself),
   * written into each settings file, so a backup restored into the workbook it came from matches numbered rows by number. */
  function workbookTag(id) {
    id = str(id); if (!id) return '';
    var h = 5381; for (var i = 0; i < id.length; i++) h = ((h * 33) ^ id.charCodeAt(i)) >>> 0;
    var g = 52711; for (var j = id.length - 1; j >= 0; j--) g = ((g * 31) ^ id.charCodeAt(j)) >>> 0;
    return 'wb-' + h.toString(36) + g.toString(36);
  }
  function settingOwn(k) { k = str(k); return !k || keepSetting(k) || SET_OWN.indexOf(k) >= 0 || SET_OWN_RE.test(k); }
  /** 2.52.0 (his note, decisions 1532–1535): updates that install themselves. Settings › Updates Auto Install (Yes, the default, or No) and
   * Updates Keep (how many versions' zips stay in PiRaiders Updates; 3 by default, 0 = keep every one). */
  function autoUpdateOptions(S) {
    S = S || {}; var v = num(S['Updates Keep']), n = v === null || isNaN(v) ? 3 : Math.round(v);
    return { auto: !/^(no|off|false)$/i.test(str(S['Updates Auto Install'])), keep: n < 0 ? 3 : Math.min(n, 20) };
  }
  /* 2.96.0 (R-120 part 1, decisions 2462–2467): how long each stage of opening the app took, for Settings › General › Updates ›
   * Opening the app. The stages up to "page" are the wait before the app shows (the total); the sync and the update check run after.
   * 2.101.0 (R-120 part 2a, decisions 2555–2560): Draw page has four parts under it (a 4th item 'page'): Fill page, Hand over,
   * Download and read, First draw. With all four, they stand in for Draw page in the total and the slowest part (never both). */
  var OPEN_STAGES = [['code', 'Load code', 'Loading the code'], ['start', 'Start code', 'Starting the code'], ['layout', 'Check layout', 'Checking the Sheet layout'],
    ['sheet', 'Read Sheet', 'Reading the Sheet'], ['build', 'Build data', 'Building the page’s data'], ['updates', 'Update status', 'Reading the update status'],
    ['page', 'Draw page', 'Sending and drawing the page'],
    ['fill', 'Fill page', 'The server filling in the page', 'page'], ['hand', 'Hand over', 'Google handing the page to your browser', 'page'],
    ['read', 'Download and read', 'Your browser downloading and reading the page', 'page'],
    ['data', 'Wait for data', 'Waiting for your data after the code was read (the Opening screen)', 'page'], ['draw', 'First draw', 'Drawing the first screen', 'page'],
    ['shown', 'Opening screen', 'When the Opening screen showed (from the start)'],
    ['sync', 'Sync after', 'Syncing form answers (after the app shows)'], ['check', 'Update check after', 'Checking for updates (after the app shows)']];
  var OPEN_AFTER = ['sync', 'check'];  // run after the app shows: never in the total, never the slowest
  /* 5c part 1 (the Opening screen): Opening screen is a moment, not a stage (never in the total). With the Opening screen (a Wait for data
   * figure), the Sheet is read in a second call while the page's code is read, so Read Sheet, Build data and Update status are inside
   * Download and read + Wait for data: shown, never added again. Wait for data is the one optional part (older opens don't have it). */
  /* Q-041 (5c part 2, his Keep on Option A): where this open's app code came from: the copy kept on this computer, or sent by the server
   * (the first open after an update, or a copy that was missing or damaged). */
  var OPEN_CODE_FROM = { computer: 'this computer', sent: 'sent' };
  /** Q-041: the check value of the app's code kept on this computer (its length and an FNV-1a hash of its characters), so a damaged copy
   * is never run. tools/build.js writes it on the page's #prCode; src/opening.js has the same function (core isn't loaded yet there). */
  function codeSum(s) {
    s = String(s === undefined || s === null ? '' : s);
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return s.length + ':' + ('0000000' + h.toString(16)).slice(-8);
  }
  var OPEN_MOMENT = ['shown'], OPEN_INSIDE = ['sheet', 'build', 'updates'], OPEN_OPTIONAL = ['data'];
  /** The slowest part (bold, and "usually the slowest") is the slowest of the wait; the sync and the update check after it never are.
   * list: the opens kept on this computer, newest first ({ at: 'YYYY-MM-DDTHH:MM', src: 'cache'|'Drive'|'', ms: { stage: n } }).
   * → { stages, rows: [{ at, when, src, total, cells: [{ key, s, slow }] }], usual: { key, label, n, of } | null, text } */
  function openTimes(list, version) {
    var stages = OPEN_STAGES.map(function (s) { return { key: s[0], head: s[1], label: s[2], part: s[3] || '' }; });
    var secs = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? (Math.round(v / 100) / 10).toFixed(1) : ''; };
    var wins = {}, rows = (Array.isArray(list) ? list : []).filter(function (o) { return o && typeof o === 'object'; }).map(function (o) {
      var ms = o.ms && typeof o.ms === 'object' ? o.ms : {}, best = '', bestV = -1, tot = 0, any = false;
      var parts = stages.filter(function (s) { return s.part && OPEN_OPTIONAL.indexOf(s.key) < 0; }).every(function (s) { return secs(ms[s.key]) !== ''; });  // all four (Wait for data when there), or Draw page
      var screen = parts && secs(ms.data) !== '';  // 5c part 1: opened with the Opening screen
      var cells = stages.map(function (s) {
        var v = ms[s.key], s1 = secs(v), counts = OPEN_AFTER.indexOf(s.key) < 0 && OPEN_MOMENT.indexOf(s.key) < 0 && !(screen && OPEN_INSIDE.indexOf(s.key) >= 0) && (parts ? s.key !== 'page' : !s.part);
        if (s1 !== '' && counts) { tot += v; any = true; if (v > bestV) { bestV = v; best = s.key; } }  // the slowest part of the wait
        return { key: s.key, s: s1, slow: false, part: s.part, inside: screen && OPEN_INSIDE.indexOf(s.key) >= 0 };
      });
      cells.forEach(function (c) { c.slow = !!best && c.key === best && bestV > 0; });
      if (best && bestV > 0) wins[best] = (wins[best] || 0) + 1;
      var at = str(o.at);
      return { at: at, when: isDT(at) ? fmtDate(at.slice(0, 10)) + ' ' + fmtTime(at) : at, src: o.src === 'Drive' || o.src === 'cache' ? o.src : '', total: any ? secs(tot) : '', cells: cells, screen: screen, shown: secs(ms.shown), copy: secs(ms.copy),
        fillBy: o.fillBy === 'direct' || o.fillBy === 'template' ? o.fillBy : '',  // R-120 part 2c: how the server made the page
        code: o.code === 'computer' || o.code === 'sent' ? OPEN_CODE_FROM[o.code] : '' };  // Q-041 (5c part 2): the app's code kept on this computer, or sent
    });
    var last = rows[0], lastSlow = last && last.cells.filter(function (c) { return c.slow; })[0];
    var verdict = last && last.total ? 'Last open: ' + last.total + ' seconds until the app showed' + (lastSlow ? '; the slowest part: ' + stages.filter(function (s) { return s.key === lastSlow.key; })[0].label + ' (' + lastSlow.s + ')' : '') + '.' + (last.shown ? ' The Opening screen showed after ' + last.shown + ' seconds.' : '') + (last.copy ? ' Your data from the last visit showed after ' + last.copy + ' seconds.' : '') + (last.code ? ' App code from: ' + last.code + '.' : '') : '';
    var usual = null;
    stages.forEach(function (s) { var n = wins[s.key] || 0; if (n && (!usual || n > usual.n)) usual = { key: s.key, label: s.label, n: n, of: rows.length }; });
    // 2.101.0 (R-120 part 2a, 5-second fix, decision 2561): the newest open's Draw page in its four parts, in one line above the table
    var parts = null, pc = last ? last.cells.filter(function (c) { return c.part && !(OPEN_OPTIONAL.indexOf(c.key) >= 0 && c.s === ''); }) : [];
    if (pc.length && pc.every(function (c) { return c.s !== ''; })) parts = { page: last.cells.filter(function (c) { return c.key === 'page'; })[0].s,
      cells: pc.map(function (c) { return { key: c.key, head: stages.filter(function (s) { return s.key === c.key; })[0].head, s: c.s, slow: c.slow, note: c.key === 'fill' ? last.fillBy : '' }; }) };
    var text = ['PiRaiders ' + str(version) + ': opening the app, in seconds (newest first)', ['When', 'Total'].concat(stages.map(function (s) { return s.head; }), ['Code from', 'Fill page by', 'App code from']).join('\t')]
      .concat(rows.map(function (r) { return [r.when, r.total].concat(r.cells.map(function (c) { return c.s; }), [r.src, r.fillBy, r.code]).join('\t'); }));
    var kept = rows.filter(function (r) { return r.copy; });
    if (kept.length) text.push('From the copy kept in this browser: ' + kept.map(function (r) { return r.when + ' ' + r.copy; }).join(', '));
    if (usual) text.push('Usually the slowest: ' + usual.label + ' (' + usual.n + ' of ' + usual.of + ')');
    return { stages: stages, rows: rows, usual: usual, verdict: verdict, parts: parts, text: text.join('\n') };
  }
  /** Which zips to move to Drive's Trash so only the newest `keep` versions stay (1534). releases: Check for updates' list ({ id, version,
   * active, previous }). Never the installed one or the one Roll back goes to; never a zip whose version can't be read. → [ids] */
  function updateKeepPlan(releases, keep, activeId, previousId) {
    if (!(keep > 0)) return [];
    // 2.61.1 (bug-check, upgrade ladder): the installed zip and Roll back's zip are kept by their Drive id too (a renamed zip lost its mark)
    releases = (releases || []).map(function (r) { return (activeId && r.id === activeId) || (previousId && r.id === previousId) ? Object.assign({}, r, { active: r.active || r.id === activeId, previous: r.previous || r.id === previousId }) : r; });
    var vs = []; (releases || []).forEach(function (r) { if (r.version && !(r.problems && r.problems.length) && vs.indexOf(r.version) < 0) vs.push(r.version); });  // bug-check: a zip that can't install keeps no slot
    vs.sort(function (a, b) { return versionCmp(b, a); });
    var kept = vs.slice(0, keep), oldest = kept[kept.length - 1];
    return (releases || []).filter(function (r) {
      if (!r.version || kept.indexOf(r.version) >= 0 || r.active || r.previous) return false;
      return !(r.problems && r.problems.length) || (oldest && versionCmp(r.version, oldest) < 0);  // a newer zip with a problem stays (you may fix the starter)
    }).map(function (r) { return r.id; });
  }
  /** Which part of the settings file a Settings row belongs to; '' = this workbook's own (721). */
  function settingPart(k) {
    k = str(k);
    if (settingOwn(k)) return '';
    if (/^Layout: /.test(k)) return 'layouts';
    if (/^Message Text: /.test(k)) return 'messages';
    if (k === 'Hiring Days Off' || k === 'District Calendar URL') return 'calendar';  // 2.50.0 (R-70)
    if (k === 'Hiring Overview Every Card') return 'prefs';
    if (/^Hiring /.test(k) || k === 'ParentSquare Join URL') return 'hiring';
    if (/^(Independent |Equipment |Footage |School Day Note|Pickup Email)/.test(k)) return 'ind';  // 2.58.0 (R-82): the AV teachers' email
    if (/^(Weekly Email|Shift (Calendar|Reminder)|Email Alert|Student Reminder|To-do |Field Trip |Camera Rotation|Shadow Weight|Count Unrecorded|Senior Fast Track|Calendar Check|Import Names|Sign-up Backups|Auto-fill |Daily Hours Cap|Monthly Hours Target)/.test(k)) return 'sched';  // 2.49.1: Auto-fill lives in Settings › Crews since 2.48.0
    return 'prefs';
  }
  /** The part a setup-table row belongs to. ind = the event types run as Independent (its sports). */
  function setRowPart(table, row, ind) {
    if (table === 'Lists') return 'prefs';
    if (table === 'School Years') return 'calendar';
    if (table === 'Hiring Criteria' || table === 'Hiring Contacts') return 'hiring';
    if (table === 'Schedule Links') return 'ind';
    if (table === 'Event Types') return ind[str(row['Event Type'])] === undefined ? (str(row['Staffing Mode']) === 'Independent' ? 'ind' : 'sched') : ind[str(row['Event Type'])] ? 'ind' : 'sched';
    if (table === 'Crew Templates' || table === 'Task Templates') return ind[str(row['Event Type'])] ? 'ind' : 'sched';
    return 'sched';
  }
  function setRowName(table, r) {
    switch (table) {
      case 'Roles': return str(r['Role Name']) || str(r['Role Key']);
      case 'Event Types': return str(r['Event Type']);
      case 'Crew Templates': return str(r['Event Type']) + ' · ' + str(r['Role Key']);
      case 'Skill Rules': return str(r['Role Group']);
      case 'Venues': return str(r.Venue);
      case 'Schools': return str(r.School) + (str(r.Shorthand) ? ' (' + str(r.Shorthand) + ')' : '');  // 2.110.0
      case 'Campuses': return str(r.School);
      case 'Bell Schedule': return str(r.School) + ' period ' + str(r.Period);
      case 'Task Templates': return str(r['Event Type']) + ': ' + str(r.Task);
      case 'Hiring Criteria': return str(r.Criterion);
      case 'Hiring Contacts': return str(r.Name) || str(r.Email);
      case 'Contacts': return [str(r.Name) || str(r.Email), str(r.Title) || (str(r.Sponsor) ? str(r.Sponsor) : '')].filter(Boolean).join(', ');
      case 'Sponsors': return str(r.Name) + (str(r.Kind) === 'Organization' ? ' (organization)' : '');
      case 'To-do Tasks': return str(r.Task);
      case 'Schedule Links': return [str(r.School), str(r['Event Type']) || 'All sports'].filter(Boolean).join(' ');
      case 'School Years': return str(r['School Year']);
    }
    return rowKey(table, r);
  }
  function setShort(v) { var t = canon(v); if (!t) return '(blank)'; t = t.replace(/\s+/g, ' '); return t.length > 40 ? t.slice(0, 38) + '…' : t; }
  function cloneRows(rows) { return JSON.parse(JSON.stringify(rows || [])); }

  /** The settings file for db (718–723). o: { now, app, schema, from, local, forOther }. Plain JSON, no student rows. */
  function settingsExport(db, o) {
    o = o || {};
    var mine = !!o.forOther, leave = mine || !!o.leaveMine;  // leaveMine: a workbook link brings settings, never that workbook's owner's details (bug-check)
    var file = { kind: SETTINGS_FILE_KIND, format: SETTINGS_FILE_FORMAT, app: str(o.app) || VERSION, schema: str(o.schema) || settingsMap(db)['Schema Version'] || '', made: str(o.now), from: str(o.from),
      forOther: mine, mineLeftOut: leave, workbook: o.workbook ? workbookTag(o.workbook) : '', settings: [], tables: {}, local: localOnly(o.local) };
    (db.Settings || []).forEach(function (r) {
      var k = str(r.Setting); if (!settingPart(k)) return;
      if (leave && SET_MINE.indexOf(k) >= 0) return;
      if (mine && SET_EMAILISH.test(str(r.Value))) return;
      file.settings.push({ Setting: k, Value: r.Value === undefined || r.Value === null ? '' : mine ? setScrub(r.Value) : r.Value, Notes: mine ? setScrub(str(r.Notes)) : str(r.Notes) });
    });
    SETUP_TABLES.forEach(function (t) { file.tables[t] = mine && (t === 'Hiring Contacts' || t === 'Contacts' || t === 'Sponsors') ? [] : mine ? (db[t] || []).map(t === 'Schedule Links' ? setScrubLink : setScrubRow) : cloneRows(db[t]); });
    file.tables['School Years'] = (db['School Years'] || []).map(function (y) { var o2 = {}; SET_YEAR_FIELDS.forEach(function (f) { o2[f] = y[f] === undefined ? '' : y[f]; }); return o2; });
    return file;
  }
  /** '' when file can be imported by this app (version), else the reason (731). */
  function settingsFileCheck(file, version) {
    if (!file || typeof file !== 'object' || file.kind !== SETTINGS_FILE_KIND || !file.tables || typeof file.tables !== 'object' || !Array.isArray(file.settings)) return 'That isn’t a PiRaiders settings file.';
    if (versionCmp(file.app, version || VERSION) > 0 || (Number(file.format) || 1) > SETTINGS_FILE_FORMAT) return 'Made by PiRaiders ' + str(file.app) + '. Install ' + str(file.app) + ' or newer first, then import it.';
    return '';
  }
  /** An older file in today's layout (731): renamed columns (renames = {table: {old: new}}, from schema.json's "was") and old words (upgradeDb). */
  function settingsUpgrade(file, renames) {
    var f = JSON.parse(JSON.stringify(file)), t = f.tables;
    Object.keys(renames || {}).forEach(function (table) {
      var m = renames[table]; (t[table] || []).forEach(function (r) { Object.keys(m).forEach(function (old) { if (old in r && !(m[old] in r)) { r[m[old]] = r[old]; } delete r[old]; }); });
    });
    var dbish = { Settings: f.settings, 'Skill Rules': t['Skill Rules'] || [], 'Event Types': t['Event Types'] || [], Roles: t.Roles || [] };  // 2.43.0 bug-check: Roles too (1279)
    upgradeDb(dbish, f.schema || '', { file: true });  // bug-check: no schema = don't redo the 2.12.0 Has Opponent step
    f.settings = dbish.Settings; if (t['Skill Rules']) t['Skill Rules'] = dbish['Skill Rules']; if (t['Event Types']) t['Event Types'] = dbish['Event Types']; if (t.Roles) t.Roles = dbish.Roles;
    // Q-093 bug-check: a file from before 2.244.0 (or with no layout) says Board only: its type and every row naming it (crew and task
    // templates, contacts, sponsors…) come in as Unstaffed, so it never adds a second unstaffed type beside yours.
    if (!f.schema || versionCmp(f.schema, '2.244.0') < 0) unstaffedRename(t);
    return f;
  }
  function setIdent(table, r) { var f = SET_IDENT[table]; if (!f) return ''; var v = f.map(function (c) { return norm(r[c]); }); return v.join('|') === f.map(function () { return ''; }).join('|') ? '' : v.join('|'); }
  function setDiffer(a, b) { return canon(a) !== canon(b); }
  function setLocalLabel(k) { return LOCAL_NAMES[k] || (LOCAL_SCOPE_KEYS.indexOf(k) >= 0 ? 'Events view' : 'Filters and sorts'); }
  /** What importing file into db would change, part by part (728, 729). o: { inUse: {types: [], roles: []}, local: this browser's view settings, extraKeys: {table: [keys]} }.
   * Returns { parts: [{ id, name, items: [{ id, kind: add|change|remove, label, table, key, before, after, blocked }], add, change, remove }], from, made, app, forOther }. */
  function settingsPlan(db, file, o) {
    o = o || {};
    // 2.32.0 bug-check: a hand-edited file with empty or odd entries reads as if they weren't there (never a raw error).
    var rowsOnly = function (l) { return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); }) : []; };
    file = Object.assign({}, file || {}); file.settings = rowsOnly(file.settings);
    // 2.45.0 (R-62, 1323): a file from before the sliders (Auto-fill Options, no Auto-fill Weights) brings its unticked boxes as sliders at 0%;
    // the other sliders keep this workbook's. Read before the merge below drops those boxes (bug-check).
    var fileHas = function (k) { return file.settings.some(function (r) { return str(r.Setting) === k; }); };
    if (fileHas(AUTO_KEY) && !fileHas(WEIGHT_KEY)) {
      var fm = {}; file.settings.forEach(function (r) { fm[str(r.Setting)] = r.Value; });
      var zeros = weightsOf(fm), cur = weightsOf(settingsMap(db)), w2 = Object.assign({}, cur), any = false;
      WEIGHT_IDS.forEach(function (k) { if (zeros[k] === 0 && cur[k] !== 0) { w2[k] = 0; any = true; } });
      if (any) file.settings = file.settings.concat([{ Setting: WEIGHT_KEY, Value: weightsValue(w2), Notes: '' }]);
    }
    // 2.42.0 bug-check (decision 1261): Auto-fill switches an older file doesn't have keep this workbook's choice (not back to on).
    var curAuto = autoOptionsSaved(settingsMap(db)), curRaw = str(settingsMap(db)[AUTO_KEY]), curNorm = curAuto ? autoOptionsValue(curAuto) : '';
    if (curAuto) file.settings = file.settings.map(function (r) {
      if (str(r.Setting) !== AUTO_KEY) return r;
      var fo = null; try { fo = JSON.parse(str(r.Value)); } catch (e) { fo = null; }
      if (!fo || typeof fo !== 'object' || Array.isArray(fo)) return r;
      AUTO_SHOWN.forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(fo, k)) fo[k] = curAuto[k]; });
      // 2.44.0 bug-check: compared as the switches they mean, so keys a version dropped (ratedOnly, crewMix…) aren't a change
      var norm = autoOptionsValue(autoOptionsSaved((function () { var m = {}; m[AUTO_KEY] = JSON.stringify(fo); return m; })()));
      return Object.assign({}, r, { Value: norm === curNorm ? curRaw : norm });
    });
    if (file.tables && typeof file.tables === 'object') { var t0 = {}; Object.keys(file.tables).forEach(function (k) { t0[k] = rowsOnly(file.tables[k]); }); file.tables = t0; }
    var parts = {}, out = [];
    SET_PARTS.forEach(function (p) { parts[p[0]] = { id: p[0], name: p[1], items: [] }; out.push(parts[p[0]]); });
    var push = function (part, it) { if (parts[part]) { it.part = part; parts[part].items.push(it); } };
    var ft = file.tables || {}, inUse = o.inUse || {}, usedTypes = {}, usedRoles = {};
    // 755: a file from this same workbook (its own backup) matches numbered rows by number; another workbook's by what they are.
    var sameBook = !!(str(file.workbook) && str(o.here) && str(file.workbook) === str(o.here));
    (inUse.types || []).forEach(function (x) { usedTypes[str(x)] = 1; }); (inUse.roles || []).forEach(function (x) { usedRoles[str(x)] = 1; });
    (db.Events || []).forEach(function (e) { usedTypes[str(e['Event Type'])] = 1; });
    (db.Assignments || []).concat(db['Work Log'] || []).forEach(function (a) { usedRoles[str(a['Role Key'])] = 1; });
    (db['Crew Templates'] || []).forEach(function (c) { if (bool(c.Included) || str(c.Included) === '') usedRoles[str(c['Role Key'])] = 1; });
    // One part per event type (bug-check): the file's staffing mode when the file has the type, else this workbook's; its crews, prep templates and itself go together.
    var ind = {}, inFile = {};
    (ft['Event Types'] || []).forEach(function (t) { var n = str(t['Event Type']); inFile[n] = 1; ind[n] = str(t['Staffing Mode']) === 'Independent'; });
    (db['Event Types'] || []).forEach(function (t) { var n = str(t['Event Type']); if (!inFile[n]) ind[n] = str(t['Staffing Mode']) === 'Independent'; });
    // Settings
    var mine = {}; (db.Settings || []).forEach(function (r) { mine[str(r.Setting)] = r; });
    var seen = {};
    (file.settings || []).forEach(function (r) {
      var k = str(r.Setting), part = settingPart(k); if (!part || seen[k]) return; seen[k] = 1;
      var cur = mine[k], blankMeans = SET_BLANK_MEANS.indexOf(k) >= 0;
      if (!cur && !blankMeans && !str(r.Value)) return;  // a blank row is the default, like no row
      var after = { Setting: k, Value: r.Value === undefined || r.Value === null ? '' : r.Value, Notes: cur ? str(cur.Notes) || str(r.Notes) : str(r.Notes) };
      var lbl = /^Layout: /.test(k) ? k.replace(/^Layout: /, '').replace(/^Scheduler /, 'Crews ') + ' layout' : /^Message Text: /.test(k) ? 'Message wording: ' + msgLabel(k) : k;
      var long = /^(Layout|Message Text): /.test(k) || /^[\[{]/.test(str(r.Value));
      // No row here = the default: setting it is a change, not something new.
      if (!cur) push(part, { id: 'Settings|' + k, kind: 'change', table: 'Settings', key: k, before: null, after: after, label: lbl + (long ? ': changed' : ': (default) → ' + setShort(r.Value)) });
      else if (setDiffer(cur.Value, r.Value)) push(part, { id: 'Settings|' + k, kind: 'change', table: 'Settings', key: k, before: cur, after: Object.assign({}, cur, { Value: after.Value }), label: lbl + (long ? ': changed' : ': ' + setShort(cur.Value) + ' → ' + setShort(r.Value)) });
    });
    (db.Settings || []).forEach(function (r) {
      var k = str(r.Setting), part = settingPart(k); if (!part || seen[k]) return;
      if (!str(r.Value) && SET_BLANK_MEANS.indexOf(k) < 0) return;  // blank already = the default
      if ((file.forOther || file.mineLeftOut) && SET_MINE.indexOf(k) >= 0) return;  // left out on purpose, not missing
      if (file.forOther && SET_EMAILISH.test(str(r.Value))) return;
      var lbl = /^Layout: /.test(k) ? k.replace(/^Layout: /, '').replace(/^Scheduler /, 'Crews ') + ' layout' : /^Message Text: /.test(k) ? 'Message wording: ' + msgLabel(k) : k;
      push(part, { id: 'Settings|' + k, kind: 'remove', table: 'Settings', key: k, before: r, after: null, label: lbl + ' (back to the default)' });
    });
    var typesOut = Array.isArray(ft['Event Types']) && ft['Event Types'].length;  // the file's types replace yours: a type it lacks is offered for removal
    var keptType = function (n) { return !!(typesOut && n && usedTypes[n] && !inFile[n] && (db['Event Types'] || []).some(function (t) { return str(t['Event Type']) === n; })); };
    var sponsorUse = function (r) {
      var key = str(r['Sponsor Key']), nm = norm(r.Name);
      var ads = !!key && (db['Event Files'] || []).some(function (f) { return str(f['Sponsor Key']) === key; });
      var cs = !!nm && (db.Contacts || []).some(function (c) { return norm(c.Sponsor) === nm; });
      return ads && cs ? 'it has ads and contacts' : ads ? 'it has ads' : cs ? 'it has contacts' : '';
    };
    // Setup tables
    SETUP_TABLES.forEach(function (table) {
      if (table === 'Lists' || !Array.isArray(ft[table])) return;
      var rows = db[table] || [], byKey = {}, byIdent = {}, matched = {}, taken = {}, extra = (o.extraKeys || {})[table] || [], assigned = [];
      rows.forEach(function (r) { var k = rowKey(table, r); byKey[k] = r; taken[k] = 1; var id = setIdent(table, r); if (id && !byIdent[id]) byIdent[id] = r; });
      extra.forEach(function (k) { taken[str(k)] = 1; });
      var keyCols = KEYS[table] || [], ident = !!SET_IDENT[table], prefix = PREFIX[table], addedKey = {}, addedIdent = {};
      ft[table].forEach(function (fr0) {
        if (!fr0 || typeof fr0 !== 'object') return;
        if (table === 'Contacts' && contactIsStudent(fr0, settingsMap(db), contactKnownPeople(db))) return;  // verification round: a student is never a contact
        var fr = fr0;
        // A numbered row with no number gets one below; any other row needs every part of its key (bug-check: "Football|" is not a crew).
        if (prefix && ident && !str(fr[prefix[0]]) && setIdent(table, fr)) { fr = Object.assign({}, fr0); fr[prefix[0]] = '~new'; }
        if (keyCols.some(function (kc) { return !str(fr[kc]); })) return;
        var k = rowKey(table, fr);
        var fid = setIdent(table, fr);
        if (addedKey[k] || (fid && addedIdent[fid])) return;  // the same row twice in the file: the first counts
        var cur = byKey[k], id = setIdent(table, fr);
        if (ident && cur && id && !sameBook && setIdent(table, cur) !== id) cur = null;  // same number, another thing (from another workbook)
        if (!cur && ident && id) cur = byIdent[id] || null;
        if (cur && matched[rowKey(table, cur)]) return;  // two file rows for one row here: the first wins
        if (cur) { addedKey[k] = 1; if (fid) addedIdent[fid] = 1; }
        var part = setRowPart(table, cur || fr, ind), name = setRowName(table, fr), noun = table === 'Event Types' && part === 'ind' ? 'Sport' : SET_NOUN[table] || table;
        if (cur) {
          var ck = rowKey(table, cur); matched[ck] = 1;
          var fields = Object.keys(fr).filter(function (f) { return f !== 'Updated At' && f !== 'Created At' && (!prefix || f !== prefix[0]) && keyCols.indexOf(f) < 0 && setDiffer(cur[f], fr[f]); });
          if (!fields.length) return;
          var after = Object.assign({}, cur); fields.forEach(function (f) { after[f] = fr[f]; });
          push(part, { id: table + '|' + ck, kind: 'change', table: table, key: ck, before: cur, after: after, label: noun + ' ' + name + ': ' + fields.map(function (f) { return f + ' ' + setShort(cur[f]) + ' → ' + setShort(fr[f]); }).join('; ') });
          return;
        }
        var row = JSON.parse(JSON.stringify(fr));
        if (prefix && (taken[k] || !new RegExp('^' + prefix[1] + '\\d+$').test(k))) { row[prefix[0]] = nextKey(table, rows.concat(assigned), Object.keys(taken)); }
        var nk = rowKey(table, row); taken[nk] = 1; assigned.push(row); addedKey[k] = 1; if (fid) addedIdent[fid] = 1;
        push(part, { id: table + '|' + nk, kind: 'add', table: table, key: nk, before: null, after: row, label: noun + ' ' + name + ': added' });
      });
      if (!ft[table].length || (file.forOther && (table === 'Hiring Contacts' || table === 'Contacts' || table === 'Sponsors'))) return;  // an empty table in the file isn't a reason to remove yours
      rows.forEach(function (r) {
        var k = rowKey(table, r); if (matched[k]) return;
        var part = setRowPart(table, r, ind), noun = table === 'Event Types' && part === 'ind' ? 'Sport' : SET_NOUN[table] || table, name = setRowName(table, r);
        var blocked = table === 'Event Types' && usedTypes[str(r['Event Type'])] ? 'events use it' : table === 'Roles' && usedRoles[str(r['Role Key'])] ? 'crews use it' : '';
        // 2.101.2 (B-02): a type that stays (events use it) keeps its crew and prep templates; a sponsor with ads or contacts stays (as Setup › Sponsors, 1358)
        if ((table === 'Crew Templates' || table === 'Task Templates') && keptType(str(r['Event Type']))) blocked = 'its event type stays (events use it)';
        if (table === 'Sponsors') blocked = sponsorUse(r);
        push(part, { id: table + '|' + k, kind: 'remove', table: table, key: k, before: r, after: null, label: noun + ' ' + name, blocked: blocked });
      });
    });
    // The dropdown lists: one value at a time (add, or remove when ticked).
    if (Array.isArray(ft.Lists) && ft.Lists.length) {
      var cols = {}; (ft.Lists || []).concat(db.Lists || []).forEach(function (r) { Object.keys(r || {}).forEach(function (c) { if (c !== '#') cols[c] = 1; }); });
      var usedSchools = {}; (db.Students || []).forEach(function (s) { usedSchools[str(s.School)] = 1; }); (db.Events || []).forEach(function (e) { usedSchools[str(e['Home School'])] = 1; });
      Object.keys(cols).forEach(function (c) {
        var have = listCol(db.Lists, c), want = listCol(ft.Lists, c);
        want.forEach(function (v) { if (have.indexOf(v) < 0) push('prefs', { id: 'Lists|' + c + '|' + v, kind: 'add', table: 'Lists', col: c, value: v, label: c + ' list: ' + v + ' added' }); });
        if (!want.length) return;
        have.forEach(function (v) { if (want.indexOf(v) < 0) push('prefs', { id: 'Lists|' + c + '|' + v, kind: 'remove', table: 'Lists', col: c, value: v, label: c + ' list: ' + v, blocked: c === 'Schools' && usedSchools[v] ? 'students or events use it' : '' }); });
      });
    }
    // School years: first and last day, for years this workbook has (never adds or removes a year).
    var years = {}; (db['School Years'] || []).forEach(function (y) { years[str(y['School Year'])] = y; });
    (ft['School Years'] || []).forEach(function (y) {
      var cur = years[str(y['School Year'])]; if (!cur) return;
      var fields = SET_YEAR_FIELDS.slice(1).filter(function (f) { return f in y && str(y[f]) && setDiffer(cur[f], y[f]); });
      if (!fields.length) return;
      var after = Object.assign({}, cur); fields.forEach(function (f) { after[f] = y[f]; });
      push('calendar', { id: 'School Years|' + str(y['School Year']), kind: 'change', table: 'School Years', key: str(y['School Year']), before: cur, after: after,
        label: 'School year ' + str(y['School Year']) + ': ' + fields.map(function (f) { return f + ' ' + setShort(cur[f]) + ' → ' + setShort(y[f]); }).join('; ') });
    });
    // This computer (722): whatever differs from this browser.
    if (file.local && typeof file.local === 'object') {
      var cur = o.local || {}, done = {};
      Object.keys(file.local).forEach(function (k) {
        if (LOCAL_KEYS.indexOf(k) < 0 && k !== 'sched' && k !== 'ind') return;
        if (k === 'sched' || k === 'ind') {
          Object.keys(file.local[k] || {}).forEach(function (s) { if (LOCAL_SCOPE_KEYS.indexOf(s) >= 0 && setDiffer(JSON.stringify((cur[k] || {})[s] === undefined ? null : (cur[k] || {})[s]), JSON.stringify(file.local[k][s]))) done[(k === 'ind' ? 'Independent › ' : 'Crews › ') + 'Events view'] = 1; });
          return;
        }
        if (setDiffer(JSON.stringify(cur[k] === undefined ? null : cur[k]), JSON.stringify(file.local[k]))) done[k === 'theme' ? 'Light or dark: ' + str(file.local[k]) : setLocalLabel(k)] = 1;
      });
      Object.keys(done).forEach(function (l) { push('local', { id: 'local|' + l, kind: 'change', table: '', key: '', label: l }); });
    }
    out.forEach(function (p) { ['add', 'change', 'remove'].forEach(function (kd) { p[kd] = p.items.filter(function (i) { return i.kind === kd; }).length; }); });
    return { parts: out, from: str(file.from), made: str(file.made), app: str(file.app), forOther: !!file.forOther, sameBook: sameBook, otherBook: !!(str(file.workbook) && str(o.here) && !sameBook) };
  }
  function listCol(rows, c) {
    var out = []; (rows || []).slice().sort(function (a, b) { return (num(a['#']) || 0) - (num(b['#']) || 0); }).forEach(function (r) { var v = str(r[c]); if (v && out.indexOf(v) < 0) out.push(v); });
    return out;
  }
  /** One line per part for the check screen and Copy setup: "3 changed, 1 added". */
  function settingsPartText(p, removing) {
    var r = removing === undefined ? 0 : removing;
    var t = [p.change ? p.change + ' changed' : '', p.add ? p.add + ' added' : '', r ? r + ' removed' : ''].filter(Boolean).join(', ');
    return t || (p.remove ? 'nothing new' : 'nothing new');
  }
  /** The row changes for the parts you picked (picks.parts {id: true}) and the removals you ticked (picks.remove {item id: true}).
   * Returns { ops: [{ table, key, before, after }] (after null = delete), parts: [ids with changes], local: bool }. Blocked removals never apply. */
  function settingsApply(db, plan, picks) {
    picks = picks || {};
    var on = picks.parts || {}, rm = picks.remove || {}, ops = [], lists = null, partsUsed = {}, local = false;
    plan.parts.forEach(function (p) {
      if (!on[p.id]) return;
      p.items.forEach(function (it) {
        if (it.kind === 'remove' && (!rm[it.id] || it.blocked)) return;
        if (p.id === 'local') { local = true; partsUsed.local = 1; return; }
        partsUsed[p.id] = 1;
        if (it.table === 'Lists') { lists = lists || []; lists.push(it); return; }
        ops.push({ table: it.table, key: it.key, before: it.before || null, after: it.after || null });
      });
    });
    if (lists) {
      var cols = {}; (db.Lists || []).forEach(function (r) { Object.keys(r).forEach(function (c) { if (c !== '#') cols[c] = 1; }); }); lists.forEach(function (it) { cols[it.col] = 1; });
      var vals = {}, n = 0;
      Object.keys(cols).forEach(function (c) {
        var v = listCol(db.Lists, c).filter(function (x) { return !lists.some(function (it) { return it.kind === 'remove' && it.col === c && it.value === x; }); });
        lists.forEach(function (it) { if (it.kind === 'add' && it.col === c && v.indexOf(it.value) < 0) v.push(it.value); });
        vals[c] = v; n = Math.max(n, v.length);
      });
      var old = {}; (db.Lists || []).forEach(function (r) { old[str(r['#'])] = r; });
      for (var i = 0; i < n; i++) {
        var row = { '#': i + 1 }; Object.keys(cols).forEach(function (c) { row[c] = vals[c][i] || ''; });
        var prev = old[String(i + 1)] || null; delete old[String(i + 1)];
        if (!prev || !sameRow(prev, row)) ops.push({ table: 'Lists', key: String(i + 1), before: prev, after: prev ? Object.assign({}, prev, row) : row });
      }
      Object.keys(old).forEach(function (k) { ops.push({ table: 'Lists', key: k, before: old[k], after: null }); });
    }
    return { ops: ops, parts: Object.keys(partsUsed), local: local };
  }
  /** Copy your setup from another PiRaiders workbook (src) into db (727): the same plan as Import, every part but This computer,
   * nothing removed, each workbook's own links kept (721). Students, events, crews, attendance, skills and forms are never touched.
   * Returns { db, tables, lines }. */
  function copySetup(db, src) {
    var out = {}; Object.keys(db).forEach(function (t) { out[t] = db[t]; });
    var file = settingsUpgrade(settingsExport(src, { leaveMine: true }), null);  // bug-check: never that workbook's owner's details
    var plan = settingsPlan(db, file, {}), picks = { parts: {} };
    plan.parts.forEach(function (p) { if (p.id !== 'local') picks.parts[p.id] = true; });
    var res = settingsApply(db, plan, picks), tables = [], lines = [];
    res.ops.forEach(function (op) {
      var rows = out[op.table] = (out[op.table] === db[op.table] ? (db[op.table] || []).slice() : out[op.table] || []);
      var i = -1; for (var j = 0; j < rows.length; j++) if (rowKey(op.table, rows[j]) === op.key) { i = j; break; }
      if (op.after) { if (i >= 0) rows[i] = op.after; else rows.push(op.after); } else if (i >= 0) rows.splice(i, 1);
      if (tables.indexOf(op.table) < 0) tables.push(op.table);
    });
    plan.parts.forEach(function (p) { if (p.id !== 'local' && (p.add || p.change)) lines.push(p.name + ': ' + settingsPartText(p)); });
    if (tables.indexOf('Settings') >= 0) lines.push('The active school year stays ' + (settingsMap(db)['Active School Year'] || '—') + '.');
    return { db: out, tables: tables, lines: lines };
  }
  /** The file's name: "PiRaiders settings 2026-10-27 0815" (+ " backup before import", " for someone else"). */
  function settingsFileName(S, now, note) {
    var n = str(now).replace('T', ' ').slice(0, 16).replace(/:/, ''), prog = str((S || {})['Program Name']) || 'PiRaiders';
    return (prog + ' settings ' + n + (note ? ' ' + note : '')).replace(/[\\\/:*?"<>|]/g, '-') + '.json';
  }
