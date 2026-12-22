/* PiRaiders Core, part 25: the schedule import, calendar links, independent games and sign-ups (R-05, R-20). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---------- the schedule import (2.13.0, R-05 option B + R-20): names, levels, home or away, independent games */
  /** Words that say nothing about which school or venue: they never decide a match on their own. */
  var NAME_FILLER = ['high', 'school', 'hs', 'the', 'of', 'and', 'isd', 'jr', 'sr', 'campus'];
  function foldAccents(x) { x = str(x); try { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return x; } }
  function nameWords(x) { return norm(foldAccents(x)).replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean).map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; }); }
  /** The names you matched by hand before (Settings › Import Names): { 'school:wylie east': 'East', 'venue:…': … }. */
  function importMemo(S) { var v = str((S || {})['Import Names']); if (!v) return {}; try { var o = JSON.parse(v); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  /** A name from a schedule matched to one of yours (decision 378). kind: 'school' | 'venue' | 'type'.
   * Returns { value, how }: how = 'same' | 'remembered' | 'close' | '' (no match: value ''). */
  /** A type's words with girls/women/lady as g:f and boys/men as g:m, and co-ed dropped. */
  function typeWords(x) {
    return norm(x).replace(/[’']/g, '').replace(/\bco ?-?ed\b/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean).map(function (w) {
      if (/^(girls?|women|womens|woman|lady|ladies)$/.test(w)) return 'g:f';
      if (/^(boys?|men|mens|man)$/.test(w)) return 'g:m';
      return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w;
    }).filter(function (w, i, a) { return a.indexOf(w) === i; });
  }
  function importMatch(M, kind, text, memo) {
    text = str(text); if (!text) return { value: '', how: '' };
    var list = kind === 'school' ? (M.db.Lists || []).map(function (l) { return str(l.Schools); }).filter(Boolean)
      : kind === 'venue' ? (M.db.Venues || []).map(function (v) { return str(v.Venue); }).filter(Boolean) : Object.keys(M.types);
    var same = list.filter(function (x) { return norm(x) === norm(text); })[0]
      || list.filter(function (x) { return norm(htmlDecode(x)) === norm(htmlDecode(text)); })[0];  // Q-099 review: a name stored with web code ("Track &amp; Field") is the decoded name
    if (same) return { value: same, how: 'same' };
    var m = (memo || {})[kind + ':' + norm(text)];
    if (m !== undefined && (m === '' || list.indexOf(m) >= 0)) return { value: m, how: 'remembered' };
    var words = nameWords(text);
    if (kind === 'type') {
      // 2.13.1: "Women's Basketball" is your "Girls Basketball"; "Football (Men's)" is your "Football" when only one type has the sport's words.
      // 2.19.1 (QA): season and level words are dropped first, so "Girls Varsity Basketball" is your Women's Basketball.
      var SEASON = /^(fall|spring|winter|summer|season|varsity|team)$/, noSeason = function (ws) { return ws.filter(function (w) { return !SEASON.test(w); }); };
      var tw = typeWords(text), key = noSeason(tw).sort().join(' ');
      var hit = list.filter(function (x) { return noSeason(typeWords(x)).sort().join(' ') === key; });
      if (hit.length === 1) return { value: hit[0], how: 'close' };
      // 2.14.0: a season or level word isn't the sport ("Men's Tennis Fall" is your "Tennis").
      var bareOf = function (ws) { return ws.filter(function (w) { return w !== 'g:f' && w !== 'g:m' && !SEASON.test(w); }).sort().join(' '); };
      var bare = bareOf(tw);
      var plain = list.filter(function (x) { var xw = typeWords(x); return !xw.some(function (w) { return /^g:/.test(w); }) && bareOf(xw) === bare; });
      return plain.length === 1 ? { value: plain[0], how: 'close' } : { value: '', how: '' };
    }
    if (kind === 'school') {
      // A campus name or its initials ("Wylie East High School", "WEHS"), from Setup › Field trips › Campuses.
      var byCampus = '', best = 0, tie = false;
      (M.db.Campuses || []).forEach(function (c) {
        var nm = str(c['Campus Name']), init = nameWords(nm).map(function (w) { return w.charAt(0); }).join('');
        if (byCampus || !nm || list.indexOf(str(c.School)) < 0) return;
        if (norm(nm) === norm(text) || (init.length >= 2 && words.length === 1 && norm(text).replace(/[^a-z0-9]/g, '') === init)) byCampus = str(c.School);
      });
      if (byCampus) return { value: byCampus, how: 'close' };
      // "Wylie High", "Wylie High School Pirates": every real word of the campus name and the school's own words are in it;
      // the campus with the most real words wins ("Wylie East High School" is East, not High).
      (M.db.Campuses || []).forEach(function (c) {
        var sc = str(c.School); if (list.indexOf(sc) < 0) return;
        var cw = nameWords(c['Campus Name']).filter(function (w) { return NAME_FILLER.indexOf(w) < 0; }), sw = nameWords(sc);
        if (!cw.length || !cw.every(function (w) { return words.indexOf(w) >= 0; }) || !sw.every(function (w) { return words.indexOf(w) >= 0; })) return;
        if (cw.length > best) { best = cw.length; byCampus = sc; tie = false; } else if (cw.length === best && sc !== byCampus) tie = true;
      });
      if (byCampus && !tie) return { value: byCampus, how: 'close' };
      byCampus = '';
    }
    // Every word of one of yours is in it: "Wylie East High School" → East; "Williams Center" → William Center.
    // A name made only of filler words ("High") doesn't match "Rowlett High School" on the filler alone (2.13.0).
    var hits = list.filter(function (x) { var xw = nameWords(x); return xw.length && xw.some(function (w) { return NAME_FILLER.indexOf(w) < 0; }) && xw.every(function (w) { return words.indexOf(w) >= 0; }); });
    if (kind === 'school') {
      // 2.19.1 (QA): "Plano East" or "East Bernard" isn't your East: other real words must come from that school's campus name.
      hits = hits.filter(function (x) {
        var ok = nameWords(x).concat((M.db.Campuses || []).filter(function (c) { return str(c.School) === x; }).reduce(function (a, c) { return a.concat(nameWords(c['Campus Name'])); }, []));
        return words.every(function (w) { return NAME_FILLER.indexOf(w) >= 0 || ok.indexOf(w) >= 0; });
      });
    }
    if (hits.length > 1) { var strong = hits.filter(function (x) { return nameWords(x).some(function (w) { return NAME_FILLER.indexOf(w) < 0; }); }); if (strong.length) hits = strong; }
    if (hits.length > 1) { var most = Math.max.apply(null, hits.map(function (x) { return nameWords(x).length; })); hits = hits.filter(function (x) { return nameWords(x).length === most; }); }
    return hits.length === 1 ? { value: hits[0], how: 'close' } : { value: '', how: '' };
  }
  /** 'varsity', 'sub' (JV, freshman, sub-varsity) or '' when the text doesn't say. */
  function levelOf(t) {
    t = ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    if (/ (jv|jv2|jv ?[ab]|junior varsity|freshman|freshmen|fresh|frosh|fr|9th|9th grade|sophomore|sophomores|soph|10th grade|sub varsity|subvarsity|b team|c team|jv red|jv white) /.test(t)) return 'sub';  // 2.27.1: frosh, sophomore
    if (/ (varsity|var) /.test(t) || t === ' v ') return 'varsity';  // a Level column of just "V"; not the "v" in "East v Rowlett" (2.13.0)
    return '';
  }
  /** 'home', 'away', 'neutral' or ''. */
  function homeAwayOf(t) {
    t = norm(t);
    if (/^(home|h|host|hosting)$/.test(t) || /^(home|host|hosting)\b/.test(t) || /^h\s*[(\[]/.test(t)) return 'home';
    if (/^(away|a|at|road|visitor|visiting|@)$/.test(t) ||  // 2.49.1: "at" (a vs / at column)
       /^(away|road|visitor|visiting)\b/.test(t) || /^a\s*[(\[]/.test(t)) return 'away';  // 2.25.1: "A (bus)"  // 2.23.0 bug-check: "Away game", "Away (bus)"
    if (/^(neutral|n|neutral site)$/.test(t) || /^neutral\b/.test(t)) return 'neutral';
    return '';
  }
  var NO_GAME_RE = /^\W*(bye|open( date)?|off|idle|tb[ad]|tba\/tbd|no game|none|open week)\W*$/i;  // 2.25.1: a schedule's placeholder, not an opponent
  var TOURNAMENT_RE = /\b(tournament|tourney|invitational|tourn|classic|shootout|showdown|festival|championships?|tip-?off|scrimmage|jamboree)\b/i, CANCELLED_RE = /\b(cancell?ed|postponed|ppd)\b/i;
  /** How long a game lasts when the schedule gives only its start. */
  var CANCEL_TAIL = /\s*(?:[-–:,]\s*|[(\[]\s*)?\b(?:cancell?ed|postponed|ppd)\b\s*[)\]]?\s*$/i;  // "Sachse - CANCELLED", "Sachse (Postponed)"
  var GAME_MINUTES = 120;
  var LEFT_WORDS = { away: ['away game', 'away games'], level: ['JV or freshman game', 'JV or freshman games'], tournament: ['tournament', 'tournaments'], doubleheader: ['second game of a doubleheader', 'second games of doubleheaders'], cancelled: ['cancelled game', 'cancelled games'], sport: ['game of a sport you don’t film', 'games of sports you don’t film'], past: ['game already played', 'games already played'], passed: ['game you passed on before', 'games you passed on before'] };
  /** Turn pasted (or imported) rows into events to review (decision 294; 2.13.0: R-05 option B and R-20).
   * defaults: { type, home, venue, start, end, memo }. Each item: { fields (for newEventRows), problems: [text], duplicate: event key or '',
   * change: null or { event, fields, lines } (an event already in the app that the schedule changed), left: '' or why it was left out
   * (independent games: away, level, tournament, doubleheader, cancelled), newType: null or { name, mode }, independent, check, ok }. */
  function pasteEvents(M, rows, map, defaults, header) {
    defaults = defaults || {};
    var memo = defaults.memo || importMemo(M.settings), out = [], passed = defaults.passed || calendarPassed(M.settings);
    var feedIds = {}, cid = map.indexOf('Calendar ID');  // 2.13.1: every calendar id in this import
    if (cid >= 0) (header ? rows.slice(1) : rows).forEach(function (r) { if (str(r[cid])) feedIds[str(r[cid])] = 1; });
    var has = function (f) { return map.indexOf(f) >= 0; };
    // 2.14.0: the check screen's fixes. fix[row] = { field: text } typed into that row; fill = { Type, Starts } for every row that has none.
    var fixes = defaults.fix || {}, fill = defaults.fill || {};
    (header ? rows.slice(1) : rows).forEach(function (r, ri) {
      var fx = fixes[ri] || {};
      var cell = function (f) { if (Object.prototype.hasOwnProperty.call(fx, f)) return str(fx[f]); var i = map.indexOf(f); return i >= 0 ? str(r[i]) : ''; };
      var keep = [];  // problems no event check shows after the import: they go in the event's Import Note if you import it anyway
      var date = parseDateText(cell('Date'), M.season), problems = [], check = cell('Check');
      var cover = norm(cell('Coverage')), coverCrew = /^(crew|crew event)$/.test(cover), coverInd = /^(independent|indep|ind|independent filming)$/.test(cover) || (defaults.scope === 'ind' && !coverCrew);  // 2.16.0: Independent's import takes a new sport as one of its own
      var calId = cell('Calendar ID'), fromCal = !!calId;  // 2.13.1: a game from a calendar link
      // Q-099: a file's Type is decoded here; a calendar's row was decoded once already, in icsGames (so "&amp;amp;" stays "&amp;").
      var typeText = fromCal ? cell('Type') || str(fill.Type) : htmlDecode(cell('Type') || str(fill.Type)), tm = importMatch(M, 'type', typeText, memo), typeHit = tm.value, newType = null;
      var skipSport = !!typeText && tm.how === 'remembered' && tm.value === '';  // a sport you don't film (decision 423)
      if (typeText && !typeHit && !skipSport) {
        if (coverInd || fromCal) { newType = { name: cleanText(typeText).replace(/[|,]/g, ' ').replace(/\s+/g, ' ').trim(), mode: 'Independent' }; problems.push('“' + newType.name + '” isn’t a sport yet (Settings › Independent › Sports).'); }
        else problems.push('Type "' + typeText + '" isn’t in Settings › Crews › Event types' + (defaults.type ? '; using ' + defaults.type + '.' : ': pick one.'));
      }
      var type = typeHit || (newType ? newType.name : '') || (skipSport ? cleanText(typeText) : '') || str(defaults.type) || '';  // 2.14.0: no guessing a type
      var rule = M.types[type] || {}, ind = newType || skipSport ? true : type ? !!rule.independent : defaults.scope === 'ind';  // 2.16.0 bug-check: no type yet in Independent: one of its games (pick the sport)
      if (typeHit && coverInd && !ind) { problems.push(type + ' is a crew type (Settings › Crews › Event types), so this is a crew event.'); keep.push(problems[problems.length - 1]); }
      if (typeHit && coverCrew && ind) { problems.push(type + ' is a sport filmed on its own (Settings › Independent › Sports).'); keep.push(problems[problems.length - 1]); }
      // No Opponent column on a game schedule: the team column is the opponent ("Fri 9/4  Rockwall  7:00"), so the name is made from it.
      var nameAsAway = !header && rule.opponent && !has('Opponent') && cell('Event name');
      var awayRaw = nameAsAway ? cell('Event name') : cell('Opponent');
      var ha = homeAwayOf(cell('Home or away'));
      if (!ha && /^\s*(@|at\s)/i.test(awayRaw)) ha = 'away';  // 2.27.1 bug-check: "At Rowlett", "AT ROWLETT" too (a team really named "At …" is renamed by hand)
      var away = awayRaw.replace(/^(?:[Vv][Ss]\.?\s*|[Vv]ersus\s+|@\s*|[Aa][Tt]\s+)/, '').replace(CANCEL_TAIL, '');  // "@ Garland", "vs.Plano"; "At Ease HS" stays
      away = away.replace(/\s*,\s*$/, '');  // 2.25.1 bug-check: "Rockwall," from a loose comma line
      if (NO_GAME_RE.test(away)) away = '';  // 2.25.1 bug-check: "BYE", "Open date", "TBA" are no opponent (flagged, unticked)
      var homeText = cell('Home school'), hm = importMatch(M, 'school', homeText, memo), home = hm.value || (homeText ? '' : str(defaults.home));
      if (!ha && homeText && !hm.value && away && importMatch(M, 'school', away, memo).value) ha = 'away';  // 2.27.1 bug-check: "Home team Garland, Away team Wylie East": we're the visitors
      if (homeText && !hm.value && hm.how !== 'remembered') { problems.push('Home school "' + homeText + '" isn’t in Settings › General › Program › Schools.'); keep.push(problems[problems.length - 1]); }
      var venueText = cell('Venue'), vm = importMatch(M, 'venue', venueText, memo);
      if (venueText && !vm.value && vm.how !== 'remembered' && !(fromCal && (newType || (M.types[typeHit] || {}).independent))) { problems.push('Venue "' + venueText + '" isn’t in Settings › General › Places › Venues yet.'); keep.push(problems[problems.length - 1]); }  // 2.13.1: an independent game's venue is only shown
      var venue = vm.value || venueText || str(defaults.venue);
      var levelCell = cell('Level').trim(), level = levelOf(levelCell) || (LEVEL_SUB_EXTRA.test(levelCell) ? 'sub' : '') || levelOf([cell('Event name'), typeText, awayRaw].join(' '));
      // 2.19.1 (QA): Notes are free text ("makeup of the postponed game", "senior night classic"): only a Notes cell that starts with the status cancels; Notes never make a tournament.
      var all = [cell('Event name'), typeText, awayRaw, check].join(' ');
      // 2.25.1 bug-check: the crosstown game is one game even when its title says "Crosstown Showdown" or "Classic".
      var crossGame = !!(away && crossSchoolOf(M, away.replace(/\s+(crosstown|rivalry)\b.*$/i, '').replace(/\s+(\S+\s+)?(classic|showdown|shootout)\b.*$/i, ''), home));
      if (crossGame) check = check.split(/;\s*/).filter(function (c) { return !/^tournament$/i.test(c.trim()); }).join('; ');
      var tournament = TOURNAMENT_RE.test(all) && !crossGame, cancelled = CANCELLED_RE.test([cell('Event name'), check, awayRaw].join(' ')) || /^\W*(cancell?ed|postponed|ppd)\b/i.test(cell('Notes'));  // a Notes cell that *is* the status still counts
      var pm = parseTimeText(defaults.start) ? timeMin(parseTimeText(defaults.start)) >= 720 : !type || rule.opponent !== false;  // 2.14.0: no default time; a game's "7:00" is 7 PM (a training's 8:00 is 8 AM)
      var startText = cell('Starts') || (ind ? '' : str(fill.Starts)), tp = pasteTimeParts(startText), start = parseTimeText(tp.start, pm || ind) || (startText || ind ? '' : parseTimeText(defaults.start));  // B-19: "7:00 PM CT", "7:00-9:00 PM"
      var startGiven = !!(startText && start);  // the row's own time, not the dialog's default
      var endText = pasteTimeParts(cell('Ends')).start || tp.end, end = endNear(start, endText);
      // Bug-check: an end before the start (a "Bus Leaves" or call-time column read as Ends) is a problem, not a 24-hour event.
      if (end && isTime(start)) { var span = (timeMin(end) - timeMin(start) + 1440) % 1440; if (!span || span > 12 * 60) { problems.push('Ends ' + fmtTime(end) + ', before it starts at ' + fmtTime(start) + ': check the Ends column.'); end = ''; } }
      if (startText && !start && !(ind && /^(tb[ad]|tba\/tbd)$/i.test(startText))) problems.push('"' + startText + '" isn’t a time; ' + (!ind && defaults.start ? 'using ' + fmtTime(parseTimeText(defaults.start)) + '.' : 'add one.'));
      if (!start && !ind) start = parseTimeText(defaults.start);
      if (!has('Starts') && start && !ind && !startGiven) problems.push('No time column; using ' + fmtTime(start) + '.');
      if (!end && start) {
        var dur = ind ? rule.length || GAME_MINUTES : rule.length ? rule.length : isTime(defaults.start) && isTime(defaults.end) ? (timeMin(parseTimeText(defaults.end)) - timeMin(parseTimeText(defaults.start)) + 1440) % 1440 : 180;  // 2.21.0: the type's Usual length first
        end = pad(((timeMin(start) + (dur || 180)) % 1440) / 60 | 0) + ':' + pad((timeMin(start) + (dur || 180)) % 60);
      }
      var name = (!nameAsAway && cell('Event name')) || (ind ? [home, type].filter(Boolean).join(' ') + (away ? ' vs ' + away : '')
        : away ? (home || str(M.settings['Program Name']) || 'Home') + ' vs ' + away : type);
      name = cleanText(name);
      if (!cell('Date')) problems.push('No date.'); else if (!date) problems.push('"' + cell('Date') + '" isn’t a date.');
      var yr = M.yearRow, outside = date && isDate(yr['First Day']) && isDate(yr['Last Day']) && (date < yr['First Day'] || date > yr['Last Day']);
      if (outside) problems.push(fmtDate(date, { year: true }) + ' is outside ' + M.year + '.');
      if (rule.opponent && !away && !tournament) problems.push('No opponent.');
      var notes = [];  // 2.14.0: notes don't untick a row; problems do (you fix them, or import anyway)
      if (!start) { if (ind) notes.push('Time to be confirmed.'); else { problems.push('No start time.'); keep.push('No start time: add it, and a shift, in the event’s details.'); } }
      if (start && end && timeMin(start) === timeMin(end)) { problems.push('Starts and ends at the same time.'); end = ''; }
      // Independent filming takes home varsity games only, never tournaments (decisions 352, 388): the rest is left out entirely.
      var left = '';
      if (skipSport) left = 'sport';
      // 2.23.0 (your Change on 675 and 681): no away, neutral-site, JV or freshman game ever comes in, in either workspace, from a calendar link,
      // a file or a paste. Independent games are never tournaments either (decision 388). (2.22.0's "Also bring in" is gone.)
      else {
        // A row with no type yet ("No type: pick one") is only judged when it reads like a game (an opponent, home or away, or a level).
        var notOurs = type || awayRaw || ha || cell('Home or away') || cell('Level') ? notOurGame({ name: name, away: awayRaw, type: newType ? '' : type, homeAway: ha || cell('Home or away'), level: cell('Level'), text: typeText }, M) : '';
        if (notOurs) left = /away/.test(notOurs) ? 'away' : 'level';
        else if (ind && tournament) left = 'tournament';
      }
      if (!left && fromCal && !ind && date && date < dayOf(M.now)) left = 'past';  // a crew game already played; your call on 427: independent games come in anyway, so the calendar is the whole year
      var passedOn = !left && fromCal && passed[calId] && !(calId && M.events.some(function (e) { return e.calId === calId; }));  // 2.13.1 (decision 435): a game you left unticked before
      // The same game: same date and name or opponent, and the same type (2.13.0: Girls and Boys Basketball vs Sachse on one night are two games).
      var sameType = function (t2, ind2) { return norm(t2) === norm(type) || (!has('Type') && !ind && !ind2); };
      // 2.13.1 (decision 425): a game a calendar link brought before is found by its calendar id, wherever it moved. Otherwise the
      // same date, sport and school, and the same other team ("Garland HS Lady Owls" is your Garland); from a calendar link, the
      // only game of that sport at that school that day; then a game of yours within two weeks with the same other team (moved?).
      // The crosstown game (decision 436): the other team is your other school, so either school's event is this game.
      var cross = away ? crossSchoolOf(M, away, home) : '';
      var homeOk = function (e) { return !home || !e.home || e.home === home || (cross && e.home === cross); };
      var oppOk = function (e) { return norm(e.name) === norm(name) || (cross && e.home === cross) || (away && (norm(e.away) === norm(away) || sameOpponent(e.away, away))); };
      var byId = calId ? M.events.filter(function (e) { return e.calId === calId; })[0] : null, guess = '', moved = false, awayNow = false, fallback = false;
      var dup = byId || null;
      if (!dup && date) {
        // A game already linked to another id that's still on the calendar belongs to that row; one whose id is gone (re-issued) is free.
        var cands = M.events.filter(function (e) { return e.date === date && sameType(e.type, e.independent) && homeOk(e) && (!e.calId || e.calId === calId || !feedIds[e.calId] || cross); })
          .sort(function (a, b) { return (a.cancelled ? 1 : 0) - (b.cancelled ? 1 : 0); });
        dup = cands.filter(oppOk)[0] || null;
        var live = cands.filter(function (e) { return !e.cancelled; });
        var fallback = false;
        if (!dup && !left && fromCal && home && live.length === 1 && live[0].home === home) { dup = live[0]; fallback = true; if (away && live[0].away) guess = 'other team'; }  // one varsity game of a sport per school a day: the same game
      }
      var said = function (ev) { return ev && passed['g:' + calId + '>' + ev.key]; };  // a question you left unticked before: your game stays as it is
      if (byId && left === 'away' && !cross && !byId.cancelled && !said(byId)) { awayNow = true; left = ''; }  // a home game of yours is an away game on the calendar now
      if (!dup && fromCal && date && !left && home && away) {
        var near = M.events.filter(function (e) { return !e.cancelled && (!e.calId || !feedIds[e.calId]) && isDate(e.date) && e.date !== date && sameType(e.type, e.independent) && e.home === home && e.away && sameOpponent(e.away, away) && Math.abs(dtMin(e.date + 'T00:00') - dtMin(date + 'T00:00')) <= 14 * 1440; });
        if (near.length === 1) { dup = near[0]; if (passed['g:' + calId + '>' + near[0].key]) guess = 'kept'; else { moved = true; guess = 'moved'; } }  // a move you said no to: your game stays as it is, and no second one
      }
      var change = null;
      if (dup && !left && !dup.cancelled && guess !== 'kept') {
        // An updated schedule (decision 389): the same game with a new date, time or venue, or cancelled.
        var f2 = {}, lines = [];
        if (cancelled) { f2.Cancelled = true; lines.push('Cancelled on the schedule'); }
        else if (awayNow) { f2.Cancelled = true; lines.push('Now an away game on the calendar' + (ha === 'neutral' ? ' (neutral site)' : '') + ': cancel?'); guess = 'away'; }
        else {
          if (cross && home && dup.home && dup.home !== home && !said(dup)) { f2['Home School'] = home; lines.push('Home team changed: ' + dup.home + ' → ' + home); guess = guess || 'home'; }
          if ((byId || moved) && date && dup.date !== date) { f2['Event Date'] = date; lines.push((moved ? 'Moved? ' : 'Date changed: ') + fmtDate(dup.date) + ' → ' + fmtDate(date)); }
          if (guess === 'other team') { guess = ''; if (!sameOpponent(dup.away, away) && norm(dup.away) !== norm(away)) { f2['Away School'] = away; if (dup.away && dup.name.indexOf(dup.away) >= 0) f2['Event Name'] = dup.name.replace(dup.away, away); lines.push('Other team: ' + (dup.away || '—') + ' → ' + away); } }  // the calendar's name for them
          if (start && startGiven && (!isTime(dup.start) || normTime(dup.start) !== start)) {
            var len = isTime(dup.start) && isTime(dup.end) ? (timeMin(dup.end) - timeMin(dup.start) + 1440) % 1440 : 0;
            var ne = endText && end ? end : len ? pad(((timeMin(start) + len) % 1440) / 60 | 0) + ':' + pad((timeMin(start) + len) % 60) : end;
            f2['Event Start'] = start; if (ne && (!isTime(dup.end) || normTime(dup.end) !== ne)) f2['Event End'] = ne;
            lines.push(isTime(dup.start) ? 'Time changed: ' + fmtTime(dup.start) + ' → ' + fmtTime(start) : 'Time added: ' + fmtTime(start));
          }
          if (vm.value && norm(vm.value) !== norm(dup.venue)) { f2.Venue = vm.value; lines.push('Venue changed: ' + (dup.venue || '—') + ' → ' + vm.value); }
        }
        if (lines.length && (Object.keys(f2).length || guess)) change = { event: dup.key, fields: f2, lines: lines, guess: !!guess };
      }
      // 2.25.1 bug-check: a linked game you cancelled that is back on the calendar: ask (unticked); leaving it unticked remembers your answer.
      if (!change && dup && byId && dup.cancelled && !cancelled && !left && !said(dup)) change = { event: dup.key, fields: { Cancelled: false }, lines: ['Back on the team calendar: not cancelled after all?'], guess: true };
      if (cancelled && !change && ind && !left) left = 'cancelled';
      if (cancelled && !change && !ind && !dup) { problems.push('Marked cancelled on the schedule.'); keep.push(problems[problems.length - 1]); }
      if (!type && !typeText) problems.push('No type: pick one.');
      var ok = !!date && !outside && !newType && !!type, baseOk = ok;  // 2.14.0: a row with a problem can still be imported (it shows in Events with the problem)
      if (change) ok = true;
      var twin = date && !left ? out.filter(function (o) { return !o.left && o.fields.date === date && sameType(o.fields.type, o.independent) && (norm(o.fields.name) === norm(name) || (away && norm(o.fields.away) === norm(away)) || (cross && o.fields.home === cross)); })[0] : null;  // 2.22.0 bug-check: the crosstown game from both schools' rows is one game; a JV game is never the varsity one
      // B-19: the same team that day at another time (both rows give their own time) is a second game, not the same row twice.
      var dbl = !!twin && !cross && startGiven && !!twin.ownStart && twin.fields.start !== start, dblNote = '';
      if (dbl && ind) twin = null;  // filmed on its own: the doubleheader rule below leaves the later game out (decision 352)
      if (twin) { dblNote = dbl ? dblLine(out.indexOf(twin) + 1, twin.fields.start) : ''; problems.push(dblNote || 'Same as row ' + (out.indexOf(twin) + 1) + ' above.'); }
      // 2.13.1 (decision 429): an independent game the same night as a crew event (football) starts unticked; you rarely offer those.
      var clash = '';
      if (ind && !left && date && !change && !(dup && !moved)) {
        var gs = isTime(start) ? timeMin(start) : -1, ge = isTime(end) ? timeMin(end) + (timeMin(end) < gs ? 1440 : 0) : gs + (rule.length || GAME_MINUTES);
        var crew = M.events.filter(function (e) {
          if (e.independent || e.cancelled || e.date !== date || !e.shifts.length) return false;
          if (gs < 0 || !isTime(e.start)) return true;
          var es = timeMin(e.start), ee = isTime(e.end) ? timeMin(e.end) + (timeMin(e.end) < es ? 1440 : 0) : es + 180;
          return gs < ee && es < ge;
        })[0];
        if (crew) clash = 'Same time as ' + crew.name + (isTime(crew.start) ? ' (' + fmtTime(crew.start) + ')' : '');
      }
      if (passedOn && !dup) left = 'passed';
      var fields = { name: name, type: type, date: date, start: start, end: end, home: home, away: away, venue: venue, notes: cell('Notes') }; if (calId) fields.calId = calId;
      if (keep.length) fields.importNote = keep.join(' ');
      out.push({ repeat: !!twin, dbl: !!twin && dbl, dblNote: dblNote, twinAt: twin && dbl ? out.indexOf(twin) : -1, ownStart: startGiven, fields: fields, problems: problems, typeText: typeText, startText: startText,
        duplicate: dup && !change && !moved ? dup.key : '', change: change, left: left, newType: newType, independent: ind, check: check, level: level, homeAway: ha, calId: calId,
        link: calId && dup && dup.calId !== calId && !left && (!guess || (guess === 'kept' && dup.date === date)) ? { event: dup.key, calId: calId } : null, baseOk: baseOk, fallback: fallback, notes: notes, skipSport: skipSport ? cleanText(typeText) : '', clash: clash,
        names: { home: homeText && hm.how !== 'same' ? { text: homeText, value: hm.value, how: hm.how } : null, venue: venueText && vm.how !== 'same' ? { text: venueText, value: vm.value, how: vm.how } : null },
        ok: ok, source: r.join(' · ') });
    });
    // 2.13.1: a guess that another row matched exactly is no guess: that row is the game, and this one is new.
    // A same-night fallback (the only game of that sport) gives way too: another row is that game, so this one is a new game.
    var claimed = {}; out.forEach(function (x) { if (x.left || x.fallback) return; if (x.change && !x.change.guess) claimed[x.change.event] = 1; if (x.duplicate) claimed[x.duplicate] = 1; });
    out.forEach(function (x) {
      var ek = x.change ? x.change.event : x.fallback ? x.duplicate : '';
      if (ek && (x.fallback || (x.change && x.change.guess)) && claimed[ek]) { x.change = null; x.link = null; x.duplicate = ''; x.fallback = false; x.ok = x.baseOk; }
    });
    // B-19: one row per game of yours. Two rows read as the same game (a doubleheader under new calendar ids) are one update and a second game:
    // the row that changes nothing keeps it, else the row with your game's own calendar id (B-27), else the earliest start. The other is left out when filmed on its own (decision 352); a crew row
    // against the same team starts unticked as a second game; against another team it is a new game.
    var holds = {};
    out.forEach(function (x) { if (x.left || x.missing || (x.repeat && !x.dbl)) return; var ek = x.duplicate || (x.change && !x.change.guess ? x.change.event : ''); if (ek) (holds[ek] = holds[ek] || []).push(x); });
    Object.keys(holds).forEach(function (ek) {
      var g = holds[ek];
      // B-27: the later row holds your game (its own calendar id) and the earlier one holds nothing: the earlier one is the second game.
      if (g.length === 1 && g[0].dbl && g[0].twinAt >= 0) {
        var x0 = g[0], tw = out[x0.twinAt];
        if (tw && !tw.left && !tw.change && !tw.duplicate && !tw.independent && tw.ownStart) {
          x0.problems = x0.problems.filter(function (p) { return p !== x0.dblNote; }); x0.dbl = false; x0.repeat = false; x0.dblNote = '';
          tw.dbl = true; tw.repeat = true; tw.dblNote = dblLine(out.indexOf(x0) + 1, x0.fields.start); tw.problems.push(tw.dblNote);
        }
      }
      if (g.length < 2) return;
      var ev = M.events.filter(function (e) { return e.key === ek; })[0], cid = ev && ev.calId;  // B-27: the row with your game's own calendar id comes next
      var keep = g.filter(function (x) { return x.duplicate; })[0] || (cid ? g.filter(function (x) { return x.calId === cid; })[0] : null) || g.slice().sort(function (a, b) { return (a.fields.start || '99').localeCompare(b.fields.start || '99') || out.indexOf(a) - out.indexOf(b); })[0];
      if (keep.dbl) { keep.problems = keep.problems.filter(function (p) { return p !== keep.dblNote; }); keep.dbl = false; keep.repeat = false; keep.dblNote = ''; }
      g.forEach(function (x) {
        if (x === keep || !x.ownStart || !keep.ownStart || x.fields.start === keep.fields.start) return;  // bug-check: the same game at the same time (two names or two ids) stays as it was
        x.change = null; x.link = null; x.duplicate = ''; x.fallback = false; x.ok = x.baseOk;
        if (x.dbl) { x.problems = x.problems.filter(function (p) { return p !== x.dblNote; }); x.dbl = false; x.repeat = false; x.dblNote = ''; }
        if (x.independent) { x.left = 'doubleheader'; return; }
        if (norm(x.fields.name) === norm(keep.fields.name) || (x.fields.away && norm(x.fields.away) === norm(keep.fields.away))) { x.dbl = true; x.repeat = true; x.dblNote = dblLine(out.indexOf(keep) + 1, keep.fields.start); x.problems.push(x.dblNote); }
      });
    });
    var seenLink = {};
    [false, true].forEach(function (fb) { out.forEach(function (x) { if (!x.link || !!x.fallback !== fb) return; if (seenLink[x.link.event]) x.link = null; else seenLink[x.link.event] = 1; }); });  // an exact match gets the id first
    var asked = {}; out.forEach(function (x) { if (x.change) asked[x.change.event] = 1; });
    // 2.13.1 (decision 426): a game the calendar brought before that isn't on it any more, within the dates the calendar shows.
    var ids = {}, range = null, covered = {};
    out.forEach(function (x) { if (!x.calId) return; ids[x.calId] = 1; var d = x.fields.date; if (d) range = range ? [d < range[0] ? d : range[0], d > range[1] ? d : range[1]] : [d, d]; covered[norm(x.fields.type) + '|' + x.fields.home] = 1; });
    // 2.25.1 bug-check: from today to the end of the school year, not just between the feed's first and last game (a dropped first or last game was missed).
    if (range) { range[0] = dayOf(M.now); var yEnd = (M.yearRow || {})['Last Day']; if (isDate(yEnd) && yEnd > range[1]) range[1] = yEnd; }
    if (range) M.events.forEach(function (e) {
      if (!e.calId || ids[e.calId] || e.cancelled || !isDate(e.date) || e.date < range[0] || e.date > range[1] || !covered[norm(e.type) + '|' + e.home]) return;
      if (claimed[e.key] || seenLink[e.key] || asked[e.key] || passed['m:' + e.calId]) return;  // matched again under a new id, already asked about, or you said it stays
      out.push({ missing: true, repeat: false, fields: { name: e.name, type: e.type, date: e.date, start: e.start, end: e.end, home: e.home, away: e.away, venue: e.venue, notes: '', calId: e.calId }, problems: [],
        duplicate: '', change: { event: e.key, fields: { Cancelled: true }, lines: ['Not on the team calendar any more: cancelled?'], guess: true }, left: '', newType: null, independent: e.independent,
        check: '', level: '', homeAway: '', calId: e.calId, link: null, skipSport: '', names: { home: null, venue: null }, ok: true, source: 'Calendar link' });
    });
    // A doubleheader is one game to film: when two independent games of one sport are at one school on the same day, the first stays (decision 352).
    var seen = {};
    out.filter(function (x) { return x.independent && !x.left && !x.repeat && x.fields.date; })
      .sort(function (a, b) { return (a.fields.start || '99').localeCompare(b.fields.start || '99'); })
      .forEach(function (x) { var k = x.fields.date + '|' + norm(x.fields.type) + '|' + norm(x.fields.home); if (seen[k]) { if (!x.change && !x.duplicate) x.left = 'doubleheader'; } else seen[k] = 1; });
    // 2.16.0 (decision 500): each workspace imports its own events; the rest are left for the other one (counted, never marked passed).
    if (defaults.scope) out.forEach(function (x) { if (!inImportScope(x, defaults.scope)) { x.left = 'other'; x.change = null; x.link = null; } });  // its away or JV games aren't counted here either
    return out;
  }
  /** B-19: the line on a crew row that is a second game against the same team that day (it starts unticked). */
  function dblLine(row, start) { return 'Second game that day against the same team (row ' + row + (isTime(start) ? ' is at ' + fmtTime(start) : '') + ').'; }
  /** 2.23.0 (675, 681): why an event can't go on your schedule, or '': a JV or freshman game, or an away game ("@ Garland", "at Garland", "(away)").
   * Only games (a type with an opponent, or a sport filmed on its own): "Freshman Orientation" is not a game. The page refuses to add one and
   * Data check lists any already there. f: { name, away, homeAway, type } and M for the type. */
  function notOurGame(f, M) {
    // 2.23.0 bug-check: one rule for the imports (pasteEvents) and for anything you add or rename, so the check screen never shows a row
    // the app then refuses. f: name, away (the opponent as typed), type, homeAway, level, text (more words, like the import's Type cell).
    f = f || {}; var name = str(f.name), away = str(f.away), all = name + ' ' + away + ' ' + str(f.text), ty = M && M.types ? M.types[str(f.type)] : null;
    if (ty && !ty.independent && !ty.opponent) return '';  // only games: "Freshman Orientation" as Training is fine
    var lvTxt = str(f.level).trim(), lvOther = LEVEL_SUB_EXTRA.test(lvTxt) && !/(^|[^a-z])(v|var|varsity)([^a-z]|$)/i.test(lvTxt);  // 2.27.1 bug-check: a Level of Reserve, Sophomore, 10th (never "Girls V" or "Gold")
    if (levelOf(lvTxt) === 'sub' || lvOther || SUB_NAME_RE.test(all) || TAIL_SUB_RE.test(name.trim()) || TAIL_SUB_RE.test(away.trim())) return 'a JV or freshman game';  // bug-check: a name's "Fr" or "Fresh" ("Fresh Start Academy") is not a level
    var ha = homeAwayOf(str(f.homeAway));
    if (ha === 'away' || ha === 'neutral') return 'an away game';
    if (/^\s*(@\s*|at\s+)\S/i.test(away) || /(\(\s*(a|away)\s*\)|[-–—:]\s*away)\s*$/i.test(away) || /\(\s*away\s*\)|\baway game\b/i.test(all) || AWAY_NAME_RE.test(all) || TAIL_AWAY_RE.test(name.trim()) || TAIL_AWAY_RE.test(away.trim())) return 'an away game';
    // In a name: "High @ Rockwall", "East at Garland". Not a venue ("East vs Garland @ HBJ Stadium", "Senior Night at Wylie Stadium").
    var at = /(?:^|\s)(?:@|at)\s+(\S.*)$/i.exec(name);  // B-19: "High AT Plano" too
    if (at && !/(^|\s)(vs\.?|v\.|versus)(\s|$)/i.test(name) && !atOurPlace(M, at[1])) return 'an away game';
    var opp = norm(away.replace(/^(?:vs\.?\s*|versus\s+)/i, ''));
    if (at && opp && norm(at[1]).indexOf(opp) === 0) return 'an away game';  // "High vs Rockwall at Rockwall": at the other team's place
    return '';
  }
  /** "Wylie Stadium", "the HBJ Center", one of your venues or schools: a place, not another team (notOurGame). */
  function atOurPlace(M, t) {
    t = norm(t); if (!t) return true;
    if (/^\d/.test(t) || /\b(stadium|field|fieldhouse|gym|gymnasium|center|centre|arena|natatorium|complex|park|pavilion|auditorium|theater|theatre|dome|track|pool|court|courts|campus|cafeteria|library|lot|school|hs|noon|midnight)\b/.test(t)) return true;  // a place or a time ("at 7 PM")
    var db = (M && M.db) || {}, names = (db.Venues || []).map(function (v) { return str(v.Venue); }).concat((db.Lists || []).map(function (l) { return str(l.Schools); }), (db.Campuses || []).map(function (c) { return str(c.School) + ' ' + str(c['Campus Name'] || ''); })).filter(function (x) { return x.trim(); });
    if (M && M.db) { try { if (importMatch(M, 'school', t).value) return true; } catch (e) { /* no schools yet */ } }  // verify round: "Garland at Wylie East" is at our place
    return names.some(function (n) { n = norm(n); return n && (t.indexOf(n) === 0 || n.indexOf(t) === 0); });
  }
  var LEVEL_SUB_EXTRA = /(^|[^a-z0-9])(reserves?|soph|sophs|sophomores?|10th( grade)?|frosh)([^a-z0-9]|$)/i;  // 2.27.1: a Level cell's other non-varsity words
  var SUB_NAME_RE = /(^|[^a-z0-9])(jv\d?|jv ?[ab]|j\.\s?v\.?|junior varsity|junior var\.?|jr\.? varsity|freshmen|freshman|frosh|9th grade|b[- ]team|c[- ]team|sub[- ]?varsity|sophomores?|soph)([^a-z0-9]|$)/i;  // 2.25.1: J.V., Jr. Varsity, bare 9th, Reserve
  var AWAY_NAME_RE = /[(\[]\s*(away|road|neutral(?: site)?|n)\s*[)\]]|(^|\s)(at|@)\s+(a\s+)?neutral site\b|\bneutral site\b/i;
  // 2.25.1 verification: a level or place word only at the END of the name or the opponent ("High vs Rowlett - AWAY", "… 9th", "… Reserve"),
  // never inside a name ("Reserve Hills", "9th Ward", "Neutral Ground Academy", "Away Team Night").
  var TAIL_AWAY_RE = /[-–—:]\s*(away|road|neutral)\s*$/i, TAIL_SUB_RE = /(^|[\s(\[-])(reserves?|9th)\s*[)\]]?\s*$/i;  // 2.25.1: "(neutral site)", "- AWAY", "[Away]", "(N)", "(Road)"
  /** Your other school when the other team is one of yours ("Wylie East" when High is home; "Wylie" when East is home). */
  function crossSchoolOf(M, text, home) {
    text = tidyOpponent(text);  // "Wylie East High School Wylie East" (the calendar's full name)
    // Only when the name is just your school ("Wylie East", "Wylie High", "Wylie"): "Plano East" is another school (2.13.1).
    var schools = (M.db.Lists || []).map(function (l) { return str(l.Schools); }).filter(Boolean);
    var same = schools.filter(function (sc) { return norm(sc) === norm(text); })[0]; if (same) return same !== home ? same : '';
    var tw = nameWords(text).filter(function (w) { return NAME_FILLER.indexOf(w) < 0; }); if (!tw.length) return '';
    var by = schools.filter(function (sc) {
      if (sc === home) return false;
      return (M.db.Campuses || []).some(function (c) { if (str(c.School) !== sc) return false; var cw = nameWords(c['Campus Name']).filter(function (w) { return NAME_FILLER.indexOf(w) < 0; }); return cw.length === tw.length && tw.every(function (w) { return cw.indexOf(w) >= 0; }); });
    });
    return by.length === 1 ? by[0] : '';
  }
  /** Settings › Calendar Passed: the calendar ids of games you left unticked on an import, so the weekly check doesn't offer them again (2.13.1). */
  function calendarPassed(S) { var v = str((S || {})['Calendar Passed']), o = {}; if (!v) return o; try { (JSON.parse(v) || []).forEach(function (id) { o[str(id)] = 1; }); } catch (e) { /* not a list */ } return o; }
  /** "Left out 9: 5 away games, 3 JV or freshman games, 1 tournament." '' when nothing was left out. */
  function pasteLeftText(items, scope) {
    var n = {}, total = 0, other = 0; (items || []).forEach(function (x) { if (x.left === 'other') other++; else if (x.left) { n[x.left] = (n[x.left] || 0) + 1; total++; } });
    var t = total ? 'Left out ' + total + ' (home varsity games only): ' + Object.keys(LEFT_WORDS).filter(function (k) { return n[k]; }).map(function (k) { return n[k] + ' ' + LEFT_WORDS[k][n[k] === 1 ? 0 : 1]; }).join(', ') + '.' : '';
    if (other) t += (t ? ' ' : '') + (scope === 'ind' ? plural(other, 'crew event') + ' (football and the rest) ' + (other === 1 ? 'is' : 'are') + ' for Crews: import ' + (other === 1 ? 'it' : 'them') + ' in Events › Grid.' : plural(other, 'game') + ' filmed on their own ' + (other === 1 ? 'is' : 'are') + ' for Independent › Games › Grid › Import games….');  // 2.83.1 (Fix now #16, PT-5): the button that is there
    return t;
  }
  /** 2.16.0: an import row belongs to the Scheduler (crew) or Independent ('ind'). */
  function inImportScope(x, scope) { return !scope || (scope === 'ind' ? !!x.independent : !x.independent); }
  /** What an import would do with one row: left, cancel, change, same, add or problems. */
  function importAction(x) {
    if (x.left) return 'left';
    if (x.change) return x.change.fields.Cancelled ? 'cancel' : 'change';
    return x.duplicate || x.repeat ? 'same' : x.ok ? 'add' : 'problems';
  }
  /** What an import would do, in numbers (the weekly calendar check and its To-do line). */
  function importCounts(items, scope) {
    var c = { add: 0, change: 0, cancel: 0, left: 0, same: 0, problems: 0 };
    (items || []).forEach(function (x) {
      if (scope && !inImportScope(x, scope)) return;  // 2.16.0: this workspace's rows
      c[importAction(x)]++;
    });
    return c;
  }
  function importCountText(c) {
    return [c.add ? plural(c.add, 'new game') : '', c.change ? plural(c.change, 'change') : '', c.cancel ? plural(c.cancel, 'cancellation') : ''].filter(Boolean).join(', ');
  }

  /* ---------- calendar links (2.13.0, decision 395): a team's calendar feed (.ics), read into import rows */
  /** Q-099: the web codes a feed can send inside its text ("Track &amp; Field" → Track & Field), decoded once (so "&amp;amp;" is "&amp;").
   * Named: amp, lt, gt, quot, apos, nbsp, rsquo, lsquo, rdquo, ldquo, ndash, mdash; numbers (&#39;, &#x2019;) except an @, which stays
   * coded so a decoded address never slips past the personal-details scrub. */
  var HTML_NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201D', ldquo: '\u201C', ndash: '\u2013', mdash: '\u2014' };
  function htmlDecode(v) {
    return str(v).replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, function (m, k) {
      if (k.charAt(0) !== '#') return Object.prototype.hasOwnProperty.call(HTML_NAMED, k.toLowerCase()) ? HTML_NAMED[k.toLowerCase()] : m;
      var c = k.charAt(1).toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (!(c > 31 && c < 0x110000) || c === 64 || c === 0xFF20 || (c >= 0xD800 && c <= 0xDFFF) || (c >= 127 && c < 160)) return m;
      return String.fromCodePoint(c);
    });
  }
  function icsText(v) { return htmlDecode(str(v).replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1')).replace(/\s+/g, ' ').trim(); }
  /** The other team's name without the school words and mascot: "Garland HS Garland Lady Owls" → Garland,
   * "Plano East Senior High School Plano East" → Plano East, "Killeen Killeen" → Killeen (2.13.1). */
  function tidyOpponent(t) {
    t = str(t).replace(/\s+/g, ' ').trim(); if (!t) return '';
    var cut = t.replace(/\s+(senior high school|high school|senior high|hs)\b.*$/i, '').trim();
    if (cut) t = cut;
    // R-158 part 2 (R-157 step 1): the first word(s) said twice, with or without more after ("Killeen Killeen" → Killeen;
    // "Lovejoy Lovejoy Leopards" → Lovejoy; "Wylie East Wylie East Raiders" → Wylie East). The longest repeat wins.
    var w = t.split(' ');
    for (var k = Math.floor(w.length / 2); k >= 1; k--) { if (w.slice(0, k).join(' ').toLowerCase() === w.slice(k, 2 * k).join(' ').toLowerCase()) { t = w.slice(0, k).join(' '); break; } }
    t = t.replace(/\s+varsity$/i, '').trim();
    // R-158 part 2 (decision 3074): "South Garland Lady Titans" is South Garland (a girls' team's mascot after the school's name).
    // Never inside a name: "Our Lady of Lourdes" stays whole (bug-check).
    var lady = /^(.*\S)\s+lady\s+(\S+(\s+\S+)?)$/i.exec(t);
    if (lady && !/(^|\s)our$/i.test(lady[1]) && !/^(of|the|and|of the)\b/i.test(lady[2])) t = lady[1].trim();
    if (t === t.toUpperCase() && /[A-Z]{3}/.test(t) && t.length > 4) t = t.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });  // "GARLAND" → Garland
    return t;
  }
  /** The same other team, loosely: one name's real words are all in the other, starting with the same word
   * ("Lakeview" and "Lakeview Centennial"; never "Garland" and "North Garland"). */
  function sameOpponent(a, b) {
    var wa = nameWords(tidyOpponent(a)).filter(function (w) { return NAME_FILLER.indexOf(w) < 0; }), wb = nameWords(tidyOpponent(b)).filter(function (w) { return NAME_FILLER.indexOf(w) < 0; });
    if (!wa.length || !wb.length || wa[0] !== wb[0]) return false;
    var small = wa.length <= wb.length ? wa : wb, big = small === wa ? wb : wa;
    return small.every(function (w) { return big.indexOf(w) >= 0; });
  }
  /** Sports with only one team (no Men's or Women's in the name). */
  var ONE_TEAM_SPORTS = /^(football|volleyball|softball|baseball)$/i;
  /** "Basketball (F)" → Women's Basketball; "Football (M)" → Football (2.13.1, the district's calendar). */
  function sportName(sport, g) {
    sport = str(sport).replace(/\s+/g, ' ').trim();
    if (ONE_TEAM_SPORTS.test(sport)) return sport;
    return (g === 'F' ? "Women's " : g === 'M' ? "Men's " : '') + sport;
  }
  /** A calendar feed's games as import rows (IMPORT_HEADERS and Calendar ID, with a header row first).
   * o: { type, home, tz, from, to } — the link's sport and school, the time zone, and the school year's dates.
   * 2.13.1: the district's calendar ("Wylie High School - Basketball (F) - Varsity - …", "Home - Montgomery Center")
   * says each game's school, sport, level and home or away, so one link holds every team; the link's sport and school
   * are used only for a feed that doesn't say. */
  var WIN_TZ = { 'eastern standard time': 'America/New_York', 'central standard time': 'America/Chicago', 'mountain standard time': 'America/Denver', 'us mountain standard time': 'America/Phoenix', 'pacific standard time': 'America/Los_Angeles', 'alaskan standard time': 'America/Anchorage', 'hawaiian standard time': 'Pacific/Honolulu', 'utc': 'UTC' };
  function icsGames(text, o) {
    o = o || {};
    var lines = String(text || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/), events = [], cur = null, inner = 0;
    var colon = function (ln) { var q = false; for (var i = 0; i < ln.length; i++) { var ch = ln.charAt(i); if (ch === '"') q = !q; else if (ch === ':' && !q) return i; } return -1; };
    lines.forEach(function (ln) {
      var up = ln.trim().toUpperCase();  // 2.19.1 (QA): "begin:vevent" is the same line
      if (up === 'BEGIN:VEVENT') { cur = {}; inner = 0; return; }
      if (up === 'END:VEVENT') { if (cur) events.push(cur); cur = null; return; }
      if (/^BEGIN:/.test(up) && cur) { inner++; return; }
      if (/^END:/.test(up) && cur) { inner = Math.max(0, inner - 1); return; }
      if (!cur || inner) return;
      var i = colon(ln); if (i < 0) return;
      var head = ln.slice(0, i), name = head.split(';')[0].toUpperCase();
      if (name === 'DTSTART' || name === 'DTEND') cur[name] = { v: ln.slice(i + 1).trim(), p: head.toUpperCase() };
      else if (name === 'RECURRENCE-ID') cur.RID = ln.slice(i + 1).trim();  // 2.19.1 (QA): one changed date of a series is its own game
      else if (['SUMMARY', 'LOCATION', 'DESCRIPTION', 'STATUS', 'CATEGORIES', 'UID'].indexOf(name) >= 0) cur[name] = ln.slice(i + 1);
    });
    var wall = function (d) {
      var m = d ? /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(d.v) : null; if (!m) return null;
      var date = m[1] + '-' + m[2] + '-' + m[3]; if (!m[4]) return { date: date, time: '' };
      var dt = date + 'T' + m[4] + ':' + m[5];
      var here = o.tz || 'America/Chicago', zm = !m[7] && /;TZID="?([^;:"]+)"?/.exec(d.p || ''), from = zm ? zm[1].trim() : '';
      from = WIN_TZ[from.toLowerCase()] || from;  // 2.32.0 bug-check: Outlook's Windows names ("Eastern Standard Time")
      if (m[7]) dt = minDT(dtMin(dt) + tzOffsetMin(dtMin(dt) * 60000, here));  // UTC → your time zone
      else if (from && from.toLowerCase() !== here.toLowerCase() && knownZone(from)) {  // 2.25.1 bug-check: a TZID other than yours ("America/New_York" 7:30 PM = 6:30 PM Central)
        var u = wallToUtc(dt, from).getTime(); dt = minDT(Math.floor(u / 60000) + tzOffsetMin(u, here));
      }
      return { date: dt.slice(0, 10), time: dt.slice(11, 16) };
    };
    var rows = [IMPORT_HEADERS.concat(['Calendar ID'])];
    events.forEach(function (e) {
      var s = wall(e.DTSTART); if (!s || !isDate(s.date)) return;
      if (o.from && s.date < o.from) return; if (o.to && s.date > o.to) return;
      var en = wall(e.DTEND), sum = icsText(e.SUMMARY), desc = icsText(e.DESCRIPTION), locAll = icsText(e.LOCATION);
      if (s.time === '00:00' && (!en || !en.time || en.time === '00:00')) { s.time = ''; en = null; }  // midnight to midnight: no time yet
      var notes = [], checks = [], opp = '', ha = '', m, type = htmlDecode(o.type), home = str(o.home), level = '', loc = '', raw = sum + ' ' + desc;
      var lm = /^(home|away|neutral(?:\s+site)?|visitor|visiting)\b\s*(?:[-–—:]\s*(.*))?$/i.exec(locAll);  // 2.27.1: "Neutral Site - Allen"  // 2.23.0 bug-check: "Away – X", "Away: X", "Away"
      if (lm) { ha = /^vis/i.test(lm[1]) ? 'Away' : /^neutral/i.test(lm[1]) ? 'Neutral' : lm[1].charAt(0).toUpperCase() + lm[1].slice(1).toLowerCase(); loc = str(lm[2]).trim(); } else loc = locAll.split(/\s[-–|]\s|,/)[0].trim();
      var parts = desc.split(' - '), dm = parts.length >= 4 ? /^(.+?)\s*\(([MFC])\)$/.exec(parts[1]) : null;
      if (dm) {  // the district's calendar
        home = parts[0].trim(); type = sportName(dm[1], dm[2]); level = parts[2].trim();
        var rest = parts.slice(3).join(' - '), sn = /special note:\s*(.*)$/i.exec(rest);
        if (sn && sn[1].trim()) notes.push(sn[1].trim());
        var core = sum.replace(/\s+-\s+[^-]+\([MFC]\)\s+-\s+[^-]+$/, '');  // "Wylie vs Garland HS Owls"
        var sp = dm[1].trim().toLowerCase();  // bug-check: a feed that repeats the sport without (M) ("… Chiefs - Basketball")
        for (var cut = 0; cut < 2; cut++) { var tail = /\s+-\s+([^-]+)$/.exec(core); if (tail && tail[1].trim().toLowerCase() === sp) core = core.slice(0, tail.index); else break; }
        if (!ha && /\(\s*(a|away)\s*\)\s*$/i.test(core)) ha = 'Away'; else if (!ha && /\(\s*(n|neutral)\s*\)\s*$/i.test(core)) ha = 'Neutral';  // 2.101.2 (B-02): "… Garland (A)" when the Location doesn't say
        if ((m = /(?:^|\s)(?:vs\.?|versus)\s*(.*)$/i.exec(core))) opp = m[1];
        else if ((m = /(?:^|\s)(?:@|at)\s+(.*)$/i.exec(core))) { opp = m[1]; if (!ha) ha = 'Away'; }  // 2.32.0 bug-check: "Wylie at Garland" is away too
      } else {
        // 2.27.1 bug-check: a feed's own away or neutral words win over "vs" ("East vs Rowlett (Away)", a DESCRIPTION "Away game").
        if (!ha) { var homeSaid = /\bhome game\b|\(\s*home\s*\)/i.test(desc);  // verify round: "Away fans sit…" or "Neutral site parking" in a note is no signal
          if (/\(\s*(a|away)\s*\)\s*$/i.test(sum) || (!homeSaid && /\baway game\b|\(\s*away\s*\)|^\s*away\s*$/i.test(desc))) ha = 'Away';
          else if (/\(\s*(n|neutral)\s*\)\s*$/i.test(sum) || (!homeSaid && /\bneutral[- ]site game\b|\(\s*neutral\s*\)|^\s*neutral( site)?\s*$/i.test(desc))) ha = 'Neutral'; }
        if ((m = /(?:^|\s)(?:vs\.?|versus|v\.)\s+(.+)$/i.exec(sum))) { opp = m[1]; if (!ha) ha = 'Home';
          var atm = /^(.+?)\s+(?:@|at)\s+(.+)$/i.exec(opp); if (atm) { opp = atm[1]; if (!loc) loc = atm[2].trim(); checks.push('At ' + atm[2].trim() + ': their place or a neutral site? Untick it if so.'); } }  // "East vs Rowlett @ Allen"
        else if ((m = /(?:^|\s)(?:@|at)\s+(.+)$/i.exec(sum))) { opp = m[1]; if (!ha) ha = 'Away'; }
        if (!ha) { if (/\baway\b/i.test(desc)) ha = 'Away'; else if (/\bhome\b/i.test(desc)) ha = 'Home'; }
        opp = opp.replace(/\s+[-–]\s+(varsity|jv|junior varsity|freshman).*$/i, '');
      }
      opp = opp.replace(CANCEL_TAIL, '').replace(/\s*\((?:[^)]*)\)\s*$/, '').replace(/\s+/g, ' ').trim();  // your call on 431: the calendar's full name
      var lv = levelOf(level || raw) || (LEVEL_SUB_EXTRA.test(level) ? 'sub' : ''); level = lv === 'varsity' ? 'Varsity' :  /* 2.32.0 bug-check: Reserve, 10th */ lv === 'sub' ? (/freshm|9th|\bfr\b/i.test(level || raw) ? 'Freshman' : 'JV') : '';
      // 2.25.1 bug-check: only the title decides a tournament, never the DESCRIPTION's "Special note" (pasteEvents spares a crosstown game).
      var tourText = dm ? core : sum, tournament = TOURNAMENT_RE.test(tourText);
      if (/^CANCELLED$/i.test(str(e.STATUS)) || CANCELLED_RE.test(sum)) checks.push('Cancelled');
      if (tournament) checks.push('Tournament');
      if (!opp && !tournament) checks.push('No opponent found in “' + sum + '”');
      else if (!level && !tournament) checks.push('Level not given: “' + sum + '”');
      if (!s.time) checks.push('No time on the calendar');
      var sameDay = en && en.time && en.date === s.date, len = sameDay && s.time ? timeMin(en.time) - timeMin(s.time) : 0;
      rows.push([s.date, '', type, level, opp, home, ha, loc, s.time ? fmtTime(s.time) : '', len >= 90 ? fmtTime(en.time) : '', '', notes.join('; '), checks.join('; '), str(e.UID).trim() + (e.RID ? '#' + e.RID : '')]);
    });
    return rows;
  }
  /** Independent › Setup › Calendar links (2.13.0): one row per team. */
  function scheduleLinks(db) {
    return (db['Schedule Links'] || []).map(function (r) {
      return { key: str(r['Link Key']), type: str(r['Event Type']), school: str(r.School), page: str(r['Schedule URL']), feed: str(r['Calendar URL']).replace(/^webcal:\/\//i, 'https://'), notes: str(r.Notes), row: r };
    }).filter(function (l) { return l.key; });
  }
  /** How often the app reads the calendar links by itself: 'week' (decision 395), 'day' or 'off'. */
  function calendarEvery(S) { var v = norm((S || {})['Calendar Check Every']); return v === 'day' || v === 'off' ? v : 'week'; }
  /** Settings › Calendar Check: "<when>|<new>|<changes>|<cancellations>|<links read>|<links failed>" from the last check by itself. */
  /** Settings › Calendar Check: at|add|change|cancel|read|failed|stale, and since 2.16.0 |iadd|ichange|icancel: the crew events' counts
   * first, then the independent games' (ind; null on a check before 2.16.0, whose counts were for both). Since 2.273.1
   * |since|seen|isince|iseen: the check that first found something not seen before, and what it found (calendarSeen). A check with
   * nothing new keeps its since, so what was ticked off or left alone doesn't come back. An older check's since is its own time. */
  function calendarCheckState(S) {
    var p = str((S || {})['Calendar Check']).split('|');
    if (!isDT(p[0])) return null;
    var at = p[0].slice(0, 16), since = function (i) { return isDT(p[i]) ? p[i].slice(0, 16) : at; }, seen = function (i) { return p.length > i ? p[i].split('.').filter(Boolean) : null; };
    return { at: at, since: since(10), seen: seen(11), add: +p[1] || 0, change: +p[2] || 0, cancel: +p[3] || 0, read: +p[4] || 0, failed: +p[5] || 0, stale: +p[6] || 0,
      ind: p.length > 7 ? { add: +p[7] || 0, change: +p[8] || 0, cancel: +p[9] || 0, since: since(12), seen: seen(13) } : null };
  }
  /** What a check found for one workspace, a short code per new game, change or cancellation (never its words: Settings goes to the page). */
  function calendarSeen(items, scope) {
    var out = [];
    (items || []).forEach(function (x) {
      var act = importAction(x), f = x.fields || {}; if (!inImportScope(x, scope) || ['add', 'change', 'cancel'].indexOf(act) < 0) return;
      var k = hashText(JSON.stringify(act === 'add' ? [f.type, f.date, f.start, f.home, f.away, f.name] : [x.change.event, x.change.fields])).slice(-8);
      if (out.indexOf(k) < 0) out.push(k);
    });
    return out;
  }
  /** The Calendar Check setting after a check. S: the settings before it; results: { read, failed, stale } links. */
  function calendarCheckValue(S, now, items, results) {
    var prev = calendarCheckState(S), at = str(now).slice(0, 16), counts = [], seen = [];
    ['crew', 'ind'].forEach(function (scope) {
      var c = importCounts(items, scope), was = prev && (scope === 'ind' ? prev.ind : prev), old = was && was.seen, L = calendarSeen(items, scope);
      var same = old && L.every(function (k) { return old.indexOf(k) >= 0; });
      // a link that failed says nothing about its games: they stay seen
      if (old && results.failed) L = old.concat(L.filter(function (k) { return old.indexOf(k) < 0; }));
      counts.push([c.add, c.change, c.cancel].join('|')); seen.push((same ? was.since : at) + '|' + L.slice(0, 2000).join('.'));
    });
    return [at, counts[0], results.read, results.failed, results.stale, counts[1], seen[0], seen[1]].join('|');
  }
  function calendarCheckDue(S, now) {
    var every = calendarEvery(S), st = calendarCheckState(S); if (every === 'off') return false;
    if (timeMin(str(now).slice(11, 16)) < 5 * 60) return false;  // early in the morning, after 5 AM
    if (!st) return true;
    if (st.failed && !st.read) return dtMin(str(now).slice(0, 16)) - dtMin(st.at) >= 60;  // no calendar answered (the site was down): try again at the next hourly run
    var days = (dtMin(str(now).slice(0, 10) + 'T00:00') - dtMin(st.at.slice(0, 10) + 'T00:00')) / 1440;
    return days >= (every === 'day' || st.failed ? 1 : 7);  // the same morning a week later; a link that failed tries again tomorrow
  }
  /** Rows from a schedule file or calendar, with personal details taken out before they reach the page:
   * columns headed like a phone, email, ID or contact are dropped, and any other cell holding an email address or a
   * phone number is blanked. A schedule needs neither. Returns { rows, dropped: number of cells taken out }. */
  var SCRUB_HEAD = /\b(phone|phones|cell|cell ?phone|mobile|e-?mail|emails?|district\s*id|student\s*(id|ids|email|emails|name|names|number|#)|contact|contacts|parent|parents|guardian|guardians)\b|^(id|student|students)$|\bid\s*(#|number|no)\b|\b(telephone|tel|text|texts|sms|sid|stu ?id|dob|d\.o\.b\.?|birth ?date|birthday|date of birth|born|home address|emergency|mom|dad|mother|father|roster|athletes?|players?)\b|\bstudent\s*(#|no\b|num\b)|\bid\s*#|^\s*id\s*(#|no\.?|number)?\s*$/i;  // 2.19.1 (QA): Telephone, Tel, Text, SID, DOB, home address, emergency contact, roster columns (a venue's Address stays)
  var SCRUB_EMAIL = /[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[a-z]+/i, SCRUB_PHONE = /(^|[^0-9])(\+?1\s*[.\/_-]?\s*)?(\(\d{3}\)\s*|\d{3}\s*[.\/_-]?\s*)\d{3}\s*[.\/_-]?\s*\d{2}\s?\d{2}(?![0-9])|(^|[^0-9])\d{3}[.-]\d{4}(?![0-9])|\b(district|student)\s*id\b[^0-9]{0,6}\d{4,}/i;  // 2.19.1 (QA): "x5", "call972…", "01 00", 7-digit numbers, "District ID 123456"
  /** 2.17.2 bug-check: full-width digits and other dashes read as plain ones before the phone check. */
  function scrubPlain(c) { return str(c).replace(/[\uFF10-\uFF19]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 0xFF10 + 48); }).replace(/[\u2010-\u2015\u2212\uFF0D]/g, '-').replace(/\uFF20/g, '@').replace(/\s*[\[(]\s*at\s*[\])]\s*/gi, '@').replace(/\s*[\[(]\s*dot\s*[\])]\s*/gi, '.'); }  // 2.19.1 (QA): ＠, "name (at) school (dot) org"  // not inside a calendar id like a674-3700430fd4c5
  function scrubImportRows(rows) {
    rows = (rows || []).map(function (r) { return (r || []).map(str); });
    var dropped = 0, head = rows[0] || [], drop = {};
    var hasHead = head.length && !head.some(function (c) { return parseDateText(c, 0); });  // a file with no header row: every row is a game
    // 2.32.0 bug-check: Student_ID, Stu-ID, Local ID, Skyward ID, Employee ID, Badge #, Student Identification go too (a calendar's own ids stay).
    var idHead = function (h) { var t = str(h).replace(/[_\-.]+/g, ' ').trim(); return SCRUB_HEAD.test(t) || /identif|studentid|stuid/i.test(t.replace(/\s+/g, '')) || (/\b(id|ids|identification|ssn|pin|password|badge|medical|employee)\b/i.test(t) && !/^(calendar|source|event|game|match) id$/i.test(t)); };
    if (hasHead) head.forEach(function (h, i) { if (h && (SCRUB_HEAD.test(h) || idHead(h))) drop[i] = true; });
    var ids = {}; if (hasHead) head.forEach(function (h, i) { if (/^(calendar id|uid|source id|event id)$/i.test(str(h).trim()) && !drop[i]) ids[i] = true; });  // 2.13.1: a calendar's own ids aren't phone numbers (2.25.1: every header guessPasteColumns reads as Calendar ID)
    var out = rows.map(function (r, ri) {
      var keep = [];
      r.forEach(function (c, i) {
        if (drop[i]) { if (ri && c) dropped++; return; }
        if ((ri || !hasHead) && !ids[i] && (SCRUB_EMAIL.test(scrubPlain(c)) || SCRUB_PHONE.test(scrubPlain(c)))) { dropped++; keep.push(''); return; }
        keep.push(c);
      });
      return keep;
    });
    return { rows: out, dropped: dropped };
  }

  /* ---------- 2.78.0 (R-98, your Keep on 2015–2026): the one import window's rules: the record every import leaves in the Imports tab,
   * the file list's order and tags, the go button's words and the line that says where an import lands. */
  /** Imports › Kind → the name you see ("Used for Contacts"). File = a schedule file (Import events…), kept from 2.13.0. */
  var IMPORT_KIND_NAMES = { File: 'Events', Calendar: 'Calendar links', Skyward: 'Skyward hours', Contacts: 'Contacts', Sponsors: 'Sponsors', Inventory: 'Items', Students: 'Students', Settings: 'Settings', Data: 'Data', Media: 'Media and scripts' };
  /** Source ID = a prefix per kind and the file's Drive ID (a schedule file keeps the bare ID, as since 2.13.0): one row per kind and file, the latest import. */
  var IMPORT_ID_PREFIX = { Contacts: 'CON-', Sponsors: 'SPO-', Inventory: 'INV-', Students: 'STU-', Settings: 'SET-', Data: 'DAT-', Media: 'MED-' };
  /* 2.89.0 (R-118 slice 6, decisions 2194, 2298, 2306): every import saves at once, so one sentence under every check screen
   * (save and now kept as names, the same words). */
  var IMPORT_LAND_TEXT = 'Saves to the Sheet when you press the button below; Undo in the message after it takes it back.';
  var IMPORT_LAND = { save: IMPORT_LAND_TEXT, now: IMPORT_LAND_TEXT };
  /** 2.89.0 (2299, 2300): the line under a check screen, with how many of your other unsaved edits go to the Sheet with it
   * (first: true for Import data and Hours, which save them before they import). */
  function importLandText(pending, first) {
    var n = Math.max(0, Math.round(num(pending) || 0));
    return IMPORT_LAND_TEXT + (n ? ' Your ' + (n === 1 ? 'other unsaved edit is' : n + ' other unsaved edits are') + ' saved ' + (first ? 'first.' : 'with it.') : '');
  }
  function importRecordId(kind, fileId) { return kind === 'File' ? str(fileId) : (IMPORT_ID_PREFIX[kind] || (str(kind).slice(0, 3).toUpperCase() + '-')) + str(fileId); }
  /** The Drive file an Imports row is about ('' for a calendar check, a Skyward report or Rank One). */
  function importFileOf(row) {
    var id = str(row && row['Source ID']), kind = str(row && row.Kind), p = IMPORT_ID_PREFIX[kind];
    if (kind === 'File') return id;
    if (kind === 'Media' || /^(rankone|link|sample)$/.test(id.slice((IMPORT_ID_PREFIX[kind] || '').length))) return '';  // a media import's record is by the minute; Rank One, a sample and an unknown link name no file
    if (p && id.indexOf(p) === 0) id = id.slice(p.length); else return '';
    return /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : '';
  }
  /** The latest rows of one kind, newest first (the picker's Earlier imports). */
  function importRecords(rows, kind, n) {
    return (rows || []).filter(function (r) { return str(r.Kind) === kind; }).sort(function (a, b) { return str(b['Imported At']).localeCompare(str(a['Imported At'])); }).slice(0, n || 5);
  }
  /** The picker's files: this import's files first (most recently used first), then the rest as they came (newest first). Each gets
   * mine ({ at } when used for this import) and others (the names of the other imports that used it). */
  function importFileOrder(files, rows, kind) {
    var uses = {};
    (rows || []).forEach(function (r) { var id = importFileOf(r); if (!id) return; (uses[id] = uses[id] || []).push(r); });
    var out = (files || []).map(function (f, i) {
      var u = (uses[str(f.id)] || []).slice().sort(function (a, b) { return str(b['Imported At']).localeCompare(str(a['Imported At'])); });
      var me = u.filter(function (r) { return str(r.Kind) === kind; })[0];
      var others = u.filter(function (r) { return str(r.Kind) !== kind; }).map(function (r) { return IMPORT_KIND_NAMES[str(r.Kind)] || str(r.Kind); }).filter(function (v, j, a) { return a.indexOf(v) === j; });
      return Object.assign({}, f, { mine: me ? { at: str(me['Imported At']).slice(0, 16), added: num(me.Added) || 0, updated: num(me.Updated) || 0 } : null, others: others, _i: i });
    });
    out.sort(function (a, b) { if (!!a.mine !== !!b.mine) return a.mine ? -1 : 1; if (a.mine && b.mine && a.mine.at !== b.mine.at) return b.mine.at.localeCompare(a.mine.at); return a._i - b._i; });
    return out.map(function (f) { delete f._i; return f; });
  }
  /** An Imports row for o = { kind, id (the file's Drive ID, or a word), name, year, at, added, updated, left, notes }. */
  function importRecordRow(o) {
    o = o || {};
    return { 'Source ID': importRecordId(o.kind, o.id), Kind: str(o.kind), Name: noLeadSym(str(o.name)).slice(0, 120), 'School Year': str(o.year), 'Imported At': str(o.at).slice(0, 16),
      Added: Math.max(0, Math.round(num(o.added) || 0)), Updated: Math.max(0, Math.round(num(o.updated) || 0)), 'Left Out': Math.max(0, Math.round(num(o.left) || 0)), Notes: noLeadSym(str(o.notes)).slice(0, 200) };
  }
  /** bug-check (2034): Undo import (Import data) takes its record out too, like Undo does for the imports that wait for Save:
   * the Kind's rows with that file's name and that minute. Returns how many went. */
  function importRecordIs(r, kind, name, at) { return str(r.Kind) === kind && str(r.Name) === noLeadSym(str(name)).slice(0, 120) && str(r['Imported At']).slice(0, 16) === str(at).slice(0, 16); }
  function importRecordDrop(db, kind, name, at) {
    var before = (db.Imports || []).length;
    db.Imports = (db.Imports || []).filter(function (r) { return !importRecordIs(r, kind, name, at); });
    return before - db.Imports.length;
  }
  /** R-141: the Imports record of one import (Undo import of Import data finds its file by it), or null. */
  function importRecordFind(db, kind, name, at) { return (db.Imports || []).filter(function (r) { return importRecordIs(r, kind, name, at); })[0] || null; }
  /** R-141 (his Nov 11 note): the imports whose file moves to PiRaiders Imports › Done once the import is saved. Import settings… (a
   * settings file in PiRaiders Backups), Import media and scripts… (the AV workbook he keeps in PiRaiders Imports stays), calendar links
   * and Skyward reports never move anything. */
  var IMPORT_DONE_KINDS = { File: 1, Contacts: 1, Sponsors: 1, Inventory: 1, Students: 1, Data: 1 };
  var IMPORT_DONE_FOLDER = 'Done', IMPORT_DONE_WHERE = 'PiRaiders Imports › Done';
  /** The Drive file to move after an import of this kind, or '' (a pasted link's file is checked on the server: only a file directly in
   * PiRaiders Imports ever moves). */
  function importDoneFile(kind, fileId) {
    var id = str(fileId);
    return IMPORT_DONE_KINDS[str(kind)] && /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : '';
  }
  /** The sentence after an import's message: where its file went. r = the server's answer ({ moved, error }), or null when nothing moved. */
  function importDoneText(r) {
    if (!r) return '';
    return r.moved ? 'The file moved to ' + IMPORT_DONE_WHERE + '.' : r.error ? 'The file stayed in PiRaiders Imports (Drive said: ' + str(r.error).slice(0, 120) + ').' : '';
  }
  /** The go button, the same words on every check screen: "Add 12 · Update 3", "Add 12", "Update 3"; none = the words when nothing is ticked. */
  function importGoLabel(add, upd, none) {
    add = Math.max(0, num(add) || 0); upd = Math.max(0, num(upd) || 0);
    return add && upd ? 'Add ' + add + ' · Update ' + upd : add ? 'Add ' + add : upd ? 'Update ' + upd : (none || 'Nothing ticked');
  }
  /* 2.89.0 (R-118 slice 6, decision 2301): only the files that fit. A file another import used (and this one never did), or one named for
   * another import and not for this one, folds under Other files; files that fit and files nobody has used stay in the list. */
  var IMPORT_FIT_WORDS = {
    File: /schedul|calendar|game|football|basketball|volleyball|soccer|baseball|softball|track|meet|season|varsity|tournament|events?\b|playoff/i,
    Students: /roster|student|enrol|class list|crew list/i,
    Contacts: /contact|coach|rank ?one|director|principal|staff/i,
    Sponsors: /sponsor|advert/i,
    Inventory: /gear|inventor|equipment|item|kit|serial|receipt/i,
    Data: /export|data|backup/i
  };
  function importFitsName(kind, name) { var re = IMPORT_FIT_WORDS[kind]; return !!(re && re.test(str(name))); }
  /** files = the picker's list after importFileOrder (each with mine and others). Returns { fit, other }, each in the order given. */
  function importFileFit(files, kind) {
    var fit = [], other = [];
    if (!IMPORT_FIT_WORDS[kind]) return { fit: (files || []).slice(), other: [] };  // a kind with its own folder (Import settings: PiRaiders Backups)
    (files || []).forEach(function (f) {
      if (f.mine) { fit.push(f); return; }
      var name = str(f.name), mineName = importFitsName(kind, name);
      var otherName = Object.keys(IMPORT_FIT_WORDS).some(function (k) { return k !== kind && importFitsName(k, name); });
      ((f.others && f.others.length && !mineName) || (otherName && !mineName) ? other : fit).push(f);
    });
    return { fit: fit, other: other };
  }
  /** 2.89.0 (decision 2302): the counts line on top of every check screen: "40 to add · 2 to update · 3 left out · 1 problem". */
  function importCountsText(o) {
    o = o || {};
    var n = function (k) { return Math.max(0, Math.round(num(o[k]) || 0)); };
    var parts = [n('add') + ' to add', n('update') ? n('update') + ' to update' : '', n('left') ? n('left') + ' left out' : '', n('problems') ? n('problems') + (n('problems') === 1 ? ' problem' : ' problems') : '', n('unsure') ? n('unsure') + ' to pick' : ''].filter(Boolean);
    if (!n('add') && n('update')) parts.shift();
    return parts.join(' · ');
  }

  /* ---------- 2.14.0: independent filming, part 2 (R-20): picking games, who can sign up, the sign-up sheet, sign-ups */
  /** The name on the sign-up sheet: first and last name ("Ava Rivera"). */
  function signupName(st) {
    if (!st) return '';
    return fullName_(st, signupFirst(st));
  }
  /** 2.111.1 (backlog B-23, decision 2500): the first name you schedule by: the Scheduling Name without a last initial ("Xander R." → Xander),
   * or the legal first name when there is no Scheduling Name of its own. */
  function signupFirst(st) {
    var sn = st && str(st.name) !== str(st.key) ? str(st.name) : '', l = str(st && st.last);
    if (sn && l) { var m = /^(.*\S)\s+([A-Za-zÀ-ɏ])\.?$/.exec(sn); if (m && fold(m[2]) === fold(l.charAt(0))) sn = m[1]; }
    return sn || str(st && st.firstName) || str(st && st.name);
  }
  /** 2.111.1 (backlog B-23, decision 2508): who the sign-up sheet is shared with: each cleared student's school email (on the domain in
   * Settings › Hiring › Student email domain) only. → { emails: [lower-case addresses], off: [names of cleared students whose email isn't one] }.
   * The names reach the page; the addresses never do. */
  function signupShareList(cleared, domain) {
    var d = '@' + str(domain).toLowerCase().replace(/^@+/, ''), emails = [], off = [];
    (cleared || []).forEach(function (st) {
      var e = str(st && st.email).toLowerCase().trim();
      if (e && d.length > 1 && e.length > d.length && e.slice(-d.length) === d && /^[^\s@]+@[^\s@]+$/.test(e)) { if (emails.indexOf(e) < 0) emails.push(e); }
      else off.push(signupName(st) || str(st && st.name));
    });
    return { emails: emails, off: off };
  }
  /** 2.111.1 (bug-check): the sign-up sheet's name for st among M's students: the name you schedule by, or the legal name when another
   * student would have the same one ("Xander R." Alexander Rivera beside a Xander Rivera), so the dropdown never lists one name twice. */
  function signupNameOf(M, st) {
    var n = signupName(st), f = fold(n);
    var clash = ((M && M.students) || []).some(function (o) { return o !== st && o.key !== st.key && fold(signupName(o)) === f; });
    return clash ? legalName(st) : n;
  }
  /** The legal name ("Alexander Rivera"): an agreement copy's file name, and the sign-up sheet's names before 2.111.1 still match. */
  function legalName(st) { return st ? fullName_(st, str(st.firstName) || str(st.name)) : ''; }
  function fullName_(st, f) {
    var l = str(st.last);
    var fw = ' ' + nameWords(f).join(' ') + ' ', lw = nameWords(l).join(' ');  // 2.19.1 (QA): "Ava Torres" + "Torres", "Sean O'Brien" + "O'Brien" aren't doubled
    return (l && fw.indexOf(' ' + lw + ' ') < 0 ? f + ' ' + l : f).replace(/\s+/g, ' ').trim();  // "Bradley" + "Lee" is Bradley Lee
  }
  /* 2.22.0 (R-28 part 2, decisions 638, 639): who can film on their own. Independent › Setup › Students. */
  var IND_CLEAR_DATES = [['agreement', 'Agreement signed'], ['clockTested', 'Clock-in tested'], ['trained', 'Training done', 'Training cleared']];  // 2.37.0: [id, label, the label before 2.37.0 (a saved setting still reads)]
  /** 2.37.0 (R-47): the Sheet columns behind each requirement: [its date, its tick ('' = follow the date, Yes, No)]. */
  var IND_CLEAR_COLS = { agreement: ['Agreement Signed', 'Agreement Done'], clockTested: ['Clock-in Tested', 'Clock-in Done'], trained: ['Training Cleared', 'Training Done'] };
  var IND_GRADE_KEY = 'Independent Lowest Grade', IND_DATES_KEY = 'Independent Clearing Dates';
  /** { grade: 9–12 (11), dates: ['agreement', …] (all three; 'none' = no dates needed) }. */
  function indClearing(S) {
    var g = num(S && S[IND_GRADE_KEY]), v = str(S && S[IND_DATES_KEY]);
    var all = IND_CLEAR_DATES.map(function (d) { return d[0]; }), hit = IND_CLEAR_DATES.filter(function (d) { return d.slice(1).some(function (l) { return norm(v).indexOf(norm(l)) >= 0; }); }).map(function (d) { return d[0]; });
    var dates = !v ? all : /^none$/i.test(v) ? [] : hit.length ? hit : all;  // text that names no date (a typo) = all three, never "none needed"
    return { grade: g === null ? 11 : Math.max(9, Math.min(12, Math.round(g))), dates: dates };
  }
  function gradeWords(g) { return g >= 12 ? 'a senior' : g === 11 ? 'a junior or senior' : g === 10 ? 'in grade 10 or up' : 'in grade 9 or up'; }
  function indMarkWord(v) { var t = norm(v); return t === 'yes' || t === 'true' ? 'Yes' : t === 'no' || t === 'false' ? 'No' : ''; }
  /** 2.37.0 (R-47, decisions 1060, 1061): the first marked independent filming training this student was marked Present or Late on (this school year), or null. */
  function indTrainingOf(M, key) {
    var hit = null;
    (M.events || []).forEach(function (e) {
      if (!e.indTraining || e.cancelled || e.independent || (hit && hit.date <= e.date)) return;
      var came = (e.shifts || []).some(function (sh) { if (sh.cancelled) return false; var r = (M.attendance || {})[sh.key + '|' + key]; var t = r ? str(r.Status) : ''; return t === 'Present' || t === 'Late'; });
      if (came) hit = { event: e.key, date: e.date, name: e.name };
    });
    return hit;
  }
  /** The marked independent filming trainings this school year (Independent › Setup › Who can film). */
  function indTrainings(M) { return (M.events || []).filter(function (e) { return e.indTraining && !e.independent; }).sort(function (a, b) { return a.date.localeCompare(b.date); }); }
  /**
   * 2.37.0 (R-47, decisions 1051–1062): is one requirement done? { done, auto, how, mark, date, training }
   * how: 'yes' / 'no' (you ticked or unticked it), 'date' (its date is filled), 'copy' (an agreement copy: a file or Paper copy on file),
   * 'training' (marked Present or Late on a marked training), '' (not done).
   */
  function indDone(M, st, id) {
    var mark = (st && st.marks && st.marks[id]) || '', date = st && isDate(st[id]) ? st[id] : '', tr = null, how = '';
    if (date) how = 'date';
    else if (id === 'agreement' && st && (st.agreeFile || st.agreePaper)) how = 'copy';
    else if (id === 'trained' && st) { tr = indTrainingOf(M, st.key); if (tr) how = 'training'; }
    var auto = !!how;
    return { done: mark === 'Yes' || (mark !== 'No' && auto), auto: auto, how: mark === 'Yes' && !auto ? 'yes' : mark === 'No' ? 'no' : how, mark: mark, date: date, training: tr };
  }
  /** The value a tick writes (decision 1052): only what differs from following the date ('' when it agrees). */
  function indMarkFor(M, st, id, want) { var d = indDone(M, st, id); return want ? (d.auto ? '' : 'Yes') : (d.auto ? 'No' : ''); }
  /** Cleared to film on their own (decisions 363, 1065): Active, the lowest grade or up, and every requirement that counts done. { ok, missing: [] } */
  function clearedToFilm(M, st) {
    var missing = [], c = indClearing(M.settings);
    if (!st || !st.active) missing.push('not Active');
    else if (!(st.grade >= c.grade)) missing.push('not ' + gradeWords(c.grade));
    IND_CLEAR_DATES.forEach(function (d) { if (st && c.dates.indexOf(d[0]) >= 0 && !indDone(M, st, d[0]).done) missing.push(d[1]); });
    return { ok: !missing.length, missing: missing };
  }
  /** 2.37.0 (decision 1055): the name of an agreement copy the app saves: "Agreement - Ava Rivera.pdf". */
  function agreementFileName(st, ext) {
    var n = (legalName(st) || str(st && st.name) || 'student').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '') || 'student';  // bug-check: "Abu G." isn't "Abu G..pdf"
    var e = str(ext).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    return 'Agreement - ' + n + (e ? '.' + e : '');
  }
  var AGREE_MIMES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp', 'image/gif': 'gif' };
  var AGREE_MAX = 10 * 1024 * 1024, AGREE_FOLDER = 'Independent agreements';