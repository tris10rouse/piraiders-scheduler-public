const E = require('./_engine.js');
const { C, T, assert, clone, base } = E;
const fs = require('fs'), path = require('path');
const SCH = require('../../tools/engine_schemas.js');
const FX = path.join(SCH.COURIER_DIR, 'fixtures');
const CTX = JSON.parse(fs.readFileSync(path.join(FX, 'reports', 'context.json'), 'utf8'));
const COURIER = '6a1f0b2c-7d3e-4f5a-9b6c-1d2e3f4a5b6c';
const KEY = C.engineHexBytes(CTX.keys.secretHex);
const msgOf = c => { const dir = path.join(FX, 'reports', c), x = JSON.parse(fs.readFileSync(path.join(dir, 'expected.json'), 'utf8')); return JSON.parse(fs.readFileSync(path.join(dir, x.leaf, x.file), 'utf8')); };
const signed = (src, seq, patch) => {
  const m = clone(src); delete m.auth; m.reportSequence = seq; m.messageId = '00000000-0000-4000-8000-' + String(seq).padStart(12, '0'); Object.assign(m, patch || {});
  const s = C.engineReportSign(m, KEY, 'k2'); return { name: C.engineReportName(s), bytes: Array.from(Buffer.from(JSON.stringify(s))), seenAt: 1 };
};
const ctx = rows => ({ installationId: COURIER, mode: 'B', key: { keyId: CTX.keys.current, secret: KEY }, feedId: '', epoch: 0, published: () => false,
  serves: id => (CTX.installations[id] || {}).boards || [], journal: () => null, nowMs: Date.parse('2026-12-04T22:30:00Z'), rows: rows || [], received: '2026-12-04T16:30:00' });

T('Q-055 (D5, R12): engineIngest hands each applied button list over with its board, buttons and order; the tab row keeps only the count; a list for a board the machine doesn’t serve is set aside and handed nothing', () => {
  const bm = msgOf('04-button-map');
  const r = C.engineIngest([signed(bm, 4)], ctx());
  assert.equal(r.applied, 1);
  assert.deepEqual(r.maps, [{ installationId: COURIER, boardKey: 'BD0001', buttons: bm.buttonMap.buttons, observedAt: bm.observedAt, epoch: 1, seq: 4 }]);
  const row = r.rows.find(x => x.Kind === 'button_map'); assert.equal(row.Detail, 'buttons 2');
  assert.ok(!JSON.stringify(r.rows).includes('Opening hype'), 'no button name in the tab');
  const off = C.engineIngest([signed(bm, 5, { buttonMap: { boardKey: 'BD0002', buttons: bm.buttonMap.buttons } })], ctx());
  assert.deepEqual(off.maps, []); assert.equal(off.applied, 0);
});

const rowsOf = () => {
  const db = base();
  db['Board Buttons'] = [
    Object.assign(C.boardButtonRow({ key: 'BB0003', board: 'BD0001', label: 'Opening hype', name: 'Opening hype.mp4', driveId: 'D3' }), { 'Updated At': '2026-12-01T09:00:00' }),
    Object.assign(C.boardButtonRow({ key: 'BB0004', board: 'BD0001', label: 'Welcome still', name: 'welcome.png', driveId: 'D4' }), { 'Updated At': '2026-12-01T09:00:00' }),
    Object.assign(C.boardButtonRow({ key: 'BB0005', board: 'BD0002', label: 'Gym hype', name: 'gym.mp4', driveId: 'D5' }), { 'Updated At': '2026-12-01T09:00:00' })];
  return db;
};
let n = 0; const newKey = () => 'BB09' + String(++n).padStart(2, '0');
const map = (buttons, seq, at) => ({ installationId: COURIER, boardKey: 'BD0001', buttons, observedAt: at || '2026-12-04T16:02:11.250-06:00', epoch: 1, seq: seq || 4 });

T('Q-055 (decision M): a machine’s list renames a button and sets the file it plays; a button he edited in the app after the list was written keeps his; an older list changes nothing; nothing is removed', () => {
  const db = rowsOf(), bds = { BD0001: { 'Board Key': 'BD0001', Name: 'Stadium', School: '' } };
  const r = C.buttonMapApply(db['Board Buttons'], map([{ buttonKey: 'BB0003', buttonName: 'GBB Hype', fileName: 'WEHS Girls Basketball Hype.mp4' }, { buttonKey: 'BB0004', buttonName: 'Welcome still', fileName: 'welcome.png' }]),
    { now: '2026-12-04T16:30:00', year: '2026-2027', last: null, newKey, machine: 'BD0009', board: bds.BD0001 });
  assert.equal(r.skip, false); assert.deepEqual(r.adds, []);
  assert.deepEqual(r.patches, [{ key: 'BB0003', fields: { Label: 'GBB Hype', 'File It Plays': 'WEHS Girls Basketball Hype.mp4', 'Updated At': '2026-12-04T16:02:11' } }], 'the unchanged button is left alone');
  assert.deepEqual(r.record, { epoch: 1, seq: 4, inst: COURIER, machine: 'BD0009', at: '2026-12-04T16:30:00', changed: [{ key: 'BB0003', label: 'GBB Hype', plays: 'WEHS Girls Basketball Hype.mp4', wasLabel: 'Opening hype', wasPlays: '' }], added: [], undone: false });
  const db2 = rowsOf(); db2['Board Buttons'][0]['Updated At'] = '2026-12-04T16:05:00';
  assert.deepEqual(C.buttonMapApply(db2['Board Buttons'], map([{ buttonKey: 'BB0003', buttonName: 'GBB Hype', fileName: 'x.mp4' }]), { now: 'N', year: 'Y', newKey }).patches, []);
  const old = C.buttonMapApply(db['Board Buttons'], map([{ buttonKey: 'BB0003', buttonName: 'Old', fileName: 'old.mp4' }], 3), { now: 'N', year: 'Y', last: r.record, newKey });
  assert.equal(old.skip, true); assert.deepEqual(old.patches, []);
  const none = C.buttonMapApply(db['Board Buttons'], map([], 6), { now: 'N2', year: 'Y', last: r.record, newKey });
  assert.deepEqual([none.patches, none.adds], [[], []]); assert.equal(none.record.seq, 6); assert.deepEqual(none.record.changed, r.record.changed); assert.equal(none.record.at, r.record.at);
  const hb = rowsOf()['Board Buttons'], steady = C.buttonPlays(hb[0], bds.BD0001);
  assert.notEqual(steady, 'Opening hype.mp4'); assert.match(steady, /Opening hype\.mp4$/);
  assert.deepEqual(C.buttonMapApply(hb, map([{ buttonKey: 'BB0003', buttonName: 'Opening hype', fileName: steady }]), { now: 'N', year: 'Y', newKey, board: bds.BD0001 }).patches, []);
});

T('Q-055 (D5, decision N): a button the board doesn’t have is found by its name or the file it plays, else added: not in use, loaded this year, noted as made on the machine; another board’s key counts as unknown', () => {
  const db = rowsOf(); n = 0;
  const r = C.buttonMapApply(db['Board Buttons'], map([{ buttonKey: null, buttonName: 'welcome  STILL', fileName: 'Welcome 2.png' }, { buttonKey: null, buttonName: 'Senior night hype', fileName: 'hype-senior-night.mp4' },
    { buttonKey: 'BB0005', buttonName: 'Band walk-on', fileName: 'band.mov' }]), { now: '2026-12-04T16:30:00', year: '2026-2027', newKey, machine: 'BD0009' });
  assert.deepEqual(r.patches, [{ key: 'BB0004', fields: { Label: 'welcome  STILL', 'File It Plays': 'Welcome 2.png', 'Updated At': '2026-12-04T16:02:11' } }], 'found by its name');
  assert.deepEqual(r.adds.map(x => [x['Button Key'], x['Board Key'], x.Label, x['File It Plays'], x.Active, x['Loaded For'], x.Notes, x['Drive ID']]),
    [['BB0901', 'BD0001', 'Senior night hype', 'hype-senior-night.mp4', false, '2026-2027', 'Made on the board machine', ''], ['BB0902', 'BD0001', 'Band walk-on', 'band.mov', false, '2026-2027', 'Made on the board machine', '']]);
  assert.deepEqual(r.record.added.map(a => a.key), ['BB0901', 'BB0902']);
  const cols = require('../../schema.json').tables.find(t => t.name === 'Board Buttons').columns.map(c => c.name);
  assert.deepEqual(Object.keys(r.adds[0]).sort(), cols.slice().sort());
  const again = C.buttonMapApply(db['Board Buttons'].concat(r.adds), map([{ buttonKey: null, buttonName: 'Senior night hype', fileName: 'hype-senior-night.mp4' }], 7), { now: 'N', year: 'Y', newKey, last: r.record });
  assert.deepEqual([again.patches, again.adds], [[], []]);
});

T('Q-055 (decision M): Undo puts each changed button back and removes the ones the machine added; a button changed again since is left alone; an undone record undoes nothing', () => {
  const db = rowsOf(); n = 0;
  const r = C.buttonMapApply(db['Board Buttons'], map([{ buttonKey: 'BB0003', buttonName: 'GBB Hype', fileName: 'g.mp4' }, { buttonKey: 'BB0004', buttonName: 'Hello', fileName: 'h.png' }, { buttonKey: null, buttonName: 'New one', fileName: 'n.png' }]),
    { now: 'T', year: '2026-2027', newKey });
  r.patches.forEach(p => Object.assign(db['Board Buttons'].find(x => x['Button Key'] === p.key), p.fields)); db['Board Buttons'] = db['Board Buttons'].concat(r.adds);
  db['Board Buttons'].find(x => x['Button Key'] === 'BB0004').Label = 'Hello again';
  const u = C.buttonMapUndo(db, r.record);
  assert.deepEqual(u, { patches: [{ key: 'BB0003', fields: { Label: 'Opening hype', 'File It Plays': '' } }], dels: ['BB0901'] });
  assert.deepEqual(C.buttonMapUndo(db, Object.assign({}, r.record, { undone: true })), { patches: [], dels: [] });
  assert.equal(C.buttonMapRead('not json'), null); assert.equal(C.buttonMapRead('[1]'), null);
});

T('Q-055 (decisions N and M): the To-do makes one “Make a Daktronics button on <machine>” per new still or video the machine copied in (not one still copying), gone once ticked; a board’s button changes from a machine are one item until ticked or undone', () => {
  const db = base();
  db.Boards = (db.Boards || []).concat([C.boardRow({ key: 'BD0009', name: 'Arena laptop', kind: 'Playback machine' })]);
  const M = C.buildModel(db, { year: '2026-2027', now: '2026-10-09T10:00' });
  const machines = [{ id: COURIER, board: 'BD0009', newButtons: [
    { board: 'BD0002', fileKey: 'EF0100', version: 2, kind: 'picture', name: 'Senior Night Volleyball', fileName: 'Senior Night Volleyball.png', copied: true },
    { board: 'BD0002', fileKey: 'EF0101', version: 1, kind: 'video', name: 'Band walk-on', fileName: 'Band walk-on.mov', copied: false }] }];
  const L = C.courierButtonTodo(M, machines, '2026-10-09', db);
  assert.equal(L.length, 1);
  assert.equal(L[0].title, 'Make a Daktronics button on the Arena laptop');
  assert.equal(L[0].note, 'Name: Senior Night Volleyball · Plays: Senior Night Volleyball.png (already there)');
  assert.deepEqual(L[0].dak, { machine: 'BD0009', board: 'BD0002', name: 'Senior Night Volleyball', fileName: 'Senior Night Volleyball.png' });
  assert.match(L[0].item, /^DAKBTN-/); assert.equal(L[0].go, 'dakbtn:' + L[0].item);
  M.machines = machines;
  assert.ok(C.todoItems(M, { db }).some(x => x.item === L[0].item));
  db['To-do Log'] = (db['To-do Log'] || []).concat([{ 'School Year': '2026-2027', Item: L[0].item, 'Due Date': '2026-10-09', State: 'Done', 'Done At': '2026-10-09T10:00', Notes: '' }]);
  assert.equal(C.courierButtonTodo(M, machines, '2026-10-12', db)[0].state, 'done', 'the tick follows the item, not the day');
  const rec = { epoch: 1, seq: 4, inst: COURIER, machine: 'BD0009', at: '2026-10-09T09:30:00', changed: [{ key: 'BB0003', label: 'GBB Hype', plays: 'g.mp4', wasLabel: 'Opening hype', wasPlays: '' }], added: [{ key: 'BB0901', label: 'New one', plays: 'n.png' }], undone: false };
  M.settings[C.BUTTON_MAP_KEY + 'BD0001'] = JSON.stringify(rec);
  const B = C.courierButtonTodo(M, [], '2026-10-09', db);
  assert.equal(B.length, 1); assert.equal(B[0].title, 'Daktronics buttons changed on the Arena laptop: 1 changed, 1 new'); assert.equal(B[0].go, 'btnmap:BD0001'); assert.match(B[0].note, /^GBB Hype, New one · Undo/);
  M.settings[C.BUTTON_MAP_KEY + 'BD0001'] = JSON.stringify(Object.assign({}, rec, { undone: true }));
  assert.deepEqual(C.courierButtonTodo(M, [], '2026-10-09', db), []);
  assert.equal(C.settingOwn(C.BUTTON_MAP_KEY + 'BD0001'), true);
});

T('Q-055 bug-check: the machine’s second list wins over its own first change (a change is stamped with the list’s time, not the read’s); his later edit still wins', () => {
  const db = rowsOf(), rows = db['Board Buttons'];
  const one = C.buttonMapApply(rows, map([{ buttonKey: 'BB0003', buttonName: 'A', fileName: 'a.mp4' }], 1, '2026-12-04T10:00:00.000-06:00'), { now: '2026-12-04T10:05:00', year: 'Y', newKey });
  one.patches.forEach(p => Object.assign(rows[0], p.fields));
  assert.equal(rows[0]['Updated At'], '2026-12-04T10:00:00');
  const two = C.buttonMapApply(rows, map([{ buttonKey: 'BB0003', buttonName: 'B', fileName: 'b.mp4' }], 2, '2026-12-04T10:03:00.000-06:00'), { now: '2026-12-04T10:10:00', year: 'Y', newKey, last: one.record });
  assert.deepEqual(two.patches.map(p => p.fields.Label), ['B'], 'read at 10:10, written at 10:03: still newer than the first list');
  two.patches.forEach(p => Object.assign(rows[0], p.fields));
  rows[0]['Updated At'] = '2026-12-04T10:04:00';
  assert.deepEqual(C.buttonMapApply(rows, map([{ buttonKey: 'BB0003', buttonName: 'C', fileName: 'c.mp4' }], 3, '2026-12-04T10:03:30.000-06:00'), { now: 'N', year: 'Y', newKey, last: two.record }).patches, []);
});

