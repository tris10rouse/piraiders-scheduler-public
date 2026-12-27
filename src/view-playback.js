/* PiRaiders Scheduler — Playback Systems (Q-074; his Dec 3 approval of the mockup "Playback Systems and Library › By event").
 * A place of its own in ☰ (face pbs, tab e-pbs). Venues as bubbles; a click opens one and its playback systems grow out on curved lines,
 * left to right (Sample district Stadium's line shades between its schools' colours: from the Schools' data, never the palette). A system unfolds
 * below: its health (the machine rows' rules, Core.playbackHealth), Pair… or Pair again… (the same window as Settings › General › Playback
 * Systems: MACH's machPair), its game days (coming, then past), what is on it for coming games, and a drop box "for which game". A game opens
 * with the venue's systems across the top and their media: drag between them. The media list on the right (Find, kinds, Not on a game,
 * Only <the picked bubble>); press media, then press where it goes, as well as drag. A card beside the pointer says what a drop would do
 * (Core.playbackDropWords: "Already here · nothing will change" for a repeat). Drops use By event's rule (Core.byEventDrop) and its save
 * (BYEV.save), so both screens place media the same way. Animations play once per open of a venue (App.tmp.pbs.anim), never on a redraw.
 * Q-150 (his Dec 11 design): this screen is the Media Organizer's Sort by playback (tab e-byevent, App.ui.byevSort 'playback'), drawn inside
 * that page by PBS.page(); an old link to e-pbs lands there. Ready to play here lists each media once with its season dots. */
const PBS = {
  /** Q-150: this screen is showing (the Media Organizer on Sort by playback). */
  on() { return App.ui.tab === 'e-byevent' && typeof BYEV !== 'undefined' && BYEV.sort() === 'playback'; },
  st() { return App.tmp.pbs || (App.tmp.pbs = { sel: '', q: '', kind: 'all', off: false, only: false, drag: '', anim: '', forGame: {} }); },
  KIND_ICON: { 'NDI Playback Engine': 'engine', 'Daktronics Playback': 'screen', Switcher: 'switcher', Replay: 'replay' },
  STATE_WORD: { ok: 'OK', warn: 'Needs a look', bad: 'Problem', off: 'Not running', wait: 'Reading' },
  venues() { return C.playbackVenues(App.M); },
  venue(k) { return PBS.venues().find(v => v.key === k) || null; },
  sys(k) { const b = App.M.boardByKey[k]; return b && b.active && C.boardIsMachine(b) ? b : null; },
  health(b) { const L = MACH.list(); return C.playbackHealth(App.M, b, L, App.now(), L && App.tmp.machines && App.tmp.machines.error); },
  /** The health line as the mockup writes it: "Courier online · 5 ready" (the media on it for coming games), or the line alone. */
  line(b, h) {
    if (h.state === 'off' || h.state === 'wait') return h.line;
    const n = C.playbackGameDays(App.M, b.key).coming.reduce((a, g) => a + g.media.length, 0);
    return h.line + ' · ' + n + ' ready';
  },
  dot(state) { return '<span class="pbs-dot ' + esc(state) + '" aria-hidden="true"></span>'; },
  /** A venue's line colours: its home schools' first colours (two schools shade from one to the other); none: the accent. */
  colours(v) { const L = v.schools.map(n => { const s = C.schoolFor(App.M, n); return s && s.primary; }).filter(Boolean); return L.slice(0, 2); },
  venueIcon(v) { return /stadium|field|bowl/i.test(v.name) ? 'stadium' : 'arena'; },
  /** The bubble the Only filter follows: the open game, else the open system, else the open venue. */
  bubble() {
    const u = App.ui, g = u.pbsGame && App.M.eventByKey[u.pbsGame], b = u.pbsSys && PBS.sys(u.pbsSys), v = u.pbsVenue && PBS.venue(u.pbsVenue);
    if (g) return { name: g.name, pick: { game: g.key } };
    if (b) return { name: b.name, pick: { sys: b.key } };
    if (v) return { name: v.name, pick: { venue: v.key } };
    return null;
  },
  /** The venue's colours as the bubble's style: one school's colour, or two split around the ring (the mockup's stadium). */
  look(v) { const c = v ? PBS.colours(v) : []; return c.length ? ';--c:' + esc(c[0]) + (c[1] ? ';--c1:' + esc(c[1]) + ';--c2:' + esc(c[0]) : '') : ''; },
  venueBubble(v, on, i) {
    const dots = v.systems.map(b => PBS.dot(PBS.health(b).state)).join('');
    return '<button class="pbs-b' + (on ? ' on' : '') + '" data-act="pbsVenue" data-k="' + esc(v.key) + '" data-pbs-venue="' + esc(v.key) + '" aria-pressed="' + on + '" aria-expanded="' + on + '" data-fid="pbs-v-' + esc(v.key) + '" style="--i:' + i + PBS.look(v) + '">' +
      '<span class="pbs-c" aria-hidden="true">' + icon(PBS.venueIcon(v)) + '</span><span class="pbs-l">' + esc(v.name) + '</span>' +
      '<span class="pbs-s">' + esc(plural(v.systems.length, 'playback system')) + '</span><span class="pbs-dots" aria-hidden="true">' + dots + '</span></button>';
  },
  sysBubble(b, on, i, enter, v) {
    const h = PBS.health(b), k = C.boardKindOf(b.kind);
    return '<button class="pbs-b pbs-sb' + (on ? ' on' : '') + (enter ? ' enter' : '') + '" data-act="pbsSys" data-k="' + esc(b.key) + '" data-pbs-sys="' + esc(b.key) + '"' + (App.readOnly() ? '' : ' data-pbs-drop="pick|' + esc(b.key) + '"') +
      ' aria-pressed="' + on + '" data-fid="pbs-s-' + esc(b.key) + '" style="--i:' + i + PBS.look(v) + '">' +
      '<span class="pbs-c" aria-hidden="true">' + icon(PBS.KIND_ICON[k] || 'screen') + '</span><span class="pbs-l">' + esc(k) + '</span><span class="pbs-s">' + esc(b.name) + '</span>' +
      '<span class="pbs-h" data-pbs-health="' + esc(b.key) + '">' + PBS.dot(h.state) + '<span class="sr">' + esc(PBS.STATE_WORD[h.state] || '') + ': </span>' + esc(PBS.line(b, h)) + '</span></button>';
  },
  /** ' unfold' on the panel just opened (once: after() clears it and brings the panel into view), never on a redraw. */
  unfold(k) { return PBS.st().unfold === k && UI.inputKind !== 'key' ? ' unfold' : ''; },  // by a key it is just there (§ 9)
  /** The tree: the venues, then the open venue's systems, and the lines between (drawn by after(), which measures them). */
  tree(V) {
    const u = App.ui, s = PBS.st(), open = V.find(v => v.key === u.pbsVenue), anim = !!open && s.anim === open.key;
    let html = '<div class="pbs-tree" data-pbs-tree><svg class="pbs-wires" data-pbs-wires aria-hidden="true"></svg>' +
      '<div class="pbs-row" role="group" aria-label="Venues">' + V.map((v, i) => PBS.venueBubble(v, v === open, i)).join('') + '</div>';
    if (open) html += '<div class="pbs-row pbs-sysrow" role="group" aria-label="' + esc(open.name + ': playback systems') + '">' + open.systems.map((b, i) => PBS.sysBubble(b, u.pbsSys === b.key, i, anim, open)).join('') + '</div>';
    return html + '</div>';
  },
  /** One piece of media on a game's system (or resting on the game): draggable, − takes it off that system. */
  item(x, ev, sys, sysName) {
    const ro = App.readOnly();
    const rm = sys && !ro ? '<button class="icon-btn sm" data-act="pbsOff" data-event="' + esc(ev) + '" data-key="' + esc(x.key) + '" data-sys="' + esc(sys) + '" aria-label="' + esc('Remove ' + x.label + ' from ' + sysName) + '" title="' + esc('Remove from ' + sysName + ' (it stays on the game)') + '" data-fid="pbs-off-' + esc(sys) + '-' + esc(x.key) + '">−</button>' : '';
    return '<li class="byev-f" draggable="' + !ro + '" data-pbs-media="' + esc(x.id) + '" data-pbs-item="' + esc(x.key) + '"><span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(x)) + '">' + icon(BYEV.ico(x), 'ico-sm') + '</span>' +
      '<span class="byev-fn"><b' + MEDIAGO.attr(x.id) + '>' + esc(x.label) + '</b><span>' + esc(BYEV.word(x) + (x.n > 1 ? ' · ' + plural(x.n, 'picture') : '') + (x.rule ? ' · Every ' + x.rule.name + ' game' : '') + STAY.word(x)) + '</span>' + OUTS.pick(x, sys, sysName, ev) + '</span>' + rm + '</li>';
  },
  zone(zone, words, extra) { return '<button class="byev-dz" data-act="pbsPlace" data-zone="' + esc(zone) + '" data-pbs-drop="' + esc(zone) + '" data-fid="pbs-dz-' + esc(zone.replace(/\|/g, '-')) + '"' + (extra || '') + '>' + esc(words) + '</button>'; },
  /** A system unfolded: its head (kind, name, venue, health, Pair…), its game days and what is on it for the coming games, and its drop box. */
  sysPanel(b) {
    const ro = App.readOnly(), h = PBS.health(b), k = C.boardKindOf(b.kind), D = C.playbackGameDays(App.M, b.key), hide = !!App.ui.pbsHide, s = PBS.st();
    const v = PBS.venues().find(x => x.systems.indexOf(b) >= 0), m = C.boardIsMachine(b) && MACH.list() ? MACH.onRow(b.key) : null;
    const pair = C.boardIsMachine(b) && !ro ? '<button class="btn sm" data-act="machPair" data-key="' + esc(b.key) + '" data-fid="pbs-pair">' + (m && m.paired ? 'Pair again…' : 'Pair…') + '</button>' : '';
    const row = g => '<li class="pbs-gd" data-pbs-gd="' + esc(g.key) + '"><span class="byev-fn"><b>' + esc(g.name) + '</b><span>' + esc(C.fmtDate(g.date) + ' · ' + (g.media.length ? g.media.map(x => x.label).join(', ') : 'nothing yet')) + '</span></span>' +
      '<button class="btn xs" data-act="pbsGame" data-event="' + esc(g.key) + '" data-fid="pbs-open-' + esc(g.key) + '">Open</button></li>';
    const days = (D.coming.length ? '<h4 class="pbs-when">Coming</h4><ul class="pbs-gl">' + D.coming.map(row).join('') + '</ul>' : '<p class="muted">No coming games here.</p>') +
      (!hide && D.past.length ? '<details class="pbs-past" data-pbs-past' + (App.ui.pbsPastOpen ? ' open' : '') + '><summary class="pbs-when" data-fid="pbs-past">Past · ' + D.past.length + '</summary>' +  // Q-094: folded at first; App.ui keeps his choice (the toggle listener below)
        '<ul class="pbs-gl">' + D.past.map(row).join('') + '</ul></details>' : '');
    const ready = C.playbackReady(App.M, b.key, D);  // Q-150: each media once, with its season dots
    const forKey = D.coming.some(g => g.key === s.forGame[b.key]) ? s.forGame[b.key] : (D.coming[0] || {}).key || '';
    const box = ro || !D.coming.length ? '' : '<div class="pbs-drop">' + PBS.zone('pick|' + b.key, 'Drop here to load on ' + b.name) +
      '<label class="ds-2 pbs-for">For which game <select class="sel sm" data-change="pbsFor" data-key="' + esc(b.key) + '" data-fid="pbs-for" aria-label="For which game">' +
      D.coming.map(g => opt(g.key, C.fmtDate(g.date) + ' · ' + g.name, forKey)).join('') + '</select></label></div>';
    return '<section class="panel pbs-panel' + PBS.unfold('sys:' + b.key) + '" data-pbs-panel="' + esc(b.key) + '" aria-label="' + esc(b.name) + '"><div class="panel-b stack" style="gap:16px">' +
      '<div class="row" style="gap:8px;align-items:center"><span class="muted ds-2">' + esc((v ? v.name + ' / ' : '') + b.name) + '</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="pbsClose" data-fid="pbs-close">Close</button></div>' +
      '<div class="pbs-head"><span class="pbs-c lg" aria-hidden="true" style="' + esc(PBS.look(v).slice(1)) + '">' + icon(PBS.KIND_ICON[k] || 'screen') + '</span>' +  // the mockup's centred head
      '<h2 class="pbs-title">' + esc(k) + '</h2><span class="muted ds-2">' + esc(b.name + (v ? ' · ' + v.name : '')) + '</span>' +
      '<span class="pbs-h" data-pbs-panel-health>' + PBS.dot(h.state) + '<span class="sr">' + esc(PBS.STATE_WORD[h.state] || '') + ': </span>' + esc(PBS.line(b, h)) + '</span>' + pair + '</div>' +
      '<div class="pbs-cols"><div class="stack" style="gap:8px"><h3 class="byev-h3">Game days</h3>' + days + '</div>' +
      '<div class="stack" style="gap:8px"><h3 class="byev-h3">Ready to play here</h3>' + (ready.length ? '<ul class="byev-fl" data-pbs-ready>' + ready.map(r =>
        '<li class="byev-f" data-pbs-ready-row="' + esc(r.id) + '"><span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(r)) + '">' + icon(BYEV.ico(r), 'ico-sm') + '</span><span class="byev-fn"><b' + MEDIAGO.attr(r.id) + '>' + esc(r.label) + '</b>' +
        '<span class="pbs-season"><span class="lib-strip" data-pbs-dots role="img" aria-label="' + esc('Plays on ' + r.on + ' of ' + plural(r.of, 'coming game') + ' here') + '">' + r.dots.map(d => '<span class="lib-dot' + (d.on ? ' on' : '') + '" data-dot="' + esc(d.key) + '"' + (d.color ? ' style="--dc:' + esc(d.color) + '"' : '') + ' title="' + esc(C.fmtDate(d.date, { weekday: false }) + ' · ' + d.name + (d.on ? '' : ' (not on it)')) + '"></span>').join('') + '</span>' +
        '<span data-pbs-ready-n>' + esc('on ' + r.on + ' of ' + plural(r.of, 'coming game')) + '</span></span></span></li>').join('') + '</ul>'
        : '<p class="muted">Nothing yet.</p>') + box + '</div></div>' + PBS.parts(b) + '</div></section>';
  },
  /** Q-172 step 1 (his Dec 19 answer: Library › Board retires into the Media Router): under a system with a courier, its Health check (what
   * the machine has, scoreboard by scoreboard; Check now) and the Logos of each scoreboard it serves (the ticks and Download for the board),
   * drawn by BOARD.healthMachine and BOARD.logos. A Switcher or Replay has neither: its courier copies what is on it, with no logos or Daktronics buttons. */
  parts(b) {
    if (!C.boardHasCourier(b)) return '';
    return '<div class="stack pbs-parts" style="gap:24px">' + PBS.load(b.key) + PBS.healthPart(b) + PBS.logos(C.playbackScoreboards(App.M, b.key)) + '</div>';
  },
  /** One machine's Health check with Check now. named: with its name (Other scoreboards and machines). */
  healthPart(b, named) {
    const busy = !!App.tmp.healthChecking;
    return '<div class="stack pbs-part" style="gap:8px" data-pbs-check="' + esc(b.key) + '"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h3 class="byev-h3">Health check</h3>' +
      '<span class="muted ds-2">What this machine has</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="bdHealthCheck" data-fid="pbs-health-check' + (named ? '-' + esc(b.key) : '') + '"' + (busy ? ' disabled' : '') + ' title="Reads what the machines sent just now (the app reads them every 10 minutes by itself)">' + icon('refresh', 'ico-sm') + (busy ? 'Checking…' : 'Check now') + '</button></div>' +
      BOARD.healthErr(App.tmp.machines) + BOARD.healthMachine(b, BOARD.healthInUse(MACH.list()), { bare: !named }) + '</div>';
  },
  logos(boards) { return boards.filter(b => C.boardLogos(App.M, b.key).rows.length).map(b => BOARD.logos(b)).join(''); },
  ldBtn(act, attrs, fid, ico, words, title) { return '<button class="btn xs" data-act="' + act + '"' + attrs + ' data-fid="' + esc(fid) + '" title="' + esc(title) + '">' + icon(ico, 'ico-sm') + words + '</button>'; },
  /** One To load row: a sport's set or a game: what is left, its buttons, then its ticks or (opened) its cards. */
  ldRow(o) {
    const ro = App.readOnly(), sent = C.buttonMailSent(App.M.db, o.id, App.M.year);
    return '<li class="pbs-ld" data-pbs-load-row="' + esc(o.id) + '"><div class="row pbs-ld-h"><b>' + esc(o.name) + '</b><span class="muted ds-2">' + esc(o.sub) + '</span>' + o.chip + '<span class="grow"></span>' +
      (ro || !o.left ? '' : PBS.ldBtn(o.markAct || 'pbsLoadMark', o.mark, o.fid + '-mark', 'check', 'Mark loaded', 'Ticks all of it that has a file (one Undo)')) +
      (ro || !o.zip ? '' : PBS.ldBtn('bdZip', o.target, o.fid + '-zip', 'down', 'Download', 'One zip of the files, named in play order')) +
      (ro || !o.mail ? '' : PBS.ldBtn('bmOpen', o.target, o.fid + '-mail', 'mail', BOARD.mailWord(o.board), 'Opens the email to whoever plays the media. Nothing goes until you press Send.')) + o.open + '</div>' +
      (o.edit || (o.ticks ? '<div class="row pbs-ld-t">' + o.ticks + '</div>' : '')) + (sent ? '<div class="muted ds-2">Emailed ' + esc(C.fmtStamp(sent.at)) + ' to ' + esc(sent.to) + '</div>' : '') + '</li>';
  },
  ldTick(act, attrs, fid, on, label, note) { return '<label class="check"><input type="checkbox" data-change="' + act + '"' + attrs + ' data-fid="' + esc(fid) + '"' + (on ? ' checked' : '') + (App.readOnly() ? ' disabled' : '') + '>' + esc(label) + (note ? ' ' + tag(note, 'warn') : '') + '</label>'; },
  /** A sport's set (x: a boardSports entry). sys: the playback system it is under, '' for none; done: its season is over (Finished seasons). */
  ldSet(x, sys, done) {
    const M = App.M, late = !done && x.left && x.due, on = sys ? ' data-system="' + esc(sys) + '"' : '';
    const add = App.readOnly() ? '' : '<button class="btn xs" data-act="bdSetAdd" data-sport="' + esc(x.id) + '" data-fid="' + esc('pbs-ld-' + x.id + '-add') + '" title="' + esc('A graphic or video loaded once and played at every ' + x.sport + ' home game at ' + x.board.name) + '">' + icon('plus', 'ico-sm') + 'Add to the set…</button>';
    return PBS.ldRow({ id: x.id, name: x.sport + '’s set', board: x.board, fid: 'pbs-ld-' + x.id, left: x.left,
      sub: (done ? x.board.name + ' · ' : '') + (x.set.length ? x.loaded + ' of ' + x.set.length + ' loaded' + (done ? '' : ' · all season') + (late ? ' · load by ' + C.fmtDate(x.due) : '') : 'No media in it yet'),
      chip: late && x.due < M.now.slice(0, 10) ? tag('Overdue', 'bad') : '', zip: x.set.some(y => y.driveId), mail: x.set.length && !x.left,
      markAct: done ? 'bdSetLoaded' : '', mark: ' data-sys="' + esc(sys) + '" data-board="' + esc(x.board.key) + '" data-sport="' + esc(x.id) + '"', target: ' data-sport="' + esc(x.id) + '"' + on,
      open: !x.set.length ? add : PBS.openBtn(x.id, 'the set'),
      edit: x.set.length && PBS.st().setOpen === x.id ? PBS.setEdit(x, add) : '',
      ticks: x.set.map(y => PBS.ldTick('bdSeasonLoaded', ' data-key="' + esc(y.key) + '"', 'pbs-ld-' + x.id + '-' + y.key, y.loadedFor === M.year, y.label, !y.url && !y.driveId ? 'No file yet' : C.boardSetUpdated(M, y) ? 'Reload it' : '')).join('') });
  },
  /** A coming game or event with media of its own (x: a playbackLoad games entry). The game open above has its media there, not here too. */
  ldGame(x, board, sys) {
    const above = App.ui.pbsGame === x.ev.key, bd = sys ? x.work.board : C.boardWork(App.M, x.ev).board, on = sys ? ' data-system="' + esc(sys) + '"' : '';  // no system: the email and the zip go by the scoreboard picked on it
    return PBS.ldRow({ id: x.ev.key, name: x.ev.name, board: x.work.board, fid: 'pbs-ld-' + x.ev.key, left: !x.work.ticked && x.work.left,
      sub: C.fmtDate(x.ev.date) + (x.work.other && x.work.dak ? ' · ' + x.work.other + ' more on other systems' : ''), chip: BOARD.chip(x.status, x.work.fix),
      zip: C.boardTakesSize(bd) && x.work.buttons.some(y => y.files.some(f => f.driveId || f.row['Drive ID'])), mail: bd && x.work.dak && x.work.loaded,
      mark: ' data-sys="' + esc(sys) + '" data-board="' + esc(board.key) + '" data-event="' + esc(x.ev.key) + '"', target: ' data-event="' + esc(x.ev.key) + '"' + on,
      open: above ? '<span class="muted ds-2">Open above</span>' : (x.work.own ? PBS.openBtn(x.ev.key, 'the media') : PBS.addBtn(x.ev)) +
        '<button class="linkish" data-act="' + (x.ev.boardOnly || !sys ? 'pbsGame' : 'openEvent" data-etab="board') + '" data-event="' + esc(x.ev.key) + '" data-fid="pbs-ld-' + esc(x.ev.key) + '-event">Open ›</button>',
      edit: !above && x.work.own && PBS.st().setOpen === x.ev.key ? PBS.gameEdit(x.ev, sys) : '',
      ticks: x.work.buttons.map(y => PBS.ldTick('bdOnBoard', ' data-keys="' + esc(y.keys.join(',')) + '"', 'pbs-ld-' + x.ev.key + '-' + y.key, y.onBoard, y.label, !y.files.every(f => f.url || f.driveId) ? 'No file yet' : y.updated ? 'Reload it' : '')).join('') });
  },
  /** Q-172 step 2: To load: per scoreboard this system loads (Core.playbackLoad: Daktronics first, an Engine only where no Daktronics covers the
   * board), the sport sets and the coming games with media of their own. sys: its key; '' (step 5): the scoreboards no playback system loads. */
  load(sys, B) {
    const M = App.M, ro = App.readOnly(), more = PBS.st().loadAll || {};
    return C.playbackLoad(M, sys, B).map(g => {
      const p = C.playbackLoadMark(M, sys, g.board.key), all = !!more[g.board.key], games = all ? g.games : g.games.slice(0, PBS.LOAD_GAMES), rest = g.games.length - games.length;
      return '<div class="stack pbs-part" style="gap:8px" data-pbs-load="' + esc(g.board.key) + '"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h3 class="byev-h3">To load</h3><span class="muted ds-2">' +
        esc(g.board.name + (sys ? '' : ' · no playback system, load by hand') + ' · ' + (p.n ? p.n + ' to load' : p.noFile ? 'nothing to mark' : 'all loaded') + (p.noFile ? ' · ' + p.noFile + ' with no file yet' : '')) + '</span><span class="grow"></span>' +
        (ro || !p.n ? '' : '<button class="btn sm" data-act="pbsLoadMark" data-sys="' + esc(sys) + '" data-board="' + esc(g.board.key) + '" data-fid="pbs-ld-all-' + esc(g.board.key) + '" title="Every sport set and every coming game below, all at once (one Undo)">' + icon('check', 'ico-sm') + 'Mark all ' + p.n + ' loaded</button>') + '</div>' +
        (g.sets.length ? '<h4 class="pbs-when">Sport sets</h4><ul class="pbs-gl">' + g.sets.map(x => PBS.ldSet(x, sys)).join('') + '</ul>' : '') +
        '<h4 class="pbs-when">Upcoming games</h4>' + (g.games.length ? '<ul class="pbs-gl">' + games.map(x => PBS.ldGame(x, g.board, sys)).join('') + '</ul>' : '<p class="muted">No coming game has media of its own.</p>') +
        (rest > 0 || all && g.games.length > PBS.LOAD_GAMES ? '<div><button class="linkish" data-act="pbsLoadMore" data-board="' + esc(g.board.key) + '" aria-expanded="' + all + '" data-fid="pbs-ld-more-' + esc(g.board.key) + '">' + (all ? 'Show fewer games' : 'Show ' + plural(rest, 'more game')) + '</button></div>' : '') +
        (g.setOnly ? '<p class="muted ds-2">' + esc(plural(g.setOnly, 'coming game')) + (g.setOnly === 1 ? ' plays' : ' play') + ' only the season’s media.</p>' : '') + '</div>';
    }).join('');
  },
  LOAD_GAMES: 8,
  /** Q-172 step 3: a sport's set opened in its To load row, one at a time: BOARD's cards (the file and its check, Loaded, and …:
   * Rename, File it plays, Replace, Season dates, School, Remove), then Add to the set…. A piece other sports share says so. */
  setEdit(x, add) {
    const B = C.boardSports(App.M);
    return '<div class="stack bd-btns" style="gap:8px" data-pbs-set="' + esc(x.id) + '">' + x.set.map(b => {
      const also = C.boardSetSports(App.M, b.key, B).filter(y => y.id !== x.id).map(y => y.sport);
      return BOARD.setCard(b) + (also.length ? '<div class="muted ds-2" data-pbs-shared="' + esc(b.key) + '">' + esc(b.label + ' is shared with ' + also.join(', ') + ': a change here changes it there too.') + '</div>' : '');
    }).join('') + (add ? '<div>' + add + '</div>' : '') + '</div>';
  },
  /** Opens or closes a set's or a game's media in place, one at a time (st().setOpen: the sport's id or the event's key). */
  openBtn(id, what) {
    const on = PBS.st().setOpen === id;
    return '<button class="linkish" data-act="pbsSetOpen" data-id="' + esc(id) + '" aria-expanded="' + on + '" data-fid="pbs-ld-' + esc(id) + '-open">' + (on ? 'Close ' : App.readOnly() ? 'Show ' : 'Edit ') + what + '</button>';
  },
  addBtn(ev) { return App.readOnly() ? '' : '<button class="btn xs" data-act="bdAddBtn" data-event="' + esc(ev.key) + '" data-fid="' + esc('pbs-ld-' + ev.key + '-add') + '" title="' + esc('A graphic, video or slideshow for ' + ev.name + ' only') + '">' + icon('plus', 'ico-sm') + 'Add media…</button>'; },
  /** Q-172 step 4: a game's own media opened in its To load row or on the game: BOARD's cards (Loaded, Fit to the board…, Slides to
   * pictures…, and …: Rename, Add pictures, Download, Open, Remove), then Add media…. sys: the system it is under; a piece it doesn't load says so. */
  gameEdit(ev, sys) {
    const M = App.M, w = C.boardWorkSized(M, ev), here = sys && C.playbackLoadWork(M, ev, sys), name = k => (M.boardByKey[k] || {}).name || k;
    const away = b => {
      if (!here || b.slideshow || here.buttons.some(x => x.key === b.key)) return '';
      const on = C.mediaPlaysOn(M, ev, b).keys.map(name);
      return '<div class="muted ds-2" data-pbs-away="' + esc(b.key) + '">' + esc(b.label + (on.length ? ' plays on ' + on.join(', ') + ', not here.' : ' is on this game, not playing.')) + '</div>';
    };
    const add = PBS.addBtn(ev);
    return '<div class="stack bd-btns" style="gap:8px" data-pbs-set="' + esc(ev.key) + '">' + w.buttons.map(b => BOARD.card(ev, w, b, { system: sys }) + away(b)).join('') + (add ? '<div>' + add + '</div>' : '') + '</div>';
  },
  /** Q-172 step 4: the game's own media, under its systems: how many, its scoreboard, Mark all loaded, Download, the email, Edit the media, Add
   * media…, then (step 5) its opponent's logo, what a group and the season put on it, and who sends its graphics. */
  gameMedia(ev) {
    const M = App.M, w = C.boardWork(M, ev), n = w.buttons.length, open = n && PBS.st().setOpen === ev.key, by = C.boardLoadBy(M, ev);
    const due = n && w.dak && !w.loaded && by && !ev.cancelled && ev.date >= M.now.slice(0, 10) ? ' · load by ' + C.fmtDate(by) : '';
    const pick = '<label class="ds-2 pbs-for">Playback system ' + BOARD.boardPick(ev.boardKey, 'data-change="bdBoard" data-event="' + esc(ev.key) + '" data-fid="pbs-board" aria-label="Playback system"' + (App.readOnly() ? ' disabled' : '')) + '</label>';
    return '<div class="stack pbs-part" style="gap:8px" data-pbs-own="' + esc(ev.key) + '"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><h3 class="byev-h3">This ' + (ev.boardOnly ? 'event' : 'game') + '’s own media</h3><span class="muted ds-2">' +
      esc(!n ? 'None yet' : plural(n, 'piece') + (w.dak ? ' · ' + (w.loaded ? w.dak : w.dak - w.left) + ' of ' + w.dak + ' loaded' : '') + due) + '</span><span class="grow"></span>' + pick + BOARD.tools(ev, w) + (n ? PBS.openBtn(ev.key, 'the media') : '') + (open ? '' : PBS.addBtn(ev)) +
      (!n && ev.boardKey && !ev.boardOnly ? BOARD.noWork(ev) : '') + '</div>' +
      (n ? '' : BUSUAL.line(ev)) + (open ? PBS.gameEdit(ev, '') : '') + BOARD.logoLine(ev) + BOARD.ruled(ev, C.boardRuleMedia(M, ev)) + BOARD.season(ev, w) + BOARD.contact(ev) + '</div>';
  },
  /** Q-172 step 5: what no venue above has: a machine at no venue (all its parts), and each scoreboard with no playback system (To load, by
   * hand) or whose logos no system gets. '' when there is none. */
  apart(B) {
    const A = C.playbackApart(App.M);
    const html = PBS.load('', B) + PBS.logos(A.boards) + A.systems.map(b => PBS.load(b.key, B) + PBS.healthPart(b, true) + PBS.logos(C.playbackScoreboards(App.M, b.key))).join('');
    return !html ? '' : '<section class="panel" data-pbs-apart><div class="panel-b stack" style="gap:24px"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">Other displays and machines</h2><span class="muted ds-2">Not under any venue’s playback systems above</span></div>' + html + '</div></section>';
  },
  /** Q-172 step 5: every game and event with board work or a sport's set, at any venue (its scoreboard and Loaded change in place), then the sets
   * of the finished seasons. Both are drawn only once opened (App.ui.pbsAll, pbsDone). */
  everything(B) {
    const u = App.ui, waits = [B.toLoad ? plural(B.toLoad, 'sport') : '', B.otherWait ? plural(B.otherWait, 'event') : ''].filter(Boolean);
    if (!B.all.length && !B.other.length) return '';
    const head = (k, title, sub, find) => '<div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">' + title + '</h2><span class="muted ds-2">' + esc(sub) + '</span><span class="grow"></span>' + (u[k] ? find : '') +
      '<button class="btn sm" data-act="pbsShow" data-k="' + k + '" aria-expanded="' + !!u[k] + '" data-fid="pbs-show-' + k + '">' + (u[k] ? 'Hide' : 'Show') + '</button></div>';
    return '<section class="panel" data-pbs-all><div class="panel-b stack" style="gap:8px">' + head('pbsAll', 'All display work', waits.length ? waits.join(' and ') + ' to load' : 'Nothing left to load', FIND.box('board', 'a game or event')) + (u.pbsAll ? BOARD.grid(B, !!u.pbsHide) : '') + '</div></section>' +
      (B.done.length ? '<section class="panel" data-pbs-done><div class="panel-b stack" style="gap:8px">' + head('pbsDone', 'Finished seasons', plural(B.done.length, 'sport') + ' with no home game to come', '') + (u.pbsDone ? '<ul class="pbs-gl">' + B.done.map(x => PBS.ldSet(x, '', true)).join('') + '</ul>' : '') + '</div></section>' : '');
  },
  /** Q-172 step 5: where something Library › Board used to show is now, as UI.goTo's spec. w: { event } its game or event opened, { sport, button? }
   * a sport's set opened, { logos } a scoreboard's logos, { health } a machine at no venue, else All board work. */
  spec(w) {
    const M = App.M, s = PBS.st(), ui = { byevSort: 'playback', pbsSys: '', pbsGame: '' }, go = to => ({ tab: 'e-byevent', ui, to, focus: false }); w = w || {};
    const at = p => { if (p) { ui.pbsVenue = p.venue; ui.pbsSys = p.sys; } };
    const ev = w.event && M.eventByKey[w.event], set = w.sport && C.boardSportById(M, w.sport);
    if (ev) {
      const L = C.eventSystems(M, ev), v = PBS.venues().find(x => x.systems.some(b => L.indexOf(b) >= 0));
      ui.pbsGame = ev.key; ui.pbsVenue = v ? v.key : ''; s.setOpen = ev.key; if (C.playbackPast(ev, M.now)) ui.pbsHide = false;
      return go('[data-pbs-game="' + cssv(ev.key) + '"]');
    }
    if (set) {
      if (set.coming.length) at(C.playbackWhere(M, set.board.key, true)); else ui.pbsDone = true;
      s.setOpen = set.id; return go((w.button ? '[data-bd-set-btn="' + cssv(w.button) + '"]||' : '') + '[data-pbs-load-row="' + cssv(set.id) + '"]');
    }
    if (w.logos) { at(C.playbackWhere(M, w.logos)); return go('[data-pbs-logos="' + cssv(w.logos) + '"]'); }
    if (w.health) return go('[data-pbs-apart] [data-pbs-check]');
    ui.pbsAll = true; return go('[data-pbs-all]');
  },
  /** A link, a bookmark or a step of Back to Library › Board, by its old remembered keys (u: { boardKey, boardSport, boardGrid }). */
  fromBoard(u) {
    u = u || {}; const p = String(u.boardSport || '');
    return PBS.spec(u.boardGrid ? {} : u.boardKey ? { event: u.boardKey } : /^logos:/.test(p) ? { logos: p.slice(6) } : p === 'health' ? { health: true } : { sport: p });
  },
  /** Q-172 step 4: this school year's Unstaffed events, at any venue (one with no playback system shows nowhere else here): coming, then past
   * folded (hidden by Hide past games), and New unstaffed event. '' when there are none and no event type for one. */
  unstaffed(o) {  // o.events: drawn on Events (its Unstaffed events button), where Open goes to the event in the Media Router and nothing is hidden
    const M = App.M, ro = App.readOnly(), U = C.playbackUnstaffed(M), on = !!(o && o.events), hide = !on && !!App.ui.pbsHide;
    if (!U.coming.length && !U.past.length && !Object.keys(M.types).some(t => M.types[t].board)) return '';
    const row = ev => '<li class="pbs-gd" data-pbs-un="' + esc(ev.key) + '"><span class="byev-fn"><b>' + esc(ev.name) + '</b><span>' + esc(C.fmtDate(ev.date) + ' · ' + (ev.venue || 'No venue')) + '</span></span>' + BOARD.chip(C.libraryStatus(M, ev, 'board'), C.boardWorkSized(M, ev).fix) +
      '<button class="btn xs" data-act="' + (on ? 'openEvent' : 'pbsGame') + '" data-event="' + esc(ev.key) + '" data-fid="pbs-un-' + esc(ev.key) + '">Open</button></li>';
    return '<section class="panel" id="unstaffedEvents" data-pbs-unstaffed' + (on ? ' style="margin-bottom:var(--sp4)"' : '') + '><div class="panel-b stack" style="gap:8px;padding-top:var(--sp4)"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">Unstaffed events</h2><span class="muted ds-2">Nothing but media to load: no crew</span><span class="grow"></span>' +
      (ro ? '' : '<button class="btn sm" data-act="bdNew" data-fid="pbs-un-new">' + icon('plus', 'ico-sm') + 'New unstaffed event</button>') + '</div>' +
      (U.coming.length ? '<ul class="pbs-gl">' + U.coming.map(row).join('') + '</ul>' : '<p class="muted">None coming.</p>') +
      (!hide && U.past.length ? '<details class="pbs-past" data-pbs-past' + (App.ui.pbsPastOpen ? ' open' : '') + '><summary class="pbs-when" data-fid="pbs-un-past">Past · ' + U.past.length + '</summary><ul class="pbs-gl">' + U.past.map(row).join('') + '</ul></details>' : '') + '</div></section>';
  },
  /** A game: the venue's systems across the top with their media (drag between them), what rests on it, and the box for every system. */
  gamePanel(key) {
    const G = C.byEventGame(App.M, key); if (!G) return '';
    const ev = G.ev, ro = App.readOnly();
    const cols = G.systems.map(s => '<div class="byev-sys" data-pbs-col="' + esc(s.key) + '"><div class="byev-sh pbs-sh"><span class="pbs-shk"><span class="pbs-c sm" aria-hidden="true">' + icon(PBS.KIND_ICON[s.kind] || 'screen') + '</span><b>' + esc(s.kind) + '</b>' +
      MACH.hand(s) + '</span><span data-pbs-sysname>' + esc(s.name) + '</span></div>' +  // Q-150: Load by hand beside the kind, the name under it (as By event), so the Drop here boxes line up
      '<ul class="byev-fl">' + (s.media.map(x => PBS.item(x, ev.key, s.key, s.name)).join('') || '<li class="muted byev-none">Nothing here.</li>') + '</ul>' + OUTS.note(s.media, s.key) + OUTS.videoNote(s.media, s.key) +
      (ro ? '' : PBS.zone('sys|' + ev.key + '|' + s.key, 'Drop here')) + '</div>').join('');
    const rest = G.resting.length ? '<div class="byev-rest" data-pbs-rest><h3 class="byev-h3">On this game, not playing</h3><p class="muted">Kept on the game. Drag one onto a playback system to play it.</p><ul class="byev-fl">' + G.resting.map(x => PBS.item(x, ev.key, '', '')).join('') + '</ul></div>' : '';
    return '<section class="panel pbs-panel' + PBS.unfold('game:' + ev.key) + '" data-pbs-game="' + esc(ev.key) + '" aria-label="' + esc(ev.name) + '"><div class="panel-b stack" style="gap:12px">' +
      '<div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">' + esc(ev.name) + '</h2><span class="muted">' + esc(C.fmtDate(ev.date) + ' · ' + ev.venue) + '</span><span class="grow"></span>' +
      (ev.boardOnly ? '' : '<button class="linkish" data-act="openEvent" data-etab="board" data-event="' + esc(ev.key) + '" data-fid="pbs-open-event">Open the event ›</button>') + '<button class="btn sm" data-act="pbsGameClose" data-fid="pbs-game-close">Close</button></div>' +
      (G.systems.length ? '<p class="muted">Drop on a playback system for just that one, or on the box below for ' + (/football/i.test(ev.type) ? 'the usual ones (a picture: Daktronics first)' : 'every one that can play it') + '.</p><div class="byev-cols">' + cols + '</div>'
        : '<p class="muted">' + (ev.venue ? 'No playback system at ' + esc(ev.venue) + ' yet.' : 'Pick its venue below to see its playback systems.') + '</p>') + rest + (ro || !G.systems.length ? '' : PBS.zone('game|' + ev.key, 'Drop here for ' + (/football/i.test(ev.type) ? 'the usual playback systems at ' + ev.venue : 'every playback system at ' + ev.venue + ' that can play it'))) + PBS.gameMedia(ev) + '</div></section>' + (ev.boardOnly ? BOARD.facts(ev) + CT.panel(ev) + FILES.panel(ev) : '');  // Q-172 step 4: an Unstaffed event is edited right here
  },
  /** The media on the right: Find, the kinds, Not on a game (count), Only <the picked bubble>, then each piece once. */
  aside() {
    const s = PBS.st(), q = C.norm(s.q), all = C.byEventMedia(App.M), ro = App.readOnly(), b = PBS.bubble();
    const onlyIds = s.only && b ? C.playbackOnlyIds(App.M, b.pick) : null, nOff = all.filter(x => !x.games.length).length;
    const L = all.filter(x => (s.kind === 'all' || x.kind === s.kind) && (!s.off || !x.games.length) && (!onlyIds || x.ids.some(i => onlyIds.indexOf(i) >= 0)) && (!q || C.norm(x.label).indexOf(q) >= 0));
    const kinds = UI.rangeSeg('pbsKind', 'pbsKind', s.kind, BYEV.KINDS.filter(k => k[0] === 'all' || k[0] === s.kind || all.some(x => x.kind === k[0])), 'Show');
    const where = '<div class="row" style="gap:8px;flex-wrap:wrap" role="group" aria-label="Which media">' +
      '<button class="btn xs' + (s.off ? ' on' : '') + '" data-act="pbsOffOnly" aria-pressed="' + s.off + '" data-fid="pbs-offonly">Not on a game <span class="pbs-n">' + nOff + '</span></button>' +
      '<button class="btn xs' + (s.only && b ? ' on' : '') + '" data-act="pbsOnly" aria-pressed="' + !!(s.only && b) + '" data-fid="pbs-only"' + (b ? '' : ' disabled title="Pick a venue, a playback system or a game first"') + '>' + esc(b ? 'Only ' + b.name : 'Only the picked bubble') + '</button></div>';
    const li = x => '<li><div class="byev-m' + (s.sel === x.id ? ' sel' : '') + '" role="button" tabindex="0" draggable="' + !ro + '" data-pbs-media="' + esc(x.id) + '" data-act="pbsSel" data-enter="pbsSel" data-id="' + esc(x.id) + '" aria-pressed="' + (s.sel === x.id) + '" data-fid="pbs-m-' + esc(x.id) + '">' +
      '<span class="ef-look fk-board" aria-hidden="true">' + icon(BYEV.ico(x), 'ico-sm') + '</span><span class="byev-fn"><b' + MEDIAGO.attr(x.id) + '>' + esc(x.label) + '</b><span>' + esc(BYEV.word(x) + BYEV.adLine(x) + ' · ' + (x.games.length ? 'on ' + plural(x.games.length, 'game') : 'Not on a game yet') + STAY.word(x)) + '</span></span></div></li>';
    const sel = s.sel ? C.byEventFind(all, s.sel) : null;
    const how = sel ? '<p class="note" role="status" data-pbs-selnote>Now press where <b>' + esc(sel.label) + '</b> goes: a playback system, a game’s column or its box. Esc to stop.</p>' + STAY.tick(sel) : '';
    return '<aside class="panel byev-aside" aria-label="Media"><div class="panel-b stack" style="gap:8px"><h2 class="ds-h2">Media</h2>' +
      '<p class="muted">' + esc(ro ? 'This school year is closed.' : 'Drag onto a playback system or into a game. Or press media, then press where it goes.') + '</p>' +
      '<input class="inp" type="search" placeholder="Find media" aria-label="Find media" data-input="pbsQ" data-fid="pbs-q" value="' + esc(s.q) + '">' + kinds + where + how +
      '<ul class="byev-ml" data-pbs-list>' + (L.map(li).join('') || '<li class="muted">' + esc(all.length ? 'Nothing matches.' : 'No media on a game yet. Add some on a game’s Display tab, or with Import media and scripts… on Library › Media.') + '</li>') + '</ul>' +
      '<p class="muted" style="font-size:12px">' + esc(L.length + ' of ' + plural(all.length, 'media', 'media')) + '</p>' + STAY.list() + '</div></aside>';
  },
  /** A zone → the game and system it means; 'pick|<system>' is the game picked under its drop box, else its next coming game. */
  resolve(zone) {
    const p = String(zone || '').split('|');
    if (p[0] === 'game') return { ev: p[1], sys: '' };
    if (p[0] === 'sys') return { ev: p[1], sys: p[2] };
    if (p[0] === 'pick') { const D = C.playbackGameDays(App.M, p[1]), want = PBS.st().forGame[p[1]], g = D.coming.find(x => x.key === want) || D.coming[0]; return g ? { ev: g.key, sys: p[1] } : { ev: '', sys: p[1] }; }
    return { ev: '', sys: '' };
  },
  /** A drop (or a press): By event's rule says what changes; a repeat changes nothing and says so (no Undo); else one save, a toast with Undo. */
  place(zone, id) {
    if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
    const r = PBS.resolve(zone), m = C.byEventFind(C.byEventMedia(App.M), id);
    if (!r.ev) { UI.toast('No coming games there.', 'err'); return; }
    const plan = C.byEventDrop(App.M, r.ev, m, r.sys), ev = App.M.eventByKey[r.ev];
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    PBS.st().sel = ''; PBS.card(null);  // bug-check: placed by pressing a system's bubble: the card goes with the press
    if (plan.already) { UI.render(); UI.toast(plan.label + ' is already on this game. Nothing changed.'); return; }
    const G = C.byEventGame(App.M, r.ev), sysName = r.sys ? (G.systems.find(x => x.key === r.sys) || {}).name : '';
    BYEV.save((r.sys ? 'Play on ' + sysName + ': ' : 'Put on ' + ev.name + ': ') + plan.label, plan, r.ev);
    UI.render();
    UI.toast((plan.boardAlready ? plan.msg : r.sys ? plan.label + ' is now on ' + sysName + ' for ' + ev.name + '.' : C.byEventGameToast(App.M, r.ev, m)) + BYEV.adToast(plan), '', 6000, { label: 'Undo', run: () => Store.undoStep() });  // Q-156: as the card said
  },
  /** The zone under the pointer: a zone itself, or anywhere in a game's system column (its Drop here box). */
  zoneAt(t) {
    if (!t || !t.closest || !t.closest('.pbs-page')) return null;
    const z = t.closest('[data-pbs-drop]'); if (z) return z;
    const col = t.closest('[data-pbs-col]'); return col ? col.querySelector('[data-pbs-drop]') : null;
  },
  /** The card beside a zone: what a drop there would do, before he lets go. */
  card(z, id) {
    let c = $('#pbsCard');
    if (!z || !id) { if (c) c.classList.remove('show'); PBS._cardZ = null; return; }
    if (PBS._cardZ === z && c && c.classList.contains('show')) return;
    PBS._cardZ = z;
    const r = PBS.resolve(z.dataset.pbsDrop), m = C.byEventFind(C.byEventMedia(App.M), id);
    const w = r.ev && m ? C.playbackDropWords(App.M, r.ev, m, r.sys) : { state: 'no', title: 'Can’t go here', sub: 'No coming games there.' };
    if (!c) { c = document.createElement('div'); c.id = 'pbsCard'; c.className = 'pbs-card'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c); }
    c.dataset.state = w.state;
    c.innerHTML = '<b>' + esc(w.title) + '</b><span>' + esc(w.sub) + '</span>';
    const b = z.getBoundingClientRect(), top = b.top - c.offsetHeight - 8;
    c.style.left = Math.max(8, Math.min(window.innerWidth - c.offsetWidth - 8, b.left + b.width / 2 - c.offsetWidth / 2)) + 'px';
    c.style.top = (top > 8 ? top : b.bottom + 8) + 'px';
    c.classList.add('show');
  },
  /** The lines from the open venue to its systems: curves, left to right, drawn once per open. */
  wires() {
    const t = $('[data-pbs-tree]'), svg = t && t.querySelector('[data-pbs-wires]'), s = PBS.st(); if (!svg) return;
    const v = App.ui.pbsVenue && PBS.venue(App.ui.pbsVenue), from = v && t.querySelector('[data-pbs-venue="' + cssv(v.key) + '"] .pbs-c');
    const kids = v ? Array.from(t.querySelectorAll('.pbs-sysrow [data-pbs-sys] .pbs-c')) : [];
    const anim = !!v && s.anim === v.key; s.anim = '';
    if (!from || !kids.length || t.clientWidth < 600) { svg.innerHTML = ''; return; }
    const B = t.getBoundingClientRect(), a = from.getBoundingClientRect(), under = from.closest('[data-pbs-venue]').getBoundingClientRect();
    const A = { x: a.left - B.left + a.width / 2, y: under.bottom - B.top + 2 };  // from under the venue's name and dots (the mockup), never across them
    const cols = PBS.colours(v), stroke = cols.length ? cols[0] : 'var(--accent)';
    let defs = '', paths = '';
    kids.forEach((k, i) => {
      const c = k.getBoundingClientRect(), Z = { x: c.left - B.left + c.width / 2, y: c.top - B.top - 2 }, m = (A.y + Z.y) / 2;
      let st = stroke;
      if (cols.length > 1) { defs += '<linearGradient id="pbs-gr-' + esc(i) + '" gradientUnits="userSpaceOnUse" x1="' + A.x + '" y1="' + A.y + '" x2="' + Z.x + '" y2="' + Z.y + '"><stop offset="0" stop-color="' + esc(cols[0]) + '"/><stop offset="1" stop-color="' + esc(cols[1]) + '"/></linearGradient>'; st = 'url(#pbs-gr-' + i + ')'; }
      paths += '<path class="' + (anim ? 'grow' : '') + '" style="--i:' + i + '" d="M' + A.x + ',' + A.y + ' C' + A.x + ',' + m + ' ' + Z.x + ',' + m + ' ' + Z.x + ',' + Z.y + '" stroke="' + st + '"/>';
    });
    svg.innerHTML = '<defs>' + defs + '</defs>' + paths;
    if (anim) svg.querySelectorAll('path.grow').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
  },
  esc() {
    const s = PBS.st();
    PBS.card(null);  // bug-check: the card never outlives the press
    if (s.sel) { s.sel = ''; UI.render(); return true; }
    const set = $('[data-pbs-set]'); if (set) { Act.pbsSetOpen({ dataset: { id: set.dataset.pbsSet } }); return true; }
    if (App.ui.pbsGame) { Act.pbsGameClose(); return true; }
    if (App.ui.pbsSys) { Act.pbsClose(); return true; }
    return false;
  }
};
/* Q-150: drawn inside the Media Organizer's page (Views['e-byevent'] on Sort by playback), which owns the title row and the sort. */
Object.assign(PBS, {
  /** → { hide (the title row's Hide past games), body (the lead, the venues and the media) }. */
  page() {
    const V = PBS.venues(), u = App.ui;
    if (u.pbsVenue && !V.some(v => v.key === u.pbsVenue)) u.pbsVenue = '';
    if (u.pbsSys && !(PBS.sys(u.pbsSys) && V.some(v => v.key === u.pbsVenue && v.systems.some(b => b.key === u.pbsSys)))) u.pbsSys = '';
    const g = u.pbsGame && App.M.eventByKey[u.pbsGame];
    if (u.pbsGame && (!g || (u.pbsHide && C.playbackPast(g, App.now())))) u.pbsGame = '';
    const B = C.boardSports(App.M);
    const hide = '<button class="btn sm' + (u.pbsHide ? ' on' : '') + '" data-act="pbsHide" aria-pressed="' + !!u.pbsHide + '" data-fid="pbs-hide">Hide past games</button>';
    const lead = V.length ? '<p class="set-lead" data-pbs-lead><b>Every venue’s playback systems.</b> Click a venue, then a system. Drop media on a system, or open a game and drop it on one of its systems.</p>'
      : '<p class="set-lead" data-pbs-lead><b>No playback systems yet.</b> Add them in Settings › General › Playback Systems (Daktronics Playback, NDI Playback Engine, Switcher or Replay) with their venue; they show here by venue.</p>' +
        '<p><button class="btn primary" data-act="go" data-tab="hm-settings" data-ui-hm-set="playback" data-to="[data-bd-boards]" data-fid="pbs-setup">Open Playback Systems settings</button></p>';
    const panel = g && u.pbsGame ? PBS.gamePanel(u.pbsGame) : u.pbsSys ? PBS.sysPanel(PBS.sys(u.pbsSys)) : '';
    return { hide, body: lead + HYPE.lead() + '<div class="byev"><div class="byev-main">' + (V.length ? PBS.tree(V) : '') + panel + PBS.unstaffed() + PBS.apart(B) + PBS.everything(B) + '</div>' + PBS.aside() + '</div>' };  // as By event: the toggle and the media stay before any system is added
  },
  after() {
    PBS.wires(); BOARD.thumbs();
    const s = PBS.st(); if (!s.unfold) return;
    s.unfold = '';
    const p = $('[data-pbs-game]') || $('[data-pbs-panel]');
    if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest', behavior: UI.scrollHow() });  // the mockup: it unfolds, then comes into view (a key: at once)
  }
});
Object.assign(Act, {
  /** A venue: opens its systems (once per open the lines grow); its own bubble again closes it. Never a drop target. */
  pbsVenue(el) {
    const k = el.dataset.k, u = App.ui, was = u.pbsVenue;
    u.pbsVenue = was === k ? '' : k; if (u.pbsVenue !== was) { u.pbsSys = ''; u.pbsGame = ''; }
    PBS.st().anim = u.pbsVenue && u.pbsVenue !== was && UI.inputKind !== 'key' ? u.pbsVenue : '';  // by a key the systems and lines are just there (§ 9)
    App.persistUI(); UI.render();
    const b = $('[data-pbs-venue="' + cssv(k) + '"]'); if (b) b.focus();
  },
  /** A system: pressed media goes on it (for the game picked under its box, else its next game); otherwise it unfolds below. */
  pbsSys(el) {
    const s = PBS.st(); if (s.sel && el.dataset.pbsDrop) { const id = s.sel; PBS.place(el.dataset.pbsDrop, id); return; }
    const k = el.dataset.k; App.ui.pbsSys = App.ui.pbsSys === k ? '' : k; App.ui.pbsGame = ''; App.persistUI();
    s.unfold = App.ui.pbsSys ? 'sys:' + k : ''; UI.render();  // after() scrolls it into view once it has unfolded
    const b = $('[data-pbs-sys="' + cssv(k) + '"]'); if (b) b.focus({ preventScroll: true });
  },
  pbsClose() { const k = App.ui.pbsSys; App.ui.pbsSys = ''; App.ui.pbsGame = ''; App.persistUI(); UI.render(); const b = k && $('[data-pbs-sys="' + cssv(k) + '"]'); if (b) b.focus(); },
  pbsGame(el) {
    App.ui.pbsGame = el.dataset.event; App.persistUI(); PBS.st().unfold = 'game:' + el.dataset.event; UI.render();
    const c = $('[data-fid="pbs-game-close"]'); if (c) c.focus({ preventScroll: true });
  },
  pbsGameClose() { const ev = App.ui.pbsGame; App.ui.pbsGame = ''; App.persistUI(); UI.render(); const b = ev && ($('[data-fid="pbs-open-' + cssv(ev) + '"]') || $('[data-fid="pbs-un-' + cssv(ev) + '"]') || $('[data-fid="pbs-ld-' + cssv(ev) + '-event"]') || $('[data-fid="bd-g-' + cssv(ev) + '-open"]')); if (b) b.focus(); },
  /** Q-172 step 5: a link to a game's, a set's or a scoreboard's part of this screen (data-event, data-sport, data-logos; none: All board work). */
  pbsGo(el) { const d = el.dataset; UI.goTo(PBS.spec({ event: d.event, sport: d.sport, logos: d.logos })); },
  /** Shows or hides All board work (pbsAll) or Finished seasons (pbsDone), remembered. */
  pbsShow(el) { const k = el.dataset.k; App.ui[k] = !App.ui[k]; App.persistUI(); UI.render(); const b = $('[data-fid="pbs-show-' + cssv(k) + '"]'); if (b) b.focus(); },
  /** Q-172 step 2: Mark loaded on a set, a game or a whole scoreboard: one commit, one Undo. */
  pbsLoadMark(el) {
    const d = el.dataset, p = C.playbackLoadMark(App.M, d.sys, d.board, { sport: d.sport, event: d.event }), none = p.noFile ? ' ' + plural(p.noFile, 'piece') + ' with no file yet left as ' + (p.noFile === 1 ? 'it is.' : 'they are.') : '';
    if (!p.n) { UI.toast('Nothing to mark.' + none); return; }
    const bd = App.M.boardByKey[d.board], set = d.sport && C.boardSportById(App.M, d.sport), ev = d.event && App.M.eventByKey[d.event];
    Store.commit('Mark loaded: ' + (set ? set.sport + '’s set' : ev ? ev.name : bd.name), tx => p.patches.forEach(x => tx.patch(x.table, x.key, x.fields)));
    UI.toast(plural(p.n, 'piece') + ' of media ticked Loaded.' + none, '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  pbsLoadMore(el) { const s = PBS.st(), k = el.dataset.board; s.loadAll = Object.assign({}, s.loadAll, { [k]: !(s.loadAll || {})[k] }); UI.render(); },
  pbsSetOpen(el) {
    const s = PBS.st(), id = el.dataset.id; s.setOpen = s.setOpen === id ? '' : id; UI.render();
    const b = $('[data-fid="' + cssv('pbs-ld-' + id + '-open') + '"]'); if (b) b.focus();
  },
  pbsHide() { App.ui.pbsHide = !App.ui.pbsHide; App.persistUI(); UI.render(); const b = $('[data-fid="pbs-hide"]'); if (b) b.focus(); },
  pbsFor(el) { PBS.st().forGame[el.dataset.key] = el.value; UI.render(); },
  pbsKind(el) { PBS.st().kind = el.dataset.v; UI.render(); const b = $('.byev-aside [data-act="pbsKind"][data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus(); },
  pbsQ(el) { PBS.st().q = el.value; UI.render(); const b = $('[data-fid="pbs-q"]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } },
  pbsOffOnly() { const s = PBS.st(); s.off = !s.off; UI.render(); },
  pbsOnly() { const s = PBS.st(); s.only = !s.only; UI.render(); },
  pbsSel(el) {
    const s = PBS.st(), id = el.dataset.id; s.sel = s.sel === id ? '' : id; if (!s.sel) PBS.card(null); UI.render();
    const b = $('[data-act="pbsSel"][data-id="' + cssv(id) + '"]'); if (b) b.focus();
  },
  pbsPlace(el) {
    const s = PBS.st(); if (!s.sel) { UI.toast('Press media in the list first, or drag it here.'); return; }
    const id = s.sel; PBS.card(null); PBS.place(el.dataset.zone, id);
  },
  pbsOff(el) {
    const ev = el.dataset.event, sys = el.dataset.sys, plan = C.byEventOff(App.M, ev, el.dataset.key, sys);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    const G = C.byEventGame(App.M, ev), x = G.items.find(i => i.key === el.dataset.key), name = (G.systems.find(s => s.key === sys) || {}).name || 'that playback system';
    BYEV.save('Off ' + name + ': ' + (x ? x.label : 'media'), plan, ev);
    UI.render();
    UI.toast((x ? x.label : 'It') + ' is off ' + name + '.' + (plan.adOff ? ' It’s off the game’s run of show and its sponsor’s games too.' : x && x.on.length === 1 ? ' It stays on the game, not playing.' : ''), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const z = $('[data-pbs-col="' + cssv(sys) + '"] .byev-dz'); if (z) z.focus();
  }
});
['pbsPlace', 'pbsOff', 'pbsLoadMark'].forEach(a => EDIT_ACTS.add(a));
/* Dragging media (from the list, or from a game's column) onto a system, a game's column or its box; the card says what a drop would do. */
document.addEventListener('dragstart', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-pbs-media]'); if (!el || !PBS.on()) return;
  PBS.st().drag = el.dataset.pbsMedia;
  try { e.dataTransfer.setData('text/plain', el.dataset.pbsMedia); e.dataTransfer.effectAllowed = 'copy'; } catch (x) { /* old browsers */ }
});
document.addEventListener('dragover', e => {
  const s = App.tmp.pbs; if (!s || !s.drag) return;
  const z = PBS.zoneAt(e.target);
  if (!z) { $$('.pbs-page .over').forEach(x => x.classList.remove('over')); PBS.card(null); return; }
  e.preventDefault(); try { e.dataTransfer.dropEffect = 'copy'; } catch (x) { /* fine */ }
  if (!z.classList.contains('over')) { $$('.pbs-page .over').forEach(x => x.classList.remove('over')); z.classList.add('over'); }
  PBS.card(z, s.drag);
});
document.addEventListener('dragend', () => { const s = App.tmp.pbs; if (s) s.drag = ''; $$('.pbs-page .over').forEach(x => x.classList.remove('over')); PBS.card(null); });
document.addEventListener('drop', e => {
  const s = App.tmp.pbs; if (!s || !s.drag) return;
  const z = PBS.zoneAt(e.target); PBS.card(null); if (!z) return;
  e.preventDefault(); const id = s.drag; s.drag = ''; z.classList.remove('over');
  PBS.place(z.dataset.pbsDrop, id);
});
/* With media pressed, pointing at a zone shows the same card (mouse only). */
document.addEventListener('pointerover', e => {
  const s = App.tmp.pbs; if (!s || s.drag || e.pointerType !== 'mouse') return;
  if (!s.sel || !PBS.on()) { if (PBS._cardZ) PBS.card(null); return; }  // bug-check: nothing pressed, or another screen: no card
  PBS.card(PBS.zoneAt(e.target), s.sel);
});
/* Q-094: a system's Past fold remembers his choice for the screen (App.ui, like Hide past games): across redraws, another system and a reload. */
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.pbsPast !== undefined && !!App.ui.pbsPastOpen !== d.open) { App.ui.pbsPastOpen = d.open; App.persistUI(); } }, true);
/* Q-097: the lines follow a resize (the systems' row is centred, so the bubbles move): redrawn once the window settles, as By event; none under 600 px. */
window.addEventListener('resize', () => { clearTimeout(PBS._resizeT); PBS._resizeT = setTimeout(() => { if (PBS.on()) PBS.wires(); }, 100); });
