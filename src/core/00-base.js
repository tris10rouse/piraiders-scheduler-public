/* PiRaiders Core, part 00: the header, text and time helpers, versions and upgrades. One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
// ADR: docs/adr/shared-core.md
var Core = (function () {
  'use strict';

  var VERSION = '2.291.1';
  var ANSWERS = { A: 'Available', N: 'Not Available', R: 'No response' };

  /* ------------------------------------------------------------------ text */
  function str(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function bool(v) { return v === true || v === 'TRUE' || v === 'true' || v === 1; }
  function num(v) { var n = Number(v); return v === '' || v === null || v === undefined || !isFinite(n) ? null : n; }
  function norm(v) { return str(v).replace(/\s+/g, ' ').toLowerCase(); }
  /** 2.61.1 (bug-check): norm with accents and curly apostrophes folded (José = Jose, O’Brien = O'Brien), for matching people's names. */
  function fold(v) { var s = norm(v).replace(/[’‘`´]/g, "'"); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  /** 2.25.1 bug-check: a hand-typed "active" or "no" reads as the dropdown's word. */
  function stuWord(v, words) { var t = str(v); for (var i = 0; i < words.length; i++) if (words[i].toLowerCase() === t.toLowerCase()) return words[i]; return t; }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

  /* ------------------------------------------------------------------ time
   * Wall-clock values are compared as strings and converted to "minutes"
   * by treating them as UTC. That keeps arithmetic exact (no float drift)
   * and independent of the browser's own time zone. */
  function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(str(s)); }
  function isTime(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(str(s)); return !!m && +m[1] <= 23 && +m[2] <= 59; }  // backlog B-01: "25:99" typed in the Sheet is not a time
  function isDT(s) { return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(str(s)); }
  function timeMin(t) { var p = str(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function dtMin(s) {
    s = str(s);
    var y = +s.slice(0, 4), mo = +s.slice(5, 7), d = +s.slice(8, 10), h = +s.slice(11, 13) || 0, mi = +s.slice(14, 16) || 0;
    return Math.round(Date.UTC(y, mo - 1, d, h, mi) / 60000);
  }
  function minDT(m) {
    var d = new Date(m * 60000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
  }
  function addMin(dt, n) { return minDT(dtMin(dt) + n); }
  function addDays(date, n) { return minDT(dtMin(date + 'T00:00') + n * 1440).slice(0, 10); }
  function dayOf(dt) { return str(dt).slice(0, 10); }
  function monthOf(d) { return str(d).slice(0, 7); }
  function weekday(date) { return new Date(dtMin(date + 'T00:00') * 60000).getUTCDay(); }
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmtTime(t) {
    if (!t) return '';
    var m = isDT(t) ? dtMin(t) % 1440 : timeMin(t);
    if (m === null || m === undefined || isNaN(m)) return '';  // 2.27.1 bug-check: "7pm" typed in the Sheet is no time, never "12:NaN AM"
    var h = Math.floor(m / 60), mi = m % 60, ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + pad(mi) + ' ' + ap;
  }
  function fmtDate(date, opts) {
    if (!date) return '';
    date = dayOf(date);
    var y = +date.slice(0, 4), mo = +date.slice(5, 7), d = +date.slice(8, 10);
    opts = opts || {};
    var out = (opts.weekday === false ? '' : DOW[weekday(date)] + ' ') + MON[mo - 1] + ' ' + d;
    if (opts.year) out += ', ' + y;
    return out;
  }
  function fmtMonth(month) { month = str(month); return /^\d{4}-\d{2}/.test(month) ? MONTH_LONG[+month.slice(5, 7) - 1] + ' ' + month.slice(0, 4) : ''; }
  function fmtRange(start, end) {
    if (!start || !end) return '';
    var a = fmtTime(start), b = fmtTime(end);
    var sameDay = dayOf(start) === dayOf(end);
    if (sameDay && a.slice(-2) === b.slice(-2)) a = a.slice(0, -3);
    return a + ' – ' + b + (sameDay ? '' : ' (+1 day)');
  }
  function hoursBetween(a, b) { return round2((dtMin(b) - dtMin(a)) / 60); }
  function fmtHours(h) { h = round2(h || 0); return (h < 0 ? -1 : 1) * Math.round(Math.abs(h) * 10) / 10 + 'h'; }  // bug-check: -6.25 is -6.3h, like 6.3h

  /** Wall clock "now" in a time zone, as "YYYY-MM-DDTHH:MM". */
  function nowIn(tz, date) {
    date = date || new Date();
    var off = tzOffsetMin(date.getTime(), tz);
    return minDT(Math.floor(date.getTime() / 60000) + off);
  }
  /** Offset (minutes, local minus UTC) for a UTC instant. Uses Intl when it knows the zone,
   * otherwise the US daylight-saving rule with Central time as the base. */
  function tzOffsetMin(ms, tz) {
    try {
      var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
      var p = {}; f.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
      var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
      return Math.round((asUTC - Math.floor(ms / 60000) * 60000) / 60000);
    } catch (e) {
      var d = new Date(ms), y = d.getUTCFullYear();
      var start = Date.UTC(y, 2, 8 + (7 - new Date(Date.UTC(y, 2, 8)).getUTCDay()) % 7, 8);   // 2 AM CST = 08:00 UTC
      var end = Date.UTC(y, 10, 1 + (7 - new Date(Date.UTC(y, 10, 1)).getUTCDay()) % 7, 7);  // 2 AM CDT = 07:00 UTC
      return ms >= start && ms < end ? -300 : -360;
    }
  }
  /** R-160: a saved moment as "Fri Nov 13, 12:31 PM" in tz (Central by default), whatever zone the computer is in.
   * A UTC time ("…Z" or with an offset) is moved to tz; a date-time with no zone is taken as tz's wall clock;
   * a date alone shows the date; empty or unreadable shows nothing. */
  function fmtStamp(v, tz) {
    v = str(v).trim();
    function okDay(d) { var mo = +d.slice(5, 7), dd = +d.slice(8, 10); return mo >= 1 && mo <= 12 && dd >= 1 && dd <= 31; }
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return okDay(v) ? fmtDate(v) : '';
    var m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(v);
    if (!m) return '';
    var wall = m[1];
    if (m[4]) {
      var ms = new Date(v).getTime();
      if (isNaN(ms)) return '';
      wall = nowIn(tz || 'America/Chicago', new Date(ms));
    }
    if (!okDay(wall) || !isTime(wall.slice(11, 16))) return '';
    return fmtDate(wall.slice(0, 10)) + ', ' + fmtTime(wall);
  }
  /** True when Intl knows the time zone (a calendar's TZID can be a Windows name like "Central Standard Time": left as your time). */
  function knownZone(tz) { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; } }
  /** Convert a wall-clock datetime in tz to a UTC Date. */
  function wallToUtc(dt, tz) {
    var guess = dtMin(dt) * 60000;
    var off = tzOffsetMin(guess, tz);
    var ms = guess - off * 60000;
    var off2 = tzOffsetMin(ms, tz);
    if (off2 !== off) ms = guess - off2 * 60000;
    return new Date(ms);
  }

  /* ------------------------------------------------------------------ versions and upgrades */
  /** Compare dotted versions: -1, 0 or 1 ('2.3.0' < '2.4.0' < '2.10.0'). */
  function versionCmp(a, b) {
    var x = str(a).split('.'), y = str(b).split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d < 0 ? -1 : 1; }
    return 0;
  }
  /* R-163: What's new. tools/build.js reads docs/CHANGELOG.md with whatsNewList and puts the newest 30 in the page (WHATS_NEW). */
  var WHATS_NEW_MAX = 30, WHATS_NEW_BAD = /\bdecisions?\b|\bR-\d|\.js\b|\.gs\b|\.md\b|\.json\b|\.html\b|`/i;
  /** A CHANGELOG line in plain words: no bold, no code marks, no "(… decisions 2778–2781)" or "(… `x.js` …)", no leading "R-144:". */
  function whatsNewText(s) {
    s = str(s).replace(/\*\*/g, '');
    var prev;
    // innermost brackets first; one that stays is held as \u0001…\u0002 so the bracket around it is judged whole
    do { prev = s; s = s.replace(/\s*\(([^()]*)\)/g, function (all, inner) { return WHATS_NEW_BAD.test(inner) ? '' : all.replace('(', '\u0001').replace(/\)$/, '\u0002'); }); } while (s !== prev);
    s = s.replace(/\u0001/g, '(').replace(/\u0002/g, ')');
    s = s.replace(/^\s*(R-\d+|Backlog batch B-\d+)(\s+part\s+\w+)?(\s+and\s+\w+)?\s*:\s*/i, '');
    s = s.replace(/`([^`]*)`/g, '$1').replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  }
  /** The newest n versions of a CHANGELOG, newest first: { v, date, text, own } (own: the entry has its own "For you:" line).
   * The text is the "For you:" line, else the entry's bold first line, both through whatsNewText. */
  function whatsNewList(md, n) {
    var out = [], re = /^## \[(\d+\.\d+\.\d+)\][^\n]*?(\d{4}-\d{2}-\d{2})[^\n]*$/gm, heads = [], m;
    md = str(md).replace(/\r\n/g, '\n');
    while ((m = re.exec(md))) heads.push({ v: m[1], date: m[2], at: m.index, body: re.lastIndex });
    heads.forEach(function (h, i) {
      if (out.length >= (n || WHATS_NEW_MAX)) return;
      var lines = md.slice(h.body, i + 1 < heads.length ? heads[i + 1].at : md.length).split('\n'), mine = '', bold = '';
      lines.forEach(function (l) {
        if (!mine && /^\*\*For you:\*\*/.test(l)) mine = l.replace(/^\*\*For you:\*\*\s*/, '');
        if (!bold && /^\*\*/.test(l) && !/^\*\*(For you|Install|Migration)\b/.test(l)) bold = l;
      });
      // an older entry's bold line keeps only its sentences in plain words; one with none left is skipped (the build checks a For you line whole)
      var text = mine ? whatsNewText(mine) : whatsNewSentences(whatsNewText(bold)).filter(function (x) { return !WHATS_NEW_BAD.test(x); }).join(' ');
      if (mine || text) out.push({ v: h.v, date: h.date, text: text, own: !!mine });
    });
    return out;
  }
  /** A text cut into sentences; "Staff member", "e.g. Rowlett" and the like don't end one (bug-check). */
  function whatsNewSentences(t) {
    var out = [];
    str(t).split(/(?<=[.!?])\s+(?=[A-Z"“(])/).forEach(function (p) {
      if (out.length && /(^|\s)(Mr|Mrs|Ms|Dr|St|vs|e\.g|i\.e|etc|No)\.$/i.test(out[out.length - 1])) out[out.length - 1] += ' ' + p; else out.push(p);
    });
    return out;
  }
  /** The first sentence of a What's new text (the note on Today). */
  function whatsNewFirst(t) { return (whatsNewSentences(t)[0] || '').trim(); }
  /** The versions to tell him about: newer than seen, up to the one running, newest first. Nothing seen yet: the running one only;
   * seen the same or newer (a roll back): none. */
  function whatsNewSince(list, seen, running) {
    list = list || []; running = str(running); seen = str(seen);
    if (!/^\d+\.\d+\.\d+$/.test(seen)) seen = '';  // bug-check: an unreadable stored value counts as nothing seen
    if (!running) return [];
    if (!seen) return list.filter(function (x) { return x.v === running; });
    if (versionCmp(seen, running) >= 0) return [];
    return list.filter(function (x) { return versionCmp(x.v, seen) > 0 && versionCmp(x.v, running) <= 0; });
  }
  /** The note's words: "Updated to 2.122.0: …" or "3 updates since Wed Nov 11: 2.120.0, 2.121.0, 2.121.1." */
  function whatsNewNote(items, list, seen) {
    items = items || []; if (!items.length) return '';
    if (items.length === 1) return 'Updated to ' + items[0].v + ': ' + whatsNewFirst(items[0].text);
    var s = (list || []).filter(function (x) { return x.v === str(seen); })[0];
    return items.length + ' updates since ' + (s ? fmtDate(s.date) : 'you last looked') + ': ' + items.map(function (x) { return x.v; }).reverse().join(', ') + '.';
  }
  /** 2.4 words in a pre-2.4 workbook: skill levels (Learning → Novice, Ready → Intermediate, Lead → Advanced),
   * "Camera Ready" → "Camera Intermediate" in Skill Rules, and the renamed Skill Rules hour columns.
   * Changes db in place and returns the tables it touched. Nothing else (your setup) changes. */
  function upgradeDb(db, from, o) {  // o.file: a settings file's tables (renames only, no new rows)
    var touched = {}, before212 = !!from && versionCmp(from, '2.12.0') < 0;  // from: the Sheet layout being updated
    (db.Skills || []).forEach(function (r) { var n = normLevel(r.Level); if (str(r.Level) && n !== r.Level) { r.Level = n; touched.Skills = 1; } });
    (db['Skill Rules'] || []).forEach(function (r) {
      ['Unlocked By', 'Seniors Open'].forEach(function (c) { var n = normLevel(r[c]); if (str(r[c]) && n !== r[c]) { r[c] = n; touched['Skill Rules'] = 1; } });
      Object.keys(RULE_COLUMN_WAS).forEach(function (c) {
        var was = RULE_COLUMN_WAS[c];
        if ((r[c] === undefined || r[c] === '' || r[c] === null) && r[was] !== undefined && r[was] !== '') { r[c] = r[was]; touched['Skill Rules'] = 1; }
        delete r[was];
      });
    });
    // 2.12.0: Event Types › Has Opponent gets its starting value (Football on), so the Sheet shows it.
    (db['Event Types'] || []).forEach(function (t) {
      if (!str(t['Event Type']) || (!before212 && t['Has Opponent'] !== undefined && t['Has Opponent'] !== null && t['Has Opponent'] !== '')) return;  // a blank checkbox column reads as FALSE
      t['Has Opponent'] = hasOpponentValue(t['Event Type']); touched['Event Types'] = 1;
    });
    (db.Settings || []).forEach(function (r) {
      if (str(r.Setting) !== 'Shadow Weight' || !/toward Ready/.test(str(r.Notes))) return;
      r.Notes = str(r.Notes).replace(/\bReady\b/g, 'Intermediate').replace(/\bLead\b/g, 'Advanced'); touched.Settings = 1;
    });
    // 2.43.0 (1279, 1280): from an older layout, once: Replay is a lead seat instead of Producer, and Director takes one shadow
    // shift before a first live try, each only while it is still the value the app shipped with (Setup › Roles, Setup › Skills).
    if (!!from && versionCmp(from, '2.43.0') < 0) {
      var roleRow = function (k) { return (db.Roles || []).filter(function (r) { return str(r['Role Key']) === k; })[0]; };
      var prod = roleRow('PROD'), rep = roleRow('REPLAY');
      if (prod && rep && bool(prod['Lead Role']) && !bool(rep['Lead Role'])) { prod['Lead Role'] = false; rep['Lead Role'] = true; touched.Roles = 1; }
      (db['Skill Rules'] || []).forEach(function (r) {
        if (str(r['Role Group']) === 'Director' && num(r['Shadows First']) === 2) { r['Shadows First'] = 1; touched['Skill Rules'] = 1; }
      });
    }
    // 2.46.0 (R-56, 1344): a Sponsor typed on a media file becomes a sponsor in Setup › Sponsors, tied to its files.
    if (!!from && versionCmp(from, '2.46.0') < 0) sponsorsFromTyped(db).forEach(function (t) { touched[t] = 1; });
    // 2.67.0 (R-88, 1866): one Board only type, for events with nothing but board work (the drumline button).
    if (!!from && versionCmp(from, '2.67.0') < 0 && !(o && o.file) && boardTypeSeed(db)) touched['Event Types'] = 1;
    // 2.81.0 (your Change on 1996): Rolls over's "Yes" (same weekday) is gone; an event's or a type's Yes becomes Date to be set.
    if (!!from && versionCmp(from, '2.81.0') < 0) ['Events', 'Event Types'].forEach(function (t) {
      (db[t] || []).forEach(function (r) { if (str(r['Rolls Over']) === 'Yes') { r['Rolls Over'] = 'Date to be set'; touched[t] = 1; } });
    });
    // 2.99.0 (R-130 part 2): Task Templates › Show From, blank on every task (as now).
    if (!!from && versionCmp(from, '2.99.0') < 0) (db['Task Templates'] || []).forEach(function (r) { if (!('Show From' in r)) { r['Show From'] = ''; touched['Task Templates'] = 1; } });
    // 2.110.0 (R-125 part 1, 2693): the new Schools tab starts with his 21 rows, once (only while it is empty).
    if (!!from && versionCmp(from, '2.110.0') < 0 && !(o && o.file)) schoolsSeed(db, o && o.now).forEach(function (t) { touched[t] = 1; });
    // 2.228.0 (Q-073 part 3): a Playback machine row becomes a playback system: NDI Playback Engine when its paired machine runs the
    // Engine (o.engineRows, from the server), else Daktronics Playback. Its key, Serves and pairing stay. Any layout (a settings file too).
    (db.Boards || []).forEach(function (r) { if (str(r.Kind) === 'Playback machine') { r.Kind = boardKindConverted(r, o && o.engineRows); touched.Boards = 1; } });
    // 2.237.0 (Q-086): each venue gets its playback systems, once (after the kinds above). Not a settings file (no new rows there).
    // o.said: a list the one line he sees is added to.
    // A Sheet with no Boards rows at all (no playback set up yet, or a layout from before Boards) is left as it is.
    if (!!from && versionCmp(from, '2.237.0') < 0 && !(o && o.file) && (db.Boards || []).length) {
      var vs = venueSystemsSeed(db, { now: o && o.now });
      if (vs.set.length || vs.added.length) touched.Boards = 1;
      if (vs.line && o && o.said) o.said.push(vs.line);
    }
    // 2.244.0 (Q-093, his Dec 4 words): "Board only" is "Unstaffed" (the type, its Staffing Mode, every row that names it). A settings file too.
    if (!!from && versionCmp(from, '2.244.0') < 0) unstaffedRename(db).forEach(function (t) { touched[t] = 1; });
    return Object.keys(touched);
  }

  /** 2.67.0 (R-88, 1866): add the Unstaffed type (was Board only, Q-093) once, unless a type already has that staffing. true when it added it. */
  function boardTypeSeed(db) {
    var ts = db['Event Types'] = db['Event Types'] || [];
    if (ts.some(function (t) { return unstaffedMode(t['Staffing Mode']) || norm(t['Event Type']) === 'board only' || norm(t['Event Type']) === 'unstaffed'; })) return false;
    ts.push({ 'Event Type': BOARD_MODE, 'Staffing Mode': BOARD_MODE, 'Default Timing': 'Event times', 'Work Before (min)': 0, 'Work After (min)': 0, 'Broadcast Lead (min)': 0, 'Broadcast Tail (min)': 0,
      'Broadcast Fixed End': '', 'Broadcast By Default': false, 'Availability Form': 'Auto', 'Low Stakes': 'No', 'Has Opponent': false, 'Rolls Over': '', Notes: 'Events with nothing but display work: graphics or videos you load on a display for someone else to push (the Media Router).' });
    return true;
  }
  /** The tables that make up your setup (Setup tab), as opposed to students, events and crews. */
  var SETUP_TABLES = ['Roles', 'Event Types', 'Crew Templates', 'Skill Rules', 'Lists', 'Venues', 'Campuses', 'Bell Schedule', 'Task Templates', 'Hiring Criteria', 'Hiring Contacts', 'To-do Tasks', 'Schedule Links', 'Contacts', 'Sponsors', 'Schools'];  // 2.110.0 (R-125 part 1, 2718): Schools  // 2.40.0 (R-52, 1185): Contacts  // 2.46.0 (R-56, 1346): Sponsors
  // These always stay as they are in this workbook: the year, the app's bookkeeping, and links to this workbook's own app and folders.
  var SETTINGS_KEEP = ['Active School Year', 'Data Revision', 'Schema Version', 'App URL', 'Archive Folder ID', 'To-do Started', 'To-do Prep Offer', 'Calendar Check', 'Calendar Passed'];  // 2.11.0: the To-do's own start and offer stay this workbook's
  function keepSetting(k) { return SETTINGS_KEEP.indexOf(k) >= 0 || /^Publication archive/i.test(k) || /^Hiring Form Closed At/i.test(k) || /^(First|Last) Day of Classes: /i.test(k) || k.indexOf(NEW_YEAR_PREFIX) === 0; }

  /** Q-016 (his Nov 22 marks, call 1): what a busy button says while it waits on Google. The first word turns into its -ing form and
   * the rest stays: "Build" → "Building…", "Send to attendance offices" → "Sending to attendance offices…". '' when the first word
   * isn't a known doing word (the button then keeps its words and shows only the spinner). */
  var BUSY_ING = { Add: 'Adding', Archive: 'Archiving', Book: 'Booking', Build: 'Building', Check: 'Checking', Clear: 'Clearing', Copy: 'Copying', Create: 'Creating',
    Delete: 'Deleting', Download: 'Downloading', Email: 'Emailing', Export: 'Exporting', Fill: 'Filling', Find: 'Finding', Fix: 'Fixing', Get: 'Getting', Import: 'Importing',
    Install: 'Installing', Load: 'Loading', Look: 'Looking', Make: 'Making', Merge: 'Merging', Move: 'Moving', Open: 'Opening', Place: 'Placing', Post: 'Posting', Put: 'Putting',
    Read: 'Reading', Rebuild: 'Rebuilding', Refresh: 'Refreshing', Remove: 'Removing', Restore: 'Restoring', Run: 'Running', Save: 'Saving', Send: 'Sending', Share: 'Sharing',
    Start: 'Starting', Sync: 'Syncing', Test: 'Testing', Tidy: 'Tidying', Try: 'Trying', Turn: 'Turning', Update: 'Updating', Upload: 'Uploading', Write: 'Writing' };
  function busyWords(label) {
    var s = String(label == null ? '' : label).replace(/\s+/g, ' ').trim().replace(/(…|\.\.\.)$/, '').trim(), m = s.match(/^([A-Z][a-z]+)(\b[\s\S]*)$/);
    var w = m && Object.prototype.hasOwnProperty.call(BUSY_ING, m[1]) ? BUSY_ING[m[1]] : '';
    return w ? w + m[2] + '…' : '';
  }
