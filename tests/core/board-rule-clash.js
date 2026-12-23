const E = require('./_engine.js');
const { C, T, assert, base, localOf } = E;

const NOW = '2026-10-20T10:00', NOW_MS = Date.parse('2026-10-20T15:00:00Z');
const model = db => C.buildModel(db, { year: '2026-2027', now: NOW });
const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });
const md5 = id => E.sha(id).slice(0, 32);
const drive = id => /EF9704/.test(id) ? { size: 20, md5: md5(id), sha256: null, mime: 'video/mp4', name: id + '.mp4', path: 'PiRaiders/' + id + '.mp4' }
  : { size: 10, md5: md5(id), sha256: null, mime: 'image/png', name: id + '.png', path: 'PiRaiders/' + id + '.png' };
const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium', 'BD0001'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', 'Test Stadium', 'BD0001; BD0090'), sys('BD0090', 'Engine only', 'Board', 'Test Stadium'));
  const ev0 = db.Events.find(e => e['Event Key'] === 'EV9701');
  db.Events.push(Object.assign({}, ev0, { 'Event Key': 'EV9790', 'Event Date': '2026-10-24' }));
  /** A Football rule named like EV9701's own Walk-on.png (EF9708), with another Drive file. */
  db['Event Files'].push(Object.assign(E.fileRow('EF9795', '', 'Walk-on.png', { 'Season From': '07-01', Data: '{"piraiders.group":{"sport":"Football","from":"2026-10-01"}}' }), { 'Drive ID': 'DRV_EF9795_other' }));
  return db;
};
const line = (db, ev) => C.boardRuleMedia(model(db), model(db).eventByKey[ev]).map(r => [r.label, r.on.join(', ')]);
const courier = db => C.courierBoardList(model(db), 'BD0001', { localOf, nowMs: NOW_MS, listSequence: 1, drive, versions: {}, journal: null });
const engine = db => C.engineSelections(model(db), { localOf, plan: { version: 2, systems: [{ systemKey: 'BD0011', displayName: 'Stadium Engine', installationIds: [] }] } });
const onEngine = (r, ev) => r.events.filter(e => e.eventKey === ev).some(e => e.selections.some(s => s.button.normalizedLabel === 'walk-on.png' && s.rows.some(x => x.fileKey === 'EF9795')));

T('Q-073 review fix 1: a rule with the name of the game’s own media isn’t on that game’s Board line; the other game still shows it', () => {
  const db = db0();
  assert.deepEqual(line(db, 'EV9701'), [], 'neither system gets it: nothing on the line');
  assert.deepEqual(line(db, 'EV9790'), [['Walk-on.png', 'Stadium Daktronics, Stadium Engine']], 'a game with no Walk-on of its own');
  const c = courier(db);
  assert.ok(c.left.some(x => x.fileKey === 'EF9795' && /its own media with the name/.test(x.why)), 'the courier leaves it out for EV9701');
  assert.ok(!c.list.files.some(f => f.fileKey === 'EF9795' && f.eventKeys.indexOf('EV9701') >= 0), 'never listed for EV9701');
  const e = engine(db);
  assert.ok(!onEngine(e, 'EV9701') && onEngine(e, 'EV9790'), 'the Engine agrees');
});

T('Q-073 review fix 1: the game’s own Walk-on dragged onto the Engine only: the rule still reaches the Daktronics, and the line says so', () => {
  const db = db0();
  db['Event Files'].find(x => x['File Key'] === 'EF9708').Data = C.mediaPlaysData('', ['BD0011']);
  assert.deepEqual(line(db, 'EV9701'), [['Walk-on.png', 'Stadium Daktronics']]);
  const entry = courier(db).list.files.find(f => f.fileKey === 'EF9795');
  assert.ok(entry && entry.eventKeys.indexOf('EV9701') >= 0, 'the courier sends it to the Daktronics for EV9701');
  assert.ok(!onEngine(engine(db), 'EV9701'), 'the Engine still refuses it there');
});
