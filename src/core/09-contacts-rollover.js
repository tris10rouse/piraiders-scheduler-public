/* PiRaiders Core, part 09: points of contact (R-52), the rollover, prep tasks. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0: Rolls over Same date / Date to be set / No (1996, copies with no date keep their times in Notes); no prep owners (1998). */
  /* ------------------------------------------------------------------ 2.40.0 (R-52): points of contact and roll-over
   * Decisions 1167–1188 and 1195, 1196. Contacts are staff and outside organizers, never students. A contact covers a game type at a school
   * (Event Type + School; School blank = both schools), or events by name (Events; next year's event with the same name has them too).
   * Extra events (types with no opponent that aren't run as Independent) take contacts by name only (1195). */
  var CONTACT_TITLES = ['Head coach', 'Assistant coach', 'Athletic coordinator', 'Assistant principal', 'Band director', 'Announcer', 'Organizer', 'Teacher', 'Other'];
  var CONTACT_FILE_HEADERS = ['Name', 'Title', 'School', 'Email', 'Work Phone', 'Event Type', 'Events', 'Dates', 'Files', 'Check Each Year', 'Source', 'Notes'];
  var CONTACTS_ASKED_PREFIX = 'Contacts Asked: ';  // {contact key: date you opened the Ask for dates email}, per school year (SET_OWN_RE)
  /** A file's column name as a Contacts column (Phone means Work Phone: the Sheet's Phone column name is for students, kept on the server). */
  function contactHeader(h) { h = norm(h); return CONTACT_FILE_HEADERS.filter(function (c) { return norm(c) === h; })[0] || ''; }  // bug-check: Work Phone only (a bare Phone column is a student roster's)
  /** A column that belongs to a student list: a contacts file with one is refused (bug-check). */
  var CONTACT_STUDENT_HEAD = /student|personal|district|grade|graduat|parent|guardian|school e-?mail|^phone$|^cell/i;
  function contactDomain(S) { return (str((S || {})['Hiring Student Email Domain']) || 'apps.example.invalid').toLowerCase().replace(/^@+/, ''); }
  /** The school a file names, as your Schools list spells it ("high" → High); else as typed. */
  function contactSchool(M, v) { var t = str(v), l = ((M && M.db && M.db.Lists) || []).map(function (x) { return str(x.Schools); }).filter(Boolean); return l.filter(function (x) { return norm(x) === norm(t); })[0] || t; }
  /** The contact a file row (or an import row) is: same email or same name + school, and the same Event Type when there are several
   * (bug-check: one person who coaches two sports is two rows). taken = keys already matched. */
  function contactMatch(list, r, taken) {
    var em = str(r.Email).toLowerCase(), nm = norm(r.Name) + '|' + norm(r.School), ty = norm(r['Event Type']), sp = norm(r.Sponsor);
    var cands = list.filter(function (c) { var ce = str(c.email !== undefined ? c.email : c.Email).toLowerCase(), cn = norm(c.name !== undefined ? c.name : c.Name) + '|' + norm(c.school !== undefined ? c.school : c.School);
      if (norm(c.sponsor !== undefined ? c.sponsor : c.Sponsor) !== sp) return false;  // 2.46.0 bug-check: a sponsor's contact matches only that sponsor's (never a staff row)
      return !(taken && taken[c.key || c['Contact Key']]) && ((em && ce === em) || (!em && cn === nm) || (em && !ce && cn === nm)); });
    var tyOf = function (c) { return norm(c.type !== undefined ? c.type : c['Event Type']); };
    return cands.filter(function (c) { return tyOf(c) === ty; })[0] || (!ty ? cands[0] : cands.filter(function (c) { return !tyOf(c); })[0]) || (cands.length === 1 && !cands.some(function (c) { return tyOf(c); }) ? cands[0] : null) || null;
  }
  var ROLL_COPY_RE = /^Copied from (\d{4}-\d{2}-\d{2}) \(/;  // planRollover's note on a copied event
  function boolOr(v, dflt) { return str(v) === '' ? dflt : bool(v) || /^(yes|y|x|✓|✔)$/i.test(str(v)); }
  // bug-check: its own name (a later nameKey for Skyward names would replace it: function declarations hoist). Digits count: Day 1 ≠ Day 2.
  function contactNameKey(v) { return norm(v).replace(/[’‘`]/g, "'").replace(/\s*[-–—:·]\s*/g, ' ').trim(); }
  /** The event names a contact row lists ("; " or new lines between). */
  function contactEventNames(v) { return str(v).split(/\s*[;\n]+\s*/).map(function (x) { return cleanText(x); }).filter(Boolean); }
  function contactList(db) {
    return (db.Contacts || []).filter(function (r) { return str(r['Contact Key']); }).map(function (r) {
      var title = str(r.Title);
      return { key: str(r['Contact Key']), name: str(r.Name), title: title, school: str(r.School), email: str(r.Email), phone: str(r['Work Phone']), type: str(r['Event Type']),
        events: contactEventNames(r.Events), dates: boolOr(r.Dates, true), files: boolOr(r.Files, true), checkEach: boolOr(r['Check Each Year'], /head coach/i.test(title)),
        checkedFor: str(r['Checked For']), active: boolOr(r.Active, true), source: str(r.Source), notes: str(r.Notes), sponsor: str(r.Sponsor), row: r };  // 2.46.0 (R-56): sponsor = a sponsor's name
    });
  }
  /** A type a contact can cover as a whole (1195): a game (it has an opponent) or a sport filmed on its own. */
  function contactTypeOk(M, type) { var t = M.types[str(type)]; return !!t && (!!t.opponent || !!t.independent); }
  /** The contacts for an event (active only). purpose 'dates' or 'files' keeps the ones ticked for it, or all of them when none is (1170, 1196). */
  function eventContacts(M, ev, purpose) {
    if (!ev) return [];
    var nk = contactNameKey(ev.name), list = (M.contacts || []).filter(function (c) {
      if (!c.active || c.sponsor) return false;  // 2.46.0 (1331): a sponsor contact covers no events
      if (c.events.some(function (n) { return contactNameKey(n) === nk; })) return true;
      return !!c.type && c.type === ev.type && contactTypeOk(M, c.type) && (!c.school || norm(c.school) === norm(ev.home));  // bug-check: "high" covers High
    });
    if (purpose === 'dates' || purpose === 'files') { var ticked = list.filter(function (c) { return c[purpose]; }); if (ticked.length) return ticked; }
    return list;
  }
  /** What a contact covers, in words: "High Volleyball", "Basketball (both schools)", "Wylie Marching Invitational". */
  function contactCovers(M, c) {
    var out = [];
    if (c.type) out.push(contactTypeOk(M, c.type) ? (c.school ? c.school + ' ' + c.type : c.type + ' (both schools)') : c.type + ' (not a game type: add the events by name)');
    return out.concat(c.events);
  }
  /** Does this event roll over (1177)? Its own Rolls Over, else its type's, else Yes for a type with no opponent that isn't Independent.
   * 2.75.0 (R-95): Scrimmage is No by itself like a game (1984: the football calendar brings next year's); Same date rolls over too (1983). */
  // 2.81.0 (your Change on 1996): Same date, Date to be set (copied with no date) or No; "Yes, same weekday" is gone (an old Yes reads as Date to be set).
  var ROLL_MARKS = ['Same date', 'Date to be set', 'No', 'Yes'];
  var ROLL_CHOICES = ['Same date', 'Date to be set', 'No'];  // what the screens offer
  function rollMarkOf(v) { v = str(v); return v === 'Yes' ? 'Date to be set' : ROLL_MARKS.indexOf(v) >= 0 ? v : ''; }
  function typeRollsAuto(M, type) { var t = M.types[str(type)] || {}; return !(t.opponent || t.independent || str(type) === 'Football' || /^scrimmages?$/i.test(str(type))); }
  function typeRollsOver(M, type) { var t = M.types[str(type)] || {}; return t.rollMark ? t.rollMark !== 'No' : typeRollsAuto(M, type); }
  function rollsOver(M, ev) { return ev.rollMark ? ev.rollMark !== 'No' : typeRollsOver(M, ev.type); }
  /** The words on screen for a Rolls over choice (1983), and for what a blank follows ("Same as Awards (Yes, same weekday)"). */
  function rollMarkLabel(v) { v = rollMarkOf(v); return v === 'Date to be set' ? 'Yes, date to be set' : v === 'Same date' ? 'Yes, same date' : v === 'No' ? 'No' : ''; }
  function typeRollWord(M, type) { var t = M.types[str(type)] || {}; return t.rollMark ? rollMarkLabel(t.rollMark) : typeRollsAuto(M, type) ? 'Yes, date to be set' : 'No'; }
  /** How a copy finds next year's date: 'date' (the same calendar date, 1983) or 'tbd' (no date until you or an import set it: 2.81.0, your
   * Change on 1996; it was 'weekday', 52 weeks on). The event's own choice wins; blank follows its type. */
  function rollDateRule(M, ev) { var m = ev.rollMark || ((M.types[str(ev.type)] || {}).rollMark) || ''; return m === 'Same date' ? 'date' : 'tbd'; }
  /** Next year's date for a copy (1983, 1989): the same date a year on (Feb 29 → Feb 28), or 364 days on; a weekday copy that would land
   * before the new school year (Aug 1) goes a week later. toStart = the new school year's first calendar year. */
  function rolloverDate(ev, rule, toStart, shiftDays) {
    var d = str(ev.date); if (!isDate(d)) return d;
    if (rule === 'tbd') return '';  // 2.81.0 (1996): Date to be set
    if (rule === 'date') { var y = (+d.slice(0, 4) + 1) + d.slice(4); return isDate(y) && addDays(y, 0) === y ? y : y.slice(0, 8) + '28'; }
    var out = addDays(d, shiftDays || 364);
    if (toStart && out < toStart + '-08-01') out = addDays(out, 7);
    return out;
  }
  /** 2.81.0 (your Change on 1996): a Date to be set copy has no date, so a Custom shift's times can't stay as date-times: its clock times wait in
   * the shift's notes ("Copied times: 4:30 PM to 10:15 PM (next day)") and come back on the day you set (planMove, copyTimesBack). */
  var COPY_TIMES_RE = /^Copied times: (\S*) to (\S*)( \(next day\))?$/;
  function copyTimesNote(srow, fromDate) {
    var cs = isDT(srow['Custom Start']) ? str(srow['Custom Start']).slice(0, 16) : '', ce = isDT(srow['Custom End']) ? str(srow['Custom End']).slice(0, 16) : '';
    if (!cs && !ce) return srow;
    var next = ce && dayOf(ce) > (cs ? dayOf(cs) : str(fromDate));
    var line = 'Copied times: ' + (cs ? cs.slice(11) : '-') + ' to ' + (ce ? ce.slice(11) : '-') + (next ? ' (next day)' : '');
    srow['Custom Start'] = ''; srow['Custom End'] = '';
    srow.Notes = line + (str(srow.Notes) ? '\n' + str(srow.Notes) : ''); return srow;
  }
  /** The fields that put a shift's copied times back on a date (and take the note off), or null when it has none. */
  function copyTimesBack(shiftRow, date) {
    var lines = str(shiftRow.Notes).split('\n'), m = COPY_TIMES_RE.exec(lines[0] || ''); if (!m || !isDate(date)) return null;
    var f = { Notes: lines.slice(1).join('\n') };
    if (/^\d{2}:\d{2}$/.test(m[1])) f['Custom Start'] = date + 'T' + m[1];
    if (/^\d{2}:\d{2}$/.test(m[2])) f['Custom End'] = (m[3] ? addDays(date, 1) : date) + 'T' + m[2];
    return f;
  }
  /** 2.75.0 (R-95, 1981): one copy rule. What a copy of an event never keeps: last year's footage, import warning, This is fine ticks,
   * calendar id and board Loaded tick. Used by the rollover and Events › Copy to other dates. */
  var COPY_CLEAN = { 'Checks Hidden': '', 'Calendar ID': '', 'Footage Folder ID': '', 'Footage Count': '', 'Footage Checked At': '', 'Import Note': '', 'Board Loaded': false, Highlights: '' };  // R-161 part 1b: the summer pass's mark is one game's
  /** The notes a copy keeps (1980): the event's own notes without an earlier copy line or last year's footage note. */
  function copyNotes(notes) { return str(notes).split('\n').filter(function (l) { return !ROLL_COPY_RE.test(l) && !/^Old footage: \d/.test(l); }).join('\n').trim(); }
  /* ---- 2.76.0 (R-95 part 2, your Keep on 1994): next year's dates for the copies, by code, from the district calendar */
  var COPY_MATCH_DAYS = 21, COPY_STOP = ['the', 'of', 'a', 'an', 'and', 'at', 'for', 'vs', 'in', 'on', 'to'], COPY_GENERIC = ['day', 'night', 'week', 'school', 'high', 'event', 'program', 'meeting', 'ceremony', 'academy'];
  function copyTokens(s) {
    return str(s).toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(function (w) { return w && COPY_STOP.indexOf(w) < 0; })
      .map(function (w) { return w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; });
  }
  /** Is a copy's name the same thing as a district entry's? Every word of one is in the other (a school as its initials too: WHS = Wylie High
   * School, WEHS = Wylie East High School), and the shorter name has a word that isn't generic (Day alone never matches). */
  function copyNameMatch(a, b) {
    var ta = copyTokens(a), tb = copyTokens(b);
    // every word of the shorter name is in the longer one (or is the initials of 2–5 words in a row there: WHS = Wylie High School), and the
    // longer one says nothing more than generic words (bug-check, 2.76.0: Graduation never meets Graduation Rehearsal, Homecoming never Homecoming Coronation)
    var covers = function (small, big) {
      if (!small.length || !small.some(function (w) { return COPY_GENERIC.indexOf(w) < 0; })) return false;
      var used = big.map(function () { return false; });
      var ok = small.every(function (w) {
        var k = big.indexOf(w); if (k >= 0) { used[k] = true; return true; }
        if (w.length < 2 || /\d/.test(w)) return false;
        for (var i = 0; i < big.length; i++) for (var n = 2; n <= 5 && i + n <= big.length; n++) {
          if (big.slice(i, i + n).map(function (x) { return x.charAt(0); }).join('') === w) { for (var q = i; q < i + n; q++) used[q] = true; return true; }
        }
        return false;
      });
      return ok && big.every(function (w, k) { return used[k] || COPY_GENERIC.indexOf(w) >= 0; });
    };
    return covers(ta, tb) || covers(tb, ta);
  }
  /** The check screen's part for the copies (1994): { copies: [{ i, event, name, date, to, entry, state: move|same, tick }], holidays: [{ event, name, date, holiday }] }.
   * A copy still to confirm (Ask for dates' open ones) is offered the nearest district entry of the same name within 3 weeks; one with no
   * offer that lands on a school holiday (yours or the district's) is flagged. */
  function districtCopies(M, dd) {
    var entries = (dd && dd.entries) || [], mine = daysOffList((M.settings || {})['Hiring Days Off']), dist = (dd && dd.holidays) || [];
    var holidayOn = function (d) { var h = mine.concat(dist).filter(function (r) { return r.from <= d && r.to >= d; })[0]; return h ? (h.name || 'a school holiday') : ''; };
    var copies = [], holidays = [];
    // bug-check (2.76.0): one entry dates one copy. Every (copy, entry) pair that matches, nearest first; each side is taken once.
    // 2.81.0 (your Change on 1996): a copy with no date (Date to be set) is looked for around last year's date a year on.
    // Bug-check (2088): a copy of an undated copy names the original date, so it moves a year on (364 days) for each school year since.
    var anchor = function (x) {
      if (isDate(x.event.date)) return x.event.date; if (!isDate(x.from)) return '';
      var y = +x.from.slice(0, 4) - (+x.from.slice(5, 7) < 8 ? 1 : 0), n = Math.max(1, +str(M.year).slice(0, 4) - y);
      return addDays(x.from, 364 * n);
    };
    var open = askDates(M).copies.filter(function (x) { return x.open && anchor(x); }), pairs = [];
    open.forEach(function (x, ci) {
      entries.forEach(function (en, ei) {
        var gap = Math.abs(Math.round((dtMin(en.from + 'T00:00') - dtMin(anchor(x) + 'T00:00')) / 1440));
        if (gap <= COPY_MATCH_DAYS && copyNameMatch(x.event.name, en.name)) pairs.push({ ci: ci, ei: ei, gap: gap });
      });
    });
    pairs.sort(function (p, q) { return p.gap - q.gap || p.ci - q.ci || p.ei - q.ei; });
    var gotC = {}, gotE = {}, pick = {};
    pairs.forEach(function (p) { if (gotC[p.ci] || gotE[p.ei]) return; gotC[p.ci] = gotE[p.ei] = 1; pick[p.ci] = entries[p.ei]; });
    open.forEach(function (x, ci) {
      var ev = x.event, best = pick[ci];
      if (best) { copies.push({ i: copies.length, event: ev.key, name: ev.name, date: ev.date, to: best.from, entry: best.name, state: best.from === ev.date ? 'same' : 'move', tick: true, board: !!ev.boardOnly }); return; }
      var h = isDate(ev.date) && holidayOn(ev.date); if (h) holidays.push({ event: ev.key, name: ev.name, date: ev.date, holiday: h, board: !!ev.boardOnly });
    });
    return { copies: copies, holidays: holidays };
  }
  /** The ticked offers as row changes (1994): a move to the district's date (its shifts' custom times and prep tasks move with it, planMove)
   * and Date confirmed; Same just confirms. picks = { c<i>: true }. */
  function districtCopyPatches(db, M, plan, picks) {
    var out = []; picks = picks || {};
    ((plan && plan.copies) || []).forEach(function (r) {
      if (!picks['c' + r.i] || !M.eventByKey[r.event]) return;
      if (r.state === 'same') { out.push({ table: 'Events', key: r.event, fields: { Tentative: false } }); return; }
      planMove(db, M, { event: r.event, fields: { 'Event Date': r.to, Tentative: false } }).patches.forEach(function (p) { out.push({ table: p.table, key: p.key, fields: p.fields }); });
    });
    return out;
  }
  /* ---- R-109 part 1 (decisions 3047–3049, 3052, 3055): Find dates for last year's copies, by code, no Claude. A copy with no date is tied to
   * last year's event within 2 weeks of its original that shares a theme word with it, and offered the same gap from this year's twin of
   * that event (same type, same home school, a shared theme word). The district calendar's offer comes first (3049). */
  var TIE_DAYS = 14, TWIN_DAYS = 42, THEME_SKIP = ['game', 'games', 'match', 'meet', 'varsity', 'jv', 'boy', 'girl', 'men', 'mens', 'women', 'womens', 'lady', 'ladies',
    'home', 'away', 'wylie', 'whs', 'wehs', 'weh', 'pirate', 'raider', 'raiders', 'piraider', 'piraiders', 'season', 'first', 'last', 'annual', 'year', 'show', 'live', 'broadcast', 'boxcast', 'slideshow', 'video', 'tournament', 'playoff', 'round'];
  /** A copy line, "Imported from old data" and "Old footage:" are not part of an event's theme (3055). */
  function themeText(name, notes) { return str(name) + '\n' + str(notes).split('\n').filter(function (l) { return !ROLL_COPY_RE.test(l) && !/^Imported from old data/i.test(l) && !/^Old footage: \d/.test(l); }).join('\n'); }
  /** The words that say what an event is about (3055): its name and notes, Sr. = Senior, without schools, sports, Day/Night/Game and other
   * generic words. skip: more words to leave out (this event's schools, the event types). */
  function themeWords(name, notes, skip) {
    var text = themeText(name, notes);
    var out = [];
    copyTokens(text).forEach(function (w) {
      if (w === 'sr' || w === 'srs') w = 'senior';
      if (w.length < 3 || /\d/.test(w) || COPY_GENERIC.indexOf(w) >= 0 || THEME_SKIP.indexOf(w) >= 0 || (skip && skip.indexOf(w) >= 0) || out.indexOf(w) >= 0) return;
      out.push(w);
    });
    return out;
  }
  /** Words never a theme for this data: the event types' words and the schools in Lists (their words and initials). */
  function themeSkip(M) {
    var out = [];
    Object.keys((M && M.types) || {}).forEach(function (t) { copyTokens(t).forEach(function (w) { if (out.indexOf(w) < 0) out.push(w); }); });
    ((M && M.db && M.db.Lists) || []).forEach(function (x) { var t = copyTokens(x.Schools); t.forEach(function (w) { if (out.indexOf(w) < 0) out.push(w); }); if (t.length > 1) out.push(t.map(function (w) { return w.charAt(0); }).join('')); });
    return out;
  }
  function evThemes(e, skip) { return themeWords(e.name, e.notes, skip.concat(copyTokens(e.home), copyTokens(e.away))); }
  function shared(a, b) { return a.filter(function (w) { return b.indexOf(w) >= 0; }); }
  function dayGap(a, b) { return Math.round((dtMin(b + 'T00:00') - dtMin(a + 'T00:00')) / 1440); }
  /** The words for the offer's reason: "2 days before East vs Garland, as last year". */
  function copyWhy(offset, name) {
    return (offset === 0 ? 'The same day as ' : plural(Math.abs(offset), 'day') + (offset < 0 ? ' before ' : ' after ')) + str(name) + ', as last year';
  }
  /** The copies that still need a date (3047): the roll-over's copies still open (Ask for dates) with no date yet. */
  function copiesNeedDate(M) { return askDates(M).copies.filter(function (x) { return x.open && !isDate(x.event.date); }); }
  /** Server side (the page holds one year): every copy that needs a date, tied to last year's event where code can tell (3048).
   * → [{ event, name, last, tiedTo, tiedDate, offset, twin, twinName, offer, why }]; offer '' when there is none (why says what was found). */
  function copyAnchors(M, db) {
    var skip = themeSkip(M), rows = (db.Events || []).filter(function (r) { return /^\d{4}-\d{4}$/.test(str(r['School Year'])) && str(r['School Year']) < str(M.year) && isDate(str(r['Event Date']).slice(0, 10)) && !bool(r.Cancelled); })
      .map(function (r) { return { key: str(r['Event Key']), date: str(r['Event Date']).slice(0, 10), name: str(r['Event Name']), type: str(r['Event Type']), home: str(r['Home School']), away: str(r['Away School']), notes: str(r.Notes) }; });
    var now = M.events.concat(M.boardEvents || []).filter(function (e) { return !e.cancelled && isDate(e.date) && !ROLL_COPY_RE.test(e.notes); });
    return copiesNeedDate(M).map(function (x) {
      var ev = x.event, mine = evThemes(ev, skip), out = { event: ev.key, name: ev.name, last: x.from, tiedTo: '', tiedDate: '', offset: 0, twin: '', twinName: '', offer: '', why: '' };
      if (!isDate(x.from) || !mine.length) return out;
      var cands = rows.filter(function (r) { return norm(r.name) !== norm(ev.name) && Math.abs(dayGap(x.from, r.date)) <= TIE_DAYS; })
        .map(function (r) { return { r: r, words: shared(mine, evThemes(r, skip)) }; }).filter(function (c) { return c.words.length; })
        .sort(function (a, b) { return Math.abs(dayGap(x.from, a.r.date)) - Math.abs(dayGap(x.from, b.r.date)) || a.r.date.localeCompare(b.r.date) || a.r.name.localeCompare(b.r.name); });
      for (var i = 0; i < cands.length; i++) {
        var c = cands[i], offset = dayGap(c.r.date, x.from), cy = +c.r.date.slice(0, 4) - (+c.r.date.slice(5, 7) < 8 ? 1 : 0);
        var aim = addDays(c.r.date, 364 * Math.max(1, +str(M.year).slice(0, 4) - cy));  // bug-check: a copy of a copy ties to the year before last (as districtCopies)
        var twins = now.filter(function (e) { return e.type === c.r.type && norm(e.home) === norm(c.r.home) && Math.abs(dayGap(aim, e.date)) <= TWIN_DAYS && shared(c.words, evThemes(e, skip)).length; })
          .sort(function (a, b) { return Math.abs(dayGap(aim, a.date)) - Math.abs(dayGap(aim, b.date)) || a.date.localeCompare(b.date); });
        if (!i) { out.tiedTo = c.r.name; out.tiedDate = c.r.date; out.offset = offset; }
        if (!twins.length) continue;
        var t = twins[0];
        return Object.assign(out, { tiedTo: c.r.name, tiedDate: c.r.date, offset: offset, twin: t.key, twinName: t.name, offer: addDays(t.date, offset), why: copyWhy(offset, t.name) });
      }
      if (out.tiedTo) out.why = 'Last year ' + copyWhy(out.offset, out.tiedTo).replace(/, as last year$/, '').replace(/^The same/, 'the same') + '; not on this year’s calendar yet';
      return out;
    });
  }
  /** The window's rows (3047, 3049): every copy that needs a date, the district calendar's offer first (dd: what Api.districtCalendar read,
   * or null), then the tied event's (anchors: copyAnchors' answer from the server), else no offer yet. An offer that is past or outside this
   * school year is left out. → { rows: [{ i, event, name, last, offer, source: 'district'|'tied'|'', why, tick }], plan } */
  function findDates(M, anchors, dd) {
    var plan = dd ? districtCopies(M, dd) : { copies: [], holidays: [] }, today = dayOf(M.now), y = M.yearRow || {};
    var first = str(y['First Day']).slice(0, 10), lastDay = str(y['Last Day']).slice(0, 10), byA = {};
    (anchors || []).forEach(function (a) { if (a && a.event) byA[a.event] = a; });
    var ok = function (d) { return isDate(d) && d >= today && (!isDate(first) || d >= first) && (!isDate(lastDay) || d <= lastDay); };
    var rows = copiesNeedDate(M).map(function (x, i) {
      var ev = x.event, dist = plan.copies.filter(function (c) { return c.event === ev.key; })[0], a = byA[ev.key] || {};
      var row = { i: i, event: ev.key, name: ev.name, last: x.from, offer: '', source: '', why: '', tick: false, board: !!ev.boardOnly };
      if (dist && ok(dist.to)) return Object.assign(row, { offer: dist.to, source: 'district', why: 'On the district calendar: ' + dist.entry, tick: true });
      if (ok(a.offer)) return Object.assign(row, { offer: a.offer, source: 'tied', why: a.why, tick: true });
      return Object.assign(row, { why: a.why || '' });
    });
    return { rows: rows, plan: plan };
  }
  /** Set the ticked dates (3052): each ticked row's date (the date box, or its offer), with its shifts and prep tasks (planMove). The copy
   * stays to confirm, except the district calendar's own date. picks = { <i>: 'YYYY-MM-DD' } (only ticked rows). → [{ table, key, fields }] */
  function findDatePatches(db, M, fd, picks) {
    var out = []; picks = picks || {};
    ((fd && fd.rows) || []).forEach(function (r) {
      var d = str(picks[r.i]); if (!isDate(d) || !M.eventByKey[r.event]) return;
      var fields = { 'Event Date': d }; if (r.source === 'district' && d === r.offer) fields.Tentative = false;
      planMove(db, M, { event: r.event, fields: fields }).patches.forEach(function (p) { out.push({ table: p.table, key: p.key, fields: p.fields }); });
    });
    return out;
  }
  /* ---- R-109 part 2 (decisions 3050, 3051, 3059): Ask Claude about the N left. One call for every copy the window has no offer for, only on
   * his press. What goes (copyDatesAsk, 3059): each copy's name and type, last year's date and weekday, last year's events within 3 weeks and
   * this year's events in the same weeks (name, type, date, weekday, notes without copy lines, emails, phones or links); never a crew or a
   * student (the server scrubs names too). What comes back is checked by the app (copyDatesMerge, 3051): a date outside this school year, past,
   * or on a school holiday is dropped; the rest show unticked, marked Claude, with its reason. Nothing is saved until Set the ticked dates. */
  var COPY_ASK_MAX = 40, COPY_ASK_DAYS = 21, COPY_ASK_EVENTS = 30, COPY_WHY_MAX = 160;
  var COPY_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var COPY_DATES_RULES = [
    'You help a high-school broadcast crew put dates on events it copied from last school year. Each copy is an event that happened last year (a coronation, a senior night, a banquet, a ceremony, a slideshow for the scoreboard) and needs a date this year.',
    'For each copy you get: event (its key), name, type, last_year_date and last_year_weekday, last_year_events (the crew\'s events within 3 weeks of it last year) and this_year_events (the events already on this year\'s calendar in the same weeks). Each event has name, type, date, weekday and notes. You also get the school year\'s first and last day and today.',
    'Answer one item per copy: { event, date, tied_to, reason }.',
    '- date: the most likely date this year, as YYYY-MM-DD, or "" when nothing in what you were given points to one. Never a date before today or outside the school year.',
    '- Look for what the copy was tied to last year: an event a set number of days before or after it with the same theme (Homecoming, Senior Night, Prom, Graduation, a sport\'s last home game, a banquet at the end of a season). If this year\'s calendar has that event, keep the same gap. If not, the same weekday in the same week of the year is a weaker guess: say so in the reason.',
    '- tied_to: the name of this year\'s event you tied it to, or "".',
    '- reason: a few plain words for the teacher, e.g. "2 days before East vs Garland (Homecoming), as last year" or "Same Thursday as last year; no Senior Night game on the calendar yet".',
    '- Never write a person\'s name. No value starts with =, +, - or @. Answer only in the form asked.'
  ].join('\n');
  var COPY_DATES_SCHEMA = { type: 'object', additionalProperties: false, required: ['answers'], properties: { answers: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['event', 'date', 'tied_to', 'reason'], properties: { event: { type: 'string' }, date: { type: 'string' }, tied_to: { type: 'string' }, reason: { type: 'string' } } } } } };
  function weekdayOf(d) { return isDate(d) ? COPY_WEEKDAYS[((dayGap('2023-01-01', d) % 7) + 7) % 7] : ''; }  // Jan 1, 2023 was a Sunday (pure arithmetic, no Date)
  /** An event's notes for Claude: no copy or "Imported from old data" lines, no emails, phones or links, one line, cut short. */
  function copyAskNotes(name, notes) { return checkinClean(themeText('', notes).replace(/^\n/, '')).replace(/\s+/g, ' ').trim().slice(0, 200); }
  /** Server side (3059): what goes to Claude for the copies keyed in `keys` (the window's rows with no offer) that still need a date.
   * → { today, first, last, copies: [{ event, name, type, last_year_date, last_year_weekday, last_year_events, this_year_events }] } */
  function copyDatesAsk(M, db, keys) {
    var want = {}; (keys || []).forEach(function (k) { want[str(k)] = 1; });
    var y = M.yearRow || {}, out = { today: dayOf(M.now), first: str(y['First Day']).slice(0, 10), last: str(y['Last Day']).slice(0, 10), copies: [] };
    var past = (db.Events || []).filter(function (r) { return /^\d{4}-\d{4}$/.test(str(r['School Year'])) && str(r['School Year']) < str(M.year) && isDate(str(r['Event Date']).slice(0, 10)) && !bool(r.Cancelled); })
      .map(function (r) { return { name: str(r['Event Name']), type: str(r['Event Type']), date: str(r['Event Date']).slice(0, 10), notes: str(r.Notes) }; });
    var now = M.events.concat(M.boardEvents || []).filter(function (e) { return !e.cancelled && isDate(e.date) && !ROLL_COPY_RE.test(e.notes); })
      .map(function (e) { return { name: e.name, type: e.type, date: e.date, notes: e.notes }; });
    var one = function (e) { return { name: e.name, type: e.type, date: e.date, weekday: weekdayOf(e.date), notes: copyAskNotes(e.name, e.notes) }; };
    var near = function (list, d) { return list.filter(function (e) { return Math.abs(dayGap(d, e.date)) <= COPY_ASK_DAYS; }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name); }).slice(0, COPY_ASK_EVENTS).map(one); };
    copiesNeedDate(M).forEach(function (x) {
      var ev = x.event; if (!want[ev.key] || out.copies.length >= COPY_ASK_MAX) return;
      var from = isDate(x.from) ? x.from : '', cy = from ? +from.slice(0, 4) - (+from.slice(5, 7) < 8 ? 1 : 0) : 0;
      var aim = from ? addDays(from, 364 * Math.max(1, +str(M.year).slice(0, 4) - cy)) : '';  // a copy of a copy: the same weeks this year
      out.copies.push({ event: ev.key, name: ev.name, type: str(ev.type), last_year_date: from, last_year_weekday: weekdayOf(from),
        last_year_events: from ? near(past.filter(function (r) { return norm(r.name) !== norm(ev.name) || r.date !== from; }), from) : [], this_year_events: aim ? near(now, aim) : [] });
    });
    return out;
  }
  /** About what the call costs, in dollars, before it is sent: the rules and ~900 tokens a copy in, ~80 a copy out. */
  function copyDatesCost(n, model) {
    var m = AI_MODELS.filter(function (x) { return x[0] === model; })[0] || AI_MODELS[0]; n = Math.min(Math.max(0, +n || 0), COPY_ASK_MAX);
    return Math.round(((1000 + 900 * n) * m[2] + (150 + 80 * n) * m[3])) / 1e6;
  }
  /** Claude's answers into the window's rows (3051): only rows with no offer yet; a date that isn't a real day, is past, outside this school year
   * or on a school holiday (yours in Hiring Days Off, or the district calendar's, dd) is dropped. → { fd (a new one), added, dropped } */
  function copyDatesMerge(M, fd, answers, dd) {
    var y = M.yearRow || {}, today = dayOf(M.now), first = str(y['First Day']).slice(0, 10), last = str(y['Last Day']).slice(0, 10);
    var off = daysOffList((M.settings || {})['Hiring Days Off']).concat((dd && dd.holidays) || []);
    var holiday = function (d) { return off.some(function (h) { return h && h.from <= d && h.to >= d; }); };
    var by = {}; (Array.isArray(answers) ? answers : []).forEach(function (a) { if (a && typeof a === 'object' && str(a.event) && !by[str(a.event)]) by[str(a.event)] = a; });
    var added = 0, dropped = 0;
    var rows = ((fd && fd.rows) || []).map(function (r) {
      var a = by[r.event]; if (r.source || !a) return r;
      var d = str(a.date).trim(); if (!d) return r;
      if (!isDate(d) || addDays(d, 0) !== d || d < today || (isDate(first) && d < first) || (isDate(last) && d > last) || holiday(d)) { dropped++; return r; }
      var why = cleanText(str(a.reason).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ')).trim().slice(0, COPY_WHY_MAX) || (str(a.tied_to) ? 'tied to ' + cleanText(str(a.tied_to)).slice(0, 80) : 'a guess');
      added++;
      return Object.assign({}, r, { offer: d, source: 'claude', why: 'Claude: ' + why, tick: false });
    });
    return { fd: Object.assign({}, fd, { rows: rows }), added: added, dropped: dropped };
  }
  /** 2.75.0 (R-95, 1988): what is still out at the year end: independent kits not returned (the equipment form) and Inventory lends not back.
   * [{ kind: 'kit'|'lend', label, who, due, late, item }] */
  function yearEndKitsOut(M) {
    var kits = equipKitsOut(M), out = kits.map(function (k) { var st = M.studentByKey && M.studentByKey[k.student]; return { kind: 'kit', label: k.kit, who: st ? weeklyName(st) : '', due: k.due, late: k.late, item: '' }; });
    invItems(M).forEach(function (it) {
      if (it.status === 'Retired' || it.formKit) return;
      var o = invOut(M, it, null, kits); if (o && o.lent) out.push({ kind: 'lend', label: invLabel(it), who: invWho(M, o.who), due: o.due || '', late: !!o.late, item: it.key });
    });
    return out;
  }
  /** The events the rollover copies by default (1178): not cancelled, not imported from old data, Rolls over Yes. */
  function rolloverEvents(M) { return M.events.concat(M.boardEvents || []).filter(function (e) {  // 2.67.0 (R-88): board-only events roll over too
    return !e.cancelled && !e.old && !e.independent && rollsOver(M, e); }); }
  /** The day the rollover started this school year ("Started by rollover 2027-07-28" on School Years), else '' . */
  function rolloverDay(M) { var m = /Started by rollover (\d{4}-\d{2}-\d{2})/.exec(str((M.yearRow || {}).Notes || '')); if (m) return m[1];
    var r = (M.db['School Years'] || []).filter(function (y) { return str(y['School Year']) === M.year; })[0]; m = /Started by rollover (\d{4}-\d{2}-\d{2})/.exec(str(r && r.Notes)); return m ? m[1] : ''; }
  function contactsAsked(S, year) {
    var o; try { o = JSON.parse(str((S || {})[CONTACTS_ASKED_PREFIX + year]) || '{}'); } catch (e) { return {}; }
    var out = {}; if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach(function (k) { if (isDate(o[k]) && dayOf(o[k]) === addDays(o[k], 0)) out[k] = o[k]; });  // bug-check: a hand-typed value that isn't a real date is ignored
    return out;
  }
  /** Ask for dates (1181, 1182, 1196): this year's copies the rollover made, grouped by the contact to ask. Football never rolls over,
   * so it is never here. { copies, confirmed, byContact: [{ contact, events, open, asked }], none: [open events with no contact] }. */
  function askDates(M) {
    var asked = contactsAsked(M.settings, M.year), by = {}, order = [], none = [], copies = [];
    M.events.concat(M.boardEvents || []).forEach(function (e) {  // 2.75.0 (R-95, 1979): board only copies are asked for too
      var m = ROLL_COPY_RE.exec(e.notes); if (!m || e.independent) return;
      var x = { event: e, from: m[1], open: !e.cancelled && e.tentative && !(e.date && e.date < dayOf(M.now)) }; copies.push(x);  // bug-check: a date already past isn't asked for
      var cs = eventContacts(M, e, 'dates');
      if (!cs.length) { if (x.open) none.push(x); return; }
      cs.forEach(function (c) { if (!by[c.key]) { by[c.key] = { contact: c, events: [], open: 0, asked: str(asked[c.key]) }; order.push(c.key); } by[c.key].events.push(x); if (x.open) by[c.key].open++; });
    });
    var byContact = order.map(function (k) { return by[k]; }).sort(function (a, b) { return a.contact.name.localeCompare(b.contact.name); });
    return { copies: copies, confirmed: copies.filter(function (x) { return !x.open; }).length, byContact: byContact, none: none };
  }
  /** Contacts with Check each year not yet checked for this school year (1174, 1183). */
  function coachesToCheck(M) { return (M.contacts || []).filter(function (c) { return c.active && c.checkEach && !c.sponsor && c.checkedFor !== M.year; }); }
  /** The email for an ask (1176): kind 'dates' (events = askDates entries), 'files' (one event), or 'hello' (one event, just the subject).
   * Returns { to, subject, body } for Outlook; the page makes the mailto link. Never a student. */
  function contactMail(M, contacts, kind, o) {
    o = o || {}; var S = M.settings || {}, prog = str(S['Program Name']) || 'PiRaiders';
    var EM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, mailable = contacts.filter(function (c) { return EM.test(str(c.email)); });
    if (mailable.length) contacts = mailable;  // bug-check: the greeting names only the people the email goes to
    var firsts = contacts.map(function (c) { return str(c.name).split(/\s+/)[0]; }).filter(Boolean);
    var hi = 'Hi' + (firsts.length ? ' ' + (firsts.length > 2 ? firsts.slice(0, -1).join(', ') + ' and ' + firsts.slice(-1) : firsts.join(' and ')) : '') + ',';
    var to = contacts.map(function (c) { return str(c.email); }).filter(function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }).join(',');
    if (kind === 'dates') {
      var lines = (o.events || []).filter(function (x) { return x.open !== false; }).map(function (x) { return '- ' + x.event.name + ' (last year: ' + fmtDate(x.from) + ')'; });
      return { to: to, subject: prog + ' broadcast dates for ' + M.year, body: hi + '\n\nWe\'re planning the ' + prog + ' broadcast schedule for ' + M.year + '. Do you have this year\'s dates for:\n' + lines.join('\n') + '\n\nThank you!' };
    }
    var ev = o.event || {};
    if (kind === 'files') return { to: to, subject: 'Script: ' + str(ev.name) + ' (' + fmtDate(ev.date) + ')', body: hi + '\n\nCould you send the script for ' + str(ev.name) + ' on ' + fmtDate(ev.date) + '? We load it before the broadcast.\n\nThank you!' };  // 2.69.0 (R-97): no AV sheets any more
    return { to: to, subject: str(ev.name) + (ev.date ? ' (' + fmtDate(ev.date) + ')' : ''), body: hi + '\n\n' };
  }
  /** Update contacts from a file… (1187): rows = objects with CONTACT_FILE_HEADERS (from a CSV or Google Sheet). Matches by email, then
   * name + school. A new head coach for a sport at a school replaces the active one there (it becomes Inactive, history kept).
   * Returns { items: [{ kind: new|changed|replaced|same|skip, row, cur, fields, replaces, why }], counts }. Nothing is written here. */
  function contactFilePlan(M, rows, o) {
    o = o || {}; var cur = (M.contacts || []).filter(function (c) { return !c.sponsor; }), items = [], seen = Object.create(null), taken = Object.create(null);  // 2.49.1: names like "Constructor". 2.46.0 bug-check: a coaches file never rewrites a sponsor's contact
    var FIELDS = ['Name', 'Title', 'School', 'Email', 'Work Phone', 'Event Type', 'Events', 'Source', 'Notes'];
    (rows || []).forEach(function (r0) {
      var r = {}; Object.keys(r0 || {}).forEach(function (k) { var h = contactHeader(k); if (h) r[h] = typeof r0[k] === 'string' ? cleanText(r0[k]) : r0[k]; });
      if (r.Email) r.Email = str(r.Email).toLowerCase();  // addresses are kept in lower case (as People › Contacts does)
      if ('School' in r) r.School = contactSchool(M, r.School);  // bug-check: "high" is High
      var name = str(r.Name), email = str(r.Email).toLowerCase();
      if (!name) { if (Object.keys(r).some(function (k) { return str(r[k]); })) items.push({ kind: 'skip', row: r, why: 'no name' }); return; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { items.push({ kind: 'skip', row: r, why: 'the email isn\'t an address' }); return; }
      var sig = (email || norm(name) + '|' + norm(r.School)) + '|' + norm(r['Event Type']); if (seen[sig]) { items.push({ kind: 'skip', row: r, why: 'twice in the file' }); return; } seen[sig] = 1;  // one row per person and sport
      if (r['Event Type'] && !M.types[str(r['Event Type'])]) { items.push({ kind: 'skip', row: r, why: 'no event type "' + str(r['Event Type']) + '" in Settings › Crews › Event types' }); return; }
      var c = contactMatch(cur, r, taken);
      if (c) {
        taken[c.key] = 1;
        var f = {}; FIELDS.forEach(function (k) { if (k in r && str(r[k]) !== '' && str(r[k]) !== str(c.row[k])) f[k] = r[k]; });
        if (!c.active) f.Active = true;
        if (f.Title && /head coach/i.test(str(f.Title)) && !c.checkEach) f['Check Each Year'] = true;  // bug-check: promoted to head coach
        items.push({ kind: Object.keys(f).filter(function (k) { return k !== 'Source'; }).length ? 'changed' : 'same', row: r, cur: c, fields: f }); return;  // where it came from alone isn't a change
      }
      items.push({ kind: 'new', row: r });
    });
    // A new head coach at a sport and school replaces the one there (1187); someone in the file is never replaced.
    items.forEach(function (it) {
      var promoted = it.kind === 'changed' && it.fields.Title && /head coach/i.test(str(it.fields.Title)) && !/head coach/i.test(it.cur.title);  // bug-check: an assistant becomes head coach
      if ((it.kind !== 'new' && !promoted) || !/head coach/i.test(str(it.row.Title)) || !it.row['Event Type']) return;
      var old = cur.filter(function (c) { return c.active && !taken[c.key] && (!it.cur || c.key !== it.cur.key) && /head coach/i.test(c.title) && norm(c.type) === norm(it.row['Event Type']) && norm(c.school) === norm(it.row.School); });
      if (old.length) { if (it.kind === 'new') it.kind = 'replaced'; it.replaces = old; old.forEach(function (c) { taken[c.key] = 1; }); }
    });
    var counts = {}; items.forEach(function (it) { counts[it.kind] = (counts[it.kind] || 0) + 1; });
    return { items: items, counts: counts };
  }
  /** A contacts file's grid (CSV or Google Sheet: headers in row 1) as rows of CONTACT_FILE_HEADERS only. Students are never contacts: a row
   * with a student's school email (Hiring Student Email Domain) is dropped, and a file without a Name column and a Title or Event Type column
   * is refused (it isn't a contacts file). Returns { rows, dropped, error }. */
  function contactFileRows(grid, S, known) {
    var raw = ((grid || [])[0] || []).map(function (h) { return str(h).trim(); }), head = raw.map(contactHeader);
    if (head.indexOf('Name') < 0 || (head.indexOf('Title') < 0 && head.indexOf('Event Type') < 0)) return { rows: [], dropped: 0, error: 'This isn’t a contacts file: it needs a Name column and a Title or Event Type column (the PiRaiders contacts skill writes one).' };
    if (raw.some(function (h, i) { return !head[i] && h && CONTACT_STUDENT_HEAD.test(h); })) return { rows: [], dropped: 0, error: 'This looks like a list of students (it has a ' + raw.filter(function (h, i) { return !head[i] && CONTACT_STUDENT_HEAD.test(h); })[0] + ' column). Contacts are staff only: use the PiRaiders contacts skill’s file.' };
    var dropped = 0, rows = [];
    (grid || []).slice(1).forEach(function (r) {
      var o = {}; head.forEach(function (h, i) { if (h) o[h] = str((r || [])[i]).trim(); });
      if (!Object.keys(o).some(function (k) { return o[k]; })) return;
      // a student's school email anywhere in the row, or a student (or applicant) the Sheet knows: never a contact
      if (contactIsStudent(o, S, known, r || [])) { dropped++; return; }
      rows.push(o);
    });
    return { rows: rows, dropped: dropped, error: '' };
  }
  /** The students and applicants a contacts file must never bring in (bug-check): their emails and full names, for contactFileRows. */
  function contactKnownPeople(db) {
    var e = Object.create(null), n = Object.create(null),  // 2.49.1: a name like "Constructor" isn't a known person
      addE = function (v) { v = str(v).toLowerCase(); if (v) e[v] = 1; }, addN = function (f, l) { var k = fold(str(f) + ' ' + str(l)); if (str(f) && str(l)) n[k] = 1; };  // 2.61.1: José García = Jose Garcia
    (db.Students || []).forEach(function (s) { addE(s['Student Email']); addE(s['Personal Email']); addN(s['First Name'], s['Last Name']); addN(s['Scheduling Name'], s['Last Name']); });
    (db.Applicants || []).forEach(function (a) { addE(a['School Email']); addE(a['Personal Email']); addN(a['First Name'], a['Last Name']); addN(a['Preferred Name'], a['Last Name']); });
    return { emails: e, names: n };
  }
  /** Whether a contact row is really a student (verification round): a student's school email in any of its values, or a student or
   * applicant the Sheet knows by email or name. Every way into Contacts uses it: the contacts file, Import data and a settings file. */
  function contactIsStudent(r, S, known, cells) {
    var sd = '@' + contactDomain(S), kn = known || {}, kE = kn.emails || {}, kN = kn.names || {}, em = str((r || {}).Email).toLowerCase();
    var vals = cells || Object.keys(r || {}).map(function (k) { return r[k]; });
    var knownIn = function (c) { return (str(c).toLowerCase().match(/[^\s<>(),;:"']+@[^\s<>(),;:"']+/g) || []).some(function (e) { return !!kE[e.replace(/[.]+$/, '')]; }); };  // 2.46.0 verification: a known student's personal email in any cell, not just Email
    return vals.some(function (c) { return str(c).toLowerCase().indexOf(sd) >= 0 || knownIn(c); }) || !!(em && Object.prototype.hasOwnProperty.call(kE, em)) || !!(str((r || {}).Name) && Object.prototype.hasOwnProperty.call(kN, fold(r.Name)));
  }
  /** The row changes for a planned file (picks = item indexes to apply; all but skips when absent). Checked For = this year on everyone in it. */
  function contactFileOps(M, plan, picks, o) {
    o = o || {}; var ops = [], used = [], now = str(o.now || M.now), keyRows = (M.db.Contacts || []).concat(o.keyMax ? [{ 'Contact Key': o.keyMax }] : []);
    plan.items.forEach(function (it, i) {
      if (it.kind === 'skip' || (picks && !picks[i])) return;
      if (it.kind === 'new' || it.kind === 'replaced') {
        var k = nextKey('Contacts', keyRows, used); used.push(k);
        var row = { 'Contact Key': k, Name: '', Title: '', School: '', Email: '', 'Work Phone': '', 'Event Type': '', Events: '', Dates: true, Files: true, 'Check Each Year': /head coach/i.test(str(it.row.Title)), 'Checked For': M.year, Active: true, Source: '', Notes: '', 'Updated At': now };
        CONTACT_FILE_HEADERS.forEach(function (h) { if (h in it.row && str(it.row[h]) !== '') row[h] = ['Dates', 'Files', 'Check Each Year'].indexOf(h) >= 0 ? boolOr(it.row[h], row[h]) : it.row[h]; });
        ops.push({ table: 'Contacts', key: k, row: row });
        (it.replaces || []).forEach(function (c) { ops.push({ table: 'Contacts', key: c.key, patch: { Active: false, Notes: (c.notes ? c.notes + '\n' : '') + 'Replaced by ' + str(it.row.Name) + ' (' + M.year + ')', 'Updated At': now } }); });
        return;
      }
      ops.push({ table: 'Contacts', key: it.cur.key, patch: Object.assign({}, it.fields, { 'Checked For': M.year, 'Updated At': now }) });
      (it.replaces || []).forEach(function (c) { ops.push({ table: 'Contacts', key: c.key, patch: { Active: false, Notes: (c.notes ? c.notes + '\n' : '') + 'Replaced by ' + str(it.row.Name) + ' (' + M.year + ')', 'Updated At': now } }); });
    });
    return ops;
  }
  /** Backlog B-09 (PS2): Import contacts' counts, from the same row changes the import makes, so the check screen's button ("Add 2 ·
   * Update 3") and the message after it ("2 contacts added, 3 contacts updated") always agree. picks = the ticked items (index → true);
   * the unchanged ones are always marked Checked, as Bring in does. A new head coach is one added and each coach they replace one updated. */
  function contactFileCounts(M, plan, picks) {
    var on = {}; (plan.items || []).forEach(function (it, i) { on[i] = it.kind === 'same' || !!(picks && picks[i]); });
    var ops = contactFileOps(M, plan, on, {}), add = ops.filter(function (x) { return x.row; }).length;
    return { add: add, update: ops.length - add };
  }

  /* ------------------------------------------------------------------ rollover */
  /** 2.75.0 (R-95): the settings the rollover moves a year (1985), and what stays as it is (1990: the last step and How it works). */
  var ROLL_HIRING_DATES = ['Hiring Applications Open', 'Hiring Applications Close', 'Hiring Interviews Until', 'Hiring Decisions By', 'Hiring PCF Start Date'];
  var ROLL_CARRIED = ['Students (returning)', 'Skills', 'Roles', 'Event types', 'Crew templates', 'Event prep checklist', 'Contacts', 'Sponsors', 'Playback systems and recurring media', 'Run of show templates, the ad slot template and Video names', 'Venues, campuses and the bell schedule', 'Calendar links', 'Inventory and repairs', 'Your To-do tasks', 'Your settings'];
  function nextYearName(year) { var a = +String(year).slice(0, 4); return (a + 1) + '-' + (a + 2); }
  /** Plan the move to the next school year. Returns row changes; nothing is applied here.
   * options: { copyEvents: [event keys], graduate: true, shiftDays: 364 }. 2.40.0 (R-52, 1178): the events to copy; without copyEvents,
   * the events that roll over (rolloverEvents). copyTypes (the old way: whole types) still works. */
  function planRollover(db, M, options) {
    var o = Object.assign({ copyTypes: null, copyEvents: null, graduate: true, shiftDays: 364, stamp: M.now }, options || {});
    var copyOk = o.copyEvents ? function (e) { return o.copyEvents.indexOf(e.key) >= 0; } : o.copyTypes ? function (e) { return o.copyTypes.indexOf(e.type) >= 0; }
      : function (e) { return rolloverEvents(M).indexOf(e) >= 0; };
    var from = M.year, to = nextYearName(from), toStart = +to.slice(0, 4);
    var changes = [], summary = { from: from, to: to, graduates: [], returning: [], incoming: [], events: [], shifts: 0, carried: [] };
    var put = function (table, before, after) { changes.push({ table: table, key: rowKey(table, after || before), before: before, after: after }); };
    (db['School Years'] || []).forEach(function (y) {
      if (str(y['School Year']) === from) put('School Years', y, Object.assign({}, y, { Status: 'Closed', 'Closed At': o.stamp }));
    });
    var existing = (db['School Years'] || []).filter(function (y) { return str(y['School Year']) === to; })[0];
    var nyr = { 'School Year': to, 'Season Start Year': toStart, 'First Day': toStart + '-08-01', 'Last Day': (toStart + 1) + '-07-31', Status: 'Active', 'Archive URL': '', 'Closed At': '', Notes: 'Started by rollover ' + dayOf(o.stamp) };
    put('School Years', existing || null, existing ? Object.assign({}, existing, { Status: 'Active', Notes: (str(existing.Notes) ? str(existing.Notes) + '\n' : '') + 'Started by rollover ' + dayOf(o.stamp) }) : nyr);  // 2.40.0 bug-check: the day the To-do counts from
    var setting = (db.Settings || []).filter(function (s) { return str(s.Setting) === 'Active School Year'; })[0];
    put('Settings', setting || null, Object.assign({}, setting || { Setting: 'Active School Year', Notes: '' }, { Value: to }));
    // 1304 (2.44.0): Senior Fast Track From moves forward one year (it only counts in its own school year; otherwise it falls back to Apr 1)
    var sffRow = (db.Settings || []).filter(function (s) { return str(s.Setting) === 'Senior Fast Track From'; })[0], sffV = sffRow ? str(sffRow.Value).slice(0, 10) : '';
    if (sffRow && isDate(sffV) && sffV >= from.slice(0, 4) + '-08-01' && sffV <= (+from.slice(0, 4) + 1) + '-07-31') {
      var sffN = (+sffV.slice(0, 4) + 1) + sffV.slice(4); if (sffN.slice(5) === '02-29') sffN = sffN.slice(0, 5) + '02-28';
      put('Settings', sffRow, Object.assign({}, sffRow, { Value: sffN })); summary.seniorFrom = sffN;
    }
    // 2.75.0 (R-95, 1985): the hiring dates move a year too, so next spring follows your own calendar and the PCF gets next summer's start.
    // A season date inside the closing school year moves a year; the PCF start date moves to the summer after the new school year's spring.
    summary.moved = [];
    var yearOn = function (v) { var n = (+v.slice(0, 4) + 1) + v.slice(4); return n.slice(5) === '02-29' ? n.slice(0, 5) + '02-28' : n; };
    ROLL_HIRING_DATES.forEach(function (name) {
      var row = (db.Settings || []).filter(function (s) { return str(s.Setting) === name; })[0], v = row ? str(row.Value).slice(0, 10) : '';
      if (!row || !isDate(v)) return;
      var nv = '';
      if (name === 'Hiring PCF Start Date') { if (+v.slice(0, 4) <= toStart) { nv = v; while (+nv.slice(0, 4) <= toStart) nv = yearOn(nv); } }
      else if (v >= from.slice(0, 4) + '-08-01' && v <= toStart + '-07-31') nv = yearOn(v);
      if (!nv) return;
      put('Settings', row, Object.assign({}, row, { Value: nv })); summary.moved.push({ name: name, from: v, to: nv });
    });
    // 2.75.0 (R-95, 1987): hiring steps you added yourself come along, unticked, due a year later (built-in steps follow the new dates).
    var htRows = db['Hiring Checklist'] || [], usedHt = []; summary.hiringSteps = 0;
    htRows.forEach(function (r) {
      if (str(r['School Year']) !== from || !str(r['Task Key']) || !str(r.Task) || HIRING_TASKS.some(function (t) { return t[0] === str(r.Auto); })) return;
      var hk = nextKey('Hiring Checklist', htRows, usedHt.concat(o.keyMax && o.keyMax['Hiring Checklist'] ? [o.keyMax['Hiring Checklist']] : [])); usedHt.push(hk);
      var due = str(r['Due Date']).slice(0, 10);
      put('Hiring Checklist', null, Object.assign({}, r, { 'Task Key': hk, 'School Year': to, 'Due Date': isDate(due) ? yearOn(due) : str(r['Due Date']), Done: false, 'Done At': '' }));
      summary.hiringSteps++;
    });
    (db.Students || []).forEach(function (s) {
      var grad = num(s['Graduation Year']);
      if (str(s.Status) !== 'Active') return;
      if (o.graduate && grad && grad <= toStart) { put('Students', s, Object.assign({}, s, { Status: 'Graduated', 'Updated At': o.stamp })); summary.graduates.push(str(s['Scheduling Name'])); return; }
      summary.returning.push(str(s['Scheduling Name']));
      // 2.37.0 (R-47, decision 1063): trained this year at a marked training: its date is written, so it carries into next year.
      var stM = M.studentByKey[str(s['Student Key'])], d = stM ? indDone(M, stM, 'trained') : null;
      if (d && d.how === 'training' && d.training && isDate(d.training.date)) { put('Students', s, Object.assign({}, s, { 'Training Cleared': d.training.date, 'Updated At': o.stamp })); (summary.trained = summary.trained || []).push(str(s['Scheduling Name'])); }
    });
    // New hires added from Hiring › Offers start now (#175). One hired for a later year waits.
    (db.Students || []).forEach(function (s) {
      var first = num(s['First Season Year']);
      if (str(s.Status) !== 'Incoming' || (first && first > toStart)) return;
      // backlog B-01: an incoming hire marked Present at this year's independent training keeps its date too
      var stM = M.studentByKey[str(s['Student Key'])], d = stM ? indDone(M, stM, 'trained') : null, tr = d && d.how === 'training' && d.training && isDate(d.training.date) ? d.training.date : '';
      put('Students', s, Object.assign({}, s, { Status: 'Active', 'Updated At': o.stamp }, tr ? { 'Training Cleared': tr } : {})); summary.incoming.push(str(s['Scheduling Name']));
      if (tr) (summary.trained = summary.trained || []).push(str(s['Scheduling Name']));
    });
    // 2.8.0: the new year's checklist on Home (training and football dates, forms, the welcome email, new hires).
    if (!(db.Settings || []).some(function (x) { return str(x.Setting) === NEW_YEAR_PREFIX + to; })) put('Settings', null, { Setting: NEW_YEAR_PREFIX + to, Value: 'started', Notes: 'Home › New school year checklist: what you ticked. The app keeps this.' });
    var evRows = db.Events || [], shRows = db.Shifts || [], usedEv = [], usedSh = [], efRows = db['Event Files'] || [], usedEf = [];
    var ptRows = (db['Prep Tasks'] || []).concat(o.keyMax && o.keyMax['Prep Tasks'] ? [{ 'Task Key': o.keyMax['Prep Tasks'] }] : []), madePt = [];
    summary.buttons = 0; summary.prep = 0; summary.rundowns = 0;
    M.events.concat(M.boardEvents || []).forEach(function (e) {
      if (e.cancelled || !copyOk(e)) return;
      var ek = nextKey('Events', evRows, usedEv.concat(o.keyMax && o.keyMax.Events ? [o.keyMax.Events] : [])); usedEv.push(ek);
      var rule = rollDateRule(M, e), date = rolloverDate(e, rule, toStart, o.shiftDays);  // 2.75.0 (R-95, 1983, 1989)
      var days = isDate(e.date) && isDate(date) ? Math.round((dtMin(date + 'T00:00') - dtMin(e.date + 'T00:00')) / 1440) : o.shiftDays;
      var keep = copyNotes(e.row.Notes);  // 2.75.0 (R-95, 1980): last year's notes come along under the copy line (it stays first: ROLL_COPY_RE)
      var row = Object.assign({}, e.row, COPY_CLEAN, { 'Event Key': ek, 'School Year': to, 'Event Date': date, Tentative: true, Cancelled: false, 'Big Game': false,  // 2.42.0 (1260): next year's game is a new game  // 2.75.0 (1981): COPY_CLEAN
        Notes: 'Copied from ' + (isDate(e.date) ? e.date : (ROLL_COPY_RE.exec(e.notes) || [])[1] || '') + ' (' + from + '). ' + (isDate(date) ? 'Confirm the date.' : 'Set the date.') + (keep ? '\n' + keep : ''), 'Created At': o.stamp, 'Updated At': o.stamp });  // 2.81.0 (1996): a copy with no date says Set the date (ROLL_COPY_RE reads both)
      put('Events', null, row);
      summary.events.push({ name: e.name, from: e.date, to: date, type: e.type, rule: rule, board: !!e.boardOnly });
      // 2.75.0 (R-95, 1982): its type's prep checklist, due before the copied date (moving the date later moves them).
      tasksFromTemplates(M, { key: ek, type: e.type, date: date, shifts: [] }, ptRows.concat(madePt)).forEach(function (t) {
        t['School Year'] = to; madePt.push(t); put('Prep Tasks', null, t); summary.prep++;
      });
      // 2.67.0 (R-88, 1883): its board buttons come along as labels to load: no file, not loaded.
      var bseen = {};  // 2.68.0 (1897): a slideshow (one label, many files) comes over as one button
      efRows.forEach(function (f) {
        if (str(f['Event Key']) !== e.key || fileKind(f.Kind) !== 'Board') return;
        var bl = norm(str(f.Button) || str(f.Name)); if (bseen[bl]) return; bseen[bl] = 1;
        var fk = nextKey('Event Files', efRows, usedEf.concat(o.keyMax && o.keyMax['Event Files'] ? [o.keyMax['Event Files']] : [])); usedEf.push(fk);
        var bf = eventFileRow({ key: fk, year: to, event: ek, kind: 'Board', name: str(f.Name) || 'Media', button: str(f.Button) || str(f.Name), link: '', driveId: '', now: o.stamp });
        bf.Notes = 'Copied from ' + e.date + ' (' + from + '). Attach this year’s file.'; put('Event Files', null, bf); summary.buttons++;
      });
      // 2.74.0 (R-92 part 2, 1958): an event that isn't football brings last year's run of show as next year's draft (football has its usual one).
      var lastRos = /football/i.test(str(e.type)) ? null : rolloverRundown(eventRundown(M, e), e, rosAiKind(e) === 'contest' ? 'packet' : rosAiKind(e) === 'timeline' ? 'timeline' : 'script');
      if (lastRos) {
        var rk = nextKey('Event Files', efRows, usedEf.concat(o.keyMax && o.keyMax['Event Files'] ? [o.keyMax['Event Files']] : [])); usedEf.push(rk);
        var rf = eventFileRow({ key: rk, year: to, event: ek, kind: 'Rundown', name: 'Rundown v1', link: '', driveId: '', now: o.stamp });
        rf.Version = 1; rf.Data = rundownData(lastRos); rf['Checks Cleared'] = ''; rf.Notes = 'Copied from ' + e.date + ' (' + from + '). Last year’s run of show.';
        put('Event Files', null, rf); summary.rundowns++;
      }
      e.shifts.forEach(function (s) {
        var sk = nextKey('Shifts', shRows, usedSh.concat(o.keyMax && o.keyMax.Shifts ? [o.keyMax.Shifts] : [])); usedSh.push(sk);
        var srow = Object.assign({}, s.row, { 'Shift Key': sk, 'Event Key': ek, 'Created At': o.stamp, 'Updated At': o.stamp });
        if (str(srow.Timing) === 'Custom' && !isDate(date)) copyTimesNote(srow, e.date);  // 2.81.0 (1996): Date to be set: the clock times wait in the shift's notes
        else if (str(srow.Timing) === 'Custom') ['Custom Start', 'Custom End'].forEach(function (k) { if (isDT(srow[k])) srow[k] = addDays(dayOf(srow[k]), days) + str(srow[k]).slice(10); });  // 2.52.0 (1522): a blank side stays blank. 2.75.0: by the copy's own days (Same date, a week later)
        put('Shifts', null, srow); summary.shifts++;
      });
    });
    // R-166 part 1 (2949): this year's training plan comes along into next year, its events cleared (none when next year has one already).
    var tr = trainingRollover(db, from, to, { keyMax: o.keyMax, now: o.stamp });
    tr.sessions.forEach(function (r) { put('Training Sessions', null, r); }); tr.items.forEach(function (r) { put('Training Items', null, r); });
    summary.training = tr.sessions.length;
    // Q-024 part 1: this year's hype video programs come along as next year's projects, steps blank (untick on the Start step: o.hype false).
    var hv = o.hype === false ? [] : hypeRollRows(db, from, to, { keyMax: o.keyMax && o.keyMax[HYPE_PROJECT_TABLE], now: o.stamp, reuse: o.hypeReuse || [] });
    hv.forEach(function (r) { put(HYPE_PROJECT_TABLE, null, r); });
    summary.hype = hv.length; summary.hypeReuse = hv.filter(function (r) { return Object.prototype.hasOwnProperty.call(hypeProjSteps(r.Steps), HYPE_REUSED); }).length; summary.hypeAll = o.hype === false ? hypeRollRows(db, from, to, {}).length : hv.length;
    // Q-106 (his Dec 11 choice): the group media he ticked on the Start step (o.groupMedia: rolloverGroupMedia ids; none by default) carry
    // to next year's games in the same group: each row once more for the new year, the same media, group and systems, from the rollover day.
    var gm = rolloverGroupMedia(M), pickG = o.groupMedia || [];
    summary.groupAll = gm.length; summary.groupMedia = 0;
    gm.forEach(function (x) {
      if (pickG.indexOf(x.id) < 0) return;
      x.rows.forEach(function (r) {
        var gk = nextKey('Event Files', efRows, usedEf.concat(o.keyMax && o.keyMax['Event Files'] ? [o.keyMax['Event Files']] : [])); usedEf.push(gk);
        var d = boardDataObj(r.Data); d[MEDIA_GROUP_KEY] = Object.assign({}, d[MEDIA_GROUP_KEY], { from: dayOf(o.stamp) });
        put('Event Files', null, Object.assign({}, r, { 'File Key': gk, 'School Year': to, 'Added At': str(o.stamp).slice(0, 16), Data: JSON.stringify(d) }));
      });
      summary.groupMedia++;
    });
    // R-166 part 3 (2946): the copied plan waits for Draft next year's training (a Needs you row); the roll-over never calls Claude.
    if (tr.sessions.length && !(db.Settings || []).some(function (x) { return str(x.Setting) === TRAIN_DRAFT_PREFIX + to; })) put('Settings', null, { Setting: TRAIN_DRAFT_PREFIX + to, Value: 'due', Notes: 'Extras › Training › Draft next year’s training: where its review stands. The app keeps this.' });
    // 2.75.0 (R-95, 1990): what stays as it is (not by school year), named as the app names it.
    summary.carried = ROLL_CARRIED.slice();
    return { from: from, to: to, changes: changes, summary: summary };
  }

  /* ------------------------------------------------------------------ prep tasks */
  function prepFor(M, eventKey) {
    return (M.db['Prep Tasks'] || []).filter(function (t) { return str(t['Event Key']) === eventKey; });
  }
  /** 2.99.0 (R-130 part 2, decisions 2529–2534): Settings › Crews › Event prep checklist › Show from: how many days before a task's
   *  due date it shows on Today. '' = as now (the month's fold). The choices on screen, [value, label]. */
  var SHOW_FROM_CHOICES = [['', 'Usual'], ['0', 'The day it’s due'], ['1', '1 day before'], ['2', '2 days before'], ['3', '3 days before'], ['5', '5 days before'], ['7', '7 days before'], ['14', '14 days before']];
  /** The day a prep task starts to show ('' = as now): its event type's checklist task with the same words (prep tasks keep no
   *  template key, as moving a date already finds them), its Show From days before the task's due date. A renamed task: as now. */
  function prepShowFrom(M, ev, t) {
    var due = str(t && t['Due Date']).slice(0, 10); if (!ev || !isDate(due)) return '';
    var m = ((M.db || {})['Task Templates'] || []).filter(function (x) { return str(x['Event Type']) === ev.type && norm(x.Task) === norm(t.Task); })[0];
    var raw = m ? m['Show From'] : '', d = typeof raw === 'boolean' || !str(raw) ? null : num(raw);  // bug-check: a space, a tick or 1e9 typed in the Sheet is Usual
    return d === null || d > 365 ? '' : addDays(due, -Math.max(0, Math.round(d)));
  }
  /** 2.81.0 (your Change on 1998): a prep task's note without the old "Owner role: …" line (owners are gone). */
  function prepNote(notes) { return str(notes).split('\n').filter(function (l) { return !/^Owner role: /.test(l); }).join('\n').trim(); }
  function tasksFromTemplates(M, ev, existingRows) {
    var out = [], used = [];
    (M.db['Task Templates'] || []).forEach(function (t) {
      if (str(t['Event Type']) !== ev.type || !bool(t.Active)) return;
      var key = nextKey('Prep Tasks', existingRows, used); used.push(key);  // 2.81.0 (your Change on 1998): no owner and no owner role: all event prep is yours
      out.push({ 'Task Key': key, 'School Year': M.year, 'Event Key': ev.key, Task: str(t.Task), 'Due Date': isDate(ev.date) ? addDays(ev.date, -(num(t['Days Before']) || 0)) : '',  // 2.75.0 bug-check: an event with no date yet: no due date (not NaN)
        Owner: '', Done: false, 'Done At': '', Notes: '' });
    });
    return out;
  }
