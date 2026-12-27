/* PiRaiders Scheduler — the Media Organizer (Q-150, his Dec 11 design: By event and Playback Systems in one place, Sort by venue · sport ·
 * playback), first Library › By event (Q-073 part 5; his Dec 3 approval of the mockup "Playback Systems and Library › By event").
 * The games at venues with playback systems as a tree (a sport, then a school, then boys or girls where the games split; a game's bubble opens
 * it below), one game's playback systems side by side with the media on each, and the year's media beside the tree. Drag media onto a game
 * (it plays on every system there that can play it) or onto one system (it plays there too); or press media, then press where it goes (the
 * keyboard's way). − takes it off one system; it stays on the game. The rules are Core.byEvent*; this file only draws them and saves what they
 * return. Q-073 part 6: a drop on a sport, school, boys or girls bubble is a rule for every coming game under it (Core.byEventGroupDrop),
 * listed under the tree with Stop; its media shows on each game it reaches, "· Every <group> game". */
/* Q-108: the Output 1, 2 or 3 choice on a piece of media at an NDI Playback Engine, here and on Sort by playback. x: a byEventItem or a
 * byEventRules row (outputs: { <system>: n }); no ev: the whole group's. The focus id goes by name: a group's piece
 * becomes the game's own copy, with another key, when its output is picked here. */
const OUTS = {
  pick(x, sys, sysName, ev) {
    const n = x.outputs && x.outputs[sys]; if (!n) return '';
    if (App.readOnly()) return '<span>' + esc(C.mediaOutName(n)) + '</span>';
    const list = C.mediaOutChoices(App.M.boardByKey[sys]), pl = typeof n === 'string', auto = pl && !!(x.auto && x.auto[sys]);  // a TriCaster's players; auto: on the default
    const key = ev ? x.key : x.id;
    return '<select class="sel sm out-pick" data-change="mediaOutput" data-event="' + esc(ev) + '" data-key="' + esc(key) + '" data-sys="' + esc(sys) + '" aria-label="' + esc((pl ? 'Player for ' : 'Output for ') + x.label + ' on ' + sysName) + '" title="' + esc('Which ' + (pl ? 'player' : 'output') + ' of ' + sysName + ' it plays on' + (ev && x.rule ? ', at this game only' : '')) + '" data-fid="' + esc('out-' + (ev || 'rule') + '-' + sys + '-' + (ev ? C.norm(x.label) : key)) + '">' +
      (pl ? '<option value="default"' + (auto ? ' selected' : '') + '>Default (' + esc(C.mediaOutName(C.mediaPlayerDefault(App.M.settings, sys, x.kind))) + ')</option>' : '') +
      list.map(v => '<option value="' + v + '"' + (v === n && !auto ? ' selected' : '') + '>' + esc(C.mediaOutName(v)) + '</option>').join('') + '</select>' +
      (pl && x.kind === 'video' && /^gfx/.test(n) ? '<span class="muted" data-gfx-video>Check that this plays: a GFX player may only show pictures and titles.</span>' : '') +
      (!pl && x.video ? OUTS.video(x, sys, ev, key) : '');
  },
  /** VIDEOS_1.md: a video's two choices on an NDI Playback Engine. */
  video(x, sys, ev, key) {
    const ends = { black: 'Ends on black', hold: 'Ends on last frame', loop: 'Starts again' };  // short: a venue with several systems has narrow columns
    const one = (what, name, v, L) => '<select class="sel sm out-pick" data-change="mediaVideo" data-what="' + what + '" data-event="' + esc(ev) + '" data-key="' + esc(key) + '" aria-label="' + esc(name + ', ' + x.label) + '" title="' + esc(name + (ev && x.rule ? ', at this game only' : '')) + '" data-fid="' + esc('vid-' + what + '-' + (ev || 'rule') + '-' + sys + '-' + (ev ? C.norm(x.label) : key)) + '">' +
      L.map(([k, w]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(w) + '</option>').join('') + '</select>';
    return one('end', 'When it ends', x.video.end, C.VIDEO_ENDS.map(([k]) => [k, ends[k]])) + one('sound', 'Sound', x.video.sound ? 'on' : 'off', [['on', 'Sound on'], ['off', 'Sound off']]);
  },
  /** One quiet line while something here is on Output 2 or 3 and a paired Engine can't read outputs yet. sys: '' for any system. */
  note(items, sys) {
    const L = MACH.list(), moved = items.some(x => Object.keys(x.outputs || {}).some(k => (!sys || k === sys) && x.outputs[k] > 1));
    return !moved || !L || C.enginePagePlan(App.M, L).version === 3 ? '' : '<p class="muted ds-2" data-out-note>Plays on Output 1 for now. Outputs 2 and 3 start once every paired Engine is up to date.</p>';
  },
  /** One quiet line while a video is on an Engine whose computer can't play videos yet. */
  videoNote(items, sys) {
    const L = MACH.list(), b = App.M.boardByKey[sys];
    return !L || !b || C.boardKindOf(b.kind) !== 'NDI Playback Engine' || !items.some(x => x.kind === 'video') || C.videoAble(sys, L.filter(m => m.paired)) ? '' : '<p class="muted ds-2" data-video-note>Videos start playing here once this playback computer is up to date.</p>';
  }
};
/** Media marked to stay on the playback computers after a season rollover (Core.stayOn; the setting outlives the game and the year). */
const STAY = {
  word(x) { return C.stayOn(App.M.settings, x.ids) ? ' · Stays on the computers' : ''; },
  /** The tick on pressed media. */
  tick(x) {
    if (!C.stayKeysOf(x.ids).length) return '';
    return '<label class="check"><input type="checkbox" data-change="stayMark" data-ids="' + esc(JSON.stringify(x.ids)) + '" data-label="' + esc(x.label) + '" data-fid="stay-mark"' + (C.stayOn(App.M.settings, x.ids) ? ' checked' : '') + (App.readOnly() ? ' disabled' : '') + '>Keep on the playback computers after a season rollover</label>';
  },
  /** Everything marked, also what is on no game or from an earlier year, folded under the media list. */
  list() {
    const L = C.stayList(App.M.settings); if (!L.length) return '';
    return '<details class="stay-list" data-stay-list' + (App.tmp.stayOpen ? ' open' : '') + '><summary data-fid="stay-list">Stays on the computers · ' + L.length + '</summary><p class="muted ds-2">These are never offered for clearing out after a season rollover.</p><ul class="byev-fl">' +
      L.map((x, i) => '<li class="byev-f"><span class="byev-fn"><b>' + esc(x.label) + '</b>' + (x.n > 1 ? '<span>' + esc(plural(x.n, 'file')) + '</span>' : '') + '</span>' +
        (App.readOnly() ? '' : '<button class="btn xs" data-act="stayOff" data-ids="' + esc(JSON.stringify(x.ids)) + '" data-label="' + esc(x.label) + '" data-fid="stay-off-' + i + '" aria-label="' + esc('Take the mark off ' + x.label) + '">Take off</button>') + '</li>').join('') + '</ul></details>';
  },
  save(ids, label, on) {
    const p = C.staySet(App.M.settings, ids, label, on), k = C.STAY_KEY; if (!p.ok) { UI.toast(p.msg, 'err'); UI.render(); return; }
    Store.commit((on ? 'Keep on the playback computers: ' : 'No longer kept: ') + label, tx => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: p.value }); else tx.put('Settings', { Setting: k, Value: p.value, Notes: '' }); });
    UI.render();
    UI.toast(on ? label + ' stays on the playback computers after a season rollover.' : label + ' can be cleared out after a season rollover.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
};
const BYEV = {
  KIND_ICON: { still: 'image', video: 'film', slideshow: 'board', link: 'clip' },
  KIND_WORD: { still: 'Picture', video: 'Video', slideshow: 'Slideshow', link: 'Web link' },
  /** Q-154: which slideshow a piece is: 'deck' (a Google Slides deck or its pictures), 'pictures' (a slideshow of pictures he made), else ''. */
  show(x) { const ids = (x && x.ids) || [], id = String((x && x.id) || ''); return /^deck:/.test(id) || ids.some(i => /^deck:/.test(i)) ? 'deck' : /^ss:/.test(id) || ids.some(i => /^ss:/.test(i)) ? 'pictures' : ''; },
  /** Its kind's icon and word, a slideshow's own (Q-154: a presentation, "Slideshow from Google Slides"; stacked pictures, "Slideshow of pictures"). */
  ico(x) { const s = BYEV.show(x), k = x.kind; return s === 'deck' ? 'slides' : s === 'pictures' ? 'pictures' : BYEV.KIND_ICON[k] || 'clip'; },
  seasonLine(x) {
    const bk = x.from && x.from.button, w = bk && !App.readOnly() ? BYEV.allYear(x).replace(/^ · /, '') : ''; if (!w) return '';
    return '<p class="muted" data-byev-season>' + esc(w + '.') + ' <button class="linkish" data-act="libSeasonMore" data-button="' + esc(bk) + '" data-fid="byev-season-more" aria-haspopup="true">Change it…</button></p>';
  },
  keepSel(bk) {
    const s = BYEV.st(), x = s.sel && BYEV.media(s.sel), f = () => { const y = BYEV.mediaList().find(m => m.from && m.from.button === bk); if (y && y.id !== s.sel) { s.sel = y.id; UI.render(); } };
    return x && x.from && x.from.button === bk ? f : () => {};
  },
  allYear(x) { const b = x.from && x.from.button ? (App.M.boardButtons || []).find(y => y.key === x.from.button) : null, bd = b && App.M.boardByKey[b.board]; return bd ? ' · All year on ' + bd.name : ''; },
  adLine(x) { return x.ad ? ' · ' + (x.ad.what || 'Ad') + ' · ' + x.ad.sponsor : ''; },
  adToast(plan, n) { return C.byEventAdToast(App.M, plan, n); },
  word(x) { const s = BYEV.show(x), k = x.kind; return s === 'deck' ? 'Slideshow from Google Slides' : s === 'pictures' ? 'Slideshow of pictures' : BYEV.KIND_WORD[k]; },
  DBL_MS: 400,  // Q-151: two clicks on a bubble this close are a double click
  KINDS: [['all', 'All'], ['still', 'Pictures'], ['video', 'Videos'], ['slideshow', 'Slideshows'], ['link', 'Web links']],
  st() { return App.tmp.byev || (App.tmp.byev = { sel: '', q: '', kind: 'all', drag: '', anim: -1, unfold: '', off: false, only: false, picks: [] }); },  // Q-151: picks (the selected games' keys, page state, never saved)  // Q-075 part 2: anim (the row that just opened), unfold (the game), the two toggles
  path() { return (App.ui.byevPath || '').split('|').filter(Boolean); },
  /** Q-150: the Media Organizer's sort (remembered): 'venue' (the default), 'sport' or 'playback' (Playback Systems' screen, PBS). */
  SORTS: [['venue', 'Sort by venue'], ['sport', 'Sort by sport'], ['playback', 'Sort by playback']],
  sort() { const s = App.ui.byevSort; return s === 'sport' || s === 'playback' ? s : 'venue'; },
  /** The tree as the page sorts it (Sort by playback has none: By event's own parts never draw then). */
  treeOf(games) { return C.byEventTree(games, { by: BYEV.sort() === 'sport' ? 'sport' : 'venue' }); },
  /** By event's parts are showing (the Media Organizer on Sort by venue or sport). */
  on() { return App.ui.tab === 'e-byevent' && BYEV.sort() !== 'playback'; },
  mediaList() { return C.byEventMedia(App.M); },
  media(id) { return C.byEventFind(BYEV.mediaList(), id) || C.byEventFind(BYEV._selMedia || [], id); },  // a copy on another game has no deck: found by any of its files  // Q-151: a rule's media from On your selection too
  /** Q-151: the selection: the picked games (App.tmp.byev.picks) that the page shows, else the open game; each once. → [event keys]. */
  keys(games) {
    games = games || C.byEventGames(App.M, { past: !!App.ui.byevPast });
    const has = k => games.some(g => g.key === k), L = (BYEV.st().picks || []).filter((k, i, a) => has(k) && a.indexOf(k) === i);
    return L.length ? L : App.ui.byevGame && has(App.ui.byevGame) ? [App.ui.byevGame] : [];
  },
  /** Q-151: set the selection; one game selected is the open game (its panel, as before), several open none. */
  setPicks(L) {
    L = (L || []).filter((k, i, a) => k && a.indexOf(k) === i);
    BYEV.st().picks = L; App.ui.byevGame = L.length === 1 ? L[0] : ''; App.persistUI();
  },
  /** Q-151: a bubble of the page's tree by its key, or null. */
  node(key, games) {
    let hit = null;
    const walk = L => (L || []).some(n => n.key === key ? (hit = n, true) : walk(n.kids));
    walk(BYEV.treeOf(games || C.byEventGames(App.M, { past: !!App.ui.byevPast }))); return hit;
  },
  /** Q-075 part 2: the mockup's sport icons; a sport without one (and a school, boys or girls, a type) shows its initials, as the mockup does.
   * Q-150: Track & Field and Wrestling have their own. */
  SPORT_ICON: [[/football/i, 'football'], [/soccer/i, 'soccer'], [/basketball/i, 'basketball'], [/volleyball/i, 'volleyball'], [/baseball|softball/i, 'baseball'], [/track|cross country/i, 'track'], [/wrestl/i, 'wrestling']],
  mark(n) {
    if (n.level === 'other') return icon('cal');
    if (n.level === 'venue') return icon(/stadium|field|bowl/i.test(n.name) ? 'stadium' : 'arena');  // Q-150: as Playback Systems' venues
    const hit = n.level === 'sport' && BYEV.SPORT_ICON.find(x => x[0].test(n.name));
    return hit ? icon(hit[1]) : '<span class="byev-ini">' + esc(n.name.split(/\s+/).map(w => w.charAt(0)).join('').slice(0, 3) || '?') + '</span>';
  },
  /** The school colours of some games (the Schools list's first colour of each home school, two at most; none: the accent), as a bubble's
   * style: one colour, or two split around the ring and shaded along its line (the mockup's Football). */
  look(games) {
    const L = [];
    games.forEach(g => { const s = g.school && C.schoolFor(App.M, g.school), c = s && s.primary; if (c && L.indexOf(c) < 0) L.push(c); });
    return L.length ? ';--c:' + esc(L[0]) + (L[1] ? ';--c1:' + esc(L[1]) + ';--c2:' + esc(L[0]) : '') : '';
  },
  /** One bubble: a sport, a school, boys or girls (it opens the row under it); a dot per coming game shows on mouseover (green: media playing). */
  groupBubble(n, on, games, i, enter) {
    const mine = games.filter(g => n.games.indexOf(g.key) >= 0), coming = mine.filter(g => !g.past), lit = coming.filter(g => g.playing).length;
    const sub = coming.length ? plural(coming.length, 'coming game') + ' · ' + lit + ' with media' : 'No coming games';
    // Q-073 part 6: media dropped on it (or pressed, then this) is a rule for every coming game under it
    const drop = !App.readOnly() && n.level !== 'other';  // Q-075: Not a sport is no group of its own; each type under it is  // Q-150: a venue is (every coming game there)
    return '<button class="byev-b' + (n.level === 'sport' || n.level === 'other' || n.level === 'venue' ? '' : ' sm') + (on ? ' on' : '') + (enter ? ' enter' : '') + '" data-act="byevPick" data-k="' + esc(n.key) + '" data-byev-node="' + esc(n.key) + '"' + (drop ? ' data-byev-drop="grp|' + esc(n.key) + '"' : '') + ' aria-pressed="' + on + '" data-fid="byev-n-' + esc(n.key) + '" style="--i:' + i + BYEV.look(mine) + '">' +
      '<span class="byev-c" aria-hidden="true">' + BYEV.mark(n) + '</span><span class="byev-l">' + esc(n.name || 'Other') + '</span><span class="byev-s">' + esc(sub) + '</span>' +
      '<span class="pbs-dots" aria-hidden="true">' + coming.map(g => '<span class="pbs-dot' + (g.playing ? ' ok' : '') + '"></span>').join('') + '</span></button>';
  },
  /** A game's card (the mockup's): its date in the circle, its name, when and where, and a line of what is on it; a press opens it below;
   * media dropped on it plays on the defaults. */
  gameBubble(g, on, i, enter, picked) {
    const d = g.date.split('-'), mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][Number(d[1]) - 1] || '';
    const when = g.past ? 'Past' : g.date === App.now().slice(0, 10) ? 'Today' : 'Upcoming', line = C.byEventGameLine(App.M, g.key);
    return '<button class="byev-b byev-g' + (on ? ' on' : '') + (picked ? ' picked' : '') + (g.past ? ' past' : '') + (enter ? ' enter' : '') + '" data-act="byevGame" data-event="' + esc(g.key) + '" data-byev-drop="game|' + esc(g.key) + '" data-byev-gamebtn="' + esc(g.key) + '" aria-pressed="' + !!picked + '" data-fid="byev-g-' + esc(g.key) + '" style="--i:' + i + BYEV.look([g]) + '">' +
      '<span class="byev-c" aria-hidden="true"><b>' + esc(Number(d[2])) + '</b><i>' + esc(mon) + '</i></span><span class="byev-l">' + esc(g.name) + '</span><span class="byev-s">' + esc(when + ' · ' + C.fmtDate(g.date) + (g.venue ? ' · ' + g.venue : '')) + '</span>' +
      '<span class="pbs-h" data-byev-line>' + '<span class="pbs-dot' + (g.playing ? ' ok' : '') + '" aria-hidden="true"></span>' + esc(line) + '</span></button>';
  },
  /** The tree, row by row, centred: the sports, then under the picked one its schools or games, and so on; after() draws the curved lines
   * from each picked bubble to the row under it. The row just opened by a click pops in and its lines grow (st().anim), once. */
  tree(games) {
    const tree = BYEV.treeOf(games), path = BYEV.path(), rows = [], gameKey = App.ui.byevGame || '', anim = BYEV.st().anim, keys = BYEV.keys(games);
    let level = tree, picked = null;
    for (let i = 0; ; i++) {
      const want = path.slice(0, i + 1).join('|');
      rows.push('<div class="byev-row" role="group" data-byev-level="' + esc(i) + '" aria-label="' + esc(i ? 'Under ' + picked.name : BYEV.sort() === 'venue' ? 'Venues' : 'Sports') + '">' + level.map((n, j) => BYEV.groupBubble(n, n.key === want, games, j, i && anim === i)).join('') + '</div>');
      const next = level.find(n => n.key === want); if (!next) break;
      picked = next;
      if (!next.kids.length) {
        const gs = games.filter(g => next.games.indexOf(g.key) >= 0);
        rows.push('<div class="byev-row byev-games" role="group" data-byev-level="' + esc(i + 1) + '" aria-label="' + esc(next.name + ' games') + '">' + (gs.map((g, j) => BYEV.gameBubble(g, g.key === gameKey, j, anim === i + 1, keys.indexOf(g.key) >= 0)).join('') || '<p class="muted">No games to show.</p>') + '</div>');
        break;
      }
      level = next.kids;
    }
    // Q-151: an open school with boys and girls under it lists all its games a second time, under the tree (its bubble selects them all)
    const deep = path.length ? BYEV.node(path.join('|'), games) : null, school = deep && deep.level === 'school' && deep.kids.length ? deep : null;
    const all = school ? '<div class="byev-all" data-byev-all role="group" aria-label="' + esc('All ' + school.name + ' games') + '"><h3 class="byev-h3">' + esc('All ' + school.name + ' games') + '</h3><div class="byev-row byev-games">' +
      games.filter(g => school.games.indexOf(g.key) >= 0).map((g, j) => BYEV.gameBubble(g, g.key === gameKey, j, false, keys.indexOf(g.key) >= 0)).join('') + '</div></div>' : '';
    return '<div class="byev-tree" data-byev-tree>' + rows.join('') + '<svg class="pbs-wires byev-wires" data-byev-wires aria-hidden="true"></svg></div>' + all + BYEV.missing() + BYEV.rules(tree);  // the quiet line under the tree: never crossed by its lines
  },
  /** The curved lines: from each picked bubble (under its name and dots) to every bubble in the row under it, in the child's colours (two
   * schools: shaded from one to the other). The row just opened grows its lines, 80 ms apart; the rest are there. None under 600 px. */
  wires() {
    const t = $('[data-byev-tree]'), svg = t && t.querySelector('[data-byev-wires]'), s = BYEV.st(); if (!svg) return;
    const anim = s.anim; s.anim = -1;
    if (t.clientWidth < 600) { svg.innerHTML = ''; return; }
    const B = t.getBoundingClientRect(), rows = $$('[data-byev-level]', t), last = rows.length - 1;
    let defs = '', paths = '', n = 0;
    rows.forEach((row, ri) => {
      if (!ri) return;
      const from = rows[ri - 1].querySelector('.byev-b.on'); if (!from) return;
      const fc = from.querySelector('.byev-c').getBoundingClientRect(), fb = from.getBoundingClientRect(), A = { x: fc.left - B.left + fc.width / 2, y: fb.bottom - B.top + 2 };
      $$('.byev-b', row).forEach((k, i) => {
        const c = k.querySelector('.byev-c').getBoundingClientRect(), Z = { x: c.left - B.left + c.width / 2, y: c.top - B.top - 2 }, m = (A.y + Z.y) / 2;
        const cs = getComputedStyle(k), c0 = cs.getPropertyValue('--c').trim(), c1 = cs.getPropertyValue('--c1').trim(), c2 = cs.getPropertyValue('--c2').trim();
        let st = c0 || 'var(--accent)';
        if (c1 && c2) { defs += '<linearGradient id="byev-gr-' + esc(n) + '" gradientUnits="userSpaceOnUse" x1="' + A.x + '" y1="' + A.y + '" x2="' + Z.x + '" y2="' + Z.y + '"><stop offset="0" stop-color="' + esc(c1) + '"/><stop offset="1" stop-color="' + esc(c2) + '"/></linearGradient>'; st = 'url(#byev-gr-' + n + ')'; }
        paths += '<path class="' + (ri === anim ? 'grow' : '') + '" style="--i:' + Math.min(i, 5) + ';opacity:' + (ri === last ? 1 : 0.55) + '" d="M' + A.x + ',' + A.y + ' C' + A.x + ',' + m + ' ' + Z.x + ',' + m + ' ' + Z.x + ',' + Z.y + '" stroke="' + esc(st) + '"/>';
        n++;
      });
    });
    svg.innerHTML = '<defs>' + defs + '</defs>' + paths;
    svg.querySelectorAll('path.grow').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
  },
  /** The row just opened by a click rises in, 80 ms apart, as its lines draw (the mockup's pop; § 9's --dur-3 and --ease-out, read from the
   * stylesheet). By element.animate, which § 9 allows: no reduced-motion version (his Dec 4 words). */
  rise() {
    const L = $$('.byev-page .byev-b.enter'); if (!L.length || !Element.prototype.animate) return;
    const cs = getComputedStyle(document.documentElement), dur = parseFloat(cs.getPropertyValue('--dur-3')) || 0, ease = cs.getPropertyValue('--ease-out').trim() || 'ease-out';
    L.forEach(el => el.animate([{ opacity: 0, transform: 'translateY(-8px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: dur, easing: ease, delay: Math.min(Number(el.style.getPropertyValue('--i')) || 0, 5) * 80 + 120, fill: 'backwards' }));  // bug-check: capped, so a long row is never hidden for long
  },
  /** The mockup's drop preview: a small deck of cards above the place under the pointer, saying what letting go does (a group: one card per
   * game up to three, the count on top). It fades in and never takes the pointer. */
  deck(z, id) {
    let d = $('#byevDeck');
    if (!z || !id) { if (d) d.classList.remove('show'); BYEV._deckZ = null; return; }
    if (BYEV._deckZ === z && d && d.classList.contains('show')) return;
    BYEV._deckZ = z;
    const w = BYEV.selZone(z.dataset.byevDrop) ? C.byEventSelWords(App.M, BYEV.selZone(z.dataset.byevDrop).keys, BYEV.media(id), BYEV.selZone(z.dataset.byevDrop).sys)  // Q-151: on the selection
      : C.byEventDropWords(App.M, z.dataset.byevDrop, BYEV.media(id), { past: !!App.ui.byevPast, by: BYEV.sort() });  // Q-150: the tree as the page sorts it
    if (!d) { d = document.createElement('div'); d.id = 'byevDeck'; d.className = 'byev-deck'; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); }
    d.dataset.state = w.state;
    const many = w.state === 'add' && w.n > 1;
    d.style.cssText = getComputedStyle(z).getPropertyValue('--c').trim() ? '--c:' + getComputedStyle(z).getPropertyValue('--c').trim() : '';
    d.innerHTML = (many ? '<span class="byev-card b2"></span><span class="byev-card b1"></span>' : '') + '<div class="byev-front">' + (many ? '<span class="byev-n">' + esc(w.n) + '</span>' : '') + '<b>' + esc(w.title) + '</b><span>' + esc(w.sub) + '</span></div>';
    const b = z.getBoundingClientRect(), top = b.top - d.offsetHeight - 14;
    d.style.left = Math.max(8, Math.min(window.innerWidth - d.offsetWidth - 8, b.left + b.width / 2 - d.offsetWidth / 2)) + 'px';
    d.style.top = (top > 8 ? top : b.bottom + 8) + 'px';
    d.classList.add('show');
  },
  /** Q-075: the sports with no game at a venue with playback systems, in one quiet line (never left out silently). */
  missing() {
    const L = C.byEventMissing(App.M, { past: !!App.ui.byevPast }); if (!L.length) return '';
    return '<p class="muted byev-miss" data-byev-missing>' + esc(L.join(', ') + ': no ' + (App.ui.byevPast ? '' : 'coming ') + 'games at a venue with playback systems. A venue gets them in Settings › General › Playback Systems.') + '</p>';
  },
  /** Q-075: the pick the media list follows: the open game, else the deepest picked bubble. → { name, keys (event keys) } or null. */
  pick(games) {
    const gk = App.ui.byevGame, g = gk && games.find(x => x.key === gk);
    if (g) return { name: g.name, keys: [g.key] };
    const path = BYEV.path(); if (!path.length) return null;
    let level = BYEV.treeOf(games), n = null;
    for (let i = 0; i < path.length; i++) { const k = path.slice(0, i + 1).join('|'), x = (level || []).find(y => y.key === k); if (!x) break; n = x; level = x.kids; }
    return n ? { name: n.name, keys: n.games } : null;
  },
  /** Q-073 part 6: the rules on the picked bubbles (a sport, its school, boys or girls), each with Stop. */
  rules(tree) {
    const path = BYEV.path(), groups = path.map((_, i) => C.byEventGroupOf(tree, path.slice(0, i + 1).join('|'))).filter(Boolean);
    if (!groups.length) return '';
    const ro = App.readOnly();
    const L = C.byEventRules(App.M).filter(r => groups.some(g => C.byEventRuleOnGroup(g, r.group)));  // Q-150 review: under a venue, that group's every-venue rules too
    if (!L.length) return '';
    return '<div class="byev-rules" data-byev-rules><h3 class="byev-h3">On every coming game of a group</h3><ul class="byev-fl">' + L.map(r =>
      '<li class="byev-f" data-byev-rulerow="' + esc(r.id) + '"><span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(r)) + '">' + icon(BYEV.ico(r), 'ico-sm') + '</span>' +
      '<span class="byev-fn"><b' + MEDIAGO.attr(r.keys.map(k => 'key:' + k).join('+')) + '>' + esc(r.label) + '</b><span>' + esc('Every ' + r.group.name + ' game · ' + (r.games ? 'on ' + plural(r.games, 'coming game') + ' by this rule' : 'no coming game needs it now')) + '</span>' + Object.keys(r.outputs).map(k => OUTS.pick(r, k, App.M.boardByKey[k].name, '')).join('') + '</span>' +
      (ro ? '' : '<button class="btn xs ghost" data-act="byevStop" data-id="' + esc(r.id) + '" title="Takes it off every game it reached. A game that has its own copy keeps it." data-fid="byev-stop-' + esc(r.id) + '">Stop</button>') + '</li>').join('') + '</ul>' + OUTS.note(L) + '</div>';
  },
  /** One piece of media on a system (or resting on the game): draggable, with − to take it off that system. */
  item(x, ev, sys, sysName) {
    const ro = App.readOnly();
    const rm = sys && !ro ? '<button class="icon-btn sm" data-act="byevOff" data-event="' + esc(ev) + '" data-key="' + esc(x.key) + '" data-sys="' + esc(sys) + '" aria-label="' + esc('Remove ' + x.label + ' from ' + sysName) + '" title="' + esc('Remove from ' + sysName + ' (it stays on the game)') + '" data-fid="byev-off-' + esc(sys) + '-' + esc(x.key) + '">−</button>' : '';
    return '<li class="byev-f" draggable="' + !ro + '" data-byev-media="' + esc(x.id) + '" data-byev-item="' + esc(x.key) + '"' + (x.rule ? ' data-byev-rule' : '') + '><span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(x)) + '">' + icon(BYEV.ico(x), 'ico-sm') + '</span>' +
      '<span class="byev-fn"><b' + MEDIAGO.attr(x.id) + '>' + esc(x.label) + '</b><span>' + esc(BYEV.word(x) + (x.n > 1 ? ' · ' + plural(x.n, 'picture') : '') + (x.rule ? ' · Every ' + x.rule.name + ' game' : '') + STAY.word(x)) + '</span>' + OUTS.pick(x, sys, sysName, ev) + '</span>' + rm + '</li>';
  },
  zone(zone, words) { return '<button class="byev-dz" data-act="byevPlace" data-zone="' + esc(zone) + '" data-byev-drop="' + esc(zone) + '" data-fid="byev-dz-' + esc(zone.replace(/\|/g, '-')) + '">' + esc(words) + '</button>'; },
  /** The game opened under the tree: a column per playback system, what rests on the game, and the box for every system. */
  game(key) {
    const G = C.byEventGame(App.M, key); if (!G) return '';
    const ev = G.ev, ro = App.readOnly();
    const cols = G.systems.map(s => '<div class="byev-sys" data-byev-sys="' + esc(s.key) + '"><div class="byev-sh"><span class="pbs-shk"><b>' + esc(s.kind) + '</b>' +
      MACH.hand(s) + '</span><span>' + esc(s.name) + '</span></div>' +
      '<ul class="byev-fl">' + (s.media.map(x => BYEV.item(x, ev.key, s.key, s.name)).join('') || '<li class="muted byev-none">Nothing here.</li>') + '</ul>' + OUTS.note(s.media, s.key) + OUTS.videoNote(s.media, s.key) +
      (ro ? '' : BYEV.zone('sys|' + ev.key + '|' + s.key, 'Drop here')) + '</div>').join('');
    const rest = G.resting.length ? '<div class="byev-rest" data-byev-rest><h3 class="byev-h3">On this game, not playing</h3><p class="muted">Kept on the game. Drag one onto a playback system to play it.</p><ul class="byev-fl">' + G.resting.map(x => BYEV.item(x, ev.key, '', '')).join('') + '</ul></div>' : '';
    const unfold = BYEV.st().unfold === ev.key && UI.inputKind !== 'key' ? ' pbs-panel unfold' : '';  // Q-075 part 2: it unfolds once (a key: just there, § 9)
    return '<section class="panel byev-game' + unfold + '" data-byev-game="' + esc(ev.key) + '" aria-label="' + esc(ev.name) + '"><div class="panel-b stack" style="gap:12px">' +
      '<div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">' + esc(ev.name) + '</h2><span class="muted">' + esc(C.fmtDate(ev.date) + ' · ' + ev.venue) + '</span><span class="grow"></span>' +
      '<button class="linkish" data-act="openEvent" data-etab="board" data-event="' + esc(ev.key) + '" data-fid="byev-open">Open the event ›</button><button class="btn sm" data-act="byevClose" data-fid="byev-close">Close</button></div>' +
      '<p class="muted">Drop on a playback system for just that one, or on the box below for ' + (/football/i.test(ev.type) ? 'the usual ones (a picture: Daktronics first)' : 'every one that can play it') + '.</p>' +
      '<div class="byev-cols">' + cols + '</div>' + rest + (ro ? '' : BYEV.zone('game|' + ev.key, 'Drop here for ' + (/football/i.test(ev.type) ? 'the usual playback systems at ' + ev.venue : 'every playback system at ' + ev.venue + ' that can play it'))) + '</div></section>';
  },
  /** Q-151: a zone that means the selection: 'sel|' (every selected game), 'selsys|<system>' (that system on every selected game that has
   * it), or a selected game's card ('game|<event>'). → { keys, sys } or null. */
  selZone(zone) {
    const p = String(zone || '').split('|');
    if (p[0] === 'sel' || p[0] === 'selsys') return { keys: BYEV.keys(), sys: p[0] === 'selsys' ? p.slice(1).join('|') : '' };
    if (p[0] !== 'game') return null;
    const keys = BYEV.keys(); return keys.indexOf(p[1]) >= 0 ? { keys: keys.length > 1 ? keys : [p[1]], sys: '' } : null;
  },
  /** Q-151: "On your selection", under the tree, always (so the page never jumps): each piece of media on the selected games once, its tick
   * box (✓ on every one; a hashed box on some, which puts it on the rest), a footnote when other games have it too, Remove from selection. */
  selection(keys) {
    const ro = App.readOnly(), n = keys.length;
    const head = t => '<div class="row" style="gap:8px;align-items:baseline"><h2 class="ds-h2" data-byev-selt>' + esc(t) + '</h2><span class="grow"></span>' + (n ? '<button class="linkish" data-act="byevClear" data-fid="byev-clear">Clear the selection</button>' : '') + '</div>';
    if (!n) { BYEV._selMedia = []; return '<section class="panel byev-selp" data-byev-selp aria-label="On your selection"><div class="panel-b stack" style="gap:8px">' + head('On your selection') + '<p class="muted" data-byev-selnone>Nothing selected. Click a game, shift-click to add more, draw a box around several, or click an open bubble to select every game under it.</p></div></section>'; }
    const L = BYEV._selMedia = C.byEventSelMedia(App.M, keys, { past: !!App.ui.byevPast }), notes = [];
    const one = n === 1 ? App.M.eventByKey[keys[0]] : null, title = one ? 'On ' + one.name : 'On ' + n + ' selected games';
    const li = x => {
      const some = x.games.length + ' of ' + n, rest = n - x.games.length;
      const tick = x.all ? '<span class="byev-tick all" role="img" aria-label="On every selected game" title="On every selected game">' + icon('check', 'ico-sm') + '</span>'
        : ro ? '<span class="byev-tick some" role="img" aria-label="' + esc('On ' + some + ' selected games') + '" title="' + esc('On ' + some + ' selected games') + '"></span>'
        : '<button class="byev-tick some" data-act="byevRest" data-id="' + esc(x.id) + '" aria-label="' + esc('Put ' + x.label + ' on the other ' + plural(rest, 'selected game')) + '" title="' + esc('On ' + some + ' selected games. Press to put it on the other ' + rest + '.') + '" data-fid="byev-rest-' + esc(x.id) + '"></button>';
      let fn = ''; if (x.others) { notes.push(x.label + ' is also on ' + plural(x.others, 'other game') + '.'); fn = '<sup class="byev-fnn" title="' + esc(notes[notes.length - 1]) + '">' + notes.length + '</sup>'; }
      return '<li class="byev-f byev-si" draggable="' + !ro + '" data-byev-media="' + esc(x.id) + '" data-byev-si="' + esc(x.id) + '">' + tick + '<span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(x)) + '">' + icon(BYEV.ico(x), 'ico-sm') + '</span>' +
        '<span class="byev-fn"><b' + MEDIAGO.attr(x.id) + '>' + esc(x.label) + fn + '</b><span>' + esc(BYEV.word(x) + (x.n > 1 ? ' · ' + plural(x.n, 'picture') : '') + (x.all ? '' : ' · on ' + some)) + '</span></span>' +
        MROLE.html(x.ids, { name: x.label, kind: x.kind, whole: true }, 'sel-' + x.id) +  // Q-152: what it is and its machines
        (ro ? '' : '<button class="btn xs ghost" data-act="byevSelOff" data-id="' + esc(x.id) + '" title="Takes it off every selected game" data-fid="byev-seloff-' + esc(x.id) + '">Remove from selection</button>') + '</li>';
    };
    const rows = L.map(li).join('');
    return '<section class="panel byev-selp" data-byev-selp aria-label="' + esc(title) + '"><div class="panel-b stack" style="gap:8px">' + head(title) +
      (rows ? '<ul class="byev-fl" data-byev-sellist>' + rows + '</ul>' : '<p class="muted" data-byev-selempty>' + esc(n > 1 ? 'No media on these games yet.' : 'No media on this game yet.') + '</p>') +
      (notes.length ? '<ol class="byev-notes" data-byev-notes>' + notes.map(t => '<li>' + esc(t) + '</li>').join('') + '</ol>' : '') + '</div></section>';
  },
  /** Q-151: the playback area under "On your selection", always: one game's panel (BYEV.game), several games' columns, or a quiet line. */
  playback(keys) {
    if (keys.length === 1) return BYEV.game(keys[0]);
    if (!keys.length) return '<section class="panel byev-pba" data-byev-pba aria-label="Playback systems"><div class="panel-b stack" style="gap:8px"><h2 class="ds-h2">Playback systems</h2><p class="muted" data-byev-pbanone>Select games to see their playback systems here.</p></div></section>';
    const ro = App.readOnly(), n = keys.length, S = C.byEventSelSystems(App.M, keys);
    const cols = S.map(c => '<div class="byev-sys" data-byev-selsys="' + esc(c.key) + '"><div class="byev-sh"><span class="pbs-shk"><b>' + esc(c.kind) + '</b>' + MACH.hand(c) + '</span><span>' + esc(c.name) + '</span>' +
      '<span data-byev-colof>' + esc(c.games.length === n ? 'On every selected game' : 'On ' + c.games.length + ' of ' + n + ' selected games') + '</span></div>' +
      '<ul class="byev-fl">' + (c.media.map(m => '<li class="byev-f" draggable="' + !ro + '" data-byev-media="' + esc(m.id) + '"><span class="ef-look fk-board" role="img" aria-label="' + esc(BYEV.word(m)) + '">' + icon(BYEV.ico(m), 'ico-sm') + '</span>' +
        '<span class="byev-fn"><b' + MEDIAGO.attr(m.id) + '>' + esc(m.label) + '</b><span>' + esc(BYEV.word(m)) + '</span></span>' +
        (m.on === c.games.length ? '<span class="byev-ok" role="img" aria-label="On every one" title="Plays here on every selected game that has it">' + icon('check', 'ico-sm') + '</span>' : '<span class="byev-of" data-byev-of>' + esc('on ' + m.on + ' of ' + c.games.length) + '</span>') + '</li>').join('') || '<li class="muted byev-none">Nothing here.</li>') + '</ul>' +
      (ro ? '' : BYEV.zone('selsys|' + c.key, 'Drop here')) + '</div>').join('');
    return '<section class="panel byev-game byev-pba" data-byev-pba data-byev-many="' + esc(n) + '" aria-label="' + esc('Playback systems · ' + n + ' selected games') + '"><div class="panel-b stack" style="gap:12px">' +
      '<div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h2 class="ds-h2">' + esc('Playback systems · ' + n + ' selected games') + '</h2><span class="grow"></span><button class="linkish" data-act="byevClear" data-fid="byev-clear-2">Clear the selection</button></div>' +
      '<p class="muted">Drop on a playback system to play it there on every selected game that has it, or on the box below for every selected game.</p>' +
      (cols ? '<div class="byev-cols">' + cols + '</div>' : '<p class="muted">No playback systems at these games.</p>') + (ro ? '' : BYEV.zone('sel|', 'Drop on selected games (' + n + ')')) + '</div></section>';
  },
  /** Q-151: one save for several games' plans (Core.byEventSel*: [{ ev, plan }]), so one Undo restores them all. */
  /** One game's ad put there by hand: its sponsor stops asking for the rest of its games (SPON.picked). A group's drop doesn't count. */
  adPicked(tx, plan, ev) { const r = ev && plan.adOn && plan.adOn.length ? (App.M.db['Event Files'] || []).find(x => x['Ad Key'] === plan.ad && x['Sponsor Key']) : null; if (r) SPON.picked(tx, r['Sponsor Key']); },
  saveMany(what, plans, fill) { Store.commit(what, tx => BYEV.putPlans(tx, plans, [], fill)); },
  putPlans(tx, plans, used, fill) {
    const ops = C.adPlanOps(App.M, plans, () => { const key = H.newKey('Event Files', used); used.push(key); return key; }, App.now());
    ops.puts.forEach(r => tx.put('Event Files', r));
    ops.patches.forEach(x => tx.patch('Event Files', x.key, x.fields));
    ops.dels.forEach(k => tx.del('Event Files', k));
    if (!fill) plans.forEach(({ ev, plan }) => BYEV.adPicked(tx, plan, ev));
  },
  /** Q-151: media on the selection (zone: BYEV.selZone's), one save, one toast with Undo that says how many games. */
  placeSel(z, id) {
    const m = BYEV.media(id), p = C.byEventSelDrop(App.M, z.keys, m, z.sys);
    if (!p.ok) { UI.toast(p.msg, 'err'); return; }
    if (p.already) { UI.toast(p.msg); return; }
    const sysName = z.sys && App.M.boardByKey && App.M.boardByKey[z.sys] ? App.M.boardByKey[z.sys].name : '';
    BYEV.saveMany((sysName ? 'Play on ' + sysName : 'Put on ' + plural(z.keys.length, 'selected game')) + ': ' + p.label, p.plans);
    BYEV.st().sel = ''; UI.render();
    const ads = p.plans.filter(x => x.plan.adOn && x.plan.adOn.length);
    UI.toast(C.byEventSelToast(p, sysName ? sysName + ' at' : '') + (ads.length ? BYEV.adToast(ads[0].plan, ads.length) : ''), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** The media beside the tree: Find, the kinds, then each piece once (press it, then press where it goes; or drag it). */
  aside(games) {
    // Q-075 (his Dec 4 words): every piece of media in the Library the picked bubble's playback systems can play; nothing picked: any of them
    const s = BYEV.st(), q = C.norm(s.q), p = BYEV.pick(games || []), all = C.byEventPlayable(BYEV.mediaList(), C.byEventSystemsFor(App.M, p ? p.keys : null)), ro = App.readOnly();
    // Q-075 part 2: pressed media stays listed (and its note true) when the new pick's systems can't play it, until it is placed or Esc
    const held = s.sel && !all.some(x => x.id === s.sel) ? BYEV.media(s.sel) : null;
    const keys = BYEV.keys(games), onlyIds = s.only && keys.length ? C.playbackOnlyIds(App.M, { games: keys }) : null, nOff = all.filter(x => !x.games.length).length;  // Q-151: Only on selected
    const L = (held ? [held] : []).concat(all.filter(x => (s.kind === 'all' || x.kind === s.kind) && (!s.off || !x.games.length) && (!onlyIds || x.ids.some(i => onlyIds.indexOf(i) >= 0)) && (!q || C.norm(x.label).indexOf(q) >= 0)));
    const kinds = UI.rangeSeg('byevKind', 'byevKind', s.kind, BYEV.KINDS.filter(k => k[0] === 'all' || k[0] === s.kind || all.some(x => x.kind === k[0])), 'Show');
    // the mockup's two toggles under the kinds, as on Playback Systems: Not on a game (its count), Only <the picked bubble>
    const where = '<div class="row" style="gap:8px;flex-wrap:wrap" role="group" aria-label="Which media">' +
      '<button class="btn xs' + (s.off ? ' on' : '') + '" data-act="byevOffOnly" aria-pressed="' + s.off + '" data-fid="byev-offonly">Not on a game <span class="pbs-n">' + nOff + '</span></button>' +
      '<button class="btn xs' + (onlyIds ? ' on' : '') + '" data-act="byevOnly" aria-pressed="' + !!onlyIds + '" data-fid="byev-only"' + (keys.length ? ' title="The media on the selected games"' : ' disabled title="Select games first"') + '>Only on selected</button></div>';
    // a div, not a button: Chrome never starts a drag from inside a button. Enter (data-enter) and a click both press it.
    const li = (x, g) => '<li' + (g ? ' class="byev-fi" data-byev-fin="' + esc(g.key) + '" style="--d:' + esc(g.depth + 1) + '"' : '') + '><div class="byev-m' + (s.sel === x.id ? ' sel' : '') + '" role="button" tabindex="0" draggable="' + !ro + '" data-byev-media="' + esc(x.id) + '" data-act="byevSel" data-enter="byevSel" data-id="' + esc(x.id) + '" aria-pressed="' + (s.sel === x.id) + '" data-fid="byev-m-' + esc(x.id) + '">' +
      '<span class="ef-look fk-board" aria-hidden="true">' + icon(BYEV.ico(x), 'ico-sm') + '</span><span class="byev-fn"><b' + MEDIAGO.attr(x.id) + '>' + esc(x.label) + '</b><span>' + esc(BYEV.word(x) + (x.n > 1 ? ' · ' + plural(x.n, 'picture') : '') + BYEV.allYear(x) + BYEV.adLine(x) + ' · ' + (x === held ? (p ? p.name + '’s' : 'Your') + ' playback systems can’t play it' : x.games.length ? 'on ' + plural(x.games.length, 'game') : 'Not on a game yet') + STAY.word(x)) + '</span></span></div></li>';
    const F = BYEV.folders(L, held);  // Q-153: by Drive folder
    const sel = s.sel ? BYEV.media(s.sel) : null;
    const how = sel ? '<p class="note" role="status" data-byev-selnote>Now press where <b>' + esc(sel.label) + '</b> goes: a sport, school, boys or girls, a game or a playback system. Esc to stop.</p>' + BYEV.seasonLine(sel) + STAY.tick(sel) : '';
    const add = '<button class="btn sm" data-act="libAdd" data-fid="lib-add"' + (ro ? ' disabled title="This school year is closed."' : '') + '>' + icon('plus', 'ico-sm') + 'Add…</button>';  // Q-076
    return '<aside class="panel byev-aside" aria-label="Media"><div class="panel-b stack" style="gap:8px"><div class="row" style="gap:8px;align-items:center"><h2 class="ds-h2">Media</h2><span class="grow"></span>' + add + '</div>' +
      '<p class="muted">' + esc(ro ? 'This school year is closed.' : 'Drag onto a sport, school, boys or girls, a game or a playback system. Or press one, then press where it goes.') + '</p>' +
      '<input class="inp" type="search" placeholder="Find media" aria-label="Find media" data-input="byevQ" data-fid="byev-q" value="' + esc(s.q) + '">' + kinds + where + how +
      '<p class="muted" style="font-size:12px" data-byev-can>' + esc(p ? 'What ' + p.name + '’s playback systems can play' : 'What your playback systems can play') + '</p>' +
      BYEV.folderBar(F) + MFOLD.note() +
      '<ul class="byev-ml" data-byev-list>' + BYEV.logos(s, q, onlyIds) + (BYEV.folderList(F, L, held, li) || '<li class="muted">' + esc(all.length ? (F.archived ? 'Only archived media matches. Show the archive to see it.' : 'Nothing matches.') : p ? 'Nothing in the Library that ' + p.name + '’s playback systems can play.' : 'No media in the Library yet. Add some with Import media and scripts… on Library › Media, or on a game’s Display tab.') + '</li>') + '</ul>' +
      '<p class="muted" style="font-size:12px">' + esc((L.length - (held ? 1 : 0) - F.archived) + ' of ' + plural(all.length, 'media', 'media')) + '</p>' + STAY.list() + '</div></aside>';
  },
  logos(s, q, onlyIds) {
    const x = !/^(all|still)$/.test(s.kind) || s.off || onlyIds || (q && 'logos'.indexOf(q) < 0) ? '' : LOGOS.html('byev-logos-go');
    return x ? '<li data-byev-logos><div class="byev-m logos-m">' + x + '</div></li>' : '';
  },
  /** Q-153: the small list by Drive folder (Core.mediaListFolders), the archive hidden until shown (App.ui.byevArchive). */
  folders(L, held) { return C.mediaListFolders(L.filter(x => x !== held), MFOLD.map(), { archive: !!App.ui.byevArchive, M: App.M }); },
  /** Q-153: Fold all / Open all and Show the archive, over the small list. */
  folderBar(F) {
    if (!F.groups.length && !F.archived && !App.ui.byevArchive) return '';
    const fold = App.ui.byevFold || {}, shut = F.groups.filter(g => g.folder && fold[g.key]).map(g => g.path);
    const anyOpen = F.groups.some(g => !fold[g.key] && !(g.folder && shut.some(p => p !== g.path && MFOLD.under(g.path, p))));  // a subfolder under a folded folder isn't showing
    BYEV._fkeys = F.groups.map(g => g.key);
    const all = F.groups.length ? '<button class="linkish" data-act="byevFoldAll" data-open="' + (anyOpen ? '' : '1') + '" data-fid="byev-fold-all">' + (anyOpen ? 'Fold all' : 'Open all') + '</button>' : '';
    const arch = F.archived || App.ui.byevArchive ? '<button class="btn xs' + (App.ui.byevArchive ? ' on' : '') + '" data-act="byevArchive" aria-pressed="' + !!App.ui.byevArchive + '" data-fid="byev-archive" title="Media under the top folder named Archives or Archived">' + (App.ui.byevArchive ? 'Hide the archive' : 'Show the archive (' + F.archived + ')') + '</button>' : '';
    return '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center" data-byev-fbar>' + all + '<span class="grow"></span>' + arch + '</div>';
  },
  /** Q-153: the media held over (pressed, not playable here) first, then each folder's header (▾/▸, its icon, its name, its count with its
   * subfolders') and its media; a folded folder hides its media and its subfolders. */
  folderList(F, L, held, li) {
    const by = {}; L.forEach(x => { by[x.id] = x; });
    const fold = App.ui.byevFold || {}, shut = F.groups.filter(g => g.folder && fold[g.key]).map(g => g.path);
    let out = held ? li(held) : '';
    F.groups.forEach(g => {
      if (g.folder && shut.some(p => p !== g.path && MFOLD.under(g.path, p))) return;
      const off = !!fold[g.key];
      out += '<li class="byev-fh" data-byev-fgroup="' + esc(g.key) + '"' + (g.folder ? ' data-byev-fpath="' + esc(g.path) + '"' : '') + ' style="--d:' + esc(g.depth) + '">' +
        '<button class="icon-btn sm lib-fold" data-act="byevFold" data-k="' + esc(g.key) + '" data-fid="byev-fold-' + esc(g.key) + '" aria-expanded="' + !off + '" aria-label="' + esc((off ? 'Open ' : 'Fold ') + g.title) + '">' + (off ? '▸' : '▾') + '</button>' +
        (g.folder ? '<span class="lib-fico" aria-hidden="true">' + icon('folder', 'ico-sm') + '</span>' : '') + '<b>' + esc(g.title) + '</b><span class="pbs-n">' + esc(g.n) + '</span></li>';
      if (!off) g.rows.forEach(id => { if (by[id]) out += li(by[id], g); });
    });
    return out;
  },
  /** A drop (or a press) on a zone: Core.byEventDrop says what changes; one save, one toast with Undo. */
  place(zone, id) {
    BYEV.deck(null);  // the preview goes with the press or the drop
    if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
    const p = String(zone || '').split('|'), m = BYEV.media(id), z = BYEV.selZone(zone);
    if (z && (p[0] !== 'game' || z.keys.length > 1)) return BYEV.placeSel(z, id);  // Q-151: on every selected game
    if (p[0] === 'grp') return BYEV.placeGroup(p.slice(1).join('|'), m);
    const ev = p[1], sys = p[0] === 'sys' ? p[2] : '';
    const plan = C.byEventDrop(App.M, ev, m, sys);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    if (plan.already) { UI.toast(plan.msg); return; }
    const G = C.byEventGame(App.M, ev), sysName = sys ? (G.systems.find(x => x.key === sys) || {}).name : '';
    BYEV.save((sys ? 'Play on ' + sysName + ': ' : 'Put on ' + App.M.eventByKey[ev].name + ': ') + plan.label, plan, ev);
    BYEV.st().sel = ''; BYEV.setPicks([ev]); UI.render();  // Q-151: the game it went on is the selection
    UI.toast((plan.boardAlready ? plan.msg : sys ? plan.label + ' is now on ' + sysName + '.' : C.byEventGameToast(App.M, ev, m)) + BYEV.adToast(plan), '', 6000, { label: 'Undo', run: () => Store.undoStep() });  // Q-156: as the card said
  },
  /** One save for a plan: new rows (on the game ev, or a rule's with no game), Data patches, removed rows. */
  save(what, plan, ev) {
    const used = [], now = App.now(), year = (ev && App.M.eventByKey[ev] && App.M.eventByKey[ev].row['School Year']) || App.M.year;
    Store.commit(what, tx => {
      (plan.add || []).forEach(a => { const key = H.newKey('Event Files', used); used.push(key); tx.put('Event Files', C.byEventNewRow({ key, year, event: ev || '', kind: a.kind || a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now, from: a.from, data: a.data })); });  // Q-075: a Library Media file goes on as a Board row
      C.byEventAdRows(App.M, plan, () => { const key = H.newKey('Event Files', used); used.push(key); return key; }, now).forEach(r => tx.put('Event Files', r));
      (plan.patch || []).forEach(x => tx.patch('Event Files', x.key, { Data: x.Data }));
      (plan.remove || []).forEach(k => tx.del('Event Files', k));
      BYEV.adPicked(tx, plan, ev);
    });
  },
  /** Q-073 part 6: media on a group's bubble is a rule for every coming game under it, games added later too. */
  placeGroup(key, m) {
    const games = C.byEventGames(App.M, { past: !!App.ui.byevPast }), g = C.byEventGroupOf(BYEV.treeOf(games), key);  // Q-150: the page's tree (under a venue, the rule stays at that venue)
    if (!g) { UI.toast('That group isn’t there any more.', 'err'); return; }
    const plan = C.byEventGroupDrop(App.M, g, m);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    if (plan.already) { UI.toast(plan.msg); return; }
    BYEV.save('Every ' + g.name + ' game: ' + plan.label, plan, '');
    BYEV.st().sel = ''; UI.render();
    const fresh = plan.games - plan.had;
    UI.toast((plan.boardAlready ? plan.msg : C.byEventDropToast(plan)) + BYEV.adToast(plan), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    return fresh;
  },
  /** The drop zone under the pointer: a zone itself, or anywhere in a system's column (its Drop here box). */
  zoneAt(t) {
    if (!t || !t.closest) return null;
    const z = t.closest('[data-byev-drop]'); if (z) return z;
    const col = t.closest('[data-byev-sys],[data-byev-selsys]'); return col ? col.querySelector('[data-byev-drop]') : null;  // Q-151: a several-game column too
  },
  esc() { BYEV.deck(null); const s = BYEV.st(); if (!s.sel) return false; s.sel = ''; UI.render(); return true; }
};
/* Q-150 (his Dec 11 design): the Media Organizer, a place of its own in ☰ (face pbs). The title, then Sort by venue · Sort by sport · Sort by
 * playback (remembered: App.ui.byevSort), then Hide past games and Help. Venue and sport are By event's tree (venue: a row of venues on top);
 * playback is Playback Systems' screen (PBS.page), drawn inside this page. */
Views['e-byevent'] = {
  render() {
    const sort = BYEV.sort(), seg = UI.rangeSeg('byevSort', 'byevSort', sort, BYEV.SORTS, 'Sort');
    const head = btn => '<div class="page-head"><h1 class="page-title">Media Router</h1>' + seg + '<span class="grow"></span>' + btn + '</div>';
    if (sort === 'playback') { const P = PBS.page(); return '<div class="ds pbs-page byev-page" data-mo-sort="playback">' + head(P.hide) + P.body + '</div>'; }
    const games = C.byEventGames(App.M, { past: !!App.ui.byevPast }), any = (App.M.boards || []).some(b => b.active && C.boardIsMachine(b));
    const hide = !App.ui.byevPast, past = '<button class="btn sm' + (hide ? ' on' : '') + '" data-act="byevPast" aria-pressed="' + hide + '" data-fid="byev-past">Hide past games</button>';  // Q-075 part 2: as Playback Systems (the mockup's toggle)
    const lead = '<p class="set-lead" data-byev-lead><b>' + esc(!any ? 'No playback systems yet.' : sort === 'venue' ? 'Drop media on a game, on one of its playback systems, or on a venue, sport, school, boys or girls to put it on every coming game under it at that venue.' : 'Drop media on a game, on one of its playback systems, or on a sport, school, boys or girls to put it on every coming game under it.') + '</b> ' +
      esc(any ? (sort === 'venue' ? 'Pick a venue, then a sport, then a game.' : 'Pick a sport, then a game.') + ' Games show here when their venue has playback systems; games added later get what is on ' + (sort === 'venue' ? 'their venue and on their sport, school, boys or girls there.' : 'their sport.') : 'Add them in Settings › General › Playback Systems (Daktronics Playback, NDI Playback Engine, Switcher or Replay); their venue’s games then show here.') + '</p>';
    const keys = BYEV.keys(games);  // Q-151: the selection (the picks, else the open game)
    const main = any ? (games.length ? BYEV.tree(games) : '<p class="muted" data-byev-empty>No coming games at a venue with playback systems.</p>' + BYEV.missing()) + BYEV.selection(keys) + BYEV.playback(keys) : '';
    return '<div class="ds byev-page" data-mo-sort="' + esc(sort) + '">' + head(past) + lead +
      '<div class="byev">' + '<div class="byev-main">' + main + '</div>' + BYEV.aside(games) + '</div></div>';
  },
  /** Q-075 part 2: the curved lines (they measure the bubbles), then a game just opened comes into view once it has unfolded. */
  after() {
    if (BYEV.sort() === 'playback') { PBS.after(); return; }  // Q-150: Playback Systems' lines and its panel
    BYEV.wires();
    BYEV.rise();
    const s = BYEV.st(); if (!s.unfold) return;
    s.unfold = '';
    const p = $('[data-byev-game]');
    if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest', behavior: UI.scrollHow() });
  }
};
Object.assign(Act, {
  /** Q-150: Sort by venue · sport · playback (remembered). The picked bubble goes (its key names the other tree); an open game stays open. */
  byevSort(el) {
    const v = el.dataset.v; if (v === BYEV.sort()) return;
    App.ui.byevSort = v; App.ui.byevPath = ''; BYEV.deck(null); PBS.card(null);
    const s = BYEV.st(); s.sel = ''; s.anim = -1; PBS.st().sel = '';
    App.persistUI(); UI.render();
    const b = $('[data-act="byevSort"][data-v="' + cssv(v) + '"]'); if (b) b.focus();
  },
  /** Q-153: a folder of the small list folds (its media and subfolders fade and slide up) or opens; remembered (App.ui.byevFold). */
  byevFold(el) {
    const key = el.dataset.k, fold = App.ui.byevFold || {}, shut = !!fold[key];
    const head = $$('[data-byev-list] [data-byev-fgroup]').find(h => h.dataset.byevFgroup === key), path = head && head.dataset.byevFpath;
    const mine = () => {
      const heads = $$('[data-byev-list] [data-byev-fgroup]'), subs = path ? heads.filter(h => h.dataset.byevFgroup !== key && MFOLD.under(h.dataset.byevFpath || '\u0000', path)).map(h => h.dataset.byevFgroup) : [];
      return $$('[data-byev-list] li').filter(li => li.dataset.byevFin === key || subs.indexOf(li.dataset.byevFin) >= 0 || subs.indexOf(li.dataset.byevFgroup) >= 0);
    };
    const set = () => { const f = Object.assign({}, App.ui.byevFold || {}); if (shut) delete f[key]; else f[key] = true; App.ui.byevFold = f; App.persistUI(); UI.render(); const b = $('[data-fid="byev-fold-' + cssv(key) + '"]'); if (b) b.focus({ preventScroll: true }); };
    if (shut) { set(); MFOLD.in(mine()); } else MFOLD.out(mine(), set);
  },
  /** Q-153: Fold all / Open all over the small list's folders. */
  byevFoldAll(el) {
    const open = !!el.dataset.open, keys = (BYEV._fkeys || []).slice();
    const items = () => $$('[data-byev-list] li.byev-fi, [data-byev-list] li.byev-fh').filter(li => !li.dataset.byevFgroup || (li.dataset.byevFpath || '').indexOf(' › ') >= 0);
    const set = () => {
      const f = open ? {} : Object.assign({}, App.ui.byevFold || {}); if (!open) keys.forEach(k => { f[k] = true; });
      App.ui.byevFold = f; App.persistUI(); UI.render(); const b = $('[data-fid="byev-fold-all"]'); if (b) b.focus({ preventScroll: true });
    };
    if (open) { set(); MFOLD.in(items()); } else MFOLD.out(items(), set);
  },
  /** Q-153: Show the archive (N) / Hide the archive (remembered). */
  byevArchive() { App.ui.byevArchive = !App.ui.byevArchive; App.persistUI(); UI.render(); const b = $('[data-fid="byev-archive"]'); if (b) b.focus(); },
  byevPick(el) {
    const s = BYEV.st(); if (s.sel && el.dataset.byevDrop) { const id = s.sel; BYEV.place(el.dataset.byevDrop, id); return; }  // Q-073 part 6: pressed media goes on the group
    Act._byevPick(el);
  },
  /** Q-151 (his Dec 11 design): a click on a closed bubble opens it (a school's also selects all its games); a click on an open one selects
   * every game under it and it stays open; a double click closes it back to its parent and clears the selection. One click never both opens
   * and closes: the second click is told by timing (the first click's redraw replaced the element, so the browser's dblclick never comes). */
  _byevPick(el, e) {
    const k = el.dataset.k, cur = App.ui.byevPath || '', t = Date.now(), last = BYEV._click || {};
    const dbl = (e && e.detail > 1) || (last.k === k && t - last.t < BYEV.DBL_MS);
    BYEV._click = dbl ? null : { k, t };
    const games = C.byEventGames(App.M, { past: !!App.ui.byevPast }), n = BYEV.node(k, games), isOpen = cur === k || cur.indexOf(k + '|') === 0;
    if (dbl) { App.ui.byevPath = k.split('|').slice(0, -1).join('|'); BYEV.st().anim = -1; BYEV.setPicks([]); }
    else if (isOpen) BYEV.setPicks(n ? n.games : []);
    else {
      App.ui.byevPath = k; App.persistUI();
      BYEV.st().anim = UI.inputKind !== 'key' ? k.split('|').length : -1;  // Q-075 part 2: the row under it pops in and its lines grow, once (a key: just there, § 9)
      if (n && n.level === 'school') BYEV.setPicks(n.games);
    }
    App.persistUI(); UI.render(); const b = $('[data-byev-node="' + cssv(k) + '"]'); if (b) b.focus({ preventScroll: true });
  },
  /** Q-151: a click selects the game alone (and opens it, as before); again: nothing selected. Shift-click adds it or takes it out. */
  byevGame(el, e) {
    const s = BYEV.st(), ev = el.dataset.event;
    if (s.sel) { const id = s.sel; BYEV.place('game|' + ev, id); return; }
    const cur = BYEV.keys();
    if (e && e.shiftKey) BYEV.setPicks(cur.indexOf(ev) >= 0 ? cur.filter(k => k !== ev) : cur.concat([ev]));
    else BYEV.setPicks(cur.length === 1 && cur[0] === ev ? [] : [ev]);
    s.unfold = App.ui.byevGame; UI.render();  // Q-075 part 2: it unfolds, then after() brings it into view
    const b = $('[data-byev-gamebtn="' + cssv(ev) + '"]'); if (b) b.focus({ preventScroll: true });
  },
  byevClose() { const ev = App.ui.byevGame; BYEV.setPicks([]); UI.render(); const b = ev && $('[data-byev-gamebtn="' + cssv(ev) + '"]'); if (b) b.focus(); },
  byevPast() { App.ui.byevPast = !App.ui.byevPast; App.persistUI(); UI.render(); const b = $('[data-fid="byev-past"]'); if (b) b.focus(); },  // Q-075 part 2: Hide past games, pressed while past games are hidden
  byevOffOnly() { const s = BYEV.st(); s.off = !s.off; UI.render(); const b = $('[data-fid="byev-offonly"]'); if (b) b.focus(); },
  byevOnly() { const s = BYEV.st(); s.only = !s.only; UI.render(); const b = $('[data-fid="byev-only"]'); if (b) b.focus(); },
  byevKind(el) { BYEV.st().kind = el.dataset.v; UI.render(); const b = $('.byev-aside [data-act="byevKind"][data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus(); },
  byevQ(el) { BYEV.st().q = el.value; UI.render(); const b = $('[data-fid="byev-q"]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } },
  byevSel(el) {
    const s = BYEV.st(), id = el.dataset.id; s.sel = s.sel === id ? '' : id; UI.render();
    const b = $('[data-act="byevSel"][data-id="' + cssv(id) + '"]'); if (b) b.focus();
  },
  byevPlace(el) {
    const s = BYEV.st(); if (!s.sel) { UI.toast('Press media in the list first, or drag it here.'); return; }
    const id = s.sel; BYEV.place(el.dataset.zone, id);
  },
  byevOff(el) {
    const ev = el.dataset.event, sys = el.dataset.sys, plan = C.byEventOff(App.M, ev, el.dataset.key, sys);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    const G = C.byEventGame(App.M, ev), x = G.items.find(i => i.key === el.dataset.key), name = (G.systems.find(s => s.key === sys) || {}).name || 'that playback system';
    BYEV.save('Off ' + name + ': ' + (x ? x.label : 'media'), plan, ev);  // a rule's media: this game's own copy (Q-073 part 6)
    UI.render();
    const left = x && x.on.length === 1;
    UI.toast((x ? x.label : 'It') + ' is off ' + name + '.' + (plan.adOff ? ' It’s off the game’s run of show and its sponsor’s games too.' : left ? ' It stays on the game, not playing.' : ''), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const z = $('[data-byev-sys="' + cssv(sys) + '"] .byev-dz'); if (z) z.focus();
  },
  /** Q-108: a piece's output on an NDI Playback Engine, or its player on a TriCaster: for one game, or for every game a group's media reaches (no data-event). */
  mediaOutput(el) {
    const d = el.dataset, n = el.value, where = n === 'default' ? 'the default player' : C.mediaOutName(n), plan = d.event ? C.byEventOutput(App.M, d.event, d.key, d.sys, n) : C.byEventRuleOutput(App.M, d.key, d.sys, n);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); UI.render(); return; }
    BYEV.save(where + ': ' + plan.label, plan, d.event || ''); UI.render();
    UI.toast(plan.label + ' plays on ' + where + (plan.own ? ' at this game only.' : plan.group ? ' at every ' + plan.group.name + ' game it reaches.' : '.'), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  stayMark(el) { STAY.save(JSON.parse(el.dataset.ids), el.dataset.label, el.checked); },
  stayOff(el) {
    STAY.save(JSON.parse(el.dataset.ids), el.dataset.label, false);
    const b = $('[data-act="stayOff"]') || $('.byev-aside input[type="search"]'); if (b) b.focus();
  },
  /** VIDEOS_1.md: what a video does at its end, or its sound: for one game, or every game a group's video reaches (no data-event). */
  mediaVideo(el) {
    const d = el.dataset, set = d.what === 'sound' ? { sound: el.value !== 'off' } : { end: el.value }, plan = d.event ? C.byEventVideo(App.M, d.event, d.key, set) : C.byEventRuleVideo(App.M, d.key, set);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); UI.render(); return; }
    const w = el.options[el.selectedIndex].text;
    BYEV.save(w + ': ' + plan.label, plan, d.event || ''); UI.render();
    UI.toast(plan.label + ' · ' + w + (plan.own ? ', at this game only.' : plan.group ? ', at every ' + plan.group.name + ' game it reaches.' : '.'), '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Q-073 part 6: stop a group's rule: off every game it reached; a game's own copy stays. */
  byevStop(el) {
    const plan = C.byEventRuleStop(App.M, el.dataset.id);
    if (!plan.ok) { UI.toast(plan.msg, 'err'); return; }
    BYEV.save('Stop on every ' + plan.group.name + ' game: ' + plan.label, plan, '');
    UI.render();
    UI.toast(plan.label + ' is off every ' + plan.group.name + ' game it reached. Games with their own copy keep it.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const b = $('[data-byev-rules] [data-act="byevStop"]') || $('[data-byev-node].on'); if (b) b.focus();
  },
  /** Q-151: Clear the selection. */
  byevClear() { BYEV.setPicks([]); UI.render(); const b = $('[data-byev-tree] .byev-b.on') || $('[data-act="byevSort"][aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); },
  /** Q-151: the hashed box: the media goes on the selected games that don't have it (one save, one Undo). */
  byevRest(el) {
    const keys = BYEV.keys(), x = (BYEV._selMedia || []).find(m => m.id === el.dataset.id); if (!x) return;
    BYEV.placeSel({ keys, sys: '' }, x.id);
    const b = $('[data-byev-si="' + cssv(x.id) + '"] .byev-tick'); if (b) b.focus();
  },
  /** Q-151: Remove from selection: off every selected game (a rule's media: each keeps its own copy that plays nowhere). */
  byevSelOff(el) {
    const keys = BYEV.keys(), x = (BYEV._selMedia || []).find(m => m.id === el.dataset.id); if (!x) return;
    const p = C.byEventSelRemove(App.M, keys, x.ids);
    if (!p.ok) { UI.toast(p.msg, 'err'); return; }
    BYEV.saveMany('Remove from selection: ' + p.label, p.plans);
    UI.render();
    UI.toast(C.byEventSelRemoveToast(p), '', 6000, { label: 'Undo', run: () => Store.undoStep() });  // Finish #23: a kept copy plays nowhere so the rule stays off
    const b = $('[data-fid="byev-clear"]'); if (b) b.focus();
  }
});
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.stayList !== undefined) App.tmp.stayOpen = d.open; }, true);
['mediaOutput', 'mediaVideo', 'stayMark', 'stayOff', 'byevPlace', 'byevOff', 'byevStop', 'byevRest', 'byevSelOff'].forEach(a => EDIT_ACTS.add(a));
/* Dragging media (from the list, or from a game's column) onto a game's bubble, a system's column or the game's box. */
document.addEventListener('dragstart', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-byev-media]'); if (!el || !BYEV.on()) return;
  BYEV.st().drag = el.dataset.byevMedia;
  try { e.dataTransfer.setData('text/plain', el.dataset.byevMedia); e.dataTransfer.effectAllowed = 'copy'; } catch (x) { /* old browsers */ }
});
document.addEventListener('dragover', e => {
  const s = App.tmp.byev; if (!s || !s.drag) return;
  const z = BYEV.zoneAt(e.target); if (!z) { BYEV.deck(null); return; }
  e.preventDefault(); try { e.dataTransfer.dropEffect = 'copy'; } catch (x) { /* fine */ }
  if (!z.classList.contains('over')) { $$('.byev-page .over').forEach(x => x.classList.remove('over')); z.classList.add('over'); }
  BYEV.deck(z, s.drag);  // Q-075 part 2: the drop preview follows the drag
});
document.addEventListener('dragend', () => { const s = App.tmp.byev; if (s) s.drag = ''; BYEV.deck(null); $$('.byev-page .over').forEach(x => x.classList.remove('over')); });
document.addEventListener('drop', e => {
  const s = App.tmp.byev; if (!s || !s.drag) return;
  const z = BYEV.zoneAt(e.target); BYEV.deck(null); if (!z) return;
  e.preventDefault(); const id = s.drag; s.drag = ''; z.classList.remove('over');
  BYEV.place(z.dataset.byevDrop, id);
});
/* Q-075 part 2: with media pressed, pointing at a place shows the same preview (mouse only); nothing pressed or another screen: none. */
document.addEventListener('pointerover', e => {
  const s = App.tmp.byev; if (!s || s.drag || e.pointerType !== 'mouse') return;
  if (!s.sel || !BYEV.on()) { if (BYEV._deckZ) BYEV.deck(null); return; }
  BYEV.deck(BYEV.zoneAt(e.target), s.sel);
});
/* Q-151: draw a box on the empty part of the page (press, drag, let go) to select every game card it touches; Shift adds to the selection.
 * A plain click there clears the selection. Mouse or pen only (a finger scrolls the page). Never from a button, a box, the media list or a
 * panel. */
BYEV.BOX_MIN = 4;  // px: less than this between press and let go is a click
BYEV.boxFrom = t => !!(t && t.closest && BYEV.on() && t.closest('.byev-page') && !t.closest('button, input, select, textarea, a, label, [role="button"], [data-byev-media], .panel, .page-head, .set-lead, #byevDeck'));
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.pointerType === 'touch' || !BYEV.boxFrom(e.target)) return;
  BYEV._box = { x: e.clientX, y: e.clientY, add: e.shiftKey, moved: false, el: null };
});
document.addEventListener('pointermove', e => {
  const b = BYEV._box; if (!b) return;
  if (!b.moved && Math.abs(e.clientX - b.x) < BYEV.BOX_MIN && Math.abs(e.clientY - b.y) < BYEV.BOX_MIN) return;
  if (!b.moved) { b.moved = true; b.el = document.createElement('div'); b.el.className = 'byev-lasso'; b.el.setAttribute('aria-hidden', 'true'); document.body.appendChild(b.el); document.body.classList.add('byev-boxing'); }
  try { const sel = window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges(); } catch (x) { /* none */ }
  const l = Math.min(b.x, e.clientX), t = Math.min(b.y, e.clientY);
  b.el.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + Math.abs(e.clientX - b.x) + 'px;height:' + Math.abs(e.clientY - b.y) + 'px';
});
BYEV.boxEnd = (e, cancel) => {
  const b = BYEV._box; if (!b) return; BYEV._box = null;
  if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
  document.body.classList.remove('byev-boxing');
  if (cancel || !BYEV.on()) return;
  if (!b.moved) { if (!b.add && BYEV.keys().length) { BYEV.setPicks([]); UI.render(); } return; }
  const L = Math.min(b.x, e.clientX), R = Math.max(b.x, e.clientX), T = Math.min(b.y, e.clientY), B = Math.max(b.y, e.clientY);
  const hit = $$('.byev-page [data-byev-gamebtn]').filter(c => { const r = c.getBoundingClientRect(); return r.right >= L && r.left <= R && r.bottom >= T && r.top <= B; }).map(c => c.dataset.byevGamebtn);
  BYEV.setPicks((b.add ? BYEV.keys() : []).concat(hit)); UI.render();
};
document.addEventListener('pointerup', e => BYEV.boxEnd(e, false));
document.addEventListener('pointercancel', e => BYEV.boxEnd(e, true));
/* Q-075 part 2 bug-check: the lines follow a resize (the centred rows move): redrawn once the window settles; none under 600 px. */
window.addEventListener('resize', () => { clearTimeout(BYEV._resizeT); BYEV._resizeT = setTimeout(() => { if (BYEV.on()) BYEV.wires(); }, 100); });
/* Q-076 (his Dec 3 approval of the deck, decisions 2 and 3): Add… at the top of the media panel. One window, three steps: what it is (a
 * slideshow, a video or a picture), its link (the server looks: its name and type, nothing inside read), then its name and where it goes
 * (a game, or a sport, school, boys or girls, as the tree's bubbles). It goes on by By event's own rules (Core.libAddPlan), one save with
 * Undo. The bookmark's Add to the Library opens it at the link step with the link in (LIBADD.open). */
const LIBADD = {
  KINDS: [['slideshow', 'A slideshow', 'A Google Slides link. The NDI Playback Engine plays it slide by slide.'], ['video', 'A video', 'A video in Google Drive (MP4 or MOV).'], ['still', 'A picture', 'A picture in Google Drive.']],
  WORD: { slideshow: 'slideshow', video: 'video', still: 'picture' },
  open(kind, url) {
    if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
    App.tmp.libadd = { step: kind ? 'link' : 'kind', kind: kind || 'slideshow', url: url || '', why: '', busy: false, look: null, name: '', q: '' };
    LIBADD.draw();
  },
  st() { return App.tmp.libadd; },
  head(t) { return '<div class="modal-h"><div class="modal-t">' + esc(t) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>'; },
  draw() {
    const s = LIBADD.st(); if (!s) return;
    const w = LIBADD.WORD[s.kind];
    let head, body, foot;
    if (s.step === 'kind') {
      head = LIBADD.head('Add media to the Library');
      body = '<p style="margin:0">What are you adding?</p><div class="stack" role="radiogroup" aria-label="What it is" style="gap:8px">' + LIBADD.KINDS.map(k =>
        '<label class="check bd-from"><input type="radio" name="libAddKind" value="' + k[0] + '" data-change="libAddKind"' + (s.kind === k[0] ? ' checked' : '') + '><span><b>' + esc(k[1]) + '</b><br><span class="muted">' + esc(k[2]) + '</span></span></label>').join('') + '</div>';
      foot = '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="libAddNext" data-fid="lib-add-next">Next</button></div>';
    } else if (s.step === 'link') {
      head = LIBADD.head('Add a ' + w);
      body = '<label class="field">' + (s.kind === 'slideshow' ? 'Google Slides link' : 'The ' + w + '’s Google Drive link') + ' <span class="hint">It stays where it is in your Drive</span>' +
        '<input class="inp" id="libAddLink" data-fid="lib-add-link" placeholder="https://' + (s.kind === 'slideshow' ? 'docs.google.com/presentation/…' : 'drive.google.com/file/…') + '" value="' + esc(s.url) + '"></label>' +
        (s.why ? '<div class="note warn" role="alert" data-lib-add-why>' + icon('warn') + ' ' + esc(s.why) + '</div>' : '') +
        (s.busy ? BUSY.line('Looking at the link…', 'data-lib-add-wait') : '');
      foot = '<div class="modal-f"><button class="btn" data-act="libAddBack" data-fid="lib-add-back">Back</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button>' +
        '<button class="btn primary" data-act="libAddNext" data-fid="lib-add-next"' + BUSY.attr(s.busy) + '>Next</button></div>';
    } else {
      const all = C.libAddPlaces(App.M, s.kind, { by: LIBADD.by() }), q = C.norm(s.q), L = (q ? all.filter(p => C.norm(p.name).indexOf(q) >= 0) : all).slice(0, 40);
      head = LIBADD.head('Add a ' + w + ': where does it go?');
      body = '<p class="muted" style="margin:0" data-lib-add-found>Found ' + esc(s.look.name || 'the file') + '.</p>' +
        '<label class="field">Name <span class="hint">What the Library and the playback systems’ lists call it</span><input class="inp" id="libAddName" maxlength="60" data-input="libAddName" data-fid="lib-add-name" value="' + esc(s.name) + '"></label>' +
        '<input class="inp" type="search" data-input="libAddQ" data-fid="lib-add-q" placeholder="Find a game or sport" aria-label="Find a game or sport" value="' + esc(s.q) + '">' +
        (L.length ? '<div class="stack send-list" style="gap:8px" data-lib-add-places>' + L.map((p, i) =>
          '<button class="btn sm' + (i ? ' ghost' : ' primary') + ' send-ev" style="justify-content:flex-start;margin-left:' + (Math.min(p.depth, 3) * 16) + 'px" data-act="libAddPick" data-zone="' + esc(p.zone) + '" data-fid="lib-add-' + esc(p.zone.replace(/\|/g, '-')) + '">' +
          (p.game ? '' : '<b>') + esc(p.name) + (p.game ? '' : '</b>') + (p.sub ? ' <span style="font-weight:400;opacity:.8">· ' + esc(p.sub) + '</span>' : '') + '</button>').join('') + '</div>'
          : '<div class="empty" style="padding:12px" data-lib-add-none>' + esc(all.length ? 'Nothing matches.' : 'No coming game at a venue with a playback system that can play ' + w + 's. A venue gets playback systems in Settings › General › Playback Systems.') + '</div>');
      foot = '<div class="modal-f"><button class="btn" data-act="libAddBack" data-fid="lib-add-back">Back</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button></div>';
    }
    UI.modal(head + '<div class="modal-b stack" data-lib-add="' + esc(s.step) + '">' + body + '</div>' + foot, { tag: 'libadd' });
    const box = s.step === 'link' && !s.busy ? $('#libAddLink') : null;
    if (box) { box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Act.libAddNext(); } }); box.focus(); box.setSelectionRange(box.value.length, box.value.length); }
  },
  /** The link step's Next: the link's own check, then the server's look (its name and type), then the kind's check. */
  async look() {
    const s = LIBADD.st(), box = $('#libAddLink'); if (!s) return;
    s.url = String(box ? box.value : s.url).trim();
    s.why = C.libAddLinkWhy(s.kind, s.url); if (s.why) { LIBADD.draw(); return; }
    s.busy = true; LIBADD.draw();
    let r; try { r = await Api.eventFileSave({ url: s.url, kind: 'Board', want: s.kind }); } catch (e) { r = { message: String(e.message || e) }; }
    if (LIBADD.st() !== s || !UI.modalIs('libadd')) return;  // closed while it looked
    s.busy = false;
    s.why = !r || !r.id ? (r && r.message) || 'The app couldn’t open that link.' : C.libAddLookWhy(s.kind, r, s.url);
    if (!s.why) Object.assign(s, { step: 'where', look: r, name: C.importBase(r.name || '') || 'Media', q: '' });
    LIBADD.draw();
    if (s.step === 'where') { const n = $('#libAddName'); if (n) { n.focus(); n.select(); } }
  },
  /** The Name box as typed (its input handler may not have run yet when Find redraws or a place is pressed). */
  keepName() { const s = LIBADD.st(), n = $('#libAddName'); if (s && n) s.name = n.value; },
  /** The bubble whose row holds a game's card (the deepest one with the game and no bubbles under it), or ''. */
  leafOf(ev) {
    let out = '';
    const walk = L => (L || []).some(n => n.games.indexOf(ev) >= 0 && (n.kids.length ? walk(n.kids) : (out = n.key, true)));
    walk(BYEV.treeOf(C.byEventGames(App.M, { past: !!App.ui.byevPast })));  // Q-150: the tree as the page sorts it
    return out;
  },
  /** Q-150 review: the window's places follow the page's tree (BYEV.treeOf): under Sort by venue (and playback, which opens on it after Add)
   * each group is at its venue, so the rule made is the bubble then opened. */
  by() { return BYEV.sort() === 'sport' ? 'sport' : 'venue'; },
  /** A place pressed: the plan, one save, the Library on that game or bubble, a toast with Undo. */
  add(zone) {
    const s = LIBADD.st(); if (!s || !s.look) return;
    LIBADD.keepName();
    const plan = C.libAddPlan(App.M, { kind: s.kind, name: s.name, look: s.look, url: s.url, zone, by: LIBADD.by() });
    if (!plan.ok) { UI.toast(plan.msg, 'err', 8000); return; }
    if (plan.already) { UI.toast(plan.msg, '', 6000); return; }
    BYEV.save('Add to the Library: ' + plan.label + ' on ' + plan.where, plan, plan.ev);
    App.tmp.libadd = null; UI.closeModal(true);
    const p = zone.split('|');
    if (BYEV.sort() === 'playback') App.ui.byevSort = 'venue';  // Q-150: it shows where it went on the tree
    const gkey = p[0] === 'grp' ? p.slice(1).join('|') : '';  // Q-150 review: the place was named by the page's tree
    if (p[0] === 'grp') { App.ui.byevPath = gkey; App.ui.byevGame = ''; }
    else { App.ui.byevPath = LIBADD.leafOf(plan.ev); App.ui.byevGame = plan.ev; BYEV.st().unfold = plan.ev; }  // the tree opens down to the game's card
    App.persistUI();
    UI.goTo({ tab: 'e-byevent' }); UI.render();
    // bug-check: the cursor goes to where it went (the game's card or the bubble), else back to Add…
    const at = (p[0] === 'grp' ? gkey && $('[data-byev-node="' + cssv(gkey) + '"]') : $('[data-byev-gamebtn="' + cssv(plan.ev) + '"]')) || $('[data-act="libAdd"]');
    if (at) at.focus({ preventScroll: true });
    UI.toast(plan.group ? C.byEventDropToast(plan) : plan.label + ' is now on ' + plan.where + '.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  }
};
Object.assign(Act, {
  libAdd() { LIBADD.open('', ''); },
  libAddKind(el) { const s = LIBADD.st(); if (s) s.kind = el.value; },
  libAddNext() {
    const s = LIBADD.st(); if (!s || s.busy) return;
    if (s.step === 'kind') { const c = $('input[name="libAddKind"]:checked'); if (c) s.kind = c.value; s.step = 'link'; s.why = ''; LIBADD.draw(); return; }
    if (s.step === 'link') return LIBADD.look();
  },
  libAddBack() {
    const s = LIBADD.st(); if (!s || s.busy) return;
    if (s.step === 'where') { LIBADD.keepName(); s.step = 'link'; s.why = ''; } else { const box = $('#libAddLink'); if (box) s.url = box.value; s.step = 'kind'; }
    LIBADD.draw();
  },
  libAddName(el) { const s = LIBADD.st(); if (s) s.name = el.value; },
  libAddQ(el) {
    const s = LIBADD.st(); if (!s) return; LIBADD.keepName(); s.q = el.value; LIBADD.draw();
    const b = $('[data-fid="lib-add-q"]'); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
  },
  libAddPick(el) { LIBADD.add(el.dataset.zone); }
});
EDIT_ACTS.add('libAddPick');
