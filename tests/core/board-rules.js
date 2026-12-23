const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const NOW = '2026-10-09T10:00';
const save = (db, changes) => C.applyChanges(db, changes, { now: NOW, user: 'test', year: '2026-2027' });
const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });
const game = (db, key, date, type, home) => {
  const r = Object.assign({}, db.Events.find(x => x['Event Key'] === 'EV9704'), { 'Event Key': key, 'Event Date': date, 'Event Type': type, 'Home School': home, 'Event Name': home + ' ' + type + ' ' + key });
  db.Events.push(r); return r;
};
const db0 = () => {
  const db = base();
  db.Boards.push(sys('BD0010', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium', 'BD0001'), sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', '', 'BD0001; BD0090'), sys('BD0090', 'Engine only', 'Board', 'Test Stadium'),
    sys('BD0012', 'Switcher', 'Switcher', 'Test Stadium'));
  game(db, 'EV9721', '2026-11-03', 'Girls Soccer', 'High'); game(db, 'EV9722', '2026-11-04', 'Boys Soccer', 'High');
  return db;
};
const media = (M, label) => C.byEventMedia(M).find(x => x.label === label);
const groupOf = (M, key) => C.byEventGroupOf(C.byEventTree(C.byEventGames(M, { past: true })), key);
let n = 0;
const apply = (db, plan) => {
  assert.ok(plan.ok, plan.msg);
  const ch = (plan.add || []).map(a => { const key = 'EFY' + String(++n).padStart(3, '0'); return { table: 'Event Files', key, before: null, after: C.byEventNewRow({ key, year: '2026-2027', event: '', kind: a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: NOW, from: a.from, data: a.data }) }; });
  const res = save(db, ch); assert.equal(res.conflicts.length, 0, JSON.stringify(res.conflicts)); return model(db);
};

T('Q-073 last part: a game’s Board section lists the media its group rules put on it, with the group and the playback systems', () => {
  const db = db0(); let M = model(db);
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9704), [], 'no rule yet');
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Football'), media(M, 'Walk-on.png')));
  const got = C.boardRuleMedia(M, M.eventByKey.EV9704);
  assert.equal(got.length, 1);
  assert.equal(got[0].label, 'Walk-on.png'); assert.equal(got[0].group, 'Football');
  assert.deepEqual(got[0].on, ['Stadium Daktronics', 'Stadium Engine'], 'the defaults by kind, by name');
  assert.ok(/^rule:/.test(got[0].key));
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9701), [], 'a game that has it itself: its own copy wins, nothing from the rule');
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9721), [], 'another sport');
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9706), [], 'a past game is never changed');
  assert.equal(C.boardWork(M, M.eventByKey.EV9704).buttons.filter(b => b.label === 'Walk-on.png').length, 0, 'the rule is no card of the game’s own: nothing to tick Loaded');
});

T('Q-073 last part: two rules reaching one game show once; a girls-only rule stays off the boys’ game', () => {
  const db = db0(); let M = model(db);
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Soccer|Girls'), media(M, 'Hype')));
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Soccer'), media(M, 'Hype')));
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9721).map(r => r.label), ['Hype'], 'once');
  assert.deepEqual(C.boardRuleMedia(M, M.eventByKey.EV9722).map(r => [r.label, r.group]), [['Hype', 'Soccer']], 'the boys’ game by the sport’s rule');
  assert.deepEqual(C.boardRuleMedia(null, null), []);
});
