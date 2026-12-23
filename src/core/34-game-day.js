/* PiRaiders Core, part 34: Game day, one event on one phone page. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* The page shows what the night needs now and nothing else, so these rules say which event it is, which part of the night, what is left and
   * where the run of show is. Attendance, hours, media, gear and notes keep their own rules and rows: nothing here is stored anywhere new.
   * A problem and a note for next time are Scratch Pad notes on the event, with a tag each. */
  var GAME_PROBLEM_TAG = 'problem', GAME_NEXT_TAG = 'next-time', GAME_BACK_DAYS = 3, GAME_GEAR_DAYS = 14;
  /** An event's night: { call, start, done } (date and time, '' when not known), over its shifts that aren't cancelled. Shifts on another day
   * (a setup the day before) are a night of their own on that day, until they end; the rest of the time it is the event's own day. */
  function gameTimes(ev, now) {
    now = str(now).slice(0, 16);
    var live = ((ev && ev.shifts) || []).filter(function (s) { return !s.cancelled; }), dayOf_ = function (s) { return str(s.start).slice(0, 10); };
    var other = live.filter(function (s) { return isDT(s.start) && dayOf_(s) !== ev.date && dayOf_(s) === now.slice(0, 10) && str(s.end).slice(0, 16) > now; });
    var own = live.filter(function (s) { return dayOf_(s) === ev.date; }), use = other.length ? other : own.length ? own : live;
    var t = { call: '', start: !other.length && isDT(ev && ev.startDT) ? str(ev.startDT).slice(0, 16) : '', done: '' };
    use.forEach(function (s) {
      if (isDT(s.start) && (!t.call || s.start < t.call)) t.call = str(s.start).slice(0, 16);
      if (isDT(s.end) && s.end > t.done) t.done = str(s.end).slice(0, 16);
    });
    if (!t.start) t.start = t.call;
    return t;
  }
  /** 'before' (not crew call yet), 'pre' (call to the start), 'live' (started), 'after'. With no times the day decides. */
  function gamePhase(ev, now) {
    var t = gameTimes(ev, now), day = str(now).slice(0, 10); now = str(now).slice(0, 16);
    if (!t.call || !t.done) return ev.date > day ? 'before' : ev.date < day ? 'after' : 'live';
    return now >= t.done ? 'after' : now < t.call ? 'before' : now < t.start ? 'pre' : 'live';
  }
  /** Everyone who worked a shift: its crew, and the helpers credited on it who aren't on the crew. { student: their roles ([] for a helper) }. */
  function gameWorkers(M, s) {
    var on = Object.assign({}, studentsOnShift(M, s));
    Object.keys(M.attendance).forEach(function (id) {
      var k = id.slice(s.key.length + 1); if (id.indexOf(s.key + '|') !== 0 || on[k] || !M.studentByKey[k]) return;
      if (credit(M, s, k).hours > 0) on[k] = [];
    });
    return on;
  }
  /** What is left to wrap up: marks missing on shifts that started, hours that are only a guess (Left early with no time), crew gear not looked over. */
  function gameLeft(M, ev, now) {
    now = str(now || M.now).slice(0, 16);
    var out = { att: 0, marked: 0, total: 0, unsure: 0, hours: 0, people: 0, gear: 0, gearTotal: 0, any: false }, seen = {};
    (ev.shifts || []).forEach(function (s) {
      if (s.cancelled || !attendanceOpen(s, now.slice(0, 10), false)) return;
      var c = attendanceCount(M, s); out.marked += c.marked; out.total += c.total; if (str(s.start).slice(0, 16) <= now) out.att += c.rest.length;
      Object.keys(gameWorkers(M, s)).forEach(function (k) {
        var cr = credit(M, s, k); if (!cr.recorded) return;
        if (cr.unsure) out.unsure++;
        if (cr.hours > 0) { out.hours = round2(out.hours + cr.hours); if (!seen[k]) { seen[k] = 1; out.people++; } }
      });
    });
    if (gamePhase(ev, now) === 'after' && isDate(ev.date)) {
      var g = invGearCheck(M, ev.key);
      if (g.total && (addDays(ev.date, GAME_GEAR_DAYS) >= now.slice(0, 10) || g.done)) { out.gearTotal = g.total; out.gear = g.total - g.done; }
    }
    out.any = out.att + out.unsure + out.gear > 0;
    return out;
  }
  /** The events the page can show, by time: crew events of the last 3 days, today's, and the next day that has one. { list, pick }: pick is the one
   * it opens on. Under way comes first; then today's next one, once its call is within 2 hours or nothing earlier today is left to wrap up; then
   * one still to wrap up; then what is next. hot: the one under way or about to be ('' when none), which takes the page over from another. */
  function gameDays(M, now) {
    now = str(now || M.now).slice(0, 16);
    var today = now.slice(0, 10), from = addDays(today, -GAME_BACK_DAYS), next = '';
    var all = (M.events || []).filter(function (e) {
      return e && !e.cancelled && !e.independent && !e.boardOnly && !e.old && isDate(e.date) && e.date >= from && (e.shifts || []).some(function (s) { return !s.cancelled; });
    }).map(function (e) { var t = gameTimes(e, now); return { ev: e, t: t, day: (t.call || e.date).slice(0, 10), phase: gamePhase(e, now) }; });
    all.forEach(function (x) { if (x.day > today && x.phase === 'before' && (!next || x.day < next)) next = x.day; });
    var list = all.filter(function (x) { return x.day <= today || x.day === next || x.phase !== 'before'; })
      .sort(function (a, b) { return (a.t.call || a.ev.date).localeCompare(b.t.call || b.ev.date) || a.ev.key.localeCompare(b.ev.key); });
    var first = function (f) { return list.filter(f)[0] || null; }, last = function (f) { return list.filter(f).pop() || null; };
    var left = function (x) { return x.phase === 'after' && gameLeft(M, x.ev, now).any; }, isToday = function (x) { return x.day === today; };
    var soon = first(function (x) { return isToday(x) && x.phase === 'before'; });
    var hot = first(function (x) { return x.phase === 'live'; }) || first(function (x) { return x.phase === 'pre'; }) ||
      (soon && soon.t.call && hoursBetween(now, soon.t.call) <= 2 ? soon : null);
    var pick = hot || last(function (x) { return isToday(x) && left(x); }) || soon || last(isToday) || last(left) || first(function (x) { return x.phase === 'before'; }) || last(function () { return true; });
    return { hot: hot ? hot.ev.key : '', list: list, pick: pick ? pick.ev.key : '' };
  }
  /** The run of show as one list of cues, and where the night is: { cues: [{ i, section, clock, time, at, seg, display, audio, len, notes, media }], cur, auto }.
   * auto = the last cue whose time of day has passed (-1 before the first). The game clock isn't known here, so from the start on he steps it:
   * pos ({ i, seg, auto }) is the cue he set, which holds until the time of day reaches a later cue than when he set it. */
  function gameCues(M, ev, now, pos) {
    now = str(now || M.now).slice(0, 16);
    var cues = [], auto = -1;
    runOfShow(M, ev, { now: now }).sections.forEach(function (s) { s.rows.forEach(function (r) {
      var m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP])M$/i.exec(str(r.time).trim()), at = m && isDate(ev.date) ? ev.date + 'T' + pad(+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) + ':' + m[2] : '';
      if (at && /^a/i.test(m[3]) && +m[1] % 12 < 6 && str(ev.startDT).slice(11, 13) >= '12') at = addDays(ev.date, 1) + at.slice(10);  // after midnight
      cues.push({ i: cues.length, section: s.name, clock: str(r.clock), time: str(r.time), at: at, seg: str(r.seg), display: str(r.display), audio: str(r.audio), len: str(r.len), notes: str(r.notes), media: r.media || '' });
    }); });
    cues.forEach(function (c) { if (c.at && c.at <= now) auto = c.i; });
    var cur = auto;
    if (pos && typeof pos.i === 'number') {
      var at = pos.i < 0 ? -1 : cues[pos.i] && cues[pos.i].seg === pos.seg ? pos.i : cues.map(function (c) { return c.seg; }).indexOf(pos.seg);  // the run of show changed since: the cue by its name
      if (pos.i < 0 || at >= 0) cur = auto > pos.auto ? Math.max(auto, at) : at;
    }
    return { cues: cues, cur: Math.min(cur, cues.length - 1), auto: auto };
  }
  /** The media to load by hand and what is wrong with it: { items: [{ kind: 'game' | 'set', key, keys, label, on }], left, warns: [text], any }. A slideshow
   * loads itself, so it isn't listed. */
  function gameMedia(M, ev, now) {
    var w = boardWork(M, ev), items = [], hidden = ev.hidden || [];
    w.buttons.forEach(function (b) { if (!b.slideshow) items.push({ kind: 'game', key: b.key, keys: b.keys.slice(), label: b.label, on: b.onBoard || w.ticked, all: w.ticked }); });
    groupWork(M, ev).forEach(function (b) { items.push({ kind: 'game', key: b.key, keys: b.keys, label: b.label, on: b.onBoard }); });  // its sport's, one tick for every game
    w.season.forEach(function (b) { items.push({ kind: 'set', key: b.key, keys: [b.key], label: b.label, on: b.loadedFor === M.year }); });
    var warns = mediaChecks(M, ev, { now: now }).filter(function (c) { return c.level === 'warn' && hidden.indexOf('media:' + c.id) < 0; }).map(function (c) { return c.text; });
    return { items: items, left: items.filter(function (x) { return !x.on; }).length, warns: warns, any: items.length + warns.length > 0 };
  }
  /** What he wrote for next time at the last event of this type before this one: { ev, notes } or null. */
  function gameLastTime(M, ev) {
    var best = null, by = {};
    (M.notes || []).forEach(function (n) {
      var e = n.tags.indexOf(GAME_NEXT_TAG) >= 0 && n.eventKey ? M.eventByKey[n.eventKey] : null;
      if (!e || e.key === ev.key || e.type !== ev.type || !isDate(e.date) || !isDate(ev.date) || str(e.startDT || e.date) >= str(ev.startDT || ev.date)) return;
      (by[e.key] = by[e.key] || []).push(n); if (!best || str(e.startDT || e.date) > str(best.startDT || best.date)) best = e;
    });
    return best ? { ev: best, notes: by[best.key] } : null;
  }
