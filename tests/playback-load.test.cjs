'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

const YEAR = '2026-2027';
const board = (key, kind, more) => ({ 'Board Key':key, Name:key, Kind:kind, Venue:'Test Arena', Active:true, ...more });
const file = (key, event, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Board', Name:key + '.png', Button:key, 'Drive ID':'fake-' + key, ...more });
const game = (key, date, more) => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Game ' + key, 'Event Type':'Volleyball',
  Venue:'Test Arena', 'Home School':'North', 'Away School':'Visitors ' + key, 'Event Start':'18:00', ...more });
const set = (key, more) => ({ 'Button Key':key, 'Board Key':'SB', Label:key, Name:key + '.png', 'Drive ID':'fake-' + key, 'Event Types':'Volleyball', Active:true, ...more });
const plays = (...keys) => ({ Data: JSON.stringify({ 'piraiders.plays': keys }) });
function build(o = {}) {
  return C.buildModel({
    Settings: [{ Setting:'Active School Year', Value:YEAR }],
    'School Years': [{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }],
    'Event Types': ['Volleyball','Basketball'].map(t => ({ 'Event Type':t, 'Has Opponent':true, 'Staffing Mode':'Crew' })).concat({ 'Event Type':'Unstaffed', 'Staffing Mode':'Unstaffed' }),
    Venues: [{ Venue:'Test Arena' }],
    Boards: o.boards || [board('SB','Board'), board('DAK','Daktronics Playback',{Serves:'SB'}), board('NDI','NDI Playback Engine',{Serves:'SB'}), board('TRI','Switcher')],
    'Board Buttons': o.sets || [], Events: o.events || [game('G1','2026-10-01'), game('G2','2026-10-08')], 'Event Files': o.files || [],
    Contacts: [{ 'Contact Key':'C1', Name:'Pat Example', Email:'pat@example.invalid', Active:true }]
  }, { year:YEAR, now:'2026-09-17T09:00' });
}
const keys = L => L.map(b => b.key);
/** Applies patches as a save would, then rebuilds from the same rows. */
function mark(M, p) {
  const id = { 'Board Buttons':'Button Key', 'Event Files':'File Key' };
  p.patches.forEach(x => Object.assign(M.db[x.table].find(r => r[id[x.table]] === x.key), x.fields));
  return C.buildModel(M.db, { year:YEAR, now:'2026-09-17T09:00' });
}

test('Daktronics loads a scoreboard; the Engine only one no Daktronics covers; never a Switcher', () => {
  const sb = board('SB','Board'), ndi = board('NDI','NDI Playback Engine',{Serves:'SB'}), tri = board('TRI','Switcher',{Serves:'SB'});
  const who = (...boards) => keys(C.playbackLoaders(build({boards}), 'SB'));
  assert.deepEqual(who(sb, board('DAK','Daktronics Playback',{Serves:'SB'}), ndi, tri), ['DAK']);
  assert.deepEqual(who(sb, board('DAK','Daktronics Playback'), ndi, tri), ['DAK']);  // at its venue, nothing ticked
  assert.deepEqual(who(sb, board('SB2','Board'), board('DAK','Daktronics Playback',{Serves:'SB2'}), ndi, tri), ['NDI']);
  assert.deepEqual(who(sb, board('DAK','Daktronics Playback',{Serves:'SB',Active:false}), ndi, tri), ['NDI']);
  assert.deepEqual(who(sb, tri), []);
  const M = build({ sets:[set('Hype')] });
  assert.equal(C.playbackLoad(M, 'DAK').length, 1);
  assert.deepEqual(C.playbackLoad(M, 'NDI'), []);
  assert.deepEqual(C.playbackLoad(M, 'TRI'), []);
});

test('only coming games are listed, and media put only on the Switcher is not counted or marked', () => {
  const M = build({ events:[game('OLD','2026-09-01'), game('OFF','2026-09-30',{Cancelled:true}), game('G1','2026-10-01'), game('G2','2026-10-08')],
    files:[file('Old','OLD'), file('Off','OFF'), file('Mine','G1'), file('Truck','G1',plays('TRI')), file('TruckOnly','G2',plays('TRI'))] });
  const g = C.playbackLoad(M, 'DAK')[0];
  assert.deepEqual(g.games.map(x => [x.ev.key, x.work.dak, x.work.other]), [['G1',1,1],['G2',0,1]]);
  assert.deepEqual(C.playbackLoadMark(M, 'DAK', 'SB').patches.map(p => p.key), ['Mine']);
  const after = mark(M, C.playbackLoadMark(M, 'DAK', 'SB'));
  assert.equal(C.playbackLoadWork(after, after.eventByKey.G1, 'DAK').loaded, true);
  assert.equal(C.boardWork(after, after.eventByKey.G1).loaded, false);  // the Board still waits for the Switcher's
});

test('marking a scoreboard updates the same ticks the Board reads, once each, and leaves missing files', () => {
  const M = build({ events:[game('G1','2026-10-01'), game('B1','2026-10-02',{'Event Type':'Basketball'})],
    sets:[set('Shared',{'Event Types':''}), set('Reload',{'Loaded For':C.boardReloadMark(YEAR)}), set('Empty',{'Drive ID':'',Name:''})], files:[file('Senior','G1')] });
  const p = C.playbackLoadMark(M, 'DAK', 'SB');
  assert.equal(p.n, 3); assert.equal(p.noFile, 1);
  assert.deepEqual(p.patches.map(x => x.key).sort(), ['Reload','Senior','Shared']);
  const s = C.boardSports(M).sports.find(x => x.sport === 'Basketball');
  assert.deepEqual(C.playbackLoadMark(M, 'DAK', 'SB', {sport:s.id}).patches.map(x => x.key), ['Shared']);
  assert.deepEqual(C.playbackLoadMark(M, 'DAK', 'SB', {event:'G1'}).patches.map(x => x.key), ['Senior']);
  const after = mark(M, p), B = C.boardSports(after);
  assert.equal(B.sports.find(x => x.sport === 'Basketball').left, 0);
  assert.equal(B.sports.find(x => x.sport === 'Volleyball').left, 1);
  assert.equal(C.boardWork(after, after.eventByKey.G1).loaded, true);
  assert.equal(C.playbackLoadMark(after, 'DAK', 'SB').n, 0);
});

test('a set edited from the Router: who shares a piece, and dates or a school that leave it no game', () => {
  const events = [game('G1','2026-10-01'), game('B1','2026-11-05',{'Event Type':'Basketball'})];
  const M = build({ events, sets:[set('Hype'), set('Shared',{'Event Types':''})] });
  const who = (m, key) => C.boardSetSports(m, key).map(s => s.sport);
  assert.deepEqual(who(M, 'Hype'), ['Volleyball']);
  assert.deepEqual(who(M, 'Shared'), ['Basketball','Volleyball']);
  assert.deepEqual(who(M, 'Gone'), []);
  const edit = fields => mark(M, { patches:[{ table:'Board Buttons', key:'Shared', fields }] });
  assert.deepEqual(who(edit({ 'Season From':'11-01', 'Season To':'11-30' }), 'Shared'), ['Basketball']);
  assert.deepEqual(who(edit({ 'Season From':'01-05', 'Season To':'01-06' }), 'Shared'), []);
  assert.deepEqual(who(edit({ 'Season From':'', 'Season To':'', School:'South' }), 'Shared'), []);
});

test('a piece added to the set or given a new file shows in To load as the Board has it', () => {
  const M = build({ sets:[set('Hype',{'Loaded For':YEAR})] }), s = C.playbackLoad(M, 'DAK')[0].sets[0], now = '2026-09-17T09:00';
  const row = C.boardSetButtonRow(s, { key:'NEW', label:'Starters', name:'Starters.png', driveId:'fake-new', now });
  M.db['Board Buttons'].push(row);
  Object.assign(M.db['Board Buttons'][0], C.boardSetReplaceFields(M, M.boardButtons[0], { name:'Hype 2.mp4', driveId:'fake-2' }, now));
  const after = C.buildModel(M.db, { year:YEAR, now }), x = C.playbackLoad(after, 'DAK')[0].sets[0];
  assert.deepEqual(keys(x.set).sort(), ['Hype','NEW']);
  assert.equal(x.left, 2); assert.equal(x.reload, 1);
  assert.deepEqual(C.playbackLoadMark(after, 'DAK', 'SB').patches.map(p => p.key).sort(), ['Hype','NEW']);
});

test('the zip and the email carry only what the system loads, with no board picked on the game', () => {
  const M = build({ files:[file('Mine','G1',{'On Board':true}), file('Truck','G1',plays('TRI'))] }), ev = M.eventByKey.G1;
  const w = C.playbackLoadWork(M, ev, 'DAK');
  assert.equal(w.board.key, 'SB');
  assert.deepEqual(C.boardZipList(w, '').files.map(f => f.key), ['Mine']);
  const mail = C.buttonEmail(M, ev, { system:'DAK', to:'C1' });
  assert.equal(mail.missing, ''); assert.match(mail.body, /1\. Mine/); assert.doesNotMatch(mail.body, /Truck/);
  assert.match(C.buttonEmail(M, ev, { system:'NDI', to:'C1' }).missing, /doesn’t load/);
  assert.match(C.buttonEmail(M, ev, { to:'C1' }).missing, /Pick the display/);  // Library › Board as before
});

test('a game pinned to a Switcher is loaded by hand; one pinned to a Daktronics stays with it', () => {
  const M = build({ events:[game('G1','2026-10-01',{Board:'TRI'}), game('G2','2026-10-08',{Board:'DAK'})], files:[file('A','G1'), file('B','G2')] });
  assert.equal(C.playbackLoadWork(M, M.eventByKey.G1, 'DAK'), null);
  assert.equal(C.playbackLoadWork(M, M.eventByKey.G2, 'DAK').board.key, 'DAK');
  assert.deepEqual(C.playbackLoad(M, 'DAK').flatMap(g => g.games.map(x => x.ev.key)), ['G2']);
});

test('an Engine loads stills and videos on an uncovered board, not slideshows', () => {
  const M = build({ boards:[board('SB','Board'), board('NDI','NDI Playback Engine',{Serves:'SB'})],
    files:[file('Still','G1'), file('Clip','G1',{Name:'Clip.mp4'}), file('P1','G1',{Button:'Show'}), file('P2','G1',{Button:'Show'})] });
  const w = C.playbackLoadWork(M, M.eventByKey.G1, 'NDI');
  assert.deepEqual(w.buttons.map(b => b.label), ['Clip', 'Still']); assert.equal(w.other, 0);
});

test('Mark all loaded on the Board leaves media put only on a Switcher, and the game’s old tick with it', () => {
  const all = (files, more) => { const M = build({ files, events:[game('G1','2026-10-01',more)] }); return C.boardMarkAll(M, M.eventByKey.G1).map(p => p.key); };
  const files = [file('Mine','G1'), file('Truck','G1',plays('TRI')), file('Both','G1',plays('TRI','DAK')), file('Nowhere','G1',plays())];
  assert.deepEqual(all(files).sort(), ['Both','Mine','Nowhere']);
  assert.deepEqual(all([file('Truck','G1',plays('TRI'))], {'Board Loaded':true}), []);
  assert.deepEqual(all([file('Mine','G1',{'On Board':true}), file('Truck','G1',{...plays('TRI'),'On Board':true})], {'Board Loaded':true}), ['G1']);
  assert.deepEqual(all([file('Truck','G1',plays('TRI'))], {Board:'TRI'}), ['Truck']);  // the game is the Switcher’s own work
});

test('a game’s media is fitted to the scoreboard picked on it, else its venue’s, on the page and on the server', () => {
  const boards = [board('SB','Board',{'Picture Size':'1920x1080'}), board('SB2','Board',{Venue:'Elsewhere','Picture Size':'800x600'}), board('DAK','Daktronics Playback',{Serves:'SB'}), board('TRI','Switcher')];
  const files = [file('Tall','G1',{'Picture Info':C.picInfoValue({ mime:'image/png', w:900, h:1600 })}), file('P1','G1',{Button:'Show'}), file('P2','G1',{Button:'Show'})];
  const at = Board => {
    const M = build({ boards, files, events:[game('G1','2026-10-01',{Board})] }), ev = M.eventByKey.G1, w = C.boardWorkSized(M, ev), b = w.buttons.find(x => x.key === 'Tall');
    const size = C.eventBoardSize(M.db, M.db.Events[0]);
    assert.deepEqual(C.boardFitWants(w.board, b).size, size);
    return [size && size.w, b.check.fix > 0];
  };
  assert.deepEqual(at(''), [1920,true]);
  assert.deepEqual(at('SB2'), [800,true]);
  assert.deepEqual(at('DAK'), [1920,true]);
  assert.equal(at('TRI')[0], null);
  boards[1] = board('SB2','Board',{'Picture Size':'800x600'}); boards[2] = board('DAK','Daktronics Playback',{Serves:'SB2'});
  assert.deepEqual(at('DAK'), [800,true]);  // the scoreboard that system serves, not the venue’s first
  const M = build({ boards, files }); assert.equal(C.playbackLoadWork(M, M.eventByKey.G1, 'DAK'), null);
  const L = build({ files, boards:[board('SB','Board',{'Picture Size':'1920x1080'}), board('DAK','Daktronics Playback')] });
  assert.equal(C.playbackLoadWork(L, L.eventByKey.G1, 'DAK').fix, 1);  // To load says so before the media is opened
  assert.equal(C.boardWork(M, M.eventByKey.G1).board, null);  // the Board is as before
});

test('Unstaffed events are listed at any venue, cancelled ones too, and load with their scoreboard', () => {
  const un = (key, date, more) => game(key, date, {'Event Type':'Unstaffed','Home School':'','Away School':'',...more});
  const M = build({ events:[un('U1','2026-10-03'), un('U2','2026-09-01'), un('U3','2026-10-05',{Venue:''}), un('U4','2026-10-06',{Cancelled:true}), un('U5','2026-09-05'), game('G1','2026-10-01')],
    files:[file('Drums','U1'), file('S1','U1',{Button:'Show'}), file('S2','U1',{Button:'Show'})] });
  const U = C.playbackUnstaffed(M);
  assert.deepEqual([keys(U.coming), keys(U.past)], [['U1','U3','U4'], ['U5','U2']]);
  const x = C.playbackLoad(M, 'DAK')[0].games.find(g => g.ev.key === 'U1');
  assert.deepEqual([x.work.dak, x.work.own], [1,2]);  // the slideshow is edited there, never loaded
});

test('a scoreboard no playback system loads has its own To load, by hand', () => {
  const M = build({ boards:[board('SB','Board'), board('TRI','Switcher')], sets:[set('Hype')], files:[file('Mine','G1'), file('Truck','G1',plays('TRI'))] });
  const [g] = C.playbackLoad(M, '');
  assert.deepEqual([g.board.key, keys(g.sets[0].set), g.games.map(x => [x.ev.key, keys(x.work.buttons), x.work.other])], ['SB', ['Hype'], [['G1', ['Mine'], 1]]]);
  const p = C.playbackLoadMark(M, '', 'SB');
  assert.equal(p.n, 2);
  const after = mark(M, p);
  assert.equal(C.playbackLoadMark(after, '', 'SB').n, 0);
  assert.equal(after.db['Event Files'].find(f => f['File Key'] === 'Truck')['On Board'], undefined);
  // once a Daktronics covers it, it is under that system only
  assert.deepEqual(C.playbackLoad(build({ sets:[set('Hype')] }), ''), []);
  assert.equal(C.playbackLoadWork(build(), build().eventByKey.G1, undefined), null);
});

test('every scoreboard and machine Board showed is somewhere in the Media Router', () => {
  const none = { Venue:'' }, two = board('SB2','Board',{Venue:'Other Gym'});
  let M = build({ boards:[board('SB','Board'), two, board('DAK','Daktronics Playback'), board('LOST','NDI Playback Engine',none), board('TRI','Switcher')] });
  assert.deepEqual(keys(C.playbackScoreboards(M, 'DAK')), ['SB']);  // it Serves none, so its venue's
  assert.deepEqual([keys(C.playbackApart(M).systems), keys(C.playbackApart(M).boards)], [['LOST'], ['SB2']]);
  assert.deepEqual(C.playbackWhere(M, 'SB', true), { venue:'test arena', sys:'DAK' });
  assert.equal(C.playbackWhere(M, 'SB2', true), null);
  // an Engine beside a Daktronics gets the logos, but the sets are loaded on the Daktronics
  M = build();
  assert.deepEqual(keys(C.playbackScoreboards(M, 'NDI')), ['SB']);
  assert.equal(C.playbackWhere(M, 'SB', true).sys, 'DAK');
});

test('a game pinned to a playback system no longer in use loads with its venue’s scoreboard', () => {
  for (const [key, kind] of [['OLD','Daktronics Playback'], ['OLDTRI','Switcher']]) {
    const M = build({ boards:[board('SB','Board',{'Picture Size':'1920x1080'}), board('DAK','Daktronics Playback',{Serves:'SB'}), board(key, kind, {Active:false})],
      events:[game('G1','2026-10-01',{Board:key})], files:[file('Senior','G1')] });
    assert.deepEqual(C.playbackLoad(M, 'DAK').map(g => [g.board.key, g.games.map(x => x.ev.key)]), [['SB',['G1']]], kind);
    assert.deepEqual(C.playbackLoadMark(M, 'DAK', 'SB').patches.map(p => p.key), ['Senior']);
    assert.equal(C.boardFitPlace(M, M.eventByKey.G1).key, 'SB');
  }
});

test('media is fitted to the scoreboard it loads on when the one picked is no longer in use', () => {
  const M = build({ boards:[board('A-OLD','Board',{Active:false}), board('SB','Board'), board('DAK','Daktronics Playback',{Serves:'SB'})],
    events:[game('G1','2026-10-01',{Board:'A-OLD'})], files:[file('Senior','G1')] });
  assert.deepEqual(C.playbackLoad(M, 'DAK').map(g => g.board.key), ['SB']);
  assert.equal(C.boardFitPlace(M, M.eventByKey.G1).key, 'SB');
  const alone = build({ boards:[board('A-OLD','Board',{Active:false})], events:[game('G1','2026-10-01',{Board:'A-OLD'})] });
  assert.equal(C.boardFitPlace(alone, alone.eventByKey.G1).key, 'A-OLD');  // nothing else there: its size still counts
});

test('Hide past games leaves an event with no date yet open', () => {
  assert.deepEqual(['', '2026-09-16', '2026-09-17'].map(date => C.playbackPast({ date }, '2026-09-17T09:00')), [false,true,false]);
});

test('media put only on a Switcher is still left when the game’s own Switcher is no longer in use', () => {
  const M = build({ boards:[board('SB','Board'), board('TRI','Switcher'), board('OLDTRI','Switcher',{Active:false})],
    events:[game('G1','2026-10-01',{Board:'OLDTRI'})], files:[file('Clip','G1',plays('TRI'))] });
  assert.deepEqual(C.boardMarkAll(M, M.eventByKey.G1), []);
});

test('a Daktronics with no display row stands for what people look at: To load, picture size, logos, Schools and a set', () => {
  const picture = { 'Picture Info':C.picInfoValue({ mime:'image/png', w:800, h:600 }) };
  const boards = [board('DAK','Daktronics Playback',{'Picture Size':'1920x1080'}), board('NDI','NDI Playback Engine'), board('TRI','Switcher')];
  const M = build({ boards, files:[file('Mine','G1',picture)], sets:[set('Hype',{ 'Board Key':'DAK' })] }), ev = M.eventByKey.G1;
  assert.deepEqual(M.boards.filter(b => C.boardIsDisplay(M, b)).map(b => b.key), ['DAK'], 'never the Engine or the switcher');
  assert.equal(C.schoolBoardOf(M, ev).key, 'DAK');
  assert.deepEqual(keys(C.playbackLoaders(M, 'DAK')), ['DAK']);
  const L = C.playbackLoad(M, 'DAK');
  assert.deepEqual(L.map(g => [g.board.key, g.sets.map(s => s.set.map(b => b.key)), g.games.map(x => x.ev.key), g.setOnly]), [['DAK', [['Hype']], ['G1'], 1]]);
  assert.deepEqual(C.playbackLoad(M, 'NDI'), [], 'the Daktronics loads it');
  assert.deepEqual(C.playbackLoadMark(M, 'DAK', 'DAK').patches.map(p => p.key).sort(), ['Hype', 'Mine']);
  const w = C.boardWorkSized(M, ev);
  assert.equal(w.board.key, 'DAK'); assert.equal(w.fix, 1, 'an 800 × 600 picture is checked against the size');
  assert.deepEqual(C.boardFitWants(w.board, w.buttons[0]).files.map(f => f.key), ['Mine']);
  assert.deepEqual(C.eventBoardSize(M.db, M.db.Events[0]), { w:1920, h:1080 });
  assert.equal(C.boardLogos(M, 'DAK').rows.length, 2, 'both visitors');
  assert.deepEqual(C.boardLogoTodo(M), [], 'its courier copies the logos, so no To-do asks for each');
  assert.deepEqual(keys(C.playbackScoreboards(M, 'DAK')), ['DAK']); assert.deepEqual(C.playbackApart(M).boards, []);
  assert.ok(C.schoolBoards(M).boards.some(g => g.id === 'b:DAK'), 'Library › Schools lists it');
  const none = build({ boards:[board('DAK','Daktronics Playback')], files:[file('Mine','G1',picture)] });
  assert.equal(C.boardWorkSized(none, none.eventByKey.G1).fix, 0, 'no size yet: nothing to fix');
});

test('a venue that still has a display row keeps it, and a Daktronics whose display is unticked takes over', () => {
  const dak = board('DAK','Daktronics Playback');
  let M = build({ boards:[board('SB','Board'), dak] });
  assert.equal(C.boardIsDisplay(M, M.boardByKey.DAK), false); assert.equal(C.schoolBoardOf(M, M.eventByKey.G1).key, 'SB');
  M = build({ boards:[board('SB','Board',{Active:false}), {...dak, Serves:'SB'}] });
  assert.equal(C.schoolBoardOf(M, M.eventByKey.G1).key, 'DAK');
});

test('hype videos go on the Daktronics itself: no display row is added', () => {
  const M = build({ boards:[board('DAK','Daktronics Playback')] });
  assert.deepEqual(C.hypeGymSports(M), []);
  const t = C.hypeTargets(M, null, true); assert.ok(t.length && t.every(x => x.s.board.key === 'DAK'));
  const p = C.hypePlan(M, [{ item:{ id:'fake-hype', name:'Volleyball Hype.mp4' }, target:t[0] }], '2026-09-17T09:00');
  assert.deepEqual([p.boards, p.serves, p.puts.map(r => r['Board Key'])], [[], [], ['DAK']]);
});

test('a Daktronics picked on a game leaves it with a display row still in use at the game’s venue', () => {
  for (const Venue of ['', 'Elsewhere']) {
    const M = build({ boards:[board('SB','Board',{'Picture Size':'1920x1080'}), board('DAK','Daktronics Playback',{Venue})], events:[game('G1','2026-10-01',{Board:'DAK'})] });
    assert.equal(C.schoolBoardOf(M, M.eventByKey.G1).key, 'SB'); assert.equal(C.boardFitPlace(M, M.eventByKey.G1).key, 'SB');
  }
});

test('two gyms, each one school’s: a hype video finds its Daktronics by the home school', () => {
  const at = (key, date, Venue, home) => game(key, date, { Venue, 'Home School':home });
  const M = build({ boards:[board('A','Daktronics Playback',{Venue:'Gym A'}), board('B','Daktronics Playback',{Venue:'Gym B'})],
    events:[at('G1','2026-10-01','Gym A','High'), at('G2','2026-10-08','Gym B','East')] });
  const x = C.hypeFound(M, [{ id:'fake-hype', name:'WEHS Volleyball Hype.mp4', mime:'video/mp4' }])[0];
  assert.equal(x.target && x.target.s.board.key, 'B', x.why);
});

test('the schools a Daktronics’ colours file names keep their order as games pass, so it isn’t written again', () => {
  const at = now => { const M = build({ boards:[board('DAK','Daktronics Playback')], events:[game('G1','2026-09-20',{'Away School':'Sachse'}), game('G2','2026-10-08',{'Away School':'Garland'})] });
    M.db.Schools = ['Garland','Sachse'].map((s, i) => ({ 'School Key':'SC' + i, School:s, Shorthand:s.slice(0,3).toUpperCase(), Active:true }));
    const N = C.buildModel(M.db, { year:YEAR, now }); return C.courierSchools(N, N.boardByKey.DAK).map(s => s.code); };
  assert.equal(at('2026-09-17T09:00').length, 2); assert.deepEqual(at('2026-09-25T09:00'), at('2026-09-17T09:00'));
});
