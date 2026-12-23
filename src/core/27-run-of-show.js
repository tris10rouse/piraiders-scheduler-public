/* PiRaiders Core, part 27: run of show and game media (R-35). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.120.0: the front page (R-148, decisions 2866–2874): ROS_FRONT_KEY, rosFront, rosFrontFit; runOfShowHtml prints it as page 1. */
  /* 2.81.0: Template on screen (1961); rosAppPdfs, rosPrintDue, rosPrintEmail (1966, R-112); call rows stay put (1976); the code reader of timelines is gone (1971). */
  /* ---- 2.39.0 (R-35, decisions 1099–1130): run of show and game media.
   * The PiRaiders run of show skill reads a school's AV sheet and script and writes a rundown file (RUNDOWN_HEADERS); you drop it on the event
   * (Kind Rundown, its rows kept in Event Files › Data). The app adds the key times, the crew and the media and draws the run of show in Look v2 (2.105.0; v1 before)
   * (runOfShow → runOfShowHtml): one page, the same every time (1099, 1109, 1122). Media files (Kind Media, 1113–1114) are numbered in play order
   * (Next game and its On the TriCaster tick are gone: Q-027 part 1a). Ad copy prints in
   * Courier New 12 pt, double-spaced (1128–1130). */
  var ROS_LOOK = 'Look v2';  // 2.105.0 (R-123 part 1, your OK on the proposal, 2614–2620): Look v1 was 1109's
  var RUNDOWN_HEADERS = ['Section', 'Clock', 'Time', 'Segment', 'Display', 'Audio', 'Length', 'Media', 'Notes', 'Check'];
  var ROS_SECTIONS = ['Pregame', '1st Quarter', '2nd Quarter', 'Halftime', '3rd Quarter', '4th Quarter', 'Postgame'];
  var PLAYS_AS = ['Video', 'Graphic', 'Read', 'Audio'];  // 2.46.0 (R-56, 1333): Read = ad copy with no file. 2.64.0 (1816): Audio = a sound file you play (MTP's music cues)
  var MEDIA_FOLDER = 'Media', NEXT_GAME_FOLDER = 'Next game', NEXT_GAME_ID_KEY = 'Next Game Folder ID', NEXT_GAME_PREFIX = 'Next Game: ';
  var ROS_MADE_NOTE = 'Made by the app';
  /** A section name the way the run of show writes it ("1st qtr", "Q1", "half time" → the standard words); anything else as written. */
  function rosSection(v) {
    var s = fileText(v), n0 = norm(s).replace(/[^a-z0-9 ]/g, ''), n = n0.replace(/^end of (the )?/, '');  // 2.39.1 bug-check: "End of 1st Q", "End of half"
    if (!n) return 'Pregame';
    if (n !== n0 && /^([1-4](st|nd|rd|th)|first|second|third|fourth)$/.test(n)) n += ' quarter';  // "End of 4th"
    if (/^(pre ?game|pre)( show)?$/.test(n)) return 'Pregame';
    if (/^(half ?time( show)?|half|ht)$/.test(n)) return 'Halftime';
    if (/^(post ?game|post)( show)?$/.test(n)) return 'Postgame';
    var q = /^(?:q ?([1-4])|([1-4])(?:st|nd|rd|th)? ?(?:quarter|qtr|q)|(first|second|third|fourth) ?(?:quarter|qtr)|(?:quarter|qtr) ?([1-4]))$/.exec(n);
    if (q) { var k = q[1] || q[2] || q[4] || { first: '1', second: '2', third: '3', fourth: '4' }[q[3]]; return ROS_SECTIONS[+k + (+k > 2 ? 1 : 0)]; }
    return s.slice(0, 40);
  }
  /** A rundown file's text → { rows: [{ section, clock, time, seg, display, audio, len, media, notes, check }], info, problems }.
   * Columns are read by their heading (any order; extra columns ignored). A row whose Section is "Info" is the source line (where it came from). */
  function rundownParse(text) {
    text = str(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    var cells = parseCells(text, true); if (cells === null) cells = parseCells(text, false);
    var out = { rows: [], info: '', problems: [] };
    if (!cells || !cells.length) { out.problems.push('The file is empty.'); return out; }
    var head = cells[0].map(function (h) { return norm(h).replace(/[^a-z]/g, ''); }), col = {};
    RUNDOWN_HEADERS.forEach(function (h) { var i = head.indexOf(norm(h)); if (i >= 0) col[h] = i; });
    if (col.Segment === undefined) { out.problems.push(cells[0].length === 1 && /;/.test(cells[0][0]) ? 'This file uses semicolons between columns. Save it as a comma-separated .csv, or ask Claude for the file again.' : 'This isn’t a rundown file: it has no Segment column. Ask Claude for the PiRaiders run of show rundown file.'); return out; }
    var cell = function (r, h) { return col[h] === undefined ? '' : fileText(r[col[h]]).slice(0, h === 'Notes' || h === 'Check' ? 300 : 120); };  // kept as JSON in Event Files › Data (the Sheet's own guard covers its cells)
    cells.slice(1).forEach(function (r) {
      var sec = cell(r, 'Section');
      if (norm(sec) === 'info') { out.info = (out.info ? out.info + ' ' : '') + cell(r, 'Segment'); return; }
      var seg = cell(r, 'Segment'); if (!seg) return;
      if (out.rows.length >= 120) { out.cut = (out.cut || 0) + 1; return; }
      var secN = rosSection(sec), clock = cell(r, 'Clock');
      if (/Quarter$/.test(secN) && /^0?0:00$/.test(clock)) clock = 'End';  // the sheets' "0:00" under a quarter is its end
      out.rows.push({ section: secN, clock: clock, time: cell(r, 'Time'), seg: seg, display: rosWord(cell(r, 'Display'), ['Logo', 'Live', 'Video', 'Graphic']),
        audio: cell(r, 'Audio'), len: cell(r, 'Length'), media: cell(r, 'Media'), notes: cell(r, 'Notes'), check: cell(r, 'Check') });
    });
    if (!out.rows.length) out.problems.push('The file has no segments.');
    if (out.cut) out.problems.push('Only the first 120 segments were read (' + out.cut + ' more left out).');
    out.info = out.info.slice(0, 200);
    return out;
  }
  /** "video" → "Video", "GFX" → "Graphic", "WEHS Logo" → "Logo"; anything else as written. */
  function rosWord(v, words) {
    var n = norm(v);
    if (/\b(gfx|graphic|graphics|slide|still)\b/.test(n)) return 'Graphic';
    if (/\b(video|vt|vid|clip)\b/.test(n)) return 'Video';
    if (/\blogo\b/.test(n)) return 'Logo';
    if (/\blive\b/.test(n)) return 'Live';
    for (var i = 0; i < words.length; i++) if (norm(words[i]) === n) return words[i];
    return str(v);
  }
  /** Does this row play something from the TriCaster (a video or a graphic)? */
  function rosRolls(r) { return r && (r.display === 'Video' || r.display === 'Graphic' || !!str(r.media)); }
  /** The event's rundown: the newest Kind Rundown row with rows in Data. { row, version, rd: rundownParse-shaped, cleared: { checkId: true } } or null. */
  function eventRundown(M, ev) {
    if (!ev) return null;
    var best = null, readable = function (r) { try { var d = JSON.parse(str(r.Data) || 'null'); return !!(d && d.rows && d.rows.length); } catch (e) { return false; } };
    (fileIndex(M).by[ev.key] || []).forEach(function (x) {
      var r = x.r;
      if (fileKind(r.Kind) !== 'Rundown' || !readable(r)) return;  // bug-check: a Rundown row with no rows never wins
      var v = num(r.Version) || 1;
      if (!best || v > best.version || (v === best.version && str(r['Added At']) > str(best.row['Added At']))) best = { row: r, version: v };
    });
    if (!best) return null;
    var rd = null; try { rd = JSON.parse(str(best.row.Data) || 'null'); } catch (e) { rd = null; }
    if (!rd || !rd.rows) rd = { rows: [], info: '', problems: ['The rundown’s rows couldn’t be read. Drop the file on the event again.'] };
    var cleared = {}; try { (JSON.parse(str(best.row['Checks Cleared']) || '[]') || []).forEach(function (k) { cleared[str(k)] = true; }); } catch (e) { cleared = {}; }
    return { row: best.row, key: str(best.row['File Key']), version: best.version, rd: rd, cleared: cleared };
  }
  /** The next version number for an event's rundown (a newer school sheet makes v2, decision 1108). */
  function rundownNextVersion(M, ev) { var r = eventRundown(M, ev); return r ? r.version + 1 : 1; }
  /** The Data cell for a parsed rundown (kept small: at most 120 rows). */
  function rundownData(rd) {
    var rows = (rd.rows || []).slice(0, 120), probs = (rd.problems || []).slice(0, 5), start = isTime(str(rd.start)) ? str(rd.start) : '';
    var out = function () { var o = { rows: rows, info: str(rd.info), problems: probs }; if (start) o.start = start; return JSON.stringify(o); };  // 2.74.0 (1958): the start the times were written for  // verification: the 120-row note travels with the rows
    var t = out(); if (t.length <= RUNDOWN_DATA_MAX) return t;
    rows = rows.map(function (r) { return Object.assign({}, r, { notes: str(r.notes).slice(0, 120), check: str(r.check).slice(0, 160) }); }); t = out();  // 2.39.1 bug-check: one Sheet cell holds it
    if (t.length > RUNDOWN_DATA_MAX) { var all = rows.length; while (rows.length > 1 && out().length > RUNDOWN_DATA_MAX - 120) rows.pop(); probs = probs.concat(['Only the first ' + rows.length + ' of ' + all + ' segments fit in the Sheet.']).slice(-6); t = out(); }
    else { probs = probs.concat(['Long notes were cut short to fit in the Sheet.']).slice(-6); t = out(); }
    if (rd.problems) rd.problems = probs;  // the check screen shows it
    return t;
  }
  var RUNDOWN_DATA_MAX = 45000;
  /** A check's id: stays the same while its words do. */
  function rosCheckId(text) { return 'c' + hashText(norm(text)).slice(0, 10); }
  /** A football game's own and its group's stills, videos and slideshows on its playback systems (Media Router) that its Media files don't have:
   * the run of show can play them too. Never what a scoreboard plays all year. board: true, so nothing asks where in the night they go. */
  function screenFiles(M, ev, list) {
    if (!isFootball(ev)) return [];
    var c = adRuleGames(M), at = c.screen || (c.screen = Object.create(null)), all = at[ev.key];
    if (!all) { var P = byEventItemPlays(M, ev); all = at[ev.key] = P.items.filter(function (it) { return it.on.length && P.plays(it); }).map(function (it) {
      var r = it.rule ? it.rows[0] : (M.db['Event Files'] || []).filter(function (x) { return str(x['File Key']) === it.keys[0]; })[0]; if (!r) return null;
      return Object.assign({}, byEventRowFile(Object.assign({}, r, { 'Event Key': ev.key })), { board: true, ids: it.ids, name: it.label, playsAs: it.kind === 'video' ? 'Video' : 'Graphic' });
    }).filter(Boolean); }
    return all.filter(function (x) { return !list.some(function (f) { return x.ids.indexOf(adFileId(f.row)) >= 0 || (mediaWords(f.name) && mediaWords(f.name) === mediaWords(x.name)); }); });
  }
  /** A run of show row that says only that an ad plays ("Sponsor ad", "Ad 2", "Commercial"): any of the game's ads. */
  function rosAnyAd(r) { return /^(the )?(sponsors?|sponsored|in[- ]district|commercials?|ads?)( (ads?|graphics?|videos?|spots?|commercials?|breaks?))?( #?\d+)?$/i.test((str(r.media) || str(r.seg)).trim()); }
  /** One event's media files (Kind Media) with their settings: [{ key, name, playsAs, len, when, copy, sponsor, driveId, url, row }].
   * Q-027 part 1a: On TriCaster and TriCaster Auto stay in the Sheet but nothing reads them (the tick is gone with Next game). */
  function mediaFiles(M, ev) {
    var list = eventFiles(M, ev).filter(function (f) { return f.kind === 'Media'; }), have = {};
    var ruled = (ev && adRuleGames(M).byEvent[ev.key]) || [];  // a sponsor's ad this game gets from its sport's media (Media Router)
    if (ruled.length) { list.forEach(function (f) { have[adFileId(f.row)] = 1; }); list = list.concat(ruled.filter(function (r) { return !have[adFileId(r)]; }).map(function (r) { return byEventRowFile(Object.assign({}, r, { 'Event Key': ev.key })); })); }
    list = list.concat(screenFiles(M, ev, list));
    return list.map(function (f) {
      var r = f.row;
      return Object.assign({}, f, { playsAs: f.board ? f.playsAs : PLAYS_AS.indexOf(str(r['Plays As'])) >= 0 ? str(r['Plays As']) : '', len: str(r.Length), when: str(r.When), copy: str(r['Ad Copy']),
        sponsor: str(r.Sponsor) });
    });
  }
  /** Does a rundown row's media name match a file? Same words, or one starts the other ("Lazy Dog" = "Lazy Dog graphic"). */
  function mediaWords(v) {
    var t = str(v); try { t = t.normalize('NFD'); } catch (e) { /* old engine */ }
    return t.toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ')  // 2.39.1 bug-check: "Lazy_Dog.png" = "Lazy Dog", "Piñata" = "Pinata"
      .replace(/\b(the|video|graphic|gfx|ad|png|jpe?g|gif|mp4|mov|m4v|pdf)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function mediaNameMatch(a, b) {
    a = mediaWords(a); b = mediaWords(b);
    if (!a || !b) return 0;
    if (a === b) return 1000;
    if (a.indexOf(b + ' ') === 0) return b.length;  // "Lazy Dog graphic" vs "Lazy Dog": at a word, never "Ad 10" vs "Ad 1"
    if (b.indexOf(a + ' ') === 0) return a.length;
    return 0;
  }
  /** Where a section sits in the night (for the play order of media with no rundown row). */
  function rosSectionOrder(s) {
    var i = ROS_SECTIONS.indexOf(rosSection(s)); if (i >= 0) return i;
    var n = ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ') + ' ', best = -1, at = Infinity;  // 2.39.1 bug-check: a When you typed ("Halftime after the WEHS band") sorts by the first part of the night it names
    n = n.replace(/ (second|2nd) half /g, ' 3rd ').replace(/ (first|1st) half /g, ' 1st ');  // verification: "Second half kickoff" is the 3rd quarter
    [/ pre ?game /, / (1st|first|q1) /, / (2nd|second|q2) /, / half/, / (3rd|third|q3) /, / (4th|fourth|q4) /, / post ?game /].forEach(function (re, k) { var m = re.exec(n); if (m && m.index < at) { at = m.index; best = k; } });
    return best >= 0 ? best : ROS_SECTIONS.length;
  }
  /** The rundown's rows grouped by section, in the order the run of show prints them: [{ name, order, idx: [row indexes] }]. */
  function rosGroups(rd) {
    var groups = [], byName = {}, lastKnown = -1, rows = (rd && rd.rows) || [], nextKnown = [], nk = -1;  // byName keys are prefixed, so a section called "constructor" is just a name
    // B-22: a part of your own with no usual part before it sits just above the usual part after it (moving Pregame's only row
    // into "Senior Night" left it first in the rows, and it jumped above Pregame)
    for (var j = rows.length - 1; j >= 0; j--) { nextKnown[j] = nk; var kj = ROS_SECTIONS.indexOf(rosSection(rows[j] && rows[j].section)); if (kj >= 0) nk = kj; }
    rows.forEach(function (r, i) {
      var name = rosSection(r.section), known = ROS_SECTIONS.indexOf(name);
      if (known >= 0) lastKnown = known;
      if (!byName['s:' + name]) { byName['s:' + name] = { name: name, idx: [], order: known >= 0 ? known * 10 : lastKnown >= 0 ? lastKnown * 10 + 5 : nextKnown[i] > 0 ? nextKnown[i] * 10 - 5 : -5 }; groups.push(byName['s:' + name]); }  // a section of the school's own ("Senior Night") stays where it came
      byName['s:' + name].idx.push(i);
    });
    return groups.map(function (g, i) { g.i = i; return g; }).sort(function (a, b) { return a.order - b.order || a.i - b.i; });
  }
  /** The event's media in play order, numbered 01, 02… (1126): first by the rundown (each file where it first plays), then the rest by When and name.
   * Returns { list: [file + { n, rows: [rundown row indexes], when }], byRow: { rowIndex: file } }. */
  function mediaPlayOrder(M, ev, rd, usual) {
    var all = mediaFiles(M, ev), byRow = {}, order = [], seen = {}, rows = (rd && rd.rows) || [], idx = [];
    if (usual) all = all.map(function (f) { return usual[f.key] ? Object.assign({}, f, { when: usual[f.key].when, usual: usual[f.key] }) : f; });  // 2.65.0 (1808): a file in its usual slot sorts by it
    var files = all.filter(function (f) { return f.playsAs !== 'Read'; }), reads = all.filter(function (f) { return f.playsAs === 'Read'; });  // 2.46.0 bug-check: a Read plays nothing, so it never takes a rundown row or a number
    rosGroups(rd).forEach(function (g) { idx = idx.concat(g.idx); });  // 2.39.1 bug-check: numbered in the order the page prints them
    var tmpl = !!(rd && rd.usual), aliases = videoNames(M.settings).filter(function (x) { return x.row; });
    var byName = function (name) {  // bug-check: the closest name wins (exact first), not the first file in name order
      var f = null, best = 0;
      for (var j = 0; j < files.length; j++) { var sc = Math.max(mediaNameMatch(name, files[j].name), files[j].sponsor ? mediaNameMatch(name, files[j].sponsor) : 0); if (sc > best) { best = sc; f = files[j]; } }
      return f;
    };
    idx.forEach(function (i) {
      var r = rows[i];
      if (!rosRolls(r)) return;
      // 2.108.0 (R-124 part 1, 2668): a File typed on the game's own row wins, then a Video alias, then Game's own video (its name is in r.media by now), then the name
      var f = !tmpl && !r.plays && str(r.media) ? byName(str(r.media)) : null;
      if (!f && aliases.length) f = aliasPick(aliases, r, files);
      if (!f) f = byName(str(r.media) || r.seg);
      if (!f) return;
      byRow[i] = f;
      if (!seen[f.key]) { seen[f.key] = { rows: [] }; order.push(f); }
      seen[f.key].rows.push(i);
    });
    // A row that names no ad takes the game's ads in turn, those with no place of their own first (football)
    var open = isFootball(ev) ? idx.filter(function (i) { return !byRow[i] && rosRolls(rows[i]) && rosAnyAd(rows[i]); }) : [], ads = !open.length ? [] : files.filter(function (f) { return str(f.row['Sponsor Key']); })
      .sort(function (a, b) { return (seen[a.key] || !whenVague(a.when) ? 1 : 0) - (seen[b.key] || !whenVague(b.when) ? 1 : 0) || str(a.row['Added At']).localeCompare(str(b.row['Added At'])) || a.name.localeCompare(b.name); });
    if (ads.length) {
      open.forEach(function (i, n) { var f = ads[n % ads.length]; byRow[i] = f; if (!seen[f.key]) { seen[f.key] = { rows: [] }; order.push(f); } seen[f.key].rows.push(i); });
      order.forEach(function (f) { seen[f.key].rows.sort(function (a, b) { return idx.indexOf(a) - idx.indexOf(b); }); });
      order.sort(function (a, b) { return idx.indexOf(seen[a.key].rows[0]) - idx.indexOf(seen[b.key].rows[0]); });
    }
    files.filter(function (f) { return !seen[f.key]; }).sort(function (a, b) { return rosSectionOrder(a.when) - rosSectionOrder(b.when) || a.name.localeCompare(b.name); })
      .forEach(function (f) { seen[f.key] = { rows: [] }; order.push(f); });
    var list = order.map(function (f, i) { return Object.assign({}, f, { n: pad(i + 1), rows: seen[f.key].rows }); });
    reads.sort(function (a, b) { return rosSectionOrder(a.when) - rosSectionOrder(b.when) || a.name.localeCompare(b.name); }).forEach(function (f, i) { list.push(Object.assign({}, f, { n: 'R' + (i + 1), rows: [] })); });  // after the media, for the ad copy only
    var byKey = {}; list.forEach(function (f) { byKey[f.key] = f; });
    Object.keys(byRow).forEach(function (i) { byRow[i] = byKey[byRow[i].key]; });
    return { list: list, byRow: byRow };
  }
  /** 2.108.0 (R-124 part 1, 2665–2670): Video aliases. An alias { words, row } in Settings › Video Names says a file whose name has every one of
   * those words plays on the run of show row of that name, on every game; it only ever picks among that game's own videos and graphics. */
  function aliasFor(aliases, r) {
    var keys = [aliasRowKey(r && r.seg)]; if (r && !r.plays && str(r.media)) keys.push(aliasRowKey(r.media));
    return aliases.filter(function (a) { var k = aliasRowKey(a.row); return k && keys.indexOf(k) >= 0; })[0] || null;
  }
  /** The file an alias picks among files: every word in its name; ties: the oldest Added At, then the name. null when none fits. */
  function aliasPick(aliases, r, files) {
    var a = aliasFor(aliases, r); if (!a) return null;
    var w = importText(a.words).trim().split(' ').filter(Boolean); if (!w.length) return null;
    // bug-check: a file with no Plays As yet counts, as the name match takes it
    return (files || []).filter(function (f) { if (f.playsAs && f.playsAs !== 'Video' && f.playsAs !== 'Graphic') return false; var t = importText(f.name); return w.every(function (y) { return t.indexOf(' ' + y + ' ') >= 0; }); })
      .sort(function (x, y) { return str(x.row && x.row['Added At']).localeCompare(str(y.row && y.row['Added At'])) || x.name.localeCompare(y.name); })[0] || null;
  }
  /** The game's file for a run of show row name through Video aliases (2668), or null. */
  function aliasFile(M, ev, rowName) {
    var aliases = videoNames(M.settings).filter(function (x) { return x.row; });
    return aliases.length ? aliasPick(aliases, { seg: rowName }, mediaFiles(M, ev)) : null;
  }
  /** The words an alias suggests for a file's name (2666): years, sizes, Edit/Final/v2, Video/Graphic and the ending dropped.
   * "WEHS Football 2026-2027 Hype Video 4k Edit.mp4" → "WEHS Football Hype". */
  function aliasWords(name) {
    var t = str(name).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ');
    t = t.replace(/\b(19|20)\d{2}\s*[-–\/]\s*((19|20)?\d{2})\b/g, ' ').replace(/\b\d{2}\s*[-–\/]\s*\d{2}\b/g, ' ').replace(/\b(19|20)\d{2}\b/g, ' ');
    t = t.replace(/\b(4k|8k|2k|uhd|hd|fhd|1080p?|720p?|2160p?|480p?|edit(ed)?|final|v\d+|video|graphic|gfx)\b/gi, ' ');
    return t.replace(/[-–()\[\]]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  /** The run of show row names an alias can point at (the Settings pick): rows that play something on both schools' templates and this year's
   * games' own rundowns, plus every row an alias names already. Sorted, at most 80. */
  function aliasRowNames(M) {
    var out = [], seen = {}, add = function (n) { n = str(n).trim(); var k = aliasRowKey(n); if (k && !seen[k]) { seen[k] = 1; out.push(n.slice(0, 120)); } };
    videoNames(M.settings).forEach(function (x) { if (x.row) add(x.row); });  // bug-check: first, so a saved alias keeps its spelling and is never cut
    var mine = out.length, by = function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); };
    usualRosSchools(M).forEach(function (s) { usualRos(M.settings, s).forEach(function (r) { if (rosRolls(r)) add(r.seg); }); });
    (M.events || []).forEach(function (ev) { if (ev.old) return; var R = eventRundown(M, ev); ((R && R.rd.rows) || []).forEach(function (r) { if (rosRolls(r)) add(r.seg); }); });
    return out.slice(0, mine).concat(out.slice(mine).sort(by).slice(0, Math.max(0, 80 - mine))).sort(by);
  }
  /** 2.109.0 (R-124 part 2, 2671–2673): the game's run of show rows a file can be (This file is…): rows that play something on its own run of show,
   * or its school's template, in page order, each name once. */
  function aliasGameRows(M, ev) {
    var R = ev && gameRundown(M, ev); if (!R) return [];
    var rows = R.rd.rows || [], out = [], seen = {};
    rosGroups(R.rd).forEach(function (g) { g.idx.forEach(function (i) { var r = rows[i], k = aliasRowKey(r && r.seg); if (!rosRolls(r) || !k || seen[k]) return; seen[k] = 1; out.push(str(r.seg).trim().slice(0, 120)); }); });
    return out;
  }
  /** The game's files a row can play (Plays this file…, the File pick in Edit rows): its videos and graphics, and media with no Plays As yet, by name. */
  function aliasGameFiles(M, ev) {
    return mediaFiles(M, ev).filter(function (f) { return !f.playsAs || f.playsAs === 'Video' || f.playsAs === 'Graphic'; })
      .map(function (f) { return { key: f.key, name: f.name, playsAs: f.playsAs }; }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  }
  /** R-108 part 1 (3018–3021): the most likely choice in Where it plays… (o.fileKey: a row or a kind) and Pick its file… (o.row: a file), or null.
   * Never placed by itself (3020): the windows and the Media checks only show it. Score: whole words the file's name (after the alias clean-up) shares
   * with a row's name, school and sport words aside; +1 when the file is the only video or graphic the run of show doesn't play and the row is the
   * only row still without a file. In Where it plays…, no row with a score falls back to the band, cheer or team words (fixedVideo). A tie, or
   * nothing, gives null (3021). Returns { pick: 'row:<name>' | 'kind:<kind>' | 'file:<key>', label, why }. */
  var LIKELY_SKIP = ['wehs', 'whs', 'wylie', 'east', 'high', 'hs', 'raider', 'raiders', 'pirate', 'pirates', 'football', 'game', 'and', 'of', 'a', 'on', 'for', 'to', 'in'];
  function likelyWords(t) { return mediaWords(t).split(' ').filter(function (w) { return w && LIKELY_SKIP.indexOf(w) < 0 && !/^\d+$/.test(w); }); }
  function aliasLikely(M, ev, o) {
    o = o || {}; if (!ev) return null;
    var R = gameRundown(M, ev), rd = R ? R.rd : { rows: [] }, po = rosPlayOrder(M, ev, rd), files = aliasGameFiles(M, ev);
    var playing = {}; po.list.forEach(function (f) { if ((f.rows && f.rows.length) || f.usual) playing[f.key] = true; });
    var loose = files.filter(function (f) { return !playing[f.key]; }), empty = rosNoFile(rd, po), rows = aliasGameRows(M, ev);
    var emptyRow = empty.length === 1 ? aliasRowKey(str((rd.rows[empty[0].row] || {}).seg) || empty[0].name) : '';
    var shared = function (fileName, rowName) {
      var fw = likelyWords(aliasWordsFor(fileName)), out = [], seen = {};
      str(rowName).split(/\s+/).forEach(function (raw) { var w = likelyWords(raw)[0]; if (w && fw.indexOf(w) >= 0 && !seen[w]) { seen[w] = 1; out.push(raw.replace(/[^A-Za-z0-9'’-]+/g, '')); } });
      return out;
    };
    var score = function (f, rowName) {
      var w = shared(f.name, rowName), last = loose.length === 1 && loose[0].key === f.key && emptyRow && aliasRowKey(rowName) === emptyRow;
      var why = []; if (w.length) why.push('shares ' + w.map(function (x) { return '“' + x + '”'; }).join(' and '));
      if (last) why.push(o.row ? 'the only file the run of show doesn’t play yet' : 'the only row still without a file');
      return { n: w.length + (last ? 1 : 0), why: why.join(', and it’s ') };
    };
    var best = function (list) {  // [{ pick, label, n, why }] → the one top score, or null on a tie or nothing
      list = list.filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
      return !list.length || (list[1] && list[1].n === list[0].n) ? null : { pick: list[0].pick, label: list[0].label, why: list[0].why };
    };
    if (o.row) {
      if (!str(o.row).trim()) return null;
      return best(files.map(function (f) { var s = score(f, o.row); return { pick: 'file:' + f.key, label: f.name, n: s.n, why: s.why }; }));
    }
    var f = files.filter(function (x) { return x.key === o.fileKey; })[0]; if (!f) return null;
    // bug-check: a row another file already plays is never Likely (Yes would take that row's alias away)
    var filled = {}; Object.keys(po.byRow).forEach(function (i) { var b = po.byRow[i]; if (b && b.key !== f.key) filled[aliasRowKey(str((rd.rows[i] || {}).seg))] = 1; });
    rows = rows.filter(function (n) { return !filled[aliasRowKey(n)]; });
    var cands = rows.map(function (n) { var s = score(f, n); return { pick: 'row:' + n, label: n, n: s.n, why: s.why }; });
    if (cands.some(function (x) { return x.n > 0; })) return best(cands);  // a tie between rows is no Likely, never the kind instead
    var mf = mediaFiles(M, ev).filter(function (x) { return x.key === f.key; })[0], fv = fixedVideo(M.settings, ev, mf), k = /^cheer/.test(fv.kind) ? 'cheer' : fv.kind;
    var kl = VIDEO_NAME_KINDS.filter(function (x) { return x[0] === k && k !== 'none'; })[0];
    return kl ? { pick: 'kind:' + k, label: kl[1], why: fv.guess ? 'its name says ' + ({ band: 'band or walk-on', cheer: 'cheer', team: 'team, hype or intro' })[k] : 'Video aliases already call it that' } : null;
  }
  /** R-108 part 1 (3019): what a Media check's Yes remembers for every game: { words, row } or { words, kind }, from its Likely; null without one. */
  function aliasYesEntry(M, ev, c) {
    var L = c && c.likely; if (!L || !ev) return null;
    var files = mediaFiles(M, ev);
    if (L.pick.indexOf('file:') === 0) { var f = files.filter(function (x) { return x.key === L.pick.slice(5); })[0]; return f && c.seg ? { words: aliasWordsFor(f.name), row: str(c.seg) } : null; }
    var g = files.filter(function (x) { return x.key === c.fileKey; })[0]; if (!g) return null;
    if (L.pick.indexOf('row:') === 0) return { words: aliasWordsFor(g.name), row: L.pick.slice(4) };
    if (L.pick.indexOf('kind:') === 0) return { words: aliasWordsFor(g.name), kind: L.pick.slice(5) };
    return null;
  }
  /** R-108 part 1 (3022): the count for a school year, in Settings › Video Alias Counts: <year> (the app writes it; no file names kept).
   * byHand: every file placed in Where it plays… / Pick its file… or by a check's Yes; likelyTaken: the Likely pick was the one saved; noLikely: there was none. */
  var ALIAS_COUNT_PREFIX = 'Video Alias Counts: ';
  function aliasCounts(v) {
    var o = {}; try { o = JSON.parse(str(v) || '{}') || {}; } catch (e) { o = {}; }
    var n = function (x) { x = Math.floor(+x); return isFinite(x) && x > 0 ? x : 0; };
    var c = { byHand: n(o.byHand), likelyTaken: n(o.likelyTaken), noLikely: n(o.noLikely) }; if (n(o.byClaude)) c.byClaude = n(o.byClaude);  // R-108 part 2
    return c;
  }
  /** o: { likely, chosen, claude } (claude: a card from Ask Claude, R-108 part 2; it still counts as placed, since he pressed Apply). */
  function aliasCountsAdd(v, o) {
    var c = aliasCounts(v); o = o || {}; c.byHand++; if (o.claude) c.byClaude = (c.byClaude || 0) + 1;
    if (!o.likely) c.noLikely++; else if (str(o.likely) === str(o.chosen)) c.likelyTaken++;
    return JSON.stringify(c);
  }
  function aliasCountsLine(v) {
    var c = aliasCounts(v); if (!c.byHand) return '';
    return 'This season: ' + c.byHand + ' placed by hand · the Likely pick was right ' + c.likelyTaken + (c.likelyTaken === 1 ? ' time' : ' times') + ' · no guess for ' + c.noLikely + (c.byClaude ? ' · Claude’s pick used ' + c.byClaude + (c.byClaude === 1 ? ' time' : ' times') : '');
  }
  /** The words an alias remembers for a file (2666): aliasWords, or the whole name when nothing is left ("2026.mp4"). */
  function aliasWordsFor(name) { return aliasWords(name) || str(name).replace(/\.[a-z0-9]{2,5}$/i, '').trim().slice(0, 60); }
  /** Puts an alias on the list (2670): returns { list, replaced }. A row keeps one alias: another file's words come off it (replaced: the old entry, so
   * the window can ask first). A kind replaces the same words' kind quietly. Nothing else on the list moves. */
  function aliasPut(list, x) {
    list = (list || []).slice(); var replaced = null, j = -1, w = importText(x && x.words).trim();
    if (!x || !w) return { list: list, replaced: null };
    if (x.row) {
      var k = aliasRowKey(x.row); list.forEach(function (y, i) { if (j < 0 && y.row && aliasRowKey(y.row) === k) j = i; });
      if (j >= 0) { if (importText(list[j].words).trim() !== w) replaced = list[j]; list.splice(j, 1); }
    } else {
      list.forEach(function (y, i) { if (j < 0 && !y.row && importText(y.words).trim() === w) j = i; });
      if (j >= 0) list.splice(j, 1);
    }
    list.push(x.row ? { words: x.words, row: x.row } : { words: x.words, kind: x.kind });
    return { list: list, replaced: replaced };
  }
  /** This game only (2667, Remember for every game off): every row with that name plays the file (its File typed; Game's own video cleared, because a
   * typed File wins only on a row without it, 2668). rows: the game's own rows, or its school's template rows, as Edit rows starts from. */
  function rosRowsSetFile(rows, rowName, fileName) {
    var k = aliasRowKey(rowName);
    return (rows || []).map(function (r) { return k && aliasRowKey(r && r.seg) === k ? Object.assign({}, r, { media: str(fileName).slice(0, 120), plays: '' }) : r; });
  }
  /** The play order with the usual slots (2.65.0, 1808, 1841): the run of show, its ad copy and Next game number the files the same way. */
  function rosPlayOrder(M, ev, rd) {
    var po = mediaPlayOrder(M, ev, rd), rowsOf = {}; po.list.forEach(function (f) { if (f.rows.length) rowsOf[f.key] = true; });
    var usual = usualSlotPlan(M, ev, rowsOf); return Object.keys(usual).length ? mediaPlayOrder(M, ev, rd, usual) : po;
  }
  /** The rundown's rows that play something the event has no file for (one rule: the run of show's checks and the Media checks, 2.69.0 R-100).
   * [{ row, name }]. A PA read has no file to miss (2.46.0 verification). */
  function rosNoFile(rd, po) {
    var isRead = function (r) { var nm = str(r.media) || str(r.seg); return !!nm && po.list.some(function (f) { return f.playsAs === 'Read' && (mediaNameMatch(nm, f.name) >= 1 || (f.sponsor && mediaNameMatch(nm, f.sponsor) >= 1)); }); };
    var out = []; ((rd && rd.rows) || []).forEach(function (r, i) { if (rosRolls(r) && !po.byRow[i] && !isRead(r)) out.push({ row: i, name: str(r.media) || str(r.seg) }); });
    return out;
  }
  /** "Cam 5" in a cue gets the name of who's on Camera 5 ("Cam 5 (Yi-Yang L.)", decision 1103). */
  function rosCue(text, who) {
    return str(text).replace(/\b(cam(?:era)?\s*([1-9])(?!\d)(a\b|\s+assistant\b)?)(?!\s*\()/gi, function (m, all, n, a) {  // bug-check: "Cam 12" isn't Camera 1; "Cam 2 a tight shot" isn't the assistant
      var name = who['CAM' + n + (a ? 'A' : '')]; return name ? all + ' (' + name + ')' : all;
    });
  }
  /** A position's short label on the run of show: DIR, PROD, GFX, REPLAY, CAM 1, CAM 5 A, CA 1. */
  function rosRoleLabel(key, name) {
    key = str(key).toUpperCase();
    var fixed = { GRAPHICS: 'GFX', TRAIN: 'TRAINEE', TASST: 'TRAIN ASST' };
    if (fixed[key]) return fixed[key];
    var m = /^([A-Z]+?)(\d+)([A-Z]?)$/.exec(key);
    if (m) return m[1] + ' ' + m[2] + (m[3] ? ' ' + m[3] : '');
    return key.length <= 8 ? key : str(name).toUpperCase().slice(0, 10);
  }
  /** Everything Look v1 needs for one event (decisions 1099–1108, 1122): { look, version, draft, colors, title, theme, date, dateShort, venue,
   * times, crew, sections, media, checks, made, source, rundown (true when there is one) }. o: { now, schoolColours }. */
  function runOfShow(M, ev, o) {
    o = o || {};
    var R = gameRundown(M, ev), rd = R ? R.rd : { rows: [], info: '' }, now = str(o.now || M.now).slice(0, 16);
    if (o.rows) rd = Object.assign({}, rd, { rows: rosWithPlays(M, ev, o.rows.map(rosEditRow)), usual: !!o.tmpl });  // 2.108.0 (R-124): a game's edited rows are its own  // 2.107.0 (R-123 part 3, 2625): the editor's rows before Save (its page count)
    rd = Object.assign({}, rd, { rows: rosShiftRows(rd, ev).map(function (r) { var t = !str(r.time) && rosClockTime(ev, r.section, r.clock); return t ? Object.assign({}, r, { time: t }) : r; }) });  // 2.73.0 (1952): a pregame time from the kickoff; 2.74.0 (1958): moved with the start
    var shifts = (ev.shifts || []).filter(function (s) { return !s.cancelled; });
    var main = shifts.filter(function (s) { return s.timing !== 'Custom'; })[0] || shifts[0] || null;
    var who = {}, crew = [];
    if (main) {
      var slots = slotsFor(M, main);
      M.roles.forEach(function (r) {  // in the order of Settings › Crews › Roles; a trainee's slot is "TRAIN:<student>"
        Object.keys(slots).filter(function (k) { return k === r.key || k.indexOf(r.key + ':') === 0; }).forEach(function (k) {
          var a = slots[k], st = M.studentByKey[a.student], nm = weeklyName(st) || str(a.student);
          if (k === r.key) who[str(r.key).toUpperCase()] = nm;
          crew.push({ pos: rosRoleLabel(r.key, r.name), name: nm });
        });
      });
    }
    var times = [];
    var callAt = main && main.start ? main.start : '', wrapAt = '';
    shifts.forEach(function (s) { if (isDT(s.end) && s.end > wrapAt) wrapAt = s.end; });  // 2.39.1 bug-check: a day with two shifts wraps when the last one ends
    if (!wrapAt && main && main.end) wrapAt = main.end;
    var football = /football/i.test(str(ev.type));  // 1145: Kickoff for football only; other events say Starts
    if (callAt) times.push({ label: 'Call', value: fmtTime(callAt) });
    if (ev.broadcast && ev.bStart) times.push({ label: 'On air', value: fmtTime(ev.bStart), sub: 'BoxCast' + (ev.home ? ' · ' + ev.home : '') });
    if (isTime(ev.start)) times.push({ label: football ? 'Kickoff' : 'Starts', value: fmtTime(ev.start), key: true });
    if (wrapAt) times.push({ label: 'Wrap', value: fmtTime(wrapAt) });
    var po = rosPlayOrder(M, ev, rd), checks = [], open = [];
    (rd.problems || []).forEach(function (p) { if (rd.rows && rd.rows.length) checks.push({ id: rosCheckId('file|' + p), text: p, row: -1 }); });  // a note about the file (rows left out) is a check you clear
    (rd.rows || []).forEach(function (r, i) { if (r.check) checks.push({ id: rosCheckId(r.check), text: r.check, row: i }); });
    rosScriptChecks(M, ev, rd).forEach(function (c) { checks.push(c); });  // 2.73.0 (1954): the script's times
    rosNoFile(rd, po).forEach(function (x) { checks.push({ id: rosCheckId('nofile|' + x.name), text: x.name + ': no media file on the event yet.', row: x.row, nofile: true, seg: str((rd.rows[x.row] || {}).seg) }); });  // 2.109.0 (R-124 part 2): seg for Plays this file…
    var seenCheck = {}; checks = checks.filter(function (c) { if (seenCheck['k' + c.id]) { seenCheck['k' + c.id].rows.push(c.row); return false; } c.rows = [c.row]; seenCheck['k' + c.id] = c; return true; });
    var printed = {}, pi = 0; rosGroups(rd).forEach(function (g) { g.idx.forEach(function (i) { printed[i] = ++pi; }); });  // verification: flags numbered down the page
    var at = function (c) { return Math.min.apply(null, c.rows.map(function (rw) { return rw < 0 ? 0 : printed[rw] || 0; })); };
    checks = checks.map(function (c, k) { return { c: c, k: k }; }).sort(function (a, b) { return at(a.c) - at(b.c) || a.k - b.k; }).map(function (x) { return x.c; });
    checks.forEach(function (c) { if (!(R && R.cleared[c.id])) open.push(c); });
    var flagOf = {}; open.forEach(function (c, i) { (c.rows || [c.row]).forEach(function (rw) { flagOf[rw] = (flagOf[rw] ? flagOf[rw] + ',' : '') + String(i + 1); }); });  // bug-check: every check gets its flag, on every row it's about
    var groups = [], byName = {};
    rosGroups(rd).forEach(function (g) { byName['s:' + g.name] = { name: g.name, rows: [], order: g.order }; groups.push(byName['s:' + g.name]); g.idx.forEach(function (i) {
      var r = rd.rows[i], name = g.name, f = po.byRow[i];
      byName['s:' + name].rows.push({ clock: r.clock, time: r.time, seg: r.seg, display: r.display, audio: r.audio, len: r.len || (f ? f.len : ''), notes: rosCue(r.notes, who),
        media: f ? f.n : '', roll: rosRolls(r), check: flagOf[i] || '' });  // Q-027 part 1a: no "T" for On the TriCaster any more
    }); });
    // 2.65.0 (1808): a file in its usual slot prints in that part of the night, marked "(usual slot)"; the sheet's own rows come first.
    var slotRows = [];
    po.list.forEach(function (f) { if (!f.usual || f.rows.length) return; f.usual.slots.forEach(function (w, k) { slotRows.push({ f: f, when: w, k: k, sec: ROS_SECTIONS[rosSectionOrder(w)] || '' }); }); });
    var rank = function (w) { var n = norm(w); return /start/.test(n) ? 0 : /visit/.test(n) ? 1 : /home/.test(n) ? 3 : 2; };  // halftime: the start, after the visiting band, after the home band
    slotRows = slotRows.map(function (x, i) { x.i = i; return x; }).sort(function (a, b) { return rank(a.when) - rank(b.when) || a.i - b.i; });
    slotRows.forEach(function (x) {
      if (!x.sec) return;
      var g = byName['s:' + x.sec]; if (!g) { g = byName['s:' + x.sec] = { name: x.sec, rows: [], order: ROS_SECTIONS.indexOf(x.sec) * 10 }; groups.push(g); }
      var cm = /(\d{1,3}):(\d{2})/.exec(x.when), clock = /Quarter$/.test(x.sec) ? '0:00' : cm ? cm[1] + ':' + cm[2] : '';
      var row = { clock: clock, time: '', seg: x.f.name, display: x.f.playsAs, audio: str(x.f.copy).trim() ? 'PA' : '', len: x.f.len, notes: (x.f.usual.guess ? '(template slot, guessed from the file name) ' : '(template slot) ') + x.when.replace(/^(Halftime|Pregame),?\s*/i, '').replace(/^\d{1,3}:\d{2}$/, '').trim(),
        media: x.f.n, roll: true, check: '', usual: true };
      row.notes = row.notes.trim();
      var secs = function (c) { var m = /^(\d{1,3}):(\d{2})$/.exec(str(c)); return m ? +m[1] * 60 + +m[2] : -1; }, at = g.rows.length;
      if (x.sec === 'Pregame' && secs(clock) >= 0) for (var i = 0; i < g.rows.length; i++) { if (secs(g.rows[i].clock) >= 0 && secs(g.rows[i].clock) < secs(clock)) { at = i; break; } }
      g.rows.splice(at, 0, row);
    });
    // 2.106.0 (R-123 part 2, 2622): a file the rundown doesn't play, with a When of yours the app can place, gets its own row there.
    var placed = 0;
    po.list.forEach(function (f) {
      if (f.usual || f.rows.length || f.playsAs === 'Read') return;
      whenPlaces(f.when, ev).forEach(function (x) {
        var g = byName['s:' + x.sec]; if (!g) { g = byName['s:' + x.sec] = { name: x.sec, rows: [], order: ROS_SECTIONS.indexOf(x.sec) * 10 }; groups.push(g); }
        var row = { clock: x.clock, time: rosClockTime(ev, x.sec, x.clock), seg: f.name, display: f.playsAs, audio: str(f.copy).trim() ? 'PA' : '', len: f.len, notes: '', media: f.n, roll: true, check: '', picked: true };
        g.rows.splice(whenRowAt(g.rows, x), 0, row); placed++;
      });
    });
    if (slotRows.length || placed) groups.sort(function (a, b) { return a.order - b.order; });
    if (groups.some(function (g) { return /Quarter$/.test(g.name); }) || (football && groups.length)) {
      ROS_SECTIONS.slice(0, 6).forEach(function (s, i) { if (!byName['s:' + s]) { byName['s:' + s] = { name: s, rows: [], order: i * 10 }; groups.push(byName['s:' + s]); } });
      groups.sort(function (a, b) { return a.order - b.order; });
    }
    if (groups.length && groups[0].name === 'Pregame' && groups[0].rows.length && /^\d{1,3}:\d{2}$/.test(groups[0].rows[0].clock)) groups[0].span = groups[0].rows[0].clock + ' to ' + (football ? 'kickoff' : 'start');
    var cc = coverColor(M, ev);
    var out = {
      look: ROS_LOOK, crewMode: rosCrewMode(M.settings), version: R && R.usual ? USUAL_ROS_LABEL : 'v' + (R ? R.version : 1), draft: !R || open.length > 0, rundown: !!R, usual: !!(R && R.usual),
      colors: [cc && cc.a ? cc.a : '#2e6b3f', cc && cc.b ? cc.b : ''],
      title: ev.name, theme: str(ev.description) && str(ev.description) !== ev.name ? str(ev.description).slice(0, 60) : '',
      date: isDate(ev.date) ? fmtDate(ev.date, { year: true }).replace(/^(\w{3}) /, function (m, d) { return ({ Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[d] || d) + ', '; }) : '',
      dateShort: str(ev.date), venue: ev.venue, times: times, crew: crew, sections: groups,
      media: po.list.filter(function (f) { return f.playsAs !== 'Read'; }).map(function (f) {  // 2.46.0 (1333): a read has nothing to load
        var plays = f.rows.map(function (i) { var r = rd.rows[i]; return rosSection(r.section) === 'Pregame' && r.time ? 'Pregame ' + r.time.replace(/:00(\s*[AP]M)$/i, '$1').replace(/\s*[AP]M$/i, '') : rosSection(r.section) + (/^(end|0?0:00)$/i.test(r.clock) && /Quarter$/.test(rosSection(r.section)) ? ' (end)' : ''); });
        var uniq = []; plays.forEach(function (p) { if (uniq.indexOf(p) < 0) uniq.push(p); });
        return { n: f.n, name: f.name, kind: f.playsAs || (f.rows.length ? rd.rows[f.rows[0]].display : ''), len: f.len || (f.rows.length ? rd.rows[f.rows[0]].len : ''), when: uniq.join('; ') || f.when };
      }),
      checks: open.map(function (c) { return c.text; }), checkIds: open.map(function (c) { return c.id; }), allChecks: checks,
      made: fmtDate(now.slice(0, 10), { year: true, weekday: false }) + (now.length > 10 ? ' ' + fmtTime(now) : ''),
      source: str(rd.info) || (R ? str(R.row.Name) : '')
    };
    var lg = rosLogos(M, ev); if (lg.length) out.logos = lg;  // 2.111.0 (R-125 part 2, 2705): only when a school has a logo, so a game without one keeps its PDF
    if (!o.tmpl && rosFrontOn(M.settings)) out.front = rosFront(M, ev);  // R-148: only when on, so turning it off makes the next PDF again without it
    return out;
  }
  /* ---- 2.105.0 (R-123 part 1, decisions 2614–2620, 2626, 2627): Look v2. No # column (a played row keeps its ▶ number); PM once in the
   * Time column's head when every row's time is PM; Cue takes the room # gave up; the crew Off (default), on its Own page, or at the Top
   * (ROS_CREW_KEY); file-like names print short (rosShortName; Media to load keeps the file's name); the page fits itself (rosFit: 9, 8 or
   * 7.5 pt on one page, else two pages with the app's own break before a section that can't start with two of its rows). */
  var ROS_CREW_KEY = 'Run of Show Crew', ROS_CREW_MODES = ['Off', 'Own page', 'Top'];
  function rosCrewMode(S) { var v = str((S || {})[ROS_CREW_KEY]).trim(); return ROS_CREW_MODES.indexOf(v) >= 0 ? v : 'Off'; }
  /* ---- R-148 (row 9f, his Nov 13 ask): the front page. Page 1 is the event and the crew in the run of show's own look; the rundown starts
   * at the top of page 2. On unless Settings › Crews › Run of show › On game day › Front page with the event and crew is unticked. Only what
   * the app already holds: the two schools from Events › Schools (name, mascot, logo; a school with no row prints as the event has it), the
   * crew by shift in Fill order as first name and last initial (weeklyName), Open, shadowing, Attending. Never a phone, email or ID. */
  var ROS_FRONT_KEY = 'Run of Show Front Page';
  function rosFrontOn(S) { return str((S || {})[ROS_FRONT_KEY]).toUpperCase() !== 'FALSE'; }
  function rosFront(M, ev) {
    var t = eventSchools(M, ev);
    var side = function (sc, raw, label) { return sc || str(raw) ? { name: sc ? str(sc.name) : str(raw), mascot: sc ? str(sc.mascot) : '', label: label } : null; };
    var shifts = (ev.shifts || []).filter(function (s) { return !s.cancelled; });
    var nm = function (k) { var st = M.studentByKey[k]; return st ? weeklyName(st) : ''; };
    var blocks = shifts.map(function (s) {
      var b = { name: shifts.length > 1 ? str(s.name) : '', work: s.start && s.end ? fmtRange(s.start, s.end) : '', everyone: s.mode === 'Everyone', rows: [], attending: [] };
      if (b.everyone) { var on = studentsOnShift(M, s); b.attending = Object.keys(on).map(function (k) { var n0 = nm(k); return n0 && on[k].indexOf('TASST') >= 0 ? n0 + ' (training assistant)' : n0; }).filter(Boolean); }
      else {
        var slots = slotsFor(M, s);
        M.fillOrder.forEach(function (r) {
          if (!r.active || isTrainRole(r.key) || (s.needed || []).indexOf(r.key) < 0) return;
          var a = slots[r.key], n0 = a ? nm(a.student) : '';
          b.rows.push({ pos: rosRoleLabel(r.key, r.name), name: n0, open: !n0, shadow: n0 && a.shadow ? rosRoleLabel(a.shadow, (M.roleByKey[a.shadow] || {}).name) : '' });
        });
      }
      return b;
    }).filter(function (b) { return b.everyone || b.rows.length; });
    return { home: side(t.home, ev.home, 'Home'), away: side(t.away, ev.away, 'Visitors'), blocks: blocks, set: blocks.some(function (b) { return b.attending.length || b.rows.some(function (r) { return !r.open; }); }) };
  }
  /** How the front page fits one landscape page (R-148): { pt, cols, columns: [[item]], fits }. Items are a shift's heading (kept with its first
   * line) and its lines; a position is never cut. One column, then two, then two and three at the next sizes down; the box on the page is one
   * page high and can't grow (the safety net). */
  var ROS_FRONT_AVAIL = 410;  // points for the crew: the page (568) less the header, the game band, the Crew heading and the foot
  var ROS_FRONT_SIZES = [{ cols: 1, pt: 10 }, { cols: 2, pt: 10 }, { cols: 2, pt: 9 }, { cols: 2, pt: 8 }, { cols: 3, pt: 8 }, { cols: 3, pt: 7.5 }];
  function rosFrontFit(F) {
    var blocks = ((F && F.blocks) || []).filter(function (b) { return b.everyone || (b.rows || []).length; });
    var items = function (o) {
      var lh = o.pt * 1.3 + 5.5, colW = (ROS_PAGE.w - (o.cols - 1) * 14) / o.cols, cap = Math.max(10, Math.floor((colW - 16) / (o.pt * 0.55))), out = [];
      blocks.forEach(function (b) {
        if (blocks.length > 1 || b.work) out.push({ head: true, b: b, h: o.pt * 1.2 + 8 });
        if (b.everyone) {  // bug-check: a long Attending list goes in chunks of a few lines each, so it can share columns and never runs off the page
          var chunk = [], len = 11, flush = function () { out.push({ att: true, b: b, names: chunk, first: !out.some(function (x) { return x.att && x.b === b; }), h: Math.max(1, Math.ceil(len / cap)) * o.pt * 1.3 + 8 }); chunk = []; len = 0; };
          b.attending.forEach(function (n0) { if (chunk.length && len + n0.length + 2 > cap * 3) flush(); chunk.push(n0); len += n0.length + 2; });
          flush();
        }
        b.rows.forEach(function (r) { var len = r.name.length + (r.shadow ? 14 + r.shadow.length : 0); out.push({ row: r, h: Math.max(1, Math.ceil(len / Math.max(6, cap - 16))) * o.pt * 1.3 + 5.5 }); });
      });
      return out;
    };
    var pack = function (list, colH) {  // greedy, a heading never ends a column
      var cols = [[]], h = 0;
      for (var i = 0; i < list.length; i++) {
        var need = list[i].h + (list[i].head && list[i + 1] ? list[i + 1].h : 0);
        if (h + need > colH && cols[cols.length - 1].length) { cols.push([]); h = 0; }
        cols[cols.length - 1].push(list[i]); h += list[i].h;
      }
      return cols;
    };
    var o, list;
    for (var k = 0; k < ROS_FRONT_SIZES.length; k++) {
      o = ROS_FRONT_SIZES[k]; list = items(o);
      var total = list.reduce(function (a, x) { return a + x.h; }, 0);
      if (total > ROS_FRONT_AVAIL * o.cols || list.some(function (x) { return x.h > ROS_FRONT_AVAIL; })) continue;
      if (o.cols === 1 && list.filter(function (x) { return x.row; }).length > 10) continue;  // 5-second test: a landscape page reads better in two columns past 10 positions
      for (var colH = Math.max(Math.ceil(total / o.cols), 1); colH <= ROS_FRONT_AVAIL; colH += 2) {
        var cols = pack(list, colH);
        if (cols.length <= o.cols) return { pt: o.pt, cols: o.cols, columns: cols, fits: true, h: Math.max.apply(null, cols.map(function (c) { return c.reduce(function (a, x) { return a + x.h; }, 0); })) };
      }
    }
    return { pt: o.pt, cols: o.cols, columns: pack(list, ROS_FRONT_AVAIL), fits: false, h: ROS_FRONT_AVAIL };
  }
  /** A long file-like name the way a printed row says it (2620): "WEHS Football 2026-2027 Hype Video 4k Edit" → "Hype Video". Only a name that
   * looks like a file's (a school code such as WEHS, a school year, 4k/1080p/720p, a file ending, underscores) loses its sport word and a
   * trailing Edit or Final; v2, v3 go always. Never empty: when nothing is left, the full name. */
  function rosShortName(name) {
    var full = str(name).trim(), s = full.replace(/_+/g, ' '), fileLike = /_/.test(full);
    var cut = function (re) { var t = s.replace(re, ' '); if (t !== s) { fileLike = true; s = t; } };
    cut(/\.(mp4|mov|m4v|avi|wmv|mkv|webm|png|jpe?g|gif|webp|mp3|wav|m4a|aac|pdf|pptx?)$/i);
    cut(/\b(19|20)\d\d\s*[-–]\s*(19|20)?\d\d\b/g);
    cut(/\b(4k|2160p|1080p|720p)\b/gi);
    cut(/\b[A-Z]{1,2}HS\b/g);  // WHS, WEHS, CHS (bug-check: not MONTHS or MATHS)
    s = s.replace(/\bv\d{1,2}\b/gi, ' ');
    if (fileLike) {
      s = s.replace(/\b(football|volleyball|soccer|basketball|baseball|softball|lacrosse)\b/gi, ' ');
      for (var k = 0; k < 3; k++) s = s.replace(/[\s\-–·:|]+(edit|final|export)\s*$/i, '');
    }
    s = s.replace(/\s+/g, ' ').replace(/^[\s\-–·:|,]+|[\s\-–·:|,]+$/g, '').trim();
    return s.length >= 2 ? s : full;
  }
  /** The sections as the page prints them: two empty sections in a row share one heading ("1st Quarter · 2nd Quarter"). */
  function rosPrintSecs(D) {
    var secs = [];
    (D.sections || []).forEach(function (s) { var last = secs[secs.length - 1]; if (!s.rows.length && last && !last.rows.length) last.name += ' · ' + s.name; else secs.push({ name: s.name, span: s.span, rows: s.rows }); });
    return secs;
  }
  /** Every row's time is PM (2617): the column says PM once and the rows say 5:45. */
  function rosAllPm(secs) {
    var n = 0, pm = true;
    secs.forEach(function (s) { s.rows.forEach(function (r) { var t = str(r.time).trim(); if (!t) return; n++; if (!/\d\s*PM$/i.test(t)) pm = false; }); });
    return n > 0 && pm;
  }
  // The page in points (11 × 8.5 in landscape, 0.3 in and 0.4 in margins) and the fixed column widths both the page and the fit use.
  var ROS_PAGE = { w: 734, h: 568 }, ROS_COLS = { ck: 40, tt: 46, da: 54, au: 50, ln: 36, sg: 0.27 };
  /** How the page fits (2614, 2615): { pt, pages, breaks: [index of a printed section that starts a new page] }. Lines per row are worked out
   * from the characters each column holds at that size; 9, 8 then 7.5 pt; over one page at 7.5 pt → two or more pages, each new page starting
   * at a section heading when that section can't fit its heading and first two rows where it would land. */
  function rosFit(D) {
    var secs = rosPrintSecs(D), crewTop = rosCrewMode0(D) === 'Top', W = ROS_PAGE.w, H = ROS_PAGE.h;
    var fixed = ROS_COLS.ck + ROS_COLS.tt + ROS_COLS.da + ROS_COLS.au + ROS_COLS.ln, sgW = Math.round((W - fixed) * ROS_COLS.sg), ntW = W - fixed - sgW;
    var media = (D.media || []).length, checks = (D.checks || []);
    var measure = function (pt) {
      var lh = pt * 1.2, cw = pt * 0.52;
      var lines = function (text, width, extra) { var cap = Math.max(4, Math.floor((width - 9) / cw)), t = str(text), n = 0; t.split(/\n/).forEach(function (p) { n += Math.max(1, Math.ceil(((p.length || 0) + (extra || 0)) / cap)); }); return n; };
      var rowH = function (r) {
        var n = Math.max(1, lines(rosShortName(r.seg), sgW, r.media ? 6 : 0), lines(r.display, ROS_COLS.da), lines(r.audio, ROS_COLS.au), lines(r.notes, ntW, r.check ? 3 + str(r.check).length : 0), lines(r.clock, ROS_COLS.ck), lines(r.time, ROS_COLS.tt));
        return n * lh + 2.4;
      };
      var secH = (pt - 1) * 1.2 + 3;
      var head = 52 + (crewTop ? 2 * 8.5 * 1.55 * 0.75 * 1.33 + 6 : 0), thead = 12;
      var bottom = (media ? 20 + Math.ceil(media / 4) * 22 : 0) + (checks.length ? 14 + checks.reduce(function (a, c) { return a + Math.max(1, Math.ceil(str(c).length / Math.floor(W / (8 * 0.52)))) * 11; }, 0) : 0) + (media || checks.length ? 8 : 0);
      var foot = 15;
      return { secs: secs.map(function (s) { return { head: secH, rows: s.rows.length ? s.rows.map(rowH) : [lh] }; }), head: head, thead: thead, bottom: bottom, foot: foot };
    };
    var total = function (m) { return m.head + m.thead + m.secs.reduce(function (a, s) { return a + s.head + s.rows.reduce(function (x, y) { return x + y; }, 0); }, 0) + m.bottom + m.foot; };
    var sizes = [9, 8, 7.5];
    for (var i = 0; i < sizes.length; i++) { var t = total(measure(sizes[i])); if (t <= H) return { pt: sizes[i], pages: 1, breaks: [], h: Math.round(t) }; }
    var m = measure(7.5), breaks = [], pages = 1, left = H - m.head - m.thead;
    m.secs.forEach(function (s, k) {
      var start = s.head + s.rows.slice(0, 2).reduce(function (a, b) { return a + b; }, 0), all = s.head + s.rows.reduce(function (a, b) { return a + b; }, 0);
      if (k > 0 && start > left) { breaks.push(k); pages++; left = H - m.thead; }
      left -= all; while (left < 0) { pages++; left += H - m.thead; }
    });
    if (m.bottom + m.foot > left) pages++;
    return { pt: 7.5, pages: pages, breaks: breaks, h: Math.round(total(m)) };
  }
  /* ---- 2.107.0 (R-123 part 3, decisions 2621, 2624, 2625): Edit rows laid out like the page. rosEditView is what the editor draws besides the
   * boxes: each row's ▶ number, whether it rolls, the time it prints (its own, else worked out from the kickoff), whether its name is long; and the
   * foot's "Fits on N pages · rows · checks open", all from the rows as they are before Save. ev null = a school's template (no times, no files):
   * its fit is worked out on a made-up 7:00 PM game of that school. */
  var ROS_LONG = 32;  // a printed name longer than this offers Shorten… (2621)
  function rosEditView(M, ev, rows, o) {
    o = o || {};
    var tmpl = !ev, e = ev || { key: '\u0000template', name: str(o.school) + ' template', type: 'Football', date: '', start: '19:00', home: str(o.school), away: '', shifts: [] };
    var clean = (rows || []).map(rosEditRow), D = runOfShow(M, e, { now: o.now, rows: clean, tmpl: tmpl });
    var R = tmpl ? null : gameRundown(M, e), rd = Object.assign({}, R ? R.rd : { info: '' }, { rows: rosWithPlays(M, e, clean), usual: tmpl });
    var shifted = rosShiftRows(rd, e), po = rosPlayOrder(M, e, rd), fit = rosFit(D);
    return {
      rows: clean.map(function (r, i) {
        var f = tmpl ? null : po.byRow[i], own = str(shifted[i] && shifted[i].time), auto = tmpl || own ? '' : rosClockTime(e, r.section, r.clock);
        return { n: f ? f.n : '', roll: rosRolls(rd.rows[i]), time: tmpl ? '' : own || auto || '', auto: !!auto && !own, short: rosShortName(r.seg), long: rosShortName(r.seg).length > ROS_LONG };
      }),
      pages: fit.pages, pt: fit.pt, count: clean.filter(function (r) { return r.seg; }).length, checks: tmpl ? 0 : D.checks.length, D: D
    };
  }
  /** The foot's words (2625): "Fits on 1 page · 38 rows · 2 checks open". */
  function rosEditFoot(V, tmpl) {
    var fr = V.D && V.D.front;  // R-148: the front page is page 1
    return (fr ? 'Front page + ' : '') + (V.pages > 1 ? (fr ? 'needs ' : 'Needs ') + V.pages + ' pages' : (fr ? 'fits on 1 page' : 'Fits on 1 page')) + ' · ' + V.count + (V.count === 1 ? ' row' : ' rows') + (tmpl ? '' : ' · ' + (V.checks ? V.checks + (V.checks === 1 ? ' check' : ' checks') + ' open' : 'no checks open'));
  }
  /* Shorten… (2621): Claude gives one shorter name for a printed row; you take it or not. The rules, the schema, and the answer's clean-up. */
  var AI_SHORT_RULES = [
    'You shorten one line of a football game\'s run of show (a printed rundown the crew reads in the booth).',
    '- Give one shorter name that keeps what the line is about, at most ' + ROS_LONG + ' characters, in plain words. Keep proper names of sponsors and schools.',
    '- Students\' names may show as "Student"; never add a person\'s name.',
    '- No line starts with =, +, - or @. Answer only in the form asked.'
  ].join('\n');
  var AI_SHORT_SCHEMA = { type: 'object', additionalProperties: false, required: ['name'], properties: { name: { type: 'string' } } };
  /** Claude's answer → the name to offer ('' when it isn't shorter than the full one, or is empty). */
  function aiShortNameText(data, full) {
    var t = fileText(str(data && data.name)).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').replace(/^[=+\-@\s]+/, '').trim();
    return t && t.length <= 60 && t.length < str(full).trim().length ? t : '';
  }
  function rosCrewMode0(D) { return ROS_CREW_MODES.indexOf(str(D && D.crewMode)) >= 0 ? D.crewMode : 'Off'; }
  /** Look v2 as one HTML page (tables only, so Google's PDF maker draws it as the browser does). Every value is escaped. */
  /** 2.111.0 (R-125 part 2, 2705): the two teams' logos left of the title, 40 px high (the header's own height, so the page fits as before).
   * imgs: { <Drive id or link>: data: URL } the server read (the page passes its own: a link as itself); a logo it couldn't read is left out.
   * Only a data:image URL or an https link is drawn (htmlEsc on the link). */
  function rosLogoCell(D, imgs) {
    var srcs = (D.logos || []).map(function (l) { var u = str((imgs || {})[l.id || l.link]); return logoSrcOk(u) ? { u: u, n: l.name } : null; }).filter(Boolean);
    if (!srcs.length) return '';
    return '<td style="width:1%;white-space:nowrap;padding-right:8px;vertical-align:middle">' + srcs.map(function (x) { return '<img src="' + htmlEsc(x.u) + '" alt="' + htmlEsc(x.n) + '" style="height:40px;width:auto;max-width:72px;margin-right:4px;vertical-align:middle">'; }).join('') + '</td>';
  }
  /* 2.112.2 (R-144, his Nov 13 ask): "(template slot)" is for the Preview only. Every final copy (Print, Make PDF, the Drive file the game-day
   * email links, the ad copy page) drops it and the space it leaves; the data (runOfShow) keeps it. */
  var ROS_SLOT_MARK_RE = /\s*\(template slot(?:, guessed from the file name)?\)/gi;
  function rosFinalText(text) { return str(text).replace(ROS_SLOT_MARK_RE, ' ').replace(/\s{2,}/g, ' ').trim(); }
  /** The run of show as every final copy prints it: a copy of D without the template slot words. */
  function rosFinal(D) {
    if (!D) return D;
    var has = function (t) { return /\(template slot/i.test(str(t)); }, out = Object.assign({}, D);  // only what carries the words changes, so any other page keeps its hash
    if (D.sections) out.sections = D.sections.map(function (s) { return !(s.rows || []).some(function (r) { return has(r.notes); }) ? s : Object.assign({}, s, { rows: s.rows.map(function (r) { return has(r.notes) ? Object.assign({}, r, { notes: rosFinalText(r.notes) }) : r; }) }); });
    if (D.media) out.media = D.media.map(function (m) { return has(m.when) ? Object.assign({}, m, { when: rosFinalText(m.when) }) : m; });
    return out;
  }
  /** R-148: the front page's HTML (page 1), then the app's own page break, so the rundown starts at the top of page 2. stripe and times are
   * the rundown header's own cells (the same look). */
  function rosFrontHtml(D, imgs, stripe, times) {
    var e = htmlEsc, F = D.front, fit = rosFrontFit(F);
    var logo = function (side) {
      var l = (D.logos || []).filter(function (x) { return x.side === side; })[0], u = l ? str((imgs || {})[l.id || l.link]) : '';
      return logoSrcOk(u) ? '<td style="width:1%"><img src="' + e(u) + '" alt="' + e(l.name) + '"></td>' : '';
    };
    var team = function (x, right) { return '<td' + (right ? ' style="text-align:right"' : '') + '><div class="sn">' + e(x.name) + '</div><div class="ms">' + e([x.mascot, x.label].filter(Boolean).join(' · ')) + '</div></td>'; };
    var game = F.home || F.away ? '<table class="gm"><tr>' + (F.home ? logo('home') + team(F.home) : '') + (F.home && F.away ? '<td class="vs">vs</td>' : '') + (F.away ? team(F.away, !!F.home) + logo('away') : '') + '</tr></table>' : '';
    var n = 0; F.blocks.forEach(function (b) { n += b.everyone ? b.attending.length : b.rows.length; });
    var one = F.blocks.length === 1 ? F.blocks[0] : null;
    var h2 = '<div class="h2">Crew' + (one && one.work ? ' <span>· Work ' + e(one.work) + (one.everyone ? '' : ' · ' + n + (n === 1 ? ' position' : ' positions')) + '</span>' : '') + '</div>';
    var item = function (x) {
      if (x.head) return '<tr class="sh"><td colspan="2"><b>' + e(x.b.name || 'Crew') + '</b>' + (x.b.work ? ' <i>· ' + e(x.b.work) + '</i>' : '') + '</td></tr>';
      if (x.att) return '<tr class="at"><td colspan="2">' + (x.first ? '<span class="p">ATTENDING</span> ' : '') + (x.names.length ? e(x.names.join(', ')) : '<i>Nobody yet</i>') + '</td></tr>';
      var r = x.row; return '<tr><td class="p">' + e(r.pos) + '</td><td>' + (r.open ? '<i>Open</i>' : e(r.name) + (r.shadow ? ' <i>(shadowing ' + e(r.shadow) + ')</i>' : '')) + '</td></tr>';
    };
    var crew = F.set ?
      '<table class="fc" style="font-size:' + fit.pt + 'pt"><tr>' + fit.columns.map(function (c) { return '<td style="width:' + (fit.columns.length > 1 ? Math.floor(100 / fit.columns.length) : 60) + '%"><table class="fl">' + c.filter(function (x) { return !(x.head && one); }).map(item).join('') + '</table></td>'; }).join('') + (fit.columns.length === 1 ? '<td></td>' : '') + '</tr></table>' :
      '<div class="sub" style="font-size:11pt;padding:6px 0">Crew not set yet</div>';
    return '<div class="fp" data-front="1"><table class="stripe"><tr>' + stripe + '</tr></table>' +
      '<table class="hd"><tr><td><div class="h1">' + e(D.title) + '</div><div class="sub"><b>PiRaiders · Run of show · ' + e(D.version) + (D.draft ? ' · Draft' : '') + ' · Front page</b>' + e([''].concat([D.theme, D.date, D.venue].filter(Boolean)).join(' · ')) + '</div></td>' +
      '<td style="text-align:right;width:1%;white-space:nowrap"><table style="width:auto;margin-left:auto"><tr>' + times + '</tr></table></td></tr></table>' +
      game + h2 + crew +
      '<table class="ft" style="margin-top:8px"><tr><td>' + e(D.version + ' · Made ' + D.made + ' · Front page') + '</td><td style="text-align:right">PiRaiders · ' + e(D.look) + '</td></tr></table></div><div class="pb"></div>';
  }
  /** The page. o.preview: the on-screen Preview (Preview window, Edit rows › Preview the PDF), which keeps "(template slot)"; anything else is a final copy (R-144). */
  function runOfShowHtml(D, imgs, o) {
    if (!(o && o.preview)) D = rosFinal(D);
    var e = htmlEsc, c1 = hexColor(D.colors[0]) || '#2e6b3f', c2 = hexColor(D.colors[1]) || c1, fit = rosFit(D), pt = fit.pt, crewMode = rosCrewMode0(D);
    var secs = rosPrintSecs(D), pm = rosAllPm(secs);
    var css = '@page{size:11in 8.5in;margin:0.3in 0.4in}*{box-sizing:border-box}html,body{margin:0;background:#fff;color:#16181d}' +
      'body{font:' + pt + 'pt/1.2 Inter,Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'table{border-collapse:collapse;width:100%}td,th{vertical-align:top}' +
      '.stripe td{height:7px;padding:0}.hd td{padding:5px 0 5px;vertical-align:bottom}' +
      '.h1{font-size:18pt;line-height:1.05;margin:0 0 3px;font-weight:800}.sub{color:#5d6470;font-size:9pt}.sub b{color:' + c1 + ';letter-spacing:.08em;text-transform:uppercase;font-size:7.5pt}' +
      '.tm{border:1px solid #d9dde3;border-radius:6px;padding:2px 8px 3px;min-width:70px;text-align:left;white-space:nowrap}.tm b{display:block;font-size:6.5pt;letter-spacing:.1em;text-transform:uppercase;color:#5d6470}' +
      '.tm span{font-size:12pt;line-height:1.1;font-weight:800}.tm i{display:block;font-style:normal;font-size:6.8pt;color:#5d6470}.tm.key{background:' + c1 + ';border-color:' + c1 + ';color:#fff}.tm.key b,.tm.key i{color:#e8ecf2}' +
      '.crew td{background:#eef1f5;padding:4px 10px;font-size:8.5pt;line-height:1.55}.crew .c{white-space:nowrap}.crew em{font-style:normal;font-weight:700;font-size:7pt;letter-spacing:.06em;color:' + c1 + ';margin:0 4px 0 10px}.crew .lab{font-weight:800;letter-spacing:.1em;font-size:7pt;color:#5d6470}' +
      '.rd{table-layout:fixed}.rd thead{display:table-header-group}.rd th{background:' + c1 + ';color:#fff;font-size:6.5pt;letter-spacing:.1em;text-transform:uppercase;text-align:left;padding:2.5px 4.5px;white-space:nowrap;overflow:hidden}' +
      '.rd td{padding:1px 4.5px;border-bottom:1px solid #d9dde3;overflow-wrap:anywhere;word-break:break-word}.bt,.bt tr,.ft{page-break-inside:avoid;break-inside:avoid}.rd tr{page-break-inside:avoid;break-inside:avoid}' +
      '.rd .ck{font-weight:800;white-space:nowrap}.rd .tt{color:#5d6470;white-space:nowrap}.rd .sg{font-weight:600}.rd .ln{font-weight:700;white-space:nowrap}.rd .nt{color:#2c313a}' +
      '.rd .sec td{background:#eef1f5;font-weight:800;font-size:' + (pt - 1) + 'pt;letter-spacing:.08em;text-transform:uppercase;padding:1.5px 4.5px;border-bottom:0;page-break-after:avoid;break-after:avoid}.rd .sec .sp{float:right;font-weight:600;letter-spacing:0;text-transform:none;color:#5d6470}' +
      '.rd .roll td{background:#fff3c4}.rd .roll td.ck{box-shadow:inset 3px 0 0 #d9a400}.m{background:#d9a400;color:#fff;font-weight:800;font-size:' + Math.min(7, pt - 1) + 'pt;border-radius:3px;padding:0 4px;margin-left:5px;white-space:nowrap}.m.t{background:#8a8f98}' +
      '.pb{page-break-before:always;break-before:page;height:0}' +
      '.hot{font-weight:800;color:#6b4f00}.flag{color:#b4400f;font-weight:700}.bt td{padding:7px 0 0;vertical-align:top}.h2{font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;margin:0 0 3px;color:' + c1 + ';font-weight:700}.h2 span{font-weight:400;letter-spacing:0;text-transform:none;color:#5d6470}' +
      '.md td{font-size:7pt;line-height:1.2;padding:1.5px 6px 1.5px 0;border-bottom:1px solid #d9dde3;width:25%}.md .n{display:inline-block;min-width:16px;font-weight:800;color:#6b4f00}.md i{font-style:normal;color:#5d6470;font-size:6.5pt}' +
      '.ckl{margin:0;padding-left:16px;font-size:8pt}.ft td{padding-top:5px;font-size:7pt;color:#5d6470;border-top:1px solid #d9dde3}' +
      '.cp td{padding:3px 8px;border-bottom:1px solid #d9dde3;font-size:10pt}.cp .p{font-weight:800;color:' + c1 + ';width:120px;font-size:8.5pt;letter-spacing:.06em}' +
      // R-148: the front page, one page high and never taller (overflow hidden is the safety net; rosFrontFit makes it fit)
      '.fp{height:552pt;overflow:hidden;font-size:10pt}.gm{background:#eef1f5;margin:8px 0 10px}.gm td{padding:8px 12px;vertical-align:middle}.gm .sn{font-size:15pt;line-height:1.1;font-weight:800}.gm .ms{color:#5d6470;font-size:9pt}' +
      '.gm .vs{font-weight:800;color:#5d6470;text-align:center;font-size:12pt;width:40px}.gm img{height:48px;width:auto;max-width:86px}.fc>tbody>tr>td{padding:0 7px;vertical-align:top}.fc>tbody>tr>td:first-child{padding-left:0}.fc>tbody>tr>td:last-child{padding-right:0}' +
      '.fl td{padding:2px 6px;border-bottom:1px solid #d9dde3}.fl .p{font-weight:800;color:' + c1 + ';width:9em;letter-spacing:.06em;font-size:.85em;white-space:nowrap}.fl i{font-style:normal;color:#5d6470}.fl .sh td{border-bottom:0;padding:6px 0 2px}.fl .at td{padding:3px 0;border-bottom:0}';
    var stripe = c2 && c2 !== c1 ? '<td style="background:' + c1 + '"></td><td style="background:' + c2 + '"></td>' : '<td colspan="2" style="background:' + c1 + '"></td>';
    var times = (D.times || []).map(function (t) { return '<td style="padding-left:6px"><div class="tm' + (t.key ? ' key' : '') + '"><b>' + e(t.label) + '</b><span>' + e(t.value) + '</span>' + (t.sub ? '<i>' + e(t.sub) + '</i>' : '') + '</div></td>'; }).join('');
    var crew = (D.crew || []).length ? D.crew.map(function (c) { return '<span class="c"><em>' + e(c.pos) + '</em>' + e(c.name) + '</span>'; }).join(' ') : ' <span style="color:#5d6470">No crew yet</span>';
    var cols = '<colgroup><col style="width:' + ROS_COLS.ck + 'pt"><col style="width:' + ROS_COLS.tt + 'pt"><col style="width:' + Math.round(ROS_COLS.sg * 1000) / 10 + '%"><col style="width:' + ROS_COLS.da + 'pt"><col style="width:' + ROS_COLS.au + 'pt"><col style="width:' + ROS_COLS.ln + 'pt"><col></colgroup>';
    var thead = '<thead><tr><th>Clock</th><th>' + (pm ? 'Time · PM' : 'Time') + '</th><th>Segment</th><th>Display</th><th>Audio</th><th>Length</th><th>Cue</th></tr></thead>';
    var open = '<table class="rd">' + cols + thead + '<tbody>', n = 0, body = open;
    secs.forEach(function (s, k) {
      if (fit.breaks.indexOf(k) >= 0) body += '</tbody></table><div class="pb"></div>' + open;
      if (!s.rows.length) { body += '<tr class="sec"><td colspan="7">' + e(s.name) + '<span class="sp">Nothing scheduled</span></td></tr>'; return; }
      body += '<tr class="sec"><td colspan="7">' + e(s.name) + (s.span ? '<span class="sp">' + e(s.span) + '</span>' : '') + '</td></tr>';
      s.rows.forEach(function (r) {
        n++;
        var tri = /^T/.test(r.media), mnum = tri ? r.media.slice(1) : r.media, time = pm ? str(r.time).replace(/\s*PM\b/gi, '') : str(r.time);  // bug-check: a range says PM twice
        body += '<tr' + (r.roll ? ' class="roll"' : '') + '><td class="ck">' + e(r.clock) + '</td><td class="tt">' + e(time) + '</td><td class="sg">' + e(rosShortName(r.seg)) +
          (mnum ? '<span class="m' + (tri ? ' t' : '') + '">&#9654; ' + e(mnum) + '</span>' : '') + '</td><td class="da' + (r.display === 'Video' || r.display === 'Graphic' ? ' hot' : '') + '">' + e(r.display) + '</td><td class="da">' + e(r.audio) + '</td><td class="ln">' + e(r.len) + '</td>' +
          '<td class="nt">' + (r.check ? '<span class="flag">&#9873;' + e(r.check) + '</span> ' : '') + e(r.notes) + '</td></tr>';
      });
    });
    if (!n && !secs.length) body += '<tr><td colspan="7" style="padding:12px 6px;color:#5d6470">No rundown yet. Drop the rundown file from the PiRaiders run of show skill on the event.</td></tr>';
    body += '</tbody></table>';
    var ml = D.media || [], mrows = '';
    for (var i = 0; i < ml.length; i += 4) {
      mrows += '<tr>' + [0, 1, 2, 3].map(function (j) { var m = ml[i + j]; if (!m) return '<td></td>';
        return '<td><span class="n">' + e(m.n) + '</span> <b>' + e(m.name) + '</b> <i>' + e([m.kind, m.len, m.when].filter(Boolean).join(' · ')) + '</i></td>'; }).join('') + '</tr>';
    }
    var checks = (D.checks || []).length ? '<ol class="ckl">' + D.checks.map(function (c) { return '<li>' + e(c) + '</li>'; }).join('') + '</ol>' : '';
    var bottom = (mrows ? '<table class="bt"><tr><td><div class="h2">Media to load</div><table class="md">' + mrows + '</table></td></tr></table>' : '') +
      (checks ? '<table class="bt"><tr><td><div class="h2">Check before air</div>' + checks + '</td></tr></table>' : '');
    var front = D.front ? rosFrontHtml(D, imgs, stripe, times) : '';
    var crewPage = crewMode === 'Own page' && !D.front ? '<div class="pb"></div><div class="h1" style="margin:4px 0 8px">Crew · ' + e(D.title) + '</div>' +
      ((D.crew || []).length ? '<table class="cp">' + D.crew.map(function (c) { return '<tr><td class="p">' + e(c.pos) + '</td><td>' + e(c.name) + '</td></tr>'; }).join('') + '</table>' : '<div class="sub">No crew yet</div>') : '';
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + e(D.dateShort + ' ' + D.title + ' - Run of show ' + D.version) + '</title><style>' + css + '</style></head><body>' + front +
      '<table class="stripe"><tr>' + stripe + '</tr></table>' +
      '<table class="hd"><tr>' + rosLogoCell(D, imgs) + '<td><div class="h1">' + e(D.title) + '</div><div class="sub"><b>PiRaiders · Run of show · ' + e(D.version) + (D.draft ? ' · Draft' : '') + '</b>' + e([''].concat([D.theme, D.date, D.venue].filter(Boolean)).join(' · ')) + '</div></td>' +
      '<td style="text-align:right;width:1%;white-space:nowrap"><table style="width:auto;margin-left:auto"><tr>' + times + '</tr></table></td></tr></table>' +
      (crewMode === 'Top' ? '<table class="crew"><tr><td><span class="lab">CREW</span>' + crew + '</td></tr></table>' : '') + '<div style="height:6px"></div>' +
      body + bottom + '<table class="ft"><tr><td>' + e(D.version + ' · Made ' + D.made + (D.source ? ' from ' + D.source : '')) + '</td><td style="text-align:right">PiRaiders · ' + e(D.look) + '</td></tr></table>' + crewPage + '</body></html>';
  }
  /** The ad reads for a game, in play order (decision 1130): media files with Ad copy. [{ n, name, len, when, copy, sponsor }]. */
  function adCopyItems(M, ev) {
    var R = gameRundown(M, ev), D = runOfShow(M, ev, {}), po = rosPlayOrder(M, ev, R ? R.rd : null), when = {};
    var len = {}; D.media.forEach(function (m) { when[m.n] = m.when; len[m.n] = m.len; });
    return po.list.filter(function (f) { return str(f.copy).trim(); }).map(function (f) { return { n: f.n, name: f.sponsor || f.name, file: f.name, len: f.len || len[f.n] || '', when: rosFinalText(when[f.n] || f.when), copy: str(f.copy) }; });
  }
  /** The ad copy page (decisions 1128–1129): white, Courier New 12 pt, double-spaced, the title, a line with length, game and when, ### at the end.
   * One page per ad. o: { game } (the game's line). */
  function adCopyHtml(items, o) {
    o = o || {}; var e = htmlEsc;
    var css = '@page{size:8.5in 11in;margin:1in}html,body{margin:0;background:#fff;color:#000}body{font:12pt/2 "Courier New",Courier,monospace}' +
      '.ad{page-break-after:always}.ad:last-child{page-break-after:auto}.t{font-weight:bold;text-transform:uppercase;margin:0}.l{margin:0 0 1em}.c{white-space:pre-wrap;margin:0}.end{text-align:center;margin-top:1em}';
    var pages = (items || []).map(function (a) {
      var line = [a.len, o.game, a.when].filter(Boolean).join(' · ');
      return '<div class="ad"><p class="t">' + e(a.name) + '</p>' + (line ? '<p class="l">' + e(line) + '</p>' : '') + '<p class="c">' + e(str(a.copy).replace(/\r\n?/g, '\n').trim()) + '</p><p class="end">###</p></div>';
    }).join('');
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + e((o.title || 'Ad copy')) + '</title><style>' + css + '</style></head><body>' + pages + '</body></html>';
  }
  /** "2026-10-29 East vs Sachse": a game's folder name (decision 1115). */
  function gameFolderName(ev) { return ([str(ev && ev.date), str(ev && ev.name)].filter(Boolean).join(' ').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '').slice(0, 100)) || 'Event'; }
  /** "2026-10-29 East vs Sachse - Run of show v1.pdf" and "… - Ad copy.pdf". */
  function rosFileName(ev, version) { return gameFolderName(ev) + ' - Run of show ' + (version || 'v1') + '.pdf'; }
  /** The rundown version a made run of show PDF shows, from its name ("… Run of show v3"; an old "Usual" one is the Template), '' when none. */
  function rosPdfVersionOf(name) { var m = / (v\d+|Usual|Template)$/.exec(str(name).replace(/\.pdf$/i, '')); return m ? (m[1] === 'Usual' ? 'Template' : m[1]) : ''; }
  /** 2.95.3 (R-119 #10, 2457): Make PDF's words: "Make PDF" before the first one, "Make PDF (v3)" when the rows are a version with no PDF yet
   * (after Adjust with Claude…, Edit rows or a rundown file), "Make PDF again" when this version's PDF is made. made: the app's run of show files. */
  function rosPdfLabel(made, version) {
    if (!made || !made.length) return 'Make PDF';
    return made.some(function (f) { return rosPdfVersionOf(f.name) === version; }) ? 'Make PDF again' : 'Make PDF (' + version + ')';
  }
  /** R-178 part 1 (3854): the app's run of show PDFs of this event (Notes start with ROS_MADE_NOTE), newest first. */
  function rosMadePdfs(M, ev) {
    return (M.db['Event Files'] || []).filter(function (r) { return ev && str(r['Event Key']) === ev.key && fileKind(r.Kind) === 'Run of show' && str(r.Notes).indexOf(ROS_MADE_NOTE) === 0; })
      .sort(function (a, b) { return str(b['Added At']).localeCompare(str(a['Added At'])); });
  }
  /** R-178 part 1 (3854): has the app saved a PDF of this rundown version yet? (Then the next change to the rows starts the next version.) */
  function rosPdfMadeFor(M, ev, version) { return rosMadePdfs(M, ev).some(function (r) { return rosPdfVersionOf(r.Name) === version; }); }
  /** R-178 part 1 (3854): is the saved PDF of this version exactly what prints now (its hash, kept on its Notes, is the run of show's)? Print in
   * Print preview saves the PDF only when it isn't, so printing twice never makes a duplicate version. D: runOfShow(M, ev). */
  function rosPdfCurrent(M, ev, D) {
    if (!D || !D.rundown) return true;
    var h = runOfShowHash(D);
    return rosMadePdfs(M, ev).some(function (r) { var m = / · ([0-9a-f]{6,})$/.exec(str(r.Notes)); return rosPdfVersionOf(r.Name) === D.version && !!m && m[1] === h; });  // a PDF made while a logo couldn't be read (hash + "0") is made again, as the server does
  }
  function adCopyFileName(ev) { return gameFolderName(ev) + ' - Ad copy.pdf'; }
  /** Where a file belongs (1125): 'media' when the same file is on more than one event, else 'game'. */
  function mediaHome(db, row) {
    var evs = {}, onSponsor = false; fileCopies(db, row).forEach(function (r) { if (!str(r['Event Key'])) onSponsor = true; else evs[str(r['Event Key'])] = 1; });
    return onSponsor || Object.keys(evs).length > 1 ? 'media' : 'game';  // 2.46.0 (1332): a sponsor's ad lives in Media
  }
  /** When an event is over for Next game (2.39.1, your Discuss on 1138): its last shift's Work end, else its own end, else the next midnight. */
  function eventOverAt(ev) {
    if (!ev) return '';
    var end = '';
    (ev.shifts || []).forEach(function (s) { if (!s.cancelled && isDT(s.end) && s.end > end) end = s.end; });
    if (!end && ev.endDT) end = ev.endDT;
    if (!end && isDate(ev.date)) end = addDays(ev.date, 1) + 'T00:00';
    return end;
  }
  /** Does an event have something for the TriCaster (a rundown or a Media file)? */
  function eventHasMedia(M, ev) {
    if (!ev) return false;
    return eventFileRows(M, ev).some(function (r) { return fileKind(r.Kind) === 'Media' || fileKind(r.Kind) === 'Rundown'; }) || !!usualRundown(M, ev);  // R-125 part 4b: a file on every game that fits counts  // 2.73.0 (1952): a game that follows its usual run of show
  }
  /** The event PiRaiders › Next game holds (1118; 2.39.1, your Discuss on 1137 and 1138): the next crew event that has a rundown or media files,
   * streamed on BoxCast or not (band night, coronation), not cancelled and not over yet (its Work end hasn't passed), so a morning track meet
   * hands over to the evening game the same day. null when there's none. */
  function nextGameEvent(M, now) {
    now = str(now || M.now).slice(0, 16);
    return M.events.filter(function (e) { return !e.cancelled && !e.independent && isDate(e.date) && eventOverAt(e) > now && eventHasMedia(M, e); })
      .sort(function (a, b) { return eventOverAt(a).localeCompare(eventOverAt(b)) || (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); })[0] || null;  // 2.39.1 bug-check: the one that ends first, so an all-day event never hides the evening game
  }
  /** Settings › "Next Game: <year>": { event, date, copies, media, at }. Q-027 part 1a: the morning run keeps only which event it made PDFs for
   * (copies and media stay empty); copies listed by an older version are taken out of Next game once. triCasterAutoTicks is gone. */
  function nextGameRecord(S, year) { var v = null; try { v = JSON.parse(str(S[NEXT_GAME_PREFIX + year]) || 'null'); } catch (e) { v = null; } return v && typeof v === 'object' ? v : null; }
  /** The app's newest run of show PDF and ad copy PDF on an event (the files Make PDF wrote): { ros, ad } (an eventFiles entry, or null).
   * o.demo: the preview's pretend files count too (they have no Drive file). */
  function rosAppPdfs(M, ev, o) {
    o = o || {}; var ros = null, ad = null; if (!ev) return { ros: ros, ad: ad };
    var vOf = function (f) { var m = / v(\d+)$/.exec(f.name); return m ? +m[1] : 0; };  // 2.73.0: the template one ("Run of show Template", once "Usual") is 0, under v1
    var newer = function (f, g) { var a = (f.name === rosFileName(ev, 'v' + vOf(f)).replace(/\.pdf$/, '') || f.name === adCopyFileName(ev).replace(/\.pdf$/, '')) ? 1 : 0, b = (g.name === rosFileName(ev, 'v' + vOf(g)).replace(/\.pdf$/, '') || g.name === adCopyFileName(ev).replace(/\.pdf$/, '')) ? 1 : 0;
      return a !== b ? a > b : str(f.row['Added At']) > str(g.row['Added At']); };  // 2.39.1 bug-check: after a date or opponent change, the PDF named for the game as it is now
    eventFiles(M, ev).forEach(function (f) {
      if ((f.demo && !o.demo) || (!f.driveId && !(o.demo && f.demo))) return;
      if (str(f.row.Notes).indexOf(ROS_MADE_NOTE) !== 0) return;
      if (f.kind === 'Run of show') { if (!ros || vOf(f) > vOf(ros) || (vOf(f) === vOf(ros) && newer(f, ros))) ros = f; }  // bug-check: only the newest version
      else if (/ad copy/i.test(f.name)) { if (!ad || newer(f, ad)) ad = f; }
    });
    return { ros: ros, ad: ad };
  }
  /** 2.81.0 (R-112, your Change on 1966): the events today with a run of show PDF the app made, for the game-day email and the Print To-do.
   * [{ ev, f }] in start order; f is the newest version (rosAppPdfs). o.demo: the preview's pretend PDFs count. */
  var ROS_EMAIL_KEY = 'Run of Show Email', ROS_EMAIL_FROM = '06:00';
  function rosEmailOn(S) { return str((S || {})[ROS_EMAIL_KEY]).toUpperCase() !== 'FALSE'; }
  function rosPrintDue(M, o) {
    var today = dayOf(M.now);
    return (M.events || []).filter(function (ev) { return !ev.cancelled && !ev.independent && !ev.old && ev.date === today; })
      .map(function (ev) { return { ev: ev, f: rosAppPdfs(M, ev, o).ros }; }).filter(function (x) { return x.f; })
      .sort(function (a, b) { return (a.ev.startDT || a.ev.date).localeCompare(b.ev.startDT || b.ev.date) || a.ev.key.localeCompare(b.ev.key); });
  }
  /** The game-day email to you (R-112): subject, text and html for one event's run of show. url = the app's link ('' = none). */
  function rosPrintEmail(M, x, url) {
    var ev = x.ev, f = x.f, D = runOfShow(M, ev, {}), when = D.times.map(function (t) { return t.label + ' ' + t.value; }).join(' · ');
    var link = f.driveId ? 'https://drive.google.com/file/d/' + encodeURIComponent(f.driveId) + '/view' : '';
    var subject = 'Run of show to print: ' + fmtDate(ev.date) + ' ' + ev.name + ' (' + D.version + ')';
    var lines = ['Today’s run of show for ' + ev.name + ' is attached, ready to print.', when, D.draft ? 'It is still a draft: ' + plural(D.checks.length, 'check') + ' open on its Files.' : '', link ? 'In Drive: ' + link : '', url ? 'Open the app: ' + url : '', '', 'Turn this email off in Settings › Crews › Run of show.'];
    var esc2 = function (t) { return str(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#1f2328"><p>Today’s run of show for <b>' + esc2(ev.name) + '</b> is attached, ready to print.</p>' + (when ? '<p>' + esc2(when) + '</p>' : '') +
      (D.draft ? '<p style="color:#9a6700">It is still a draft: ' + esc2(plural(D.checks.length, 'check')) + ' open on its Files.</p>' : '') +
      (link ? '<p><a href="' + esc2(link) + '">Open it in Drive</a>' + (url ? ' · <a href="' + esc2(url) + '">Open the app</a>' : '') + '</p>' : url ? '<p><a href="' + esc2(url) + '">Open the app</a></p>' : '') +
      '<p style="color:#57606a;font-size:12px">Turn this email off in Settings › Crews › Run of show.</p></div>';
    return { subject: subject, text: lines.filter(function (l, i) { return l || i === 5; }).join('\n'), html: html, version: D.version };
  }
  /** A fingerprint of what the run of show shows, so the app re-makes the PDF only when something changed. */
  function runOfShowHash(D) { var d = Object.assign({}, rosFinal(D)); delete d.made; return hashText(JSON.stringify(d)).slice(0, 12); }  // 2.112.2 (R-144): the final copy, so a PDF made with "(template slot)" is made again

  /* ---- 2.73.0 (R-92 part 1, your Keep on 1948–1960): the usual run of show per school, so a football game has a run of show without an AV sheet.
   * Each school's usual one is a Settings line ("Usual Run of Show: High", JSON rows) made by Make from this year's games… (usualRosFrom) and edited
   * in Crews › Setup › Events › Run of show. A home football game with no rundown of its own follows it (usualRundown, through gameRundown) as version
   * "Usual", with each pregame time worked out from the kickoff (rosClockTime). A row can play the Cheer, Team or Band video: each game uses its own
   * file of that kind (rosWithPlays, through Video names). Edit rows gives a game its own copy (a Rundown row tagged USUAL_COPY_NOTE). The script's
   * times, found by the server (scriptTimeFinds, no AI) and kept on the Script row's Data, are checked against the run of show (rosScriptChecks). */
  var USUAL_ROS_PREFIX = 'Usual Run of Show: ', USUAL_ROS_MAX = 80, USUAL_ROS_LABEL = 'Template';  // 2.81.0 (your Change on 1961): was 'Usual' (a PDF named "… Run of show Usual" is still this version, gas/Media.gs)
  var USUAL_PLAYS = [['', 'Nothing fixed'], ['cheer', 'Cheer video'], ['team', 'Team video'], ['band', 'Home band video']];
  var USUAL_COPY_NOTE = 'From the usual run of show';  // a tag: a game's own copy made by Edit rows (Start over from the usual one finds it). Never reword.
  /** One row as the editor and the usual one keep it (every cell cleaned and cut to size; a clock is m:ss or End). */
  function rosEditRow(r) {
    r = r || {};
    var cut = function (v, n) { return fileText(v).slice(0, n); }, plays = str(r.plays), clock = cut(r.clock, 8).replace(/\s+/g, '');
    if (!/^\d{1,3}:\d{2}$/.test(clock)) clock = /^end$/i.test(clock) ? 'End' : '';
    var time = parseTimeText(r.time, true);
    return { section: rosSection(cut(r.section, 40)), clock: clock, time: time ? fmtTime(time) : '', seg: cut(r.seg, 120), display: cut(rosWord(cut(r.display, 20), ['Logo', 'Live', 'Video', 'Graphic']), 20),
      audio: cut(r.audio, 40), len: cut(r.len, 8), media: cut(r.media, 120), plays: USUAL_PLAYS.some(function (p) { return p[0] === plays; }) ? plays : '', notes: cut(r.notes, 300), check: cut(r.check, 300) };
  }
  /** A school's usual run of show: [row] (no times of day: they come from each game's kickoff). */
  function usualRos(S, school) {
    var v = []; try { v = JSON.parse(str((S || {})[USUAL_ROS_PREFIX + str(school)]) || '[]'); } catch (e) { v = []; }
    if (!Array.isArray(v)) return [];
    return v.filter(function (r) { return r && typeof r === 'object'; }).map(rosEditRow).filter(function (r) { return r.seg; }).slice(0, USUAL_ROS_MAX)
      .map(function (r) { r.time = ''; r.check = ''; return r; });
  }
  /** The Settings value for a list of rows ('' when there are none). */
  function usualRosValue(rows) {
    var v = (rows || []).map(rosEditRow).filter(function (r) { return r.seg; }).slice(0, USUAL_ROS_MAX).map(function (r) {
      var o = {}; ['section', 'clock', 'seg', 'display', 'audio', 'len', 'media', 'plays', 'notes'].forEach(function (k) { if (r[k]) o[k] = r[k]; }); return o;
    });
    return v.length ? JSON.stringify(v) : '';
  }
  /** The schools that can have a usual run of show: the home schools of this year's football games (High and East when there are none). */
  function usualRosSchools(M) {
    var out = []; (M.events || []).forEach(function (ev) { var h = str(ev.home); if (h && /football/i.test(str(ev.type)) && out.indexOf(h) < 0) out.push(h); });
    return out.length ? out.sort() : ['East', 'High'];
  }
  /** Which school's usual run of show a game follows (1949): a home varsity football game's home school (a crosstown game: the home school). '' otherwise. */
  function usualRosSchool(M, ev) {
    if (!ev || ev.cancelled || ev.independent || ev.old || !/football/i.test(str(ev.type))) return '';
    return str(ev.home);
  }
  /** The game's file for a fixed video (1951): a Video on the game that Video names (or its name's words) say is that kind. null when there's none. */
  function rosPlaysFile(M, ev, kind) {
    if (!kind) return null;
    return mediaFiles(M, ev).filter(function (f) { var k = fixedVideo(M.settings, ev, f).kind; return f.playsAs === 'Video' && (k === kind || (kind === 'cheer' && /^cheer/.test(k))); })
      .sort(function (a, b) { return str(a.row['Added At']).localeCompare(str(b.row['Added At'])) || a.name.localeCompare(b.name); })[0] || null;
  }
  /** Rows with Plays set take the game's file of that kind by name (so the play order matches it); with none, the row's own name (a "no file" check). */
  function rosWithPlays(M, ev, rows) {
    return (rows || []).map(function (r) {
      if (!r || !r.plays) return r;
      var f = rosPlaysFile(M, ev, r.plays);
      return Object.assign({}, r, { display: r.display === 'Video' || r.display === 'Graphic' ? r.display : 'Video', media: f ? f.name : (str(r.media) || str(r.seg)), len: r.len || (f ? f.len : '') });
    });
  }
  /** A game's run of show from its school's usual one (1952): { usual: true, school, version: 0, rd, cleared: {} } or null. */
  function usualRundown(M, ev) {
    var school = usualRosSchool(M, ev); if (!school) return null;
    var rows = usualRos(M.settings, school); if (!rows.length) return null;
    return { row: null, key: '', version: 0, usual: true, school: school, rd: { rows: rosWithPlays(M, ev, rows), info: school + '’s run of show template', problems: [], usual: true }, cleared: {} };  // 2.108.0 (R-124): a template row's File isn't typed on the game
  }
  /** The run of show a game prints (one rule for the page, the PDF, Next game, ad copy and the media checks): its own rundown, else its school's usual one. */
  function gameRundown(M, ev) {
    var R = eventRundown(M, ev);
    if (R) { if ((R.rd.rows || []).some(function (r) { return r && r.plays; })) R.rd = Object.assign({}, R.rd, { rows: rosWithPlays(M, ev, R.rd.rows) }); return R; }
    return usualRundown(M, ev);
  }
  /** Is the game's own rundown a copy of the usual one made by Edit rows (Start over from the usual one can take it away)? */
  function rundownFromUsual(R) { return !!(R && R.row && str(R.row.Notes).indexOf(USUAL_COPY_NOTE) === 0); }
  /** Seconds after midnight a pregame row happens, from the kickoff and its countdown clock (60:00 before a 7:00 kickoff = 6:00 PM). NaN when it can't be told. */
  function rosClockSecs(ev, section, clock) {
    if (rosSection(section) !== 'Pregame' || !ev || !isTime(ev.start)) return NaN;
    var m = /^(\d{1,3}):(\d{2})$/.exec(str(clock)); if (!m) return NaN;
    var s = timeMin(ev.start) * 60 - (+m[1] * 60 + +m[2]); return s >= 0 ? s : NaN;
  }
  /** A pregame row's time of day from the kickoff ("6:22 PM"); '' when it can't be told. */
  function rosClockTime(ev, section, clock) {
    var s = rosClockSecs(ev, section, clock); if (isNaN(s)) return '';
    var mm = Math.floor(s / 60); return fmtTime(pad(Math.floor(mm / 60)) + ':' + pad(mm % 60));
  }
  /** 2.106.0 (R-123 part 2, 2622, 2623): where a media file's When puts it in the night, one place per time (";" between them):
   * [{ sec, clock, when }]. A pregame number is the countdown clock, as the AV sheets and their import write it ("Pregame 50:00"); with AM or PM
   * it is a time of day, turned into the clock from the kickoff. [] for a When that names no part of the night (blank, "Pregame", If time allows). */
  function whenPlaces(w, ev) {
    var seen = {};
    return str(w).split(/\s*;\s*/).map(function (p) {
      p = p.trim(); if (!p || whenVague(p)) return null;
      var k = rosSectionOrder(p); if (k >= ROS_SECTIONS.length) return null;
      var sec = ROS_SECTIONS[k], n = norm(p), clock = '';
      if (/Quarter$/.test(sec)) clock = /two.?minute|2.?min/.test(n) ? '2:00' : '0:00';
      else if (sec === 'Pregame') {
        var m = /(?:^|[^\d:])(\d{1,3}):([0-5]\d)(?![\d:])\s*([ap]\.?m\.?)?/i.exec(p);  // bug-check: "1000:00" and "99:99" aren't clocks
        if (m && m[3]) {
          var t = parseTimeText(m[1] + ':' + m[2] + ' ' + m[3].replace(/\./g, ''), true), s = t && ev && isTime(ev.start) ? (timeMin(ev.start) - timeMin(t)) * 60 : -1;
          if (!(s >= 0)) return null;  // a time of day with no kickoff to count from, or after it
          clock = Math.floor(s / 60) + ':' + pad(s % 60);
        } else if (m) clock = m[1] + ':' + m[2];
        else if (/\d|\b[ap]\.?m\b/.test(n)) return null;  // a number that isn't a clock or a time: no guess
        if (clock && +clock.split(':')[0] > 180) return null;  // more than 3 hours before kickoff isn't the pregame show
      }
      if (seen[sec + '|' + clock]) return null; seen[sec + '|' + clock] = 1;  // bug-check: "Halftime; Halftime" is one row
      return { sec: sec, clock: clock, when: p };
    }).filter(Boolean);
  }
  /** Where a placed When's row goes in its section: a pregame clock after the rows at or above it (as the usual slots go); a two-minute warning
   * before the quarter's end; anything else at the end of the section. */
  function whenRowAt(rows, x) {
    var secs = function (c) { var m = /^(\d{1,3}):(\d{2})$/.exec(str(c)); return m ? +m[1] * 60 + +m[2] : -1; }, want = secs(x.clock);
    for (var i = 0; i < rows.length; i++) {
      if (x.sec === 'Pregame' && want >= 0 && secs(rows[i].clock) >= 0 && secs(rows[i].clock) < want) return i;
      if (x.clock === '2:00' && /^(end|0?0:00)$/i.test(str(rows[i].clock))) return i;
    }
    return rows.length;
  }
  /** 2.106.0 (R-123 part 2, 2622): the When pick on a media file (Event › Files › Media). [{ group, label, sub, when }]: for a game with quarters
   * the quarter ends, the two-minute warnings and Halftime first (where most ads go; 5-second test, 2646), then the game's own pregame rows with
   * a clock ("After Hype Video", sub "6:10 PM · 50 min before kickoff"; saves "Pregame 50:00"), then If time allows. Another time… is the view's. */
  function whenChoices(M, ev) {
    var out = [], R = gameRundown(M, ev), rows = R ? rosShiftRows(R.rd, ev) : [], seen = {}, quarters = /football/i.test(str(ev && ev.type));
    var pre = [], preCh = [];
    var before = function (c) { var m = /^(\d{1,3}):(\d{2})$/.exec(c); return !m ? c : m[2] === '00' ? +m[1] + ' min before ' + (/football/i.test(str(ev && ev.type)) ? 'kickoff' : 'the start') : c + ' before ' + (/football/i.test(str(ev && ev.type)) ? 'kickoff' : 'the start'); };
    rosGroups({ rows: rows }).forEach(function (g) {
      if (/Quarter$/.test(g.name)) quarters = true;
      if (g.name !== 'Pregame') return;
      g.idx.forEach(function (i) { var r = rows[i]; if (/^\d{1,3}:\d{2}$/.test(str(r.clock))) pre.push(r); });
    });
    pre.forEach(function (r, i) {  // the last row at a clock is the neighbour (a picked row goes after every row at its clock)
      var nx = pre[i + 1]; if (nx && nx.clock === r.clock) return;
      if (seen['c' + r.clock]) return; seen['c' + r.clock] = 1;
      var t = str(r.time) || rosClockTime(ev, 'Pregame', r.clock);
      preCh.push({ group: 'Pregame', label: 'After ' + rosShortName(r.seg), sub: (t ? t + ' · ' : '') + before(r.clock), when: 'Pregame ' + r.clock });
    });
    if (quarters) ['End of 1st Q', 'Two-minute warning, 2nd Q', 'End of 2nd Q', 'Halftime', 'End of 3rd Q', 'Two-minute warning, 4th Q', 'End of 4th Q']
      .forEach(function (x) { out.push({ group: 'During the game', label: x, sub: '', when: x }); });
    out = out.concat(preCh);
    out.push({ group: 'Other', label: 'If time allows', sub: '', when: 'If time allows' });
    return out;
  }
  /** The When with one more time added ("End of 2nd Q; End of 4th Q"); a time already there isn't added twice. 80 characters at most (the box's). */
  function whenAdd(cur, add) {
    var parts = str(cur).split(/\s*;\s*/).map(function (p) { return p.trim(); }).filter(function (p) { return p && !whenVague(p); });
    add = str(add).trim(); if (!add) return parts.join('; ');
    if (whenVague(add)) return add;  // "If time allows" stands alone
    if (parts.map(norm).indexOf(norm(add)) < 0) parts.push(add);
    var s = parts.join('; '); return s.length <= 80 ? s : str(cur).slice(0, 80);
  }
  /** The script's times (1954), by code: each pregame row the script names (two shared words, or its one word) with the time the script gives it,
   * the one nearest the row's own time. [{ seg, at: 'HH:MM' }]. Nothing of the script is kept but the row's name and the time. */
  function scriptTimeFinds(text, rows, ev) {
    var lines = [];
    str(text).split(/\r?\n/).slice(0, 2000).forEach(function (ln) {
      var re = /(^|[^\d:])(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|am|pm|a\.m\.|p\.m\.)?/g, m, ts = [], rest = ln;
      while ((m = re.exec(ln))) {
        var after = ln.slice(m.index + m[0].length);
        if (/\(\s*$/.test(ln.slice(0, m.index + m[1].length)) || /^\s*\)/.test(after)) continue;  // "(1:03)" is a length
        var t = parseTimeText(m[2] + ':' + m[3] + (m[4] ? ' ' + m[4].replace(/\./g, '') : ''), true); if (t) ts.push(t);
        rest = rest.replace(m[0], ' ');
      }
      if (ts.length) lines.push({ ts: ts, words: aiWords(rest) });
    });
    var out = [], seen = {};
    (rows || []).forEach(function (r) {
      if (!r || rosSection(r.section) !== 'Pregame' || !str(r.seg) || seen[norm(r.seg)]) return;
      var own = parseTimeText(r.time, true) || (function () { var s = rosClockSecs(ev, r.section, r.clock); return isNaN(s) ? '' : pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60); })();
      var w = aiWords(r.seg), need = Math.min(2, Object.keys(w).length), best = null, score = 0;
      if (!need) return;
      var near = function (L) { return own ? L.ts.slice().sort(function (x, y) { return Math.abs(timeMin(x) - timeMin(own)) - Math.abs(timeMin(y) - timeMin(own)); })[0] : L.ts[0]; };
      var gap = function (L) { return own ? Math.abs(timeMin(near(L)) - timeMin(own)) : 0; };
      lines.forEach(function (L) { var s = 0; Object.keys(w).forEach(function (x) { if (L.words[x]) s++; }); if (s > score || (s === score && best && gap(L) < gap(best))) { score = s; best = L; } });  // a tie: the line nearest the row's own time
      if (!best || score < need) return;
      var at = near(best);
      seen[norm(r.seg)] = 1; out.push({ seg: str(r.seg).slice(0, 120), at: at });
    });
    return out.slice(0, 60);
  }
  /** A Script row's Data after a time check: { times: [{ seg, at }], checked, of (rosSegSig of the rows it was read against) }. */
  function scriptTimeData(finds, now, sig) { return JSON.stringify({ times: (finds || []).slice(0, 60).map(function (x) { return { seg: str(x.seg).slice(0, 120), at: str(x.at).slice(0, 5) }; }), checked: str(now).slice(0, 16), of: str(sig).slice(0, 12) }); }
  /** A fingerprint of a run of show's pregame names, so the morning check reads the script again when the rows changed. */
  function rosSegSig(rows) { return hashText((rows || []).filter(function (r) { return r && rosSection(r.section) === 'Pregame'; }).map(function (r) { return norm(r.seg); }).join('|')).slice(0, 10); }
  /** The rows a script is read against: the game's run of show with each pregame time from the kickoff. */
  function rosTimedRows(M, ev) {
    var R = gameRundown(M, ev); if (!R) return [];
    return (R.rd.rows || []).map(function (r) { var t = !str(r.time) && rosClockTime(ev, r.section, r.clock); return t ? Object.assign({}, r, { time: t }) : r; });
  }
  /** The script times kept on a game's Script files: { times: [{ seg, at }], checked (the latest), scripts (how many scripts) }. */
  function rosScriptTimes(M, ev) {
    var out = { times: [], checked: '', scripts: 0 }, seen = {};
    eventFiles(M, ev).forEach(function (f) {
      if (f.kind !== 'Script') return; out.scripts++;
      var d = null; try { d = JSON.parse(str(f.row.Data) || 'null'); } catch (e) { d = null; }
      if (!d || !Array.isArray(d.times)) return;
      if (str(d.checked) > out.checked) out.checked = str(d.checked);
      d.times.forEach(function (x) { if (x && str(x.seg) && isTime(str(x.at)) && !seen[norm(x.seg) + '|' + x.at]) { seen[norm(x.seg) + '|' + x.at] = 1; out.times.push({ seg: str(x.seg), at: str(x.at) }); } });
    });
    return out;
  }
  /** Checks where the script's time for a row is a minute or more from the run of show's (1954; over 20 minutes apart is another moment, not a mistake). */
  function rosScriptChecks(M, ev, rd) {
    var out = [];
    rosScriptTimes(M, ev).times.forEach(function (x) {
      ((rd && rd.rows) || []).forEach(function (r, i) {
        if (norm(r.seg) !== norm(x.seg)) return;
        var secs = rosClockSecs(ev, r.section, r.clock), t = parseTimeText(r.time, true);
        if (t && (isNaN(secs) || Math.floor(secs / 60) !== timeMin(t))) secs = timeMin(t) * 60;  // bug-check: a time of its own wins; the clock only adds its seconds (4:45 = 6:55:15)
        if (isNaN(secs)) return;
        var diff = Math.abs(timeMin(x.at) * 60 - secs); if (diff < 60 || diff > 1200) return;
        var shown = t ? fmtTime(t) : rosClockTime(ev, r.section, r.clock);
        out.push({ id: rosCheckId('script|' + x.seg + '|' + x.at), text: 'Script: ' + str(r.seg) + ' ' + fmtTime(x.at) + '; run of show ' + shown + '.', row: i, script: true });
      });
    });
    return out;
  }
  /** Make from this year's games… (1950): the rows found in at least half of a school's home football games that have their own run of show (the 2026
   * AV tabs), matched by section, name and clock; a fixed video by its kind. Sponsor ads and promos are left out (Usual ad slots and Sponsors place
   * them). { school, games, rows: [{ row, n, keep }] } in running order. */
  function usualRosFrom(M, school) {
    var games = (M.events || []).filter(function (ev) { return usualRosSchool(M, ev) === school && eventRundown(M, ev); })
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
    var groups = {}, order = [];
    var isAd = function (ev, nm) {
      if ((M.sponsors || []).some(function (sp) { return mediaNameMatch(nm, sp.name) >= 1; })) return true;
      return mediaFiles(M, ev).some(function (f) { if (mediaNameMatch(nm, f.name) < 1) return false; var k = usualSlotKind(ev, f, M.settings); return f.playsAs === 'Read' || k === 'sponsor' || k === 'promo' || k === 'timeAllows' || !!str(f.copy).trim(); });
    };
    games.forEach(function (ev) {
      var rows = eventRundown(M, ev).rd.rows || [], seen = {};
      rows.forEach(function (r, i) {
        if (!r || !str(r.seg)) return;
        var sec = rosSection(r.section), nm = str(r.media) || str(r.seg), plays = '';
        if (r.plays) plays = r.plays;
        else if (rosRolls(r)) {
          var fv = r.display === 'Graphic' ? { kind: '' } : fixedVideo(M.settings, ev, { playsAs: 'Video', name: nm });
          if (fv.kind) plays = /^cheer/.test(fv.kind) ? 'cheer' : fv.kind;
          else if (isAd(ev, nm)) return;
        }
        var key = plays ? 'p|' + plays + '|' + sec : 's|' + sec + '|' + norm(r.seg) + '|' + norm(r.clock);
        if (seen[key]) return; seen[key] = 1;
        var g = groups['k' + key]; if (!g) { g = groups['k' + key] = { n: 0, pos: 0, samples: [], plays: plays, first: order.length }; order.push(g); }
        g.n++; g.pos += rows.length > 1 ? i / (rows.length - 1) : 0; g.samples.push(r);
      });
    });
    var secs = function (c) { var m = /^(\d{1,3}):(\d{2})$/.exec(str(c)); return m ? +m[1] * 60 + +m[2] : -1; };
    var rows = order.map(function (g) {
      var tally = {}, best = null;
      g.samples.forEach(function (s, i) { var k = JSON.stringify([s.seg, s.clock, s.display, s.audio, s.len, g.plays ? '' : s.media, s.notes]); tally[k] = (tally[k] || 0) + 1; if (!best || tally[k] >= best.c) best = { c: tally[k], s: s }; });
      var row = rosEditRow(Object.assign({}, best.s, { plays: g.plays, media: g.plays ? '' : best.s.media, time: '', check: '' }));
      return { row: row, n: g.n, keep: g.n * 2 >= games.length, pos: g.n ? g.pos / g.n : 0, first: g.first };
    }).sort(function (a, b) {
      var sa = rosSectionOrder(a.row.section), sb = rosSectionOrder(b.row.section); if (sa !== sb) return sa - sb;
      var ca = secs(a.row.clock), cb = secs(b.row.clock); if (a.row.section === 'Pregame' && ca >= 0 && cb >= 0 && ca !== cb) return cb - ca;  // the countdown
      return a.pos - b.pos || a.first - b.first;
    });
    return { school: school, games: games.length, rows: rows.slice(0, 200) };
  }

  /* ---- 2.74.0 (R-92 part 2, your Keep on 1956–1958): the events that aren't football. Band Night's production timeline is read by code
   * (timelineRundown); WMI, MTP and Meet the Raider go to Claude with rules for their kind (32-ai.js, rosAiKind); the rollover brings last year's
   * run of show as next year's draft (09-contacts-rollover.js), its times moved with the event's start (rosShiftRows, the rundown's start). */
  /** A time of day moved by some minutes ("7:42 PM" + 30 = "8:12 PM"); the text as it was when it isn't a time. */
  function rosShiftTime(t, mins) {
    var p = parseTimeText(t, true); if (!p || !mins) return str(t);
    var m = ((timeMin(p) + mins) % 1440 + 1440) % 1440; return fmtTime(pad(Math.floor(m / 60)) + ':' + pad(m % 60));
  }
  /** The rows with their times of day moved when the event's start isn't the one they were written for (rd.start: a copy from last year). */
  function rosShiftRows(rd, ev) {
    var rows = (rd && rd.rows) || [], from = str(rd && rd.start);
    if (!isTime(from) || !ev || !isTime(ev.start) || from === ev.start) return rows;
    var d = timeMin(ev.start) - timeMin(from);
    return rows.map(function (r) { return str(r.time) && !rosCallRow(r) ? Object.assign({}, r, { time: rosShiftTime(r.time, d) }) : r; });  // 2.81.0 (1976): never the crew call
  }
  /** 2.81.0 (your condition on 1976): a row that is a call time ("Crew call", "Call time", "Students arrive", "Band report") keeps its time when
   * the event's start moves: the crew's call and the event's start are separate things (the page's Call box comes from the crew shift). */
  function rosCallRow(r) {
    var t = str(r && (r.seg !== undefined ? r.seg : r.segment)).trim();
    return /\bcall\s*times?\b/i.test(t) || /^(crew\s+)?call$/i.test(t) ||  // bug-check (2091): "Call to post" is a cue, not a call time
       /\b(crew|students?|staff|tech|band|directors?|piraiders?|broadcast|camera|cameras)\s+(call|arriv\w*|reports?|check[ -]?in)\b/i.test(t);
  }
  // 2.81.0 (your Change on 1971): timelineCol, timelineLen and timelineRundown (the code reader of production timelines) are gone.
  /** A rundown as the rundown file (CSV with RUNDOWN_HEADERS and an Info row): what Rundown file… and the check screen read. Cells are neutralized. */
  function rundownCsv(rd) {
    var q = function (v) { return csvCell(str(v)); };
    var lines = [RUNDOWN_HEADERS.join(',')];
    if (str(rd && rd.info)) lines.push(['Info', '', '', rd.info, '', '', '', '', '', ''].map(q).join(','));
    ((rd && rd.rows) || []).forEach(function (r) { lines.push([r.section, r.clock, r.time, r.seg, r.display, r.audio, r.len, r.media, r.notes, r.check].map(q).join(',')); });
    return lines.join('\n');
  }
  /** Last year's run of show as next year's draft (1958): its rows without last year's checks, the start they were written for, and one check. */
  function rolloverRundown(R, ev, what) {
    if (!R || !R.rd || !(R.rd.rows || []).length) return null;
    // 2.74.0 bug-check (1977): the rows as this year's page shows them (moved with this year's start), then stamped with that start.
    var rows = rosShiftRows(R.rd, ev).map(function (r) { return Object.assign({}, r, { check: '' }); });
    return { rows: rows, info: 'From last year’s ' + str(ev.name), start: isTime(ev.start) ? ev.start : '',
      problems: ['From last year’s ' + str(ev.name) + ' (' + (isDate(str(ev.date)) ? fmtDate(str(ev.date)) + ', ' + str(ev.date).slice(0, 4) : str(ev.date)) + '): check it against this year’s ' + (what || 'timeline, packet or script') + '.'] };
  }

