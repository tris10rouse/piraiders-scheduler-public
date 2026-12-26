/* PiRaiders Core, part 26: files on events (R-34), the media and script importer (R-87), its usual ad slots and media checks (R-87 part 2). One piece of the Core module: tools/build.js glues src/core/NN-*.js in name order into dist/core.js and Core.gs (see src/core/README.md). */
  /* 2.130.0 (R-168, 3006–3012): slidesEta, slidesEtaWords, slidesStepWords, slidesBarWords: Slides to pictures in short calls with a real progress window. */
  /* 2.81.2 (R-116, 2102): importMediaMatch reads words run together (PeiWei = Pei Wei). */
  /* 2.81.0: (template slot) (1961); Board Slides On Attach (2006). */
  /* ---- 2.38.0 (R-34, decisions 1069–1081, 1089–1093): files on events. One row per file per event in the Event Files tab. The same file
   * on several events is one row on each (Add to other events…, your Change on 1074), and Replace… updates every row of that file (1089).
   * Link is the web address the app opens; Drive ID is set for a Drive file or Google Doc. Remove takes the row away, never the file (1079). */
  var FILE_KINDS = ['Run of show', 'Script', 'Media', 'Rundown', 'Board', 'BoxCast picture', 'Highlights', 'Other'];  // R-161 part 1a: Highlights = a football game's highlight clips (the Footage block, never the TriCaster's files)  // R-86 (3687): BoxCast picture = a matchup picture the app drew for Files › BoxCast import  // 2.67.0 (R-88, 1869): Board = a button on a scoreboard  // 2.39.0 (R-35, decisions 1113, 1122): Media and Rundown
  var EVENT_FILE_MIMES = { 'application/pdf': 'pdf', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx', 'application/vnd.ms-powerpoint': 'ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx', 'text/plain': 'txt', 'application/rtf': 'rtf', 'text/rtf': 'rtf',
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp', 'image/gif': 'gif',
    'text/csv': 'csv', 'video/mp4': 'mp4', 'video/quicktime': 'mov' };  // 2.39.0 (R-35): the rundown file, and short media under 10 MB
  var EVENT_FILE_MAX = 10 * 1024 * 1024, EVENT_FILES_FOLDER = 'Event files', EVENT_FILES_LOOSE = 'PiRaiders Event files';
  /** The extension for an attached file's type ('' = not one we take; never a property every object has, like "constructor"). */
  function fileExtFor(mime) { mime = str(mime); return Object.prototype.hasOwnProperty.call(EVENT_FILE_MIMES, mime) ? EVENT_FILE_MIMES[mime] : ''; }
  /** A kind from the list ('' or anything else = Other). */
  var FILE_KIND_OF = Object.create(null); FILE_KINDS.forEach(function (k) { FILE_KIND_OF[k] = FILE_KIND_OF[norm(k)] = k; });
  function fileKind(v) { return (typeof v === 'string' && FILE_KIND_OF[v]) || FILE_KIND_OF[norm(v)] || 'Other'; }
  /** A web link the app will open: https only, no spaces or quotes, no user name in it, at most 2,000 characters. */
  function isWebLink(v) { v = str(v); return v.length <= 2000 && /^https:\/\/[^\s<>"'`]+$/i.test(v) && !/^https:\/\/[^\/]*@/i.test(v) && !FILE_CTRL_RE.test(v) && !/%(0[0-9a-f]|1[0-9a-f]|7f)/i.test(v); }  // bug-check: no control characters, even encoded
  /** Control characters, zero-width and direction marks: never in a file's name or link (bug-check: they could add lines to a student's email). */
  var FILE_CTRL_RE = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/;
  function fileText(v) { return str(v).replace(new RegExp(FILE_CTRL_RE.source, 'g'), ' ').replace(/\s+/g, ' ').trim(); }
  /** The address Open goes to: the Link when it's a web link, else the Drive file. '' = nothing to open. */
  function fileLink(r) {
    r = r || {};
    if (isWebLink(r.Link)) return str(r.Link);
    var id = str(r['Drive ID']);
    return /^[A-Za-z0-9_-]{10,}$/.test(id) ? 'https://drive.google.com/file/d/' + id + '/view' : '';
  }
  /** A short name for a web link with no title: its site and last part ("example.org › roster"). */
  function linkName(url) {
    var m = /^https:\/\/([^\/?#]+)([^?#]*)/i.exec(str(url)); if (!m) return 'Link';
    var host = m[1].replace(/^www\./i, ''), last = m[2].split('/').filter(Boolean).pop() || '';
    try { last = decodeURIComponent(last); } catch (e) { /* keep it */ }
    return fileText(host + (last ? ' › ' + last : '')).slice(0, 80);
  }
  /** What makes two rows the same file: its Drive ID, else its link. */
  function fileIdentity(r) { r = r || {}; return str(r['Ad Key']) ? 'ad:' + str(r['Ad Key']) : str(r['Drive ID']) ? 'id:' + str(r['Drive ID']) : isWebLink(r.Link) ? 'url:' + str(r.Link) : 'key:' + str(r['File Key']); }
  /* ---- R-125 part 4b (2711): a file on every game that fits. One Event Files row with no Event Key and a rule (Event Types, School, Season
   * From, Season To): it shows on each fitting game, with no copy per game, games added later included. A row with no Event Key and no rule
   * stays what it was (an ad on its sponsor). Never a sponsor's ad (they keep Put on every game that fits… on the sponsor), never a run of show,
   * a rundown, a board button or a file the app made; never in the crew's emails. */
  var FILE_RULE_COLS = ['Event Types', 'School', 'Season From', 'Season To'], FILE_RULE_KINDS = ['Media', 'Script', 'Other'];
  /** A recurring file's rule ({ types, school, from, to }), or null for a row on one game or on its sponsor. */
  function fileRule(r) {
    if (!r || str(r['Event Key']) || !FILE_RULE_COLS.some(function (k) { return str(r[k]).trim(); })) return null;
    return { types: sponsorTypes(r['Event Types']), school: str(r.School), from: sponsorMd(r['Season From']), to: sponsorMd(r['Season To']) };
  }
  /** Can this file be put on every game that fits? (A game's own file of a kind that may recur, not a sponsor's ad, not one the app made.) */
  function fileRuleOk(r) { return !!r && FILE_RULE_KINDS.indexOf(fileKind(r.Kind)) >= 0 && !str(r['Ad Key']) && !str(r['Sponsor Key']) && !str(r.Sponsor) && str(r.Notes).indexOf(ROS_MADE_NOTE) !== 0; }
  /** The one rule for "this game fits": not cancelled or from another year, dated, one of the types (none = any), the school's home game (blank =
   * both), inside the season (MM-DD, across New Year when From is after To). Season buttons (seasonButtonFits) and recurring files both use it. */
  function gameFits(M, rule, ev) {
    if (!rule || !ev || ev.cancelled || ev.old || !isDate(ev.date)) return false;
    var types = rule.types || [];
    if (types.length && !types.some(function (t) { return norm(t) === norm(ev.type); })) return false;
    if (rule.school && norm(ev.home) !== norm(rule.school)) return false;
    var md = ev.date.slice(5); if (md === '02-29') md = '02-28';
    var p = sponsorMdPos(md), a = rule.from ? sponsorMdPos(rule.from) : 0, z = rule.to ? sponsorMdPos(rule.to) : 9999;
    return a <= z ? p >= a && p <= z : p >= a || p <= z;
  }
  /** A recurring file's row is on this game: the rule fits, this school year's, a crew game we film (never JV, away, Board only; no media on an
   * independent game). */
  function fileRuleFits(M, r, ev) {
    var rule = fileRule(r); if (!rule || !fileRuleOk(r) || !gameFits(M, rule, ev) || ev.boardOnly) return false;
    var yr = str(ev.row && ev.row['School Year']) || str(M.year); if (str(r['School Year']) && yr && str(r['School Year']) !== yr) return false;
    if (fileKind(r.Kind) === 'Media' && ev.independent) return false;
    return !notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M);
  }
  /** The Event Files rows sorted out once: by game, the ones with a rule, and how many games each file is on. Kept on M.memo when the page
   * asked for it (App.rebuild sets it, Store._apply drops it on every edit), and only for that very list of rows: a copy of M with other
   * rows, and the server, which changes rows in place, work it out each time. */
  function fileIndex(M) {
    var rows = M.db['Event Files'] || [], memo = M.memo;
    if (memo && memo.files && memo.files.rows === rows && memo.files.n === rows.length) return memo.files;
    var ix = { rows: rows, n: rows.length, by: Object.create(null), rules: [], count: Object.create(null), games: new Map() }, seenOn = Object.create(null);
    rows.forEach(function (r, i) {
      var ek = str(r['Event Key']), k = fileIdentity(r), x = { i: i, r: r, id: k };
      if (!ek) { if (fileRule(r)) ix.rules.push(x); return; }
      (ix.by[ek] = ix.by[ek] || []).push(x);
      if (!seenOn[k + '|' + ek]) { seenOn[k + '|' + ek] = 1; ix.count[k] = (ix.count[k] || 0) + 1; }  // bug-check: events, not rows  // 2.46.0: an ad's row on its sponsor isn't an event
    });
    if (memo) memo.files = ix;
    return ix;
  }
  /** Every row on one game: its own rows and the recurring rows that fit it, in the Sheet's order. */
  function eventFileRows(M, ev) {
    if (!ev) return [];
    var ix = fileIndex(M), rules = ix.rules.filter(function (x) { return fileRuleFits(M, x.r, ev); });
    return (ix.by[ev.key] || []).concat(rules).sort(function (a, b) { return a.i - b.i; }).map(function (x) { return x.r; }).filter(function (r) { return fileKind(r.Kind) !== 'Highlights'; });  // R-161 part 1a: highlights show in the Footage block only
  }
  /** The games a recurring row is on now, by date. */
  function fileRuleGames(M, r) { return (M.events || []).filter(function (e) { return fileRuleFits(M, r, e); }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.key.localeCompare(b.key); }); }
  /** The rule in words: "Football and Volleyball · High · Aug 15 – Nov 30" ("Every game" when the rule is empty). */
  function fileRuleWords(rule) {
    if (!rule) return '';
    var md = function (v) { var m = /^(\d{2})-(\d{2})$/.exec(str(v)); return m ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[1] - 1] + ' ' + (+m[2]) : ''; };
    var t = rule.types && rule.types.length ? rule.types.join(', ') + ' games' : 'Every game';
    var when = rule.from && rule.to ? md(rule.from) + ' – ' + md(rule.to) : rule.from ? 'from ' + md(rule.from) : rule.to ? 'until ' + md(rule.to) : '';
    return [t, rule.school ? 'at ' + rule.school : '', when].filter(Boolean).join(' · ');
  }
  /** A new recurring row from a file's row (Put on games… › Every game that fits): the file, kind, name and media settings, no Event Key, the rule.
   * o: { key, year, now, types (array or text), school, from, to }. The rule needs at least one part (a blank rule would be an ad's row). */
  function fileRuleRow(from, o) {
    o = o || {};
    var row = eventFileRow({ key: o.key, year: o.year, event: '', kind: from.Kind, name: from.Name, link: from.Link, driveId: from['Drive ID'], now: o.now, from: from });
    row['Crew Can See'] = false;  // never in the crew's emails
    return Object.assign(row, fileRulePatch(o));
  }
  /** The rule columns for Change which games… (types: an array or "A; B"). An all-blank rule becomes every game this school year: Season From is the
   * year's start (07-01), so the row stays a recurring file. */
  function fileRulePatch(o) {
    o = o || {};
    var types = (Array.isArray(o.types) ? o.types : sponsorTypes(o.types)).map(function (t) { return cleanText(t); }).filter(Boolean);
    var p = { 'Event Types': types.join('; '), School: cleanText(fileText(o.school)).slice(0, 60), 'Season From': sponsorMd(o.from), 'Season To': sponsorMd(o.to) };
    if (!FILE_RULE_COLS.some(function (k) { return str(p[k]); })) p['Season From'] = '07-01';
    return p;
  }
  /** One event's files, by kind then name: [{ key, kind, name, url, driveId, crew, demo, same (how many events have this file), every (a recurring
   * file: its rule), row }]. */
  function eventFiles(M, ev) {
    if (!ev) return [];
    var order = function (k) { var i = FILE_KINDS.indexOf(k); return i < 0 ? FILE_KINDS.length : i; };
    var ix = fileIndex(M), count = ix.count, kept = M.memo && ix.games.get(ev);
    if (kept) return kept.map(function (f) { return Object.assign({}, f); });
    var own = {}; (ix.by[ev.key] || []).forEach(function (x) { own[x.id] = 1; });
    var out = eventFileRows(M, ev).filter(function (r) { if (str(r['Event Key'])) return true; var k = fileIdentity(r); if (own[k]) return false; own[k] = 1; return true; }).map(function (r) {  // bug-check: two rules for one file list it once  // R-125 part 4b: a game that has its own copy shows that one
      var id = str(r['Drive ID']), rule = str(r['Event Key']) ? null : fileRule(r);
      return { key: str(r['File Key']), kind: fileKind(r.Kind), name: str(r.Name) || (id ? 'Drive file' : linkName(r.Link)), url: fileLink(r), driveId: id, crew: !rule && bool(r['Crew Can See']), demo: /^demo-/.test(id), same: rule ? 1 : count[fileIdentity(r)] || 1, made: str(r.Notes).indexOf(ROS_MADE_NOTE) === 0, every: rule, row: r };  // 2.39.0: made = the app's run of show or ad copy PDF
    }).sort(function (a, b) { return order(a.kind) - order(b.kind) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
    if (!M.memo) return out;
    ix.games.set(ev, out);
    return out.map(function (f) { return Object.assign({}, f); });  // a copy each time: a caller may add to what it gets
  }
  /** 2.95.3 (R-119 #11, 2458): what a file row is at a glance, for its icon and colour on the Files tab: video, graphic or audio (a Media file
   * by Plays as, or by its name when Plays as is blank), script (a Script, or a Media read), run of show (the PDF and its Rundown rows), or
   * other. f: an eventFiles item. { look, label }. */
  var FILE_LOOKS = { video: 'Video', graphic: 'Graphic', audio: 'Audio', script: 'Script', ros: 'Run of show', other: 'Other file' };
  function fileLook(f) {
    var k = f && f.kind, pa = str(f && f.row && f.row['Plays As']), n = str(f && f.name).toLowerCase(), look = 'other';
    if (k === 'Run of show' || k === 'Rundown') look = 'ros';
    else if (k === 'Script') look = 'script';
    else if (k === 'Media') look = pa === 'Video' ? 'video' : pa === 'Graphic' ? 'graphic' : pa === 'Audio' ? 'audio' : pa === 'Read' ? 'script'
      : /\.(mp4|mov|m4v|avi|wmv|mkv|webm)$/.test(n) ? 'video' : /\.(mp3|wav|m4a|aac|aiff?)$/.test(n) ? 'audio' : /\.(png|jpe?g|gif|bmp|heic|webp|tiff?)$/.test(n) ? 'graphic' : 'other';
    else if (/ad copy$/i.test(str(f && f.name))) look = 'script';
    return { look: look, label: FILE_LOOKS[look] };
  }
  /** How many files an event has (the paperclip and the Grid's Files column). */
  function eventFileCount(M, ev) { return ev ? eventFiles(M, ev).length : 0; }  // R-125 part 4b: files on every game that fits count too
  /** Every row of the same file (Replace… updates them all, 1089). */
  function fileCopies(db, row) { var k = fileIdentity(row); return (db['Event Files'] || []).filter(function (r) { return fileIdentity(r) === k; }); }
  /** R-126: Drive's video length (milliseconds) as the app writes a length (":30", "1:15"), to the nearest second (decision on rounding).
   * '' under 1 second, over 99:59 (the Length box holds up to 99:59; a full game never plays in a run of show), or not a number. */
  function lengthFromMs(ms) {
    var n = Number(ms); if (!isFinite(n) || str(ms).trim() === '') return '';
    var s = Math.round(n / 1000); if (s < 1 || s > 99 * 60 + 59) return '';
    return (s >= 60 ? Math.floor(s / 60) : '') + ':' + pad(s % 60);
  }
  var NO_LENGTH_AS = ['Graphic', 'Read', 'Audio'];  // R-126: what plays as one of these never takes a length from Drive
  /** R-126: the Media files on an event that Read lengths would ask Drive about: a Drive file with no Length that isn't a graphic, a read or a sound. */
  function lengthWants(M, evKey) {
    var seen = {}, out = [];
    var ev = M.eventByKey && M.eventByKey[str(evKey)];
    (ev ? eventFileRows(M, ev) : (M.db['Event Files'] || []).filter(function (r) { return str(r['Event Key']) === str(evKey); })).forEach(function (r) {  // R-125 part 4b: a file on every game that fits too
      var id = str(r['Drive ID']);
      if (fileKind(r.Kind) !== 'Media' || !id || str(r.Length).trim() || NO_LENGTH_AS.indexOf(str(r['Plays As'])) >= 0 || seen[id]) return;
      seen[id] = 1; out.push(id);
    });
    return out;
  }
  /** R-126: the Length patches for what Drive read ({ driveId: ms }): every Media row of that file (and its copies on other games) whose Length is
   * blank. A length already there (typed, or from the AV sheet) is never changed. Returns [{ key, Length }]. */
  function lengthFills(db, read) {
    read = read || {}; var rows = db['Event Files'] || [], out = [], done = {};
    rows.forEach(function (r) {
      var len = fileKind(r.Kind) === 'Media' ? lengthFromMs(read[str(r['Drive ID'])]) : ''; if (!len) return;
      [r].concat(fileCopies(db, r)).forEach(function (c) { var k = str(c['File Key']); if (done[k] || fileKind(c.Kind) !== 'Media' || str(c.Length).trim() || NO_LENGTH_AS.indexOf(str(c['Plays As'])) >= 0) return; done[k] = 1; out.push({ key: k, Length: len }); });  // bug-check: a graphic, read or sound copy keeps no length
    });
    return out;
  }
  /** "2026-10-09 High vs Plano - Run of show.pdf" for a file you attach (decision 1071). */
  function eventFileName(ev, kind, ext, own) {
    var base = own && (fileKind(kind) === 'Media' || fileKind(kind) === 'Board') ? fileText(own) : [str(ev && ev.date), str(ev && ev.name)].filter(Boolean).join(' ') + ' - ' + fileKind(kind);  // 2.39.1 bug-check: a media file keeps its own name
    base = base.replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '').slice(0, 120) || 'Event file';
    var e = str(ext).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    return base + (e ? '.' + e : '');
  }
  /** A new Event Files row (the page adds it as an unsaved change). o: { key, year, event, kind, name, link, driveId, crew, now }. */
  function eventFileRow(o) {
    o = o || {};
    var row = { 'File Key': str(o.key), 'School Year': str(o.year), 'Event Key': str(o.event), Kind: fileKind(o.kind), Name: cleanText(fileText(o.name)).slice(0, 120) || 'File',
      Link: isWebLink(o.link) ? str(o.link) : '', 'Drive ID': str(o.driveId), 'Crew Can See': !!o.crew, 'Added At': str(o.now).slice(0, 16), Notes: '' };
    if (row.Kind === 'Board') { row.Button = cleanText(fileText(o.button !== undefined ? o.button : o.from && str(o.from.Button) ? o.from.Button : row.Name)).slice(0, 60); row['On Board'] = false; }  // 2.67.0 (R-88, 1869)
    if ((row.Kind === 'Board' || row.Kind === 'Media') && (/^video\//i.test(str(o.mime)) || (o.from && str(o.from['Plays As']) === 'Video'))) row['Plays As'] = 'Video';
    if (o.from && row.Kind === 'Media') { MEDIA_COLS.forEach(function (k) { if (o.from[k] !== undefined) row[k] = o.from[k]; }); row['Crew Can See'] = false; }  // 2.39.1 bug-check: Add to other events… keeps the file's Media settings (1142)
    return row;
  }
  /** The Media settings that belong to the file, so every copy shares them (1142). TriCaster Auto stays with its own row. */
  var MEDIA_COLS = ['Plays As', 'Length', 'When', 'Sponsor', 'Ad Copy', 'On TriCaster', 'Sponsor Key', 'Ad Key', 'Approved'];  // 2.46.0 (R-56): the sponsor, the ad and its Approved belong to the ad too
  /** Kinds a student may be sent (Crew can see): never Media or the Rundown (2.39.1 bug-check). */
  function crewKindOk(kind) { kind = fileKind(kind); return kind !== 'Media' && kind !== 'Rundown' && kind !== 'Board' && kind !== MATCHUP_KIND && kind !== 'Highlights'; }  // R-86 (bug-check): a BoxCast picture never goes to the crew  // 2.67.0: board graphics stay off the crew's links
  /** The events Add to other events… offers (1090): this school year's, not cancelled, not the file's own events, by date.
   * [{ key, date, name, type, independent, has (already has this file) }]. */
  function fileEventChoices(M, row) {
    var have = {}; fileCopies(M.db, row).forEach(function (r) { if (str(r['Event Key'])) have[str(r['Event Key'])] = 1; else if (fileRule(r)) M.events.forEach(function (e) { if (fileRuleFits(M, r, e)) have[e.key] = 1; }); });  // R-125 part 4b: a game it's on every game of has it
    M.events.forEach(function (e) { if (seasonPlaysIt(M, row, e)) have[e.key] = 1; });
    var media = fileKind(row && row.Kind) === 'Media';
    return M.events.filter(function (e) { return !e.cancelled && isDate(e.date) && !(media && e.independent); }).map(function (e) {  // 2.39.1 verification: Media only on crew events (1166)
      return { key: e.key, date: e.date, name: e.name, type: e.type, independent: !!e.independent, has: !!have[e.key] };
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name); });
  }
  /** R-125 part 4a (2710): Put on games… for several files at once. The games offered (Add to other events…'s rule for each file:
   * this school year's, not cancelled; no independent game when any file is Media), each with how many of the files it already has.
   * [{ key, date, name, type, independent, has (count), all (has every file) }]. */
  function filesPutChoices(M, rows) {
    rows = (rows || []).filter(Boolean);
    var media = rows.some(function (r) { return fileKind(r.Kind) === 'Media'; }), have = {};
    rows.forEach(function (row, i) { fileCopies(M.db, row).forEach(function (r) { var k = str(r['Event Key']); if (k) (have[k] = have[k] || {})[i] = 1; else if (fileRule(r)) M.events.forEach(function (e) { if (fileRuleFits(M, r, e)) (have[e.key] = have[e.key] || {})[i] = 1; }); }); });  // R-125 part 4b
    rows.forEach(function (row, i) { M.events.forEach(function (e) { if (seasonPlaysIt(M, row, e)) (have[e.key] = have[e.key] || {})[i] = 1; }); });
    return M.events.filter(function (e) { return !e.cancelled && isDate(e.date) && !(media && e.independent); }).map(function (e) {
      var n = Object.keys(have[e.key] || {}).length;
      return { key: e.key, date: e.date, name: e.name, type: e.type, independent: !!e.independent, has: n, all: rows.length > 0 && n === rows.length };
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name); });
  }
  function seasonPlaysIt(M, row, ev) {
    if (!row || !ev) return false; var k = fileIdentity(row);
    return seasonMediaButtons(M).some(function (bb) { return fileIdentity(seasonButtonFile(M, bb).row) === k && seasonButtonFits(M, bb, ev); });
  }
  /** R-179 part 3 (3836): Put on games…'s games in two groups: { up: from today on, by date; past: before today, newest first }. */
  function putChoiceGroups(list, today) {
    var up = [], past = []; today = str(today).slice(0, 10);
    (list || []).forEach(function (e) { (str(e.date) < today ? past : up).push(e); });
    var by = function (a, b) { return str(a.date).localeCompare(str(b.date)) || str(a.name).localeCompare(str(b.name)) || str(a.key).localeCompare(str(b.key)); };
    up.sort(by); past.sort(function (a, b) { return by(b, a); });
    return { up: up, past: past };
  }
  /** The rows Put on games… adds: each file on each picked game that doesn't have it yet. [{ event, row }] (row = the file's own row). */
  function filesPutPlan(M, rows, eventKeys) {
    var out = [], ok = {}, seen = {};
    rows = (rows || []).filter(function (r) { if (!r) return false; var k = fileIdentity(r); if (seen[k]) return false; seen[k] = 1; return true; });  // bug-check: the same file ticked twice goes on once
    filesPutChoices(M, rows).forEach(function (e) { ok[e.key] = 1; });
    (eventKeys || []).forEach(function (k) {
      if (!ok[k]) return;
      (rows || []).forEach(function (row) {
        if (!row) return;
        var on = fileCopies(M.db, row).some(function (r) { return str(r['Event Key']) === k || (!str(r['Event Key']) && fileRuleFits(M, r, M.eventByKey[k])); });  // R-125 part 4b
        if (!on && !seasonPlaysIt(M, row, M.eventByKey[k])) out.push({ event: k, row: row });
      });
    });
    return out;
  }
  /** The lines a student's schedule email adds under a shift: the files you let the crew see (decision 1077). */
  function crewFileLines(M, s) {
    return eventFiles(M, s && s.event).filter(function (f) { return f.crew && f.url && !f.demo && crewKindOk(f.kind); }).map(function (f) { return '   ' + f.kind + ': ' + fileText(f.name) + ' ' + f.url; });
  }
  /** The Drive files a student's schedule email shares with them (your Change on 1078): crew-visible files of the events they're on. */
  function crewShareIds(M, studentKey, shifts) {
    var out = [];
    (shifts || []).forEach(function (s) {
      if (!s || !s.event || !crewOf(M, s).some(function (a) { return a.student === studentKey; })) return;
      eventFiles(M, s.event).forEach(function (f) { if (f.crew && f.driveId && !f.demo && crewKindOk(f.kind) && out.indexOf(f.driveId) < 0) out.push(f.driveId); });
    });
    return out;
  }

  /* ---- 2.64.0 (R-87 part 1, decisions 1800–1807, 1812, 1814–1816, 1820–1829): the media and script importer (Events › Import media
   * and scripts…). The server lists files (a Drive folder, an import list, files you pick or drop) with their names, folders and dates, and for a
   * Google Sheet the rows each tab marks yellow (what the crew plays). The code here decides which events each file goes on (no AI, 1803): a date in
   * a tab or file name, the school's words, the opponent, the event's name, a folder's name, your earlier picks, the AV sheet's rows, a sponsor's
   * preferences. The page shows the check screen, the server makes the shortcuts and copies (1802), the page adds the Event Files rows (one Undo).
   * Nothing here reads or keeps a script's words (1812): a PA read's copy is the only text, and the server takes students' names out first. */
  var IMPORT_NOTE = 'Imported ', IMPORT_SHORTCUT = 'Shortcut in the game folder: ', IMPORT_ORIGINAL = 'Original: ';  // tags in Notes: never reword them (old rows are found by them)
  var IMPORT_MOVED = 'Moved from folder: ', AV_CONVERT_NOTE = 'From the AV sheet';  // 2.69.0 (R-101, R-97): tags too, never reword them
  var IMPORT_NAMES_KEY = 'Media Import Names', IMPORT_COPIES_KEY = 'Media Import Keep Copies';
  var IMPORT_LIST_HEADERS = ['File', 'Goes on', 'Kind', 'Plays as', 'Slot', 'Runs at', 'Note'];
  var IMPORT_MAX_FILES = 400;
  var IMPORT_SKIP_RE = /^(desktop\.ini|thumbs\.db|\.ds_store|icon\r?)$|^~\$|^\._/i;
  var IMPORT_PROJECT_RE = /\.(ai|psd|psb|eps|indd|idml|prproj|aep|aepx|drp|fcpx|fcpxml|zip|rar|7z|dmg|exe|lnk|url|tmp|ini|xmp|lrcat)$/i;
  var IMPORT_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  var IMPORT_DAYS = [[/ (patriots? day|september 11(th)?|9 11) /, 9, 11], [/ (veterans? day) /, 11, 11]];
  var IMPORT_STOP = ('the a an and of vs v at for in on to by with from wylie isd high school hs pa read reads av sheet sheets script scripts run show shows ' +
    'pregame pre game video videos graphic graphics gfx final draft copy new updated v1 v2 v3 4k hd mp4 mov png jpg pdf docx doc').split(' ');
  var IMPORT_ALIAS = [[/\btwb\b/g, 'that wylie band'], [/\bwehs\b/g, 'wylie east'], [/\bwhs\b/g, 'wylie high'], [/\bmtp\b/g, 'meet the pirates'], [/\bmtr\b/g, 'meet the raiders']];
  function isImported(r) { return str(r && r.Notes).indexOf(IMPORT_NOTE) === 0; }
  /** "Napoli's ad.mp4" → "Napoli's ad": a file's name without its extension. */
  function importBase(name) { return fileText(name).replace(/\.[a-z0-9]{1,5}$/i, '').trim(); }
  function importText(v) { return ' ' + norm(v).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
  function importWords(v) { return importText(v).trim().split(' ').filter(function (w) { return w.length > 1 && IMPORT_STOP.indexOf(w) < 0 && !/^\d+$/.test(w); }); }
  /** What a file is (1816): { kind, playsAs } for one the app keeps on events, or { skip: why } (a system or project file, an Excel workbook). */
  function mediaImportKind(it) {
    var name = str(it && it.name), mime = str(it && it.mime).toLowerCase(), ext = str((/\.([a-z0-9]{1,5})$/i.exec(name) || [])[1]).toLowerCase();
    if (it && it.refused) return { skip: str(it.refused) };  // the server says: in the trash, or one of the app's own files (the workbook, a backup)
    if (!name || IMPORT_SKIP_RE.test(name)) return { skip: 'a system file' };
    if (/google-apps\.(folder|form|script|site|shortcut|jam|drawing|map)$/.test(mime)) return { skip: 'not a file for an event' };
    if (IMPORT_PROJECT_RE.test(name)) return { skip: 'a design or project file, not something to play' };
    var w = importText(importBase(name));
    if (mime === 'application/vnd.google-apps.spreadsheet') return { kind: 'Run of show', sheet: true };
    if (/^(xlsx|xls|xlsm|ods)$/.test(ext) || /spreadsheetml|ms-excel|opendocument\.spreadsheet/.test(mime)) {  // 1805; 2.77.0 (R-90, 2010): read through a temporary Google copy
      if (it && it.converted) return { kind: 'Run of show', sheet: true, converted: true };
      return { skip: it && it.convertError ? 'an Excel file Google couldn’t open (' + str(it.convertError).slice(0, 120) + ')' : 'an Excel file the app couldn’t read', convert: true };
    }
    if (/^video\//.test(mime) || /^(mp4|mov|m4v|avi|wmv|mkv|webm)$/.test(ext)) return { kind: 'Media', playsAs: 'Video' };
    if (/^image\//.test(mime) || /^(png|jpe?g|gif|bmp|heic|heif|webp|tiff?)$/.test(ext) || /google-apps\.presentation$/.test(mime)) return { kind: 'Media', playsAs: 'Graphic' };
    if (/^audio\//.test(mime) || /^(mp3|wav|m4a|aac|aiff?|flac|ogg|wma)$/.test(ext)) return { kind: 'Other', playsAs: 'Audio', audio: true };  // 1816: not ours unless you tick We play it
    var doc = mime === 'application/vnd.google-apps.document' || /^(docx?|pdf|txt|rtf|odt)$/.test(ext) || /wordprocessingml|msword|\/pdf|text\/plain|rtf/.test(mime);
    if (!doc) return { skip: 'not a kind of file the app keeps on events' };
    if (/ (run of shows?|ros|av sheets?|av run of shows?) /.test(w)) return { kind: 'Run of show' };
    if (/ (pa reads?|psa|ad copy) /.test(w) || (/ (announcements?|pa) /.test(w) && !/ (scripts?|pre ?game|schedule) /.test(w))) return { kind: 'Media', playsAs: 'Read', read: true };
    return { kind: 'Script' };
  }
  /** 2.67.0 (R-88, 1882): a file for the board: a graphic, video or slide deck whose folder or name says Board (Daktronics, scoreboard), not a
   * sponsor's "Board Meals". */
  function mediaImportBoard(it, path, k) {
    var t = importText((path || []).join(' ') + ' ' + importBase(it && it.name)).replace(/ board meals? /g, ' ');
    if (!/ (board|boards|daktronics|scoreboard|jumbotron) /.test(t)) return false;
    var name = str(it && it.name), mime = str(it && it.mime).toLowerCase(), ext = str((/\.([a-z0-9]{1,5})$/i.exec(name) || [])[1]).toLowerCase();
    return (k.kind === 'Media' && (k.playsAs === 'Graphic' || k.playsAs === 'Video')) || /^(pptx?|key|odp)$/.test(ext) || /presentationml|ms-powerpoint|google-apps\.presentation/.test(mime);
  }
  /** 2.68.0 (1897): a numbered slide's stem, for one slideshow button: "Senior Night slide 3" → "Senior Night", "Slide12" → "" (no stem: the
   * folder names it), "Senior Night (3)" → "Senior Night". Only a number after the word slide, picture, pic or photo, or in brackets, is a slide
   * number (bug-check): "Drumline 10 17", "Oct 24", "Senior Night v2", "Class of 26", "Banner 720" and "IMG_123" → null. */
  function boardSlideStem(base) {
    var s = str(base).trim(), m = /^(.*?)[\s_.-]*(?:\b(slides?|pictures?|pics?|photos?)[\s_.#-]*(\d{1,3})|\((\d{1,3})\))$/i.exec(s);
    if (!m || (m[4] && !/[a-z]/i.test(m[1]))) return null;
    return m[1].replace(/[\s_.-]+$/, '').trim();
  }
  /** The dates a name means, inside the school year: 8/20/26, 10-15-2026, 9/11, Sept. 11, October 29th, a tab's MMDD ("1015 WEHS vs. Rowlett"),
   * Patriots Day (Sep 11), Veterans Day (Nov 11). Times (6:30) never count. */
  function mediaImportDates(M, text) {
    var t = ' ' + norm(text) + ' ', out = [], yr = yearRange(M);
    var add = function (m, d, y) {
      m = +m; d = +d; if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return;
      var yy = y ? (+y < 100 ? 2000 + +y : +y) : (m >= 8 ? M.season : M.season + 1), iso = yy + '-' + pad(m) + '-' + pad(d);
      if (isDate(iso) && iso >= yr.from && iso <= yr.to && out.indexOf(iso) < 0) out.push(iso);
    };
    t.replace(/(^|[^\d:])(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}|\d{2}))?(?![\d:])/g, function (all, pre, m, d, y) { add(m, d, y); return all; });
    t.replace(/(^|[^a-z])(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(st|nd|rd|th)?(?![\d:])/g, function (all, pre, mo, d) { add(IMPORT_MONTHS[mo], d); return all; });
    var lead = /^\s*(\d{3,4})\s+[a-z]/.exec(t);
    if (lead) { var L = lead[1]; add(L.slice(0, L.length - 2), L.slice(-2)); if (L.length === 3) add(L.slice(0, 2), L.slice(2)); }  // "910" is Sep 10, "109" is Oct 9: a three-digit tab name can be either (the events decide)
    var w = importText(text); IMPORT_DAYS.forEach(function (d) { if (d[0].test(w)) add(d[1], d[2]); });
    return out;
  }
  /** Which school a name is about (1803): { school: 'High'|'East'|'', habit } — habit when only the naming habit says so (High's countdowns are
   * "PREGAME<opponent>"; East's are dated). Both schools' words (a crosstown "WHS vs. WEHS") say nothing. */
  function mediaImportSchool(text, name) {
    var t = importText(text).replace(/ high school /g, ' ');  // "Wylie East High School" is East; "High" alone is High
    var e = / (wehs|wylie east|east|raiders?|pride of the east|mtr|meet the raiders?|dubeast|sapphires|royals) /.test(t);
    var h = / (whs|wylie high|wylie hs|high|pirates?|mtp|meet the pirates?|twb|that wylie band|pacesetters) /.test(t);
    if (e !== h) return { school: e ? 'East' : 'High', habit: false };
    if (!e && /^\s*pre-?game/i.test(str(name))) return { school: 'High', habit: true };
    return { school: '', habit: false };
  }
  /** How well a name names an opponent: 3 the whole name ("vs Royse City"), 2 run together (PREGAMEROWLETT), 1 the last word (HORNSCRIPT26 = Mesquite
   * Horn) or the initials (PREGAMENG2026 = North Garland), 0 not at all. */
  function importOppScore(text, opp) {
    var t = importText(text), o = importText(opp).trim(); if (!o) return 0;
    var compact = t.replace(/ /g, ''), oc = o.replace(/ /g, ''), words = o.split(' '), last = words[words.length - 1];
    if (t.indexOf(' ' + o + ' ') >= 0) return 3;
    if (oc.length >= 5 && compact.indexOf(oc) >= 0) return 2;
    if (words.length > 1 && last.length >= 4 && compact.indexOf(last) >= 0) return 1;
    var bare = compact.replace(/pre ?game|scripts?|20\d\d|\d+/g, '');
    if (words.length > 1 && bare === words.map(function (x) { return x.charAt(0); }).join('')) return 1;
    return 0;
  }
  /** How well a name names an event (1803): its distinctive words (2 or more, or one long one), or its initials (WMI). 0 = not at all. */
  function importNameScore(text, evName) {
    var tw = importWords(text), ew = importWords(evName); if (!ew.length) return 0;
    var ini = importText(evName).trim().split(' ').filter(function (w) { return !/^\d/.test(w); }).map(function (w) { return w.charAt(0); }).join('');
    if (ini.length >= 3 && tw.indexOf(ini) >= 0) return 3;
    var hit = ew.filter(function (w) { return tw.indexOf(w) >= 0 || tw.indexOf(w.replace(/s$/, '')) >= 0 || tw.indexOf(w + 's') >= 0; }).length;
    return hit >= 2 || (hit === 1 && ew.length === 1 && ew[0].length >= 5) ? hit : 0;
  }
  /** One edit apart (CoCo Scrimp = CoCo Shrimp), for words of 5 letters or more (1815). */
  function importNearWord(a, b) {
    if (a === b) return true; if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, miss = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++miss > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return miss + (a.length - i) + (b.length - j) <= 1;
  }
  /** Is a row's name ("Napoli's", "TWB Walk On Video", "CoCo Scrimp") this file ("Napolis 30.mp4", "That Wylie Band Walk On Video 2026")? Every word
   * of the shorter one is in the longer one (aliases spelled out: TWB = That Wylie Band), allowing one typo in a long word. */
  function importMediaMatch(a, b) {
    var ex = function (v) { var t = importText(v); IMPORT_ALIAS.forEach(function (x) { t = t.replace(x[0], x[1]); }); return importWords(t).filter(function (w) { return ['ad', 'ads', 'spot'].indexOf(w) < 0; }); };
    var x = ex(a), y = ex(b); if (!x.length || !y.length) return 0;
    // 2.81.2 (R-116, 2102): words run together count as the words ("PeiWei" in the AV sheet = "Pei_Wei_6s_Pool"): each side also offers its
    // neighbours joined, two or three at a time, and the shorter side may be one word run together.
    var joins = function (ws) { var out = ws.slice(); for (var i = 0; i < ws.length; i++) { if (i + 1 < ws.length) out.push(ws[i] + ws[i + 1]); if (i + 2 < ws.length) out.push(ws[i] + ws[i + 1] + ws[i + 2]); } return out; };
    var s = x.length <= y.length ? x : y, l = s === x ? y : x, lj = joins(l);
    var has = function (w) { return lj.some(function (v) { return importNearWord(w, v); }); };
    var ok = s.every(has);
    if (!ok && s.length >= 2 && s.length <= 3) { var sj = s.join(''); ok = has(sj); if (ok) s = [sj]; }
    return ok && (s.length >= 2 || s[0].length >= 5) ? s.length : 0;  // one short word ("band") names too many files
  }
  /** A length as the run of show shows it: ":30", "1:15". A sheet's "01:03:00" (Sheets read 1:03 as a time) is 1:03; "00:30:00" is :30. */
  function importLen(v) {
    var s = str(v).trim(), m;
    if ((m = /^(\d{1,2}):(\d{2}):00$/.exec(s))) return +m[1] ? +m[1] + ':' + m[2] : ':' + m[2];
    if ((m = /^:?(\d{1,2})$/.exec(s))) return ':' + pad(+m[1]);
    if ((m = /^(\d{1,2}):(\d{2})$/.exec(s))) return +m[1] ? +m[1] + ':' + m[2] : ':' + m[2];
    return '';
  }
  /** The rows of one AV sheet tab the crew plays (yellow), with their section and when they play (1804): [{ section, clock, time, event, display,
   * audio, len, playsAs, pa, when }]. values/bgs: the tab's display values and backgrounds (row by row, from the top). A halftime row is "after the
   * visiting band" or "after the home band" by its place, never by the school its text names (your note: High sheets say "after WEHS Band"). */
  function avSheetRows(values, bgs) { return avSheetParse(values, bgs).yellow; }
  /** 2.69.0 (R-97, your Change on 1836 and 1843): the whole tab as run of show data, the rundown file's rows (RUNDOWN_HEADERS): every row in the
   * sheet's order, a yellow row's Media = what the crew plays. { rows, info: '', problems: [] } like rundownParse. */
  function avSheetRundown(values, bgs) { var p = avSheetParse(values, bgs); return { rows: p.rundown, info: '', problems: p.cut ? ['Only the first 120 rows of the AV sheet were read (' + p.cut + ' more left out).'] : [] }; }
  function avSheetParse(values, bgs) {
    var SEC = [[/^pre ?game$/, 'Pregame'], [/^(1st|first) quarter$/, '1st Quarter'], [/^(2nd|second) quarter$/, '2nd Quarter'], [/^half ?time$/, 'Halftime'], [/^(3rd|third) quarter$/, '3rd Quarter'], [/^(4th|fourth) quarter$/, '4th Quarter'], [/^post ?game$/, 'Postgame'], [/^overtime$/, 'Overtime']];
    var yellow = function (hex) { var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(str(hex)); if (!m) return false; var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16); return r > 200 && g > 190 && b < 170; };
    var head = -1, col = { clock: 0, time: 1, event: 2, display: 3, audio: 4, len: 5, notes: -1 }, section = '', out = [], all = [], half = 0, cut = 0;
    (values || []).forEach(function (r, i) {
      r = (r || []).map(function (c) { return str(c).trim(); });
      if (head < 0) { var j = r.map(function (c) { return norm(c); }).indexOf('event'); if (j >= 0 && r.some(function (c) { return /clock/i.test(c); })) { head = i; r.forEach(function (c, k) { var n = norm(c); if (/clock/.test(n)) col.clock = k; else if (n === 'time') col.time = k; else if (n === 'event') col.event = k; else if (n === 'display') col.display = k; else if (n === 'audio') col.audio = k; else if (/segment|length|trt/.test(n)) col.len = k; else if (/^notes?$/.test(n)) col.notes = k; }); } return; }
      var first = norm(r[0] || ''), sec = SEC.filter(function (s) { return s[0].test(first); })[0];
      if (sec && !r.slice(1).some(Boolean)) { section = sec[1]; return; }
      var event = fileText(r[col.event] || ''); if (!event) return;
      var isY = !!(bgs && (bgs[i] || []).some(yellow));
      var disp = r[col.display] || '', aud = r[col.audio] || '', both = norm(disp + ' ' + aud), clock = r[col.clock] || '';
      var playsAs = /video|viceo/.test(both) || /\bvideo\b/i.test(event) ? 'Video' : /graphic/.test(both) ? 'Graphic' : /\bpa\b/.test(both) ? 'Read' : '';  // East's "Cheerleader Video" row says Live / PA: a video all the same
      var sect = section || 'Pregame', rclock = /Quarter$/.test(sect) && /^0?0:00$/.test(clock) ? 'End' : clock;  // the sheets' "0:00" under a quarter is its end (as rundownParse reads it)
      var cl = function (v, n) { return str(v).replace(/[^\s@<>(),;:"']+@[^\s@<>(),;:"']+/g, '').replace(/\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, '').replace(/<\s*>|\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim().slice(0, n); };  // bug-check (privacy): no address or phone number, whoever typed it (as the 2.65.0 rows were)
      if (all.length < 120) all.push({ section: sect, clock: cl(rclock, 120), time: cl(r[col.time], 120), seg: cl(event, 120), display: isY && (playsAs === 'Video' || playsAs === 'Graphic') ? playsAs : cl(rosWord(disp, ['Logo', 'Live', 'Video', 'Graphic']), 120),
        audio: cl(aud, 120), len: importLen(r[col.len]) || cl(r[col.len], 20), media: isY && (playsAs === 'Video' || playsAs === 'Graphic') ? cl(event, 120) : '', notes: col.notes >= 0 ? cl(r[col.notes], 300) : '', check: '' });
      else cut++;
      if (!isY) return;
      var when = '';
      if (section === 'Halftime' && /after|immediately/i.test(clock)) when = ++half === 1 ? 'Halftime, after the visiting band' : half === 2 ? 'Halftime, after the home band' : 'Halftime';
      else if (section === 'Halftime') when = /^0?0:00$/.test(clock) ? 'Start of halftime' : 'Halftime';
      else if (/Quarter$/.test(section)) when = 'End of ' + section.replace(' Quarter', ' quarter');
      else if (section === 'Pregame' || !section) when = 'Pregame' + (/^\d{1,2}[:.]\d{2}$/.test(clock) ? ' ' + clock.replace('.', ':') : '');
      else when = section;
      out.push({ section: section || 'Pregame', clock: clock, time: r[col.time] || '', event: event, display: disp, audio: aud, len: importLen(r[col.len]), playsAs: playsAs, pa: /\bpa\b/.test(both), when: when });
    });
    return { yellow: out, rundown: all, cut: cut };
  }
  /** Your earlier picks (Settings › Media Import Names): { name: event name }. */
  function importNamesMemo(S) { var v = str((S || {})[IMPORT_NAMES_KEY]); if (!v) return {}; try { var o = JSON.parse(v); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function importMemoKey(v) { return importText(importBase(v)).trim().replace(/ (20\d\d|\d{2})( |$)/g, ' ').trim(); }
  /** Keep copies of shared files (1802): No unless you ticked it. */
  function importKeepCopies(S) { return /^(yes|true)$/i.test(str((S || {})[IMPORT_COPIES_KEY])); }
  /** An import list (1801): a Google Sheet or CSV with File · Goes on · Kind · Plays as · Slot · Runs at · Note. Returns { rows: [{ file, goesOn, kind,
   * playsAs, slot, runsAt, note, contact }], error }. A Kind of Contact is a script contact (1820): File = the name, Goes on = what they cover
   * ("East Football"), Note = their school email; a student (by the school's student email domain, or anyone on the roster) is dropped. */
  function importListRows(grid, S, known) {
    var raw = ((grid || [])[0] || []).map(function (h) { return norm(h).replace(/[^a-z ]/g, '').trim(); });
    var at = function (re) { for (var i = 0; i < raw.length; i++) if (re.test(raw[i])) return i; return -1; };
    var c = { file: at(/^(file|files|link|name)$/), goes: at(/^(goes on|event|events|game|games|on)$/), kind: at(/^kind$/), plays: at(/^plays as$/), slot: at(/^(slot|when)$/), runs: at(/^runs at$/), note: at(/^(note|notes|email)$/) };
    if (c.file < 0 || (c.goes < 0 && c.kind < 0)) return { rows: [], dropped: 0, error: 'This isn’t an import list: it needs a File column and a Goes on column (File · Goes on · Kind · Plays as · Slot · Runs at · Note).' };
    var out = [], dropped = 0, get = function (r, i) { return i < 0 ? '' : cleanText(fileText((r || [])[i])); };
    (grid || []).slice(1).forEach(function (r) {
      var row = { file: get(r, c.file), goesOn: get(r, c.goes), kind: get(r, c.kind), playsAs: get(r, c.plays), slot: get(r, c.slot), runsAt: get(r, c.runs), note: get(r, c.note), contact: null };
      if (!row.file && !row.goesOn) return;
      if (/^contacts?$/i.test(row.kind)) {
        var sch = /\b(east|wehs)\b/i.test(row.goesOn) ? 'East' : /\b(high|whs)\b/i.test(row.goesOn) ? 'High' : '';
        var type = row.goesOn.replace(/\b(east|wehs|high|whs|wylie|scripts?|every|games?)\b/gi, ' ').replace(/\s+/g, ' ').trim();
        var email = (/[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+/.exec(row.note) || [''])[0].toLowerCase();
        var cr = { Name: row.file, Title: row.slot || 'Scripts', School: sch, Email: email, 'Event Type': type, Dates: false, Files: true, Source: 'Import list' };
        if (contactIsStudent(cr, S || {}, known || {}, [row.file, row.note])) { dropped++; return; }
        row.contact = cr; row.note = ''; out.push(row); return;
      }
      row.note = row.note.replace(/[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+/g, '').replace(/\+?\d[\d\s().-]{7,}\d/g, '').trim();  // no addresses or phone numbers on a file's row
      out.push(row);
    });
    return { rows: out, dropped: dropped, error: '' };
  }
  /** The events an import list's "Goes on" names: "Sep 25 East vs Garland · Oct 9 High vs Wylie East", "2026-10-01 Sample district Band Night",
   * "every High Football game until Oct 24". Returns [event] (unknown parts left out; o.notFound collects them). */
  function importGoesOn(M, text, pool, o) {
    var out = [], parts = str(text).split(/\s*(?:[;·•\n]|\s\+\s)\s*/).filter(Boolean);
    parts.forEach(function (p) {
      var every = /^\s*every\b/i.test(p), iso = /\b(\d{4}-\d{2}-\d{2})\b/.exec(p), ds = iso ? [iso[1]] : mediaImportDates(M, p);
      if (every) {
        var sc = mediaImportSchool(p, '').school, until = /until\s+(.+)$/i.exec(p), lim = until ? mediaImportDates(M, until[1])[0] : '';
        var ty = (Object.keys(M.types || {}).filter(function (t) { return importText(p).indexOf(' ' + importText(t).trim() + ' ') >= 0; })[0]) || 'Football';
        pool.forEach(function (e) { if (norm(e.type) === norm(ty) && (!sc || e.home === sc) && (!lim || e.date < lim) && out.indexOf(e) < 0) out.push(e); });
        return;
      }
      var cand = ds.length ? pool.filter(function (e) { return ds.indexOf(e.date) >= 0; }) : pool;
      if (cand.length > 1) {
        var rest = p.replace(/\b\d{4}-\d{2}-\d{2}\b/, ' ');
        var best = 0, top = []; cand.forEach(function (e) { var s = (contactNameKey(e.name) && importText(rest).indexOf(importText(e.name)) >= 0 ? 10 : 0) + importOppScore(rest, e.away) * 2 + importNameScore(rest, e.name) + (mediaImportSchool(rest, '').school === e.home && e.home ? 1 : 0); if (s > best) { best = s; top = [e]; } else if (s === best && s > 0) top.push(e); });
        cand = best > 0 && top.length === 1 ? top : ds.length ? cand : [];
      }
      if (cand.length === 1 && out.indexOf(cand[0]) < 0) out.push(cand[0]);
      else if (o && o.notFound) o.notFound.push(p);
    });
    return out;
  }
  /** The check screen (1803): every file the server listed, what it is, and the events it goes on.
   * scan: { items: [{ id, name, mime, url, path: [folder names], created, tabs: [{ name, gid, rows (avSheetRows) }], copy, list }], list: { rows } (importListRows) }.
   * o: { now }. Returns { files: [{ id, name, base, path, url, kind, playsAs, audio, level ('sure'|'guess'|'none'|'skip'), why, skip, convert, copy, len,
   *   pairedWith, sponsor, targets: [{ key, date, name, when, len, ticked, has, over, best }] }], notInApp: [{ name, date }], contacts: [rows], notFound: [text] }. */
  function mediaImportPlan(M, scan, o) {
    o = o || {}; scan = scan || {};
    var now = str(o.now || M.now).slice(0, 16), yr = yearRange(M), S = M.settings || {}, memo = importNamesMemo(S);
    var pool = M.events.filter(function (e) { return !e.cancelled && isDate(e.date) && e.date >= yr.from && e.date <= yr.to; });
    var boardPool = pool.concat((M.boardEvents || []).filter(function (e) { return !e.cancelled && isDate(e.date) && e.date >= yr.from && e.date <= yr.to; }));  // 2.67.0 (1882): board work goes on any event
    var crew = pool.filter(function (e) { return !e.independent; });
    var ef = M.db['Event Files'] || [];
    var hasOn = function (it, ev) { return ef.some(function (r) { return str(r['Event Key']) === ev.key && it.id && (str(r['Drive ID']) === it.id || str(r.Notes).indexOf(it.id) >= 0 || (str(r.Link) && str(r.Link) === str(it.link || it.url))); }); };
    var files = [], notInApp = [], seenNotIn = {}, notFound = [];
    var addNotIn = function (date, name) { var k = date + '|' + name; if (seenNotIn[k]) return; seenNotIn[k] = 1; notInApp.push({ date: date, name: name }); };
    // 1. Each listed file, and each tab of a Google Sheet, as one row of the check screen.
    var rows = [];
    (scan.items || []).slice(0, IMPORT_MAX_FILES).forEach(function (it) {
      var k = mediaImportKind(it), base = importBase(it.name), path = (it.path || []).map(str).filter(Boolean);
      var row = { id: str(it.id), name: str(it.name), base: base, path: path, url: str(it.url), mime: str(it.mime), created: str(it.created).slice(0, 10), kind: k.kind || '', playsAs: k.playsAs || '', audio: !!k.audio, skip: k.skip || '', convert: !!k.convert, copy: str(it.copy).slice(0, 4000), len: lengthFromMs(it.ms), targets: [], level: k.skip ? 'skip' : 'none', why: '', sponsor: null, pairedWith: '', tab: null };
      var tabHas = function (t) { return (t.rows && t.rows.length) || (t.rundown && t.rundown.rows && t.rundown.rows.length); };  // bug-check: a tab with no yellow rows is still a run of show
      if (k.sheet && (it.tabs || []).some(tabHas)) {
        // 2.69.0 (R-97, your Change on 1836): an AV sheet tab becomes run of show data on its game (Kind Rundown), read once; the sheet isn't attached.
        (it.tabs || []).forEach(function (t) { if (!tabHas(t)) return; rows.push(Object.assign({}, row, { id: row.id, kind: 'Rundown', tab: { name: str(t.name), gid: str(t.gid), rows: t.rows, rundown: t.rundown && Array.isArray(t.rundown.rows) ? t.rundown : { rows: [], info: '', problems: [] } }, name: str(t.name), base: base + ' · ' + str(t.name), url: row.url ? row.url.replace(/[#?].*$/, '') + (row.url.indexOf('/spreadsheets/') >= 0 && t.gid !== '' ? '#gid=' + t.gid : '') : '', targets: [] })); });
        return;
      }
      // 2.67.0 (R-88, 1882): a graphic, video or slide deck in a folder (or with a name) that says Board goes on the board: Kind Board, any event.
      if (mediaImportBoard(it, path, k)) { row.kind = 'Board'; row.playsAs = ''; row.skip = ''; row.level = 'none'; row.convert = false; }
      rows.push(row);
    });
    // 2.68.0 (1897): numbered pictures in one board folder ("Senior Night slide 1", "slide 2"…, or a deck saved as Slide1.PNG…) are one button,
    // named by their stem (or the folder when they have none).
    var slides = {};
    rows.forEach(function (r) {
      if (r.kind !== 'Board' || r.tab || !/^image\//.test(r.mime) && !/\.(png|jpe?g|gif|bmp|webp)$/i.test(r.name)) return;
      var stem = boardSlideStem(r.base); if (stem === null) return;
      var key = r.path.join('/') + '|' + norm(r.base.replace(/[\s_.#(-]*\d{1,3}\)?$/, '')); (slides[key] = slides[key] || []).push({ r: r, stem: stem });  // bug-check: "Slide 1" and "Photo 1" stay apart
    });
    Object.keys(slides).forEach(function (key) {
      var g = slides[key]; if (g.length < 2) return;
      var label = (g[0].stem || str(g[0].r.path[g[0].r.path.length - 1]) || 'Slideshow').slice(0, 60);
      g.forEach(function (x) { x.r.button = label; });
    });
    // 2. Read docs beside a graphic or video of the same name are its ad copy (the Vendor Fair .gdoc beside its .png, R-87).
    var READ_STOP = ['pa', 'read', 'reads', 'announcement', 'announcements', 'football', 'psa', 'copy', 'ad', '2026', '2027', '2025'];
    var core = function (v) { var t = importText(v); IMPORT_ALIAS.forEach(function (x) { t = t.replace(x[0], x[1]); }); return importWords(t).filter(function (w) { return READ_STOP.indexOf(w) < 0 && !/^\d/.test(w); }); };
    rows.forEach(function (r) {
      if (r.playsAs !== 'Read' || r.skip) return;
      var rw = core(r.base); if (rw.length < 2) return;
      var mate = rows.filter(function (x) { return x !== r && !x.skip && (x.playsAs === 'Graphic' || x.playsAs === 'Video'); }).filter(function (x) { var xw = core(x.base); return rw.every(function (w) { return xw.indexOf(w) >= 0; }) || xw.length >= 2 && xw.every(function (w) { return rw.indexOf(w) >= 0; }); })[0];
      if (mate) { mate.copy = mate.copy || r.copy; mate.pairedRead = r.name; r.pairedWith = mate.name; r.level = 'paired'; }
    });
    // 3. The AV sheets' rows, by the event each tab is for.
    var av = [];
    rows.forEach(function (r) {
      if (!r.tab) return;
      var ev = importOneEvent(M, r.name, '', crew); if (!ev.event) return;
      r.tab.event = ev.event.key;
      (r.tab.rows || []).forEach(function (x) { av.push({ event: ev.event, name: x.event, when: x.when, len: x.len, playsAs: x.playsAs, pa: x.pa }); });
    });
    var listRows = (scan.list && scan.list.rows) || [];
    rows.forEach(function (r) {
      if (r.skip || r.level === 'paired') { files.push(r); return; }
      var add = function (ev, extra) { if (!ev) return; var t = r.targets.filter(function (x) { return x.key === ev.key; })[0]; if (!t) { t = { key: ev.key, date: ev.date, name: ev.name, when: '', len: '', ticked: false, has: hasOn(r, ev), over: eventOverAt(ev) <= now, best: false }; r.targets.push(t); } if (extra && extra.when) t.when = t.when ? (t.when.indexOf(extra.when) >= 0 ? t.when : t.when + '; ' + extra.when) : extra.when; if (extra && extra.len && !t.len) t.len = extra.len; return t; };
      var media = r.kind === 'Media' || r.audio, pl = media ? crew : r.kind === 'Board' ? boardPool : pool, set = function (lvl, why) { r.level = lvl; r.why = why; };
      // a. Your import list names it.
      var lr = listRows.filter(function (x) { return !x.contact && x.file && (r.id && str(x.file).indexOf(r.id) >= 0 || norm(importBase(x.file)) === norm(r.base) || (r.tab && norm(x.file) === norm(r.tab.name))); })[0];
      if (lr) {
        lr.used = true;
        if (lr.kind && FILE_KINDS.indexOf(fileKind(lr.kind)) >= 0 && fileKind(lr.kind) !== 'Rundown' && !r.tab) r.kind = fileKind(lr.kind);  // 2.69.0: an AV tab stays run of show data
        if (lr.playsAs && PLAYS_AS.indexOf(lr.playsAs) >= 0 && !r.tab) { r.playsAs = lr.playsAs; if (r.kind !== 'Media') r.kind = 'Media'; }
        var nf = []; importGoesOn(M, lr.goesOn, r.kind === 'Media' ? crew : pool, { notFound: nf }).forEach(function (ev) { add(ev, { when: lr.slot }); });
        nf.forEach(function (p) { notFound.push(r.name + ': ' + p); });
        if (r.targets.length) { set(nf.length ? 'guess' : 'sure', 'your import list'); return; }
      }
      // b. A tab of an AV sheet: its date.
      if (r.tab) { if (r.tab.event) { add(M.eventByKey[r.tab.event]); set('sure', 'the tab’s date'); } else { var d0 = mediaImportDates(M, r.name)[0]; if (d0) addNotIn(d0, r.base); set('none', d0 ? 'no event on ' + fmtDate(d0) + ' in the app' : 'no date in the tab’s name'); } return; }
      // c. You picked it before (by its name or its folder's).
      var folder = r.path.length ? r.path[r.path.length - 1] : '';
      var mk = [importMemoKey(r.base), folder ? importMemoKey(folder) : ''].filter(function (k) { return k && memo[k]; })[0];
      if (mk) { var mev = pl.filter(function (e) { return contactNameKey(e.name) === contactNameKey(memo[mk]); }); if (mev.length) { mev.forEach(function (e) { add(e); }); set('sure', 'you picked it before'); return; } }
      // d. The AV sheets play it (an ad, a promo, a band video): those games, and when.
      if (media) {
        var hits = av.filter(function (x) { return importMediaMatch(x.name, r.base) > 0; });
        if (hits.length) { hits.forEach(function (x) { add(x.event, { when: x.when, len: x.len }); }); if (!r.len) r.len = hits.filter(function (x) { return x.len; }).map(function (x) { return x.len; })[0] || ''; set('sure', 'the AV sheet' + (hits.length > 1 ? 's' : '') + ' play it'); return; }
      }
      var text = r.base + ' ' + folder, dates = mediaImportDates(M, r.base), sch = mediaImportSchool(r.base + ' ' + folder, r.name);
      // e. A sponsor in Setup › Sponsors (1338): every game that fits, else the next game after the file was added.
      if (media && r.kind === 'Media') {
        var sp = (M.sponsors || []).filter(function (s) { return s.active && s.name && importMediaMatch(s.name, r.base) > 0; })[0];
        if (sp) {
          r.sponsor = { key: sp.key, name: sp.name };
          if (sp.every) { crew.forEach(function (e) { if (sponsorFits(M, sp, e, { old: true })) add(e); }); if (r.targets.length) { set('sure', sp.name + ' plays on every game that fits'); return; } }
          var after = crew.filter(function (e) { return e.typeRule && e.typeRule.opponent && r.created && e.date >= r.created && (!sp.school || e.home === sp.school); })[0];
          if (after) { add(after); set('guess', 'the next game after it was added (' + sp.name + ')'); return; }
        }
      }
      // f. A date in its name. A video or graphic that names a day (Veterans Day promo) runs before it, so it's a guess; anything else is that day's event.
      var dayWord = IMPORT_DAYS.some(function (d) { return d[0].test(importText(r.base)); }) && !/\d{1,2}[\/.-]\d{1,2}/.test(r.base);  // "Veterans Day Program Promo": a day it advertises
      if (dates.length && media && r.playsAs !== 'Read' && (dayWord || !crew.some(function (e) { return dates.indexOf(e.date) >= 0; }))) {  // bug-check: "Senior Night 10/30.png" is that night's, not every game before it
        var from = r.created || yr.from, lim = dates[0];
        crew.filter(function (e) { return e.typeRule && e.typeRule.opponent && e.date >= from && e.date < lim && (!sch.school || e.home === sch.school); }).forEach(function (e) { add(e); });
        if (r.targets.length) { set('guess', 'games before ' + fmtDate(lim) + ' (the day its name says)'); return; }
      }
      if (dates.length) {
        var one = importOneEvent(M, r.base, r.name, pl, dates, folder);
        if (one.event) { add(one.event); set(one.sure ? 'sure' : 'guess', one.why); one.also.forEach(function (e) { add(e); }); return; }
        if (one.also.length) { one.also.forEach(function (e) { add(e); }); set('guess', one.why); return; }
        dates.forEach(function (d) { if (!pl.some(function (e) { return e.date === d; })) addNotIn(d, r.base); });
        set('none', 'no event on ' + dates.map(fmtDate).join(' or ') + ' in the app'); return;
      }
      // g. A hype, intro or walk-on video of one school: every home game of that school (football unless it names a sport, R-87).
      if (media && sch.school && !sch.habit && /\b(hype|intro|walk ?ons?|run ?outs?|pride of the east|band video)\b/i.test(r.base + ' ' + folder)) {
        var tys = Object.keys(M.types || {}).filter(function (t) { return importText(r.base).indexOf(' ' + importText(t).trim() + ' ') >= 0; }), ty = tys[0] || 'Football';
        crew.forEach(function (e) { if (norm(e.type) === norm(ty) && e.home === sch.school) add(e, { when: 'Pregame' }); });
        if (r.targets.length) { set('sure', 'every ' + sch.school + ' ' + ty + ' home game'); return; }
      }
      // h. The opponent, or the event's name, in the file's name (or its folder's).
      var one2 = importOneEvent(M, r.base, r.name, pl, null, folder);
      if (one2.event) { add(one2.event); set(one2.sure ? 'sure' : 'guess', one2.why); one2.also.forEach(function (e) { add(e); }); return; }
      if (one2.also.length) { one2.also.forEach(function (e) { add(e); }); set('guess', one2.why); return; }
      set('none', 'nothing in its name says which event');
    });
    // 4. Sure rows start ticked (1803); a guess shows its best match first, unticked. A file already on an event says so and stays unticked.
    files = files.concat(rows.filter(function (r) { return files.indexOf(r) < 0; }));
    files.forEach(function (r) {
      r.targets.sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name); });
      r.targets.forEach(function (t) { t.ticked = r.level === 'sure' && !t.has; });
      if (r.level === 'guess' && r.targets.length) { var bt = r.targets.filter(function (t) { return t.best; })[0]; if (!bt) r.targets[0].best = true; }
    });
    listRows.forEach(function (x) { if (!x.contact && !x.used && x.file) notFound.push(x.file + ': not in the folder or files you picked'); });
    var contacts = listRows.filter(function (x) { return x.contact; }).map(function (x) { return x.contact; });
    return { files: files, notInApp: notInApp, contacts: contacts, notFound: notFound, offers: importSharerOffers(M, { files: files, contacts: contacts }, scan.items, { known: o.known, me: o.me }) };  // 2.65.0 (1814, 1848)
  }
  /** One event for a name (1803), from a pool of events and, when given, the dates it names. Returns { event, sure, why, also: [other candidates] }.
   * Narrowed by the school's words, the opponent and the event's name; the naming habit alone (PREGAME…) only makes it a guess. */
  function importOneEvent(M, text, name, pool, dates, folder) {
    var ds = dates || mediaImportDates(M, text), wide = text + (folder ? ' ' + folder : ''), sch = mediaImportSchool(wide, name || text);
    var cand = ds.length ? pool.filter(function (e) { return ds.indexOf(e.date) >= 0; }) : pool;
    var res = function (ev, sure, why, also) { return { event: ev || null, sure: !!sure, why: why, also: also || [] }; };
    if (!cand.length) return res(null, false, '', []);
    var scored = cand.map(function (e) { return { e: e, opp: importOppScore(text, e.away), nm: Math.max(importNameScore(text, e.name), folder ? importNameScore(folder, e.name) : 0), sc: sch.school && e.home === sch.school ? 1 : 0 }; });
    if (ds.length) {
      if (cand.length === 1) return res(cand[0], true, 'the date in its name');
      var keep = scored.filter(function (x) { return x.opp || x.nm || x.sc; });
      var top = keep.length ? keep.sort(function (a, b) { return (b.opp * 3 + b.nm * 2 + b.sc) - (a.opp * 3 + a.nm * 2 + a.sc); }) : [];
      if (top.length && (top.length === 1 || (top[0].opp * 3 + top[0].nm * 2 + top[0].sc) > (top[1].opp * 3 + top[1].nm * 2 + top[1].sc))) return res(top[0].e, !(sch.habit && !top[0].opp && !top[0].nm), 'the date and ' + (top[0].opp ? 'the opponent' : top[0].nm ? 'the event’s name' : 'the school') + ' in its name');
      return res(null, false, 'two events that day: pick one', cand);
    }
    var byOpp = scored.filter(function (x) { return x.opp; }), byName = scored.filter(function (x) { return x.nm; });
    if (byOpp.length) {
      var best = Math.max.apply(null, byOpp.map(function (x) { return x.opp; })), tops = byOpp.filter(function (x) { return x.opp === best; });
      if (tops.length === 1) return res(tops[0].e, true, 'the opponent in its name');
      var mine = sch.school ? tops.filter(function (x) { return x.e.home === sch.school; }) : [];
      if (mine.length === 1) return res(mine[0].e, !sch.habit, 'the opponent' + (sch.habit ? ' (and High’s PREGAME naming habit)' : ' and the school') + ' in its name', tops.filter(function (x) { return x !== mine[0]; }).map(function (x) { return x.e; }));
      return res(null, false, tops.length + ' games against that opponent: pick one', tops.map(function (x) { return x.e; }));
    }
    if (byName.length) {
      var bn = Math.max.apply(null, byName.map(function (x) { return x.nm; })), tn = byName.filter(function (x) { return x.nm === bn; });
      if (tn.length === 1) return res(tn[0].e, true, 'the event’s name');
      var stem = function (e) { return importText(e.name).replace(/ (day )?\d+ $/, ' ').trim(); };
      if (tn.every(function (x) { return stem(x.e) === stem(tn[0].e); })) return res(tn[0].e, true, 'the event’s name (every day of it)', tn.slice(1).map(function (x) { return x.e; }));  // a two-day track meet: both days
      return res(null, false, 'names like ' + tn.length + ' events: pick one', tn.map(function (x) { return x.e; }));
    }
    return res(null, false, '', []);
  }
  /** How a file goes on one event (1802): 'copy' (the game is over: a copy in its folder is the record), 'shortcut' (a link, and a shortcut in the
   * game's folder so it shows there), 'link' (a web page, or a shared file on a game that's over when Keep copies of shared files is off). */
  function mediaImportMode(t, o) {
    o = o || {}; if (!o.drive || o.tab) return 'link';  // 2.69.0 bug-check: an AV tab is run of show data: no shortcut, copy or move of the sheet
    if (t.over) return o.shared && !o.keepCopies ? 'shortcut' : 'copy';
    return 'shortcut';
  }
  /** The Event Files rows for what you ticked. picks: { 'fileId|tabGid|eventKey': true }; placed: same keys → { copyId, copyUrl, shortcutId }; o: { key(),
   * now, play (audio file ids you play), sponsorRow(sp) }. Returns { rows: [row], memo: setting value or '' }. Run twice, it adds nothing new (1807). */
  function mediaImportRows(M, plan, picks, placed, o) {
    o = o || {}; picks = picks || {}; placed = placed || {};
    var now = str(o.now || M.now).slice(0, 16), day = now.slice(0, 10), out = [], memo = importNamesMemo(M.settings), memoChanged = false, ads = {}, vers = {};
    (plan.files || []).forEach(function (f) {
      if (f.skip || f.level === 'paired') return;
      f.targets.forEach(function (t) {
        var pk = mediaImportPickKey(f, t.key); if (!picks[pk] || t.has) return;
        var ev = M.eventByKey[t.key]; if (!ev) return;
        var pl = placed[pk] || {}, copy = /^[A-Za-z0-9_-]{10,}$/.test(str(pl.copyId));
        var play = f.audio && o.play && o.play[f.id], kind = f.audio ? (play ? 'Media' : 'Other') : f.kind;
        var name = f.base, spKey = kind === 'Media' && f.sponsor && M.sponsorByKey[f.sponsor.key] && !ads[f.id] && !(M.db['Event Files'] || []).some(function (r) { return str(r['Sponsor Key']) === f.sponsor.key && !str(r['Event Key']) && str(r['Drive ID']) === f.id; }) ? o.key() : '';  // the ad's row on its sponsor comes first, so its key is the Ad Key
        if (f.tab) {  // 2.69.0 (R-97, your Change on 1836 and 1843): the AV tab's rows become the game's rundown (a new version); the sheet itself isn't attached
          var rd = { rows: (f.tab.rundown && f.tab.rundown.rows) || [], info: ('From the AV sheet, tab ' + str(f.tab.name)).slice(0, 200), problems: ((f.tab.rundown && f.tab.rundown.problems) || []).slice(0, 5) };
          if (!rd.rows.length) return;
          vers[ev.key] = (vers[ev.key] || rundownNextVersion(M, ev)); var rrow = eventFileRow({ key: o.key(), year: str(ev.row['School Year']) || M.year, event: ev.key, kind: 'Rundown', name: ('Run of show from the AV sheet (' + str(f.tab.name) + ')').slice(0, 120), link: f.url, driveId: '', now: now });
          rrow.Version = vers[ev.key]++; rrow.Data = rundownData(rd); rrow.Notes = IMPORT_NOTE + day + ' · ' + AV_CONVERT_NOTE; out.push(rrow); return;
        }
        var mv = pl.mode === 'move' && /^[A-Za-z0-9_-]{10,}$/.test(str(pl.from));  // 2.69.0 (R-101, your Change on 1835): moved into the PiRaiders folders
        var row = eventFileRow({ key: o.key(), year: str(ev.row['School Year']) || M.year, event: ev.key, kind: kind, name: name, link: copy ? '' : f.url, driveId: copy ? str(pl.copyId) : f.id, now: now, mime: f.mime || (/\.(mp4|mov|m4v|avi|wmv|mkv|webm)$/i.test(str(f.name)) ? 'video/' : ''), button: kind === 'Board' && f.button ? f.button : undefined });  // 2.68.0 (1897): a slideshow's pictures share one button
        row.Notes = IMPORT_NOTE + day + (pl.shortcutId ? ' · ' + IMPORT_SHORTCUT + str(pl.shortcutId) : '') + (copy ? ' · ' + IMPORT_ORIGINAL + (f.url || f.id) : '') + (mv ? ' · ' + IMPORT_MOVED + str(pl.from) : '');
        if (kind === 'Media') {
          row['Plays As'] = PLAYS_AS.indexOf(f.audio ? 'Audio' : f.playsAs) >= 0 ? (f.audio ? 'Audio' : f.playsAs) : '';
          row.Length = t.len || f.len || ''; row.When = t.when || ''; row['Ad Copy'] = f.copy || ''; row['On TriCaster'] = false; row['TriCaster Auto'] = '';
          if (f.sponsor && M.sponsorByKey[f.sponsor.key]) {
            var sp = M.sponsorByKey[f.sponsor.key], lib = (M.db['Event Files'] || []).filter(function (r) { return str(r['Sponsor Key']) === sp.key && !str(r['Event Key']) && str(r['Drive ID']) === f.id; })[0];
            var ak = lib ? str(lib['Ad Key']) || str(lib['File Key']) : ads[f.id];
            if (!ak) { var lk = spKey || o.key(); var lr = adRow(M, sp, { key: lk, year: M.year, name: f.base, link: f.url, driveId: f.id, playsAs: row['Plays As'], copy: f.copy, len: row.Length, now: now }); lr.Notes = IMPORT_NOTE + day; out.push(lr); ak = ads[f.id] = lk; }
            row.Sponsor = sp.name; row['Sponsor Key'] = sp.key; row['Ad Key'] = ak; row.Approved = '';
          }
        }
        out.push(row);
        if ((f.level === 'none' || f.level === 'guess') && !f.tab) { var mk = importMemoKey(f.base); if (mk && memo[mk] !== ev.name) { memo[mk] = ev.name; memoChanged = true; } }  // 1803: your pick is remembered for next year
      });
    });
    return { rows: out, memo: memoChanged ? JSON.stringify(memo) : '' };
  }
  function mediaImportPickKey(f, evKey) { return str(f.id) + '|' + (f.tab ? str(f.tab.gid) : '') + '|' + str(evKey); }
  /** Each morning (1802): an imported shortcut whose game is over becomes a copy, unless the file is on other events too and Keep copies of shared files
   * is off. Returns [{ file, driveId, shortcutId, event: { key, date, name, year } }]. */
  function mediaImportSwaps(M, now, keepCopies) {
    var rows = M.db['Event Files'] || [], out = [], count = {};
    rows.forEach(function (r) { var id = str(r['Drive ID']); if (id && str(r['Event Key'])) count[id] = (count[id] || 0) + 1; });
    rows.forEach(function (r) {
      var m = new RegExp(IMPORT_SHORTCUT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([A-Za-z0-9_-]+)').exec(str(r.Notes)); if (!m || !isImported(r)) return;
      var ev = M.eventByKey[str(r['Event Key'])], id = str(r['Drive ID']); if (!ev || !id || eventOverAt(ev) > str(now).slice(0, 16)) return;
      if (count[id] > 1 && !keepCopies) return;
      out.push({ file: str(r['File Key']), driveId: id, shortcutId: m[1], link: str(r.Link), event: { key: ev.key, date: ev.date, name: ev.name, year: str(ev.row['School Year']) || M.year } });
    });
    return out;
  }
  /** The row after its morning copy: the copy's Drive ID, no link (Open goes to the copy), the shortcut's note swapped for the original's. */
  function mediaImportSwapPatch(row, copyId, now) {
    var orig = str(row.Link) || str(row['Drive ID']);
    var notes = str(row.Notes).replace(new RegExp(' · ' + IMPORT_SHORTCUT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[A-Za-z0-9_-]+'), '') + ' · ' + IMPORT_ORIGINAL + orig + ' (copied ' + str(now).slice(0, 10) + ')';
    return { 'Drive ID': str(copyId), Link: '', Notes: notes };
  }
  // ---- R-87 part 2 (2.65.0): usual ad slots, the media checks, the script check, the email to the script contact (decisions 1808–1814, 1840–1849). ----
  /** Usual ad slots (1808, 1809; Settings › Crews › Run of show since 2.73.0): where a football game's ad goes when nothing else places it. Settings › Usual Ad Slots
   * holds only what you changed, as JSON { id: "slot; slot" }. */
  var USUAL_SLOTS_KEY = 'Usual Ad Slots';
  var USUAL_SLOT_KINDS = [
    { id: 'sponsor', label: 'Sponsor ads', slots: 'End of 1st quarter; Halftime, after the home band', tip: 'A Media file with a Sponsor: it plays twice' },
    { id: 'promo1', label: 'Promos with a read: the first', slots: 'End of 2nd quarter', tip: 'A graphic or video with ad copy and no sponsor (Craft and Vendor Fair, Veterans Day)' },
    { id: 'promo2', label: 'Promos with a read: the second', slots: 'End of 3rd quarter', tip: 'The next promo on the same game' },
    { id: 'timeAllows', label: 'Ads marked If time allows', slots: 'Pregame 13:30', tip: 'A file whose When says If time allows: it goes in the pregame music block' },
    { id: 'band', label: 'Home band video', slots: 'Halftime, after the visiting band', tip: 'A video whose name says band or walk-on' },
    { id: 'cheerHigh', label: 'Cheer video at High', slots: 'Pregame 38:00', tip: 'A video whose name says cheer, on a High home game' },
    { id: 'cheerEast', label: 'Cheer video at East', slots: 'Pregame 10:00', tip: 'A video whose name says cheer, on an East home game' },
    { id: 'team', label: 'Team video', slots: 'Pregame 5:30', tip: 'A video whose name says team, hype or intro' }
  ];
  /** The usual slots: [{ id, label, tip, text, slots: [When], changed }]. */
  function usualSlots(S) {
    var mine = {}; try { mine = JSON.parse(str((S || {})[USUAL_SLOTS_KEY]) || '{}') || {}; } catch (e) { mine = {}; }
    if (typeof mine !== 'object' || Array.isArray(mine)) mine = {};
    return USUAL_SLOT_KINDS.map(function (k) {
      var has = Object.prototype.hasOwnProperty.call(mine, k.id) && typeof mine[k.id] === 'string', text = has ? cleanText(mine[k.id]).slice(0, 200) : k.slots;
      return { id: k.id, label: k.label, tip: k.tip, text: text, def: k.slots, changed: has && text !== k.slots, slots: text.split(/\s*;\s*/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4) };
    });
  }
  /** The Settings value after you change one line (blank = none; the usual text = not stored). */
  function usualSlotsValue(S, id, text) {
    var mine = {}; try { mine = JSON.parse(str((S || {})[USUAL_SLOTS_KEY]) || '{}') || {}; } catch (e) { mine = {}; }
    if (typeof mine !== 'object' || Array.isArray(mine)) mine = {};
    var k = USUAL_SLOT_KINDS.filter(function (x) { return x.id === id; })[0]; if (!k) return JSON.stringify(mine);
    var t = cleanText(text).replace(/\s*;\s*/g, '; ').replace(/;\s*$/, '').slice(0, 200);
    if (t === k.slots) delete mine[id]; else mine[id] = t;
    return Object.keys(mine).length ? JSON.stringify(mine) : '';
  }
  var VAGUE_WHEN = ['', 'pregame', 'if time allows'];
  function whenVague(w) { return VAGUE_WHEN.indexOf(norm(w).replace(/[^a-z0-9: ]/g, ' ').replace(/\s+/g, ' ').trim()) >= 0; }  // bug-check: "Pregame 13:30" is a When of yours
  /** 2.69.0 (R-99, your Change on 1840): Video names (Crews › Setup › Run of show › Video names; Sponsors before 2.73.0) teach the app a file name: "WHS Football Video" is the
   * team video. Settings › Video Names holds [{ words, kind }] as JSON; kind band | cheer | team | none (not one of the fixed videos). */
  var VIDEO_NAMES_KEY = 'Video Names';
  var VIDEO_NAME_KINDS = [['band', 'Home band video'], ['cheer', 'Cheer video'], ['team', 'Team video'], ['none', 'Not one of these']];
  var VIDEO_ALIAS_MAX = 60;
  function videoNames(S) {
    var v = []; try { v = JSON.parse(str((S || {})[VIDEO_NAMES_KEY]) || '[]'); } catch (e) { v = []; }
    if (!Array.isArray(v)) return [];
    var kinds = VIDEO_NAME_KINDS.map(function (k) { return k[0]; }), seen = {}, rows = {};
    return v.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      var w = cleanText(x.words).slice(0, 60), row = cleanText(x.row).slice(0, 120);  // 2.108.0 (R-124, 2665): an alias can point a file at a run of show row
      return row ? { words: w, row: row } : { words: w, kind: kinds.indexOf(str(x.kind)) >= 0 ? str(x.kind) : 'team' };
    }).filter(function (x) {
      var k = importText(x.words).trim(); if (!k) return false;
      if (x.row) { var r = aliasRowKey(x.row); if (!r || rows[r]) return false; rows[r] = 1; return true; }  // 2670: one file per row name; the same words may play on two rows (bug-check)
      if (seen[k]) return false; seen[k] = 1; return true;
    }).slice(0, VIDEO_ALIAS_MAX);
  }
  /** 2.108.0 (R-124): how a run of show row name is compared ("WEHS Runout Video" = "wehs runout video"). */
  function aliasRowKey(name) { return importText(name).trim(); }
  /** The Settings value for a list of video names and aliases ('' when empty). */
  function videoNamesValue(list) { var S = {}; S[VIDEO_NAMES_KEY] = JSON.stringify(list || []); var v = videoNames(S); return v.length ? JSON.stringify(v) : ''; }
  /** Which fixed video a file is (1840, R-99): { kind: band | cheerHigh | cheerEast | team | '', guess, term }. Your Video names first (the longest
   * name that fits wins; "Not one of these" makes it none); otherwise a guess from the words band, walk-on, cheer, team, hype or intro in its name. */
  function fixedVideo(S, ev, f) {
    var none = { kind: '', guess: false, term: '' }; if (!f || f.playsAs !== 'Video') return none;
    var t = importText(f.name), cheer = function () { return ev && ev.home === 'High' ? 'cheerHigh' : ev && ev.home === 'East' ? 'cheerEast' : ''; };
    var hit = null; videoNames(S).forEach(function (x) { if (x.row) return; var w = importText(x.words).trim().split(' '); if (w.every(function (y) { return t.indexOf(' ' + y + ' ') >= 0; }) && (!hit || w.length > hit.n)) hit = { n: w.length, x: x }; });
    if (hit) { var k = hit.x.kind === 'cheer' ? cheer() : hit.x.kind === 'none' ? '' : hit.x.kind; return { kind: k, guess: false, term: hit.x.words }; }
    if (/ (band|walk ?ons?|walkons?) /.test(t)) return { kind: 'band', guess: true, term: '' };
    if (/ (cheer|cheerleaders?|cheerleading) /.test(t)) return { kind: cheer(), guess: true, term: '' };
    if (/ (team|hype|intro) /.test(t)) return { kind: 'team', guess: true, term: '' };
    return none;
  }
  /** Which usual slot a media file takes (1840): band | cheerHigh | cheerEast | team (fixed videos), sponsor, timeAllows, promo, or ''. S: the settings (Video names). */
  function usualSlotKind(ev, f, S) {
    if (!f || (f.playsAs !== 'Video' && f.playsAs !== 'Graphic')) return '';
    var fv = fixedVideo(S, ev, f); if (fv.kind) return fv.kind;
    if (f.sponsor || str(f.row && f.row['Sponsor Key'])) return 'sponsor';
    if (norm(f.when).replace(/[^a-z ]/g, '').trim() === 'if time allows') return 'timeAllows';
    if (str(f.copy).trim()) return 'promo';
    return '';
  }
  /** The usual slots a football game's files take (1841): { fileKey: { kind, slots: [When], when: text } } for files with no rundown row and
   * no When of their own ("Pregame" alone or "If time allows" count as none). rowsOf: { fileKey: true } for files the rundown plays. */
  function usualSlotPlan(M, ev, rowsOf) {
    var out = {}; if (!ev || !/football/i.test(str(ev.type))) return out;
    var U = {}; usualSlots(M.settings).forEach(function (u) { U[u.id] = u.slots; });
    var promos = 0;
    mediaFiles(M, ev).filter(function (f) { return !(rowsOf || {})[f.key] && whenVague(f.when); })
      .sort(function (a, b) { return str(a.row['Added At']).localeCompare(str(b.row['Added At'])) || a.name.localeCompare(b.name); })
      .forEach(function (f) {
        var k = usualSlotKind(ev, f, M.settings); if (!k) return;
        var fv = fixedVideo(M.settings, ev, f), guess = fv.guess && fv.kind === k;  // 2.69.0 (R-99): a fixed video found only by its name's words is a guess
        if (k === 'promo') { promos++; if (promos > 2) return; k = 'promo' + promos; }
        if (norm(f.when) === 'pregame' && ['band', 'cheerHigh', 'cheerEast', 'team'].indexOf(k) < 0) return;  // a sponsor ad you put in the pregame stays yours
        var slots = U[k] || []; if (!slots.length) return;
        out[f.key] = { kind: k, slots: slots, guess: guess, when: slots.join('; ') + (guess ? ' (template slot, guessed from the file name)' : ' (template slot)') };
      });
    return out;
  }
  /** 2.69.0 (R-100, your marks on 1842–1849): the media checks on one game, against the app's own run of show (no AV sheet, no script check).
   * [{ id, n, level: warn|info, text, name, when, todo, fileKey }]. A game that is over, cancelled, old or independent has none (1846, kept).
   *   1 (Warn) the run of show plays it, but the game has no file for it (the run of show's own check, rosNoFile);
   *   2 (Warn) a PA read with no words in Ad copy;
   *   3 (Info) a file the run of show doesn't play, with no When and no usual slot: it prints under Media to load with no place in the night;
   *   4 (Info) a band, cheer or team video placed by a guess from its name (R-99): add the name to Video aliases, or give it a When.
   * todo = the Sponsor ads To-do's words (1811). */
  function mediaChecks(M, ev, o) {
    o = o || {}; var out = [], now = str(o.now || M.now).slice(0, 16);
    if (!ev || ev.cancelled || ev.old || ev.independent || !isDate(ev.date) || eventOverAt(ev) <= now) return out;
    var files = mediaFiles(M, ev).filter(function (f) { return f.playsAs !== 'Audio'; });
    if (!files.length && !gameRundown(M, ev)) return out;
    var R = gameRundown(M, ev), rd = R ? R.rd : { rows: [] }, po = rosPlayOrder(M, ev, rd), byKey = {}; po.list.forEach(function (f) { byKey[f.key] = f; });
    var seen = {}, add = function (n, level, text, x) { var id = 'm' + n + '-' + rosCheckId(text).slice(1); if (seen[id]) return; seen[id] = 1; out.push(Object.assign({ id: id, n: n, level: level, text: text, name: '', when: '', todo: '', fileKey: '', seg: '' }, x || {})); };
    var KIND_WORDS = { band: 'the home band video', cheerHigh: 'the cheer video', cheerEast: 'the cheer video', team: 'the team video' };
    // 1. The run of show plays it, but the game has no file.
    var miss = [], byName = {};  // bug-check: one check per missing name, however many rows play it
    rosNoFile(rd, po).forEach(function (x) { var k = mediaWords(x.name) || norm(x.name); if (byName[k]) { byName[k].n++; return; } byName[k] = { x: x, n: 1 }; miss.push(byName[k]); });
    miss.forEach(function (m) { var x = m.x, r = rd.rows[x.row] || {}, w = [rosSection(r.section), str(r.clock)].filter(Boolean).join(' ');
      add(1, 'warn', x.name + (w ? ' (' + w + (m.n > 1 ? ' and ' + (m.n - 1) + ' more' : '') + ')' : '') + ': the run of show plays it, but the game has no file for it.', { name: x.name, when: w, todo: x.name + ': no file', seg: str(r.seg), row: x.row }); });  // 2.109.0 (R-124 part 2): the row, for Plays this file…
    // 2. A PA read with no words.
    files.forEach(function (f) { if (f.playsAs === 'Read' && !str(f.copy).trim() && !str(f.row['Sponsor Key'])) add(2, 'warn', f.name + ': it’s a PA read, but its words aren’t in Ad copy yet.', { name: f.name, when: f.when, todo: f.name + ': no read', fileKey: f.key }); });
    // 3. Not on the run of show, and nowhere in the night (only once there's a rundown: before that, Preview places files by When and usual slots).
    if (R) files.forEach(function (f) {
      var p = byKey[f.key]; if (!p || f.board || f.playsAs === 'Read' || (p.rows && p.rows.length) || p.usual || !whenVague(f.when)) return;
      // 2.83.1 (Fix now #5, GD-1): "Pregame" is a When you set, so it says no time in the night, never "no When".
      add(3, 'info', f.name + ': on the game, but the run of show doesn’t play it and ' + (str(f.when).trim() ? '“' + str(f.when).trim() + '” gives it no time in the night' : 'it has no time in the night (its When is blank)') + '. It prints under Media to load, with no cue.', { name: f.name, fileKey: f.key });
    });
    // 4. A fixed video placed by a guess from its name (R-99, your Change on 1840).
    po.list.forEach(function (f) {
      if (!f.usual || !f.usual.guess || f.board || (f.rows && f.rows.length)) return;
      add(4, 'info', f.name + ': guessed from the file name as ' + (KIND_WORDS[f.usual.kind] || 'a fixed video') + ', so it plays ' + f.usual.slots.join(' and ') + '. If that’s right, add its name to Video aliases (Settings › Crews › Run of show); if not, give it a When.', { name: f.name, when: f.usual.slots.join('; '), fileKey: f.key });
    });
    // R-108 part 1 (3019): the Likely row or file on checks 1 and 3, and on 4 when it is a row (the guess already says the kind)
    out.forEach(function (c) {
      var L = c.n === 1 && c.seg ? aliasLikely(M, ev, { row: c.seg }) : (c.n === 3 || c.n === 4) && c.fileKey ? aliasLikely(M, ev, { fileKey: c.fileKey }) : null;
      if (L && (c.n !== 4 || L.pick.indexOf('row:') === 0)) c.likely = L;
    });
    // 5-second test: the same pair from both sides is one suggestion: the Warn (check 1) keeps it, the Info on its file doesn't repeat it
    out.forEach(function (c) {
      if (c.n === 1 || !c.likely || c.likely.pick.indexOf('row:') !== 0) return;
      if (out.some(function (d) { return d.n === 1 && d.likely && d.likely.pick === 'file:' + c.fileKey && aliasRowKey(d.seg) === aliasRowKey(c.likely.pick.slice(4)); })) delete c.likely;
    });
    return out;
  }
  /** Who shared a script, as a script contact when that school's football has none (1814; the AV sheet's offer retired with it, 1848). Offers start unticked.
   * items: the scan's items with owner { name, email }. Returns [contact row like importListRows' contacts, + offer: true]. */
  function importSharerOffers(M, plan, items, o) {
    o = o || {}; var S = M.settings || {}, known = o.known || {}, me = norm(o.me), out = [], seen = {};
    var byId = {}; (items || []).forEach(function (it) { if (it && it.id && it.owner && it.owner.email) byId[str(it.id)] = it.owner; });
    var listed = (plan.contacts || []).map(function (c) { return norm(c.contact ? c.contact.School : c.School) + '|' + norm(c.contact ? c.contact['Event Type'] : c['Event Type']); });
    (plan.files || []).forEach(function (f) {
      if (f.skip || f.kind !== 'Script' || f.tab) return;  // 2.69.0 (R-97, 1848 Skip): scripts only; the AV sheets are retired
      var who = byId[str(f.id)]; if (!who) return;
      var email = str(who.email).toLowerCase().trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || norm(email) === me) return;
      f.targets.filter(function (t) { return t.ticked || f.level === 'sure'; }).forEach(function (t) {
        var ev = M.eventByKey[t.key]; if (!ev || !ev.home || ev.independent) return;
        if (eventContacts(M, ev, 'files').some(function (c) { return c.files; })) return;
        var sig = norm(ev.home) + '|' + norm(ev.type); if (listed.indexOf(sig) >= 0 || seen[sig + '|' + email]) return;
        var cr = { Name: cleanText(who.name) || email.split('@')[0], Title: 'Scripts', School: ev.home, Email: email, 'Event Type': ev.type, Dates: false, Files: true, Source: 'Shared a file' };
        if (contactIsStudent(cr, S, known, [cr.Name, email])) return;
        seen[sig + '|' + email] = 1; out.push({ contact: cr, offer: true, file: f.name });
      });
    });
    return out;
  }

  /* ------------------------------------------------------------------ 2.67.0 (R-88, decisions 1863–1883): board work
   * Graphics and videos you load on a scoreboard (the stadium's Daktronics board) for someone else to push. Any event can have board
   * work (a soccer senior night: the game, its filmer, and its slideshow buttons, 1877); an event of a Board only type has nothing else
   * (the drumline button) and lives in M.boardEvents, off every crew screen. The buttons are Event Files rows of Kind Board (Button, On Board);
   * season buttons (Board Buttons) are loaded once and play at every event that fits (1878). One rule each, here; views only draw. */
  // Q-093 (his Dec 4 words): the type and Staffing Mode are "Unstaffed" (was "Board only"); the old value still reads (a backup, an older copy).
  var BOARD_MODE = 'Unstaffed', OLD_BOARD_MODE = 'Board only', BOARD_DAYS_KEY = 'To-do Board Days', BOARD_DAYS = 3;
  /** Q-093: a Staffing Mode (or a type's name) that means unstaffed: Unstaffed, or the old Board only. */
  function unstaffedMode(v) { var s = str(v); return s === BOARD_MODE || s === OLD_BOARD_MODE; }
  /** Q-093: the Sheet layout update's rename, Board only → Unstaffed: Staffing Mode on every type; the type named Board only (unless he
   * already has a type named Unstaffed: his stays, the old row keeps its name); and, when the type named Unstaffed is unstaffed, every row
   * that names the old type (Events, Crew Templates unless his type has that role already, Task Templates, Schedule Links, Contacts, and the type lists on Sponsors, Board Buttons and Event
   * Files). Keys unchanged, nothing deleted; a second run changes nothing. Returns the tables it touched. */
  function unstaffedRename(db) {
    var touched = {}, ts = db['Event Types'] || [];
    var mine = ts.filter(function (t) { return str(t['Event Type']) === BOARD_MODE; })[0];
    ts.forEach(function (t) {
      if (str(t['Staffing Mode']) === OLD_BOARD_MODE) { t['Staffing Mode'] = BOARD_MODE; touched['Event Types'] = 1; }
      if (!mine && str(t['Event Type']) === OLD_BOARD_MODE) { t['Event Type'] = BOARD_MODE; mine = t; touched['Event Types'] = 1; }
    });
    // Bug-check: rows follow only onto an unstaffed type named Unstaffed. His own Unstaffed type with a crew (Roles, Everyone…) never takes
    // the old type's events: the old type keeps its name and its rows, and still reads as unstaffed.
    if (!mine || !unstaffedMode(mine['Staffing Mode'])) return Object.keys(touched);
    var crewHas = {}; (db['Crew Templates'] || []).forEach(function (r) { if (str(r['Event Type']) === BOARD_MODE) crewHas[str(r['Role Key'])] = 1; });
    ['Events', 'Crew Templates', 'Task Templates', 'Schedule Links', 'Contacts'].forEach(function (t) {
      (db[t] || []).forEach(function (r) {
        if (str(r['Event Type']) !== OLD_BOARD_MODE || (t === 'Crew Templates' && crewHas[str(r['Role Key'])])) return;
        r['Event Type'] = BOARD_MODE; touched[t] = 1;
      });
    });
    ['Sponsors', 'Board Buttons', 'Event Files'].forEach(function (t) {
      (db[t] || []).forEach(function (r) {
        var v = str(r['Event Types']); if (v.indexOf(OLD_BOARD_MODE) < 0) return;
        var nv = v.split(/(\s*[;\n]+\s*)/).map(function (x) { return x === OLD_BOARD_MODE ? BOARD_MODE : x; }).join('');
        if (nv !== v) { r['Event Types'] = nv; touched[t] = 1; }
      });
    });
    return Object.keys(touched);
  }
  /* Q-073 part 3 (his Dec 3 names): a machine row is a playback system of one of four kinds. Daktronics Playback and NDI Playback Engine
   * play a game's media unless he says otherwise (Serves); Switcher and Replay only what he puts on them. Every one can be paired with a courier
   * (docs/engine/courier/machine-list.md); a Switcher or Replay not paired is loaded by hand. A Board row is a scoreboard: its key names its
   * courier list (To Boards/<key>), so it stays. The old "Playback machine" reads as Daktronics Playback (Core.upgradeDb converts it). */
  var MACHINE_KINDS = ['Daktronics Playback', 'NDI Playback Engine', 'Switcher', 'Replay'], COURIER_KINDS = ['Daktronics Playback', 'NDI Playback Engine'];
  var BOARD_KINDS = ['Board'].concat(MACHINE_KINDS), OLD_MACHINE_KIND = 'Playback machine';
  /** Q-073 part 3: a Boards Kind cell as the app reads it ('Board' for blank or unknown; the old Playback machine → Daktronics Playback). */
  function boardKindOf(v) { var k = str(v); return k === OLD_MACHINE_KIND ? 'Daktronics Playback' : BOARD_KINDS.indexOf(k) >= 0 ? k : 'Board'; }
  /** Q-073 part 3: a row (or its kind) is a playback system (a machine), not a scoreboard. */
  function boardIsMachine(b) { return MACHINE_KINDS.indexOf(boardKindOf(b && typeof b === 'object' ? b.kind : b)) >= 0; }
  /** A playback system with no scoreboard (a Switcher or Replay: the TriCaster, the 3Play): its courier reads a list of its own. */
  function boardOwnList(b) { return boardIsMachine(b) && !boardHasCourier(b); }
  /** An NDI Playback Engine: it has a list of its own with the school logos and colours (docs/engine/Q-083-logos.md), so they never need a scoreboard row. */
  function boardLogoList(b) { return !!b && boardKindOf(typeof b === 'object' ? b.kind : b) === 'NDI Playback Engine'; }
  /** A Daktronics Playback that serves no scoreboard in use: its courier reads a list of its own, as a scoreboard's (its games' media, its buttons,
   * the logos and colours). One that still serves a scoreboard keeps reading that scoreboard's. */
  function boardDakList(M, b) {
    return !!b && boardKindOf(b.kind) === 'Daktronics Playback' && !boardServes(M, b.key).some(function (k) { return M.boardByKey[k].active !== false; });
  }
  /** A row that stands for what people look at (its sets, picture size, logos, To load): a Kind Board row, or a Daktronics Playback with a list of its
   * own, so nobody has to add a display. At a venue that still has a Kind Board row in use, that row stays the one. */
  function boardIsDisplay(M, b) {
    if (!b || b.kind === 'Board') return !!b;
    var v = norm(b.venue);
    return boardDakList(M, b) && !(v && M.boards.some(function (x) { return x.kind === 'Board' && x.active && norm(x.venue) === v; }));
  }
  /** The display row picked on a game is what it plays on; a Daktronics picked there leaves the game with a Kind Board row in use at the game's venue. */
  function boardShowsGame(M, b, ev) {
    var v = norm(ev && ev.venue);
    return boardIsDisplay(M, b) && (b.kind === 'Board' || !v || !M.boards.some(function (x) { return x.kind === 'Board' && x.active && norm(x.venue) === v; }));
  }
  /** A row whose pictures are checked against a size: a Kind Board row or a Daktronics Playback; never an Engine, a Switcher or a Replay. */
  function boardTakesSize(b) { return !!b && ['Board', 'Daktronics Playback'].indexOf(b.kind) >= 0; }
  /** The Daktronics rows with a list of their own that an Engine's Serves still names: that key was its scoreboard's before the row became a
   * Daktronics Playback, and an Engine set up then goes on reading it. → [keys]. */
  function boardEngineOld(M, b) {
    return !b || !boardLogoList(b) ? [] : (b.serves || []).filter(function (k) { var x = M.boardByKey[k]; return !!x && x.active !== false && boardDakList(M, x); });
  }
  /** The lists a machine may read: its own (every playback system has one; a Daktronics unless it serves a scoreboard in use), beside those its row
   * Serves. → [keys]. */
  function boardLists(M, key) {
    var b = M && M.boardByKey ? M.boardByKey[str(key)] : null; if (!b || !boardIsMachine(b)) return [];
    return (boardOwnList(b) || boardLogoList(b) || boardDakList(M, b) ? [b.key] : []).concat(boardServes(M, b.key), boardEngineOld(M, b));
  }
  /** The lists one paired machine does read, for its health and Needs you. told: the lists its newest courier heartbeat names (null: none yet).
   * An Engine reads the ones picked in its Setup; until it says which, the scoreboards in use it serves, else its own. → [keys]. */
  function boardListsRead(M, key, told) {
    var all = boardLists(M, key), b = M.boardByKey[str(key)]; if (!boardLogoList(b)) return all;
    var said = all.filter(function (k) { return (told || []).indexOf(k) >= 0; }); if (said.length) return said;
    var use = boardScoreboardsInUse(M).map(function (x) { return x.key; }), shown = all.filter(function (k) { return use.indexOf(k) >= 0; });
    return shown.length ? shown : [b.key];
  }
  /** The rows whose list a Health check shows: the scoreboards in use, and the Engines and Daktronics in use with a list of their own. → [boards]. */
  function boardHealthRows(M) { return boardScoreboardsInUse(M).concat((M.boards || []).filter(function (b) { return b.active !== false && (boardLogoList(b) || boardDakList(M, b)); })); }
  /** Q-073 part 3: a playback system that plays by default and ticks the scoreboards it serves. */
  function boardHasCourier(b) { return COURIER_KINDS.indexOf(boardKindOf(b && typeof b === 'object' ? b.kind : b)) >= 0; }
  /** Q-073 part 3: an old Playback machine row's new kind: NDI Playback Engine when its paired machine runs the Engine (engineRows: those
   * rows' keys, from the server's pairings), else Daktronics Playback. */
  function boardKindConverted(row, engineRows) { return (engineRows || []).indexOf(str(row && row['Board Key'])) >= 0 ? 'NDI Playback Engine' : 'Daktronics Playback'; }
  function boardList(db) {
    return (db.Boards || []).filter(function (r) { return str(r['Board Key']); }).map(function (r) {
      var kind = boardKindOf(r.Kind);
      return { key: str(r['Board Key']), name: str(r.Name) || str(r['Board Key']), kind: kind, venue: str(r.Venue), school: str(r.School),
        active: boolOr(r.Active, true), notes: str(r.Notes), who: str(r['Who Pushes It']), video: str(r['How-to Video']), size: boardSize(r), serves: boardHasCourier(kind) ? listOf(r.Serves) : [], row: r };  // R-96: who pushes its buttons, its how-to video; R-94: its picture size
    }).sort(function (a, b) { return a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  function boardButtonList(db) {
    return (db['Board Buttons'] || []).filter(function (r) { return str(r['Button Key']); }).map(function (r) {
      var id = str(r['Drive ID']);
      return { key: str(r['Button Key']), board: str(r['Board Key']), label: str(r.Label) || str(r.Name) || 'Media', name: str(r.Name), plays: str(r['File It Plays']), url: fileLink(r), driveId: id, demo: /^demo-/.test(id),  // Q-055 (decision M): the file name the Daktronics button plays
        types: sponsorTypes(r['Event Types']), school: str(r.School), from: sponsorMd(r['Season From']), to: sponsorMd(r['Season To']), contact: str(r['Contact Key']),
        active: boolOr(r.Active, true), loadedFor: str(r['Loaded For']), notes: str(r.Notes), row: r };
    }).sort(function (a, b) { return a.board.localeCompare(b.board) || a.label.localeCompare(b.label) || a.key.localeCompare(b.key); });
  }
  /** A new Boards row. */
  function boardRow(o) { o = o || {}; return { 'Board Key': str(o.key), Name: cleanText(fileText(o.name)).slice(0, 60), Kind: boardKindOf(o.kind), Venue: str(o.venue), School: str(o.school), Active: true, Notes: '', 'Who Pushes It': '', 'How-to Video': '', 'Picture Size': '', Serves: '', 'Updated At': str(o.now) }; }
  /** Q-039 (decision D): the boards a playback system with a courier serves, as its Serves cell holds them (board keys, "; " between). A board no longer
   * on the list, or a playback system, is dropped; the order is the Boards order. */
  function boardServes(M, key) {
    var bd = M && M.boardByKey ? M.boardByKey[str(key)] : null, have = {}; if (!bd || !boardHasCourier(bd)) return [];
    bd.serves.forEach(function (k) { have[k] = 1; });
    return (M.boards || []).filter(function (b) { return b.kind === 'Board' && have[b.key]; }).map(function (b) { return b.key; });
  }
  /** Q-096 review: the scoreboard rows in use (Kind Board, In use ticked): what a Serves cell offers, the Serves column, Health check and
   * Today › Needs you count the same rows. */
  function boardScoreboardsInUse(M) { return (M && M.boards || []).filter(function (b) { return b.kind === 'Board' && b.active !== false; }); }
  /* Q-096 review: catalog version 2's plan reaches the page too (moved from 34-engine.js, unchanged), so Today › Needs you decides by the server's rule. */
  var ENGINE_SYSTEM_KIND = 'NDI Playback Engine', ENGINE_CATALOG_2 = 'piraiders-event-catalog/2', ENGINE_CATALOG_3 = 'piraiders-event-catalog/3';
  var ENGINE_LEAF_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  /** Section 2.2 and 5: which catalog version to publish, and its systems list. machines: the paired machines [{ id, board (its row's key) }];
   * caps: { <installationId>: [catalog versions its valid capabilities file lists] }. → { version: 1, 2 or 3, systems: [{ systemKey,
   * displayName, installationIds }] } (every NDI Playback Engine row, by key). Version 2 as soon as one machine paired on an NDI Playback
   * Engine row says it reads it: there is one catalog for all of them, so an old Engine (or a new PC not heard from yet) never takes the games
   * off the others. It refuses version 2 and keeps what it has until it is updated. None reads it: version 1. Version 3 (Q-108,
   * docs/engine/EVENT_CATALOG_3.md section 5) once every one of those that read version 2 reads it too: until then only the outputs wait. */
  function engineCatalogPlan(M, machines, caps) {
    caps = caps || {}; var once = {};  // bug-check: a key on two rows is one system (a key listed twice fails the whole catalog); the first row wins
    var rows = (M && M.boards || []).filter(function (b) { if (boardKindOf(b.kind) !== ENGINE_SYSTEM_KIND || once[b.key]) return false; once[b.key] = 1; return true; }).sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    var systems = rows.map(function (b) {
      var ids = []; (machines || []).forEach(function (m) { if (m && str(m.board) === b.key && ENGINE_LEAF_RE.test(str(m.id)) && ids.indexOf(str(m.id)) < 0) ids.push(str(m.id)); });
      return { systemKey: b.key, displayName: b.name, installationIds: ids.sort().slice(0, 8) };
    });
    var reads = function (id, v) { return (caps[id] || []).indexOf(v) >= 0; }, up = [];
    systems.forEach(function (s) { s.installationIds.forEach(function (id) { if (reads(id, ENGINE_CATALOG_2)) up.push(id); }); });
    return { version: !up.length ? 1 : up.every(function (id) { return reads(id, ENGINE_CATALOG_3); }) ? 3 : 2, systems: systems };
  }
  /** Q-108: the same plan on the page, from the machines apiMachines lists (paired; catalog2, catalog3: what that file says it reads). */
  function enginePagePlan(M, machines) {
    var caps = {}, L = (machines || []).filter(function (m) { return m && m.paired; });
    L.forEach(function (m) { caps[str(m.id)] = [].concat(m.catalog2 ? ENGINE_CATALOG_2 : [], m.catalog3 ? ENGINE_CATALOG_3 : []); });
    return engineCatalogPlan(M, L.map(function (m) { return { id: str(m.id), board: str(m.board) }; }), caps);
  }
  /* Q-096 review 3: moved from 34-engine.js unchanged, so the page reads the version 1 catalog's boards by the server's rule. */
  /** Q-069: the boards the Engine is sent. machines: [{ id, board (its Playback machine row's key, or ''), engine (it runs the Engine) }].
   * → the union of the Serves of the Engine machines' rows, in the Boards order; null (every board, as before) when no Engine is known yet
   * or a paired Engine is on no row (his pairing never goes dark); [] when their rows serve nothing (nothing, never everything). */
  function engineServedBoards(M, machines) {
    var eng = (machines || []).filter(function (m) { return m && m.engine; }); if (!M || !eng.length) return null;
    var onRow = function (m) { var b = M.boardByKey ? M.boardByKey[str(m.board)] : null; return !!b && boardHasCourier(b); };  // Q-073 part 3: a Switcher or Replay row has no Serves
    if (!eng.every(onRow)) return null;
    // Q-078: and each Engine machine's own row, so a game whose playback system is that machine stays in the catalog
    var have = {}; eng.forEach(function (m) { have[str(m.board)] = 1; boardServes(M, m.board).forEach(function (k) { have[k] = 1; }); });
    return (M.boards || []).filter(function (b) { return have[b.key]; }).map(function (b) { return b.key; });
  }
  /** Q-039: a Serves cell with one board ticked on or off. */
  function boardServesValue(M, key, board, on) {
    var cur = boardServes(M, key).filter(function (k) { return k !== str(board); }); if (on) cur.push(str(board));
    return (M.boards || []).filter(function (b) { return cur.indexOf(b.key) >= 0; }).map(function (b) { return b.key; }).join('; ');
  }
  /** Q-054 (Courier decision K): a game whose board has no Engine (a gym) takes only a still or a video: the courier copies one file per
   * Daktronics button (board-list P2, P3), so no slideshow and no web link. Only while the event feed is on (the courier's lists are
   * published with it); the board is the game's own scoreboard (Board work on its page), a gym by mediaVenue's arena words on its name or
   * venue. The stadium's board has the Engine and keeps every choice. */
  function boardStillsOnly(M, ev) {
    if (!M || !ev || !feedOn(M.settings)) return false;
    var bd = ev.boardKey && M.boardByKey ? M.boardByKey[ev.boardKey] : null;
    return !!bd && bd.kind === 'Board' && bd.active !== false && mediaVenue({ venue: bd.venue, name: bd.name }) === MEDIA_VENUES[1];
  }
  /** Q-070 (his words, Dec 3 and 4): a slideshow is a slide deck, a deck already turned into pictures (a picture with the deck's lineage), or
   * several pictures on one piece of media. A Daktronics button (Display Studio) doesn't play slideshows, so one never goes to a Daktronics machine (the courier's list,
   * Download for the board, the pusher's email); the Engine plays it as it always has. b: a boardWork button ({ files, file }). */
  function boardSlideshow(b) {
    if (!b || !b.files || !b.files.length) return false;
    if (b.files.length > 1) return true;
    var f = b.files[0]; return slideDeckLike(f) || !!boardDataObj(f.row && f.row.Data)['piraiders.lineage'];  // slideLineageData's key (ENGINE_LINEAGE_KEY is server only)
  }
  /** Q-070: the one quiet line on a slideshow's card, where it plays: at a board with the Engine (the feed on, not a gym) the Engine; else
   * nowhere (it stays on the game, not sent: no warning). */
  function boardSlideshowWords(M, ev) {
    var at = eventPlace(M, ev), gym = !!at.row && mediaVenue({ venue: at.venue, name: at.name }) === MEDIA_VENUES[1];  // Q-086 bug-check: the place eventSystems uses
    return feedOn(M.settings) && !gym ? 'Plays on the Engine, not on the Daktronics computer' : 'On this game, not playing: Daktronics doesn’t play slideshows';
  }
  /* ---- Q-073 part 4 (his Dec 3 approval of the Playback Systems screen and the deck): each piece of media on a game says which of the
   * venue's playback systems play it (one, several or none). A game's systems come by venue: no system to pick per game. With nothing
   * dragged, a piece of media plays on every system at the venue with a courier that can play its kind (Daktronics Playback: no
   * slideshows; NDI Playback Engine: a video only where no Daktronics plays it); Switcher and Replay only by dragging onto them. What he drags is
   * kept in the row's Data under MEDIA_PLAYS_KEY (a list of system keys), beside the Engine's lineage; one system is in it at most once. */
  var MEDIA_PLAYS_KEY = 'piraiders.plays';
  /** The venues a playback system belongs to (normalized): its own Venue, else the venues of the scoreboards it serves. */
  function systemVenues(M, b) {
    if (!b) return [];
    if (norm(b.venue)) return [norm(b.venue)];
    return (b.serves || []).map(function (k) { var s = M && M.boardByKey ? M.boardByKey[k] : null; return s ? norm(s.venue) : ''; }).filter(Boolean);
  }
  /** Q-073 part 4: the playback systems a game has: every active one at its place (the venue of the scoreboard it plays on, eventPlaysOn,
   * else its own Venue), by key. → [board row objects]. */
  /** Q-086: where a game is, for its playback systems: the scoreboard it plays on (eventPlaysOn) by that board's Venue, else its own Venue. A
   * game pinned to a playback system (a Daktronics row, before Q-073) is at its own Venue (that row's may be blank or another place); the
   * system's venues only when the game has none. → { venue (as written, or normalized from the system), name (the scoreboard's, for the gym
   * words; '' otherwise), row (the row it plays on, or null) }. */
  function eventPlace(M, ev) {
    if (!ev || !M) return { venue: '', name: '', row: null };
    var on = eventPlaysOn(M, ev), bd = on && M.boardByKey ? M.boardByKey[on] || null : null;
    if (bd && !boardIsMachine(bd)) return { venue: str(bd.venue) || str(ev.venue), name: bd.name, row: bd };
    return { venue: str(ev.venue) || (bd ? systemVenues(M, bd)[0] || '' : ''), name: '', row: bd };
  }
  function eventSystems(M, ev) {
    if (!ev || !M) return [];
    var place = norm(eventPlace(M, ev).venue);
    if (!place) return [];
    return (M.boards || []).filter(function (b) { return b.active && boardIsMachine(b) && systemVenues(M, b).indexOf(place) >= 0; })
      .sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
  }
  /* ---- Q-086 (his Dec 4 words): every venue gets its playback systems, once, as a step of the Sheet layout update (Core.upgradeDb, 2.237.0),
   * so a system he deletes later stays deleted. Each venue's kinds and the name a missing one is added under. */
  var VENUE_SYSTEMS = [
    ['Sample district Stadium', [['Daktronics Playback', 'Daktronics'], ['NDI Playback Engine', 'NDI Playback Engine'], ['Switcher', 'TriCaster'], ['Replay', '3Play']]],
    ['William Center', [['Daktronics Playback', 'Daktronics'], ['Switcher', 'TriCaster']]],
    ['Montgomery Center', [['Daktronics Playback', 'Daktronics'], ['Switcher', 'TriCaster']]]
  ];
  /** The words of a name that can point at one place ("Williams Center" → william, center; filler and the district's own word left out). */
  function venueClueWords(s) {
    return norm(s).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(function (w) { return w && NAME_FILLER.indexOf(w) < 0 && w !== 'wylie'; })
      .map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; });
  }
  /** Q-086: give each venue its playback systems. Venues are his (Settings › Places: a Venue, or its Form Name, naming the place); a place not
   * on his list is skipped. A row of that kind already at the venue is kept as it is. Else the one row of that kind that belongs there (by
   * the scoreboards it serves, else its Venue when that is one of his places, else its name or Venue text naming one place; a row with no clue
   * at all only for a kind one venue alone wants) gets the Venue set; none: a row is added; two or more, or one that could be two places:
   * nothing changes and the line says so. Only Venue changes on an existing row (and its Updated At): never a key, a name, Active, Serves or a
   * pairing; nothing is deleted. Changes db in place. o.now. → { set: [{ key, name, venue }], added: [{ key, name, venue }], unsure: [{ venue,
   * kind }], line }. */
  function venueSystemsSeed(db, o) {
    o = o || {}; var boards = db.Boards || [], venues = db.Venues || [], places = [];
    VENUE_SYSTEMS.forEach(function (v) {
      var hit = venues.filter(function (r) { return str(r.Venue) && (norm(r.Venue) === norm(v[0]) || norm(r['Form Name']) === norm(v[0])); })[0];
      if (hit) places.push({ key: str(hit.Venue), kinds: v[1], words: venueClueWords(hit.Venue + ' ' + str(hit['Form Name'])) });
    });
    var all = places.map(function (p) { return p.words; });  // a word two places share ("center") points at neither
    places.forEach(function (p, i) { p.words = p.words.filter(function (w) { return !all.some(function (ws, j) { return j !== i && ws.indexOf(w) >= 0; }); }); });
    var placeOf = function (v) { return places.filter(function (p) { return norm(p.key) === norm(v); })[0] || null; };
    var known = function (v) { return venues.some(function (r) { return norm(r.Venue) === norm(v); }); };
    var byKey = {}; boards.forEach(function (r) { byKey[str(r['Board Key'])] = r; });
    var rows = boards.filter(function (r) { return str(r['Board Key']) && boardIsMachine(r.Kind); }).map(function (r) {
      var served = [], away = false, amb = null, home = null;
      listOf(r.Serves).forEach(function (k) {
        var s = byKey[k], p = s && !boardIsMachine(s.Kind) ? placeOf(s.Venue) : null;
        if (p && served.indexOf(p) < 0) served.push(p);
        if (!p && s && !boardIsMachine(s.Kind) && str(s.Venue)) away = true;  // bug-check: a scoreboard at another place of his
      });
      if (served.length > 1) amb = served;
      else if (served.length) home = served[0];
      else if (away) home = 'elsewhere';  // it serves only scoreboards elsewhere: never claimed by a venue here
      else if (str(r.Venue) && known(r.Venue)) home = placeOf(r.Venue) || 'elsewhere';
      else {
        var words = venueClueWords(str(r.Name) + ' ' + str(r.Venue)), named = places.filter(function (p) { return p.words.some(function (w) { return words.indexOf(w) >= 0; }); });
        if (named.length > 1) amb = named; else if (named.length) home = named[0];
      }
      return { r: r, kind: boardKindOf(r.Kind), home: home, amb: amb, orphan: !home && !amb };
    });
    var out = { set: [], added: [], unsure: [] }, held = keysHeld(db).Boards || [];
    places.forEach(function (p) {
      p.kinds.forEach(function (kn) {
        var kind = kn[0], sole = places.filter(function (q) { return q.kinds.some(function (x) { return x[0] === kind; }); }).length === 1;
        var cands = rows.filter(function (x) { return x.kind === kind && (x.home === p || (x.amb && x.amb.indexOf(p) >= 0) || (x.orphan && sole)); });
        if (cands.some(function (x) { return x.home === p && norm(x.r.Venue) === norm(p.key); })) return;  // already right: unchanged
        if (cands.length === 1 && !cands[0].amb) {
          var r = cands[0].r; r.Venue = p.key; if (o.now) r['Updated At'] = str(o.now); cands[0].home = p; cands[0].orphan = false;
          out.set.push({ key: str(r['Board Key']), name: str(r.Name) || str(r['Board Key']), venue: p.key });
        } else if (!cands.length) {
          var key = nextKey('Boards', boards, held.concat(out.added.map(function (a) { return a.key; })));
          var row = boardRow({ key: key, name: kn[1], kind: kind, venue: p.key, now: o.now }); boards.push(row); db.Boards = boards;
          out.added.push({ key: key, name: kn[1], venue: p.key });
        } else out.unsure.push({ venue: p.key, kind: kind });
      });
    });
    out.line = venueSystemsWords(out);
    return out;
  }
  /** Q-086: the one line he sees about it ('' when nothing changed or was in doubt). */
  function venueSystemsWords(res) {
    if (!res || !(res.set.length || res.added.length || res.unsure.length)) return '';
    var at = function (list) {
      var by = [], m = {}; list.forEach(function (x) { if (!m[x.venue]) { m[x.venue] = []; by.push(x.venue); } m[x.venue].push(x.name || x.kind); });
      return by.map(function (v) { return m[v].join(' and ') + ' at ' + v; }).join('; ');
    };
    var parts = [];
    if (res.set.length) parts.push('set the venue of ' + at(res.set));
    if (res.added.length) parts.push('added ' + at(res.added));
    if (res.unsure.length) parts.push('left alone, because more than one row could be the one: ' + at(res.unsure));
    return 'Playback systems by venue (Settings › General › Playback Systems): ' + parts.join('. ') + '.';
  }
  /** Q-073 part 4: what a piece of media is, for the playback systems: 'slideshow' (boardSlideshow's rule), 'video', 'link' (a web link
   * with no Drive file, not a deck) or 'still'. b: a boardWork button ({ files }) or one eventFiles item. */
  function mediaKindOf(b) {
    var files = b && b.files ? b.files : b ? [b] : []; if (!files.length) return 'still';
    if (boardSlideshow({ files: files })) return 'slideshow';
    var f = files[0], r = f.row || {}, name = str(f.name || r.Name).toLowerCase(), url = str(f.url || r.Link);
    if (str(r['Plays As']) === 'Video' || /\.(mp4|mov|m4v|avi|wmv|mkv|webm)$/.test(name) || /^video\//.test((picInfo(r) || {}).mime || '')) return 'video';
    if (!str(f.driveId || r['Drive ID']) && url) return 'link';
    return 'still';
  }
  function mediaVideoIds(M) {
    var rows = (M.db && M.db['Event Files']) || [], c = M._videoIds;
    if (c && c.rows === rows && c.n === rows.length && c.year === M.year) return c.ids;
    var out = Object.create(null);
    rows.forEach(function (r) {
      var id = str(r && r['Drive ID']); if (!id || (str(r['School Year']) && M.year && str(r['School Year']) !== str(M.year))) return;
      if (mediaKindOf({ key: str(r['File Key']), name: str(r.Name), row: r }) === 'video') out['id:' + id] = 1;
    });
    M._videoIds = { rows: rows, n: rows.length, year: M.year, ids: out };
    return out;
  }
  function mediaKindIn(M, b) {
    var k = mediaKindOf(b); if (k !== 'still' || !M) return k;
    var files = b && b.files ? b.files : b ? [b] : [], v = mediaVideoIds(M);
    return files.length === 1 && byEventFileIds(files).some(function (i) { return v[i]; }) ? 'video' : k;
  }
  /** Q-073 part 4: can this system play this kind of media at all? Daktronics: a still or a video; the Engine: a still, a slideshow or a video; a
   * Switcher or Replay (loaded by hand): anything. A web link only by hand. */
  function systemCanPlay(sys, kind) {
    var k = boardKindOf(sys && typeof sys === 'object' ? sys.kind : sys);
    if (k === 'Daktronics Playback') return kind === 'still' || kind === 'video';
    if (k === 'NDI Playback Engine') return kind === 'still' || kind === 'slideshow' || kind === 'video';
    return k === 'Switcher' || k === 'Replay';
  }
  /** Does a system play this kind of media without him putting it there? One with a courier, except an engine beside a Daktronics: a video plays on
   * the Daktronics there. systems: the game's. */
  function systemPlaysIt(systems, s, kind) {
    return boardHasCourier(s) && systemCanPlay(s, kind) && !(kind === 'video' && boardKindOf(s.kind) === ENGINE_SYSTEM_KIND && (systems || []).some(function (x) { return boardKindOf(x.kind) === 'Daktronics Playback'; }));
  }
  /** Q-073 part 4: the system keys a row's Data names (deduplicated, in its order), or null when he never dragged it (the defaults apply). */
  function mediaPlaysPicked(data) {
    var v = boardDataObj(data)[MEDIA_PLAYS_KEY]; if (!Array.isArray(v)) return null;
    var seen = Object.create(null); return v.map(str).filter(function (k) { if (!k || seen[k]) return false; seen[k] = 1; return true; });  // bug-check: no inherited names
  }
  /** Q-073 part 4: a row's Data with the systems he dragged it onto (each once; every other key, the Engine's lineage too, kept). keys null
   * goes back to the defaults. */
  function mediaPlaysData(data, keys) {
    var o = boardDataObj(data), seen = Object.create(null);
    if (keys === null || keys === undefined) delete o[MEDIA_PLAYS_KEY];
    else o[MEDIA_PLAYS_KEY] = (keys || []).map(str).filter(function (k) { if (!k || seen[k]) return false; seen[k] = 1; return true; });
    return Object.keys(o).length ? JSON.stringify(o) : '';
  }
  /* ---- Q-108 (docs/engine/EVENT_CATALOG_3.md): which of an NDI Playback Engine's three outputs a piece of media plays on. Kept per system in the
   * row's Data under MEDIA_OUTPUTS_KEY ({ <system key>: 2 or 3 }); nothing kept is Output 1, so media from before plays where it did. */
  var MEDIA_OUTPUTS_KEY = 'piraiders.outputs', MEDIA_OUTPUTS = [1, 2, 3];
  /* A Switcher (the TriCaster) has players instead, kept in the same place as a word ({ <system key>: 'gfx1' }). Nothing kept: the
   * row's own default (two settings, changed in Playback Systems), which starts as DDR 1 for a video and GFX 1 for anything else. Its courier adds the media there (docs/engine/courier/machine-list.md, O7). */
  var MEDIA_PLAYERS = ['ddr1', 'ddr2', 'gfx1', 'gfx2'], MEDIA_PLAYER_NAMES = { ddr1: 'DDR 1', ddr2: 'DDR 2', gfx1: 'GFX 1', gfx2: 'GFX 2' };
  /** What a piece can play on at a system: an Engine's outputs, a Switcher's players, or [] (nothing to pick). */
  function mediaOutChoices(b) { var k = b ? boardKindOf(b.kind) : ''; return k === ENGINE_SYSTEM_KIND ? MEDIA_OUTPUTS : k === 'Switcher' ? MEDIA_PLAYERS : []; }
  function mediaOutName(v) { return MEDIA_PLAYER_NAMES[v] || 'Output ' + v; }
  var MEDIA_PLAYER_SETTINGS = { video: 'Player For Videos: ', picture: 'Player For Pictures: ' };
  function mediaPlayerSetting(kind, sys) { return MEDIA_PLAYER_SETTINGS[kind === 'video' ? 'video' : 'picture'] + str(sys); }
  /** A Switcher's default player for a kind of media: its setting (the name he sees, 'GFX 2'), else DDR 1 or GFX 1. */
  function mediaPlayerDefault(S, sys, kind) {
    var v = str((S || {})[mediaPlayerSetting(kind, sys)]).toLowerCase().replace(/\s+/g, '');
    return MEDIA_PLAYERS.indexOf(v) >= 0 ? v : kind === 'video' ? 'ddr1' : 'gfx1';
  }
  /** The player he picked for a piece at a Switcher (the first one kept on its rows), or '' (it follows the default). */
  function mediaPlayerPicked(files, sys) {
    var L = (files || []).map(function (f) { return MEDIA_PLAYERS.indexOf(mediaOutputsKept(f.row && f.row.Data)[str(sys)]); }).filter(function (i) { return i >= 0; });
    return L.length ? MEDIA_PLAYERS[Math.min.apply(null, L)] : '';
  }
  function mediaPlayer(M, files, sys, kind) { return mediaPlayerPicked(files, sys) || mediaPlayerDefault(M.settings, sys, kind); }
  function mediaOutputsKept(data) {
    var v = boardDataObj(data)[MEDIA_OUTPUTS_KEY], out = Object.create(null); if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    Object.keys(v).forEach(function (k) { if (MEDIA_OUTPUTS.indexOf(v[k]) >= 0 || MEDIA_PLAYERS.indexOf(v[k]) >= 0) out[k] = v[k]; });
    return out;
  }
  /** The output one button (files: its rows) plays on at a system. Of two numbers kept under one button the lowest wins; a row that keeps none
   * (a picture added later) goes with the others. */
  function mediaOutput(files, sys) {
    var L = (files || []).map(function (f) { return mediaOutputsKept(f.row && f.row.Data)[str(sys)]; }).filter(function (n) { return MEDIA_OUTPUTS.indexOf(n) >= 0; });
    return L.length ? Math.min.apply(null, L) : 1;
  }
  /** A row's Data with its output on one system (every other key kept). Output 1 and 'default' keep nothing. */
  function mediaOutputData(data, sys, n) {
    var o = boardDataObj(data), v = mediaOutputsKept(data);
    if (n === 1 || n === 'default') delete v[str(sys)]; else v[str(sys)] = n;
    if (Object.keys(v).length) o[MEDIA_OUTPUTS_KEY] = Object.assign({}, v); else delete o[MEDIA_OUTPUTS_KEY];
    return Object.keys(o).length ? JSON.stringify(o) : '';
  }
  /** { <NDI Playback Engine system>: 1, 2 or 3, <Switcher>: its player } of the systems a piece plays on (keys: mediaPlaysOn's). */
  function mediaOutputsOn(M, files, keys, kind) {
    var out = {}; (keys || []).forEach(function (k) { var s = M.boardByKey ? M.boardByKey[k] : null; var c = mediaOutChoices(s); if (c.length) out[k] = c === MEDIA_PLAYERS ? mediaPlayer(M, files, k, kind) : mediaOutput(files, k); });
    return out;
  }
  /** { <Switcher>: 1 } of the systems where a piece follows the default player. */
  function mediaOutputsAuto(M, files, keys) {
    var out = {}; (keys || []).forEach(function (k) { if (mediaOutChoices(M.boardByKey ? M.boardByKey[k] : null) === MEDIA_PLAYERS && !mediaPlayerPicked(files, k)) out[k] = 1; });
    return out;
  }
  /** Football (his rule, 2026-12-21): a picture plays on Daktronics first, on an NDI engine only for a scoreboard no Daktronics loads. The default
   * alone: what he dragged there, gave an output there, or on a game pinned to that engine stays. Media from before this day keeps playing where it
   * did: a drop on an engine it already played on saved nothing, so his picks there can't be told from the default. Other sports as before. */
  var FOOTBALL_DAK_FROM = '2026-12-23';
  function footballDakFirst(M, ev, keys, files) {
    if (!isFootball(ev)) return keys;
    var on = eventPlaysOn(M, ev), place = norm(eventPlace(M, ev).venue);
    // only a Daktronics whose courier reads a list for this game (its Serves): never off the engine onto nothing
    // One with a list of its own doesn't count: whether it is paired isn't known here, so its pictures play on both.
    if (!keys.some(function (s) { return boardKindOf(s.kind) === 'Daktronics Playback' && ['', s.key].indexOf(courierDakList(M, s.key, on, place)) < 0; })) return keys;
    return keys.filter(function (s) {
      if (boardKindOf(s.kind) !== 'NDI Playback Engine' || str(ev.boardKey) === s.key || files.some(function (f) { return !!mediaOutputsKept(f.row && f.row.Data)[s.key]; })) return true;
      return (M.boards || []).some(function (b) { return b.active && b.kind === 'Board' && (b.key === on || norm(b.venue) === place) && playbackLoaders(M, b.key).indexOf(s) >= 0; });
    });
  }
  function isFootball(ev) { return /football/i.test(str(ev && ev.type)); }
  /** A football game's media from its group (dropped on the sport in the Media Router), as boardWork lists the game's own: one still or video each,
   * where it plays here. One tick is every game's: it is the same file. → [{ key, keys, label, id (the group's), onBoard }]. */
  function groupWork(M, ev) {
    if (!isFootball(ev) || ev.cancelled || ev.old) return [];
    var P = byEventItemPlays(M, ev);  // never one whose name the game's own media has
    return P.items.filter(function (it) { return it.rule && it.n === 1 && it.on.length && it.kind !== 'slideshow' && P.plays(it); }).map(function (it) {
      return { key: str(it.rows[0]['File Key']), keys: it.rows.map(function (r) { return str(r['File Key']); }), label: it.label, id: it.rule.id, group: it.rule.name, onBoard: it.rows.every(function (r) { return bool(r['On Board']); }) };
    });
  }
  /** Q-073 part 4: the playback systems a piece of media on a game plays on. b: a boardWork button (or one eventFiles item). What he dragged
   * wins (only systems the game has and that can play it); else every system at the venue with a courier that can play its kind.
   * → { keys: [system keys, by key], picked: he dragged it, kind }. */
  function mediaPlaysOn(M, ev, b) {
    var files = b && b.files ? b.files : b ? [b] : [], kind = mediaKindIn(M, b), systems = eventSystems(M, ev), picked = null;
    files.some(function (f) { picked = mediaPlaysPicked(f.row && f.row.Data); return picked !== null; });
    var keys = picked !== null
      ? systems.filter(function (s) { return picked.indexOf(s.key) >= 0 && systemCanPlay(s, kind); })
      : systems.filter(function (s) { return systemPlaysIt(systems, s, kind); });
    if (picked === null && kind === 'still' && files.length && files.every(function (f) { return dayOf(str(f.row && f.row['Added At'])) >= FOOTBALL_DAK_FROM; })) keys = footballDakFirst(M, ev, keys, files);
    return { keys: keys.map(function (s) { return s.key; }), picked: picked !== null, kind: kind };
  }
  /* ---- Q-073 part 5 (the approved mockup's Library › By event): the games at venues with playback systems, as a tree (sport, then school,
   * then boys or girls, each level only where the games split), one game's systems with the media on each, the year's media, and what a drop
   * does. The page draws these and saves the edits they return; nothing here saves. Group drops (a rule on a sport) are a later part. */
  /** "Girls Soccer" → { sport: 'Soccer', gender: 'Girls' }; "Football" → { sport: 'Football', gender: '' }. Q-075: Men's and Women's (and
   * Lady, Ladies) are Boys and Girls, so "Men's Basketball" and "Women's Basketball" are one sport; "Soccer (Girls)" and "Soccer - Boys" too. */
  function byEventSport(type) {
    var t = str(type).trim(), m = /^(boys|girls|men'?s|women'?s|lady|ladies)\s+(.+)$/i.exec(t.replace(/[\u2018\u2019]/g, "'"));
    if (!m) { var e = /^(.+?)\s*(?:[-–—:]\s*|\(\s*)(boys|girls|men'?s|women'?s)\s*\)?$/i.exec(t.replace(/[\u2018\u2019]/g, "'")); if (e) m = [e[0], e[2], e[1]]; }
    if (!m) return { sport: t, gender: '' };
    return { sport: m[2].trim(), gender: /^(boys|men)/i.test(m[1]) ? 'Boys' : 'Girls' };
  }
  /** Q-075: a game of a sport (its type has an opponent, students film it on their own, or it names an opponent) or not (Awards, Training,
   * an Unstaffed event…). → { sport, gender, other }: a sport's game by byEventSport; anything else by its type, under "Not a sport". */
  function byEventKind(ev) {
    var scrim = byEventScrimmage(ev); if (scrim) return scrim;  // Q-150: a scrimmage files under its sport, never as a sport of its own
    var game = !!ev && ((ev.typeRule && ev.typeRule.opponent) || ev.independent || !!str(ev.away));
    if (game) { var s = byEventSport(ev.type); return { sport: s.sport, gender: s.gender, other: false }; }
    return { sport: str(ev && ev.type) || 'Other', gender: '', other: true };
  }
  /** Q-150 (his Dec 11 design): a scrimmage (its type or its name says so) is a game of the sport its name says (the first of these it
   * names), else of the sport its type names, else Football (the program's scrimmages are football); boys or girls as its name or type says.
   * → { sport, gender, other: false } or null (not a scrimmage). */
  var BYEVENT_SCRIM_SPORTS = ['Basketball', 'Soccer', 'Volleyball', 'Baseball', 'Softball', 'Tennis', 'Wrestling', 'Football'];
  function byEventScrimmage(ev) {
    if (!ev) return null;
    var name = str(ev.name), type = str(ev.type); if (!/scrimmage/i.test(type) && !/scrimmage/i.test(name)) return null;
    var says = function (t) { var hit = ''; BYEVENT_SCRIM_SPORTS.some(function (sp) { if (new RegExp('\\b' + sp + '\\b', 'i').test(t)) hit = sp; return !!hit; }); return hit; };
    var g = function (t) { t = t.replace(/[\u2018\u2019]/g, "'"); return /\b(girls|women'?s|lady|ladies)\b/i.test(t) ? 'Girls' : /\b(boys|men'?s)\b/i.test(t) ? 'Boys' : ''; };
    var sport = says(name), gender = g(name);
    if (!sport && !/scrimmage/i.test(type)) { var ty = byEventSport(type); sport = ty.sport; gender = gender || ty.gender; }
    return { sport: sport || says(type) || 'Football', gender: gender || g(type), other: false };
  }
  /** Q-075: the bubble for everything that is not a sport's game, and its row's name. */
  var BYEVENT_OTHER = 'Not a sport';
  /** Q-075: every event By event can show: the crew events, the independent filming games and the Unstaffed events. */
  function byEventPool(M) { return (M && M.events || []).concat(M && M.boardEvents || []); }
  /** Q-075: a game's school as the Schools list names it ("High" → "Wylie High"); the game's own words when no school matches. */
  function byEventSchool(M, home) { var s = str(home) && M && M.schools && M.schools.length ? schoolFor(M, home) : null; return s ? s.name : str(home); }
  function byEventOld(M, ev) {
    if (!ev || !ev.old) return false;
    return byEventPool(M).some(function (e) {
      return !!e && e !== ev && !e.old && e.date === ev.date && str(e.home) === str(ev.home) && norm(e.type) === norm(ev.type) &&
        (norm(e.name) === norm(ev.name) || (!!str(e.away) && !!str(ev.away) && sameOpponent(e.away, ev.away)));
    });
  }
  /** Q-075: one game By event shows (not cancelled or old, dated, never a JV, away or neutral-site game) at a place with playback systems. */
  function byEventShows(M, ev, today, past) {
    return !!ev && !byEventOld(M, ev) && !ev.cancelled && isDate(ev.date) && (past || ev.date >= today) && !notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M) && eventSystems(M, ev).length > 0;
  }
  /** A piece of media's identity across games: a slideshow drawn from a deck is that deck; else its files (Drive file, else link, else name). */
  function byEventMediaId(b) {
    var files = b && b.files ? b.files : []; if (!files.length) return '';
    var deck = ''; files.some(function (f) { deck = slideDeckIdOf(f.row && f.row.Data); return !!deck; });
    if (deck) return 'deck:' + deck;
    var ss = slideshowIdOf(files[0].row && files[0].row.Data);  // Q-154: a slideshow of pictures is its title, when every picture carries it
    if (ss && files.every(function (f) { return slideshowIdOf(f.row && f.row.Data) === ss; })) return ss;
    var old = slideshowOldTitle(files, b.label); if (old) return 'ss:' + norm(old);
    return byEventFileIds(files).sort().join('+');
  }
  function byEventFileIds(files) { return (files || []).map(function (f) { var r = f.row || {}; return str(r['Drive ID']) ? 'id:' + str(r['Drive ID']) : isWebLink(r.Link) ? 'url:' + str(r.Link) : 'name:' + norm(f.name); }); }
  /** Every identity a piece of media answers to: each of its files, and its deck when a picture has lineage. Two pieces sharing any one are the
   * same media (bug-check: a copy on another game carries no lineage, and the save refuses a file twice on a game however it is grouped). */
  function byEventIds(b) {
    var files = b && b.files ? b.files : [], out = byEventFileIds(files);
    files.forEach(function (f) { var d = slideDeckIdOf(f.row && f.row.Data); if (d && out.indexOf('deck:' + d) < 0) out.push('deck:' + d); });
    files.forEach(function (f) { var t = slideshowIdOf(f.row && f.row.Data); if (t && out.indexOf(t) < 0) out.push(t); });  // Q-154
    var old = slideshowOldTitle(files, b && b.label); if (old && out.indexOf('ss:' + norm(old)) < 0) out.push('ss:' + norm(old));
    return out;
  }
  function byEventShares(a, b) { return (a || []).some(function (i) { return (b || []).indexOf(i) >= 0; }); }
  /** The byEventMedia entry an id names: its own id, or any identity in it (an item's id on a game where the copy has no deck). */
  function byEventFind(list, id) {
    id = str(id); if (!id) return null;
    var parts = id.split('+');
    return (list || []).filter(function (x) { return x.id === id; })[0] || (list || []).filter(function (x) { return parts.every(function (p) { return x.ids.indexOf(p) >= 0; }); })[0] ||
      (list || []).filter(function (x) { return byEventShares(parts, x.ids); })[0] || null;
  }
  /** One piece of media on one game, for the screen: { key (its button's key), label, kind, on (system keys), picked, keys (its rows) }. */
  function byEventItem(M, ev, b) {
    var p = mediaPlaysOn(M, ev, b);
    return { key: b.key, id: byEventMediaId(b), ids: byEventIds(b), label: str(b.label), kind: p.kind, on: p.keys, outputs: mediaOutputsOn(M, b.files, p.keys, p.kind), auto: mediaOutputsAuto(M, b.files, p.keys), video: p.kind === 'video' ? videoPlayOf(b.files) : null, picked: p.picked, keys: b.keys.slice(), n: b.files.length };
  }
  /** The games By event shows: this school year's games and events (crew, independent filming and Unstaffed; not cancelled, never a JV, away
   * or neutral-site game) at a place with playback systems, by date. o.past: include games before today. → [{ key, date, name, past, sport,
   * gender, other (not a sport's game: sport is its type), school (the Schools list's name), venue, media (pieces), playing (on a system) }]. */
  function byEventGames(M, o) {
    o = o || {}; var today = dayOf(M.now), rules = byEventRuleList(M);
    return byEventPool(M).filter(function (ev) { return byEventShows(M, ev, today, o.past); })
      .map(function (ev) {
        var s = byEventKind(ev), items = byEventItems(M, ev, rules);  // Q-073 part 6: the group rules that reach it count too
        return { key: ev.key, date: ev.date, name: str(ev.name), past: ev.date < today, sport: s.sport, gender: s.gender, other: s.other, school: s.other ? '' : byEventSchool(M, ev.home), venue: str(eventPlace(M, ev).venue),  // Q-150 review: where its systems are (a scoreboard picked on the game wins over its Venue), so bubbles, rules and exchanges agree
          media: items.length, playing: items.filter(function (x) { return x.on.length; }).length };
      }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** Q-075: the sports with games this school year (coming ones; o.past: past ones too) none of which is at a place with playback systems, by
   * name, for the screen's quiet line (a sport is never left out silently). */
  function byEventMissing(M, o) {
    o = o || {}; var today = dayOf(M.now), has = Object.create(null), seen = Object.create(null), out = [];
    byEventPool(M).forEach(function (ev) {
      if (!ev || byEventOld(M, ev) || ev.cancelled || !isDate(ev.date) || (!o.past && ev.date < today) || notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M)) return;
      var k = byEventKind(ev); if (k.other) return;
      var n = norm(k.sport); if (!seen[n]) { seen[n] = k.sport; }
      if (eventSystems(M, ev).length) has[n] = 1;
    });
    Object.keys(seen).forEach(function (n) { if (!has[n]) out.push(seen[n]); });
    return out.sort(function (a, b) { return a.localeCompare(b); });
  }
  /** The tree over those games: [{ key, name, level ('sport'|'school'|'gender'), games: [game keys], kids: [...] }]. A level is made only where
   * its games split (two schools, or boys and girls); otherwise the games hang straight under it. Keys: 'Soccer', 'Soccer|High', 'Soccer|High|Girls'.
   * Q-075: what is not a sport's game goes last under one bubble (level 'other', key 'Not a sport'), a bubble per type under it (level 'type'). */
  function byEventTree(games, o) {
    // Q-150 (the Media Organizer's Sort by venue): o.by 'venue' puts a row of venues on top (level 'venue', key the venue's name), each
    // holding the sport tree of its own games with keys prefixed by it ('Test Gym|Basketball'); byEventGroupOf gives a group under it that venue
    // (his Dec 11 decision: drops follow the sort), and the venue alone is every game there
    if (o && o.by === 'venue') {
      var at = Object.create(null), out = [];
      (games || []).forEach(function (g) { var v = str(g.venue) || 'No venue'; if (!at[v]) { at[v] = { key: v, name: v, venue: str(g.venue), level: 'venue', games: [], kids: [], list: [] }; out.push(at[v]); } at[v].list.push(g); });
      return out.sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (n) {
        var l = n.list; delete n.list; n.games = l.map(function (g) { return g.key; }); n.kids = byEventSportTree(l, n.key); return n;
      });
    }
    return byEventSportTree(games, '');
  }
  function byEventSportTree(games, root) {
    var split = function (list, by, level, prefix) {
      var out = [], at = {};
      list.forEach(function (g) { var v = g[by] || ''; if (!at[v]) { at[v] = { key: prefix ? prefix + '|' + v : v, name: v, level: level, games: [], kids: [], list: [] }; out.push(at[v]); } at[v].list.push(g); });
      return out;
    };
    var grow = function (node, rest) {
      var list = node.list; delete node.list;
      node.games = list.map(function (g) { return g.key; });
      while (rest.length) {
        var by = rest[0], level = by === 'school' ? 'school' : 'gender', parts = split(list, by, level, node.key); rest = rest.slice(1);
        if (parts.length > 1) { node.kids = parts.map(function (p) { return grow(p, rest); }); break; }
      }
      return node;
    };
    var sports = (games || []).filter(function (g) { return !g.other; }), others = (games || []).filter(function (g) { return g.other; });
    var out = split(sports, 'sport', 'sport', root).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (n) { return grow(n, ['school', 'gender']); });
    if (others.length) {  // Q-075 (his Dec 4 words): one bubble for what is not a sport, each type under it, then its events
      var ok = root ? root + '|' + BYEVENT_OTHER : BYEVENT_OTHER;
      var kids = split(others, 'sport', 'type', ok).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (n) { var l = n.list; delete n.list; n.games = l.map(function (g) { return g.key; }); return n; });
      out.push({ key: ok, name: BYEVENT_OTHER, level: 'other', games: others.map(function (g) { return g.key; }), kids: kids });
    }
    return out;
  }
  /** One game: its systems (by key) with the media on each, and the media on it that plays nowhere. → { ev, systems: [{ key, name, kind,
   * courier, media: [items] }], resting: [items], items } or null. */
  function byEventGame(M, key) {
    var ev = M && M.eventByKey ? M.eventByKey[str(key)] : null; if (!ev) return null;
    var items = byEventItems(M, ev);  // Q-073 part 6: its own media, then the group rules that reach it
    var systems = eventSystems(M, ev).map(function (s) {
      return { key: s.key, name: s.name, kind: boardKindOf(s.kind), courier: boardHasCourier(s), media: items.filter(function (x) { return x.on.indexOf(s.key) >= 0; }) };
    });
    return { ev: ev, systems: systems, resting: items.filter(function (x) { return !x.on.length; }), items: items };
  }
  /** The year's media for the list beside the tree: each piece once (the same file on several games is one), with the games it is on.
   * Q-075 (his Dec 4 words, "all the media that I can playback"): the Library's other media too (every picture, video or slideshow file this
   * school year, Kind Board or Media: on a game, on every game that fits, or on no game yet; never a sponsor's ad, placed from its sponsor), each file once; a group
   * rule's rows are not pieces of their own. → [{ id, ids, label, kind, n (files), games: [event keys], from: { ev, key } (the copy a drop
   * takes: its newest game's) or { row } (a Library file's own row) }], by label. */
  function byEventMedia(M) {
    var by = Object.create(null), byId = Object.create(null), out = [], done = Object.create(null);
    var take = function (b, label, from, evKey) {
      var id = byEventMediaId(b); if (!id) return;
      // the same piece: the same files (a copy with no lineage), or the same deck; a piece that only shares a file stays its own
      // Q-154: a slideshow of pictures (its title) joins like a deck, so its Library files are one piece
      var ids = byEventIds(b), keys = [byEventFileIds(b.files).filter(function (k, i, a) { return a.indexOf(k) === i; }).sort().join('+')].concat(ids.filter(function (i) { return i.indexOf('deck:') === 0 || i.indexOf('ss:') === 0; })), x = null;
      keys.some(function (k) { x = by[k] || null; return !!x; });
      if (!x && (from.row || from.button || from.ad)) ids.some(function (i) { x = byId[i] || null; return !!x; });  // a Library file that is part of a piece already is that piece
      if (!x) { x = { id: id, ids: [], label: label, kind: mediaKindIn(M, b), n: b.files.length, games: [], from: from }; out.push(x); }
      else if (!from.row && /^ss:/.test(id) && x.id === id) {
        byEventFileIds(b.files).forEach(function (i, n, a) { if (a.indexOf(i) === n && x.ids.indexOf(i) < 0) x.n++; });
      } else if (from.row && byEventFileIds(b.files).some(function (i) { return x.ids.indexOf(i) < 0; })) {
        // Q-154: another picture of the slideshow (its title or deck), in the Library only: one more picture; a slideshow that is in the
        // Library only copies every picture on a drop
        x.n++; x.kind = 'slideshow';
        if (x.from.row || x.from.rows) x.from = { rows: (x.from.rows || [x.from.row]).concat([from.row]) };
      }
      keys.forEach(function (k) { if (!by[k]) by[k] = x; });
      ids.forEach(function (i) { if (x.ids.indexOf(i) < 0) x.ids.push(i); if (!byId[i]) byId[i] = x; });
      (evKey || []).forEach(function (k) { if (x.games.indexOf(k) < 0) x.games.push(k); });
      return x;
    };
    var ours = function (ev) { return !!ev && !byEventOld(M, ev) && isDate(ev.date) && !notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M); };  // bug-check: a JV or away game never counts
    byEventPool(M).filter(ours).sort(function (a, b) { return b.date.localeCompare(a.date) || a.key.localeCompare(b.key); }).forEach(function (ev) {
      boardWork(M, ev).buttons.forEach(function (b) { b.keys.forEach(function (k) { done[k] = 1; }); take(b, str(b.label), { ev: ev.key, key: b.key }, [ev.key]); });
    });
    (M.db && M.db['Event Files'] || []).forEach(function (r) {
      var kind = fileKind(r.Kind); if ((kind !== 'Board' && kind !== 'Media') || byEventRuleGroup(r)) return;
      if (str(r['Ad Key']) || str(r['Sponsor Key'])) return;
      if (done[str(r['File Key'])]) return;  // bug-check: a game's piece counted it already (never its games onto another piece sharing a file)  // bug-check: a sponsor's ad is placed from its sponsor (its games stay tracked there)
      if (str(r['School Year']) && M.year && str(r['School Year']) !== str(M.year)) return;
      var ev = str(r['Event Key']) ? M.eventByKey[str(r['Event Key'])] : null; if (str(r['Event Key']) && (!ev || byEventOld(M, ev))) return;
      var f = byEventRowFile(r), games = ev ? (ours(ev) ? [ev.key] : []) : fileRule(r) ? fileRuleGames(M, r).filter(ours).map(function (e) { return e.key; }) : [];
      take({ files: [f] }, str(r.Button) || f.name, { row: str(r['File Key']) }, games);
    });
    var pool = byEventPool(M).filter(ours);
    seasonMediaButtons(M).forEach(function (bb) {
      take({ files: [seasonButtonFile(M, bb)] }, bb.label, { button: bb.key }, pool.filter(function (ev) { return seasonButtonFits(M, bb, ev); }).map(function (ev) { return ev.key; }));
    });
    byEventAdList(M).forEach(function (ad) {
      var x = take({ files: [byEventRowFile(ad.base)] }, ad.name, { ad: ad.adKey }, ad.events.filter(ours).map(function (ev) { return ev.key; }));
      if (x && !x.ad) x.ad = { key: ad.adKey, sponsor: ad.sponsorName, what: sponsorAdText(((M.sponsorByKey || {})[ad.sponsor] || {}).kind) };
    });
    // Q-154: a Google Slides deck and the pictures made from it are one piece (the deck's own file joins its pictures, never counted as one)
    out = out.filter(function (y) {
      if (y.kind !== 'slideshow' || y.n !== 1 || /^deck:/.test(y.id)) return true;
      var d = y.ids.filter(function (i) { return i.indexOf('id:') === 0; })[0], x = d ? out.filter(function (z) { return z !== y && z.id === 'deck:' + d.slice(3); })[0] : null;
      if (!x) return true;
      y.ids.forEach(function (i) { if (x.ids.indexOf(i) < 0) x.ids.push(i); });
      y.games.forEach(function (k) { if (x.games.indexOf(k) < 0) x.games.push(k); });
      return false;
    });
    return out.sort(function (a, b) { return a.label.localeCompare(b.label, undefined, { numeric: true }) || a.id.localeCompare(b.id); });
  }
  function byEventAdList(M) {
    var idx = sponsorAdIndex(M), out = [];
    Object.keys(idx).sort().forEach(function (k) { idx[k].forEach(function (ad) { if (!ad.retired && ad.playsAs !== 'Read' && ad.playsAs !== 'Audio' && (ad.driveId || ad.url)) out.push(ad); }); });
    return out;
  }
  function byEventAdOf(M, adKey) { return byEventAdList(M).filter(function (ad) { return ad.adKey === str(adKey); })[0] || null; }
  function byEventAdOn(M, media, keys) {
    var a = media && media.ad, ad = a ? byEventAdOf(M, a.key) : null, sp = ad && M.sponsorByKey ? M.sponsorByKey[ad.sponsor] : null;
    if (!ad || !sp || !sp.active) return [];
    var have = {}; ad.events.forEach(function (e) { have[e.key] = 1; });
    return (keys || []).filter(function (k) {
      var ev = M.eventByKey[k]; if (!ev || have[k] || ev.independent || ev.cancelled || ev.old || (M.events || []).indexOf(ev) < 0) return false;
      have[k] = 1; return true;
    });
  }
  function byEventAdMark(M, out, media, keys) {
    var on = out.ok ? byEventAdOn(M, media, keys) : []; if (!on.length) return out;
    out.ad = media.ad.key; out.adSponsor = str(media.ad.sponsor); out.adOn = on;
    if (out.already) { out.already = false; out.boardAlready = true; out.msg = str(out.msg).replace(/ Nothing changed\.$/, ''); }
    return out;
  }
  function byEventAdRows(M, plan, key, now) {
    var ad = plan && plan.adOn && plan.adOn.length ? byEventAdOf(M, plan.ad) : null, idx;
    if (!ad && plan && plan.adOn && plan.adOn.length) { idx = sponsorAdIndex(M); Object.keys(idx).forEach(function (k) { ad = ad || idx[k].filter(function (a) { return a.adKey === str(plan.ad); })[0]; }); }  // a read or a sound isn't in the Media Router's list
    return ad ? adOnGameRows(M, ad, plan.adOn, key, now) : [];
  }
  /** The rows that put a sponsor's ad (this one file, never a slideshow) on a game: [File Key]. */
  function byEventAdRowKeys(M, item, evKey) {
    if (!item || item.n !== 1) return [];
    return (M.db['Event Files'] || []).filter(function (r) { return str(r['Event Key']) === str(evKey) && fileKind(r.Kind) === 'Media' && str(r['Sponsor Key']) && adFileId(r) && item.ids.indexOf(adFileId(r)) >= 0; }).map(function (r) { return str(r['File Key']); });
  }
  function byEventAdToast(M, plan, n) {
    n = n || (plan && plan.adOn ? plan.adOn.length : 0); if (!n) return '';
    return ' ' + str(plan.adSponsor) + '’s ad is on ' + (n === 1 ? 'that game' : n + ' of those games') + ' in Sponsors too.';
  }
  function seasonMediaButtons(M) {
    return (M && M.boardButtons || []).filter(function (b) { var bd = M.boardByKey && M.boardByKey[b.board]; return b.active && bd && bd.active && (b.driveId || isWebLink(b.url)); });
  }
  function seasonButtonFile(M, bb) {
    var r = bb.row || {}, row = { 'File Key': '', Kind: 'Board', Button: bb.label, Name: bb.name || bb.label, Link: str(r.Link), 'Drive ID': bb.driveId, 'Picture Info': str(r['Picture Info']), Data: '' };
    var f = { key: '', name: row.Name, url: bb.url, driveId: bb.driveId, row: row, kind: 'Board' };
    if (mediaKindIn(M, f) === 'video') row['Plays As'] = 'Video';
    return f;
  }
  /** Q-075: one Event Files row as a boardWork-like file. */
  function byEventRowFile(r) { return { key: str(r['File Key']), name: str(r.Name) || (str(r['Drive ID']) ? 'Drive file' : linkName(r.Link)), url: fileLink(r), driveId: str(r['Drive ID']), row: r, kind: fileKind(r.Kind) }; }
  /** Q-075: the rows a drop copies, for a byEventMedia entry: its game's piece (every picture of a slideshow), or a Library file's own row.
   * → { files: [boardWork-like files] } or null when it is gone. */
  function byEventSource(M, media) {
    var from = media && media.from; if (!from) return null;
    if (from.row) { var r = (M.db['Event Files'] || []).filter(function (x) { return str(x['File Key']) === str(from.row); })[0]; return r ? { key: str(from.row), files: [byEventRowFile(r)] } : null; }
    if (from.button) { var bb = seasonMediaButtons(M).filter(function (b) { return b.key === str(from.button); })[0]; return bb ? { key: '', files: [seasonButtonFile(M, bb)] } : null; }
    if (from.ad) { var ad = byEventAdOf(M, from.ad); return ad ? { key: '', files: [byEventRowFile(ad.base)] } : null; }
    if (from.rows) {  // Q-151: a group rule's media (its rows: every picture of a slideshow), from "On your selection"
      var rs = (M.db['Event Files'] || []).filter(function (x) { return from.rows.indexOf(str(x['File Key'])) >= 0; });
      return rs.length ? { key: str(from.rows[0]), files: rs.map(byEventRowFile) } : null;
    }
    var ev = M.eventByKey[from.ev]; return slideshowFill(M, media, ev ? boardWork(M, ev).buttons.filter(function (b) { return b.key === from.key; })[0] || null : null);
  }
  /** Finish #28: a slideshow of pictures whose game copy has only some of its pictures: the others come along, one copy per picture (the
   * Library's, else any other), so a drop puts every picture on. → src, or a copy of it with the missing pictures' files added. */
  function slideshowFill(M, media, src) {
    var ss = ((media && media.ids) || []).filter(function (i) { return i.indexOf('ss:') === 0; })[0]; if (!ss || !src) return src;
    var have = {}; (src.files || []).forEach(function (f) { have[byEventFileIds([f])[0]] = 1; });
    var more = slideshowOnePerPicture(slideshowRowsById(M, ss).filter(function (r) { return !have[byEventFileIds([byEventRowFile(r)])[0]]; }), '');
    if (!more.length) return src;
    var out = {}; Object.keys(src).forEach(function (k) { out[k] = src[k]; });
    out.files = (src.files || []).concat(more.map(byEventRowFile));
    return out;
  }
  /** Q-075: the playback systems under a pick: a game's, or every game's of a bubble (keys: their event keys); nothing picked (keys null):
   * every active one. → [board objects]. */
  function byEventSystemsFor(M, keys) {
    if (!keys) return (M.boards || []).filter(function (b) { return b.active && boardIsMachine(b); });
    var out = []; keys.forEach(function (k) { eventSystems(M, M.eventByKey[k]).forEach(function (s) { if (out.indexOf(s) < 0) out.push(s); }); });
    return out;
  }
  /** Q-075: the media those systems can play (systemCanPlay by its kind). */
  function byEventPlayable(list, systems) { return (list || []).filter(function (x) { return (systems || []).some(function (s) { return systemCanPlay(s, x.kind); }); }); }
  var BYEVENT_KIND_WORDS = { still: 'pictures', video: 'videos', slideshow: 'slideshows', link: 'web links' };
  /** What dropping a piece of media (media: a byEventMedia entry) on a game does: on the game (sys '') it plays on the defaults; on one of the
   * game's playback systems (sys: its key) it plays there too. Nothing is ever doubled: already there changes nothing.
   * → { ok, msg, add: [{ from (a row), data }] (rows to copy onto the game), patch: [{ key, Data }], already, label, sys }. */
  function byEventDrop(M, evKey, media, sys) { return byEventAdMark(M, byEventDropBoard(M, evKey, media, sys), media, [evKey]); }
  function byEventDropBoard(M, evKey, media, sys) {
    var G = byEventGame(M, evKey), out = { ok: false, msg: '', add: [], patch: [], already: false, label: str(media && media.label), sys: str(sys) };
    if (!G || !media || !media.from) { out.msg = 'That game or media isn’t there any more.'; return out; }
    var src = byEventSource(M, media);  // Q-075: a Library file not on a game too
    if (!src) { out.msg = 'That media isn’t on its game any more.'; return out; }
    var system = sys ? G.systems.filter(function (s) { return s.key === str(sys); })[0] : null;
    if (sys && !system) { out.msg = 'That playback system isn’t at this game’s venue.'; return out; }
    if (system && !systemCanPlay(system.kind, media.kind)) { out.msg = system.kind + ' can’t play ' + (BYEVENT_KIND_WORDS[media.kind] || 'that') + '.'; return out; }
    var season = media.from.button ? (M.boardButtons || []).filter(function (b) { return b.key === str(media.from.button); })[0] : null;
    if (season && seasonButtonFits(M, season, G.ev)) { out.ok = true; out.already = true; var sb = M.boardByKey[season.board]; out.msg = out.label + ' already plays at this game all year on ' + (sb ? sb.name : 'its display') + '. Nothing changed.'; return out; }
    var ids = media.ids || byEventIds(src), over = G.items.filter(function (x) { return byEventShares(x.ids, ids); });
    var rowOf = function (k) { return (M.db['Event Files'] || []).filter(function (r) { return str(r['File Key']) === k; })[0]; };
    var fileSet = function (l) { return l.filter(function (i, n, a) { return i.indexOf('deck:') !== 0 && a.indexOf(i) === n; }).sort().join('+'); };
    var whole = function (x) { return fileSet(x.ids) === fileSet(ids) || byEventShares(x.ids.filter(function (i) { return i.indexOf('deck:') === 0; }), ids); };
    if (over.length === 1 && !whole(over[0])) over.push(over[0]);  // verifier: a piece that only shares a picture is another piece: refused, never changed
    if (over.length > 1) { out.msg = 'Part of ' + out.label + ' is already on this game as ' + over.map(function (x) { return x.label; }).filter(function (l, n, a) { return a.indexOf(l) === n; }).join(' and ') + '. Nothing changed.'; return out; }  // bug-check: the save would refuse the copy
    var here = over[0];
    if (!here) {
      var clash = G.items.filter(function (x) { return norm(x.label) === norm(out.label); })[0];  // bug-check: the same name would join it into one piece (boardWork groups by name)
      if (clash) { out.msg = 'This game already has other media called ' + clash.label + '. Rename one of them first. Nothing changed.'; return out; }
      out.ok = true;
      var once = {};  // the same file twice in one slideshow goes on once (the save refuses a second copy of a file on a game)
      out.add = src.files.filter(function (f) { var k = fileIdentity(f.row); if (once[k]) return false; once[k] = 1; return true; })
        .map(function (f) { return { from: f.row, kind: 'Board', data: mediaPlaysData(byEventCopyData(f.row.Data), system ? [system.key] : null) }; });  // Q-075: a Media file plays as a Board row
      return out;
    }
    // Finish #23 review: a piece turned off on this game (its own copy plays nowhere) isn't "already here": dropped on the game it goes back
    // to the defaults (as if never dragged); dropped on a system it plays there (below)
    if (!system && byEventSelOffItem(here)) {
      if (here.rule) return byEventRuleOwn(G, here, null, out);
      out.ok = true; out.patch = byEventPlaysPatch(rowOf, here.keys, null);
      return out;
    }
    if (!system || here.on.indexOf(system.key) >= 0) { out.ok = true; out.already = true; out.msg = out.label + ' is already ' + (system ? 'on ' + system.name : 'on this game') + '. Nothing changed.'; return out; }
    if (here.rule) return byEventRuleOwn(G, here, here.on.concat([system.key]), out);  // Q-073 part 6: the game's own copy; the rule stays for the others
    out.ok = true;
    out.patch = byEventPlaysPatch(rowOf, here.keys, here.on.concat([system.key]));
    return out;
  }
  /** A copy's Data: the Engine's lineage stays with the original (bug-check: its attachment key names that game's deck; two games sharing it
   * stop the deck's live redraw), as Add to other events… never copied Data; every other key comes along. */
  function byEventCopyData(data) {
    var o = boardDataObj(data); delete o['piraiders.lineage']; delete o[MEDIA_PLAYS_KEY]; delete o[MEDIA_OUTPUTS_KEY]; delete o[MEDIA_GROUP_KEY];
    if (typeof o[SLIDESHOW_KEY] === 'string') o[SLIDESHOW_VIA_KEY] = true;
    return Object.keys(o).length ? JSON.stringify(o) : '';
  }
  /** Every row of a piece of media (each picture of a slideshow) gets the same list. → [{ key, Data }] for the rows whose Data changes. */
  function byEventPlaysPatch(rowOf, keys, plays) {  // plays null: back to the defaults
    var out = []; (keys || []).forEach(function (k) { var r = rowOf(k); if (!r) return; var d = mediaPlaysData(r.Data, plays); if (d !== str(r.Data)) out.push({ key: k, Data: d }); });
    return out;
  }
  /** Taking a piece of media off one playback system (it stays on the game). item: a byEventItem key on the game. → { ok, msg, patch }. */
  function byEventOff(M, evKey, itemKey, sys) {
    var G = byEventGame(M, evKey), here = G ? G.items.filter(function (x) { return x.key === str(itemKey); })[0] : null;
    if (!here || here.on.indexOf(str(sys)) < 0) return { ok: false, msg: 'It isn’t on that playback system.', patch: [] };
    if (here.on.length === 1 && here.n === 1 && (byEventAdRowKeys(M, here, evKey).length || (adRuleGames(M).byEvent[str(evKey)] || []).some(function (r) { return here.ids.indexOf(adFileId(r)) >= 0; }))) {  // a sponsor's ad off its last system is off the game
      var off = byEventSelRemove(M, [evKey], here.ids, true), plan = off.plans[0] && off.plans[0].plan;
      return plan ? Object.assign({ msg: '', adOff: true }, plan) : { ok: false, msg: off.msg, patch: [] };
    }
    if (here.rule) return byEventRuleOwn(G, here, here.on.filter(function (k) { return k !== str(sys); }), { ok: false, msg: '', add: [], patch: [], label: here.label });  // Q-073 part 6
    var rowOf = function (k) { return (M.db['Event Files'] || []).filter(function (r) { return str(r['File Key']) === k; })[0]; };
    return { ok: true, msg: '', patch: byEventPlaysPatch(rowOf, here.keys, here.on.filter(function (k) { return k !== str(sys); })) };
  }
  /** Q-108: a piece on a game plays on Output n (1, 2 or 3) of an NDI Playback Engine, or on a Switcher's player n ('ddr1'…). A group rule's media becomes this game's own copy, as − does;
   * the rule and its other games keep theirs (byEventRuleOutput changes those). → { ok, msg, add, patch, label, own (it made the copy) }. */
  function byEventOutput(M, evKey, itemKey, sys, n) {
    var G = byEventGame(M, evKey), here = G ? G.items.filter(function (x) { return x.key === str(itemKey); })[0] : null, out = { ok: false, msg: '', add: [], patch: [], label: here ? here.label : '' };
    n = mediaOutPick(M, sys, n);
    if (!here || !Object.prototype.hasOwnProperty.call(here.outputs, str(sys)) || n === null) { out.msg = 'It isn’t on that playback system.'; return out; }
    if (here.outputs[str(sys)] === n && !here.auto[str(sys)]) { out.ok = true; return out; }  // on the default, the same player picked by hand is kept
    if (here.rule) {
      byEventRuleOwn(G, here, here.picked ? here.on : null, out); out.own = out.ok;  // put on systems by hand: the copy stays on them (a Switcher is never a default one)
      out.add.forEach(function (a) { a.data = mediaOutputData(a.data, sys, n); });
      return out;
    }
    out.ok = true; out.patch = byEventOutputPatch(M, here.keys, sys, n);
    return out;
  }
  /** A pick as the page sends it → the system's own choice ('default' on a Switcher), or null. */
  function mediaOutPick(M, sys, n) { var c = mediaOutChoices(M.boardByKey ? M.boardByKey[str(sys)] : null), i; if (c === MEDIA_PLAYERS && n === 'default') return n; i = c.map(String).indexOf(String(n)); return i < 0 ? null : c[i]; }
  function byEventOutputPatch(M, keys, sys, n) {
    return (M.db['Event Files'] || []).filter(function (r) { return keys.indexOf(str(r['File Key'])) >= 0; })
      .map(function (r) { return { key: str(r['File Key']), Data: mediaOutputData(r.Data, sys, n), was: str(r.Data) }; })
      .filter(function (x) { return x.Data !== x.was; }).map(function (x) { return { key: x.key, Data: x.Data }; });
  }
  /** Q-108: a group rule plays on Output n of an NDI Playback Engine, at every game it reaches. → { ok, msg, patch, label, group }. */
  function byEventRuleOutput(M, id, sys, n) {
    var x = byEventRuleList(M).filter(function (r) { return r.id === str(id); })[0], v = mediaOutPick(M, sys, n);
    if (!x || v === null) return { ok: false, msg: 'That rule isn’t there any more.', patch: [] };
    return { ok: true, msg: '', patch: byEventOutputPatch(M, x.rows.map(function (r) { return str(r['File Key']); }), sys, v), label: x.label, group: x.group };
  }
  /** VIDEOS_1.md: how a video plays on an NDI Playback Engine, at this game (a group's video: this game's own copy). set: { end } or { sound }.
   * → as byEventOutput. */
  function byEventVideo(M, evKey, itemKey, set) {
    var G = byEventGame(M, evKey), here = G ? G.items.filter(function (x) { return x.key === str(itemKey); })[0] : null, out = { ok: false, msg: '', add: [], patch: [], label: here ? here.label : '' };
    if (!here || !here.video) { out.msg = 'That video isn’t on the game any more.'; return out; }
    if (Object.keys(set).every(function (k) { return here.video[k] === set[k]; })) { out.ok = true; return out; }
    if (here.rule) {
      byEventRuleOwn(G, here, here.picked ? here.on : null, out); out.own = out.ok;
      out.add.forEach(function (a) { a.data = videoPlayData(a.data, set); });
      return out;
    }
    out.ok = true; out.patch = byEventVideoPatch(M, here.keys, set);
    return out;
  }
  function byEventVideoPatch(M, keys, set) {
    return (M.db['Event Files'] || []).filter(function (r) { return keys.indexOf(str(r['File Key'])) >= 0; })
      .map(function (r) { return { key: str(r['File Key']), Data: videoPlayData(r.Data, set), was: str(r.Data) }; })
      .filter(function (x) { return x.Data !== x.was; }).map(function (x) { return { key: x.key, Data: x.Data }; });
  }
  /** The same for a group's video, at every game it reaches. → { ok, msg, patch, label, group }. */
  function byEventRuleVideo(M, id, set) {
    var x = byEventRuleList(M).filter(function (r) { return r.id === str(id); })[0]; if (!x) return { ok: false, msg: 'That rule isn’t there any more.', patch: [] };
    return { ok: true, msg: '', patch: byEventVideoPatch(M, x.rows.map(function (r) { return str(r['File Key']); }), set), label: x.label, group: x.group };
  }
  /** A copied row for a drop: eventFileRow's copy plus its picture details and Data (the Engine's lineage, and the systems). */
  function byEventNewRow(o) {
    var row = eventFileRow(o), from = o && o.from ? o.from : {};
    row.Data = str(o && o.data); if (str(from['Picture Info'])) row['Picture Info'] = str(from['Picture Info']);
    if (!str(row['Event Key']) && byEventRuleGroup(row)) row['Season From'] = '07-01';  // a rule row (no game) is never mistaken for a sponsor's loose ad (fileRule)
    return row;
  }
  /* ---- Q-073 part 6 (group rules): media dropped on a sport, a school's sport, or a school's boys or girls sport is a rule, like a recurring
   * button: Event Files rows of Kind Board with no Event Key, the group in Data (MEDIA_GROUP_KEY: { sport, school, gender, from }), one row per
   * file (each picture of a slideshow). It reaches every coming game that fits (from the day it was made; games added later too) and isn't a
   * game's own copy: a game that has the media itself gets nothing from it. Changing it on one game (off a system, onto another) makes that
   * game's own copy, so the rule stays for the others. Kind Board isn't a recurring file kind (fileRuleOk), so nothing but By event reads the
   * rows yet; the exchange part reads them with the plays lists. */
  var MEDIA_GROUP_KEY = 'piraiders.group';
  /** The group a rule row stands for, or null (a game's row, or no group in its Data). → { sport, school, gender, venue, from }.
   * Q-150 (his Dec 11 decision: drops follow the sort): an optional venue (blank: every venue, as every rule before); a venue alone (sport
   * blank) is every game there. */
  function byEventRuleGroup(r) {
    if (!r || str(r['Event Key']) || fileKind(r.Kind) !== 'Board') return null;
    var g = boardDataObj(r.Data)[MEDIA_GROUP_KEY]; if (!g || typeof g !== 'object' || (!str(g.sport) && !str(g.venue))) return null;
    var from = isDate(dayOf(str(g.from))) ? dayOf(str(g.from)) : dayOf(str(r['Added At']));  // bug-check: no day of its own: the row's, never every past game
    var out = { sport: str(g.sport), school: str(g.school), gender: str(g.gender), from: isDate(from) ? from : '9999-12-31' };
    if (str(g.venue)) out.venue = str(g.venue);  // Q-150: a rule made under Sort by venue (none: every venue, as before)
    return out;
  }
  /** A group's name on screen: "High Girls Soccer" (the school, boys or girls, the sport). Q-150: "Basketball at Montgomery Center" (a group
   * at one venue), or the venue alone ("Sample district Stadium"). */
  function byEventGroupName(g) {  // a "none" bubble reads Other, as it does on screen (verifier: never the same name as the any-gender rule)
    if (!g) return '';
    var other = g.school === BYEVENT_NONE || g.gender === BYEVENT_NONE;
    var name = [other ? 'Other' : '', g.school === BYEVENT_NONE ? '' : g.school, g.gender === BYEVENT_NONE ? '' : g.gender, g.sport].map(str).filter(Boolean).join(' ');
    var at = !str(g.venue) ? '' : g.venue === BYEVENT_NONE ? 'no venue' : str(g.venue);
    return at ? (name ? name + ' at ' + at : g.venue === BYEVENT_NONE ? 'Games at no venue' : at) : name;
  }
  /** A group part that means "games with none" (a blank bubble); blank means any. */
  var BYEVENT_NONE = '(none)';
  function byEventGroupPart(want, have) { return !str(want) || (want === BYEVENT_NONE ? !str(have) : norm(want) === norm(have)); }
  /** Its signature: two rules with the same one are the same group (Q-150: its venue too; blank for every rule before, so theirs is unchanged
   * but for the venue's empty part). */
  function byEventGroupSig(g) { return g ? [norm(g.sport), norm(g.school), norm(g.gender)].join('|') + (str(g.venue) ? '@' + norm(g.venue) : '') : ''; }
  /** The group a bubble of byEventTree stands for (its key), by the levels on the way down. → { sport, school, gender, venue, name } or null.
   * Q-150: under Sort by venue, a venue level sets the group's venue (a drop stays at that venue); a venue bubble alone is a group (every game
   * there); Not a sport is still no group. */
  function byEventGroupOf(tree, key) {
    key = str(key); var out = null, found = false;
    var walk = function (nodes, at) {
      (nodes || []).some(function (n) {
        var g = { sport: at.sport, school: at.school, gender: at.gender, venue: at.venue };
        // bug-check: a blank school or boys-or-girls bubble beside named ones is "none", never "any" (BYEVENT_NONE)
        if (n.level === 'sport' || n.level === 'type') g.sport = n.name; else if (n.level === 'school') g.school = n.name || BYEVENT_NONE; else if (n.level === 'gender') g.gender = n.name || BYEVENT_NONE;  // Q-075: 'other' is no group
        else if (n.level === 'venue') g.venue = str(n.venue) || BYEVENT_NONE;
        if (n.key === key) { found = true; out = n.level === 'other' ? null : g; return true; }
        return key.indexOf(n.key + '|') === 0 && walk(n.kids, g);
      });
      return found;
    };
    walk(tree, { sport: '', school: '', gender: '', venue: '' });
    if (!out || !(out.sport || out.venue)) return null;
    var g = { sport: out.sport, school: out.school, gender: out.gender };
    if (out.venue) g.venue = out.venue;  // Q-150: only under Sort by venue (a group under Sort by sport is as before)
    g.name = byEventGroupName(out);
    return g;
  }
  /** Rule a covers every game rule b does (the same sport; a's school and gender blank or b's). Q-150: a's venue blank or b's; a venue alone
   * covers every group at that venue. */
  function byEventGroupCovers(a, b) {
    return !!a && !!b && (!str(a.venue) || norm(a.venue) === norm(b.venue)) && (!str(a.sport) || norm(a.sport) === norm(b.sport)) &&
      (!str(a.school) || norm(a.school) === norm(b.school)) && (!str(a.gender) || norm(a.gender) === norm(b.gender));
  }
  /** Q-150 review: a rule is listed (with Stop) on a picked bubble's group: the same group, or, for a group at one venue (Sort by venue), the
   * same group at every venue (made under Sort by sport, or saved before 2.252.0), which reaches that bubble's games too. */
  function byEventRuleOnGroup(g, rg) {
    var same = function (a, b) { return byEventGroupCovers(a, b) && byEventGroupCovers(b, a); };
    if (!g || !rg) return false;
    if (same(g, rg)) return true;
    if (!str(g.venue) || str(rg.venue) || !str(g.sport)) return false;
    return same({ sport: g.sport, school: g.school, gender: g.gender }, rg);
  }
  /** A game fits a group: this school year's, coming (on or after the rule's day), a crew game we film at a place with playback systems, of its
   * sport, school and boys or girls. */
  function byEventGroupFits(M, g, ev, yr) {
    if (!g || !ev || byEventOld(M, ev) || ev.cancelled || !isDate(ev.date)) return false;  // Q-075: independent filming games and Unstaffed events too, as By event shows them
    if (yr && str(ev.row && ev.row['School Year']) && str(ev.row['School Year']) !== yr) return false;
    if (g.from && ev.date < g.from) return false;
    if (str(g.venue) && !byEventGroupPart(g.venue, eventPlace(M, ev).venue)) return false;  // Q-150: a rule made under Sort by venue stays at that venue (blank: every venue); review: by eventPlace, as its systems go
    if (!str(g.sport)) return byEventShows(M, ev, '', true);  // Q-150: a venue alone: every game there
    var s = byEventKind(ev), was = (str(g.gender) && g.gender !== BYEVENT_NONE ? g.gender + ' ' : '') + g.sport;
    // bug-check: a rule saved before Q-075 named the type its own way ("Girls Track" as Track, Girls; "Men's Basketball" whole): still its games
    if (!((norm(s.sport) === norm(g.sport) && byEventGroupPart(g.gender, s.gender)) || norm(was) === norm(ev.type))) return false;
    // Q-075: the bubble says the Schools list's name ("Wylie High"); a rule made before says the game's own words ("High")
    if (!byEventGroupPart(g.school, ev.home) && !(str(ev.home) && byEventGroupPart(g.school, byEventSchool(M, ev.home)))) return false;
    return byEventShows(M, ev, '', true);
  }
  /** Every rule: its rows grouped by group and button label (as boardWork groups a game's). → [{ id, group (with name), label, rows, files
   * (boardWork-like items), ids, kind, year }], by group then label. */
  function byEventRuleList(M) {
    var by = Object.create(null), out = [];
    (M.db['Event Files'] || []).forEach(function (r) {
      var g = byEventRuleGroup(r); if (!g) return;
      if (str(r['School Year']) && M.year && str(r['School Year']) !== str(M.year)) return;
      if (str(g.school) && g.school !== BYEVENT_NONE) g.school = byEventSchool(M, g.school);
      if (!str(g.gender)) { var sp = byEventSport(g.sport); if (sp.gender) { g.sport = sp.sport; g.gender = sp.gender; } }  // bug-check: a rule on "Men's Basketball" is Basketball's Boys  // Q-075: a rule saved on "High" is Wylie High's
      var label = str(r.Button) || str(r.Name), id = byEventGroupSig(g) + '#' + norm(label), x = by[id];
      if (!x) { x = by[id] = { id: id, group: Object.assign(g, { name: byEventGroupName(g) }), label: label, rows: [], files: [], year: str(r['School Year']) }; out.push(x); }
      x.rows.push(r);
      x.files.push({ key: str(r['File Key']), name: str(r.Name) || (str(r['Drive ID']) ? 'Drive file' : linkName(r.Link)), url: fileLink(r), driveId: str(r['Drive ID']), row: r, kind: 'Board' });
      if (g.from && (!x.group.from || g.from < x.group.from)) x.group.from = g.from;
    });
    out.forEach(function (x) {
      x.files.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }) || a.key.localeCompare(b.key); });
      x.ids = byEventIds(x); x.kind = mediaKindIn(M, x);
    });
    return out.sort(function (a, b) { return a.group.name.localeCompare(b.group.name) || a.label.localeCompare(b.label) || a.id.localeCompare(b.id); });
  }
  /** One game's media for By event: its own pieces, then the rules that reach it (a piece the game has, or another rule already gave, once). */
  function byEventItems(M, ev, rules) {
    var own = boardWork(M, ev).buttons.map(function (b) { return byEventItem(M, ev, b); }), out = own.slice(), got = {};
    rules = rules || byEventRuleList(M);
    // Q-150 review (#22): the narrowest rule wins a piece both carry (byEventRuleRank), as boardRuleTake gives it the name; listed in rules' order
    byEventRuleOrder(rules).forEach(function (x) {
      if (!byEventGroupFits(M, x.group, ev, x.year) || out.some(function (i) { return byEventShares(i.ids, x.ids); })) return;
      var b = { key: x.files[0].key, keys: x.rows.map(function (r) { return str(r['File Key']); }), label: x.label, files: x.files };
      var it = byEventItem(M, ev, b); it.key = 'rule:' + x.id; it.rule = { id: x.id, name: x.group.name }; it.rows = x.rows;
      out.push(it); got[x.id] = it;
    });
    return own.concat(rules.map(function (x) { return got[x.id]; }).filter(Boolean));
  }
  /** Q-150 review (#22): how narrow a rule's group is: a venue first (Sort by venue), then a sport, then a school, boys or girls. Of two rules
   * that reach one game with one name (or one piece), the narrower keeps it there, so "a different Hype at this venue" plays at that venue's
   * games and the every-venue one everywhere else. */
  function byEventRuleRank(g) {
    return !g ? 0 : (str(g.venue) ? 100 : 0) + (str(g.sport) ? 10 : 0) + (str(g.school) ? 1 : 0) + (str(g.gender) ? 1 : 0);
  }
  /** The rules narrowest first (byEventRuleRank), ties in their own order. */
  function byEventRuleOrder(rules) {
    return (rules || []).map(function (x, i) { return { x: x, i: i, r: byEventRuleRank(x.group) }; })
      .sort(function (a, b) { return b.r - a.r || a.i - b.i; }).map(function (o) { return o.x; });
  }
  /** Q-073 (last part): the group rules' media that reach a game (byEventItems' rule items: a game's own copy wins, two rules count once),
   * for the game's Board section. → [{ key, label, kind, group (its name), on: [system names it plays on] }], by group then label.
   * Review fix 2 (#8): a system is named only when it really gets the rule for this game (boardRuleGets: the exchanges' own decision). A rule
   * whose name the game's own media (or another rule) holds on every system it would play on is left off; any other rule shows, on no
   * playback system when none gets it (a Daktronics reading no list, say), so a rule is never hidden by a setup gap. */
  function boardRuleMedia(M, ev) {
    if (!M || !ev || !M.db) return [];
    var rules = byEventRuleList(M), gets = boardRuleGets(M, ev, rules), eng = null;
    return boardRuleTake(M, ev, rules, {}).map(function (t) {
      var i = t.item, why = i.on.map(function (k) { return gets(k, t.x); }), keys = i.on.filter(function (k, n) { return why[n] === true; });
      // Q-156 (2): no system here can play it: one media per name, by the Engine's rule (every own name), as the card and Stop count it
      // (byEventItemPlays)
      if (!i.on.length) {
        if (!eng) eng = boardRuleTake(M, ev, rules, byEventOwnNames(M, ev));
        if (eng.some(function (e) { return e.x.id === t.x.id && e.why; })) return null;
      }
      if (why.length && why.every(function (w) { return w === 'name'; })) return null;  // the game's own media, or another rule, has its name everywhere
      return { key: i.key, id: i.id, label: i.label, kind: i.kind, group: i.rule.name, on: keys.map(function (k) { var s = M.boardByKey ? M.boardByKey[k] : null; return s ? str(s.name) : ''; }).filter(Boolean) };
    }).filter(Boolean);
  }
  /** Review fix 2 (#8): the one decision the courier list (courierBoardList), the Engine catalog (engineSelections) and the Board line make
   * about the group rules that reach a game: which rule keeps a name. own: { <normalized label>: anything } the game's own media names that
   * count where it is asked (the Engine: every own name; a courier list: the own media on that list, courierOwnNames). A rule whose name is
   * one of those is out ('own'); of two rules with one name (case and spacing aside) the first (byEventItems' order) keeps it, the next is
   * out ('rule'). rules: byEventRuleList's (null: all). → [{ x (the rule), item (byEventItems'), norm (its normalized label), why ('', 'own' or
   * 'rule') }]. */
  function boardRuleTake(M, ev, rules, own) {
    rules = rules || byEventRuleList(M);
    var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }, taken = {};
    var list = byEventItems(M, ev, rules).map(function (it) {
      var x = it.rule ? rules.filter(function (r) { return r.id === it.rule.id; })[0] : null; if (!x) return null;
      return { x: x, item: it, norm: norm(x.label), why: '' };
    }).filter(Boolean);
    // Q-150 review (#22): the narrowest rule keeps a name (a venue's over every venue's, a school's over every school's), ties in list order
    byEventRuleOrder(list.map(function (t) { return { group: t.x.group, t: t }; })).forEach(function (o) {
      var t = o.t, k = t.norm; t.why = !k ? '' : has(own, k) ? 'own' : has(taken, k) ? 'rule' : '';
      if (k && !t.why) taken[k] = 1;
    });
    return list;
  }
  /** Review fix 2 (#8): does system key really get rule x for this game? → gets(key, x): true, 'name' (kept off by boardRuleTake: the game's
   * own media or another rule holds its name there) or false (any other reason). An NDI Playback Engine: the catalog keeps the rule
   * (boardRuleTake with every own name, as engineSelections). A Daktronics Playback: the list it reads for this game (courierDakList) has the
   * system among its readers (courierDakHere) and keeps the rule (one file, no slideshow; boardRuleTake with the own media on that list, as
   * courierBoardList). A Switcher or Replay is loaded by hand: yes. The caller passes only systems the rule plays on (mediaPlaysOn). */
  function boardRuleGets(M, ev, rules) {
    var eng = null, engOwn = null, lists = {}, ownAt = {}, ok = function (takes, x) { var t = takes.filter(function (y) { return y.x.id === x.id; })[0]; return !t ? false : t.why ? 'name' : true; };
    var gets = function (key, x) {
      var s = M.boardByKey ? M.boardByKey[key] : null, kind = s ? boardKindOf(s.kind) : '';
      if (kind === ENGINE_SYSTEM_KIND) {
        if (!eng) { engOwn = byEventOwnNames(M, ev); eng = boardRuleTake(M, ev, rules, engOwn); }
        ownAt[key] = engOwn;
        return ok(eng, x);
      }
      if (kind !== 'Daktronics Playback') return true;
      if (x.files.length !== 1 || boardSlideshow({ files: x.files })) return false;
      var L = courierDakList(M, key, eventPlaysOn(M, ev), norm(eventPlace(M, ev).venue)); if (!L) return false;
      if (!lists[L]) {
        var here = courierDakHere(M, L, courierDakKeys(M, L), ev), own = here.length ? courierOwnNames(courierOwnGroups(M, ev, L, true, here)) : {};
        lists[L] = { here: here, own: own, takes: here.length ? boardRuleTake(M, ev, rules, own) : [] };
      }
      if (lists[L].here.indexOf(key) < 0) return false;
      ownAt[key] = lists[L].own;
      return ok(lists[L].takes, x);
    };
    /** Finish 2 of #22: the own names that system key's decision was asked with (after gets(key, x) answered for it; null before, or for a
     * system loaded by hand), so a rule kept off by 'name' can be told apart: the game's own media there, or another rule. */
    gets.ownAt = function (key) { return ownAt[key] || null; };
    return gets;
  }
  /** Finish 2 of #22: which pieces of a game's media (byEventItems') play there, per playback system, as the Board line decides (boardRuleGets,
   * the exchanges' own rule): an own piece on the systems it plays on (mediaPlaysOn); a rule on each of its systems but those that leave it
   * off for its name ('name': the game's own media there, or another rule). A system that can't take it for a setup reason (a Daktronics that
   * reads no list) keeps it as the Board line keeps it on the game; the Health check names that gap. A piece no system at the game could carry
   * by default (no system of its kind with a courier, nothing dragged) is kept on the game: an own piece counts, a rule when boardRuleTake
   * (every own name, as the Engine asks it) keeps it. A piece he took off every system plays nowhere. → { items, gets (boardRuleGets', made
   * once), on(item) → [its system keys], plays(item) → bool, ruleOf(item) → the rule or null }. */
  function byEventItemPlays(M, ev, rules) {
    rules = rules || byEventRuleList(M);
    var items = byEventItems(M, ev, rules), gets = null, eng = null;
    var ruleOf = function (it) { return it.rule ? rules.filter(function (r) { return r.id === it.rule.id; })[0] || null : null; };
    var out = { items: items, ruleOf: ruleOf, gets: function () { return gets || (gets = boardRuleGets(M, ev, rules)); } };
    out.on = function (it) { var x = ruleOf(it); return it.on.filter(function (k) { return !x || out.gets()(k, x) !== 'name'; }); };
    out.plays = function (it) {
      var x = ruleOf(it);
      if (it.on.length) return out.on(it).length > 0;
      if (it.picked) return false;
      if (!x) return true;
      if (!eng) eng = boardRuleTake(M, ev, rules, byEventOwnNames(M, ev));
      return eng.some(function (t) { return t.x.id === x.id && !t.why; });
    };
    return out;
  }
  /** Every name (normalized label) the game's own Board media holds: the Engine catalog's own names for boardRuleTake (engineSelections), and
   * the Stop list's counts (byEventRules, Q-150 review 3 of #22). → { <name>: 1 }. */
  function byEventOwnNames(M, ev) {
    var names = {}; eventFiles(M, ev).forEach(function (f) { var k = f.kind === 'Board' ? norm(str(f.row.Button) || f.name) : ''; if (k) names[k] = 1; }); return names;
  }
  /* Q-073 part 8 (moved here in review fix 2 of #8, unchanged): which courier list a Daktronics system reads for a game, and the game's own
   * media on it. In the page as well as on the server, because the Board line (boardRuleGets) asks them as the courier list does. */
  /** Q-073 part 8: the Daktronics Playback systems (active) whose Serves tick this scoreboard: the machines that read its courier list; for a
   * Daktronics with a list of its own, itself. → [keys]. */
  function courierDakKeys(M, boardKey) {
    return (M.boards || []).filter(function (b) { return b.active !== false && boardKindOf(b.kind) === 'Daktronics Playback' && (b.key === str(boardKey) ? boardDakList(M, b) : boardServes(M, b.key).indexOf(str(boardKey)) >= 0); })
      .map(function (b) { return b.key; });
  }
  /** Q-073 part 8 (review fix 2): any Daktronics Playback row, on or off, ticks this scoreboard in its Serves. Turning the only one off must not
   * bring back the old rule (every still and video on its games), or media he dragged onto the Engine only would reach the courier still
   * reading this list. Only a scoreboard no Daktronics row serves at all keeps the old rule. */
  function courierDakAny(M, boardKey) {
    return (M.boards || []).some(function (b) { return boardKindOf(b.kind) === 'Daktronics Playback' && boardServes(M, b.key).indexOf(str(boardKey)) >= 0; });
  }
  /** Q-073 part 8: the one list a Daktronics system at a game reads that game's media from: the game's own scoreboard when the
   * system serves it, else the lowest-keyed active scoreboard at the game's place that it serves, else (review fix 3) the lowest-keyed one
   * with no Venue, else the lowest-keyed one it serves at all, else its own (it serves no active scoreboard). The system is at
   * the game's place (eventSystems), so a scoreboard it serves with no Venue, or elsewhere, is still a list its courier reads: media that plays
   * on it is never lost without a `left` entry. One list per system per game, so a system serving two scoreboards never gets a game twice
   * (bug-check), and each Daktronics at a venue gets what plays on it. */
  function courierDakList(M, sysKey, on, place) {
    var act = function (k) { var b = M.boardByKey ? M.boardByKey[k] : null; return !!b && b.active !== false; }, served = boardServes(M, sysKey).filter(act).sort();
    if (on && served.indexOf(on) >= 0) return on;
    var at = function (v) { return served.filter(function (k) { return norm(M.boardByKey[k].venue) === v; })[0]; };
    return at(place) || at('') || served[0] || (act(sysKey) ? str(sysKey) : '');
  }
  /** Q-073 part 8 (review fix): the game's Daktronics systems that read this scoreboard's list for it (dak: courierDakKeys' for this board). → [keys]. */
  function courierDakHere(M, boardKey, dak, ev) {
    if (!dak.length) return [];
    var on = eventPlaysOn(M, ev), place = norm(eventPlace(M, ev).venue);
    return eventSystems(M, ev).filter(function (s) { return dak.indexOf(s.key) >= 0 && courierDakList(M, s.key, on, place) === boardKey; })
      .map(function (s) { return s.key; });
  }
  /** Q-073 part 8: an event's media can reach this scoreboard's list: it plays on the board (eventPlaysOn), or a Daktronics system at the
   * game reads this list for it (courierDakHere). Two Daktronics at one venue each serving its own scoreboard: the game reaches both lists. */
  function courierEventHere(M, boardKey, dak, ev) {
    return eventPlaysOn(M, ev) === boardKey || courierDakHere(M, boardKey, dak, ev).length > 0;
  }
  /** Q-073 part 8: does this media play on a Daktronics system reading this scoreboard's list (boardKey) at this game? What he dragged wins;
   * with nothing dragged, the defaults by kind (mediaPlaysOn), or, on the board's own game, every piece as before. No Daktronics row, on or
   * off, serves the board (dakAny false): own games only, whatever he dragged. here: courierDakHere's. */
  function courierPlaysHere(M, ev, files, here, boardKey, dakAny) {
    var own = eventPlaysOn(M, ev) === boardKey; if (!dakAny) return own;
    var r = mediaPlaysOn(M, ev, { files: files }), hit = r.keys.some(function (k) { return here.indexOf(k) >= 0; });
    return r.picked ? hit : own || hit;
  }
  /** P2: a game's own Board media for one scoreboard's list, grouped by label (Button, else Name; normalized, else the File Key). Each group:
   * { label, files, slideshow ('several', 'deck' or ''), here (on this list: one file, no slideshow, courierPlaysHere) }. → { groups, order }.
   * Review fix 2 (#8): the courier list and the Board line both read it, so they agree which own media holds a name on the list. */
  function courierOwnGroups(M, ev, boardKey, dakAny, here) {
    var groups = {}, order = [];
    eventFiles(M, ev).filter(function (f) { return f.kind === 'Board'; }).forEach(function (f) {
      var label = str(f.row.Button) || f.name, k = norm(label) || f.key;
      if (!groups[k]) { groups[k] = { label: label, files: [] }; order.push(k); }
      groups[k].files.push(f);
    });
    order.forEach(function (k) {
      var g = groups[k];
      g.slideshow = g.files.length > 1 ? 'several' : boardSlideshow({ files: g.files }) ? 'deck' : '';
      g.here = !g.slideshow && courierPlaysHere(M, ev, g.files, here, boardKey, dakAny);
    });
    return { groups: groups, order: order };
  }
  /** Review fix 2 (#8): the names (normalized labels) courierOwnGroups' media holds on the list: only media on it can clash with a rule's. */
  function courierOwnNames(own) {
    var out = {}; own.order.forEach(function (k) { var g = own.groups[k]; if (g.here && norm(g.label)) out[norm(g.label)] = 1; }); return out;
  }
  /** The rules for the screen: each with how many games it reaches now (coming games of its group that don't have the media themselves). */
  function byEventRules(M) {
    var rules = byEventRuleList(M), evs = byEventPool(M).filter(function (ev) { return ev.date >= dayOf(M.now); });
    // Q-150 review (#22): a game where a narrower rule with its name (or its piece) plays instead isn't counted (boardRuleTake's decision)
    var plays = {}, outs = {}, autos = {};
    // Q-150 review 3 (#22): nor one where the game's own media has its name (another piece): the courier and the Engine say 'own' there.
    // Finish 2 of #22: asked per playback system as the Board line, the courier lists and the Engine decide (byEventItemPlays): a game where
    // the rule plays on any of its systems counts, one where every system leaves it off doesn't
    if (rules.length) evs.forEach(function (ev) {
      var P = byEventItemPlays(M, ev, rules);
      P.items.forEach(function (it) { if (!it.rule || !P.plays(it)) return;
        plays[it.rule.id] = (plays[it.rule.id] || 0) + 1;
        P.on(it).forEach(function (k) { if (it.outputs[k]) (outs[it.rule.id] = outs[it.rule.id] || {})[k] = it.outputs[k]; if (it.auto[k]) (autos[it.rule.id] = autos[it.rule.id] || {})[k] = 1; });  // Q-108
      });
    });
    return rules.map(function (x) {
      var n = plays[x.id] || 0;
      return { id: x.id, label: x.label, kind: x.kind, group: x.group, games: n, outputs: outs[x.id] || {}, auto: autos[x.id] || {}, video: x.kind === 'video' ? videoPlayOf(x.files) : null, keys: x.rows.map(function (r) { return str(r['File Key']); }) };
    });
  }
  /** Q-106 (his Dec 11 choice: a tick list at year start): this school year's group media for Start the next school year, each with its
   * group's name, its media name and the playback systems it played on this year (names, the mockup's order; none when no game got it). The
   * ticks are the page's and start blank. → [{ id, group (its name), label, kind, systems: [names], keys (its File Keys), rows }]. */
  function rolloverGroupMedia(M) {
    var pool = byEventPool(M), rank = function (b) { var i = PLAYBACK_ORDER.indexOf(boardKindOf(b.kind)); return i < 0 ? 9 : i; };
    return byEventRuleList(M).map(function (x) {
      var on = Object.create(null);
      pool.forEach(function (ev) { byEventItems(M, ev, [x]).forEach(function (i) { if (i.rule && i.rule.id === x.id) i.on.forEach(function (k) { on[k] = 1; }); }); });
      var systems = Object.keys(on).map(function (k) { return M.boardByKey ? M.boardByKey[k] : null; }).filter(Boolean)
        .sort(function (a, b) { return rank(a) - rank(b) || str(a.name).localeCompare(str(b.name)) || a.key.localeCompare(b.key); });
      return { id: x.id, group: x.group.name, label: x.label, kind: x.kind, systems: systems.map(function (b) { return str(b.name); }), keys: x.rows.map(function (r) { return str(r['File Key']); }), rows: x.rows };
    });
  }
  /** Q-106 (review fix 2 of #16): the Group media line's count, for n ticked (n of 0: the "nothing carries" words) and next year's name:
   * "1 media will keep playing at 2027-2028 games in its group." / "2 media will keep playing at 2027-2028 games in their groups." */
  function rolloverGroupWords(n, to) {
    if (!n) return 'Nothing carries over: next year’s games start with no group media.';
    return plural(n, 'media', 'media') + ' will keep playing at ' + str(to) + ' games in ' + (n === 1 ? 'its group.' : 'their groups.');
  }
  /** A rule row's Data: the copy's (no lineage, no systems) with the group. */
  function byEventRuleData(data, g, now) {
    var o = boardDataObj(byEventCopyData(data)); o[MEDIA_GROUP_KEY] = { sport: str(g.sport), school: str(g.school), gender: str(g.gender), from: dayOf(now) };
    if (str(g.venue)) o[MEDIA_GROUP_KEY].venue = str(g.venue);  // Q-150: a drop under Sort by venue stays at that venue (no venue: every venue, as before)
    return JSON.stringify(o);
  }
  /** What dropping media (a byEventMedia entry) on a group's bubble does: a new rule for its coming games, unless a rule for that media covers
   * the group already (the same group, or a broader one). → { ok, msg, already, add: [{ from, data }] (rule rows: no game), label, group,
   * games (coming games in the group), had (of them, ones that have it already) }. */
  function byEventGroupDrop(M, g, media) {
    var out = byEventGroupDropBoard(M, g, media), today = dayOf(M.now);
    var games = out.pool || (out.already ? byEventPool(M).filter(function (ev) { return byEventGroupFits(M, Object.assign({}, g, { from: today }), ev, str(M.year)); }) : []);
    return byEventAdMark(M, out, media, games.map(function (ev) { return ev.key; }));
  }
  function byEventGroupDropBoard(M, g, media) {
    var out = { ok: false, msg: '', add: [], already: false, label: str(media && media.label), group: g, games: 0, had: 0 };
    if (!g || (!str(g.sport) && !str(g.venue))) { out.msg = 'That group isn’t there any more.'; return out; }  // Q-150: a venue alone is a group
    var src = byEventSource(M, media);
    if (!src) { out.msg = 'That media isn’t on its game any more.'; return out; }
    var ids = media.ids || byEventIds(src), name = g.name || byEventGroupName(g), rules = byEventRuleList(M);
    var cover = rules.filter(function (x) { return byEventShares(x.ids, ids) && byEventGroupCovers(x.group, g); })[0];
    if (cover) { out.ok = true; out.already = true; out.msg = out.label + ' is already on every ' + cover.group.name + ' game. Nothing changed.'; return out; }
    var clash = rules.filter(function (x) { return byEventGroupSig(x.group) === byEventGroupSig(g) && norm(x.label) === norm(out.label); })[0];
    if (clash) { out.msg = name + ' already has other media called ' + clash.label + '. Rename one of them first. Nothing changed.'; return out; }
    var today = dayOf(M.now), games = byEventPool(M).filter(function (ev) { return byEventGroupFits(M, Object.assign({}, g, { from: today }), ev, str(M.year)); });
    // Q-150 review (#22): another rule with this name that reaches some of these games just as narrow (neither wins by rank) is refused, so what
    // he is told is what plays (a narrower one keeps the name there: byEventDropAfter counts it)
    var rank = byEventRuleRank(g), L = norm(out.label), named = rules.filter(function (x) { return L && norm(x.label) === L && !byEventShares(x.ids, ids); }), tie = null;
    games.forEach(function (ev) {
      if (!tie) tie = named.filter(function (x) { return byEventGroupFits(M, x.group, ev, x.year) && byEventRuleRank(x.group) === rank; })[0] || null;
    });
    if (tie) { out.msg = 'Some ' + name + ' games already get other media called ' + tie.label + ' (Every ' + tie.group.name + ' game). Rename one of them first. Nothing changed.'; return out; }
    // Q-156 (1): no coming game shared, yet the groups can share one added later (Boys Basketball and Wylie High Basketball): list order would
    // pick the Hype there, so it is refused too
    var cross = named.filter(function (x) { return byEventRuleRank(x.group) === rank && byEventGroupMeets(x.group, g); })[0];
    if (cross) { out.msg = name + ' games can also be ' + cross.group.name + ' games, which get other media called ' + cross.label + '. Rename one of them first. Nothing changed.'; return out; }
    var once = {};
    out.add = src.files.filter(function (f) { var k = fileIdentity(f.row); if (once[k]) return false; once[k] = 1; return true; })
      .map(function (f) { return { from: f.row, kind: 'Board', data: byEventRuleData(f.row.Data, g, M.now) }; });
    // Finish of #22 (finding 1): what each coming game ends up with is boardRuleTake's own decision, asked on the rules before and with the new
    // rule added (byEventDropAfter), so the card counts what will play, never a guess from the groups alone
    var A = byEventDropAfter(M, games, rules, out.add, ids, L);
    out.all = games.length; out.own = A.own; out.kept = A.kept; out.instead = A.instead; out.pool = A.pool; out.had = A.had; out.mixed = A.mixed; out.on = A.on;
    // Finish 2 of #22: the narrower rules with this name (another picture) that reach some of the group: they keep the name at games added later
    // too, so "added later" is promised only for the rest of the group (byEventLaterWords)
    out.narrower = named.filter(function (x) { return byEventRuleRank(x.group) > rank && byEventGroupMeets(x.group, g); });
    var kind = media.kind || mediaKindOf(src), systems = byEventSystemsFor(M, A.pool.map(function (ev) { return ev.key; }));
    if (systems.length && !systems.some(function (x) { return systemCanPlay(x, kind); })) { out.msg = 'No playback system at ' + name + ' games can play ' + (BYEVENT_KIND_WORDS[kind] || 'that') + '. Nothing changed.'; return out; }  // bug-check: as a drop on one system refuses
    out.games = A.pool.length;
    out.ok = true;
    return out;
  }
  /** Finish 2 of #22: two groups can share a game: no part (venue, sport, school, boys or girls) that both name differs. */
  function byEventGroupMeets(a, b) {
    var part = function (k) { return !str(a[k]) || !str(b[k]) || norm(a[k]) === norm(b[k]); };
    return !!a && !!b && part('venue') && part('sport') && part('school') && part('gender');
  }
  /** Finish of #22 (finding 1), per playback system since its Finish 2: a group drop's coming games as they will be after the save, on the
   * rules before and with the new rule's rows (add: byEventGroupDrop's) added, as the Board line, the courier lists and the Engine decide
   * (byEventItemPlays). A game is in the pool when the picture (ids) plays there after on any of its systems (the new rule, the game's own
   * media or another rule); had: of those, ones where it played on a system before. A game left out where every system it would play on leaves
   * it off for its name is kept by the game's own media of that name on each (own), by the rule holding the name L on each (kept), or by both
   * (mixed). instead: the rules (another picture) that played there before and on no system after. on: the systems the picture plays on
   * after, at the pool's games. → { pool: [events], had, own, kept: [{ x, n }], instead: [{ x, n }], mixed, on: [system keys] }. */
  function byEventDropAfter(M, games, rules, add, ids, L) {
    var rows = (add || []).map(function (a, i) {
      return byEventNewRow({ key: '(drop ' + i + ')', year: str(M.year), event: '', kind: 'Board', name: str(a.from.Name), link: str(a.from.Link), driveId: str(a.from['Drive ID']), now: M.now, from: a.from, data: a.data });
    });
    var keys = rows.map(function (r) { return r['File Key']; });
    var M2 = Object.assign({}, M, { db: Object.assign({}, M.db, { 'Event Files': (M.db['Event Files'] || []).concat(rows) }) });
    var rules2 = byEventRuleList(M2), mine = rules2.filter(function (x) { return x.rows.some(function (r) { return keys.indexOf(str(r['File Key'])) >= 0; }); })[0];
    var tally = function (list, x) { var t = list.filter(function (k) { return k.x.id === x.id; })[0]; if (t) t.n++; else list.push({ x: x, n: 1 }); };
    var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
    var out = { pool: [], had: 0, own: 0, kept: [], instead: [], mixed: 0, on: [] };
    games.forEach(function (ev) {
      // Finish 2 of #22: per playback system (byEventItemPlays, the Board line's rule), so a game counts as getting it when it plays on any of
      // its systems, and "already has it" only where that picture really plays on one
      var B = byEventItemPlays(M, ev, rules), A = byEventItemPlays(M2, ev, rules2);
      var on = function (P) { return P.items.some(function (it) { return byEventShares(it.ids, ids) && P.plays(it); }); };
      B.items.forEach(function (it) {  // another picture's rule that played here and plays on no system after (the new rule took its name, or its piece's place)
        if (!it.rule || byEventShares(it.ids, ids) || !B.plays(it)) return;
        var a = A.items.filter(function (y) { return y.rule && y.rule.id === it.rule.id; })[0];
        if (!a || !A.plays(a)) tally(out.instead, B.ruleOf(it));
      });
      if (on(A)) {
        out.pool.push(ev); if (on(B)) out.had++;
        A.items.forEach(function (it) { if (byEventShares(it.ids, ids)) A.on(it).forEach(function (k) { if (out.on.indexOf(k) < 0) out.on.push(k); }); });
        return;
      }
      var it = mine ? A.items.filter(function (y) { return y.rule && y.rule.id === mine.id; })[0] : null, x = mine;
      // Q-156 (3): a narrower rule carrying the same picture under the same name took the piece here: its reason is the game's
      if (mine && !it) { it = A.items.filter(function (y) { return y.rule && byEventShares(y.ids, ids); })[0] || null; x = it ? A.ruleOf(it) : null; }
      if (!L || !it || !x || norm(x.label) !== L) return;
      var holder = boardRuleTake(M2, ev, rules2, {}).filter(function (t) { return t.norm === L && !t.why && t.x.id !== x.id; })[0] || null;
      if (!it.on.length) {  // no system at the game could carry it: the Engine's own names decide, as the Board line keeps it on the game
        if (has(byEventOwnNames(M2, ev), L)) out.own++; else if (holder) tally(out.kept, holder.x);
        return;
      }
      var gets = A.gets(), why = it.on.map(function (k) { return gets(k, x); });
      if (!why.every(function (w) { return w === 'name'; })) return;  // left out, yet no name keeps it off everywhere: no reason to give
      var by = it.on.map(function (k) { return has(gets.ownAt(k), L) ? 'own' : 'rule'; });
      if (by.every(function (w) { return w === 'own'; })) out.own++;
      else if (holder && by.every(function (w) { return w === 'rule'; })) tally(out.kept, holder.x);
      else out.mixed++;  // its own media on one system, another rule on another
    });
    return out;
  }
  /** Stopping a rule: its rows go; the games' own copies stay. → { ok, msg, remove: [File Keys], label, group }. */
  function byEventRuleStop(M, id) {
    var x = byEventRuleList(M).filter(function (r) { return r.id === str(id); })[0];
    if (!x) return { ok: false, msg: 'That rule isn’t there any more.', remove: [] };
    return { ok: true, msg: '', remove: x.rows.map(function (r) { return str(r['File Key']); }), label: x.label, group: x.group };
  }
  /** A game's own copy of a rule's media (here: its byEventItems item), playing on these systems; the rule stays for the other games. Another
   * piece of the same name on the game would join it (boardWork groups by name): refused. out: the plan so far. */
  function byEventRuleOwn(G, here, plays, out) {
    var clash = G.items.filter(function (x) { return x !== here && !x.rule && norm(x.label) === norm(here.label); })[0];
    if (clash) { out.ok = false; out.msg = 'This game already has other media called ' + clash.label + '. Rename one of them first. Nothing changed.'; return out; }
    var once = {};
    out.ok = true; out.patch = [];
    out.add = (here.rows || []).filter(function (r) { var k = fileIdentity(r); if (once[k]) return false; once[k] = 1; return true; })
      .map(function (r) {  // Q-108: the copy plays on the outputs it played on by the rule
        var d = mediaPlaysData(byEventCopyData(r.Data), plays), o = mediaOutputsKept(r.Data); Object.keys(o).forEach(function (k) { d = mediaOutputData(d, k, o[k]); });
        return { from: r, data: d };
      });
    return out;
  }
  /* ---- Q-074 (his Dec 3 approval of the mockup's Playback Systems view): a top-level screen of venues, each venue's playback systems, a
   * system's game days and what is ready to play there, and a game's systems side by side (By event's game, byEventGame). The page draws
   * these; drops reuse byEventDrop, so both screens place media by one rule. */
  var PLAYBACK_ORDER = ['NDI Playback Engine', 'Daktronics Playback', 'Switcher', 'Replay'];  // the mockup's order, left to right
  /** The venues with an active playback system, each with its systems (the mockup's order, then name) and the home schools of this year's
   * games there (for its line's colours: two schools shade from one to the other). Most systems first, then by name.
   * → [{ key (normalized venue), name, systems: [board objects], schools: [school names] }]. */
  function playbackVenues(M) {
    var by = Object.create(null), out = [];
    (M && M.boards || []).filter(function (b) { return b.active && boardIsMachine(b); }).forEach(function (b) {
      var names = norm(b.venue) ? [str(b.venue)] : (b.serves || []).map(function (k) { var s = M.boardByKey ? M.boardByKey[k] : null; return s ? str(s.venue) : ''; }).filter(function (v) { return !!norm(v); });
      names.forEach(function (v) {
        var k = norm(v); if (!by[k]) { by[k] = { key: k, name: v, systems: [], schools: [] }; out.push(by[k]); }
        if (by[k].systems.indexOf(b) < 0) by[k].systems.push(b);
      });
    });
    var rank = function (b) { var i = PLAYBACK_ORDER.indexOf(boardKindOf(b.kind)); return i < 0 ? 9 : i; };
    out.forEach(function (v) { v.systems.sort(function (a, b) { return rank(a) - rank(b) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); }); });
    (M && M.events || []).filter(function (ev) { return !byEventOld(M, ev) && !ev.cancelled && !ev.independent && isDate(ev.date) && str(ev.home); }).forEach(function (ev) {
      var at = Object.create(null); eventSystems(M, ev).forEach(function (s) { systemVenues(M, s).forEach(function (k) { at[k] = 1; }); });
      out.forEach(function (v) { if (at[v.key] && v.schools.indexOf(str(ev.home)) < 0) v.schools.push(str(ev.home)); });
    });
    out.forEach(function (v) { v.schools.sort(); });
    return out.sort(function (a, b) { return b.systems.length - a.systems.length || a.name.localeCompare(b.name); });
  }
  /** A system's game days: this year's games that play on it (byEventGames' games whose venue has it), each with the media on this system.
   * → { coming: [{ key, date, name, media: [byEventItem items on it] }], past: [same, newest first] }. */
  function playbackGameDays(M, key) {
    var out = { coming: [], past: [] }, rules = byEventRuleList(M);
    byEventGames(M, { past: true }).forEach(function (g) {
      var ev = M.eventByKey[g.key]; if (!eventSystems(M, ev).some(function (s) { return s.key === str(key); })) return;
      var x = { key: g.key, date: g.date, name: g.name, media: byEventItems(M, ev, rules).filter(function (i) { return i.on.indexOf(str(key)) >= 0; }) };
      (g.past ? out.past : out.coming).push(x);
    });
    out.past.reverse();
    return out;
  }
  /** Q-150 (his Dec 11 design): a system's Ready to play here: each piece of media on its coming games once (not once per game), in the order
   * it first plays, with the Library's season dots: one per coming game at the system (date order), on where the media plays, in the game's
   * home school's first colour. D: playbackGameDays(M, key), when the caller has it. → [{ id, label, kind, n, on, of, dots: [{ key, date,
   * name, on, color }] }]. */
  function playbackReady(M, key, D) {
    D = D || playbackGameDays(M, key);
    var out = [];
    var color = function (g) { var ev = M.eventByKey[g.key], s = ev && str(ev.home) && M.schools && M.schools.length ? schoolFor(M, ev.home) : null; return s && s.primary ? str(s.primary) : ''; };
    // Q-150 review (#22): one piece is one row however each game holds it (a deck slideshow on its game, its copy on another from its files):
    // matched as the Library matches media (byEventShares over byEventIds), not by the item's id
    var idsOf = function (x) { return x.ids && x.ids.length ? x.ids : [x.id || x.key]; };
    var rowOf = function (x) { var ids = idsOf(x); return out.filter(function (r) { return byEventShares(r.ids, ids); })[0] || null; };
    D.coming.forEach(function (g) { g.media.forEach(function (x) {
      var r = rowOf(x);
      if (r) { idsOf(x).forEach(function (i) { if (r.ids.indexOf(i) < 0) r.ids.push(i); }); return; }
      out.push({ id: x.id || x.key, ids: idsOf(x).slice(), label: x.label, kind: x.kind, n: x.n, on: 0, of: D.coming.length, dots: [] });
    }); });
    D.coming.forEach(function (g) {
      var c = color(g);
      out.forEach(function (r) { var on = g.media.some(function (x) { return byEventShares(r.ids, idsOf(x)); }); if (on) r.on++; r.dots.push({ key: g.key, date: g.date, name: g.name, on: on, color: c }); });
    });
    return out;
  }
  /* ---- Q-172 step 2: what a playback system has to load (the Media Router's To load part): each scoreboard's sport sets and its coming games'
   * own media. The ticks are the same ones everywhere (Board Buttons › Loaded For, Event Files › On Board). */
  /** The systems that load a scoreboard: the Daktronics Playbacks that cover it; the NDI Playback Engines only when no Daktronics does; never a
   * Switcher or Replay; a Daktronics Playback with a list of its own loads itself. A system covers the scoreboards it Serves; one that serves none covers those at its own Venue (after one that says so). */
  function playbackLoaders(M, boardKey) {
    var bd = M && M.boardByKey ? M.boardByKey[str(boardKey)] : null; if (!bd || !bd.active || !boardIsDisplay(M, bd)) return [];
    if (bd.kind !== 'Board') return [bd];  // a Daktronics with its own list loads its own
    var pick = function (kind) {
      var on = M.boards.filter(function (b) { return b.active && boardKindOf(b.kind) === kind; });
      var said = on.filter(function (b) { return boardServes(M, b.key).indexOf(bd.key) >= 0; });
      return said.length ? said : on.filter(function (b) { return !boardServes(M, b.key).length && !!norm(b.venue) && norm(b.venue) === norm(bd.venue); });
    };
    var dak = pick('Daktronics Playback'); return dak.length ? dak : pick('NDI Playback Engine');
  }
  /** The row a game's own media is loaded for: the playback system it is pinned to (a Switcher or Replay: null, loaded by hand), else its scoreboard. */
  function playbackLoadPlace(M, ev) {
    var own = ev && ev.boardKey && M.boardByKey ? M.boardByKey[ev.boardKey] : null;
    if (own && own.active && boardIsMachine(own)) return boardHasCourier(own) ? own : null;  // one no longer in use is no pin
    return schoolBoardOf(M, ev);
  }
  /** A game Hide past games hides. An Unstaffed event with no date yet is still to come. */
  function playbackPast(ev, today) { return isDate(ev.date) && ev.date < dayOf(today); }
  /** boardWork cut to the media this system loads: what he dragged wins; with nothing dragged, every still and video for a Daktronics, what it can
   * play for an Engine. A slideshow is never loaded by hand. board is the row it is loaded for, picked on the event or not; other: how many
   * pieces play elsewhere; own: how many pieces the game has, slideshows too. null when this system doesn't load the game. Q-172 step 5: key ''
   * is no system: a game at a scoreboard no playback system loads (loaded by hand). */
  function playbackLoadWork(M, ev, key) {
    var sys = M && M.boardByKey ? M.boardByKey[str(key)] : null, at = ev ? playbackLoadPlace(M, ev) : null, hand = key === '';
    if (!at || (hand ? at.kind !== 'Board' || playbackLoaders(M, at.key).length : !sys || !sys.active || (at !== sys && playbackLoaders(M, at.key).indexOf(sys) < 0))) return null;
    var w = boardWorkSized(M, ev), all = w.buttons.filter(function (b) { return !b.slideshow; }), here = all.filter(function (b) {
      var p = mediaPlaysOn(M, ev, b);
      return p.picked ? !hand && p.keys.indexOf(sys.key) >= 0 : hand || boardKindOf(sys.kind) === 'Daktronics Playback' || systemCanPlay(sys, p.kind);
    });
    var left = here.filter(function (b) { return !b.onBoard; }).length;
    return Object.assign({}, w, { board: at, buttons: here, dak: here.length, left: left, loaded: w.ticked || (here.length > 0 && !left), other: all.length - here.length, own: w.buttons.length,
      fix: here.filter(function (b) { return b.check.fix > 0; }).length });
  }
  /** A system's To load part, by scoreboard: [{ board, sets (boardSports' entries with home games to come), games: [{ ev, work, status }] (coming,
   * with media of their own or board work and none yet), setOnly (coming games that only play the set) }]. B: boardSports(M), when the caller has it.
   * key '': the scoreboards no playback system loads. */
  function playbackLoad(M, key, B) {
    var sys = M && M.boardByKey ? M.boardByKey[str(key)] : null, out = [], by = {}, today = dayOf(M && M.now), hand = key === ''; if (!hand && (!sys || !sys.active || !boardHasCourier(sys))) return out;
    var add = function (bd) { if (!by[bd.key]) { by[bd.key] = { board: bd, sets: [], games: [], setOnly: 0 }; out.push(by[bd.key]); } return by[bd.key]; };
    M.boards.forEach(function (bd) { var L = playbackLoaders(M, bd.key); if (hand ? bd.active && bd.kind === 'Board' && !L.length : L.indexOf(sys) >= 0) add(bd); });
    var take = function (ev) {
      if (ev.cancelled || !isDate(ev.date) || ev.date < today) return;
      var w = playbackLoadWork(M, ev, hand ? '' : sys.key); if (!w) return;
      if (!w.dak && !w.other && (!w.any || w.season.length || boardWork(M, ev).buttons.length)) { if (w.season.length) add(w.board).setOnly++; return; }
      add(w.board).games.push({ ev: ev, work: w, status: !w.dak && w.other ? { level: 'quiet', text: 'Plays on other systems', n: 0 } : libraryStatus(M, ev, 'board', w) });
    };
    B = B || boardSports(M);
    B.sports.forEach(function (s) { if (by[s.board.key]) by[s.board.key].sets.push(s); s.games.forEach(take); });
    B.other.forEach(take);
    out.forEach(function (g) { g.games.sort(function (a, b) { return (a.ev.startDT || a.ev.date).localeCompare(b.ev.startDT || b.ev.date) || a.ev.key.localeCompare(b.ev.key); }); });
    return out.filter(function (g) { return g.sets.length || g.games.length; });
  }
  /** Marking loaded in one go: everything a system loads for one scoreboard, or only one sport's set (o.sport) or one game (o.event). Media with no
   * file yet is never marked. → { patches: [{ table, key, fields }], n (pieces), noFile }. A piece in two sports' sets counts once. */
  function playbackLoadMark(M, key, boardKey, o) {
    o = o || {}; var out = { patches: [], n: 0, noFile: 0 }, seen = {};
    var g = playbackLoad(M, key).filter(function (x) { return x.board.key === str(boardKey); })[0]; if (!g) return out;
    if (!o.event) g.sets.forEach(function (s) {
      if (o.sport && s.id !== o.sport) return;
      s.set.forEach(function (b) {
        if (seen[b.key] || b.loadedFor === M.year) return; seen[b.key] = 1;
        if (!b.url && !b.driveId) { out.noFile++; return; }
        out.n++; out.patches.push({ table: 'Board Buttons', key: b.key, fields: { 'Loaded For': M.year } });
      });
    });
    if (!o.sport) g.games.forEach(function (x) {
      if ((o.event && x.ev.key !== o.event) || x.work.ticked) return;  // the old event-wide tick already says loaded
      x.work.buttons.forEach(function (b) {
        if (b.onBoard) return;
        if (!b.files.every(function (f) { return f.url || f.driveId; })) { out.noFile++; return; }
        out.n++; b.files.forEach(function (f) { if (!bool(f.row['On Board'])) out.patches.push({ table: 'Event Files', key: f.key, fields: { 'On Board': true } }); });
      });
    });
    return out;
  }
  /** Q-172 step 3: the sports (boardSports' entries, a finished season too) whose set holds this recurring media: more than one shares every
   * change to it; none once its dates or school leave it no game to play at. */
  function boardSetSports(M, key, B) {
    return (B || boardSports(M)).all.filter(function (s) { return s.set.some(function (b) { return b.key === str(key); }); });
  }
  /** Q-172 step 4: the scoreboard whose picture size a game's own media is made for (Fit to the board…, Slides to pictures…): the one picked on the
   * event, else one the system it is pinned to Serves, else its venue's. null when it is pinned to a Switcher or Replay, or no scoreboard is there. */
  function boardFitPlace(M, ev) {
    var own = ev && ev.boardKey && M && M.boardByKey ? M.boardByKey[ev.boardKey] : null;
    var at = own && !own.active ? schoolBoardOf(M, ev) : null; if (at) return at;  // one no longer in use: where it loads now
    if (boardShowsGame(M, own, ev)) return own;
    if (own && !boardHasCourier(own)) return null;
    var served = own ? boardServes(M, own.key).map(function (k) { return M.boardByKey[k]; }).filter(function (b) { return b.active; }) : [];
    return served.filter(function (b) { return norm(b.venue) === norm(ev.venue); })[0] || served[0] || schoolBoardOf(M, ev);
  }
  /** That scoreboard's size from the Sheet's own rows (the server checks a copy by the page's rule). db: { Boards }, row: an Events row. */
  function eventBoardSize(db, row) {
    var L = boardList(db || {}), by = {}; L.forEach(function (b) { by[b.key] = b; });
    var bd = row ? boardFitPlace({ boards: L, boardByKey: by }, { boardKey: str(row.Board), venue: str(row.Venue) }) : null;
    return bd ? boardSize(bd) : null;
  }
  /** boardWork with that scoreboard as its board, and each piece checked against it, so a game with no board picked can be fitted too. */
  function boardWorkSized(M, ev) {
    var w = boardWork(M, ev), bd = ev ? boardFitPlace(M, ev) : null; if (!bd || w.board === bd) return w;
    var bs = w.buttons.map(function (b) { return b.slideshow ? b : Object.assign({}, b, { check: boardCheck(bd, b.files) }); });
    return Object.assign({}, w, { board: bd, buttons: bs, fix: bs.filter(function (b) { return b.check.fix > 0; }).length });
  }
  /** This school year's Unstaffed events, cancelled ones too (they can be put back): { coming (by date), past (newest first) }. */
  function playbackUnstaffed(M) {
    var today = dayOf(M && M.now), all = (M && M.boardEvents || []).filter(function (ev) { return !ev.old; });
    var past = function (ev) { return isDate(ev.date) && ev.date < today; };
    return { coming: all.filter(function (ev) { return !past(ev); }), past: all.filter(past).reverse() };
  }
  /** Q-172 step 5: the scoreboards shown under a playback system with a courier: the ones it Serves (their logos go to it) and the ones it loads. */
  function playbackScoreboards(M, key) {
    var sys = M && M.boardByKey ? M.boardByKey[str(key)] : null; if (!sys || !sys.active || !boardHasCourier(sys)) return [];
    var serves = boardServes(M, sys.key);
    return M.boards.filter(function (b) { return b.active && boardIsDisplay(M, b) && (serves.indexOf(b.key) >= 0 || playbackLoaders(M, b.key).indexOf(sys) >= 0); });
  }
  /** What the Media Router's venues don't reach: { systems (with a courier, at no venue), boards (scoreboards under no system with a courier) }. */
  function playbackApart(M) {
    var on = [], under = {}, couriers = (M && M.boards || []).filter(function (b) { return b.active && boardHasCourier(b); });
    playbackVenues(M).forEach(function (v) { on = on.concat(v.systems); });
    couriers.forEach(function (b) { playbackScoreboards(M, b.key).forEach(function (x) { under[x.key] = 1; }); });
    return { systems: couriers.filter(function (b) { return on.indexOf(b) < 0; }), boards: (M && M.boards || []).filter(function (b) { return b.active && b.kind === 'Board' && !under[b.key]; }) };
  }
  /** Where a scoreboard's part is in the Media Router: { venue, sys } of the first system there that loads it (load) or has it at all; null: apart. */
  function playbackWhere(M, boardKey, load) {
    var hit = null;
    playbackVenues(M).some(function (v) { return v.systems.some(function (b) {
      var has = load ? playbackLoaders(M, boardKey).indexOf(b) >= 0 : playbackScoreboards(M, b.key).some(function (x) { return x.key === str(boardKey); });
      if (has) hit = { venue: v.key, sys: b.key };
      return has;
    }); });
    return hit;
  }
  /** Q-074: one system's health, by the rules today's machine rows use (Settings › General › Playback Systems): a Switcher or Replay is
   * loaded by hand; a system with a courier is not paired, silent for 2 hours (machineSilentRows), has a courier problem or a file waiting
   * until after a game, or is online. machines: the server's list (null while it is read). → { state: 'ok'|'warn'|'bad'|'off'|'wait', line }. */
  function playbackHealth(M, b, machines, now, err) {
    if (!b) return { state: 'off', line: '' };
    var m = (machines || []).filter(function (x) { return str(x.board) === b.key; })[0];
    if (!boardIsMachine(b)) return { state: 'off', line: '' };
    if (!machines) return { state: 'wait', line: 'Reading…' };
    if (!m && str(err)) return { state: 'warn', line: 'Couldn’t read the machines' };  // bug-check: never "Not paired" by mistake (MACH.cell's rule)
    if (!m || !m.paired) return { state: 'off', line: 'Not paired' + (boardOwnList(b) ? ' · load by hand' : '') };
    if (m.engine && boardOwnList(b)) return { state: 'warn', line: 'The Engine is paired on this row: set its Kind in Settings' };
    var who = boardKindOf(b.kind) === 'NDI Playback Engine' ? 'Engine' : 'Courier';
    if (machineSilentRows([m], now).length) {
      var since = str(m.heard) || str(m.paired && m.paired.at);
      return { state: 'bad', line: (m.heard ? 'Not heard from since ' : 'Never heard from since it was paired, ') + fmtDate(since.slice(0, 10), { weekday: false }) + ', ' + fmtTime(since.slice(11, 16)) };
    }
    var bad = courierProblemRows(M, [m], now).length + engineServesNothingRows(M, machines, now).filter(function (r) { return r.machine === str(m.id); }).length + dakServesNothingRows(M, [m], now).length;  // Q-096 review: the plan is over every machine; Q-107: a Daktronics that serves no scoreboard
    if (bad) return { state: 'bad', line: plural(bad, 'problem') + ': see Today' };
    var held = courierHeldRows(M, [m], now).length;
    if (held) return { state: 'warn', line: held + ' waiting until after the game' };
    var f = boardOwnList(b) ? m.files : null;
    return { state: 'ok', line: who + ' online' + (f && f.of ? ' · ' + (f.have >= f.of ? 'every file copied' : f.have + ' of ' + plural(f.of, 'file') + ' copied') : '') };
  }
  /** Q-074: what dropping media on a game (sys '') or on one of its systems would do, for the card beside the pointer before he lets go:
   * { state: 'add'|'already'|'no', title, sub }. Already there: "Already here · nothing will change" (Q-073's rule: a repeat changes nothing). */
  function playbackDropWords(M, evKey, media, sys) {
    var plan = byEventDrop(M, evKey, media, sys), G = byEventGame(M, evKey);
    if (!plan.ok) return { state: 'no', title: 'Can’t go here', sub: plan.msg };
    if (plan.already) return { state: 'already', title: 'Already here', sub: 'nothing will change' };
    if (plan.boardAlready) return { state: 'add', title: 'Already here', sub: 'adds ' + str(plan.adSponsor) + '’s ad on Sponsors' };
    var system = sys && G ? G.systems.filter(function (s) { return s.key === str(sys); })[0] : null, K = byEventGameKinds(G, media.kind);
    return { state: 'add', title: system ? 'Just this game, ' + system.kind : 'Just this game',
      sub: fmtDate(G.ev.date, { weekday: false }) + ' · ' + (system ? 'plays on ' + system.kind : K.kinds.length ? 'plays on ' + K.kinds.join(', ') : 'kept on the game, ' + K.none) };
  }
  /** A drop on a game's card (no system): the kinds of its playback systems that play it by default (a courier's, the screen's order), and,
   * when none does, why ("not playing: drop it on the Switcher to play it there" where a Switcher or Replay could, Q-156 part 6;
   * else "no playback system can play it"). G: byEventGame's. → { kinds, none }. */
  function byEventGameKinds(G, kind) {
    var uniq = function (l) { return l.filter(function (k, i, a) { return a.indexOf(k) === i; }).sort(function (a, b) { return PLAYBACK_ORDER.indexOf(a) - PLAYBACK_ORDER.indexOf(b); }); };
    var systems = G ? G.systems : [], kinds = uniq(systems.filter(function (s) { return s.courier && systemPlaysIt(systems, s, kind); }).map(function (s) { return s.kind; }));
    var hand = uniq(systems.filter(function (s) { return !s.courier && systemCanPlay(s.kind, kind); }).map(function (s) { return s.kind; }));
    return { kinds: kinds, hand: hand, none: hand.length ? 'not playing: drop it on the ' + hand.join(' or the ') + ' to play it there' : 'no playback system can play it' };
  }
  /** Q-156 (6): the toast after media is dropped on a game's card (byEventDrop with no system): "Hype is now on <game>." where a system
   * plays it, else what the card said ("Hype is on <game>, not playing: drop it on the Switcher to play it there."). */
  function byEventGameToast(M, evKey, media) {
    var G = byEventGame(M, evKey), K = byEventGameKinds(G, media && media.kind), name = G ? str(G.ev.name) : '', label = str(media && media.label);
    return K.kinds.length ? label + ' is now on ' + name + '.' : label + ' is on ' + name + ', ' + K.none + '.';
  }
  /** Q-074: the media list's "Only <bubble>" filter: the media ids on a venue's games, a system's (on that system), or one game's. pick:
   * { venue } | { sys } | { game }. → an id list (byEventIds) to test with byEventShares. */
  function playbackOnlyIds(M, pick) {
    var out = [], add = function (x) { x.ids.forEach(function (i) { if (out.indexOf(i) < 0) out.push(i); }); }, rules = byEventRuleList(M);
    if (!pick) return out;
    byEventGames(M, { past: true }).forEach(function (g) {
      var ev = M.eventByKey[g.key];
      if (pick.game) { if (g.key === str(pick.game)) byEventItems(M, ev, rules).forEach(add); return; }
      if (pick.games) { if (pick.games.indexOf(g.key) >= 0) byEventItems(M, ev, rules).forEach(add); return; }  // Q-075 part 2: By event's picked bubble
      var systems = eventSystems(M, ev);
      if (pick.sys) { if (systems.some(function (s) { return s.key === str(pick.sys); })) byEventItems(M, ev, rules).filter(function (i) { return i.on.indexOf(str(pick.sys)) >= 0; }).forEach(add); return; }
      if (pick.venue && systems.some(function (s) { return systemVenues(M, s).indexOf(str(pick.venue)) >= 0; })) byEventItems(M, ev, rules).forEach(add);
    });
    return out;
  }
  /** Q-075 part 2 (the mockup's drop preview deck on Library › By event): what letting go over a place would do, before he lets go. zone:
   * 'grp|<tree key>' (every coming game under a bubble, games added later too), 'game|<event>' or 'sys|<event>|<system>' (playbackDropWords).
   * o: byEventGames' options (past). → { state: 'add'|'already'|'no', title, sub, n (the coming games it reaches; 2 or more: a deck) }.
   * A group: "All Wylie High Boys Soccer games" · "5 coming games (1 already has it) · plays on NDI Playback Engine, Daktronics Playback". A
   * rule already covering it changes nothing: "Already here" · "All 5 coming games already have it · nothing will change" (Q-073's rule). */
  function byEventDropWords(M, zone, media, o) {
    var p = str(zone).split('|'), no = function (msg) { return { state: 'no', title: 'Can’t go here', sub: msg, n: 0 }; };
    if (!media) return no('That media isn’t there any more.');
    if (p[0] === 'game' || p[0] === 'sys') { var w = playbackDropWords(M, p[1], media, p[0] === 'sys' ? p[2] : ''); w.n = w.state === 'no' ? 0 : 1; return w; }
    if (p[0] !== 'grp') return no('That isn’t a place for media.');
    var g = byEventGroupOf(byEventTree(byEventGames(M, o), { by: o && o.by }), p.slice(1).join('|'));  // Q-150: the tree as the page sorts it
    if (!g) return no('That group isn’t there any more.');
    var plan = byEventGroupDrop(M, g, media);
    if (!plan.ok) return no(plan.msg);
    var today = dayOf(M.now), games = byEventPool(M).filter(function (ev) { return byEventGroupFits(M, Object.assign({}, g, { from: today }), ev, str(M.year)); }), n = games.length;
    if (plan.boardAlready) return { state: 'add', title: 'Already here', sub: 'adds ' + str(plan.adSponsor) + '’s ad on ' + plural(plan.adOn.length, 'coming game') + ' on Sponsors', n: n };
    if (plan.already) return { state: 'already', title: 'Already here', sub: (n > 1 ? 'All ' + n + ' coming games already have it' : n ? 'This game already has it' : 'Every ' + g.name + ' game gets it') + ' · nothing will change', n: n };
    if (plan.pool) { games = plan.pool; n = games.length; }  // Q-150 review (#22), Finish of #22: only the games where it will play once saved (byEventDropAfter)
    var kind = media.kind || '', kinds = [];
    // Finish 2 of #22: "plays on" names the playback systems where it will really play (byEventDropAfter's, per system)
    var systems = plan.on ? plan.on.map(function (k) { return M.boardByKey ? M.boardByKey[k] : null; }).filter(Boolean) : byEventSystemsFor(M, games.map(function (ev) { return ev.key; }));
    systems.forEach(function (s) { var k = boardKindOf(s.kind); if ((plan.on ? boardHasCourier(s) && systemCanPlay(s, kind) : systemPlaysIt(systems, s, kind)) && kinds.indexOf(k) < 0) kinds.push(k); });
    kinds.sort(function (a, b) { return PLAYBACK_ORDER.indexOf(a) - PLAYBACK_ORDER.indexOf(b); });
    // Finish of #22 (finding 3): the 240 px card is the count and at most one short reason; "plays on …" only when no reason is shown
    var had = plan.had, w = byEventDropWhy(plan), reason = w.why || w.instead;
    return { state: 'add', title: 'All ' + g.name + ' games', n: n,
      sub: n ? w.head + (reason ? ' · ' + reason : (had ? ' (' + had + ' already ' + (had > 1 ? 'have' : 'has') + ' it)' : '') + ' · ' + (kinds.length ? 'plays on ' + kinds.join(', ') : 'kept on the games, no playback system can play it'))
        : (w.all ? w.head : 'No coming games') + ' · it goes on ones added later' + byEventLaterWords(plan) };
  }
  /** Finish 2 of #22: where games added later get a group drop (byEventGroupDrop's plan): '' (every one), " at other venues" (each narrower
   * rule with its name is the same group at one venue, or that whole venue), ", except High Football games" (one narrower rule of another
   * kind) or ", except where another Hype goes" (more than one), because a narrower rule with its name keeps it at its later games too. */
  function byEventLaterWords(plan) {
    var nar = (plan && plan.narrower) || [], g = (plan && plan.group) || {};
    if (!nar.length) return '';
    var bare = function (x) { return { sport: x.sport, school: x.school, gender: x.gender }; };
    if (!str(g.venue) && nar.every(function (x) { return str(x.group.venue) && byEventGroupCovers(bare(x.group), bare(g)); })) return ' at other venues';
    return nar.length === 1 ? ', except ' + nar[0].group.name + ' games' : ', except where another ' + str(plan.label) + ' goes';
  }
  /** Q-150 review 3 (#22), shortened in the Finish of #22: a group drop's (byEventGroupDrop's plan) coming games in words, so what he is told
   * is what plays: the count ("2 of 3 coming games" when some won't get it), one short reason the others won't ("1 keeps its own Hype", "2 keep
   * the Hype on Football at Test Stadium", or "3 keep another Hype" for more than one kind of reason) and what it replaces where it takes
   * another media's place ("replaces the Hype on Football at 2", no count when it is every one it plays on). → { n, all, head, why, instead,
   * left (the games why explains), keepers (why's words after the count: "keep their own Hype") } (why and instead '' when none). */
  function byEventDropWhy(plan) {
    var n = plan.games || 0, all = plan.pool && plan.all > n ? plan.all : n, label = str(plan.label);
    var kept = (plan.kept || []).filter(function (k) { return k.n > 0; }), own = plan.own || 0, mixed = plan.mixed || 0, kinds = kept.length + (own ? 1 : 0) + (mixed ? 1 : 0);
    var left = own + mixed + kept.reduce(function (s, k) { return s + k.n; }, 0), one = left === 1;
    var keepers = !kinds ? '' : kinds > 1 || mixed ? (one ? 'keeps' : 'keep') + ' another ' + label
      : own ? (one ? 'keeps its' : 'keep their') + ' own ' + label : (one ? 'keeps' : 'keep') + ' the ' + kept[0].x.label + ' on ' + kept[0].x.group.name;
    var ins = (plan.instead || []).filter(function (k) { return k.n > 0; }), instead = '';
    if (ins.length === 1) instead = 'replaces the ' + ins[0].x.label + ' on ' + ins[0].x.group.name + (ins[0].n < n ? ' at ' + ins[0].n : '');
    else if (ins.length > 1) instead = 'replaces ' + ins.length + ' other media';
    return { n: n, all: all, head: all > n ? n + ' of ' + plural(all, 'coming game') : plural(n, 'coming game'), why: keepers ? left + ' ' + keepers : '',
      instead: instead, left: left, keepers: keepers };
  }
  /** Finish of #22 (findings 2 and 3): the one-line toast after a group drop, from its plan (byEventGroupDrop's, or libAddPlan's), the card's
   * words as a sentence: "Hype is now on every Football game: the 3 coming ones and any added later." / "Hype is now on 2 of the 3 coming
   * Football games and any added later; 1 keeps its own Hype." / "Hype is now on every Football at Test Stadium game, in place of the Hype on
   * Football at the 3 coming ones." / "Hype will go on Football games added later at other venues; the 3 coming ones keep the Hype on
   * Football at Test Stadium." (Finish 2: where a narrower rule keeps the name) / "Hype is now on every Football game, from the next one
   * added." (no coming games). */
  function byEventDropToast(plan) {
    var w = byEventDropWhy(plan), label = str(plan.label), gn = plan.group ? str(plan.group.name) || byEventGroupName(plan.group) : '';
    var coming = function (k, of) { return k === 1 && of === 1 ? 'the coming one' : k === of ? 'the ' + k + ' coming ones' : k + ' of the ' + of + ' coming ones'; };
    // Finish 2 of #22: a narrower rule with its name keeps it at its games added later too: never "every <group> game" then, and "added later"
    // says where (byEventLaterWords)
    var later = byEventLaterWords(plan), these = w.n === 1 ? 'the coming ' + gn + ' game' : 'the ' + w.n + ' coming ' + gn + ' games';
    if (!w.all) return later ? label + ' will go on ' + gn + ' games added later' + later + '.' : label + ' is now on every ' + gn + ' game, from the next one added.';
    // Q-156 (4): one coming game "doesn't get it"; a reason that covers only some of them stays, in brackets, as the card counts it
    if (!w.n) return label + ' will go on ' + gn + ' games added later' + later + '; ' + (w.keepers && w.left === w.all ? coming(w.all, w.all) + ' ' + w.keepers
      : w.all === 1 ? 'the coming one doesn’t get it' : 'none of the ' + w.all + ' coming ones gets it' + (w.why ? ' (' + w.why + ')' : '')) + '.';
    if (w.all > w.n) return label + ' is now on ' + w.n + ' of the ' + w.all + ' coming ' + gn + ' games and any added later' + later + (w.why ? '; ' + w.why : '') + '.';
    var ins = (plan.instead || []).filter(function (k) { return k.n > 0; }), every = later ? these + ' and any added later' + later : 'every ' + gn + ' game';
    if (ins.length === 1) return label + ' is now on ' + every + ', in place of the ' + ins[0].x.label + ' on ' + ins[0].x.group.name + ' at ' + coming(ins[0].n, w.n) + '.';
    if (ins.length > 1) return label + ' is now on ' + every + ', in place of ' + ins.length + ' other media at some of the ' + plural(w.n, 'coming one') + '.';
    if (later) return label + ' is now on ' + these + (plan.had ? ' (' + plan.had + ' already had it)' : '') + ' and any added later' + later + '.';
    return label + ' is now on every ' + gn + ' game: ' + coming(w.n, w.n) + (plan.had ? ' (' + plan.had + ' already had it)' : '') + ' and any added later.';
  }
  /** Q-075 part 2: a game card's line on By event, as the mockup writes it: "2 media · Engine, Daktronics" (what is on the game, then the
   * kinds of playback system it plays on, short, in the screen's order), or "Nothing yet". */
  var BYEVENT_SHORT = { 'NDI Playback Engine': 'Engine', 'Daktronics Playback': 'Daktronics' };
  function byEventGameLine(M, key) {
    var G = byEventGame(M, key); if (!G || !G.items.length) return 'Nothing yet';
    var kinds = []; G.systems.forEach(function (s) { if (s.media.length && kinds.indexOf(s.kind) < 0) kinds.push(s.kind); });
    kinds.sort(function (a, b) { return PLAYBACK_ORDER.indexOf(a) - PLAYBACK_ORDER.indexOf(b); });
    return plural(G.items.length, 'media', 'media') + (kinds.length ? ' · ' + kinds.map(function (k) { return BYEVENT_SHORT[k] || k; }).join(', ') : '');
  }
  /* ---- Q-151 (his Dec 11 design): several games selected at once on the Media Organizer. "On your selection" lists each piece of media on
   * the selected games once (on every one, or on some: "on 3 of 7"), its hashed box puts it on the rest, Remove from selection takes it off
   * every selected game; the playback area shows one column per playback system on any selected game; a drop on the selection goes on every
   * selected game. Each game's part is byEventDrop's (or byEventRuleOwn's) own plan, so one save holds them all and one Undo restores them. */
  /** The selected game keys that are games (each once). */
  function byEventSelKeys(M, keys) {
    var out = []; (keys || []).forEach(function (k) { k = str(k); if (k && M.eventByKey[k] && out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  /** Finish #23: a piece he turned off on a game (its plays list picks no system there: Remove from selection, or − on its last system).
   * It stays on the game, resting, but On your selection doesn't list it as on that game. */
  function byEventSelOffItem(it) { return !!it && it.picked && !it.on.length; }
  /** The media on the selected games, each once (pieces sharing a file are one). o.past: count other games before today too (as the page).
   * → [{ id, ids, label, kind, n (files), games: [selected keys with it], all (on every selected game), others (games outside the selection
   * that have it, coming ones unless o.past), rule (it reaches at least one selected game only by a group rule), from (what a drop copies: a
   * selected game's own copy, else the rule's rows) }], by label. */
  function byEventSelMedia(M, keys, o) {
    o = o || {}; keys = byEventSelKeys(M, keys);
    var rules = byEventRuleList(M), out = [];
    keys.forEach(function (k) {
      byEventItems(M, M.eventByKey[k], rules).forEach(function (it) {
        if (byEventSelOffItem(it)) return;  // Finish #23: turned off (Remove from selection, − on its last system) isn't on the game here
        var x = out.filter(function (y) { return byEventShares(y.ids, it.ids); })[0];
        if (!x) { x = { id: it.id, ids: [], label: it.label, kind: it.kind, n: it.n, games: [], all: false, others: 0, rule: false, from: null }; out.push(x); }
        it.ids.forEach(function (i) { if (x.ids.indexOf(i) < 0) x.ids.push(i); });
        if (x.games.indexOf(k) < 0) x.games.push(k);
        if (it.rule) { x.rule = true; if (!x.from) x.from = { rows: it.rows.map(function (r) { return str(r['File Key']); }) }; }
        else if (!x.from || x.from.rows) x.from = { ev: k, key: it.key };  // a game's own copy is what a drop copies, as By event's list does
      });
    });
    if (out.length) {
      byEventGames(M, { past: !!o.past }).forEach(function (g) {
        if (keys.indexOf(g.key) >= 0) return;
        var its = byEventItems(M, M.eventByKey[g.key], rules);
        out.forEach(function (x) { if (its.some(function (i) { return !byEventSelOffItem(i) && byEventShares(i.ids, x.ids); })) x.others++; });
      });
    }
    out.forEach(function (x) { x.all = x.games.length === keys.length; });
    return out.sort(function (a, b) { return a.label.localeCompare(b.label, undefined, { numeric: true }) || a.id.localeCompare(b.id); });
  }
  /* ---- Q-152 (his Dec 11 design): what each piece of media is (its designation), a guess until it's known, and which playback systems have
   * it loaded. No Sheet change: the designation is a key in the Event Files rows' Data (MEDIA_ROLE_KEY), on every row of the same file. */
  var MEDIA_ROLE_KEY = 'piraiders.role';
  var MEDIA_ROLES = [['hype', 'Hype video'], ['cheer', 'Cheer video'], ['band', 'Band video'], ['sponsor', 'Ad'], ['graphic', 'Graphic'], ['slideshow', 'Slideshow'], ['other', 'Other']];
  function mediaRoleWord(v) { var r = MEDIA_ROLES.filter(function (x) { return x[0] === v; })[0]; return r ? r[1] : ''; }
  /** A row's designation ('' when none, or not one of MEDIA_ROLES). */
  function mediaRoleOf(row) { var v = str(boardDataObj(row && row.Data)[MEDIA_ROLE_KEY]); return mediaRoleWord(v) ? v : ''; }
  function mediaRoleWordRe(w) { return new RegExp('(^|[^a-z])(' + w + ')([^a-z]|$)'); }
  /** The guess with nothing set: a sponsor's ad; then the name's words (hype or runout, cheer, band, an ad); a slideshow; a picture or
   * "graphic"; else Other. o: { name, sponsor, kind (mediaKindOf's) }. */
  function mediaRoleGuess(o) {
    o = o || {}; var n = str(o.name).toLowerCase();
    if (o.sponsor) return 'sponsor';
    if (/hype|run[ _-]?out/.test(n)) return 'hype';
    if (/cheer/.test(n)) return 'cheer';
    if (mediaRoleWordRe('band').test(n) || /pacesetter|drum ?line/.test(n)) return 'band';
    if (mediaRoleWordRe('ads?|commercials?|spots?').test(n)) return 'sponsor';
    if (o.kind === 'slideshow' || /slide ?show/.test(n)) return 'slideshow';
    if ((o.kind === 'still' && !MEDIA_NOT_PICTURE.test(n)) || /graphic/.test(n)) return 'graphic';  // Finish #27: a PDF or a sound is no Graphic
    return 'other';
  }
  /** Finish #27: a file name that is no picture (a sound, a document, a sheet, a web page): never guessed a Graphic, never given a designation. */
  var MEDIA_NOT_PICTURE = /\.(mp3|wav|m4a|aac|aiff?|ogg|flac|wma|pdf|docx?|xlsx?|csv|txt|rtf|html?|zip)([^a-z0-9]|$)/;
  var MEDIA_PICTURE = /\.(png|jpe?g|gif|bmp|heic|webp|tiff?|svg)$/;
  /** Finish #27: what kind of media a piece's files are, for its designation: 'video', 'still' (a picture), 'slideshow', or '' when it is not
   * a video, picture or slideshow (a sound, a read (Plays As Read or Audio), a PDF or other file, a web link): those get no designation. A
   * Board file with no extension at all counts as a picture (Drive names them so); any other still needs a picture's extension or Plays As
   * Graphic. files: boardWork-like files. */
  function mediaRoleKind(files, M) {
    files = files || []; if (!files.length) return '';
    var k = mediaKindIn(M, { files: files }); if (k === 'slideshow' || k === 'video') return k;
    if (k !== 'still') return '';
    var f = files[0], r = f.row || {}, pa = str(r['Plays As']), n = str(f.name || r.Name).toLowerCase();
    if (pa === 'Read' || pa === 'Audio') return '';
    if (pa === 'Graphic' || MEDIA_PICTURE.test(n)) return 'still';
    return fileKind(r.Kind) === 'Board' && !/\.[a-z0-9]{2,5}$/.test(n) ? 'still' : '';
  }
  /** Does a Drive folder path ("Sponsors › Taco Place"), the file's folder or any above it, say this designation? */
  var MEDIA_ROLE_FOLDER = { hype: /hype/, cheer: /cheer/, band: /(^|[^a-z])band([^a-z]|$)|drum ?line|pacesetter/, sponsor: /sponsor|(^|[^a-z])ads?([^a-z]|$)/, graphic: /graphic/, slideshow: /slide/ };
  function mediaRoleFolderSays(path, role) {
    var re = MEDIA_ROLE_FOLDER[role]; if (!re || !str(path)) return false;
    return str(path).split(' › ').some(function (s) { return re.test(s.toLowerCase()); });
  }
  /** Is a row this school year's (a row with no year counts)? */
  function mediaRoleYear(M, r) { return !!r && !(str(r['School Year']) && M.year && str(r['School Year']) !== str(M.year)); }
  /** One pass over the Event Files and the coming games, for every media row on screen. o.folders: { <Drive ID>: path }.
   * → of(ids, x): ids = a piece's identities (byEventIds), x = { name, kind, sponsor, year, whole } (kind and sponsor default to its rows'; the
   * guess reads the name with its rows' Button and Name; year: a past school year's rows, read only, with no machines; whole: the ids are a
   * whole piece (On your selection's), never widened to a slideshow that shares a picture with it) → { fits (a video, picture
   * or slideshow: only those have a designation), ids (what a pick writes: every picture of its slideshow), name, role, set (he picked it),
   * guess (only a guess), folder (the path that settles the guess, else ''), slideshow ({ label, n, lead }: the ids are one picture of a
   * slideshow of several, lead when it is its first picture, else null), machines: [{ key, kind, name, venue, loaded, slideshow }] by key }.
   * Machines: each playback system it plays on at its coming games, loaded when every coming game's own copy has its Loaded tick (a group
   * rule's media counts as not loaded). Finish #27: a slideshow has nothing to load (Q-070: no Loaded tick, Mark all loaded and Load by leave
   * it out), so it counts as loaded on every system it is on (slideshow: true says why). */
  function mediaInfo(M, o) {
    o = o || {}; var folders = o.folders || {}, rows = Object.create(null), plays = Object.create(null), on = Object.create(null), today = dayOf(M.now), cur = str(M.year);
    (M.db['Event Files'] || []).forEach(function (r) {
      if (!r) return;
      if (bool(r['On Board'])) on[str(r['File Key'])] = 1;
      var y = str(r['School Year']) || cur, id = y + '|' + byEventFileIds([byEventRowFile(r)])[0]; (rows[id] = rows[id] || []).push(r);
    });
    // Finish #27: the slideshows of several pictures (a game's, a Library file's piece, a group rule's), so a picture alone is its slideshow
    var shows = [], showOf = Object.create(null), addShow = function (ids, label, n) {
      if (n < 2 || !ids.length || ids.some(function (i) { return showOf[i]; })) return;
      var s = { ids: ids.slice(), label: str(label), n: n }; shows.push(s); ids.forEach(function (i) { showOf[i] = s; });
    };
    byEventMedia(M).forEach(function (x) { if (x.kind === 'slideshow') addShow(x.ids, x.label, x.n); });
    var rules = byEventRuleList(M);
    rules.forEach(function (x) { if (x.kind === 'slideshow') addShow(x.ids, x.label, x.files.length); });
    byEventPool(M).filter(function (ev) { return byEventShows(M, ev, today, false); }).forEach(function (ev) {
      byEventItems(M, ev, rules).forEach(function (it) {
        if (byEventSelOffItem(it)) return;
        var show = it.kind === 'slideshow';
        var e = { at: ev.key + '|' + it.key, on: it.on, show: show, loaded: show || (!it.rule && it.keys.every(function (k) { return on[k]; })) };
        it.ids.forEach(function (i) { (plays[i] = plays[i] || []).push(e); });
      });
    });
    return function (ids, x) {
      x = x || {}; ids = (ids || []).filter(function (i, n, L) { return L.indexOf(i) === n; });  // a file on two games is one file, never a slideshow
      var year = str(x.year) || cur, past = year !== cur, name = str(x.name), slide = null;
      var show = past || x.whole ? null : ids.map(function (i) { return showOf[i]; }).filter(Boolean)[0];
      if (show) {  // one picture (or all) of a slideshow: the slideshow is the piece, as On your selection shows it
        slide = { label: show.label, n: show.n, lead: ids.indexOf(show.ids[0]) >= 0 };
        ids = show.ids.slice(); name = show.label || name;
      }
      var mine = [], role = '', seen = {}, sys = {}, order = [], drive = '';
      ids.forEach(function (i) { var L = rows[year + '|' + i] || []; if (L.length) mine.push(L[0]); L.forEach(function (r) { if (!role) role = mediaRoleOf(r); }); });
      var files = mine.map(byEventRowFile), rk = files.length ? mediaRoleKind(files, M) : x.kind === 'link' ? '' : str(x.kind);
      var sponsor = x.sponsor !== undefined ? !!x.sponsor : mine.some(function (r) { return !!(str(r['Ad Key']) || str(r['Sponsor Key'])); });
      mine.some(function (r) { drive = str(r['Drive ID']); return !!drive; });
      var text = [name].concat(mine.map(function (r) { return str(r.Button) + ' ' + str(r.Name); })).join(' ');  // the same guess on Library › Media and On your selection
      var guess = role || !rk ? '' : mediaRoleGuess({ name: text, sponsor: sponsor, kind: rk }), path = drive && !past ? str(folders[drive]) : '';
      var folder = guess && mediaRoleFolderSays(path, guess) ? path : '';
      if (!past) ids.forEach(function (i) {
        (plays[i] || []).forEach(function (e) {
          if (seen[e.at]) return; seen[e.at] = 1;
          e.on.forEach(function (k) { if (!sys[k]) { sys[k] = { loaded: true, show: true }; order.push(k); } sys[k].loaded = sys[k].loaded && e.loaded; sys[k].show = sys[k].show && e.show; });
        });
      });
      var machines = order.sort().map(function (k) { var b = M.boardByKey ? M.boardByKey[k] : null; return b ? { key: k, kind: boardKindOf(b.kind), name: str(b.name), venue: str(b.venue), loaded: sys[k].loaded, slideshow: sys[k].show } : null; }).filter(Boolean);
      return { fits: !!rk, ids: ids, name: name, role: role || guess, set: !!role, guess: !!guess && !folder, folder: folder, slideshow: slide, machines: machines };
    };
  }
  /** Finish #27: how many games a pick reaches (each game once, however many pictures or copies it has there), for the toast. */
  function mediaRoleGames(M, ids) {
    var want = {}, evs = {}, n = 0; (ids || []).forEach(function (i) { want[i] = 1; });
    (M.db['Event Files'] || []).forEach(function (r) {
      var e = str(r && r['Event Key']); if (!e || evs[e] || !mediaRoleYear(M, r) || !want[byEventFileIds([byEventRowFile(r)])[0]]) return;
      evs[e] = 1; n++;
    });
    return n;
  }
  /** A file's identities (byEventIds) from its File Keys: a Library row is found by these, as On your selection's pieces are. */
  function mediaRowIds(M, keys) {
    var by = {}; (M.db['Event Files'] || []).forEach(function (r) { if (r) by[str(r['File Key'])] = r; });
    return byEventIds({ files: (keys || []).map(function (k) { return by[k]; }).filter(Boolean).map(byEventRowFile) }).filter(function (i, n, L) { return L.indexOf(i) === n; });
  }
  /** Set a piece's designation on every copy of its files this school year (each game's copy, a group rule's rows, the Library's), every
   * other Data key kept. role '' takes it off (back to the guess). → [{ key, Data }] for the rows whose Data changes. */
  function mediaRolePatch(M, ids, role) {
    var want = {}, out = []; (ids || []).forEach(function (i) { want[i] = 1; }); role = mediaRoleWord(role) ? role : '';
    (M.db['Event Files'] || []).forEach(function (r) {
      if (!mediaRoleYear(M, r) || !want[byEventFileIds([byEventRowFile(r)])[0]]) return;
      var d = boardDataObj(r.Data); if (role) d[MEDIA_ROLE_KEY] = role; else delete d[MEDIA_ROLE_KEY];
      var s = Object.keys(d).length ? JSON.stringify(d) : ''; if (s !== str(r.Data)) out.push({ key: str(r['File Key']), Data: s });
    });
    return out;
  }
  /* ---- Q-154 (his Dec 11 words on the Q-150 prototype): a slideshow is one item. A Google Slides slideshow is its deck (the deck's own file
   * and every picture whose lineage names it: 'deck:<Drive ID>'); a slideshow of pictures is the pictures' rows (every copy of each file)
   * sharing Button = its title and two Data keys: SLIDESHOW_KEY (the title) and SLIDESHOW_WAS_KEY (the Button it had, given back on ×), so on
   * a game it is one board item, as several files under one Button already are ('ss:<title, lower case>'). No Sheet change. */
  var SLIDESHOW_KEY = 'piraiders.slideshow', SLIDESHOW_WAS_KEY = 'piraiders.slideshowWas';
  /** A row's slideshow-of-pictures title (its Data), or ''. */
  function slideshowTitleOf(data) { var v = boardDataObj(data)[SLIDESHOW_KEY]; return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; }
  /** A row's slideshow-of-pictures identity ('ss:<title, lower case>'), or ''. */
  function slideshowIdOf(data) { var t = slideshowTitleOf(data); return t ? 'ss:' + norm(t) : ''; }
  function slideshowOldTitle(files, label) {
    files = files || []; if (files.length < 2) return '';
    var title = str(label).replace(/\s+/g, ' ').trim(), seen = {}, n = 0;
    var ok = files.every(function (f) {
      var r = (f && f.row) || {}, d = boardDataObj(r.Data), own = str(r.Button) || str(f.name);
      if (!str(r['Event Key']) || str(r['Ad Key']) || str(r['Sponsor Key']) || fileKind(r.Kind) !== 'Board') return false;
      if (d['piraiders.lineage'] || d[SLIDESHOW_KEY] !== undefined || slideDeckLike(f) || mediaRoleKind([f]) !== 'still') return false;
      if (!title) title = own.replace(/\s+/g, ' ').trim();
      if (norm(own) !== norm(title)) return false;
      var id = byEventFileIds([f])[0]; if (!seen[id]) { seen[id] = 1; n++; }
      return true;
    });
    return ok && n > 1 ? title : '';
  }
  function slideshowOld(M) {
    var by = Object.create(null), out = Object.create(null);
    (M.db['Event Files'] || []).forEach(function (r) {
      if (!r || !str(r['Event Key']) || fileKind(r.Kind) !== 'Board') return;
      var f = byEventRowFile(r), k = str(r['Event Key']) + '|' + norm(str(r.Button) || f.name);
      (by[k] = by[k] || []).push(f);
    });
    Object.keys(by).forEach(function (k) {
      var t = slideshowOldTitle(by[k]); if (!t) return;
      by[k].forEach(function (f) { out[f.key] = { id: 'ss:' + norm(t), title: t }; });
    });
    return out;
  }
  /** A title as it is saved: one line, spaces squeezed, at most 60 characters (a button label's limit, eventFileRow's). */
  function slideshowCleanTitle(t) { return str(t).replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim(); }
  /** The decks some picture of this school year was made from (their lineage's deckDriveId). → { <Drive ID>: 1 } */
  function slideshowDecks(M) {
    var out = Object.create(null);
    (M.db['Event Files'] || []).forEach(function (r) { var d = mediaRoleYear(M, r) ? slideDeckIdOf(r && r.Data) : ''; if (d) out[d] = 1; });
    return out;
  }
  /** The slideshow a row is part of: 'deck:<id>' (a picture made from a deck, or the deck's own file when a picture names it), 'ss:<title>',
   * or ''. decks: slideshowDecks(M). */
  function slideshowOfRow(r, decks, old) {
    if (!r || str(r['Ad Key'])) return '';
    var d = slideDeckIdOf(r.Data); if (d) return 'deck:' + d;
    var id = str(r['Drive ID']); if (id && decks && decks[id]) return 'deck:' + id;
    var o = old ? old[str(r['File Key'])] : null;
    return slideshowIdOf(r.Data) || (o ? o.id : '');
  }
  function slideshowRowTitle(r, old) { var o = r && old ? old[str(r['File Key'])] : null; return slideshowTitleOf(r && r.Data) || (o ? o.title : ''); }
  /** Q-155 (his Dec 11 words): double click a media name anywhere → its row in Library › Media. The Library rows a piece of media could be,
   * best first: its slideshow ('deck:' or 'ss:', a Library row's own id), a lone deck's file ('id:'), then the row of each of this school
   * year's files with one of its identities (slideshowOfRow, else fileIdentity: an ad's row is 'ad:'). id: a piece's id or identity, several
   * joined by '+' (byEventMediaId), or 'key:<File Key>'. The page takes the first that Library › Media lists. → [Library row ids] */
  function mediaLibIds(M, id) {
    var parts = str(id).split('+').filter(Boolean), out = [], want = {};
    var add = function (x) { if (x && out.indexOf(x) < 0) out.push(x); };
    parts.forEach(function (p) { want[p] = 1; if (/^(deck|ss):/.test(p)) add(p); });
    parts.forEach(function (p) { if (p.indexOf('deck:') === 0) add('id:' + p.slice(5)); });
    if (!parts.length) return out;
    var decks = slideshowDecks(M), old = slideshowOld(M);
    (M.db['Event Files'] || []).forEach(function (r) {
      if (!r || !mediaRoleYear(M, r)) return;
      if (!want[byEventFileIds([byEventRowFile(r)])[0]] && !want['key:' + str(r['File Key'])]) return;
      add(slideshowOfRow(r, decks, old) || fileIdentity(r));
    });
    seasonMediaButtons(M).forEach(function (bb) { var sf = seasonButtonFile(M, bb); if (want[byEventFileIds([sf])[0]]) add(fileIdentity(sf.row)); });
    return out;
  }
  /** Can this row join a slideshow of pictures? 'ok' (a picture, Kind Board or Media, not a sponsor's ad), 'in' (already part of a
   * slideshow) or 'no' (a video, a deck, a link, a sound, a document, an ad). */
  function slideshowPicWhy(M, r, decks, old) {
    if (!r) return 'no';
    if (slideshowOfRow(r, decks || slideshowDecks(M), old || slideshowOld(M))) return 'in';
    var k = fileKind(r.Kind); if ((k !== 'Board' && k !== 'Media') || str(r['Ad Key']) || str(r['Sponsor Key'])) return 'no';
    var f = byEventRowFile(r); if (slideDeckLike(f)) return 'no';
    return mediaRoleKind([f], M) === 'still' ? 'ok' : 'no';
  }
  /** The rows of this school year that are copies of these files (byEventFileIds identities). */
  function slideshowRowsOf(M, ids) {
    var want = {}; (ids || []).forEach(function (i) { want[i] = 1; });
    return (M.db['Event Files'] || []).filter(function (r) { return mediaRoleYear(M, r) && !!want[byEventFileIds([byEventRowFile(r)])[0]]; });
  }
  /** The title is free: no other row of this school year is labelled with it (its Button, else its Name, as boardWork groups a game's media)
   * or is in a slideshow of that title. mine: rows of the slideshow itself, left out. */
  function slideshowTitleFree(M, title, mine) {
    var n = norm(title), skip = {}; (mine || []).forEach(function (r) { skip[str(r['File Key'])] = 1; });
    return !(M.db['Event Files'] || []).some(function (r) {
      if (!mediaRoleYear(M, r) || skip[str(r['File Key'])]) return false;
      return norm(str(r.Button) || str(r.Name)) === n || slideshowIdOf(r.Data) === 'ss:' + n;
    });
  }
  /** One row joining a slideshow: Button = the title, the two keys in Data (what it had before kept, once: a second join keeps the first). */
  function slideshowJoin(r, title, oldTitle) {
    var d = boardDataObj(r.Data), had = d[SLIDESHOW_KEY] !== undefined, was = str(r.Button);
    if (oldTitle && norm(was) === norm(oldTitle)) was = '';
    d[SLIDESHOW_KEY] = title; if (!had || d[SLIDESHOW_WAS_KEY] === undefined) d[SLIDESHOW_WAS_KEY] = was;
    return { key: str(r['File Key']), Button: title, Data: JSON.stringify(d) };
  }
  /** The pictures to add: the ticked rows (File Keys) that can join, each file once (its identity), and the counts of those left as they are.
   * → { ids (file identities), pics, inShow (already in a slideshow), notPic } */
  function slideshowPicks(M, keys) {
    var decks = slideshowDecks(M), old = slideshowOld(M), by = {}, out = { ids: [], pics: 0, inShow: 0, notPic: 0 };
    (M.db['Event Files'] || []).forEach(function (r) { if (r) by[str(r['File Key'])] = r; });
    (keys || []).forEach(function (k) {
      var r = by[str(k)], w = slideshowPicWhy(M, r, decks, old);
      if (w === 'in') { out.inShow++; return; } if (w !== 'ok') { out.notPic++; return; }
      var id = byEventFileIds([byEventRowFile(r)])[0]; if (out.ids.indexOf(id) < 0) { out.ids.push(id); out.pics++; }
    });
    return out;
  }
  /** Make a slideshow of the ticked pictures (keys: one File Key per ticked Library row). Every copy of each picture joins it.
   * → { ok, msg, id ('ss:…'), title, patches: [{ key, Button, Data }], pics, inShow, notPic } */
  function slideshowMake(M, keys, title) {
    title = slideshowCleanTitle(title); var P = slideshowPicks(M, keys), rows = slideshowRowsOf(M, P.ids);
    var out = { ok: false, msg: '', id: title ? 'ss:' + norm(title) : '', title: title, patches: [], add: [], n: 0, games: 0, pics: P.pics, inShow: P.inShow, notPic: P.notPic };
    if (P.pics < 2) { out.msg = 'Tick two or more pictures that aren’t in a slideshow yet. Nothing changed.'; return out; }
    if (!title) { out.msg = 'Give the slideshow a title.'; return out; }
    if (!slideshowTitleFree(M, title, rows)) { out.msg = 'Something is already called “' + title + '”. Pick another title. Nothing changed.'; return out; }
    out.patches = rows.map(function (r) { return slideshowJoin(r, title); }); out.ok = true;
    var S = slideshowSpread(M, title, out.patches); out.add = S.add; out.n = S.pics; out.games = S.games;
    return out;
  }
  /** Every row of a slideshow of pictures (id 'ss:…') this school year. */
  function slideshowRowsById(M, id, old) {
    old = old || slideshowOld(M);
    return (M.db['Event Files'] || []).filter(function (r) { return mediaRoleYear(M, r) && slideshowOfRow(r, null, old) === str(id); });
  }
  function slideshowOldOf(rows, old) {
    var t = ''; (rows || []).some(function (r) { var o = old[str(r['File Key'])]; if (o && !slideshowTitleOf(r.Data)) t = o.title; return !!t; });
    return t;
  }
  /** Edit title: both the Button and the key on every row. → { ok, msg, id (the new one), title, patches } */
  function slideshowRename(M, id, title) {
    title = slideshowCleanTitle(title); var old = slideshowOld(M), rows = slideshowRowsById(M, id, old), was = slideshowOldOf(rows, old), out = { ok: false, msg: '', id: title ? 'ss:' + norm(title) : '', title: title, patches: [] };
    if (!rows.length) { out.msg = 'That slideshow isn’t there any more. Nothing changed.'; return out; }
    if (!title) { out.msg = 'Give the slideshow a title.'; return out; }
    if (!slideshowTitleFree(M, title, rows)) { out.msg = 'Something is already called “' + title + '”. Pick another title. Nothing changed.'; return out; }
    rows.forEach(function (r) {
      if (!slideshowTitleOf(r.Data)) { out.patches.push(slideshowJoin(r, title, was)); return; }
      var d = boardDataObj(r.Data); d[SLIDESHOW_KEY] = title; var s = JSON.stringify(d);
      if (s !== str(r.Data) || str(r.Button) !== title) out.patches.push({ key: str(r['File Key']), Button: title, Data: s });
    });
    out.ok = true; return out;
  }
  /** Add the ticked pictures to a slideshow of pictures. → { ok, msg, id, title, patches, pics, inShow, notPic } */
  function slideshowAdd(M, id, keys) {
    var old = slideshowOld(M), rows = slideshowRowsById(M, id, old), title = rows.length ? slideshowRowTitle(rows[0], old) : '', P = slideshowPicks(M, keys);
    var out = { ok: false, msg: '', id: str(id), title: title, patches: [], add: [], n: 0, games: 0, pics: P.pics, inShow: P.inShow, notPic: P.notPic };
    if (!rows.length) { out.msg = 'That slideshow isn’t there any more. Nothing changed.'; return out; }
    if (!P.pics) { out.msg = 'Tick pictures that aren’t in a slideshow yet. Nothing changed.'; return out; }
    var was = slideshowOldOf(rows, old), mine = rows.filter(function (r) { return !slideshowTitleOf(r.Data); }).map(function (r) { return slideshowJoin(r, title, was); });
    out.patches = mine.concat(slideshowRowsOf(M, P.ids).map(function (r) { return slideshowJoin(r, title); })); out.ok = true;
    var S = slideshowSpread(M, title, out.patches); out.add = S.add; out.n = S.pics; out.games = S.games;
    return out;
  }
  /** Finish #28: one row per picture file: the copy on ev (when ev is given), else the Library's own (no game, no rule), else any. */
  function slideshowOnePerPicture(rows, ev) {
    var best = Object.create(null), order = [];
    (rows || []).forEach(function (r) {
      if (!r) return;
      var id = byEventFileIds([byEventRowFile(r)])[0], e = str(r['Event Key']);
      var rank = ev && e === str(ev) ? 0 : !e && !byEventRuleGroup(r) && !fileRule(r) ? 1 : 2;
      if (!best[id]) { order.push(id); best[id] = { r: r, rank: rank }; } else if (rank < best[id].rank) best[id] = { r: r, rank: rank };
    });
    return order.map(function (id) { return best[id].r; });
  }
  /** Put on games… with a slideshow ticked (keys: every row of its Library row; ev: the ticked copy's game, '' for the Library's): one File
   * Key per picture, the copy on that game where it has one, else the Library's (else any), never a deck's own Google Slides file. */
  function slideshowPutKeys(M, keys, ev) {
    var decks = slideshowDecks(M), by = {}; (M.db['Event Files'] || []).forEach(function (r) { if (r) by[str(r['File Key'])] = r; });
    var rows = (keys || []).map(function (k) { return by[str(k)]; }).filter(function (r) { return r && !(decks[str(r['Drive ID'])] && !slideDeckIdOf(r.Data)); });
    return slideshowOnePerPicture(rows, ev).map(function (r) { return str(r['File Key']); });
  }
  var SLIDESHOW_VIA_KEY = 'piraiders.slideshowVia';
  function slideshowGames(M) {
    var by = Object.create(null), today = dayOf(M.now);
    byEventPool(M).forEach(function (ev) { if (ev && ev.key) by[ev.key] = ev; });
    return { of: function (k) { return by[str(k)] || null; }, coming: function (k) { var ev = by[str(k)]; return !!ev && !byEventOld(M, ev) && !ev.cancelled && isDate(ev.date) && ev.date >= today; },
      all: function () { return Object.keys(by).map(function (k) { return by[k]; }); }, today: today };
  }
  function slideshowSpread(M, title, patches) {
    var id = 'ss:' + norm(title), G = slideshowGames(M), pat = Object.create(null), all = M.db['Event Files'] || [];
    (patches || []).forEach(function (p) { pat[p.key] = p; });
    var eff = function (r) { var p = pat[str(r['File Key'])]; return p ? Object.assign({}, r, { Button: p.Button, Data: p.Data }) : r; };
    var old = slideshowOld(M), seen = Object.create(null), members = [];
    all.forEach(function (r) {
      if (!r || !mediaRoleYear(M, r)) return; var e = eff(r);
      if ((pat[str(r['File Key'])] ? slideshowIdOf(e.Data) : slideshowOfRow(r, null, old)) !== id || seen[str(r['File Key'])]) return;
      seen[str(r['File Key'])] = 1; members.push(e);
    });
    var pics = slideshowOnePerPicture(members, ''), idOf = function (r) { return byEventFileIds([byEventRowFile(r)])[0]; };
    var places = [], at = Object.create(null);
    members.forEach(function (r) {
      var ev = str(r['Event Key']), g = byEventRuleGroup(r), k = ev ? (G.coming(ev) ? 'e:' + ev : '') : g ? 'g:' + byEventGroupSig(g) : '';
      if (!k) return;
      if (!at[k]) { at[k] = { ev: ev, sig: ev ? '' : byEventGroupSig(g), group: ev ? null : boardDataObj(r.Data)[MEDIA_GROUP_KEY], plays: undefined, outputs: undefined, rows: [] }; places.push(at[k]); }
      at[k].rows.push(r);
      var pl = boardDataObj(r.Data)[MEDIA_PLAYS_KEY]; if (pl !== undefined && at[k].plays === undefined) at[k].plays = pl;
      var po = boardDataObj(r.Data)[MEDIA_OUTPUTS_KEY]; if (po !== undefined && at[k].outputs === undefined) at[k].outputs = po;
    });
    var add = [];
    places.forEach(function (P) {
      var have = Object.create(null);
      all.forEach(function (r) {
        if (!r || !mediaRoleYear(M, r)) return;
        if (P.ev ? str(r['Event Key']) === P.ev : (function () { var g = byEventRuleGroup(r); return !!g && byEventGroupSig(g) === P.sig; })()) have[idOf(r)] = 1;
      });
      pics.forEach(function (src) {
        if (have[idOf(src)]) return;
        var d = boardDataObj(byEventCopyData(src.Data)); d[SLIDESHOW_KEY] = title; d[SLIDESHOW_WAS_KEY] = ''; d[SLIDESHOW_VIA_KEY] = true;
        if (P.plays !== undefined) d[MEDIA_PLAYS_KEY] = P.plays;
        if (P.outputs !== undefined) d[MEDIA_OUTPUTS_KEY] = P.outputs;
        if (P.group) d[MEDIA_GROUP_KEY] = P.group;
        add.push({ event: P.ev, from: src, kind: 'Board', button: title, data: JSON.stringify(d) });
      });
    });
    var games = Object.create(null);
    places.forEach(function (P) {
      if (P.ev) { games[P.ev] = 1; return; }
      var g = byEventRuleGroup(P.rows[0]);
      G.all().forEach(function (ev) { if (G.coming(ev.key) && byEventGroupFits(M, g, ev, str(M.year))) games[ev.key] = 1; });
    });
    return { add: add, pics: pics.length, games: Object.keys(games).length };
  }
  function slideshowNewRow(a, o) {
    return byEventNewRow({ key: o.key, year: o.year, event: a.event, kind: 'Board', name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], button: a.button, now: o.now, from: a.from, data: a.data });
  }
  /** × on a picture's chip: every copy of that file (fid, its identity) leaves the slideshow and gets back the Button it had. → { ok, msg, patches } */
  function slideshowOut(M, id, fid) {
    var out = { ok: false, msg: '', patches: [], remove: [], games: 0 }, G = slideshowGames(M), off = Object.create(null);
    slideshowRowsById(M, id).forEach(function (r) {
      if (byEventFileIds([byEventRowFile(r)])[0] !== str(fid)) return;
      var d = boardDataObj(r.Data), was = typeof d[SLIDESHOW_WAS_KEY] === 'string' ? d[SLIDESHOW_WAS_KEY] : '', ev = str(r['Event Key']);
      if (d[SLIDESHOW_VIA_KEY] === true && (ev ? G.coming(ev) : !!byEventRuleGroup(r))) { out.remove.push(str(r['File Key'])); if (ev) off[ev] = 1; return; }
      delete d[SLIDESHOW_KEY]; delete d[SLIDESHOW_WAS_KEY]; delete d[SLIDESHOW_VIA_KEY];
      out.patches.push({ key: str(r['File Key']), Button: was, Data: Object.keys(d).length ? JSON.stringify(d) : '' });
    });
    out.games = Object.keys(off).length;
    if (!out.patches.length && !out.remove.length) out.msg = 'That picture isn’t in the slideshow any more. Nothing changed.'; else out.ok = true;
    return out;
  }
  /** A drop on the selection: on every selected game (sys ''), or on one playback system on every selected game that has it (sys: its key;
   * a game without it is left out, never counted). Each game's plan is byEventDrop's. → { ok, msg, already, plans: [{ ev, plan }] (the games
   * that change), n (games that have it once saved, those that had it included), had (already had it), kept (Finish #23: get it, kept on the
   * game, but no playback system there can play it, as the one-game card says; not in n), no (can't take it), label, sys }. */
  function byEventSelDrop(M, keys, media, sys) {
    var out = { ok: false, msg: '', already: false, plans: [], n: 0, had: 0, kept: 0, hand: 0, handKinds: [], no: 0, label: str(media && media.label), sys: str(sys) }, why = '';
    byEventSelKeys(M, keys).forEach(function (k) {
      var G = byEventGame(M, k); if (!G) return;
      if (sys && !G.systems.some(function (s) { return s.key === str(sys); })) return;
      var p = byEventDrop(M, k, media, sys);
      if (!p.ok) { out.no++; if (!why) why = p.msg; return; }
      if (p.already) { out.n++; out.had++; return; }
      // Finish #23: on the game's defaults (sys '') where none of its playback systems can play it, the copy lands resting (playbackDropWords' rule)
      var K = !sys ? byEventGameKinds(G, media.kind) : null;
      if (K && !K.kinds.length) {
        out.kept++;
        if (K.hand.length) { out.hand++; K.hand.forEach(function (h) { if (out.handKinds.indexOf(h) < 0) out.handKinds.push(h); }); }
      } else out.n++;
      out.plans.push({ ev: k, plan: p });
    });
    out.handKinds.sort(function (a, b) { return PLAYBACK_ORDER.indexOf(a) - PLAYBACK_ORDER.indexOf(b); });
    out.ok = out.n + out.kept > 0; out.already = out.ok && !out.plans.length;
    if (!out.ok) out.msg = why || 'None of the selected games has that playback system.';
    else if (out.already) out.msg = out.label + ' is already on ' + (out.no ? plural(out.n, 'selected game') + '; ' + out.no + ' can’t take it' : out.n > 1 ? 'every one of them' : 'it') + '. Nothing changed.';  // Q-156 (6): the counts when some can't take it
    return out;
  }
  /** The drop card's words over the selection (byEventSelDrop's counts): "Drop on selected games" · "7 games get it (2 already have it) · 1
   * can't take it"; one selected game: "Drop on selected game" with the game's card words (playbackDropWords). → { state, title, sub, n }. */
  function byEventSelWords(M, keys, media, sys) {
    keys = byEventSelKeys(M, keys);
    if (!media) return { state: 'no', title: 'Can’t go here', sub: 'That media isn’t there any more.', n: 0 };
    if (keys.length === 1) { var w = playbackDropWords(M, keys[0], media, sys); if (w.state === 'add') w.title = 'Drop on selected game'; w.n = w.state === 'no' ? 0 : 1; return w; }
    var p = byEventSelDrop(M, keys, media, sys);
    if (!p.ok) return { state: 'no', title: 'Can’t go here', sub: p.msg, n: 0 };
    if (p.already) {  // Q-156 (6): "All" only when none of them can't take it
      var has = p.no ? plural(p.n, 'selected game') + ' already ' + (p.n === 1 ? 'has' : 'have') + ' it · ' + p.no + ' can’t take it' : p.n > 1 ? 'All ' + p.n + ' selected games already have it' : 'It already has it';
      return { state: 'already', title: 'Already here', sub: has + ' · nothing will change', n: p.n };
    }
    return { state: 'add', title: 'Drop on selected games', n: p.n + p.kept,
      sub: [p.n ? plural(p.n, 'game') + ' ' + (p.n === 1 ? 'gets' : 'get') + ' it' + (p.had ? ' (' + p.had + ' already ' + (p.had === 1 ? 'has' : 'have') + ' it)' : '') : '']
        .concat(byEventSelKept(p, 'game')).concat(p.no ? [p.no + ' can’t take it'] : []).filter(Boolean).join(' · ') };
  }
  function byEventSelKept(p, noun) {
    var none = (p.kept || 0) - (p.hand || 0), out = [];
    var lead = function (k) { return out.length || p.n ? k + ' kept' : 'Kept on ' + plural(k, noun); };
    if (p.hand) out.push(lead(p.hand) + ', not playing: drop it on the ' + (p.handKinds || []).join(' or the ') + ' to play it there');
    if (none > 0) out.push(lead(none) + ', nothing there can play it');
    return out;
  }
  /** The toast after a drop on the selection: "Senior Night is now on 7 selected games (2 already had it); 1 can't take it." where: the words
   * after "on" for one playback system ("Stadium Daktronics at"), else ''. */
  function byEventSelToast(p, where) {
    var parts = byEventSelKept(p, 'selected game'), kept = parts.length ? (p.n ? '; ' : ' is ') + parts.join('; ').replace(/^Kept/, 'kept') : '';  // Finish #23
    if (!p.n && p.kept) return str(p.label) + kept + (p.no ? '; ' + p.no + ' can’t take it' : '') + '.';
    return str(p.label) + (where ? ' now plays on ' + where + ' ' : ' is now on ') + plural(p.n, 'selected game') + (p.had ? ' (' + p.had + ' already had it)' : '') + kept + (p.no ? '; ' + p.no + ' can’t take it' : '') + '.';
  }
  /** Remove from selection: a piece of media (ids: any of its identities) off every selected game. A game's own copy goes; a group rule's
   * media leaves the game its own copy that plays nowhere (byEventRuleOwn with no systems, as − on its last system does), and the rule keeps
   * reaching the other games. Finish #23: a game's own copy that keeps a group rule off the game (a rule with the same media still fits it:
   * byEventItems gives nothing from a rule where the game has the media itself) stays too, set to play nowhere, so the rule never comes back;
   * a copy already playing nowhere changes nothing. → { ok, msg, plans: [{ ev, plan: { add, patch, remove, kept } }], n (games it came off),
   * no, label }. A sponsor's ad leaves the game's run of show and its sponsor's games with it. one: never a slideshow it is a picture of. */
  function byEventSelRemove(M, keys, ids, one) {
    var out = { ok: false, msg: '', plans: [], n: 0, no: 0, label: '', groups: [] }, why = '', rules = byEventRuleList(M);
    var keep = function (g) { if (str(g) && out.groups.indexOf(str(g)) < 0) out.groups.push(str(g)); };
    var rowOf = function (k) { return (M.db['Event Files'] || []).filter(function (r) { return str(r['File Key']) === k; })[0]; };
    byEventSelKeys(M, keys).forEach(function (k) {
      var G = byEventGame(M, k), here = G ? G.items.filter(function (x) { return byEventShares(x.ids, ids) && (!one || x.n === 1); })[0] : null; if (!here) return;
      var ads = byEventAdRowKeys(M, here, k);
      if (byEventSelOffItem(here)) {  // already plays nowhere here: only an ad's row is left to take off
        if (ads.length) { out.label = out.label || here.label; out.plans.push({ ev: k, plan: { ok: true, add: [], patch: [], remove: ads } }); out.n++; }
        return;
      }
      out.label = out.label || here.label;
      if (here.rule) {
        var p = byEventRuleOwn(G, here, [], { ok: false, msg: '', add: [], patch: [], label: here.label });
        if (!p.ok) { out.no++; if (!why) why = p.msg; return; }
        p.kept = true; p.remove = ads; out.plans.push({ ev: k, plan: p }); out.n++; keep(here.rule.name); return;
      }
      var held = byEventRuleOrder(rules).filter(function (x) { return byEventShares(x.ids, here.ids) && byEventGroupFits(M, x.group, G.ev, x.year); })[0];
      if (held) {
        var patch = byEventPlaysPatch(rowOf, here.keys, []); if (!patch.length) return;
        keep(held.group.name);
        out.plans.push({ ev: k, plan: { ok: true, add: [], patch: patch, remove: ads, kept: true } }); out.n++; return;
      }
      out.plans.push({ ev: k, plan: { ok: true, add: [], patch: [], remove: here.keys.concat(ads) } }); out.n++;
    });
    out.ok = out.n > 0;
    out.msg = !out.ok ? why || 'It isn’t on any of the selected games.' : why;  // some came off, some couldn't: why one couldn't
    return out;
  }
  /** Finish #23 review: the toast after Remove from selection (byEventSelRemove's plan). "Senior Night is off 2 selected games; they keep
   * it, not playing, so the Football media doesn't come back there." One game: "that game keeps it"; some of them: "2 keep it". */
  function byEventSelRemoveToast(p) {
    var kept = (p.plans || []).filter(function (q) { return q.plan && q.plan.kept; }).length, groups = p.groups || [];
    var who = !kept ? '' : kept === p.n ? (p.n === 1 ? 'that game keeps' : 'they keep') : kept + ' ' + (kept === 1 ? 'keeps' : 'keep');
    var why = groups.length ? ', so the ' + groups.join(' and ') + ' media doesn’t come back there' : ', so it doesn’t come back there';
    return str(p.label) + ' is off ' + plural(p.n, 'selected game') + (kept ? '; ' + who + ' it, not playing' + why : '') + '.' + (p.no ? ' ' + p.no + ' couldn’t: ' + p.msg : '');
  }
  /** The playback area for several games: one column per playback system on any selected game (the screen's order, then name), the games
   * that have it, and its media each once with how many of those games play it there. → [{ key, name, kind, courier, games: [keys], media:
   * [{ id, ids, label, kind, n (files), on (games of this column where it plays here), from }] }]. */
  function byEventSelSystems(M, keys) {
    var out = [], by = Object.create(null), rules = byEventRuleList(M);
    byEventSelKeys(M, keys).forEach(function (k) {
      var ev = M.eventByKey[k], items = byEventItems(M, ev, rules);
      eventSystems(M, ev).forEach(function (s) {
        var c = by[s.key]; if (!c) { c = by[s.key] = { key: s.key, name: s.name, kind: boardKindOf(s.kind), courier: boardHasCourier(s), games: [], media: [] }; out.push(c); }
        if (c.games.indexOf(k) < 0) c.games.push(k);
        items.filter(function (x) { return x.on.indexOf(s.key) >= 0; }).forEach(function (it) {
          var m = c.media.filter(function (y) { return byEventShares(y.ids, it.ids); })[0];
          if (!m) { m = { id: it.id, ids: [], label: it.label, kind: it.kind, n: it.n, on: 0, from: it.rule ? { rows: it.rows.map(function (r) { return str(r['File Key']); }) } : { ev: k, key: it.key } }; c.media.push(m); }
          it.ids.forEach(function (i) { if (m.ids.indexOf(i) < 0) m.ids.push(i); });
          m.on++;
        });
      });
    });
    var rank = function (c) { var i = PLAYBACK_ORDER.indexOf(c.kind); return i < 0 ? 9 : i; };
    out.forEach(function (c) { c.media.sort(function (a, b) { return a.label.localeCompare(b.label, undefined, { numeric: true }) || a.id.localeCompare(b.id); }); });
    return out.sort(function (a, b) { return rank(a) - rank(b) || a.name.localeCompare(b.name) || a.key.localeCompare(b.key); });
  }
  /** Q-039 (decision F, the plan's Health and alerts): a paired machine silent for 2 hours, counted from its pairing when it was never
   * heard. machines: the server's [{ id, board, name, paired: { at }, heard }] (local 'YYYY-MM-DDTHH:MM…'); now: local. → Needs you rows. */
  var MACHINE_SILENT_MIN = 120;
  function machineSilentRows(machines, now) {
    var out = [], nowM = dtMin(now);
    (machines || []).forEach(function (m) {
      var since = str(m.heard) || str(m.paired && m.paired.at); if (!m.paired || !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(since)) return;
      if (nowM - dtMin(since) < MACHINE_SILENT_MIN) return;
      var at = since.slice(0, 16), when = fmtDate(at.slice(0, 10), { weekday: false }) + ', ' + fmtTime(at.slice(11, 16));
      out.push({ id: 'machine:' + str(m.id), ws: 'crew', level: 'bad', machine: str(m.id), board: str(m.board), title: 'Not heard from in 2 hours: ' + (str(m.name) || 'a paired machine'),
        sub: (m.heard ? 'Last heard ' : 'Never heard from since it was paired ') + when + '. Check it is on, online and running its courier or the Engine.', due: dayOf(now) });
    });
    return out;
  }

  /* ---- R-94 part 1 (decisions 3488–3490): the board's size and the board check. Daktronics' own rules (its help pages): graphics at the display's
   * exact pixel size; JPG recommended, PNG, BMP and TIFF read; not over 2–3× the display; about 75 files a playlist. By code only: the sizes come
   * from Drive's own file information (Event Files / Board Buttons › Picture Info, written by the server), nothing is downloaded or sent anywhere. */
  var BOARD_PIC_MIMES = ['image/jpeg', 'image/png', 'image/bmp', 'image/x-ms-bmp', 'image/tiff'], BOARD_PLAYLIST_MAX = 75, BOARD_SHAPE_SLACK = 0.02, BOARD_SMALL = 0.75, BOARD_BIG = 3;
  /** "1920x1080" (or "1920 × 1080") → { w, h }; anything else → null. A board's own row or the text. */
  function boardSize(b) {
    var s = b && typeof b === 'object' ? str((b.row || b)['Picture Size'] || b.size || '') : str(b);
    var m = /^\s*(\d{2,5})\s*[x×X*]\s*(\d{2,5})\s*$/.exec(s); if (!m) return null;
    var w = Number(m[1]), h = Number(m[2]); return w >= 16 && h >= 16 && w <= 20000 && h <= 20000 ? { w: w, h: h } : null;
  }
  /** The cell's text for a width and a height ('' when either isn't a whole number from 16 to 20000: blank means no size). */
  function boardSizeValue(w, h) { var x = Math.round(Number(w)), y = Math.round(Number(h)); return str(w) !== '' && str(h) !== '' && x >= 16 && y >= 16 && x <= 20000 && y <= 20000 ? x + 'x' + y : ''; }
  /** What Drive said about a file (Picture Info: { w, h, mime }) or null when it hasn't been read yet. */
  function picInfo(row) {
    var s = str(row && row['Picture Info']); if (!s || s.charAt(0) !== '{') return null;
    var o; try { o = JSON.parse(s); } catch (e) { return null; }
    if (!o || typeof o !== 'object') return null;
    var w = Number(o.w), h = Number(o.h);
    return { w: w > 0 ? Math.round(w) : 0, h: h > 0 ? Math.round(h) : 0, mime: str(o.mime).toLowerCase().slice(0, 100) };
  }
  /** Picture Info's text from Drive's answer ({ mime, w, h }): '' when Drive didn't know the type. Only the size and the type are kept. */
  function picInfoValue(d) {
    d = d || {}; var mime = str(d.mime).toLowerCase().slice(0, 100); if (!mime) return '';
    var o = { mime: mime }, w = Math.round(Number(d.w)), h = Math.round(Number(d.h));
    if (w > 0 && h > 0) { o.w = w; o.h = h; }
    return JSON.stringify(o);
  }
  function boardDims(w, h) { return w + ' × ' + h; }
  /** The board check of one button (3489): files = [{ name, row, driveId, url }] in play order. Returns { on (the check applies: a Board with
   * files), fix (pictures with something to fix), unknown (sizes not read yet), reasons [plain words], items [{ name, codes }] }. A Playback
   * machine with no size or no board: on false. A board with no Picture Size: only the file type and the playlist's length are checked. */
  function boardCheck(board, files, o) {
    o = o || {};
    var out = { on: false, fix: 0, unknown: 0, reasons: [], items: [] };
    files = (files || []).filter(function (f) { return f && (str(f.driveId) || str(f.row && f.row['Drive ID'])); });
    if (!boardTakesSize(board) || (board.kind !== 'Board' && !boardSize(board)) || !files.length) return out;  // a Daktronics is checked once it has a size
    out.on = true;
    var bs = board.size && board.size.w ? board.size : boardSize(board), many = files.length > 1, R = bs ? bs.w / bs.h : 0, where = bs ? 'this ' + boardDims(bs.w, bs.h) + ' display' : 'the display';
    files.forEach(function (f, i) {
      var info = picInfo(f.row), who = many ? 'Picture ' + (i + 1) : (str(f.name) || 'The file'), codes = [];
      if (!info) { out.unknown++; out.items.push({ name: str(f.name), codes: ['unknown'] }); return; }
      var video = /^video\//.test(info.mime), pic = /^image\//.test(info.mime);
      if ((video || pic) && !(info.w && info.h)) { out.unknown++; out.items.push({ name: str(f.name), codes: ['unknown'] }); return; }  // bug-check: a picture with no size yet is never "ready"
      if (!video && BOARD_PIC_MIMES.indexOf(info.mime) < 0) {
        var what = pic ? info.mime.replace(/^image\//, '').replace(/^svg\+xml$/, 'svg').toUpperCase() + ' picture' : /pdf/.test(info.mime) ? 'PDF' : /presentation|slides/.test(info.mime) ? 'slide deck' : 'file the display can’t play';
        codes.push('type'); out.reasons.push(who + ' is a' + (/^[AEIOU]/.test(what) ? 'n ' : ' ') + what + ': the display reads JPG, PNG, BMP or TIFF pictures' + (/slide deck/.test(what) ? '; Slides to pictures… turns it into them' : '') + '.');
      }
      if (bs && info.w && info.h && (pic || video)) {
        var r = info.w / info.h, dims = boardDims(info.w, info.h);
        if (Math.abs(r / R - 1) > BOARD_SHAPE_SLACK) {
          codes.push(r < R ? 'tall' : 'wide');
          out.reasons.push(r < R ? who + ' is ' + (r < 1 ? 'tall' : 'narrower than the display') + ' (' + dims + '): on ' + where + ' it shows with ' + (r < R * 0.7 ? 'wide ' : '') + 'black sides.'
            : who + ' is wider than the display (' + dims + '): on ' + where + ' it shows with black bars above and below.');
        }
        var fit = Math.min(bs.w / info.w, bs.h / info.h);
        if (fit * BOARD_SMALL > 1) { codes.push('small'); out.reasons.push(who + ' is small (' + dims + '): on ' + where + ' it’s stretched ' + (Math.round(fit * 10) / 10) + ' times and looks blurry.'); }
        else if (info.w > bs.w * BOARD_BIG || info.h > bs.h * BOARD_BIG) { codes.push('big'); out.reasons.push(who + ' is very big (' + dims + '): over 3 times ' + where + '; Daktronics asks for the display’s own size.'); }
      }
      if (codes.length) out.fix++;
      out.items.push({ name: str(f.name), codes: codes });
    });
    if (files.length > BOARD_PLAYLIST_MAX) { out.fix++; out.reasons.push('It has ' + files.length + ' pictures: a Daktronics playlist holds about ' + BOARD_PLAYLIST_MAX + '. Split it in two.'); }
    return out;
  }
  /** A recurring button's check (its board, its one file). */
  function boardSeasonCheck(M, b) { return boardCheck(b && M.boardByKey ? M.boardByKey[b.board] : null, b ? [{ name: b.name, row: b.row, driveId: b.driveId }] : []); }
  /** The tag on a button: { text, level: ok|warn|muted|'' }. */
  function boardCheckTag(c) {
    if (!c || !c.on) return { text: '', level: '' };
    if (c.fix) return { text: c.fix + ' to fix', level: 'warn' };
    if (c.unknown) return { text: 'Size not read yet', level: 'muted' };
    return { text: 'Ready for the display', level: 'ok' };
  }
  /* ---- R-94 part 2a (decisions 3494, 3495): Play as and its seconds, kept in each row's Data under its own key, beside the Broadcast Engine's
   * lineage. Removed by Q-070 (see below); old rows keep the key. */
  var BOARD_PLAY_KEY = 'piraiders.board', BOARD_SEC = 8, BOARD_SEC_MIN = 1, BOARD_SEC_MAX = 600;
  function boardDataObj(data) {
    var s = str(data); if (!s || s.charAt(0) !== '{') return {};
    try { var o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
  }
  /** Seconds a picture shows: a whole number from 1 to 600, or 0 when it isn't one. */
  function boardSecs(v) {  // bug-check: "-30" or "1e2" is not a number of seconds; "8", "8 s" and "7.5" are
    var s = str(v).trim().replace(/\s*(s|secs?|seconds?)$/i, ''); if (!/^\d{1,4}(\.\d+)?$/.test(s)) return 0;
    var n = Math.round(Number(s)); return n >= BOARD_SEC_MIN && n <= BOARD_SEC_MAX ? n : 0;
  }
  /** A file name Windows takes: no \\ / : * ? " < > |, and no dot or space at the end (bug-check). */
  function boardFileSafe(s, max) { return fileText(s).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).replace(/[. ]+$/, ''); }
  /** One row's Play as: { play: 'step'|'show'|'', sec (0 = not set) }. */
  function boardPlayOf(row) {
    var o = boardDataObj(row && row.Data)[BOARD_PLAY_KEY];
    if (!o || typeof o !== 'object') return { play: '', sec: 0 };
    return { play: o.play === 'step' ? 'step' : o.play === 'show' ? 'show' : '', sec: boardSecs(o.sec) };
  }
  /** A row's Data with Play as set (every other key, the Engine's lineage too, kept as it was). */
  function boardPlayData(data, play, sec) {
    var o = boardDataObj(data); o[BOARD_PLAY_KEY] = { play: play === 'step' ? 'step' : 'show', sec: boardSecs(sec) || BOARD_SEC };
    return JSON.stringify(o);
  }
  /* Q-070: Play as… (Slideshow on a Daktronics timer, Step through as one Daktronics button a picture) is gone: a slideshow never goes to a
   * Daktronics machine. The key stays readable on old rows (boardPlayOf) and is carried along untouched; nothing reads it to decide anything. */
  /* ---- R-94 part 2a (decision 3493): Download for the board. The files of an event's board (or one button) in play order, named so the
   * Daktronics computer lists them that way: "01 Senior night.jpg", a slideshow's "03 Sponsor slides 01.png". Links with no Drive file and
   * Google files (a slide deck: Slides to pictures first) are left out, with why. */
  var BOARD_ZIP_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/bmp': 'bmp', 'image/x-ms-bmp': 'bmp', 'image/tiff': 'tif', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/quicktime': 'mov' };
  function boardZipList(w, buttonKey) {
    var out = { files: [], skipped: [] }, n = 0;
    var bs = (w && w.buttons || []).filter(function (b) { return !boardSlideshow(b) && (!buttonKey || b.key === buttonKey || b.keys.indexOf(str(buttonKey)) >= 0); });  // Q-070: a slideshow never goes to Daktronics (left out quietly)
    var total = 0; bs.forEach(function (b) { total += b.files.length; });
    var pad = function (i, wd) { var s = String(i); while (s.length < wd) s = '0' + s; return s; }, wd = Math.max(2, String(total).length);
    bs.forEach(function (b) {
      var label = boardFileSafe(b.label, 60) || 'Media', many = b.files.length > 1, mw = Math.max(2, String(b.files.length).length);
      b.files.forEach(function (f, i) {
        var id = str(f.row['Drive ID']) || driveFileId(str(f.row.Link)), info = picInfo(f.row), who = many ? b.label + ' ' + (i + 1) : b.label;
        if (!id) { out.skipped.push({ name: who, why: 'a link, not a file in Drive' }); return; }
        if (slideDeckLike(f) || /^application\/vnd\.google-apps\./.test(info ? info.mime : '')) { out.skipped.push({ name: who, why: 'a slide deck: Slides to pictures… first' }); return; }
        var ext = (info && BOARD_ZIP_EXT[info.mime]) || officeExt(f.name) || '';  // R-94 part 2b: the file's real type first (a copy made by Fit to the board… is a JPG under its old name)
        n++;
        if (b.steady && !many && !out.files.some(function (x) { return norm(x.name) === norm(b.steady); })) { out.files.push({ key: f.key, driveId: id, name: b.steady, steady: true }); return; }  // Q-022: a hype video keeps one name, so the laptop's button never needs pointing again
        out.files.push({ key: f.key, driveId: id, name: pad(n, wd) + ' ' + label + (many ? ' ' + pad(i + 1, mw) : '') + (ext ? '.' + ext : '') });
      });
    });
    return out;
  }
  /** The zip's name: "Display – Senior Night, Fri Oct 30" (one button: its label first). */
  function boardZipName(ev, b) { return boardFileSafe((b ? b.label + ' – ' : 'Display – ') + str(ev && ev.name) + (ev && isDate(ev.date) ? ', ' + fmtDate(ev.date) : ''), 120) || 'Board'; }
  /* ---- R-94 part 2b (decisions 3491, 3492): Fit to the board… and Slides to pictures at the board's size. Apps Script can't resize a picture, so
   * the page draws it on a canvas at the board's exact size (Fit: the whole picture, black sides; Fill: the board covered, the edges cut) and sends
   * back a JPG; the server keeps it in a "For the board" folder beside the original, which is never changed. The rules are here. */
  var BOARD_FIT_FOLDER = 'For the board', BOARD_FIT_JPG = 0.92, BOARD_FIT_MAX = 15 * 1024 * 1024, BOARD_FIT_DRAWS = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/x-ms-bmp'];
  /** Where a picture of sw × sh goes on a board of bw × bh, as the canvas's drawImage arguments { sx, sy, sw, sh, dx, dy, dw, dh } (whole pixels
   * for the board side). mode 'fill' covers the board and cuts the edges evenly; anything else fits it whole, centred. null for a size that isn't one. */
  function boardFitRect(sw, sh, bw, bh, mode) {
    sw = Number(sw); sh = Number(sh); bw = Math.round(Number(bw)); bh = Math.round(Number(bh));
    if (!(sw > 0 && sh > 0 && bw > 0 && bh > 0)) return null;
    if (mode === 'fill') { var kf = Math.max(bw / sw, bh / sh), cw = bw / kf, ch = bh / kf; return { sx: (sw - cw) / 2, sy: (sh - ch) / 2, sw: cw, sh: ch, dx: 0, dy: 0, dw: bw, dh: bh }; }
    var k = Math.min(bw / sw, bh / sh), dw = Math.max(1, Math.min(bw, Math.round(sw * k))), dh = Math.max(1, Math.min(bh, Math.round(sh * k)));
    return { sx: 0, sy: 0, sw: sw, sh: sh, dx: Math.floor((bw - dw) / 2), dy: Math.floor((bh - dh) / 2), dw: dw, dh: dh };
  }
  /** The copy's name (no extension): "Senior night 04.png" on a 1920 × 1080 board → "Senior night 04 1920x1080" (a size already in the name is
   * replaced, so fitting again never stacks them). */
  function boardFitName(name, size) {
    var base = fileText(name).replace(/\.(jpe?g|png|gif|bmp|tiff?|webp|heic|heif)$/i, '').replace(/\s+\d{2,5}x\d{2,5}$/, '');
    return (boardFileSafe(base, 100) || 'Picture') + (size && size.w ? ' ' + size.w + 'x' + size.h : '');
  }
  /** What Fit to the board… would do to a button (b: a boardWork button) on its board: { size, files: [{ key, name, driveId }] (the pictures to
   * copy, in play order), ready (pictures already at the board's size), skipped: [{ name, why }] }. A picture already a JPG, PNG, BMP or TIFF at
   * exactly the board's size is left as it is; a video, a slide deck, a link or a file that isn't a picture is left out with why. No size: files []. */
  function boardFitWants(board, b) {
    var out = { size: boardTakesSize(board) ? (board.size && board.size.w ? board.size : boardSize(board)) : null, files: [], ready: 0, skipped: [] };
    if (!out.size || !b || !b.files) return out;
    var many = b.files.length > 1;
    b.files.forEach(function (f, i) {
      var id = str(f.row && f.row['Drive ID']) || str(f.driveId), info = picInfo(f.row), who = many ? b.label + ' ' + (i + 1) : str(b.label) || str(f.name), mime = info ? info.mime : '';
      if (!id) { out.skipped.push({ name: who, why: 'a link, not a file in Drive' }); return; }
      if (slideDeckLike(f) || /presentation|slides/.test(mime)) { out.skipped.push({ name: who, why: 'a slide deck: Slides to pictures… makes its pictures at the display’s size' }); return; }
      if (/^video\//.test(mime) || /\.(mp4|mov|m4v|avi|webm)$/i.test(str(f.name))) { out.skipped.push({ name: who, why: 'a video: the app can’t redraw it' }); return; }
      if (mime && !/^image\//.test(mime)) { out.skipped.push({ name: who, why: 'not a picture' }); return; }
      if (info && info.w === out.size.w && info.h === out.size.h && BOARD_PIC_MIMES.indexOf(mime) >= 0) { out.ready++; return; }
      out.files.push({ key: str(f.key), name: str(f.name), driveId: id });
    });
    return out;
  }
  /** The edit that puts a copy on a button's row: its file, size and not loaded yet. The row's Name stays (bug-check: a slideshow plays in the
   * order of its names, and a button with no Button label is named by it), so the play order, the label and Play as never change; the copy's own
   * name in Drive carries the size. */
  function boardFitFields(made, size, now) {
    made = made || {};
    return { 'Drive ID': str(made.id), Link: isWebLink(made.url) ? str(made.url) : '',
      'Picture Info': picInfoValue({ mime: 'image/jpeg', w: size && size.w, h: size && size.h }), 'Added At': str(now).slice(0, 16), 'On Board': false };
  }
  /** A new season button. */
  function boardButtonRow(o) {
    o = o || {};
    return { 'Button Key': str(o.key), 'Board Key': str(o.board), Label: cleanText(fileText(o.label || importBase(o.name))).slice(0, 60) || 'Media', Name: fileText(o.name).slice(0, 120), Link: str(o.link), 'Drive ID': str(o.driveId),
      'Event Types': str(o.types), School: str(o.school), 'Season From': '', 'Season To': '', 'Contact Key': str(o.contact), Active: true, 'Loaded For': '', Notes: '', 'Updated At': str(o.now) };
  }
  /** A season button plays at this event (1878): an active button on an active board, the event at the board's venue (when it has one), of one of
   * its types (blank = any), its school (blank = both), inside its season (MM-DD, like a sponsor's). Cancelled and old events never. */
  function seasonButtonFits(M, b, ev) {
    var bd = b && M.boardByKey && M.boardByKey[b.board];
    if (!b || !b.active || !bd || !bd.active || !ev || ev.cancelled || ev.old || !isDate(ev.date)) return false;
    if (bd.venue && norm(ev.venue) !== norm(bd.venue)) return false;
    return gameFits(M, b, ev);  // R-125 part 4b: the one rule recurring files use too. 2.68.0 (your Change on 1896): a school's button plays at its home games only; a crosstown game is the home school's, like any game
  }
  function seasonButtonsFor(M, ev) { return (M.boardButtons || []).filter(function (b) { return seasonButtonFits(M, b, ev); }); }
  /** An event's board work: { any, board, buttons [{ key, keys, label, name, files, onBoard, url, file }], loaded, ticked (the event's own tick), left, season }.
   * 2.68.0 (1897, your note on 1887): files with the same label are one button (a slideshow of PNGs played in the Daktronics playlist mode), with one
   * Loaded tick; a button is loaded when every file in it is. */
  function boardWork(M, ev) {
    if (!ev) return { any: false, board: null, buttons: [], loaded: false, ticked: false, left: 0, season: [] };
    var buttons = [], byLabel = {};
    eventFiles(M, ev).filter(function (f) { return f.kind === 'Board'; }).forEach(function (f) {
      var label = str(f.row.Button) || f.name, k = norm(label) || f.key, b = byLabel[k];
      if (!b) { b = byLabel[k] = { key: f.key, keys: [], label: label, name: f.name, files: [], onBoard: true, url: f.url, file: f }; buttons.push(b); }
      b.keys.push(f.key); b.files.push(f); if (!bool(f.row['On Board'])) b.onBoard = false;
    });
    buttons.forEach(function (b) {
      if (b.files.length < 2) return;
      b.files.sort(function (x, y) { return x.name.localeCompare(y.name, undefined, { numeric: true }) || x.key.localeCompare(y.key); });
      b.key = b.files[0].key; b.file = b.files[0]; b.url = b.file.url; b.name = b.files.length + ' files';
    });
    // R-158 part 1 (decision 3076): a button some of whose files are On Board and some not was loaded once and got a new file since:
    // "Updated <date> · reload it" (the newest Added At of its files not loaded yet). The event-wide tick (old rows) still means all loaded.
    buttons.forEach(function (b) {
      var on = b.files.filter(function (f) { return bool(f.row['On Board']); }), off = b.files.filter(function (f) { return !bool(f.row['On Board']); });
      b.updated = on.length && off.length && !ev.boardLoaded ? (off.map(function (f) { return dayOf(str(f.row['Added At'])) || ''; }).sort().pop() || dayOf(M.now)) : '';
    });
    // Q-070: a slideshow stays on the game quietly: nothing to load on Daktronics, so no Loaded tick counts it and the board check doesn't apply
    buttons.forEach(function (b) { b.slideshow = boardSlideshow(b); if (b.slideshow) b.updated = ''; });
    var left = buttons.filter(function (b) { return !b.onBoard && !b.slideshow; }).length;
    var board = ev.boardKey && M.boardByKey ? M.boardByKey[ev.boardKey] || null : null;
    buttons.forEach(function (b) { b.check = b.slideshow ? boardCheck(null, []) : boardCheck(board, b.files); });  // R-94 part 1 (3489, 3490)
    return { any: !!ev.boardOnly || !!ev.boardKey || buttons.length > 0, board: board, buttons: buttons, ticked: !!ev.boardLoaded,
      loaded: !!ev.boardLoaded || (buttons.length > 0 && !left), left: left, dak: buttons.filter(function (b) { return !b.slideshow; }).length, season: seasonButtonsFor(M, ev), fix: buttons.filter(function (b) { return b.check.fix > 0; }).length };
  }
  /** Every event this school year with board work (the Board view, the To-do, the weekly email), by date. Old events never. */
  function boardEvents(M) {
    return (M.events || []).concat(M.boardEvents || []).filter(function (ev) { return !ev.old && boardWork(M, ev).any; })
      .sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
  }
  /** 2.104.0 (R-121 part 3): a new board event's date: the first day from `from` (inside the school year) with no event on it,
   * cancelled ones aside. A year with every day taken (never) or a closed year gives its first or last day. */
  function nextOpenDate(M, from) {
    var yr = yearRange(M), d = dayOf(from) || yr.from, taken = {};
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) { if (ev.date && !ev.cancelled) taken[ev.date] = 1; });
    if (d < yr.from) d = yr.from; if (d > yr.to) return yr.to;
    for (var start = d; d <= yr.to; d = addDays(d, 1)) if (!taken[d]) return d;
    return start;
  }
  /** n school days before a date (weekends and Home › Settings › School calendar's holidays don't count). */
  function schoolDaysBefore(date, n, off) {
    var d = dayOf(date); off = off || {};
    while (n > 0) { d = addDays(d, -1); var w = weekday(d); if (w !== 0 && w !== 6 && !off[d]) n--; }
    return d;
  }
  function boardDays(S) { var v = num(str((S || {})[BOARD_DAYS_KEY])); return v === null ? BOARD_DAYS : Math.max(1, Math.min(30, Math.round(v))); }
  /** The day to have it loaded by (1871): Settings › To-do Board Days school days before (3). */
  function boardLoadBy(M, ev) { return isDate(ev && ev.date) ? schoolDaysBefore(ev.date, boardDays(M.settings), daysOffSet(M.settings['Hiring Days Off'])) : ''; }
  /** Where it stands: { level: ok|warn|late|past|cancel, text }. */
  function boardStatus(M, ev, w) {
    w = w || boardWork(M, ev);
    var today = dayOf(M.now), by = boardLoadBy(M, ev);
    if (ev.cancelled) return { level: 'cancel', text: 'Cancelled' };
    if (w.loaded) return { level: isDate(ev.date) && ev.date < today ? 'past' : 'ok', text: 'Loaded' };
    if (isDate(ev.date) && ev.date < today) return { level: 'past', text: 'Not marked loaded' };
    // B-11 (EV-07): red says why ("overdue", "due today"), never only a date
    if (!w.buttons.length && !w.ticked) return { level: by && by <= today ? 'late' : 'warn', text: 'No media yet' + (by ? ' · ' + (by <= today ? boardLateWord(by, today) + ', ' : '') + 'load by ' + fmtDate(by, { weekday: false }) : '') };
    return { level: by && by < today ? 'late' : 'warn', text: (by && by < today ? 'Overdue · ' : '') + (w.left === w.dak ? (by && by < today ? 'load by ' : 'Load by ') : plural(w.left, 'button') + ' to load · by ') + fmtDate(by, { weekday: false }) };
  }
  /** "overdue" when the load-by day has passed, "due today" on it (B-11, EV-07). */
  function boardLateWord(by, today) { return by < today ? 'overdue' : 'due today'; }
  /** The season buttons still to load this school year, by board: [{ board, buttons, first (the first event they play at), due }]. */
  function seasonToLoad(M) {
    var out = [], all = (M.events || []).concat(M.boardEvents || []);
    (M.boards || []).forEach(function (bd) {
      if (!bd.active) return;
      var bs = (M.boardButtons || []).filter(function (b) { return b.board === bd.key && b.active && b.loadedFor !== M.year; });
      var first = '';
      bs = bs.filter(function (b) {
        var evs = all.filter(function (e) { return seasonButtonFits(M, b, e); }).map(function (e) { return e.date; }).sort();  // bug-check: the year's first, so the item's due date (and your tick) holds as games pass
        if (evs.length && (!first || evs[0] < first)) first = evs[0];
        return evs.length > 0;
      });
      if (bs.length) out.push({ board: bd, buttons: bs, first: first, due: schoolDaysBefore(first, boardDays(M.settings), daysOffSet(M.settings['Hiring Days Off'])) });
    });
    return out;
  }
  /* ---- R-180 part 1 (row 24t; decisions 3858–3860, 3863, 3866, 3867, 3869): Library › Board by sport, not by event. A sport is listed when it
   * plays home games in front of a scoreboard (schoolBoardOf: the game's own board or the active Board at its venue; playback machines don't
   * count), one entry per sport per board. Its set is the Recurring buttons on that board whose Event types name the sport (blank = every sport,
   * an "all sports" button); loaded once a school year (Board Buttons › Loaded For). Nothing new is saved: it comes from the games and boards. */
  /** A sport's id on the screen: 's:<board key>:<event type, lower case>'. */
  function boardSportId(boardKey, type) { return 's:' + str(boardKey) + ':' + norm(type); }
  /** A game's place by sport: { board, sport } or null (a Board only event, a crew event with no opponent, JV, away, from another year, no board). */
  function boardSportGame(M, ev) {
    if (!ev || ev.boardOnly || ev.old || !isDate(ev.date) || !ev.typeRule || !ev.typeRule.opponent) return null;
    if (notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M)) return null;
    var bd = schoolBoardOf(M, ev); return bd ? { board: bd, sport: str(ev.type) || 'Game' } : null;
  }
  /** Does this recurring button belong to that sport's set? (its board; one of its Event types, or none: every sport) */
  function boardSetHas(b, boardKey, sport) {
    return !!b && b.active && b.board === boardKey && (!b.types.length || b.types.some(function (t) { return norm(t) === norm(sport); }));
  }
  /** A game's row under its sport: { ev, own (its own buttons, boardWork's), work, status { level, text } }. A game with no buttons of its own
   * plays the set: Ready once the set is loaded (3863). setLeft: the set's buttons not loaded this year. */
  function boardSportRow(M, ev, setLeft) {
    var w = boardWork(M, ev), today = dayOf(M.now), st;
    if (ev.cancelled) st = { level: 'cancel', text: 'Cancelled' };
    else if (ev.date < today) st = { level: 'past', text: 'Played' };
    else if (w.buttons.length || (w.any && !w.season.length)) st = libraryStatus(M, ev, 'board');
    else st = !w.season.length ? { level: 'quiet', text: 'Nothing to load' } : { level: 'ok', text: 'Ready' };
    if (st.level === 'ok' && setLeft) st = { level: 'warn', text: 'Set: ' + setLeft + ' to load' };
    return { ev: ev, own: w.buttons, work: w, status: st };
  }
  /** Library › Board's list: { all (every sport), sports: [{ id, board, sport, set, loaded, left, games, rows, coming, next, from, to, due, status }]
   * (the sports with home games to come), done (finished seasons, Q-021), other (Board only events and any event with board work that isn't a
   * sport's game, 3866), toLoad (sports and other events waiting on you) }. Sorted by board, then sport. */
  function boardSports(M) {
    var today = dayOf(M.now), by = {}, order = [], due = {}, inSport = {};
    seasonToLoad(M).forEach(function (x) { due[x.board.key] = x.due; });
    (M.events || []).forEach(function (ev) {
      var g = boardSportGame(M, ev); if (!g) return;
      var id = boardSportId(g.board.key, g.sport), s = by[id];
      if (!s) { s = by[id] = { id: id, board: g.board, sport: g.sport, games: [] }; order.push(s); }
      s.games.push(ev);
    });
    var all = order.map(function (s) {
      s.games.sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key); });
      // bug-check: only buttons that play at one of its games (their school and season too, as the To-do's seasonToLoad), so a sport never asks for one no game plays
      s.set = (M.boardButtons || []).filter(function (b) { return boardSetHas(b, s.board.key, s.sport) && s.games.some(function (e) { return seasonButtonFits(M, b, e); }); });
      s.loaded = s.set.filter(function (b) { return b.loadedFor === M.year; }).length; s.left = s.set.length - s.loaded;
      s.reload = s.set.filter(function (b) { return !!boardSetUpdated(M, b); }).length;  // R-180 part 2 (3862)
      s.rows = s.games.map(function (ev) { return boardSportRow(M, ev, s.left); });
      var live = s.games.filter(function (e) { return !e.cancelled; });
      s.coming = live.filter(function (e) { return e.date >= today; });
      s.next = s.coming.length ? s.coming[0].date : ''; s.from = live.length ? live[0].date : ''; s.to = live.length ? live[live.length - 1].date : '';
      s.due = s.left ? due[s.board.key] || '' : '';
      var work = s.rows.filter(function (r) { return r.own.length || r.work.any; }), late = work.filter(function (r) { return r.status.level === 'late'; }).length;
      var waits = work.filter(function (r) { return r.status.level === 'warn' || r.status.level === 'late'; }).length;
      if (!s.coming.length) s.status = { level: 'past', text: s.from ? 'Season over' : 'No games' };
      else if (s.left) {
        var over = s.due && s.due < today;
        var fresh = s.left - s.reload, what = [fresh ? fresh + ' new to load' : '', s.reload ? s.reload + ' to reload' : ''].filter(Boolean).join(' · ');  // R-180 part 2 (3862)
        s.status = { level: over || late ? 'late' : 'warn', text: what + (over ? ' · overdue' : '') + (waits ? ' · ' + plural(waits, 'game') + ' too' : '') };
      } else if (waits) s.status = { level: late ? 'late' : 'warn', text: plural(waits, 'game') + ' to load' };
      else if (!s.set.length) s.status = { level: 'info', text: 'Set empty' + (s.from > today ? ' · season starts ' + fmtDate(s.from, { weekday: false }) : '') };
      else s.status = { level: 'ok', text: 'Set loaded' };
      s.games.forEach(function (e) { inSport[e.key] = s.id; });  // Q-021: every sport has its row, so every sport's game is on the screen
      return s;
    }).sort(function (a, b) { return a.board.name.localeCompare(b.board.name) || a.sport.localeCompare(b.sport) || a.id.localeCompare(b.id); });
    // Q-021 (his chat, Dec 1): every sport with home games to come is listed, nothing to load or not (the folded line is gone); a finished season
    // (no home game to come) is in done, shown only on his tick.
    var sports = all.filter(function (s) { return s.coming.length > 0; }), done = all.filter(function (s) { return !s.coming.length; });
    var other = boardEvents(M).filter(function (ev) { return !inSport[ev.key]; });
    var otherWait = other.filter(function (ev) { return !ev.cancelled && ev.date >= today && /^(warn|late)$/.test(boardStatus(M, ev).level); }).length;
    return { all: all, sports: sports, done: done, other: other, otherWait: otherWait, inSport: inSport,
      toLoad: sports.filter(function (s) { return s.status.level === 'warn' || s.status.level === 'late'; }).length };
  }
  /* ---- R-180 part 2 (row 24t; decisions 3861, 3862, 3865, 3868): the set edited on the sport, a reload after a new file, the visitor's logo. */
  /** Board Buttons › Loaded For after a loaded set button's file is replaced (3862): "reload <year>". Not a school year, so every rule that compares
   * Loaded For with the year (the set, the To-do, the engine) reads "not loaded"; the card reads it as "Updated <day> · reload it". */
  var BOARD_RELOAD_RE = /^reload (\d{4}-\d{4})$/;
  function boardReloadMark(year) { return 'reload ' + str(year); }
  /** The day a set button got a new file after it was loaded this school year (its Updated At), or ''. */
  function boardSetUpdated(M, b) {
    var m = b && BOARD_RELOAD_RE.exec(str(b.loadedFor)); if (!m || m[1] !== M.year) return '';
    return dayOf(b.row && b.row['Updated At']) || dayOf(M.now);
  }
  /** A new button in a sport's set (3868): on its board, Event types = the sport. */
  function boardSetButtonRow(s, o) {
    o = o || {};
    return boardButtonRow({ key: o.key, board: s.board.key, label: o.label, name: o.name, link: o.link, driveId: o.driveId, types: s.sport, now: o.now });
  }
  /** The fields that put a new file on a set button (Replace…): the file, its size to read again, and a reload when it was loaded this year (3862). */
  function boardSetReplaceFields(M, b, f, now) {
    f = f || {};
    return { Name: fileText(f.name).slice(0, 120), Link: isWebLink(f.link) ? str(f.link) : '', 'Drive ID': str(f.driveId), 'Picture Info': '', 'Updated At': str(now),
      'Loaded For': b.loadedFor === M.year || boardSetUpdated(M, b) ? boardReloadMark(M.year) : '' };
  }
  /** The visitor's logo for a sport's home game (3865): { school, name (the button's), id, link } when Library › Schools has the opponent's logo
   * (its girls' logo on a girls' game) and no board button on the game shows that file yet; else null. Only on his click, never by itself. */
  function boardVisitorLogo(M, ev) {
    if (!ev || ev.cancelled || !boardSportGame(M, ev)) return null;
    var t = eventSchools(M, ev), s = t.away; if (!s || (t.home && t.home.key === s.key)) return null;
    var l = schoolLogoFor(M, s, ev); if (!l || (!l.id && !isWebLink(l.link))) return null;  // bug-check: a link the file row can't keep is never offered
    var on = eventFiles(M, ev).some(function (f) { return f.kind === 'Board' && ((l.id && str(f.row['Drive ID']) === l.id) || (l.link && str(f.row.Link) === l.link)); });
    return on ? null : { school: s, name: (s.name + ' logo').slice(0, 60), id: str(l.id), link: str(l.link) };
  }
  /** Where an event sits on Library › Board: its sport's id, 'other' (Board only events and the rest with board work), or '' (nothing there). */
  function boardSportOf(M, ev, B) {
    if (!ev) return '';
    B = B || boardSports(M);
    return B.inSport[ev.key] || (B.other.indexOf(ev) >= 0 ? 'other' : '');
  }
  /** The To-do's season item names the sport (3869): "Volleyball’s set" / "Volleyball and Basketball’s sets". A button with no Event types
   * counts for every sport playing at its board. '' when no sport is found. */
  function boardSetWords(M, board, buttons) {
    var at = {}, names = [], B = boardSports(M);
    B.all.forEach(function (s) { if (s.board.key === board.key) at[norm(s.sport)] = s.sport; });
    var add = function (n) { if (n && !names.some(function (x) { return norm(x) === norm(n); })) names.push(n); };
    (buttons || []).forEach(function (b) { if (b.types.length) b.types.forEach(add); else Object.keys(at).forEach(function (k) { add(at[k]); }); });
    if (!names.length) return '';
    return joinAnd(names) + '’s set' + (names.length > 1 ? 's' : '');
  }
  /* ---- Row Q-014 (R-180, his Keep on 3858–3871): Download for the board and Email the buttons… for a sport's set (Library › Board › a sport),
   * as an event's. The same play-order names (boardZipList) and the same email rules (buttonEmail), over the set's recurring buttons. */
  /** A sport on Library › Board by its id (any sport, a finished season too), or null. B: boardSports(M), made when not given. */
  function boardSportById(M, id, B) {
    B = B || boardSports(M); id = str(id);
    return id ? B.all.filter(function (s) { return s.id === id; })[0] || null : null;
  }
  /** The set's files in play order (the set's order on the screen), as boardZipList: { files, skipped }; a button with no file yet is left out, with why. */
  function boardSetZipList(s) {
    var skipped = [], w = { board: s && s.board, buttons: [] };
    ((s && s.set) || []).forEach(function (b) {
      if (!b.driveId && !b.url) { skipped.push({ name: b.label, why: 'no file yet' }); return; }
      w.buttons.push({ key: b.key, keys: [b.key], label: b.label, steady: hypeButton(b) && b.driveId ? hypeSteadyName(s.board, b) : '', files: [{ key: b.key, row: b.row, name: b.name, url: b.url }] });
    });
    var out = boardZipList(w, '');
    out.skipped = skipped.concat(out.skipped);
    return out;
  }
  /** The set's zip name: "Display – Volleyball set, Montgomery Center board". */
  function boardSetZipName(s) { return boardFileSafe('Display – ' + str(s && s.sport) + ' set' + (s && s.board ? ', ' + s.board.name : ''), 120) || 'Board'; }
  /* ---- Q-022: hype videos from the Hype Videos folder onto their laptop buttons. He drops the videos in one Drive folder (Settings › Places ›
   * Boards, per school year); the app reads each name (school, sport, Girls or Boys, "Hype Video"), puts it on the button of that sport's set at
   * that school's board, and never guesses: a name it can't place waits for his pick. Settings it keeps: "Hype Videos Folder: <year>" (the folder),
   * "Hype Videos Skipped: <year>" (Drive IDs he left out), "Hype Load Steps: <year>" (the loading checklist's ticks per button). */
  var HYPE_VIDEO_RE = /\.(mp4|mov|m4v|avi|wmv|mkv|webm|mpe?g)$/i;
  var HYPE_GENDERED_RE = /\b(basketball|soccer|swim|swimming|diving|tennis|golf|track|cross country|lacrosse|powerlifting|bowling)\b/;
  /* Q-040 part 3a (decision L): two ticks. Copied to the drive is ticked by the machine's `delivered` report (hypeCopied) or by his hand; Button
   * tested is his one tick for the three old ones (pointed at the new file, plays on both screens, audio OK) and sets Loaded. */
  var HYPE_STEPS = ['Copied to the drive', 'Tested'];
  function hypeKey(kind, year) { return 'Hype ' + ({ folder: 'Videos Folder', skip: 'Videos Skipped', steps: 'Load Steps' })[kind] + ': ' + str(year); }
  /** A file from the folder worth reading: a video (by type or name), never desktop.ini or a folder. */
  function hypeIsVideo(f) {
    var n = str(f && f.name), m = str(f && f.mime);
    if (!n || /^desktop\.ini$/i.test(n) || /^\./.test(n) || m === 'application/vnd.google-apps.folder') return false;
    return /^video\//i.test(m) || HYPE_VIDEO_RE.test(n);
  }
  /** Which of our two schools a text names: 'east' (Wylie East, WEHS), 'high' (Wylie HS, Wylie High, WHS) or ''. */
  function hypeSide(t) {
    t = norm(t).replace(/[_.\-–—]+/g, ' ');
    if (/\bwylie east\b|\bwehs\b|\beast\b/.test(t)) return 'east';
    if (/\bwylie (hs|high)\b|\bwhs\b|\bwylie\b(?! (isd|east|independent))/.test(t)) return 'high';  // "Sample district Stadium" is the district's, not one school's
    return '';
  }
  /** Girls, Boys or '' from a text (Women's / Lady count as Girls, Men's as Boys). */
  function hypeGender(t) {
    t = norm(t).replace(/[’`]/g, '\'');
    if (/\b(girls?|women'?s?|womens|lady|ladies)\b/.test(t)) return 'Girls';
    if (/\b(boys?|men'?s?|mens)\b/.test(t)) return 'Boys';
    return '';
  }
  /** A video's name read: { hype (it says hype), side, gender, words (what's left: the sport) }. 4K, fixed, edit, V2, Re-Edit and the year are
   * ignored: "Wylie East HS Girls Basketball 2026 - Hype Video 4K fixed.mp4" → { hype, side 'east', gender 'Girls', words 'basketball' }. */
  function hypeRead(name) {
    var base = norm(str(name).replace(HYPE_VIDEO_RE, '')).replace(/[’`]/g, '\'').replace(/[_.\-–—()\[\],+&\/]+/g, ' ');
    var words = base.replace(/\b20\d\d( ?20)?(\d\d)?\b/g, ' ').replace(/\b(4k|uhd|1080p?|720p?|hd|fixed|final|edit(ed)?|re ?edit|v\d+|version \d+|copy|new|updated?)\b/g, ' ')
      .replace(/\b(wylie|east|high school|high|hs|wehs|whs|school)\b/g, ' ').replace(/\b(hype|video|videos|intro)\b/g, ' ')
      .replace(/\b(girls?|women'?s?|womens|lady|ladies|boys?|men'?s?|mens)\b/g, ' ').replace(/\b\d{1,2}\b/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();  // \d{1,2}: a copy's "(1)"
    return { hype: /\bhype\b/.test(base), side: hypeSide(base), gender: hypeGender(base), words: words };
  }
  /** A board's school side: its School, else its name or venue. */
  function hypeBoardSide(b) { return b ? hypeSide(b.school) || hypeSide(b.name) || hypeSide(b.venue) : ''; }
  /** The one school whose home games these all are, or '': a Daktronics whose row and venue don't say a school. */
  function hypeHomeSide(games) {
    var sides = (games || []).map(function (ev) { return hypeSide(ev.home) || (norm(ev.home) === 'high' ? 'high' : ''); });
    return sides.length && sides.every(function (x) { return x === sides[0]; }) ? sides[0] : '';
  }
  /** A sport type without its Girls / Boys words, as typed: "Girls Basketball" → "Basketball" (the laptop's tab). */
  function hypeTab(sport) {
    var t = str(sport).replace(/\b(girls?|women'?s|womens|lady|ladies|boys?|men'?s|mens)\b/ig, ' ').replace(/\s+/g, ' ').trim();
    return t || str(sport);
  }
  /** The places a hype video can go: one per sport at a board (boardSports' all) and Girls / Boys where the sport splits. Each { id, s (the
   * sport), side, gender, label (the button's words), tab, button (a set button already called that, which keeps the laptop's own words) }. */
  function hypeTargets(M, B, gyms) {
    B = B || boardSports(M);
    var out = [];
    B.all.concat(gyms ? hypeGymSports(M) : []).forEach(function (s) {
      if (!s.board || (!s.board.fresh && !boardIsDisplay(M, s.board))) return;
      var g = hypeGender(s.sport), tab = hypeTab(s.sport), side = s.board.fresh ? s.side : hypeBoardSide(s.board) || (s.board.kind === 'Board' ? '' : hypeHomeSide(s.games));
      var gs = g ? [g] : HYPE_GENDERED_RE.test(norm(tab)) ? ['Girls', 'Boys'] : [''];
      gs.forEach(function (gen) {
        var own = (M.boardButtons || []).filter(function (b) { return b.board === s.board.key && boardSetHas(b, s.board.key, s.sport) && b.types.length && /\bhype\b/i.test(b.label) && hypeGender(b.label) === gen && (hypeFollowsFootball(s.sport) || !hypeSpirit(b.label).length); });  // a Band or Cheer video in Football's set is never Football's own
        var label = own.length ? own[0].label : ((gen ? gen + ' ' + tab : s.sport) + ' Hype Video').replace(/\s+/g, ' ').trim();  // the laptop says Girls / Boys, even for Women's Basketball
        out.push({ id: s.id + (gen ? ':' + gen.toLowerCase() : ''), s: s, side: side, gender: gen, label: label, tab: tab, button: own[0] || null,
          pick: ((gen ? gen + ' ' + tab : s.sport) + ' (' + (s.board.venue || s.board.name) + ')').replace(/\s+/g, ' ').trim() });
      });
    });
    var spirit = hypeSpiritTargets(M, out);
    return out.filter(function (t) { return !hypeFollowsFootball(t.s.sport) || !spirit.some(function (x) { return x.side === t.side; }); }).concat(spirit);
  }
  /** The Band and Cheer places: a program that follows football (hypeFollowsFootball) plays at its school's home football games, so its video
   * is media in Football's set with that Home school. The set's rule picks the games (seasonButtonFits), so a game added, moved or cancelled
   * later is right by itself. One per program and school where football plays: this year's programs on Hype videos, plus Band and Cheer. Each is
   * a target as hypeTargets gives, with spirit (its hypeSpirit words), school (the games' Home school) and types (the football types there). */
  function hypeSpiritTargets(M, targets) {
    var places = {}, order = [], out = [];
    targets.forEach(function (t) {
      if (!hypeIsFootball(t.s.sport)) return;
      (t.s.games || []).forEach(function (ev) {
        var side = hypeSide(ev.home) || (norm(ev.home) === 'high' ? 'high' : ''); if (ev.cancelled || !side) return;
        var k = hypePlaceKey(t) + '|' + norm(ev.home), p = places[k];
        if (!p) { p = places[k] = { s: t.s, side: side, school: str(ev.home), types: [] }; order.push(p); }
        if (p.types.indexOf(t.s.sport) < 0) p.types.push(t.s.sport);
      });
    });
    if (!order.length) return out;
    var rows = (M.db && M.db[HYPE_PROJECT_TABLE] || []).filter(function (r) { return str(r['School Year']) === M.year && hypeFollowsFootball(r.Sport); });
    order.forEach(function (p) {
      var programs = [], seen = {};
      rows.forEach(function (r) {
        if ((hypeSide(r.School) || (norm(r.School) === 'high' ? 'high' : '')) !== p.side || seen[norm(r.Sport)]) return;
        seen[norm(r.Sport)] = 1; programs.push(str(r.Sport));
      });
      ['Band', 'Cheer'].forEach(function (n) { if (!programs.some(function (x) { return hypeSpirit(x).indexOf(norm(n)) >= 0; })) programs.push(n); });
      var bd = p.s.board, bdSide = bd.fresh ? '' : hypeBoardSide(bd);
      programs.forEach(function (n) {
        var words = hypeSpirit(n), sig = words.join('|');
        var own = bd.fresh ? null : (M.boardButtons || []).filter(function (b) {
          if (!b.types.length || !p.types.some(function (t) { return boardSetHas(b, bd.key, t); }) || !/\bhype\b/i.test(b.label) || hypeSpirit(b.label).join('|') !== sig) return false;
          return b.school ? norm(b.school) === norm(p.school) : (hypeSide(b.label) || bdSide) === p.side;  // one with no Home school counts only when its words or its board say whose it is
        })[0] || null;
        out.push({ id: p.s.id + ':' + norm(p.school) + ':' + norm(n), s: p.s, side: p.side, gender: '', tab: n, button: own, spirit: words, school: p.school, types: p.types,
          label: own ? own.label : ((bdSide === p.side ? '' : hypeSchoolCode(p.school) + ' ') + n + ' Hype Video'), pick: n + ', ' + p.school + ' home football (' + (bd.venue || bd.name) + ')' });
      });
    });
    return out;
  }
  function hypeGymSports(M) {
    var boards = {}, by = {}, order = [];
    (M.events || []).forEach(function (ev) {
      if (!ev || ev.boardOnly || ev.old || ev.cancelled || !isDate(ev.date) || !ev.typeRule || !ev.typeRule.opponent) return;
      if (notOurGame({ name: ev.name, away: ev.away, type: ev.type }, M) || schoolBoardOf(M, ev)) return;
      var v = str(ev.venue), vk = norm(v), sport = str(ev.type); if (!vk || !sport) return;
      var bd = boards[vk] = boards[vk] || { key: '', name: cleanText(v + ' display').slice(0, 60), kind: 'Board', venue: v, school: '', active: true, serves: [], fresh: true,
        daks: (M.boards || []).filter(function (b) { return b.active !== false && boardKindOf(b.kind) === 'Daktronics Playback' && systemVenues(M, b).indexOf(vk) >= 0; }) };
      if (!bd.daks.length) return;  // no Daktronics there: nothing would play it
      if (bd.note === undefined) bd.note = 'new: adds ' + bd.name + ', played by its ' + joinAnd(bd.daks.map(function (d) { return d.name; }));
      var id = 'g:' + vk + ':' + norm(sport), s = by[id], side = hypeSide(ev.home) || (norm(ev.home) === 'high' ? 'high' : '');
      if (!s) { s = by[id] = { id: id, board: bd, sport: sport, side: side, games: [] }; order.push(s); }
      else if (s.side !== side) s.side = '';
      s.games.push(ev);
    });
    return order.sort(function (a, b) { return a.board.name.localeCompare(b.board.name) || a.sport.localeCompare(b.sport); });
  }
  function hypePlaceKey(t) { return t.s.board.key || 'new:' + norm(t.s.board.venue); }
  /** Where one video goes: { target, why } — a target only when exactly one fits; else why it waits for his pick (never a guess). */
  function hypePlace(T, rd) {
    var wait = function (why, todo) { return { target: null, why: why + ': ' + todo }; };
    if (!rd.hype) return wait('Its name doesn’t say hype', 'pick its sport if it is one, or leave it out');  // bug-check: only labeled hype videos are placed
    if (/\b(jv|junior varsity|freshman|freshmen|frosh|9th|sub ?varsity|b team)\b/.test(rd.words)) return wait('Its name says JV or freshman', 'leave it out, or pick the varsity sport');  // never on a varsity button by itself (Core.notOurGame's rule)
    if (!rd.words) return wait('Its name has no sport', 'pick one, or leave it out');
    var program = hypeSpirit(rd.words);
    if (program.length && T.some(function (t) { return t.spirit; })) return hypePlaceSpirit(T, rd, program, wait);
    var sport = T.filter(function (t) {
      if (t.spirit) return false;
      var w = norm(hypeTab(t.s.sport)); if (!w) return false;
      return (' ' + rd.words + ' ').indexOf(' ' + w + ' ') >= 0 || w.split(' ').every(function (p) { return (' ' + rd.words + ' ').indexOf(' ' + p + ' ') >= 0; });
    });
    if (!sport.length) return wait('No home game of this sport at a Daktronics this year', 'pick another, or leave it out');
    var tab = hypeTab(sport[0].s.sport);
    if (rd.side) {  // a board whose school the app can't tell still takes a video when no board of that school fits
      var at = sport.filter(function (t) { return t.side === rd.side; }), open = sport.filter(function (t) { return !t.side; });
      if (!at.length && !open.length) return wait('That school has no home ' + tab + ' game this year', 'pick another, or leave it out');
      sport = at.length ? at : open;
    }
    var sides = {}; sport.forEach(function (t) { sides[t.side + '|' + hypePlaceKey(t)] = 1; });
    if (Object.keys(sides).length > 1) return rd.side ? wait('Two places fit', 'pick the right one') : wait('Its name has no school', 'pick the right one');
    var split = sport.some(function (t) { return t.gender; });
    if (split) {
      if (!rd.gender) return wait('Its name says neither Girls nor Boys', 'pick the right one');
      sport = sport.filter(function (t) { return t.gender === rd.gender; });
      if (!sport.length) return wait('No ' + rd.gender + ' ' + tab + ' there', 'pick another, or leave it out');
    }
    return sport.length === 1 ? { target: sport[0], why: '' } : wait('Two sports fit', 'pick the right one');
  }
  /** Where a Band or Cheer video goes: the program its name fits best, at its school's home football games. */
  function hypePlaceSpirit(T, rd, program, wait) {
    var shared = function (t) { return t.spirit.filter(function (w) { return program.indexOf(w) >= 0; }).length; };
    var fit = T.filter(function (t) { return t.spirit && shared(t); });
    if (!fit.length) return wait('No program called that this year', 'add it with Add programs… on Hype videos, pick another, or leave it out');
    if (!rd.side) return wait('Its name has no school', 'pick the right one');
    fit = fit.filter(function (t) { return t.side === rd.side; });
    if (!fit.length) return wait('That school has no such program with a home football game this year', 'pick another, or leave it out');
    var score = function (t) { return shared(t) * 10 - t.spirit.length; }, top = Math.max.apply(null, fit.map(score));  // the most words in common, then the fewest it doesn't say
    fit = fit.filter(function (t) { return score(t) === top; });
    return fit.length === 1 ? { target: fit[0], why: '' } : wait('Two places fit', 'pick the right one');
  }
  function hypeJson(v, dflt) { try { var o = JSON.parse(str(v)); return o && typeof o === 'object' ? o : dflt; } catch (e) { return dflt; } }
  /** The Drive IDs he left out this school year. */
  function hypeSkipped(M) { var a = hypeJson(M.settings[hypeKey('skip', M.year)], []); return Array.isArray(a) ? a.map(str) : []; }
  /** The new videos in the folder: files [{ id, name, mime, at (modified) }] from the server. A video is new until a Board Buttons row holds its
   * Drive ID or he left it out. Two that fit one button: the newest wins, the other is listed as older (left out on Use). Each item
   * { id, name, at, read, target, why, older (a newer one fits the same button) }; placed first, then by name. */
  function hypeFound(M, files) {
    var held = {}; (M.boardButtons || []).forEach(function (b) { if (b.driveId) held[b.driveId] = 1; });
    (M.db && M.db['Event Files'] || []).forEach(function (r) { if (str(r['Drive ID'])) held[str(r['Drive ID'])] = 1; });
    var skip = {}; hypeSkipped(M).forEach(function (id) { skip[id] = 1; });
    var T = hypeTargets(M, null, true), best = {};
    var items = (files || []).filter(function (f) { return f && str(f.id) && hypeIsVideo(f) && !held[str(f.id)] && !skip[str(f.id)]; }).map(function (f) {
      var rd = hypeRead(f.name), p = hypePlace(T, rd);
      return { id: str(f.id), name: str(f.name), at: str(f.at), read: rd, target: p.target, why: p.why, older: false };
    });
    items.forEach(function (x) { if (!x.target) return; var b = best[x.target.id]; if (!b || x.at > b.at || (x.at === b.at && x.name > b.name)) best[x.target.id] = x; });
    items.forEach(function (x) { if (x.target && best[x.target.id] !== x) x.older = true; });
    return items.sort(function (a, b) { return (a.target ? 0 : 1) - (b.target ? 0 : 1) || (a.older ? 1 : 0) - (b.older ? 1 : 0) || a.name.localeCompare(b.name); });
  }
  /** What Use N videos saves: picks [{ item, target }] (his choice for each; target null = leave it out). → { puts: [rows without keys, one per
   * new button], patches: [{ key, fields, label }], skip (the Drive IDs left out), used: [{ name, label, board }] }. A button already called that
   * gets the file (Replace's fields: a loaded one says reload it); else a new button in the sport's set. Two picks on one button: the last wins. */
  function hypePlan(M, picks, now, newKey) {
    var out = { puts: [], patches: [], skip: [], used: [], boards: [], serves: [] }, seen = {}, made = {}, used = [], serves = {};
    var boardFor = function (bd) {
      var vk = norm(bd.venue); if (made[vk]) return made[vk];
      var k = newKey ? str(newKey('Boards', used)) : nextKey('Boards', M.db && M.db.Boards || [], used); used.push(k);
      out.boards.push(boardRow({ key: k, name: bd.name, venue: bd.venue, now: now }));
      (bd.daks || []).forEach(function (d) { (serves[d.key] = serves[d.key] || boardServes(M, d.key)).push(k); });
      return (made[vk] = k);
    };
    (picks || []).forEach(function (p) {
      var x = p.item, t = p.target;
      if (!t) { out.skip.push(x.id); return; }
      var file = { name: x.name, link: 'https://drive.google.com/file/d/' + x.id + '/view', driveId: x.id };
      if (seen[t.id]) { var prev = seen[t.id]; out.skip.push(prev.driveId); }
      var rec;
      if (t.button) rec = { kind: 'patch', key: t.button.key, fields: boardSetReplaceFields(M, t.button, file, now), label: t.label, driveId: x.id };
      else rec = { kind: 'put', s: t.s, row: Object.assign(boardSetButtonRow(t.s, { label: t.label, name: file.name, link: file.link, driveId: file.driveId, now: now }), t.spirit ? { School: t.school, 'Event Types': t.types.join('; ') } : {}), label: t.label, driveId: x.id };
      seen[t.id] = rec; rec.use = { name: x.name, label: t.label, board: t.s.board.name, sport: t.s.sport };
    });
    Object.keys(seen).forEach(function (k) {
      var r = seen[k]; out.used.push(r.use);
      if (r.s && r.s.board.fresh) r.row['Board Key'] = boardFor(r.s.board);
      if (r.kind === 'patch') out.patches.push({ key: r.key, fields: r.fields, label: r.label }); else out.puts.push(r.row);
    });
    out.skip = out.skip.filter(function (id, i, a) { return a.indexOf(id) === i && !Object.keys(seen).some(function (k) { return seen[k].driveId === id; }); });
    out.serves = Object.keys(serves).sort().map(function (k) { return { key: k, value: serves[k].join('; ') }; });
    return out;
  }
  /** The Skipped setting's new value with ids added (or, undo, the old one is restored by Undo itself). */
  function hypeSkipValue(M, ids) { var a = hypeSkipped(M); (ids || []).forEach(function (id) { if (a.indexOf(str(id)) < 0) a.push(str(id)); }); return JSON.stringify(a); }
  /** Is this set button a hype video (its label says hype and its file is a video, or it has no file yet)? */
  function hypeButton(b) { return !!b && /\bhype\b/i.test(b.label) && (!b.name || HYPE_VIDEO_RE.test(b.name) || !/\.[a-z0-9]{2,5}$/i.test(b.name)); }
  /** The loading checklist's hand ticks on a button: [0] when he ticked Copied to the drive for its present file (a new file starts it again),
   * else []. Only Copied to the drive is ever saved (Button tested ticks Loaded); ticks saved under the old four-tick list past the first never
   * count, so "pointed at the new file" never reads as tested. */
  function hypeSteps(M, b) {
    var all = hypeJson(M.settings[hypeKey('steps', M.year)], {}), e = all[b && b.key];
    if (!e || str(e.id) !== str(b.driveId)) return [];
    return (Array.isArray(e.t) ? e.t : []).map(Number).indexOf(0) >= 0 ? [0] : [];
  }
  /** The Load Steps setting after ticking (on) or unticking step i on button b. Copied to the drive (0) is kept per file; Button tested (1) says
   * done (Loaded holds it from then on) and clears the button's entry. */
  function hypeStepsValue(M, b, i, on) {
    var all = hypeJson(M.settings[hypeKey('steps', M.year)], {}), done = +i === 1 && !!on;
    if (done || (+i === 0 && !on)) delete all[b.key]; else if (+i === 0) all[b.key] = { id: str(b.driveId), t: [0] };
    return { value: Object.keys(all).length ? JSON.stringify(all) : '', done: done };
  }
  /** Q-040 part 3a (decision L, report-2.md D2): Copied to the drive from what the machine said of this button's file (the server's
   * courierCopied entry { version (published now), got (the newest version a machine copied), at }). → { on (ticked by the machine), text }:
   * "Copied to the drive by the machine, Oct 8, 7:02 PM", or "Copied to the drive: version 2; version 3 published since" (not ticked). */
  function hypeCopied(c) {
    if (!c || !c.got) return { on: false, text: '' };
    if (c.version && +c.got < +c.version) return { on: false, text: 'Copied to the drive: version ' + c.got + '; version ' + c.version + ' published since' };
    var at = str(c.at).slice(0, 16);
    return { on: true, text: 'Copied to the drive by the machine' + (at ? ', ' + fmtDate(at, { weekday: false }) + ', ' + fmtTime(at) : '') };
  }
  /** The steady name a hype video is saved under for the laptop, so its button never needs pointing again: "WEHS Girls Basketball Hype.mp4". The
   * school's initials come from the board's School (or its name). */
  function hypeSteadyName(board, b) {
    var sch = str(board && (board.school || board.name)), side = hypeSide(sch);
    var code = side === 'east' ? 'WEHS' : side === 'high' ? 'WHS' : sch.split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase(); }).join('').slice(0, 6);
    var ext = (HYPE_VIDEO_RE.exec(str(b && b.name)) || ['.mp4'])[0].toLowerCase();
    return boardFileSafe((code ? code + ' ' : '') + str(b && b.label).replace(/\s+video$/i, ''), 80) + ext;
  }
  /** The To-do's row for new videos found (page only: the page asks Drive): "3 new hype videos found". */
  function hypeTodo(M, found, today) {
    var list = (found || []).filter(function (x) { return !x.older; });
    if (!list.length) return null;
    var item = 'HYPE-' + hashText(list.map(function (x) { return x.id; }).sort().join(',')).slice(0, 8);
    return { id: item + '|' + today, item: item, source: 'board', group: 'prep', title: plural(list.length, 'new hype video') + ' found', due: today, byItem: true, state: '', auto: true,
      autoText: 'each is in its media or left out', note: list.slice(0, 3).map(function (x) { return x.target ? x.target.label : x.name; }).join(', ') + (list.length > 3 ? ' and ' + (list.length - 3) + ' more' : ''),
      go: 'hype', key: item, superseded: false };
  }
  /* ---- Q-024 (part 1 of the hype video projects; his Keep on all 18 choices, Dec 1): Library › Hype videos. One Hype Videos row per program
   * per school year: School + Sport (an event type, or any word such as Cheer), First Game (blank = the program's first home game on the
   * schedule), Steps (the 15 ticks, "id:YYYY-MM-DD|…"), Notes for Kody. The video is due 14 to 8 days before the first home game. Coaches
   * come from People › Contacts (Head coach and Assistant coach of that sport and school), never stored here. */
  var HYPE_PROJECT_TABLE = 'Hype Videos', HYPE_DUE_FROM = 14, HYPE_DUE_TO = 8, HYPE_DROP_KEY = 'Tang Drop Off Folder';
  /** The 15 steps in order: [id, label, who the step waits on]. Paid closes the project. Ids are stored in Steps: never rename one. */
  var HYPE_PROJECT_STEPS = [['contacted', 'Coach contacted', 'You'], ['form', 'Form back', 'Coach'], ['booked', 'Shoot booked', 'Videographer'],
    ['song', 'Song settled', 'Coach'], ['filmed', 'Filmed', 'Videographer'], ['preview', 'Preview sent', 'Videographer'], ['coachok', 'Coach OK', 'Coach'],
    ['districtok', 'District OK', 'District'], ['final', 'Final file in', 'Videographer'], ['loaded', 'Loaded on the display', 'You'], ['told', 'Coaches told', 'You'],
    ['invoice', 'Invoice in', 'Videographer'], ['processed', 'Processed', 'Invoice processor'], ['po', 'PO number', 'Invoice processor'], ['paid', 'Paid', 'Invoice processor']];
  var HYPE_REUSED = 'reused';
  /** "WEHS", "WHS" or the school's own name. */
  function hypeSchoolCode(school) {
    var side = hypeSide(school) || (norm(school) === 'high' ? 'high' : '');
    return side === 'east' ? 'WEHS' : side === 'high' ? 'WHS' : str(school);
  }
  /** A program as he says it: "WEHS Volleyball", "WHS Girls Basketball" (Women's is Girls, Men's is Boys). */
  function hypeProgramName(school, sport) {
    var sp = str(sport).replace(/^women'?s\s+|^women’s\s+|^ladies\s+/i, 'Girls ').replace(/^men'?s\s+|^men’s\s+/i, 'Boys ');
    return [hypeSchoolCode(school), sp].filter(Boolean).join(' ');
  }
  /** Steps as stored → { id: date ('' when ticked with no date) }; unknown ids are kept (a later part may add one). */
  function hypeProjSteps(v) {
    var out = {}; str(v).split('|').forEach(function (p) { var m = /^\s*([a-z][a-z0-9]*)\s*(?::\s*(\d{4}-\d{2}-\d{2}))?\s*$/.exec(p); if (m) out[m[1]] = m[2] || ''; });
    return out;
  }
  /** { id: date } → the Steps value, in step order (unknown ids last). */
  function hypeProjStepsValue(map) {
    var ids = HYPE_PROJECT_STEPS.map(function (s) { return s[0]; }), keys = Object.keys(map || {}).filter(function (k) { return /^[a-z][a-z0-9]*$/.test(k); });
    keys.sort(function (a, b) { var x = ids.indexOf(a), y = ids.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b); });
    return keys.map(function (k) { return isDate(map[k]) ? k + ':' + map[k] : k; }).join('|');
  }
  var HYPE_FOOTBALL_RE = /\b(band|cheer|cheerleaders?|cheerleading|drill team|dance team|color guard|colour guard|drum ?line|pacesetters?)\b/i;
  function hypeFollowsFootball(sport) { return HYPE_FOOTBALL_RE.test(str(sport)) && !/football/i.test(str(sport)); }
  /** A type whose home games Band and Cheer play at. */
  function hypeIsFootball(type) { return /\bfootball\b/i.test(str(type)) && !hypeSpirit(type).length; }
  /** The programs that follow football a text names, one word each: "Wylie HS Band/Pacesetter" → ['band', 'pacesetter']. */
  function hypeSpirit(text) {
    var t = norm(text).replace(/[^a-z]+/g, ' '), out = [];
    [['band', /\bband\b/], ['cheer', /\bcheer(leaders?|leading)?\b/], ['drill', /\bdrill team\b/], ['dance', /\bdance team\b/], ['guard', /\bcolou?r guard\b/], ['drumline', /\bdrum ?line\b/], ['pacesetter', /\bpacesetters?\b/]]
      .forEach(function (x) { if (x[1].test(t)) out.push(x[0]); });
    return out;
  }
  /** The games a program's video plays at, from its media (hypeLinks): the media's own rule, so it is what the playback systems get.
   * → { coming, next (the first one's date) } */
  function hypePlaysAt(M, buttonKey) {
    var b = (M.boardButtons || []).filter(function (x) { return x.key === buttonKey; })[0], today = dayOf(M.now);
    var days = !b ? [] : (M.events || []).filter(function (e) { return isDate(e.date) && e.date >= today && seasonButtonFits(M, b, e); }).map(function (e) { return e.date; }).sort();
    return { coming: days.length, next: days[0] || '' };
  }
  /** The program's first home game this school year: its own typed First Game wins; else the earliest game of that sport at that school on the
   * schedule (not cancelled, with a date; a tentative one counts). → { date, ev, typed } or null. */
  function hypeFirstHome(M, school, sport, typed) {
    if (isDate(str(typed).slice(0, 10))) return { date: str(typed).slice(0, 10), ev: null, typed: true, football: false };
    var fb = hypeFollowsFootball(sport);
    var ours = function (e) { return !e.cancelled && isDate(e.date) && norm(e.home) === norm(school) && !notOurGame({ name: e.name, away: e.away, type: e.type }, M); };  // Q-166 fix: a JV, freshman or away game never sets the date
    var byDate = function (a, b) { return a.date.localeCompare(b.date) || str(a.start).localeCompare(str(b.start)); };
    var list = (M.events || []).filter(function (e) { return ours(e) && (fb ? /\bfootball\b/i.test(str(e.type)) : norm(e.type) === norm(sport)); }).sort(byDate);
    if (!list.length && fb) { fb = false; list = (M.events || []).filter(function (e) { return ours(e) && norm(e.type) === norm(sport); }).sort(byDate); }  // no home football: its own games
    return list.length ? { date: list[0].date, ev: list[0], typed: false, football: fb } : null;
  }
  /** The due range: 14 to 8 days before the first home game. */
  function hypeDue(first) { return first && isDate(first) ? { from: addDays(first, -HYPE_DUE_FROM), to: addDays(first, -HYPE_DUE_TO) } : null; }
  function hypeDays(a, b) { return Math.round((dtMin(b + 'T00:00') - dtMin(a + 'T00:00')) / 1440); }
  /** One project's status: { word, level (ok | warn | bad | quiet), late }. Paid = Done; Final file in = Video in; past the range = N days late;
   * in the range = Due now; before it = On time. With no first home game it needs a date. */
  function hypeStatus(steps, due, today) {
    if (Object.prototype.hasOwnProperty.call(steps, HYPE_REUSED)) return { word: 'Last year’s video', level: 'ok', late: 0 };
    if (Object.prototype.hasOwnProperty.call(steps, 'paid')) return { word: 'Done', level: 'ok', late: 0 };
    if (Object.prototype.hasOwnProperty.call(steps, 'final')) return { word: 'Video in', level: 'ok', late: 0 };
    if (!due) return { word: 'No first home game', level: 'warn', late: 0 };
    if (today > due.to) { var n = hypeDays(due.to, today); return { word: plural(n, 'day') + ' late', level: 'bad', late: n }; }
    if (today >= due.from) return { word: 'Due now', level: 'warn', late: 0 };
    return { word: 'On time', level: 'quiet', late: 0 };
  }
  /** The program's coaches from People › Contacts (active, that sport, that school or both schools): { head: [], assistants: [] }. */
  function hypeCoaches(M, school, sport) {
    var mine = (M.contacts || []).filter(function (c) { return c.active && !c.sponsor && norm(c.type) === norm(sport) && (!c.school || norm(c.school) === norm(school)); });
    var by = function (re) { return mine.filter(function (c) { return re.test(c.title); }).sort(function (a, b) { return a.name.localeCompare(b.name); }); };
    return { head: by(/head coach/i), assistants: by(/assistant coach/i) };
  }
  /** This school year's projects, read: [{ key, row, school, sport, name, first, due, steps, done, next, waiting, status, coaches, notes }],
   * by due date (no first home game after those, paid ones last), then by name. */
  function hypeProjects(M, today) {
    today = str(today || M.now).slice(0, 10);
    var out = (M.db[HYPE_PROJECT_TABLE] || []).filter(function (r) { return str(r['School Year']) === M.year && str(r['Project Key']); }).map(function (r) {
      var school = str(r.School), sport = str(r.Sport), steps = hypeProjSteps(r.Steps), first = hypeFirstHome(M, school, sport, r['First Game']), due = hypeDue(first && first.date);
      var next = HYPE_PROJECT_STEPS.filter(function (s) { return !Object.prototype.hasOwnProperty.call(steps, s[0]); })[0] || null;
      var done = HYPE_PROJECT_STEPS.filter(function (s) { return Object.prototype.hasOwnProperty.call(steps, s[0]); }).length;
      return { key: str(r['Project Key']), row: r, school: school, sport: sport, name: hypeProgramName(school, sport) || 'A program with no name', first: first, due: due, steps: steps, done: done,
        reused: Object.prototype.hasOwnProperty.call(steps, HYPE_REUSED),
        next: next ? { id: next[0], label: next[1] } : null, waiting: next ? next[2] : '', status: hypeStatus(steps, due, today), coaches: hypeCoaches(M, school, sport), notes: str(r['Notes for Kody']),
        shoot: isDate(str(r['Shoot Date']).slice(0, 10)) ? str(r['Shoot Date']).slice(0, 10) : '', song: str(r.Song), answers: hypeAnswers(r['Form Answers']),  // Q-028 part 2
        drop: hypeDropRead(r['Drop Files']), footage: hypeFootageRead(r.Footage),  // Q-029 part 3
        invoice: hypeInvRead(r.Invoice), po: str(r.PO).trim(), previewLink: hypeLinkOk(r['Preview Link']) };  // Q-030 part 4
    });
    var paid = function (p) { return p.reused || Object.prototype.hasOwnProperty.call(p.steps, 'paid') ? 1 : 0; };
    out.sort(function (a, b) { return paid(a) - paid(b) || (a.due ? 0 : 1) - (b.due ? 0 : 1) || str(a.due && a.due.from).localeCompare(str(b.due && b.due.from)) || a.name.localeCompare(b.name); });
    return out;
  }
  /** Q-066 (his pick, Dec 3): the four parts of the 15 steps, in order, as the program's side panel groups them. */
  var HYPE_PROJECT_PHASES = [['Plan', ['contacted', 'form', 'booked', 'song']], ['Make', ['filmed', 'preview', 'coachok', 'districtok', 'final']], ['Show', ['loaded', 'told']], ['Pay', ['invoice', 'processed', 'po', 'paid']]];
  /** The email that moves a step along, when hypeMailKinds offers it for the project (Coaches told goes with "Loaded, and OK to post"). */
  var HYPE_STEP_MAIL = { form: 'formagain', song: 'song', filmed: 'access', preview: 'preview', coachok: 'nudge', districtok: 'nudgedistrict', final: 'nologo', told: 'loaded', processed: 'invoice' };
  /** Q-066: what the program's side panel shows, from a project of hypeProjects: { phases: [{ name, done, total, now }], next: { n (1-15), id,
   * label, who, yours, mail } or null when all 15 are ticked, groups: [{ name, steps: [{ n, id, label, who, on, date, next }] }] }. The next step
   * is the first one not ticked, in step order (the same as the list's Next step). */
  function hypePanel(p) {
    var has = function (id) { return Object.prototype.hasOwnProperty.call(p.steps, id); }, nIdx = -1;
    HYPE_PROJECT_STEPS.some(function (s, i) { if (!has(s[0])) { nIdx = i; return true; } return false; });
    var byId = {}; HYPE_PROJECT_STEPS.forEach(function (s, i) { byId[s[0]] = { n: i + 1, s: s }; });
    var nextId = nIdx >= 0 ? HYPE_PROJECT_STEPS[nIdx][0] : '';
    var groups = HYPE_PROJECT_PHASES.map(function (ph) {
      return { name: ph[0], steps: ph[1].map(function (id) { var x = byId[id]; return { n: x.n, id: id, label: x.s[1], who: x.s[2], on: has(id), date: has(id) ? str(p.steps[id]) : '', next: id === nextId }; }) };
    });
    var phases = groups.map(function (g) { return { name: g.name, done: g.steps.filter(function (s) { return s.on; }).length, total: g.steps.length, now: g.steps.some(function (s) { return s.next; }) }; });
    var next = null;
    if (nIdx >= 0) {
      var s = HYPE_PROJECT_STEPS[nIdx], kind = HYPE_STEP_MAIL[s[0]] || '';
      next = { n: nIdx + 1, id: s[0], label: s[1], who: s[2], yours: s[2] === 'You', mail: kind && hypeMailKinds(p).indexOf(kind) >= 0 ? kind : '' };
    }
    return { phases: phases, next: next, groups: groups };
  }
  /** Q-049: which hype video projects have their video on a board button, and back. A project's button is its sport's hype button at its school's
   * board (Girls / Boys where the sport splits) once that button holds a file; exactly one must fit, never a guess. → { byProject: { project key:
   * { button key, label, sport (the board sport's id), board } }, byButton: { button key: { key, name } } }. */
  function hypeLinks(M, projects) {
    var out = { byProject: {}, byButton: {} }, T = null;
    (projects || hypeProjects(M)).forEach(function (p) {
      var side = hypeSide(p.school) || (norm(p.school) === 'high' ? 'high' : ''), g = hypeGender(p.sport), tab = norm(hypeTab(p.sport));
      if (!side || !tab) return;
      T = T || hypeTargets(M);
      var fit = T.filter(function (t) { return norm(t.tab) === tab && t.gender === g; }), at = fit.filter(function (t) { return t.side === side; });
      var one = at.length ? at : fit.filter(function (t) { return !t.side; });  // a board whose school the app can't tell, as hypePlace
      if (one.length !== 1) return;  // bug-check: two boards fit (hypePlace's "Two boards fit"), even when only one button has a file yet
      var hit = one.filter(function (t) { return t.button && str(t.button.driveId || t.button.url); });
      if (hit.length !== 1) return;
      var t = hit[0], b = t.button;
      if (out.byButton[b.key]) { delete out.byProject[out.byButton[b.key].key]; out.byButton[b.key] = { key: '', name: '' }; return; }  // two projects on one button: neither links
      out.byProject[p.key] = { button: b.key, label: b.label, sport: t.s.id, board: t.s.board.name };
      out.byButton[b.key] = { key: p.key, name: p.name };
    });
    Object.keys(out.byButton).forEach(function (k) { if (!out.byButton[k].key) delete out.byButton[k]; });
    return out;
  }
  /** The programs Add programs… offers: every school and sport with a home game this year that isn't a project yet: [{ school, sport, name, first }]. */
  function hypeProgramChoices(M) {
    var have = {}; (M.db[HYPE_PROJECT_TABLE] || []).forEach(function (r) { if (str(r['School Year']) === M.year) have[norm(r.School) + '|' + norm(r.Sport)] = 1; });
    var seen = {}, out = [];
    (M.events || []).forEach(function (e) {
      if (e.cancelled || !isDate(e.date) || !str(e.home) || !contactTypeOk(M, e.type)) return;
      var k = norm(e.home) + '|' + norm(e.type); if (have[k] || seen[k]) return; seen[k] = 1;
      out.push({ school: e.home, sport: e.type, name: hypeProgramName(e.home, e.type), first: (hypeFirstHome(M, e.home, e.type, '') || {}).date || '' });
    });
    return out.sort(function (a, b) { return (a.first || '9999').localeCompare(b.first || '9999') || a.name.localeCompare(b.name); });
  }
  /** A new project's row. o: { key, year, school, sport, first, now }. */
  function hypeProjectRow(o) {
    return { 'Project Key': str(o.key), 'School Year': str(o.year), School: str(o.school), Sport: str(o.sport), 'First Game': isDate(o.first) ? o.first : '', Steps: '', 'Notes for Kody': '',
      'Shoot Date': '', Song: '', 'Form Answers': '', 'Drop Files': '', Footage: '', Invoice: '', PO: '', 'Preview Link': '', 'Updated At': str(o.now) };
  }
  /** The year-end checklist: this year's programs as next year's projects (same school and sport; steps, First Game and notes blank), unless next
   * year already has that program. o: { keyMax, now }. → rows. */
  function hypeRollRows(db, from, to, o) {
    o = o || {}; var rows = db[HYPE_PROJECT_TABLE] || [], used = o.keyMax ? [o.keyMax] : [], out = [], reuse = o.reuse || [];
    hypeRollChoices(db, from, to).forEach(function (c) {
      var nk = nextKey(HYPE_PROJECT_TABLE, rows, used); used.push(nk);
      var row = hypeProjectRow({ key: nk, year: to, school: c.row.School, sport: c.row.Sport, now: o.now });
      if (reuse.indexOf(c.key) >= 0) row.Steps = HYPE_REUSED + (isDate(str(o.now).slice(0, 10)) ? ':' + str(o.now).slice(0, 10) : '');
      out.push(row);
    });
    return out;
  }
  function hypeRollChoices(db, from, to) {
    var rows = db[HYPE_PROJECT_TABLE] || [], have = {}, out = [];
    rows.forEach(function (r) { if (str(r['School Year']) === to) have[norm(r.School) + '|' + norm(r.Sport)] = 1; });
    rows.forEach(function (r) {
      var k = norm(r.School) + '|' + norm(r.Sport);
      if (str(r['School Year']) !== from || !str(r['Project Key']) || have[k]) return; have[k] = 1;
      out.push({ key: str(r['Project Key']), name: hypeProgramName(r.School, r.Sport) || 'A program with no name', reused: Object.prototype.hasOwnProperty.call(hypeProjSteps(r.Steps), HYPE_REUSED), row: r });
    });
    return out;
  }
  /** Tang Drop Off (made in part 3): the roll-over sweeps last year's files into its Archive only once that folder is set. */
  function hypeDropOn(S) { return !!str((S || {})[HYPE_DROP_KEY]); }
  /** The Start step's Hype videos line. */
  function hypeRollWords(n, to, dropOn, from, sheetOn, reuse) {
    var a = n ? plural(n, 'hype video program') + ' carry over to ' + to + ', with their coaches from People › Contacts and their steps blank' : 'No hype video programs to carry over';
    if (n && reuse) a += reuse >= n ? '; each keeps this year’s video (no new video, no steps or reminders)' : '; ' + reuse + ' of them keep' + (reuse === 1 ? 's' : '') + ' this year’s video (no new video, no steps or reminders)';
    return a + (dropOn ? '; what’s in Tang Drop Off goes into Tang Drop Off › Archive › ' + str(from) : '') +
      (sheetOn ? '; the app makes the shared sheet ' + hypeSheetTitle(to) + ' and shares it as this year’s was' : '') + '.';  // Q-030
  }
  /** The To-do's row per project whose due range has opened and whose final file isn't in: "WEHS Volleyball hype video due Aug 2–9". Due on
   * the range's first day; ticks itself when Final file in is ticked; gone once the first home game has passed. stateOf(item, due) → ''|done|… */
  function hypeProjTodo(M, today, stateOf) {
    var out = [];
    hypeProjects(M, today).forEach(function (p) {
      if (!p.due || p.reused || Object.prototype.hasOwnProperty.call(p.steps, 'paid')) return;
      var item = 'HYPEDUE-' + p.key, due = p.due.from, fin = Object.prototype.hasOwnProperty.call(p.steps, 'final'), st = stateOf ? stateOf(item, due) : '';
      out.push({ id: item + '|' + due, item: item, source: 'hype', group: 'prep', title: p.name + ' hype video due ' + fmtDate(p.due.from, { weekday: false }) + '–' + (p.due.to.slice(0, 7) === p.due.from.slice(0, 7) ? String(+p.due.to.slice(8)) : fmtDate(p.due.to, { weekday: false })),
        due: due, state: st || (fin ? 'auto' : ''), auto: true, autoText: 'its final file is in', note: 'First home game ' + fmtDate(p.first.date) + (p.next ? ' · next: ' + p.next.label : ''),
        go: 'hypeproj:' + p.key, key: p.key, superseded: p.first.date < today });
    });
    return out;
  }
  /* ---- Q-028 (part 2 of the hype video projects; his Keep on all 18 choices, Dec 1): the coach form, the kickoff waves, the emails and the
   * To-do reminders. Every email is an Outlook draft he reads and sends (choice 10): the page makes a mailto link from hypeMail; nothing here
   * sends. The coach form is one Google Form per school year (Settings › "Hype Coach Form ID / URL / Entry / Read: <year>"): the coach picks
   * the program from a list, so one link serves a whole kickoff wave in Bcc; the app reads the answers every hour onto the project's Form
   * Answers (JSON, never the respondent's email). Kickoff waves (choice 4): the programs not yet contacted whose first home game is within
   * 8 weeks. Reminders: the form not back 5 school days after the kickoff, the song 7 days before the shoot ("I'll ask the team"), access
   * "Not yet" 5 school days before the shoot, and 3 quiet days after a preview (the coach, then the district). */
  var HYPE_WAVE_DAYS = 56, HYPE_SONG_DAYS = 7, HYPE_FORM_DAYS = 5, HYPE_ACCESS_DAYS = 5, HYPE_QUIET_DAYS = 3;
  /** Who's who, from Settings (Settings › General › Places › Hype videos): [setting, default]. */
  var HYPE_PEOPLE = { kody: 'Hype Videographer', kodyEmail: 'Hype Videographer Email', company: 'Hype Videographer Company', april: 'Hype District Approver', aprilEmail: 'Hype District Approver Email',
    krystal: 'Hype Invoice Processor', krystalEmail: 'Hype Invoice Processor Email' };  // Q-030: the last two
  var HYPE_PEOPLE_DEFAULT = { kody: 'Kody Tang', company: 'Tang Visuals', april: 'April', krystal: 'Krystal Smith' };
  /** The coach form's question titles. The app reads answers by these: never reword one on a form that exists. */
  var HYPE_FORM_Q = { program: 'Your program', when: 'When could your team film?', song: 'Song for the video', copy: 'Who should we copy on scheduling and paperwork?',
    where: 'Where do you want to film?', access: 'Is the space booked or unlocked?', contact: 'Who is your facility access contact?', cell: 'Your cell for shoot day',
    feature: 'Who should the video feature, and anything Kody must know?' };
  var HYPE_SONG_ASK = 'I’ll ask the team', HYPE_SONG_PICK = 'Let Kody pick', HYPE_SONG_PICKED = 'Kody’s pick';
  var HYPE_ACCESS = ['Booked in FMX (please check FMX first)', 'Planned to be unlocked (by the PiRaiders lead or someone else)', 'Not yet'];
  function hypeHas(steps, id) { return Object.prototype.hasOwnProperty.call(steps || {}, id); }
  function hypeFormKey(kind, year) { return 'Hype Coach Form ' + ({ id: 'ID', url: 'URL', entry: 'Entry', read: 'Read' })[kind] + ': ' + str(year); }
  /** { kody: { name, first, email }, company, april: { name, first, email } }. */
  function hypePeople(S) {
    S = S || {}; var v = function (k) { return str(S[HYPE_PEOPLE[k]]).replace(/\s+/g, ' ').trim(); };
    var person = function (k, e) { var name = v(k) || HYPE_PEOPLE_DEFAULT[k], mail = v(e).toLowerCase(); return { name: name, first: name.split(' ')[0], email: /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(mail) ? mail : '' }; };
    return { kody: person('kody', 'kodyEmail'), company: v('company') || HYPE_PEOPLE_DEFAULT.company, april: person('april', 'aprilEmail'), krystal: person('krystal', 'krystalEmail') };  // Q-030: the invoice processor
  }
  /** "2026-2027" → "2026-27". */
  function hypeYearShort(year) { var m = /^(\d{4})-\d{2}(\d{2})$/.exec(str(year)); return m ? m[1] + '-' + m[2] : str(year); }
  /*SERVER-ONLY: Q-030 (the page's size ceiling): the coach form is built in Apps Script only. */
  /** The coach form: its title, description and questions in order ([{ key, title, kind (list|choice|text|para), required, help, choices, other }]).
   * programs: the program names the list offers. */
  function hypeFormSpec(S, year, programs) {
    var who = hypePeople(S), k = who.kody.first;
    var q = function (key, kind, required, help, choices, other) { return { key: key, title: HYPE_FORM_Q[key], kind: kind, required: required, help: help, choices: choices || null, other: !!other }; };
    return {
      title: (str((S || {})['Program Name']) || 'PiRaiders') + ' hype video: ' + str(year),
      description: 'About a minute. ' + who.kody.name + ' of ' + who.company + ' films and edits your team’s hype video. It’s your team’s video: tell us now who to feature (the whole team or the seniors), which footage and any must-have shots, so ' + k + ' can plan for it. Changes after the edit cost time and can cost a re-edit.',
      thanks: 'Thanks! ' + k + ' will be in touch to book the shoot.',
      questions: [
        q('program', 'list', true, 'The link may have picked it for you.', (programs || []).slice()),
        q('when', 'para', true, 'A few evenings or weeks that work for your team.'),
        q('song', 'choice', true, 'Know your song? Pick Other and type its title.', [HYPE_SONG_ASK, HYPE_SONG_PICK], true),
        q('copy', 'para', true, 'Your assistant coaches: names and school emails. None is fine.'),
        q('where', 'text', true, 'The gym, the field, the locker room…'),
        q('access', 'choice', true, '', HYPE_ACCESS.slice()),
        q('contact', 'text', true, 'Who unlocks it or knows the booking, so ' + k + ' knows who to call on the night.'),
        q('cell', 'text', false, 'Optional. Only ' + k + ' sees it.'),
        q('feature', 'para', false, 'Optional: the whole team or the seniors, footage, must-have shots.')
      ]
    };
  }
  /*END SERVER-ONLY*/
  /** The link that picks the program for the coach (the plain link when the form has no entry for it). */
  function hypeFormLink(S, year, name) {
    var url = str((S || {})[hypeFormKey('url', year)]), entry = str((S || {})[hypeFormKey('entry', year)]);
    if (!url || !name || !/^entry\.\d+$/.test(entry)) return url;
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'usp=pp_url&' + entry + '=' + encodeURIComponent(name);
  }
  /** Form Answers as stored → [{ id, at, when, song, copy, where, access, contact, cell, feature }], oldest first. */
  function hypeAnswers(v) {
    var a = hypeJson(v, []); if (!Array.isArray(a)) return [];
    return a.filter(function (x) { return x && typeof x === 'object'; }).map(function (x) {
      var o = { id: str(x.id), at: str(x.at) }; ['when', 'song', 'copy', 'where', 'access', 'contact', 'cell', 'feature'].forEach(function (k) { o[k] = str(x[k]); }); return o;
    }).sort(function (a, b) { return a.at.localeCompare(b.at); });
  }
  function hypeLatest(p) { return p && p.answers && p.answers.length ? p.answers[p.answers.length - 1] : null; }
  /** Form answers read by the server ([{ id, at, program, when, … }]) onto this school year's projects. Each answer once (by its id), never the
   * respondent's email; the program matched by its name as the list shows it. Ticks Form back (the answer's day) and, for a song title or
   * "Let Kody pick", Song settled with the song typed in when it's blank. An answer marked old (read before) is never counted unmatched again.
   * → { rows: [the changed rows, copied], matched, unmatched }. */
  function hypeFormApply(db, year, answers, now) {
    var rows = (db[HYPE_PROJECT_TABLE] || []).filter(function (r) { return str(r['School Year']) === str(year) && str(r['Project Key']); }), byName = {}, seen = {}, changed = {}, out = [];
    rows.forEach(function (r) { byName[norm(hypeProgramName(r.School, r.Sport))] = r; hypeAnswers(r['Form Answers']).forEach(function (a) { if (a.id) seen[a.id] = 1; }); });
    var cut = function (v, n) { return str(v).replace(/\s+$/, '').slice(0, n || 500); }, matched = 0, unmatched = 0;
    (answers || []).forEach(function (a) {
      if (!a || !str(a.id) || seen[str(a.id)]) return;
      var r = byName[norm(a.program)]; seen[str(a.id)] = 1;
      if (!r) { if (!a.old) unmatched++; return; }  // old: read before (the server's overlap), so it was counted then
      var c = changed[r['Project Key']] || (changed[r['Project Key']] = Object.assign({}, r)), day = str(a.at).slice(0, 10);
      var list = hypeAnswers(c['Form Answers']).map(function (x) { return x; });
      var one = { id: str(a.id), at: str(a.at).slice(0, 16) }; ['when', 'song', 'copy', 'where', 'access', 'contact', 'cell', 'feature'].forEach(function (k) { one[k] = cut(a[k]); });
      list.push(one); c['Form Answers'] = JSON.stringify(list);
      var steps = hypeProjSteps(c.Steps); if (!hypeHas(steps, 'form')) steps.form = isDate(day) ? day : '';
      var song = str(one.song).trim();
      if (song && song !== HYPE_SONG_ASK && !str(c.Song).trim()) { c.Song = song === HYPE_SONG_PICK ? HYPE_SONG_PICKED : song.slice(0, 120); if (!hypeHas(steps, 'song')) steps.song = isDate(day) ? day : ''; }
      c.Steps = hypeProjStepsValue(steps); c['Updated At'] = str(now); matched++;
    });
    Object.keys(changed).forEach(function (k) { out.push(changed[k]); });
    return { rows: out, matched: matched, unmatched: unmatched };
  }
  function hypeSeason(d) { var m = +str(d).slice(5, 7); return m >= 7 && m <= 10 ? 'fall' : m >= 11 || m <= 2 ? 'winter' : 'spring'; }
  /** The kickoff wave (choice 4): the programs not yet contacted (and not paid) whose first home game is today or within 8 weeks, soonest first.
   * → { item, season, projects } or null. The item changes when the programs in it change. */
  function hypeWave(M, today) {
    today = str(today || M.now).slice(0, 10); var end = addDays(today, HYPE_WAVE_DAYS);
    var list = hypeProjects(M, today).filter(function (p) { return p.first && p.first.date >= today && p.first.date <= end && !hypeHas(p.steps, 'contacted') && !hypeHas(p.steps, 'paid') && !p.reused; });
    if (!list.length) return null;
    list.sort(function (a, b) { return a.first.date.localeCompare(b.first.date) || a.name.localeCompare(b.name); });
    return { item: 'HYPEKICK-' + hashText(list.map(function (p) { return p.key; }).sort().join(',')).slice(0, 8), season: hypeSeason(list[0].first.date), projects: list };
  }
  function hypeAddrs(list) { var seen = {}, out = []; (list || []).forEach(function (e) { e = str(e).trim().toLowerCase(); if (/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/.test(e) && !seen[e]) { seen[e] = 1; out.push(e); } }); return out; }
  /** Addresses a coach typed in the form's copy question (names around them are left out). */
  function hypeCopyAddrs(text) { return hypeAddrs(str(text).match(/[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[a-z]{2,}/gi) || []); }
  /** "Coach Hallam" from the first head coach (else "Coach"). */
  function hypeCoachWord(p) { var h = p && p.coaches && p.coaches.head[0], n = h ? str(h.name).trim().split(/\s+/) : []; return 'Coach' + (n.length ? ' ' + n[n.length - 1] : ''); }
  var HYPE_MAIL_KINDS = { plans: 'Plans for the year', kickoff: 'Kickoff', thread: 'Start the thread', formagain: 'Form reminder', song: 'The song', access: 'Book the space',
    preview: 'The preview', changes: 'Changes for ' + HYPE_PEOPLE_DEFAULT.kody.split(' ')[0], nudge: 'A nudge', nudgedistrict: 'A nudge to the district', loaded: 'Loaded, and OK to post', nologo: 'Ask for the version without the logo', posted: 'The version to post', invoice: 'The invoice' };  // Q-029: nologo, posted; Q-030: invoice
  /** One email as an Outlook draft: { kind, to, cc, bcc, subject, body, missing }. p: a project from hypeProjects (null for plans and kickoff).
   * o: { you (his address), wave (for kickoff) }. Every subject starts "Hype Video | " (his Outlook rules match it). missing lists what the
   * draft needs and the app doesn't have ('coach email', 'videographer email', 'district email', 'form'). */
  function hypeMail(M, p, kind, o) {
    o = o || {}; var S = M.settings || {}, who = hypePeople(S), k = who.kody, yr = hypeYearShort(M.year), missing = [];
    var heads = p ? hypeAddrs(p.coaches.head.map(function (c) { return c.email; })) : [], asst = p ? hypeAddrs(p.coaches.assistants.map(function (c) { return c.email; })) : [];
    var last = hypeLatest(p), copies = last ? hypeCopyAddrs(last.copy) : [], coach = hypeCoachWord(p);
    var to = heads.length ? heads : asst, cc = (heads.length ? asst : []).concat(copies).filter(function (e) { return to.indexOf(e) < 0; });
    var subject = p ? 'Hype Video | ' + p.name + ' | ' + yr : '', bcc = [], body = '';
    var need = function (cond, what) { if (!cond && missing.indexOf(what) < 0) missing.push(what); };
    var withKody = function (list) { need(k.email, 'videographer email'); return k.email ? list.concat([k.email]) : list; };
    var dueTo = p && p.due ? fmtDate(p.due.to, { weekday: false }) : '';
    if (p && kind !== 'nudgedistrict' && kind !== 'changes' && kind !== 'nologo' && kind !== 'invoice') need(to.length, 'coach email');  // Q-029 bug-check: nologo goes to Kody; Q-030: invoice to the processor
    if (kind === 'plans') {
      to = k.email ? [k.email] : []; cc = []; need(k.email, 'videographer email'); subject = 'Hype Video | Plans for ' + yr;
      body = ['Hi ' + k.first + ',', '', 'Thanks for the call! As we discussed, a few small asks so each video can go straight onto the gym boards without edits on my end:', '',
        '- Two files for each final, in Tang Drop Off › Completed videos (Without logo, With logo): one without the logo animation for the gym boards, and your usual version with the logo, which coaches are welcome to post on social media.',
        '- The final at 1080p, as an .mp4. The laptops can play 4K, but Daktronics prefers 1080p.',
        '- Volume: mix every final to the same level, with peaks no louder than -3 dB, so the gyms don’t need the volume changed between videos.',
        '- Clean audio from the first cut: swears fully muted (no partial sounds), and no lyrics about drinking or drugs.',
        '- Songs: if a coach hasn’t sent a song by the shoot, please ask the team on the day. If none comes by then, your pick stands. Please mention your re-edit fee in your first email to each coach.',
        '- Footage: the coach tells you at the shoot, or before, whether to use last season’s game footage. Please confirm their answer in the email thread so it’s on record.',
        '- Shots we’d love more of: locker room shots (confer with the coach), the whole team and not only seniors, and crowd shots when the footage has them.',
        '- Calendar invites: for each shoot, send an invite to the coach and assistants, with me and ' + who.april.first + ' as optional.',
        '- One email thread per program, with a subject starting Hype Video | <School> <Program> | <Year> (like Hype Video | WEHS Volleyball | ' + yr + '). Keep me and the assistant coaches copied, and send change requests in that thread.',
        '- Invoices: one per program, dropped into Tang Drop Off › Invoices once I confirm the video is final.', '',
        'Preview links by email are perfect, as now. You’re also welcome to update the shared tracker, but that’s never required.', '', 'Thank you!'].join('\n');
    } else if (kind === 'kickoff') {
      var ps = (o.wave && o.wave.projects) || [];
      to = hypeAddrs([o.you]); cc = withKody([]); subject = 'Hype Video | ' + yr + ' hype videos';
      bcc = hypeAddrs([].concat.apply([], ps.map(function (x) { return x.coaches.head.concat(x.coaches.assistants).map(function (c) { return c.email; }); })));
      need(bcc.length, 'coach email'); var url = str(S[hypeFormKey('url', M.year)]); need(url, 'form');
      body = ['Coaches, it’s hype video season! ' + k.name + ' of ' + who.company + ' will film and edit your team’s video again this year. Please answer 4 quick questions so he can schedule you: ' + (url || '[the form link]'), '',
        'It’s your team’s video: tell us now who to feature (the whole team or the seniors), which footage and any must-have shots, so ' + k.first + ' can plan for it. Changes after the edit cost time and can cost a re-edit.', '', 'Thank you!'].join('\n');
    } else if (kind === 'thread') {
      cc = withKody(cc); var a = last || {}, acc = str(a.access);
      var accWords = acc === HYPE_ACCESS[0] ? 'booked in FMX' : /^Planned to be unlocked/.test(acc) ? 'to be unlocked' : acc === HYPE_ACCESS[2] ? 'not booked or unlocked yet' : '';
      body = [k.first + ', ' + coach + '’s team can film ' + (str(a.when) || '[when]') + (str(a.where) ? ' at ' + str(a.where) : '') + (accWords ? ' (' + accWords + ')' : '') + '.' +
        (p.first ? ' Their first home game is ' + fmtDate(p.first.date) + '.' : '') + ' Could you two find a time here?'];
      if (str(a.contact)) body.push('', 'Facility access contact: ' + str(a.contact) + '.');
      if (p.song) body.push('', 'Song: ' + p.song + '.'); else if (str(a.song) === HYPE_SONG_ASK) body.push('', 'Song: the team is picking one.');
      if (str(a.feature)) body.push('', 'From the coach: ' + str(a.feature));
      var ft = p.footage || {};  // Q-029: last season's footage, shared with Kody (view only)
      if (ft.folders && ft.folders.length) body.push('', 'Last season’s game footage (view only): ' + ft.folders.map(function (f) { return hypeFolderUrl(f.id); }).join(' '));
      else if (ft.none && ft.at) body.push('', 'No footage: last season’s games weren’t filmed.');
      body = body.join('\n');
    } else if (kind === 'formagain') {
      var link = hypeFormLink(S, M.year, p.name); need(link, 'form');
      body = [coach + ', a reminder: please answer 4 quick questions so ' + k.first + ' can schedule your team’s hype video: ' + (link || '[the form link]'), '', 'Thank you!'].join('\n');
    } else if (kind === 'song') {
      cc = withKody(cc);
      body = coach + ', has the team picked a song for the video? Reply with the title. If not, ' + k.first + ' will ask the team at the shoot' + (p.shoot ? ' on ' + fmtDate(p.shoot) : '') + '.';
    } else if (kind === 'access') {
      body = coach + ', your hype video shoot is ' + (p.shoot ? 'on ' + fmtDate(p.shoot) : 'coming up') + '. Could you book the space in FMX or have it unlocked? Reply with who your facility access contact is, so ' + k.first + ' knows who to call on the night.';
    } else if (kind === 'preview') {
      cc = withKody(cc); need(who.april.email, 'district email'); bcc = who.april.email ? [who.april.email] : [];
      body = [coach + ', here’s your preview: ' + (p.previewLink || '[paste the link]'), '', 'Reply with any changes (a timestamp helps), or “looks good”.'].join('\n');  // Q-030: the link from the shared sheet
    } else if (kind === 'changes') {
      to = k.email ? [k.email] : []; need(k.email, 'videographer email'); cc = hypeAddrs(heads.concat(asst, copies)).filter(function (e) { return to.indexOf(e) < 0; });
      body = [k.first + ', here’s what ' + coach + ' and our office asked for:', '', p.notes || '[your Notes for ' + k.first + ']'].join('\n');
    } else if (kind === 'nudge') {
      body = coach + ', have you had a chance to watch the preview?' + (dueTo ? ' We’d like it on the display by ' + dueTo + ', a week before the first home game.' : '');
    } else if (kind === 'nudgedistrict') {
      to = who.april.email ? [who.april.email] : []; cc = []; need(who.april.email, 'district email');
      body = who.april.first + ', ' + coach + ' is happy with the ' + p.name + ' hype video. Have you had a chance to look at it?' + (dueTo ? ' We’d like it on the display by ' + dueTo + '.' : '');
    } else if (kind === 'loaded') {
      var ev = p.first && p.first.ev, venue = ev && str(ev.venue);
      body = [coach + ', your hype video is loaded on the ' + (venue ? venue + ' ' : '') + 'display: press ' + p.name.replace(/^(WEHS|WHS)\s+/, '') + ' Hype Video before the game.', '',
        (p.drop && p.drop.logo ? 'You’re welcome to post it on social media. Here’s the version to post, with ' + who.company + '’s credit: ' + hypeFileUrl(p.drop.logo.id)
          : 'You’re welcome to post it on social media. ' + k.first + ' may send a version with ' + who.company + '’s credit.')].join('\n');
    } else if (kind === 'posted') {  // Q-029: the logo version came after he told the coaches
      body = coach + ', here’s the version of your hype video with ' + who.company + '’s credit, for social media: ' + (p.drop && p.drop.logo ? hypeFileUrl(p.drop.logo.id) : '[the link]');
    } else if (kind === 'nologo') {  // Q-029: only the logo version came in
      to = k.email ? [k.email] : []; cc = []; need(k.email, 'videographer email');
      body = k.first + ', thanks for the ' + p.name + ' video! Could you drop the version without the logo animation in Tang Drop Off › Completed videos › Without logo? That’s the one for the gym boards.';
    } else if (kind === 'invoice') {  // Q-030 (choice 15): the app sends it by itself to the processor, him in Cc; a draft only while her email is missing
      var kr = who.krystal, inv = p.invoice; to = kr.email ? [kr.email] : []; cc = hypeAddrs([o.you]); need(kr.email, 'invoice processor email');
      if (!inv) return null;
      var sheetId = str(S[hypeSheetKey(M.year)]);
      subject = 'Hype Video | ' + p.name + ' | ' + yr + ' | Invoice';
      body = [kr.first + ',', '', 'New ' + who.company + ' invoice: ' + p.name + (inv.amount ? ', ' + inv.amount : '') + (inv.number ? ' (' + inv.number + ')' : '') + ': ' + hypeFileUrl(inv.id), '',
        sheetId ? 'Please tick Processed and add the PO on the shared sheet: ' + hypeSheetUrl(sheetId) : 'Please reply with the PO number once it’s processed.', '', 'Thank you!'].join('\n');
    } else return null;
    // bug-check: each address once (coaches type their assistants, even Kody, into the copy question): To first, then Cc, then Bcc
    to = hypeAddrs(to); cc = hypeAddrs(cc).filter(function (e) { return to.indexOf(e) < 0; });
    bcc = hypeAddrs(bcc).filter(function (e) { return to.indexOf(e) < 0 && cc.indexOf(e) < 0; });
    return { kind: kind, to: to, cc: cc, bcc: bcc, subject: subject, body: body, missing: missing };
  }
  /** A draft as a mailto link: { href, full } (full false: the body is too long for a link, so the page copies it for pasting). */
  function hypeMailto(m) {
    var enc = encodeURIComponent, addr = function (a) { return enc((a || []).join(',')).replace(/%40/g, '@').replace(/%2C/g, ','); };
    var q = []; if (m.cc && m.cc.length) q.push('cc=' + addr(m.cc)); if (m.bcc && m.bcc.length) q.push('bcc=' + addr(m.bcc)); q.push('subject=' + enc(m.subject));
    var head = 'mailto:' + addr(m.to) + '?' + q.join('&'), full = head + '&body=' + enc(m.body);
    return full.length <= 1900 ? { href: full, full: true } : { href: head, full: false };
  }
  /** The emails a project's window offers, in the order they come up: [kind]. */
  function hypeMailKinds(p) {
    var s = p.steps, last = hypeLatest(p), out = [];
    if (hypeHas(s, 'contacted') && !hypeHas(s, 'form')) out.push('formagain');
    if (hypeHas(s, 'form') || last) out.push('thread');
    if (!hypeHas(s, 'song') && last && str(last.song) === HYPE_SONG_ASK) out.push('song');
    if (last && str(last.access) === HYPE_ACCESS[2] && !hypeHas(s, 'filmed')) out.push('access');
    out.push('preview');
    if (p.notes) out.push('changes');
    if (hypeHas(s, 'preview') && !hypeHas(s, 'coachok')) out.push('nudge');
    if (hypeHas(s, 'coachok') && !hypeHas(s, 'districtok')) out.push('nudgedistrict');
    if (p.drop && p.drop.logo && !p.drop.final) out.push('nologo');  // Q-029
    out.push('loaded');
    if (p.drop && p.drop.logo && hypeHas(s, 'told')) out.push('posted');
    if (p.invoice && !p.invoice.mailed && !hypeHas(s, 'paid')) out.push('invoice');  // Q-030: only while the app couldn't send it (no processor email)
    return out;
  }
  /** The To-do's reminders for the projects, each with the email that answers it (mail): the kickoff wave, the form not back, the song, access
   * and quiet previews. stateOf(item, due) → ''|done|skipped. A reminder ticks itself when its step is ticked; past ones are gone. */
  function hypeNudgeTodo(M, today, stateOf) {
    today = str(today || M.now).slice(0, 10); var out = [], off = daysOffSet(M.settings['Hiring Days Off']), who = hypePeople(M.settings);
    var st = function (item, due) { return stateOf ? stateOf(item, due) : ''; };
    var wave = hypeWave(M, today), waveSt = '';
    // ticked by hand, it stays done while the wave holds the same programs (its item is the same)
    if (wave) ((M.db || {})['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year && str(r.Item) === wave.item) waveSt = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    if (wave) out.push({ id: wave.item + '|' + today, item: wave.item, source: 'hypemail', group: 'prep', title: 'Kickoff, ' + wave.season + ' wave: ' + plural(wave.projects.length, 'program'), due: today, byItem: true,
      state: waveSt, auto: true, autoText: 'each program is ticked Coach contacted', note: wave.projects.slice(0, 3).map(function (p) { return p.name; }).join(', ') + (wave.projects.length > 3 ? ' and ' + (wave.projects.length - 3) + ' more' : ''),
      go: 'hypekick', key: wave.item, superseded: false });
    hypeProjects(M, today).forEach(function (p) {
      var s = p.steps, last = hypeLatest(p), gone = p.first ? p.first.date < today : false;
      if (hypeHas(s, 'paid') || p.reused) return;
      var add = function (tag, due, title, note, done, autoText, mail, past) {
        var item = 'HYPE' + tag + '-' + p.key, x = st(item, due);
        out.push({ id: item + '|' + due, item: item, source: 'hypemail', group: 'prep', title: title, due: due, state: x || (done ? 'auto' : ''), auto: !!autoText, autoText: autoText || '',
          note: note, go: 'hypeproj:' + p.key, key: p.key, mail: mail, superseded: !!past });
      };
      if (isDate(s.contacted)) add('FORM', addSchoolDays(s.contacted, HYPE_FORM_DAYS, off), p.name + ': no form back yet', 'Kickoff sent ' + fmtDate(s.contacted, { weekday: false }), hypeHas(s, 'form'), 'the form comes back', 'formagain', gone);
      if (p.shoot && last && str(last.song) === HYPE_SONG_ASK) add('SONG', addDays(p.shoot, -HYPE_SONG_DAYS), 'Song for ' + p.name + '?', 'Shoot ' + fmtDate(p.shoot), hypeHas(s, 'song'), 'the song is settled', 'song', p.shoot < today);
      if (p.shoot && last && str(last.access) === HYPE_ACCESS[2]) add('ACCESS', schoolDaysBefore(p.shoot, HYPE_ACCESS_DAYS, off), p.name + ': book the space or have it unlocked', 'Shoot ' + fmtDate(p.shoot) + ' · the coach said Not yet', false, '', 'access', p.shoot < today);
      if (isDate(s.preview)) add('QUIET', addDays(s.preview, HYPE_QUIET_DAYS), p.name + ': preview sent ' + fmtDate(s.preview, { weekday: false }) + ', no Coach OK yet', 'Ask the coach', hypeHas(s, 'coachok'), 'Coach OK is ticked', 'nudge', gone);
      if (isDate(s.preview) && hypeHas(s, 'coachok')) add('OKAY', addDays(s.preview, HYPE_QUIET_DAYS), p.name + ': Coach OK, waiting on ' + who.april.first, 'Preview sent ' + fmtDate(s.preview, { weekday: false }), hypeHas(s, 'districtok'), 'District OK is ticked', 'nudgedistrict', gone);
    });
    return out;
  }
  /* ---- Q-029 (part 3 of the hype video projects; his Keep on all 18 choices, Dec 1): Tang Drop Off and the footage. PiRaiders › Tang Drop Off
   * (Current year › Tang Drop Off with the four-folder layout) holds Invoices, Completed videos › Without logo and With logo, and Archive; it is
   * shared once with the videographer's Google account (editor). Every hour the app reads the two Completed videos folders: a video is matched to a
   * program by its name (exactly one must fit, never a guess) and the app files its own copy: without logo → the program's Hype Videos folder under
   * the steady name (the board finds it, Q-022) and Final file in ticks; with logo → <that folder> › With logo, shared view-only with the coaches,
   * for the OK-to-post email. A name it can't place waits for his pick. Last season's footage folder per program is shared with the videographer as a
   * viewer and linked on the project. Hype Videos gains Drop Files and Footage (JSON). Invoices are part 4. */
  var HYPE_DROP_PATHS = { invoices: ['Invoices'], videos: ['Completed videos'], plain: ['Completed videos', 'Without logo'], logo: ['Completed videos', 'With logo'], archive: ['Archive'] };
  var HYPE_DROP_SHARED = 'Hype Drop Shared', HYPE_DROP_LAST = 'Hype Drop Last', HYPE_POST_FOLDER = 'With logo', HYPE_GOOGLE = 'Hype Videographer Google Account';
  function hypeDropKey(kind, year) { return 'Hype Drop ' + ({ seen: 'Seen', wait: 'Waiting' })[kind] + ': ' + str(year); }
  /** His words (Dec 3): nothing reaches Kody until he says so, so he can test the folder first. Share with Kody… writes the day into
   * Settings › Hype Drop Share; until then Tang Drop Off, last season's footage and the shared sheet are never shared with the videographer. */
  var HYPE_DROP_SHARE = 'Hype Drop Share';
  function hypeKodyShareOn(S) { return isDate(str((S || {})[HYPE_DROP_SHARE]).slice(0, 10)); }
  /** The account Tang Drop Off and the footage are shared with: his Google account in Settings, else his email. '' = none yet. */
  function hypeKodyAccount(S) {
    var g = str((S || {})[HYPE_GOOGLE]).trim().toLowerCase();
    return /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(g) ? g : hypePeople(S).kody.email;
  }
  /** Drop Files as stored → { final: { id, src, at, name }, logo: { … } } (each only when filed). */
  function hypeDropRead(v) {
    var o = hypeJson(v, {}), out = {};
    if (!o || Array.isArray(o)) return out;
    ['final', 'logo'].forEach(function (k) { var x = o[k]; if (x && typeof x === 'object' && str(x.id)) out[k] = { id: str(x.id), src: str(x.src), at: str(x.at).slice(0, 16), name: str(x.name) }; });
    return out;
  }
  /** "2026-2027" → "2025-2026" ('' when it isn't a school year). */
  function hypeLastYear(year) { var m = /^(\d{4})-(\d{4})$/.exec(str(year)); return m ? (+m[1] - 1) + '-' + (+m[2] - 1) : ''; }
  /** Footage as stored → { to (the account it was shared with), at, folders: [{ id, name }], none (no game filmed last season) }. */
  function hypeFootageRead(v) {
    var o = hypeJson(v, {}); if (!o || Array.isArray(o)) o = {};
    var folders = (Array.isArray(o.folders) ? o.folders : []).filter(function (f) { return f && str(f.id); }).map(function (f) { return { id: str(f.id), name: str(f.name) }; });
    return { to: str(o.to), at: str(o.at).slice(0, 16), folders: folders, none: !!o.none && !folders.length };
  }
  function hypeFootageValue(to, at, folders) { return JSON.stringify({ to: str(to), at: str(at).slice(0, 16), folders: (folders || []).map(function (f) { return { id: str(f.id), name: str(f.name) }; }), none: !(folders || []).length }); }
  function hypeFolderUrl(id) { return 'https://drive.google.com/drive/folders/' + str(id); }
  function hypeFileUrl(id) { return 'https://drive.google.com/file/d/' + str(id) + '/view'; }
  /*SERVER-ONLY: Q-030 (the page's size ceiling): Tang Drop Off's matching and planning run in Apps Script only. */
  /** Last season's games of a program that have a footage folder: [{ key, date, id }] (the Events rows of the school year before, that home
   * school and sport, not cancelled). */
  function hypeFootageGames(db, year, school, sport) {
    var last = hypeLastYear(year);
    return ((db && db.Events) || []).filter(function (e) {
      return last && str(e['School Year']) === last && !bool(e.Cancelled) && str(e['Footage Folder ID']).trim() && norm(e['Home School']) === norm(school) && norm(e['Event Type']) === norm(sport);
    }).map(function (e) { return { key: str(e['Event Key']), date: str(e['Event Date']).slice(0, 10), id: str(e['Footage Folder ID']).trim() }; })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });
  }
  /** The folders to share for a program's footage: each game folder's own folder when that folder is the sport's ("WEHS Volleyball": its name holds
   * every word of the sport), else the game folder itself; each once. games: [{ id, name, parent: { id, name } | null }]. */
  /** A sport's words as hypeRead reads a name ("Track & Field" → ['track', 'field']). */
  function hypeSportWords(sport) { return norm(hypeTab(sport)).replace(/[’'`]/g, '').replace(/[_.\-–—()\[\],+&]+/g, ' ').split(' ').filter(Boolean); }
  function hypeFootagePick(sport, games) {
    var words = hypeSportWords(sport), seen = {}, out = [];
    var isSport = function (n) { var w = ' ' + norm(n).replace(/[’'`]/g, '').replace(/[_.\-–—()\[\],+&]+/g, ' ') + ' '; return words.length > 0 && words.every(function (x) { return w.indexOf(' ' + x + ' ') >= 0; }); };
    (games || []).forEach(function (g) {
      if (!g || !str(g.id)) return;
      var f = g.parent && str(g.parent.id) && isSport(g.parent.name) ? { id: str(g.parent.id), name: str(g.parent.name) } : { id: str(g.id), name: str(g.name) };
      if (!seen[f.id]) { seen[f.id] = 1; out.push(f); }
    });
    return out;
  }
  /** Which program a file from Tang Drop Off is for, by its name: { key, why }. Exactly one program must fit (its sport's words, the school when
   * the name says one, Girls or Boys where the program says one); else why it waits for his pick. JV and freshman names are never placed. */
  function hypeDropMatch(projects, name) {
    var rd = hypeRead(name), w = ' ' + rd.words + ' ';
    if (/\b(jv|junior varsity|freshman|freshmen|frosh|9th|sub ?varsity|b team)\b/.test(rd.words)) return { key: '', why: 'Its name says JV or freshman' };
    var side = function (p) { return hypeSide(p.school) || (norm(p.school) === 'high' ? 'high' : ''); };
    var fit = (projects || []).filter(function (p) {
      var t = hypeSportWords(p.sport);
      return t.length && t.every(function (x) { return w.indexOf(' ' + x + ' ') >= 0; });
    });
    if (!fit.length) return { key: '', why: rd.words ? 'No program on Hype videos fits “' + rd.words + '”' : 'Its name has no sport' };
    if (rd.side) { fit = fit.filter(function (p) { return side(p) === rd.side; }); if (!fit.length) return { key: '', why: 'That school has no such program on Hype videos' }; }
    if (rd.gender) { fit = fit.filter(function (p) { var g = hypeGender(p.sport); return !g || g === rd.gender; }); if (!fit.length) return { key: '', why: 'No ' + rd.gender + ' program on Hype videos fits' }; }
    if (fit.length === 1) return { key: fit[0].key, why: '' };
    var sides = {}; fit.forEach(function (p) { sides[side(p)] = 1; });
    if (!rd.side && Object.keys(sides).length > 1) return { key: '', why: 'Its name has no school' };
    if (!rd.gender && fit.some(function (p) { return hypeGender(p.sport); })) return { key: '', why: 'Its name says neither Girls nor Boys' };
    return { key: '', why: 'Two programs fit' };
  }
  /** Where a program's copies go: { path (a media place: [<Stadium or Arena Playback>, 'Hype Videos']), ev, setting (Settings › General › Playback Systems ›
   * Hype Videos folder, which wins), why ('' or why the app can't tell which building's folder) }. */
  function hypeDropHome(M, p) {
    var S = (M && M.settings) || {}, set = driveFolderId(S[hypeKey('folder', M.year)] || ''), ev = (p && p.first && p.first.ev) || null;
    var path = [mediaVenue(ev || { type: p && p.sport, venue: '', name: '' }), 'Hype Videos'];
    if (set) return { path: path, ev: ev, setting: set, why: '' };
    if (dlOn(S) && !dlFromMedia(path, ev, { year: M.year, active: S['Active School Year'] })) return { path: path, ev: ev, setting: '', why: 'The app can’t tell which gym’s Hype Videos folder: give its first home game a Venue that says Montgomery Center or William Center' };
    return { path: path, ev: ev, setting: '', why: '' };
  }
  /** The name of the app's copy: "WEHS Girls Basketball Hype.mp4" (the steady name: the board finds it) or "… Hype with logo.mp4". */
  function hypeDropCopyName(p, name, kind) {
    var ext = (HYPE_VIDEO_RE.exec(str(name)) || ['.mp4'])[0].toLowerCase();
    return boardFileSafe(str(p && p.name) + ' Hype' + (kind === 'logo' ? ' with logo' : ''), 90) + ext;
  }
  /** What one look at Tang Drop Off does. files: [{ id, name, mime, at, kind: 'plain' | 'logo' }] (the server's listing of Completed videos ›
   * Without logo and With logo). o: { seen: { id: 1 } (filed or passed over before), picks: { id: project key } (his picks), today }.
   * → { file: [{ id, name, at, kind, key, program, copyName, home }], wait: [{ id, name, at, kind, why }], older: [ids] }. Two new files of one
   * kind for one program: the newest is filed, the other passed over (older). */
  function hypeDropPlan(M, files, o) {
    o = o || {}; var seen = o.seen || {}, picks = o.picks || {}, P = hypeProjects(M, o.today), byKey = {}, best = {}, out = { file: [], wait: [], older: [] };
    P.forEach(function (p) { byKey[p.key] = p; });
    (files || []).forEach(function (f) {
      if (!f || !str(f.id) || seen[str(f.id)] || !hypeIsVideo(f)) return;
      var pk = str(picks[str(f.id)]), m = pk && byKey[pk] ? { key: pk, why: '' } : hypeDropMatch(P, f.name);
      var x = { id: str(f.id), name: str(f.name), at: str(f.at).slice(0, 16), kind: f.kind === 'logo' ? 'logo' : 'plain', key: m.key, why: m.why };
      if (!x.key) { out.wait.push({ id: x.id, name: x.name, at: x.at, kind: x.kind, why: x.why }); return; }
      var k = x.key + '|' + x.kind, b = best[k];
      if (!b || x.at > b.at || (x.at === b.at && x.name > b.name)) { if (b) out.older.push(b.id); best[k] = x; } else out.older.push(x.id);
    });
    Object.keys(best).sort(function (a, b) { return a.split('|')[0].localeCompare(b.split('|')[0]) || (/\|plain$/.test(a) ? -1 : 1); }).forEach(function (k) {  // a program's plain copy first
      var x = best[k], p = byKey[x.key], home = hypeDropHome(M, p);
      if (home.why) { out.wait.push({ id: x.id, name: x.name, at: x.at, kind: x.kind, why: home.why }); return; }
      out.file.push({ id: x.id, name: x.name, at: x.at, kind: x.kind, key: x.key, program: p.name, copyName: hypeDropCopyName(p, x.name, x.kind), home: home });
    });
    out.wait.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return out;
  }
  /*END SERVER-ONLY*/
  /** The filed copies onto the projects: done [{ key, kind, id (the copy), src, at, name }] → { rows: [changed rows, copied] }. A copy without the
   * logo ticks Final file in (today) when it isn't ticked. */
  function hypeDropApply(db, year, done, now) {
    var rows = (db[HYPE_PROJECT_TABLE] || []).filter(function (r) { return str(r['School Year']) === str(year) && str(r['Project Key']); }), byKey = {}, changed = {};
    rows.forEach(function (r) { byKey[str(r['Project Key'])] = r; });
    (done || []).forEach(function (d) {
      var r = byKey[str(d && d.key)]; if (!r || !str(d.id)) return;
      var c = changed[r['Project Key']] || (changed[r['Project Key']] = Object.assign({}, r)), f = hypeDropRead(c['Drop Files']), slot = d.kind === 'logo' ? 'logo' : 'final';
      f[slot] = { id: str(d.id), src: str(d.src), at: str(d.at).slice(0, 16), name: str(d.name) };
      c['Drop Files'] = JSON.stringify(f);
      if (slot === 'final') { var s = hypeProjSteps(c.Steps); if (!hypeHas(s, 'final')) { s.final = str(now).slice(0, 10); c.Steps = hypeProjStepsValue(s); } }
      c['Updated At'] = str(now);
    });
    return { rows: Object.keys(changed).map(function (k) { return changed[k]; }) };
  }
  /*SERVER-ONLY*/
  /** Footage found onto the projects: done [{ key, value (hypeFootageValue) }] → { rows }. */
  function hypeFootageApply(db, year, done, now) {
    var byKey = {}, out = [];
    (db[HYPE_PROJECT_TABLE] || []).forEach(function (r) { if (str(r['School Year']) === str(year) && str(r['Project Key'])) byKey[str(r['Project Key'])] = r; });
    (done || []).forEach(function (d) { var r = byKey[str(d && d.key)]; if (!r || str(r.Footage) === str(d.value)) return; out.push(Object.assign({}, r, { Footage: str(d.value), 'Updated At': str(now) })); });
    return { rows: out };
  }
  /*END SERVER-ONLY*/
  /** The files waiting for his pick (Settings › Hype Drop Waiting: <year>): [{ id, name, at, kind, why }]. */
  function hypeDropWaiting(S, year) {
    var a = hypeJson((S || {})[hypeDropKey('wait', year)], []);
    return Array.isArray(a) ? a.filter(function (x) { return x && str(x.id); }).map(function (x) { return { id: str(x.id), name: str(x.name), at: str(x.at).slice(0, 16), kind: x.kind === 'logo' || x.kind === 'invoice' ? x.kind : 'plain', why: str(x.why) }; }) : [];  // Q-030: invoices wait here too
  }
  /** The last look: { at, filed, waiting, footage, invoices, why } (counts only). */
  function hypeDropLast(S) { var o = hypeJson((S || {})[HYPE_DROP_LAST], {}); o = o && !Array.isArray(o) ? o : {}; return { at: str(o.at).slice(0, 16), filed: num(o.filed) || 0, waiting: num(o.waiting) || 0, footage: num(o.footage) || 0, invoices: num(o.invoices) || 0, why: str(o.why) }; }
  /** What waits, in words: "1 video", "2 invoices", "3 files" (videos and invoices together). */
  function hypeWaitWords(list) {
    var inv = (list || []).filter(function (x) { return x.kind === 'invoice'; }).length, n = (list || []).length;
    return plural(n, !inv ? 'video' : inv === n ? 'invoice' : 'file');
  }
  /** bug-check: the waiting row ticked or skipped by hand holds while the same videos wait (its item is the same; HYPEKICK-'s rule). */
  function hypeDropLogState(M, item) {
    var st = ''; ((M.db || {})['To-do Log'] || []).forEach(function (r) { if (str(r['School Year']) === M.year && str(r.Item) === item) st = str(r.State) === 'Skipped' ? 'skipped' : 'done'; });
    return st;
  }
  /** The To-do's Tang Drop Off rows: files that wait for a program; a program whose only final is the logo version (ask for the one without it);
   * and a logo version that came after he told the coaches (send them its link). stateOf(item, due) → ''|done|skipped. */
  function hypeDropTodo(M, today, stateOf) {
    today = str(today || M.now).slice(0, 10); var out = [], st = function (item, due) { return stateOf ? stateOf(item, due) : ''; }, who = hypePeople(M.settings);
    var wait = hypeDropWaiting(M.settings, M.year);
    if (wait.length) {
      var item = 'HYPEDROP-' + hashText(wait.map(function (x) { return x.id; }).sort().join(',')).slice(0, 8);
      out.push({ id: item + '|' + today, item: item, source: 'hypedrop', group: 'prep', title: hypeWaitWords(wait) + ' in Tang Drop Off ' + (wait.length === 1 ? 'needs' : 'need') + ' a program', due: today, byItem: true,
        state: hypeDropLogState(M, item), auto: true, autoText: 'each is filed', note: wait.slice(0, 3).map(function (x) { return x.name; }).join(', ') + (wait.length > 3 ? ' and ' + (wait.length - 3) + ' more' : ''), go: 'hypedrop', key: item, superseded: false });
    }
    hypeProjects(M, today).forEach(function (p) {
      if (p.invoice && !p.invoice.mailed && !hypeHas(p.steps, 'paid')) {  // Q-030: the app sends the invoice email by itself; it waits here only without the processor's email
        var iday = p.invoice.at.slice(0, 10) || today, it = 'HYPEINV-' + p.key, ix = st(it, iday);
        out.push({ id: it + '|' + iday, item: it, source: 'hypemail', group: 'prep', title: p.name + ': tell ' + who.krystal.first + ' about the invoice' + (p.invoice.amount ? ' (' + p.invoice.amount + ')' : ''), due: iday,
          state: ix, auto: true, autoText: 'it was emailed', note: who.krystal.email ? 'The app emails ' + who.krystal.first + ' within the hour.' : 'Her email isn’t in Settings › General › Places › Hype videos, so the app couldn’t send it.', go: 'hypeproj:' + p.key, key: p.key, mail: 'invoice', superseded: false });
      }
      if (hypeHas(p.steps, 'paid') || !p.drop.logo) return;
      var gone = p.first ? p.first.date < today : false, day = p.drop.logo.at.slice(0, 10) || today;
      var add = function (tag, title, note, done, autoText, mail) {
        var it = 'HYPE' + tag + '-' + p.key, x = st(it, day);
        out.push({ id: it + '|' + day, item: it, source: 'hypemail', group: 'prep', title: title, due: day, state: x || (done ? 'auto' : ''), auto: !!autoText, autoText: autoText || '', note: note, go: 'hypeproj:' + p.key, key: p.key, mail: mail, superseded: !!gone });
      };
      if (!p.drop.final) add('NOLOGO', p.name + ': only the version with the logo came in', 'The displays need the version without it. Trim it yourself, or ask ' + who.kody.first + '.', hypeHas(p.steps, 'final'), 'the version without the logo is in', 'nologo');
      if (isDate(p.steps.told) && day > p.steps.told) add('POST', p.name + ': send the coaches the version with ' + who.company + '’s credit', 'It came in after you told them ' + fmtDate(p.steps.told, { weekday: false }), false, '', 'posted');
    });
    return out;
  }
  /* ---- Q-030 (part 4 of the hype video projects; his Keep on all 18 choices, Dec 1): invoices and the shared sheet. Every hour the app reads each
   * new file in Tang Drop Off › Invoices (a PDF's words through a temporary Google copy), matches it to one program by the line it is billed to
   * ("Wylie East Basketball Boys", which wins) or its number (I + school + program + date: IWEHV20260914), never a guess, files a copy in his Tang
   * Invoices folder, ticks Invoice in and emails the invoice processor (him in Cc) by itself (choice 15). Processed moves the copy to Tang Invoices ›
   * Processed, Paid to › Paid. The shared sheet "Hype Videos 2026-27 — shared" (never the app's own Sheet) holds one row per program; the app
   * keeps it current every hour and reads back what the videographer or the processor typed in its six open columns (Shoot date, Song, Preview
   * link, PO, Processed, Paid): a cell that differs from what the app last wrote there is their edit, else the app's value is written. Hype Videos
   * gains Invoice (JSON), PO and Preview Link. */
  var HYPE_INV_FOLDER = 'Tang Invoices Folder', HYPE_INV_STAGES = { processed: 'Processed', paid: 'Paid' }, HYPE_SHEET_BASE = 'Hype Shared Sheet Base';
  function hypeSheetKey(year) { return 'Hype Shared Sheet: ' + str(year); }
  function hypeSheetUrl(id) { return 'https://docs.google.com/spreadsheets/d/' + str(id) + '/edit'; }
  /** "Hype Videos 2026-27 — shared". */
  function hypeSheetTitle(year) { return 'Hype Videos ' + hypeYearShort(year) + ' — shared'; }
  /** A link typed on the sheet: only http(s), else ''. */
  function hypeLinkOk(v) { v = str(v).trim(); return /^https?:\/\/[^\s<>"]+$/i.test(v) ? v.slice(0, 500) : ''; }
  /** Invoice as stored → { id (the app's copy), src (his file), number, amount, at, name, stage ('' | processed | paid), mailed } or null. */
  function hypeInvRead(v) {
    var o = hypeJson(v, null); if (!o || Array.isArray(o) || !str(o.id)) return null;
    return { id: str(o.id), src: str(o.src), number: str(o.number), amount: str(o.amount), at: str(o.at).slice(0, 16), name: str(o.name), stage: HYPE_INV_STAGES[str(o.stage)] ? str(o.stage) : '', mailed: str(o.mailed).slice(0, 16) };
  }
  /** Where a project's invoice copy belongs: 'paid', 'processed' or '' (the folder's top). */
  function hypeInvStage(steps) { return hypeHas(steps, 'paid') ? 'paid' : hypeHas(steps, 'processed') ? 'processed' : ''; }
  /*SERVER-ONLY: Q-030 reading and matching invoices run in Apps Script only (the page's size ceiling). */
  /** A file in Invoices worth reading: a PDF or a picture; a .zip is named so he can open it. */
  function hypeInvKind(f) {
    var n = str(f && f.name), m = str(f && f.mime);
    if (!n || /^desktop\.ini$/i.test(n) || /^\./.test(n) || m === 'application/vnd.google-apps.folder') return '';
    if (/\.zip$/i.test(n) || /zip/i.test(m)) return 'zip';
    return m === 'application/pdf' || /\.pdf$/i.test(n) || /^image\//i.test(m) ? 'read' : '';
  }
  /** "$1,700.00" → "$1,700"; "$900.5" → "$900.50". */
  function hypeMoney(v) {
    var n = Number(str(v).replace(/[$,\s]/g, '')); if (!isFinite(n) || n <= 0) return '';
    var whole = Math.floor(n), cents = Math.round((n - whole) * 100), w = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return '$' + w + (cents ? '.' + (cents < 10 ? '0' : '') + cents : '');
  }
  /** An invoice read from its words and file name: { number, side ('east' | 'high' | ''), code (the program letters: V, BB), billed (the line
   * it is billed to), amount ("$1,700") }. */
  function hypeInvoiceRead(text, name) {
    var t = str(text).replace(/\r/g, ''), all = str(name) + '\n' + t, out = { number: '', side: '', code: '', billed: '', lines: [], amount: '' };
    var m = /\bI(WEH|WE|WH)([A-Z]{1,4})(\d{6,8})\b/.exec(all.toUpperCase());
    if (m) { out.number = 'I' + m[1] + m[2] + m[3]; out.side = m[1] === 'WH' ? 'high' : 'east'; out.code = m[2]; }
    var lines = t.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }), b = -1;
    lines.forEach(function (l, i) { if (b < 0 && /^bill(ed)?\s*to\b/i.test(l)) b = i; });
    if (b >= 0) {
      var rest = [lines[b].replace(/^bill(ed)?\s*to\s*:?\s*/i, '')].concat(lines.slice(b + 1, b + 5)).filter(Boolean);
      out.lines = rest.filter(function (l) { return /wylie|\bw(e)?hs\b/i.test(l); }).map(function (l) { return l.slice(0, 120); })
        .sort(function (a, b) { return (hypeSide(a) ? 0 : 1) - (hypeSide(b) ? 0 : 1); });  // "Wylie East Volleyball" before "Sample district"
      out.billed = out.lines[0] || (rest[0] || '').slice(0, 120);
    }
    var due = '', tot = '';
    lines.forEach(function (l) {
      var x = /\b(amount due|balance due|total due)\b\s*:?\s*(?:usd)?\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i.exec(l); if (x) due = x[2];
      var y = /\btotal\b\s*:?\s*(?:usd)?\s*\$\s*([\d,]+(?:\.\d{1,2})?)/i.exec(l); if (y) tot = y[1];
    });
    out.amount = hypeMoney(due) || hypeMoney(tot);  // bug-check: "Amount Due $0.00" falls back to the Total
    return out;
  }
  /** The letters a program's invoice number can carry: initials of its sport (V, TF), "ball" split (VB, BB), with G or B in front for Girls and
   * Boys where the program says one (GB = Girls Basketball, BB = Boys Basketball). */
  function hypeInvCodes(sport) {
    var w = hypeSportWords(sport), g = hypeGender(sport), init = w.map(function (x) { return x.charAt(0); }).join('').toUpperCase(), out = [];
    var ball = w.length === 1 && /^(.+)ball$/.test(w[0]) ? (w[0].charAt(0) + 'b').toUpperCase() : '';
    [init, ball].filter(Boolean).forEach(function (c) { if (g) { out.push(g.charAt(0) + c); out.push(c + g.charAt(0)); } else out.push(c); });
    return out;
  }
  var HYPE_SPORT_RE = /(ball|soccer|cheer|band|drill|dance|track|swim|diving|tennis|golf|wrestling|lacrosse|cross country|powerlifting|bowling|color guard|spirit|drumline|guard)/;
  /** Which program an invoice is for: { key, why, by ('billed' | 'number') }. The billed-to line wins when both fit and disagree; exactly one
   * program must fit, never a guess. */
  function hypeInvoiceMatch(projects, rd) {
    var side = function (p) { return hypeSide(p.school) || (norm(p.school) === 'high' ? 'high' : ''); };
    var billed = { key: '', why: '' };
    (rd.lines && rd.lines.length ? rd.lines : rd.billed ? [rd.billed] : []).forEach(function (l, i) {  // "Sample district" above "Wylie East Basketball Boys": the first line that fits
      if (billed.key) return; var m = hypeDropMatch(projects, l); if (m.key || !i) { billed = m; if (m.key) rd.billed = l; }
    });
    if (billed.key) return { key: billed.key, why: '', by: 'billed' };
    // bug-check: a billed-to line that names one of our schools (or JV) and fits no program wins over the number: it waits, never a guess
    // A line with only a school ("Wylie East High School", "WHS Athletics") doesn't count: the number still decides then.
    var named = (rd.lines || []).filter(function (l) { return /\b(jv|junior varsity|freshman|freshmen)\b/i.test(l) || HYPE_SPORT_RE.test(norm(l)); })[0];
    if (named) { var nm = hypeDropMatch(projects, named); return { key: '', why: nm.why + ' (billed to “' + named + '”)', by: '' }; }
    var num = [];
    if (rd.number) num = (projects || []).filter(function (p) { return side(p) === rd.side && hypeInvCodes(p.sport).indexOf(rd.code) >= 0; });
    if (num.length === 1) return { key: num[0].key, why: '', by: 'number' };
    if (num.length > 1) return { key: '', why: 'Its number ' + rd.number + ' fits two programs', by: '' };
    if (rd.number) return { key: '', why: 'No program on Hype videos fits its number ' + rd.number + (rd.billed ? ' or “' + rd.billed + '”' : ''), by: '' };
    if (rd.billed) return { key: '', why: billed.why + ' (billed to “' + rd.billed + '”)', by: '' };
    return { key: '', why: 'The app couldn’t read its number or who it’s billed to', by: '' };
  }
  /** What one look at Tang Drop Off › Invoices does. files: [{ id, name, mime, at, text (its words; '' when unread) }]. o: { seen, picks, today,
   * folderOk (his Tang Invoices folder is set) }. → { file: [{ id, name, at, key, program, number, amount }], wait: [{ id, name, at, kind:
   * 'invoice', why }] }. A program that has its invoice already waits for his pick (a corrected invoice replaces it then). */
  function hypeInvoicePlan(M, files, o) {
    o = o || {}; var seen = o.seen || {}, picks = o.picks || {}, P = hypeProjects(M, o.today), byKey = {}, out = { file: [], wait: [] }, took = {};
    P.forEach(function (p) { byKey[p.key] = p; });
    (files || []).slice().sort(function (a, b) { return str(a.at).localeCompare(str(b.at)) || str(a.name).localeCompare(str(b.name)); }).forEach(function (f) {
      var id = str(f && f.id), kind = hypeInvKind(f); if (!id || seen[id] || !kind) return;
      var x = { id: id, name: str(f.name), at: str(f.at).slice(0, 16), kind: 'invoice' }, wait = function (why) { out.wait.push({ id: x.id, name: x.name, at: x.at, kind: 'invoice', why: why }); };
      var pk = str(picks[id]), rd = hypeInvoiceRead(f.text, f.name);
      if (kind === 'zip' && !(pk && byKey[pk])) return wait('A .zip: open it and drop each PDF in Invoices by itself');
      var m = pk && byKey[pk] ? { key: pk, why: '' } : hypeInvoiceMatch(P, rd);
      if (!m.key) return wait(m.why);
      var p = byKey[m.key];
      if (!pk && p.invoice) return wait(p.name + ' has its invoice already (' + (p.invoice.number || p.invoice.name) + '): pick it to replace that one');
      if (took[m.key]) return wait('Two invoices for ' + p.name + ' came in at once');
      if (!o.folderOk) return wait('Paste your Tang Invoices folder in Settings › General › Places › Hype videos, so the app can file it');
      took[m.key] = 1;
      out.file.push({ id: id, name: x.name, at: x.at, key: m.key, program: p.name, number: rd.number, amount: rd.amount });
    });
    out.wait.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return out;
  }
  /*END SERVER-ONLY*/
  /** The filed invoices onto the projects: done [{ key, id (the copy), src, number, amount, at, name }] → { rows }. Ticks Invoice in (today). */
  function hypeInvoiceApply(db, year, done, now) {
    var byKey = {}, changed = {};
    (db[HYPE_PROJECT_TABLE] || []).forEach(function (r) { if (str(r['School Year']) === str(year) && str(r['Project Key'])) byKey[str(r['Project Key'])] = r; });
    (done || []).forEach(function (d) {
      var r = byKey[str(d && d.key)]; if (!r || !str(d.id)) return;
      var c = changed[r['Project Key']] || (changed[r['Project Key']] = Object.assign({}, r));
      c.Invoice = JSON.stringify({ id: str(d.id), src: str(d.src), number: str(d.number), amount: str(d.amount), at: str(d.at || now).slice(0, 16), name: str(d.name), stage: '', mailed: '' });
      var s = hypeProjSteps(c.Steps); if (!hypeHas(s, 'invoice')) { s.invoice = str(now).slice(0, 10); c.Steps = hypeProjStepsValue(s); }
      c['Updated At'] = str(now);
    });
    return { rows: Object.keys(changed).map(function (k) { return changed[k]; }) };
  }
  /*SERVER-ONLY: Q-030 the shared sheet's merge runs in Apps Script only. */
  /** Changes to the stored invoices: list [{ key, stage?, mailed? }] → { rows }. */
  function hypeInvoiceMark(db, year, list, now) {
    var byKey = {}, changed = {};
    (db[HYPE_PROJECT_TABLE] || []).forEach(function (r) { if (str(r['School Year']) === str(year) && str(r['Project Key'])) byKey[str(r['Project Key'])] = r; });
    (list || []).forEach(function (x) {
      var r = byKey[str(x && x.key)], inv = r && hypeInvRead(r.Invoice); if (!inv) return;
      var c = changed[r['Project Key']] || (changed[r['Project Key']] = Object.assign({}, r)), o = hypeJson(c.Invoice, {});
      if (x.stage !== undefined) o.stage = HYPE_INV_STAGES[str(x.stage)] ? str(x.stage) : '';
      if (x.mailed !== undefined) o.mailed = str(x.mailed).slice(0, 16);
      c.Invoice = JSON.stringify(o); c['Updated At'] = str(now);
    });
    return { rows: Object.keys(changed).map(function (k) { return changed[k]; }) };
  }
  /** The shared sheet's columns, in order. The six open ones (the app reads them back) are mapped to their field. Never reword a column: the
   * app finds them by these words. */
  var HYPE_SHEET_COLS = ['Program', 'Head coach', 'Coach’s cell for shoot day', 'First home game', 'Shoot date', 'Song', 'Last season’s footage', 'Preview link', 'Final video',
    'Invoice', 'Invoice link', 'Amount', 'PO', 'Processed', 'Paid'];
  var HYPE_SHEET_OPEN = { 'Shoot date': 'shoot', Song: 'song', 'Preview link': 'preview', PO: 'po', Processed: 'processed', Paid: 'paid' };
  /** The six open fields as the app holds them for a project. */
  function hypeSheetOpen(p) {
    return { shoot: p.shoot || '', song: p.song || '', preview: p.previewLink || '', po: p.po || '', processed: hypeHas(p.steps, 'processed'), paid: hypeHas(p.steps, 'paid') };
  }
  /** A cell read back, made comparable: dates YYYY-MM-DD (the server turns a Date into one), ticks true/false, text trimmed. */
  function hypeSheetNorm(field, v) {
    if (field === 'processed' || field === 'paid') return v === true || /^(true|yes|x|✓)$/i.test(str(v).trim());
    var s = str(v).replace(/\s+/g, ' ').trim();
    if (field === 'shoot') return isDate(s.slice(0, 10)) ? s.slice(0, 10) : s ? '?' : '';
    if (field === 'preview') return s ? hypeLinkOk(s) || '?' : '';
    return field === 'po' ? s.slice(0, 40) : s.slice(0, 120);
  }
  /** One program's row on the shared sheet (open fields from open). */
  function hypeSheetRow(M, p, open) {
    var last = hypeLatest(p), f = p.footage || {}, inv = p.invoice, cell = last ? str(last.cell).slice(0, 40) : '';
    var foot = f.folders && f.folders.length ? f.folders.map(function (x) { return hypeFolderUrl(x.id); }).join('\n') : f.none && f.at ? 'No footage: last season’s games weren’t filmed' : '';
    var vals = { Program: p.name, 'Head coach': p.coaches.head.map(function (c) { return c.name; }).join(', '), 'Coach’s cell for shoot day': cell, 'First home game': p.first ? p.first.date : '',
      'Shoot date': open.shoot, Song: open.song, 'Last season’s footage': foot, 'Preview link': open.preview, 'Final video': p.drop && p.drop.final ? hypeFileUrl(p.drop.final.src || p.drop.final.id) : '',
      Invoice: inv ? inv.number || inv.name : '', 'Invoice link': inv ? hypeFileUrl(inv.id) : '', Amount: inv ? inv.amount : '', PO: open.po, Processed: !!open.processed, Paid: !!open.paid };
    return HYPE_SHEET_COLS.map(function (c) { return vals[c]; });
  }
  /** Reads the sheet's rows (header row first, as the server read them) into { <program name, normed>: { field: value } } by its headers. */
  function hypeSheetRead(grid) {
    var g = Array.isArray(grid) ? grid : [], head = (g[0] || []).map(function (h) { return str(h).trim(); }), at = {}, out = {};
    head.forEach(function (h, i) { at[h] = i; });
    if (at.Program === undefined) return out;
    g.slice(1).forEach(function (r) {
      var name = norm(str((r || [])[at.Program])); if (!name || out[name]) return;
      var o = {}; Object.keys(HYPE_SHEET_OPEN).forEach(function (h) { if (at[h] !== undefined) o[HYPE_SHEET_OPEN[h]] = (r || [])[at[h]]; });
      out[name] = o;
    });
    return out;
  }
  /** The shared sheet against the app. grid: the sheet as read (or null: not read); base: { project key: open fields last written }. A cell that
   * differs from base is their edit and goes onto the project (a shoot date ticks Shoot booked, a song Song settled, a PO PO number; Processed
   * and Paid tick or untick their steps); an unreadable cell (a shoot date that isn't a date) is left for the app's value. → { rows (changed
   * projects), grid (header + one row per program, A to Z), base (the open fields the grid holds), edits: [{ key, name, fields }] }. */
  function hypeSheetMerge(M, grid, base, now) {
    base = base && typeof base === 'object' ? base : {};
    var today = str(now).slice(0, 10), read = grid ? hypeSheetRead(grid) : {}, rows = [], outGrid = [HYPE_SHEET_COLS.slice()], outBase = {}, edits = [];
    var P = hypeProjects(M, today).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    P.forEach(function (p) {
      var app = hypeSheetOpen(p), b = base[p.key], sh = read[norm(p.name)], fin = Object.assign({}, app), changed = [];
      if (b && sh) Object.keys(app).forEach(function (f) {
        if (!Object.prototype.hasOwnProperty.call(sh, f)) return;
        var v = hypeSheetNorm(f, sh[f]), was = hypeSheetNorm(f, b[f]);
        if (v === '?' || v === was || v === app[f]) return;
        fin[f] = v; changed.push(f);
      });
      if (changed.length) {
        var r = Object.assign({}, p.row), s = hypeProjSteps(r.Steps), tick = function (id, on) { if (on && !hypeHas(s, id)) s[id] = today; if (!on) delete s[id]; };
        changed.forEach(function (f) {
          var v = fin[f];
          if (f === 'shoot') { r['Shoot Date'] = v; if (v) tick('booked', true); }
          else if (f === 'song') { r.Song = v; if (v) tick('song', true); }
          else if (f === 'preview') r['Preview Link'] = v;
          else if (f === 'po') { r.PO = v; tick('po', !!v); }
          else tick(f, !!v);  // processed, paid
        });
        r.Steps = hypeProjStepsValue(s); r['Updated At'] = str(now); rows.push(r);
        edits.push({ key: p.key, name: p.name, fields: changed });
      }
      outBase[p.key] = fin;
      outGrid.push(hypeSheetRow(M, p, fin));
    });
    return { rows: rows, grid: outGrid, base: outBase, edits: edits };
  }
  /** The base as stored (Settings › Hype Shared Sheet Base: <year>). */
  function hypeSheetBaseKey(year) { return HYPE_SHEET_BASE + ': ' + str(year); }
  function hypeSheetBase(S, year) { var o = hypeJson((S || {})[hypeSheetBaseKey(year)], {}); return o && !Array.isArray(o) ? o : {}; }
  /*END SERVER-ONLY*/
  /** The year-end checklist and the hourly run: this year's sheet is made by itself once last year had one. */
  function hypeSheetWanted(S, year) { return !str((S || {})[hypeSheetKey(year)]) && !!str((S || {})[hypeSheetKey(hypeLastYear(year))]); }
  /*SERVER-ONLY*/
  /** What changed on the sheet, in words: "Shared sheet: WEHS Volleyball’s PO and Processed". */
  function hypeSheetWords(edits) {
    var label = { shoot: 'shoot date', song: 'song', preview: 'preview link', po: 'PO', processed: 'Processed', paid: 'Paid' };
    return (edits || []).map(function (e) { var f = e.fields.map(function (x) { return label[x] || x; }); return e.name + '’s ' + (f.length > 1 ? f.slice(0, -1).join(', ') + ' and ' + f[f.length - 1] : f[0]); }).join('; ');
  }
  /*END SERVER-ONLY*/
  /* ---- Q-042 (Q-023 part 2; his marks on the logos proposal, all Keep, Dec 1): a Logos part per board. Allsport shows a school's logo from its
   * Shorthand code out of a logos folder on the board's computer, so a logo is never a button. One tick per school per board per school year,
   * "in the logos folder" (Settings › "Board Logos: <year>", JSON { <board key>: { <school key>: { at, by, logo } } }; by is 'you' now, the
   * Courier's later). logo is what was on file when ticked (boardLogoIdent): a new logo or code in Library › Schools reads as "needs the new
   * logo" on every board without writing anything. Each board's folder name: Settings › "Board Logos Folders" (JSON { <board key>: name }). */
  var BOARD_LOGOS_PREFIX = 'Board Logos: ', BOARD_LOGO_FOLDERS_KEY = 'Board Logos Folders', BOARD_LOGO_DAYS = 3, BOARD_LOGO_BY = ['you', 'courier'];
  function boardLogosKey(year) { return BOARD_LOGOS_PREFIX + str(year); }
  function boardLogoJson(v) { var o = hypeJson(v, {}); return o && !Array.isArray(o) ? o : {}; }
  /** The board's logos folder as he named it ("Media › RTD"), or ''. */
  function boardLogoFolder(M, boardKey) { return str(boardLogoJson(M.settings[BOARD_LOGO_FOLDERS_KEY])[str(boardKey)]).replace(/\s+/g, ' ').trim().slice(0, 80); }
  /** The setting's value after naming (or clearing) one board's folder. */
  function boardLogoFolderValue(M, boardKey, name) {
    var all = boardLogoJson(M.settings[BOARD_LOGO_FOLDERS_KEY]), v = cleanText(str(name).replace(/\s+/g, ' ')).trim().slice(0, 80);
    if (v) all[str(boardKey)] = v; else delete all[str(boardKey)];
    return Object.keys(all).length ? JSON.stringify(all) : '';
  }
  /** What the folder must hold for a school at a board: its code and the logo(s) its games there show (the girls' logo on a girls' game). */
  function boardLogoIdent(M, s, games) {
    var ls = {};
    (games || []).forEach(function (ev) { var l = schoolLogoFor(M, s, ev); ls[l ? (l.id ? 'id:' + l.id : 'link:' + l.link) : 'none'] = 1; });
    if (!(games || []).length) { var m = schoolLogo(s); ls[m ? (m.id ? 'id:' + m.id : 'link:' + m.link) : 'none'] = 1; }
    return hashText(str(s && s.code) + '|' + Object.keys(ls).sort().join(',')).slice(0, 12);
  }
  /** This school year's ticks for one board: { <school key>: { at, by, logo } }. */
  function boardLogoTicks(M, boardKey) { var b = boardLogoJson(M.settings[boardLogosKey(M.year)])[str(boardKey)]; return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; }
  /** The Logos part of a board: { board, folder, rows, left, coming } — this school year's opponents in its home games (boardSportGame at this
   * board), one row each: { key, school (null when Library › Schools has no such school), name, code, colours, games, coming, next, sports,
   * tick, state: 'in' | 'new' (ticked, but the logo or code changed since) | 'out' | 'none' (no school to tick) }. Opponents with a game to
   * come first, by their next game; then the rest. left = rows to come that aren't in. */
  function boardLogos(M, boardKey) {
    var bd = (M.boards || []).filter(function (b) { return b.key === str(boardKey); })[0] || null, today = dayOf(M.now), by = {}, order = [], ticks = boardLogoTicks(M, boardKey);
    if (!bd) return { board: null, folder: '', rows: [], left: 0, coming: 0 };
    (M.events || []).forEach(function (ev) {
      if (ev.cancelled) return;
      var g = boardSportGame(M, ev); if (!g || g.board.key !== bd.key) return;
      var t = eventSchools(M, ev), s = t.away, name = str(ev.away).replace(/\s+/g, ' ').trim();
      if (notATeam(M, name)) return;
      if (s && t.home && t.home.key === s.key) return;
      if (!s && (!name || schoolIsOurs(M, name))) return;
      var key = s ? s.key : 'n:' + norm(name), r = by[key];
      if (!r) { r = by[key] = { key: key, school: s, name: s ? s.name : name, code: s ? s.code : '', colours: s ? schoolColours(s) : [], games: [], sports: [] }; order.push(r); }
      r.games.push(ev); if (r.sports.indexOf(g.sport) < 0) r.sports.push(g.sport);
    });
    var rows = order.map(function (r) {
      r.games.sort(function (a, b) { return (a.startDT || a.date).localeCompare(b.startDT || b.date); });
      r.coming = r.games.filter(function (e) { return e.date >= today; });
      r.next = r.coming.length ? r.coming[0] : null;
      var tk = r.school ? ticks[r.school.key] : null;
      r.tick = tk && typeof tk === 'object' ? { at: dayOf(tk.at), by: BOARD_LOGO_BY.indexOf(str(tk.by)) >= 0 ? str(tk.by) : 'you', logo: str(tk.logo) } : null;
      r.ident = r.school ? boardLogoIdent(M, r.school, r.games) : '';
      r.state = !r.school ? 'none' : !r.tick ? 'out' : r.tick.logo && r.tick.logo !== r.ident ? 'new' : 'in';
      return r;
    }).sort(function (a, b) {
      if (!!a.next !== !!b.next) return a.next ? -1 : 1;
      var x = a.next ? (a.next.startDT || a.next.date) : '', y = b.next ? (b.next.startDT || b.next.date) : '';
      return x.localeCompare(y) || a.name.localeCompare(b.name);
    });
    var coming = rows.filter(function (r) { return r.next; });
    return { board: bd, folder: boardLogoFolder(M, bd.key), rows: rows, coming: coming.length, left: coming.filter(function (r) { return r.state !== 'in'; }).length };
  }
  /** The ticks setting after ticking (on) or unticking one school at one board. o: { by ('you'), now }. */
  function boardLogoTickValue(M, boardKey, schoolKey, on, o) {
    o = o || {};
    var all = boardLogoJson(M.settings[boardLogosKey(M.year)]), b = all[str(boardKey)];
    b = b && typeof b === 'object' && !Array.isArray(b) ? b : {};
    if (on) {
      var L = boardLogos(M, boardKey), r = L.rows.filter(function (x) { return x.school && x.school.key === str(schoolKey); })[0];
      var s = r ? r.school : (M.schools || schoolList(M.db || {})).filter(function (x) { return x.key === str(schoolKey); })[0];
      if (!s) return M.settings[boardLogosKey(M.year)] || '';
      b[str(schoolKey)] = { at: dayOf(o.now || M.now), by: BOARD_LOGO_BY.indexOf(str(o.by)) >= 0 ? str(o.by) : 'you', logo: r ? r.ident : boardLogoIdent(M, s, []) };
    } else delete b[str(schoolKey)];
    if (Object.keys(b).length) all[str(boardKey)] = b; else delete all[str(boardKey)];
    return Object.keys(all).length ? JSON.stringify(all) : '';
  }
  /** Where a board's logos go, in words: "Media › RTD" or "the logos folder". */
  function boardLogoWhere(L) { return L && L.folder ? L.folder : 'the logos folder'; }
  /** The To-do's line for a row: "Rowlett’s logo isn’t in the Montgomery Center folder (code ROW)". */
  function boardLogoTitle(L, r) {
    var bn = L.board.name.replace(/\s+(board|display)$/i, '') || L.board.name, at = L.folder ? L.folder + ' at the ' + bn : 'the ' + bn + ' folder', code = r.code ? 'code ' + r.code : 'no Shorthand code yet';
    return r.state === 'new' ? r.name + ' has a new logo for ' + at + ' (' + code + ')' : r.name + '’s logo isn’t in ' + at + ' (' + code + ')';
  }
  /** The To-do (row 4): BOARD_LOGO_DAYS school days before an opponent's next game at a board whose logo isn't in that board's folder. One item
   * per school per board per school year (its due moves with the next game); it ticks itself once the school is ticked. */
  function boardLogoTodo(M, stateOf) {
    var out = [], today = dayOf(M.now), off = daysOffSet(M.settings['Hiring Days Off']), seen = {};
    (M.events || []).forEach(function (ev) { var g = boardSportGame(M, ev); if (g) seen[g.board.key] = g.board; });
    Object.keys(seen).sort().forEach(function (bk) {
      if (seen[bk].kind !== 'Board') return;  // a Daktronics with its own list: its courier copies the logos
      var L = boardLogos(M, bk);
      L.rows.forEach(function (r) {
        if (!r.school || !r.next) return;
        var item = 'LOGO-' + bk + '-' + r.school.key + '-' + M.year.slice(0, 4), due = schoolDaysBefore(r.next.date, BOARD_LOGO_DAYS, off), st = stateOf ? stateOf(item, due) : '';
        if (r.state === 'in' && !st) st = 'auto';
        out.push({ id: item + '|' + due, item: item, source: 'board', group: 'prep', title: boardLogoTitle(L, r), due: due, state: st, auto: true,
          autoText: 'you tick it in the logos folder on the display’s Logos part', note: 'First needed ' + fmtDate(r.next.date, { weekday: false }) + ' · ' + r.next.name, go: 'logos:' + bk, key: r.next.key, superseded: r.next.date < today });
      });
    });
    return out;
  }
  /* ---- Q-043 (Q-023 part 3; his marks on the logos proposal, rows 5 to 7, all Keep, Dec 1): Download for the board › Logos. One zip of a
   * board's logos this school year (every opponent on its Logos part), named by their Shorthand codes, to copy into that board's logos folder:
   * PNG with its see-through background (row 5), as saved, never resized (row 6), in one folder for the board, Logos/ROW.png (row 7). A school
   * with no logo or no Shorthand (or not in Library › Schools, or sharing another school's code) is named before the download. The logo is the
   * one its next game here shows (the girls' logo on a girls' game), else its last game's. The server reads the pictures and turns a JPG, GIF
   * or WebP into a PNG, saying so. */
  var BOARD_LOGO_ZIP_DIR = 'Logos';
  /** { board, folder, files: [{ key (school), name ("Rowlett"), code, file ("Logos/ROW.png"), id | link, girls }], missing: [{ key, name, why,
   * need: 'school' | 'code' | 'logo' | 'same' }] }, both in the Logos part's order. */
  function boardLogoZipList(M, boardKey) {
    var L = boardLogos(M, boardKey), out = { board: L.board, folder: L.folder, files: [], missing: [] }, codes = {};
    L.rows.forEach(function (r) {
      var s = r.school, ev = r.next || r.games[r.games.length - 1] || null;
      if (!s) { out.missing.push({ key: r.key, name: r.name, why: 'isn’t in Library › Schools yet', need: 'school' }); return; }
      var code = boardFileSafe(str(s.code), 40), l = schoolLogoFor(M, s, ev);
      if (!code) { out.missing.push({ key: s.key, name: s.name, why: 'has no Shorthand code yet', need: 'code' }); return; }
      if (!l || (!l.id && !l.link)) { out.missing.push({ key: s.key, name: s.name, why: 'has no logo yet', need: 'logo' }); return; }
      var k = norm(code);
      if (codes[k]) { out.missing.push({ key: s.key, name: s.name, why: 'has the same Shorthand as ' + codes[k] + ' (' + code + ')', need: 'same' }); return; }
      codes[k] = s.name;
      out.files.push({ key: s.key, name: s.name, code: code, file: BOARD_LOGO_ZIP_DIR + '/' + code + '.png', id: l.id || '', link: l.id ? '' : l.link || '', girls: !!l.girls });
    });
    return out;
  }
  /** The window's lines for the schools left out: "2 schools need a logo first: Rowlett, Sachse." One line per reason. */
  function boardLogoMissingText(missing) {
    var by = { logo: [], code: [], school: [], same: [] };
    (missing || []).forEach(function (m) { (by[m.need] || by.logo).push(m); });
    var names = function (l) { return l.map(function (m) { return m.name; }).join(', '); }, n = function (l, one, many) { return plural(l.length, 'school') + ' ' + (l.length === 1 ? one : many); };
    return [by.logo.length ? n(by.logo, 'needs', 'need') + ' a logo in Library › Schools first: ' + names(by.logo) + '.' : '',
      by.code.length ? n(by.code, 'needs', 'need') + ' a Shorthand code first: ' + names(by.code) + '.' : '',
      by.school.length ? n(by.school, 'isn’t', 'aren’t') + ' in Library › Schools yet: ' + names(by.school) + '.' : '',
      by.same.length ? by.same.map(function (m) { return m.name + ' ' + m.why + ': give one of them another code.'; }).join(' ') : ''].filter(Boolean);
  }
  /** The zip's name: "Logos – Stadium board, 2026-2027". */
  function boardLogoZipName(M, L) { if (L && L.all) return boardFileSafe('School logos by Shorthand, ' + str(M && M.year), 120); return boardFileSafe('Logos – ' + (L && L.board ? L.board.name : 'the display') + ', ' + str(M && M.year), 120) || 'Logos'; }
  /** The email for a sport's set: as buttonEmail ({ to, pusher, board, subject, body, missing, sent }), the set's buttons in order and its home
   * games still to come. Sent is this school year's send of this set (Messages › Notes starts with the sport's id). Never a crew name. */
  function boardSetEmail(M, s, o) {
    o = o || {};
    var bd = s.board, all = buttonMailContacts(M), byKey = {};
    all.forEach(function (c) { byKey[c.key] = c; });
    var pusher = bd && bd.who ? byKey[bd.who] || null : null, to = o.to ? byKey[str(o.to)] || null : pusher, bname = bd ? bd.name : 'the display';
    var sig = str(M.settings['Hiring Staff Signature']).replace(/\\n/g, '\n') || str(M.settings['Hiring Email From Name']) || str(M.settings['Program Name']) || 'PiRaiders';
    var lines = ['Hello' + (to && to.name ? ' ' + to.name.split(/\s+/)[0] : '') + ',', '', s.sport + '’s set is loaded on the ' + bname + '. This media stays on it all season, for every home game:'];
    // Q-070 (bug-check): a deck in the set is a slideshow, never on a Daktronics button
    s.set.filter(function (b) { return !boardSlideshow({ files: [{ name: b.name, url: b.url, row: b.row || {} }] }); }).forEach(function (b, i) { lines.push((i + 1) + '. ' + b.label); });
    var coming = (s.coming || []).filter(function (e) { return !e.cancelled; });
    if (coming.length) {
      lines.push('', 'Home games still to come:');
      coming.slice(0, BOARD_SET_MAIL_GAMES).forEach(function (e) { lines.push('- ' + fmtDate(e.date) + (isTime(e.start) ? ', ' + fmtTime(e.start) : '') + ': ' + e.name); });
      if (coming.length > BOARD_SET_MAIL_GAMES) lines.push('- and ' + plural(coming.length - BOARD_SET_MAIL_GAMES, 'more game'));
    }
    if (bd && bd.video) lines.push('', 'How to use the playback system (where the iPad is, charging it, pressing a Daktronics button): ' + bd.video);
    lines.push('', 'Thank you!', '', sig);
    var missing = !s.set.length ? 'The set is empty: Add to the set… first.' : s.left ? 'Mark the set loaded first.' :
      !to ? (o.to ? 'That contact has no email in People › Contacts.' : 'Pick who plays the ' + bname + '’s media (Settings › General › Playback Systems), or pick someone below.') : '';
    return { to: to, pusher: pusher, board: bd, subject: 'Media for ' + s.sport + ' at the ' + bname + ', ' + str(M.year), body: lines.join('\n'), missing: missing,
      sent: buttonMailSent(M.db, s.id, M.year) };
  }
  var BOARD_SET_MAIL_GAMES = 12;
  /* ---- R-109 part 3 (decisions 3053–3056): Board work these events usually have. By code, no Claude. The page holds one school year, so the
   * server hands it last years' events that had board buttons (usualBoardPast: names, dates, type, schools, theme words and button labels;
   * never a crew or a student); the page finds this year's twin of each (same type, same home school, a shared theme word, near the same
   * date a year on) for every coming event with no button yet. */
  var USUAL_BOARD_KEY = 'Usual Board Skipped: ', USUAL_BOARD_YEARS = 2, USUAL_BOARD_LABELS = 8;
  /** Server side: earlier school years' events with Board buttons (the newest USUAL_BOARD_YEARS years that have any), for this year's page.
   * words: the event's theme words (themeWords), less any student's first or last name. → [{ key, year, date, name, type, home, words, board, labels }] */
  function usualBoardPast(db, year) {
    var evBy = {}, files = {}, years = {};
    (db.Events || []).forEach(function (e) { var y = str(e['School Year']); if (/^\d{4}-\d{4}$/.test(y) && y < str(year) && !bool(e.Cancelled) && isDate(str(e['Event Date']).slice(0, 10))) evBy[str(e['Event Key'])] = e; });
    (db['Event Files'] || []).forEach(function (f) {
      var e = evBy[str(f['Event Key'])]; if (!e || fileKind(f.Kind) !== 'Board') return;
      var k = str(e['Event Key']), label = cleanText(str(f.Button) || str(f.Name)).slice(0, 60); if (!label) return;
      var l = files[k] = files[k] || []; if (l.length < USUAL_BOARD_LABELS && !l.some(function (x) { return norm(x) === norm(label); })) l.push(label);
      years[str(e['School Year'])] = 1;
    });
    var keep = Object.keys(years).sort().reverse().slice(0, USUAL_BOARD_YEARS), names = {};
    (db.Students || []).forEach(function (s) { copyTokens(str(s['Scheduling Name']) + ' ' + str(s['First Name']) + ' ' + str(s['Last Name'])).forEach(function (w) { names[w] = 1; }); });
    return Object.keys(files).filter(function (k) { return keep.indexOf(str(evBy[k]['School Year'])) >= 0; }).map(function (k) {
      var e = evBy[k];
      return { key: k, year: str(e['School Year']), date: str(e['Event Date']).slice(0, 10), name: str(e['Event Name']), type: str(e['Event Type']), home: str(e['Home School']),
        words: themeWords(e['Event Name'], e.Notes, copyTokens(e['Away School'])).filter(function (w) { return !names[w]; }), board: str(e.Board), labels: files[k] };
    }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.key.localeCompare(b.key); });
  }
  /** "Not this year" on a suggestion (3056): Settings › "Usual Board Skipped: <year>" = the event keys, comma-separated. */
  function usualBoardSkipped(S, year) { var o = {}; str(S && S[USUAL_BOARD_KEY + year]).split(/[,\s]+/).filter(Boolean).forEach(function (k) { o[k] = 1; }); return o; }
  /** This year's coming events with no board button whose twin last year had some (3053, 3055): [{ event, name, date, twin: { key, name, date, year }, labels, board }],
   * by date. past: usualBoardPast's answer. Cancelled, past and undated events, and those you said Not this year to, never. */
  function usualBoardWork(M, past) {
    if (!past || !past.length || M.readOnly) return [];
    var skip = themeSkip(M), off = usualBoardSkipped(M.settings, M.year), today = dayOf(M.now), y0 = +str(M.year).slice(0, 4), out = [];
    (M.events || []).concat(M.boardEvents || []).forEach(function (ev) {
      if (ev.cancelled || ev.old || !isDate(ev.date) || ev.date < today || off[ev.key] || boardWork(M, ev).buttons.length) return;
      var mine = evThemes(ev, skip); if (!mine.length) return;
      var best = null, bestGap = 0, bestAge = 0;
      past.forEach(function (p) {
        if (p.type !== ev.type || norm(p.home) !== norm(ev.home) || !isDate(p.date)) return;
        var age = Math.max(1, y0 - +str(p.year).slice(0, 4)), gap = Math.abs(dayGap(addDays(p.date, 364 * age), ev.date));
        if (gap > TWIN_DAYS || !shared(mine, (p.words || []).filter(function (w) { return skip.indexOf(w) < 0; })).length) return;
        if (!best || age < bestAge || (age === bestAge && gap < bestGap)) { best = p; bestGap = gap; bestAge = age; }
      });
      if (best) out.push({ event: ev.key, name: ev.name, date: ev.date, twin: { key: best.key, name: best.name, date: best.date, year: best.year }, labels: best.labels.slice(), board: best.board });
    });
    return out.sort(function (a, b) { return a.date.localeCompare(b.date) || a.event.localeCompare(b.event); });
  }
  /** The note on a suggested button: "Usually here: last year's East vs Garland (Oct 31, 2025)." */
  function usualBoardNote(u) { return 'Usually here: last year’s ' + str(u.twin.name) + ' (' + fmtDate(u.twin.date, { weekday: false, year: true }) + ').'; }
  /** Add the ticked buttons (3053): Board rows with the label and no file, like the roll-over's copies, and the twin's board when the event
   * has none and it is still active. o: { keys: [new Event Files keys, one per label], now }. → { files: [rows], events: [{ key, fields }] } */
  function usualBoardRows(M, u, o) {
    var ev = M.eventByKey[u.event], out = { files: [], events: [] }; o = o || {};
    if (!ev) return out;
    u.labels.forEach(function (label, i) {
      var key = (o.keys || [])[i]; if (!key) return;
      var r = eventFileRow({ key: key, year: str(ev.row['School Year']) || M.year, event: ev.key, kind: 'Board', name: label, button: label, link: '', driveId: '', now: o.now });
      r.Notes = usualBoardNote(u); out.files.push(r);
    });
    var bd = u.board && M.boardByKey ? M.boardByKey[u.board] : null;
    if (!ev.boardKey && bd && bd.active && out.files.length) out.events.push({ key: ev.key, fields: { Board: bd.key } });
    return out;
  }
  /** Who pushes it (1868): the event's contacts (Home › Contacts), never a student. */
  function boardWho(M, ev) { return eventContacts(M, ev).filter(function (c) { return !c.sponsor; }); }
  /* ---- R-96 (row 24g): the button email. A reminder to whoever pushes the board's buttons (a coach, the scorekeeper: staff, never a
   * student), once the buttons are loaded: the buttons in order, the board's how-to video, and who sends the graphics. Only on his press. */
  var BOARD_MAIL_PURPOSE = 'Board buttons', BOARD_MAIL_MAX = 6000;  // kept in the Sheet (Messages › Purpose): never reword
  /** Contacts the email can go to: active, not a sponsor's, with an email (People › Contacts never holds a student). */
  function buttonMailContacts(M) { return (M.contacts || []).filter(function (c) { return c.active && !c.sponsor && /@/.test(c.email); }); }
  /** The last send of this event's button email (Messages), or null: { at, to }. */
  function buttonMailSent(db, eventKey, year) {  // Q-014: year, for a sport's set (its id is the same every school year)
    var last = null;
    ((db && db.Messages) || []).forEach(function (m) {
      if (str(m.Purpose) !== BOARD_MAIL_PURPOSE || str(m.Action) !== 'Emailed' || str(m.Notes).split(' · ')[0] !== str(eventKey)) return;
      if (year && str(m['School Year']) !== str(year)) return;
      if (!last || str(m['Sent At']) > str(last.at)) last = { at: str(m['Sent At']), to: str(m.Recipients) };
    });
    return last;
  }
  /** The email for an event: { to (a contact or null), pusher (the board's Who pushes it, or null), board, subject, body, missing, sent }.
   * o.to: a Contact Key picked for this one send. The same in the page's window, the server and the preview. Never a crew name. */
  function buttonEmail(M, ev, o) {
    o = o || {};
    var w = o.system ? playbackLoadWork(M, ev, o.system) : boardWork(M, ev), gone = !w; if (gone) w = boardWork(M, ev);  // Q-172 step 2: o.system: only the media that system loads
    var bd = w.board, all = buttonMailContacts(M), byKey = {};
    all.forEach(function (c) { byKey[c.key] = c; });
    var pusher = bd && bd.who ? byKey[bd.who] || null : null, to = o.to ? byKey[str(o.to)] || null : pusher;
    var when = fmtDate(ev.date) + (isTime(ev.start) ? ', ' + fmtTime(ev.start) : ''), bname = bd ? bd.name : 'the display';
    var gfx = boardWho(M, ev).map(function (c) { return c.name; }).filter(Boolean);
    var sig = str(M.settings['Hiring Staff Signature']).replace(/\\n/g, '\n') || str(M.settings['Hiring Email From Name']) || str(M.settings['Program Name']) || 'PiRaiders';
    var dak = w.buttons.filter(function (b) { return !b.slideshow; }), group = groupWork(M, ev);  // Q-070: a slideshow is never on a Daktronics button
    var lines = ['Hello' + (to && to.name ? ' ' + to.name.split(/\s+/)[0] : '') + ',', '',
      ev.name + ' is ' + when + (ev.venue ? ' at ' + ev.venue : '') + '. ' + (dak.length || group.length ? 'This media is loaded on the ' + bname + ', in this order:' : 'Its graphics are loaded on the ' + bname + '.')];
    dak.concat(group).forEach(function (b, i) { lines.push((i + 1) + '. ' + b.label); });
    if (w.season.length) lines.push('', 'Already on the display: ' + w.season.map(function (b) { return b.label; }).join(', ') + '.');
    if (bd && bd.video) lines.push('', 'How to use the playback system (where the iPad is, charging it, pressing a Daktronics button): ' + bd.video);
    if (gfx.length) lines.push('', 'Graphics from ' + gfx.join(' and ') + '.');
    lines.push('', 'Thank you!', '', sig);
    var missing = gone ? 'That playback system doesn’t load this game any more.' : !bd ? 'Pick the display first (the Display part of the event).' : w.buttons.length && !dak.length ? 'Nothing on this game goes to the display: a slideshow never goes to Daktronics.' : !w.loaded ? 'Mark the media loaded first.' :
      !to ? (o.to ? 'That contact has no email in People › Contacts.' : 'Pick who plays the ' + bd.name + '’s media (Settings › General › Playback Systems), or pick someone below.') : '';
    return { to: to, pusher: pusher, board: bd, subject: 'Media for ' + ev.name + ', ' + fmtDate(ev.date), body: lines.join('\n'), missing: missing,
      sent: buttonMailSent(M.db, ev.key) };
  }
  /* ---- 2.77.0 (R-90, R-93; decisions 2005–): Office files Google opens as its own kind, and slide decks turned into one picture per slide.
   * The server makes a temporary Google copy through Drive's service (the new starter) and puts it in the trash after reading; the rules are here. */
  var GOOGLE_MIME = { sheet: 'application/vnd.google-apps.spreadsheet', doc: 'application/vnd.google-apps.document', slides: 'application/vnd.google-apps.presentation' };
  var SLIDES_MAX = 80;  // 2008: the most slides turned into pictures at once (about a second each; Google stops a job at 6 minutes)
  function officeExt(name) { return str((/\.([a-z0-9]{1,5})$/i.exec(str(name).trim()) || [])[1]).toLowerCase(); }
  /** An Office file Google opens as its own kind (R-90, 2005): 'sheet' (Excel .xlsx/.xls/.xlsm, .ods), 'doc' (an old Word .doc, .rtf, .odt),
   * 'slides' (PowerPoint .pptx/.ppt/.pps/.ppsx, .odp), or '' (a Google file, a .docx, a PDF, a picture: read as they are). */
  function officeKind(mime, name) {
    var m = str(mime).toLowerCase(), e = officeExt(name);
    if (/^application\/vnd\.google-apps\./.test(m)) return '';
    if (/^(csv|tsv|txt)$/.test(e)) return '';  // bug-check (2014): a CSV saved from Excel often comes into Drive typed as Excel; it's still read as CSV
    if (/^(xlsx|xls|xlsm|ods)$/.test(e) || /spreadsheetml|ms-excel|opendocument\.spreadsheet/.test(m)) return 'sheet';
    if (/^(doc|rtf|odt)$/.test(e) || m === 'application/msword' || /^(application|text)\/rtf$/.test(m) || /opendocument\.text/.test(m)) return 'doc';
    if (/^(pptx?|ppsx?|odp)$/.test(e) || /presentationml|ms-powerpoint|opendocument\.presentation/.test(m)) return 'slides';
    return '';
  }
  /** Does a board button's file look like a slide deck (R-93)? A Google Slides link, or a PowerPoint name. The server checks the file itself. */
  /** 2.81.0 (your Change on 2006): a slide deck attached or linked on a board button becomes pictures at once, unless you untick it (Settings). */
  var BOARD_SLIDES_AUTO_KEY = 'Board Slides On Attach';
  function boardSlidesAuto(S) { return str((S || {})[BOARD_SLIDES_AUTO_KEY]).toUpperCase() !== 'FALSE'; }
  function slideDeckLike(f) {
    f = f || {};
    return /^https:\/\/docs\.google\.com\/presentation\//i.test(str(f.url || f.Link)) || officeKind(str(f.mime), str(f.name || f.Name)) === 'slides';
  }
  /** A slide's picture's name (2006): "Senior Night.pptx", slide 3 of 24 → "Senior Night slide 03" (numbers padded so Drive lists them in order,
   * and boardSlideStem reads them back as one slideshow). */
  /** A deck's name without its extension: only a slide deck's (.pptx, .ppt, .pps(x), .odp); a Google Slides title keeps its dots ("Banquet 6.5"). */
  function deckBase(deck) { return fileText(deck).replace(/\.(pptx?|ppsx?|odp)$/i, '').replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90); }
  function slidePicName(deck, i, n) {
    var base = deckBase(deck) || 'Slides';
    var w = String(Math.max(+n || 0, 1)).length < 2 ? 2 : String(n).length;
    var num = String(+i || 0); while (num.length < w) num = '0' + num;
    return base + ' slide ' + num;
  }
  /** The folder the pictures go in, inside the event's own folder (2007): "Senior Night slides". */
  function slideFolderName(deck) { return (deckBase(deck) || 'Slides') + ' slides'; }
  /** The edits that turn a deck button into a slideshow of its pictures (R-93, 2009): the deck's row comes off the event (the deck stays in Drive),
   * one Board row per picture under the same label, none ticked Loaded. pics: [{ id, name, url }] in slide order; keys: one new File Key each. */
  /* R-176 part 3a (contract 1 and 10): link { deck (its Drive ID), attach (this attachment's key, made by the server's Start), slides (how many) } and
   * each picture's { obj (its slide's object ID), slide (1-based) } give the row its lineage under the Engine's key, with the attachment's key, so the
   * publisher keys it attachmentKey:slideObjectId (engineLiveKey). Without them (or out of the bounds) the row has no lineage, as before. */
  var SLIDE_ATTACH_RE = /^[A-Za-z0-9_-]{1,64}$/;
  function slideLineageData(link, p) {
    var okInt = function (v) { return typeof v === 'number' && Math.floor(v) === v && v >= 1 && v <= 500; };
    if (!link || typeof link.deck !== 'string' || !link.deck || link.deck.length > 128 || !SLIDE_ATTACH_RE.test(str(link.attach))) return '';
    if (!p || typeof p.obj !== 'string' || !p.obj || p.obj.length > 128 || !okInt(p.slide) || !okInt(link.slides) || p.slide > link.slides) return '';
    var o = {}; o['piraiders.lineage'] = { v: 1, deckDriveId: link.deck, slideObjectId: p.obj, slide: p.slide, slides: link.slides, attachmentKey: str(link.attach) };
    // R-176 part 3b: the deck's Drive version when it was drawn and Google's render's SHA-256 (source only), so the feed's timed job knows when
    // the deck changed and which slides did (deckLivePlan)
    if (/^[0-9]{1,20}$/.test(str(link.ver))) o['piraiders.lineage'].ver = str(link.ver);
    if (/^[0-9a-f]{64}$/.test(str(p.sha))) o['piraiders.lineage'].sha = str(p.sha);
    return JSON.stringify(o);
  }
  /* Q-078: rows (the Event Files rows, optional): every copy of the deck on that media (same event, same label, same Drive ID) comes off too. */
  function slideshowRows(deckRow, pics, keys, now, link, rows) {
    deckRow = deckRow || {};
    var label = str(deckRow.Button) || deckBase(deckRow.Name) || 'Slideshow';
    var mine = str(deckRow['File Key']), id = str(deckRow['Drive ID']), lab = norm(label), del = mine ? [mine] : [];
    if (id) (rows || []).forEach(function (r) {
      var k = str(r['File Key']);
      if (k && k !== mine && str(r['Event Key']) === str(deckRow['Event Key']) && fileKind(r.Kind) === 'Board' && str(r['Drive ID']) === id && norm(str(r.Button) || fileText(r.Name)) === lab) del.push(k);
    });
    var put = (pics || []).map(function (p, i) {
      var r = eventFileRow({ key: keys[i], year: str(deckRow['School Year']), event: str(deckRow['Event Key']), kind: 'Board', name: p.name, link: p.url, driveId: p.id, now: now, button: label });
      var d = slideLineageData(link, p); if (d) r.Data = d;
      return r;
    });
    return { del: del, put: put, label: label };
  }
  /** Q-078: the deck a picture was drawn from (its lineage's deckDriveId), or ''. Reaches the page (engineLineage is server only). */
  function slideDeckIdOf(data) {
    var s = str(data); if (!s || s.charAt(0) !== '{') return '';
    var o; try { o = JSON.parse(s); } catch (e) { return ''; }
    var l = o && typeof o === 'object' && !Array.isArray(o) ? o['piraiders.lineage'] : null;
    return l && typeof l === 'object' && l.v === 1 && typeof l.deckDriveId === 'string' ? l.deckDriveId : '';
  }
  /** Q-078: is this file already on the event? r: { id (Drive ID), url }. → { k: 'file', row } (the same Drive file, or the same web link),
   * { k: 'pictures', row } (a slideshow whose pictures are there: a picture's lineage names it), or null. */
  function fileOnEvent(rows, evKey, r) {
    r = r || {}; var id = str(r.id), url = str(r.url), on = (rows || []).filter(function (x) { return str(x['Event Key']) === str(evKey); });
    var same = on.filter(function (x) { return id ? str(x['Drive ID']) === id : !!url && str(x.Link) === url; })[0];
    if (same) return { k: 'file', row: same };
    var pic = id ? on.filter(function (x) { return slideDeckIdOf(x.Data) === id; })[0] : null;
    return pic ? { k: 'pictures', row: pic } : null;
  }
  /* ---- R-176 part 3b (contract 10, his decision 7): a converted deck stays linked. The feed's timed job (gas/Drive.gs deckLiveRun_) checks each
   * linked deck's Drive version and draws it again by itself when it changed (the server's rules: deckLiveNeeds, deckLivePlan in 34-engine.js).
   * These two reach the page too, for the To-do. */
  /** A picture's whole lineage (the contract's four members plus the source-only attachmentKey, ver, sha, upd) when it has a live key
   * (engineLiveKey's rule), else null. */
  function deckLin(data) {
    var s = str(data); if (!s || s.charAt(0) !== '{') return null;
    var o; try { o = JSON.parse(s); } catch (e) { return null; }
    var l = o && typeof o === 'object' && !Array.isArray(o) ? o['piraiders.lineage'] : null;
    var okInt = function (v) { return typeof v === 'number' && Math.floor(v) === v && v >= 1 && v <= 500; };
    if (!l || typeof l !== 'object' || l.v !== 1 || typeof l.deckDriveId !== 'string' || !l.deckDriveId || l.deckDriveId.length > 128 || !okInt(l.slide) || !okInt(l.slides)) return null;
    if (typeof l.slideObjectId !== 'string' || !l.slideObjectId || l.slideObjectId.length > 128 || !SLIDE_ATTACH_RE.test(str(l.attachmentKey)) || typeof l.attachmentKey !== 'string') return null;
    return l;
  }
  /** The linked decks: one group per attachment key, on a Board row of this school year's events that aren't old or cancelled, from today on
   * (o.all: past ones too, for the To-do). A group whose rows disagree (another deck or event) or repeat a slide (a copied row) is left alone.
   * → [{ attach, deck, eventKey, date, button, rows: [{ key, row, lin }] (slide order) }] by date. */
  function deckLiveGroups(M, o) {
    o = o || {}; var today = dayOf(M.now), by = {}, list = [];
    ((M.db || {})['Event Files'] || []).forEach(function (r) {
      if (fileKind(r.Kind) !== 'Board' || str(r['School Year']) !== M.year) return;
      var l = deckLin(r.Data); if (!l) return;
      var ev = (M.eventByKey || {})[str(r['Event Key'])];
      if (!ev || ev.old || ev.cancelled || !isDate(ev.date) || (!o.all && ev.date < today)) return;
      var g = by[l.attachmentKey];
      if (!g) { g = by[l.attachmentKey] = { attach: l.attachmentKey, deck: l.deckDriveId, eventKey: ev.key, date: ev.date, button: str(r.Button), rows: [], objs: {}, bad: false }; list.push(g); }
      if (g.deck !== l.deckDriveId || g.eventKey !== ev.key || g.objs[l.slideObjectId]) g.bad = true;
      g.objs[l.slideObjectId] = 1;
      g.rows.push({ key: str(r['File Key']), row: r, lin: l });
    });
    return list.filter(function (g) { return !g.bad; }).map(function (g) { delete g.objs; delete g.bad; g.rows.sort(function (a, b) { return a.lin.slide - b.lin.slide || a.key.localeCompare(b.key); }); return g; })
      .sort(function (a, b) { return a.date.localeCompare(b.date) || a.attach.localeCompare(b.attach); });
  }
  /** The decks the app drew again by itself and changed, for the To-do: [{ attach, ev, button, at, n, m }]. */
  function deckUpdates(M) {
    return deckLiveGroups(M, { all: true }).map(function (g) {
      var u = g.rows[0].lin.upd;
      if (!u || typeof u !== 'object' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(str(u.at)) || !(+u.n >= 0) || !(+u.m >= 1)) return null;
      return { attach: g.attach, ev: M.eventByKey[g.eventKey], button: g.button, at: str(u.at), n: +u.n, m: +u.m };
    }).filter(Boolean);
  }
  /* ---- R-168 (decisions 3006–3010): the Slides to pictures window. The server works in short calls (Start, Part, Finish); these are its words. */
  var SLIDES_BATCH = 3;  // 3006: slides per call (about 5 seconds a call)
  /** Seconds left, from the pace so far: null before the first pictures are back (no guess); never negative; whole seconds. */
  function slidesEta(done, total, ms) {
    done = +done || 0; total = +total || 0; ms = +ms || 0;
    if (done <= 0 || ms <= 0) return null;
    return Math.max(0, Math.round(ms / done * Math.max(0, total - done) / 1000));
  }
  /** "about 9 seconds left", "about 2 minutes left", "almost done"; "Working out the time…" before there is a pace. */
  function slidesEtaWords(sec) {
    if (sec === null || sec === undefined || isNaN(sec)) return 'Working out the time…';
    sec = Math.max(0, Math.round(+sec));
    if (sec < 3) return 'almost done';
    if (sec < 60) return 'about ' + sec + ' seconds left';
    var m = Math.round(sec / 60);
    return 'about ' + m + (m === 1 ? ' minute' : ' minutes') + ' left';
  }
  /** One line of the window's list of what really happened. kind: 'open' { deck, slides, n }, 'folder' { where }, 'pic' { i }, 'shortcut',
   * 'button' { label, n }, 'stopped' { n, total }, 'old' { n }. */
  function slidesStepWords(kind, o) {
    o = o || {};
    var pl = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
    if (kind === 'open') return 'Opened ' + (str(o.deck) || 'the deck') + ': ' + pl(+o.slides || 0, 'slide') + (+o.n && +o.n < +o.slides ? ' (pictures of the first ' + o.n + ')' : '');
    if (kind === 'folder') return 'Folder: ' + (str(o.where) || 'the event’s folder');
    if (kind === 'pic') return 'Picture of slide ' + (+o.i || 0);
    if (kind === 'shortcut') return 'Shortcut to the deck';
    if (kind === 'old') return 'Put ' + pl(+o.n || 0, 'older picture') + ' of this deck in the trash';
    if (kind === 'stopped') return 'Stopped after ' + pl(+o.n || 0, 'picture') + ' of ' + (+o.total || 0);
    if (kind === 'button') return 'Turned the media “' + (str(o.label) || 'Slideshow') + '” into a slideshow of ' + pl(+o.n || 0, 'picture');
    if (kind === 'fit') return 'Copy of picture ' + (+o.i || 0) + ' at ' + (o.size && o.size.w ? boardDims(o.size.w, o.size.h) : 'the display’s size');  // R-94 part 2b (3491)
    if (kind === 'fitbutton') return 'The media “' + (str(o.label) || 'Media') + '” plays the ' + (+o.n === 1 ? 'copy' : (+o.n || 0) + ' copies') + '; the originals didn’t change';
    return '';
  }
  /** "Slide 4 of 12": the slide being drawn (done + 1), never past the last. */
  function slidesBarWords(done, n, unit) { done = +done || 0; n = +n || 0; unit = unit === 'picture' ? 'picture' : 'slide'; return done >= n ? plural(n, unit) + ' done' : (unit === 'picture' ? 'Picture ' : 'Slide ') + (done + 1) + ' of ' + n; }  // R-94 part 2b: Fit to the board… counts pictures

  /* ---- 2.82.0 (R-117, decisions 2113–2124): your media lives in your own folder (PiRaiders Shared › 26-27), the TriCaster bookmarks it, and the app
   * only links to its files. Where each file belongs in that folder, and the Tidy up… plan. Pure: the server lists the folder, this decides. */
  var MEDIA_KEY = 'Media Folder: ', MEDIA_TIDY_KEY = 'Last Media Tidy', MEDIA_FROM_KEY = 'Media Move From', MEDIA_FOLDER_NAME = 'Media';
  var MEDIA_VENUES = ['Stadium Playback', 'Arena Playback'], MEDIA_SUBS = ['Ads', 'Promos', 'Hype Videos', 'Events'], MEDIA_DOCS = 'Scripts and Docs', MEDIA_MINE = 'Quick Edits';
  /** Your media folder for a school year (Home › Settings › Drive and forms › Media): its Drive id, or ''. */
  /** A Drive folder link (or a bare Drive id) → its id, or '' (bug-check: never a word or a file's link). */
  function mediaFolderLinkId(v) { v = str(v).trim(); var m = /^(?:https?:\/\/)?drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)/.exec(v) || /^(?:https?:\/\/)?drive\.google\.com\/open\?id=([A-Za-z0-9_-]{25,})/.exec(v); return m ? m[1] : /^[A-Za-z0-9_-]{25,}$/.test(v) ? v : ''; }
  function mediaFolderId(S, year) { return mediaFolderLinkId((S || {})[MEDIA_KEY + str(year || (S || {})['Active School Year'])]); }
  /** Is the media folder set for this year? Then the app makes no game folders, shortcuts, copies or Next game (2115). */
  function mediaHomeOn(S, year) { return !!mediaFolderId(S, year); }
  /** The school year's folder name as you write it: 2026-2027 → "26-27". */
  function mediaYearName(year) { var m = /^(\d{2})(\d{2})-\d{2}(\d{2})$/.exec(str(year)); return m ? m[2] + '-' + m[3] : str(year); }
  /** Stadium or Arena (2114): a volleyball, basketball, wrestling or swim event, or one at a gym, arena, center or natatorium, plays in the arena. */
  function mediaVenue(ev) {
    var t = norm([ev && ev.type, ev && ev.venue, ev && ev.name].map(str).join(' '));
    return /volley|basketball|wrestl|swim|\bdiv(e|ing)\b|\bgym\b|arena|natatorium|\bcenter\b/.test(t) ? MEDIA_VENUES[1] : MEDIA_VENUES[0];
  }
  /** A sponsor's folder name: Drive-unsafe characters out, spaces collapsed (bug-check: the same name from every path). */
  function mediaSafeName(v) { return str(v).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'Sponsor'; }
  var MEDIA_HYPE_RE = /\b(hype|walk ?ons?|run ?outs?|intro|team video|band video|pride of the east)\b/i;
  /** A sponsor (Sponsors, kind Sponsor) a name or folder names. */
  function mediaSponsorFor(M, text) {
    return ((M && M.sponsors) || []).filter(function (sp) { return sp.name && sp.kind === 'Sponsor' && importMediaMatch(sp.name, text) > 0; })[0] || null;
  }
  /** The events and board events of the year (a folder can hold board slides). */
  function mediaEventPool(M) { var yr = yearRange(M); return M.events.concat(M.boardEvents || []).filter(function (e) { return !e.cancelled && isDate(e.date) && e.date >= yr.from && e.date <= yr.to; }); }
  /** Where a file belongs (2114, 2116, 2117, 2124), as a path inside your media folder, or null when the app isn't sure (2121: it asks you).
   * f: { name, path (its folders now), rows (Event Files rows that use it), app (made by the app) }. */
  function mediaHomeFor(M, f) {
    var name = importBase(f.name), path = f.path || [], venue = MEDIA_VENUES.indexOf(path[0]) >= 0 ? path[0] : MEDIA_VENUES[0], rows = f.rows || [];
    var evs = []; rows.forEach(function (r) { var e = M.eventByKey[str(r['Event Key'])]; if (e && evs.indexOf(e) < 0) evs.push(e); });
    var made = rows.some(function (r) { return str(r.Notes).indexOf(ROS_MADE_NOTE) === 0; });
    var kind = rows.length ? fileKind(rows[0].Kind) : '';
    if (made || kind === 'Script' || kind === 'Run of show' || kind === 'Rundown') return evs.length === 1 ? [MEDIA_DOCS, gameFolderName(evs[0])] : evs.length ? [MEDIA_DOCS] : null;
    var spRow = rows.filter(function (r) { return str(r['Sponsor Key']); })[0], sp = spRow ? (M.sponsorByKey || {})[str(spRow['Sponsor Key'])] : null;
    if (!sp) sp = mediaSponsorFor(M, name) || (path[1] === 'Ads' && path[2] ? mediaSponsorFor(M, path[2]) : null);
    if (sp && sp.kind === 'Sponsor') return [venue, 'Ads', mediaSafeName(sp.name)];
    var org = !sp ? ((M && M.sponsors) || []).filter(function (x) { return x.name && x.kind !== 'Sponsor' && importMediaMatch(x.name, name) > 0; })[0] : null;  // an organization's promo
    if (org || /\bpromo/i.test(name)) return [venue, 'Promos'];
    if (MEDIA_HYPE_RE.test(name + ' ' + path.join(' '))) { var arena = /volley|basketball|wrestl|swim/i.test(name) || venue === MEDIA_VENUES[1]; return [arena ? MEDIA_VENUES[1] : MEDIA_VENUES[0], 'Hype Videos']; }
    if (evs.length === 1 && kind !== 'Other') return [mediaVenue(evs[0]), 'Events', gameFolderName(evs[0])];
    if (evs.length > 1 || (sp && sp.kind !== 'Sponsor') || path[1] === 'Promos') return [venue, 'Promos'];
    return null;  // a loose file in Ads that names no sponsor in Home › Sponsors is asked, not guessed
  }
  /** The event a folder is for ("WMI 2026", "Drumline 2026 Board Graphics", "2026-10-29 4th Grade Track Meet"), or null. */
  function mediaFolderEvent(M, name) {
    var pool = mediaEventPool(M), exact = pool.filter(function (e) { return gameFolderName(e) === str(name); })[0]; if (exact) return exact;
    var bare = norm(str(name).replace(/\b(19|20)\d\d(-\d\d-\d\d)?\b/g, ' ')), named = pool.filter(function (e) { return norm(e.name) === bare; });
    if (named.length === 1) return named[0];  // "East vs Sachse 2026": the one event with that name this year
    var one = importOneEvent(M, name, name, pool, null, ''); return one.event && one.sure && !one.also.length ? one.event : null;  // a two-day meet's folder is asked
  }
  /** The choices offered when the app isn't sure (2121): Leave it, Ads › each sponsor, Promos, Hype Videos, Events › each event, Quick Edits. */
  function mediaChoices(M, venue) {
    venue = MEDIA_VENUES.indexOf(venue) >= 0 ? venue : MEDIA_VENUES[0];
    var out = [{ label: 'Leave it where it is', to: null }];
    (M.sponsors || []).filter(function (sp) { return sp.active && sp.kind === 'Sponsor'; }).forEach(function (sp) { out.push({ label: venue + ' › Ads › ' + mediaSafeName(sp.name), to: [venue, 'Ads', mediaSafeName(sp.name)] }); });
    out.push({ label: venue + ' › Promos', to: [venue, 'Promos'] });
    MEDIA_VENUES.forEach(function (v) { out.push({ label: v + ' › Hype Videos', to: [v, 'Hype Videos'] }); });
    mediaEventPool(M).sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (e) { var v = mediaVenue(e); out.push({ label: v + ' › Events › ' + gameFolderName(e), to: [v, 'Events', gameFolderName(e)] }); });
    return out;  // Q-051 (his Dec 2 words): Quick Edits goes, so it is no longer a choice
  }
  /** The Tidy up… plan (2119–2121). scan (from the server): { items: [{ id, name, mime, size, folder, path, desc, shortcut, created, app ('' in your media
   * folder; 'ef' the app's Event files folders; 'next' Next game) }] }. o: { answers: { id: path } }. Returns { repoint: [{ key, name, event, id, url }],
   * trash: [{ id, name, where, why }], moves: [{ id, name, folder, from, to, why }], asks: [{ id, name, from, choices }], keep: [{ id, name, from }] }. */
  function mediaTidyPlan(M, scan, o) {
    o = o || {}; scan = scan || {};
    var items = scan.items || [], ef = (M.db && M.db['Event Files']) || [], answers = o.answers || {};
    var out = { repoint: [], trash: [], moves: [], asks: [], keep: [], trashIds: [] }, byId = {}, rowsOf = {}, gone = {}, placed = {};
    var open = !!scan.open, docs = function (to) { return !!to && to[0] === MEDIA_DOCS; };  // 2125: link sharing on: nothing with crew names goes to Scripts and Docs
    items.forEach(function (it) { byId[it.id] = it; });
    ef.forEach(function (r) { var id = str(r['Drive ID']); if (id) (rowsOf[id] = rowsOf[id] || []).push(r); });
    var origOf = function (r) { var m = new RegExp(IMPORT_ORIGINAL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\S+)').exec(str(r.Notes)); return m ? driveFileId(m[1].replace(/[,;)]+$/, '')) : ''; };
    var pathStr = function (it) { return (it.app === 'ef' ? ['PiRaiders', 'Event files'] : it.app === 'next' ? ['Next game'] : []).concat(it.path || []).join(' › ') || '(top of your media folder)'; };
    var missing = {}; (scan.missing || []).forEach(function (id) { missing[id] = 1; });  // an original that's gone: its row keeps the copy
    // 1. Point every event at the original (2119): a row on an app-made copy goes to its original; a shortcut note is dropped.
    var cleanNotes = function (n) { return str(n).split(' · ').filter(function (seg) { return seg.indexOf(IMPORT_SHORTCUT) !== 0 && seg.indexOf(IMPORT_ORIGINAL) !== 0; }).join(' · '); };
    ef.forEach(function (r) {
      var id = str(r['Drive ID']), orig = origOf(r), notes = str(r.Notes);
      if (orig && orig !== id && !missing[orig]) out.repoint.push({ key: str(r['File Key']), name: str(r.Name), event: str(r['Event Key']), id: orig, url: 'https://drive.google.com/file/d/' + orig + '/view', from: id, notes: cleanNotes(notes) });
      else if (notes.indexOf(IMPORT_SHORTCUT) >= 0) out.repoint.push({ key: str(r['File Key']), name: str(r.Name), event: str(r['Event Key']), id: id, url: str(r.Link), from: '', notes: cleanNotes(notes) });
    });
    var isCopy = {}; out.repoint.forEach(function (x) { if (x.from) isCopy[x.from] = x.id; });
    var sig = function (it) { return str(it.name) + '|' + (num(it.size) || 0); }, origSigs = {};
    items.forEach(function (it) { if (!it.folder && !it.app) origSigs[sig(it)] = 1; });
    Object.keys(isCopy).forEach(function (id) { if (byId[id]) origSigs[sig(byId[id])] = 1; });
    var rowsNow = function (id) { return isCopy[id] ? [] : (rowsOf[id] || []); };
    // 2. What the app made (2119): shortcuts, copies (tagged, or a row's copy, or the same name and size as one), Next game. Its PDFs and the files you
    // attached move to their place; anything else there is yours: the app asks.
    items.filter(function (it) { return it.app && !it.folder; }).forEach(function (it) {
      var used = rowsNow(it.id).length;  // a file an event still uses (its original is gone) is never trashed: it moves to its place
      var why = used ? '' : it.app === 'next' ? 'Next game (the TriCaster bookmarks your media folder now)' : it.shortcut ? 'a shortcut the app made' : str(it.desc).indexOf(IMPORT_COPY_TAG) === 0 ? 'a copy the import made' : isCopy[it.id] ? 'a copy the import made (its events now use the original)' : '';  // bug-check: never a file an event still uses
      if (!why && !rowsNow(it.id).length && origSigs[sig(it)] && num(it.size)) why = 'the same file made again (an extra copy)';
      if (why) { out.trash.push({ id: it.id, name: it.name, where: pathStr(it), why: why }); gone[it.id] = 1; return; }
      var home = mediaHomeFor(M, { name: it.name, path: [], rows: rowsNow(it.id), app: true });
      var ans = answers[it.id];
      if (ans !== undefined) { if (ans && !(open && docs(ans))) { out.moves.push({ id: it.id, name: it.name, folder: false, from: pathStr(it), to: ans, why: 'your pick' }); gone[it.id] = 1; } else out.keep.push({ id: it.id, name: it.name, from: pathStr(it) }); return; }
      if (home && open && docs(home)) { out.keep.push({ id: it.id, name: it.name, from: pathStr(it), why: 'stays private while your media folder has link sharing on' }); return; }
      if (home) { out.moves.push({ id: it.id, name: it.name, folder: false, from: pathStr(it), to: home, why: rowsNow(it.id).length ? 'on ' + (rowsNow(it.id)[0]['Event Key'] ? 'an event' : 'a sponsor') : 'its name' }); gone[it.id] = 1; }
      else out.asks.push({ id: it.id, name: it.name, from: pathStr(it), choices: mediaChoices(M, MEDIA_VENUES[0]) });
    });
    // The app's folders go when nothing of yours is left in them (deepest first).
    var appFolders = items.filter(function (it) { return it.app && it.folder; }).sort(function (a, b) { return (b.path || []).length - (a.path || []).length; });
    appFolders.forEach(function (fo) {
      var inside = items.filter(function (it) { return it.parent === fo.id; });
      if (inside.every(function (it) { return gone[it.id]; })) { gone[fo.id] = 1; out.trash.push({ id: fo.id, name: fo.name, where: pathStr(fo), why: 'the app’s folder, empty once the above are done' }); }
    });
    // Trashing a folder trashes what's in it: list only the top one of each emptied app tree.
    var inTrash = {}; out.trash.forEach(function (t) { inTrash[t.id] = 1; out.trashIds.push(t.id); });
    var underTrash = function (id) { var p = byId[id] && byId[byId[id].parent]; while (p) { if (inTrash[p.id]) return true; p = byId[p.parent]; } return false; };
    out.trash = out.trash.filter(function (t) { return !underTrash(t.id); });
    // 3. Your media into the layout (2114, 2120): event folders under Events with the event's name, files to their home; Quick Edits and Scripts and
    // Docs are left alone; a file already at home stays.
    var mine = items.filter(function (it) { return !it.app; }), skipUnder = {};
    mine.filter(function (it) { return it.folder; }).sort(function (a, b) { return (a.path || []).length - (b.path || []).length; }).forEach(function (fo) {
      var p = fo.path || [], parentPath = p.slice(0, -1);
      if (p[0] === MEDIA_MINE || p[0] === MEDIA_DOCS || skipUnder[fo.parent]) { skipUnder[fo.id] = 1; return; }
      var isVenue = MEDIA_VENUES.indexOf(p[0]) >= 0;
      if (!isVenue) { skipUnder[fo.id] = 1; return; }  // a top folder of your own (an archive, last year's): left as it is
      if (p.length === 1) return;  // a venue: its files and folders are sorted
      if (p.length === 2 && MEDIA_SUBS.indexOf(fo.name) >= 0) return;  // Ads, Promos, Hype Videos, Events
      if (p.length === 3 && p[1] === 'Ads') { skipUnder[fo.id] = 1; return; }  // a sponsor's folder: kept as it is
      var inEvents = p.length === 3 && p[1] === 'Events';
      if (!(p.length === 2 || inEvents)) { skipUnder[fo.id] = 1; return; }
      var ev = mediaFolderEvent(M, fo.name), ans = answers[fo.id];
      skipUnder[fo.id] = 1;  // its files go with it
      if (ans !== undefined) { if (ans) out.moves.push({ id: fo.id, name: fo.name, folder: true, from: p.join(' › '), to: ans, why: 'your pick' }); else out.keep.push({ id: fo.id, name: fo.name, from: p.join(' › ') }); return; }
      if (!ev) { if (!inEvents) out.asks.push({ id: fo.id, name: fo.name, from: p.join(' › '), folder: true, choices: [{ label: 'Leave it where it is', to: null }].concat(mediaEventPool(M).sort(function (a, b) { return a.date.localeCompare(b.date); }).map(function (e) { var v = mediaVenue(e); return { label: v + ' › Events › ' + gameFolderName(e), to: [v, 'Events', gameFolderName(e)] }; })) }); return; }
      var to = [mediaVenue(ev), 'Events', gameFolderName(ev)];
      if (to.join('/') !== p.join('/')) out.moves.push({ id: fo.id, name: fo.name, folder: true, from: p.join(' › '), to: to, why: 'its event, ' + fmtDate(ev.date) + ' ' + ev.name });
    });
    mine.filter(function (it) { return !it.folder; }).forEach(function (it) {
      var p = it.path || [];
      if (skipUnder[it.parent] || p[0] === MEDIA_MINE || p[0] === MEDIA_DOCS) return;
      if (p.length >= 2 && p[1] === 'Events') return;
      var ans = answers[it.id];
      if (ans !== undefined) { if (ans && ans.join('/') !== p.join('/')) out.moves.push({ id: it.id, name: it.name, folder: false, from: p.join(' › ') || '(top)', to: ans, why: 'your pick' }); else out.keep.push({ id: it.id, name: it.name, from: p.join(' › ') }); return; }
      var home = mediaHomeFor(M, { name: it.name, path: p, rows: rowsOf[it.id] || [] });
      if (!home) { if (!(p.length === 2 && (p[1] === 'Promos' || p[1] === 'Hype Videos'))) out.asks.push({ id: it.id, name: it.name, from: p.join(' › ') || '(top of your media folder)', choices: mediaChoices(M, p[0]) }); return; }
      if (home.join('/') !== p.join('/')) out.moves.push({ id: it.id, name: it.name, folder: false, from: p.join(' › ') || '(top)', to: home, why: home[1] === 'Ads' ? 'a ' + home[2] + ' ad' : home[1] === 'Hype Videos' ? 'a hype video' : home[1] === 'Promos' ? 'not a sponsor’s ad' : 'its event' });
    });
    return out;
  }
  /** Where a file you attach (or the app makes) goes in your media folder (2116, 2117, 2124). o: { name, kind, event (an event, or null for every event
   * of a type), sponsor (a sponsor, or null), made (the app's PDF) }. A sponsor's ad: Ads › sponsor; an organization's: Promos; a hype video: Hype
   * Videos; a script, run of show or the app's PDF: Scripts and Docs › event; anything else on one event: Events › event; else Promos. */
  function mediaAttachHome(M, o) {
    o = o || {}; var kind = fileKind(o.kind), ev = o.event || null, venue = ev ? mediaVenue(ev) : MEDIA_VENUES[0];
    if (o.made || kind === 'Script' || kind === 'Run of show' || kind === 'Rundown') return ev ? [MEDIA_DOCS, gameFolderName(ev)] : [MEDIA_DOCS];
    var sp = o.sponsor || (kind === 'Media' ? mediaSponsorFor(M, o.name) : null);
    if (sp) return sp.kind === 'Sponsor' ? [venue, 'Ads', mediaSafeName(sp.name)] : [venue, 'Promos'];
    if (MEDIA_HYPE_RE.test(str(o.name))) return [/volley|basketball|wrestl|swim/i.test(str(o.name)) ? MEDIA_VENUES[1] : venue, 'Hype Videos'];
    return ev ? [venue, 'Events', gameFolderName(ev)] : [venue, 'Promos'];
  }
  /** 2.83.0 (your Nov 9 change, 2138–2140): everything moves into PiRaiders and PiRaiders Shared retires. Move in from your old folder: the school
   * year's folder in it ("26-27" or "2026-2027") gives its folders and files to your media folder (PiRaiders › 2026-2027 › Media); everything else
   * goes to the top of PiRaiders with its name. kids, yearKids: [{ id, name, folder }]. Returns { yearFolder (or null), items: [{ id, name, folder,
   * to: 'media' | 'main' }] }, the media first. */
  function mediaMoveInPlan(year, kids, yearKids) {
    kids = kids || [];
    var names = [mediaYearName(year), str(year)], yf = kids.filter(function (k) { return k.folder && names.indexOf(str(k.name).trim()) >= 0; })[0] || null;
    var items = (yf ? yearKids || [] : []).map(function (k) { return { id: k.id, name: k.name, folder: !!k.folder, to: 'media' }; });
    kids.forEach(function (k) { if (k !== yf) items.push({ id: k.id, name: k.name, folder: !!k.folder, to: 'main' }); });
    return { yearFolder: yf ? { id: yf.id, name: yf.name } : null, items: items };
  }
  /** R-117 part 2 (row 24b; decisions 2123, 2126): what Start the next school year offers to move from this year's media folder into next
   * year's. kids (from the server): [{ id, name, folder, venue, sub ('Hype Videos' | 'Ads') }], each one thing directly inside a venue's Hype
   * Videos or Ads. Hype videos come ticked; a sponsor's folder in Ads comes ticked when it names an active sponsor in Home › Sponsors (a
   * returning sponsor), unticked otherwise; a loose file in Ads comes unticked. → [{ id, name, folder, venue, sub, to: [venue, sub], sponsor, tick }],
   * hype videos first, then ads by name. */
  function mediaRollList(M, kids) {
    var out = [];
    (kids || []).forEach(function (k) {
      var venue = MEDIA_VENUES.indexOf(str(k && k.venue)) >= 0 ? str(k.venue) : '', sub = str(k && k.sub), id = str(k && k.id), name = str(k && k.name);
      if (!venue || !id || (sub !== 'Hype Videos' && sub !== 'Ads')) return;
      var sp = sub === 'Ads' && k.folder ? mediaSponsorFor(M, name) : null;
      out.push({ id: id, name: name, folder: !!k.folder, venue: venue, sub: sub, to: [venue, sub], sponsor: sp ? sp.name : '', tick: sub === 'Hype Videos' || !!(sp && sp.active) });
    });
    return out.sort(function (a, b) { return (a.sub === b.sub ? 0 : a.sub === 'Hype Videos' ? -1 : 1) || a.venue.localeCompare(b.venue) || a.name.localeCompare(b.name); });
  }
  /** The words for the roll-over's media line: "PiRaiders › 2027-2028 › Media with the same folders; moves 3 hype videos and 2 sponsors' ads". */
  function mediaRollWords(list, ticks, to, program) {
    var on = (list || []).filter(function (x) { return ticks && Object.prototype.hasOwnProperty.call(ticks, x.id) ? !!ticks[x.id] : x.tick; });
    var hype = on.filter(function (x) { return x.sub === 'Hype Videos'; }).length, ads = on.length - hype;
    var moves = [hype ? plural(hype, 'hype video') : '', ads ? plural(ads, 'sponsor’s ad', 'sponsors’ ads') : ''].filter(Boolean);
    return (str(program) || 'PiRaiders') + ' › ' + str(to) + ' › ' + MEDIA_FOLDER_NAME + ' is made with the same folders' + (moves.length ? '; moves ' + moves.join(' and ') + ' into it' : '; nothing moves into it');
  }

  /* ---- Q-076 (his Dec 3 approval of the deck, decisions 2 and 3): one Add… at the top of the Library's media panel. A slideshow (a Google
   * Slides link), a video or a picture (a Drive link), then where: a game, or a sport, school, boys or girls bubble as in By event. It goes
   * on by By event's own rules (byEventDrop, byEventGroupDrop): the defaults by kind, nothing ever doubled. The bookmark opens the same
   * window with the link in (SEND_CHOICES.library). No splitting a slideshow into pictures (Q-070 settles the Engine's copy). */
  var LIB_ADD_WORDS = { slideshow: 'slideshow', video: 'video', still: 'picture' };
  var LIB_ADD_VIDEO = /\.(mp4|mov|m4v|avi|wmv|mkv|webm)$/i, LIB_ADD_PICTURE = /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i;
  /** Is this pasted link one the window can look at, for that kind? → '' or why not, in his words. kind: 'slideshow' | 'video' | 'still'. */
  function libAddLinkWhy(kind, url) {
    var u = str(url).trim();
    if (!/^https:\/\//i.test(u)) return 'Paste a link that starts with https://';
    if (/^https:\/\/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//i.test(u)) return 'That’s a folder. Paste the link of a file inside it.';
    if (!/^https:\/\/(drive|docs)\.google\.com\//i.test(u) || !driveFileId(u)) return kind === 'slideshow' ? 'Paste a Google Slides link.' : 'Paste the ' + LIB_ADD_WORDS[kind] + '’s Google Drive link.';
    if (/docs\.google\.com\/(document|spreadsheets|forms)\//i.test(u)) return kind === 'slideshow' ? 'That isn’t a slide deck: paste a Google Slides link.' : 'That isn’t a ' + LIB_ADD_WORDS[kind] + ': paste the ' + LIB_ADD_WORDS[kind] + '’s Drive link.';
    if (kind !== 'slideshow' && /docs\.google\.com\/presentation\//i.test(u)) return 'That’s a slide deck: pick A slideshow for it.';
    return '';
  }
  /** What the server found at the link ({ id, name, url, mime }) is that kind? → '' or why not. A PowerPoint in Drive is a slideshow too. */
  function libAddLookWhy(kind, look, pasted) {
    var l = look || {}, m = str(l.mime).toLowerCase(), nm = str(l.name), deck = m === 'application/vnd.google-apps.presentation' || slideDeckLike({ url: str(l.url) || str(pasted), name: nm, mime: m });
    if (kind === 'slideshow') return deck ? '' : 'That isn’t a slide deck: paste a Google Slides link.';
    if (deck) return 'That’s a slide deck: pick A slideshow for it.';
    if (kind === 'video') return /^video\//.test(m) || (!m && LIB_ADD_VIDEO.test(nm)) ? '' : 'That isn’t a video: paste a video’s Drive link.';
    return /^image\//.test(m) || (!m && LIB_ADD_PICTURE.test(nm)) ? '' : 'That isn’t a picture: paste a picture’s Drive link.';
  }
  /** The file's name as the row keeps it: a video keeps a video ending (mediaKindOf reads it), added from its type when Drive's name has none. */
  function libAddFileName(kind, look) {
    var nm = cleanText(fileText(look && look.name)).slice(0, 110) || 'Media', m = str(look && look.mime).toLowerCase();
    if (kind === 'video' && !LIB_ADD_VIDEO.test(nm)) nm += m === 'video/quicktime' ? '.mov' : '.mp4';
    // bug-check: a PowerPoint in Drive whose name has no ending reads as a deck only by its ending (slideDeckLike); a picture named like a video
    if (kind === 'slideshow' && officeKind(m, '') === 'slides' && officeKind('', nm) !== 'slides') nm += /opendocument/.test(m) ? '.odp' : /ms-powerpoint/.test(m) ? '.ppt' : '.pptx';
    if (kind === 'still' && LIB_ADD_VIDEO.test(nm)) nm += m === 'image/png' ? '.png' : m === 'image/gif' ? '.gif' : m === 'image/webp' ? '.webp' : '.jpg';
    return nm;
  }
  /** The places the window offers for a kind: every bubble (a sport, a school, boys or girls; each type under Not a sport) and every coming
   * game By event shows, in the tree's order, kept to those whose playback systems can play it. → [{ zone ('grp|<key>' | 'game|<key>'),
   * name, sub, depth, game }]. Q-150 review: o.by as the page sorts (byEventTree's; 'venue': a venue's bubbles, each group at that venue, so
   * the rule made is the bubble the page then opens). */
  function libAddPlaces(M, kind, o) {
    var games = byEventGames(M, {}), byKey = Object.create(null), out = [];
    games.forEach(function (g) { byKey[g.key] = g; });
    var can = function (keys) { return byEventSystemsFor(M, keys).some(function (s) { return systemCanPlay(s, kind); }); };
    var game = function (g, depth) { if (can([g.key])) out.push({ zone: 'game|' + g.key, name: fmtDate(g.date) + ' · ' + g.name, sub: g.venue, depth: depth, game: true }); };
    var walk = function (nodes, depth, tree) {
      nodes.forEach(function (n) {
        var g = n.level === 'other' ? null : byEventGroupOf(tree, n.key);
        if (g && can(n.games)) out.push({ zone: 'grp|' + n.key, name: 'Every ' + g.name + ' game', sub: plural(n.games.length, 'coming game') + ', and ones added later', depth: depth, game: false });
        if (n.kids.length) walk(n.kids, depth + 1, tree); else n.games.forEach(function (k) { if (byKey[k]) game(byKey[k], depth + 1); });
      });
    };
    var tree = byEventTree(games, { by: o && o.by }); walk(tree, 0, tree);
    return out;
  }
  /** What Add does: the new media as a Library file (not saved; its rows come from the plan), dropped on the place by By event's rules.
   * o: { kind, name (the label he typed), look ({ id, name, url, mime }), url (pasted), zone, by (the places' sort) }. → the byEventDrop or byEventGroupDrop plan plus
   * { ev (the game's key, or ''), group, where (words) }; ok false with msg when it can't go there. */
  function libAddPlan(M, o) {
    o = o || {}; var kind = str(o.kind), look = o.look || {}, fail = function (msg) { return { ok: false, msg: msg, add: [], patch: [], label: '' }; };
    var why = libAddLookWhy(kind, look, o.url); if (why) return fail(why);
    var label = cleanText(fileText(o.name)).slice(0, 60) || importBase(look.name) || 'Media', tmpKey = '(new media)';
    var tmp = { 'File Key': tmpKey, 'School Year': str(M.year), 'Event Key': '', Kind: 'Board', Name: libAddFileName(kind, look), Button: label, Link: isWebLink(look.url) ? str(look.url) : isWebLink(o.url) ? str(o.url).trim() : '', 'Drive ID': str(look.id), Data: '' };
    var M2 = Object.assign({}, M, { db: Object.assign({}, M.db, { 'Event Files': (M.db['Event Files'] || []).concat([tmp]) }) }), b = { files: [byEventRowFile(tmp)] };
    var media = { id: byEventMediaId(b), ids: byEventIds(b), label: label, kind: mediaKindIn(M2, b), n: 1, games: [], from: { row: tmpKey } };
    if (media.kind !== kind) return fail('That isn’t a ' + LIB_ADD_WORDS[kind] + ' the playback systems can take.');
    var p = str(o.zone).split('|'), at = p.slice(1).join('|'), plan;
    if (p[0] === 'game') {
      if (!byEventShows(M, M.eventByKey[at], dayOf(M.now), false)) return fail('That game isn’t coming up at a venue with playback systems any more.');
      plan = byEventDrop(M2, at, media, '');
      return Object.assign(plan, { ev: at, group: null, where: str(M.eventByKey[at].name) });
    }
    if (p[0] === 'grp') {
      var g = byEventGroupOf(byEventTree(byEventGames(M, {}), { by: o.by }), at); if (!g) return fail('That group isn’t there any more.');  // Q-150 review: the places' tree (o.by)
      plan = byEventGroupDrop(M2, g, media);
      return Object.assign(plan, { ev: '', group: g, where: 'every ' + g.name + ' game' });
    }
    return fail('Pick a game, or a sport, school, boys or girls.');
  }
  /** The window's kind for a sent link (the bookmark's Add to the Library): a deck is a slideshow; a Drive video or picture. */
  function libAddKindOf(sendKind) { return { slides: 'slideshow', powerpoint: 'slideshow', video: 'video', picture: 'still' }[str(sendKind)] || ''; }
  /* R-113 part 1 (Send to PiRaiders; his Keep on 2093–2100): the bookmark button and Send a link… hand the app a page's address.
   * Only an https address the app could link anyway gets in (sendLink); its kind is worked out by code from the address, or from the
   * file's type when the server could look (sendKind); the window lists where that kind can go, most likely first (sendChoices). */
  var SEND_KIND_WORDS = { slides: 'Google Slides deck', powerpoint: 'PowerPoint file', sheet: 'Google Sheet', excel: 'Excel file', doc: 'Google Doc', word: 'Word file',
    pdf: 'PDF', picture: 'Picture', video: 'Video', drive: 'File in Google Drive', ics: 'Calendar link', canva: 'Canva design', office365: 'File in OneDrive or SharePoint', web: 'Web page',
    csv: 'CSV file', audio: 'Sound file', file: 'File' };  // R-114 part 1: kinds of an uploaded file
  var SEND_CHOICES = {
    board: { label: 'Slides to pictures in an event’s media', note: 'Links it as media, then Slides to pictures… makes a picture of each slide.', event: true },
    library: { label: 'Add to the Library', note: 'Opens Add… in the Library with the link in. Then pick a game, or a sport, school, boys or girls.' },  // Q-076 (deck decision 3)
    files: { label: 'Attach to an event’s Files', note: 'Links it on the event’s Files. It stays where it is.', event: true },
    events: { label: 'Import events…', note: 'Reads the schedule in it, with a check list first.' },
    eventsAi: { label: 'Import events… (read by Claude)', note: 'Claude reads the schedule in it, with a check list first.' },
    contacts: { label: 'Import contacts…', note: 'Points of contact, with a check list first.' },
    sponsors: { label: 'Import sponsors…', note: 'Sponsors and their ads, with a check list first.' },
    items: { label: 'Import items…', note: 'Inventory items, with a check list first.' },
    paste: { label: 'Paste a schedule…', note: 'Copy the table from the page, then paste it in.' },
    // R-113 part 2: a Doc's words into an ad's Ad copy… (pick the event, then the ad); an .ics onto the calendar links
    adcopy: { label: 'Ad copy for an event’s ad', note: 'Reads its words into the ad’s Ad copy…. You check them, then Save.', event: true, ad: true },
    cal: { label: 'Add to the calendar links', note: 'The app reads it with the other calendar links (Independent › Settings › Calendar links).' },
    // R-114 part 1 (3244): the places a file sent from this computer can go; each opens the screen you already use for it
    script: { label: 'An event’s Files, as its script', note: 'Puts it on the event’s Files as the Script (Make rundown with AI… reads it there).', event: true },
    media: { label: 'An event’s Files, as media', note: 'An ad, a hype video or a graphic for one event, on its Files as Media.', event: true },
    receipt: { label: 'Inventory › Add a receipt…', note: 'Claude reads what was bought, how many and the price; you check them first.' },
    gear: { label: 'Inventory › Add from photos…', note: 'Claude lists the gear it can see; you check the list first.' },
    // R-114 part 2b (3250): the Library's places and Training's materials; each asks which school, sponsor or session, then opens its screen
    logo: { label: 'A school’s logo (Library › Schools)', note: 'Moves it into PiRaiders › Logos and puts it on the school you pick. Undo takes it off.', pick: 'school' },
    sponsor: { label: 'A sponsor’s ad or logo (Sponsors)', note: 'Moves it into your media folder and adds it to the sponsor you pick, as an ad not on a game yet.', pick: 'sponsor' },
    training: { label: 'Training material (Extras › Training)', note: 'Moves it into PiRaiders › Training and opens Add a material for the session you pick.', pick: 'session' }
  };
  var SEND_ORDER = {
    slides: ['library', 'files'], powerpoint: ['library', 'files'], video: ['library', 'files'],  // Q-076: the Library's Add… window
    sheet: ['events', 'contacts', 'sponsors', 'items', 'files'], excel: ['events', 'contacts', 'sponsors', 'items', 'files'],
    pdf: ['eventsAi', 'files'], picture: ['eventsAi', 'library', 'files'], web: ['files', 'paste'],
    doc: ['files', 'adcopy'], word: ['files', 'adcopy'], ics: ['cal', 'files']  // R-113 part 2 (D-a, D-b)
  };
  function sendLink(v) { v = str(v); return isWebLink(v) ? v : ''; }
  /** The page's title as the bookmark sent it: one plain line, at most 120 characters. */
  function sendTitle(v) { return str(v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); }
  /** look = { mime, name } when the server could look at the Drive file. */
  function sendKind(url, look) {
    var u = sendLink(url); if (!u) return '';
    var m = str(look && look.mime).toLowerCase(), nm = str(look && look.name);
    if (m || nm) {
      if (m === 'application/vnd.google-apps.presentation') return 'slides';
      if (m === 'application/vnd.google-apps.spreadsheet') return 'sheet';
      if (m === 'application/vnd.google-apps.document') return 'doc';
      var ok = officeKind(m, nm);
      if (ok === 'slides') return 'powerpoint';
      if (ok === 'sheet') return 'excel';
      if (ok === 'doc' || /\.docx$/i.test(nm) || /wordprocessingml/.test(m)) return 'word';
      if (m === 'application/pdf' || /\.pdf$/i.test(nm)) return 'pdf';
      if (/^image\//.test(m)) return 'picture';
      if (/^video\//.test(m)) return 'video';
      return 'drive';
    }
    var host = str((/^https:\/\/([^\/?#:]+)/i.exec(u) || [])[1]).toLowerCase(), path = u.split(/[?#]/)[0];
    if (host === 'docs.google.com') {
      if (/\/presentation\//i.test(path)) return 'slides';
      if (/\/spreadsheets\//i.test(path)) return 'sheet';
      if (/\/document\//i.test(path)) return 'doc';
    }
    if ((host === 'docs.google.com' || host === 'drive.google.com') && driveFileId(u)) return 'drive';
    if (/\.ics$/i.test(path)) return 'ics';
    if (/(^|\.)canva\.com$|^canva\.link$/.test(host)) return 'canva';
    if (/(^|\.)sharepoint\.com$|(^|\.)onedrive\.live\.com$|^1drv\.ms$/.test(host)) return 'office365';
    return 'web';
  }
  function sendKindWords(kind) { return SEND_KIND_WORDS[kind] || SEND_KIND_WORDS.web; }
  /** Where a kind of link can go, most likely first: [{ id, label, note, event, ad }]. A kind not in SEND_ORDER (a video, a Drive file,
   * Canva, OneDrive) goes on an event's Files only (2838). Part 2: a Doc or Word file can also go into an ad's Ad copy…; an .ics onto the calendar links. */
  function sendChoices(kind) {
    return (SEND_ORDER[kind] || ['files']).map(function (id) { var c = SEND_CHOICES[id]; return { id: id, label: c.label, note: c.note, event: !!c.event, ad: !!c.ad }; });
  }
  /** R-113 part 2: the ads a sent Doc's words can go on: the event's media rows (Kind Media), a Read first (its words are all it is),
   * then the rest in the Files list's order. [{ key, name, plays, sponsor, hasCopy }]. */
  function sendAds(M, eventKey) {
    var ev = M && M.eventByKey && M.eventByKey[eventKey]; if (!ev) return [];
    var media = eventFiles(M, ev).filter(function (f) { return f.kind === 'Media'; });
    var reads = media.filter(function (f) { return str(f.row['Plays As']) === 'Read'; }), rest = media.filter(function (f) { return str(f.row['Plays As']) !== 'Read'; });
    return reads.concat(rest).map(function (f) {
      var sp = M.sponsorByKey && M.sponsorByKey[str(f.row['Sponsor Key'])];
      return { key: f.key, name: f.name, plays: str(f.row['Plays As']), sponsor: sp ? str(sp.name) : '', hasCopy: !!str(f.row['Ad Copy']).trim() };
    });
  }
  /** R-113 part 2: the events Ad copy for an event's ad offers: sendEvents kept to those with at least one media row. */
  function sendAdEvents(M, today) {
    var has = {}; ((M && M.db && M.db['Event Files']) || []).forEach(function (r) { if (fileKind(r.Kind) === 'Media' && str(r['Event Key'])) has[str(r['Event Key'])] = 1; });
    return sendEvents(M, today).filter(function (e) { return has[e.key] || eventFileRows(M, M.eventByKey[e.key]).some(function (r) { return fileKind(r.Kind) === 'Media'; }); });  // R-125 part 4b
  }
  /** R-113 part 2: the calendar link is already on the calendar links (webcal://, http:// and https:// alike; the host in any case). The row's key or ''. */
  function sendCalHas(db, url) {
    var n = function (v) { v = str(v).replace(/^(webcal|http):\/\//i, 'https://'); var m = /^(https:\/\/)([^\/?#]+)(.*)$/i.exec(v); return m ? 'https://' + m[2].toLowerCase() + m[3] : v; };
    var want = n(url); if (!want) return '';
    var hit = ((db && db['Schedule Links']) || []).filter(function (r) { return str(r['Link Key']) && n(r['Calendar URL']) === want; })[0];
    return hit ? str(hit['Link Key']) : '';
  }
  /** The Files kind a sent link is linked as (bug-check: never the kind the Files box last held): a Doc or Word file is a Script;
   * anything else is Other (2839; change it on the row afterwards). */
  function sendFileKind(kind) { return kind === 'doc' || kind === 'word' ? 'Script' : 'Other'; }
  /** The events the window offers when a choice needs one (2097): the coming ones by date (today's first), then past ones newest first.
   * Cancelled events aren't offered. M = the model (events with key, date, name); today = 'YYYY-MM-DD'. */
  function sendEvents(M, today) {
    var all = ((M && M.events) || []).filter(function (e) { return e && e.key && !e.cancelled && isDate(e.date); });
    var next = all.filter(function (e) { return e.date >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var past = all.filter(function (e) { return e.date < today; }).sort(function (a, b) { return a.date > b.date ? -1 : a.date < b.date ? 1 : 0; });
    return next.concat(past);
  }
  /** The bookmark button's address (2094, 2833): opens the app with ?send=<the page's address>&t=<its title> in a new tab from your click;
   * if Chrome gives no tab back, the same tab goes to the app instead. '' when the app's link isn't a real /exec link. */
  function sendBookmark(appUrl) {
    var a = execUrl(appUrl); if (!a) return '';
    return 'javascript:(function(){var u=\'' + a + '?send=\'+encodeURIComponent(location.href)+\'&t=\'+encodeURIComponent(document.title||\'\');var w=window.open(u,\'_blank\');if(!w)location.href=u;})();';
  }

  /* R-114 part 1 (Import with AI; his blank marks on 3236–3250 = the leans): Send to PiRaiders takes files as well as links (3236). A file
   * from this computer (⇪ Send in the bar, or dropped anywhere, 3237) is saved in PiRaiders Imports (3247); the app's own rules say what it
   * is and where it goes when they can (sendGuess: its type, and a spreadsheet's header row, 3238); Claude looks only when they can't
   * (3239, the server's apiSendClaude), never at a file sendNeverClaude flags (3242), and only picks from the fixed list (sendClaudeOk, 3243).
   * Nothing is filed here: each file opens the screen you already use for it (3244). */
  var SEND_UP_MAX = 15 * 1024 * 1024, SEND_UP_COUNT = 10;  // 3245
  var SEND_UP_ORDER = {
    sheet: ['events', 'contacts', 'sponsors', 'items', 'files'], excel: ['events', 'contacts', 'sponsors', 'items', 'files'], csv: ['events', 'contacts', 'sponsors', 'items', 'files'],
    pdf: ['eventsAi', 'script', 'media', 'receipt', 'files', 'sponsor', 'training'], picture: ['eventsAi', 'media', 'receipt', 'gear', 'files', 'logo', 'sponsor', 'training'],
    doc: ['script', 'adcopy', 'files', 'training'], word: ['script', 'adcopy', 'files', 'training'], slides: ['board', 'media', 'files', 'training'], powerpoint: ['board', 'media', 'files', 'training'],
    video: ['media', 'files', 'sponsor', 'training'], audio: ['media', 'files']
  };
  /** What a file from this computer is, by its type and name: a sendKind word (csv, audio and file added). */
  function sendFileOf(name, mime) {
    var m = str(mime).toLowerCase(), nm = str(name);
    if (/\.(csv|tsv)$/i.test(nm) || m === 'text/csv' || m === 'text/tab-separated-values') return 'csv';
    if (/\.ics$/i.test(nm) || m === 'text/calendar') return 'ics';
    if (/^audio\//.test(m) || /\.(mp3|wav|m4a|aac)$/i.test(nm)) return 'audio';
    if (/\.(heic|heif|jpe?g|png|gif|webp)$/i.test(nm) && !m) return 'picture';
    if (/\.(mp4|mov|m4v)$/i.test(nm) && !m) return 'video';
    var k = sendKind('https://drive.google.com/x', { mime: m || 'x/x', name: nm });
    if (k === 'drive') return /^text\//.test(m) || /\.(txt|rtf)$/i.test(nm) ? 'doc' : 'file';
    return k === 'doc' && !/google-apps/.test(m) ? 'word' : k;
  }
  /** Where a sent file can go, most likely first (sendChoices' form). */
  function sendFileChoices(kind) {
    return (SEND_UP_ORDER[kind] || ['files']).map(function (id) { var c = SEND_CHOICES[id]; return { id: id, label: c.label, note: c.note, event: !!c.event, ad: !!c.ad, pick: c.pick || '' }; });
  }
  /** R-114 part 2b: what a Library or Training place asks for (pick: 'school' | 'sponsor' | 'session'), in the order the window lists them:
   * schools and sponsors A to Z (active ones; a sponsor that is off isn't offered), this year's training sessions in their plan's order.
   * → [{ key, name, sub }]. A school that has a logo says so (the sent picture replaces it; Undo puts it back). */
  function sendTargets(M, pick, year) {
    if (!M) return [];
    var az = function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.key.localeCompare(b.key); };
    if (pick === 'school') return ((M && M.schools) || []).filter(function (s) { return s && s.key && s.active !== false; }).map(function (s) {
      return { key: s.key, name: str(s.name), sub: schoolLogo(s) ? 'has a logo: this one replaces it' : '' }; }).sort(az);
    if (pick === 'sponsor') return ((M && M.sponsors) || []).filter(function (sp) { return sp && sp.key && sp.active !== false; }).map(function (sp) {
      return { key: sp.key, name: str(sp.name), sub: str(sp.kind || '') }; }).sort(az);
    if (pick === 'session') return trainingPlan(M, year || (M && M.year)).map(function (s) { return { key: s.key, name: str(s.name), sub: 'Session ' + s.n }; });
    return [];
  }
  /** R-114 part 2b: Send a file… on a Still needs item (the run of show's Ask Claude): the place the item asks for ('script' for The script,
   * 'media' for "<file>: no file yet"), or '' when the item isn't a missing file. x = an item of assistNeeds. */
  function sendNeedPlace(x) {
    if (!x || x.done) return '';
    if (x.id === 'script' && x.fix === 'import_media') return 'script';
    if (str(x.id).indexOf('media:') === 0 && x.fix === 'import_media') return 'media';
    return '';
  }
  /** A card sent from Still needs (fix = { ev, where }): its event is that game, and its place is the item's when this kind of file can go
   * there (then it is sure: the app placed it, Claude isn't asked). Otherwise the app's own guess, with the game kept for any place on an
   * event. g = sendGuess's answer; kind = sendFileOf's. → { where, ev, sure, why }. */
  function sendFixGuess(g, kind, fix, M) {
    g = g || {}; var out = { where: str(g.where), ev: '', sure: !!g.sure, why: str(g.why) };
    var e = fix && fix.ev && M && M.eventByKey ? M.eventByKey[str(fix.ev)] : null; if (!e || e.cancelled || g.footage) return out;
    var list = sendFileChoices(kind), want = list.filter(function (c) { return c.id === str(fix.where); })[0];
    if (want) return { where: want.id, ev: e.key, sure: true, why: 'For ' + str(e.name).slice(0, 60) + '’s Still needs' };
    var cur = list.filter(function (c) { return c.id === out.where; })[0];
    if (cur && cur.event && !cur.ad) out.ev = e.key;
    return out;
  }
  /** The mime types a sent picture can be a school's logo in (Add a logo…'s own, LOGO_MIMES): a HEIC photo can't. */
  function sendLogoOk(name, mime) {
    var m = str(mime).toLowerCase();
    if (!m) m = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }[str((/\.([a-z0-9]+)$/i.exec(str(name)) || [])[1]).toLowerCase()] || '';
    return LOGO_MIMES.indexOf(m) >= 0;
  }
  /** A spreadsheet's header row → the import it is for ('events', 'contacts', 'sponsors', 'items') or '' when the columns don't say, or say
   * two things. Each import's own columns (IMPORT_HEADERS, CONTACT_FILE_HEADERS, SPONSOR_FILE_HEADERS, INV_FILE_HEADERS and their other names). */
  function sendHeadKind(head) {
    var h = (head || []).map(function (x) { return norm(x).replace(/[^a-z0-9 #]/g, ' ').replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    var any = function (re) { return h.filter(function (x) { return re.test(x); }).length; };
    var score = {
      events: any(/^(date|game date|event date|when)$|date$/) && any(/opponent|^vs$|versus|^event( name)?$|^game$|^home or away$|^h a$|^(sport|type|event type)$|^(time|start|starts|kick ?off|game time)$|^venue$|^location$/) ? 1 + any(/opponent|^vs$|versus|^home or away$|^h a$|^(kick ?off|game time)$/) : 0,
      contacts: any(/^title$|^event type$|^events$|^check each year$|^role$|^position$/) && any(/^(name|contact|contact name)$|e ?mail|work phone/) ? 1 + any(/^title$|^check each year$|^role$|^position$/) : 0,
      sponsors: any(/sponsor|^organization$|^plays on$|^when it plays$|^plays$|^active$|^kind$/) && any(/^(name|sponsor|sponsor name|organization)$/) ? 1 + any(/sponsor|^plays on$|^when it plays$/) : 0,
      items: any(/serial|^kit$|^tag$|district tag|^make and model$|^make$|^model$|^brand$|^count$|^qty$|^quantity$|^bought$|^cost$|^item( name)?$|^equipment$/) ? 1 + any(/serial|^kit$|district tag|^make and model$|^model$/) : 0
    };
    var best = Object.keys(score).filter(function (k) { return score[k] > 0; }).sort(function (a, b) { return score[b] - score[a]; });
    if (!best.length) return '';
    return best.length > 1 && score[best[0]] === score[best[1]] ? '' : best[0];
  }
  /** The app's own guess for one sent file. f = { name, mime, size }; look = { headKind } from the server (or { head }: a spreadsheet's first row, in the tests).
   * → { it: kind, where: choice id, sure, why, footage }. sure only when one place fits (3238): a spreadsheet whose header names one import,
   * a Slides deck or PowerPoint (a board button). A video over the limit, or named like game footage, is footage (3246). */
  function sendGuess(f, look) {
    f = f || {}; var kind = sendFileOf(f.name, f.mime), choices = sendFileChoices(kind), first = choices[0].id;
    var out = { it: kind, where: first, sure: false, why: '', footage: false };
    if (kind === 'video' && ((+f.size || 0) > SEND_UP_MAX || /\b(footage|game|clip|raw|cam ?\d|camera|vs\.?|highlights?|quarter|q[1-4]|half)\b/i.test(str(f.name).replace(/[_\-.]+/g, ' ')))) {
      out.footage = true; out.why = 'Footage goes in the Drop Off folder'; return out;
    }
    if (kind === 'sheet' || kind === 'excel' || kind === 'csv') {
      var hk = look && look.headKind !== undefined ? str(look.headKind) : sendHeadKind(look && look.head);  // the server sends only the kind it read, never the row
      if (hk) { out.where = hk; out.sure = true; out.why = 'Its columns look like ' + { events: 'a schedule', contacts: 'a contact list', sponsors: 'a sponsor list', items: 'an inventory list' }[hk]; }
      return out;
    }
    if (kind === 'slides' || kind === 'powerpoint') { out.sure = true; out.why = 'A deck goes in an event’s media'; return out; }
    if (kind === 'file' || kind === 'ics') { out.why = 'The app can’t read this kind of file'; return out; }
    return out;
  }
  /** Never sent to Claude (3242): a file whose columns hold a phone, a personal email, a student or employee ID, or whose name reads like
   * a list of people (the 2.79.0 rule, aiSchedRefuse). → the reason, or ''. */
  function sendNeverClaude(name, head) {
    if (aiSchedRefuse(name)) return 'Its name reads like a list of people';
    var bad = (head || []).some(function (x) { var n = norm(x).replace(/[^a-z0-9 #]/g, ' ').replace(/\s+/g, ' ').trim();
      return /phone|cell|mobile|personal e ?mail|student (id|number|#|no)|employee (id|number|#|no)|district (student )?id|^id$|^id #$|^student$|^students$|parent|guardian|date of birth|^dob$|birthday/.test(n); });
    return bad ? 'It has a column of phones, personal emails or IDs' : '';
  }
  /** The places Claude may choose from, by id (sendClaudeOk keeps an answer only when its place fits the file's kind). */
  var SEND_CLAUDE_PLACES = ['events', 'eventsAi', 'contacts', 'sponsors', 'items', 'script', 'media', 'adcopy', 'board', 'receipt', 'gear', 'files', 'logo', 'sponsor', 'training'];  // part 2b: the last three
  /** Claude's answer kept only when it fits (3243): its place is one this kind of file can go, and an event it names is this year's (not
   * cancelled). Anything else → null (the card keeps the app's own choice). a = { where, eventKey, why, sure }. */
  function sendClaudeOk(a, kind, M) {
    if (!a || typeof a !== 'object') return null;
    var where = str(a.where), list = sendFileChoices(kind).map(function (c) { return c.id; });
    if (SEND_CLAUDE_PLACES.indexOf(where) < 0 || list.indexOf(where) < 0) return null;
    var c = SEND_CHOICES[where], ev = str(a.eventKey);
    var e = ev && M && M.eventByKey ? M.eventByKey[ev] : null;
    if (!c.event || !e || e.cancelled) ev = '';
    return { where: where, eventKey: c.event ? ev : '', why: checkinClean(str(a.why)).split(/\s+/).slice(0, 15).join(' '), sure: a.sure === true };
  }
  /** What Claude is told: the rules (cached) and the schema of its one answer. */
  var SEND_CLAUDE_RULES = [
    'You sort ONE file a high-school broadcast teacher dropped into his crew scheduler app. Say what it is and where it goes, choosing only from the places listed.',
    'Places: events = Import events… (a game schedule as a spreadsheet); eventsAi = Import events… read by Claude (a schedule as a PDF or photo); contacts = Import contacts… (a list of coaches or staff);',
    'sponsors = Import sponsors… (a list of sponsors); items = Import items… (an inventory list); script = an event’s Files as its script (a script, packet, timeline or run of show for one game or event);',
    'media = an event’s Files as media (an ad, a hype video, a graphic for one event); adcopy = Ad copy for an event’s ad (a sponsor’s words to be read by the announcer);',
    'board = an event’s media (a slide deck); receipt = Inventory › Add a receipt… (a receipt or invoice); gear = Inventory › Add from photos… (photos of cameras and gear); files = an event’s Files as Other.',
    'logo = a school’s logo or mascot (a team’s emblem, not an ad); sponsor = a sponsor’s logo or ad not yet for one event (a business’s logo or graphic); training = training material for the crew (a handout, lesson, how-to or quiz).',
    'When the file belongs to one event, give that event’s key from THE EVENTS (match the date, the opponent or the event’s name in the file). Give no key when you can’t tell or the place needs none.',
    'why: at most 15 plain words a teacher reads on a card. sure: true only when the file plainly is that. Names of people in the file never go in why.'
  ].join('\n');
  var SEND_CLAUDE_SCHEMA = { type: 'object', additionalProperties: false, required: ['it', 'where', 'eventKey', 'why', 'sure'], properties: {
    it: { type: 'string' }, where: { type: 'string', enum: SEND_CLAUDE_PLACES }, eventKey: { type: 'string' }, why: { type: 'string' }, sure: { type: 'boolean' } } };
  /** This year's events as Claude is given them (key, date, name, opponent; never a crew or a student), the coming ones first, at most 120. */
  function sendClaudeEvents(M, today) {
    return sendEvents(M, today).slice(0, 120).map(function (e) { return { key: e.key, date: e.date, name: str(e.name).slice(0, 80), opponent: str(e.away || e.opponent || '').slice(0, 60) }; });
  }
  /** A sheet's first rows as Claude is given them (3241): the header and at most 10 rows, cells cut to 60 characters, emails, phones and
   * links out (checkinClean); names are the server's aiScrubNames. */
  function sendSheetSlice(grid) {
    return (grid || []).slice(0, 11).map(function (r) { return (r || []).slice(0, 20).map(function (c) { return checkinClean(str(c)).slice(0, 60); }).join(' | '); }).join('\n');
  }

  /* R-114 part 2a (filing in one go; 3247, 3248): files for events go on together, and Needs you lists what waits in PiRaiders Imports. */
  /** The places a card can be added to its event from the window itself (an event's Files as Script, Media or Other). Board buttons and
   * Ad copy… keep their own windows. */
  var SEND_TOGETHER = ['script', 'media', 'files'];
  /** The cards Add n to their events takes: ticked, ready (in PiRaiders Imports), a place in SEND_TOGETHER, and an event picked that is
   * still in the schedule and not cancelled. cards = the window's cards ({ tick, status, where, ev, id }). → their indexes. */
  function sendTogether(cards, M) {
    var out = [];
    (cards || []).forEach(function (c, i) {
      var e = c && c.ev && M && M.eventByKey ? M.eventByKey[str(c.ev)] : null;
      if (c && c.tick && c.status === 'ready' && str(c.id) && SEND_TOGETHER.indexOf(str(c.where)) >= 0 && e && !e.cancelled) out.push(i);
    });
    return out;
  }
  /** The Files kind a card is added as. */
  function sendTogetherKind(where) { return where === 'script' ? 'Script' : where === 'media' ? 'Media' : 'Other'; }
  /** An AV workbook he keeps in PiRaiders Imports (2106): a spreadsheet with AV in its name (2026 Football AV Scripts.xlsx). It is read
   * for its tabs by Import media and scripts…, so it never counts as waiting. */
  function sendAvBook(name, mime) { var k = sendFileOf(name, mime); return (k === 'sheet' || k === 'excel') && /(^|[^A-Za-z])AV([^A-Za-z]|$)/.test(str(name)); }
  /** The files waiting in PiRaiders Imports, newest first: directly in it (never its Done folder: the server lists only the top), not an
   * import's file (a row of the Imports tab names it: imported before R-141 moved files to Done), not an AV workbook. files = [{ id, name,
   * mime, at }]; imports = the Imports tab's rows; taken (optional) = { <Drive ID>: 1 }, files the app took in some other way (graphics). */
  function sendWaiting(files, imports, taken) {
    var done = Object.assign({}, taken); (imports || []).forEach(function (r) { var id = importFileOf(r); if (id) done[id] = 1; });  // bug-check: Contacts, Sponsors, Items… keep a prefixed Source ID (CON-…)
    return (files || []).filter(function (f) { return f && str(f.id) && !done[str(f.id)] && !sendAvBook(f.name, f.mime); })
      .sort(function (a, b) { return str(b.at).localeCompare(str(a.at)) || str(a.name).localeCompare(str(b.name)); });
  }
  /** Needs you's row for them (a check: it shows while files wait and goes when they're used or moved). w = { n, oldest } from the server. */
  function sendWaitCheck(w, today) {
    var n = w ? +w.n || 0 : 0; if (n < 1) return null;
    var due = dayOf(str(w.oldest)); if (!isDate(due) || due > today) due = today;
    return { id: 'send:waiting', ws: 'crew', level: 'warn', title: plural(n, 'new file') + ' in PiRaiders Imports', sub: 'Sent or uploaded, and not used yet.', due: due };
  }
