/* PiRaiders Core, part 34: the district standings table (Library › Standings; what goes to the graphics is docs/engine/GRAPHICS_2.md). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* One Settings row a school year, 'District Standings: <year>', whose Value is JSON:
   * { v: 1, sport (an event type), name ('District 1-6A'), teams: [School Key], start: { <School Key>: [wins, losses] before district games },
   *   games: [{ i (its id), d: 'YYYY-MM-DD', h, a (School Keys), w: '' not known | 'h' | 'a' won | 'x' not played }],
   *   ties: [{ at (the table's date), order: [School Key] }] } (an order he set for teams level on that date).
   * The table counts only up to the last date with every result in, so it is never half a week. */
  var STANDINGS_KEY = 'District Standings: ', STANDINGS_TEAMS = 20, STANDINGS_GAMES = 200;
  function standingsRead(v) {
    var j; try { j = JSON.parse(str(v) || 'null'); } catch (e) { return null; }
    if (!j || typeof j !== 'object' || j.v !== 1) return null;
    var S = { v: 1, sport: str(j.sport), name: str(j.name), teams: [], start: {}, games: [], ties: [] };
    (Array.isArray(j.teams) ? j.teams : []).forEach(function (k) { k = str(k); if (k && S.teams.indexOf(k) < 0) S.teams.push(k); });
    S.teams.forEach(function (k) { var r = j.start && j.start[k]; if (Array.isArray(r) && standingsCount(r[0]) !== null && standingsCount(r[1]) !== null) S.start[k] = [+r[0], +r[1]]; });
    (Array.isArray(j.games) ? j.games : []).forEach(function (g) {
      if (g && str(g.i) && isDate(str(g.d)) && g.h !== g.a && S.teams.indexOf(str(g.h)) >= 0 && S.teams.indexOf(str(g.a)) >= 0) S.games.push({ i: str(g.i), d: str(g.d), h: str(g.h), a: str(g.a), w: ['h', 'a', 'x'].indexOf(g.w) >= 0 ? g.w : '' });
    });
    S.games.sort(function (x, y) { return x.d.localeCompare(y.d); });  // games of one day stay as he typed them
    S.ties = (Array.isArray(j.ties) ? j.ties : []).filter(function (t) { return t && isDate(str(t.at)) && Array.isArray(t.order); }).map(function (t) { return { at: str(t.at), order: t.order.map(str) }; });
    return S;
  }
  /** This school year's season, or null while he hasn't set one up. */
  function standingsOf(M) { return M && M.settings ? standingsRead(M.settings[STANDINGS_KEY + M.year]) : null; }
  function standingsValue(S) {
    var t = JSON.stringify({ v: 1, sport: S.sport, name: S.name, teams: S.teams, start: S.start, games: S.games, ties: S.ties });
    if (t.length > 45000) throw new Error('The standings have too much in them to save.');
    return t;
  }
  /** Wins or losses as typed: 0 to 99, or null. */
  function standingsCount(v) { v = str(v).trim(); return /^\d{1,2}$/.test(v) ? +v : null; }
  /** '3-1' → [3, 1]; '' → null (not typed yet); anything else → undefined. */
  function standingsRecord(v) { v = str(v).replace(/\s+/g, ''); if (!v) return null; var m = /^(\d{1,2})[-–](\d{1,2})$/.exec(v); return m ? [+m[1], +m[2]] : undefined; }
  function standingsMonday(d) { return addDays(d, -((weekday(d) + 6) % 7)); }
  function standingsTeam(M, k) { return (M.schoolByKey && M.schoolByKey[k]) || { key: k, name: 'A school that was removed', code: '', primary: '' }; }
  /** What is wrong with a game before it is saved, in plain words, or ''. */
  function standingsGameWhy(M, S, g) {
    var name = function (k) { return standingsTeam(M, k).name; }, bounds = yearRange(M);
    if (!isDate(g.d)) return 'Pick the date.';
    if (g.d < bounds.from || g.d > bounds.to) return 'That date isn’t in ' + M.year + '.';
    if (S.teams.indexOf(g.h) < 0 || S.teams.indexOf(g.a) < 0) return 'Pick both teams.';
    if (g.h === g.a) return name(g.h) + ' can’t play itself.';
    var on = S.games.filter(function (x) { return x.i !== g.i; }), twice = on.filter(function (x) { return x.d === g.d && [x.h, x.a].some(function (k) { return k === g.h || k === g.a; }); })[0];
    if (twice) return name([twice.h, twice.a].indexOf(g.h) >= 0 ? g.h : g.a) + ' already has a game on ' + fmtDate(g.d) + '.';
    var again = on.filter(function (x) { return (x.h === g.h && x.a === g.a) || (x.h === g.a && x.a === g.h); })[0];
    if (again) return name(g.h) + ' and ' + name(g.a) + ' already play each other on ' + fmtDate(again.d) + '.';
    return on.length >= STANDINGS_GAMES ? 'That is more games than one season can hold.' : '';
  }
  function standingsNewId(S) { return 'g' + (1 + S.games.reduce(function (n, g) { return Math.max(n, +g.i.slice(1) || 0); }, 0)); }
  /** District games on the app's own schedule that the season doesn't have, or has on another day: [{ d, h, a, was: game or null }]. */
  function standingsFromEvents(M, S) {
    var out = [], seen = {};
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
      if (ev.old || ev.cancelled || ev.type !== S.sport || !isDate(ev.date)) return;
      var t = eventSchools(M, ev), h = t.home && t.home.key, a = t.away && t.away.key; if (!h || !a || h === a || S.teams.indexOf(h) < 0 || S.teams.indexOf(a) < 0) return;
      var pair = [h, a].sort().join('|'); if (seen[pair]) return; seen[pair] = 1;
      var was = S.games.filter(function (g) { return [g.h, g.a].sort().join('|') === pair; })[0] || null;
      if (!was || (was.d !== ev.date && !was.w)) out.push({ d: ev.date, h: h, a: a, was: was });
    });
    return out.sort(function (x, y) { return x.d.localeCompare(y.d); });
  }
  /** The last date with every result in, that day and before it, or ''. */
  function standingsThrough(S) {
    var open = S.games.filter(function (g) { return !g.w; })[0], done = S.games.filter(function (g) { return !open || g.d < open.d; });
    return done.length ? done[done.length - 1].d : '';
  }
  /** The games over by this day that still have no winner. A game counts from the day after it. */
  function standingsMissing(S, today) { return S.games.filter(function (g) { return !g.w && g.d < today; }); }
  /** The rows on a date ('' = before the first district game), best first: [{ key, w, l, place, level: teams it is level with, itself too }]. */
  function standingsAt(M, S, date) {
    var before = '', from = date ? standingsMonday(date) : ''; S.games.forEach(function (g) { if (g.d < from && g.w && g.w !== 'x') before = g.d; });
    var last = before ? standingsAt(M, S, before).map(function (r) { return r.key; }) : [], rec = {};
    S.teams.forEach(function (k) { rec[k] = { key: k, w: 0, l: 0 }; });
    var done = S.games.filter(function (g) { return g.d <= date && (g.w === 'h' || g.w === 'a'); });
    done.forEach(function (g) { rec[g.w === 'h' ? g.h : g.a].w++; rec[g.w === 'h' ? g.a : g.h].l++; });
    var pct = function (w, l) { return w + l ? w / (w + l) : 0.5; }, all = function (k) { var s = S.start[k] || [0, 0]; return pct(s[0] + rec[k].w, s[1] + rec[k].l); };
    var level = function (a, b) { return a.w === b.w && a.l === b.l; };
    var rows = S.teams.map(function (k) { return rec[k]; }).sort(function (a, b) {
      return pct(b.w, b.l) - pct(a.w, a.l) || b.w - a.w || a.l - b.l || last.indexOf(a.key) - last.indexOf(b.key) || all(b.key) - all(a.key) || standingsTeam(M, a.key).name.localeCompare(standingsTeam(M, b.key).name);
    }), out = [];
    for (var i = 0; i < rows.length;) {
      var group = rows.slice(i).filter(function (r) { return level(r, rows[i]); }), keys = group.map(function (r) { return r.key; }), order = null;
      var set = group.length > 1 && S.ties.filter(function (t) { return t.at === date && t.order.length === keys.length && t.order.every(function (k) { return keys.indexOf(k) >= 0; }); })[0];
      if (set) order = set.order;
      else if (group.length === 2) {
        var met = done.filter(function (g) { return keys.indexOf(g.h) >= 0 && keys.indexOf(g.a) >= 0; }), won = met.filter(function (g) { return (g.w === 'h' ? g.h : g.a) === keys[0]; }).length;
        if (won * 2 !== met.length) order = won * 2 > met.length ? keys : [keys[1], keys[0]];
      }
      (order || keys).forEach(function (k, n) { out.push(Object.assign({}, rec[k], { place: order || group.length === 1 ? String(i + n + 1) : 'T' + (i + 1), level: keys, set: !!set })); });
      i += group.length;
    }
    return out;
  }
  /** The table now. → { through, played (district games counted), rows: [{ key, name, code, color, place, w, l, all: [w, l] or null, was: its line the
   * week before or null, level, set }] }. */
  function standingsTable(M, S) {
    var through = standingsThrough(S), from = through && standingsMonday(through), before = ''; S.games.forEach(function (g) { if (g.d < from && g.w && g.w !== 'x') before = g.d; });
    var last = before ? standingsAt(M, S, before).map(function (r) { return r.key; }) : null;
    return { through: through, played: S.games.filter(function (g) { return g.d <= through && g.w !== 'x'; }).length, rows: standingsAt(M, S, through).map(function (r) {
      var t = standingsTeam(M, r.key), s = S.start[r.key];
      return Object.assign(r, { name: t.name, code: str(t.code).toUpperCase(), color: colourHex(t.primary), all: s ? [s[0] + r.w, s[1] + r.l] : null, was: last ? last.indexOf(r.key) + 1 : null });
    }) };
  }
  /** Long day words for a graphic: 'Friday, October 9'. */
  function standingsDay(d) { return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday(d)] + ', ' + MONTH_LONG[+d.slice(5, 7) - 1] + ' ' + +d.slice(8, 10); }
  /** What a standings graphic on this event is sent (GRAPHICS_2.md 2.1), or null when there is no table for its sport. */
  function standingsFields(M, ev) {
    var S = standingsOf(M); if (!S || ev.type !== S.sport || S.teams.length < 2 || !S.games.length || S.teams.some(function (k) { return !(M.schoolByKey && M.schoolByKey[k]); })) return null;
    var T = standingsTable(M, S), wide = function (n) { return n > 99 ? 99 : n; }, clean = function (v, n) { return str(v).replace(/[\u0000-\u001f\u007f-\u009f<>|\\]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).replace(/[\ud800-\udbff]$/, '').trim(); };
    var rows = T.rows.map(function (r) {
      return [r.place, /^[A-Z0-9]{1,12}$/.test(r.code) && !/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(r.code) ? r.code : '', clean(r.name, 100), r.w + '-' + r.l, r.all ? wide(r.all[0]) + '-' + wide(r.all[1]) : '', r.was || '', r.color].join('|');
    });
    return T.rows.some(function (r) { return !clean(r.name, 100); }) ? null : { standings: rows.join('\n'), standingsTitle: clean(S.name, 100), standingsDate: T.through ? 'Through ' + standingsDay(T.through) : '' };
  }
  /** The To-do's line: winners to type in. One for each week, from the morning after its last game; a week later the next one takes over. */
  function standingsTodo(M, today, db) {
    var S = !M || M.readOnly ? null : standingsOf(M); if (!S) return [];
    var end = {}; S.games.forEach(function (g) { end[standingsMonday(g.d)] = g.d; });
    var miss = standingsMissing(S, today).filter(function (g) { return end[standingsMonday(g.d)] < today; }); if (!miss.length) return [];
    var week = standingsMonday(miss[miss.length - 1].d), last = end[week];
    var item = 'STAND-' + week, state = '', first = miss[0].d === miss[miss.length - 1].d;
    ((db || {})['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year && str(r.Item) === item) state = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    return [{ id: item + '|' + addDays(last, 1), item: item, source: 'board', group: 'prep', title: 'Enter the ' + (S.sport.toLowerCase() || 'district') + ' winners: ' + plural(miss.length, 'district game'), due: addDays(last, 1), byItem: true, state: state, auto: true,
      autoText: 'every game played has its winner', note: (first ? 'Played ' + fmtDate(miss[0].d) : 'Played ' + fmtDate(miss[0].d) + ' to ' + fmtDate(miss[miss.length - 1].d)) + '. The standings graphic waits for them', go: 'standings', key: item, superseded: false }];
  }
