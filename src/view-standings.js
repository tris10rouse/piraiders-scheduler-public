/* PiRaiders Scheduler — Library › Standings: the district table a standings graphic shows. Once a season he picks the schools and their games; each
 * week he taps the winners, on his phone or here. The rules are Core's (34-standings.js) and the table goes to the playback PC with each game's
 * graphics (docs/engine/GRAPHICS_2.md). Everything is one Settings row, so every change here is one step with its own Undo. */
'use strict';

const ST = {
  now() { return App.now().slice(0, 10); },
  name(k) { const s = App.M.schoolByKey[k]; return s ? s.name : 'A school that was removed'; },
  save(label, change) {
    const S = C.standingsOf(App.M) || { v: 1, sport: '', name: '', teams: [], start: {}, games: [], ties: [] }, key = C.STANDINGS_KEY + App.M.year; change(S);
    let v; try { v = C.standingsValue(S); } catch (e) { UI.toast(e.message, 'err'); return false; }
    Store.commit(label, tx => { if (tx.get('Settings', key)) tx.patch('Settings', key, { Value: v }); else tx.put('Settings', { Setting: key, Value: v, Notes: '' }); });
    return true;
  },
  /** The weeks open on the page: those with a winner missing, and the last one played. */
  weeks(S, today) {
    const by = {}, out = []; S.games.forEach(g => { const m = C.standingsMonday(g.d); if (!by[m]) out.push(by[m] = { id: m, games: [] }); by[m].games.push(g); });
    out.forEach(w => { w.played = w.games.some(g => g.d <= today); w.missing = w.games.filter(g => !g.w && g.d < today).length; });
    const last = out.filter(w => w.played).pop(); out.forEach(w => { w.open = w.missing > 0 || w === last; }); return out;
  },
  days(w) { const a = w.games[0].d, b = w.games[w.games.length - 1].d; return a === b ? C.fmtDate(a) : C.fmtDate(a) + ' to ' + C.fmtDate(b); },
  lookUp(S, g) { return 'https://www.google.com/search?q=' + encodeURIComponent('site:maxpreps.com ' + ST.name(g.a) + ' ' + ST.name(g.h) + ' ' + S.sport + ' ' + C.standingsDay(g.d).split(', ')[1] + ' ' + g.d.slice(0, 4)); },
  game(S, g, today, ro) {
    const id = esc(g.i), later = g.d > today, vs = ST.name(g.a) + ' at ' + ST.name(g.h);
    const side = w => { const k = w === 'h' ? g.h : g.a, on = g.w === w, s = App.M.schoolByKey[k]; return '<button class="st-side' + (on ? ' on' : '') + '" data-act="stWin" data-i="' + id + '" data-w="' + w + '" data-fid="st-' + w + '-' + id + '" aria-pressed="' + on + '"' + (ro ? ' disabled' : '') + ' aria-label="' + esc(ST.name(k) + ' won, ' + vs) + '"><i style="background:' + esc((s && C.colourHex(s.primary)) || 'var(--line)') + '"></i><span>' + esc(ST.name(k)) + '</span>' + (on ? icon('check', 'ico-sm') : '') + '</button>'; };
    const more = ro ? '' : '<button class="btn sm ghost" data-act="stGame" data-i="' + id + '" data-fid="st-more-' + id + '" aria-label="' + esc('Change ' + vs) + '">Change…</button>';
    if (later || g.w === 'x') return '<li class="st-game quiet" data-st-game="' + id + '"><span class="grow">' + esc(vs) + (g.w === 'x' ? ' <span class="tag outline">Not played</span>' : '') + ' <span class="muted">' + esc(C.fmtDate(g.d)) + '</span></span>' + more + '</li>';
    return '<li class="st-game" data-st-game="' + id + '"><div class="st-pick" role="group" aria-label="' + esc('Who won? ' + vs) + '">' + side('a') + '<span class="st-at">at</span>' + side('h') + '</div>' +
      '<div class="row st-foot"><span class="muted">' + esc(C.fmtDate(g.d)) + '</span><span class="grow"></span>' + (g.w ? '' : '<a class="btn sm ghost" href="' + esc(ST.lookUp(S, g)) + '" target="_blank" rel="noopener" data-fid="st-look-' + id + '" aria-label="' + esc('Look up ' + vs + ' on MaxPreps') + '">Look it up ↗</a>') + more + '</div></li>';
  },
  winners(S, today, ro) {
    const W = ST.weeks(S, today), left = C.standingsMissing(S, today).length, opened = App.tmp.stOpen || {};
    const body = W.map(w => {
      const open = w.id in opened ? opened[w.id] : w.open;
      return '<section class="st-week"><h3><button class="st-wk" data-act="stFold" data-v="' + w.id + '" data-on="' + (open ? '1' : '') + '" data-fid="st-wk-' + w.id + '" aria-expanded="' + open + '"><b>' + esc(ST.days(w)) + '</b><span class="muted">' + esc(w.missing ? plural(w.missing, 'winner') + ' to tap' : w.games.every(g => g.w) ? 'All in' : plural(w.games.length, 'game')) + '</span>' + icon('right', 'ico-sm st-chev') + '</button></h3>' +
        (open ? '<ul class="st-games">' + w.games.map(g => ST.game(S, g, today, ro)).join('') + '</ul>' : '') + '</section>';
    }).join('');
    return '<section class="panel" data-st-winners><div class="panel-h"><h2>Who won?</h2><span class="grow"></span><span class="' + (left ? 'tag warn' : 'muted') + '" data-st-left>' + (left ? plural(left, 'winner') + ' missing' : S.games.some(g => g.d < today) ? 'All in' : '') + '</span></div>' +
      '<div class="st-list">' + (body || '<p class="muted" style="margin:0;padding:12px 16px">No games yet. Add the district’s games, a week at a time.</p>') + '</div>' + (ro ? '' : '<div class="st-add"><button class="btn" data-act="stAdd" data-fid="st-add">Add a week of games…</button></div>') + '</section>';
  },
  table(S, ro) {
    const T = C.standingsTable(App.M, S), wait = S.games.filter(g => g.w && g.w !== 'x' && g.d > T.through).length, seen = {}, need = S.teams.filter(k => !S.start[k]).length;
    const move = r => { const n = r.was ? r.was - 1 - T.rows.indexOf(r) : 0; return !n ? '' : '<span class="st-move ' + (n > 0 ? 'up' : 'down') + '" title="' + esc((n > 0 ? 'Up ' : 'Down ') + Math.abs(n) + ' since the week before') + '">' + (n > 0 ? '▲' : '▼') + Math.abs(n) + '<span class="sr"> ' + (n > 0 ? 'up' : 'down') + ' since the week before</span></span>'; };
    const rows = T.rows.map(r => '<tr data-st-row="' + esc(r.key) + '"><td class="num">' + esc(r.place) + '</td><th scope="row"><i class="st-dot" style="background:' + esc(r.color || 'var(--line)') + '"></i>' + esc(r.name) + ' ' + move(r) + '</th><td class="num"><b>' + r.w + '-' + r.l + '</b></td><td class="num">' + (r.all ? r.all.join('-') : '<span class="muted" aria-label="Not known">–</span>') + '</td></tr>').join('');
    const ties = !T.played ? '' : T.rows.map(r => {
      const id = r.level.slice().sort().join('|'); if (r.level.length < 2 || seen[id] || !(r.set || r.place.charAt(0) === 'T')) return ''; seen[id] = 1;
      return '<div class="row st-tie"><span class="grow">' + esc(r.level.map(ST.name).join(', ')) + (r.set ? ' are in the order you set.' : ' are level.') + '</span>' + (ro ? '' : '<button class="btn sm" data-act="stTie" data-k="' + esc(r.key) + '" data-fid="st-tie-' + esc(r.key) + '">' + (r.set ? 'Change the order…' : 'Set the order…') + '</button>') + '</div>';
    }).join('');
    const graphics = C.graphicList(App.M).filter(g => g.needs.indexOf('standings') >= 0);
    return '<section class="panel" data-st-table><div class="panel-h"><h2>' + esc(S.name || 'The table') + '</h2><span class="grow"></span><span class="muted" data-st-through>' + esc(T.through ? 'Through ' + C.standingsDay(T.through) : 'Before the first district game') + '</span></div>' +
      '<table class="tbl st-tbl"><thead><tr><th class="num" scope="col"><span class="sr">Place</span></th><th scope="col">School</th><th class="num" scope="col">District</th><th class="num" scope="col">Overall</th></tr></thead><tbody>' + rows + '</tbody></table>' + ties +
      '<div class="st-notes">' + (wait ? '<p data-st-wait>' + esc(plural(wait, 'later winner') + (wait === 1 ? ' counts' : ' count') + ' once every game before ' + (wait === 1 ? 'it' : 'them') + ' has a winner too.') + '</p>' : '') +
      (need && !ro ? '<p>' + esc(need === S.teams.length ? 'Overall records need each school’s record before district.' : 'Overall needs the record before district of ' + S.teams.filter(k => !S.start[k]).map(ST.name).join(', ') + '.') + ' <button class="btn sm" data-act="stStart" data-fid="st-start-1">Type them in…</button></p>' : '') +
      (S.teams.some(k => !App.M.schoolByKey[k]) ? '<p class="warn-text">A school in this table isn’t on Library › Schools any more, so no table goes to the playback PC. Add it again there, or change the season.</p>' : '') +
      '<p class="muted">' + esc(!graphics.length ? 'A standings graphic in Library › Media › Graphics… shows this table by itself.' : graphics.map(g => '“' + g.name + '”').join(' and ') + (graphics.length > 1 ? ' show' : ' shows') + ' this table. A winner tapped after a game’s warm-up starts waits until that game is over.') + '</p></div></section>';
  },
  head(ro, S) {
    return '<div class="page-head"><h1 class="page-title">Standings</h1><span class="grow"></span>' + (ro || !S ? '' : '<button class="btn" data-act="stStart" data-fid="st-start">Records before district…</button><button class="btn" data-act="stSeason" data-fid="st-season">Change the season…</button>') + '</div>';
  },
  modal(tag, title, body, go, label, extra) {
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-st-win="' + tag + '">' + body + '</div>' +
      '<div class="modal-f">' + (extra || '') + '<div id="stWhy" class="warn-text grow" role="alert"></div><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="' + go + '" data-fid="st-go">' + esc(label || 'Save') + '</button></div>', { tag: 'st-' + tag, sticky: true });
  },
  why(words, el) { const w = $('#stWhy'); if (w) w.textContent = words; if (el) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'stWhy'); el.focus(); } },
  teamSel(S, at, v, label) { return '<select class="sel" ' + at + ' aria-label="' + esc(label) + '"><option value="">Pick a school</option>' + S.teams.slice().sort((a, b) => ST.name(a).localeCompare(ST.name(b))).map(k => opt(k, ST.name(k), v)).join('') + '</select>'; },
  undo(words) { UI.toast(words, '', 6000, { label: 'Undo', run: () => Store.undoStep() }); }
};

Views['e-standings'] = {
  render() {
    const S = C.standingsOf(App.M), ro = App.readOnly(), today = ST.now();
    if (!S || S.teams.length < 2) return '<div class="ds lib-page">' + ST.head(ro, null) + '<div class="empty" data-st-empty><h2>No district table for ' + esc(App.viewYear) + '</h2><p>Once a season, pick the schools in the district and add their games. After that you tap the winners each week, here or on your phone, and the table works itself out.</p>' + (ro ? '' : '<button class="btn primary" data-act="stSeason" data-fid="st-season">Set up the season…</button>') + '</div></div>';
    const fresh = ro ? [] : C.standingsFromEvents(App.M, S), add = fresh.filter(x => !x.was).length, moved = fresh.length - add;
    return '<div class="ds lib-page">' + ST.head(ro, S) +
      (fresh.length ? '<div class="note row" data-st-fresh><span class="grow">' + esc([add ? plural(add, 'district game') + ' on your schedule ' + (add === 1 ? 'isn’t' : 'aren’t') + ' here yet.' : '', moved ? plural(moved, 'game') + ' moved to another day on your schedule.' : ''].filter(Boolean).join(' ')) + '</span><button class="btn sm primary" data-act="stFresh" data-fid="st-fresh">' + (add && moved ? 'Take both' : add ? (add === 1 ? 'Add it' : 'Add them') : 'Move ' + (moved === 1 ? 'it' : 'them')) + '</button></div>' : '') +
      '<div class="st-cols">' + ST.winners(S, today, ro) + ST.table(S, ro) + '</div></div>';
  }
};

Object.assign(Act, {
  /** From the To-do, its email or a phone's saved link: at the first winner still missing. */
  stGo() {
    const S = C.standingsOf(App.M), g = S && S.games.find(x => !x.w && x.d <= ST.now()); App.tmp.stOpen = {};
    return UI.goTo({ tab: 'e-standings', to: g ? '[data-st-game="' + cssv(g.i) + '"]' : '' });
  },
  stFold(el) { (App.tmp.stOpen = App.tmp.stOpen || {})[el.dataset.v] = !el.dataset.on; UI.render(); },
  stWin(el) {
    const S = C.standingsOf(App.M), g = S && S.games.find(x => x.i === el.dataset.i); if (!g) return UI.render();
    const w = g.w === el.dataset.w ? '' : el.dataset.w, wk = C.standingsMonday(g.d); (App.tmp.stOpen = App.tmp.stOpen || {})[wk] = true;  // the week stays open when its last winner is in
    ST.save(w ? ST.name(w === 'h' ? g.h : g.a) + ' beat ' + ST.name(w === 'h' ? g.a : g.h) : 'No winner yet: ' + ST.name(g.a) + ' at ' + ST.name(g.h), x => { x.games.find(y => y.i === g.i).w = w; });
  },
  stFresh() {
    const L = C.standingsFromEvents(App.M, C.standingsOf(App.M)), no = [];
    if (ST.save('District games from the schedule', S => L.forEach(x => {
      const g = x.was ? S.games.find(y => y.i === x.was.i) : { i: C.standingsNewId(S), h: x.h, a: x.a, w: '' }, next = Object.assign({}, g, { d: x.d }), why = C.standingsGameWhy(App.M, S, next); if (why) { no.push(why); return; }
      if (x.was) g.d = x.d; else S.games.push(next);
    }))) { if (no.length) UI.toast(no[0], 'err', 9000); else ST.undo('Took ' + plural(L.length, 'game') + ' from your schedule.'); }
  },
  /* ---- the season: sport, name and schools */
  stSeason() {
    const M = App.M, S = C.standingsOf(M), was = S || C.standingsRead(M.settings[C.STANDINGS_KEY + (M.season - 1) + '-' + M.season]) || { sport: '', name: '', teams: [] };
    const types = [...new Set((M.events || []).map(e => e.type).concat(Object.keys(M.types || {})))].filter(Boolean).sort(), foot = types.filter(t => /football/i.test(t)), sport = was.sport || foot.find(t => /varsity/i.test(t) && !/junior|jv/i.test(t)) || foot[0] || '';
    const list = M.schools.filter(s => s.active || was.teams.indexOf(s.key) >= 0).slice().sort((a, b) => (was.teams.indexOf(b.key) >= 0) - (was.teams.indexOf(a.key) >= 0) || a.name.localeCompare(b.name));
    ST.modal('season', S ? 'Change the season' : 'Set up the season', '<div class="grid-2"><label class="field">Which games show it<select class="sel" data-st="sport"><option value="">Pick a sport</option>' + types.map(t => opt(t, t, sport)).join('') + '</select></label><label class="field">What the graphic calls it<input class="inp" data-st="name" maxlength="60" placeholder="District 1-6A" value="' + esc(was.name) + '"></label></div>' +
      '<fieldset class="st-teams"><legend>Schools in the district' + (!S && was.teams.length ? ' <span class="muted">(last year’s are ticked)</span>' : '') + '</legend>' + (list.map(s => '<label class="check"><input type="checkbox" data-st-team="' + esc(s.key) + '"' + (was.teams.indexOf(s.key) >= 0 ? ' checked' : '') + '>' + esc(s.name) + '</label>').join('') || '<p class="muted">No schools yet.</p>') + '</fieldset><p class="muted" style="margin:0">A school that isn’t here goes on Library › Schools first. Its name, logo code and color come from there.</p>', 'stSeasonGo');
  },
  stSeasonGo() {
    const sport = $('#overlay [data-st="sport"]'), name = $('#overlay [data-st="name"]'), teams = $$('#overlay [data-st-team]:checked').map(x => x.dataset.stTeam), old = C.standingsOf(App.M);
    if (!sport.value) return ST.why('Pick a sport.', sport);
    if (!name.value.trim()) return ST.why('Type a name, like District 1-6A.', name);
    if (/[<>\\|]/.test(name.value)) return ST.why('The name can’t have < > \\ or |.', name);
    if (teams.length < 2 || teams.length > C.STANDINGS_TEAMS) return ST.why('Tick 2 to ' + C.STANDINGS_TEAMS + ' schools.', $('#overlay [data-st-team]'));
    const lost = old && old.teams.find(k => teams.indexOf(k) < 0 && old.games.some(g => g.h === k || g.a === k));
    if (lost) return ST.why(ST.name(lost) + ' still has games here. Remove those first, or tick it again.', $('#overlay [data-st-team="' + cssv(lost) + '"]'));
    if (ST.save('District standings: ' + name.value.trim(), S => { S.sport = sport.value; S.name = name.value.trim(); S.teams = S.teams.filter(k => teams.indexOf(k) >= 0).concat(teams.filter(k => S.teams.indexOf(k) < 0)); Object.keys(S.start).forEach(k => { if (teams.indexOf(k) < 0) delete S.start[k]; }); })) { UI.closeModal(); ST.undo('Saved the season.'); }
  },
  /* ---- each school's record before district */
  stStart() {
    const S = C.standingsOf(App.M); if (!S) return;
    ST.modal('start', 'Records before district', '<p style="margin:0">Each school’s wins and losses before its first district game, like 3-1. The app adds the district games.</p><div class="st-start">' + S.teams.slice().sort((a, b) => ST.name(a).localeCompare(ST.name(b))).map(k => '<label class="row"><span class="grow">' + esc(ST.name(k)) + '</span><input class="inp" data-st-rec="' + esc(k) + '" maxlength="5" placeholder="0-0" autocomplete="off" value="' + esc(S.start[k] ? S.start[k].join('-') : '') + '"></label>').join('') + '</div>', 'stStartGo');
  },
  stStartGo() {
    const L = $$('#overlay [data-st-rec]').map(x => ({ x, k: x.dataset.stRec, r: C.standingsRecord(x.value) })), bad = L.find(y => y.r === undefined);
    if (bad) return ST.why('Type ' + ST.name(bad.k) + '’s record as wins, a dash and losses, like 3-1.', bad.x);
    if (ST.save('Records before district', S => L.forEach(y => { if (y.r) S.start[y.k] = y.r; else delete S.start[y.k]; }))) { UI.closeModal(); ST.undo('Saved the records.'); }
  },
  /* ---- games */
  stAdd() {
    const S = C.standingsOf(App.M); if (!S) return; const last = S.games[S.games.length - 1], d = last ? C.addDays(last.d, 7) : ''; let rows = '';
    for (let i = 0; i < Math.floor(S.teams.length / 2); i++) rows += '<div class="st-pair">' + ST.teamSel(S, 'data-st-a="' + i + '"', '', 'Game ' + (i + 1) + ', away') + '<span class="muted">at</span>' + ST.teamSel(S, 'data-st-h="' + i + '"', '', 'Game ' + (i + 1) + ', home') + '<input class="inp" type="date" data-st-d="' + i + '" aria-label="Game ' + (i + 1) + ', its own day if it isn’t that one"></div>';
    ST.modal('add', 'Add a week of games', '<label class="field">Day of the games<input class="inp" type="date" data-st="d" value="' + esc(d) + '" style="max-width:220px"></label><div class="st-pairs">' + rows + '</div><p class="muted" style="margin:0">The day beside a game is only for one that isn’t on that day. Leave a line blank for a week off.</p>', 'stAddGo', 'Add them');
  },
  stAddGo() {
    const S = C.standingsOf(App.M), day = $('#overlay [data-st="d"]'), next = Object.assign({}, S, { games: S.games.slice() }); let n = 0;
    for (const h of $$('#overlay [data-st-h]')) {
      const i = h.dataset.stH, a = $('#overlay [data-st-a="' + i + '"]'), own = $('#overlay [data-st-d="' + i + '"]'); if (!h.value && !a.value) continue;
      const g = { i: C.standingsNewId(next), d: own.value || day.value, h: h.value, a: a.value, w: '' }, why = C.standingsGameWhy(App.M, next, g);
      if (why) return ST.why(why, !g.d ? day : !a.value ? a : h);
      next.games.push(g); n++;
    }
    if (!n) return ST.why('Pick at least one game.', $('#overlay [data-st-a]'));
    if (ST.save('Add ' + plural(n, 'district game'), x => { x.games = next.games; })) { UI.closeModal(); ST.undo('Added ' + plural(n, 'game') + '.'); }
  },
  stGame(el) {
    const S = C.standingsOf(App.M), g = S && S.games.find(x => x.i === el.dataset.i); if (!g) return; App.tmp.stGame = g.i;
    const r = (v, label) => '<label class="check"><input type="radio" name="stRes" value="' + v + '"' + (g.w === v ? ' checked' : '') + '>' + esc(label) + '</label>';
    ST.modal('game', ST.name(g.a) + ' at ' + ST.name(g.h), '<label class="field">Day<input class="inp" type="date" data-st="d" value="' + esc(g.d) + '" style="max-width:220px"></label><fieldset class="st-res"><legend>Result</legend>' + r('', 'Not known yet') + r('a', ST.name(g.a) + ' won') + r('h', ST.name(g.h) + ' won') + r('x', 'Not played, and it won’t be') + '</fieldset>' +
      '<label class="check"><input type="checkbox" data-st="swap">' + esc(ST.name(g.a) + ' is the home team') + '</label>', 'stGameGo', 'Save', '<button class="btn ghost" data-act="stGameDel" data-fid="st-del">Remove the game</button>');
  },
  stGameGo() {
    const S = C.standingsOf(App.M), g = S && S.games.find(x => x.i === App.tmp.stGame); if (!g) { UI.closeModal(); return; }
    const day = $('#overlay [data-st="d"]'), w = ($('#overlay [name="stRes"]:checked') || {}).value || '', swap = $('#overlay [data-st="swap"]').checked;
    const next = { i: g.i, d: day.value, h: swap ? g.a : g.h, a: swap ? g.h : g.a, w: swap && w && w !== 'x' ? (w === 'h' ? 'a' : 'h') : w }, why = C.standingsGameWhy(App.M, S, next);
    if (why) return ST.why(why, day);
    if ((w === 'h' || w === 'a') && next.d > ST.now()) return ST.why('That day hasn’t come yet, so nobody has won.', day);
    if (ST.save('Change ' + ST.name(g.a) + ' at ' + ST.name(g.h), x => { Object.assign(x.games.find(y => y.i === g.i), next); })) { UI.closeModal(); ST.undo('Saved the game.'); }
  },
  stGameDel() {
    const S = C.standingsOf(App.M), g = S && S.games.find(x => x.i === App.tmp.stGame); UI.closeModal(); if (!g) return;
    if (ST.save('Remove ' + ST.name(g.a) + ' at ' + ST.name(g.h), x => { x.games = x.games.filter(y => y.i !== g.i); })) ST.undo('Removed ' + ST.name(g.a) + ' at ' + ST.name(g.h) + '.');
  },
  /* ---- schools that are level */
  stTie(el) {
    const S = C.standingsOf(App.M), T = S && C.standingsTable(App.M, S), r = T && T.rows.find(x => x.key === el.dataset.k); if (!r || r.level.length < 2) return;
    App.tmp.stTie = { at: T.through, order: T.rows.filter(x => r.level.indexOf(x.key) >= 0).map(x => x.key), set: r.set }; Act.stTieDraw();
  },
  stTieDraw(focus) {
    const t = App.tmp.stTie;
    ST.modal('tie', 'Who is ahead?', '<p style="margin:0">These schools have the same record. Put them in the order the district’s tiebreaker gives. It holds until the next results are in.</p><ol class="st-order">' + t.order.map((k, i) => '<li><span class="grow">' + esc(ST.name(k)) + '</span><button class="btn sm" data-act="stTieUp" data-n="' + i + '" data-fid="st-up-' + esc(k) + '"' + (i ? '' : ' disabled') + ' aria-label="' + esc('Move ' + ST.name(k) + ' up') + '">Move up</button></li>').join('') + '</ol>', 'stTieGo', 'Save the order',
      t.set ? '<button class="btn ghost" data-act="stTieOff" data-fid="st-tie-off">Share the place</button>' : '');
    const f = focus && $('#overlay [data-fid="' + cssv(focus) + '"]'); if (f) (f.disabled ? $('#overlay [data-fid="st-go"]') : f).focus();
  },
  stTieUp(el) { const o = App.tmp.stTie.order, i = +el.dataset.n, k = o[i]; o.splice(i, 1); o.splice(i - 1, 0, k); Act.stTieDraw('st-up-' + k); },
  stTieGo() { const t = App.tmp.stTie, same = x => x.at === t.at && x.order.length === t.order.length && x.order.every(k => t.order.indexOf(k) >= 0); if (ST.save('Order of schools that are level', S => { S.ties = S.ties.filter(x => !same(x)).concat({ at: t.at, order: t.order.slice() }); })) { UI.closeModal(); ST.undo('Saved the order.'); } },
  stTieOff() { const t = App.tmp.stTie; if (ST.save('Schools that are level share the place', S => { S.ties = S.ties.filter(x => !(x.at === t.at && x.order.length === t.order.length && x.order.every(k => t.order.indexOf(k) >= 0))); })) { UI.closeModal(); ST.undo('They share the place again.'); } }
});
['stWin', 'stFresh', 'stSeason', 'stSeasonGo', 'stStart', 'stStartGo', 'stAdd', 'stAddGo', 'stGame', 'stGameGo', 'stGameDel', 'stTie', 'stTieUp', 'stTieGo', 'stTieOff'].forEach(a => EDIT_ACTS.add(a));
