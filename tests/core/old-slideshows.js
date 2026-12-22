const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;

const db0 = () => {
  const db = base();
  db['Event Files'].push(fileRow('EFQ581', 'EV9704', 'Banner 1.png', { Button: 'Banner night' }), fileRow('EFQ582', 'EV9704', 'Banner 2.png', { Button: 'Banner  night ' }));
  return db;
};
const apply = (db, patches) => patches.forEach(p => { const r = db['Event Files'].find(e => e['File Key'] === p.key); Object.keys(p).forEach(k => { if (k !== 'key') r[k] = p[k]; }); });
const lib = db => C.libraryFiles(model(db), {}).rows;
const plays = M => M.events.concat(M.boardEvents || []).map(ev => ev.key + ':' + C.boardWork(M, ev).buttons.map(b => norm(b.label) + '=' + b.files.map(f => f.key).sort().join(',')).sort().join(';')).join('|');
const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

T('Q-158: two pictures under one label on a game are one Organizer piece and one Library row, a slideshow of pictures', () => {
  const db = db0(), M = model(db);
  const pieces = C.byEventMedia(M).filter(x => x.ids.some(i => /DRV_EFQ58/.test(i)));
  assert.equal(pieces.length, 1, JSON.stringify(pieces.map(x => x.id)));
  assert.deepEqual([pieces[0].id, pieces[0].kind, pieces[0].n, pieces[0].games], ['ss:banner night', 'slideshow', 2, ['EV9704']]);
  const item = C.byEventGame(M, 'EV9704').items.find(x => x.label.indexOf('Banner') === 0);
  assert.ok(item.ids.indexOf('ss:banner night') >= 0, 'the game’s piece answers to it too: ' + JSON.stringify(item.ids));
  const rows = lib(db).filter(x => x.keys.some(k => /^EFQ58/.test(k)));
  assert.equal(rows.length, 1, 'one Library row: ' + JSON.stringify(rows.map(x => x.id)));
  assert.deepEqual([rows[0].id, rows[0].show, rows[0].name, rows[0].lookLabel, rows[0].pics.map(p => p.name)], ['ss:banner night', 'pictures', 'Banner night', 'Slideshow of pictures', ['Banner 1.png', 'Banner 2.png']]);
  assert.equal(C.slideshowPicWhy(M, db['Event Files'].find(e => e['File Key'] === 'EFQ581')), 'in', 'already in a slideshow');
  assert.deepEqual(C.mediaLibIds(M, 'id:DRV_EFQ581_xxxxxx'), ['ss:banner night'], 'a double click on a picture finds the slideshow');
  const L = lib(db);
  assert.deepEqual(['ss:senior night', 'ss:drumline'].map(id => (L.find(x => x.id === id) || {}).pics && L.find(x => x.id === id).pics.length), [3, 2]);
  db['Event Files'].push(fileRow('EFQ583', 'EV9704', 'Lone.png', { Button: 'Lone' }), fileRow('EFQ584', 'EV9704', 'Mix 1.png', { Button: 'Mix' }), fileRow('EFQ585', 'EV9704', 'Mix 2.mp4', { Button: 'Mix' }));
  const L2 = lib(db);
  assert.ok(L2.some(x => x.keys.indexOf('EFQ583') >= 0 && !x.show), 'a lone picture stays a picture');
  assert.equal(L2.filter(x => x.keys.some(k => k === 'EFQ584' || k === 'EFQ585')).filter(x => x.show).length, 0, 'a picture and a video are not a slideshow of pictures');
  assert.equal(C.slideshowOldTitle([{ row: fileRow('X1', '', 'A.png', { Button: 'R' }), name: 'A.png' }, { row: fileRow('X2', '', 'B.png', { Button: 'R' }), name: 'B.png' }], 'R'), '', 'no game: a rule’s or the Library’s rows');
});

T('Q-158: reading it changes nothing a game plays; the same label on two games is one slideshow with every picture', () => {
  const db = db0(), M = model(db), before = plays(M);
  db['Event Files'].push(fileRow('EFQ586', 'EV9701', 'Banner 3.png', { Button: 'Banner night' }), fileRow('EFQ587', 'EV9701', 'Banner 4.png', { Button: 'Banner night' }));
  const M2 = model(db), x = C.byEventMedia(M2).filter(e => e.ids.indexOf('ss:banner night') >= 0);
  assert.equal(x.length, 1, JSON.stringify(x.map(e => e.id)));
  assert.deepEqual([x[0].n, x[0].games.slice().sort()], [4, ['EV9701', 'EV9704']]);
  const r = lib(db).filter(e => e.id === 'ss:banner night');
  assert.deepEqual([r.length, r[0].pics.map(p => p.name)], [1, ['Banner 1.png', 'Banner 2.png', 'Banner 3.png', 'Banner 4.png']]);
  db['Event Files'] = db['Event Files'].filter(e => e['File Key'] !== 'EFQ586' && e['File Key'] !== 'EFQ587');
  assert.equal(plays(model(db)), before);
  assert.deepEqual(Object.keys(C.slideshowOld(M)).filter(k => /^EFQ58/.test(k)).sort(), ['EFQ581', 'EFQ582']);
});

T('Q-158: Edit title, Add and × on an older slideshow write the keys then, and × gives a picture its own name back', () => {
  const db = db0(); let M = model(db);
  const R = C.slideshowRename(M, 'ss:banner night', 'Banners');
  assert.deepEqual([R.ok, R.id, R.patches.map(p => p.key).sort()], [true, 'ss:banners', ['EFQ581', 'EFQ582']], R.msg);
  assert.ok(R.patches.every(p => p.Button === 'Banners'));
  assert.deepEqual(JSON.parse(R.patches[0].Data), { 'piraiders.slideshow': 'Banners', 'piraiders.slideshowWas': '' }, 'the old label made it a slideshow: not kept');
  assert.equal(C.slideshowRename(M, 'ss:banner night', 'Hype').ok, false, 'a title something else has');
  db['Event Files'].push(fileRow('EFQ588', '', 'Banner 5.png'));
  M = model(db);
  const A = C.slideshowAdd(M, 'ss:banner night', ['EFQ588']);
  assert.deepEqual([A.ok, A.title, A.patches.map(p => p.key).sort()], [true, 'Banner night', ['EFQ581', 'EFQ582', 'EFQ588']], A.msg);
  assert.ok(A.patches.every(p => p.Button === 'Banner night' && JSON.parse(p.Data)['piraiders.slideshow'] === 'Banner night'));
  apply(db, A.patches);
  assert.deepEqual(lib(db).find(e => e.id === 'ss:banner night').pics.map(p => p.name), ['Banner 1.png', 'Banner 2.png', 'Banner 5.png']);
  const db2 = db0(); db2['Event Files'].push(fileRow('EFQ589', 'EV9704', 'Banner 6.png', { Button: 'Banner night' }));
  const O = C.slideshowOut(model(db2), 'ss:banner night', 'id:DRV_EFQ581_xxxxxx');
  assert.deepEqual([O.ok, O.patches], [true, [{ key: 'EFQ581', Button: '', Data: '' }]], O.msg);
  apply(db2, O.patches);
  const M3 = model(db2), labels = C.boardWork(M3, M3.eventByKey.EV9704).buttons.map(b => b.label + ':' + b.files.length);
  assert.ok(labels.indexOf('Banner 1.png:1') >= 0 && labels.some(l => /^Banner +night/.test(l) && /:2$/.test(l)), JSON.stringify(labels));
});

T('Q-158 review: a picture still shows as part of a slideshow on its own Library row for a group rule and for a picture also alone on another game', () => {
  const parts = db => { const M = model(db), info = C.mediaInfo(M, {}); return C.libraryFiles(M, {}).rows.map(x => info(C.mediaRowIds(M, x.keys), { name: x.name })).filter(I => I.fits && I.slideshow && !I.slideshow.lead).map(I => I.slideshow.label); };
  assert.deepEqual(parts(db0()), [], 'an older slideshow on a game is one row');
  const g = JSON.stringify({ 'piraiders.group': { sport: 'Football' } }), db = db0();
  db['Event Files'].push(fileRow('EFQ58A', '', 'Rule 1.png', { Button: 'Rule show', Data: g }), fileRow('EFQ58B', '', 'Rule 2.png', { Button: 'Rule show', Data: g }));
  assert.deepEqual(parts(db), ['Rule show'], 'a group rule’s pictures');
  const db2 = db0(); db2['Event Files'].push(fileRow('EFQ58C', 'EV9701', 'Banner 2.png', { 'Drive ID': 'DRV_EFQ582_xxxxxx', Button: 'Solo' }));
  assert.deepEqual(parts(db2), ['Banner night'], 'a picture of the slideshow that plays alone on another game');
});
