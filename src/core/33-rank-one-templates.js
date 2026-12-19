/* PiRaiders Core, part 33: coaches from Rank One (R-60), the description templates (R-85). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- 2.61.0 (R-60, decisions 1708, 1727–): coaches from the district's Rank One athletics site, read by code (no AI).
   * The server fetches the pages (gas/Imports.gs › apiContactsRankOne); these read them, so the tests use saved pages.
   * Contacts page → each school's id; a school's sport list → its sports (under Men's, Women's or Combined Sports); one staff list per sport.
   * Only your sports come in: a Rank One sport becomes one of your event types (Setup › Event types and Independent › Setup › Sports). */
  var RANKONE_SITE_KEY = 'Rank One Site', RANKONE_SITE = 'https://sports.example.invalid';
  function rankOneSite(S) { var v = str((S || {})[RANKONE_SITE_KEY]).replace(/\/+$/, ''); return /^https:\/\/[a-z0-9.-]+\.rankone\.com$/i.test(v) ? v : RANKONE_SITE; }
  function htmlText(s) {
    return str(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&rsquo;|&lsquo;/g, '’').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  }
  /** The Contacts page's school picker: [{ id, name }]. */
  function rankOneSchools(html) {
    var out = [], seen = {}, re = /<option[^>]*value="([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"[^>]*>([\s\S]*?)<\/option>/gi, m;
    while ((m = re.exec(str(html)))) { var id = m[1].toLowerCase(); if (!seen[id]) { seen[id] = 1; out.push({ id: id, name: htmlText(m[2]) }); } }
    return out;
  }
  /** A school's sport list: [{ id, name, gender: Men|Women|Combined|'' }], from the headings each link sits under. */
  function rankOneSports(html, schoolId) {
    html = str(html);
    var head = function (w) { return new RegExp('\\b' + w + "(?:'|&#39;|&#x27;|&rsquo;|’)s Sports", 'gi'); };
    // B-06: every place each heading appears, and a link takes the nearest one above it (was: only the first, so the words in a menu or the
    // page's first line counted as the heading and every sport below took the last of them)
    var marks = [];
    [['Men', head('Men')], ['Women', head('Women')], ['Combined', /Combined Sports/gi]].forEach(function (x) { var hm; while ((hm = x[1].exec(html))) marks.push([x[0], hm.index]); });
    marks.sort(function (a, b) { return a[1] - b[1]; });
    var out = [], seen = {}, esc = str(schoolId).replace(/[^0-9a-f-]/gi, ''), re = new RegExp('<a[^>]*href="/Website/Sports/' + esc + '/(\\d+)"[^>]*>([\\s\\S]*?)</a>', 'gi'), m;
    while ((m = re.exec(html))) {
      if (seen[m[1]]) continue; seen[m[1]] = 1;
      var g = '', at = m.index; marks.forEach(function (x) { if (at > x[1]) g = x[0]; });
      var name = htmlText(m[2]); if (name) out.push({ id: m[1], name: name, gender: g });
    }
    return out;
  }
  /** One sport's staff list (the GetContactsGrid answer): [{ name, position, phone, email }]. */
  function rankOneStaff(html) {
    var out = [];
    (str(html).match(/<li[^>]*class="[^"]*listAthleticsAdmin[^"]*"[\s\S]*?<\/li>/gi) || []).forEach(function (li) {
      var cell = function (n) { var m = new RegExp('id="contact' + n + '"[^>]*>([\\s\\S]*?)</div>', 'i').exec(li); return m ? htmlText(m[1]) : ''; };
      var mail = /href="mailto:([^"?]+)/i.exec(li), phone = cell(3);
      out.push({ name: cell(1), position: cell(2), phone: /unavailable/i.test(phone) ? '' : fmtPhone(phone), email: mail ? htmlText(mail[1]).toLowerCase() : '' });
    });
    return out.filter(function (p) { return p.name; });
  }
  /** "9724294000" → "(972) 429-4000"; anything else as written (an extension stays). */
  function fmtPhone(v) {
    var s = str(v), d = s.replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    return d.length === 10 && !/x|ext/i.test(s) ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : s;
  }
  /** Is this staff member the sport's head coach? 2 = a head title ("Head Coach", "Head Girls Soccer", "Athletic Coordinator / Head Football");
   * 1 = the campus athletic coordinator (counts only when nobody on the list has a head title); 0 = not. Never "Assistant Head …",
   * a JV, freshman or sub-varsity head, a trainer, or an offensive, defensive or special teams coordinator (2.61.0 bug-check). */
  function rankOneHead(position) {
    var p = str(position);
    if (/\b(jv|junior varsity|freshman|9th|sub[- ]?varsity|trainer)\b/i.test(p)) return 0;
    if (/\bhead\b/i.test(p) && !/\bassistant head\b/i.test(p) && !/^assistant\b(?![^/]*\/\s*head)/i.test(p)) return 2;
    if (/\bathletic coordinator\b/i.test(p) && !/assistant/i.test(p)) return 1;
    return 0;
  }
  /** Which of your event types a Rank One sport is (types = { norm name: { name } }). "Basketball" under Men's Sports is Men's Basketball;
   * a Combined sport ("Golf") is each of Men's Golf and Women's Golf you have, or Golf; "Tennis Fall" is Tennis; & and "and" are the same.
   * Returns [type names] (none: not one of your sports). */
  function rankOneTypes(sport, gender, types) {
    var base = str(sport).replace(/\s+(fall|spring|winter)$/i, '').trim(), key = function (x) { return norm(x).replace(/&/g, ' and ').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(); };
    var have = {}; Object.keys(types || {}).forEach(function (k) { var t = types[k]; have[key(t.name || k)] = t.name || k; });
    var pick = function (n) { return have[key(n)] || ''; }, out = [];
    var add = function (n) { var t = pick(n); if (t && out.indexOf(t) < 0) out.push(t); };
    if (gender === 'Men' || gender === 'Women') { add((gender === 'Men' ? "Men's " : "Women's ") + base); add((gender === 'Men' ? 'Boys ' : 'Girls ') + base); if (!out.length) add(base); }
    else { add(base); if (!out.length) { add("Men's " + base); add("Women's " + base); add('Boys ' + base); add('Girls ' + base); } }
    return out;
  }
  /** Your school for a Rank One school name: by Setup › Field trips › Campuses (Wylie East High School is East), else by name. '' when none. */
  function rankOneSchool(name, campuses, schools) {
    var n = norm(name), hit = (campuses || []).filter(function (c) { return norm(c['Campus Name']) === n; })[0];
    if (hit) return str(hit.School);
    var bare = ' ' + n.replace(/\b(high school|school|hs)\b/g, ' ').replace(/\s+/g, ' ') + ' ';
    var w = (schools || []).filter(function (s) { return norm(s) && norm(s) !== 'high' && bare.indexOf(' ' + norm(s) + ' ') >= 0; })[0];
    if (w) return w;
    return (schools || []).filter(function (s) { return norm(s) === 'high'; })[0] && /^wylie high school$/.test(n) ? (schools || []).filter(function (s) { return norm(s) === 'high'; })[0] : '';
  }
  /** The read pages as the contacts file's rows (CONTACT_FILE_HEADERS), for the usual Update contacts check screen.
   * read = [{ school, site, sports: [{ name, gender, staff: [...] }] }]. Returns { grid, gaps (⚑ lines), notYours (sport names), staff, coaches }. */
  function rankOneGrid(read, types, site) {
    var rows = [], gaps = [], notYours = [], seen = {}, staff = 0, assist = {};
    (read || []).forEach(function (s) {
      var bySport = {};
      (s.sports || []).forEach(function (sp) {
        var ts = rankOneTypes(sp.name, sp.gender, types); staff += (sp.staff || []).length;
        if (!ts.length) { var nm = (sp.gender && sp.gender !== 'Combined' ? sp.gender + "'s " : '') + sp.name; if (notYours.indexOf(nm) < 0) notYours.push(nm); return; }
        var list = sp.staff || [], top = list.some(function (p) { return rankOneHead(p.position) === 2; }) ? 2 : 1;  // the coordinator only when nobody has a head title
        ts.forEach(function (t) { var b = bySport[t] = bySport[t] || { heads: 0, any: 0, names: [] };
          list.forEach(function (p) {
            b.any++; var head = rankOneHead(p.position) === top;
            if (!head && !rankOneAssistant(p.position)) return;  // Q-024: varsity assistants come in too, never JV or freshman staff
            var k = s.school + '|' + t + '|' + norm(p.name), ak = s.school + '|' + t;
            if (!head) { if (seen[k] || seen['a|' + k]) return; seen['a|' + k] = 1; (assist[ak] = assist[ak] || []).push([p.name, 'Assistant coach', s.school, p.email, p.phone, t, '', 'No', 'No', 'No', (site || RANKONE_SITE) + ' (' + sp.name + ')', /^assistant coach$/i.test(p.position) ? '' : 'Listed as "' + p.position + '"']); return; }
            if (seen[k]) return; seen[k] = 1;  // the same coach on "Tennis Fall" and "Tennis"
            // bug-check: listed as an assistant on one page and head coach on another: the head coach wins
            if (seen['a|' + k]) assist[ak] = (assist[ak] || []).filter(function (a) { return norm(a[0]) !== norm(p.name); });
            b.heads++; b.names.push(p.name);
            rows.push([p.name, 'Head coach', s.school, p.email, p.phone, t, '', 'Yes', 'No', 'Yes', (site || RANKONE_SITE) + ' (' + sp.name + ')', /^head coach$/i.test(p.position) ? '' : 'Listed as "' + p.position + '"']);
          }); });
      });
      Object.keys(bySport).sort().forEach(function (t) {
        if (!bySport[t].heads) gaps.push(s.school + ' ' + t + ': ' + (bySport[t].any ? 'nobody is labelled head coach on Rank One' : 'no staff listed on Rank One') + '. Add them by hand.');
        else if (bySport[t].names.length > 1) gaps.push(s.school + ' ' + t + ': ' + bySport[t].names.join(' and ') + ' are both listed as head coach on Rank One. Untick the one who isn’t.');  // 2.61.0 bug-check: one replaces last year's, the other stays
      });
    });
    // Q-024: each sport's assistants right after its head coach (a sport with no head coach listed: its assistants at the end)
    var out = [], nAssist = 0, gk = function (r) { return r[2] + '|' + r[5]; };
    rows.forEach(function (r, i) { out.push(r); var k = gk(r); if (rows[i + 1] && gk(rows[i + 1]) === k) return; (assist[k] || []).forEach(function (a) { out.push(a); nAssist++; }); delete assist[k]; });
    Object.keys(assist).forEach(function (k) { assist[k].forEach(function (a) { out.push(a); nAssist++; }); });
    return { grid: [CONTACT_FILE_HEADERS].concat(out), gaps: gaps, notYours: notYours, staff: staff, coaches: rows.length, assistants: nAssist };
  }
  /** Q-024: a varsity assistant on a sport's Rank One staff list: "Assistant Coach", "Varsity Assistant", "Assistant Head Coach", an offensive,
   * defensive or special teams coordinator. Never JV, freshman or sub-varsity staff, a trainer, a head coach or the campus athletic coordinator. */
  function rankOneAssistant(position) {
    var p = str(position);
    if (!p || /\b(jv\d*|junior varsity|freshm[ae]n|frosh|9th|10th|sophomore|sub[- ]?varsity|[abc][- ]team|reserve|middle school|junior high|trainer|athletic coordinator|director|principal|secretary)\b/i.test(p) || rankOneHead(p) === 2) return false;  // bug-check: JV2, Frosh, Sophomore, C Team
    return /\bassistant\b/i.test(p) || /\b(offensive|defensive|special teams|recruiting)\b.*\bcoordinator\b/i.test(p);
  }

  /* ---- 2.61.0 (R-85, decision 1710 with your Change): templates instead of AI. */
  var BOX_DESC_KEY = 'BoxCast Description Template', BOX_DESC_DEFAULT = '{event} · {notes}';
  function boxDescTemplate(S) { var v = str((S || {})[BOX_DESC_KEY]); return v || BOX_DESC_DEFAULT; }
  /** An event's BoxCast description: what you typed in Broadcast description; else, when it has notes, the template filled in (no sponsor);
   * no notes, no description. A student's name in the notes stops it (the description is public). Returns { text, from: typed|notes|'', why }. */
  function boxDescription(M, e) {
    var typed = str(e.description); if (typed) return { text: typed, from: 'typed', why: '' };
    var notes = cleanText(str(e.notes)).replace(/\s*\n\s*/g, ' '); if (!notes) return { text: '', from: '', why: '' };
    var hit = boxStudentIn(M, notes); if (hit) return { text: '', from: '', why: 'The notes name a student, so no description is made from them. Type one in the event’s Broadcast description.' };
    // 2.61.0 bug-check: the description is public: notes with a phone number, an email or a web address make none
    if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(notes) || /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(notes) || /\bhttps?:\/\/|\bwww\./i.test(notes)) return { text: '', from: '', why: 'The notes have a phone number, an email or a web address, so no description is made from them. Type one in the event’s Broadcast description.' };
    var camp = ((M.db && M.db.Campuses) || []).filter(function (c) { return norm(c.School) === norm(e.home); })[0];
    var vars = { event: e.name, home: camp ? str(camp['Campus Name']) : str(e.home), school: str(e.home), opponent: str(e.away), venue: str(e.venue), date: e.date ? fmtDate(e.date) : '', notes: notes };
    // B-06: no "vs" or "versus" beside a word that comes out empty (an event with no opponent, or a word it doesn't know), on either side,
    // at the start or the end; your own notes are never touched (was: done after filling in, so a "vs." ending your notes went too)
    var blank = function (k) { return !str(Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : ''); };
    var tpl = boxDescTemplate(M.settings)
      .replace(/\b(?:vs\.?|versus)\s*(\{(\w+)\})/gi, function (all, ph, k) { return blank(k) ? ph : all; })
      .replace(/(\{(\w+)\})\s*\b(?:vs\.?|versus)(?!\w)/gi, function (all, ph, k) { return blank(k) ? ph : all; });
    var t = fillMsg(tpl, vars).replace(/\{\w+\}/g, '')  // a word it doesn't know ({sponsor}) is left out
      .replace(/\s*([·|,:–-])(\s*[·|,:–-])+/g, ' $1')  // no doubled separators
      .replace(/\s+/g, ' ').replace(/^[\s·|,:–-]+|[\s·|,:–-]+$/g, '').trim();
    return { text: t.slice(0, 1000), from: 'notes', why: '' };
  }
  function boxStudentIn(M, text) {
    var w = function (x) { return fold(x).replace(/'s\b/g, '').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim(); }, t = ' ' + w(text) + ' ';  // 2.61.1: accents folded, "Ivanov's" = Ivanov
    var has = function (p) { return p && t.indexOf(' ' + p + ' ') >= 0; };
    return (M.students || []).filter(function (s) {
      var f = w(s.firstName), l = w(s.last).replace(/\s+(jr|sr|ii|iii|iv)$/, ''), sn = w(s.name), snFirst = sn.split(' ')[0];
      return (f && l && l.length > 1 && has(f + ' ' + l)) || (snFirst && l && l.length > 1 && has(snFirst + ' ' + l)) || (sn && sn.indexOf(' ') > 0 && has(sn)) || (snFirst && l.length === 1 && has(snFirst + ' ' + l));  // "Lily Ivanov", "Lily I."
    })[0] || null;
  }
  /** The change notice's {changes} and {events} (decision 1710): "3 changes" and the events they're on, by date ("High vs Sachse (Fri Oct 9)"), up to 3 then "and 2 more". */
  function noticeWords(M, diff) {
    var seen = {}, evs = [];
    (diff || []).forEach(function (d) {
      var sh = M.shiftByKey && M.shiftByKey[d.shift], ev = sh && sh.event, name = ev ? ev.name : str(d.label).replace(/\s*·.*$/, ''), date = (ev && ev.date) || dayOf(str(d.date));
      var k = ev ? ev.key : name + '|' + date; if (!name || seen[k]) return; seen[k] = 1; evs.push({ name: name, date: date });
    });
    evs.sort(function (a, b) { return str(a.date).localeCompare(str(b.date)); });
    var list = evs.map(function (x) { return x.name + (x.date ? ' (' + fmtDate(x.date) + ')' : ''); });
    var shown = list.length > 3 ? list.slice(0, 3).join(', ') + ' and ' + (list.length - 3) + ' more' : list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list.join('');
    var n = (diff || []).length;
    return { n: n, changes: plural(n, 'change'), events: shown || 'the schedule' };
  }
