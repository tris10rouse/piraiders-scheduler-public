/* PiRaiders Core, part 20: Hours: the Skyward check, expected hours and the checks (R-21). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.81.0: the To-do’s Print the run of show (R-112); no owner on prep; the check-in To-do follows How often (R-111). */
  /* ---- 2.27.0 (R-21): Hours, the Skyward check. Skyward's Timesheet Weeks report (R-21) is read in full (the PDF itself, or its text pasted),
   * matched to students, kept as one row per student per week (Skyward Hours), and compared with what the app planned for that week.
   * The PDF reader below is enough for Skyward's reports (DynamicPDF: Flate streams, CID fonts with ToUnicode maps). It runs on the server
   * (Apps Script has no inflate of its own), so employee numbers never reach the page (decision 780). */

  /** Inflate a zlib (RFC 1950/1951) byte array. bytes: array-like of 0..255. Returns an array of bytes. */
  function inflate(bytes) {
    var src = bytes, pos = 0, bit = 0, out = [];
    if (src.length > 2 && (src[0] & 0x0f) === 8 && ((src[0] << 8) | src[1]) % 31 === 0) pos = 2;  // zlib header
    var bits = function (n) { var v = 0; for (var i = 0; i < n; i++) { if (pos >= src.length) throw new Error('inflate: data ends early'); v |= ((src[pos] >> bit) & 1) << i; bit++; if (bit === 8) { bit = 0; pos++; } } return v; };
    var build = function (lens) {
      var max = 0, i; for (i = 0; i < lens.length; i++) if (lens[i] > max) max = lens[i];
      var count = [], next = [], code = 0, map = {};
      for (i = 0; i <= max; i++) count[i] = 0; for (i = 0; i < lens.length; i++) if (lens[i]) count[lens[i]]++;
      for (i = 1; i <= max; i++) { code = (code + (count[i - 1] || 0)) << 1; next[i] = code; }
      for (i = 0; i < lens.length; i++) if (lens[i]) { map[lens[i] + ':' + next[lens[i]]] = i; next[lens[i]]++; }
      return { map: map, max: max };
    };
    var decode = function (t) { var code = 0; for (var len = 1; len <= t.max; len++) { code = (code << 1) | bits(1); var s = t.map[len + ':' + code]; if (s !== undefined) return s; } throw new Error('inflate: bad code'); };
    var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
    var fixedL = null, fixedD = null, last = 0, guard = 0;
    while (!last) {
      if (++guard > 100000) throw new Error('inflate: too many blocks');
      last = bits(1); var type = bits(2), lt, dt, i;
      if (type === 0) {
        if (bit) { bit = 0; pos++; }
        var len = src[pos] | (src[pos + 1] << 8); pos += 4;
        for (i = 0; i < len; i++) out.push(src[pos++]);
        continue;
      }
      if (type === 1) {
        if (!fixedL) { var l = []; for (i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); fixedL = build(l); var d = []; for (i = 0; i < 30; i++) d.push(5); fixedD = build(d); }
        lt = fixedL; dt = fixedD;
      } else if (type === 2) {
        var hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4, ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = [];
        for (i = 0; i < 19; i++) cl[i] = 0; for (i = 0; i < hclen; i++) cl[ORD[i]] = bits(3);
        var ct = build(cl), lens = [];
        while (lens.length < hlit + hdist) {
          var sym = decode(ct);
          if (sym < 16) lens.push(sym);
          else if (sym === 16) { var prev = lens[lens.length - 1], r = 3 + bits(2); while (r--) lens.push(prev); }
          else if (sym === 17) { var z = 3 + bits(3); while (z--) lens.push(0); }
          else { var z2 = 11 + bits(7); while (z2--) lens.push(0); }
        }
        lt = build(lens.slice(0, hlit)); dt = build(lens.slice(hlit));
      } else throw new Error('inflate: bad block type');
      for (;;) {
        var s2 = decode(lt);
        if (s2 < 256) { out.push(s2); continue; }
        if (s2 === 256) break;
        s2 -= 257; var n = LB[s2] + bits(LE[s2]), ds = decode(dt), dist = DB[ds] + bits(DE[ds]), from = out.length - dist;
        if (from < 0) throw new Error('inflate: bad distance');
        for (i = 0; i < n; i++) out.push(out[from + i]);
      }
    }
    return out;
  }
  /** The text lines of a PDF (bytes: array-like of 0..255), top to bottom, page by page; the pieces of one line joined by tabs. */
  function pdfLines(bytes) {
    var s = ''; for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192));
    if (s.slice(0, 5) !== '%PDF-') throw new Error('That isn’t a PDF file.');
    var objs = {}, re = /(\d+)\s+0\s+obj\b([\s\S]*?)endobj/g, m;
    var bytesOf = function (t) { var a = []; for (var j = 0; j < t.length; j++) a.push(t.charCodeAt(j) & 255); return a; };
    var textOf = function (a) { var t = ''; for (var j = 0; j < a.length; j += 8192) t += String.fromCharCode.apply(null, a.slice(j, j + 8192)); return t; };
    while ((m = re.exec(s))) {
      var body = m[2], si = body.indexOf('stream'), dict = si >= 0 ? body.slice(0, si) : body, data = null;
      if (si >= 0) {
        var st = si + 6; if (body.charAt(st) === '\r') st++; if (body.charAt(st) === '\n') st++;
        var lm = /\/Length\s+(\d+)(\s+0\s+R)?/.exec(dict), en = body.lastIndexOf('endstream');
        var len = lm && !lm[2] ? +lm[1] : en - st, raw = bytesOf(body.slice(st, st + Math.min(len, en - st)));
        if (/FlateDecode/.test(dict)) { try { data = textOf(inflate(raw)); } catch (e) { data = ''; } } else data = textOf(raw);
      }
      objs[m[1]] = { dict: dict, data: data };
    }
    var ref = function (d, k) { var r = new RegExp('/' + k + '\\s+(\\d+)\\s+0\\s+R').exec(d); return r ? r[1] : null; };
    var cmap = function (id) {
      var t = (objs[id] && objs[id].data) || '', map = {}, b, q, hex = function (h) { return parseInt(h, 16); };
      var bf = /beginbfchar([\s\S]*?)endbfchar/g; while ((b = bf.exec(t))) { var p = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g; while ((q = p.exec(b[1]))) map[hex(q[1])] = String.fromCharCode(hex(q[2])); }
      var br = /beginbfrange([\s\S]*?)endbfrange/g; while ((b = br.exec(t))) { var p2 = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g; while ((q = p2.exec(b[1]))) for (var c = hex(q[1]); c <= hex(q[2]); c++) map[c] = String.fromCharCode(hex(q[3]) + c - hex(q[1])); }
      return map;
    };
    var pages = Object.keys(objs).filter(function (k) { return /\/Type\s*\/Page\b/.test(objs[k].dict); }).sort(function (a, b) { return a - b; }), lines = [];
    pages.forEach(function (pk) {
      var pd = objs[pk].dict, fonts = {}, fm = /\/Font\s*<<([\s\S]*?)>>/.exec(pd), q;
      if (!fm) { var rr = ref(pd, 'Resources'); if (rr && objs[rr]) fm = /\/Font\s*<<([\s\S]*?)>>/.exec(objs[rr].dict); }
      if (fm) { var p = /\/(\w+)\s+(\d+)\s+0\s+R/g; while ((q = p.exec(fm[1]))) { var tu = objs[q[2]] ? ref(objs[q[2]].dict, 'ToUnicode') : null; fonts[q[1]] = tu ? cmap(tu) : null; } }
      var cks = []; var arr = /\/Contents\s*\[([^\]]*)\]/.exec(pd);
      if (arr) { var p3 = /(\d+)\s+0\s+R/g; while ((q = p3.exec(arr[1]))) cks.push(q[1]); } else { var ck = ref(pd, 'Contents'); if (ck) cks.push(ck); }
      var t = cks.map(function (k) { return (objs[k] && objs[k].data) || ''; }).join('\n'), font = null, y = 0, x = 0, items = [], k;
      var tok = /\/(\w+)\s+[\d.]+\s+Tf|([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm|([-\d.]+)\s+([-\d.]+)\s+T[dD]|\[((?:\((?:\\.|[^\\)])*\)|[^\]])*)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*Tj/g;
      var lit = function (l) {
        var b2 = [];
        for (var j = 0; j < l.length; j++) {
          var c = l.charAt(j);
          if (c === '\\') { var nx = l.charAt(++j); if (/[0-7]/.test(nx)) { var o = nx; while (o.length < 3 && /[0-7]/.test(l.charAt(j + 1))) o += l.charAt(++j); b2.push(parseInt(o, 8)); continue; } b2.push({ n: 10, r: 13, t: 9, b: 8, f: 12 }[nx] || nx.charCodeAt(0)); continue; }
          b2.push(c.charCodeAt(0));
        }
        var outS = '';
        if (font) { for (var z = 0; z + 1 < b2.length; z += 2) outS += font[(b2[z] << 8) | b2[z + 1]] || ''; } else outS = String.fromCharCode.apply(null, b2);
        return outS;
      };
      while ((k = tok.exec(t))) {
        if (k[1]) font = fonts[k[1]] || null;
        else if (k[2] !== undefined) { x = +k[6]; y = +k[7]; }
        else if (k[8] !== undefined) { x += +k[8]; y += +k[9]; }
        else { var words = k[10] !== undefined ? (k[10].match(/\((?:\\.|[^\\)])*\)/g) || []).map(function (pp) { return lit(pp.slice(1, -1)); }).join('') : lit(k[11]); items.push({ x: x, y: y, t: words }); }
      }
      var rows = {}; items.forEach(function (it) { var ky = Math.round(it.y); (rows[ky] = rows[ky] || []).push(it); });
      Object.keys(rows).sort(function (a, b) { return b - a; }).forEach(function (ky) { lines.push(rows[ky].sort(function (a, b) { return a.x - b.x; }).map(function (i2) { return i2.t; }).join('\t')); });
    });
    return lines;
  }
  /** "14:22" (or "14.37") hours as a number. */
  function hmHours(t) { t = str(t); var m = /^(\d+):(\d{2})$/.exec(t); if (m) return round2(+m[1] + m[2] / 60); var n = num(t); return n === null ? null : round2(n); }
  function mdyIso(d) { var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str(d)); if (!m) return ''; var iso = m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); return isDate(iso) && addDays(iso, 0) === iso ? iso : ''; }  // verify round: 2/30 is no date
  var SKY_ROW_RE = /^(.+?)\s+(\d{5,9})\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+(true|false|yes|no)\s+(.+?)\s+(\d+[:.]\d{2})\s+(\d+[:.]\d{2})\s+(\d+[:.]\d{2})\s+(\d+[:.]\d{2})\s*$/i;
  /** Rows of Skyward's Timesheet Weeks report from its text (the PDF's lines, or the text you pasted). Headers, page numbers and dates are skipped. */
  function skywardRows(text) {
    var lines = Array.isArray(text) ? text : str(text).split(/\r?\n/), rows = [], odd = 0;
    lines.forEach(function (l) {
      l = String(l || '').replace(/ /g, ' ').trim(); if (!l) return;
      var m = SKY_ROW_RE.exec(l);
      if (!m) { if (/\d{5,9}\s+\d{1,2}\/\d{1,2}\/\d{4}/.test(l)) odd++; return; }
      var start = mdyIso(m[3]), end = mdyIso(m[4]); if (!start || !end) { odd++; return; }
      rows.push({ name: m[1].replace(/\s+/g, ' ').trim(), emp: m[2], start: start, end: end, edited: /^(true|yes)$/i.test(m[5]), status: m[6].replace(/\s+/g, ' ').trim(),
        total: hmHours(m[7]), totalIn: hmHours(m[8]), off: hmHours(m[9]), holiday: hmHours(m[10]) });  // QA: "14.37" is decimal hours, "14:22" hours and minutes
    });
    return { rows: rows, odd: odd };
  }
  /** Sunday of the week a date is in (Skyward's weeks run Sunday to Saturday). */
  function weekStart(date) { var d = new Date(str(date).slice(0, 10) + 'T12:00:00Z'); return isNaN(d.getTime()) ? '' : addDays(str(date).slice(0, 10), -d.getUTCDay()); }
  /** A code for an employee number the page may see (picks, Hours Not Ours). Keyed by a secret the server keeps (Script Properties: 2.27.0 privacy
   * round), so the page can't work the number back out. */
  function empTag(emp, salt) { return 'E' + hashText('skyward|' + str(salt) + '|' + str(emp)).slice(0, 10); }
  function empMask(emp) { emp = str(emp); return emp ? '••' + emp.slice(-2) : ''; }
  function nameKey(s) { return str(s).normalize ? str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '') : str(s).toLowerCase().replace(/[^a-z]/g, ''); }
  function firstNameWords(s) { return (str(s).normalize ? str(s).normalize('NFD').replace(/[̀-ͯ]/g, '') : str(s)).toLowerCase().replace(/[^a-z\s-]/g, '').split(/[\s-]+/).filter(Boolean); }
  // 2.101.2 (B-02): a name suffix (Jr., Sr., II, III, IV) is not part of the last name
  var NAME_SUFFIX_RE = /^(jr|sr|ii|iii|iv)\.?$/i;
  function noSuffix(t) { return str(t).replace(/[\s,]+(jr|sr|ii|iii|iv)\.?\s*$/i, ''); }
  /** Which student a Skyward name is (779): last name (spaces, hyphens, accents ignored) and a first name (First Name, or the first word of the
   * Schedule name, or a 3-letter start of either). students: raw Students rows. Returns { student, how: 'name'|'last'|'', cands }. */
  function skywardNameMatch(students, name) {
    var parts = str(name).split(','), last = nameKey(noSuffix(parts[0])), firsts = firstNameWords(parts.slice(1).join(' ')).filter(function (w) { return !NAME_SUFFIX_RE.test(w); });
    var live = students.filter(function (s) { return str(s.Status) !== 'Graduated'; });
    var byLast = live.filter(function (s) { return last && nameKey(noSuffix(s['Last Name'])) === last; });  // 2.101.2 (B-02): "Smith Jr., John" is Smith
    var firstOk = function (s) {
      var mine = firstNameWords(s['First Name']).concat(firstNameWords(str(s['Scheduling Name']).split(/\s+/)[0]));
      return mine.some(function (w) { return firsts.some(function (f) { return f === w || (w.length >= 3 && f.indexOf(w) === 0) || (f.length >= 3 && w.indexOf(f) === 0); }); });
    };
    var both = byLast.filter(firstOk);
    if (both.length === 1) return { student: str(both[0]['Student Key']), how: 'name', cands: [] };
    if (!both.length && byLast.length === 1) return { student: str(byLast[0]['Student Key']), how: 'last', cands: [] };
    return { student: '', how: '', cands: (both.length ? both : byLast).map(function (s) { return str(s['Student Key']); }) };
  }
  var HOURS_NOT_OURS_KEY = 'Hours Not Ours';
  function hoursNotOurs(S) { var v = str(S && S[HOURS_NOT_OURS_KEY]); return v ? v.split(/[,\s]+/).filter(Boolean) : []; }
  var CLOCK_COLS = ['Status', 'Manual Edits', 'Total In', 'Total', 'Time Off', 'Holiday'];
  /** What importing Skyward rows would do (778, 779, 781, 782). db: the workbook (raw Students rows WITH Employee Number: server only).
   * o: { picks: {tag: studentKey | 'not'}, fillFirst: true, now }. Never puts an employee number in what it returns except in writes.students
   * (the server writes those; the page gets plan.page()). */
  function hoursImportPlan(db, rows, o) {
    o = o || {};
    var students = db.Students || [], picks = o.picks || {}, notOurs = {}, S = settingsMap(db), now = str(o.now);
    hoursNotOurs(S).forEach(function (t) { notOurs[t] = 1; });
    var lastAt = {}; rows.forEach(function (r, i) { lastAt[r.emp + '|' + r.start] = i; });
    rows = rows.filter(function (r, i) { return lastAt[r.emp + '|' + r.start] === i; });  // QA: a page pasted twice: the same week once (the later line wins)
    var byEmp = {}, order = [];
    rows.forEach(function (r) { if (!byEmp[r.emp]) { byEmp[r.emp] = { emp: r.emp, name: r.name, rows: [] }; order.push(r.emp); } byEmp[r.emp].rows.push(r); });
    var onFile = {}; students.forEach(function (s) { var e = str(s['Employee Number']); if (e) onFile[e] = str(s['Student Key']); });
    var emps = order.map(function (e) {
      var g = byEmp[e], tag = empTag(e, o.salt), x = { tag: tag, mask: empMask(e), name: g.name, weeks: g.rows.length, student: '', how: '', cands: [], not: false };
      if (picks[tag] === 'not') x.not = true;
      else if (picks[tag]) { x.student = picks[tag]; x.how = 'pick'; if (onFile[e] && onFile[e] !== x.student) x.prev = onFile[e]; }  // QA: a number you re-pick moves to the new student
      else if (onFile[e]) { x.student = onFile[e]; x.how = 'number'; }
      else if (notOurs[tag]) x.not = true;
      else { var mm = skywardNameMatch(students, g.name); x.student = mm.student; x.how = mm.how; x.cands = mm.cands; }
      x.emp = e;  // stripped by page()
      return x;
    });
    var years = (db['School Years'] || []).map(function (y) { return yearBounds(y, str(y['School Year'])); });
    var yearOf = function (d) { var y = years.filter(function (b) { return d >= str(b['First Day']) && d <= str(b['Last Day']); })[0]; return y ? str(y['School Year']) : ''; };
    var have = {}; (db['Skyward Hours'] || []).forEach(function (r) { have[str(r['Student Key']) + '|' + str(r['Week Start']).slice(0, 10)] = r; });
    var add = [], change = [], same = 0, seen = {}, studentsW = [], firstNames = [], used = {}, clears = [];
    var RANK = { pick: 0, number: 1, name: 2, last: 3 };  // QA: the number on file (or your pick) wins a clash, whatever the report's order
    emps.slice().sort(function (a, b) { return (RANK[a.how] === undefined ? 9 : RANK[a.how]) - (RANK[b.how] === undefined ? 9 : RANK[b.how]); }).forEach(function (x) {
      if (x.not || !x.student || x.how === 'last') return;  // a last-name-only guess waits for your pick (779)
      if (used[x.student] && used[x.student] !== x.emp) { x.clash = true; return; }  // two employee numbers for one student: you pick again
      used[x.student] = x.emp;
      if (x.prev) clears.push({ key: x.prev, emp: '', skyName: '' });
      var st = students.filter(function (s) { return str(s['Student Key']) === x.student; })[0]; if (!st) return;
      var w = { key: x.student, emp: x.emp, skyName: x.name };
      var first = firstNameWords(x.name.split(',').slice(1).join(' '))[0];
      if (!str(st['First Name']) && first) { var nice = str(x.name.split(',').slice(1).join(' ')).split(/\s+/)[0]; firstNames.push({ student: x.student, first: nice }); if (o.fillFirst !== false) w.first = nice; }
      studentsW.push(w);
      byEmp[x.emp].rows.forEach(function (r) {
        var k = x.student + '|' + r.start; seen[k] = 1;
        var row = { 'Student Key': x.student, 'Week Start': r.start, 'Week End': r.end, 'School Year': yearOf(r.start), Status: r.status, 'Manual Edits': r.edited ? 'TRUE' : 'FALSE',
          'Total In': r.totalIn, Total: r.total, 'Time Off': r.off || 0, Holiday: r.holiday || 0 };
        var old = have[k], moved = false;
        if (!old && x.prev && have[x.prev + '|' + r.start]) { old = have[x.prev + '|' + r.start]; moved = true; delete have[x.prev + '|' + r.start]; }
        if (!old) { add.push(Object.assign(row, { Was: '', 'First Imported At': now, 'Updated At': now, Notes: '' })); return; }
        var diff = CLOCK_COLS.filter(function (c) { return canon(old[c]) !== canon(row[c]) && !(c === 'Manual Edits' && bool(old[c]) === bool(row[c])); });
        if (moved) diff.unshift('Student Key');
        if (!diff.length) { same++; return; }
        change.push({ before: old, after: Object.assign({}, old, row, { Was: num(old['Total In']) !== null && canon(old['Total In']) !== canon(row['Total In']) ? fmtHM(num(old['Total In'])) + (str(old.Was) ? ' (before: ' + str(old.Was) + ')' : '') : str(old.Was), 'Updated At': now }), fields: diff });
      });
    });
    // Gone (778): a week on file for a student in this report, inside the report's dates, that the report no longer has. Never deleted.
    var from = rows.reduce(function (a, r) { return !a || r.start < a ? r.start : a; }, ''), to = rows.reduce(function (a, r) { return r.end > a ? r.end : a; }, '');
    var gone = (db['Skyward Hours'] || []).filter(function (r) { var k = str(r['Student Key']) + '|' + str(r['Week Start']).slice(0, 10); return used[str(r['Student Key'])] && !seen[k] && str(r['Week Start']) >= from && str(r['Week Start']) <= to; })
      .map(function (r) { return { student: str(r['Student Key']), week: str(r['Week Start']).slice(0, 10) }; });
    var plan = { emps: emps, add: add, change: change, same: same, gone: gone, firstNames: firstNames, from: from, to: to, rows: rows.length,
      unsure: emps.filter(function (x) { return !x.not && (!x.student || x.how === 'last' || x.clash); }).length, writes: { students: clears.filter(function (c) { return !studentsW.some(function (w) { return w.key === c.key; }); }).concat(studentsW) } };
    plan.page = function () {  // what the page may see: no employee numbers
      return { emps: emps.map(function (x) { var c = Object.assign({}, x); delete c.emp; return c; }), add: add, change: change.map(function (c) { return { key: str(c.after['Student Key']) + '|' + str(c.after['Week Start']), fields: c.fields, was: c.after.Was, before: { 'Total In': c.before['Total In'], Status: c.before.Status }, after: { 'Total In': c.after['Total In'], Status: c.after.Status } }; }),
        same: same, gone: gone, firstNames: firstNames, from: from, to: to, rows: plan.rows, unsure: plan.unsure };
    };
    return plan;
  }
  function fmtHM(h) { if (h === null || h === undefined || h === '') return ''; var m = Math.round(Number(h) * 60); return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); }

  /* ---- 2.78.0 (R-98, your Keep on 2020): Undo import for Skyward hours, the last import only, like Import data.
   * The record is in two parts: what the page may see (Settings › Hours Last Import: the weeks the import added and what it changed,
   * which the page shows anyway) and what only the server keeps (each student's employee number and Skyward name before, never sent). */
  var HOURS_UNDO_KEY = 'Hours Last Import', HOURS_UNDO_MAX = 45000;
  /** Made from the plan BEFORE it is written. o = { src (the Imports row's Source ID), at, year, notOurs (Settings › Hours Not Ours before) }. */
  function hoursUndoRecord(db, plan, o) {
    o = o || {};
    var add = {}, chg = [], kept = {};
    plan.add.forEach(function (r) { var s = str(r['Student Key']); (add[s] = add[s] || []).push(str(r['Week Start']).slice(0, 10)); });
    plan.change.forEach(function (c) {
      // bug-check (2034): every column the import writes back (Week End, School Year, Manual Edits too), not only those it counts as changed
      var b = {}; Object.keys(c.after).forEach(function (f) { var v = c.before[f] === undefined || c.before[f] === null ? '' : c.before[f]; if (str(v) !== str(c.after[f]) || c.fields.indexOf(f) >= 0) b[f] = v; });
      chg.push({ s: str(c.after['Student Key']), w: str(c.after['Week Start']).slice(0, 10), b: b });
    });
    var students = (db.Students || []), secret = [];
    plan.writes.students.forEach(function (w) {
      if (kept[w.key]) return; kept[w.key] = 1;
      var st = students.filter(function (s) { return str(s['Student Key']) === w.key; })[0]; if (!st) return;
      secret.push({ k: w.key, e: str(st['Employee Number']), n: str(st['Skyward Name']), f: w.first && !str(st['First Name']) ? str(w.first) : '' });
    });
    var page = { src: str(o.src), at: str(o.at), year: str(o.year), add: add, chg: chg, not: str(o.notOurs) };
    var text = JSON.stringify(page);
    if (text.length > HOURS_UNDO_MAX) text = JSON.stringify({ src: page.src, at: page.at, year: page.year, big: true });
    return { value: text, secret: { src: page.src, students: secret } };
  }
  function hoursUndoRead(S) { var v = str((S || {})[HOURS_UNDO_KEY]); if (!v) return null; try { var o = JSON.parse(v); return o && o.src ? o : null; } catch (e) { return null; } }
  /** The last Skyward import can be undone when its record is there, isn't too big, and no later import came after it. */
  function hoursUndoable(db) {
    var rec = hoursUndoRead(settingsMap(db)); if (!rec || rec.big) return null;
    var last = (db.Imports || []).filter(function (r) { return str(r.Kind) === 'Skyward'; }).sort(function (a, b) { return str(b['Imported At']).localeCompare(str(a['Imported At'])) || str(b['Source ID']).localeCompare(str(a['Source ID'])); })[0];
    return last && str(last['Source ID']) === rec.src ? rec : null;
  }
  /** Undo it on db (changed in place): the added weeks go, the changed weeks get their old values back, the students their old number and
   * Skyward name (a First Name the import filled is blanked if it is still what it wrote), Hours Not Ours as it was, and the Imports row goes.
   * secret = the server's part (null: the students are left as they are). Returns { removed, restored, students }. */
  function hoursUndoApply(db, rec, secret) {
    var sk = db['Skyward Hours'] || [], gone = {}, n = { removed: 0, restored: 0, students: 0 };
    Object.keys(rec.add || {}).forEach(function (s) { rec.add[s].forEach(function (w) { gone[s + '|' + w] = 1; }); });
    db['Skyward Hours'] = sk.filter(function (r) { var k = str(r['Student Key']) + '|' + str(r['Week Start']).slice(0, 10); if (gone[k]) { n.removed++; return false; } return true; });
    var by = {}; db['Skyward Hours'].forEach(function (r) { by[str(r['Student Key']) + '|' + str(r['Week Start']).slice(0, 10)] = r; });
    (rec.chg || []).forEach(function (c) { var r = by[c.s + '|' + c.w]; if (!r) return; Object.keys(c.b).forEach(function (f) { r[f] = c.b[f]; }); n.restored++; });
    if (secret && secret.src === rec.src) (secret.students || []).forEach(function (x) {
      var st = (db.Students || []).filter(function (s) { return str(s['Student Key']) === x.k; })[0]; if (!st) return;
      st['Employee Number'] = x.e; st['Skyward Name'] = x.n;
      if (x.f && str(st['First Name']) === x.f) st['First Name'] = '';
      n.students++;
    });
    var set = (db.Settings || []).filter(function (r) { return str(r.Setting) === HOURS_NOT_OURS_KEY; })[0];
    if (set) set.Value = str(rec.not); else if (str(rec.not)) (db.Settings = db.Settings || []).push({ Setting: HOURS_NOT_OURS_KEY, Value: str(rec.not), Notes: '' });
    db.Imports = (db.Imports || []).filter(function (r) { return str(r['Source ID']) !== rec.src; });
    var u = (db.Settings || []).filter(function (r) { return str(r.Setting) === HOURS_UNDO_KEY; })[0]; if (u) u.Value = '';
    return n;
  }

  /* ---- Expected hours and the checks */
  var HOURS_KEYS = { close: 'Hours Close Enough Minutes', minCrew: 'Hours Event Check Students', eventGap: 'Hours Event Check Minutes', importDay: 'Hours Import Day' };
  var HOURS_DEFAULTS = { close: 60, minCrew: 3, eventGap: 45, importDay: 1 };
  function hoursOptions(S) {
    var g = function (k, lo, hi) { var v = num(S && S[HOURS_KEYS[k]]); return v === null ? HOURS_DEFAULTS[k] : Math.max(lo, Math.min(hi, v)); };
    return { close: g('close', 15, 300) / 60, minCrew: Math.round(g('minCrew', 2, 20)), eventGap: Math.round(g('eventGap', 15, 240)), importDay: Math.round(g('importDay', 1, 28)) };
  }
  /** What the app planned for each student each week (783): crew shifts they were on (credited hours: Absent and Excused 0, your check-in and
   * check-out times or Hours credited when recorded), a shift they worked without being on its crew (from attendance or the Work Log), and the
   * independent games they held (planned hours). Returns { 'student|week': { planned, items: [{ kind, key, event, label, date, hours }] } }. */
  function hoursPlanned(M) {
    var out = {}, add = function (stu, it) { var k = stu + '|' + weekStart(it.date); var w = out[k] = out[k] || { student: stu, week: weekStart(it.date), planned: 0, items: [] }; w.items.push(it); w.planned = round2(w.planned + it.hours); };
    var nowT = str(M.now);
    M.shifts.forEach(function (sh) {
      if (sh.cancelled || !sh.start || !sh.end) return;
      if (nowT && str(sh.end) > nowT) return;  // QA: a shift still to come isn't expected yet
      var who = {}; crewOf(M, sh).forEach(function (a) { who[a.student] = 1; });
      Object.keys(M.attendance || {}).forEach(function (k) { var p = k.split('|'); if (p[0] === sh.key) who[p[1]] = 1; });
      Object.keys(M.workLog || {}).forEach(function (k) { var p = k.split('|'); if (p[0] === sh.key) who[p[1]] = 1; });
      Object.keys(who).forEach(function (stu) {
        if (!M.studentByKey[stu]) return;
        var c = credit(M, sh, stu); if (!c.hours && (c.status === 'Absent' || c.status === 'Excused')) return;
        add(stu, { kind: 'shift', key: sh.key, event: sh.event.key, label: sh.label, date: sh.date, hours: c.hours, plan: sh.hours, status: c.status });
      });
    });
    heldSignups(M).forEach(function (su) {  // 2.49.1: the holder, not a substitute still to confirm
      if (!su.student) return;
      var ev = M.eventByKey[su.event]; if (!ev || ev.cancelled || !ev.independent || !isDate(ev.date) || (!ev.offered && !ev.old)) return;  // 2.32.0 bug-check: a game you stopped offering isn't planned
      var p = indPlanned(M, ev);
      if (nowT && str(p ? p.end : ev.date + 'T23:59') > nowT) return;  // a game still to come
      add(su.student, { kind: 'game', key: ev.key, event: ev.key, label: ev.name, date: ev.date, hours: p ? p.hours : 0, plan: p ? p.hours : 0, noTime: !p });
    });
    // 2.36.0 (1048): back to back in one week, the shared time counts once (where the credit is the plan)
    Object.keys(out).forEach(function (k) { var w = out[k], sh2 = w.items.filter(function (it) { return it.kind === 'shift' && it.hours === it.plan; }).map(function (it) { return M.shiftByKey[it.key]; }), d = b2bShared(sh2); if (d) w.planned = round2(w.planned - d); });
    return out;
  }
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return !n ? null : n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
  /** Skyward Hours rows of a school year as { 'student|week': row }. */
  function clockedWeeks(M) {
    var out = {}; ((M.db && M.db['Skyward Hours']) || []).forEach(function (r) { if (str(r['School Year']) === M.year || (!str(r['School Year']) && str(r['Week Start']) >= str(M.yearRow['First Day']) && str(r['Week Start']) <= str(M.yearRow['Last Day']))) out[str(r['Student Key']) + '|' + str(r['Week Start']).slice(0, 10)] = r; });
    return out;
  }
  /** Each event's crew against its plan (785, 786): from weeks where a student worked only that event, the shift's planned hours (not each
   * student's recorded times: the point is to catch a wrong event time). { event key: { n, median, agree, flagged, planned, clocked } } */
  function hoursEventFit(M, planned, clocked, P) {
    var by = {};
    Object.keys(planned).forEach(function (k) {
      var w = planned[k], c = clocked[k]; if (!c || w.items.length !== 1 || w.items[0].kind !== 'shift') return;
      var it = w.items[0]; if (it.status === 'Left early' || it.status === 'Late' || it.hours !== it.plan) return;  // a known short day, or hours you recorded (bug-check 2.52.0), say nothing about the event's times
      var d = round2((num(c['Total In']) || 0) - it.plan);
      (by[it.event] = by[it.event] || { event: it.event, diffs: [], planned: [], shifts: {} }).diffs.push(d); by[it.event].planned.push(it.plan); by[it.event].shifts[it.key] = 1;
    });
    var out = {};
    Object.keys(by).forEach(function (e) {
      var b = by[e], m = median(b.diffs), same = b.diffs.filter(function (d) { return Math.sign(d) === Math.sign(m) && Math.abs(d) >= 0.5; }).length;
      out[e] = { event: e, n: b.diffs.length, median: round2(m), agree: same, planned: median(b.planned), clocked: round2(median(b.planned) + m), shifts: Object.keys(b.shifts),
        flagged: b.diffs.length >= P.minCrew && Math.abs(m) * 60 >= P.eventGap && same / b.diffs.length >= 0.75 };
    });
    return out;
  }
  var HOURS_SETTLED_PREFIX = 'Hours Settled: ';
  function hoursSettled(S, year) { var v = str(S && S[HOURS_SETTLED_PREFIX + year]), o = null; if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  /** Everything Hours shows (785–790): the weeks, the event fits, and the checks in order: events, weeks with no event, students, not approved yet.
   * Each check has an id (stable), a fingerprint (what Skyward said when you settled it: a change brings it back, 790), and settled. */
  function hoursChecks(M, o) {
    o = o || {};
    var P = hoursOptions(M.settings), planned = hoursPlanned(M), clocked = clockedWeeks(M), fit = hoursEventFit(M, planned, clocked, P), settled = hoursSettled(M.settings, M.year);
    var checks = [], weeks = [];
    var keys = {}; Object.keys(planned).forEach(function (k) { keys[k] = 1; }); Object.keys(clocked).forEach(function (k) { keys[k] = 1; });
    var lastWeek = Object.keys(clocked).reduce(function (a, k) { var w = k.split('|')[1]; return w > a ? w : a; }, '');
    var firstWeek = Object.keys(clocked).reduce(function (a, k) { var w = k.split('|')[1]; return !a || w < a ? w : a; }, '');
    var push = function (c) { c.settled = !!settled[c.id] && settled[c.id] === c.print; checks.push(c); };
    // 1. Event times to check.
    Object.keys(fit).forEach(function (e) {
      var f = fit[e], ev = M.eventByKey[e]; if (!f.flagged || !ev) return;
      var sh = M.shiftByKey[f.shifts[0]], longer = f.median > 0, hint = '', suggest = '';
      // 2.52.0 (his note, decision 1524): the fix moves when the crew is done (the shift's work end), never the event's end. The event's end
      // is the game's, and both are estimates; the crew's done time is what the hours follow. Half-hour steps, as before (1012).
      if (sh && sh.start && sh.end && f.shifts.length === 1 && ev.shifts.filter(function (x) { return !x.cancelled; }).length === 1) {
        var nEnd = addMin(sh.end, Math.sign(f.median) * Math.round(Math.abs(f.median) * 2) * 30);
        if (nEnd > sh.start && nEnd !== sh.end && hoursBetween(sh.start, nEnd) <= 16) suggest = nEnd.slice(11, 16);
        hint = 'The crew is done at ' + fmtTime(sh.end.slice(11, 16)) + ' in the app (call ' + fmtTime(sh.start.slice(11, 16)) + ').' + (suggest ? ' Was it about ' + fmtTime(suggest) + '?' : ' Check the crew call and when the crew is done.');
      } else if (sh) hint = 'The work times are ' + fmtRange(sh.start, sh.end) + ': check the crew call or when the crew is done.';
      push({ id: 'EV-' + e, kind: 'event', level: 'warn', event: e, shift: f.shifts[0], date: ev.date, title: ev.name + ': the crew’s Skyward hours are about ' + fmtHours(Math.abs(f.median)) + (longer ? ' more' : ' less') + ' than planned',  // 2.27.1 (your Change on 830): Skyward, not "clocked"
        text: 'Planned ' + fmtHours(f.planned) + ', Skyward about ' + fmtHours(f.clocked) + ' (' + f.agree + ' of ' + f.n + ' students). ' + hint, print: String(f.median) + '/' + f.n, suggestEnd: suggest });
    });
    // Expected for a week: an event the crew was off on counts at the crew's typical hours (786).
    var expected = function (w) { return round2(w.items.reduce(function (n, it) { var f = it.kind === 'shift' ? fit[it.event] : null; return n + (f && f.flagged && it.hours === it.plan ? Math.max(0, it.plan + f.median) : it.hours); }, 0)); };  // your recorded times or credit win over the crew's typical hours
    // 2. Weeks with no event (788) and 3. each student's week (789).
    var noEvent = {};
    Object.keys(keys).sort().forEach(function (k) {
      var p = planned[k], c = clocked[k], stu = k.split('|')[0], wk = k.split('|')[1];
      if (!M.studentByKey[stu]) return;
      var openWk = addDays(wk, 6) >= str(M.now).slice(0, 10);  // QA: this week isn't over: nothing to check yet (Not approved still shows)
      var exp = p ? expected(p) : 0, got = c ? num(c['Total In']) || 0 : null, diff = got === null ? null : round2(got - exp);
      var row = { key: k, student: stu, week: wk, planned: p ? p.planned : 0, expected: exp, clocked: got, diff: diff, items: p ? p.items : [], status: c ? str(c.Status) : '', edited: c ? bool(c['Manual Edits']) || /^true$/i.test(str(c['Manual Edits'])) : false, was: c ? str(c.Was) : '', row: c || null };
      weeks.push(row);
      if (openWk) return;
      if (c && !p) { if (got) (noEvent[wk] = noEvent[wk] || []).push(row); return; }  // QA: a 0:00 week (time off or a holiday only) is nothing to check
      var noTime = p.items.filter(function (i) { return i.noTime; }), it0 = noTime[0] || p.items[0], ref = it0.kind === 'shift' ? { shift: it0.key } : { game: it0.event };  // QA: The shift / The game
      var noTimeText = noTime.length ? noTime.map(function (i) { return i.label; }).join(' and ') + (noTime.length > 1 ? ' have' : ' has') + ' no start time in the app, so ' + (noTime.length > 1 ? 'they count' : 'it counts') + ' 0:00: add the start time on Independent › Games.' : '';
      if (got === null) {
        if (wk < firstWeek || wk > lastWeek || !p) return;  // outside what Skyward has sent you
        if (!p.planned && p.items.every(function (i) { return i.noTime; })) return;
        push({ id: 'W-' + k, kind: 'student', level: 'warn', code: 'notClocked', student: stu, week: wk, shift: ref.shift, game: ref.game, title: 'Not in Skyward', text: 'On ' + p.items.map(function (i) { return i.label; }).join(' and ') + ' (' + fmtHours(exp) + ' planned), no Skyward hours that week. Forgot to clock in, or mark Absent.' + (noTimeText ? ' ' + noTimeText : ''), print: 'none' });
        return;
      }
      if (Math.abs(diff) <= P.close + 1e-9) return;  // "within 1 hour" (784): exactly an hour off is close enough
      push({ id: 'W-' + k, kind: 'student', level: 'warn', code: diff < 0 ? 'short' : 'long', student: stu, week: wk, shift: ref.shift, game: ref.game, title: diff < 0 ? 'Short' : 'Long',
        text: 'Skyward ' + fmtHours(got) + ', the app ' + fmtHours(exp) + ' (' + p.items.map(function (i) { return i.label; }).join(' + ') + '). ' + (diff > 0 && noTimeText ? noTimeText : (diff < 0 ? 'Left early, or forgot to clock in for part of it?' : 'Stayed late, forgot to clock out, or an independent game not in the app?') + (noTimeText ? ' ' + noTimeText : '')),
        print: str(c['Total In']) + '/' + str(c.Status) });
    });
    Object.keys(noEvent).sort().forEach(function (wk) {
      var list = noEvent[wk];
      if (list.length >= P.minCrew) push({ id: 'NE-' + wk, kind: 'noEvent', level: 'warn', week: wk, students: list.map(function (r) { return r.student; }), title: 'Was there an event the week of ' + fmtDate(wk) + '?',
        text: plural(list.length, 'student') + ' have about ' + fmtHours(median(list.map(function (r) { return r.clocked; }))) + ' in Skyward with nothing in the app that week.', print: String(list.length) });
      else list.forEach(function (r) { push({ id: 'W-' + r.key, kind: 'student', level: 'warn', code: 'nothing', student: r.student, week: wk, title: 'Nothing planned', text: fmtHours(r.clocked) + ' in Skyward with no crew shift or independent game that week. An independent game not in the app, or a meeting?', print: str(r.row['Total In']) + '/' + str(r.row.Status) }); });
    });
    // 4. Not approved yet (your comment on 793): anything Skyward still has as not approved.
    Object.keys(clocked).forEach(function (k) { var c = clocked[k], s = str(c.Status); if (s && !/^approved$/i.test(s)) push({ id: 'U-' + k, kind: 'unsubmitted', level: 'warn', student: k.split('|')[0], week: k.split('|')[1], title: s + ' in Skyward', text: 'The week of ' + fmtDate(k.split('|')[1]) + ' is ' + s.toLowerCase() + '. Check it in Skyward.', print: s }); });
    var order = { event: 0, noEvent: 1, student: 2, unsubmitted: 3 };
    checks.sort(function (a, b) { return order[a.kind] - order[b.kind] || str(a.week || a.date).localeCompare(str(b.week || b.date)) || a.id.localeCompare(b.id); });
    return { checks: checks, open: checks.filter(function (c) { return !c.settled; }), weeks: weeks, fit: fit, options: P, firstWeek: firstWeek, lastWeek: lastWeek, any: Object.keys(clocked).length > 0 };
  }
  /** Better estimates (791, your Change): by event type (crew) and sport (independent), the crew's typical clocked hours against the plan from
   * 3+ events. Suggested only when the difference reaches a half-hour step (15 minutes rounds to 30), as Work after +30 / −30 minutes. */
  function hoursEstimates(M, H) {
    H = H || hoursChecks(M);
    var by = {};
    Object.keys(H.fit).forEach(function (e) { var f = H.fit[e], ev = M.eventByKey[e]; if (!ev || f.n < 2) return; (by[ev.type] = by[ev.type] || []).push(f.median); });
    var out = {};
    Object.keys(by).forEach(function (t) {
      var list = by[t]; if (list.length < 3) return;
      var m = median(list), ty = M.types[t] || {}, step = Math.sign(m) * Math.round(Math.abs(m) * 2) / 2 || 0;
      if ((ty.after || 0) + step * 60 < 0) step = -(ty.after || 0) / 60;  // verify round: Work after never below 0, and the step says what changes
      out[t] = { type: t, events: list.length, median: round2(m), step: step, suggest: step !== 0, after: (ty.after || 0) + step * 60,
        text: step === 0 ? 'Crews’ Skyward hours are within 15 minutes of the plan (' + list.length + ' events).' : 'Crews’ Skyward hours run about ' + fmtHours(Math.abs(m)) + (m > 0 ? ' more' : ' less') + ' than planned (' + list.length + ' events): Work after ' + (ty.after || 0) + ' → ' + Math.max(0, (ty.after || 0) + step * 60) + ' minutes?' };
    });
    return out;
  }
  /** Clocked hours per student for a month ('YYYY-MM') or the whole year (''), by the month each Skyward week starts in (792). */
  function clockedTotals(M, month) {
    var out = {}, c = clockedWeeks(M);
    Object.keys(c).forEach(function (k) { var stu = k.split('|')[0], wk = k.split('|')[1]; if (month && wk.slice(0, 7) !== month) return; out[stu] = round2((out[stu] || 0) + (num(c[k]['Total In']) || 0)); });
    return out;
  }
  /** 2.22.0 (R-28, decision 617): the Scheduler's message texts you set once (Setup › Preferences › Messages). Subject, the lines above and
   * the lines below; the app's part (the table, the changes, the shifts) goes between. {program} {month} and the per-text words are filled in. */
  var MSG_TEXTS = {
    post: { name: 'Share the schedule', key: 'ParentSquare post', subject: '{program} schedule · {month}', above: 'Here is the {program} schedule for {month}{update}. Check your shifts, and reply if something doesn’t work.', below: '', words: '{program} {month} {update}' },
    notice: { name: 'Change notice', subject: '{program} schedule change · {month}', above: '{program} schedule update for {month}: {changes} since the {posted} post, to {events}.', below: 'Please check your shifts. Reply if something doesn’t work.', words: '{program} {month} {posted} {changes} {events} {n}' },  // 2.61.0 (R-85, 1710): {changes} {events} {n}
    schedule: { name: 'Student schedules', subject: 'Your {program} shifts for {month}', above: 'Hi {name}, here are your {program} shifts for {month}:', below: 'If anything changes for you, tell me as soon as you can.', words: '{program} {month} {name}' },
    moved: { name: 'Crew heads-up when a shift moves', subject: '{program} schedule change: {event}', above: 'Heads up: a shift you are on has moved.', below: 'Reply if the new time doesn’t work for you.', words: '{program} {event}' }
  };
  var MSG_KEY = 'Message Text: ';
  /** 2.48.0 (1398): a message's Settings row. Share the schedule keeps its old row, Message Text: ParentSquare post, so your wording carries over. */
  /** The name you see for a message's Settings row (Message Text: ParentSquare post = Share the schedule). */
  function msgLabel(k) { var n = str(k).replace(/^Message Text: /, ''); for (var id in MSG_TEXTS) { if ((MSG_TEXTS[id].key || MSG_TEXTS[id].name) === n) return MSG_TEXTS[id].name; } return n; }
  function msgKey(id) { var d = MSG_TEXTS[id]; return MSG_KEY + (d ? d.key || d.name : id); }
  function msgText(S, id) {
    var d = MSG_TEXTS[id], v = str(S && S[msgKey(id)]), o = null;
    if (!d) return null;
    if (v) { try { o = JSON.parse(v); } catch (e) { o = null; } }
    o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    var pick = function (k) { return typeof o[k] === 'string' && (k !== 'subject' || o[k].trim()) ? o[k] : d[k]; };  // a cleared subject goes back to the usual one; the lines above or below may be left empty
    return { id: id, name: d.name, subject: pick('subject'), above: pick('above'), below: pick('below'), words: d.words, custom: ['subject', 'above', 'below'].some(function (k) { return typeof o[k] === 'string' && o[k] !== d[k] && (k !== 'subject' || o[k].trim()); }) };
  }
  /** Fill {words} (no $ patterns); words it doesn't know stay as typed. */
  function fillMsg(t, vars) { return str(t).replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; }); }
  /** B-22 (decision 2485): the {words} left in text after filling (a typo like {evnt} would go out as typed): ['{evnt}'], each once.
   * known (optional): the words a template knows ("{program} {month}"); without it, every {word} still in the text counts. */
  function msgUnknownWords(texts, known) {
    var ok = Object.create(null), out = [];  // bug-check: {constructor} is unknown too
    str(known).replace(/\{(\w+)\}/g, function (m, k) { ok[k] = 1; return m; });
    [].concat(texts || []).forEach(function (t) { str(t).replace(/\{(\w+)\}/g, function (m, k) { if (!ok[k] && out.indexOf(m) < 0) out.push(m); return m; }); });
    return out;
  }
  /** 2.22.0 (decision 619): the program name in a file name. */
  function programFileName(S) { var n = str(S && S['Program Name']) || 'PiRaiders'; try { n = n.normalize('NFD'); } catch (e) { /* old engines */ } return n.replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '') || 'PiRaiders'; }  // "Équipe Vidéo" → EquipeVideo
  var TODO_SEAT_DAYS = 'To-do Open Seats Days', TODO_SIGN_DAYS = 'To-do No Sign-up Days', TODO_SCRIPT_DAYS = 'To-do Script Days', LAST_EXPORT_KEY = 'Last Data Export';  // 2.55.0 (R-78 part 2)
  var TODO_KEYS = ['To-do Started', 'To-do Hiring On Home', 'To-do Field Trip Days', 'To-do Prep Offer', 'To-do Sponsor Ads Days', TODO_SEAT_DAYS, TODO_SIGN_DAYS, TODO_SCRIPT_DAYS, 'To-do Board Days'];  // 2.46.0 (1339)
  function todoOptions(S) {
    S = S || {};
    var days = num(S['To-do Field Trip Days']), adDays = num(S['To-do Sponsor Ads Days']);
    var dd = function (k, d) { var v = num(S[k]); return v === null ? d : Math.max(1, Math.min(30, Math.round(v))); };  // 2.55.0 (R-78 part 2, 1588–1590)
    return { seatDays: dd(TODO_SEAT_DAYS, 7), signDays: dd(TODO_SIGN_DAYS, 7), scriptDays: dd(TODO_SCRIPT_DAYS, 10), adDays: adDays === null ? SPONSOR_ADS_DAYS : Math.max(1, Math.min(30, Math.round(adDays))), started: isDate(str(S['To-do Started']).slice(0, 10)) ? str(S['To-do Started']).slice(0, 10) : '', hiringOnHome: str(S['To-do Hiring On Home']).toUpperCase() !== 'FALSE',
      tripDays: days === null ? 21 : Math.max(1, Math.min(60, Math.round(days))), prepOffer: str(S['To-do Prep Offer']) };
  }
  /** Add the starting list once (2.11.0): your recurring tasks, the four football prep templates (the old nine turned off) and the
   * weekly email's To-do part. Runs from the Sheet layout upgrade and the v1 migration; never again once To-do Started is set. */
  function todoSeed(db, today) {
    var touched = {}, S = settingsMap(db);
    if (str(S['To-do Started'])) return [];
    today = dayOf(today);
    db.Settings = db.Settings || [];
    var srow = db.Settings.filter(function (r) { return str(r.Setting) === 'To-do Started'; })[0];  // a blank row typed by hand is reused, never doubled
    if (srow) srow.Value = today; else db.Settings.push({ Setting: 'To-do Started', Value: today, Notes: 'Set by the app (2.11.0): the To-do list starts here, so nothing older shows as overdue.' });
    touched.Settings = 1;
    db['To-do Tasks'] = db['To-do Tasks'] || [];
    if (!db['To-do Tasks'].length) {
      db['To-do Tasks'] = TODO_SEED.map(function (t, i) {
        return { 'Task Key': 'TD' + pad(i + 1, 4), Task: t[0], Repeats: t[1], Every: t[2], Day: t[3], 'Days Before': t[4], Starts: today, Group: t[5], Go: t[6], Auto: t[7], Active: true, Order: i + 1, Notes: '' };
      });
      touched['To-do Tasks'] = 1;
    }
    var tt = db['Task Templates'] = db['Task Templates'] || [], old = OLD_PREP_TEMPLATES.map(norm), used = [];
    tt.forEach(function (r) { if (old.indexOf(norm(r.Task)) >= 0 && bool(r.Active)) { r.Active = false; touched['Task Templates'] = 1; } });
    FOOTBALL_PREP.forEach(function (p) {
      if (tt.some(function (r) { return str(r['Event Type']) === 'Football' && norm(r.Task) === norm(p[0]); })) return;
      var key = nextKey('Task Templates', tt, used); used.push(key);
      tt.push({ 'Template Key': key, 'Event Type': 'Football', Task: p[0], 'Days Before': p[1], 'Show From': '', 'Owner Role': '', Active: true }); touched['Task Templates'] = 1;
    });
    var parts = str(S['Weekly Email Parts']);
    if (parts && parts !== '-' && parts.split(',').map(norm).indexOf('todo') < 0) {
      db.Settings.forEach(function (r) { if (str(r.Setting) === 'Weekly Email Parts') r.Value = parts + ',todo'; });
    }
    return Object.keys(touched);
  }
  function todoTasks(db) {
    return (db['To-do Tasks'] || []).filter(function (r) { return str(r['Task Key']) && str(r.Task); }).map(function (r) {
      var rep = TODO_REPEATS.filter(function (x) { return norm(x) === norm(r.Repeats); })[0] || 'One time';
      var day = str(r.Day); if (/^\d+(\.\d+)?$/.test(day)) day = String(Math.floor(+day));  // a day typed as 25.0 or 25.5
      return { key: str(r['Task Key']), task: str(r.Task), repeats: rep, every: Math.max(1, Math.min(4, Math.round(num(r.Every) || 1))), day: day, daysBefore: num(r['Days Before']) === null ? 14 : Math.max(0, Math.round(num(r['Days Before']))),
        starts: isDate(str(r.Starts).slice(0, 10)) ? str(r.Starts).slice(0, 10) : '', group: str(r.Group), go: str(r.Go), auto: TODO_AUTO[str(r.Auto)] ? str(r.Auto) : '',
        active: r.Active === '' || r.Active === undefined ? true : bool(r.Active), order: num(r.Order) === null ? 99 : num(r.Order), notes: str(r.Notes), row: r };
    }).sort(function (a, b) { return a.order - b.order || a.key.localeCompare(b.key); });
  }
  function nextMonthOf(mo) { var y = +mo.slice(0, 4), m = +mo.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } return y + '-' + pad(m); }
  function lastDayOf(mo) { return addDays(nextMonthOf(mo) + '-01', -1); }
  /** The To-do's school year: Aug 1 of the season to Jul 31, the app's school year (yearBounds' default, the rollover's).
   * 2.55.0 (R-78, decision 1580): it was Jul 1 to Jun 30, so July had no monthly tasks and a task on Jul 25 never showed. Not the
   * School calendar's First Day / Last Day (bug-check: a Last Day set to the last day of classes would lose June and July's tasks). */
  function yearRange(M) { return { from: M.season + '-08-01', to: (M.season + 1) + '-07-31' }; }
  /** Fall (Jul–Dec) and Spring (Jan–Jun) of the school year (decision 273). */
  function semesters(M) {
    return [{ id: 'fall', label: 'Fall ' + M.season, from: M.season + '-07-01', to: M.season + '-12-31' }, { id: 'spring', label: 'Spring ' + (M.season + 1), from: (M.season + 1) + '-01-01', to: (M.season + 1) + '-07-31' }];  // 2.25.1 bug-check: spring runs to the end of July (a school year ends Jul 31)
  }
  function semesterOf(M, date) { var d = dayOf(date); return semesters(M).filter(function (s) { return d >= s.from && d <= s.to; })[0] || (d < M.season + '-07-01' ? semesters(M)[0] : semesters(M)[1]); }
  /** Plain words for a task's schedule: "Every month on the 25th". */
  function todoWhen(t) {
    var ord = function (n) { n = +n; return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
    if (t.repeats === 'Every month') return 'Every month on the ' + (/^last$/i.test(t.day) ? 'last day' : ord(Math.max(1, Math.min(31, num(t.day) || 1))));
    if (t.repeats === 'Every few weeks') return (t.every === 1 ? 'Every ' : 'Every ' + t.every + ' weeks on ') + WEEKDAY_NAMES[dayIndex(t.day)];
    if (t.repeats === 'Weeks after shifts') return WEEKDAY_NAMES[dayIndex(t.day)] + 's after a week with shifts';
    if (t.repeats === 'Every semester') return plural(t.daysBefore, 'day') + ' before each semester’s first broadcast';
    if (t.repeats === 'Once a year') { var m = /^(\d{1,2})-(\d{1,2})$/.exec(t.day), ok = m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= (+m[1] === 2 ? 29 : [4, 6, 9, 11].indexOf(+m[1]) >= 0 ? 30 : 31); return ok ? 'Every year on ' + MON[+m[1] - 1] + ' ' + (+m[2]) : 'Once a year (pick a date)'; }
    return isDate(t.day) ? 'Once, ' + fmtDate(t.day, { year: true }) : 'Once (pick a date)';
  }
  /** Due dates of one task inside the school year. */
  function todoDates(M, t) {
    var yr = yearRange(M), out = [], push = function (d, extra) { if (isDate(d) && d >= yr.from && d <= yr.to && (!t.starts || d >= t.starts)) out.push(Object.assign({ due: d }, extra || {})); };
    var wd = dayIndex(t.day), dowOf = function (d) { return (weekday(d) + 6) % 7; };
    if (t.repeats === 'Every month') {
      for (var mo = yr.from.slice(0, 7); mo <= yr.to.slice(0, 7); mo = nextMonthOf(mo)) {
        var last = lastDayOf(mo), n = /^last$/i.test(t.day) ? 31 : Math.max(1, Math.min(31, num(t.day) || 1));
        push(mo + '-' + pad(n) <= last ? mo + '-' + pad(n) : last);
      }
    } else if (t.repeats === 'Every few weeks') {
      var a = t.starts || yr.from; a = addDays(a, (wd - dowOf(a) + 7) % 7);
      for (var d = a; d <= yr.to; d = addDays(d, 7 * t.every)) push(d);
    } else if (t.repeats === 'Weeks after shifts') {
      var first = addDays(yr.from, (wd - dowOf(yr.from) + 7) % 7);
      for (var w = first; w <= yr.to; w = addDays(w, 7)) {
        var lo = addDays(w, -7), hi = addDays(w, -1);
        if (M.activeShifts.some(function (s) { return s.date >= lo && s.date <= hi; })) push(w);
      }
    } else if (t.repeats === 'Every semester') {
      semesters(M).forEach(function (sem) {
        var fb = M.events.filter(function (e) { return e.broadcast && !e.cancelled && e.date >= sem.from && e.date <= sem.to; }).map(function (e) { return e.date; }).sort()[0];
        if (fb) { var sd = addDays(fb, -t.daysBefore); push(sd < yr.from && fb >= yr.from ? yr.from : sd, { sem: sem }); }  // 2.55.0: a first broadcast early in August is due the year's first day
      });
    } else if (t.repeats === 'Once a year') {
      var m = /^(\d{1,2})-(\d{1,2})$/.exec(t.day);
      if (m) {
        // 2.55.0 (R-78): Aug–Dec in the season's year, Jan–Jul in the next (Jul 25 is the end of the year, getting ready for the next)
        var y = +m[1] >= 8 ? M.season : M.season + 1, ds = y + '-' + pad(+m[1]) + '-' + pad(+m[2]);
        if (+m[1] === 2 && +m[2] === 29 && addDays(ds, 0) !== ds) ds = y + '-02-28';  // Feb 29 falls on Feb 28 in other years
        if (isDate(ds) && addDays(ds, 0) === ds) push(ds);
      }
    } else { var one = str(t.day).slice(0, 10); if (isDate(one) && addDays(one, 0) === one) push(one); }  // an impossible date (Feb 30) is skipped
    return out;
  }
  /** B-15 (backlog): the item kinds with one item per thing, whose tick follows the thing when its due date moves (TRIP- waits on his call H1). */
  var TODO_CARRY = /^(ATT|ADS|BOARD|BOARDMAIL|BOARDG|BOARDS|LOGO|ROSPRINT|HRS|YEAREND|HLPASS|NY|SEATS|NOSIGN|SCRIPT|INVCOUNT|BACKUP|NOANS)-/;
  /** B-15: a task's ticks on a date it no longer falls on (its day or lead time changed) go to the occurrence they belong to:
   * Every month the same month, Once a year the only one, Every semester the nearest; only rows inside this school year, only onto an
   * occurrence with no tick of its own. Other repeats as before. Returns { occurrence index: To-do Log row }. */
  function todoTaskCarry(t, occs, rows, yr) {
    var out = {};
    if (['Every month', 'Every semester', 'Once a year'].indexOf(t.repeats) < 0 || !rows || !occs.length) return out;
    var occDue = {}, ticked = {}; occs.forEach(function (o) { occDue[o.due] = 1; }); rows.forEach(function (r) { ticked[str(r['Due Date']).slice(0, 10)] = 1; });
    var ms = function (d) { return Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)); };
    rows.slice().sort(function (a, b) { return str(b['Done At']).localeCompare(str(a['Done At'])); }).forEach(function (r) {
      var d = str(r['Due Date']).slice(0, 10), best = -1;
      if (!isDate(d) || occDue[d] || d < yr.from || d > yr.to) return;
      occs.forEach(function (o, i) {
        if (ticked[o.due] || out[i]) return;
        var gap = function (x) { return Math.abs(ms(x) - ms(d)); };
        if (t.repeats === 'Every month') { if (best < 0 && o.due.slice(0, 7) === d.slice(0, 7)) best = i; }
        else if (t.repeats === 'Once a year') { if (occs.length === 1) best = i; }
        else if (o.sem && d >= o.sem.from && d <= o.sem.to && (best < 0 || gap(o.due) < gap(occs[best].due))) best = i;  // bug-check: only within its own semester
      });
      if (best >= 0) out[best] = r;
    });
    return out;
  }
  /** Every To-do item of the school year (before choosing what a view shows). opts: { SK, trips, HM, hiringFacts, db }. */
  function todoItems(M, opts) {
    opts = opts || {};
    var db = opts.db || M.db, S = M.settings, o = todoOptions(S), today = dayOf(M.now), yr = yearRange(M), out = [];
    var log = {}, logRows = {};
    (db['To-do Log'] || []).forEach(function (r) {
      if (str(r['School Year']) !== M.year) return;
      log[str(r.Item) + '|' + str(r['Due Date']).slice(0, 10)] = r; (logRows[str(r.Item)] = logRows[str(r.Item)] || []).push(r);
    });
    var rowState = function (r) { return r ? (str(r.State) === 'Skipped' ? 'skipped' : 'done') : ''; };
    var newestRow = function (rows) { return (rows || []).reduce(function (b, r) { return !b || str(r['Done At']) >= str(b['Done At']) ? r : b; }, null); };
    // B-15 (backlog): one item per thing (a shift, an event, a board, a month): the tick follows the thing, not its due date, so a moved
    // game or a changed lead time keeps it (the exact date first, else this year's newest tick). TRIP- waits on his call (exact date only).
    var stateOf = function (item, due) { var r = log[item + '|' + due]; if (!r && TODO_CARRY.test(item)) r = newestRow(logRows[item]); return rowState(r); };
    var mapped = {}; (db['Form Map'] || []).forEach(function (q) { if (str(q['School Year']) === M.year) mapped[str(q['Shift Key'])] = 1; });
    var health = null, bx = null;
    var auto = function (code, occ) {
      var nextMo = nextMonthOf(occ.due.slice(0, 7)), beyond = nextMo > yr.to.slice(0, 7);
      if ((code === 'posted' || code === 'forms') && beyond) return { done: false, note: 'next month is next school year: tick it yourself' };
      // 2.55.0 (R-78 part 2, 1593): in the summer (next month July), a month with no crew shifts needs no post and no form questions
      if ((code === 'posted' || code === 'forms') && nextMo.slice(5) === '07' && !M.activeShifts.some(function (s) { return s.month === nextMo && !s.event.independent; })) return { done: true, note: 'no crew shifts in ' + fmtMonth(nextMo) };
      if ((code === 'notices' || code === 'health') && occ.due > today) return { done: false, note: '' };  // they look at today: no tick ahead of time
      if (code === 'posted') { var mo = nextMo; return { done: (db.Publications || []).some(function (p) { return str(p['School Year']) === M.year && str(p.Month) === mo && str(p.Kind) === 'Published'; }), note: '' }; }
      if (code === 'forms') {
        var nm = nextMo, nshifts = M.activeShifts.filter(function (s) { return s.month === nm && s.end && !s.event.tentative; });  // like Add new shifts: a shift with no times can't go on a form yet
        var left = nshifts.filter(function (s) { return !mapped[s.key] || (M.formRetimed && M.formRetimed[s.key]); }).length;  // 2.12.1: a moved shift's question still shows the old time
        return { done: nshifts.length > 0 && !left, note: left ? plural(left, 'shift') + ' left' : nshifts.length ? '' : 'no shifts next month yet' };
      }
      if (code === 'notices') { if (!opts.SK) return { done: false, note: '' }; var u = unreadNotices(opts.SK).length; return { done: !u, note: u ? u + ' waiting' : '' }; }
      if (code === 'health') { if (health === null) health = healthCheck(db, M).filter(function (i) { return i.level === 'error'; }).length; return { done: !health, note: health ? plural(health, 'error') : '' }; }
      if (code === 'boxcast') {
        if (!occ.sem) return { done: false, note: '' };
        bx = bx || boxcastExported(M);
        var list = boxcastEntries(M, { from: occ.sem.from, to: occ.sem.to }), notYet = list.filter(function (e) { return !bx[e.key]; }).length,
          changed = list.filter(function (e) { return bx[e.key] && bx[e.key].hash !== boxcastHash(e); }).length;
        return { done: !notYet && !changed, note: [notYet ? notYet + ' not exported' : '', changed ? changed + ' changed since export' : ''].filter(Boolean).join(', ') };
      }
      return { done: false, note: '' };
    };
    // Your tasks.
    todoTasks(db).filter(function (t) { return t.active; }).forEach(function (t) {
      var rolling = t.repeats === 'Every few weeks' || t.repeats === 'Weeks after shifts' || t.auto === 'notices' || t.auto === 'health';
      var occs = todoDates(M, t), carried = todoTaskCarry(t, occs, logRows[t.key], yr);
      occs.forEach(function (occ, i) {
        var cr = carried[i], st = stateOf(t.key, occ.due) || rowState(cr), au = t.auto && !st ? auto(t.auto, occ) : { done: false, note: '' };
        var later = occs.slice(i + 1).some(function (x) { return x.due <= today; });
        out.push({ id: t.key + '|' + occ.due, item: t.key, source: t.repeats === 'One time' ? 'once' : 'task', group: 'tasks', title: t.task + (occ.sem ? ' (' + occ.sem.label + ')' : ''), due: occ.due,
          state: st || (au.done ? 'auto' : ''), auto: !!t.auto, autoText: t.auto ? TODO_AUTO[t.auto] : '', note: st ? '' : au.note, go: t.go, key: t.key, superseded: rolling && later, task: t, logDues: cr && !log[t.key + '|' + occ.due] ? [str(cr['Due Date']).slice(0, 10)] : [] });
      });
    });
    // Attendance: one item per finished shift with crew not recorded (decision 274), from 14 days before the To-do started.
    var attFrom = o.started ? addDays(o.started, -14) : yr.from;
    M.activeShifts.forEach(function (s) {
      if (notOver(M, s) || s.date < attFrom || s.date < yr.from || s.event.old) return;  // 2.29.0 QA: old shifts never ask for attendance
      var crew = Object.keys(studentsOnShift(M, s)); if (!crew.length) return;
      var missing = crew.filter(function (k) { return !M.attendance[s.key + '|' + k]; }).length, item = 'ATT-' + s.key, due = addDays(s.date, 1), st = stateOf(item, due);
      out.push({ id: item + '|' + due, item: item, source: 'attendance', group: 'attendance', title: 'Record attendance: ' + fmtDate(s.date) + ' ' + s.label, due: due, state: st || (missing ? '' : 'auto'), auto: true,
        autoText: 'every student on the crew has attendance', note: !st && missing ? plural(missing, 'student') + ' not recorded' : '', go: 'event:' + s.eventKey, key: s.key, superseded: false });
    });
    // Field trip forms: one item per shift, due 21 days before (decision 271), ticked when every request is exported and unchanged.
    var trips = opts.trips || fieldTrips(M), byShift = {};
    trips.forEach(function (r) { (byShift[r.shift.key] = byShift[r.shift.key] || []).push(r); });
    Object.keys(byShift).forEach(function (k) {
      var reqs = byShift[k], s = reqs[0].shift, item = 'TRIP-' + k, due = addDays(s.date, -o.tripDays), st = stateOf(item, due);
      var todo = reqs.filter(function (r) { return r.status === 'To do' || r.changed || (r.withdrawn && r.status !== 'Not needed'); });
      var schools = reqs.map(function (r) { return r.school; }).filter(Boolean);
      out.push({ id: item + '|' + due, item: item, source: 'trip', group: 'trips', title: 'File the field trip form' + (reqs.length > 1 ? 's' : '') + ': ' + fmtDate(s.date) + ' ' + s.label, due: due,
        state: st || (todo.length ? '' : 'auto'), auto: true, autoText: 'every request for the shift is exported and unchanged',
        note: !st && todo.length ? (todo.some(function (r) { return r.withdrawn; }) ? 'withdraw the form' : todo.some(function (r) { return r.changed; }) ? 'changed after export' : schools.length > 1 ? schools.join(' and ') : '') : '', go: 'trips:' + s.date, key: k, superseded: !notOver(M, s) });
    });
    // R-138 part 2 (2.137.0, decisions 3106–3109): Email attendance to the offices, once every filed shift of an event is over and every
    // student on them is marked, while a school isn't sent yet; it ticks itself when every school is sent, or he presses Skip.
    // Only events from the last 30 days, so the events from before this row existed don't all ask at once (3107).
    if (!M.readOnly) {
      var ofEvs = {}, ofFrom = addDays(today, -30), ofLog = {};
      (db['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year && /^OFFICE-/.test(str(r.Item))) ofLog[str(r.Item)] = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
      trips.forEach(function (r) { if (r.event && !r.shift.independent && ['Exported', 'Submitted', 'Approved'].indexOf(r.status) >= 0 && r.event.date >= ofFrom && r.event.date >= yr.from && !r.event.old) ofEvs[r.event.key] = r.event; });
      Object.keys(ofEvs).sort().forEach(function (ek) {
        var ev = ofEvs[ek], ol = officeTrips(M, ek, trips);
        if (!ol.length || ol.some(function (x) { return !x.over || x.unmarked; })) return;
        var item = 'OFFICE-' + ek, left = ol.filter(function (x) { return !x.sent; }), lastEnd = ol.reduce(function (m, x) { return x.reqs.reduce(function (m2, r) { var d = str(r.shift.end).slice(0, 10) || r.date; return d > m2 ? d : m2; }, m); }, '');
        var due = addDays(lastEnd || ev.date, 1);
        out.push({ id: item + '|' + due, item: item, source: 'office', group: 'trips', title: 'Email attendance to the offices: ' + fmtDate(ev.date) + ' ' + ev.name, due: due, byItem: true,
          state: ofLog[item] || (left.length ? '' : 'auto'), auto: true, autoText: 'every school’s attendance office is sent',
          note: left.length ? left.map(function (x) { return x.campus.replace(/ School$/, ''); }).join(' and ') + ' not sent yet' : '', go: 'office:' + ek, key: ek, superseded: false });
      });
    }
    // 2.46.0 (R-56, 1339): Sponsor ads, a few days before each game with sponsor ads: ticks itself when every ad on it is Ready.
    var adIdx = (M.sponsors || []).length ? sponsorAdIndex(M) : {}, hasAds = Object.keys(adIdx).length;
    M.events.forEach(function (ev) {
      if (ev.cancelled || ev.independent || ev.old || !isDate(ev.date) || ev.date < yr.from) return;
      var ads = hasAds ? eventSponsorAds(M, ev, adIdx) : [];
      var media = mediaChecks(M, ev).filter(function (c) { return (c.n === 1 || c.n === 2) && c.todo && ev.hidden.indexOf('media:' + c.id) < 0; });  // 2.65.0 (1811): a missing ad file or read
      if (!ads.length && !media.length) return;
      var item = 'ADS-' + ev.key, due = addDays(ev.date, -o.adDays), st = stateOf(item, due), left = ads.filter(function (a) { return !a.ready; });
      var lines = left.map(function (a) { return a.sponsorName + ': ' + a.missing.map(function (m) { return m.toLowerCase().replace(' in', ''); }).join(', ') + ' missing'; }).concat(media.map(function (c) { return c.todo; }));
      out.push({ id: item + '|' + due, item: item, source: 'sponsor', group: 'prep', title: 'Sponsor ads for ' + fmtDate(ev.date) + ' ' + ev.name, due: due, state: st || (lines.length ? '' : 'auto'), auto: true,
        autoText: 'every ad on the game has its file and the run of show’s ads and reads are on file', note: !st && lines.length ? lines.join('; ') : '',
        go: ads.length ? 'sponsors' : 'event:' + ev.key, key: ev.key, superseded: ev.date < today });
    });
    // 2.67.0 (R-88, 1871, 1881): load each event's board work, To-do Board Days school days before (3); it ticks itself once it's loaded.
    // No after check (your Change on 1871). Season buttons: one item per board, before the first event they play at, until each is loaded this year.
    boardEvents(M).forEach(function (ev) {
      if (ev.cancelled || !isDate(ev.date) || ev.date < yr.from) return;
      var w = boardWork(M, ev), item = 'BOARD-' + ev.key, due = boardLoadBy(M, ev), st = stateOf(item, due);
      // R-180 part 1 (3869): a game with no buttons of its own plays its sport's set: no To-do of its own (the set's item asks for the set)
      if (!ev.boardOnly && !w.buttons.length && !w.ticked && w.season.length && !st && boardSportGame(M, ev)) return;  // bug-check: a JV or other game that is no sport's keeps its item
      out.push({ id: item + '|' + due, item: item, source: 'board', group: 'prep', title: 'Load ' + ev.name + ' on the ' + (w.board ? w.board.name : 'display') + ' (' + fmtDate(ev.date, { weekday: false }) + ')', due: due,
        state: st || (w.loaded ? 'auto' : ''), auto: true, autoText: 'all its media is ticked Loaded, or you tick Loaded on the playback system',
        note: !st && !w.loaded ? (w.buttons.length ? w.left + ' media not loaded' : 'no media yet') : '', go: 'board:' + ev.key, key: ev.key, superseded: ev.date < today });
      // R-96 (row 24g): once it's loaded, email whoever pushes the buttons (due the load-by day); it ticks itself once sent.
      if (!w.loaded || !w.board || (w.buttons.length && !w.dak)) return;  // Q-070: only slideshows: nothing went to the board, nothing to email
      var bm = buttonEmail(M, ev), mItem = 'BOARDMAIL-' + ev.key, mSt = stateOf(mItem, due);
      out.push({ id: mItem + '|' + due, item: mItem, source: 'boardmail', group: 'prep', title: 'Email ' + (bm.pusher ? bm.pusher.name : 'whoever plays it') + ' the media: ' + ev.name, due: due,
        state: mSt || (bm.sent ? 'auto' : ''), auto: true, autoText: 'the media email is sent', note: !mSt && !bm.sent && !bm.pusher ? 'Pick who plays the ' + w.board.name + '’s media' : '',
        go: 'boardmail:' + ev.key, key: ev.key, superseded: ev.date < today });
    });
    // A football group's media (Media Router): one item each, by its first game still to come, until it is loaded
    var gSeen = {}; (M.events || []).slice().sort(function (a, b) { return str(a.date).localeCompare(str(b.date)); }).forEach(function (ev) {
      if (!isDate(ev.date) || ev.date < today) return;
      groupWork(M, ev).forEach(function (b) {
        if (gSeen[b.key]) return; gSeen[b.key] = 1;
        var item = 'BOARDG-' + b.key, due = boardLoadBy(M, ev), st = stateOf(item, due); if (!st && b.onBoard) st = 'auto';
        out.push({ id: item + '|' + due, item: item, source: 'board', group: 'prep', title: 'Load “' + b.label + '” for ' + b.group + ' (first ' + fmtDate(ev.date, { weekday: false }) + ')', due: due, state: st, auto: true,
          autoText: 'it is ticked Loaded', note: '', go: 'board:' + ev.key, key: ev.key, superseded: false });
      });
    });
    // R-109 part 3 (3054): coming events with no button whose twin last year had some → Board work these events usually have. Shown from the
    // day they appear (due today, like the calendar-change rows); a tick holds until the list of events changes; gone once each has a button
    // or Not this year (the page holds last years' board work as M.boardPast).
    // R-176 part 3b (contract 10, his decision 7): a linked deck the app drew again by itself: check it after the fact (not an approval).
    // One item per update (its time is in the item), due the day it happened; gone once ticked or the event is past.
    deckUpdates(M).forEach(function (u) {
      if (!u.ev) return;
      var item = 'DECK-' + u.attach + '-' + u.at.replace(/\D/g, ''), due = u.at.slice(0, 10), st = stateOf(item, due);
      var w = boardWork(M, u.ev), sized = w.board && w.board.kind === 'Board' && boardSize(w.board);
      out.push({ id: item + '|' + due, item: item, source: 'deck', group: 'prep', title: (u.button || 'Slideshow') + ' deck updated (' + plural(u.n, 'slide') + ', ' + u.m + ' changed)', due: due,
        state: st, auto: false, note: fmtDate(u.ev.date, { weekday: false }) + ' ' + u.ev.name + (sized ? '; the new pictures are 1600 pixels wide: Slides to pictures… makes them at the ' + w.board.name + '’s size' : ''),
        go: 'deckcheck:' + u.ev.key, key: u.ev.key, superseded: u.ev.date < today });
    });
    var usual = usualBoardWork(M, opts.boardPast || M.boardPast);
    if (usual.length) {
      var uNames = usual.map(function (u) { return u.name; }), uItem = 'BOARDUSUAL-' + hashText(usual.map(function (u) { return u.event; }).join(',')).slice(0, 8), uSt = '';
      (db['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year && str(r.Item) === uItem) uSt = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
      out.push({ id: uItem + '|' + today, item: uItem, source: 'board', group: 'prep', title: plural(usual.length, 'event') + ' usually ' + (usual.length === 1 ? 'has' : 'have') + ' display work', due: today, byItem: true,
        state: uSt, auto: true, autoText: 'each has its media, or you said Not this year', note: uNames.slice(0, 3).join(', ') + (uNames.length > 3 ? ' and ' + (uNames.length - 3) + ' more' : ''),
        go: 'boardusual', key: uItem, superseded: false });
    }
    // Q-022: new videos in the Hype Videos folder (page only: the page asks Drive and keeps what it found as M.hypeFound)
    var hype = hypeTodo(M, opts.hypeFound || M.hypeFound, today);
    if (hype) out.push(hype);
    // Q-055 (Courier decisions N and M): a Daktronics button to make for each new still or video a machine copied in; a machine's button changes, with Undo
    courierButtonTodo(M, opts.machines || M.machines, today, db).forEach(function (x) { out.push(x); });
    graphicTodo(M, today, db).forEach(function (x) { out.push(x); });  // a graphic on no game yet, or one whose file is damaged
    standingsTodo(M, today, db).forEach(function (x) { out.push(x); });  // district games played without a winner typed in
    // Q-024 part 1: each hype video project whose due range has opened, until its final file is in
    hypeProjTodo(M, today, stateOf).forEach(function (x) { out.push(x); });
    // Q-028 part 2: the kickoff wave and each project's reminders (form, song, access, quiet previews), each with its Outlook draft
    hypeNudgeTodo(M, today, stateOf).forEach(function (x) { out.push(x); });
    // Q-029 part 3: Tang Drop Off's files that wait for a program, a logo-only final, a logo version after the coaches were told
    hypeDropTodo(M, today, stateOf).forEach(function (x) { out.push(x); });
    var seasonList = seasonToLoad(M);
    seasonList.forEach(function (x) {
      var item = 'BOARDS-' + x.board.key + '-' + M.year.slice(0, 4), st = stateOf(item, x.due);
      // R-180 part 2 (3862), bug-check: a file replaced on a loaded set button after you ticked the item done asks again (same item and id)
      var reload = x.buttons.filter(function (b) { return !!boardSetUpdated(M, b); });
      if (st) { var lr = log[item + '|' + x.due] || newestRow(logRows[item]), at = str(lr && lr['Done At']);
        if (at && reload.some(function (b) { return str(b.row['Updated At']) > at; })) st = ''; }
      // R-180 part 1 (3869): the same item (one per board, so nothing you finished comes back), its words name the sport
      var sets = boardSetWords(M, x.board, x.buttons), many = seasonList.length > 1, fresh = x.buttons.length - reload.length;
      var count = [fresh ? fresh + ' new' : '', reload.length ? reload.length + ' to reload' : ''].filter(Boolean).join(' · ');
      out.push({ id: item + '|' + x.due, item: item, source: 'board', group: 'prep', title: sets ? 'Load ' + sets + (many ? ' on the ' + x.board.name : '') + ': ' + count : 'Load the recurring media on the ' + x.board.name, due: x.due, state: st, auto: true,
        autoText: 'all the recurring media is ticked Loaded', note: x.buttons.map(function (b) { return b.label; }).join(', ') + ' · first plays ' + fmtDate(x.first, { weekday: false }),
        go: 'boards:' + x.board.key, key: x.board.key, superseded: false });
    });
    // Q-042 (row 4): an opponent's logo not in a board's logos folder, 3 school days before its next game there
    boardLogoTodo(M, stateOf).forEach(function (x) { out.push(x); });
    // 2.81.0 (R-112, your Change on 1966): on game day, print the run of show (the newest PDF the app made). A newer version later that day is a new line.
    rosPrintDue(M, { demo: true }).forEach(function (x) {
      var item = 'ROSPRINT-' + x.ev.key + '-' + hashText(x.f.name).slice(0, 6), due = x.ev.date, st = stateOf(item, due);
      out.push({ id: item + '|' + due, item: item, source: 'rosprint', group: 'prep', title: 'Print the run of show: ' + x.ev.name, due: due, state: st, auto: false, autoText: '',
        note: x.f.name.replace(/^.* - /, ''), go: 'rosprint:' + x.ev.key, key: x.ev.key, superseded: false });
    });
    // 2.12.2: after a change students already saw: what is still to do. Each item stays until the app sees it done (or you tick it).
    var logAny = {}; (db['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year) logAny[str(r.Item)] = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    var chg = function (item, title, note, go, key) { out.push({ id: item + '|' + today, item: item, source: 'change', group: 'changes', title: title, due: today, byItem: true, state: logAny[item] || '', auto: true, autoText: 'the app sees it done', note: note, go: go, key: key, superseded: false }); };
    M.months.forEach(function (mo) {
      if (lastDayOf(mo) < today) return;
      var pubs = (db.Publications || []).filter(function (p) { return str(p.Month) === mo && str(p.Kind) === 'Published' && (!str(p['School Year']) || str(p['School Year']) === M.year); }).sort(function (a, b) { return (b.Version || 0) - (a.Version || 0); });
      if (!pubs.length) return;
      var diff = diffSnapshots(pubs[0].Snapshot, snapshot(M, mo), M) || [];
      if (diff.length) chg('NOTICE-' + mo + '-v' + (pubs[0].Version || 1), 'Send a change notice for ' + fmtMonth(mo), plural(diff.length, 'change') + ' since posting v' + (pubs[0].Version || 1), 'notice:' + mo, mo);
    });
    // 2.13.0: the calendar links' weekly check found new or changed games (decision 395). Done once you import from them after the check.
    // 2.16.0 (decision 500): one item per workspace, ticked by an import from the calendar links in that workspace (Imports › Notes Crew or Independent).
    var cal = calendarCheckState(S);
    var calItemFor = function (c, ind) {
      if (!c || !(c.add || c.change || c.cancel) || dayOf(cal.at) < yr.from) return;
      var calDone = (db.Imports || []).some(function (r) { var n = str(r.Notes); return str(r.Kind) === 'Calendar' && str(r['Imported At']).slice(0, 16) >= c.since && (!cal.ind || (ind ? !/^Crew\b/.test(n) : !/^Independent\b/.test(n))); });
      var calItem = (ind ? 'CALI-' : 'CAL-') + c.since.replace(/\D/g, '').slice(0, 12);
      out.push({ id: calItem + '|' + dayOf(c.since), item: calItem, source: 'change', group: 'changes', title: !cal.ind ? 'Review schedule changes from your calendar links' : ind ? 'Review new and changed independent games from your calendar links' : 'Review crew event changes from your calendar links',
        due: dayOf(c.since), byItem: true, state: logAny[calItem] || (calDone ? 'auto' : ''), auto: true, autoText: 'you import from the calendar links', note: logAny[calItem] || calDone ? '' : importCountText(c), go: ind ? 'indimport' : 'import', key: calItem, superseded: false });
    };
    if (cal) { calItemFor(cal, false); if (cal.ind) calItemFor(cal.ind, true); }
    // R-145 part 2 (D-c): emails are on and have no link to stand behind, or App URL isn't the link the app is open at. Leaves once it's right.
    var alc = M.readOnly ? null : appLinkCheck(S, opts.openUrl);
    if (alc && alc.needs) {
      var auItem = 'APPURL-' + hashText(alc.differs ? 'differs ' + execId(str(S['App URL'])) + ' ' + execId(alc.open) : 'none').slice(0, 10);
      out.push({ id: auItem + '|' + today, item: auItem, source: 'change', group: 'changes', title: 'Set the app’s link for emails', due: today, byItem: true, state: logAny[auItem] || '', auto: true,
        autoText: 'App URL is the link the app is open at', note: alc.differs ? 'App URL isn’t the link this app is open at' : 'Emails have no link to open the app', go: 'appurl', key: auItem, superseded: false });
    }
    // Row 25 part 3 (his Keep on 3967): the Setup guide's things not set, as one row, in the first 3 weeks of a school year only.
    if (!M.readOnly && setupGuideDue(M, today)) {
      var sg = setupGuide(M, { parts: opts.setupParts });
      if (sg.todo.length) {
        var sgItem = 'SETUP-' + M.year;
        out.push({ id: sgItem + '|' + today, item: sgItem, source: 'change', group: 'changes', title: 'Setup guide: ' + sg.todo.length + ' not set', due: today, byItem: true, state: logAny[sgItem] || '', auto: true,
          autoText: 'everything in Settings › General › Setup guide is set, or marked Not used', note: sg.todo.slice(0, 3).map(function (r) { return r.label; }).join(', ') + (sg.todo.length > 3 ? ' and ' + (sg.todo.length - 3) + ' more' : ''), go: 'setupguide', key: sgItem, superseded: false });
      }
    }
    // 2.50.0 (R-70): the district calendar changed since you last looked at it (its check screen in Home › Settings › School calendar).
    // R-174 (his Nov 14 report): each change counted once and named; a rename with the same dates or a past date never; the item's key is the changes themselves.
    var dch = districtCheckState(S), dPend = dch && dayOf(dch.at) >= yr.from && !M.readOnly ? districtPending(S, today) : null;
    if (dPend) {
      var dItem = 'DIST-' + dPend.key.slice(0, 10);
      out.push({ id: dItem + '|' + dayOf(dch.at), item: dItem, source: 'change', group: 'changes', title: 'Check the district calendar: ' + plural(dPend.count, 'date') + (dPend.first ? ' to look at' : ' changed'),
        due: dayOf(dch.at), byItem: true, state: logAny[dItem] || '', auto: true, autoText: 'you look at it in Settings › General › School calendar (Check now)', note: districtChangeText(dPend) || 'Holidays, the last day of school and the notes from the district', go: 'schoolcal', key: dItem, superseded: false, changes: districtChangeText(dPend) });
    }
    // R-153 (2.142.0): the Payroll page's Monthly calendar points at a new file while next year's pay schedule box is blank (3026–3030).
    var payYear = nextYearName(M.year), payNew = M.readOnly ? null : payrollOffer(S, payYear);
    if (payNew) {
      var pItem = 'PAY-' + hashText(payNew.url).slice(0, 10);
      out.push({ id: pItem + '|' + dayOf(payNew.at), item: pItem, source: 'change', group: 'changes', title: 'A new pay schedule may be out', due: dayOf(payNew.at), byItem: true,
        state: logAny[pItem] || '', auto: true, autoText: 'you press Use it or Not that one', note: 'The district’s Monthly Payroll Cutoff Calendar points at a new file: check it’s for ' + payYear.replace(/^(\d{4})-\d{2}(\d{2})$/, '$1-$2'),
        go: 'payroll', key: pItem, superseded: false });
    }
    // 2.33.0 (R-40): games you offered that students haven't been told about yet (once the sign-up sheet exists).
    var ng = newGames(M, db);
    if (ng.sheet && ng.keys.length) {
      var ngT = newGamesTitle(ng.keys.length, ng.first);
      out.push({ id: ng.item + '|' + today, item: ng.item, source: 'change', group: 'changes', title: ngT, due: today, byItem: true, state: logAny[ng.item] || '', auto: false,
        note: ng.games.slice(0, 3).map(function (e) { return e.type + ' ' + fmtDate(e.date); }).join(', ') + (ng.games.length > 3 ? ' and ' + (ng.games.length - 3) + ' more' : '') + ' · post on ParentSquare or email the students who can film', go: 'newgames', key: ng.keys.join(','), superseded: false });
    }
    // Ticked today: still on the list (so you can untick it), with the games it told.
    (db['To-do Log'] || []).forEach(function (r) {
      var it = str(r.Item); if (str(r['School Year']) !== M.year || it.indexOf(NEWG_PREFIX) !== 0 || it === ng.item || dayOf(str(r['Done At'])) !== today) return;
      var ks = str(r.Notes).split(',').filter(Boolean);
      out.push({ id: it + '|' + str(r['Due Date']).slice(0, 10), item: it, source: 'change', group: 'changes', title: newGamesTitle(ks.length, false), due: str(r['Due Date']).slice(0, 10), byItem: true,
        state: str(r.State) === 'Skipped' ? 'skipped' : 'done', auto: false, note: '', go: 'newgames', key: ks.join(','), superseded: false });
    });
    // 2.33.0 (R-42): the Crew form check found something to fix (the hourly check, or Check now). Shifts not on the form yet have their own item.
    var cfc = crewFormOf(db, M.year) ? crewCheckSaved(S, M.year) : null, cfp = cfc ? cfc.problems.filter(function (p) { return CREW_CHECK_TODO.indexOf(p.code) >= 0; }) : [];
    if (cfp.length) {
      var cfItem = 'FORMCHK-' + hashText(cfp.map(function (p) { return p.code; }).sort().join('|')).slice(0, 10);  // QA: the kinds of problem, not their counts, so a tick holds while a count changes
      out.push({ id: cfItem + '|' + dayOf(cfc.at), item: cfItem, source: 'change', group: 'changes', title: 'Fix the Crew form: ' + plural(cfp.length, 'problem'), due: dayOf(cfc.at), byItem: true, state: logAny[cfItem] || '', auto: true,
        autoText: 'the next check finds it fixed', note: cfp[0].text.slice(0, 140) + (cfp.length > 1 ? ' (and ' + (cfp.length - 1) + ' more)' : ''), go: 'forms', key: cfItem, superseded: false });
    }
    // 2.80.0 (R-107, 2046): last month's check-in summary is ready (you tick it once you've read it; it leaves the list a month on)
    var cks = checkinSummaries(S), ckm = Object.keys(cks).filter(function (k) { return /^\d{4}-\d{2}$/.test(k) && cks[k] && cks[k].points && cks[k].points.length; }).sort().pop(), cke = ckm ? cks[ckm] : null;  // bug-check: the newest with points (a later "few" never hides it)
    if (cke && aiOptions(S).checkin && !M.readOnly) {  // bug-check: not in a closed year
      var ckItem = 'CHECKIN-' + ckm, ckDue = isDate(str(cke.at).slice(0, 10)) ? str(cke.at).slice(0, 10) : today;
      if (addDays(ckDue, 31) >= today) out.push({ id: ckItem + '|' + ckDue, item: ckItem, source: 'change', group: 'changes', title: 'Read the check-in summary (through ' + MONTH_LONG[+ckm.slice(5, 7) - 1] + ')', due: ckDue, byItem: true,  // 2.81.0 (R-111)
        state: logAny[ckItem] || '', auto: false, note: plural(+cke.n || 0, 'new or changed answer') + ' · People › Check-in', go: 'checkin', key: ckItem, superseded: false });
    }
    // 2.14.0 (decisions 355, 394): sign-ups to look at. A substitute to confirm; a game that moved or was cancelled after someone signed up.
    M.signups.forEach(function (su) {
      var ev = M.eventByKey[su.event]; if (!ev || su.to || !ev.independent || su.old || ev.old) return;  // a sport set back to crew has no sign-ups to look after; old ones are quiet (2.29.0)
      var first = function (x) { var st = x && M.studentByKey[x.student]; return st ? str(st.name).split(' ')[0] : signupShort(M, x); }, old = su.replaces && M.signupByKey[su.replaces];  // 2.57.0 bug-check: a name typed on the sheet may be an email or phone (never shown whole)
      if (old && !su.confirmed) {
        var subItem = 'SUB-' + su.key;
        out.push({ id: subItem + '|' + dayOf(su.from || M.now), item: subItem, source: 'change', group: 'changes', title: 'Confirm the substitute: ' + first(su) + ' for ' + first(old), due: dayOf(su.from || M.now), byItem: true, state: logAny[subItem] || '', auto: true,
          autoText: 'you confirm it (Today or Independent › Sign-ups)', note: ev.name + ', ' + fmtDate(ev.date), go: 'independent', key: su.key, superseded: false });
      }
      var now = gameAt(ev);
      if ((ev.cancelled || (su.gameAt && su.gameAt !== now)) && !(isDate(ev.date) && ev.date < today)) {  // 2.25.1 bug-check: not for a game already played
        var tell = 'TELL-' + su.key + '-' + (ev.cancelled ? 'X' : now.replace(/\D/g, ''));
        out.push({ id: tell + '|' + today, item: tell, source: 'change', group: 'changes', title: ev.cancelled ? 'Tell ' + first(su) + ' the game is cancelled' : 'Tell ' + first(su) + ' the new time',
          due: today, byItem: true, state: logAny[tell] || '', auto: false, note: ev.name + (ev.cancelled ? '' : ': now ' + fmtDate(ev.date) + (isTime(ev.start) ? ', ' + fmtTime(ev.start) : '')), go: 'independent', key: su.key, superseded: false });
      }
      if (!su.student) {
        var who = 'WHO-' + su.key;
        out.push({ id: who + '|' + dayOf(su.from || M.now), item: who, source: 'change', group: 'changes', title: 'Sign-up sheet: “' + su.name + '” isn’t one of your students', due: dayOf(su.from || M.now), byItem: true, state: logAny[who] || '', auto: true,
          autoText: 'the name matches a student', note: ev.name + '. Fix the name on the sheet, or the student’s name in People.', go: 'independent', key: su.key, superseded: false });
      }
    });
    // 2.15.0 (decision 371): the equipment form's flags, each until a later answer (or your change) clears it.
    equipStatus(M).allFlags.forEach(function (f) {
      if (!f.todo) return;
      var item = equipItem(f);
      out.push({ id: item + '|' + today, item: item, source: 'change', group: 'changes', title: f.text.charAt(0).toUpperCase() + f.text.slice(1), due: today, byItem: true, state: logAny[item] || '', auto: true,
        autoText: 'a later answer on the equipment form fixes it', note: '', go: 'independent', key: f.event, superseded: false });
    });
    // 2.114.0 (R-128): footage arrived in a game's folder: look at it (you tick it; one row per game, the tick holds when more files come).
    footageToLook(M).forEach(function (x) {
      var item = footageLookItem(x.event);
      out.push({ id: item + '|' + x.at, item: item, source: 'footage', group: 'changes', title: 'Look at the footage: ' + fmtDate(x.event.date) + ' ' + x.event.name, due: x.at, byItem: true,
        state: logAny[item] || '', auto: false, autoText: '', note: plural(x.count, 'file') + (x.first ? ' · ' + x.first + '’s game' : ''), go: 'footage:' + x.event.key, key: x.event.key, superseded: false });
    });
    // R-155 part 2 (3173): drop-offs the app couldn't place for sure; one row, due the day the oldest was seen; it leaves when each is placed or marked Not a game.
    var toPlace = M.readOnly ? [] : dropToPlace(M);
    if (toPlace.length) {
      var dpItem = dropTodoItem(M), dpDue = toPlace.map(function (x) { return dayOf(x.d.seenAt) || today; }).sort()[0];
      out.push({ id: dpItem + '|' + dpDue, item: dpItem, source: 'drops', group: 'changes', title: 'Drop-offs to place: ' + toPlace.length, due: dpDue > today ? today : dpDue, byItem: true, state: logAny[dpItem] || '', auto: true,
        autoText: 'you place each one or mark it Not a game (Independent › Sign-ups › To place)', note: 'The app couldn’t tell which game they belong to.', go: 'droplace', key: dpItem, superseded: false });
    }
    // 2.51.0 (R-71, 1475): Inventory's problems, each until it's settled (It's fine, Mark missing or Start a repair on the item, a later answer that has it fine, or this tick).
    // Bug-check: only in the active school year (your gear isn't by year; a closed year's To-do doesn't list today's gear).
    if (!str(S['Active School Year']) || str(S['Active School Year']) === M.year) invModel(M).allFlags.forEach(function (f) {
      var item = invTodoItem(f);
      out.push({ id: item + '|' + today, item: item, source: 'change', group: 'changes', title: f.text.charAt(0).toUpperCase() + f.text.slice(1), due: today, byItem: true, state: logAny[item] || '', auto: true,
        autoText: f.code === 'gearCheck' ? 'you check the crew gear on the event' : 'it’s settled in Inventory (It’s fine, Mark missing, Start a repair) or a later answer has it fine', note: f.brk ? f.brk.text : '', go: f.go || ('inventory' + (f.item ? ':' + f.item : '')), key: f.item || f.event, superseded: false });  // 2.72.0: a gear check opens its event
    });
    // 2.27.0 (R-21; your Changes on 777 and 793): import the full Skyward report once a month, and look at any week Skyward hasn't approved.
    var HP = hoursOptions(S), firstMo = (o.started || yr.from).slice(0, 7) > yr.from.slice(0, 7) ? (o.started || yr.from).slice(0, 7) : yr.from.slice(0, 7);
    var skyImports = (db.Imports || []).filter(function (r) { return str(r.Kind) === 'Skyward'; }).map(function (r) { return str(r['Imported At']).slice(0, 10); });
    var hasClock = (db['Skyward Hours'] || []).length > 0 || skyImports.length > 0;
    var firstEnd = (M.shifts || []).filter(function (s) { return s.end && !s.cancelled && !s.event.old && s.date >= yr.from; }).map(function (s) { return s.end.slice(0, 10); }).sort()[0] || '';
    if (hasClock || (M.shifts || []).some(function (s) { return s.end && s.end <= M.now && !s.event.old; })) {
      for (var mo = firstMo; mo <= today.slice(0, 7) && mo <= yr.to.slice(0, 7); mo = nextMonthOf(mo)) {
        var hDue = mo + '-' + ('0' + Math.min(HP.importDay, 28)).slice(-2);
        // 2.55.0 (R-78, 1581): nothing to import before the year's first shift is over: that month's import is due the day after it
        if (firstEnd && hDue <= firstEnd) { if (addDays(firstEnd, 1).slice(0, 7) !== mo) continue; hDue = addDays(firstEnd, 1); }  // bug-check: a first shift on the month's last day leaves it to next month's item
        var hItem = 'HRS-' + mo, hSt = stateOf(hItem, hDue), got = skyImports.some(function (d) { return d >= hDue.slice(0, 8) + '01' && d <= lastDayOf(mo); });
        out.push({ id: hItem + '|' + hDue, item: hItem, source: 'hours', group: 'tasks', title: 'Import the Skyward hours report (Timesheet Weeks, whole year)', due: hDue, state: hSt || (got ? 'auto' : ''), auto: true,
          autoText: 'you import a Skyward report this month', note: '', go: 'hoursimport', key: hItem, superseded: mo < today.slice(0, 7) });  // the full report covers every month: only the latest month's item counts
      }
    }
    if (hasClock && opts.hours !== false) {
      var cw = clockedWeeks(M), unsub = Object.keys(cw).map(function (k) { return cw[k]; }).filter(function (r) { var s = str(r.Status); return s && !/^approved$/i.test(s); });  // QA: the same weeks Crews › Hours › Checks shows
      if (unsub.length) {
        var uItem = 'HRSU-' + hashText(unsub.map(function (r) { return str(r['Student Key']) + str(r['Week Start']) + str(r.Status); }).sort().join(',')).slice(0, 8);
        out.push({ id: uItem + '|' + today, item: uItem, source: 'change', group: 'changes', title: 'Check ' + plural(unsub.length, 'timesheet') + ' not approved in Skyward', due: today, byItem: true, state: logAny[uItem] || '', auto: true,
          autoText: 'a later import shows them approved', note: unsub.slice(0, 3).map(function (r) { var st = M.studentByKey[str(r['Student Key'])]; return (st ? st.name : str(r['Student Key'])) + ' (' + fmtDate(str(r['Week Start']).slice(0, 10)) + ')'; }).join(', ') + (unsub.length > 3 ? '…' : ''), go: 'hourschecks', key: uItem, superseded: false });
      }
    }
    // 2.40.0 (R-52, decisions 1181–1183, 1196): after the rollover, ask each contact for the rolled-over events' dates, and check the head coaches.
    if (!M.readOnly && (db.Settings || []).some(function (x) { return str(x.Setting) === NEW_YEAR_PREFIX + M.year; })) {  // bug-check: not in a closed year (nothing there can be done)
      var rday = rolloverDay(M) || yr.from, nyDue = addDays(rday, 7), ad = askDates(M);
      ad.byContact.forEach(function (g) {
        var item = 'ASKD-' + g.contact.key, names = g.events.map(function (x) { return x.event.name; }), done = !g.open;
        var follow = g.asked && g.open && addDays(g.asked, 14) <= today;
        out.push({ id: item + '|' + nyDue, item: item, source: 'contacts', group: 'newyear', title: 'Ask ' + (g.contact.name || 'your contact') + ' for ' + M.year + ' dates: ' + names.slice(0, 3).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : ''),
          due: nyDue, byItem: true, state: logAny[item] || (done ? 'auto' : ''), auto: true, autoText: 'every event in it is confirmed or cancelled',
          note: done ? '' : (g.asked ? 'Asked ' + fmtDate(g.asked, { weekday: false }) + (follow ? ' · follow up' : '') + ' · ' : '') + g.open + ' of ' + plural(g.events.length, 'event') + ' to confirm', go: 'contacts', key: g.contact.key, contact: g.contact.key, superseded: false });
      });
      if (ad.none.length) {
        var nItem = 'ASKD-NONE-' + M.year, nNames = ad.none.map(function (x) { return x.event.name; });
        out.push({ id: nItem + '|' + nyDue, item: nItem, source: 'contacts', group: 'newyear', title: plural(ad.none.length, 'rolled-over event') + (ad.none.length === 1 ? ' has' : ' have') + ' no contact to ask for dates',
          due: nyDue, byItem: true, state: logAny[nItem] || '', auto: true, autoText: 'each has a contact or is confirmed', note: nNames.slice(0, 4).join(', ') + (nNames.length > 4 ? ' and ' + (nNames.length - 4) + ' more' : ''), go: 'event:' + ad.none[0].event.key, key: nItem, superseded: false });
      }
      // R-109 part 1 (3047): one row for every roll-over copy with no date yet → Find dates for last year's copies. Ticks itself once each
      // has a date (a date set there keeps the copy in Ask for dates until confirmed, 3052); stays, ticked, while any copy began undated.
      var nd = copiesNeedDate(M), ndItem = 'COPYD-' + M.year, ndAny = ad.copies.some(function (x) { return /\bSet the date\./.test(str(x.event.notes).split('\n')[0]); });
      if (nd.length || logAny[ndItem] || ndAny) out.push({ id: ndItem + '|' + nyDue, item: ndItem, source: 'contacts', group: 'newyear', title: nd.length ? plural(nd.length, 'copy', 'copies') + ' from last year still ' + (nd.length === 1 ? 'needs' : 'need') + ' a date' : 'Every copy from last year has a date',
        due: nyDue, byItem: true, state: logAny[ndItem] || (nd.length ? '' : 'auto'), auto: true, autoText: 'every copy from last year has a date', note: nd.slice(0, 3).map(function (x) { return x.event.name; }).join(', ') + (nd.length > 3 ? ' and ' + (nd.length - 3) + ' more' : ''), go: 'copydates', key: ndItem, superseded: false });
      var toCheck = coachesToCheck(M), cItem = 'COACH-' + M.year;
      if (toCheck.length || logAny[cItem] || (M.contacts || []).some(function (c) { return c.active && c.checkEach; })) out.push({ id: cItem + '|' + nyDue, item: cItem, source: 'contacts', group: 'newyear', title: toCheck.length ? 'Check ' + plural(toCheck.length, 'head coach', 'head coaches') + ' for ' + M.year : 'Check the head coaches for ' + M.year,
        due: nyDue, byItem: true, state: logAny[cItem] || (toCheck.length ? '' : 'auto'), auto: true, autoText: 'every contact you check each year is checked for ' + M.year, note: '', go: 'contacts:check', key: cItem, superseded: false });
      // 2.46.0 (R-56, 1342): active sponsors with no ad this year yet.
      var noAd = sponsorsNoAd(M), sItem = 'SPON-' + M.year;
      if (noAd.length || logAny[sItem] || (M.sponsors || []).some(function (sp) { return sp.active; })) out.push({ id: sItem + '|' + nyDue, item: sItem, source: 'contacts', group: 'newyear',
        title: noAd.length ? 'Check ' + plural(noAd.length, 'returning sponsor') + ' for ' + M.year : 'Check returning sponsors for ' + M.year, due: nyDue, byItem: true, state: logAny[sItem] || (noAd.length ? '' : 'auto'), auto: true,
        autoText: 'each active sponsor has an ad this year or is Inactive', note: noAd.slice(0, 4).map(function (sp) { return sp.name; }).join(', ') + (noAd.length > 4 ? ' and ' + (noAd.length - 4) + ' more' : ''), go: 'sponsors:returning', key: sItem, superseded: false });
      // R-138 part 2 (3108): the roll-over reads East's attendance office page again; when it couldn't, type the clerks (ticks itself
      // once the page is read on or after the roll-over; after typing them, you tick it). Only in a year a roll-over started.
      var oRead = str(S[OFFICE_READ_KEY + 'East']).slice(0, 10), oItem = 'OFFICE-EAST-' + M.year, oDay = rolloverDay(M);
      if (oDay) out.push({ id: oItem + '|' + nyDue, item: oItem, source: 'office', group: 'newyear', title: oRead >= oDay ? 'East’s attendance clerks read for ' + M.year : 'Type East’s attendance clerks for ' + M.year,
        due: nyDue, byItem: true, state: logAny[oItem] || (oRead >= oDay ? 'auto' : ''), auto: true, autoText: 'the app read East’s attendance office page after the roll-over',
        note: oRead >= oDay ? '' : 'The app couldn’t read East’s attendance office page: type their addresses (Settings › Crews › Field trip forms › Attendance offices)', go: 'offices', key: oItem, superseded: false });
    }
    // R-166 part 3 (2946): after the roll-over copied the training plan, Draft next year's training (Claude runs only on his press); then
    // Review next year's training draft until Done reviewing. Due a week after the roll-over, or the day before the first training day.
    var tds = M.readOnly ? null : trainDraftState(S, M.year);
    if (tds && tds.state !== 'done' && (M.training || { sessions: [] }).sessions.some(function (s) { return s.year === M.year; })) {
      var tdItem = 'TRNDRAFT-' + M.year, tdDue = addDays(rolloverDay(M) || yr.from, 7), tdFirst = M.events.filter(function (e) { return e.type === 'Training' && !e.cancelled && isDate(e.date) && e.date >= yr.from; }).map(function (e) { return e.date; }).sort()[0];
      if (tdFirst && addDays(tdFirst, -1) < tdDue) tdDue = addDays(tdFirst, -1); if (tdDue < yr.from) tdDue = yr.from;
      var tdLeft = tds.state === 'review' ? tds.cards.filter(function (c) { return !tds.done[c.id]; }).length : 0;
      out.push({ id: tdItem + '|' + tdDue, item: tdItem, source: 'training', group: 'newyear', title: tds.state === 'review' ? 'Review next year’s training draft' : 'Draft next year’s training (Claude, about $1)', due: tdDue, byItem: true,
        state: logAny[tdItem] || '', auto: true, autoText: 'you press Done reviewing', note: tds.state === 'review' ? (tdLeft ? plural(tdLeft, 'change') + ' to apply or skip' : 'every change applied or skipped') : 'Claude reads the plan and this year’s training notes; you apply or skip each change', go: 'training:draft', key: tdItem, superseded: false });
    }
    // 2.13.1 (decision 430): a calendar link that has nothing in this school year may be last year's.
    if (cal && cal.stale && dayOf(cal.at) >= yr.from) {
      var stItem = 'CALYEAR-' + M.year;
      out.push({ id: stItem + '|' + dayOf(cal.at), item: stItem, source: 'change', group: 'changes', title: 'Check your calendar link: no games in ' + M.year + ' yet', due: dayOf(cal.at), byItem: true, state: logAny[stItem] || '', auto: false,
        note: 'If the season has started, the calendar may have a new link (Settings › Independent).', go: 'import', key: stItem, superseded: false });
    }
    M.activeShifts.forEach(function (s) {
      if (!notOver(M, s) || !(M.formMoved && M.formMoved[s.key])) return;
      var n = M.students.filter(function (st) { var a = availability(M, st.key, s.key); return a.source === 'stale' && a.was; }).length;
      if (n) chg('ASK-' + s.key + '-' + str(s.start).slice(0, 16), 'Ask again with the new time: ' + fmtDate(s.date) + ' ' + s.label, plural(n, 'answer') + ' for the old time', 'availforms', s.key);
    });
    var bxe = boxcastExported(M);
    if (Object.keys(bxe).length) boxcastEntries(M, { from: today, to: yr.to }).forEach(function (e) {
      if (bxe[e.key] && bxe[e.key].hash !== boxcastHash(e)) chg('BOXCAST-' + e.key + '-' + boxcastHash(e), 'Update BoxCast: ' + fmtDate(e.date) + ' ' + e.name, 'changed after export', 'boxcast', e.key);
    });
    // 2.19.1 (QA): a broadcast already in BoxCast that was cancelled, or no longer broadcast, needs taking out of BoxCast.
    if (Object.keys(bxe).length) {
      var live = {}; boxcastEntries(M, { from: today, to: yr.to }).forEach(function (e) { live[e.key] = 1; });
      Object.keys(bxe).forEach(function (k) {
        var ev = M.eventByKey[k]; if (live[k] || !ev || !isDate(ev.date) || ev.date < today) return;
        if (ev.cancelled || !ev.broadcast) chg('BOXCAST-' + k + '-gone', 'Remove from BoxCast: ' + fmtDate(ev.date) + ' ' + ev.name, ev.cancelled ? 'cancelled after export' : 'no longer broadcast', 'boxcast', k);
      });
    }
    // Event prep (Setup › Prep templates): ticking here ticks it on the event.
    (db['Prep Tasks'] || []).forEach(function (t) {
      if (str(t['School Year']) && str(t['School Year']) !== M.year) return;
      var ev = M.eventByKey[str(t['Event Key'])]; if (!ev || ev.cancelled) return;
      var due = isDate(str(t['Due Date']).slice(0, 10)) ? str(t['Due Date']).slice(0, 10) : ev.date;  // 2.81.0 (your Change on 1998): no owner
      out.push({ id: 'PREP-' + str(t['Task Key']), item: 'PREP-' + str(t['Task Key']), source: 'prep', group: 'prep', title: fmtDate(ev.date) + ' ' + ev.name + ': ' + str(t.Task), due: due,
        state: bool(t.Done) ? 'done' : '', auto: false, note: '', go: 'event:' + ev.key, key: str(t['Task Key']), superseded: !bool(t.Done) && ev.date < today,
        showFrom: prepShowFrom(M, ev, t) });  // 2.99.0 (R-130 part 2): folded on Today until this day ('' = as now)
    });
    // Hiring steps (Hiring › Overview › To-do), when you show them on Home (decision 265).
    if (opts.HM && o.hiringOnHome && opts.hiring !== false) {
      hiringChecklist(db, opts.HM, opts.hiringFacts || hiringFacts(db, opts.HM)).forEach(function (t) {
        if (!t.due) return;
        out.push({ id: 'HIRE-' + t.id, item: 'HIRE-' + t.id, source: 'hiring', group: 'hiring', title: t.task, due: t.due, state: t.auto ? 'auto' : t.done ? 'done' : '', auto: !!t.auto && t.auto,
          note: t.phase, go: t.payroll ? 'paypaste' : 'hiring', key: t.key, hireId: t.id, superseded: false });  // R-153 (3032): Paste the link
      });
    }
    // 2.55.0 (R-78 part 2, decisions 1586–1594): the audit's new items.
    if (!M.readOnly) {
      // 1586: start the year-end checklist (Jul 15), gone once next school year exists (the rollover)
      var nextYear = (M.season + 1) + '-' + (M.season + 2), yeDue = (M.season + 1) + '-07-15', yeItem = 'YEAREND-' + M.year;
      if (yeDue >= yr.from && yeDue <= yr.to) {
        var rolled = (db['School Years'] || []).some(function (y) { return str(y['School Year']) === nextYear; }), yeSt = stateOf(yeItem, yeDue);
        out.push({ id: yeItem + '|' + yeDue, item: yeItem, source: 'yearend', group: 'tasks', title: 'Start the year-end checklist (graduates, next year’s hires, the rollover to ' + nextYear + ')', due: yeDue,
          state: yeSt || (rolled ? 'auto' : ''), auto: true, autoText: 'next school year is started (the rollover)', note: '', go: 'yearend', key: yeItem, superseded: false });
      }
      // R-161 part 2 (3192): the summer highlights pass, from the day after the last day of classes until every game is Uploaded or No highlights
      var hlDue = highlightPassFrom(M);
      if (hlDue <= today && hlDue >= yr.from && hlDue <= yr.to) {
        var hlP = highlightPass(M), hlItem = 'HLPASS-' + M.year;
        if (hlP.counts.all) {
          var hlRest = highlightPassLine(hlP).split(' · ').slice(1).join(' · ');
          out.push({ id: hlItem + '|' + hlDue, item: hlItem, source: 'hlpass', group: 'tasks', title: 'Summer highlights pass: ' + hlP.counts.done + ' of ' + plural(hlP.counts.all, 'game') + ' done', due: hlDue,
            state: stateOf(hlItem, hlDue) || (hlP.counts.done >= hlP.counts.all ? 'auto' : ''), auto: true, autoText: 'every game has its clips or is marked No highlights',
            note: hlRest || 'Library › Media › Summer highlights pass', go: 'hlpass', key: hlItem, superseded: false });
        }
      }
      // 1587: the new school year checklist's steps (Ask for dates and the coaches have their own items), a week after the rollover or the day before the first training day
      if ((db.Settings || []).some(function (x) { return str(x.Setting) === NEW_YEAR_PREFIX + M.year; })) {
        var nyc = newYearChecklist(M, opts.HM || null, opts.HM ? hiringOnboarding(db, opts.HM, M) : null);
        if (!nyc.hidden) {
          var firstTrain = M.events.filter(function (e) { return e.type === 'Training' && !e.cancelled && !e.tentative && e.date >= yr.from; }).map(function (e) { return e.date; }).sort()[0];
          var nyDue1 = addDays(rolloverDay(M) || yr.from, 7); if (firstTrain && addDays(firstTrain, -1) < nyDue1) nyDue1 = addDays(firstTrain, -1); if (nyDue1 < yr.from) nyDue1 = yr.from;
          nyc.items.forEach(function (x) {
            if (x.id === 'askdates' || x.id === 'coaches' || (x.id === 'hires' && !opts.HM)) return;  // hires needs Hiring's data (Home has it)
            var it = 'NY-' + x.id, st = stateOf(it, nyDue1);
            out.push({ id: it + '|' + nyDue1, item: it, source: 'newyear', group: 'newyear', title: x.title, due: nyDue1, state: st || (x.auto ? 'auto' : x.manual ? 'done' : ''), auto: !!x.auto, autoText: x.auto ? 'the app sees it done' : '',
              note: x.done ? '' : x.note, go: x.id === 'hires' ? 'hiring:onboard' : 'newyear:' + x.id, key: x.id, nyId: x.id, superseded: false });
          });
        }
      }
      // 1588: open seats, a week (To-do Open Seats Days) before a crew shift; gone once every seat is filled
      M.activeShifts.forEach(function (s) {
        if (!notOver(M, s) || shiftStarted(M, s) || s.event.independent || s.event.old || s.event.tentative || s.date < yr.from) return;  // R-169 part 1: not once it has started
        var c = coverage(M, s), it = 'SEATS-' + s.key, due = addDays(s.date, -o.seatDays), st = stateOf(it, due);
        if (!c.open && !st) return;
        out.push({ id: it + '|' + due, item: it, source: 'seats', group: 'tasks', title: (c.open ? 'Fill ' + plural(c.open, 'open seat') : 'Seats filled') + ': ' + fmtDate(s.date) + ' ' + s.label, due: due, state: st || (c.open ? '' : 'auto'), auto: true,
          autoText: 'every seat is filled', note: c.open ? c.filled + ' of ' + c.needed + ' filled' : '', go: 'shift:' + s.key, key: s.key, superseded: false });
      });
      // 1589: an offered independent game nobody has, a week (To-do No Sign-up Days) before; gone once someone signs up or it isn't offered
      M.events.forEach(function (ev) {
        if (!ev.independent || !ev.offered || ev.cancelled || ev.old || ev.tentative || !isDate(ev.date) || ev.date < today || ev.date < yr.from) return;
        var w = gameWho(M, ev), it = 'NOSIGN-' + ev.key, due = addDays(ev.date, -o.signDays), st = stateOf(it, due);
        if (w.state !== 'open' && !st) return;
        out.push({ id: it + '|' + due, item: it, source: 'nosign', group: 'tasks', title: 'Nobody has ' + ev.type + ' ' + fmtDate(ev.date) + ' yet', due: due, state: st || (w.state === 'open' ? '' : 'auto'), auto: true,
          autoText: 'someone signs up, or you stop offering it', note: ev.name, go: 'independent', key: ev.key, superseded: false });
      });
      // Q-104 (his Dec 10 words): the day after an offered game nobody filmed, find another game to offer. Only he ticks it (only he
      // knows when he found one); its tick is read by Item alone, so it stays settled; the game leaves indUnfilmed after 14 days.
      indUnfilmed(M).forEach(function (ev) {
        var it = 'MISSED-' + ev.key, due = addDays(ev.date, 1);
        out.push({ id: it + '|' + due, item: it, source: 'missed', group: 'tasks', title: 'Nobody filmed ' + ev.type + ' ' + fmtDate(ev.date) + ': find another game to offer', due: due, byItem: true,
          state: rowState(newestRow(logRows[it])), auto: false, autoText: '', note: ev.name, go: 'independent', key: ev.key, superseded: false });
      });
      // 1590: ask for the script, 10 days (To-do Script Days) before a crew event whose contact sends one and that has none attached
      M.events.forEach(function (ev) {
        if (ev.independent || ev.cancelled || ev.old || ev.tentative || !isDate(ev.date) || ev.date < today || ev.date < yr.from) return;
        var cs = eventContacts(M, ev, 'files').filter(function (c) { return c.files; }); if (!cs.length) return;
        var has = eventFiles(M, ev).some(function (f) { return f.kind === 'Script'; }), it = 'SCRIPT-' + ev.key, due = addDays(ev.date, -o.scriptDays), st = stateOf(it, due);
        if (has && !st) return;
        out.push({ id: it + '|' + due, item: it, source: 'script', group: 'prep', title: 'Ask ' + cs.map(function (c) { return str(c.name).split(' ')[0]; }).filter(Boolean).join(' and ') + ' for the script: ' + fmtDate(ev.date) + ' ' + ev.name, due: due,
          state: st || (has ? 'auto' : ''), auto: true, autoText: 'a script is attached (Files)', note: '', go: 'event:' + ev.key, key: ev.key, superseded: false });
      });
      // 1591: count Inventory once a year (Aug 1), ticked when every place is counted this school year (active year only, like Inventory's problems)
      if (!str(S['Active School Year']) || str(S['Active School Year']) === M.year) {
        var places = invCountPlaces(M).filter(function (p) { return p.kind !== 'none'; });
        if (places.length) {
          var left = places.filter(function (p) { return !p.thisYear; }).length, icItem = 'INVCOUNT-' + M.year, icSt = stateOf(icItem, yr.from);
          out.push({ id: icItem + '|' + yr.from, item: icItem, source: 'invcount', group: 'tasks', title: left ? 'Count Inventory: ' + plural(left, 'place') + ' not counted this school year' : 'Count Inventory', due: yr.from,
            state: icSt || (left ? '' : 'auto'), auto: true, autoText: 'every place is counted this school year', note: '', go: 'inventory', key: icItem, superseded: false });
        }
      }
      // Q-026 (his Keep, Dec 1, 2026): the monthly backup makes itself, so the old "Back up your data" (1592) is gone; only a failed one
      // shows, while the problem stands (the next backup that works clears it), and only while the switch is on.
      var mbo = monthlyBackupOptions(S);
      if (mbo.on && mbo.problem) {
        var bfItem = 'BACKUPFAIL-' + mbo.problem.day, bfSt = stateOf(bfItem, mbo.problem.day);
        out.push({ id: bfItem + '|' + mbo.problem.day, item: bfItem, source: 'backup', group: 'tasks', title: 'Monthly backup didn’t run on ' + fmtDate(mbo.problem.day, { weekday: false, year: false }) + (mbo.problem.why ? ': ' + mbo.problem.why : ''), due: mbo.problem.day,
          state: bfSt, auto: true, autoText: 'the next monthly backup works', note: '', go: 'backup', key: bfItem, superseded: false });
      }
      // 1594: students who haven't answered for next month's shifts on a form, on the 22nd; gone when everyone answered or the month starts
      for (var am = firstMo; am <= today.slice(0, 7) && am <= yr.to.slice(0, 7); am = nextMonthOf(am)) {
        var aNext = nextMonthOf(am), aDue = am + '-22', asked = M.activeShifts.filter(function (s) { return s.month === aNext && s.end && mapped[s.key] && !s.event.independent; });
        if (!asked.length || aDue < yr.from) continue;
        var silent = M.students.filter(function (st) { return st.active && asked.some(function (s) { return availability(M, st.key, s.key).code === 'R'; }); }).length;
        var aItem = 'NOANS-' + aNext, aSt = stateOf(aItem, aDue);
        if (!silent && !aSt && aDue > today) continue;
        out.push({ id: aItem + '|' + aDue, item: aItem, source: 'noans', group: 'tasks', title: silent ? plural(silent, 'student') + ' haven’t answered for ' + fmtMonth(aNext) : 'Everyone answered for ' + fmtMonth(aNext), due: aDue,
          state: aSt || (silent ? '' : 'auto'), auto: true, autoText: 'everyone answered', note: silent ? 'The reminder email asks them too (Settings › Crews › Availability reminder)' : '', go: 'answers', key: aNext, superseded: today >= aNext + '-01' });
      }
    }
    out.forEach(function (x) {
      if (!x.logDues) x.logDues = !x.byItem && TODO_CARRY.test(str(x.item)) ? (logRows[x.item] || []).map(function (r) { return str(r['Due Date']).slice(0, 10); }).filter(function (d) { return d !== x.due; }) : [];  // B-15: the rows an untick removes too
      x.done = !!x.state; x.overdue = !x.done && x.due < today; x.ws = todoWs(x);
      var evk = /^event:/.test(str(x.go)) ? str(x.go).slice(6) : '';  // 2.20.0 (QA): prep or attendance on an independent game belongs to Independent
      if (x.ws === 'crew' && evk && M.eventByKey[evk] && M.eventByKey[evk].independent) x.ws = 'ind';
    });
    return out;
  }
  /** 2.20.0 (R-26, decision 573): the workspace a To-do item belongs to, from where it opens: hire, ind or crew. */
  var TODO_WS = [['crew', 'Crews'], ['hire', 'Hiring'], ['ind', 'Independent'], ['hours', 'Hours'], ['inv', 'Inventory']];  // 2.51.0 (R-71)
  function todoWs(x) {
    var g = str(x && x.go).split(':')[0];
    if ((x && x.source === 'hiring') || g === 'hiring' || g === 'invites') return 'hire';
    if (x && x.source === 'nosign') return 'ind';  // 2.55.0
    if (g === 'independent' || g === 'indimport' || g === 'newgames' || g === 'footage' || g === 'droplace') return 'ind';  // R-155 part 2: Drop-offs to place  // 2.114.0 (R-128): Look at the footage  // 2.33.0 (R-40)
    if (g === 'inventory' || g === 'gearcheck') return 'inv';  // 2.51.0 (R-71); 2.72.0: the gear check is Inventory's
    if (g === 'backup') return 'crew';
    if (g === 'hourschecks' || g === 'hoursimport') return 'hours';  // 2.27.0 (R-21; 'hours' is Crews › Hours › Report, the crew's)
    return 'crew';
  }
  var TODO_GROUPS = [['changes', 'After a change'], ['newyear', 'New school year'], ['earlier', 'From earlier'], ['tasks', 'This month'], ['attendance', 'Attendance'], ['prep', 'Event prep'], ['trips', 'Field trip forms'], ['hiring', 'Hiring']];
  /** What Home (opts.month) or the weekly email (opts.from, opts.until) shows. Unfinished items from before the view carry over (decision 268)
   * when the view is this month or later; superseded ones (a newer weekly one is due) don't. Returns { groups, items, done, left, overdue }. */
  function todoList(M, opts) {
    opts = opts || {};
    var o = todoOptions(M.settings), today = dayOf(M.now), started = o.started || yearRange(M).from;
    var all = opts.items || todoItems(M, opts), shown = [], wsWant = opts.ws ? [].concat(opts.ws) : null;  // 2.55.0 (R-78): items already made for this M
    if (wsWant) all = all.filter(function (x) { return wsWant.indexOf(x.ws) >= 0; });  // 2.20.0: one workspace's list (Crews › Overview, Independent › Overview)
    var from = opts.month ? opts.month + '-01' : opts.from || today, until = opts.month ? lastDayOf(opts.month) : opts.until || addDays(today, 6);
    var carry = opts.month ? opts.month >= today.slice(0, 7) : true, carryBefore = opts.month ? from : today;
    all.forEach(function (x) {
      if (x.due >= from && x.due <= until) { if ((!opts.month && x.done) || (x.superseded && !x.done)) return; shown.push(x); return; }
      if (carry && !x.done && !x.superseded && x.due < carryBefore && (x.due >= started || ['prep', 'attendance', 'trip', 'office', 'once', 'contacts', 'seats', 'nosign', 'missed', 'script', 'invcount', 'board', 'boardmail', 'deck', 'drops', 'hype', 'hypemail', 'hypedrop'].indexOf(x.source) >= 0)) shown.push(Object.assign({}, x, { carried: true, from: x.due.slice(0, 7) }));
    });
    shown.sort(function (a, b) { return a.due.localeCompare(b.due) || a.title.localeCompare(b.title); });
    // A weekly task never piles up (decision 268): one unfinished line at a time, the next one shows once that's ticked.
    var seen = {};
    shown = shown.filter(function (x) {
      var rolling = x.task && (x.task.repeats === 'Every few weeks' || x.task.repeats === 'Weeks after shifts');
      if (!rolling || x.done) return true;
      if (seen[x.item]) return false; seen[x.item] = 1; return true;
    });
    var gid = function (x) { return opts.month && x.carried ? 'earlier' : x.group; };
    var grouped = function (list) { return TODO_GROUPS.map(function (g) { return { id: g[0], label: g[1], items: list.filter(function (x) { return gid(x) === g[0]; }) }; }).filter(function (g) { return g.items.length; }); };
    var groups = grouped(shown);
    var done = shown.filter(function (x) { return x.done; }).length;
    // 2.20.0 (decision 573): Home groups the list by workspace (Scheduler, Hiring, Independent), each with its own groups.
    var byWs = TODO_WS.map(function (w) { var l = shown.filter(function (x) { return x.ws === w[0]; }), d = l.filter(function (x) { return x.done; }).length;
      return { id: w[0], label: w[1], groups: grouped(l), items: l, done: d, left: l.length - d, overdue: l.filter(function (x) { return x.overdue; }).length }; }).filter(function (w) { return w.items.length; });
    return { groups: groups, items: shown, done: done, left: shown.length - done, overdue: shown.filter(function (x) { return x.overdue; }).length, from: from, until: until, byWs: byWs };
  }

  /* 2.85.0 (R-118 slice 2, decisions 2229–2231, 2240): Today's Needs you. One list from the To-do (todoList's items) and the checks the
   * app sees right now (the old Overview cards, Independent's flags and substitutes, Hours' checks, Inventory's flags), passed in by the
   * page as { id, ws, topic, item, level ('bad'|'warn'), title, due }. The rules that find them stay where they are; this decides
   * what shows once and what counts, so Today, the strips and the workspace buttons always agree.
   *  - A check with an item (EQ-…, SUB-…, an Inventory flag) replaces the To-do item with the same Item (it has the buttons).
   *  - A check with a topic (trips, prep, posting, health, notice) gives way to an open To-do item on that topic shown now
   *    (it has a date and a tick): the same thing never shows twice.
   *  - later: an open To-do item due after today + fold days, in today's month (fold 0 = never). Folded rows don't count.
   *  - count = open rows not folded; byWs = the same count per workspace. Sort: problems and overdue first, then by date, then title. */
  var NEEDS_TOPIC = { trip: 'trips', prep: 'prep' }, NEEDS_GO_TOPIC = { posting: 'posting', health: 'health', notice: 'notice', trips: 'trips' };
  function needsTopic(x) { return NEEDS_TOPIC[x.source] || NEEDS_GO_TOPIC[str(x.go).split(':')[0]] || ''; }
  /** R-159: Needs you's Open roles words, for its seats ([{ open }]): one rule for the page and needsList. */
  function openRolesText(seats) {
    var n = (seats || []).reduce(function (a, s) { return a + (+s.open || 0); }, 0);
    return { title: 'Open roles: ' + n, sub: 'Across ' + plural((seats || []).length, 'upcoming shift') + '. Auto-fill can suggest people.' };
  }
  /* R-169 part 2 (his Nov 13 ask, "a 'this is fine' button"): It's fine on Needs you's eight Crews check rows. One list: Settings ›
   * "Checks Fine: <year>" (Data check's This is fine, decision 1007), ids "needs:<topic>:<key>:<what>" where <key> is a shift key, a month,
   * a student key or "-". needsFineApply drops what is marked fine from attention()'s lists, so the page and the weekly email count the
   * same; something new (another seat, another change, a different count) has a new id and shows the row again, counting only it. */
  var NEEDS_FINE = [['open', 'Open roles'], ['decide', 'Need a decision'], ['signups', 'Need sign-ups'], ['answers', 'Haven’t answered'], ['problems', 'Scheduling problems'], ['posting', 'Not posted yet'], ['notice', 'Changes since posting'], ['trips', 'Field trip forms']];
  function fineHash(s) { var h = 5381; s = str(s); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  /** Every item each check counts now, as { topic: [{ id, n }] } (n: what it adds to the row's number). A change is a hash (no names). */
  function needsFineIds(M, A) {
    var o = {}, k = function (v) { return str(v) || '-'; };
    o.open = (A.openList || []).map(function (x) { return { id: 'needs:open:' + x.shift.key + ':' + x.open, n: x.open }; });
    o.decide = (A.decide || []).map(function (c) { return { id: 'needs:decide:' + k(c.shift) + ':' + k(c.student) + ':' + k(c.role) + ':' + c.kind, n: 1 }; });
    o.signups = (A.signups || []).map(function (x) { return { id: 'needs:signups:' + x.shift.key + ':' + str(x.s.level) + ':' + (+x.s.yes || 0), n: 1 }; });
    o.answers = (A.nonResp || []).map(function (st) { return { id: 'needs:answers:' + st.key, n: 1 }; });
    o.problems = (A.problems || []).map(function (c) { return { id: 'needs:problems:' + k(c.shift || c.month) + ':' + c.kind + ':' + k(c.student) + ':' + k(c.role), n: 1 }; });
    o.posting = []; o.notice = [];
    (A.posting || []).forEach(function (p) {
      if (p.empty) return;  // Q-025: nothing to post, so nothing to mark fine
      if (!p.pubs.length) o.posting.push({ id: 'needs:posting:' + p.month, n: 1, month: p.month });
      else (p.changes || []).forEach(function (c) { o.notice.push({ id: 'needs:notice:' + p.month + ':v' + p.pubs[0].Version + ':' + fineHash(JSON.stringify(c)), n: 1, month: p.month }); });
    });
    o.trips = (A.trips || []).map(function (r) { return { id: 'needs:trips:' + k(r.shift && r.shift.key) + ':' + k(r.school) + ':' + (r.changed ? 'c' : r.withdrawn ? 'w' : 't'), n: 1 }; });
    return o;
  }
  /** attention() without what is marked fine. hidden: [{ topic, label, n, ids }] for each check with something marked fine now. */
  function needsFineApply(M, A, fine) {
    fine = fine || {}; var ids = needsFineIds(M, A), keep = function (t) { var ok = {}; ids[t].forEach(function (x, i) { if (!fine[x.id]) ok[i] = 1; }); return function (x, i) { return !!ok[i]; }; };
    var out = Object.assign({}, A), hidden = [];
    NEEDS_FINE.forEach(function (t) {
      var h = ids[t[0]].filter(function (x) { return fine[x.id]; });
      if (h.length) hidden.push({ topic: t[0], label: t[1], n: h.reduce(function (a, x) { return a + x.n; }, 0), ids: h.map(function (x) { return x.id; }) });
    });
    out.openList = (A.openList || []).filter(keep('open'));
    out.open = out.openList.reduce(function (a, x) { return a + x.open; }, 0); out.openShifts = out.openList.length;
    out.decide = (A.decide || []).filter(keep('decide')); out.signups = (A.signups || []).filter(keep('signups'));
    out.nonResp = (A.nonResp || []).filter(keep('answers')); out.problems = (A.problems || []).filter(keep('problems')); out.trips = (A.trips || []).filter(keep('trips'));
    out.posting = (A.posting || []).map(function (p) {
      if (!p.pubs.length) return fine['needs:posting:' + p.month] ? Object.assign({}, p, { postFine: true }) : p;
      if (!p.changes || !p.changes.length) return p;
      var pre = 'needs:notice:' + p.month + ':v' + p.pubs[0].Version + ':', left = p.changes.filter(function (c) { return !fine[pre + fineHash(JSON.stringify(c))]; });
      return left.length === p.changes.length ? p : Object.assign({}, p, { changes: left, changesFine: p.changes.length - left.length });
    });
    out.fineHidden = hidden;
    return out;
  }
  /** The new Checks Fine value: add or take away ids, and drop needs: ids whose item is gone (a shift over or deleted, a past month,
   * a student no longer active), so the list stays short. Data check's own ids are never touched. */
  function needsFineValue(M, add, remove) {
    var o = checksFine(M.settings, M.year), month = dayOf(M.now).slice(0, 7);
    Object.keys(o).forEach(function (id) {
      if (id.indexOf('needs:') !== 0) return;
      var key = id.split(':')[2] || '-', sh = M.shiftByKey[key], st = M.studentByKey ? M.studentByKey[key] : null;
      var gone = key === '-' ? false : /^\d{4}-\d{2}$/.test(key) ? key < month : sh ? !notOver(M, sh) : st ? !st.active : true;
      if (gone) delete o[id];
    });
    (add || []).forEach(function (id) { if (str(id)) o[str(id)] = 1; });
    (remove || []).forEach(function (id) { delete o[str(id)]; });
    var a = Object.keys(o).sort(); return a.length ? JSON.stringify(a) : '';
  }
  function needsList(todo, checks, opts) {
    opts = opts || {};
    var today = str(opts.today).slice(0, 10), fold = +opts.fold || 0, cut = fold && opts.thisMonth ? addDays(today, fold) : '', rows = [];
    var items = (todo || []).filter(function (x) { return x && !x.superseded; }), list = checks || [];
    // 2.99.0 (R-130 part 2, 2530): a prep task with Show from folds until that day instead (earlier or later than the fold), even when the fold is 0.
    var later = function (x) { return !x.done && (x.showFrom ? !!opts.thisMonth && x.showFrom > today : !!cut && x.due > cut); };
    var topics = {}; items.forEach(function (x) { var t = needsTopic(x); if (t && !x.done && !later(x)) topics[t] = true; });
    var byItem = {}; list.forEach(function (c) { if (c.item) byItem[str(c.item)] = true; });
    // R-159 (Nov 13): a check that counts seats (Open roles) doesn't count a shift whose own "Fill N open seats" To-do row shows now.
    var seatRow = {}; items.forEach(function (x) { if (x.source === 'seats' && !x.done && !later(x)) seatRow[str(x.key)] = true; });
    list.forEach(function (c) {
      if (c.topic && topics[c.topic]) return;
      if (c.seats && c.seats.length) {
        var left = c.seats.filter(function (s) { return !seatRow[str(s.key)]; });
        if (!left.length) return;
        if (left.length < c.seats.length) {
          var tx = openRolesText(left);
          c = Object.assign({}, c, { title: tx.title, sub: tx.sub, due: left[0].due || c.due, btn: left[0].btn || c.btn, seats: left });
        }
      }
      rows.push({ id: str(c.id), kind: 'check', ws: c.ws, level: c.level === 'bad' ? 'bad' : 'warn', title: str(c.title), due: str(c.due || today).slice(0, 10), done: false, later: false, overdue: false, check: c });
    });
    items.forEach(function (x) {
      if (byItem[str(x.item)]) return;
      rows.push({ id: str(x.id), kind: 'todo', ws: x.ws, level: x.overdue ? 'bad' : 'warn', title: str(x.title), due: x.due, done: !!x.done, later: later(x), overdue: !!x.overdue, todo: x });
    });
    // 2.85.0 (decision 2254): problems first; within red and within amber, what the app sees now comes before To-do items, then by date.
    var rank = function (r) { return r.done ? 6 : r.later ? 5 : (r.level === 'bad' ? 0 : 2) + (r.kind === 'todo' ? 1 : 0); };
    rows.sort(function (a, b) { return rank(a) - rank(b) || a.due.localeCompare(b.due) || a.title.localeCompare(b.title); });
    var open = rows.filter(function (r) { return !r.done && !r.later; }), byWs = {};
    TODO_WS.forEach(function (w) { byWs[w[0]] = open.filter(function (r) { return r.ws === w[0]; }).length; });
    return { rows: rows, open: open, later: rows.filter(function (r) { return r.later; }), done: rows.filter(function (r) { return r.done; }), count: open.length, byWs: byWs };
  }

  /* R-130 part 1 (decisions 2475–2481): Needs you's open rows of one kind fold under one heading. Only To-do rows group (what the
   * app sees right now stays a row of its own); a kind with one row stays a row. Event prep (prep tasks, sponsor ads, the board,
   * printing and asking for the run of show) groups by its event; attendance, field trip forms and hiring steps by their kind.
   * A group takes the place of its most urgent row (rows come in needsList's order). opts.events: M.eventByKey, for the heading.
   * Returns [{ row } | { group: { id, label, ws, rows, count, overdue } }] in order. */
  var NEEDS_KIND = { attendance: 'Attendance', trip: 'Field trip forms', hiring: 'Hiring steps' }, NEEDS_PREP = ['prep', 'sponsor', 'board', 'boardmail', 'deck', 'rosprint', 'script'];  // R-96: the button email sits with its event's other prep rows
  function needsGroupOf(r) {
    if (!r || r.kind !== 'todo' || !r.todo) return '';
    var x = r.todo, s = str(x.source), go = str(x.go);
    if (NEEDS_KIND[s]) return 'k:' + s;
    if (NEEDS_PREP.indexOf(s) < 0) return '';
    if (s === 'board' && go.indexOf('boards:') === 0) return '';  // the recurring buttons belong to a board, not to one game
    var ev = s === 'prep' ? (go.indexOf('event:') === 0 ? go.slice(6) : '') : str(x.key);
    return ev ? 'ev:' + ev : '';
  }
  function needsGroups(open, opts) {
    opts = opts || {}; var evs = opts.events || {}, by = {}, out = [];
    (open || []).forEach(function (r) { var g = needsGroupOf(r); if (g) (by[g] = by[g] || []).push(r); });
    (open || []).forEach(function (r) {
      var g = needsGroupOf(r), rows = g ? by[g] : null;
      if (!rows || rows.length < 2) { out.push({ row: r }); return; }
      if (rows[0] !== r) return;  // drawn with its group, at the first (most urgent) row's place
      var ev = g.indexOf('ev:') === 0 ? evs[g.slice(3)] : null;
      var label = ev ? 'Prep for ' + fmtDate(ev.date) + ' ' + str(ev.name) : g.indexOf('ev:') === 0 ? 'Prep for one event' : NEEDS_KIND[g.slice(2)];
      out.push({ group: { id: g, label: label, ws: rows[0].ws, rows: rows, count: rows.length, overdue: rows.filter(function (x) { return x.overdue; }).length } });
    });
    return out;
  }