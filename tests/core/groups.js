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
  game(db, 'EV9721', '2026-11-03', 'Girls Soccer', 'High'); game(db, 'EV9722', '2026-11-04', 'Boys Soccer', 'High'); game(db, 'EV9723', '2026-11-05', 'Girls Soccer', 'East');
  return db;
};
const media = (M, label) => C.byEventMedia(M).find(x => x.label === label);
const item = (M, ev, label) => (C.byEventGame(M, ev).items || []).find(x => x.label === label);
const groupOf = (M, key) => C.byEventGroupOf(C.byEventTree(C.byEventGames(M, { past: true })), key);
let n = 0;
const apply = (db, plan, ev) => {
  const ch = [];
  (plan.add || []).forEach(a => { const key = 'EFX' + String(++n).padStart(3, '0'); ch.push({ table: 'Event Files', key, before: null, after: C.byEventNewRow({ key, year: '2026-2027', event: ev || '', kind: a.from.Kind, name: a.from.Name, link: a.from.Link, driveId: a.from['Drive ID'], now: NOW, from: a.from, data: a.data }) }); });
  (plan.patch || []).forEach(p => { const r = db['Event Files'].find(x => x['File Key'] === p.key); ch.push({ table: 'Event Files', key: p.key, before: Object.assign({}, r), after: Object.assign({}, r, { Data: p.Data }) }); });
  (plan.remove || []).forEach(k => { const r = db['Event Files'].find(x => x['File Key'] === k); ch.push({ table: 'Event Files', key: k, before: Object.assign({}, r), after: null }); });
  const res = save(db, ch); assert.equal(res.conflicts.length, 0, JSON.stringify(res.conflicts)); return model(db);
};

T('Q-073 part 6: a bubble of the tree is a group: a sport, a school’s sport, or a school’s boys or girls sport', () => {
  const M = model(db0());
  assert.deepEqual(groupOf(M, 'Football'), { sport: 'Football', school: '', gender: '', name: 'Football' });
  assert.deepEqual(groupOf(M, 'Soccer|High'), { sport: 'Soccer', school: 'High', gender: '', name: 'High Soccer' });
  assert.deepEqual(groupOf(M, 'Soccer|High|Girls'), { sport: 'Soccer', school: 'High', gender: 'Girls', name: 'High Girls Soccer' });
  assert.equal(groupOf(M, 'Nope'), null);
});

T('Q-073 part 6: media dropped on a sport reaches every coming game of it, games added later too; a game that has it gets nothing more', () => {
  const db = db0(); let M = model(db);
  const plan = C.byEventGroupDrop(M, groupOf(M, 'Football'), media(M, 'Walk-on.png'));
  assert.ok(plan.ok, plan.msg); assert.equal(plan.add.length, 1);
  assert.deepEqual([plan.games, plan.had], [3, 1], 'three coming Football games at the stadium; EV9701 already has it');
  M = apply(db, plan, '');
  const rule = db['Event Files'].find(r => r['File Key'] === 'EFX' + String(n).padStart(3, '0'));
  assert.equal(rule['Event Key'], ''); assert.ok(C.fileRule(rule), 'a rule row, never a sponsor’s loose ad'); assert.equal(C.eventFileRows(M, M.eventByKey.EV9704).indexOf(rule), -1, 'nothing else reads it yet');
  assert.deepEqual(item(M, 'EV9704', 'Walk-on.png').on, ['BD0010', 'BD0011'], 'the defaults on a game the rule reaches');
  assert.ok(item(M, 'EV9704', 'Walk-on.png').rule, 'it says it comes from the rule');
  assert.ok(item(M, 'EV9705', 'Walk-on.png').rule);
  assert.equal(C.byEventGame(M, 'EV9701').items.filter(x => x.label === 'Walk-on.png').length, 1, 'the game’s own copy wins; not twice');
  assert.ok(!item(M, 'EV9701', 'Walk-on.png').rule);
  assert.ok(!item(M, 'EV9706', 'Walk-on.png'), 'a past game is never changed');
  assert.ok(!item(M, 'EV9721', 'Walk-on.png'), 'Soccer is another sport');
  game(db, 'EV9730', '2027-01-15', 'Football', 'East'); M = model(db);
  assert.ok(item(M, 'EV9730', 'Walk-on.png'), 'a game added later gets it');
  assert.equal(C.byEventGames(M).find(g => g.key === 'EV9730').media, 1, 'the bubble counts it');
});

T('Q-073 part 6: a school’s boys or girls sport reaches only its games; nothing is assigned twice by a repeat or a narrower drop, nor by the save', () => {
  const db = db0(); let M = model(db);
  const g = groupOf(M, 'Soccer|High|Girls');
  M = apply(db, C.byEventGroupDrop(M, g, media(M, 'Hype')), '');
  assert.ok(item(M, 'EV9721', 'Hype')); assert.ok(!item(M, 'EV9722', 'Hype'), 'boys'); assert.ok(!item(M, 'EV9723', 'Hype'), 'East');
  const again = C.byEventGroupDrop(M, g, media(M, 'Hype'));
  assert.ok(again.already); assert.equal(again.add.length, 0); assert.equal(again.msg, 'Hype is already on every High Girls Soccer game. Nothing changed.');
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Soccer'), media(M, 'Hype')), '');
  assert.equal(C.byEventGame(M, 'EV9721').items.filter(x => x.label === 'Hype').length, 1, 'two rules covering one game: once');
  assert.ok(item(M, 'EV9723', 'Hype'), 'the broader rule reaches East');
  const inner = C.byEventGroupDrop(M, groupOf(M, 'Soccer|High'), media(M, 'Hype'));
  assert.ok(inner.already, 'a rule inside a broader one adds nothing'); assert.equal(inner.msg, 'Hype is already on every Soccer game. Nothing changed.');
  const row = db['Event Files'].filter(r => !r['Event Key'] && /piraiders\.group/.test(r.Data || ''))[0];
  const dup = Object.assign({}, row, { 'File Key': 'EFX999' });
  const res = save(db, [{ table: 'Event Files', key: 'EFX999', before: null, after: dup }]);
  assert.equal(res.conflicts.length, 1, 'the save refuses a second rule row for the same media and group');
  assert.equal(res.conflicts[0].message, 'Hype is already on every game of that group. Nothing changed.');
  const onGame = C.byEventDrop(M, 'EV9722', media(M, 'Hype'), '');
  assert.ok(onGame.already, 'a drop on a game the rule covers changes nothing: ' + onGame.msg);
});

T('Q-073 part 6: taking it off one game’s system makes that game’s own copy and leaves the rule for the others; a drop on another system does too', () => {
  const db = db0(); let M = model(db);
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Football'), media(M, 'Walk-on.png')), '');
  const x = item(M, 'EV9704', 'Walk-on.png');
  const off = C.byEventOff(M, 'EV9704', x.key, 'BD0010');
  assert.ok(off.ok, off.msg); assert.equal(off.add.length, 1); assert.equal(off.patch.length, 0);
  M = apply(db, off, 'EV9704');
  assert.deepEqual(item(M, 'EV9704', 'Walk-on.png').on, ['BD0011']); assert.ok(!item(M, 'EV9704', 'Walk-on.png').rule, 'its own copy now');
  assert.equal(C.byEventGame(M, 'EV9704').items.filter(i => i.label === 'Walk-on.png').length, 1);
  assert.deepEqual(item(M, 'EV9705', 'Walk-on.png').on, ['BD0010', 'BD0011'], 'the rule stays for the others');
  M = apply(db, C.byEventOff(M, 'EV9704', item(M, 'EV9704', 'Walk-on.png').key, 'BD0011'), 'EV9704');
  assert.deepEqual(C.byEventGame(M, 'EV9704').resting.map(i => i.label), ['Walk-on.png'], 'off its last system: it rests on that game only');
  const sw = C.byEventDrop(M, 'EV9705', media(M, 'Walk-on.png'), 'BD0012');
  assert.ok(sw.ok && !sw.already); assert.equal(sw.add.length, 1, 'the game’s own copy');
  M = apply(db, sw, 'EV9705');
  assert.deepEqual(item(M, 'EV9705', 'Walk-on.png').on, ['BD0010', 'BD0011', 'BD0012']);
});

T('Q-073 part 6: a group’s rules are listed on it; stopping one takes it off every game it reached, and the games’ own copies stay', () => {
  const db = db0(); let M = model(db);
  M = apply(db, C.byEventGroupDrop(M, groupOf(M, 'Football'), media(M, 'Walk-on.png')), '');
  M = apply(db, C.byEventOff(M, 'EV9704', item(M, 'EV9704', 'Walk-on.png').key, 'BD0010'), 'EV9704');
  const rules = C.byEventRules(M);
  assert.deepEqual(rules.map(r => [r.label, r.group.name, r.games]), [['Walk-on.png', 'Football', 1]], 'EV9701 and EV9704 have their own copies; only EV9705 has it by the rule');
  const stop = C.byEventRuleStop(M, rules[0].id);
  assert.equal(stop.remove.length, 1);
  M = apply(db, stop, '');
  assert.ok(!item(M, 'EV9705', 'Walk-on.png'), 'off the games it reached');
  assert.ok(item(M, 'EV9704', 'Walk-on.png'), 'a game’s own copy stays'); assert.ok(item(M, 'EV9701', 'Walk-on.png'));
  assert.equal(C.byEventRules(M).length, 0);
});

T('Q-073 part 6 bug-check: a blank boys-or-girls (or school) bubble beside named ones is games with none, never every game; a rule with no day of its own never reaches past games', () => {
  const db = db0(); game(db, 'EV9731', '2026-11-10', 'Soccer', 'High'); let M = model(db);
  const g = groupOf(M, 'Soccer|High|');
  assert.deepEqual([g.gender, g.name], ['(none)', 'Other High Soccer'], 'never the same name as the High Soccer rule');
  M = apply(db, C.byEventGroupDrop(M, g, media(M, 'Walk-on.png')), '');
  assert.ok(item(M, 'EV9731', 'Walk-on.png'), 'the plain Soccer game');
  assert.ok(!item(M, 'EV9721', 'Walk-on.png') && !item(M, 'EV9722', 'Walk-on.png'), 'not the girls’ or boys’ games');
  assert.ok(!C.byEventGroupDrop(M, groupOf(M, 'Soccer|High|Girls'), media(M, 'Walk-on.png')).already, 'it doesn’t cover the girls’ group');
  const db2 = db0(), r = Object.assign({}, db2['Event Files'].find(x => x['File Key'] === 'EF9708'), { 'File Key': 'EFR001', 'Event Key': '', 'Season From': '07-01', 'Added At': '2026-10-05T09:00', Data: '{"piraiders.group":{"sport":"Football"}}' });
  db2['Event Files'].push(r); const M2 = model(db2);
  assert.ok(!item(M2, 'EV9706', 'Walk-on.png') && !item(M2, 'EV9707', 'Walk-on.png'), 'past games: no');
  assert.ok(item(M2, 'EV9704', 'Walk-on.png'), 'from the day the row was added');
});
