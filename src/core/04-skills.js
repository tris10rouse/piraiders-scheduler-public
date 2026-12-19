/* PiRaiders Core, part 04: skills, shadows, attendance marks, attention lists, sign-ups. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ skills
   * Experience comes from what actually happened, not just the plan:
   *  - the planned crew, corrected by attendance (absent or excused = nothing; credited hours or
   *    check-in/out = the real time). A finished shift with no attendance counts as worked unless
   *    Settings › Count Unrecorded Shifts is FALSE;
   *  - the Work Log: switching roles halfway, covering someone who left, shadowing;
   *  - a planned Shadow Role on an assignment (usually a camera assistant watching Replay or Director);
   *  - training days and scrimmages (Everyone-mode shifts), which count as camera practice.
   * Levels rise automatically and never drop on their own; a Pinned row in Skills is never changed. */
  var LEVELS = ['', 'Novice', 'Intermediate', 'Advanced'];
  // What a student can be in a position, low to high. Unavailable and Open are about access (has the
  // position opened for them yet?); Novice, Intermediate and Advanced are levels earned by experience.
  var SKILL_SCALE = ['Unavailable', 'Open', 'Novice', 'Intermediate', 'Advanced'];
  var ACCESS = ['Unavailable', 'Open'];
  var LEVEL_WAS = { 'Learning': 'Novice', 'Ready': 'Intermediate', 'Lead': 'Advanced', 'Camera Ready': 'Camera Intermediate' };  // words used before 2.4
  function normLevel(l) { l = str(l); var k = Object.keys(LEVEL_WAS).filter(function (x) { return x.toLowerCase() === l.toLowerCase(); })[0]; if (k) return LEVEL_WAS[k];
    var m = SKILL_SCALE.concat(['Camera Intermediate']).filter(function (x) { return x.toLowerCase() === l.toLowerCase(); })[0]; return m || l; }
  function levelRank(l) { var i = LEVELS.indexOf(normLevel(l)); return i < 0 ? 0 : i; }
  /** The word the app shows for a position: the level, or Open / Unavailable when there is none yet. */
  function skillLabel(gi) { return !gi ? '' : gi.closed ? 'Unavailable' : gi.level || (gi.unlocked ? 'Open' : 'Unavailable'); }
  var SELF_COMFORT = ["Haven't tried it", 'Still learning', 'Comfortable', 'Could teach it'];
  var SELF_INTEREST = ['Want more of this', 'Either way', 'Prefer not'];
  function selfRank(answer) { var i = SELF_COMFORT.indexOf(str(answer)); return i < 0 ? -1 : i; }
  //            unlocked by        from yr  shadows  intermediate h  advanced h  shadow priority  training counts  shadow from roles  year 1 seniors
  var SKILL_RULE_DEFAULTS = {
    'Camera': ['Start', 1, 1, 15, 60, 0, true, 'CA1,CA2', 'Same'],     // no training or camera hours yet: a Camera Assistant shift first
    'Camera Assistant': ['Start', 1, 0, 5, 18, 0, true, '', 'Same'],
    'Camera 5 Assistant': ['Camera Intermediate', 2, 0, 5, 18, 0, false, '', 'Same'],
    'Camera 5': ['Camera Intermediate', 2, 1, 10, 24, 2, false, 'CAM5A', 'Same'],
    'Graphics': ['Camera rotation', 2, 1, 10, 24, 1, false, '', 'Camera Intermediate'],
    'Replay': ['Camera rotation', 2, 2, 12, 30, 3, false, '', 'Camera Intermediate'],
    'Director': ['Camera rotation', 2, 1, 12, 30, 3, false, '', 'End of year'],  // 2.43.0 (1280): one shadow shift first (was 2)
    'Producer': ['Camera rotation', 2, 0, 10, 24, 0, false, '', 'End of year']
  };
  var SKILL_RULE_GENERIC = ['Camera rotation', 2, 0, 10, 24, 0, false, '', 'Same'];
  var SKILL_RULE_COLUMNS = ['Unlocked By', 'Unlocked From Year', 'Shadows First', 'Intermediate Hours', 'Advanced Hours', 'Shadow Priority', 'Training Counts', 'Shadow From Roles', 'Seniors Open'];
  var SENIOR_OPENS = ['Same', 'Camera Intermediate', 'End of year'];
  var RULE_COLUMN_WAS = { 'Intermediate Hours': 'Ready Hours', 'Advanced Hours': 'Lead Hours' };  // Skill Rules headers before 2.4
  function skillRuleRows(roles) {
    var groups = [];
    (roles || []).forEach(function (r) { var g = r.group || str(r['Role Group']); if (g && g !== 'Training' && r.active !== false && groups.indexOf(g) < 0) groups.push(g); });
    if (!groups.length) groups = Object.keys(SKILL_RULE_DEFAULTS);
    return groups.map(function (g) {
      var d = SKILL_RULE_DEFAULTS[g] || SKILL_RULE_GENERIC, row = { 'Role Group': g };
      SKILL_RULE_COLUMNS.forEach(function (c, i) { row[c] = d[i]; });
      row.Notes = ''; return row;
    });
  }
  /** Rules per role group: the Skill Rules tab, with built-in defaults for anything missing. */
  function skillRules(db, roles) {
    var rows = {}; (db['Skill Rules'] || []).forEach(function (r) { if (str(r['Role Group'])) rows[str(r['Role Group'])] = r; });
    var out = {};
    var groups = [];
    // Only positions an active role uses: a rule row left behind by a renamed or retired group is ignored.
    (roles || []).forEach(function (r) { if (r.group && r.group !== 'Training' && r.active !== false && groups.indexOf(r.group) < 0) groups.push(r.group); });
    if (!(roles || []).length) Object.keys(rows).forEach(function (g) { if (groups.indexOf(g) < 0) groups.push(g); });
    groups.forEach(function (g) {
      var d = SKILL_RULE_DEFAULTS[g] || SKILL_RULE_GENERIC, r = rows[g] || {}, has = !!rows[g];
      var pick = function (col, i) { var v = r[col]; if ((v === undefined || v === '' || v === null) && RULE_COLUMN_WAS[col]) v = r[RULE_COLUMN_WAS[col]]; if (col === 'Unlocked By' || col === 'Seniors Open') v = normLevel(v); return v === undefined || v === '' || v === null ? d[i] : v; };
      // In a row you edited, a blank "Or in year" means never by year and a blank "Shadow From Roles" means none.
      var explicit = function (col, i) { return has && r[col] !== undefined ? r[col] : d[i]; };
      var by = stuWord(pick('Unlocked By', 0), ['Start', 'Camera Intermediate', 'Camera rotation']);  // 2.25.1 bug-check: "start" typed by hand
      out[g] = { group: g, unlockedBy: ['Start', 'Camera Intermediate', 'Camera rotation'].indexOf(by) >= 0 ? by : 'Camera rotation',
        fromYear: num(explicit('Unlocked From Year', 1)) || 99, shadowsFirst: Math.max(0, num(pick('Shadows First', 2)) || 0),
        readyH: Math.max(0, num(pick('Intermediate Hours', 3)) || 0), leadH: Math.max(0, num(pick('Advanced Hours', 4)) || 0),
        priority: Math.max(0, num(pick('Shadow Priority', 5)) || 0), training: r['Training Counts'] === undefined || r['Training Counts'] === '' ? !!d[6] : bool(r['Training Counts']),
        shadowFrom: str(explicit('Shadow From Roles', 7)).split(/[,\s]+/).filter(function (k) { return k && k !== '-'; }),
        seniors: SENIOR_OPENS.indexOf(str(pick('Seniors Open', 8))) >= 0 ? str(pick('Seniors Open', 8)) : d[8], custom: has };
    });
    return out;
  }

  /** 2.53.0 (R-79, his Nov 4 note): assistant seats. A position whose every active seat is in another position's Shadow From Roles
   * (Setup › Skills › Learned by working: Camera Assistant 1 and 2 for Camera, Camera 5 Assistant for Camera 5) has no level of its own:
   * a turn there is a turn on that position (and, the first time, its shadow), and on a training day only a shadow. → { group: main } */
  function assistGroups(rules, roles, camera) {
    var out = {}, byKey = {}, two = {}; (roles || []).forEach(function (r) { byKey[r.key] = r; });
    Object.keys(rules || {}).forEach(function (g) {
      var R = rules[g], gs = {}; (R.shadowFrom || []).forEach(function (k) { var r = byKey[k]; if (r && r.group && r.group !== g && r.group !== 'Training' && rules[r.group]) gs[r.group] = 1; });
      Object.keys(gs).forEach(function (a) {
        var seats = (roles || []).filter(function (x) { return x.group === a && x.active !== false; });
        if (seats.length && seats.every(function (x) { return R.shadowFrom.indexOf(x.key) >= 0; })) { if (out[a]) two[a] = 1; else out[a] = g; }
      });
    });
    Object.keys(two).forEach(function (a) { delete out[a]; });  // bug-check: two positions list the same seats: neither (never by rule order)
    if (camera) delete out[camera];  // bug-check: the camera group is never an assistant seat
    Object.keys(out).forEach(function (a) { if (out[out[a]]) delete out[a]; });  // never a chain: a main position that is itself an assistant seat keeps its own
    return out;
  }
  /** The position a seat's group counts on: its main position for an assistant seat, else itself. */
  function skillGroupOf(M, group) { return (M && M.assistOf && M.assistOf[group]) || group; }

  /* 2.40.0 (R-58, decisions 1189–1193): one attendance rule for Events › Attendance and Schedule › Shift, so the two always agree. */
  var ATT_MARKS = ['Present', 'Late', 'Left early', 'Absent', 'Excused'];
  /** Attendance opens on the shift's day; Record early (early = true) opens it before (1190). */
  function attendanceOpen(sh, today, early) { return !!sh && !sh.cancelled && (str(sh.date) <= str(today) || !!early); }
  /** The Attendance row for a mark (cur = the row now, or null). Absent and Excused clear check-in, check-out and hours. 2.52.0 (decision
   * 1520): no mark writes the shift's times any more. Present is the whole shift as it is now (the times typed then went stale when the event
   * moved); Left early with no check-out counts half until you add the time. Returns null for a blank or unknown mark (clear the row). */
  function attendanceRow(cur, sh, stuKey, year, mark, now) {
    if (ATT_MARKS.indexOf(mark) < 0) return null;
    var row = Object.assign({ 'Shift Key': sh.key, 'Student Key': stuKey, 'School Year': year, 'Check In': '', 'Check Out': '', 'Hours Credited': '', Notes: '' }, cur || {}, { Status: mark, 'Recorded At': now });
    if (mark === 'Absent' || mark === 'Excused') { row['Check In'] = ''; row['Check Out'] = ''; row['Hours Credited'] = ''; }
    if (mark === 'Present') { row['Check In'] = ''; row['Check Out'] = ''; }  // bug-check: times mean nothing on Present, and old copied ones must not come back on Late
    if (mark === 'Late' || mark === 'Left early') ['Check In', 'Check Out'].forEach(function (k) { var v = str(row[k]).slice(0, 16); if (v && (!isDT(v) || v <= sh.start || v >= sh.end)) row[k] = ''; });  // only a time inside the shift means something
    return row;
  }
  /** Marks on one shift: { marked, total, rest: [student keys with no mark] } over the crew (studentsOnShift). */
  function attendanceCount(M, sh) {
    var crew = Object.keys(studentsOnShift(M, sh)), rest = crew.filter(function (k) { return !M.attendance[sh.key + '|' + k]; });
    return { marked: crew.length - rest.length, total: crew.length, rest: rest };
  }

  /** 2.52.0 (his note, decision 1528): the Attendance grid (Events › Attendance): every crew shift in scope by every student, with
   * the mark. o: { month ('YYYY-MM' or '' = the whole year), upcoming (also shifts not started), today, who ('crew' = students on a crew in
   * scope, 'all' = every active student too) }. A cell: { on (on the crew), mark ('' = none), roles, hours (credited), open (can be marked) }.
   * Returns { shifts: [{ key, label, name, date, start, event, marked, total, open }], rows: [{ student, name, cells, n }], totals }. */
  var ATT_SHORT = { Present: 'P', Late: 'L', 'Left early': 'LE', Absent: 'A', Excused: 'E' };
  function attendanceGrid(M, o) {
    o = o || {}; var today = str(o.today || str(M.now).slice(0, 10)), month = str(o.month);
    var shifts = M.shifts.filter(function (sh) { return !sh.cancelled && !sh.event.independent && sh.date && (!month || sh.month === month) && (o.upcoming || sh.date <= today); });
    var keys = {}, cols = shifts.map(function (sh) {
      var on = studentsOnShift(M, sh), c = attendanceCount(M, sh);
      Object.keys(on).forEach(function (k) { keys[k] = 1; });
      Object.keys(M.attendance || {}).forEach(function (ak) { var p = ak.split('|'); if (p[0] === sh.key) keys[p[1]] = 1; });
      return { key: sh.key, label: sh.label, name: sh.event.name, date: sh.date, start: sh.start, event: sh.event.key, marked: c.marked, total: c.total, open: attendanceOpen(sh, today, false), on: on };
    });
    if (o.who === 'all') M.students.forEach(function (st) { if (st.active) keys[st.key] = 1; });
    var tot = { P: 0, L: 0, LE: 0, A: 0, E: 0, none: 0, hours: 0 };
    var rows = Object.keys(keys).filter(function (k) { return M.studentByKey[k]; }).map(function (k) {
      var st = M.studentByKey[k], cells = {}, n = { crew: 0, P: 0, L: 0, LE: 0, A: 0, E: 0, none: 0, hours: 0 };
      cols.forEach(function (c) {
        var sh = M.shiftByKey[c.key], a = M.attendance[c.key + '|' + k], mark = a ? str(a.Status) : '', on = !!c.on[k];
        if (!on && !mark) return;
        var cr = credit(M, sh, k), short = ATT_SHORT[mark] || '';
        var done = sh.end && str(sh.end) <= str(M.now);  // bug-check: a shift still going (or later today) has no hours yet
        cells[c.key] = { on: on, mark: mark, short: short, roles: (c.on[k] || []).slice(), hours: (mark || on) && done ? cr.hours : 0, open: c.open };
        if (on) n.crew++;
        if (short) n[short]++; else if (on && c.open) n.none++;
        n.hours = round2(n.hours + cells[c.key].hours);
      });
      Object.keys(tot).forEach(function (t) { tot[t] = t === 'hours' ? round2(tot[t] + n.hours) : tot[t] + n[t]; });
      return { student: k, name: st.name, active: st.active, cells: cells, n: n };
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.student.localeCompare(b.student); });
    cols.forEach(function (c) { delete c.on; });
    return { shifts: cols, rows: rows, totals: tot };
  }
  /** What one student actually did on one shift: credited hours, hours per role worked, hours shadowing. */
  function credit(M, sh, stuKey) {
    var a = M.attendance[sh.key + '|' + stuKey] || null, status = a ? str(a.Status) : '';
    var planned = crewOf(M, sh).filter(function (x) { return x.student === stuKey; });
    var log = M.workLog[sh.key + '|' + stuKey] || [];
    var out = { shift: sh.key, student: stuKey, status: status, recorded: !!a, hours: 0, worked: {}, shadow: {}, planned: planned.map(function (x) { return x.role; }), logged: log.length > 0 };
    if (status === 'Absent' || status === 'Excused') return out;
    var worked = log.filter(function (w) { return w.kind === 'Worked'; }), shadows = log.filter(function (w) { return w.kind === 'Shadow'; });
    var h = a && str(a['Hours Credited']).trim() !== '' ? num(str(a['Hours Credited']).trim()) : null;  // bug-check: a space isn't 0 hours
    // 2.52.0 (decision 1520, his High vs Mesquite Horn report): check-in and check-out times count only on Late and Left early. Present is the
    // whole shift as it is now: Present used to write the shift's times, and after the event moved those old times capped the hours.
    var timed = status === 'Late' || status === 'Left early', cin = a && isDT(a['Check In']), cout = a && isDT(a['Check Out']);
    if (h === null && timed && (cin || cout) && sh.start && sh.end) {
      var i = cin ? str(a['Check In']).slice(0, 16) : sh.start, o = cout ? str(a['Check Out']).slice(0, 16) : sh.end;
      if (status === 'Left early' && !cout) o = '';  // no check-out yet: half the shift, below
      if (o) {
        h = o > i ? hoursBetween(i < sh.start ? sh.start : i, o > sh.end ? sh.end : o) : 0;
        if (h <= 0) { h = 0; out.unsure = true; }  // check-in/out outside the shift: probably mistyped, so no credit until fixed
      }
    }
    // Left early with no check-out or hours: half the shift for now, flagged until you add the time.
    if (h === null && status === 'Left early' && !worked.length) { h = round2(sh.hours / 2); out.unsure = true; }
    if (h === null) h = worked.length && worked.every(function (w) { return w.hours !== null; }) ? worked.reduce(function (t, w) { return t + w.hours; }, 0) : sh.hours;
    out.hours = round2(h);
    var add = function (o, k, v) { if (v > 0) o[k] = round2((o[k] || 0) + v); };
    if (worked.length) {
      var fixed = 0, blanks = 0;
      worked.forEach(function (w) { if (w.hours === null) blanks++; else fixed += w.hours; });
      var rest = blanks ? Math.max(0, h - fixed) / blanks : 0;
      worked.forEach(function (w) { add(out.worked, w.role, w.hours === null ? rest : w.hours); });
    } else planned.forEach(function (p) { add(out.worked, p.role, h / planned.length); });
    if (shadows.length) shadows.forEach(function (w) { add(out.shadow, w.role, w.hours === null ? h : w.hours); });
    else planned.forEach(function (p) { if (p.shadow && p.shadow !== p.role) add(out.shadow, p.shadow, h); });
    return out;
  }
  function emptyExp() { return { roles: {}, groups: {}, shifts: 0, hours: 0, unconfirmed: 0, log: [] }; }
  function expGroup(e, g) { return e.groups[g] = e.groups[g] || { h: 0, n: 0, trainH: 0, trainN: 0, trainX: 0, trainXN: 0, shadowH: 0, shadowN: 0, asstN: 0, planned: 0, plannedShadow: 0, last: '' }; }
  /** A comma-separated cell as a list (blanks dropped). */
  function listOf(v) { return str(v).split(/[,;]/).map(str).filter(Boolean); }  // 2.43.0 bug-check: commas or semicolons
  /** 2.43.0 (R-61, 1248): the positions a training day's hours count toward. An event with Trains Positions picked (an advanced training
   * day) counts each attendee's hours on those positions, split evenly; otherwise every position whose Skill Rules say Training Counts gets
   * the whole time, as before. h: the hours (the shift's by default). → { groups, each (hours per position), picked } */
  function trainsOf(M, sh, h) {
    var hours = h === undefined ? (sh ? sh.hours : 0) : h, ev = sh && sh.event;
    // 2.43.0 bug-check: a position typed in the Sheet matches whatever its case ("replay" is Replay)
    var canon = function (g) { var r = M.rulesList.filter(function (x) { return x.group.toLowerCase() === str(g).toLowerCase(); })[0]; return r ? skillGroupOf(M, r.group) : ''; };  // 2.53.0 bug-check: an assistant seat trains its position
    var list = (ev && ev.trains || []).map(canon).filter(function (g, i, a) { return g && a.indexOf(g) === i && g !== 'Training'; });
    if (list.length) return { groups: list, each: round2(hours / list.length), picked: true };
    return { groups: M.rulesList.filter(function (r) { return r.training; }).map(function (r) { return skillGroupOf(M, r.group); }).filter(function (g, i, a) { return a.indexOf(g) === i; }), each: hours, picked: false };
  }
  function expRole(e, r) { return e.roles[r] = e.roles[r] || { h: 0, n: 0, planned: 0, last: '' }; }
  /** Experience for one school year's model: per student, per role and per role group. */
  function experience(M) {
    var countUnrec = str(M.settings['Count Unrecorded Shifts']).toUpperCase() !== 'FALSE';
    var E = {}, get = function (k) { return E[k] = E[k] || emptyExp(); };
    M.shifts.forEach(function (sh) {
      if (sh.cancelled || !sh.end) return;
      var done = sh.end <= M.now, who = {};
      crewOf(M, sh).forEach(function (a) { who[a.student] = 1; });
      Object.keys(M.logByShift[sh.key] || {}).forEach(function (k) { who[k] = 1; });
      Object.keys(who).forEach(function (k) {
        var e = get(k);
        if (!done) {
          var pw = {}, ps = {};
          crewOf(M, sh).forEach(function (a) {
            if (a.student !== k) return;
            var role = M.roleByKey[a.role]; if (!role) return;
            expRole(e, a.role).planned++;
            var pg = skillGroupOf(M, role.group);  // 2.53.0 (R-79): an assistant seat is planned on its main position
            if (role.group !== 'Training' && !(pg !== role.group && sh.mode === 'Everyone')) { if (!pw[pg]) expGroup(e, pg).planned++; pw[pg] = 1; }
            if (a.shadow && M.roleByKey[a.shadow]) ps[skillGroupOf(M, M.roleByKey[a.shadow].group)] = 1;
            M.rulesList.forEach(function (rule) { if (rule.shadowFrom.indexOf(a.role) >= 0) ps[rule.group] = 1; });
          });
          Object.keys(ps).forEach(function (g) { if (!pw[g]) expGroup(e, g).plannedShadow++; });  // once per position per shift
          return;
        }
        var c = credit(M, sh, k);
        if (!c.recorded && !c.logged && !countUnrec) return;
        if (!c.hours) { if (c.status) e.log.push({ shift: sh.key, date: sh.date, label: sh.label, hours: 0, worked: {}, shadow: {}, status: c.status, recorded: true }); return; }
        e.shifts++; e.hours = round2(e.hours + c.hours); if (!c.recorded || c.unsure) e.unconfirmed++;
        // Shadowing counts once per position per shift, and not at all for a position they ran live that shift.
        var workedG = {}, shadowG = {}, trainedG = {}, asstG = {};  // 2.43.0 bug-check: a position trained that day isn't shadowed too
        Object.keys(c.worked).forEach(function (r) {
          var h = c.worked[r], role = M.roleByKey[r]; if (!role) return;
          var R = expRole(e, r); R.h = round2(R.h + h); R.n++; if (sh.date > R.last) R.last = sh.date;
          var main = M.assistOf && M.assistOf[role.group];  // 2.53.0 (R-79): an assistant seat counts on its main position
          if (role.group === 'Training') {
            var TR = trainsOf(M, sh, h);  // 2.43.0 (R-61): an advanced training day splits its hours over the positions it trains
            TR.groups.forEach(function (g) { var T = expGroup(e, g); trainedG[g] = 1; if (TR.picked) { T.trainX = round2(T.trainX + TR.each); T.trainXN++; } else { T.trainH = round2(T.trainH + h); T.trainN++; } });
          } else if (main && sh.mode === 'Everyone') {
            shadowG[main] = Math.max(shadowG[main] || 0, h);  // on a training day an assistant seat is a shadow only
          } else {
            var wg = main || role.group;
            var G = expGroup(e, wg); G.h = round2(G.h + h); if (!workedG[wg]) G.n++; if (sh.date > G.last) G.last = sh.date; workedG[wg] = 1;  // one shift, even on two cameras
            if (main) asstG[main] = 1;
          }
          if (!main) M.rulesList.forEach(function (rule) { if (rule.shadowFrom.indexOf(r) >= 0) shadowG[rule.group] = Math.max(shadowG[rule.group] || 0, h); });
        });
        Object.keys(c.shadow).forEach(function (r) { var role = M.roleByKey[r]; if (role) { var sg = skillGroupOf(M, role.group); shadowG[sg] = Math.max(shadowG[sg] || 0, c.shadow[r]); } });
        Object.keys(shadowG).forEach(function (g) { if (workedG[g] || trainedG[g]) return; var S2 = expGroup(e, g); S2.shadowH = round2(S2.shadowH + shadowG[g]); S2.shadowN++; });
        Object.keys(asstG).forEach(function (g) { expGroup(e, g).asstN++; });  // the first one also counts as its shadow (skills)
        e.log.push({ shift: sh.key, date: sh.date, label: sh.label, hours: c.hours, worked: c.worked, shadow: c.shadow, status: c.status, recorded: c.recorded });
      });
    });
    return E;
  }
  /** Totals only (no shift list), for carrying earlier school years into this one. */
  function experienceTotals(E, into) {
    var out = into || {};
    Object.keys(E).forEach(function (k) {
      var e = E[k], o = out[k] = out[k] || emptyExp();
      delete o.log;
      o.shifts += e.shifts; o.hours = round2(o.hours + e.hours);
      Object.keys(e.roles).forEach(function (r) { var a = e.roles[r], b = expRole(o, r); b.h = round2(b.h + a.h); b.n += a.n; if (a.last > b.last) b.last = a.last; });
      Object.keys(e.groups).forEach(function (g) {
        var a = e.groups[g], b = expGroup(o, g);
        ['h', 'n', 'trainH', 'trainN', 'trainX', 'trainXN', 'shadowH', 'shadowN', 'asstN'].forEach(function (f) { b[f] = round2((b[f] || 0) + (a[f] || 0)); });
        if (a.last > b.last) b.last = a.last;
      });
    });
    return out;
  }
  function selfLevel(answer) { var r = selfRank(answer); return r < 0 ? null : LEVELS[r]; }

  /** Skill levels, progress and notices for every student. history = experience totals from earlier
   * school years (the server sends them; this year's data is in M). */
  function skills(M, history) {
    var E = experience(M), Hs = history || {};
    var w = num(M.settings['Shadow Weight']); if (w === null) w = 1;
    var out = { byStudent: {}, notices: [], rotation: M.rotation, cameraGroup: M.cameraGroup, weight: w };
    // Learning order for display: cameras, entry positions, Camera 5, then the positions that open later.
    var stage = function (r) { return r.group === M.cameraGroup ? 0 : r.unlockedBy === 'Start' ? 1 : r.unlockedBy === 'Camera Intermediate' ? 2 : 3; };
    var disp = function (g) { return Math.min.apply(null, [999].concat(M.roles.filter(function (x) { return x.group === g; }).map(function (x) { return x.display; }))); };
    out.allOrder = M.rulesList.slice().sort(function (a, b) { return stage(a) - stage(b) || (stage(a) === 2 ? a.shadowsFirst - b.shadowsFirst : 0) || disp(a.group) - disp(b.group); }).map(function (r) { return r.group; });
    // 2.53.0 (R-79): the board's positions; an assistant seat (Camera 5 Assistant, Camera Assistant) has no column of its own (Setup › Skills still lists its rule)
    out.assistOf = M.assistOf || {}; out.order = out.allOrder.filter(function (g) { return !out.assistOf[g]; });
    var order = M.rulesList.slice().sort(function (a, b) {
      var ra = a.group === M.cameraGroup ? 0 : a.unlockedBy === 'Start' ? 1 : a.unlockedBy === 'Camera Intermediate' ? 2 : 3;
      var rb = b.group === M.cameraGroup ? 0 : b.unlockedBy === 'Start' ? 1 : b.unlockedBy === 'Camera Intermediate' ? 2 : 3;
      return ra - rb;
    });
    var shortOf = function (k) { return (M.roleByKey[k] || { short: k }).short; };
    var trainingDone = M.shifts.some(function (x) { return x.mode === 'Everyone' && !x.cancelled && x.end && x.end <= M.now; });
    M.students.forEach(function (st) {
      var e = E[st.key] || emptyExp(), h = Hs[st.key] || emptyExp();
      var roleN0 = function (r) { return ((e.roles[r] || {}).n || 0) + ((h.roles[r] || {}).n || 0); };
      // 2.53.0 (R-79): a rotation seat that is an assistant seat (Camera 5 Assistant) is done by a turn on its position's own seat too
      var roleN = function (r) { var ro = M.roleByKey[r], mg = ro && M.assistOf && M.assistOf[ro.group]; return roleN0(r) + (mg ? M.roles.filter(function (x) { return x.group === mg; }).reduce(function (t, x) { return t + roleN0(x.key); }, 0) : 0); };
      var rot = { done: M.rotation.filter(function (r) { return roleN(r) > 0; }), todo: M.rotation.filter(function (r) { return !roleN(r); }) };
      rot.planned = rot.todo.filter(function (r) { return (e.roles[r] || {}).planned; });
      rot.none = !M.rotation.length;
      rot.complete = !rot.todo.length;  // no rotation set = nothing to finish
      var yr = st.year || 1, groups = {}, notices = [];
      var first = st.year === 1;  // a blank First Season Year never turns a veteran into a year 1
      var senior = first && st.grade === 12;  // year 1 seniors get to try every position before they graduate
      var self = M.selfReports[st.key] || {};
      order.forEach(function (rule) {
        var g = rule.group, a = e.groups[g] || {}, b = h.groups[g] || {};
        if (out.assistOf[g]) return;  // 2.53.0 (R-79): counted on its main position
        var sum = function (f) { return round2((a[f] || 0) + (b[f] || 0)); };
        var hours = sum('h'), shadowH = sum('shadowH'), shadowN = sum('shadowN') + (sum('asstN') > 0 ? 1 : 0);  // 2.53.0 (R-79): the first assistant turn is also its shadow
        var camReady = groups[M.cameraGroup] ? levelRank(groups[M.cameraGroup].level) >= 2 : false;  // Intermediate or better on cameras
        var row = (M.skillRows[st.key] || {})[g] || null, access = row ? row.access : '';
        var camLabel = 'Intermediate on ' + M.cameraGroup.toLowerCase();
        var unlockReason = rule.unlockedBy === 'Start' ? 'open to everyone' : rule.unlockedBy === 'Camera Intermediate' && camReady ? camLabel :
          rule.unlockedBy === 'Camera rotation' && rot.complete ? (rot.none ? 'no camera rotation set' : 'has worked every camera position') : yr >= rule.fromYear ? 'program year ' + yr : '';
        var seniorFrom = '';
        if (!unlockReason && senior && rule.seniors === 'Camera Intermediate' && camReady) unlockReason = 'senior fast track';
        else if (!unlockReason && senior && rule.seniors === 'End of year') { if (M.now.slice(0, 10) >= M.seniorFrom) unlockReason = 'senior fast track (end of year)'; else seniorFrom = M.seniorFrom; }
        // Your choice in Skills wins over the rules: Open opens the position now, Unavailable keeps it closed.
        if (access === 'Open' && !unlockReason) { unlockReason = 'opened by you'; seniorFrom = ''; }
        var closed = access === 'Unavailable';
        if (closed) { unlockReason = ''; seniorFrom = ''; }
        var unlocked = !!unlockReason;
        // 2.43.0 (R-61): an advanced training day counts on the positions it trains, once the position is open for them (bug-check: training never opens one)
        var trainH = round2((rule.training ? sum('trainH') : 0) + (unlocked ? sum('trainX') : 0));
        var live = round2(hours + trainH), score = round2(live + shadowH * w);
        // Shadowing alone makes someone Novice only once the position is open to them.
        // Training and shadowing help toward Intermediate; Advanced takes real shifts in the position.
        var computed = rule.leadH > 0 && hours >= rule.leadH ? 'Advanced' : live > 0 && score >= rule.readyH ? 'Intermediate' : (live > 0 || (unlocked && shadowN >= Math.max(1, rule.shadowsFirst))) ? 'Novice' : '';
        var stored = row ? row.level : '', pinned = !!(row && row.pinned && row.level);  // Open and Unavailable are never pinned
        // 2.53.0 bug-check (R-79): a level you set on an assistant seat before 2.53.0 (Camera 5 Assistant: Intermediate) counts on its position
        Object.keys(out.assistOf).forEach(function (a0) { var ar = out.assistOf[a0] === g && (M.skillRows[st.key] || {})[a0]; if (ar && ar.level && !pinned && levelRank(ar.level) > levelRank(stored)) stored = ar.level; });
        var level = pinned ? stored : (levelRank(computed) > levelRank(stored) ? computed : stored);
        var sr = self[g] || null, sLevel = sr ? selfLevel(sr.answer) : null, interest = sr ? sr.interest : '';
        var pct = rule.leadH > 0 ? Math.min(1, score / rule.leadH) : 0, floor = [0, 15, 45, 80][levelRank(level)];
        var sc = Math.min(100, Math.max(Math.round(pct * 75), floor) + (sLevel === null ? 0 : levelRank(sLevel) * 3) + (interest === SELF_INTEREST[0] ? 3 : 0));
        var next;
        if (closed) next = 'Unavailable: closed by you' + (computed ? ' (experience says ' + computed + ')' : '');
        else if (!unlocked && levelRank(level) === 0 && seniorFrom) next = 'Opens ' + fmtDate(seniorFrom) + ' (senior fast track)';
        else if (!unlocked && levelRank(level) === 0 && senior && rule.seniors === 'Camera Intermediate') next = 'Opens once ' + camLabel + ' (senior fast track)';
        else if (!unlocked && levelRank(level) === 0) next = 'Opens ' + (rule.unlockedBy === 'Camera rotation' ? 'after every camera position' + (rot.todo.length ? ' (still ' + rot.todo.map(shortOf).join(', ') + ')' : '') : 'once ' + camLabel) + (rule.fromYear < 99 ? ', or in program year ' + rule.fromYear : '');
        else if (pinned && computed !== level) next = 'Pinned by you' + (computed ? ' (experience says ' + computed + ')' : '');
        else if (levelRank(level) === 0) next = rule.shadowsFirst > shadowN ? 'Shadow ' + plural(rule.shadowsFirst - shadowN, 'shift') + ', then a first live shift' : 'Ready for a first live shift';
        else if (level === 'Novice') next = live === 0 ? 'Ready for a first live shift' : fmtHours(Math.max(0, rule.readyH - score)) + ' more to Intermediate';
        else if (level === 'Intermediate') next = rule.leadH > 0 ? fmtHours(Math.max(0, rule.leadH - hours)) + ' more on shifts to Advanced' : '';
        else next = '';
        var gi = groups[g] = { group: g, level: level, computed: computed, stored: stored, access: access, closed: closed, pinned: pinned, source: row ? row.source : '', raised: !pinned && !closed && levelRank(computed) > levelRank(stored),
          hours: hours, trainH: trainH, live: live, shadowH: shadowH, shadowN: shadowN, score: sc, scoreH: score, shifts: sum('n'), planned: a.planned || 0, plannedShadow: a.plannedShadow || 0,
          last: [a.last || '', b.last || ''].sort().pop(), unlocked: unlocked, unlockReason: unlockReason, seniorFrom: seniorFrom, self: sr ? sr.answer : '', interest: interest, next: next, rule: rule };
        if (!st.active) return;
        var who = st.name;
        if (gi.raised) notices.push({ kind: 'raised', level: 'info', priority: 0, group: g, student: st.key, text: who + ' is now ' + computed + ' on ' + g, detail: fmtHours(live) + ' live' + (trainH ? ' (incl. ' + fmtHours(trainH) + ' training)' : '') + (shadowN ? ', ' + plural(shadowN, 'shadow shift') : '') + (stored ? '; was ' + stored : '') + '.' });
        gi.label = skillLabel(gi);
        if (levelRank(level) === 0 && unlocked && access !== 'Open' && rule.unlockedBy !== 'Start' && (rule.priority > 0 || rule.unlockedBy === 'Camera rotation') && interest !== SELF_INTEREST[2]) {
          var watch = rule.shadowsFirst > 0;
          notices.push({ kind: 'learn', level: 'act', priority: 3 + rule.priority + (interest === SELF_INTEREST[0] ? 2 : 0), group: g, student: st.key,
            text: who + ' is ready to learn ' + g, detail: (watch ? 'Shadow it ' + (rule.shadowsFirst - shadowN > 1 ? (rule.shadowsFirst - shadowN) + ' times' : 'once') + ' first (' +
              (rule.shadowFrom.length ? 'a ' + rule.shadowFrom.map(function (k) { return (M.roleByKey[k] || { name: k }).name; }).join(' or ') + ' shift counts' : 'from a camera assistant slot works well') + '). ' : 'Can try it live with someone experienced nearby. ') + 'Opened: ' + unlockReason + '.' });
        }
        if (level === 'Novice' && live === 0 && unlocked && rule.shadowsFirst > 0 && shadowN >= rule.shadowsFirst)
          notices.push({ kind: 'tryLive', level: 'act', priority: 9 + rule.priority, group: g, student: st.key, text: who + ' has shadowed ' + g + ' ' + (shadowN === 1 ? 'once' : shadowN === 2 ? 'twice' : shadowN + ' times'), detail: 'Ready for a first live shift on ' + g + '.' });
        if (closed) return;
        if (sLevel !== null && levelRank(sLevel) >= 2 && levelRank(level) < 2) notices.push({ kind: 'self', level: 'info', priority: 2, group: g, student: st.key, text: who + ' says "' + sr.answer + '" on ' + g, detail: 'Logged ' + fmtHours(live) + ' live' + (shadowN ? ' and ' + plural(shadowN, 'shadow shift') : '') + '. Worth a try-out.' });
        else if (sLevel === '' && levelRank(level) >= 2 && !live) notices.push({ kind: 'self', level: 'info', priority: 2, group: g, student: st.key, text: who + ' is rated ' + level + ' on ' + g + ' but says they haven’t tried it', detail: 'Check the rating in People › Skills.' });
      });
      // Missed training: no training, scrimmage or camera hours once the first training day is over.
      var cam = groups[M.cameraGroup];
      if (st.active && first && cam && !cam.closed && !cam.live && !cam.shadowN && levelRank(cam.level) === 0 && trainingDone)
        notices.push({ kind: 'training', level: 'act', priority: 10, group: M.cameraGroup, student: st.key, text: st.name + ' has no training or camera hours yet',
          detail: 'They likely missed the training days. Schedule them as a camera assistant first: that shift is their first ' + M.cameraGroup.toLowerCase() + ' turn, and auto-fill keeps them off the other cameras until then.' });
      if (st.active && senior) {
        var untried = order.filter(function (r) { return groups[r.group] && !groups[r.group].live && !groups[r.group].closed; });  // a position you closed isn't one to try
        if (untried.length) {
          var openNow = untried.filter(function (r) { return groups[r.group].unlocked; }).map(function (r) { return r.group; });
          var dated = untried.filter(function (r) { return groups[r.group].seniorFrom; }).map(function (r) { return r.group; });
          var other = untried.filter(function (r) { return !groups[r.group].unlocked && !groups[r.group].seniorFrom; }).map(function (r) { return r.group; });
          var ahead = M.shifts.filter(function (x) { return x.lowStakes && !x.cancelled && x.mode !== 'Everyone' && x.start > M.now && availability(M, st.key, x.key).code !== 'N'; }).slice(0, 3);
          notices.push({ kind: 'senior', level: 'act', priority: 8, group: openNow[0] || dated[0] || other[0], student: st.key,
            text: st.name + ' (senior, year 1) still has ' + plural(untried.length, 'position') + ' to try',
            detail: (openNow.length ? 'Open now: ' + openNow.join(', ') + '. ' : '') + (other.length ? other.join(', ') + ' open once Intermediate on ' + M.cameraGroup.toLowerCase() + '. ' : '') +
              (dated.length ? dated.join(' and ') + ' open ' + fmtDate(M.seniorFrom) + '. ' : '') +
              (ahead.length ? 'Low-stakes shifts ahead: ' + ahead.map(function (x) { return x.label + ' (' + fmtDate(x.date) + ')'; }).join(', ') + '.' :
                Object.keys(M.types).some(function (t) { return M.types[t].lowStakes === 'Yes'; }) ? 'No low-stakes shifts they can work are on the calendar yet.' : 'Mark event types as low stakes in Settings › Crews › Event types to give them try-outs.') });
        }
      }
      if (st.active && first && !senior && !rot.complete && groups[M.cameraGroup] && !groups[M.cameraGroup].closed && levelRank(groups[M.cameraGroup].level) >= 2 && rot.done.length)
        notices.push({ kind: 'rotation', level: 'info', priority: 1, group: M.cameraGroup, student: st.key, text: st.name + ': cameras still to work', detail: rot.todo.map(shortOf).join(', ') + (rot.planned.length ? ' (' + rot.planned.map(shortOf).join(', ') + ' scheduled)' : '') + '. Other roles open after every camera position.' });
      if (st.active && first && rot.complete && !rot.none) notices.push({ kind: 'rotationDone', level: 'info', priority: 1, group: M.cameraGroup, student: st.key, text: st.name + ' has worked every camera position', detail: 'Other roles are open now.' });
      notices.forEach(function (n) { n.id = noticeId(n); n.state = M.noticeState[n.id] || ''; });
      notices.sort(function (x, y) { return y.priority - x.priority; });
      out.byStudent[st.key] = { student: st.key, year: yr, senior: senior, groups: groups, rotation: rot, notices: notices, exp: e, history: h,
        hours: round2(e.hours), shifts: e.shifts, unconfirmed: e.unconfirmed };
      out.notices = out.notices.concat(notices);
    });
    out.notices.sort(function (x, y) { return y.priority - x.priority || x.text.localeCompare(y.text); });
    return out;
  }
  /** 2.53.0 (R-79): what setting one skills board cell writes. gi: the board's info (or null), cur: the Skills row now (or null), v: '' (Auto),
   * Unavailable, Open, Novice, Intermediate or Advanced. A level below what experience shows is pinned; a pinned row keeps its pin when you
   * set another level (the same rule as the cell's pop-up); Open and Unavailable are never pinned. → { del: key } | { row } | null (no change) */
  function skillSetRow(gi, cur, stuKey, group, v, now) {
    var key = stuKey + '|' + group;
    if (!v) return cur ? { del: key } : null;
    var access = ACCESS.indexOf(v) >= 0;
    var pin = access ? false : levelRank(v) < levelRank(gi ? gi.computed : '') ? true : (cur ? bool(cur.Pinned) : false);
    if (cur && str(cur.Level) === v && bool(cur.Pinned) === pin && str(cur.Source) === 'You') return null;
    return { row: { 'Student Key': stuKey, 'Role Group': group, Level: v, Pinned: pin, Source: 'You', Notes: cur ? str(cur.Notes) : '', 'Updated At': str(now) } };
  }
  /** 2.53.0 (R-79): Edit several on the skills board: one level for many cells. cells: ['student|group'], get(key) = the Skills row now.
   * → [{ del } | { row }] for one Store.commit (one Undo). An assistant seat's group (no column) is skipped. */
  function skillBatchOps(SK, cells, v, now, get) {
    var out = [], seen = {};
    (cells || []).forEach(function (c) {
      var p = str(c).split('|'), k = p[0], g = p.slice(1).join('|'); if (!k || !g || seen[c] || (SK.assistOf && SK.assistOf[g])) return; seen[c] = 1;
      var S = SK.byStudent[k]; if (!S || !S.groups[g]) return;
      var op = skillSetRow(S.groups[g], get ? get(k + '|' + g) : null, k, g, v, now); if (op) out.push(op);
    });
    return out;
  }
  /* R-173 part 2 (decisions 3271, 3272): the Skill Changes tab. One row per level change of a student on a position (the board's
   * groups), per school year: Student Key, Role Group, From, To, When, Why, School Year. Why: SKILL_WHY.start (the first row the app
   * writes for a level it finds in a school year, never counted as moving up), .you (a level you set in People › Skills, pinned or not)
   * or .work (the app raised it from shifts worked, training and shadowing). Never back-filled: the year's first save writes a
   * Starting level for each level then on the board. */
  var SKILL_WHY = { start: 'Starting level', you: 'You', work: 'Learned by working' }, SKILL_TAB = 'Skill Changes';
  function skillChangeOf(r) {
    return { student: str(r['Student Key']), group: str(r['Role Group']), from: normLevel(r.From), to: normLevel(r.To), when: str(r.When).replace(' ', 'T').slice(0, 16), why: str(r.Why), year: str(r['School Year']) };
  }
  /** Did this row move a level up? A Starting level never does; none → Novice does. */
  function skillMovedUp(c) { return c.why !== SKILL_WHY.start && levelRank(c.to) > levelRank(c.from); }
  /** The rows the next save adds to Skill Changes: each active student's level on each board position against the last row this school
   * year (none yet this year: every level then on the board is a Starting level). rows: Skill Changes (any years; only `year`'s count).
   * Levels only (Open and Unavailable aren't levels; a closed position keeps its level). → [row] (none when nothing changed). */
  function skillChangeRows(M, SK, rows, now, year) {
    year = str(year || M.year); now = str(now).replace(' ', 'T').slice(0, 19);
    var last = {}, started = false;
    (rows || []).map(skillChangeOf).filter(function (c) { return c.year === year && c.student && c.group; })
      .sort(function (a, b) { return a.when.localeCompare(b.when); })
      .forEach(function (c) {
        started = true; var k = c.student + '|' + c.group;
        if (c.why === SKILL_WHY.start && Object.prototype.hasOwnProperty.call(last, k)) return;  // bug-check: a second tab's late Starting level never undoes a change
        last[k] = c.to;
      });
    var out = [];
    M.students.filter(function (s) { return s.active; }).forEach(function (st) {
      var S = SK.byStudent[st.key]; if (!S) return;
      (SK.order || []).forEach(function (g) {
        var gi = S.groups[g]; if (!gi) return;
        var to = levelRank(gi.level) > 0 ? normLevel(gi.level) : '', k = st.key + '|' + g, from = Object.prototype.hasOwnProperty.call(last, k) ? last[k] : '';
        if (to === from || (!started && !to)) return;
        var why = !started ? SKILL_WHY.start : gi.pinned || (gi.stored && normLevel(gi.stored) === to && gi.source === 'You') || levelRank(to) < levelRank(from) ? SKILL_WHY.you : SKILL_WHY.work;
        out.push({ 'Student Key': st.key, 'Role Group': g, From: started ? from : '', To: to, When: now, Why: why, 'School Year': year });
      });
    });
    return out;
  }
  /** Ready to lead (3272): Advanced on a position that has a lead role (Setup › Roles › Lead), active students only. For your screen only.
   * → [{ student, group }] by name, then the board's order. */
  function readyToLead(M, SK) {
    var leads = {}; (M.roles || []).forEach(function (r) { if (r.lead && r.active !== false) leads[skillGroupOf(M, r.group)] = 1; });
    var out = [];
    M.students.filter(function (s) { return s.active; }).slice().sort(function (a, b) { return str(a.name).localeCompare(str(b.name)); }).forEach(function (st) {
      var S = SK.byStudent[st.key]; if (!S) return;
      (SK.order || []).forEach(function (g) { var gi = S.groups[g]; if (gi && leads[g] && normLevel(gi.level) === 'Advanced') out.push({ student: st.key, group: g }); });
    });
    return out;
  }
  /** 2.53.0 (R-79): the Crew form's skills check-in next to the board. Each answer as a level (Haven't tried it = none, Still learning =
   * Novice, Comfortable = Intermediate, Could teach it = Advanced) against the board's level. diff: 1 says higher, -1 says lower, 0 the same.
   * → { groups, cells: { 'student|group': { says, interest, sayRank, boardRank, diff } }, answered: [keys], missing: [keys], by: { group: { n, higher, same, lower, says: [4], board: [4], want, not } } } */
  function checkinCompare(M, SK) {
    var groups = (SK.order || []).slice(), cells = {}, by = {}, answered = [], missing = [];
    groups.forEach(function (g) { by[g] = { n: 0, higher: 0, same: 0, lower: 0, says: [0, 0, 0, 0], board: [0, 0, 0, 0], want: 0, not: 0 }; });
    M.students.filter(function (s) { return s.active; }).forEach(function (st) {
      var mine = M.selfReports[st.key] || {}, S = SK.byStudent[st.key], any = false;
      groups.forEach(function (g) {
        var sr = mine[g], gi = S && S.groups[g]; if (!sr || !gi) return;
        var r = selfRank(sr.answer); if (r < 0) return;
        any = true;
        var b = levelRank(gi.closed ? '' : gi.level), d = r > b ? 1 : r < b ? -1 : 0, x = by[g];
        cells[st.key + '|' + g] = { says: sr.answer, interest: sr.interest, sayRank: r, boardRank: b, diff: d };
        x.n++; x.says[r]++; x.board[b]++; if (d > 0) x.higher++; else if (d < 0) x.lower++; else x.same++;
        if (sr.interest === SELF_INTEREST[0]) x.want++; else if (sr.interest === SELF_INTEREST[2]) x.not++;
      });
      (any ? answered : missing).push(st.key);
    });
    return { groups: groups, cells: cells, answered: answered, missing: missing, by: by };
  }
  /** A notice keeps its ID while it says the same thing, so marking it read or removed sticks; a new
   * level raised or a new position to learn is a new notice. */
  function noticeId(n) {
    var withGroup = ['learn', 'tryLive', 'self', 'raised'].indexOf(n.kind) >= 0;
    return n.kind + '|' + n.student + (withGroup ? '|' + n.group : '') + (n.kind === 'raised' ? '|' + (/ is now (\w+) on /.exec(n.text) || [])[1] : '');
  }
  /** Notices still waiting on you: act-level, not marked read, not removed (the red badge). */
  function unreadNotices(SK) { return SK.notices.filter(function (n) { return n.level === 'act' && !n.state; }); }
  /** 2.121.0 (R-134 part 1): the kinds of skill notice, in Crews › Skills › Skill notices' order, with their titles and the line under them
   * (moved here from the view word for word). act: something to do (blue count, Find a shift). */
  var NOTICE_KINDS = [['training', 'Missed training', 'No training, scrimmage or camera hours yet. A camera assistant shift comes first; it counts as shadowing the cameras.'],
    ['senior', 'Seniors in year 1: positions still to try', 'They have one year to try everything. Low-stakes shifts (event types you mark Yes in Settings › Crews › Event types) are where auto-fill gives them the chance.'],
    ['tryLive', 'Ready for a first live shift', 'They have shadowed enough. Schedule them in the role with someone experienced nearby.'],
    ['learn', 'Ready to learn a new position', 'The position just opened for them. Plan shadow shifts first where the rule asks for them (Schedule › an assistant slot › Shadow).'],
    ['self', 'Self-report vs. experience', 'What students said in the check-in form differs from what they have logged.'],
    ['rotation', 'Camera rotation (year 1)', 'Year 1s work every camera before other positions open.'],
    ['rotationDone', 'Camera rotation finished', ''],
    ['raised', 'Raised automatically from experience', 'These levels went up on their own. Pin a level in the Skills board if you disagree.']];
  var NOTICE_SHORT = { training: 'Missed training', senior: 'Senior, still to try', tryLive: 'Ready to go live', learn: 'Ready to learn', self: 'Self-report', rotation: 'Camera rotation', rotationDone: 'Cameras done', raised: 'Raised' };
  function noticeAct(kind) { return kind === 'tryLive' || kind === 'learn' || kind === 'senior' || kind === 'training'; }
  /** 2.121.0 (R-134 part 1, his Nov 11 notes line 82): Skill notices in groups. by: 'kind' (today's groups and order), 'student' (one per
   * student, by name) or 'position' (one per position, in the Skills board's order; a notice with no position goes under Other).
   * Removed notices are in no group. → [{ key, title, sub, list (unread first), fresh, total, act, kinds: [[short word, n]] }] */
  function noticeGroups(SK, M, by) {
    var live = (SK.notices || []).filter(function (n) { return n.state !== 'Removed'; }), groups = [], at = Object.create(null), other = null;
    var add = function (key, title, sub) { var g = { key: key, title: title, sub: sub, list: [], fresh: 0, total: 0, act: false, kinds: [] }; if (key !== null) at[key] = g; groups.push(g); return g; };
    if (by === 'student') {
      var nm = function (k) { var s = M && M.studentByKey && M.studentByKey[k]; return String((s && s.name) || k); };
      live.map(function (n) { return n.student; }).filter(function (k, i, a) { return k && a.indexOf(k) === i; })
        .sort(function (a, b) { return nm(a).localeCompare(nm(b)) || String(a).localeCompare(String(b)); })
        .forEach(function (k) { add(k, nm(k), ''); });
    } else if (by === 'position') {
      (SK.order || []).forEach(function (g) { add(g, g, ''); });
    } else NOTICE_KINDS.forEach(function (k) { add(k[0], k[1], k[2]); });
    live.forEach(function (n) {
      var key = by === 'student' ? n.student : by === 'position' ? (SK.assistOf && Object.prototype.hasOwnProperty.call(SK.assistOf, n.group) && SK.assistOf[n.group]) || n.group : n.kind, g = key === undefined || key === null ? null : at[key];  // an assistant seat's notice under its main position (as skillInfo reads it)
      if (!g) { if (!other) { other = add(null, 'Other', ''); other.key = ''; } g = other; }  // kept apart from any real name (a position called Other)
      g.list.push(n);
    });
    var KO = {}; NOTICE_KINDS.forEach(function (k, i) { KO[k[0]] = i; });
    return groups.filter(function (g) { return g.list.length; }).map(function (g) {
      g.list = g.list.filter(function (n) { return !n.state; }).concat(g.list.filter(function (n) { return n.state; }));
      g.total = g.list.length; g.fresh = g.list.filter(function (n) { return !n.state; }).length;
      g.act = g.list.some(function (n) { return !n.state && noticeAct(n.kind); });
      if (by === 'student' || by === 'position') {
        var c = {}; g.list.forEach(function (n) { c[n.kind] = (c[n.kind] || 0) + 1; });
        g.kinds = Object.keys(c).sort(function (a, b) { return (a in KO ? KO[a] : 99) - (b in KO ? KO[b] : 99); }).map(function (k) { return [NOTICE_SHORT[k] || k, c[k]]; });
      }
      return g;
    });
  }
  /** Attendance for one student, for a month or the whole year (blank month). */
  function attendanceFor(M, studentKey, month) {
    var r = { present: 0, late: 0, absent: 0, excused: 0, recorded: 0 };
    Object.keys(M.attendance).forEach(function (k) {
      var p = k.split('|'); if (p[1] !== studentKey) return;
      var sh = M.shiftByKey[p[0]]; if (!sh || (month && sh.month !== month)) return;
      var s = str(M.attendance[k].Status); r.recorded++;
      if (s === 'Present') r.present++; else if (s === 'Late' || s === 'Left early') r.late++; else if (s === 'Absent') r.absent++; else if (s === 'Excused') r.excused++;
    });
    r.score = r.recorded - r.excused > 0 ? round2((r.present + r.late * 0.5) / (r.recorded - r.excused)) : null;  // 2.27.1 bug-check: only Excused = no score, not 0%
    return r;
  }
  function skillInfo(SK, stuKey, group) { var s = SK && SK.byStudent[stuKey]; if (!s) return null; var g = (SK.assistOf && SK.assistOf[group]) || group; return s.groups[g] || null; }  // 2.53.0 (R-79): an assistant seat reads its main position
  /** Learning-role shadow picks for a shift: assistants (and anyone else without a shadow yet) who
   * still need shadow time in a role that is on this crew. Replay and Director come first. */
  function shadowSuggestions(M, SK, sh, crew, runCount) {
    var out = [], used = {}, taken = {};
    var onCrew = {}; crew.forEach(function (c) { onCrew[c.role] = c.student; if (c.shadow) used[c.shadow] = 1; });  // one watcher per position
    var list = crew.filter(function (c) { return !isTrainRole(c.role); }).sort(function (a, b) {
      var ra = M.roleByKey[a.role], rb = M.roleByKey[b.role];
      var pa = /assistant/i.test(ra ? ra.group : '') ? 0 : 1, pb = /assistant/i.test(rb ? rb.group : '') ? 0 : 1;
      return pa - pb || (ra ? ra.fill : 99) - (rb ? rb.fill : 99);
    });
    // 1281 (2.43.0 bug-check): first, each junior Auto-fill pulled to watch a position gets that one if its seat is free; then everyone as before
    var tryOne = function (c, only) {
      if (c.shadow || (taken && taken[c.student])) return;
      var role = M.roleByKey[c.role]; if (!role || role.lead) return;
      if (!/assistant/i.test(role.group)) return;  // shadowing happens from assistant positions
      var S = SK.byStudent[c.student]; if (!S) return;
      var best = null;
      Object.keys(S.groups).forEach(function (g) {
        var gi = S.groups[g], rule = gi.rule; if (only && g !== only) return;
        if (!gi.unlocked || rule.priority <= 0 || levelRank(gi.level) >= 2 || gi.interest === SELF_INTEREST[2]) return;
        if (rule.shadowFrom.length) return;  // learned from its own slot (Camera 5 Assistant → Camera 5), never from another assistant
        var extra = runCount ? runCount[c.student + '|' + g] || 0 : 0;
        if (gi.shadowN + gi.plannedShadow + extra >= Math.max(rule.shadowsFirst, 1)) return;
        var target = sh.needed.filter(function (k) { var r = M.roleByKey[k]; return r && r.group === g && onCrew[k] && onCrew[k] !== c.student && !used[k]; })[0];
        if (!target) return;
        var host = skillInfo(SK, onCrew[target], g);
        var p = rule.priority * 10 + (gi.interest === SELF_INTEREST[0] ? 5 : 0) + (host && levelRank(host.level) >= 3 ? 3 : 0) - gi.shadowN;
        if (!best || p > best.p) best = { p: p, role: target, group: g, gi: gi, host: onCrew[target] };
      });
      if (!best) return;
      used[best.role] = 1; taken[c.student] = 1;  // one shadow per student per shift, even on two assistant slots
      if (runCount) runCount[c.student + '|' + best.group] = (runCount[c.student + '|' + best.group] || 0) + 1;
      out.push({ shift: sh.key, assignment: c.key || '', student: c.student, fromRole: c.role, role: best.role, host: best.host,
        why: ['Shadow ' + best.group + ' (' + (best.gi.shadowN ? best.gi.shadowN + ' of ' : '0 of ') + Math.max(best.gi.rule.shadowsFirst, 1) + ' shadow shifts so far)'] });
    };
    list.forEach(function (c) { if (c.want) tryOne(c, c.want); });
    list.forEach(function (c) { tryOne(c, ''); });
    return out;
  }

  /* ------------------------------------------------------------------ attention lists */
  /** Problems with scheduled people: availability, double-booking, caps, inactive, unneeded roles. */
  function conflicts(M, opts) {
    opts = opts || {};
    var out = [], cap = Math.max(0, num(M.settings['Daily Hours Cap']) || 0);  // 2.49.1: a cap of 0 or less is no cap
    M.assignments.forEach(function (a) {
      var sh = M.shiftByKey[a.shift], st = M.studentByKey[a.student];
      if (!sh || sh.cancelled || (opts.month && sh.month !== opts.month)) return;
      if (opts.upcomingOnly && !notOver(M, sh)) return;  // 2.11.0: a past shift with no times counts as over once its day is
      var base = { assignment: a.key, shift: sh.key, role: a.role, student: a.student };
      if (!st) { out.push(Object.assign({ kind: 'unknown', level: 'error', text: 'Unknown student ' + a.student }, base)); return; }
      // Someone who worked a shift and left the program later is history, not a problem: only upcoming shifts count.
      if (!st.active && notOver(M, sh)) out.push(Object.assign({ kind: 'inactive', level: 'error', text: st.name + ' is ' + st.status.toLowerCase() }, base));
      var av = availability(M, a.student, sh.key);
      if (av.code !== 'A') {
        var rev = M.reviews[a.student + '|' + sh.key];
        var reviewed = rev && str(rev['Reviewed Answer']) === av.answer;
        out.push(Object.assign({ kind: av.code === 'N' ? 'unavailable' : 'noresponse', level: av.code === 'N' ? 'error' : 'warn',
          text: av.code === 'N' ? 'Not available' + (av.source === 'override' ? ' (reported)' : '') : (av.source === 'stale' ? (av.was ? 'Answered before its date or time changed' : 'Answered before shift was added') : 'No response'),
          reviewed: !!reviewed, decision: reviewed ? str(rev.Decision) : '', answer: av.answer }, base));
      }
      if (sh.mode !== 'Everyone' && sh.needed.indexOf(a.role) < 0) out.push(Object.assign({ kind: 'unneeded', level: 'warn', text: roleName(M, a.role) + ' is not part of this crew' }, base));
    });
    // Double-booking and daily caps are per student per shift (not per role).
    var seen = {};
    M.assignments.forEach(function (a) {
      var sh = M.shiftByKey[a.shift]; if (!sh || sh.cancelled || seen[a.student + sh.key]) return; seen[a.student + sh.key] = 1;
      if (opts.month && sh.month !== opts.month) return;
      if (opts.upcomingOnly && !notOver(M, sh)) return;  // 2.19.1 (QA): over is over for overlaps, caps and doubles too
      var c = clashes(M, a.student, sh), st = M.studentByKey[a.student];
      var name = st ? st.name : a.student;
      c.overlap.forEach(function (o) { if (o.key > sh.key) out.push({ kind: 'overlap', level: 'error', shift: sh.key, student: a.student, role: a.role, assignment: a.key, other: o.key, text: name + ' is on two overlapping shifts (' + o.label + ')' }); });
      c.backToBack.forEach(function (o) { if (o.key > sh.key) out.push({ kind: 'backtoback', level: 'info', shift: sh.key, student: a.student, role: a.role, assignment: a.key, other: o.key, text: name + ' works back to back at ' + sh.event.venue + ' (' + o.label + ')' }); });  // 2.36.0 (R-49): a quiet note, not a problem
      // 2.43.0 bug-check: the day's hours with every back-to-back pair's shared time counted once (not only pairs with this shift)
      var dayL = [sh].concat(c.sameDay), dayT = round2(dayL.reduce(function (t, x) { return t + x.hours; }, 0) - b2bShared(dayL));
      if (cap && dayT > cap && !c.overlap.length) {
        var first = dayL.slice().sort(function (x, y) { return x.start.localeCompare(y.start); })[0];
        if (first.key === sh.key) out.push({ kind: 'daycap', level: 'warn', shift: sh.key, student: a.student, role: a.role, assignment: a.key, text: name + ' works ' + fmtHours(dayT) + ' on ' + fmtDate(sh.date) + ' (cap ' + cap + 'h)' });
      }
      // 2.19.1 (QA): a student who ticked "both shifts" on the form asked for this double (auto-fill allows it too).
      if (st && st.doubles === 'No' && c.sameDay.length && !availability(M, a.student, sh.key).double && !c.sameDay.some(function (o) { return availability(M, a.student, o.key).double; })) out.push({ kind: 'double', level: 'warn', shift: sh.key, student: a.student, role: a.role, assignment: a.key, text: name + ' asked not to work doubles' });
    });
    // 2.43.0 (1268): a slot Auto-fill filled counting on planned progress, when a shift it counted on is cancelled, the student is no
    // longer on it, or it's over and they weren't there (Absent, Excused, no hours credited).
    M.assignments.forEach(function (a) {
      var sh = M.shiftByKey[a.shift]; if (!sh || sh.cancelled || !notOver(M, sh) || a.notes.indexOf(PLAN_NOTE) < 0) return;
      if (opts.month && sh.month !== opts.month) return;
      // 2.43.0 bug-check: the shift keys are the last [SH…] in Notes, wherever you add words after them
      var m = null, mm, reK = /\[(SH[^\]]*)\]/g; while ((mm = reK.exec(a.notes))) m = mm;
      var g = /Counts on (.+?) planned before it/.exec(a.notes); if (!m) return;
      var st = M.studentByKey[a.student], name = st ? st.name : a.student, bad = [];
      m[1].split(',').map(str).filter(Boolean).forEach(function (k) {
        var b = M.shiftByKey[k];
        if (!b || b.cancelled) bad.push(b ? fmtDate(b.date) + ' was cancelled' : 'a shift was deleted');
        else if (!(b.start && sh.start && b.start < sh.start)) bad.push(fmtDate(b.date) + ' is no longer before it');  // 2.43.0 bug-check: moved later
        else if (!planBasis(M, a.student, k, g ? g[1] : '')) bad.push('no longer ' + (g ? 'on or shadowing ' + g[1] + ' ' : 'on ') + fmtDate(b.date));
        else if (b.end && b.end <= M.now && !(credit(M, b, a.student).hours > 0)) bad.push('missed ' + fmtDate(b.date));
      });
      if (bad.length) out.push({ kind: 'planmissed', level: 'warn', shift: sh.key, student: a.student, role: a.role, assignment: a.key,
        text: name + ' is on ' + roleName(M, a.role) + ' counting on ' + (g ? g[1] : 'experience') + ' before it, but ' + bad.join(', ') });
    });
    M.students.forEach(function (st) {
      if (!st.cap) return;
      Object.keys((M.hoursByStudent[st.key] || {}).months || {}).forEach(function (mo) {
        if (opts.month && mo !== opts.month) return;
        var h = hoursIn(M, st.key, mo);
        if (h > st.cap) out.push({ kind: 'monthcap', level: 'warn', student: st.key, month: mo, text: st.name + ' has ' + fmtHours(h) + ' in ' + fmtMonth(mo) + ' (cap ' + st.cap + 'h)' });
      });
    });
    return out;
  }
  /** 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 8): the availability conflicts still waiting for a decision, in the order
   * Crews › Availability › Needs a decision lists them (said no first, then no answer; each by shift start). opts as conflicts. */
  function openConflicts(M, opts) {
    return conflicts(M, opts).filter(function (c) { return (c.kind === 'unavailable' || c.kind === 'noresponse') && !c.reviewed; })
      .sort(function (a, b) { return (a.kind === 'unavailable' ? 0 : 1) - (b.kind === 'unavailable' ? 0 : 1) || str(M.shiftByKey[a.shift].start).localeCompare(str(M.shiftByKey[b.shift].start)); });
  }
  /** 2.94.0 (2349; DESIGN.md › Job chains, 14): the crew shifts whose attendance is still to record, oldest first: over (their day has
   * come), not cancelled, not a past year's event or a game filmed on its own, with someone on the crew not marked. Returns shifts. */
  function attendanceToRecord(M, today) {
    today = str(today || str(M.now).slice(0, 10));
    return M.shifts.filter(function (sh) {
      if (sh.cancelled || !sh.date || sh.event.independent || sh.event.old || !attendanceOpen(sh, today, false) || notOver(M, sh)) return false;
      return attendanceCount(M, sh).rest.length > 0;
    }).sort(function (a, b) { return str(a.start).localeCompare(str(b.start)) || str(a.key).localeCompare(str(b.key)); });
  }
  function coverage(M, sh) {
    if (sh.mode === 'Everyone') { var n = crewOf(M, sh).length; return { filled: n, needed: n, open: 0, pct: 1 }; }
    var s = slotsFor(M, sh), filled = sh.needed.filter(function (k) { return s[k]; }).length;
    return { filled: filled, needed: sh.needed.length, open: sh.needed.length - filled, pct: sh.needed.length ? filled / sh.needed.length : 1 };
  }

  /* ------------------------------------------------------------------ sign-ups (2.9.0, R-03)
   * Did enough students say Yes for this shift? Active students who are Available (their form answer, or one you
   * recorded) against the crew's positions: fewer is short, the same number is no backup. Only upcoming, confirmed
   * shifts; a shift nobody was asked about yet (not on a form, no answers) says so instead. */
  function signups(M, sh) {
    var out = { level: '', yes: 0, positions: 0, short: 0, noAnswer: 0, notAnswered: [], text: '' };
    if (!sh || sh.cancelled || sh.mode === 'Everyone' || !sh.needed.length || (sh.end ? sh.end <= M.now : sh.date < M.now.slice(0, 10)) || sh.event.tentative) return out;
    var yes = 0, asked = Object.prototype.hasOwnProperty.call(M.questionAdded, sh.key);  // on a form (its Added At can be blank: migrated questions)
    M.students.forEach(function (st) {
      if (!st.active) return;
      var a = availability(M, st.key, sh.key);
      if (a.code === 'A') yes++;
      else if (a.code === 'R') out.notAnswered.push(st.key);
      if (a.source !== 'none') asked = true;
    });
    out.positions = sh.needed.length; out.yes = yes; out.noAnswer = out.notAnswered.length;
    if (!asked) { out.level = 'notAsked'; out.text = 'Not on a form yet'; return out; }
    out.short = Math.max(0, out.positions - yes);
    // 2.9.1 (decision 205): how many spare Yes answers you want: the event type's Backups wanted, else Setup › Preferences (default 1).
    out.want = backupsWanted(M, sh); out.spare = Math.max(0, yes - out.positions);
    out.level = yes < out.positions ? 'short' : out.spare < out.want ? 'nobackup' : 'ok';
    out.text = out.level === 'short' ? 'Short by ' + out.short : out.level === 'nobackup' ? (out.spare ? out.spare + ' of ' + out.want + ' backups' : 'No backup') : yes + ' said yes';
    return out;
  }
  /** Spare Yes answers wanted for a shift (2.9.1): its event type's Backups Wanted, else Settings › Sign-up Backups Wanted, else 1. */
  function backupsWanted(M, sh) {
    var t = sh && sh.event && sh.event.typeRule && sh.event.typeRule.backups;
    if (t !== null && t !== undefined) return t;
    var s = num((M.settings || {})['Sign-up Backups Wanted']);
    return s === null ? 1 : Math.max(0, Math.min(20, Math.round(s)));
  }
  /** Upcoming shifts that need sign-ups (short or no backup), in date order; opts.month limits it to one month. */
  function signupWarnings(M, opts) {
    opts = opts || {};
    return M.shifts.filter(function (s) { return !opts.month || s.month === opts.month; })
      .map(function (s) { return { shift: s, s: signups(M, s) }; })
      .filter(function (x) { return x.s.level === 'short' || x.s.level === 'nobackup'; });
  }
