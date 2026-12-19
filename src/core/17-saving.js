/* PiRaiders Core, part 17: saving: applyChanges, the one save model. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ saving
   * Field-level compare-and-set. A change only conflicts when a field it edits was
   * changed by someone else since it was loaded, so edits to different fields of the
   * same row (or different rows) never block each other. Used by the server (Code.gs)
   * and the preview's in-memory server so both behave identically. */
  function canon(v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'object') return JSON.stringify(sortKeys(v));
    var s = String(v).trim();
    if (s === 'true' || s === 'TRUE') return 'TRUE';
    if (s === 'false' || s === 'FALSE') return 'FALSE';
    if (/^-?\d+(\.\d+)?$/.test(s)) return String(Number(s));
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)) return s + ':00';  // 2.61.1 (bug-check, round trip): the Sheet reads 16:30 back as 16:30:00; the same time
    return s;
  }
  function sortKeys(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
    var out = {}; Object.keys(o).sort().forEach(function (k) { out[k] = sortKeys(o[k]); }); return out;
  }
  function sameRow(a, b) {
    var keys = {}; Object.keys(a || {}).concat(Object.keys(b || {})).forEach(function (k) { keys[k] = 1; });
    return Object.keys(keys).every(function (k) { return canon((a || {})[k]) === canon((b || {})[k]); });
  }
  function describe(table, before, after) {
    var r = after || before || {};
    // 2.24.0 bug-check: a layout reads as one plain line, not its JSON.
    if (table === 'Settings' && /^Layout: /.test(str(r.Setting))) { var ln = str(r.Setting).replace(/^Layout: /, '').replace(/^Scheduler /, 'Crews ') + ' layout'; return !after || !str(after.Value) ? ln + ': back to the default' : ln + (before && str(before.Value) ? ': changed' : ': arranged'); }
    // 2.28.0 bug-check: a recorded answer names its student and shift (a cover's mark).
    if (table === 'Availability Overrides') { var ow = str(r['Student Key']) + ' · ' + str(r['Shift Key']); if (!before) return str(r.Answer) + ' recorded for ' + ow + (str(r.Note) ? ' (' + str(r.Note).slice(0, 80) + ')' : ''); if (after && str(before.Status) === 'Active' && str(after.Status) === 'Resolved') return 'Recorded answer cleared for ' + ow; }
    if (table === 'Assignments') {
      var who = str(r['Student Name']) || str(r['Student Key']), role = str(r['Role Name']) || str(r['Role Key']), where = str(r['Shift Label']) || str(r['Shift Key']);
      if (!before) return who + ' scheduled as ' + role + ' · ' + where;
      if (after && str(before.Status) === 'Scheduled' && str(after.Status) === 'Removed') return who + ' removed from ' + role + ' · ' + where;
      if (after && str(before['Role Key']) !== str(after['Role Key'])) return who + ' moved to ' + role + ' · ' + where;
    }
    var who = table === 'Applicants' ? (str(r['First Name']) + ' ' + str(r['Last Name'])).trim() : table === 'References' || table === 'Hiring Contacts' ? str(r.Name) :
      table === 'Interview Slots' ? str(r.Date) + ' ' + str(r.Start) + (str(r.Room) ? ' ' + str(r.Room) : '') : table === 'Hiring Scores' ? str(r['Applicant Key']) + ' ' + str(r.Criterion) : table === 'Room Holds' ? str(r.Date) + ' ' + str(r.Room) : '';
    var name = who || str(r['Event Name']) || (table === 'Event Files' ? str(r.Name) : '') || str(r['Scheduling Name']) || str(r['Role Name']) || str(r.Task) || str(r.Setting) || str(r['Event Type']) || str(r.Venue) ||
      (table === 'Field Trips' ? str(r['Shift Key']) + ' ' + str(r.School) + (r.Status ? ' (' + str(r.Status) + ')' : '') : '') || (table === 'Bell Schedule' ? str(r.School) + ' period ' + str(r.Period) : '') || str(r['Campus Name']) || '';
    if (!before) return 'Added ' + table.replace(/s$/, '').toLowerCase() + (name ? ' ' + name : '');
    if (!after) return 'Deleted ' + table.replace(/s$/, '').toLowerCase() + (name ? ' ' + name : '');
    var fields = Object.keys(after).filter(function (k) { return canon(before[k]) !== canon(after[k]) && k !== 'Updated At'; });
    return (name ? name + ': ' : '') + fields.map(function (f) { return f + ' ' + (canon(before[f]) || '—') + ' → ' + (canon(after[f]) || '—'); }).join('; ').slice(0, 480);
  }
  /* 2.117.0 (R-131): what the save chip's list says is waiting. changes: the page's pending row changes ({table, key, before, after});
   * db: the page's working data (to name an event). Anything about one event (its shifts, crew, attendance, answers, files, field trips)
   * is one group "Crew · <date> <event>"; the rest by area in the owner's words. One count per changed row, so the counts add up to the
   * chip's number. Returns [{ id, area, label, n, date }], most changes first; among equals, events by date, then areas in the order first changed. */
  var PENDING_AREAS = { Students: 'Roster', Settings: 'Settings', Skills: 'Skills', 'Skill Rules': 'Skills', Roles: 'Skills', 'Event Types': 'Settings', 'Crew Templates': 'Settings',
    Applicants: 'Hiring', 'Hiring Scores': 'Hiring', 'Hiring Criteria': 'Hiring', References: 'Hiring', 'Interview Slots': 'Hiring', 'Room Holds': 'Hiring', 'Hiring Contacts': 'Hiring', 'Hiring Checklist': 'Hiring',
    Signups: 'Independent', Equipment: 'Independent', Inventory: 'Inventory', 'Item Log': 'Inventory', Repairs: 'Inventory', Contacts: 'Points of contact', Sponsors: 'Sponsors',
    Venues: 'Places', Boards: 'Places', 'Board Buttons': 'Places', Schools: 'Places', Campuses: 'Places', 'Bell Schedule': 'Places', 'Schedule Links': 'Places',
    'Task Templates': 'To-do', 'To-do Tasks': 'To-do', 'To-do Log': 'To-do', 'Skyward Hours': 'Hours', 'Self Reports': 'Hours', Forms: 'Forms', 'Form Map': 'Forms', Lists: 'Lists', Events: 'Events',
    'Notice States': 'Skill notices', Publications: 'Posts', Messages: 'Messages', 'School Years': 'Settings', Imports: 'Imports', 'Change Log': 'Saved changes', 'AI Log': 'Claude', 'Engine Reports': 'Event feed', 'Scratch Pad': 'Notes', 'Training Sessions': 'Training', 'Training Items': 'Training', 'Drop-offs': 'Independent', 'Skill Changes': 'Skills', 'Season Awards': 'Season in review', 'Hype Videos': 'Hype videos' };  // R-166  // R-165
  var PENDING_BY_SHIFT = ['Shifts', 'Assignments', 'Attendance', 'Availability', 'Availability Overrides', 'Availability Reviews', 'Field Trips', 'Work Log'];
  function pendingSummary(changes, db) {
    db = db || {};
    var evOf = {}, shEv = {}, groups = {}, order = [];
    (db.Events || []).forEach(function (e) { evOf[str(e['Event Key'])] = e; });
    (db.Shifts || []).forEach(function (s) { shEv[str(s['Shift Key'])] = str(s['Event Key']); });
    // a shift deleted in the same edits is still placed under its event (its old row says which)
    (changes || []).forEach(function (c) { if (c && c.table === 'Shifts') { var r = c.before || c.after || {}; if (!shEv[str(r['Shift Key'])]) shEv[str(r['Shift Key'])] = str(r['Event Key']); } });
    (changes || []).forEach(function (c) { if (c && c.table === 'Events' && c.before && !evOf[str(c.before['Event Key'])]) evOf[str(c.before['Event Key'])] = c.before; });
    (changes || []).forEach(function (c) {
      if (!c || !c.table) return;
      var r = c.after || c.before || {}, ek = '';
      if (c.table === 'Events' || c.table === 'Prep Tasks' || c.table === 'Event Files') ek = str(r['Event Key']);
      else if (PENDING_BY_SHIFT.indexOf(c.table) >= 0) ek = shEv[str(r['Shift Key'])] || '';
      // bug-check: a sign-up or a form question for one game goes with that game (by its event, else its shift), else its area
      else if (c.table === 'Signups' || c.table === 'Form Map') ek = (evOf[str(r['Event Key'])] ? str(r['Event Key']) : '') || shEv[str(r['Shift Key'])] || '';
      var id, g;
      if (ek) {
        id = 'ev:' + ek;
        if (!groups[id]) { var e = evOf[ek]; groups[id] = { id: id, area: 'Crew', label: e ? (fmtDate(e['Event Date']) + ' ' + str(e['Event Name'])).trim() : 'a deleted event', n: 0, date: e ? dayOf(e['Event Date']) || '' : '' }; order.push(id); }
      } else {
        var area = PENDING_AREAS[c.table] || (PENDING_BY_SHIFT.indexOf(c.table) >= 0 || c.table === 'Prep Tasks' || c.table === 'Event Files' ? 'Crew' : c.table);
        id = 'area:' + area;
        if (!groups[id]) { groups[id] = { id: id, area: area, label: '', n: 0, date: '' }; order.push(id); }
      }
      g = groups[id]; g.n++;
    });
    return order.map(function (id, i) { groups[id].i = i; return groups[id]; }).sort(function (a, b) {
      return b.n - a.n || (a.date ? 0 : 1) - (b.date ? 0 : 1) || a.date.localeCompare(b.date) || a.i - b.i;
    }).map(function (g) { return { id: g.id, area: g.area, label: g.label, n: g.n, date: g.date }; });
  }
  /** One group as one line: "Crew · Fri Nov 13 East Playoff Game" or "Roster". */
  function pendingLine(g) { return g.label ? g.area + ' · ' + g.label : g.area; }
  /** R-165 (2919): the Change Log says a note was added, changed or removed, never its words (one rule for the server, the preview and the page). */
  var NOTE_TABLE = 'Scratch Pad', NOTE_LOG = { Add: 'Note added', Edit: 'Note changed', Delete: 'Note removed' };
  function applyChanges(db, changes, ctx) {
    ctx = ctx || {};
    var conflicts = [], touched = {}, log = [], seq = 0, ignore = ctx.ignore || [];
    // Fields the page never sees in full (hidden student contact data) take no part in comparisons.
    var seen = function (r) { if (!r || !ignore.length) return r; var o = {}; Object.keys(r).forEach(function (k) { if (ignore.indexOf(k) < 0) o[k] = r[k]; }); return o; };
    var batch = ctx.batch || ('B' + str(ctx.now).replace(/\D/g, '') + Math.floor(Math.random() * 1000));
    // 2.12.0: an event or shift is deleted only while nothing points at it (decision 296), checked again here in case
    // a crew, an answer or a field trip arrived after the page loaded.
    // 2.12.1: a year closed by the rollover (in another tab, say) takes no more edits.
    var yrRow = ctx.year ? (db['School Years'] || []).filter(function (y) { return str(y['School Year']) === str(ctx.year); })[0] : null;
    if (yrRow && str(yrRow.Status) === 'Closed') {
      (changes || []).forEach(function (c) { conflicts.push({ table: c.table, key: str(c.key), message: ctx.year + ' is closed. Reload the app to see the active year.' }); });
      return { db: db, conflicts: conflicts, log: [], touched: [], batch: '' };
    }
    // 2.25.1 bug-check (hardening): a row of a closed year is refused even when the save names the active year
    // (an event, or a shift or crew of one, through its Event Key / Shift Key).
    // Crew tables only: last spring's hires (Applicants of a closed year) are still edited in New hires, and old To-do ticks are history.
    var CLOSED_GUARD = ['Events', 'Shifts', 'Assignments', 'Availability Overrides', 'Field Trips', 'Work Log', 'Prep Tasks', 'Attendance', 'Event Files'];  // 2.38.0: an event's files too  // 2.32.0 bug-check: attendance marks too  // 2.28.0 bug-check: a cover's mark too
    var closedYr = {}; (db['School Years'] || []).forEach(function (y) { if (str(y.Status) === 'Closed') closedYr[str(y['School Year'])] = 1; });
    var rowClosed = function () { return false; };
    if (Object.keys(closedYr).length) {
      var evYr = {}, shEv = {}; (db.Events || []).forEach(function (e) { evYr[str(e['Event Key'])] = str(e['School Year']); });
      (db.Shifts || []).forEach(function (x) { shEv[str(x['Shift Key'])] = str(x['Event Key']); });
      rowClosed = function (r) {  // 2.32.0 bug-check: closed when its own year, its event's or its shift's is closed (a row naming the active year on last year's shift too)
        if (!r) return false;
        return [str(r['School Year']), r['Event Key'] ? evYr[str(r['Event Key'])] || '' : '', r['Shift Key'] ? evYr[shEv[str(r['Shift Key'])] || ''] || '' : ''].some(function (y) { return !!(y && closedYr[y]); });
      };
    }
    var blocked = {};
    if ((changes || []).some(function (c) { return (c.table === 'Events' || c.table === 'Shifts') && c.before && !c.after; })) {
      // Judged on the Sheet as it will be after the rest of this batch (an unassign saved together with the delete counts).
      var after = {}; Object.keys(db).forEach(function (t) { after[t] = db[t]; });
      (changes || []).forEach(function (c) {
        if (!KEYS[c.table] || ((c.table === 'Events' || c.table === 'Shifts') && !c.after)) return;
        var k = str(c.key), rows = (after[c.table] || []).filter(function (r) { return rowKey(c.table, r) !== k; });
        if (c.after) rows.push(c.after);
        after[c.table] = rows;
      });
      var BM = buildModel(after, { year: ctx.year, now: ctx.now ? str(ctx.now).slice(0, 16) : undefined });
      (changes || []).forEach(function (c) {
        if ((c.table !== 'Events' && c.table !== 'Shifts') || !c.before || c.after) return;
        var k = str(c.key); if (!BM.eventByKey[k] && !BM.shiftByKey[k]) return;
        var why = deleteBlockers(BM, k); if (why.length) blocked[c.table + '|' + k] = why;
      });
      // 2.61.1 (bug-check, round trip): a shift whose delete will be refused (changed elsewhere since this page read it) keeps its event:
      // the event's delete going through alone left the shift on the Sheet with no event, hidden on every screen.
      (changes || []).forEach(function (c) {
        if (c.table !== 'Shifts' || !c.before || c.after) return;
        var cur = (db.Shifts || []).filter(function (r) { return rowKey('Shifts', r) === str(c.key); })[0];
        if (!cur || sameRow(seen(cur), seen(c.before))) return;
        var ek = str(cur['Event Key']);
        if (ek && (changes || []).some(function (d) { return d.table === 'Events' && str(d.key) === ek && d.before && !d.after; }) && !blocked['Events|' + ek]) blocked['Events|' + ek] = ['a shift changed elsewhere'];
      });
      // A refused event or shift comes back whole: the rows the same delete would have removed stay too.
      // Bug-check: transitive, so a kept event's shifts keep their own rows (field trips, Removed assignments, blank answers).
      var keep = {}; Object.keys(blocked).forEach(function (t) { keep[t.split('|')[1]] = 1; });
      for (var pass = 0, more = true; more && pass < 5; pass++) {
        more = false;
        (changes || []).forEach(function (c) {
          if (!c.before || c.after || blocked[c.table + '|' + str(c.key)]) return;
          var ek = str(c.before['Event Key']), sk = str(c.before['Shift Key']);
          if ((ek && keep[ek]) || (sk && keep[sk])) { blocked[c.table + '|' + str(c.key)] = ['its event kept']; if (c.table === 'Shifts' || c.table === 'Events') { keep[str(c.key)] = 1; more = true; } }
        });
      }
    }
    // Q-073 part 2 (his Dec 3 words: "make sure that I can't double assign things"): one piece of media is on a game at most once. The same
    // Drive file (any name), the same web link, or a slideshow whose pictures are there is refused, here so the server and the preview agree.
    // A copy leaving in this same save (deleted, or moved to another game or file) doesn't count.
    // Q-073 part 6: a group rule's rows (no game, the group in Data) count as one more "game": the same media twice in one group is refused too.
    // Q-106: a rule belongs to its school year, so next year's copy of a rule (carried at the rollover) counts as another "game".
    var mediaScope = function (r) { if (str(r['Event Key'])) return str(r['Event Key']); var g = byEventRuleGroup(r); return g ? 'group:' + str(r['School Year']) + ':' + byEventGroupSig(g) : ''; };
    var mediaId = function (r) {
      if (!r || fileKind(r.Kind) !== 'Board') return '';
      var sc = mediaScope(r); if (!sc) return '';
      var id = str(r['Drive ID']), url = str(r.Link);
      return id ? sc + '|id|' + id : url ? sc + '|url|' + url : '';
    };
    var mediaLeaving = {};
    (changes || []).forEach(function (c) { if (c.table === 'Event Files' && c.before && (!c.after || mediaId(c.after) !== mediaId(c.before))) mediaLeaving[str(c.key)] = 1; });
    var mediaTwice = function (key, cur, after) {
      var mid = mediaId(after); if (!mid || (cur && mediaId(cur) === mid)) return false;
      var ev = mediaScope(after), id = str(after['Drive ID']);
      return (db['Event Files'] || []).some(function (r) {
        var k = str(r['File Key']); if (k === key || mediaLeaving[k] || fileKind(r.Kind) !== 'Board' || mediaScope(r) !== ev) return false;
        return mediaId(r) === mid || (!!id && slideDeckIdOf(r.Data) === id);
      });
    };
    var playsTwice = function (data) {
      var v = boardDataObj(data)[MEDIA_PLAYS_KEY];
      return Array.isArray(v) && mediaPlaysPicked(data).length < v.filter(function (k) { return !!str(k); }).length;  // blanks are not systems
    };
    var knownPeople = null;
    (changes || []).forEach(function (c) {
      var table = c.table, key = str(c.key);
      var fail = function (m) { conflicts.push({ table: table, key: key, message: m }); };
      if (!KEYS[table] || table === 'Change Log' || table === 'AI Log' || table === 'Engine Reports') return fail('This table cannot be edited from the app.');
      var rows = db[table] = db[table] || [];
      var idx = -1;
      for (var i = 0; i < rows.length; i++) if (rowKey(table, rows[i]) === key) { idx = i; break; }
      var cur = idx >= 0 ? rows[idx] : null, before = c.before || null, after = c.after || null;
      if (after && rowKey(table, after) !== key) return fail('The row key does not match.');
      if (CLOSED_GUARD.indexOf(table) >= 0 && (rowClosed(cur) || rowClosed(after))) return fail('That school year is closed. Reload the app to see the active year.');
      if (table === 'Event Files' && after && mediaTwice(key, cur, after)) return fail(str(after['Event Key']) ? (str(after.Name) || 'That media') + ' is already on this game. Nothing changed.' : (str(after.Button) || str(after.Name) || 'That media') + ' is already on every game of that group. Nothing changed.');
      // Q-073 part 4: one piece of media is on each playback system at most once: a Data naming a system twice is refused.
      if (table === 'Event Files' && after && !(cur && str(cur.Data) === str(after.Data)) && playsTwice(after.Data)) return fail((str(after.Name) || 'That media') + ' is already on that playback system. Nothing changed.');
      // 2.49.1 (bug-check): a student is never a contact, checked here against the whole Sheet (the page can't see students' personal emails).
      if (table === 'Contacts' && after && (!cur || str(cur.Email) !== str(after.Email) || str(cur.Name) !== str(after.Name))) {
        if (!knownPeople) knownPeople = contactKnownPeople(db);
        if (contactIsStudent({ Name: after.Name, Email: after.Email }, settingsMap(db), knownPeople)) return fail('A student can’t be a contact: ' + (str(after.Name) || 'this row') + ' matches a student’s name or email.');
      }
      // 2.25.1 bug-check: a reference email that is the student's own personal email reaches the page masked (Code.gs clientApplicant_);
      // the mask stands for what the Sheet holds, so a delete or another edit of that row still matches.
      // The Change Log and the page still never see that address: masked back in the log below (hideOwn).
      var MASKED = table === 'Applicants' ? ['Ref 1 Email', 'Ref 2 Email'] : table === 'References' ? ['Email'] : [], hidden = [];
      if (cur && MASKED.length) MASKED.forEach(function (f) {
        var was = false;
        if (before && str(before[f]) === OWN_EMAIL_MASK) { before = Object.assign({}, before); before[f] = cur[f]; was = true; }
        if (after && str(after[f]) === OWN_EMAIL_MASK) { after = Object.assign({}, after); after[f] = cur[f]; was = true; }
        if (was && str(cur[f])) hidden.push(str(cur[f]).toLowerCase());
      });
      var hideOwn = function (o) {
        if (!o || !hidden.length) return o; var c2 = Object.assign({}, o);
        Object.keys(c2).forEach(function (k) { if (typeof c2[k] === 'string' && hidden.indexOf(c2[k].trim().toLowerCase()) >= 0) c2[k] = OWN_EMAIL_MASK; });
        return c2;
      };
      var entry = { table: table, key: key, before: null, after: null, action: '' };
      if (!before && after) {
        if (cur) { if (!sameRow(seen(cur), seen(after))) fail('A row with this key already exists. Reload and try again.'); return; }
        // A new row can't set fields the page never sees (a personal email, an edit link): they start blank (2.5).
        if (ignore.length) { after = Object.assign({}, after); ignore.forEach(function (f) { if (f in after) after[f] = ''; }); }
        rows.push(after); entry.action = 'Add'; entry.after = after;
      } else if (before && !after) {
        if (!cur) return;
        if (blocked[table + '|' + key] && blocked[table + '|' + key][0] === 'a shift changed elsewhere') return fail('Kept: one of its shifts changed elsewhere. Reload, then delete it again.');
        if (blocked[table + '|' + key]) return fail(blocked[table + '|' + key][0] === 'its event kept' ? 'Kept with its event, which can’t be deleted now.' : 'Can’t delete it now: it has ' + blocked[table + '|' + key].join(', ') + '. Cancel it instead.');
        if (!sameRow(seen(cur), seen(before))) return fail('Changed elsewhere before it could be deleted.');
        rows.splice(idx, 1); entry.action = 'Delete'; entry.before = cur;
      } else if (before && after) {
        if (!cur) return fail('Deleted elsewhere.');
        // Bug-check: text the page typed counts as it is ("7" → "007" is a change); canon alone reads both as the number 7.
        var differ = function (x, y) { return canon(x) !== canon(y) || (typeof x === 'string' && typeof y === 'string' && x.trim() !== y.trim()); };
        var fields = Object.keys(after).filter(function (f) { return ignore.indexOf(f) < 0 && differ(before[f], after[f]); });
        // Two people editing different fields both win; a timestamp is never a reason to refuse an edit.
        var clash = fields.filter(function (f) { return f !== 'Updated At' && canon(cur[f]) !== canon(before[f]) && canon(cur[f]) !== canon(after[f]); });
        if (clash.length) return fail('Changed elsewhere: ' + clash.join(', ') + '.');
        var merged = Object.assign({}, cur), b = {}, a = {};
        fields.forEach(function (f) { b[f] = cur[f] === undefined ? '' : cur[f]; a[f] = after[f]; merged[f] = after[f]; });
        if (!fields.length) return;
        rows[idx] = merged; entry.action = 'Edit'; entry.before = b; entry.after = a; entry.full = merged; entry.prev = cur;
      } else return;
      touched[table] = 1;
      log.push({ 'Change ID': 'CH' + str(ctx.now).replace(/\D/g, '').slice(2, 14) + pad(++seq, 3) + Math.floor(Math.random() * 90 + 10), 'Batch ID': batch, Timestamp: ctx.now || '',
        User: ctx.user || '', 'School Year': ctx.year || '', Action: entry.action, Table: table, 'Record Key': key,
        Summary: table === NOTE_TABLE ? NOTE_LOG[entry.action] : describe(table, entry.action === 'Add' ? null : hideOwn(entry.prev || entry.before), entry.action === 'Delete' ? null : hideOwn(entry.full || entry.after)),
        Before: table === NOTE_TABLE ? '' : hideOwn(entry.before) || '', After: table === NOTE_TABLE ? '' : hideOwn(entry.after) || '', _g: str(c.group).slice(0, 160) });  // R-165 (2919): a note's words never reach the Change Log
    });
    // 2.25.0 (decision 730): an import's rows carry the part they came from (group); the Change history gets one line per part.
    var groups = Object.create(null), flat = [];
    log.forEach(function (l) {
      var g = l._g; delete l._g;
      if (!g) { flat.push(l); return; }
      var e = groups[g];
      if (!e) { e = groups[g] = Object.assign({}, l, { Action: 'Import', 'Record Key': '', Before: '', After: '' }); e._lines = []; flat.push(e); }
      else if (str(e.Table).split(', ').indexOf(l.Table) < 0) e.Table = (e.Table + ', ' + l.Table).slice(0, 200);
      e._lines.push(l.Summary);
    });
    flat.forEach(function (e) {
      if (!e._lines) return;
      var g = Object.keys(groups).filter(function (k) { return groups[k] === e; })[0];
      var sum = g + ': ' + plural(e._lines.length, 'change') + ' (' + e._lines.join('; ') + ')';
      e.Summary = sum.length > 480 ? sum.slice(0, 477) + '…' : sum; delete e._lines;
    });
    log = flat;
    // Integrity: one scheduled student per role per shift (Everyone-mode shifts are exempt).
    if (touched.Assignments) {
      var shiftMode = {}, evType = {}, typeMode = {};
      (db['Event Types'] || []).forEach(function (t) { typeMode[str(t['Event Type'])] = str(t['Staffing Mode']); });
      (db.Events || []).forEach(function (e) { evType[str(e['Event Key'])] = str(e['Event Type']); });
      (db.Shifts || []).forEach(function (s) { shiftMode[str(s['Shift Key'])] = typeMode[evType[str(s['Event Key'])]] || 'Roles'; });
      var seen = {}, mine = {}, onShift = {};
      // 2.100.1 bug-check (B-01): a change of the Shift Label alone (a moved event's crew) never checks the shift, as before
      var labelOnly = function (c) { return c.before && c.after && Object.keys(c.after).concat(Object.keys(c.before)).every(function (f) { return f === 'Shift Label' || f === 'Updated At' || str(c.before[f]) === str(c.after[f]); }); };
      (changes || []).forEach(function (c) { if (c.table === 'Assignments' && !labelOnly(c)) { mine[str(c.key)] = 1; [c.before, c.after].forEach(function (r) { if (r && r['Shift Key']) onShift[str(r['Shift Key'])] = 1; }); } });
      (db.Assignments || []).forEach(function (a) { if (mine[str(a['Assignment Key'])]) onShift[str(a['Shift Key'])] = 1; });
      (db.Assignments || []).forEach(function (a) {
        if (!onShift[str(a['Shift Key'])]) return;  // 2.32.0 bug-check: only the shifts this save touches (an old double booking elsewhere never blocks a save)
        if (str(a.Status) !== 'Scheduled' || shiftMode[str(a['Shift Key'])] === 'Everyone') return;
        var k = str(a['Shift Key']) + '|' + str(a['Role Key']), ak = str(a['Assignment Key']);
        if (seen[k]) {
          // 2.12.1: name the row this save changed (the page drops it), not the one already in the Sheet.
          var msg = 'Two people are scheduled in the same role on ' + str(a['Shift Label'] || a['Shift Key']) + '. Remove one.';
          var who = [seen[k], ak].filter(function (x) { return mine[x]; }); if (!who.length) who = [ak];
          who.forEach(function (x) { conflicts.push({ table: 'Assignments', key: x, message: msg }); });
        }
        seen[k] = seen[k] || ak;
      });
    }
    return { db: db, conflicts: conflicts, log: log, touched: Object.keys(touched), batch: batch };
  }
  /* R-132 (row 18, decisions 3342–3353): autosave. Two Sheet settings (blank = the defaults), and one pure rule for when the page
   * saves by itself: the wait after the last edit, never while text is still being typed, a window with its own button is open,
   * a save is under way or the year is read-only; after a failed save it tries again after 30 s and 2 minutes, then waits for you. */
  var AUTOSAVE_KEYS = { on: 'Autosave', wait: 'Autosave Wait' };
  var AUTOSAVE_WAITS = [5, 10, 30, 60];
  var AUTOSAVE_RETRY = [30000, 120000];
  function autosaveOptions(S) {
    S = S || {};
    var on = str(S[AUTOSAVE_KEYS.on]).toUpperCase(), w = Math.round(Number(str(S[AUTOSAVE_KEYS.wait])));
    return { on: on !== 'FALSE' && on !== 'NO' && on !== 'OFF', wait: AUTOSAVE_WAITS.indexOf(w) >= 0 ? w : 10 };
  }
  /** o: { on, pending, lastEditAt, now, wait (seconds), typing, windowOpen, busy, readOnly, failedAt, tries }.
   * → { due, inMs, retry, why }: due now, or in inMs (null = not by itself; something else must happen first). */
  function autosaveDue(o) {
    o = o || {};
    var no = function (why) { return { due: false, inMs: null, retry: false, why: why }; };
    if (!o.on) return no('off');
    if (!o.pending) return no('nothing');
    if (o.readOnly) return no('readOnly');
    if (o.busy) return no('busy');
    if (o.typing) return no('typing');
    if (o.windowOpen) return no('window');
    var now = Number(o.now) || 0, tries = Number(o.tries) || 0;
    if (o.failedAt !== null && o.failedAt !== undefined && o.failedAt !== '') {
      if (tries > AUTOSAVE_RETRY.length) return no('failed');
      var at = Number(o.failedAt) + AUTOSAVE_RETRY[Math.max(0, tries - 1)];
      return at <= now ? { due: true, inMs: 0, retry: true, why: 'retry' } : { due: false, inMs: at - now, retry: true, why: 'retry' };
    }
    var wait = (AUTOSAVE_WAITS.indexOf(Number(o.wait)) >= 0 ? Number(o.wait) : 10) * 1000, due = (Number(o.lastEditAt) || 0) + wait;
    return due <= now ? { due: true, inMs: 0, retry: false, why: 'wait' } : { due: false, inMs: due - now, retry: false, why: 'wait' };
  }
