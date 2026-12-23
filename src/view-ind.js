/* 2.52.0 (1530): the Overview counts are the Crews cards; Needs you is a list of .chk boxes. */
/* 2.51.1 (his Nov 3 notes, 1514–1518): Equipment form › Camera kits and SD cards is a list editor beside each kit's Inventory tags (rename moves its items; Set up its items…); the staff and the usual checklist are list editors too.
 * 2.51.0 (R-71): Equipment form › What's in each kit says a kit with items in Inventory lists those instead.
 * 2.49.0 (R-69): Independent › Students: a tick and its date on one line, the agreement's tools on one small line (.ind-line, .ind-sub).
 * 2.40.0 (R-52): Independent › Setup › Coaches (CT.section('ind')).
 * 2.47.0 (R-68, 1377): Independent › Setup › Sign-up sheet › Drive between the schools (Core.IND_DRIVE_KEY).
 * The Independent workspace (2.16.0, decisions 495–504): games juniors and seniors film on their own, in their own place
 * next to the Scheduler and Hiring. Overview (Needs you, each game's five steps) · Games (Pick games, List, Grid, Calendar:
 * the Scheduler's Events screens, showing only these games) · Sign-ups · Equipment · Students · Setup.
 * 2.37.0 (R-47): Students has a tick per requirement (Act.indTick), the agreement's copy (Attach…, Link…, Open, Remove, Paper copy on file);
 *   Setup › Who can film lists the events marked as the independent filming training; no Drives column or driver warning.
 * 2.33.0 (R-40): Tell students about new games (Act.newGamesOpen): the message to copy for ParentSquare or email the students who can film.
 * 2.27.0 (R-21): Students › Skyward (all) (2.27.1 wording), Skyward's weeks crew and independent together.
 * Home keeps the Independent card and To-do items; Field trips keeps school-day games on its one list.
 * 2.20.0 (R-26): Overview has its own To-do and calendar (games, who holds them, kits due back).
 * 2.21.0 (R-28): Overview windows (Independent › Setup › Overview, 612); Sports › Game length (624); School-day games jumps (649).
 * 2.25.1: Substitutes to confirm come from Core.subsToConfirm (a sport set back to crew has none).
 * 2.25.0 (R-24): Setup's nav links to Setup › Backup and move.
 * 2.24.0 (R-29): Overview's sections and its four counts follow your layout (Arrange). */
'use strict';

const IND = {
  /** 2.22.0 (decision 643): a sample footage folder name with today's parts. */
  folderSample() {
    const M = App.M, ev = M.events.find(e => e.independent && e.offered && !e.cancelled && e.signup) || M.events.find(e => e.independent) || { date: M.now.slice(0, 10), home: '', type: 'Volleyball', away: 'Sachse', signup: { name: 'Ava R.' } };
    return C.footageFolderName(M, ev);
  },
  /** 2.22.0 (decision 642): an equipment page's instructions box. */
  eqText(id, label, hint) {
    const e = C.EQUIP_TEXTS[id], v = String(App.M.settings[e[0]] || '').replace(/\\n/g, '\n'), ro = App.readOnly() ? ' disabled' : '';
    return '<label class="field">' + label + ' <span class="hint">' + esc(hint) + ' Blank = the usual words (grey).</span><textarea class="inp" style="min-height:64px" data-change="eqText" data-k="' + esc(e[0]) + '" data-fid="eq-text-' + esc(id) + '" placeholder="' + esc(e[1]) + '"' + ro + '>' + esc(v) + '</textarea></label>';
  },
  ro() { return App.readOnly() || App.viewYear !== App.boot.activeYear; },
  anySport() { return Object.keys(App.M.types).some(t => App.M.types[t].independent); },
  noSport() { return '<section class="panel"><div class="panel-b"><div class="empty" style="padding:16px">No sport is filmed on its own yet. Add one in <button class="linkish" data-act="go" data-tab="i-setup" data-ui-i-setup="sports">Settings › Independent › Sports</button>, or bring the games in with Games › Grid › Import games….</div></div></section>'; },
  head(title, extra) { return '<div class="page-head"><h1 class="page-title">' + esc(title) + '</h1><span class="grow"></span>' + (extra || '') + '</div>'; },
  panel(title, sub, body, actions) { return Views.setup.panel(title, sub, body, actions); },
  /** R-45 part 1c (3739): the key to the Steps letters, each letter drawn as its dot beside its step (Report = the Completion Report). */
  stepsKey() {
    return '<span class="steps-key" data-steps-key>Steps: ' + C.EQUIP_STEPS.map(([k, l]) => '<span class="sk"><span class="eq-steps" aria-hidden="true"><i class="eq-todo">' + esc(l.charAt(0)) + '</i></span>' + esc(k === 'hours' ? 'Completion Report' : l) + '</span>').join(' ') + '</span>';
  },
  /** R-45 part 1b (3734): a Sign-ups section at the Section step (16 px bold), its count or note beside it, under the one Page title. */
  sec(title, sub, body, actions) { return '<section class="panel"><div class="panel-h"><h2 class="sec-t">' + title + '</h2>' + (sub ? '<span class="muted ds-2">' + sub + '</span>' : '') + '<span class="grow"></span>' + (actions || '') + '</div><div class="panel-b">' + body + '</div></section>'; },
  sheetId() { return String(App.M.settings[C.signupKey(App.M.year)] || ''); },
  /** R-156 part 2: the tidy's journal: the newest the server sent this session, else the Sheet's (Settings › Last Drop Tidy). */
  dropTidyJ() { const t = App.tmp.dropTidy; return t && t.year === App.M.year ? t : C.dropTidyRead(App.M.settings); },
  lastRead() { const upd = String(App.M.settings[C.signupReadKey(App.M.year)] || ''); return upd ? 'Sign-ups last read ' + C.fmtDate(upd.slice(0, 10)) + ' ' + C.fmtTime(upd.slice(11, 16)) + '.' : ''; },
  who(M, k, email) { const st = M.studentByKey[k]; return st ? st.name : email || 'Someone'; },
  /** One game's row: date, school, opponent, time, venue, who signed up, the five steps, notes. */
  gameRow(e, EQ, opts) {
    const M = App.M, today = M.now.slice(0, 10), su = e.signup, past = C.isDate(e.date) && e.date < today, sday = C.indSchoolDay(M, e), stu = su && M.studentByKey[su.student];
    const lv = su ? C.signupHolder(M, su).leaving : '';
    const notes = [e.cancelled ? tag('Cancelled', 'bad') : '', sday ? tag('School day', 'warn') + (su ? ' <span class="' + (C.leavingClass({ leaving: lv }) ? 'muted' : 'warn-t') + '" style="font-size:13px">Leaving class? ' + esc(lv || 'blank') + '</span>' : '') : '',
      C.isCrosstown(M, e) ? tag('Crosstown', 'outline') : '',
      C.crewClashOf(M, e) ? '<span class="muted">Same time as ' + esc(C.crewClashOf(M, e).name) + '</span>' : '', !C.isTime(e.start) ? '<span class="muted">Time to be confirmed</span>' : '',
      C.indMovedUntold(M, e) ? '<span class="bad-t">Moved after ' + esc(C.signupShown(M, su)) + ' signed up</span>' : ''].filter(Boolean).join(' ');
    const who = su ? '<b>' + esc(C.signupShown(M, su)) + '</b>' + (su.student ? '' : ' <span class="bad-t" title="Not one of your students">?</span>') + (su.replaces && !su.confirmed ? ' ' + tag('Substitute', 'warn') : '') : e.offered ? '<span class="muted">Open</span>' : '<span class="muted">Not offered</span>';
    return '<tr class="' + (past ? 'muted' : '') + (e.cancelled ? ' cancel' : '') + '">' + (opts && opts.offer ? opts.offer : '') +
      '<td class="tnum">' + esc(C.fmtDate(e.date)) + '</td>' + (opts && opts.sport ? '<td>' + esc(e.type) + '</td>' : '') + '<td>' + esc(C.schoolShort(M, e.home)) + '</td><td><button class="namebtn" data-act="indOpen" data-event="' + esc(e.key) + '"><b>' + esc(e.away || e.name) + '</b></button></td>' +
      '<td class="tnum">' + (C.isTime(e.start) ? esc(C.fmtTime(e.start)) : 'TBA') + '</td><td class="tnum">' + IND.planned(e) + '</td><td>' + esc(e.venue || '—') + '</td><td>' + who + IND.remindLine(e) + '</td><td>' + Views.evind.steps(EQ.byEvent[e.key]) + '</td><td style="font-size:13px">' + notes + '</td></tr>';
  },
  /** Q-103: "Reminder goes Oct 10" or "Reminder sent Oct 8" under who signed up (Core.indRemindLine). */
  remindLine(e) { const t = C.indRemindLine(App.M, e); return t ? '<div class="ind-remind" data-remind="' + esc(e.key) + '">' + esc(t) + '</div>' : ''; },
  /** 2.17.1 (decision 533): a game's planned hours, the estimate to compare with Skyward. */
  planned(e) { const p = C.indPlanned(App.M, e); return p ? '<span title="' + esc(C.fmtRange(p.start, p.end)) + '">' + C.fmtHours(p.hours) + '</span>' : '<span class="muted">—</span>'; },
  gameTable(games, EQ, empty, opts) {
    return '<div class="scroll-x"><table class="tbl ind-tbl"><thead><tr>' + (opts && opts.offer ? '<th>Offer</th>' : '') + '<th>Date</th>' + (opts && opts.sport ? '<th>Sport</th>' : '') + '<th>School</th><th>Opponent</th><th>Time</th><th title="Planned hours: the sport’s Work before the start to its Work after the end (Settings › Independent › Sports). Compare with Skyward.">Planned</th><th>Venue</th><th>Signed up</th><th title="Signed up → Camera out → Offloaded → Returned → Completion Report">Steps</th><th></th></tr></thead><tbody>' +
      (games.length ? games.map(e => IND.gameRow(e, EQ, opts && opts.offerFor ? { offer: opts.offerFor(e) } : opts)).join('') : '<tr><td colspan="' + (opts && opts.sport ? 11 : 10) + '" class="empty">' + empty + '</td></tr>') + '</tbody></table></div>';
  },
  /** 2.35.0 (R-37, decision 1004): Show me for a flag fixed in Independent › Students (cleared to film, a driver). */
  flagShow(f) {
    if (f.code !== 'notCleared') return '';  // 2.37.0 (decision 1064): no driver flag
    const st = f.student, stu = st && App.M.studentByKey[st]; if (!stu || !C.indEligible(App.M, stu)) return '';  // bug-check: the student who holds the game, and only one Independent › Filmers lists
    const to = '[data-ind-stu="' + cssv(st) + '"]';
    return '<button class="btn xs ghost" data-act="go" data-tab="i-students" data-to="' + esc(to) + '">Show me</button>';
  },
  flagPanel(EQ) {
    return EQ.flags.length ? '<section class="panel"><div class="panel-h"><span class="lbl">Needs you</span><span class="muted" style="font-size:13px">' + plural(EQ.flags.length, 'flag') + ' from sign-ups and the equipment form. Each clears itself when a later answer fixes it, or when you press It’s handled.</span></div><div class="panel-b chk-list">' +
      // 2.83.1 (Fix now #4, IH-1): Open game and It's handled on each flag, so the badge goes back to meaning "needs me".
      EQ.flags.map(f => '<div class="chk ' + (f.level === 'bad' ? 'bad' : 'warn') + '" data-ind-flag="' + esc(C.equipItem(f)) + '"><div class="chk-t">' + tag(f.level === 'bad' ? 'Problem' : 'Check', f.level === 'bad' ? 'bad' : 'warn') + (f.event ? '<button class="namebtn" data-act="indOpen" data-event="' + esc(f.event) + '">' + esc(f.text) + '</button>' : '<span>' + esc(f.text) + '</span>') + IND.flagShow(f) +
        (f.event ? '<button class="btn xs ghost" data-act="indOpen" data-event="' + esc(f.event) + '" data-evtab="crew">Open game</button>' : '') + (f.todo && !App.readOnly() ? '<button class="btn xs" data-act="indFlagHandled" data-item="' + esc(C.equipItem(f)) + '" title="You dealt with it: it leaves this list, the badge and Home’s To-do">It’s handled</button>' : '') + '</div></div>').join('') + '</div></section>'  // 2.52.0 (1530): one look for a check
      : '<section class="panel"><div class="panel-h"><span class="lbl">Needs you</span></div><div class="panel-b"><div class="empty" style="padding:8px">Nothing right now. Problems from sign-ups and the equipment form show here and on Home.</div></div></section>';
  },
  subPanel() {
    const M = App.M, ro = App.readOnly(), subs = C.subsToConfirm(M);
    return subs.length ? '<section class="panel"><div class="panel-h"><h2 class="sec-t">Substitutes to confirm</h2><span class="muted ds-2">The game stays with the first student until you confirm the substitute here.</span>' + (subs.length > 1 && !ro ? '<span class="grow"></span><button class="btn xs primary" data-act="indConfirmAll" data-fid="indConfirmAll">Confirm all ' + subs.length + '…</button>' : '') + '</div><div class="panel-b stack" style="gap:8px">' +  // 2.35.0 (R-37, 1006)
      subs.map(s => { const ev = M.eventByKey[s.event], old = M.signupByKey[s.replaces] || {}; return '<div class="row" style="gap:8px"><span><b>' + esc(C.signupShown(M, s)) + '</b> for ' + esc(old.key ? C.signupShown(M, old) : '—') + ': ' + esc(ev ? ev.name + ', ' + C.fmtDate(ev.date) : s.event) + '</span>' + (ro ? '' : '<button class="btn xs primary" data-act="indConfirm" data-key="' + esc(s.key) + '">Confirm</button>') + '</div>'; }).join('') + '</div></section>' : '';
  },
  /** 2.41.0 (R-59): Fill from the old data… (only while this year has sign-ups from the old data). 2.78.0 (R-98, 2024): drawn in Home › Settings › Backup and move › Old data (used once). */
  fillOld() {
    const M = App.M, id = IND.sheetId(); if (!id || !M.signups.some(s => C.signupFromOld(s))) return '';
    const last = C.signupFilled(M.settings, M.year), sro = IND.ro(), busy = App.tmp.indFillBusy;
    return '<div class="field" style="margin:0 0 12px" data-fill-old>Sign-ups from the old data' +
      '<span class="hint">This fall’s sign-ups from the sheet you used before the app came in with Import data, but never reached the sign-up sheet, so its first read took them off. This puts each name back in its game’s Sign up cell (blank cells only) and puts the sign-up back. You see the list first.' +
      (last ? ' Last filled ' + esc(C.fmtDate(last.at.slice(0, 10)) + ' ' + C.fmtTime(last.at.slice(11, 16))) + ' (' + esc(plural(last.count, 'name')) + ').' : '') + '</span>' +
      (sro ? '' : '<div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" data-act="indFillOld" data-fid="indFillOld" data-find="Fill from the old data" data-find-hint="Put each old sign-up’s name back in its game’s Sign up cell on the sign-up sheet"' + BUSY.attr(busy) + '>' + icon('refresh', 'ico-sm') + (busy === 'write' ? 'Filling the sheet…' : busy ? 'Reading the sheet…' : 'Fill from the old data…') + '</button></div>') + '</div>';
  },
  sheetButtons(cls) {
    const id = IND.sheetId(), sro = IND.ro(), busy = App.tmp.indBusy;
    return id ? (sro ? '' : '<button class="btn sm' + (cls || '') + '" data-act="indSheet" data-v="update"' + BUSY.attr(busy) + '>' + icon('refresh', 'ico-sm') + (busy ? 'Updating…' : 'Update the sign-up sheet') + '</button>') + Views.evind.openLink(id, 'btn sm ghost')
      : sro ? '' : '<button class="btn sm primary" data-act="indSheet" data-v="make" data-fid="suMake"' + BUSY.attr(busy) + '>' + icon('plus', 'ico-sm') + (busy ? 'Making it…' : 'Make the sign-up sheet') + '</button>';
  }
};

/* ---------------------------------------------------------------- 2.85.0 (R-118 slice 2, decisions 2186, 2237): Independent › Overview is gone.
 * Its flags, substitutes and To-do are Needs you rows (Today, and the strip on Games); its Coming up and Played lately tables are at the top
 * of Sign-ups (IND.gameLists); its calendar is Today's (Games and Kits due back). */
Object.assign(IND, {
  gameLists() {
    const M = App.M, today = M.now.slice(0, 10), EQ = C.equipStatus(M), games = M.events.filter(e => e.independent && e.offered), P = C.prefOptions(M.settings);  // 2.21.0 (decision 612): Settings › Independent › Sign-ups lists
    const ahead = games.filter(e => !e.cancelled && (!C.isDate(e.date) || e.date >= today)).sort((a, b) => (a.startDT || a.date).localeCompare(b.startDT || b.date));
    const soon = ahead.filter(e => !C.isDate(e.date) || e.date <= C.addDays(today, P.indAhead)), recent = P.indBack ? games.filter(e => C.isDate(e.date) && e.date < today && e.date >= C.addDays(today, -P.indBack)).sort((a, b) => b.date.localeCompare(a.date)) : [];
    // 2.85.0 (5-second test): the Steps dots spelled out once, under the title.
    return IND.sec('Coming up', 'offered games in the next ' + plural(P.indAhead, 'day') + ' · ' + IND.stepsKey(), IND.gameTable(soon, EQ, 'No offered games in the next ' + plural(P.indAhead, 'day') + '. Offer some in Games › Pick games.', { sport: true })) +
      (recent.length ? IND.sec('Played in the last ' + plural(P.indBack, 'day'), '', IND.gameTable(recent, EQ, '', { sport: true })) : '');
  }
});

/* ---------------------------------------------------------------- Games: the Events screens, this workspace's games only */
Views['i-games'] = {
  render() { return IND.anySport() || App.M.events.some(e => e.independent) ? Views.events.render() : Views.events.head() + IND.noSport(); },
  after() { if (Views.events.after) Views.events.after(); }
};

/* ---------------------------------------------------------------- Sign-ups */
Views['i-signups'] = {
  render() {
    const M = App.M, today = M.now.slice(0, 10), id = IND.sheetId(); if (!IND.anySport()) return IND.head('Sign-ups') + IND.noSport();
    const offered = M.events.filter(e => e.independent && e.offered && !e.cancelled).length;
    const sheet = IND.sec('Sign-up sheet', id ? plural(offered, 'game') + ' offered' : 'not made yet',
      '<p style="margin:0 0 12px">' + (id ? '<span class="muted">' + esc(IND.lastRead() || 'Sign-ups are read every hour.') + ' Every hour, and when you press Update, the app writes the games and reads the names.</span>' : 'A separate Google Sheet, “PiRaiders Independent Filming ' + esc(M.year) + '”, next to PiRaiders Updates. Make it once a year.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' + IND.sheetButtons() + '</div>' +
      '<div class="note" style="margin-top:12px">Students change only <b>Sign up</b> (a dropdown of the students who can sign up) and, on a school-day game, <b>Leaving class?</b>: “Yes, field trip me” puts them on Field trips; “No, off period” or blank leaves them off. A cancelled game stays on the sheet, struck through. A substitute waits for you below.</div>');
    const now = C.heldSignups(M), by = {};  // 2.49.1: who holds each game (a substitute shows once you confirm)
    now.forEach(s => { const ev = M.eventByKey[s.event]; if (!ev || ev.cancelled) return; (by[s.student || 'n:' + s.name] = by[s.student || 'n:' + s.name] || { name: s.name, key: s.student, games: [] }).games.push(ev); });
    const rows = Object.keys(by).map(k => by[k]).sort((a, b) => a.name.localeCompare(b.name)).map(x => {
      const up = x.games.filter(e => !C.isDate(e.date) || e.date >= today).sort((a, b) => (a.date || '').localeCompare(b.date || '')), done = x.games.length - up.length;
      return '<tr' + (x.key ? ' data-ind-stu="' + esc(x.key) + '"' : '') + '><td><b>' + esc(x.name) + '</b>' + (x.key ? '' : ' <span class="bad-t" title="Not one of your students">?</span>') + '</td><td class="tnum">' + x.games.length + '</td><td class="tnum">' + done + '</td><td style="font-size:13px">' +
        (up.length ? up.map(e => '<button class="namebtn" data-act="indOpen" data-event="' + esc(e.key) + '">' + esc(C.fmtDate(e.date) + ' ' + e.type + (e.away ? ' vs ' + e.away : '')) + '</button>').join(' · ') : '<span class="muted">None</span>') + '</td></tr>';
    }).join('');
    const who = IND.sec('Who signed up', plural(Object.keys(by).length, 'student'), rows ? '<div class="scroll-x" data-find-scope="ind-signups"><table class="tbl"><thead><tr><th>Student</th><th>Games</th><th>Played</th><th>Still to come</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty" style="padding:12px">Nobody has signed up yet.</div>');
    const hist = M.signups.filter(s => s.to || s.replaces || s.notes).sort((a, b) => (b.to || b.from).localeCompare(a.to || a.from));
    const histPanel = IND.sec('Sign-up changes', plural(hist.length, 'change'), hist.length ? '<div class="stack" style="gap:4px;font-size:13px" data-find-scope="ind-signups">' +
      hist.map(s => { const ev = M.eventByKey[s.event], old = s.replaces && M.signupByKey[s.replaces]; return '<div data-find-row="1">' + esc(C.fmtDate((s.to || s.from).slice(0, 10))) + ': ' + (s.to ? esc(s.name) + ' came off ' : old ? esc(s.name) + ' took over from ' + esc(old.name) + ': ' : s.notes ? esc(s.notes) + ': ' : esc(s.name) + ' signed up: ') + esc(ev ? ev.name : s.event) + '</div>'; }).join('') + '</div>' : '<div class="empty" style="padding:12px">No changes yet: a name taken off, a substitute or a corrected name shows here.</div>');
    return IND.head('Sign-ups', FIND.box('ind-signups', 'a student or game')) + IND.placePanel() + IND.subPanel() + IND.gameLists() + sheet + who + histPanel;  // R-155 part 2: To place first  // 2.59.0 (R-81); 2.85.0: Coming up and Played lately (were Overview's)
  }
};

/* ---------------------------------------------------------------- Equipment */
Views['i-equipment'] = {
  render() {
    const M = App.M, S = M.settings, url = String(S['Equipment Form URL: ' + M.year] || ''), since = String(S[C.equipSinceKey(M.year)] || ''), busy = App.tmp.eqBusy, ro = IND.ro(); if (!IND.anySport()) return IND.head('Equipment') + IND.noSport();
    const btns = (ro ? '' : url ? '<button class="btn sm" data-act="eqForm" data-v="sync"' + BUSY.attr(busy) + '>' + icon('refresh', 'ico-sm') + (busy ? 'Syncing…' : 'Sync answers now') + '</button>'
      : '<button class="btn sm primary" data-act="eqForm" data-v="make" data-fid="eqMake"' + BUSY.attr(busy) + '>' + icon('plus', 'ico-sm') + (busy ? 'Making it…' : 'Make the equipment form') + '</button>') +
      (url ? (/^demo-/.test(url) ? '<button class="btn sm ghost" data-act="eqPeek">Open the equipment form</button>' : '<a class="btn sm ghost" href="' + esc(url) + '" target="_blank" rel="noopener">Open the equipment form</a>') : '') + '<button class="btn sm ghost" data-act="eqPeek">Preview the questions…</button>';
    const out = C.equipKitsOut(M);
    const outRows = out.map(k => '<tr data-kit="' + esc(k.kit) + '"><td><b>' + esc(k.kit) + '</b></td><td>' + esc(IND.who(M, k.student, k.email)) + '</td><td class="tnum">' + esc(C.fmtDate(k.at.slice(0, 10))) + '</td><td style="font-size:13px">' + k.games.map(g => { const ev = M.eventByKey[g]; return ev ? '<button class="namebtn" data-act="indOpen" data-event="' + esc(g) + '">' + esc(C.fmtDate(ev.date) + ' ' + ev.type) + '</button>' : ''; }).filter(Boolean).join(' · ') + '</td><td class="tnum">' + (k.late ? '<span class="bad-t">' + esc(C.fmtDate(k.due)) + ' (late)</span>' : esc(C.fmtDate(k.due))) + '</td></tr>').join('');
    const kits = IND.panel('Kits out now', out.length ? plural(out.length, 'kit') : 'every kit is in', out.length ? '<div class="scroll-x" data-find-scope="ind-equip"><table class="tbl"><thead><tr><th>Kit</th><th>Who</th><th>Out since</th><th>For</th><th>Due back</th></tr></thead><tbody>' + outRows + '</tbody></table></div>' : '<div class="empty" style="padding:12px">No kit is checked out.</div>');
    const f = App.ui.eqWho || '', recs = (M.equipment || []).slice().reverse().filter(r => !f || r.student === f), shown = recs.slice(0, 80);
    const oldClock = shown.some(r => r.clockIn && r.clockOut);  // 2.17.1: the form doesn't ask any more
    const what = r => r.action === 'Checkout' ? 'Checkout' : r.action === 'Return' ? 'Return' : 'Offload';
    const ansRows = shown.map(r => {
      const probs = [r.missing.length ? 'Missing ' + r.missing.join(', ').toLowerCase() : '', r.outcome && r.outcome !== 'Fully offloaded' ? r.outcome : '', r.notes, r.report].filter(Boolean).join(' · ');
      return '<tr><td class="tnum" style="white-space:nowrap">' + esc(C.fmtDate(r.at.slice(0, 10)) + ' ' + C.fmtTime(r.at.slice(11, 16))) + '</td><td>' + esc(IND.who(M, r.student, r.email)) + '</td><td>' + esc(what(r)) + '</td><td>' + esc([r.kit, r.card && r.card !== r.kit ? 'card ' + r.card : ''].filter(Boolean).join(', ') || '—') + '</td>' +
        '<td style="font-size:13px">' + r.games.map(g => { const ev = M.eventByKey[g]; return ev ? esc(C.fmtDate(ev.date) + ' ' + ev.type) : ''; }).filter(Boolean).join(' · ') + '</td>' + (oldClock ? '<td style="font-size:13px">' + (r.clockIn && r.clockOut ? esc(C.fmtTime(r.clockIn) + '–' + C.fmtTime(r.clockOut)) : '') + '</td>' : '') + '<td style="font-size:13px" class="' + (probs ? 'warn-t' : '') + '">' + esc(probs) + '</td></tr>';
    }).join('');
    const people = M.students.filter(st => (M.equipment || []).some(r => r.student === st.key));
    const answers = IND.panel('Answers', plural((M.equipment || []).length, 'answer') + (since ? ' since ' + esc(C.fmtDate(since)) : ''),
      '<div class="row" style="gap:8px;margin-bottom:8px"><select class="sel sm" style="width:auto" data-change="eqWho" data-fid="eqWho" aria-label="Student">' + opt('', 'Every student', f) + people.map(st => opt(st.key, st.name, f)).join('') + '</select>' + (recs.length > shown.length ? '<span class="muted" style="font-size:13px">The newest ' + shown.length + ' of ' + recs.length + '.</span>' : '') + '</div>' +
      (ansRows ? '<div class="scroll-x" data-find-scope="ind-equip"><table class="tbl"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Kit</th><th>Games</th>' + (oldClock ? '<th title="Asked on the form before October 2026">Clocked</th>' : '') + '<th>Problems</th></tr></thead><tbody>' + ansRows + '</tbody></table></div>' : '<div class="empty" style="padding:12px">' + (url ? 'No answers yet. They’re read every hour.' : 'No equipment form yet: make it here or in Settings › Independent › Equipment form.') + '</div>'));
    // 2.95.0 (fresh-eyes check, IN-3, 2372; decision 2389): the equipment form's problems lead the screen, each with It's handled
    // (the first one filled: the screen's one main button); sign-up flags stay on Games. With none, the screen is a log you read.
    const probs = C.equipStatus(M).flags.filter(fl => fl.code !== 'notCleared');
    const lead = probs.length ? '<section class="panel" data-eq-problems><div class="panel-h"><span class="lbl">Needs you</span><span class="muted" style="font-size:13px">' + plural(probs.length, 'problem') + ' from the equipment form. Each clears itself when a later answer fixes it, or when you press It’s handled.</span></div><div class="panel-b chk-list">' +
      probs.map((fl, i) => '<div class="chk ' + (fl.level === 'bad' ? 'bad' : 'warn') + '"><div class="chk-t">' + tag(fl.level === 'bad' ? 'Problem' : 'Check', fl.level === 'bad' ? 'bad' : 'warn') + '<span>' + esc(fl.text) + '</span>' +
        (fl.event ? '<button class="btn xs ghost" data-act="indOpen" data-event="' + esc(fl.event) + '" data-evtab="crew">Open game</button>' : '') + (fl.todo && !ro ? '<button class="btn xs' + (i === 0 ? ' primary' : '') + '" data-act="indFlagHandled" data-item="' + esc(C.equipItem(fl)) + '" title="You dealt with it: it leaves this list, the badge and Today’s Needs you">It’s handled</button>' : '') + '</div></div>').join('') + '</div></section>' : '';
    return IND.head('Equipment', '<div class="row" style="gap:8px;flex-wrap:wrap">' + btns + '</div>' + FIND.box('ind-equip', 'a kit, student or game')) + lead + kits + answers;  // 2.59.0 (R-81)
  }
};

/* ---------------------------------------------------------------- Students (decision 501): the same roster, a view */
Views['i-students'] = {
  render() {
    const M = App.M, ro = App.readOnly(), list = M.students.filter(st => C.indEligible(M, st)).sort((a, b) => a.name.localeCompare(b.name)), today = M.now.slice(0, 10);
    const ok = list.filter(st => C.clearedToFilm(M, st).ok).length, CK = HRS.data().any ? C.clockedTotals(M, '') : null;  // 2.27.0 (R-21): Skyward's clocked hours, crew and independent together
    const need = C.indClearing(M.settings).dates, dis = ro ? ' disabled' : '';
    const date = (st, k, v, lab) => '<input class="inp sm" type="date" value="' + esc(v) + '" data-change="stuField" data-key="' + esc(st.key) + '" data-k="' + esc(k) + '" data-fid="su-' + esc(st.key) + '-' + esc(k.split(' ')[0].toLowerCase()) + '" aria-label="' + esc((lab || k) + ' date (optional): ' + st.name) + '"' + dis + '>';
    // 2.37.0 (R-47, decisions 1051–1062): a tick per requirement; its date beside it is optional.
    const WHY = { date: 'Ticked: the date is filled', copy: 'Ticked: a copy is on file', training: 'Ticked: marked at the training', yes: 'You ticked it', no: 'You unticked it', '': 'Not done yet' };
    const tick = (st, id) => {
      const d = C.indDone(M, st, id), lab = C.IND_CLEAR_DATES.find(x => x[0] === id)[1], col = C.IND_CLEAR_COLS[id][0];
      const why = d.how === 'training' ? 'Ticked: ' + C.fmtDate(d.training.date) + ' ' + d.training.name + ' (attended)' : WHY[d.how] || '';
      // 2.49.0 (his Nov 2 screenshot): the tick and its date on one line; what else the requirement has on one small line under it.
      // R-45 part 3b (3738): the date box shows once the step is ticked (a filled date ticks it, so a row with a date always shows it);
      // the agreement's copy tools sit behind its … on the same line.
      return '<div class="ind-req' + (need.indexOf(id) < 0 ? ' muted' : '') + '"><div class="ind-line"><label class="check" title="' + esc(why) + '"><input type="checkbox" data-change="indTick" data-key="' + esc(st.key) + '" data-d="' + esc(id) + '" data-fid="su-' + esc(st.key) + '-t-' + esc(id) + '"' + (d.done ? ' checked' : '') + dis + ' aria-label="' + esc(lab + ': ' + st.name) + '">Done</label>' +
        // ticked by the training with no date of its own: the training's date says it, where the date box would be (decision 3874)
        (d.how === 'training' && !d.date ? '<span class="muted ind-trained" data-ind-trained>' + esc(C.fmtDate(d.training.date)) + ', training</span>' : d.done || st[id] ? date(st, col, st[id], lab) : '') +
        (id === 'agreement' ? this.copy(st, d) : '') + '</div></div>';
    };
    // 2.95.1 (R-118 step 6 release 4b, 2417): students who still need a step come first, and one line says how many and what to do
    const waiting = list.filter(st => !C.clearedToFilm(M, st).ok), ordered = waiting.concat(list.filter(st => C.clearedToFilm(M, st).ok));
    const lead = !list.length ? '' : '<p class="ind-stu-lead" data-ind-stu-lead style="margin:0 0 12px">' + (waiting.length ? '<b>' + plural(waiting.length, 'student') + ' still ' + (waiting.length === 1 ? 'needs' : 'need') + ' a step</b> (listed first). Tick Done when they finish one; the date is optional.' : '<b>Everyone listed can sign up.</b> For a new filmer, tick Done on each step as they finish it.') + '</p>';
    const rows = ordered.map(st => { const c = C.clearedToFilm(M, st), mine = C.heldSignups(M).filter(s => s.student === st.key).map(s => M.eventByKey[s.event]).filter(e => e && !e.cancelled), up = mine.filter(e => !C.isDate(e.date) || e.date >= today).length, pl = C.indPlannedOf(M, st.key);
      // R-45 part 3b (3738): the name once, as the sign-up sheet shows it (the roster's full name on pointing, and Find still finds it);
      // Status says how many steps are left (one step is named), the list on pointing.
      const sn = C.signupName(st) || st.name, sub = [st.school, st.grade ? 'Grade ' + st.grade : ''].filter(Boolean).join(' · ');
      const needs = c.missing.length === 1 ? 'Needs ' + c.missing[0] : 'Needs ' + c.missing.length + ' steps';
      return '<tr data-ind-stu="' + esc(st.key) + '" data-find-text="' + esc([st.name, sn, sub, c.ok ? 'Can sign up' : needs + ' ' + c.missing.join(' ')].join(' ')) + '"><td class="ind-txt ind-name"><b' + (sn !== st.name ? ' title="' + esc(st.name + ' on the roster') + '"' : '') + '>' + esc(sn) + '</b><div class="muted" style="font-size:13px">' + esc(sub) + '</div></td>' +
        '<td>' + tick(st, 'agreement') + '</td><td>' + tick(st, 'clockTested') + '</td><td>' + tick(st, 'trained') + '</td>' +
        '<td class="ind-txt">' + (c.ok ? tag('Can sign up', 'ok') : '<span class="muted" style="font-size:13px" data-ind-needs title="' + esc('Still to do: ' + c.missing.join(', ')) + '">' + esc(needs) + '</span>') + '</td><td class="tnum ind-txt">' + (mine.length ? mine.length + (up ? ' <span class="muted">(' + up + ' to come)</span>' : '') : '<span class="muted">0</span>') + '</td>' +
        '<td class="tnum ind-txt" data-planned>' + (pl.played ? C.fmtHours(pl.hours) + ' <span class="muted">(' + plural(pl.played, 'game') + (pl.noTime ? ', ' + pl.noTime + ' with no time' : '') + ')</span>' : '<span class="muted">—</span>') + '</td>' + (CK ? '<td class="tnum ind-txt" data-clocked><button class="linkish" data-act="go" data-tab="k-weeks" data-ui-hrs-who="' + esc(st.key) + '">' + (CK[st.key] ? C.fmtHours(CK[st.key]) : '—') + '</button></td>' : '') + '</tr>'; }).join('');
    const notNeeded = C.IND_CLEAR_DATES.filter(d => need.indexOf(d[0]) < 0).map(d => d[1]);
    return IND.head('Filmers', '<button class="btn sm ghost" data-act="go" data-tab="hm-students" title="Name, email, school and status: People › Roster">Edit the roster</button>' + FIND.box('ind-students', 'a student')) +
      IND.panel('Who can sign up', ok + ' of ' + plural(list.length, 'student') + ' (grade ' + C.indClearing(M.settings).grade + ' and up)',
        lead + (list.length ? '<div class="scroll-x" data-find-scope="ind-students"><table class="tbl ind-stu"><thead><tr><th>Student</th><th>Agreement signed</th><th>Clock-in tested</th><th title="Ticks itself for everyone marked Present or Late on an event marked as the independent filming training">Training done</th><th>Status</th><th>Games</th><th title="Games already played: planned hours, to compare with Skyward">Planned hours</th>' + (CK ? '<th title="Skyward’s weeks this school year, crew and independent together (Hours › Weeks)">Skyward (all)</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty" style="padding:12px">No active juniors or seniors yet (People › Roster › Grad).</div>') +
        '<div class="note" style="margin-top:12px">A student is on the sign-up sheet’s dropdown, and can open the sheet, once every box that counts is ticked' + (notNeeded.length ? ' (' + esc(notNeeded.join(' and ')) + ' not needed: Settings › Independent › Who can film)' : '') + '. Dates are optional. A filled date ticks its box, so does an agreement copy, and so does being marked Present or Late on the independent filming training (Settings › Independent › Who can film). Untick a box to overrule it. Each name is the one on the sheet; point at it for the roster’s full name. A step’s date box shows once it is ticked. <b>Planned hours</b> are the games already played, from each sport’s times: an estimate to compare with Skyward, kept apart from crew hours.</div>');
  },
  /** 2.37.0 (R-47, decisions 1054–1059): the agreement's copy: Open / Remove, or Attach… / Link…, and Paper copy on file. */
  copy(st, d) {
    const ro = App.readOnly();
    // 2.49.0: one small line: Open · name · Remove (or Attach… · Link…), Paper copy, and "No copy on file" when it's ticked with none.
    // R-45 part 3b (3738): on the row only what the copy is (Open, Paper copy, or No copy on file once it's ticked); Attach…, Link…,
    // Remove and Paper copy sit behind the … (copyMenu). The file box stays in the row, so the file it picks lands after the menu closes.
    const said = st.agreeFile ? '<button class="linkish" data-act="indAgreeOpen" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-open" title="' + esc('Opens your copy in Google Drive: ' + (st.agreeFileName || 'Agreement')) + '">Open copy</button>'
      : st.agreePaper ? '<span class="muted" data-paper-on>Paper copy</span>' : d.done ? '<span class="muted" data-nocopy>No copy on file</span>' : '';
    return '<span class="ind-copy">' + said + (ro ? '' : '<input type="file" accept="application/pdf,.pdf,image/*,.heic,.heif" data-change="indAgreeFile" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-attach" hidden>' +
      '<button class="btn xs ghost icon-only" data-act="indCopyMenu" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-more" aria-haspopup="true" aria-label="' + esc('The agreement’s copy: ' + st.name) + '" title="Attach, link or mark a paper copy">…</button>') + '</span>';
  },
  /** R-45 part 3b (3738): the agreement copy's … : Attach… / Link… (or Remove), and Paper copy on file. */
  copyMenu(el) {
    const st = App.M.studentByKey[el.dataset.key]; if (!st || App.readOnly()) return;
    UI.pop(el, '<div class="ind-copy-pop" data-copy-pop="' + esc(st.key) + '">' + (st.agreeFile
      ? '<button data-act="indAgreeRemove" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-remove" title="Takes the link off. The file stays in Google Drive.">Remove the copy (' + esc(st.agreeFileName || 'Agreement') + ')</button>'
      : '<button data-act="indAgreeAttach" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-attachbtn" title="A PDF or a photo of the signed agreement, up to 10 MB">Attach…</button><button data-act="indAgreeLink" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-link" title="Paste the link of a file already in your Google Drive">Link…</button>') +
      '<label class="check"><input type="checkbox" data-change="indPaper" data-key="' + esc(st.key) + '" data-fid="su-' + esc(st.key) + '-paper"' + (st.agreePaper ? ' checked' : '') + '>Paper copy on file</label></div>');
    const p = $('#pop'); if (p) p.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) setTimeout(() => UI.closePop(), 0); });
  }
};

/* ---------------------------------------------------------------- Setup */
Views['i-setup'] = {
  /** 2.48.0 (R-44, 1391): the six headings; Coaches moved to Home › Contacts (1387), every form to Home › Settings › Drive and forms (1396). */
  groups: [['Events', [['sports', 'Sports'], ['sday', 'School-day games'], ['links', 'Calendar links']]], ['People', [['clear', 'Who can film']]],
    ['Forms', [['sheet', 'Sign-up sheet'], ['drops', 'Drop-offs'], ['equip', 'Equipment form'], ['forms', 'Forms']]], ['Messages', [['pickup', 'AV teachers’ email'], ['remind', 'Filmer reminders']]], ['Checks and automation', [['overview', 'Sign-ups lists']]]],  // 2.58.0 (R-82): Messages › AV teachers’ email
  get sections() { return SETUPNAV.flat(this.groups); },
  MOVED_LIST: [['Coaches (Contacts)', 'hm-contacts', { ctFor: 'ind' }], ['Drive and forms', 'hm-settings', { hmSet: 'drive' }]],
  render() {
    const v = this.sections.some(s => s[0] === App.ui.iSetup) ? App.ui.iSetup : 'sports';
    return '<div class="page-head"><h1 class="page-title">Independent settings</h1><span class="muted" style="font-size:14px">For games students film on their own: sports, who can film, the sign-up sheet and the equipment form with its kits.</span>' + SetFind.box() + '</div>' + SetFind.results() + '<div class="split">' +
      '<nav class="panel" style="flex:1 1 210px;max-width:100%;padding:8px">' + SETUPNAV.html(this.groups, v, 'iSetup') + SETUPNAV.moved(this.MOVED_LIST) + '<p class="muted bk-also" style="margin:8px 8px 2px;font-size:13px">Back up or move these settings: <button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="backup">Settings › General › Backup and move</button></p>' + '</nav>' +
      '<div style="flex:999 1 640px;min-width:0;display:flex;flex-direction:column;gap:16px">' + SETUPNAV.lead('i-setup', v) + this[v]() + '</div></div>';
  },
  /** Sports filmed on their own (decision 499): their times and how many games to cover. */
  sports() {
    const M = App.M, ro = App.readOnly(), ind = Object.keys(M.types).filter(t => M.types[t].independent), memo = C.importMemo(M.settings);
    const skipped = Object.keys(memo).filter(k => /^type:/.test(k) && memo[k] === '').map(k => ({ key: k, label: k.slice(5).split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') }));
    // R-136 part 5 (decisions 3437–3450): the sports read as plain text; a click opens one box (CELL.box, app-base.js); ticks stay
    const SK = { 'Work Before (min)': 'Work before', 'Work After (min)': 'Work after', 'Usual Length (min)': 'Game length' };
    const num = (t, k, step, ph) => { const r = (M.db['Event Types'] || []).find(x => x['Event Type'] === t) || {}; return CELL.box('<input class="inp sm" type="number" min="0" step="' + (step || 5) + '" style="width:60px" value="' + esc(r[k]) + '"' + (ph ? ' placeholder="' + ph + '"' : '') + ' data-change="typeField" data-key="' + esc(t) + '" data-k="' + esc(k) + '" aria-label="' + esc(t + ' ' + k) + '">', { label: SK[k] + ', ' + t, fid: 'ty-' + k.replace(/\W+/g, '') + '-' + t, table: 'Event Types' }); };
    const rows = ind.map(t => { const ty = M.types[t];
      return '<tr><td><b>' + esc(t) + '</b></td><td>' + CELL.box('<select class="sel sm" style="min-width:140px" data-change="typeField" data-key="' + esc(t) + '" data-k="Staffing Mode" aria-label="' + esc(t + ' staffing') + '">' + [['Independent', 'On their own'], ['Roles', 'Crew (moves to Crews)']].map(([v, l]) => opt(v, l, 'Independent')).join('') + '</select>', { label: 'Staffing, ' + t, fid: 'ty-staff-' + t, table: 'Event Types' }) + '</td>' +
        '<td>' + num(t, 'Work Before (min)') + '</td><td>' + num(t, 'Work After (min)') + '</td><td>' + num(t, 'Usual Length (min)', 5, '120') + '</td>' +
        '<td>' + CELL.box('<input class="inp sm" type="number" min="0" step="1" style="width:60px" value="' + esc(ty.cover) + '" data-change="typeField" data-key="' + esc(t) + '" data-k="Games To Cover" aria-label="' + esc(t + ': games to cover') + '">', { label: 'Games to cover, ' + t, fid: 'cover-' + t, table: 'Event Types' }) + '</td>' +
        '<td>' + CELL.box('<select class="sel sm" style="width:auto" data-change="typeField" data-key="' + esc(t) + '" data-k="Cover Per" aria-label="' + esc(t + ': per school or in all') + '">' + [['School', 'at each school'], ['Total', 'in all']].map(([v, l]) => opt(v, l, ty.coverPer)).join('') + '</select>', { label: 'Per school or in all, ' + t, fid: 'ty-per-' + t, table: 'Event Types' }) + '</td>' +
        '<td><label class="check"><input type="checkbox" data-change="typeCheck" data-key="' + esc(t) + '" data-k="Crosstown Game"' + (ty.crosstown ? ' checked' : '') + (ro ? ' disabled' : '') + ' aria-label="' + esc(t + ': always offer the crosstown game') + '">Always</label></td>' +
        '<td><label class="cbx"><input type="checkbox" data-change="typeCheck" data-key="' + esc(t) + '" data-k="Has Opponent"' + (C.hasOpponentValue(t, ((M.db['Event Types'] || []).find(x => x['Event Type'] === t) || {})['Has Opponent']) ? ' checked' : '') + (ro ? ' disabled' : '') + ' aria-label="' + esc(t) + ' has an opponent"></label></td>' +
        '</tr>'; }).join('');
    return IND.panel('Sports filmed on their own', ind.length ? plural(ind.length, 'sport') : 'none yet',
      (ind.length ? CELL.hint() + '<div class="scroll-x"><table class="tbl ind-sports"><thead><tr><th>Sport</th><th>Staffing</th><th title="Minutes before the start students arrive; also the call time for a school-day game. Blank = 30">Work before</th><th title="Minutes after the end. Blank = 60">Work after</th><th title="Minutes a game lasts when it has no end time. Blank = 120 (2 hours)">Game length</th><th colspan="2">Games to cover</th><th title="Always offer the crosstown game (it’s extra)">Crosstown</th><th title="Has an opponent (a game against another school)">Opponent</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty" style="padding:12px">No sport yet. Add one, or Games › Import offers to add a sport it finds.</div>') +
      (skipped.length ? '<p style="margin:12px 0 4px"><b>Sports you don’t film</b> <span class="muted">(left out of every import)</span></p><div class="row" style="gap:8px">' + skipped.map(k => '<span class="tag outline">' + esc(k.label) + (ro ? '' : ' <button class="icon-btn xs" data-act="sportBack" data-k="' + esc(k.key) + '" data-label="' + esc(k.label) + '" aria-label="Bring ' + esc(k.label) + ' back into imports" title="Bring it back into imports">' + icon('plus', 'ico-sm') + '</button>') + '</span>').join('') + '</div>' : '') +
      '<div class="note" style="margin-top:12px">Juniors and seniors film these games on their own: no crew, availability question or broadcast. <b>Games to cover</b> is how many Suggest picks offers (Games › Pick games), spread over the season and never at a crew event’s time; the crosstown game is extra. Every game you import is kept; only the games you offer go on the sign-up sheet. A crew type lives in Settings › Crews › Event types.</div>',
      ro ? '' : '<button class="btn sm" data-act="addType" data-mode="Independent">' + icon('plus') + 'Add a sport</button>');
  },
  /** 2.22.0 (decisions 638, 639): who is cleared to film on their own. */
  clear() {
    const M = App.M, ro = App.readOnly() ? ' disabled' : '', c = C.indClearing(M.settings), n = C.clearedStudents(M).length;
    return IND.panel('Who can film on their own', plural(n, 'student') + ' cleared now',
      '<div class="grid-2"><label class="field">Lowest grade <span class="hint">This grade and up can be cleared, and Independent › Filmers lists them. Blank = 11</span><select class="sel" data-change="prefSetting" data-k="' + esc(C.IND_GRADE_KEY) + '" data-dflt="11" data-fid="ind-grade"' + ro + '>' + [9, 10, 11, 12].map(g => opt(String(g), g === 12 ? '12 (seniors)' : g + (g === 11 ? ' (juniors and seniors)' : ' and up'), String(c.grade))).join('') + '</select></label>' +
      '<div class="field">What clears a student <span class="hint">A student is cleared when each of these is ticked on Independent › Filmers. Untick one here and it isn’t needed. The columns stay either way.</span>' + C.IND_CLEAR_DATES.map(d => '<label class="check"><input type="checkbox" data-change="indClearDate" data-d="' + esc(d[0]) + '" data-fid="ind-date-' + esc(d[0]) + '"' + (c.dates.indexOf(d[0]) >= 0 ? ' checked' : '') + ro + '>' + d[1] + '</label>').join('') + '</div></div>' +
      this.trainings());
  },
  /** 2.37.0 (R-47, decision 1060): the events marked as the independent filming training. */
  trainings() {
    const M = App.M, tr = C.indTrainings(M), n = M.students.filter(st => C.indEligible(M, st) && C.indTrainingOf(M, st.key)).length;  // bug-check: the students Independent › Filmers lists
    return '<div class="field" style="margin-top:12px" data-ind-trainings>Independent filming training <span class="hint">Everyone marked Present or Late on one of these counts as Training done. Mark an event with <b>Independent filming training</b> in its details (Events).</span>' +
      (tr.length ? '<div class="stack" style="gap:4px">' + tr.map(e => '<div class="row" style="gap:8px"><button class="linkish" data-act="openEvent" data-event="' + esc(e.key) + '">' + esc(C.fmtDate(e.date) + ' ' + e.name) + '</button>' + (e.cancelled ? tag('Cancelled', 'bad') : '') + '</div>').join('') + '</div><span class="muted" style="font-size:13px">' + plural(n, 'student') + ' on Independent › Filmers came to one this year.</span>'
        : '<span class="muted">No event marked yet.</span>') + '</div>';
  },
  sheet() {
    const M = App.M, ro = IND.ro(), id = IND.sheetId(), fid = String(M.settings['Footage Folder ID'] || '');
    return IND.panel('Sign-up sheet', id ? 'made' : 'not made yet',
      '<p style="margin:0 0 12px">' + (id ? '<span class="muted">' + esc(IND.lastRead() || 'Sign-ups are read every hour.') + '</span>' : 'A separate Google Sheet, “PiRaiders Independent Filming ' + esc(M.year) + '”, next to PiRaiders Updates. It’s shared with the cleared students’ school emails only.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + IND.sheetButtons() + '</div>' +  // 2.78.0 (R-98, 2024): Fill from the old data… moved to Settings › General › Backup and move › Old data (used once)
      
      '<label class="field" style="max-width:520px">Footage folder<input class="inp" value="' + esc(fid ? 'https://drive.google.com/drive/folders/' + fid : '') + '" placeholder="Paste the Google Drive folder link" data-change="suFolder" data-fid="suFolder"' + (ro ? ' disabled' : '') + '>' +
      (C.dropAppMade(M.settings, M.year) ? '<span class="hint" data-su-made>' + esc((M.settings['Program Name'] || 'PiRaiders') + ' › ' + M.year + ' › ' + C.DROP_FOLDER_NAME) + ' · Made by the app. Paste another folder’s link to use yours instead; the app then stops sharing its own.</span>' : '') +  // R-182 (3923)
      '<span class="hint">Each offered game gets a folder in it, in the school’s sport folder (games both schools play: in Both schools), named like “260904 - WEHS Volleyball vs Sachse - Ava Rivera”. The name changes when the sign-up does.</span></label>' +
      (C.footageFolderNote(M.settings, !!id) ? '<div class="note warn" style="margin-top:8px;max-width:520px" data-fid="su-footage-note">' + esc(C.footageFolderNote(M.settings, !!id).text) + '</div>' : '') +  // 2.95.3 (R-119 #9, 2456)
      '<div class="field" style="margin-top:12px">Folder names have <span class="hint">Example: “' + esc(IND.folderSample()) + '”. A folder already made keeps its name until its game or sign-up changes.</span><div class="row" style="gap:8px;flex-wrap:wrap">' + C.FOOTAGE_PARTS.map(p => '<label class="check"><input type="checkbox" data-change="indFolderPart" data-p="' + esc(p[0]) + '" data-fid="ind-part-' + esc(p[0]) + '"' + (C.footageParts(M.settings).indexOf(p[0]) >= 0 ? ' checked' : '') + (ro ? ' disabled' : '') + '>' + p[1] + '</label>').join('') + '</div></div>' +
      '<label class="field" style="margin-top:12px;max-width:520px">Drive between the schools <span class="hint">Two games one student signed up for on the same day: a doubleheader at one school is fine; an East game and a High game are flagged when there’s less than this between the first game’s end and the second’s call time. Blank = ' + C.IND_DRIVE + '</span>' +
        '<span class="row" style="gap:8px"><input class="inp sm" type="number" min="0" max="240" step="5" style="width:84px" placeholder="' + C.IND_DRIVE + '" value="' + esc(M.settings[C.IND_DRIVE_KEY] === undefined ? '' : M.settings[C.IND_DRIVE_KEY]) + '" data-change="prefSetting" data-k="' + esc(C.IND_DRIVE_KEY) + '" data-min="0" data-max="240" data-dflt="" data-fid="ind-drive"' + (App.readOnly() ? ' disabled' : '') + '><span class="muted">minutes</span></span></label>' +
      '<div class="note" style="margin-top:12px">One table per sport. Students change only Sign up and, on a school-day game, Leaving class?. The app writes the rest, reads the sign-ups every hour and on Update, and shares the sheet with the cleared students’ school emails only.</div>');
  },
  /** R-155 part 1 (3313–3320): the Drop Off folder the app looks in every hour, each school's folder, and the last look with Look now. */
  drops() {
    const M = App.M, S = M.settings, ro = App.readOnly(), fid = String(S['Footage Folder ID'] || ''), names = C.dropSchoolNames(S), ids = C.dropSchoolFolders(S), last = C.dropLastLook(S), busy = App.tmp.dropBusy;
    const schools = (M.db.Lists || []).map(l => l.Schools).filter(Boolean);
    const open = (id, label) => /^demo-/.test(id) ? '<button class="linkish" data-act="dropOpen" data-id="' + esc(id) + '">' + esc(label) + '</button>' : '<a href="https://drive.google.com/drive/folders/' + esc(id) + '" target="_blank" rel="noopener">' + esc(label) + '</a>';
    const row = (l, h, v) => '<div class="drop-set-row"><div class="drop-set-l"><b>' + l + '</b>' + (h ? '<span class="hint">' + h + '</span>' : '') + '</div><div class="drop-set-v">' + v + '</div></div>';
    const lastText = last.at ? C.fmtDate(last.at.slice(0, 10)) + ' ' + C.fmtTime(last.at.slice(11, 16)) + ' · ' + (last.seen ? plural(last.seen, 'new drop-off') + (last.placed ? ', ' + last.placed + ' placed' : '') + (last.toPlace ? ', ' + last.toPlace + ' to place' : '') : 'nothing new') : 'Not looked yet.';
    const made = C.dropAppMade(S, M.year), program = S['Program Name'] || 'PiRaiders';  // R-182 (24v): the Drop Off the app made at the roll-over
    return IND.panel('Drop-offs', fid ? 'looked at every hour' : 'no folder yet',
      row('Drop-off folder', 'Where students put their footage', '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">' + (made ? '<span data-drop-made>' + esc(program + ' › ' + M.year + ' › ' + C.DROP_FOLDER_NAME) + '</span> ' + tag('Made by the app') : '') + (fid ? open(fid, 'Open the Drop Off folder') : '<span class="muted">Not set</span>') +
        '<button class="btn sm" data-act="go" data-tab="i-setup" data-ui-i-setup="sheet" data-to="[data-fid=&quot;suFolder&quot;]" data-fid="drop-change">Change…</button></div>' +
        '<span class="hint">The same folder as Sign-up sheet › Footage folder. The app looks in it every hour; it reads names, dates and sizes only and never opens, moves or renames a student’s file.</span>') +
      Views['i-setup'].dropShareRows(made, open) +
      row('Each school’s folder', '', schools.map(sc => '<div data-drop-school="' + esc(sc) + '"><span class="muted">' + esc(sc) + ':</span> ' + (ids[sc] ? open(ids[sc], names[sc] || 'its folder') : '<span class="muted">not found yet</span>') + '</div>').join('') +
        '<span class="hint">Found by ' + esc(schools.map(sc => C.schoolShort(M, sc)).join(' / ')) + ' in the folder’s name. Anything elsewhere in the folder (Unidentified Footage Folder, a folder students made) waits for you to place it.</span>') +
      row('Last look', '', '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span data-drop-last>' + esc(lastText) + '</span>' + (last.why ? ' <span class="warn-t">' + esc(last.why) + '</span>' : '') +
        (ro ? '' : '<button class="btn sm" data-act="dropLook" data-fid="drop-look"' + (busy ? BUSY.attr(1) : !fid ? ' disabled' : '') + '>' + icon('refresh', 'ico-sm') + (busy ? 'Looking…' : 'Look now') + '</button>') + '</div>' +
        '<span class="hint">A drop-off the app is sure of goes on its game by itself: the student who holds the game uploaded it in that school’s folder, and it’s their only game that week.</span>') +
      Views['i-setup'].dropHow(fid, last, open) +
      row('Make game folders', 'Before each independent game', '<label class="check"><input type="checkbox" data-change="prefSetting" data-k="' + esc(C.DROP_MAKE_KEY) + '" data-dflt="TRUE" data-fid="drop-make"' + (C.dropMakeOn(S) ? ' checked' : '') + (ro ? ' disabled' : '') + '>School › sport › game, named by the app; games both schools play in ' + esc(C.DROP_BOTH) + '</label>' +
        '<span class="hint">' + (() => { const ev = M.events.find(e => e.independent && !e.cancelled && !C.dropTwoSchools(M, e)); if (!ev) return ''; const L = C.dropLayout(M, ev); return 'Like “' + esc([names[L.school] || L.top, L.sport, L.name].join(' › ')) + '”. '; })() + 'The sign-up sheet’s Footage folder column links each student to theirs, and its top line says: drop your files in the folder linked on your row; don’t make new folders. Folders already there keep their names.</span>'));
  },
  /** R-182 (row 24v; 3918, 3921): who can upload to the Drop Off the app made (counts; the names on Who can upload…), and last year's folder
   * while the hourly look still reads it. */
  dropShareRows(made, open) {
    const M = App.M, S = M.settings, ro = App.readOnly(), row = (l, h, v) => '<div class="drop-set-row"><div class="drop-set-l"><b>' + l + '</b>' + (h ? '<span class="hint">' + h + '</span>' : '') + '</div><div class="drop-set-v">' + v + '</div></div>';
    let out = '';
    if (made) {
      const sh = C.dropShareLast(S), busy = App.tmp.dropShareBusy;
      const text = sh.at ? 'Shared with ' + plural(sh.students, 'student') + ' · checked ' + C.fmtDate(sh.at.slice(0, 10)) + ' ' + C.fmtTime(sh.at.slice(11, 16)) + (sh.added || sh.removed ? ' (' + [sh.added ? sh.added + ' added' : '', sh.removed ? sh.removed + ' taken off' : ''].filter(Boolean).join(', ') + ')' : '') : 'Not checked yet.';
      out += row('Who can upload', 'This year’s students, by their school email', '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span data-drop-share>' + esc(text) + '</span>' + (sh.why ? ' <span class="warn-t">' + esc(sh.why) + '</span>' : '') +
        '<button class="btn sm" data-act="dropWho" data-fid="drop-who">Who can upload…</button>' + (ro ? '' : '<button class="btn sm" data-act="dropShare" data-fid="drop-share"' + BUSY.attr(busy) + '>' + icon('refresh', 'ico-sm') + (busy ? 'Checking…' : 'Check now') + '</button>') + '</div>' +
        '<span class="hint">Checked once a day: a student added to People can upload the next day, and one who leaves loses access. Never shared by link or with personal emails; students can’t share it further.' + (sh.off ? ' ' + plural(sh.off, 'student') + ' with no school email on file can’t upload: fix it in People › Roster.' : '') + '</span>');
    }
    const old = C.dropOldRoot(S, M.year, M.now);
    if (old) out += row('Last year’s folder', '', '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center" data-drop-old><span>' + esc(old.on ? 'Still looked at every hour for late drop-offs, until ' + C.fmtDate(old.until, { weekday: false, year: true }) + '.' : 'No longer looked at (since ' + C.fmtDate(C.addDays(old.until, 1), { weekday: false, year: true }) + ').') + '</span>' + (old.id ? open(old.id, 'Open last year’s Drop Off') : '<span class="muted" data-drop-old-where>' + esc(old.where) + '</span>') + '</div>' +
      '<span class="hint">' + (old.id ? 'It stays where it is, untouched. Tidy up the Drop Off… moves what’s in it only when you press it.' : 'Archive last year moved last year’s drop-offs there. Students can’t add to it; the app only reads it.') + '</span>');
    return out;
  },
  /** R-156 part 1: How it looks, from the last look's rows (counts only; Core.dropCheck). Part 2: Tidy up the Drop Off… (a check window; the
   * page then moves one row per server call while he watches), the "stopped partway" note with Finish and Undo what moved, and the last tidy's Undo. */
  dropHow(fid, last, open) {
    if (!fid) return '';
    const M = App.M, ro = App.readOnly(), k = C.dropCheck(M), plan = C.dropTidyPlan(M), j = IND.dropTidyJ(), sum = C.dropTidySum(j), run = App.tmp.dropTidyRun;
    const top = k.clips ? '<div class="drop-how-n" data-drop-how><b>' + plural(k.games, 'game') + '</b> · ' + plural(k.clips, 'clip') + ' · ' + esc(C.dropSize(k.bytes)) + '</div>' : '<div class="muted" data-drop-how>Nothing dropped off this school year yet.</div>';
    const list = k.items.length ? '<ul class="drop-how-list">' + k.items.map(x => '<li data-drop-item="' + esc(x.kind) + '">' + esc(x.text) + '</li>').join('') + '</ul>' : (k.clips ? '<div class="muted">Nothing to tidy.</div>' : '');
    const why = ro ? 'This school year is closed.' : run ? 'A tidy is moving now.' : !sum.settled ? 'A tidy stopped partway: finish it or undo what moved first.' : !plan.rows.length && !C.dropScanUnits(M).length ? 'Nothing to tidy.' : '';  // Q-013: the same clip twice is found only once it opens
    const moved = s2 => [s2.folders ? plural(s2.folders, 'folder') : '', s2.shortcuts ? plural(s2.shortcuts, 'shortcut') : '', s2.clips ? plural(s2.clips, 'clip') : ''].filter(Boolean).join(', ') || 'nothing';
    const skipped = j && sum.skipped ? '<ul class="drop-how-list" data-drop-tidy-skipped>' + j.items.filter(x => x.state === 'skipped' && x.why !== 'not moved').slice(0, 6).map(x => '<li>' + esc(x.label) + ': ' + esc(x.why) + '</li>').join('') + '</ul>' : '';
    let state = '';
    if (j && sum.partway && !run) state = '<div class="note warn" data-drop-tidy-partway>' + icon('warn', 'ico-sm') + ' <span>' + (sum.state === 'undoing' ? 'An Undo of the tidy stopped partway.' : 'A tidy stopped partway: ' + sum.moved + ' of ' + sum.total + ' moved.') + ' Nothing is lost: each move is on its list.</span>' +
      (ro ? '' : '<span class="row" style="gap:8px;margin-top:8px">' + (sum.state === 'undoing' ? '' : '<button class="btn sm primary" data-act="dropTidyFinish" data-fid="drop-tidy-finish">Finish</button>') + '<button class="btn sm" data-act="dropTidyUndo" data-fid="drop-tidy-undo">' + (sum.state === 'undoing' ? 'Finish the Undo' : 'Undo what moved') + '</button></span>') + '</div>';
    else if (j && sum.state === 'done' && !run) state = '<div class="note" data-drop-tidy-last><span>Last tidy, ' + esc(C.fmtDate(String(j.at).slice(0, 10))) + ': moved ' + esc(moved(sum)) + '.' + (sum.skipped ? ' ' + plural(sum.skipped, 'row') + ' stayed where ' + (sum.skipped === 1 ? 'it was' : 'they were') + ':' : '') + '</span>' + skipped +
      (ro || !sum.undoable ? '' : '<span class="row" style="margin-top:8px"><button class="btn sm" data-act="dropTidyUndo" data-fid="drop-tidy-undo">Undo the last tidy</button></span>') + '</div>';
    return '<div class="drop-set-row"><div class="drop-set-l"><b>How it looks</b><span class="hint">' + (last.at ? 'Read ' + esc(C.fmtDate(last.at.slice(0, 10)) + ' ' + C.fmtTime(last.at.slice(11, 16))) + ', ' : '') + 'names and sizes only</span></div><div class="drop-set-v">' + top + list + state +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><button class="btn sm" data-act="dropTidyOpen" data-fid="drop-tidy"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>Tidy up the Drop Off…</button>' + open(fid, 'Open in Drive') + (why && !ro && plan.rows.length ? '<span class="muted" style="font-size:13px" data-drop-tidy-why>' + esc(why) + '</span>' : '') + '</div>' +
      '<span class="hint">Moves only what you tick, while you watch, with Undo. Games you’ve looked at go to PiRaiders › ' + esc(M.year) + ' › Footage. The app never deletes a clip.</span></div></div>';
  },
  links() {
    const M = App.M, ro = App.readOnly(), types = Object.keys(M.types), ind = types.filter(t => M.types[t].independent), schools = M.db.Lists.map(l => l.Schools).filter(Boolean);
    const links = C.scheduleLinks(M.db), every = C.calendarEvery(M.settings), cal = C.calendarCheckState(M.settings);
    // R-136 part 5 (decisions 3437–3450): the links read as plain text; a click opens one box (CELL.box, app-base.js)
    const LK = { 'Event Type': 'Sport', School: 'School', 'Schedule URL': 'Schedule page', 'Calendar URL': 'Calendar link' }, who = l => [l.row.School || 'Both schools', l.row['Event Type'] || 'All sports'].join(' ');
    const inp = (l, k, ph, w) => CELL.box('<input class="inp sm" style="width:' + (w || 220) + 'px" value="' + esc(l.row[k] || '') + '" placeholder="' + esc(ph) + '" data-change="linkField" data-key="' + esc(l.key) + '" data-k="' + esc(k) + '" aria-label="' + esc(k + ': ' + [l.school, l.type].join(' ')) + '">', { label: LK[k] + ', ' + who(l), fid: 'sl-' + l.key + '-' + k.split(' ')[0].toLowerCase() });
    const sel = (l, k, opts, first) => CELL.box('<select class="sel sm" data-change="linkField" data-key="' + esc(l.key) + '" data-k="' + esc(k) + '" aria-label="' + esc(k) + '">' + (first ? opt('', first, l.row[k]) : '') + opts.concat(l.row[k] && opts.indexOf(l.row[k]) < 0 ? [l.row[k]] : []).map(x => opt(x, x, l.row[k])).join('') + '</select>', { label: LK[k] + ', ' + who(l), fid: 'sl-' + l.key + '-' + k.split(' ')[0].toLowerCase() });
    const table = links.length ? CELL.hint() + '<div class="scroll-x"><table class="tbl sl-tbl"><thead><tr><th>Sport</th><th>School</th><th title="The page students check before a game (Rank One or MaxPreps)">Schedule page</th><th title="The team\'s calendar feed: the link behind the site\'s Subscribe or iCal button">Calendar link</th><th></th></tr></thead><tbody>' +
      links.map(l => '<tr><td>' + sel(l, 'Event Type', ind.length ? ind : types, 'All sports') + '</td><td>' + sel(l, 'School', schools, 'Both schools') + '</td><td data-label="Schedule page">' + inp(l, 'Schedule URL', 'https://…rankone.com/…') + '</td><td data-label="Calendar link">' + inp(l, 'Calendar URL', 'https://…/events.ics?feed_id=…') + '</td>' +
        '<td>' + (ro ? '' : '<button class="icon-btn sm" data-act="linkDel" data-key="' + esc(l.key) + '" aria-label="Remove this link" title="Remove this link">' + icon('minus', 'ico-sm') + '</button>') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<div class="empty" style="padding:12px">No links yet. One calendar link for all sports works (the district’s varsity calendar); add a row per team only for its schedule page.</div>';
    return IND.panel('Schedule and calendar links', 'one calendar link can hold every team',
      table + '<div class="note" style="margin-top:12px">The <b>schedule page</b> is what students check before a game. The <b>calendar link</b> is a calendar feed (the site\'s Subscribe, iCal or Copy link button). One link can hold every team: the district\'s varsity calendar says each game\'s sport, school and home or away, so leave Sport on <b>All sports</b>. Both workspaces read it: Independent › Games › Import gets the independent games, and Crews’ Events › Grid › Import gets football and other crew games. Nothing changes until you check them.</div>',
      ro ? '' : '<button class="btn sm" data-act="linkAdd">' + icon('plus') + 'Add a link</button>') +
      IND.panel('Calendar check', '',
        '<label class="field" style="max-width:360px">Read the calendar links by itself<select class="sel" data-change="prefSetting" data-dflt="week" data-k="Calendar Check Every" data-fid="calEvery"' + (ro ? ' disabled' : '') + '>' + [['week', 'Once a week'], ['day', 'Once a day'], ['off', 'Only when I press Check now']].map(([v, l]) => opt(v, l, every)).join('') + '</select>' +
        '<span class="hint">With the hourly answer sync on, early in the morning. New and changed games go on Home’s To-do list; nothing changes until you import them. It checks Crews’ calendar links too (Events › Grid › Import).</span></label>' +
        '<p class="muted" style="margin:12px 0">' + (cal ? 'Last check by itself: ' + esc(C.fmtDate(cal.at.slice(0, 10))) + ' ' + esc(C.fmtTime(cal.at)) + ' · ' + (cal.ind ? 'games filmed on their own: ' + esc(C.importCountText(cal.ind) || 'nothing new') + ' · crew events: ' + esc(C.importCountText(cal) || 'nothing new') : esc(C.importCountText(cal) || 'nothing new')) + (cal.failed ? ' · ' + plural(cal.failed, 'link') + ' not read' : '') + (cal.stale ? ' · ' + plural(cal.stale, 'link has', 'links have') + ' no games in ' + esc(M.year) + ' yet' : '') : 'Not checked by itself yet.') + '</p>' +
        (links.some(l => l.feed) ? '<button class="btn sm" data-act="gImportCal"' + (ro ? ' disabled' : '') + '>' + icon('refresh', 'ico-sm') + 'Check calendar links now</button>' : ''));
  },
  equip() {
    const M = App.M, ro = IND.ro(), S = M.settings, url = String(S['Equipment Form URL: ' + M.year] || ''), since = String(S[C.equipSinceKey(M.year)] || ''), busy = App.tmp.eqBusy, n = (M.equipment || []).length;
    const btns = ro ? '' : url
      ? '<button class="btn sm" data-act="eqForm" data-v="sync"' + BUSY.attr(busy) + '>' + icon('refresh', 'ico-sm') + (busy ? 'Syncing…' : 'Sync answers now') + '</button>'
      : '<button class="btn sm primary" data-act="eqForm" data-v="make" data-fid="eqMake"' + BUSY.attr(busy) + '>' + icon('plus', 'ico-sm') + (busy ? 'Making it…' : 'Make the equipment form') + '</button>';
    const timing = (k, label, unit, hint) => '<label class="field">' + label + '<span class="row" style="gap:8px"><input class="inp sm" type="number" min="' + (k === 'Equipment Camera Out Days' ? 0 : 1) + '" max="' + (k === 'Equipment Offload Hours' ? 336 : 14) + '" step="1" style="width:84px" value="' + esc(C.equipTiming(M, k)) + '" data-change="eqTiming" data-k="' + esc(k) + '" data-fid="eqt-' + esc(k.split(' ')[1].toLowerCase()) + '"' + (App.readOnly() ? ' disabled' : '') + '><span class="muted">' + unit + '</span></span><span class="hint">' + hint + '</span></label>';
    return IND.panel('Equipment form', url ? plural(n, 'answer') + (since ? ' since ' + esc(C.fmtDate(since)) : '') : 'not made yet',
      '<p style="margin:0 0 12px">' + (url ? (/^demo-/.test(url) ? '<button class="linkish" data-act="eqPeek">Open the equipment form</button>' : '<a href="' + esc(url) + '" target="_blank" rel="noopener">Open the equipment form</a>') + ' <span class="muted">· read every hour; the five steps count from the day you made it.</span>'
        : 'One form for checkouts, SD card offloads and returns, ending with the Completion Report. Students sign in with their school account; the form keeps that email. This year stays on today’s form: make it now to try it, or for training in August 2027.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">' + btns + '<button class="btn sm ghost" data-act="eqPeek">Preview the questions…</button></div>' +
      // 2.51.1 (his Nov 3 notes, 1514–1516): the one place for kits, beside what Inventory has in each; list editors, not comma-separated boxes.
      '<div class="field" data-find="Camera kits and SD cards" data-fid="eq-kits"><b>Camera kits and SD cards</b><span class="hint">In the form’s order, each with its SD card. A kit’s checklist is its Inventory items by tag (else the usual checklist); renaming a kit moves its items with it.</span></div>' +
      LED.html('kits', { head: ['Kit', 'In Inventory (tags on the form)'] }) +
      // 2.95.2 (R-118 step 6 release 4c, 2434; 2/4: "kits, tags and lists, first action unclear"): the kits are the first thing; the usual
      // checklist, the staff, the page words and when a step turns red fold under one group
      SETUPNAV.more('eq-rest', 'Usual checklist, staff, page instructions and when a step turns red',
      '<div class="grid-2"><div class="field" data-find="What’s in each kit" data-fid="eq-items"><b>Usual checklist</b><span class="hint">For a kit with nothing in Inventory, and what <b>Set up its items…</b> makes for a new kit. A form already made gets the new list at its next read.</span>' + LED.html('checklist') + '</div>' +
        '<div class="field" data-find="Staff who give and take back kits" data-fid="eq-staff"><b>Staff who give and take back kits</b>' + LED.html('staff') + '</div></div>' +
      '<div class="grid-2" style="margin-top:12px">' + IND.eqText('checkout', 'Checkout page instructions', 'At the top of the checkout page.') + IND.eqText('ret', 'Return page instructions', '{returnBy} = ' + C.equipTexts(M).returnBy + ' (follows Kit due back below).') + '</div>' +
      '<p style="margin:16px 0 8px"><b>When a step turns red</b></p><div class="grid-2">' +
      timing('Equipment Camera Out Days', 'Camera out by', 'days before the game', '1 = the day before. 0 = the day of the game.') +
      timing('Equipment Offload Hours', 'Offload within', 'hours after the game', '48 = two days.') +
      timing('Equipment Return School Days', 'Kit due back', 'school days after its last game', '1 = the next school day (a Friday game: Monday). School holidays are skipped.') + '</div>'));
  },
  /** School-day games (decisions 487–489): the note on the sheet, and how a game counts as one. */
  sday() {
    const M = App.M, ro = App.readOnly(), on = C.schoolDayNoteOn(M), note = String(M.settings['School Day Note'] || '');
    const games = M.events.filter(e => e.independent && e.offered && !e.cancelled && C.indSchoolDay(M, e)).length, marked = M.events.filter(e => e.independent && e.schoolDayMark).length;
    // 2.95.2 (R-118 step 6 release 4c, 2434; 2/4: "mostly explanatory text, no clear action"): the note filmers see comes first (what you
    // change here); how a game counts as a school-day game, where its parts are set and what the sheet asks fold under one group
    return IND.panel('School-day games', plural(games, 'offered game') + ' on a school day' + (marked ? ' · ' + plural(marked, 'game') + ' you marked yourself' : ''),
      '<label class="check" style="margin-bottom:8px"><input type="checkbox" data-change="sdayOn" data-fid="sdayOn"' + (on ? ' checked' : '') + (ro ? ' disabled' : '') + '>Show the note on the sign-up sheet</label>' +
      '<label class="field">The note students see on a school-day game<textarea class="inp" style="min-height:80px" data-change="setting" data-k="School Day Note" data-fid="sdayNote" placeholder="' + esc(C.SCHOOL_DAY_NOTE) + '"' + (ro || !on ? ' disabled' : '') + '>' + esc(note) + '</textarea><span class="hint">Blank uses the usual note (shown in grey). The sheet’s title line says the same in short.</span></label>' +
      '<div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" data-act="go" data-tab="i-games" data-ui-ev-view="grid" data-fid="sday-grid">Open Games › Grid</button><span class="muted" style="font-size:13px">Its School day column changes one game: Auto, Yes or No.</span></div>' +
      SETUPNAV.more('sd-how', 'How a game counts as a school-day game',
      '<p style="margin:0 0 12px">A game is a school-day game when it’s on a school day (Settings › General › School calendar) and its call time (the sport’s Work before in Sports; blank = 30 minutes) is before the last bell (Settings › General › School calendar › Bell schedule). Change any game in <button class="linkish" data-act="go" data-tab="i-games" data-ui-ev-view="grid">Games › Grid › School day</button>: Auto, Yes or No.</p>' +
      '<div class="row" style="gap:8px;margin:-4px 0 12px"><span class="muted" style="font-size:13px">Set them in:</span>' +  // 2.21.0 (decision 649)
        '<button class="btn xs ghost" data-act="go" data-tab="setup" data-ui-setup-view="year" data-to="[data-fid=&quot;set-holidays&quot;]">School year and holidays</button>' +
        '<button class="btn xs ghost" data-act="go" data-tab="setup" data-ui-setup-view="trips" data-to="[data-bell-table]">Bell schedule</button>' +
        '<button class="btn xs ghost" data-act="iSetup" data-v="sports">Work before (Sports)</button></div>' +
      '<div class="note">It’s a warning, not a rule: every cleared student can sign up. On a school-day game the sheet asks <b>Leaving class?</b> “Yes, field trip me” puts the student on Field trips; “No, off period” or blank leaves them off. Needs you reminds you when it’s blank.</div>'));
  },
  /** 2.21.0 (decision 612): how far Independent › Overview's game lists reach. */
  overview() {
    const S = App.M.settings, ro = App.readOnly() ? ' disabled' : '';
    const box = (label, k, d, lo, hi, hint, fid) => '<label class="field">' + label + ' <span class="hint">' + hint + '</span><input class="inp" type="number" min="' + lo + '" max="' + hi + '" step="1" placeholder="' + d + '" value="' + esc(S[k] === undefined ? '' : S[k]) + '" data-change="prefSetting" data-k="' + esc(k) + '" data-min="' + esc(lo) + '" data-max="' + esc(hi) + '" data-dflt="' + esc(d) + '" data-fid="' + esc(fid) + '"' + ro + '></label>';
    return IND.panel('Sign-ups lists', 'Independent › Sign-ups’ Coming up and Played lately',  // 2.85.0: the lists moved from Overview to Sign-ups
      '<div class="grid-2">' + box('Coming up: days ahead', C.PREF_KEYS.indAhead, 21, 1, 120, 'Offered games this many days ahead. Blank = 21', 'pref-indAhead') +
        box('Played: days back', C.PREF_KEYS.indBack, 14, 0, 120, 'Games played in the last this many days. 0 hides the list. Blank = 14', 'pref-indBack') + '</div>');
  },
  /** 2.58.0 (R-82, decisions 1637–): the AV teachers' weekly pickup email and their overdue kit email. Core.pickupPlan builds it; the server sends it. */
  pickup() {
    const M = App.M, S = M.settings, o = C.pickupOptions(S), saved = C.pickupOptions(C.settingsMap(Store.base)), st = App.tmp.pickup, dis = App.readOnly() ? ' disabled' : '';
    if (!st && !App.tmp.pickupAsk && !SetFind.building) { App.tmp.pickupAsk = true; setTimeout(() => Act.pickupCheck(), 0); }
    const pend = C.PICKUP_KEYS.some(k => Store.pending.has('Settings\u0001' + k));
    const sel = (label, k, fid, opts, cur, hint) => '<label class="field">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '<select class="sel" data-change="weeklySetting" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + dis + '>' + opts.map(([v, l]) => opt(v, l, cur)).join('') + '</select></label>';
    const hours = []; for (let h = 5; h <= 21; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    let status = '';
    if (!st) status = BUSY.line('Checking the schedule…');
    else if (st.error) status = '<div class="note warn">Couldn’t read the schedule: ' + esc(st.error) + '</div>';
    else {
      const L = st.last, kv = [[pend ? 'Saved schedule' : 'Status', st.on ? '<span class="tag ok">On</span> ' + esc(saved.dayName + 's, ' + C.hourRange(saved.hour)) : '<span class="tag outline">Off</span> <span class="muted" style="font-size:13px">Tick “Email the AV teachers each week” below to turn it on.</span>']];
      if (st.on && st.next) kv.push(['Next', esc(C.fmtDate(st.next.slice(0, 10)) + ', ' + C.hourRange(+st.next.slice(11, 13)))]);
      if (L) kv.push([L.kind === 'test' ? 'Last test' : 'Last run', L.ok ? esc(at(L.at)) + ' · ' + esc(L.message || '') : '<span class="tag bad">Failed</span> ' + esc(at(L.at))]);
      if (st.lateLast) kv.push(['Last overdue email', esc(at(st.lateLast.at)) + ' · ' + esc(plural(st.lateLast.count, 'kit'))]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (L && !L.ok ? '<div class="note bad" style="margin-top:12px">' + esc(L.message) + '</div>' : '') + (st.fixed ? '<div class="note" style="margin-top:12px">' + esc(st.fixed) + '</div>' : '');
    }
    // This week, by school: who gets it and how many pickups (1637, 1649)
    const plan = C.pickupPlan(M, { options: o }), staff = '<button class="linkish" data-act="go" data-tab="hm-contacts" data-ui-ct-for="hire">People › Contacts › Hiring staff</button>';
    const next = plan.count ? null : C.pickupRows(M, C.addDays(plan.to, 1), C.addDays(plan.to, 60))[0];
    const rows = plan.schools.map(m => '<tr data-pickup-school="' + esc(m.school) + '"><td><b>' + esc(m.short) + '</b></td><td>' + (m.teachers.length ? esc(m.teachers.map(t => t.name || t.email).join(', ')) : '<span class="tag warn">No AV teacher</span>') + '</td><td>' + esc(plural(m.rows.length, 'pickup')) + (m.late.length ? ' · <span class="tag bad">' + esc(plural(m.late.length, 'late kit')) + '</span>' : '') + '</td></tr>').join('');
    const week = '<p class="muted" style="margin:0 0 8px">' + esc(C.fmtDate(plan.from) + ' – ' + C.fmtDate(plan.to)) + (o.late ? '' : ' · late kits left out') + '</p>' +
      (rows ? '<div class="tbl-wrap"><table class="tbl" data-fid="pickup-week"><thead><tr><th>School</th><th>Gets it</th><th>This week</th></tr></thead><tbody>' + rows + '</tbody></table></div>' :
        '<p style="margin:0" data-fid="pickup-week">No kit pickups and no late kits this week, so no email would go.' + (next ? ' Next pickup: <b>' + esc(C.fmtDate(next.pickup)) + '</b> (' + esc(C.schoolShort(M, next.school)) + ', ' + esc(next.who) + ').' : '') + '</p>') +
      (plan.missing.length ? '<div class="note warn" style="margin-top:12px">No AV teacher on file at ' + esc(plan.missing.join(' or ')) + ', so that school gets no email. Add one with Role <b>AV teacher</b> in ' + staff + '.</div>' : '') +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Who gets it: everyone with Role <b>AV teacher</b> at the game’s school in ' + staff + '. Students show as first name and last initial; a teacher’s reply comes to you.</p>';
    const fields = '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-change="weeklySetting" data-k="Pickup Email" data-fid="pk-on"' + (o.on ? ' checked' : '') + dis + '> Email the AV teachers each week</label>' +
      '<div class="grid-2">' + sel('Day', 'Pickup Email Day', 'pk-day', C.WEEKDAY_NAMES.map(d => [d, d]), o.dayName) +
      sel('Hour', 'Pickup Email Hour', 'pk-hour', hours, String(o.hour), 'It goes within the hour; Google picks the minute') + '</div>' +
      '<div class="stack" style="gap:4px;margin-top:8px"><label class="check"><input type="checkbox" data-change="weeklySetting" data-k="Pickup Email Late" data-fid="pk-late"' + (o.late ? ' checked' : '') + dis + '> Overdue kits <span class="muted" style="font-weight:400">List late kits in the weekly email, and email the teachers once when a kit from their school is late (not 9 PM–6 AM)</span></label>' +
      '<label class="check"><input type="checkbox" data-change="weeklySetting" data-k="Pickup Email Copy Me" data-fid="pk-copy"' + (o.copy ? ' checked' : '') + dis + '> Copy me <span class="muted" style="font-weight:400">Cc you on every email to the teachers. Your weekly email lists the pickups either way</span></label></div>';
    const buttons = '<div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" data-act="pickupPreview">' + icon('eye') + 'Preview</button>' +
      '<button class="btn sm" data-act="pickupTest"' + (App.tmp.pickupBusy ? BUSY.attr(1) : App.readOnly() ? ' disabled' : '') + '>' + icon('mail') + (App.tmp.pickupBusy ? 'Sending…' : 'Send me a test') + '</button></div>' +
      (pend ? '<div class="note warn" style="margin-top:12px">Save to put these changes into the schedule. Send me a test uses what is saved.</div>' : '');
    return IND.panel('AV teachers’ email', 'Each week, the students who will stop by each school’s AV room for a camera kit', status + buttons) +
      IND.panel('This week', 'What would go out now, by school', week) + IND.panel('When and what', 'Saving re-makes its schedule in Google', fields);
  },
  /** Q-103 (his Dec 10 words: "automate sending out reminders to them at least 3 days before their event"): the filmer reminders.
   * Core.indRemindPlan picks who; the server sends once a day (gas/Weekly.gs indRemindRun_). Off until he ticks it (hard rule 7). */
  remind() {
    const M = App.M, S = M.settings, o = C.indRemindOptions(S), saved = C.indRemindOptions(C.settingsMap(Store.base)), st = App.tmp.indRemind, dis = App.readOnly() ? ' disabled' : '';
    if (!st && !App.tmp.indRemindAsk && !SetFind.building) { App.tmp.indRemindAsk = true; setTimeout(() => Act.indRemindCheck(), 0); }
    const pend = C.IND_REMIND_KEYS.some(k => Store.pending.has('Settings\u0001' + k));
    const hours = []; for (let h = 5; h <= 21; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    let status = '';
    if (!st) status = BUSY.line('Checking the schedule…');
    else if (st.error) status = '<div class="note warn">Couldn’t read the schedule: ' + esc(st.error) + '</div>';
    else {
      const L = st.last, kv = [[pend ? 'Saved schedule' : 'Status', st.on ? '<span class="tag ok">On</span> ' + esc('Every day, ' + C.hourRange(saved.hour) + ', ' + plural(saved.days, 'day') + ' before each game') : '<span class="tag outline">Off</span> <span class="muted" style="font-size:13px">Tick “Email each filmer before their game” below to turn it on.</span>']];
      if (st.on && st.next) kv.push(['Next', esc(C.fmtDate(st.next.slice(0, 10)) + ', ' + C.hourRange(+st.next.slice(11, 13)))]);
      if (L) kv.push([L.kind === 'test' ? 'Last test' : 'Last run', L.ok ? esc(at(L.at)) + ' · ' + esc(L.message || '') : '<span class="tag bad">Failed</span> ' + esc(at(L.at))]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (L && !L.ok ? '<div class="note bad" style="margin-top:12px">' + esc(L.message) + '</div>' : '') + (st.fixed ? '<div class="note" style="margin-top:12px">' + esc(st.fixed) + '</div>' : '');
    }
    const plan = C.indRemindPlan(M, {}, o);
    const next = plan.length ? '<p style="margin:0" data-fid="remind-next">' + esc(plural(plan.length, 'student')) + ' would get one now: ' + esc(plan.map(p => p.name + ' (' + C.fmtDate(p.date) + ')').join(', ')) + '.</p>' :
      '<p style="margin:0" data-fid="remind-next">Nobody would get one now: no student holds a game in the next ' + esc(plural(o.days, 'day')) + ' who hasn’t had a reminder.</p>';
    const who = next + '<p class="muted" style="margin:12px 0 0;font-size:13px">One email per student per game, from you to you with the student’s school email on Bcc' + (o.personal ? ' (and their personal email)' : '') + '. A substitute waiting for you to confirm gets nothing until you do. A game that moves after its reminder gets <b>Email the new time…</b> on Today › Needs you, not a second reminder.</p>';
    const fields = '<label class="check" style="margin-bottom:12px"><input type="checkbox" data-change="weeklySetting" data-k="Filmer Reminder" data-fid="ir-on"' + (o.on ? ' checked' : '') + dis + '> Email each filmer before their game</label>' +
      '<div class="grid-2"><label class="field">Days before <span class="hint">How many days before the game it goes (1–14). Blank = 3</span><input class="inp" type="number" min="1" max="14" step="1" placeholder="3" value="' + esc(S['Filmer Reminder Days'] || '') + '" data-change="weeklySetting" data-k="Filmer Reminder Days" data-fid="ir-days"' + dis + '></label>' +
      '<label class="field">Hour <span class="hint">It goes within the hour; Google picks the minute</span><select class="sel" data-change="weeklySetting" data-k="Filmer Reminder Hour" data-fid="ir-hour"' + dis + '>' + hours.map(([v, l]) => opt(v, l, String(o.hour))).join('') + '</select></label></div>' +
      '<div class="stack" style="gap:4px;margin-top:8px"><label class="check"><input type="checkbox" data-change="weeklySetting" data-k="Filmer Reminder Personal" data-fid="ir-personal"' + (o.personal ? ' checked' : '') + dis + '> Also personal emails <span class="muted" style="font-weight:400">School emails always; personal ones only if ticked</span></label></div>' +
      '<label class="field" style="margin-top:8px">Subject<input class="inp" value="' + esc(o.subject) + '" data-change="weeklySetting" data-k="Filmer Reminder Subject" data-fid="ir-subject"' + dis + '></label>' +
      '<label class="field" style="margin-top:8px">Message <span class="hint">{name} the student’s first name; {game} the game; {when} its day and start time; {day} its day; {arrive} when to be there and until when; {pickup} the camera kit pickup; {trip} on a school-day game, whether they’re on the field trip; {program} the program name</span><textarea class="inp" rows="8" data-change="weeklySetting" data-k="Filmer Reminder Message" data-fid="ir-message"' + dis + '>' + esc(o.message) + '</textarea></label>';
    const buttons = '<div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" data-act="indRemindPreview">' + icon('eye') + 'Preview</button>' +
      '<button class="btn sm" data-act="indRemindTest"' + (App.tmp.indRemindBusy ? BUSY.attr(1) : App.readOnly() ? ' disabled' : '') + '>' + icon('mail') + (App.tmp.indRemindBusy ? 'Sending…' : 'Send me a test') + '</button></div>' +
      (pend ? '<div class="note warn" style="margin-top:12px">Save to put these changes into the schedule. Send me a test uses what is saved.</div>' : '');
    return IND.panel('Filmer reminders', 'An email to each student a few days before the game they signed up to film', status + buttons) +
      IND.panel('Next run', 'Who would get one now', who) + IND.panel('When and what', 'Saving re-makes its schedule in Google', fields);
  },
  forms() { return IND.panel('Forms', 'the equipment form and the sign-up sheet for ' + esc(App.viewYear) + '; every form is in Settings › General › Drive and forms', FH.own('ind')); }
};

Object.assign(Act, {
  /** 2.83.1 (Fix now #4, IH-1): It's handled on an Independent flag: the same tick as its To-do item (To-do Log, Done), with Undo. */
  indFlagHandled(el) {
    const item = el.dataset.item, f = C.equipStatus(App.M).flags.find(x => C.equipItem(x) === item); if (!f || App.readOnly()) return;
    const n = Store.commit('Handled: ' + f.text, tx => tx.put('To-do Log', { 'School Year': App.viewYear, Item: item, 'Due Date': C.dayOf(App.M.now), State: 'Done', 'Done At': App.now(), Notes: 'It’s handled (Independent › Overview)' }));
    if (n) UI.toast('Handled: it leaves Needs you and the badge. Save to keep it.', '', 7000, { label: 'Undo' });
  },
  /* Q-103: Settings › Independent › Filmer reminders */
  async indRemindCheck() {
    try { App.tmp.indRemind = await Api.indRemindState(); } catch (e) { App.tmp.indRemind = { error: e.message || String(e) }; }
    App.tmp.indRemindAsk = false;
    if (App.ui.tab === 'i-setup' && App.ui.iSetup === 'remind') UI.render();
  },
  /** Each reminder as it would go now, with what's on screen. Sends nothing. */
  indRemindPreview() {
    const plan = C.indRemindPlan(App.M, {});
    const body = plan.length ? plan.map(p => '<div class="stack" style="gap:8px" data-remind-mail="' + esc(p.key) + '"><dl class="kv"><dt>To</dt><dd>' + esc(p.name) + ' (Bcc), you in To</dd><dt>Subject</dt><dd>' + esc(p.subject) + '</dd></dl><div class="we-mail" style="white-space:pre-wrap">' + esc(p.text) + '</div></div>').join('<hr>') :
      '<p>Nobody would get a reminder now. Here is how one reads, for the next game someone holds:</p>' + (() => { const ev = App.M.events.filter(e => e.independent && e.offered && !e.cancelled && e.signup && e.date > App.M.now.slice(0, 10)).sort((a, b) => a.date.localeCompare(b.date))[0], h = ev && C.signupHolder(App.M, ev.signup); if (!h || !App.M.studentByKey[h.student]) return '<p class="muted">No game still to come has a student on it yet.</p>'; const m = C.indRemindMail(App.M, ev, h); return '<dl class="kv"><dt>Subject</dt><dd>' + esc(m.subject) + '</dd></dl><div class="we-mail" style="white-space:pre-wrap" data-remind-mail="sample">' + esc(m.text) + '</div>'; })();
    UI.modal('<div class="modal-h"><div class="modal-t">Preview: the filmer reminders</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-fid="remind-mails">' + body + '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  async indRemindTest() {
    if (C.IND_REMIND_KEYS.some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: the test uses what is saved.', 'err'); return; }
    App.tmp.indRemindBusy = true; UI.render();
    try {
      const r = await Api.indRemind({ kind: 'test' });
      App.tmp.indRemind = r; App.tmp.indRemindBusy = false; UI.render();
      if (r.preview) Act.indRemindPreview();
      UI.toast(r.message);
    } catch (e) { App.tmp.indRemindBusy = false; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  /* 2.58.0 (R-82): Independent › Setup › AV teachers' email */
  async pickupCheck() {
    try { App.tmp.pickup = await Api.pickupState(); } catch (e) { App.tmp.pickup = { error: e.message || String(e) }; }
    App.tmp.pickupAsk = false;
    if (App.ui.tab === 'i-setup' && App.ui.iSetup === 'pickup') UI.render();
  },
  /** Each school's email as it would go now, with what's on screen. Sends nothing. */
  /** 2.83.1 (Fix now #12, CS-11): el.dataset.from previews another week (the next one with a pickup). */
  pickupPreview(el) { const from = el && el.dataset && C.isDate(el.dataset.from) ? el.dataset.from : ''; Act.pickupShow(C.pickupPlan(App.M, from ? { from } : {}), from ? 'Preview: the AV teachers’ email for the week of ' + C.fmtDate(from) : 'Preview of this week’s AV teachers’ email'); },
  /** The first week (from tomorrow, up to 20 weeks out) that would send an AV teacher an email, or ''. */
  pickupNextWeek(plan) {
    for (let i = 1; i <= 20; i++) { const d = C.addDays(plan.from, 7 * i), p = C.pickupPlan(App.M, { from: d }); if (p.schools.some(m => !m.skip)) return d; }
    return '';
  },
  pickupShow(plan, title) {
    const mails = plan.schools.filter(m => !m.skip), next = mails.length ? '' : Act.pickupNextWeek(plan);
    const body = mails.length ? mails.map(m => '<div class="stack" style="gap:8px" data-pickup-mail="' + esc(m.school) + '"><dl class="kv"><dt>To</dt><dd>' + (m.teachers.length ? esc(m.teachers.map(t => t.name || t.email).join(', ')) : '<span class="tag warn">Nobody: no AV teacher on file</span>') + '</dd><dt>Subject</dt><dd>' + esc(m.subject) + '</dd></dl><div class="we-mail">' + m.html + '</div></div>').join('<hr>') :
      '<p>No kit pickups and no late kits from ' + esc(C.fmtDate(plan.from)) + ' to ' + esc(C.fmtDate(plan.to)) + ', so no AV teacher would get an email that week.</p>' +
      (next ? '<div class="row"><button class="btn primary" data-act="pickupPreview" data-from="' + esc(next) + '" data-fid="pickup-next" style="white-space:normal;height:auto;padding:8px 12px;text-align:left">Preview the week of ' + esc(C.fmtDate(next)) + ' (the next one with a pickup)</button></div>' : '<p class="muted">No week in the next 20 has a kit pickup yet.</p>');
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-fid="pickup-mails">' + body + '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  async pickupTest() {
    if (C.PICKUP_KEYS.some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: the test uses what is saved.', 'err'); return; }
    App.tmp.pickupBusy = true; UI.render();
    try {
      const r = await Api.pickup({ kind: 'test' });
      App.tmp.pickup = r; App.tmp.pickupBusy = false; UI.render();
      if (r.plan) Act.pickupShow(r.plan, 'Test: the AV teachers’ email (preview)');
      UI.toast(r.message);
    } catch (e) { App.tmp.pickupBusy = false; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  },
  /** 2.33.0 (R-40): Tell students about new games — the message, ready to copy for ParentSquare or to email the students who can film (Bcc).
   * Copying or sending it ticks the To-do item, which records the games as told. */
  async newGamesOpen() {
    const reuse = Compose.take('New games');  // verification: taken before any wait, so Tell people › Sent › Reuse's text survives the sheet update
    let M = App.M, ng = C.newGames(M);
    if (!ng.games.length) { App.tmp.reuseMsg = null; UI.toast('No new games to tell students about: every offered game is already in a message you sent or copied.'); return; }
    // QA: students are told to sign up, so the games must be on the sheet first: save, then update the sign-up sheet (it otherwise waits for the hourly sync).
    if (!App.readOnly()) {
      if (Store.pending.size) { if (!await UI.confirm('Save and update the sign-up sheet first?', 'The message tells students to sign up, so the new games go on the sign-up sheet first. Your unsaved changes are saved too.', 'Save and update')) { App.tmp.reuseMsg = null; return; } await App.save(); if (Store.pending.size) { App.tmp.reuseMsg = null; return; } }
      UI.toast('Putting the games on the sign-up sheet…', '', 4000);
      try { const res = await Api.signupSheet({ action: 'update' }); if (res && res.db) { Store.rebase(res.db, res.revision); App.rebuild(); } }
      catch (e) { App.tmp.reuseMsg = null; UI.toast('The sign-up sheet couldn’t be updated, so the message waits: ' + (e.message || e), 'err', 9000); return; }
      M = App.M; ng = C.newGames(M); if (!ng.games.length) { App.tmp.reuseMsg = null; return; }
    }
    const body = C.newGamesBody(M, ng.games), students = C.clearedStudents(M).map(s => s.key), n = ng.games.length;
    Compose.open({ purpose: 'New games', month: '', since: '9999', reuse, title: C.newGamesTitle(n, ng.first).replace(' to sign up for', ''), body, students,
      copy: 'Copy for ParentSquare', email: students.length ? 'Email the students who can film' : '',
      defaults: { subject: (ng.first ? 'Games to film' : 'New games to film') + ': sign up', intro: (ng.first ? (n === 1 ? 'This game is on the sign-up sheet.' : 'These games are on the sign-up sheet.') : n === 1 ? 'A new game is on the sign-up sheet.' : 'New games are on the sign-up sheet.') + (n === 1 ? ' Put your name on it if you want to film it:' : ' Put your name on the ones you want to film:'), closing: '' },
      after: action => { Act._newGamesTold(ng, action); return undefined; } });
  },
  /** Q-101 (his Dec 10 words): "the game moved after they signed up: tell them the new time" emails them. The message box with only that
   * student (school email, on Bcc, him in To: the team-email rule); nothing goes until he presses Send. Sending ticks the To-do's
   * "Tell … the new time", so the row leaves the list. */
  indMovedEmail(el) {
    if (App.readOnly()) return;
    const m = C.indMovedMail(App.M, el.dataset.key); if (!m) { UI.render(); return; }
    Compose.open({ purpose: 'Students', month: '', since: '9999', title: 'Email ' + m.name + ' the new time', body: null, students: [m.student], copy: '', email: 'Email the new time',
      defaults: { subject: m.subject, intro: m.intro, closing: '' }, after: action => { if (action === 'Emailed') Act._movedTold(m); return undefined; } });
  },
  _movedTold(m) {
    const due = App.M.now.slice(0, 10), had = it => (Store.work['To-do Log'] || []).some(r => String(r['School Year']) === App.viewYear && String(r.Item) === it);
    const xs = (m.items || [m.item]).filter(it => !had(it)).map(it => ({ item: it, due, byItem: true })); if (!xs.length) return;
    const autosave = App.busy && Store.pendingList().every(p => p.table === 'Messages');  // as _newGamesTold: the message's own save is under way, so this tick saves too
    Store.commit('Emailed: ' + m.name + ' the new time', tx => xs.forEach(x => Act._todoLog(tx, x, 'Done')), { noRender: true });
    const c = App.tmp.compose; if (c) c.redraw = true; else UI.render();
    UI.renderMast();
    if (autosave && !App.readOnly()) (async () => { for (let i = 0; i < 100 && App.busy; i++) await new Promise(r => setTimeout(r, 150)); if (Store.pending.size) App.save(); })();
  },
  _newGamesTold(ng, action) {
    const x = { item: ng.item, due: App.M.now.slice(0, 10), key: ng.keys.join(','), byItem: true };
    if ((Store.work['To-do Log'] || []).some(r => String(r['School Year']) === App.viewYear && String(r.Item) === x.item && String(r.Notes || ''))) return;  // already recorded (a row with no games, from the preview's scenarios, is written again)
    const autosave = App.busy && Store.pendingList().every(p => p.table === 'Messages');  // the message's own save is under way and nothing else was waiting: this tick saves too
    Store.commit((action === 'Emailed' ? 'Emailed' : 'Copied') + ': ' + plural(ng.keys.length, 'new game'), tx => Act._todoLog(tx, x, 'Done'), { noRender: true });
    const c = App.tmp.compose; if (c) c.redraw = true; else UI.render();
    UI.renderMast();
    if (autosave && !App.readOnly()) (async () => { for (let i = 0; i < 100 && App.busy; i++) await new Promise(r => setTimeout(r, 150)); if (Store.pending.size) App.save(); })();
  },
  iSetup(el) { App.ui.iSetup = el.dataset.v; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  eqWho(el) { App.ui.eqWho = el.value; App.persistUI(); UI.render(); },
  /** Independent › Setup › Equipment form › the three timings (decision 492). */
  eqTiming(el) {
    const k = el.dataset.k, def = C.EQUIP_TIMINGS[k], v = el.value === '' ? def : Math.round(Number(el.value));
    const ok = v >= (k === 'Equipment Camera Out Days' ? 0 : 1) && v <= (k === 'Equipment Offload Hours' ? 336 : 14);
    if (!ok) { UI.toast(k === 'Equipment Offload Hours' ? 'Type 1 to 336 hours.' : k === 'Equipment Camera Out Days' ? 'Type 0 to 14 days.' : 'Type 1 to 14 school days.', 'err'); UI.render(true); return; }
    Act._setting(k, v === def ? '' : String(v));
  },
  sdayOn(el) { Act._setting('School Day Note Shown', el.checked ? '' : 'No'); },
  /** 2.22.0 (decision 639): which dates clear a student. All three = blank; none = "none". */
  indClearDate(el) {
    const c = C.indClearing(App.M.settings), on = c.dates.filter(d => d !== el.dataset.d).concat(el.checked ? [el.dataset.d] : []);
    const names = C.IND_CLEAR_DATES.filter(d => on.indexOf(d[0]) >= 0).map(d => d[1]);
    Act._settingDflt(C.IND_DATES_KEY, names.length ? names.join(', ') : 'none', names.length === 3, 'Change which dates clear a student');
  },
  /** 2.37.0 (R-47, decision 1052): a tick on Independent › Students writes only what differs from its date (Yes, No or blank). */
  indTick(el) {
    const M = App.M, st = M.studentByKey[el.dataset.key], id = el.dataset.d, col = (C.IND_CLEAR_COLS[id] || [])[1]; if (!st || !col) return;
    const v = C.indMarkFor(M, st, id, el.checked), lab = C.IND_CLEAR_DATES.find(x => x[0] === id)[1];
    Store.commit((el.checked ? 'Tick ' : 'Untick ') + lab + ': ' + st.name, tx => tx.patch('Students', st.key, { [col]: v }));
  },
  indPaper(el) {
    const st = App.M.studentByKey[el.dataset.key]; if (!st) return;
    // bug-check (decision 1067): a copy added after you unticked Agreement signed ticks it again
    Store.commit((el.checked ? 'Paper copy on file: ' : 'No paper copy: ') + st.name, tx => tx.patch('Students', st.key, Object.assign({ 'Agreement Paper': el.checked }, el.checked && st.marks.agreement === 'No' ? { 'Agreement Done': '' } : {})));
  },
  // R-45 part 3b: Attach… is in the copy's … now, so the file box is found by its student (it stays in the row)
  indAgreeAttach(el) { const i = document.querySelector('#main input[type="file"][data-change="indAgreeFile"][data-key="' + cssv(el.dataset.key) + '"]'); if (i) i.click(); },
  indCopyMenu(el) { Views['i-students'].copyMenu(el); },
  /** 2.37.0 (decisions 1054, 1055): a PDF or photo from this computer goes to PiRaiders › Independent agreements; the link is an unsaved change. */
  async indAgreeFile(el) {
    const f = el.files && el.files[0], st = App.M.studentByKey[el.dataset.key]; el.value = ''; if (!f || !st) return;
    if (f.size > C.AGREE_MAX) { UI.toast('That file is over 10 MB. Scan it smaller or save it as a PDF.', 'err'); return; }
    const ext = (/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1], byExt = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', gif: 'image/gif' };
    const mime = C.AGREE_MIMES[f.type] ? f.type : byExt[String(ext || '').toLowerCase()] || '';  // bug-check: Windows often gives a HEIC photo no type
    if (!C.AGREE_MIMES[mime]) { UI.toast('Attach a PDF or a photo (JPG, PNG, HEIC).', 'err'); return; }
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    Act._agreeSave(st, { student: st.key, mime, data: btoa(bin) });
  },
  /** 2.37.0 (decision 1056): a file already in Drive: moved into the folder (yours) or copied there (someone else's). */
  async indAgreeLink(el) {
    const st = App.M.studentByKey[el.dataset.key]; if (!st) return;
    const url = await UI.prompt('Link a Drive file', 'Paste the link of ' + st.name + '’s signed agreement in Google Drive. It goes in PiRaiders › Independent agreements: moved there if it’s yours, copied there if someone shared it with you.', '', 'Link it');
    if (url === null || url === undefined) return;
    if (!C.driveFileId(url)) { UI.toast('That isn’t a Google Drive file link.', 'err'); return; }
    Act._agreeSave(st, { student: st.key, url: String(url).trim() });
  },
  async _agreeSave(st, p) {
    const wait = UI.toast('Saving ' + st.name + '’s agreement…', '', 20000);
    let r; try { r = await Api.agreementSave(p); } catch (e) { r = { message: String(e.message || e) }; } finally { if (wait) wait.remove(); }
    if (!r || !r.id) { UI.toast((r && r.message) || 'The agreement wasn’t saved.', 'err', 9000); return; }
    const cur = App.M.studentByKey[st.key] || st;
    UI.focusSoon('[data-fid="su-' + cssv(st.key) + '-open"]');  // B-07: the cursor lands on the new Open, where Link… or Attach… was
    Store.commit('Agreement copy: ' + st.name, tx => tx.patch('Students', st.key, Object.assign({ 'Agreement File ID': r.id, 'Agreement File Name': r.name || '' }, cur.marks && cur.marks.agreement === 'No' ? { 'Agreement Done': '' } : {})));  // decision 1067
    UI.toast((r.copied ? 'Copied into ' : r.moved ? 'Moved into ' : 'Saved in ') + (r.where || C.AGREE_FOLDER) + '. Save to keep the link.' + (r.wasShared ? ' The file you linked is shared with other people, so a private copy was made; the original stays where it is.' : ''), '', 9000);
  },
  indAgreeOpen(el) {
    const st = App.M.studentByKey[el.dataset.key]; if (!st || !st.agreeFile) return;
    if (Api.demo) { UI.toast('Preview: there’s no real file here. In the app, Open shows your copy in Google Drive.'); return; }
    window.open('https://drive.google.com/file/d/' + encodeURIComponent(st.agreeFile) + '/view', '_blank', 'noopener');
  },
  /** 2.37.0 (decision 1058): Remove only takes the link off; the file stays in Drive. */
  indAgreeRemove(el) {
    const st = App.M.studentByKey[el.dataset.key]; if (!st) return;
    UI.closePop(); UI.focusSoon('[data-fid="su-' + cssv(st.key) + '-more"]');  // B-07; R-45 part 3b: the cursor lands back on the row's …
    Store.commit('Remove the agreement copy: ' + st.name, tx => tx.patch('Students', st.key, { 'Agreement File ID': '', 'Agreement File Name': '' }));
    UI.toast('The link is off. The file stays in Google Drive.');
  },
  /** 2.22.0 (decision 643): footage folder name parts. All five = blank. */
  indFolderPart(el) {
    const on = C.footageParts(App.M.settings).filter(p => p !== el.dataset.p).concat(el.checked ? [el.dataset.p] : []), keep = C.FOOTAGE_PARTS.filter(p => on.indexOf(p[0]) >= 0).map(p => p[0]);
    if (!keep.length) { UI.toast('Keep at least one part.', 'err'); UI.render(true); return; }
    Act._settingDflt('Footage Folder Parts', keep.join(', '), keep.length === 5, 'Change footage folder names');
  },
  /** 2.22.0 (decision 641): what's in each kit, one per line. */
  eqItems(el) {
    const l = String(el.value || '').split(/\n+/).map(x => C.cleanText(x).replace(/,/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
    if (!l.length) { UI.toast('List at least one item.', 'err'); UI.render(true); return; }
    Act._settingDflt('Equipment Kit Items', l.join('\\n'), l.join('\n') === C.equipItems({ settings: {} }).join('\n'), 'Change the kit’s items');
  },
  /** 2.22.0 (decision 642): an equipment page's instructions; blank = the usual words. */
  eqText(el) { const v = el.value.replace(/\r\n/g, '\n').trim(); Act._settingDflt(el.dataset.k, v.replace(/\n/g, '\\n'), v === ''); }
});

/* 2.51.1 (his Nov 3 notes): the equipment form's lists as list editors (LED in view-lists.js). */
LED.defs.kits = {
  noun: 'kit', ph: 'Add a kit (MC 5)',
  o: { noComma: true, max: 30, min: 1, what: 'kit', same: (a, b) => C.invKitNorm(a) === C.invKitNorm(b) },
  get: M => C.equipList(M, 'Equipment Kits'),
  extra(M, kit) {
    const its = C.invKitItems(M, kit), out = C.equipKitsOut(M).find(x => C.invKitNorm(x.kit) === C.invKitNorm(kit)), ro = App.readOnly();
    const outT = out ? ' <span class="warn-t" style="font-size:13px">out with ' + esc(out.student ? C.invWho(M, out.student) : 'someone') + '</span>' : '';
    if (its.length) return '<span class="led-tags">' + its.slice(0, 6).map(it => '<span class="tag outline">' + esc(it.tag || it.name) + '</span>').join('') + (its.length > 6 ? '<span class="muted">+' + (its.length - 6) + '</span>' : '') + '</span>' +
      '<button class="btn xs ghost" data-act="invKitGo" data-kit="' + esc(kit) + '">' + plural(its.length, 'item') + '</button>' + outT;
    const isNew = C.invNewKits(M).some(k => C.invKitNorm(k) === C.invKitNorm(kit));
    return '<span class="muted" style="font-size:13px">' + (isNew ? 'Nothing in Inventory yet: the usual checklist' : 'Only retired items: the usual checklist') + '</span>' +
      (isNew && !ro ? '<button class="btn xs" data-act="invStarter" data-kit="' + esc(kit) + '" data-fid="eq-setup-' + esc(C.invKitCode(kit)) + '">Set up its items…</button>' : '') + outT;
  },
  async save(list, r) {
    const M = App.M, from = r.from, ops = r.op === 'set' ? C.invKitRenameOps(M, from, r.to) : [];
    if (r.op === 'del') {
      const n = C.invItems(M).filter(it => it.kit && C.invKitNorm(it.kit) === C.invKitNorm(from)).length;
      if (n && !await UI.confirm('Remove ' + from + ' from the form?', from + ' has ' + plural(n, 'item') + ' in Inventory. They stay there under “' + from + '”, marked “not a kit on the equipment form”, until you add the kit back or change their kit.', 'Remove it')) { UI.render(true); return; }
    }
    const label = r.op === 'set' ? 'Rename kit ' + from + ' to ' + r.to : r.op === 'add' ? 'Add kit ' + r.to : r.op === 'del' ? 'Remove kit ' + from + ' from the form' : 'Change the kits’ order';
    Store.commit(label, tx => {
      const v = list.join(', ');
      if (tx.get('Settings', 'Equipment Kits')) tx.patch('Settings', 'Equipment Kits', { Value: v }); else tx.put('Settings', { Setting: 'Equipment Kits', Value: v, Notes: '' });
      ops.forEach(o => tx.patch(o.table, o.key, o.patch));
    });
    if (ops.length) UI.toast(plural(ops.length, 'Inventory item') + ' moved to ' + r.to + ' (their tags stay).');
  }
};
LED.defs.staff = {
  noun: 'staff member', ph: 'Add a name (Staff member)',
  o: { noComma: true, max: 40, min: 1, what: 'name' },
  get: M => C.equipList(M, 'Equipment Staff'),
  save(list) { Act._setting('Equipment Staff', list.join(', '), 'Change the staff on the equipment form'); }
};
LED.defs.checklist = {
  noun: 'checklist item', ph: 'Add an item (Lens cloth)',
  o: { noComma: true, max: 60, min: 1, what: 'item' },
  get: M => C.equipItems(M),
  save(list) { Act._settingDflt('Equipment Kit Items', list.join('\\n'), list.join('\n') === C.equipItems({ settings: {} }).join('\n'), 'Change the usual checklist'); }
};

/* R-155 part 1 (3313–3320): Look now in the Drop Off folder; Not this game on a game's drop-off; Undo on Today's "placed by the app" line.
 * A drop-off taken off its game waits in To place (part 2 lists them), with its game as the guess. One change, one Undo, the one save model. */
Object.assign(Act, {
  async dropLook() {
    if (App.tmp.dropBusy) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    App.tmp.dropBusy = true; UI.render();
    try {
      const res = await Api.dropLook({ year: App.viewYear });
      if (res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped && dropped.length) UI.conflictDialog([], dropped); }
      UI.toast(res.message || 'Looked.', res.placed ? 'ok' : '', 8000);
    } catch (e) { UI.toast('Couldn’t look in the Drop Off folder: ' + (e.message || e), 'err', 10000); }
    finally { App.tmp.dropBusy = false; UI.render(); }
  },
  /** R-182 (3918): the names (first name and last initial) of the students the app's Drop Off is shared with; addresses stay on the server. */
  dropWho() {
    const M = App.M, L = C.dropShareList(M, C.contactDomain(M.settings));
    UI.modal('<div class="modal-h"><div class="modal-t">Who can upload to the Drop Off</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-fid="drop-who-list"><p style="margin:0">' + esc(plural(L.names.length, 'student')) + ' on People this year, by their school email. The app checks it once a day.</p>' +
      (L.names.length ? '<p style="margin:0">' + esc(L.names.join(', ')) + '</p>' : '') +
      (L.off.length ? '<p class="warn-t" style="margin:0">No school email on file, so they can’t upload: ' + esc(L.off.join(', ')) + '. Fix it in People › Roster.</p>' : '') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>');
  },
  async dropShare() {
    if (App.tmp.dropShareBusy) return;
    App.tmp.dropShareBusy = true; UI.render();
    try {
      const res = await Api.dropShare({});
      if (res.db) { const dropped = Store.rebase(res.db, res.revision); App.rebuild(); if (dropped && dropped.length) UI.conflictDialog([], dropped); }
      UI.toast(res.message || 'Checked.', '', 8000);
    } catch (e) { UI.toast('Couldn’t check who can upload: ' + (e.message || e), 'err', 10000); }
    finally { App.tmp.dropShareBusy = false; UI.render(); }
  },
  dropNotThis(el) {
    const M = App.M, d = (M.drops || []).find(x => x.key === el.dataset.key); if (!d || App.readOnly()) return;
    const ev = M.eventByKey[d.event];
    Store.commit('Not this game: ' + d.name, tx => tx.patch(C.DROP_TAB, d.key, C.dropUnplacePatch(d)));
    UI.toast('Removed from ' + (ev ? C.fmtDate(ev.date) + ' ' + ev.name : 'the game') + '. It waits for you to place it.', '', 7000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  },
  dropUndo() {
    const M = App.M, list = C.dropPlacedRecently(M); if (!list.length || App.readOnly()) return;
    Store.commit('Undo ' + plural(list.length, 'drop-off') + ' placed by the app', tx => list.forEach(d => tx.patch(C.DROP_TAB, d.key, C.dropUnplacePatch(d))));
    UI.toast(plural(list.length, 'drop-off') + ' removed from ' + (list.length === 1 ? 'its game' : 'their games') + '. They wait for you to place them.', '', 7000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  },
  dropOpen() { UI.toast('In the app this opens the folder in Google Drive (the preview’s drop-offs are made up).', '', 6000); },
  /* R-156 part 2 (row 9m): Tidy up the Drop Off…. The window lists what would move (Core.dropTidyPlan), he ticks, then the page asks the
   * server for one row at a time (Api.dropTidy) and shows how far it is, with Stop. Nothing runs when the page is closed: a stop leaves
   * the journal, and How it looks offers Finish and Undo what moved. */
  dropTidyOpen() {
    const M = App.M, plan = C.dropTidyPlan(M); if (App.readOnly() || App.tmp.dropTidyRun || (!plan.rows.length && !C.dropScanUnits(M).length) || !C.dropTidySum(IND.dropTidyJ()).settled) { UI.render(); return; }
    // Q-013: first the scan (clip names and sizes, a few folders a call); the rows can change with it, so ticks wait until it is read.
    App.tmp.dropScan = { year: M.year, at: 0, total: C.dropScanUnits(M).length, groups: {}, doubles: [], done: false, err: '' };
    App.tmp.dropTidyPick = new Set();
    Act._dropTidyDraw();
    return Act._dropTidyScan(App.tmp.dropScan);
  },
  /** Q-013: reads the Drop Off's clip names while the window is open; stops when it closes. Then ticks what the plan is sure of. */
  async _dropTidyScan(sc) {
    while (!sc.done && !sc.err) {
      let r; try { r = await Api.dropTidy({ act: 'scan', at: sc.at }); } catch (e) { r = { error: e.message || String(e) }; }
      if (App.tmp.dropScan !== sc || !document.querySelector('[data-drop-tidy-scan]')) { if (App.tmp.dropScan === sc) App.tmp.dropScan = null; return; }  // the window closed
      if (r.error || !r.scan) { sc.err = r.error || 'no answer'; break; }
      Object.assign(sc.groups, r.scan.groups || {}); sc.doubles = sc.doubles.concat(r.scan.doubles || []); sc.at = r.scan.at; sc.total = r.scan.total; sc.done = !!r.done;
      if (!sc.done) Act._dropTidyDraw();
    }
    App.tmp.dropTidyPick = new Set(C.dropTidyPlan(App.M, sc).rows.filter(x => x.tick).map(x => x.key));
    Act._dropTidyDraw();
  },
  _dropTidyDraw() {
    const M = App.M, sc = App.tmp.dropScan, reading = !!(sc && !sc.done && !sc.err), plan = C.dropTidyPlan(M, sc), pick = App.tmp.dropTidyPick || new Set(), ticked = plan.rows.filter(r => r.tick && pick.has(r.key)), cnt = C.dropTidyCount(ticked);
    const n = k => plan.rows.filter(r => r.kind === k).length, clips = k => plan.rows.filter(r => r.kind === k).reduce((a, r) => a + r.files, 0);
    const counts = [n('file') ? plural(n('file'), 'game') + ' to file' : '', n('both') ? n('both') + ' to Both schools' : '', n('loose') ? plural(clips('loose'), 'loose clip') : '', n('highlight') ? plural(clips('highlight'), 'highlight clip') : '',
      plan.doubles.length ? plural(plan.doubles.length, 'clip') + ' there twice' : ''].filter(Boolean).join(' · ') || (reading ? 'Reading…' : 'Nothing to move');
    const scanLine = '<div data-drop-tidy-scan="' + (reading ? 'reading' : sc && sc.err ? 'error' : 'done') + '">' + (reading ? IMPW.wait('Reading clip names and sizes: ' + Math.min(sc.at, sc.total) + ' of ' + plural(sc.total, 'folder') + '…') :
      sc && sc.err ? '<p class="warn-t" style="margin:0;font-size:13px">Couldn’t read the clip names (' + esc(sc.err) + '). The list goes by the day clips were added; the same clip twice isn’t shown.</p>' : '') + '</div>';
    const rowH = r => '<label class="drop-tidy-row' + (r.tick ? '' : ' off') + '" data-drop-tidy-row="' + esc(r.key) + '"><input type="checkbox" data-change="dropTidyTick" data-key="' + esc(r.key) + '"' + (r.tick && pick.has(r.key) ? ' checked' : '') + (r.tick && !reading ? '' : ' disabled') + '>' +
      '<span class="grow"><b>' + esc(r.label) + '</b> <span class="muted">' + esc(r.note) + '</span><span class="hint">' + esc(r.from) + (r.toText ? ' → ' + esc(r.kind === 'file' ? 'PiRaiders › ' + M.year + ' › ' + r.toText : r.toText) : '') + (r.rename ? ', named “' + esc(r.rename) + '”' : '') +
      (r.looked ? ' · Looked at ' + esc(C.fmtDate(r.looked)) : '') + (r.owned && r.kind === 'file' ? ' · a student’s folder: if Drive won’t move it, Footage gets a shortcut' : '') + '</span>' + (r.why ? '<span class="warn-t" style="font-size:13px">Not ticked: ' + esc(r.why) + '</span>' : '') + '</span></label>';
    const sec = (k, t) => n(k) ? '<div class="drop-tidy-sec" data-drop-tidy-sec="' + esc(k) + '"><div class="drop-tidy-h">' + t + '</div>' + plan.rows.filter(r => r.kind === k).map(rowH).join('') + '</div>' : '';
    // Q-013 (3219): the same clip twice is listed only, with its folder; the app never moves or deletes either copy.
    const openF = id => /^demo-/.test(id) ? '<button class="linkish" data-act="dropOpen" data-id="' + esc(id) + '">Open in Drive</button>' : '<a href="https://drive.google.com/drive/folders/' + esc(id) + '" target="_blank" rel="noopener">Open in Drive</a>';
    const dbl = plan.doubles.length ? '<div class="drop-tidy-sec" data-drop-tidy-sec="doubles"><div class="drop-tidy-h">The same clip twice: listed only</div><p class="muted" style="margin:0;font-size:13px">Same name and size in one folder. The app never deletes a clip: open the folder and delete the extra copy yourself if you want the space.</p>' +
      plan.doubles.map(d => '<div class="drop-tidy-row" data-drop-tidy-double><span class="grow"><b>' + esc(d.name) + '</b> <span class="muted">' + esc(d.note) + '</span><span class="hint">' + esc(d.where) + '</span></span>' + openF(d.folder) + '</div>').join('') + '</div>' : '';
    UI.modal(IMPW.head('Tidy up the Drop Off') + '<div class="modal-b stack">' + '<p class="impw-counts" data-impw-counts style="margin:0"><b>' + esc(counts) + '</b></p>' +
      '<p class="muted" style="margin:0;font-size:13px">Nothing is opened. Folders and clips are moved, never copied or deleted; Undo puts them back where they were. Keep this page open while it moves (you can press Stop).</p>' +
      scanLine + sec('file', 'Looked at: file into PiRaiders › ' + esc(M.year) + ' › Footage') + sec('both', 'Two schools: into Both schools') + sec('loose', 'Loose clips: into that day’s game folder') +
      sec('highlight', 'Crew highlights: into the game’s Highlights folder') + dbl + '</div>' +
      IMPW.foot({ why: reading ? 'Reading clip names first…' : 'Tick a row to move it.', go: { act: 'dropTidyGo', fid: 'drop-tidy-go', label: cnt.text, disabled: reading || !ticked.length } }), { wide: true, tag: 'droptidy' });
  },
  dropTidyTick(el) { const p = App.tmp.dropTidyPick = App.tmp.dropTidyPick || new Set(); if (el.checked) p.add(el.dataset.key); else p.delete(el.dataset.key); Act._dropTidyDraw(); },
  async dropTidyGo() {
    const keys = Array.from(App.tmp.dropTidyPick || []), sc0 = App.tmp.dropScan; if (!keys.length || App.tmp.dropTidyRun || App.readOnly() || (sc0 && !sc0.done && !sc0.err)) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    App.tmp.dropTidyRun = { act: 'next', stop: false }; Act._dropTidyProgress('Starting…');
    const sc = App.tmp.dropScan;
    let r; try { r = await Api.dropTidy({ act: 'start', keys, scan: sc ? { groups: sc.groups } : null }); } catch (e) { r = { error: e.message || String(e) }; }
    if (r.error) { App.tmp.dropTidyRun = null; UI.closeModal(); UI.toast('Couldn’t start the tidy: ' + r.error, 'err', 10000); UI.render(); return; }
    App.tmp.dropTidy = r.tidy;
    return Act._dropTidyLoop('next');
  },
  dropTidyFinish() { if (!App.readOnly() && !App.tmp.dropTidyRun) return Act._dropTidyLoop('next'); },  // bug-check: never two loops at once
  dropTidyUndo() { if (!App.readOnly() && !App.tmp.dropTidyRun) return Act._dropTidyLoop('undo'); },
  dropTidyStop() { if (App.tmp.dropTidyRun) { App.tmp.dropTidyRun.stop = true; Act._dropTidyProgress('Stopping after this one…'); } },
  _dropTidyProgress(text) {
    const j = App.tmp.dropTidy, s = C.dropTidySum(j), run = App.tmp.dropTidyRun || {}, undo = run.act === 'undo';
    const cur = j && (j.items || []).filter(x => x.state === (undo ? 'undoing' : 'moving'))[0];
    const line = text || (undo ? 'Putting back ' + (s.undone + 1) + ' of ' + s.total : 'Moving ' + Math.min(s.total, s.moved + s.skipped + 1) + ' of ' + s.total) + (cur ? ': ' + cur.label : '') + '…';
    UI.modal(IMPW.head(undo ? 'Undo the tidy' : 'Tidy up the Drop Off', { busy: true }) + '<div class="modal-b stack"><div data-drop-tidy-progress>' + IMPW.wait(line) + '</div>' +
      '<p class="muted" style="margin:0;font-size:13px">Keep this page open. Stop finishes the one it’s on; the rest waits, and Settings › Independent › Drop-offs offers Finish and Undo what moved.</p></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="dropTidyStop" data-fid="drop-tidy-stop"' + (run.stop ? ' disabled' : '') + '>Stop</button></div>', { sticky: true, tag: 'droptidy' });
  },
  async _dropTidyLoop(act) {
    if (App.tmp.dropTidyRun && App.tmp.dropTidyRun.act !== act) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    const run = App.tmp.dropTidyRun = App.tmp.dropTidyRun || { act, stop: false }; run.act = act;
    let r = null, err = '';
    try {
      for (let i = 0; i < 2000; i++) {
        Act._dropTidyProgress();
        if (run.stop) break;
        r = await Api.dropTidy({ act });
        if (r.tidy) App.tmp.dropTidy = r.tidy;
        if (r.error) { err = r.error; break; }
        if (r.db) { const dropped = Store.rebase(r.db, r.revision); App.rebuild(); if (dropped && dropped.length) UI.conflictDialog([], dropped); }
        if (r.done) break;
      }
    } catch (e) { err = e.message || String(e); }
    App.tmp.dropTidyRun = null; UI.closeModal();
    const s = C.dropTidySum(App.tmp.dropTidy), what = [s.folders ? plural(s.folders, 'folder') : '', s.shortcuts ? plural(s.shortcuts, 'shortcut') : '', s.clips ? plural(s.clips, 'clip') : ''].filter(Boolean).join(', ') || 'nothing';
    const left = ((App.tmp.dropTidy || {}).items || []).filter(x => x.state === 'undone' && x.why);  // what an Undo couldn't put back
    if (err) UI.toast('The tidy stopped: ' + err + ' What moved is on its list: Finish or Undo what moved in Settings › Independent › Drop-offs.', 'err', 12000);
    else if (r && r.done && act === 'undo') UI.toast('Put back where ' + (s.undone === 1 ? 'it was' : 'they were') + ': ' + plural(s.undone, 'row') + '.' + (left.length ? ' Not all of it: ' + left.slice(0, 3).map(x => x.label + ' (' + x.why + ')').join('; ') + (left.length > 3 ? '; and ' + (left.length - 3) + ' more' : '') + '.' : ''), left.length ? 'err' : 'ok', left.length ? 15000 : 8000);
    else if (r && r.done) UI.toast('Moved ' + what + (s.skipped ? '; ' + s.skipped + ' stayed (see How it looks)' : '') + '.', 'ok', 10000, s.undoable ? { label: 'Undo', run: () => Act.dropTidyUndo() } : null);
    else UI.toast('Stopped: ' + s.moved + ' of ' + s.total + ' moved. Finish or Undo what moved in Settings › Independent › Drop-offs.', '', 10000);
    UI.render();
  },
  /* R-155 part 2 (To place): Place (the guess), Place on… (a window), … (Place on…, Open in Drive, Not a game), Show hidden, Show again. */
  dropPlace(el) {
    const M = App.M, x = C.dropToPlace(M).find(y => y.d.key === el.dataset.key); if (!x || !x.guess || App.readOnly()) { UI.render(); return; }
    IND.placeOn(x.d, x.guess);
  },
  dropPlaceOn(el) {
    const M = App.M, x = C.dropToPlace(M).find(y => y.d.key === el.dataset.key); UI.closePop(); if (!x || App.readOnly()) { UI.render(); return; }
    // R-183 (3934): a list in the window, not a dropdown: this year's sign-up-sheet games grouped by sport, the guess first (Likely), a filter box on top.
    const groups = C.dropPlaceGroups(M, x.d), any = groups.length > 0; App.tmp.dropPlaceOn = x.d.key; App.tmp.dropPick = x.guess ? x.guess.key : '';
    const btn = e => { const line = C.dropGameLine(M, e), on = App.tmp.dropPick === e.key;
      return '<button class="nt-pick' + (on ? ' on' : '') + '" data-act="dropPickGame" data-key="' + esc(e.key) + '" data-pick-text="' + esc((line + ' ' + e.type + ' ' + e.name + ' ' + new Date(e.date + 'T12:00:00').toLocaleString('en-US', { month: 'long' })).toLowerCase()) + '" aria-pressed="' + on + '"><span class="nt-pick-l">' + esc(line) + '</span></button>'; };
    const list = groups.map(g => '<div class="nt-pick-g" data-pick-group><div class="lbl">' + esc(g.name) + '</div>' + g.games.map(btn).join('') + '</div>').join('');
    UI.modal('<div class="modal-h"><div class="modal-t">Place on a game: ' + esc(x.d.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-drop-pickbox>' +
      '<p class="muted" style="margin:0">' + esc(IND.dropHint(x)) + '</p>' +
      (any ? '<input class="inp" type="search" data-drop-find autocomplete="off" spellcheck="false" placeholder="Find a game: a date, sport or school…" aria-label="Find a game">' +
        '<div class="nt-pick-list" role="group" aria-label="Games on this year’s sign-up sheet">' + list + '</div><div class="muted" data-pick-none hidden>No game matches.</div><span class="hint">This year’s sign-up sheet games by sport: games played, newest first, then games to come.</span>'
        : '<div class="empty">No games on this year’s sign-up sheet yet. Offer some in Games › Pick games.</div>') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="dropPlaceOnSave"' + (any ? '' : ' disabled') + '>Place on this game</button></div>');
    const f = $('#overlay [data-drop-find]');
    if (f) {
      f.addEventListener('input', () => IND.dropFilter(f.value));
      f.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); e.stopPropagation();
        const vis = $$('#overlay [data-act="dropPickGame"]').filter(b => !b.hidden);
        if (vis.length === 1) { Act.dropPickGame(vis[0]); Act.dropPlaceOnSave(); }
      });
      setTimeout(() => f.focus(), 0);
    }
  },
  dropPickGame(el) {
    App.tmp.dropPick = el.dataset.key;
    $$('#overlay [data-act="dropPickGame"]').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  },
  dropPlaceOnSave() {
    const M = App.M, d = (M.drops || []).find(y => y.key === App.tmp.dropPlaceOn), k = App.tmp.dropPick, ev = M.eventByKey[k];
    if (!k) { UI.toast('Pick a game first.'); return; }
    UI.closeModal(); if (!d || !ev || App.readOnly()) return;
    IND.placeOn(d, ev);
  },
  dropMore(el) {
    const M = App.M, x = C.dropToPlace(M).find(y => y.d.key === el.dataset.key); if (!x) { UI.render(); return; }
    UI.pop(el, (x.guess ? '<button data-act="dropPlaceOn" data-key="' + esc(x.d.key) + '">Place on another game…</button>' : '') + Views.events.dropOpen(x.d).replace(/class="btn sm"\s?/, '') +
      '<button data-act="dropHide" data-key="' + esc(x.d.key) + '">Hide (not a game)</button>');
    const p = $('#pop'); if (p) p.addEventListener('click', e => { if (e.target.closest && e.target.closest('button, a')) setTimeout(() => UI.closePop(), 0); });
  },
  dropHide(el) {
    const M = App.M, d = (M.drops || []).find(y => y.key === el.dataset.key); UI.closePop(); if (!d || App.readOnly()) return;
    Store.commit('Not a game: ' + d.name, tx => tx.patch(C.DROP_TAB, d.key, C.dropHidePatch()));
    UI.toast('Hidden: ' + d.name + '. Show hidden at the foot of To place brings it back.', '', 7000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  },
  dropShowHidden() { App.tmp.dropHidden = !App.tmp.dropHidden; UI.render(); },
  dropUnhide(el) {
    const M = App.M, d = (M.drops || []).find(y => y.key === el.dataset.key); if (!d || App.readOnly()) return;
    Store.commit('Show again: ' + d.name, tx => tx.patch(C.DROP_TAB, d.key, C.dropShowPatch()));
    UI.toast(d.name + ' waits in To place again.', '', 6000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  }
});
['dropPlace', 'dropPlaceOn', 'dropPickGame', 'dropPlaceOnSave', 'dropHide', 'dropUnhide'].forEach(a => EDIT_ACTS.add(a));

/* R-155 part 2 (3163, 3171, 3173): Independent › Sign-ups › To place: the drop-offs the app couldn't place for sure. */
Object.assign(IND, {
  /** R-183: Place on…'s filter: every word typed must be in the game's line, sport or name. */
  dropFilter(q) {
    const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); let any = false;
    $$('#overlay [data-pick-group]').forEach(g => { let n = 0; g.querySelectorAll('[data-act="dropPickGame"]').forEach(b => { const hit = words.every(w => b.dataset.pickText.indexOf(w) >= 0); b.hidden = !hit; if (hit) n++; }); g.hidden = !n; if (n) any = true; });
    const none = $('#overlay [data-pick-none]'); if (none) none.hidden = any;
  },
  dropHint(x) {
    const d = x.d;
    return [C.fmtDate(x.day), plural(d.files, 'file') + ', ' + C.dropSize(d.bytes), x.who ? 'from ' + x.who : '', d.why].filter(Boolean).join(' · ');
  },
  placeOn(d, ev) {
    Store.commit('Placed ' + d.name + ' on ' + ev.name, tx => tx.patch(C.DROP_TAB, d.key, C.dropPlacePatch(ev.key)));
    UI.toast('Placed on ' + C.fmtDate(ev.date) + ' ' + ev.name, '', 7000, { label: 'Undo', run: () => { Store.undoStep(); UI.render(); } });
  },
  placePanel() {
    const M = App.M, ro = App.readOnly(), list = ro ? [] : C.dropToPlace(M), hid = ro ? [] : C.dropToPlace(M, { hidden: true }), open = !!App.tmp.dropHidden;
    if (!list.length && !hid.length) return '';
    const row = (x, hidden) => {
      const d = x.d, main = hidden ? '<button class="btn sm" data-act="dropUnhide" data-key="' + esc(d.key) + '">Show again</button>'
        : x.guess ? '<button class="btn sm primary" data-act="dropPlace" data-key="' + esc(d.key) + '">Place</button>' : '<button class="btn sm primary" data-act="dropPlaceOn" data-key="' + esc(d.key) + '">Place on…</button>';
      return '<div class="drop-place-row" data-drop-row="' + esc(d.key) + '" data-find-row="1"><span class="drop-place-ic" aria-hidden="true">' + icon(d.kind === 'File' ? 'film' : 'drive', 'ico-sm') + '</span>' +
        '<div class="grow"><b>' + esc(d.path ? d.path + ' › ' + d.name : d.name) + '</b><div class="hint">' + esc(IND.dropHint(x)) + '</div>' +
        (x.guess && !hidden ? '<span class="tag info">Likely: ' + esc(C.fmtDate(x.guess.date) + ' ' + x.guess.name) + '</span>' : '') + '</div>' +
        '<span class="row drop-place-acts">' + main + (hidden ? '' : '<button class="btn sm icon-only" data-act="dropMore" data-key="' + esc(d.key) + '" aria-label="More for ' + esc(d.name) + '" title="More">…</button>') + '</span></div>';
    };
    const foot = hid.length ? '<div class="drop-place-foot"><button class="linkish" data-act="dropShowHidden" aria-expanded="' + open + '">' + (open ? 'Hide' : 'Show') + ' hidden (' + hid.length + ')</button></div>' + (open ? hid.map(x => row(x, true)).join('') : '') : '';
    return '<section class="panel" data-drop-place><div class="panel-h"><h2 class="sec-t">To place (' + list.length + ')</h2><span class="muted ds-2">Drop-offs the app couldn’t match to a game for sure</span></div><div class="panel-b">' +
      (list.length ? list.map(x => row(x, false)).join('') : '<div class="empty ds-2">Nothing to place. Every drop-off is on its game.</div>') + foot + '</div></section>';
  }
});
