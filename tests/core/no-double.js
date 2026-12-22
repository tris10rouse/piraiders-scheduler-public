const E = require('./_engine.js');
const { C, T, assert, base, clone } = E;

const NOW = '2026-10-09T10:00';
const add = (row) => ({ table: 'Event Files', key: row['File Key'], before: null, after: row });
const save = (db, changes) => C.applyChanges(db, changes, { now: NOW, user: 'test', year: '2026-2027' });
const onGame = (db, ev, id) => db['Event Files'].filter(r => r['Event Key'] === ev && r['Drive ID'] === id).length;

T('Q-073 part 2: the same media dropped on a game twice is refused; the game keeps one copy', () => {
  const db = base(), first = E.fileRow('EF9901', 'EV9701', 'Coin toss.png', { Button: 'Coin toss', 'Drive ID': 'DRV_SAME_xxxxxxxxxx' });
  assert.equal(save(db, [add(first)]).conflicts.length, 0, 'the first drop saves');
  const again = save(db, [add(Object.assign({}, first, { 'File Key': 'EF9902', Name: 'Coin toss copy.png', Button: 'Other button' }))]);
  assert.equal(again.conflicts.length, 1, 'a second copy, under another name and button, is refused');
  assert.match(again.conflicts[0].message, /already on this game/i);
  assert.equal(onGame(db, 'EV9701', 'DRV_SAME_xxxxxxxxxx'), 1, 'still one copy');
  const both = save(clone(base()), [add(Object.assign({}, first, { 'File Key': 'EF9903' })), add(Object.assign({}, first, { 'File Key': 'EF9904' }))]);
  assert.equal(both.conflicts.length, 1, 'two copies in one save (a drop repeated fast): the second is refused');
});

T('Q-073 part 2: another game, a moved copy or a replaced copy is fine; a web link twice is refused', () => {
  const db = base(), first = E.fileRow('EF9911', 'EV9701', 'Coin toss.png', { 'Drive ID': 'DRV_SAME_xxxxxxxxxx' });
  save(db, [add(first)]);
  assert.equal(save(db, [add(Object.assign({}, first, { 'File Key': 'EF9912', 'Event Key': 'EV9704' }))]).conflicts.length, 0, 'the same media on another game');
  const swap = save(db, [{ table: 'Event Files', key: 'EF9911', before: first, after: null }, add(Object.assign({}, first, { 'File Key': 'EF9913' }))]);
  assert.equal(swap.conflicts.length, 0, 'the old copy leaves in the same save: the new one stays');
  const link = { 'Drive ID': '', Link: 'https://example.invalid/hype' };
  assert.equal(save(db, [add(E.fileRow('EF9914', 'EV9701', 'Hype', link))]).conflicts.length, 0);
  assert.equal(save(db, [add(E.fileRow('EF9915', 'EV9701', 'Hype again', link))]).conflicts.length, 1, 'the same link twice');
  const blank = { 'Drive ID': '', Link: '' };
  assert.equal(save(db, [add(E.fileRow('EF9916', 'EV9701', 'Note', blank)), add(E.fileRow('EF9917', 'EV9701', 'Note 2', blank))]).conflicts.length, 0, 'rows with no file are never compared');
});

T('Q-073 part 2: a slideshow whose pictures are already on the game is refused; editing a copy in place is fine', () => {
  const db = base(), DECK = '1DeckForDoubleCheckxxxxxxxxxx';
  const deck = E.fileRow('EF9921', 'EV9701', 'Deck', { Button: 'Deck', 'Drive ID': DECK });
  const sw = C.slideshowRows(deck, [{ id: 'DRV_P1_xxxxxxxxxx', name: 'Deck slide 01', url: '', obj: 'g1', slide: 1 }], ['EF9922'], NOW, { deck: DECK, attach: 'att_dbl1', slides: 1, ver: '1' });
  db['Event Files'].push.apply(db['Event Files'], sw.put);
  const r = save(db, [add(deck)]);
  assert.equal(r.conflicts.length, 1, 'its pictures are there');
  const pic = db['Event Files'].find(x => x['File Key'] === 'EF9922');
  assert.equal(save(db, [{ table: 'Event Files', key: 'EF9922', before: pic, after: Object.assign({}, pic, { Name: 'Renamed' }) }]).conflicts.length, 0, 'a rename is not a second copy');
});
