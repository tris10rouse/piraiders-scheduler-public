const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const db0 = () => {
  const db = base();
  db.Boards.push(C.boardRow({ key: 'BD0020', name: 'Gym board', venue: 'Test Gym' }));
  db['Board Buttons'].push(C.boardButtonRow({ key: 'BB0020', board: 'BD0020', label: 'Volleyball hype', name: 'Volleyball hype.mp4', driveId: 'DRV_BB0020_gymhyp', types: 'Volleyball' }));
  return db;
};
const row = (M, name, o) => C.libraryFiles(M, o || {}).rows.filter(x => x.name === name);

T('Q-164 step 2: Library › Media lists season media once, Board, with every game it plays at all year', () => {
  const M = model(db0()), r = row(M, 'Sponsors');
  assert.equal(r.length, 1);
  const x = r[0];
  assert.deepEqual([x.id, x.key, x.look, x.kind, x.drive], ['id:DRV_BB0001_xxxxxx', '', 'board', 'Board', 'DRV_BB0001_xxxxxx']);
  assert.deepEqual(x.season.map(s => [s.key, s.boardName]), [['BB0001', 'Ribbon board']]);
  assert.deepEqual(x.games.map(g => g.key), ['EV9706', 'EV9707', 'EV9701', 'EV9704', 'EV9705'], 'by date');
  assert.ok(x.games.every(g => g.season && g.row === ''), 'each game is all year, with no game copy');
  assert.deepEqual([x.next.key, x.ev], ['EV9701', 'EV9701']);
  const v = row(M, 'Volleyball hype')[0];
  assert.deepEqual([v.games.length, v.loose, v.drive], [0, false, 'DRV_BB0020_gymhyp'], 'a season video with no game yet is listed too, not as a loose ad');
});

T('Q-164 step 2: Library › Media leaves out turned-off season media and an older school year', () => {
  const db = db0();
  db['Board Buttons'].find(r => r['Button Key'] === 'BB0020').Active = false;
  const M = model(db);
  assert.deepEqual(row(M, 'Volleyball hype'), []);
  assert.equal(row(M, 'Sponsors').length, 1);
  assert.deepEqual(row(M, 'Sponsors', { year: '2025-2026' }), [], 'season media belongs to this school year');
});

T('Q-164 step 2: the same Drive file as a game’s own copy and as season media is one row; its buttons act on the game copy', () => {
  const db = db0();
  db['Event Files'].push(C.eventFileRow({ key: 'EF9164', year: '2026-2027', event: 'EV9702', kind: 'Board', name: 'Volleyball hype.mp4', driveId: 'DRV_BB0020_gymhyp', now: '2026-10-01T09:00' }));
  const M = model(db), r = row(M, 'Volleyball hype.mp4');
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].key, r[0].ev], ['EF9164', 'EV9702']);
  assert.deepEqual(r[0].season.map(s => s.key), ['BB0020']);
  assert.deepEqual(row(M, 'Volleyball hype'), [], 'not listed twice');
});

T('Q-164 step 2: Group by Game puts season media under each game it plays at, Group by Venue under its board’s place', () => {
  const M = model(db0());
  const G = C.libraryFiles(M, { group: 'game' }), g = G.groups.find(x => x.key === 'ev:EV9704');
  assert.ok(g && g.rows.indexOf('id:DRV_BB0001_xxxxxx') >= 0);
  assert.ok(g.bands.some(b => b.look === 'board'));
  const V = C.libraryFiles(M, { group: 'venue' });
  assert.ok(V.groups.find(x => x.rows.indexOf('id:DRV_BB0001_xxxxxx') >= 0).title.length);
  assert.ok(C.libraryFiles(M, { type: 'board' }).rows.some(x => x.id === 'id:DRV_BB0001_xxxxxx'), 'under the Board type');
});

T('Q-164 step 2: Put on games… from Library › Media copies season media as a game’s own media, never onto a game where it plays all year', () => {
  const M = model(db0()), r = C.seasonMediaRow(M, 'BB0020');
  assert.deepEqual([r.Kind, r.Button, r.Name, r['Drive ID'], r['Plays As'], r['File Key']], ['Board', 'Volleyball hype', 'Volleyball hype.mp4', 'DRV_BB0020_gymhyp', 'Video', '']);
  assert.equal(C.seasonMediaRow(M, 'BB9999'), null);
  const sp = C.seasonMediaRow(M, 'BB0001');
  const ch = C.fileEventChoices(M, sp);
  assert.equal(ch.find(e => e.key === 'EV9704').has, true, 'it plays there all year');
  assert.equal(ch.find(e => e.key === 'EV9702').has, false);
  assert.equal(C.filesPutChoices(M, [sp]).find(e => e.key === 'EV9704').all, true);
  assert.deepEqual(C.filesPutPlan(M, [sp], ['EV9704', 'EV9702']).map(p => p.event), ['EV9702']);
  const add = C.eventFileRow({ key: 'EF9165', year: '2026-2027', event: 'EV9702', kind: r.Kind, name: r.Name, link: r.Link, driveId: r['Drive ID'], now: '2026-10-09T10:00', from: r });
  assert.deepEqual([add.Kind, add.Button, add['Plays As']], ['Board', 'Volleyball hype', 'Video']);
});

T('Q-164 step 2: a season file’s Library row is where a double click on it lands, and its sport on Library › Board is known', () => {
  const db = db0();
  db['Board Buttons'].push(C.boardButtonRow({ key: 'BB0021', board: 'BD0001', label: 'Football hype', name: 'Football hype.mp4', driveId: 'DRV_BB0021_fbhype', types: 'Football' }));
  const M = model(db);
  const m = C.byEventMedia(M).find(x => x.label === 'Sponsors');
  assert.deepEqual(C.mediaLibIds(M, m.id), ['id:DRV_BB0001_xxxxxx']);
  assert.equal(C.seasonButtonSport(M, 'BB0021'), 's:BD0001:football');
  assert.equal(C.seasonButtonSport(M, 'BB0020'), '', 'no home game at that board yet');
});
