/* 2.51.0 (R-71): See the questions shows one kit page of each kind and names the others.
 * Independent › Games › Pick games (2.14.0 as Events › Independent; 2.16.0: in the Independent workspace): pick the games students film on their own.
 * Every independent game you import is kept (the Grid shows them all); only the games you offer go on the sign-up
 * sheet and on the Calendar (decisions 391, 392). Suggest picks ticks each sport's quota (Independent › Setup
 * › Games to cover), spread over the season, never at a crew event's time, the crosstown game always.
 * Sign-ups come from the sign-up sheet (Update the sign-up sheet, and every hour); a substitute waits for you to confirm. */
'use strict';

Views.evind = {
  render() {
    const M = App.M, u = App.ui, ro = App.readOnly(), sro = ro || App.viewYear !== App.boot.activeYear, plan = C.pickPlan(M), today = M.now.slice(0, 10), all = u.indAll;
    const S = M.settings, sheetId = String(S[C.signupKey(M.year)] || ''), upd = String(S[C.signupReadKey(M.year)] || '');
    const suggest = [].concat(...plan.map(p => p.suggest)), EQ = C.equipStatus(M), show = u.indShow || '', who = M.signups.some(x => x.student === u.indWho) ? u.indWho : '';  // a student with no sign-ups this year: the filter is off
    // 2.15.0 (decision 369): this week, problems only, or one student.
    const mon = C.addDays(today, -((C.weekday(today) + 6) % 7)), sun = C.addDays(mon, 6);
    const keep = e => (show !== 'week' || (e.date >= mon && e.date <= sun)) && (show !== 'problems' || (EQ.byEvent[e.key] && EQ.byEvent[e.key].flags.length)) && (!who || (e.signup && e.signup.student === who));
    if (!plan.length) return Views.events.head() + IND.noSport();
    // 2.95.1 (R-118 step 6 release 4b, 2413): one line says what to do here; a greyed Suggest picks no longer shows (the line says
    // why); with nothing to suggest, Update the sign-up sheet is the filled button, and New game is outlined (head's quiet).
    const met = plan.every(p => p.groups.every(g => g.offered >= g.target));
    const lead = '<p class="pick-lead" data-pick-lead style="margin:0 0 12px">' + (suggest.length ? '<b>' + plural(suggest.length, 'game') + ' to suggest.</b> Press Suggest picks, or tick Offer yourself; then Update the sign-up sheet.' :
      '<b>' + (met ? 'Every sport has its games offered.' : 'Nothing more to suggest.') + '</b> Tick Offer on a game to add it, then press Update the sign-up sheet.') + '</p>';
    const tools = lead + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
      (ro || !suggest.length ? '' : '<button class="btn sm primary" data-act="indSuggest">' + icon('check', 'ico-sm') + 'Suggest picks (' + suggest.length + ')</button>') +
      (sheetId ? (sro ? '' : '<button class="btn sm' + (suggest.length ? '' : ' primary') + '" data-act="indSheet" data-v="update"' + BUSY.attr(App.tmp.indBusy) + '>' + icon('refresh', 'ico-sm') + (App.tmp.indBusy ? 'Updating…' : 'Update the sign-up sheet') + '</button>') +
        // 2.95.0 (fresh-eyes check, IN-1; 2397): Tell the filmers… stays on the screen while games on the sheet haven't been told (it was only the message's Next)
        (!sro && !App.readOnly() && C.newGames(M).games.length ? '<button class="btn sm" data-act="newGamesOpen" data-tell-filmers>' + icon('mail', 'ico-sm') + 'Tell the filmers… (' + plural(C.newGames(M).games.length, 'new game') + ')</button>'  /* B-10 (IN-8): "15 new games" (not yet in a message), so it doesn't read against Sign-ups' "27 games offered" */ : '') +
        Views.evind.openLink(sheetId, 'btn sm ghost')
        : sro ? '' : '<button class="btn sm' + (suggest.length ? ' ghost' : ' primary') + '" data-act="go" data-tab="i-setup" data-ui-i-setup="sheet" data-to="[data-fid=&quot;suMake&quot;]">Make the sign-up sheet (Settings › Independent › Sign-up sheet)</button>') +
      '<span class="row" style="gap:8px;margin-left:auto;flex-wrap:wrap"><select class="sel sm" style="width:auto" data-change="indShow" data-fid="indShow" aria-label="Which games">' + [['', 'All games'], ['week', 'This week'], ['problems', 'Problems only']].map(([v, l]) => opt(v, l, show)).join('') + '</select>' +
      '<select class="sel sm" style="width:auto" data-change="indWho" data-fid="indWho" aria-label="Student">' + opt('', 'Every student', who) + M.students.filter(st => M.signups.some(x => x.student === st.key)).map(st => opt(st.key, st.name, who)).join('') + '</select>' +
      '<label class="check"><input type="checkbox" data-change="indAll"' + (all ? ' checked' : '') + '>Show games already played</label></span></div>' +
      '<p class="muted" style="margin:0 0 12px;font-size:13px">Every game you import is kept here and in the Grid. Only the games you <b>offer</b> go on the sign-up sheet, the List and the Calendar. ' + (upd ? 'Sign-ups last read ' + esc(C.fmtDate(upd.slice(0, 10))) + ' ' + esc(C.fmtTime(upd.slice(11, 16))) + '.' : '') + '</p>';  // B-10 (IN-4): no second "3 flags in Today › Needs you" count under the Needs you strip's own (it counted only the equipment form's)
    const fold = (k, label) => { const shut = Views.evind.folded(k); return '<button class="icon-btn sm ind-fold" data-act="indFold" data-k="' + esc(k) + '" data-fid="ind-fold-' + esc(k) + '" aria-expanded="' + !shut + '" aria-label="' + esc((shut ? 'Open ' : 'Fold ') + label) + '">' + (shut ? '▸' : '▾') + '</button>'; };
    const drawn = {};
    const sport = p => {
      const games = M.events.filter(e => e.type === p.type && (all || show === 'problems' || show === 'week' || !C.isDate(e.date) || e.date >= today) && keep(e)).sort((a, b) => (a.startDT || a.date).localeCompare(b.startDT || b.date));
      if (!games.length && (show || who || (!all && M.events.some(e => e.type === p.type)))) return '';
      const tk = 't:' + p.type, shut = Views.evind.folded(tk); drawn[tk] = true;
      const per = p.rule.coverPer === 'Total' ? 'in all' : 'at each school';
      const cover = '<label class="row" style="gap:4px;align-items:center;font-size:13px" data-pick-cover>Games to cover' + (sro ? ' ' + p.rule.cover :
        ' <input class="inp sm" type="number" min="0" step="1" style="width:60px" value="' + esc(p.rule.cover) + '" data-change="typeField" data-key="' + esc(p.type) + '" data-k="Games To Cover" data-fid="pickCover-' + esc(p.type) + '" aria-label="' + esc(p.type + ': games to cover ' + per) + '" title="' + esc('How many games Suggest picks offers ' + per + '. The same as Settings › Independent › Sports.') + '">') + '</label>';
      const fewer = !shut && !sro && App.tmp.indFewer && App.tmp.indFewer.type === p.type ? C.pickFewer(M, App.tmp.indFewer.event) : null;
      const rows = shut ? '' : games.map(e => IND.gameRow(e, EQ, { offer: '<td><input type="checkbox" data-change="indOffer" data-event="' + esc(e.key) + '"' + (e.offered ? ' checked' : '') + (ro ? ' disabled' : '') + ' aria-label="Offer ' + esc(e.name) + ' for sign-up"></td>' })).join('');  // 2.16.0: the same row as Overview
      return '<section class="panel" data-ind-sport="' + esc(p.type) + '"' + (shut ? ' data-ind-shut' : '') + '><div class="panel-h">' + fold(tk, p.type) + '<span class="lbl">' + esc(p.type) + '</span><span class="muted" style="font-size:13px" data-pick-quota>' + esc(C.pickQuota(p)) + ' ·</span>' + cover + (shut ? '<span class="muted" style="font-size:13px" data-ind-count>' + esc(plural(games.length, 'game')) + '</span>' : '') + '<span class="grow"></span>' +
        (ro || !p.suggest.length ? '' : '<button class="btn xs" data-act="indSuggest" data-type="' + esc(p.type) + '">Suggest ' + plural(p.suggest.length, 'pick') + '</button>') + '</div>' +
        (fewer ? '<div class="note row" data-pick-fewer style="gap:8px 12px;flex-wrap:wrap;align-items:center;margin:0 16px 8px"><span>' + esc(fewer.text) + '</span><button class="btn sm" data-act="indFewer" data-type="' + esc(p.type) + '" data-n="' + esc(fewer.n) + '">' + esc(fewer.btn) + '</button></div>' : '') +
        (shut ? '' : '<div class="panel-b" data-ind-body="' + esc(tk) + '"><div class="scroll-x"><table class="tbl ind-tbl"><thead><tr><th>Offer</th><th>Date</th><th>School</th><th>Opponent</th><th>Time</th><th title="Planned hours: the sport’s Work before the start to its Work after the end. Compare with Skyward.">Planned</th><th>Venue</th><th>Signed up</th><th title="Signed up → Camera out → Offloaded → Returned → Completion Report">Steps</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="10" class="empty">' + (all ? 'No games yet.' : 'No games coming up.') + '</td></tr>') + '</tbody></table></div></div>') + '</section>';
    };
    const sports = C.pickFamilies(plan).map(f => {
      const parts = f.types.map(sport).filter(Boolean);
      if (parts.length < 2) return parts.join('');
      const fk = 'f:' + f.key, shut = Views.evind.folded(fk); drawn[fk] = true;
      return '<section class="ind-fam" data-ind-fam="' + esc(f.name) + '"' + (shut ? ' data-ind-shut' : '') + '><div class="ind-fam-h">' + fold(fk, f.name) + '<span class="ind-fam-t">' + esc(f.name) + '</span> <span class="muted">' + esc(f.types.map(p => p.type).join(' · ')) + '</span></div>' +
        (shut ? '' : '<div class="ind-fam-b" data-ind-body="' + esc(fk) + '">' + parts.join('') + '</div>') + '</section>';
    }).join('');
    App.tmp.indFoldKeys = Object.keys(drawn);
    const none = sports ? '' : '<section class="panel" data-ind-none><div class="panel-b"><div class="empty" style="padding:16px">No game matches these filters.<button class="btn sm" data-act="indShowAll">Show all games</button></div></div></section>';
    const anyOpen = App.tmp.indFoldKeys.some(k => !Views.evind.folded(k));
    const foldAll = App.tmp.indFoldKeys.length > 1 ? '<div class="row" style="margin:0 0 8px"><button class="btn sm" data-act="indFoldAll" data-fid="ind-fold-all" data-open="' + (anyOpen ? '' : '1') + '">' + (anyOpen ? 'Fold all' : 'Open all') + '</button></div>' : '';
    return Views.events.head('', '', !ro) + tools + (sports ? foldAll + sports : none);  // 2.95.1 (2413): New game outlined here. 2.16.0: Needs you and substitutes are in Overview, the history in Sign-ups
  }
};

/** The five steps (decision 369): green done, grey not yet, red a problem, faint before the equipment form. */
Views.evind.steps = g => {
  if (!g) return '';
  return '<span class="eq-steps">' + C.EQUIP_STEPS.map(([k, l]) => { const s = g.steps[k] || { state: 'todo', text: '' }; return '<i class="eq-' + s.state + '" title="' + esc(l + (s.text ? ': ' + s.text : '')) + '" aria-label="' + esc(l + ': ' + ({ done: 'done', bad: 'problem', todo: 'not yet', na: 'not tracked' }[s.state] || '')) + '">' + esc(l.charAt(0)) + '</i>'; }).join('') + '</span>';
};
Views.evind.folded = k => !!(App.ui.indFold || {})[k];
/** Open the sign-up sheet: the Google Sheet, or in the preview what it would hold. */
Views.evind.openLink = (id, cls) => /^demo-/.test(id) ? '<button class="' + cls + '" data-act="indPeek">Open the sign-up sheet</button>'
  : '<a class="' + cls + '" href="' + esc(App.tmp.indUrl || 'https://docs.google.com/spreadsheets/d/' + id) + '" target="_blank" rel="noopener">Open the sign-up sheet</a>';

Object.assign(Act, {
  /** R-45 part 1b (3733): the … beside New game on Independent › Games: Import games… (not on the Grid: its tool row has it) and, on List, Show the next game. */
  indHeadMore(el) {
    const v = App.ui.evView || 'ind', ro = App.readOnly();
    UI.pop(el, (v !== 'grid' && !ro ? '<button data-act="indMoreGo" data-v="import" data-fid="indImport">' + icon('drive', 'ico-sm') + 'Import games…</button>' : '') +
      (v === 'list' ? '<button data-act="indMoreGo" data-v="next" data-fid="indNext">' + icon('clock', 'ico-sm') + 'Show the next game</button>' : ''));
  },
  indMoreGo(el) { const v = el.dataset.v; UI.closePop(); if (v === 'import') Act.gImport(); else Act.jumpNow(); },
  /** The preview's sign-up sheet: the rows the Google Sheet would show students. */
  indPeek() {
    const IND_PEEK_LEAVE = (M, k) => { const ev = M.eventByKey[k]; if (!ev || !C.indSchoolDay(M, ev)) return ''; const su = ev.signup; return su && su.leaving ? esc(su.leaving) : '<span class="muted">Pick one</span>'; };
    const M = App.M, L = C.signupSheetLayout(M, C.signupSheetRows(M, e => e.footage ? 'folder' : ''), []), cols = C.SIGNUP_HEADERS.slice(0, 12).concat([C.SIGNUP_HEADERS[13]]);  // bug-check: Leaving class? (column N) too
    const cell = (v, i) => '<td' + (i === 9 ? ' style="background:var(--accent-softer);white-space:nowrap"' : i === 7 ? ' style="min-width:240px;font-size:13px"' : ' style="white-space:nowrap"') + '>' + (i === 8 && v ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">Schedule</a>' : i === 11 && v ? '<span class="muted">Folder</span>' : esc(i === 0 && C.isDate(v) ? C.fmtDate(v, { weekday: false }) : v)) + '</td>';
    let html = '', open = false;
    L.forEach(r => {
      if (r.kind === 'title') html += '<p style="margin:0 0 8px"><b>' + esc(r.values[0]) + '</b></p>';
      if (r.kind === 'sport') { if (open) html += '</tbody></table></div>'; open = false; html += '<h3 class="lbl" style="margin:16px 0 4px">' + esc(r.values[0]) + ' <span class="muted" style="text-transform:none;letter-spacing:0">' + esc(r.values[1]) + '</span></h3>'; }
      if (r.kind === 'head') { html += '<div class="scroll-x"><table class="tbl ind-tbl"><thead><tr>' + cols.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>'; open = true; }
      if (r.kind === 'game') html += '<tr class="' + (r.cancelled ? 'cancel' : '') + '">' + r.values.slice(0, 12).map(cell).join('') + '<td style="white-space:nowrap">' + IND_PEEK_LEAVE(M, r.key) + '</td></tr>';
    });
    if (open) html += '</tbody></table></div>';
    UI.modal('<div class="modal-h"><div class="modal-t">PiRaiders Independent Filming ' + esc(M.year) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' +
      '<p class="muted" style="margin:0 0 8px">Preview: what the Google Sheet shows students, one table per sport. They change only <b>Sign up</b>, from a dropdown of the students who can sign up, and on a school-day game they answer Leaving class?.</p>' +
      (L.some(r => r.kind === 'game') ? html : '<div class="empty">No games offered yet.</div>') + '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  indFold(el) {
    const k = el.dataset.k, shut = Views.evind.folded(k), body = () => $$('[data-ind-body]').filter(b => b.dataset.indBody === k);
    const set = () => { const f = Object.assign({}, App.ui.indFold || {}); if (shut) delete f[k]; else f[k] = true; App.ui.indFold = f; App.persistUI(); UI.render(); const b = $$('[data-act="indFold"]').find(x => x.dataset.k === k); if (b) b.focus({ preventScroll: true }); };
    if (shut) { set(); MFOLD.in(body()); } else MFOLD.out(body(), set);
  },
  indFoldAll(el) {
    const open = !!el.dataset.open, keys = App.tmp.indFoldKeys || [], bodies = () => $$('[data-ind-body]');
    const set = () => { const f = Object.assign({}, App.ui.indFold || {}); keys.forEach(k => { if (open) delete f[k]; else f[k] = true; }); App.ui.indFold = f; App.persistUI(); UI.render(); const b = $('[data-fid="ind-fold-all"]'); if (b) b.focus({ preventScroll: true }); };
    if (open) { set(); MFOLD.in(bodies()); } else MFOLD.out(bodies(), set);
  },
  indShow(el) { App.ui.indShow = el.value; App.persistUI(); UI.render(); },
  indWho(el) { App.ui.indWho = el.value; App.persistUI(); UI.render(); },
  /** Independent › Setup › Make the equipment form / Read the answers now (2.15.0). */
  async eqForm(el) {
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    App.tmp.eqBusy = true; UI.render();
    try {
      const res = await Api.equipmentForm({ action: el.dataset.v === 'make' ? 'make' : 'sync' });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      UI.toast(res.message || 'Done.', '', 9000);
    } catch (e) { UI.toast(e.message || String(e), 'err', 9000); }
    finally { App.tmp.eqBusy = false; UI.render(); }
  },
  /** The equipment form's questions, page by page (the same list the app builds the form from). */
  eqPeek() {
    // 2.51.0 (R-71): a page per kit: one example page of each kind is shown (the first kit with items), the others named.
    const all = C.equipFormSpec(App.M), kitsOn = C.equipList(App.M, 'Equipment Kits'), ex = kitsOn.find(k => C.invKitItems(App.M, k).length) || kitsOn[0];
    const spec = all.filter(q => !q.kit || q.kit === ex);
    let html = '', n = 0;
    spec.forEach(q => {
      if (q.page && q.kit) { html += (n ? '</ol>' : '') + '<h3 class="lbl" style="margin:16px 0 4px">' + esc(q.page) + '</h3><p class="muted" style="margin:0 0 8px;font-size:13px">' + esc(q.help || '') + (q.goTo === 'SUBMIT' ? ' Then the form ends.' : ' Then the offload.') + ' <b>Each kit has a page like this with its own items</b> (' + esc(kitsOn.join(', ')) + ').</p><ol style="margin:0;padding-left:16px">'; n = 1; return; }
      if (q.page) { html += (n ? '</ol>' : '') + '<h3 class="lbl" style="margin:16px 0 4px">' + esc(q.page) + '</h3><p class="muted" style="margin:0 0 8px;font-size:13px">' + esc(q.help || '') + (q.goTo === 'SUBMIT' ? ' Then the form ends.' : '') + '</p><ol style="margin:0;padding-left:16px">'; n++; return; }
      if (!n) { html += '<ol style="margin:0;padding-left:16px">'; n++; }
      const kind = { choice: 'pick one', list: 'pick from a list', checkbox: 'tick all that apply', para: 'text', text: 'text', time: 'a time' }[q.type];
      html += '<li style="margin:4px 0"><b>' + esc(q.title) + '</b> <span class="muted">(' + kind + (q.required ? '' : ', optional') + ')</span>' + (q.choices && q.choices.length <= 8 ? '<div class="muted" style="font-size:13px">' + esc(q.choices.join(' · ')) + '</div>' : q.choices ? '<div class="muted" style="font-size:13px">' + plural(q.choices.length, 'choice') + ', like ' + esc(q.choices.slice(0, 2).join(' · ')) + '</div>' : '') + '</li>';
    });
    html += '</ol>';
    UI.modal('<div class="modal-h"><div class="modal-t">Equipment form: the questions</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' +
      '<p class="muted" style="margin:0 0 8px">Students sign in with their school account; the form keeps that email. The first answer opens the right part.</p>' + html + '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  indAll(el) { App.ui.indAll = el.checked; App.persistUI(); UI.render(); },
  indShowAll() { Object.assign(App.ui, { indShow: '', indWho: '', indAll: true }); App.persistUI(); UI.render(); },
  indOpen(el) { const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; UI.setMode(ev.independent ? 'ind' : 'sched'); Object.assign(App.ui, { tab: ev.independent ? 'i-games' : 'events', evView: 'list', eventKey: ev.key, eventScope: 'season' }, el.dataset.evtab ? { evTab: el.dataset.evtab } : {}); App.persistUI(); UI.render(); window.scrollTo(0, 0); },  // B-10 (IN-5): a sign-up or equipment problem's Open game lands on the game's Sign-up tab
  indOffer(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    App.tmp.indFewer = el.checked ? null : { type: ev.type, event: ev.key, tab: App.ui.tab };
    if (!el.checked && ev.signup && !ev.cancelled) UI.toast(C.signupShown(App.M, ev.signup) + ' signed up for this game: it stays on the sheet, struck through, until the name is cleared.', '', 7000);
    Store.commit((el.checked ? 'Offer ' : 'Stop offering ') + ev.name, tx => tx.patch('Events', ev.key, { Offered: el.checked }));
  },
  indFewer(el) {
    const t = el.dataset.type, n = Math.max(0, Math.round(Number(el.dataset.n)) || 0); if (!App.M.types[t]) return;
    App.tmp.indFewer = null;
    Store.commit('Games to cover for ' + t + ': ' + n, tx => tx.patch('Event Types', t, { 'Games To Cover': n }));
  },
  /** Suggest picks (decision 392): each sport's quota, spread over the season; you can untick any of them. */
  indSuggest(el) {
    const plan = C.pickPlan(App.M).filter(p => !el.dataset.type || p.type === el.dataset.type), keys = [].concat(...plan.map(p => p.suggest));
    if (!keys.length) return;
    Store.commit('Suggest ' + plural(keys.length, 'pick'), tx => keys.forEach(k => tx.patch('Events', k, { Offered: true })));
    UI.toast(plural(keys.length, 'game') + ' offered. Untick any you don’t want, then Save and Update the sign-up sheet.', '', 7000, { label: 'Undo' });
  },
  indConfirm(el) {
    const M = App.M, su = M.signupByKey[el.dataset.key]; if (!su) return;
    const n = Store.commit('Confirm the substitute ' + C.signupShown(App.M, su), tx => tx.patch('Signups', su.key, { Confirmed: true }));
    // 2.83.1 (Fix now #13, IH-8): say what happened and who was told (nobody: the app sends nothing here).
    const ev = M.eventByKey[su.event], old = M.signupByKey[su.replaces];
    if (n) UI.toast(C.signupShown(App.M, su) + ' now has ' + (ev ? ev.name + ', ' + C.fmtDate(ev.date) : 'the game') + (old && old.name ? '; ' + C.signupShown(App.M, old) + ' is off it' : '') + '. Nobody was emailed. Save to keep it.', '', 8000, { label: 'Undo' });
  },
  /** 2.41.0 (R-59): Fill from the old data…: read the sheet, show the check screen, fill what stays ticked. Saves first. */
  async indFillOld() {
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    const opener = UI.focusSig(document.querySelector('[data-fid="indFillOld"]'));  // QA: Esc or Cancel puts the cursor back on the button
    App.tmp.indFillBusy = 'read'; UI.render();
    let res;
    try { res = await Api.signupBackfill({}); }
    catch (e) { UI.toast(e.message || String(e), 'err', 9000); return; }
    finally { App.tmp.indFillBusy = false; UI.render(); }
    const items = (res && res.items) || [], n = (res && res.counts) || {};
    App.tmp.fillOld = { items: items, ticks: Object.fromEntries(items.filter(it => it.tick).map(it => [it.signup, true])) };
    const head = { fill: 'Will be filled', there: 'Already on the sheet', other: 'Left alone: someone else has it', skip: 'Not filled' };
    const row = it => '<tr data-fill-row="' + esc(it.signup) + '"><td>' + (it.state === 'fill' ? '<input type="checkbox" data-change="indFillTick" data-key="' + esc(it.signup) + '" aria-label="' + esc('Fill ' + it.show + ' on ' + it.game) + '" checked>' : '') + '</td>' +
      '<td style="white-space:nowrap" data-fill-who><b>' + esc(it.show) + '</b></td><td>' + esc((C.isDate(it.date) ? C.fmtDate(it.date) + ' · ' : '') + it.game) + (it.played ? ' <span class="muted">(played)</span>' : '') + '<div class="muted" style="font-size:13px">' + esc(it.why) + '</div></td></tr>';
    const groups = ['fill', 'there', 'other', 'skip'].filter(k => items.some(it => it.state === k)).map(k => '<tr><th colspan="3" style="text-align:left;padding-top:8px">' + esc(head[k]) + ' (' + items.filter(it => it.state === k).length + ')</th></tr>' + items.filter(it => it.state === k).map(row).join('')).join('');
    UI.modal('<div class="modal-h"><div class="modal-t">Fill the sign-up sheet from the old data</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-fill-old-check>' +
      (items.length ? '<p style="margin:0">Each ticked name goes into its game’s <b>Sign up</b> cell, only if the cell is still blank when you press Fill (a name a student typed is never changed). Games already played are filled too, so the sheet shows the whole season. Only the name is written; Leaving class? stays blank.</p>' +
        '<div class="scroll-x"><table class="tbl" style="font-size:13px"><thead><tr><th></th><th>Old data</th><th>Game</th></tr></thead><tbody>' + groups + '</tbody></table></div>'
        : '<div class="empty" style="padding:12px">No games with sign-ups from the old data this school year.</div>') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button>' + (n.fill ? '<button class="btn primary" data-act="indFillGo" data-fid="indFillGo" autofocus>Fill ' + esc(plural(n.fill, 'name')) + '</button>' : '') + '</div>');
    if (opener) UI._opener = opener;
    const go = document.querySelector('[data-fid="indFillGo"]'); if (go) go.focus();  // QA: Enter fills, not closes
  },
  indFillTick(el) {
    const f = App.tmp.fillOld; if (!f) return;
    f.ticks[el.dataset.key] = el.checked;
    const k = Object.keys(f.ticks).filter(x => f.ticks[x]).length, b = document.querySelector('[data-fid="indFillGo"]');
    if (b) { b.textContent = k ? 'Fill ' + plural(k, 'name') : 'Nothing ticked'; b.disabled = !k; }
  },
  async indFillGo() {
    const f = App.tmp.fillOld; if (!f) return;
    const keys = Object.keys(f.ticks).filter(x => f.ticks[x]); if (!keys.length) return;
    UI.closeModal(); App.tmp.fillOld = null; App.tmp.indFillBusy = 'write'; UI.render();
    try {
      const res = await Api.signupBackfill({ apply: true, keys: keys });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      UI.toast(res.message || 'Filled.', '', 12000);
    } catch (e) { UI.toast(e.message || String(e), 'err', 9000); }
    finally { App.tmp.indFillBusy = false; UI.render(); }
  },
  /** Make or update the sign-up sheet (Independent › Setup, Independent › Overview). Saves first. */
  async indSheet(el) {
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    App.tmp.indBusy = true; UI.render();
    try {
      const res = await Api.signupSheet({ action: el.dataset.v === 'make' ? 'make' : 'update' });
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
      App.tmp.indUrl = res && res.url || App.tmp.indUrl;
      // 2.91.0 (R-118 slice 8, 2336; DESIGN.md › Job chains, 23): games on the sheet not in a message yet: Next: Tell the filmers… (the New games window; nothing sent)
      const told = el.dataset.v !== 'make' && !App.readOnly() && C.newGames(App.M).games.length;
      UI.toast(res.message || 'Sign-up sheet updated.', '', 9000, told ? { label: 'Next: Tell the filmers…', run: () => Act.newGamesOpen() } : null);
    } catch (e) { UI.toast(e.message || String(e), 'err', 9000); }
    finally { App.tmp.indBusy = false; UI.render(); }
  }
});

/* Q-035 (his Keep on all 8 marks, Dec 3, 2026): Independent › Games › Ask for filmers…. One window: every open game still to come
 * (Core.filmersGames, all ticked; untick any), every student cleared to film (Core.filmersList, all ticked; "also films Jan 8" when they
 * hold another game that day), the email (Core.filmersEmail, written for you; change anything), Email N filmers. The server finds the
 * addresses (school emails on Bcc, you in To); the page sends student keys and gets counts. Each send is one Messages row (Purpose
 * "Ask for filmers"), read back beside the button as "Asked 12 filmers · Dec 3" (Core.filmersSentText). No "It's covered" email, no reminder. */
const FILMERS = {
  btn() {
    if (App.readOnly()) return '';
    const t = C.filmersSentText(App.M);
    return (t ? '<span class="muted" data-filmers-sent style="font-size:13px">' + esc(t) + '</span>' : '') +
      '<button class="btn" data-act="filmersOpen" data-fid="indAskFilmers">' + icon('mail') + 'Ask for filmers…</button>';
  },
  async open() {
    const M = App.M;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return; }
    if (FILMERS.busy) { if (App.tmp.filmers && !UI.modalIs('filmers')) FILMERS.render(); UI.toast('The Ask for filmers email is still sending.', '', 4000); return; }  // bug-check: never a second send while one is out
    if (!String(M.settings[C.signupKey(M.year)] || '')) { UI.toast('Make the sign-up sheet first (Settings › Independent › Sign-up sheet): the email sends the filmers there.', 'err', 9000); return; }
    const games = C.filmersGames(M);
    if (!games.length) { UI.toast('Every game still to come has a filmer, so there’s nothing to ask about.', '', 6000); return; }
    const last = C.filmersSends(M)[0];
    if (last && !(await UI.confirm('Asked ' + plural(last.sent, 'filmer') + ' on ' + C.fmtDate(last.at, { weekday: false }) + '. Send again?', 'The last Ask for filmers email went to ' + plural(last.sent, 'filmer') + ' on ' + C.fmtDate(last.at) + '. A second one goes to the filmers you tick now.', 'Email again'))) return;
    const d = C.filmersEmail(M, games);
    App.tmp.filmers = { offG: {}, off: {}, subject: d.subject, text: d.text, edited: false, sending: false };
    FILMERS.render();
  },
  games() { const T = App.tmp.filmers; return C.filmersGames(App.M).filter(e => !(T && T.offG[e.key])); },
  list() { return C.filmersList(App.M, FILMERS.games()); },
  picked(c) { const T = App.tmp.filmers; return c.school && !T.off[c.key]; },
  gameLine(e) { const M = App.M; return esc(C.fmtDate(e.date) + ' · ' + C.fmtTime(e.start) + ' · ' + C.schoolShort(M, e.home) + ' ' + e.type + (e.away ? ' vs ' + e.away : '')) + (C.indSchoolDay(M, e) ? ' <span class="muted">· school day</span>' : ''); },
  render() {
    const T = App.tmp.filmers; if (!T) return;
    const M = App.M, all = C.filmersGames(M), games = FILMERS.games(), list = FILMERS.list(), n = list.filter(c => FILMERS.picked(c)).length;
    const why = !games.length ? 'Tick at least one game.' : !n ? 'Tick at least one filmer.' : !String(T.text).trim() ? 'Write the email first.' : '';
    const who = c => '<label class="check cv-opt"><input type="checkbox" data-change="fmPick" data-key="' + esc(c.key) + '"' + (FILMERS.picked(c) ? ' checked' : '') + (c.school ? '' : ' disabled') + '><span>' + esc(c.name) +
      (c.also.length || !c.school ? ' <span class="muted">— ' + esc([c.also.length ? 'also films ' + c.also.map(x => C.fmtDate(x, { weekday: false })).join(' and ') : '', c.school ? '' : 'no school email on file'].filter(Boolean).join(' · ')) + '</span>' : '') + '</span></label>';
    UI.modal('<div class="modal-h"><div class="modal-t">Ask for filmers</div><button class="icon-btn" data-act="fmClose" aria-label="Close"' + (T.sending ? ' disabled' : '') + '>' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-filmers>' +
      '<p class="note info" style="margin:0">One email from you: you in To and the filmers on Bcc, so nobody sees the others’ addresses. School emails only. They sign up on the sign-up sheet, as now.</p>' +
      '<fieldset class="cv-list" data-fm-games><legend class="lbl">Open games</legend><span class="hint" style="margin:-2px 0 2px">' + plural(all.length, 'game') + ' nobody has taken yet, soonest first. Untick any you don’t want in the email.</span>' +
        all.map(e => '<label class="check"><input type="checkbox" data-change="fmGame" data-event="' + esc(e.key) + '"' + (T.offG[e.key] ? '' : ' checked') + '><span>' + FILMERS.gameLine(e) + '</span></label>').join('') + '</fieldset>' +
      '<fieldset class="cv-list" data-fm-list><legend class="lbl">Send to</legend><span class="hint" style="margin:-2px 0 2px">Everyone cleared to film. Untick anyone.</span>' +
        (list.length ? list.map(who).join('') : '<p class="muted" style="margin:4px 0">Nobody is cleared to film yet (Independent › Filmers).</p>') + '</fieldset>' +
      '<label class="field">Subject<input class="inp" id="fmSubject" data-enter="osNoop" data-input="fmField" data-k="subject" maxlength="200" value="' + esc(T.subject) + '"></label>' +
      '<label class="field">Email <span class="hint">Written for you; change anything</span><textarea class="inp" id="fmText" rows="10" data-input="fmField" data-k="text">' + esc(T.text) + '</textarea></label>' +
      '<p class="muted" style="margin:0;font-size:13px">Never personal emails. Kept in your Sheet’s Messages tab.</p>' +
      '</div><div class="modal-f">' + (why ? '<span class="muted" id="fmWhy" style="margin-right:auto;font-size:13px" tabindex="0">' + esc(why) + '</span>' : '') +
      '<button class="btn" data-act="fmClose" data-fid="fm-cancel"' + (T.sending ? ' disabled' : '') + '>Cancel</button><button class="btn primary" data-act="fmSend" data-fid="fm-send"' + (why || T.sending ? ' disabled aria-describedby="fmWhy"' : '') + '>' + (T.sending ? 'Sending…' : 'Email ' + plural(n, 'filmer')) + '</button></div>', { wide: true, sticky: true, tag: 'filmers' });
  },
  /** The send, then one Messages row in one save. */
  async send() {
    const T = App.tmp.filmers; if (!T || T.sending) return;
    const sj = $('#fmSubject'), tx = $('#fmText'); if (sj) T.subject = sj.value; if (tx) T.text = tx.value;
    const M = App.M, games = FILMERS.games(), list = FILMERS.list().filter(c => FILMERS.picked(c));
    if (!games.length || !list.length || !String(T.text).trim() || FILMERS.busy) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return; }  // bug-check: the email would go out with no record
    T.sending = true; FILMERS.busy = true; FILMERS.render();
    let r;
    try { r = await Api.emailFilmers({ students: list.map(c => c.key), subject: T.subject, text: T.text }); }
    catch (e) { T.sending = false; FILMERS.busy = false; if (UI.modalIs('filmers')) FILMERS.render(); UI.toast('Couldn’t send: ' + (e && e.message || e), 'err', 9000); return; }
    finally { FILMERS.busy = false; }
    const sent = (r && r.sent) || (Api.demo ? list.length : 0), now = App.now(), had = Store.pending.size;
    Store.commit('Ask for filmers: ' + plural(games.length, 'game'), t => t.put('Messages', {
      'Message Key': H.newKey('Messages'), 'School Year': M.year, Month: '', Purpose: C.FILMERS_PURPOSE, Subject: T.subject, Intro: T.text, Closing: '', Action: 'Emailed',
      Recipients: plural(sent, 'filmer') + (sent < list.length ? ' (of ' + list.length + ' ticked; the rest have no school email on file)' : '') + ': ' + list.map(c => C.weeklyName(M.studentByKey[c.key]) || c.name).join(', ') + (Api.demo ? ' (preview: not sent)' : ''),
      'Sent At': now, Notes: C.filmersNote(games.map(e => e.key), sent), 'Updated At': now }), { noRender: true });
    if (!had && !App.readOnly()) App.save();
    App.tmp.filmers = null; if (UI.modalIs('filmers')) UI.closeModal(); UI.render();  // never close another window opened meanwhile
    UI.toast(Api.demo ? 'The preview doesn’t send email. In the app this goes to ' + plural(list.length, 'filmer') + ' (school emails, on Bcc) with you in To.' : (r && r.message) || 'Emailed ' + plural(sent, 'filmer') + '.', '', 9000);
  }
};

Object.assign(Act, {
  filmersOpen() { FILMERS.open(); },
  fmClose() { App.tmp.filmers = null; UI.closeModal(); },
  fmSend() { FILMERS.send(); },
  fmGame(el) {
    const T = App.tmp.filmers; if (!T) return; const k = el.dataset.event;
    if (el.checked) delete T.offG[k]; else T.offG[k] = 1;
    const g = FILMERS.games(); if (!T.edited && g.length) { const d = C.filmersEmail(App.M, g); T.subject = d.subject; T.text = d.text; }  // your words stay once you change them
    OPENSHIFT.keepFocus(() => FILMERS.render(), '[data-change="fmGame"][data-event="' + cssv(k) + '"]');
  },
  fmPick(el) {
    const T = App.tmp.filmers; if (!T) return; const k = el.dataset.key;
    if (el.checked) delete T.off[k]; else T.off[k] = 1;
    OPENSHIFT.keepFocus(() => FILMERS.render(), '[data-change="fmPick"][data-key="' + cssv(k) + '"]');
  },
  fmField(el) { const T = App.tmp.filmers; if (!T) return; T[el.dataset.k] = el.value; T.edited = true; }
});
