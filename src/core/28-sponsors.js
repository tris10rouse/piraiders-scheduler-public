/* PiRaiders Core, part 28: sponsors and organizations (R-56). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* ---- 2.46.0 (R-56, decisions 1328–1348; calls 1349–): sponsors and organizations.
   * Setup › Sponsors is one list (the Sponsors tab, not per year) of your sponsors and the organizations that send a picture or a read (1329).
   * An ad is a Media file (R-35) whose Sponsor Key names its sponsor (1332). Every row of one ad shares its Ad Key (the File Key of its first
   * row), so a Read with no file is still one ad on several games, and each ad keeps one row with no Event Key: the ad on its sponsor, before
   * and after it is on games. Its settings belong to the ad (Plays as, Length, When, Ad copy: MEDIA_COLS).
   * Contacts › Sponsor holds the sponsor's name (1331); a sponsor contact covers no events. Nothing here ever adds an ad by itself (1338). */
  var SPONSOR_KINDS = ['Sponsor', 'Organization'];
  /** A kind in his words (2026-12-22): an Organization's ad is in district (a school, program, club or boosters), a Sponsor's is sponsored (an outside business). */
  function sponsorKindText(kind) { return kind === 'Organization' ? 'In district' : 'Sponsored'; }
  function sponsorAdText(kind) { return kind === 'Organization' ? 'In-district ad' : 'Sponsored ad'; }
  var PLAYS_ON = ['Every game that fits', 'Games I pick'];
  var SPONSOR_FILE_HEADERS = ['Name', 'Kind', 'School', 'Contact', 'Email', 'Work Phone', 'Plays On', 'When', 'Active', 'Notes'];  // 2.46.1 (1373): Plays On, When and Active
  var SPONSOR_ADS_DAYS = 3;  // 1339: the Sponsor ads To-do, days before the game (Settings › General › Your to-do)
  /** "08-15" from "2026-08-15", "8/15", "08-15" or "Aug 15"; '' when it isn't a day of the year. */
  function sponsorMd(v) {
    var t = str(v), m = /^(?:\d{4}-)?(\d{1,2})[-\/](\d{1,2})$/.exec(t);
    if (!m) { var n = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})$/.exec(t); if (n) { var mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(n[1].toLowerCase()); if (mi >= 0) m = [t, String(mi + 1), n[2]]; } }
    if (!m) return '';
    var mo = +m[1], d = +m[2], days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (mo === 2 && d === 29) d = 28;  // bug-check: a season day that exists every year (a date box can't show Feb 29 in most years)
    return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1] ? pad(mo) + '-' + pad(d) : '';
  }
  /** A month-day's place in the school year (July first, like yearRange), so Aug 15 – Nov 30 compares the same way every year. */
  function sponsorMdPos(md) { var m = /^(\d{2})-(\d{2})$/.exec(str(md)); return m ? ((+m[1] + 5) % 12) * 100 + +m[2] : -1; }
  /** The date a month-day falls on in this school year (for the date boxes). */
  function sponsorMdDate(M, md) { var m = /^(\d{2})-(\d{2})$/.exec(str(md)); if (!m) return ''; return (+m[1] >= 7 ? M.season : M.season + 1) + '-' + md; }
  function sponsorTypes(v) { return str(v).split(/\s*[;\n]+\s*/).map(function (x) { return cleanText(x); }).filter(Boolean); }
  function sponsorList(db) {
    return (db.Sponsors || []).filter(function (r) { return str(r['Sponsor Key']); }).map(function (r) {
      var kind = SPONSOR_KINDS.indexOf(str(r.Kind)) >= 0 ? str(r.Kind) : 'Sponsor';
      var on = PLAYS_ON.indexOf(str(r['Plays On'])) >= 0 ? str(r['Plays On']) : PLAYS_ON[1];  // 1349: a blank never adds problems on games
      return { key: str(r['Sponsor Key']), name: str(r.Name), kind: kind, school: str(r.School), active: boolOr(r.Active, true), types: sponsorTypes(r['Event Types']),
        from: sponsorMd(r['Season From']), to: sponsorMd(r['Season To']), when: str(r.When), playsOn: on, every: on === PLAYS_ON[0], notes: str(r.Notes),
        logoId: str(r['Logo Drive ID']).trim(), logoLink: str(r['Logo Link']).trim(), row: r };
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** A new Sponsors row (1330, 1336): Football to start when you have it, Every game that fits for a sponsor, Games I pick for an organization. */
  function sponsorRow(M, o) {
    o = o || {}; var kind = SPONSOR_KINDS.indexOf(str(o.kind)) >= 0 ? str(o.kind) : 'Sponsor';
    return { 'Sponsor Key': str(o.key), Name: cleanText(fileText(o.name)).slice(0, 80), Kind: kind, School: str(o.school), Active: true,
      'Event Types': o.types !== undefined ? str(o.types) : (M && M.types && M.types.Football ? 'Football' : ''), 'Season From': '', 'Season To': '', When: str(o.when),
      'Plays On': PLAYS_ON[1], Notes: str(o.notes), 'Updated At': str(o.now).slice(0, 16) };
  }
  function sponsorLogo(sp) { return sp ? schoolLogo({ logoId: sp.logoId, logoLink: sp.logoLink }) : null; }
  function sponsorInitials(name) {
    var w = str(name).replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(function (x) { return x && !/^(the|of|and)$/i.test(x); });
    return w.length ? (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase() : '?';
  }
  /** Which school a sponsor is for, in words. */
  function sponsorSchoolText(sp) { return sp.school || 'Both schools'; }
  /** What a sponsor's preferences cover, in words: "High Football, Aug 15 – Nov 30, halftime". */
  function sponsorCovers(sp) {
    var md = function (x) { return x ? fmtDate('2026-' + x, { weekday: false }) : ''; };
    var season = sp.from || sp.to ? (md(sp.from) || 'the start') + ' – ' + (md(sp.to) || 'the end') : '';
    return [(sp.school ? sp.school + ' ' : '') + (sp.types.length ? sp.types.join(', ') : 'every game type'), season, sp.when].filter(Boolean).join(', ');
  }
  /** Does a game fit a sponsor's preferences (1336)? Active, a crew event (never one filmed on its own, 1166), not cancelled or from old data;
   * its type (Event Types; blank = every type with an opponent); its school (blank = both; a crosstown game fits both); its season. */
  function sponsorFits(M, sp, ev, o) {
    if (!sp || !sp.active || !ev || ev.cancelled || ev.independent || (ev.old && !(o && o.old)) || !isDate(ev.date)) return false;  // o.old: History counts last year's games from old data too
    if (sp.types.length ? !sp.types.some(function (t) { return norm(t) === norm(ev.type); }) : !(ev.typeRule && ev.typeRule.opponent)) return false;
    if (sp.school && norm(ev.home) !== norm(sp.school) && !(isCrosstown(M, ev) && norm(crossSchoolOf(M, ev.away, ev.home)) === norm(sp.school))) return false;
    var md = ev.date.slice(5); if (md === '02-29') md = '02-28';  // 2.49.1: a leap day counts as Feb 28, which a season can end on
    var p = sponsorMdPos(md), a = sp.from ? sponsorMdPos(sp.from) : 0, b = sp.to ? sponsorMdPos(sp.to) : 9999;
    return a <= b ? p >= a && p <= b : p >= a || p <= b;  // a season across July wraps
  }
  /** The checks on an ad (1334, 1350): a file is all it needs, or the words when it is a Read. Its words are shown for the rest (info: true),
   * never needed. Nothing is approved: the Approved column stays in the Sheet, and nothing reads it. */
  function adChecks(ad) {
    var read = ad.playsAs === 'Read', video = ad.playsAs === 'Video', hasFile = !!(ad.driveId || ad.url);
    var list = [
      { id: 'copy', label: 'Ad copy', /* 2.95.3 (R-119 #6, 2453): was "Copy in" ("Copy in missing" read wrong) */ info: !read, applies: (!video && ad.playsAs !== 'Audio') || !!ad.copy, done: !!ad.copy },  // 2.64.0 (1816): a sound file has no read either
      { id: 'file', label: 'File' /* B-06 (2453's note): was "File in" ("File in missing") */, applies: !read, done: hasFile }];
    var missing = list.filter(function (c) { return c.applies && !c.info && !c.done; });
    return { list: list, missing: missing, ready: !missing.length, done: list.filter(function (c) { return c.applies && !c.info && c.done; }).length, count: list.filter(function (c) { return c.applies && !c.info; }).length };
  }
  /** An ad from its rows (one per game it's on, and its row on the sponsor). */
  function adFromRows(M, rows, sp, ruled) {
    var lib = rows.filter(function (r) { return !str(r['Event Key']); })[0] || null, base = lib || rows[0], today = dayOf(M.now);
    var evs = [], seen = {};
    rows.forEach(function (r) { var ev = M.eventByKey ? M.eventByKey[str(r['Event Key'])] : null; if (ev && !seen[ev.key]) { seen[ev.key] = 1; evs.push(ev); } });
    (ruled || []).forEach(function (k) { var ev = M.eventByKey[k]; if (ev && !seen[k]) { seen[k] = 1; evs.push(ev); } });
    evs.sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
    var id = str(base['Drive ID']), copy = str(base['Ad Copy']).trim();
    var ad = { id: fileIdentity(base), key: str(base['File Key']), adKey: str(base['Ad Key']), sponsor: sp ? sp.key : str(base['Sponsor Key']), sponsorName: sp ? sp.name : str(base.Sponsor),
      name: str(base.Name) || 'Ad', playsAs: PLAYS_AS.indexOf(str(base['Plays As'])) >= 0 ? str(base['Plays As']) : '', len: str(base.Length), when: str(base.When), copy: copy,
      driveId: id, url: fileLink(base), demo: /^demo-/.test(id),
      rows: rows, lib: lib, base: base, events: evs, upcoming: evs.filter(function (e) { return !e.cancelled && e.date >= today; }), year: str(base['School Year']) };
    ad.checks = adChecks(ad); ad.ready = ad.checks.ready; ad.missing = ad.checks.missing.map(function (c) { return c.label; });
    return ad;
  }
  function adFileId(row) { return str(row && row['Drive ID']) ? 'id:' + str(row['Drive ID']) : isWebLink(row && row.Link) ? 'url:' + str(row.Link) : ''; }
  /** The games a group's media (dropped on a sport in the Media Router) puts an ad on: games added later too, never one it was taken off.
   * → { byFile: { <adFileId>: [event keys] }, byEvent: { <event key>: [the ad's row] } }. */
  function adRuleGames(M) {
    var rows = (M.db && M.db['Event Files']) || [], c = M._adRules;
    if (c && c.rows === rows && c.n === rows.length && c.year === M.year) return c;
    var out = { rows: rows, n: rows.length, year: M.year, byFile: Object.create(null), byEvent: Object.create(null) }, base = Object.create(null);
    M._adRules = out;
    var rules = byEventRuleList(M).filter(function (x) { return x.files.length === 1; }); if (!rules.length) return out;
    rows.forEach(function (r) {
      if (!str(r['Sponsor Key']) || fileKind(r.Kind) !== 'Media' || (str(r['School Year']) && str(r['School Year']) !== M.year)) return;
      var id = adFileId(r); if (id && (!base[id] || !str(r['Event Key']))) base[id] = r;
    });
    rules = rules.filter(function (x) { return base[adFileId(x.rows[0])]; }); if (!rules.length) return out;
    (M.events || []).forEach(function (ev) {
      if (ev.cancelled || ev.old || ev.independent) return;
      var fit = rules.filter(function (x) { return byEventGroupFits(M, x.group, ev, x.year); }); if (!fit.length) return;
      var items = byEventItems(M, ev), seen = {};
      fit.forEach(function (x) {
        var id = adFileId(x.rows[0]); if (seen[id]) return; seen[id] = 1;
        if (!items.some(function (it) { return it.n === 1 && it.ids.indexOf(id) >= 0 && !byEventSelOffItem(it); })) return;
        (out.byFile[id] = out.byFile[id] || []).push(ev.key); (out.byEvent[ev.key] = out.byEvent[ev.key] || []).push(base[id]);
      });
    });
    return out;
  }
  /** This school year's ads, by sponsor key: { <sponsor key>: [ad] } (Media rows with a Sponsor Key, grouped by the ad they are). */
  function sponsorAdIndex(M) {
    var by = {}, groups = {}, order = [];
    (M.db['Event Files'] || []).forEach(function (r) {
      var sk = str(r['Sponsor Key']); if (!sk || fileKind(r.Kind) !== 'Media' || (str(r['School Year']) && str(r['School Year']) !== M.year)) return;
      var g = sk + '|' + fileIdentity(r); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r);
    });
    var ruled = adRuleGames(M).byFile;
    var gone = retiredIds(M.settings);  // Q-053: a retired ad shows Retired and is never offered for games again
    order.forEach(function (g) { var sk = g.split('|')[0], ad = adFromRows(M, groups[g], M.sponsorByKey ? M.sponsorByKey[sk] : null, ruled[adFileId(groups[g].filter(function (r) { return !str(r['Event Key']); })[0] || groups[g][0])]); ad.retired = !!(ad.driveId && gone[ad.driveId]); (by[sk] = by[sk] || []).push(ad); });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); }); });
    return by;
  }
  function sponsorAds(M, sp, idx) { return sp ? ((idx || sponsorAdIndex(M))[sp.key] || []) : []; }
  /** Q-046 (his row 3, Dec 2: "importing a new file for a sponsor that already has one it should ask if I want to retire the old one"):
   * the sponsor's other ad files, any school year (last year's ads wait in Persistent Library too), one per Drive file, never the new one
   * (newId) and never a web link or a Read (no file to move). [{ id, name, year }], newest year first, then by name. The server says which
   * of them are still in Persistent Library (not retired yet) before anything is asked. */
  function sponsorRetireAsk(M, spKey, newId) {
    var seen = {}, out = []; spKey = str(spKey); newId = str(newId);
    if (!spKey) return out;
    ((M && M.db && M.db['Event Files']) || []).forEach(function (r) {
      var id = str(r['Drive ID']);
      if (str(r['Sponsor Key']) !== spKey || fileKind(r.Kind) !== 'Media' || !id || id === newId || seen[id]) return;
      seen[id] = 1; out.push({ id: id, name: str(r.Name) || 'Ad', year: str(r['School Year']) });
    });
    return out.sort(function (a, b) { return b.year.localeCompare(a.year) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id); });
  }
  /** The sponsor ads on one game: [ad] (each with its sponsor's name). */
  function eventSponsorAds(M, ev, idx) {
    if (!ev) return []; idx = idx || sponsorAdIndex(M); var out = [];
    Object.keys(idx).forEach(function (k) { idx[k].forEach(function (ad) { if (ad.events.some(function (e) { return e.key === ev.key; })) out.push(ad); }); });
    return out.sort(function (a, b) { return a.sponsorName.localeCompare(b.sponsorName) || a.name.localeCompare(b.name); });
  }
  /** Games an ad is missing from (1338): for each active Every-game-that-fits sponsor with ads this year, an upcoming game that fits but
   * doesn't have every ad. [{ sponsor, ads: [the ads it lacks], all (its ad count) }]. */
  function sponsorGaps(M, ev, idx) {
    if (!ev || !isDate(ev.date) || ev.date < dayOf(M.now)) return [];
    idx = idx || sponsorAdIndex(M);
    var live = function (k) { return (idx[k] || []).filter(function (ad) { return !ad.retired; }); };  // Q-053: never a retired ad
    return (M.sponsors || []).filter(function (sp) { return sp.every && sponsorFits(M, sp, ev) && live(sp.key).length; }).map(function (sp) {
      var ads = live(sp.key), lack = ads.filter(function (ad) { return !ad.events.some(function (e) { return e.key === ev.key; }); });
      return { sponsor: sp, ads: lack, all: ads.length };
    }).filter(function (g) { return g.ads.length; });
  }
  /** 2.91.0 (R-118 slice 8, 2329): Put on every game that fits… on Events › Sponsors: every game still to come (not cancelled, not filmed on
   * its own) that is missing an ad of an Every game that fits sponsor (the same gaps as the game's problem with Add, sponsorGaps). One row
   * per game and ad, by date, then sponsor and ad: [{ id, event: {key,date,name,type}, sponsor: {key,name}, ad }]. Games I pick sponsors
   * are left out: you pick their games. */
  function sponsorFillPlan(M, idx) {
    idx = idx || sponsorAdIndex(M); var today = dayOf(M.now), out = [];
    M.events.filter(function (e) { return !e.cancelled && !e.independent && !e.old && isDate(e.date) && e.date >= today; }).forEach(function (ev) {
      sponsorGaps(M, ev, idx).forEach(function (g) {
        g.ads.forEach(function (ad) { out.push({ id: ev.key + '|' + ad.key, event: { key: ev.key, date: ev.date, name: ev.name, type: ev.type }, sponsor: { key: g.sponsor.key, name: g.sponsor.name }, ad: ad }); });
      });
    });
    return out.sort(function (a, b) { return a.event.date.localeCompare(b.event.date) || a.event.name.localeCompare(b.event.name) || a.sponsor.name.localeCompare(b.sponsor.name) || a.ad.name.localeCompare(b.ad.name); });
  }
  /** Put on games… (1337): upcoming crew events (not cancelled, not filmed on their own, not old), each with fits (ticked) and has (greyed).
   * o.past (R-181 part 2, row 24u): this school year's games already played come too, marked past (never ticked for you). */
  function adGameChoices(M, ad, o) {
    var sp = M.sponsorByKey ? M.sponsorByKey[ad.sponsor] : null, today = dayOf(M.now), have = {}, past = !!(o && o.past);
    ad.events.forEach(function (e) { have[e.key] = 1; });
    return M.events.filter(function (e) { return !e.cancelled && !e.independent && !e.old && isDate(e.date) && (past || e.date >= today); }).map(function (e) {
      var x = { key: e.key, date: e.date, name: e.name, type: e.type, fits: sponsorFits(M, sp, e), has: !!have[e.key] };
      if (past) x.past = e.date < today;
      return x;
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name); });
  }
  /** New Event Files rows that put an ad on games: a copy of its row on the sponsor for each event that doesn't have it yet.
   * key(): the next File Key. Returns [row]. */
  function adOnGameRows(M, ad, evKeys, key, now) {
    var have = {}; ad.events.forEach(function (e) { have[e.key] = 1; });
    var b = ad.base, out = [];
    (evKeys || []).forEach(function (k) {
      var ev = M.eventByKey[k]; if (!ev || have[k] || ev.independent) return; have[k] = 1;
      out.push(eventFileRow({ key: key(), year: str(ev.row['School Year']) || M.year, event: k, kind: 'Media', name: b.Name, link: b.Link, driveId: b['Drive ID'], now: now, from: b }));
    });
    return out;
  }
  /** A new ad's row on its sponsor (1332): Media, no event, the sponsor's When, Ad Key = its own File Key. o: { key, year, name, link, driveId, playsAs, copy, now }. */
  function adRow(M, sp, o) {
    o = o || {};
    var row = eventFileRow({ key: o.key, year: o.year || M.year, event: '', kind: 'Media', name: o.name || (sp ? sp.name + ' ad' : 'Ad'), link: o.link, driveId: o.driveId, now: o.now });
    row['Plays As'] = PLAYS_AS.indexOf(str(o.playsAs)) >= 0 ? str(o.playsAs) : ''; row.Length = str(o.len); row.When = o.when !== undefined ? str(o.when) : sp ? sp.when : '';
    row['Ad Copy'] = str(o.copy); row.Sponsor = sp ? sp.name : ''; row['Sponsor Key'] = sp ? sp.key : ''; row['Ad Key'] = str(o.key); row.Approved = ''; row['On TriCaster'] = false; row['TriCaster Auto'] = '';
    return row;
  }
  /** Setting a media file's sponsor (the Files panel's Sponsor pick): patches for every row of the file, a row on the sponsor when it has none,
   * and the same Ad Key everywhere. sp null = no sponsor. Returns { patches: [{ key, fields }], put: row|null }. */
  function adSponsorOps(M, row, sp, key, now) {
    var copies = fileCopies(M.db, row), lib = copies.filter(function (r) { return !str(r['Event Key']); })[0];
    var adKey = str(row['Ad Key']) || str(copies.map(function (r) { return str(r['Ad Key']); }).filter(Boolean)[0]) || str(copies.map(function (r) { return str(r['File Key']); }).sort()[0]);
    var fields = sp ? { Sponsor: sp.name, 'Sponsor Key': sp.key, 'Ad Key': adKey } : { Sponsor: '', 'Sponsor Key': '' };
    var out = { patches: copies.map(function (r) { return { key: str(r['File Key']), fields: fields }; }), put: null, del: [] };
    if (sp && !lib) { var b = Object.assign({}, row, fields); out.put = eventFileRow({ key: key(), year: str(row['School Year']) || M.year, event: '', kind: 'Media', name: b.Name, link: b.Link, driveId: b['Drive ID'], now: now, from: b }); out.put['Ad Key'] = adKey; }
    if (!sp && lib && copies.length > 1) out.del.push(str(lib['File Key']));  // no sponsor: the row that kept it on the sponsor goes (the file stays on its games)
    if (sp) {  // R-181 (row 24u): the sponsor already has an ad that is this very file (same Drive file or link): it joins that ad, no second one
      var me = fileIdentity(row), twin = sponsorTwins(M).filter(function (t) { return t.sure && t.sponsor === sp.key && t.other === me; })[0];
      if (twin) { var ops = sponsorMergeOps(M, twin.keep, twin.other); return { patches: ops.filter(function (o) { return o.t === 'patch'; }).map(function (o) { return { key: o.key, fields: o.fields }; }), put: null, del: ops.filter(function (o) { return o.t === 'del'; }).map(function (o) { return o.key; }) }; }
    }
    return out;
  }
  /* ---- R-181 (row 24u, docs/roadmap/scopes/R-181.md): one sponsor file is one item. A video added on a game's Files tab with no sponsor and
   * the same video added on Library › Sponsors used to stay two items (the ad's own Ad Key kept them apart). */
  /** A file's name for matching: lower case, no extension, letters and digits only ("Chiloso :30.mp4" → "chiloso30"). */
  function sponsorNameKey(name) { return str(name).replace(/\.(mp4|m4v|mov|avi|wmv|mkv|webm|mp3|wav|m4a|aac|png|jpe?g|gif|bmp|tiff?|webp|heic|pdf|pptx?|docx?|key)$/i, '')  /* bug-check: only a media extension, never "v1.10" */.toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  /** This school year's Media items (rows grouped as one file, fileIdentity), not the app's own files and not a file on every game that fits:
   * [{ id, rows, sponsor (its Sponsor Key or ''), lib (its row on the sponsor), name, nameKey, ids: { 'id:…'|'url:…': 1 }, events: [keys] }]. */
  function sponsorItems(M) {
    var by = {}, order = [];
    (M.db['Event Files'] || []).forEach(function (r) {
      if (fileKind(r.Kind) !== 'Media' || (str(r['School Year']) && str(r['School Year']) !== M.year) || fileRule(r) || str(r.Notes).indexOf(ROS_MADE_NOTE) === 0) return;
      var id = fileIdentity(r); if (!by[id]) { by[id] = { id: id, rows: [] }; order.push(id); } by[id].rows.push(r);
    });
    return order.map(function (id) {
      var it = by[id], lib = it.rows.filter(function (r) { return !str(r['Event Key']); })[0] || null, base = lib || it.rows[0], ids = {}, evs = [];
      it.rows.forEach(function (r) {
        if (str(r['Drive ID'])) ids['id:' + str(r['Drive ID'])] = 1; else if (isWebLink(r.Link)) ids['url:' + str(r.Link)] = 1;
        var ek = str(r['Event Key']); if (ek && evs.indexOf(ek) < 0) evs.push(ek);
      });
      it.sponsor = str(it.rows.map(function (r) { return str(r['Sponsor Key']); }).filter(Boolean)[0]); it.typed = str(it.rows.map(function (r) { return str(r.Sponsor).trim(); }).filter(Boolean)[0]); it.lib = lib; it.name = str(base.Name); it.nameKey = sponsorNameKey(base.Name); it.ids = ids; it.events = evs;
      return it;
    });
  }
  function sponsorItemSame(a, b) { return Object.keys(a.ids).some(function (k) { return b.ids[k]; }); }
  /** Two Media items that are the same sponsor file: [{ id, keep, other (item ids), sponsor, sure, name, otherGames, keepGames }].
   * Sure: they share a Drive file or a web link. Likely: the same name (case, extension, spaces and marks set aside), both with a file.
   * One of them has a sponsor; the other has none or the same one (two sponsors' files are never one). Kept: the one with the sponsor (and a
   * row on it), else the older key. */
  function sponsorTwins(M) {
    var items = sponsorItems(M), out = [], used = {};
    var oldKey = function (it) { return it.rows.map(function (r) { return str(r['File Key']); }).sort()[0]; };
    var rank = function (it) { return (it.sponsor ? 2 : 0) + (it.lib ? 1 : 0); };
    for (var i = 0; i < items.length; i++) for (var j = i + 1; j < items.length; j++) {
      var a = items[i], b = items[j];
      if (!a.sponsor && !b.sponsor) continue;
      if (a.sponsor && b.sponsor && a.sponsor !== b.sponsor) continue;
      if (M.sponsorByKey && !M.sponsorByKey[a.sponsor || b.sponsor]) continue;
      if ((!a.sponsor && !a.events.length) || (!b.sponsor && !b.events.length)) continue;  // a file with no sponsor counts only on a game
      var spOf = M.sponsorByKey ? M.sponsorByKey[a.sponsor || b.sponsor] : null;  // bug-check: a Sponsor typed before 2.46.0 that names another sponsor is never this one's
      if (spOf && [a, b].some(function (x) { return !x.sponsor && x.typed && norm(x.typed) !== norm(spOf.name); })) continue;
      var sure = sponsorItemSame(a, b), likely = !sure && !!a.nameKey && a.nameKey === b.nameKey && Object.keys(a.ids).length && Object.keys(b.ids).length;
      if (!sure && !likely) continue;
      var k = rank(a) > rank(b) || (rank(a) === rank(b) && oldKey(a) <= oldKey(b)) ? a : b, o = k === a ? b : a;
      if (used[o.id]) continue; used[o.id] = 1;  // one twin at a time per item: the next shows once this one is made one
      out.push({ id: k.id + '~' + o.id, keep: k.id, other: o.id, sponsor: k.sponsor || o.sponsor, sure: sure, name: k.name || o.name, keepGames: k.events.length, otherGames: o.events.length, otherHasSponsor: !!o.sponsor });
    }
    return out;
  }
  /** Make them one: the other item's rows join the kept ad (its Sponsor, Sponsor Key and Ad Key); the other's row on the sponsor goes; a game
   * that would hold the ad twice keeps the kept row; the ad's blank Plays as, Length, When and Ad copy fill from the other; Approved is the ad's, on every copy. Each game
   * keeps its own Drive file (what plays that night doesn't change; decision 3884). Returns fixOps-style [{ t: 'patch'|'del', table, key, fields }]. */
  function sponsorMergeOps(M, keepId, otherId) {
    var items = sponsorItems(M), K = items.filter(function (x) { return x.id === keepId; })[0], O = items.filter(function (x) { return x.id === otherId; })[0];
    if (!K || !O || K === O) return [];
    var sp = M.sponsorByKey ? M.sponsorByKey[K.sponsor || O.sponsor] : null; if (!sp) return [];
    var kb = K.lib || K.rows[0], ob = O.lib || O.rows[0], ops = [];
    var adKey = str(kb['Ad Key']) || str(K.rows.map(function (r) { return str(r['Ad Key']); }).filter(Boolean)[0]) || str(kb['File Key']);
    var fill = {}; ['Plays As', 'Length', 'When', 'Ad Copy'].forEach(function (c) { if (!str(kb[c]).trim() && str(ob[c]).trim()) fill[c] = str(ob[c]); });
    var own = { Sponsor: sp.name, 'Sponsor Key': sp.key, 'Ad Key': adKey }, has = {}, keepLib = !!K.lib, ok = str(kb.Approved) || str(ob.Approved);
    if (ok) own.Approved = ok;  // Approved belongs to the ad: every copy carries it
    K.rows.forEach(function (r) {
      var f = {}; Object.keys(fill).forEach(function (c) { f[c] = fill[c]; }); Object.keys(own).forEach(function (c) { if (str(r[c]) !== own[c]) f[c] = own[c]; });
      if (Object.keys(f).length) ops.push({ t: 'patch', table: 'Event Files', key: str(r['File Key']), fields: f });
      if (str(r['Event Key'])) has[str(r['Event Key'])] = 1;
    });
    O.rows.forEach(function (r) {
      var ek = str(r['Event Key']), fk = str(r['File Key']);
      if (ek ? has[ek] : keepLib) { ops.push({ t: 'del', table: 'Event Files', key: fk }); return; }
      if (ek) has[ek] = 1; else keepLib = true;
      ops.push({ t: 'patch', table: 'Event Files', key: fk, fields: Object.assign({}, fill, own) });
    });
    return ops;
  }
  /** Adding an ad on Library › Sponsors (o: { driveId, link, name }): a Media file already on this year's games with no sponsor that is the
   * same file. { item, sure } (sure: the same Drive file or link, linked without asking; else the same name, asked: decision 3883), or null. */
  function sponsorFileMatch(M, sp, o) {
    if (!sp) return null; o = o || {};
    var ids = {}; if (str(o.driveId)) ids['id:' + str(o.driveId)] = 1; else if (isWebLink(o.link)) ids['url:' + str(o.link)] = 1;
    var nk = sponsorNameKey(o.name), items = sponsorItems(M).filter(function (it) { return !it.sponsor && it.events.length; }), hit = null;
    items.forEach(function (it) { if (!hit && sponsorItemSame({ ids: ids }, it)) hit = { item: it, sure: true }; });
    if (!hit && nk && o.playsAs !== 'Read') items.forEach(function (it) { if (!hit && it.nameKey === nk) hit = { item: it, sure: false }; });
    return hit;
  }
  /** Words too common to stand for a sponsor alone (R-181 part 2). */
  var SPONSOR_PLAIN_WORDS = ['the', 'and', 'first', 'team', 'family', 'home', 'game', 'games', 'night', 'video', 'promo', 'spot', 'read', 'sponsor', 'high', 'school', 'club', 'football', 'senior', 'hype', 'intro', 'band', 'city', 'north', 'south', 'east', 'west', 'central'];
  /** R-181 part 2 (row 24u): Library › Sponsors › On games, not linked yet. This year's Media files on games with no sponsor whose name holds the
   * sponsor's whole name as words, or its first word when that word has 4+ letters, isn't a plain word and no game, opponent or campus this year
   * uses it ("Chiloso :30" for Chiloso Mexican Bistro; never "Wylie hype" for Wylie Family Dental), or whose Sponsor was typed as this sponsor
   * before 2.46.0. [{ id, name, events: [{ key, date, name }] }], the earliest game first. */
  function sponsorUnlinked(M, sp) {
    if (!sp || !str(sp.name).trim()) return [];
    var words = function (v) { return ' ' + str(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '; };
    var full = words(sp.name), first = full.trim().split(' ')[0], taken = {};
    SPONSOR_PLAIN_WORDS.forEach(function (w) { taken[w] = 1; });
    (M.events || []).forEach(function (e) { words([e.name, e.away, e.home, e.type].join(' ')).trim().split(' ').forEach(function (w) { taken[w] = 1; }); });
    (M.db.Campuses || []).forEach(function (c) { words(Object.keys(c).map(function (k) { return str(c[k]); }).join(' ')).trim().split(' ').forEach(function (w) { taken[w] = 1; }); });
    var byFirst = first.length >= 4 && !taken[first] && full.trim() !== '';
    var out = sponsorItems(M).filter(function (it) {
      if (it.sponsor || !it.events.length) return false;
      if (it.typed) return norm(it.typed) === norm(sp.name);  // a Sponsor typed before 2.46.0 names this sponsor or another one
      var n = words(it.name);
      return full.trim() !== '' && (n.indexOf(full) >= 0 || (byFirst && n.indexOf(' ' + first + ' ') >= 0));
    }).map(function (it) {
      var evs = it.events.map(function (k) { return M.eventByKey[k]; }).filter(Boolean).map(function (e) { return { key: e.key, date: e.date, name: e.name }; })
        .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)); });
      return { id: it.id, name: it.name, events: evs };
    });
    return out.sort(function (a, b) { return str((a.events[0] || {}).date).localeCompare(str((b.events[0] || {}).date)) || a.name.localeCompare(b.name); });
  }
  /** Make it <sponsor>'s ad (R-181 part 2): the file joins the sponsor's ad that is the same file (sure or the same name: you pressed it), else
   * becomes a new ad of the sponsor (adSponsorOps). { patches, put, del } or null. */
  function sponsorLinkOps(M, sp, itemId, key, now) {
    var it = sp && sponsorItems(M).filter(function (x) { return x.id === itemId; })[0];
    if (!it || it.sponsor) return null;
    var tw = sponsorTwins(M).filter(function (t) { return t.sponsor === sp.key && t.other === itemId; })[0];
    if (tw) {
      var ops = sponsorMergeOps(M, tw.keep, tw.other);
      if (ops.length) return { patches: ops.filter(function (o) { return o.t === 'patch'; }).map(function (o) { return { key: o.key, fields: o.fields }; }), put: null, del: ops.filter(function (o) { return o.t === 'del'; }).map(function (o) { return o.key; }) };
    }
    return adSponsorOps(M, it.rows[0], sp, key, now);
  }
  /** Renaming a sponsor: its name on this year's media rows and on its contacts follows (1351). Returns [{ table, key, fields }]. */
  function sponsorRenameOps(M, key, name) {
    var sp = M.sponsorByKey[key], out = []; if (!sp) return out;
    (M.db['Event Files'] || []).forEach(function (r) { if (str(r['Sponsor Key']) === key && str(r.Sponsor) !== name && (!str(r['School Year']) || str(r['School Year']) === M.year)) out.push({ table: 'Event Files', key: str(r['File Key']), fields: { Sponsor: name } }); });
    (M.contacts || []).forEach(function (c) { if (c.sponsor && norm(c.sponsor) === norm(sp.name) && c.sponsor !== name) out.push({ table: 'Contacts', key: c.key, fields: { Sponsor: name } }); });
    return out;
  }
  /** A sponsor's contacts (Setup › Contacts › Sponsor), active first. */
  function sponsorContacts(M, sp) { return sp ? (M.contacts || []).filter(function (c) { return c.sponsor && norm(c.sponsor) === norm(sp.name); }).sort(function (a, b) { return (b.active ? 1 : 0) - (a.active ? 1 : 0) || a.name.localeCompare(b.name); }) : []; }
  /** Making a sponsor Inactive (1340): the rows of its ads on games still to come. [{ key (File Key), ad, event }]. */
  function sponsorUpcomingRows(M, sp, idx) {
    var out = [], today = dayOf(M.now);
    sponsorAds(M, sp, idx).forEach(function (ad) { ad.rows.forEach(function (r) { var ev = M.eventByKey[str(r['Event Key'])]; if (ev && !ev.cancelled && ev.date >= today) out.push({ key: str(r['File Key']), ad: ad, event: ev }); }); });
    return out.sort(function (a, b) { return a.event.date.localeCompare(b.event.date) || a.event.key.localeCompare(b.event.key); });
  }
  function sponsorPlays(M, sp, idx) {
    var today = dayOf(M.now), cols = postColors(M.settings), on = {};
    sponsorAds(M, sp, idx).forEach(function (ad) { ad.events.forEach(function (e) { on[e.key] = 1; }); });
    var strip = (M.events || []).filter(function (e) { return isDate(e.date) && !e.cancelled && !e.independent && !e.old && (on[e.key] || sponsorFits(M, sp, e)); })
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || str(a.startDT).localeCompare(str(b.startDT)) || a.key.localeCompare(b.key); })
      .map(function (e) { return { key: e.key, date: str(e.date), name: str(e.name), color: postColorFor(M, e, cols), on: !!on[e.key], past: str(e.date) < today }; });
    var coming = strip.filter(function (s) { return !s.past; }), n = coming.filter(function (s) { return s.on; }).length;
    var words = !sp ? '' : !coming.length ? 'No games to come fit' : !n ? 'On none of the ' + plural(coming.length, 'game') + ' to come that fit' : 'On ' + n + ' of ' + plural(coming.length, 'game') + ' to come';
    return { strip: strip, on: n, of: coming.length, words: words };
  }
  /** Active sponsors with no ad this school year (1342: Check returning sponsors). */
  function sponsorsNoAd(M, idx) { idx = idx || sponsorAdIndex(M); return (M.sponsors || []).filter(function (sp) { return sp.active && !(idx[sp.key] || []).length; }); }
  /** The email to a sponsor's contacts (1342): kind 'year' (are you back this year?) or 'hello'. { to, subject, body } for Outlook. */
  function sponsorMail(M, sp, kind) {
    var cs = sponsorContacts(M, sp).filter(function (c) { return c.active; }), m = contactMail(M, cs, 'hello', { event: { name: sp ? sp.name : '' } });
    if (kind !== 'year') return m;
    var prog = str((M.settings || {})['Program Name']) || 'PiRaiders';
    return { to: m.to, subject: prog + ' broadcasts ' + M.year + ': ' + (sp ? sp.name : ''), body: m.body.replace(/\n\n$/, '') + '\n\nWe\'re getting the ' + prog + ' broadcasts ready for ' + M.year + '. Would ' + (sp ? sp.name : 'you') + ' like to be part of them again? Send this year\'s ad and the words for the announcer to read, or tell us to run last year\'s again.\n\nThank you!' };
  }
  /** The school year before ("2026-2027" → "2025-2026"). */
  function sponsorPrevYear(year) { var m = /^(\d{4})-(\d{4})$/.exec(str(year)); return m ? (+m[1] - 1) + '-' + (+m[2] - 1) : ''; }
  /** History (1343), on the server (the page holds one school year): every earlier year's sponsor ads and the games each played on, with how many
   * games that year fit the sponsor's preferences. { <sponsor key>: [{ year, fits, ads: [{ id, name, playsAs, len, when, copy, driveId, link, games: [{ date, name }] }] }] },
   * newest year first, at most 5 years. Never a student. */
  function sponsorHistory(db, year) {
    var rows = (db['Event Files'] || []).filter(function (r) { return str(r['Sponsor Key']) && fileKind(r.Kind) === 'Media' && str(r['School Year']) && str(r['School Year']) < str(year); });
    if (!rows.length) return {};
    var years = {}; rows.forEach(function (r) { years[str(r['School Year'])] = 1; });
    var keep = Object.keys(years).sort().reverse().slice(0, 5), out = {}, sps = sponsorList(db);
    var evByKey = {}; (db.Events || []).forEach(function (e) { evByKey[str(e['Event Key'])] = e; });
    keep.forEach(function (y) {
      var M; try { M = buildModel(db, { year: y }); } catch (e) { M = null; }
      var groups = {}, order = [];
      rows.forEach(function (r) { if (str(r['School Year']) !== y) return; var g = str(r['Sponsor Key']) + '|' + fileIdentity(r); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r); });
      order.forEach(function (g) {
        var sk = g.split('|')[0], rs = groups[g], base = rs.filter(function (r) { return !str(r['Event Key']); })[0] || rs[0], games = [], seen = {};
        rs.forEach(function (r) { var e = evByKey[str(r['Event Key'])]; if (!e || seen[str(r['Event Key'])] || bool(e.Cancelled)) return; seen[str(r['Event Key'])] = 1; games.push({ date: str(e['Event Date']).slice(0, 10), name: str(e['Event Name']) }); });
        games.sort(function (a, b) { return a.date.localeCompare(b.date); });
        var list = out[sk] = out[sk] || [], yr = list.filter(function (x) { return x.year === y; })[0];
        if (!yr) { var sp = sps.filter(function (s) { return s.key === sk; })[0]; yr = { year: y, fits: M && sp ? M.events.filter(function (e) { return sponsorFits(M, Object.assign({}, sp, { active: true }), e, { old: true }); }).length : 0, ads: [] }; list.push(yr); }
        yr.ads.push({ id: fileIdentity(base), name: str(base.Name), playsAs: str(base['Plays As']), len: str(base.Length), when: str(base.When), copy: str(base['Ad Copy']), driveId: str(base['Drive ID']), link: isWebLink(base.Link) ? str(base.Link) : '', games: games });
      });
    });
    Object.keys(out).forEach(function (k) { out[k].sort(function (a, b) { return b.year.localeCompare(a.year); }); });
    return out;
  }
  /** Copy ad from last year (1341): last year's ads for a sponsor, each marked when this year already has an ad of that name. hist = sponsorHistory(…)[key]. */
  function sponsorCopyPlan(M, sp, hist, idx) {
    var prev = sponsorPrevYear(M.year), y = (hist || []).filter(function (x) { return x.year === prev; })[0];
    var mine = sponsorAds(M, sp, idx).map(function (a) { return norm(a.name); });
    return { year: prev, ads: y ? y.ads.map(function (a) { return Object.assign({}, a, { already: mine.indexOf(norm(a.name)) >= 0 }); }) : [] };
  }
  /** The row on the sponsor for an ad copied from last year: Plays as, Length, When and Ad copy come along; Approved and On the TriCaster start
   * unticked (1341). got: the new Drive copy { id, name, url } ({} for a Read or a web link). */
  function adCopiedRow(M, sp, a, got, key, now) {
    got = got || {};
    return adRow(M, sp, { key: key, name: a.name, driveId: got.id || '', link: got.id ? (isWebLink(got.url) ? got.url : '') : a.link, playsAs: a.playsAs, len: a.len, when: a.when, copy: a.copy, now: now });
  }
  /** Add sponsors from a file… (1345): a sheet's grid (headers in row 1) as rows of SPONSOR_FILE_HEADERS. A file with a student-looking column is
   * refused, and a row with a student's school email (or a student the Sheet knows) is dropped, as for contacts. { rows, dropped, error }. */
  function sponsorFileRows(grid, S, known) {
    grid = grid || []; var raw = (grid[0] || []).map(function (h) { return str(h); });
    var head = raw.map(function (h) { var n = norm(h); if (n === 'sponsor' || n === 'organization' || n === 'sponsor name') return 'Name'; if (n === 'contact name' || n === 'contact person') return 'Contact'; if (n === 'phone' || n === 'work phone') return 'Work Phone'; if (n === 'plays' || n === 'games') return 'Plays On'; if (n === 'when it plays') return 'When'; return SPONSOR_FILE_HEADERS.filter(function (c) { return norm(c) === n; })[0] || ''; });
    if (head.indexOf('Name') < 0) return { rows: [], dropped: 0, error: 'There is no Name column (the sponsor’s name).' };
    var bad = raw.filter(function (h, i) { return !head[i] && h && CONTACT_STUDENT_HEAD.test(h) && !/^(phone|parent company|district)$/i.test(str(h).trim()); })[0];  // 2.49.1: words a sponsors file uses
    if (bad) return { rows: [], dropped: 0, error: 'This looks like a list of students (it has a ' + bad + ' column).' };
    if (head.indexOf('Work Phone') >= 0 && !['Kind', 'Contact', 'School'].some(function (h) { return head.indexOf(h) >= 0; }))  // bug-check: Name, Phone, Email is a roster's shape
      return { rows: [], dropped: 0, error: 'This looks like a list of people, not sponsors. A sponsors file has a Kind, Contact or School column.' };
    var rows = [], dropped = 0;
    grid.slice(1).forEach(function (r) {
      var o = {}; head.forEach(function (h, i) { if (h && str(r[i]) !== '') o[h] = noLeadSym(fileText(r[i])).slice(0, h === 'Notes' ? 400 : h === 'Name' ? 80 : 120); });  // 2.49.1: a name is 80 like sponsorRow, so a re-import matches
      if (!o.Name) return;
      if (o.Email) o.Email = o.Email.toLowerCase();
      if (o.Email && !EMAIL_OK.test(o.Email)) delete o.Email;
      var cells = (r || []).map(function (c) { return str(c); }), kn = (known && known.names) || {};
      if (contactIsStudent({ Name: o.Contact || '', Email: o.Email || '' }, S, known, cells) || Object.prototype.hasOwnProperty.call(kn, fold(o.Name))) { dropped++; return; }  // bug-check: every cell, and a sponsor named like a student
      rows.push(o);
    });
    return { rows: rows, dropped: dropped };
  }
  /** The year Copy ad from last year copies into (2.46.0 verification): the year the page names when it is a School Years row that isn't Closed
   * (a Planning year too), else the Active School Year. Only ads from earlier years are copied. */
  function sponsorCopyYear(db, asked) {
    var a = str(asked), act = str(settingsMap(db)['Active School Year']);
    var ok = a && (db['School Years'] || []).some(function (y) { return str(y['School Year']) === a && str(y.Status) !== 'Closed'; });
    return ok ? a : act;
  }
  /** A school a file names, as your Schools list spells it: Both, All, District or blank = both (''); "Wylie High" = High; unknown = '' (bug-check). */
  function sponsorSchoolOf(M, v) {
    var t = norm(v), l = ((M && M.db && M.db.Lists) || []).map(function (x) { return str(x.Schools); }).filter(Boolean);
    if (!t || /^(both|all|both schools|all schools|district|wylie isd)$/.test(t)) return '';
    var exact = l.filter(function (x) { return norm(x) === t; })[0]; if (exact) return exact;
    var words = ' ' + t.replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ', best = '', at = 1e9;
    l.forEach(function (x) { var i = words.indexOf(' ' + norm(x).replace(/[^a-z0-9 ]/g, ' ') + ' '); if (i >= 0 && i < at) { at = i; best = x; } });  // "Wylie East High School" = East (the first school word)
    return best;
  }
  /** What a sponsors file would change: items { kind: new | fill | same, row, cur, fields, contactRows (new contacts' fields) }. A sponsor on several rows is one item
   * with each row's contact (bug-check). */
  function sponsorFilePlan(M, rows) {
    var items = [], seen = Object.create(null);  // 2.49.1: a sponsor named "Constructor" crashed the plan
    (rows || []).forEach(function (r) {
      var nk = norm(r.Name); if (!nk) return;
      if (seen[nk]) { var it0 = seen[nk], hasC0 = r.Contact || r.Email;
        if (hasC0 && !it0.contactRows.concat(it0.cur ? sponsorContacts(M, it0.cur).map(function (c) { return { Name: c.name, Email: c.email }; }) : []).some(function (c) { return (r.Email && str(c.Email).toLowerCase() === r.Email) || (!r.Email && norm(c.Name) === norm(r.Contact)); })) {
          it0.contactRows.push({ Name: r.Contact || '', Email: r.Email || '', 'Work Phone': r['Work Phone'] || '' }); if (it0.kind === 'same') it0.kind = 'fill'; }
        return; }
      var cur = (M.sponsors || []).filter(function (s) { return norm(s.name) === nk; })[0] || null, fields = {};
      var kind = /\b(org|orgs|organi[sz]ations?|clubs?|schools?|district|boosters?|band|council|dept|department)\b/i.test(str(r.Kind)) ? 'Organization' : str(r.Kind) ? 'Sponsor' : '';
      if (cur) { if (kind && !str(cur.row.Kind)) fields.Kind = kind; if (r.School && !cur.school && sponsorSchoolOf(M, r.School)) fields.School = sponsorSchoolOf(M, r.School); if (r.Notes && !cur.notes) fields.Notes = r.Notes; if (r.When && !str(cur.row.When)) fields.When = r.When.slice(0, 80); }
      var hasC = r.Contact || r.Email, sameC = hasC && (M.contacts || []).some(function (c) { return c.sponsor && norm(c.sponsor) === nk && ((r.Email && str(c.email).toLowerCase() === r.Email) || (!r.Email && norm(c.name) === norm(r.Contact))); });
      var contact = hasC && !sameC ? { Name: r.Contact || '', Email: r.Email || '', 'Work Phone': r['Work Phone'] || '' } : null;
      var it = { kind: !cur ? 'new' : Object.keys(fields).length || contact ? 'fill' : 'same', row: r, cur: cur, fields: fields, contactRows: contact ? [contact] : [], orgKind: kind || 'Sponsor', school: sponsorSchoolOf(M, r.School), schoolUnknown: !!str(r.School) && !sponsorSchoolOf(M, r.School) && !/^(both|all|both schools|all schools|district|wylie isd)$/.test(norm(r.School)) };
      // 2.46.1 (1373, 1374): a new sponsor plays on Games I pick unless the file says every game; Active unless the file says no; When as typed
      it.playsOn = /^\s*(every|all)\b/i.test(str(r['Plays On'])) ? PLAYS_ON[0] : PLAYS_ON[1]; it.active = !/^(no|n|false|0|inactive|off)$/i.test(str(r.Active).trim()); it.when = str(r.When).slice(0, 80);
      it.contactRow = contact; items.push(it); seen[nk] = it;
    });
    var counts = {}; items.forEach(function (it) { counts[it.kind] = (counts[it.kind] || 0) + 1; });
    return { items: items, counts: counts };
  }
  /** The row changes for the picked items: [{ table, row } | { table, key, patch }]. keyMax: { Sponsors, Contacts } so keys never repeat. */
  function sponsorFileOps(M, plan, picks, o) {
    o = o || {}; var now = str(o.now || M.now).slice(0, 16), ops = [], usedS = [], usedC = [];
    var sk = function () { var k = nextKey('Sponsors', (M.db.Sponsors || []).concat((o.keyMax && o.keyMax.Sponsors) ? [{ 'Sponsor Key': o.keyMax.Sponsors }] : []), usedS); usedS.push(k); return k; };
    var ck = function () { var k = nextKey('Contacts', (M.db.Contacts || []).concat((o.keyMax && o.keyMax.Contacts) ? [{ 'Contact Key': o.keyMax.Contacts }] : []), usedC); usedC.push(k); return k; };
    plan.items.forEach(function (it, i) {
      if (!picks[i] || it.kind === 'same') return;
      var name = it.cur ? it.cur.name : cleanText(it.row.Name).slice(0, 80);
      if (!it.cur) { var row = sponsorRow(M, { key: sk(), name: name, kind: it.orgKind, school: it.school, notes: it.row.Notes || '', when: it.when || '', now: now }); row['Plays On'] = it.playsOn || PLAYS_ON[1]; row.Active = it.active !== false; ops.push({ table: 'Sponsors', row: row }); }
      else if (Object.keys(it.fields).length) ops.push({ table: 'Sponsors', key: it.cur.key, patch: Object.assign({}, it.fields, { 'Updated At': now }) });
      (it.contactRows || []).forEach(function (cr) { ops.push({ table: 'Contacts', row: { 'Contact Key': ck(), Name: cr.Name, Title: 'Other', School: '', Email: cr.Email, 'Work Phone': cr['Work Phone'], 'Event Type': '', Events: '', Sponsor: name,
        Dates: false, Files: false, 'Check Each Year': false, 'Checked For': M.year, Active: true, Source: 'Sponsors file', Notes: '', 'Updated At': now } }); });
    });
    return ops;
  }
  /** 1344: from a Sheet before 2.46.0, each Sponsor name typed on a media file becomes a sponsor (Kind Sponsor, both schools, Active, Games I pick),
   * tied to those files (Sponsor Key, one Ad Key per file, a row on the sponsor). Returns the tables it touched. */
  function sponsorsFromTyped(db) {
    var typed = (db['Event Files'] || []).filter(function (r) { return fileKind(r.Kind) === 'Media' && str(r.Sponsor).trim() && !str(r['Sponsor Key']); });
    if (!typed.length) return [];
    // bug-check: every row of the same file (by its Drive ID or link) goes with it, even one where the Sponsor box was left blank
    var idOf = function (r) { return str(r['School Year']) + '|' + (str(r['Drive ID']) ? 'id:' + str(r['Drive ID']) : isWebLink(r.Link) ? 'url:' + str(r.Link) : 'key:' + str(r['File Key'])); }, nameOf = {};
    typed.forEach(function (r) { if (!nameOf[idOf(r)]) nameOf[idOf(r)] = str(r.Sponsor); });
    var rows = (db['Event Files'] || []).filter(function (r) { return fileKind(r.Kind) === 'Media' && !str(r['Sponsor Key']) && nameOf[idOf(r)]; });
    rows.forEach(function (r) { if (!str(r.Sponsor).trim()) r.Sponsor = nameOf[idOf(r)]; });
    db.Sponsors = db.Sponsors || [];
    var byName = {}; db.Sponsors.forEach(function (s) { byName[norm(s.Name)] = s; });
    var used = [], groups = {}, order = [], touched = { 'Event Files': 1 };
    rows.forEach(function (r) {
      var nk = norm(r.Sponsor);
      if (!byName[nk]) { var k = nextKey('Sponsors', db.Sponsors, used); used.push(k); byName[nk] = { 'Sponsor Key': k, Name: cleanText(fileText(r.Sponsor)).slice(0, 80), Kind: 'Sponsor', School: '', Active: true, 'Event Types': '', 'Season From': '', 'Season To': '', When: '', 'Plays On': PLAYS_ON[1], Notes: 'Made from the Sponsor typed on its media files (2.46.0).', 'Updated At': '' }; db.Sponsors.push(byName[nk]); touched.Sponsors = 1; }
      var g = nk + '|' + idOf(r); if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r);  // bug-check: one file typed with two names is two ads
      r['Sponsor Key'] = str(byName[nk]['Sponsor Key']); r.Sponsor = str(byName[nk].Name);
    });
    var fkUsed = [];
    order.forEach(function (g) {
      var rs = groups[g], adKey = rs.map(function (r) { return str(r['File Key']); }).sort()[0];
      rs.forEach(function (r) { r['Ad Key'] = adKey; });
      if (!rs.some(function (r) { return !str(r['Event Key']); })) {
        var b = rs[0], k = nextKey('Event Files', db['Event Files'], fkUsed); fkUsed.push(k);
        var lib = eventFileRow({ key: k, year: str(b['School Year']), event: '', kind: 'Media', name: b.Name, link: b.Link, driveId: b['Drive ID'], now: str(b['Added At']), from: b });
        lib['Ad Key'] = adKey; db['Event Files'].push(lib);
      }
    });
    return Object.keys(touched);
  }

  /** Who Independent › Students lists: active students in the lowest grade or up. */
  function indEligible(M, st) { return !!(st && st.active && st.grade >= indClearing(M.settings).grade); }
  function clearedStudents(M) { return M.students.filter(function (st) { return clearedToFilm(M, st).ok; }); }
  /** The student a name on the sheet means: their sign-up name, or their app name, ignoring case and spaces. */
  /** 2.35.0 (R-37): names you told the app ("This is Ana R.") for names typed on the sign-up sheet: Settings › Sign-up Names (JSON name → student key). */
  var SIGNUP_NAMES_KEY = 'Sign-up Names';
  function signupNames(S) { var o = {}; try { var v = JSON.parse(str(S && S[SIGNUP_NAMES_KEY]) || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (k) { if (str(v[k])) o[norm(k).replace(/\s+/g, ' ')] = str(v[k]); }); } catch (e) { /* hand-typed */ } return o; }
  function studentByName(M, name) {
    var n = norm(name).replace(/\s+/g, ' '); if (!n) return null;
    var hit = M.students.filter(function (st) { return norm(signupNameOf(M, st)) === n; });  // 2.111.1 bug-check: the sheet's own names first
    if (hit.length !== 1) hit = M.students.filter(function (st) { return norm(st.name) === n; });
    if (hit.length !== 1) { var fn = fold(name); hit = M.students.filter(function (st) { return fold(signupName(st)) === fn; }); }  // 2.61.1: Jose Garcia finds José García
    if (hit.length !== 1) { var fl = fold(name); hit = M.students.filter(function (st) { return fold(legalName(st)) === fl; }); }  // 2.111.1 (2500): a name picked before the sheet used the name you schedule by
    if (hit.length === 1) return hit[0];
    // 2.35.0 (R-37): a name you told the app, only when no student goes by it, and only an active student (bug-check)
    var told = signupNames(M.settings)[n], ts = told ? M.studentByKey[told] : null;
    return ts && ts.active ? ts : null;
  }
  /** "WEHS", "WHS": the school's short name, from its campus name's initials (Setup › Field trips › Campuses). */
  function schoolShort(M, school) {
    var c = (M.db.Campuses || []).filter(function (x) { return str(x.School) === school; })[0];
    var init = c ? nameWords(c['Campus Name']).map(function (w) { return w.charAt(0); }).join('').toUpperCase() : '';
    return init.length >= 2 ? init : str(school);
  }
  /** 2.15.0: an independent game during the school day (from its call time, 30 minutes before the start, until the last bell):
   * the student leaves class on a field trip. A game with no time yet isn't one until it has one.
   * 2.16.0 (decision 487): that's the app's guess; Events › School Day Yes or No is yours and wins. */
  function indSchoolDayAuto(M, ev) {
    if (!ev || !ev.independent || !isDate(ev.date) || !isTime(ev.start) || !isSchoolDay(M, ev.date)) return false;
    var end = isTime(ev.end) && timeMin(ev.end) > timeMin(ev.start) ? timeMin(ev.end) : timeMin(ev.start) + gameLen(M, ev);
    return timeMin(ev.start) - gameCall(M, ev) < lastBell(M, ev.home) && end > firstBell(M, ev.home);  // 2.32.0 bug-check: a game over before the first bell isn't in school hours
  }
  /** 2.32.0: when the school day starts (the earliest bell), in minutes; 0 when there's no bell schedule. */
  function firstBell(M, school) {
    var all = 0, mine = 0;
    (M.db['Bell Schedule'] || []).forEach(function (b) {
      if (!isTime(b.Start)) return; var s = timeMin(b.Start);
      all = all ? Math.min(all, s) : s; if (school && str(b.School) === school) mine = mine ? Math.min(mine, s) : s;
    });
    return mine || all;
  }
  function indSchoolDay(M, ev) {
    if (!ev || !ev.independent || !isDate(ev.date)) return false;
    if (ev.schoolDayMark === 'Yes') return true;
    if (ev.schoolDayMark === 'No') return false;
    return indSchoolDayAuto(M, ev);
  }
  /** 2.16.0 (decisions 488, 489): the sheet's note on a school-day game (Independent › Setup › School-day games), and the
   * Leaving class? answers. Only the first puts the student on Files › Field trips; a blank leaves them off. */
  var SCHOOL_DAY_NOTE = 'School day: you leave class on a field trip. Check your class schedule, the venue and how you’ll get there before you sign up (it’s hard to change who goes once the form is in), then answer Leaving class? on the sheet';
  var LEAVING = ['Yes, field trip me', 'No, off period'];
  function schoolDayNote(M) { var v = str(M.settings['School Day Note']); return v || SCHOOL_DAY_NOTE; }
  function schoolDayNoteOn(M) { return str(M.settings['School Day Note Shown']) !== 'No'; }
  function leavingClass(su) { return !!su && norm(su.leaving) === norm(LEAVING[0]); }
  /** 2.47.0 (R-68): the drive between the two schools, in minutes (Independent › Setup › Sign-up sheet). Blank = 30. */
  var IND_DRIVE_KEY = 'Independent Drive Minutes', IND_DRIVE = 30;
  function indDriveMin(M) { var v = str(M.settings[IND_DRIVE_KEY]).trim(), x = v === '' ? null : num(v), n = x === null || !isFinite(x) ? NaN : Math.round(x); return isNaN(n) || n < 0 ? IND_DRIVE : Math.min(240, n); }  // bug-check: typed text ("30 min") is the default, not 0
  /** 2.47.0 (R-68, the owner's rule): two independent games one student holds on the same day (either order). null = fine.
   * - The same school (or the same venue): a doubleheader, fine. Only two games starting at the same time clash (two gyms at once).
   * - East and High: a clash when the later game's call time comes before the first game ends plus the drive.
   * - Where a game's school and venue aren't known: the old rule, call time to the end of each game overlapping.
   * Returns { kind: 'same' | 'drive', text } for the flag. */
  function indPairClash(M, a, b) {
    if (!a || !b || !a.startDT || !b.startDT) return null;
    if (b.startDT < a.startDT) { var t = a; a = b; b = t; }
    var endA = a.endDT || addMin(a.startDT, gameLen(M, a)), callB = addMin(b.startDT, -gameCall(M, b));
    var same = (a.home && b.home && a.home === b.home) || (norm(a.venue) && norm(a.venue) === norm(b.venue));
    var known = (a.home && b.home) || (norm(a.venue) && norm(b.venue));
    var simultaneous = { kind: 'same', text: 'also signed up for ' + b.name + ' at the same time' };
    if (same) return a.startDT === b.startDT ? simultaneous : null;
    if (!known) { var endB = b.endDT || addMin(b.startDT, gameLen(M, b)), callA = addMin(a.startDT, -gameCall(M, a)); return callA < endB && callB < endA ? simultaneous : null; }
    if (b.startDT < endA) return simultaneous;  // the games themselves overlap
    var drive = indDriveMin(M), gap = dtMin(callB) - dtMin(endA);
    if (gap >= drive) return null;
    var where = b.home ? ' at ' + b.home : b.venue ? ' at ' + b.venue : '';
    return { kind: 'drive', text: 'back to back with ' + b.name + where + ': not enough time to drive there (' + (gap >= 0 ? gap + ' min between the first game’s end and the call time; ' : 'the call time is before the first game ends; ') + 'the drive takes ' + drive + ')' };
  }
  var GAME_CALL = 30;
  /** 2.21.0 (decision 606): a game's call time is its sport's Work before (blank = 30 minutes), as Planned hours already use. */
  function gameCall(M, ev) { var t = ev && M.types[ev.type]; return t && t.before !== null && t.before !== undefined ? t.before : GAME_CALL; }
  /** 2.21.0 (decision 624): a game with no end time lasts its sport's Usual length (blank = 2 hours). */
  function gameLen(M, ev) { var t = ev && M.types[ev.type]; return t && t.length ? t.length : GAME_MINUTES; }
  /** The game is your two schools against each other. */
  function isCrosstown(M, ev) { return !!(ev && ev.away && crossSchoolOf(M, ev.away, ev.home)); }
  /** A crew event that overlaps the game, from the crew's call time to the end (decision 393). The game counts from 30 minutes before. */
  function crewClashOf(M, ev) {
    if (!ev || !isDate(ev.date)) return null;
    var gs = ev.startDT ? addMin(ev.startDT, -gameCall(M, ev)) : '', ge = ev.endDT || (ev.startDT ? addMin(ev.startDT, gameLen(M, ev)) : '');
    return M.events.filter(function (e) {
      if (e === ev || e.independent || e.cancelled || e.date !== ev.date) return false;
      var sh = e.shifts.filter(function (s) { return !s.cancelled && s.start && s.end; });
      if (!sh.length) return false;
      if (!gs) return true;  // no time yet: the same day counts
      return sh.some(function (s) { return s.start < ge && gs < s.end; });
    })[0] || null;
  }
  /** Independent › Games › Pick games (decisions 391, 392): each sport's games, its quota, and the picks the app suggests.
   * Returns [{ type, rule, groups: [{ label, school, games, offered, target }], crosstown: [games], suggest: [event keys] }]. */
  /** Substitutes waiting for you (Home, Independent › Overview); a sport set back to crew has none (2.25.1 bug-check, like the To-do). */
  function subsToConfirm(M) { return (M.signups || []).filter(function (s) { var ev = M.eventByKey[s.event]; return !s.to && s.replaces && !s.confirmed && ev && ev.independent && !s.old && !ev.old; }); }
  function pickPlan(M) {
    var today = dayOf(M.now), out = [];
    Object.keys(M.types).filter(function (t) { return M.types[t].independent; }).sort().forEach(function (type) {
      var rule = M.types[type], games = M.events.filter(function (e) { return e.type === type; });
      var cross = rule.crosstown ? games.filter(function (e) { return isCrosstown(M, e); }) : [], rest = games.filter(function (e) { return cross.indexOf(e) < 0; }); // 2.25.1 bug-check: Crosstown Game unticked = an ordinary home game in its school's group
      var keys = rule.coverPer === 'Total' ? [''] : (M.db.Lists || []).map(function (l) { return str(l.Schools); }).filter(Boolean);
      rest.forEach(function (e) { if (rule.coverPer !== 'Total' && keys.indexOf(e.home) < 0) keys.push(e.home); });
      var suggest = [];
      var groups = keys.map(function (k) {
        var g = rest.filter(function (e) { return rule.coverPer === 'Total' || e.home === k; });
        var offered = g.filter(function (e) { return e.offered && !e.cancelled; }).length, need = Math.max(0, rule.cover - offered);
        // Spread over the season: games still to come, not cancelled, not at a crew event's time, not offered yet.
        var pool = g.filter(function (e) { return !e.offered && !e.cancelled && isDate(e.date) && e.date >= today && !crewClashOf(M, e); });
        if (need && pool.length) {
          var n = Math.min(need, pool.length);
          for (var i = 0; i < n; i++) suggest.push(pool[Math.min(pool.length - 1, Math.floor((i + 0.5) * pool.length / n))].key);
        }
        return { label: rule.coverPer === 'Total' ? 'All' : (k || 'District'), school: k, games: g, offered: offered, target: rule.cover };
      }).filter(function (g) { return g.games.length || g.school; });
      if (rule.crosstown) cross.forEach(function (e) { if (!e.offered && !e.cancelled && isDate(e.date) && e.date >= today && !crewClashOf(M, e)) suggest.push(e.key); });
      if (!rule.cover) suggest = [];
      out.push({ type: type, rule: rule, groups: groups, crosstown: cross, suggest: suggest.filter(function (k, i, a) { return a.indexOf(k) === i; }) });
    });
    return out;
  }
  function pickFamilies(plan) {
    var by = {}, out = [];
    (plan || []).forEach(function (p) { var name = byEventSport(p.type).sport, key = norm(name); if (!by[key]) { by[key] = { name: name, key: key, types: [] }; out.push(by[key]); } by[key].types.push(p); });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  function pickQuota(p) {
    if (!p.rule.cover) return 'No picks suggested';
    return p.groups.map(function (g) { return g.label + ' ' + g.offered + ' of ' + g.target; }).concat(p.rule.crosstown && p.crosstown.length ? ['Crosstown ' + (p.crosstown.some(function (e) { return e.offered; }) ? 'offered' : 'not yet')] : []).join(' · ');
  }
  function pickFewer(M, eventKey) {
    var ev = M.eventByKey[eventKey]; if (!ev || !ev.independent || ev.offered || ev.cancelled) return null;
    var p = pickPlan(M).filter(function (x) { return x.type === ev.type; })[0]; if (!p || p.crosstown.indexOf(ev) >= 0) return null;
    var g = p.groups.filter(function (x) { return x.games.indexOf(ev) >= 0; })[0]; if (!g || g.offered >= g.target) return null;
    if (!g.games.some(function (e) { return p.suggest.indexOf(e.key) >= 0; })) return null;
    var per = p.rule.coverPer === 'Total' ? 'in all' : 'at each school';
    return { type: p.type, event: ev.key, cover: p.rule.cover, n: g.offered,
      text: 'You took a game off. ' + p.type + ' still wants ' + plural(p.rule.cover, 'game') + ' ' + per + ', so the app suggests another one.',
      btn: 'Want fewer? Make it ' + g.offered + ' ' + per };
  }
  /** The schedule page students check for this game (Independent › Setup › Calendar links). */
  function scheduleLinkFor(M, type, school) {
    var ls = scheduleLinks(M.db).filter(function (l) { return l.page; });
    var hit = ls.filter(function (l) { return l.type === type && l.school === school; })[0] || ls.filter(function (l) { return l.type === type && !l.school; })[0] || ls.filter(function (l) { return !l.type && (!l.school || l.school === school); })[0];
    return hit ? hit.page : '';
  }
  var SIGNUP_HEADERS = ['Date', 'Day', 'Start', 'School', 'Sport', 'Opponent', 'Venue', 'Notes', 'Schedule link', 'Sign up', 'Status', 'Footage folder', 'Game Key', 'Leaving class?'];  // 2.16.0: N, school-day games only
  /** The sign-up sheet's rows (decision 356): every offered game this school year, by date. folderUrl(ev) gives the footage folder link. */
  function signupSheetRows(M, folderUrl) {
    return M.events.filter(function (e) { return e.independent && e.offered; }).map(function (e) {
      var su = e.signup, notes = [indSchoolDay(M, e) && schoolDayNoteOn(M) ? schoolDayNote(M) : '', isCrosstown(M, e) ? 'Crosstown' : ''].filter(Boolean).join(' ');  // never your event notes: the sheet is shared with students (decision 445)
      var school = indSchoolDay(M, e);
      var status = e.cancelled ? 'Cancelled, don’t go' : !isDate(e.date) ? 'Date to be confirmed' : e.tentative ? 'To be confirmed' : !isTime(e.start) ? 'Time to be confirmed' : su ? 'Taken' : 'Open';
      return { key: e.key, cancelled: e.cancelled, type: e.type, schoolDay: school, sort: gameAt(e), values: [e.date, isDate(e.date) ? fmtDate(e.date).split(' ')[0] : '', isTime(e.start) ? fmtTime(e.start) : 'TBA', schoolShort(M, e.home), e.type, e.away, e.venue, notes,
        scheduleLinkFor(M, e.type, e.home), su ? su.name : '', status, folderUrl ? folderUrl(e) : '', e.key, school ? (su && su.leaving) || '' : ''] };  // N: Leaving class? (2.16.0), the student's answer
    });
  }
  /** 2.15.0 (your change): the sheet's layout, one table per sport like Independent › Overview. A title row, then for each
   * sport: its name row, the column names, its games by date, a blank row. kept = rows already on the sheet for a game you
   * stopped offering that has a name on it ({ key, values }, struck through). Each row: { kind: title|sport|head|game|blank,
   * key, values (13), cancelled, schoolDay, gone }. */
  function signupSheetLayout(M, want, kept) {
    var W = SIGNUP_HEADERS.length, blank = function () { var a = []; for (var i = 0; i < W; i++) a.push(''); return a; };
    var by = {}, order = [];
    want.concat((kept || []).map(function (k) { return { key: k.key, gone: true, cancelled: true, type: str(k.values[4]), values: k.values.slice(0, 10).concat(['Not offered any more']).concat(k.values.slice(11, W)) }; }))
      .forEach(function (r) { var t = r.type || str(r.values[4]) || 'Other'; if (!by[t]) { by[t] = []; order.push(t); } by[t].push(r); });
    order.sort();
    var title = blank(); title[0] = 'PiRaiders Independent Filming ' + M.year + ': pick your name in Sign up.' + (schoolDayNoteOn(M) ? ' On a school-day game you leave class on a field trip: check your schedule first, and answer Leaving class? (blank = no field trip).' : '');
    var eqUrl = str((M.settings || {})['Equipment Form URL: ' + M.year]);  // 2.31.0 (decision 936): one link to remember
    if (str((M.settings || {})['Footage Folder ID']) && dropMakeOn(M.settings)) title[0] += ' Drop your files in the folder linked on your row. Don’t make new folders.';  // R-156 part 1 (3224): one line (before the link, which stays last)
    if (/^https:\/\/\S+$/.test(eqUrl)) title[0] += ' Camera checkout, SD card offload and return: the equipment form, ' + eqUrl;
    var out = [{ kind: 'title', key: '', values: title }, { kind: 'blank', key: '', values: blank() }];
    order.forEach(function (t) {
      var at = function (r) { return r.sort || (str(r.values[0]).slice(0, 10) + 'T' + (parseTimeText(str(r.values[2]), true) || '00:00')); };  // by date and time, not by the time's text
      var rows = by[t].sort(function (a, b) { return at(a).localeCompare(at(b)); });
      var open = rows.filter(function (r) { return !r.cancelled && !r.gone && !r.values[9]; }).length;
      var head = blank(); head[0] = t; head[1] = plural(rows.filter(function (r) { return !r.gone; }).length, 'game') + (open ? ', ' + open + ' open' : '');
      out.push({ kind: 'sport', key: '', values: head });
      out.push({ kind: 'head', key: '', values: SIGNUP_HEADERS.slice() });
      rows.forEach(function (r) { var v = r.values.slice(0, W).map(function (x) { return x === undefined || x === null ? '' : x; }); while (v.length < W) v.push(''); out.push({ kind: 'game', key: r.key, values: v, cancelled: !!r.cancelled, schoolDay: !!r.schoolDay, gone: !!r.gone }); });
      out.push({ kind: 'blank', key: '', values: blank() });
    });
    return out;
  }
  /** What a row of the sheet is, from its cells (to tell whether the layout changed). */
  function signupRowSig(row, i) {
    var k = str(row[12]); if (k && k !== 'Game Key') return 'g:' + k;
    var a = str(row[0]); if (!a) return 'b';
    if (a === 'Date' && str(row[9]) === 'Sign up') return 'h';
    if (i === 0) return 't';
    return 's:' + a;
  }
  /** Q-098: a sheet row is really the game its Game Key (M) names: its Sport (E) is the game's, and its Date (A, as YYYY-MM-DD) or
   * its Opponent (F) is too (a date changed in the app since the last write keeps its opponent). A row an update stopped part-way
   * (or two updates at once) left with one game's columns and another's Game Key isn't, nor a column-names row with a Game Key.
   * A Game Key the app doesn't know is left to readSignups (it skips it). */
  function signupRowFits(M, row) {
    var ev = M.eventByKey[str(row[12]).trim()]; if (!ev) return true;
    if (str(row[0]) === 'Date' || str(row[9]) === 'Sign up') return false;
    if (norm(htmlDecode(row[4])).trim() !== norm(htmlDecode(ev.type)).trim()) return false;  // Q-099 review: the sheet's "Track &amp; Field" is a renamed Track & Field
    return str(row[0]).slice(0, 10) === str(ev.date) || norm(row[5]).trim() === norm(ev.away).trim();
  }
  /** The footage folder's name (decision 361, your change): "260904 - WEHS Volleyball vs Sachse - Ava Rivera". 2.22.0 (decision 643): the parts you tick
   * (Independent › Setup › Sign-up sheet; Settings › Footage Folder Parts; blank = all five). parts: an override, for footageRename. */
  var FOOTAGE_PARTS = [['date', 'Date'], ['school', 'School'], ['sport', 'Sport'], ['opponent', 'Opponent'], ['student', 'Student']];
  function footageParts(S) {
    var v = norm(str(S && S['Footage Folder Parts'])); if (!v) return FOOTAGE_PARTS.map(function (p) { return p[0]; });
    var got = FOOTAGE_PARTS.filter(function (p) { return (' ' + v.replace(/[,;]/g, ' ') + ' ').indexOf(' ' + p[0] + ' ') >= 0; }).map(function (p) { return p[0]; });
    return got.length ? got : ['date', 'sport'];  // never an empty name
  }
  /** 2.95.3 (R-119 #9, 2456): why the sign-up sheet's Footage folder column is empty, once the sheet is made: the folder isn't set
   * (Settings › Independent › Sign-up sheet › Footage folder blank) or the hourly read couldn't open it (FOOTAGE_PROBLEM_KEY, written by
   * signupSyncNow_ and cleared when it opens again). null when neither. { why: 'unset' | 'blocked', text, at }. */
  var FOOTAGE_PROBLEM_KEY = 'Footage Folder Problem';
  function footageFolderNote(S, sheetMade) {
    if (!sheetMade) return null;
    if (!str(S && S['Footage Folder ID']).trim()) return { why: 'unset', at: '', text: 'The footage folder isn’t set, so no game gets a footage folder and the sign-up sheet’s Footage folder column stays empty. Paste the folder’s link in Settings › Independent › Sign-up sheet › Footage folder.' };
    var p = str(S[FOOTAGE_PROBLEM_KEY]).trim(); if (!p) return null;
    var at = isDT(p.slice(0, 16)) ? p.slice(0, 16) : '';
    return { why: 'blocked', at: at, text: 'Your footage folder couldn’t be opened' + (at ? ' (' + fmtDate(at.slice(0, 10)) + ' ' + fmtTime(at.slice(11, 16)) + ')' : '') + ', so no new footage folders are made. It was moved to the trash, or this account lost access: paste the folder’s link again in Settings › Independent › Sign-up sheet › Footage folder.' };
  }
  function footageFolderName(M, ev, parts) {
    var p = parts || footageParts(M.settings), on = function (k) { return p.indexOf(k) >= 0; };
    var d = on('date') && isDate(ev.date) ? ev.date.slice(2).replace(/-/g, '') : '';
    var game = [on('school') ? schoolShort(M, ev.home) : '', on('sport') ? ev.type : ''].filter(Boolean).join(' ') + (on('opponent') && ev.away ? ' vs ' + ev.away : '');
    var name = cleanText([d, game.trim(), on('student') && ev.signup ? ev.signup.name : ''].filter(Boolean).join(' - ')).replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
    return name || cleanText(ev.type || 'Game');
  }
  /** The name an existing folder should get now, or '' to keep its name (643): a folder already made keeps its name when you
   * change the parts, and still follows its game and sign-up (a new student, a new date or opponent renames it, with today's parts). */
  function footageRename(M, ev, current) {
    var want = footageFolderName(M, ev), named = footageParts(M.settings).indexOf('student') >= 0 && ev.signup; current = str(current);
    if (!current || current === want) return '';
    for (var mask = 1; mask < 32; mask++) {
      var parts = FOOTAGE_PARTS.filter(function (p, i) { return mask & (1 << i); }).map(function (p) { return p[0]; });
      if (named && parts.indexOf('student') < 0) continue;  // you name folders by student and someone signed up: a folder without the name follows the sign-up
      if (footageFolderName(M, ev, parts) === current) return '';  // the same game and sign-up under other parts: keep it
    }
    return want;
  }
  /** What the sheet's Sign up column changed (decisions 357, 394). sheet: { eventKey: name }; leave: { eventKey: Leaving class? } (2.16.0).
   * Returns { puts: [Signups rows], ends: [{ key, to }], leaves: [{ key, value }], lines: [text] }. */
  /** 2.17.2 (bug-check): who holds a game while substitutes wait. Back through unconfirmed substitutes to the first student, or the last one you confirmed. */
  function signupHolder(M, su) {
    for (var i = 0; i < 20 && su && su.replaces && !su.confirmed && M.signupByKey[su.replaces]; i++) su = M.signupByKey[su.replaces];
    return su;
  }
  /** 2.49.1 (bug-check): the sign-up that holds each game now, one per game: every current row taken back through signupHolder, so a
   * substitute waiting for you to confirm doesn't get the game's count or planned hours (the first student still holds it). */
  function heldSignups(M) {
    if (M._held) return M._held;
    var out = [], seen = {};
    (M.signups || []).forEach(function (s) {
      if (s.to) return; var h = signupHolder(M, s); if (!h) return;
      var k = h.key || (h.event + '|' + (h.student || h.name)); if (seen[k]) return; seen[k] = 1; out.push(h);
    });
    M._held = out; return out;
  }
  /** 2.33.0 (R-39): who has a game, as Independent › Games shows it on each game. A student by their short name ("Ana R."), a name on
   * the sheet that isn't a student by its first word and last initial; never a full last name. state: taken, sub (a substitute waiting
   * for you to confirm: name is who holds it, sub who asked), open, none (not offered), cancelled. */
  /** A sign-up's short name ("Ana R."): the student's, or a name typed on the sheet as its first word and last initial. Never a full last name. */
  function signupShort(M, s) {
    var st = s && M.studentByKey[s.student]; if (st) return weeklyName(st);
    // QA: a name typed on the sheet may be "Last, First", one word, or an email or phone: never shown whole.
    var t = str(s && s.name); if (t.indexOf(',') > 0) t = t.split(',').slice(1).join(' ') + ' ' + t.split(',')[0];
    var w = t.split(/\s+/).filter(function (x) { return x && !/[@\d]/.test(x) && /[A-Za-z\u00C0-\u024F]/.test(x); });
    // B-03 (backlog): "Jr.", "Sr.", "II"… after the last name aren't the last name ("Hector Alvarez Jr." is Hector A.).
    var ns = w.filter(function (x) { return !/^(jr|sr|ii|iii|iv)\.?$/i.test(x); }); if (ns.length) w = ns;  // bug-check: "Hector Alvarez, Jr." too
    // B-03: one word may be a last name, so only its initial shows (decision 2600).
    return !w.length ? 'Someone' : w.length > 1 ? w[0] + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.' : w[0].charAt(0).toUpperCase() + '.';
  }
  /** Q-031: the name a screen shows for a sign-up: a student's app name, short ("Raven D.", signupShort), never what the sheet holds
   * for them (a legal first name, a full last name); a name that isn't one of the students as the sheet has it, so he can see what was typed. */
  function signupShown(M, s) {
    return s && M.studentByKey[s.student] ? signupShort(M, s) : str(s && s.name);
  }
  function gameWho(M, ev) {
    if (!ev || !ev.independent) return null;
    var nm = function (s) { return signupShort(M, s); };
    var su = ev.signup;
    if (!su) return { state: ev.cancelled ? 'cancelled' : ev.offered ? 'open' : 'none', name: '', sub: '', known: false, text: ev.cancelled ? 'Cancelled' : ev.offered ? 'Open' : 'Not offered' };
    var h = signupHolder(M, su), waiting = h !== su;
    return { state: waiting ? 'sub' : 'taken', name: nm(h), sub: waiting ? nm(su) : '', known: !!M.studentByKey[h.student],
      text: nm(h) + (waiting ? ' (substitute ' + nm(su) + ' to confirm)' : '') };
  }
  /* 2.33.0 (R-40): tell students about games you just offered. A To-do item names the offered, upcoming games students haven't been
   * told about; ticking it (or copying or emailing the message from it) records which games were told, in that To-do Log row's Notes. */
  var NEWG_PREFIX = 'NEWG-';
  function newGamesTold(M, db) {
    var told = {};
    ((db || M.db)['To-do Log'] || []).forEach(function (r) {
      if (str(r['School Year']) !== M.year || str(r.Item).indexOf(NEWG_PREFIX) !== 0) return;
      str(r.Notes).split(',').forEach(function (k) { k = k.trim(); if (k) told[k] = 1; });
    });
    return told;
  }
  /** { games, keys, item, sheet (the year's sign-up sheet exists), first (nothing told yet this year) }. Only once the sign-up sheet exists:
   * students sign up there. */
  function newGames(M, db) {
    var told = newGamesTold(M, db), today = dayOf(M.now), sheet = !!str(M.settings[signupKey(M.year)]);
    var games = M.events.filter(function (e) { return e.independent && e.offered && !e.cancelled && !e.old && isDate(e.date) && (e.startDT || e.date + 'T23:59') > M.now && !told[e.key]; })  // QA: a game that already started today isn't news
      .sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
    var keys = games.map(function (e) { return e.key; });
    return { games: games, keys: keys, sheet: sheet, first: !Object.keys(told).length, item: keys.length ? NEWG_PREFIX + hashText(keys.join(',')).slice(0, 10) : '' };
  }
  function newGamesTitle(n, first) { return first ? (n === 1 ? 'Tell students about the game on the sign-up sheet' : 'Tell students about the ' + plural(n, 'game') + ' on the sign-up sheet') : 'Tell students about ' + plural(n, 'new game') + ' to sign up for'; }
  /** The message: one line per game, the sign-up sheet's link. Every value through htmlEsc. */
  function newGamesBody(M, games) {
    var id = str(M.settings[signupKey(M.year)]), url = id && !/^demo-/.test(id) ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '';  // the preview's pretend sheet has no link
    var line = function (e) { return [fmtDate(e.date) + (e.tentative ? ' (date to be confirmed)' : ''), e.type, e.name, isTime(e.start) ? fmtTime(e.start) : 'time to be confirmed', e.venue ? 'at ' + e.venue : ''].filter(Boolean).join(' · '); };
    var lines = games.map(line);
    return { label: 'list of games', url: url,
      html: '<ul style="margin:0 0 12px;padding-left:20px">' + lines.map(function (l) { return '<li style="margin:0 0 4px">' + htmlEsc(l) + '</li>'; }).join('') + '</ul>' + (url ? '<p style="margin:0 0 12px">Sign-up sheet: ' + htmlEsc(url) + '</p>' : ''),
      text: lines.map(function (l) { return '• ' + l; }).join('\n') + (url ? '\n\nSign-up sheet: ' + url : '') };
  }
  /* Q-035 (his Keep on all 8 marks, Dec 3, 2026): Independent › Games › Ask for filmers…: ONE email about every open game still to come,
   * to the students cleared to film (the sign-up sheet's share list): school emails on Bcc, him in To, only on his press of Send. The page
   * sends student keys and gets counts; the server finds the addresses. Each send is one Messages row (Purpose FILMERS_PURPOSE), read back
   * beside the button as "Asked 12 filmers · Dec 3". No "It's covered" email and no reminder (rows 7 and 8). */
  var FILMERS_PURPOSE = 'Ask for filmers';
  /** The games the email can list: the sign-up sheet's Open rows (offered, a date and a time, not to be confirmed, not cancelled, nobody
   * on it) that haven't started, soonest first. */
  function filmersGames(M) {
    var now = str(M.now).slice(0, 16);
    return M.events.filter(function (e) { return e.independent && e.offered && !e.cancelled && !e.old && !e.tentative && isDate(e.date) && isTime(e.start) && !e.signup && (e.startDT || e.date + 'T23:59') > now; })
      .sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
  }
  /** Who to ask (row 3): every student cleared to film, A to Z: { key, name, school (a school email on file, by the sign-up sheet's rule;
   * never the address), also: [dates of the listed games they already hold another game on] } (the window says "also films Jan 8"). */
  function filmersList(M, games) {
    var dates = {}, held = {}, dom = contactDomain(M.settings);
    (games || []).forEach(function (e) { dates[e.date] = 1; });
    heldSignups(M).forEach(function (s) {
      var ev = M.eventByKey[s.event]; if (!ev || !ev.independent || ev.cancelled || !s.student || !dates[ev.date]) return;
      var a = held[s.student] = held[s.student] || []; if (a.indexOf(ev.date) < 0) a.push(ev.date);
    });
    return clearedStudents(M).map(function (st) { return { key: st.key, name: st.name, school: signupShareList([st], dom).emails.length > 0, also: (held[st.key] || []).sort() }; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
  }
  /** The email's default words (row 5): each game's date, time, school, sport and opponent, "school day: you'd leave class" on a school-day
   * game, then the sign-up sheet's link. It never names a student. → { subject, text } */
  function filmersEmail(M, games) {
    var id = str(M.settings[signupKey(M.year)]), url = id && !/^demo-/.test(id) ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '', n = (games || []).length;
    var line = function (e) { return '• ' + [fmtDate(e.date), fmtTime(e.start), schoolShort(M, e.home), e.type + (e.away ? ' vs ' + e.away : '')].filter(Boolean).join(' · ') + (indSchoolDay(M, e) ? ' (school day: you’d leave class)' : ''); };
    return { subject: n === 1 ? 'An independent game needs a filmer: ' + fmtDate(games[0].date) : 'Independent games that need a filmer',
      text: ['Hi all,', n === 1 ? 'This independent game still needs a filmer:' : 'These independent games still need a filmer:', (games || []).map(line).join('\n'),
        'Want one? Put your name on its row on the sign-up sheet' + (url ? ': ' + url : '.'), 'The first name on a row gets the game.', 'Thanks!'].join('\n\n') };
  }
  /** The Messages row's Notes (never an address): the games it listed and how many students it went to. */
  function filmersNote(gameKeys, sent) { return 'games:' + (gameKeys || []).join(',') + ' · sent:' + (num(sent) || 0); }
  function filmersNoteRead(notes) { var m = /^games:(\S*) · sent:(\d+)/.exec(str(notes)); return m ? { games: m[1] ? m[1].split(',') : [], sent: +m[2] } : null; }
  /** This school year's Ask for filmers emails, newest first: [{ key, at, sent, games }]. */
  function filmersSends(M) {
    var out = [];
    ((M.db && M.db.Messages) || []).forEach(function (r) {
      if (str(r.Purpose) !== FILMERS_PURPOSE || str(r.Action) !== 'Emailed' || (str(r['School Year']) && str(r['School Year']) !== M.year)) return;
      var n = filmersNoteRead(r.Notes); if (!n) return;
      out.push({ key: str(r['Message Key']), at: str(r['Sent At']).slice(0, 16), sent: n.sent, games: n.games });
    });
    return out.sort(function (a, b) { return b.at.localeCompare(a.at); });
  }
  /** "Asked 12 filmers · Dec 3" (row 6), or ''. */
  function filmersSentText(M) { var s = filmersSends(M)[0]; return s ? 'Asked ' + plural(s.sent, 'filmer') + ' · ' + fmtDate(s.at, { weekday: false }) : ''; }
  function readSignups(M, sheet, now, keyMax, leave) {
    leave = leave || {};
    var puts = [], ends = [], lines = [], clear = [], restore = [], used = ((M.db && M.db.Signups) || []).map(function (r) { return { 'Signup Key': str(r['Signup Key']) }; }).concat(keyMax ? [{ 'Signup Key': keyMax }] : []);  // every year's keys
    now = str(now).slice(0, 16);
    // 2.16.0 bug-check: Leaving class? counts only on a school-day game, and only from the student whose name is on the row.
    // A new student (a substitute, or a name after a cleared one) doesn't inherit the last answer: it's cleared on the sheet (clear).
    // 2.25.1 bug-check: an answer goes only when the game is surely not in school hours (School Day No, a weekend or holiday, cancelled).
    // A time set to TBA or a bell schedule edit only pauses it: kept, and it counts again when the game is a school day (fieldTrips checks).
    var firmNo = function (ev) { return !ev || !ev.independent || ev.cancelled || ev.schoolDayMark === 'No' || (ev.schoolDayMark !== 'Yes' && !isSchoolDay(M, ev.date)); };
    var ans = function (ek) { var ev = M.eventByKey[ek]; return ev && !firmNo(ev) ? str(leave[ek]) : ''; };
    var lastAns = function (ek) { var l = M.signups.filter(function (x) { return x.event === ek; }); return l.length ? l[l.length - 1].leaving : ''; };
    Object.keys(leave).forEach(function (ek) { var ev = M.eventByKey[ek]; if (ev && str(leave[ek]) && firmNo(ev)) clear.push(ek); });  // surely not a school day (any more): the sheet's answer goes
    Object.keys(sheet || {}).forEach(function (ek) {
      var ev = M.eventByKey[ek]; if (!ev || !ev.independent) return;
      var name = str(sheet[ek]).replace(/\s+/g, ' ').trim(), cur = ev.signup;
      if (cur && norm(cur.name) === norm(name)) return;
      if (cur && cur.student && signupFromOld(cur) && (studentByName(M, name) || {}).key === cur.student) return;  // 2.41.0 (R-59): the old data's name, picked from the dropdown or filled in, is the same sign-up
      if (name && (!ev.offered || ev.cancelled)) { lines.push(name + ' picked ' + ev.name + ', which ' + (ev.cancelled ? 'is cancelled' : 'isn’t offered') + ': not recorded.'); return; }  // a struck-through row (2.14.0 bug-check)
      if (cur) { ends.push({ key: cur.key, to: now }); if (!name) lines.push(cur.name + ' came off ' + ev.name + '.'); }
      if (!name) { if (cur && ans(ek) && clear.indexOf(ek) < 0) clear.push(ek); return; }  // only when a name was taken off: an answer before the name stays (re-check)
      var st = studentByName(M, name), key = nextKey('Signups', used); used.push({ 'Signup Key': key });
      // A substitute is another student taking over. A name fixed on the sheet (the same student, or a name that wasn't a student) is a correction.
      var sub = !!(cur && cur.student && (!st || st.key !== cur.student)), hold = cur ? signupHolder(M, cur) : null, back = !!(sub && st && hold && hold !== cur && hold.student === st.key);  // the first student taking it back
      var mine = ans(ek);
      if ((sub || !cur) && mine && mine === lastAns(ek)) { mine = ''; if (clear.indexOf(ek) < 0) clear.push(ek); }  // the last student's answer, not theirs
      if (back && !mine && hold.leaving) { mine = hold.leaving; if (!str(leave[ek])) restore.push({ event: ek, value: mine }); }  // verification: the first student taking the game back keeps their own answer; 2.32.0 bug-check: and it goes back on the sheet (or the next sync would read it as blank)
      puts.push({ 'Signup Key': key, 'School Year': M.year, 'Event Key': ek, 'Student Key': st ? st.key : '', Name: name, From: now, To: '',
        'Game At': cur && !sub ? cur.gameAt : ev.date + (isTime(ev.start) ? 'T' + normTime(ev.start) : ''), Replaces: back ? str(hold.replaces) : sub ? hold.key : cur ? cur.replaces : '', Confirmed: back ? !!hold.confirmed || !hold.replaces : !sub && cur ? cur.confirmed : false,  // bug-check: a substitute replaces whoever holds the game
        'Leaving Class': mine, Notes: cur && !sub ? 'Name corrected from ' + cur.name : '' });
      lines.push(sub ? name + ' took over ' + ev.name + ' from ' + cur.name + '.' : cur ? cur.name + ' is now ' + name + ' on ' + ev.name + '.' : name + ' signed up for ' + ev.name + '.');
    });
    // 2.16.0 (decision 489): Leaving class? changed on a row whose name didn't.
    var leaves = [];
    Object.keys(leave).forEach(function (ek) {
      var ev = M.eventByKey[ek], cur = ev && ev.signup; if (!cur || puts.some(function (p) { return p['Event Key'] === ek; })) return;
      if (ans(ek) !== cur.leaving) { leaves.push({ key: cur.key, value: ans(ek) }); lines.push(cur.name + ' answered Leaving class? on ' + ev.name + ': ' + (ans(ek) || 'blank') + '.'); }
    });
    return { puts: puts, ends: ends, leaves: leaves, clear: clear, restore: restore, lines: lines.map(function (l) { return l.replace(/\.\.$/, ".").replace(/\.\. /g, ". "); }) };  // "from Nix O.." reads "from Nix O."
  }
  /** The sign-up sheet is one per school year: Settings › "Signup Sheet ID: 2026-2027" and "Signup Sheet Updated: 2026-2027". */
  function signupKey(year) { return 'Signup Sheet ID: ' + year; }
  function signupReadKey(year) { return 'Signup Sheet Updated: ' + year; }
  /** Where the game is now (YYYY-MM-DDTHH:MM, or the date alone). */
  function gameAt(ev) { return ev.date + (isTime(ev.start) ? 'T' + normTime(ev.start) : ''); }

  /* ---- 2.110.0 (R-125 part 1, decisions 2693–2701, 2713–): Schools: each school's mascot and Daktronics Shorthand (the scoreboard's logo
   * code), and the page the scoreboard operators hold. The Schools tab (every year, not per year) starts with his 21 rows (Nov 13) in his
   * order and spelling. Codes and mascots are only ever typed by him: nothing here makes one up or rewrites his spelling. */
  var SCHOOL_SEED = [['Hebron', 'Hawks', 'HEB'], ['Irving', 'Tigers', 'IRV'], ['Flowermound', 'Jaguars', 'FM', 'Flower Mound'], ['Lakeview Centennial', 'Patriots', 'LVC'],
    ['McKinney North', 'Bulldogs', 'MKN'], ['McKinney Boyd', 'Broncos', 'MKB'], ['Naaman Forest', 'Rangers', 'NF'], ['North Garland', 'Raiders', 'NG'],
    ['Richardson Berkner', 'Rams', 'RB'], ['Rowlett', 'Eagles', 'ROW'], ['Royse City', 'Bulldogs', 'RCHS'], ['Sachse', 'Mustangs', 'SAC'], ['South Garland', 'Titans', 'SG'],
    ['J.J. Pearce', 'Mustangs', 'JJP', 'Pearce; JJ Pearce'], ['Garland', 'Owls', 'GAR'], ['Grand Prairie', 'Gophers', 'GP'], ['Wylie East', 'Raiders', 'WEHS', 'East'],
    ['Wylie High', 'Pirates', 'WHS', 'High'], ['Princeton', 'Panthers', 'PRNC'], ['Richardson', 'Eagles', 'RICH'], ['Mesquite Horn', 'Jaguars', 'MH']];
  var SCHOOL_TEXT_MAX = 60;
  /** Q-023 part 1 (row 8): a colour as #RRGGBB however he types or pastes it (#c8102e, C8102E, #fff); anything else is no colour (''). */
  function colourHex(v) {
    var t = typeof v === 'string' ? v.trim().replace(/^#/, '') : '';
    if (/^[0-9a-f]{3}$/i.test(t)) t = t.charAt(0) + t.charAt(0) + t.charAt(1) + t.charAt(1) + t.charAt(2) + t.charAt(2);
    return /^[0-9a-f]{6}$/i.test(t) ? '#' + t.toUpperCase() : '';
  }
  /** A school's colours that are set, primary first (a secondary alone still shows). */
  function schoolColours(s) { return [s && s.primary, s && s.secondary].filter(function (c) { return !!colourHex(c); }).map(colourHex); }
  /** A Schools row. */
  function schoolRow(o) {
    o = o || {};
    return { 'School Key': str(o.key), School: cleanText(str(o.school).replace(/\s+/g, ' ')).slice(0, SCHOOL_TEXT_MAX), Mascot: cleanText(str(o.mascot).replace(/\s+/g, ' ')).slice(0, SCHOOL_TEXT_MAX),
      Shorthand: cleanText(str(o.code).replace(/\s+/g, ' ')).slice(0, 12), 'Also Called': str(o.also), 'Logo Drive ID': '', 'Logo Link': '', 'Logo Source': '', 'Logo Found': '', 'Logo Check': '', 'Girls Logo': '', 'Primary Colour': colourHex(o.primary), 'Secondary Colour': colourHex(o.secondary), Active: o.active === false ? false : true,
      Notes: str(o.notes), 'Updated At': str(o.now).slice(0, 16) };
  }
  /** His 21 rows, once: only into an empty Schools tab (a tab with rows is left alone, so nothing is ever seeded twice). */
  function schoolsSeed(db, now) {
    if ((db.Schools || []).some(function (r) { return str(r.School) || str(r['School Key']); })) return [];
    db.Schools = SCHOOL_SEED.map(function (s, i) { return schoolRow({ key: 'SC' + pad(i + 1, 4), school: s[0], mascot: s[1], code: s[2], also: s[3] || '', now: now }); });
    return ['Schools'];
  }
  /** One spelling for matching: case, dots, apostrophes and spaces don't count (2696). Never shown. */
  function schoolNorm(v) { return str(v).toLowerCase().replace(/[.'’`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ''); }
  /** A name's spellings for matching: as typed, and without a trailing "School", "High School" or "HS" ("Wylie High School" is Wylie High;
   * "Garland HS" is Garland). Only whole names: nothing is cut from the front or the middle. */
  function schoolSpellings(v) {
    var t = str(v).toLowerCase().replace(/[.'’`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(), out = [];
    [t, t.replace(/\s+school$/, ''), t.replace(/\s+(high\s+school|hs)$/, '')].forEach(function (x) { x = x.replace(/\s+/g, ''); if (x && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function schoolAlso(v) { return str(v).split(/\s*[;\n]\s*/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function schoolList(db) {
    return (db.Schools || []).filter(function (r) { return str(r['School Key']) && str(r.School); }).map(function (r, i) {
      return { key: str(r['School Key']), name: str(r.School), mascot: str(r.Mascot), code: str(r.Shorthand), also: schoolAlso(r['Also Called']), active: boolOr(r.Active, true),
        notes: str(r.Notes), logoId: str(r['Logo Drive ID']), logoLink: str(r['Logo Link']), logoSource: str(r['Logo Source']), logoFound: str(r['Logo Found']), logoCheck: str(r['Logo Check']), girlsLogo: str(r['Girls Logo']).trim(), primary: colourHex(r['Primary Colour']), secondary: colourHex(r['Secondary Colour']), order: i, row: r };  // R-172: the finder's three
    }).map(function (s) { s.aside = schoolAside(s); return s; });
  }
  /** Your own answer on a row, kept at the front of its Notes, so no new column: "Is a school" or "Not a school" ('' = never asked). */
  var SCHOOL_IS = 'Is a school', SCHOOL_NOT = 'Not a school';
  function schoolAnswer(notes) { var m = /^(is|not) a school(?=$|\.)/i.exec(str(notes)); return !m ? '' : m[1].toLowerCase() === 'is' ? 'yes' : 'no'; }
  function schoolAnswerNotes(notes, yes) { var rest = str(notes).replace(/^(is|not) a school(?=$|\.)\.?\s*/i, ''); return (yes ? SCHOOL_IS : SCHOOL_NOT) + (rest ? '. ' + rest : ''); }
  /** A row on the Schools tab that isn't a school (Alumni Game, a meet, a tournament): it stays in the Sheet but off every list of schools.
   * Your answer wins. Without one, only a name that reads like an event with nothing you filled in is set aside, so a real school called
   * "Classic Academy" stays once it has a mascot. A logo the finder linked by itself doesn't count as filled in. */
  function schoolAside(s) {
    var a = schoolAnswer(s.notes); if (a) return a === 'no';
    if (!NOT_TEAM_RE.test(s.name) || s.mascot || s.code || s.primary || s.secondary || girlsLogo(s)) return false;
    var c = logoCheckRead(s.logoCheck), st = logoFindState(s);
    return !(st === 'mine' || (schoolLogo(s) && c && c.s === 'ok'));
  }
  /** The school a name means: its whole name or one of its Also called names, never a part ("Garland" is never North Garland). A whole name
   * beats an Also called one; a spelling two schools both claim matches neither. */
  function schoolFor(M, name) {
    var r = schoolForRaw(M, name); if (r.one || r.many) return r.one;
    // R-158 part 2 (R-157 step 2): then the schedule's text tidied ("Wakeland HS Wakeland", "South Garland Lady Titans"), only when no school
    // claimed the raw spelling (a spelling two schools claim still matches neither).
    var t = tidyOpponent(name);
    return t && schoolNorm(t) !== schoolNorm(name) ? schoolForRaw(M, t).one : null;
  }
  function schoolForRaw(M, name) {
    var ns = schoolSpellings(name); if (!ns.length) return { one: null };
    var list = (M && M.schools) || [], hit = function (v) { return ns.indexOf(schoolNorm(v)) >= 0; };
    var whole = list.filter(function (s) { return hit(s.name); });
    if (whole.length) return { one: whole.length === 1 ? whole[0] : null, many: whole.length > 1 };
    var also = list.filter(function (s) { return s.also.some(hit); });
    return { one: also.length === 1 ? also[0] : null, many: also.length > 1 };
  }
  /** R-158 part 2 (R-157 step 3): the spellings of your own schools: Lists › Schools (the values the import's crosstown rule uses) and every
   * game's Home School, each as written and tidied. */
  function schoolOursSet(M) {
    var set = {}, add = function (v) { v = str(v); if (!v) return; schoolSpellings(v).concat(schoolSpellings(tidyOpponent(v))).forEach(function (x) { set[x] = 1; }); };
    ((M && M.db && M.db.Lists) || []).forEach(function (l) { add(l.Schools); });
    ((M && M.events) || []).forEach(function (ev) { add(ev.home); });
    return set;
  }
  /** Is this name one of your own schools ("Wylie East High School Wylie East", "Wylie High", "East" when Lists says so)? */
  function schoolIsOurs(M, name, set) {
    set = set || schoolOursSet(M); var t = tidyOpponent(name);
    if (schoolSpellings(name).concat(schoolSpellings(t)).some(function (x) { return set[x]; })) return true;
    try { return !!(M && M.db && crossSchoolOf(M, name, '')); } catch (e) { return false; }
  }
  var NOT_TEAM_RE = /(^|[^a-z0-9])(alumni|meets?|invitational|invite|relays|tournament|tourney|tourn|round[ -]?robin|triangular|quadrangular|shootout|showdown|tip-?off|classic|showcase|jamboree|festival|competition|championships?|clinic|games?|tba|tbd|bye|various|multiple (teams|schools|opponents))([^a-z0-9]|$)/i;
  /** The set-aside row a name means (whole name or Also called, as written or tidied), or null. */
  function schoolAsideFor(M, name) {
    var ns = schoolSpellings(name).concat(schoolSpellings(tidyOpponent(name))), hit = function (v) { return ns.indexOf(schoolNorm(v)) >= 0; };
    return ((M && M.schoolsAside) || []).filter(function (s) { return hit(s.name) || s.also.some(hit); })[0] || null;
  }
  /** Is a game's opponent an event, not a team? A school on the list is a team whatever its name; a set-aside row never is; else the words decide. */
  function notATeam(M, name) {
    if (schoolForRaw(M, name).one) return false;
    return !!schoolAsideFor(M, name) || NOT_TEAM_RE.test(str(name));
  }
  /** This season's games (crew and Independent, not cancelled, a type with an opponent). */
  function schoolGames(M) {
    return ((M && M.events) || []).filter(function (ev) { return !ev.cancelled && !ev.old && ev.typeRule && ev.typeRule.opponent && (str(ev.away) || str(ev.home)); });
  }
  /** Schools on this season's games that aren't on the list (2696): each name as first typed, its games and its first date. Home schools too. */
  function schoolsNew(M, o) {
    // R-158 part 2 (R-157 step 3): the tidy name (name) with the schedule's text (from) when they differ; never one of your own schools
    // (Lists › Schools, a game's Home School), so the home side of a game is never asked.
    var seen = {}, out = [], ours = schoolOursSet(M), hide = o && o.hideNoBoard ? schoolNoBoard(M).names : {};
    schoolGames(M).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).forEach(function (ev) {
      var nm = str(ev.away).replace(/\s+/g, ' ').trim(); if (!schoolNorm(nm) || notATeam(M, nm) || schoolFor(M, nm) || schoolIsOurs(M, nm, ours)) return;
      var tidy = tidyOpponent(nm) || nm, n = schoolNorm(tidy); if (!n || hide[n]) return;
      if (seen[n]) { seen[n].games++; return; }
      seen[n] = { name: tidy.slice(0, SCHOOL_TEXT_MAX), games: 1, date: ev.date }; if (schoolNorm(nm) !== n) seen[n].from = nm.slice(0, 120);
      out.push(seen[n]);
    });
    return out;
  }
  /** Add them (R-157 step 4, decision 3074): the Schools rows for schoolsNew's names: blank Mascot and Shorthand, New this year; a girls' team's
   * spelling ("South Garland Lady Titans") kept as Also called. keys: the new School Keys, in order. */
  function schoolsNewRows(M, keys, now, o) {
    return schoolsNew(M, o).map(function (f, i) { return schoolRow({ key: keys[i], school: f.name, also: f.from && /\blady\b/i.test(f.from) ? f.from : '', notes: 'New this year', now: now }); });
  }
  /** The schools this season's games play (by key): the ● on the Schools screen (2697; off the print since R-177). */
  function schoolsThisSeason(M) {
    var on = {}; schoolGames(M).forEach(function (ev) { var s = notATeam(M, ev.away) ? null : schoolFor(M, ev.away); if (s) on[s.key] = 1; });
    return on;
  }
  /** What a school still needs before it prints: [] or ['Mascot'], ['Shorthand'], both. */
  function schoolNeeds(s) { return (s.mascot ? [] : ['Mascot']).concat(s.code ? [] : ['Shorthand']); }
  /** The scoreboard print (2697–2699): active schools with a mascot and a Shorthand, A to Z; the ones left off and what each needs.
   * R-158 part 3a: o.board (a board's key) or o.sport (an Event Type) prints only that board's or sport's schools (schoolBoards), season = a game
   * still to come there (the screen's ●; not printed since R-177); o.group is the group itself (for the title). No o: every school, as before. */
  function schoolPrint(M, o) {
    o = o || {};
    var g = o.board || o.sport ? schoolGroup(M, o.board ? 'b:' + o.board : 's:' + o.sport) : null, only = null, on = schoolsThisSeason(M), rows = [], missing = [];
    if (g) { only = {}; on = {}; g.schools.forEach(function (x) { if (x.key) { only[x.key] = 1; if (x.next) on[x.key] = 1; } }); }
    ((M && M.schools) || []).filter(function (s) { return s.active && (!only || only[s.key]); }).slice().sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); }).forEach(function (s) {
      var need = schoolNeeds(s);
      if (need.length) missing.push({ key: s.key, name: s.name, need: need });
      else rows.push({ key: s.key, name: s.name, mascot: s.mascot, code: s.code, colours: schoolColours(s), season: !!on[s.key] });
    });
    return { rows: rows, missing: missing, group: g };
  }

  function schoolPrintChoices(M, o) {
    var B = schoolBoards(M, o), out = [{ id: 'all', label: 'Every school', group: '', o: {} }];
    B.boards.forEach(function (g) { out.push({ id: g.id, label: g.venue && norm(g.venue) !== norm(g.name) ? g.venue + ' · ' + g.name : g.name, group: 'Venues', o: { board: g.key } }); });
    B.sports.forEach(function (g) { out.push({ id: g.id, label: g.name, group: 'Sports', o: { sport: g.key } }); });
    return out;
  }

  /* ---- R-158 part 3a (R-157 part 2; decisions 2810–2820, 3068–3084): Library › Schools by Board · Sport · A to Z · Needs work. One rule
   * each, here; the view only draws. A game's board is the active scoreboard (Kind Board) at the game's venue; both schools of a game count
   * (your own school is tagged "our school"); a name not on the list counts as one to add (never your own school). */
  var SCHOOL_SHOWS = [['board', 'Display'], ['sport', 'Sport'], ['az', 'A to Z'], ['needs', 'Needs work']];
  /** The scoreboard a game plays in front of: an active display row (boardIsDisplay) whose Venue is the game's venue (first by name), or null. */
  function schoolBoardOf(M, ev) {
    var own = ev && ev.boardKey && M && M.boardByKey ? M.boardByKey[ev.boardKey] : null;
    if (own && own.active && boardShowsGame(M, own, ev)) return own;  // the game's own board (Board work on its page) first
    var v = norm(ev && ev.venue); if (!v) return null;
    return ((M && M.boards) || []).filter(function (b) { return b.active && b.venue && norm(b.venue) === v && boardIsDisplay(M, b); })[0] || null;
  }
  /** Q-073 part 1: the playback system a game plays on: the one he picked (Events.Board) wins; a game with none picked takes its venue's
   * (an active board of Kind Board at its venue, as recurring media finds it). With two at one venue the lowest key wins, never the name or
   * the row order, so renaming or reordering boards never moves a game from one machine's list to another's. → a board key, or '' (no pick,
   * none at its venue). */
  function eventPlaysOn(M, ev) {
    if (!ev) return '';
    if (ev.boardKey) return ev.boardKey;
    var v = norm(ev.venue); if (!v) return '';
    var keys = ((M && M.boards) || []).filter(function (b) { return b.active && b.kind === 'Board' && b.venue && norm(b.venue) === v; }).map(function (b) { return b.key; }).sort();
    return keys[0] || '';
  }
  /** { boards: [group], sports: [group], none: group | null }. A group: { id ('b:<key>', 's:<type>', 'none'), kind, key, name, sub, chips
   * [{ label, count }] (a board's sports, a sport's boards), schools [{ key ('' = not on the list), name, ours, plays [chip labels], next (the
   * soonest game to come there, YYYY-MM-DD, or ''), need [] }], toAdd, toFill, status }. Every active board with a Venue is listed, games or not (one with no Venue only through a game's own Board). */
  function schoolBoards(M, o) {
    var today = dayOf(M && M.now), ours = schoolOursSet(M), groups = {}, order = [], off = o && o.hideNoBoard ? schoolNoBoard(M).sportSet : {};
    var group = function (id, kind, key, name, venue) {
      if (!groups[id]) { groups[id] = { id: id, kind: kind, key: key, name: name, venue: venue || '', chipSet: {}, by: {}, schools: [], places: {} }; order.push(id); }
      return groups[id];
    };
    ((M && M.boards) || []).forEach(function (b) { if (b.active && b.venue && boardIsDisplay(M, b)) group('b:' + b.key, 'board', b.key, b.name, b.venue); });
    var put = function (g, ev, chip, side) {
      if (notATeam(M, side)) return;
      var s = schoolFor(M, side), mine = schoolIsOurs(M, side, ours) || !!(s && s.also.some(function (a) { return schoolIsOurs(M, a, ours); }));
      if (!s && mine) return;  // your own school not on the list is never one to add
      var nm = s ? s.name : (tidyOpponent(side) || side).replace(/\s+/g, ' ').trim(), id = s ? 'k:' + s.key : 'n:' + schoolNorm(nm); if (!schoolNorm(nm)) return;
      var x = g.by[id];
      if (!x) { x = g.by[id] = { key: s ? s.key : '', name: nm.slice(0, SCHOOL_TEXT_MAX), ours: mine, playSet: {}, next: '', need: s ? schoolNeeds(s) : [], active: s ? s.active : true }; g.schools.push(x); }
      x.playSet[chip] = 1;
      if (isDate(ev.date) && ev.date >= today && (!x.next || ev.date < x.next)) x.next = ev.date;
    };
    schoolGames(M).forEach(function (ev) {
      var bd = schoolBoardOf(M, ev), type = str(ev.type) || 'Game';
      if (off[norm(type)]) return;
      var gb = bd ? group('b:' + bd.key, 'board', bd.key, bd.name, bd.venue) : group('none', 'none', '', 'No display', '');
      var gs = group('s:' + norm(type), 'sport', type, type, '');
      if (!bd && str(ev.venue)) gb.places[str(ev.venue)] = 1;
      gb.chipSet[type] = (gb.chipSet[type] || 0); gs.chipSet[bd ? bd.name : 'No display'] = (gs.chipSet[bd ? bd.name : 'No display'] || 0);
      [ev.away, ev.home].forEach(function (side) { if (str(side)) { put(gb, ev, type, side); put(gs, ev, bd ? bd.name : 'No display', side); } });
    });
    var az = function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); };
    var out = { boards: [], sports: [], none: null };
    order.forEach(function (id) {
      var g = groups[id];
      g.schools.forEach(function (x) { x.plays = Object.keys(x.playSet).sort(az); delete x.playSet; });
      g.schools.sort(function (a, b) { return (b.ours ? 1 : 0) - (a.ours ? 1 : 0) || az(a.name, b.name); });
      g.chips = Object.keys(g.chipSet).sort(az).map(function (c) { return { label: c, count: g.schools.filter(function (x) { return x.plays.indexOf(c) >= 0; }).length }; });
      g.toAdd = g.schools.filter(function (x) { return !x.key; }).length;
      g.toFill = g.schools.filter(function (x) { return x.key && x.active && x.need.length; }).length;
      g.status = g.toAdd ? g.toAdd + ' to add' : g.toFill ? g.toFill + ' to fill' : g.schools.length ? 'Ready' : 'No games yet';
      var places = Object.keys(g.places).sort(az);
      g.sub = g.kind === 'board' ? [g.venue, g.chips.map(function (c) { return c.label; }).join(', ')].filter(Boolean).join(' · ')
        : g.kind === 'sport' ? g.chips.map(function (c) { return c.label; }).join(', ')
        : 'Games at a place with no display' + (places.length ? ': ' + places.slice(0, 3).join(', ') + (places.length > 3 ? '…' : '') : '');
      delete g.chipSet; delete g.by; delete g.places;
      if (g.kind === 'board') out.boards.push(g); else if (g.kind === 'sport') out.sports.push(g); else out.none = g;
    });
    out.boards.sort(function (a, b) { return az(a.name, b.name) || a.key.localeCompare(b.key); });
    out.sports.sort(function (a, b) { return az(a.name, b.name); });
    return out;
  }
  function schoolNoBoard(M) {
    var out = { sports: [], sportSet: {}, keys: {}, names: {}, count: 0 }, ours = schoolOursSet(M), has = {}, label = {}, seen = {}, shown = {};
    if (!((M && M.boards) || []).some(function (b) { return b.active && boardIsDisplay(M, b); })) return out;
    var games = schoolGames(M);
    games.forEach(function (ev) { var t = str(ev.type) || 'Game', n = norm(t); label[n] = label[n] || t; if (schoolBoardOf(M, ev)) has[n] = 1; });
    games.forEach(function (ev) {
      var n = norm(str(ev.type) || 'Game');
      [ev.away, ev.home].forEach(function (side) {
        if (!str(side) || notATeam(M, side) || schoolIsOurs(M, side, ours)) return;
        var s = schoolFor(M, side), id = s ? 'k:' + s.key : 'n:' + schoolNorm(tidyOpponent(side) || side); if (id === 'n:') return;
        seen[id] = 1; if (has[n]) shown[id] = 1;
      });
    });
    Object.keys(label).forEach(function (n) { if (!has[n]) { out.sportSet[n] = 1; out.sports.push(label[n]); } });
    out.sports.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
    Object.keys(seen).forEach(function (id) { if (shown[id]) return; out.count++; if (id.charAt(0) === 'k') out.keys[id.slice(2)] = 1; else out.names[id.slice(2)] = 1; });
    return out;
  }
  /** One group by its id ('b:<board key>', 's:<type>' (any case), 'none'), or null. */
  function schoolGroup(M, id) {
    var B = schoolBoards(M), all = B.boards.concat(B.sports).concat(B.none ? [B.none] : []);
    id = str(id); if (/^s:/.test(id)) id = 's:' + norm(id.slice(2));
    return all.filter(function (g) { return g.id === id; })[0] || null;
  }
  /** Where Schools opens (R-157 step 4): the board of the next game to come (not cancelled, with an opponent) that has a board; else the first
   * board with games; else A to Z (no boards set up: today's list). */
  function schoolPickDefault(M) {
    var today = dayOf(M && M.now), B = schoolBoards(M);
    var next = schoolGames(M).filter(function (ev) { return isDate(ev.date) && ev.date >= today && schoolBoardOf(M, ev); })
      .sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); })[0];
    if (next) return 'b:' + schoolBoardOf(M, next).key;
    var first = B.boards.filter(function (g) { return g.schools.length; })[0];
    return first ? first.id : 'az';
  }
  /** Needs work: { groups: [{ id ('logo', 'code', 'mascot', 'found'), label, schools: [{ key, name, mascot, next, boards [names], plays [types] }] }], count }.
   * Active schools on the list; the games coming soonest first, then the rest A to Z. Found online = logos the finder linked or wants checked. */
  function schoolNeedsWork(M, o) {
    var hide = o && o.hideNoBoard ? schoolNoBoard(M).keys : {}, B = schoolBoards(M, o), info = {}, az = function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); };
    B.boards.concat(B.none ? [B.none] : []).forEach(function (g) {
      g.schools.forEach(function (x) {
        if (!x.key) return; var i = info[x.key] = info[x.key] || { next: '', boards: {}, plays: {} };
        if (g.kind === 'board') i.boards[g.name] = 1;
        x.plays.forEach(function (p) { i.plays[p] = 1; });
        if (x.next && (!i.next || x.next < i.next)) i.next = x.next;
      });
    });
    var defs = [['logo', 'No logo', function (s) { return !schoolLogo(s); }], ['code', 'No Shorthand code', function (s) { return !s.code; }],
      ['mascot', 'No mascot', function (s) { return !s.mascot; }], ['found', 'Found online', function (s) { var st = logoFindState(s); return st === 'found' || st === 'low' || st === 'check'; }]];
    var keys = {};
    var groups = defs.map(function (d) {
      var list = ((M && M.schools) || []).filter(function (s) { return s.active && !hide[s.key] && d[2](s); }).map(function (s) {
        var i = info[s.key] || { next: '', boards: {}, plays: {} };
        return { key: s.key, name: s.name, mascot: s.mascot, next: i.next, boards: Object.keys(i.boards).sort(az), plays: Object.keys(i.plays).sort(az) };
      }).sort(function (a, b) { return (a.next ? 0 : 1) - (b.next ? 0 : 1) || (a.next < b.next ? -1 : a.next > b.next ? 1 : 0) || az(a.name, b.name) || a.key.localeCompare(b.key); });
      if (d[0] !== 'found') list.forEach(function (x) { keys[x.key] = 1; });
      return { id: d[0], label: d[1], schools: list };
    });
    return { groups: groups, count: Object.keys(keys).length };
  }
  /** "2 schools need a Shorthand before they print: Allen, Rockwall." (one line per thing missing) */
  function schoolMissingText(missing) {
    var by = { Mascot: [], Shorthand: [], both: [] };
    (missing || []).forEach(function (m) { (m.need.length === 2 ? by.both : by[m.need[0]]).push(m.name); });
    var line = function (list, what) { return list.length ? plural(list.length, 'school') + ' ' + (list.length === 1 ? 'needs' : 'need') + ' ' + what + ' before ' + (list.length === 1 ? 'it prints' : 'they print') + ': ' + list.join(', ') + '.' : ''; };
    return [line(by.both, 'a Mascot and a Shorthand'), line(by.Shorthand, 'a Shorthand'), line(by.Mascot, 'a Mascot')].filter(Boolean);
  }
  /** The page itself (2698): black and white, for the operators at arm's length. R-177 (his Nov 19 ask): half a Letter page (5.5 x 8.5 in,
   * portrait) so he prints 2 per sheet in landscape; @page margin 0 so Chrome has nowhere to print its header and footer (the date, title,
   * web address); the 0.4 in margins live inside the page: left and right on the body, top and bottom as the outer table's repeating head
   * and foot, so a long list's second half page has them too. One type size whatever the count (no shrinking); no ● and no key line.
   * Every value through htmlEsc. */
  function schoolPrintHtml(M, o) {
    o = o || {}; var p = schoolPrint(M, o), n = p.rows.length, g = p.group;  // R-158 part 3a: one board's or sport's schools
    var title = g ? g.name + ' logo codes' : 'Display logo codes';
    var head = '<!doctype html><html><head><meta charset="utf-8"><title>' + htmlEsc(title + ' ' + str(M && M.year)) + '</title><style>' +
      '@page{size:5.5in 8.5in;margin:0}html,body{margin:0;padding:0}body{font-family:Arial,Helvetica,sans-serif;color:#000;padding:0 0.4in}' +
      'table{width:100%;border-collapse:collapse}table.pg td.pgsp{height:0.4in;padding:0;border:0}table.pg>tbody>tr>td{padding:0;border:0}' +
      'h1{font-size:18pt;margin:0 0 3pt}.sub{font-size:10pt;margin:0 0 8pt}' +
      'th{text-align:left;font-size:10pt;border-bottom:1.5pt solid #000;padding:3pt 4pt}td{font-size:12pt;line-height:1.15;padding:1.5pt 4pt;border-bottom:0.75pt solid #999;overflow-wrap:anywhere}' +
      'table.codes tr{break-inside:avoid}table.codes tr:nth-child(even) td{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'td.code{font-size:14pt;font-weight:bold;letter-spacing:1pt;font-family:"Courier New",monospace}th.code,td.code{text-align:right}' +
      '.sw{display:inline-block;width:11pt;height:11pt;border:0.75pt solid #000;margin-right:2pt;vertical-align:middle;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'td.cols{white-space:nowrap}.hex{font-size:7pt;font-family:"Courier New",monospace}</style></head><body>';
    // Q-023 part 1 (row 9): each school's colours next to its Shorthand, two swatches and their codes (they still read printed in grey);
    // the column only when a school on the page has a colour. A colour is only ever #RRGGBB here (colourHex), so it is safe in a style.
    var cols = p.rows.some(function (r) { return r.colours.length; });
    var body = '<table class="pg"><thead><tr><td class="pgsp"></td></tr></thead><tfoot><tr><td class="pgsp"></td></tr></tfoot><tbody><tr><td>' +
      '<h1>' + htmlEsc(title) + '</h1><div class="sub">' + (g && g.sub ? htmlEsc(g.sub) + ' · ' : '') + (str(M && M.year) ? 'School year ' + htmlEsc(M.year) + ' · ' : '') + 'Printed ' + htmlEsc(fmtDate(str(o.now).slice(0, 10), { year: true })) + ' · ' + plural(n, 'school') + '</div>' +
      '<table class="codes"><thead><tr><th>School</th><th>Mascot</th><th class="code">Shorthand</th>' + (cols ? '<th>Colours</th>' : '') + '</tr></thead><tbody>' +
      p.rows.map(function (r) {
        return '<tr><td>' + htmlEsc(r.name) + '</td><td>' + htmlEsc(r.mascot) + '</td><td class="code">' + htmlEsc(r.code) + '</td>' + (cols ? '<td class="cols">' +
          (r.colours.length ? r.colours.map(function (c) { return '<span class="sw" style="background:' + colourHex(c) + '"></span>'; }).join('') + ' <span class="hex">' + r.colours.join(' · ') + '</span>' : '') + '</td>' : '') + '</tr>';
      }).join('') +
      '</tbody></table></td></tr></tbody></table></body></html>';
    return head + body;
  }
  /** Pasted rows (2715): one school a line, "School, Mascot, Shorthand, Primary, Secondary" (the two colours are #RRGGBB and may be left out)
   * with commas, tabs (from a spreadsheet) or " · ". A header line is skipped. Each line is new (no school by that name), a change (a value
   * differs; a blank pasted value never clears one), the same, or a problem (no school name, the same school twice, or a colour that isn't a
   * colour code, so a mistyped one is never dropped silently). */
  function schoolPastePlan(M, text) {
    var out = [], seen = {};
    str(text).split(/\r?\n/).forEach(function (line, i) {
      if (!line.trim()) return;
      var parts = line.indexOf('\t') >= 0 ? line.split('\t') : line.indexOf(' · ') >= 0 ? line.split(' · ') : line.split(',');
      parts = parts.map(function (x) { return x.replace(/\s+/g, ' ').trim(); });
      var school = parts[0] || '', mascot = parts[1] || '', code = parts[2] || '';
      if (!out.length && !Object.keys(seen).length && /^school/i.test(school) && /mascot|short|code/i.test(parts.slice(1).join(' '))) return;  // his header row
      var r = { line: i + 1, school: school.slice(0, SCHOOL_TEXT_MAX), mascot: mascot.slice(0, SCHOOL_TEXT_MAX), code: code.slice(0, 12), primary: colourHex(parts[3]), secondary: colourHex(parts[4]) };
      var sp = schoolSpellings(school), cur = sp.length ? schoolFor(M, school) || schoolAsideFor(M, school) : null;
      if (!sp.length) { r.kind = 'problem'; r.why = 'No school name'; out.push(r); return; }
      var ids = cur ? ['key:' + cur.key] : sp, dup = null;  // the same school written two ways (Garland, Garland HS) is one school (bug-check)
      ids.forEach(function (x) { if (seen[x] && !dup) dup = seen[x]; });
      if (dup) { r.kind = 'problem'; r.why = 'Already on line ' + dup; out.push(r); return; }
      var bad = [parts[3], parts[4]].filter(function (c) { return c && !colourHex(c); })[0];
      if (bad) { r.kind = 'problem'; r.why = '“' + bad.slice(0, 20) + '” isn’t a colour code like #C8102E'; out.push(r); return; }
      ids.forEach(function (x) { seen[x] = r.line; });
      if (!cur) { r.kind = 'new'; out.push(r); return; }
      r.key = cur.key; r.was = { Mascot: cur.mascot, Shorthand: cur.code, 'Primary Colour': colourHex(cur.primary), 'Secondary Colour': colourHex(cur.secondary) };
      r.patch = {};
      if (r.mascot && r.mascot !== cur.mascot) r.patch.Mascot = r.mascot;
      if (r.code && r.code !== cur.code) r.patch.Shorthand = r.code;
      ['primary', 'secondary'].forEach(function (k) { var f = k === 'primary' ? 'Primary Colour' : 'Secondary Colour'; if (r[k] && r[k] !== r.was[f]) r.patch[f] = r[k]; });
      if (cur.aside) { r.was.Notes = cur.notes; r.patch.Notes = schoolAnswerNotes(cur.notes, true); }  // typed as a school: it comes back to the list
      r.kind = Object.keys(r.patch).length ? 'change' : 'same';
      out.push(r);
    });
    return out;
  }

  /* ---- R-158 part 2 (decisions 3076, 3077): Clean up names with Claude… (Library › Schools). One Claude call reads the Schools rows only
   * (schoolNamesAsk: names, Also called, mascots, codes, the sports that play them; never a student, a game's date or a crew) and answers a
   * list of fixes; schoolNameFixes turns it into the check list by his rules (testable without Claude), schoolFixOps into one commit. */
  var SCHOOL_ASK_MAX = 300;
  var SCHOOL_FIX_GROUPS = [['name', 'Fix the name'], ['merge', 'Merge into the school you already have'], ['mascot', 'Fill a blank mascot'], ['code', 'Suggest a Shorthand code']];
  var SCHOOL_NAMES_RULES = [
    'You tidy the list of schools a high-school broadcast crew keeps for its Daktronics scoreboard: each school\'s name, other spellings, mascot and logo code.',
    'Each school has: key, name, also (other spellings), mascot, code, sports (that play it this season), ours (one of the crew\'s own schools) and from_import (its name was copied from a schedule, not typed).',
    'Answer a list of fixes, each { kind, school (a key from the list), value, reason, sure }:',
    '- kind "name": only for a school with from_import true whose name carries words a schedule added (HS, High School, Varsity, the sport, the mascot, the name said twice, "Lady" and a mascot). value = the clean school name.',
    '- kind "merge": two rows that are the same school. school = the key of the row that came from a schedule; value = the key of the row to keep. Never merge a school with ours true and from_import false into another one.',
    '- kind "mascot": only for a school whose mascot is blank. value = its varsity mascot. sure = true only when you know it for that school; otherwise false.',
    '- kind "code": only for a school whose code is blank: a guess at its scoreboard logo code in the style of the codes already on the list (2 to 6 capital letters). sure = false.',
    '- reason: a few plain words. Leave a school out when nothing needs fixing; never change a name, mascot or code that is already set except by "name" or "merge" as above.',
    '- Never write a person\'s name. No value starts with =, +, - or @. Answer only in the form asked.'
  ].join('\n');
  var SCHOOL_NAMES_SCHEMA = { type: 'object', additionalProperties: false, required: ['fixes'], properties: { fixes: { type: 'array', items: { type: 'object', additionalProperties: false,
    required: ['kind', 'school', 'value', 'reason', 'sure'], properties: { kind: { type: 'string', enum: ['name', 'merge', 'mascot', 'code'] }, school: { type: 'string' }, value: { type: 'string' }, reason: { type: 'string' }, sure: { type: 'boolean' } } } } } };
  /** A name the import wrote (decision 3077): Add them's "New this year", or a game's own text that still carries a schedule's extra words
   * (it isn't its own tidy form). His typed names, and his 21 seeded ones, are never offered for a fix or a merge. */
  function schoolFromImport(M, s) {
    if (/^new this year/i.test(str(s.notes))) return true;
    var n = schoolNorm(s.name); if (!n || schoolNorm(tidyOpponent(s.name)) === n) return false;
    return ((M && M.events) || []).some(function (ev) { return schoolNorm(ev.away) === n || schoolNorm(ev.home) === n; });
  }
  /** What goes to Claude: the Schools rows only (decision 3076). */
  function schoolNamesAsk(M) {
    var sports = {}, ours = schoolOursSet(M);
    schoolGames(M).forEach(function (ev) { [ev.away, ev.home].forEach(function (nm) { var s = schoolFor(M, nm); if (s && str(ev.type)) (sports[s.key] = sports[s.key] || {})[str(ev.type)] = 1; }); });
    return { schools: ((M && M.schools) || []).slice(0, SCHOOL_ASK_MAX).map(function (s) {
      return { key: s.key, name: s.name, also: s.also.slice(), mascot: s.mascot, code: s.code, sports: Object.keys(sports[s.key] || {}).sort(), ours: schoolIsOurs(M, s.name, ours) || s.also.some(function (a) { return schoolIsOurs(M, a, ours); }), from_import: schoolFromImport(M, s) };
    }) };
  }
  /** About what the call costs, in dollars, before it is sent: the rules and ~45 tokens a school in, ~25 a school out. */
  function schoolNamesCost(M, model) {
    var n = Math.min(((M && M.schools) || []).length, SCHOOL_ASK_MAX), m = AI_MODELS.filter(function (x) { return x[0] === model; })[0] || AI_MODELS[0];
    return Math.round(((1200 + 45 * n) * m[2] + (400 + 25 * n) * m[3])) / 1e6;
  }
  /** "about 2¢" (never less than 1¢), "about $1.20". */
  function centsText(d) { d = +d || 0; return d < 1 ? 'about ' + Math.max(1, Math.ceil(d * 100)) + '¢' : 'about $' + d.toFixed(2); }
  /** Claude's answer → the check list (decision 3077): { groups: [{ id, label, rows: [{ id, kind, key, into?, from, to, why, sure, ours, tick }] }], count, ticked, dropped }.
   * A name or a merge only for a name the import wrote; never your own school merged into another (the other merges into it); a mascot only into
   * a blank one, ticked only when Claude is sure; a Shorthand only into a blank one, never one another school has, never ticked. */
  function schoolNameFixes(M, answer) {
    var list = (M && M.schools) || [], by = {}, ours = schoolOursSet(M), dropped = 0, used = {}, codes = {}, rows = { name: [], merge: [], mascot: [], code: [] };
    list.forEach(function (s) { by[s.key] = s; if (s.code) codes[s.code.toLowerCase()] = 1; });
    var isOurs = function (s) { return schoolIsOurs(M, s.name, ours) || s.also.some(function (a) { return schoolIsOurs(M, a, ours); }); };
    var clean = function (v, n) { return cleanText(str(v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ')).slice(0, n).trim(); };
    var fixes = answer && Array.isArray(answer.fixes) ? answer.fixes : [];
    var merge = function (s, into) {
      var keep = function (x) { return (isOurs(x) ? 2 : 0) + (schoolFromImport(M, x) ? 0 : 1); };  // your typed school is kept first, then any you typed
      if (keep(s) > keep(into)) { var x = s; s = into; into = x; }  // never your school merged away: the other merges into it
      if ((isOurs(s) && !isOurs(into)) || !schoolFromImport(M, s) || used['gone:' + s.key] || used['gone:' + into.key] || used['name:' + s.key] || used['into:' + s.key]) return null;
      used['gone:' + s.key] = 1; used['into:' + into.key] = 1;  // bug-check: a school kept by one merge is never merged away by another (no chains)
      return { kind: 'merge', key: s.key, into: into.key, from: s.name, to: into.name, ours: isOurs(into), tick: true };
    };
    ['merge', 'name', 'mascot', 'code'].forEach(function (kind) {  // merges first: a school merged away gets nothing else
      fixes.forEach(function (f) {
        if (!f || typeof f !== 'object' || str(f.kind) !== kind) return;
        var s = by[str(f.school)], r = null;
        if (s && !used['gone:' + s.key]) {
          if (kind === 'merge') { var into = by[str(f.value)] || schoolFor(M, f.value); if (into && into.key !== s.key) r = merge(s, into); }
          else if (kind === 'name') {
            var nm = clean(f.value, SCHOOL_TEXT_MAX), other = nm ? schoolFor(M, nm) : null;
            if (nm && schoolNorm(nm) !== schoolNorm(s.name) && schoolFromImport(M, s) && !used['name:' + s.key]) {
              if (other && other.key !== s.key) r = merge(s, other);  // the clean name is a school you already have
              else { r = { kind: 'name', key: s.key, from: s.name, to: nm, ours: isOurs(s), tick: true }; used['name:' + s.key] = 1; }
            }
          } else if (kind === 'mascot') {
            var m = clean(f.value, SCHOOL_TEXT_MAX);
            if (m && !s.mascot && !used['mascot:' + s.key]) { r = { kind: 'mascot', key: s.key, from: s.name, to: m, tick: f.sure === true }; used['mascot:' + s.key] = 1; }
          } else {
            var c = clean(f.value, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (c && !s.code && !codes[c.toLowerCase()] && !used['code:' + s.key]) { r = { kind: 'code', key: s.key, from: s.name, to: c, tick: false }; used['code:' + s.key] = 1; codes[c.toLowerCase()] = 1; }
          }
        }
        if (!r) { dropped++; return; }
        r.why = clean(f.reason, 140); r.sure = f.sure === true; r.id = r.kind + ':' + r.key; rows[r.kind].push(r);
      });
    });
    var groups = SCHOOL_FIX_GROUPS.map(function (g) { return { id: g[0], label: g[1], rows: rows[g[0]] }; }).filter(function (g) { return g.rows.length; });
    var all = [].concat(rows.name, rows.merge, rows.mascot, rows.code);
    return { groups: groups, count: all.length, ticked: all.filter(function (r) { return r.tick; }).length, dropped: dropped };
  }
  /** The ticked fixes (ids) → { puts: [{ key, fields }], dels: [key] } for one Store.commit (one Undo). A merge takes the other school's row off,
   * adds its spellings to Also called (so its games still match; games are never rewritten) and fills the kept school's blank Mascot, Shorthand
   * and logo from it. A fixed name keeps the old one as Also called. */
  function schoolFixOps(M, plan, ids, now) {
    var on = {}, by = {}, also = {}, patches = {}, dels = [], t = str(now).slice(0, 16);
    (ids || []).forEach(function (i) { on[i] = 1; });
    ((M && M.schools) || []).forEach(function (s) { by[s.key] = s; });
    var patch = function (k, f) { patches[k] = Object.assign(patches[k] || {}, f); };
    var alsoOf = function (k) { return also[k] || (also[k] = by[k].also.slice()); };
    var addAlso = function (k, v) { v = str(v).trim(); var l = alsoOf(k); if (v && schoolNorm(v) !== schoolNorm((patches[k] || {}).School || by[k].name) && !l.some(function (a) { return schoolNorm(a) === schoolNorm(v); })) l.push(v); };
    var picked = [];
    ((plan && plan.groups) || []).forEach(function (g) { g.rows.forEach(function (r) { if (on[r.id] && by[r.key] && (!r.into || by[r.into])) picked.push(r); }); });
    picked.filter(function (r) { return r.kind === 'merge'; }).forEach(function (r) {
      var a = by[r.key], b = by[r.into]; if (dels.indexOf(a.key) >= 0 || dels.indexOf(b.key) >= 0) return;
      dels.push(a.key); addAlso(b.key, a.name); a.also.forEach(function (x) { addAlso(b.key, x); });
      var f = {};
      if (!b.mascot && a.mascot) f.Mascot = a.mascot;
      if (!b.code && a.code) f.Shorthand = a.code;
      if (!b.logoId && !b.logoLink && (a.logoId || a.logoLink)) ['Logo Drive ID', 'Logo Link', 'Logo Source', 'Logo Found', 'Logo Check'].forEach(function (c) { f[c] = str(a.row[c]); });
      if (!b.girlsLogo && a.girlsLogo) f['Girls Logo'] = a.girlsLogo;  // R-158 part 3b: a merge keeps the girls' logo too
      if (!b.primary && a.primary) f['Primary Colour'] = a.primary;  // Q-023 part 1: and the colours, only into blanks
      if (!b.secondary && a.secondary) f['Secondary Colour'] = a.secondary;
      patch(b.key, f);
    });
    picked.filter(function (r) { return r.kind !== 'merge' && dels.indexOf(r.key) < 0; }).forEach(function (r) {
      if (r.kind === 'name') { patch(r.key, { School: r.to }); addAlso(r.key, by[r.key].name); }
      else if (r.kind === 'mascot') patch(r.key, { Mascot: r.to });
      else if (r.kind === 'code') patch(r.key, { Shorthand: r.to });
    });
    Object.keys(also).forEach(function (k) { if (dels.indexOf(k) < 0 && also[k].join('; ') !== by[k].also.join('; ')) patch(k, { 'Also Called': also[k].join('; ') }); });
    var puts = Object.keys(patches).filter(function (k) { return dels.indexOf(k) < 0; }).map(function (k) { return { key: k, fields: Object.assign(patches[k], { 'Updated At': t }) }; });
    return { puts: puts, dels: dels, count: picked.length };
  }

  /* ---- 2.111.0 (R-125 part 2, decisions 2702–2705, 2722–): each school's logo. A row keeps his Drive file's id (Logo Drive ID, no copy) or an
   * image link (Logo Link, https only). Import logos from Drive… matches a folder's pictures to schools: a file named by a Shorthand first
   * (HEB.png), then by the school's whole name, with its mascot and words like "logo" or "large" left out (Richardson-Eagles-large.png). Never a
   * part of a name (Richardson-Berkner.png is never Richardson's) and never a file two schools could both claim. */
  var LOGO_FOLDER_KEY = 'Logos Folder ID', LOGO_SUGGEST = ['6A School Logos', 'Logos Edit-assets'];
  var LOGO_NOISE = ['logo', 'logos', 'large', 'small', 'medium', 'edit', 'edited', 'final', 'transparent', 'trans', 'primary', 'secondary', 'icon', 'hd', 'png', 'jpg', 'copy', 'unedited', 'asset', 'assets'];  // bug-check: only file words (not Big, New, The: Big Spring, New Braunfels, The Colony)
  var LOGO_IMG_RE = /\.(png|jpe?g|gif|webp)$/i, LOGO_MIMES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'], LOGO_MAX = 2 * 1024 * 1024;
  /** A picture's name as words to match: no file ending, camel case split (RoyseCity → royse city), numbers, sizes and "logo"-like words out. */
  function logoWords(name, keep) {
    var base = str(name).replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
    return base.toLowerCase().replace(/[.'’`]/g, '').replace(/&/g, ' and ').split(/[^a-z0-9]+/).filter(function (w) {
      return w && (keep || LOGO_NOISE.indexOf(w) < 0) && !/^\d+$/.test(w) && !/^\d+(k|p|px)$/.test(w) && !/^v\d+$/.test(w);
    });
  }
  /** Is it a picture the app can show (by its name or its type)? */
  function logoIsImage(f) { return !!f && (LOGO_IMG_RE.test(str(f.name)) || LOGO_MIMES.indexOf(str(f.mime).toLowerCase()) >= 0); }
  /** The one school a picture's name means, and how: { s, how: 'Shorthand' | 'name' }, or null (none, or two could claim it). */
  function logoSchoolFor(M, name) {
    var list = (M && M.schools) || [], w0 = logoWords(name), w = w0.filter(function (x) { return LOGO_GIRLS_WORDS.indexOf(x) < 0; }), joined = w.join('');
    if (!joined) return null;
    var own = logoFiledFor(list, name); if (own) return own;
    if (w.length < w0.length) {  // R-158 part 3b: "Garland Lady Owls.png" is Garland's girls' logo; "Our Lady of Lourdes.png" stays a name
      var g = logoSchoolFor(M, w.join(' ')); if (g) return { s: g.s, how: g.how, girls: true };
      w = w0; joined = w.join('');
    }
    var codes = list.filter(function (s) { return schoolNorm(s.code) && schoolNorm(s.code) === joined; });
    if (codes.length) return codes.length === 1 ? { s: codes[0], how: 'Shorthand' } : null;
    var raw = schoolFor(M, logoWords(name, true).join(' ')); if (raw) return { s: raw, how: 'name' };  // bug-check: the whole name as written first
    var whole = schoolFor(M, w.join(' ')); if (whole) return { s: whole, how: 'name' };
    var found = list.filter(function (s) {
      var mw = logoWords(s.mascot); if (!mw.length) return false;
      var rest = w.filter(function (x) { return mw.indexOf(x) < 0; });
      return rest.length && rest.length < w.length && schoolFor(M, rest.join(' ')) === s;
    });
    return found.length === 1 ? { s: found[0], how: 'name' } : null;
  }
  /* ---- Organize logos… (Library › Schools): every school's logo file in the app's Logos folder, named by its school, mascot and Shorthand, and
   * the other files of the logo folders in its To organize folder. Pure: gas/Media.gs lists Drive and moves; nothing is ever deleted. */
  var LOGO_FILING_KEY = 'Logo Filing', LOGO_ORG_NAME = 'To organize';
  /** A logo file's name: "Allen Eagles (ALL).png", "Garland Owls girls (GAR).png". */
  function logoFileName(s, girls, ext) {
    var code = boardFileSafe(str(s.code), 40);
    return (boardFileSafe([str(s.name), str(s.mascot), girls ? 'girls' : ''].filter(Boolean).join(' '), 150) || 'School') + (code ? ' (' + code + ')' : '') + (ext ? '.' + ext : '');
  }
  /** A name logoFileName made, read back (its mascot may have changed since): the one school with that Shorthand whose name it starts with. */
  function logoFiledFor(list, name) {
    var m = /^(.*?)\s*\(([^()]+)\)(?: \d+)?$/.exec(str(name).replace(/\.[A-Za-z0-9]{2,5}$/, '')); if (!m) return null;
    var code = schoolNorm(m[2]), at = schoolNorm(m[1]);
    var hit = code ? list.filter(function (s) { return schoolNorm(s.code) === code && schoolNorm(s.name) && at.indexOf(schoolNorm(s.name)) === 0; }) : [];
    if (hit.length !== 1) return null;
    return / girls$/i.test(m[1]) ? { s: hit[0], how: 'name', girls: true } : { s: hit[0], how: 'name' };
  }
  function logoExt(f) {
    var by = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' }[str(f.mime).toLowerCase()];
    return by || str((/\.([A-Za-z0-9]{2,5})$/.exec(str(f.name)) || [])[1]).toLowerCase();
  }
  /** What Organize logos… would do. o: { home (the Logos folder's id), files: { <logo id>: { name, mime, parent, owned } or { why } },
   * folders: [{ id, name, on, files: [{ id, name, mime, owned }] }], used (id → true when the app uses that file for something else) }.
   * → { logos: [{ id, name (school), from, old, to }] (what changes), right (already in place), links: [school names on a web link],
   *     folders: [{ id, name, on, files: [{ id, name }] }] (files that are no school's logo), stays: [{ name, why }] }. A file is only ever moved or
   * renamed; one that isn't his, or that the app uses elsewhere, stays. */
  function logoFilePlan(M, o) {
    var out = { logos: [], right: 0, links: [], folders: [], stays: [] }, mine = {}, plan = [], taken = {}, files = o.files || {}, used = o.used || function () { return false; };
    ((M && M.schools) || []).slice().sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); }).forEach(function (s) {
      [[schoolLogo(s), false], [girlsLogo(s), true]].forEach(function (x) {
        var l = x[0], label = s.name + (x[1] ? ' girls’ logo' : ' logo'); if (!l) return;
        if (!l.id) { out.links.push(label); return; }
        if (mine[l.id]) return;  // one picture on two schools keeps the first one's name
        mine[l.id] = 1;
        var f = files[l.id] || { why: 'can’t be opened in Drive' };
        if (f.why || !f.owned) { out.stays.push({ name: label, why: f.why || 'belongs to someone else: save your own copy with the school’s Logo button' }); if (f.name && f.parent === o.home) taken[f.name.toLowerCase()] = 1; return; }
        plan.push({ s: s, girls: x[1], id: l.id, f: f });
      });
    });
    var seen = {};
    (o.folders || []).forEach(function (d) {
      var go = [];
      (d.files || []).forEach(function (f) {
        if (mine[f.id] || seen[f.id]) return; seen[f.id] = 1;
        var why = !f.owned ? 'belongs to someone else' : used(f.id) ? 'the app uses it' : '';
        if (why) out.stays.push({ name: f.name, why: why }); else go.push({ id: f.id, name: f.name });
        if (d.id === o.home) taken[str(f.name).toLowerCase()] = 1;  // its name isn't given to a logo: the board computer finds files by name
      });
      if (go.length) out.folders.push({ id: d.id, name: d.name, on: !!d.on, files: go });
    });
    plan.forEach(function (p) {
      var ext = logoExt(p.f), base = logoFileName(p.s, p.girls, ''), to = '', n = 1;
      do { to = base + (n > 1 ? ' ' + n : '') + (ext ? '.' + ext : ''); n++; } while (taken[to.toLowerCase()]);
      taken[to.toLowerCase()] = 1;
      if (p.f.parent === o.home && p.f.name === to) { out.right++; return; }
      out.logos.push({ id: p.id, name: p.s.name, from: p.f.parent, old: p.f.name, to: to });
    });
    return out;
  }
  /** The last run, from Settings: { at, file (its record in Drive), folder (the Logos folder), count, finished }, or null. */
  function logoFilingRead(S) {
    var o = null; try { o = JSON.parse(str(S && S[LOGO_FILING_KEY]) || 'null'); } catch (e) { o = null; }
    return o && typeof o === 'object' && !Array.isArray(o) ? { at: str(o.at).slice(0, 16), file: str(o.file), folder: /^[A-Za-z0-9_-]{10,}$/.test(str(o.folder)) ? str(o.folder) : '', count: Math.max(0, +o.count || 0), finished: str(o.finished).slice(0, 16) } : null;
  }
  /** Download all logos: every school's logo named by its Shorthand (Logos/ROW.png, a girls' logo Logos/ROW-girls.png), as boardLogoZipList. */
  function schoolLogoZipList(M) {
    var out = { board: null, all: true, files: [], missing: [] }, codes = {};
    ((M && M.schools) || []).slice().sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); }).forEach(function (s) {
      var l = schoolLogo(s), g = girlsLogo(s), code = boardFileSafe(str(s.code), 40), k = norm(code); if (!l && !g) { if (s.active) out.missing.push({ key: s.key, name: s.name, why: 'has no logo yet', need: 'logo' }); return; }
      if (!code) { out.missing.push({ key: s.key, name: s.name, why: 'has no Shorthand code yet', need: 'code' }); return; }
      if (codes[k]) { out.missing.push({ key: s.key, name: s.name, why: 'has the same Shorthand as ' + codes[k] + ' (' + code + ')', need: 'same' }); return; }
      codes[k] = s.name;
      [[l, ''], [g, '-girls']].forEach(function (x) { if (x[0]) out.files.push({ key: s.key, name: s.name + (x[1] ? ' (girls)' : ''), code: code + x[1], file: BOARD_LOGO_ZIP_DIR + '/' + code + x[1] + '.png', id: x[0].id || '', link: x[0].link || '', girls: !!x[1] }); });
    });
    return out;
  }
  /** The check screen's rows (2702): every school A to Z with the files that fit it (best first: a Shorthand name, the folder itself before a
   * folder inside it, a PNG, the shorter name), what linking would do (new, replace, same, none), and how many pictures fit no school.
   * files: [{ id, name, mime, path }] (path: the folder inside, '' for the folder itself). */
  function schoolLogoMatches(M, files) {
    var hits = {}, ghits = {}, imgs = (files || []).filter(function (f) { return f && str(f.id) && logoIsImage(f); }), used = 0;
    imgs.forEach(function (f) {
      var m = logoSchoolFor(M, f.name); if (!m) return; used++;
      var h = m.girls ? ghits : hits;  // R-158 part 3b: a "girls"/"lady" picture fits the school's girls' logo, never its main one
      (h[m.s.key] = h[m.s.key] || []).push({ id: str(f.id), name: str(f.name), path: str(f.path), how: m.how });
    });
    var rank = function (a, b) { return (a.how === 'Shorthand' ? 0 : 1) - (b.how === 'Shorthand' ? 0 : 1) || (a.path ? 1 : 0) - (b.path ? 1 : 0) ||
      (/\.png$/i.test(b.name) ? 1 : 0) - (/\.png$/i.test(a.name) ? 1 : 0) || a.name.length - b.name.length || a.name.localeCompare(b.name); };
    var rows = ((M && M.schools) || []).slice().sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); }).map(function (s) {
      var fs = (hits[s.key] || []).sort(rank), pick = fs[0] || null, gs = (ghits[s.key] || []).sort(rank), gp = gs[0] || null, gl = str(s.girlsLogo);
      return { key: s.key, name: s.name, files: fs, pick: pick, has: !!(s.logoId || s.logoLink),
        state: !pick ? 'none' : s.logoId && fs.some(function (f) { return f.id === s.logoId; }) ? 'same' : s.logoId || s.logoLink ? 'replace' : 'new',
        girls: gp ? { files: gs, pick: gp, has: !!gl, state: gs.some(function (f) { return f.id === gl; }) ? 'same' : gl ? 'replace' : 'new' } : null };
    });
    return { rows: rows, matched: rows.filter(function (r) { return r.pick; }).length, girls: rows.filter(function (r) { return r.girls; }).length, unused: imgs.length - used, pictures: imgs.length };
  }
  /** A school's logo: { id } (a Drive file), { link } (an https image link), or null. */
  function schoolLogo(s) {
    if (!s) return null;
    if (s.logoId && /^[A-Za-z0-9_-]{10,}$/.test(s.logoId)) return { id: s.logoId };
    if (logoLinkOk(s.logoLink)) return { link: s.logoLink };
    return null;
  }
  /* ---- R-158 part 3b (scope R-158.md part 3): a school's girls' logo (Schools › Girls Logo: a Drive file id or an https image link). A girls'
   * game shows it where it is set; every other game, and a school with none, shows the main logo. A girls' game: its type or name says Girls,
   * Lady, Ladies or Women's, or its type is one of the sports on Settings › Library › Girls' sports (blank = Volleyball; Softball; "None" = none). */
  var GIRLS_SPORTS_KEY = 'Girls Sports', GIRLS_SPORTS_DEFAULT = 'Volleyball; Softball';
  var LOGO_GIRLS_WORDS = ['girl', 'girls', 'lady', 'ladies', 'women', 'womens'];
  var GIRLS_RE = /(^|[^a-z])(girls?|lady|ladies|women['’]?s)([^a-z]|$)/i, BOYS_RE = /(^|[^a-z])(boys?|men['’]?s)([^a-z]|$)/i;
  var LADY_NAME_RE = /(^|[^a-z])(our\s+lady\s+of|lady\s+of|lady\s+bird)([^a-z]|$)/gi;  // bug-check: a school called "Our Lady of …" or "Lady Bird …" is not a girls' game
  /** The girls' logo: { id } or { link }, or null. */
  function girlsLogo(s) {
    var v = str(s && s.girlsLogo).trim(); if (!v) return null;
    if (/^[A-Za-z0-9_-]{10,}$/.test(v)) return { id: v };
    return logoLinkOk(v) ? { link: v } : null;
  }
  /** The sports whose games are girls' games, as typed on the setting (blank = the default; "None" = none). */
  function girlsSports(M) {
    var v = str(M && M.settings && M.settings[GIRLS_SPORTS_KEY]).trim(); if (!v) v = GIRLS_SPORTS_DEFAULT;
    if (/^none$/i.test(v)) return [];
    return v.split(/\s*[;,\n]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  /** Is this a girls' game? */
  function isGirlsGame(M, ev) {
    if (!ev) return false;
    var type = str(ev.type).replace(LADY_NAME_RE, ' '), name = str(ev.name).replace(LADY_NAME_RE, ' ');
    if (GIRLS_RE.test(type) || GIRLS_RE.test(name)) return true;
    if (BOYS_RE.test(type) || BOYS_RE.test(name)) return false;  // "Boys Soccer" is never a girls' game, whatever the sports list says
    var t = ' ' + norm(type).replace(/[^a-z0-9]+/g, ' ') + ' ';
    return girlsSports(M).some(function (sp) { var w = norm(sp).replace(/[^a-z0-9]+/g, ' ').trim(); return !!w && t.indexOf(' ' + w + ' ') >= 0; });
  }
  /** The logo a school shows on a game: its girls' logo on a girls' game when it has one ({ id | link, girls: true }), else its main logo. */
  function schoolLogoFor(M, s, ev) {
    var g = s && ev && isGirlsGame(M, ev) ? girlsLogo(s) : null;
    return g ? { id: g.id || '', link: g.link || '', girls: true } : schoolLogo(s);
  }
  /** An image link the app will show: https only, no spaces, at most 500 letters. */
  function logoLinkOk(v) { v = str(v).trim(); return v.length <= 500 && /^https:\/\/[^\s"'<>]+$/i.test(v) && !/^https:\/\/([^\/]*\.)?txhslogoproject\.com(\/|$)/i.test(v); }  // 2703: never that site's pictures by link (save and drop them)
  /** A picture source the app draws: a data: picture (the server's, or the preview's made-up SVG) or an https link. */
  function logoSrcOk(u) { u = str(u); return /^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(u) || logoLinkOk(u); }
  /** A game's two schools: { home, away } (each a school or null), by Home School and Away School. */
  function eventSchools(M, ev) {
    if (!ev) return { home: null, away: null };
    return { home: str(ev.home) ? schoolFor(M, ev.home) : null, away: str(ev.away) ? schoolFor(M, ev.away) : null };
  }
  /** The TX HS Logo Project's A–Z page that holds a school (2703, 2722): the site has no search link the app can open, so the page for its letter. */
  var TXHS_PAGES = [['a', 'c', 'a-c-schools'], ['d', 'g', 'd-g-schools'], ['h', 'l', 'h-l-schools'], ['m', 'r', 'm-r-schools'], ['s', 'z', 's-z-schools']];
  function txhsLogoLink(name) {
    var c = (str(name).toLowerCase().match(/[a-z]/) || ['a'])[0];
    var p = TXHS_PAGES.filter(function (x) { return c >= x[0] && c <= x[1]; })[0] || TXHS_PAGES[0];
    return 'https://www.txhslogoproject.com/' + p[2] + '/';
  }
  /** The run of show's logos (2705): the home and away schools that have one, as their ids or links (so a new logo makes a new PDF). */
  function rosLogos(M, ev) {
    var t = eventSchools(M, ev), out = [];
    [['home', t.home], ['away', t.away]].forEach(function (x) { var l = x[1] && schoolLogoFor(M, x[1], ev); if (l && !(out.length && out[0].key === x[1].key)) out.push({ side: x[0], key: x[1].key, name: x[1].name, id: l.id || '', link: l.link || '' }); });
    return out;
  }
  /* ---- R-172 part 2 (decisions 3123–3136 and the build's own): the logo finder. Code first (the Texas HS Logo Project's page list, by rule),
   * Claude where code can't place a school (web search), the app downloads the picture, Claude looks at it, and only a sure, right picture
   * links itself (Found online, with Undo). Only a school's name, mascot, city, district and sport ever go to Claude. Pure: gas/Media.gs calls. */
  var LOGO_FIND_GOOD = 500, LOGO_FIND_SEARCHES = 5, LOGO_FIND_BUDGET = 5, LOGO_FIND_EACH = 0.3, LOGO_FIND_SITE = 'https://www.txhslogoproject.com/';
  // R-172 part 3: a Low quality logo is looked for again once a month, 3 tries at most (3136); the budget runs Aug 1 to Jul 31 (3300)
  var LOGO_HUNT_DAYS = 30, LOGO_HUNT_TRIES = 3, LOGO_BUDGET_OUT_KEY = 'Logo Finder Budget Used';
  var LOGO_FIND_STATES = ['linked', 'low', 'check', 'none', 'undone', 'ok', 'no'];
  // Shops, clip art and spirit wear: the commonest wrong answers (never a source). Scoreboard and stats sites may confirm only (3135).
  var LOGO_SHOP_RE = /(^|[.-])(etsystatic|zazzle|etsy|redbubble|teepublic|amazon|ebay|prepsportswear|fanatics|customink|spiritshop|shopify|walmart|clipart[a-z]*|pngtree|freepik|shutterstock|istockphoto|gettyimages|dreamstime|123rf|vectorstock|seekpng|pngwing|pngitem|kindpng|favpng|stickpng|cleanpng|pinterest)\./i;
  var LOGO_STATS_RE = /(^|[.-])(maxpreps|hudl|scorebooklive|dctf|texashsfootball|si|espn|247sports|rivals)\./i;
  var LOGO_FIND_BLOCKED = ['zazzle.com', 'etsy.com', 'redbubble.com', 'teepublic.com', 'prepsportswear.com', 'fanatics.com', 'pinterest.com', 'shutterstock.com', 'istockphoto.com', 'gettyimages.com'];
  function logoHost(u) { var m = /^https:\/\/([^\/?#:]+)/i.exec(str(u)); return m ? m[1].toLowerCase() : ''; }
  function logoHttps(u) { u = str(u).trim(); return u.length <= 600 && /^https:\/\/[^\s"'<>]+$/i.test(u) && !/^https:\/\/[^\/?#]*@/i.test(u) ? u : ''; }  // bug-check: no user@host (it hid a shop's name)
  /** What the finder knows about a school, from its Logo Check cell (a small JSON). */
  function logoCheckRead(v) {
    var o = null; try { o = typeof v === 'string' && v ? JSON.parse(v) : v && typeof v === 'object' ? v : null; } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || LOGO_FIND_STATES.indexOf(o.s) < 0) return null;
    var was = o.was && typeof o.was === 'object' ? { id: str(o.was.id), link: str(o.was.link) } : { id: '', link: '' };
    return { s: o.s, how: o.how === 'code' ? 'code' : 'claude', why: str(o.why).slice(0, 300), img: logoHttps(o.img), page: logoHttps(o.page), kind: str(o.kind).slice(0, 20),
      w: +o.w || 0, h: +o.h || 0, cand: /^[A-Za-z0-9_-]{10,}$/.test(str(o.cand)) ? str(o.cand) : '', run: str(o.run).slice(0, 30), at: str(o.at).slice(0, 16), year: str(o.year).slice(0, 9), seen: o.seen === true,
      alts: (Array.isArray(o.alts) ? o.alts : []).slice(0, 5).map(function (a) { return { url: logoHttps(a && a.url), tag: str(a && a.tag).slice(0, 12) }; }).filter(function (a) { return a.url; }), was: was,
      // R-172 part 3: the hunt's tries and last try, the yearly refresh's year, the file's size in bytes, a newer logo waiting, the logo a hunt replaced (for Undo)
      tries: Math.max(0, Math.min(9, Math.floor(+o.tries || 0))), last: str(o.last).slice(0, 10), ref: str(o.ref).slice(0, 9), b: Math.max(0, Math.floor(+o.b || 0)),
      newer: logoPicRead(o.newer), prev: logoPicRead(o.prev),
      // R-172 part 4: a sharper copy made on his computer is on it (from: the small file found online, w × h: the copy's size)
      sharp: logoSharpRead(o.sharp) };
  }
  function logoSharpRead(x) {
    if (!x || typeof x !== 'object' || !/^[A-Za-z0-9_-]{10,}$/.test(str(x.from))) return null;
    return { from: str(x.from), w: Math.max(0, Math.floor(+x.w || 0)), h: Math.max(0, Math.floor(+x.h || 0)), at: str(x.at).slice(0, 16) };
  }
  /** A logo picture kept inside Logo Check (a newer one waiting, or the one a hunt replaced): only its file, address, page, size and dates. */
  function logoPicRead(p) {
    if (!p || typeof p !== 'object' || !/^[A-Za-z0-9_-]{10,}$/.test(str(p.cand))) return null;
    return { cand: str(p.cand), img: logoHttps(p.img), page: logoHttps(p.page), kind: str(p.kind).slice(0, 20), w: +p.w || 0, h: +p.h || 0, b: Math.max(0, Math.floor(+p.b || 0)),
      at: str(p.at).slice(0, 16), run: str(p.run).slice(0, 30), year: str(p.year).slice(0, 9), s: p.s === 'linked' ? 'linked' : 'low', tries: Math.max(0, Math.min(9, Math.floor(+p.tries || 0))), last: str(p.last).slice(0, 10), why: str(p.why).slice(0, 300), sharp: logoSharpRead(p.sharp) };
  }
  function logoCheckText(o) { return JSON.stringify(o); }
  /** Wylie High and Wylie East: never searched (3125). */
  function logoFindOwn(s) {
    // bug-check: the names, or WHS/WEHS only on a school named High or East (Whitehouse's WHS is another school; a bare "Wylie" may be Abilene's)
    var n = schoolSpellings(s && s.name); return n.some(function (x) { return /^wylie(high|east|easthigh)$/.test(x); }) || (/^(whs|wehs)$/i.test(str(s && s.code)) && n.some(function (x) { return /^(high|east)$/.test(x); }));
  }
  /** A school's logo state for the finder: mine (a logo he chose or his folder's), found (linked by the finder), low (linked, small), check
   * (waiting on him in Needs work), none (No logo found), todo (no logo, never looked for), own (Wylie High or East). */
  function logoFindState(s) {
    if (!s) return 'todo';
    var c = logoCheckRead(s.logoCheck), has = !!schoolLogo(s);
    if (logoFindOwn(s)) return has ? 'mine' : 'own';
    if (has) return c && (c.s === 'linked' || c.s === 'low' || c.s === 'ok') && s.logoId && s.logoId === c.cand ? (c.s === 'low' ? 'low' : 'found') : 'mine';
    if (c && c.s === 'check' && c.cand) return 'check';
    if (c) return 'none';  // nothing found, undone, Not this one, or a found logo he took off: looked for again only on his press or next year
    return 'todo';
  }
  /** The schools a run would search: no logo, not his two, not waiting on him; "No logo found" only on his press or in a later school year (3124). */
  function logoFindDue(M, o) {
    o = o || {}; var yr = str(o.year || (M && M.year));
    return ((M && M.schools) || []).filter(function (s) {
      if (s.aside) return false;  // the overnight run reads the tab itself: an event never costs a search
      var st = logoFindState(s); if (st === 'todo') return true;
      if (st !== 'none') return false;
      var c = logoCheckRead(s.logoCheck); return !!o.again || !c || !c.year || c.year < yr;
    }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); });
  }
  /** The most a run can cost (shown before it starts, 3129): about 30¢ a school at the most; the month's limit stops it sooner. */
  function logoFindEstimate(n, left) { var most = Math.round(Math.max(0, +n || 0) * LOGO_FIND_EACH * 100) / 100; return { most: most, left: Math.max(0, +left || 0), fits: Math.max(0, Math.floor((Math.max(0, +left || 0) + 1e-9) / LOGO_FIND_EACH)) }; }
  /** R-172 part 3 (3300): the school year a day falls in, Aug 1 to Jul 31: { from, to, label: '2026-2027' }. */
  function logoYearSpan(now) {
    var d = str(now).slice(0, 10), y = +d.slice(0, 4) || 2000, start = +d.slice(5, 7) >= 8 ? y : y - 1;
    return { from: start + '-08-01', to: (start + 1) + '-07-31', label: start + '-' + (start + 1) };
  }
  /** The finder's money this school year (3300, replaces 3129's month): { cap, used, left, year } from AI Log rows of feature `logo`. */
  function logoFindCapLeft(logRows, S, now) {
    var cap = aiOptions(S).logoBudget, sp = logoYearSpan(now), used = 0;
    (logRows || []).forEach(function (r) { var d = str(r.When).slice(0, 10); if (str(r.Feature) === 'logo' && d >= sp.from && d <= sp.to) used += +r.Cost || 0; });
    used = Math.round(used * 10000) / 10000;
    return { cap: cap, used: used, left: Math.max(0, Math.round((cap - used) * 10000) / 10000), year: sp.label };
  }
  /** A name or mascot as the site writes its page addresses: "J.J. Pearce" → jj-pearce, "Lady Mustangs" → mustangs ("Lady" dropped). */
  function logoSlug(v) {
    return str(v).toLowerCase().replace(/[.'’`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^lady\s+/, '').replace(/\s+(high\s+school|high|hs)$/, '').trim().replace(/\s+/g, '-');
  }
  /** The site's sitemap: { pages: [slug], maps: [sub-sitemap address] }. Only one-step school pages count (no categories, no A–Z pages). */
  function logoSitemap(xml) {
    var out = { pages: [], maps: [] }, re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi, m, seen = {};
    while ((m = re.exec(str(xml)))) {
      var u = m[1].replace(/&amp;/g, '&'), p = /^https:\/\/(www\.)?txhslogoproject\.com\/([^\/?#]+)\/?$/i.exec(u);
      if (/\.xml(\?|$)/i.test(u) && /^https:\/\/(www\.)?txhslogoproject\.com\//i.test(u)) { if (out.maps.indexOf(u) < 0) out.maps.push(u); continue; }
      if (!p) continue;
      var slug = p[2].toLowerCase();
      if (!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(slug) || /-schools$|^(about|contact|donate|category|tag|page|blog|news)\b/.test(slug) || seen[slug]) continue;
      seen[slug] = 1; out.pages.push(slug);
    }
    return out;
  }
  /** A school's page by rule (3126): "<school>-<mascot>", or with the district's city in front ("garland-sachse-mustangs"); his spellings and
   * Also called names count. One page → { slug }; none or several (a same-name school elsewhere) → { slug: '', cands } and Claude decides. */
  function logoSiteMatch(s, pages) {
    var mas = logoSlug(s && s.mascot); if (!s || !mas) return { slug: '', cands: [], why: 'no mascot' };
    var names = [s.name].concat(s.also || []).map(logoSlug).filter(Boolean), tails = [], hits = [];
    names.forEach(function (n) { var t = n + '-' + mas; if (tails.indexOf(t) < 0) tails.push(t); });
    (pages || []).forEach(function (p) {
      // bug-check: a front word like North, South, East or West makes another school (North Forney isn't Forney), never a city
      if (tails.some(function (t) { var pre = p.slice(0, -t.length - 1); return p === t || (p.length > t.length && p.slice(-t.length - 1) === '-' + t && pre.split('-').length <= 2 && !/(^|-)(north|south|east|west|central|northwest|northeast|southwest|southeast|new|old|upper|lower)$/.test(pre)); }) && hits.indexOf(p) < 0) hits.push(p);
    });
    return hits.length === 1 ? { slug: hits[0], cands: hits, why: 'one page' } : { slug: '', cands: hits.slice(0, 5), why: hits.length ? 'several pages' : 'no page' };
  }
  /** A school page's main logo (its og:image), its title and a few lines that say which school it is (city, district). */
  function logoPageRead(html) {
    html = str(html);
    var meta = function (p) { var m = new RegExp('<meta[^>]+(?:property|name)=["\']' + p + '["\'][^>]*content=["\']([^"\']+)["\']', 'i').exec(html) || new RegExp('<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\']' + p + '["\']', 'i').exec(html); return m ? m[1].replace(/&amp;/g, '&') : ''; };
    var img = logoHttps(meta('og:image')), title = fileText(meta('og:title') || ((/<title>([^<]*)<\/title>/i.exec(html) || [])[1] || '')).slice(0, 120);
    var text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/&[a-z#0-9]+;/gi, ' ');
    var lines = text.split(/\n+/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) { return /\b(district|isd|city|county|mascot|classification)\b/i.test(l) && l.length <= 120; }).slice(0, 6);
    var alts = [], re = /(https:\/\/(?:www\.)?txhslogoproject\.com\/wp-content\/uploads\/[^"'\s)]+\.(?:png|jpe?g|webp|gif))/gi, m;
    while ((m = re.exec(html)) && alts.length < 5) { var u = m[1].replace(/-\d+x\d+(\.\w+)$/, '$1'); if (u !== img && img.indexOf(u.replace(/\.\w+$/, '')) < 0 && alts.indexOf(u) < 0) alts.push(u); }
    return { img: img, title: title, lines: lines, alts: alts.map(function (u) { return { url: u, tag: /lady|girls/i.test(u) ? 'lady' : /alt|alternate/i.test(u) ? 'alternate' : 'other' }; }) };
  }
  /** A picture's width and height from its first bytes (PNG, JPEG, GIF, WebP); Apps Script's bytes are -128…127. null when unknown. */
  function imageSize(b) {
    if (!b || b.length < 24) return null;
    var u = function (i) { return b[i] & 255; }, be16 = function (i) { return u(i) * 256 + u(i + 1); }, le16 = function (i) { return u(i) + u(i + 1) * 256; };
    if (u(0) === 0x89 && u(1) === 0x50 && u(2) === 0x4E && u(3) === 0x47) return { type: 'png', w: be16(16) * 65536 + be16(18), h: be16(20) * 65536 + be16(22) };
    if (u(0) === 0x47 && u(1) === 0x49 && u(2) === 0x46) return { type: 'gif', w: le16(6), h: le16(8) };
    if (u(0) === 0x52 && u(1) === 0x49 && u(2) === 0x46 && u(3) === 0x46 && u(8) === 0x57 && u(9) === 0x45 && u(10) === 0x42 && u(11) === 0x50 && b.length >= 30) {
      var k = String.fromCharCode(u(12), u(13), u(14), u(15));
      if (k === 'VP8X') return { type: 'webp', w: 1 + u(24) + u(25) * 256 + u(26) * 65536, h: 1 + u(27) + u(28) * 256 + u(29) * 65536 };
      if (k === 'VP8 ') return { type: 'webp', w: le16(26) & 0x3FFF, h: le16(28) & 0x3FFF };
      if (k === 'VP8L') return { type: 'webp', w: 1 + (((u(22) & 0x3F) << 8) | u(21)), h: 1 + (((u(24) & 0x0F) << 10) | (u(23) << 2) | ((u(22) & 0xC0) >> 6)) };
      return null;
    }
    if (u(0) === 0xFF && u(1) === 0xD8) {
      var i = 2;
      while (i + 9 < b.length) {
        if (u(i) !== 0xFF) { i++; continue; }
        var mk = u(i + 1); if (mk === 0xFF) { i++; continue; }
        if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) return { type: 'jpeg', w: be16(i + 7), h: be16(i + 5) };
        if (mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)) { i += 2; continue; }
        i += 2 + be16(i + 2);
      }
    }
    return null;
  }
  /** Exactly what goes to Claude about a school: name, mascot, city, district, sport (nothing else, ever). */
  function logoFindAsk(s, o) {
    o = o || {};
    return { school: str(s && s.name).slice(0, 60), mascot: str(s && s.mascot).slice(0, 60), city: str(o.city).slice(0, 60), district: str(o.district).slice(0, 80), sport: str(o.sport || 'football').slice(0, 30) };
  }
  var LOGO_FIND_RULES = [
    'You find a Texas high school\'s main athletics logo online for a school broadcast program\'s scheduler. Find, never make: you never draw, generate, describe a made-up logo or guess an address.',
    'Look in this order: 1. the Texas HS Logo Project (txhslogoproject.com: one page per school, named "City School Mascot"; its main logo is the page\'s og:image under /wp-content/uploads/); 2. the school\'s, district\'s or athletics department\'s own website; 3. the school\'s official social media accounts; 4. news articles. At most ' + LOGO_FIND_SEARCHES + ' searches.',
    'Texas has many same-name schools (more than one Texas district is named Wylie, there is a town of Lovelady and a Lovelady High School in Princeton ISD). Only answer found=true when the page says it is this school: its name and mascot, and its city or district when you were given one. Schools change mascots (South Garland dropped the Colonels for the Titans in 2021): use the current one.',
    'Never a source: merchandise or spirit-wear shops, clip-art or stock sites, generic mascot art, a photo of a logo (helmet, gym floor, shirt, banner), the district\'s seal, a middle school, a college or pro team with the same mascot, a dropped old logo, a watermarked picture. Scoreboard and stats sites (MaxPreps and the like) may confirm a mascot but are never the picture\'s source.',
    'image_url must be the direct address of the picture file (PNG, JPEG, GIF or WebP), the biggest original you can see (a full-size upload, not a thumbnail). page_url is the page it is on. Alternates (a letter mark, a "Lady" mark, a seal) go in alternates with a tag, never as the main logo.',
    'sure means the page names this school and the picture is its main athletics logo; anything less is unsure. Not found is a good answer: found=false, never a weak match. Answer with the JSON only.'
  ].join('\n');
  var LOGO_FIND_SCHEMA = { type: 'object', additionalProperties: false, required: ['found', 'image_url', 'page_url', 'source_kind', 'sure', 'why', 'alternates'], properties: {
    found: { type: 'boolean' }, image_url: { type: 'string' }, page_url: { type: 'string' },
    source_kind: { type: 'string', enum: ['logo project', 'school site', 'district site', 'athletics site', 'social media', 'news', 'other'] },
    sure: { type: 'string', enum: ['sure', 'unsure'] }, why: { type: 'string' },
    alternates: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['url', 'tag'], properties: { url: { type: 'string' }, tag: { type: 'string', enum: ['letter', 'lady', 'seal', 'other'] } } } } } };
  var LOGO_LOOK_RULES = [
    'You check one picture the app downloaded as a Texas high school\'s main athletics logo. You only look: never describe how to redraw, improve or recreate it.',
    'Answer: is_logo (a logo file, not a photo of a helmet, floor, shirt or banner); matches (the name, initials or mascot on it fit the school you are given; false when it shows another school, a college or pro team, or a district seal); main (the main athletics logo, not a letter mark, a "Lady" mark or a seal); watermark (a watermark or a shop\'s mark over it); blurry; and why in one short line.',
    'When you can\'t tell whether it is this school, matches is false. Answer with the JSON only.'
  ].join('\n');
  var LOGO_LOOK_SCHEMA = { type: 'object', additionalProperties: false, required: ['is_logo', 'matches', 'main', 'watermark', 'blurry', 'why'], properties: {
    is_logo: { type: 'boolean' }, matches: { type: 'boolean' }, main: { type: 'boolean' }, watermark: { type: 'boolean' }, blurry: { type: 'boolean' }, why: { type: 'string' } } };
  /** Claude's find answer, made safe: no shop or clip-art source, no stats site as the picture's source (3135), https only. */
  function logoFindAnswer(d) {
    d = d && typeof d === 'object' ? d : {};
    var img = logoHttps(d.image_url), page = logoHttps(d.page_url), why = fileText(str(d.why)).replace(/\s+/g, ' ').slice(0, 300), bad = '';
    if (d.found !== true || !img) return { found: false, why: why || 'Claude found no logo it could stand behind.' };
    if (LOGO_SHOP_RE.test(logoHost(img)) || LOGO_SHOP_RE.test(logoHost(page))) bad = 'a shop or clip-art site';
    else if (LOGO_STATS_RE.test(logoHost(img)) || LOGO_STATS_RE.test(logoHost(page))) bad = 'a scoreboard or stats site';
    if (bad) return { found: false, why: 'The only picture Claude found was on ' + bad + ', which the app never takes a logo from.' };
    var kinds = ['logo project', 'school site', 'district site', 'athletics site', 'social media', 'news', 'other'];
    return { found: true, img: img, page: page || img, kind: kinds.indexOf(d.source_kind) >= 0 ? d.source_kind : 'other', sure: d.sure === 'sure' ? 'sure' : 'unsure', why: why,
      alts: (Array.isArray(d.alternates) ? d.alternates : []).map(function (a) { return { url: logoHttps(a && a.url), tag: ['letter', 'lady', 'seal'].indexOf(a && a.tag) >= 0 ? a.tag : 'other' }; })
        .filter(function (a) { return a.url && a.url !== img && !LOGO_SHOP_RE.test(logoHost(a.url)); }).slice(0, 5) };
  }
  /** The result (3123, his Nov 14 answers): sure + right + at least 500 px on the short side links itself; sure + right but smaller links
   * itself flagged Low quality; anything else waits in Needs work with the reason; nothing found is "No logo found". */
  function logoFindVerdict(o) {
    o = o || {}; var a = o.answer || {}, look = o.look || null, size = o.size || null;
    if (!a.found) return { s: 'none', why: a.why || 'No logo found.' };
    if (!size || !size.w || !size.h) return { s: 'none', why: 'The picture couldn’t be downloaded or read.' };
    if (!look) return { s: 'check', why: 'Claude couldn’t look at the picture.' };
    var reasons = [];
    if (!look.is_logo) reasons.push('it may be a photo, not the logo file');
    if (!look.matches) reasons.push('Claude isn’t sure it’s this school');
    if (!look.main) reasons.push('it may not be the main athletics logo');
    if (look.watermark) reasons.push('it has a watermark');
    if (a.sure !== 'sure') reasons.push('the page didn’t clearly name this school');
    if (reasons.length) return { s: 'check', why: (reasons.join('; ') + '.').replace(/^./, function (c) { return c.toUpperCase(); }) + (look.why ? ' Claude: ' + str(look.why).slice(0, 160) : '') };
    var short = Math.min(size.w, size.h);
    if (short < LOGO_FIND_GOOD || look.blurry) return { s: 'low', why: 'Low quality: ' + size.w + '×' + size.h + (look.blurry ? ', blurry' : '') + '. Linked; a bigger original is looked for later.' };
    return { s: 'linked', why: a.why || 'Found on its page.' };
  }
  /** The Schools row change a finder result makes (the server writes it): linked and low link the downloaded file; the logo before it is
   * kept for Undo. A school that has a logo (his own pick or his folder's) is never changed (2724). */
  function logoFindPatch(s, v, o) {
    o = o || {}; if (!s || schoolLogo(s)) return null;
    var c = { s: v.s, how: o.how === 'code' ? 'code' : 'claude', why: str(v.why).slice(0, 300), img: logoHttps(o.img), page: logoHttps(o.page), kind: str(o.kind).slice(0, 20),
      w: (o.size && o.size.w) || 0, h: (o.size && o.size.h) || 0, b: Math.max(0, Math.floor(+o.bytes || 0)), cand: str(o.file), run: str(o.run), at: str(o.now).slice(0, 16), year: str(o.year), alts: (o.alts || []).slice(0, 5),
      was: { id: s.logoId, link: s.logoLink } };
    var p = { 'Logo Check': logoCheckText(c), 'Updated At': str(o.now).slice(0, 16) };
    if ((v.s === 'linked' || v.s === 'low') && c.cand) { p['Logo Drive ID'] = c.cand; p['Logo Source'] = c.page; p['Logo Found'] = c.at; }
    else if (v.s === 'check') { p['Logo Source'] = c.page; p['Logo Found'] = c.at; }
    return p;
  }
  /** Undo a finder run: every school it linked goes back to the logo before (none); the school is then "No logo found" until his press. */
  function logoFindUndo(M, run, now) {
    var out = [];
    ((M && M.schools) || []).forEach(function (s) {
      var c = logoCheckRead(s.logoCheck); if (!c || !run || c.run !== run || (c.s !== 'linked' && c.s !== 'low') || s.logoId !== c.cand) return;
      if (c.prev) { out.push({ key: s.key, patch: logoPrevPatch(c, now) }); return; }  // R-172 part 3: a bigger original goes back to the small one
      var n = JSON.parse(logoCheckText(c)); n.s = 'undone'; n.why = 'You undid it.';
      out.push({ key: s.key, patch: { 'Logo Drive ID': c.was.id, 'Logo Link': c.was.link, 'Logo Source': '', 'Logo Found': '', 'Logo Check': logoCheckText(n), 'Updated At': str(now).slice(0, 16) } });
    });
    return out;
  }
  /** Needs work's two answers on a waiting logo: Use it links the picture Claude found; Not this one puts it aside (No logo found). */
  function logoCheckAnswer(s, use, now) {
    var c = logoCheckRead(s && s.logoCheck); if (!c || c.s !== 'check' || !c.cand) return null;
    var n = JSON.parse(logoCheckText(c)); n.s = use ? 'ok' : 'no'; n.why = use ? 'You checked it.' : 'You said it isn’t this school’s logo.';
    var p = { 'Logo Check': logoCheckText(n), 'Updated At': str(now).slice(0, 16) };
    if (use) { p['Logo Drive ID'] = c.cand; p['Logo Link'] = ''; } else { p['Logo Source'] = ''; p['Logo Found'] = ''; }
    return p;
  }
  /** Today's line (3133): the logos the overnight run linked in the last 7 days that he hasn't looked at (Check them marks them seen):
   * { run, schools } for the newest such run, or null. Overnight runs are named LFN…; a run he started himself shows on Schools instead. */
  var LOGO_FOUND_DAYS = 7;
  function logoFoundOvernight(M, now) {
    var from = addDays(str(now).slice(0, 10), -LOGO_FOUND_DAYS), runs = {};
    ((M && M.schools) || []).forEach(function (s) {
      var c = logoCheckRead(s.logoCheck), st = logoFindState(s);
      if (!c || (st !== 'found' && st !== 'low') || c.s === 'ok' || !/^LFN/.test(c.run) || c.seen || c.at.slice(0, 10) < from) return;
      (runs[c.run] = runs[c.run] || []).push(s);
    });
    var last = Object.keys(runs).sort().pop();
    return last ? { run: last, schools: runs[last].sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }) } : null;
  }
  /** Check them on Today's line: each school's Logo Check marked seen (an ordinary change), so the line goes. */
  function logoSeenPatch(s, now) {
    var c = logoCheckRead(s && s.logoCheck); if (!c) return null;
    var n = JSON.parse(logoCheckText(c)); n.seen = true;
    return { 'Logo Check': logoCheckText(n), 'Updated At': str(now).slice(0, 16) };
  }
  /** Library › Schools' finder strip: what waits on him, what was found, and how many could be looked for. */
  function logoFindSummary(M, o) {
    var list = (M && M.schools) || [], by = { found: [], low: [], check: [], none: [], todo: [] };
    list.forEach(function (s) { var st = logoFindState(s); if (by[st]) by[st].push(s); });
    return { found: by.found, low: by.low, check: by.check, none: by.none, todo: by.todo, due: logoFindDue(M, o).length, newer: logoNewerList(M) };
  }
  /* ---- R-172 part 3 (lane A, Nov 14): the Low quality hunt (3136: once a month, 3 tries), the school-year budget (3300), asking before a
   * run passes it (3301), and the yearly refresh (3303, 3304: never swaps by itself). Pure: gas/Media.gs and the screens call these. */
  function logoShort(o) { return Math.min(+(o && o.w) || 0, +(o && o.h) || 0); }
  function logoCompact(c) { return { cand: c.cand, img: c.img, page: c.page, kind: c.kind, w: c.w, h: c.h, b: c.b, at: c.at, run: c.run, year: c.year, s: c.s === 'linked' ? 'linked' : 'low', tries: c.tries, last: c.last, why: c.why, sharp: c.sharp }; }
  /** The Low quality logos the overnight run looks for a bigger original of: 30+ days since the last try (or since it was found), under 3 tries. */
  function logoHuntDue(M, now) {
    var from = addDays(str(now).slice(0, 10), -LOGO_HUNT_DAYS);
    return ((M && M.schools) || []).filter(function (s) {
      var c = logoCheckRead(s.logoCheck); if (s.aside || logoFindState(s) !== 'low' || !c || c.s !== 'low' || c.tries >= LOGO_HUNT_TRIES) return false;
      return (c.last || c.at.slice(0, 10)) <= from;
    }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); });
  }
  /** A hunt's result on a Low quality logo (o = { verdict, img, page, kind, size, bytes, file, run, now, how }): a sure, right picture at least as
   * big on the short side (and not the same address) replaces it by itself (3305), Found online, with Undo back to the small one (the small file
   * stays in Drive); anything else counts the try. { patch, replaced } or null when the school isn't a Low quality logo any more. */
  function logoHuntPatch(s, o) {
    o = o || {}; var c = logoCheckRead(s && s.logoCheck); if (!c || logoFindState(s) !== 'low') return null;
    var v = o.verdict || {}, day = str(o.now).slice(0, 10), size = o.size || {};
    if (v.s === 'linked' && o.file && logoHttps(o.img) !== c.img && logoShort(size) > logoShort(c)) {
      var n = { s: 'linked', how: o.how === 'code' ? 'code' : 'claude', why: 'A bigger original (' + size.w + '×' + size.h + ') replaced the Low quality one (' + c.w + '×' + c.h + ').', img: logoHttps(o.img), page: logoHttps(o.page), kind: str(o.kind).slice(0, 20),
        w: size.w, h: size.h, b: Math.max(0, Math.floor(+o.bytes || 0)), cand: str(o.file), run: str(o.run), at: str(o.now).slice(0, 16), year: c.year, alts: c.alts, was: { id: c.cand, link: '' }, tries: c.tries + 1, last: day, ref: c.ref, prev: logoCompact(c) };
      return { replaced: true, patch: { 'Logo Drive ID': n.cand, 'Logo Link': '', 'Logo Source': n.page, 'Logo Found': n.at, 'Logo Check': logoCheckText(n), 'Updated At': str(o.now).slice(0, 16) } };
    }
    var k = JSON.parse(logoCheckText(c)); k.tries = c.tries + 1; k.last = day;
    return { replaced: false, patch: { 'Logo Check': logoCheckText(k), 'Updated At': str(o.now).slice(0, 16) } };
  }
  /** Undo of a hunt's bigger original: the small logo and its tries come back, marked seen (Today doesn't ask again). */
  function logoPrevPatch(c, now) {
    var p = c.prev, n = { s: 'low', how: c.how, why: p.why || 'You undid the bigger original.', img: p.img, page: p.page, kind: p.kind, w: p.w, h: p.h, b: p.b, cand: p.cand, run: p.run, at: p.at, year: p.year, alts: c.alts, was: c.was, tries: Math.max(p.tries, c.tries), last: c.last || p.last, ref: c.ref, seen: true, sharp: p.sharp };  // bug-check: the hunt's try stays counted, so it isn't hunted again the next night
    return { 'Logo Drive ID': p.cand, 'Logo Link': '', 'Logo Source': p.page, 'Logo Found': p.at, 'Logo Check': logoCheckText(n), 'Updated At': str(now).slice(0, 16) };
  }
  /** The logo window's line for a Low quality logo: "Looked for a bigger one: 2 of 3 tries, last Nov 14" ('' before the first try). */
  function logoHuntLine(s) {
    var c = logoCheckRead(s && s.logoCheck); if (!c || logoFindState(s) !== 'low' || !c.tries) return '';
    return 'Looked for a bigger one: ' + c.tries + ' of ' + LOGO_HUNT_TRIES + ' tries' + (c.last ? ', last ' + fmtDate(c.last) : '') + (c.tries >= LOGO_HUNT_TRIES ? '. The app looks again next school year.' : '.');
  }
  /* ---- R-172 part 4 (row 24l): Make a sharper copy… of a Low quality logo. The page enlarges it on his computer (free, nothing sent anywhere);
   * the copy is a new file beside the original; the school stays Low quality, marked sharpened, and the monthly hunt goes on (a bigger
   * original found later replaces it the usual way). ---- */
  var LOGO_SHARP_SCALE = 4, LOGO_SHARP_MAX = 2000;
  /** The tag on a found logo: 'Found online', 'Found online · Low quality', '… · sharpened'; '' for his own or one not linked. */
  function logoFoundLabel(s) {
    var st = logoFindState(s), c = logoCheckRead(s && s.logoCheck);
    if (st === 'found') return 'Found online';
    if (st === 'low') return 'Found online · Low quality' + (c && c.sharp ? ' · sharpened' : '');
    return '';
  }
  /** Make a sharper copy… shows only for a Low quality logo (a sharpened one too). */
  function logoSharpOk(s) { return logoFindState(s) === 'low'; }
  /** The file to enlarge: always the small original found online, never an earlier sharper copy. */
  function logoSharpSource(s) { var c = logoCheckRead(s && s.logoCheck); return c ? (c.sharp ? c.sharp.from : c.cand) : ''; }
  /** The copy's size: 4 times, at most 2000 on the long side (null when the picture's size isn't known). */
  function logoSharpSize(w, h) {
    w = Math.floor(+w || 0); h = Math.floor(+h || 0); if (!w || !h) return null;
    var k = Math.min(LOGO_SHARP_SCALE, LOGO_SHARP_MAX / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
  }
  /** Use the sharper copy (o = { file, w, h, now }): the school's logo points at the new file, its Logo Check keeps where it was found and the
   * original's size (the hunt compares with it), plus sharp. An ordinary change, so Undo restores the small one. null when not Low quality. */
  function logoSharpPatch(s, o) {
    o = o || {}; var c = logoCheckRead(s && s.logoCheck); if (!c || !logoSharpOk(s) || !/^[A-Za-z0-9_-]{10,}$/.test(str(o.file))) return null;
    var k = JSON.parse(logoCheckText(c)); k.sharp = { from: c.sharp ? c.sharp.from : c.cand, w: Math.floor(+o.w || 0), h: Math.floor(+o.h || 0), at: str(o.now).slice(0, 16) }; k.cand = str(o.file);
    return { 'Logo Drive ID': k.cand, 'Logo Link': '', 'Logo Check': logoCheckText(k), 'Updated At': str(o.now).slice(0, 16) };
  }
  /** The yearly refresh (3303): logos the finder linked (Found online or Low quality, never one he picked with Use it, his folder's or Wylie's)
   * in an earlier school year and not yet checked this year, with no newer logo already waiting. */
  function logoRefreshDue(M, year) {
    year = str(year); if (!year) return [];
    return ((M && M.schools) || []).filter(function (s) {
      var st = logoFindState(s), c = logoCheckRead(s.logoCheck);
      if (s.aside || (st !== 'found' && st !== 'low') || !c || (c.s !== 'linked' && c.s !== 'low') || c.newer) return false;
      var seen = c.ref || c.year; return !!seen && seen < year;
    }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); });
  }
  /** The same picture (3304): the same address, or the same width, height and file size. */
  function logoSamePic(c, o) {
    o = o || {}; var img = logoHttps(o.img), size = o.size || {};
    if (!c) return false; if (img && img === c.img) return true;
    return !!(c.w && c.b && size.w === c.w && size.h === c.h && Math.floor(+o.bytes || 0) === c.b);
  }
  /** The refresh's result (o = { verdict, img, page, kind, size, bytes, file, now, year }): the same picture or nothing found marks it checked
   * this year; a different picture found never swaps by itself: it waits as Newer logo? beside the current one. { patch, newer } or null. */
  function logoRefreshPatch(s, o) {
    o = o || {}; var c = logoCheckRead(s && s.logoCheck), st = logoFindState(s); if (!c || (st !== 'found' && st !== 'low')) return null;
    var v = o.verdict || {}, k = JSON.parse(logoCheckText(c)), newer = false; k.ref = str(o.year).slice(0, 9);
    if ((v.s === 'linked' || v.s === 'low') && o.file && !logoSamePic(c, o)) {
      newer = true; k.newer = { cand: str(o.file), img: logoHttps(o.img), page: logoHttps(o.page), kind: str(o.kind).slice(0, 20), w: (o.size && o.size.w) || 0, h: (o.size && o.size.h) || 0,
        b: Math.max(0, Math.floor(+o.bytes || 0)), at: str(o.now).slice(0, 16), year: str(o.year).slice(0, 9), s: v.s, why: str(v.why).slice(0, 300) };
    }
    return { newer: newer, patch: { 'Logo Check': logoCheckText(k), 'Updated At': str(o.now).slice(0, 16) } };
  }
  /** Library › Schools › Needs work's Newer logo? list. */
  function logoNewerList(M) {
    return ((M && M.schools) || []).filter(function (s) { var c = logoCheckRead(s.logoCheck), st = logoFindState(s); return !!(c && c.newer && (st === 'found' || st === 'low')); })
      .sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  }
  /** Newer logo?'s two answers: Use the new one puts the newer file on (the old one kept for Undo and stays in Drive); Keep this one drops it. */
  function logoNewerAnswer(s, use, now) {
    var c = logoCheckRead(s && s.logoCheck); if (!c || !c.newer) return null;
    var w = c.newer, k;
    if (use) {
      k = { s: w.s === 'linked' && logoShort(w) >= LOGO_FIND_GOOD ? 'linked' : 'low', how: c.how, why: 'You picked the newer logo.', img: w.img, page: w.page, kind: w.kind, w: w.w, h: w.h, b: w.b, cand: w.cand,
        run: c.run, at: w.at, year: w.year || c.ref || c.year, ref: c.ref, alts: c.alts, was: { id: c.cand, link: '' }, tries: 0, last: '', seen: true };
      return { 'Logo Drive ID': w.cand, 'Logo Link': '', 'Logo Source': w.page, 'Logo Found': w.at, 'Logo Check': logoCheckText(k), 'Updated At': str(now).slice(0, 16) };
    }
    k = JSON.parse(logoCheckText(c)); delete k.newer;
    return { 'Logo Check': logoCheckText(k), 'Updated At': str(now).slice(0, 16) };
  }
  /** Today › Needs you (3300): "N new schools not looked for: this year's logo budget is used", while the overnight run's mark is this school year's. */
  function logoBudgetLine(M) {
    var S = (M && M.settings) || {}, yr = logoYearSpan(M && M.now).label;
    if (str(S[LOGO_BUDGET_OUT_KEY]) !== yr) return null;
    var n = ((M && M.schools) || []).filter(function (s) { return logoFindState(s) === 'todo'; }).length;
    return n ? { n: n, year: yr } : null;
  }
  /** Find logos online… asks first (3301) when the most a run can cost passes what's left this school year: { ask, most, left, fits } (fits = schools that fit). */
  function logoFindAskFirst(n, left) { var e = logoFindEstimate(n, left); return { ask: n > 0 && e.most > e.left + 1e-9, most: e.most, left: e.left, fits: Math.min(n, e.fits) }; }
  /* ---- 2.112.0 (R-125 part 3, decisions 2706–2709): Events › Library. One rule for the year's files, grouped by Game (the default; inside
   * a game, run of show order), School (the opponent), Sponsor or Kind. A rundown's versions are one line, newest first, the older folded under
   * it; so are the run of show PDFs the app made, which sit apart from what you attached ("Made by the app"). Board files are in it too. The
   * screen (src/view-library.js) only draws this. Read-and-place only: nothing here saves. */
  var LIB_BY = ['game', 'school', 'sponsor', 'kind'];
  var LIB_KIND_ORDER = ['Rundown', 'Run of show', 'Script', 'Media', 'Board', 'Other'];
  function libraryBy(v) { v = str(v).toLowerCase(); return LIB_BY.indexOf(v) >= 0 ? v : 'game'; }
  /** A file's line: what it is, where it lives, what to call it. f: an eventFiles item (or a row with no event, as one). */
  function libraryLine(M, ev, f, extra) {
    var r = f.row || {}, sp = str(r['Sponsor Key']), look = fileLook(f);
    if (!sp && str(r.Sponsor)) { var byName = sponsorList(M.db).filter(function (s) { return norm(s.name) === norm(r.Sponsor); }); if (byName.length === 1) sp = byName[0].key; }  // bug-check: an ad with the sponsor's name only joins its sponsor
    return Object.assign({ key: f.key, kind: f.kind, look: look.look, lookLabel: look.label, name: f.name, url: f.url, demo: f.demo, driveId: f.driveId,
      made: !!f.made, same: f.same || 1, sponsorKey: sp, sponsor: str(r.Sponsor), when: f.kind === 'Media' ? str(r.When) : '', playsAs: f.kind === 'Media' ? str(r['Plays As']) : '',
      button: f.kind === 'Board' ? str(r.Button) : '', ev: ev ? ev.key : '', evName: ev ? str(ev.name) : '', date: ev ? str(ev.date) : '', independent: !!(ev && ev.independent),
      boardOnly: !!(ev && ev.boardOnly), cancelled: !!(ev && ev.cancelled), version: 0, n: '', older: [] }, extra || {});
  }
  /** One game's lines: { attached, made }, attached in run of show order (the rundown first, then run of show files, scripts, media in the
   * order the run of show plays them, board files, others), versions folded (2708). */
  function libraryGameLines(M, ev) {
    var fs = eventFiles(M, ev), attached = [], made = [], rundowns = [], madeRos = [], madeAd = [];
    var vOf = function (f) { var m = / v(\d+)$/.exec(str(f.name).replace(/\.pdf$/i, '')); return m ? +m[1] : 0; };
    fs.forEach(function (f) {
      if (f.kind === 'Rundown') rundowns.push(f);
      else if (f.made && f.kind === 'Run of show') madeRos.push(f);
      else if (f.made) madeAd.push(f);
      else attached.push(f);
    });
    var newest = function (a, b, ver) { return ver(b) - ver(a) || str(b.row['Added At']).localeCompare(str(a.row['Added At'])) || b.key.localeCompare(a.key); };
    var fold = function (list, ver, extra) {
      if (!list.length) return null;
      list.sort(function (a, b) { return newest(a, b, ver); });
      return libraryLine(M, ev, list[0], Object.assign({ version: ver(list[0]), older: list.slice(1).map(function (f) { return libraryLine(M, ev, f, { version: ver(f) }); }) }, extra || {}));
    };
    var play = {}; try { var R = gameRundown(M, ev); rosPlayOrder(M, ev, R ? R.rd : null).list.forEach(function (f, i) { play[f.key] = { i: i, n: f.n }; }); } catch (e) { play = {}; }
    var rank = function (f) { var i = LIB_KIND_ORDER.indexOf(f.kind); return i < 0 ? LIB_KIND_ORDER.length : i; };
    attached.sort(function (a, b) {
      return rank(a) - rank(b) || (play[a.key] ? play[a.key].i : 1e6) - (play[b.key] ? play[b.key].i : 1e6) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key);
    });
    var out = [], rd = fold(rundowns, function (f) { return num(f.row.Version) || 1; });
    if (rd) out.push(rd);
    attached.forEach(function (f) { out.push(libraryLine(M, ev, f, { n: play[f.key] ? str(play[f.key].n) : '' })); });
    var ros = fold(madeRos, vOf), ad = fold(madeAd, function () { return 0; });
    if (ros) made.push(ros); if (ad) made.push(ad);
    return { attached: out, made: made };
  }
  /** The Library: { by, groups: [{ key, title, sub, past, files (lines, folded ones count once), attached, made }] }.
   * o: { by: 'game' | 'school' | 'sponsor' | 'kind' }. A file on several games is a line on each (one row per game). Games: upcoming first,
   * soonest at the top, then past games, latest first. Ads on a sponsor not on a game yet: under Sponsor and Kind, and at the end of Game. */
  function mediaLibrary(M, o) {
    o = o || {}; var by = libraryBy(o.by), today = str(M.now).slice(0, 10), groups = [], byKey = {};
    var evs = ((M.events || []).concat(M.boardEvents || [])).filter(function (ev) { return !ev.old; });
    var dateOf = function (ev) { return str(ev.startDT || ev.date); };
    evs.sort(function (a, b) {
      var pa = str(a.date) < today, pb = str(b.date) < today;
      return pa !== pb ? (pa ? 1 : -1) : pa ? dateOf(b).localeCompare(dateOf(a)) || a.key.localeCompare(b.key) : dateOf(a).localeCompare(dateOf(b)) || a.key.localeCompare(b.key);
    });
    var group = function (key, title, sub, past, at) {
      if (!byKey[key]) { byKey[key] = { key: key, title: title, sub: sub || '', past: !!past, attached: [], made: [], files: 0 }; if (at === 'end') byKey[key].last = true; groups.push(byKey[key]); }
      return byKey[key];
    };
    var loose = (M.db['Event Files'] || []).filter(function (r) { return !str(r['Event Key']) && !fileRule(r) && (!str(r['School Year']) || str(r['School Year']) === M.year); }).map(function (r) {
      var id = str(r['Drive ID']); return { key: str(r['File Key']), kind: fileKind(r.Kind), name: str(r.Name) || (id ? 'Drive file' : linkName(r.Link)), url: fileLink(r), driveId: id, demo: /^demo-/.test(id), same: 1, made: false, row: r };
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
    evs.forEach(function (ev) {
      var L = libraryGameLines(M, ev); if (!L.attached.length && !L.made.length) return;
      var past = str(ev.date) < today;
      if (by === 'game') { var g = group('ev:' + ev.key, str(ev.name), str(ev.date), past); g.attached = L.attached; g.made = L.made; return; }
      var put = function (gkey, title, line, made, at) { var gg = group(gkey, title, '', false, at); (made ? gg.made : gg.attached).push(line); };
      L.attached.concat(L.made).forEach(function (line) {
        if (by === 'school') {
          var s = str(ev.away) ? schoolFor(M, ev.away) : null;
          if (s) put('sc:' + s.key, s.name, line, line.made); else if (str(ev.away)) put('sx:' + norm(ev.away), str(ev.away), line, line.made); else put('none', 'No opponent', line, line.made, 'end');
        } else if (by === 'sponsor') {
          if (line.sponsorKey || line.sponsor) put('sp:' + (line.sponsorKey || norm(line.sponsor)), line.sponsor || line.sponsorKey, line, line.made); else put('none', 'No sponsor', line, line.made, 'end');
        } else put('k:' + line.kind, line.kind, line, line.made);
      });
    });
    loose.forEach(function (f) {
      var line = libraryLine(M, null, f);
      if (by === 'school') return;
      if (by === 'game') { group('loose', 'Ads not on a game yet', '', false, 'end').attached.push(line); return; }
      if (by === 'sponsor') { var sp = line.sponsorKey || norm(line.sponsor); if (sp) group('sp:' + sp, line.sponsor || sp, '', false).attached.push(line); else group('none', 'No sponsor', '', false, 'end').attached.push(line); return; }
      group('k:' + line.kind, line.kind, '', false).attached.push(line);
    });
    var kindRank = function (k) { var i = LIB_KIND_ORDER.indexOf(k); return i < 0 ? LIB_KIND_ORDER.length : i; };
    if (by === 'school' || by === 'sponsor') groups.sort(function (a, b) { return (a.last ? 1 : 0) - (b.last ? 1 : 0) || a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.key.localeCompare(b.key); });
    else if (by === 'kind') groups.sort(function (a, b) { return kindRank(a.title) - kindRank(b.title); });
    else groups.sort(function (a, b) { return (a.last ? 1 : 0) - (b.last ? 1 : 0); });  // stable: the games' order stays
    groups.forEach(function (g) { g.files = g.attached.length + g.made.length; delete g.last; });
    return { by: by, groups: groups };
  }
  /* R-158 part 1 (decisions 3068–3084): one status per game for each Library tab, and the one summary line the Library and the event page
   * share. Views draw these; they never work them out again. */
  var LIB_LEVEL_RANK = { cancel: 0, warn: 1, late: 1, info: 2, quiet: 3, ok: 4, past: 5 };
  /** A game's status on a Library tab: { level: cancel|warn|late|info|quiet|ok|past, text, n }. tab: 'media' (each game's TriCaster media:
   * Cancelled · Played · "N missing" (the warn Media checks) · No run of show · Ready), 'board' (Cancelled · Played · "N to reload" ·
   * "N of M loaded" when the load-by is within 7 days or past · "Load by <day>" further off · Ready), or neither: the worse of the two. */
  function libraryStatus(M, ev, tab, work) {  // work: the board work to judge, when not all of it (playbackLoadWork)
    if (!ev) return { level: 'quiet', text: '', n: 0 };
    var today = dayOf(M.now), past = isDate(ev.date) && ev.date < today;
    if (ev.cancelled) return { level: 'cancel', text: 'Cancelled', n: 0 };
    if (past) return { level: 'past', text: 'Played', n: 0 };
    if (tab === 'media') {
      var miss = mediaChecks(M, ev).filter(function (c) { return c.level === 'warn'; }).length;
      if (miss) return { level: 'warn', text: miss + ' missing', n: miss };
      if (!gameRundown(M, ev) && !ev.boardOnly) return { level: 'quiet', text: 'No run of show', n: 0 };
      return { level: 'ok', text: 'Ready', n: 0 };
    }
    if (tab === 'board') {
      var w = work || boardWork(M, ev), all = w.dak, re = w.buttons.filter(function (b) { return b.updated && !b.slideshow; }).length;  // Q-070: a slideshow is nothing to load
      if (re) return { level: 'warn', text: re + ' to reload', n: re };
      if (w.loaded) return { level: 'ok', text: 'Ready', n: 0 };
      var by = boardLoadBy(M, ev), soon = by && addDays(today, 7) >= by;
      // B-11 (EV-07): a red status says why it is red ("overdue", "due today"), not only a date
      if (!all) return { level: soon ? (by <= today ? 'late' : 'warn') : 'info', text: 'No media yet' + (soon && by <= today ? ' · ' + boardLateWord(by, today) : ''), n: 0 };
      if (soon) return { level: by < today ? 'late' : 'warn', text: (all - w.left) + ' of ' + all + ' loaded' + (by < today ? ' · overdue' : ''), n: w.left };
      return { level: 'info', text: 'Load by ' + fmtDate(by), n: w.left };
    }
    var a = libraryStatus(M, ev, 'media'), b = boardWork(M, ev).any ? libraryStatus(M, ev, 'board') : null;
    if (ev.boardOnly) return b || a;
    return b && LIB_LEVEL_RANK[b.level] < LIB_LEVEL_RANK[a.level] ? b : a;
  }
  /** The game's summary line (3069, 3075): "Board: 2 of 3 loaded, load by Tue Jan 5 · Media: 11 files · 1 missing". Parts with nothing are left out. */
  function mediaSummary(M, ev) {
    if (!ev) return '';
    var out = [], w = boardWork(M, ev);
    if (w.any) {
      var all = w.dak, re = w.buttons.filter(function (b) { return b.updated && !b.slideshow; }).length, by = boardLoadBy(M, ev);  // Q-070
      out.push('Display: ' + (!w.buttons.length ? 'no media yet' : !all ? 'nothing to load' : (w.loaded ? all : all - w.left) + ' of ' + all + ' loaded') + (re ? ', ' + re + ' to reload' : '') +
        (!w.loaded && by && !(isDate(ev.date) && ev.date < dayOf(M.now)) ? ', load by ' + fmtDate(by) + (by <= dayOf(M.now) ? ' (' + boardLateWord(by, dayOf(M.now)) + ')' : '') : ''));
    }
    if (!ev.boardOnly) {
      var n = libraryGameLines(M, ev).attached.filter(function (l) { return l.kind !== 'Board'; }).length;
      var miss = mediaChecks(M, ev).filter(function (c) { return c.level === 'warn'; }).length;
      if (n || miss) out.push('Media: ' + plural(n, 'file') + (miss ? ' · ' + miss + ' missing' : ''));
    }
    return out.join(' · ');
  }
  /** Q-172 step 4: he put this piece only on a Switcher or Replay, so it is loaded there by hand, never with the scoreboard's. A game pinned to
   * a Switcher or Replay is that system's own work: nothing on it is set apart. */
  function boardByHandOnly(M, ev, b) {
    var own = ev && ev.boardKey && M.boardByKey ? M.boardByKey[ev.boardKey] : null; if (own && own.active && boardIsMachine(own) && !boardHasCourier(own)) return false;
    var p = mediaPlaysOn(M, ev, b);
    return p.picked && p.keys.length > 0 && p.keys.every(function (k) { return !boardHasCourier(M.boardByKey[k]); });
  }
  /** Mark all loaded (3074): every board file of the game On Board, and the old event-wide tick off (the buttons say it now), as patches.
   * Q-172 step 4: media put only on a Switcher or Replay is left as it is. */
  function boardMarkAll(M, ev) {
    var w = boardWork(M, ev), out = [], byHand = false;
    w.buttons.forEach(function (b) { if (b.slideshow) return; if (!b.onBoard && boardByHandOnly(M, ev, b)) { byHand = true; return; } b.files.forEach(function (f) { if (!bool(f.row['On Board'])) out.push({ table: 'Event Files', key: f.key, fields: { 'On Board': true } }); }); });
    if (ev && ev.boardLoaded && !byHand) out.push({ table: 'Events', key: ev.key, fields: { 'Board Loaded': false } });
    return out;
  }
  /* R-158 part 1 (scope step 3; first scope part 1 steps 1–7): Library › Media in two panes. The left pane's rows (mediaGames) and the
   * right pane's table (mediaTable); one rule each, the screen only draws them. Board files live on Library › Board, not here. */
  var LIB_SHOW = ['game', 'school', 'venue', 'sponsor'];
  var LIB_KINDS = [['all', 'All'], ['video', 'Videos'], ['graphic', 'Graphics'], ['script', 'Scripts and reads'], ['ros', 'Run of show'], ['audio', 'Audio'], ['other', 'Other']];
  function libraryShow(v) { v = str(v).toLowerCase(); return LIB_SHOW.indexOf(v) >= 0 ? v : 'game'; }
  /** A game's media lines (no Board files): { attached, made }. */
  function mediaLines(M, ev) {
    var L = libraryGameLines(M, ev), notBoard = function (l) { return l.kind !== 'Board'; };
    return { attached: L.attached.filter(notBoard), made: L.made };
  }
  /** Ads on a sponsor that no game has yet (this school year). */
  function looseAdLines(M) {
    return (M.db['Event Files'] || []).filter(function (r) { return !str(r['Event Key']) && !fileRule(r) && (!str(r['School Year']) || str(r['School Year']) === M.year); }).map(function (r) {
      var id = str(r['Drive ID']);
      return libraryLine(M, null, { key: str(r['File Key']), kind: fileKind(r.Kind), name: str(r.Name) || (id ? 'Drive file' : linkName(r.Link)), url: fileLink(r), driveId: id, demo: /^demo-/.test(id), same: 1, made: false, row: r });
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** The left pane: { show, groups: [{ key, title, rows: [{ key, ev, title, date, sub, files, status, names (its files, for Find) }] }], first }. o: { show }.
   * Game: Next (the first game still to come), Coming up, Past (latest first), Not on a game yet (ads on a sponsor only). School: our school
   * (the game's Home School when it is one of Settings › Campuses), else "Both schools or other"; never the opponent (his Change on 2783).
   * Venue: each place. Sponsor: one row per sponsor, its status the worst of its games. A game is listed when it has media or a run of show. */
  function mediaGames(M, o) {
    o = o || {}; var show = libraryShow(o.show), today = dayOf(M.now), groups = [], byKey = {};
    var group = function (key, title) { if (!byKey[key]) { byKey[key] = { key: key, title: title, rows: [] }; groups.push(byKey[key]); } return byKey[key]; };
    var dateOf = function (ev) { return str(ev.startDT || ev.date); };
    var evs = (M.events || []).filter(function (ev) { return !ev.old && !ev.boardOnly; }).map(function (ev) {
      var L = mediaLines(M, ev), n = L.attached.length, miss = mediaChecks(M, ev).filter(function (c) { return c.level === 'warn'; }).length;
      return n || miss || gameRundown(M, ev) ? { ev: ev, L: L, n: n } : null;
    }).filter(Boolean);
    var up = evs.filter(function (x) { return str(x.ev.date) >= today; }).sort(function (a, b) { return dateOf(a.ev).localeCompare(dateOf(b.ev)) || a.ev.key.localeCompare(b.ev.key); });
    var past = evs.filter(function (x) { return str(x.ev.date) < today; }).sort(function (a, b) { return dateOf(b.ev).localeCompare(dateOf(a.ev)) || a.ev.key.localeCompare(b.ev.key); });
    var row = function (x) {
      var ev = x.ev, bits = [str(ev.type), str(ev.venue), plural(x.n, 'file')].filter(Boolean);
      return { key: ev.key, ev: ev.key, title: str(ev.name), date: str(ev.date), sub: bits.join(' · '), files: x.n, status: libraryStatus(M, ev, 'media'), names: x.L.attached.map(function (l) { return l.name; }) };
    };
    var next = up.filter(function (x) { return !x.ev.cancelled; })[0] || null, loose = looseAdLines(M);
    if (show === 'game') {
      if (next) group('next', 'Next').rows.push(row(next));
      up.forEach(function (x) { if (x !== next) group('up', 'Coming up').rows.push(row(x)); });
      past.forEach(function (x) { group('past', 'Past').rows.push(row(x)); });
      if (loose.length) group('loose', 'Not on a game yet').rows.push({ key: 'loose', ev: '', title: 'Ads not on a game', date: '', sub: plural(loose.length, 'sponsor file'), files: loose.length, status: { level: 'quiet', text: '', n: 0 }, names: loose.map(function (l) { return l.name; }) });
    } else if (show === 'sponsor') {
      var sp = {}, order = [];
      var add = function (line, ev) {
        var k = line.sponsorKey || norm(line.sponsor); if (!k) return;
        if (!sp[k]) { sp[k] = { key: 'sp:' + k, ev: '', title: line.sponsor || k, date: '', evs: {}, files: 0, worst: null, names: [] }; order.push(sp[k]); }
        var s = sp[k]; s.files++; if (s.names.indexOf(line.name) < 0) s.names.push(line.name);
        if (ev && !s.evs[ev.key]) { s.evs[ev.key] = 1; var st = libraryStatus(M, ev, 'media'); if (!s.worst || LIB_LEVEL_RANK[st.level] < LIB_LEVEL_RANK[s.worst.level]) s.worst = st; }
      };
      up.concat(past).forEach(function (x) { x.L.attached.forEach(function (l) { add(l, x.ev); }); });
      loose.forEach(function (l) { add(l, null); });
      order.sort(function (a, b) { return a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.key.localeCompare(b.key); });
      var g = order.length ? group('sponsors', 'Sponsors') : null;
      order.forEach(function (s) {
        var nev = Object.keys(s.evs).length;
        g.rows.push({ key: s.key, ev: '', title: s.title, date: '', sub: [plural(s.files, 'file'), nev ? 'on ' + plural(nev, 'game') : 'not on a game yet'].join(' · '), files: s.files, status: s.worst || { level: 'quiet', text: '', n: 0 }, names: s.names });
      });
    } else {
      var campus = {}; (M.db.Campuses || []).forEach(function (c) { if (str(c.School)) campus[norm(c.School)] = str(c.School); });
      var keyOf = show === 'school' ? function (ev) { var c = campus[norm(ev.home)]; return c ? ['s:' + norm(c), c] : ['zz', 'Both schools or other']; }
        : function (ev) { return str(ev.venue) ? ['v:' + norm(ev.venue), str(ev.venue)] : ['zz', 'No place yet']; };
      up.concat(past).forEach(function (x) { var k = keyOf(x.ev); group(k[0], k[1]).rows.push(row(x)); });
      groups.sort(function (a, b) { return (a.key === 'zz' ? 1 : 0) - (b.key === 'zz' ? 1 : 0) || a.title.toLowerCase().localeCompare(b.title.toLowerCase()); });
    }
    var all = [], first = ''; groups.forEach(function (g) { g.rows.forEach(function (r) { all.push(r.key); }); });
    if (next && all.indexOf(next.ev.key) >= 0) first = next.ev.key; else first = all[0] || '';  // the next game, wherever its group sits
    return { show: show, groups: groups, first: first };
  }
  /** The right pane: the picked game's (or sponsor's, or the loose ads') media as table rows, missing files as rows where the night plays
   * them. pick: a game's key, 'loose' or 'sp:<sponsor>'. o: { kind (LIB_KINDS), made (the app's PDFs too) }.
   * { rows: [{ key, n, name, sub, look, lookLabel, plays, length, sponsor, version, older, url, demo, missing, noWords, ev, evName, date }],
   *   counts: { all, video, … }, missing: [the warn checks], game: true when the rows are one game's }. */
  function mediaTable(M, pick, o) {
    o = o || {}; var kind = str(o.kind) || 'all', lines = [], miss = [], ev = M.eventByKey[pick] || null, game = !!ev;
    var asRow = function (l, e) {
      var row = ((M.db['Event Files'] || []).filter(function (x) { return str(x['File Key']) === l.key; })[0]) || {};
      var bits = [l.lookLabel + (l.playsAs && l.playsAs !== l.lookLabel ? ' (' + l.playsAs + ')' : '')];
      if (l.same > 1) bits.push('on ' + plural(l.same, 'game'));
      var rule = fileRule(row); if (rule) bits.push('every game that fits');  // R-125 part 4b
      return { every: rule ? fileRuleWords(rule) : '', key: l.key, n: str(l.n), name: l.name, sub: '', bits: bits, look: l.look, lookLabel: l.lookLabel, plays: l.when, length: l.kind === 'Media' ? str(row.Length) : '',
        sponsor: l.sponsor, version: l.version, older: l.older || [], url: l.url, demo: l.demo, made: l.made, missing: false, noWords: false,
        ev: l.ev, evName: l.evName, date: l.date, kind: l.kind, cancelled: l.cancelled };
    };
    if (ev) {
      var L = mediaLines(M, ev);
      lines = L.attached.map(function (l) { return asRow(l); });
      if (o.made) L.made.forEach(function (l) { lines.push(asRow(l)); });
      miss = mediaChecks(M, ev).filter(function (c) { return c.level === 'warn'; });
      var reads = {}; miss.forEach(function (c) { if (c.n === 2 && c.fileKey) reads[c.fileKey] = 1; });
      lines.forEach(function (x) { if (reads[x.key]) { x.noWords = true; x.bits.push('no words yet'); } });
      // the missing files, where the night plays them: before the first media line the run of show plays later
      var R = gameRundown(M, ev), po = rosPlayOrder(M, ev, R ? R.rd : null), at = {};
      po.list.forEach(function (f) { var rs = (f.rows || []).map(Number).filter(function (n) { return !isNaN(n); }); if (rs.length) at[f.key] = Math.min.apply(null, rs); });
      miss.filter(function (c) { return c.n === 1; }).forEach(function (c) {
        var m = { key: 'miss:' + c.id, n: '', name: c.name, sub: '', bits: ['Missing: the run of show plays it, but the game has no file'], look: 'other', lookLabel: 'Missing', plays: c.when, length: '', sponsor: '', version: 0, older: [],
          url: '', demo: false, made: false, missing: true, noWords: false, ev: ev.key, evName: str(ev.name), date: str(ev.date), kind: 'Media', check: c.id, seg: c.seg };
        var i = -1; if (typeof c.row === 'number') lines.some(function (x, j) { if (x.kind === 'Media' && at[x.key] !== undefined && at[x.key] > c.row) { i = j; return true; } return false; });
        if (i < 0) lines.push(m); else lines.splice(i, 0, m);
      });
    } else if (pick === 'loose' || pick.indexOf('sp:') === 0) {
      var spk = pick.slice(3), want = function (l) { return pick === 'loose' || (l.sponsorKey || norm(l.sponsor)) === spk; };
      var today = dayOf(M.now), evs = (M.events || []).filter(function (e) { return !e.old && !e.boardOnly; });
      evs.sort(function (a, b) { var pa = str(a.date) < today, pb = str(b.date) < today; return pa !== pb ? (pa ? 1 : -1) : pa ? str(b.date).localeCompare(str(a.date)) : str(a.date).localeCompare(str(b.date)); });
      if (pick !== 'loose') evs.forEach(function (e) { mediaLines(M, e).attached.forEach(function (l) { if (want(l)) lines.push(asRow(l)); }); });
      looseAdLines(M).forEach(function (l) { if (want(l)) { var x = asRow(l); x.bits.push('not on a game yet'); lines.push(x); } });
    }
    var counts = { all: 0 }; LIB_KINDS.forEach(function (k) { if (k[0] !== 'all') counts[k[0]] = 0; });
    lines.forEach(function (x) { if (x.missing) return; counts.all++; counts[x.look] = (counts[x.look] || 0) + 1; });
    if (kind !== 'all') lines = lines.filter(function (x) { return !x.missing && x.look === kind; });  // bug-check: a missing row shows only under All
    lines.forEach(function (x) { x.sub = x.bits.join(' · '); delete x.bits; });
    return { rows: lines, counts: counts, missing: miss, game: game };
  }
  /* R-179 part 1 (row 24s; decisions 3826–3829, 3837–3839): Library › Media as one table, one row per file (the Event Files rows of the same
   * file, by fileIdentity, are one row "on N games"; no Sheet change, 3838), with filters and Group by None · Game · School · Venue. One
   * rule; the screen only draws it. Part 2 adds the colour bands, the season strip, status and missing rows in the group headers. */
  var LIB_GROUPS = [['none', 'None'], ['game', 'Game'], ['school', 'School'], ['venue', 'Venue'], ['folder', 'Drive folder']];  // Q-153: Drive folder
  /* Q-153 (his Dec 11 design, from the Q-150 prototype): media by Drive folder. The server (apiMediaFolders) gives each media file's folder
   * path ("Sponsors › Taco Place", up to the PiRaiders folder or My Drive); here the files nest under their folders and subfolders, a folder's
   * count includes its subfolders, files under a top folder named "Archives" (the app's own Drive layout, DL_ARCH) or "Archived" stay hidden
   * until he shows the archive, and Date added sorts
   * newest first. One rule for Library › Media and the Media Organizer's small list; the screens only draw it. */
  var LIB_SORTS = [['usual', 'Usual'], ['added', 'Date added']];
  var FOLDER_SEP = ' › ';
  function librarySort(v) { return str(v) === 'added' ? 'added' : 'usual'; }
  /** A folder path is in the archive: its top folder is named "Archives" (Reorganize the Drive folder…'s, DL_ARCH) or "Archived". */
  function mediaFolderArchived(path) { return /^archive[sd]$/i.test(str(path).split(FOLDER_SEP)[0].trim()); }
  /** entries: [{ id, drive (its Drive ID, or ''), made (the app made it) }]; folders: { <Drive ID>: path } (null: not looked up yet);
   * o.archive: show the archive; o.pastYear: an older school year's files (the server doesn't look those up). →{ groups: [{ key ('f:<path>', 'nolook', 'nodrive'), title, path, depth, n (its files and its
   * subfolders'), rows: [entry ids directly in it], folder }] in folder order (a folder, then its subfolders, by name), then "Folder not
   * looked up" (a Drive file with no path), then "Not in Drive" (what the app made, a link with no Drive file); archived: entries hidden }. */
  function mediaFolderGroups(entries, folders, o) {
    o = o || {}; folders = folders || {};
    var nodes = Object.create(null), tops = [], nolook = [], nodrive = [], archived = 0;
    var node = function (path) {
      if (nodes[path]) return nodes[path];
      var parts = path.split(FOLDER_SEP), n = nodes[path] = { key: 'f:' + path, title: parts[parts.length - 1], path: path, depth: parts.length - 1, n: 0, rows: [], folder: true, kids: [] };
      if (parts.length > 1) node(parts.slice(0, -1).join(FOLDER_SEP)).kids.push(n); else tops.push(n);
      return n;
    };
    (entries || []).forEach(function (e) {
      var d = str(e.drive), p = d && !e.made ? str(Object.prototype.hasOwnProperty.call(folders, d) ? folders[d] : '').trim() : '';
      if (p && mediaFolderArchived(p) && !o.archive) { archived++; return; }
      if (p) node(p).rows.push(e.id); else if (d && !e.made) nolook.push(e.id); else nodrive.push(e.id);
    });
    var out = [], byName = function (a, b) { return a.title.toLowerCase().localeCompare(b.title.toLowerCase()) || a.path.localeCompare(b.path); };
    var count = function (n) { n.n = n.rows.length; n.kids.forEach(function (k) { n.n += count(k); }); return n.n; };
    var walk = function (L) { L.sort(byName).forEach(function (n) { out.push(n); walk(n.kids); }); };
    tops.forEach(count); walk(tops);
    out.forEach(function (n) { delete n.kids; });
    // Finish #25: the server maps only this school year's files, so an older year's say so rather than look like a lookup that failed
    if (nolook.length) out.push({ key: 'nolook', title: o.pastYear ? 'Past year: folders not looked up' : 'Folder not looked up', path: '', depth: 0, n: nolook.length, rows: nolook, folder: false });
    if (nodrive.length) out.push({ key: 'nodrive', title: 'Not in Drive', path: '', depth: 0, n: nodrive.length, rows: nodrive, folder: false });
    return { groups: out, archived: archived };
  }
  /** Finish #25: the school year whose Drive folders the server looks up (apiMediaFolders): the Active School Year, not the year the
   * masthead shows (M.year); M.year only when the Sheet names none. */
  function mediaFoldersYear(M) { return str(M && M.settings && M.settings['Active School Year']) || str(M && M.year); }
  /** Finish #25: a year (else the year on screen) is one the server doesn't look up: an older (or other) year than the Active School Year. */
  function mediaFoldersPastYear(M, year) { var a = mediaFoldersYear(M), y = str(year) || str(M && M.year); return !!a && !!y && y !== a; }
  /** Finish #25: the Drive IDs the server looks up, by its own rule (every kind; a row with no School Year counts as the Active School
   * Year's), whatever year is on screen, so the page never asks about a year the server leaves out. o.skip(row): leave a row out (one not
   * saved yet). → [Drive ID], each once. */
  function mediaFolderIds(M, o) {
    o = o || {}; var y = mediaFoldersYear(M), out = [], seen = {};
    ((M && M.db && M.db['Event Files']) || []).forEach(function (r) {
      var id = str(r && r['Drive ID']).trim(), ry = str(r && r['School Year']);
      if (!id || seen[id] || (ry && y && ry !== y) || (o.skip && o.skip(r))) return;
      seen[id] = 1; out.push(id);
    });
    seasonMediaDriveIds(M && M.db).forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  }
  function seasonMediaDriveIds(db) {
    var out = []; boardButtonList(db || {}).forEach(function (b) { if (b.active && b.driveId && out.indexOf(b.driveId) < 0) out.push(b.driveId); });
    return out;
  }
  /** The Media Organizer's small list by Drive folder: byEventMedia entries (their 'id:<Drive ID>' identities) through mediaFolderGroups.
   * o.M (the model the list is from): an older year's files say "Past year: folders not looked up" (Finish #25), as in Library › Media. */
  function mediaListFolders(list, folders, o) {
    folders = folders || {}; o = Object.assign({}, o || {});
    if (o.M && o.pastYear === undefined) o.pastYear = mediaFoldersPastYear(o.M);
    delete o.M;
    return mediaFolderGroups((list || []).map(function (x) {
      var ids = (x.ids || []).filter(function (i) { return i.indexOf('id:') === 0; }).map(function (i) { return i.slice(3); });
      var d = ids.filter(function (i) { return !!str(folders[i]); })[0] || ids[0] || '';
      return { id: x.id, drive: d, made: false };
    }), folders, o);
  }
  var LIB_TYPES = LIB_KINDS.concat([['board', 'Display']]);
  var LIB_WHEN = [['', 'Any time'], ['up', 'Coming up'], ['past', 'Past'], ['loose', 'Not on a game yet']];
  /** R-179 part 2 (3830, 3832): the colour bands inside a group, in this order (the run of show's colours, Board in its berry red). */
  var LIB_BANDS = [['ros', 'Run of show'], ['video', 'Videos'], ['graphic', 'Graphics'], ['audio', 'Audio'], ['script', 'Scripts and reads'], ['board', 'Display'], ['other', 'Other']];
  function libraryGroup(v) { v = str(v).toLowerCase(); return LIB_GROUPS.some(function (g) { return g[0] === v; }) ? v : 'none'; }
  /** The year a game belongs to: this school year, else the School Year its files carry (an older year's game). */
  function libEventYear(M, ev, rows) {
    if (!ev.old) return str(M.year);
    var y = ''; (rows || []).some(function (r) { y = str(r['School Year']); return !!y; });
    return y || 'Earlier';
  }
  /** Library › Media's table. o: { group, type (a LIB_TYPES key), game (an event key), school ('s:<name>' | 'both'), venue (a place's
   * norm), sponsor (a sponsor key or name's norm), when (LIB_WHEN), made (the app's PDFs too), year } (tri, On the TriCaster only, went with Next game: Q-027 part 1a).
   * → { group, rows: [file], groups: [{ key, title, sub, past, rows: [file ids] }], counts: { all, video, …, board }, options: { games,
   *   schools, venues, sponsors, years }, on (filters on, Type and Group by not counted), year }.
   * A file: { id, key (the row its buttons act on: its next game's, else its latest), keys, ev, name, look, lookLabel, kind, games:
   *   [{ key, date, name, past, cancelled, school, venue, row (its Event Files row on that game) }] by date, next ({ key, date, name } or null), plays (When), length, sponsor,
   *   sponsorKey, version, older, url, demo, made, loose, every, drive (its Drive ID), added (YYYY-MM-DD) }.
   * Q-153: o.folders ({ <Drive ID>: path }, Group by Drive folder), o.archive (show the archive), o.sort ('usual' | 'added'); a group also
   * carries path, depth, n (its files and its subfolders') and folder; the result carries sort, archived (hidden) and archive. */
  function libraryFiles(M, o) {
    o = o || {}; var group = libraryGroup(o.group), today = dayOf(M.now), type = str(o.type) || 'all', byId = {}, order = [], sort = librarySort(o.sort);
    var rowsByKey = {}; (M.db['Event Files'] || []).forEach(function (r) { if (r) rowsByKey[str(r['File Key'])] = r; });
    var campus = {}; (M.db.Campuses || []).forEach(function (c) { if (str(c.School)) campus[norm(c.School)] = str(c.School); });
    var years = {}, want = str(o.year) || str(M.year);
    var decks = Object.create(null); (M.db['Event Files'] || []).forEach(function (r) { var d = slideDeckIdOf(r && r.Data); if (d) decks[d] = 1; });  // Q-154: decks that have pictures
    var old = slideshowOld(M);
    var add = function (l, ev, made) {
      var row = rowsByKey[l.key] || {}, show = l.kind === 'Rundown' || made ? '' : slideshowOfRow(row, decks, old), id = l.kind === 'Rundown' || made ? 'k:' + l.key : show || fileIdentity(row);  // Q-154: a slideshow is one row
      var f = byId[id];
      if (!f) {
        var look = l.kind === 'Board' ? { look: 'board', label: 'Display' } : { look: l.look, label: l.lookLabel };
        f = byId[id] = { id: id, key: l.key, keys: [], ev: '', name: l.name, look: look.look, lookLabel: look.label + (l.playsAs && l.playsAs !== look.label ? ' (' + l.playsAs + ')' : ''), kind: l.kind, games: [], next: null,
          plays: l.when, length: l.kind === 'Media' ? str(row.Length) : '', sponsor: l.sponsor, sponsorKey: l.sponsorKey, version: l.version, older: l.older || [], url: l.url, demo: l.demo,
          made: !!made, loose: !ev, every: fileRule(row) ? fileRuleWords(fileRule(row)) : '', latest: '' };
        order.push(f);
      }
      if (f.keys.indexOf(l.key) < 0) f.keys.push(l.key);
      if (show) {  // Q-154: its pictures (each file once) and, for a deck, the deck's own file
        var fid = byEventFileIds([byEventRowFile(row)])[0], isDeck = show === 'deck:' + str(row['Drive ID']);
        f.show = show.indexOf('deck:') === 0 ? 'deck' : 'pictures'; f.parts = f.parts || [];
        if (!f.parts.some(function (p) { return p.fid === fid; })) f.parts.push({ fid: fid, key: l.key, name: str(row.Name) || l.name, deck: isDeck, label: str(row.Button) });
        if (f.show === 'pictures') f.title = slideshowRowTitle(row, old);
      }
      if (ev && !f.games.some(function (g) { return g.key === ev.key; })) {
        f.loose = false;
        var c = campus[norm(ev.home)];
        f.games.push({ key: ev.key, date: str(ev.date), at: str(ev.startDT || ev.date), name: str(ev.name), past: isDate(ev.date) && str(ev.date) < today, cancelled: !!ev.cancelled, school: c || '', venue: str(ev.venue), type: str(ev.type), row: l.key });
      }
      return f;
    };
    var yr = {}, pos = {};  // R-179 part 2: each game's school year (the season strip) and each file's place in its game's play order (the bands)
    var at = function (ev, f, i) { if (f && pos[ev.key + '|' + f.id] === undefined) pos[ev.key + '|' + f.id] = i; };
    // R-179 part 3 (3834): a Board only event (M.boardEvents) brings its board files too, as plain rows; nothing else of it
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
      var y = yr[ev.key] = libEventYear(M, ev, ev.old ? (M.db['Event Files'] || []).filter(function (r) { return str(r['Event Key']) === ev.key; }) : []);
      var L = libraryGameLines(M, ev), att = ev.boardOnly ? L.attached.filter(function (l) { return l.kind === 'Board'; }) : L.attached, made = ev.boardOnly ? [] : L.made;
      if (!att.length && !made.length) return;
      years[y] = 1; if (y !== want) return;
      att.forEach(function (l, i) { at(ev, add(l, ev, false), i); });
      if (o.made) made.forEach(function (l, i) { at(ev, add(l, ev, true), 1000 + i); });
    });
    years[str(M.year)] = 1;
    if (want === str(M.year)) looseAdLines(M).forEach(function (l) { add(l, null, false); });
    if (want === str(M.year)) librarySeason(M, byId, order, campus, today);
    order.forEach(function (f) {
      f.games.sort(function (a, b) { return a.at.localeCompare(b.at) || a.key.localeCompare(b.key); });
      var up = f.games.filter(function (g) { return !g.past && !g.cancelled; }), played = f.games.filter(function (g) { return g.past && !g.cancelled; });
      var pick = up[0] || played[played.length - 1] || f.games[f.games.length - 1] || null;  // bug-check: a played game before a cancelled one
      var own = function (l) { return l.filter(function (g) { return !!g.row; }); }, mine = own(up)[0] || own(played).pop() || own(f.games).pop() || null;
      f.next = up[0] ? { key: up[0].key, date: up[0].date, name: up[0].name } : null;
      if (mine) { f.ev = mine.key; f.key = mine.row; } else if (pick) f.ev = pick.key;
      f.games.forEach(function (g) { delete g.at; });
      // Q-153: its Drive file (its rows share it) and when it was added (the earliest Added At of its rows)
      f.drive = ''; f.added = '';
      f.keys.forEach(function (k) { var r = rowsByKey[k] || {}, a = str(r['Added At']).slice(0, 10); if (!f.drive) f.drive = str(r['Drive ID']); if (isDate(a) && (!f.added || a < f.added)) f.added = a; });
      (f.season || []).forEach(function (b) { if (!f.drive) f.drive = b.driveId; if (!f.keys.length && isDate(b.added) && (!f.added || b.added < f.added)) f.added = b.added; });
      // Q-154: a slideshow's one row: named by its title (a deck: the deck's file, else the name its pictures play under), its pictures in
      // play order (the deck's own file is not one of them), "Slideshow from Google Slides" or "Slideshow of pictures"
      if (f.show) {
        var deckPart = f.parts.filter(function (p) { return p.deck; })[0];
        f.pics = f.parts.filter(function (p) { return !p.deck; }).sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }) || a.key.localeCompare(b.key); });
        f.name = f.show === 'pictures' ? (f.title || f.name) : deckPart ? deckPart.name : (f.pics.map(function (p) { return p.label; }).filter(Boolean)[0] || f.name);
        f.lookLabel = f.show === 'deck' ? 'Slideshow from Google Slides' : 'Slideshow of pictures';
        if (deckPart) { f.drive = str((rowsByKey[deckPart.key] || {})['Drive ID']) || f.drive; f.url = fileLink(rowsByKey[deckPart.key] || {}) || f.url; }  // Open opens the deck
        delete f.parts;
      }
    });
    // R-179 part 2 (3831): the season strip of a file on several games: this school year's games of the kinds it plays on (not cancelled,
    // not independent), by date, filled where it plays, each in its home school's colour (the post colours, decision 797)
    var cols = postColors(M.settings);
    var season = (M.events || []).concat(M.boardEvents || []).filter(function (e) { return isDate(e.date) && yr[e.key] === want; })  // R-179 part 3 bug-check: a Board only event it is on has its dot
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || str(a.startDT).localeCompare(str(b.startDT)) || a.key.localeCompare(b.key); });
    order.forEach(function (f) {
      f.strip = [];
      if (f.games.length < 2) return;
      var types = {}, on = {}; f.games.forEach(function (g) { types[norm(g.type)] = 1; on[g.key] = 1; });
      f.strip = season.filter(function (e) { return on[e.key] || (types[norm(e.type)] && !e.independent && !e.cancelled && !e.boardOnly); }).map(function (e) {  // bug-check: a game it is on always has its dot
        return { key: e.key, date: str(e.date), name: str(e.name), color: postColorFor(M, e, cols), on: !!on[e.key], past: str(e.date) < today };
      });
    });
    // the filters' choices come from every file of the year, before any filter
    var opts = { games: [], schools: [], venues: [], sponsors: [], years: Object.keys(years).sort().reverse() }, seen = {};
    var once = function (list, k, v) { if (!k || seen[list + k]) return; seen[list + k] = 1; opts[list].push([k, v]); };
    var onGame = {}; order.forEach(function (f) { f.games.forEach(function (g) { onGame[g.key] = 1; }); });
    var evOrder = (M.events || []).concat(M.boardEvents || []).filter(function (e) { return onGame[e.key]; })
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
    evOrder.forEach(function (e) { once('games', e.key, (isDate(e.date) ? fmtDate(e.date, { weekday: false }) + ' · ' : '') + str(e.name)); var c = campus[norm(e.home)]; if (c) once('schools', 's:' + norm(c), c); if (str(e.venue)) once('venues', norm(e.venue), str(e.venue)); });
    if (opts.schools.length > 1) opts.schools.push(['both', 'Both schools']);
    order.forEach(function (f) { var k = f.sponsorKey || norm(f.sponsor); if (k) once('sponsors', k, f.sponsor || k); });
    opts.venues.sort(function (a, b) { return a[1].toLowerCase().localeCompare(b[1].toLowerCase()); });
    opts.sponsors.sort(function (a, b) { return a[1].toLowerCase().localeCompare(b[1].toLowerCase()); });
    var schoolsOf = function (f) { var s = {}; f.games.forEach(function (g) { if (g.school) s['s:' + norm(g.school)] = g.school; }); return s; };
    var pass = function (f) {
      if (o.game && !f.games.some(function (g) { return g.key === o.game; })) return false;
      if (o.school) { var s = Object.keys(schoolsOf(f)); if (o.school === 'both' ? s.length < 2 : s.indexOf(o.school) < 0) return false; }
      if (o.venue && !f.games.some(function (g) { return norm(g.venue) === o.venue; })) return false;
      if (o.sponsor && (f.sponsorKey || norm(f.sponsor)) !== o.sponsor) return false;
      if (o.when === 'up' && !f.next) return false;
      if (o.when === 'past' && !(f.games.length && f.games.every(function (g) { return g.past; }))) return false;  // bug-check: a cancelled game still to come isn't Past
      if (o.when === 'loose' && !f.loose) return false;
      return true;
    };
    var kept = order.filter(pass), arch = [];
    // Q-153: under Drive folder, files under a top folder named "Archived" stay out until he shows the archive
    var folders = o.folders || {}, inArchive = function (f) { return !f.made && !!f.drive && mediaFolderArchived(folders[f.drive]); };
    if (group === 'folder' && !o.archive) { arch = kept.filter(inArchive); kept = kept.filter(function (f) { return !inArchive(f); }); }
    var counts = { all: kept.length };
    LIB_TYPES.forEach(function (k) { if (k[0] !== 'all') counts[k[0]] = 0; });
    kept.forEach(function (f) { counts[f.look] = (counts[f.look] || 0) + 1; });
    if (type !== 'all') { kept = kept.filter(function (f) { return f.look === type; }); arch = arch.filter(function (f) { return f.look === type; }); }
    // the plain table: coming up first by next game, then past (latest game first), then not on a game yet; by name inside
    var lastAt = function (f) { return f.games.length ? f.games[f.games.length - 1].date : ''; };
    kept.sort(function (a, b) {
      var ra = a.next ? 0 : a.games.length ? 1 : 2, rb = b.next ? 0 : b.games.length ? 1 : 2;
      return ra - rb || (ra === 0 ? a.next.date.localeCompare(b.next.date) : ra === 1 ? lastAt(b).localeCompare(lastAt(a)) : 0) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.id.localeCompare(b.id);
    });
    // Q-153: Date added: newest first (a file with no Added At last), by name inside a day
    if (sort === 'added') kept.sort(function (a, b) { return (b.added ? 1 : 0) - (a.added ? 1 : 0) || b.added.localeCompare(a.added) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.id.localeCompare(b.id); });
    var groups = [], gk = {};
    var gameOk = function (g) {  // bug-check: under Group by Game, the When and School filters pick the games too
      if (o.game && g.key !== o.game) return false;
      if (o.when === 'up' && (g.past || g.cancelled)) return false;
      if (o.when === 'past' && !g.past) return false;
      if (o.school && o.school !== 'both' && 's:' + norm(g.school) !== o.school) return false;
      return true;
    };
    var put = function (key, title, sub, past, f) {
      if (!gk[key]) { gk[key] = { key: key, title: title, sub: sub || '', past: !!past, rows: [], bands: [], ev: '', next: false, status: null, summary: '', board: false, missing: [], path: '', depth: 0, n: 0, folder: false }; groups.push(gk[key]); }
      if (f && gk[key].rows.indexOf(f.id) < 0) gk[key].rows.push(f.id);
    };
    if (group === 'folder') {  // Q-153: nested folders, then Folder not looked up, then Not in Drive
      mediaFolderGroups(kept.map(function (f) { return { id: f.id, drive: f.drive, made: f.made }; }), folders, { archive: true, pastYear: mediaFoldersPastYear(M, want) }).groups.forEach(function (x) {
        put(x.key, x.title, '', false, null);
        var G = gk[x.key]; G.path = x.path; G.depth = x.depth; G.n = x.n; G.folder = x.folder; G.rows = x.rows.slice();
      });
    } else if (group === 'game') {
      var evs = {}; kept.forEach(function (f) { f.games.forEach(function (g) { if (gameOk(g)) (evs[g.key] = evs[g.key] || { g: g, files: [] }).files.push(f); }); });
      var list = Object.keys(evs).map(function (k) { return evs[k]; });
      var nextG = list.filter(function (x) { return !x.g.past && !x.g.cancelled && isDate(x.g.date) && !(M.eventByKey[x.g.key] || {}).boardOnly; }).sort(function (a, b) { return a.g.date.localeCompare(b.g.date) || a.g.key.localeCompare(b.g.key); })[0];
      list.sort(function (a, b) { var pa = a.g.past ? 1 : 0, pb = b.g.past ? 1 : 0; return pa - pb || (pa ? b.g.date.localeCompare(a.g.date) : a.g.date.localeCompare(b.g.date)) || a.g.key.localeCompare(b.g.key); });
      list.forEach(function (x) {
        var g = x.g, sub = [x === nextG ? 'Next' : g.past ? 'Past' : 'Coming up', str(g.venue), plural(x.files.length, 'file')].filter(Boolean).join(' · ');
        x.files.forEach(function (f) { put('ev:' + g.key, (isDate(g.date) ? fmtDate(g.date) + ' · ' : '') + g.name, sub, g.past, f); });
        // R-179 part 2 (3837, 3940): what the old game pane said sits in the game's header: its status, its summary, its missing files
        var G = gk['ev:' + g.key], ev = M.eventByKey[g.key];
        if (!G || !ev) return;
        if (ev.boardOnly) { G.ev = g.key; G.sub = ['Unstaffed', G.sub].join(' · '); G.board = true; return; }  // R-179 part 3: board work, no media status or checks
        G.ev = g.key; G.next = x === nextG; G.status = libraryStatus(M, ev, 'media'); G.summary = mediaSummary(M, ev); G.board = boardWork(M, ev).any;
        if (!g.past && !ev.cancelled && type === 'all' && !o.sponsor) G.missing = mediaChecks(M, ev).filter(function (c) { return c.level === 'warn'; }).map(function (c) { return { id: str(c.id), name: str(c.name), text: str(c.text), add: c.n === 1 }; });
      });
      kept.filter(function (f) { return f.loose; }).forEach(function (f) { put('loose', 'Not on a game yet', 'Ads on a sponsor that no game has yet', false, f); });
    } else if (group === 'school') {
      kept.forEach(function (f) {
        var s = schoolsOf(f), ks = Object.keys(s);
        if (o.school && o.school !== 'both' && s[o.school]) put(o.school, s[o.school], '', false, f);  // bug-check: the school picked, not Both schools
        else if (ks.length > 1) put('both', 'Both schools', 'Files on both schools’ games', false, f);
        else if (ks.length === 1) put(ks[0], s[ks[0]], '', false, f);
        else if (f.loose) put('loose', 'Not on a game yet', '', false, f);
        else put('zz', 'Other games', 'Games with no home school of ours', false, f);
      });
      var rank = function (g) { return g.key === 'both' ? 1 : g.key === 'zz' ? 2 : g.key === 'loose' ? 3 : 0; };
      groups.sort(function (a, b) { return rank(a) - rank(b) || a.title.toLowerCase().localeCompare(b.title.toLowerCase()); });
    } else if (group === 'venue') {
      kept.forEach(function (f) {
        var vs = {}; f.games.forEach(function (g) { if (!o.venue || norm(g.venue) === o.venue) if (gameOk(g)) vs[str(g.venue) ? 'v:' + norm(g.venue) : 'zz'] = str(g.venue) || 'No place yet'; });
        Object.keys(vs).forEach(function (k) { put(k, vs[k], '', false, f); });
        if (f.loose) put('loose', 'Not on a game yet', '', false, f);
      });
      var vrank = function (g) { return g.key === 'zz' ? 1 : g.key === 'loose' ? 2 : 0; };
      groups.sort(function (a, b) { return vrank(a) - vrank(b) || a.title.toLowerCase().localeCompare(b.title.toLowerCase()); });
    }
    groups.forEach(function (g) { if (group !== 'game') g.sub = plural(group === 'folder' ? g.n : g.rows.length, 'file') + (g.sub ? ' · ' + g.sub : ''); });
    // R-179 part 2 (3830): inside every group the files stack in bands by type (LIB_BANDS); inside a game a band keeps the night's play order
    var bandOf = {}; LIB_BANDS.forEach(function (b, i) { bandOf[b[0]] = i; });
    groups.forEach(function (g) {
      if (sort === 'added') { var ix = {}; kept.forEach(function (f, i) { ix[f.id] = i; }); g.rows.sort(function (a, b) { return ix[a] - ix[b]; }); g.bands = []; return; }  // Q-153: newest first, no type bands
      var evk = g.key.indexOf('ev:') === 0 ? g.key.slice(3) : '', idx = {};
      g.rows.forEach(function (id, i) { idx[id] = i; });
      var rank = function (id) { var b = bandOf[byId[id].look]; return b === undefined ? LIB_BANDS.length - 1 : b; };
      var play = function (id) { var v = evk ? pos[evk + '|' + id] : undefined; return v === undefined ? 1e6 + idx[id] : v; };
      g.rows.sort(function (a, b) { return rank(a) - rank(b) || play(a) - play(b) || idx[a] - idx[b]; });
      g.bands = [];
      g.rows.forEach(function (id) { var b = LIB_BANDS[rank(id)], last = g.bands[g.bands.length - 1]; if (!last || last.look !== b[0]) g.bands.push(last = { look: b[0], label: b[1], rows: [] }); last.rows.push(id); });
    });
    var on = ['game', 'school', 'venue', 'sponsor', 'when'].filter(function (k) { return !!str(o[k]); }).length + (o.made ? 1 : 0) + (want !== str(M.year) ? 1 : 0);
    return { group: group, rows: kept, groups: groups, counts: counts, options: opts, on: on, year: want, pastN: groups.filter(function (g) { return g.past; }).length, sort: sort, archived: arch.length, archive: !!o.archive };
  }
  function librarySeason(M, byId, order, campus, today) {
    seasonMediaButtons(M).forEach(function (bb) {
      var sf = seasonButtonFile(M, bb), id = fileIdentity(sf.row), bd = M.boardByKey[bb.board], f = byId[id];
      if (!f) {
        f = byId[id] = { id: id, key: '', keys: [], ev: '', name: bb.label, look: 'board', lookLabel: 'Display' + (str(sf.row['Plays As']) === 'Video' ? ' (Video)' : ''), kind: 'Board', games: [], next: null,
          plays: '', length: '', sponsor: '', sponsorKey: '', version: '', older: [], url: bb.url, demo: bb.demo, made: false, loose: false, every: '', latest: '' };
        order.push(f);
      }
      (f.season = f.season || []).push({ key: bb.key, board: bb.board, boardName: bd.name, driveId: bb.driveId, added: str(bb.row['Updated At']).slice(0, 10) });
      (M.events || []).forEach(function (ev) {
        if (!seasonButtonFits(M, bb, ev) || f.games.some(function (g) { return g.key === ev.key; })) return;
        f.games.push({ key: ev.key, date: str(ev.date), at: str(ev.startDT || ev.date), name: str(ev.name), past: str(ev.date) < today, cancelled: false, school: campus[norm(ev.home)] || '', venue: str(ev.venue), type: str(ev.type), row: '', season: true });
      });
    });
  }
  function seasonMediaRow(M, key) {
    var bb = seasonMediaButtons(M).filter(function (b) { return b.key === str(key); })[0];
    return bb ? Object.assign({}, seasonButtonFile(M, bb).row, { 'School Year': str(M.year), 'Event Key': '' }) : null;
  }
  function seasonButtonSport(M, key) {
    var s = (boardSports(M).all || []).filter(function (x) { return (x.set || []).some(function (b) { return b.key === str(key); }); })[0];
    return s ? s.id : '';
  }
  /** R-178 part 1b (3856, 3845): an event's Files tab as the Library's table for that one game. The rows come from libraryFiles (filtered to
   * the game, with the app's PDFs, versions folded), in its bands and play order, without the board's files (Board has its tab) or the
   * rundowns (the Run of show tab's Stored copies). Each row points at this game's copy (its Event Files row) and carries what the tab edits.
   * o: { type (a LIB_TYPES key, 'all') } (notTri, Not on the TriCaster, went with Next game: Q-027 part 1a).
   * → { bands: [{ look, label, rows: [file] }], rows, counts: { all, <look>: N }, shown: N }. A file adds: row (its Event Files
   *   row here), crew, adCopy, playsAs, driveId, rule (a file on every game that fits). */
  function eventFilesTable(M, ev, o) {
    o = o || {}; var type = str(o.type) || 'all', out = { bands: [], rows: [], counts: { all: 0 }, shown: 0 };
    if (!ev || !ev.key) return out;
    var mine = (M.db['Event Files'] || []).filter(function (r) { return r && str(r['Event Key']) === ev.key; });
    var D = libraryFiles(M, { group: 'game', game: ev.key, made: true, year: libEventYear(M, ev, mine) });
    var g = (D.groups || []).filter(function (x) { return x.key === 'ev:' + ev.key; })[0]; if (!g) return out;
    var byId = {}; D.rows.forEach(function (x) { byId[x.id] = x; });
    // bug-check: a file on every game that fits has no Event Key (its row is found among all rows), and a file twice on one game is two rows
    var rowsByKey = {}; (M.db['Event Files'] || []).forEach(function (r) { if (r) rowsByKey[str(r['File Key'])] = r; });
    var onGame = {}; eventFiles(M, ev).forEach(function (f) { onGame[f.key] = 1; });
    (g.bands || []).forEach(function (b) {
      if (b.look === 'board') return;
      var list = [];
      b.rows.forEach(function (id) {
        var x = byId[id]; if (!x || x.kind === 'Rundown' || x.kind === 'Board') return;
        var here = x.games.filter(function (h) { return h.key === ev.key; })[0], first = here ? here.row : x.key, seen = {};
        [first].concat(x.keys || []).forEach(function (key) {
        var r = rowsByKey[key]; if (!r || seen[key] || !onGame[key]) return; seen[key] = 1;
        var f = Object.assign({}, x, { key: key, name: key === first ? x.name : str(r.Name) || x.name, ev: ev.key, row: r, crew: bool(r['Crew Can See']), adCopy: !!str(r['Ad Copy']), playsAs: x.kind === 'Media' ? str(r['Plays As']) : '',
          plays: x.kind === 'Media' ? str(r.When) : '', length: x.kind === 'Media' ? str(r.Length) : '', driveId: str(r['Drive ID']), rule: fileRule(r) || null, look: x.look });
        out.counts.all++; out.counts[f.look] = (out.counts[f.look] || 0) + 1;
        out.rows.push(f);
        if (type !== 'all' && f.look !== type) return;
        list.push(f);
        });
      });
      if (list.length) out.bands.push({ look: b.look, label: b.label, rows: list });
      out.shown += list.length;
    });
    return out;
  }
  /* R-158 part 4 (decisions 2791–2793, 2977, 3079): Clean up… on Library › Media. One rule for what it offers; the window only draws it.
   * Groups, in order (a file is in one group only, the first that fits):
   *   unused    Not on any button or event: files the app made or filed that no row of any year uses (the server finds them in Drive:
   *             o.unused = [{ id, name, where, at }]). Ticked; they go to Google Drive's trash (30 days), Undo takes them out.
   *   older     Older run of show versions: a game's older rundowns and the app's older run of show PDFs (the newest of each stays). Ticked.
   *   cancelled Files on cancelled games. Ticked.
   *   twice     The same file twice on one game (the oldest row stays). Ticked.
   *   unplayed  Media the night never played: games already played whose run of show plays none of its rows. Not ticked: look first.
   * The last four take the rows off the library; the files stay in Drive (2792). Never offered (2793): anything a game still to come plays,
   * a game's newest run of show, board files, sponsor ads not on a game, a file on every game that fits, independent games, last year's files.
   * → { groups: [{ id, label, tag, trash, tick, rows: [{ id, key | fileId, name, sub, ev }] }], trash: N, off: N, count: N }. */
  var LIB_CLEAN_GROUPS = [
    ['unused', 'Not on any game', 'To Drive’s trash', true, true],
    ['older', 'Older run of show versions', 'Off the library · stays in Drive', false, true],
    ['cancelled', 'Files on cancelled games', 'Off the library · stays in Drive', false, true],
    ['twice', 'The same file twice on one game', 'Off the library · stays in Drive', false, true],
    ['unplayed', 'Media the night never played', 'Not ticked: look first', false, false]
  ];
  /** Backlog B-26 (the hunter's serious item, Nov 15): every Drive file id a row names, the one rule for "used" behind Clean up…'s
   * "Not on any button or event" (apiLibraryUnused on the server, the preview's fake server, and the page, whose tables include changes
   * not saved yet): an Event Files row of any year (Drive ID, Link, an id in its Notes), a board button (Drive ID, Link), an Item Log
   * row (File ID). → { id: true }. */
  function libraryUsedIds(db) {
    db = db || {}; var used = {}, note = /[A-Za-z0-9_-]{20,}/g;
    (db['Event Files'] || []).forEach(function (r) {
      if (!r) return; var id = str(r['Drive ID']); if (id) used[id] = true;
      var l = driveFileId(str(r.Link)); if (l) used[l] = true;
      (str(r.Notes).match(note) || []).forEach(function (t) { used[t] = true; });  // "Original: …", "Shortcut in the game folder: …"
    });
    (db['Board Buttons'] || []).forEach(function (r) { if (!r) return; var id = str(r['Drive ID']); if (id) used[id] = true; var l = driveFileId(str(r.Link)); if (l) used[l] = true; });
    (db['Item Log'] || []).forEach(function (r) { if (!r) return; var id = str(r['File ID']); if (id) used[id] = true; });
    return used;
  }
  function libraryCleanup(M, o) {
    o = o || {}; var today = dayOf(M.now), groups = {}, taken = {};
    LIB_CLEAN_GROUPS.forEach(function (g) { groups[g[0]] = { id: g[0], label: g[1], tag: g[2], trash: g[3], tick: g[4], rows: [] }; });
    var seenId = {}, inUse = libraryUsedIds(M.db);  // B-26: a file a row on the page names (saved or not) is never offered for the trash
    (o.unused || []).forEach(function (f) {
      var id = str(f && f.id); if (!/^[A-Za-z0-9_-]{10,}$/.test(id) || seenId[id] || inUse[id]) return; seenId[id] = 1;
      groups.unused.rows.push({ id: 'id:' + id, fileId: id, name: str(f.name) || 'Drive file', sub: [str(f.where), isDate(str(f.at).slice(0, 10)) ? 'added ' + fmtDate(str(f.at).slice(0, 10), { year: true }) : ''].filter(Boolean).join(' · '), ev: '' });
    });
    var evs = (M.events || []).filter(function (ev) { return ev && !ev.old && !ev.independent && !ev.boardOnly; })
      .sort(function (a, b) { return str(a.date).localeCompare(str(b.date)) || a.key.localeCompare(b.key); });
    evs.forEach(function (ev) {
      var own = eventFiles(M, ev).filter(function (f) {
        var r = f.row || {};
        return str(r['Event Key']) === ev.key && f.kind !== 'Board' && !(str(r['School Year']) && str(r['School Year']) !== M.year);
      });
      if (!own.length) return;
      var coming = !ev.cancelled && !(isDate(ev.date) && ev.date < today), played = {}, hasRd = false;
      try { var R = gameRundown(M, ev); hasRd = !!R; rosPlayOrder(M, ev, R ? R.rd : null).list.forEach(function (f) { if ((f.rows || []).length) played[f.key] = 1; }); } catch (e) { played = {}; hasRd = false; }
      var when = [str(ev.name), isDate(ev.date) ? fmtDate(ev.date) : ''].filter(Boolean).join(' · ');
      var put = function (gid, f, why) {
        if (taken[f.key]) return; if (coming && played[f.key]) return;  // never anything a game still to come plays
        taken[f.key] = 1; groups[gid].rows.push({ id: 'k:' + f.key, key: f.key, name: f.name, sub: when + (why ? ' · ' + why : ''), ev: ev.key });
      };
      // older versions: the newest of each kind stays (a game's newest run of show is never offered)
      var vOf = function (f) { var m = / v(\d+)$/.exec(str(f.name).replace(/\.pdf$/i, '')); return m ? +m[1] : 0; };
      var newestFirst = function (list, ver) { return list.slice().sort(function (a, b) { return ver(b) - ver(a) || str(b.row['Added At']).localeCompare(str(a.row['Added At'])) || b.key.localeCompare(a.key); }); };
      var rds = newestFirst(own.filter(function (f) { return f.kind === 'Rundown'; }), function (f) { return num(f.row.Version) || 1; });
      var pdfs = newestFirst(own.filter(function (f) { return f.made && f.kind === 'Run of show'; }), vOf);
      var keep = {}; if (rds.length) keep[rds[0].key] = 1; if (pdfs.length) keep[pdfs[0].key] = 1;
      var ER = eventRundown(M, ev); if (ER && ER.row) keep[str(ER.row['File Key'])] = 1;  // bug-check: the rundown the game plays (a newer unreadable one never wins) is never offered
      rds.slice(1).filter(function (f) { return !keep[f.key]; }).forEach(function (f) { put('older', f, 'version ' + (num(f.row.Version) || 1) + ', newer: ' + (num(rds[0].row.Version) || 1)); });
      pdfs.slice(1).forEach(function (f) { put('older', f, 'an older PDF the app made'); });
      var rest = own.filter(function (f) { return !keep[f.key] && !taken[f.key]; });
      if (ev.cancelled) { rest.forEach(function (f) { put('cancelled', f, ''); }); return; }
      // the same file twice: the oldest row stays (a rundown's versions are above; the app's own PDFs are versions too)
      var byId = {}; rest.filter(function (f) { return f.kind !== 'Rundown' && !f.made; }).forEach(function (f) { var k = fileIdentity(f.row); (byId[k] = byId[k] || []).push(f); });
      Object.keys(byId).forEach(function (k) {
        var list = byId[k]; if (list.length < 2) return;
        list.sort(function (a, b) { return str(a.row['Added At']).localeCompare(str(b.row['Added At'])) || a.key.localeCompare(b.key); });
        list.slice(1).forEach(function (f) { put('twice', f, 'a second copy: the first one stays'); });
      });
      // media the night never played: only a game already played, with a run of show to tell by
      if (isDate(ev.date) && ev.date < today && hasRd) rest.forEach(function (f) { if (f.kind === 'Media' && !f.made && !played[f.key] && !taken[f.key]) put('unplayed', f, str(f.row['Plays As']) || ''); });
    });
    var out = LIB_CLEAN_GROUPS.map(function (g) { return groups[g[0]]; }).filter(function (g) { return g.rows.length; });
    var count = function (pick) { return out.filter(pick).reduce(function (n, g) { return n + g.rows.length; }, 0); };
    return { groups: out, trash: count(function (g) { return g.trash && g.tick; }), off: count(function (g) { return !g.trash && g.tick; }), count: count(function () { return true; }) };
  }
  /** What Clean up does for the groups ticked: { keys (Event Files rows to take off), ids (Drive files to trash), n }. */
  function libraryCleanupPick(plan, on) {
    var keys = [], ids = [];
    ((plan && plan.groups) || []).forEach(function (g) { if (!(on || {})[g.id]) return; g.rows.forEach(function (r) { if (g.trash) { if (r.fileId) ids.push(r.fileId); } else if (r.key) keys.push(r.key); }); });
    return { keys: keys, ids: ids, n: keys.length + ids.length };
  }
  /* ---- Q-053 (his Dec 4 answer to the Retire proposal: "I want the process to be automatic and it to just prompt me to check and fix it if
   * it got it wrong"). Replacing or removing a school's logo, a training material or a sponsor's ad retires the old file by itself (only a
   * file in Persistent Library moves: the server says which). What was retired is kept in Settings › Retired Files (this workbook's own):
   * [{ id, name, what, from, at, check, back }], newest first, at most RETIRED_MAX. check: it waits on Today › Needs you ("Check what was
   * retired (n)") until he opens the list. back: the steps Restore takes to connect it where it stood, each { t, k, set, now } (patch row k
   * of table t with set, only while it still holds now: otherwise the spot was taken again) or { t, row } (put the row back if its key is
   * gone). A web link or a file outside Persistent Library is never recorded. */
  var RETIRED_KEY = 'Retired Files', RETIRED_MAX = 60, RETIRE_WHATS = ['logo', 'girls', 'material', 'ad'];
  var RETIRE_WHAT_WORDS = { logo: 'logo', girls: 'girls’ logo', material: 'training material', ad: 'sponsor ad' };
  function retireIdOk(id) { return /^[A-Za-z0-9_-]{10,}$/.test(str(id)); }
  function retiredRead(S) {
    var v = str(S && S[RETIRED_KEY]).trim(), a; if (!v) return [];
    try { a = JSON.parse(v); } catch (e) { return []; }
    if (!Array.isArray(a)) return [];
    var seen = {};
    return a.filter(function (x) { return x && retireIdOk(x.id) && !seen[x.id] && (seen[x.id] = 1); }).map(function (x) {
      return { id: str(x.id), name: str(x.name).slice(0, 200), what: RETIRE_WHATS.indexOf(str(x.what)) >= 0 ? str(x.what) : 'material', from: retireIdOk(x.from) || /^demo-/.test(str(x.from)) ? str(x.from) : '',
        at: str(x.at).slice(0, 16), check: !!x.check, label: str(x.label).slice(0, 120), back: Array.isArray(x.back) ? x.back.filter(function (b) { return b && str(b.t) && (b.row || (str(b.k) && b.set && b.now)); }) : [] };
    }).slice(0, RETIRED_MAX);
  }
  /** Bug-check (2.228.0): a Sheet cell holds 50,000 characters, and an ad's restore steps carry whole Event Files rows. The oldest drop
   * first until it fits RETIRED_CHARS; one record too big alone keeps its file and name but loses its restore steps (Restore then only
   * moves the file back). */
  var RETIRED_CHARS = 45000;
  function retiredValue(list) {
    // Keep the longest newest-first prefix that fits, counting brackets and commas.
    var parts = [], used = 2;
    for (var i = 0; list && i < list.length && i < RETIRED_MAX; i++) {
      var record = JSON.stringify(list[i]);
      if (record.length > RETIRED_CHARS / 2) record = JSON.stringify(Object.assign({}, list[i], { back: [] }));
      used += record.length + (i ? 1 : 0);
      if (used > RETIRED_CHARS) break;
      parts.push(record);
    }
    return parts.length ? '[' + parts.join(',') + ']' : '';
  }
  /** The Drive ids retired (a map): an ad or material shows Retired, and a retired ad is never offered for games again. */
  function retiredIds(S) { var m = {}; retiredRead(S).forEach(function (x) { m[x.id] = x; }); return m; }
  /** Add what the server just retired: recs [{ id, name, what, from, label, back }] (newest first). o.check: it waits on Needs you. */
  function retiredAdd(S, recs, now, o) {
    var add = (recs || []).filter(function (r) { return r && retireIdOk(r.id); }).map(function (r) {
      return { id: str(r.id), name: str(r.name), what: r.what, from: str(r.from), at: str(now).slice(0, 16), check: !!(o && o.check), label: str(r.label), back: r.back || [] };
    }), ids = {};
    add.forEach(function (r) { ids[r.id] = 1; });
    return retiredValue(add.concat(retiredRead(S).filter(function (x) { return !ids[x.id]; })));
  }
  function retiredDrop(S, ids) { var m = {}; (ids || []).forEach(function (i) { m[str(i)] = 1; }); return retiredValue(retiredRead(S).filter(function (x) { return !m[x.id]; })); }
  /** Looking at the list clears it: every check mark off. */
  function retiredSeen(S) { return retiredValue(retiredRead(S).map(function (x) { return Object.assign({}, x, { check: false }); })); }
  function retiredToCheck(S) { return retiredRead(S).filter(function (x) { return x.check; }); }
  /** Today › Needs you: one row while anything waits to be checked (never in a closed year). */
  function retiredCheckRow(M) {
    if (!M || M.readOnly) return null;
    var n = retiredToCheck(M.settings).length; if (!n) return null;
    return { id: 'retired-check', ws: 'crew', level: 'warn', title: 'Check what was retired (' + n + ')', sub: 'The app retired ' + (n === 1 ? 'an old file' : n + ' old files') + ' when something replaced ' + (n === 1 ? 'it' : 'them') + '. Restore any it got wrong.', due: dayOf(M.now) };
  }
  /** Check only the proposed Drive ids, in one pass. Only the ad rows being superseded may be skipped. */
  function retirementCandidates(M, ids, skip) {
    var db = (M && M.db) || {}, pending = Object.create(null);
    if (!ids.length) return pending;
    ids.forEach(function (id) { if (id) pending[id] = true; });
    (db.Schools || []).forEach(function (r) {
      delete pending[str(r['Logo Drive ID'])];
      delete pending[str(r['Girls Logo']).trim()];
    });
    (db['Training Items'] || []).forEach(function (r) {
      if (str(r.Kind) === 'Material') delete pending[driveFileId(r.Link)];
    });
    (db['Event Files'] || []).forEach(function (r) {
      var id = str(r['Drive ID']);
      if (pending[id] && !(skip && skip(r))) delete pending[id];
    });
    return pending;
  }
  function retireInUse(M, id) {
    id = str(id);
    return !!id && !retirementCandidates(M, [id])[id];
  }
  /** A school's logo (slot '' or 'girls') changed from was to now (each { id } or { link } or null): what retires. M: after the change. */
  function logoRetireList(M, school, slot, was, now) {
    var wid = was && was.id ? str(was.id) : '', nid = now && now.id ? str(now.id) : '';
    if (!school || !retireIdOk(wid) || wid === nid || retireInUse(M, wid)) return [];
    var g = slot === 'girls', set = g ? { 'Girls Logo': wid } : { 'Logo Drive ID': wid, 'Logo Link': '' };
    var cur = g ? { 'Girls Logo': nid || str(now && now.link) } : { 'Logo Drive ID': nid, 'Logo Link': nid ? '' : str(now && now.link) };
    return [{ id: wid, name: str(school.name) + (g ? ' girls’ logo' : ' logo'), what: g ? 'girls' : 'logo', label: str(school.name), back: [{ t: 'Schools', k: str(school.key), set: set, now: cur }] }];
  }
  /** Bug-check (2.228.0): one record per file, its restore steps merged (two schools moved off the same old logo by one import both get it
   * back on Restore). */
  function retireMerge(recs) {
    var by = {}, out = [];
    (recs || []).forEach(function (r) { if (!r || !r.id) return; if (by[r.id]) { by[r.id].back = by[r.id].back.concat(r.back || []); return; } by[r.id] = Object.assign({}, r, { back: (r.back || []).slice() }); out.push(by[r.id]); });
    return out;
  }
  /** A training material changed (Change) or removed: old = its row before, row = its row after (null when removed). */
  function materialRetireList(M, old, row) {
    var wid = old ? driveFileId(old.Link) : '', nid = row ? driveFileId(row.Link) : '';
    if (!old || str(old.Kind) !== 'Material' || !retireIdOk(wid) || wid === nid || !trainingLink(old.Link).ok || /\/folders\//.test(str(old.Link)) || retireInUse(M, wid)) return [];
    var back = row ? [{ t: 'Training Items', k: str(old['Item Key']), set: { Link: str(old.Link), Title: str(old.Title) }, now: { Link: str(row.Link) } }] : [{ t: 'Training Items', row: old }];
    return [{ id: wid, name: str(old.Title) || 'Training material', what: 'material', label: '', back: back }];
  }
  /** Another sponsor's ad is this same file (on this game, or with no game given anywhere this year): its playback copies are that sponsor's too. */
  function adShared(M, ad, evKey) {
    var id = adFileId(ad && ad.base), mine = {}; if (!id) return false;
    ad.rows.forEach(function (r) { mine[str(r['File Key'])] = 1; });
    return (M.db['Event Files'] || []).some(function (r) {
      return !mine[str(r['File Key'])] && str(r['Sponsor Key']) && fileKind(r.Kind) === 'Media' && adFileId(r) === id && (!str(r['School Year']) || str(r['School Year']) === M.year) && (!evKey || str(r['Event Key']) === evKey);
    });
  }
  /** A group's media changes from today on: the games already played keep what the group put there, as rows of their own. → [row] to add. */
  function adPastRows(M, ad, key, now) {
    var id = adFileId(ad && ad.base), today = dayOf(M.now), out = [], evs = []; if (!id || adShared(M, ad)) return out;
    var rules = byEventRuleList(M).filter(function (x) { return x.files.length === 1 && adFileId(x.rows[0]) === id; }); if (!rules.length) return out;
    (M.events || []).forEach(function (ev) {
      if (!isDate(ev.date) || ev.date >= today || !rules.some(function (x) { return byEventGroupFits(M, x.group, ev, x.year); })) return;
      byEventItems(M, ev).filter(function (it) { return it.rule && it.n === 1 && it.ids.indexOf(id) >= 0; }).forEach(function (it) {
        var r = it.rows[0], d = mediaPlaysData(byEventCopyData(r.Data), boardDataObj(r.Data)[MEDIA_PLAYS_KEY]), o = mediaOutputsKept(r.Data);
        Object.keys(o).forEach(function (k) { d = mediaOutputData(d, k, o[k]); });
        out.push(byEventNewRow({ key: key(), year: str(ev.row['School Year']) || M.year, event: ev.key, kind: r.Kind, name: r.Name, link: r.Link, driveId: r['Drive ID'], now: now, from: r, data: d })); evs.push(ev.key);
      });
    });
    return out.concat(adOnGameRows(M, { base: ad.base, events: ad.rows.map(function (r) { return { key: str(r['Event Key']) }; }) }, evs, key, now));
  }
  /** A group's row from today on (its games before that keep their own: adPastRows). */
  function adRuleFrom(M, data) {
    var o = boardDataObj(data), g = o[MEDIA_GROUP_KEY], today = dayOf(M.now); if (!g || typeof g !== 'object') return str(data);
    if (!isDate(dayOf(str(g.from))) || dayOf(str(g.from)) < today) { o[MEDIA_GROUP_KEY] = Object.assign({}, g, { from: today }); return JSON.stringify(o); }
    return str(data);
  }
  /** The systems a copy was put on, when a video takes a picture's place or the other way round: those that play it stay; none left: the usual
   * ones. "Plays nowhere" (taken off one game of a group) stays. */
  function adTurnedData(M, data, kind) {
    var p = boardDataObj(data)[MEDIA_PLAYS_KEY]; if (!Array.isArray(p) || !p.length) return str(data);
    var left = p.filter(function (k) { var b = M.boardByKey && M.boardByKey[k]; return b && systemCanPlay(b, kind); });
    return mediaPlaysData(data, left.length ? left : null);
  }
  function adWasFields(r, fields) { var o = {}; Object.keys(fields).forEach(function (f) { if (['Picture Info', 'On Board', 'On TriCaster', 'TriCaster Auto'].indexOf(f) < 0) o[f] = str(r[f]); }); return o; }
  /** An ad's copies on playback systems (Board rows), one file each: on its games from a day on (from '': every game), and a group's own
   * (rule: true). Never a slideshow it is one picture of. → [{ row, event, rule }]. */
  function adBoardRows(M, ad, from) {
    var id = adFileId(ad && ad.base), out = [], evs = {}; if (!id) return out;
    var shared = adShared(M, ad), rowOf = Object.create(null); (M.db['Event Files'] || []).forEach(function (r) { rowOf[str(r['File Key'])] = r; if (fileKind(r.Kind) === 'Board' && str(r['Event Key']) && adFileId(r) === id) evs[str(r['Event Key'])] = 1; });
    Object.keys(evs).forEach(function (k) {
      var ev = M.eventByKey[k]; if (!ev || (from && isDate(ev.date) && ev.date < from) || (shared && adShared(M, ad, k))) return;
      byEventItems(M, ev).filter(function (it) { return !it.rule && it.n === 1 && it.ids.indexOf(id) >= 0; }).forEach(function (it) { it.keys.forEach(function (f) { if (rowOf[f]) out.push({ row: rowOf[f], event: k, rule: false }); }); });
    });
    if (!shared) byEventRuleList(M).forEach(function (x) { if (x.files.length === 1 && adFileId(x.rows[0]) === id) x.rows.forEach(function (r) { out.push({ row: r, event: '', rule: true }); }); });
    return out;
  }
  /** Take an ad off games, everywhere at once: its row on the game (run of show, words, the sponsor's games) and its copy on the game's
   * playback systems. A game a group's media reaches keeps a copy that plays nowhere, so it stays off. → { plans: [{ ev, plan }], n, no (games it couldn't come off), why }. */
  function adOffPlan(M, ad, keys) {
    var out = { plans: [], n: 0, no: 0, why: '' }, id = adFileId(ad && ad.base); if (!ad) return out;
    byEventSelKeys(M, keys).forEach(function (k) {
      var p = id && !adShared(M, ad, k) ? byEventSelRemove(M, [k], [id], true) : null;
      if (p && p.no) { out.no++; if (!out.why) out.why = p.msg; return; }
      var plan = p && p.plans[0] ? p.plans[0].plan : { ok: true, add: [], patch: [], remove: [] };
      plan.remove = plan.remove || [];
      ad.rows.forEach(function (r) { if (str(r['Event Key']) === k && plan.remove.indexOf(str(r['File Key'])) < 0) plan.remove.push(str(r['File Key'])); });
      if (plan.add.length || plan.patch.length || plan.remove.length) { out.plans.push({ ev: k, plan: plan }); out.n++; }
    });
    return out;
  }
  /** Put an ad on games, everywhere at once: as a drop on each game in the Media Router. A read, a game already played, or a game with no
   * playback system that takes it gets the ad's row alone. → { plans: [{ ev, plan }], n, no (games whose playback systems couldn't take it), why }.
   * taken: one {} for several ads in one save, so two with one name never become a slideshow. */
  function adOnPlan(M, ad, keys, taken) {
    var out = { plans: [], n: 0, no: 0, why: '' }, today = dayOf(M.now), screen = ad && ad.playsAs !== 'Read' && ad.playsAs !== 'Audio' && !!adFileId(ad.base);
    if (!ad) return out;
    var all = screen ? byEventMedia(M) : [], have = {}, media = all.filter(function (m) { return m.ad && m.ad.key === ad.adKey; })[0];
    if (!media && (media = all.filter(function (m) { return m.ids.length === 1 && m.ids[0] === adFileId(ad.base); })[0])) media = Object.assign({}, media, { ad: { key: ad.adKey, sponsor: ad.sponsorName } });  // the same file is another sponsor's ad too
    ad.events.forEach(function (e) { have[e.key] = 1; });
    byEventSelKeys(M, keys).forEach(function (k) {
      var ev = M.eventByKey[k], plan = null; if (ev.independent || ev.cancelled || ev.old) return;
      if (media && ev.date >= today && eventSystems(M, ev).some(function (s) { return boardHasCourier(s) && systemCanPlay(s, media.kind); })) {
        var p = byEventDrop(M, k, media, '');
        var at = k + '|' + norm(media.label);
        if (p.ok && p.add.length && taken) { if (taken[at]) p = { ok: false, msg: 'Two of these ads are called ' + media.label + '. Rename one of them first.' }; else taken[at] = 1; }
        if (p.ok) plan = p; else { out.no++; if (!out.why) out.why = p.msg; }
      }
      if (!plan) plan = { ok: true, add: [], patch: [] };
      if (!have[k]) { plan.ad = ad.adKey; plan.adSponsor = ad.sponsorName; plan.adOn = [k]; }
      if (!plan.add.length && !plan.patch.length && !(plan.adOn && plan.adOn.length)) return;
      out.plans.push({ ev: k, plan: plan }); out.n++;
    });
    return out;
  }
  /** Plans (adOnPlan, adOffPlan, the Media Router's) as Event Files row changes. key: () → a new File Key each time.
   * → { puts: [row], patches: [{ key, fields }], dels: [File Key] }. */
  function adPlanOps(M, plans, key, now) {
    var out = { puts: [], patches: [], dels: [] };
    (plans || []).forEach(function (x) {
      var p = x.plan, ev = M.eventByKey[x.ev], year = (ev && str(ev.row['School Year'])) || M.year;
      (p.add || []).forEach(function (a) { out.puts.push(byEventNewRow({ key: key(), year: year, event: x.ev || '', kind: a.kind || a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: now, from: a.from, data: a.data })); });
      out.puts = out.puts.concat(byEventAdRows(M, p, key, now));
      (p.patch || []).forEach(function (y) { out.patches.push({ key: y.key, fields: { Data: y.Data } }); });
      out.dels = out.dels.concat(p.remove || []);
    });
    return out;
  }
  /** Exactly these games to come for an ad (one of sponsorAdIndex(M)[sponsor key]): the ones missing go on, the others come off, everywhere it plays;
   * games already played are left alone. The same as ticking them on the sponsor's page. → adPlanOps's row changes, plus on, off: [event keys]. */
  function adSetGames(M, ad, keys, key, now) {
    var want = {}, has = {}, games = adPickGames(M, ad, {}).games;
    (keys || []).forEach(function (k) { want[str(k)] = 1; }); games.forEach(function (g) { if (g.has) has[g.key] = 1; });
    var on = games.filter(function (g) { return want[g.key] && !g.has; }).map(function (g) { return g.key; }), off = Object.keys(has).filter(function (k) { return !want[k]; });
    var out = adPlanOps(M, (off.length ? adOffPlan(M, ad, off).plans : []).concat(on.length ? adOnPlan(M, ad, on).plans : []), key, now);
    out.on = on; out.off = off; return out;  // a caller that needs why something couldn't go on or off: adOnPlan and adOffPlan say it
  }
  /** Every row that has an ad on something from a day on: its games, its copies on their playback systems and its groups. from '': the ad
   * itself too (Remove). → [File Key]. */
  function adGoneKeys(M, ad, from) {
    var out = []; if (!ad) return out;
    ad.rows.forEach(function (r) { var ev = M.eventByKey[str(r['Event Key'])]; if (!from || (ev && ev.date >= from)) out.push(str(r['File Key'])); });
    adBoardRows(M, ad, from).forEach(function (x) { if (out.indexOf(str(x.row['File Key'])) < 0) out.push(str(x.row['File Key'])); });
    return out;
  }
  /** The game picker on a sponsor's page: this ad's games as ticks. o: { school, type } ('' = both schools, every sport).
   * → { games: [{ key, date, name, type, has, both }] still to come, past: [the same], types: [sports there are], on (ticked, still to come) }. */
  function adPickGames(M, ad, o) {
    o = o || {}; var want = str(o.school), out = { games: [], past: [], types: [], on: 0 };
    adGameChoices(M, ad, { past: true }).forEach(function (x) {
      if (x.has && !x.past) out.on++;
      var ev = M.eventByKey[x.key], cross = isCrosstown(M, ev); if (!isOwnSchool(M, ev, want, cross)) return;
      if (out.types.indexOf(x.type) < 0) out.types.push(x.type);
      if (str(o.type) && norm(x.type) !== norm(o.type)) return;
      (x.past ? out.past : out.games).push({ key: x.key, date: x.date, name: x.name, type: x.type, has: x.has, both: cross, home: str(ev.home) });
    });
    out.types.sort(); return out;
  }
  function isOwnSchool(M, ev, want, cross) { return !want || norm(ev.home) === norm(want) || (cross && norm(crossSchoolOf(M, ev.away, ev.home)) === norm(want)); }
  /** Replace… on an ad (rule 3): the new file goes on its sponsor's row, its games still to come and its copies on their playback systems and
   * groups; the games already played keep the old file (that is what ran). → { patches: [{ key, fields }], puts: [row], retire: [rec] }. M: before the
   * change; newId/newLink/mime: the new file. */
  function adReplacePlan(M, ad, newId, newLink, mime, key, now) {
    var out = { patches: [], puts: [], retire: [] }; if (!ad) return out;
    if (key) out.puts = adPastRows(M, ad, key, now);  // a group's games already played keep the old file too
    var today = dayOf(M.now), wid = str(ad.driveId), fields = { 'Drive ID': str(newId), Link: isWebLink(newLink) ? str(newLink) : '', 'On TriCaster': false, 'TriCaster Auto': '', 'Picture Info': '' }, back = [];
    var was = ad.playsAs === 'Video' || mediaKindIn(M, { files: [byEventRowFile(ad.base)] }) === 'video' ? 'Video' : 'Graphic', will = sponsorAdPlaysAs(mime) || was, turned = will !== was;
    if (turned && ad.playsAs !== 'Read') fields['Plays As'] = will;
    ad.rows.forEach(function (r) {
      var ev = M.eventByKey ? M.eventByKey[str(r['Event Key'])] : null;
      if (str(r['Event Key']) && ev && isDate(ev.date) && ev.date < today) return;  // played: keeps the old file
      out.patches.push({ key: str(r['File Key']), fields: fields });
      if (wid) back.push({ t: 'Event Files', k: str(r['File Key']), set: adWasFields(r, fields), now: { 'Drive ID': str(newId) } });
    });
    var own = Object.create(null);
    ad.rows.forEach(function (r) { own[str(r['File Key'])] = true; });
    adBoardRows(M, ad).forEach(function (x) {
      var r = x.row, ev = x.event ? M.eventByKey[x.event] : null, set = { 'Drive ID': fields['Drive ID'], Link: fields.Link, 'Picture Info': '', 'On Board': false }; own[str(r['File Key'])] = true;
      if (ev && isDate(ev.date) && ev.date < today) return;
      if (turned) { set['Plays As'] = will === 'Video' ? 'Video' : ''; set.Name = str(r.Name).replace(/\.[a-z0-9]{2,5}$/i, ''); set.Data = adTurnedData(M, r.Data, will === 'Video' ? 'video' : 'still'); }
      if (x.rule) set.Data = adRuleFrom(M, set.Data === undefined ? r.Data : set.Data);
      out.patches.push({ key: str(r['File Key']), fields: set });
      if (wid) back.push({ t: 'Event Files', k: str(r['File Key']), set: adWasFields(r, set), now: { 'Drive ID': str(newId) } });
    });
    if (retireIdOk(wid) && wid !== str(newId) &&
        retirementCandidates(M, [wid], function (r) { return own[str(r['File Key'])]; })[wid])
      out.retire.push({ id: wid, name: ad.name, what: 'ad', label: ad.sponsorName, back: back });
    return out;
  }
  /** A new ad for a sponsor (Attach an ad…, Link an ad, Send to PiRaiders): its other ad files retire (any year, rule 1) and, this year, each
   * old ad gives way to the new one on the games still to come (its copies there go, the new ad goes on those games); the games already
   * played keep the old one. newAd: the new ad (after its row is in); M: with it. → { dels: [keys], puts: [rows], swaps: [{ key, fields }], retire: [rec] }. */
  function adGiveWayPlan(M, sp, newAd, key, now, o) {
    var out = { dels: [], puts: [], retire: [] }; if (!sp || !newAd) return out;
    // o.systems: the playback systems he was asked about: on a game that has one the old ad's own copy comes off (a slideshow it is part of stays).
    // Not asked: the new ad takes the old one's place on them too (out.swaps). A group's place it always takes, or with o.off (no system ticked for it) the old one just leaves.
    var systems = (o && o.systems) || [], asked = !!(o && o.systems), swap = Object.create(null), gone = {}, today = dayOf(M.now);
    var past = [], newId = str(newAd.driveId), idx = sponsorAdIndex(M), byId = {}, evs = [], seenEv = {}, retired = retiredIds(M.settings);
    (idx[sp.key] || []).forEach(function (ad) {
      if (ad.key === newAd.key || !retireIdOk(ad.driveId) || ad.driveId === newId || retired[ad.driveId]) return;
      var back = [];
      ad.upcoming.forEach(function (e) {
        ad.rows.filter(function (r) { return str(r['Event Key']) === e.key; }).forEach(function (r) { out.dels.push(str(r['File Key'])); back.push({ t: 'Event Files', row: r }); });
        if (systems.length && eventSystems(M, e).some(function (b) { return systems.indexOf(b.key) >= 0; }) && !adShared(M, ad, e.key)) sponsorAdOnBoards(M, e, ad.driveId).forEach(function (it) {
          it.keys.forEach(function (k) {
            var r = (M.db['Event Files'] || []).filter(function (x) { return str(x['File Key']) === k; })[0]; if (!r || gone[k]) return;
            gone[k] = 1; out.dels.push(k); back.push({ t: 'Event Files', row: r });
          });
        });
        if (!seenEv[e.key]) { seenEv[e.key] = 1; evs.push(e.key); }
      });
      adBoardRows(M, ad, today).forEach(function (x) { if (!asked || x.rule) swap[str(x.row['File Key'])] = x; });
      past = past.concat(adPastRows(M, ad, key, now));
      byId[ad.driveId] = { id: ad.driveId, name: ad.name, what: 'ad', label: sp.name, back: back };
    });
    sponsorRetireAsk(M, sp.key, newId).forEach(function (c) { if (!byId[c.id] && !retired[c.id]) byId[c.id] = { id: c.id, name: c.name, what: 'ad', label: sp.name, back: [] }; });
    out.puts = past.concat(adOnGameRows(M, newAd, evs, key, now)); out.swaps = [];
    var put = {}, video = newAd.playsAs === 'Video', rules = byEventRuleList(M);
    Object.keys(swap).forEach(function (k) {  // one copy per game (or group): a second old ad's copy goes
      var x = swap[k], r = x.row, at = x.event || 'rule:' + str(r.Data), wasVideo = mediaKindIn(M, { files: [byEventRowFile(r)] }) === 'video'; gone[k] = 1;
      if (put[at] || !newId || (x.rule && o && o.off)) { out.dels.push(k); byId[str(r['Drive ID'])].back.push({ t: 'Event Files', row: r }); return; }
      put[at] = 1;
      // another piece with the new name there: the old button name stays, or the two would become one slideshow
      var name = newAd.name.slice(0, 60), other = x.rule ? rules.some(function (y) { return y.rows.indexOf(r) < 0 && norm(y.label) === norm(name); })
        : byEventItems(M, M.eventByKey[x.event]).some(function (it) { return it.keys.indexOf(k) < 0 && norm(it.label) === norm(name); });
      var data = video === wasVideo ? str(r.Data) : adTurnedData(M, r.Data, video ? 'video' : 'still'), fields = { 'Drive ID': newId, Link: str(newAd.base.Link), Name: newAd.name, Button: other ? str(r.Button) || str(r.Name).slice(0, 60) : name, 'Picture Info': '', 'On Board': false, 'Plays As': video ? 'Video' : '', Data: x.rule ? adRuleFrom(M, data) : data };
      out.swaps.push({ key: k, fields: fields });
      byId[str(r['Drive ID'])].back.push({ t: 'Event Files', k: k, set: adWasFields(r, fields), now: { 'Drive ID': newId } });
    });
    var candidates = retirementCandidates(M, Object.keys(byId), function (r) {
      if (str(r['Sponsor Key']) === sp.key && fileKind(r.Kind) === 'Media') return true;
      var ev = systems.length && fileKind(r.Kind) === 'Board' ? M.eventByKey[str(r['Event Key'])] : null;
      return !!gone[str(r['File Key'])] || !!(ev && isDate(ev.date) && ev.date < today);  // a game already played keeps its copy, as the ad's own rows do
    });
    out.retire = Object.keys(candidates).map(function (id) { return byId[id]; });
    return out;
  }
  /** Restore (Undo on the toast, or Restore in the list): the Sheet steps that connect a retired file where it stood. db: the Sheet now.
   * → { ops: [{ op: 'patch', t, k, fields } | { op: 'put', t, row }], taken: n (steps whose spot holds something else now) }. */
  function retireRestoreOps(db, rec) {
    var out = { ops: [], taken: 0 }, keyCol = function (t) { return t === 'Schools' ? 'School Key' : t === 'Training Items' ? 'Item Key' : t === 'Event Files' ? 'File Key' : ''; };
    ((rec && rec.back) || []).forEach(function (b) {
      var kc = keyCol(str(b.t)); if (!kc) return;
      var rows = (db && db[b.t]) || [];
      if (b.row) { var k = str(b.row[kc]); if (k && !rows.some(function (r) { return str(r[kc]) === k; })) out.ops.push({ op: 'put', t: b.t, row: b.row }); return; }
      var cur = rows.filter(function (r) { return str(r[kc]) === str(b.k); })[0];
      if (!cur || Object.keys(b.now).some(function (f) { return str(cur[f]) !== str(b.now[f]); })) { out.taken++; return; }
      out.ops.push({ op: 'patch', t: b.t, k: str(b.k), fields: b.set });
    });
    return out;
  }
  function sponsorAdPlaysAs(mime) { mime = str(mime).toLowerCase(); return /^video\//.test(mime) ? 'Video' : /^image\//.test(mime) || mime === 'application/pdf' ? 'Graphic' : ''; }
  function sponsorAdName(sp, fileName) {
    var base = cleanText(fileText(str(fileName).replace(/\.[a-z0-9]{2,5}$/i, ''))), nm = sp ? cleanText(fileText(sp.name)) : '';
    if (!base) return (nm || 'Ad').slice(0, 100);
    if (!nm || sponsorNameKey(base).indexOf(sponsorNameKey(nm)) >= 0) return base.slice(0, 100);
    return (nm + ' - ' + base).slice(0, 100);
  }
  function sponsorAdNewRows(M, sp, o, key, now) {
    o = o || {};
    var row = adRow(M, sp, { key: key(), name: cleanText(fileText(o.name)).slice(0, 120) || (sp ? sp.name : 'Ad'), driveId: o.driveId, link: o.link, playsAs: sponsorAdPlaysAs(o.mime), len: o.len, copy: str(o.copy).trim(), when: o.when ? cleanText(o.when).slice(0, 80) : undefined, now: now });
    return [row].concat(adOnGameRows(M, { events: [], base: row }, o.events || [], key, now));
  }
  /** An ad's own copies on a game's playback systems (one file each; never a group rule's, never a slideshow it is one picture of): byEventItems' items. */
  function sponsorAdOnBoards(M, ev, driveId) {
    var id = str(driveId); if (!id) return [];
    return byEventItems(M, ev).filter(function (it) { return !it.rule && it.n === 1 && it.ids.indexOf('id:' + id) >= 0; });
  }
  /** Whose media a file is, from its name: the one active sponsor whose whole name is in it, else the one whose first word is (4+ letters, not a
   * plain word, no other sponsor's first word). null when none or more than one fits: he picks. */
  function sponsorOfFile(M, fileName) {
    var words = function (v) { return ' ' + str(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '; };
    var n = words(str(fileName).replace(/\.[a-z0-9]{2,5}$/i, '')), flat = n.replace(/ /g, ''), list = (M.sponsors || []).filter(function (s) { return s.active && words(s.name).trim(); });
    var full = list.filter(function (s) { var w = words(s.name); return n.indexOf(w) >= 0 || (w.trim().indexOf(' ') > 0 && w.replace(/ /g, '').length >= 6 && flat.indexOf(w.replace(/ /g, '')) >= 0); });
    // "Maple Dental Kids" over "Maple Dental" when the file names the longer one
    var most = full.filter(function (s) { return !full.some(function (o) { return o !== s && words(o.name).indexOf(words(s.name)) >= 0; }); });
    if (full.length) return most.length === 1 ? most[0] : null;
    var first = function (s) { return words(s.name).trim().split(' ')[0]; };
    var by = list.filter(function (s) { var f = first(s); return f.length >= 4 && SPONSOR_PLAIN_WORDS.indexOf(f) < 0 && n.indexOf(' ' + f + ' ') >= 0; });
    return by.length === 1 ? by[0] : null;
  }
  /** What a sponsor's other ads already say, so a new one starts filled in. past: sponsorHistory(…)[key]. o: { name, playsAs }.
   * → { words: [{ copy, from, auto }] (each once; this year's first, then the newest year; auto: the same kind of ad, so it may be filled in),
   * when, whenFrom (the time its newest ad with one plays; '' when the sponsor has its own) }. */
  function sponsorAdHints(M, sp, past, o) {
    o = o || {}; var out = { words: [], when: '', whenFrom: '' }, all = [], seen = {}; if (!sp) return out;
    sponsorAds(M, sp).slice().sort(function (a, b) { return str(b.base['Added At']).localeCompare(str(a.base['Added At'])); }).forEach(function (a) { all.push({ name: a.name, playsAs: a.playsAs, when: a.when, copy: a.copy, year: '' }); });
    (past || []).forEach(function (y) { y.ads.forEach(function (a) { all.push({ name: a.name, playsAs: a.playsAs, when: a.when, copy: a.copy, year: y.year }); }); });
    all.forEach(function (a) {
      var copy = str(a.copy).trim(), from = a.name + (a.year ? ' (' + a.year + ')' : '');
      if (copy && !seen[norm(copy)]) { seen[norm(copy)] = 1; out.words.push({ copy: copy, from: from, auto: !!o.playsAs && a.playsAs === o.playsAs }); }
      if (!str(sp.when).trim() && !out.when && str(a.when).trim() && !whenVague(a.when)) { out.when = str(a.when).trim(); out.whenFrom = from; }
    });
    return out;
  }
  /** The playback systems at an ad's games that can play it: [{ key, name, kind, courier, games, on }]. on: ticked to start with, where the
   * sponsor's other ads play at those games, else every system with a courier (a drop on a game's card does the same). None for a PDF or a Read. */
  function sponsorAdSystems(M, sp, o) {
    o = o || {}; var by = {}, out = [], mime = str(o.mime).toLowerCase(), kind = o.web ? 'link' : /^video\//.test(mime) ? 'video' : /^image\//.test(mime) ? 'still' : ''; if (!kind) return out;
    var olds = sponsorAds(M, sp).filter(function (a) { return a.driveId && !a.retired; }), used = false;
    (o.events || []).forEach(function (k) {
      var ev = M.eventByKey[k]; if (!ev) return; var on = {};
      if (olds.length) olds.forEach(function (a) { sponsorAdOnBoards(M, ev, a.driveId).forEach(function (it) { it.on.forEach(function (s) { on[s] = 1; }); }); });
      eventSystems(M, ev).filter(function (s) { return systemCanPlay(s, kind); }).forEach(function (s, i, all) {
        var x = by[s.key]; if (!x) { x = by[s.key] = { key: s.key, name: s.name, kind: boardKindOf(s.kind), courier: boardHasCourier(s), games: 0, was: false, usual: false }; out.push(x); }
        if (systemPlaysIt(all, s, kind)) x.usual = true;
        x.games++; if (on[s.key]) { x.was = true; used = true; }
      });
    });
    out.forEach(function (x) { x.on = used ? x.was : x.usual; delete x.was; delete x.usual; });
    return out.sort(function (a, b) { return PLAYBACK_ORDER.indexOf(a.kind) - PLAYBACK_ORDER.indexOf(b.kind) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** Putting an ad (its Ad Key) on the picked playback systems at these games: byEventDrop's plans, for one save. → { plans: [{ ev, plan }], n
   * (games it plays at on one of them), no (games that can't take it), why }. */
  function sponsorAdPlay(M, adKey, events, systems) {
    var out = { plans: [], n: 0, no: 0, why: '' }, media = byEventMedia(M).filter(function (m) { return m.ad && m.ad.key === str(adKey); })[0];
    if (!media || !(systems || []).length) return out;
    (events || []).forEach(function (k) {
      var ev = M.eventByKey[k]; if (!ev) return;
      var can = eventSystems(M, ev).filter(function (s) { return systemCanPlay(s, media.kind); }), pick = can.filter(function (s) { return systems.indexOf(s.key) >= 0; }).map(function (s) { return s.key; });
      if (!pick.length) return;
      var usual = can.filter(function (s) { return systemPlaysIt(can, s, media.kind); }).map(function (s) { return s.key; }), same = usual.length === pick.length && usual.every(function (s) { return pick.indexOf(s) >= 0; });
      var p = byEventDrop(M, k, media, '');
      if (!p.ok) { out.no++; if (!out.why) out.why = p.msg; return; }
      out.n++; if (p.already || !p.add.length) return;  // on this game's systems already: what he set there stays
      if (!same) p.add.forEach(function (a) { a.data = mediaPlaysData(a.data, pick); });
      out.plans.push({ ev: k, plan: p });
    });
    return out;
  }
  /** A length he typed as the run of show shows it (:30, 1:15; "30" is :30, "75" is 1:15); '' for a blank, null when it isn't one. */
  function adLength(v) {
    v = str(v).replace(/\s+/g, ''); if (!v) return '';
    var m = /^(?:(\d{1,2}):)?:?(\d{1,3})$/.exec(v); if (!m || (m[1] && +m[2] > 59)) return null;
    var secs = (m[1] ? +m[1] * 60 : 0) + +m[2]; return secs ? (secs >= 60 ? Math.floor(secs / 60) : '') + ':' + ('0' + (secs % 60)).slice(-2) : null;
  }
  var AD_FIXED_ROW_RE = / (band|walk ?ons?|walkons?|cheer|cheerleaders?|cheerleading|team|hype|intro) /;
  // ADR: docs/adr/sponsor-ad-where.md
  function sponsorAdSpots(M, sp, o) {
    o = o || {};
    var evs = (o.events || []).map(function (k) { return M.eventByKey[k]; }).filter(Boolean), byRow = {}, rows = [];
    evs.forEach(function (ev) {
      var R = gameRundown(M, ev); if (!R) return;
      var rd = R.rd, miss = {}, here = {}; rosNoFile(rd, rosPlayOrder(M, ev, rd)).forEach(function (x) { miss[x.row] = 1; });
      (rd.rows || []).forEach(function (r, i) {
        if (!rosRolls(r) || r.plays) return;
        var seg = cleanText(r.seg).slice(0, 120), k = aliasRowKey(seg); if (!k || here[k]) return;
        var nm = str(r.media) || seg, named = !!sp && mediaNameMatch(nm, sp.name) > 0;
        if (!named && (!miss[i] || AD_FIXED_ROW_RE.test(importText(nm)))) return;
        here[k] = 1;
        if (!byRow[k]) { byRow[k] = { seg: seg, games: 0, named: false, nofile: false }; rows.push(byRow[k]); }
        byRow[k].games++; if (named) byRow[k].named = true; if (miss[i]) byRow[k].nofile = true;
      });
    });
    rows = rows.map(function (r, i) { r.i = i; return r; }).sort(function (a, b) { return (b.named ? 1 : 0) - (a.named ? 1 : 0) || b.games - a.games || a.i - b.i; })
      .slice(0, 12).map(function (r) { return { seg: r.seg, games: r.games, named: r.named, nofile: r.nofile }; });
    var first = evs.filter(function (e) { return /football/i.test(str(e.type)); })[0] || evs[0];
    var times = first ? whenChoices(M, first).filter(function (c) { return !whenVague(c.when); }) : [];
    var own = sp && !whenVague(sp.when) ? str(sp.when) : '', U = usualSlots(M.settings).filter(function (u) { return u.id === 'sponsor'; })[0];
    var usual = own ? 'Its sponsor’s time: ' + own : U && U.slots.length ? 'A row that names ' + (sp ? sp.name : 'the sponsor') + ', else the ad slot template (' + U.slots.join('; ') + ') on football games' : 'A row that names ' + (sp ? sp.name : 'the sponsor');
    return { rows: rows, times: times, usual: usual };
  }
  function sponsorAdLands(M, sp, o) {
    o = o || {};
    var evs = (o.events || []).map(function (k) { return M.eventByKey[k]; }).filter(Boolean); if (!evs.length) return [];
    var n = 0, on = {}; evs.forEach(function (e) { on[e.key] = 1; });
    var made = sponsorAdNewRows(M, sp, { name: o.name, driveId: 'q175-try-file', mime: o.mime, len: o.len, copy: o.copy, when: o.when, events: evs.map(function (e) { return e.key; }) }, function () { return 'Q175-TRY-' + (++n); }, M.now);
    var mine = {}; made.forEach(function (r) { mine[str(r['File Key'])] = 1; });
    var kept = (M.db['Event Files'] || []).filter(function (r) { return !(sp && !o.keep && str(r['Sponsor Key']) === sp.key && on[str(r['Event Key'])]); });
    var S = M.settings;
    if (str(o.row).trim()) { S = Object.assign({}, M.settings); S[VIDEO_NAMES_KEY] = videoNamesValue(aliasPut(videoNames(M.settings), { words: aliasWordsFor(made[0].Name), row: str(o.row) }).list); }
    var M2 = Object.assign({}, M, { db: Object.assign({}, M.db, { 'Event Files': kept.concat(made) }), settings: S }), out = [], by = {};
    evs.forEach(function (ev) {
      var R = gameRundown(M2, ev), rd = R ? R.rd : { rows: [] }, f = rosPlayOrder(M2, ev, rd).list.filter(function (x) { return mine[x.key]; })[0], text;
      if (!f) return;
      if (f.rows.length) { var segs = []; f.rows.forEach(function (i) { var s = str((rd.rows[i] || {}).seg); if (s && segs.indexOf(s) < 0) segs.push(s); }); text = 'on the run of show row ' + segs.map(function (s) { return '“' + s + '”'; }).join(' and '); }
      else if (f.usual) text = 'in the ad slot template: ' + f.usual.slots.join(' and ');
      else { var pl = f.playsAs === 'Read' ? [] : whenPlaces(f.when, ev); text = pl.length ? 'at ' + pl.map(function (p) { return p.when; }).join(' and ') : 'under Media to load, with no place in the night'; }
      if (!by[text]) { by[text] = { text: text, games: 0 }; out.push(by[text]); }
      by[text].games++;
    });
    return out;
  }
