const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;

const grp = JSON.stringify({ 'piraiders.group': { sport: 'Lacrosse', school: '', gender: '', from: '2026-10-01' } });
const db0 = () => {
  const db = base();
  db['Event Files'].push(
    fileRow('EFS01', '', 'Crowd 1.png'), fileRow('EFS02', '', 'Crowd 2.png'), fileRow('EFS03', '', 'Crowd 3.png'),
    fileRow('EFS04', 'EV9704', 'Crowd 1.png', { Button: 'Crowd 1.png', 'Drive ID': 'DRV_EFS01_xxxxxx' }),
    fileRow('EFS05', 'EV9707', 'Crowd 1.png', { Button: 'Crowd 1.png', 'Drive ID': 'DRV_EFS01_xxxxxx' }),
    fileRow('EFS06', 'EV9705', 'Crowd 2.png', { Button: 'Crowd 2.png', 'Drive ID': 'DRV_EFS02_xxxxxx', Data: JSON.stringify({ 'piraiders.plays': ['BD0001'] }) }),
    fileRow('EFS07', '', 'Crowd 3.png', { Button: 'Crowd 3.png', 'Drive ID': 'DRV_EFS03_xxxxxx', 'Season From': '07-01', Data: grp }));
  return db;
};
let n = 0;
const save = (db, P) => {
  P.patches.forEach(p => { const r = db['Event Files'].find(e => e['File Key'] === p.key); r.Button = p.Button; r.Data = p.Data; });
  (P.add || []).forEach(a => db['Event Files'].push(C.slideshowNewRow(a, { key: 'EFN' + (++n), year: '2026-2027', now: '2026-10-09T10:00' })));
  db['Event Files'] = db['Event Files'].filter(r => (P.remove || []).indexOf(r['File Key']) < 0);
};
const on = (db, ev) => { const M = model(db), b = C.boardWork(M, M.eventByKey[ev]).buttons.find(x => x.label === 'Crowd shots'); return b ? b.files.map(f => f.name).sort() : []; };
const own = (db, ev) => db['Event Files'].filter(r => r['Event Key'] === ev && /^Crowd/.test(r.Name)).map(r => r.Name + '=' + r.Button).sort();
const rule = db => db['Event Files'].filter(r => !r['Event Key'] && /Lacrosse/.test(r.Data || '')).map(r => r.Name + '=' + r.Button).sort();

T('Q-157: Make a slideshow… puts every picture on each coming game and group rule that has any of them; a played game is left as it was', () => {
  const db = db0(), P = C.slideshowMake(model(db), ['EFS01', 'EFS02', 'EFS03'], 'Crowd shots');
  assert.ok(P.ok, P.msg);
  assert.deepEqual([P.n, P.games, P.add.length], [3, 2, 6], 'two games and the rule get what they lack');
  save(db, P);
  assert.deepEqual(on(db, 'EV9704'), ['Crowd 1.png', 'Crowd 2.png', 'Crowd 3.png']);
  assert.deepEqual(on(db, 'EV9705'), ['Crowd 1.png', 'Crowd 2.png', 'Crowd 3.png']);
  assert.deepEqual(own(db, 'EV9707'), ['Crowd 1.png=Crowd shots'], 'the played game gets no picture');
  assert.deepEqual(rule(db), ['Crowd 1.png=Crowd shots', 'Crowd 2.png=Crowd shots', 'Crowd 3.png=Crowd shots'], 'the group rule gets them too');
  const added = db['Event Files'].filter(r => /^EFN/.test(r['File Key']));
  assert.ok(added.every(r => r.Kind === 'Board' && JSON.parse(r.Data)['piraiders.slideshowVia'] === true && JSON.parse(r.Data)['piraiders.slideshow'] === 'Crowd shots'));
  const r705 = added.filter(r => r['Event Key'] === 'EV9705');
  assert.ok(r705.every(r => JSON.stringify(JSON.parse(r.Data)['piraiders.plays']) === '["BD0001"]'), 'a new picture plays where the slideshow plays on that game');
  const rr = added.filter(r => !r['Event Key']);
  assert.ok(rr.length === 2 && rr.every(r => r['Season From'] === '07-01' && C.byEventRuleGroup(r).sport === 'Lacrosse'), 'rule rows stay rule rows');
  assert.deepEqual(C.slideshowSpread(model(db), 'Crowd shots', []).add, [], 'nothing left to put on');
  const x = C.byEventMedia(model(db)).find(e => e.id === 'ss:crowd shots');
  assert.equal(x.n, 3);
});

T('Q-157: Add puts the new picture on every coming game and rule the slideshow is on', () => {
  const db = db0(); save(db, C.slideshowMake(model(db), ['EFS01', 'EFS02'], 'Crowd shots'));
  assert.deepEqual(on(db, 'EV9704'), ['Crowd 1.png', 'Crowd 2.png']);
  db['Event Files'].push(fileRow('EFS08', '', 'Crowd 4.png'));
  const A = C.slideshowAdd(model(db), 'ss:crowd shots', ['EFS08', 'EFS03']);
  assert.ok(A.ok, A.msg);
  save(db, A);
  ['EV9704', 'EV9705'].forEach(ev => assert.deepEqual(on(db, ev), ['Crowd 1.png', 'Crowd 2.png', 'Crowd 3.png', 'Crowd 4.png'], ev));
  assert.deepEqual(rule(db), ['Crowd 1.png=Crowd shots', 'Crowd 2.png=Crowd shots', 'Crowd 3.png=Crowd shots', 'Crowd 4.png=Crowd shots']);
  assert.deepEqual(own(db, 'EV9707'), ['Crowd 1.png=Crowd shots']);
  assert.deepEqual([A.n, A.games], [4, 2]);
});

T('Q-157: × takes the picture off the coming games it reached through the slideshow and leaves it on its own where he had put it', () => {
  const db = db0(); save(db, C.slideshowMake(model(db), ['EFS01', 'EFS02', 'EFS03'], 'Crowd shots'));
  db['Event Files'].push(fileRow('EFS09', 'EV9707', 'Crowd 2.png', { Button: 'Crowd shots', 'Drive ID': 'DRV_EFS02_xxxxxx', Data: JSON.stringify({ 'piraiders.slideshow': 'Crowd shots', 'piraiders.slideshowWas': '', 'piraiders.slideshowVia': true }) }));
  const O = C.slideshowOut(model(db), 'ss:crowd shots', 'id:DRV_EFS02_xxxxxx');
  assert.ok(O.ok, O.msg);
  assert.deepEqual([O.remove.length, O.games], [2, 1], 'off EV9704 and the rule');
  save(db, O);
  assert.deepEqual(on(db, 'EV9704'), ['Crowd 1.png', 'Crowd 3.png']);
  assert.deepEqual(own(db, 'EV9705').filter(s => /Crowd 2/.test(s)), ['Crowd 2.png=Crowd 2.png'], 'his own copy stays as its own item');
  assert.deepEqual(own(db, 'EV9707').filter(s => /Crowd 2/.test(s)), ['Crowd 2.png='], 'a played game keeps it');
  assert.deepEqual(rule(db), ['Crowd 1.png=Crowd shots', 'Crowd 3.png=Crowd shots']);
  assert.ok(db['Event Files'].some(r => r['File Key'] === 'EFS02' && r.Button === '' && !r.Data), 'the Library copy is its own item again');
  const O1 = C.slideshowOut(model(db), 'ss:crowd shots', 'id:DRV_EFS01_xxxxxx');
  save(db, O1);
  assert.deepEqual(own(db, 'EV9704').filter(s => /Crowd 1/.test(s)), ['Crowd 1.png=Crowd 1.png'], 'put there before: stays');
  assert.deepEqual(own(db, 'EV9705').filter(s => /Crowd 1/.test(s)), [], 'reached only through the slideshow: off');
  assert.equal(O1.games, 1);
});

T('Q-157: a drop of the slideshow marks its copies as reached through it, so × takes them off again', () => {
  const db = db0(); save(db, C.slideshowMake(model(db), ['EFS01', 'EFS02', 'EFS03'], 'Crowd shots'));
  const M = model(db), x = C.byEventMedia(M).find(e => e.id === 'ss:crowd shots'), D = C.byEventDrop(M, 'EV9701', x, '');
  assert.ok(D.ok, D.msg);
  assert.ok(D.add.length === 3 && D.add.every(a => JSON.parse(a.data)['piraiders.slideshowVia'] === true));
});

T('Q-157 review (#44): Help on Library › Media › Slideshows says Make and Add reach every coming game it is on, × leaves his own, played games never change (fails on the PR’s first version)', () => {
  const fs = require('fs'), path = require('path'), vm = require('vm'), box = { HELP_TEXT: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'view-help-text.js'), 'utf8'), box);
  const s = box.HELP_TEXT['e-library'].parts.find(x => x[0] === 'Slideshows')[1];
  assert.match(s, /Make it: every coming game \(and every sport, school or venue group\) with any of the pictures gets all of them/);
  assert.match(s, /Add the ticked pictures: they go on each coming game and group the slideshow is on/);
  assert.match(s, /comes off the coming games it reached only through the slideshow, and stays, as its own item, on the games where you had put it yourself/);
  assert.match(s, /Games already played never change/);
  assert.doesNotMatch(s, /its own row again|on every game the pictures are on they play/);
});
