const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;
const S = require('./_shared.js');

const lib = (key, name, o) => fileRow(key, '', name, Object.assign({ Kind: 'Media', 'Plays As': 'Video', Button: '' }, o || {}));
const piece = (M, label) => C.byEventMedia(M).filter(x => x.label === label);

T('Q-165: a Library video dropped on a game stays a video in the Media list, and its board copy carries Plays As Video', () => {
  const db = base(); db['Event Files'].push(lib('EFV01', 'Pirate runout'));
  const M = model(db), m = piece(M, 'Pirate runout')[0];
  assert.equal(m.kind, 'video', 'in the Library only');
  const plan = C.byEventDrop(M, 'EV9704', m, '');
  assert.ok(plan.ok, plan.msg);
  plan.add.forEach((a, i) => db['Event Files'].push(C.byEventNewRow({ key: 'EFV9' + i, year: '2026-2027', event: 'EV9704', kind: a.kind || a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: '2026-10-09T10:00', from: a.from, data: a.data })));
  const copy = db['Event Files'].find(r => r['File Key'] === 'EFV90');
  assert.deepEqual([copy.Kind, copy.Name, copy['Plays As']], ['Board', 'Pirate runout', 'Video'], 'the board copy says it is a video');
  const after = piece(model(db), 'Pirate runout');
  assert.deepEqual(after.map(x => [x.kind, x.games]), [['video', ['EV9704']]], 'one piece, a video, on the game');
});

T('Q-165: a board copy saved before the fix (no Plays As, no extension) is a video when another row of the year says the file is one', () => {
  const db = base();
  db['Event Files'].push(lib('EFV11', 'Raider runout', { 'Drive ID': 'DRV_Q165_RUNOUT' }),
    fileRow('EFV12', 'EV9704', 'Raider runout', { Button: 'Raider runout', 'Drive ID': 'DRV_Q165_RUNOUT' }));
  assert.deepEqual(piece(model(db), 'Raider runout').map(x => x.kind), ['video']);
  assert.equal(C.byEventGame(model(db), 'EV9704').items.find(x => x.label === 'Raider runout').kind, 'video', 'the game’s columns say video too');
  db['Event Files'].find(r => r['File Key'] === 'EFV11')['School Year'] = '2025-2026';
  assert.deepEqual(piece(model(db), 'Raider runout').map(x => x.kind), ['still'], 'a past year’s row says nothing about this year');
});

T('Q-165: Drive’s file type (Picture Info) makes a board file a video, whatever its name', () => {
  const r = fileRow('EFV21', 'EV9704', 'Hype', { Button: 'Hype', 'Picture Info': JSON.stringify({ mime: 'video/mp4', w: 1920, h: 1080 }) });
  assert.equal(C.mediaKindOf({ key: 'EFV21', name: 'Hype', row: r }), 'video');
  const p = Object.assign({}, r, { 'Picture Info': JSON.stringify({ mime: 'image/png', w: 1920, h: 1080 }) });
  assert.equal(C.mediaKindOf({ key: 'EFV21', name: 'Hype', row: p }), 'still', 'a picture stays a picture');
});

T('Q-165: a new board row says Plays As Video when its file is a video (Drive’s type, or the row it was copied from); a picture never does', () => {
  const row = o => C.eventFileRow(Object.assign({ key: 'EFV31', year: '2026-2027', event: 'EV9704', kind: 'Board', name: 'Drumline', now: '2026-10-09T10:00' }, o));
  assert.equal(row({ mime: 'video/mp4' })['Plays As'], 'Video');
  assert.equal(row({ from: { Kind: 'Media', 'Plays As': 'Video' } })['Plays As'], 'Video');
  assert.equal(row({ mime: 'image/png' })['Plays As'], undefined);
  assert.equal(row({ from: { Kind: 'Media', 'Plays As': 'Graphic' } })['Plays As'], undefined);
  assert.equal(C.eventFileRow({ key: 'EFV32', kind: 'Media', name: 'x', mime: 'video/mp4' })['Plays As'], 'Video', 'Finish #50: Add a file’s video on the Files tab plays as a video');
  assert.equal(C.eventFileRow({ key: 'EFV33', kind: 'Media', name: 'x', mime: 'image/png' })['Plays As'], undefined, 'a picture doesn’t');
  assert.equal(C.eventFileRow({ key: 'EFV34', kind: 'Media', name: 'x', mime: 'video/mp4', from: { Kind: 'Media', 'Plays As': 'Graphic' } })['Plays As'], 'Graphic', 'a Media row copied from another keeps its Plays as setting');
});

T('Q-165 (Finish #50): an older board video with no ending and no Plays As gets the video designation and the video plan, as its Library row says', () => {
  const db = base();
  db['Event Files'].push(lib('EFV41', 'Band hype', { 'Drive ID': 'DRV_Q165_BANDHY' }),
    fileRow('EFV42', 'EV9704', 'Band hype', { Button: 'Band hype', 'Drive ID': 'DRV_Q165_BANDHY' }));
  const M = model(db), r = db['Event Files'].find(x => x['File Key'] === 'EFV42'), f = { key: 'EFV42', name: r.Name, driveId: r['Drive ID'], row: r };
  assert.equal(C.mediaRoleKind([f]), 'still', 'alone, the row reads as a picture');
  assert.equal(C.mediaRoleKind([f], M), 'video', 'with the school year, a video');
  const look = { id: 'DRV_Q165_BANDHY', name: 'Band hype.jpg', url: 'https://drive.google.com/file/d/DRV_Q165_BANDHY/view' };
  const p = C.libAddPlan(M, { kind: 'still', name: 'Band hype', look, url: look.url, zone: 'game|EV9704' });
  assert.equal(p.ok, false, 'a file the year has as a video isn’t added as a picture');
});

