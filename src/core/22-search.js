/* PiRaiders Core, part 22: Search everything (Ctrl+K). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs. */
  /* ------------------------------------------------------------------ Search everything
   * One list of what the page already holds, made when the search opens (never when the app opens), and one ranking. Every word typed must
   * be in the entry, as in Find; a word at the start of a word counts more than letters inside one, and the name more than the rest. */
  var SEARCH_KINDS = [['student', 'Students'], ['event', 'Games and events'], ['school', 'Schools'], ['sponsor', 'Sponsors'], ['screen', 'Screens'], ['file', 'Files'],
    ['contact', 'Contacts'], ['applicant', 'Applicants'], ['item', 'Inventory'], ['setting', 'Settings']];
  /** Text for matching: Find's folding, no apostrophes, and a space where a file name has _ - or a dot. A slash stays, for dates (9/25). */
  function searchText(v) { return findFold(v).replace(/'/g, '').replace(/[^a-z0-9\/&#\u0080-\uffff]+/g, ' ').replace(/[\u2010-\u203a\u00b7]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  /** One entry. x: { kind, key, label, sub, more: [other words that find it], off: true for what is over or turned off }. */
  function searchItem(x) {
    return Object.assign({}, x, { sub: str(x.sub), off: !!x.off, name: ' ' + searchText(x.label), words: ' ' + searchText([x.sub].concat(x.more || []).filter(Boolean).join(' ')) });
  }
  /** A date by every way it is typed: Fri Sep 25, Friday, September, 9/25. */
  function searchDate(d) {
    if (!isDate(d)) return '';
    return [fmtDate(d), WEEKDAY_NAMES[(weekday(d) + 6) % 7], MONTH_LONG[+d.slice(5, 7) - 1], +d.slice(5, 7) + '/' + +d.slice(8, 10)].join(' ');
  }
  /** Everything in the year on screen: H = the hiring model, or nothing. Never an ID number, a phone number or an email. */
  function searchEntries(M, H) {
    var out = [], today = dayOf(M.now), add = function (x) { if (str(x.label).trim()) out.push(searchItem(x)); };
    var join = function (l) { return l.filter(Boolean).join(' · '); };
    M.students.forEach(function (s) { add({ kind: 'student', key: s.key, label: s.name, sub: join([s.school, s.active ? (s.year ? 'Year ' + s.year : '') : s.status]), more: [s.firstName, s.last], off: !s.active }); });
    // coming first (the next one on top), then past (the latest on top)
    var evs = (M.events || []).concat(M.boardEvents || []), seenEv = {}, up = [], past = [];
    evs.forEach(function (e) { if (seenEv[e.key]) return; seenEv[e.key] = 1; (str(e.date) >= today ? up : past).push(e); });
    var by = function (a, b) { return str(a.startDT || a.date).localeCompare(str(b.startDT || b.date)) || a.key.localeCompare(b.key); };
    up.sort(by).concat(past.sort(by).reverse()).forEach(function (e) {
      add({ kind: 'event', key: e.key, label: e.name, sub: join([isDate(e.date) ? fmtDate(e.date) : 'No date', e.type, e.venue, e.cancelled ? 'cancelled' : '']), more: [e.home, e.away, searchDate(e.date)], off: e.cancelled || str(e.date) < today });
    });
    (M.schools || []).forEach(function (s) { add({ kind: 'school', key: s.key, label: s.name, sub: join([s.mascot, s.active ? '' : 'inactive']), more: s.also.concat(s.code), off: !s.active }); });
    (M.sponsors || []).forEach(function (s) { add({ kind: 'sponsor', key: s.key, label: s.name, sub: join([s.kind, sponsorSchoolText(s), s.active ? '' : 'inactive']), off: !s.active }); });
    searchFiles(M, today).forEach(add);
    (M.contacts || []).forEach(function (c) { add({ kind: 'contact', key: c.key, label: c.name || c.title, sub: join([c.name ? c.title : '', c.school, c.type || c.sponsor, c.active ? '' : 'inactive']), more: c.events, off: !c.active }); });
    ((H && H.applicants) || []).forEach(function (a) { add({ kind: 'applicant', key: a.key, label: a.name, sub: join([a.school, a.stage]), off: a.closed }); });
    invItems(M).forEach(function (i) { add({ kind: 'item', key: i.key, label: i.name, sub: join([i.type, i.kit, i.tag === i.name ? '' : i.tag, i.status === 'In service' ? '' : i.status]), more: [i.make, i.serial, i.district, i.where], off: i.status === 'Retired' }); });
    return out;
  }
  /** This school year's files, each once (a slideshow is one), with the games it is on. key: what Library › Media finds it by (mediaLibIds).
   * on: the event whose Files tab has it instead, for a PDF the app made (Library › Media leaves those out). */
  function searchFiles(M, today) {
    var byId = Object.create(null), order = [], decks = slideshowDecks(M), old = slideshowOld(M);
    (M.db['Event Files'] || []).forEach(function (r) {
      if (!mediaRoleYear(M, r) || fileKind(r.Kind) === 'Rundown') return;
      var show = slideshowOfRow(r, decks, old), id = show || fileIdentity(r), f = byId[id], ev = M.eventByKey[str(r['Event Key'])];
      if (str(r['Event Key']) && !ev) return;  // its event is gone: nowhere to open it
      var made = str(r.Notes).indexOf(ROS_MADE_NOTE) === 0;
      if (!f) {
        var name = str(r.Name) || str(r.Button) || (str(r['Drive ID']) ? '' : linkName(r.Link));
        f = byId[id] = { kind: 'file', key: 'key:' + str(r['File Key']), label: (show && show.indexOf('ss:') === 0 && slideshowRowTitle(r, old)) || name, look: show ? 'Slideshow' : fileKind(r.Kind) === 'Board' ? 'Display' : fileLook({ kind: fileKind(r.Kind), name: name, row: r }).label, evs: [], more: [], every: !!fileRule(r), on: made && ev ? ev.key : '' };
        order.push(f);
      }
      if (show === 'deck:' + str(r['Drive ID']) && str(r.Name)) f.label = str(r.Name);  // a deck is named by its own file, not its first slide
      if (ev && f.evs.indexOf(ev) < 0) f.evs.push(ev);
      f.more.push(str(r.Button), str(r.Sponsor));
    });
    seasonMediaButtons(M).forEach(function (b) {
      var sf = seasonButtonFile(M, b), id = fileIdentity(sf.row); if (byId[id]) return;
      order.push(byId[id] = { kind: 'file', key: byEventFileIds([sf])[0], label: b.label, look: 'Display', evs: [], more: [sf.name], every: true });
    });
    return order.map(function (f) {
      var next = f.evs.filter(function (e) { return str(e.date) >= today && !e.cancelled; }).sort(function (a, b) { return str(a.date).localeCompare(str(b.date)); })[0], one = next || f.evs[f.evs.length - 1];
      var on = f.evs.length > 1 ? f.evs.length + ' games' : one ? one.name + (isDate(one.date) ? ', ' + fmtDate(one.date, { weekday: false }) : '') : f.every ? 'Every game that fits' : '';
      return { kind: 'file', key: f.key, on: f.on || '', label: f.label, sub: [f.look, on].filter(Boolean).join(' · '), more: f.more.concat(f.evs.map(function (e) { return e.name; })), off: f.evs.length > 0 && !next };
    });
  }
  /** How well an entry answers (0 = not at all). q: searchText of what is typed; w: its words. */
  function searchScore(x, q, w) {
    var n = 0;
    for (var i = 0; i < w.length; i++) {
      var k = w[i], at = x.name.indexOf(' ' + k);
      if (at >= 0) { var end = x.name.charAt(at + 1 + k.length); n += end === '' || end === ' ' ? 5 : 4; }
      else if (x.words.indexOf(' ' + k) >= 0) n += 2;
      else if (x.name.indexOf(k) >= 0) n += 1.5;
      else if (k.length > 2 && x.words.indexOf(k) >= 0) n += 0.5;
      else return 0;
    }
    n = n / w.length;
    if (x.name === ' ' + q) n += 4; else if (x.name.indexOf(' ' + q) === 0) n += 2;
    return x.off ? n - 0.25 : n;
  }
  /** → { groups: [{ kind, title, n, items }], n }: the best group first, at most `per` of each (o.all: a kind shown whole, up to 100).
   * Settings are always last: they come in a moment after the rest, and must not move what you are about to press. */
  function searchFind(list, q, o) {
    o = o || {}; q = searchText(q); var w = q.split(' ').filter(Boolean), per = o.per || 5, by = {}, n = 0;
    if (!w.length) return { groups: [], n: 0 };
    list.forEach(function (x, i) { var s = searchScore(x, q, w); if (s > 0) { (by[x.kind] = by[x.kind] || []).push({ x: x, s: s, i: i }); n++; } });
    var groups = SEARCH_KINDS.map(function (k, i) {
      var l = by[k[0]]; if (!l) return null;
      l.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
      return { kind: k[0], title: k[1], n: l.length, best: l[0].s, at: i, items: l.slice(0, o.all === k[0] ? 100 : per).map(function (r) { return r.x; }) };
    }).filter(Boolean).sort(function (a, b) { return (a.kind === 'setting') - (b.kind === 'setting') || b.best - a.best || a.at - b.at; });
    return { groups: groups.map(function (g) { return { kind: g.kind, title: g.title, n: g.n, items: g.items }; }), n: n };
  }
