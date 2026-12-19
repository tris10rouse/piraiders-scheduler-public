/* 2.52.0 (1524): Hours' fix moves Crew done (crewTimeFields), never the event's end. */
/* Fix it for me (2.34.0, R-37; decisions 996–1013). One set of buttons for every problem the app lists:
 * 2.47.0 (R-67, 1383): Edit venue… "Match it to a venue I already have" with Remember it (Settings › Import Names).
 *  - Fix: the app makes the change (no question). It lands as unsaved changes with Undo (decision 998).
 *  - Choose: one answer on the spot (a few buttons or a small pop-up), then the app makes the change.
 *  - Show me: lands on the box that fixes it (decision 1004).
 * The rules are Core.fixFor / tripFix / boxFix (what each problem gets) and Core.fixOps (the row changes). This file draws
 * the buttons (Setup › Data check, Events › Grid › Problems, an event's details and pop-up, Files › Field trips, BoxCast),
 * Edit venue… (decision 1003), It’s fine on every warning (1007) and Fix all (999, 1000). */
'use strict';

const FIX = {
  /** A group's title when the same problem shows more than once (decision 1001). */
  GROUP: {
    addShift: 'Events with no shifts', tplRole: 'Crew templates that list a role that’s gone', formForget: 'Form questions for deleted shifts',
    clearNote: 'Imported with a problem', symbol: 'Names that start with = + - @', ftDefault: 'Field trip settings to restore', bcOverride: 'Broadcast overrides that aren’t times',
    ftPeople: 'Students with no school or no legal first name', schoolDay: 'Needs a field trip form'
  },
  /* ---------------- the lists each screen fixes */
  /** Setup › Data check: the crew problems (independent games' event checks are in Independent). */
  dataItems() {
    const M = App.M;
    return C.healthCheck(M.db, M).filter(Views.setup.crewIssue).map(i => Object.assign({}, i, { src: 'data', fx: C.fixFor(M, i) }));
  },
  /** Files › Field trips: every problem on an upcoming request. */
  tripItems() {
    const M = App.M, out = [];
    FT.all().filter(r => !r.past).forEach(r => r.issues.forEach((t, i) => {
      const fx = C.tripFix(M, r, (r.fixes || [])[i], t);
      out.push({ src: 'trips', id: r.key + '#' + i, level: 'error', area: 'Field trips', text: r.name + ' (' + r.school + ', ' + C.fmtDate(r.date) + '): ' + t, fx, f: (r.fixes || [])[i], req: r.key });
    }));
    return out;
  },
  /** Files › BoxCast import: every error on an upcoming broadcast. */
  boxItems() {
    const M = App.M, out = [];
    C.boxcastEntries(M, {}).forEach(e => e.errors.forEach((t, n) => out.push({ src: 'boxcast', id: e.key + '#' + n, level: 'error', area: 'BoxCast', event: e.key, text: e.name + ' (' + C.fmtDate(e.date) + '): ' + t, fx: C.boxFix(M, e, t) })));
    return out;
  },
  /** Events › Grid › Problems: the event checks of the events in this workspace. */
  gridItems() {
    const M = App.M, by = C.eventProblems(M), out = [];
    Object.keys(by).forEach(k => { const ev = M.eventByKey[k]; if (!ev || !UI.inScope(ev)) return;
      by[k].forEach(p => out.push({ src: 'grid', id: 'ev:' + k + '|' + p.id, level: p.level, area: ev.independent ? 'Games' : 'Events', text: p.text, event: k, check: p.id, code: p.code, other: p.other, ref: p.shift || k, field: p.field, fx: C.fixFor(M, p) })); });
    return out;
  },
  items(src) {
    if (src === 'trips') return FIX.tripItems();
    if (src === 'boxcast') return FIX.boxItems();
    if (src === 'grid') return FIX.gridItems();
    if (src === 'all') return FIX.dataItems().filter(i => i.level !== 'hidden').concat(FIX.tripItems(), FIX.boxItems());
    return FIX.dataItems();
  },
  /** The problems a button acts on: one (data-id) or a group (data-group). Read fresh at click time. */
  pick(el) {
    const d = el.dataset, list = FIX.items(d.src || 'data').filter(i => i.level !== 'hidden' || d.hidden);
    return d.group ? list.filter(i => i.fx && i.fx.group === d.group) : list.filter(i => i.id === d.id);
  },
  /* ---------------- buttons */
  btn(label, act, attrs, cls) {
    return '<button class="btn xs' + (cls ? ' ' + cls : '') + '" data-act="' + esc(act) + '"' + Object.keys(attrs).map(k => ' data-' + k + '="' + esc(attrs[k]) + '"').join('') + '>' + esc(label) + '</button>';
  },
  /** Fix and Choose buttons for one problem (group: the group's key when the buttons act on every problem in it). */
  buttons(it, group, plain) {  // 2.84.0 (DESIGN.md, decision 2207): plain = outlined, on a screen whose one blue button is something else
    const fx = it.fx; if (!fx || fx.kind === 'show') return '';
    const a = group ? { src: it.src, group } : { src: it.src, id: it.id }, b = (l, act, extra, cls) => FIX.btn(l, act, Object.assign({}, a, extra || {}), plain && (cls === 'primary' || (plain === 'quiet' && cls === 'ghost')) ? '' : cls);  // R-45 part 4b (3741): 'quiet' = every button outlined (Data check's rows)
    const ro = App.readOnly(); if (ro) return '';
    switch (fx.code) {
      case 'addShift': case 'tplRole': case 'formForget': case 'symbol': case 'ftDefault': case 'bcOverride':
        return b(fx.label + (group ? ' (' + FIX.pick({ dataset: a }).length + ')' : ''), 'fixDo', {}, 'primary');
      case 'clearNote': return b('Clear the note', 'fixDo', {}, 'ghost');
      case 'venue': return b('Edit venue…', 'fixVenue', {}, 'primary');
      case 'venueEdit': return b('Edit venue…', 'fixVenue', {}, 'primary');
      case 'confirm': return b(group ? 'Confirm all ' + FIX.pick({ dataset: a }).length + '…' : 'Date confirmed', 'fixConfirm', {}, 'primary');
      case 'notOurs': return b('Cancel it', 'fixCancel', { event: fx.event }, 'primary') + b('Delete it', 'evDelete', { event: fx.event }, 'ghost') + b('It’s varsity', 'go', { tab: H.evTab(fx.event), 'ui-event-key': fx.event, 'ui-event-scope': 'season', 'ui-ev-view': 'list', to: '[data-fid="ev-Event Name"]' }, 'ghost');
      case 'type': return b('Pick a type…', 'fixType', {}, 'primary') + b('Add it as an event type', 'go', { tab: 'setup', 'ui-setup-view': 'types', to: '[data-act="addType"]' }, 'ghost');
      case 'channel': return b('Pick a channel…', 'fixChannel', {}, 'primary');
      case 'duplicate': return b('Cancel the newer one', 'fixCancel', { event: fx.event }, 'primary') + b('Not a duplicate', 'chkHide', { event: fx.event, check: 'duplicate:' + fx.other }, 'ghost');
      // 2.95.0 (fresh-eyes check, TD9; 2390): the button said only "Needs a field trip form", which read as a status; it says what it does
      case 'schoolDay': return b(group ? 'Mark them as needing a field trip form (' + FIX.pick({ dataset: a }).length + ')' : 'Mark it as needing a field trip form', 'fixDo', {}, 'primary');
      case 'forms': return b('Add new shifts to forms…', 'fixForms', {}, 'primary');
      case 'leftEarly': return b('Count it as half', 'fixFine', { fine: 'leftEarly:' + fx.shift + '|' + fx.student }, 'ghost');
      case 'ftNotNeeded': return b('Mark Not needed…', 'fixNotNeeded', { key: fx.req }, 'primary');
      case 'ftInactive': return b('Set Active', 'fixDo', { answer: 'active' }, 'primary') + b('Remove them from the shift', 'gotoShift', { shift: fx.shift }, 'ghost');
      case 'ftPeople': return b('Fill in…', 'fixPeople', {}, 'primary');
      case 'typeEntity': return b('Rename it to ' + fx.to, 'fixDo', {}, 'primary');  // Q-099
      case 'sponsorTwin': return b('Make them one', 'fixDo', {}, 'primary') + b('Open Sponsors', 'go', { tab: 'e-sponsors', 'ui-sponsor-key': (App.M.db['Event Files'] || []).filter(r => C.fileIdentity(r) === fx.keep).map(r => r['Sponsor Key']).filter(Boolean)[0] || '' }, 'ghost');  // R-181
      default: return '';
    }
  },
  /** Show me for a Data check problem: lands on the box that fixes it (2.9.0, corrected in 2.34.0). [label, act, data] list. */
  shows(i) {
    const M = App.M, r = i.ref, out = [], go = (label, tab, ui, to) => out.push([label, 'go', Object.assign({ tab, to: to || '' }, ui)]);
    const sh = M.shiftByKey[r], ev = sh ? sh.event : M.eventByKey[i.event || r], evUi = e => ({ 'ui-event-key': e.key, 'ui-event-scope': 'season', 'ui-ev-view': 'list' });
    const code = i.code;
    if (code === 'leftEarly' && sh) go('Show me', 'events', evUi(ev), '[data-change="attHours"][data-shift="' + cssv(sh.key) + '"][data-student="' + cssv(i.extra) + '"]');
    else if ((code === 'tentative' || code === 'pastTentative') && ev) go('Show me', H.evTab(ev.key), evUi(ev), '[data-change="evCheck"][data-k="Tentative"]');
    else if (code === 'noRoles' && ev) go('Open the ' + ev.type + ' crew template', 'setup', { 'ui-setup-view': 'crew' }, '[data-change="crewCell"][data-type="' + cssv(ev.type) + '"]');
    else if (code === 'tplRole') go('Show me', 'setup', { 'ui-setup-view': 'crew' }, '[data-change="crewCell"][data-type="' + cssv(i.extra) + '"]');
    else if (code === 'activeYears') go('Show me', 'setup', { 'ui-setup-view': 'year' }, '');
    else if (code === 'noChannel' && ev && ev.home) go('The school’s channel', 'setup', { 'ui-setup-view': 'prefs', 'ui-pref-part': 'boxcast' }, '[data-school-channel="' + cssv(ev.home) + '"]||[data-fid="pref-channels"]');
    else if (sh && i.field) go('Show me', H.evTab(ev.key), evUi(ev), '[data-fid="sh-t-' + cssv(sh.key) + '"]');
    else if (ev && i.field && code !== 'notOurs' && code !== 'duplicate') {
      if (i.field === 'Field Trip Needed' && ev.shifts[0]) go('Show me', H.evTab(ev.key), evUi(ev), '[data-key="' + cssv(ev.shifts[0].key) + '"][data-k="Field Trip Needed"]');
      else go('Show me', H.evTab(ev.key), evUi(ev), i.field === 'Files' ? '[data-files="' + cssv(ev.key) + '"]' : '[data-fid="ev-' + cssv(i.field) + '"]');  // bug-check: a sponsor ad's problem lands on the Files panel
    }
    if (sh) out.push(['Open shift', 'gotoShift', { shift: r }]);
    if (ev) out.push([sh ? 'Event' : 'Open event', 'openEvent', { event: ev.key }]);
    if (code === 'duplicate' && M.eventByKey[i.other]) out.push(['Open the other', 'openEvent', { event: i.other }]);
    if (M.studentByKey[r]) out.push(['Open student', 'editStudent', { student: r, field: i.field || '' }]);
    if (code === 'sharedEmail' && M.studentByKey[i.extra]) out.push(['Open ' + M.studentByKey[i.extra].name, 'editStudent', { student: i.extra, field: 'Student Email' }]);
    if ((code === 'notOnForm' || code === 'formMoved' || code === 'formOrphan') && !sh && !ev) go('Forms', 'availability', { 'ui-avail-view': 'forms' }, '[data-act="buildForms"]');
    // It’s fine (decision 1007): event checks keep Checks Hidden on the event; every other warning keeps its id in Settings.
    if (i.check && i.level !== 'hidden') out.push(['It’s fine', 'chkHide', { event: i.event, check: i.check }]);
    else if (i.check && i.level === 'hidden') out.push(['Show again', 'chkShow', { event: i.event, check: i.check }]);
    else if (i.fine) out.push(['Show again', 'fixFine', { fine: i.id, off: '1' }]);
    else if (i.was && i.was !== 'error' && i.code !== 'leftEarly') out.push(['It’s fine', 'fixFine', { fine: i.id }]);
    return out;
  },
  /* ---------------- Fix all (decision 999) */
  fixAllButton(src, n, plain) {
    if (!n || App.readOnly()) return '';
    return '<button class="btn sm' + (plain ? '' : ' primary') + '" data-act="fixAll" data-src="' + esc(src) + '" data-fid="fixAll-' + esc(src) + '">' + icon('spark', 'ico-sm') + 'Fix all (' + n + ')</button>';
  },
  /** How many problems Fix all can do something about on a screen (its button's count). */
  fixAllCount(src) { const p = C.fixAllPlan(FIX.items(src).filter(i => i.level !== 'hidden')); return p.fixes.length + p.answers.reduce((n, a) => n + a.items.length, 0); },
  answerBox(a, i) {
    const M = App.M, id = 'fa-' + i;
    if (a.code === 'venue') {
      const guess = C.venueGuesses(M, a.fx.venue, 3), all = (M.db.Venues || []).map(v => v.Venue).filter(Boolean).sort((x, y) => x.localeCompare(y));
      return '<select class="sel sm" id="' + esc(id) + '" data-fa="' + esc(i) + '" aria-label="' + esc(a.text) + '">' + opt('', 'Leave it', '') + opt('__add', 'Add "' + a.fx.venue + '" as a new venue (address later)', '') +
        guess.map(g => opt('pick:' + g, 'It’s ' + g, '')).join('') + all.filter(v => guess.indexOf(v) < 0).map(v => opt('pick:' + v, 'It’s ' + v, '')).join('') + '</select>';
    }
    if (a.code === 'type') return '<select class="sel sm" id="' + esc(id) + '" data-fa="' + esc(i) + '" aria-label="' + esc(a.text) + '">' + opt('', 'Leave it', '') + Object.keys(M.types).sort().map(t => opt('type:' + t, 'Make them ' + t, '')).join('') + '</select>';
    if (a.code === 'channel') return '<select class="sel sm" id="' + esc(id) + '" data-fa="' + esc(i) + '" aria-label="' + esc(a.text) + '">' + opt('', 'Leave it', '') + FIX.channels().map(c => opt('ch:' + c, (a.fx.school ? 'Set ' + a.fx.school + '’s channel: ' : 'Use ') + c, '')).join('') + '</select>';
    if (a.code === 'schoolDay') return '<select class="sel sm" id="' + esc(id) + '" data-fa="' + esc(i) + '" aria-label="' + esc(a.text) + '">' + opt('', 'Leave it', '') + opt('yes', 'Each needs a field trip form', '') + '</select>';
    return '';
  },
  channels() {
    const M = App.M, map = C.schoolChannels(M.settings), list = (M.db.Lists || []).map(r => r['Broadcast Channels']).filter(Boolean);
    return list.concat(Object.keys(map).map(k => map[k])).filter((c, i, a) => c && a.indexOf(c) === i);
  },
  /** The answer a Fix all box gives, as fixOps wants it. */
  answerOf(a, v) {
    if (!v) return null;
    if (a.code === 'venue') return v === '__add' ? { add: { Venue: a.fx.venue } } : { pick: v.slice(5) };
    if (a.code === 'type') return { type: v.slice(5) };
    if (a.code === 'channel') return a.fx.school ? { channel: v.slice(3), scope: 'school' } : { channel: v.slice(3), events: a.items.map(x => x.fx.event) };
    if (a.code === 'schoolDay') return { events: a.items.map(x => x.fx.event) };
    return null;
  },
  /** Every row change for a list of [fx, answer] pairs, as one Store.commit (one Undo, decision 999). */
  commit(label, pairs, groupLabel) {
    const M = App.M, now = App.now(), made = {}, key = t => { const k = H.newKey(t, made[t] || []); (made[t] = made[t] || []).push(k); return k; };
    let ops = []; const S = Object.assign({}, M.settings);  // bug-check: each answer sees the Settings the ones before it wrote
    pairs.forEach(([fx, ans]) => { const o = C.fixOps(M, fx, ans, { key, now, settings: S }); o.forEach(x => { if (x.table === 'Settings') S[x.key] = x.row ? x.row.Value : x.fields.Value; }); ops = ops.concat(o); });
    if (!ops.length) { UI.toast('Nothing left to change: it may already be fixed.'); return 0; }
    const n = Store.commit(label, tx => ops.forEach(o => {
      if (o.t === 'del') tx.del(o.table, o.key);
      else if (o.t === 'put') tx.put(o.table, o.row);
      else if (tx.get(o.table, o.key)) tx.patch(o.table, o.key, o.fields);
    }));
    if (n && groupLabel) ops.forEach(o => { const id = o.table + '\u0001' + o.key, cur = Store.get(o.table, o.key); Store.groups.set(id, { label: groupLabel, after: cur ? clone(cur) : null }); });
    return n;
  }
};
/** Which Events tab an event opens in (Independent games in Independent › Games). */
H.evTab = k => ((App.M.eventByKey[k] || {}).independent ? 'i-games' : 'events');

Object.assign(Act, {
  /** A Fix (or a Choose whose answer is the button itself): one change, one Undo. */
  fixDo(el) {
    const list = FIX.pick(el); if (!list.length) { UI.render(); return; }
    const fx = list[0].fx, ans = el.dataset.answer === 'active' ? { active: true } : fx.code === 'schoolDay' ? { events: list.map(i => i.fx.event) } : {};
    const pairs = fx.code === 'schoolDay' ? [[fx, ans]] : list.map(i => [i.fx, ans]);
    const label = list.length > 1 ? (FIX.GROUP[fx.code] || fx.code) + ': fixed ' + list.length : (fx.what || fx.label || 'Fix');
    if (FIX.commit(label, pairs)) { UI.closePop(); UI.toast((list.length > 1 ? plural(list.length, 'problem') + ' fixed' : 'Fixed') + '. Save to keep it.', '', 6000, { label: 'Undo' }); }
  },
  /** Date confirmed: one, or a list you read first (decision 1006). */
  async fixConfirm(el) {
    const list = FIX.pick(el), M = App.M; if (!list.length) return;
    const evs = list.map(i => M.eventByKey[i.fx.event]).filter((e, n, a) => e && a.indexOf(e) === n);
    if (evs.length > 1 && !await UI.confirm('Confirm ' + evs.length + ' dates?', evs.map(e => e.name + ', ' + C.fmtDate(e.date)).join('; ') + '. Each date becomes final (it shows as confirmed everywhere, and field trip forms can go out).', 'Confirm all ' + evs.length)) return;
    if (FIX.commit(evs.length > 1 ? 'Confirm ' + evs.length + ' dates' : 'Date confirmed: ' + evs[0].name, [[list[0].fx, { events: evs.map(e => e.key) }]])) { UI.closePop(); UI.toast('Confirmed. Save to keep it.', '', 6000, { label: 'Undo' }); }
  },
  /** Cancel an event from a problem (JV/away, a duplicate): the same question as the details' Cancelled box. */
  fixCancel(el) { UI.closePop(); return Act.evCheck({ dataset: { k: 'Cancelled', event: el.dataset.event }, checked: true }); },
  /** It’s fine on a Data check warning (decision 1007), or Show again. */
  fixFine(el) {
    const M = App.M, k = C.CHECKS_FINE_PREFIX + M.year, on = !el.dataset.off;
    const v = C.checksFineValue(M.settings, M.year, el.dataset.fine, on);
    Act._settingDflt(k, v, v === '', on ? 'It’s fine' : 'Show again');
    if (on) UI.toast('Hidden. Settings › Crews › Data check lists it under Hidden.', '', 6000, { label: 'Undo' });
  },
  async fixForms() {
    if (!await UI.confirm('Add new shifts to the forms?', 'Students see the new and changed questions on the availability form the next time they open it. Answers already given stay.', 'Add new shifts')) return;
    return Act.buildForms();
  },
  async fixNotNeeded(el) {
    if (!await UI.confirm('Mark it Not needed?', 'If the form was sent, withdraw it with the district first. Not needed only stops the app from asking; it tells nobody.', 'I withdrew it: Not needed')) return;
    Act.ftStatus({ dataset: { key: el.dataset.key }, value: 'Not needed' });
  },
  /** Pick a type for every event using a type that isn't in Event Types. */
  fixType(el) {
    const list = FIX.pick(el), M = App.M; if (!list.length) return; const fx = list[0].fx;
    App.tmp.fixQ = { src: el.dataset.src, id: el.dataset.id || '', group: el.dataset.group || '' };
    const n = M.events.filter(e => !e.old && e.type === fx.type).length;
    UI.modal('<div class="modal-h"><div class="modal-t">Event type "' + esc(fx.type) + '"</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">' + plural(n, 'event') + (n === 1 ? ' uses' : ' use') + ' it, and it isn’t in Settings › Crews › Event types. Pick the type ' + (n === 1 ? 'it' : 'they') + ' should be.</p>' +
      '<label class="field">Type<select class="sel" id="fixTypePick">' + Object.keys(M.types).sort().map(t => opt(t, t, '')).join('') + '</select></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixTypeGo">Change ' + plural(n, 'event') + '</button></div>');
  },
  fixTypeGo() {
    const q = App.tmp.fixQ || {}, list = FIX.pick({ dataset: q }), t = ($('#fixTypePick') || {}).value; UI.closeModal();
    if (!list.length || !t) return;
    if (FIX.commit('Event type ' + list[0].fx.type + ' → ' + t, [[list[0].fx, { type: t }]])) UI.toast('Changed. Save to keep it.', '', 6000, { label: 'Undo' });
  },
  /** A broadcast with no channel: this event, or every event of its school (the school's channel). */
  fixChannel(el) {
    const list = FIX.pick(el); if (!list.length) return; const fx = list[0].fx, chans = FIX.channels();
    App.tmp.fixQ = { src: el.dataset.src, id: el.dataset.id || '', group: el.dataset.group || '' };
    UI.modal('<div class="modal-h"><div class="modal-t">Broadcast channel</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">Channel<select class="sel" id="fixChPick">' + chans.map(c => opt(c, c, '')).join('') + '</select></label>' +
      (fx.school ? '<div class="stack" style="gap:8px"><label class="check"><input type="radio" name="fixChScope" value="school" checked>Every ' + esc(fx.school) + ' event with no channel of its own <span class="muted">(Settings › Crews › BoxCast)</span></label>' +
        '<label class="check"><input type="radio" name="fixChScope" value="event">Only ' + (list.length > 1 ? 'these ' + list.length + ' events' : 'this event') + '</label></div>' : '') +
      (chans.length ? '' : '<p class="note warn">No channels yet: add them in Settings › Crews › BoxCast.</p>') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixChannelGo"' + (chans.length ? '' : ' disabled') + '>Set channel</button></div>');
  },
  fixChannelGo() {
    const q = App.tmp.fixQ || {}, list = FIX.pick({ dataset: q }), c = ($('#fixChPick') || {}).value, r = document.querySelector('input[name="fixChScope"]:checked');
    UI.closeModal(); if (!list.length || !c) return;
    const scope = r ? r.value : 'event';
    if (FIX.commit('Broadcast channel: ' + c, [[list[0].fx, { channel: c, scope, events: list.map(i => i.fx.event) }]])) UI.toast('Channel set. Save to keep it.', '', 6000, { label: 'Undo' });
  },
  /** Students with no school or legal first name (Files › Field trips): one list for all of them. */
  fixPeople(el) {
    const M = App.M, keys = []; FIX.pick(el).forEach(i => (i.fx.students || []).forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); }));
    if (!keys.length) return;
    const schools = (M.db.Lists || []).map(l => l.Schools).filter(Boolean);
    UI.modal('<div class="modal-h"><div class="modal-t">School and legal first name</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' +
      '<p class="muted" style="margin-top:0">For the district form. Schedules and posts keep the name each student goes by. Leave a box empty to skip it.</p><div class="stack" style="gap:8px">' +
      keys.map(k => { const st = M.studentByKey[k]; if (!st) return ''; return '<div class="row legal-row" data-fixp="' + esc(k) + '"><span class="legal-who"><b>' + esc(st.name) + '</b> <span class="muted">' + esc(st.last) + '</span></span>' +
        (st.school ? '' : '<select class="sel sm" data-fixp-school aria-label="' + esc(st.name + ' school') + '">' + opt('', 'School…', '') + schools.map(s => opt(s, s, '')).join('') + '</select>') +
        (st.firstName ? '' : '<input class="inp sm" data-fixp-first placeholder="Legal first name" aria-label="' + esc(st.name + ' legal first name') + '"><button class="btn xs ghost" data-act="fixPeopleSame" data-student="' + esc(k) + '">Same as ' + esc(st.name) + '</button>') + '</div>'; }).join('') +
      '</div></div><div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixPeopleSave">Save</button></div>');
  },
  fixPeopleSame(el) { const r = document.querySelector('[data-fixp="' + cssv(el.dataset.student) + '"] [data-fixp-first]'); if (r) { r.value = H.stu(el.dataset.student).name; r.focus(); } },
  fixPeopleSave() {
    const ans = {};
    document.querySelectorAll('[data-fixp]').forEach(r => { const s = r.querySelector('[data-fixp-school]'), f = r.querySelector('[data-fixp-first]'); ans[r.dataset.fixp] = { School: s ? s.value : '', 'First Name': f ? f.value.trim() : '' }; });
    UI.closeModal();
    if (FIX.commit('School and legal first names', [[{ code: 'ftPeople' }, ans]])) UI.toast('Done. Not saved yet: Save to Sheet keeps them.', '', 6000, { label: 'Undo' });
  },
  /** Edit venue… (decision 1003): from a venue problem, or beside an event's Venue box (data-venue, data-event). */
  fixVenue(el) {
    const M = App.M, d = el.dataset;
    let name = d.venue, mode;
    if (!name && (d.id || d.group)) { const it = FIX.pick(el)[0]; if (!it) return; name = it.fx.venue; }
    const row = (M.db.Venues || []).find(v => C.norm(v.Venue) === C.norm(name || ''));
    mode = row ? 'edit' : 'new';
    App.tmp.fixVenue = { name: name || '', event: d.event || '', mode };
    const schools = (M.db.Lists || []).map(l => l.Schools).filter(Boolean), r = row || { Venue: name || '', 'Form Name': name || '', City: 'Wylie', State: 'TX' };
    const used = M.events.filter(e => !e.old && name && C.norm(e.venue) === C.norm(name)).length;
    const guess = row || !name ? [] : C.venueGuesses(M, name, 3), all = (M.db.Venues || []).map(v => v.Venue).filter(Boolean).sort((a, b) => a.localeCompare(b));
    const box = (label, k, w, extra) => '<label class="field">' + label + '<input class="inp" data-fv="' + esc(k) + '" value="' + esc(r[k] || '') + '"' + (w ? ' style="max-width:' + w + 'px"' : '') + (extra || '') + '></label>';
    const fields = '<div class="stack" data-fv-fields>' + (row ? '' : box('Venue name (as on events)', 'Venue', 0, ' autofocus')) + box('Name on the district form', 'Form Name') +
      '<label class="field">Home school <span class="hint">At a school: an On campus request, no address needed</span><select class="sel" data-fv="Home School">' + opt('', 'None (a Day trip for everyone)', r['Home School']) + schools.map(s => opt(s, 'At ' + s, r['Home School'])).join('') + '</select></label>' +
      box('Street address', 'Street Address') + '<div class="row" style="gap:8px;flex-wrap:wrap">' + box('City', 'City', 180) + box('State', 'State', 70) + box('ZIP', 'ZIP', 110, ' inputmode="numeric"') + '</div></div>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + (row ? 'Edit venue: ' + esc(row.Venue) : name ? 'Venue "' + esc(name) + '"' : 'New venue') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      (row ? '<p class="muted" style="margin:0">' + plural(used, 'event') + (used === 1 ? ' uses' : ' use') + ' it. Changes here change it for every field trip form.</p>' + fields :
        (name ? '<p class="muted" style="margin:0">' + plural(used, 'event') + (used === 1 ? ' uses' : ' use') + ' "' + esc(name) + '", and it isn’t in your Venues list (Settings › General › Places › Venues).</p>' +
          '<label class="check"><input type="radio" name="fvMode" value="new" checked data-change="fixVenueMode">It’s a new venue</label>' : '') + fields +
        // 2.47.0 (R-67): "It’s one I already have" became a match that's remembered for later imports (Settings › Import Names).
        (name && all.length ? '<label class="check"><input type="radio" name="fvMode" value="pick" data-change="fixVenueMode" data-fid="fvModePick">Match it to a venue I already have</label>' +
          '<label class="field" data-fv-pickbox hidden>Venue<select class="sel" id="fvPick">' + guess.map(g => opt(g, g, guess[0])).join('') + (guess.length ? '<option disabled>──────────</option>' : '') + all.filter(v => guess.indexOf(v) < 0).map(v => opt(v, v, '')).join('') + '</select>' +
          '<span class="hint">' + (used > 1 ? 'All ' + used + ' events change' : 'The event changes') + ' to it.</span></label>' +
          '<label class="check" data-fv-pickbox hidden><input type="checkbox" id="fvRemember" checked>Remember it: later imports that say “' + esc(name) + '” match it by themselves</label>' : '')) +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixVenueSave">Save</button></div>', { wide: true });
  },
  fixVenueMode() {
    const pick = (document.querySelector('input[name="fvMode"]:checked') || {}).value === 'pick', f = $('[data-fv-fields]');
    if (f) f.hidden = pick; $$('[data-fv-pickbox]').forEach(p => { p.hidden = !pick; });
  },
  fixVenueSave() {
    const M = App.M, q = App.tmp.fixVenue || {}, val = {}; document.querySelectorAll('[data-fv]').forEach(x => { val[x.dataset.fv] = x.value.trim(); });
    const pick = (document.querySelector('input[name="fvMode"]:checked') || {}).value === 'pick';
    if (!pick && val.ZIP && !/^\d{5}(-\d{4})?$/.test(val.ZIP)) { UI.toast('ZIP is 5 digits (or ZIP+4).', 'err'); return; }
    if (!pick && val.State && !/^[A-Za-z]{2}$/.test(val.State)) { UI.toast('Use the two-letter state, like TX.', 'err'); return; }
    let label, pairs;
    if (q.mode === 'edit') { label = 'Edit venue ' + q.name; pairs = [[{ code: 'venueEdit', venue: q.name }, val]]; }
    else if (pick) { const p = ($('#fvPick') || {}).value, rem = $('#fvRemember'); if (!p) return; label = 'Venue "' + q.name + '" is ' + p; pairs = [[{ code: 'venue', venue: q.name }, { pick: p, remember: rem ? rem.checked : true }]]; }
    else {
      const name = C.cleanText(val.Venue || q.name).replace(/\s+/g, ' ');
      if (!name) { UI.toast('Type the venue name.', 'err'); return; }
      if (!q.name && (M.db.Venues || []).some(v => C.norm(v.Venue) === C.norm(name))) { UI.toast('That venue is already listed.', 'err'); return; }
      // From an event's Venue box (New venue…): the event gets it too, in the same Undo step (bug-check).
      label = 'Add venue ' + name; pairs = [[{ code: 'venue', venue: q.name || name, setEvent: q.name ? '' : q.event }, { add: Object.assign({}, val, { Venue: name }) }]];
    }
    UI.closeModal();
    const n = FIX.commit(label, pairs);
    if (n) UI.toast('Done. Not saved yet: Save to Sheet keeps it.', '', 6000, { label: 'Undo' });
  },
  /** Fix all (decision 999): a check screen in three parts, then one Undo. */
  fixAll(el) {
    const src = el.dataset.src || 'all', plan = C.fixAllPlan(FIX.items(src).filter(i => i.level !== 'hidden'));
    App.tmp.fixAll = { src, plan };
    const fixes = plan.fixes.map((it, i) => '<label class="check fa-row"><input type="checkbox" data-fa-fix="' + esc(i) + '" checked><span><b>' + esc(it.fx.what || it.text) + '</b>' + (it.fx.what ? '' : '') + '</span></label>').join('');
    const answers = plan.answers.map((a, i) => '<div class="fa-row stack" style="gap:4px"><b>' + esc(a.text) + (a.items.length > 1 ? ' (' + a.items.length + ')' : '') + '</b>' +
      '<div class="muted" style="font-size:13px">' + esc(a.items.slice(0, 4).map(x => x.text).join(' · ') + (a.items.length > 4 ? ' …' : '')) + '</div>' + FIX.answerBox(a, i) + '</div>').join('');
    const you = plan.you.map(y => '<div class="fa-row row" style="gap:8px"><span class="tag ' + (y.items.some(x => x.level === 'error') ? 'bad' : 'warn') + '">' + y.items.length + '</span><span style="flex:1 1 220px">' + esc(y.items[0].text) + (y.items.length > 1 ? ' <span class="muted">and ' + (y.items.length - 1) + ' more like it</span>' : '') + '</span></div>').join('');
    UI.modal('<div class="modal-h"><div class="modal-t">Fix all</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack fa">' +
      '<p class="muted" style="margin:0">Nothing here changes what students, the district or BoxCast already have, sends an email, deletes your data, or decides a fact only you know. It all lands as unsaved changes: one Undo takes it all back.</p>' +
      '<div class="lbl">Fixes (' + plan.fixes.length + ')</div>' + (fixes || '<div class="muted">None.</div>') +
      '<div class="lbl">Needs an answer (' + plan.answers.length + ')</div>' + (answers ? '<p class="muted" style="margin:0;font-size:13px">Leave one as it is to skip it.</p>' + answers : '<div class="muted">None.</div>') +
      '<div class="lbl">Needs you (' + plan.you.reduce((n, y) => n + y.items.length, 0) + ')</div>' + (you ? '<p class="muted" style="margin:0;font-size:13px">Only you can fix these. Each has its own button on the problem.</p>' + you : '<div class="muted">None.</div>') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixAllGo" data-fid="fixAllGo">Fix</button></div>', { wide: true });
  },
  fixAllGo() {
    const st = App.tmp.fixAll; if (!st) return;
    const pairs = [];
    st.plan.fixes.forEach((it, i) => { const c = document.querySelector('[data-fa-fix="' + cssv(i) + '"]'); if (!c || c.checked) pairs.push([it.fx, {}]); });
    st.plan.answers.forEach((a, i) => { const s = document.querySelector('[data-fa="' + cssv(i) + '"]'), ans = FIX.answerOf(a, s ? s.value : ''); if (!ans) return;
      if (a.code === 'venue' || a.code === 'type' || a.code === 'schoolDay' || (a.code === 'channel')) pairs.push([a.fx, ans]); });
    UI.closeModal(); App.tmp.fixAll = null;
    if (!pairs.length) { UI.toast('Nothing picked, so nothing changed.'); return; }
    const n = FIX.commit('Fix all: ' + plural(pairs.length, 'fix', 'fixes'), pairs, 'Fix all');
    if (!n) return;
    // 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 22): on Data check, Next shows only what's left, the items that need a choice.
    if (st.src !== 'all') { UI.toast('Fix all: ' + plural(n, 'change') + '. Save to keep them.', '', 8000, { label: 'Undo' }); return; }
    const left = FIX.items('all').filter(i => i.level !== 'hidden').length;  // what Data check counts plus field trips and BoxCast (Fix all covers them all)
    // 5-second test (0 of 4 with the full list still behind the message): Data check shows only what's left at once; Next goes to its first row.
    if (left && App.ui.tab === 'setup' && App.ui.setupView === 'health') { App.tmp.dcLeft = true; App.tmp.dcLeftSig = ''; UI.render(); UI.chainHere('dcLeft'); }
    UI.toast('Fix all: ' + plural(n, 'change') + ', not saved yet. ' + (left ? plural(left, 'problem') + ' still need your choice.' : 'Data check passed.'), '', 9000,
      [{ label: 'Undo' }].concat(left ? [{ label: 'Next: the first of the ' + left + ' left', run: () => { App.tmp.dcLeft = true; App.tmp.dcLeftSig = ''; UI.goTo({ tab: 'setup', ui: { setupView: 'health' } }); UI.chainHere('dcLeft');
        setTimeout(() => {  // after the page settles (a redraw right after the press would take the cursor away)
          const first = () => $$('#main [data-problem-group], #main [data-problem]').filter(r => r.offsetParent !== null)[0], row = first(); if (!row) return;
          UI.flash(row.dataset.problemGroup ? '[data-problem-group="' + cssv(row.dataset.problemGroup) + '"]' : '[data-problem="' + cssv(row.dataset.problem) + '"]', false);  // it may redraw: find the row again
          const r2 = first(), b = r2 && [...r2.querySelectorAll(':scope > .conf-act button')].filter(x => !x.disabled && x.offsetParent !== null)[0]; if (b) b.focus();  // its own buttons, not a closed Each one's
        }, 0); } }] : []));
  },
  dcAll() { App.tmp.dcLeft = false; UI.render(); }
});
EDIT_ACTS.add('fixDo'); EDIT_ACTS.add('fixConfirm'); EDIT_ACTS.add('fixCancel'); EDIT_ACTS.add('fixFine'); EDIT_ACTS.add('fixForms'); EDIT_ACTS.add('fixNotNeeded'); EDIT_ACTS.add('fixType'); EDIT_ACTS.add('fixTypeGo');
EDIT_ACTS.add('fixChannel'); EDIT_ACTS.add('fixChannelGo'); EDIT_ACTS.add('fixPeople'); EDIT_ACTS.add('fixPeopleSave'); EDIT_ACTS.add('fixVenue'); EDIT_ACTS.add('fixVenueSave'); EDIT_ACTS.add('fixAll'); EDIT_ACTS.add('fixAllGo');

/* ---------------- 2.34.0 (decision 996, your note on 986): a new PCF folder goes in the PiRaiders folder */
HR.pcfTools = function () {
  if (App.readOnly()) return '';
  const link = String((Store.get('Settings', 'Hiring PCF Folder') || {}).Value || ''), id = C.driveFolderId(link), all = App.tmp.pcf = App.tmp.pcf || {}, c = id ? all[id] : null;
  if (id && all[id] === undefined) { all[id] = null; Api.pcfFolder({ id: link }).then(r => { all[id] = r || {}; UI.render(true); }).catch(() => { all[id] = {}; }); }
  let out = '<button class="btn xs" data-act="hPcfMake" data-fid="hs-pcfmake" title="A new folder for this spring’s PCFs, in this school year’s folder inside PiRaiders">' + icon('drive', 'ico-sm') + 'Make a PCF folder</button>';
  if (c && c.hasMain && !c.inside) out += '<button class="btn xs ghost" data-act="hPcfMove" data-fid="hs-pcfmove">Move it into ' + esc(c.main || 'PiRaiders') + '</button><span class="muted" style="font-size:13px">' + (c.anywhere ? 'It’s in PiRaiders, but not in its school year’s folder' + (c.year ? ' (' + esc(c.year) + ')' : '') + '.' : 'It’s outside your PiRaiders folder.') + '</span>';
  else if (c && c.inside) out += '<span class="muted" style="font-size:13px" data-pcf-inside>In ' + esc(c.main || 'PiRaiders') + '.</span>';
  else if (c && c.missing) out += '<span class="warn-t" style="font-size:13px">' + esc(c.message || 'That folder can’t be opened.') + '</span>';
  return '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap" data-pcf-tools>' + out + '</div>';
};
Object.assign(Act, {
  async hPcfMake() {
    try {
      App.busy = true; UI.renderMast();
      const r = await Api.pcfFolder({ make: true });
      (App.tmp.pcf = App.tmp.pcf || {})[r.id] = { id: r.id, inside: true, hasMain: true, main: r.where };
      Act._setting('Hiring PCF Folder', r.url, 'PCF folder: ' + r.name);
      UI.toast('Made ' + r.name + ' in ' + r.where + '. Save to keep the link.', '', 8000);
    } catch (e) { UI.toast('Couldn’t make the folder: ' + e.message, 'err', 8000); }
    finally { App.busy = false; UI.render(true); }
  },
  async hPcfMove() {
    const link = String((Store.get('Settings', 'Hiring PCF Folder') || {}).Value || ''), id = C.driveFolderId(link); if (!id) return;
    if (Store.pending.has('Settings\u0001Hiring PCF Folder')) { UI.toast('Save first: Move takes the PCF folder saved in the Sheet.', 'err'); return; }
    const c = (App.tmp.pcf || {})[id] || {};
    if (!await UI.confirm('Move ' + (c.name || 'your PCF folder') + ' into ' + (c.main || 'PiRaiders') + '?', 'Its link, its files and who it’s shared with stay the same. A folder someone else owns or shares stays where it is.', 'Move it')) return;
    try { const r = await Api.pcfFolder({ move: true }); (App.tmp.pcf = App.tmp.pcf || {})[id] = r; UI.render(true); UI.toast(r.inside ? 'Moved into ' + (r.main || 'PiRaiders') + '. Its link stays the same.' : (r.why || 'It stayed where it is.'), r.inside ? '' : 'err', 8000); }
    catch (e) { UI.toast('Couldn’t move it: ' + e.message, 'err', 8000); }
  }
});
EDIT_ACTS.add('hPcfMake'); EDIT_ACTS.add('hPcfMove');

/* bug-check: "Each one" stays open after a button inside it redraws the page. */
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.fixg) { App.tmp.fixOpen = App.tmp.fixOpen || {}; App.tmp.fixOpen[d.dataset.fixg] = d.open; } }, true);

/* ---------------- 2.35.0 (R-37 part 2): Hiring, Hours, Independent, the To-do, the import screen */
Object.assign(Act, {
  /** Give 3 more school days on an overdue fix (decision 1011). Nothing is emailed. */
  hFixMore(el) {
    const H = App.HM, keys = el.dataset.keys ? el.dataset.keys.split(',') : [el.dataset.key];  // bug-check: the ones shown (the search and filters apply)
    const due = C.addSchoolDays(H.today, 3, H.off), live = keys.filter(k => H.byKey[k] && H.byKey[k].fixOverdue);
    if (!live.length) return;
    if (Store.commit(live.length > 1 ? 'Give ' + live.length + ' applicants 3 more school days' : 'Give ' + HR.who(live[0]).name + ' 3 more school days', tx => live.forEach(k => tx.patch('Applicants', k, { 'Fix Due': due }))))
      UI.toast('New fix date: ' + C.fmtDate(due) + '. Nothing was emailed. Save to keep it.', '', 7000, { label: 'Undo' });
  },
  /** Hours: Looks right for every open student check in a week, or in one student's season (decision 1012). */
  hrsSettleMany(el) {
    const D = HRS.data(), d = el.dataset, map = Object.assign({}, HRS.settledMap());
    const list = D.checks.filter(c => c.kind === 'student' && !c.settled && (d.week ? c.week === d.week : c.student === d.student));
    if (!list.length) return;
    list.forEach(c => { map[c.id] = c.print; });
    Act._setting(HRS.settleKey(), JSON.stringify(map), 'Looks right: ' + plural(list.length, 'check'));
    UI.toast(plural(list.length, 'check') + ' settled. Bring one back with Show settled.', '', 6000, { label: 'Undo' });
  },
  /** Hours: move when the crew is done to the crew's typical time (2.52.0, his note, decision 1524: the work end, never the event's end).
   * Asks first when students saw it, like any time change. */
  async hrsMoveEnd(el) {
    const M = App.M, s = M.shiftByKey[el.dataset.shift] || ((M.eventByKey[el.dataset.event] || {}).shifts || []).find(x => !x.cancelled); if (!s) return;
    const r = C.crewTimeFields(M, s.key, 'end', el.dataset.end); if (r.error) { UI.toast(r.error, 'err'); return; }
    const ok = await EvEdit.apply({ shift: s.key, fields: r.fields }, { label: 'Hours: ' + s.label + ' crew done at ' + C.fmtTime(el.dataset.end), quiet: true });
    if (ok) UI.toast(s.label + ': the crew is done at ' + C.fmtTime(el.dataset.end) + ' (the event still ends at ' + C.fmtTime(s.event.end) + '). Save to keep it.', '', 6000, { label: 'Undo' });
  },
  /** Independent: confirm every substitute waiting, after reading the list (decision 1006). */
  async indConfirmAll() {
    const M = App.M, subs = C.subsToConfirm(M); if (!subs.length) return;
    if (subs.length > 1 && !await UI.confirm('Confirm ' + subs.length + ' substitutes?', subs.map(s => { const old = M.signupByKey[s.replaces] || {}, ev = M.eventByKey[s.event]; return s.name + ' for ' + (old.name || '—') + (ev ? ' (' + ev.name + ', ' + C.fmtDate(ev.date) + ')' : ''); }).join('; ') + '.', 'Confirm all ' + subs.length)) return;
    if (Store.commit('Confirm ' + plural(subs.length, 'substitute'), tx => subs.forEach(s => tx.patch('Signups', s.key, { Confirmed: true }))))
      UI.toast('Confirmed. Save to keep it.', '', 6000, { label: 'Undo' });
  },
  /** A name on the sign-up sheet that isn't one of your students: "This is …" (remembered for the next time it's typed). */
  fixWho(el) {
    const M = App.M, su = M.signupByKey[el.dataset.key]; if (!su) { UI.toast('That sign-up isn’t there any more.'); return; }
    const ev = M.eventByKey[su.event], list = M.students.filter(s => s.active).sort((a, b) => a.name.localeCompare(b.name));
    App.tmp.fixWho = su.key;
    // bug-check: nothing picked for you unless exactly one student has that first name
    const w1 = String(su.name || '').trim().split(/\s+/)[0].toLowerCase(), same = w1 ? list.filter(s => s.name.split(/\s+/)[0].toLowerCase() === w1) : [], guess = same.length === 1 ? same[0].key : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Who is “' + esc(su.name) + '”?</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Typed on the sign-up sheet for ' + esc(ev ? ev.name + ', ' + C.fmtDate(ev.date) : 'a game') + '. Pick the student: the game counts for them, and the app remembers the name for next time. The sheet itself doesn’t change.</p>' +
      '<label class="field">Student<select class="sel" id="fixWhoPick"><option value="">Pick a student…</option>' + list.map(s => opt(s.key, s.name + (s.school ? ' · ' + s.school : ''), guess)).join('') + '</select></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fixWhoSave">This is them</button></div>');
  },
  fixWhoSave() {
    const k = App.tmp.fixWho, st = ($('#fixWhoPick') || {}).value; if (!st) { UI.toast('Pick a student first.'); return; } UI.closeModal(); if (!k) return;
    if (FIX.commit('Sign-up name: ' + (App.M.signupByKey[k] || {}).name + ' is ' + H.stu(st).name, [[{ code: 'signupWho', signup: k }, { student: st }]])) UI.toast('Done. Not saved yet: Save to Sheet keeps it.', '', 6000, { label: 'Undo' });
  },
  /** The Crew form's Fix from its To-do item: the same question as Setup › Google Forms and Drive. */
  todoCrewFix(el) { return Act.fhCheckFix(el); }
});
EDIT_ACTS.add('hFixMore'); EDIT_ACTS.add('hrsSettleMany'); EDIT_ACTS.add('hrsMoveEnd'); EDIT_ACTS.add('indConfirmAll'); EDIT_ACTS.add('fixWho'); EDIT_ACTS.add('fixWhoSave'); EDIT_ACTS.add('todoCrewFix');
