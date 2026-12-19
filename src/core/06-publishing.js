/* PiRaiders Core, part 06: publishing, the change notice, cover a shift after posting (R-07). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ publishing */
  function snapshot(M, month) {
    return { month: month, roles: M.roles.filter(function (r) { return r.active; }).map(function (r) { return r.key; }),
      shifts: M.shifts.filter(function (s) { return s.month === month; }).map(function (s) {
        var cells = {};
        crewOf(M, s).forEach(function (a) { if (s.mode === 'Everyone') cells[(isTrainRole(a.role) ? 'TRAIN' : a.role) + ':' + a.student] = a.student; else cells[a.role] = a.student; });  // 2.36.0 bug-check: Trainee ↔ Training assistant isn't a crew change
        // 2.19.1 (QA): the posted table shows the venue and the other team, so the notice watches them (and the name) too.
        return { key: s.key, label: s.label, date: s.date, work: s.start && s.end ? s.start + '/' + s.end : '', cancelled: s.cancelled, cells: cells, venue: s.event.venue, opp: s.event.away, name: s.event.name };
      }) };
  }
  /** Changes between a stored snapshot and now. */
  function diffSnapshots(prev, cur, M) {
    var out = [], before = {}, after = {}, hidePost = M && M.settings ? postHidden(M.settings) : {}, POST_OF = { Venue: 'Venue', 'Other team': 'Opponent' };  // 2.32.0 bug-check: the card always shows the name, so a rename is always news  // 2.27.1 bug-check: a row you hide in the post is no change to announce
    if (typeof prev === 'string') { try { prev = JSON.parse(prev); } catch (e) { prev = null; } }  // 2.28.0 bug-check: a snapshot read as text
    (prev && prev.shifts || []).forEach(function (s) { if (s && s.key) before[s.key] = Object.assign({}, s, { cells: s.cells || {} }); });
    (cur.shifts || []).forEach(function (s) { if (s && s.key) after[s.key] = s; });
    var name = function (k) { return k ? ((M && M.studentByKey[k]) ? M.studentByKey[k].name : k) : ''; };
    Object.keys(Object.assign({}, before, after)).forEach(function (k) {
      var a = before[k], b = after[k], s = b || a;
      // R-169 part 1 (Nov 13, his words: "events that are already in motion or are passed"): once the event is under way (its first
      // shift has started) or over, nothing on it is news: no time, cancellation, detail, added or removed shift, or crew line.
      if (M && M.now && overForNotice(M, k, s)) return;
      if (!a) { out.push({ shift: k, kind: 'Shift added', label: s.label, date: s.date }); }
      else if (!b) { out.push({ shift: k, kind: 'Shift removed', label: s.label, date: s.date }); return; }
      else {
        if (!a.cancelled && b.cancelled) out.push({ shift: k, kind: 'Cancelled', label: s.label, date: s.date });
        if (a.cancelled && !b.cancelled) out.push({ shift: k, kind: 'Reinstated', label: s.label, date: s.date });
        if (a.cancelled && b.cancelled) return;  // still cancelled: later edits to it are nobody's news
        if (a.work && b.work && a.work !== '/' && b.work !== '/' && a.work !== b.work) out.push({ shift: k, kind: 'Time changed', label: s.label, date: s.date, from: a.work, to: b.work });
        // Older snapshots have no details: they never count as a change.
        [['name', 'Name'], ['venue', 'Venue'], ['opp', 'Other team']].forEach(function (f) {
          if (hidePost[POST_OF[f[1]]]) return;
          if (a[f[0]] !== undefined && b[f[0]] !== undefined && str(a[f[0]]) !== str(b[f[0]])) out.push({ shift: k, kind: 'Details changed', field: f[1], label: s.label, date: s.date, from: str(a[f[0]]), to: str(b[f[0]]) });
        });
      }
      // 2.95.4 (R-139, decision 2460): once a shift has started, crew swaps on it are worked out on the spot: no change to announce.
      // A cancellation or a time change (above) still counts.
      var live = M && M.shiftByKey && M.now && M.shiftByKey[k];
      if (a && b && live && shiftStarted(M, live)) return;
      var roles = Object.keys(Object.assign({}, a ? a.cells : {}, b ? b.cells : {}));
      roles.forEach(function (r) {
        var x = a ? a.cells[r] || '' : '', y = b ? b.cells[r] || '' : '';
        if (x !== y) out.push({ shift: k, role: r.split(':')[0], kind: !x ? 'Added' : !y ? 'Removed' : 'Replaced', label: s.label, date: s.date, from: name(x), to: name(y), fromKey: x, toKey: y });
      });
    });
    return out.sort(function (x, y) { return (x.date || '').localeCompare(y.date || '') || (x.role || '').localeCompare(y.role || ''); });
  }
  /** B-22 (decision 2484): the changes made after `at` (when the students' change emails went out), so step 3 offers an email only
   * for those. An item counts when a row behind it was saved after `at`: an assignment on its shift for that role and those students,
   * or its shift or event row. An item nothing dates (a row gone) counts, so a change is never missed; nothing is sent by itself. */
  function noticeAfter(M, diff, at) {
    var t = str(at).replace(' ', 'T').slice(0, 19), db = (M && M.db) || {};
    if (!t) return (diff || []).slice();
    var later = function (r) { return !!r && str(r['Updated At']).replace(' ', 'T').slice(0, 19) > t; };
    var shiftRow = {}, evRow = {}, asg = {};
    (db.Shifts || []).forEach(function (r) { shiftRow[str(r['Shift Key'])] = r; });
    (db.Events || []).forEach(function (r) { evRow[str(r['Event Key'])] = r; });
    (db.Assignments || []).forEach(function (r) { var k = str(r['Shift Key']); (asg[k] = asg[k] || []).push(r); });
    return (diff || []).filter(function (d) {
      var sr = shiftRow[d.shift], er = sr ? evRow[str(sr['Event Key'])] : null;
      if (d.role) {
        var who = [d.fromKey, d.toKey].filter(Boolean), rows = (asg[d.shift] || []).filter(function (r) {
          var rk = str(r['Role Key']); return who.indexOf(str(r['Student Key'])) >= 0 && (rk === d.role || (d.role === 'TRAIN' && isTrainRole(rk)));
        });
        return !rows.length || rows.some(later);
      }
      return !sr || later(sr) || later(er);
    });
  }
  /* ---- 2.28.0 (R-07, decisions 839–852): cover a shift after posting */
  var COVER_MARK = 'Taken off after posting';  // the start of an Availability Overrides note the cover question writes (842)
  var COVER_NOTE = 'Covers for ';              // the start of a cover's Assignments › Notes (850)
  /** The latest Published post of a month (this school year), or null. */
  function latestPost(M, month) {
    var pubs = (M.db.Publications || []).filter(function (p) { return str(p.Month) === month && str(p.Kind) === 'Published' && (!str(p['School Year']) || str(p['School Year']) === M.year); })
      .sort(function (a, b) { return (num(b.Version) || 0) - (num(a.Version) || 0) || str(b['Recorded At']).localeCompare(str(a['Recorded At'])); });  // bug-check: a tie goes to the later post
    return pubs[0] || null;
  }
  function postSnap(p) { var s = p && p.Snapshot; if (typeof s === 'string') { try { s = JSON.parse(s); } catch (e) { s = null; } } return s && s.shifts ? s : null; }
  /** Has the shift started? (A shift with no times: from its day on.) */
  function shiftStarted(M, sh) { return sh.start ? sh.start <= str(M.now).slice(0, 16) : sh.date <= dayOf(M.now); }
  /** R-169 part 1: is the event under way or over? Its first shift has started (a cancelled shift counts only when every one is
   * cancelled); an event with no shifts, from its day. */
  function eventUnderWay(M, ev) {
    if (!ev) return false;
    var sh = (ev.shifts || []).filter(function (x) { return !x.cancelled; });
    if (!sh.length) sh = ev.shifts || [];
    if (!sh.length) return !!ev.date && ev.date <= dayOf(M.now);
    return sh.some(function (x) { return shiftStarted(M, x); });
  }
  /** R-164 part 2 (decision 3696): the crew events on the air now: today, not cancelled, not Independent (Board only events live in
   * M.boardEvents, never here), between the first live shift's crew call and the last one's done time (the under-way rule above, closed
   * at the done time). Shifts with no times don't count. `now` "YYYY-MM-DDTHH:MM…" (defaults to M.now). → events, earliest call first. */
  function liveEvents(M, now) {
    var t = str(now || M.now).slice(0, 16), day = t.slice(0, 10), out = [];
    (M.events || []).forEach(function (ev) {
      if (!ev || ev.cancelled || ev.independent || ev.boardOnly) return;
      var sh = (ev.shifts || []).filter(function (x) { return !x.cancelled && x.start && x.end && (dayOf(x.start) === day || dayOf(x.end) === day || (dayOf(x.start) < day && dayOf(x.end) > day)); });
      if (!sh.length) return;
      var call = sh.reduce(function (a, x) { return x.start < a ? x.start : a; }, sh[0].start).slice(0, 16);
      var done = sh.reduce(function (a, x) { return x.end > a ? x.end : a; }, sh[0].end).slice(0, 16);
      if (call <= t && t < done) out.push({ ev: ev, call: call, done: done });
    });
    return out.sort(function (a, b) { return a.call < b.call ? -1 : a.call > b.call ? 1 : 0; }).map(function (x) { return x.ev; });
  }
  /** R-169 part 1: a change on this shift is no news: its event is under way or over; a shift gone now, by its snapshot's day (before today). */
  function overForNotice(M, key, snap) {
    var live = M.shiftByKey && M.shiftByKey[key];
    if (live) return eventUnderWay(M, live.event);
    return !!(snap && snap.date) && str(snap.date).slice(0, 10) < dayOf(M.now);
  }
  /** Was this student on this shift in the last post for its month, and the shift hasn't started (839, 845)? → { month, version, at, roles } or null.
   * A cover of a posted name counts too, so a sub for the sub asks the same question (844). */
  function postedOn(M, shiftKey, studentKey) {
    var sh = M.shiftByKey[shiftKey]; if (!sh || sh.cancelled || shiftStarted(M, sh)) return null;
    var p = latestPost(M, sh.month), snap = postSnap(p), find = function (sn) { return (sn && sn.shifts || []).filter(function (x) { return x && x.key === shiftKey; })[0]; }, s = find(snap);
    // 2.28.0 bug-check (decision 864): a shift moved to another month after posting was still seen in its old month's post.
    if (!s) M.months.some(function (mo) { var q = mo !== sh.month && latestPost(M, mo), qs = q && postSnap(q), x = qs && find(qs); if (x) { p = q; snap = qs; s = x; } return !!x; });
    if (!s || s.cancelled) return null;
    s = Object.assign({}, s, { cells: s.cells || {} });
    var roles = Object.keys(s.cells || {}).filter(function (r) { return s.cells[r] === studentKey; }).map(function (r) { return r.split(':')[0]; });
    crewOf(M, sh).forEach(function (a) { if (a.student === studentKey && a.notes.indexOf(COVER_NOTE) === 0 && roles.indexOf(a.role) < 0 && Object.keys(s.cells || {}).some(function (r) { return r.split(':')[0] === a.role; })) roles.push(a.role); });
    if (!roles.length) return null;
    return { month: str(p.Month) || sh.month, version: num(p.Version) || 1, at: str(p['Recorded At']).slice(0, 16), roles: roles };
  }
  /** The names students saw that taking these assignments off would remove: [{ assignment, shift, student, role, version }] (840: Clear warns). */
  function postedAmong(M, assignments) {
    var out = [];
    (assignments || []).forEach(function (a) {
      var p = postedOn(M, a.shift, a.student);
      if (p) out.push({ assignment: a.key, shift: a.shift, student: a.student, role: a.role, version: p.version, month: p.month });
    });
    return out;
  }
  /** The active "taken off after posting" mark for a student on a shift, or null: { key, at, note }. */
  function coverMark(M, shiftKey, studentKey) {
    var o = M.overrides[studentKey + '|' + shiftKey];
    if (!o || str(o.Answer) !== 'Not Available' || str(o.Note).indexOf(COVER_MARK) !== 0) return null;
    return { key: str(o['Override Key']), at: str(o['Recorded At']).slice(0, 16), note: str(o.Note) };
  }
  function coverMarkNote(version, coverName, extra, attendee) {
    return COVER_MARK + ' v' + (version || 1) + (coverName ? '; ' + coverName + ' covers' : attendee ? '' : '; left open') + (str(extra).trim() ? ' · ' + str(extra).trim().replace(/\s+/g, ' ').slice(0, 200) : '');
  }
  function coverNote(M, studentKey) { return COVER_NOTE + (weeklyName(M.studentByKey[studentKey]) || studentKey); }
  /** Who can cover a role on a shift (841): active, not on it, not Not available, not on an overlapping shift; Available first, then no
   * answer; within each, students whose skill is open for the role first, then fewest hours this month, then name. SK = the skills
   * engine's result (optional). → [{ key, name, code, answer, hours, skill, canDo, sameDay }] */
  function coverCandidates(M, sh, roleKey, offKey, SK) {
    var on = studentsOnShift(M, sh), role = M.roleByKey[roleKey], out = [];
    M.students.forEach(function (s) {
      if (!s.active || on[s.key] || s.key === offKey) return;
      var av = availability(M, s.key, sh.key); if (av.code === 'N') return;
      var c = clashes(M, s.key, sh); if (c.overlap.length) return;
      var gi = role && SK ? skillInfo(SK, s.key, role.group) : null, label = gi ? skillLabel(gi) : '';
      out.push({ key: s.key, name: s.name, code: av.code, answer: av.answer, hours: hoursIn(M, s.key, sh.month), skill: label, canDo: !gi || !gi.closed && (!!gi.level || !!gi.unlocked), sameDay: c.sameDay.length > 0 });
    });
    var rank = { A: 0, R: 1 };
    return out.sort(function (a, b) { return rank[a.code] - rank[b.code] || (a.canDo === b.canDo ? 0 : a.canDo ? -1 : 1) || a.hours - b.hours || a.name.localeCompare(b.name); });
  }
  /** Changes since the last post of a month (848), the same comparison as Change notice, with covers, chains and marks:
   * { post, version, items: diffSnapshots items + { covered, chain: [names], mark } }. o.shift = one shift only. */
  function sinceChanges(M, month, o) {
    o = o || {};
    var p = latestPost(M, month), snap = postSnap(p); if (!p || !snap) return { post: null, version: 0, items: [] };  // 2.28.0 bug-check: an unreadable snapshot lists nothing
    var items = diffSnapshots(snap, snapshot(M, month), M), at = str(p['Recorded At']).slice(0, 16);
    if (o.shift) items = items.filter(function (d) { return d.shift === o.shift; });
    var before = {}; (snap && snap.shifts || []).forEach(function (s) { if (s && s.key) before[s.key] = s; });
    var nm = function (k) { var st = M.studentByKey[k]; return st ? st.name : k; };
    items.forEach(function (d) {
      if (!d.role || (d.kind !== 'Replaced' && d.kind !== 'Added' && d.kind !== 'Removed')) return;
      var sh = M.shiftByKey[d.shift], cur = sh && slotsFor(M, sh)[d.role];
      if (d.toKey && cur && cur.student === d.toKey && cur.notes.indexOf(COVER_NOTE) === 0) { d.covered = true; d.coverFor = cur.notes.slice(COVER_NOTE.length).trim(); }
      if (d.fromKey) { var mk = coverMark(M, d.shift, d.fromKey); if (mk) d.mark = mk; }
      // The chain: who covered the role since the post (844): the covers' rows only, so older history never shows.
      if (sh && sh.mode !== 'Everyone' && before[d.shift]) {
        var first = (before[d.shift].cells || {})[d.role] || '', seq = first ? [first] : [];
        (M.db.Assignments || []).filter(function (a) { return str(a['Shift Key']) === d.shift && str(a['Role Key']) === d.role && str(a['Created At']).slice(0, 16) >= at && str(a.Notes).indexOf(COVER_NOTE) === 0; })
          .sort(function (a, b) { return str(a['Created At']).localeCompare(str(b['Created At'])) || str(a['Assignment Key']).localeCompare(str(b['Assignment Key'])); })
          .forEach(function (a) { var k = str(a['Student Key']); if (k && seq[seq.length - 1] !== k) seq.push(k); });
        var last = d.toKey || '', tail = seq.slice();
        if (last) { if (tail[tail.length - 1] !== last) tail.push(last); } else tail.push('');
        if (tail.length > 2) d.chain = tail.map(function (k) { return k ? nm(k) : 'open'; });
      }
    });
    return { post: p, version: num(p.Version) || 1, items: items };
  }
  /** One line of the Changes since posting list, in the owner's words. */
  function sinceText(M, d) {
    var sh = M.shiftByKey[d.shift], all = sh && sh.mode === 'Everyone', role = d.role && !all ? roleName(M, d.role) + ': ' : '';
    if (all && d.kind === 'Removed') return d.from + ' no longer attending' + (d.mark ? ' (marked not available)' : '');  // 2.28.0 bug-check: attendee shifts have nothing open
    if (all && d.kind === 'Added') return d.to + ' attending';
    if (all && d.kind === 'Replaced') return d.to + ' attending instead of ' + d.from;
    if (d.chain) return role + d.chain.join(' → ') + (d.mark ? ' (' + d.from + ' marked not available)' : '');
    if (d.kind === 'Replaced') return role + (d.covered ? (d.coverFor && d.coverFor.split(' ')[0] !== str(d.from).split(' ')[0] ? d.to + ' covers for ' + d.coverFor + ' (posted: ' + d.from + ')' : d.to + ' covers for ' + d.from) : d.to + ' instead of ' + d.from) + (d.mark ? ' (' + d.from + ' marked not available)' : '');
    if (d.kind === 'Removed') return role + d.from + ' off, open' + (d.mark ? ' (marked not available)' : '');
    if (d.kind === 'Added') return role + d.to + ' added';
    if (d.kind === 'Time changed') { var dd = dayOf(str(d.from).split('/')[0]) !== dayOf(str(d.to).split('/')[0]); return 'Work ' + (dd ? fmtDate(dayOf(d.from)) + ' ' : '') + sinceRange(d.from) + ' → ' + (dd ? fmtDate(dayOf(d.to)) + ' ' : '') + sinceRange(d.to); }  // bug-check: a new day shows
    if (d.kind === 'Details changed') return d.field + ': ' + (d.from || '—') + ' → ' + (d.to || '—');
    if (d.kind === 'Cancelled') return 'Whole shift cancelled';
    if (d.kind === 'Reinstated') return 'Back on (was cancelled)';
    return d.kind;
  }
  function sinceRange(w) { var p = str(w).split('/'); return p.length === 2 && p[0] && p[1] ? fmtTime(p[0]) + '–' + fmtTime(p[1]) : str(w); }
  /** 2.83.1 (R-118 Fix now #1, U-1): who a change notice touches, each with their own lines in "you" words.
   * diff: diffSnapshots items; snap: the posted snapshot (for the crew of a cancelled, moved or removed shift).
   * → [{ key, name, off, on, lines: [text] }] in diff order. off: taken off a role (or no longer attending), so their email goes
   * to the school address only (U-1); on: put on a role. A shift-level change (cancelled, back on, new time, moved, details)
   * reaches everyone on it as posted and as it stands. The one rule for who is affected (the page's Affects line uses it too). */
  function noticePeople(M, diff, snap) {
    var by = {}, order = [], old = {}, cur = {};
    if (typeof snap === 'string') { try { snap = JSON.parse(snap); } catch (e) { snap = null; } }
    ((snap && snap.shifts) || []).forEach(function (x) { if (x && x.key) old[x.key] = x; });
    (M.shifts || []).forEach(function (s) { cur[s.key] = s; });
    var who = function (k) { if (!k || !M.studentByKey[k]) return null; if (!by[k]) { by[k] = { key: k, name: M.studentByKey[k].name, off: false, on: false, lines: [] }; order.push(k); } return by[k]; };
    var line = function (p, t) { if (p && p.lines.indexOf(t) < 0) p.lines.push(t); };
    (diff || []).forEach(function (d) {
      var sh = cur[d.shift], when = fmtDate(d.date) + ' (' + str(d.label) + ')', all = sh ? sh.mode === 'Everyone' : false, role = d.role ? roleName(M, d.role) : '';
      if (d.role) {
        var off = who(d.fromKey), on = who(d.toKey);
        if (off) { off.off = true; line(off, all ? 'You are no longer attending ' + when + '.' : 'You are off ' + role + ' on ' + when + '.' + (d.to ? ' ' + d.to + ' covers it.' : '')); }
        if (on) {
          on.on = true;
          var at = sh && !sh.cancelled ? (sh.start && sh.end ? ', ' + fmtRange(sh.start, sh.end) : '') + (sh.event && sh.event.venue ? ' at ' + sh.event.venue : '') : '';
          line(on, (all ? 'You are now attending ' + when : 'You are now ' + role + ' on ' + when) + at + '.' + (d.from && !all ? ' You take over from ' + d.from + '.' : ''));
        }
        return;
      }
      var t = '';
      if (d.kind === 'Cancelled') t = when + ' is cancelled.';
      else if (d.kind === 'Reinstated') t = when + ' is back on the schedule.';
      else if (d.kind === 'Time changed') { var a = str(d.from).split('/'), b = str(d.to).split('/'), moved = dayOf(a[0]) !== dayOf(b[0]); t = when + ': ' + (moved ? 'now ' + fmtDate(dayOf(b[0])) + ', ' + fmtRange(b[0], b[1]) + ' (was ' + fmtDate(dayOf(a[0])) + ', ' + fmtRange(a[0], a[1]) + ').' : 'work is now ' + fmtRange(b[0], b[1]) + ' (was ' + fmtRange(a[0], a[1]) + ').'); }
      else if (d.kind === 'Details changed') t = when + ': ' + str(d.field).toLowerCase() + ' is now ' + (d.to || '(none)') + (d.from ? ' (was ' + d.from + ')' : '') + '.';
      else if (d.kind === 'Shift removed') t = sh && !sh.cancelled && sh.date !== d.date ? when + ' moved to ' + fmtDate(sh.date) + (sh.start && sh.end ? ', ' + fmtRange(sh.start, sh.end) : '') + '.' : when + ' is off the schedule.';
      if (!t) return;  // a new shift: its crew are told by their own "You are now" lines
      var crew = {};
      if (old[d.shift]) Object.keys(old[d.shift].cells || {}).forEach(function (r) { crew[old[d.shift].cells[r]] = 1; });
      if (sh) crewOf(M, sh).forEach(function (a) { crew[a.student] = 1; });
      Object.keys(crew).forEach(function (k) { line(who(k), t); });
    });
    return order.map(function (k) { return by[k]; }).filter(function (p) { return p.lines.length; });
  }
  /** 2.83.1 (U-1): one student's change email: { subject, body }. Removed students' subject says so; note = your text for every email. */
  function noticePersonText(p, program, note) {
    var first = str(p.name).split(/\s+/)[0] || str(p.name), prog = str(program) || 'PiRaiders';
    return { subject: prog + ': ' + (p.off && !p.on ? 'you are off a shift' : 'a change to your schedule'),
      body: ['Hi ' + first + ',', p.lines.map(function (l) { return '• ' + l; }).join('\n'), str(note).trim(), 'Reply if something doesn’t work.'].filter(Boolean).join('\n\n') };
  }
  /* R-152 part 1 (decisions 2753–2765): email who's free for an open shift. One group email per shift, students' school emails in
   * To and you in Cc (2753, his Nov 13 OK), at most OPEN_SHIFT_MAX students (2760), only before the crew call (2758). */
  var OPEN_SHIFT_MAX = 49, OPEN_SHIFT_PURPOSE = 'Open shift';
  /** The open roles of a shift you can still email about, in the crew's order: [] when it's cancelled, an Everyone shift, or started (2758). */
  function openShiftRoles(M, sh) {
    if (!sh || sh.cancelled || sh.mode === 'Everyone' || shiftStarted(M, sh)) return [];
    var slots = slotsFor(M, sh), disp = function (k) { var r = M.roleByKey[k]; return r ? num(r.display) : 0; };
    return (sh.needed || []).filter(function (rk) { return !slots[rk]; }).sort(function (a, b) { return disp(a) - disp(b); });
  }
  /** Who to email for these open roles (2754, 2755): Remove › "Who covers …?"'s rule (coverCandidates) for each role, a student
   * counted once (ready if ready for any ticked role); ticked = said Available and ready. Same order as the cover window.
   * → [{ key, name, code, answer, hours, skill, canDo, sameDay, roles: [role keys they are ready for], ticked }] */
  function openShiftList(M, sh, roleKeys, SK) {
    var open = openShiftRoles(M, sh), want = (roleKeys || []).filter(function (k) { return open.indexOf(k) >= 0; }), by = {}, out = [];
    want.forEach(function (rk) {
      coverCandidates(M, sh, rk, null, SK).forEach(function (c) {
        var x = by[c.key];
        if (!x) { x = by[c.key] = Object.assign({}, c, { roles: [], canDo: false, skill: '' }); out.push(x); }
        if (c.canDo) { x.roles.push(rk); if (!x.canDo) { x.canDo = true; x.skill = c.skill; } } else if (!x.canDo && !x.skill) x.skill = c.skill;
      });
    });
    var rank = { A: 0, R: 1 };
    out.forEach(function (x) { x.ticked = x.code === 'A' && x.canDo; });
    return out.sort(function (a, b) { return rank[a.code] - rank[b.code] || (a.canDo === b.canDo ? 0 : a.canDo ? -1 : 1) || a.hours - b.hours || a.name.localeCompare(b.name); });
  }
  function joinAnd(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }
  /** The email's default words (2759): the event, date, place, open roles, work times and "Reply all". It never names a student. → { subject, text } */
  function openShiftEmail(M, sh, roleKeys) {
    var names = (roleKeys || []).map(function (k) { var r = M.roleByKey[k]; return r ? r.name : k; }), ev = sh.event || {};
    var when = fmtDate(sh.date) + (sh.start && sh.end ? ' · Work ' + fmtRange(sh.start, sh.end) : '');
    var subject = 'Open shift: ' + joinAnd(names) + ' · ' + sh.label + ' · ' + fmtDate(sh.date);
    var text = ['Hi all,', 'A spot opened up on the crew and you may be free for it:',
      [sh.label, when, ev.venue ? 'Place: ' + ev.venue : '', 'Open: ' + joinAnd(names)].filter(Boolean).join('\n'),
      'Can you take it? Reply all so everyone sees who has it first. It\u2019s yours once I confirm it.', 'Thanks!'].join('\n\n');
    return { subject: subject, text: text };
  }
  /** What the Messages row's Notes holds, so the open role can say "Emailed 6 · Nov 14" (2761). R-152 part 2: it also keeps the
   * student keys the email went to (" · to:PI0001,PI0002"; app keys, never an address), so Who took it? lists them first and
   * the server's "It's covered" email goes to the same students only. */
  function openShiftNote(shiftKey, roleKeys, sent, studentKeys) {
    return 'shift:' + shiftKey + ' · roles:' + (roleKeys || []).join(',') + ' · sent:' + (num(sent) || 0) + (studentKeys && studentKeys.length ? ' · to:' + studentKeys.join(',') : '');
  }
  /** An open-shift send's Notes read back: { shift, roles, sent, to } or null. `to` is [] for a 2.127.0 row (before the keys were kept). */
  function openShiftNoteRead(notes) {
    var m = /^shift:(\S+) · roles:(\S*) · sent:(\d+)(?: · to:(\S+))?/.exec(str(notes)); if (!m) return null;
    return { shift: m[1], roles: m[2] ? m[2].split(',') : [], sent: +m[3], to: m[4] ? m[4].split(',').filter(Boolean) : [] };
  }
  /** The open-shift emails sent for a shift (and one of its roles, when given), newest first: [{ key, at, sent, roles, to, subject }]. */
  function openShiftSends(M, shiftKey, roleKey) {
    var out = [];
    ((M.db && M.db.Messages) || []).forEach(function (r) {
      if (str(r.Purpose) !== OPEN_SHIFT_PURPOSE || str(r.Action) !== 'Emailed') return;
      var n = openShiftNoteRead(r.Notes); if (!n || n.shift !== shiftKey) return;
      if (roleKey && n.roles.indexOf(roleKey) < 0) return;
      out.push({ key: str(r['Message Key']), at: str(r['Sent At']).slice(0, 16), sent: n.sent, roles: n.roles, to: n.to, subject: str(r.Subject) });
    });
    return out.sort(function (a, b) { return b.at.localeCompare(a.at); });
  }
  /* R-152 part 2 (decisions 2762, 2763): Who took it?, and "Tell the others it's covered". */
  /** The student who was in this role in the last post of the shift's month, when it is someone else now off the shift: the one
   * a taker covers for ("Covers for …", so Changes since posting and Change notice see it). '' when the role wasn't posted with a name. */
  function openShiftCoverFor(M, sh, roleKey) {
    if (!sh || sh.mode === 'Everyone') return '';
    var find = function (mo) { var sn = postSnap(latestPost(M, mo)); return ((sn && sn.shifts) || []).filter(function (x) { return x && x.key === sh.key; })[0]; }, s = find(sh.month);
    // bug-check (as postedOn, decision 864): a shift moved to another month after posting was still seen in its old month's post
    if (!s) M.months.some(function (mo) { if (mo !== sh.month) s = find(mo); return !!s; });
    if (!s || s.cancelled) return '';
    var cells = s.cells || {}, k = '';
    Object.keys(cells).forEach(function (r) { if (!k && r.split(':')[0] === roleKey && cells[r]) k = str(cells[r]); });
    return k && !studentsOnShift(M, sh)[k] ? k : '';
  }
  /** Who took it? (2762): the students the email went to first (still active and not on the shift; the cover window's line), then
   * the others free for the role (Remove › "Who covers …?"'s rule). send = an openShiftSends item. → { emailed: [...], others: [...] } */
  function openShiftTookList(M, sh, roleKey, send, SK) {
    var cands = coverCandidates(M, sh, roleKey, null, SK), by = {}, on = studentsOnShift(M, sh), emailed = [], seen = {};
    cands.forEach(function (c) { by[c.key] = c; });
    ((send && send.to) || []).forEach(function (k) {
      var s = M.studentByKey[k]; if (!s || !s.active || on[k] || seen[k]) return; seen[k] = 1;
      var c = by[k], av = availability(M, k, sh.key);
      emailed.push(c ? Object.assign({}, c, { warn: '' }) : { key: k, name: s.name, code: av.code, answer: av.answer, hours: hoursIn(M, k, sh.month), skill: '', canDo: true, sameDay: false,
        warn: av.code === 'N' ? 'said Not available' : clashes(M, k, sh).overlap.length ? 'on an overlapping shift' : '' });
    });
    return { emailed: emailed, others: cands.filter(function (c) { return !seen[c.key]; }) };
  }
  /** "Tell the others it's covered" (2763): subject "Re: " + the first email's subject; "Thanks, Sam has it." (the role named when the
   * first email was about more than one). Names only the student who took it. → { subject, text } */
  function openShiftCoveredEmail(M, send, roleKey, takerKey) {
    var first = str(weeklyName(M.studentByKey[takerKey]) || (M.studentByKey[takerKey] || {}).name || '').split(/\s+/)[0] || 'someone';
    var r = M.roleByKey[roleKey], subj = str(send && send.subject) || 'Open shift';
    return { subject: /^re:/i.test(subj) ? subj : 'Re: ' + subj, text: 'Thanks, ' + first + ' has ' + (send && send.roles && send.roles.length > 1 && r ? r.name : 'it') + '.' };
  }
  /** What the "It's covered" email's Messages row keeps in Notes (never an address): the first email's key, the role and who took it. */
  function openShiftCoveredNote(sendKey, shiftKey, roleKey, takerKey) { return 'covered · of:' + sendKey + ' · shift:' + shiftKey + ' · role:' + roleKey + ' · by:' + takerKey; }
  /** "Emailed 6 · Nov 14" for an open role, or ''. */
  function openShiftSentText(M, shiftKey, roleKey) { var s = openShiftSends(M, shiftKey, roleKey)[0]; return s ? 'Emailed ' + s.sent + ' · ' + fmtDate(s.at, { weekday: false }) : ''; }
  function hashText(s) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
