const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;
const ownMedia = M => C.byEventMedia(M).filter(x => !x.from.button);

const lin = (slide) => JSON.stringify({ 'piraiders.lineage': { v: 1, deckDriveId: 'DECK_Q155_xx', slideObjectId: 'p' + slide, slide, slides: 2, attachmentKey: 'DA1' } });
const db0 = () => {
  const db = base();
  db['Event Files'].push(
    fileRow('EF9590', '', 'Banquet', { Kind: 'Media', 'Drive ID': 'DECK_Q155_xx', Link: 'https://docs.google.com/presentation/d/DECK_Q155_xx/edit' }),
    fileRow('EF9591', 'EV9704', 'Banquet slide 01.png', { Button: 'Banquet', Data: lin(1) }), fileRow('EF9592', 'EV9704', 'Banquet slide 02.png', { Button: 'Banquet', Data: lin(2) }),
    fileRow('EF9581', '', 'Crowd 1.png'), fileRow('EF9582', '', 'Crowd 2.png'),
    fileRow('EF9583', 'EV9704', 'Sponsor ad.mp4', { Kind: 'Media', 'Ad Key': 'AD9583' }),
    fileRow('EF9584', '', 'Hype.mp4', { 'School Year': '2025-2026', 'Drive ID': 'DRV_EF9704_xxxxxx', Button: 'Old hype' }));
  return db;
};
const libIds = M => C.libraryFiles(M, {}).rows.map(x => x.id);
const land = (M, id) => { const L = libIds(M); return C.mediaLibIds(M, id).filter(x => L.indexOf(x) >= 0)[0] || ''; };
const piece = (M, pred) => ownMedia(M).filter(pred)[0];

T('Q-155: a piece of media lands on its Library › Media row: a file, a deck, a button of several files, an ad, a File Key', () => {
  const db = db0(), M = model(db);
  const hype = piece(M, x => x.label === 'Hype');
  assert.equal(land(M, hype.id), 'id:DRV_EF9704_xxxxxx', 'a video: ' + hype.id);
  assert.deepEqual(C.mediaLibIds(M, hype.id), ['id:DRV_EF9704_xxxxxx'], 'last year’s copy brings nothing of its own');
  const deck = piece(M, x => x.ids.indexOf('deck:DECK_Q155_xx') >= 0);
  assert.equal(deck.id, 'deck:DECK_Q155_xx');
  assert.equal(land(M, deck.id), 'deck:DECK_Q155_xx', 'a Google Slides slideshow: its one row');
  const senior = piece(M, x => x.label === 'Senior Night');
  assert.equal(senior.id, 'ss:senior night', 'several files under one name: ' + senior.id);
  assert.equal(land(M, senior.id), 'ss:senior night', 'its one row');
  assert.equal(land(M, 'id:DRV_EF9702_xxxxxx'), 'ss:senior night', 'from one of its pictures');
  assert.equal(land(M, 'id:DRV_EF9583_xxxxxx'), 'ad:AD9583', 'a sponsor’s ad: its ad row');
  assert.equal(land(M, 'key:EF9583'), 'ad:AD9583');
  assert.equal(land(M, 'key:EF9708'), 'id:DRV_EF9708_xxxxxx', 'a File Key: its file’s row');
  assert.deepEqual(C.mediaLibIds(M, ''), [], 'nothing named: nothing');
  assert.equal(land(M, 'id:NOT_HERE'), '', 'a file the year doesn’t have: no row');
});

T('Q-155: a slideshow of pictures lands on its one row, from its own id or from one of its pictures', () => {
  const db = db0(); let M = model(db);
  const P = C.slideshowMake(M, ['EF9581', 'EF9582'], 'Crowd shots');
  assert.ok(P.ok, P.msg);
  P.patches.forEach(p => { const r = db['Event Files'].find(e => e['File Key'] === p.key); r.Button = p.Button; r.Data = p.Data; });
  M = model(db);
  assert.ok(libIds(M).indexOf('ss:crowd shots') >= 0, 'one row for the slideshow');
  assert.equal(land(M, 'ss:crowd shots'), 'ss:crowd shots');
  assert.equal(land(M, 'id:DRV_EF9582_xxxxxx'), 'ss:crowd shots', 'a picture of it: the slideshow’s row');
  assert.equal(land(M, 'key:EF9581'), 'ss:crowd shots');
});

