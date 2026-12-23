/* PiRaiders Core, part 34: OGraf graphics for the Broadcast Engine (docs/engine/GRAPHICS_1.md, and GRAPHICS_2.md for a standings table; both frozen). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* A graphic is one <id>.ograf.zip from PiRaiders Imports. Each is one Settings row, 'Engine Graphic: <id>', whose Value is JSON:
   * { v: 1, id, version, name, needs: [words], facts: [names of 4.1 the package has], fields: [{ n, k, l, d, o }] (the names he may type in,
   *   in the package's order: textfield, textarea or dropdown, its label, its designed value, a dropdown's [{ v, t }]),
   *   file: { id, name, md5, size, mod, head, sha }, was: { <version>: sha256 }, problem: null or { code, detail }, added,
   *   on: [{ k, year, sport or events: [Event Key], system (Board Key), output, sponsor (Sponsor Key), typed: { <name>: text } }] }.
   * The server writes everything but `on` (gas/Graphics.gs); the page writes `on`. A new version keeps the row, so it plays where the old did. */
  var GRAPHIC_KEY = 'Engine Graphic: ', GRAPHIC_ON_KEY = 'Engine Graphic Games: ', GRAPHIC_MAX = 45000, GRAPHIC_EXT = '.ograf.zip';
  var GRAPHIC_FACTS = ['homeName', 'awayName', 'homeMascot', 'awayMascot', 'homeLogo', 'awayLogo', 'homeColor', 'awayColor', 'homeColor2', 'awayColor2',
    'sport', 'date', 'time', 'venue', 'eventName', 'sponsorName'];
  var GRAPHIC_KEPT = ['standings', 'standingsTitle', 'standingsDate', 'logoFolder'], GRAPHIC_PEOPLE_RE = /player|student|athlete|person|jersey|roster|photo/i;
  var GRAPHIC_NEEDS = ['schools', 'game', 'standings', 'person'], GRAPHIC_TYPED_MAX = 16, GRAPHIC_TEXT_MAX = 500, GRAPHIC_ITEMS = 50;
  var GRAPHIC_CONTRACT = 'piraiders-graphics/1', GRAPHIC_CONTRACT_2 = 'piraiders-graphics/2';
  function graphicOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  /** May he type in a field of this name (4.2)? Never a game fact, a person's field, standings or the logo folder. */
  function graphicNameOk(n) { return /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(n) && GRAPHIC_FACTS.indexOf(n) < 0 && GRAPHIC_KEPT.indexOf(n) < 0 && !GRAPHIC_PEOPLE_RE.test(n); }
  /** A row's Value, or null when it isn't one. */
  function graphicRead(v) {
    var g; try { g = JSON.parse(str(v) || 'null'); } catch (e) { return null; }
    if (!g || typeof g !== 'object' || g.v !== 1 || !/^[a-z][a-z0-9-]{0,63}$/.test(str(g.id)) || !g.file || typeof g.file !== 'object') return null;
    ['needs', 'facts', 'fields'].forEach(function (k) { if (!Array.isArray(g[k])) g[k] = []; });
    g.on = []; return g;
  }
  /** The row's Value; it throws when it would not fit a cell. The places have a row of their own (GRAPHIC_ON_KEY): the server writes the package and
   * the page the places, so a new version coming in never undoes, or is undone by, a change of where the graphic goes. */
  function graphicValue(g) { var x = Object.assign({}, g); delete x.on; return graphicFits(g, x); }
  function graphicOnValue(g) { return graphicFits(g, g.on); }
  function graphicFits(g, x) {
    var t = JSON.stringify(x); if (t.length > GRAPHIC_MAX) throw new Error('“' + str(g.name) + '” has too much on it to save. Take it off some games, or shorten its text.');
    return t;
  }
  function graphicPlaces(v) { var L; try { L = JSON.parse(str(v) || '[]'); } catch (e) { L = []; } return Array.isArray(L) ? L.filter(function (p) { return p && typeof p === 'object'; }).map(function (p) { p.typed = p.typed && typeof p.typed === 'object' ? p.typed : {}; return p; }) : []; }
  /** Every graphic, by name then id: the order they play in on each output. */
  function graphicList(M) {
    var S = (M && M.settings) || {};
    return Object.keys(S).filter(function (k) { return k.indexOf(GRAPHIC_KEY) === 0; }).map(function (k) { var g = graphicRead(S[k]); if (!g || k !== GRAPHIC_KEY + g.id) return null; g.on = graphicPlaces(S[GRAPHIC_ON_KEY + g.id]); return g; }).filter(Boolean)
      .sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }) || (a.id < b.id ? -1 : 1); });
  }
  /** Where a graphic goes this school year. */
  function graphicOn(M, g) { return g.on.filter(function (p) { return p && p.year === M.year; }); }

  /** Does a place still reach something: its system is in use, and its sport is there or one of its games plays on that system? */
  function graphicReaches(M, p) {
    if (!graphicSystems(M).some(function (b) { return b.key === p.system; })) return false;
    return p.sport ? graphicOwn(M.types, p.sport) : (p.events || []).some(function (k) { return graphicPlaysOn(M, k, p.system); });
  }
  function graphicPlaysOn(M, key, system) { var ev = graphicOwn(M.eventByKey, key) ? M.eventByKey[key] : null; return !!ev && graphicEventSystems(M, ev).indexOf(system) >= 0; }
  function graphicAssigned(M, g) { return graphicOn(M, g).some(function (p) { return graphicReaches(M, p); }); }
  /** What keeps an assigned graphic, or some of its words, from going out: { detail, words }, or null. */
  function graphicTrouble(M, g) {
    if (g.problem) return { detail: str(g.problem.detail), words: graphicWordsOf(g.problem) };
    if (graphicStudent(M, g.name)) return { detail: 'student', words: 'Its name matches a student on file, so it isn’t sent. Export it under another name.' };
    return graphicOn(M, g).some(function (p) { return graphicTyped(M, g, p.typed).why; }) ? { detail: 'typed', words: 'Some of the words on it aren’t sent, because they hold a student’s name or no longer fit the graphic. Press Change… to fix them.' } : null;
  }

  /* ---- students (4.5) ---- */
  function graphicWords(v) {
    var t = str(v); if (t.normalize) t = t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return t.toLowerCase().replace(/['’‘`´ʼ]s(?![\p{L}\p{N}])/gu, '').replace(/['’‘`´ʼ]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }
  /** The names to look for: first and last in either order, and the first initial with the last name. pairs: 'first|last', the two parts as they must stand
   * side by side; whole: a full name written as one word (a file name). A last name is known with and without its Jr. or III. */
  function graphicNames(M) {
    if (M._graphicNames) return M._graphicNames;
    var N = { pairs: {}, whole: {}, max: 0 }, one = function (first, last) {
      if (!first || last.length < 2) return;
      var i = Array.from(first)[0]; [[first, last], [last, first], [i, last], [last, i], [first, last + 's']].forEach(function (x) { N.pairs[x.join('|')] = 1; });
      if (first !== i) N.whole[first + last] = N.whole[last + first] = 1;
      N.max = Math.max(N.max, first.length, last.length + 1);
    }, add = function (first, last) {
      var l = graphicWords(last), f = graphicWords(first).join(''); one(f, l.join(''));
      if (l.length > 1 && /^(jr|sr|i{2,3}|iv|v)$/.test(l[l.length - 1])) one(f, l.slice(0, -1).join(''));
    };
    (M.students || []).forEach(function (s) {
      add(s.firstName, s.last); add(str(s.firstName).split(/\s+/)[0], s.last);
      var w = str(s.name).split(/\s+/); if (w.length > 1) { add(w[0], w.slice(1).join(' ')); if (str(s.last)) add(w[0], s.last); }
    });
    M._graphicNames = N; return N;
  }
  /** Is a student on file named anywhere in this text? Whole words, also as a possessive; case, accents, punctuation and spacing don't count. A one-word
   * "Owls" is never Sam Owl: the two parts stand apart. */
  function graphicStudent(M, text) {
    var N = graphicNames(M), w = graphicWords(text), i, j, k, a, b;
    for (i = 0; i < w.length; i++) {
      if (graphicOwn(N.whole, w[i])) return true;
      for (j = i + 1, a = w[i]; j < w.length && a.length <= N.max; a += w[j++]) for (k = j, b = w[k]; k < w.length && b.length <= N.max; b += w[++k]) if (graphicOwn(N.pairs, a + '|' + b)) return true;
    }
    return false;
  }

  /* ---- what he types (4.2) ---- */
  /** What is wrong with one typed value, in plain words, or ''. f: the graphic's field { n, k, l, o }. */
  function graphicTextProblem(f, v) {
    v = String(v); var who = '“' + (f.l || f.n) + '” ';
    if (!v.trim() || v.length > GRAPHIC_TEXT_MAX) return who + 'takes 1 to ' + GRAPHIC_TEXT_MAX + ' characters.';
    if (f.k === 'dropdown') return (f.o || []).some(function (o) { return o.v === v; }) ? '' : who + 'takes only one of its own choices.';
    if (/[\r\n]/.test(v) && f.k !== 'textarea') return who + 'takes one line.';
    if (/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(v)) return who + 'has a character that can’t be sent. Type it again without tabs.';
    if (/[<>\\]|\/\/|data:/i.test(v) || /^[\/.]/.test(v.trim()) || /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(v.trim())) return who + 'can’t hold a link, a file name, or < > \\.';
    return /[\ud800-\udbff](?![\udc00-\udfff])|(?:^|[^\ud800-\udbff])[\udc00-\udfff]/.test(v) ? who + 'has a character that can’t be sent.' : '';
  }
  var GRAPHIC_STUDENT_WORDS = 'That has a student’s name in it. A student’s name, number or photo doesn’t go in a graphic’s text; it can be typed at the playback PC.';
  /** The typed values to keep, blanks left out, or why not. typed: { <name>: text }. → { typed, why, field }. */
  function graphicTyped(M, g, typed) {
    var out = {}, all = [], why = '', field = '';
    g.fields.forEach(function (f) {
      if (why || !graphicOwn(typed, f.n)) return;
      var v = String(typed[f.n]).replace(/\r\n?/g, '\n'); if (!v.trim()) return;
      why = !graphicNameOk(f.n) ? 'That field can’t be typed in here.' : graphicTextProblem(f, v) || (graphicStudent(M, v) ? GRAPHIC_STUDENT_WORDS : '');
      if (why) { field = f.n; return; }
      out[f.n] = v; all.push(v);
    });
    if (!why && all.length > GRAPHIC_TYPED_MAX) why = 'At most ' + GRAPHIC_TYPED_MAX + ' fields can be filled in. Leave some blank: they keep the words the graphic was designed with.';
    if (!why && graphicStudent(M, all.join(' '))) why = GRAPHIC_STUDENT_WORDS;
    return { typed: why ? {} : out, why: why, field: field };
  }

  /* ---- where it goes ---- */
  /** The NDI Playback Engine systems in use. */
  function graphicSystems(M) { var once = {}; return ((M && M.boards) || []).filter(function (b) { if (!b.active || boardKindOf(b.kind) !== ENGINE_SYSTEM_KIND || once[b.key]) return false; once[b.key] = 1; return true; }); }
  /** An event's NDI Playback Engine systems, by key. */
  function graphicEventSystems(M, ev) {
    var on = eventPlaysOn(M, ev), own = on && M.boardByKey ? M.boardByKey[on] : null;
    return eventSystems(M, ev).concat(own || []).filter(function (b, i, all) { return boardKindOf(b.kind) === ENGINE_SYSTEM_KIND && all.indexOf(b) === i; }).map(function (b) { return b.key; });
  }
  function graphicEvents(M) {
    return (M.events || []).concat(M.boardEvents || []).filter(function (ev) { return !ev.old; }).sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
  }
  /** The coming games at a playback system. */
  function graphicGames(M, system) {
    var today = dayOf(M.now); return graphicEvents(M).filter(function (ev) { return !ev.cancelled && ev.date >= today && graphicEventSystems(M, ev).indexOf(str(system)) >= 0; });
  }
  /** The graphics on one game's system, each once: a place that names the game wins over one for its sport. → [{ g, place }]. */
  function graphicsAt(M, ev, system, list) {
    return (list || graphicList(M)).map(function (g) {
      var L = graphicOn(M, g).filter(function (p) { return p.system === system; });
      var p = L.filter(function (x) { return (x.events || []).indexOf(ev.key) >= 0; })[0] || L.filter(function (x) { return x.sport && x.sport === ev.type; })[0];
      return p ? { g: g, place: p } : null;
    }).filter(Boolean);
  }
  /** Is a place ready to save? → { place, why, field }. p: { k, sport or events, system, output, sponsor, typed }. */
  function graphicPlace(M, g, p) {
    var bad = function (why, field) { return { place: null, why: why, field: field || '' }; }, evs = (p.events || []).map(str).filter(function (k) { return k && graphicPlaysOn(M, k, p.system); }), sponsor = g.facts.indexOf('sponsorName') >= 0 ? str(p.sponsor) : '', sport = str(p.sport);
    if (g.needs.some(function (w) { return GRAPHIC_NEEDS.indexOf(w) < 0; })) return bad('This graphic needs something the app doesn’t know, so it can’t go on a game.');
    if (!graphicSystems(M).some(function (b) { return b.key === p.system; })) return bad('Pick a playback system.', 'system');
    if ([1, 2, 3].indexOf(+p.output) < 0) return bad('Pick Output 1, 2 or 3.', 'output');
    if (sport ? !(M.types && M.types[sport]) : !evs.length) return bad(sport ? 'Pick a sport.' : 'Pick at least one game.', 'where');
    var bySystem = graphicOn(M, g).filter(function (x) { return x.k !== p.k && x.system === p.system; });
    if (sport && bySystem.some(function (x) { return x.sport === sport; })) return bad('This graphic already goes on every ' + sport + ' game there. Change that one instead.', 'where');
    if (bySystem.some(function (x) { return (x.events || []).some(function (k) { return evs.indexOf(k) >= 0; }); })) return bad('This graphic is already on one of those games there. Change that one instead.', 'where');
    if (sponsor && !(M.sponsorByKey && M.sponsorByKey[sponsor])) return bad('Pick a sponsor.', 'sponsor');
    var t = graphicTyped(M, g, p.typed || {}); if (t.why) return bad(t.why, t.field);
    var out = { k: str(p.k), year: M.year }; if (sport) out.sport = sport; else out.events = evs;
    out.system = p.system; out.output = +p.output; if (sponsor) out.sponsor = sponsor; out.typed = t.typed;
    return { place: out, why: '', field: '' };
  }
  /** A graphic with its places after a change: place saved (by k), or taken off (place null). Other years' places stay. */
  function graphicPut(g, k, place) {
    var on = g.on.filter(function (p) { return p && p.k !== k; }); if (place) on.push(place);
    return Object.assign({}, g, { on: on });
  }
  /** Can a system play graphics (section 8)? machines: [{ board, graphics: what its signed file says, or null }], the paired ones only.
   * contract: the version it must read as well as 1. */
  function graphicAble(system, needs, machines, contract) {
    var L = (machines || []).filter(function (m) { return str(m.board) === str(system); });
    return L.length > 0 && L.every(function (m) {
      var x = m.graphics; return !!x && x.contracts.indexOf(GRAPHIC_CONTRACT) >= 0 && (!contract || x.contracts.indexOf(contract) >= 0) && x.packages.indexOf(1) >= 0 && (needs || []).every(function (w) { return x.needs.indexOf(w) >= 0; });
    });
  }
  var GRAPHIC_WORDS = { MISSING_FILE: 'The app can’t open its file in Drive any more. Put the .ograf.zip back in PiRaiders Imports.', not_a_package: 'It isn’t a graphic package the app can read. Export it again.',
    unknown_package_version: 'It was made for a newer app. Update the app, or export it for package 1.', checksums_mismatch: 'It is damaged: its files don’t match its own list. Export it again.',
    unsafe_path: 'It has a file name Windows can’t hold safely. Export it again.', unknown_needs: 'It needs something the app doesn’t know, so it can’t go on a game.',
    unsupported_steps: 'It has more than one step. Only one-step graphics work so far.', unsupported_field: 'One of its fields can’t be used. Export it without buttons, plug-ins or sample names of people.',
    version_conflict: 'It has the same version as a graphic already here but isn’t the same file. Export it with a new version.', too_large: 'It is too big: 40 MB at most, 256 MB unpacked.' };
  /** A problem { code, detail } in plain words. */
  function graphicWordsOf(p) { return !p ? '' : p.code === 'MISSING_FILE' ? GRAPHIC_WORDS.MISSING_FILE : GRAPHIC_WORDS[p.detail] || GRAPHIC_WORDS.not_a_package; }
  /** The To-do's graphics: one not on any game yet, and one whose file has a problem while it is on a game. */
  function graphicTodo(M, today, db) {
    var out = [], log = {}; if (!M || M.readOnly) return out;
    var list = graphicList(M); if (!list.length) return out;
    ((db || {})['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year) log[str(r.Item)] = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    list.forEach(function (g) {
      var on = graphicAssigned(M, g), bad = on && graphicTrouble(M, g); if (on && !bad) return;
      var item = (bad ? 'GFXBAD-' : 'GFX-') + hashText(M.year + '|' + g.id + (bad ? '|' + g.version + '|' + bad.detail : '')).slice(0, 10);
      out.push({ id: item + '|' + today, item: item, source: 'board', group: 'prep', title: bad ? 'Fix the graphic “' + g.name + '”' : 'Say where the graphic “' + g.name + '” goes', due: today, byItem: true, state: log[item] || '', auto: true,
        autoText: bad ? 'it is all right again' : 'it is on a game or a sport', note: bad ? bad.words : 'Not assigned: it plays nowhere yet', go: 'graphic:' + g.id, key: item, superseded: false });
    });
    return out;
  }
  /*SERVER-ONLY: reading a package and publishing lineups (gas/Graphics.gs). Pure, as 34-engine.js is: no Drive and no clock. */
  var GRAPHIC_LIMITS = { zip: 41943040, unpacked: 268435456, entries: 4096, path: 255, total: 536870912, doc: 1048576, catalog: 5242880, events: 800, lineups: 2048 };
  function graphicBad(detail, words) { var p = { code: 'GRAPHIC_INVALID', detail: detail }; return { ok: false, problem: p, words: words || graphicWordsOf(p) }; }
  /** Is a path inside the package safe on Windows (3.1 rule 2)? */
  function graphicPathOk(p) {
    return typeof p === 'string' && p.length > 0 && p.length <= GRAPHIC_LIMITS.path && !/[\\:<>"|?*\u0000-\u001f\u007f-\u009f]/.test(p) && p.split('/').every(function (x) {
      return x !== '' && x !== '.' && x !== '..' && !/[. ]$/.test(x) && !/^(con|prn|aux|nul|conin\$|conout\$|com[1-9¹²³]|lpt[1-9¹²³])\s*(\.|$)/i.test(x); });
  }
  /** A zip's own list of entries, checked before anything is unpacked (3.1 rules 1 and 2, 3.2). bytes: 0–255 or Apps Script's signed ones.
   * → { ok, top, files: [{ path (under the top folder), full, size }] } or graphicBad's answer. */
  function graphicZip(b) {
    var n = b.length, u8 = function (i) { return b[i] & 255; }, u16 = function (i) { return u8(i) | u8(i + 1) << 8; }, u32 = function (i) { return u16(i) + u16(i + 2) * 65536; };
    if (n > GRAPHIC_LIMITS.zip) return graphicBad('too_large');
    var end = -1; for (var i = n - 22; i >= 0 && i >= n - 65557; i--) if (u32(i) === 0x06054b50 && i + 22 + u16(i + 20) === n) { end = i; break; }
    if (end < 0) return graphicBad('not_a_package');
    var count = u16(end + 10), size = u32(end + 12), at = u32(end + 16);
    if (count > GRAPHIC_LIMITS.entries) return graphicBad('too_large');  // 65535 (zip64) too
    if (!count || u16(end + 4) || u16(end + 6) || u16(end + 8) !== count || at + size !== end) return graphicBad('not_a_package');
    var name = function (from, len, utf8) {
      var raw = []; for (var j = 0; j < len; j++) raw.push(u8(from + j));
      if (!utf8 && raw.some(function (c) { return c > 126; })) return null;
      var t = engineText(raw), back = engineUtf8(t); return back.length === raw.length && back.every(function (c, j) { return c === raw[j]; }) ? t : null;
    };
    var files = [], seen = {}, dirs = {}, top = null, packed = 0, open = 0, p = at;
    for (var k = 0; k < count; k++) {
      if (p + 46 > end || u32(p) !== 0x02014b50) return graphicBad('not_a_package');
      var flags = u16(p + 8), method = u16(p + 10), csize = u32(p + 20), usize = u32(p + 24), nl = u16(p + 28), lo = u32(p + 42), kind = u8(p + 5) === 3 ? (u16(p + 40) & 0xF000) : 0;
      if (flags & 0x2041 || (method !== 0 && method !== 8) || (kind && kind !== 0x8000 && kind !== 0x4000) || u16(p + 34)) return graphicBad('not_a_package');  // encrypted, another method, a link, another disk
      if (p + 46 + nl > end || lo + 30 > at || u32(lo) !== 0x04034b50 || (u16(lo + 6) & 0x2041) || u16(lo + 8) !== method || u16(lo + 26) !== nl) return graphicBad('not_a_package');
      if (!(flags & 8) && (u32(lo + 18) !== csize || u32(lo + 22) !== usize)) return graphicBad('not_a_package');
      if (lo + 30 + nl + u16(lo + 28) + csize > at || (method === 0 && csize !== usize)) return graphicBad('not_a_package');
      for (var q = 0; q < nl; q++) if (u8(p + 46 + q) !== u8(lo + 30 + q)) return graphicBad('not_a_package');
      var full = name(p + 46, nl, flags & 0x800); if (full === null) return graphicBad('unsafe_path');
      var dir = full.charAt(full.length - 1) === '/', bare = dir ? full.slice(0, -1) : full;
      if (!graphicPathOk(bare)) return graphicBad('unsafe_path');
      var low = bare.toLowerCase(); if (graphicOwn(seen, low)) return graphicBad('unsafe_path'); seen[low] = dir ? 2 : 1;
      var cut = bare.indexOf('/'), first = cut < 0 ? bare : bare.slice(0, cut);
      if (top === null) top = first; if (first !== top || (cut < 0 && !dir)) return graphicBad('not_a_package');
      for (var s = low.lastIndexOf('/'); s > 0; s = low.lastIndexOf('/', s - 1)) dirs[low.slice(0, s)] = 1;
      packed += csize; open += usize; if (dir && usize) return graphicBad('not_a_package');
      if (open > GRAPHIC_LIMITS.unpacked) return graphicBad('too_large');
      if (!dir) files.push({ path: bare.slice(cut + 1), full: full, size: usize });
      p += 46 + nl + u16(p + 30) + u16(p + 32);
    }
    if (p !== end || packed > n) return graphicBad('not_a_package');
    if (Object.keys(dirs).some(function (d) { return seen[d] === 1; })) return graphicBad('unsafe_path');  // a file and a folder of one name
    return { ok: true, top: top, files: files };
  }
  /** checksums.json → { <path under the top folder>: { bytes, sha256 } }, or null when it can't be read one way only. No real package has been
   * seen yet, so the common spellings are taken (docs/engine/graphics-1/graphics-package.schema.json); every file must still match. */
  function graphicChecksums(doc, top) {
    var L = doc && typeof doc === 'object' && !Array.isArray(doc) && doc.files !== undefined ? doc.files : doc, out = {}, ok = true;
    if (!L || typeof L !== 'object') return null;
    var one = function (o, names) { var got = names.filter(function (k) { return graphicOwn(o, k); }); return got.length === 1 ? o[got[0]] : undefined; };
    (Array.isArray(L) ? L : Object.keys(L).map(function (k) { var x = L[k]; return x && typeof x === 'object' && !Array.isArray(x) ? Object.assign({}, x, { path: k }) : null; })).forEach(function (x) {
      if (!x || typeof x !== 'object') { ok = false; return; }
      var p = one(x, ['path', 'name', 'file']), n = one(x, ['bytes', 'byteLength', 'length', 'size']), h = one(x, ['sha256', 'sha-256', 'SHA256', 'SHA-256']);
      if (typeof p !== 'string' || typeof n !== 'number' || typeof h !== 'string' || !/^[0-9a-f]{64}$/i.test(h)) { ok = false; return; }
      p = p.replace(/^\.\//, ''); if (p.indexOf(top + '/') === 0) p = p.slice(top.length + 1);
      if (graphicOwn(out, p)) ok = false;
      out[p] = { bytes: n, sha256: h.toLowerCase() };
    });
    return ok ? out : null;
  }
  /** A whole package (3.1). o: { zip: graphicZip's answer, files: { <path>: { size, sha256 } } as unpacked, text(path), head(path) → its first
   * bytes }. → { ok, graphic: { id, version, name, needs, facts, fields }, words: [the text to look for students in] } or graphicBad's answer. */
  function graphicPackage(o) {
    var files = o.files, paths = Object.keys(files), json = function (p) { try { return JSON.parse(o.text(p)); } catch (e) { return undefined; } };
    if (paths.length !== o.zip.files.length || !o.zip.files.every(function (f) { return graphicOwn(files, f.path) && files[f.path].size === f.size; })) return graphicBad('not_a_package');
    var mans = paths.filter(function (p) { return /^[^\/]*\.ograf\.json$/.test(p); }), m = mans.length === 1 ? json(mans[0]) : null, isObj = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
    if (!isObj(m)) return graphicBad('not_a_package');
    var v = m.v_piraiders; if (!isObj(v)) return graphicBad('not_a_package', 'It isn’t one of the PiRaiders graphics, so the app can’t use it.');
    if (v['package'] !== 1) return graphicBad('unknown_package_version');
    var inside = function (p) { return typeof p === 'string' && graphicPathOk(p) && graphicOwn(files, p); };
    if (!inside(v.checksums)) return graphicBad('checksums_mismatch');
    var sums = graphicChecksums(json(v.checksums), o.zip.top), rest = paths.filter(function (p) { return p !== v.checksums; });
    if (!sums || Object.keys(sums).length !== rest.length || !rest.every(function (p) { return graphicOwn(sums, p) && sums[p].bytes === files[p].size && sums[p].sha256 === files[p].sha256; })) return graphicBad('checksums_mismatch');
    if (typeof m.id !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(m.id) || typeof m.version !== 'string' || !/^[0-9a-z][0-9a-z._-]{0,63}$/.test(m.version) || typeof m.name !== 'string' || !m.name.trim() || m.name.length > 200) return graphicBad('not_a_package');
    if (!inside(m.main) || !/\.m?js$/.test(m.main) || m.supportsRealTime !== true) return graphicBad('not_a_package');
    var png = inside(v.preview) ? o.head(v.preview) : []; if (![137, 80, 78, 71, 13, 10, 26, 10].every(function (c, i) { return (png[i] & 255) === c; })) return graphicBad('not_a_package');
    if (m.stepCount !== undefined && m.stepCount !== 1) return graphicBad('unsupported_steps');
    if (!Array.isArray(v.needs) || v.needs.some(function (w, i) { return GRAPHIC_NEEDS.indexOf(w) < 0 || v.needs.indexOf(w) !== i; })) return graphicBad('unknown_needs');
    if (m.customActions !== undefined && !(Array.isArray(m.customActions) && !m.customActions.length)) return graphicBad('unsupported_field');
    if (m.schema !== undefined && !isObj(m.schema)) return graphicBad('unsupported_field');
    var props = m.schema && m.schema.properties !== undefined ? m.schema.properties : {}, facts = [], fields = [], words = [m.name], wrong = !isObj(props);
    if (!wrong) Object.keys(props).forEach(function (n) {
      var p = props[n], spx = p && p.v_spx, k = 'textfield';
      if (!isObj(p) || ['string', 'number', 'integer', 'boolean'].indexOf(p.type) < 0) { wrong = true; return; }
      if (spx !== undefined) { if (!isObj(spx) || typeof spx.ftype !== 'string' || !spx.ftype || /^(button|plugin)$/i.test(spx.ftype)) { wrong = true; return; } k = spx.ftype.toLowerCase(); }
      if (GRAPHIC_PEOPLE_RE.test(n) && (p.type !== 'string' || (p['default'] !== undefined && p['default'] !== ''))) { wrong = true; return; }
      if (p['default'] !== undefined) words.push(str(p['default']));
      var opts = k === 'dropdown' && Array.isArray(spx.items) ? spx.items.filter(isObj) : [];
      opts.forEach(function (x) { words.push(str(x.text), str(x.value)); });
      if (p.type !== 'string') return;
      if (GRAPHIC_FACTS.indexOf(n) >= 0) { facts.push(n); return; }
      if (!graphicNameOk(n) || ['textfield', 'textarea', 'dropdown'].indexOf(k) < 0) return;
      var f = { n: n, k: k, l: engineShort(p.title || n, 80), d: engineShort(p['default'], 200) };
      if (k === 'dropdown') f.o = opts.filter(function (x) { return typeof x.value === 'string' && !graphicTextProblem({ n: n, k: 'textfield' }, x.value); }).map(function (x) { return { v: x.value, t: engineShort(x.text || x.value, 80) }; });
      fields.push(f);
    });
    return wrong ? graphicBad('unsupported_field') : { ok: true, graphic: { id: m.id, version: m.version, name: m.name, needs: v.needs.slice(), facts: facts, fields: fields }, words: words };
  }
  /** Text for the contract: no control character, < or >, spaces tidied, at most n characters, never half a character. */
  function engineShort(v, n) { return str(v).replace(/[\u0000-\u001f\u007f-\u009f<>]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).replace(/[\ud800-\udbff]$/, '').trim(); }
  /** The row after a good package came in from Drive. was: the row now, or null; got: graphicPackage's graphic; file: the row's file member;
   * list: every graphic. → { ok, row } or graphicBad's answer. */
  function graphicTake(was, got, file, list, now) {
    var tag = got.id + '-v' + got.version;
    if ((list || []).some(function (g) { var w = Object.assign({}, g.was); w[g.version] = g.file.sha; return Object.keys(w).some(function (v) { return g.id + '-v' + v === tag && w[v] !== file.sha; }); })) return graphicBad('version_conflict');
    var seen = Object.assign({}, was && was.was); if (was) seen[was.version] = was.file.sha;
    Object.keys(seen).slice(0, -20).forEach(function (k) { delete seen[k]; }); delete seen[got.version];
    return { ok: true, row: { v: 1, id: got.id, version: got.version, name: got.name, needs: got.needs, facts: got.facts, fields: got.fields, file: file, was: seen, problem: null, added: was ? was.added : str(now).slice(0, 16) } };
  }

  /* ---- lineups (section 5) ---- */
  function graphicLineupId(tuple) { return 'gfx_' + engineSha256(JSON.stringify(tuple)).slice(0, 32); }
  function graphicPath(id, gen) { return 'graphics/lineups/' + id + (gen ? '/generations/' + gen + '/lineup.json' : '/current.json'); }
  /** The game facts of 4.1 a graphic has fields for. */
  function graphicFacts(M, ev, g, place) {
    var t = eventSchools(M, ev), out = {}, start = str((ev.row || {})['Event Start']), DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var sp = place.sponsor && M.sponsorByKey ? M.sponsorByKey[place.sponsor] : null, day = engineRealDate(ev.date) ? ev.date : '';
    var code = function (s) { var c = str(s && s.code).toUpperCase(); return /^[A-Z0-9]{1,12}$/.test(c) && !/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(c) ? c : ''; };
    var all = { sport: engineShort(ev.type, 100), date: day ? DAYS[weekday(day)] + ', ' + MONTH_LONG[+day.slice(5, 7) - 1] + ' ' + +day.slice(8, 10) : '', time: isTime(start) ? fmtTime(start) : '', venue: engineShort(ev.venue, 100),
      eventName: graphicStudent(M, ev.name) ? '' : engineShort(ev.name, 200), sponsorName: sp && sp.active !== false ? engineShort(sp.name, 100) : '' };
    ['home', 'away'].forEach(function (k) {
      var s = t[k]; all[k + 'Name'] = engineShort(s && s.name, 100); all[k + 'Mascot'] = engineShort(s && s.mascot, 100); all[k + 'Logo'] = code(s);
      all[k + 'Color'] = colourHex(s && s.primary); all[k + 'Color2'] = colourHex(s && s.secondary);
    });
    g.facts.forEach(function (n) { if (graphicOwn(all, n) && (all[n] || !/Color2?$/.test(n))) out[n] = all[n]; });  // an unknown colour keeps the designed one
    return out;
  }
  /** Every lineup of the school year, before any package is copied. o: { localOf, machines (graphicAble's), last: { <lineupId>: the graphics it had when
   * last published } }. → { schoolYear, lineups: [{ lineupId, lineupTuple, version (1, or 2 when a graphic on it takes the standings), event, system, items: [{ itemKey, output, name, problem, g, fields, typed }] }],
   * held: { <lineupId>: 1 } (its playback PC stopped saying it can: nothing new is published and what is there stays) }. */
  function graphicLineups(M, o) {
    var list = graphicList(M), out = { schoolYear: M.year, lineups: [], held: {} }, last = o.last || {}, now = str(M.now).slice(0, 16), names = {};
    graphicSystems(M).forEach(function (b) { names[b.key] = b.name; });
    if (list.some(function (g) { return graphicOn(M, g).length; })) graphicEvents(M).forEach(function (ev) {
      var fin = engineFinish(ev); if (fin && addDays(fin.slice(0, 10), ENGINE_KEEP_DAYS) + fin.slice(10) <= now) return;
      if (!ev.key || ev.key.length > ENGINE_LIMITS.key) return;
      graphicEventSystems(M, ev).forEach(function (key) {
        var at = graphicOwn(names, key) && key.length <= ENGINE_LIMITS.key ? graphicsAt(M, ev, key, list) : []; if (!at.length) return;
        var tuple = [M.year, ev.key, key, 'graphics'], id = graphicLineupId(tuple), had = last[id] || [];
        if (!graphicAble(key, [], o.machines)) { out.held[id] = 1; return; }
        at = at.filter(function (x) { if (graphicAble(key, x.g.needs, o.machines)) return true; if (had.indexOf(x.g.id) >= 0) out.held[id] = 1; return false; });
        if (out.held[id]) return;
        var two = at.some(function (x) { return !x.g.problem && x.g.needs.indexOf('standings') >= 0; }) && graphicAble(key, [], o.machines, GRAPHIC_CONTRACT_2), table = two ? standingsFields(M, ev) : null;
        var items = at.map(function (x) {
          var g = x.g, base = { itemKey: 'gr:' + g.id, output: x.place.output, g: g, problem: g.problem ? { code: g.problem.code, detail: g.problem.detail } : null, fields: {}, typed: {} };
          var student = graphicStudent(M, g.name); if (base.problem) { base.name = student ? '' : g.name; return base; }
          if (student) return null;  // its name matches a student added since: it can't be sent
          var keep = {}; g.fields.forEach(function (f) { if (graphicOwn(x.place.typed, f.n)) { var t = {}; t[f.n] = x.place.typed[f.n]; if (!graphicTyped(M, g, t).why) keep[f.n] = t[f.n]; } });
          base.name = g.name; base.fields = graphicFacts(M, ev, g, x.place); base.typed = graphicTyped(M, g, keep).typed;
          if (table && g.needs.indexOf('standings') >= 0) Object.assign(base.fields, table);
          return base;
        }).filter(Boolean);
        if (!items.length) return;
        out.lineups.push({ lineupId: id, lineupTuple: tuple, version: two && items.some(function (x) { return x.g.needs.indexOf('standings') >= 0; }) ? 2 : 1, items: items, system: { systemKey: key, displayName: str(names[key]).slice(0, 200) },
          event: graphicEventOf(M, ev, o.localOf) });
      });
    });
    return out;
  }
  /** Each of these games as the event catalog has it now, its name left out when it holds a student's. keys: event keys. */
  function graphicEventFacts(M, keys, localOf) {
    var out = {}; keys.forEach(function (k) { var ev = graphicOwn(M.eventByKey, k) ? M.eventByKey[k] : null; if (ev && !out[k]) out[k] = graphicEventOf(M, ev, localOf); });
    return out;
  }
  function graphicEventOf(M, ev, localOf) {
    return { eventKey: ev.key, displayName: graphicEventName(M, ev.name), eventDate: engineRealDate(ev.date) ? ev.date : null, eligibility: engineEligibility(ev, M.now), timing: engineTiming(ev, localOf) };
  }
  function graphicEventName(M, name) { return graphicStudent(M, name) ? '' : str(name).slice(0, 200).replace(/[\ud800-\udbff]$/, ''); }
  /** What a lineup was built from; the same token means nothing to publish. */
  function graphicToken(s) {
    return engineSha256(engineJcs((s.version === 2 ? [2] : []).concat([s.lineupTuple, s.event, s.system, s.items.map(function (x) { var f = x.g.file; return [x.itemKey, x.output, x.name, x.problem, x.g.version, x.g.needs, [f.id, f.md5, f.size, f.mod, f.head, f.sha], x.fields, x.typed]; })])));
  }
  function graphicPlaybackFp(d) {
    var sha = {}; d.packages.forEach(function (p) { sha[p.packageKey] = p.sha256; });
    return engineSha256(engineJcs({ state: d.lineupState, items: d.items.map(function (x) { return [x.itemKey, x.output, x.packageKey ? sha[x.packageKey] : null, x.problem ? x.problem.code : null, x.fields, x.typed]; }) }));
  }
  /** lineup.json (5.2). s: a lineup of graphicLineups (or a published lineup, with ctx.removed). ctx: { feedId, epoch, generationSequence, generatedAt }. */
  function graphicLineup(s, ctx) {
    var items = [], packs = [], bytes = 0, probs = [], over = function (d, n, max) { items = []; packs = []; probs = [{ code: 'LIMIT_EXCEEDED', detail: d, observed: n, limit: max }]; };
    if (!ctx.removed) s.items.forEach(function (x, i) {
      var f = x.g.file, bad = !!x.problem, key = bad ? null : 'p' + (packs.length + 1);
      if (!bad) { bytes += f.size; packs.push({ packageKey: key, originalDriveId: f.id, sourceRevision: { md5: f.md5, size: f.size, modifiedTime: f.mod || null, headRevisionId: f.head || null }, mimeType: 'application/zip',
        deliveryPath: 'graphics/packages/' + f.sha + GRAPHIC_EXT, byteLength: f.size, sha256: f.sha }); }
      items.push({ position: i + 1, itemKey: x.itemKey, output: x.output, packageKey: key, problem: x.problem, graphicId: bad ? null : x.g.id, graphicVersion: bad ? null : x.g.version, displayName: x.name, needs: bad ? [] : x.g.needs, fields: x.fields, typed: x.typed });
    });
    if (items.length > GRAPHIC_ITEMS) over('items', items.length, GRAPHIC_ITEMS); else if (bytes > GRAPHIC_LIMITS.total) over('total_bytes', bytes, GRAPHIC_LIMITS.total);
    var make = function () {
      var d = { contractVersion: 'piraiders-graphics-lineup/' + (s.version === 2 && !ctx.removed && items.length ? 2 : 1), feedId: ctx.feedId, epoch: ctx.epoch, lineupId: s.lineupId, lineupTuple: s.lineupTuple, generation: '', generationSequence: ctx.generationSequence, generatedAt: ctx.generatedAt,
        lineupState: ctx.removed ? 'removed' : probs.length || items.some(function (x) { return x.problem; }) ? 'incomplete' : items.length ? 'complete' : 'empty', problems: probs, schoolYear: s.lineupTuple[0], event: s.event, system: s.system,
        items: items, packages: packs, playbackFingerprint: '', metadataFingerprint: '' };
      d.playbackFingerprint = graphicPlaybackFp(d); d.metadataFingerprint = engineMetadataFp(d); d.generation = engineGeneration(ctx.epoch, ctx.generationSequence, d.metadataFingerprint);
      return d;
    };
    var doc = make(), len = engineUtf8(engineJson(doc)).length; if (len > GRAPHIC_LIMITS.doc) { over('document_bytes', len, GRAPHIC_LIMITS.doc); doc = make(); }
    return doc;
  }
  /** The members current.json and the graphics catalog share. */
  function graphicPin(d, sha) {
    return { generation: d.generation, generationSequence: d.generationSequence, lineupPath: graphicPath(d.lineupId, d.generation), lineupSha256: sha, lineupState: d.lineupState, playbackFingerprint: d.playbackFingerprint, metadataFingerprint: d.metadataFingerprint };
  }
  function graphicCurrent(d, sha) { return Object.assign({ contractVersion: 'piraiders-graphics-current/1', feedId: d.feedId, epoch: d.epoch, lineupId: d.lineupId, lineupTuple: d.lineupTuple }, graphicPin(d, sha)); }
  /** A catalog entry from a published lineup. n: its item count when d is current.json. */
  function graphicEntry(d, sha, n) {
    var p = graphicPin(d, sha);
    return { lineupId: d.lineupId, systemKey: d.lineupTuple[2], generation: p.generation, generationSequence: p.generationSequence, lineupState: p.lineupState, lineupPath: p.lineupPath, lineupSha256: sha, playbackFingerprint: p.playbackFingerprint,
      metadataFingerprint: p.metadataFingerprint, itemCount: n === undefined ? d.items.length : n };
  }
  /** graphics/catalog.json (section 6). o: { feedId, epoch, generatedAt, schoolYear, systems, rows: [{ entry, event }], in order }. Over a bound it throws. */
  function graphicCatalog(o) {
    var by = {}, events = [];
    o.rows.forEach(function (r) { var e = by[r.event.eventKey]; if (!e) { e = by[r.event.eventKey] = Object.assign({}, r.event, { lineups: [] }); events.push(e); } if (!e.lineups.some(function (x) { return x.lineupId === r.entry.lineupId; })) e.lineups.push(r.entry); });
    if (events.length > GRAPHIC_LIMITS.events || o.rows.length > GRAPHIC_LIMITS.lineups) throw new Error('over ' + GRAPHIC_LIMITS.events + ' games or ' + GRAPHIC_LIMITS.lineups + ' lineups of graphics: the previous list stays');
    var d = { contractVersion: 'piraiders-graphics-catalog/1', feedId: o.feedId, epoch: o.epoch, graphicsCatalogSequence: 1, generatedAt: o.generatedAt, schoolYear: o.schoolYear,
      systems: o.systems.map(function (s) { return { systemKey: s.systemKey, displayName: str(s.displayName).slice(0, 200), installationIds: s.installationIds.slice() }; }), events: events };
    if (engineUtf8(engineJson(d)).length > GRAPHIC_LIMITS.catalog) throw new Error('the list of graphics is over ' + GRAPHIC_LIMITS.catalog + ' bytes: the previous list stays');
    return d;
  }
  /** Is this the catalog already on Drive, apart from its number and time? */
  function graphicCatalogSame(prev, doc) {
    var bare = function (d) { var c = Object.assign({}, d); delete c.graphicsCatalogSequence; delete c.generatedAt; return engineJcs(c); };
    try { return !!prev && bare(prev) === bare(doc); } catch (e) { return false; }
  }
  /** The graphics half of the fenced commit (R-176 4.2 step 5), inside the same hold of the lock, just after the event catalog. o: { owner, fence, epoch,
   * candidates: [{ lineupId, token, doc }] (their lineup.json already written), tokens (after reading the Sheet again), catalog(written) → the
   * document }. → { ok, st, written: { <lineupId>: entry }, dropped, sequence }. */
  function graphicCommit(st, o) {
    var s = engineState(st), out = { ok: false, st: s, written: {}, dropped: [], sequence: null };
    if (!engineOwns(s, o.owner, o.fence)) { out.why = engineRefuse(s, 'graphics', o).why; return out; }
    if (engineFeedEpoch(s) !== +o.epoch) { out.why = 'the epoch changed'; return out; }
    o.candidates.forEach(function (c) {
      var p = graphicPath(c.lineupId, c.doc.generation), cur = engineReadJson(s.tree, graphicPath(c.lineupId));
      if (o.tokens[c.lineupId] !== c.token || !engineHas(s.tree, p) || (cur && !(+c.doc.generationSequence > +cur.generationSequence))) { out.dropped.push(c.lineupId); return; }
      var sha = engineSha256(s.tree[p]); s.tree[graphicPath(c.lineupId)] = engineJson(graphicCurrent(c.doc, sha)); out.written[c.lineupId] = graphicEntry(c.doc, sha);
    });
    var doc = o.catalog(out.written), prev = engineReadJson(s.tree, 'graphics/catalog.json');
    if (doc && !graphicCatalogSame(prev, doc)) {
      var r = engineReserve(s, { owner: o.owner, fence: o.fence, graphicsCatalog: true }); if (!r.ok) { out.why = r.why; return out; }
      s = r.st; s.tree['graphics/catalog.json'] = engineJson(Object.assign({}, doc, { graphicsCatalogSequence: r.n })); out.sequence = r.n;
    }
    out.ok = true; out.st = s; return out;
  }
  /** The graphics member of a capabilities file (section 8), or null when it isn't the agreed shape. */
  function graphicCaps(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join() !== 'contracts,needs,packages') return null;
    var list = function (L, ok) { return Array.isArray(L) && L.length >= 1 && L.length <= 8 && L.every(function (v, i) { return ok(v) && L.indexOf(v) === i; }); };
    return list(x.contracts, function (v) { return typeof v === 'string' && /^piraiders-graphics\/[1-9][0-9]{0,2}$/.test(v); }) && list(x.packages, function (v) { return Math.floor(v) === v && v >= 1 && v <= 999; }) &&
      list(x.needs, function (v) { return typeof v === 'string' && /^[a-z][a-z-]{0,39}$/.test(v); }) ? { contracts: x.contracts.slice(), packages: x.packages.slice(), needs: x.needs.slice() } : null;
  }
  /*END SERVER-ONLY*/
