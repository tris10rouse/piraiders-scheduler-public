const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;

const lin = (slide) => JSON.stringify({ 'piraiders.lineage': { v: 1, deckDriveId: 'DECK_BANQUET_xx', slideObjectId: 'p' + slide, slide, slides: 2, attachmentKey: 'DA1' } });
const db0 = () => {
  const db = base();
  db['Event Files'].push(
    fileRow('EF9790', '', 'Banquet', { Kind: 'Media', 'Drive ID': 'DECK_BANQUET_xx', Link: 'https://docs.google.com/presentation/d/DECK_BANQUET_xx/edit' }),
    fileRow('EF9791', 'EV9704', 'Banquet slide 01.png', { Button: 'Banquet', Data: lin(1) }), fileRow('EF9792', 'EV9704', 'Banquet slide 02.png', { Button: 'Banquet', Data: lin(2) }),
    fileRow('EF9781', '', 'Crowd 1.png', { Button: 'Crowd A' }), fileRow('EF9782', '', 'Crowd 2.png'),
    fileRow('EF9783', 'EV9704', 'Crowd 1.png', { Button: 'Crowd A', 'Drive ID': 'DRV_EF9781_xxxxxx' }));
  return db;
};
const apply = (db, patches) => patches.forEach(p => { const r = db['Event Files'].find(e => e['File Key'] === p.key); Object.keys(p).forEach(k => { if (k !== 'key') r[k] = p[k]; }); });
const lib = db => C.libraryFiles(model(db), {}).rows;

T('Q-154: a Google Slides deck and its pictures are one piece and one Library row; the deck’s own file is not a picture', () => {
  const db = db0(), M = model(db);
  const pieces = C.byEventMedia(M).filter(x => x.ids.indexOf('deck:DECK_BANQUET_xx') >= 0 || x.ids.indexOf('id:DECK_BANQUET_xx') >= 0);
  assert.equal(pieces.length, 1, 'one piece: ' + JSON.stringify(pieces.map(x => x.id)));
  assert.deepEqual([pieces[0].id, pieces[0].kind, pieces[0].n, pieces[0].games], ['deck:DECK_BANQUET_xx', 'slideshow', 2, ['EV9704']]);
  const rows = lib(db).filter(x => /Banquet/.test(x.name) || x.id === 'deck:DECK_BANQUET_xx');
  assert.equal(rows.length, 1, 'one Library row: ' + JSON.stringify(rows.map(x => x.id)));
  const r = rows[0];
  assert.deepEqual([r.id, r.show, r.name, r.lookLabel], ['deck:DECK_BANQUET_xx', 'deck', 'Banquet', 'Slideshow from Google Slides']);
  assert.deepEqual(r.pics.map(p => p.name), ['Banquet slide 01.png', 'Banquet slide 02.png'], 'its pictures, not the deck');
  assert.deepEqual(r.keys.slice().sort(), ['EF9790', 'EF9791', 'EF9792'], 'every row of it');
  assert.equal(r.url, 'https://docs.google.com/presentation/d/DECK_BANQUET_xx/edit', 'Open opens the deck');
  db['Event Files'] = db['Event Files'].filter(e => e['File Key'] !== 'EF9791' && e['File Key'] !== 'EF9792');
  const lone = lib(db).find(x => x.keys.indexOf('EF9790') >= 0);
  assert.deepEqual([lone.id, !!lone.show], ['id:DECK_BANQUET_xx', false]);
});

T('Q-154: Make a slideshow: every copy of each ticked picture joins it; ones in a slideshow already and ones that aren’t pictures are left as they are', () => {
  const db = db0(), M = model(db);
  assert.deepEqual(['EF9781', 'EF9791', 'EF9704', 'EF9790'].map(k => C.slideshowPicWhy(M, db['Event Files'].find(e => e['File Key'] === k))), ['ok', 'in', 'no', 'in'], 'a picture; a deck’s picture; a video; the deck');
  const P = C.slideshowMake(M, ['EF9781', 'EF9782', 'EF9791', 'EF9704'], '  Crowd   shots ');
  assert.deepEqual([P.ok, P.id, P.title, P.pics, P.inShow, P.notPic], [true, 'ss:crowd shots', 'Crowd shots', 2, 1, 1], P.msg);
  assert.deepEqual(P.patches.map(p => p.key).sort(), ['EF9781', 'EF9782', 'EF9783'], 'the Library rows and the copy on EV9704');
  const p1 = P.patches.find(p => p.key === 'EF9781');
  assert.equal(p1.Button, 'Crowd shots');
  assert.deepEqual(JSON.parse(p1.Data), { 'piraiders.slideshow': 'Crowd shots', 'piraiders.slideshowWas': 'Crowd A' });
  assert.equal(JSON.parse(P.patches.find(p => p.key === 'EF9782').Data)['piraiders.slideshowWas'], '', 'no label before: its name again');
  assert.deepEqual([C.slideshowMake(M, ['EF9781', 'EF9791'], 'X').ok, C.slideshowMake(M, ['EF9781', 'EF9782'], ' ').ok], [false, false]);
  const clash = C.slideshowMake(M, ['EF9781', 'EF9782'], 'hype');
  assert.deepEqual([clash.ok, clash.msg, clash.patches.length], [false, 'Something is already called “hype”. Pick another title. Nothing changed.', 0]);
  assert.equal(C.slideshowMake(M, ['EF9781', 'EF9782'], 'Walk-on.png').ok, false, 'a file with no label goes by its name');
  assert.equal(C.slideshowMake(M, ['EF9781', 'EF9782'], 'Crowd A').ok, true, 'its own pictures’ labels don’t count');
  apply(db, P.patches);
  const M2 = model(db), x = C.byEventMedia(M2).filter(e => e.ids.indexOf('ss:crowd shots') >= 0);
  assert.equal(x.length, 1, JSON.stringify(x.map(e => e.id)));
  assert.deepEqual([x[0].id, x[0].label, x[0].kind, x[0].n, x[0].games], ['ss:crowd shots', 'Crowd shots', 'slideshow', 2, ['EV9704']]);
  const rows = lib(db).filter(e => e.id === 'ss:crowd shots' || /Crowd/.test(e.name));
  assert.equal(rows.length, 1, JSON.stringify(rows.map(e => e.id)));
  assert.deepEqual([rows[0].show, rows[0].name, rows[0].lookLabel, rows[0].pics.map(p => p.name)], ['pictures', 'Crowd shots', 'Slideshow of pictures', ['Crowd 1.png', 'Crowd 2.png']]);
  const b = C.boardWork(M2, M2.eventByKey.EV9704).buttons.find(e => e.label === 'Crowd shots');
  assert.ok(b && b.files.length === 1, 'Crowd 1’s copy plays under the title');
  const again = C.slideshowMake(M2, ['EF9781', 'EF9782'], 'Other');
  assert.deepEqual([again.ok, again.inShow], [false, 2]);
});

T('Q-154: a slideshow of pictures in the Library only: a drop copies every picture', () => {
  const db = db0(); db['Event Files'] = db['Event Files'].filter(e => e['File Key'] !== 'EF9783');
  apply(db, C.slideshowMake(model(db), ['EF9781', 'EF9782'], 'Crowd shots').patches);
  const M = model(db), x = C.byEventMedia(M).find(e => e.id === 'ss:crowd shots');
  assert.deepEqual([x.n, x.kind, x.from], [2, 'slideshow', { rows: ['EF9781', 'EF9782'] }]);
  assert.deepEqual(C.byEventSource(M, x).files.map(f => f.key).sort(), ['EF9781', 'EF9782']);
});

T('Q-154: Edit title, Add the ticked pictures and × each rewrite every copy; × gives back the label it had', () => {
  const db = db0();
  apply(db, C.slideshowMake(model(db), ['EF9781', 'EF9782'], 'Crowd shots').patches);
  let M = model(db);
  const R = C.slideshowRename(M, 'ss:crowd shots', 'Crowd');
  assert.deepEqual([R.ok, R.id, R.patches.map(p => p.key).sort()], [true, 'ss:crowd', ['EF9781', 'EF9782', 'EF9783']]);
  assert.ok(R.patches.every(p => p.Button === 'Crowd' && JSON.parse(p.Data)['piraiders.slideshow'] === 'Crowd'));
  assert.equal(JSON.parse(R.patches.find(p => p.key === 'EF9781').Data)['piraiders.slideshowWas'], 'Crowd A', 'the old label is kept');
  assert.equal(C.slideshowRename(M, 'ss:crowd shots', 'Hype').ok, false, 'a title something else has');
  assert.equal(C.slideshowRename(M, 'ss:nothing', 'Y').ok, false, 'a slideshow that is gone');
  apply(db, R.patches); M = model(db);
  const A = C.slideshowAdd(M, 'ss:crowd', ['EF9708', 'EF9791']);
  assert.deepEqual([A.ok, A.pics, A.inShow, A.patches.map(p => p.key)], [true, 1, 1, ['EF9708']]);
  assert.deepEqual([A.patches[0].Button, JSON.parse(A.patches[0].Data)], ['Crowd', { 'piraiders.slideshow': 'Crowd', 'piraiders.slideshowWas': '' }]);
  assert.equal(C.slideshowAdd(M, 'ss:crowd', ['EF9791']).ok, false, 'nothing to add');
  apply(db, A.patches); M = model(db);
  assert.deepEqual(lib(db).find(e => e.id === 'ss:crowd').pics.map(p => p.name), ['Crowd 1.png', 'Crowd 2.png', 'Walk-on.png']);
  const O = C.slideshowOut(M, 'ss:crowd', 'id:DRV_EF9781_xxxxxx');
  assert.deepEqual(O.patches.map(p => [p.key, p.Button, p.Data]).sort(), [['EF9781', 'Crowd A', ''], ['EF9783', 'Crowd A', '']]);
  apply(db, O.patches);
  const L = lib(db);
  assert.deepEqual(L.find(e => e.id === 'ss:crowd').pics.map(p => p.name), ['Crowd 2.png', 'Walk-on.png']);
  assert.ok(L.some(e => e.id === 'id:DRV_EF9781_xxxxxx' && !e.show), 'Crowd 1 is its own row again');
  assert.equal(C.slideshowOut(model(db), 'ss:crowd', 'id:DRV_EF9781_xxxxxx').ok, false, 'not in it any more');
  const d = db['Event Files'].find(e => e['File Key'] === 'EF9782'); d.Data = JSON.stringify(Object.assign(JSON.parse(d.Data), { 'piraiders.role': 'graphic' }));
  const O2 = C.slideshowOut(model(db), 'ss:crowd', 'id:DRV_EF9782_xxxxxx');
  assert.deepEqual(JSON.parse(O2.patches[0].Data), { 'piraiders.role': 'graphic' });
});

T('Finish #28: a slideshow only partly on a game: a drop and Put on games… take every picture, one copy each (the Library’s where the game has none), never the deck’s file', () => {
  const db = db0(); db['Event Files'].push(fileRow('EF9784', '', 'Crowd 3.png'));
  apply(db, C.slideshowMake(model(db), ['EF9781', 'EF9782', 'EF9784'], 'Crowd shots').patches);
  const M = model(db), x = C.byEventMedia(M).find(e => e.id === 'ss:crowd shots');
  assert.deepEqual([x.n, x.games], [3, ['EV9704']]);
  assert.deepEqual(C.byEventSource(M, x).files.map(f => f.key).sort(), ['EF9782', 'EF9783', 'EF9784'], 'the game’s Crowd 1, the Library’s Crowd 2 and 3');
  const D = C.byEventDrop(M, 'EV9701', x, '');
  assert.ok(D.ok, D.msg);
  assert.deepEqual(D.add.map(a => a.from['File Key']).sort(), ['EF9782', 'EF9783', 'EF9784'], 'a drop on another game puts all 3 pictures on');
  const r = lib(db).find(e => e.id === 'ss:crowd shots');
  assert.deepEqual(C.slideshowPutKeys(M, r.keys, 'EV9704').sort(), ['EF9782', 'EF9783', 'EF9784']);
  assert.deepEqual(C.slideshowPutKeys(M, r.keys, '').sort(), ['EF9781', 'EF9782', 'EF9784']);
  const deck = lib(db).find(e => e.id === 'deck:DECK_BANQUET_xx');
  assert.deepEqual(C.slideshowPutKeys(M, deck.keys, 'EV9704').sort(), ['EF9791', 'EF9792']);
  assert.deepEqual(C.slideshowPutKeys(M, deck.keys, '').sort(), ['EF9791', 'EF9792']);
});
