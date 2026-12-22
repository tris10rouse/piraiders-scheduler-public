const E = require('./_engine.js');
const { C, T, assert, base, model, localOf } = E;

const DECK = '1DeckDriveIdForTestPresentationxx';
const deckDb = (copies) => {
  const db = base();
  const deck = n => E.fileRow('EF98' + n, 'EV9701', 'Test Presentation', { Button: 'Test Presentation', 'Drive ID': DECK, Link: 'https://docs.google.com/presentation/d/' + DECK + '/edit' });
  const sw = C.slideshowRows(deck('35'), [1, 2, 3].map(i => ({ id: 'DRV_PIC' + i + '_xxxxxxxx', name: 'Test Presentation slide 0' + i, url: 'https://drive.google.com/file/d/DRV_PIC' + i + '_xxxxxxxx/view', obj: 'g' + i, slide: i })),
    ['EF9837', 'EF9838', 'EF9839'], '2026-10-09T10:00', { deck: DECK, attach: 'att_test1', slides: 3, ver: '12' });
  db['Event Files'].push.apply(db['Event Files'], sw.put);
  for (let i = 0; i < (copies === undefined ? 1 : copies); i++) db['Event Files'].push(deck(String(35 + i)));
  return db;
};
const media = (r) => r.events.find(e => e.eventKey === 'EV9701').selections.find(s => s.button.normalizedLabel === C.norm('Test Presentation'));

T('Q-078: a slideshow’s own link beside the pictures drawn from it is left out of the media, so the set publishes complete', () => {
  const s = media(C.engineSelections(model(deckDb(1)), { localOf }));
  assert.deepEqual(s.rows.map(r => r.fileKey), ['EF9837', 'EF9838', 'EF9839'], 'only the pictures: ' + s.rows.map(r => r.fileKey).join());
  const s2 = media(C.engineSelections(model(deckDb(2)), { localOf }));
  assert.deepEqual(s2.rows.map(r => r.fileKey), ['EF9837', 'EF9838', 'EF9839'], 'two copies of the link: both left out');
  const alone = deckDb(0); alone['Event Files'] = alone['Event Files'].filter(r => !/^EF983[789]$/.test(r['File Key']));
  alone['Event Files'].push(E.fileRow('EF9835', 'EV9701', 'Test Presentation', { Button: 'Test Presentation', 'Drive ID': DECK }));
  assert.deepEqual(media(C.engineSelections(model(alone), { localOf })).rows.map(r => r.fileKey), ['EF9835'], 'a deck with no pictures yet stays (its problem tells him)');
});

T('Q-078: Slides to pictures takes every copy of the slideshow off that media, not only the one it started from', () => {
  const db = deckDb(0), d = n => E.fileRow(n, 'EV9701', 'Deck', { Button: 'Deck', 'Drive ID': 'D2xxxxxxxxxxxxxxxxx' });
  const rows = [d('EF9851'), d('EF9852'), Object.assign(d('EF9853'), { Button: 'Other' }), Object.assign(d('EF9854'), { 'Event Key': 'EV9702' })];
  const sw = C.slideshowRows(rows[0], [{ id: 'P1', name: 'Deck slide 1', url: '' }], ['EF9860'], '2026-10-09T10:00', null, rows);
  assert.deepEqual(sw.del.sort(), ['EF9851', 'EF9852'], 'both copies on this media; another media or event keeps its own');
  assert.deepEqual(C.slideshowRows(rows[0], [{ id: 'P1', name: 'x', url: '' }], ['EF9860'], '2026-10-09T10:00').del, ['EF9851'], 'without the rows: as before');
});

T('Q-078: adding a slideshow already on that media, as its link or as its pictures, adds nothing', () => {
  const rows = deckDb(0)['Event Files'];
  assert.equal(C.fileOnEvent(rows, 'EV9701', { id: DECK }).k, 'pictures', 'its pictures are there');
  assert.equal(C.fileOnEvent(rows, 'EV9702', { id: DECK }), null, 'another event: fine');
  const withLink = rows.concat([E.fileRow('EF9835', 'EV9701', 'Test Presentation', { 'Drive ID': DECK })]);
  assert.equal(C.fileOnEvent(withLink, 'EV9701', { id: DECK }).k, 'file', 'its link is there');
  assert.equal(C.fileOnEvent(rows, 'EV9701', { id: '', url: 'https://example.invalid/x' }).k, 'file', 'a web link already there (EF9705)');
  assert.equal(C.fileOnEvent(rows, 'EV9701', { id: 'NEWxxxxxxxxxxxxxxxx' }), null);
});

T('Q-078: a game whose playback system is the Engine’s own machine row stays in the catalog with its media once the machine is heard', () => {
  const db = deckDb(0);
  db.Boards.push(Object.assign(C.boardRow({ key: 'BD0009', name: 'Example Machine', kind: 'Playback machine', venue: 'Test Stadium' }), { Serves: 'BD0001' }));
  db.Events.find(e => e['Event Key'] === 'EV9701').Board = 'BD0009';
  const M = model(db), boards = C.engineServedBoards(M, [{ id: 'rocket', board: 'BD0009', engine: true }]);
  assert.deepEqual(boards.sort(), ['BD0001', 'BD0009'], 'its Serves and its own row');
  const ev = C.engineSelections(M, { localOf, boards }).events.find(e => e.eventKey === 'EV9701');
  assert.ok(ev && media({ events: [ev] }), 'the game and its media are sent');
});
