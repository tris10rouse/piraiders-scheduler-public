'use strict';
// Contract 8.2, Which PC a code is for: From Engine › paired.json.
const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const { C, base } = require('./core/_engine.js'), { world } = require('./core/_server.js'), { clone } = require('./core/_shared.js');
const row = (key, name, kind) => C.boardRow({ key, name, kind, venue:'Test Stadium' });
function setup() {
  const db0 = base(); db0.Boards = [row('BD0001', 'Video board', 'Board'), row('BD0010', 'Daktronics', 'Daktronics Playback'), row('BD0020', 'Stadium NDI', 'NDI Playback Engine'), row('BD0021', 'Test PC', 'NDI Playback Engine')];
  const w = world({ drive:true, seed:db => { ['Boards', 'Board Buttons', 'Events', 'Event Files'].forEach(t => { db[t] = db0[t]; }); } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  [['Event Feed Folder ID', ex.id], [C.DRIVE_MAIN_KEY, pi.id]].forEach(([k, v]) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); });
  const file = () => Object.values(w.items).find(x => x.name === 'paired.json' && !x.isTrashed());
  return { w, file, doc:() => JSON.parse(file().text), pair:board => clone(w.gas.apiMachinePair({ board })) };
}
const bytes = secret => Buffer.from(C.engineBase32Bytes(secret));
const check = (r, id = r.id) => crypto.createHmac('sha256', bytes(r.secret)).update('piraiders-paired/1:' + id + ':' + r.keyId).digest('hex');

test('each pairing is in paired.json by name, and only its own code makes its check', () => {
  const { w, file, doc, pair } = setup(); w.gas.feedBoardsRun_(); assert.equal(file(), undefined, 'nothing paired: no file');
  const b = pair('BD0021'), a = pair('BD0020');
  assert.deepEqual(doc(), { contractVersion:'piraiders-paired/1', systems:[{ installationId:a.id, boardKey:'BD0020', name:'Stadium NDI', kind:'NDI Playback Engine', keyId:'k1', check:check(a) }, { installationId:b.id, boardKey:'BD0021', name:'Test PC', kind:'NDI Playback Engine', keyId:'k1', check:check(b) }] });
  assert.equal(w.where(file()), 'PiRaiders › PiRaiders Broadcast Exchange › From Engine');
  assert.notEqual(check(a, b.id), doc().systems[1].check);
  for (const r of [a, b]) { assert.ok(!file().text.includes(bytes(r.secret).toString('hex'))); assert.ok(!file().text.includes(r.secret.replace(/ /g, ''))); }
  const again = pair('BD0020'); assert.equal(again.id, a.id); assert.deepEqual([doc().systems[0].keyId, doc().systems[0].check], ['k2', check(again)]);
  assert.equal(w.errors.length, 0, w.errors.join('\n'));
});
test('a timed run writes it for machines paired before, after a rename and when it was lost, and otherwise leaves Drive alone', () => {
  const { w, file, doc, pair } = setup(), a = pair('BD0020');
  file().setTrashed(true); delete w.props.PR_FEED_PAIRED; w.gas.feedBoardsRun_(); assert.equal(doc().systems[0].check, check(a));
  const b = w.row('Boards', 'BD0020'); w.save({ table:'Boards', key:'BD0020', before:b, after:{ ...b, Name:'Rocket' } }); w.gas.feedBoardsRun_(); assert.equal(doc().systems[0].name, 'Rocket');
  const f = file(); let writes = 0; const set = f.setContent; f.setContent = t => { writes++; return set(t); }; w.gas.feedBoardsRun_(); assert.equal(writes, 0);
});
test('a Drive that refuses the file doesn’t undo the pairing', () => {
  const { w, file, pair } = setup(), a = pair('BD0020'); file().setContent = () => { throw new Error('Service error: Drive'); };
  const again = pair('BD0020'); assert.deepEqual([again.id, again.keyId], [a.id, 'k2']); assert.match(w.errors.join(), /waits for the next run/);
});
test('a row with no name, a bad id or a bad key is left out, and a name is one plain line', () => {
  const id = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c50', ok = { installationId:id, boardKey:'BD0020', name:' A\nB ', kind:'X', keyId:'k1', hex:'ab'.repeat(32) };
  assert.deepEqual(C.enginePairedDoc([ok, { ...ok, name:'' }, { ...ok, installationId:'x' }, { ...ok, keyId:'1' }, { ...ok, hex:'' }]).systems.map(s => s.name), ['A B']);
});
