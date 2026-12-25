/* 2.124.0 (R-126, 2929–2934): Fill blank video lengths from Drive (efReadLengths); Link… takes a video's length from Drive. */
/* 2.109.0 (R-124 part 2, 2683–2691): Where it plays… and Pick its file… (ALIASWIN), from Files and the checks. */
/* 2.81.0: Template wording (1961); Run of show from a sheet… is gone (1971); a deck linked on a button converts itself (2006). */
/* 2.79.0 (R-102, 2042, 2043): Ad copy… › From an email… (Claude takes out the read, word for word) and Make a :15 cut; how long the read runs, timed by the app. */
/* 2.74.0 (R-92 part 2, 1956): Run of show from a sheet… on an event that isn't football (efTimeline, efTimelineGo: the server reads the production timeline, the check screen shows it). */
/* 2.73.0 (R-92, 1952–1954): the run of show strip follows a game's usual run of show (Usual), with Edit rows, Start over from the usual one and Check the script's times; a tick on a usual one makes the game's own copy. */
/**
 * PiRaiders 2.67.0 (R-88): board buttons (Kind Board) stay out of Files (under Board); Attach a button… and Link a button… pass data-kind.
 * PiRaiders 2.69.0 (R-100): the Media checks box checks against the app's own run of show; Check the script and Email <contact> about this game are gone.
 * PiRaiders 2.65.0 (R-87 part 2): the Media checks box on a game's Files (1810); Preview with the usual slots (1808).
 * PiRaiders 2.64.0 (R-87): Import media and scripts… on a crew event's Files; Ad copy… takes its words from a Google Doc or a Word file (1832).
 * PiRaiders 2.46.0 (R-56): a media file's Sponsor is a pick from Setup › Sponsors (New sponsor…), with a link to the sponsor.
 * PiRaiders 2.40.0 (R-52): Ask for the script, when the event has a Files contact and no script.
 * PiRaiders 2.38.0 (R-34, decisions 1069–1081, 1089–1093): files on events. The run of show, the script and other files, on the event (its
 * Files panel), each shift in Schedule, the event pop-up, a paperclip on Events › List and the Grid's Files column. The rows live in the
 * Event Files tab (Core.eventFiles reads them); adding, changing or removing one is an unsaved change like any other edit.
 * Attach… puts a file from this computer in PiRaiders › <school year> › Event files (Api.eventFileSave); Link… keeps a Drive file or
 * Google Doc where it is and only reads its title; any other https link is kept as it is.
 * 2.39.0 (R-35, decisions 1113–1130): Kind Media (Plays as, Length, When, Sponsor, On the TriCaster, Ad copy…), Rundown file… (the file the PiRaiders
 * run of show skill writes) and the Run of show strip (Preview, Print, Make PDF, the checks), Print ad copy (Next game and On the TriCaster: gone in Q-027 part 1a).
 * 2.39.1 bug-check: Add to other events… keeps a Media file's settings; Media and the rundown never go to the crew or on a shift's Open links;
 * an attached media file keeps its own name; a .csv from Excel stays a .csv; Final reopens the checks; Esc closes Preview from inside the page.
 * Your marks: Add to other events… puts the same file on any events (Change on 1074); Crew can see shares it with the crew in one click
 * (Change on 1078); Replace… swaps in a new version on every event it's on (your question on 1079).
 */
const FILES = {
  /** An event's files (Core.eventFiles). */
  list(ev) { return C.eventFiles(App.M, ev); },
  /** 2.95.3 (R-119 #10, 2457): Make PDF, Make PDF (v3) or Make PDF again (C.rosPdfLabel). */
  makeLabel(made, D) { return C.rosPdfLabel(made, D && D.version); },
  /** Open: a real link opens in a new tab (the Drive or Docs app on a phone); a pretend file in the preview says so. */
  open(f, cls, label) {
    const text = label === undefined ? 'Open' : label, title = f.kind + ': ' + f.name;
    if (!f.url || f.demo) return '<button class="' + (cls || 'btn xs') + '" data-act="efOpen" data-key="' + esc(f.key) + '" title="' + esc(title) + '">' + text + '</button>';
    return '<a class="' + (cls || 'btn xs') + '" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer" data-ef-open="' + esc(f.key) + '" title="' + esc(title + ' (opens in a new tab)') + '">' + text + '</a>';
  },
  /** The paperclip with a count (Events › List). '' when the event has none. */
  clip(ev) {
    const n = C.eventFileCount(App.M, ev); if (!n) return '';
    return '<span class="ef-clip" data-ef-clip="' + esc(ev.key) + '" title="' + esc(plural(n, 'file') + ': ' + FILES.list(ev).map(f => f.name).join(', ')) + '">' + icon('clip', 'ico-sm') + n + '</span>';
  },
  /** The Grid's Files cell: the count, which opens the event's Files panel. */
  cell(ev) {
    const n = C.eventFileCount(App.M, ev);
    return '<button class="eg-files' + (n ? ' on' : '') + '" data-act="efShow" data-event="' + esc(ev.key) + '" title="' + esc(n ? plural(n, 'file') + ': ' + FILES.list(ev).map(f => f.name).join(', ') : 'No files: add one on the event’s Files tab') + '" aria-label="' + esc('Files of ' + ev.name) + '">' + (n ? icon('clip', 'ico-sm') + n : '<span class="faint">—</span>') + '</button>';
  },
  /** One line of Open links (a shift in Schedule, the pop-up), big enough to tap on a phone. */
  links(ev, o) {
    o = o || {}; const fs = FILES.list(ev).filter(f => C.crewKindOk(f.kind)); if (!fs.length) return '';  // 2.39.1 bug-check: media and the rundown live in the Files panel, not on every shift
    const kinds = {}; fs.forEach(f => { kinds[f.kind] = (kinds[f.kind] || 0) + 1; });
    return '<div class="ef-links" data-ef-links="' + esc(ev.key) + '">' + fs.map(f => FILES.open(f, 'btn ' + (o.size || 'sm') + ' ef-link' + (kinds[f.kind] > 1 ? ' ef-same' : ''), icon('doc', 'ico-sm') + '<span class="ef-k">' + esc(f.kind === 'Other' ? f.name : f.kind) + '</span>' + (f.kind === 'Other' ? '' : '<span class="ef-n">' + esc(f.name) + '</span>'))).join('') + '</div>';
  },
  /** The Files panel in an event's details. */
  /** R-178 part 1b (3856, 3845, 3848): the event page's Files tab: the Library's table for this one game (Core.eventFilesTable). One row per
   * file in bands by type, in play order; Name, Games, Plays, Length, Sponsor, Crew sees (a tick), Open and …; the
   * cells change in place (CELL); Type chips filter it; ticks → Put on games…; + Add a file ▾ above it. Q-027 part 1a: the TriCaster
   * tick and Not on the TriCaster went with Next game. */
  table(ev, o) {
    o = o || {};
    const ro = App.readOnly(), dis = ro ? ' disabled' : '', type = App.tmp.efType || 'all';
    const D = C.eventFilesTable(App.M, ev, { type }), ticks = App.tmp.efTicks || {};
    const imp = '<button class="btn sm ghost" data-act="mimpOpen" data-event="' + esc(ev.key) + '" data-fid="ef-import" title="Many files at once, onto this and other events: a Drive folder, an import list, or files you pick or drop">Import media and scripts…</button>';
    const add = ro ? '' : '<div class="row ef-add">' + (o.lead ? '<span class="muted ds-2">One file:</span>' : imp + '<span class="muted ds-2">or one file:</span>') +
      '<select class="sel sm" id="efKind" data-change="efKind" data-fid="ef-new-kind" aria-label="Kind of the new file" style="width:auto">' + C.FILE_KINDS.filter(k => k !== 'Rundown' && k !== 'Board' && k !== 'BoxCast picture' && k !== 'Highlights').map(k => opt(k, k, App.tmp.efKind || 'Run of show')).join('') + '</select>' +
      '<button class="btn sm" data-act="efAddMenu" data-event="' + esc(ev.key) + '" data-fid="ef-add" aria-haspopup="menu" title="From this computer, or from Google Drive or a link">' + icon('plus', 'ico-sm') + 'Add a file ▾</button>' +
      (C.lengthWants(App.M, ev.key).length ? '<span class="row ef-lengths" style="gap:8px;align-items:center;flex-basis:100%"><button class="btn sm" data-act="efReadLengths" data-event="' + esc(ev.key) + '" data-fid="ef-read-lengths" title="Google Drive knows how long each video runs. This fills only the blank Length boxes; a length already there stays. Undo takes it back.">' + icon('film', 'ico-sm') + 'Fill blank video lengths from Drive</button><span class="muted ds-2">Only empty Length boxes; a length you typed stays. Undo takes it back.</span></span>' : '') + '</div>';
    const chips = D.counts.all ? '<div class="row ef-chips" style="gap:8px;flex-wrap:wrap;align-items:center" data-ef-chips><div data-ef-types>' +
      UI.rangeSeg('efType', 'efType', type, C.LIB_TYPES.filter(k => k[0] !== 'board' && (k[0] === 'all' || D.counts[k[0]] || k[0] === type)).map(k => [k[0], k[1] + ' ' + (D.counts[k[0]] || 0)]), 'Type') + '</div></div>' : '';
    const tk = D.rows.filter(f => ticks[f.key] && FILES.tickable(f));
    const bar = tk.length ? '<div class="row lib-putbar" data-ef-put role="status"><b>' + esc(plural(tk.length, 'file')) + ' ticked</b><button class="btn sm" data-act="efPutTicked" data-event="' + esc(ev.key) + '" data-fid="ef-put" title="Put the ticked files on other games in one save">Put on games…</button><button class="linkish" data-act="efTickClear" data-fid="ef-put-clear">Clear</button></div>' : '';
    const COLS = '<th><span class="sr">Tick</span></th><th>Name</th><th>Games</th><th>Plays</th><th>Length</th><th>Sponsor</th><th>Crew sees</th><th><span class="sr">Actions</span></th>';
    const body = !D.rows.length ? '<tbody><tr><td colspan="8" class="muted empty" data-ef-empty>' + (ro ? 'No files.' : 'No files yet. Add the run of show or the script, or link a Google Doc.') + '</td></tr></tbody>' :
      !D.shown ? '<tbody><tr><td colspan="8" class="muted empty" data-ef-empty>No files match. <button class="linkish" data-act="efTypeClear" data-fid="ef-type-clear">Show them all</button></td></tr></tbody>' :
      '<tbody>' + D.bands.map(b => '<tr class="lib-band fk-' + esc(b.look) + '" data-ef-band="' + esc(b.look) + '"><td colspan="8"><span class="lib-bandt">' + esc(b.label) + '</span> <span class="lib-bandn">· ' + esc(b.rows.length) + '</span></td></tr>' +
        b.rows.map(f => FILES.trow(ev, f, ro, dis, ticks)).join('')).join('') + '</tbody>';
    const tbl = '<div class="scroll-x"><table class="tbl lib-tbl ef-tbl" data-ef-table="' + esc(ev.key) + '"><thead><tr>' + COLS + '</tr></thead>' + body + '</table></div>';
    return '<section class="panel" data-files="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Files</span><span class="muted" style="font-size:13px">Script, media, the run of show PDF and anything else for this event</span></div>' +
      '<div class="panel-b stack" style="gap:8px">' + add + FILES.mediaChecksBox(ev, C.eventFiles(App.M, ev).filter(f => f.kind !== 'Board' && f.kind !== 'Rundown'), ro) + (ro ? '' : CT.filesAsk(ev, C.eventFiles(App.M, ev).filter(f => f.kind !== 'Board' && f.kind !== 'Rundown'))) +
      chips + bar + (D.rows.length && !ro ? CELL.hint() : '') + tbl + FILES.footage(ev, ro) +
      '<input type="file" hidden data-change="efFile" data-fid="ef-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.csv,image/*,.heic,.heif,.mp4,.mov">' +
      '<input type="file" hidden data-change="efRundownFile" data-fid="ef-rundown-file" accept=".csv,.txt,text/csv,text/plain">' +
      '<div class="note" style="font-size:13px">Files show on this event, each of its shifts in Schedule and the Calendar pop-up. <b>Crew sees</b> puts the link in the crew’s schedule emails and shares a Drive file with them (view only). Remove takes it off this event; the file stays in Drive.</div></div></section>';
  },
  /** A file you can tick for Put on games…: not one the app made, not a file on every game that fits. */
  tickable(f) { return !App.readOnly() && !f.made && !f.rule && f.kind !== 'Rundown' && f.kind !== 'BoxCast picture'; },
  /** One row of the Files tab's table (FILES.table). */
  trow(ev, f, ro, dis, ticks) {
    const r = f.row, k = f.key, media = f.kind === 'Media', LOOK_ICON = { video: 'film', graphic: 'image', audio: 'sound', script: 'doc', ros: 'rows', other: 'clip' };
    const fixed = f.made || f.kind === 'BoxCast picture';
    const kinds = C.FILE_KINDS.filter(x => x !== 'Board' && x !== 'Highlights' && x !== 'Rundown' && (x !== 'BoxCast picture' || f.kind === 'BoxCast picture') && (!f.rule || C.fileRuleOk(Object.assign({}, r, { Kind: x }))));
    const kindBox = '<select class="sel sm ef-kind" data-change="efField" data-key="' + esc(k) + '" data-k="Kind" aria-label="Kind of file">' + kinds.map(x => opt(x, x, f.kind)).join('') + '</select>';
    const nameBox = '<input class="inp sm ef-name" value="' + esc(f.name) + '" data-change="efField" data-key="' + esc(k) + '" data-k="Name" maxlength="120" aria-label="File name">';
    const cell = (box, o) => fixed || ro ? '<span' + (o.bold ? ' class="lib-name"' : '') + (o.fid ? ' data-fid="' + esc(o.fid) + '"' : '') + (o.attr || '') + '>' + esc(o.text) + '</span>' : CELL.html(box, Object.assign({ key: k, table: 'Event Files' }, o));
    const goLib = media && !f.made ? MEDIAGO.attr('key:' + k) : '';  // Q-155: double click the name: its row in Library › Media
    const ver = f.version ? (f.older.length ? '<button class="linkish lib-ver" data-act="libVersions" data-key="' + esc(k) + '" data-event="' + esc(ev.key) + '" data-fid="ef-' + esc(k) + '-ver" aria-haspopup="true">v' + esc(f.version) + ' · ' + esc(f.older.length) + ' older ▾</button>' : 'v' + esc(f.version)) : '';
    const sub = [cell(kindBox, { fid: 'ef-' + k + '-kind', k: 'Kind', text: f.kind, label: 'Kind, ' + f.name, list: true }), f.made ? '<span class="tag outline" title="The app made this from the rundown.">Made by the app</span>' : '', ver,
      f.driveId ? '' : f.url ? '<span class="muted ef-web" title="' + esc(f.url) + '">web link</span>' : media ? '<span class="muted ef-web">read (no file)</span>' : '',
      f.rule ? '<button class="btn xs ghost ef-every-tag" data-ef-every-tag data-act="efEveryChange" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-everytag" title="' + esc(C.fileRuleWords(f.rule)) + '. Press to change which games, or stop it."' + dis + '>' + icon('copy', 'ico-sm') + 'On every game that fits (' + esc(String(C.fileRuleGames(App.M, r).length)) + ') · Change…</button>' : ''].filter(Boolean).join(' ');
    const plays = media ? '<button type="button" class="sel sm ef-when' + (String(r.When || '').trim() ? '' : ' empty') + '" data-act="efWhenPick" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-when" aria-haspopup="menu" aria-label="When it plays: ' + esc(r.When || 'not set') + '" title="When it plays in the night"' + dis + '><span class="ef-when-t">' + esc(r.When || 'when?') + '</span><span class="ef-when-c" aria-hidden="true">▾</span></button>' +
      '<div class="ef-pa">' + cell('<select class="sel sm" data-change="efMedia" data-key="' + esc(k) + '" data-k="Plays As" aria-label="Plays as">' + opt('', 'Plays as…', r['Plays As']) + C.PLAYS_AS.map(v => opt(v, v, r['Plays As'])).join('') + '</select>', { fid: 'ef-' + k + '-plays', k: 'Plays As', text: r['Plays As'] || '', label: 'Plays as, ' + f.name, list: true, need: true }) + '</div>' : '';
    const len = media ? cell('<input class="inp sm ef-len" value="' + esc(r.Length || '') + '" placeholder=":30" data-change="efMedia" data-key="' + esc(k) + '" data-k="Length" maxlength="10" aria-label="Length">', { fid: 'ef-' + k + '-len', k: 'Length', text: r.Length || '', label: 'Length, ' + f.name }) : '';
    const sp = media ? FILES.sponsorCell(f, r, ro, dis) : '';
    const crewOk = !ev.independent && !media && f.kind !== 'BoxCast picture' && !f.rule;
    const crew = crewOk ? '<label class="cbx" title="Puts the link under this shift in each crew member’s schedule email' + (f.driveId ? ', and shares the file with the crew (view only)' : '') + '"><input type="checkbox" data-change="efCrew" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-crew" aria-label="' + esc('Crew sees: ' + f.name) + '"' + (f.crew ? ' checked' : '') + dis + '></label>' : '';
    const open = f.url || f.driveId ? FILES.open(f) : '';
    const more = ro ? '' : '<button class="icon-btn sm" data-act="efRowMore" data-key="' + esc(k) + '" data-event="' + esc(ev.key) + '" data-fid="ef-' + esc(k) + '-mmore" aria-label="More for ' + esc(f.name) + '" aria-haspopup="menu" title="Replace, Add to other events, Ad copy, Remove">…</button>';
    const tick = '<td class="lib-tk">' + (FILES.tickable(f) ? '<label class="cbx"><input type="checkbox" data-change="efTick" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-tick" aria-label="Tick ' + esc(f.name) + ' to put it on other games"' + (ticks[k] ? ' checked' : '') + '></label>' : '') + '</td>';
    return '<tr class="lib-tr lib-in fk-' + esc(f.look) + ' ef-item" data-ef-item="' + esc(k) + '" data-ef="' + esc(k) + '" data-look="' + esc(f.look) + '" data-dbl="efDblRow" data-key="' + esc(k) + '">' + tick +
      '<td class="lib-nm"><div class="row" style="gap:8px;align-items:flex-start"><span class="ef-look fk-' + esc(f.look) + '" role="img" aria-label="' + esc(f.lookLabel) + '" title="' + esc(f.lookLabel) + '">' + icon(LOOK_ICON[f.look] || 'clip', 'ico-sm') + '</span>' +
        '<span style="min-width:0">' + cell(nameBox, { fid: 'ef-' + k + '-name', k: 'Name', text: f.name, label: 'Name', bold: true, attr: goLib }) + '<span class="lib-sub">' + sub + '</span></span></div></td>' +
      '<td class="lib-games">' + (f.games.length > 1 ? LIB.games(f, ev.key) : '<span class="muted">This game only</span>') + '</td><td class="ef-plays">' + plays + '</td><td>' + len + '</td><td class="ef-spc">' + sp + '</td><td class="ef-crewc">' + crew + '</td>' +
      '<td class="lib-act"><span class="row" style="gap:4px;justify-content:flex-end">' + open + more + '</span></td></tr>';
  },
  /** The Sponsor cell: the pick (a cell you change in place), the sponsor's page and Ad copy when it's an ad. */
  sponsorCell(f, r, ro, dis) {
    const M = App.M, cur = String(r['Sponsor Key'] || ''), s = cur && M.sponsorByKey[cur], list = (M.sponsors || []).filter(x => x.active || x.key === cur), typed = !s && String(r.Sponsor || '').trim(), k = f.key;
    const box = '<select class="sel sm ef-spon" data-change="efSponsor" data-key="' + esc(k) + '" aria-label="Sponsor">' + opt('', typed ? 'Sponsor: ' + typed + ' (pick it from the list)' : 'No sponsor', cur) +
      list.map(x => opt(x.key, x.name + (x.kind === 'Organization' ? ' (in district)' : ''), cur)).join('') + opt('__new', 'New sponsor…', '') + '</select>';
    const pick = ro ? '<span>' + esc(s ? s.name : typed || '') + '</span>' : CELL.html(box, { key: k, k: 'Sponsor Key', table: 'Event Files', fid: 'ef-' + k + '-sponsor', text: s ? s.name : typed ? typed + ' (pick it)' : '', label: 'Sponsor, ' + f.name, list: true });
    return '<div class="stack" style="gap:4px">' + pick + (s ? '<span class="row" style="gap:8px;flex-wrap:wrap"><button class="linkish" data-act="spOpen" data-key="' + esc(s.key) + '" title="Its contacts, preferences, other ads and history">' + esc(s.name) + ' ›</button></span>' : '') +
      (!ro && FILES.adCopyInSight(r) ? '<button class="btn xs ghost" data-act="efAdCopy" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-copy" title="The words the PA reads. Prints in Courier New 12 pt, double-spaced.">' + (String(r['Ad Copy'] || '').trim() ? 'Ad copy ✓' : 'Ad copy…') + '</button>' : '') + '</div>';
  },
  panel(ev, o) {  // o.addTop (2.86.0, the event page's Files tab): Attach…, Link… and Import… above the files, so they show without scrolling
    o = o || {};
    if (o.addTop && !ev.independent) return FILES.table(ev, o);  // R-178 part 1b (3856): the event page's Files tab is the Library's table
    const fs = FILES.list(ev).filter(f => f.kind !== 'Board' && !(o.addTop && f.kind === 'Rundown')), ro = App.readOnly(), dis = ro ? ' disabled' : '', what = ev.independent ? 'game' : 'event';  // 2.67.0 (R-88): board buttons are under Board
    // 2.95.3 (R-119 #11, 2458): each row starts with an icon in its kind's colour (and a 3 px stripe): video, graphic, audio, script, run of show
    const lk = f => C.fileLook(f), LOOK_ICON = { video: 'film', graphic: 'image', audio: 'sound', script: 'doc', ros: 'rows', other: 'clip' };
    const row = f => '<div class="ef-item fk-' + lk(f).look + '" data-ef-item="' + esc(f.key) + '"><div class="ef-row" data-ef="' + esc(f.key) + '" data-look="' + lk(f).look + '">' +
      '<span class="ef-look" role="img" aria-label="' + esc(lk(f).label) + '" title="' + esc(lk(f).label) + '">' + icon(LOOK_ICON[lk(f).look], 'ico-sm') + '</span>' +
      '<select class="sel sm ef-kind" data-change="efField" data-key="' + esc(f.key) + '" data-k="Kind" data-fid="ef-' + esc(f.key) + '-kind" aria-label="Kind of file"' + dis + '>' + C.FILE_KINDS.filter(k => k !== 'Board' && k !== 'Highlights' && (k !== 'Rundown' || f.kind === 'Rundown') && (k !== 'BoxCast picture' || f.kind === 'BoxCast picture') && (k !== 'Media' || !ev.independent || f.kind === 'Media') && (!f.every || C.fileRuleOk(Object.assign({}, f.row, { Kind: k })))).map(k => opt(k, k, f.kind)).join('') + '</select>' +  // bug-check: a rundown comes only from Rundown file…
      '<input class="inp sm ef-name" value="' + esc(f.name) + '" data-change="efField" data-key="' + esc(f.key) + '" data-k="Name" data-fid="ef-' + esc(f.key) + '-name" maxlength="120" aria-label="File name"' + dis + '>' +
      (f.same > 1 ? '<span class="tag outline" title="The same file is on ' + plural(f.same - 1, 'other event') + '. Replace… updates all of them.">On ' + plural(f.same, 'event') + '</span>' : '') +
      (f.every ? '<button class="btn xs ghost ef-every-tag" data-ef-every-tag data-act="efEveryChange" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-everytag" title="' + esc(C.fileRuleWords(f.every)) + '. Press to change which games, or stop it."' + (ro ? ' disabled' : '') + '>' + icon('copy', 'ico-sm') + 'On every game that fits (' + esc(String(C.fileRuleGames(App.M, f.row).length)) + ') · Change…</button>' : '') +  // R-125 part 4b (5-second test: the tag says how many and where to change it)
      (f.kind === 'Rundown' ? '<span class="tag outline">v' + esc(String(Number(f.row.Version) || 1)) + '</span>' : '') +
      (f.made ? '<span class="tag outline" title="The app made this from the rundown. Make PDF makes it again.">Made by the app</span>' : '') +
      (f.driveId ? '' : f.url ? '<span class="muted ef-web" title="' + esc(f.url) + '">web link</span>' : f.kind === 'Media' ? '<span class="muted ef-web">read (no file)</span>' : '') +  // 2.46.0: a Read has no file
      (ev.independent || f.kind === 'Media' || f.kind === 'Rundown' || f.kind === 'BoxCast picture' || f.every ? '' : '<label class="check ef-crew" title="Puts the link under this shift in each crew member’s schedule email' + (f.driveId ? ', and shares the file with the crew (view only)' : '') + '"><input type="checkbox" data-change="efCrew" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-crew"' + (f.crew ? ' checked' : '') + dis + '>Crew can see</label>') +  // bug-check: a game has no crew, so nobody to see it
      '<span class="grow"></span>' + (f.url || f.driveId ? FILES.open(f) : '') +
      (ro || f.kind === 'Rundown' || f.made || f.kind === 'Media' || f.kind === 'BoxCast picture' || f.every ? '' : '<button class="btn xs ghost" data-act="efReplace" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-replace" title="A new version from this computer (a Word file from an email, say). It replaces this file on every event it’s on; the old one stays in Drive.">Replace…</button>') +
      (ro || f.kind === 'Rundown' || f.made || f.kind === 'Media' || f.kind === 'BoxCast picture' ? '' : f.every ? '<button class="btn xs ghost" data-act="efEveryChange" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-every" title="' + esc(C.fileRuleWords(f.every)) + '">Change which games…</button>' : '<button class="btn xs ghost" data-act="efMore" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-more" title="Put the same file on other events">Add to other events…</button>') +
      (ro || f.kind === 'Media' ? '' : f.every ? '<button class="linkish" data-act="efEveryStop" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-stop" title="Takes it off every game it fits. The file stays in Google Drive.">Stop on every game</button>' : '<button class="linkish" data-act="efRemove" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-remove" title="Takes it off this ' + what + '. The file stays in Google Drive.">Remove</button>') + '</div>' +
      (f.kind === 'Media' ? FILES.mediaLine(f, ro) : '') + '</div>';  // 2.95.3: .ef-item holds the row and its media line, so the stripe spans both
    // 2.86.0 (5-second test): on the event page, Import media and scripts… (the tab's blue button) comes first, then one file at a time.
    const imp = ev.independent ? '' : '<button class="btn sm ghost" data-act="mimpOpen" data-event="' + esc(ev.key) + '" data-fid="ef-import" title="Many files at once, onto this and other events: a Drive folder, an import list, or files you pick or drop">Import media and scripts…</button>';
    // o.lead: the event page draws Import… in its own lead line above the panel (5-second test, round 3), so the row has only one file at a time.
    const add = ro ? '' : '<div class="row ef-add">' + (o.addTop && !o.lead ? imp + '<span class="muted ds-2">or one file:</span>' : o.addTop && imp ? '<span class="muted ds-2">One file:</span>' : '') +
      '<select class="sel sm" id="efKind" data-change="efKind" data-fid="ef-new-kind" aria-label="Kind of the new file" style="width:auto">' + C.FILE_KINDS.filter(k => k !== 'Rundown' && k !== 'Board' && k !== 'BoxCast picture' && k !== 'Highlights' && (k !== 'Media' || !ev.independent)).map(k => opt(k, k, App.tmp.efKind || 'Run of show')).join('') + '</select>' +
      '<button class="btn sm" data-act="efAttach" data-event="' + esc(ev.key) + '" data-fid="ef-attach" title="A PDF, Word, Excel, PowerPoint, text or CSV file, a photo, or a video (MP4 or MOV), up to 10 MB">' + icon('plus', 'ico-sm') + 'Attach…</button>' +
      '<button class="btn sm" data-act="efLink" data-event="' + esc(ev.key) + '" data-fid="ef-link" title="A Google Doc or Drive file (it stays where it is; a Media file moves into the app’s folders), or any web page">' + icon('drive', 'ico-sm') + 'Link…</button>' +
      (ev.independent || o.addTop ? '' : '<button class="btn sm ghost" data-act="efRundown" data-event="' + esc(ev.key) + '" data-fid="ef-rundown" title="The file the PiRaiders run of show skill writes from the event’s script. The app draws the run of show from it.">' + icon('doc', 'ico-sm') + 'Rundown file…</button>' + FILES.aiButton(ev) + (o.addTop ? '' : imp)) +
      (C.lengthWants(App.M, ev.key).length ? '<span class="row ef-lengths" style="gap:8px;align-items:center;flex-basis:100%"><button class="btn sm" data-act="efReadLengths" data-event="' + esc(ev.key) + '" data-fid="ef-read-lengths" title="Google Drive knows how long each video runs. This fills only the blank Length boxes; a length already there stays. Undo takes it back.">' + icon('film', 'ico-sm') + 'Fill blank video lengths from Drive</button><span class="muted ds-2">Only empty Length boxes; a length you typed stays. Undo takes it back.</span></span>' : '') + '</div>';  // 2.60.0 (R-55). 2.64.0 (R-87). R-126
    return '<section class="panel" data-files="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Files</span><span class="muted" style="font-size:13px">' + (o.addTop && !ev.independent ? 'Script, media, the run of show PDF and anything else' : 'Run of show, script and anything else') + ' for this ' + what + '</span></div>' +
      '<div class="panel-b stack" style="gap:8px">' + (o.addTop ? add : '') + (ev.independent ? '' : (o.addTop ? '' : FILES.rosStrip(ev, ro, false)) + FILES.mediaChecksBox(ev, fs, ro)) + (ro ? '' : CT.filesAsk(ev, fs)) + (fs.length ? fs.map(row).join('') : '<div class="muted">' + (ro ? 'No files.' : 'No files yet. Attach the run of show or the script, or link a Google Doc.') + '</div>') + FILES.footage(ev, ro) + (o.addTop ? '' : add) +
      '<input type="file" hidden data-change="efFile" data-fid="ef-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.csv,image/*,.heic,.heif,.mp4,.mov">' +
      '<input type="file" hidden data-change="efRundownFile" data-fid="ef-rundown-file" accept=".csv,.txt,text/csv,text/plain">' +
      (fs.length || !ro ? '<div class="note" style="font-size:13px">Files show on this ' + what + (ev.independent ? '' : ', each of its shifts in Schedule') + ' and the Calendar pop-up.' + (ev.independent ? '' : ' <b>Crew can see</b> puts the link in the crew’s schedule emails and shares a Drive file with them (view only).') + ' Remove takes it off this ' + what + '; the file stays in Drive.</div>' : '') + '</div></section>';
  },
  /** R-161 part 1a (3190, 3766): the game's Footage: its highlight clips (or folders) from PiRaiders › <year> › Highlights, linked by their
   * names every hour. Open in Drive, and Remove from this game (one save, Undo; the clip stays in Drive and isn't linked again). */
  footage(ev, ro) {
    const L = C.highlightLinks(App.M, ev); if (!L.length) return '';
    const open = h => h.demo ? '<button class="btn xs ghost" data-act="hlOpen" data-fid="hl-' + esc(h.key) + '-open">Open in Drive</button>'
      : h.url ? '<a class="btn xs ghost" href="' + esc(h.url) + '" target="_blank" rel="noopener" data-fid="hl-' + esc(h.key) + '-open">Open in Drive</a>' : '';
    return '<div class="stack ef-foot" style="gap:4px" data-footage="' + esc(ev.key) + '"><div><b>Footage</b> <span class="muted">highlight clips found by their names in PiRaiders › Highlights. Remove takes one off this game; the clip stays in Drive.</span></div>' +
      L.map(h => '<div class="drop-line ds-2" data-hl="' + esc(h.key) + '"><span class="tag outline">Highlights</span><span class="grow">' + esc([h.name, h.note, h.at ? 'linked ' + C.fmtDate(h.at) : ''].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="row" style="gap:8px">' + open(h) + (ro ? '' : '<button class="linkish" data-act="hlRemove" data-key="' + esc(h.key) + '" data-fid="hl-' + esc(h.key) + '-remove" title="Takes it off this game. The clip stays in Google Drive and the app won’t link it again by itself.">Remove from this game</button>') + '</span></div>').join('') + '</div>';
  },
  /** R-125 part 4a (2712): Ad copy stays in sight on an ad (a sponsor, or words already there); on other media it is in More…. */
  adCopyInSight(r) { return !!(String(r['Ad Copy'] || '').trim() || String(r['Sponsor Key'] || r.Sponsor || '').trim()); },
  /** R-125 part 4a (2712): a media file's rare controls, behind one More… on its media line. */
  mediaMoreBtn(f) { return '<button class="btn xs ghost" data-act="efMediaMore" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-mmore" aria-haspopup="true" title="Replace, Add to other events, Ad copy, Remove">More…</button>'; },
  /** 2.39.0 (decision 1114): a media file's settings, under its row. */
  mediaLine(f, ro) {
    const dis = ro ? ' disabled' : '', r = f.row;
    return '<div class="ef-media row" data-ef-media="' + esc(f.key) + '">' +
      '<select class="sel sm" data-change="efMedia" data-key="' + esc(f.key) + '" data-k="Plays As" data-fid="ef-' + esc(f.key) + '-plays" aria-label="Plays as"' + dis + '>' + opt('', 'Plays as…', r['Plays As']) + C.PLAYS_AS.map(v => opt(v, v, r['Plays As'])).join('') + '</select>' +
      '<input class="inp sm ef-len" value="' + esc(r.Length || '') + '" placeholder=":30" data-change="efMedia" data-key="' + esc(f.key) + '" data-k="Length" data-fid="ef-' + esc(f.key) + '-len" maxlength="10" aria-label="Length"' + dis + '>' +
      // 2.106.0 (R-123 part 2, 2622): When is a pick from the game's own rows and the quarter ends; Another time… still types it.
      '<button type="button" class="sel sm ef-when' + (String(r.When || '').trim() ? '' : ' empty') + '" data-act="efWhenPick" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-when" aria-haspopup="menu" aria-label="When it plays: ' + esc(r.When || 'not set') + '" title="When it plays in the night"' + dis + '>' + '<span class="ef-when-l">Plays</span><span class="ef-when-t">' + esc(r.When || 'when?') + '</span><span class="ef-when-c" aria-hidden="true">▾</span></button>' +
      FILES.sponsorPick(f, r, dis) +
      (!FILES.adCopyInSight(r) ? '' : '<button class="btn xs ghost" data-act="efAdCopy" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-copy" title="The words the PA reads. Prints in Courier New 12 pt, double-spaced.">' + (String(r['Ad Copy'] || '').trim() ? 'Ad copy ✓' : 'Ad copy…') + '</button>') +
      FILES.aliasBtn(f, r, ro) + (ro ? '' : FILES.mediaMoreBtn(f)) + '</div>';  // R-125 part 4a: More… last
  },
  /** 2.109.0 (R-124 part 2, 2671): This file is… on a video or graphic (or a file with no Plays as yet) of a game: which run of show row it is. */
  aliasBtn(f, r, ro) {
    const ev = App.M.eventByKey[r['Event Key']], pa = String(r['Plays As'] || '');
    if (ro || !ev || ev.independent || (pa && pa !== 'Video' && pa !== 'Graphic')) return '';
    return '<button class="btn xs ghost" data-act="aliasFile" data-event="' + esc(ev.key) + '" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-alias" title="Which row of the run of show it plays on, remembered for every game (Video aliases)">' + icon('rows', 'ico-sm') + 'Where it plays…</button>';
  },
  /** 2.106.0 (R-123 part 2, 2622, 2623): the When pick. Each choice saves the words you'd type (Pregame 50:00, End of 2nd Q); add: true adds a
   * second time to the one there ("End of 2nd Q; End of 4th Q"). ↑ ↓ move, Enter picks, Esc closes. */
  whenPop(anchor, key, add) {
    const row = Store.get('Event Files', key); if (!row) return;
    const ev = App.M.eventByKey[row['Event Key']], cur = String(row.When || '').trim(), parts = cur.split(/\s*;\s*/).map(s => s.trim().toLowerCase());
    const list = ev ? C.whenChoices(App.M, ev) : [];
    const btn = (w, label, sub, extra) => '<button class="opt" role="menuitem" data-act="' + (extra || 'efWhenSet') + '" data-key="' + esc(key) + '" data-when="' + esc(w) + '"' + (add ? ' data-add="1"' : '') + (!add && w && parts.indexOf(w.toLowerCase()) >= 0 ? ' aria-current="true"' : '') + '><span class="opt-t">' + (!add && w && parts.indexOf(w.toLowerCase()) >= 0 ? '✓ ' : '') + esc(label) + '</span>' + (sub ? '<span class="opt-d">' + esc(sub) + '</span>' : '') + '</button>';
    let html = '', g = '';
    list.forEach(x => {
      if (add && parts.indexOf(x.when.toLowerCase()) >= 0) return;
      if (add && x.group === 'Other') return;  // If time allows stands alone
      if (x.group !== g) { g = x.group; html += '<div class="pop-g">' + esc(g === 'Pregame' ? 'Before the game, right after' : g) + '</div>'; }
      html += btn(x.when, x.label, x.sub);
    });
    html += '<div class="pop-g">' + (list.some(x => x.group !== 'Other') ? 'Or' : 'No rundown rows to pick from yet') + '</div>' + btn('', 'Another time…', 'Type it, as the AV sheet says it', 'efWhenType');
    if (!add && cur && !C.whenVague(cur)) html += btn('', 'Add another time…', 'It plays twice: ' + cur + ' and one more', 'efWhenMore');
    if (!add && cur) html += btn('', 'No time', 'Clears the When', 'efWhenSet');
    UI.pop(anchor, '<div class="when-pop" data-pop-arrows role="menu" aria-label="When it plays"><div class="pop-h"><b>' + esc(add ? 'Add a time to ' + cur : 'When it plays') + '</b></div><div class="when-list">' + html + '</div></div>');
    const on = $('#pop .opt[aria-current]'); if (on) { on.focus(); on.scrollIntoView({ block: 'nearest' }); }  // the cursor starts on the time it has
  },
  /** One media file's When, saved on every copy of the file (as efMedia does). */
  saveWhen(key, v) {
    const row = Store.get('Event Files', key); if (!row) return;
    v = C.fileText(v).slice(0, 80);
    if (String(row.When || '') === v) return;
    const copies = C.fileCopies({ 'Event Files': Store.rows('Event Files') }, row);
    Store.commit('When: ' + (row.Name || 'media') + (v ? ' = ' + v : ' cleared'), tx => copies.forEach(c => tx.patch('Event Files', c['File Key'], { When: v })));
  },
  /** 2.46.0 (R-56, 1332): the Sponsor box is a pick from Setup › Sponsors (New sponsor… at the bottom); a sponsored file shows
   * a link to its sponsor. A name typed before 2.46.0 that isn't on the list yet shows as it was. */
  sponsorPick(f, r, dis) {
    const M = App.M, cur = String(r['Sponsor Key'] || ''), sp = cur && M.sponsorByKey[cur];
    const list = (M.sponsors || []).filter(s => s.active || s.key === cur);
    const typed = !sp && String(r.Sponsor || '').trim();
    return '<select class="sel sm ef-spon" data-change="efSponsor" data-key="' + esc(f.key) + '" data-fid="ef-' + esc(f.key) + '-sponsor" aria-label="Sponsor"' + dis + '>' + opt('', typed ? 'Sponsor: ' + typed + ' (pick it from the list)' : 'No sponsor', cur) +
      list.map(s => opt(s.key, s.name + (s.kind === 'Organization' ? ' (in district)' : ''), cur)).join('') + opt('__new', 'New sponsor…', '') + '</select>' +
      (sp ? '<button class="linkish" data-act="spOpen" data-key="' + esc(sp.key) + '" title="Its contacts, preferences, other ads and history">' + esc(sp.name) + ' ›</button>' : '');
  },
  /** 2.39.0 (decision 1122): the run of show for this event: from its rundown, with Preview, Print and Make PDF, its checks, and Next game. */
  rosStrip(ev, ro, page) {  // page: the event page's Files tab (R-147 part 2: Ask Claude opens beside it)
    const M = App.M, R = C.gameRundown(M, ev), next = C.nextGameEvent(M, App.M.now), isNext = next && next.key === ev.key, ads = C.adCopyItems(M, ev);  // 2.73.0 (1952): its own, or its school's usual one
    const media = C.mediaFiles(M, ev).length;
    if (!R && !media && !isNext && !C.usualRosSchool(M, ev)) return '';  // 2.39.1: any crew event with a rundown or media, streamed or not (2.73.0: and a home football game)
    const D = R || media ? C.runOfShow(M, ev, { now: App.now() }) : null, open = R ? D.checks.length : 0, slots = !R && D && D.sections.some(s => s.rows.length);  // 2.65.0 (1808): the usual slots make a run of show to preview
    const made = FILES.list(ev).filter(f => f.made && f.kind === 'Run of show');
    // 2.73.0 (R-92, 1952–1954): a home football game with no usual one yet says where to make it; Edit rows, Start over, Check the script's times.
    const school = C.usualRosSchool(M, ev), own = R && !R.usual ? R : null, scripts = C.rosScriptTimes(M, ev);
    const noneTxt = FILES.rosNone(ev, R, school, ro);
    const tools = ro ? '' : (R || school ? '<button class="btn xs ghost" data-act="rosEdit" data-event="' + esc(ev.key) + '" data-fid="ros-edit" title="' + (R && R.usual ? 'Change a row for this game only: it gets its own copy and stops following ' + esc(R.school) + '’s run of show template' : 'Change, add, move or remove rows') + '">Edit rows</button>' : '') +
      (own && C.rundownFromUsual(own) && C.usualRundown(M, ev) && (M.db['Event Files'] || []).every(r => String(r['Event Key']) !== ev.key || C.fileKind(r.Kind) !== 'Rundown' || String(r.Notes || '').indexOf(C.USUAL_COPY_NOTE) === 0) ? '<button class="btn xs ghost" data-act="rosStartOver" data-event="' + esc(ev.key) + '" data-fid="ros-start-over" title="Take this game’s own copy off: it follows ' + esc(school) + '’s run of show template again">Start over from the template</button>' : '') +
      (R && scripts.scripts ? '<button class="btn xs ghost" data-act="rosScriptTimes" data-event="' + esc(ev.key) + '" data-fid="ros-script-times" title="The app reads the script (no AI) and checks each time it gives against the run of show' + (scripts.checked ? '. Last read ' + esc(C.fmtDate(scripts.checked.slice(0, 10)) + ' ' + C.fmtTime(scripts.checked.slice(11, 16))) : '') + '">Check the script’s times</button>' : '');
    return FILES.rosStripHtml(ev, ro, page, R, D, open, ads, made, media, isNext, school, noneTxt, tools, slots);
  },
  /** What the run of show says before there is one (the strip, and the event page's Run of show tab): where to make it. */
  rosNone(ev, R, school, ro) {
    const M = App.M, kind = C.rosAiKind(ev), other = !school && !R && kind !== 'football';  // 2.74.0 (R-92 part 2): an event that isn't football
    return other ?'No run of show yet: ' + (kind === 'contest' ? 'attach the packet, then Make rundown with AI…' : kind === 'timeline' ? 'attach or link the production timeline (a sheet, Doc or PDF), then Make rundown with AI…' : 'attach the script, then Make rundown with AI…') + (C.aiOptions(M.settings).on || ro ? '' : ' (turn on Claude in Settings › General › AI (Claude))') :
      school && !R ? 'No run of show yet: set up ' + school + '’s run of show template in Settings › Crews › Run of show' + (!ro && C.aiOptions(M.settings).on ? ', or attach the script and press ' + (FILES.aiAdjust(ev) ? 'Adjust with Claude…' : 'Make rundown with AI…') : '') :  // 2.83.1 (Fix now #6, GD-5): the button that is there
      (!ro && C.aiOptions(M.settings).on ? 'No rundown yet: attach the event’s script, then Make rundown with AI… (or drop the run of show skill’s file here with Rundown file…)' : 'No rundown yet: hand the event’s script to Claude (“PiRaiders run of show”) and drop its file here with Rundown file…');
  },
  /** The strip itself (an event's Files panel outside the event page, where the run of show has no tab of its own). */
  rosStripHtml(ev, ro, page, R, D, open, ads, made, media, isNext, school, noneTxt, tools, slots) {
    const M = App.M;
    return '<div class="ros-strip" data-ros="' + esc(ev.key) + '">' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' +
      '<b>Run of show</b>' + (R ? '<span class="tag outline"' + (R.usual ? ' title="' + esc(R.school + '’s run of show template, with this game’s kickoff times, files and crew. Edit rows gives the game its own copy.') + '"' : '') + '>' + esc(D.version) + '</span>' + (open ? '<button class="tag warn" data-act="rosChecks" data-event="' + esc(ev.key) + '" data-fid="ros-checks" title="Places where the school’s sheet and script disagree, or a file is missing. The run of show says DRAFT until you clear them.">Draft · ' + plural(open, 'check') + '</button>' : (D.allChecks.length ? '<button class="tag ok" data-act="rosChecks" data-event="' + esc(ev.key) + '" data-fid="ros-checks" title="Every check is cleared. Click to see them again or untick one.">Final</button>' : '<span class="tag ok">Final</span>')) :
        '<span class="muted">' + esc(noneTxt) + '</span>') +
      '<span class="grow"></span>' +
      (R || slots ? '<button class="btn xs" data-act="rosPreview" data-event="' + esc(ev.key) + '" data-fid="ros-preview"' + (R ? '' : ' title="No rundown yet: it shows the media in their template slots (Settings › Crews › Events › Run of show › Ad slot template)"') + '>Preview</button><button class="btn xs" data-act="rosPrint" data-event="' + esc(ev.key) + '" data-fid="ros-print">Print</button>' : '') +
      (ads.length ? '<button class="btn xs" data-act="adPrintAll" data-event="' + esc(ev.key) + '" data-fid="ros-adcopy" title="Every ad read for this game, one per page, in play order">Print ad copy</button>' : '') +
      tools + (R && !ro ? '<button class="btn xs primary" data-act="rosMake" data-event="' + esc(ev.key) + '" data-fid="ros-make" title="Saves the run of show' + (ads.length ? ' and the ad copy' : '') + ' as a PDF in ' + (C.mediaHomeOn(M.settings, App.viewYear) ? 'Scripts and Docs › this game in your media folder' : 'this game’s folder in Drive') + '. The app also makes it each morning for the next game.">' + FILES.makeLabel(made, D) + '</button>' : '') +
      ((R || school || (page && media)) && !ro && C.aiOptions(M.settings).on ? (page ? '<button class="btn xs" data-act="' + (ASSISTF.on(ev.key) ? 'assistFClose' : 'assistFOpen') + '" data-event="' + esc(ev.key) + '" data-fid="ros-ask" aria-expanded="' + ASSISTF.on(ev.key) + '" title="Claude beside this tab: ask what the game still needs, or what to change; each change is a card you press">Ask Claude</button>' :  // R-147 part 2 (2892): beside the tab itself
        '<button class="btn xs" data-act="rosEdit" data-assist="1" data-event="' + esc(ev.key) + '" data-fid="ros-ask" title="Edit rows with Claude beside it: tell it in plain words what to change; each change is a card you Apply or Skip">Ask Claude</button>') : '') + '</div>' +  // R-147 part 1 (2905): after Make PDF
      '</div>';  // Q-027 part 1a: the Next game note and Update Next game now are gone
  },
  /** 2.65.0 (R-87 part 2, 1810): the game's media checks. 2.69.0 (R-100, your Change on 1842 and Skip on 1847): checked against the app's own run of
   * show; Check the script and the email to the script contact are gone. */
  mediaChecksBox(ev, fs, ro) {
    const all = C.mediaChecks(App.M, ev, { now: App.now() });
    if (!all.length) return '';
    const shown = all.filter(c => ev.hidden.indexOf('media:' + c.id) < 0), hid = all.length - shown.length, warn = shown.filter(c => c.level === 'warn').length;
    const item = c => '<li class="mc-item mc-' + esc(c.level) + '" data-mc="' + esc(c.id) + '"><span class="tag ' + (c.level === 'warn' ? 'warn' : 'outline') + '">' + (c.level === 'warn' ? 'Warn' : 'Info') + '</span> ' + esc(c.text) +
      (ro ? '' : FILES.aliasCheckBtn(ev, c) + ' <button class="linkish" data-act="chkHide" data-event="' + esc(ev.key) + '" data-check="' + esc('media:' + c.id) + '" title="Hides this check on this game (it comes back if the words change)">It’s fine</button>') + '</li>';
    return '<div class="mc-box" data-mc-box="' + esc(ev.key) + '"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>Media checks</b>' +
      (shown.length ? (warn ? '<span class="tag warn">' + plural(warn, 'warning') + '</span>' : '') + (shown.length - warn ? '<span class="tag outline">' + plural(shown.length - warn, 'note') + '</span>' : '') : '<span class="tag ok">All clear</span>') + '</div>' +
      (shown.length ? '<ul class="mc-list">' + shown.map(item).join('') + '</ul>' : '') +
      (hid ? '<div class="muted" style="font-size:13px">' + esc(plural(hid, 'check') + ' marked It’s fine (Settings › Crews › Data check lists them).') + '</div>' : '') + '</div>';
  },
  /** 2.109.0 (R-124 part 2, 2672, 2673): a check's fix where you see it: Plays this file… on "no file" (check 1), This file is… on "no row plays it" (check 3). */
  aliasCheckBtn(ev, c, back) {
    // R-108 part 1 (3019): "Likely: …" and a one-click Yes beside the window's button (remembered for every game, like the window with the tick on)
    const L = c.likely, lw = L && (L.pick.indexOf('file:') === 0 ? 'Likely file' : L.pick.indexOf('row:') === 0 ? 'Likely row' : 'Likely');
    const yes = L && C.aliasYesEntry(App.M, ev, c) ? '<div class="mc-likely row" style="gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0"><span class="tag outline">' + esc(lw) + '</span><b>' + esc(L.label) + '</b><span class="hint">(' + esc(L.why) + ')</span><button class="btn xs" data-act="aliasYes" data-event="' + esc(ev.key) + '" data-check="' + esc(c.id) + '"' + (back ? ' data-back="' + esc(back) + '"' : '') + ' data-fid="alias-yes-' + esc(c.id) + '" title="Remembered for every game in Video aliases">' + (L.pick.indexOf('row:') === 0 ? 'Yes, it plays there' : 'Yes, that’s it') + '</button></div>' : '';
    return yes + FILES.aliasWinBtn(ev, c, back);
  },
  aliasWinBtn(ev, c, back) {
    if (c.n === 1 && c.seg || c.nofile && c.seg) return ' <button class="btn xs" data-act="aliasRow" data-event="' + esc(ev.key) + '" data-row="' + esc(c.seg) + '"' + (back ? ' data-back="' + esc(back) + '"' : '') + ' data-fid="alias-row-' + esc(c.id) + '">Pick its file…</button>';
    if (c.n === 3 && c.fileKey) return ' <button class="btn xs" data-act="aliasFile" data-event="' + esc(ev.key) + '" data-key="' + esc(c.fileKey) + '" data-fid="alias-file-' + esc(c.id) + '">Where it plays…</button>';
    return '';
  },
  /** A page printed from a hidden frame (the run of show, the ad copy), so it prints exactly as drawn. */
  printHtml(html) {
    let fr = $('#printFrame'); if (fr) fr.remove();
    fr = document.createElement('iframe'); fr.id = 'printFrame'; fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    document.body.appendChild(fr);
    fr.onload = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { UI.toast('Printing isn’t allowed here. Use Preview, then your browser’s Print.', 'err'); } };
    fr.srcdoc = html;
  },
  /** Where an event's Files panel is: Events › List (Independent › Games › List for a game). */
  show(evKey) {
    const ev = App.M.eventByKey[evKey]; if (!ev) return false;
    return UI.goTo({ tab: ev.independent ? 'i-games' : 'events', ui: { evView: 'list', eventKey: ev.key, eventScope: 'season' }, to: '[data-files="' + cssv(ev.key) + '"]', focus: false });
  },
  /** A file from this computer, as { mime, data } (base64), or null after saying why. */
  async read(f) {
    if (f.size > C.EVENT_FILE_MAX) { UI.toast('That file is over 10 MB. Put it in Google Drive and use Link… instead.', 'err'); return null; }
    const ext = String((/\.([a-z0-9]+)$/i.exec(f.name || '') || [])[1] || '').toLowerCase();
    const byExt = { jpeg: 'image/jpeg' }; Object.keys(C.EVENT_FILE_MIMES).forEach(m => { if (!byExt[C.EVENT_FILE_MIMES[m]]) byExt[C.EVENT_FILE_MIMES[m]] = m; });
    const known = Object.prototype.hasOwnProperty.call(byExt, ext) ? byExt[ext] : '';
    const mime = ext === 'csv' && known ? known : C.fileExtFor(f.type) ? f.type : known;  // Windows often gives a HEIC photo or a Word file no type; Excel calls a .csv a spreadsheet (2.39.1 bug-check)
    if (!C.fileExtFor(mime)) { UI.toast('Attach a PDF, Word, Excel, PowerPoint, text or CSV file, a photo, or an MP4 or MOV video.', 'err'); return null; }
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return { mime, data: btoa(bin) };
  },
  async save(p, busy) {
    const wait = UI.toast(busy || (p.data ? 'Saving the file in Google Drive…' : 'Reading the file’s name…'), '', 20000);
    let r; try { r = await Api.eventFileSave(p); } catch (e) { r = { message: String(e.message || e) }; } finally { if (wait) wait.remove(); }
    if (!r || !r.id) { UI.toast((r && r.message) || 'The file wasn’t added.', 'err', 9000); return null; }
    return r;
  },
  /** Crew can see on a Drive file: one question, then shared view-only with the crew's school emails (your Change on 1078). */
  async share(row, evKey) {
    const ev = App.M.eventByKey[evKey], id = row && row['Drive ID']; if (!ev || !id) return;
    const crew = {}; ev.shifts.forEach(s => C.crewOf(App.M, s).forEach(a => { crew[a.student] = 1; }));
    const n = Object.keys(crew).filter(k => { const st = App.M.studentByKey[k]; return st && st.active && st.email; }).length;
    const ok = await UI.confirm('Share with the crew?', '“' + (row.Name || 'This file') + '” gets view access for ' + (n ? plural(n, 'student') + ' on this ' + (ev.independent ? 'game' : 'event') + '’s crew' : 'the crew (nobody is on it yet)') +
      ', with their school email. Google emails each of them a share notice. From now on, sending Student schedules also shares it with whoever’s on the crew then.', n ? 'Share' : 'OK');
    if (!ok || !n) return;
    const wait = UI.toast('Sharing…', '', 20000);
    let r; try { r = await Api.eventFileShare({ id, event: ev.key }); } catch (e) { r = { message: String(e.message || e) }; } finally { if (wait) wait.remove(); }
    if (!r) return;
    if (r.message && !r.added) { UI.toast(r.message, r.crew === 0 ? '' : 'err', 9000); return; }
    UI.toast(r.added ? 'Shared with ' + plural(r.added, 'student') + (r.already ? ' (' + r.already + ' could open it already)' : '') + '.' : 'Everyone on the crew can open it already.', '', 8000);
  }
};

Object.assign(Act, {
  efOpen(el) {
    const row = Store.get('Event Files', el.dataset.key) || {}, url = C.fileLink(row);
    if (Api.demo || /^demo-/.test(String(row['Drive ID'] || '')) || !url) { UI.toast(Api.demo ? 'Preview: a pretend file, so there’s nothing to open. In the app, Open shows it in Google Drive.' : 'This file has no link to open.'); return; }
    window.open(url, '_blank', 'noopener');
  },
  efShow(el) { FILES.show(el.dataset.event); },
  /** R-126: Read lengths: Drive's length for each video here with a blank Length (and the same file on other games); a length already there stays. */
  async efReadLengths(el) {
    const evKey = el.dataset.event, ids = C.lengthWants(App.M, evKey); if (!ids.length) return;
    const wait = UI.toast('Reading the videos’ lengths from Google Drive…', '', 20000);
    let r; try { r = await Api.readLengths({ ids }); } catch (e) { r = { message: String(e.message || e) }; } finally { if (wait) wait.remove(); }
    if (!r || r.message) { UI.toast((r && r.message) || 'The lengths weren’t read.', 'err', 9000); return; }
    const fills = C.lengthFills({ 'Event Files': Store.rows('Event Files') }, r.lengths || {});
    const got = Object.keys(r.lengths || {}), ev = App.M.eventByKey[evKey];
    const long = got.filter(id => !C.lengthFromMs(r.lengths[id]) && Number(r.lengths[id]) > 60000).length;  // verification: a clip under a second isn't "over 99:59"  // bug-check: Drive gave one the box can't hold (over 99:59)
    const read = ids.filter(id => C.lengthFromMs((r.lengths || {})[id])).length;  // bug-check: count what was filled, not what Drive answered
    if (fills.length) Store.commit('Fill video lengths from Drive' + (ev ? ': ' + ev.name : ''), tx => fills.forEach(f => tx.patch('Event Files', f.key, { Length: f.Length })));
    const why = [];
    if (long) why.push(plural(long, 'video') + (long === 1 ? ' is' : ' are') + ' over 99:59 (a full game?), so ' + (long === 1 ? 'it gets' : 'they get') + ' no length.');
    if (r.notReady) why.push(plural(r.notReady, 'video') + (r.notReady === 1 ? ' isn’t' : ' aren’t') + ' ready in Drive yet: try again later.');
    if (r.off || (!read && r.failed)) why.push('Drive didn’t give lengths for your account: type them as before.');
    else if (r.failed) why.push(plural(r.failed, 'file') + ' couldn’t be read.');
    if (r.notVideo) why.push(plural(r.notVideo, 'file') + (r.notVideo === 1 ? ' isn’t a video' : ' aren’t videos') + ' (type ' + (r.notVideo === 1 ? 'its' : 'their') + ' length).');
    UI.toast((read ? 'Read ' + plural(read, 'length') + ' from Drive.' : 'No lengths read.') + (why.length ? ' ' + why.join(' ') : ''), read ? '' : 'err', 9000);
  },
  efKind(el) { App.tmp.efKind = C.fileKind(el.value); },  // bug-check: kept when the page redraws
  /** Attach… and Replace… share one file box: App.tmp.ef says what it's for. */
  efAttach(el) { if (!el.dataset.kind) App.tmp.efKind = ($('#efKind') || {}).value || App.tmp.efKind; App.tmp.ef = { add: el.dataset.event, kind: el.dataset.kind || '' }; const i = $('input[type="file"][data-change="efFile"]'); if (i) i.click(); },  // 2.67.0: Attach a button… (data-kind Board)
  efReplace(el) { App.tmp.ef = { replace: el.dataset.key }; const i = $('input[type="file"][data-change="efFile"]'); if (i) i.click(); },
  async efFile(el) {
    const f = el.files && el.files[0], want = App.tmp.ef || {}; el.value = ''; App.tmp.ef = null; if (!f) return;
    const got = await FILES.read(f); if (!got) return;
    if (want.replace) { Act._efReplace(want.replace, got); return; }
    const ev = App.M.eventByKey[want.add]; if (!ev) return;
    const kind = want.kind || App.tmp.efKind || 'Run of show', keepName = kind === 'Media' || kind === 'Board';  // 2.67.0: a board button keeps its own name too
    const own = String(f.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    const r = await FILES.save({ year: ev.row['School Year'] || App.M.year, event: ev.key, date: ev.date, name: ev.name, kind, mime: got.mime, data: got.data, own: keepName ? own : '' }); if (!r) return;
    const cur = App.M.eventByKey[ev.key]; if (!cur) { UI.toast('That event is gone. The file is in Google Drive.', 'err'); return; }
    Act._efAdd(cur, kind, keepName && own ? Object.assign({}, r, { name: own, kept: true }) : r);  // 2.39.1 bug-check: a media file keeps its own name, so the rundown can match it
    if (r.where) UI.toast('Saved in ' + r.where + '. Save to keep it on the ' + (cur.independent ? 'game' : 'event') + '.', '', 8000);
  },
  /** A Google Doc or Drive file (it stays where it is, 1072), or any web page. */
  async efLink(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const kind = el.dataset.kind || ($('#efKind') || {}).value || 'Run of show'; if (!el.dataset.kind) App.tmp.efKind = kind;  // 2.67.0: Link a button… (data-kind Board)
    const sent = typeof SEND !== 'undefined' ? SEND.take() : '';  // R-113 part 1: a link sent to the app is already in the box
    const btn = kind === 'Board' ? String(el.dataset.button || '').trim() : '';  // B-12 (EV-06): a board button's window names the button, not "a file"
    const url = await UI.prompt(kind === 'Board' ? (btn ? 'Link for the media “' + btn + '”' : 'Link for the media') : 'Link a file', 'Paste the link of a Google Doc or Drive file (it stays where it is, so anyone you shared it with keeps editing it), or of any web page (https://…).', sent, 'Link it');
    if (url === null || url === undefined) return;
    const u = String(url).trim();
    if (/^https:\/\/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//i.test(u)) { UI.toast('That’s a folder. Link a file inside it.', 'err'); return; }  // verification
    if (/^https:\/\/(drive|docs)\.google\.com\//i.test(u) && C.driveFileId(u)) { const r = await FILES.save({ url: u, kind }); if (r && App.M.eventByKey[ev.key]) Act._efAdd(App.M.eventByKey[ev.key], kind, Object.assign({}, r, { button: el.dataset.button || '' })); return; }
    if (!C.isWebLink(u)) { UI.toast('Paste a link that starts with https://', 'err'); return; }
    Act._efAdd(ev, kind, { name: C.linkName(u), url: u, id: '', button: el.dataset.button || '' });  // R-158 part 1: Add a button…'s name
  },
  _efAdd(ev, kind, r) {
    const on = C.fileOnEvent(Store.rows('Event Files'), ev.key, r), same = on && on.row;  // Q-078: a slideshow whose pictures are here counts too
    if (on && on.k === 'pictures') { UI.toast('That slideshow is already on this ' + (ev.independent ? 'game' : 'event') + ' as its pictures (the media “' + (same.Button || same.Name || 'Slideshow') + '”).', 'err', 8000); return; }
    if (same) { UI.toast('“' + (same.Name || 'That file') + '” is already on this ' + (ev.independent ? 'game' : 'event') + '.', 'err'); return; }
    const twin = r.id && C.fileKind(kind) === 'Media' ? Store.rows('Event Files').find(x => x['Drive ID'] === r.id && C.fileKind(x.Kind) === 'Media' && x['Ad Key'] && x['School Year'] === (ev.row['School Year'] || App.M.year)) : null;  // 2.46.0 bug-check: linking an ad's file again keeps it one ad; verification: this year's ad only
    const row = C.eventFileRow({ key: H.newKey('Event Files'), year: ev.row['School Year'] || App.M.year, event: ev.key, kind, name: twin ? twin.Name : (r.kept ? String(r.name || '') : String(r.name || '').replace(/\.[a-z0-9]{2,5}$/i, '')) || 'File', link: r.url || '', driveId: r.id || '', mime: r.mime || '', now: App.now(), from: twin || undefined });
    if (row.Kind === 'Media' && !String(row.Length || '').trim() && r.len) row.Length = String(r.len);  // R-126: a linked video's length from Drive
    if (C.fileKind(kind) === 'Board' && r.button) row.Button = C.cleanText(r.button).slice(0, 60);  // R-158 part 1 (3078): the name typed in Add a button…
    Store.commit('Add a file to ' + ev.name + ': ' + row.Name, tx => tx.put('Event Files', row));
    if (C.fileKind(kind) === 'Board' && C.slideDeckLike(Object.assign({ mime: r.mime }, row)) && C.boardSlidesAuto(App.M.settings)) { UI.toast('Linked. It’s a slide deck: saving it and making a picture of each slide…', '', 6000); Act._bdSlidesAuto(ev.key, row['File Key']); }  // 2.81.0 (your Change on 2006)
  },
  /** Replace… (your question on 1079): the new version goes in Event files and takes the old one's place on every event it's on.
   * The old file stays in Drive; the name and Crew can see stay as they were. */
  async _efReplace(key, got) {
    const row = Store.get('Event Files', key), ev = row && App.M.eventByKey[row['Event Key']]; if (!row || !ev) return;
    const r = await FILES.save({ year: ev.row['School Year'] || App.M.year, event: ev.key, date: ev.date, name: ev.name, kind: row.Kind, sponsor: row['Sponsor Key'] || '', mime: got.mime, data: got.data }, 'Saving the new version in Google Drive…'); if (!r) return;
    const ad = SPON.adOf(row);
    if (ad) { RETIRE.replaceAd(ad.key, Object.assign({ mime: got.mime }, r)); UI.toast('New version saved' + (r.where ? ' in ' + r.where : '') + ', on every game still to come that has “' + ad.name + '”. Save to keep it.', '', 9000); return; }  // a sponsor's ad: everywhere at once, as Replace… on its sponsor
    const copies = C.fileCopies({ 'Event Files': Store.rows('Event Files') }, row);
    Store.commit('Replace file: ' + (row.Name || 'file'), tx => copies.forEach(c => tx.patch('Event Files', c['File Key'], Object.assign({ 'Drive ID': r.id, Link: C.isWebLink(r.url) ? r.url : '', 'On TriCaster': false, 'TriCaster Auto': '', 'Picture Info': '' }))));  // R-94 bug-check: the new file's size is read again (Picture Info blank). // 2.39.0 (1124): a new version is copied to Next game once
    const evN = copies.filter(c => c['Event Key']).length;  // 2.46.0 bug-check: an ad's row on its sponsor isn't an event
    UI.toast('New version saved' + (r.where ? ' in ' + r.where : '') + (evN > 1 ? ', on all ' + evN + ' events' : '') + '. The old file stays in Drive. Save to keep it.', '', 9000);
    if (copies.some(c => C.bool(c['Crew Can See']))) FILES.share(Object.assign({}, row, { 'Drive ID': r.id }), ev.key);
  },
  /** Add to other events… (your Change on 1074): any events this school year, with a shortcut for every event of a type. */
  efMore(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    App.tmp.efMore = { keys: [row['File Key']], pick: {}, q: '' };
    Act._efMoreDraw();
  },
  /** R-125 part 4a (2710): the ticked files of the window (one from Add to other events…, several from Media library › Put on games…). */
  _efMoreRows() { const m = App.tmp.efMore; return m ? (m.keys || []).map(k => /^bb:/.test(k) ? C.seasonMediaRow(App.M, k.slice(3)) : Store.get('Event Files', k)).filter(Boolean) : []; },
  /** The window's games: for one file, has = it's on that game; for several, has = every one of them is ("has 1 of 2" says the rest). */
  _efMoreChoices(rows) { return rows.length === 1 ? C.fileEventChoices(App.M, rows[0]).map(e => Object.assign(e, { some: 0 })) : C.filesPutChoices(App.M, rows).map(e => Object.assign(e, { some: e.all ? 0 : e.has, has: e.all })); },
  /** R-125 part 4b (2711): can these files go on every game that fits? (Media, scripts and other files of a game; not a sponsor's ad, the run of
   * show or what the app made.) */
  _efEveryOk(rows) { return rows.length > 0 && rows.every(r => C.fileRuleOk(r)) && !App.M.events.every(e => e.independent); },
  /** The rule being picked in the window: { types: [..], school, from, to } (from and to as MM-DD). */
  _efEveryRule() { const r = (App.tmp.efMore || {}).rule || {}; return { types: Object.keys(r.types || {}).filter(t => r.types[t]), school: r.school || '', from: C.sponsorMd(r.from || ''), to: C.sponsorMd(r.to || '') }; },
  /** The games the rule fits now (as recurringFits would, before the row exists). */
  _efEveryGames(rows) { const R = Act._efEveryRule(), probe = Object.assign({}, rows[0], C.fileRulePatch(R), { 'Event Key': '', 'School Year': App.M.year }); return C.fileRuleGames(App.M, probe); },
  /** The Every game that fits part of the window: types, school, the season, and how many games it fits now. */
  _efEveryPart(rows) {
    const m = App.tmp.efMore, R = m.rule || {}, M = App.M, types = [];
    M.events.forEach(e => { if (!e.cancelled && !e.old && !e.boardOnly && !e.independent && e.type && types.indexOf(e.type) < 0) types.push(e.type); }); types.sort();
    const schools = []; (M.db.Campuses || []).forEach(c => { const v = String(c.School || '').trim(); if (v && schools.indexOf(v) < 0) schools.push(v); });
    const games = Act._efEveryGames(rows), fid = k => ' data-fid="ef-every-' + esc(k) + '"';
    return '<div class="stack ef-every" data-ef-every style="gap:12px">' +
      '<fieldset class="ef-every-types"><legend class="lbl">Types of game <span class="muted">(none ticked = every type)</span></legend><div class="row" style="gap:8px 16px;flex-wrap:wrap">' +
        types.map(t => '<label class="check"><input type="checkbox" data-change="efEveryType" data-type="' + esc(t) + '"' + ((R.types || {})[t] ? ' checked' : '') + fid('type-' + C.norm(t).replace(/\W+/g, '-')) + '>' + esc(t) + '</label>').join('') + '</div></fieldset>' +
      '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-end">' +
        '<label class="field">School<select class="sel sm" data-change="efEveryField" data-k="school"' + fid('school') + '>' + opt('', 'Both schools', R.school || '') + schools.map(v => opt(v, v + ' home games', R.school || '')).join('') + '</select></label>' +
        '<label class="field">From <span class="muted">(optional)</span><input class="inp sm" type="date" value="' + esc(C.sponsorMdDate(M, C.sponsorMd(R.from || ''))) + '" data-change="efEveryField" data-k="from"' + fid('from') + '></label>' +
        '<label class="field">To <span class="muted">(optional)</span><input class="inp sm" type="date" value="' + esc(C.sponsorMdDate(M, C.sponsorMd(R.to || ''))) + '" data-change="efEveryField" data-k="to"' + fid('to') + '></label></div>' +
      '<div class="note" data-ef-every-count role="status">' + (games.length ? '<b>Fits ' + esc(plural(games.length, 'game')) + ' now</b>: ' + esc(games.slice(0, 4).map(e => C.fmtDate(e.date, { weekday: false }) + ' ' + e.name).join(', ') + (games.length > 4 ? ' and ' + (games.length - 4) + ' more' : '')) + '. New games that fit get it too.' : '<b>Fits no game yet.</b> Games that fit get it as they are added.') +
        ' Never JV, away or cancelled games. Only the month and day count.</div></div>';
  },
  efEveryMode(el) { const m = App.tmp.efMore; if (!m) return; m.every = el.dataset.v === 'every'; if (m.every && !m.rule) m.rule = { types: {}, school: '', from: '', to: '' }; Act._efMoreDraw(); const b = $('#overlay [data-act="efEveryMode"][data-v="' + (m.every ? 'every' : 'pick') + '"]'); if (b) b.focus(); },
  efEveryType(el) { const m = App.tmp.efMore; if (!m || !m.rule) return; m.rule.types[el.dataset.type] = !!el.checked; Act._efMoreDraw(); const b = $('#overlay [data-change="efEveryType"][data-type="' + cssv(el.dataset.type) + '"]'); if (b) b.focus(); },
  efEveryField(el) { const m = App.tmp.efMore; if (!m || !m.rule) return; const k = el.dataset.k; m.rule[k] = el.value; Act._efMoreDraw(); const b = $('#overlay [data-fid="ef-every-' + H.css(k) + '"]'); if (b) b.focus(); },
  _efMoreDraw() {
    const m = App.tmp.efMore, rows = Act._efMoreRows(), row = rows[0]; if (!row) { UI.closeModal(); return; }
    const many = rows.length > 1, all = Act._efMoreChoices(rows), q = C.norm(m.q || ''), today = App.M.now.slice(0, 10);
    const was = $('#overlay [data-ef-past]'); if (was) m.pastOpen = was.open;  // a redraw keeps Past games as you left it
    const G = C.putChoiceGroups(all, today);  // R-179 part 3 (3836): games to come, then Past games (closed, newest first)
    const types = []; G.up.forEach(e => { if (!e.has && types.indexOf(e.type) < 0) types.push(e.type); });
    const line = e => '<label class="check ef-more-row' + (e.date < today ? ' past' : '') + '" data-q="' + esc(C.norm([e.name, e.type, C.fmtDate(e.date)].join(' '))) + '"><input type="checkbox" data-change="efMorePick" data-event="' + esc(e.key) + '"' + (e.has ? ' checked disabled' : m.pick[e.key] ? ' checked' : '') + '>' +
      '<span class="tnum ef-more-d">' + esc(C.fmtDate(e.date)) + '</span><span class="ef-more-n">' + esc(e.name) + '</span><span class="muted">' + esc(e.type) + (e.has ? (many ? ' · has them' : ' · has it') : e.some ? ' · has ' + e.some + ' of ' + rows.length : '') + '</span></label>';
    const list = (G.up.length ? G.up.map(line).join('') : G.past.length ? '<div class="empty" data-ef-none-up>No games still to come. Played games are under Past games.</div>' : '<div class="empty">No events match.</div>') +
      (G.past.length ? '<details class="ef-more-past" data-ef-past' + (m.pastOpen ? ' open' : '') + '><summary data-fid="ef-more-past">Past games (' + G.past.length + ')</summary>' + G.past.map(line).join('') + '</details>' : '');
    const n = Object.keys(m.pick).filter(k => m.pick[k]).length;
    const everyOk = Act._efEveryOk(rows), every = everyOk && !!m.every;
    const seg = everyOk ? '<div class="row" style="gap:8px;align-items:center">' + UI.rangeSeg('efEvery', 'efEveryMode', every ? 'every' : 'pick', [['pick', 'Pick games'], ['every', 'Every game that fits', 'Including games added later: one rule, no copy per game']], 'Which games') + '</div>' : '';
    const saveTxt = every ? (m.change ? 'Save which games' : 'Put on every game that fits') : Act._efMoreSaveText(n);
    UI.modal('<div class="modal-h"><div class="modal-t">' + (m.change ? 'Change which games “' + esc(row.Name || 'file') + '” is on' : many ? 'Put ' + plural(rows.length, 'file') + ' on other games' : 'Add “' + esc(row.Name || 'file') + '” to other events') + '</div><button class="icon-btn" data-act="efMoreClose" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-ef-more>' + (m.change ? '' : seg) + (every ? Act._efEveryPart(rows) + '</div>' +
      '<div class="modal-f"><span class="grow muted" style="font-size:13px">One rule on ' + (many ? 'each file' : 'the file') + '; it shows on each game that fits, with no copy per game.</span><button class="btn" data-act="efMoreClose">Cancel</button><button class="btn primary" data-act="efEverySave" data-ef-save>' + saveTxt + '</button></div>' : '') +
      (every ? '' : '<label class="search ef-more-search"><span class="sr">Search events</span>' + icon('search', 'ico-sm') + '<input class="inp sm" type="search" data-input="efMoreQ" data-fid="ef-more-q" value="' + esc(m.q || '') + '" placeholder="Search name, type or date"></label>' +
      (types.length ? '<div class="row" style="gap:8px;font-size:13px"><span class="muted">Tick every:</span>' + types.map(t => '<button class="btn xs ghost" data-act="efMoreType" data-type="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' : '') +
      '<div class="ef-more-list">' + list + '</div></div>' +
      '<div class="modal-f"><span class="grow muted" style="font-size:13px">' + (many ? 'The same files, kinds, names and settings; a game gets only the ones it doesn’t have.' : 'The same file, kind and name; Crew can see as on this event.') + '</span><button class="btn" data-act="efMoreClose">Cancel</button><button class="btn primary" data-act="efMoreSave" data-ef-save' + (n ? '' : ' disabled') + '>' + Act._efMoreSaveText(n) + '</button></div>'), { wide: true });
  },
  /** R-125 part 4b: one recurring row per file (a file that already has one gets the new rule instead); one save, one Undo. */
  efEverySave() {
    const m = App.tmp.efMore, rows = Act._efMoreRows(); if (!rows.length || !Act._efEveryOk(rows)) return;
    const R = Act._efEveryRule(), now = App.now(), used = [], all = Store.rows('Event Files'), n = Act._efEveryGames(rows).length;
    Store.commit((m.change ? 'Change which games: ' : 'On every game that fits: ') + (rows.length > 1 ? plural(rows.length, 'file') : rows[0].Name || 'file'), tx => rows.forEach(row => {
      const had = C.fileCopies({ 'Event Files': all }, row).find(r => C.fileRule(r));
      if (had) tx.patch('Event Files', had['File Key'], C.fileRulePatch(R));
      else { const key = H.newKey('Event Files', used); used.push(key); tx.put('Event Files', C.fileRuleRow(row, Object.assign({ key, year: row['School Year'] || App.M.year, now }, R))); }
    }));
    App.tmp.efMore = null; UI.closeModal(); App.tmp.libTicks = {}; UI.render();
    UI.toast('On every game that fits: ' + plural(n, 'game') + ' now, and new ones that fit. Save to keep it.', '', 7000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Change which games… on a file that is on every game that fits: the window, in Every game that fits, with its rule. */
  efEveryChange(el) {
    const row = Store.get('Event Files', el.dataset.key), rule = row && C.fileRule(row); if (!rule) return;
    const t = {}; rule.types.forEach(x => { t[x] = true; });
    App.tmp.efMore = { keys: [row['File Key']], pick: {}, q: '', every: true, change: true, rule: { types: t, school: rule.school, from: rule.from, to: rule.to } }; Act._efMoreDraw();
  },
  /** Stop on every game: the rule's row goes (Undo brings it back); copies you put on single games stay. */
  efEveryStop(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row || !C.fileRule(row)) return;
    UI.closePop && UI.closePop();
    Store.commit('Stop on every game: ' + (row.Name || 'file'), tx => tx.del('Event Files', row['File Key']));
    UI.toast('Off every game. The file stays in Google Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  efMoreQ(el) {
    const m = App.tmp.efMore; if (!m) return; m.q = el.value; const q = C.norm(el.value);
    $$('#overlay .ef-more-row').forEach(r => { r.hidden = !!q && String(r.dataset.q || '').indexOf(q) < 0; });
    const past = $('#overlay [data-ef-past]');  // R-179 part 3: a played game that matches the search shows in Past games
    if (past && q && $$('#overlay [data-ef-past] .ef-more-row').some(r => !r.hidden)) past.open = true;
  },
  efMorePick(el) {
    const m = App.tmp.efMore; if (!m) return; m.pick[el.dataset.event] = el.checked;
    const n = Object.keys(m.pick).filter(k => m.pick[k]).length, b = $('#overlay [data-ef-save]');
    if (b) { b.disabled = !n; b.textContent = Act._efMoreSaveText(n); }
  },
  _efMoreSaveText(n) { return Act._efMoreRows().length > 1 ? 'Put on ' + plural(n, 'game') : 'Add to ' + plural(n, 'event'); },
  efMoreType(el) {
    const keepQ = App.tmp.efMore ? App.tmp.efMore.q : '';
    const m = App.tmp.efMore, rows = Act._efMoreRows(); if (!rows.length) return;
    const q = C.norm(m.q || ''), today = App.M.now.slice(0, 10);  // bug-check: only the rows the search shows; R-179 part 3: never a played game (3836)
    Act._efMoreChoices(rows).forEach(e => { if (!e.has && e.date >= today && e.type === el.dataset.type && (!q || C.norm([e.name, e.type, C.fmtDate(e.date)].join(' ')).indexOf(q) >= 0)) m.pick[e.key] = true; });
    Act._efMoreDraw();
    const qi = $('#overlay [data-input="efMoreQ"]'); if (qi && keepQ) Act.efMoreQ(qi);
  },
  efMoreClose() { App.tmp.efMore = null; UI.closeModal(); },
  efMoreSave() {
    const m = App.tmp.efMore, rows = Act._efMoreRows(), row = rows[0]; if (!row) return;
    const keys = Object.keys(m.pick).filter(k => m.pick[k] && App.M.eventByKey[k]); if (!keys.length) return;
    const plan = C.filesPutPlan(App.M, rows, keys), many = rows.length > 1; if (!plan.length) return;  // R-125 part 4a: a game gets only the files it doesn't have
    const used = [], now = App.now(), ads = {};  // a sponsor's ad goes on as from its sponsor's page: its playback systems too
    const rest = plan.filter(p => { const a = C.fileKind(p.row.Kind) === 'Media' && p.row['Sponsor Key'] ? SPON.ad(p.row['File Key']) : null; if (a) (ads[a.key] = ads[a.key] || { a, keys: [] }).keys.push(p.event); return !a; });
    const taken = {}, adPlans = Object.keys(ads).reduce((x, k) => x.concat(C.adOnPlan(App.M, ads[k].a, ads[k].keys, taken).plans), []);
    Store.commit(many ? 'Put ' + plural(rows.length, 'file') + ' on ' + plural(keys.length, 'game') : 'Add “' + (row.Name || 'file') + '” to ' + plural(keys.length, 'event'), tx => { rest.forEach(p => {
      const k = p.event, row = p.row, key = H.newKey('Event Files', used); used.push(key);
      tx.put('Event Files', C.eventFileRow({ key, year: App.M.eventByKey[k].row['School Year'] || App.M.year, event: k, kind: row.Kind, name: row.Name, link: row.Link, driveId: row['Drive ID'], crew: C.bool(row['Crew Can See']), now, from: row }));  // 2.39.1 bug-check: Media settings come along (1142)
    }); BYEV.putPlans(tx, adPlans, used); });
    App.tmp.efMore = null; UI.closeModal(); if (many) { App.tmp.libTicks = {}; UI.render(); }
    UI.toast((many ? 'Put ' + plural(plan.length, 'copy', 'copies') + ' on ' : 'Added to ') + plural(keys.length, many ? 'game' : 'event') + '. Save to keep it.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  efField(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const k = el.dataset.k, v = k === 'Kind' ? C.fileKind(el.value) : C.cleanText(C.fileText(el.value)).slice(0, 120);
    if (k === 'Kind' && (v === 'Rundown') !== (C.fileKind(row.Kind) === 'Rundown')) { el.value = C.fileKind(row.Kind); UI.toast('A rundown comes only from Rundown file…, so its rows can be read.', 'err'); return; }
    if (k === 'Name' && !v) { el.value = row.Name || ''; UI.toast('A file needs a name.', 'err'); return; }
    if (String(row[k] || '') === v) return;
    const p = { [k]: v }; if (k === 'Kind' && !C.crewKindOk(v) && C.bool(row['Crew Can See'])) p['Crew Can See'] = false;  // 2.39.1 bug-check: a Media file never goes to the crew
    Store.commit((k === 'Kind' ? 'File kind: ' : 'Rename file: ') + v, tx => tx.patch('Event Files', row['File Key'], p));
  },
  /** Crew can see (1077); a Drive file is shared with the crew after one question (your Change on 1078). */
  efCrew(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const on = el.checked;
    Store.commit((on ? 'Crew can see: ' : 'Crew can’t see: ') + (row.Name || 'file'), tx => tx.patch('Event Files', row['File Key'], { 'Crew Can See': on }));
    if (on && row['Drive ID']) FILES.share(row, row['Event Key']);
    else if (!on && row['Drive ID']) UI.toast('The link is off the crew’s emails. Anyone it was shared with can still open it; change that in Drive.', '', 8000);  // bug-check: unticking never unshares
  },
  /** R-161 part 1a: highlights off this game (the clip stays in Drive; the hourly look won't link it again, decision 3814). */
  hlRemove(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    Store.commit('Remove highlights: ' + (row.Name || 'clip'), tx => tx.del('Event Files', row['File Key']));
    const next = $('[data-footage] [data-act="hlRemove"]') || $('[data-files] [data-act="efRowMore"]') || $('[data-fid="ef-add"]') || $('[data-fid="ef-attach"]'); if (next) next.focus();
    UI.toast('Removed from this game. The clip stays in Google Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  hlOpen() { UI.toast('In the app this opens the clip in Google Drive (the preview’s highlights are made up).', '', 6000); },
  /** Remove (1079): the row goes, the file stays in Drive (and stays shared). */
  efRemove(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const off = SPON.offPlans(row);  // a sponsor's ad leaves its playback systems too
    if (off.length) BYEV.saveMany('Remove file: ' + (row.Name || 'file'), off); else Store.commit('Remove file: ' + (row.Name || 'file'), tx => tx.del('Event Files', row['File Key']));
    const next = $('[data-files] [data-act="efRemove"]') || $('[data-files] [data-act="efRowMore"]') || $('[data-fid="ef-add"]') || $('[data-fid="ef-attach"]'); if (next) next.focus();  // R-178 part 1b: the table's …, else + Add a file ▾; bug-check: the cursor stays in the Files panel
    UI.toast('Removed. The file stays in Google Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
['efAttach', 'efReplace', 'efFile', 'efLink', 'efMore', 'efMoreSave', 'efField', 'efCrew', 'efRemove', 'efReadLengths', 'efMenuGo', 'libPut', 'efEverySave', 'efEveryStop', 'efEveryChange', 'hlRemove'].forEach(a => EDIT_ACTS.add(a));

/* ---- 2.39.0 (R-35, decisions 1113–1130): media, the rundown, the run of show, ad copy and Next game. */
Object.assign(Act, {
  /** A media file's Plays as, Length, When or Sponsor (1114). The same file on other events gets it too. */
  efMedia(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const k = el.dataset.k;
    let v = k === 'Plays As' ? (C.PLAYS_AS.indexOf(el.value) >= 0 ? el.value : '') : C.fileText(el.value).slice(0, k === 'Length' ? 10 : 80);
    if (k === 'Length' && v) {  // bug-check: a length the run of show can show (:30, 1:15; "30" is :30, "75" is 1:15)
      const n = C.adLength(v); if (!n) { el.value = row.Length || ''; UI.toast('Type a length like :30 or 1:15.', 'err'); return; }
      v = n; el.value = v;
    }
    if (String(row[k] || '') === v) return;
    const copies = C.fileCopies({ 'Event Files': Store.rows('Event Files') }, row);
    Store.commit(k + ': ' + (row.Name || 'media') + (v ? ' = ' + v : ' cleared'), tx => copies.forEach(c => tx.patch('Event Files', c['File Key'], { [k]: v })));
  },
  /** 2.106.0 (R-123 part 2): the When pick opens; a choice saves its words (with data-add, adds them as one more time). */
  efWhenPick(el) { FILES.whenPop(el, el.dataset.key, false); },
  efWhenSet(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const w = el.dataset.when || '', v = el.dataset.add ? C.whenAdd(row.When, w) : w;
    UI.closePop(true);
    if (el.dataset.add && w && v === String(row.When || '').slice(0, 80) && v.toLowerCase().indexOf(w.toLowerCase()) < 0) { UI.toast('The When box holds 80 letters: that time doesn’t fit. Type a shorter When with Another time…', 'err'); return; }  // bug-check: never silently
    FILES.saveWhen(el.dataset.key, v);
  },
  efWhenMore(el) { const a = UI._popAnchor, k = el.dataset.key; UI.closePop(); if (a && document.body.contains(a)) FILES.whenPop(a, k, true); },
  efWhenType(el) {
    const k = el.dataset.key, row = Store.get('Event Files', k), add = !!el.dataset.add; if (!row) return;
    UI.closePop(true);
    UI.prompt(add ? 'Add a time' : 'When it plays', 'As the AV sheet says it: “End of 2nd Q”, “Halftime, after the home band”, or “Pregame 50:00” (the clock: 50 minutes before kickoff; “Pregame 6:10 PM” works too). Two times: put ; between them.', add ? '' : row.When, 'Save')
      .then(v => { if (v === null) return; FILES.saveWhen(k, add ? C.whenAdd(row.When, v) : v); });
  },
  /** R-125 part 4a (2712): More… on a media line: Replace… · Add to other events… · Ad copy… · Remove (On the TriCaster went with Next game, Q-027 part 1a). */
  efMediaMore(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const k = row['File Key'], b =(go, fid, ic, text, cls) => '<button' + (cls ? ' class="' + cls + '"' : '') + ' data-act="efMenuGo" data-go="' + esc(go) + '" data-key="' + esc(k) + '" data-fid="ef-' + esc(k) + '-' + esc(fid) + '">' + (ic ? icon(ic, 'ico-sm') : '') + text + '</button>';
    const every = !!C.fileRule(row);  // R-125 part 4b: a file on every game that fits changes its rule here, not one game's copy
    UI.pop(el, '<div role="menu" data-ef-mmenu>' + (every ? b('efEveryChange', 'every', 'copy', 'Change which games…') : b('efReplace', 'replace', 'refresh', 'Replace…') + b('efMore', 'more', 'copy', 'Add to other events…')) +
      (FILES.adCopyInSight(row) ? '' : b('efAdCopy', 'copy', 'doc', 'Ad copy…')) + (every ? b('efEveryStop', 'stop', 'minus', 'Stop on every game', 'danger') : b('efRemove', 'remove', 'minus', 'Remove from this game', 'danger')) + '</div>');
  },
  /** A More… item: close the menu, then do what the button in the row did. */
  /** R-178 part 1b (3848): + Add a file ▾: From this computer… (Attach) or From Google Drive or a link… (Link), each saying what it does. */
  efAddMenu(el) {
    const k = el.dataset.event, b = (go, fid, ic, text, line) => '<button role="menuitem" data-act="efAddGo" data-go="' + esc(go) + '" data-event="' + esc(k) + '" data-fid="' + esc(fid) + '">' + icon(ic, 'ico-sm') + '<span><span class="opt-t">' + text + '</span><span class="opt-d">' + line + '</span></span></button>';
    UI.pop(el, '<div role="menu" data-ef-addmenu>' + b('efAttach', 'ef-attach', 'plus', 'From this computer…', 'A PDF, Word, Excel, PowerPoint, text or CSV file, a photo or a video (up to 10 MB). The app puts it in PiRaiders › Event files.') +
      b('efLink', 'ef-link', 'drive', 'From Google Drive or a link…', 'A Google Doc or Drive file stays where it is; the event keeps a link. Any web page works too.') + '</div>');
  },
  efAddGo(el, e) { UI.closePop(); const go = el.dataset.go; if (Act[go]) Act[go]({ dataset: { event: el.dataset.event } }, e); },
  /** R-178 part 1b (3856): a row's …: Replace…, Add to other events…, Where it plays…, Ad copy…, Remove (Change which games… and Stop on every
   * game for a file on every game that fits). */
  efRowMore(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const k = row['File Key'], ev = App.M.eventByKey[row['Event Key']], kind = C.fileKind(row.Kind), every = !!C.fileRule(row), media = kind === 'Media';
    const made = !!C.eventFiles(App.M, ev || { key: '' }).find(f => f.key === k && f.made), fixed = made || kind === 'BoxCast picture';
    const b = (go, fid, ic, text, cls) => '<button role="menuitem"' + (cls ? ' class="' + cls + '"' : '') + ' data-act="efMenuGo" data-go="' + esc(go) + '" data-key="' + esc(k) + '" data-event="' + esc(ev ? ev.key : '') + '" data-fid="ef-' + esc(k) + '-' + esc(fid) + '">' + (ic ? icon(ic, 'ico-sm') : '') + text + '</button>';
    const pa = String(row['Plays As'] || ''), alias = media && ev && !ev.independent && (!pa || pa === 'Video' || pa === 'Graphic');
    UI.pop(el, '<div role="menu" data-ef-rmenu>' + (every ? b('efEveryChange', 'every', 'copy', 'Change which games…') : fixed ? '' : b('efReplace', 'replace', 'refresh', 'Replace…') + b('efMore', 'more', 'copy', 'Add to other events…')) +
      (alias ? b('aliasFile', 'alias', 'rows', 'Where it plays…') : '') + (media ? b('efAdCopy', 'copy', 'doc', 'Ad copy…') : '') +
      (every ? b('efEveryStop', 'stop', 'minus', 'Stop on every game', 'danger') : b('efRemove', 'remove', 'minus', 'Remove from this ' + (ev && ev.independent ? 'game' : 'event'), 'danger')) + '</div>');
  },
  efType(el) { App.tmp.efType = el.dataset.v; UI.render(); const b = $('[data-ef-types] [data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus(); },
  efTypeClear() { App.tmp.efType = 'all'; UI.render(); },
  efTick(el) { (App.tmp.efTicks = App.tmp.efTicks || {})[el.dataset.key] = !!el.checked; UI.render(); const b = $('[data-fid="ef-' + cssv(el.dataset.key) + '-tick"]'); if (b) b.focus({ preventScroll: true }); },
  efTickClear() { App.tmp.efTicks = {}; UI.render(); },
  /** Put on games… (3856): the ticked files of this game, in the Add to other events… window (as the Library's). */
  efPutTicked(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const t = App.tmp.efTicks || {}, keys = C.eventFilesTable(App.M, ev).rows.filter(f => t[f.key] && FILES.tickable(f)).map(f => f.key); if (!keys.length) return;
    App.tmp.efMore = { keys, pick: {}, q: '' }; Act._efMoreDraw();
  },
  /** Double-click a row: open the file (the row's one button). */
  efDblRow(el) { const tr = $('[data-ef-item="' + cssv(el.dataset.key) + '"]'), a = tr && tr.querySelector('[data-ef-open], [data-act="efOpen"]'); if (a) a.click(); },  // bug-check: DBL and Find hand over { dataset } only
  efMenuGo(el, e) { UI.closePop(); const go = el.dataset.go; if (Act[go]) Act[go]({ dataset: { key: el.dataset.key, event: el.dataset.event || '' }, checked: undefined }, e); },
  /** Ad copy… (1128): paste the copy from the email or the Word file; Save, or Print this one. */
  efAdCopy(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    App.tmp.efCopy = { key: row['File Key'] };
    UI.modal('<div class="modal-h"><div class="modal-t">Ad copy: ' + esc(row.Name || 'media') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack"><label class="field"><span>The words the PA reads (paste from the email or the Word file)</span><textarea class="inp" rows="9" data-fid="ef-copy-text" id="efCopyText" maxlength="4000" data-input="efCopyLen" autofocus' + (App.readOnly() ? ' readonly' : '') + '>' + esc(row['Ad Copy'] || '') + '</textarea></label>' +
      // 2.79.0 (R-102, 2043): how long it runs, timed by the app at 150 words a minute; a :15 cut only when you press it
      '<div class="row" style="gap:8px;align-items:center;font-size:13px"><span class="muted" data-ef-len>' + esc(C.adReadLength(row['Ad Copy'] || '')) + '</span><span class="grow"></span>' +
      (App.readOnly() ? '' : '<button class="btn xs" data-act="efCopyCut" data-fid="ef-copy-cut" title="Claude shortens the read to about 15 seconds, using only the sponsor’s words. You check it before Save.">Make a :15 cut</button>') + '</div><div data-ef-note></div>' +
      (App.readOnly() ? '' : '<details class="ef-mail" data-ef-mail><summary data-fid="ef-copy-mail"><b>From an email…</b> <span class="muted">Claude takes out the read, word for word</span></summary><div class="stack" style="gap:8px;margin-top:8px">' +
        '<textarea class="inp" rows="6" id="efMailText" data-fid="ef-mail-text" maxlength="20000" placeholder="Paste the whole email here: greeting, signature and all."></textarea>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><button class="btn sm primary" data-act="efMailGo" data-fid="ef-mail-go">Take out the read</button><button class="btn xs" data-act="efMailFile" data-fid="ef-mail-file">Or its Word file or PDF…</button>' +
        '<input type="file" hidden data-change="efMailPick" accept=".docx,.pdf,.txt,.eml,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></div>' +
        '<div class="muted" style="font-size:13px">Students’ names are taken out of a pasted email or a Word file before it goes to Claude; a PDF goes as it is, and names are taken out of what comes back. Nothing changes until you Save.</div></div></details>') +
      (App.readOnly() ? '' : '<div class="row" style="gap:8px;flex-wrap:wrap;font-size:13px"><span class="muted">Or take the words from a file:</span><button class="btn xs" data-act="efCopyFromDoc" data-fid="ef-copy-doc">' + icon('drive', 'ico-sm') + 'A Google Doc…</button><button class="btn xs" data-act="efCopyFromFile" data-fid="ef-copy-file">A Word file from this computer…</button><span class="muted">(or drop a .docx on the box)</span>' +
        '<input type="file" hidden data-change="efCopyFile" accept=".docx,.txt,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></div>') +  // 2.64.0 (your comment on the "no read" warning)
      '<div class="note" style="font-size:13px">It prints on a white page in Courier New 12 pt, double-spaced, with the title and a line for length, game and when it plays. Every game with an ad read gets one ad copy PDF with Make PDF.</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="efAdCopyPrint">Print</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="efAdCopySave"' + (App.readOnly() ? ' disabled' : '') + '>Save</button></div>', { wide: true });
    const box = $('#efCopyText');  // 2.64.0: a Word file dropped on the box fills it
    if (box && !App.readOnly()) {
      box.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0) { e.preventDefault(); box.classList.add('drop-on'); } });
      box.addEventListener('dragleave', () => box.classList.remove('drop-on'));
      box.addEventListener('drop', async e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); box.classList.remove('drop-on'); const m = App.tmp.efCopy; Act._efCopyFill(await Act._efCopyLocal(f), m); });
    }
  },
  /* ---- 2.79.0 (R-102, 2042, 2043): From an email… and Make a :15 cut. Claude takes out the read word for word; the app times it; nothing saves until Save. */
  efCopyLen(el) { const l = $('#overlay [data-ef-len]'); if (l) l.textContent = C.adReadLength(el.value); },
  efMailGo() { const t = String(($('#efMailText') || {}).value || ''); if (!t.trim()) { UI.toast('Paste the email first.', 'err'); return; } Act._efAi({ text: t }, 'Claude is taking out the read…'); },
  efMailFile() { const i = $('#overlay input[data-change="efMailPick"]'); if (i) i.click(); },
  async efMailPick(el) {
    const f = el.files && el.files[0]; el.value = ''; if (!f) return;
    if (f.size > C.EVENT_FILE_MAX) { UI.toast('That file is over 10 MB.', 'err'); return; }
    const mime = /\.docx$/i.test(f.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : /\.pdf$/i.test(f.name) ? 'application/pdf' : /\.(txt|eml)$/i.test(f.name) ? 'text/plain' : f.type;
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    Act._efAi({ data: btoa(bin), mime, name: f.name }, 'Claude is reading ' + f.name + '…');
  },
  efCopyCut() {
    const box = $('#efCopyText'), m = App.tmp.efCopy; if (!box || !m) return;
    if (!box.value.trim()) { UI.toast('There is no read to cut yet.', 'err'); return; }
    const setFull = m.full === undefined; if (setFull) m.full = box.value;  // bug-check (2055): a second cut keeps the first full read for Back
    Act._efAi({ text: box.value, cut: 15 }, 'Claude is making a :15 cut…', setFull);
  },
  efCopyFull() { const box = $('#efCopyText'), m = App.tmp.efCopy; if (!box || !m || m.full === undefined) return; box.value = m.full; m.full = undefined; Act.efCopyLen(box); const n = $('#overlay [data-ef-note]'); if (n) n.innerHTML = ''; },
  async _efAi(p, busy, setFull) {
    const m = App.tmp.efCopy; if (!m || m.busy) return;
    const note = $('#overlay [data-ef-note]'), btns = $$('#overlay [data-act="efMailGo"], #overlay [data-act="efMailFile"], #overlay [data-act="efCopyCut"]');
    const box0 = $('#efCopyText'); if (box0) box0.readOnly = true;  // bug-check (2055): nothing typed while Claude reads is lost
    m.busy = true; btns.forEach(b => { b.disabled = true; }); if (note) note.innerHTML = '<div class="muted" data-ef-busy style="font-size:13px">' + icon('refresh', 'ico-sm') + ' ' + esc(busy) + '</div>';
    let r = null, err = '';
    try { r = await Api.aiAdCopy(p); } catch (e) { err = e.message || String(e); } finally { m.busy = false; }
    const box = $('#efCopyText'); if (App.tmp.efCopy !== m || !box) return;  // the window was closed while Claude read: nothing changes
    btns.forEach(b => { b.disabled = false; }); box.readOnly = App.readOnly();
    const n = $('#overlay [data-ef-note]');
    if (err) {
      if (p.cut && setFull) m.full = undefined;  // bug-check (2055): a failed later cut keeps the way back to the full read
      if (n) n.innerHTML = '<div class="note bad" data-ef-err style="font-size:13px">' + esc(err) + (/Settings › (General › )?AI/.test(err) ? ' <button class="btn xs" data-act="aiGoSettings">Open Settings › General › AI</button>' : '') +
        (m.full !== undefined ? ' <button class="btn xs ghost" data-act="efCopyFull" data-fid="ef-copy-full">Back to the full read</button>' : '') + '</div>';
      return;
    }
    box.value = r.text; Act.efCopyLen(box);
    const d = $('#overlay [data-ef-mail]'); if (d) d.open = false;
    if (n) n.innerHTML = '<div class="note" data-ef-ai style="font-size:13px">' + esc(r.cut ? 'A :' + r.cut + ' cut by Claude, from the sponsor’s own words: check it before Save.' : 'Taken out by Claude, word for word: check it, then Save.') +
      (r.note ? ' ' + esc(r.note) : '') + (r.scrubbed ? ' ' + esc(plural(r.scrubbed, 'student’s name') + ' taken out (shown as Student): put it back if it belongs.') : '') +
      (r.cut && m.full !== undefined ? ' <button class="btn xs ghost" data-act="efCopyFull" data-fid="ef-copy-full">Back to the full read</button>' : '') + '</div>';
  },
  efAdCopySave() {
    const m = App.tmp.efCopy, row = m && Store.get('Event Files', m.key), box = $('#efCopyText'); if (!row || !box) return;
    const v = String(box.value || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 4000);  // kept as typed ("- 30% off"); the Sheet writes text, never a formula
    const copies = C.fileCopies({ 'Event Files': Store.rows('Event Files') }, row);
    App.tmp.efCopy = null; UI.closeModal();
    if (String(row['Ad Copy'] || '') === v) return;
    Store.commit('Ad copy: ' + (row.Name || 'media'), tx => copies.forEach(c => tx.patch('Event Files', c['File Key'], { 'Ad Copy': v })));
  },
  efAdCopyPrint() {
    const m = App.tmp.efCopy, row = m && Store.get('Event Files', m.key), box = $('#efCopyText'); if (!row) return;
    const ev = App.M.eventByKey[row['Event Key']];
    FILES.printHtml(C.adCopyHtml([{ name: row.Sponsor || row.Name, len: row.Length, when: row.When, copy: box ? box.value : row['Ad Copy'] }], { game: ev ? C.fmtDate(ev.date) + ' ' + ev.name : '', title: 'Ad copy - ' + (row.Name || '') }));
  },
  adPrintAll(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const items = C.adCopyItems(App.M, ev); if (!items.length) { UI.toast('No ad copy on this game yet.'); return; }
    FILES.printHtml(C.adCopyHtml(items, { game: C.fmtDate(ev.date) + ' ' + ev.name, title: C.adCopyFileName(ev).replace(/\.pdf$/, '') }));
  },
  /** Rundown file… (1122): read the CSV here, show what it found, then keep a copy in Drive and its rows on the event. */
  efRundown(el) { App.tmp.efRd = { event: el.dataset.event }; const i = $('input[type="file"][data-change="efRundownFile"]'); if (i) i.click(); },
  async efRundownFile(el) {
    const f = el.files && el.files[0], want = App.tmp.efRd || {}; el.value = ''; if (!f) return;
    const ev = App.M.eventByKey[want.event]; if (!ev) return;
    if (f.size > 512 * 1024) { UI.toast('That file is too big for a rundown. Use the file the PiRaiders run of show skill made.', 'err'); return; }
    FILES.rdCheck(ev, await f.text(), f.name);  // 2.60.0: the check screen is shared with Make rundown with AI…
  },
  async efRundownAdd() {
    const m = App.tmp.efRd, ev = m && App.M.eventByKey[m.event]; if (!ev || !m.rd) return;
    UI.closeModal(); App.tmp.efRd = null;
    const v = C.rundownNextVersion(App.M, ev);
    const data = btoa(unescape(encodeURIComponent(m.text)));
    const r = await FILES.save({ year: ev.row['School Year'] || App.M.year, event: ev.key, date: ev.date, name: ev.name + ' v' + v, kind: 'Rundown', mime: 'text/csv', data }, 'Saving the rundown in Google Drive…'); if (!r) return;
    const cur = App.M.eventByKey[ev.key]; if (!cur) return;
    const row = C.eventFileRow({ key: H.newKey('Event Files'), year: cur.row['School Year'] || App.M.year, event: cur.key, kind: 'Rundown', name: 'Rundown v' + v, link: r.url || '', driveId: r.id || '', now: App.now() });
    row.Version = v; row.Data = C.rundownData(m.rd); row['Checks Cleared'] = '';
    Store.commit('Rundown v' + v + ': ' + cur.name, tx => tx.put('Event Files', row));
    // 2.95.3 (R-119 #10, 2457): adding the rows doesn't make the PDF: Next makes it (it saves first)
    UI.toast('Rundown v' + v + ' added. The PDF isn’t made yet.', '', 12000, [{ label: 'Next: ' + C.rosPdfLabel(FILES.list(cur).filter(x => x.made && x.kind === 'Run of show'), 'v' + v), run: () => Act.rosMake({ dataset: { event: cur.key } }) }]);
  },
  // 2.81.0 (your Change on 1971): Run of show from a sheet… (efTimeline, efTimelineGo) is gone: Make rundown with AI… reads a production timeline (What it is: Production timeline).
  /** The checks: tick each one that is fine as drafted (the run of show is final when none is left). */
  rosChecks(el) {
    const ev = App.M.eventByKey[el.dataset.event], R = ev && C.gameRundown(App.M, ev); if (!R) return;
    const D = C.runOfShow(App.M, ev, {}), all = D.allChecks;
    App.tmp.rosCk = { event: ev.key, key: R.key, usual: R.usual ? R.school : '' };
    UI.modal('<div class="modal-h"><div class="modal-t">Checks: ' + esc(ev.name) + ' ' + esc(D.version) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-ros-checks>' + '<div class="muted" style="font-size:13px">Tick each one that is fine as drafted.</div>' + all.map(c => '<div class="row ros-ck" style="gap:8px;align-items:flex-start"><label class="check" style="align-items:flex-start"><input type="checkbox" data-ck="' + esc(c.id) + '"' + (R.cleared[c.id] ? ' checked' : '') + (App.readOnly() ? ' disabled' : '') + '><span>' + esc(c.text) + '</span></label>' + (App.readOnly() ? '' : FILES.aliasCheckBtn(ev, c, 'rosChecks')) + '</div>').join('') +
      '<div class="note" style="font-size:13px">A ticked check is <b>fine as drafted</b>; the run of show is final when every one is ticked. To change a row, use <b>Edit rows</b>, or ask Claude for a corrected rundown.' +
        (R.usual ? ' This game follows ' + esc(R.school) + '’s run of show template: saving a tick gives it its own copy (Start over from the template undoes it).' : '') + '</div></div>' +
      '<div class="modal-f">' + (App.readOnly() ? '' : '<button class="btn" data-act="rosChecksAll">Tick all</button>') + '<span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="rosChecksSave"' + (App.readOnly() ? ' disabled' : '') + '>Save</button></div>', { wide: true });
  },
  rosChecksAll() { $$('#overlay [data-ck]').forEach(x => { x.checked = true; });
  },
  rosChecksSave() {
    const m = App.tmp.rosCk, ids = m ? $$('#overlay [data-ck]').filter(x => x.checked).map(x => x.dataset.ck) : [];
    if (m && m.usual) {  // 2.73.0 (R-92): a tick on a usual one gives the game its own copy with the ticks
      const ev = App.M.eventByKey[m.event]; App.tmp.rosCk = null; UI.closeModal(); if (!ev || !ids.length) return;
      Act._rosOwn(ev, C.usualRos(App.M.settings, m.usual), ids, 'Run of show checks: ' + plural(ids.length, 'cleared'));
      return;
    }
    const row = m && Store.get('Event Files', m.key); if (!row) return;
    App.tmp.rosCk = null; UI.closeModal();
    const v = JSON.stringify(ids); if (String(row['Checks Cleared'] || '') === v) return;
    Store.commit('Run of show checks: ' + plural(ids.length, 'cleared'), tx => tx.patch('Event Files', row['File Key'], { 'Checks Cleared': ids.length ? v : '' }));
    setTimeout(() => { const b = $('[data-fid="ros-checks"]') || $('[data-fid="ros-preview"]'); if (b) b.focus(); }, 0);  // bug-check: the cursor stays on the strip
  },
  rosPreview(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const ros = C.runOfShow(App.M, ev, { now: App.now() }), html = C.runOfShowHtml(ros, LOGO.rosImgs(ros), { preview: true });  // 2.112.2 (R-144): the Preview keeps "(template slot)"; Print drops it  // 2.111.0 (R-125 part 2): the logos
    // 2.83.1 (Fix now #5, GD-1): Media to load is named above the sheet, so nothing hides below the Preview's fold; the sheet grows to its full height.
    const load = (ros.media || []).map(m => m.name + (m.when ? ' (' + m.when + ')' : ''));
    // R-178 part 1 (3854, 3855): Print preview. Print also saves this version's PDF in Files when it isn't saved as it prints now; Save the PDF
    // without printing beside it (his note on 3854).
    const ro = App.readOnly(), chain = el.dataset.chain === '17', save = !ro && ros.rundown, saved = !save || C.rosPdfCurrent(App.M, ev, ros);
    UI.modal('<div class="modal-h"><div class="modal-t">Print preview: ' + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b">' + (load.length ? '<div class="muted" data-ros-load style="font-size:13px;margin:0 0 8px"><b>Media to load (' + load.length + '):</b> ' + esc(load.join(' · ')) + '</div>' : '') + '<div class="ros-frame-wrap"><iframe class="ros-frame" title="Run of show preview" data-ros-frame></iframe></div></div>' +
      // 2.94.0 (2349; DESIGN.md › Job chains, 17): from the chain (Media checks' Next), the window's main button is Next: Load the board.
      '<div class="modal-f" data-ros-pv><span class="grow muted" style="font-size:13px" data-ros-pv-say>' + esc(chain ? 'Then the game’s media: Next opens its Display tab.' : !save ? 'Look v2 · the same every time; only the data changes.' : saved ? 'This ' + ros.version + ' is saved in Files as it prints.' : 'Print also saves this ' + ros.version + ' as a PDF in Files.') + '</span>' +
        (save ? '<button class="btn" data-act="rosMake" data-event="' + esc(ev.key) + '" data-fid="ros-pv-save" title="Saves the PDF in Files without printing">Save the PDF without printing</button>' : '') +
        (chain ? '<button class="btn" data-act="rosPrintSave" data-event="' + esc(ev.key) + '" data-chain="17" data-fid="ros-pv-print">Print</button><button class="btn" data-act="closeModal">Close</button><button class="btn primary" data-act="chainBoard" data-event="' + esc(ev.key) + '" data-fid="chain17-board">Next: Load the display</button>' :
          '<button class="btn" data-act="closeModal">Close</button><button class="btn primary" data-act="rosPrintSave" data-event="' + esc(ev.key) + '" data-fid="ros-pv-print">Print</button>') + '</div>', { wide: true });
    const fr = $('#overlay [data-ros-frame]'); if (!fr) return;
    fr.onload = () => {
      try { fr.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); UI.closeModal(); } }); } catch (e) { /* not reachable */ }  // 2.39.1 bug-check: Esc closes it after a click in the page
      try { const h = fr.contentDocument.documentElement.scrollHeight; if (h > 0) fr.style.height = (h + 4) + 'px'; } catch (e) { /* keep the usual height */ }  // 2.83.1 (Fix now #5): one scroll, the window's
    };
    fr.srcdoc = html;
  },
  rosPrint(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const D = C.runOfShow(App.M, ev, { now: App.now() }); FILES.printHtml(C.runOfShowHtml(D, LOGO.rosImgs(D)));  // 2.111.0 (R-125 part 2): the logos
  },
  /** Make PDF (1122): the server draws it from the saved Sheet, so unsaved changes are saved first. */
  async rosMake(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    if (el.dataset.chain !== '17') UI.closeModal();  // R-178 part 1 (3854): from Print preview too (the chain's window keeps its Next)
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    await Act._nextGame({ event: ev.key, remake: true }, 'Making the PDF…');
  },
  async _nextGame(p, busy) {
    const wait = busy ? UI.toast(busy, '', 120000) : null;
    let r; try { r = await Api.nextGame(Object.assign({ year: App.viewYear }, p)); } catch (e) { r = { message: String(e.message || e), failed: true }; } finally { if (wait) wait.remove(); }
    if (r && r.db) { const dropped = Store.rebase(r.db, r.revision); App.rebuild(); UI.render(); if (dropped.length) UI.conflictDialog([], dropped); }
    if (r && r.message && (busy || r.copied || r.made && r.made.length)) UI.toast(r.message, r.failed ? 'err' : '', 10000);
    return r;
  }
});
/* 2.109.0 (R-124 part 2, decisions 2671–2673 and 2683–): Video aliases where you look. One window, two ways in:
 * - This file is… (a video or graphic row on Files; Media check 3, a file no row plays): which of the game's rows the file is, or a kind.
 * - Plays this file… (the run of show's "no media file" check; Media check 1): which of the game's files the row plays.
 * The words box is filled from the file's name (Core.aliasWordsFor); Remember for every game (on) saves a Video alias (Settings › Video Names,
 * one file per row, asking before replacing, 2670); off sets that game's own row's File (Core.rosRowsSetFile), copying the template first as
 * Edit rows does. A kind is always remembered. Opened from the checks window it replaces it and offers Back (DESIGN.md › Windows). */
const ALIASWIN = {
  open(o) {
    const M = App.M, ev = M.eventByKey[o.event]; if (!ev) return;
    const m = App.tmp.alias = { event: ev.key, mode: o.mode, fileKey: o.fileKey || '', row: o.row || '', back: o.back || '', pick: '', words: '', typed: false, remember: true };
    if (m.mode === 'file') {
      const f = C.mediaFiles(M, ev).find(x => x.key === m.fileKey); if (!f) { App.tmp.alias = null; return; }
      m.words = C.aliasWordsFor(f.name);
      const R = C.gameRundown(M, ev), po = R ? C.rosPlayOrder(M, ev, R.rd) : null, at = po && po.list.find(x => x.key === f.key);
      const seg = at && at.rows.length ? String((R.rd.rows[at.rows[0]] || {}).seg || '') : '';
      if (seg && C.aliasGameRows(M, ev).some(n => C.aliasRowKey(n) === C.aliasRowKey(seg))) m.pick = 'row:' + seg;  // where it plays now
    }
    // R-108 part 1 (3018): the Likely choice is marked and picked first when nothing else is (Where it plays… keeps where it plays now)
    m.likely = C.aliasLikely(M, ev, m.mode === 'file' ? { fileKey: m.fileKey } : { row: m.row });
    if (m.likely && !m.pick) { m.pick = m.likely.pick; if (m.mode === 'row') { const c = ALIASWIN.choice(m); if (c.file) m.words = C.aliasWordsFor(c.file.name); } }
    ALIASWIN.draw(true);
  },
  draw(first) {
    const m = App.tmp.alias, M = App.M, ev = m && M.eventByKey[m.event]; if (!ev) return;
    const ro = App.readOnly(), dis = ro ? ' disabled' : '';
    const lk = m.likely && m.likely.pick;  // R-108 part 1 (3018): Likely, with its reason
    const radio = (v, label, cls, sub) => '<label class="check alias-opt' + (cls ? ' ' + cls : '') + (v === lk ? ' alias-likely' : '') + '"><input type="radio" name="aliasPick" value="' + esc(v) + '" data-change="aliasPick" data-enter="aliasSave"' + (m.pick === v ? ' checked' : '') + dis + '><span>' + esc(label) + (v === lk ? ' <span class="tag outline" data-fid="alias-likely">Likely</span> <span class="hint">' + esc(m.likely.why) + '</span>' : sub ? ' <span class="hint">' + esc(sub) + '</span>' : '') + '</span></label>';
    let title, lead, list, none = '';
    if (m.mode === 'file') {
      const f = C.mediaFiles(M, ev).find(x => x.key === m.fileKey); if (!f) { UI.closeModal(); return; }
      const rows = C.aliasGameRows(M, ev);
      title = 'Where does this file play?'; lead = '<b>' + esc(f.name) + '</b>: pick its row on ' + esc(ev.name) + '’s run of show, then Save.';
      list = '<fieldset class="alias-set"><legend>It plays on this row (the yellow rows of the run of show)</legend>' + (rows.length ? rows.map(n => radio('row:' + n, n, 'roll')).join('') : '<div class="muted">This game’s run of show has no row that plays a video or graphic yet.</div>') + '</fieldset>' +
        '<fieldset class="alias-set"><legend>Or it is one of the game’s own videos (no row of its own)</legend>' + C.VIDEO_NAME_KINDS.map(([v, l]) => radio('kind:' + v, l)).join('') + '</fieldset>';
    } else {
      const files = C.aliasGameFiles(M, ev);
      title = 'Which file plays on ' + m.row + '?'; lead = 'The run of show row <b>' + esc(m.row) + '</b> has no file on ' + esc(ev.name) + ' yet: pick the file it plays, then Save.';
      list = files.length ? '<fieldset class="alias-set"><legend>This game’s videos and graphics</legend>' + files.map(f => radio('file:' + f.key, f.name, '', f.playsAs ? '' : 'no Plays as yet')).join('') + '</fieldset>' : '';
      if (!files.length) none = 'This game has no videos or graphics yet. Attach or import them on its Files tab, then come back.';
    }
    const kind = m.pick.indexOf('kind:') === 0, can = !ro && !none;
    // 5-second test round 1: the words say what they're for
    const words = '<label class="field alias-words"><span>Every game finds its file by these words from the name <span class="hint">Any order. Next year’s “2027-2028” file has them too.</span></span><input class="inp" data-fid="alias-words" data-change="aliasWords" maxlength="60" value="' + esc(m.words) + '" placeholder="Pick a file: its words fill in here" aria-label="Words from the file name"' + dis + (none ? ' disabled' : '') + '></label>';
    const tick = '<label class="check" title="' + esc(kind ? 'A kind is always remembered for every game' : 'Off: only this game’s run of show plays it there') + '"><input type="checkbox" data-fid="alias-remember" data-change="aliasRemember"' + (m.remember || kind ? ' checked' : '') + (kind || !can ? ' disabled' : '') + '>Remember for every game</label>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-alias-win="' + esc(m.mode) + '"><div>' + lead + '</div>' + (none ? '<div class="note">' + esc(none) + '</div>' : list + tick + words) +
      '<div class="muted" style="font-size:13px">Kept in Settings › Crews › Run of show › Video aliases.</div></div>' +
      '<div class="modal-f">' + (m.back ? '<button class="btn" data-act="aliasBack" data-fid="alias-back">Back</button>' : '') + '<span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="aliasSave" data-fid="alias-save"' + (can ? '' : ' disabled') + '>Save</button></div>', { sticky: true });  // bug-check: Esc asks once something was picked or typed
    if (first) { const el = $('#overlay input[name="aliasPick"]:checked') || $('#overlay input[name="aliasPick"]') || $('#overlay [data-fid="alias-save"]:not([disabled])') || $('#overlay [data-act="closeModal"].btn'); if (el) el.focus(); }
  },
  /** The window's choice as { file, row, kind } on this game. */
  choice(m) {
    const M = App.M, ev = M.eventByKey[m.event], files = ev ? C.mediaFiles(M, ev) : [];
    if (m.mode === 'file') {
      const f = files.find(x => x.key === m.fileKey);
      return { file: f, row: m.pick.indexOf('row:') === 0 ? m.pick.slice(4) : '', kind: m.pick.indexOf('kind:') === 0 ? m.pick.slice(5) : '' };
    }
    return { file: m.pick.indexOf('file:') === 0 ? files.find(x => x.key === m.pick.slice(5)) : null, row: m.row, kind: '' };
  }
};
Object.assign(Act, {
  aliasFile(el) { ALIASWIN.open({ mode: 'file', event: el.dataset.event, fileKey: el.dataset.key }); },
  aliasRow(el) { ALIASWIN.open({ mode: 'row', event: el.dataset.event, row: el.dataset.row, back: el.dataset.back || '' }); },
  aliasBack() { const m = App.tmp.alias; App.tmp.alias = null; if (m && m.back === 'rosChecks') Act.rosChecks({ dataset: { event: m.event } }); else UI.closeModal(); },
  aliasPick(el) {
    const m = App.tmp.alias; if (!m) return; m.pick = el.value;
    if (m.mode === 'row' && !m.typed) { const c = ALIASWIN.choice(m); if (c.file) m.words = C.aliasWordsFor(c.file.name); }
    UI._typed = true; ALIASWIN.draw(); const r = $('#overlay input[name="aliasPick"]:checked'); if (r) r.focus();
  },
  aliasWords(el) { const m = App.tmp.alias; if (!m) return; m.words = String(el.value || '').slice(0, 60); m.typed = true; UI._typed = true; },
  /** R-108 part 1 (3019): a Media check's Yes: its Likely remembered for every game (Video aliases), counted as the Likely being right. */
  async aliasYes(el) {
    if (App.readOnly()) return;
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const c = C.mediaChecks(App.M, ev, { now: App.now() }).find(x => x.id === el.dataset.check), x = c && C.aliasYesEntry(App.M, ev, c);
    if (!x) { UI.toast('That check has changed. Look again.', 'err'); return; }
    const put = C.aliasPut(C.videoNames(App.M.settings), x);
    if (put.list.length > C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names. Remove one in Settings › Crews › Run of show first.', 'err'); return; }
    if (put.replaced && !await UI.confirm(x.row + ' plays ' + put.replaced.words, 'One file per row. Play ' + x.words + ' there instead? ' + put.replaced.words + ' comes off Video aliases.', 'Play ' + x.words)) return;
    const what = x.kind ? x.words + ' is ' + (C.VIDEO_NAME_KINDS.find(k => k[0] === x.kind) || ['', x.kind])[1] : x.words + ' plays on ' + x.row;
    Act._vnSave(put.list, what, Act._aliasCount(c.likely.pick, c.likely.pick));
    UI.toast(x.kind ? '“' + x.words + '” is ' + (C.VIDEO_NAME_KINDS.find(k => k[0] === x.kind) || ['', x.kind])[1].toLowerCase() + ' on every game. Save to keep it.' : x.row + ' plays files with “' + x.words + '” on every game. Save to keep it.', '', 8000, { label: 'Undo' });
    if (el.dataset.back === 'rosChecks') Act.rosChecks({ dataset: { event: ev.key } });
  },
  aliasRemember(el) { const m = App.tmp.alias; if (!m) return; m.remember = !!el.checked; UI._typed = true; },
  async aliasSave() {
    const m = App.tmp.alias; if (!m || App.readOnly()) return;
    const w = $('#overlay [data-fid="alias-words"]'); if (w) m.words = String(w.value || '').trim().slice(0, 60);
    const ev = App.M.eventByKey[m.event], c = ALIASWIN.choice(m); if (!ev) return;
    if (!c.file || (!c.row && !c.kind)) { UI.toast(m.mode === 'file' ? 'Pick the row it plays on, or what it is.' : 'Pick the file it plays.', 'err'); return; }
    if (!c.kind && !m.remember) {  // 2667: this game only
      App.tmp.alias = null; UI.closeModal();
      const R = C.eventRundown(App.M, ev), U = R ? null : C.usualRundown(App.M, ev);
      const rows = R ? R.rd.rows : U ? C.usualRos(App.M.settings, U.school) : [];
      Act._rosOwn(ev, C.rosRowsSetFile(rows, c.row, c.file.name).map(C.rosEditRow), null, c.row + ' plays ' + c.file.name + ': ' + ev.name, Act._aliasCount(m.likely && m.likely.pick, m.pick));
      return;
    }
    if (!String(m.words).replace(/[^a-z0-9]+/gi, '')) { UI.toast('Type the words from the file name first.', 'err'); return; }
    const put = C.aliasPut(C.videoNames(App.M.settings), c.kind ? { words: m.words, kind: c.kind } : { words: m.words, row: c.row });
    if (put.list.length > C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names. Remove one in Settings › Crews › Run of show first.', 'err'); return; }
    App.tmp.alias = null;
    if (put.replaced && !await UI.confirm(c.row + ' plays ' + put.replaced.words, 'One file per row. Play ' + m.words + ' there instead? ' + put.replaced.words + ' comes off Video aliases.', 'Play ' + m.words)) return;
    UI.closeModal();
    Act._vnSave(put.list, (c.kind ? m.words + ' is ' + (C.VIDEO_NAME_KINDS.find(k => k[0] === c.kind) || ['', c.kind])[1] : m.words + ' plays on ' + c.row), Act._aliasCount(m.likely && m.likely.pick, m.pick));
    UI.toast(c.kind ? '“' + m.words + '” is ' + (C.VIDEO_NAME_KINDS.find(k => k[0] === c.kind) || ['', c.kind])[1].toLowerCase() + ' on every game. Save to keep it.' : c.row + ' plays files with “' + m.words + '” on every game. Save to keep it.', '', 8000);
  }
});
['aliasSave', 'aliasPick', 'aliasWords', 'aliasRemember', 'aliasYes'].forEach(a => EDIT_ACTS.add(a));

['efMedia', 'efWhenPick', 'efWhenSet', 'efWhenMore', 'efWhenType', 'efAdCopySave', 'efMailGo', 'efMailFile', 'efMailPick', 'efCopyCut', 'efCopyFull', 'efRundownFile', 'efRundownAdd', 'rosChecksSave', 'rosMake'].forEach(a => EDIT_ACTS.add(a));

/* 2.39.0 (decision 1118): after a save that changed the next game's media or rundown, its run of show PDF catches up (quietly, once the saves
 * stop; Q-027 part 1a: nothing is copied to Next game any more). */
App.afterSave.push(changes => {
  if (Api.demo) return;
  const next = C.nextGameEvent(App.M, App.M.now); if (!next) return;
  const hit = changes.some(c => c.table === 'Event Files' && ((c.after && (c.after['Event Key'] === next.key || c.after.Kind === 'Media')) || (c.before && c.before['Event Key'] === next.key)));
  if (!hit) return;
  clearTimeout(FILES._nextT); FILES._nextT = setTimeout(() => { if (!Store.pending.size) WAIT.quiet(() => Act._nextGame({}, '')).catch(() => {}); }, 15000);
});
