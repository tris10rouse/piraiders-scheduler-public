/* PiRaiders Core, part 29: Fill from the old data (R-59), the equipment form and its flags (R-20). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- 2.41.0 (R-59): Independent › Setup › Sign-up sheet › Fill from the old data….
   * Import data (2.29.0) brought this fall's sign-ups in from the sheet you used before the app, but their names never reached the
   * app's sign-up sheet: its first read found each Sign up cell blank and took the sign-up off ("came off"). This puts each game's old
   * name into its Sign up cell (blank cells only; a name a student typed is never changed) and puts that sign-up back. */
  var PREAPP_NOTE = 'From the sign-up sheet used before the app.';  // tools/old_data.js: this fall's games not yet played (live sign-ups)
  /** A sign-up that came from the old data: tagged Imported from old data (played games) or from the pre-app sheet (games to come). */
  function signupFromOld(su) { return !!su && (!!su.old || str(su.notes).indexOf(PREAPP_NOTE) >= 0); }
  /** Settings › "Signup Sheet Filled: 2026-2027" = "<when>|<how many>" (the "Signup Sheet " prefix keeps it in this workbook). */
  function signupFilledKey(year) { return 'Signup Sheet Filled: ' + year; }
  function signupFilled(S, year) { var v = str(S && S[signupFilledKey(year)]).split('|'); return v[0] ? { at: v[0].slice(0, 16), count: Number(v[1]) || 0 } : null; }
  /** The check screen. sheet = { Event Key: the Sign up cell now } for every game row on the sign-up sheet (a missing key = not on it).
   * One item per game with an old sign-up: { event, signup, state, why, name (server only), show, game, date, played, restore, tick }.
   * state: fill (a blank cell gets the name), there (that student is on the sheet already), other (someone else is on the sheet or holds
   * the game in the app: left alone), skip (cancelled, not offered, not on the sheet yet, or the student took their own name off). */
  function signupBackfillPlan(M, sheet) {
    sheet = sheet || {};
    var today = dayOf(M.now), items = [], counts = { fill: 0, there: 0, other: 0, skip: 0 }, byEv = {}, olds = {};
    M.signups.forEach(function (s) { if (signupFromOld(s)) { byEv[s.event] = s; olds[s.event] = (olds[s.event] || 0) + 1; } });  // the latest old one per game
    Object.keys(byEv).forEach(function (k) {
      var ev = M.eventByKey[k], su = byEv[k]; if (!ev || !ev.independent) return;
      var st = M.studentByKey[su.student], cur = ev.signup;
      var it = { event: k, signup: su.key, student: su.student, name: str(su.name) || signupName(st), show: signupShort(M, su), game: ev.name, date: ev.date,
        played: isDate(ev.date) && ev.date < today, state: 'skip', why: '', restore: false, tick: false };
      var has = Object.prototype.hasOwnProperty.call(sheet, k), cell = has ? str(sheet[k]).replace(/\s+/g, ' ').trim() : '';
      // QA: put back only what the first read took off. Anyone who signed up on the sheet after it came off (the student again, or a
      // substitute), or a sign-up already put back once that came off again, means someone has acted since: their choice stands.
      var later = M.signups.filter(function (s) { return s.event === k && s.key !== su.key && su.to && s.from && s.from >= su.to; });
      var again = str(su.notes).indexOf('Put back on the sign-up sheet') >= 0;
      if (ev.cancelled) it.why = 'Cancelled: not filled.';
      else if (!ev.offered) it.why = 'Not offered, so it isn’t on the sign-up sheet.';
      else if (!has) it.why = 'Not on the sign-up sheet yet: press Update the sign-up sheet, then try again.';
      else if (cell) {
        var on = studentByName(M, cell);
        if ((on && su.student && on.key === su.student) || norm(cell) === norm(su.name)) { it.state = 'there'; it.why = cur && cur.replaces && !cur.confirmed && cur.student === su.student ? 'Already on the sheet, as a substitute to confirm (Today, or Independent › Sign-ups › Substitutes to confirm).' : 'Already on the sheet.'; }
        else { it.state = 'other'; it.why = signupShort(M, { name: cell, student: on ? on.key : '' }) + ' is on the sheet now: left alone.'; }
      } else if (!str(it.name)) it.why = 'No name in the old data.';
      else if (olds[k] > 1 && !(cur && signupFromOld(cur))) it.why = 'More than one sign-up in the old data: check Independent › Sign-ups.';
      else if (!cur && again) it.why = 'Put back once already, then taken off on the sheet: left alone.';
      else if (!cur && later.length) it.why = (later.some(function (s) { return su.student && s.student === su.student; }) ? it.show + ' signed up again on the sheet and then took the name off' : 'Someone signed up on the sheet after it came off and then left it') + ': left alone.';
      else if (!cur || cur.key === su.key) {
        it.state = 'fill'; it.restore = !cur && !!su.to;
        it.why = it.restore ? 'Taken off by the sheet’s first read (its cell was blank).' : 'Not on the sheet yet.';
      } else if (su.student && cur.student === su.student && !cur.replaces) { it.state = 'fill'; it.name = str(cur.name) || it.name; it.why = 'Not on the sheet yet.'; }
      else { it.state = 'other'; it.why = signupShort(M, signupHolder(M, cur)) + ' has it in the app now: left alone.'; }
      it.tick = it.state === 'fill';
      counts[it.state]++; items.push(it);
    });
    var order = { fill: 0, there: 1, other: 2, skip: 3 };
    items.sort(function (a, b) { return order[a.state] - order[b.state] || str(a.date).localeCompare(str(b.date)) || a.event.localeCompare(b.event); });
    return { items: items, counts: counts };
  }
  /** What the ticked fill items change in Signups: a sign-up the first read took off gets its To cleared, with a note. [{ key, To, Notes }] */
  function signupBackfillPatches(db, items, now) {
    var rows = {}; ((db && db.Signups) || []).forEach(function (r) { rows[str(r['Signup Key'])] = r; });
    return (items || []).filter(function (it) { return it.state === 'fill' && it.restore && rows[it.signup]; }).map(function (it) {
      var r = rows[it.signup], n = str(r.Notes), add = 'Put back on the sign-up sheet ' + str(now).slice(0, 10) + ' (it came off ' + str(r.To).slice(0, 10) + ' when the sheet was first read).';
      return { key: it.signup, To: '', Notes: n.indexOf('Put back on the sign-up sheet') >= 0 ? n : (n ? n + ' ' : '') + add };
    });
  }

  /* ------------------------------------------------------------------ 2.15.0: the equipment form and its flags (R-20, decisions 364–372)
   * One Google Form with three routes, like today's: Equipment checkout · SD card offload only (kit still out) · Equipment return
   * (which goes on to the offload). The offload and the return end with the Completion Report. Students sign in; the form keeps the
   * verified school email, never a name or ID. Games, kits, cards and staff are pick lists the app keeps up to date. */
  var EQUIP_ACTIONS = ['Equipment checkout', 'SD card offload only (I still have the kit)', 'Equipment return'];
  var EQUIP_OUTCOMES = ['Fully offloaded', 'Placed in Unidentified Footage', 'Not completely offloaded', 'Nothing recorded'];
  var EQUIP_ITEMS = ['Camera', 'Battery', 'Charging station', 'Charging equipment', 'SD card (in the camera)', 'Bag'];
  var EQUIP_DEFAULTS = { 'Equipment Kits': 'MC 1, MC 2, MC 3, MC 4, WC 1, WC 2, WC 3, WC 4', 'Equipment Staff': 'Equipment staff' };  // your own name is added by the server when the form is made (never in the preview)
  var NO_GAMES = '(no games in these 3 weeks)';
  function equipList(M, k) { return (str(M.settings[k]) || EQUIP_DEFAULTS[k] || '').split(/\s*[,\n]\s*/).map(str).filter(Boolean); }
  /** 2.22.0 (decision 641): what's in each kit, one per line (Independent › Setup › Equipment form; Settings › Equipment Kit Items). Commas stay inside an item. */
  function equipItems(M) {
    var v = str(M && M.settings && M.settings['Equipment Kit Items']).replace(/\\n/g, '\n');
    var l = v ? v.split(/\n+/).map(function (x) { return str(x).replace(/,/g, ' ').replace(/\s+/g, ' ').trim(); }).filter(Boolean) : [];
    return l.length ? l.filter(function (x, i) { return l.indexOf(x) === i; }) : EQUIP_ITEMS.slice();
  }
  /** 2.22.0 (decision 642): the checkout and return pages' instructions. The return text's {returnBy} follows Return School Days. */
  var EQUIP_TEXTS = { checkout: ['Equipment Checkout Text', 'Show the A/V teacher your district employee ID first. Check every item in the kit before you leave.'],
    ret: ['Equipment Return Text', 'Bring the kit to the A/V teacher who gave it to you, {returnBy}. Then the form goes on to your offload.'] };
  function equipTexts(M) {
    var n = equipTiming(M, 'Equipment Return School Days'), by = n === 1 ? 'the next school day after your last game (a Friday game: Monday)' : n + ' school days after your last game';
    var t = function (k) { var e = EQUIP_TEXTS[k], v = str(M.settings[e[0]]).replace(/\\n/g, '\n'); return fillText(v || e[1], { returnBy: by }); };
    return { checkout: t('checkout'), ret: t('ret'), returnBy: by };
  }
  /** "Fri Jan 8 · WEHS Women's Basketball vs Sachse": how a game reads in the form. */
  function equipGameLabel(M, ev) { return fmtDate(ev.date) + ' · ' + cleanText(schoolShort(M, ev.home) + ' ' + ev.type + (ev.away ? ' vs ' + ev.away : '')); }
  /** The games the form offers: offered independent games from two weeks ago to three weeks ahead (decision 365). */
  function equipGames(M) {
    var today = dayOf(M.now), from = addDays(today, -14), to = addDays(today, 21), seen = {};
    return M.events.filter(function (e) { return e.independent && e.offered && !e.cancelled && isDate(e.date) && e.date >= from && e.date <= to; })
      .map(function (e) { var l = equipGameLabel(M, e); if (seen[l]) l += ' (' + e.key + ')'; seen[l] = 1; return { label: l, key: e.key }; });
  }
  /** The form, page by page. key = the Equipment column (or a working name), branch = which page each first answer opens. */
  function equipFormSpec(M) {
    var games = equipGames(M).map(function (g) { return g.label; }), kits = equipList(M, 'Equipment Kits'), staff = equipList(M, 'Equipment Staff'), yn = ['Yes', 'No'], items = equipItems(M), tx = equipTexts(M);
    var gl = games.length ? games : [NO_GAMES];
    if (invItemMode(M)) return equipFormSpecKits(M, gl, games, kits, staff, yn, tx);  // 2.51.0 (R-71, 1471): a page per kit
    return [
      { key: 'Action', title: 'What are you doing?', type: 'choice', required: true, choices: EQUIP_ACTIONS, branch: { 0: 'Equipment checkout', 1: 'SD card offload', 2: 'Equipment return' } },
      { page: 'Equipment checkout', help: tx.checkout, goTo: 'SUBMIT' },
      { key: 'Game', title: 'Game you are filming', type: 'list', required: true, choices: gl },
      { key: 'Game 2', title: 'Second game with the same kit (if any)', type: 'list', choices: ['None'].concat(games) },
      { key: 'Game 3', title: 'Third game with the same kit (if any)', type: 'list', choices: ['None'].concat(games) },
      { key: 'Kit', title: 'Camera kit', type: 'list', required: true, choices: kits },
      { key: 'Card', title: 'SD card', type: 'list', required: true, choices: kits },
      { key: 'Staff', title: 'Who gave you the kit', type: 'list', required: true, choices: staff },
      { key: 'Inventory', title: 'Everything in the kit', type: 'checkbox', required: true, choices: items, help: 'Tick each item you have. Leave out anything missing and say what below.' },
      { key: 'Notes', title: 'Anything missing or damaged?', type: 'para' },
      { page: 'Equipment return', help: tx.ret },
      { key: 'Return Kit', title: 'Camera kit you are returning', type: 'list', required: true, choices: kits },
      { key: 'Return Card', title: 'SD card in it', type: 'list', required: true, choices: kits },
      { key: 'Return Staff', title: 'Who took the kit back', type: 'list', required: true, choices: staff },
      { key: 'Return Inventory', title: 'Everything you are returning', type: 'checkbox', required: true, choices: items },
      { key: 'Return Notes', title: 'Anything missing or damaged on return?', type: 'para' },
      { page: 'SD card offload', help: 'Offload and check the footage before you format the card. Each game goes in its own folder.' },
      { key: 'Offload Card', title: 'SD card you offloaded', type: 'list', required: true, choices: kits },
      { key: 'Offload Games', title: 'Games on the card', type: 'checkbox', required: true, choices: gl },
      { key: 'Outcome', title: 'The footage', type: 'choice', required: true, choices: EQUIP_OUTCOMES },
      { key: 'Formatted', title: 'Did you format the card after the offload?', type: 'choice', required: true, choices: yn },
      { key: 'Card Back', title: 'Is the card back in its camera slot or SD card case?', type: 'choice', required: true, choices: yn },
      { key: 'Keeping Kit', title: 'Are you keeping the kit for another approved game?', type: 'choice', required: true, choices: yn },
      { key: 'Offload Notes', title: 'Problems with the offload?', type: 'para' },
      { page: 'Completion report', help: 'Send this right before you clock out. It replaces the message you used to send after a game.' },
      { key: 'Where', title: 'Where did you offload?', type: 'choice', required: true, choices: ['Control room', 'Another computer'] },
      { key: 'Locker Locked', title: 'Is the equipment locker locked?', type: 'choice', required: true, choices: EQUIP_LOCKER },  // 2.52.1 (1550): N/A when there's no locker
      { key: 'Locked By', title: 'Who locked the control room? (or "left unlocked, everything in the locker")', type: 'text' },
      { key: 'Report', title: 'Anything to report? (time, equipment, access, safety, upload, leaving early)', type: 'para' }
    ];
  }
  /** 2.51.0 (R-71, 1471, 1472): the form with a page per kit. The kit question opens that kit's own page: each item by tag (its checklist),
   * Does everything work?, what's damaged or not working, what happened. A checkout page ends the form; a return page goes on to the offload.
   * A kit with no items in Inventory lists the kit items from Independent › Setup. Pages and questions are read by title. */
  function equipFormSpecKits(M, gl, games, kits, staff, yn, tx) {
    var out = function (k) { return invKitTitles(k, false).page; }, back = function (k) { return invKitTitles(k, true).page; }, br = function (f) { var b = {}; kits.forEach(function (k, i) { b[i] = f(k); }); return b; };
    var kitPage = function (k, ret) {
      var T = invKitTitles(k, ret), ch = invKitChoices(M, k), p = ret ? 'Return ' : '';
      return [{ page: T.page, help: ret ? 'Tick each item you are bringing back. If anything is damaged or not working, say which and what happened.' : 'Tick each item you have. If anything is damaged or not working, say which and what happened.', goTo: ret ? 'SD card offload' : 'SUBMIT', kit: k },
        { key: p + 'Inventory', title: T.inv, type: 'checkbox', required: true, choices: ch, kit: k },
        { key: p + 'Works', title: T.works, type: 'choice', required: true, choices: INV_WORKS, kit: k },
        { key: p + 'Damaged', title: T.dmg, type: 'checkbox', choices: ch, kit: k, help: 'Leave blank if everything works.' },
        { key: p + 'Notes', title: T.what, type: 'para', kit: k }];
    };
    var spec = [
      { key: 'Action', title: 'What are you doing?', type: 'choice', required: true, choices: EQUIP_ACTIONS, branch: { 0: 'Equipment checkout', 1: 'SD card offload', 2: 'Equipment return' } },
      { page: 'Equipment checkout', help: tx.checkout },
      { key: 'Game', title: 'Game you are filming', type: 'list', required: true, choices: gl },
      { key: 'Game 2', title: 'Second game with the same kit (if any)', type: 'list', choices: ['None'].concat(games) },
      { key: 'Game 3', title: 'Third game with the same kit (if any)', type: 'list', choices: ['None'].concat(games) },
      { key: 'Kit', title: 'Camera kit', type: 'list', required: true, choices: kits, branch: br(out) },
      { key: 'Card', title: 'SD card', type: 'list', required: true, choices: kits },
      { key: 'Staff', title: 'Who gave you the kit', type: 'list', required: true, choices: staff }];
    kits.forEach(function (k) { spec = spec.concat(kitPage(k, false)); });
    spec = spec.concat([{ page: 'Equipment return', help: tx.ret },
      { key: 'Return Kit', title: 'Camera kit you are returning', type: 'list', required: true, choices: kits, branch: br(back) },
      { key: 'Return Card', title: 'SD card in it', type: 'list', required: true, choices: kits },
      { key: 'Return Staff', title: 'Who took the kit back', type: 'list', required: true, choices: staff }]);
    kits.forEach(function (k) { spec = spec.concat(kitPage(k, true)); });
    return spec.concat(equipFormSpecTail(gl, yn, kits));
  }
  /** The offload and the Completion report, the same on both forms. */
  function equipFormSpecTail(gl, yn, kits) {
    return [
      { page: 'SD card offload', help: 'Offload and check the footage before you format the card. Each game goes in its own folder.' },
      { key: 'Offload Card', title: 'SD card you offloaded', type: 'list', required: true, choices: kits },
      { key: 'Offload Games', title: 'Games on the card', type: 'checkbox', required: true, choices: gl },
      { key: 'Outcome', title: 'The footage', type: 'choice', required: true, choices: EQUIP_OUTCOMES },
      { key: 'Formatted', title: 'Did you format the card after the offload?', type: 'choice', required: true, choices: yn },
      { key: 'Card Back', title: 'Is the card back in its camera slot or SD card case?', type: 'choice', required: true, choices: yn },
      { key: 'Keeping Kit', title: 'Are you keeping the kit for another approved game?', type: 'choice', required: true, choices: yn },
      { key: 'Offload Notes', title: 'Problems with the offload?', type: 'para' },
      { page: 'Completion report', help: 'Send this right before you clock out. It replaces the message you used to send after a game.' },
      { key: 'Where', title: 'Where did you offload?', type: 'choice', required: true, choices: ['Control room', 'Another computer'] },
      { key: 'Locker Locked', title: 'Is the equipment locker locked?', type: 'choice', required: true, choices: EQUIP_LOCKER },  // 2.52.1 (1550): N/A when there's no locker
      { key: 'Locked By', title: 'Who locked the control room? (or "left unlocked, everything in the locker")', type: 'text' },
      { key: 'Report', title: 'Anything to report? (time, equipment, access, safety, upload, leaving early)', type: 'para' }
    ];
  }
  /** 2.17.1: an old form's clock answer as HH:MM, or '' (the form no longer asks). */
  function clockText(v) { v = str(v); return v && isFinite(timeMin(v)) ? normTime(v) : ''; }
  /** One form answer as an Equipment row. answers = { key: text } by the spec's titles; labels = { game label: Event Key }. */
  function equipRecord(M, answers, o) {
    var a = answers || {}, act = EQUIP_ACTIONS.indexOf(str(a.Action)), action = ['Checkout', 'Offload', 'Return'][act] || '';
    var keyOf = function (l) { l = str(l); return (o.labels || {})[l] || ''; };
    var games = action === 'Checkout' ? [a.Game, a['Game 2'], a['Game 3']] : str(a['Offload Games']).split(/\s*,\s*(?=[A-Z][a-z]{2} [A-Z][a-z]{2} \d)/);
    var keys = games.map(str).filter(function (g) { return g && g !== 'None' && g !== NO_GAMES; }).map(keyOf).filter(Boolean).filter(function (k, i, x) { return x.indexOf(k) === i; });
    var ret = action === 'Return', inv = str(ret ? a['Return Inventory'] : a.Inventory);
    // 2.51.0 (R-71, 1471–1472): an answer from a kit's own page has Does everything work?; its checklist is that kit's items (o.shown: as the form had them).
    var worksA = str(ret ? a['Return Works'] : a.Works), kitA = str(ret ? a['Return Kit'] : a.Kit);
    var shown = o.shown || (worksA ? invKitChoices(M, kitA) : (ret ? o.returnItems : o.items) || equipItems(M));  // 2.22.0 bug-check: judged against the checklist the student saw
    var damaged = action === 'Offload' ? '' : str(ret ? a['Return Damaged'] : a.Damaged);
    var missing = action === 'Offload' ? [] : shown.filter(function (it) { return inv.split(/\s*,\s*/).indexOf(it) < 0; });
    var notes = [ret ? a['Return Notes'] : a.Notes, a['Offload Notes']].map(str).filter(Boolean).join(' / ');
    var st = o.student || null;
    return { 'Record Key': o.key, 'School Year': M.year, 'Response ID': str(o.id), 'Submitted At': str(o.at), 'Student Key': st ? st.key : '', Email: str(o.email),  // 2.16.0 (decision 491): the school email is kept; one from outside the school reads "an account outside …"
      Action: action, Games: keys.join(', '), Kit: str(ret ? a['Return Kit'] : action === 'Checkout' ? a.Kit : ''), Card: str(ret ? a['Return Card'] : action === 'Checkout' ? a.Card : a['Offload Card']),
      Staff: str(ret ? a['Return Staff'] : a.Staff), Inventory: action === 'Offload' ? '' : inv, Missing: missing.join(', '), Notes: notes.slice(0, 1000), Works: action === 'Offload' || !worksA ? '' : worksA === INV_WORKS[1] ? 'No' : 'Yes', Damaged: damaged.slice(0, 1000),
      Outcome: str(a.Outcome), Formatted: str(a.Formatted), 'Card Back': str(a['Card Back']), 'Keeping Kit': str(a['Keeping Kit']),
      'Clock In': clockText(a['Clock In']), 'Clock Out': clockText(a['Clock Out']), Where: str(a.Where), 'Locker Locked': str(a['Locker Locked']), 'Locked By': str(a['Locked By']).slice(0, 200), Report: str(a.Report).slice(0, 2000) };
  }
  /** The school day a kit is due back: the next school day after the last game (a Friday game: Monday).
   * 2.16.0 (decision 492): Settings › Equipment Return School Days (1 = the next school day). */
  /** 2.32.0 bug-check: the school day a camera should be out by: Camera Out Days school days before the game (the game day itself when 0). */
  function equipOutDue(M, date) {
    var d = date, cd = classDays(M), off = daysOffSet(M.settings['Hiring Days Off']), n = equipTiming(M, 'Equipment Camera Out Days');
    for (var i = 0; i < 90 && n > 0; i++) { d = addDays(d, -1); if (isSchoolDay(M, d, cd, off)) n--; }
    return d;
  }
  function equipDue(M, date) {
    var d = date, cd = classDays(M), off = daysOffSet(M.settings['Hiring Days Off']), n = equipTiming(M, 'Equipment Return School Days');
    for (var i = 0; i < 90; i++) { d = addDays(d, 1); if (isSchoolDay(M, d, cd, off) && --n <= 0) return d; }
    return addDays(date, 1);
  }
  /** Bug-check (1655), shared since B-03 (backlog): a kit its student keeps for a game of theirs still to come isn't late. They answered
   * Keep the kit (Keeping Kit Yes) after the checkout, and they hold a game not yet played that the kit wasn't checked out for.
   * k: { student, at, games } (a checkout, or a kit out now). */
  function equipKeeps(M, k) {
    var today = dayOf(M.now), recs = M.equipment || [];
    return !!k.student && recs.some(function (r) { return r.action !== 'Checkout' && r.student === k.student && r.at >= k.at && /^y/i.test(str(r.keeping)); }) &&
      M.events.some(function (e) { if (!e.independent || !e.offered || e.cancelled || !e.signup || !isDate(e.date) || e.date < today || (k.games || []).indexOf(e.key) >= 0) return false; var h = signupHolder(M, e.signup); return !!h && h.student === k.student; });
  }
  /** 2.16.0: Independent › Equipment › Kits out now: each kit whose latest checkout has no return after it, with its due day. */
  function equipKitsOut(M) {
    var recs = M.equipment || [], today = dayOf(M.now), last = {};
    recs.forEach(function (r) { if (r.action === 'Checkout' && r.kit) last[r.kit] = r; });
    return Object.keys(last).map(function (kit) {
      var c = last[kit]; if (recs.some(function (r) { return r.action === 'Return' && r.kit === kit && r.at >= c.at; })) return null;
      if (c.old) return null;  // R-15 (870): an old form answer never makes a kit look out now
      var dates = c.games.map(function (k) { return (M.eventByKey[k] || {}).date; }).filter(isDate).sort(), due = equipDue(M, dates.pop() || dayOf(c.at));
      return { kit: kit, student: c.student, email: c.email, at: c.at, games: c.games, card: c.card, due: due, late: today > due, key: c.key };
    }).filter(Boolean).sort(function (a, b) { return a.kit.localeCompare(b.kit, undefined, { numeric: true }); });
  }
  /** 2.16.0 (decision 492): the equipment form's three timings, Independent › Setup › Equipment form. */
  var EQUIP_TIMINGS = { 'Equipment Camera Out Days': 1, 'Equipment Offload Hours': 48, 'Equipment Return School Days': 1 };
  var EQUIP_TIMING_MAX = { 'Equipment Camera Out Days': 14, 'Equipment Offload Hours': 336, 'Equipment Return School Days': 14 };
  function equipTiming(M, k) { var v = str(M.settings[k]).trim() === '' ? null : num(M.settings[k]); if (v !== null) v = Math.round(v); return v === null || v < 0 || (k !== 'Equipment Camera Out Days' && v === 0) ? EQUIP_TIMINGS[k] : Math.min(EQUIP_TIMING_MAX[k], v); }  // 2.19.1 (QA): "0.4" hours isn't 0; a blank is the default
  /** The day this year's equipment form was made (Settings): the five steps and their flags count from it. */
  function equipSinceKey(year) { return 'Equipment Form Since: ' + year; }
  /** 2.17.1 (decision 534): questions taken off the equipment form. Students clock in and out in Skyward; the next sync deletes these from a form made before. */
  var EQUIP_RETIRED_TITLES = ['Clocked in at', 'Clocking out at'];
  var EQUIP_STEPS = [['signup', 'Signed up'], ['out', 'Camera out'], ['offload', 'Offloaded'], ['return', 'Returned'], ['hours', 'Report']];
  /** 2.17.1 (decisions 532–533): a game's planned hours, the sport's Work before the start to its Work after the end (Independent › Setup › Sports).
   * An estimate to compare with Skyward; the app never asks students for hours. null without a start time. */
  function indPlanned(M, ev) {
    if (!ev || !ev.startDT) return null;
    var t = M.types[ev.type] || {}, end = ev.endDT || addMin(ev.startDT, gameLen(M, ev));
    var s0 = addMin(ev.startDT, -(t.before === undefined || t.before === null ? GAME_CALL : t.before)), e0 = addMin(end, t.after === undefined || t.after === null ? 60 : t.after);
    return { start: s0, end: e0, hours: hoursBetween(s0, e0) };
  }
  /** A student's independent games this season: how many were played and their planned hours (Independent › Students). */
  function indPlannedOf(M, stuKey, month) {
    var played = heldSignups(M).filter(function (s) { return s.student === stuKey; }).map(function (s) { return M.eventByKey[s.event]; })
      .filter(function (e) { if (!e || e.cancelled || !e.independent || !isDate(e.date) || (!e.offered && !e.old) || (month && e.date.slice(0, 7) !== month)) return false; var end = e.endDT || (e.startDT ? addMin(e.startDT, gameLen(M, e)) : e.date + 'T23:59'); return end <= M.now; });
    return { played: played.length, hours: round2(played.reduce(function (n, e) { var p = indPlanned(M, e); return n + (p ? p.hours : 0); }, 0)), noTime: played.filter(function (e) { return !e.startDT; }).length };
  }
  /** Each offered game with a sign-up: the five steps (decision 369) and its flags (decision 370; no "Over the limit": there are no limits, 360).
   * A flag names the game and the student's first name and clears itself when a later answer fixes it. */
  /** The To-do item of an equipment flag (2.15.0); 2.32.0: shared with equipStatus, so a ticked one settles its flag. */
  /** Q-101 (his words Dec 10: "I want the button to email them instead of open game"): the email that tells whoever holds a sign-up
   * that their game moved (the gameChanged flag's button). Who gets it, the To-do item it ticks (the same TELL- id as todoItems, so
   * sending settles the flag) and the words the window starts from. null when the game didn't move, is cancelled or isn't a student's. */
  function indMovedMail(M, key) {
    var su = M.signupByKey[key], ev = su && M.eventByKey[su.event]; if (!ev || ev.cancelled || su.old || su.to) return null;
    var h = signupHolder(M, su) || su, st = M.studentByKey[h.student], now = gameAt(ev); if (!st || !su.gameAt || su.gameAt === now) return null;
    var at = function (d, t) { return fmtDate(d) + (isTime(t) ? ', ' + fmtTime(t) : ''); };
    var v = { program: str(M.settings['Program Name']) || 'PiRaiders', name: (st.name || st.firstName).split(' ')[0], game: ev.name, when: at(ev.date, ev.start), was: at(su.gameAt.slice(0, 10), su.gameAt.slice(11, 16)) };
    // items: what one send ticks. Its own To-do item, and the row's (the game's newest sign-up: with an unconfirmed substitute that is
    // the substitute's row, which still names the holder), so the Needs you row and the To-do settle together (bug-check).
    var tag = '-' + now.replace(/\D/g, ''), items = ['TELL-' + su.key + tag]; if (ev.signup && ev.signup.key !== su.key && (signupHolder(M, ev.signup) || ev.signup).student === st.key) items.push('TELL-' + ev.signup.key + tag);
    return { student: st.key, name: v.name, event: ev.key, item: items[0], items: items,
      subject: v.program + ': ' + v.game + ' moved',
      intro: 'Hi ' + v.name + ',\n\nThe game you signed up to film has moved: ' + v.game + ' is now ' + v.when + ' (it was ' + v.was + ').\n\nReply if the new time doesn’t work for you.' };
  }
  function indTellLog(M) { var o = {}; ((M.db && M.db['To-do Log']) || []).forEach(function (r) { if (str(r['School Year']) === M.year && /^TELL-/.test(str(r.Item))) o[str(r.Item)] = 1; }); return o; }
  function indMovedUntold(M, ev, tellLog) {
    var su = ev && ev.signup; if (!su || !su.gameAt || su.gameAt === gameAt(ev)) return false;
    return !(tellLog || indTellLog(M))['TELL-' + su.key + '-' + gameAt(ev).replace(/\D/g, '')];
  }
  /* Q-103 (his words Dec 10: "Can I possibly automate sending out reminders to them at least 3 days before their event?"; his pick:
   * automatic, 3 days before). Settings › Independent › Filmer reminders: off until he turns it on (hard rule 7). Once a day at the
   * chosen hour the server emails each student who holds a game Days before it: one email per student per game, from him to him with
   * the student's school email on Bcc (personal only when ticked). The plan names students by key; the server resolves addresses. */
  var IND_REMIND_KEYS = ['Filmer Reminder', 'Filmer Reminder Days', 'Filmer Reminder Hour', 'Filmer Reminder Personal', 'Filmer Reminder Subject', 'Filmer Reminder Message'];
  var IND_REMIND_PURPOSE = 'Filmer reminder';  // Messages › Purpose (Sheet layout 2.247.0); Notes = indRemindNote (load-bearing: never reword)
  var IND_REMIND_SUBJECT = '{program}: you’re filming {game} on {day}';
  var IND_REMIND_MESSAGE = 'Hi {name},\n\nA reminder: you signed up to film {game}, {when}.\n\n{arrive}\n{pickup}\n{trip}\n\nReply to this email if something has changed.';
  function indRemindOptions(S) {
    S = S || {};
    var d = str(S['Filmer Reminder Days']) ? num(S['Filmer Reminder Days']) : null, h = str(S['Filmer Reminder Hour']) ? num(S['Filmer Reminder Hour']) : null;
    return { on: bool(S['Filmer Reminder']), days: d === null || !isFinite(d) ? 3 : Math.max(1, Math.min(14, Math.round(d))), hour: h === null || !isFinite(h) ? 7 : Math.max(5, Math.min(21, Math.round(h))),
      personal: bool(S['Filmer Reminder Personal']), subject: str(S['Filmer Reminder Subject']) || IND_REMIND_SUBJECT, message: str(S['Filmer Reminder Message']) || IND_REMIND_MESSAGE };
  }
  /** What one send is known by: the game and the student (a game moved after its reminder is Q-101's email, not a second reminder). */
  function indRemindKey(evKey, stuKey) { return 'ir:' + evKey + ':' + stuKey; }
  function indRemindNote(evKey, stuKey) { return 'game:' + evKey + ' · student:' + stuKey; }
  /** The reminders already sent this school year, from Messages: { 'ir:EV:ST': Sent At }. */
  function indRemindSent(M) {
    var out = {};
    ((M.db && M.db.Messages) || []).forEach(function (r) {
      if (str(r.Purpose) !== IND_REMIND_PURPOSE || str(r['School Year']) !== M.year) return;
      var m = /game:(\S+) · student:(\S+)/.exec(str(r.Notes)); if (!m) return;
      var k = indRemindKey(m[1], m[2]), at = str(r['Sent At']); if (!out[k] || at > out[k]) out[k] = at;
    });
    return out;
  }
  /** The email for one held game: its words filled in. The app's name for the student, never an address, phone or ID. */
  function indRemindMail(M, ev, su, o) {
    o = o || indRemindOptions(M.settings);
    var st = M.studentByKey[su.student], today = dayOf(M.now), prog = str(M.settings['Program Name']) || 'PiRaiders';
    var p = indPlanned(M, ev), pk = equipOutDue(M, ev.date), kit = pickupKit(M, ev, st.key);
    var at = function (dt) { var d = dt.slice(0, 10); return (d !== ev.date ? fmtDate(d) + ', ' : '') + fmtTime(dt.slice(11, 16)); };  // the day too when it isn't the game's (a game just after midnight)
    var arrive = p ? 'Be there by ' + at(p.start) + '; the work runs until about ' + at(p.end) + '.' : 'The start time isn’t set yet: check the sign-up sheet the day before.';
    var pickup = kit.out ? 'Your camera kit: ' + kit.kit + '.' : kit.kept ? 'You already have ' + kit.kit + '.' : pk < today ? 'Pick up a camera kit as soon as you can.' : pk === today ? 'Pick up a camera kit today.' : 'Pick up a camera kit on ' + fmtDate(pk) + '.';
    var trip = !indSchoolDay(M, ev) ? '' : leavingClass(su) ? 'It’s during the school day: you’re on the field trip, so you leave class for it.' : 'It’s during the school day and you’re not on the field trip. If you need to leave class for it, tell me today.';
    var v = { program: prog, name: (st.name || st.firstName).split(' ')[0], game: ev.name, day: fmtDate(ev.date), when: fmtDate(ev.date) + (isTime(ev.start) ? ' at ' + fmtTime(ev.start) : ''), arrive: arrive, pickup: pickup, trip: trip };
    var subject = fillMsg(o.subject, v).replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
    var text = fillMsg(o.message, v).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 20000);
    return { subject: subject, text: text };
  }
  /** Who gets a reminder on `M.now`'s day: offered, not cancelled, old or tentative independent games from tomorrow to Days before ahead
   * (exactly Days before ahead, or nearer for a sign-up made after that day: it goes on the next run, once, if the game is still after that run's day), held by a student (a
   * substitute still waiting isn't reminded), not reminded yet. sent: { key: 1 } (the server's record; Messages counts too).
   * → [{ key, event, student, name, date, subject, text }], soonest first. Student keys only. */
  function indRemindPlan(M, sent, o) {
    o = o || indRemindOptions(M.settings);
    var today = dayOf(M.now), until = addDays(today, o.days), had = Object.assign({}, indRemindSent(M), sent || {}), out = [];
    M.events.forEach(function (ev) {
      if (!ev.independent || !ev.offered || ev.cancelled || ev.old || ev.tentative || !isDate(ev.date) || ev.date <= today || ev.date > until || !ev.signup) return;
      var h = signupHolder(M, ev.signup); if (!h || h.to || h.old) return;
      var st = M.studentByKey[h.student]; if (!st) return;
      var key = indRemindKey(ev.key, st.key); if (had[key]) return;
      var m = indRemindMail(M, ev, h, o);
      out.push({ key: key, event: ev.key, student: st.key, name: weeklyName(st), date: ev.date, subject: m.subject, text: m.text });
    });
    return out.sort(function (a, b) { return (a.date + a.event).localeCompare(b.date + b.event); });
  }
  /** Q-104 (his Dec 10 words): the offered independent games that were played with nobody filming them: not cancelled, old or tentative,
   * in this school year, dated before today and at most INDUNFILMED_DAYS ago, and nobody held them (gameWho 'open'; a waiting substitute
   * counts as held). Only the last 14 days, so installing it doesn't bring back the whole fall. The To-do's MISSED- item reads it. */
  var INDUNFILMED_DAYS = 14;
  function indUnfilmed(M) {
    var today = dayOf(M.now), from = addDays(today, -INDUNFILMED_DAYS), yr = yearRange(M);
    return M.events.filter(function (ev) {
      if (!ev.independent || !ev.offered || ev.cancelled || ev.old || ev.tentative || !isDate(ev.date)) return false;
      if (ev.date >= today || ev.date < from || ev.date < yr.from || ev.date > yr.to) return false;
      var w = gameWho(M, ev); return !!w && w.state === 'open';
    }).sort(function (a, b) { return (a.date + a.key).localeCompare(b.date + b.key); });
  }
  /** The server's sent list (PR_INDREMIND_KEYS), trimmed before it is saved: a key stays only while its game is in this year's model and
   * still to come (or has no date yet); a past game's key goes, since indRemindPlan never plans a game dated today or earlier. Then the
   * oldest go until the list, as saved (JSON), is at most maxBytes in UTF-8 (default 8000: Google keeps 9 KB in one script property). */
  var IND_REMIND_KEEP_BYTES = 8000;
  function utf8Bytes(s) {
    var n = 0; s = str(s);
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 0x80) n += 1; else if (c < 0x800) n += 2; else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i++; } else n += 3; }
    return n;
  }
  function indRemindKeep(M, keys, maxBytes) {
    var today = dayOf(M.now), cap = maxBytes || IND_REMIND_KEEP_BYTES, seen = {}, out = [];
    (keys || []).forEach(function (k) {
      k = str(k); var m = /^ir:([^:]+):./.exec(k), ev = m && M.eventByKey[m[1]];
      if (!ev || seen[k] || (isDate(ev.date) && ev.date <= today)) return;
      seen[k] = 1; out.push(k);
    });
    while (out.length && utf8Bytes(JSON.stringify(out)) > cap) out.shift();
    return out;
  }
  /** The next daily run at or after now ('YYYY-MM-DDTHH:00'): today at the hour unless that hour is past or today's run went. */
  function indRemindNext(now, o, lastRun) {
    var today = dayOf(now), at = today + 'T' + pad(o.hour) + ':00';
    return at.slice(0, 13) < str(now).slice(0, 13) || str(lastRun).slice(0, 10) === today ? addDays(today, 1) + 'T' + pad(o.hour) + ':00' : at;
  }
  /** Independent › Games: the game's reminder line. "Reminder sent Dec 7", or, with reminders on, "Reminder goes Dec 7" for a held game
   * still to come. '' otherwise. */
  function indRemindLine(M, ev) {
    if (!ev || !ev.independent || !ev.signup) return '';
    var h = signupHolder(M, ev.signup), sent = h && indRemindSent(M)[indRemindKey(ev.key, h.student)];
    var md = function (d) { return fmtDate(d, { weekday: false }); };
    if (sent) return 'Reminder sent ' + md(sent.slice(0, 10));
    var o = indRemindOptions(M.settings), today = dayOf(M.now);
    if (!o.on || ev.cancelled || ev.old || ev.tentative || !ev.offered || !isDate(ev.date) || ev.date <= today || !h || !M.studentByKey[h.student]) return '';
    var go = addDays(ev.date, -o.days); if (go < today) go = today;
    if (go === today && +str(M.now).slice(11, 13) > o.hour) go = addDays(today, 1);  // today's run is over: the next one
    return go < ev.date ? 'Reminder goes ' + md(go) : '';
  }
  function equipItem(f) { return 'EQ-' + f.code + '-' + (f.event || 'kit') + '-' + (f.ref || hashText(f.text)); }
  function equipStatus(M) {
    var since = str(M.settings[equipSinceKey(M.year)]).slice(0, 10), now = M.now, today = dayOf(now), recs = M.equipment || [], out = [], flags = [];
    var DF = dropFootage(M);  // R-155 part 1 (3166): a placed drop-off is the Offloaded step when no equipment form answer says otherwise
    var tellLog = indTellLog(M), eqLog = {}, allFlags = []; ((M.db && M.db['To-do Log']) || []).forEach(function (r) { if (str(r['School Year']) === M.year && /^EQ-/.test(str(r.Item))) eqLog[str(r.Item)] = 1; });
    var first = function (k) { var st = M.studentByKey[k]; return st ? (st.name || st.firstName).split(' ')[0] : 'Someone'; };  // Q-102: the app's name (his preferred name), as the To-do says it
    // ref makes the To-do item's id unique per answer (or sign-up), so a new problem is never hidden by a ticked old one.
    // 2.32.0 bug-check: a flag whose To-do item you ticked (done or skipped) is settled: it leaves the Overview, its badge and Home (the To-do keeps it, ticked).
    var flag = function (code, ev, text, level, ref, todo) { var f = { code: code, event: ev ? ev.key : '', ref: str(ref), text: text, level: level || 'bad', todo: todo !== false }; f.settled = f.todo && !!eqLog[equipItem(f)]; allFlags.push(f); if (!f.settled) flags.push(f); return f; };
    var label = function (ev) { return fmtDate(ev.date) + ' ' + ev.type; };
    var dateOf = function (k) { return (M.eventByKey[k] || {}).date || ''; };
    // Kits: each checkout, the return that ends it, and a kit kept by the same student for their next game (the manual's "keep the kit").
    var checkouts = recs.filter(function (r) { return r.action === 'Checkout'; });
    var returnOf = function (c) { return recs.filter(function (r) { return r.action === 'Return' && r.kit === c.kit && r.at >= c.at; })[0] || null; };
    var nextOut = function (c) { return checkouts.filter(function (r) { return r.kit === c.kit && r.at > c.at && !r.old; })[0] || null; };  // 2.29.0 QA: an old answer never chains a kit
    var chain = function (c) {  // the checkouts this kit stays out for, until it comes back
      var list = [c], cur = c, ret = returnOf(c);
      for (var i = 0; i < 10; i++) { var n = nextOut(cur); if (!n || (ret && ret.at <= n.at) || n.student !== c.student) break; list.push(n); cur = n; }
      return list;
    };
    var kitAgain = {};
    checkouts.forEach(function (c) {
      var prev = checkouts.filter(function (r) { return r.kit === c.kit && r.at < c.at; }).pop();
      if (!prev || prev.old) return; var back = returnOf(prev);  // 2.29.0 QA: an old checkout with no return isn't a kit still out
      if (back && back.at <= c.at) return;
      if (prev.student === c.student && c.student) return;  // the same student kept it for their next game
      kitAgain[c.key] = prev;
    });
    var dueOf = function (c) {
      var ch = chain(c), last = ch[ch.length - 1], games = [].concat.apply([], ch.map(function (x) { return x.games; })).map(dateOf).filter(isDate).sort();
      return equipDue(M, games.pop() || dayOf(last.at));
    };
    // B-03 (backlog): kept for a later game of theirs (equipKeeps, the AV teachers' email's rule) = not late.
    var kept = function (c) { var ch = chain(c); return equipKeeps(M, { student: c.student, at: c.at, games: [].concat.apply([], ch.map(function (x) { return x.games; })) }); };
    // 2.51.0 (R-71, 1476): a kit's missing items are Inventory's To-do items when every one of them is an item there (else Independent says it, as before).
    var inInv = function (kit, labels) { return invKitItems(M, kit).length > 0 && labels.every(function (l) { return !!invLabelItem(M, kit, l); }); };
    var lateKits = {};  // kits flagged under a game, so the kit check below doesn't repeat them
    M.events.filter(function (e) { return e.independent && e.offered && e.signup && isDate(e.date); }).forEach(function (ev) {
      var su = ev.signup, h = signupHolder(M, su), old = h !== su ? h : null, who = old ? old.student : su.student, name = M.studentByKey[who] ? first(who) : (old || su).name.split(' ')[0] || 'Someone';  // bug-check: the name on the sheet for a non-student
      var end = ev.endDT || (ev.startDT ? addMin(ev.startDT, gameLen(M, ev)) : ev.date + 'T23:59');
      var mine = recs.filter(function (r) { return r.games.indexOf(ev.key) >= 0; });
      // The checkout for this game: the latest one naming it before the game ended (else the first one naming it).
      var outs = mine.filter(function (r) { return r.action === 'Checkout'; });
      var out1 = outs.filter(function (r) { return r.at <= end; }).pop() || outs[0] || null;
      var offs = mine.filter(function (r) { return r.action !== 'Checkout' && r.outcome; });
      var ret = out1 ? returnOf(out1) : null;
      var steps = {}, gf = [], add = function (code, text, level, ref, todo) { var f = flag(code, ev, name + ', ' + label(ev) + ': ' + text, level, ref, todo); f.student = str(who); if (!f.settled) gf.push(f); };  // 2.35.0 bug-check: who holds the game (the one Show me opens)
      if (ev.cancelled) { steps.signup = { state: 'bad', text: 'Cancelled' }; out.push({ event: ev, steps: steps, flags: gf }); return; }
      // 1. Signed up
      var st = M.studentByKey[who], cl = st ? clearedToFilm(M, st) : null;
      steps.signup = { state: 'done', text: su.name };
      var ahead = ev.date >= today;  // a game already played needs no warning about a clash
      if (!st) { steps.signup = { state: 'bad', text: su.name + ' isn’t one of your students' }; }
      else if (!cl.ok) { steps.signup = { state: 'bad', text: 'Not cleared: ' + cl.missing.join(', ') }; if (ahead) add('notCleared', 'not cleared to film (' + cl.missing.join(', ') + ')', 'bad', su.key); }  // 2.25.1: not for a game already played
      if (ahead && indMovedUntold(M, ev, tellLog)) add('gameChanged', 'the game moved after they signed up: tell them the new time', 'warn', su.key, false);  // the To-do has "Tell … the new time"
      // 2.37.0 (R-47, decision 1064): no drive question. Signing up for a game is the commitment to get there.
      var mineSu = old || su;
      if (ahead && st && indSchoolDay(M, ev) && !str(mineSu.leaving)) add('leaving', 'a school-day game, and Leaving class? is blank, so no field trip', 'warn', su.key, false);
      if (ahead && st && ev.startDT) {
        var gs = addMin(ev.startDT, -gameCall(M, ev)), clash = M.shifts.filter(function (s) { return !s.cancelled && s.start && s.end && s.date === ev.date && studentsOnShift(M, s)[who] && s.start < end && gs < s.end; })[0];
        if (clash) add('crewClash', 'also on the crew for ' + clash.label + ' (' + fmtRange(clash.start, clash.end) + ')', 'bad', su.key + clash.key);
        // 2.25.1 bug-check: signed up for two independent games that clash. 2.47.0 (R-68): a doubleheader at one school is fine; East and
        // High too close to drive between is the clash (indPairClash). One flag per pair, on the earlier game, naming the later one.
        M.events.forEach(function (e2) {
          if (e2 === ev || !e2.independent || e2.cancelled || !e2.offered || !e2.signup || e2.date !== ev.date || !e2.startDT) return;
          var h2 = signupHolder(M, e2.signup), w2 = h2 ? h2.student : ''; if (!w2 || w2 !== who) return;
          if (e2.startDT < ev.startDT || (e2.startDT === ev.startDT && e2.key < ev.key)) return;  // the earlier game of the pair speaks for both
          var c = indPairClash(M, ev, e2); if (!c) return;
          add('indClash', c.text, 'bad', [ev.key, e2.key].sort().join('+'));
        });
      }
      // Steps 2–5 count from the day you made the equipment form (decision 368: this year stays on today's form).
      var pl = indPlanned(M, ev), plt = pl ? fmtHours(pl.hours) + ' planned' : '';  // 2.17.1: the estimate, shown on the last step
      if ((!since || ev.date < since) && !ev.old) { ['out', 'offload', 'return', 'hours'].forEach(function (k) { steps[k] = { state: 'na', text: since ? 'Before the equipment form' : 'No equipment form yet' }; }); if (plt) steps.hours.text = plt; if (DF[ev.key]) steps.offload = dropStep(DF[ev.key]); out.push({ event: ev, steps: steps, flags: gf }); return; }
      // 2. Camera out
      if (out1) {
        steps.out = { state: 'done', text: out1.kit + ', card ' + out1.card + ' · ' + fmtDate(out1.at.slice(0, 10)) };
        if (out1.student && out1.student !== who) { steps.out.state = 'bad'; add('notTheirGame', first(out1.student) + ' checked out a kit for it', 'bad', out1.key); }
        if (kitAgain[out1.key] && !(returnOf(kitAgain[out1.key]) && ret)) {  /* 2.32.0 bug-check: settled once both kits are back */ steps.out.state = 'bad'; add('kitOut', out1.kit + ' was still out with ' + first(kitAgain[out1.key].student) + ' when it was checked out again', 'bad', out1.key); }
        if (out1.missing.length) { steps.out.state = 'bad'; if (!inInv(out1.kit, out1.missing)) add('returnProblem', 'checked out without ' + out1.missing.join(', ').toLowerCase(), 'bad', out1.key); }  // 2.51.0 (1476): else Inventory's
      } else if (ev.date < today || equipOutDue(M, ev.date) <= today) { /* 2.32.0 bug-check: Camera Out Days counts school days back from the game */ steps.out = { state: 'bad', text: 'No checkout' }; add('noCamera', ev.date < today ? 'no checkout was recorded' : 'no camera checked out yet', 'bad', su.key); }
      else steps.out = { state: 'todo', text: 'Not yet' };
      // 3. Offloaded
      var off = offs[offs.length - 1] || null;
      if (off) {
        var good = off.outcome === 'Fully offloaded';
        steps.offload = { state: good ? 'done' : 'bad', text: off.outcome + ' · ' + fmtDate(off.at.slice(0, 10)) };
        if (!good) add('footage', off.outcome === 'Nothing recorded' ? 'nothing was recorded' : off.outcome === 'Placed in Unidentified Footage' ? 'the footage went to Unidentified Footage' : 'the footage isn’t fully offloaded', 'bad', off.key);
        if (off.formatted === 'Yes' && !good && off.outcome !== 'Nothing recorded') add('formattedEarly', 'card ' + off.card + ' was formatted before the footage was fully offloaded', 'bad', off.key);
        if (off.student && off.student !== who) add('notTheirGame', first(off.student) + ' offloaded it', 'warn', off.key);
        if (good && !DF[ev.key] && ev.footage && ev.footageCount === 0 && ev.footageAt && ev.footageAt >= addMin(off.at, 1440)) { steps.offload.state = 'bad'; add('footage', 'the footage folder is empty a day after the offload', 'bad', off.key + 'F'); }
      } else if (DF[ev.key]) steps.offload = dropStep(DF[ev.key]);
      else if (now > addMin(end, 60 * equipTiming(M, 'Equipment Offload Hours'))) { steps.offload = { state: 'bad', text: 'No offload' }; add('noOffload', 'no offload ' + equipTiming(M, 'Equipment Offload Hours') + ' hours after the game', 'bad', su.key); }
      else steps.offload = { state: 'todo', text: 'Not yet' };
      // 4. Returned
      if (ret) {
        steps['return'] = { state: ret.missing.length || ret.notes ? 'bad' : 'done', text: ret.kit + ' · ' + fmtDate(ret.at.slice(0, 10)) };
        if (ret.missing.length && !inInv(ret.kit, ret.missing)) add('returnProblem', ret.kit + ' came back without ' + ret.missing.join(', ').toLowerCase(), 'bad', ret.key);
        else if (ret.notes && !ret.missing.length && !(ret.works && invKitItems(M, ret.kit).length)) add('returnProblem', 'return note: ' + ret.notes, 'warn', ret.key);  // 2.51.0: a kit page's answer is Inventory's
      } else if (out1) {
        var due = dueOf(out1);
        if (today > due && kept(out1)) steps['return'] = { state: 'todo', text: 'Kept for their next game' };
        else if (today > due) { steps['return'] = { state: 'bad', text: 'Due ' + fmtDate(due) }; if (!lateKits[out1.kit]) add('returnLate', out1.kit + ' was due back ' + fmtDate(due), 'bad', out1.key); lateKits[out1.kit] = 1; }  // one late kit, one flag
        else steps['return'] = { state: 'todo', text: 'Due ' + fmtDate(due) };
      } else steps['return'] = { state: 'todo', text: '' };
      // 5. Report (2.17.1): the Completion Report came in; the text is the planned hours (Skyward has the clocked ones).
      var rep = mine.filter(function (r) { return r.action !== 'Checkout' && (r.where || r.locker || r.report || (r.clockIn && r.clockOut)); }).pop();
      steps.hours = rep ? { state: 'done', text: plt || 'Report in' } : { state: 'todo', text: plt };
      out.push({ event: ev, steps: steps, flags: gf });
    });
    // A kit still out and late, whatever happened to its game (cancelled, not offered, someone else's).
    if (since) checkouts.forEach(function (c) {
      if (lateKits[c.kit] || returnOf(c) || dayOf(c.at) < since) return;
      var n = nextOut(c); if (n) return;  // the newest checkout of the kit speaks for it
      var due = dueOf(c); if (today <= due || kept(c)) return;
      lateKits[c.kit] = 1;
      flag('returnLate', null, first(c.student) + ': ' + c.kit + ' was due back ' + fmtDate(due) + ' and isn’t back', 'bad', c.key);
    });
    // An answer from someone who isn't one of your students.
    recs.filter(function (r) { return !r.student && r.email; }).forEach(function (r) { flag('unknown', null, 'Equipment form: ' + r.email + ' isn’t one of your students (' + r.action.toLowerCase() + ', ' + fmtDate(r.at.slice(0, 10)) + ')', 'warn', r.key); });
    // R-15 (870): old data (Imported from old data) shows what it has and never raises a flag; a step it can't have reads "Not in the old data".
    var oldRefs = recs.filter(function (r) { return r.old; }).map(function (r) { return r.key; }).concat((M.signups || []).filter(function (s) { return s.old; }).map(function (s) { return s.key; }));
    var quiet = function (f) { var ev = f.event ? M.eventByKey[f.event] : null; return (ev && ev.old) || oldRefs.some(function (k) { return f.ref.indexOf(k) === 0; }); };
    if (oldRefs.length || M.events.some(function (e) { return e.old; })) {
      flags = flags.filter(function (f) { return !quiet(f); }); allFlags = allFlags.filter(function (f) { return !quiet(f); });
      out.forEach(function (g) {
        g.flags = g.flags.filter(function (f) { return !quiet(f); });
        // 895: the old drop-off folder scan: footage found, or "No footage found" (shown, never flagged).
        if (g.event.old && g.event.footageAt && (!g.steps.offload || g.steps.offload.state !== 'done')) g.steps.offload = g.event.footageCount > 0 ? { state: 'done', text: plural(g.event.footageCount, 'file') + ' in the old drop-off folder' } : { state: 'na', text: 'No footage found' };
        if (g.event.old) Object.keys(g.steps).forEach(function (k) { var s = g.steps[k]; if (k !== 'signup' && s.text !== 'No footage found' && (s.state === 'todo' || /^(No |Due |Not yet)/.test(s.text) || !s.text)) g.steps[k] = { state: 'na', text: s.state === 'todo' && s.text && k === 'hours' ? s.text : 'Not in the old data' }; });
      });
    }
    return { games: out, flags: flags, allFlags: allFlags, byEvent: out.reduce(function (o, g) { o[g.event.key] = g; return o; }, {}) };
  }
  /** 2.114.0 (R-128): the games whose footage folder was counted with files in the last FOOTAGE_LOOK_DAYS days (the To-do's
   * "Look at the footage"). One rule for every way footage arrives: today the count a day after the offload (equipCountFootage_);
   * R-57's recordings and R-155's drop-offs feed it later. Never a cancelled game, an old one, or one in another school year. */
  var FOOTAGE_LOOK_DAYS = 14;
  function footageToLook(M) {
    if (M.readOnly) return [];  // bug-check: a closed school year lists none
    var today = dayOf(M.now), yr = yearRange(M), out = [], DF = dropFootage(M);
    var fresh = function (at) { return isDate(at) && at <= today && addDays(at, FOOTAGE_LOOK_DAYS) >= today; };
    M.events.forEach(function (ev) {
      if (ev.cancelled || ev.old || !isDate(ev.date) || ev.date < yr.from) return;
      // R-155 part 1 (3166): the game's placed drop-offs count too (one row per game; their newest seen date when later than the count)
      var df = DF[ev.key], at = ev.footage && ev.footageCount > 0 ? str(ev.footageAt).slice(0, 10) : '', dat = df ? dayOf(df.at) : '';
      if (!fresh(at)) at = ''; if (!fresh(dat)) dat = ''; if (!at && !dat) return;
      var h = ev.signup ? signupHolder(M, ev.signup) : null, st = h && M.studentByKey[h.student];
      out.push({ event: ev, count: (at ? ev.footageCount : 0) + (dat ? df.files - (at ? df.own : 0) : 0),  /* bug-check: never the same files twice */ at: dat > at ? dat : at, folder: ev.footage || (df && df.drops[0].kind !== 'File' ? df.drops[0].id : ''), drop: df ? df.drops[0] : null, first: st ? str(st.firstName || st.name).split(' ')[0] : '' });
    });
    return out.sort(function (a, b) { return a.at.localeCompare(b.at) || a.event.date.localeCompare(b.event.date); });
  }
  function footageLookItem(ev) { return 'FOOT-' + ev.key; }

  /* ---------------------------------------------------------------- R-155 part 1: drop-offs found on their own (decisions 3313–3320)
   * The Drop Off folder is the footage folder (Settings `Footage Folder ID`, 3160). Each school's folder is found by its short name
   * (WHS, WEHS) in the folder's name (3161). The server lists what is in them (names, sizes, dates; never a file's content), matches who
   * uploaded it to a student on file on the server (never stored, 3168), and dropPlan decides: a sure one is placed on its game by
   * itself (3162, 3164); anything else waits in To place (3163; part 2 lists them). A placed drop-off ticks the game's Offloaded step
   * and Look at the footage (3166). */
  var DROP_TAB = 'Drop-offs', DROP_SCHOOLS_KEY = 'Drop-off School Folders', DROP_LAST_KEY = 'Drop-off Last Look', DROP_WEEK = 7, DROP_TODAY_DAYS = 7;
  var DROP_OWN_WHY = 'in the app’s own folder for this game';
  var DROP_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function dropJson(S, k) { try { var v = JSON.parse(str(S && S[k]) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  /** Settings › Drop-off School Folders: { school (as in Lists › Schools): { id, name } } → { school: folder id } (names: dropSchoolNames). */
  function dropSchoolFolders(S) { var o = dropJson(S, DROP_SCHOOLS_KEY), out = {}; Object.keys(o).forEach(function (k) { var v = o[k], id = v && typeof v === 'object' ? str(v.id) : str(v); if (id) out[k] = id; }); return out; }
  function dropSchoolNames(S) { var o = dropJson(S, DROP_SCHOOLS_KEY), out = {}; Object.keys(o).forEach(function (k) { var v = o[k]; if (v && typeof v === 'object' && str(v.id)) out[k] = str(v.name) || 'a folder'; }); return out; }
  /** Settings › Drop-off Last Look: { at, seen, placed, toPlace, why }. */
  function dropLastLook(S) { var o = dropJson(S, DROP_LAST_KEY); return { at: str(o.at).slice(0, 16), seen: num(o.seen) || 0, placed: num(o.placed) || 0, toPlace: num(o.toPlace) || 0, why: str(o.why) }; }
  /** The first look reaches back to Aug 1 of the school year (3165). */
  function dropFirstSince(year) { return str(year).slice(0, 4) + '-08-01T00:00'; }
  /** Which school a folder name is for: a school whose short name (WHS, WEHS) is a word in it; the longest short name wins (WEHS before WHS). '' = none. */
  /** Q-001 (his call 3604): two top-level folders with one school's short name ("WEHS Archive", "WEHS File Drop Off"): does `name` win
   * over `had` (the one taken so far, '' = none)? The one whose name has "Drop Off" (drop-off, dropoff) wins; otherwise the first stays. */
  function dropSchoolBetter(had, name) {
    var dropOff = function (s) { return /drop[\s\-_]*off/i.test(str(s)); };
    return !str(had) || (dropOff(name) && !dropOff(had));
  }
  function dropSchoolOf(M, name) {
    var words = str(name).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean), best = '', len = 0;
    ((M.db && M.db.Lists) || []).map(function (l) { return str(l.Schools); }).filter(Boolean).forEach(function (sc) {
      var sh = str(schoolShort(M, sc)).toUpperCase(); if (sh.length < 2 || words.indexOf(sh) < 0 || sh.length <= len) return; best = sc; len = sh.length;
    });
    return best;
  }
  /** The month-days a name mentions: 0904, 260904, 9/4, 9-4, Sep 4, September 4th → ['09-04']. */
  function dropDates(name) {
    var s = str(name).toLowerCase(), out = [], add = function (m, d) { m = Number(m); d = Number(d); if (m >= 1 && m <= 12 && d >= 1 && d <= 31) { var k = ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2); if (out.indexOf(k) < 0) out.push(k); } };
    var re, x;
    re = /(?:^|[^0-9])(?:\d{2})?(\d{2})(\d{2})(?![0-9])/g; while ((x = re.exec(s))) add(x[1], x[2]);
    re = /(?:^|[^0-9])(\d{1,2})[\/\-.](\d{1,2})(?![0-9])/g; while ((x = re.exec(s))) add(x[1], x[2]);
    re = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})(?![0-9])/g; while ((x = re.exec(s))) add(DROP_MONTHS.indexOf(x[1]) + 1, x[2]);
    return out;
  }
  /* R-183 (row 24w; his Nov 19 report): the layout he and the students use is school › sport › game ("WEHS File Drop Off › WEHS Tennis ›
   * 1006 Tennis vs Sachse"). A folder whose name, with the schools' short names and names taken out, is one of the Event Types, with no
   * date and no "vs" in it, is a sport level (3931): the look opens it and each folder inside is a drop-off; its loose files are one
   * drop-off per day added (3932), Drive ID "<sport folder id>:<YYYY-MM-DD>". One level only (3935). → the Event Type's name, or ''. */
  function dropSportOf(M, name) {
    var s = str(name); if (!s || dropDates(s).length || /(^|[^a-z])vs?\.?(\s|$)/i.test(s)) return '';
    var skip = {}; ((M.db && M.db.Lists) || []).forEach(function (l) { var sc = str(l.Schools); if (!sc) return; skip[str(schoolShort(M, sc)).toUpperCase()] = 1; skip[sc.toUpperCase()] = 1; });
    var key = function (x) { return str(x).toUpperCase().split(/[^A-Z0-9]+/).filter(function (w) { return w && !skip[w]; }).join(' '); };
    var k = key(s), hit = ''; if (!k) return '';
    Object.keys(M.types || {}).sort().forEach(function (t) { if (!hit && key(M.types[t].name) === k) hit = M.types[t].name; });
    return hit;
  }
  /** A group of loose files in a sport folder: "SPORTID:2026-10-08" → { folder: 'SPORTID', day: '2026-10-08' }; anything else → null. */
  function dropDayGroup(id) { var m = /^(.+):(\d{4}-\d{2}-\d{2})$/.exec(str(id)); return m ? { folder: m[1], day: m[2] } : null; }
  function dropFirst(M, k) { var st = M.studentByKey[k]; return st ? str(st.firstName || st.name).split(' ')[0] : ''; }
  /** The independent games a drop-off could be: this school year by date, not cancelled, started before the upload. R-183 reopened (his
   * Nov 20 report): a game brought over from his old sheet ("Imported from old data") counts like any other when its date is in this
   * school year; it used to be left out, so his fall games were neither matched nor in Place on… (decision 3954). */
  function dropYearGame(M, e) { var yr = yearRange(M); return !!(e && e.independent && !e.cancelled && isDate(e.date) && e.date >= yr.from && e.date <= yr.to); }
  function dropGames(M, at) {
    return M.events.filter(function (e) { return dropYearGame(M, e) && (e.startDT || e.date + 'T00:00') <= (at || '9999'); });
  }
  /** The sport a drop-off is known to be: the sport folder it sits in, else an Event Type's name as words in its own name (only
   * when exactly one is; never Other). '' when neither. */
  function dropSportKnown(M, d) {
    if (str(d.sport)) return str(d.sport);
    var w = ' ' + norm(d.name).replace(/[^a-z0-9]+/g, ' ') + ' ', hits = [];
    Object.keys(M.types || {}).forEach(function (t) {
      var n = str(M.types[t].name), k = norm(n).replace(/[^a-z0-9]+/g, ' ').trim();
      if (k && k !== 'other' && w.indexOf(' ' + k + ' ') >= 0 && hits.indexOf(n) < 0) hits.push(n);
    });
    return hits.length === 1 ? hits[0] : '';  // bug-check: two sports in its name ("Football scrimmage") → not known, no filter
  }
  /** One drop-off → { sure: event key or '', guess: event key or '', why } (3162, 3163).
   * d: { id, parent, name, student, at, school, area: 'school' | 'loose' (Unidentified, Both, a folder students made) | 'top' }. */
  function dropMatch(M, d) {
    var own = M.events.filter(function (e) { return e.footage && !e.cancelled && (e.footage === d.id || e.footage === d.parent); })[0];
    if (own) return { sure: own.key, guess: '', why: DROP_OWN_WHY };
    var games = dropGames(M, d.at), at = dayOf(d.at), first = d.student ? dropFirst(M, d.student) : '';
    var held = d.student ? heldSignups(M).filter(function (s) { return s.student === d.student; }).map(function (s) { return M.eventByKey[s.event]; })
      .filter(function (e) { return e && games.indexOf(e) >= 0 && e.date >= addDays(at, -DROP_WEEK) && e.date <= at; }) : [];
    var why;
    if (d.area !== 'school') why = /unidentified/i.test(d.path) ? 'Unidentified always waits for you' : 'not in a school’s folder';
    else if (!d.student) why = 'from someone who isn’t a student on file';
    else if (held.length === 1 && held[0].home === d.school) return { sure: held[0].key, guess: '', why: first + '’s upload, their only game that week' };
    else why = held.length > 1 ? 'two games that week' : held.length ? 'their game that week is at the other school' : 'no game of theirs that week';
    // A guess: the date in the name, then the sport and opponent; the student's games of the week first.
    var md = dropDates(d.name), pool = held.length ? held : games.filter(function (e) { return e.date >= addDays(at, -60); });
    var c = md.length ? pool.filter(function (e) { return md.indexOf(e.date.slice(5)) >= 0; }) : pool.slice();
    if (!md.length && pool !== held) c = [];
    if (d.school) { var s2 = c.filter(function (e) { return e.home === d.school; }); if (s2.length) c = s2; }
    // R-183: the sport folder it was in, or a sport in its name. Reopened Nov 20 (decision 3955): a known sport is never crossed; no game of that
    // sport → no guess (a Volleyball drop-off was guessed onto a Tennis game the same day).
    var sp = dropSportKnown(M, d); if (sp) c = c.filter(function (e) { return norm(e.type) === norm(sp); });
    if (c.length > 1) {
      var lw = str(d.name).toLowerCase(), hit = function (w) { w = str(w).toLowerCase(); return w.length >= 3 && lw.indexOf(w) >= 0; };
      var s3 = c.filter(function (e) { return hit(e.type) || hit(e.away) || (str(e.type).length > 3 && hit(str(e.type).slice(0, 4))); }); if (s3.length) c = s3;
    }
    return { sure: '', guess: c.length === 1 ? c[0].key : '', why: c.length === 1 || why !== 'no game of theirs that week' ? why : 'no game found' };
  }
  /** A Drop-offs row → the look's item for dropMatch, from its Path ("WEHS File Drop Off › WEHS Tennis": the top folder gives the school
   * and the area, a second part that is a sport folder gives the sport; no path: loose at the top). */
  function dropRowItem(M, r) {
    var parts = str(r.Path).split(' › ').map(str).filter(Boolean), top = parts[0] || '', sc = top ? dropSchoolOf(M, top) : '', dg = dropDayGroup(r['Drive ID']);
    return { id: str(r['Drive ID']), parent: dg ? dg.folder : '', kind: str(r.Kind), name: str(r.Name), path: str(r.Path), student: str(r['Student Key']), at: str(r['Uploaded At']).slice(0, 16) || str(r['Seen At']).slice(0, 16),
      files: num(r.Files) || 0, bytes: num(r.Bytes) || 0, school: sc, area: !top ? 'top' : sc ? 'school' : 'loose', sport: parts[1] ? dropSportOf(M, parts[1]) : '' };
  }
  /** The look's result → the rows to add and the counts to change. found: [{ id, parent, kind, name, path, student, at, files, bytes, school, area }];
   * an item already in the tab (any year) only has its Files and Bytes brought up to date; an empty one (0 files) is left for the next look.
   * o: { now, keyMax }. → { adds: [rows], updates: [{ key, Files, Bytes }], placed, toPlace, seen }. */
  function dropPlan(M, found, o) {
    o = o || {}; var known = {}, used = [], adds = [], updates = [], placed = 0, toPlace = 0, seen = 0, rematched = 0;
    ((M.db && M.db[DROP_TAB]) || []).forEach(function (r) { if (str(r['Drive ID'])) known[str(r['Drive ID'])] = r; });
    var rows = ((M.db && M.db[DROP_TAB]) || []).concat(o.keyMax ? [{ 'Drop Key': o.keyMax }] : []);
    var place = {}, ptKey = function (kind, path, name) { return [kind === 'File' ? 'File' : 'Folder', str(path), str(name)].join('\u0001'); };
    if (o.byPlace) ((M.db && M.db[DROP_TAB]) || []).forEach(function (r) { var pk = ptKey(r.Kind, r.Path, r.Name); if (str(r['School Year']) === str(M.year) && !place[pk]) place[pk] = r; });
    (found || []).forEach(function (d) {
      var k = known[str(d.id)];
      if (!k && o.byPlace && str(d.id) && d.kind !== 'File') {
        var pk2 = ptKey(d.kind, d.path, d.name), tw = place[pk2];
        if (tw) {
          delete place[pk2]; known[str(d.id)] = tw;
          updates.push({ key: str(tw['Drop Key']), Files: num(d.files) || 0, Bytes: num(d.bytes) || 0, set: { 'Drive ID': str(d.id) } });
          return;
        }
      }
      if (k) { if (num(k.Files) !== num(d.files) || num(k.Bytes) !== num(d.bytes)) updates.push({ key: str(k['Drop Key']), Files: num(d.files) || 0, Bytes: num(d.bytes) || 0 }); return; }
      if (!(num(d.files) > 0) || !str(d.id)) return;
      var m = dropMatch(M, d), key = nextKey(DROP_TAB, rows, used); used.push(key); known[str(d.id)] = { 'Drop Key': key }; seen++;
      if (m.sure) placed++; else toPlace++;
      adds.push({ 'Drop Key': key, 'School Year': M.year, 'Drive ID': str(d.id), Kind: d.kind === 'File' ? 'File' : 'Folder', Name: str(d.name), Path: str(d.path), 'Student Key': str(d.student),
        'Uploaded At': str(d.at).slice(0, 16), 'Seen At': str(o.now).slice(0, 16), Files: num(d.files) || 0, Bytes: num(d.bytes) || 0, 'Event Key': m.sure, 'Placed By': m.sure ? 'App' : '',
        State: m.sure ? 'Placed' : 'To place', Guess: m.guess, Why: m.why });
    });
    // R-183 (3933): a row the app wrote for what is now a sport level (o.levels: their Drive IDs, seen in this look) goes; the drop-offs
    // inside it come in instead. One he placed himself or hid (Not a game) is never touched.
    var lv = {}; (o.levels || []).forEach(function (id) { lv[str(id)] = 1; });
    var removes = ((M.db && M.db[DROP_TAB]) || []).filter(function (r) {
      return lv[str(r['Drive ID'])] && str(r['Placed By']) !== 'You' && str(r.State).toLowerCase() !== DROP_HIDDEN.toLowerCase();
    }).map(function (r) { return str(r['Drop Key']); });
    // R-183 reopened (decision 3956): every look matches again this year's rows the app left in To place (no game; not hidden, not placed or taken
    // off a game by him), from what the row holds (the look doesn't list a known drop-off again unless it changed), so games the app
    // couldn't see before are found. A row taken out above, or his own, is never touched.
    ((M.db && M.db[DROP_TAB]) || []).forEach(function (r) {
      if (str(r['School Year']) !== str(M.year) || str(r.State) !== 'To place' || str(r['Event Key']) || str(r['Placed By']) || /^you took it off/i.test(str(r.Why)) || removes.indexOf(str(r['Drop Key'])) >= 0) return;
      var m2 = dropMatch(M, dropRowItem(M, r)), set = null;
      if (m2.sure) { set = { 'Event Key': m2.sure, 'Placed By': 'App', State: 'Placed', Guess: '', Why: m2.why }; rematched++; }
      else if (m2.guess !== str(r.Guess) || m2.why !== str(r.Why)) set = { Guess: m2.guess, Why: m2.why };
      if (!set) return;
      var u = updates.filter(function (x) { return x.key === str(r['Drop Key']); })[0];
      if (!u) { u = { key: str(r['Drop Key']), Files: num(r.Files) || 0, Bytes: num(r.Bytes) || 0 }; updates.push(u); }
      u.set = Object.assign({}, u.set || {}, set);
    });
    return { adds: adds, updates: updates, removes: removes, placed: placed, toPlace: toPlace, seen: seen, rematched: rematched };
  }
  /** The placed drop-offs of each game: { eventKey: { files, bytes, at (the latest seen), drops: [...] } } (3171: all of them, the count is their total). */
  function dropFootage(M) {
    var out = {};
    (M.drops || []).forEach(function (d) {
      if (d.state !== 'Placed' || !d.event || !M.eventByKey[d.event]) return;
      var o = out[d.event] = out[d.event] || { files: 0, bytes: 0, at: '', drops: [], own: 0 };
      if (d.why === DROP_OWN_WHY) o.own += d.files;  // inside the game's own footage folder: its count already has these files
      o.files += d.files; o.bytes += d.bytes; o.drops.push(d); if (d.seenAt > o.at) o.at = d.seenAt;
    });
    return out;
  }
  function dropSize(b) { b = num(b) || 0; return b >= 1e9 ? (Math.round(b / 1e8) / 10) + ' GB' : b >= 1e6 ? (Math.round(b / 1e5) / 10) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'; }
  /** The Offloaded step from drop-offs: "Dropped off · 14 files · Sep 5". */
  function dropStep(f) { return { state: 'done', text: 'Dropped off · ' + plural(f.files, 'file') + ' · ' + fmtDate(dayOf(f.at)), drop: true }; }
  /** A drop-off's line on its game: "WEHS File Drop Off › 0904 VB Sachse · seen Sep 5, 9:12 PM · 14 files, 38 GB · placed by the app (…)". */
  function dropLine(M, d) {
    var who = d.by === 'App' ? 'placed by the app' + (d.why ? ' (' + d.why + ')' : '') : 'placed by you';
    return [d.path ? d.path + ' › ' + d.name : d.name, 'seen ' + fmtDate(dayOf(d.seenAt)) + (d.seenAt.length > 10 ? ', ' + fmtTime(d.seenAt) : ''), plural(d.files, 'file') + ', ' + dropSize(d.bytes), who].join(' · ');
  }
  /** Today's "N drop-offs placed · Undo" (3164): the app's own placings seen in the last DROP_TODAY_DAYS days, still placed. */
  function dropPlacedRecently(M) {
    if (M.readOnly) return [];
    var from = addDays(dayOf(M.now), -DROP_TODAY_DAYS);
    return (M.drops || []).filter(function (d) { return d.state === 'Placed' && d.by === 'App' && dayOf(d.seenAt) >= from && M.eventByKey[d.event]; });
  }
  /** Not this game / Undo: the drop-off waits in To place (its guess is the game it was on). */
  function dropUnplacePatch(d) { return { 'Event Key': '', 'Placed By': '', State: 'To place', Guess: d.event || d.guess, Why: 'you took it off ' + (d.event ? 'its game' : 'a game') }; }

  /* R-155 part 2 (To place; decisions 3163, 3171, 3173): the drop-offs the app couldn't place for sure wait on Independent › Sign-ups ›
   * To place, each with Place (its guess), Place on… (any independent game this year) and Not a game (hidden; Show hidden brings it back).
   * A placed one whose game is gone (deleted) waits here too. */
  var DROP_HIDDEN = 'Not a game';
  /** A drop-off's state: 'placed' (on a game that's still there), 'hidden' (Not a game) or 'toplace'. */
  function dropState(M, d) {
    var s = str(d && d.state).toLowerCase();
    if (s === DROP_HIDDEN.toLowerCase()) return 'hidden';
    return s === 'placed' && d.event && M.eventByKey[d.event] ? 'placed' : 'toplace';
  }
  /** A game a drop-off can go on: an independent game of this school year (by its date; old data too, R-183 reopened), not cancelled. */
  function dropGameOk(M, ev) { return dropYearGame(M, ev); }
  /** To place (o.hidden: the Not a game ones instead), newest first: [{ d, guess (an event or null), who (the student's name or ''), day }]. */
  function dropToPlace(M, o) {
    var want = o && o.hidden ? 'hidden' : 'toplace';
    return (M.drops || []).filter(function (d) { return dropState(M, d) === want; }).map(function (d) {
      var g = M.eventByKey[d.guess], st = d.student && M.studentByKey[d.student];
      return { d: d, guess: dropGameOk(M, g) ? g : null, who: st ? str(st.name) : '', day: dayOf(d.at || d.seenAt) };
    }).sort(function (a, b) { return b.d.seenAt.localeCompare(a.d.seenAt) || b.d.key.localeCompare(a.d.key); });
  }
  /** Place on…'s games (R-183, 3934): this year's sign-up-sheet games (independent, offered, not cancelled), plus the guess and the game
   * it is on even when not offered; the guess first, then by sport: the sport played most recently first (the ones in season), sports
   * with no game played yet last, A to Z; within a sport the games played so far, newest first, then the ones still to come, soonest
   * first (3936). Was (R-155): every independent game this year by distance from the upload day, which buried a sign-up-sheet game among
   * the not-offered ones of the same weeks. */
  function dropPlaceGames(M, d) {
    var g = str(d && d.guess), on = str(d && d.event), today = dayOf(M.now), later = function (e) { return str(e.date) > today ? 1 : 0; };
    var when = function (e) { return str(e.date) + 'T' + (str(e.startDT).slice(11, 16) || '00:00'); };
    var list = M.events.filter(function (e) { return dropGameOk(M, e) && (e.offered || e.key === g || e.key === on); }), last = {};
    list.forEach(function (e) { var t = norm(e.type); if (!later(e) && str(e.date) > (last[t] || '')) last[t] = str(e.date); });
    return list.sort(function (a, b) {
      var ta = norm(a.type), tb = norm(b.type);
      return (b.key === g ? 1 : 0) - (a.key === g ? 1 : 0) || (ta === tb ? 0 : (last[tb] || '').localeCompare(last[ta] || '') || ta.localeCompare(tb)) || later(a) - later(b) ||
        (later(a) ? when(a).localeCompare(when(b)) : when(b).localeCompare(when(a))) || a.key.localeCompare(b.key);
    });
  }
  /** The same games in groups for the window: [{ name: 'Likely' | the sport, games: [...] }] (the guess alone in Likely, first). */
  function dropPlaceGroups(M, d) {
    var out = [], by = {}, g = str(d && d.guess);
    dropPlaceGames(M, d).forEach(function (e) {
      var n = e.key === g ? 'Likely' : str(e.type) || 'Other';
      if (!by[n]) { by[n] = { name: n, games: [] }; out.push(by[n]); }
      by[n].games.push(e);
    });
    return out;
  }
  /** One game's line in Place on…: "Thu Oct 8 · East vs High" (the home school, then the opponent, ours by its short word); the event's name
   * when it has no opponent. */
  function dropGameLine(M, ev) {
    var ours = ((M.db && M.db.Lists) || []).map(function (l) { return str(l.Schools); }).filter(Boolean);
    var away = str(ev.away), home = str(ev.home);
    var bare = function (x) { return norm(x).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+(high school|high|hs)\s*$/, '').trim(); };
    ours.forEach(function (sc) {  // "Wylie East High School" (its campus name, Setup › Field trips › Campuses) → East
      var camp = (M.db.Campuses || []).filter(function (x) { return str(x.School) === sc; }).map(function (x) { return str(x['Campus Name']); });
      if (bare(away) && (bare(away) === bare(sc) || camp.some(function (cn) { return bare(cn) === bare(away); }))) away = sc;
    });
    var what = home && away ? home + ' vs ' + away : str(ev.name);
    return fmtDate(ev.date) + ' · ' + what;
  }
  /** Place / Place on…: on that game, placed by you. */
  function dropPlacePatch(evKey) { return { 'Event Key': str(evKey), 'Placed By': 'You', State: 'Placed', Why: '' }; }
  /** Not a game: hidden from To place (the files stay in Drive); Show again puts it back. */
  function dropHidePatch() { return { 'Event Key': '', 'Placed By': '', State: DROP_HIDDEN }; }
  function dropShowPatch() { return { State: 'To place' }; }
  /** The Needs you row's item: one row, keyed by the newest drop-off the app has seen this year (any state), so only a new one brings it
   * back after a Skip (bug-check: placing or hiding the newest waiting one must not). */
  function dropTodoItem(M) {
    var n = (M.drops || []).slice().sort(function (a, b) { return b.seenAt.localeCompare(a.seenAt) || b.key.localeCompare(a.key); })[0];
    return 'DROPS-' + str(n && n.key);
  }

  /* ---------------------------------------------------------------- R-156 part 1 (row 9m; decisions 3212–3225, his Keep Nov 19): the
   * app makes every independent game's folder in the Drop Off at school › sport › game ("WHS File Drop Off › WHS Tennis › 260915 - WHS
   * Tennis vs North Garland - Ava R"), a game two schools play in the one app-made "Both schools" folder at the Drop Off's top (3214, the one
   * exception to 3161), sport folders named "<school short name> <sport>" (his Nov 19 word: "WEHS Tennis"). Settings › Independent ›
   * Drop-offs › How it looks counts what is there from the hourly look's rows (names, sizes and dates only). Nothing is moved: Tidy up
   * the Drop Off… is part 2. */
  var DROP_BOTH = 'Both schools', DROP_MAKE_KEY = 'Drop-off Make Folders';
  /** Make game folders (on unless he turns it off). */
  function dropMakeOn(S) { return ['off', 'false', 'no'].indexOf(norm(str(S && S[DROP_MAKE_KEY]))) < 0; }
  /** A game two schools play (a crosstown game): its folder goes in Both schools. */
  function dropTwoSchools(M, ev) { return !!(ev && isCrosstown(M, ev)); }
  function dropSpaces(s) { return str(s).replace(/\s+/g, ' ').trim(); }
  /** Where a game's folder goes → { both, school, top, type, sport, name }: top = the school's short name (its folder is found by it) or
   * "Both schools"; sport = "<short> <sport>" ("WHS Tennis") or, in Both schools, the sport alone ("Tennis"); name = the app's folder name. */
  function dropLayout(M, ev) {
    var both = dropTwoSchools(M, ev), short = both ? '' : (str(schoolShort(M, ev.home)) || 'District'), sport = dropSpaces(cleanText(ev.type || 'Game')).replace(/[\/\\:*?"<>|]/g, ' ');
    return { both: both, school: both ? '' : str(ev.home), top: both ? DROP_BOTH : short, type: str(ev.type), sport: dropSpaces(both ? sport : short + ' ' + sport), name: footageFolderName(M, ev) };
  }
  /** Is a folder named `name` the game's sport folder? Its exact name (any case, any spacing), or a name the look reads as that sport
   * (Core.dropSportOf: "Tennis", "High Tennis") that names no other school. */
  function dropSportFolderIs(M, L, name) {
    if (norm(dropSpaces(name)) === norm(L.sport)) return true;
    var sp = dropSportOf(M, name); if (!sp || norm(sp) !== norm(L.type)) return false;
    var sc = dropSchoolOf(M, name); return !sc || (!L.both && sc === L.school);
  }
  /** How the Drop Off looks, from the look's rows this school year → { games, clips, bytes, items: [{ kind, n, text }] }; kinds:
   * twoSchools (a game two schools play whose drop-offs are not in Both schools), loose (files straight in a sport or school folder, or
   * at the top), studentOwned (uploaded by a student's own account: 3218, the count only). Counts only; no name of a student. */
  function dropCheck(M) {
    var ds = (M.drops || []).filter(function (d) { return dropState(M, d) !== 'hidden' && !dropFiled(d); }), games = {}, clips = 0, bytes = 0, items = [];  // R-156 part 2: filed in Footage = out of the Drop Off
    ds.forEach(function (d) { clips += d.files; bytes += d.bytes; var ev = dropState(M, d) === 'placed' ? M.eventByKey[d.event] : null; if (ev) games[ev.key] = 1; });
    var two = {}; ds.forEach(function (d) {
      var ev = dropState(M, d) === 'placed' ? M.eventByKey[d.event] : null;
      if (ev && dropTwoSchools(M, ev) && norm(str(d.path).split(' › ')[0]) !== norm(DROP_BOTH)) two[ev.key] = 1;
    });
    var nTwo = Object.keys(two).length;
    if (nTwo) items.push({ kind: 'twoSchools', n: nTwo, text: plural(nTwo, 'game') + ' two schools play ' + (nTwo === 1 ? 'is' : 'are') + ' in a school’s folder, not in ' + DROP_BOTH });
    var loose = {}, nLoose = 0; ds.forEach(function (d) {
      if (!(dropDayGroup(d.id) || d.kind === 'File')) return;
      var at = str(d.path) || 'the Drop Off folder'; loose[at] = (loose[at] || 0) + d.files; nLoose += d.files;
    });
    var where = Object.keys(loose).sort();
    if (nLoose) items.push({ kind: 'loose', n: nLoose, text: plural(nLoose, 'clip') + (nLoose === 1 ? ' sits' : ' sit') + ' loose in ' + (where.length === 1 ? where[0].split(' › ').pop() : where.length + ' folders') + ', not in a game’s folder' });
    var own = { clips: 0, bytes: 0, who: {} }; ds.forEach(function (d) { if (d.student) { own.clips += d.files; own.bytes += d.bytes; own.who[d.student] = 1; } });
    var nWho = Object.keys(own.who).length;
    if (own.clips) items.push({ kind: 'studentOwned', n: own.clips, text: plural(own.clips, 'clip') + ' (about ' + dropSize(own.bytes) + ') ' + (own.clips === 1 ? 'is' : 'are') + ' owned by ' + plural(nWho, 'student account') });
    return { games: Object.keys(games).length, clips: clips, bytes: bytes, items: items };
  }

  /* ---------------------------------------------------------------- R-156 part 2 (row 9m; decisions 3212–3225, his Keep Nov 19 and
   * his build rule): Tidy up the Drop Off…. A check screen lists what it would move; he ticks; the page then drives the server one row at
   * a time (never a timed or background job). Every row is written to a journal (Settings › Last Drop Tidy) BEFORE it moves and marked
   * after, so a closed tab or a Google time-out leaves exactly what moved: the next open offers Finish and Undo what moved. Three kinds:
   *   file  · a game he has looked at (Look at the footage ticked) → PiRaiders › <year> › Footage › <school or Both schools> › <sport>,
   *           renamed to the app's name (3222); a folder Drive won't let him move (a student's) gets a shortcut there instead (3217);
   *   both  · a game two schools play, still in a school's folder → Drop Off › Both schools › <sport> (3214);
   *   loose · clips loose in a sport folder, one row per day they were added → that day's game folder (3220).
   * Folders and clips are moved, never copied, renamed in the Drop Off, opened or deleted (3219, 3223). */
  var DROP_TIDY_KEY = 'Last Drop Tidy', DROP_SHELF_KEY = 'Footage Folder', DROP_SHELF = 'Footage', DROP_LOOSE_DAYS = 3, DROP_TIDY_MAX = 40;  // bug-check: the journal stays inside one Sheet cell
  /** Filed in PiRaiders › <year> › Footage by a tidy (its Path starts "PiRaiders › <year> › Footage"). */
  function dropFiled(d) { return /^PiRaiders › \d{4}-\d{4} › Footage( ›|$)/.test(str(d && d.path)); }  // bug-check: never a Drop Off folder named "Footage"
  /** The games he has looked at this year (To-do › Look at the footage ticked Done): { event key: the day he ticked it }. */
  function dropLooked(M) {
    var out = {};
    ((M && M.db && M.db['To-do Log']) || []).forEach(function (r) {
      var it = str(r.Item); if (str(r['School Year']) !== str(M.year) || it.indexOf('FOOT-') !== 0 || str(r.State) !== 'Done') return;
      out[it.slice(5)] = str(r['Done At']).slice(0, 10);
    });
    return out;
  }
  function dropTidyNote(files, bytes) { return plural(num(files) || 0, 'clip') + ' · ' + dropSize(bytes); }

  /* Q-013 (decisions 3219, 3220, 3221; his Keep Nov 19): what Tidy up reads when he opens it. The page asks the server, a few folders
   * per call, for the names and sizes of the clips in the Drop Off (never their content): the scan. With it, loose clips are matched by
   * the date in their names (3220), crew highlights dropped in a sport folder go to that game's Highlights folder (3221), and the same
   * clip twice in one folder is listed with Open in Drive (3219: never moved, never trashed). Without it, the plan is as before. */
  var DROP_SCAN_DOUBLES = 200;
  /** The camera or phone date in a clip's name: 261009, 20261009, 2026-10-09 (with _ - or . between, or none) → '2026-10-09'; '' when none.
   * A six-digit number is read as YYMMDD in the 2000s; an impossible date is no date. */
  function dropClipDate(name) {
    var s = str(name).replace(/\.[A-Za-z0-9]{2,4}$/, ''), x;
    var ok = function (y, m, d) { var dt = new Date(Date.UTC(+y, +m - 1, +d)); return dt.getUTCMonth() === +m - 1 && dt.getUTCDate() === +d ? y + '-' + m + '-' + d : ''; };
    if ((x = /(?:^|[^0-9])(20\d{2})[-_.](\d{2})[-_.](\d{2})(?![0-9])/.exec(s))) return ok(x[1], x[2], x[3]);
    if ((x = /(?:^|[^0-9])(20\d{2})(\d{2})(\d{2})(?![0-9])/.exec(s))) return ok(x[1], x[2], x[3]);
    if ((x = /(?:^|[^0-9])(\d{2})(\d{2})(\d{2})(?![0-9])/.exec(s))) return ok('20' + x[1], x[2], x[3]);
    return '';
  }
  /** One folder's clips → the same clip twice: [{ name, bytes, n }] (same name, any case, and the same size; n copies, 2 or more). */
  function dropDoubles(files) {
    var by = {}, out = [];
    (files || []).forEach(function (f) { var k = norm(f && f.name) + '\u0001' + (num(f && f.bytes) || 0); if (!str(f && f.name)) return; (by[k] = by[k] || { name: str(f.name), bytes: num(f.bytes) || 0, n: 0 }).n++; });
    Object.keys(by).forEach(function (k) { if (by[k].n > 1) out.push(by[k]); });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  /** The folders the scan reads, from the look's rows this year (not hidden, not filed): each game folder (with the folders inside it), and
   * each sport folder that has loose clips (its own clips only). → [{ id, kind: game | sport, where }], each folder once. */
  function dropScanUnits(M) {
    var out = [], seen = {};
    ((M && M.drops) || []).forEach(function (d) {
      if (dropState(M, d) === 'hidden' || dropFiled(d)) return;
      var g = dropDayGroup(d.id), id = g ? g.folder : d.kind === 'File' ? '' : d.id;
      if (!id || seen[id]) return; seen[id] = 1;
      out.push({ id: id, kind: g ? 'sport' : 'game', where: g ? str(d.path) || 'the Drop Off folder' : [str(d.path), str(d.name)].filter(Boolean).join(' › ') });
    });
    return out;
  }
  /** A loose row's clip-name dates (scan group { dates: { day: n }, clips, mp4 }) → { day, why }: one date in the school year = that day;
   * none = '' (the day they were added decides); more than one, or one outside the school year = why (left unticked). */
  function dropScanDay(M, g) {
    var ds = g && g.dates && typeof g.dates === 'object' ? Object.keys(g.dates).filter(isDate).sort() : [];
    if (!ds.length) return { day: '', why: '' };
    if (ds.length > 1) return { day: '', why: 'the clip names have more than one date (' + ds.slice(0, 3).map(function (x) { return fmtDate(x); }).join(', ') + '): place them by hand' };
    var yr = yearRange(M);
    if (ds[0] < yr.from || ds[0] > yr.to) return { day: '', why: 'the date in the clip names (' + fmtDate(ds[0]) + ') isn’t in this school year' };
    return { day: ds[0], why: '' };
  }
  /** A game's own folder in Highlights (R-161's Make the folders, or one linked to it), as the last look saw it: its Drive id, or ''. */
  function dropHlFolder(M, ev) {
    if (!M || !ev) return '';
    var link = highlightLinks(M, ev).filter(function (l) { return l.folder && l.driveId && !l.demo; })[0];
    if (link) return link.driveId;
    var name = gameFolderName(ev), it = highlightLook(M.settings || {}, M.year).items.filter(function (x) { return x.kind === 'Folder' && str(x.name).trim() === name; })[0];
    return it ? str(it.id) : '';
  }
  /** The page's scan, cleaned: { groups: { '<sport folder id>:<day>': { dates, clips, mp4 } }, doubles: [{ folder, where, name, bytes, n }] }. */
  function dropScanClean(scan) {
    var out = { groups: {}, doubles: [] }; if (!scan || typeof scan !== 'object') return out;
    var gs = scan.groups && typeof scan.groups === 'object' ? scan.groups : {};
    Object.keys(gs).forEach(function (k) {
      var g = gs[k] || {}, dates = {}; if (!dropDayGroup(k)) return;
      Object.keys(g.dates && typeof g.dates === 'object' ? g.dates : {}).forEach(function (d) { if (isDate(d)) dates[d] = num(g.dates[d]) || 0; });
      out.groups[k] = { dates: dates, clips: num(g.clips) || 0, mp4: num(g.mp4) || 0 };
    });
    out.doubles = (Array.isArray(scan.doubles) ? scan.doubles : []).filter(function (x) { return x && str(x.folder) && str(x.name) && num(x.n) > 1; })
      .map(function (x) { return { folder: str(x.folder), where: str(x.where), name: str(x.name), bytes: num(x.bytes) || 0, n: num(x.n) }; });
    return out;
  }
  /** What Tidy up would move → { rows: [{ key, kind, id, rowKind, name, event, label, note, from, to: [path], toText, rename, files, bytes,
   * owned, tick, why, hl }], kinds: { file, both, loose, highlight } (rows of each), doubles: [{ folder, where, name, bytes, n, note }] }.
   * Rows the app isn't sure of come unticked with why. scan (Q-013, optional): what the page read when he opened it (dropScanClean). */
  function dropTidyPlan(M, scan) {
    var out = { rows: [], kinds: { file: 0, both: 0, loose: 0, highlight: 0 }, doubles: [] };
    if (!M || M.readOnly) return out;
    var sc = dropScanClean(scan), looked = dropLooked(M), yr = yearRange(M), ds = (M.drops || []).filter(function (d) { return dropState(M, d) !== 'hidden' && !dropFiled(d); });
    var evOf = function (d) { var e = dropState(M, d) === 'placed' ? M.eventByKey[d.event] : null; return e && !e.cancelled ? e : null; };  // bug-check: never a cancelled game
    var label = function (ev) { return ev ? fmtDate(ev.date) + ' ' + ev.name : ''; };
    var push = function (d, kind, ev, o) {
      out.rows.push({ key: d.key, kind: kind, id: d.id, rowKind: d.kind === 'File' ? 'File' : 'Folder', name: d.name, event: ev ? ev.key : '', label: o.label || label(ev) || d.name,
        note: dropTidyNote(d.files, d.bytes), from: str(d.path) || 'the Drop Off folder', to: o.to || [], toText: (o.to || []).join(' › '), rename: o.rename || '', files: d.files, bytes: d.bytes,
        owned: !!d.student, tick: !o.why, why: o.why || '', looked: o.looked || '', hl: o.hl || '' });
      out.kinds[kind]++;
    };
    // Loose clips (a sport folder's files, one row per day they were added): the game of the day in their names (Q-013, 3220), else of
    // the day they were added (up to 3 days after the game), or the game they're placed on. No independent game but one crew game the
    // pass covers (home varsity football): the crew's highlights → that game's Highlights folder (3221), once it has one.
    ds.filter(function (d) { return !!dropDayGroup(d.id); }).forEach(function (d) {
      var it = dropRowItem(M, d.row || {}), g = sc.groups[d.id], nd = dropScanDay(M, g), ev = evOf(d), why = '', hl = null;
      var day = nd.day || dayOf(d.at || d.seenAt), when = function (e) { return nd.day ? e.date === day : e.date <= day && e.date >= addDays(day, -DROP_LOOSE_DAYS); };
      var fits = function (e) { return (!it.school || e.home === it.school) && norm(e.type) === norm(it.sport) && when(e); };
      if (!ev && nd.why) why = nd.why;
      else if (!ev && !it.sport) why = 'the app can’t tell its sport';
      else if (!ev) {
        var c = M.events.filter(function (e) { return dropYearGame(M, e) && fits(e); });
        if (c.length === 1) ev = c[0];
        else if (c.length) why = 'more than one game those days: place them first (To place)';
        else {
          var h = highlightGames(M).filter(fits);
          if (h.length === 1) hl = h[0]; else why = h.length ? 'more than one game those days: place them first (To place)' : 'no game of that sport that day';
        }
      }
      var where = ' in ' + (it.path.split(' › ').pop() || 'the Drop Off');
      if (hl) {
        var hid = dropHlFolder(M, hl), hwhy = !hid ? 'its Highlights folder isn’t made yet: Library › Media › Summer highlights pass… › Make the folders, then Tidy up again' :
          !g ? 'the app couldn’t read their names yet (it reads them when Tidy up opens)' : g.mp4 < g.clips ? 'not all of them are .mp4 files (the crew’s highlights are): place them by hand' : '';
        push(d, 'highlight', hl, { why: hwhy, hl: hid, to: ['Highlights', gameFolderName(hl)], label: 'Highlights added ' + fmtDate(dayOf(d.at || d.seenAt)) + where + ': ' + label(hl) });
        return;
      }
      if (ev && !why && !(isDate(ev.date) && ev.date >= yr.from && ev.date <= yr.to)) why = 'its game isn’t in this school year';
      if (ev && !why && !ev.footage) why = 'its game has no folder yet';
      push(d, 'loose', ev, { why: why, to: ev && ev.footage ? ['the game’s folder'] : [], label: d.name.replace(/^Files added /, 'Clips added ') + where + (nd.day ? ', dated ' + fmtDate(nd.day) + ' in their names' : '') });
    });
    // The same clip twice (3219): listed only (a folder inside a game's folder counts as its own folder).
    out.doubles = sc.doubles.slice(0, DROP_SCAN_DOUBLES).map(function (x) {
      return { folder: x.folder, where: x.where, name: x.name, bytes: x.bytes, n: x.n, note: x.n + ' copies · ' + dropSize(x.bytes) + ' each' };
    });
    // Games he has looked at → Footage; games two schools play outside Both schools → Both schools.
    var byEv = {};
    ds.filter(function (d) { return !dropDayGroup(d.id) && evOf(d); }).forEach(function (d) { var k = d.event; (byEv[k] = byEv[k] || []).push(d); });
    Object.keys(byEv).sort(function (a, b) { var x = M.eventByKey[a], y = M.eventByKey[b]; return x.date.localeCompare(y.date) || a.localeCompare(b); }).forEach(function (k) {
      var ev = M.eventByKey[k], L = dropLayout(M, ev), list = byEv[k], hasOwn = list.some(function (d) { return d.id === ev.footage; });
      list = list.filter(function (d) { return !(hasOwn && d.why === DROP_OWN_WHY && d.id !== ev.footage); });  // inside the game's own folder: it moves with it
      if (looked[k] !== undefined) {
        // One folder: into the sport folder, named by the app (3222). More: the game's own folder goes first (named by the app) and the
        // others into it; with none of its own, into a folder with the app's name (bug-check: never game › game).
        var one = list.length === 1 && list[0].kind !== 'File';
        list.sort(function (a, b) { return (b.id === ev.footage ? 1 : 0) - (a.id === ev.footage ? 1 : 0); }).forEach(function (d) {
          var top = one || d.id === ev.footage;
          push(d, 'file', ev, { to: [DROP_SHELF, L.top, L.sport].concat(top ? [] : [L.name]), rename: top && dropSpaces(d.name) !== L.name ? L.name : '', looked: looked[k] });
        });
      } else if (L.both) {
        list.forEach(function (d) { if (norm(str(d.path).split(' › ')[0]) !== norm(DROP_BOTH)) push(d, 'both', ev, { to: [DROP_BOTH, L.sport] }); });
      }
    });
    return out;
  }
  /** A row that moves clips one by one (loose clips, crew highlights), not a folder. */
  function dropTidyClips(r) { return !!r && (r.kind === 'loose' || r.kind === 'highlight'); }
  /** The ticked rows' counts → { folders, clips, text: 'Move 4 folders and 48 clips' }. */
  function dropTidyCount(rows) {
    var f = 0, c = 0; (rows || []).forEach(function (r) { if (dropTidyClips(r)) c += num(r.files) || 0; else f++; });
    var parts = []; if (f) parts.push(plural(f, 'folder')); if (c) parts.push(plural(c, 'clip'));
    return { folders: f, clips: c, text: parts.length ? 'Move ' + parts.join(' and ') : 'Move' };
  }
  /** The journal: Settings › Last Drop Tidy → { v, year, at, state: running | done | undoing | undone, items: [{ n, key, kind, id, rowKind,
   * name, label, event, to, rename, files, bytes, state: todo | moving | done | skipped | undoing | undone, why, … the server's own:
   * from, dest, moved, oldName, shortcut, rows }], made: [folder ids the tidy made] } or null. */
  function dropTidyRead(S) {
    var o; try { o = JSON.parse(str(S && S[DROP_TIDY_KEY]) || 'null'); } catch (e) { o = null; }
    return o && typeof o === 'object' && Array.isArray(o.items) ? o : null;
  }
  /** A new journal from the plan's rows he ticked (keys). Rows run loose first (the clips go in before their game folder is filed), then
   * both, then file. Too many → null (the journal must fit one Sheet cell). */
  function dropTidyStart(M, keys, o) {
    o = o || {}; var want = {}; (keys || []).forEach(function (k) { want[str(k)] = 1; });
    var order = { loose: 0, highlight: 0, both: 1, file: 2 }, rows = dropTidyPlan(M, o.scan).rows.filter(function (r) { return want[r.key] && r.tick; });
    rows.sort(function (a, b) { return order[a.kind] - order[b.kind]; });
    if (!rows.length || rows.length > DROP_TIDY_MAX) return null;
    return { v: 1, year: M.year, at: str(o.now).slice(0, 16), state: 'running', made: [], items: rows.map(function (r, i) {
      var x = { n: i + 1, key: r.key, kind: r.kind, id: r.id, rowKind: r.rowKind, name: r.name, label: r.label, event: r.event, to: r.to, rename: r.rename, files: r.files, bytes: r.bytes, state: 'todo', why: '' };
      if (r.hl) x.hl = r.hl;
      return x;
    }) };
  }
  /** Where a journal stands → { state, total, moved, left, skipped, undone, folders, clips, shortcuts, settled, partway, undoable }. */
  function dropTidySum(j) {
    var o = { state: j ? str(j.state) : '', total: 0, moved: 0, left: 0, skipped: 0, undone: 0, folders: 0, clips: 0, shortcuts: 0, settled: true, partway: false, undoable: false };
    if (!j) return o;
    (j.items || []).forEach(function (it) {
      o.total++;
      if (it.state === 'done' || it.state === 'undoing') { o.moved++; if (dropTidyClips(it)) o.clips += (it.moved || []).length; else if (it.shortcut) o.shortcuts++; else o.folders++; }
      else if (it.state === 'todo' || it.state === 'moving') o.left++;
      else if (it.state === 'skipped') o.skipped++;
      else if (it.state === 'undone') o.undone++;
    });
    o.partway = (o.state === 'running' && o.left > 0) || o.state === 'undoing';
    o.settled = !o.partway;
    o.undoable = o.moved > 0 && o.state !== 'undone';
    return o;
  }
  /** A journal row's Drop-offs changes once it has moved → [{ key, set, was }] and remove (a loose row's key: its clips are in the game's
   * folder now, counted there). file: its Path becomes Footage › …, with the rows inside the game's own folder; both: Both schools › <sport>. */
  function dropTidyRows(M, it) {
    var out = { sets: [], remove: '' }; if (!M || !it) return out;
    var ds = M.drops || [], path = (it.kind === 'file' ? ['PiRaiders', str(M.year)] : []).concat(it.to || []).join(' › ');
    if (it.kind === 'highlight') { out.remove = str(it.key); return out; }  // Q-013: the crew's highlights are in Highlights now (the hourly look counts them there)
    if (it.kind === 'loose') {
      out.remove = str(it.key);
      var ev = M.eventByKey[it.event], gf = ev && ev.footage ? ds.filter(function (d) { return d.id === ev.footage; })[0] : null, n = (it.moved || []).length;
      if (gf && n) out.sets.push({ key: gf.key, set: { Files: gf.files + n, Bytes: gf.bytes + Math.round((num(it.bytes) || 0) * n / Math.max(1, num(it.files) || n)) }, was: { Files: gf.files, Bytes: gf.bytes } });
      return out;
    }
    var mine = ds.filter(function (d) { return d.key === it.key; })[0]; if (!mine) return out;
    var ev2 = M.eventByKey[it.event], also = it.kind === 'file' && ev2 && mine.id === ev2.footage ? ds.filter(function (d) { return d.key !== mine.key && d.event === ev2.key && d.why === DROP_OWN_WHY; }) : [];
    [mine].concat(also).forEach(function (d) {
      var p = d === mine ? path : path + ' › ' + (it.rename || it.name);  // Path = the folder it is in
      out.sets.push({ key: d.key, set: { Path: p }, was: { Path: d.path } });
    });
    return out;
  }

  /* ---------------------------------------------------------------- R-182 (row 24v; decisions 3915–3924, his Keep on all ten, Nov 20):
   * the Drop Off moves into PiRaiders, later. Nothing changes this school year: Footage Folder ID stays his own folder. From the 2027-2028
   * roll-over (one ticked line, 3920) the app makes PiRaiders › <year> › Drop Off with each school's File Drop Off, Both schools and Not sure
   * which game (3917), keeps its id in "Drop Off Folder: <year>" and makes it the Footage folder (3923); his pasted folder still wins. Once a
   * day it shares the folder it made (and only that one) as editors with that year's students' school emails (3918); last year's folder is
   * left untouched and the hourly look reads it until Sep 30 (3921). Counts reach the page; addresses never do. */
  var DROP_FOLDER_KEY = 'Drop Off Folder', DROP_OLD_KEY = 'Drop Off Last Year', DROP_SHARE_KEY = 'Drop-off Share', DROP_FOLDER_NAME = 'Drop Off', DROP_UNSURE = 'Not sure which game';
  /** The Drop Off the app made for year ('' = none). */
  function dropYearId(S, year) { return mediaFolderLinkId(S && S[DROP_FOLDER_KEY + ': ' + str(year)]); }
  /** The folder students drop into: the Footage folder he set (or the app set for him), else the app's folder for year. */
  function dropRootFor(S, year) { return str(S && S['Footage Folder ID']).trim() || dropYearId(S, year); }  // the Footage folder is kept as a bare id
  /** Is the Drop Off in use the one the app made for year? Only then does the app share it (3923: a pasted folder is his to share). */
  function dropAppMade(S, year) { var id = dropYearId(S, year); return !!id && id === dropRootFor(S, year); }
  /** The last day the hourly look reads last year's Drop Off: Sep 30 of the new school year (3921). */
  function dropOldUntil(year) { var y = str(year).slice(0, 4); return /^\d{4}$/.test(y) ? y + '-09-30' : ''; }
  /** Last year's Drop Off while the look still reads it → { id, from (its school year), until }, or null (none, the same folder, or past Sep 30). */
  function dropOldRoot(S, year, today) {
    var v = dropJson(S, DROP_OLD_KEY + ': ' + str(year)), id = str(v.id).trim(), until = dropOldUntil(year), t = str(today).slice(0, 10);
    if (!until) return null;
    if (!id || id === dropRootFor(S, year)) {
      var from = dropArchYear(S, year); if (!from) return null;
      var path = dlHome('drop', { year: from, active: year }).concat([DROP_FOLDER_NAME]);
      return { id: '', path: path, where: dlWhere(path, S && S['Program Name']), from: from, until: until, on: !isDate(t) || t <= until };
    }
    return { id: id, from: str(v.from), until: until, on: !isDate(t) || t <= until };
  }
  function dropArchYear(S, year) {
    var a = +str(year).slice(0, 4); if (!/^\d{4}-\d{4}$/.test(str(year)) || !dlOn(S)) return '';
    var from = (a - 1) + '-' + a;
    return dlSweepRead(S, from) ? from : '';
  }
  /** Who the app's Drop Off is shared with: that year's active students' school emails (Core.signupShareList's rule). → { emails, names, off }:
   * emails stay on the server; names (the name you schedule by) and off (names whose email isn't a school one) are for the page. */
  function dropShareList(M, domain) {
    var st = ((M && M.students) || []).filter(function (s) { return s.active; }), r = signupShareList(st, domain), seen = {}, names = [];
    st.forEach(function (s) { var e = str(s.email).toLowerCase().trim(); if (r.emails.indexOf(e) >= 0 && !seen[e]) { seen[e] = 1; names.push(signupName(s) || s.name); } });  // bug-check: one name per address shared
    return { emails: r.emails, names: names.sort(function (a, b) { return a.localeCompare(b); }), off: r.off };
  }
  /** Settings › Drop-off Share: the last daily check { at, students, added, removed, off, why } (counts only). */
  function dropShareLast(S) { var o = dropJson(S, DROP_SHARE_KEY); return { at: str(o.at).slice(0, 16), students: num(o.students) || 0, added: num(o.added) || 0, removed: num(o.removed) || 0, off: num(o.off) || 0, why: str(o.why) }; }
  /** The folders the roll-over makes inside the new Drop Off (3917): each school's (the name its folder has now, else "<short> File Drop Off"),
   * Both schools, Not sure which game. → [{ school, name }] (school '' for the last two). */
  function dropRollFolders(M, S) {
    var names = dropSchoolNames(S), out = [];
    ((M && M.db && M.db.Lists) || []).map(function (l) { return str(l.Schools); }).filter(Boolean).forEach(function (sc) {
      if (out.some(function (x) { return x.school === sc; })) return;
      var sh = str(schoolShort(M, sc)), nm = cleanText(names[sc] && names[sc] !== 'a folder' ? names[sc] : (sh ? sh + ' File Drop Off' : '')).replace(/[\/\\:*?"<>|]/g, ' ').trim();
      if (nm) out.push({ school: sc, name: nm });
    });
    return out.concat([{ school: '', name: DROP_BOTH }, { school: '', name: DROP_UNSURE }]);
  }
  /** Does the roll-over offer "Make the <to> Drop Off"? Only when <to> has none yet and there's a PiRaiders folder to make it in. */
  function dropRollOn(S, to) { return !!str(S && S[DRIVE_MAIN_KEY]) && !dropYearId(S, to); }
  function dropRollWhere(S, to, program) {
    return dlOn(S) ? dlWhere(dlHome('drop', {}).concat([DROP_FOLDER_NAME]), program) : (str(program) || 'PiRaiders') + ' › ' + str(to) + ' › ' + DROP_FOLDER_NAME;
  }
  /** The roll-over line's words. */
  function dropRollWords(M, S, to, program) {
    var f = dropRollFolders(M, S).map(function (x) { return x.name; }), from = str(M && M.year), until = fmtDate(dropOldUntil(to), { weekday: false, year: true });
    var where = dropRollWhere(S, to, program);
    return where + ', with ' + f.slice(0, -1).join(', ') + ' and ' + f[f.length - 1] +
      '; it becomes the sign-up sheet’s Footage folder and is shared with ' + str(to) + '’s students’ school emails. ' +
      (dlOn(S) && dropAppMade(S, from) ? 'Archive last year moves last year’s drop-offs into ' + dlWhere([DL_ARCH, from], program) + '; the app keeps looking there until ' + until + '.' :
        dropRootFor(S, from) ? 'The folder students use now stays as it is; the app keeps looking in it until ' + until + '.' : '');
  }

  /* ---------------------------------------------------------------- Q-015 (his Keep on "Clearing old drop-offs: Never delete", Nov 19):
   * the app never deletes footage. At the roll-over it makes next year's Footage folder (PiRaiders › <year> › Footage) and, in the new
   * Drop Off, fresh sport folders like this year's; it trashes only empty folders it made (this year's game folders on the events, and the
   * sport folders the last roll-over made), and the Start step shows each year's Footage size ("2026-2027 › Footage: 1.9 TB, 41 games").
   * Trashing and sizing are small steps the page drives (row 9m's rule): never a background job. */
  var DROP_SPORTS_KEY = 'Drop Off Sport Folders', FOOT_ROLL_KEY = 'Footage Roll';
  /** The sport folders the roll-over makes in the new Drop Off: one for each sport this year's independent games used, inside its school's
   * folder (dropRollFolders' name) or in Both schools. → [{ parent, name }], in the order dropRollFolders lists the parents, then by name. */
  function dropRollSports(M, S) {
    var tops = dropRollFolders(M, S), yr = yearRange(M), seen = {}, out = [];
    ((M && M.events) || []).forEach(function (e) {
      if (!e.independent || e.cancelled || !isDate(e.date) || e.date < yr.from || e.date > yr.to) return;
      var L = dropLayout(M, e), top = L.both ? { name: DROP_BOTH } : tops.filter(function (x) { return x.school && x.school === L.school; })[0];
      if (!top || !L.sport) return;
      var k = norm(top.name) + '\u0001' + norm(L.sport); if (seen[k]) return; seen[k] = 1;
      out.push({ parent: top.name, name: L.sport });
    });
    var at = function (x) { for (var i = 0; i < tops.length; i++) if (tops[i].name === x.parent) return i; return tops.length; };
    return out.sort(function (a, b) { return at(a) - at(b) || a.name.localeCompare(b.name); });
  }
  /** The folders the roll-over may trash, when empty, for the year closing: each of its games' footage folders (the app made them), then the
   * sport folders the roll-over into that year made (Settings › Drop Off Sport Folders: <year>). → [{ id, kind: 'game' | 'sport' }]. */
  function footageTrashList(M, S) {
    var yr = yearRange(M), seen = {}, out = [], y = str(M && M.year), sch = dropSchoolFolders(S);
    // Bug-check: a folder students drop into (the Drop Off in use, this year's or the app's, a school's folder) is never on the list.
    [str(S && S['Footage Folder ID']).trim(), dropYearId(S, y)].concat(Object.keys(sch).map(function (k) { return sch[k]; })).forEach(function (id) { if (id) seen[id] = 1; });
    Object.keys(S || {}).forEach(function (k) { if (/^Drop Off Folder: /.test(k)) { var id = mediaFolderLinkId(S[k]) || str(S[k]).trim(); if (id) seen[id] = 1; } });
    ((M && M.events) || []).forEach(function (e) {
      var id = str(e.footage).trim(); if (!id || seen[id] || !isDate(e.date) || e.date < yr.from || e.date > yr.to) return;
      seen[id] = 1; out.push({ id: id, kind: 'game' });
    });
    var sp = dropJson(S, DROP_SPORTS_KEY + ': ' + str(M && M.year)).ids;
    (Array.isArray(sp) ? sp : []).forEach(function (id) { id = str(id).trim(); if (id && !seen[id]) { seen[id] = 1; out.push({ id: id, kind: 'sport' }); } });
    return out;
  }
  /** The years whose Footage folder the app knows (Settings › Footage Folder: <year>), newest first → [{ year, id }]. */
  function footageYears(S) {
    var out = [];
    Object.keys(S || {}).forEach(function (k) {
      var m = /^Footage Folder: (\d{4}-\d{4})$/.exec(k); if (!m) return;
      var v = str(S[k]).trim(), id = mediaFolderLinkId(v) || (/^[A-Za-z0-9_-]+$/.test(v) ? v : '');
      if (!id) return;
      var y = { year: m[1], id: id };
      if (dlOn(S) && dlSweepRead(S, m[1])) y.path = [DL_ARCH, m[1]].concat(dlHome('footage', {}).slice(1), [DROP_SHELF]);
      out.push(y);
    });
    return out.sort(function (a, b) { return b.year.localeCompare(a.year); });
  }
  /** Bytes in words, terabytes too: 1.9 TB, 620 GB, 38 MB. */
  function footageBytes(b) { b = num(b) || 0; return b >= 1e12 ? (Math.round(b / 1e11) / 10) + ' TB' : b > 0 ? dropSize(b) : 'nothing yet'; }
  /** One year's size line: "2026-2027 › Footage: 1.9 TB, 41 games" (r: { bytes, games }). */
  function footageSizeWords(year, r) {
    r = r || {};
    return str(year) + ' › ' + DROP_SHELF + ': ' + footageBytes(r.bytes) + (num(r.games) ? ', ' + plural(num(r.games), 'game') : '');
  }
  /** The Start step's Footage line: what Start does with footage. n = how many empty folders the app made it may trash. */
  function footageRollWords(S, to, n, program) {
    var made = str(S && S[DRIVE_MAIN_KEY]) ? 'Makes ' + (str(program) || 'PiRaiders') + ' › ' + str(to) + ' › ' + DROP_SHELF + ' for the games you look at next year. ' : '';
    return made + (n ? 'Trashes the empty folders the app made this year (' + plural(n, 'folder') + ' to check; any with something in it stays, and Drive keeps its trash 30 days). ' : '') +
      'Footage is never deleted.';
  }
  /** Settings › Footage Roll: <year>: what the roll-over into year did { at, trashed, made } (counts only). */
  function footageRollLast(S, year) { var o = dropJson(S, FOOT_ROLL_KEY + ': ' + str(year)); return { at: str(o.at).slice(0, 16), trashed: num(o.trashed) || 0, made: !!o.made }; }

  /* ---------------------------------------------------------------- R-161 part 1a: football highlights linked by their names
   * (decisions 3185–3198, 3766). He drops a game's clip(s) in PiRaiders › <year> › Highlights, named "2026-10-15 East vs Rockwall"
   * (the game's date, then its Home School word); a folder named like the game (gameFolderName) works too. Every hour the server lists
   * the top of that folder (names, sizes, dates; never a clip's content) and each item that fits one game is linked to it as an Event
   * Files row of Kind Highlights (crew can't see it, 3196). An item linked once is never linked again by the look, so Remove from this
   * game sticks (it then waits as loose, for the pass window of part 1b). */
  var HL_KIND = 'Highlights', HL_LOOK_KEY = 'Highlights Look', HL_FOLDER_KEY = 'Highlights Folder', HL_MAX_ITEMS = 300;
  /** The games of the pass (3186): home varsity football games of this school year with a crew shift, not cancelled (the app's own game rule). */
  function highlightGames(M) {
    if (!M || !M.events) return [];
    var yr = yearRange(M);
    return M.events.filter(function (e) {
      return !e.cancelled && !e.old && !e.independent && /football/i.test(e.type) && isDate(e.date) && e.date >= yr.from && e.date <= yr.to &&
        (e.shifts || []).some(function (s) { return !s.cancelled; }) && !notOurGame({ name: e.name, away: e.away, type: e.type }, M);
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.key.localeCompare(b.key); });
  }
  /** "2026-10-15 East vs Rockwall.mp4" → { date: '2026-10-15', school: 'East', rest: 'Rockwall' }; anything else → null. */
  function highlightName(name) {
    var s = str(name).replace(/\.[A-Za-z0-9]{2,4}$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})\s*[-–—]?\s*(.+?)\s+(?:vs\.?|v\.|versus)\s+(.+)$/i.exec(s);
    if (!m) return null;
    var mo = +m[2], dd = +m[3], date = m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
    return mo >= 1 && mo <= 12 && dd >= 1 && dd <= 31 && isDate(date) ? { date: date, school: m[4].trim(), rest: m[5].trim() } : null;
  }
  /** Does a name's school word ("East", "Wylie East") name this game's Home School? */
  function highlightSchoolHit(word, home) { var w = norm(word), h = norm(home); return !!h && (w === h || w === 'wylie ' + h || 'wylie ' + w === h); }
  /** One item at the top of Highlights → { sure: event key or '', why } (decision 3813: only the pass's games). */
  function highlightMatch(M, it, games) {
    games = games || highlightGames(M);
    var base = str(it && it.name).replace(/\.[A-Za-z0-9]{2,4}$/, '').trim();
    var own = games.filter(function (e) { return gameFolderName(e) === base || gameFolderName(e) === str(it && it.name).trim(); });
    if (own.length === 1) return { sure: own[0].key, why: 'named like the game' };
    var p = highlightName(it && it.name);
    if (!p) return { sure: '', why: 'the name doesn’t start with a date and East or High' };
    if (/(^|[^a-z])(jv|junior varsity|freshman|frosh|9th)([^a-z]|$)/i.test(p.rest)) return { sure: '', why: 'a JV or freshman name' };  // bug-check: never on the varsity game
    var c = games.filter(function (e) { return e.date === p.date && highlightSchoolHit(p.school, e.home); });
    if (c.length > 1) { var r = norm(p.rest), c2 = c.filter(function (e) { var a = norm(e.away); return a && r.indexOf(a) >= 0; }); if (c2.length === 1) c = c2; }
    if (c.length === 1) return { sure: c[0].key, why: 'named for the game' };
    return { sure: '', why: c.length ? 'two games that day' : 'no ' + p.school + ' home football game on ' + fmtDate(p.date) };
  }
  /** "3 clips · 4.2 GB" for a folder, "1.1 GB" for a clip. */
  function highlightNote(it) { return it && it.kind === 'Folder' ? plural(num(it.files) || 0, 'clip') + ' · ' + dropSize(it.bytes) : dropSize(it && it.bytes); }
  /** Settings › Highlights Look: <year> → { at, folder, items: [{ id, kind, name, files, bytes, at }], seen: [ids] }. */
  function highlightLook(S, year) {
    var o = dropJson(S, HL_LOOK_KEY + ': ' + str(year));
    return { at: str(o.at).slice(0, 16), folder: str(o.folder), items: Array.isArray(o.items) ? o.items.filter(function (x) { return x && str(x.id); }) : [], seen: Array.isArray(o.seen) ? o.seen.map(str).filter(Boolean) : [], why: str(o.why) };
  }
  /** The look's result → { adds: [Event Files rows], updates: [{ key, Notes }], seen: [ids], linked, loose }. items: the top of Highlights;
   * o: { now, keyMax, seen }. A clip already linked only has its Notes brought up to date; an id seen once is never linked again (decision 3814);
   * an empty folder waits; a closed year links nothing (3194). */
  function highlightPlan(M, items, o) {
    o = o || {}; var out = { adds: [], updates: [], seen: (o.seen || []).slice(), linked: 0, loose: 0 };
    if (!M || M.readOnly) return out;
    var rows = (M.db && M.db['Event Files']) || [], byId = {}, used = [], games = highlightGames(M), keyRows = rows.concat(o.keyMax ? [{ 'File Key': o.keyMax }] : []);
    rows.forEach(function (r) { if (fileKind(r.Kind) === HL_KIND && str(r['Drive ID'])) byId[str(r['Drive ID'])] = r; });
    (items || []).forEach(function (it) {
      var id = str(it && it.id); if (!id) return;
      var r = byId[id], note = highlightNote(it);
      if (r) { if (str(r.Notes) !== note) out.updates.push({ key: str(r['File Key']), Notes: note }); return; }
      if (out.seen.indexOf(id) >= 0) return;
      if (it.kind === 'Folder' && !(num(it.files) > 0)) return;
      var m = highlightMatch(M, it, games);
      if (!m.sure) { out.loose++; return; }
      var key = nextKey('Event Files', keyRows, used); used.push(key);
      var row = eventFileRow({ key: key, year: M.year, event: m.sure, kind: HL_KIND, name: it.name, driveId: id, now: o.now,
        link: it.kind === 'Folder' ? 'https://drive.google.com/drive/folders/' + id : 'https://drive.google.com/file/d/' + id + '/view' });
      row.Notes = note; out.adds.push(row); out.seen.push(id); out.linked++; byId[id] = row;
    });
    return out;
  }
  /** Settings › Highlights Look: <year> as text, kept under HL_LOOK_MAX characters (bug-check: a Sheet cell holds 50,000): the newest
   * items stay; the ids linked once always stay (they are few). */
  var HL_LOOK_MAX = 40000;
  function highlightLookValue(look) {
    var o = { at: str(look && look.at), folder: str(look && look.folder), items: ((look && look.items) || []).slice(), seen: ((look && look.seen) || []).slice() };
    o.items.sort(function (a, b) { return str(b.at).localeCompare(str(a.at)); });
    var t = JSON.stringify(o);
    while (t.length > HL_LOOK_MAX && o.items.length) { o.items.length = Math.min(o.items.length - 1, Math.floor(o.items.length * 0.9)); t = JSON.stringify(o); }
    return t;
  }
  /** A game's highlights (the Footage block on its Files tab): [{ key, name, url, folder, note, at, demo }]. */
  function highlightLinks(M, ev) {
    if (!ev) return [];
    return ((M.db && M.db['Event Files']) || []).filter(function (r) { return str(r['Event Key']) === ev.key && fileKind(r.Kind) === HL_KIND; }).map(function (r) {
      var id = str(r['Drive ID']);
      return { key: str(r['File Key']), name: str(r.Name) || 'Highlights', url: isWebLink(r.Link) ? str(r.Link) : fileLink(r), folder: /\/folders\//.test(str(r.Link)), note: str(r.Notes), at: str(r['Added At']).slice(0, 10), demo: /^demo-/.test(id), driveId: id };
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** The items at the top of Highlights not linked to any game (part 1b's window): [{ item, why }]. */
  function highlightLoose(M) {
    var look = highlightLook(M.settings || {}, M.year), linked = {}, games = highlightGames(M);
    ((M.db && M.db['Event Files']) || []).forEach(function (r) { if (fileKind(r.Kind) === HL_KIND) linked[str(r['Drive ID'])] = 1; });
    return look.items.filter(function (it) { return !linked[str(it.id)] && !(it.kind === 'Folder' && !(num(it.files) > 0)); }).map(function (it) { return { item: it, why: highlightMatch(M, it, games).why }; });
  }

  /* ---------------------------------------------------------------- R-161 part 1b: the summer highlights pass window (decisions 3188,
   * 3191, 3193, 3195, 3198). Each game of the pass has a mark he sets (Events › Highlights: blank, Pulled, Exported, No highlights);
   * Uploaded is never his: it is on when a clip is linked to the game, and then Pulled and Exported show ticked too, by the app (3188).
   * A game is done when it is Uploaded or marked No highlights (3193). */
  var HL_MARKS = ['', 'Pulled', 'Exported', 'No highlights'];
  /** Events › Highlights as one of HL_MARKS (any case; anything else is blank). */
  function highlightMark(v) { var s = norm(v); for (var i = 1; i < HL_MARKS.length; i++) if (norm(HL_MARKS[i]) === s) return HL_MARKS[i]; return ''; }
  /** The pass → { rows: [{ ev, key, mark, state, pulled, exported, byApp, links, up, at }], counts: { all, done, uploaded, exported, pulled,
   * todo, none }, loose: highlightLoose(M) }. state: uploaded | none | exported | pulled | todo. up: "12 clips · 3.4 GB" when uploaded. */
  function highlightPass(M) {
    var c = { all: 0, done: 0, uploaded: 0, exported: 0, pulled: 0, todo: 0, none: 0 }, rows = [];
    if (!M || !M.events) return { rows: rows, counts: c, loose: [] };
    var byId = {}; highlightLook(M.settings || {}, M.year).items.forEach(function (it) { byId[str(it.id)] = it; });
    highlightGames(M).forEach(function (ev) {
      var L = highlightLinks(M, ev), mark = highlightMark(ev.highlights);
      var state = L.length ? 'uploaded' : mark === 'No highlights' ? 'none' : mark === 'Exported' ? 'exported' : mark === 'Pulled' ? 'pulled' : 'todo';
      var up = '';
      if (L.length) {
        var known = L.every(function (l) { return byId[l.driveId]; });
        if (known) {
          var clips = 0, bytes = 0; L.forEach(function (l) { var it = byId[l.driveId]; clips += it.kind === 'Folder' ? num(it.files) || 0 : 1; bytes += num(it.bytes) || 0; });
          up = plural(clips, 'clip') + ' · ' + dropSize(bytes);
        } else up = L.length === 1 ? (L[0].note || '1 link') : plural(L.length, 'link');
      }
      var at = L.map(function (l) { return l.at; }).filter(Boolean).sort()[0] || '';
      rows.push({ ev: ev, key: ev.key, mark: mark, state: state, pulled: state !== 'todo' && state !== 'none', exported: state === 'uploaded' || state === 'exported', byApp: state === 'uploaded', links: L, up: up, at: at });
      c.all++; c[state === 'uploaded' ? 'uploaded' : state === 'none' ? 'none' : state]++;
      if (state === 'uploaded' || state === 'none') c.done++;
    });
    return { rows: rows, counts: c, loose: highlightLoose(M) };
  }
  /** The new Events › Highlights when he ticks or unticks Pulled or Exported, or marks No highlights (on) / Undo no highlights (off).
   * Exported means Pulled too: unticking Pulled clears both; unticking Exported leaves Pulled. */
  function highlightMarkFor(cur, which, on) {
    cur = highlightMark(cur);
    if (which === 'Pulled') return on ? (cur === 'Exported' ? 'Exported' : 'Pulled') : '';
    if (which === 'Exported') return on ? 'Exported' : 'Pulled';
    if (which === 'No highlights') return on ? 'No highlights' : '';
    return cur;
  }
  /** The pass's games with no folder of their own yet in Highlights (as the last look saw it, plus names made since): Make the folders. */
  function highlightFoldersMissing(M, made) {
    var have = {}; (made || []).forEach(function (n) { have[str(n)] = 1; });
    highlightLook(M.settings || {}, M.year).items.forEach(function (it) { if (it.kind === 'Folder') have[str(it.name).trim()] = 1; });
    return highlightGames(M).filter(function (ev) { return !have[gameFolderName(ev)]; });
  }
  /** Pick a game… (3191): the Event Files row that links a loose item to a game (Kind Highlights, crew can't see it, 3196). o: { key, now }. */
  function highlightPickRow(M, it, evKey, o) {
    o = o || {}; var ev = M && M.eventByKey && M.eventByKey[evKey], id = str(it && it.id);
    if (!ev || !id) return null;
    var row = eventFileRow({ key: o.key, year: (ev.row && ev.row['School Year']) || M.year, event: ev.key, kind: HL_KIND, name: it.name, driveId: id, now: o.now,
      link: it.kind === 'Folder' ? 'https://drive.google.com/drive/folders/' + id : 'https://drive.google.com/file/d/' + id + '/view' });
    row.Notes = highlightNote(it);
    return row;
  }
  /** The counts line: "4 of 9 games done · 2 exported, not up yet · 1 pulled · 3 to do · 1 file not on a game". */
  function highlightPassLine(P) {
    var c = P.counts, n = (P.loose || []).length;
    return [c.done + ' of ' + plural(c.all, 'game') + ' done', c.exported ? c.exported + ' exported, not up yet' : '', c.pulled ? c.pulled + ' pulled' : '', c.todo ? c.todo + ' to do' : '',
      n ? plural(n, 'file') + ' not on a game' : ''].filter(Boolean).join(' · ');
  }

  /* ---------------------------------------------------------------- R-161 part 2: the reminders (decisions 3192, 3194). Needs you and the
   * weekly email carry one To-do item, HLPASS-<year>, from the day after the last day of classes until every game is done; the year-end
   * checklist has a Check line while games are left. */
  /** The day the pass shows: the day after Settings › Last Day of Classes: <year>, Jun 1 of the spring when blank (3192). */
  function highlightPassFrom(M) {
    var b = str(M && M.settings && M.settings['Last Day of Classes: ' + M.year]).slice(0, 10), yr = yearRange(M), d = isDate(b) ? addDays(b, 1) : '';
    return d && d >= yr.from && d <= yr.to ? d : yr.to.slice(0, 4) + '-06-01';  // bug-check: a day outside the school year (a typo) counts as blank
  }
  /** The year-end checklist's line: { ok, text, n } (3194). A warning only; ok when there are no games or every game is done. */
  function highlightPassCheck(M) {
    var P = highlightPass(M), c = P.counts, left = P.rows.filter(function (r) { return r.state !== 'uploaded' && r.state !== 'none'; });
    if (!c.all) return { ok: true, text: 'No home varsity football games to pull highlights from.', n: 0 };
    if (!left.length) return { ok: true, text: 'The summer highlights pass is finished.', n: 0 };
    var names = left.slice(0, 6).map(function (r) { return fmtDate(r.ev.date) + ' ' + r.ev.name; }).join('; ') + (left.length > 6 ? '; and ' + (left.length - 6) + ' more' : '');
    return { ok: false, n: left.length, text: 'The summer highlights pass isn’t finished: ' + left.length + ' of ' + plural(c.all, 'game') + ' still to do. ' + names + '. After the rollover ' + str(M.year) +
      ' is read-only: highlights you export later stay in Drive, but the app no longer links them to these games.' };
  }
