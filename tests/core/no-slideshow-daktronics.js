const E = require('./_engine.js');
const { C, T, assert, clone, base, localOf, model, sha } = E;

const LIN = (slide) => JSON.stringify({ 'piraiders.lineage': { v: 1, deckDriveId: 'DRV_DECK70_xxxxxx', slideObjectId: 'p' + slide, slide, slides: 3, attachmentKey: 'DA0070' } });
const world = () => {
  const db = base();
  db['Event Files'] = db['Event Files'].concat([
    E.fileRow('EF7001', 'EV9701', 'Banquet slide 01.png', { Button: 'Banquet', Data: LIN(1) }), E.fileRow('EF7002', 'EV9701', 'Banquet slide 02.png', { Button: 'Banquet', Data: LIN(2) }),
    E.fileRow('EF7003', 'EV9701', 'Banquet slide 03.png', { Button: 'Banquet', Data: LIN(3) }),
    E.fileRow('EF7004', 'EV9701', 'Toast slide 01.png', { Button: 'Toast', Data: LIN(1) }),
    E.fileRow('EF7005', 'EV9701', 'Awards.pptx', { Button: 'Awards' }),
    E.fileRow('EF7006', 'EV9701', 'Captains slide 02.png', { Button: 'Captains', Data: JSON.stringify({ 'piraiders.board': { sec: 8 } }) }),
    E.fileRow('EF7007', 'EV9701', 'Walkout.mp4', { Button: 'Walkout' })]);
  return db;
};
const META = { EF7001: 'image/png', EF7002: 'image/png', EF7003: 'image/png', EF7004: 'image/png', EF7006: 'image/png', EF7007: 'video/mp4',
  EF7005: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', EF9708: 'image/png', EF9704: 'video/mp4' };
const drive = id => {
  const k = (/^DRV_(\w+?)_xxxxxx$/.exec(id) || [])[1]; if (!k || !META[k]) return { why: 'not found' };
  return { mime: META[k], name: k + '.bin', path: 'Event Files/EV9701/' + k + '.bin', size: 1000 + k.length, md5: require('crypto').createHash('md5').update(id).digest('hex') };
};
const NOW_MS = Date.parse('2026-10-23T15:00:00Z');
const publish = db => C.courierBoardList(model(db, '2026-10-23T10:00'), 'BD0001', { localOf, nowMs: NOW_MS, listSequence: 1, drive, versions: {}, journal: null });

T('Q-070: a courier’s list never carries a slideshow: a deck’s pictures, a deck turned into one picture, a deck itself; a still (one made from a slide before too) and a video go', () => {
  const r = publish(world()), sent = r.list.files.map(f => f.fileKey), left = {}; r.left.forEach(x => { left[x.fileKey] = x.why; });
  ['EF7001', 'EF7002', 'EF7003', 'EF7004', 'EF7005'].forEach(k => { assert.ok(sent.indexOf(k) < 0, k + ' sent'); assert.match(left[k], /slideshow/, k); });
  ['EF7006', 'EF7007', 'EF9708'].forEach(k => assert.ok(sent.indexOf(k) >= 0, k + ' not sent: ' + left[k]));
  assert.ok(!(r.fresh || []).some(f => /^EF700[1-5]$/.test(f.fileKey)), 'no Daktronics button to-do for a slideshow');
});

T('Q-070: Download for the board and the pusher’s email leave every slideshow out; a still and a video stay, numbered across', () => {
  const M = model(world(), '2026-10-23T10:00'), ev = M.eventByKey.EV9701, w = C.boardWork(M, ev);
  const by = l => w.buttons.find(b => b.label === l);
  assert.deepStrictEqual(['Banquet', 'Toast', 'Awards', 'Captains', 'Walkout', 'Senior Night'].map(l => by(l).slideshow), [true, true, true, false, false, true]);
  const z = C.boardZipList(w), names = z.files.map(f => f.name).join('|');
  assert.ok(!/Banquet|Toast|Awards|Senior/.test(names), names);
  assert.ok(/Captains/.test(names) && /Walkout/.test(names), names);
  assert.deepStrictEqual(z.skipped.map(s => s.name), ['Link'], 'a slideshow isn’t listed as skipped: it stays quietly');
  assert.deepStrictEqual(C.boardZipList(w, by('Toast').key).files, [], 'Download only this media: nothing');
  const items = C.buttonEmail(M, ev).body.split('\n').filter(l => /^\d+\. /.test(l)).map(l => l.replace(/^\d+\. /, ''));
  assert.deepStrictEqual(items, w.buttons.filter(b => !b.slideshow).map(b => b.label));
  assert.ok(items.indexOf('Toast') < 0 && items.indexOf('Captains') >= 0);
  assert.deepStrictEqual([w.dak, w.left], [w.buttons.filter(b => !b.slideshow).length, w.buttons.filter(b => !b.slideshow && !b.onBoard).length], 'only stills and videos are left to load');
});

T('Q-070: a slideshow’s one quiet line: the Engine plays it at the stadium (feed on); in a gym, or with the feed off, it is on the game, not playing', () => {
  const db = world(); db.Settings = (db.Settings || []).filter(r => r.Setting !== C.FEED_KEYS.folder && r.Setting !== C.FEED_KEYS.off).concat([{ Setting: C.FEED_KEYS.folder, Value: 'demo-feed-folder', Notes: '' }]);
  let M = model(db); assert.equal(C.boardSlideshowWords(M, M.eventByKey.EV9701), 'Plays on the Engine, not on the Daktronics computer');
  const gym = clone(db); gym.Boards[0].Venue = 'Example High School Gym'; gym.Boards[0].Name = 'East gym';
  M = model(gym); assert.equal(C.boardSlideshowWords(M, M.eventByKey.EV9701), 'On this game, not playing: Daktronics doesn’t play slideshows');
  M = model(world()); assert.equal(C.boardSlideshowWords(M, M.eventByKey.EV9701), 'On this game, not playing: Daktronics doesn’t play slideshows', 'no feed: no Engine');
});


T('Q-070 bug-check: a game whose only media is a slideshow gets no “Email … the buttons” to-do, and the email says nothing goes to the board; a still brings both back', () => {
  const db = base(); db['Event Files'] = db['Event Files'].filter(r => r['Event Key'] !== 'EV9701').concat([
    E.fileRow('EF7101', 'EV9701', 'Toast slide 01.png', { Button: 'Toast', Data: LIN(1) }), E.fileRow('EF7102', 'EV9701', 'Toast slide 02.png', { Button: 'Toast', Data: LIN(2) })]);
  let M = model(db), ev = M.eventByKey.EV9701;
  assert.deepStrictEqual([C.boardWork(M, ev).loaded, C.boardWork(M, ev).dak], [true, 0]);
  assert.ok(!C.todoItems(M).some(x => x.item === 'BOARDMAIL-EV9701'), 'no email to-do for nothing');
  assert.equal(C.buttonEmail(M, ev).missing, 'Nothing on this game goes to the display: a slideshow never goes to Daktronics.');
  db['Event Files'].push(E.fileRow('EF7103', 'EV9701', 'Captains.png', { Button: 'Captains', 'On Board': true }));
  M = model(db); ev = M.eventByKey.EV9701;
  assert.ok(C.todoItems(M).some(x => x.item === 'BOARDMAIL-EV9701'), 'a still loaded: the email to-do is back');
  assert.notEqual(C.buttonEmail(M, ev).missing, 'Nothing on this game goes to the display: a slideshow never goes to Daktronics.');
});

T('Q-070 bug-check: a sport set’s email never lists a slide deck in the set (a slideshow is never on a Daktronics button); its stills and videos stay', () => {
  const s0 = { sport: 'Volleyball', board: { name: 'Gym board' }, coming: [], left: 0,
    set: [{ label: 'Ad', name: 'Ad.png', url: '', row: {} }, { label: 'Awards deck', name: 'Awards.pptx', url: '', row: {} }, { label: 'Slides link', name: 'x', url: 'https://docs.google.com/presentation/d/abc/edit', row: {} }, { label: 'Hype', name: 'Hype.mp4', url: '', row: {} }] };
  const body = C.boardSetEmail({ settings: {}, contacts: [], db: {} }, s0).body;
  assert.ok(/1\. Ad\n2\. Hype\n/.test(body + '\n'), body);
  assert.ok(!/Awards deck|Slides link/.test(body), body);
});
