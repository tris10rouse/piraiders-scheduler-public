const S = require('./_shared.js');
const { T, assert, C, demo, clone, NOW } = S;
const setS = (db, k, v) => { db.Settings = (db.Settings || []).filter(r => r.Setting !== k).concat([{ Setting: k, Value: v, Notes: '' }]); return db; };

T('Q-026: the monthly backup is due on the 1st overnight, once a month, unless switched off', () => {
  const K = C.MONTHLY_BACKUP_KEYS, due = (S0, now) => C.monthlyBackupDue(S0, now);
  assert.equal(due({}, '2026-12-01T02:00'), true, 'on by default, 2 AM on the 1st');
  assert.equal(due({}, '2026-12-01T00:30'), false, 'not before 1 AM');
  assert.equal(due({}, '2026-12-01T06:00'), false, 'not after 5 AM');
  assert.equal(due({}, '2026-12-01T05:59'), true, 'the 5 AM hour still counts');
  assert.equal(due({ [K.last]: '2026-12-01T01:05|PiRaiders data' }, '2026-12-01T02:00'), false, 'once a month');
  assert.equal(due({ [K.last]: '2026-11-01T01:05|PiRaiders data' }, '2026-12-02T03:00'), true, 'a missed night: the next night makes it');
  assert.equal(due({ [K.on]: 'FALSE' }, '2026-12-01T02:00'), false, 'switched off');
  const o = C.monthlyBackupOptions({ [K.last]: '2026-12-01T01:05|PiRaiders data 2026-2027 (monthly backup)', [K.files]: 'A, B,,C', [K.problem]: '2026-11-01|your Drive is full' });
  assert.deepStrictEqual([o.on, o.last, o.files, o.problem], [true, { at: '2026-12-01T01:05', name: 'PiRaiders data 2026-2027 (monthly backup)', shared: false }, ['A', 'B', 'C'], { day: '2026-11-01', why: 'your Drive is full' }]);
  assert.deepStrictEqual(C.monthlyBackupOptions({ [K.last]: '2026-12-01T01:05|PiRaiders data 2026-2027 (monthly backup)|shared' }).last, { at: '2026-12-01T01:05', name: 'PiRaiders data 2026-2027 (monthly backup)', shared: true }, 'its folder is shared');
  assert.match(C.dataFileName({}, '2026-2027', '2026-12-01T01:05', false, true), /^PiRaiders data 2026-2027 2026-12-01 0105 \(monthly backup\)$/);
  assert.ok(C.settingOwn(K.last) && C.settingOwn(K.files) && C.settingOwn(K.problem) && !C.settingOwn(K.on), 'its bookkeeping stays in this workbook; the switch travels');
});

T('Q-026: the newest 12 are kept; older ones go to the trash', () => {
  const ids = Array.from({ length: 12 }, (_, i) => 'F' + (12 - i));
  const k = C.monthlyBackupKeep(ids, 'F13');
  assert.deepStrictEqual([k.files.length, k.files[0], k.files[11], k.trash], [12, 'F13', 'F2', ['F1']]);
  assert.deepStrictEqual(C.monthlyBackupKeep([], 'X'), { files: ['X'], trash: [] });
  assert.deepStrictEqual(C.monthlyBackupKeep(['X', 'Y'], 'X').files, ['X', 'Y'], 'never twice');
});

T('Q-026: Back up your data never shows on the To-do; a failed monthly backup does, until the next one works', () => {
  const K = C.MONTHLY_BACKUP_KEYS, db = clone(demo);
  const items = (d, now) => C.todoItems(C.buildModel(d, { now: now || NOW }), {});
  assert.equal(items(db).filter(x => /^BACKUP/.test(x.item)).length, 0, 'no Back up your data');
  assert.equal(items(db, '2026-12-01T11:20').filter(x => /^BACKUP/.test(x.item)).length, 0, 'not on the 1st either');
  setS(db, K.problem, '2026-10-01|your Drive is full');
  const f = items(db).filter(x => /^BACKUPFAIL-/.test(x.item));
  assert.equal(f.length, 1); assert.equal(f[0].title, 'Monthly backup didn’t run on Oct 1: your Drive is full'); assert.equal(f[0].go, 'backup'); assert.equal(f[0].due, '2026-10-01');
  assert.equal(C.todoWs(f[0]), 'crew');
  setS(db, K.on, 'FALSE'); assert.equal(items(db).filter(x => /^BACKUP/.test(x.item)).length, 0, 'switched off: no line');
  setS(db, K.on, ''); setS(db, K.problem, ''); assert.equal(items(db).filter(x => /^BACKUP/.test(x.item)).length, 0, 'the next one worked: gone');
});
