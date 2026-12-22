const E = require('./_engine.js');
const { C, T, assert, base } = E;

const model = db => C.buildModel(db, { year: '2026-2027', now: '2026-10-09T10:00' });
const withMachine = serves => {
  const db = base();
  db.Boards.push(Object.assign(C.boardRow({ key: 'BD0009', name: 'Arena laptop', kind: 'Playback machine', venue: 'Test Stadium' }), { Serves: serves }));
  return db;
};

T('Q-039 (D): a Playback machine’s Serves names scoreboards only, in the Boards order; a Board row has none; one tick on or off rewrites the cell', () => {
  assert.equal(C.boardRow({ key: 'BDX', name: 'X' }).Serves, '', 'a new row starts blank');
  const db = withMachine('BD0003; BD0001; BD0009; BD7777');
  db.Boards.find(b => b['Board Key'] === 'BD0001').Serves = 'BD0002';  // a Board's own cell means nothing
  const M = model(db);
  assert.deepEqual(M.boardByKey.BD0001.serves, [], 'a Board serves nothing');
  const names = C.boardServes(M, 'BD0009').map(k => M.boardByKey[k].name);
  assert.deepEqual(names, M.boards.filter(b => ['BD0001', 'BD0003'].indexOf(b.key) >= 0).map(b => b.name), 'scoreboards on the list, in its order; itself and a removed key dropped');
  assert.deepEqual(C.boardServes(M, 'BD0001'), [], 'asking a Board');
  assert.deepEqual(C.boardServes(M, 'NOPE'), []);
  const on = C.boardServesValue(M, 'BD0009', 'BD0002', true).split('; ');
  assert.deepEqual(on.slice().sort(), ['BD0001', 'BD0002', 'BD0003']);
  assert.equal(C.boardServesValue(M, 'BD0009', 'BD0001', false).split('; ').sort().join(), 'BD0003');
  assert.equal(C.boardServesValue(model(withMachine('')), 'BD0009', 'BD0001', false), '', 'nothing left: blank');
});

T('Q-039 (F): a paired machine silent for 2 hours is one Needs you row (from its pairing when never heard); 119 minutes, or not paired, is none', () => {
  const now = '2026-10-09T10:00';
  const rows = C.machineSilentRows([
    { id: 'a', board: 'BD0009', name: 'Arena laptop', paired: { at: '2026-10-01T08:00:00' }, heard: '2026-10-09T08:00:00' },
    { id: 'b', board: 'BD0010', name: 'Stadium PC', paired: { at: '2026-10-01T08:00:00' }, heard: '2026-10-09T08:01:00' },
    { id: 'c', board: 'BD0011', name: 'Gym laptop', paired: { at: '2026-10-09T07:30:00' }, heard: '' },
    { id: 'd', board: 'BD0012', name: 'Old one', paired: null, heard: '2026-10-01T08:00:00' }
  ], now);
  assert.deepEqual(rows.map(r => r.id), ['machine:a', 'machine:c']);
  assert.equal(rows[0].title, 'Not heard from in 2 hours: Arena laptop');
  assert.match(rows[0].sub, /^Last heard Oct 9, 8:00 AM\./);
  assert.match(rows[1].sub, /^Never heard from since it was paired Oct 9, 7:30 AM\./);
  rows.forEach(r => { assert.equal(r.ws, 'crew'); assert.equal(r.level, 'bad'); assert.equal(r.due, '2026-10-09'); });
  assert.equal(C.MACHINE_SILENT_MIN, 120);
  assert.deepEqual(C.machineSilentRows(null, now), []);
});

T('Q-039 (D, F): a machine’s last heard is the newer of the Engine’s heartbeat and the courier’s; its free space the least among its jobs’ folders; set-aside rows never count', () => {
  const row = (o) => Object.assign({ Received: '', Installation: '', 'Report Epoch': 1, 'Report Sequence': 1, Kind: '', Detail: '', Result: 'applied', 'Observed At': '' }, o);
  const rows = [
    row({ Installation: 'i1', Kind: 'heartbeat', Received: '2026-10-09T09:10:00', Detail: 'catalog 4; waiting 0', 'Report Sequence': 5 }),
    row({ Installation: 'i1', Kind: 'courier_heartbeat', Received: '2026-10-09T09:40:00', 'Report Sequence': 6, Detail: 'boards BD0001 4; jobs hype idle 0 12000000000, logos idle 1 3000000000' }),
    row({ Installation: 'i2', Kind: 'heartbeat', Received: '2026-10-09T09:50:00', Detail: 'catalog none; waiting 2' }),
    row({ Installation: 'i3', Kind: 'courier_heartbeat', Received: '2026-10-09T09:55:00', Detail: 'boards none; jobs hype idle 0 none' }),
    row({ Installation: 'i4', Kind: 'courier_heartbeat', Received: '2026-10-09T09:58:00', Detail: 'boards none; jobs none', Result: 'NOT_PUBLISHED' })
  ];
  const F = C.engineMachineFacts(rows);
  assert.deepEqual(F.i1, { heard: '2026-10-09T09:40:00', free: 3000000000 });
  assert.deepEqual(F.i2, { heard: '2026-10-09T09:50:00', free: null });
  assert.deepEqual(F.i3, { heard: '2026-10-09T09:55:00', free: null });
  assert.equal(F.i4, undefined, 'a set-aside report is not hearing from it');
});
