/* 2.115.0 (R-129 part 2, 2805): Settings › Crews › Auto-fill › Hide cancelled events on the Schedule. */
/* 2.99.0 (R-130 part 2, 2531, 2535): Event prep checklist › Show on Today from (showFromSel) and a swipe line on a phone. */
/* 2.81.0: year-end texts for Date to be set (1996); no Owner role on the prep checklist (1998). */
/* 2.76.0 (R-95, 1994): the district calendar's check screen offers last year's copies the district's date, and flags a copy on a holiday. */
/* 2.75.0 (R-95): the year-end checklist: board only events on the Calendar step, Same date, kits still out on the Check step, what the rollover copies and moves on Start, How it works rewritten; Event types › Rolls over offers Yes, same date. */
/* 2.73.0 (R-92, 1948): Crews › Setup › Events › Run of show (view-ros.js). */
/* 2.67.0 (R-88): Event types’ Staffing has Board only; Your to-do has Load the board (school days before). */
/* 2.66.0 (R-91): This computer lists the sound when Claude is done. */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* 2.56.0 (R-78 part 2): Setup's To-do lists the new items; three day boxes (open seats, no sign-up, script). */
/* 2.53.0 (R-79): Setup › Skills lists every rule and marks an assistant seat's row; the year-end review has the board's positions.
 * 2.52.0 (1525, 1532–1534): no Monthly cap column; Updates › Install new versions by themselves, Zips to keep. */
/* Setup tab: crews, event rules, roles, roster and skills, prep templates, school year and rollover,
 * 2.50.0 (R-70, 1449–1458): the district calendar in Home › Settings › School calendar (district, districtModal, Act.districtUrl / districtCheck / districtAdd).
 * 2.48.0 (R-44, 1389–1397): Scheduler › Setup in six headings (groups); Preferences is split into parts (prefParts): Program, This computer and
 *   Home and Overviews go to Home › Settings (view-homeset.js), Messages, Auto-fill (with the daily cap, the monthly target and backups wanted)
 *   and BoxCast are their own sections, Hours goes to Hours › Setup. Scheduled emails splits: the weekly email to Home, the reminder stays.
 *   Forms lists this workspace's forms only; Find a setting also reads Home › Settings and Hours › Setup.
 * 2.46.0 (R-56): Setup › Sponsors (view-sponsors.js), after Contacts; Setup › To-do › Sponsor ads: days before the game.
 * 2.45.0 (R-62, 1315, 1318): Preferences › Auto-fill has the sliders (prefWeight) and the five boxes that stay.
 * 2.43.0 (R-30 Part 2, 1281): Preferences › Auto-fill has the four Part 2 switches and Shadows for juniors and year 1 seniors.
 * 2.42.0 (R-30): Preferences › Auto-fill has the five new switches; the Monthly hours target's hint says it steers now.
 * 2.40.0 (R-52): Setup › Contacts; Event types › Rolls over; the rollover's copy step lists events (roPick, roEvent).
 * 2.38.0 (R-51): Preferences › Program › School colours (was ParentSquare post colours) and Colour events by school.
 * 2.37.0 (R-47): the rollover screen says who keeps Training done; stuDrive is gone.
 * 2.30.0 (R-36): Setup › Students has a Merge or delete… button on each row and a Last change line with Undo.
 * 2.27.0 (R-21): Setup › Preferences › Hours; Setup › Event types shows Skyward's estimates.
 * 2.26.0 (R-32): Setup › Preferences › Program › ParentSquare post colours.
 * data check, change history, preferences and updates (2.6.0), Incoming students (2.7.0), scheduled emails: the weekly email (2.10.0)
 * and the automatic availability reminder to students (2.10.1); To-do (2.11.0: your recurring tasks and the ones the app adds).
 * 2.12.0: Event types › Has opponent; School year › Days of classes; Data check: This is fine and Hidden.
 * 2.24.0 (R-29): Preferences › Home and Overviews › Layouts (LAY.prefs in view-layout.js).
 * 2.25.0 (R-24): Setup › Backup and move is in view-backup.js.
 * 2.12.1: Days of classes found by Setup search; a Forms button on every form problem.
 * 2.13.0: Event types › Staffing: Independent; Independent › Setup (sports, schedule and calendar links, the weekly calendar check).
 * 2.19.0: Preferences › Hiring › Overview: Show every card.
 * 2.21.0 (R-28): Preferences in headed parts (decisions 607–614, 620–627, 644–646); School calendar (645); Event types › Usual start and length (623, 649); Find a setting finds more (648). */
'use strict';

/* Find a setting (2.9.1): one search box on both Setup screens (Scheduler › Setup and Hiring › Setup). It looks through every
 * setting's name, help text and section, in both workspaces, and lands on the box with the green outline. The list is built
 * by drawing each Setup section once (off screen) and reading its labels, so a new setting is found without listing it here. */
/* 2.51.0 (R-71): Find a setting reads Inventory › Setup too. */
const SetFind = {
  cache: null, key: '', building: false, warmTimer: null,
  /** 2.32.0 (R-38): build the list of settings while you look at Setup, so the first letter you type answers at once. */
  /** 2.32.0 bug-check: a key pressed before the 60 ms redraw first brings the results up to what's typed. */
  catchUp() { const b = $('#setFind'); if (b && b.value !== (App.tmp.setQ || '')) Act.setFind(b); },
  warmSoon() {
    const k = [Store.rev, Store.undo.length, Store.pending.size, App.viewYear, App.ui.stuFilter || ''].join('|');
    if ((this.cache && this.key === k) || this.warmTimer) return;
    const go = () => { this.warmTimer = null; if (!/(^|-)setup$|^hm-settings$/.test(App.ui.tab) || UI.typingIn()) return; try { this.build(); } catch (e) { /* built on the first search instead */ } };
    this.warmTimer = setTimeout(() => { if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else go(); }, 300);
  },
  /** 2.48.0 (R-44): a section's old name, so Find a setting finds it by either ("scheduled emails" finds Weekly email). */
  WAS: { 'hm-settings:year': 'School year', 'hm-settings:places': 'Field trips, Venues, Campuses', 'hm-settings:program': 'Preferences', 'hm-settings:weekly': 'Scheduled emails', 'hm-settings:todo': 'To-do',
    'hm-settings:homeov': 'Preferences', 'hm-settings:drive': 'Google Forms and Drive', 'hm-settings:computer': 'Preferences, On this computer', 'hm-students:': 'Setup › Students', 'hm-contacts:all': 'Setup › Contacts',
    'setup:tasks': 'Prep templates', 'setup:trips': 'Field trips', 'setup:forms': 'Google Forms and Drive', 'setup:messages': 'Preferences', 'setup:autofill': 'Preferences', 'setup:boxcast': 'Preferences', 'setup:reminder': 'Scheduled emails',
    'h-setup:todo': 'To-do', 'h-setup:rooms': 'Rooms and places', 'i-setup:overview': 'Overview', 'k-setup:': 'Preferences › Hours' },
  wasHint(tab, ui) { const w = SetFind.WAS[tab + ':' + (ui ? ui.hmSet || ui.ctFor || ui.setupView || ui.hSetup || ui.iSetup || '' : '')]; return 'Section' + (w ? ' · was ' + w : ''); },
  SETTING_ACTS: ['everyCard', 'setting', 'settingBool', 'settingWhole', 'prefSetting', 'prefAppUrl', 'prefFolder', 'classDay', 'hSetting', 'hSettingBool', 'hSettingPick', 'hSetText', 'todoSetting', 'weeklySetting', 'alertAll', 'alertKind', 'alertN', 'alertQuiet', 'ftSetting', 'eqText'],
  SCHED: ['types', 'crew', 'ros', 'roles', 'skills', 'forms', 'trips', 'messages', 'reminder', 'shiftcal', 'tasks', 'autofill', 'boxcast'],  // 2.48.0 (R-44): the sections with settings; Students, Contacts and the app-wide ones are on Home
  sel(c) {
    if (!c) return '';
    if (c.dataset.fid) return '[data-fid="' + cssv(c.dataset.fid) + '"]';
    const a = ['change', 'k', 'key', 'name', 'part', 'school', 'row', 'g', 'i', 'id'].filter(k => c.dataset[k] !== undefined).map(k => '[data-' + k + '="' + cssv(c.dataset[k]) + '"]').join('');
    return a ? c.tagName.toLowerCase() + a : '';
  },
  own(el) { return Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim(); },
  harvest(html, tab, uiKey, sec, where) {
    const t = document.createElement('template'); t.innerHTML = html;
    const root = (tab === 'h-setup' && t.content.querySelector('.h-set')) || t.content, out = [];  // 2.48.0 bug-check: only Settings › Hiring's form is inside .h-set (People › Contacts has Hiring staff's)
    const ctrl = el => el.querySelector('input:not([type=hidden]),select,textarea') || el.querySelector('.cell');  // R-136: a table's cell (its box waits in a template)
    // 2.21.0 (decision 648): longer labels too, and the name in the Settings sheet ("booking notice") is searchable as part of the help.
    // Bug-check: the key comes from the box itself, and only from boxes that write a Settings row (not Event Types columns or Auto-fill's own words).
    const keyOf = c => { const w = c && c.closest ? c.closest('[data-set-key]') : null; if (w) return w.dataset.setKey; return c && c.dataset && c.dataset.k && SetFind.SETTING_ACTS.indexOf(c.dataset.change) >= 0 ? c.dataset.k : ''; };  // 2.23.0: a table of boxes (School holidays) names its one Settings row on its wrapper
    const add = (label, hint, to, c, more) => { label = String(label || '').replace(/\s+/g, ' ').trim(); const k = keyOf(c); if (k && C.norm(k) !== C.norm(label) && C.norm(String(hint || '')).indexOf(C.norm(k)) < 0) hint = (hint ? String(hint).replace(/\s+/g, ' ').trim().slice(0, 160) + ' · ' : '') + 'Settings sheet: ' + k; if (label && label.length < 150) out.push({ label, hint: String(hint || '').replace(/\s+/g, ' ').trim().slice(0, k ? 260 : 160), where, tab, ui: uiKey && typeof uiKey === 'object' ? Object.assign({}, uiKey) : { [uiKey]: sec }, to, more: more || '' }); };  // 2.48.0: uiKey may be the whole ui (Home's places)  // the key is never cut off
    // 2.9.3: a box inside an email text is named with it ("Offer email › Subject"), so every email's Subject and Message can be found.
    const inDet = (l, name) => { const d = l.closest('details[data-det]'), s = d && d.querySelector('summary'); return s && name ? ((s.querySelector('b') || s).textContent.trim() + ' › ' + name) : name; };
    root.querySelectorAll('label.field:not([data-find])').forEach(l => add(inDet(l, SetFind.own(l)) || (l.firstElementChild && !/^(INPUT|SELECT|TEXTAREA)$/.test(l.firstElementChild.tagName) ? '' : ''), (l.querySelector('.hint') || {}).textContent, SetFind.sel(ctrl(l)), ctrl(l)));
    root.querySelectorAll('.h-set-row').forEach(r => add((r.querySelector('.h-set-k b') || {}).textContent, [(r.querySelector('.h-set-k span') || {}).textContent, (r.querySelector('.h-set-n') || {}).textContent].filter(Boolean).join(' '), SetFind.sel(ctrl(r)), ctrl(r)));
    root.querySelectorAll('label.check').forEach(l => add(SetFind.own(l), l.getAttribute('title') || '', SetFind.sel(l.querySelector('input')), l.querySelector('input')));
    // 2.21.0 (decision 648): a group of boxes (Camera rotation), anything marked data-find (Theme) and each panel's title (Bell schedule, Dropdown lists).
    root.querySelectorAll('div.field:not([data-find])').forEach(l => add(SetFind.own(l), (l.querySelector('.hint') || {}).textContent, SetFind.sel(ctrl(l)), ctrl(l)));
    // 2.24.0 bug-check: a box marked data-find is found by its on-screen help too, and still names its Settings row (help first, so the key stays last).
    root.querySelectorAll('[data-find]').forEach(el => add(el.dataset.find, [(el.querySelector('.hint') || {}).textContent || '', el.dataset.findHint || ''].filter(Boolean).join(' · '), el.dataset.fid ? '[data-fid="' + cssv(el.dataset.fid) + '"]' : el.matches('label.field') ? SetFind.sel(ctrl(el)) : '', el.dataset.setKey ? el : ctrl(el), el.dataset.findHint));  // backlog B-08: a box marked data-find is found once, by its extra words even past where its hint is cut ("landing"), and lands on its box
    root.querySelectorAll('.panel-h > span:first-child').forEach(t => add(t.textContent, 'Panel', ''));
    root.querySelectorAll('details[data-det] > summary').forEach(s => add((s.querySelector('b') || s).textContent, 'Email text' + (s.parentNode.dataset.findHint ? ' · ' + s.parentNode.dataset.findHint : ''), 'details[data-det="' + cssv(s.parentNode.dataset.det) + '"]'));
    root.querySelectorAll('table').forEach(tb => {
      const heads = Array.from(tb.querySelectorAll('thead th')), row = tb.querySelector('tbody tr'); if (!row) return;
      heads.forEach((th, i) => { const cell = row.children[i], c = cell && ctrl(cell); if (c) add((th.querySelector('.th-btn') || th).textContent.replace(/ [▲▼]$/, ''), th.getAttribute('title') || '', SetFind.sel(c)); });  // 2.119.0 (R-135): a sortable header's words, without its ▾ or arrow
    });
    return out;
  },
  build() {
    const k = [Store.rev, Store.undo.length, Store.pending.size, App.viewYear, App.ui.stuFilter || ''].join('|');
    if (this.cache && this.key === k) return this.cache;
    const u = App.ui, saved = { setupView: u.setupView, hSetup: u.hSetup, hmSet: u.hmSet, ctFor: u.ctFor }, out = [];
    this.building = true;
    try {
      // 2.48.0 (R-44, 1413): Home › Students, Contacts and Settings first, then every workspace's Setup.
      if (Views['hm-settings']) Views['hm-settings'].findParts().forEach(x => {
        out.push({ label: x.label, hint: SetFind.wasHint(x.tab, x.ui), where: x.where, tab: x.tab, ui: x.ui, to: '' });
        try { Object.assign(u, x.ui); this.harvest(x.html(), x.tab, x.ui, '', x.where + (x.where === 'People' ? ' › ' + x.label : '')).forEach(y => out.push(y)); } catch (e) { /* a section that can't draw now */ }
      });
      out.push({ label: 'Data check', hint: 'Section', where: 'Settings › Crews', tab: 'setup', ui: { setupView: 'health' }, to: '' });
      // 2.91.0 (R-118 slice 8, 2328): Sponsors is Events › Sponsors now; Find a setting still finds it and its buttons, naming the new place.
      if (typeof SPON !== 'undefined') { const was = u.sponsorKey; out.push({ label: 'Sponsors', hint: 'Section · was Settings › ' + 'Crews › Sponsors', where: 'Sponsors', tab: 'e-sponsors', ui: { sponsorKey: '' }, to: '' });
        try { u.sponsorKey = ''; this.harvest(SPON.list(), 'e-sponsors', { sponsorKey: '' }, '', 'Sponsors').forEach(x => out.push(x)); } catch (e) { /* ditto */ } finally { u.sponsorKey = was; } }  // 2.48.0 bug-check: found, not read
      Views.setup.sections.filter(s => this.SCHED.indexOf(s[0]) >= 0 && Views.setup[s[0]]).forEach(([s, l]) => {
        u.setupView = s; out.push({ label: l, hint: SetFind.wasHint('setup', { setupView: s }), where: 'Settings › Crews', tab: 'setup', ui: { setupView: s }, to: '' });
        try { this.harvest(Views.setup[s](), 'setup', 'setupView', s, 'Settings › Crews › ' + l).forEach(x => out.push(x)); } catch (e) { /* a section that can't draw now */ }
      });
      // 2.16.0: Independent › Setup.
      if (Views['i-setup']) { const was = u.iSetup; Views['i-setup'].sections.forEach(([s, l]) => {
        u.iSetup = s; out.push({ label: l, hint: SetFind.wasHint('i-setup', { iSetup: s }), where: 'Settings › Independent', tab: 'i-setup', ui: { iSetup: s }, to: '' });
        try { this.harvest(Views['i-setup'][s](), 'i-setup', 'iSetup', s, 'Settings › Independent › ' + l).forEach(x => out.push(x)); } catch (e) { /* a section that can't draw now */ }
      }); u.iSetup = was; }
      if (Views['h-setup'] && App.HM) Views['h-setup'].sections.forEach(([s, l]) => {
        u.hSetup = s; out.push({ label: l, hint: SetFind.wasHint('h-setup', { hSetup: s }), where: 'Settings › Hiring', tab: 'h-setup', ui: { hSetup: s }, to: '' });
        try { this.harvest(Views['h-setup'].render(), 'h-setup', 'hSetup', s, 'Settings › Hiring › ' + l).forEach(x => out.push(x)); } catch (e) { /* ditto */ }
      });
      if (Views['v-setup']) { out.push({ label: 'Inventory', hint: 'Section', where: 'Settings › Inventory', tab: 'v-setup', ui: {}, to: '' });  // 2.51.0 (R-71)
        try { this.harvest(Views['v-setup'].body(), 'v-setup', {}, '', 'Settings › Inventory').forEach(x => out.push(x)); } catch (e) { /* ditto */ } }
      if (Views['k-setup']) { out.push({ label: 'Checks and import', hint: SetFind.wasHint('k-setup', {}), where: 'Settings › Hours', tab: 'k-setup', ui: {}, to: '' });
        try { this.harvest(Views['k-setup'].body(), 'k-setup', {}, '', 'Settings › Hours › Checks and import').forEach(x => out.push(x)); } catch (e) { /* ditto */ } }
    } finally { Object.assign(u, saved); this.building = false; }
    const seen = {};
    this.cache = out.filter(x => { const id = x.tab + '|' + JSON.stringify(x.ui || {}) + '|' + x.label.toLowerCase(); if (seen[id]) return false; seen[id] = 1; return true; });
    this.key = k; return this.cache;
  },
  find(q) {
    const words = C.norm(q).split(' ').filter(Boolean); if (!words.length) return [];
    return this.build().map(x => {
      const lab = C.norm(x.label), more = C.norm(x.more || ''), all = lab + ' ' + C.norm(x.hint) + ' ' + more + ' ' + C.norm(x.where);
      if (!words.every(w => all.indexOf(w) >= 0)) return null;
      if (!words.some(w => (lab + ' ' + C.norm(x.hint) + ' ' + more).indexOf(w) >= 0)) return null;  // the section's name alone isn't a match (every box in Rooms would say "room")
      // Q-002: a word found at the start of a word counts; letters inside a word ("air" in repair) count for little
      const starts = (s, w) => (' ' + s).indexOf(' ' + w) >= 0, own = lab + ' ' + C.norm(x.hint) + ' ' + more;
      return { x, score: (lab.indexOf(C.norm(q)) === 0 ? 4 : 0) + words.reduce((n, w) => n + (starts(lab, w) ? 2 : lab.indexOf(w) >= 0 ? 0.5 : 0) + (starts(own, w) ? 1.5 : 0), 0) + (/^Section/.test(x.hint) ? 1 : 0) + (/^Section · was /.test(x.hint) && C.norm(x.hint).indexOf(C.norm(q)) >= 0 ? 3 : 0) };  // 2.48.0: an old section name finds its new place
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.x.label.localeCompare(b.x.label))
      // Backlog B-09 (PS9): one line per name and place ("Email · People › Contacts" was there three times, once per group of contacts)
      .filter(function (r) { const id = C.norm(r.x.label) + '|' + r.x.where + '|' + SetFind.shown(r.x, q); if (this[id]) return false; this[id] = 1; return true; }, Object.create(null))
      .slice(0, 12).map(r => r.x);
  },
  /** Backlog B-09 (PS9): the grey words under a result. A section's old name ("was Scheduled emails") shows only when it is what you
   * typed, so a search for "roster" doesn't answer with "was Setup › Students". */
  shown(x, q) {
    const h = String(x.hint || ''), w = h.match(/^Section · was (.*)$/);
    if (h === 'Section') return '';
    if (!w) return h;
    const words = C.norm(q).split(' ').filter(Boolean), was = C.norm(w[1]), lab = C.norm(x.label + ' ' + x.where);
    return words.length && words.every(wd => was.indexOf(wd) >= 0) && !words.every(wd => lab.indexOf(wd) >= 0) ? 'was ' + w[1] : '';
  },
  box() {
    return '<span class="grow"></span><label class="search set-find"><span class="sr">Find a setting</span>' + icon('search') + '<input id="setFind" class="inp" type="search" placeholder="Find a setting" autocomplete="off" value="' + esc(App.tmp.setQ || '') + '" data-input="setFind" data-enter="setFindGo" data-fid="setFind"></label>';
  },
  /** Backlog B-08: where a hit with no box lands: the panel titled like it ("School-day games"), else the section's first panel. */
  landOn(label) {
    const marked = $$('.split [data-find]').find(x => x.dataset.find === label); if (marked) return marked;  // a panel marked for Find by its name
    const want = C.norm(label), heads = $$('.split .panel-h > span:first-child'), h = heads.find(t => C.norm(t.textContent) === want);
    if (h) return h.closest('.panel');
    const col = $('.split > div:last-child'); return col ? col.querySelector('section.panel') : null;
  },
  /** 2.32.0 (R-38): the results live in their own box, so typing redraws only them. */
  results() { return '<div id="setResWrap">' + this.resultsIn() + '</div>'; },
  resultsIn() {
    const q = App.tmp.setQ || ''; if (!q.trim() || this.building) return '';
    const r = App.tmp.setRes = this.find(q);
    return '<section class="panel set-res" aria-label="Settings found">' + (r.length ? r.map((x, i) => '<button class="set-hit" data-act="setFindPick" data-i="' + esc(i) + '"><b>' + esc(x.label) + '</b><span class="muted">' + esc(x.where) + (SetFind.shown(x, q) ? ' · ' + esc(SetFind.shown(x, q)) : '') + '</span></button>').join('') :
      '<div class="empty" style="padding:12px">No setting matches “' + esc(q) + '”. Try another word, like “email”, “hours” or “room”.</div>') + '</section>';
  }
};
Object.assign(Act, {
  setFind(el) { App.tmp.setQ = el.value; const w = $('#setResWrap'); if (w && !SetFind.building) w.innerHTML = SetFind.resultsIn(); else UI.render(); },  // 2.32.0 (R-38): only the results redraw
  setFindGo() { SetFind.catchUp(); /* 2.32.0 bug-check: Enter right after typing uses what's in the box */ const r = App.tmp.setRes || []; if (r[0]) Act.setFindPick({ dataset: { i: 0 } }); },
  /** A result: open its screen and section, outline the box. The search clears. */
  setFindPick(el) {
    const x = (App.tmp.setRes || [])[+el.dataset.i]; if (!x) return;
    App.tmp.setQ = ''; App.tmp.setRes = null; UI.dropTyping();
    if (!UI.goTo({ tab: x.tab, ui: x.ui, to: x.to }) && x.to) UI.toast('Opened ' + x.where + '.');
    if (!x.to) { const t = SetFind.landOn(x.label); if (t) UI.flash(t, false); }  // backlog B-08: a section or panel hit outlines its panel too
  }
});

Views.setup = {
  /** 2.48.0 (R-44, 1391, 1392): six headings, the same order in every Setup; most-used first inside each. */
  // 2.73.0 (R-92, 1948): Events › Run of show.
  groups: [['Events', [['types', 'Event types'], ['crew', 'Crews per event type'], ['ros', 'Run of show']]], ['People', [['roles', 'Roles'], ['skills', 'Skills']]],
    ['Forms', [['forms', 'Forms'], ['trips', 'Field trip forms']]], ['Messages', [['messages', 'Message wording'], ['reminder', 'Availability reminder'], ['shiftcal', 'Shifts on calendars']]],  // 2.88.0 (R-118 slice 5, 2289): Messages is Message wording
    ['To-do', [['tasks', 'Event prep checklist']]], ['Checks and automation', [['autofill', 'Auto-fill'], ['boxcast', 'BoxCast'], ['health', 'Data check']]]],
  get sections() { return SETUPNAV.flat(this.groups); },
  /** 1412: what moved to Home, listed at the foot of the section list until you start 2027-2028. */
  MOVED_LIST: [['Students', 'hm-students'], ['Contacts', 'hm-contacts', { ctFor: 'crew' }], ['School calendar', 'hm-settings', { hmSet: 'year' }], ['Places (Venues)', 'hm-settings', { hmSet: 'places' }],
    ['Program', 'hm-settings', { hmSet: 'program' }], ['Weekly email', 'hm-settings', { hmSet: 'weekly' }], ['Your to-do', 'hm-settings', { hmSet: 'todo' }], ['Drive and forms', 'hm-settings', { hmSet: 'drive' }],
    ['Change history', 'hm-settings', { hmSet: 'history' }], ['Backup and move', 'hm-settings', { hmSet: 'backup' }], ['Updates', 'hm-settings', { hmSet: 'updates' }], ['This computer', 'hm-settings', { hmSet: 'computer' }]],
  badge() { return App.M ? C.healthCheck(App.M.db, App.M).filter(Views.setup.crewIssue).filter(i => i.level === 'error').length : 0; },
  /** 2.83.1 (Fix now #2, GD-2): the one Data check count: { errors, shown } where shown is the page's "N items" (everything not
   * marked This is fine). Crews › Overview, the Setup list's badge and the page all use it. */
  dataCount() { if (!App.M) return { errors: 0, shown: 0 }; const l = FIX.dataItems().filter(i => i.level !== 'hidden'); return { errors: l.filter(i => i.level === 'error').length, shown: l.length }; },
  /** 2.16.0 (decision 497): an independent game's own checks show in Independent › Games › Grid › Problems, not here. */
  crewIssue(i) { const M = App.M, ev = M.eventByKey[i.event || i.ref]; return !(ev && ev.independent && i.check); },
  render() {
    const v = this.sections.some(s => s[0] === App.ui.setupView) ? App.ui.setupView : 'types', health = this.dataCount();  // 2.83.1 (Fix now #2): the page's own count; red only for errors
    return '<div class="page-head"><h1 class="page-title">Crews settings</h1><span class="muted" style="font-size:14px">For building crews: event types, roles, skills, forms, messages and the Data check. Pick a section at the left.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div class="split">' +
      '<nav class="panel" style="flex:1 1 210px;max-width:100%;padding:8px">' + SETUPNAV.html(this.groups, v, 'setupView', k =>
        (k === 'health' && health.shown ? '<span class="badge' + (health.errors ? '' : ' soft') + '" data-health-badge>' + health.shown + '</span>' : '') + (k === 'forms' ? FH.badge('setup') : '')) + SETUPNAV.moved(this.MOVED_LIST) + '</nav>' +
      '<div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:16px">' + SETUPNAV.lead('setup', v) + (this[v] ? this[v]() : '') + '</div></div>';
  },
  /** 2.48.0 (1396): this workspace's forms; every form and the Drive folder are in Home › Settings › Drive and forms. */
  forms() { return this.panel('Forms', 'The Crew form and this workspace’s other forms for ' + esc(App.viewYear), FH.own('setup')); },
  /** 2.48.0 (1389): Preferences' parts as sections of their own. */
  messages() { return this.prefParts().messages; },
  autofill() { return this.prefParts().autof; },
  boxcast() { return this.prefParts().dropdowns; },
  panel(title, sub, body, actions) {
    return '<section class="panel"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + title + '</span>' + (sub ? '<span class="muted" style="font-size:14px">' + sub + '</span>' : '') + '<span class="grow"></span>' + (actions || '') + '</div><div class="panel-b">' + body + '</div></section>';
  },

  /** 2.40.0 (R-52): Setup › Contacts (view-contacts.js). */
  contacts() { return CT.section('crew'); },
  /** 2.46.0 (R-56): Setup › Sponsors (view-sponsors.js). */
  sponsors() { return SPON.section(); },

  /* ---------------- crews */
  crew() {
    const M = App.M, roles = M.roles.filter(r => r.active), types = Object.keys(M.types).filter(t => !M.types[t].independent);  // 2.16.0: no crews for independent sports
    const reviewed = C.bool(M.settings['Crew Templates Reviewed']);
    const head = '<tr><th class="rh" style="text-align:left"><span class="lbl">Event type</span></th>' + roles.map(r => '<th style="min-width:58px" title="' + esc(r.name) + '">' + esc(r.short) + '</th>').join('') + '<th>Total</th></tr>';
    const body = types.map(t => {
      const list = M.templates[t] || [], n = M.shifts.filter(s => s.event.type === t).length, mode = M.types[t].mode;
      return '<tr><td class="rh">' + esc(t) + '<div class="muted" style="font-size:12px;font-weight:600">' + (mode === 'Everyone' ? 'Everyone mode · ' : mode === 'Independent' ? 'Independent filming: no crew · ' : '') + plural(n, 'shift') + ' this year</div></td>' +
        roles.map(r => '<td><label class="cbx" title="' + esc(t + ': ' + r.name) + '"><input type="checkbox" data-change="crewCell" data-type="' + esc(t) + '" data-role="' + esc(r.key) + '"' + (list.indexOf(r.key) >= 0 ? ' checked' : '') + ' aria-label="' + esc(t + ': ' + r.name) + '"></label></td>').join('') +
        '<td style="font-weight:700">' + list.filter(k => M.roleByKey[k] && M.roleByKey[k].active).length + '</td></tr>';
    }).join('');
    // Backlog B-09 (PS11): the page opened on a yellow "starting guesses from the migration" box. Now a plain line under the table says
    // it, in your words, with the same button (outlined): the table comes first.
    const check = reviewed ? '' : '<div class="row crew-check" data-crew-check style="gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap"><span class="muted" style="font-size:13px">The rows other than football were first guesses when the app was set up. Look them over once; ticks you change save as usual.</span><button class="btn sm" data-act="crewReviewed">These are right</button></div>';
    return this.panel('Crews per event type', 'Which roles each kind of event needs. A single shift can differ (Schedule › Adjust roles).',
        '<div class="scroll-x" data-keep="crew"><table class="ttable"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + check);
  },
  crewCellKey(t, r) { return t + '|' + r; },

  /* ---------------- event types */
  types() {
    const M = App.M, rows = (M.db['Event Types'] || []).filter(r => !(M.types[r['Event Type']] || {}).independent);  // 2.16.0: sports filmed on their own are in Settings › Independent › Sports
    const nInd = Object.keys(M.types).filter(t => M.types[t].independent).length;
    // 2.21.0 (decision 649): a blank box shows what blank means (grey placeholder).
    const BLANK = { 'Work Before (min)': '150', 'Work After (min)': '30', 'Broadcast Lead (min)': '15', 'Broadcast Tail (min)': '15', 'Usual Length (min)': '' };
    // R-136 part 4 (decisions 3437–3450): each box reads as plain text; a click (or a key) opens it (CELL.box, app-base.js)
    const COL = { 'Staffing Mode': 'Staffing', 'Default Timing': 'Default timing', 'Work Before (min)': 'Work before', 'Work After (min)': 'Work after', 'Usual Start': 'Usual start', 'Usual Length (min)': 'Usual length', 'Broadcast Lead (min)': 'Broadcast lead', 'Broadcast Tail (min)': 'Broadcast tail', 'Broadcast Fixed End': 'Fixed end', 'Availability Form': 'Form', 'Low Stakes': 'Low stakes', 'Backups Wanted': 'Backups wanted', 'Rolls Over': 'Rolls over' };
    const cl = (r, k, box) => CELL.box(box, { label: (COL[k] || k) + ', ' + r['Event Type'], table: 'Event Types', fid: 'ty-' + k.replace(/\W+/g, '') + '-' + r['Event Type'] });
    const num = (r, k) => cl(r, k, '<input class="inp sm" type="number" min="0" step="5" style="width:72px" value="' + esc(r[k] === undefined ? '' : r[k]) + '" placeholder="' + esc(BLANK[k] || '') + '" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="' + esc(k) + '" aria-label="' + esc(r['Event Type'] + ' ' + k) + '">');
    const sel = (r, k, opts) => cl(r, k, '<select class="sel sm" style="min-width:118px" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="' + esc(k) + '" aria-label="' + esc(r['Event Type'] + ' ' + k) + '">' + opts.map(o => opt(o, o, r[k])).join('') + '</select>');
    return this.panel('Event types', 'These rules replace the old sheet formulas for work times and broadcasts.',
      CELL.hint() + '<div class="scroll-x"><table class="tbl"><thead><tr><th>Type</th><th>Staffing</th><th>Default timing</th><th>Work before</th><th>Work after</th><th title="The start time New event and Add on dates use for this type. Blank = 7:00 PM (8:00 AM for Training)">Usual start</th><th title="Minutes this type usually runs. Blank = 3 h 30 for New event">Usual length</th><th>Broadcast lead</th><th>Broadcast tail</th><th>Fixed end</th><th>Broadcast</th><th>Form</th><th>Low stakes</th><th title="Spare Yes answers you want beyond the positions. Blank = Settings › General">Backups wanted</th><th title="The Data check asks for an opponent on these events">Has opponent</th><th title="The year-end rollover copies this type’s events to next year (tentative, date to confirm). Each event can say otherwise">Rolls over</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td><b>' + esc(r['Event Type']) + '</b></td><td>' + sel(r, 'Staffing Mode', ['Roles', 'Everyone', 'Independent', 'Unstaffed']) + '</td><td>' + sel(r, 'Default Timing', ['Standard', 'Event times']) + '</td>' +
        '<td>' + num(r, 'Work Before (min)') + '</td><td>' + num(r, 'Work After (min)') + '</td>' +
        '<td>' + CELL.box('<input class="inp sm" type="time" style="width:110px" value="' + esc(C.parseTimeText(String(r['Usual Start'] || '')) || '') + '" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="Usual Start" aria-label="' + esc(r['Event Type']) + ' usual start">', { label: 'Usual start, ' + r['Event Type'], table: 'Event Types', fid: 'ty-start-' + r['Event Type'] }) + '</td><td>' + num(r, 'Usual Length (min)') + '</td>' +
        '<td>' + num(r, 'Broadcast Lead (min)') + '</td><td>' + num(r, 'Broadcast Tail (min)') + '</td>' +
        '<td>' + cl(r, 'Broadcast Fixed End', '<input class="inp sm" type="time" style="width:110px" value="' + esc(r['Broadcast Fixed End']) + '" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="Broadcast Fixed End" aria-label="Fixed broadcast end">') + '</td>' +
        '<td><label class="cbx"><input type="checkbox" data-change="typeCheck" data-key="' + esc(r['Event Type']) + '" data-k="Broadcast By Default"' + (C.bool(r['Broadcast By Default']) ? ' checked' : '') + ' aria-label="Broadcast by default"></label></td>' +
        '<td>' + sel(r, 'Availability Form', ['Auto', 'Games', 'Extra Dates']) + '</td><td>' + sel(Object.assign({}, r, { 'Low Stakes': r['Low Stakes'] === 'Yes' ? 'Yes' : 'No' }), 'Low Stakes', ['No', 'Yes']) + '</td>' +
        '<td>' + CELL.box('<input class="inp sm" type="number" min="0" max="20" step="1" style="width:72px" value="' + esc(r['Backups Wanted'] === undefined ? '' : r['Backups Wanted']) + '" placeholder="' + esc(String(C.backupsWanted(App.M, null))) + '" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="Backups Wanted" aria-label="' + esc(r['Event Type']) + ' backups wanted">', { label: 'Backups wanted, ' + r['Event Type'], table: 'Event Types', fid: 'ty-bk-' + r['Event Type'] }) + '</td>' +
        '<td><label class="cbx"><input type="checkbox" data-change="typeCheck" data-key="' + esc(r['Event Type']) + '" data-k="Has Opponent"' + (C.hasOpponentValue(r['Event Type'], r['Has Opponent']) ? ' checked' : '') + ' data-fid="ty-opp-' + esc(r['Event Type']) + '" aria-label="' + esc(r['Event Type']) + ' has an opponent"></label></td>' +
        // 2.40.0 (R-52, decision 1177): blank = Yes for a type with no opponent, No for games
        '<td>' + CELL.box('<select class="sel sm" style="width:auto" data-change="typeField" data-key="' + esc(r['Event Type']) + '" data-k="Rolls Over" aria-label="' + esc(r['Event Type']) + ' rolls over">' +
          opt('', 'Auto (' + (C.typeRollsAuto(App.M, r['Event Type']) ? 'Yes, date to be set' : 'No') + ')', C.rollMarkOf(r['Rolls Over'])) + C.ROLL_CHOICES.map(v => opt(v, C.rollMarkLabel(v), C.rollMarkOf(r['Rolls Over']))).join('') + '</select>', { label: 'Rolls over, ' + r['Event Type'], table: 'Event Types', fid: 'ty-roll-' + r['Event Type'] }) + '</td></tr>').join('') + '</tbody></table></div>' +  // 2.75.0 (R-95, 1983): Yes, same weekday / Yes, same date
      (() => { const E = HRS.data().any ? C.hoursEstimates(App.M, HRS.data()) : {}, list = Object.keys(E).filter(k => rows.some(r => r['Event Type'] === k));  // 2.27.0 (R-21, your Change on 791): from Skyward, in half-hour steps
        return list.length ? '<div class="note" style="margin-top:12px" data-fid="ty-estimates"><b>From Skyward (Hours › Events):</b> ' + list.map(k => esc(k) + ': ' + esc(E[k].text)).join(' ') + ' <span class="muted">A suggestion only: change Work after above if you agree.</span></div>' : ''; })() +
      // 2.95.1 (2411): the long explanation folds under How the columns work
      '<details class="set-how" data-set-how="types"><summary>How the columns work</summary><div class="note">Minutes. <b>Standard</b> timing = event start minus “work before” to event end plus “work after”. <b>Fixed end</b> overrides the broadcast tail (football ends broadcasts at 11:45 PM). <b>Auto</b> form = Games when there is an opponent, otherwise Extra Dates. <b>Everyone</b> staffing picks attendees instead of roles. <b>Independent</b>: games juniors and seniors film on their own; picking it moves the type to Settings › Independent › Sports' + (nInd ? ' (' + plural(nInd, 'sport') + ' there now)' : '') + '. <b>Low stakes</b>: mark Yes on the types where students can try things (award ceremonies, for example). There, auto-fill lets students try open positions live without shadowing first, and puts one learner in a lead role per shift. <b>Has opponent</b>: the Data check and Events › Grid ask for an opponent on these events (Football). <b>Backups wanted</b>: spare Yes answers you want beyond the positions (football 2, for example) before a shift stops saying No backup; blank uses Settings › Crews › Auto-fill › Backups wanted per shift. <b>Usual start</b> and <b>Usual length</b>: what New event and Add on dates fill in when you pick this type (the Grid’s quick add copies the last event you added). Grey numbers show what a blank box means.</div></details>',
      '<button class="btn sm" data-act="addType">' + icon('plus') + 'Add type</button>');
  },

  /* ---------------- roles */
  roles() {
    const rows = (App.M.db.Roles || []).slice().sort((a, b) => (+a['Display Order'] || 0) - (+b['Display Order'] || 0));
    const RCOL = { 'Role Name': 'Name', 'Short Name': 'Short', 'Role Group': 'Group', 'Display Order': 'Display', 'Fill Order': 'Fill' };  // R-136 part 4: cells (CELL.box)
    const inp = (r, k, w, type) => CELL.box('<input class="inp sm" ' + (type ? 'type="' + type + '" ' : '') + 'style="width:' + w + 'px" value="' + esc(r[k]) + '" data-change="roleField" data-key="' + esc(r['Role Key']) + '" data-k="' + esc(k) + '" aria-label="' + esc(r['Role Key'] + ' ' + k) + '">', { label: (RCOL[k] || k) + ', ' + (r['Role Name'] || r['Role Key']), table: 'Roles', fid: 'role-' + r['Role Key'] + '-' + k.replace(/\W+/g, ''), bold: k === 'Role Name' });
    return this.panel('Roles', 'Display order sets the row order; fill order is the order auto-fill works in.',
      CELL.hint() + '<div class="scroll-x"><table class="tbl"><thead><tr><th>Key</th><th>Name</th><th>Short</th><th>Group</th><th>Display</th><th>Fill</th><th>Lead</th><th>Active</th></tr></thead><tbody>' +
      rows.map(r => '<tr><td class="muted">' + esc(r['Role Key']) + '</td><td>' + inp(r, 'Role Name', 170) + '</td><td>' + inp(r, 'Short Name', 80) + '</td><td>' + inp(r, 'Role Group', 150) + '</td>' +
        '<td>' + inp(r, 'Display Order', 64, 'number') + '</td><td>' + inp(r, 'Fill Order', 64, 'number') + '</td>' +
        ['Lead Role', 'Active'].map(k => '<td><label class="cbx"><input type="checkbox" data-change="roleCheck" data-key="' + esc(r['Role Key']) + '" data-k="' + esc(k) + '"' + (C.bool(r[k]) ? ' checked' : '') + ' aria-label="' + esc(r['Role Name'] + ' ' + k) + '"></label></td>').join('') + '</tr>').join('') +
      '</tbody></table></div><div class="note" style="margin-top:12px">Skills are rated per <b>group</b>, so Camera 1–4 share one rating. Lead roles get Auto-fill’s lead seat rule (Lead seats: share among those who can run them). Turning a role off hides it everywhere but keeps its history.</div>',
      '<button class="btn sm" data-act="addRole">' + icon('plus') + 'Add role</button>');
  },

  /* ---------------- students */
  students() {
    const M = App.M, rows = (M.db.Students || []).slice();
    const f = App.ui.stuFilter || 'Active';
    // 2.119.0 (R-135, decisions 2846–2852): the headers sort and filter (Core.rosterView, one rule); a row you just edited keeps its place
    // (App.tmp.stuOrder) until you sort or filter again or leave the screen
    const items = rows.filter(r => f === 'All' || (r.Status || 'Active') === f).map(r => { const s = M.studentByKey[r['Student Key']] || {}; return { row: r, grade: s.grade || '', year: s.year || '' }; });
    const sort = App.ui.stuSort && C.ROSTER_COLS[App.ui.stuSort.k] ? App.ui.stuSort : null, hide = App.ui.stuHide || {};
    const view = C.rosterView(items, { sort, hide });
    const sig = JSON.stringify([sort, hide, f, App.viewYear]), held = App.tmp.stuOrder;
    let order = view.rows;
    if (held && held.sig === sig && held.tab === App.ui.tab) {
      const at = {}; held.keys.forEach((k, i) => { at[k] = i; });
      order = view.rows.map((it, i) => [it, at[it.row['Student Key']] !== undefined ? at[it.row['Student Key']] : held.keys.length + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    }
    App.tmp.stuOrder = { sig, tab: App.ui.tab, keys: order.map(it => it.row['Student Key']) };
    const shown = order.map(it => it.row), nFil = view.filtered.length;
    const th = (k, extra) => { const c = C.ROSTER_COLS[k], on = sort && sort.k === k, dir = on && +sort.dir < 0 ? -1 : 1, fil = view.filtered.indexOf(k) >= 0;
      return '<th class="sortable' + (on ? ' on' : '') + (fil ? ' th-filtered' : '') + '"' + (extra || '') + ' aria-sort="' + (on ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '"><span class="th-in">' +
        '<button class="th-btn" data-act="stuSort" data-k="' + esc(k) + '" data-fid="stusort-' + esc(k) + '" title="Sort by ' + esc(c.label.toLowerCase()) + '; click again to reverse">' + esc(c.label) + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button>' +
        (c.filter ? '<button class="th-fil' + (fil ? ' on' : '') + '" data-act="stuFilPop" data-col="' + esc(k) + '" data-fid="stufil-' + esc(k) + '" aria-haspopup="dialog" aria-label="Filter ' + esc(c.label) + (fil ? ' (filtered)' : '') + '" title="Show only some ' + esc(c.label.toLowerCase()) + ' values">' + icon('funnel', 'ico-xs') + '</button>' : '') + '</span></th>'; };
    App.tmp.stuView = view;
    // R-136 part 1 (decisions 3437–3450): each cell reads as plain text; a click (or a key) opens the same box as before (CELL, app-base.js)
    const COLN = { 'Scheduling Name': 'Name', 'First Name': 'First (legal)', 'Last Name': 'Last', 'Graduation Year': 'Grad', 'First Season Year': 'First season', 'Student Email': 'Email', 'Doubles OK': 'Doubles' };
    const cellOf = (r, k, w, box, more) => CELL.html(box, Object.assign({ fid: 'st-' + r['Student Key'] + '-' + k, key: r['Student Key'], k, text: r[k], label: (COLN[k] || k) + ', ' + r['Scheduling Name'], w, table: 'Students' }, more || {}));
    const inp = (r, k, w, type, more) => cellOf(r, k, w, '<input class="inp sm" ' + (type ? 'type="' + type + '" ' : '') + 'style="width:' + w + 'px" value="' + esc(r[k]) + '" data-change="stuField" data-key="' + esc(r['Student Key']) + '" data-k="' + esc(k) + '" aria-label="' + esc(r['Scheduling Name'] + ' ' + k) + '"' + (more && more.ph ? ' placeholder="' + esc(more.ph) + '"' : '') + '>', more);
    const sel = (r, k, opts, dflt) => cellOf(r, k, 118, '<select class="sel sm" style="width:118px" data-change="stuField" data-key="' + esc(r['Student Key']) + '" data-k="' + esc(k) + '" aria-label="' + esc(r['Scheduling Name'] + ' ' + k) + '">' + opts.map(o => opt(o, o, r[k])).join('') + '</select>', { list: true, text: r[k] || dflt || '' });
    const schools = M.db.Lists.map(l => l.Schools).filter(Boolean);
    return this.panel('Students', plural(rows.filter(r => (r.Status || 'Active') === 'Active').length, 'active student') + (nFil ? ' · <span data-stu-count>' + view.shown + ' of ' + plural(view.total, 'student') + ' shown</span> <span data-stu-by>(filtered by ' + esc(view.filtered.map(c => C.ROSTER_COLS[c].label).join(', ')) + ')</span>' : ''),
      '<div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:8px"><div class="seg" role="group" aria-label="Status">' + ['Active', 'Incoming', 'Inactive', 'Graduated', 'All'].map(k => '<button class="' + (f === k ? 'on' : '') + '" data-act="stuFilter" data-v="' + esc(k) + '">' + k + '</button>').join('') + '</div>' +
      (nFil ? '<button class="btn sm ghost" data-act="stuFilClear" data-fid="stu-fil-clear">Clear filters (' + nFil + ')</button>' : '') + FIND.box('students', 'a student') + '</div>' +
      Views.setup.stuLastNote() + (App.readOnly() ? '' : '<p class="stu-edit" data-stu-edit><b>Click any cell to change it.</b> Enter keeps it, Esc puts it back. <span class="cell-add">Add</span> marks a legal first name a field trip form still needs.</p>') + '<p class="muted stu-how" data-stu-how>Click a column’s name to sort by it (click again to reverse). ' + icon('funnel', 'ico-xs') + ' beside a name shows only the values you tick.</p>' + '<div class="scroll-x" data-keep="stu" data-find-scope="students"><table class="tbl stu-tbl"><thead><tr>' + ['name', 'first', 'last', 'school', 'grad', 'season', 'gy', 'status', 'email', 'doubles', 'id'].map(k => th(k)).join('') + '<th></th></tr></thead><tbody>' +
      (shown.length || !nFil ? '' : '<tr><td colspan="12" class="empty">No student matches these filters. <button class="btn xs" data-act="stuFilClear">Clear filters</button></td></tr>') +
      shown.map(r => { const s = M.studentByKey[r['Student Key']] || {};
        return '<tr' + (App.ui.sel === r['Student Key'] ? ' class="sel"' : '') + ' data-stu-row="' + esc(r['Student Key']) + '" data-dbl="openPerson" data-student="' + esc(r['Student Key']) + '" data-dbl-tip="open their People card"><td>' + inp(r, 'Scheduling Name', 110, '', { bold: true }) + '</td><td>' + inp(r, 'First Name', 110, '', { ph: 'For field trips', need: (r.Status || 'Active') === 'Active' }) + '</td><td>' + inp(r, 'Last Name', 110) + '</td><td>' + sel(r, 'School', schools) + '</td>' +
          '<td>' + inp(r, 'Graduation Year', 76, 'number') + '</td><td>' + inp(r, 'First Season Year', 76, 'number') + '</td><td class="muted tnum">' + (s.grade || '—') + ' · ' + (s.year || '—') + '</td>' +
          '<td>' + sel(r, 'Status', ['Active', 'Incoming', 'Inactive', 'Graduated'], 'Active') + '</td><td>' + inp(r, 'Student Email', 230, 'email') + '</td><td>' + sel(r, 'Doubles OK', ['Ask', 'Yes', 'No'], 'Ask') + '</td><td>' + (r['District Student ID'] ? tag('On file ' + r['District Student ID'], 'ok') : tag('Missing', r.Status === 'Active' ? 'warn' : 'outline')) + '</td><td><button class="btn sm ghost" data-act="stuMerge" data-key="' + esc(r['Student Key']) + '" data-fid="stu-merge-' + esc(r['Student Key']) + '" aria-label="Merge or delete ' + esc(r['Scheduling Name']) + '"' + (App.readOnly() ? ' disabled' : '') + '>Merge or delete…</button></td></tr>'; }).join('') +  // 2.30.0 (R-36)
      '</tbody></table></div><div class="note" style="margin-top:12px"><b>Name</b> is what schedules, posts and messages use. <b>First (legal)</b> goes on field trip forms and rosters, and a request waits until each student has one. Phone, personal email and the full district ID load one student at a time from People › their card › Show, and can be edited there; elsewhere the ID shows only as “on file” (last two digits). Grade and program year are calculated for ' + esc(M.year) + '.</div>',
      '<button class="btn sm' + (App.readOnly() ? '' : ' primary') + '" data-act="addStudent">' + icon('plus') + 'Add student</button>');
  },
  skills() {
    const M = App.M, S = M.settings, rows = (App.SK.allOrder || App.SK.order).map(g => M.rules[g]).filter(Boolean), asst = App.SK.assistOf || {};  // 2.53.0 (R-79): every rule, assistant seats too
    // R-136 part 4 (decisions 3437–3450): each box reads as plain text; a click (or a key) opens it (CELL.box, app-base.js)
    const KCOL = { 'Intermediate Hours': 'Intermediate at', 'Advanced Hours': 'Advanced at', 'Unlocked By': 'Opens', 'Unlocked From Year': 'Or in year', 'Shadows First': 'Shadows first', 'Shadow Priority': 'Suggest shadowing', 'Shadow From Roles': 'Learned by working', 'Seniors Open': 'Year 1 seniors' };
    const rc = (r, k, box) => CELL.box(box, { label: KCOL[k] + ', ' + r.group, table: 'Skill Rules', fid: 'rule-' + r.group + '-' + k.replace(/\W+/g, '') });
    const num = (r, k, step, max) => rc(r, k, '<input class="inp sm" type="number" min="0" max="' + max + '" step="' + step + '" style="width:76px" value="' + esc(Views.setup.ruleVal(r, k)) + '" data-change="ruleField" data-group="' + esc(r.group) + '" data-k="' + esc(k) + '" aria-label="' + esc(r.group + ' ' + k) + '">');
    const name = r => '<td><b>' + esc(r.group) + '</b>' + (asst[r.group] ? '<div class="muted" style="font-size:12px;max-width:180px" title="' + esc('An assistant seat of ' + asst[r.group] + ': its turns count there, and who may sit in it follows ' + asst[r.group] + '’s row. This row isn’t used.') + '">Follows ' + esc(asst[r.group]) + '’s row (not used)</div>' : '') + '</td>';
    // 2.95.2 (R-118 step 6 release 4c, 2434; 1/4: "a wide table of selects and numbers, nothing stands out"): the hours you change are their
    // own short table first (positions only: an assistant seat's row isn't used); when positions open, shadowing and year 1 seniors fold
    // under one group with every row as before (an assistant seat's hours are not on screen: the app doesn't use them)
    const levels = rows.filter(r => !asst[r.group]).map(r => '<tr>' + name(r) + '<td>' + num(r, 'Intermediate Hours', 0.5, 200) + '</td><td>' + num(r, 'Advanced Hours', 0.5, 400) + '</td>' +
      '<td><label class="cbx"><input type="checkbox" data-change="ruleCheck" data-group="' + esc(r.group) + '" data-k="Training Counts"' + (r.training ? ' checked' : '') + ' aria-label="' + esc(r.group) + ' training counts"></label></td></tr>').join('');
    const body = rows.map(r => '<tr' + (asst[r.group] ? ' class="rule-asst"' : '') + '>' + name(r) +
      '<td>' + rc(r, 'Unlocked By', '<select class="sel sm" style="min-width:200px" data-change="ruleField" data-group="' + esc(r.group) + '" data-k="Unlocked By" aria-label="' + esc(r.group) + ' opens">' + [['Start', 'From the start'], ['Camera Intermediate', 'Intermediate on cameras'], ['Camera rotation', 'Every camera worked']].map(([v, l]) => opt(v, l, r.unlockedBy)).join('') + '</select>') + '</td>' +
      '<td>' + num(r, 'Unlocked From Year', 1, 9) + '</td><td>' + num(r, 'Shadows First', 1, 9) + '</td>' +
      '<td>' + rc(r, 'Shadow Priority', '<select class="sel sm" style="min-width:130px" data-change="ruleField" data-group="' + esc(r.group) + '" data-k="Shadow Priority" aria-label="' + esc(r.group) + ' shadow priority">' + [[0, "Don't suggest"], [1, 'Low'], [2, 'Medium'], [3, 'High']].map(([v, l]) => opt(v, l, r.priority)).join('') + '</select>') + '</td>' +
      '<td>' + rc(r, 'Shadow From Roles', Views.setup.shadowFromSelect(r)) + '</td>' +
      '<td>' + rc(r, 'Seniors Open', '<select class="sel sm" style="min-width:170px" data-change="ruleField" data-group="' + esc(r.group) + '" data-k="Seniors Open" aria-label="' + esc(r.group) + ' for year 1 seniors">' + [['Same', 'Same as everyone'], ['Camera Intermediate', 'Once Intermediate on cameras'], ['End of year', 'End of year']].map(([v, l]) => opt(v, l, r.seniors)).join('') + '</select>') + '</td></tr>').join('');
    const rot = M.roles.filter(r => r.active && !C.isTrainRole(r.key));
    return this.panel('Skill rules', 'How positions open up and when levels rise',
      CELL.hint() + '<div class="scroll-x" data-keep="rules-levels"><table class="tbl" data-rules-levels><thead><tr><th>Position</th><th class="set-first-h">Intermediate at (h)</th><th class="set-first-h">Advanced at (h)</th><th>Training counts</th></tr></thead><tbody>' + levels + '</tbody></table></div>' +
      SETUPNAV.more('sk-open', 'When positions open, shadowing and year 1 seniors',
      '<div class="scroll-x" data-keep="rules"><table class="tbl" data-rules-open><thead><tr><th>Position</th><th>Opens</th><th>Or in year</th><th>Shadows first</th><th>Suggest shadowing</th><th title="Live hours in this slot count as shadowing the position. Positions with one are never suggested as a shadow from other slots.">Learned by working</th><th title="Year 1 students in 12th grade">Year 1 seniors</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="grid-2" style="margin-top:16px"><div class="field">Camera rotation <span class="hint">Year 1s work all of these before other positions open</span><div class="row" style="gap:4px 12px">' +
        rot.map(r => '<label class="check"><input type="checkbox" data-change="rotRole" data-role="' + esc(r.key) + '"' + (M.rotation.indexOf(r.key) >= 0 ? ' checked' : '') + '>' + esc(r.short) + '</label>').join('') + '</div></div>' +
      '<label class="field">Shadow weight <span class="hint">How much a shadow hour counts toward Intermediate (0–1)</span><input class="inp" type="number" min="0" max="1" step="0.1" value="' + esc(S['Shadow Weight'] === undefined || S['Shadow Weight'] === '' ? '1' : S['Shadow Weight']) + '" data-change="setting" data-k="Shadow Weight" data-fid="set-sw"></label></div>' +
      '<label class="field" style="margin-top:12px;max-width:340px">“End of year” opens on <span class="hint">For year 1 seniors (12th grade). Blank = Apr 1</span><input class="inp" type="date" value="' + esc(String(S['Senior Fast Track From'] || '').slice(0, 10)) + '" data-change="setting" data-k="Senior Fast Track From" data-fid="set-sff" aria-label="Senior end-of-year date"></label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-change="settingBool" data-k="Count Unrecorded Shifts"' + (String(S['Count Unrecorded Shifts'] || 'TRUE').toUpperCase() !== 'FALSE' ? ' checked' : '') + '>Count finished shifts with no attendance as worked (turn off once you record attendance every time)</label>') +
      '<details class="set-how" data-set-how="skills"><summary>How levels rise</summary><div class="note">Experience = live hours in each position (from the crew, corrected by attendance and the Work Log), plus training and scrimmage hours where Training counts is ticked. Shadow hours count toward Intermediate at the shadow weight, never toward Advanced. <b>Levels:</b> Unavailable (not open yet) · Open (can start learning) · Novice · Intermediate · Advanced. <b>Learned by working</b> makes a slot an assistant seat of the position (Camera 5 Assistant for Camera 5, Camera Assistant 1 and 2 for Camera): a turn there is a turn on that position (the first one also its shadow), on a training day a shadow only, and the seat has no level or board column of its own; that position is never suggested as a shadow from any other slot. Clear it to make the slot its own position again. Levels only rise on their own; set or pin one on Crews › Skills › Skills board. Year 2 opens every position (Or in year). <b>Year 1 seniors</b> can open positions early, and on low-stakes shifts (event types you mark Yes in Settings › Crews › Event types) auto-fill gives them first chance at positions they have not tried.</div></details>',
      '<button class="btn sm ghost" data-act="resetRules">Reset to default</button><button class="btn sm" data-act="goPeople" data-v="skills">Open the Skills board</button>');
  },
  /** "Learned by working" as a pick list of roles, not codes. */
  shadowFromSelect(r) {
    const M = App.M, roles = M.roles.filter(x => x.active && !C.isTrainRole(x.key) && x.group !== r.group);
    const cur = Views.setup.roleOrder(r.shadowFrom).join(',');
    // Whole groups first ("Any Camera Assistant"), then single roles.
    const groups = []; roles.forEach(x => { if (groups.indexOf(x.group) < 0 && roles.filter(y => y.group === x.group).length > 1) groups.push(x.group); });
    const choices = [['', 'Nothing']].concat(groups.map(g => [roles.filter(x => x.group === g).map(x => x.key).join(','), 'Any ' + g])).concat(roles.map(x => [x.key, x.name]));
    if (cur && !choices.some(c => c[0] === cur)) choices.push([cur, r.shadowFrom.map(k => H.role(k).name).join(' or ')]);
    return '<select class="sel sm" style="min-width:190px" data-change="ruleField" data-group="' + esc(r.group) + '" data-k="Shadow From Roles" aria-label="' + esc(r.group) + ' learned by working">' +
      choices.map(c => opt(c[0], c[1], cur)).join('') + '</select>';
  },
  roleOrder(keys) { const M = App.M; return keys.filter(k => M.roleByKey[k]).sort((a, b) => M.roles.indexOf(M.roleByKey[a]) - M.roles.indexOf(M.roleByKey[b])); },
  ruleVal(r, k) { return { 'Unlocked From Year': r.fromYear >= 99 ? '' : r.fromYear, 'Shadows First': r.shadowsFirst, 'Intermediate Hours': r.readyH, 'Advanced Hours': r.leadH }[k]; },

  /* ---------------- prep templates */
  tasks() {
    const M = App.M, rows = (M.db['Task Templates'] || []).slice().sort((a, b) => String(a['Event Type']).localeCompare(b['Event Type']) || (+b['Days Before'] || 0) - (+a['Days Before'] || 0));
    return this.panel('Event prep checklist', 'Checklist items added to every new event',
      '<p class="muted swipe-hint">Swipe the table sideways for Days before, Show on Today from and Active.</p>' +  // 2.99.0 (5-second test): on a phone only
      CELL.hint() + '<div class="scroll-x"><table class="tbl"><thead><tr><th>Event type</th><th>Task</th><th>Days before</th><th>Show on Today from</th><th>Active</th><th></th></tr></thead><tbody>' +
      // R-136 part 4 (decisions 3437–3450): each box reads as plain text; a click (or a key) opens it (CELL.box, app-base.js)
      rows.map(r => { const tc = (k, label, box) => CELL.box(box, { label: label + ', ' + (r.Task || 'a task'), table: 'Task Templates', fid: 'tpl-' + k + '-' + r['Template Key'] });
        return '<tr><td>' + tc('type', 'Event type', '<select class="sel sm" data-change="tplField" data-key="' + esc(r['Template Key']) + '" data-k="Event Type" aria-label="Event type">' + Object.keys(M.types).map(t => opt(t, t, r['Event Type'])).join('') + '</select>') + '</td>' +
        '<td>' + tc('task', 'Task', '<input class="inp sm" style="min-width:260px" value="' + esc(r.Task) + '" data-change="tplField" data-key="' + esc(r['Template Key']) + '" data-k="Task" aria-label="Task">') + '</td>' +
        '<td>' + tc('days', 'Days before', '<input class="inp sm" type="number" min="0" style="width:72px" value="' + esc(r['Days Before']) + '" data-change="tplField" data-key="' + esc(r['Template Key']) + '" data-k="Days Before" aria-label="Days before">') + '</td>' +
        '<td>' + tc('sf', 'Show on Today from', this.showFromSel(r)) + '</td>' +
        '<td><label class="cbx"><input type="checkbox" data-change="tplCheck" data-key="' + esc(r['Template Key']) + '"' + (C.bool(r.Active) ? ' checked' : '') + ' aria-label="Active"></label></td>' +
        '<td><button class="icon-btn sm" data-act="tplDel" data-key="' + esc(r['Template Key']) + '" aria-label="Remove" title="Remove">' + icon('minus', 'ico-sm') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="note" style="margin-top:12px">Your checklist for each event of the type, due this many days before it. Show on Today from sets how early a task appears in Today › Needs you. These starting tasks are suggestions; edit them to match how you work.</div>',
      '<button class="btn sm" data-act="addTpl">' + icon('plus') + 'Add task</button>');
  },

  /** 2.99.0 (R-130 part 2, 2531): the task's Show from pick; a number typed in the Sheet that isn't a choice shows as itself. */
  showFromSel(r) {
    const sf = r['Show From'], cur = typeof sf === 'boolean' || !String(sf === null || sf === undefined ? '' : sf).trim() || !isFinite(Number(sf)) || Number(sf) > 365 ? '' : String(Math.max(0, Math.round(Number(r['Show From'])))), ch = C.SHOW_FROM_CHOICES.slice(), fold = C.prefOptions(App.M.settings).todoFold;
    ch[0] = ['', fold ? 'Usual: ' + plural(fold, 'day') + ' before' : 'Usual: all month'];  // 2.99.0 (5-second test): Usual says what it means (Settings › General › Today and Needs you)
    if (cur !== '' && !ch.some(x => x[0] === cur)) ch.push([cur, plural(+cur, 'day') + ' before']);
    return '<select class="sel sm" data-change="tplField" data-key="' + esc(r['Template Key']) + '" data-k="Show From" data-fid="tpl-sf-' + esc(r['Template Key']) + '" aria-label="Show on Today from" title="How early this task appears in Today › Needs you; until then it waits under later. Usual follows Settings › General › Today and Needs you">' + ch.map(x => opt(x[0], x[1], cur)).join('') + '</select>';
  },

  /* ---------------- To-do (2.11.0, R-19) */
  todo() {
    const M = App.M, tasks = C.todoTasks(Store.work), o = C.todoOptions(M.settings), today = M.now.slice(0, 10);
    const days = Array.from({ length: 31 }, (_, i) => [String(i + 1), String(i + 1)]).concat([['Last', 'Last day']]);
    const wk = C.WEEKDAY_NAMES.map(d => [d, d]);
    // R-136 part 4 (decisions 3437–3450): each box reads as plain text; a click (or a key) opens it (CELL.box, app-base.js)
    const nameOf = {}; tasks.forEach(t => { nameOf[t.key] = t.task; });
    const tc = (box, key, label, fid) => CELL.box(box, { label: label + ', ' + (nameOf[key] || 'a task'), table: 'To-do Tasks', fid });
    const sel = (k, key, list, cur, label, fid) => tc('<select class="sel sm" data-change="tdField" data-key="' + esc(key) + '" data-k="' + esc(k) + '" aria-label="' + esc(label) + '">' + list.map(x => opt(x[0], x[1], cur)).join('') + '</select>', key, label, fid || 'td-' + k.replace(/\W+/g, '') + '-' + key);
    const yearDate = t => { const m = /^(\d{1,2})-(\d{1,2})$/.exec(t.day); if (!m) return ''; const y = +m[1] >= 7 ? M.season : M.season + 1; return y + '-' + C.pad(+m[1]) + '-' + C.pad(+m[2]); };
    const when = t => {
      const k = t.key;
      if (t.repeats === 'Every month') return sel('Day', k, days, /^last$/i.test(t.day) ? 'Last' : String(Math.max(1, Math.min(31, Number(t.day) || 1))), 'Day of the month', 'td-d-' + k);
      if (t.repeats === 'Every few weeks') return sel('Every', k, [[1, 'every week'], [2, 'every 2 weeks'], [3, 'every 3 weeks'], [4, 'every 4 weeks']], t.every, 'How often', 'td-e-' + k) + ' on ' + sel('Day', k, wk, C.WEEKDAY_NAMES[C.dayIndex(t.day)], 'Weekday') +
        ' ' + tc('<input class="inp sm" type="date" style="width:150px" value="' + esc(t.starts) + '" data-change="tdField" data-key="' + esc(k) + '" data-k="Starts" aria-label="Count from" title="Count the weeks from this day">', k, 'Count from', 'td-s-' + k);
      if (t.repeats === 'Weeks after shifts') return sel('Day', k, wk, C.WEEKDAY_NAMES[C.dayIndex(t.day)], 'Weekday', 'td-d-' + k);
      if (t.repeats === 'Every semester') return '<span class="row" style="gap:4px;flex-wrap:nowrap;align-items:center">' + tc('<input class="inp sm" type="number" min="0" max="120" style="width:72px" value="' + esc(t.daysBefore) + '" data-change="tdField" data-key="' + esc(k) + '" data-k="Days Before" aria-label="Days before">', k, 'Days before', 'td-b-' + k) + ' <span class="muted" style="white-space:nowrap">days before</span></span>';
      if (t.repeats === 'Once a year') return tc('<input class="inp sm" type="date" style="width:150px" value="' + esc(yearDate(t)) + '" data-change="tdYearDate" data-key="' + esc(k) + '" aria-label="Date">', k, 'Date', 'td-y-' + k);
      return tc('<input class="inp sm" type="date" style="width:150px" value="' + esc(/^\d{4}-\d{2}-\d{2}$/.test(t.day) ? t.day : '') + '" data-change="tdField" data-key="' + esc(k) + '" data-k="Day" aria-label="Date">', k, 'Date', 'td-o-' + k);
    };
    const autoList = [['', 'You tick it'], ['posted', 'Next month posted'], ['forms', 'Next month on the forms'], ['notices', 'No skill notices waiting'], ['health', 'Data check clear'], ['boxcast', 'Semester in BoxCast']];
    const goList = C.TODO_GO.map(g => [g[0], g[1].replace(/^(Export|Setup|Settings › Crews|People) › /, '')]);
    const rows = tasks.map(t => '<tr' + (t.active ? '' : ' class="off"') + ' data-td="' + esc(t.key) + '"><td class="st-full" data-l="Task">' + tc('<input class="inp sm" style="min-width:230px" value="' + esc(t.task) + '" data-change="tdField" data-key="' + esc(t.key) + '" data-k="Task" aria-label="Task">', t.key, 'Task', 'td-t-' + t.key) + '</td>' +
      '<td data-l="Repeats">' + tc('<select class="sel sm" data-change="tdRepeats" data-key="' + esc(t.key) + '" aria-label="Repeats">' + C.TODO_REPEATS.map(r => opt(r, r, t.repeats)).join('') + '</select>', t.key, 'Repeats', 'td-r-' + t.key) + '</td>' +
      '<td class="st-full" data-l="When"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + when(t) + '</div><div class="muted" style="font-size:13px;margin-top:2px">' + esc(C.todoWhen(t)) + '</div></td>' +
      '<td data-l="Go opens">' + sel('Go', t.key, goList, t.go, 'Go opens') + '</td>' +
      '<td data-l="Ticks itself" title="' + esc(t.auto ? 'Ticked by the app when ' + C.TODO_AUTO[t.auto] : 'You tick it') + '">' + sel('Auto', t.key, autoList, t.auto, 'Ticks itself') + '</td>' +
      '<td class="st-end" data-l="On the To-do"><label class="cbx"><input type="checkbox" data-change="tdCheck" data-key="' + esc(t.key) + '"' + (t.active ? ' checked' : '') + ' aria-label="On"></label></td>' +
      '<td class="st-end"><button class="icon-btn sm" data-act="tdDel" data-key="' + esc(t.key) + '" aria-label="Remove ' + esc(t.task) + '" title="Remove">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('');
    const mine = this.panel('Your to-do', 'Your tasks on Home’s To-do and in the weekly email',
      CELL.hint() + '<div class="scroll-x"><table class="tbl td-set stack-sm"><thead><tr><th>Task</th><th>Repeats</th><th>When</th><th title="The button on the To-do that opens where you do it">Go opens</th><th title="The app ticks it when it can see it is done">Ticks itself</th><th>On</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="empty">No tasks yet.</td></tr>') + '</tbody></table></div>' +
      '<div class="note" style="margin-top:12px">One-off tasks you add on Home show here too (Repeats: One time). Unfinished ones roll over to the next month until you tick or skip them; weekly ones never pile up. Your ticks are per school year.</div>',
      '<button class="btn sm" data-act="tdAdd">' + icon('plus') + 'Add task</button>');
    const show = (tab, ui, to, label) => '<button class="btn xs" data-act="go" data-tab="' + esc(tab) + '"' + Object.keys(ui).map(k => ' data-ui-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()) + '="' + esc(ui[k]) + '"').join('') + (to ? ' data-to="' + esc(to) + '"' : '') + '>' + esc(label || 'Show me') + '</button>';
    const app = this.panel('Added by the app', 'You don’t write these; they come from the rest of the app',
      '<div class="scroll-x"><table class="tbl stack-sm td-app"><thead><tr><th>Item</th><th>When</th><th>Ticks itself</th><th>Change it</th></tr></thead><tbody>' +
      '<tr><td class="st-full"><b>Event prep</b></td><td data-l="When">Each event’s prep tasks, due the days before set per event type</td><td data-l="Ticks itself">No: tick it here or on the event</td><td data-l="Change it">' + show('setup', { setupView: 'tasks' }, '', 'Settings › Crews › Event prep checklist') + '</td></tr>' +
      '<tr><td class="st-full"><b>Attendance</b></td><td data-l="When">The day after each shift with students not recorded</td><td data-l="Ticks itself">When every student on the crew has attendance</td><td data-l="Change it">' + show('events', {}, '', 'Events') + '</td></tr>' +
      '<tr><td class="st-full"><b>Field trip forms</b></td><td data-l="When">' + plural(o.tripDays, 'day') + ' before each shift that needs a district form (change it below)</td><td data-l="Ticks itself">When every request for the shift is exported and unchanged</td><td data-l="Change it">' + show('export', { exportView: 'trips' }, '', 'Field trips') + '</td></tr>' +
      '<tr><td class="st-full"><b>Sponsor ads</b></td><td data-l="When">' + plural(o.adDays, 'day') + ' before each game with sponsor ads (change it below)</td><td data-l="Ticks itself">When every ad on the game is ready: ad copy, file, approved</td><td data-l="Change it">' + show('e-sponsors', {}, '', 'Sponsors') + '</td></tr>' +
      // 2.55.0 (R-78 part 2, decisions 1586–1594)
      '<tr><td class="st-full"><b>Open seats</b></td><td data-l="When">' + plural(o.seatDays, 'day') + ' before a crew shift with open seats (change it below)</td><td data-l="Ticks itself">When every seat is filled</td><td data-l="Change it">' + show('schedule', {}, '', 'Schedule') + '</td></tr>' +
      '<tr><td class="st-full"><b>Nobody has this game yet</b></td><td data-l="When">' + plural(o.signDays, 'day') + ' before an offered independent game with no sign-up (below)</td><td data-l="Ticks itself">When someone signs up, or you stop offering it</td><td data-l="Change it">' + show('i-signups', {}, '', 'Independent › Sign-ups') + '</td></tr>' +
      '<tr><td class="st-full"><b>Ask for the script</b></td><td data-l="When">' + plural(o.scriptDays, 'day') + ' before a crew event whose contact sends a script (below)</td><td data-l="Ticks itself">When a script is attached to the event</td><td data-l="Change it">' + show('hm-contacts', {}, '', 'People › Contacts') + '</td></tr>' +
      '<tr><td class="st-full"><b>Students who haven’t answered</b></td><td data-l="When">The 22nd, for next month’s shifts on a form</td><td data-l="Ticks itself">When everyone answered; gone when the month starts</td><td data-l="Change it">' + show('availability', { availView: 'responses' }, '', 'Availability') + '</td></tr>' +
      '<tr><td class="st-full"><b>Monthly backup didn’t run</b></td><td data-l="When">Only when the monthly backup fails (it makes itself on the 1st)</td><td data-l="Ticks itself">When the next monthly backup works</td><td data-l="Change it">' + show('hm-settings', { hmSet: 'backup' }, '', 'Backup and move') + '</td></tr>' +
      '<tr><td class="st-full"><b>Count Inventory</b></td><td data-l="When">Aug 1, when Inventory has places</td><td data-l="Ticks itself">When every place is counted this school year</td><td data-l="Change it">' + show('v-items', {}, '', 'Inventory › Items') + '</td></tr>' +
      '<tr><td class="st-full"><b>New school year</b></td><td data-l="When">A week after the rollover (or the day before the first training day): the checklist’s steps, Ask for dates and the head coaches</td><td data-l="Ticks itself">When each step is done (the same ticks as Home’s checklist)</td><td data-l="Change it">' + show('home', {}, '', 'Home') + '</td></tr>' +
      '<tr><td class="st-full"><b>Start the year-end checklist</b></td><td data-l="When">Jul 15</td><td data-l="Ticks itself">When next school year is started (the rollover)</td><td data-l="Change it">' + show('hm-settings', { hmSet: 'year' }, '', 'School calendar') + '</td></tr>' +
      '<tr><td class="st-full"><b>Hiring steps</b></td><td data-l="When">Dates count from Settings › Hiring › Season and dates<br><label class="check"><input type="checkbox" data-change="todoSetting" data-k="To-do Hiring On Home"' + (o.hiringOnHome ? ' checked' : '') + ' title="Also in Settings › Hiring › Hiring steps">Show hiring steps on Home</label></td><td data-l="Ticks itself">Many: each says when</td><td data-l="Change it">' + show('h-setup', { hSetup: 'todo' }, '', 'Settings › Hiring › Hiring steps') + '</td></tr>' +
      '</tbody></table></div>' +
      '<label class="field" style="max-width:360px;margin-top:12px">Field trip forms: days before the shift<span class="hint">When the To-do asks for each district field trip form (1–60)</span><input class="inp sm" type="number" min="1" max="60" style="width:96px" value="' + o.tripDays + '" data-change="todoSetting" data-k="To-do Field Trip Days" data-fid="td-tripdays"></label>' +
      '<label class="field" style="max-width:360px;margin-top:12px">Sponsor ads: days before the game<span class="hint">When the To-do asks you to check each game’s sponsor ads (1–30)</span><input class="inp sm" type="number" min="1" max="30" style="width:96px" value="' + o.adDays + '" data-change="todoSetting" data-k="To-do Sponsor Ads Days" data-fid="td-addays"></label>' +
      [[C.TODO_SEAT_DAYS, 'Open seats: days before the shift', 'When the To-do asks you to fill a shift’s open seats (1–30)', o.seatDays, 'td-seatdays'], [C.TODO_SIGN_DAYS, 'Nobody has this game yet: days before the game', 'When the To-do tells you an offered game has no sign-up (1–30)', o.signDays, 'td-signdays'],
        [C.TODO_SCRIPT_DAYS, 'Ask for the script: days before the event', 'When the To-do asks you to ask the contact for the script (1–30)', o.scriptDays, 'td-scriptdays'],
        [C.BOARD_DAYS_KEY, 'Load the display: school days before the event', 'When the To-do asks you to load an event’s media; weekends and holidays don’t count (1–30)', C.boardDays(App.M.settings), 'td-boarddays']].map(f =>  // 2.67.0 (R-88, 1871)  // 2.55.0
        '<label class="field" style="max-width:360px;margin-top:12px">' + esc(f[1]) + '<span class="hint">' + esc(f[2]) + '</span><input class="inp sm" type="number" min="1" max="30" style="width:96px" value="' + f[3] + '" data-change="todoSetting" data-k="' + esc(f[0]) + '" data-fid="' + esc(f[4]) + '"></label>').join('') + (o.started ? '<div class="muted" style="font-size:13px;margin-top:8px">The To-do started on ' + esc(C.fmtDate(o.started, { year: true })) + ': nothing older shows as overdue.</div>' : ''));
    return mine + app;
  },

  /* ---------------- school year + rollover */
  year() {
    const M = App.M, years = (M.db['School Years'] || []).slice().sort((a, b) => String(b['School Year']).localeCompare(a['School Year']));
    const active = App.boot.activeYear, next = C.nextYearName(active);
    const list = '<div class="scroll-x"><table class="tbl"><thead><tr><th>School year</th><th>Status</th><th>Season start</th><th>Archive copy</th><th></th></tr></thead><tbody>' + years.map(y =>
      '<tr><td><b>' + esc(y['School Year']) + '</b></td><td>' + tag(y.Status, y.Status === 'Active' ? 'ok' : y.Status === 'Closed' ? 'outline' : 'warn') + '</td><td>' + esc(y['Season Start Year']) + '</td>' +
      '<td>' + (y['Archive URL'] && /^https?:/.test(y['Archive URL']) ? '<a href="' + esc(y['Archive URL']) + '" target="_blank" rel="noopener">Open</a>' : '<span class="muted">' + esc(y['Archive URL'] || '—') + '</span>') + '</td>' +
      '<td>' + (y['School Year'] !== App.viewYear ? '<button class="btn xs" data-act="viewYear" data-v="' + esc(y['School Year']) + '">Open</button>' : tag('Viewing', 'info')) + '</td></tr>').join('') + '</tbody></table></div>';
    const how = '<ol style="margin:0;padding-left:16px;line-height:1.6"><li><b>Archive:</b> a read-only copy of the whole workbook is saved to Drive and linked here.</li><li><b>Close</b> ' + esc(active) + '. Its data stays in this workbook, viewable from the year menu, but it can’t be edited.</li>' +
      '<li><b>Roster:</b> seniors (graduating ' + esc(active.slice(5)) + ') become Graduated; everyone else carries over with grade and program year advanced automatically.</li>' +
      '<li><b>Calendar:</b> the events that roll over (training, ceremonies, tournaments, unstaffed events; each event’s or type’s <b>Rolls over next year</b>) are copied as <i>tentative</i> with their shifts, contacts, notes, prep checklist, media (no files) and run of show (not football): on the same date when its Rolls over says Same date, otherwise with no date until you set it (the district calendar’s Check now offers dates). Football, scrimmages and independent games come from the calendar links.</li>' +
      '<li><b>Hiring:</b> your hiring dates and the PCF start date move a year; hiring steps you added come along, unticked.</li>' +
      '<li><b>Stays as it is:</b> ' + esc(C.ROLL_CARRIED.slice(2).join(', ')) + '. Sponsors’ ads are by school year: Check returning sponsors is on the To-do.</li>' +
      '<li><b>Afterwards:</b> the New school year checklist on Home: confirm dates (the To-do asks each contact), add football, check the school calendar, then build the ' + esc(next) + ' forms.</li></ol>';  // 2.75.0 (R-95, 1990)
    const S = App.M.settings, yk = App.viewYear, cd = C.classDays(App.M);
    // 2.21.0 (decision 645): the school calendar in one place: the school year's own first and last day, the days of classes and the school holidays.
    const yr = (M.db['School Years'] || []).find(r => r['School Year'] === yk) || {}, ro = App.readOnly() ? ' disabled' : '';
    const classes = this.panel('School calendar', 'School days for the event checks, field trips, school-day games, kit due dates and the hiring timers',
      '<div class="grid-2"><label class="field">School year starts <span class="hint">The calendar and the calendar-link import cover this range. Blank = Aug 1</span><input class="inp" type="date" value="' + esc(String(yr['First Day'] || '').slice(0, 10)) + '" data-change="schoolYearDay" data-k="First Day" data-fid="set-year-from"' + ro + '></label>' +
      '<label class="field">School year ends <span class="hint">Blank = Jul 31</span><input class="inp" type="date" value="' + esc(String(yr['Last Day'] || '').slice(0, 10)) + '" data-change="schoolYearDay" data-k="Last Day" data-fid="set-year-to"' + ro + '></label>' +
      '<label class="field">First day of classes <span class="hint">Days of classes. Blank = the school year’s first day</span><input class="inp" type="date" value="' + esc(S['First Day of Classes: ' + yk] || '') + '" data-change="classDay" data-k="First Day of Classes: ' + esc(yk) + '" data-fid="set-classes-from"></label>' +
      '<label class="field">Last day of classes <span class="hint">Days of classes. Blank = the school year’s last day</span><input class="inp" type="date" value="' + esc(S['Last Day of Classes: ' + yk] || '') + '" data-change="classDay" data-k="Last Day of Classes: ' + esc(yk) + '" data-fid="set-classes-to"></label></div>' +
      this.holidays(S, ro) + this.district(S, ro) +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Weekdays from ' + esc(cd.from ? C.fmtDate(cd.from, { year: true }) : '?') + ' to ' + esc(cd.to ? C.fmtDate(cd.to, { year: true }) : '?') + ' count as school days, except the school holidays. An event whose work starts before the last bell (Settings › General › School calendar › Bell schedule) on a school day needs a field trip form; a game filmed on its own is a school-day game the same way (Settings › Independent › School-day games).</p>');
    return this.panel('School years', 'Each year is its own season. Switch years from the menu at the top.', list) + classes +
      (App.viewYear === active ? this.panel('Start ' + esc(next), 'When this season is over (usually June or July)', '<div class="stack">' + how + this.wizard() + '</div>') : '');
  },
  wizard() {
    const M = App.M, ro = App.ui.ro || { step: 0 };
    const steps = ['Check', 'Archive', 'Roster', 'Skills', 'Calendar', 'Start'];
    const bar = '<div class="wizard-steps">' + steps.map((s, i) => '<span class="' + (i === ro.step ? 'on' : i < ro.step ? 'done' : '') + '">' + (i + 1) + '. ' + s + '</span>').join('') + '</div>';
    if (!ro.started) return '<div class="row"><button class="btn primary" data-act="roStart">' + icon('archive') + 'Start the year-end checklist</button><span class="muted" style="font-size:14px">Nothing changes until the last step.</span></div>';
    const nav = (canNext, nextLabel) => '<div class="row" style="margin-top:8px">' + (ro.step ? '<button class="btn" data-act="roStep" data-d="-1">Back</button>' : '') + '<button class="btn" data-act="roCancel">Cancel</button><span class="grow"></span>' +
      (ro.step < 5 ? '<button class="btn primary" data-act="roStep" data-d="1"' + (canNext ? '' : ' disabled') + '>' + (nextLabel || 'Next') + '</button>' : '') + '</div>';
    let body = '';
    if (ro.step === 0) {
      const confs = this.yearConflicts(), conf = confs.length, past = confs.filter(c => c.past).length;
      const trips = FT.all().filter(r => r.date < M.now.slice(0, 10) && ['Submitted', 'Approved', 'Not needed'].indexOf(r.status) < 0).length;
      const unrec = C.hoursReport(M, '').reduce((t, r) => t + Math.max(0, r.unrecorded), 0);
      const upcoming = M.activeShifts.filter(s => C.notOver(M, s)).length;
      const checks = [[!Store.pending.size, Store.pending.size ? plural(Store.pending.size, 'unsaved change') + '. Save first.' : 'Everything is saved.'],
        [!upcoming, upcoming ? plural(upcoming, 'shift is', 'shifts are') + ' still upcoming this season.' : 'No shifts left this season.'],
        [!unrec, unrec ? plural(unrec, 'past shift has', 'past shifts have') + ' no attendance recorded (hours reports will show scheduled hours).' : 'Attendance is complete.'],
        [!conf, conf ? plural(conf, 'unresolved conflict') + ' (' + [past ? past + ' on past shifts' : '', conf - past ? (conf - past) + ' upcoming' : ''].filter(Boolean).join(', ') + '): a scheduled student who said Not available, or is on two overlapping shifts.' : 'No unresolved conflicts.', conf ? 'conf' : ''], [!trips, trips ? plural(trips, 'past field trip request') + ' never marked Submitted, Approved or Not needed.' : 'Field trip requests are all marked.'],
        (() => { const k = C.yearEndKitsOut(M);  // 2.75.0 (R-95, 1988): kits are kept by school year: chase them before it closes
          return [!k.length, k.length ? plural(k.length, 'kit is', 'kits are') + ' still out: ' + k.map(x => x.label + (x.who ? ' (' + x.who + ')' : '') + (x.due ? ', due ' + C.fmtDate(x.due, { weekday: false }) : '')).join('; ') + '. Kits are kept by school year, so after the rollover these drop off the late-kit list.' : 'No kits or lent gear still out.', k.length ? 'kits' : '']; })(),
        ...(() => { const h = C.highlightPassCheck(M); return h.ok ? [] : [[false, h.text, 'hlp']]; })(),  // R-161 part 2 (3194): only while games are left; a warning only
        (() => { const H = App.HM, open = H ? H.applicants.filter(a => !a.closed && !a.hired).length : 0, roster = H ? H.hires.filter(a => !a.studentKey).length : 0;
          return [!open && !roster, (open ? plural(open, 'applicant is', 'applicants are') + ' still undecided in Hiring (Applied to Offer or Waitlist). ' : '') + (roster ? plural(roster, 'hire') + ' not on the roster yet: Hiring › Offers › New hires › Add to roster. ' : '') + (!open && !roster ? 'Hiring is settled: every applicant is decided and every hire is on the roster.' : '')]; })()];
      body = '<div class="stack" style="gap:8px">' + checks.map(([ok, t, more]) => '<div class="row">' + (ok ? tag('OK', 'ok') : tag('Check', 'warn')) + '<span>' + esc(t) + '</span>' +
          (more === 'conf' ? '<button class="btn xs" data-act="roShowConf">' + (ro.showConf ? 'Hide them' : 'Show them') + '</button>' : more === 'kits' ? '<button class="btn xs" data-act="go" data-tab="v-items">Inventory</button><button class="btn xs ghost" data-act="go" data-tab="i-equipment">Independent</button>' : more === 'hlp' ? '<button class="btn xs" data-act="hlpOpen" data-fid="ro-hlp">Open the pass</button>' : '') + '</div>' + (more === 'conf' && ro.showConf ? this.yearConflictList(confs) : '')).join('') + '</div>' +
        '<p class="muted" style="margin:0;font-size:14px">Warnings don’t block the rollover; they are reminders for the archive.</p>' + nav(!Store.pending.size, 'Next: archive');
    } else if (ro.step === 1) {
      body = '<p style="margin:0">Make a read-only copy of the whole workbook for ' + esc(M.year) + ' before anything changes. This is your backup and permanent record.</p>' +
        (ro.archive ? '<div class="note ' + (ro.archiveWarn ? 'warn' : 'ok') + '">' + icon(ro.archiveWarn ? 'warn' : 'check') + ' ' + esc(ro.archiveWarn || (ro.archiveUrl ? 'Archive copy saved.' : ro.archive)) + (ro.archiveUrl && /^https:/.test(ro.archiveUrl) ? ' <a href="' + esc(ro.archiveUrl) + '" target="_blank" rel="noopener">Open it</a>' : '') + '</div>' :
          ro.archiving ? '<div class="ro-progress" role="progressbar" aria-busy="true" aria-label="Making the archive copy"><div class="ro-bar"><i></i></div><div class="row" style="gap:8px"><span class="spin" aria-hidden="true"></span><span>Making the archive copy of the whole workbook… This usually takes 20 seconds to a minute. Keep this page open.</span><span class="muted tnum" id="roElapsed">' + Math.round((Date.now() - ro.archiving) / 1000) + ' s</span></div></div>' :
          '<button class="btn primary" data-act="roArchive">' + icon('archive') + 'Make archive copy</button>') +
        '<label class="check"><input type="checkbox" data-change="roSkipArchive"' + (ro.skipArchive ? ' checked' : '') + '>Skip (I already made a copy with File › Make a copy)</label>' + nav(!!(ro.archive || ro.skipArchive));
    } else if (ro.step === 2) {
      const endYear = +M.year.slice(5);
      const studs = M.students.filter(s => s.active);
      const keep = ro.keep || {};
      const inc = M.students.filter(s => s.status === 'Incoming' && !(s.first && s.first > endYear));
      body = '<p style="margin:0">Students graduating in ' + endYear + ' or earlier become <b>Graduated</b>. Untick anyone staying another year.' + (inc.length ? ' New hires (' + esc(inc.map(s => s.name).join(', ')) + ') become <b>Active</b>.' : '') + '</p><div class="scroll-x"><table class="tbl"><thead><tr><th>Student</th><th>Graduation year</th><th>Next year</th></tr></thead><tbody>' +
        studs.map(s => { const grad = s.grad && s.grad <= endYear; const leaving = grad && !keep[s.key];
          return '<tr><td><b>' + esc(s.name) + '</b> <span class="muted">' + esc(s.school) + '</span></td><td>' + esc(s.grad || '—') + '</td><td>' + (grad ? '<label class="check"><input type="checkbox" data-change="roKeep" data-student="' + esc(s.key) + '"' + (leaving ? ' checked' : '') + '>Graduates</label>' : tag('Returns · grade ' + ((s.grade || 0) + 1) + ', year ' + ((s.year || 0) + 1), 'outline')) + '</td></tr>'; }).join('') + '</tbody></table></div>' + nav(true);
    } else if (ro.step === 3) {
      body = this.skillsReview() + nav(true);
    } else if (ro.step === 4) {
      // 2.40.0 (R-52, decision 1178): the events that roll over, ticked from Rolls over; untick one just for this rollover.
      const pick = this.roPick(), cand = M.events.concat(M.boardEvents || []).filter(e => !e.cancelled && !e.old && !e.independent), groups = {};  // 2.75.0 (R-95, 1978): board only events too
      cand.forEach(e => { (groups[e.type] = groups[e.type] || []).push(e); });
      const n = pick.length, tps = Object.keys(groups).sort((a, b) => (C.typeRollsOver(M, b) - C.typeRollsOver(M, a)) || a.localeCompare(b));
      body = '<p style="margin:0">Copy these events as tentative, with their contacts, notes and prep checklist: on the same date when its <b>Rolls over next year</b> says Same date, otherwise with no date (you set it later). You confirm or set each date later (the To-do asks their contacts); tentative events stay off the forms. Ticked from each event’s <b>Rolls over</b> (Events, or its type in Settings › Crews › Events › Event types). Games and scrimmages start unticked: the calendar link brings next year\'s real schedule.</p>' +
        '<div class="ro-evs">' + tps.map(t => '<div class="ro-ev-g"><b>' + esc(t) + '</b> <span class="muted">' + (C.typeRollsOver(M, t) ? 'rolls over' : 'doesn’t roll over') + '</span>' +
          groups[t].map(e => '<label class="check ro-ev"><input type="checkbox" data-change="roEvent" data-event="' + esc(e.key) + '"' + (pick.indexOf(e.key) >= 0 ? ' checked' : '') + '><span>' + esc(e.name) + ' <span class="muted">' + esc(C.fmtDate(e.date)) + ' → <b>' + esc(C.fmtDate(C.rolloverDate(e, C.rollDateRule(M, e), +C.nextYearName(M.year).slice(0, 4), 364), { year: true })) + '</b>' + (C.rollDateRule(M, e) === 'date' ? ' (same date)' : '') + (C.eventContacts(M, e, 'dates').length ? ' · ' + esc(C.eventContacts(M, e, 'dates').map(c => c.name).join(', ')) : pick.indexOf(e.key) >= 0 ? ' · no contact' : '') + '</span></span></label>').join('') + '</div>').join('') + '</div>' +
        (n ? '<div class="note">' + plural(n, 'event') + ' will be copied.</div>' : '<div class="note">No events will be copied.</div>') + nav(true);
    } else {
      const plan = this.plan();
      const s = plan.summary;
      body = '<dl class="kv"><dt>Close</dt><dd>' + esc(s.from) + '</dd><dt>Open</dt><dd>' + esc(s.to) + '</dd><dt>Graduating</dt><dd>' + (s.graduates.length ? esc(s.graduates.join(', ')) : 'Nobody') + '</dd>' +
        '<dt>Returning</dt><dd>' + plural(s.returning.length, 'student') + '</dd>' + (s.seniorFrom ? '<dt>Senior fast track</dt><dd>From ' + esc(C.fmtDate(s.seniorFrom)) + ' (Settings › Senior Fast Track From, moved a year)</dd>' : '') + (s.trained && s.trained.length ? '<dt>Independent training</dt><dd>' + plural(s.trained.length, 'student') + ' trained at this year’s independent filming training keep Training done (its date is written)</dd>' : '') + '<dt>New hires starting</dt><dd>' + (s.incoming && s.incoming.length ? esc(s.incoming.join(', ')) + ' (Incoming → Active)' : 'Nobody') + '</dd><dt>Applicants</dt><dd>Phones, student IDs and personal emails of students not hired are cleared</dd><dt>Skill levels saved</dt><dd>' + plural(s.skills || 0, 'level') + '</dd><dt>Events copied</dt><dd>' + plural(s.events.length, 'event') + ', ' + plural(s.shifts, 'shift') + ' (tentative)' + [s.rundowns ? plural(s.rundowns, 'run of show') : '', s.buttons ? plural(s.buttons, 'media', 'media') + ' (no files)' : '', s.prep ? plural(s.prep, 'prep task') : ''].filter(Boolean).map(x => ', ' + x).join('') + '</dd>' +
        (s.moved && s.moved.length ? '<dt>Hiring dates</dt><dd>' + esc(s.moved.map(x => x.name.replace(/^Hiring /, '') + ' ' + C.fmtDate(x.from, { weekday: false }) + ' → ' + C.fmtDate(x.to, { weekday: false, year: true })).join(', ')) + '</dd>' : '') +
        (s.hiringSteps ? '<dt>Your hiring steps</dt><dd>' + plural(s.hiringSteps, 'step') + ' you added, unticked, due a year later</dd>' : '') +
        (s.training ? '<dt>Training</dt><dd>' + plural(s.training, 'session') + ' copied to ' + esc(s.to) + ', with their agenda, materials and slides; put them on next year’s events in Extras › Training</dd>' : '') +  // R-166 (2949)
        '<dt>Stays as it is</dt><dd>' + esc(s.carried.join(', ')) + '</dd>' + this.roArchLine(s) + this.roMediaLine(s.to) + this.roGroupLine(s) + this.roHypeLine(s) + this.roDropLine(s.to) + this.roFootLine(s.to) + '</dl>' +  // 2.75.0 (R-95, 1990)  // R-117 part 2 (24b): Media
        '<label class="field">Type <b>' + esc(s.to) + '</b> to confirm<input id="roConfirm" class="inp" autocomplete="off" data-input="roConfirm" data-fid="roConfirm" value="' + esc(ro.confirm || '') + '"></label>' +
        '<div class="row"><button class="btn" data-act="roStep" data-d="-1">Back</button><button class="btn" data-act="roCancel">Cancel</button><span class="grow"></span><button class="btn primary" data-act="roRun"' + (ro.confirm === s.to && ro.media !== undefined ? '' : ' disabled') + '>Start ' + esc(s.to) + '</button></div>';
    }
    return '<div class="panel" style="padding:12px;box-shadow:none;background:var(--surface-3)"><div class="stack">' + bar + body + '</div></div>';
  },
  /** Conflicts the year-end check counts: Not available (not yet decided) and overlapping shifts, past or upcoming. */
  yearConflicts() {
    const M = App.M;
    return C.conflicts(M, {}).filter(c => c.level === 'error' && !c.reviewed).map(c => Object.assign({ past: !!(c.shift && M.shiftByKey[c.shift] && !C.notOver(M, M.shiftByKey[c.shift])) }, c))  // 2.11.0: an upcoming shift with no times is not past
      .sort((a, b) => (M.shiftByKey[a.shift] || {}).start > (M.shiftByKey[b.shift] || {}).start ? 1 : -1);
  },
  yearConflictList(list) {
    const M = App.M, pastNA = list.filter(c => c.past && c.kind === 'unavailable').length;
    return '<div class="ro-conf">' + list.map(c => {
      const sh = M.shiftByKey[c.shift], st = H.stu(c.student);
      const what = c.kind === 'unavailable' ? 'said Not available' + (H.avail(c.student, c.shift).source === 'override' ? ' (you recorded it)' : ' on the form') : c.text;
      return '<div class="conf" style="padding:8px 0">' + dot(c.kind === 'unavailable' ? 'N' : 'R') + '<div class="conf-who"><b>' + esc(st.name) + ' <span style="font-weight:600;color:var(--ink-2)">· ' + esc(H.role(c.role).name) + '</span></b>' +
        '<span>' + (sh ? esc(C.fmtDate(sh.date)) + ' · ' + esc(sh.label) : '') + (c.past ? ' · past' : ' · upcoming') + '</span><span class="muted" style="font-size:13px">' + esc(what) + '</span></div><div class="conf-act">' +
        (c.kind === 'unavailable' ? '<button class="btn xs" data-act="review" data-student="' + esc(c.student) + '" data-shift="' + esc(c.shift) + '" data-d="Keep anyway" title="They worked it anyway (or you are fine with it): stop flagging it">It’s fine</button>' : '') +
        (sh ? '<button class="btn xs ghost" data-act="gotoShift" data-shift="' + esc(sh.key) + '">Open shift</button>' : '') + '</div></div>';
    }).join('') +
      '<div class="row" style="margin-top:8px">' + (pastNA ? '<button class="btn xs" data-act="roKeepPast">Keep all ' + pastNA + ' past ones as they happened</button>' : '') +
      '<button class="btn xs ghost" data-act="roGoDecide">Open Availability › Needs a decision (whole year)</button></div>' +
      '<p class="muted" style="margin:4px 0 0;font-size:13px">These live in Availability › Needs a decision. That page shows upcoming shifts by default; choose <b>Whole year</b> there to see past ones too. It’s fine records that you know (the student worked it, or it was fine); for overlapping shifts, open the shift and take them off one of the two.</p></div>';
  },
  skillsReview() {
    const M = App.M, ro = App.ui.ro || {}, list = this.skillChoices(), groups = App.SK.order;
    const by = {}; list.forEach(x => { (by[x.student] = by[x.student] || {})[x.group] = x; });
    // Every returning student gets a row, even with nothing set yet (so you can still choose for them).
    const keep = ro.keep || {}, endYear = +M.year.slice(5);
    const studs = M.students.filter(s => s.active && App.SK.byStudent[s.key] && !(s.grad && s.grad <= endYear && !keep[s.key])).sort((a, b) => (a.year || 0) - (b.year || 0) || a.name.localeCompare(b.name));
    const changed = list.filter(x => x.changed).length;
    const sel = (x, s, g) => '<div class="ro-cell"><select class="sel sm lv-sel ' + LV.cls(x ? x.level : '') + '" data-change="roSkill" data-student="' + esc(s.key) + '" data-group="' + esc(g) + '" aria-label="' + esc(s.name + ' ' + g + ' next year') + '">' + [''].concat(C.SKILL_SCALE).map(l => opt(l, l || 'Auto', x ? x.level : '')).join('') + '</select>' +
      '<b class="lv-up" title="Raised from experience this year"' + (x && x.gi.raised ? '' : ' style="visibility:hidden"') + '>↑</b></div>';
    const self = Object.keys(M.selfReports).length;
    return '<p style="margin:0">Review each returning student’s positions. These become next year’s starting levels (experience from this year still counts, and levels keep rising from there). Lower a level only if they really need to relearn it: lowering pins it. <b>Open</b> means they can start learning it; <b>Unavailable</b> keeps it closed; <b>Auto</b> leaves it to the skill rules.</p>' +
      '<label class="check"><input type="checkbox" data-change="roOpenEmpty"' + (ro.openEmpty === false ? '' : ' checked') + '>Every position with no level yet becomes <b>Open</b> for returning students</label>' +
      '<div class="row">' + tag(plural(changed, 'level') + ' will be saved', changed ? 'info' : 'outline') + tag(plural(App.SK.notices.filter(n => n.kind === 'learn' || n.kind === 'tryLive').length, 'open notice'), 'outline') +
        (self ? '' : tag('No self-reports this year', 'warn')) + '<label class="check"><input type="checkbox" data-change="roSkillsAll"' + (ro.saveSkills === false ? '' : ' checked') + '>Save these levels</label></div>' +
      '<div class="scroll-x" data-keep="roSkills"><table class="ttable board"><thead><tr><th class="rh" style="text-align:left">Returning</th>' + groups.map(g => '<th>' + esc(g) + '</th>').join('') + '</tr></thead><tbody>' +
      studs.map(s => '<tr><td class="rh"><b>' + esc(s.name) + '</b> <span class="muted" style="font-size:12px">now yr ' + (s.year || '?') + '</span>' + (s.year === 1 ? '<div class="muted" style="font-size:12px">Year 2 opens every position</div>' : '') + '</td>' + groups.map(g => '<td>' + sel((by[s.key] || {})[g], s, g) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<div class="note">Next August: send the skills check-in form (Availability › Forms) so returning students can say what they want to learn, and new students start on cameras.</div>';
  },
  plan() {
    const M = App.M, ro = App.ui.ro || {};
    const keep = ro.keep || {}, endYear = +M.year.slice(5);
    const plan = C.planRollover(Store.work, M, { copyEvents: this.roPick(), stamp: App.now(), keyMax: App.boot.keyMax, hype: ro.hype !== false, hypeReuse: ro.hype === false ? [] : this.roHypeChoices({ from: M.year, to: C.nextYearName(M.year) }).filter(x => x.on).map(x => x.key), groupMedia: Object.keys(ro.groupTicks || {}).filter(k => ro.groupTicks[k]) });  // Q-106: blank = none  // 2.40.0 (R-52, 1178)  // Q-024: the Hype videos line
    // Students you chose to keep stay Active.
    plan.changes = plan.changes.filter(c => !(c.table === 'Students' && keep[c.key] && c.after && c.after.Status === 'Graduated'));
    plan.summary.graduates = M.students.filter(s => s.active && s.grad && s.grad <= endYear && !keep[s.key]).map(s => s.name);
    plan.summary.returning = M.students.filter(s => s.active && !(s.grad && s.grad <= endYear && !keep[s.key])).map(s => s.name);
    // Skills review: next year's starting levels for returning students.
    const sk = ro.saveSkills === false ? [] : this.skillChoices().filter(x => x.changed);
    sk.forEach(x => {
      const key = x.student + '|' + x.group, cur = Store.get('Skills', key);
      plan.changes.push({ table: 'Skills', key: key, before: cur || null, after: x.level ? { 'Student Key': x.student, 'Role Group': x.group, Level: x.level, Pinned: x.pin, Source: 'Year-end review ' + M.year, Notes: cur ? cur.Notes || '' : '', 'Updated At': App.now() } : null });
    });
    plan.summary.skills = sk.length;
    return plan;
  },
  /** R-117 part 2 (row 24b; 2123, 2126): the Start step's Media line: next year's media folder with the same folders, and this year's hype videos
   * and sponsors' ads to move into it (ticked: every hype video and each active sponsor's folder). Loaded once when the step opens. */
  roMediaLine(to) {
    const ro = App.ui.ro || {}, md = ro.media;
    if (md === undefined) { this.roMediaLoad(); return '<dt>Media</dt>' + BUSY.line('Looking at this year’s media folder…', 'data-ro-media="loading"', 'dd'); }
    if (!md || md.error) return md && md.error ? '<dt>Media</dt><dd class="muted">' + esc(md.error) + '</dd>' : '';
    if (!md.on) return md.why ? '<dt>Media</dt><dd class="muted">' + esc(md.why) + '</dd>' : '';
    const ticks = ro.mediaTicks || {}, on = x => Object.prototype.hasOwnProperty.call(ticks, x.id) ? !!ticks[x.id] : x.tick;
    const row = x => '<label class="check ro-ev"><input type="checkbox" data-change="roMedia" data-id="' + esc(x.id) + '"' + (on(x) ? ' checked' : '') + '><span>' + esc(x.name) +
      ' <span class="muted">' + esc(x.venue) + (x.sub === 'Ads' ? (x.sponsor ? '' : x.folder ? ' · no active sponsor of that name' : ' · a loose file') : '') + '</span></span></label>';
    const hype = md.list.filter(x => x.sub === 'Hype Videos'), ads = md.list.filter(x => x.sub === 'Ads');
    const grp = (title, xs) => xs.length ? '<div class="ro-ev-g"><b>' + esc(title) + '</b>' + xs.map(row).join('') + '</div>' : '';
    return '<dt>Media</dt><dd data-ro-media="on"><div>' + esc(C.mediaRollWords(md.list, ticks, to, App.M.settings['Program Name'])) + '. What you leave unticked stays in ' + esc(md.from) + '.</div>' +
      (md.list.length ? '<div class="ro-evs" style="margin-top:4px">' + grp('Hype videos', hype) + grp('Sponsors’ ads (ticked: sponsors still active in Home › Sponsors)', ads) + '</div>' : '') + '</dd>';
  },
  /** Q-106 (his Dec 11 choice: a tick list at year start): the Start step's Group media line: each piece of media on every game of a group
   * (Library › By event), its group, its media and the playback systems it played on, with a tick that starts blank. Only what he ticks carries
   * to next year's games in that group (planRollover's groupMedia); unticked starts empty. Shown when there is any. */
  roGroupLine(s) {
    const ro = App.ui.ro || {}, list = C.rolloverGroupMedia(App.M), ticks = ro.groupTicks || {};
    if (!list.length) return '';
    const n = list.filter(x => ticks[x.id]).length;
    return '<dt>Group media</dt><dd data-ro-group><div>' + esc(C.rolloverGroupWords(n, s.to)) + ' Tick what should keep playing; what you leave unticked starts empty (the Media Router).</div>' +
      '<div class="ro-evs" style="margin-top:4px"><div class="ro-ev-g">' + list.map(x => '<label class="check ro-ev"><input type="checkbox" data-change="roGroup" data-id="' + esc(x.id) + '"' + (ticks[x.id] ? ' checked' : '') + '><span>' + esc(x.label) +
        ' <span class="muted">Every ' + esc(x.group) + ' game · ' + esc(x.systems.length ? x.systems.join(', ') : 'no playback system this year') + '</span></span></label>').join('') + '</div></div></dd>';
  },
  /** Q-047 (Q-027 part 3; his rows 4, 6, 7, 8): the Start step's Archive last year line, ticked (row 7), once the Drive folder uses the four
   * folders. Its counts are read once when the step opens; the sweep runs after the new year is saved (roRun). */
  roArchLine(s) {
    const S = App.M.settings, ro = App.ui.ro || {};
    if (!C.dlOn(S)) return '';
    const a = ro.arch;
    if (a === undefined) { this.roArchLoad(s.from); return '<dt>Archive</dt>' + BUSY.line('Counting what’s in Current year…', 'data-ro-arch="loading"', 'dd'); }
    if (!a.on) return a.why ? '<dt>Archive</dt><dd class="muted" data-ro-arch="off">' + esc(a.why) + '</dd>' : '';
    if (a.done) return '<dt>Archive</dt><dd class="muted" data-ro-arch="done">Current year was archived into Archives › ' + esc(s.from) + ' (' + esc(a.done) + ').</dd>';
    const cut = C.dlSweepCutoff(S, Store.work, s.from), prog = S['Program Name'] || 'PiRaiders';
    return '<dt>Archive</dt><dd data-ro-arch="on"><label class="check"><input type="checkbox" data-change="roArch" data-fid="ro-arch"' + (ro.archive === false ? '' : ' checked') + '><span>' + esc(C.dlSweepWords(a)) + '</span></label>' +
      '<div class="muted">Moves what’s in ' + esc(prog) + ' › Current year into Archives › ' + esc(s.from) + ', each in the same place. The Current year folders stay, with the same links.' +
      (cut ? ' What was added after ' + esc(C.fmtDate(cut, { weekday: false, year: true })) + ' (the last day of school) stays' + (a.stays ? ' (' + esc(plural(a.stays, 'thing')) + ')' : '') + '.' : '') +
      ' A file someone else owns is copied, so the copy is yours. Archives is never shared. Undo is in Settings › General › Backup and move.</div></dd>';
  },
  /** Q-047: the sweep (or its Undo), a call at a time while the window is open; each call carries on from the record. */
  async archRun(from, undo) {
    let r = { left: 1 };
    for (let i = 0; i < 400 && r.left; i++) r = await Api.archiveSweep({ from, go: !undo, undo: !!undo, year: App.viewYear });
    if (r && r.db) App.accept(r);
    return r;
  },
  async roArchLoad(from) {
    const ro = App.ui.ro; if (!ro || ro.archLoading) return;
    ro.archLoading = true;
    let r; try { r = await Api.archiveSweep({ from, look: true }); } catch (e) { r = { on: false, why: 'Couldn’t count what’s in Current year (' + e.message + '). Archive it later in Settings › General › Backup and move.' }; }
    if (App.ui.ro !== ro) return;
    ro.arch = r || { on: false }; ro.archLoading = false; UI.render();
  },
  /** Q-024 part 1: the Start step's Hype videos line, ticked: this year's programs become next year's projects (steps blank); once Tang Drop
   * Off is set (part 3), its files go into its Archive. Shown when there is a program to carry over or a Tang Drop Off to sweep. */
  roHypeLine(s) {
    const S = App.M.settings, ro = App.ui.ro || {}, drop = C.hypeDropOn(S), n = s.hypeAll || 0, sheet = !!S[C.hypeSheetKey(s.from)];  // Q-030: next year's shared sheet
    if (!n && !drop && !sheet) return '';
    const ch = n && ro.hype !== false ? this.roHypeChoices(s) : [], reuse = ch.filter(x => x.on).length;
    const keep = ch.length ? '<div class="ro-evs" style="margin-top:4px"><div class="ro-ev-g"><b>Keeps this year’s video in ' + esc(s.to) + '</b> <span class="muted">no new video, no steps or reminders</span>' +
      ch.map(x => '<label class="check ro-ev"><input type="checkbox" data-change="roHypeReuse" data-id="' + esc(x.key) + '" data-fid="ro-hype-reuse-' + esc(x.key) + '"' + (x.on ? ' checked' : '') + '><span>' + esc(x.name) + '</span></label>').join('') + '</div></div>' : '';
    return '<dt>Hype videos</dt><dd data-ro-hype>' + (n ? '<label class="check"><input type="checkbox" data-change="roHype" data-fid="ro-hype"' + (ro.hype === false ? '' : ' checked') + '><span>Carry the ' + esc(plural(n, 'program')) + ' over</span></label>' : '') +
      '<div class="muted">' + esc(C.hypeRollWords(ro.hype === false ? 0 : n, s.to, drop, s.from, sheet, reuse)) + '</div>' + keep + '</dd>';
  },
  roHypeChoices(s) {
    const t = (App.ui.ro || {}).hypeReuse || {};
    return C.hypeRollChoices(Store.work, s.from, s.to).map(x => Object.assign({}, x, { on: Object.prototype.hasOwnProperty.call(t, x.key) ? !!t[x.key] : x.reused }));
  },
  /** R-182 (row 24v; 3920): the Start step's Drop Off line, ticked: make PiRaiders › <next year> › Drop Off, make it the Footage folder and share
   * it with next year's students. Untick it to keep the folder students use now another year. Offered once, with a PiRaiders folder. */
  roDropLine(to) {
    const M = App.M, S = M.settings, ro = App.ui.ro || {};
    if (!C.dropRollOn(S, to)) return '';
    return '<dt>Drop Off</dt><dd data-ro-drop><label class="check"><input type="checkbox" data-change="roDrop" data-fid="ro-drop"' + (ro.dropOff === false ? '' : ' checked') + '><span>Make the ' + esc(to) + ' Drop Off</span></label>' +
      '<div class="muted">' + esc(C.dropRollWords(M, S, to, S['Program Name'])) + (C.dlOn(S) ? '' : ' Nothing in it moves.') + '</div></dd>';
  },
  /** Q-015 (his Keep "Never delete", Nov 19): the Start step's Footage line: what Start does with footage (next year's Footage folder, only empty
   * folders the app made to Drive's trash), then each year's Footage size, counted by the page in short calls while the step is open. */
  roFootLine(to) {
    const M = App.M, S = M.settings, ro = App.ui.ro || {}, n = C.footageTrashList(M, S).length, years = C.footageYears(S);
    if (!S[C.DRIVE_MAIN_KEY] && !n && !years.length) return '';
    if (years.length && ro.footSize === undefined) this.roFootLoad(years);
    const sz = ro.footSize || {}, lines = years.map(y => sz[y.year] && sz[y.year].done ? '<div data-foot-size="' + esc(y.year) + '">' + esc(C.footageSizeWords(y.year, sz[y.year])) + '</div>'
      : sz[y.year] && sz[y.year].error ? '<div class="muted" data-foot-size="' + esc(y.year) + '">' + esc(y.year + ' › Footage: couldn’t be counted (' + sz[y.year].error + ')') + '</div>'
      : BUSY.line('Counting ' + y.year + ' › Footage…', 'data-foot-size="' + esc(y.year) + '" data-counting', 'div'));
    return '<dt>Footage</dt><dd data-ro-foot><div>' + esc(C.footageRollWords(S, to, n, S['Program Name'])) + '</div>' +
      (lines.length ? '<div class="muted" style="margin-top:4px">Each year’s size</div>' + lines.join('') : '') + '</dd>';
  },
  async roFootLoad(years) {
    const ro = App.ui.ro; if (!ro || ro.footSize !== undefined) return;
    ro.footSize = {};
    for (const y of years) {
      let carry = null;
      try {
        for (let i = 0; i < 500; i++) {  // a call reads about 20 seconds; closing the checklist stops it
          const r = await Api.footageSize({ year: y.year, carry });
          if (App.ui.ro !== ro) return;
          ro.footSize[y.year] = r; carry = r.carry;
          if (r.done) break;
        }
        if (!ro.footSize[y.year] || !ro.footSize[y.year].done) ro.footSize[y.year] = { error: 'too many folders to count here' };  // bug-check: never “Counting…” for ever
      } catch (e) { if (App.ui.ro !== ro) return; ro.footSize[y.year] = { error: e.message }; }
      UI.render();
    }
  },
  async roMediaLoad() {
    const ro = App.ui.ro; if (!ro || ro.mediaLoading) return;
    ro.mediaLoading = true;
    let r; try { r = await Api.mediaRollList({ from: App.M.year }); } catch (e) { r = { error: 'This year’s media folder couldn’t be read (' + e.message + '), so next year’s isn’t made now. Make it later in Settings › General › Drive and forms › Media and move last year’s hype videos and ads in Drive.' }; }
    if (App.ui.ro !== ro) return;
    ro.media = r || { on: false }; ro.mediaLoading = false; UI.render();
  },
  /** 2.40.0 (R-52): the events the rollover copies: your ticks on its copy step, else the ones that roll over. */
  roPick() { const ro = App.ui.ro || {}; return Array.isArray(ro.events) ? ro.events.slice() : C.rolloverEvents(App.M).map(e => e.key); },
  /** Every returning student × position: this year's level and what they start next year with.
   * A position with no level becomes Open (unless you untick that, or you marked it Unavailable). */
  skillChoices() {
    const M = App.M, ro = App.ui.ro || {}, keep = ro.keep || {}, endYear = +M.year.slice(5), pick = ro.skills || {}, out = [], openEmpty = ro.openEmpty !== false;
    M.students.filter(s => s.active && !(s.grad && s.grad <= endYear && !keep[s.key])).forEach(s => {
      const S = App.SK.byStudent[s.key]; if (!S) return;
      Object.keys(S.groups).forEach(g => {  // 2.53.0 (R-79): the board's positions only (an assistant seat has none)
        const gi = S.groups[g], k = s.key + '|' + g, mine = gi.access || gi.stored || '';
        const auto = gi.closed ? 'Unavailable' : gi.level || (openEmpty ? 'Open' : mine);
        const level = pick[k] !== undefined ? pick[k] : auto;
        if (!level && !mine) return;
        const isLevel = C.LEVELS.indexOf(level) > 0;
        out.push({ student: s.key, group: g, now: C.skillLabel(gi), stored: mine, level: level,
          pin: isLevel && (C.levelRank(level) < C.levelRank(gi.computed) || (gi.pinned && level === gi.stored)), changed: level !== mine, gi: gi });
      });
    });
    return out.filter(x => x.level || x.stored);
  },

  /* ---------------- data check */
  /** 2.34.0 (R-37): every problem gets Fix, Choose or Show me (FIX in view-fix.js); the same problem is one row with a count
   * (decision 1001); This is fine on every warning (1007); Fix all at the top (999). Field trip and BoxCast problems are counted
   * here too (Fix all covers them) and listed on their own screens. */
  health() {
    const M = App.M, left = !!App.tmp.dcLeft, issues = FIX.dataItems().filter(i => !left || i.level !== 'hidden');  // 2.94.0 (2349): after Fix all's Next, only what's left
    // R-45 part 4b (3741): while Fix all is the screen's filled button, every row button is outlined; after Fix all (no Fix all button) the first row's Fix stays filled (2424)
    const quiet = !left && !App.readOnly() && FIX.fixAllCount('all') ? 'quiet' : undefined;
    const order = { error: 0, warn: 1, info: 2, hidden: 3 };
    issues.sort((a, b) => order[a.level] - order[b.level] || a.area.localeCompare(b.area));
    const attrs = d => Object.keys(d).map(k => ' data-' + k + '="' + esc(d[k]) + '"').join('');
    // R-45 part 4b (3741): every row action is the same quiet outlined button (Show me was outlined, Open event and It’s fine plain words); Fix all stays the one filled button
    const shows = i => FIX.shows(i).map(f => '<button class="btn xs" data-act="' + esc(f[1]) + '"' + attrs(f[2]) + '>' + esc(f[0]) + '</button>').join('');
    const dbl = i => { const f = FIX.shows(i)[0]; return f ? ' data-dbl="' + esc(f[1]) + '"' + attrs(f[2]) + ' data-dbl-tip="' + esc(f[0].toLowerCase()) + '"' : ''; };
    const lvTag = l => tag(l === 'error' ? 'Fix' : l === 'warn' ? 'Check' : l === 'hidden' ? 'Hidden' : 'Note', l === 'error' ? 'bad' : l === 'warn' ? 'warn' : 'outline');
    const kindTag = i => i.level === 'hidden' || !i.fx ? '' : i.fx.kind === 'fix' ? ' <span class="tag ok" title="The app can fix it">Fix</span>' : i.fx.kind === 'choose' ? ' <span class="tag info" title="One answer and the app fixes it">Choose</span>' : '';
    const one = i => '<div class="conf' + (i.level === 'hidden' ? ' hid' : '') + '" style="padding:8px 0" data-problem="' + esc(i.id) + '"' + dbl(i) + '>' + lvTag(i.level) +
      '<div class="conf-who"><b style="font-size:14px">' + esc(i.text) + '</b><span class="muted" style="font-size:13px">' + esc(i.area) + kindTag(i) + '</span></div><div class="conf-act">' + (i.level === 'hidden' ? '' : FIX.buttons(i, null, quiet)) + shows(i) + '</div></div>';
    // The same problem more than once (decision 1001): one row, its count, one answer for all; each one below it.
    const groups = {}, rows = [];
    issues.forEach(i => { const g = i.level !== 'hidden' && i.fx && i.fx.group; if (g) { if (!groups[g]) { groups[g] = []; rows.push({ g }); } groups[g].push(i); } else rows.push({ i }); });
    const html = rows.map((r, n) => {
      const prevHidden = n && rows[n - 1].i && rows[n - 1].i.level === 'hidden', head = r.i && r.i.level === 'hidden' && !prevHidden ? '<div class="lbl" style="margin-top:16px">Hidden: marked It’s fine</div>' : '';
      if (r.i) return head + one(r.i);
      const list = groups[r.g]; if (list.length === 1) return one(list[0]);
      const f = list[0].fx, title = (f.groupText || FIX.GROUP[f.code] || list[0].text) + ' (' + list.length + ')', lv = list.some(x => x.level === 'error') ? 'error' : list.some(x => x.level === 'warn') ? 'warn' : 'info';
      return '<div class="conf fix-group" style="padding:8px 0" data-problem-group="' + esc(r.g) + '">' + lvTag(lv) + '<div class="conf-who"><b style="font-size:14px">' + esc(title) + '</b><span class="muted" style="font-size:13px">' + esc(list[0].area) + kindTag(list[0]) + '</span>' +
        '<details class="fix-each" data-fixg="' + esc(r.g) + '"' + ((App.tmp.fixOpen || {})[r.g] ? ' open' : '') + '><summary class="muted" style="font-size:13px">Each one</summary>' + list.map(one).join('') + '</details></div><div class="conf-act">' + FIX.buttons(list[0], r.g, quiet) + '</div></div>';
    }).join('');
    const shown = issues.filter(i => i.level !== 'hidden').length, nTrip = FIX.tripItems().length, nBox = FIX.boxItems().length, nFix = FIX.fixAllCount('all');
    const elsewhere = (nTrip ? '<div class="note warn row"><span>' + plural(nTrip, 'field trip problem') + ' on Field trips.</span><span class="grow"></span><button class="btn xs" data-act="go" data-tab="trips">Field trips</button></div>' : '') +
      (nBox ? '<div class="note warn row"><span>' + plural(nBox, 'BoxCast problem') + ' on Files › BoxCast import.</span><span class="grow"></span><button class="btn xs" data-act="go" data-tab="export" data-ui-export-view="boxcast">BoxCast</button></div>' : '');
    if (left && !shown && !nTrip && !nBox) App.tmp.dcLeft = false;
    const leftLine = left && (shown || nTrip || nBox) ? '<div class="note row" data-dc-left><span><b>Left after Fix all: ' + esc(plural(shown + nTrip + nBox, 'problem')) + ' that need your choice.</b> ' + esc((nTrip || nBox ? (shown ? shown + ' here, ' : '') + (nTrip + nBox) + ' on Files (field trips, BoxCast). ' : '') + 'Start with the first row’s filled button' + (Store.pending.size ? '; Save to Sheet keeps Fix all’s changes.' : '.')) + '</span><span class="grow"></span><button class="btn sm" data-act="dcAll" data-fid="dc-all">Show everything</button></div>' : '';
    // B-10 (TD7): one count in one wording: "13 to look at" here, on the badge and in Needs you; Fix all's line says how many of them it takes care of
    return this.panel('Data check', shown ? shown + ' to look at' : 'All clear', leftLine +
      (nFix && !left ? '<div class="row" style="margin-bottom:8px"><span class="muted" style="font-size:13px" data-fixall-line>Fix all takes care of ' + nFix + (nFix === shown + nTrip + nBox ? '' : ' of the ' + (shown + nTrip + nBox)) + (nTrip || nBox ? ' (' + [shown ? 'here' : '', nTrip ? 'Field trips' : '', nBox ? 'BoxCast' : ''].filter(Boolean).join(', ') + ')' : '') + ': it fixes what needs no question and asks the rest on one screen.' + (nFix < shown + nTrip + nBox ? ' The others need you one by one.' : '') + '</span><span class="grow"></span>' + FIX.fixAllButton('all', nFix) + '</div>' : '') + elsewhere +
      (issues.length ? html : '<div class="note ok">No duplicate keys, broken links, missing times or form gaps.</div>'));
  },

  /* ---------------- change history */
  history() {
    const log = (App.M.db['Change Log'] || []).slice().sort((a, b) => String(b.Timestamp).localeCompare(a.Timestamp));
    const batches = []; const byId = {};
    log.forEach(r => { const id = r['Batch ID'] || r['Change ID']; if (!byId[id]) { byId[id] = { id, at: r.Timestamp, user: r.User, rows: [] }; batches.push(byId[id]); } byId[id].rows.push(r); });
    const session = Store.undo.slice().reverse();
    return this.panel('This session', session.length ? plural(session.length, 'step') + ' you can undo with Ctrl+Z' : 'No edits yet',
      session.length ? '<ol style="margin:0;padding-left:16px;line-height:1.7">' + session.slice(0, 20).map(g => '<li>' + esc(g.label) + ' <span class="muted">(' + plural(g.changes.length, 'row') + ')</span></li>').join('') + '</ol>' : '<div class="muted">Edits you make appear here until you reload.</div>') +
      this.panel('Saved changes', 'From the Change Log sheet, newest first',
        batches.length ? batches.slice(0, 40).map(b => '<div class="log-item"><div><b>' + esc(C.fmtDate(b.at)) + ' ' + esc(C.fmtTime(b.at)) + '</b><div class="muted" style="font-size:13px">' + esc(b.user) + '</div></div>' +
          '<div style="min-width:0">' + b.rows.slice(0, 6).map(r => '<div style="overflow-wrap:anywhere">' + esc(r.Summary || r.Action + ' ' + r.Table + ' ' + r['Record Key']) + '</div>').join('') + (b.rows.length > 6 ? '<div class="muted">and ' + (b.rows.length - 6) + ' more</div>' : '') + '</div>' +
          '<div>' + (b.rows.every(r => ['Add', 'Edit', 'Delete'].indexOf(r.Action) >= 0) ? '<button class="btn xs" data-act="revertBatch" data-batch="' + esc(b.id) + '">Undo this save</button>' : '') + '</div></div>').join('') : '<div class="muted">Nothing saved from the app yet.</div>');
  },

  /** 2.23.0 (your note on 654): school holidays as rows with date pickers and a name, instead of one line of typed dates. Still one setting (Hiring Days Off). */
  holidays(S, ro) {
    const list = C.daysOffList(S['Hiring Days Off']), days = Object.keys(C.daysOffSet(S['Hiring Days Off'])).filter(d => { const w = C.weekday(d); return w !== 0 && w !== 6; }).length;  // bug-check: weekdays only
    // R-136 part 4 (decisions 3437–3450): each holiday's boxes read as plain text; a click opens one (CELL.box); the add row stays boxes
    const hc = (box, r, label, fid) => CELL.box(box, { label: label + ', ' + (r.name || C.fmtDate(r.from)), fid, key: 'holi' });
    const row = (r, i) => '<tr><td data-l="From">' + hc('<input class="inp sm" type="date" value="' + r.from + '" data-change="holiField" data-i="' + esc(i) + '" data-k="from" aria-label="From">', r, 'From', 'holi-f-' + i) + '</td>' +
      '<td data-l="To (blank = one day)">' + hc('<input class="inp sm" type="date" value="' + (r.to !== r.from ? r.to : '') + '" data-change="holiField" data-i="' + esc(i) + '" data-k="to" aria-label="To (blank = one day)">', r, 'To', 'holi-t-' + i) + '</td>' +
      '<td data-l="Name">' + hc('<input class="inp sm" value="' + esc(r.name) + '" placeholder="e.g. Spring break" maxlength="60" data-change="holiField" data-i="' + esc(i) + '" data-k="name" aria-label="Name">', r, 'Name', 'holi-n-' + i) + '</td>' +
      '<td><button class="icon-btn sm" data-act="holiDel" data-i="' + esc(i) + '" aria-label="Remove ' + esc(r.name || C.fmtDate(r.from)) + '"' + ro + '>' + icon('minus', 'ico-sm') + '</button></td></tr>';
    return '<div class="field" style="margin-top:12px" data-find="School holidays" data-find-hint="Days off: weekends are always skipped. Also used by the hiring timers and Add slots. Settings sheet: Hiring Days Off" data-set-key="Hiring Days Off" data-fid="set-holidays">School holidays <span class="hint">Weekends are always skipped. Also used by field trips, school-day games, kits due back, the hiring timers and Add slots' + (days ? ' · ' + plural(days, 'school day') + ' off' : '') + '</span>' +
      (list.length ? CELL.hint() : '') + '<div class="scroll-x"><table class="tbl holi-tbl"><thead><tr><th>From</th><th>To <span class="muted" style="font-weight:400">(blank = one day)</span></th><th>Name</th><th></th></tr></thead><tbody>' + list.map(row).join('') +
      (ro ? '' : '<tr class="holi-add"><td data-l="From"><input class="inp sm" type="date" id="holiFrom" aria-label="New holiday: from" data-fid="holi-new-f"></td><td data-l="To (blank = one day)"><input class="inp sm" type="date" id="holiTo" aria-label="New holiday: to" data-fid="holi-new-t"></td><td data-l="Name"><input class="inp sm" id="holiName" maxlength="60" placeholder="Name (optional)" aria-label="New holiday: name" data-enter="holiAdd" data-fid="holi-new-n"></td><td><button class="btn xs" data-act="holiAdd">' + icon('plus') + 'Add</button></td></tr>') +
      (list.length || !ro ? '' : '<tr><td colspan="4" class="empty">None set.</td></tr>') + '</tbody></table></div></div>';
  },
  /** 2.50.0 (R-70): the district calendar link (Sample district District Dates), Check now and how the last read went. */
  district(S, ro) {
    const st = C.districtStatus(S, App.now()), url = String(S[C.DISTRICT_URL_KEY] || '');  // R-174: today, as Needs you
    return '<div class="field" style="margin-top:12px" data-find="District calendar" data-find-hint="The district’s calendar link (.ics): its holidays and last day of school come into the school calendar. Settings sheet: ' + esc(C.DISTRICT_URL_KEY) + '" data-set-key="' + esc(C.DISTRICT_URL_KEY) + '" data-fid="dist-box">District calendar <span class="hint">The district’s own calendar link (Subscribe or iCal on its calendar page). Its holidays and last day of school come in here when you say so; it is read again once a week and the To-do tells you when a date changes</span>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp" type="url" style="flex:1 1 320px;min-width:0" value="' + esc(url) + '" placeholder="https://www.example.invalid/fs/calendar-manager/events.ics?calendar_ids=…" data-change="districtUrl" data-fid="dist-url" aria-label="District calendar link"' + ro + '>' +
      '<button class="btn sm" data-act="districtCheck" data-fid="dist-check"' + (ro ? ' disabled' : '') + '>' + icon('refresh') + 'Check now</button></div>' +
      (st.text ? '<p class="muted" style="margin:8px 0 0;font-size:13px" data-dist-status="' + esc(st.state) + '">' + esc(st.text) + '</p>' : '') + '</div>';
  },
  /** 2.50.0 (R-70): the district calendar's check screen. Ticked lines join School holidays (or set Days of classes); nothing of yours is removed. */
  districtModal() {
    const d = App.tmp.dist; if (!d) return;
    const p = d.plan, when = (a, b) => C.fmtDate(a) + (b && b !== a ? ' – ' + C.fmtDate(b) : '');
    const KIND = { holiday: 'District-wide holiday', student: 'Student holiday', maybe: 'Not marked a holiday: tick it if there’s no school' };
    const seen = String(App.M.settings[C.DISTRICT_SEEN_KEY] || ''), diff = seen && seen !== p.sig ? C.districtDiff(p.sig, seen, App.now()) : null;
    // 5-second test round 1 (3 of 4 missed it): the changed row says so in the table too, and the list stands out as a warning box
    const chg = (from, to, name, day) => !!diff && diff.items.some(x => x.real && x.at && (day ? x.at.day === day : !x.at.day && x.at.from === from && x.at.to === to && x.at.name.toLowerCase() === String(name).toLowerCase()));
    const chgTag = on => on ? '<b class="dist-chg">Changed since you last looked</b><br>' : '';
    const stateText = r => r.state === 'have' ? 'Already in your holidays' : r.state === 'grow' ? 'Adds ' + plural(r.adds, 'school day') + ' to your ' + r.yours.join(', ') : 'New';
    const box = (id, on, dis, label) => '<input type="checkbox" data-change="districtPick" data-dist-pick="' + esc(id) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="' + esc(label) + '">';
    const rows = p.rows.map(r => '<tr' + (r.state === 'have' ? ' class="muted"' : '') + '><td>' + box('h' + r.i, r.tick, r.state === 'have', r.name) + '</td><td>' + esc(when(r.from, r.to)) + '</td><td><b>' + esc(r.name) + '</b><div class="muted" style="font-size:13px">' + esc(KIND[r.kind] || '') + '</div></td><td>' + chgTag(chg(r.from, r.to, r.name)) + esc(stateText(r)) + '</td></tr>').join('');
    const dayRows = p.days.map(x => '<tr' + (x.state === 'have' ? ' class="muted"' : '') + '><td>' + box(x.id, x.tick, x.state === 'have', x.id === 'last' ? 'Last day of classes' : 'First day of classes') + '</td><td>' + esc(C.fmtDate(x.value)) + '</td><td><b>' + (x.id === 'last' ? 'Last day of school' : 'First day of school') + '</b><div class="muted" style="font-size:13px">Days of classes: ' + (x.id === 'last' ? 'last' : 'first') + ' day</div></td><td>' + chgTag(chg('', '', '', x.id)) +
      esc(x.state === 'have' ? 'Already set' : x.state === 'differs' ? 'You have ' + C.fmtDate(x.have) + ': tick it to use the district’s' : 'New') + '</td></tr>').join('');
    const byKind = k => p.notes.filter(n => n.kind === k).map(n => C.fmtDate(n.from));
    const mk = byKind('makeup'), early = byKind('early');
    const notes = (mk.length ? '<li><b>Bad weather make-up days:</b> ' + esc(mk.join(', ')) + '. A day off that may become a school day; if the district uses one, untick or remove that holiday.</li>' : '') +
      (early.length ? '<li><b>Early dismissal:</b> ' + esc(early.join(', ')) + '. The last bell is earlier those days, so a game or event that afternoon may start before it (check field trips and school-day games by hand).</li>' : '');
    // 2.76.0 (R-95, 1994): last year's copies still to confirm, matched to a district entry of the same name; copies on a holiday
    const cps = p.copies || [], chol = p.copyHolidays || [];
    const copies = cps.length || chol.length ? '<div data-dist-copies><b>Events copied from last year</b><p class="muted" style="margin:2px 0 8px;font-size:13px">Dates still to confirm or set, matched to the district’s entry of the same name (within 3 weeks of the copy’s date, or of last year’s date a year on). A ticked one moves to the district’s date and counts as confirmed.</p>' +
      (cps.length ? '<div class="scroll-x"><table class="tbl" data-dist-copy-table><tbody>' + cps.map(r => '<tr data-dist-copy="' + esc(r.event) + '"><td>' + box('c' + r.i, r.tick, false, r.name) + '</td><td><b>' + esc(r.name) + '</b><div class="muted" style="font-size:13px">' + (r.date ? 'Copied as ' + esc(C.fmtDate(r.date)) : 'Copied with no date') + ' · district: ' + esc(r.entry) + '</div></td><td>' +
        (r.state === 'same' ? 'Same date: confirm ' + esc(C.fmtDate(r.to)) : (r.date ? 'Move to <b>' : 'Set to <b>') + esc(C.fmtDate(r.to, { year: true })) + '</b>') + '</td></tr>').join('') + '</tbody></table></div>' : '') +
      (chol.length ? '<ul style="margin:8px 0 0;padding-left:16px;line-height:1.5;font-size:14px" data-dist-copy-hol>' + chol.map(h => '<li><b>' + esc(h.name) + '</b> (' + esc(C.fmtDate(h.date)) + ') lands on ' + esc(h.holiday) + '. Check its date with its contact.</li>').join('') + '</ul>' : '') + '</div>' : '';
    const other = p.other ? '<details style="margin-top:8px"><summary class="muted" style="font-size:13px">Left out: ' + plural(p.other, 'other entry', 'other entries') + ' (terms, events, meetings)</summary><p class="muted" style="font-size:13px;margin:8px 0 0">' + esc(p.otherNames.join(' · ')) + '</p></details>' : '';
    // R-174 (his Nov 14 report): what changed since you last looked, each change once, named (renames listed too; past dates never)
    const since = diff && diff.items.length ? '<div class="note warn" data-dist-since><b>Changed since you last looked</b><ul style="margin:4px 0 0;padding-left:16px;line-height:1.5;font-size:14px">' +
      diff.items.map(x => '<li' + (x.real ? '' : ' class="muted"') + '>' + esc(x.text) + '</li>').join('') + '</ul></div>' : '';
    UI.modal('<div class="modal-h"><div class="modal-t">District calendar</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack dist-modal" data-dist-modal><p style="margin:0">' + (p.total ? plural(p.total, 'entry', 'entries') + ' in ' + esc(App.M.year) + (p.from ? ' (' + esc(when(p.from, p.to)) + ')' : '') + '. Ticked lines go into <b>School holidays</b> and <b>Days of classes</b>; nothing you already have is removed.' : 'The calendar has nothing in ' + esc(App.M.year) + ' yet. If the year has started, the district may have a new link.') + '</p>' + since +
      (rows || dayRows ? '<div class="scroll-x"><table class="tbl" data-dist-table><thead><tr><th></th><th>When</th><th>What</th><th></th></tr></thead><tbody>' + rows + dayRows + '</tbody></table></div>' : '') +
      (notes ? '<ul style="margin:0;padding-left:16px;line-height:1.5;font-size:14px">' + notes + '</ul>' : '') + copies + other + IMPW.land(false) + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="districtAdd" data-fid="dist-add"' + (App.readOnly() ? ' disabled' : '') + '>' + (p.rows.some(r => r.tick) || p.days.some(x => x.tick) || (p.copies || []).some(x => x.tick) ? 'Add the ticked' : 'Done') + '</button></div>', { wide: true });
  },
  /* ---------------- preferences */
  /** 2.26.0 (R-32): the ParentSquare cards' colours: each school's games, and every other event. */
  postColorField(ro) {
    const M = App.M, pc = C.postColors(M.settings), schools = (M.db.Lists || []).map(l => l.Schools).filter(Boolean);
    const box = (school, label) => { const v = school ? (pc.schools[school] || pc.other) : pc.other;
      return '<label class="check" style="gap:8px"><input type="color" value="' + esc(v) + '" data-change="prefPostColor" data-school="' + esc(school) + '" data-fid="pcol-' + esc(school || 'other') + '" aria-label="' + esc(label) + ' colour"' + ro + ' style="width:38px;height:26px;padding:0;border:1px solid var(--line);border-radius:6px;background:none">' + esc(label) + '</label>'; };
    // 2.38.0 (R-51, decision 1087): the same colours give every event its school stripe across the app; one switch turns the stripes off
    const on = C.schoolColoursOn(M.settings);
    return '<div class="field" style="grid-column:1 / -1" data-find="School colours" data-find-hint="Each school’s games and other events (color, colors, ParentSquare post colours)" data-fid="pref-postcolors" data-set-key="' + esc(C.POST_COLOR_KEY) + '">School colours <span class="hint">A game takes its home school’s colour; the crosstown game both (home first); everything else takes Other events. Used on Share the schedule’s cards and the stripe on every event.</span>' +
      '<label class="check" style="margin-top:4px" data-find="Colour events by school" data-find-hint="A thin stripe in the school’s colour on every event: Events, calendars, Next up, Schedule, the weekly email (color)"><input type="checkbox" data-change="prefSetting" data-k="' + esc(C.SCHOOL_COLOURS_KEY) + '" data-dflt="TRUE" data-fid="pref-cov"' + (on ? ' checked' : '') + ro + '>Colour events by school</label>' +
      '<div class="row" style="gap:8px 16px;margin-top:4px">' + schools.map(s => box(s, s + ' games')).join('') + box('', 'Other events') +
      (M.settings[C.POST_COLOR_KEY] ? '<button class="btn xs ghost" data-act="prefPostColorReset"' + ro + '>Reset to default</button>' : '') + '</div></div>';
  },
  /* ---------------- Preferences (2.21.0, R-28, decisions 607–614, 620–627, 644–646): headed parts, each with Also see… */
  /** R-145 part 2: under App URL, which link the emails use and where it came from, Test this link, the warning (blank, not a web app
   * link, or not the link the app is open at) with Use this link, and the two-accounts line. One rule: C.appLinkCheck. */
  appLinkPart(ro) {
    const a = C.appLinkCheck(App.M.settings, App.openUrl), same = a.open && a.url && C.execId(a.open) === C.execId(a.url);
    // A link reads as its deployment id's start and end (where two links differ); the whole link is on mouse-over and in Test this link.
    const link = u => { const id = C.execId(u); return '<span class="app-url-link" title="' + esc(u) + '">…/s/' + esc(id.length > 18 ? id.slice(0, 12) + '…' + id.slice(-4) : id) + '/exec</span>'; };
    const open = App.openUrl ? (same ? 'This app is open at the same link.' : 'This app is open at: ' + link(App.openUrl))
      : a.open ? (same ? 'The app was last open at the same link.' : 'The app was last open at: ' + link(a.open))
      : 'The link this app is open at isn’t known here (Google’s page doesn’t show it).';
    return '<div class="app-url-more" data-fid="app-link">' +
      (a.warn ? '<div class="note warn row" data-app-link-warn><span>' + icon('warn') + ' ' + esc(a.warn) + (a.useOpen && !ro ? '' : ' Paste the link you open the app with in App URL.') + '</span>' +
        (a.useOpen && !ro ? '<span class="grow"></span><button class="btn xs" data-act="appUrlUseOpen" title="Puts ' + esc(a.open) + ' in App URL">Use this link</button>' : '') + '</div>' : '') +
      (a.url ? '<p data-app-link="' + esc(a.from) + '">Emails link to: ' + link(a.url) + ' (' + esc(a.text) + ')</p>' : '') +
      (a.url ? '<p><a class="btn xs" href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer" data-fid="app-link-test" title="Opens the emails’ link in a new tab">Test this link ↗</a></p>' : '') +
      // R-45 part 2 (3735): the rest folds under How it works (no data-det: Find a setting reads those as email texts)
      '<details class="set-how" data-set-how="app-url" style="margin-top:0"><summary>How it works</summary><div class="app-url-more" style="margin-top:0">' +
      '<p>Blank App URL = no link in emails (they say to open the app from your bookmark).</p><p data-app-open>' + open + '</p>' +
      '<p>If a link opens Google’s “Page Not Found” while the app works in another tab, it may be opening under your other Google account. Open it in the window signed in to your school account. The app can’t fix that.</p></div></details></div>';
  },
  prefParts() {
    const M = App.M, S = M.settings, P = C.prefOptions(S), ro = App.readOnly() ? ' disabled' : '', lists = ['Schools', 'Broadcast Channels', 'BoxCast Sources', 'BoxCast Types', 'BoxCast Resolutions'];
    const set = (label, k, type, hint) => '<label class="field">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '<input class="inp" ' + (type ? 'type="' + type + '" ' : '') + 'value="' + esc(S[k] || '') + '" data-change="setting" data-k="' + esc(k) + '" data-fid="set-' + esc(k) + '"' + ro + '></label>';
    const num = (label, key, d, lo, hi, hint, fid) => '<label class="field">' + label + ' <span class="hint">' + hint + '</span><input class="inp" type="number" min="' + lo + '" max="' + hi + '" step="1" placeholder="' + d + '" value="' + esc(S[key] === undefined ? '' : S[key]) + '" data-change="prefSetting" data-k="' + esc(key) + '" data-min="' + esc(lo) + '" data-max="' + esc(hi) + '" data-dflt="' + esc(d) + '" data-fid="' + esc(fid) + '"' + ro + '></label>';
    const pick = (label, key, opts, cur, d, hint, fid) => '<label class="field">' + label + ' <span class="hint">' + hint + '</span><select class="sel" data-change="prefSetting" data-k="' + esc(key) + '" data-dflt="' + esc(d) + '" data-fid="' + esc(fid) + '"' + ro + '>' + opts.map(([v, l]) => opt(v, l, cur)).join('') + '</select></label>';
    const chk = (label, key, on, fid, d) => '<label class="check"><input type="checkbox" data-change="' + 'prefSetting' + '" data-k="' + esc(key) + '" data-dflt="' + (d || 'FALSE') + '" data-fid="' + esc(fid) + '"' + (on ? ' checked' : '') + ro + '>' + label + '</label>';
    const go = (label, tab, ui, to) => '<button class="linkish" data-act="go" data-tab="' + esc(tab) + '"' + Object.keys(ui || {}).map(k => ' data-ui-' + k + '="' + esc(ui[k]) + '"').join('') + (to ? ' data-to="' + esc(to) + '"' : '') + '>' + label + '</button>';
    const also = links => '<p class="muted pref-also">Also see: ' + links.join(' · ') + '</p>';
    // 1. On this computer
    const local = this.panel('This computer', 'Kept in this browser only',
      // R-164 part 1 (3692): Theme (Standard · ON AIR) first, then today's buttons as Light or dark; both kept on this computer only (3693)
      '<div class="row" data-find="Theme" data-find-hint="Standard or ON AIR (studio black, the lit sign). This computer only" data-fid="pref-look"><span style="font-weight:600">Theme</span><div class="seg" role="group" aria-label="Theme">' + C.THEMES.map(([k, l]) => '<button class="' + ((App.ui.look || 'standard') === k ? 'on' : '') + '" data-act="look" data-v="' + esc(k) + '" aria-pressed="' + ((App.ui.look || 'standard') === k) + '">' + esc(l) + '</button>').join('') + '</div></div>' +
      '<div class="row" data-find="Light or dark" data-find-hint="Match device, light or dark. This computer only" data-fid="pref-theme"><span style="font-weight:600">Light or dark</span><div class="seg" role="group" aria-label="Light or dark">' + [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => '<button class="' + (App.ui.theme === k ? 'on' : '') + '" data-act="theme" data-v="' + esc(k) + '">' + l + '</button>').join('') + '</div>' +
      '<button class="btn sm" data-act="shortcuts">Keyboard shortcuts</button></div>' +
      '<div class="row" data-find="Open from the last visit" data-find-hint="Show the data kept in this browser while the Sheet is read" data-fid="pref-copy"><label class="check" style="margin:0"><input type="checkbox" data-change="copyKeep" data-fid="copy-keep"' + (COPY.on() ? ' checked' : '') + '> Open from the last visit <span class="hint">Keeps a copy of your data, student names included, in this browser, so the app shows sooner. You can make changes once the Sheet’s own data is in. Off deletes the copy.</span></label></div>' +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Also kept on this computer: filters and sorts, Cards or Table for Share the schedule and the change notice, each calendar’s switches and View settings, To-do › Hide done, the calendar file’s choices, the sound when Claude is done (Settings › General › AI), and unsaved edits (as a draft). Everything else in Settings is in the Settings sheet, the same on every computer.</p>');
    // 2. Program
    // R-45 part 2 (3735): one setting per row; App URL's longer explanations fold under How it works (appLinkPart)
    const program = this.panel('Program', 'Stored in the Settings sheet', '<div class="grid-2 pref-rows" data-pref-program>' + set('Program name', 'Program Name', '', 'In emails, posts, file names and the calendar file') +
        '<div class="app-url"><label class="field">App URL <span class="hint">The web app’s link (script.google.com/…/exec): the weekly email, alerts and reminders link to it</span><input class="inp" type="url" value="' + esc(S['App URL'] || '') + '" placeholder="https://script.google.com/…/exec" data-change="prefAppUrl" data-k="App URL" data-fid="set-App URL"' + ro + '></label>' + this.appLinkPart(ro) + '</div>' +
        '<label class="field">Archive folder <span class="hint">A Drive folder link: the yearly archive copy goes here (since 2.33.0, files you save to Drive go in Exports, a folder per kind). Blank = that school year’s folder</span><input class="inp" value="' + esc(S['Archive Folder ID'] ? 'https://drive.google.com/drive/folders/' + S['Archive Folder ID'] : '') + '" placeholder="Paste the Google Drive folder link" data-change="prefFolder" data-k="Archive Folder ID" data-fid="set-archive"' + ro + '></label>' +
        '<label class="field">Time zone <span class="hint">Read from the Sheet: set it in the Sheet’s File › Settings</span><input class="inp" value="' + esc(S['Time Zone'] || 'America/Chicago') + '" disabled></label>' +
        '<label class="field">Schools <span class="hint">One per line. An event’s home school, imports, field trips and the sign-up sheet use these names</span><textarea class="inp" style="min-height:90px" data-change="listEdit" data-k="Schools" data-fid="list-Schools"' + ro + '>' + esc(M.db.Lists.map(l => l.Schools).filter(Boolean).join('\n')) + '</textarea></label>' +
        this.postColorField(ro) + '</div>' +
      also([go('Daily hours cap, Monthly hours target, Backups wanted: Settings › Crews › Auto-fill', 'setup', { 'setup-view': 'autofill' }), go('Places (venues)', 'hm-settings', { 'hm-set': 'places' }), go('School calendar', 'hm-settings', { 'hm-set': 'year' })]));
    // 3. Home and Overviews (607–614, 608)
    const home = this.panel('Today and Needs you', 'Stored in the Settings sheet',  // 2.85.0 (R-118 slice 2): was Home and Overviews
      '<div class="grid-2">' + num('Look ahead', C.PREF_KEYS.lookAhead, 14, 1, 60, 'Days ahead for Prep tasks due and the weekly email’s parts. Blank = 14', 'pref-look') +
        num('Needs you: lines per workspace', C.PREF_KEYS.needsLines, 1, 1, 10, 'Each workspace’s Needs you strip lists this many, then “+N more on Today”. Blank = 1 (one line)', 'pref-lines') +
        num('Next up: shifts', C.PREF_KEYS.nextUp, 8, 1, 30, 'Today › Next up. Blank = 8', 'pref-next') +
        num('Fairness: flag below (% of the average)', C.PREF_KEYS.fairPct, 50, 5, 100, 'The Fairness card and email part. Blank = 50 (half)', 'pref-fairpct') +
        pick('Fairness: hours for', C.PREF_KEYS.fairBy, [['Month', 'The month on screen'], ['School year', 'The whole school year']], P.fairBy === 'year' ? 'School year' : 'Month', 'Month', 'Auto-fill balances by school year unless you change it. The picked rate follows the same choice', 'pref-fairby') +
        pick('Calendars: week starts on', C.PREF_KEYS.weekStart, [['Sunday', 'Sunday'], ['Monday', 'Monday']], P.weekStart ? 'Monday' : 'Sunday', 'Sunday', 'Today and Events › Calendar', 'pref-week') +
        num('To-do: fold items due more than', C.PREF_KEYS.todoFold, 7, 0, 60, 'days away, under “N more later this month” (they don’t count in Needs you). 0 = never fold. Blank = 7', 'pref-fold') + '</div>' +
      '<div style="margin-top:16px">' + LAY.prefs() + '</div>' +  // 2.24.0 (R-29, decision 705)
      also([go('Field trip forms: days before the shift (Settings › General › Your to-do)', 'setup', { 'setup-view': 'todo' }, '[data-fid="td-tripdays"]'), go('Settings › Independent › Sign-ups lists', 'i-setup', { 'i-setup': 'overview' }), go('Weekly email', 'setup', { 'setup-view': 'weekly' })]));
    // 4. Messages (626)
    const hide = C.postHidden(S);
    // 2.22.0 (decision 617): the Scheduler's message texts, each set once. 618: Remind them… uses the scheduled reminder's text.
    const msgs = Object.keys(C.MSG_TEXTS).map(id => { const t = C.msgText(S, id), det = 'msg-' + id;
      return '<details class="h-text" data-det="' + esc(det) + '"' + (id === 'post' ? ' data-find-hint="ParentSquare post"' : '') + (App.tmp.hDet && App.tmp.hDet[det] ? ' open' : '') + '><summary><b>' + esc(t.name) + '</b>' + (t.custom ? ' ' + tag('Yours', 'info') : '') + '</summary><div class="stack" style="gap:8px;margin-top:8px">' +
        '<label class="field">Subject<input class="inp sm" value="' + esc(t.subject) + '" data-change="prefMsg" data-id="' + esc(id) + '" data-part="subject" data-fid="msg-' + esc(id) + '-s"' + ro + '></label>' +
        '<label class="field">Above <span class="hint">Before the app’s part' + (id === 'post' ? ' (the cards or table)' : id === 'notice' ? ' (the list of changes)' : id === 'schedule' ? ' (the student’s shifts)' : ' (what moved)') + '</span><textarea class="inp" rows="3" data-change="prefMsg" data-id="' + esc(id) + '" data-part="above" data-fid="msg-' + esc(id) + '-a"' + ro + '>' + esc(t.above) + '</textarea></label>' +
        '<label class="field">Below <span class="hint">After it. Leave empty for nothing</span><textarea class="inp" rows="2" data-change="prefMsg" data-id="' + esc(id) + '" data-part="below" data-fid="msg-' + esc(id) + '-b"' + ro + '>' + esc(t.below) + '</textarea></label>' +
        '<p class="muted" style="margin:0;font-size:13px">Filled in each time: ' + esc(t.words) + '.</p>' + Compose.unknownNote([t.subject, t.above, t.below], t.words) +  // B-22 (2485)
        (t.custom ? '<button class="btn xs ghost" data-act="prefMsgReset" data-id="' + esc(id) + '"' + ro + '>Reset to default</button>' : '') + '</div></details>'; }).join('');
    const messages = this.panel('Messages', 'Stored in the Settings sheet',
      '<p class="muted" style="margin:0 0 8px;font-size:13px">Set once; each new send window starts from these, and you can still change one message there. A month you already copied or emailed keeps its words; Reset to default in its window picks up these.</p>' + msgs +
      '<p class="muted" style="margin:12px 0 12px;font-size:13px">Availability › Remind them… uses the reminder text in ' + go('Settings › Crews › Availability reminder', 'setup', { 'setup-view': 'reminder' }, '[data-fid="rem-message"]') + ', with the shifts still open added.</p>' +
      '<div class="field" data-find="Share the schedule: rows" data-find-hint="Which rows the ParentSquare post’s table shows" data-fid="pref-postrows">Share the schedule: rows <span class="hint">Untick a row to leave it out of the post. Crew rows always show</span>' +
        '<div class="row" style="gap:4px 12px">' + C.POST_ROWS.map(r => '<label class="check"><input type="checkbox" data-change="prefPostRow" data-row="' + esc(r) + '"' + (hide[r] ? '' : ' checked') + ro + '>' + esc(r === 'Shadowing' ? '“(shadowing …)” after a learner' : r === 'Event' || r === 'Date' ? r + ' (table only: always on a card)' : r) + '</label>').join('') + '</div></div>' +
      also([go('Tell people › Post the schedule', 'export', { 'export-view': 'parentsquare' }), go('Availability reminder (its text)', 'setup', { 'setup-view': 'reminder' }), go('Settings › Hiring › Emails and signature', 'h-setup', { 'h-setup': 'emails' })]));
    // 5. Auto-fill and exports (620, 621)
    const ao = H.autoOpts(), bo = H.boxOpts(), lst = k => (M.db.Lists || []).map(l => l[k]).filter(Boolean);
    // 2.45.0 (R-62, 1315, 1318): the sliders (Settings › Auto-fill Weights) and the five boxes that stay boxes.
    const aw = H.autoWeights(), wShown = C.weightsShownNow(M);
    const autof = this.panel('Auto-fill', 'Stored in the Settings sheet',
      '<div class="grid-2" style="margin-bottom:12px">' +         set('Daily hours cap', 'Daily Hours Cap', 'number', 'Auto-fill never goes past this in one day, and Needs a decision flags a longer day. Blank = no limit') +
        set('Monthly hours target', 'Monthly Hours Target', 'number', 'Auto-fill moves a student up while they’re under it and down once a shift would take them past it (Tune Auto-fill › Monthly target). People shows each student’s pace against it. Blank = no target') +
        '<label class="field">Backups wanted per shift <span class="hint">Spare Yes answers wanted beyond the positions. Blank = 1. Also in Settings › Crews › Event types, per type</span><input class="inp" type="number" min="0" max="20" step="1" placeholder="1" value="' + esc(S['Sign-up Backups Wanted'] === undefined ? '' : S['Sign-up Backups Wanted']) + '" data-change="settingWhole" data-k="Sign-up Backups Wanted" data-max="20" data-fid="set-backups"' + ro + '></label>' + '</div>' +
      // R-129 part 2 (his Nov 11 note, D-b): off by default; the Schedule draws through Core.schedShifts
      '<label class="check" style="margin-bottom:12px" data-find="Hide cancelled events on the Schedule" data-fid="set-sched-hide-cancelled"><input type="checkbox" data-change="settingBool" data-k="' + esc(C.SCHED_HIDE_CANCELLED_KEY) + '"' + (C.schedHideCancelled(S) ? ' checked' : '') + ro + '><span>Hide cancelled events on the Schedule<span class="hint" style="display:block">Their columns leave the month’s grid and the shift list. The events stay in Events, marked Cancelled; nothing is deleted.</span></span></label>' +
      // 2.95.2 (R-118 step 6 release 4c, 2434; 1/4: "usually leave these, then boxes and sliders"): the hour limits are the first thing; the
      // options and the sliders (the same as Tune Auto-fill on the schedule) fold under one group
      SETUPNAV.more('af-tune', 'Auto-fill options and sliders (the same as Tune Auto-fill)',
      '<div class="field" data-find="Auto-fill options" data-find-hint="Fill this shift or the whole month, Even hours by, skills, the even-out pass" data-fid="pref-auto">Auto-fill options <span class="hint">The same boxes as Schedule › Tune Auto-fill › More options</span>' +
        '<div class="row" style="padding:4px 0 8px"><span style="font-weight:600">Fill</span><div class="seg sm" role="group" aria-label="Auto-fill scope"><button class="' + (ao.scope === 'shift' ? 'on' : '') + '" data-act="autoScope" data-pref="1" data-v="shift"' + ro + '>This shift</button><button class="' + (ao.scope === 'month' ? 'on' : '') + '" data-act="autoScope" data-pref="1" data-v="month"' + ro + '>Whole month</button></div>' +
        '<span style="font-weight:600;margin-left:8px">Even hours by</span><div class="seg sm" role="group" aria-label="Even hours by"><button class="' + (ao.balanceBy === 'month' ? '' : 'on') + '" data-act="autoBalanceBy" data-pref="1" data-v="year"' + ro + '>School year</button><button class="' + (ao.balanceBy === 'month' ? 'on' : '') + '" data-act="autoBalanceBy" data-pref="1" data-v="month"' + ro + '>Month</button></div></div>' +
        '<div class="row" style="gap:2px 12px">' + TUNE.BOXES.map(([k, l]) => '<label class="check"><input type="checkbox" data-change="autoOpt" data-k="' + esc(k) + '"' + (ao[k] ? ' checked' : '') + ro + '>' + l + '</label>').join('') + '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn xs ghost" data-act="resetAutoOpts" data-pref="1"' + ro + '>Reset boxes to default</button>' + (C.autoOptionsSaved(S) ? '' : '<span class="muted" style="font-size:13px">Not in the Sheet yet: this computer’s choices until you change one.</span>') + '</div></div>' +
      '<div class="field" data-find="Auto-fill weights" data-find-hint="Tune Auto-fill’s sliders: ' + esc(C.WEIGHTS.map(w => w.label).join(', ')) + '" data-fid="pref-weights" data-set-key="' + esc(C.WEIGHT_KEY) + '">Auto-fill weights <span class="hint">The sliders in Schedule › Tune Auto-fill, where you see their effect as you move them. 100% is the default</span>' +
        '<div class="pref-w">' + wShown.map(x => '<label class="pref-wr" title="' + esc(TUNE.hint(x)) + '"><span class="pref-wl">' + esc(x.label) + '</span><input type="range" min="0" max="' + C.WEIGHT_MAX + '" step="5" value="' + aw[x.id] + '" data-change="prefWeight" data-w="' + esc(x.id) + '" data-fid="pw-' + esc(x.id) + '" list="pref-ticks" aria-label="' + esc(x.label) + '"' + ro + '><output class="tnum">' + TUNE.pct(aw[x.id]) + '</output></label>').join('') + '<datalist id="pref-ticks"><option value="100"></option></datalist></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn xs ghost" data-act="prefWeightsDefault"' + ro + (C.weightsValue(aw) === C.weightsValue(C.weightsDefault()) ? ' disabled' : '') + '>Reset sliders to default</button><button class="btn xs ghost" data-act="go" data-tab="schedule"' + ro + '>Open the schedule to tune</button></div></div>') +
      also([go('Skills (shadow weight, camera rotation)', 'setup', { 'setup-view': 'skills' })]));
    const boxDefaults = '<div class="grid-2">' + [['source', 'BoxCast source', 'BoxCast Sources'], ['type', 'BoxCast broadcast type', 'BoxCast Types'], ['resolution', 'BoxCast resolution', 'BoxCast Resolutions']].map(([k, l, li]) =>
        '<label class="field">' + l + ' <span class="hint">Files › BoxCast import starts with this</span><select class="sel" data-change="boxOpt" data-k="' + esc(k) + '" data-fid="pref-box-' + esc(k) + '"' + ro + '>' + lst(li).concat(lst(li).indexOf(bo[k]) < 0 ? [bo[k]] : []).map(x => opt(x, x, bo[k])).join('') + '</select></label>').join('') + '</div>';
    // 6. BoxCast: its defaults, its lists and each school's broadcast channel (625)
    const ch = C.schoolChannels(S), schools = lst('Schools'), chans = lst('Broadcast Channels');
    const chSel = (school, label) => '<label class="field">' + esc(label) + '<select class="sel sm" data-change="prefChannel" data-school="' + esc(school) + '" data-fid="pref-ch-' + esc(school || 'none') + '"' + ro + '>' + opt('', 'No channel', ch[school] || '') +
      chans.concat(ch[school] && chans.indexOf(ch[school]) < 0 ? [ch[school]] : []).map(x => opt(x, x, ch[school] || '')).join('') + '</select></label>';
    const listBox = k => '<label class="field">' + k + ' <span class="hint">One per line</span><textarea class="inp" style="min-height:110px" data-change="listEdit" data-k="' + esc(k) + '" data-fid="list-' + esc(k) + '"' + ro + '>' + esc(M.db.Lists.map(l => l[k]).filter(Boolean).join('\n')) + '</textarea></label>';
    // 2.61.0 (R-85, 1710): the description BoxCast gets from an event's notes (typed Broadcast description wins; no notes, no description; no sponsor)
    const bdt = C.boxDescTemplate(S), bdCustom = String(S[C.BOX_DESC_KEY] || '') !== '';
    const boxDesc = '<label class="field" style="margin-top:12px" data-find="BoxCast description from notes" data-find-hint="The description template: {event} {home} {school} {opponent} {venue} {date} {notes}">Description from notes <span class="hint">A broadcast whose event has notes gets this description (a Broadcast description typed on the event wins). No notes, no description. Filled in: {event} {home} {school} {opponent} {venue} {date} {notes}</span>' +
      '<input class="inp" value="' + esc(bdt) + '" maxlength="300" data-change="boxDescT" data-fid="pref-box-desc"' + ro + '></label>' + (bdCustom && !ro ? '<button class="btn xs ghost" data-act="boxDescReset" data-fid="pref-box-desc-reset">Reset to default</button>' : '');
    const dropdowns = this.panel('BoxCast', 'Files › BoxCast import and each event’s broadcast channel', boxDefaults + boxDesc + MXP.setup(ro) +  // R-86
      '<div class="grid-2" style="margin-top:12px">' + ['Broadcast Channels', 'BoxCast Sources', 'BoxCast Types', 'BoxCast Resolutions'].map(listBox).join('') + '</div>' +
      '<div class="field" style="margin-top:16px" data-find="Broadcast channel for each school" data-find-hint="The Automatic channel on an event: by its home school" data-fid="pref-channels">Broadcast channel for each school <span class="hint">An event’s Automatic channel comes from its home school. A school with no channel needs one picked on the event</span>' +
        '<div class="grid-2" style="margin-top:8px">' + schools.map(sc => chSel(sc, sc)).join('') + chSel('', 'No home school (district events)') + '</div></div>' +
      also([go('Files › BoxCast import', 'export', { 'export-view': 'boxcast' })]));
    // 7. Hours (2.27.0, R-21, decisions 784, 785; your Change on 777)
    const K = C.HOURS_KEYS;
    const hours = this.panel('Hours', 'Stored in the Settings sheet',
      '<div class="grid-2">' + num('Close enough (minutes)', K.close, 60, 15, 300, 'A week whose Skyward hours are this close to the app’s isn’t a check. Blank = 60', 'pref-hrs-close') +
        num('Event check: students', K.minCrew, 3, 2, 20, 'Students who worked only that event that week before its times are checked. Blank = 3', 'pref-hrs-crew') +
        num('Event check: minutes', K.eventGap, 45, 15, 240, 'How far the crew’s typical hours must be from the plan. Blank = 45', 'pref-hrs-gap') +
        num('Monthly import: day of the month', K.importDay, 1, 1, 28, 'The To-do asks for the Skyward report on this day each month. Blank = 1', 'pref-hrs-day') + '</div>' +
      '<p class="muted pref-also">Also see Hours: ' + [go('Checks', 'k-checks', {}), go('Import', 'k-import', {})].join(' · ') + '</p>');  // 2.91.0: short links, so they keep their room on a phone
    return { local, program, home, messages, autof, dropdowns, hours };  // 2.48.0 (R-44, 1389): each part lives in its own place now
  },

  /* ---------------- weekly email (2.10.0, R-18): one email to you each week; Core.weeklyEmail builds it */
  WEEKLY_HINTS: { week: 'Each shift: time, venue, crew, broadcast, field trip, prep', open: 'Shifts with open positions', decide: 'Scheduled people not confirmed available',
    signups: 'Shifts short of Yes answers or with no backup', answers: 'How many students haven’t answered', problems: 'Overlaps, long days, doubles, inactive students',
    posting: 'Not published yet, or changes since the last post', trips: 'Requests in the next 3 weeks still To do or changed', tasks: 'Due in 14 days, overdue first',
    notices: 'Skill notices, counted by kind', health: 'Data errors (Settings › Crews › Data check)', hiring: 'Hiring steps due soon (Hiring › Season › Hiring steps) and invites to send; left out when there’s nothing', todo: 'Overdue and due this week: your tasks, attendance, prep, field trip forms',
    next: 'Next week’s shifts, one line each', fairness: 'Students below half the team’s average hours this month' },
  weekly() {
    const S = App.M.settings, o = C.weeklyOptions(S), st = App.tmp.weekly, dis = App.readOnly() ? ' disabled' : '';
    const saved = C.weeklyOptions(C.settingsMap(Store.base));  // the status line shows the schedule as saved
    if (!st && !App.tmp.weeklyAsk && !SetFind.building) { App.tmp.weeklyAsk = true; setTimeout(() => Act.weeklyCheck(), 0); }
    const pend = C.WEEKLY_KEYS.some(k => Store.pending.has('Settings\u0001' + k));
    const sel = (label, k, fid, opts, cur, hint) => '<label class="field">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '<select class="sel" data-change="weeklySetting" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + dis + '>' + opts.map(([v, l]) => opt(v, l, cur)).join('') + '</select></label>';
    const outlook = App.HM && App.HM.opt.inviteTo;
    const hours = []; for (let h = 5; h <= 21; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    let status = '';
    if (!st) status = BUSY.line('Checking the schedule…');
    else if (st.error) status = '<div class="note warn">Couldn’t read the schedule: ' + esc(st.error) + '</div>';
    else {
      const L = st.last, kv = [[pend ? 'Saved schedule' : 'Status', st.on ? '<span class="tag ok">On</span> ' + esc(saved.dayName + 's, ' + C.hourRange(saved.hour)) : '<span class="tag outline">Off</span> <span class="muted" style="font-size:13px">Tick “Send me the weekly email” below to turn it on.</span>']];
      if (st.on && st.next) kv.push(['Next', esc(C.fmtDate(st.next.slice(0, 10)) + ', ' + C.hourRange(+st.next.slice(11, 13)))]);
      if (L) kv.push([L.kind === 'test' ? 'Last test' : 'Last sent', L.ok ? esc(at(L.at)) + (L.skipped ? ' · quiet week, no email' : '') : '<span class="tag bad">Failed</span> ' + esc(at(L.at))]);
      if (st.to && st.to.length) kv.push(['Goes to', esc(st.to.join(' and '))]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (L && !L.ok ? '<div class="note bad" style="margin-top:12px">' + esc(L.message) + '</div>' : '') + (st.note ? '<div class="note warn" style="margin-top:12px">' + esc(st.note) + '</div>' : '') +
        (st.fixed ? '<div class="note" style="margin-top:12px">' + esc(st.fixed) + '</div>' : '');
    }
    const settings = '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-change="weeklySetting" data-k="Weekly Email" data-fid="we-on"' + (o.on ? ' checked' : '') + dis + '> Send me the weekly email</label>' +
      '<div class="grid-2">' + sel('Day', 'Weekly Email Day', 'we-day', C.WEEKDAY_NAMES.map(d => [d, d]), o.dayName) +
      sel('Hour', 'Weekly Email Hour', 'we-hour', hours, String(o.hour), 'It arrives within the hour; Google picks the minute') +
      sel('Send to', 'Weekly Email To', 'we-to', [['Google', 'Your Google account'], ['Outlook', 'Your Outlook address'], ['Both', 'Both']], o.to.charAt(0).toUpperCase() + o.to.slice(1),
        'Google account = the one the app runs as. ' + (outlook ? 'Outlook: ' + esc(outlook) + ' (Settings › Hiring › Outlook and automation)' : 'Your Outlook address is blank: set it in Settings › Hiring › Outlook and automation')) +
      sel('Quiet weeks', 'Weekly Email Quiet Weeks', 'we-quiet', [['Send', 'Send a short email'], ['Skip', 'Skip that week']], o.quiet === 'skip' ? 'Skip' : 'Send', 'A week with no shifts and nothing that needs you') +
      sel('Student names', 'Weekly Email Names', 'we-names', [['Short', 'First name + last initial'], ['Full', 'Full names']], o.names === 'full' ? 'Full' : 'Short', 'The email may be read on a phone or forwarded') +
      sel('Covers next week from', 'Weekly Email Next Week From', 'we-nextfrom', C.WEEKDAY_NAMES.map(d => [d, d]), C.WEEKDAY_NAMES[o.nextFrom], 'Sent before this day it covers this week; from this day on, the coming week. Friday = Monday–Thursday this week') + '</div>';  // 2.21.0 (decision 616)
    const P = C.prefOptions(S), td = C.todoOptions(S), hints = Object.assign({}, this.WEEKLY_HINTS, { trips: 'Requests in the next ' + plural(td.tripDays, 'day') + ' still To do or changed', tasks: 'Due in ' + plural(P.lookAhead, 'day') + ', overdue first',
      fairness: 'Students below ' + (P.fairPct === 50 ? 'half' : P.fairPct + '%') + ' of the team’s average hours ' + (P.fairBy === 'year' ? 'this school year' : 'this month') });  // 2.21.0: the hints follow your numbers
    const parts = '<div class="we-parts">' + C.WEEKLY_PARTS.map(([id, label]) => '<label class="check"><input type="checkbox" data-change="weeklyPart" data-part="' + esc(id) + '"' + (o.parts[id] ? ' checked' : '') + dis + '> ' + esc(label) +
      ' <span class="muted" style="font-weight:400">' + esc(hints[id] || '') + '</span></label>').join('') + '</div>';
    const buttons = '<div class="row" style="gap:8px;margin-top:4px"><button class="btn sm" data-act="weeklyPreview">' + icon('eye') + 'Preview</button>' +
      '<button class="btn sm" data-act="weeklyTest"' + (App.tmp.weeklyBusy ? BUSY.attr(1) : App.readOnly() ? ' disabled' : '') + '>' + icon('mail') + (App.tmp.weeklyBusy ? 'Sending…' : 'Send me a test') + '</button></div>' +
      (pend ? '<div class="note warn" style="margin-top:12px">Save to put these changes into the schedule. Send me a test uses what is saved.</div>' : '');
    return this.panel('Weekly email to you', 'One email to you each week: this week’s shifts and everything that needs you', status + '<p class="muted" style="margin:12px 0 0">It goes only to you: never to students, and never with phone numbers, email addresses or district IDs. Each item links into the app.</p>' + buttons) +
      this.panel('When and where', 'Saving re-makes the weekly schedule in Google', settings) +
      this.panel('What’s in it', 'Each part uses the same rule as its Needs you row on Today; parts with nothing to report become one “All clear” line', parts +
        '<p class="muted" style="font-size:13px;margin:8px 0 0">The parts look ' + plural(P.lookAhead, 'day') + ' ahead (Settings › General › Today and Needs you › Look ahead).</p>');  // 2.48.0 (1397): the reminder is Settings › Crews › Availability reminder
  },
  /* ---------------- availability reminder to students (2.10.1): Core.reminderPlan builds it; the server sends it */
  reminder() {
    const S = App.M.settings, o = C.reminderOptions(S), saved = C.reminderOptions(C.settingsMap(Store.base)), st = App.tmp.reminder, dis = App.readOnly() ? ' disabled' : '';
    if (!st && !App.tmp.reminderAsk && !SetFind.building) { App.tmp.reminderAsk = true; setTimeout(() => Act.reminderCheck(), 0); }
    const pend = C.REMINDER_KEYS.some(k => Store.pending.has('Settings\u0001' + k));
    const sel = (label, k, fid, opts, cur, hint) => '<label class="field">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '<select class="sel" data-change="weeklySetting" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + dis + '>' + opts.map(([v, l]) => opt(v, l, cur)).join('') + '</select></label>';
    const hours = []; for (let h = 5; h <= 21; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    let status = '';
    if (!st) status = BUSY.line('Checking the schedule…');
    else if (st.error) status = '<div class="note warn">Couldn’t read the schedule: ' + esc(st.error) + '</div>';
    else {
      const L = st.last, kv = [[pend ? 'Saved schedule' : 'Status', st.on ? '<span class="tag ok">On</span> ' + esc(saved.everyLabel + ', ' + saved.dayName + 's ' + C.hourRange(saved.hour)) : '<span class="tag outline">Off</span> <span class="muted" style="font-size:13px">Tick “Send students an availability reminder” below to turn it on.</span>']];
      if (st.on && st.next) kv.push(['Next', esc(C.fmtDate(st.next.slice(0, 10)) + ', ' + C.hourRange(+st.next.slice(11, 13)))]);
      if (L) kv.push([L.kind === 'test' ? 'Last test' : 'Last run', L.ok ? esc(at(L.at)) + ' · ' + esc(L.message || '') : '<span class="tag bad">Failed</span> ' + esc(at(L.at))]);
      kv.push(['Goes to', esc(plural(st.students, 'student') + ' on Bcc (' + plural(st.addresses, 'address', 'addresses') + '), you in To')]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (L && !L.ok ? '<div class="note bad" style="margin-top:12px">' + esc(L.message) + '</div>' : '') +
        (st.skip ? '<div class="note warn" style="margin-top:12px">If it ran now, it would not send: ' + esc(st.skip) + '</div>' : '') +
        (st.fixed ? '<div class="note" style="margin-top:12px">' + esc(st.fixed) + '</div>' : '');
    }
    const nWeeks = /^\dw$/.test(o.every) && o.every !== '1w';
    const fields = '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-change="weeklySetting" data-k="Student Reminder" data-fid="rem-on"' + (o.on ? ' checked' : '') + dis + '> Send students an availability reminder</label>' +
      '<div class="grid-2">' + sel('How often', 'Student Reminder Every', 'rem-every', C.REMINDER_EVERY, o.every) +
      sel('Reminder day', 'Student Reminder Day', 'rem-day', C.WEEKDAY_NAMES.map(d => [d, d]), o.dayName) +
      sel('Reminder hour', 'Student Reminder Hour', 'rem-hour', hours, String(o.hour), 'It goes within the hour; Google picks the minute') +
      (nWeeks ? '<label class="field">Count weeks from <span class="hint">The first send is the first ' + esc(o.dayName) + ' on or after this date. Blank = a fixed calendar</span><input class="inp" type="date" value="' + esc(o.start) + '" data-change="weeklySetting" data-k="Student Reminder Start" data-fid="rem-start"' + dis + '></label>' : '') +
      sel('Who', 'Student Reminder Who', 'rem-who', [['All', 'Every active student'], ['Missing', 'Only students missing answers']], o.who === 'missing' ? 'Missing' : 'All', 'Missing = no answer for a shift in the next ' + plural(o.weeks, 'week')) +
      '<label class="field">Look ahead <span class="hint">Weeks of shifts that count for Missing and for Only when shifts are coming up (1–26)</span><input class="inp" type="number" min="1" max="26" step="1" placeholder="6" value="' + esc(S['Student Reminder Weeks Ahead'] || '') + '" data-change="weeklySetting" data-k="Student Reminder Weeks Ahead" data-fid="rem-weeks"' + dis + '></label>' + '</div>' +  // 2.21.0 (decision 615)
      '<div class="stack" style="gap:4px;margin-top:8px"><label class="check"><input type="checkbox" data-change="weeklySetting" data-k="Student Reminder Personal" data-fid="rem-personal"' + (o.personal ? ' checked' : '') + dis + '> Also personal emails <span class="muted" style="font-weight:400">School emails always; personal ones only if ticked</span></label>' +
      '<label class="check"><input type="checkbox" data-change="weeklySetting" data-k="Student Reminder Only With Shifts" data-fid="rem-only"' + (o.onlyWithShifts ? ' checked' : '') + dis + '> Only when shifts are coming up <span class="muted" style="font-weight:400">Skips weeks with no shifts in the next ' + plural(o.weeks, 'week') + ' (breaks, summer)</span></label></div>' +
      '<label class="field" style="margin-top:8px">Subject<input class="inp" value="' + esc(o.subject) + '" data-change="weeklySetting" data-k="Student Reminder Subject" data-fid="rem-subject"' + dis + '></label>' +
      '<label class="field" style="margin-top:8px">Message <span class="hint">{forms} becomes the link to the Crew form (or this year’s open availability forms; never one in testing); {program} the program name; {shifts} the shifts still waiting for answers (Availability › Remind them… only; it adds them at the end otherwise)</span><textarea class="inp" rows="7" data-change="weeklySetting" data-k="Student Reminder Message" data-fid="rem-message"' + dis + '>' + esc(o.message) + '</textarea></label>';
    const buttons = '<div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" data-act="reminderPreview">' + icon('eye') + 'Preview</button>' +
      '<button class="btn sm" data-act="reminderTest"' + (App.tmp.reminderBusy ? BUSY.attr(1) : App.readOnly() ? ' disabled' : '') + '>' + icon('mail') + (App.tmp.reminderBusy ? 'Sending…' : 'Send me a test') + '</button></div>' +
      (pend ? '<div class="note warn" style="margin-top:12px">Save to put these changes into the schedule. Send me a test uses what is saved.</div>' : '');
    return this.panel('Availability reminder to students', 'Asks students to fill out both availability forms with their most up-to-date availability, on a schedule',
      status + '<p class="muted" style="margin:12px 0 0">Students on Bcc, you in To, from your account. It shows in Availability as the last reminder emailed, like one you send yourself.</p>' + buttons) +
      this.panel('Reminder: when, who and what', 'Saving re-makes its schedule in Google', fields);
  },

  /* ---------------- shifts on students' calendars and the day-before reminder: Core.shiftCalPlan and shiftRemindPlan; gas/ShiftCal.gs sends */
  shiftcal() {
    const S = App.M.settings, o = C.shiftCalOptions(S), st = App.tmp.shiftCal, ro = App.readOnly(), dis = ro ? ' disabled' : '', busy = App.tmp.shiftCalBusy;
    if (!st && !App.tmp.shiftCalAsk && !SetFind.building) { App.tmp.shiftCalAsk = true; setTimeout(() => Act.shiftCalCheck(), 0); }
    const pend = C.SHIFT_CAL_KEYS.some(k => Store.pending.has('Settings\u0001' + k));
    const hours = []; for (let h = 5; h <= 21; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const at = x => C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16));
    const tag = on => on ? '<span class="tag ok">On</span>' : '<span class="tag outline">Off</span>';
    const ran = L => (L.ok ? '' : '<span class="tag bad">Problem</span> ') + esc(at(L.at) + ' · ' + L.message);
    let status = '';
    if (!st) status = BUSY.line('Checking the calendars…');
    else {
      const kv = [['Calendars', tag(st.on) + (st.out ? ' ' + esc(plural(st.out, 'coming shift') + ' on students’ calendars') : '') + (st.on && st.waiting ? ' ' + esc(plural(st.waiting, 'change') + ' waiting for the next hourly run') : '')], ['Reminder', tag(st.remind)]];
      if (st.last) kv.push(['Last update', ran(st.last)]);
      if (st.lastRemind) kv.push(['Last reminder', ran(st.lastRemind)]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (st.error ? '<div class="note warn" style="margin-top:12px">' + esc(st.error) + '</div>' : '') +
        (st.noMail ? '<div class="note warn" style="margin-top:12px">' + esc(plural(st.noMail, 'student') + ' with a coming shift ' + (st.noMail === 1 ? 'has' : 'have') + ' no school email on file, so nothing reaches them.') + '</div>' : '');
    }
    const btn = (kind, label, ic) => '<button class="btn sm" data-act="shiftCalDo" data-kind="' + kind + '"' + (busy === kind ? BUSY.attr(1) : ro || busy ? ' disabled' : '') + '>' + icon(ic) + (busy === kind ? 'Working…' : label) + '</button>';
    const buttons = '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' + btn('test', 'Send me a test', 'mail') + (st && st.test ? btn('testMove', 'Move the test an hour later', 'clock') + btn('testRemove', 'Remove the test', 'x') : '') +
      (st && st.on ? btn('now', 'Update calendars now', 'refresh') : '') + (st && !st.on && st.out ? btn('clear', 'Take shifts off students’ calendars…', 'x') : '') + '</div>' +
      (pend ? '<div class="note warn" style="margin-top:12px">Save to put these changes to work. The buttons use what is saved.</div>' : '');
    const check = (k, fid, on, label) => '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-change="weeklySetting" data-k="' + k + '" data-fid="' + fid + '"' + (on ? ' checked' : '') + dis + '> ' + label + '</label>';
    return this.panel('Shifts on calendars', 'Each student’s shifts on their own calendar, and a reminder the day before', status +
        '<p class="muted" style="margin:12px 0 0">Send me a test goes only to you: a test shift on your calendar and a sample reminder email.</p>' + buttons) +
      this.panel('Students’ calendars', 'Crew shifts in months you have posted, and Independent games students signed up to film', check('Shift Calendar', 'sc-on', o.on, 'Put shifts on students’ calendars') +
        '<p class="muted" style="margin:0 0 12px;font-size:13px">Each student gets a Google invitation at their school email for each shift, with their own position and nobody else’s. A filmer gets one for each game they hold; a substitute gets it once you confirm them. Only what is still to come goes out. It moves, changes or goes away within about an hour of the schedule changing, once you’ve stopped working in the app for ten minutes. The first run sends one invitation for every coming shift.</p>' +
        '<label class="field">Calendar ID <span class="hint">The invitations sit on this calendar of yours, one for each student on a shift. Make a separate one in Google Calendar, then copy its Calendar ID from Settings and sharing › Integrate calendar. Blank = your main calendar</span><input class="inp" value="' + esc(S['Shift Calendar ID'] || '') + '" placeholder="Your main calendar" data-change="weeklySetting" data-k="Shift Calendar ID" data-fid="sc-id"' + dis + '></label>') +
      this.panel('Day-before reminder', 'One email to each student with a crew shift tomorrow. Filmers have their own: Settings › Independent › Filmer reminders', check('Shift Reminder', 'sc-remind', o.remind, 'Email students the day before a shift') +
        '<label class="field">Reminder hour <span class="hint">It goes within an hour or so of this time. A student added later that evening still gets one</span><select class="sel" data-change="weeklySetting" data-k="Shift Reminder Hour" data-fid="sc-hour"' + dis + '>' + hours.map(([v, l]) => opt(v, l, String(o.hour))).join('') + '</select></label>');
  },

  /* ---------------- updates (2.6.0): install a release zip from the Drive folder, or roll back */
  updInfo() { const t = App.tmp.updates; return (t && t.info) || (App.boot && App.boot.updates) || { mode: 'manual' }; },
  updatesBadge() { const u = this.updInfo(); return !!((u.warnings && u.warnings.length) || (App.tmp.updates && App.tmp.updates.info && App.tmp.updates.info.updateAvailable)); },
  /** 2.96.0 (R-120 part 1, decisions 2462–2467): Opening the app: the last 10 opens on this computer, each stage in seconds. */
  opening() {
    const O = C.openTimes(OPENS.list(), (App.boot && App.boot.version) || C.VERSION), preview = Api.demo;
    const label = 'Opening the app <span class="muted" style="font-weight:400">· how long each part took' + (O.rows.length ? ', the last ' + plural(O.rows.length, 'time') : '') + ' on this computer</span>';
    if (!O.rows.length) return '<div data-fid="upd-opening" style="margin-top:12px">' + SETUPNAV.more('upd-opening', label, '<p class="muted" style="margin:0">Nothing yet: the times appear here after the app next opens on this computer.</p>', false) + '</div>';
    let h = '<p style="margin:0">' + (O.verdict ? '<b>' + esc(O.verdict) + '</b> ' : '') + (O.usual && O.rows.length > 1 && (O.rows[0].cells.find(c => c.slow) || {}).key !== O.usual.key ?'Usually the slowest: ' + esc(O.usual.label) + ' (' + O.usual.n + ' of ' + O.usual.of + '). ' : '') + 'To get it fixed, press <b>Copy the numbers</b> and paste them in the chat with Claude.</p>' +
      // 2.101.0 (R-120 part 2a, 2561): the last open's Draw page in its four parts, readable without the table (a phone shows only its first columns)
      (O.parts ? '<p style="margin:8px 0 0" data-fid="upd-open-parts">Last open’s Draw page (' + esc(O.parts.page) + ') in ' + (O.parts.cells.length === 5 ? 'five' : 'four') + ' parts: ' +
        O.parts.cells.map(c => (c.slow ? '<b>' : '') + esc(c.head) + ' ' + esc(c.s) + (c.note ? ' (' + esc(c.note) + ')' : '') + (c.slow ? '</b>' : '')).join(' + ') + '.</p>' : '') +
      '<div class="scroll-x" style="margin-top:8px"><table class="tbl open-tbl" data-fid="upd-open-times"><thead>' +
      // 2.101.0 (R-120 part 2a): a heading over Draw page's four parts, so they read as its parts
      (() => { const i = O.stages.findIndex(s => s.part), n = O.stages.filter(s => s.part).length;
        return '<tr class="open-group-row"><th></th><th colspan="' + (i + 1) + '"></th><th colspan="' + n + '" class="open-group">Draw page, in parts</th><th colspan="' + (O.stages.length - i - n + 2) + '"></th></tr>'; })() +
      '<tr><th>When</th><th title="Until the app shows: every column up to Draw page">Total</th>' +
      O.stages.map(s => '<th title="' + esc(s.label) + '"' + (s.part ? ' class="open-part"' : '') + '>' + esc(s.head) + '</th>').join('') + '<th>Code from</th><th title="Where this open’s app code came from: the copy kept on this computer, or sent by the server (the first open after an update)">App code from</th></tr></thead><tbody>' +
      // Q-041: the date and the time each stay whole; the cell breaks between them only when the 19 columns need the room
      O.rows.map(r => '<tr><td>' + (m => m ? '<span style="white-space:nowrap">' + esc(m[1]) + '</span> <span style="white-space:nowrap">' + esc(m[2]) + '</span>' : '<span style="white-space:nowrap">' + esc(r.when) + '</span>')(/^(.*) (\d{1,2}:\d{2} [AP]M)$/.exec(String(r.when || ''))) + '</td><td>' + esc(r.total || '–') + '</td>' +
        r.cells.map(c => '<td' + (c.slow || c.part || c.inside ? ' class="' + [c.slow ? 'open-slow' : '', c.part ? 'open-part' : '', c.inside ? 'open-inside' : ''].filter(Boolean).join(' ') + '"' : '') + '>' + (c.slow ? '<b>' + esc(c.s) + '</b>' : esc(c.s || '–')) + '</td>').join('') + '<td>' + esc(r.src || '–') + '</td><td data-fid="upd-open-codefrom">' + esc(r.code || '–') + '</td></tr>').join('') +
      '</tbody></table></div>' +
      '<p class="hint" style="margin:8px 0 0">Seconds; bold = the slowest part of that wait. Total is the wait until the app shows; the last two run after it shows. ' +
      'Draw page is split into the parts after it (they add up to it; older opens have Draw page only). With the Opening screen, Wait for data is the time after the code was read until your data came, and Read Sheet, Build data and Update status happen inside it (not added again). Opening screen is when that screen showed. With Open from the last visit on, your data shows sooner than Total: the line above says when. App code from: <b>this computer</b> when the app’s code came from the copy kept here, <b>sent</b> the first time after an update. ' +
      (preview ? 'Preview: no server here, so only Draw page, Download and read, and First draw are real; Fill page and Hand over are not in the preview. ' : 'If Total is far under what you waited, the rest is Google starting the app. Draw page and Hand over use two clocks, so they can be a second off. ') +
      'Kept on this computer only.</p>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="copyOpenTimes">Copy the numbers</button></div>';
    return '<div data-fid="upd-opening" style="margin-top:12px">' + SETUPNAV.more('upd-opening', label, h, false) + '</div>';
  },
  /** R-163 (row 9t): What's new, the newest 30 versions in plain words, newest first; the one running is marked, with its install time
   * when the starter saved it (decision 2951). Closed unless he came from the note or the side menu (Act.whatsNew opens it). */
  whatsNew(running, u) {
    const L = WHATSNEW.list(); if (!L.length) return '';
    const at = u && u.mode === 'drive' && u.active && u.active.at && String(u.active.version || running) === running ? C.fmtStamp(u.active.at) : '';
    const h = '<ol class="wn-list">' + L.map(x => '<li' + (x.v === running ? ' class="wn-now"' : '') + '><div class="wn-head"><b>' + esc(x.v) + '</b> · ' + esc(C.fmtDate(x.date)) +
        (x.v === running ? ' · <span class="tag">Running</span>' + (at ? ' <span class="muted">installed ' + esc(at) + '</span>' : '') : '') + '</div>' +
        '<div class="wn-text">' + esc(x.text) + '</div></li>').join('') + '</ol>' +
      '<p class="hint" style="margin:8px 0 0">The last ' + L.length + ' updates, newest first, in plain words.</p>';
    return '<div data-fid="upd-whatsnew" data-find="What’s new" data-find-hint="What each update changed, newest first" style="margin-top:12px">' + SETUPNAV.more('upd-whatsnew', 'What’s new · the last ' + L.length + ' updates', h, false) + '</div>';
  },
  updates() {
    const u = this.updInfo(), t = App.tmp.updates || {}, running = (App.boot && App.boot.version) || C.VERSION, drive = u.mode === 'drive';
    const appUrl = (App.boot && App.boot.updates && App.boot.updates.appUrl) || u.appUrl || '';  // the boot copy has Settings › App URL
    const day = s => s ? C.fmtDate(String(s).slice(0, 10)) : '';
    const kv = [['Running', 'Version ' + esc(running) + (Api.demo ? ' (preview)' : '')],
      ['Installed', drive ? 'Automatically, from your Drive folder' + (u.active && u.active.at ? ' · ' + esc(C.fmtStamp(u.active.at)) : '') : 'From pasted files']];
    if (drive && u.previous && !(t.changed && !t.info)) kv.push(['Before that', 'Version ' + esc(u.previous.version)]);
    if (drive) kv.push(['Starter', 'Version ' + esc(String(u.starter || 1)) + ' <span class="muted" style="font-weight:400">(the one file in Apps Script)</span>']);
    let body = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>';
    body += (u.warnings || []).map(w => '<div class="note warn" style="margin-top:12px">' + esc(w) + '</div>').join('');
    body += this.opening();
    body += this.whatsNew(running, u);
    if (!drive) {
      body += '<div class="note" style="margin-top:12px">This copy runs from files pasted into Apps Script, so updates are pasted by hand (SETUP.md › <b>Updating by pasting files</b>). ' +
        'To switch to automatic updates (one time, about 10 minutes), follow SETUP.md › <b>Automatic updates: one-time switch</b>.</div>';
      return this.panel('Updates', 'Which version you are on and how to update', body);
    }
    if (u.preview) body += '<div class="note" style="margin-top:12px">Preview: a pretend Updates folder. Nothing is installed here.</div>';
    // 2.52.0 (his note, decisions 1532–1535): install by themselves, and keep only the newest zips
    const A = C.autoUpdateOptions(App.M.settings), last = (App.tmp.autoUpdate && (App.tmp.autoUpdate.installed || App.tmp.autoUpdate.trashed) ? App.tmp.autoUpdate : null) || u.last, ro = App.readOnly() ? ' disabled' : '';
    body += '<div class="stack" style="gap:8px;margin-top:12px" data-fid="upd-auto">' +
      '<label class="check"><input type="checkbox" data-change="autoInstall" data-fid="set-auto-install"' + (A.auto ? ' checked' : '') + ro + '>Install new versions by themselves</label>' +
      '<div class="muted" style="font-size:13px;margin:-4px 0 0 24px">When the app opens, and in the hourly run once the app hasn’t been used for 30 minutes, a newer zip in your Updates folder is installed (tested first, as Install does). Off: nothing changes until you press Install.</div>' +
      '<label class="field" style="max-width:420px">Zips to keep in the folder<select class="sel" data-change="autoKeep" data-fid="set-auto-keep"' + ro + '>' + [[0, 'Every one'], [2, 'The newest 2 versions'], [3, 'The newest 3 versions'], [5, 'The newest 5 versions']].map(([v, l]) => opt(String(v), l, String(A.keep))).join('') +
        (A.keep && [2, 3, 5].indexOf(A.keep) < 0 ? opt(String(A.keep), 'The newest ' + A.keep + ' versions', String(A.keep)) : '') + '</select><span class="hint">Older zips go to Drive’s Trash after an install (back from the Trash for 30 days). Never the installed one or the one Roll back goes to.</span></label>' +
      (last ? '<div class="muted" style="font-size:13px" data-fid="upd-last">Last time: ' + esc(C.fmtStamp(last.at)) + (last.installed ? ' · installed ' + esc(last.installed) + (last.from ? ' (was ' + esc(last.from) + ')' : '') + ' by itself' : '') + (last.trashed ? ' · ' + plural(last.trashed, 'old zip') + ' to the Trash' : '') + (last.error ? ' · ' + esc(last.error) : '') + '</div>' : '') + '</div>';
    body += '<p class="muted" style="margin:12px 0 0">To update: put the new <b>PiRaiders_v2_package_x.y.z.zip</b> in your Updates folder in Drive' + (A.auto ? '; it installs itself the next time the app opens, or press <b>Check for updates</b> and <b>Install</b> now. ' : ', then press <b>Check for updates</b> and <b>Install</b>. ') +
      'Keep that folder private: whatever is in it runs with access to student data.</p>';
    if (t.busy) body += BUSY.line(t.busy, 'style="margin-top:12px"');
    if (t.error) body += '<div class="note bad" style="margin-top:12px">' + esc(t.error) + '</div>';
    if (t.message) body += '<div class="note ' + (t.ok ? 'ok' : 'warn') + ' row" style="margin-top:12px;flex-wrap:wrap"><span>' + esc(t.message) + '</span>' +
      (t.ok && t.reload ? '<span class="grow"></span>' + (appUrl ? '<a class="btn sm primary" href="' + esc(appUrl) + '" target="_top">Reload the app</a>' : '<span class="muted">Reload this page.</span>') : '') + '</div>';
    if (t.info && t.info.releases) {
      const list = t.info.releases;
      body += list.length ? '<div class="scroll-x" style="margin-top:12px"><table class="tbl"><thead><tr><th>Version</th><th>Zip in the folder</th><th></th></tr></thead><tbody>' + list.map(r =>
        '<tr><td><b>' + esc(r.version || '?') + '</b></td><td style="overflow-wrap:anywhere">' + esc(r.name) + (r.date ? '<div class="muted" style="font-size:12px">' + esc(day(r.date)) + '</div>' : '') +
        (r.problems.length ? '<div style="font-size:13px;margin-top:4px">' + esc(r.problems.join(' ')) + '</div>' : '') + '</td><td style="text-align:right;white-space:nowrap">' +
        (r.active ? '<span class="tag">Installed</span>' : r.problems.length ? '' : C.versionCmp(r.version, running) === 0 ? '<span class="muted" title="Installing a second copy of the version you have would make Roll back go to this same version">Same version</span>' : '<button class="btn sm' + (C.versionCmp(r.version, running) > 0 ? ' primary' : '') + '" data-act="updatesInstall" data-id="' + esc(r.id) + '" data-v="' + esc(r.version) + '" data-name="' + esc(r.name) + '" data-date="' + esc(r.date || '') + '"' + (t.busy ? ' disabled' : '') + '>Install</button>') +
        '</td></tr>').join('') + '</tbody></table></div>' :
        '<p style="margin:12px 0 0">No release zips in the folder yet. Drag the release zip (<b>PiRaiders_v2_package_x.y.z.zip</b>) into it in Drive, then check again.</p>';
    }
    const stale = t.changed && !t.info;  // installed or rolled back, but the fresh status didn't arrive: no buttons built on the old one
    const acts = '<button class="btn sm" data-act="updatesCheck"' + (t.busy ? ' disabled' : '') + '>Check for updates</button>' +
      (u.previous && !stale ? '<button class="btn sm" data-act="updatesRollBack" data-v="' + esc(u.previous.version) + '"' + (t.busy ? ' disabled' : '') + '>Roll back to ' + esc(u.previous.version) + '</button>' : '') +
      ((t.info && t.info.folderUrl) || u.folderUrl ? '<a class="btn sm" href="' + esc((t.info && t.info.folderUrl) || u.folderUrl) + '" target="_blank" rel="noopener">Open the folder</a>' : '');
    return this.panel('Updates', 'Install a new version from your Drive folder', body, '<div class="row" style="gap:8px;flex-wrap:wrap">' + acts + '</div>');
  }
};

/** 2.95.3 (R-119 #3, 2450): Check for updates asks the starter, whose "folder is shared" line counts your own other accounts; the app
 * asks again with My other accounts and drops it when only they have access (a failure keeps the starter's lines). */
async function checkUpdatesNow() {
  const info = await Api.updater('updaterCheck');
  if (info && info.warnings && info.warnings.length && Api.updatesWarnings) { try { info.warnings = await Api.updatesWarnings(info.warnings); } catch (e) { /* the starter's lines stay */ } }
  return info;
}
Object.assign(Act, {
  /** R-163: the note's What's new and the side menu's open Settings › General › Updates with What's new open; both mark it seen. */
  whatsNew(el, ev) {
    if (SIDE.open) SIDE.hide(!!(ev && typeof ev === 'object' && ev.detail === 0), false);
    WHATSNEW.markSeen();
    App.tmp.setMore = Object.assign({}, App.tmp.setMore, { 'upd-whatsnew': true });
    UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'updates' }, to: '[data-fid="upd-whatsnew"]' });
  },
  whatsNewClose() { WHATSNEW.markSeen(); UI.render(); const h = $('.today .ds-title'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } },
  copyOpenTimes() { UI.copy(C.openTimes(OPENS.list(), (App.boot && App.boot.version) || C.VERSION).text, null, 'The numbers'); },  // 2.96.0 (R-120)
  async updatesCheck() {
    App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: 'Looking in your Updates folder… (opening a new zip takes a few seconds)', error: '', message: '' }); UI.render();
    try { const info = await checkUpdatesNow(); App.tmp.updates = { info }; }
    catch (e) { App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: '', error: 'Couldn’t check: ' + e.message }); }
    UI.render();
  },
  async updatesInstall(el) {
    const v = el.dataset.v, running = (App.boot && App.boot.version) || C.VERSION, older = C.versionCmp(v, running) < 0;
    const text = 'The app and every automatic run (hourly sync, hiring reminders) switch to version ' + v + '. It is started once as a test first; if that fails, nothing changes. You can roll back afterwards.' +
      (older ? ' This is older than the version you are on.' : '') + (Store.pending.size ? ' You have ' + plural(Store.pending.size, 'unsaved change') + ': save first.' : '');
    const from = 'From ' + (el.dataset.name || 'the zip') + (el.dataset.date ? ', added ' + C.fmtDate(el.dataset.date) : '') + '. Only install a zip you put in the folder yourself. ';
    if (!await UI.confirm('Install version ' + v + '?', from + text, 'Install')) return;
    App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: 'Installing version ' + v + '… (about 10 seconds)', error: '', message: '' }); UI.render();
    try {
      const r = await Api.updater('updaterInstall', el.dataset.id);
      let info = App.tmp.updates.info;
      if (r.ok && !Api.demo && C.autoUpdateOptions(App.M.settings).keep > 0) { try { const t = await Api.autoUpdate({ when: 'manual' }); if (t && t.trashed) App.tmp.autoUpdate = t; } catch (e) { /* tidying is best effort */ } }  // 2.52.0 (1534)
      if (r.ok) { try { info = await checkUpdatesNow(); } catch (e) { info = null; } }  // a stale list would still offer Install
      App.tmp.updates = { info, ok: r.ok, message: r.message + (r.ok && !info ? ' Press Check for updates to see the list again.' : ''), reload: r.ok && r.version !== running, changed: r.ok };
    } catch (e) { App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: '', error: 'Couldn’t install: ' + e.message + ' Nothing changed.' }); }
    UI.render();
  },
  autoInstall(el) { Act._setting('Updates Auto Install', el.checked ? 'Yes' : 'No', el.checked ? 'Install new versions by themselves' : 'Install new versions only when I press Install'); },
  autoKeep(el) { Act._setting('Updates Keep', el.value, el.value === '0' ? 'Keep every zip in the Updates folder' : 'Keep the newest ' + el.value + ' versions in the Updates folder'); },
  async updatesRollBack(el) {
    if (!await UI.confirm('Roll back to version ' + el.dataset.v + '?', 'The app and every automatic run go back to version ' + el.dataset.v + '. Anything the newer version added to the Sheet stays, and the older version ignores it. You can install the newer one again later.', 'Roll back', 'danger')) return;
    App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: 'Rolling back…', error: '', message: '' }); UI.render();
    try {
      const r = await Api.updater('updaterRollBack');
      let info = null;
      try { info = await checkUpdatesNow(); } catch (e) { info = null; }
      App.tmp.updates = { info, ok: r.ok, message: r.message, reload: r.ok, changed: r.ok };
    } catch (e) { App.tmp.updates = Object.assign({}, App.tmp.updates, { busy: '', error: 'Couldn’t roll back: ' + e.message }); }
    UI.render();
  },
  setupView(el) { App.ui.setupView = el.dataset.v; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  crewCell(el) {
    const t = el.dataset.type, r = el.dataset.role, key = t + '|' + r;
    Store.commit((el.checked ? 'Add ' : 'Remove ') + H.role(r).name + (el.checked ? ' to ' : ' from ') + t + ' crew', tx => {
      if (tx.get('Crew Templates', key)) tx.patch('Crew Templates', key, { Included: el.checked });
      else tx.put('Crew Templates', { 'Event Type': t, 'Role Key': r, Included: el.checked });
    });
  },
  crewReviewed() { Act._setting('Crew Templates Reviewed', 'TRUE', 'Mark crews reviewed'); },
  /** Bug-check (2.21.0): a setting put back to its default, with no row in the Sheet yet, drops the new row, so nothing is left to save. */
  /** 2.23.0 (654): the holidays editor. */
  /** Bug-check: a row the app would ignore (a break longer than a year, a date like 0001-01-01) is refused, never saved out of sight. */
  _holiOk(r) { if (C.daysOffList(C.daysOffSpec([r])).length) return true; UI.toast('Pick real dates, with a break shorter than a year.', 'err'); return false; },
  _holi(list, label) { Act._settingDflt('Hiring Days Off', C.daysOffSpec(list), !list.length, label || 'Change school holidays'); },
  holiField(el) {
    const list = C.daysOffList(App.M.settings['Hiring Days Off']), r = list[+el.dataset.i]; if (!r) return;
    const k = el.dataset.k, v = el.value.trim();
    if (k === 'from') { if (!C.isDate(v)) { UI.toast('Pick a date.', 'err'); UI.render(true); return; } const len = C.dtMin(r.to + 'T00:00') - C.dtMin(r.from + 'T00:00'); r.from = v; r.to = C.addDays(v, Math.round(len / 1440)); }
    else if (k === 'to') { if (v && !C.isDate(v)) { UI.toast('Pick a date.', 'err'); UI.render(true); return; } if (v && v < r.from) { UI.toast('The last day is before the first.', 'err'); UI.render(true); return; } r.to = v || r.from; }
    else r.name = v;
    if (!Act._holiOk(r)) { UI.render(true); return; }
    Act._holi(list);
  },
  holiDel(el) { const list = C.daysOffList(App.M.settings['Hiring Days Off']); list.splice(+el.dataset.i, 1); Act._holi(list, 'Remove a school holiday'); },
  holiAdd() {
    const f = ($('#holiFrom') || {}).value || '', t = ($('#holiTo') || {}).value || '', n = ($('#holiName') || {}).value || '';
    if (!C.isDate(f)) { UI.toast('Pick the first day off.', 'err'); return; }
    if (t && t < f) { UI.toast('The last day is before the first.', 'err'); return; }
    if (!Act._holiOk({ from: f, to: t || f, name: n })) return;
    const list = C.daysOffList(App.M.settings['Hiring Days Off']); list.push({ from: f, to: t || f, name: n });
    Act._holi(list, 'Add a school holiday');
  },
  /** 2.50.0 (R-70): the district calendar. The link is a setting; Check now reads it on the server and opens the check screen. */
  districtUrl(el) {
    const v = el.value.trim();
    if (v && !/^(https|webcal):\/\/\S+$/i.test(v)) { UI.toast('Paste the calendar’s full link, starting with https:// (or webcal://).', 'err', 7000); UI.render(true); return; }
    // bug-check: a new link is read again at the next hourly run (its last read was of the old one)
    if (v === String(App.M.settings[C.DISTRICT_URL_KEY] || '')) return;
    Store.commit(v ? 'Change the district calendar link' : 'Remove the district calendar link', tx => {
      if (!v) { if (tx.get('Settings', C.DISTRICT_URL_KEY)) tx.del('Settings', C.DISTRICT_URL_KEY); }
      else if (tx.get('Settings', C.DISTRICT_URL_KEY)) tx.patch('Settings', C.DISTRICT_URL_KEY, { Value: v }); else tx.put('Settings', { Setting: C.DISTRICT_URL_KEY, Value: v, Notes: '' });
      if (tx.get('Settings', C.DISTRICT_CHECK_KEY)) tx.del('Settings', C.DISTRICT_CHECK_KEY);
    });
  },
  async districtCheck(el) {
    const box = $('[data-fid="dist-url"]'), url = ((box || {}).value || App.M.settings[C.DISTRICT_URL_KEY] || '').trim();
    if (!url) { UI.toast('Paste the district calendar link first.', 'err'); return; }
    if (box && url !== String(App.M.settings[C.DISTRICT_URL_KEY] || '')) { if (!/^(https|webcal):\/\/\S+$/i.test(url)) { Act.districtUrl(box); return; } Act.districtUrl(box); el = $('[data-fid="dist-check"]'); }  // a link typed and not saved yet: saved first
    if (el) el.disabled = true;
    UI.toast('Reading the district calendar…');
    try {
      const r = await Api.districtCalendar({ url });
      if (!r.ok) { UI.toast(r.message, 'err', 9000); return; }
      App.tmp.dist = { plan: C.districtPlan(App.M, r.dd), at: r.at || App.now() };
      document.querySelectorAll('#toasts .toast:not(.err)').forEach(t => t.remove());  // bug-check: the Reading… toast goes when the check screen opens
      Views.setup.districtModal();
    } catch (e) { UI.toast('District calendar: ' + (e.message || e), 'err', 8000); }
    finally { if (el && el.isConnected) el.disabled = false; }
  },
  /** The check screen's button follows the ticks: Add the ticked, or Done when nothing is ticked. */
  districtPick() { const b = $('[data-fid="dist-add"]'); if (b) b.textContent = [...document.querySelectorAll('[data-dist-pick]')].some(x => x.checked && !x.disabled) ? 'Add the ticked' : 'Done'; },
  /** R-174 (3309, 3310): you looked at the district's dates: closing the check screen any way (Cancel, ×, Esc, a click outside), or It's fine
   * on the Needs you row (sig: what the app last read). Only Seen, Read and Check change; nothing is added to your holidays. */
  districtSeen(sig, at) {
    const S = App.M.settings; sig = String(sig || ''); if (App.readOnly() || !sig) return 0;
    const st = C.districtCheckState(S), set = { [C.DISTRICT_SEEN_KEY]: sig, [C.DISTRICT_READ_KEY]: sig, [C.DISTRICT_CHECK_KEY]: C.districtCheckValue(at || (st && st.at) || App.now(), false, 0, C.hashText(sig)) };
    if (String(S[C.DISTRICT_SEEN_KEY] || '') === sig && String(S[C.DISTRICT_READ_KEY] || '') === sig) return 0;  // bug-check: nothing new looked at, nothing to save
    return Store.commit('Mark the district calendar as checked', tx => Object.keys(set).forEach(k => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: set[k] }); else tx.put('Settings', { Setting: k, Value: set[k], Notes: '' }); }));
  },
  /** Needs you › Check the district calendar › … › It's fine. */
  distFine() {
    const sig = String(App.M.settings[C.DISTRICT_READ_KEY] || ''); if (!sig) return;
    if (Act.districtSeen(sig)) UI.toast('The district calendar is marked as checked.', '', 6000, { label: 'Undo' });
  },
  /** Add the ticked lines, and remember what the district said so the To-do only speaks up when it changes. */
  districtAdd() {
    const d = App.tmp.dist; if (!d) return UI.closeModal();
    const picks = {}; document.querySelectorAll('[data-dist-pick]').forEach(b => { if (b.checked) picks[b.dataset.distPick] = true; });
    const S = App.M.settings, set = C.districtApply(S, d.plan, picks), keys = Object.keys(set);
    const moves = C.districtCopyPatches(Store.work, App.M, d.plan, picks), nc = (d.plan.copies || []).filter(r => picks['c' + r.i]).length;  // 2.76.0 (R-95, 1994)
    set[C.DISTRICT_SEEN_KEY] = d.plan.sig; set[C.DISTRICT_READ_KEY] = d.plan.sig; set[C.DISTRICT_CHECK_KEY] = C.districtCheckValue(d.at, false, 0, d.plan.hash);  // R-174: Read too
    App.tmp.dist = null; UI.closeModal();
    const nDone = Store.commit(keys.length || nc ? 'Add district dates' + (nc ? ' (' + plural(nc, 'copied event') + ' confirmed)' : ' to the school calendar') : 'Mark the district calendar as checked', tx => {
      Object.keys(set).forEach(k => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: String(set[k]) }); else tx.put('Settings', { Setting: k, Value: String(set[k]), Notes: '' }); });
      moves.forEach(m => { if (tx.get(m.table, m.key)) tx.patch(m.table, m.key, m.fields); });
    });
    const n = d.plan.rows.filter(r => picks['h' + r.i] && r.state !== 'have').length;
    // 2.89.0 (R-118 slice 6, 2298): saved at once, Undo in the message
    const said = keys.length || nc ? [n ? plural(n, 'holiday') + ' added' : '', keys.some(k => k !== 'Hiring Days Off') ? 'Days of classes changed' : '', nc ? plural(nc, 'copied event') + ' confirmed' : ''].filter(Boolean).join('; ') : 'Nothing added; the district calendar is marked as checked';
    if (nDone) IMPW.saved(said); else UI.toast(said + '.');
  },
  /** 2.23.0 (653): Show every card, for both Overviews. */
  everyCard(el) {
    const v = el.checked ? 'TRUE' : 'FALSE', old = C.bool(String(App.M.settings['Hiring Overview Every Card'] || '').toUpperCase());
    Act._settingDflt(C.EVERY_CARD_KEY, v, !old && v === 'FALSE', (el.checked ? 'Show every card' : 'Only the cards that need you') + ' on the Overviews');
  },
  /** 2.45.0 (R-62, 1315): a slider in Setup › Preferences › Auto-fill (saved with your next Save, like the other preferences). */
  prefWeight(el) { const w = H.autoWeights(); w[el.dataset.w] = Number(el.value); H.setAutoWeights(w); },
  prefWeightsDefault() { H.setAutoWeights(C.weightsDefault(), 'Reset Auto-fill sliders to default'); },
  _settingDflt(k, v, isDefault, label) {
    if (isDefault && !(Store.base.Settings || []).some(r => r.Setting === k)) { if (Store.get('Settings', k)) Store.commit(label || ('Change ' + k), tx => tx.del('Settings', k)); else UI.render(); return; }
    Act._setting(k, v, label);
  },
  _setting(k, v, label) {
    Store.commit(label || ('Change ' + k), tx => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: String(v) }); else tx.put('Settings', { Setting: k, Value: String(v), Notes: '' }); });
  },
  setting(el) { Act._settingDflt(el.dataset.k, el.value, el.value === '' && !/^Hiring (Rooms|Shared Rooms|Booking Window)/.test(el.dataset.k)); },  // bug-check: cleared again = nothing to save
  /** 2.21.0 (R-28): a Preferences box. Numbers are kept inside their limits; back to the usual value with no row in the Sheet yet leaves nothing to save. */
  prefSetting(el) {
    const k = el.dataset.k, d = el.dataset.dflt === undefined ? '' : el.dataset.dflt;
    let v;
    if (el.type === 'checkbox') v = el.checked ? 'TRUE' : 'FALSE';
    else if (el.type === 'number') {
      const raw = el.value.trim();
      if (raw === '') v = '';
      else { const n = Math.round(Number(raw)); if (isNaN(n)) { UI.toast('Type a number.', 'err'); UI.render(true); return; } v = String(Math.max(+el.dataset.min || 0, Math.min(el.dataset.max === undefined ? 999 : +el.dataset.max, n))); el.value = v; }
    } else v = el.value.trim();
    const inBase = (Store.base.Settings || []).some(r => r.Setting === k);
    if ((v === '' || v === d) && !inBase) { if (Store.get('Settings', k)) Store.commit('Change ' + k, tx => tx.del('Settings', k)); else UI.render(); return; }
    Act._setting(k, v);
  },
  /** 2.22.0 (decision 617): one part of a message text (Settings › Message Text: <name>, kept as subject/above/below). */
  prefMsg(el) {
    const id = el.dataset.id, d = C.MSG_TEXTS[id]; if (!d) return;
    const k = C.msgKey(id), cur = (() => { try { return JSON.parse(App.M.settings[k] || '{}') || {}; } catch (e) { return {}; } })();
    let v = el.value.replace(/\r\n/g, '\n'); if (el.dataset.part === 'subject') v = v.trim();
    if (el.dataset.part === 'subject' && !v) v = d.subject;  // a cleared subject goes back to the usual one
    if (v === d[el.dataset.part]) delete cur[el.dataset.part]; else cur[el.dataset.part] = v;
    const keep = Object.keys(cur).length ? JSON.stringify(cur) : '';
    if (!keep && !(Store.base.Settings || []).some(r => r.Setting === k)) { if (Store.get('Settings', k)) Store.commit('Change ' + d.name + ' text', tx => tx.del('Settings', k)); else UI.render(); return; }
    Act._setting(k, keep, 'Change the ' + d.name + ' text');
  },
  prefMsgReset(el) {
    const d = C.MSG_TEXTS[el.dataset.id]; if (!d) return; const k = C.msgKey(el.dataset.id);
    if (!(Store.base.Settings || []).some(r => r.Setting === k)) { if (Store.get('Settings', k)) Store.commit('Reset ' + d.name + ' text to default', tx => tx.del('Settings', k)); return; }
    Act._setting(k, '', 'Reset ' + d.name + ' text to default');
  },
  /** 2.21.0 (decision 625): one school's broadcast channel (Settings › School Broadcast Channels, kept as a list of pairs). */
  /** 2.26.0 (R-32): one colour of the ParentSquare cards. Back to the defaults leaves nothing to save. */
  prefPostColor(el) {
    const h = C.hexColor(el.value); if (!h) return;
    let raw = {}; try { raw = JSON.parse(App.M.settings[C.POST_COLOR_KEY] || '{}') || {}; } catch (e) { raw = {}; }
    if (typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    // A school without a built-in colour follows Other events until you pick one; a pick is kept even when it equals today's Other colour
    // (2.27.0, verify round: it used to be dropped, so changing Other later changed that school too).
    const school = el.dataset.school || '', dflt = school ? C.POST_COLOR_DEFAULT[school] : C.POST_COLOR_OTHER;
    if (dflt && h === dflt) delete raw[school]; else raw[school] = h;
    const v = Object.keys(raw).length ? JSON.stringify(raw) : '';
    Act._settingDflt(C.POST_COLOR_KEY, v, !v, 'Change the ParentSquare colour for ' + (school ? school + ' games' : 'other events'));
  },
  prefPostColorReset() { Act._settingDflt(C.POST_COLOR_KEY, '', true, 'ParentSquare colours back to the defaults'); },
  prefChannel(el) {
    const map = Object.assign({}, C.schoolChannels(App.M.settings)); map[el.dataset.school || ''] = el.value;
    Act._settingDflt(C.SCHOOL_CHANNELS_KEY, JSON.stringify(map), JSON.stringify(map) === JSON.stringify(C.schoolChannels({})), 'Change the broadcast channel for ' + (el.dataset.school || 'district events'));
  },
  /** 2.21.0 (decision 626): a row of the ParentSquare post on or off. */
  prefPostRow(el) {
    const hide = C.postHidden(App.M.settings); if (el.checked) delete hide[el.dataset.row]; else hide[el.dataset.row] = true;
    const v = C.POST_ROWS.filter(r => hide[r]).join(', ');
    if (!v && !(Store.base.Settings || []).some(r => r.Setting === C.POST_HIDE_KEY)) { if (Store.get('Settings', C.POST_HIDE_KEY)) Store.commit('Change ParentSquare rows', tx => tx.del('Settings', C.POST_HIDE_KEY)); return; }
    Act._setting(C.POST_HIDE_KEY, v, 'Change Share the schedule’s rows');
  },
  /** 2.21.0: the App URL is only ever a script.google.com link (the Sheet menu and emails link to it). */
  prefAppUrl(el) {
    const v = el.value.trim();
    if (v && !C.isAppUrl(v)) { UI.toast('Paste the web app’s link: it starts with https://script.google.com/', 'err'); UI.render(true); return; }
    Act._setting('App URL', v);
  },
  /** R-145 part 2: one press puts the link the app is open at into App URL (it shows in the save chip like any edit). */
  appUrlUseOpen() {
    const a = C.appLinkCheck(App.M.settings, App.openUrl);
    if (!a.useOpen) return;
    Act._setting('App URL', a.open, 'Use the link the app is open at for App URL');
  },
  /** 2.21.0 (decision 646): a Drive folder link (or its ID) into a folder ID. */
  prefFolder(el) {
    const raw = el.value.trim(), m = /\/folders\/([\w-]{10,})/.exec(raw) || /[?&]id=([\w-]{10,})/.exec(raw), id = m ? m[1] : /^[\w-]{10,}$/.test(raw) ? raw : '';
    if (raw && !id) { UI.toast('Paste the folder’s link from Google Drive.', 'err'); UI.render(true); return; }
    Act._setting(el.dataset.k, id);
  },
  /** 2.21.0 (decision 645): the school year's own first or last day (School Years tab). */
  schoolYearDay(el) {
    const v = el.value, k = el.dataset.k === 'Last Day' ? 'Last Day' : 'First Day', yr = Store.get('School Years', App.viewYear);
    if (v && !C.isDate(v)) { UI.toast('Pick a date.', 'err'); UI.render(true); return; }
    if (!yr) { UI.toast('This school year has no row in the School Years tab.', 'err'); return; }
    const other = C.yearBounds(yr, App.viewYear)[k === 'First Day' ? 'Last Day' : 'First Day'];  // a blank other end reads as Aug 1 / Jul 31 (decision 662)
    if (v && other && (k === 'First Day' ? v > other : v < other)) { UI.toast(k === 'First Day' ? 'The first day must be before the last day.' : 'The last day must be after the first day.', 'err'); UI.render(true); return; }
    Store.commit('Change the school year’s ' + (k === 'First Day' ? 'first' : 'last') + ' day', tx => tx.patch('School Years', App.viewYear, { [k]: v }));
  },
  /** Setup › School year › Days of classes (2.12.0): a date, or blank for the school year's own. */
  classDay(el) {
    const v = el.value; if (v && !C.isDate(v)) { UI.toast('Pick a date.', 'err'); UI.render(true); return; }
    const yr = /(\d{4})-(\d{4})$/.exec(el.dataset.k || ''), y = Number(String(v).slice(0, 4));  // 2.36.0 (R-49): this school year, give or take two
    if (v && yr && (y < Number(yr[1]) - 2 || y > Number(yr[2]) + 2)) { el.setAttribute('aria-invalid', 'true'); UI.toast(C.fmtDate(v, { year: true }) + ' isn’t near ' + yr[0] + '. Check the year.', 'err', 7000); return; }
    if (!v && !Store.get('Settings', el.dataset.k)) return; Act._setting(el.dataset.k, v); },
  /** Setup › Scheduled emails's boxes. Back to the default with no row in the Sheet yet: the new row goes, so nothing is left to save. */
  weeklySetting(el) {
    const k = el.dataset.k;
    let v = el.type === 'checkbox' ? (el.checked ? 'TRUE' : 'FALSE') : el.value.replace(/\r\n/g, '\n').trim();
    const dflt = { 'Weekly Email': 'FALSE', 'Weekly Email Day': 'Monday', 'Weekly Email Hour': '6', 'Weekly Email To': 'Google', 'Weekly Email Quiet Weeks': 'Send', 'Weekly Email Names': 'Short',
      'Student Reminder': 'FALSE', 'Student Reminder Every': '2w', 'Student Reminder Day': 'Monday', 'Student Reminder Hour': '7', 'Student Reminder Start': '', 'Student Reminder Who': 'All',
      'Student Reminder Personal': 'FALSE', 'Student Reminder Only With Shifts': 'TRUE', 'Student Reminder Subject': C.REMINDER_SUBJECT, 'Student Reminder Message': C.REMINDER_MESSAGE,
      'Weekly Email Next Week From': 'Friday', 'Student Reminder Weeks Ahead': '6',
      'Pickup Email': 'FALSE', 'Pickup Email Day': 'Monday', 'Pickup Email Hour': '7', 'Pickup Email Copy Me': 'FALSE', 'Pickup Email Late': 'TRUE',
      'Shift Calendar': 'FALSE', 'Shift Calendar ID': '', 'Shift Reminder': 'FALSE', 'Shift Reminder Hour': '16',
      'Filmer Reminder': 'FALSE', 'Filmer Reminder Days': '', 'Filmer Reminder Hour': '7', 'Filmer Reminder Personal': 'FALSE', 'Filmer Reminder Subject': C.IND_REMIND_SUBJECT, 'Filmer Reminder Message': C.IND_REMIND_MESSAGE };  // Q-103: the filmer reminders  // 2.21.0  // 2.58.0 (R-82): the AV teachers' email
    if (k === 'Student Reminder Weeks Ahead' && v !== '') { const n = Math.round(Number(v)); if (isNaN(n)) { UI.toast('Type a number of weeks.', 'err'); UI.render(true); return; } v = String(Math.max(1, Math.min(26, n))); }
    if (k === 'Filmer Reminder Days' && v !== '') { const n = Math.round(Number(v)); if (isNaN(n)) { UI.toast('Type a number of days.', 'err'); UI.render(true); return; } v = String(Math.max(1, Math.min(14, n))); }  // Q-103
    if (!v && /Subject|Message/.test(k)) v = dflt[k];  // a cleared text goes back to the default
    if (el.type !== 'checkbox' && el.value !== v) el.value = v;  // show what is kept (trimmed, or the default again)
    Act._settingDflt(k, v, v === dflt[k] || (v === '' && k === 'Student Reminder Weeks Ahead'));
  },
  /** Setup › Scheduled emails › What's in it: one part on or off (kept as a list in Settings › Weekly Email Parts). */
  weeklyPart(el) {
    const o = C.weeklyOptions(App.M.settings), parts = Object.assign({}, o.parts), p = C.WEEKLY_PARTS.find(x => x[0] === el.dataset.part); if (!p) return;
    parts[p[0]] = el.checked;
    const v = C.weeklyPartsValue(parts), label = (el.checked ? 'Add ' : 'Leave out ') + p[1] + ' in the weekly email';
    // Back to the defaults with no row in the Sheet yet: drop the new row, so nothing is left to save.
    if (!v && !(Store.base.Settings || []).some(r => r.Setting === 'Weekly Email Parts')) Store.commit(label, tx => tx.del('Settings', 'Weekly Email Parts'));
    else Act._setting('Weekly Email Parts', v, label);
  },
  async weeklyCheck() {
    try { App.tmp.weekly = await Api.weeklyEmailState(); } catch (e) { App.tmp.weekly = { error: e.message || String(e) }; }
    App.tmp.weeklyAsk = false;
    if (App.ui.tab === 'hm-settings' && App.ui.hmSet === 'weekly') UI.render();
  },
  /** This week's email as it would go now, with what's on screen (unsaved changes included). Sends nothing. */
  weeklyPreview() {
    const mail = C.weeklyEmail(App.M, { SK: App.SK, HM: App.HM, db: Store.work, appUrl: C.emailAppLink(App.M.settings).url });  // R-145: the same link as the real email
    if (mail.skip) { UI.toast('Quiet week: nothing needs you and there are no shifts, so with Quiet weeks set to Skip no email goes this week.'); return; }
    Act.weeklyShow(mail, 'Preview of this week’s email');
  },
  weeklyShow(mail, title) {
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack"><div><span class="muted">Subject</span> <b>' + esc(mail.subject) + '</b></div><div class="we-mail" data-fid="we-mail">' + mail.html + '</div>' +
      '<p class="muted" style="margin:0;font-size:13px">In the email, each link opens the app on that item. Here, a click takes you there.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  async reminderCheck() {
    try { App.tmp.reminder = await Api.reminderState(); } catch (e) { App.tmp.reminder = { error: e.message || String(e) }; }
    App.tmp.reminderAsk = false;
    if (App.ui.tab === 'setup' && App.ui.setupView === 'reminder') UI.render();
  },
  /** The reminder as it would go now, with what's on screen. Names who would get it by count only. */
  reminderPreview() {
    const p = C.reminderPlan(App.M, C.reminderOptions(App.M.settings));
    Act.reminderShow({ subject: p.subject, text: p.text, students: p.students.length, skip: p.skip }, 'Preview of the availability reminder');
  },
  reminderShow(m, title) {
    // Links found in the plain text first, then everything escaped (so a quote or bracket next to a link stays outside it).
    const linked = String(m.text).split(/(https:\/\/[^\s<>"']*[^\s<>"'.,)!?;:])/).map((x, i) => i % 2 ? '<a href="' + esc(x) + '" target="_blank" rel="noopener">' + esc(x) + '</a>' : esc(x)).join('');
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack"><dl class="kv"><dt>To</dt><dd>You</dd><dt>Bcc</dt><dd>' + esc(plural(m.students, 'student')) + '</dd><dt>Subject</dt><dd>' + esc(m.subject) + '</dd></dl>' +
      (m.skip ? '<div class="note warn">If it ran now, it would not send: ' + esc(m.skip) + '</div>' : '') +
      '<div class="we-mail" data-fid="rem-mail" style="white-space:pre-wrap">' + linked + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  async reminderTest() {
    if (C.REMINDER_KEYS.some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: the test uses what is saved.', 'err'); return; }
    App.tmp.reminderBusy = true; UI.render();
    try {
      const r = await Api.reminder({ kind: 'test' });
      App.tmp.reminder = r; App.tmp.reminderBusy = false; UI.render();
      if (r.preview) Act.reminderShow(r.preview, 'Test reminder (preview)');
      UI.toast(r.message);
    } catch (e) { App.tmp.reminderBusy = false; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  async shiftCalCheck() {
    try { App.tmp.shiftCal = await Api.shiftCalState(); } catch (e) { App.tmp.shiftCal = { error: e.message || String(e) }; }
    App.tmp.shiftCalAsk = false;
    if (App.ui.tab === 'setup' && App.ui.setupView === 'shiftcal') UI.render();
  },
  async shiftCalDo(el) {
    const kind = el.dataset.kind; if (App.tmp.shiftCalBusy || App.readOnly()) return;
    if (C.SHIFT_CAL_KEYS.some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: this uses what is saved.', 'err'); return; }
    if (kind === 'clear' && !await UI.confirm('Take shifts off students’ calendars?', 'Every coming shift the app put there is removed, and Google tells each student it was cancelled. The schedule itself doesn’t change.', 'Take them off', 'danger')) return;
    App.tmp.shiftCalBusy = kind; UI.render();
    try {
      const r = await Api.shiftCal({ kind }); App.tmp.shiftCal = r; App.tmp.shiftCalBusy = ''; UI.render();
      if (r.sample) Act.shiftCalShow(r.sample);
      UI.toast(r.message, '', 8000);
    } catch (e) { App.tmp.shiftCalBusy = ''; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  shiftCalShow(s) {
    const pre = t => '<div class="we-mail" style="white-space:pre-wrap">' + esc(t) + '</div>', x = s.event;
    UI.modal('<div class="modal-h"><div class="modal-t">Test (preview)</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-fid="sc-sample"><b>On the calendar</b>' + pre(x.title + '\n' + C.fmtDate(x.start) + ', ' + C.fmtRange(x.start, x.end) + (x.location ? '\n' + x.location : '') + '\n\n' + x.description) +
      '<b>Reminder email: ' + esc(s.subject) + '</b>' + pre(s.text) + '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  async weeklyTest() {
    if (C.WEEKLY_KEYS.some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: the test uses what is saved.', 'err'); return; }
    App.tmp.weeklyBusy = true; UI.render();
    try {
      const r = await Api.weeklyEmail({ kind: 'test' });
      App.tmp.weekly = r; App.tmp.weeklyBusy = false; UI.render();
      if (r.preview) Act.weeklyShow(r.preview, 'Test email (preview)');
      UI.toast(r.message);
    } catch (e) { App.tmp.weeklyBusy = false; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  /** A whole number from 0 to data-max (2.9.1: backups wanted); blank stays blank. */
  settingWhole(el) { const v = el.value.trim() === '' ? '' : String(Math.max(0, Math.min(+el.dataset.max || 20, Math.round(Number(el.value)) || 0))); el.value = v; Act._setting(el.dataset.k, v); },
  async typeField(el) {
    let v = el.value; if (el.type === 'number') v = v === '' ? '' : Math.max(0, Math.min(el.dataset.k === 'Backups Wanted' ? 20 : el.dataset.k === 'Usual Length (min)' ? 1439 : 600, Math.round(Number(v)) || 0)); if (el.type === 'time' && v) v = C.normTime(v);
    let cancel = [];
    if (el.dataset.k === 'Staffing Mode' && v === 'Independent') {  // your call on 417: the crew shifts still to come are cancelled, after you confirm
      const M = App.M, evs = M.events.filter(e => e.type === el.dataset.key && !e.cancelled), now = M.now;
      cancel = [].concat(...evs.map(e => e.shifts.filter(s => !s.cancelled && s.status !== 'Completed' && s.status !== 'In progress' && (!s.start || s.start >= now))));
      if (cancel.length) {
        const games = evs.filter(e => e.shifts.some(s => cancel.indexOf(s) >= 0)), signed = cancel.reduce((n, s) => n + C.crewOf(M, s).length, 0);
        const ok = await UI.confirm('Make ' + el.dataset.key + ' independent filming?', plural(games.length, el.dataset.key + ' game still to come has', el.dataset.key + ' games still to come have') + ' crew shifts' + (signed ? ' (' + plural(signed, 'student') + ' on them)' : '') + '. Independent filming has no crew, so those shifts will be cancelled; games already played keep theirs for the hours. Undo brings everything back.', 'Cancel the shifts', 'danger');
        if (!ok) { UI.render(); return; }
      }
    }
    Store.commit('Edit ' + el.dataset.key + ' rules', tx => { tx.patch('Event Types', el.dataset.key, { [el.dataset.k]: v }); cancel.forEach(s => tx.patch('Shifts', s.key, { Cancelled: true })); });
    if (cancel.length) UI.toast(plural(cancel.length, 'crew shift') + ' cancelled. A change notice goes on Home’s To-do if students already saw them. Save to keep it.', '', 8000, { label: 'Undo' });
  },
  /* Independent › Setup › Calendar links (2.13.0) */
  linkAdd() {
    const M = App.M, ind = Object.keys(M.types).filter(t => M.types[t].independent), key = H.newKey('Schedule Links');
    Store.commit('Add a schedule link', tx => tx.put('Schedule Links', { 'Link Key': key, 'Event Type': ind[0] || '', School: '', 'Schedule URL': '', 'Calendar URL': '', Notes: '' }));
    UI.flash('[data-fid="sl-' + cssv(key) + '-schedule"]', true);
  },
  /** Independent › Setup › Equipment form › kits and staff (2.15.0): a comma-separated list; blank goes back to the usual one. */
  eqList(el) {
    const items = String(el.value || '').split(/[,\n]/).map(x => C.cleanText(x)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
    Act._setting(el.dataset.k, items.join(', '));
  },
  /** Independent › Students › Drives (2.15.0). */
  /** Independent › Setup › Sign-up sheet › Footage folder: a Drive folder link (or its id). */
  suFolder(el) {
    const v = String(el.value || '').trim(), m = v.match(/\/folders\/([\w-]{10,})/) || v.match(/[?&]id=([\w-]{10,})/) || (/^[\w-]{20,}$/.test(v) ? [0, v] : null);
    if (v && !m) { UI.toast('Paste the folder’s link from Google Drive (it has /folders/ in it).', 'err'); UI.render(true); return; }
    // 2.95.3 (R-119 #9, 2456): a new (or no) folder clears "couldn't be opened"; the next read of the sign-ups checks the new one
    const k = C.FOOTAGE_PROBLEM_KEY, was = String(App.M.settings[k] || '');
    Store.commit('Change Footage Folder ID', tx => {
      if (tx.get('Settings', 'Footage Folder ID')) tx.patch('Settings', 'Footage Folder ID', { Value: m ? m[1] : '' }); else tx.put('Settings', { Setting: 'Footage Folder ID', Value: m ? m[1] : '', Notes: '' });
      if (was && tx.get('Settings', k)) tx.patch('Settings', k, { Value: '' });
    });
  },
  linkField(el) {
    let v = String(el.value || '').trim(); const k = el.dataset.k;
    if ((k === 'Schedule URL' || k === 'Calendar URL') && v) {
      v = v.replace(/^webcal:\/\//i, 'https://');
      if (!/^https?:\/\/\S+$/i.test(v)) { UI.toast('Paste the whole link, starting with https://', 'err'); UI.render(true); return; }
    }
    el.value = v;  // webcal:// shows as the https:// link it saved
    Store.commit('Edit schedule link', tx => tx.patch('Schedule Links', el.dataset.key, { [k]: v }));
  },
  sportBack(el) {
    const memo = C.importMemo(App.M.settings); delete memo[el.dataset.k];
    Store.commit('Bring a sport back into imports', tx => tx.patch('Settings', 'Import Names', { Value: JSON.stringify(memo) }));
    UI.toast((el.dataset.label || 'That sport') + ' comes in again from the next import. Save to keep it.', '', 5000);
  },
  linkDel(el) { Store.commit('Remove schedule link', tx => tx.del('Schedule Links', el.dataset.key)); },
  typeCheck(el) { Store.commit('Edit ' + el.dataset.key + ' rules', tx => tx.patch('Event Types', el.dataset.key, { [el.dataset.k]: el.checked })); },
  addType(el) {
    App.tmp.newTypeMode = el && el.dataset && el.dataset.mode === 'Independent' ? 'Independent' : '';
    UI.modal('<div class="modal-h"><div class="modal-t">' + (App.tmp.newTypeMode ? 'Add a sport filmed on its own' : 'Add event type') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack"><label class="field">Name<input id="ntName" class="inp" placeholder="Basketball" autofocus></label><p class="muted" style="margin:0">' + (App.tmp.newTypeMode ? 'An independent filming type: no crew, an opponent, no broadcast. Use the name on the schedules (Girls Basketball).' : 'It starts with the same rules and crew as Other.') + '</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="createType">Add</button></div>');
  },
  createType() {
    const name = (($('#ntName') || {}).value || '').trim().replace(/\s+/g, ' '), M = App.M;
    if (!name) return;
    if (/[|,]/.test(name)) { UI.toast('Use letters, numbers and spaces only.', 'err'); return; }
    if (Object.keys(M.types).some(t => C.norm(t) === C.norm(name))) { UI.toast('That type already exists.', 'err'); return; }
    const base = (M.db['Event Types'] || []).find(t => t['Event Type'] === 'Other') || {};
    UI.closeModal();
    const ind = App.tmp.newTypeMode === 'Independent'; App.tmp.newTypeMode = '';
    Store.commit('Add event type ' + name, tx => {
      tx.put('Event Types', Object.assign({}, base, { 'Event Type': name, Notes: '' }, ind ? { 'Staffing Mode': 'Independent', 'Default Timing': 'Event times', 'Work Before (min)': 30, 'Work After (min)': 60, 'Broadcast By Default': false, 'Low Stakes': 'No', 'Backups Wanted': '', 'Has Opponent': true, Notes: 'Independent filming' } : {}));
      M.roles.forEach(r => tx.put('Crew Templates', { 'Event Type': name, 'Role Key': r.key, Included: !ind && (M.templates.Other || []).indexOf(r.key) >= 0 }));
    });
  },
  roleField(el) {
    let v = el.value; const k = el.dataset.k, key = el.dataset.key;
    if (el.type === 'number') v = v === '' ? '' : Math.max(0, Math.round(Number(v)) || 0);
    if ((k === 'Role Name' || k === 'Role Group') && !String(v).trim()) { UI.render(); return; }
    if (k === 'Role Group') v = String(v).trim();
    const old = k === 'Role Group' ? String((Store.get('Roles', key) || {})['Role Group'] || '') : '';
    // Renaming a group: when no other role still uses the old name, its skill levels, rule and check-in answers move with it.
    const moves = old && old !== v && !(Store.rows('Roles') || []).some(r => r['Role Key'] !== key && String(r['Role Group']) === old);
    const n = Store.commit('Edit role ' + key, tx => {
      tx.patch('Roles', key, { [k]: v });
      if (!moves) return;
      (Store.rows('Skills') || []).filter(s => s['Role Group'] === old).slice().forEach(s => {
        const there = tx.get('Skills', s['Student Key'] + '|' + v);
        if (!there) tx.put('Skills', Object.assign({}, s, { 'Role Group': v }));
        else if (C.levelRank(s.Level) > C.levelRank(there.Level)) tx.patch('Skills', s['Student Key'] + '|' + v, { Level: s.Level, Pinned: s.Pinned, Source: s.Source });
        tx.del('Skills', s['Student Key'] + '|' + old);
      });
      const rule = Store.get('Skill Rules', old);
      if (rule) { if (!tx.get('Skill Rules', v)) tx.put('Skill Rules', Object.assign({}, rule, { 'Role Group': v })); tx.del('Skill Rules', old); }
      (Store.rows('Self Reports') || []).filter(s => s.Topic === old).slice().forEach(s => {
        const moved = Object.assign({}, s, { Topic: v });
        if (!tx.get('Self Reports', C.rowKey('Self Reports', moved))) tx.put('Self Reports', moved);
        tx.del('Self Reports', C.rowKey('Self Reports', s));
      });
    });
    if (n && moves) UI.toast('Skill levels, the skill rule and check-in answers for ' + old + ' now belong to ' + v + '.');
  },
  roleCheck(el) { Store.commit('Edit role ' + el.dataset.key, tx => tx.patch('Roles', el.dataset.key, { [el.dataset.k]: el.checked })); },
  addRole() {
    UI.modal('<div class="modal-h"><div class="modal-t">Add role</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b grid-2"><label class="field">Name<input id="nrName" class="inp" placeholder="Camera 6" autofocus></label><label class="field">Key <span class="hint">Short code, letters only</span><input id="nrKey" class="inp" placeholder="CAM6"></label><label class="field">Group<input id="nrGroup" class="inp" placeholder="Camera"></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="createRole">Add</button></div>');
  },
  createRole() {
    const name = ($('#nrName').value || '').trim(), key = ($('#nrKey').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), group = ($('#nrGroup').value || '').trim() || name, M = App.M;
    if (!name || !key) { UI.toast('Add a name and a key.', 'err'); return; } if (M.roleByKey[key]) { UI.toast('That key is taken.', 'err'); return; }
    const max = Math.max(0, ...M.roles.filter(r => !C.isTrainRole(r.key)).map(r => r.display)), fmax = Math.max(0, ...M.roles.filter(r => !C.isTrainRole(r.key)).map(r => r.fill));
    UI.closeModal();
    const n = Store.commit('Add role ' + name, tx => {
      tx.put('Roles', { 'Role Key': key, 'Role Name': name, 'Short Name': name.length <= 7 ? name : name.split(/\s+/).map((w, i) => i === 0 ? w.slice(0, 3) : w).join(' ').slice(0, 9), 'Role Group': group, 'Display Order': max + 1, 'Fill Order': fmax + 1, 'Lead Role': false, Active: true, Description: '' });
      Object.keys(M.types).forEach(t => tx.put('Crew Templates', { 'Event Type': t, 'Role Key': key, Included: false }));
    });
    if (n) UI.toast(name + ' added. Tick it in Crews per event type where it is needed.');
  },
  stuFilter(el) { App.ui.stuFilter = el.dataset.v; App.persistUI(); UI.render(); },
  /* 2.119.0 (R-135): People › Roster's headers sort (click again to reverse) and the ▾ beside some of them filters. Kept on this computer. */
  stuSort(el) {
    const k = el.dataset.k, cur = App.ui.stuSort; if (!C.ROSTER_COLS[k]) return;
    App.ui.stuSort = { k, dir: cur && cur.k === k ? -(+cur.dir || 1) : 1 }; App.tmp.stuOrder = null; App.persistUI(); UI.render();
  },
  stuFilPop(el) {
    const col = el.dataset.col; if (!C.ROSTER_COLS[col] || !C.ROSTER_COLS[col].filter) return;
    // a second click on the same ▾ closes it (the click outside the pop already did)
    if (App.tmp.stuPopCol === col && UI._popClosed && performance.now() - UI._popClosed < 250) { App.tmp.stuPopCol = ''; return; }
    { const r = el.getBoundingClientRect(); if (window.innerHeight - r.bottom < 340 && r.top > 140) window.scrollBy(0, r.top - 120); }  // the list opens under its ▾, not floating above it
    App.tmp.stuPopCol = col; UI.pop(el, Act.stuFilHtml(col)); el.setAttribute('aria-expanded', 'true');
  },
  stuFilHtml(col) {
    const c = C.ROSTER_COLS[col], v = App.tmp.stuView, opts = (v && v.options[col]) || [], hid = (App.ui.stuHide || {})[col] || [];
    return '<div class="stu-fil" role="dialog" aria-label="Filter ' + esc(c.label) + '" data-col="' + esc(col) + '"><div class="pop-h"><b>' + esc(c.label) + '</b><span class="grow"></span>' +
      '<button class="btn xs ghost" data-act="stuFilAll" data-col="' + esc(col) + '" data-v="1">All</button><button class="btn xs ghost" data-act="stuFilAll" data-col="' + esc(col) + '" data-v="0">None</button></div>' +
      '<div class="stu-fil-list">' + (opts.length ? opts.map(o => '<label class="check"><input type="checkbox" data-change="stuFilTick" data-col="' + esc(col) + '" data-v="' + esc(o.v) + '"' + (hid.indexOf(o.v) < 0 ? ' checked' : '') + '><span>' + esc(o.label) + '</span><span class="muted tnum">' + o.n + '</span></label>').join('') : '<div class="muted">Nobody to filter.</div>') + '</div>' +
      '<div class="pop-h"><span class="pop-t" style="padding:0">Only ticked values show.</span><button class="btn xs" data-act="stuFilDone">Done</button></div></div>';
  },
  stuFilSet(col, hidden) {
    const h = Object.assign({}, App.ui.stuHide); if (hidden.length) h[col] = hidden; else delete h[col];
    App.ui.stuHide = h; App.tmp.stuOrder = null; App.persistUI(); UI.render();
    const p = $('#pop .stu-fil'); if (p && p.dataset.col === col) p.parentNode.innerHTML = Act.stuFilHtml(col);
  },
  stuFilTick(el) {
    const col = el.dataset.col, v = el.dataset.v, hid = ((App.ui.stuHide || {})[col] || []).filter(x => x !== v);
    if (!el.checked) hid.push(v);
    Act.stuFilSet(col, hid);
    const b = $('#pop input[data-change="stuFilTick"][data-v="' + cssv(v) + '"]'); if (b) b.focus();
  },
  stuFilAll(el) {
    const col = el.dataset.col, v = App.tmp.stuView, opts = (v && v.options[col]) || [];
    Act.stuFilSet(col, el.dataset.v === '1' ? [] : opts.map(o => o.v));
    const b = $('#pop [data-act="stuFilAll"][data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus();
  },
  /** D-c: a link that lands on a student's row (Needs you, Data check, Edit on a student) clears only the header filters that hide them. */
  stuReveal(to) {
    const M = App.M, hide = Object.assign({}, App.ui.stuHide), re = /data-(?:stu-row|key|student)="([^"]+)"|data-fid="st-(.+?)-[A-Z][^"]*"/g; let m, n = 0;
    if (!Object.keys(hide).length) return;
    while ((m = re.exec(to))) {
      const k = (m[1] || m[2]).replace(/\\(.)/g, '$1'), row = (M.db.Students || []).find(r => r['Student Key'] === k), s = M.studentByKey[k] || {};
      if (row) C.rosterHiding({ row, grade: s.grade || '', year: s.year || '' }, hide).forEach(c => { delete hide[c]; n++; });
    }
    if (n) { App.ui.stuHide = hide; App.tmp.stuOrder = null; }
  },
  stuFilDone() { UI.closePop(true); },
  stuFilClear() { App.ui.stuHide = {}; App.tmp.stuOrder = null; UI.closePop(); App.persistUI(); UI.render(); },
  stuField(el) {
    const k = el.dataset.k; let v = el.value;
    if (el.type === 'number') v = v === '' ? '' : Number(v);
    if (k === 'Student Email') v = v.trim().toLowerCase();
    if (k === 'First Name' || k === 'Last Name' || k === 'Scheduling Name') { const c = C.noLeadSym(v); if (c !== v) { v = c; el.value = c; } }  // 2.34.0 (decision 1005): = + - @ come off as you type
    if ((k === 'Graduation Year' || k === 'First Season Year') && v !== '' && (!Number.isInteger(v) || v < 2000 || v > 2100)) { UI.toast('Use a four-digit year.', 'err'); UI.render(true); return; }
    if (k === 'First Season Year' && v !== '' && v > App.M.season + 1) { UI.toast('First season can’t be after ' + (App.M.season + 1) + '.', 'err'); UI.render(true); return; }
    if (k === 'Monthly Hours Cap' && v !== '' && (v < 0 || v > 400)) { UI.toast('Enter hours between 0 and 400, or leave it blank.', 'err'); UI.render(true); return; }
    if (k === 'Scheduling Name' && !String(v).trim()) { UI.toast('A student needs a name.', 'err'); UI.render(); return; }
    if (k === 'Student Email' && v && (App.M.db.Students || []).some(s => s['Student Key'] !== el.dataset.key && String(s['Student Email']).toLowerCase() === v)) { UI.toast('Another student already uses that email.', 'err'); UI.render(); return; }
    // 2.37.0 bug-check (decision 1067): a date typed after you unticked its Independent box ticks it again
    const tickCol = Object.keys(C.IND_CLEAR_COLS).map(id => C.IND_CLEAR_COLS[id]).find(c => c[0] === k), stM = App.M.studentByKey[el.dataset.key];
    const reset = tickCol && v && stM && C.indMarkWord(((Store.get('Students', el.dataset.key) || {})[tickCol[1]])) === 'No' ? { [tickCol[1]]: '' } : {};
    Store.commit('Edit ' + (H.stu(el.dataset.key).name) + ': ' + k, tx => tx.patch('Students', el.dataset.key, Object.assign({ [k]: v }, reset)));
  },
  /** Setup › Students on one student's row (2.9.0: scrolled to and outlined; data-field puts the cursor in that box). */
  editStudent(el) {
    const k = el.dataset.student, st = App.M.studentByKey[k], f = el.dataset.field;
    const row = '[data-stu-row="' + cssv(k) + '"]';
    UI.goTo({ tab: 'setup', ui: { setupView: 'students', sel: k, stuFilter: st && st.status !== 'Active' ? 'All' : 'Active' }, to: f ? '[data-key="' + cssv(k) + '"][data-k="' + cssv(f) + '"]||' + row : row, focus: !!f });
  },
  addStudent() {
    const M = App.M, s = M.season;
    UI.modal('<div class="modal-h"><div class="modal-t">Add student</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b grid-2">' +
      '<label class="field">Scheduling name<input id="nsName" class="inp" autofocus></label><label class="field">Last name<input id="nsLast" class="inp"></label>' +
      '<label class="field">School<select id="nsSchool" class="sel">' + M.db.Lists.map(l => l.Schools).filter(Boolean).map(x => opt(x, x, '')).join('') + '</select></label>' +
      '<label class="field">Graduation year<input id="nsGrad" class="inp" type="number" value="' + (s + 4) + '"></label>' +
      '<label class="field">Student email<input id="nsEmail" class="inp" type="email"></label><label class="field">First season<input id="nsFirst" class="inp" type="number" value="' + s + '"></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="createStudent">Add</button></div>');
  },
  createStudent() {
    const v = id => (($('#' + id) || {}).value || '').trim(), name = v('nsName'), email = v('nsEmail').toLowerCase();
    if (!name) { UI.toast('Add a name.', 'err'); return; }
    if (email && (App.M.db.Students || []).some(s => String(s['Student Email']).toLowerCase() === email)) { UI.toast('Another student already uses that email.', 'err'); return; }
    const key = H.newKey('Students');
    const row = { 'Student Key': key, 'Scheduling Name': name, 'First Name': '', 'Last Name': v('nsLast'), School: v('nsSchool'), 'Graduation Year': Number(v('nsGrad')) || '', 'First Season Year': Number(v('nsFirst')) || '',
      Status: 'Active', 'Student Email': email, 'Doubles OK': 'Ask', 'Monthly Hours Cap': '', Notes: 'Added in People › Roster.', 'Updated At': App.now() };  // the Overview import never makes them Inactive
    UI.closeModal();  // read every field before the dialog is removed
    App.tmp.stuOrder = null;  // 2.119.0 (R-135): a new student lands in the sort order, not at the end
    if (Store.commit('Add student ' + name, tx => tx.put('Students', row))) UI.toast(name + ' added. Students answer availability with their school email, so add it if you can.');
  },
  ruleField(el) {
    const g = el.dataset.group, k = el.dataset.k;
    let v = el.value;
    if (el.type === 'number') v = v === '' ? '' : Math.max(0, Number(v) || 0);
    if (k === 'Shadow Priority') v = Number(v);
    if (k === 'Unlocked From Year' && v === 0) v = 1;  // year 0 would read as never; the first year is 1
    if (k === 'Shadow From Roles') v = Views.setup.roleOrder(String(v).toUpperCase().split(/[,\s]+/)).join(',');
    if (k === 'Seniors Open' && ['Same', 'Camera Intermediate', 'End of year'].indexOf(v) < 0) v = 'Same';
    Act._rule(g, { [k]: v });
  },
  ruleCheck(el) { Act._rule(el.dataset.group, { [el.dataset.k]: el.checked }); },
  _rule(g, fields) {
    const cur = Store.get('Skill Rules', g), base = cur || C.skillRuleRows([{ group: g }]).filter(r => r['Role Group'] === g)[0];
    // A 2.3 row read before the Sheet was updated may still carry the old column names: write the new ones.
    if (cur && ('Ready Hours' in cur || 'Lead Hours' in cur) && !('Intermediate Hours' in fields)) { const r = App.M.rules[g]; fields = Object.assign({ 'Intermediate Hours': r.readyH, 'Advanced Hours': r.leadH }, fields); }
    Store.commit('Skill rule: ' + g, tx => { if (cur) tx.patch('Skill Rules', g, fields); else tx.put('Skill Rules', Object.assign({}, base, fields)); });
  },
  async resetRules() {
    if (!await UI.confirm('Reset the skill rules?', 'Every position goes back to the built-in thresholds. Skill levels you set or pinned are not touched.', 'Reset')) return;
    const defaults = C.skillRuleRows(App.M.roles);
    Store.commit('Reset skill rules', tx => { (Store.rows('Skill Rules') || []).slice().forEach(r => tx.del('Skill Rules', r['Role Group'])); defaults.forEach(r => tx.put('Skill Rules', r)); });
  },
  rotRole(el) {
    const cur = App.M.rotation.slice(), k = el.dataset.role;
    const next = el.checked ? App.M.roles.filter(r => cur.indexOf(r.key) >= 0 || r.key === k).map(r => r.key) : cur.filter(x => x !== k);
    Act._setting('Camera Rotation Roles', next.join(',') || '-');  // '-' = no rotation; blank would mean the default cameras
  },
  settingBool(el) { Act._setting(el.dataset.k, el.checked ? 'TRUE' : 'FALSE'); },
  skill(el) {
    const key = el.dataset.student + '|' + el.dataset.group, v = el.value;
    Store.commit('Skill: ' + H.stu(el.dataset.student).name + ' ' + el.dataset.group, tx => {
      if (!v) tx.del('Skills', key);
      else if (tx.get('Skills', key)) tx.patch('Skills', key, { Level: v });
      else tx.put('Skills', { 'Student Key': el.dataset.student, 'Role Group': el.dataset.group, Level: v, Notes: '', 'Updated At': App.now() });
    });
  },
  /* To-do (2.11.0) */
  tdField(el) {
    const k = el.dataset.k; let v = el.value;
    if (k === 'Task' && !v.trim()) { UI.toast('A task needs a name. Use Remove (−) to take it off.', 'err'); UI.render(true); return; }
if (k === 'Every') v = Math.max(1, Math.min(4, Number(v) || 1));
    if (k === 'Days Before') v = v === '' ? 14 : Math.max(0, Math.min(120, Math.round(Number(v)) || 0));
    Store.commit('Edit to-do task', tx => tx.patch('To-do Tasks', el.dataset.key, { [k]: v }));
  },
  tdRepeats(el) {
    const today = App.M.now.slice(0, 10), v = el.value, start = { 'Every month': { Day: '1' }, 'Every few weeks': { Every: 1, Day: 'Monday', Starts: today }, 'Weeks after shifts': { Day: 'Monday' },
      'Every semester': { 'Days Before': 14, Day: '' }, 'Once a year': { Day: '08-01' }, 'One time': { Day: today } }[v] || {};
    Store.commit('Edit to-do task', tx => tx.patch('To-do Tasks', el.dataset.key, Object.assign({ Repeats: v }, start)));
  },
  tdYearDate(el) { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(el.value); if (!m) { UI.render(true); return; } Store.commit('Edit to-do task', tx => tx.patch('To-do Tasks', el.dataset.key, { Day: m[1] + '-' + m[2] })); },
  tdCheck(el) { Store.commit((el.checked ? 'Turn on ' : 'Turn off ') + 'a to-do task', tx => tx.patch('To-do Tasks', el.dataset.key, { Active: el.checked })); },
  tdDel(el) { const t = Store.get('To-do Tasks', el.dataset.key); Store.commit('Remove to-do task: ' + (t ? t.Task : ''), tx => tx.del('To-do Tasks', el.dataset.key)); UI.toast('Task removed.', '', 5000, { label: 'Undo' }); },
  tdAdd() {
    const rows = Store.rows('To-do Tasks'), order = rows.reduce((n, r) => Math.max(n, Number(r.Order) || 0), 0) + 1;
    Store.commit('Add to-do task', tx => tx.put('To-do Tasks', { 'Task Key': H.newKey('To-do Tasks'), Task: 'New task', Repeats: 'Every month', Every: '', Day: '1', 'Days Before': '', Starts: App.M.now.slice(0, 10), Group: '', Go: '', Auto: '', Active: true, Order: order, Notes: '' }));
  },
  todoSetting(el) {
    const k = el.dataset.k;
    if (el.type === 'checkbox') { const d = k === 'To-do Hiring On Home' ? 'TRUE' : 'FALSE', v = el.checked ? 'TRUE' : 'FALSE'; Act._settingDflt(k, v, v === d); return; }
    const D30 = { 'To-do Sponsor Ads Days': C.SPONSOR_ADS_DAYS, [C.TODO_SEAT_DAYS]: 7, [C.TODO_SIGN_DAYS]: 7, [C.TODO_SCRIPT_DAYS]: 10, [C.BOARD_DAYS_KEY]: C.BOARD_DAYS };  // 2.46.0 (R-56, 1339); 2.55.0 (1588–1590)
    const ads = k in D30, d = ads ? D30[k] : 21, hi = ads ? 30 : 60;
    const v = Number(el.value), n = el.value.trim() === '' || isNaN(v) ? d : Math.max(1, Math.min(hi, Math.round(v))); Act._settingDflt(k, String(n), n === d);
  },
  tplField(el) { let v = el.value; if (el.dataset.k === 'Task' && !v.trim()) { UI.toast('A task needs a name. Use Remove (−) to take it off.', 'err'); UI.render(true); return; } if (el.type === 'number') v = v === '' ? '' : Math.max(0, Math.min(60, Math.round(Number(v)) || 0)); if (el.dataset.k === 'Show From') v = v === '' ? '' : Math.max(0, Math.round(Number(v)) || 0); Store.commit('Edit prep template', tx => tx.patch('Task Templates', el.dataset.key, { [el.dataset.k]: v })); },
  tplCheck(el) { Store.commit('Edit prep template', tx => tx.patch('Task Templates', el.dataset.key, { Active: el.checked })); },
  tplDel(el) { Store.commit('Remove prep template', tx => tx.del('Task Templates', el.dataset.key)); },
  addTpl() { Store.commit('Add prep template', tx => tx.put('Task Templates', { 'Template Key': H.newKey('Task Templates'), 'Event Type': 'Football', Task: 'New task', 'Days Before': 1, 'Show From': '', 'Owner Role': '', Active: true })); },
  viewYear(el) { App.reload(el.dataset.v); },
  copyKeep(el) {
    store_.set('piraiders.copy', el.checked ? 'on' : 'off'); const O = COPY.store();
    if (el.checked) COPY.keep(); else if (O) O.dropCopy().then(ok => { if (!ok) UI.toast('The copy couldn’t be deleted here. It won’t be used; clear this site’s data in Chrome to remove it.', 'err', 8000); });
    UI.render();
  },
  theme(el) { App.ui.theme = el.dataset.v; App.persistUI(); UI.applyTheme(); UI.render(); },
  /** R-164 part 1 (3691, 3698): Standard or ON AIR, from Settings › General or Extras › Themes; the colours change at once, no animation. */
  look(el) { const v = el.dataset.v; App.ui.look = C.THEMES.some(t => t[0] === v) ? v : 'standard'; App.persistUI(); UI.applyTheme(); UI.render(); },
  listEdit(el) {
    const k = el.dataset.k, vals = el.value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!vals.length) { UI.toast('A list needs at least one item.', 'err'); UI.render(); return; }
    const rows = clone(Store.rows('Lists')), n = Math.max(rows.length, vals.length);
    Store.commit('Edit ' + k + ' list', tx => {
      for (let i = 0; i < n; i++) {
        const cur = rows.find(r => +r['#'] === i + 1);
        const row = Object.assign({ '#': i + 1, Schools: '', 'Broadcast Channels': '', 'BoxCast Sources': '', 'BoxCast Types': '', 'BoxCast Resolutions': '' }, cur || {}, { [k]: vals[i] || '' });
        delete row.Venues;  // venues have their own table now (Settings › Crews › Field trip forms)
        const empty = ['Schools', 'Broadcast Channels', 'BoxCast Sources', 'BoxCast Types', 'BoxCast Resolutions'].every(c => !row[c]);
        if (empty) { if (cur) tx.del('Lists', String(i + 1)); } else tx.put('Lists', row);
      }
    });
  },
  revertBatch(el) {
    const rows = (App.M.db['Change Log'] || []).filter(r => (r['Batch ID'] || r['Change ID']) === el.dataset.batch).slice().reverse();
    let skipped = 0;
    const n = Store.commit('Undo save from ' + C.fmtDate(rows[0] && rows[0].Timestamp), tx => rows.forEach(r => {
      const t = r.Table, k = r['Record Key'], cur = tx.get(t, k);
      if (r.Action === 'Add') { if (cur) tx.del(t, k); else skipped++; }
      else if (r.Action === 'Delete') { if (!cur && r.Before && typeof r.Before === 'object') tx.put(t, r.Before); else skipped++; }
      else if (r.Action === 'Edit') { if (cur && r.Before && typeof r.Before === 'object') tx.patch(t, k, r.Before); else skipped++; }
    }));
    if (App.readOnly()) return;
    UI.toast(n ? 'Reversed ' + plural(n, 'row') + (skipped ? ' (' + skipped + ' already changed)' : '') + '. Save to keep it.' : 'Nothing to undo; those rows have changed since.');
  },
  /* rollover wizard */
  roStart() { App.ui.ro = { started: true, step: 0 }; UI.render(); },
  roCancel() { App.ui.ro = null; UI.render(); },
  roStep(el) { App.ui.ro.step = Math.max(0, Math.min(5, App.ui.ro.step + (+el.dataset.d))); UI.render(); },
  roSkill(el) {
    const ro = App.ui.ro, k = el.dataset.student + '|' + el.dataset.group;
    ro.skills = Object.assign({}, ro.skills, { [k]: el.value }); UI.render();
  },
  roSkillsAll(el) { App.ui.ro.saveSkills = el.checked; UI.render(); },
  roOpenEmpty(el) { App.ui.ro.openEmpty = el.checked; UI.render(); },
  roSkipArchive(el) { App.ui.ro.skipArchive = el.checked; UI.render(); },
  async roArchive() {
    const ro = App.ui.ro; if (!ro || ro.archiving) return;
    ro.archiving = Date.now(); UI.render();
    // Apps Script can't report progress part-way, so the bar keeps moving and a clock shows it's still working.
    const tick = setInterval(() => { const el = $('#roElapsed'); if (el && App.ui.ro && App.ui.ro.archiving) el.textContent = Math.round((Date.now() - App.ui.ro.archiving) / 1000) + ' s'; }, 1000);
    try { const r = await Api.archiveYear(App.viewYear); if (App.ui.ro) { App.ui.ro.archive = r.url ? 'Archive saved: ' + r.url : r.message; App.ui.ro.archiveUrl = r.url || ''; App.ui.ro.archiveWarn = r.warning ? r.message : ''; } UI.toast('Archive copy done.'); }
    catch (e) { UI.toast('Couldn’t archive: ' + e.message, 'err', 8000); }
    finally { clearInterval(tick); if (App.ui.ro) App.ui.ro.archiving = 0; UI.render(); }
  },
  roShowConf() { App.ui.ro.showConf = !App.ui.ro.showConf; UI.render(); },
  roKeepPast() {
    const list = Views.setup.yearConflicts().filter(c => c.past && c.kind === 'unavailable');
    Store.commit('Keep ' + plural(list.length, 'past shift') + ' as they happened', tx => list.forEach(c => tx.put('Availability Reviews', { 'Student Key': c.student, 'Shift Key': c.shift, 'School Year': App.M.year,
      'Reviewed Answer': H.avail(c.student, c.shift).answer, Decision: 'Keep anyway', 'Reviewed At': App.now() })));
  },
  roGoDecide() { Object.assign(App.ui, { tab: 'availability', availView: 'decide', decideScope: 'year' }); App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  roKeep(el) { App.ui.ro.keep = Object.assign({}, App.ui.ro.keep, { [el.dataset.student]: !el.checked }); UI.render(); },
  roEvent(el) {  // 2.40.0 (R-52, 1178): one event in or out of this rollover
    const cur = Views.setup.roPick(), k = el.dataset.event;
    App.ui.ro.events = el.checked ? cur.concat(cur.indexOf(k) >= 0 ? [] : [k]) : cur.filter(x => x !== k); UI.render();
  },
  roConfirm(el) { App.ui.ro.confirm = el.value.trim(); UI.render(); },
  roDrop(el) { App.ui.ro.dropOff = !!el.checked; UI.render(); },  // R-182 (24v)
  roHype(el) { App.ui.ro.hype = !!el.checked; UI.render(); },  // Q-024
  roHypeReuse(el) { App.ui.ro.hypeReuse = Object.assign({}, App.ui.ro.hypeReuse, { [el.dataset.id]: !!el.checked }); UI.render(); },
  roArch(el) { App.ui.ro.archive = !!el.checked; UI.render(); },  // Q-047
  roMedia(el) { App.ui.ro.mediaTicks = Object.assign({}, App.ui.ro.mediaTicks, { [el.dataset.id]: el.checked }); UI.render(); },  // R-117 part 2 (24b)
  roGroup(el) { App.ui.ro.groupTicks = Object.assign({}, App.ui.ro.groupTicks, { [el.dataset.id]: !!el.checked }); UI.render(); },  // Q-106
  async roRun() {
    if (Store.pending.size) { UI.toast('Save your changes first.', 'err'); return; }
    const plan = Views.setup.plan();
    try {
      App.busy = true; UI.renderMast();
      const boot = await Api.rollover({ from: plan.from, to: plan.to, changes: plan.changes, archiveUrl: App.ui.ro.archiveUrl || '' });
      const md = App.ui.ro.media, ticks = App.ui.ro.mediaTicks || {}, dropOn = App.ui.ro.dropOff !== false && C.dropRollOn(App.M.settings, plan.to), hypeDrop = C.hypeDropOn(App.M.settings),
        footOn = !!App.M.settings[C.DRIVE_MAIN_KEY] || C.footageTrashList(App.M, App.M.settings).length > 0;  // Q-015: as the Footage line shows
      const arch = App.ui.ro.arch, archOn = C.dlOn(App.M.settings) && App.ui.ro.archive !== false && !(arch && (arch.on === false || arch.done));  // Q-047: as the Archive line shows
      App.ui.ro = null; App.ui.month = ''; App.accept(boot); App.ui.tab = 'home'; App.ui.eventScope = 'season'; App.persistUI();
      UI.toast(plan.to + ' is now active. Your new school year checklist is on Home: dates, forms, the welcome email and new hires.', '', 9000);
      // Q-047 (his rows 4, 6, 7, 8): Current year's contents into Archives › <from>, before next year's Drop Off and Footage steps look at it.
      if (archOn) {
        try { const r = await Views.setup.archRun(plan.from); UI.toast(r.message, r.left ? 'err' : '', 15000); }
        catch (e) { UI.toast('Couldn’t archive last year: ' + e.message + ' Nothing was deleted; finish it in Settings › General › Backup and move.', 'err', 15000); }
      }
      // R-117 part 2 (row 24b; 2123, 2126): next year's media folder, and the hype videos and ads you ticked moved into it. The new year is
      // already started, so a failure here only says what to do by hand.
      if (md && md.on) {
        const ids = md.list.filter(x => Object.prototype.hasOwnProperty.call(ticks, x.id) ? ticks[x.id] : x.tick).map(x => x.id);
        try { const r = await Api.mediaRoll({ from: plan.from, to: plan.to, ids }); if (r && r.db) App.accept(r); UI.toast(r.message, r.failed || r.left ? 'err' : '', 12000); }
        catch (e) { UI.toast('Next year’s media folder wasn’t made: ' + e.message + ' Make it in Settings › General › Drive and forms › Media, then move last year’s hype videos and ads in Drive.', 'err', 15000); }
      }
      // R-182 (row 24v; 3920): next year's Drop Off, after the new year is saved; a failure leaves the folder students use now in place.
      if (dropOn) {
        try { const r = await Api.dropRoll({ from: plan.from, to: plan.to }); if (r && r.db) App.accept(r); UI.toast(r.message, '', 12000); }
        catch (e) { UI.toast('The ' + plan.to + ' Drop Off wasn’t made: ' + e.message + ' The folder students use now stays the Footage folder (Settings › Independent › Sign-up sheet).', 'err', 15000); }
      }
      // Q-024 part 1: Tang Drop Off keeps its place; last year's files go into its Archive (once the folder is set, part 3).
      if (hypeDrop) {
        try { const r = await Api.hypeRoll({ from: plan.from, to: plan.to }); if (r && r.message) UI.toast(r.message, r.failed ? 'err' : '', 12000); }
        catch (e) { UI.toast('Tang Drop Off wasn’t swept: ' + e.message, 'err', 15000); }
      }
      // Q-015 (3223): next year's Footage folder and only empty folders the app made to Drive's trash, a short call at a time.
      if (footOn) {
        try {
          let r = { pos: 0 };
          for (let i = 0; i < 200; i++) { r = await Api.footageRoll({ from: plan.from, to: plan.to, pos: r.pos }); if (r.done) break; }
          if (r && r.db) App.accept(r); if (r && r.message) UI.toast(r.message, '', 12000);
        } catch (e) { UI.toast('The footage step stopped: ' + e.message + ' Nothing was deleted.', 'err', 15000); }
      }
    } catch (e) { UI.toast(e.message, 'err', 8000); }
    finally { App.busy = false; UI.render(); }
  }
});

/* A link inside a shown weekly email (Preview, test): close the dialog and go there, as the email's link would. */
document.addEventListener('click', e => {
  const a = e.target && e.target.closest ? e.target.closest('.we-mail a[data-go]') : null; if (!a) return;
  e.preventDefault(); UI.closeModal(); Views.home.goPlace(a.dataset.go);
});

/* 2.11.0: the arrow keys move through Find a setting's results (Down from the box, Up back to it; Esc returns to the box). */
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.closest || e.altKey || e.ctrlKey || e.metaKey) return;
  if (t.id === 'setFind' && e.key === 'Escape' && App.tmp.setQ) { e.preventDefault(); t.value = ''; App.tmp.setQ = ''; App.tmp.setRes = null; UI.render(); const b = $('#setFind'); if (b) b.focus(); return; }
  if (t.id === 'setFind' && e.key === 'ArrowDown') SetFind.catchUp();  // 2.32.0 bug-check: the results of what's in the box, not of the last redraw
  const hits = $$('.set-res .set-hit'); if (!hits.length) return;
  if (t.id === 'setFind' && e.key === 'ArrowDown') { e.preventDefault(); hits[0].focus(); return; }
  const i = hits.indexOf(t); if (i < 0) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = i + (e.key === 'ArrowDown' ? 1 : -1); (n < 0 ? $('#setFind') : hits[Math.min(n, hits.length - 1)]).focus(); }
  else if (e.key === 'Escape') { e.preventDefault(); const box = $('#setFind'); if (box) box.focus(); }
});
/* Esc (or the clear button) empties the search box without an input event in Chrome: clear the results too. */
document.addEventListener('search', e => { if (e.target && e.target.id === 'setFind' && !e.target.value && App.tmp.setQ) { App.tmp.setQ = ''; App.tmp.setRes = null; UI.render(); const b = $('#setFind'); if (b) b.focus(); } }, true);

/* 2.50.0 bug-check (R-70): pressing Check now right after typing the link must not lose the click. The box would save on blur and
 * redraw the page under the mouse, so the button keeps the focus where it is and saves the typed link itself (Act.districtCheck). */
if (typeof document !== 'undefined') document.addEventListener('mousedown', e => { const t = e.target && e.target.closest && e.target.closest('[data-fid="dist-check"]'); if (t && !t.disabled && document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-fid="dist-url"]')) e.preventDefault(); }, true);
EDIT_ACTS.add('autoInstall'); EDIT_ACTS.add('autoKeep'); EDIT_ACTS.add('distFine');  // R-174
