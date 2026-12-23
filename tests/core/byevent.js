const E = require('./_engine.js');
const { C, T, assert, base, model } = E;
const ownMedia = M => C.byEventMedia(M).filter(x => !x.from.button);

const NOW = '2026-10-09T10:00';
const save = (db, changes) => C.applyChanges(db, changes, { now: NOW, user: 'test', year: '2026-2027' });
const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });

const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium', 'BD0001'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', '', 'BD0001; BD0090'), sys('BD0090', 'Engine only', 'Board', 'Test Stadium'),
    sys('BD0012', 'Switcher', 'Switcher', 'Test Stadium'));
  return db;
};
const media = (M, label) => ownMedia(M).find(x => x.label === label);
const item = (M, ev, label) => C.byEventGame(M, ev).items.find(x => x.label === label);
const apply = (db, plan, ev) => {
  const M = model(db), ch = [];
  (plan.add || []).forEach((a, i) => { const key = 'EFX' + String(db['Event Files'].length + i + 1).padStart(3, '0'); ch.push({ table: 'Event Files', key, before: null, after: C.byEventNewRow({ key, year: '2026-2027', event: ev, kind: a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: NOW, from: a.from, data: a.data }) }); });
  (plan.patch || []).forEach(p => { const r = db['Event Files'].find(x => x['File Key'] === p.key); ch.push({ table: 'Event Files', key: p.key, before: Object.assign({}, r), after: Object.assign({}, r, { Data: p.Data }) }); });
  const res = save(db, ch); assert.equal(res.conflicts.length, 0, JSON.stringify(res.conflicts)); return M;
};

T('Q-073 part 5: By event shows the games at a place with playback systems, coming ones unless past is asked for; the tree splits only where the games do', () => {
  const M = model(db0());
  assert.deepEqual(C.byEventGames(M).map(g => g.key), ['EV9701', 'EV9704', 'EV9705'], 'coming games at the stadium; Practice Field has no systems');
  assert.deepEqual(C.byEventGames(M, { past: true }).map(g => g.key), ['EV9706', 'EV9707', 'EV9701', 'EV9704', 'EV9705']);
  const g = C.byEventGames(M).find(x => x.key === 'EV9701');
  assert.equal(g.media, 4); assert.equal(g.playing, 3, 'the web link plays nowhere by default');
  assert.deepEqual(C.byEventSport('Girls Soccer'), { sport: 'Soccer', gender: 'Girls' }); assert.deepEqual(C.byEventSport('Football'), { sport: 'Football', gender: '' });
  const games = [
    { key: 'A', sport: 'Soccer', school: 'High', gender: 'Girls' }, { key: 'B', sport: 'Soccer', school: 'High', gender: 'Boys' },
    { key: 'C', sport: 'Soccer', school: 'East', gender: 'Boys' }, { key: 'D', sport: 'Football', school: 'High', gender: '' }, { key: 'E', sport: 'Football', school: 'High', gender: '' }];
  const tree = C.byEventTree(games), strip = n => ({ key: n.key, level: n.level, games: n.games, kids: n.kids.map(strip) });
  assert.deepEqual(tree.map(strip), [
    { key: 'Football', level: 'sport', games: ['D', 'E'], kids: [] },
    { key: 'Soccer', level: 'sport', games: ['A', 'B', 'C'], kids: [
      { key: 'Soccer|High', level: 'school', games: ['A', 'B'], kids: [
        { key: 'Soccer|High|Girls', level: 'gender', games: ['A'], kids: [] }, { key: 'Soccer|High|Boys', level: 'gender', games: ['B'], kids: [] }] },
      { key: 'Soccer|East', level: 'school', games: ['C'], kids: [] }] }]);
});

T('Q-073 part 5: one game’s playback systems with the media on each; what plays nowhere rests on the game; the year’s media once each', () => {
  const M = model(db0()), G = C.byEventGame(M, 'EV9701');
  assert.deepEqual(G.systems.map(s => [s.key, s.kind, s.media.map(x => x.label)]), [
    ['BD0010', 'Daktronics Playback', ['Hype', 'Walk-on.png']], ['BD0011', 'NDI Playback Engine', ['Senior Night', 'Walk-on.png']], ['BD0012', 'Switcher', []]]);
  assert.deepEqual(G.resting.map(x => x.label), ['Link']);
  assert.equal(C.byEventGame(M, 'nope'), null);
  const L = ownMedia(M);
  assert.deepEqual(L.map(x => [x.label, x.kind]), [['Drumline', 'slideshow'], ['Hype', 'video'], ['Link', 'link'], ['Senior Night', 'slideshow'], ['Walk-on.png', 'still']]);
});

T('Q-073 part 5: a drop on a game puts the media on it with the defaults; on one system it plays there only; a system that can’t play the kind refuses', () => {
  let db = db0(), M = model(db);
  const still = C.byEventDrop(M, 'EV9704', media(M, 'Walk-on.png'), '');
  assert.ok(still.ok); assert.equal(still.add.length, 1); assert.equal(still.add[0].data, '', 'the defaults: no list written');
  M = apply(db, still, 'EV9704'); M = model(db);
  assert.deepEqual(item(M, 'EV9704', 'Walk-on.png').on, ['BD0010', 'BD0011'], 'a still: both couriers');
  const refuse = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), 'BD0010');
  assert.ok(!refuse.ok); assert.equal(refuse.msg, 'Daktronics Playback can’t play slideshows.');
  const show = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), 'BD0012');
  assert.ok(show.ok); assert.equal(show.add.length, 3, 'every picture comes along, a file twice in it once');
  assert.ok(show.add.every(a => JSON.stringify(C.mediaPlaysPicked(a.data)) === '["BD0012"]'), 'each picture carries the one list');
  apply(db, show, 'EV9704'); M = model(db);
  assert.deepEqual(item(M, 'EV9704', 'Senior Night').on, ['BD0012']);
  assert.equal(C.byEventDrop(M, 'EV9704', media(M, 'Walk-on.png'), 'BD0099').msg, 'That playback system isn’t at this game’s venue.');
});

T('Q-073 part 5: a drop on a system adds it there for every picture; a repeat drop changes nothing; off a system keeps it on the game', () => {
  const db = db0(); let M = model(db);
  const add = C.byEventDrop(M, 'EV9701', media(M, 'Senior Night'), 'BD0012');
  assert.ok(add.ok); assert.equal(add.add.length, 0); assert.equal(add.patch.length, media(M, 'Senior Night').n, 'every picture');
  apply(db, add, 'EV9701'); M = model(db);
  assert.deepEqual(item(M, 'EV9701', 'Senior Night').on, ['BD0011', 'BD0012']);
  const again = C.byEventDrop(M, 'EV9701', media(M, 'Senior Night'), 'BD0012');
  assert.ok(again.already); assert.equal(again.patch.length, 0); assert.equal(again.msg, 'Senior Night is already on Switcher. Nothing changed.');
  const onGame = C.byEventDrop(M, 'EV9701', media(M, 'Hype'), '');
  assert.ok(onGame.already); assert.equal(onGame.add.length, 0); assert.equal(onGame.msg, 'Hype is already on this game. Nothing changed.');
  const off = C.byEventOff(M, 'EV9701', item(M, 'EV9701', 'Senior Night').key, 'BD0011');
  assert.ok(off.ok); assert.equal(off.patch.length, media(M, 'Senior Night').n);
  apply(db, off, 'EV9701'); M = model(db);
  assert.deepEqual(item(M, 'EV9701', 'Senior Night').on, ['BD0012']);
  const last = C.byEventOff(M, 'EV9701', item(M, 'EV9701', 'Senior Night').key, 'BD0012'); apply(db, last, 'EV9701'); M = model(db);
  assert.deepEqual(C.byEventGame(M, 'EV9701').resting.map(x => x.label).sort(), ['Link', 'Senior Night'], 'off its last system: it rests on the game');
  assert.ok(!C.byEventOff(M, 'EV9701', item(M, 'EV9701', 'Senior Night').key, 'BD0012').ok, 'not on it: nothing to take off');
});

T('Q-073 part 5 bug-check: a copy leaves the Engine’s lineage with the original game, so its deck keeps its live redraw; the copy is still the same media', () => {
  const db = db0(), lin = k => ({ 'piraiders.lineage': { v: 1, deckDriveId: 'DECK1', attachmentKey: 'att1', slideObjectId: 's' + k, slideIndex: 1 } });
  ['EF9710', 'EF9702', 'EF9701', 'EF9703'].forEach(k => { db['Event Files'].find(r => r['File Key'] === k).Data = JSON.stringify(lin(k)); });
  let M = model(db);
  const groups = C.deckLiveGroups(M, {}).length;
  const plan = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), '');
  assert.ok(plan.add.length > 0 && plan.add.every(a => !/lineage/.test(a.data)), 'no lineage on the copies');
  apply(db, plan, 'EV9704'); M = model(db);
  assert.equal(C.deckLiveGroups(M, {}).length, groups, 'the original deck is still redrawn');
  const again = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), '');
  assert.ok(again.already, 'the copy (no lineage) is still the same media: ' + again.msg);
  assert.equal(ownMedia(M).filter(x => x.label === 'Senior Night').length, 1, 'one piece in the list');
  const onCopy = C.byEventGame(M, 'EV9704').items.find(x => x.label === 'Senior Night');
  assert.ok(C.byEventFind(ownMedia(M), onCopy.id), 'dragging the copy from the game finds its media');
});

T('Q-150 review (#22): Ready to play here lists a deck slideshow and its copy on another game as one media, “on 2 of 3” (fails on the PR’s first version: two rows, “on 1 of 3”)', () => {
  const db = db0(), lin = k => ({ 'piraiders.lineage': { v: 1, deckDriveId: 'DECK1', attachmentKey: 'att1', slideObjectId: 's' + k, slideIndex: 1 } });
  ['EF9710', 'EF9702', 'EF9701', 'EF9703'].forEach(k => { db['Event Files'].find(r => r['File Key'] === k).Data = JSON.stringify(lin(k)); });
  let M = model(db);
  apply(db, C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), ''), 'EV9704'); M = model(db);
  const rows = C.playbackReady(M, 'BD0011').filter(r => r.label === 'Senior Night');
  assert.equal(rows.length, 1, 'one row: ' + JSON.stringify(rows.map(r => [r.id, r.on, r.of])));
  assert.equal(rows[0].of, 3); assert.equal(rows[0].on, 2, 'on its game and on the copy’s');
  assert.deepEqual(rows[0].dots.map(d => [d.key, d.on]), [['EV9701', true], ['EV9704', true], ['EV9705', false]]);
});

T('Q-073 part 5 bug-check: another media of the same name, or part of the media already there as another piece, is refused before the save', () => {
  const db = db0(), { fileRow } = E;
  db['Event Files'].push(fileRow('EF9800', 'EV9704', 'Other.png', { Button: 'Hype', 'Drive ID': 'DRV_OTHER_xxxxxx' }),
    fileRow('EF9801', 'EV9704', 'Solo.png', { Button: 'Solo', 'Drive ID': 'DRV_EF9702_xxxxxx' }), fileRow('EF9802', 'EV9704', 'Duo.png', { Button: 'Duo', 'Drive ID': 'DRV_EF9710_xxxxxx' }));
  const M = model(db);
  const name = C.byEventDrop(M, 'EV9704', media(M, 'Hype'), '');
  assert.ok(!name.ok); assert.equal(name.msg, 'This game already has other media called Hype. Rename one of them first. Nothing changed.');
  const part = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), 'BD0012');
  assert.ok(!part.ok); assert.match(part.msg, /^Part of Senior Night is already on this game as /);
});

T('Q-073 part 5 verifier: a piece that only shares one picture with a slideshow is another piece: the drop is refused and that piece is never changed', () => {
  const db = db0(), { fileRow } = E;
  db['Event Files'].push(fileRow('EF9801', 'EV9704', 'Solo.png', { Button: 'Solo', 'Drive ID': 'DRV_EF9702_xxxxxx' }));
  const M = model(db), plan = C.byEventDrop(M, 'EV9704', media(M, 'Senior Night'), 'BD0012');
  assert.ok(!plan.ok); assert.equal(plan.patch.length, 0);
  assert.equal(plan.msg, 'Part of Senior Night is already on this game as Solo. Nothing changed.');
});
