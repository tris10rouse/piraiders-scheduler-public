'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { C, base, fileRow, localOf } = require('./core/_engine.js'), { world } = require('./core/_server.js'), { clone } = require('./core/_shared.js');
const schemas = require('../tools/engine_schemas.js');
const YEAR = '2026-2027', MS = Date.parse('2026-10-09T15:00:00Z'), PC = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c50';
const plays = (...k) => ({ Data:JSON.stringify({ 'piraiders.plays':k }) });
/** A stadium with a scoreboard, its Daktronics, a TriCaster and a 3Play; games tonight, on Wednesday and in three weeks. */
function sheet(files, o = {}) {
  const db = base(), ev = k => db.Events.find(e => e['Event Key'] === k), sys = (key, name, kind, more) => ({ ...C.boardRow({ key, name, kind, venue:'Test Stadium' }), ...more });
  db.Boards = [sys('BD0001', 'Video board', 'Board'), sys('BD0010', 'Daktronics', 'Daktronics Playback', { Serves:'BD0001' }), sys('BD0012', 'TriCaster', 'Switcher', o.tri), sys('BD0013', '3Play', 'Replay')];
  db['Board Buttons'] = []; db.Events = db.Events.filter(e => e['Event Key'] !== 'EV9705');
  [['EV9701', '2026-10-09'], ['EV9702', '2026-10-14'], ['EV9704', '2026-10-30']].forEach(([k, d]) => Object.assign(ev(k), { 'Event Date':d, 'Event Start':'19:00', 'Event End':'22:00', Venue:'Test Stadium', Board:'', 'Event Type':'Football' }));
  db['Event Files'] = files.map(([key, event, label, more]) => ({ ...fileRow(key, event, label, { Button:label, Kind:'Board' }), ...more }));
  if (o.db) o.db(db);
  return db;
}
const drive = (over = {}) => id => ({ mime:'image/png', name:'x.png', path:'Event Files/' + id + '.png', size:1000, md5:require('node:crypto').createHash('md5').update(id).digest('hex'), ...over[id] });
const list = (db, key = 'BD0012', o = {}) => { const ms = o.ms || MS; return C.courierBoardList(C.buildModel(db, { year:YEAR, now:localOf(ms).slice(0, 16) }), key, { localOf, nowMs:ms, listSequence:1, drive:o.drive || drive(), colours:null, versions:{}, journal:null }); };
const names = r => r.list.files.map(f => [f.fileKey, f.suggestedFileName, f.eventKeys.join()]);

test('a TriCaster’s own list has only what was put on it, for every game left this season', () => {
  const db = sheet([['EF0001', 'EV9701', 'Intro', plays('BD0012')], ['EF0002', 'EV9701', 'Sponsor wall'], ['EF0003', 'EV9702', 'Lineup', plays('BD0010', 'BD0012')], ['EF0004', 'EV9704', 'Later', plays('BD0012')], ['EF0005', 'EV9701', 'Off', plays()]]);
  const r = list(db); assert.deepEqual(names(r), [['EF0001', 'Intro.png', 'EV9701'], ['EF0003', 'Lineup.png', 'EV9702'], ['EF0004', 'Later.png', 'EV9704']]);
  assert.equal(r.list.contractVersion, 'piraiders-board-list/1'); assert.deepEqual([r.list.boardKey, r.list.boardName], ['BD0012', 'TriCaster']); assert.deepEqual(r.list.windows.map(w => w.eventKey), ['EV9701', 'EV9702', 'EV9704']);
  assert.deepEqual(r.fresh, [], 'no Daktronics button to make'); assert.ok(r.list.files.every(f => f.button === null && f.teamCode === null));
  assert.deepEqual(names(list(db, 'BD0013')), [], 'nothing on the 3Play');
  assert.deepEqual(names(list(db, 'BD0001')).map(x => x[0]).sort(), ['EF0002', 'EF0003'], 'the scoreboard’s list as before'); assert.equal(list(db, 'BD0010').list, null, 'a Daktronics machine has no list of its own');
});
test('several pictures are numbered files, a group’s media is one file for its games, and another game’s media with a shared name has its day', () => {
  const db = sheet([['EF0001', 'EV9701', 'Seniors', plays('BD0012')], ['EF0002', 'EV9701', 'Seniors', plays('BD0012')], ['EF0003', 'EV9701', 'Runout', plays('BD0012')], ['EF0004', 'EV9702', 'Runout', plays('BD0012')],
    ['EF0005', '', 'Logo', { Data:JSON.stringify({ 'piraiders.group':{ sport:'Football' }, 'piraiders.plays':['BD0012'] }) }]]), r = list(db);
  assert.deepEqual(names(r).sort(), [['EF0001', 'Seniors 1.png', 'EV9701'], ['EF0002', 'Seniors 2.png', 'EV9701'], ['EF0003', 'Runout.png', 'EV9701'], ['EF0004', 'Runout Oct 14.png', 'EV9702'], ['EF0005', 'Logo.png', 'EV9701,EV9702,EV9704']]);
  assert.deepEqual(r.left, []);
  assert.deepEqual(names(list(db, 'BD0012', { ms:Date.parse('2026-10-10T04:00:00Z') })).sort(), [['EF0004', 'Runout Oct 14.png', 'EV9702'], ['EF0005', 'Logo.png', 'EV9702,EV9704']], 'after the first game, under the same names');
});
test('two games’ sets under one name are never mixed, sets are numbered as a person counts, and the narrower group keeps a name', () => {
  const set = (ev, from, n, more) => Array.from({ length:n }, (_, i) => ['EF' + (from + i), ev, 'Seniors', { ...plays('BD0012'), Name:'Slide ' + (i + 1) + '.png', ...more }]);
  const a = sheet([...set('EV9701', 1000, 2), ...set('EV9702', 2000, 3)]); assert.deepEqual(names(list(a)).map(x => x.slice(0, 2).join(' ')), ['EF1000 Seniors 1.png', 'EF1001 Seniors 2.png', 'EF2000 Seniors Oct 14 1.png', 'EF2001 Seniors Oct 14 2.png', 'EF2002 Seniors Oct 14 3.png']);
  assert.deepEqual(names(list(a, 'BD0012', { ms:Date.parse('2026-10-10T04:00:00Z') })).map(x => x[0]), ['EF2000', 'EF2001', 'EF2002'], 'after the first game');
  assert.deepEqual(names(list(sheet(set('EV9701', 1000, 11)))).find(x => x[0] === 'EF1010')[1], 'Seniors 11.png');
  const same = sheet([...set('EV9701', 1000, 2), ...set('EV9702', 2000, 2)]); same['Event Files'].forEach(r => { r['Drive ID'] = 'DRV_' + r.Name[6]; }); assert.equal(names(list(same)).length, 4, 'the same files on both games');
  const g = (key, group) => [key, '', 'Hype', { Data:JSON.stringify({ 'piraiders.group':group, 'piraiders.plays':['BD0012'] }) }];
  assert.deepEqual(names(list(sheet([g('EF0001', { sport:'Football' }), g('EF0002', { sport:'Football', venue:'Test Stadium' })]))), [['EF0002', 'Hype.png', 'EV9701,EV9702,EV9704']]);
});
test('a game set to play on the TriCaster sends it what is on no other system by choice; a file it can’t copy is named', () => {
  const pin = db => { db.Events.find(e => e['Event Key'] === 'EV9701').Board = 'BD0012'; };
  assert.deepEqual(names(list(sheet([['EF0001', 'EV9701', 'Intro'], ['EF0002', 'EV9701', 'Wall', plays('BD0010')]], { db:pin }))), [['EF0001', 'Intro.png', 'EV9701']]);
  const r = list(sheet([['EF0001', 'EV9701', 'Deck', plays('BD0012')], ['EF0002', 'EV9701', 'Sound', plays('BD0012')]]), 'BD0012', { drive:id => /EF0001/.test(id) ? { why:'it is a Google file' } : drive()(id) && { ...drive()(id), mime:'audio/mpeg' } });
  assert.deepEqual(r.list.files, []); assert.deepEqual(r.left.map(x => x.why), ['it is a Google file', 'not a picture or a video']);
  const off = list(sheet([['EF0001', 'EV9701', 'Intro', plays('BD0012')]], { tri:{ Active:false } })); assert.deepEqual([off.list.files, off.list.windows], [[], []], 'not in use: an empty list');
});
test('its row says by hand until it is paired, then how much was copied; an Engine on it is said', () => {
  const M = C.buildModel(sheet([]), { year:YEAR, now:'2026-10-09T10:00' }), b = M.boardByKey.BD0012, m = o => ({ id:'M1', board:'BD0012', paired:{ at:'2026-10-09T08:00' }, heard:'2026-10-09T09:58', ...o }), line = o => C.playbackHealth(M, b, o ? [m(o)] : [], '2026-10-09T10:00').line;
  assert.equal(line(), 'Not paired · load by hand'); assert.equal(line({ files:{ have:1, of:2 } }), 'Courier online · 1 of 2 files copied'); assert.equal(line({ files:{ have:2, of:2 } }), 'Courier online · every file copied'); assert.match(line({ engine:true }), /set its Kind/);
  assert.deepEqual(C.boardLists(M, 'BD0012'), ['BD0012']); assert.deepEqual(C.boardLists(M, 'BD0010'), ['BD0001']); assert.deepEqual(C.boardLists(M, 'BD0001'), []);
  const st = { seq:3, names:{ A:'a', B:'b' }, versions:{ A:{ version:2 }, B:{ version:1 }, OLD:{ version:1 } } };
  assert.deepEqual(C.courierOwnCopied(st, { A:{ got:1 }, B:{ got:1 }, OLD:{ got:1 } }), { have:1, of:2 }); assert.equal(C.courierOwnCopied(undefined, {}), null);
  const none = C.courierProblemRows(M, [{ ...m(), health:[], problems:[{ type:'nottaken', board:'BD0012', fileKey:'A', version:1, name:'Intro' }] }], '2026-10-09T10:00'); assert.match(none[0].title, /No machine at TriCaster takes Intro/);
});
test('the server writes a TriCaster’s list only once it is paired, and takes reports about it from that machine only', () => {
  const src = sheet([['EF0001', 'EV9701', 'Intro', plays('BD0012')]]);
  const w = world({ drive:true, seed:db => { ['Boards', 'Board Buttons', 'Events', 'Event Files'].forEach(t => { db[t] = src[t]; }); } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  [['Event Feed Folder ID', ex.id], [C.DRIVE_MAIN_KEY, pi.id]].forEach(([k, v]) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); });
  const lists = () => Object.values(w.items).filter(x => x.kind === 'file' && x.name === 'list.json').map(x => w.where(x).split(' › ').pop()).sort();
  assert.equal(w.gas.feedBoardsRun_(0, 'BD0012').boards, 0); assert.ok(w.gas.feedBoardsRun_(), 'the feed is on'); assert.deepEqual(lists(), ['BD0001'], 'not paired: as before');
  assert.throws(() => w.gas.apiMachinePair({ board:'BD0001' }), /not a display/);
  const r = clone(w.gas.apiMachinePair({ board:'BD0012' })); assert.equal(r.keyId, 'k1'); assert.equal(r.code, C.enginePairingCode(C.engineBase32Bytes(r.secret), 'k1'), 'one code to enter'); assert.deepEqual(lists(), ['BD0001', 'BD0012'], 'there at once, for the courier’s Setup'); assert.ok(!Object.values(w.items).some(x => x.name === 'colours.json' && /BD0012/.test(w.where(x))));
  const me = r.machines.find(m => m.board === 'BD0012'); assert.deepEqual([me.files.have, me.newButtons], [0, []]); assert.equal(me.upd.product, 'courier');
  const serves = w.gas.feedServesFn_({ id:PC, board:'BD0012' }, src.Boards); assert.deepEqual([clone(serves(PC)), clone(serves('other'))], [['BD0012'], []]);
  const json = () => JSON.parse(Object.values(w.items).find(x => x.name === 'list.json' && /BD0012/.test(w.where(x))).text), b = w.row('Boards', 'BD0012'), first = json(); assert.equal(first.listSequence, 1);
  w.save({ table:'Boards', key:'BD0012', before:b, after:{ ...b, Kind:'Daktronics Playback', Serves:'BD0001' } }); w.gas.feedBoardsRun_(); assert.deepEqual([json().windows, json().files, json().listSequence], [[], [], 2], 'it reads a scoreboard’s list now: a last, empty list');
  w.gas.feedBoardsRun_(); assert.equal(json().listSequence, 2, 'once');
  const again = clone(w.gas.apiMachinePair({ board:'BD0012' })); assert.deepEqual([again.kept, again.id, again.code], [true, r.id, C.enginePairingCode(C.engineBase32Bytes(again.secret), 'k2')], 'Pair again: the same folder, the next key in the code');
  assert.equal(w.errors.length, 0, w.errors.join('\n'));
});
test('each piece on the TriCaster has a player, picked per game or per group, and its list says which', () => {
  const kinds = { mime:'video/mp4', name:'x.mp4' }, vid = more => ({ Name:'clip.mp4', ...more });
  const db = sheet([['EF0001', 'EV9701', 'Intro', { ...plays('BD0012', 'BD0013'), ...vid() }], ['EF0002', 'EV9701', 'Wall', plays('BD0012')], ['EF0003', '', 'Logo', { Data:JSON.stringify({ 'piraiders.group':{ sport:'Football' }, 'piraiders.plays':['BD0012'] }) }]]);
  const id = db['Event Files'][0]['Drive ID'], mime = drive({ [id]:kinds }), M = d => C.buildModel(d, { year:YEAR, now:'2026-10-09T10:00' }), item = (d, ev, label) => C.byEventGame(M(d), ev).items.find(x => x.label === label);
  const tags = d => Object.fromEntries(list(d, 'BD0012', { drive:mime }).list.files.map(f => [f.suggestedFileName, f.tags.join()]));
  assert.deepEqual(tags(db), { 'Intro.mp4':'ddr1', 'Wall.png':'still,gfx1', 'Logo.png':'still,gfx1' });
  assert.deepEqual(item(db, 'EV9701', 'Intro').outputs, { BD0012:'ddr1' }, 'the 3Play has no players');
  assert.deepEqual(list(db, 'BD0013', { drive:mime }).list.files[0].tags, []);
  const save = plan => { assert.equal(plan.ok, true); plan.patch.forEach(p => { db['Event Files'].find(r => r['File Key'] === p.key).Data = p.Data; }); };
  save(C.byEventOutput(M(db), 'EV9701', item(db, 'EV9701', 'Intro').key, 'BD0012', 'ddr2')); save(C.byEventOutput(M(db), 'EV9701', item(db, 'EV9701', 'Wall').key, 'BD0012', 'gfx2'));
  save(C.byEventRuleOutput(M(db), C.byEventRules(M(db))[0].id, 'BD0012', 'ddr1'));
  assert.deepEqual(tags(db), { 'Intro.mp4':'ddr2', 'Wall.png':'still,gfx2', 'Logo.png':'still,ddr1' }); assert.equal(C.byEventRules(M(db))[0].outputs.BD0012, 'ddr1');
  save(C.byEventOutput(M(db), 'EV9701', item(db, 'EV9701', 'Wall').key, 'BD0012', 'gfx1')); assert.equal(tags(db)['Wall.png'], 'still,gfx1');
  for (const bad of [1, 'ddr3', 'sound', '', null]) assert.equal(C.byEventOutput(M(db), 'EV9701', item(db, 'EV9701', 'Wall').key, 'BD0012', bad).ok, false);
  const own = C.byEventOutput(M(db), 'EV9701', item(db, 'EV9701', 'Logo').key, 'BD0012', 'gfx2'); assert.equal(own.own, true); assert.deepEqual(JSON.parse(own.add[0].data)['piraiders.outputs'], { BD0012:'gfx2' });
});
test('a TriCaster’s list has the times of every game at its venue, and a video with a plain name is on DDR 1', () => {
  const db = sheet([['EF0001', 'EV9702', 'Intro', { ...plays('BD0012'), Name:'Intro final' }]]), r = list(db, 'BD0012', { drive:drive({ [sheet([['EF0001', 'EV9702', 'Intro']])['Event Files'][0]['Drive ID']]:{ mime:'video/mp4', name:'Intro final' } }) });
  assert.deepEqual(r.list.windows.map(w => w.eventKey), ['EV9701', 'EV9702', 'EV9704'], 'tonight’s game has nothing on the TriCaster'); assert.deepEqual(r.list.files.map(f => [f.kind, f.tags.join(), f.eventKeys.join()]), [['video', 'ddr1', 'EV9702']]);
});
test('the TriCaster’s default players are settings: media on the default follows them, a player picked by hand stays', () => {
  const db = sheet([['EF0001', 'EV9701', 'Intro', { ...plays('BD0012'), Name:'a.mp4' }], ['EF0002', 'EV9701', 'Runout', { ...plays('BD0012'), Name:'b.mp4' }], ['EF0003', 'EV9701', 'Wall', plays('BD0012')], ['EF0004', '', 'Logo', { Data:JSON.stringify({ 'piraiders.group':{ sport:'Football' }, 'piraiders.plays':['BD0012'] }) }]]);
  const vids = Object.fromEntries(db['Event Files'].slice(0, 2).map(r => [r['Drive ID'], { mime:'video/mp4', name:r.Name }])), M = () => C.buildModel(db, { year:YEAR, now:'2026-10-09T10:00' }), item = l => C.byEventGame(M(), 'EV9701').items.find(x => x.label === l);
  const tags = () => Object.fromEntries(list(db, 'BD0012', { drive:drive(vids) }).list.files.map(f => [f.suggestedFileName.split('.')[0], f.tags.at(-1)])), set = (k, v) => { db.Settings = db.Settings.filter(s => s.Setting !== k).concat({ Setting:k, Value:v }); };
  const pick = (l, v) => { const p = C.byEventOutput(M(), 'EV9701', item(l).key, 'BD0012', v); assert.equal(p.ok, true); p.patch.forEach(x => { db['Event Files'].find(r => r['File Key'] === x.key).Data = x.Data; }); };
  assert.deepEqual(item('Runout').auto, { BD0012:1 }); pick('Runout', 'ddr1'); assert.deepEqual(item('Runout').auto, {}, 'the default’s own player, picked by hand');
  set(C.mediaPlayerSetting('video', 'BD0012'), 'DDR 2'); set(C.mediaPlayerSetting('picture', 'BD0012'), 'GFX 2'); set(C.mediaPlayerSetting('video', 'BD0099'), 'GFX 1');
  assert.deepEqual(tags(), { Intro:'ddr2', Runout:'ddr1', Wall:'gfx2', Logo:'gfx2' });
  assert.deepEqual([C.byEventRules(M())[0].outputs, C.byEventRules(M())[0].auto], [{ BD0012:'gfx2' }, { BD0012:1 }]);
  pick('Runout', 'default'); assert.equal(tags().Runout, 'ddr2'); assert.deepEqual(JSON.parse(db['Event Files'][1].Data), { 'piraiders.plays':['BD0012'] });
  set(C.mediaPlayerSetting('video', 'BD0012'), 'nonsense'); assert.equal(tags().Intro, 'ddr1');
});
test('another player for a group’s media on one game keeps it on its systems there, and the other games as they were', () => {
  for (const [kept, on, v, want] of [[undefined, ['BD0012'], 'gfx2', 'gfx2'], [undefined, ['BD0012'], 'gfx1', 'gfx1'], ['gfx2', ['BD0012'], 'default', 'gfx1'], [undefined, ['BD0010', 'BD0012'], 'ddr2', 'ddr2']]) {
    const db = sheet([['EF0001', '', 'Logo', { Data:JSON.stringify({ 'piraiders.group':{ sport:'Football' }, 'piraiders.plays':on, ...(kept ? { 'piraiders.outputs':{ BD0012:kept } } : {}) }) }]]), M = () => C.buildModel(db, { year:YEAR, now:'2026-10-09T10:00' }), item = () => C.byEventGame(M(), 'EV9701').items.find(x => x.label === 'Logo');
    const plan = C.byEventOutput(M(), 'EV9701', item().key, 'BD0012', v); assert.equal(plan.own, true);
    plan.add.forEach((a, i) => db['Event Files'].push(C.byEventNewRow({ key:'EF900' + i, year:YEAR, event:'EV9701', kind:'Board', name:a.from.Name, link:a.from.Link, driveId:a.from['Drive ID'], now:'2026-10-09T10:00', from:a.from, data:a.data })));
    assert.deepEqual([item().on, item().outputs, !!item().rule], [on, { BD0012:want }, false]);
    assert.deepEqual(list(db).list.files.map(f => [f.eventKeys.join(), f.tags.at(-1)]).sort(), [['EV9701', want], ['EV9702,EV9704', kept || 'gfx1']]);
  }
});
test('the whole season is listed inside what an installed courier takes: 50 games, and a later game’s file with none yet', () => {
  const db = sheet([]), e0 = db.Events.find(e => e['Event Key'] === 'EV9701'); db['Event Files'] = [];
  for (let i = 0; i < 70; i++) {
    const day = new Date(Date.UTC(2026, 9, 10 + i)).toISOString().slice(0, 10), k = 'EV' + (5000 + i); db.Events.push({ ...e0, 'Event Key':k, 'Event Date':day });
    db['Event Files'].push({ ...fileRow('EF' + (5000 + i), k, 'Ad ' + i, { Button:'Ad ' + i, Kind:'Board' }), ...plays('BD0010', 'BD0012') });
  }
  const asked = {}, d = drive(), r = list(db, 'BD0012', { drive:(id, later) => { asked[id] = later; return d(id); } });
  assert.equal(r.list.files.length, 70); assert.equal(r.list.windows.length, 50); assert.deepEqual([r.list.files[0].eventKeys, r.list.files[69].eventKeys], [['EV5000'], []]);
  const bytes = C.engineUtf8(C.engineJson(r.list)); assert.equal(C.courierListRead(bytes, { folder:'BD0012' }).result, 'applied');
  assert.deepEqual([Object.values(asked).filter(x => !x).length, asked[db['Event Files'][69]['Drive ID']]], [7, true], 'only the coming week is looked at on every run');
  const board = list(db, 'BD0001'); assert.equal(board.list.files.length, 70); assert.equal(board.fresh.length, 7, 'buttons to make: the coming week’s');
  const wait = list(db, 'BD0012', { drive:(id, later) => later ? { why:'x', later:true } : d(id) }); assert.equal(wait.list.files.length, 7); assert.deepEqual(wait.left, [], 'a file waiting to be looked at is nothing to fix');
});
test('over the size of a list, the latest games’ files wait', () => {
  const long = 'a folder with quite a long name to fill the list up/'.repeat(7), db = sheet(Array.from({ length:1700 }, (_, i) => ['EF' + (3000 + i), i < 5 ? 'EV9701' : 'EV9704', 'Ad ' + i, plays('BD0012')]));
  const r = list(db, 'BD0012', { drive:id => ({ ...drive()(id), path:long + id + '.png' }) }); assert.ok(C.engineUtf8(C.engineJson(r.list)).length <= 1048576);
  const many = sheet(Array.from({ length:900 }, (_, i) => ['EF' + (3000 + i), '', 'Ad ' + i, { Data:JSON.stringify({ 'piraiders.group':{ sport:'Football' }, 'piraiders.plays':['BD0012'] }) }])), e0 = many.Events.find(e => e['Event Key'] === 'EV9701');
  for (let i = 0; i < 60; i++) many.Events.push({ ...e0, 'Event Key':'EV' + (5000 + i), 'Event Date':new Date(Date.UTC(2026, 9, 10 + i)).toISOString().slice(0, 10) });
  const g = list(many), size = C.engineUtf8(C.engineJson(g.list)).length; assert.ok(size <= 1048576 && size > 900000, 'files for 50 games each: ' + size);
  assert.ok(r.list.files.length > 1000 && r.list.files.length < 1700); assert.equal(r.list.files.filter(f => f.eventKeys[0] === 'EV9701').length, 5); assert.match(r.left.at(-1).why, /list is full/);
});
test('two games on one day with different media of one name are told apart by the time', () => {
  const db = sheet([['EF0001', 'EV9701', 'Runout', plays('BD0012')], ['EF0002', 'EV9702', 'Runout', plays('BD0012')], ['EF0003', 'EV9704', 'Runout', plays('BD0012')]]);
  Object.assign(db.Events.find(e => e['Event Key'] === 'EV9702'), { 'Event Start':'14:00', 'Event End':'16:00' }); db.Events.find(e => e['Event Key'] === 'EV9704')['Event Date'] = '2026-10-14';
  assert.deepEqual(names(list(db)).map(x => x[1]), ['Runout.png', 'Runout Oct 14.png', 'Runout Oct 14 7pm.png']);
});
test('this week’s files taking long never keeps later games’ from being looked at', () => {
  const w = world({ drive:true }), pi = w.folder('PiRaiders'), ids = Array.from({ length:8 }, (_, i) => pi.createFile(i + '.png', 'x', 'image/png').getId());
  const look = w.gas.feedBoardsDrive_(pi.id, {}, {}, 0); assert.deepEqual(ids.map(id => !!look(id, true).later), [false, false, false, false, false, true, true, true]);
});
test('later games’ files are looked at in Drive now and then, never past the time a run has for them; a busy Drive keeps them listed', () => {
  const w = world({ drive:true }), pi = w.folder('PiRaiders'), f = pi.createFile('a.png', 'x', 'image/png'), id = f.getId(), known = {}, real = w.gas.Drive.Files.get; let asks = 0, broken = '';
  w.gas.Drive.Files.get = (...a) => { asks++; if (broken) throw new Error(broken); return real(...a); };
  const look = (later, stopAt = Infinity) => clone(w.gas.feedBoardsDrive_(pi.id, {}, known, stopAt)(id, later));
  assert.equal(look(true).path, 'a.png'); assert.equal(asks, 1);
  assert.deepEqual([look(true).path, asks], ['a.png', 1], 'remembered'); assert.deepEqual([look(false).path, asks], ['a.png', 2], 'a game this week: always looked at');
  known[id].at -= 7 * 3600000; broken = 'Rate limit exceeded'; assert.equal(look(true).path, 'a.png');
  broken = 'File not found: x'; assert.match(look(true).why, /can’t find it/);
});
test('an Engine has its own list with every school’s logo and the colours, needing no scoreboard, and no media', () => {
  const src = sheet([['EF0001', 'EV9701', 'Intro', plays('BD0020')]], { db:db => {
    db.Boards = db.Boards.filter(b => b['Board Key'] !== 'BD0001').concat({ ...C.boardRow({ key:'BD0020', name:'Stadium NDI', kind:'NDI Playback Engine', venue:'Test Stadium' }) });
    db.Schools = ['North', 'South', 'Riverbend'].map((n, i) => ({ 'School Key':'SC000' + (i + 1), School:n, Shorthand:'S' + i, 'Logo Drive ID':'LOGO' + i, 'Primary Colour':'#102030', Active:true }));
  } });
  const M = C.buildModel(src, { year:YEAR, now:'2026-10-09T10:00' }), withLogo = M.schools.filter(s => s.active && s.logoId).length; assert.ok(withLogo > 1);
  const r = list(src, 'BD0020', { drive:id => ({ ...drive()(id), path:'Logos/' + id + '.png' }) });
  assert.deepEqual([...new Set(r.list.files.map(f => f.kind))], ['logo']); assert.equal(r.list.files.length, withLogo); assert.ok(r.list.windows.some(w => w.eventKey === 'EV9701'));
  assert.equal(Object.keys(C.courierColours(M, 'BD0020').schools).length, M.schools.filter(s => s.active).length);
  assert.deepEqual(C.boardLists(M, 'BD0020'), ['BD0020']); assert.deepEqual(C.boardHealthRows(M).map(b => b.key), ['BD0010', 'BD0020']);
  const w = world({ drive:true, seed:db => { ['Boards', 'Board Buttons', 'Events', 'Event Files', 'Schools'].forEach(t => { db[t] = src[t]; }); } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  [['Event Feed Folder ID', ex.id], [C.DRIVE_MAIN_KEY, pi.id]].forEach(([k, v]) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); });
  const own = n => Object.values(w.items).find(x => x.name === n && /BD0020/.test(w.where(x)));
  w.gas.feedBoardsRun_(); assert.equal(own('list.json'), undefined, 'not paired: none');
  const p = clone(w.gas.apiMachinePair({ board:'BD0020' })); assert.ok(own('list.json') && own('colours.json'), 'there at once, for the Engine’s Setup');
  assert.ok(JSON.parse(own('list.json').text).files.some(f => f.fileKey === 'BD0020-COLOURS'));
  assert.deepEqual(p.machines.find(m => m.board === 'BD0020').health.map(h => h.board), ['BD0020']);
  const b = w.row('Boards', 'BD0020'); w.save({ table:'Boards', key:'BD0020', before:b, after:{ ...b, Kind:'Switcher' } }); w.gas.feedBoardsRun_(); assert.deepEqual(JSON.parse(own('list.json').text).files, [], 'its Kind changed: a TriCaster’s list, no logos');
  assert.equal(w.errors.length, 0, w.errors.join('\n'));
});
test('an Engine is sent each school’s name and mascot beside the colours, and the colours file stays as older Engines read it', () => {
  const src = sheet([], { db:db => {
    db.Boards.push({ ...C.boardRow({ key:'BD0020', name:'Stadium NDI', kind:'NDI Playback Engine', venue:'Test Stadium' }) });
    db.Schools = [['Northfield', 'NTH', 'Herons'], ['Riverbend', 'RVB', ''], ['Lakeview', '', 'Otters'], ['Oldtown', 'OLD', 'Owls', false]].map(([School, Shorthand, Mascot, Active = true], i) => ({ 'School Key':'SC000' + (i + 1), School, Shorthand, Mascot, Active }));
  } });
  const M = C.buildModel(src, { year:YEAR, now:'2026-10-09T10:00' }), doc = C.courierSchoolNames(M, 'BD0020');
  assert.deepEqual(clone(doc.schools), { NTH:{ name:'Northfield', mascot:'Herons' }, RVB:{ name:'Riverbend', mascot:null } }, 'only schools in use with a Shorthand, and a mascot that isn’t set is said to be missing');
  assert.equal(C.courierSchoolNamesShape(doc), ''); assert.deepEqual(schemas.check('school-names', clone(doc)), []);
  for (const bad of [{ name:'', mascot:null }, { name:' North', mascot:null }, { name:'N'.repeat(101), mascot:null }, { name:'North' }, { name:'North', mascot:'' }, { name:'a\u0001b', mascot:null }]) {
    const d = clone(doc); d.schools.NTH = bad; assert.equal(C.courierSchoolNamesShape(d), 'schools/NTH'); assert.notDeepEqual(schemas.check('school-names', d), [], JSON.stringify(bad));
  }
  assert.equal(C.courierSchoolNames(M, 'BD0010'), null, 'a Daktronics has no use for them'); assert.equal(C.courierSchoolNames(M, 'BD0012'), null);
  assert.deepEqual(schemas.check('colours', clone(C.courierColours(M, 'BD0020'))), []);
  const w = world({ drive:true, seed:db => { ['Boards', 'Board Buttons', 'Events', 'Event Files', 'Schools'].forEach(t => { db[t] = src[t]; }); } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  [['Event Feed Folder ID', ex.id], [C.DRIVE_MAIN_KEY, pi.id]].forEach(([k, v]) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); });
  const own = n => JSON.parse(Object.values(w.items).find(x => x.name === n && /BD0020/.test(w.where(x))).text), entry = part => own('list.json').files.find(f => f.fileKey === 'BD0020-' + part);
  w.gas.apiMachinePair({ board:'BD0020' }); assert.deepEqual(own('schools.json').schools, clone(doc.schools)); assert.deepEqual(schemas.check('board-list', own('list.json')), []);
  const names = entry('SCHOOLS'); assert.deepEqual([names.kind, names.tags, names.suggestedFileName, names.version], ['data', ['colours', 'schools'], 'schools-BD0020.json', 1]); assert.match(names.drivePath, /BD0020\/schools\.json$/);
  const b = w.row('Schools', 'SC0002'); w.save({ table:'Schools', key:'SC0002', before:b, after:{ ...b, Mascot:'Rapids' } }); w.gas.feedBoardsRun_();
  assert.equal(own('schools.json').schools.RVB.mascot, 'Rapids'); assert.deepEqual([entry('SCHOOLS').version, entry('COLOURS').version], [2, 1], 'only the file that changed is sent again');
  const seq = own('list.json').listSequence; w.gas.feedBoardsRun_(); assert.equal(own('list.json').listSequence, seq, 'nothing new: nothing written');
  assert.ok(!Object.values(w.items).some(x => x.name === 'schools.json' && !/BD0020/.test(w.where(x))));
  assert.equal(C.courierDataName('BD0020-SCHOOLS'), 'The school names file'); assert.equal(C.courierDataName('BD0020-COLOURS'), 'The colours file'); assert.equal(C.courierDataName('EF0001'), '');
  assert.equal(w.errors.length, 0, w.errors.join('\n'));
});
test('an Engine beside a scoreboard may read either list, and its health follows the one it says it reads', () => {
  const src = sheet([], { db:db => { db.Boards.push({ ...C.boardRow({ key:'BD0020', name:'Stadium NDI', kind:'NDI Playback Engine', venue:'Test Stadium' }), Serves:'BD0001' }); } }), M = C.buildModel(src, { year:YEAR, now:'2026-10-09T10:00' });
  assert.deepEqual(C.boardLists(M, 'BD0020'), ['BD0020', 'BD0001']);
  assert.deepEqual([null, ['BD0020'], ['BD0001'], ['BD0099']].map(told => C.boardListsRead(M, 'BD0020', told)), [['BD0001'], ['BD0020'], ['BD0001'], ['BD0001']]);
});
test('a Daktronics with no scoreboard has its own list: its venue’s media, its buttons, the logos and the colours, and an Engine still set to its key reads it', () => {
  const src = sheet([['EF0001', 'EV9701', 'Intro'], ['EF0002', 'EV9701', 'Wall', plays('BD0012')]], { db:db => {
    db.Boards = db.Boards.filter(b => b['Board Key'] !== 'BD0001').concat({ ...C.boardRow({ key:'BD0020', name:'Stadium NDI', kind:'NDI Playback Engine', venue:'Test Stadium' }), Serves:'BD0010' });
    db.Boards.find(b => b['Board Key'] === 'BD0010').Serves = '';
    db['Board Buttons'] = [{ 'Button Key':'BB9001', 'Board Key':'BD0010', Label:'Intro', Name:'Intro.png', Active:true }];
    db.Schools = ['North', 'South', 'Riverbend'].map((n, i) => ({ 'School Key':'SC000' + (i + 1), School:n, Shorthand:'S' + i, 'Logo Drive ID':'LOGO' + i, Active:true }));
  } });
  const M = C.buildModel(src, { year:YEAR, now:'2026-10-09T10:00' }), r = list(src, 'BD0010', { drive:id => ({ ...drive()(id), path:'Logos/' + id + '.png' }) });
  assert.deepEqual(r.list.files.filter(f => f.kind !== 'logo').map(f => [f.fileKey, f.button && f.button.buttonKey, f.eventKeys]), [['EF0001', 'BB9001', ['EV9701']]], 'not what is only on the TriCaster');
  assert.equal(r.list.files.filter(f => f.kind === 'logo').length, 3, 'an Engine reads it too: every school');
  assert.deepEqual(C.boardLists(M, 'BD0020'), ['BD0020', 'BD0010']); assert.deepEqual(C.boardListsRead(M, 'BD0020', ['BD0010']), ['BD0010']); assert.deepEqual(C.boardListsRead(M, 'BD0020', null), ['BD0020']);
  const w = world({ drive:true, seed:db => { ['Boards', 'Board Buttons', 'Events', 'Event Files', 'Schools'].forEach(t => { db[t] = src[t]; }); } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  [['Event Feed Folder ID', ex.id], [C.DRIVE_MAIN_KEY, pi.id]].forEach(([k, v]) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); });
  const lists = () => Object.values(w.items).filter(x => x.kind === 'file' && x.name === 'list.json').map(x => w.where(x).split(' › ').pop()).sort(), colours = () => Object.values(w.items).some(x => x.name === 'colours.json' && /BD0010/.test(w.where(x)));
  w.gas.feedBoardsRun_(); assert.deepEqual(lists(), [], 'nothing paired: none');
  w.gas.apiMachinePair({ board:'BD0020' }); w.gas.feedBoardsRun_(); assert.deepEqual(lists(), ['BD0010', 'BD0020'], 'the Engine’s, and the one it was set up with'); assert.ok(colours());
  assert.ok(Object.values(w.items).filter(x => x.name === 'list.json').every(x => JSON.parse(x.text).files.every(f => f.kind === 'logo' || f.kind === 'data')), 'no media until the Daktronics is paired');
  const b = w.row('Boards', 'BD0020'); w.save({ table:'Boards', key:'BD0020', before:b, after:{ ...b, Serves:'' } }); w.gas.feedBoardsRun_();
  const json = () => JSON.parse(Object.values(w.items).find(x => x.name === 'list.json' && /BD0010/.test(w.where(x))).text); assert.deepEqual(json().files, [], 'nobody reads it now');
  const p = clone(w.gas.apiMachinePair({ board:'BD0010' })); assert.ok(json().files.some(f => f.fileKey === 'BD0010-COLOURS'), 'paired: there at once');
  assert.deepEqual(p.machines.find(m => m.board === 'BD0010').health.map(h => h.board), ['BD0010']);
  const x = { serves:{ BD0010:['BD0010'], BD0020:['BD0010'] }, engines:{ BD0020:[] }, copied:{}, presses:{}, st:{ boards:{ BD0010:{ fresh:[{ fileKey:'EF0001', version:1, kind:'picture', name:'Intro', fileName:'Intro.png' }],
    holds:[{ fileKey:'EF0001', version:1, kind:'picture', name:'Intro', eventKeys:['EV9701'] }], windows:[{ eventKey:'EV9701', start:'2026-10-09T19:00:00-05:00', end:'2026-10-09T22:00:00-05:00' }], versions:{ EF0001:{ version:1 } } } } } };
  const at = Date.parse('2026-10-10T01:00:00Z'), n = f => ['BD0010', 'BD0020'].map(k => f(k).length);
  assert.deepEqual(n(w.gas.feedNewButtons_(x)), [1, 0], 'no Daktronics button to make on an Engine');
  assert.deepEqual(n(w.gas.feedHeld_(x, at)), [1, 0], 'an Engine that hasn’t said it reads the list holds nothing'); x.engines.BD0020 = ['BD0010']; assert.deepEqual(n(w.gas.feedHeld_(x, at)), [1, 1]);
  assert.equal(w.errors.length, 0, w.errors.join('\n'));
});
