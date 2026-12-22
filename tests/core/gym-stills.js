const S = require('./_shared.js');
const { C, T, assert, deq2 } = S;

T('Q-054: boardStillsOnly: a gym scoreboard with the feed on takes a still or a video only; the stadium, a playback machine, no board or the feed off keep every choice', () => {
  const boards = {
    GYM: { key: 'GYM', kind: 'Board', name: 'East gym', venue: 'Example High School Gym' },
    CTR: { key: 'CTR', kind: 'Board', name: 'Main scoreboard', venue: 'Example Activity Center' },
    STA: { key: 'STA', kind: 'Board', name: 'Stadium board', venue: 'Example ISD Stadium' },
    PB: { key: 'PB', kind: 'Playback machine', name: 'Gym laptop', venue: 'Example High School Gym' }
  };
  const on = { [C.FEED_KEYS.folder]: 'demo-feed-folder' }, off = { [C.FEED_KEYS.folder]: 'demo-feed-folder', [C.FEED_KEYS.off]: 'TRUE' };
  const M = s => ({ settings: s, boardByKey: boards });
  const ev = key => ({ key: 'E1', boardKey: key });
  deq2(['GYM', 'CTR', 'STA', 'PB', '', 'GONE'].map(k => C.boardStillsOnly(M(on), ev(k))), [true, true, false, false, false, false]);
  deq2(['GYM', 'CTR'].map(k => C.boardStillsOnly(M(off), ev(k))), [false, false], 'feed turned off: no courier, every choice as before');
  deq2(['GYM'].map(k => C.boardStillsOnly(M({}), ev(k))), [false], 'no feed folder');
  assert.equal(C.boardStillsOnly(null, ev('GYM')), false);
  const off1 = { settings: on, boardByKey: { GYM: Object.assign({}, boards.GYM, { active: false }) } };
  assert.equal(C.boardStillsOnly(off1, ev('GYM')), false, 'a board turned off gets no list (courierBoardList): every choice');
  assert.equal(C.boardStillsOnly(M(on), null), false);
});

T('Q-070: one slide of a deck as a still is gone (boardStillPick); a still made that way before stays a still (no lineage); a picture with the deck’s lineage or a deck is a slideshow', () => {
  assert.equal(typeof C.boardStillPick, 'undefined');
  const lin = JSON.stringify({ 'piraiders.lineage': { v: 1, deckDriveId: 'demo-deck-0054', slideObjectId: 'p2', slide: 2, slides: 3 } });
  const b = (Data, name) => ({ files: [{ name: name || 'Senior night slide 02.png', url: '', row: { Data } }] });
  deq2([C.boardSlideshow(b('')), C.boardSlideshow(b(JSON.stringify({ 'piraiders.board': { sec: 8 } }))), C.boardSlideshow(b(lin)), C.boardSlideshow(b('', 'Banquet.pptx'))], [false, false, true, true]);
  deq2([C.boardSlideshow({ files: [{ name: 'a.png', row: {} }, { name: 'b.png', row: {} }] }), C.boardSlideshow({ files: [] }), C.boardSlideshow(null)], [true, false, false], 'several pictures: a slideshow');
});
