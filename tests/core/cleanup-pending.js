const S = require('./_shared.js');
const { C, T, assert, clone, live } = S;

const NOW = '2026-10-09T10:00';
const unused = [{ id: 'OrphanPic00001', name: 'a.png' }, { id: 'OrphanPic00002', name: 'b.png' }, { id: 'OrphanPic00003', name: 'c.png' }, { id: 'OrphanPic00004', name: 'd.png' }, { id: 'OrphanPic00005', name: 'e.png' }, { id: 'OrphanPic000060000000006', name: 'f.png' }];
const offered = db => { const g = C.libraryCleanup(C.buildModel(db, { year: '2026-2027', now: NOW }), { unused }).groups.find(x => x.id === 'unused'); return g ? g.rows.map(r => r.fileId) : []; };

T('B-26 (hunt Nov 15): Clean up… never offers for the trash a file an Event Files row, a board button or the Item Log names', () => {
  const db = clone(live); db['Event Files'] = []; db['Board Buttons'] = []; db['Item Log'] = [];
  assert.deepEqual(offered(db), unused.map(f => f.id), 'nothing names them: all six offered');
  const ev = db.Events.find(e => e['School Year'] === '2026-2027' && e['Event Type'] === 'Football');
  db['Event Files'].push(C.eventFileRow({ key: 'EF2601', year: '2026-2027', event: ev['Event Key'], kind: 'Media', name: 'Just attached.png', driveId: 'OrphanPic00001', now: '2026-10-09T09:59' }));
  db['Event Files'].push(Object.assign(C.eventFileRow({ key: 'EF2602', year: '2025-2026', event: '', kind: 'Media', name: 'Old.png', driveId: '', now: '2025-10-01T09:00' }), { Link: 'https://drive.google.com/file/d/OrphanPic00002/view' }));
  db['Event Files'].push(Object.assign(C.eventFileRow({ key: 'EF2603', year: '2026-2027', event: ev['Event Key'], kind: 'Media', name: 'Copy.png', driveId: 'SomethingElse001', now: '2026-10-01T09:00' }), { Notes: 'Original: OrphanPic000060000000006' }));
  db['Board Buttons'].push({ 'Button Key': 'BB2601', 'Drive ID': 'OrphanPic00003' }, { 'Button Key': 'BB2602', Link: 'https://drive.google.com/open?id=OrphanPic00004' });
  db['Item Log'].push({ 'Log Key': 'IL2601', 'File ID': 'OrphanPic00005' });
  assert.deepEqual(offered(db), [], 'every one is named by a row now');
  const used = C.libraryUsedIds(db);
  ['OrphanPic00001', 'OrphanPic00002', 'OrphanPic00003', 'OrphanPic00004', 'OrphanPic00005', 'OrphanPic000060000000006', 'SomethingElse001'].forEach(id => assert.strictEqual(used[id], true, id));
  assert.deepEqual(C.libraryUsedIds(null), {}); assert.deepEqual(C.libraryUsedIds({ 'Event Files': [null, {}] }), {});
});
