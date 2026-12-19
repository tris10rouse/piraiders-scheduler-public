/* PiRaiders Core, part 11: the one-time import from the old Overview sheet (server only). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /*SERVER-ONLY: the one-time Overview import runs in Apps Script only, so tools/build.js leaves it out of the page. */
  /* ------------------------------------------------------------------ import from the old Overview sheet
   * One-time import of the 2026-27 Overview workbook used before v2: real crews (Schedule at a Glance),
   * attendance, form answers (Main/Extra Availability New), contact columns and the qualification
   * matrix (Contact), the bell schedules (Field Tripper) and the sponsor details (Field Trip Settings).
   * grids = {tab: [[...]]} exactly as the Sheets API returns them (UNFORMATTED_VALUE, serial dates).
   * Returns { db, report, tables }; nothing is written here, so the caller can show the report first. */
  function fromSerial(type, n) {
    var days = Math.floor(n + 1e-9), mins = Math.round((n - days) * 1440);
    if (mins >= 1440) { days++; mins -= 1440; }
    var d = new Date(Date.UTC(1899, 11, 30) + days * 86400000);
    var date = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), time = pad(Math.floor(mins / 60)) + ':' + pad(mins % 60);
    return type === 'date' ? date : type === 'time' ? time : date + 'T' + time;
  }
  /** "4:30pm", "8am", "12:30 PM" → minutes after midnight (null if not a clock time). */
  function clockMin(t) {
    var h24 = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(str(t));
    if (h24 && (h24[1].length === 2 || +h24[1] >= 13) && +h24[1] < 24 && +h24[2] < 60) return +h24[1] * 60 + +h24[2];
    var m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m?\.?\s*$/i.exec(str(t)); if (!m) return null;
    return (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2] || 0);
  }
  /** "4:30pm-10:30pm" → [990, 1350]; an end before the start runs past midnight. */
  function clockRange(t) {
    var p = str(t).split(/\s*[-–]\s*/); if (p.length !== 2) return null;
    var a = clockMin(p[0]), b = clockMin(p[1]); if (a === null || b === null) return null;
    return [a, b <= a ? b + 1440 : b];
  }
  var MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function importOverview(db0, grids, opts) {
    opts = opts || {};
    var db = JSON.parse(JSON.stringify(db0)), report = { lines: [], warnings: [], counts: {} }, major = [];  // major: lines that remove or replace something, listed first
    var warn = function (t) { if (report.warnings.indexOf(t) < 0) report.warnings.push(t); };
    var count = function (k, n) { report.counts[k] = (report.counts[k] || 0) + (n === undefined ? 1 : n); };
    var touched = {}, touch = function (t) { touched[t] = 1; };
    var now = opts.now || nowIn(settingsMap(db)['Time Zone'] || 'America/Chicago');
    var M = buildModel(db, { year: opts.year, now: now }), year = M.year, season = M.season;
    var G = function (name) { return grids[name] || []; };
    // 2.101.2 (B-02): a tab the old workbook doesn't have is skipped, and the report says so
    var skipped = [['Contact', 'students and skills'], ['Schedule at a Glance', 'crews'], ['Attendance', 'attendance'], ['Field Tripper', 'bell schedules'], ['Field Trip Settings', 'field trip sponsor details and venues'],
      ['Main Availability New', 'game form answers'], ['Extra Availability New', 'extra dates form answers']].filter(function (t) { return !Object.prototype.hasOwnProperty.call(grids || {}, t[0]); });
    var cell = function (row, i) { return row && i >= 0 && row[i] !== undefined && row[i] !== null ? row[i] : ''; };
    var dateOf = function (v) {
      if (typeof v === 'number' && v > 20000) return fromSerial('date', v);
      var t = str(v), m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t);
      return m ? (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(+m[1]) + '-' + pad(+m[2]) : isDate(t) ? t : isDT(t) ? t.slice(0, 10) : '';
    };
    // Form timestamps: a serial number, ISO text, or "10/1/2026 14:03:00" text. Unreadable gives '' (treated as oldest).
    var stampOf = function (v) {
      if (typeof v === 'number' && v > 20000) return fromSerial('datetime', v) + ':00';
      var t = str(v), m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?$/i.exec(t);
      if (m) { var h = +m[4]; if (m[7]) h = h % 12 + (/p/i.test(m[7]) ? 12 : 0); return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(+m[1]) + '-' + pad(+m[2]) + 'T' + pad(h) + ':' + m[5] + ':' + (m[6] || '00'); }
      var iso = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?/.exec(t);  // also "2026-10-08 09:34:53" and ISO with milliseconds
      return iso ? iso[1] + 'T' + iso[2] + (iso[3] || ':00') : '';
    };
    var colName = function (c) { var n = '', x = c + 1; while (x > 0) { n = String.fromCharCode(65 + (x - 1) % 26) + n; x = Math.floor((x - 1) / 26); } return n; };
    var hm = function (m) { return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); };
    ['Skills', 'Assignments', 'Attendance', 'Availability', 'Work Log', 'Bell Schedule', 'Event Types', 'Crew Templates'].forEach(function (t) { db[t] = db[t] || []; });

    /* 1. Settings and venues (Field Trip Settings) */
    var fts = G('Field Trip Settings'), setMap = { SponsorID: 'Field Trip Sponsor ID', SponsorLastName: 'Field Trip Sponsor Last Name', SponsorCell: 'Field Trip Sponsor Cell',
      Itinerary: 'Field Trip Itinerary', TEKS: 'Field Trip TEKS', StudentGroup: 'Field Trip Student Group', FacultyCount: 'Field Trip Faculty Count', NonStaffCount: 'Field Trip Non-Staff Count', FormURL: 'Field Trip Form URL' };
    var setLower = {}; Object.keys(setMap).forEach(function (k) { setLower[k.toLowerCase()] = setMap[k]; });
    fts.forEach(function (r) {
      var k = setLower[norm(cell(r, 0)).replace(/\s+/g, '')], v = cell(r, 1); if (!k || v === '') return;
      v = typeof v === 'number' ? String(v) : str(v);
      var row = db.Settings.filter(function (x) { return str(x.Setting) === k; })[0];
      if (row && str(row.Value)) return;
      if (row) row.Value = v; else db.Settings.push({ Setting: k, Value: v, Notes: 'From the Overview sheet.' });
      touch('Settings'); count('Field trip settings');
    });
    var vHead = (fts[0] || []).map(norm), vc = function (n) { return vHead.indexOf(norm(n)); };
    if (vc('Form Venue') >= 0) fts.slice(1).forEach(function (r) {
      var sched = str(cell(r, vc('Schedule Venue'))), form = str(cell(r, vc('Form Venue'))); if (!form) return;
      var v = (db.Venues || []).filter(function (x) { return [norm(x.Venue), norm(x['Form Name'])].some(function (n) { return n && (n === norm(form) || n === norm(sched)); }); })[0];
      if (!v) return;
      [['Street Address', 'Street Address'], ['City', 'City'], ['State', 'State'], ['ZIP', 'ZIP'], ['Home School', 'Home School']].forEach(function (p) {
        var val = cell(r, vc(p[1])); val = typeof val === 'number' ? String(val) : str(val);
        if (val && !str(v[p[0]])) { v[p[0]] = val; touch('Venues'); count('Venue details'); }
      });
    });

    /* 2. Bell schedules (Field Tripper, the blocks titled "... Bell Schedule") */
    var ft = G('Field Tripper'), schools = (db.Lists || []).map(function (l) { return str(l.Schools); }).filter(Boolean);
    ft.forEach(function (r, ri) {
      (r || []).forEach(function (v, ci) {
        if (!/bell schedule/i.test(str(v))) return;
        // 2.19.1 (QA): "Wylie East High School Bell Schedule" is East, not High: a filler word ("High") loses to a real one; names are escaped.
        var school = schools.filter(function (sc) { return new RegExp('\\b' + sc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(str(v)); })
          .sort(function (a, b) { return (NAME_FILLER.indexOf(norm(a)) >= 0) - (NAME_FILLER.indexOf(norm(b)) >= 0) || b.length - a.length; })[0];
        if (!school || db['Bell Schedule'].some(function (b) { return str(b.School) === school; })) return;
        for (var k = ri + 2; k < ft.length; k++) {
          var p = str(cell(ft[k], ci)), a = cell(ft[k], ci + 1), b = cell(ft[k], ci + 2);
          if (!p || typeof a !== 'number' || typeof b !== 'number') break;
          var m = /^(\d+)/.exec(p);
          db['Bell Schedule'].push({ School: school, Period: m ? m[1] : p, Start: fromSerial('time', a), End: fromSerial('time', b) });
          touch('Bell Schedule'); count('Bell periods');
        }
      });
    });

    /* 3. Students, contact columns and the qualification matrix (Contact) */
    var con = G('Contact'), cHead = (con[0] || []).map(norm), cc = function (n) { return cHead.indexOf(norm(n)); };
    var groupOf = {}; M.roles.forEach(function (r) { if (r.group !== 'Training') groupOf[norm(r.group)] = r.group; });
    var matrix = cHead.map(function (h, i) { return groupOf[h] ? i : -1; }).filter(function (i) { return i >= 0; });
    // 2.9.3: names match whatever apostrophe or accent form they were typed with (D’Angelo = D'Angelo, José = José)
    var nname = function (v) { var t = norm(v).replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'"); return t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t; };
    var byEmail = {}, byName = {}, byNameOld = {}, dupEmail = {};  // byName: name → active students with it (names are only trusted when unique)
    var index = function () {
      byEmail = {}; byName = {}; byNameOld = {}; dupEmail = {};
      db.Students.forEach(function (x) {
        var e = str(x['Student Email']).toLowerCase(), active = str(x.Status) === 'Active';
        if (e) { var cur = byEmail[e]; if (cur) dupEmail[e] = 1; if (!cur || (active && str(cur.Status) !== 'Active')) byEmail[e] = x; }
        if (!active && str(x.Status) !== 'Inactive' && str(x.Status) !== 'Incoming') return;  // graduated students are never matched by name (2.25.1: Incoming ones are, so no duplicate is added)
        var names = [nname(x['Scheduling Name'])]; if (str(x['First Name']) && names.indexOf(nname(x['First Name'])) < 0) names.push(nname(x['First Name']));
        var into = active ? byName : byNameOld;
        names.forEach(function (n) { if (n) (into[n] = into[n] || []).push(x); });
      });
    };
    index();
    Object.keys(dupEmail).forEach(function (e) { warn('More than one student has the school email ' + e + '. ' + str(byEmail[e]['Scheduling Name']) + ' was used' + (str(byEmail[e].Status) === 'Active' ? ' (the active one)' : '') + '. Fix the other in People › Roster.'); });
    var onContact = {}, skillHas = {}, contactRows = 0, seenEmail = {};
    db.Skills.forEach(function (k) { skillHas[str(k['Student Key']) + '|' + str(k['Role Group'])] = 1; });
    if (con.length > 1 && cc('Firstname') < 0) warn('The Contact tab has no "Firstname" column in row 1, so students were not updated. Put the header back and import again.');
    if (cc('Firstname') >= 0) con.slice(1).forEach(function (r) {
      var first = str(cell(r, cc('Firstname'))), email = (str(cell(r, cc('Student Email'))) || str(cell(r, cc('Student Email 2')))).toLowerCase();
      if (!first) {  // 2.9.3: a row with an email but no first name keeps its student as is (it used to make them Inactive without a word)
        if (/@/.test(email)) { warn('A Contact row with the school email ' + email + ' has no Firstname, so it was skipped. Add the first name, then import again.'); if (byEmail[email]) onContact[byEmail[email]['Student Key']] = 1; }
        return;
      }
      contactRows++;
      if (email && seenEmail[email]) warn('Two rows on the Contact tab have the school email ' + email + ': the lower one (' + first + ') was used. Delete the other, then import again.');  // 2.101.2 (B-02)
      if (email) seenEmail[email] = 1;
      var s = email ? byEmail[email] : null;
      // 2.32.0 bug-check: then by district ID (a student renamed in the app, with no email on file, is still the same student; it never leaves the server)
      var idv0 = cell(r, cc('Student ID')), id0 = typeof idv0 === 'number' ? String(Math.round(idv0)) : str(idv0);
      if (!s && id0) { var byId = db.Students.filter(function (x) { return str(x['District Student ID']) === id0; }); if (byId.length === 1) s = byId[0]; }
      if (!s) {
        // By name only when it is unambiguous and the emails do not disagree.
        var cands = byName[nname(first)] || [];
        if (!cands.length) cands = (byNameOld[nname(first)] || []).filter(function (x) { return str(x.Status) === 'Incoming'; });  // 2.25.1 bug-check: a new hire (Incoming) on the Contact tab is that student, not a second one
        if (cands.length > 1) { warn('Two active students are called ' + first + '. Give them different scheduling names or matching school emails, then import again.'); cands.forEach(function (x) { onContact[x['Student Key']] = 1; }); return; }
        if (cands.length === 1 && email && str(cands[0]['Student Email']) && str(cands[0]['Student Email']).toLowerCase() !== email) {
          warn(first + '’s school email on the Contact tab (' + email + ') differs from People › Roster. Left as it is: fix the email that is wrong, then import again.');
          onContact[cands[0]['Student Key']] = 1; return;
        }
        s = cands[0] || null;
      }
      var grade = parseInt(str(cell(r, cc('Grade'))), 10), yrs = num(cell(r, cc('Years Worked')));
      var idv = cell(r, cc('Student ID')), id = typeof idv === 'number' ? String(Math.round(idv)) : str(idv);
      var last = str(cell(r, cc('Lastname'))), phone = str(cell(r, cc('Phone'))), personal = str(cell(r, cc('Personal Email'))), school = str(cell(r, cc('High School')));
      if (!s) {
        s = { 'Student Key': nextKey('Students', db.Students), 'Scheduling Name': first, 'First Name': '', 'Last Name': last, School: school,
          'Graduation Year': grade ? season + 1 + (12 - grade) : '', 'First Season Year': yrs ? season - yrs + 1 : season, Status: 'Active', 'Student Email': email, 'Doubles OK': 'Ask',
          'Monthly Hours Cap': '', 'District Student ID': id, Phone: phone, 'Personal Email': personal, Notes: 'Added from the Overview sheet.', 'Updated At': now };
        db.Students.push(s); count('Students added'); touch('Students'); report.lines.push('Added ' + first + ' from the Contact tab.');
      } else {
        var upd = {};
        [['Last Name', last], ['School', school], ['Student Email', email]].forEach(function (p) { if (p[1] && !str(s[p[0]])) upd[p[0]] = p[1]; });
        // The Contact tab is the list you keep current, so its phone, email and ID win.
        [['Phone', phone], ['Personal Email', personal], ['District Student ID', id]].forEach(function (p) { if (p[1] && p[1] !== str(s[p[0]])) upd[p[0]] = p[1]; });
        if (!num(s['First Season Year']) && yrs) upd['First Season Year'] = season - yrs + 1;
        if (!num(s['Graduation Year']) && grade) upd['Graduation Year'] = season + 1 + (12 - grade);
        // Back on the Contact tab after an earlier import set them Inactive: Active again (said in the report). You set Graduated or Inactive yourself: left alone.
        if (str(s.Status) === 'Inactive' && /Not on the Overview Contact tab/.test(str(s.Notes))) { upd.Status = 'Active'; report.lines.push(first + ' is back on the Contact tab, so they are Active again.'); }
        if (Object.keys(upd).length) { Object.assign(s, upd, { 'Updated At': now }); count('Students updated'); touch('Students'); }
      }
      index();
      onContact[s['Student Key']] = 1;
      matrix.forEach(function (i) {
        var grp = groupOf[cHead[i]];
        if (norm(cell(r, i)) !== 'x' || skillHas[s['Student Key'] + '|' + grp]) return;
        db.Skills.push({ 'Student Key': s['Student Key'], 'Role Group': grp, Level: 'Intermediate', Pinned: false, Source: 'Old sheet', Notes: 'Marked x on the Overview Contact tab.', 'Updated At': now });
        skillHas[s['Student Key'] + '|' + grp] = 1; touch('Skills'); count('Skill levels');
      });
    });
    if (contactRows) {
      if (opts.inactivateMissing !== false) db.Students.forEach(function (s) {
        if (onContact[s['Student Key']] || str(s.Status) !== 'Active' || /Added in (Setup|Hiring|People)|Added by Import students/.test(str(s.Notes))) return;  // students you added (2.25.1: and Settings › General › Backup and move › Import students) in the app (or from Hiring) stay
        s.Status = 'Inactive'; s.Notes = (str(s.Notes) ? str(s.Notes) + ' ' : '') + 'Not on the Overview Contact tab (import ' + now.slice(0, 10) + ').'; s['Updated At'] = now;
        count('Students set inactive'); touch('Students'); major.push(str(s['Scheduling Name']) + ' is not on the Contact tab, so they are now Inactive. Their crews and history stay.');
      });
      index();
    }
    var who = function (name, where) {
      var c = byName[nname(name)] || [], old = !c.length;
      if (old) c = byNameOld[nname(name)] || [];
      if (c.length > 1) { warn('"' + name + '"' + (where ? ' ' + where : '') + ' matches more than one ' + (old ? 'inactive' : 'active') + ' student, so it was skipped.'); return ''; }
      return c.length ? c[0]['Student Key'] : '';
    };
    var known = function (name) { return (byName[nname(name)] || []).length + (byNameOld[nname(name)] || []).length > 0; };
    var nameOf = function (k) { var x = db.Students.filter(function (r) { return r['Student Key'] === k; })[0]; return x ? str(x['Scheduling Name']) : k; };

    /* 4. Event types the old sheet implies: scrimmages where everyone available works */
    var ensureScrimmage = function () {
      if (db['Event Types'].some(function (t) { return str(t['Event Type']) === 'Scrimmage'; })) return;
      var fb = db['Event Types'].filter(function (t) { return str(t['Event Type']) === 'Football'; })[0] || {};
      db['Event Types'].push({ 'Event Type': 'Scrimmage', 'Staffing Mode': 'Everyone', 'Default Timing': str(fb['Default Timing']) || 'Standard', 'Work Before (min)': num(fb['Work Before (min)']) === null ? 150 : num(fb['Work Before (min)']),
        'Work After (min)': num(fb['Work After (min)']) === null ? 30 : num(fb['Work After (min)']), 'Broadcast Lead (min)': num(fb['Broadcast Lead (min)']) === null ? 60 : num(fb['Broadcast Lead (min)']), 'Broadcast Tail (min)': 15,
        'Broadcast Fixed End': '', 'Broadcast By Default': true, 'Availability Form': 'Games', 'Low Stakes': 'No', 'Backups Wanted': '', Notes: 'Everyone available works. Counts as camera practice for skills. Added by the Overview import.' });
      M.roles.forEach(function (r) { db['Crew Templates'].push({ 'Event Type': 'Scrimmage', 'Role Key': r.key, Included: r.key === 'TRAIN' }); });
      touch('Event Types'); touch('Crew Templates');
    };

    /* 5. Shift windows: form questions first (they name each shift), then the Glance call times */
    var shiftsOn = {};
    M.shifts.forEach(function (s) { (shiftsOn[s.date] = shiftsOn[s.date] || []).push(s); });
    var startOf = function (s) { return s.start ? timeMin(s.start.slice(11, 16)) : 0; };
    var fixed = {}, formCols = [], usedQ = {};
    [['Main Availability New', 'Games'], ['Extra Availability New', 'Extra Dates']].forEach(function (f) {
      var head = G(f[0])[0] || [], byDate = {};
      head.forEach(function (h, i) {
        if (i < 2) return;
        var t = str(h), m = /,\s*([A-Za-z]{3,})\.?\s+(\d{1,2})\b/.exec(t); if (!m) return;
        var mi = MONTHS3.indexOf(m[1].slice(0, 3).toLowerCase()); if (mi < 0) return;
        var date = (mi >= 7 ? season : season + 1) + '-' + pad(mi + 1) + '-' + pad(+m[2]);
        var at = /@\s*(\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)/i.exec(t), rng = /-\s*(\d{1,2}(?::\d{2})?\s*[ap]m\s*-\s*\d{1,2}(?::\d{2})?\s*[ap]m)\s*-/i.exec(t);
        var win = rng ? clockRange(rng[1]) : at ? [clockMin(at[1]), null] : null;
        var n = /shift\s*(\d+)/i.exec(t);
        (byDate[date] = byDate[date] || []).push({ col: i, title: t, win: win, n: n ? n[1] : '' });
      });
      Object.keys(byDate).forEach(function (date) {
        var cands = shiftsOn[date] || [];
        byDate[date].sort(function (a, b) { return (a.win ? a.win[0] : 0) - (b.win ? b.win[0] : 0); }).forEach(function (q) {
          var best = null;
          cands.forEach(function (s) {
            if (usedQ[s.key]) return;
            var d = q.win ? Math.abs(startOf(s) - q.win[0]) : 0;
            if (q.n && new RegExp('shift\\s*' + q.n + '\\b', 'i').test(s.name)) d -= 100000;
            if (!best || d < best.d) best = { d: d, s: s };
          });
          // Close in time, named for that shift, or the only shift that day on this form. Anything else is a missing event.
          var ok = best && (best.d <= 120 || (cands.length === 1 && best.s.form === f[1]));
          if (!ok) { warn('The form question "' + q.title + '" has no matching shift in v2' + (best ? ' (the nearest, ' + best.s.label + ', is at a different time)' : '') + '. Add the event in Events, then import again.'); return; }
          usedQ[best.s.key] = 1;
          formCols.push({ form: f[0], group: f[1], col: q.col, shift: best.s.key });
          if (q.win) fixed[best.s.key] = q.win.slice();
        });
      });
    });
    var gl = G('Schedule at a Glance');
    var rowOf = function (label) { for (var i = 0; i < gl.length; i++) if (norm(cell(gl[i], 0)).replace(/:$/, '') === label) return i; return -1; };
    var rDates = rowOf('dates'), rName = rowOf('home team/ event name'), rAway = rowOf('away team (if applicable)'), rCall = rowOf('call time');
    if (gl.length > 1) {
      if (rDates < 0) warn('The Schedule at a Glance tab has no "Dates" row (column A), so no crews were imported. Put the label back and import again.');
      else if (rCall < 0) warn('The Schedule at a Glance tab has no "Call Time" row (column A), so no crews were imported. Put the label back and import again.');
    }
    var roleRows = [];
    if (rCall >= 0) {
      var takenRole = {};
      var roleFor = function (lab) {
        return M.roles.filter(function (r) { return norm(r.name) === lab && !takenRole[r.key]; })[0] ||
          M.roles.filter(function (r) { return norm(r.group) === lab && !takenRole[r.key]; }).sort(function (a, b) { return a.display - b.display; })[0];
      };
      for (var ri = rCall + 1; ri < gl.length; ri++) {
        var lab = norm(cell(gl[ri], 0)).replace(/:$/, '');
        if (lab === 'names') break;
        if (!lab) {
          // A blank row inside the role block is skipped; the block ends at a blank row with no role below it (before "Names").
          var more = false;
          for (var nx = ri + 1; nx < gl.length && !more; nx++) { var nlab = norm(cell(gl[nx], 0)).replace(/:$/, ''); if (nlab === 'names') break; if (nlab && roleFor(nlab)) more = true; }
          if (!more) break;
          continue;
        }
        var role = roleFor(lab);
        if (!role) { warn('The Glance row "' + cell(gl[ri], 0) + '" matches no role.'); continue; }
        takenRole[role.key] = 1; roleRows.push({ row: ri, role: role.key });
      }
    }
    var cols = [];
    var occ = {};
    if (rDates >= 0 && rCall >= 0) (gl[rDates] || []).forEach(function (v, c) {
      if (c < 1) return;
      var date = dateOf(v);
      if (!date) {
        if (str(v)) warn('The Glance date "' + str(v) + '" (column ' + colName(c) + ') is not a date I can read, so that column was skipped. Write it like 10/9/2026.');
        else if (str(cell(gl[rCall], c)) || (rName >= 0 && str(cell(gl[rName], c)))) warn('Glance column ' + colName(c) + ' has no date (a merged cell?), so it was skipped. Put the date in that column, then import again.');
        return;
      }
      occ[date] = occ[date] || 0;
      cols.push({ c: c, date: date, occ: occ[date]++, name: str(cell(gl[rName], c)), away: rAway >= 0 ? str(cell(gl[rAway], c)) : '', callText: str(cell(gl[rCall], c)), call: clockRange(cell(gl[rCall], c)) });
    });
    cols.forEach(function (col) {
      var cands = (shiftsOn[col.date] || []).slice();
      if (!cands.length) { if (col.name) warn('No event on ' + fmtDate(col.date) + ' for "' + col.name + '". Add it in Events, then import again.'); col.shifts = []; return; }
      var win = function (s) { var f = fixed[s.key]; return [f ? f[0] : startOf(s), f && f[1] !== null ? f[1] : null]; };
      var inside = col.call ? cands.filter(function (s) { var w = win(s); return w[0] >= col.call[0] - 15 && w[0] < col.call[1] && (w[1] === null || w[1] <= col.call[1] + 15); }) : [];
      var label = '"' + (col.name || 'A column') + '" on ' + fmtDate(col.date) + ' in the Glance tab';
      if (!inside.length) {
        var named = function (s) { var e = s.event; return (col.away && norm(e.away) === norm(col.away)) || (col.name && (norm(e.name).indexOf(norm(col.name)) >= 0 || norm(col.name).indexOf(norm(e.name)) >= 0)); };
        if (!col.call) {
          // No call time to go by: a name match, or the only shift that day. Never a guess between shifts.
          var hits = cands.filter(named), pick = hits.length === 1 ? hits[0] : !hits.length && cands.length === 1 ? cands[0] : null;
          if (!pick) { warn(label + ' has a call time I cannot read ("' + col.callText + '") and that day has more than one shift, so it was skipped. Write it like 4:30pm-10:30pm, then import again.'); col.shifts = []; return; }
          inside = [pick];
        } else {
          var best = null;
          cands.forEach(function (s) { var d = Math.abs(win(s)[0] - col.call[0]), nm = !!named(s); if (!best || (nm && !best.nm) || (nm === best.nm && d < best.d)) best = { d: d, s: s, nm: nm }; });
          if (best.d > 120 && !best.nm) { warn(label + ' matches no v2 shift at that time. Add it in Events, then import again.'); col.shifts = []; return; }
          if (best.d > 120) { col.far = true; warn(label + ': its call time (' + col.callText + ') is far from the v2 work time for ' + best.s.label + '. The crew was imported; the work time was left as it is. Fix whichever is wrong.'); }
          inside = [best.s];
        }
      }
      col.shifts = inside.map(function (s) { return s.key; });
      if (col.call && inside.length === 1 && !col.far) {
        var f = fixed[inside[0].key];
        if (!f) fixed[inside[0].key] = col.call.slice();
        else if (f[1] === null && col.call[1] > f[0]) f[1] = col.call[1];
      }
    });
    var corrected = {};
    // Apply corrected windows. A single-shift event on the standard rule keeps it and moves the event end;
    // anything else gets custom times on the shift.
    Object.keys(fixed).forEach(function (k) {
      var s = M.shiftByKey[k], f = fixed[k]; if (!s || !s.start || f[1] === null) return;
      if (!(f[1] > f[0] && f[1] - f[0] <= 16 * 60)) { warn(s.label + ' (' + fmtDate(s.date) + '): the old sheet gives a work time of ' + fmtTime(hm(f[0])) + '–' + fmtTime(hm(f[1] % 1440)) + ', which is not a sensible length, so the v2 time was kept.'); return; }
      var cs = startOf(s), ce = cs + Math.round(s.hours * 60);
      if (cs === f[0] && ce === f[1]) return;
      if (s.timing === 'Custom') { count('Custom work times kept'); return; }  // a time you set in the app (or an earlier import) wins
      var ev = s.event, evRow = db.Events.filter(function (e) { return str(e['Event Key']) === ev.key; })[0], shRow = db.Shifts.filter(function (x) { return str(x['Shift Key']) === k; })[0];
      var single = ev.shifts.filter(function (x) { return !x.cancelled; }).length <= 1;
      var stdStart = ev.start && isTime(ev.start) ? timeMin(ev.start) - ev.typeRule.before : null;
      if (single && s.timing === 'Standard' && stdStart === f[0] && evRow) {
        evRow['Event End'] = hm(f[1] - ev.typeRule.after); evRow['Updated At'] = now; touch('Events');
      } else {
        var endDay = f[1] >= 1440 ? addDays(s.date, 1) : s.date;
        Object.assign(shRow, { Timing: 'Custom', 'Custom Start': s.date + 'T' + hm(f[0]), 'Custom End': endDay + 'T' + hm(f[1] % 1440), 'Updated At': now }); touch('Shifts');
      }
      corrected[k] = 1;
      count('Work times corrected'); report.lines.push(s.label + ' (' + fmtDate(s.date) + '): work time is now ' + fmtTime(hm(f[0])) + '–' + fmtTime(hm(f[1] % 1440)) + ', as in the old sheet.');
    });

    M = buildModel(db, { year: year, now: now });  // corrected times from here on
    // The form questions already asked about these shifts: record the real times, so answers stay current.
    (db['Form Map'] || []).forEach(function (q) {
      var s = M.shiftByKey[str(q['Shift Key'])]; if (!s || !corrected[s.key]) return;
      if (str(q['Work Start']).slice(0, 16) === s.start && str(q['Work End']).slice(0, 16) === s.end) return;
      q['Work Start'] = s.start; q['Work End'] = s.end; touch('Form Map');
    });

    /* 6. Crews (Schedule at a Glance) and attendance (Attendance) */
    var att = G('Attendance'), attDates = (att[0] || []).map(dateOf), attRows = {}, attCols = {};
    attDates.forEach(function (d, i) { if (d && i > 0) (attCols[d] = attCols[d] || []).push(i); });
    var attUnknown = [];  // 2.32.0 bug-check: an Attendance name that matches nobody, with a mark that day, keeps that Everyone day's crew on a second run
    att.slice(1).forEach(function (r) { var k = who(cell(r, 0), 'in the Attendance tab'); if (!k && str(cell(r, 0))) attUnknown.push(r); if (k) { if (attRows[k]) warn('"' + str(cell(r, 0)) + '" is in the Attendance tab twice: the lower row was used. Delete the other, then import again.'); attRows[k] = r; } else if (str(cell(r, 0)) && !known(cell(r, 0))) warn('"' + str(cell(r, 0)) + '" in the Attendance tab is not a student, so that row was skipped.'); });
    var stMap = { present: 'Present', tardy: 'Late', late: 'Late', absent: 'Absent', excused: 'Excused', 'left early': 'Left early' };
    var aKeys = [], newKey = function () { var k = nextKey('Assignments', db.Assignments, aKeys); aKeys.push(k); return k; };
    var roleNameOf = function (k) { return (M.roleByKey[k] || { name: k }).name; };
    var replaced = {}, colStatus = [], crewFrom = {};
    cols.forEach(function (col) {
      if (!col.shifts.length) return;
      var where = 'on ' + fmtDate(col.date);
      var texts = roleRows.map(function (rr) { return { role: rr.role, text: str(cell(gl[rr.row], col.c)) }; }).filter(function (x) { return x.text; });
      var everyone = texts.some(function (x) { return /^everyone available$/i.test(x.text); });
      // 2.19.1 (QA): a long cell that is a list of names ("A / B / C / D / E / F") is a crew, not a note.
      var nameList = function (t) { var ps = t.split(/\s*\/\s*/).filter(Boolean); return ps.length >= 2 && ps.every(function (p) { return (byName[nname(p)] || []).length; }); };
      var notes = texts.filter(function (x) { return x.text.length > 40 && !(byName[nname(x.text)] || []).length && !nameList(x.text); });
      var newHire = texts.filter(function (x) { return /^all new hires?$/i.test(x.text); })[0];
      var named = [], unknownNames = 0;
      texts.forEach(function (x) {
        if (notes.indexOf(x) >= 0 || x === newHire || /^everyone available$/i.test(x.text)) return;
        var parts = x.text.split(/\s*\/\s*/).filter(Boolean), ks = parts.map(function (n) { return who(n, where); });
        ks.forEach(function (k, i) { if (!k) unknownNames++; if (!k && !known(parts[i])) warn('"' + parts[i] + '" ' + where + ' (' + roleNameOf(x.role) + ') is not a student on the Contact tab.'); });
        ks = ks.filter(Boolean); if (ks.length) named.push({ role: x.role, students: ks });
      });
      // Attendance for this column: the Attendance column with the same date, in the same order (1st, 2nd…).
      var ac = (attCols[col.date] || [])[col.occ]; if (ac === undefined) ac = -1;
      var status = {};
      if (ac >= 0) Object.keys(attRows).forEach(function (k) { var v = stMap[norm(cell(attRows[k], ac))]; if (v) status[k] = v; });
      colStatus.push({ date: col.date, shifts: col.shifts, status: status });
      col.shifts.forEach(function (sk) {
        var s = M.shiftByKey[sk]; if (!s) return;
        if (s.cancelled) { if (named.length || everyone) report.lines.push(s.label + ' (' + fmtDate(s.date) + ') is cancelled, so its crew in the old sheet was not brought in.'); return; }
        var shRow = db.Shifts.filter(function (x) { return str(x['Shift Key']) === sk; })[0];
        notes.forEach(function (n) { if (shRow && str(shRow.Notes).indexOf(n.text) < 0) { shRow.Notes = (str(shRow.Notes) ? str(shRow.Notes) + ' ' : '') + n.text; touch('Shifts'); } });
        if (everyone && s.mode !== 'Everyone') {
          ensureScrimmage();
          var evRow = db.Events.filter(function (e) { return str(e['Event Key']) === s.eventKey; })[0];
          if (evRow && str(evRow['Event Type']) !== 'Scrimmage') { evRow['Event Type'] = 'Scrimmage'; evRow['Updated At'] = now; touch('Events'); count('Events marked as scrimmages'); report.lines.push(s.label + ' (' + fmtDate(s.date) + ') is now a Scrimmage: everyone available works, and it counts as camera practice.'); }
        }
        var mode = everyone ? 'Everyone' : s.mode;
        var crew = [];  // {role, student, share, first}
        named.forEach(function (n) { n.students.forEach(function (k, i) { crew.push({ role: n.role, student: k, share: n.students.length, first: i === 0 }); }); });
        // Everyone-mode days: whoever came (present or late) attended; absences there were people who said no.
        if (mode === 'Everyone') Object.keys(status).forEach(function (k) { if ((status[k] === 'Present' || status[k] === 'Late') && !crew.some(function (x) { return x.student === k; })) crew.push({ role: 'TRAIN', student: k, share: 1, first: true }); });
        if (!crew.length) return;  // nothing named for this shift (a note-only column): keep its crew; attendance comes below
        // Two Glance columns naming a crew for the same shift: the first one counts, never a silent overwrite.
        if (crewFrom[sk] !== undefined) { warn(s.label + ' (' + fmtDate(s.date) + ') has a crew in two Glance columns (' + colName(crewFrom[sk]) + ' and ' + colName(col.c) + '). Column ' + colName(crewFrom[sk]) + ' was used.'); return; }
        crewFrom[sk] = col.c;
        // Replace whatever v2 had on this shift with the crew from the old sheet (rows that already
        // match keep their key, so running the import again changes nothing).
        var placing = crew.filter(function (x) { return mode === 'Everyone' || x.first; });  // a shared slot keeps the first name; the rest goes to the Work Log
        var keep = {}, mine = db.Assignments.filter(function (a) { return str(a['Shift Key']) === sk; });
        // Rows made or locked in the app win over the old sheet: that shift keeps its crew.
        // An imported row the app later removed, swapped or edited (its Updated At moved on) counts as an app change too.
        var appMade = mine.filter(function (a) {
          return bool(a.Locked) || ['Imported', 'Migrated', 'Sample'].indexOf(str(a.Source)) < 0 ||
            (str(a.Source) === 'Imported' && (str(a.Status) !== 'Scheduled' || str(a['Updated At']) !== str(a['Created At'])));
        });
        if (appMade.length) { warn(s.label + ' (' + fmtDate(s.date) + ') has crew changes made in the app, so its crew there was kept and the Glance crew was not imported.'); return; }
        // 2.32.0 bug-check: on a second run, a name that no longer matches anyone (renamed or graduated in the app) never deletes the crew the first run brought in.
        var attMiss = mode === 'Everyone' && ac >= 0 && attUnknown.some(function (r) { return !!stMap[norm(cell(r, ac))]; });
        if ((unknownNames || attMiss) && mine.some(function (a) { return str(a.Source) === 'Imported'; })) { warn(s.label + ' (' + fmtDate(s.date) + ') has a name in ' + (unknownNames ? 'the Glance' : 'the Attendance tab') + ' that isn\u2019t a student, so its crew there was kept.'); return; }
        placing.forEach(function (x) {
          var hit = mine.filter(function (a) { return str(a.Status) === 'Scheduled' && str(a['Role Key']) === x.role && str(a['Student Key']) === x.student && !keep[str(a['Assignment Key'])]; })[0];
          if (hit) { keep[str(hit['Assignment Key'])] = 1; x.kept = true; }
        });
        var before = db.Assignments.length, changed = false;
        db.Assignments = db.Assignments.filter(function (a) { return str(a['Shift Key']) !== sk || keep[str(a['Assignment Key'])]; });
        if (db.Assignments.length !== before) { replaced[sk] = 1; changed = true; }
        var isOurs = function (w) { return str(w['Shift Key']) === sk && str(w.Notes).indexOf('Overview import') >= 0; };
        var oldLog = db['Work Log'].filter(isOurs), newLog = [], shared = 0, trained = 0;
        db['Work Log'] = db['Work Log'].filter(function (w) { return !isOurs(w); });
        var label = s.date + ' ' + s.label, placed = {};
        placing.forEach(function (x) {
          if (placed[x.student + '|' + x.role]) return;
          placed[x.student + '|' + x.role] = 1;
          if (x.kept) return;
          db.Assignments.push({ 'Assignment Key': newKey(), 'School Year': year, 'Shift Key': sk, 'Role Key': x.role, 'Student Key': x.student, 'Shadow Role': '', Status: 'Scheduled', Locked: false,
            Source: 'Imported', Notes: '', 'Created At': now, 'Updated At': now, 'Student Name': nameOf(x.student), 'Role Name': roleNameOf(x.role), 'Shift Label': label });
          count('Assignments'); changed = true;
        });
        // A shared slot ("Hector/Lam") credits everyone named the whole shift in that position. Someone who
        // also had their own position that night splits the shift between the two.
        crew.filter(function (x) { return x.share > 1; }).forEach(function (x) {
          var own = crew.filter(function (y) { return y.student === x.student && y.role !== x.role && y.share === 1; });
          var part = own.length ? round2(s.hours / (own.length + 1)) : '';
          newLog.push({ 'Shift Key': sk, 'Student Key': x.student, 'Role Key': x.role, Kind: 'Worked', 'School Year': year, Hours: part, Notes: 'Shared slot in the old sheet (Overview import).', 'Recorded At': now });
          own.forEach(function (y) {
            newLog.push({ 'Shift Key': sk, 'Student Key': y.student, 'Role Key': y.role, Kind: 'Worked', 'School Year': year, Hours: '', Notes: 'Own position for the rest of the shift (Overview import).', 'Recorded At': now });
          });
          shared++;
        });
        // "All New Hires" on a training day: the new hires who came trained on the cameras. On an Everyone-mode
        // day they are already attendees (Trainee), which counts as camera time; on any other day log it.
        if (newHire && mode !== 'Everyone' && M.roleByKey.TRAIN) Object.keys(status).forEach(function (k) {
          var st = M.studentByKey[k] || {}; if (st.year !== 1 || (status[k] !== 'Present' && status[k] !== 'Late') || crew.some(function (x) { return x.student === k; })) return;
          newLog.push({ 'Shift Key': sk, 'Student Key': k, 'Role Key': 'TRAIN', Kind: 'Worked', 'School Year': year, Hours: '', Notes: 'Training day: all new hires trained on the cameras (Overview import).', 'Recorded At': now });
          trained++;
        });
        // Same rows as last time: keep the old ones untouched. Different (or removed): write the new set.
        var sig = function (rows) { return rows.map(function (w) { return [str(w['Student Key']), str(w['Role Key']), str(w.Kind), str(w.Hours), str(w.Notes)].join('|'); }).sort().join('\n'); };
        var sameLog = sig(oldLog) === sig(newLog);
        db['Work Log'] = db['Work Log'].concat(sameLog ? oldLog : newLog);
        if (!sameLog) { touch('Work Log'); count('Shared slots', shared); count('New hires trained', trained); }
        // Roles actually used, when they differ from the event type's crew.
        // The shift's roles follow what the old sheet used. For an upcoming shift that drops roles, say so:
        // a crew that is only partly planned would otherwise look fully covered.
        if (mode !== 'Everyone' && shRow) {
          var used = crew.map(function (x) { return x.role; });
          used = used.filter(function (r, i, a) { return a.indexOf(r) === i; }).sort(function (a, b) { return (M.roleByKey[a] || {}).display - (M.roleByKey[b] || {}).display; });
          var have = s.needed.slice().sort().join(','), want = used.slice().sort().join(',');
          if (have !== want) {
            shRow['Roles Override'] = used.join(','); shRow['Updated At'] = now; touch('Shifts'); count('Crews adjusted to what was used');
            var dropped = s.needed.filter(function (r) { return used.indexOf(r) < 0; });
            if (s.end > now && dropped.length) major.push(s.label + ' (' + fmtDate(s.date) + ') is upcoming and its Glance crew has no ' + dropped.map(roleNameOf).join(', ') + ', so those positions were taken off the shift. Add them back in Schedule if they are just not filled yet.');
          }
        }
        if (changed) { touch('Assignments'); count('Shifts with crews'); }
      });
    });
    if (Object.keys(replaced).length) major.push('Replaced the crews already in v2 on ' + plural(Object.keys(replaced).length, 'shift') + ' with the ones from the old sheet.');
    // Attendance: each column's marks go to its own shifts. On a day with more than one shift (the WMI
    // double), someone on a shift whose column has no mark for them takes their mark from that day's other column.
    var onShift = {};
    db.Assignments.forEach(function (a) { if (str(a.Status) === 'Scheduled') (onShift[str(a['Shift Key'])] = onShift[str(a['Shift Key'])] || {})[str(a['Student Key'])] = 1; });
    db['Work Log'].forEach(function (w) { (onShift[str(w['Shift Key'])] = onShift[str(w['Shift Key'])] || {})[str(w['Student Key'])] = 1; });
    var shiftStatus = {}, byDay = {};
    colStatus.forEach(function (cs) {
      (byDay[cs.date] = byDay[cs.date] || []).push(cs);
      cs.shifts.forEach(function (sk) { Object.keys(cs.status).forEach(function (k) { var o = shiftStatus[sk] = shiftStatus[sk] || {}; if (!o[k]) o[k] = cs.status[k]; }); });
    });
    Object.keys(byDay).forEach(function (date) {
      var list = byDay[date], dayShifts = [];
      list.forEach(function (cs) { cs.shifts.forEach(function (sk) { if (dayShifts.indexOf(sk) < 0) dayShifts.push(sk); }); });
      dayShifts.forEach(function (sk) {
        Object.keys(onShift[sk] || {}).forEach(function (k) {
          if ((shiftStatus[sk] || {})[k]) return;
          var ev = (M.shiftByKey[sk] || {}).eventKey;
          var other = list.filter(function (cs) { return cs.shifts.some(function (x) { return (M.shiftByKey[x] || {}).eventKey === ev; }); }).map(function (cs) { return cs.status[k]; }).filter(Boolean)[0];
          if (other) (shiftStatus[sk] = shiftStatus[sk] || {})[k] = other;
        });
      });
      var came = {};
      list.forEach(function (cs) { Object.keys(cs.status).forEach(function (k) { if (cs.status[k] === 'Present' || cs.status[k] === 'Late') came[k] = 1; }); });
      Object.keys(came).forEach(function (k) {
        if (!dayShifts.some(function (sk) { return (onShift[sk] || {})[k]; })) warn((M.studentByKey[k] || { name: k }).name + ' is marked present on ' + fmtDate(date) + ' but is not on that day’s crew in the Glance tab.');
      });
    });
    Object.keys(shiftStatus).forEach(function (sk) {
      var s = M.shiftByKey[sk]; if (!s || s.cancelled) return;
      Object.keys(shiftStatus[sk]).forEach(function (k) {
        if (!(onShift[sk] || {})[k]) return;
        var st = shiftStatus[sk][k];
        var cur = db.Attendance.filter(function (a) { return str(a['Shift Key']) === sk && str(a['Student Key']) === k; })[0];
        // Attendance already on file is never changed by a re-run (like crews, decision 63): what you recorded in the app wins.
        if (cur) return;
        db.Attendance.push({ 'Shift Key': sk, 'Student Key': k, 'School Year': year, Status: st, 'Check In': '', 'Check Out': '', 'Hours Credited': '',  // 2.52.0 (1520): Present is the whole shift, no times written
          Notes: st === 'Late' ? 'Tardy in the old sheet.' : '', 'Recorded At': now });
        touch('Attendance'); count('Attendance rows');
      });
    });

    /* 7. Form answers (Main / Extra Availability New) */
    var bothFor = {};
    var avIdx = {}, answered = {}; db.Availability.forEach(function (a, i) { avIdx[str(a['Student Key']) + '|' + str(a['Shift Key'])] = i; });
    formCols.forEach(function (fc) {
      G(fc.form).slice(1).forEach(function (r) {
        var email = str(cell(r, 1)).toLowerCase(); if (!email) return;
        var stu = byEmail[email]; if (!stu) { var sd = str(settingsMap(db)['Hiring Student Email Domain'] || 'apps.example.invalid').toLowerCase(); warn('A form answer from ' + (email.slice(-sd.length - 1) === '@' + sd ? email : 'an account outside ' + sd) + ' matches no student email.'); return; }  // 2.19.1 (QA): never a personal address in a report
        var ans = str(cell(r, fc.col)); if (!ans) return;
        var both = /both/i.test(ans), answer = both || /^available$/i.test(ans) ? 'Available' : /not\s*available/i.test(ans) ? 'Not Available' : '';
        if (!answer) return;
        if (both) bothFor[stu['Student Key']] = 1;
        var at = stampOf(cell(r, 0));
        var row = { 'Student Key': stu['Student Key'], 'Shift Key': fc.shift, 'School Year': year, Answer: answer, Double: both, 'Source Form': fc.group, 'Response At': at, Email: email, 'Synced At': now };
        var k = stu['Student Key'] + '|' + fc.shift;
        var old = avIdx[k] !== undefined ? db.Availability[avIdx[k]] : null;
        if (old && str(old['Response At']) > at) { count('Newer answers kept'); return; }  // a later answer (from the forms) wins
        if (old && str(old.Answer) === answer && bool(old.Double) === both && str(old['Response At']) === at) return;  // already there
        if (old) db.Availability[avIdx[k]] = row; else { avIdx[k] = db.Availability.length; db.Availability.push(row); }
        touch('Availability'); if (!answered[k]) { answered[k] = 1; count('Form answers'); }
      });
    });
    Object.keys(bothFor).forEach(function (k) {
      var s = db.Students.filter(function (x) { return x['Student Key'] === k; })[0];
      if (s && (!str(s['Doubles OK']) || str(s['Doubles OK']) === 'Ask')) { s['Doubles OK'] = 'Yes'; s['Updated At'] = now; touch('Students'); count('Doubles set to Yes'); }
    });
    if (report.counts['Doubles set to Yes']) report.lines.push(plural(report.counts['Doubles set to Yes'], 'student') + ' asked to work both WMI shifts, so their Doubles setting is now Yes.');
    skipped.forEach(function (t) { report.lines.push('No “' + t[0] + '” tab in the old workbook: ' + t[1] + ' skipped.'); });
    report.lines = major.concat(report.lines);
    return { db: db, report: report, tables: Object.keys(touched) };
  }
  function importSummary(report) {
    var c = report.counts, parts = [];
    var add = function (k, label) { if (c[k]) parts.push(c[k] + ' ' + label); };
    add('Shifts with crews', 'shift crews'); add('Assignments', 'assignments'); add('Attendance rows', 'attendance records'); add('Form answers', 'form answers');
    add('Skill levels', 'starting skill levels'); add('Work times corrected', 'work times corrected'); add('Students updated', 'students updated'); add('Students added', 'students added');
    add('Students set inactive', 'set inactive'); add('Bell periods', 'bell periods'); add('Field trip settings', 'field trip settings'); add('Venue details', 'venue details'); add('Shared slots', 'shared slots'); add('New hires trained', 'new hires trained on cameras');
    add('Events marked as scrimmages', 'scrimmages'); add('Crews adjusted to what was used', 'crews adjusted to the roles used'); add('Doubles set to Yes', 'doubles set to Yes');
    return parts.join(' · ');
  }

  /*END SERVER-ONLY*/
