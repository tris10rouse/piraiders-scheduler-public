/* PiRaiders Core, part 05: Auto-fill, the ten Tune sliders, Why. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ auto-fill
   * Greedy, explainable. Fills each target shift in date order and each role in
   * Fill Order. Hard rules exclude a candidate; soft rules add to a score with a
   * plain-language reason so the app can show "why this pick". */
  // balanceBy: 'year' evens out hours over the whole school year; 'month' evens out each month on its own.
  // 2.42.0 (R-30, decisions 1230–1235, 1244): five new rules, each a switch, on by default.
  // 2.44.0 (R-63, decision 1300): 11 boxes. Gone: Intermediate or better only (Events › Big game does it), Crew mix, and the test-only
  // switches (levelTurns, seatShadows, keepLocked: always on now). Always on with no box: Fair ties, Hardest slot first, Spread out
  // doubles, Count planned progress (still options here, for the lab and the tests; a saved value is ignored, autoOptionsSaved). Weigh the
  // picked rate is part of Balance hours; Shadows for juniors is part of Suggest shadows (for every student who needs one, 1295).
  var AUTO_DEFAULTS = { scope: 'shift', includeNoResponse: false, balance: true, balanceBy: 'year', experienceLeads: true,
    rotateRoles: true, respectSkills: true, reliability: true, suggestShadows: true,
    targetSteer: true, workedHours: true, learningSeat: true, evenOut: true,
    spreadDoubles: true, fairTies: true, hardestFirst: true, plannedProgress: true };  // 2.43.1: the learning seat waits for Shadows first (1283; not shown, for the tests)  // 2.43.0: shadows for juniors and year 1 seniors (1281); a level in People › Skills counts as turns (1282; not shown, for the tests)
  /** 2.21.0 (decision 620): Auto-fill options live in the Settings sheet (every computer the same). null = never saved there yet. */
  var AUTO_KEY = 'Auto-fill Options';
  // 2.45.0 (R-62, 1318): the boxes that were weights are sliders now (WEIGHTS); these 5 stay boxes, plus Fill and Balance by.
  var AUTO_SHOWN = ['scope', 'includeNoResponse', 'balanceBy', 'respectSkills', 'workedHours', 'learningSeat', 'evenOut'];
  /** 2.44.0 (1300) → 2.45.0: the boxes shown (all of them now; the two that hide are sliders, weightsShownNow). */
  function autoShownNow(M) { void M; return AUTO_SHOWN.slice(); }
  /** 2.45.0 (R-62, decisions 1309–1320): the Tune Auto-fill sliders. Each multiplies the points it groups, 0–200% (your Change on 1311: a
   * smooth slider), 100 = Default (exactly 2.44.1). `box` = the option box it replaces (0 = that box unticked). */
  var WEIGHT_KEY = 'Auto-fill Weights', WEIGHT_MAX = 200;
  var WEIGHTS = [
    { id: 'evenHours', label: 'Even hours', box: 'balance', hint: 'Students below the average hours (or your Monthly hours target by month) move up, and so does someone picked for few of the shifts they said yes to.' },
    { id: 'target', label: 'Monthly target', box: 'targetSteer', needs: 'target', hint: 'Under your Monthly hours target a student moves up; past it they move down, more for each hour over.' },
    { id: 'leadExp', label: 'Lead seats: experience', box: 'experienceLeads', hint: 'Program year, Advanced and Intermediate count on the lead seats ({leads}).' },
    { id: 'leadShare', label: 'Lead seats: sharing', box: 'experienceLeads', hint: 'Every turn already worked on a lead seat ({leads}) counts against, so the seats are shared among those who can run them.' },
    { id: 'variety', label: 'Variety', box: 'rotateRoles', hint: 'Turns already worked in a position count against; year 1s get cameras they haven’t worked (and camera trades); someone already good at a position counts it against them while another waits.' },
    { id: 'learning', label: 'Learning on the job', hint: 'The learning seat, low-stakes try-outs, and the first live turn after a shadow.' },
    { id: 'shadows', label: 'Shadows', box: 'suggestShadows', hint: 'A student who still needs shadow time is pulled to an assistant slot, and a slot that counts as shadowing goes to someone who needs it. At 0%, no shadows are suggested.' },
    { id: 'seniors', label: 'Seniors’ fast track', hint: 'The extra pull for a year 1 senior’s first try-out on a position.' },
    { id: 'interest', label: 'Student interest', needs: 'interest', hint: 'Want more of this moves a student up; Prefer not moves them down.' },
    { id: 'noShows', label: 'No-shows', box: 'reliability', needs: 'absent', hint: 'Each recorded no-show (Absent) moves a student down.' }];
  var WEIGHT_IDS = WEIGHTS.map(function (x) { return x.id; });
  function weightClamp(v) {  // bug-check: blank, spaces, true/false or text = Default; "50%" = 50
    if (typeof v === 'string') { v = v.trim(); if (!v) return 100; v = parseFloat(v); } else if (typeof v !== 'number') return 100;
    return isFinite(v) ? Math.max(0, Math.min(WEIGHT_MAX, Math.round(v))) : 100;
  }
  /** { id: percent } → { id: multiplier }; missing = 1. */
  function weightMults(w) { var out = {}; WEIGHT_IDS.forEach(function (k) { out[k] = (w && w[k] !== undefined ? weightClamp(w[k]) : 100) / 100; }); return out; }
  function weightsDefault() { var o = {}; WEIGHT_IDS.forEach(function (k) { o[k] = 100; }); return o; }
  /** Settings › Auto-fill Weights, or null when never saved. */
  function weightsSaved(S) {
    var v = str(S && S[WEIGHT_KEY]), o = null; if (!v) return null;
    try { o = JSON.parse(v); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    var out = weightsDefault(); WEIGHT_IDS.forEach(function (k) { if (o[k] !== undefined) out[k] = weightClamp(o[k]); }); return out;
  }
  /** The weights in force: saved, else from the old boxes (a box saved unticked = 0%), else Default. */
  function weightsOf(S) {
    var w = weightsSaved(S); if (w) return w;
    w = weightsDefault(); var raw = null; try { raw = JSON.parse(str(S && S[AUTO_KEY]) || 'null'); } catch (e) { raw = null; }
    if (raw && typeof raw === 'object') WEIGHTS.forEach(function (x) { if (!x.box || raw[x.box] === undefined) return; var v = raw[x.box]; var on = v === true || v === 1 || (typeof v === 'string' && /^(true|yes|y|1|on)$/i.test(v.trim())); if (!on) w[x.id] = 0; });
    return w;
  }
  function weightsValue(w) { var out = {}; WEIGHT_IDS.forEach(function (k) { out[k] = weightClamp((w || {})[k]); }); return JSON.stringify(out); }
  /* Q-003 (his Dec 1 marks on the turn-sharing proposal, all Keep): Tune Auto-fill › Turn sharing. Four rules, each ticked per role (the
   * roles in Fill order but the camera rotation and the training seat), how much each turn counts (Stronger sharing, 0–300%), the monthly
   * cap's number and "Big games skip turn sharing". Settings › Auto-fill Turn Sharing; never saved = every lead seat all four on, 250%, a cap
   * of 2, Big games skip. autoFill reads o.turnSharing; none (the core's default) = no rules, so a run without it picks as before. */
  var TS_KEY = 'Auto-fill Turn Sharing', TS_MAX = 300, TS_CAP_MAX = 9;
  var TS_RULES = [
    { id: 'share', label: 'Stronger sharing', hint: 'Each turn already worked this school year counts against them, by How much each turn counts.' },
    { id: 'cap', label: 'Monthly cap', hint: 'At most this many turns in a calendar month, unless nobody else who can run it is free.' },
    { id: 'turns', label: 'Take turns', hint: 'Everyone Intermediate or better on it gets a turn before anyone gets another.' },
    { id: 'b2b', label: 'Not back to back', hint: 'Never on two shifts in a row of the position, across the month line too.' }];
  var TS_IDS = TS_RULES.map(function (x) { return x.id; });
  /** The roles on the grid, in Fill order: not the camera rotation (Variety rotates those) or the training seat. */
  function tsRoles(M) { return (M.fillOrder || []).filter(function (r) { return r.active && (M.rotation || []).indexOf(r.key) < 0 && !isTrainRole(r.key); }); }
  function tsDefault(M) {
    var roles = {}; tsRoles(M).forEach(function (r) { if (r.lead) { roles[r.key] = {}; TS_IDS.forEach(function (id) { roles[r.key][id] = true; }); } });
    return { strength: 250, cap: 2, big: true, roles: roles };
  }
  /** Any value → a clean set: strength 0–300, cap 1–9, big true/false, roles { key: { rule: true } } (only ticked rules, keys sorted). */
  function tsClean(o, M) {
    var d = tsDefault(M); if (!o || typeof o !== 'object' || Array.isArray(o)) return d;
    var n = function (v) { if (typeof v === 'string') v = parseFloat(v); return typeof v === 'number' && isFinite(v) ? Math.round(v) : null; };
    var s = n(o.strength), c = n(o.cap), out = { strength: s === null ? d.strength : Math.max(0, Math.min(TS_MAX, s)), cap: c === null ? d.cap : Math.max(1, Math.min(TS_CAP_MAX, c)), big: typeof o.big === 'boolean' ? o.big : d.big, roles: {} };
    var R = o.roles && typeof o.roles === 'object' && !Array.isArray(o.roles) ? o.roles : d.roles;
    Object.keys(R).sort().forEach(function (k) { var x = R[k] || {}, y = {}, any = false; TS_IDS.forEach(function (id) { if (x[id] === true) { y[id] = true; any = true; } }); if (any) out.roles[k] = y; });
    return out;
  }
  /** Settings › Auto-fill Turn Sharing, or null when never saved (or not readable). */
  function tsSaved(S, M) { var v = str(S && S[TS_KEY]), o = null; if (!v) return null; try { o = JSON.parse(v); } catch (e) { return null; } return o && typeof o === 'object' && !Array.isArray(o) ? tsClean(o, M) : null; }
  function tsOf(S, M) { return tsSaved(S, M) || tsDefault(M); }
  function tsValue(ts, M) { return JSON.stringify(tsClean(ts, M)); }
  /** The sliders shown: Monthly target once a target is set, No-shows once Attendance has an Absent (on a shift not cancelled). */
  function weightsShownNow(M) {
    var abs = Object.keys(M.attendance || {}).some(function (k) { var sh = M.shiftByKey[k.split('|')[0]]; return sh && !sh.cancelled && str(M.attendance[k].Status) === 'Absent'; });
    var target = num(M.settings['Monthly Hours Target']) > 0;
    var said = Object.keys(M.selfReports || {}).some(function (k) { var g = M.selfReports[k]; return Object.keys(g).some(function (x) { return g[x].interest === SELF_INTEREST[0] || g[x].interest === SELF_INTEREST[2]; }); });  // 1321
    return WEIGHTS.filter(function (x) { return (x.needs !== 'target' || target) && (x.needs !== 'absent' || abs) && (x.needs !== 'interest' || said); });
  }
  /** 1314: the results strip for one run. */
  function autoResults(M, res) {
    var shadows = (res.picks || []).filter(function (p) { return p.shadow; }).length + (res.shadows || []).length;
    var s = res.summary || {};
    return { filled: (res.picks || []).length, open: (res.short || []).length, gap: s.spreadAfter === undefined ? null : s.spreadAfter, learners: s.learners || 0, shadows: shadows,
      newCams: (res.picks || []).filter(function (p) { return p.rot; }).length };
  }
  /** The Auto-fill options in force: the Sheet's, else the usual ones (the page passes its own; Fairness and the weekly email read these). */
  function autoOptionsOf(S) { return autoOptionsSaved(S) || Object.assign({}, AUTO_DEFAULTS); }
  function autoOptionsSaved(S) {
    var v = str(S && S[AUTO_KEY]), o = null; if (!v) return null;
    try { o = JSON.parse(v); } catch (e) { return null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    var out = {};
    AUTO_SHOWN.forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) return;
      if (k === 'scope') out.scope = o.scope === 'month' ? 'month' : 'shift';
      else if (k === 'balanceBy') out.balanceBy = o.balanceBy === 'month' ? 'month' : 'year';
      else out[k] = o[k] === true || o[k] === 1 || (typeof o[k] === 'string' && /^(true|yes|y|1|on)$/i.test(o[k].trim()));  // a hand-typed "false" stays off
    });
    return Object.assign({}, AUTO_DEFAULTS, out);
  }
  function autoOptionsValue(o) { var out = {}; AUTO_SHOWN.forEach(function (k) { out[k] = (o || {})[k] === undefined ? AUTO_DEFAULTS[k] : o[k]; }); return JSON.stringify(out); }
  /** 2.21.0 (decision 621): Files › BoxCast import's Source, Type and Resolution, saved in the Settings sheet. */
  var BOX_KEYS = { source: 'BoxCast Default Source', type: 'BoxCast Default Type', resolution: 'BoxCast Default Resolution' };
  var BOX_DEFAULTS = { source: 'General Streaming', type: 'Public', resolution: '1080' };
  function boxOptions(S, local) {
    var out = {}; local = local || {};
    Object.keys(BOX_KEYS).forEach(function (k) { out[k] = str(S && S[BOX_KEYS[k]]) || str(local[k]) || BOX_DEFAULTS[k]; });  // a choice this browser kept before 2.21.0 until you pick one
    return out;
  }
  /* ---- 2.42.0 (R-30 Part 1, decisions 1230–1237, 1249): the hours that count, picked rate, pace, fair ties, crewmates */
  /** 1231: the hours that count for balancing, the Monthly hours target and Fairness, per student → { key: { total, months: {}, ind } }.
   * A shift that's over counts what attendance credits (Absent and Excused 0, Left early half until its time is in: the Hours report's
   * credit); an upcoming one counts its plan; training days count (paid time). Back to back at one venue, the shared time still counts once.
   * 2.44.0 (your Change on 1303): crew hours only. An independent game a student signed up for no longer counts toward balancing, the
   * target or Fairness; its planned hours are still worked out, in `ind`, for anything that wants to show them. */
  function countedHours(M) {
    if (M._counted) return M._counted;
    var out = {};
    M.students.forEach(function (s) {
      var o = out[s.key] = { total: 0, months: {}, ind: 0 }, full = [];
      shiftsOfStudent(M, s.key).forEach(function (sh) {
        if (!sh || sh.cancelled) return;
        var h = sh.end && sh.end <= M.now ? round2(Math.max(0, credit(M, sh, s.key).hours)) : sh.hours;  // 2.42.0 bug-check: a negative Hours Credited counts 0
        if (h === sh.hours) full.push(sh);
        o.total += h; o.months[sh.month] = (o.months[sh.month] || 0) + h;
      });
      // Back to back, the shared time counts once where both shifts count as planned, as in the Hours report (2.42.0 bug-check:
      // with one game Absent or Excused, the game worked keeps its whole time).
      for (var i = 0; i < full.length; i++) for (var j = i + 1; j < full.length; j++) {
        var x = full[i], y = full[j], d = x.start && y.start && backToBack(x, y) ? sharedHours(x, y) : 0; if (!d) continue;
        o.total -= d; o.months[y.month] = (o.months[y.month] || 0) - d;
      }
      o.total = round2(Math.max(0, o.total)); Object.keys(o.months).forEach(function (m) { o.months[m] = round2(Math.max(0, o.months[m])); });
    });
    heldSignups(M).forEach(function (su) {  // 2.49.1: the holder, not a substitute still to confirm
      if (!su.student || !out[su.student]) return;
      var ev = M.eventByKey[su.event]; if (!ev || ev.cancelled || !ev.independent || !isDate(ev.date) || (!ev.offered && !ev.old)) return;  // the games indPlannedOf counts, played or not
      var pl = indPlanned(M, ev); if (!pl || !pl.hours) return;
      var o = out[su.student]; o.ind = round2(o.ind + pl.hours);  // 1303: not added to total or months
    });
    M._counted = out;
    return out;
  }
  /** Hours for a student in a month (or the year, month ''): counted hours (1231) when on, else scheduled hours. */
  function balanceHours(M, stuKey, month, worked) {
    if (!worked) return hoursIn(M, stuKey, month);
    var h = countedHours(M)[stuKey]; if (!h) return 0;
    return round2(month ? (h.months[month] || 0) : h.total);
  }
  /** 1234: picked rate: got X of the Y crew shifts they said yes to (Available), over shifts already over this school year (or one month).
   * → { by: { key: { yes, got, rate } }, team: { yes, got, rate }, min } (rate null with no yes). The team counts active students. */
  var PICKED_MIN = 4;   // fewer yes-shifts than this: too few to flag or steer (decision 1250)
  var PICKED_LOW = 0.75;  // Fairness lists a picked rate under 3/4 of the team's (1234)
  function pickedRates(M, month) {
    var shifts = M.shifts.filter(function (sh) { return !sh.cancelled && sh.mode !== 'Everyone' && !sh.event.independent && !sh.event.old && (!month || sh.month === month) && !notOver(M, sh); });
    var on = shifts.map(function (sh) { return studentsOnShift(M, sh); }), by = {}, Y = 0, G = 0;
    M.students.forEach(function (st) {
      var yes = 0, got = 0;
      shifts.forEach(function (sh, i) { if (availability(M, st.key, sh.key).code !== 'A') return; yes++; if (on[i][st.key]) got++; });
      by[st.key] = { yes: yes, got: got, rate: yes ? round2(got / yes) : null };
      if (st.active) { Y += yes; G += got; }
    });
    return { by: by, team: { yes: Y, got: G, rate: Y ? round2(G / Y) : null }, min: PICKED_MIN, shifts: shifts.length };
  }
  /** Active students whose picked rate is under 3/4 of the team's, with at least PICKED_MIN yes-shifts (lowest first). */
  function pickedLow(M, PR) {
    PR = PR || pickedRates(M); var t = PR.team.rate; if (t === null) return [];
    return M.students.filter(function (s) { var r = PR.by[s.key]; return s.active && r && r.yes >= PR.min && r.rate < t * PICKED_LOW; })
      .sort(function (a, b) { return PR.by[a.key].rate - PR.by[b.key].rate || a.name.localeCompare(b.name); }).map(function (s) { return s.key; });
  }
  /** "7 of 15 (47%)". */
  function pickedText(r) { return !r || !r.yes ? '' : r.got + ' of ' + r.yes + ' (' + Math.round(r.rate * 100) + '%)'; }
  /** 1234: pace: hours so far (shifts already over, as credited, plus independent games played) against the Monthly hours target times the
   * months so far (this school year's months up to this one). null without a target. → { target, months, due, done, diff } */
  function pace(M, stuKey) {
    var T = num(M.settings['Monthly Hours Target']); if (!(T > 0)) return null;
    var mo = str(M.now).slice(0, 7), months = M.months.filter(function (m) { return m <= mo; }).length; if (!months) return null;
    var done = 0, full = [];
    shiftsOfStudent(M, stuKey).forEach(function (sh) {
      if (!sh || sh.cancelled || !(sh.end && sh.end <= M.now)) return;
      var h = round2(Math.max(0, credit(M, sh, stuKey).hours)); done += h; if (h === sh.hours) full.push(sh);  // 2.42.0 bug-check: shared time once, where both count in full
    });
    done = done - b2bShared(full);  // 2.44.0 (1303, 1307): crew hours only, as the target steers (independent games no longer added)
    return { target: T, months: months, due: round2(T * months), done: round2(Math.max(0, done)), diff: round2(Math.max(0, done) - T * months) };
  }
  /** 1233: a tie-break number in [0, 1) that changes with each shift and position, so no student wins every exact tie. */
  function tieNum(s) {
    var h = 2166136261; s = str(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;  // 2.42.0 bug-check: a final mix, so no pair of students leans one way
    return (h >>> 0) / 4294967296;
  }
  /** How many crews each pair of students has shared this school year (crew events, not training days): { 'a|b': n } (a < b). */
  function crewmateCounts(M) {
    var out = {};
    M.shifts.forEach(function (sh) {
      if (sh.cancelled || sh.mode === 'Everyone') return;
      var ks = Object.keys(studentsOnShift(M, sh)).sort();
      for (var i = 0; i < ks.length; i++) for (var j = i + 1; j < ks.length; j++) out[ks[i] + '|' + ks[j]] = (out[ks[i] + '|' + ks[j]] || 0) + 1;
    });
    return out;
  }
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  /** 2.43.0 (R-30 Part 2, 1242): People › Crewmates: for every pair of active students, the crews they've shared this school year
   * (crew events, scheduled or worked; not training days), the small ones (SMALL_CREW students or fewer), and the last date. A screen
   * only: no rule ever keeps two students apart. → { students: [keys by name], count, small, last, pairs, neverSmall, max } */
  var SMALL_CREW = 9;
  /** 2.43.0 (1279): the lead seats by name, in Fill Order: "Director and Replay" (Setup › Roles › Lead). */
  function leadWords(M) {
    var ns = M.roles.filter(function (r) { return r.lead && r.active; }).sort(function (a, b) { return (a.fill || 0) - (b.fill || 0); }).map(function (r) { return r.name; });
    return !ns.length ? 'no lead seats' : ns.length === 1 ? ns[0] : ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1];
  }
  function crewmates(M) {
    var act = M.students.filter(function (s) { return s.active; }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
    var on = {}; act.forEach(function (s) { on[s.key] = 1; });
    var count = {}, small = {}, last = {}, shifts = {};
    act.forEach(function (s) { shifts[s.key] = 0; });
    M.shifts.forEach(function (sh) {
      if (sh.cancelled || sh.mode === 'Everyone' || sh.event.independent) return;
      var ks = Object.keys(studentsOnShift(M, sh)).filter(function (k) { return on[k]; }).sort(), all = Object.keys(studentsOnShift(M, sh)).length;
      ks.forEach(function (k) { shifts[k]++; });  // R-134 part 2: each student's crews, by the same rules
      for (var i = 0; i < ks.length; i++) for (var j = i + 1; j < ks.length; j++) {
        var k = ks[i] + '|' + ks[j]; count[k] = (count[k] || 0) + 1;
        if (all <= SMALL_CREW) small[k] = (small[k] || 0) + 1;
        if (!last[k] || sh.date > last[k]) last[k] = sh.date;
      }
    });
    var n = act.length, pairs = n * (n - 1) / 2, neverSmall = 0, max = 0;
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) { var pk = pairKey(act[a].key, act[b].key); if (!small[pk]) neverSmall++; if ((count[pk] || 0) > max) max = count[pk]; }
    return { students: act.map(function (s) { return s.key; }), count: count, small: small, last: last, pairs: pairs, neverSmall: neverSmall, max: max, shifts: shifts };
  }
  /** R-134 part 2 (decision 2924): "always together" = at least CM_ALWAYS crews together AND together on at least 9 of every 10 crews of
   * the one of the two who has fewer. (3 of 4 was the scope's first guess: with crews of about half the roster it named 35 of 171 pairs.) */
  var CM_ALWAYS = 3;
  /** R-134 part 2: Crewmates' quick facts for the students shown (keys, in their order; default every active student):
   * never: pairs that have never shared a crew; neverOrder: the students with the most never-withs first; always: [{ a, b, n, of }]
   * most first; per: { key: { crews, withN, of, never: [keys], most: { key, n } | null } }; and the grid's caption numbers
   * (pairs, neverSmall, top). A screen only: nothing keeps two students apart or pairs them (decision 1242). */
  function crewmateFacts(X, keys) {
    var known = {}; X.students.forEach(function (k) { known[k] = 1; });
    keys = (keys || X.students).filter(function (k) { return known[k]; });
    var per = {}, never = [], always = [], neverSmall = 0, top = null, sh = X.shifts || {};
    keys.forEach(function (k) { per[k] = { crews: sh[k] || 0, withN: 0, of: keys.length - 1, never: [], most: null }; });
    for (var i = 0; i < keys.length; i++) for (var j = i + 1; j < keys.length; j++) {
      var a = keys[i], b = keys[j], pk = pairKey(a, b), n = X.count[pk] || 0;
      if (!X.small[pk]) neverSmall++;
      if (!top || n > top.n) top = { a: a, b: b, n: n };
      if (!n) { never.push([a, b]); per[a].never.push(b); per[b].never.push(a); continue; }
      per[a].withN++; per[b].withN++;
      if (!per[a].most || n > per[a].most.n) per[a].most = { key: b, n: n };
      if (!per[b].most || n > per[b].most.n) per[b].most = { key: a, n: n };
      var lo = Math.min(sh[a] || 0, sh[b] || 0);
      if (n >= CM_ALWAYS && lo && n * 10 >= lo * 9) always.push({ a: a, b: b, n: n, of: lo });
    }
    always.sort(function (x, y) { return y.n - x.n || y.n / y.of - x.n / x.of; });
    var at = {}; keys.forEach(function (k, ix) { at[k] = ix; });
    var neverOrder = keys.filter(function (k) { return per[k].never.length; }).sort(function (x, y) { return per[y].never.length - per[x].never.length || at[x] - at[y]; });
    return { keys: keys, per: per, never: never, neverOrder: neverOrder, always: always, pairs: keys.length * (keys.length - 1) / 2, neverSmall: neverSmall, top: top && top.n ? top : null };
  }
  /** R-134 part 2: Crewmates' grid after its filters and sort (o: { year: 'all'|'y1'|'y2', school, sort: 'name'|'most'|'fewest' }):
   * { keys (rows and columns, in order), facts (crewmateFacts of those; decision D-f) }. Year 1 = year 1 or blank, as the Skills board. */
  function crewmateView(M, X, o) {
    o = o || {};
    var keys = X.students.filter(function (k) {
      var s = M.studentByKey[k] || {}, y = s.year || 1;
      return (!o.year || o.year === 'all' || (o.year === 'y1' ? y === 1 : y > 1)) && (!o.school || s.school === o.school);
    });
    var F = crewmateFacts(X, keys), at = {}; keys.forEach(function (k, ix) { at[k] = ix; });
    var val = o.sort === 'most' ? function (k) { return -F.per[k].crews; } : o.sort === 'fewest' ? function (k) { return F.per[k].withN; } : null;
    if (val) keys = keys.slice().sort(function (x, y) { return val(x) - val(y) || at[x] - at[y]; });
    F.keys = keys;
    return { keys: keys, facts: F };
  }
  /** 2.43.0 (R-30 Part 2, 1268): with Count planned progress on, a first run finds students a skill rule kept out of a slot whose
   * position they shadow or work earlier in the same run; a second run keeps those earlier picks and shadows, so the later slot can count on them. */
  function autoFill(M, targets, options) {
    var o = Object.assign({}, AUTO_DEFAULTS, options || {}); targets = (targets || []).filter(Boolean);  // 2.25.1 bug-check: a missing shift is skipped
    // 2.45.0 (R-62, 1310, 1318): the sliders; 0 = the old box unticked, 100 = Default (exactly 2.44.1), up to 200
    o.W = weightMults(o.weights); var W0 = o.W;
    o.balance = o.balance && W0.evenHours > 0; o.targetSteer = o.targetSteer && W0.target > 0; o.experienceLeads = o.experienceLeads && (W0.leadExp > 0 || W0.leadShare > 0);
    o.rotateRoles = o.rotateRoles && W0.variety > 0; o.suggestShadows = o.suggestShadows && W0.shadows > 0; o.reliability = o.reliability && W0.noShows > 0;
    var SK = o.skillsModel || skills(M, o.history);
    var r1 = fillRun(M, targets, o, SK, null);
    if (!o.plannedProgress || !r1.bases) return r1.res;
    return fillRun(M, targets, o, SK, r1.bases).res;
  }
  /** 2.43.0 (1268): does a shift still give a student the experience a later slot counts on (planned progress)? On that shift in the
   * position, or shadowing it (a Shadow Role, a slot that counts as shadowing it, a shadow suggestion), or on a training day that trains it.
   * extra: { picks: suggestions not accepted yet, shadows: shadow suggestions }. */
  function planBasis(M, stu, shiftKey, group, extra, before) {
    var sh = M.shiftByKey[shiftKey], ex = extra || {}; if (!sh || sh.cancelled) return false;
    var tgt = before && M.shiftByKey[before]; if (tgt && !(sh.start && tgt.start && sh.start < tgt.start)) return false;  // 2.43.0 bug-check: still before the slot
    var ok = function (role, shadow) {
      var r = M.roleByKey[role]; if (!r) return false;
      if (isTrainRole(role)) return trainsOf(M, sh).groups.indexOf(group) >= 0;
      if (r.group === group || M.rulesList.some(function (rule) { return rule.group === group && rule.shadowFrom.indexOf(role) >= 0; })) return true;
      var s = shadow && M.roleByKey[shadow]; return !!(s && skillGroupOf(M, s.group) === group);
    };
    var shadowed = (ex.shadows || []).some(function (x) { return x && x.shift === shiftKey && x.student === stu && M.roleByKey[x.role] && M.roleByKey[x.role].group === group; });
    return crewOf(M, sh).some(function (a) { return a.student === stu && (shadowed || ok(a.role, a.shadow)); }) ||
      (ex.picks || []).some(function (p) { return p && p.shift === shiftKey && p.student === stu && (shadowed || ok(p.role, p.shadow)); });
  }
  var PLAN_NOTE = 'Counts on ';  // 1268: an accepted pick that counts on planned progress keeps it in Assignments › Notes: "Counts on Replay … [SH0012]"
  /** One Auto-fill pass. keep (second pass, 1268): { picks, shadows } from the first pass to place first, shadows and all. → { res, bases } */
  function fillRun(M, targets, o, SK, keep) {
    var W = o.W || weightMults(null);  // 2.45.0 (R-62): slider multipliers
    var cap = num(M.settings['Daily Hours Cap']) > 0 ? num(M.settings['Daily Hours Cap']) : 24;  // 2.49.1: 0 or less is no limit, never a cap nobody fits. 2.21.0 (decision 627): blank = no limit (a whole day), as in Needs a decision
    // Working copies so each pick influences the next.
    var hours = {}, dayHours = {}, taken = {}, roleCount = {}, picks = [], short = [], tried = {};
    M.students.forEach(function (s) { hours[s.key] = balanceHours(M, s.key, '', o.workedHours); });
    Object.keys(M.hoursByStudent).forEach(function (k) { dayHours[k] = Object.assign({}, M.hoursByStudent[k].days); });  // the daily cap stays on the schedule
    // Q-003: turn sharing (o.turnSharing; none = no rules). mTurns: turns by student, role and month; heldBy: who holds a seat on a shift
    // this run doesn't fill (crews on the schedule, suggestions not accepted yet), for Not back to back across the month line.
    var TS = o.turnSharing ? tsClean(o.turnSharing, M) : null, mTurns = {}, heldBy = {};
    var mtAdd = function (stu, sh, roleKey, d) { var k = stu + '|' + roleKey + '|' + sh.month; mTurns[k] = (mTurns[k] || 0) + d; };
    M.assignments.forEach(function (a) {
      var sh = M.shiftByKey[a.shift]; if (sh.cancelled) return;
      (taken[a.student] = taken[a.student] || []).push(sh);
      roleCount[a.student + '|' + a.role] = (roleCount[a.student + '|' + a.role] || 0) + 1;
      mtAdd(a.student, sh, a.role, 1); heldBy[a.shift + '|' + a.role] = a.student;
    });
    // 2.49.1 (bug-check): a game a student is signed up to film (call time to the end) keeps them off a crew shift at that time, the same
    // window Independent's "also on the crew for…" flag uses.
    var indBusy = {};
    heldSignups(M).forEach(function (su) {
      var ev = M.eventByKey[su.event]; if (!su.student || !ev || !ev.independent || ev.cancelled || !ev.date) return;
      // 2.111.1 (backlog B-23, decision 2495): a game with no time yet keeps them off that whole day until its time is set
      if (!ev.startDT) { (indBusy[su.student] = indBusy[su.student] || []).push({ date: ev.date, whole: true, label: ev.name || ev.type }); return; }
      var end = ev.endDT || addMin(ev.startDT, gameLen(M, ev));
      (indBusy[su.student] = indBusy[su.student] || []).push({ date: ev.date, start: addMin(ev.startDT, -gameCall(M, ev)), end: end, label: ev.name || ev.type });
    });
    var indAt = function (stu, sh) { return (indBusy[stu] || []).filter(function (g) { return g.date === sh.date && (g.whole || (sh.start && sh.end && sh.start < g.end && g.start < sh.end)); })[0]; };
    var monthHours = {}, CH = o.workedHours ? countedHours(M) : null;
    M.students.forEach(function (s) { monthHours[s.key] = Object.assign({}, CH ? (CH[s.key] || {}).months : (M.hoursByStudent[s.key] || {}).months); });
    // 1252 (2.42.0 bug-check): a student's monthly cap (2.52.0: none since 1525; tests set one by hand), like the daily cap, stays on the schedule
    var schedMonth = {}; M.students.forEach(function (s) { schedMonth[s.key] = Object.assign({}, (M.hoursByStudent[s.key] || {}).months); });
    // 2.36.0 bug-check: a shift's new hours for this student, back-to-back time already counted once (1048)
    var newHours = function (stu, sh) { return round2(sh.hours - (taken[stu] || []).filter(function (x) { return x.key !== sh.key && backToBack(x, sh); }).reduce(function (t, x) { return t + sharedHours(x, sh); }, 0)); };
    // Suggestions you haven't accepted yet on other shifts count as if accepted, so two runs don't book someone twice.
    var targetKeys = {}; targets.forEach(function (sh) { if (sh) targetKeys[sh.key] = 1; });
    var book = function (stu, sh, roleKey) {  // the working copies, for a student placed on a shift
      var nh0 = newHours(stu, sh); (taken[stu] = taken[stu] || []).push(sh);
      dayHours[stu] = dayHours[stu] || {}; dayHours[stu][sh.date] = (dayHours[stu][sh.date] || 0) + nh0;
      if (monthHours[stu]) monthHours[stu][sh.month] = (monthHours[stu][sh.month] || 0) + nh0;
      if (schedMonth[stu]) schedMonth[stu][sh.month] = (schedMonth[stu][sh.month] || 0) + nh0;
      hours[stu] = (hours[stu] || 0) + nh0;
      roleCount[stu + '|' + roleKey] = (roleCount[stu + '|' + roleKey] || 0) + 1;
      mtAdd(stu, sh, roleKey, 1);
    };
    (o.pending || []).forEach(function (p) {
      var sh = M.shiftByKey[p.shift]; if (!sh || sh.cancelled || targetKeys[p.shift] || !monthHours[p.student]) return;
      book(p.student, sh, p.role); heldBy[p.shift + '|' + p.role] = p.student;
    });
    /** Q-003: the role's turn-sharing rules on this shift (null: none ticked, or a Big game that skips them). */
    var tsOn = function (role) { var x = TS && role && TS.roles[role.key]; return x && (x.share || x.cap || x.turns || x.b2b) ? x : null; };
    var tsAt = function (role, sh) { var x = tsOn(role); return x && !(TS.big && sh.bigGame) ? x : null; };
    var holderOf = function (shKey, roleKey) { var s0 = state[shKey]; if (s0) { var x = s0.slots[roleKey]; return x ? x.student : ''; } return heldBy[shKey + '|' + roleKey] || ''; };
    var seqOf = {};
    /** The shifts just before and after this one among the shifts that need the role (the whole school year: the month line doesn't reset). */
    var nbOf = function (sh, roleKey) {
      var L = seqOf[roleKey];
      if (!L) L = seqOf[roleKey] = M.shifts.filter(function (x) { return !x.cancelled && x.mode !== 'Everyone' && x.start && !(x.event && (x.event.independent || x.event.old)) && x.needed.indexOf(roleKey) >= 0; }).sort(function (a, b) { return a.start.localeCompare(b.start) || a.key.localeCompare(b.key); });
      var i = -1; L.forEach(function (x, j) { if (x.key === sh.key) i = j; });
      return i < 0 ? [] : [{ sh: L[i - 1], when: 'before' }, { sh: L[i + 1], when: 'after' }].filter(function (x) { return !!x.sh; });
    };
    var monthWord = function (sh) { return MONTH_LONG[+String(sh.month).slice(5, 7) - 1] || sh.month; };
    var avgOf = function (month) {
      var act = M.students.filter(function (s) { return s.active; });
      return act.length ? act.reduce(function (t, s) { return t + (month ? (monthHours[s.key][month] || 0) : hours[s.key]); }, 0) / act.length : 0;
    };
    var byYear = o.balanceBy !== 'month';
    var target = num(M.settings['Monthly Hours Target']); if (!(target > 0)) target = 0;  // 1230: blank = no steering
    var PR = o.balance ? pickedRates(M) : null;  // 1235; 2.44.0 (1300): part of Balance hours, no box of its own
    var spreadOf = function () { var v = M.students.filter(function (s) { return s.active; }).map(function (s) { return hours[s.key] || 0; }); return v.length ? round2(Math.max.apply(null, v) - Math.min.apply(null, v)) : 0; };
    var spreadBefore = spreadOf(), mates = crewmateCounts(M), mix = Object.assign({}, mates);  // 1239: mix follows this run's picks as they come
    // Roles outer, shifts inner: scarce lead roles are spread across every target shift
    // before the less specialised roles, so one shift cannot take all the experienced people.
    // 2.27.1 bug-check: a shift with no times, or one that ends before it starts, isn't filled (the cap and overlap checks need its times; Data check flags it).
    var order = targets.filter(function (sh) { return !sh.cancelled && sh.mode !== 'Everyone' && sh.start && sh.end && sh.end > sh.start; }).sort(function (a, b) { return a.start.localeCompare(b.start) || a.key.localeCompare(b.key); });
    var state = {};
    order.forEach(function (sh) {
      var slots = Object.assign({}, slotsFor(M, sh)), onShift = {}, leadTry = false;
      Object.keys(slots).forEach(function (k) {
        onShift[slots[k].student] = 1;
        var r = M.roleByKey[k], gi = r && r.lead ? skillInfo(SK, slots[k].student, r.group) : null;
        if (gi && levelRank(gi.level) < 2) leadTry = true;  // a Novice is already in a lead role on this shift
      });
      state[sh.key] = { slots: slots, onShift: onShift, leadTry: leadTry };
    });
    // 1268: experience planned before a shift: crews already on the schedule that haven't happened, suggestions not accepted yet,
    // and this run's picks as they come. Per student: { shift, start, date, group, kind: live | train | shadow, h }.
    var PLAN = {};
    var planAdd = function (stu, sh, group, kind, h) { if (!o.plannedProgress || !group || !sh || !sh.start) return; (PLAN[stu] = PLAN[stu] || []).push({ shift: sh.key, start: sh.start, date: sh.date, group: group, kind: kind, h: h }); };
    var planRole = function (stu, sh, roleKey, shadowKey) {
      var r = M.roleByKey[roleKey]; if (!o.plannedProgress || !r) return;
      if (isTrainRole(roleKey)) { var TR = trainsOf(M, sh); TR.groups.forEach(function (g) { planAdd(stu, sh, g, 'train', TR.each); }); return; }
      var main = M.assistOf && M.assistOf[r.group];  // 2.53.0 (R-79): an assistant seat is a turn on its main position (a shadow on a training day)
      if (main) planAdd(stu, sh, main, sh.mode === 'Everyone' ? 'shadow' : 'live', sh.hours); else planAdd(stu, sh, r.group, 'live', sh.hours);
      if (main) planAdd(stu, sh, main, 'shadow', sh.hours);
      else M.rulesList.forEach(function (rule) { if (rule.shadowFrom.indexOf(roleKey) >= 0) planAdd(stu, sh, rule.group, 'shadow', sh.hours); });
      var sr = shadowKey && M.roleByKey[shadowKey], sg = sr ? skillGroupOf(M, sr.group) : ''; if (sr && sg !== (main || r.group)) planAdd(stu, sh, sg, 'shadow', sh.hours);
    };
    if (o.plannedProgress) {
      M.assignments.forEach(function (a) { var sh = M.shiftByKey[a.shift]; if (sh && !sh.cancelled && notOver(M, sh)) planRole(a.student, sh, a.role, a.shadow); });
      (o.pending || []).forEach(function (p) { var sh = M.shiftByKey[p.shift]; if (sh && !sh.cancelled && !targetKeys[p.shift]) planRole(p.student, sh, p.role, p.shadow); });
      (o.pendingShadows || []).concat(keep ? keep.shadows : []).forEach(function (s0) { var sh = s0 && M.shiftByKey[s0.shift], r0 = s0 && M.roleByKey[s0.role]; if (sh && r0 && (!targetKeys[s0.shift] || keep)) planAdd(s0.student, sh, skillGroupOf(M, r0.group), 'shadow', sh.hours); });
    }
    /** A student's skill on a position as it will be at this shift, counting planned progress (1268): more shadow shifts, more live
     * hours toward Novice and Intermediate (Advanced still takes shifts already worked). → { gi, uses: [shift keys] } */
    var planInfo = function (stu, group, sh, gi) {
      if (!o.plannedProgress || !gi || gi.closed) return { gi: gi, uses: [] };
      if (!(gi.unlocked || (!!gi.seniorFrom && sh.date >= gi.seniorFrom))) return { gi: gi, uses: [] };  // 2.43.0 bug-check: planned progress never opens a position
      var L = (PLAN[stu] || []).filter(function (x) { return x.group === group && x.shift !== sh.key && x.start < sh.start; });
      if (!L.length) return { gi: gi, uses: [] };
      var live = 0, seen = {}, shH = 0, uses = [];
      L.forEach(function (x) { if (x.kind === 'shadow') { if (!seen[x.shift]) { seen[x.shift] = 1; shH += x.h; } } else live += x.h; if (uses.indexOf(x.shift) < 0) uses.push(x.shift); });
      var rule = gi.rule, w = SK.weight === undefined ? 1 : SK.weight, shadowN = gi.shadowN + Object.keys(seen).length, liveP = round2(gi.live + live), scoreP = round2(liveP + (gi.shadowH + shH) * w);
      var comp = gi.computed === 'Advanced' ? 'Advanced' : liveP > 0 && scoreP >= rule.readyH ? 'Intermediate' : (liveP > 0 || (gi.unlocked && shadowN >= Math.max(1, rule.shadowsFirst))) ? 'Novice' : '';
      var level = gi.pinned ? gi.level : (levelRank(comp) > levelRank(gi.level) ? comp : gi.level);
      if (level === gi.level && shadowN === gi.shadowN && liveP === gi.live) return { gi: gi, uses: [] };
      return { gi: Object.assign({}, gi, { level: level, live: liveP, shadowN: shadowN }), uses: uses };
    };
    var planText = function (stu, group, uses, to) {
      var L = (PLAN[stu] || []).filter(function (x) { return x.group === group && uses.indexOf(x.shift) >= 0; }).sort(function (a, b) { return a.start.localeCompare(b.start); }), parts = [];
      L.forEach(function (x) { var t = fmtDate(x.date) + (x.kind === 'shadow' ? ' (shadow)' : x.kind === 'train' ? ' (training)' : ''); if (parts.indexOf(t) < 0) parts.push(t); });
      return PLAN_NOTE + group + ' planned before it' + (to ? ' (' + to + ' by then)' : '') + ': ' + parts.join(', ');
    };
    // 1281: juniors and year 1 seniors who still need shadow time on a position on this crew get assistant slots first, so a shadow
    // suggestion can follow, until they're Novice on it (planned progress counts). 2.44.0 (1295): every student who needs one, with
    // Suggest shadows (its own box is gone). → { group, n, need } or null
    var jrCount = {}, jrPick = {}, jrShift = {};  // jrShift: pulls toward one position on one shift (one watcher per seat)
    var juniorShadow = function (st, sh, role) {
      if (!o.suggestShadows || !o.respectSkills || !st || role.lead || !/assistant/i.test(role.group)) return null;
      var S = SK.byStudent[st.key]; if (!S) return null;
      var best = null;
      M.rulesList.forEach(function (rule) {
        var g = rule.group, gi = S.groups[g]; if (!gi || g === role.group) return;
        var own = rule.shadowFrom.indexOf(role.key) >= 0;  // this slot counts as shadowing it (Camera Assistant: Camera)
        if (!own && (rule.shadowFrom.length || rule.priority <= 0 || sh.needed.filter(function (k) { var r = M.roleByKey[k]; return r && r.group === g; }).length <= (jrShift[sh.key + '|' + g] || 0))) return;
        if (!gi.unlocked || gi.closed || gi.interest === SELF_INTEREST[2]) return;
        if (levelRank(planInfo(st.key, g, sh, gi).gi.level) > 0) return;  // Novice or better by then: enough
        var n = gi.shadowN + (gi.plannedShadow || 0) + (jrCount[st.key + '|' + g] || 0), need = Math.max(1, rule.shadowsFirst);
        if (n >= need) return;
        var pr = rule.priority + (own ? 0.5 : 0);
        if (!best || pr > best.pr) best = { group: g, n: n, need: need, pr: pr };
      });
      return best;
    };
    var oneSeat = {}, seatsOf = {}; M.roles.forEach(function (r) { if (r.active) seatsOf[r.group] = (seatsOf[r.group] || 0) + 1; }); Object.keys(seatsOf).forEach(function (g) { if (seatsOf[g] === 1) oneSeat[g] = 1; });  // 1282
    var jrOf = {};  // 1281 (2.43.0 bug-check): the position a pull was for, so Suggest shadows gives that one
    var jrBook = function (stu, sh, role, g) { jrCount[stu + '|' + g] = (jrCount[stu + '|' + g] || 0) + 1; jrPick[sh.key + '|' + role.key] = 1; jrShift[sh.key + '|' + g] = (jrShift[sh.key + '|' + g] || 0) + 1; jrOf[sh.key + '|' + role.key] = g; };
    // 2.43.0 bug-check: a seat someone on the schedule already watches (a Shadow Role) takes no pull
    order.forEach(function (sh) { var sl = state[sh.key].slots; Object.keys(sl).forEach(function (k) { var w = sl[k].shadow && M.roleByKey[sl[k].shadow]; if (w) jrShift[sh.key + '|' + w.group] = (jrShift[sh.key + '|' + w.group] || 0) + 1; }); });
    var lvlWord = function (gi) { return gi && gi.level ? gi.level : 'First time'; };
    // 2.42.0 bug-check: "or a mentor on the other lead seat" only where the shift has another lead seat (Awards, General have one)
    var otherLead = function (sh, role) { return sh.needed.some(function (k) { var r = M.roleByKey[k]; return r && r.lead && k !== role.key; }); };
    // 1236 (2.42.0 bug-check, 1262): the closest fits are students one rule away, best would-be score first (Unavailable in Skills last).
    var nearOut = function (list, above) {
      return list.filter(function (x) { return above === undefined || x.score > above; })
        .sort(function (a, b) { return (a.kind === 'closed' ? 1 : 0) - (b.kind === 'closed' ? 1 : 0) || b.score - a.score; })
        .slice(0, 3).map(function (x) { return { student: x.student, kind: x.kind, text: x.text }; });
    };
    var crewOn = function (sh) { var sl = state[sh.key].slots, out = []; Object.keys(sl).forEach(function (r) { if (sl[r] && out.indexOf(sl[r].student) < 0) out.push(sl[r].student); }); return out; };
    /** Fill one slot: the best student who passes every rule. → { pick } or { near } (left open). count: only how many could take it
     * (1238), or only whether `only` could. */
    // 2.53.0 (R-79): turns on a position's seats in this run, an assistant seat's position included (Camera 5 and Camera 5 Assistant)
    var groupTurns = function (stu, g) { return M.roles.filter(function (r9) { return skillGroupOf(M, r9.group) === g; }).reduce(function (t, r9) { return t + (roleCount[stu + '|' + r9.key] || 0); }, 0); };
    var trySlot = function (role, sh, count, only) {
      var slots = state[sh.key].slots, onShift = state[sh.key].onShift;
      var best = null, scored = [], near = [], far = 0, n = 0, who = {};
      var big = !!sh.bigGame;  // 1249: Intermediate or better on every seat, no learning seat (2.42.0 bug-check: with Follow skill levels off too)
      var gGroup = skillGroupOf(M, role.group), asst = gGroup !== role.group;  // 2.53.0 (R-79): an assistant seat goes by its main position's skill
      // 1232: the learning seat: another lead seat on this shift held by someone Intermediate or better (the mentor, on experience already worked)
      var mentor = null;
      if (role.lead && o.learningSeat && !big) M.roles.forEach(function (r) {
        var x = r.lead && r.key !== role.key && slots[r.key]; if (!x || mentor) return;
        var gm = skillInfo(SK, x.student, r.group); if (gm && levelRank(gm.level) >= 2) mentor = { student: x.student, role: r, level: gm.level };
      });
      M.students.forEach(function (st) {
        if (!st.active || onShift[st.key] || (only && st.key !== only)) return;
        // Rules worth relaxing are all checked, so "Why open?" and "Kept out" list only students one rule away (1236).
        var fails = [], fail = function (kind, text) { fails.push({ kind: kind, text: text }); };
        var av = availability(M, st.key, sh.key);
        if (av.code === 'N') return;
        if (av.code === 'R' && !o.includeNoResponse) fail('answer', av.source === 'stale' ? 'Answered before the time changed' : 'No answer yet');
        var mine = taken[st.key] || [];
        if (mine.some(function (x) { return x.key !== sh.key && overlaps(x, sh) && !backToBack(x, sh); })) return;  // 2.36.0 (1036): back to back at one venue is fine
        var sameDay = mine.filter(function (x) { return x.date === sh.date && x.key !== sh.key; });
        var ig = indAt(st.key, sh); if (ig) fail('indclash', 'Signed up to film ' + ig.label + ' (' + (ig.whole ? 'no time yet: the whole day' : fmtRange(ig.start, ig.end)) + ')');  // 2.49.1
        var dh = (dayHours[st.key] || {})[sh.date] || 0;
        var nh = newHours(st.key, sh);
        if (Math.round((dh + nh) * 100) / 100 > cap) fail('daycap', 'Would pass the ' + fmtHours(cap) + ' daily cap');  // 2.25.1 bug-check: 1.1 + 2.2 is exactly a 3.3 cap
        // 2.25.1 bug-check: the same rule as Needs a decision: either shift's "both" answer allows a double.
        if (sameDay.length && st.doubles === 'No' && !av.double && !sameDay.some(function (x) { return availability(M, st.key, x.key).double; })) fail('double', 'Already working ' + fmtTime(sameDay[0].start) + ' that day (Doubles OK: No)');
        if (st.cap && Math.round(((schedMonth[st.key][sh.month] || 0) + nh) * 100) / 100 > st.cap) fail('monthcap', 'Would pass their ' + fmtHours(st.cap) + ' monthly cap');
        // Skills: lead roles need Intermediate; year 1s stay on cameras until they have worked every camera;
        // a role that should be shadowed first waits until it has been. 1268: as they will be at this shift.
        var siA = skillInfo(SK, st.key, role.group), PI = big ? { gi: siA, uses: [] } : planInfo(st.key, gGroup, sh, siA);  // a Big game counts experience already worked (2.44.0, 1300: Intermediate or better only is gone)
        var senior = !!(SK.byStudent[st.key] && SK.byStudent[st.key].senior);
        /** The skill rules for a skill (si). op: the position counted as open. → { fails, tryLead, seat, rank, lvl, open } */
        var gate = function (si, op) {
          var lv = si ? si.level : skillLevel(M, st.key, gGroup), rk = levelRank(lv), opn = !!si && (si.unlocked || (!!si.seniorFrom && sh.date >= si.seniorFrom));
          if (op) opn = true;
          var out = [], tl = false, se = false, f = function (text, isOpen) { out.push({ kind: 'skill', text: text, open: !!isOpen }); };
          if (si && si.closed) out.push({ kind: 'closed', text: 'Marked Unavailable on ' + gGroup + ' (People › Skills)' });  // you marked the position Unavailable for them
          else if (asst && ((M.skillRows[st.key] || {})[role.group] || {}).access === 'Unavailable') out.push({ kind: 'closed', text: 'Marked Unavailable on ' + role.group + ' (before 2.53.0)' });  // 2.53.0 bug-check: an old Unavailable on the seat still closes it
          var rated = big && rk < (asst ? 1 : 2);  // 2.53.0 (R-79): a Big game's assistant seat takes someone who has worked its position
          if (rated) f(lvlWord(si) + ' on ' + gGroup + ': needs ' + (asst ? 'Novice' : 'Intermediate') + ' (Big game)');
          if (o.respectSkills && si) {
            // Low-stakes shifts are for trying things: a position that is open can be tried live without shadowing
            // first, and one lead role per shift can go to someone still learning it.
            if (role.lead && rk < 2) {
              var path = !state[sh.key].leadTry && si.interest !== 'Prefer not';
              var lowOk = sh.lowStakes && opn && path;
              var seatOk = !!mentor && opn && path;  // 1232: next to a mentor, on any game
              if (!lowOk && !seatOk) {
                if (!opn) f(role.group + ' isn’t open for them yet (People › Skills)', true);
                if (!rated && (!path || !(sh.lowStakes || mentor))) f(lvlWord(si) + ' on ' + role.group + ': needs Intermediate' + (o.learningSeat && !big && path && otherLead(sh, role) ? ', or a mentor on the other lead seat' : ''));
              } else { tl = true; se = seatOk && !lowOk; }
            } else if (rk < 2 && !opn) f(gGroup + ' isn’t open for them yet (People › Skills)', true);  // a position that isn't open yet waits, even with one shift of experience
            // 1283 (2.43.1): the learning seat waits for Shadows first too (a shadow planned earlier in the run counts). 1292 (2.44.0): so does a
            // low-stakes try-out on a lead seat; other positions can still be tried live on a low-stakes shift without a shadow (59).
            if (rk === 0 && !asst && si.rule.shadowsFirst > 0 && (!sh.lowStakes || si.rule.unlockedBy === 'Start' || role.lead)) f('Shadows ' + gGroup + ' first (' + si.shadowN + ' of ' + Math.max(1, si.rule.shadowsFirst) + ')');  // 2.53.0 (R-79): the assistant seat is where the shadow happens
          }
          return { fails: out, tryLead: tl, seat: se, rank: rk, lvl: lv, open: opn };
        };
        // 2.43.0 bug-check: planned progress only where experience already worked doesn't pass (so a learning seat or try-out stays one,
        // with its marker), and never for a second learner on this shift's lead seats.
        var GA = gate(siA, false), GP = GA.fails.length && PI.uses.length ? gate(PI.gi, false) : null;
        var usePlan = !!(GP && !GP.fails.length && !(role.lead && levelRank(siA ? siA.level : '') < 2 && state[sh.key].leadTry));
        var si = usePlan ? PI.gi : siA, G = usePlan ? GP : GA, openW = G.open;
        G.fails.forEach(function (x) { fails.push(x); });
        // 2.42.0 bug-check (1262): one rule away because the position isn't open: scored as if it were (try-out, learning seat)
        if (fails.length === 1 && fails[0].open) { var G2 = gate(si, true); if (!G2.fails.length) { G = G2; openW = true; } }
        // a lead going to someone not Intermediate yet on experience worked (counting on planned progress too) is this shift's learner
        var tryLead = G.tryLead || (usePlan && role.lead && levelRank(siA ? siA.level : '') < 2), seat = G.seat, lvl = G.lvl, rank = G.rank;
        if (fails.length > 1) { far++; return; }  // two or more rules away
        // 1268: passes only because of planned progress? Then the pick counts on it.
        var plan = null;
        if (!fails.length && usePlan) plan = { group: gGroup, uses: PI.uses, to: levelRank(si.level) > levelRank(siA ? siA.level : '') ? si.level : '' };
        var fb = o.spreadDoubles && sameDay.length && !(av.double || sameDay.some(function (x) { var a2 = availability(M, st.key, x.key); return a2.double && x.event === sh.event; }));
        if (count) { if (!fails.length && !fb) { n++; who[st.key] = 1; } return; }  // 1238: how many could take it
        var score = 0, why = [], fallback = false, rotNew = false, parts = {};
        var add = function (id, pts) { if (!pts) return; score += pts; parts[id] = (parts[id] || 0) + pts; };  // 2.45.0 (R-62, 1317): points by slider
        if (av.code === 'R') { score -= 200; why.push('No response yet'); }   // confirmed people first
        if (o.balance && byYear) {
          // The whole school year: someone who worked a lot in September is not first in line in October.
          // The year gap is capped (10 h) so it never outweighs skills and try-outs; the month part (2 points per hour) is not capped
          // (R-63 review, 2.43.1: this comment said both were), so one run doesn't hand every shift of a month to the one person furthest behind.
          var yh = hours[st.key], ytarget = avgOf(''), mh2 = monthHours[st.key][sh.month] || 0;
          add('evenHours', -(Math.max(-10, Math.min(10, yh - ytarget)) * 1.5 + (mh2 - avgOf(sh.month)) * 2) * W.evenHours);
          why.push(fmtHours(yh) + ' this school year' + (yh < ytarget - 0.05 ? ', below average' : yh > ytarget + 0.05 ? ', above average' : ''));
        } else if (o.balance) {
          var mh = monthHours[st.key][sh.month] || 0, mtarget = target || avgOf(sh.month);
          add('evenHours', -(mh - mtarget) * 4 * W.evenHours);
          why.push(fmtHours(mh) + ' this month' + (mh < mtarget ? (target ? ', below target' : ', below average') : mh > mtarget ? (target ? ', above target' : ', above average') : ''));
        }
        if (o.targetSteer && target) {  // 1230: under the target a pull, past it (with this shift) a push that grows with each hour
          var mh3 = monthHours[st.key][sh.month] || 0, after = round2(mh3 + nh);
          if (mh3 < target) add('target', Math.min(target - mh3, 12) * 3 * W.target);
          if (after > target) add('target', -(after - target) * 8 * W.target);
          why.push(after > target ? 'Would end ' + fmtHours(after - target) + ' past the ' + fmtHours(target) + ' monthly target' : fmtHours(target - mh3) + ' under the ' + fmtHours(target) + ' monthly target');
        }
        if (o.spreadDoubles && sameDay.length) {
          if (!fb) { score -= 20; why.push('Asked to work both shifts that day'); }
          else { score -= 1000; fallback = true; why.push('Already working ' + fmtTime(sameDay[0].start) + ' that day (no one else was free)'); }  // only when nobody else fits
        }
        var rc = roleCount[st.key + '|' + role.key] || 0;
        // 1282: a level you set in People › Skills (not what experience says) counts as turns on a one-seat position (Director, Replay, …;
        // not Camera 1–4, which share one level): Novice 1, Intermediate 2, Advanced 3, or this school year's turns if more. And "New to"
        // only with no turns this year or before and no level. Before 2.43.0: this year's turns only (2.44.0: no switch, 1300).
        var lvA = siA ? siA.level : '', mineL = !!(siA && lvA && siA.computed !== lvA);  // the level you set, not what experience says
        var effN = mineL && levelRank(lvA) > levelRank(siA.computed) && oneSeat[role.group] ? Math.max(rc, levelRank(lvA)) : rc;  // 2.43.0 bug-check: a level pinned below experience isn't extra turns
        var lvSrc = mineL ? ' (People › Skills)' : '';
        var TR = tsAt(role, sh), shareX = TR && TR.share ? TS.strength / 100 : null;  // Q-003: Stronger sharing counts each turn by its own strength
        if (role.lead && o.experienceLeads) {
          add('leadExp', ((st.year || 0) * 6 + (lvl === 'Advanced' ? 15 : lvl === 'Intermediate' ? 5 : 0)) * W.leadExp); add('leadShare', -effN * 4 * (shareX === null ? W.leadShare : shareX));  // 1298 (2.44.0): turns already worked count against (before: +3 each, up to 6), so the seats are shared
          why.push('Program year ' + (st.year || '?') + (rc ? ', ' + role.short + ' ×' + rc : effN ? ', ' + lvA + ' on ' + role.group + lvSrc : ''));
        } else if (o.rotateRoles) {
          // 2.44.1 (your report, Nov 1): Camera Assistant 1 and 2 (any position group with several seats but the camera rotation) count as one
          // position, so CA1 then CA2 is a repeat, not "new"
          var grpN = role.group === M.cameraGroup ? 0 : M.roles.filter(function (r9) { return r9.group === role.group; }).reduce(function (t, r9) { return t + (roleCount[st.key + '|' + r9.key] || 0); }, 0);
          if (grpN > effN) { effN = grpN; rc = Math.max(rc, grpN); }
          add('variety', -effN * 5 * W.variety);
          var everN = SK.byStudent[st.key] ? ((SK.byStudent[st.key].exp.roles[role.key] || {}).n || 0) + ((SK.byStudent[st.key].history.roles[role.key] || {}).n || 0) : 0;
          if (asst && gGroup !== M.cameraGroup && SK.byStudent[st.key]) { everN += siA ? siA.shifts || 0 : 0; rc = Math.max(rc, groupTurns(st.key, gGroup)); }  // 2.53.0 (R-79): a Camera 5 turn is the Camera 5 Assistant rotation turn
          if (st.year === 1 && M.rotation.indexOf(role.key) >= 0  /* 2.27.1 bug-check: a blank First Season Year is unknown, not year 1 */ && !everN && !rc) { add('variety', 10 * W.variety); rotNew = true; why.push('Has not worked ' + role.short + ' yet (camera rotation)'); }
          else if (rc === 0 && lvA) why.push(lvA + ' on ' + gGroup + lvSrc + ', no ' + role.name + ' turns this year');
          else if (rc === 0 && everN) why.push('Worked ' + role.short + ' in an earlier year, none this year');
          else if (rc === 0) why.push('New to ' + role.name);
          else why.push(asst && gGroup !== M.cameraGroup ? gGroup + ' ×' + rc + ' already (either seat)' : role.short + ' ×' + rc + ' already');  // 2.53.0 bug-check: the count is both seats
        }
        // Q-003: Stronger sharing on a role that isn't a lead seat (or with both lead sliders at 0) counts its turns the same way
        if (shareX !== null && !(role.lead && o.experienceLeads)) add('leadShare', -effN * 4 * shareX);
        // bug-check: on a position with several seats (Camera Assistant 1 and 2) the count is both seats' turns, so the line names the position
        var shareNm = !role.lead && role.group !== M.cameraGroup && M.roles.filter(function (r9) { return r9.group === role.group; }).length > 1 ? role.group + ' (either seat)' : role.name;
        if (shareX !== null && effN) why.push((effN > rc ? role.name + ' counted as ×' + effN + ' (' + lvA + lvSrc + ')' : shareNm + ' ×' + effN + ' this year') + ': −' + Math.round(effN * 4 * shareX) + ' (turn sharing)');
        var held = [];  // Q-003: the turn-sharing rules this student would break here ({ text, pick }: as Next in line, as the pick)
        if (TR && TR.cap) { var mt = mTurns[st.key + '|' + role.key + '|' + sh.month] || 0; if (mt >= TS.cap) held.push({ text: role.name + ' ×' + mt + ' in ' + monthWord(sh) + ' already (the cap is ' + TS.cap + ')', pick: role.name + ' ×' + (mt + 1) + ' in ' + monthWord(sh) + ', past the cap of ' + TS.cap + ' (nobody else was free)' }); }
        if (TR && TR.b2b) nbOf(sh, role.key).forEach(function (x) { if (holderOf(x.sh.key, role.key) !== st.key) return; var t = role.name + ' the shift ' + x.when + ' (' + fmtDate(x.sh.date) + ')'; held.push({ text: t, pick: t + ', back to back (nobody else was free)' }); });
        if (o.respectSkills && lvl && !asst) { score += rank * 3; if (lvl !== 'Intermediate') why.push(lvl + ' level'); }  // 2.53.0 (R-79): no pull toward the more experienced on an assistant seat
        // 1296 (2.44.0): Novice from shadowing alone, no live turn yet, on a position past the cameras: a pull toward that first live turn
        if (o.respectSkills && siA && levelRank(siA.level) === 1 && !(siA.live > 0) && role.group !== M.cameraGroup && !/assistant/i.test(role.group)) { add('learning', 15 * W.learning); if (W.learning) why.push('First live turn on ' + role.group + ' after shadowing it'); }
        if (seat) {  // 1232: a learner is preferred for the learning seat
          add('learning', 30 * W.learning);
          why.push('Learning seat: ' + (rank ? lvl + ' on ' : 'first live shift on ') + role.group + ', next to ' + ((M.studentByKey[mentor.student] || {}).name || mentor.student) + ' (' + mentor.level + ' ' + mentor.role.group + ')');
        }
        var tryout = o.respectSkills && si && openW && rank < 2 && sh.lowStakes && !big && si.interest !== 'Prefer not' && !(asst && gGroup !== M.cameraGroup);  // 2.53.0 bug-check: Camera 5 Assistant is where you learn Camera 5, never a try-out
        if (tryout) {
          // Spread the chances: once someone has a try-out in a position in this run, others get the next one.
          var again = tried[st.key + '|' + role.group] || 0, first = !si.live && !again;
          // Seniors in year 1 get the strongest pull: they have one year to try everything.
          add('learning', (8 + (first ? 6 : 0) + (senior && again ? 2 : 0) - again * 4) * W.learning); if (senior && !again) add('seniors', 24 * W.seniors);
          why.push(senior ? 'Senior in year 1: a low-stakes chance to try ' + role.group : 'Low-stakes shift: a chance to ' + (first ? 'try ' : 'practice ') + role.group);
        }
        // 2.53.0 (R-79, his Nov 4 note): the assistant seat of a position past the cameras (Camera 5 Assistant) is for someone new to that position;
        // a student with turns on it (or a level) is never pulled there to shadow something else, and is pushed back so a newcomer gets it.
        var vet = asst && gGroup !== M.cameraGroup && !!siA && ((siA.shifts || 0) > 0 || levelRank(siA.level) > 0 || groupTurns(st.key, gGroup) > 0);
        if (vet && o.respectSkills) { add('shadows', -20 * W.shadows); if (W.shadows) why.push('Has worked ' + gGroup + ': its assistant seat is for someone new to it'); }
        var jg = vet ? null : juniorShadow(st, sh, role);  // 1281
        if (jg) { add('shadows', 20 * W.shadows); if (W.shadows) why.push((st.grade === 11 ? 'Junior' : senior ? 'Senior in year 1' : 'Needs shadow time') + ': an assistant slot to shadow ' + jg.group + ' (' + jg.n + ' of ' + jg.need + ' shadow shift' + (jg.need === 1 ? '' : 's') + ' so far)'); }
        // A slot that counts as shadowing a position (Camera 5 Assistant) goes to someone who still needs that shadow time. 2.53.0 (R-79, his Nov 4
        // note): only someone who has never worked or shadowed it (by then); a student with turns on it is never pulled back to the assistant seat.
        if (o.respectSkills) M.rulesList.forEach(function (rule) {
          if (rule.shadowFrom.indexOf(role.key) < 0 || (jg && jg.group === rule.group)) return;
          var gi2 = skillInfo(SK, st.key, rule.group), gp2 = gi2 ? planInfo(st.key, rule.group, sh, gi2).gi : null;
          if (gp2 && gp2.unlocked && levelRank(gp2.level) === 0 && !(gp2.live > 0) && gp2.shadowN < Math.max(1, rule.shadowsFirst) && gp2.interest !== 'Prefer not') { add('shadows', 6 * W.shadows); if (W.shadows) why.push(asst ? 'Has not worked ' + rule.group + ' yet: the assistant seat is where they learn it' : 'Counts as shadowing ' + rule.group); }
        });
        // 1297 (2.44.0): depth later. Intermediate or better here while another open position is still below Novice for them: each earlier
        // turn in this position group this school year costs 4 (up to 4 turns).
        if (o.rotateRoles && siA && levelRank(siA.level) >= 2 && SK.byStudent[st.key] && !/assistant/i.test(role.group)) {  // never on an assistant slot: that's where shadowing happens (1305)
          var SG = SK.byStudent[st.key].groups, waitG = Object.keys(SG).filter(function (g) { var x = SG[g]; return g !== role.group && x.unlocked && !x.closed && levelRank(x.level) === 0 && x.rule.priority > 0 && x.interest !== SELF_INTEREST[2]; });
          if (waitG.length) {
            var gTurns = M.roles.filter(function (r9) { return r9.group === role.group; }).reduce(function (t, r9) { return t + (roleCount[st.key + '|' + r9.key] || 0); }, 0);
            if (gTurns) { add('variety', -Math.min(gTurns, 4) * 4 * W.variety); why.push('Already ' + siA.level + ' on ' + role.group + '; ' + waitG[0] + ' is waiting for them'); }
          }
        }
        if (si && si.interest === 'Want more of this') { add('interest', 4 * W.interest); if (W.interest) why.push('Wants more ' + gGroup); }
        else if (si && si.interest === 'Prefer not') { add('interest', -8 * W.interest); if (W.interest) why.push('Prefers not to work ' + gGroup); }
        if (si && !asst) score += si.score / 25;
        if (o.reliability) {
          var rel = reliability(M, st.key);
          if (rel.absent) { add('noShows', -rel.absent * 8 * W.noShows); why.push(rel.absent + ' no-show' + (rel.absent > 1 ? 's' : '')); }
        }
        if (PR && PR.team.rate !== null) {  // 1235: a low picked rate pulls (a high one pushes), up to 12 points
          var pr = PR.by[st.key];
          if (pr && pr.yes >= PR.min) {
            var gap = Math.max(-0.3, Math.min(0.3, PR.team.rate - pr.rate)), pull = gap * 40;
            add('evenHours', pull * W.evenHours);
            if (Math.abs(pull) >= 2) why.push('Picked for ' + pr.got + ' of the ' + pr.yes + ' shifts they said yes to (team ' + Math.round(PR.team.rate * 100) + '%)');
          }
        }
        // 1239's crew mix pull is gone (2.44.0, 1300: no measurable mixing over a year); the even-out pass still mixes crews.
        if (plan) why.push(planText(st.key, role.group, plan.uses, plan.to));
        // Tie-break: 1233 a number that changes with each shift and position; before 2.42.0 the last digit of the key.
        var base = score;  // 2.42.0 bug-check: before the tie number, so Next in line knows an exact tie
        score += o.fairTies ? tieNum(st.key + '|' + sh.key + '|' + role.key) * 0.06 : (st.key.charCodeAt(st.key.length - 1) % 7) / 100;
        if (fails.length) {  // one rule away: its would-be score (no answer yet scored as if they had said yes)
          near.push({ student: st.key, kind: fails[0].kind, text: fails[0].text, score: score + (fails[0].kind === 'answer' ? 200 : 0) });
          return;
        }
        var cand = { student: st.key, score: score, base: base, why: why, tryLead: tryLead, tryout: !!tryout, seat: seat, fallback: fallback, plan: plan, jr: jg ? jg.group : '', rot: rotNew, parts: parts, held: held, tsN: rc, tsQ: rank >= 2 };
        scored.push(cand);
        if (!best || score > best.score) best = cand;
      });
      if (count) return { n: n, who: who };
      if (!best) return { near: nearOut(near), far: far };
      // Q-003: Take turns (among this slot's candidates Intermediate or better, fewest turns first), then each broken rule holds a student back
      // behind everyone who keeps the rules (1000, as Spread out doubles does; Take turns 500, so it gives way before the cap or back to back),
      // so a rule only gives way when nobody else who can run it is free.
      var TRs = tsAt(role, sh);
      if (TRs && TRs.turns) {
        var qd = scored.filter(function (c) { return c.tsQ; }), fewest = Math.min.apply(null, qd.map(function (c) { return c.tsN; }).concat([Infinity]));
        qd.forEach(function (c) {
          if (c.tsN <= fewest) return; var nl = qd.filter(function (d) { return d.tsN < c.tsN; }).length;
          var t = 'Waiting for a turn: ' + nl + ' other' + (nl === 1 ? '' : 's') + ' who can run ' + role.name + ' ha' + (nl === 1 ? 's' : 've') + ' had fewer turns';
          c.held.push({ text: t, pick: 'Took a turn ahead of ' + nl + ' with fewer turns (each was held back more)', w: 500 });
        });
      }
      if (scored.some(function (c) { return c.held.length; })) {
        best = null; scored.forEach(function (c) { c.pen = c.held.reduce(function (t9, h) { return t9 + (h.w || 1000); }, 0); c.score -= c.pen; if (!best || c.score > best.score) best = c; });
        scored.forEach(function (c) { if (c.held.length) c.why = c.held.map(function (h) { return c === best ? h.pick : h.text; }).concat(c.why); });
      }
      if (TS && tsOn(role) && TS.big && sh.bigGame) best.why = best.why.concat(['Big game: turn sharing skipped']);
      // 1236: who came next (2.42.0 bug-check: not someone used only if nobody else is free), and who a rule kept out who would have won
      scored.sort(function (a, b) { return b.score - a.score; });
      var p = { shift: sh.key, role: role.key, student: best.student, score: round2(best.score), why: best.why,
        next: scored.filter(function (c) { return c !== best && (best.fallback || !c.fallback); }).slice(0, 3).map(function (c) { var nx = { student: c.student, behind: round2(best.score - c.score), why: c.why[0] || '' }; if ((c.pen || 0) > (best.pen || 0)) nx.held = true; else if (Math.abs(best.base - c.base) < 1e-9) nx.tied = true; return nx; }),
        kept: nearOut(near, best.score) };
      if (best.seat) { p.seat = true; p.mentor = mentor.student; }
      p.parts = {}; Object.keys(best.parts).forEach(function (k) { p.parts[k] = round2(best.parts[k]); });  // 1317
      if (best.rot) p.rot = true;  // 1293: a year 1's first turn on a rotation camera (the even-out pass keeps it)  // 2.42.0 bug-check: the page drops the seat if the mentor goes
      if (best.plan) p.plan = { group: best.plan.group, uses: best.plan.uses, note: planText(best.student, best.plan.group, best.plan.uses, best.plan.to) + ' [' + best.plan.uses.join(',') + ']' };
      place(p, role, sh, best.tryLead, best.tryout);
      if (best.jr) jrBook(best.student, sh, role, best.jr);
      return { pick: p };
    };
    var place = function (p, role, sh, tryLead, tryout) {
      var slots = state[sh.key].slots, onShift = state[sh.key].onShift;
      crewOn(sh).forEach(function (k) { if (k !== p.student) { var pk = pairKey(p.student, k); mix[pk] = (mix[pk] || 0) + 1; } });
      picks.push(p); slots[role.key] = p; onShift[p.student] = 1;
      if (tryLead) state[sh.key].leadTry = true;
      if (tryout) { p.tryout = true; tried[p.student + '|' + role.group] = (tried[p.student + '|' + role.group] || 0) + 1; }
      book(p.student, sh, role.key);
      planRole(p.student, sh, role.key, p.shadow || '');
    };
    // 1268 (second pass): the first pass's earlier picks that a later slot counts on go in first, their shadows kept.
    var baseKeys = {};
    if (keep) keep.picks.forEach(function (p0) {
      var sh = M.shiftByKey[p0.shift], role = M.roleByKey[p0.role]; if (!sh || !role || !state[sh.key] || state[sh.key].slots[role.key] || state[sh.key].onShift[p0.student]) return;
      var p = JSON.parse(JSON.stringify(p0)), gi = role.lead ? skillInfo(SK, p.student, role.group) : null;
      place(p, role, sh, !!(gi && levelRank(gi.level) < 2), !!p0.tryout);
      baseKeys[p.student + '|' + p.shift] = 1;
      p.why.forEach(function (w) { var jm = / an assistant slot to shadow (.+?) \(\d/.exec(w); if (jm) jrBook(p.student, sh, role, jm[1]); });  // 1281: the first pass's pull, as it was
    });
    // 1238: hardest slot first: the lead seats (Director and, from 2.43.0, Replay) still go first (Fill Order), so the learning seat can see its mentor;
    // then each next slot is the one the fewest students can take. Before 2.43.0 (and with the switch off): role by role.
    var todo = [];
    M.fillOrder.forEach(function (role) { order.forEach(function (sh) { if (sh.needed.indexOf(role.key) >= 0 && !state[sh.key].slots[role.key]) todo.push({ role: role, sh: sh }); }); });
    // 1291 (2.44.0): the learning seat can be Director too. On a game with two open lead seats, the seat filled second is the one that can be
    // the learning seat (it sees its mentor). The first lead seat in Fill Order (Director) goes second when someone could learn it there and
    // nobody could learn the other one, or on every other such game when both have a learner.
    var leadSwap = {}, swapTurn = 0;
    var learnerFor = function (sh, role) {
      return M.students.some(function (st) {
        if (!st.active || state[sh.key].onShift[st.key]) return false;
        var av = availability(M, st.key, sh.key); if (av.code !== 'A' && !(av.code === 'R' && o.includeNoResponse)) return false;
        var gi = skillInfo(SK, st.key, role.group); if (!gi || gi.closed || gi.interest === SELF_INTEREST[2]) return false;
        if (!(gi.unlocked || (!!gi.seniorFrom && sh.date >= gi.seniorFrom))) return false;
        var lv = levelRank(planInfo(st.key, role.group, sh, gi).gi.level);
        return lv === 1;  // Novice (Shadows first met, planned shadows counted) and not Intermediate yet
      });
    };
    var runnerFor = function (sh, role) {
      return M.students.some(function (st) {
        if (!st.active || state[sh.key].onShift[st.key]) return false;
        var av = availability(M, st.key, sh.key); if (av.code !== 'A' && !(av.code === 'R' && o.includeNoResponse)) return false;
        var gi = skillInfo(SK, st.key, role.group); return !!gi && !gi.closed && gi.interest !== SELF_INTEREST[2] && levelRank(gi.level) >= 2;
      });
    };
    if (o.learningSeat) order.forEach(function (sh) {
      if (sh.bigGame) return;
      var leads = M.fillOrder.filter(function (r) { return r.lead && sh.needed.indexOf(r.key) >= 0 && !state[sh.key].slots[r.key]; });
      if (leads.length < 2) return;
      var a = learnerFor(sh, leads[0]), b = learnerFor(sh, leads[1]);
      // 2.44.0 bug-check: only when the seat that would go first has someone free who can run it (Intermediate or better), so no lead seat is left open
      if (a && runnerFor(sh, leads[1]) && (!b || (swapTurn++) % 2 === 1)) leadSwap[sh.key] = true;
    });
    var leadKey = function (x) { var f = x.role.fill || 0; return leadSwap[x.sh.key] ? -f : f; };
    if (!o.hardestFirst) {  // role by role: on a swapped shift its lead seats change places in the list
      Object.keys(leadSwap).forEach(function (k) {
        var idx = []; todo.forEach(function (x, i) { if (x.sh.key === k && x.role.lead) idx.push(i); });
        var items = idx.map(function (i) { return todo[i]; }).reverse(); idx.forEach(function (i, j) { todo[i] = items[j]; });
      });
    }
    var doSlot = function (x, few) {
      if (state[x.sh.key].slots[x.role.key]) return null;
      var r = trySlot(x.role, x.sh); if (!r.pick) { short.push({ shift: x.sh.key, role: x.role.key, near: r.near, far: r.far }); return null; }
      if (few !== undefined && !x.role.lead && few <= 2) r.pick.why.push(few <= 1 ? 'Filled first: the only student who could take this slot' : 'Filled early: one of only 2 students who could take this slot');
      return r.pick;
    };
    if (!o.hardestFirst) todo.forEach(function (x) { doSlot(x); });
    else {
      var cache = {}, ck = function (x) { return x.sh.key + '|' + x.role.key; }, fresh = function (x) { cache[ck(x)] = trySlot(x.role, x.sh, true); };
      todo.forEach(fresh);
      while (todo.length) {
        var leads = todo.some(function (x) { return x.role.lead; }), bi = -1, bn = Infinity;
        todo.forEach(function (x, i) { if (leads && !x.role.lead) return; var c = cache[ck(x)].n + (x.role.lead ? leadKey(x) * 1000 : 0); if (c < bn) { bn = c; bi = i; } });
        var x = todo.splice(bi, 1)[0], pk0 = doSlot(x, cache[ck(x)].n);
        if (!pk0) continue;
        // Counts change: on this shift (the placed student is on it; a lead recounts the other lead seat); for the placed student, on a shift the same day or overlapping (or the same
        // month, with a monthly cap); and (planned progress) on later slots of the positions they gain.
        var stu = pk0.student, mcap = !!(M.studentByKey[stu] || {}).cap, gain = {}; gain[x.role.group] = 1; M.rulesList.forEach(function (rule) { if (rule.shadowFrom.indexOf(x.role.key) >= 0) gain[rule.group] = 1; });
        var one = function (y) { var c = cache[ck(y)], ok = !!trySlot(y.role, y.sh, true, stu).who[stu]; if (ok && !c.who[stu]) { c.who[stu] = 1; c.n++; } else if (!ok && c.who[stu]) { delete c.who[stu]; c.n--; } };
        todo.forEach(function (y) {
          if (y.sh.key === x.sh.key) { if (x.role.lead && y.role.lead) fresh(y); else { var c0 = cache[ck(y)]; if (c0.who[stu]) { delete c0.who[stu]; c0.n--; } } return; }  // a lead placed can change the other lead seat (learner, mentor)
          if (cache[ck(y)].who[stu]) { if (y.sh.date === x.sh.date || overlaps(y.sh, x.sh) || (mcap && y.sh.month === x.sh.month)) one(y); }
          else if (o.plannedProgress && gain[y.role.group] && y.sh.start > x.sh.start) one(y);
        });
      }
    }
    // 2.42.0 bug-check (1232): Director is filled before the other lead seat, so a Director slot left open had no mentor yet. Once the other
    // lead seat has someone Intermediate or better, the open lead seat is tried again (the learning seat).
    if (o.learningSeat) short = short.filter(function (x) {
      var role = M.roleByKey[x.role], sh = M.shiftByKey[x.shift]; if (!role || !role.lead || sh.bigGame || state[sh.key].slots[role.key]) return true;
      var r = trySlot(role, sh); if (r.pick) return false;
      x.near = r.near; x.far = r.far; return true;
    });
    // 1240: the even-out pass
    if (o.evenOut) evenOut();
    if (o.rotateRoles) rotTrade();
    /** 1294 (2.44.0): on one shift, two suggestions trade camera positions when that gives a year 1 a rotation camera they haven't worked,
     * both allowed on both (skills open, not Unavailable or Prefer not, Shadows first met, Intermediate on a Big game). */
    function rotTrade() {
      var rot = M.rotation, isRot = function (k) { return rot.indexOf(k) >= 0; };
      var everOn = function (stu, k) { var S = SK.byStudent[stu]; return S ? ((S.exp.roles[k] || {}).n || 0) + ((S.history.roles[k] || {}).n || 0) : 0; };
      var fresh = function (stu, k, cur) { var st = M.studentByKey[stu]; if (!st || st.year !== 1 || !isRot(k)) return 0; return everOn(stu, k) + (roleCount[stu + '|' + k] || 0) - (cur === k ? 1 : 0) === 0 ? 1 : 0; };
      var canTake = function (stu, k, sh) {
        var r = M.roleByKey[k], gi = r && skillInfo(SK, stu, r.group); if (!gi || gi.closed || gi.interest === SELF_INTEREST[2]) return false;
        var rk = levelRank(gi.level); if (sh.bigGame && rk < 2) return false;
        if (rk < 2 && !(gi.unlocked || (!!gi.seniorFrom && sh.date >= gi.seniorFrom))) return false;
        return !(rk === 0 && gi.rule.shadowsFirst > 0);
      };
      var TRADE = 'Traded camera positions on this shift so a year 1 works a camera they haven’t yet';
      // 2.44.0 bug-check: never a pick another pick counts on (planned progress, a kept first-pass pick, a seat's mentor), a slot that counts as
      // shadowing (Camera 5 Assistant), or one the even-out pass moved, as the even-out pass itself leaves them
      var basis = Object.assign({}, baseKeys); picks.forEach(function (p) { if (p.plan) p.plan.uses.forEach(function (sk) { basis[p.student + '|' + sk] = 1; }); if (p.seat && p.mentor) basis[p.mentor + '|' + p.shift] = 1; });
      var shadowSlot = {}; M.rulesList.forEach(function (rule) { rule.shadowFrom.forEach(function (k) { shadowSlot[k] = 1; }); });
      order.forEach(function (sh) {
        var mine = picks.filter(function (p) { return p.shift === sh.key && isRot(p.role) && !p.plan && !p.seat && !p.tryout && !p.moved && !p.shadow && !shadowSlot[p.role] && !basis[p.student + '|' + p.shift] && !jrPick[p.shift + '|' + p.role]; });
        for (var i = 0; i < mine.length; i++) for (var j = i + 1; j < mine.length; j++) {
          var a = mine[i], b = mine[j]; if (a.role === b.role) continue;
          var gain = fresh(a.student, b.role, a.role) + fresh(b.student, a.role, b.role) - fresh(a.student, a.role, a.role) - fresh(b.student, b.role, b.role);
          if (gain <= 0 || !canTake(a.student, b.role, sh) || !canTake(b.student, a.role, sh)) continue;
          var ra = a.role, rb = b.role;
          roleCount[a.student + '|' + ra]--; roleCount[b.student + '|' + rb]--;
          roleCount[a.student + '|' + rb] = (roleCount[a.student + '|' + rb] || 0) + 1; roleCount[b.student + '|' + ra] = (roleCount[b.student + '|' + ra] || 0) + 1;
          mtAdd(a.student, sh, ra, -1); mtAdd(b.student, sh, rb, -1); mtAdd(a.student, sh, rb, 1); mtAdd(b.student, sh, ra, 1);
          a.role = rb; b.role = ra; state[sh.key].slots[rb] = a; state[sh.key].slots[ra] = b;
          [a, b].forEach(function (p) {
            p.why = [TRADE].concat(p.why.filter(function (w) { return !/camera rotation\)$|^New to |×\d+ already$|turns this year$|none this year$/.test(w); }));
            p.next = []; p.kept = []; p.traded = true; p.score = null; if (fresh(p.student, p.role, p.role)) p.rot = true; else delete p.rot;
          });
        }
      });
    }
    var moved = picks.filter(function (p) { return p.moved; }).length;
    function evenOut() {
      var act = M.students.filter(function (s) { return s.active; }), N = act.length; if (N < 2 || picks.length < 1) return 0;
      var isAct = {}; act.forEach(function (s) { isAct[s.key] = 1; });
      // Never moved: a pick a later pick counts on (1268), a learning seat's mentor, the seat itself, a try-out, a Camera 5 Assistant slot,
      // a year 1's first turn on a rotation camera (1293, 2.44.0).
      var basis = Object.assign({}, baseKeys); picks.forEach(function (p) { if (p.plan) p.plan.uses.forEach(function (sk) { basis[p.student + '|' + sk] = 1; }); if (p.seat && p.mentor) basis[p.mentor + '|' + p.shift] = 1; });
      var shadowSlot = {}; M.rulesList.forEach(function (rule) { rule.shadowFrom.forEach(function (k) { shadowSlot[k] = 1; }); });
      var rankA = function (stu, role) { var gi = skillInfo(SK, stu, role.group); return levelRank(gi ? gi.level : skillLevel(M, stu, role.group)); };
      var movable = function (p) { var role = M.roleByKey[p.role]; return role && !p.seat && !p.rot && !p.tryout && !p.plan && !basis[p.student + '|' + p.shift] && !shadowSlot[p.role] && !jrPick[p.shift + '|' + p.role] && !(role.lead && rankA(p.student, role) < 2); };
      /** Could stu take pick p's slot, leaving the shift `leave` (a swap)? Every rule Auto-fill keeps, with skills already worked. */
      var fits = function (stu, p, leave, need) {
        var st = M.studentByKey[stu], sh = M.shiftByKey[p.shift], role = M.roleByKey[p.role]; if (!st || !st.active || !isAct[stu]) return false;
        if (state[sh.key].onShift[stu]) return false;
        var av = availability(M, stu, sh.key); if (av.code !== 'A') return false;  // Available only
        var mine = (taken[stu] || []).filter(function (x) { return !leave || x.key !== leave; });
        if (mine.some(function (x) { return x.key !== sh.key && overlaps(x, sh) && !backToBack(x, sh); })) return false;
        if (indAt(stu, sh)) return false;  // 2.49.1: never onto a game they film
        var day = mine.filter(function (x) { return x.date === sh.date && x.key !== sh.key; });
        if (day.length) {
          if (!(av.double || day.some(function (x) { return availability(M, stu, x.key).double; }))) return false;  // a double only where they asked for both
          if (round2(day.concat([sh]).reduce(function (t, x) { return t + x.hours; }, 0) - b2bShared(day.concat([sh]))) > cap) return false;
        } else if (sh.hours > cap) return false;
        if (leave && !leaveOk(stu, leave, sh)) return false;
        // 2.43.0 bug-check: the month as it would be, back-to-back time counted once (the cap stays on the schedule)
        if (st.cap && round2((schedMonth[stu][sh.month] || 0) + monthOf(mine.concat([sh]), sh.month) - monthOf(taken[stu] || [], sh.month)) > st.cap) return false;
        var gi = skillInfo(SK, stu, role.group), rk = rankA(stu, role);
        if (gi && gi.closed) return false;
        if (sh.bigGame && rk < 2) return false;
        if (rk < need) return false;  // 1240: nobody's skill fit drops
        if (o.respectSkills && gi) {
          if (role.lead && rk < 2) return false;
          if (rk < 2 && !(gi.unlocked || (!!gi.seniorFrom && sh.date >= gi.seniorFrom))) return false;
          if (rk === 0 && gi.rule.shadowsFirst > 0 && (!sh.lowStakes || gi.rule.unlockedBy === 'Start' || role.lead)) return false;  // 1292
          if (gi.interest === 'Prefer not') return false;
        }
        return turnsOk(stu, p, leave);
      };
      /** Q-003 (his mark 8, always on): the pass never undoes the sharing. A lead seat (or a role with turn sharing ticked) is never handed to
       * someone with as many turns on it as the student giving it up; with the role's rules on, never past the monthly cap or back to back. */
      var turnsOk = function (stu, p, leave) {
        var role = M.roleByKey[p.role], sh = M.shiftByKey[p.shift], TR = tsAt(role, sh);
        if (!leave && (role.lead || TR) && (roleCount[stu + '|' + role.key] || 0) >= (roleCount[p.student + '|' + role.key] || 0)) return false;
        if (!TR) return true;
        var lv = leave ? M.shiftByKey[leave] : null;
        if (TR.cap && (mTurns[stu + '|' + role.key + '|' + sh.month] || 0) + 1 - (lv && lv.month === sh.month ? 1 : 0) > TS.cap) return false;
        if (TR.b2b && nbOf(sh, role.key).some(function (x) { return x.sh.key !== leave && holderOf(x.sh.key, role.key) === stu; })) return false;
        return true;
      };
      // 2.43.0 bug-check: hours of a month's shifts, back-to-back time once; and a student's day after leaving one shift (and joining
      // another): Doubles OK No still means a double only where they asked for both.
      var monthOf = function (list, month) { var L = list.filter(function (x) { return x.month === month; }); return round2(L.reduce(function (t, x) { return t + x.hours; }, 0) - b2bShared(L)); };
      var leaveOk = function (stu, leaveKey, join) {
        var st = M.studentByKey[stu], lv = M.shiftByKey[leaveKey]; if (!st || st.doubles !== 'No' || !lv) return true;
        var day = (taken[stu] || []).filter(function (x) { return x.key !== leaveKey && x.date === lv.date; });
        if (join && join.date === lv.date && day.indexOf(join) < 0) day.push(join);
        return day.length < 2 || day.some(function (x) { return availability(M, stu, x.key).double; });
      };
      var W_MIX = 0.4;  // 1240: hours evened first; a more mixed crew weighs 0.4 per unit of shared crews squared (the proposal's tested weight)
      var mixDelta = function (sh, out, inn) {  // shared crews squared, change when `out` leaves this shift's crew and `inn` joins
        var d = 0; crewOn(sh).forEach(function (k) { if (k === out || k === inn) return; var a = mix[pairKey(out, k)] || 0, b = mix[pairKey(inn, k)] || 0; d += (a - 1) * (a - 1) - a * a + (b + 1) * (b + 1) - b * b; });
        return d;
      };
      var mixApply = function (sh, out, inn) { crewOn(sh).forEach(function (k) { if (k === out || k === inn) return; var a = pairKey(out, k), b = pairKey(inn, k); mix[a] = (mix[a] || 0) - 1; mix[b] = (mix[b] || 0) + 1; }); };
      var hrsDelta = function (ch) { var d = 0; Object.keys(ch).forEach(function (k) { var h = hours[k] || 0; d += (h + ch[k]) * (h + ch[k]) - h * h; }); return d / N; };
      var unbook = function (stu, sh, roleKey) {  // 2.43.0 bug-check: the hours it added (back-to-back time once), as book() did
        var nh0 = newHours(stu, sh), L = taken[stu] || [], i = -1; L.forEach(function (x, j) { if (i < 0 && x.key === sh.key) i = j; }); if (i >= 0) L.splice(i, 1);
        dayHours[stu][sh.date] = (dayHours[stu][sh.date] || 0) - nh0; monthHours[stu][sh.month] = (monthHours[stu][sh.month] || 0) - nh0;
        schedMonth[stu][sh.month] = (schedMonth[stu][sh.month] || 0) - nh0; hours[stu] = (hours[stu] || 0) - nh0;
        roleCount[stu + '|' + roleKey] = (roleCount[stu + '|' + roleKey] || 1) - 1;
        mtAdd(stu, sh, roleKey, -1);
      };
      var hand = function (p, to) {  // the slot goes from p.student to `to`
        var sh = M.shiftByKey[p.shift], from = p.student;
        mixApply(sh, from, to);
        delete state[sh.key].onShift[from]; state[sh.key].onShift[to] = 1;
        unbook(from, sh, p.role); book(to, sh, p.role);
        if (!p.from) { p.from = from; origOf[p.shift + '|' + p.role] = { score: p.score, why: p.why, next: p.next, kept: p.kept }; }
        p.student = to;
        if (to === p.from) { var o0 = origOf[p.shift + '|' + p.role]; Object.assign(p, o0); delete p.from; delete p.moved; return; }  // back with the first pick: as it was
        p.moved = true; p.score = null; p.next = []; p.kept = [];
        p.why = ['Moved here by the even-out pass: hours more even and a more mixed crew (' + ((M.studentByKey[p.from] || {}).name || p.from) + ' had it first)'];
      };
      var moves = 0, origOf = {};
      for (var round = 0; round < 3; round++) {
        var better = false;
        for (var i = 0; i < picks.length; i++) {
          var P = picks[i]; if (!movable(P)) continue;
          var shA = M.shiftByKey[P.shift], roleA = M.roleByKey[P.role], needA = Math.min(2, rankA(P.student, roleA)), swapped = false;
          // a) swap with the same position on another shift
          for (var j = i + 1; j < picks.length && !swapped; j++) {
            var Q = picks[j]; if (Q.role !== P.role || Q.shift === P.shift || Q.student === P.student || !movable(Q)) continue;
            var shB = M.shiftByKey[Q.shift], needB = Math.min(2, rankA(Q.student, roleA)), a = P.student, b = Q.student;
            if (!fits(b, P, Q.shift, needA) || !fits(a, Q, P.shift, needB)) continue;
            var ch = {}; ch[a] = shB.hours - shA.hours; ch[b] = shA.hours - shB.hours;
            var dm = mixDelta(shA, a, b); mixApply(shA, a, b); dm += mixDelta(shB, b, a); mixApply(shA, b, a);  // the second shift sees the first move
            var dc = hrsDelta(ch) + W_MIX * dm;
            if (dc < -1e-6) { hand(P, b); hand(Q, a); moves++; better = true; swapped = true; }
          }
          if (swapped || !leaveOk(P.student, P.shift, null)) continue;
          // b) hand it to someone not on that shift
          for (var s = 0; s < act.length; s++) {
            var c = act[s].key; if (c === P.student || !fits(c, P, '', needA)) continue;
            var ch2 = {}; ch2[P.student] = -newHours(P.student, shA); ch2[c] = newHours(c, shA);
            var dc2 = hrsDelta(ch2) + W_MIX * mixDelta(shA, P.student, c);
            if (dc2 < -1e-6) { hand(P, c); moves++; better = true; break; }
          }
        }
        if (!better) break;
      }
      return moves;
    }
    // Shadow suggestions: on each target shift, assistants who still need shadow time in a role on that crew.
    var shadows = [], runCount = {};
    // 2.25.1 bug-check: shadows already suggested on other shifts (an earlier one-shift run) count toward Shadows First.
    var tgt = {}; order.forEach(function (sh) { tgt[sh.key] = 1; });
    (o.pendingShadows || []).concat((o.pending || []).filter(function (p) { return p.shadow; }).map(function (p) { return { shift: p.shift, student: p.student, role: p.shadow }; })).forEach(function (s0) {
      if (!s0 || tgt[s0.shift]) return; var r0 = M.roleByKey[s0.role]; if (!r0) return;
      runCount[s0.student + '|' + r0.group] = (runCount[s0.student + '|' + r0.group] || 0) + 1;
    });
    // 1268: shadows kept from the first pass (on kept picks, or on crews already on the schedule) count and stay
    var forced = {}; (keep ? keep.shadows : []).forEach(function (s0) { forced[s0.assignment || (s0.shift + '|' + s0.fromRole)] = s0; });
    picks.forEach(function (p) { var r0 = p.shadow && M.roleByKey[p.shadow]; if (r0) runCount[p.student + '|' + r0.group] = (runCount[p.student + '|' + r0.group] || 0) + 1; });
    Object.keys(forced).forEach(function (k) { var s0 = forced[k], r0 = M.roleByKey[s0.role]; if (r0) runCount[s0.student + '|' + r0.group] = (runCount[s0.student + '|' + r0.group] || 0) + 1; });
    order.forEach(function (sh) {
      var crew = [], slots = state[sh.key].slots;
      Object.keys(slots).forEach(function (r) { var x = slots[r], f = forced[x.key || ''] || forced[sh.key + '|' + r]; if (f && f.student !== x.student) f = null; crew.push({ key: x.key || '', role: r, student: x.student, shadow: x.shadow || (f ? f.role : ''), want: x.key ? '' : jrOf[sh.key + '|' + r] || '' }); if (f) shadows.push(f); });
      if (!o.suggestShadows) return;
      shadowSuggestions(M, SK, sh, crew, runCount).forEach(function (s2) {
        var pick = picks.filter(function (p) { return p.shift === sh.key && p.role === s2.fromRole; })[0];
        if (pick) { pick.shadow = s2.role; pick.why = pick.why.concat(s2.why); }
        else if (!(slots[s2.fromRole] && slots[s2.fromRole].locked)) shadows.push(s2);
      });
    });
    // 1237: the summary after a run
    var newPairs = {}, open = 0;
    order.forEach(function (sh) {
      var sl = state[sh.key].slots, ks = Object.keys(sl).map(function (r) { return sl[r].student; }), mineP = {};
      picks.forEach(function (p) { if (p.shift === sh.key) mineP[p.student] = 1; });
      for (var i = 0; i < ks.length; i++) for (var j = i + 1; j < ks.length; j++) {
        if (ks[i] === ks[j] || (!mineP[ks[i]] && !mineP[ks[j]])) continue;
        var pk = pairKey(ks[i], ks[j]); if ((mates[pk] || 0) <= 2) newPairs[pk] = 1;
      }
    });
    order.forEach(function (sh) { sh.needed.forEach(function (k) { if (!slotsFor(M, sh)[k]) open++; }); });
    var summary = { open: open, filled: picks.length, left: short.length, learners: picks.filter(function (p) { var r = M.roleByKey[p.role]; return r && r.lead && (p.seat || levelRank((skillInfo(SK, p.student, r.group) || {}).level) < 2); }).length,
      tryouts: picks.filter(function (p) { return p.tryout; }).length, spreadBefore: spreadBefore, spreadAfter: spreadOf(), newPairs: Object.keys(newPairs).length, worked: !!o.workedHours,
      moved: moved, planned: picks.filter(function (p) { return p.plan; }).length };
    // 1268 (first pass): the earlier picks and shadows a skill rule's kept-out student would gain from, for a second pass
    var bases = null;
    if (o.plannedProgress && !keep) {
      var want = [];
      var wantOf = function (k, sk, rk) { if (k.kind === 'skill') want.push({ student: k.student, group: (M.roleByKey[rk] || {}).group, start: M.shiftByKey[sk].start }); };
      picks.forEach(function (p) { (p.kept || []).forEach(function (k) { wantOf(k, p.shift, p.role); }); });
      short.forEach(function (x) { (x.near || []).forEach(function (k) { wantOf(k, x.shift, x.role); }); });
      var wanted = function (stu, g, start) { return want.some(function (w) { return w.student === stu && w.group === g && start < w.start; }); };
      if (want.length) {
        var bp = picks.filter(function (p) {
          var sh = M.shiftByKey[p.shift], r = M.roleByKey[p.role], gs = [r.group]; if (p.shadow && M.roleByKey[p.shadow]) gs.push(M.roleByKey[p.shadow].group);
          M.rulesList.forEach(function (rule) { if (rule.shadowFrom.indexOf(p.role) >= 0) gs.push(rule.group); });
          return !p.moved && gs.some(function (g) { return wanted(p.student, g, sh.start); });
        });
        // 2.43.0 bug-check: a kept learning seat keeps its mentor, so the second pass doesn't put someone else on the other lead seat
        bp.slice().forEach(function (p) { if (!p.seat || !p.mentor) return; var mp = picks.filter(function (q) { return q.shift === p.shift && q.student === p.mentor; })[0]; if (mp && bp.indexOf(mp) < 0) bp.push(mp); });
        var bs = shadows.filter(function (s0) { var r0 = M.roleByKey[s0.role]; return r0 && wanted(s0.student, r0.group, M.shiftByKey[s0.shift].start); });
        if (bp.length || bs.length) bases = { picks: bp, shadows: bs };
      }
    }
    return { res: { picks: picks, short: short, shadows: shadows, summary: summary }, bases: bases };
  }
  /** B-05 (2.107.1): a learning seat's "next to" line, from where its mentor sits now (placed, or still suggested on another lead
   * seat of the shift), so moving the mentor by hand to another lead seat updates the seat's position and level. */
  function seatWhy(M, SK, p, slots, picks) {
    var line = (p.why || []).filter(function (w) { return /^Learning seat/.test(w); })[0] || '';
    if (!line || !p.mentor) return line;
    var lead = function (rk) { var r = M.roleByKey[rk]; return r && r.lead && rk !== p.role ? r : null; }, at = null;
    Object.keys(slots || {}).forEach(function (rk) { if (!at && lead(rk) && slots[rk] && slots[rk].student === p.mentor) at = lead(rk); });
    (picks || []).forEach(function (q) { if (!at && q !== p && q.shift === p.shift && q.student === p.mentor && lead(q.role)) at = lead(q.role); });
    if (!at) return line;
    var gm = skillInfo(SK, p.mentor, at.group), lvl = gm ? gm.level : skillLevel(M, p.mentor, at.group);
    return line.replace(/, next to .*$/, ', next to ' + ((M.studentByKey[p.mentor] || {}).name || p.mentor) + ' (' + lvl + ' ' + at.group + ')');
  }
  /* R-129 part 2 (his Nov 11 note, line 54): Settings › Crews › Auto-fill › Hide cancelled events on the Schedule. Off (blank or FALSE) =
   * as before. schedShifts: the month's shifts the Schedule draws (grid, shift picker, "Shift x of N"); keep = a shift opened on purpose
   * (its event page's Open in Month) stays even when cancelled. */
  var SCHED_HIDE_CANCELLED_KEY = 'Schedule Hide Cancelled';
  function schedHideCancelled(S) { return str((S || {})[SCHED_HIDE_CANCELLED_KEY]).toUpperCase() === 'TRUE'; }
  function schedShifts(shifts, S, keep) {
    var hide = schedHideCancelled(S);
    return (shifts || []).filter(function (s) { return !hide || !s.cancelled || (keep && s.key === keep); });
  }
