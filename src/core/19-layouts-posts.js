/* PiRaiders Core, part 19: your layout of Home and the Overviews (R-29), the post as cards (R-32), colour by coverage (R-51). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ------------------------------------------------------------------ 2.24.0 (R-29, decisions 693–709): your layout of Home and the Overviews
   * One Settings row per screen (LAYOUTS[s].key) holding JSON { order, hidden, cards, parts }; a blank or missing row is the
   * usual layout. Ids never change once shipped (a renamed section keeps its id), so a saved layout keeps working.
   *  - lock: never hides (it tells you about problems, decision 700); own: hides only with its own button (the checklist).
   *  - cards: the cards inside, in your order (they never hide, 701). parts: the panels of a side-by-side row (699);
   *    each part hides on its own; fixedFirst = the first part stays first (Hiring's To-do), fixed = parts keep their order. */
  /* 2.85.0 (R-118 slice 2, decision 2243): Home's first tab is Today (New school year, Needs you, Next up and Fairness, Calendar: the To-do
   * is Needs you now); Hiring › Overview's layout is Hiring › Season's (no cards, no calendar). Crews' and Independent's Overviews are gone,
   * and with them their layouts (their Settings rows stay in the Sheet, unread). */
  var LAYOUTS = {
    home: { key: 'Layout: Home', name: 'Today', tab: 'home', sections: [
      { id: 'newyear', name: 'New school year', own: true, note: 'shows after a new school year starts; hide it with its own button' },
      { id: 'needs', name: 'Needs you', lock: true },
      { id: 'nextfair', name: 'Next up and Fairness', fixed: true, parts: [['next', 'Next up'], ['fair', 'Fairness']], note: 'shows once this school year has shifts' },
      { id: 'calendar', name: 'Calendar' }] },
    hire: { key: 'Layout: Hiring Overview', name: 'Hiring › Season', tab: 'h-season', sections: [
      { id: 'season', name: 'Season line' },
      { id: 'todoside', name: 'Hiring steps and side panels', fixedFirst: true, parts: [['todo', 'Hiring steps'], ['target', 'Hire target'], ['funnel', 'Where applicants are'], ['forms', 'Forms'], ['flyer', 'Flyer to staff']] },
      { id: 'predict', name: 'Did the score predict the hire?', note: 'shows once a past hire has interview scores and a season (2.29.0, R-15)' }] }
  };
  var LAYOUT_SCREENS = ['home', 'hire'];
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function layoutDef(screen) { return own(LAYOUTS, screen) ? LAYOUTS[screen] : null; }
  function layoutSection(screen, id) { var d = layoutDef(screen); return d ? d.sections.filter(function (s) { return s.id === id; })[0] || null : null; }
  /** saved (your order, maybe old or hand-edited) merged with usual: unknown ids and repeats dropped; an id missing from saved
   * goes right after the nearest one before it in the usual order (first when none), so a section added later lands in its usual place. */
  function layoutMerge(saved, usual) {
    var out = [], seen = {};
    (Array.isArray(saved) ? saved : []).forEach(function (id) { id = str(id); if (usual.indexOf(id) >= 0 && !seen[id]) { seen[id] = true; out.push(id); } });
    usual.forEach(function (id, i) {
      if (seen[id]) return;
      var at = 0; for (var j = i - 1; j >= 0; j--) { var p = out.indexOf(usual[j]); if (p >= 0) { at = p + 1; break; } }
      out.splice(at, 0, id); seen[id] = true;
    });
    return out;
  }
  function layoutParse(raw) {
    raw = str(raw); if (!raw) return {};
    try { var j = JSON.parse(raw); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; }
  }
  /** Can this section (or "section.part") be hidden? */
  function layoutCanHide(screen, key) {
    var bits = str(key).split('.'), s = layoutSection(screen, bits[0]); if (!s || bits.length > 2) return false;
    if (bits.length === 2) return !!(s.parts && s.parts.some(function (p) { return p[0] === bits[1]; }));
    return !s.lock && !s.own && !s.parts;  // a side-by-side row hides by its halves
  }
  /** Your layout of one screen (S = Settings map): { screen, key, order, hidden {id|id.part: true}, cards {section: [ids]},
   * parts {section: [ids]}, isNew {id: true} (sections your saved order doesn't know yet, decision 707), saved (a row exists) }. */
  function layoutRead(S, screen) {
    var def = layoutDef(screen); if (!def) return null;
    var raw = str((S || {})[def.key]), j = layoutParse(raw), ids = def.sections.map(function (s) { return s.id; });
    var savedOrder = Array.isArray(j.order) ? j.order.map(str) : [];
    var L = { screen: screen, key: def.key, order: layoutMerge(savedOrder, ids), hidden: {}, cards: {}, parts: {}, isNew: {}, saved: !!raw };
    (Array.isArray(j.hidden) ? j.hidden : []).forEach(function (h) { h = str(h); if (layoutCanHide(screen, h)) L.hidden[h] = true; });
    def.sections.forEach(function (s) {
      if (s.cards) L.cards[s.id] = layoutMerge(j.cards && typeof j.cards === 'object' ? j.cards[s.id] : [], s.cards.map(function (c) { return c[0]; }));
      if (s.parts) {
        var pids = s.parts.map(function (p) { return p[0]; }), po = s.fixed ? pids.slice() : layoutMerge(j.parts && typeof j.parts === 'object' ? j.parts[s.id] : [], pids);
        if (s.fixedFirst) po = [pids[0]].concat(po.filter(function (p) { return p !== pids[0]; }));
        L.parts[s.id] = po;
      }
    });
    var known = savedOrder.filter(function (id) { return ids.indexOf(id) >= 0; });
    if (known.length) ids.forEach(function (id) { if (known.indexOf(id) < 0) L.isNew[id] = true; });
    return L;
  }
  /** The Settings value for a layout: '' when it is the usual layout (Reset to default leaves no row behind). */
  function layoutValue(L) {
    var u = layoutRead({}, L.screen), o = {}, same = function (a, b) { return (a || []).join('\u0001') === (b || []).join('\u0001'); };
    if (!same(L.order, u.order)) o.order = L.order.slice();
    var hid = Object.keys(L.hidden || {}).filter(function (k) { return L.hidden[k] && layoutCanHide(L.screen, k); }).sort();
    if (hid.length) o.hidden = hid;
    ['cards', 'parts'].forEach(function (f) {
      var c = {}; Object.keys(L[f] || {}).forEach(function (k) { if (u[f][k] && !same(L[f][k], u[f][k])) c[k] = L[f][k].slice(); });
      if (Object.keys(c).length) o[f] = c;
    });
    return Object.keys(o).length ? JSON.stringify(o) : '';
  }
  function layoutCopy(L) { return { screen: L.screen, key: L.key, order: L.order.slice(), hidden: Object.assign({}, L.hidden), cards: JSON.parse(JSON.stringify(L.cards)), parts: JSON.parse(JSON.stringify(L.parts)), isNew: Object.assign({}, L.isNew), saved: L.saved }; }
  /** Move id to place `to` (its index once moved) in list; returns a new list. Unknown id: the list as it was. */
  function listPlace(list, id, to) {
    var i = list.indexOf(id); if (i < 0) return list.slice();
    var rest = list.filter(function (x) { return x !== id; }); to = Math.max(0, Math.min(rest.length, Math.round(Number(to) || 0)));
    rest.splice(to, 0, id); return rest;
  }
  /** Layout changes, each returning a new layout. what: 'section' (in order), 'card' (sec's cards) or 'part' (sec's parts).
   * dir moves one step (−1/+1); to puts it at an index. A fixed part list or Hiring's To-do (fixedFirst) doesn't move. */
  function layoutMove(L, what, sec, id, how) {
    var N = layoutCopy(L), list = what === 'section' ? N.order : what === 'card' ? (own(N.cards, sec) ? N.cards[sec] : null) : what === 'part' ? (own(N.parts, sec) ? N.parts[sec] : null) : null;
    if (!Array.isArray(list) || list.indexOf(id) < 0) return N;
    var s = what === 'part' ? layoutSection(L.screen, sec) : null;
    if (s && (s.fixed || (s.fixedFirst && id === s.parts[0][0]))) return N;
    // bug-check: only numbers move it (a string dir isn't glued on, a blank or broken to is no move)
    var tn = how && how.to !== undefined && how.to !== null ? Number(how.to) : NaN, dn = Number(how && how.dir) || 0;
    var to = isFinite(tn) ? tn : list.indexOf(id) + dn;
    if (s && s.fixedFirst) to = Math.max(1, to);
    var moved = listPlace(list, id, to);
    if (what === 'section') N.order = moved; else N[what === 'card' ? 'cards' : 'parts'][sec] = moved;
    return N;
  }
  function layoutHide(L, key, on) { var N = layoutCopy(L); if (!layoutCanHide(L.screen, key)) return N; if (on) N.hidden[key] = true; else delete N.hidden[key]; return N; }
  /** Put items in your card order (idOf gives each one's card id); unknown ones keep their place after the known ones. */
  function layoutSort(items, order, idOf) {
    var at = function (x) { var i = (order || []).indexOf(idOf(x)); return i < 0 ? 1e6 : i; };
    return items.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return at(a.x) - at(b.x) || a.i - b.i; }).map(function (o) { return o.x; });
  }
  /** Is a section off: hidden, or every one of its parts hidden? */
  function layoutOff(L, id) { var s = layoutSection(L.screen, id); if (!s) return false; if (own(L.hidden, id)) return true; return !!(s.parts && (L.parts[id] || []).every(function (p) { return own(L.hidden, id + '.' + p); })); }
  /** Names for Setup › Preferences › Layouts: the shown order and what's hidden. */
  function layoutSummary(L) {
    var def = layoutDef(L.screen), name = function (id) { var s = layoutSection(L.screen, id); return s ? s.name : id; };
    var hidden = [];
    L.order.forEach(function (id) {
      var s = layoutSection(L.screen, id);
      if (L.hidden[id]) hidden.push(name(id));
      if (s && s.parts) (L.parts[id] || []).forEach(function (p) { if (L.hidden[id + '.' + p]) hidden.push(s.parts.filter(function (q) { return q[0] === p; })[0][1]); });
    });
    return { name: def.name, shown: L.order.filter(function (id) { return !layoutOff(L, id); }).map(name), hidden: hidden, custom: !!layoutValue(L) };
  }
  /** 2.21.0 (decision 626): the ParentSquare post's rows you leave out (Setup › Preferences › Messages). */
  var POST_ROWS = ['Event', 'Shift', 'Date', 'Opponent', 'Venue', 'Event start', 'Work', 'Hours', 'Shadowing'];
  var POST_HIDE_KEY = 'ParentSquare Post Hide';
  /** 2.21.0: Settings › App URL counts only when it is an Apps Script link (it goes into emails and the Sheet menu). */
  function isAppUrl(v) { return /^https:\/\/script\.google\.com\/[^\s"'<>]*$/.test(String(v == null ? '' : v).trim()); }
  /** R-145 part 1 (D-a): a link that opens a deployed web app, in any of Google's forms (…/macros/s/<id>/exec, /a/<domain>/macros/…,
   * /a/macros/<domain>/…, with or without /u/N/), with its ?… and #… dropped; '' for anything else (a /dev test link, a bare domain). */
  var EXEC_URL_RE = /^https:\/\/script\.google\.com\/(?:a\/[A-Za-z0-9.-]+\/macros\/|a\/macros\/[A-Za-z0-9.-]+\/|macros\/)(?:u\/\d+\/)?s\/[A-Za-z0-9_-]+\/exec$/;
  function execUrl(v) { var s = String(v == null ? '' : v).trim().split('#')[0].split('?')[0]; return EXEC_URL_RE.test(s) ? s : ''; }
  /** R-145 part 1 (D-a): the ONE rule for the link every email and the Sheet menu use. Settings › App URL when it is a real /exec
   * link, else none: Google's getUrl() can hand back the test deployment's id (his Nov 13 dead link), so it is never used.
   * { url, from: 'setting' | 'none' }. */
  function emailAppLink(S) {
    var set = execUrl(S && S['App URL']);
    if (set) return { url: set, from: 'setting' };
    var seen = appUrlSeen(S);  // R-145 part 2 (D-b): else the link the app was last open at, when the page could see it
    return seen.url ? { url: seen.url, from: 'seen', on: seen.on } : { url: '', from: 'none' };
  }
  /** R-145 part 2 (D-b): Settings › App URL Seen, written by the app itself (SET_OWN) each time it opens at a real /exec link:
   * "<link> <YYYY-MM-DD>". { url, on }; url '' when there is none or it isn't a real /exec link (a /dev link never counts). */
  var APP_SEEN_KEY = 'App URL Seen';
  function appUrlSeen(S) { var p = str(S && S[APP_SEEN_KEY]).trim().split(/\s+/), u = execUrl(p[0]); return { url: u, on: u && isDate(p[1]) ? p[1] : '' }; }
  function appUrlSeenValue(url, day) { var u = execUrl(url); return u ? u + (isDate(day) ? ' ' + day : '') : ''; }
  /** The deployment id inside an /exec link: two links open the same app when their ids match (Google writes the same link in several forms). */
  function execId(v) { var m = /\/s\/([A-Za-z0-9_-]+)\/exec$/.exec(execUrl(v)); return m ? m[1] : ''; }
  /** R-145 part 2: what Settings › General › Program shows beside App URL, and whether Needs you asks (D-c).
   * open = the link the page is open at, when it could see it (else the remembered one). One rule for the line, the warning and the row. */
  function appLinkCheck(S, open) {
    S = S || {};
    var raw = str(S['App URL']).trim(), set = execUrl(raw), link = emailAppLink(S), seen = appUrlSeen(S);
    var openUrl = execUrl(open) || seen.url, differs = !!(set && openUrl && execId(set) !== execId(openUrl));
    var emailsOn = alertOptions(S).on || weeklyOptions(S).on || rosEmailOn(S);
    var text = link.from === 'setting' ? 'from App URL' : link.from === 'seen' ? 'the link the app was last open at' + (link.on ? ', ' + fmtDate(link.on, { weekday: false }) : '') : '';
    var warn = differs ? 'App URL isn’t the link this app is open at. Your emails may link somewhere that doesn’t open.'
      : raw && !set ? 'App URL isn’t a web app link (…/exec), so emails don’t use it.'
      : !raw ? (link.url ? 'App URL is blank: emails use the link the app was last open at.' : 'App URL is blank: emails have no link (they say to open the app from your bookmark).') : '';
    return { url: link.url, from: link.from, text: text, open: openUrl, openKnown: !!openUrl, blank: !raw, differs: differs, warn: warn,
      useOpen: !!(warn && openUrl && execId(openUrl) !== execId(set)), emailsOn: emailsOn, needs: emailsOn && (link.from === 'none' || differs) };
  }
  /** R-145 part 1: what an email says when it has no link to stand behind. */
  var NO_APP_LINK_TEXT = 'Open the scheduler from your bookmark. (No link here: paste the app’s link in Settings › General › Program › App URL.)';
  /** 2.21.0: a hand-typed off answer in a TRUE/FALSE setting ("FALSE", "No", "0", "off", "N"). */
  function offWord(v) { return /^(false|no|n|0|off)$/i.test(String(v == null ? '' : v).trim()); }
  function postHidden(S) {
    var out = {};
    str(S && S[POST_HIDE_KEY]).split(',').forEach(function (x) { POST_ROWS.forEach(function (r) { if (norm(r) === norm(x)) out[r] = true; }); });
    return out;
  }
  /* ---- 2.26.0 (R-32): the ParentSquare post as cards: one card per shift, in date order, easy to read on a phone. Inline styles only
   * (ParentSquare drops style blocks), at most 480 px wide; the same cards go in the email. Colours (decision 797): a game (an event type
   * with an opponent) takes its home school's colour; everything else is the Other events colour. */
  var POST_COLOR_KEY = 'ParentSquare Post Colours';
  var POST_COLOR_DEFAULT = { High: '#7a1f2b', East: '#1f3a5f' }, POST_COLOR_OTHER = '#2e6b3f';
  function hexColor(v) { v = str(v).toLowerCase(); if (/^#[0-9a-f]{3}$/.test(v)) v = '#' + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2) + v.charAt(3) + v.charAt(3); return /^#[0-9a-f]{6}$/.test(v) ? v : ''; }
  /** { schools: {name: hex}, other: hex } from Settings › ParentSquare Post Colours (JSON; '' key = other events). A school with no colour uses Other events. */
  function postColors(S) {
    var raw = null, v = str(S && S[POST_COLOR_KEY]);
    if (v) { try { raw = JSON.parse(v); } catch (e) { raw = null; } }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    var schools = {}; Object.keys(POST_COLOR_DEFAULT).forEach(function (k) { schools[k] = POST_COLOR_DEFAULT[k]; });
    Object.keys(raw).forEach(function (k) { var h = hexColor(raw[k]); if (k !== '' && h) schools[str(k)] = h; });
    return { schools: schools, other: hexColor(raw['']) || POST_COLOR_OTHER };
  }
  /** A light band of the same colour (mixed with white). */
  function tintColor(hex, amt) {
    hex = hexColor(hex) || POST_COLOR_OTHER; amt = amt === undefined ? 0.86 : amt;
    var c = [1, 3, 5].map(function (i) { var n = parseInt(hex.substr(i, 2), 16); return Math.round(n + (255 - n) * amt); });
    return '#' + c.map(function (n) { return (n < 16 ? '0' : '') + n.toString(16); }).join('');
  }
  function postColorFor(M, ev, colors) {
    colors = colors || postColors(M.settings);
    var game = str(ev.away);  // 2.36.0 (R-50): an event with an opponent is a game, even when its type doesn't ask for one (your Scrimmages)
    return game && colors.schools[str(ev.home)] ? colors.schools[str(ev.home)] : colors.other;
  }
  /* ---- 2.38.0 (R-51, decisions 1082–1088): colour by coverage. The same rule as the post's cards: an event with an opponent takes its
   * home school's colour; the crosstown game takes both; everything else is Other events. One switch: Settings › School Colours Shown. */
  var SCHOOL_COLOURS_KEY = 'School Colours Shown';
  /** Is the stripe on? Blank = on (decision 1087). */
  function schoolColoursOn(S) { return !offWord(str(S && S[SCHOOL_COLOURS_KEY])); }
  /** { kind: 'school' | 'cross' | 'other', a: hex, b: hex (the second school's, crosstown only), school, label } for one event. */
  function coverColor(M, ev, colors) {
    colors = colors || postColors(M.settings);
    if (!ev) return { kind: 'other', a: colors.other, b: '', school: '', label: 'Other event' };
    var home = str(ev.home), a = postColorFor(M, ev, colors);
    var full = function (sc) { var c = (M.db.Campuses || []).filter(function (x) { return str(x.School) === sc; })[0]; return c && str(c['Campus Name']) ? str(c['Campus Name']) : sc; };
    if (!str(ev.away) || !colors.schools[home]) return { kind: 'other', a: colors.other, b: '', school: '', label: 'Other event' };
    var other = isCrosstown(M, ev) ? crossSchoolOf(M, ev.away, home) : '';
    // your Change on 1083: the home school's colour comes first (top on screen, left on the post and in email), so it flips with home and away
    if (other && colors.schools[other]) return { kind: 'cross', a: a, b: colors.schools[other], school: home, label: 'Crosstown: ' + full(home) + ' (home) vs ' + full(other) };
    return { kind: 'school', a: a, b: '', school: home, label: full(home) };
  }

  function hrsWord(h) { h = Math.round((h || 0) * 10) / 10; return h + (h === 1 ? ' hr' : ' hrs'); }
  /** One card per shift of the month (not cancelled), in time order. o: { hide: postHidden(S), shifts: [keys] (only these), changed: {'shift|role': 1, 'shift|time': 1, 'shift|details': 1}, cancelled: true (keep cancelled ones, marked) }.
   * Returns [{ key, date, title, color, band, info: [text], work, crew: [{ role, name, open, changed }], attending: [names], cancelled, changedTime, changedDetails }]. */
  function postCards(M, month, o) {
    o = o || {};
    var hide = o.hide || postHidden(M.settings), colors = postColors(M.settings), only = null, ch = o.changed || {};
    if (o.shifts) { only = {}; o.shifts.forEach(function (k) { only[k] = 1; }); }
    var name = function (k) { var s = M.studentByKey[k]; return s ? s.name : ''; };
    return M.shifts.filter(function (s) { return (only ? only[s.key] : s.month === month) && (o.cancelled || !s.cancelled); })
      .sort(function (a, b) { return str(a.start || a.date).localeCompare(str(b.start || b.date)) || a.key.localeCompare(b.key); })
      .map(function (s) {
        var ev = s.event, color = postColorFor(M, ev, colors), slots = slotsFor(M, s), cc = coverColor(M, ev, colors);  // 2.38.0 (R-51, 1083): the crosstown card gets both colours
        var oppWords = norm(ev.away).split(' ').filter(function (w) { return w.length >= 4 && !/^(high|school|academy|the)$/.test(w); });
        var opp = str(ev.away) && !hide.Opponent && norm(ev.name).indexOf(norm(ev.away)) < 0 && !(oppWords.length && oppWords.every(function (w) { return norm(ev.name).indexOf(w) >= 0; })) ? ' vs ' + str(ev.away) : '';  // 2.27.1 bug-check: "Rowlett High" in "High vs Rowlett"  // bug-check: the opponent when the name doesn't say it
        var title = fmtDate(s.date) + ' \u00b7 ' + ev.name + opp + (s.distinct && !hide.Shift ? ' (' + s.name + ')' : '');
        var where = [ev.tentative ? 'Date not confirmed' : '', !hide.Venue ? str(ev.venue) : '', !hide['Event start'] && ev.start ? fmtTime(ev.start) : ''].filter(Boolean).join(' \u00b7 ');  // 2.32.0 bug-check: a date that isn't confirmed says so on its card
        var work = !hide.Work && s.start && s.end ? 'Work: ' + fmtRange(s.start, s.end) + (!hide.Hours ? ' (' + hrsWord(s.hours) + ')' : '') : !hide.Hours && s.start && s.end ? 'Hours: ' + hrsWord(s.hours) : '';
        var crew = [], attending = [], attendingChanged = [];
        if (s.mode === 'Everyone') { var onS = studentsOnShift(M, s); Object.keys(onS).forEach(function (k) { var n0 = name(k); if (!n0) return;  // 2.36.0 (R-48)
          attending.push(onS[k].indexOf('TASST') >= 0 ? n0 + ' (training assistant)' : n0);
          // B-22 (decision 2506): someone added after posting (a trainee too) is marked like a changed crew row; the key is the snapshot's cell
          attendingChanged.push(onS[k].some(function (rk) { return !!ch[s.key + '|' + (isTrainRole(rk) ? 'TRAIN' : rk) + ':' + k]; })); }); }
        else M.fillOrder.forEach(function (r) {
          if (!r.active || isTrainRole(r.key) || s.needed.indexOf(r.key) < 0) return;
          var a = slots[r.key];
          var nm0 = a ? name(a.student) : ''; if (!nm0) a = null;  // 2.27.1 bug-check: a student no longer on file shows Open, not a blank name
          crew.push({ role: r.name, name: a ? name(a.student) + (a.shadow && !hide.Shadowing ? ' (shadowing ' + ((M.roleByKey[a.shadow] || {}).short || a.shadow) + ')' : '') : '', open: !a, changed: !!ch[s.key + '|' + r.key] });
        });
        return { key: s.key, date: s.date, title: title, color: color, color2: cc.kind === 'cross' ? cc.b : '', band: tintColor(color), info: where, work: work, crew: crew, attending: attending, attendingChanged: attendingChanged, everyone: s.mode === 'Everyone', cancelled: !!s.cancelled,
          changedTime: !!ch[s.key + '|time'], changedDetails: !!ch[s.key + '|details'], note: (o.notes || {})[s.key] || '' };
      });
  }
  /** The cards as HTML for ParentSquare and email (inline styles only). Text goes through htmlEsc. */
  function postCardsHtml(cards, o) {
    o = o || {};
    var e = htmlEsc, font = 'font-family:Arial,Helvetica,sans-serif;';
    var mark = 'background:#fff3cd;';
    return cards.map(function (c) {
      var head = '<div style="' + font + 'background:' + c.color + ';color:#ffffff;font-weight:bold;font-size:15px;padding:8px 12px;border-radius:7px 7px 0 0">' + e(c.title) + (c.cancelled && !c.removed ? ' \u00b7 CANCELLED' : '') + '</div>';
      // 2.38.0 (R-51, decision 1083): the crosstown card: a band half one school's colour, half the other's (ParentSquare and email drop blends)
      var split = hexColor(c.color2) ? '<table cellspacing="0" cellpadding="0" data-split="1" style="width:100%;border-collapse:collapse"><tr><td bgcolor="' + c.color + '" style="height:6px;width:50%;background:' + c.color + ';font-size:0;line-height:0"></td><td bgcolor="' + hexColor(c.color2) + '" style="height:6px;width:50%;background:' + hexColor(c.color2) + ';font-size:0;line-height:0"></td></tr></table>' : '';
      var info = (c.info || c.work) ? '<div style="' + font + 'background:' + c.band + ';color:#15171a;font-size:13px;padding:6px 12px;line-height:1.45">' +
        (c.info ? '<span style="' + (c.changedDetails ? mark : '') + '">' + e(c.info) + '</span>' : '') + (c.info && c.work ? '<br>' : '') +
        (c.work ? '<span style="' + (c.changedTime ? mark : '') + 'font-weight:bold">' + e(c.work) + '</span>' : '') + '</div>' : '';
      var body, noteLine = c.note && !c.cancelled && (c.crew.length || c.attending.length || c.everyone) ? '<div style="' + font + 'font-size:12px;font-style:italic;color:#575d67;padding:6px 12px 0">' + e(c.note) + '</div>' : '';
      if (c.cancelled) body = '<div style="' + font + 'font-size:13px;padding:8px 12px;color:#575d67">' + e(c.removed ? c.note : 'Cancelled' + (c.note ? '. ' + c.note : '')) + '</div>';
      else if (c.note && !c.crew.length && !c.attending.length && !c.everyone) body = '<div style="' + font + 'font-size:13px;padding:8px 12px">' + e(c.note) + '</div>';
      else if (!c.everyone && !c.crew.length) body = '';  // bug-check: a shift with no positions has no crew list
      else if (c.everyone) body = '<div style="' + font + 'font-size:13px;padding:8px 12px"><span style="color:#575d67">Attending:</span> <b>' + (c.attending.map(function (n, i) { return (c.attendingChanged || [])[i] ? '<span style="' + mark + '">' + e(n) + ' <span style="color:#7a4700;font-size:11px;font-weight:normal">changed</span></span>' : e(n); }).join(', ') || 'Open') + '</b></div>';
      else if (o.twoCol && c.crew.length >= 6) {  // 2.36.0 (R-50): on screen, a big crew in two columns so the card is shorter (the copy keeps one)
        var cell = function (r) {
          if (!r) return '<td style="border-top:1px solid #eceee9"></td><td style="border-top:1px solid #eceee9"></td>';
          var bg = r.changed ? mark : '';
          return '<td style="padding:4px 6px 4px 12px;color:#575d67;border-top:1px solid #eceee9;' + bg + '">' + e(r.role) + '</td><td style="padding:4px 12px 4px 4px;border-top:1px solid #eceee9;' + bg + '">' +
            (r.open ? '<i style="color:#5f6670">Open</i>' : '<b>' + e(r.name) + '</b>') + (r.changed ? ' <span style="color:#7a4700;font-size:11px">changed</span>' : '') + '</td>';
        };
        var half = Math.ceil(c.crew.length / 2), rows2 = [];
        for (var i2 = 0; i2 < half; i2++) rows2.push('<tr>' + cell(c.crew[i2]) + cell(c.crew[i2 + half]) + '</tr>');
        body = '<table cellspacing="0" cellpadding="0" data-two-col="1" style="border-collapse:collapse;width:100%;' + font + 'font-size:13px">' + rows2.join('') + '</table>';
      }
      else body = '<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;' + font + 'font-size:13px">' + c.crew.map(function (r) {
        var bg = r.changed ? mark : '';
        return '<tr><td style="padding:4px 12px;color:#575d67;width:44%;border-top:1px solid #eceee9;' + bg + '">' + e(r.role) + '</td><td style="padding:4px 12px;border-top:1px solid #eceee9;' + bg + '">' +
          (r.open ? '<i style="color:#5f6670">Open</i>' : '<b>' + e(r.name) + '</b>') + (r.changed ? ' <span style="color:#7a4700;font-size:11px">changed</span>' : '') + '</td></tr>';
      }).join('') + '</table>';
      return '<div style="max-width:480px;margin:0 0 12px;border:1px solid ' + c.color + ';border-radius:8px;overflow:hidden;background:#ffffff">' + head + split + info + noteLine + body + '</div>';
    }).join('');
  }
  /** 2.84.0 (R-118 slice 1, DESIGN.md › Previews, decision 2159): a message as one piece of HTML: your words above, the app's part
   * (cards, a table, a list), your words below. The page's preview, Copy and the message box all use this, so what you see is what you paste. */
  function msgParas(t) {
    t = str(t).trim(); if (!t) return '';
    return '<p style="margin:0 0 12px">' + htmlEsc(t).replace(/\n{2,}/g, '</p><p style="margin:0 0 12px">').replace(/\n/g, '<br>') + '</p>';
  }
  function messageHtml(intro, bodyHtml, closing) {
    return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#15171a">' + msgParas(intro) + str(bodyHtml) + msgParas(closing) + '</div>';
  }
  /** The same message as plain text (Copy's text part). */
  function messageText(intro, bodyText, closing) { return [str(intro).trim(), str(bodyText), str(closing).trim()].filter(Boolean).join('\n\n'); }
  /** The same cards as plain text (the email's text part and Copy as text). */
  function postCardsText(cards) {
    return cards.map(function (c) {
      var lines = [c.title + (c.cancelled && !c.removed ? ' · CANCELLED' : '')];
      if (c.info) lines.push(c.info); if (c.work) lines.push(c.work);
      if (c.note && !c.cancelled && (c.crew.length || c.attending.length || c.everyone)) lines.push('(' + c.note + ')');
      if (c.cancelled) lines.push(c.removed ? c.note : 'Cancelled' + (c.note ? '. ' + c.note : ''));
      else if (c.note && !c.crew.length && !c.attending.length && !c.everyone) lines.push(c.note);
      else if (!c.everyone && !c.crew.length) { /* no positions */ }
      else if (c.everyone) lines.push('Attending: ' + (c.attending.map(function (n, i) { return (c.attendingChanged || [])[i] ? n + ' (changed)' : n; }).join(', ') || 'Open'));
      else c.crew.forEach(function (r) { lines.push(r.role + ': ' + (r.open ? 'Open' : r.name) + (r.changed ? ' (changed)' : '')); });
      return lines.join('\n');
    }).join('\n\n');
  }