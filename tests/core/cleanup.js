const S = require('./_shared.js');
const { C, T, assert, clone, live } = S;

const NOW = '2026-10-09T10:00';
const RD = ['Clock,Section,Time,Segment,Display,Audio,Length,Media,Notes,Check', ',Q1,,Lazy Dog,GFX,PA,:30,Lazy Dog,,', ',Half,,Hype video,VT,Video,1:00,Hype video,,'].join('\n');
const setup = () => {
  const db = clone(live); db['Event Files'] = [];
  const ev0 = db.Events.find(e => e['Event Type'] === 'Football' && e['School Year'] === '2026-2027');
  const add = (k, date, extra) => db.Events.push(Object.assign({}, ev0, { 'Event Key': k, 'Event Date': date, 'Event Name': 'Game ' + k, Cancelled: false }, extra || {}));
  add('EV9701', '2026-10-02'); add('EV9702', '2026-10-20'); add('EV9703', '2026-10-23', { Cancelled: true });
  const old = db.Events.find(e => e['School Year'] && e['School Year'] !== '2026-2027');
  const n = { i: 0 }, row = (ev, kind, name, extra, year) => { const r = Object.assign(C.eventFileRow({ key: 'EF97' + String(++n.i).padStart(2, '0'), year: year || '2026-2027', event: ev, kind, name, driveId: 'DriveFile97' + String(n.i).padStart(2, '0'), now: '2026-09-0' + Math.min(9, n.i) + 'T09:00' }), extra || {}); db['Event Files'].push(r); return r; };
  const rd = (ev, v) => row(ev, 'Rundown', 'Rundown v' + v, { Version: v, 'Drive ID': '', Data: C.rundownData(C.rundownParse(RD)) });
  const R = {};
  R.pRd1 = rd('EV9701', 1); R.pRd2 = rd('EV9701', 2);
  R.pLazy = row('EV9701', 'Media', 'Lazy Dog.png', { 'Plays As': 'Graphic' });
  R.pLazy2 = row('EV9701', 'Media', 'Lazy Dog.png', { 'Plays As': 'Graphic', 'Drive ID': R.pLazy['Drive ID'] });
  R.pPromo = row('EV9701', 'Media', 'Old promo.mp4', { 'Plays As': 'Video' });
  R.pBoard = row('EV9701', 'Board', 'Senior night slide 1.png', { Button: 'Senior night' });
  R.pPdf1 = row('EV9701', 'Run of show', 'Run of show v1.pdf', { Notes: C.ROS_MADE_NOTE }); R.pPdf2 = row('EV9701', 'Run of show', 'Run of show v2.pdf', { Notes: C.ROS_MADE_NOTE });
  R.fRd1 = rd('EV9702', 1); R.fRd2 = rd('EV9702', 2);
  R.fHype = row('EV9702', 'Media', 'Hype video.mp4', { 'Plays As': 'Video' });
  R.fHype2 = row('EV9702', 'Media', 'Hype video.mp4', { 'Plays As': 'Video', 'Drive ID': R.fHype['Drive ID'] });
  R.fSpare = row('EV9702', 'Media', 'Spare promo.mp4', { 'Plays As': 'Video' });
  R.cRd = rd('EV9703', 1); R.cMedia = row('EV9703', 'Media', 'Band video.mp4'); R.cScript = row('EV9703', 'Script', 'PA script.docx');
  R.loose = row('', 'Media', 'Sponsor ad.png', { 'Sponsor Key': 'SP0001' });
  if (old) R.old = row(old['Event Key'], 'Media', 'Last year promo.mp4', {}, old['School Year']);
  return { db, R, M: () => C.buildModel(db, { year: '2026-2027', now: NOW }) };
};
const ids = g => g ? g.rows.map(r => r.key || r.fileId) : [];

T('R-158 part 4 (2791, 2977): Clean up offers five groups in order, the first four ticked, "Media the night never played" not ticked', () => {
  const { R, M } = setup(), P = C.libraryCleanup(M(), { unused: [{ id: 'OrphanPic00001', name: 'Senior night slide 2.png', where: 'Senior night slides', at: '2026-09-30T10:00' }] });
  assert.deepEqual(P.groups.map(g => [g.id, g.tick, g.trash, g.tag]), [['unused', true, true, 'To Drive’s trash'], ['older', true, false, 'Off the library · stays in Drive'], ['cancelled', true, false, 'Off the library · stays in Drive'],
    ['twice', true, false, 'Off the library · stays in Drive'], ['unplayed', false, false, 'Not ticked: look first']]);
  const g = id => P.groups.find(x => x.id === id);
  assert.deepEqual(ids(g('unused')), ['OrphanPic00001']); assert.match(g('unused').rows[0].sub, /Senior night slides · added Wed, Sep 30, 2026|Senior night slides · added/);
  assert.deepEqual(ids(g('older')).sort(), [R.pRd1, R.pPdf1, R.fRd1].map(r => r['File Key']).sort(), 'older rundowns and the app’s older PDFs; the newest of each stays');
  assert.deepEqual(ids(g('cancelled')).sort(), [R.cMedia, R.cScript].map(r => r['File Key']).sort(), 'a cancelled game’s files, its newest run of show kept');
  assert.deepEqual(ids(g('twice')).sort(), [R.pLazy2, R.fHype2].map(r => r['File Key']).sort(), 'the second copy goes, the first stays (a game still to come too: its first copy plays)');
  assert.deepEqual(ids(g('unplayed')), [R.pPromo['File Key']], 'a played game’s media its run of show never played');
  assert.deepEqual([P.trash, P.off, P.count], [1, 7, 9]);
});

T('R-158 part 4 (2793): never offered: what a game still to come plays, a game’s newest run of show, board files, ads not on a game, last year’s files, independent games', () => {
  const { db, R, M } = setup(), P = C.libraryCleanup(M()), all = [].concat.apply([], P.groups.map(ids));
  [R.pRd2, R.pPdf2, R.fRd2, R.cRd, R.pBoard, R.pLazy, R.fHype, R.loose].forEach(r => assert.ok(all.indexOf(r['File Key']) < 0, r.Name + ' is never offered'));
  assert.ok(all.indexOf(R.fSpare['File Key']) < 0, 'a game still to come: its unplayed media isn’t "never played" yet');
  assert.ok(all.indexOf(R.fHype2['File Key']) >= 0, 'its second copy is (the first one still plays)');
  if (R.old) assert.ok(all.indexOf(R.old['File Key']) < 0, 'last year’s file');
  db['Event Types'].push(Object.assign({}, db['Event Types'].find(t => t['Event Type'] === 'Football'), { 'Event Type': 'Indy test', 'Staffing Mode': 'Independent' }));
  db.Events.find(e => e['Event Key'] === 'EV9703')['Event Type'] = 'Indy test';
  const P2 = C.libraryCleanup(C.buildModel(db, { year: '2026-2027', now: NOW }));
  assert.ok(!P2.groups.some(g => g.id === 'cancelled'), 'the cancelled game is independent now: nothing of it');
  const P3 = C.libraryCleanup(M(), { unused: [{ id: 'OrphanPic00001', name: 'a' }, { id: 'OrphanPic00001', name: 'a' }, { id: 'x"><b', name: 'b' }] });
  assert.deepEqual(ids(P3.groups[0]), ['OrphanPic00001']);
});

T('R-158 part 4: nothing to clean up gives no groups; what Clean up does for the groups ticked (rows off the library, Drive files to the trash)', () => {
  const db = clone(live); db['Event Files'] = [];
  assert.deepEqual(C.libraryCleanup(C.buildModel(db, { year: '2026-2027', now: NOW })), { groups: [], trash: 0, off: 0, count: 0 });
  const { R, M } = setup(), P = C.libraryCleanup(M(), { unused: [{ id: 'OrphanPic00001', name: 'x' }] });
  const on = {}; P.groups.forEach(g => { on[g.id] = g.tick; });
  const pk = C.libraryCleanupPick(P, on);
  assert.deepEqual(pk.ids, ['OrphanPic00001']); assert.equal(pk.keys.length, 7); assert.equal(pk.n, 8); assert.ok(pk.keys.indexOf(R.pPromo['File Key']) < 0, 'not ticked: stays');
  on.unused = false; on.unplayed = true; const pk2 = C.libraryCleanupPick(P, on);
  assert.deepEqual([pk2.ids.length, pk2.keys.length], [0, 8]);
  assert.deepEqual(C.libraryCleanupPick(P, {}), { keys: [], ids: [], n: 0 });
});

T('R-158 part 4 bug-check: the rundown a game plays is never offered, even when a newer one can’t be read (it never wins)', () => {
  const { db, R, M } = setup();
  db['Event Files'].push(Object.assign(C.eventFileRow({ key: 'EF9799', year: '2026-2027', event: 'EV9701', kind: 'Rundown', name: 'Rundown v3', now: '2026-09-09T10:00' }), { Version: 3, Data: '' }));
  const m = M(); assert.equal(C.gameRundown(m, m.eventByKey.EV9701).row['File Key'], R.pRd2['File Key'], 'v2 is the one it plays');
  const older = (C.libraryCleanup(m).groups.find(g => g.id === 'older') || { rows: [] }).rows.map(r => r.key);
  assert.ok(older.indexOf(R.pRd2['File Key']) < 0, 'the played v2 stays'); assert.ok(older.indexOf(R.pRd1['File Key']) >= 0, 'v1 is still offered');
});
