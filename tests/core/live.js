const E = require('./_engine.js');
const { C, T, assert, base, sels, find, fileRow, ctx, localOf } = E;
const { deq2 } = E.S;
const SCH = require('../../tools/engine_schemas.js');

const deckRow = () => C.eventFileRow({ key: 'EF0500', year: '2026-2027', event: 'EV9701', kind: 'Board', name: 'Senior Night.pptx', driveId: 'DECK00000001', now: '2026-10-01T09:00', button: 'Senior night' });
const pics = objs => objs.map((o, i) => ({ id: ['DRV_EF9701_xxxxxx', 'DRV_EF9702_xxxxxx', 'DRV_EF9710_xxxxxx'][i % 3], name: C.slidePicName('Senior Night.pptx', i + 1, objs.length), url: '', obj: o, slide: i + 1 }));

T('R-176 3a: Slides to pictures writes each picture’s lineage (deck, slide object, slide n of N) with its attachment’s key; the wire lineage stays the contract’s four members', () => {
  const sw = C.slideshowRows(deckRow(), pics(['p', 'g2', 'g3']), ['EF9801', 'EF9802', 'EF9803'], '2026-10-09T10:00', { deck: 'DECK00000001', attach: 'DA1x2y3z', slides: 3 });
  deq2(sw.put.map(r => JSON.parse(r.Data)['piraiders.lineage']), [1, 2, 3].map((n, i) => ({ v: 1, deckDriveId: 'DECK00000001', slideObjectId: ['p', 'g2', 'g3'][i], slide: n, slides: 3, attachmentKey: 'DA1x2y3z' })));
  deq2(C.engineLineage(sw.put[1].Data), { deckDriveId: 'DECK00000001', slideObjectId: 'g2', slide: 2, slides: 3 }, 'the Engine never sees the attachment key in lineage');
  deq2([C.engineLiveKey(sw.put[0].Data), C.engineLiveKey(sw.put[2].Data)], ['DA1x2y3z:p', 'DA1x2y3z:g3']);
  deq2(C.slideshowRows(deckRow(), pics(['p']), ['EF9801'], '2026-10-09T10:00').put[0].Data || '', '');
  deq2(C.slideshowRows(deckRow(), [{ id: 'X', name: 'Senior Night slide 01', url: '' }], ['EF9801'], '2026-10-09T10:00', { deck: 'DECK00000001', attach: 'DA1', slides: 1 }).put[0].Data || '', '');
  deq2(C.slideshowRows(deckRow(), pics(['p']), ['EF9801'], '2026-10-09T10:00', { deck: 'DECK00000001', attach: 'DA1', slides: 501 }).put[0].Data || '', '');
  deq2(C.slideshowRows(deckRow(), pics(['p']), ['EF9801'], '2026-10-09T10:00', { deck: 'DECK00000001', attach: 'bad key!', slides: 1 }).put[0].Data || '', '');
  deq2([C.engineLiveKey(''), C.engineLiveKey('{"piraiders.lineage":{"v":1,"deckDriveId":"D","slideObjectId":"p","slide":1,"slides":1}}'),
    C.engineLiveKey('{"piraiders.lineage":{"v":1,"deckDriveId":"D","slideObjectId":null,"slide":1,"slides":1,"attachmentKey":"DA1"}}'),
    C.engineLiveKey('{"piraiders.lineage":{"v":2,"deckDriveId":"D","slideObjectId":"p","slide":1,"slides":1,"attachmentKey":"DA1"}}')], ['', '', '', '']);
  const d = C.boardPlayData(sw.put[0].Data, 'step', 5);
  deq2([C.engineLiveKey(d), C.boardPlayOf({ Data: d }).play], ['DA1x2y3z:p', 'step']);
});

const liveDb = (rows) => { const db = base(); db['Event Files'] = db['Event Files'].filter(r => !/^Senior/i.test(r.Button)).concat(rows); return db; };
const liveRows = (attach, objs, keys, o) => C.slideshowRows(Object.assign(deckRow(), o || {}), pics(objs), keys, '2026-10-09T10:00', { deck: 'DECK00000001', attach, slides: objs.length }).put;

T('R-176 3a: the publisher keys a converted deck’s pictures attachmentKey:slideObjectId (File Key stays fileKey); the manifest passes the schema and V1–V20', () => {
  const db = liveDb(liveRows('DA1x2y3z', ['p', 'g2', 'g3'], ['EF9801', 'EF9802', 'EF9803']));
  const s = find(sels(db), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  deq2(s.rows.map(r => [r.occurrenceKey, r.fileKey, r.lineage && r.lineage.slideObjectId]), [['DA1x2y3z:p', 'EF9801', 'p'], ['DA1x2y3z:g2', 'EF9802', 'g2'], ['DA1x2y3z:g3', 'EF9803', 'g3']]);
  const m = C.engineManifest(s, ctx(1));
  deq2([m.manifestState, m.occurrences.map(o => o.occurrenceKey), C.engineManifestProblems(m, localOf)], ['complete', ['DA1x2y3z:p', 'DA1x2y3z:g2', 'DA1x2y3z:g3'], []]);
  const bad = SCH.check('selection', m); assert.ok(!bad || !bad.length, 'schema: ' + JSON.stringify(bad));
});

T('R-176 3a: keys survive a re-render that reorders or drops slides; the same deck attached twice gives two sets of keys; a copied row or a key not of the app’s shape falls back to its File Key (V2 never breaks)', () => {
  const before = find(sels(liveDb(liveRows('DA1', ['p', 'g2', 'g3'], ['EF9801', 'EF9802', 'EF9803']))), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  const after = find(sels(liveDb(liveRows('DA1', ['g3', 'p'], ['EF9811', 'EF9812']))), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  deq2([before.rows.map(r => r.occurrenceKey), after.rows.map(r => r.occurrenceKey)], [['DA1:p', 'DA1:g2', 'DA1:g3'], ['DA1:g3', 'DA1:p']], 'the object, not the position or the row');
  const twice = liveRows('DA1', ['p', 'g2'], ['EF9801', 'EF9802']).concat(liveRows('DA2', ['p', 'g2'], ['EF9803', 'EF9804']));
  const t = find(sels(liveDb(twice)), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  deq2(t.rows.map(r => r.occurrenceKey).sort(), ['DA1:g2', 'DA1:p', 'DA2:g2', 'DA2:p']);
  const rows = liveRows('DA1', ['p', 'g2'], ['EF9801', 'EF9802']), copy = Object.assign({}, rows[0], { 'File Key': 'EF9809', Name: 'Senior Night slide 01 copy' });
  const c = find(sels(liveDb(rows.concat([copy]))), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  deq2(c.rows.map(r => r.occurrenceKey), ['DA1:p', 'EF9809', 'DA1:g2'], 'the first in play order keeps the live key');
  const m = C.engineManifest(c, ctx(1)); deq2(C.engineManifestProblems(m, localOf), []);
  const long = liveRows('DA1', ['x'.repeat(128)], ['EF9801']);
  deq2(find(sels(liveDb(long)), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0].rows.map(r => r.occurrenceKey), ['DA1:' + 'x'.repeat(128)], 'within 200');
  const l2 = JSON.parse(long[0].Data); l2['piraiders.lineage'].attachmentKey = 'D'.repeat(65); long[0].Data = JSON.stringify(l2);
  deq2(find(sels(liveDb(long)), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0].rows.map(r => r.occurrenceKey), ['EF9801'], 'not the app’s key shape (over 64): the File Key');
  const old = [fileRow('EF9821', 'EV9701', 'Senior slide 1.png', { Button: 'Senior Night', Data: '{"piraiders.lineage":{"v":1,"deckDriveId":"D","slideObjectId":"p","slide":1,"slides":1}}' })];
  deq2(find(sels(liveDb(old)), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0].rows.map(r => r.occurrenceKey), ['EF9821']);
});
