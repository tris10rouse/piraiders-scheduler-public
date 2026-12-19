/* PiRaiders Core, part 13: school days, days off, the district calendar (R-70). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- school days */
  /** Days off from "2027-03-15..2027-03-19, 2027-04-02". */
  function daysOffSet(spec) {
    var out = {};
    daysOffList(spec).forEach(function (r) { for (var d = r.from; d <= r.to; d = addDays(d, 1)) out[d] = 1; });
    return out;
  }
  /** 2.23.0 (your note on 654): the holidays as a list, each a day or a range with an optional name:
   * "2027-03-15..2027-03-19 Spring break, 2027-04-02 Good Friday" → [{ from, to, name }], sorted. Bad pieces are skipped. */
  function daysOffList(spec) {
    var out = [];
    str(spec).split(/[,;\n]+/).forEach(function (p) {
      var m = /^\s*(\d{4}-\d{2}-\d{2})(?:(?:\s*(?:\.\.|to|–|-)\s*|\s+)(\d{4}-\d{2}-\d{2}))?\s*(.*)$/.exec(p);  // bug-check: "2027-03-15 2027-03-19" is a range too
      if (!m && out.length && !out[out.length - 1].name && /\S/.test(p) && !/\d{4}-\d{2}-\d{2}/.test(p)) { out[out.length - 1].name = dayOffName(p); return; }  // "2027-11-25, Thanksgiving" typed in the Sheet
      if (!m || !isDate(m[1]) || addDays(m[1], 0) !== m[1] || (m[2] && (!isDate(m[2]) || addDays(m[2], 0) !== m[2]))) return;
      var a = m[2] && m[2] < m[1] ? m[2] : m[1], b = m[2] && m[2] > m[1] ? m[2] : m[1];
      if (dtMin(b + 'T00:00') - dtMin(a + 'T00:00') > 366 * 1440) return;  // a typo of a year, not a holiday
      out.push({ from: a, to: b, name: dayOffName(m[3]) });
    });
    return out.sort(function (x, y) { return x.from.localeCompare(y.from) || x.to.localeCompare(y.to); });
  }
  /** A holiday's name: never starts with a range separator, so "to 2027-05-05" can't turn one day into a range (2.23.0 bug-check). */
  function dayOffName(n) { n = str(n).replace(/[,;\n]+/g, ' ').replace(/\s+/g, ' ').trim(); var o; do { o = n; n = n.replace(/^(\.\.|to\b|–|-|:|\d{4}-\d{2}-\d{2}\b)\s*/i, ''); } while (n !== o); return n.slice(0, 60); }
  /** …and back to the one setting (Settings › Hiring Days Off). */
  function daysOffSpec(list) {
    return (list || []).filter(function (r) { return r && isDate(r.from); }).map(function (r) {
      var to = isDate(r.to) && r.to > r.from ? r.to : '', name = dayOffName(r.name);
      return r.from + (to ? '..' + to : '') + (name ? ' ' + name : '');
    }).join(', ');
  }
  /* ---- 2.50.0 (R-70): district holidays from the district calendar (Home › Settings › School calendar › District calendar) */
  var DISTRICT_URL_KEY = 'District Calendar URL', DISTRICT_CHECK_KEY = 'District Calendar Check', DISTRICT_SEEN_KEY = 'District Calendar Seen', DISTRICT_READ_KEY = 'District Calendar Read';  // R-174: Read = what the app last read
  var DISTRICT_HOLIDAY_NAMES = /\b(mlk|martin luther king|memorial day|labor day|presidents'?\s*day|good friday|veterans'? day|columbus day|indigenous peoples'? day|thanksgiving|winter break|christmas|new year'?s day|juneteenth|independence day)\b/i;
  /** The calendar link as the server reads it: webcal:// is read over https; '' when it isn't a web address. */
  function districtUrl(S) { var v = str((S || {})[DISTRICT_URL_KEY]).replace(/^webcal:\/\//i, 'https://'); return /^https:\/\/[^\s]+$/i.test(v) ? v : ''; }
  /** Bug-check (2.50.0): the days a repeating entry falls on. Daily, weekly (BYDAY too) and yearly, with INTERVAL, COUNT and UNTIL;
   * anything else, or no RRULE, is its first day only. At most 400, and none after the school year (o.to) when given. */
  function icsRepeats(first, rrule, o) {
    var r = {}; str(rrule).split(';').forEach(function (p) { var i = p.indexOf('='); if (i > 0) r[p.slice(0, i).toUpperCase()] = p.slice(i + 1).toUpperCase(); });
    var freq = r.FREQ, every = Math.max(1, parseInt(r.INTERVAL, 10) || 1), count = parseInt(r.COUNT, 10) || 0;
    var um = /^(\d{4})(\d{2})(\d{2})/.exec(r.UNTIL || ''), until = um ? um[1] + '-' + um[2] + '-' + um[3] : '', stop = (o && o.to) || '';
    if (['DAILY', 'WEEKLY', 'YEARLY'].indexOf(freq) < 0 || (!count && !until && !stop)) return [first];
    var DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], by = freq === 'WEEKLY' && r.BYDAY ? r.BYDAY.split(',').map(function (x) { return DAYS.indexOf(x.replace(/^[+-]?\d+/, '')); }).filter(function (x) { return x >= 0; }) : [];
    var out = [], d = first, guard = 0, weekStart = addDays(first, -weekday(first));
    while (out.length < 400 && guard++ < 4000) {
      if ((until && d > until) || (stop && d > stop) || (count && out.length >= count)) break;
      var ok = true;
      if (freq === 'DAILY') ok = Math.round((dtMin(d + 'T00:00') - dtMin(first + 'T00:00')) / 1440) % every === 0;
      else if (freq === 'WEEKLY') { var wk = Math.floor(Math.round((dtMin(d + 'T00:00') - dtMin(weekStart + 'T00:00')) / 1440) / 7); ok = wk % every === 0 && (by.length ? by.indexOf(weekday(d)) >= 0 : weekday(d) === weekday(first)); }
      else ok = d.slice(5) === first.slice(5) && (+d.slice(0, 4) - +first.slice(0, 4)) % every === 0 && addDays(d, 0) === d;  // verify: a Feb 29 repeats in leap years only
      if (ok) out.push(d);
      d = freq === 'YEARLY' && !ok && d.slice(5) !== first.slice(5) ? addDays(d, 1) : freq === 'YEARLY' ? (+d.slice(0, 4) + 1) + first.slice(4) : addDays(d, 1);
      if (freq === 'YEARLY' && !isDate(d)) break;
    }
    return out.length ? out : [first];
  }
  /** Every entry of a calendar feed as whole days: [{ uid, summary, desc, cats, from, to }] (to = the last day, inclusive). */
  function icsDays(text, o) {
    o = o || {};
    var lines = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').replace(/\r[ \t]/g, '').split(/\r\n|\r|\n/), out = [], cur = null, inner = 0;  // bug-check: CR-only line ends
    lines.forEach(function (ln) {
      var up = ln.trim().toUpperCase();
      if (up === 'BEGIN:VEVENT') { cur = { EXDATE: [] }; inner = 0; return; }
      if (up === 'END:VEVENT') { if (cur) out.push(cur); cur = null; return; }
      if (/^BEGIN:/.test(up) && cur) { inner++; return; }
      if (/^END:/.test(up) && cur) { inner = Math.max(0, inner - 1); return; }
      if (!cur || inner) return;
      var i = ln.indexOf(':'); if (i < 0) return;
      var head = ln.slice(0, i), name = head.split(';')[0].toUpperCase();
      if (name === 'DTSTART' || name === 'DTEND') cur[name] = { v: ln.slice(i + 1).trim(), p: head.toUpperCase() };
      else if (name === 'EXDATE') ln.slice(i + 1).split(',').forEach(function (x) { var m = /^(\d{4})(\d{2})(\d{2})/.exec(x.trim()); if (m) cur.EXDATE.push(m[1] + '-' + m[2] + '-' + m[3]); });
      else if (['SUMMARY', 'DESCRIPTION', 'CATEGORIES', 'UID', 'STATUS', 'RRULE'].indexOf(name) >= 0) cur[name] = ln.slice(i + 1);
    });
    var here = o.tz || 'America/Chicago';
    var day = function (d) {
      var m = d ? /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(d.v) : null; if (!m) return null;
      var date = m[1] + '-' + m[2] + '-' + m[3]; if (!isDate(date) || addDays(date, 0) !== date) return null;
      if (!m[4]) return { date: date, allDay: true };
      if (m[7] && m[4] === '00' && m[5] === '00' && (!m[6] || m[6] === '00') && d.wholeDays) return { date: date, allDay: true };  // bug-check: whole days written as UTC midnights
      var dt = date + 'T' + m[4] + ':' + m[5];
      if (m[7]) dt = minDT(dtMin(dt) + tzOffsetMin(dtMin(dt) * 60000, here));  // UTC → your time zone
      return { date: dt.slice(0, 10), time: dt.slice(11, 16), allDay: false };
    };
    var midnightZ = function (d) { return !!d && /T000000Z$/i.test(d.v); };
    var res = [];
    out.forEach(function (e) {
      if (midnightZ(e.DTSTART) && (!e.DTEND || midnightZ(e.DTEND))) { e.DTSTART.wholeDays = true; if (e.DTEND) e.DTEND.wholeDays = true; }
      var s = day(e.DTSTART); if (!s) return;
      if (/^CANCELLED$/i.test(str(e.STATUS))) return;
      var en = day(e.DTEND), to = s.date;
      if (en && en.date > s.date) to = en.allDay || en.time === '00:00' ? addDays(en.date, -1) : en.date;  // an all-day DTEND is the day after
      if (dtMin(to + 'T00:00') - dtMin(s.date + 'T00:00') > 366 * 1440) to = s.date;
      var len = Math.round((dtMin(to + 'T00:00') - dtMin(s.date + 'T00:00')) / 1440), base = { uid: str(e.UID), summary: icsText(e.SUMMARY), desc: icsText(e.DESCRIPTION), cats: icsText(e.CATEGORIES) };
      icsRepeats(s.date, e.RRULE, o).forEach(function (d) {
        if (e.EXDATE.indexOf(d) >= 0) return;
        res.push({ uid: base.uid, summary: base.summary, desc: base.desc, cats: base.cats, from: d, to: addDays(d, len) });
      });
    });
    return res;
  }
  /** What one district entry is: holiday (labelled District-wide Holiday), student (a Student Holiday), maybe (a break or a holiday's name, not labelled),
   * and the notes: makeup (a bad weather make-up day), early (early dismissal), plus last / first (day of school). Anything else is ''. */
  function districtKind(e) {
    // Bug-check: only the title and the categories say what an entry is; a description's "…break begins Monday" or "No school business" never does.
    var sum = str(e.summary), lab = sum + ' ' + str(e.cats), notOne = /\b(semester|teachers?|staff|grading|term|quarter|spring|fall|winter|summer)\b/i;
    var k = { last: /\blast day of (school|classes)\b/i.test(sum) && !notOne.test(sum), first: /\bfirst day of (school|classes)\b/i.test(sum) && !notOne.test(sum),
      early: /\bearly (dismissal|release)\b/i.test(lab), makeup: /\b(bad|inclement) weather\b|\bmake[- ]?up day\b|\bweather day\b/i.test(sum), off: '' };
    if (!k.makeup && !k.last && !k.first) {
      if (/\bdistrict[- ]?wide holiday\b/i.test(lab)) k.off = 'holiday';
      else if (/\bstudent holiday\b|\bno school\b|\bschool closed\b/i.test(lab)) k.off = 'student';
      else if (!k.early && (/\b(break|holiday)\b/i.test(sum) || DISTRICT_HOLIDAY_NAMES.test(sum))) k.off = 'maybe';
    }
    if (k.off) k.early = false;  // a day off has no last bell
    return k;
  }
  /** An entry's name without the district's label: "Fall Break - District-wide Holiday" → Fall Break, "Professional Development (Student Holiday)" → Professional Development. */
  function districtName(sum, off) {
    var n = str(sum).replace(/\s*[-–—:|\/&]?\s*\(?\s*(district[- ]?wide holiday|student holiday|no school)\s*\)?\s*/ig, ' ').replace(/\s*[-–—:|\/&]\s*$/, '').replace(/^\s*[-–—:|\/&]\s*/, '').replace(/\s+/g, ' ').trim();
    return dayOffName(n || (off === 'student' ? 'Student holiday' : 'Holiday'));
  }
  /** The district calendar read for the school calendar: { holidays: [{ from, to, name, kind }], notes: [{ from, to, name, kind }], last, first, other, total, from, to }.
   * o: { from, to, tz } — the school year's dates. A break given one day at a time becomes one line; days apart by only a weekend join. */
  function districtDates(text, o) {
    o = o || {};
    var days = icsDays(text, o), hol = [], notes = [], last = '', first = '', other = 0, total = 0, lo = '', hi = '', otherNames = [], entries = [];
    days.forEach(function (e) {
      if (o.from && e.to < o.from) return; if (o.to && e.from > o.to) return;
      if (o.from && e.from < o.from) e.from = o.from; if (o.to && e.to > o.to) e.to = o.to;  // bug-check: only the school year's part of a break
      total++; if (!lo || e.from < lo) lo = e.from; if (!hi || e.to > hi) hi = e.to;
      var k = districtKind(e), used = false;
      entries.push({ from: e.from, to: e.to, name: districtName(e.summary, '') });  // 2.76.0 (R-95, 1994): every entry by name, to match the rollover's copies
      if (k.last) { last = last && last > e.from ? last : e.from; used = true; }
      if (k.first) { first = first && first < e.from ? first : e.from; used = true; }
      if (k.makeup) { notes.push({ from: e.from, to: e.to, name: districtName(e.summary, ''), kind: 'makeup' }); used = true; }
      if (k.early) { notes.push({ from: e.from, to: e.to, name: districtName(e.summary, ''), kind: 'early' }); used = true; }
      if (k.off) { hol.push({ from: e.from, to: e.to, name: districtName(e.summary, k.off), kind: k.off }); used = true; }
      if (!used) { other++; var on = districtName(e.summary, ''); if (on && otherNames.indexOf(on) < 0 && otherNames.length < 40) otherNames.push(on); }
    });
    var weekendOnly = function (a, b) { for (var d = a; d <= b; d = addDays(d, 1)) { var w = weekday(d); if (w !== 0 && w !== 6) return false; } return true; };
    hol.sort(function (a, b) { return a.from.localeCompare(b.from) || a.to.localeCompare(b.to); });
    var merged = [];
    hol.forEach(function (h) {
      var m = null;
      for (var i = merged.length - 1; i >= 0; i--) {
        var p = merged[i]; if (p.kind !== h.kind || p.name.toLowerCase() !== h.name.toLowerCase()) continue;
        if (h.from <= addDays(p.to, 1) || weekendOnly(addDays(p.to, 1), addDays(h.from, -1))) { m = p; break; }
      }
      if (m) { if (h.to > m.to) m.to = h.to; } else merged.push({ from: h.from, to: h.to, name: h.name, kind: h.kind });
    });
    notes.sort(function (a, b) { return a.from.localeCompare(b.from); });
    var seenNote = {}; notes = notes.filter(function (n) { var k = n.kind + n.from + n.name; if (seenNote[k]) return false; seenNote[k] = 1; return true; });
    var seenE = {}; entries = entries.filter(function (x) { var k = x.from + '|' + x.name.toLowerCase(); if (seenE[k]) return false; seenE[k] = 1; return true; }).sort(function (a, b) { return a.from.localeCompare(b.from); });
    return { holidays: merged, notes: notes, last: last, first: first, other: other, otherNames: otherNames, total: total, from: lo, to: hi, entries: entries };
  }
  /** One line per date the district gives, for "what changed since you last looked" (Settings › District Calendar Seen). */
  function districtSig(dd) {
    if (!dd) return '';
    return (dd.holidays || []).map(function (h) { return h.kind + ':' + h.from + (h.to !== h.from ? '..' + h.to : '') + ' ' + h.name; })
      .concat(dd.last ? ['last:' + dd.last] : [], dd.first ? ['first:' + dd.first] : []).join('\n');
  }
  /** How many dates differ between two signatures (new, moved or gone). R-174: each change once, never a rename with the same dates
   * or a date already over (districtDiff). With nothing seen yet: every line (the first look, "N dates to look at"). */
  function districtChanges(sigA, sigB, today) {
    if (!str(sigB).trim()) return districtAhead(sigA, today).length;
    return districtDiff(sigA, sigB, today).count;
  }
  /* R-174 (his Nov 14 report): what changed on the district calendar since you last looked, each change once and in plain words. */
  var DISTRICT_KIND_WORD = { holiday: 'District-wide holiday', student: 'Student holiday', maybe: 'Not marked a holiday' };
  var DISTRICT_MOVE_DAYS = 45;  // R-174 (3307): a gone and a new line of the same name this close are one holiday that moved
  function districtLine(x) {
    x = str(x); var m = /^(last|first):(\d{4}-\d{2}-\d{2})$/.exec(x);
    if (m) return { day: m[1], kind: m[1], from: m[2], to: m[2], name: m[1] === 'last' ? 'Last day of school' : 'First day of school', raw: x };
    m = /^([a-z]+):(\d{4}-\d{2}-\d{2})(?:\.\.(\d{4}-\d{2}-\d{2}))?(?: (.*))?$/.exec(x);
    if (!m) return null;
    return { kind: m[1], from: m[2], to: m[3] || m[2], name: str(m[4]).trim() || DISTRICT_KIND_WORD[m[1]] || 'Holiday', raw: x };
  }
  /** R-174 bug-check: the lines not wholly over (the first look counts only these, and its key is made from them). */
  function districtAhead(sig, today) { return str(sig).split('\n').filter(function (x) { var l = districtLine(x); return x && (!l || !today || l.to >= dayOf(today)); }); }
  function districtWhen(a, b) { return fmtDate(a) + (b && b !== a ? ' – ' + fmtDate(b) : ''); }
  function districtNameKey(n) { return str(n).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  /** read: the signature the app last read; seen: the one you last looked at. → { items: [{ type, text, real }], count (real ones), key, quiet }
   * type: moved · new · gone · kind (same dates, now another kind) · renamed (same dates and kind: quiet) · day (the first or last day moved).
   * A change wholly before `today` never counts (a past holiday dropping out of the district's feed). quiet: differences, none real. */
  function districtDiff(read, seen, today) {
    var A = str(read).split('\n').filter(Boolean), B = str(seen).split('\n').filter(Boolean), items = [];
    var add = A.filter(function (x) { return B.indexOf(x) < 0; }).map(districtLine).filter(Boolean);
    var gone = B.filter(function (x) { return A.indexOf(x) < 0; }).map(districtLine).filter(Boolean);
    var past = function (l) { return !!today && l.to < dayOf(today); };
    var take = function (fit) {  // pairs each new line with the closest gone line that fits
      add.slice().forEach(function (n) {
        var best = null, gap = 0;
        gone.forEach(function (g) { if (!fit(n, g)) return; var d = Math.abs(dtMin(n.from + 'T00:00') - dtMin(g.from + 'T00:00')) / 1440; if (!best || d < gap) { best = g; gap = d; } });
        if (!best) return;
        add.splice(add.indexOf(n), 1); gone.splice(gone.indexOf(best), 1);
        pair(n, best);
      });
    };
    var pair = function (n, g) { var k = items.length; pairOne(n, g); if (items[k]) items[k].at = { from: n.from, to: n.to, name: n.name, day: n.day || '' }; };  // the check screen marks the row it changed
    var pairOne = function (n, g) {
      var both = past(n) && past(g);
      if (n.day) return items.push({ type: 'day', text: n.name + ': ' + fmtDate(g.from) + ' → ' + fmtDate(n.from), real: !both });
      if (n.from === g.from && n.to === g.to && n.kind === g.kind) return items.push({ type: 'renamed', text: 'Renamed: ' + g.name + ' → ' + n.name + ' (' + districtWhen(n.from, n.to) + ')', real: false });
      if (n.from === g.from && n.to === g.to) return items.push({ type: 'kind', text: 'Now ' + (n.kind === 'maybe' ? 'not marked a holiday' : 'a ' + (DISTRICT_KIND_WORD[n.kind] || 'holiday').toLowerCase()) + ': ' + n.name + ', ' + districtWhen(n.from, n.to), real: !both });
      return items.push({ type: 'moved', text: n.name + ': ' + districtWhen(g.from, g.to) + ' → ' + districtWhen(n.from, n.to), real: !both });
    };
    take(function (n, g) { return !!n.day && n.day === g.day; });
    take(function (n, g) { return !n.day && !g.day && n.from === g.from && n.to === g.to; });  // same dates: a rename or a new kind
    take(function (n, g) {
      return !n.day && !g.day && districtNameKey(n.name) === districtNameKey(g.name) && Math.abs(dtMin(n.from + 'T00:00') - dtMin(g.from + 'T00:00')) / 1440 <= DISTRICT_MOVE_DAYS;
    });
    add.forEach(function (n) { items.push({ type: 'new', text: 'New: ' + n.name + ', ' + districtWhen(n.from, n.to), real: !past(n), at: { from: n.from, to: n.to, name: n.name, day: n.day || '' } }); });
    gone.forEach(function (g) { items.push({ type: 'gone', text: 'Gone: ' + g.name + ', ' + districtWhen(g.from, g.to), real: !past(g) }); });
    items = items.filter(function (x) { return x.real || x.type === 'renamed'; });  // a past change isn't shown at all
    var real = items.filter(function (x) { return x.real; });
    return { items: items, count: real.length, key: real.length ? hashText(real.map(function (x) { return x.text; }).sort().join('\n')) : '', quiet: !real.length && str(read) !== str(seen) };
  }
  /** R-174: what Needs you, the line under the link and the alert say. → null, or { count, items (the real ones first), key, first (never looked yet) }. */
  function districtPending(S, today) {
    S = S || {}; var st = districtCheckState(S), seen = str(S[DISTRICT_SEEN_KEY]), read = str(S[DISTRICT_READ_KEY]);
    if (!st) return null;
    if (!read) return st.changes && st.hash && st.hash !== hashText(seen) ? { count: st.changes, items: [], key: st.hash, first: !seen } : null;  // a read from before R-174
    if (!seen) { var ahead = districtAhead(read, today); return ahead.length ? { count: ahead.length, items: [], key: hashText(ahead.join('\n')), first: true } : null; }  // bug-check: the first look's key and count leave out past dates
    var d = districtDiff(read, seen, today);
    if (!d.count) return null;
    return { count: d.count, items: d.items.filter(function (x) { return x.real; }).concat(d.items.filter(function (x) { return !x.real; })), key: d.key, first: false };
  }
  /** R-174 (3312): the changes in one line for the email and Needs you: up to 3, then "and N more". */
  function districtChangeText(p, max) {
    max = max || 3; var real = ((p && p.items) || []).filter(function (x) { return x.real; }).map(function (x) { return x.text; });
    return real.slice(0, max).join('; ') + (real.length > max ? '; and ' + (real.length - max) + ' more' : '');
  }
  /** Settings › District Calendar Check: "<when>|<failed 0/1>|<changes>|<hash of what was read>". */
  function districtCheckState(S) {
    var p = str((S || {})[DISTRICT_CHECK_KEY]).split('|');
    if (!isDT(p[0])) return null;
    return { at: p[0].slice(0, 16), failed: p[1] === '1', changes: +p[2] || 0, hash: str(p[3]) };
  }
  function districtCheckValue(at, failed, changes, hash) { return str(at).slice(0, 16) + '|' + (failed ? 1 : 0) + '|' + (changes || 0) + '|' + str(hash); }
  /** The hourly run reads the district calendar as often as the calendar links (Independent › Setup › Read the calendar links by itself), after 5 AM. */
  function districtCheckDue(S, now) {
    if (!districtUrl(S) || calendarEvery(S) === 'off') return false;
    if (timeMin(str(now).slice(11, 16)) < 5 * 60) return false;
    var st = districtCheckState(S); if (!st) return true;
    if (!st.failed && !str(S[DISTRICT_READ_KEY])) return true;  // R-174 bug-check: a read from before R-174 is read again at once, so its count follows the new rule
    var days = (dtMin(str(now).slice(0, 10) + 'T00:00') - dtMin(st.at.slice(0, 10) + 'T00:00')) / 1440;
    return days >= (calendarEvery(S) === 'day' || st.failed ? 1 : 7);
  }
  /** The check screen's rows: each district holiday against your School holidays, and the last (and first) day of school against Days of classes.
   * state: have (every school day of it is already off), grow (it overlaps one of yours and adds days), new. tick = what starts ticked. */
  function districtPlan(M, dd) {
    var S = M.settings || {}, year = M.year, mine = daysOffList(S['Hiring Days Off']), off = daysOffSet(S['Hiring Days Off']);
    var weekdays = function (a, b) { var n = [], d; for (d = a; d <= b; d = addDays(d, 1)) { var w = weekday(d); if (w !== 0 && w !== 6) n.push(d); } return n; };
    var rows = (dd.holidays || []).map(function (h, i) {
      var wd = weekdays(h.from, h.to), missing = wd.filter(function (d) { return !off[d]; }).length;
      var over = mine.filter(function (r) { return r.from <= addDays(h.to, 1) && r.to >= addDays(h.from, -1); });  // the same "touching" districtApply joins
      var state = !missing ? 'have' : over.length ? 'grow' : 'new';
      return { i: i, from: h.from, to: h.to, name: h.name, kind: h.kind, state: state, days: wd.length, adds: missing, tick: state !== 'have' && h.kind !== 'maybe', yours: over.map(function (r) { return r.name || fmtDate(r.from); }) };
    });
    var dayRow = function (id, key, v) {
      if (!v) return null;
      var have = str(S[key]).slice(0, 10);
      return { id: id, key: key, value: v, have: have, state: have === v ? 'have' : have ? 'differs' : 'new', tick: !have };
    };
    var days = [dayRow('last', 'Last Day of Classes: ' + year, dd.last), dayRow('first', 'First Day of Classes: ' + year, dd.first)].filter(Boolean);
    var cp = districtCopies(M, dd);  // 2.76.0 (R-95, 1994): the rollover's copies still to confirm, matched by name; copies on a holiday
    return { copies: cp.copies, copyHolidays: cp.holidays, rows: rows, days: days, notes: dd.notes || [], other: dd.other || 0, otherNames: dd.otherNames || [], total: dd.total || 0, from: dd.from || '', to: dd.to || '', sig: districtSig(dd), hash: hashText(districtSig(dd)),
      toAdd: rows.filter(function (r) { return r.state !== 'have'; }).length + days.filter(function (d) { return d.state !== 'have'; }).length };
  }
  /** The Settings changes for the ticked rows: { 'Hiring Days Off': spec, '<day key>': date }. Nothing you have is taken away:
   * a district break that overlaps one of your holidays joins it into one line (your name is kept). */
  function districtApply(S, plan, picks) {
    picks = picks || {}; var list = daysOffList(S['Hiring Days Off']), out = {}, changed = false;
    plan.rows.forEach(function (r) {
      if (r.state === 'have' || !picks['h' + r.i]) return;
      var from = r.from, to = r.to, name = '';
      list = list.filter(function (x) {
        if (x.from > addDays(to, 1) || x.to < addDays(from, -1)) return true;
        if (x.from < from) from = x.from; if (x.to > to) to = x.to; if (!name && x.name) name = x.name; return false;
      });
      list.push({ from: from, to: to, name: name || r.name }); changed = true;
    });
    if (changed) out['Hiring Days Off'] = daysOffSpec(daysOffList(daysOffSpec(list)));
    plan.days.forEach(function (d) { if (d.state !== 'have' && picks[d.id]) out[d.key] = d.value; });
    return out;
  }
  /** The line under the district calendar link: none (no link), never, failed, changed (a To-do item is waiting) or ok. */
  function districtStatus(S, now) {
    var st = districtCheckState(S), seen = str((S || {})[DISTRICT_SEEN_KEY]);
    if (!districtUrl(S)) return { state: 'none', text: '' };
    if (!st) return { state: 'never', text: 'Not read yet. Press Check now, or the app reads it by itself at its next weekly look.' };
    if (st.failed) return { state: 'failed', text: 'The last read (' + fmtDate(dayOf(st.at)) + ') didn’t work. It tries again tomorrow; Check now says why.' };
    var pend = districtPending(S, dayOf(now || st.at));  // R-174: one rule with Needs you (each change once; a rename or a past date never)
    if (pend) return { state: 'changed', text: plural(pend.count, 'date') + (seen ? ' changed' : ' to look at') + ' (read ' + fmtDate(dayOf(st.at)) + ')' + (pend.items.length ? ': ' + districtChangeText(pend) : '') + '. Press Check now.' };
    return { state: 'ok', text: 'Up to date: read ' + fmtDate(dayOf(st.at)) + '.' };
  }
  /** School days after `from` up to and including `to` (weekends and days off skipped). Negative when to < from. */
  function schoolDays(from, to, off) {
    from = dayOf(from); to = dayOf(to); off = off || {};
    if (!isDate(from) || !isDate(to)) return 0;
    var sign = 1; if (to < from) { var t = from; from = to; to = t; sign = -1; }
    var n = 0;
    for (var d = addDays(from, 1); d <= to; d = addDays(d, 1)) { var w = weekday(d); if (w !== 0 && w !== 6 && !off[d]) n++; }
    return sign * n;
  }
  /** The date `n` school days after `from`. */
  function addSchoolDays(from, n, off) {
    var d = dayOf(from); off = off || {};
    while (n > 0) { d = addDays(d, 1); var w = weekday(d); if (w !== 0 && w !== 6 && !off[d]) n--; }
    return d;
  }
