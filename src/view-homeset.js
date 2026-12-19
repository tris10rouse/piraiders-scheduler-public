/* 2.67.0 (R-88): Home › Settings › Places has Boards and Season buttons (BOARD.setupPart, src/view-board.js). */
/* PiRaiders Scheduler 2.48.0 — Home's tabs and Hours › Setup (R-44, decisions 1385–1416).
 * Home › Students: the roster (was Scheduler › Setup › Students), Merge, Import students… (1386).
 * Home › Contacts: Scheduler's contacts, Independent's coaches and Hiring's staff contacts on one screen, with a For filter (1387). They stay
 *   two tables in the Sheet (Contacts and Hiring Contacts), so nothing about your data changes.
 * Home › Settings: what serves the whole app, under three headings (1388): School and places · Program · App. Each section is drawn by the
 *   code it always had (Views.setup.*), so the boxes, their data-fid and Find a setting stay the same; only where they live changed.
 * Hours › Setup: Checks and import (was Scheduler › Setup › Preferences › Hours, 1393). */
'use strict';

/* ---------------- Home › Students */
Views['hm-students'] = {
  render() {
    const ro = App.readOnly();
    return '<div class="page-head"><h1 class="page-title">Roster</h1><span class="grow"></span>' +
      '<button class="btn sm" data-act="bkStudents" data-fid="hm-import-students"' + (ro ? ' disabled title="Switch to the active school year to import"' : '') + '>' + icon('users', 'ico-sm') + 'Import students…</button></div>' +
      '<div class="stack" style="gap:16px">' + Views.setup.students() + '</div>';
  }
};

/* ---------------- Home › Contacts */
Views['hm-contacts'] = {
  FOR: [['all', 'Everyone'], ['crew', 'Events'], ['ind', 'Coaches'], ['hire', 'Hiring staff']],
  render() {
    const f = this.FOR.some(x => x[0] === App.ui.ctFor) ? App.ui.ctFor : 'all', hiring = Views['h-setup'] && App.HM;
    const seg = '<div class="seg" role="group" aria-label="Show contacts for" data-fid="ct-for">' + this.FOR.map(([k, l]) => '<button class="' + (f === k ? 'on' : '') + '" data-act="ctFor" data-v="' + esc(k) + '" aria-pressed="' + (f === k) + '">' + l + '</button>').join('') + '</div>';
    const staff = () => hiring ? '<section class="panel" data-ct-section="hire"><div class="panel-h"><span style="font-size:20px;font-weight:700">Hiring staff</span><span class="muted" style="font-size:14px">APs, AV teachers and librarians: room heads-ups and the flyer email</span></div>' +
      '<div class="panel-b h-set">' + Views['h-setup'].contactsPart() + '</div></section>' : '';
    // 2.95.0 (2352): on Hiring staff alone, its Add contact is the screen's filled button (as on the other filters)
    const body = f === 'crew' ? CT.section('crew') : f === 'ind' ? CT.section('ind') : f === 'hire' ? staff().replace('class="btn sm" data-act="hContactAdd"', 'class="btn sm' + (App.readOnly() ? '' : ' primary') + '" data-act="hContactAdd"') : CT.section('crew') + staff();
    return '<div class="page-head"><h1 class="page-title">Contacts</h1><span class="grow"></span>' + seg + '</div>' +
      '<div class="stack" style="gap:16px">' + body + '</div>';
  }
};

/* ---------------- Home › Settings */
Views['hm-settings'] = {
  groups: [['Start here', [['guide', 'Setup guide']]], ['School and places', [['year', 'School calendar'], ['places', 'Places'], ['playback', 'Playback Systems']]],  // row 25 part 3 (3965): the Setup guide first; Q-077: Playback Systems
    ['Program', [['program', 'Program'], ['weekly', 'Weekly email'], ['alerts', 'Email alerts'], ['ai', 'AI (Claude)'], ['todo', 'Your to-do'], ['homeov', 'Today and Needs you'], ['drive', 'Drive and forms']]],  // R-176 part 1b: the Broadcast Engine's decks
    ['App', [['saving', 'Saving'], ['history', 'Change history'], ['backup', 'Backup and move'], ['updates', 'Updates'], ['send', 'Send to PiRaiders'], ['computer', 'This computer']]]],  // R-113 part 1 (2094, D-e)
  get sections() { return SETUPNAV.flat(this.groups); },
  badge() { return Views.setup.updatesBadge() ? 1 : 0; },
  /** Each section: drawn by its old code (the same boxes), under its new name. */
  part(k) {
    const V = Views.setup;
    switch (k) {
      case 'guide': return this.guide();  // row 25 part 3 (3964–3966)
      case 'year': return V.year() + V.tripParts().bell;  // 1395: the bell schedule joins the school calendar
      case 'places': { const t = V.tripParts(); return t.ven + HYPEP.settingsPanel() + t.camp + t.memo; }  // 1394; Q-077: Boards and season buttons are in Playback Systems now
      case 'playback': return this.playback();  // Q-077 (deck decision 4): Library › Engine's setup and the playback systems list
      case 'program': return V.prefParts().program;
      case 'weekly': return V.weekly();
      case 'alerts': return V.alerts();  // 2.57.0 (R-83)
      case 'ai': return V.ai();  // 2.60.0 (R-55)
      case 'todo': return V.todo();
      case 'homeov': return V.prefParts().home;
      case 'drive': return V.panel('Drive and forms', 'Your PiRaiders folder and every form the app builds for ' + esc(App.viewYear), FH.body('setup'));
      case 'saving': return this.saving();  // R-132 (3342, 3343, 3352)
      case 'history': return V.history();
      case 'backup': return V.backup();
      case 'updates': return V.updates();
      case 'send': return SEND.settings();  // R-113 part 1 (2094)
      case 'computer': return V.prefParts().local + this.landing();
      default: return '';
    }
  },
  /** Q-077 (his deck's decision 4, Dec 3): the Engine and courier setup in one place. The lead line names the first thing not done, then the
   * playback systems list (Places › Boards as it was: its machine rows, Serves, Pair… and Pair again…), then Library › Engine's setup (the
   * exchange folder, Turn on and off, sharing, feed health and the decks), then the recurring buttons. */
  playback() {
    return '<div data-fid="playback" data-find="Playback Systems" data-find-hint="The Broadcast Engine’s exchange folder, the playback systems and their pairing">' + FEED.lead() + BOARD.setupPart(FEED.section()) + '</div>';
  },
  /** Row 25 part 3 (his Keep on 3964–3966): everything the app needs this school year, what is set and what isn't (C.setupGuide), by
   * workspace. Each row opens the place it is set; the first one not set is the section's blue button. Not used stops a row counting
   * for this school year (Restore counts it again); it is a setting like any other, through the save chip. */
  guide() {
    const g = C.setupGuide(App.M), ro = App.readOnly() ? ' disabled' : '', pct = g.of ? Math.round(g.set / g.of * 100) : 100;
    const st = r => r.state === 'set' ? '<span class="ok-t sg-st">' + icon('check', 'ico-sm') + 'Set</span>' : r.state === 'todo' ? '<span class="warn-t sg-st"><span class="sg-dot" aria-hidden="true"></span>' + esc(r.word) + '</span>' : '<span class="muted sg-st">' + esc(r.word) + '</span>';
    // Part 4 (3964): Walk me through the N not set is the section's blue button; each row's Set it up is outlined.
    const acts = r => r.state === 'todo' ? '<button class="btn xs" data-act="sgNotUsed" data-id="' + esc(r.id) + '" data-on="1"' + ro + ' title="Stops counting it for ' + esc(g.year) + '">Not used</button><button class="btn xs" data-act="sgGo" data-go="' + esc(r.go) + '">Set it up</button>'
      : r.state === 'notused' ? '<button class="btn xs" data-act="sgNotUsed" data-id="' + esc(r.id) + '" data-on=""' + ro + ' title="Counts it again">Restore</button><button class="btn xs" data-act="sgGo" data-go="' + esc(r.go) + '">Open</button>'
      : '<button class="btn xs" data-act="sgGo" data-go="' + esc(r.go) + '">Open</button>';
    const line = r => '<div class="sg-row" data-sg="' + esc(r.id) + '" data-sg-state="' + esc(r.state) + '"><b class="sg-l">' + esc(r.label) + '</b>' + st(r) + '<span class="muted sg-d">' + esc(r.detail) + '</span><span class="row sg-a">' + acts(r) + '</span></div>';
    return '<div data-fid="setup-guide" data-find="Setup guide" data-find-hint="Everything the app needs this school year: what is set and what isn’t">' +
      '<div class="sg-bar" role="progressbar" aria-label="Things set" aria-valuemin="0" aria-valuemax="' + g.of + '" aria-valuenow="' + g.set + '"><span style="width:' + pct + '%"></span></div>' +
      (g.todo.length ? '<div class="row sg-walk"><button class="btn primary" data-act="walkStart" data-fid="sg-walk">Walk me through the ' + g.todo.length + ' not set</button><span class="muted ds-2">One at a time: each opens where it is set.</span></div>' : '') +
      g.groups.map(([ws, rows]) => '<div class="lbl sg-h">' + esc(ws) + '</div><section class="panel sg-list">' + rows.map(line).join('') + '</section>').join('') + '</div>';
  },
  /** R-132 (row 18, decisions 3342, 3343, 3352): autosave's switch and its wait, in the Settings sheet (the same on every computer). */
  saving() {
    const S = App.M.settings, o = C.autosaveOptions(S), ro = App.readOnly() ? ' disabled' : '', K = C.AUTOSAVE_KEYS;
    return Views.setup.panel('Saving', 'Stored in the Settings sheet',
      '<label class="check" data-find="Save to the Sheet by itself" data-find-hint="Autosave: your edits go to the Sheet a few seconds after you stop, and when you leave the tab">' +
        '<input type="checkbox" data-change="prefSetting" data-k="' + esc(K.on) + '" data-dflt="TRUE" data-fid="set-autosave"' + (o.on ? ' checked' : '') + ro + '>Save to the Sheet by itself</label>' +
      '<p class="muted" style="margin:4px 0 12px 24px;font-size:13px">' + (o.on ? 'Edits save after the wait below, and at once when you leave the tab. Save now (Ctrl+S) saves without waiting; Undo steps back, and the step back is saved too. Text you are still typing, and a window with its own button, wait until you’re done.' : 'Off: edits wait for Save to Sheet (Ctrl+S), and Discard throws away what isn’t saved.') + '</p>' +
      '<label class="field" style="max-width:420px" data-find="Save after" data-find-hint="Autosave: how long after your last edit">Save after <span class="hint">How long after your last edit</span>' +
        '<select class="sel" data-change="prefSetting" data-k="' + esc(K.wait) + '" data-dflt="10" data-fid="set-autosave-wait"' + (o.on ? '' : ' disabled') + ro + '>' +
        C.AUTOSAVE_WAITS.map(w => opt(String(w), w === 60 ? '1 minute' : w + ' seconds', String(o.wait))).join('') + '</select></label>');
  },
  /** 1409: Back to the Overview after … minutes (this computer). */
  landing() {
    const cur = String(App.ui.landMin === undefined ? '10' : App.ui.landMin);
    return Views.setup.panel('Coming back to a workspace', 'Kept in this browser only',
      '<label class="field" style="max-width:420px" data-find="Back to the first tab after" data-find-hint="Landing: a workspace button opens its first tab after this long away, or after real work elsewhere">Back to the first tab after <span class="hint">Press a workspace button sooner, having only looked around elsewhere, and you’re back where you left off. Later, or after you saved, imported or sent something in another workspace, you land on its first tab with Back to where you were. Links (the weekly email, Show me) always go where they point</span>' +
      '<select class="sel" data-change="landMin" data-fid="land-min">' + LAND.CHOICES.map(([v, l]) => opt(v, l, ['0', '5', '10', '30', 'never'].indexOf(cur) >= 0 ? cur : '10')).join('') + '</select></label>');
  },
  render() {
    const v = this.sections.some(s => s[0] === App.ui.hmSet) ? App.ui.hmSet : 'guide';  // row 25 part 3 (3965): the first section
    return '<div class="page-head"><h1 class="page-title">General settings</h1><span class="muted" style="font-size:14px">For the whole app. Each workspace’s own settings are in the tabs beside General.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div class="split">' +
      '<nav class="panel" style="flex:1 1 210px;max-width:100%;padding:8px">' + SETUPNAV.html(this.groups, v, 'hmSet', k =>
        (k === 'updates' && Views.setup.updatesBadge() ? '<span class="badge">!</span>' : '')) + '</nav>' +
      '<div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:16px">' + SETUPNAV.lead('hm-settings', v) + this.part(v) + '</div></div>';
  },
  /** Find a setting (1413): Home's tabs and every Settings section, drawn off screen. */
  findParts() {
    const out = [{ label: 'Roster', where: 'People', tab: 'hm-students', ui: {}, html: () => { const t = App.tmp, keep = [App.ui.stuHide, t.stuOrder, t.stuView]; App.ui.stuHide = {}; try { return Views['hm-students'].render(); } finally { App.ui.stuHide = keep[0]; t.stuOrder = keep[1]; t.stuView = keep[2]; } } },  // 2.119.0 (R-135): every student's boxes, whatever the header filters  // 2.88.0 (R-118 slice 5): People › Roster, Contacts
      { label: 'Contacts', where: 'People', tab: 'hm-contacts', ui: { ctFor: 'all' }, html: () => Views['hm-contacts'].render() },
      { label: 'Coaches', where: 'People › Contacts', tab: 'hm-contacts', ui: { ctFor: 'ind' }, html: () => Views['hm-contacts'].render() },
      { label: 'Hiring staff', where: 'People › Contacts', tab: 'hm-contacts', ui: { ctFor: 'hire' }, html: () => Views['hm-contacts'].render() }];  // bug-check: each filter's boxes are found
    this.sections.forEach(([k, l]) => out.push({ label: l, where: 'Settings › General › ' + l, tab: 'hm-settings', ui: { hmSet: k }, html: () => this.part(k) }));
    return out;
  }
};

/* ---------------- Hours › Setup */
Views['k-setup'] = {
  sections: [['checks', 'Checks and import']],
  body() { return Views.setup.prefParts().hours; },
  render() {
    // 2.95.0 (fresh-eyes check, PS11–PS13; 2392): every Settings tab says in one line what it is for, as General and Hiring did
    return '<div class="page-head"><h1 class="page-title">Hours settings</h1><span class="muted" style="font-size:14px">For the monthly check of Skyward’s hours against the app’s: how close counts as a match, and the import.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div class="split">' +
      '<nav class="panel" style="flex:1 1 210px;max-width:100%;padding:8px">' + SETUPNAV.html([['Checks and automation', this.sections]], 'checks', 'kSetup') + '</nav>' +
      '<div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:16px">' + this.body() + '</div></div>';
  }
};

Object.assign(Act, {
  hmSet(el) { App.ui.hmSet = el.dataset.v; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  kSetup() { UI.render(); },
  /** Row 25 part 3: a Setup guide row's Open or Set it up: the Settings section it names ('tab:section'), or a workspace tab. */
  sgGo(el) {
    const [tab, sec] = String(el.dataset.go || '').split(':'), k = GEAR.KEY[tab];
    if (k && sec) return UI.goTo({ tab, ui: { [k[0]]: sec } });
    return UI.goTo(tab === 'hm-contacts' ? { tab, ui: { ctFor: 'hire' } } : { tab });
  },
  /** Not used (data-on="1") or Restore: Settings › Setup Guide Not Used: <year>, through the save chip. */
  sgNotUsed(el) {
    const M = App.M, on = !!el.dataset.on, id = el.dataset.id, r = C.setupGuide(M).rows.find(x => x.id === id);
    const k = C.SETUP_NOT_USED_PREFIX + M.year, v = C.setupNotUsedValue(M.settings, M.year, id, on);
    Act._settingDflt(k, v, v === '', (on ? 'Mark not used: ' : 'Restore: ') + (r ? r.label : id));  // bug-check: the last one restored leaves no blank row
  },
  ctFor(el) { App.ui.ctFor = el.dataset.v; App.persistUI(); UI.render(); },
  landMin(el) { App.ui.landMin = el.value; App.persistUI(); UI.toast(el.value === 'never' ? 'Workspace buttons always open where you left off (this computer).' : el.value === '0' ? 'Workspace buttons always open the first tab (this computer).' : 'Back to the first tab after ' + el.value + ' minutes away (this computer).'); UI.render(); }
});
