const E = require('./_engine.js');
const { C, T, assert, clone } = E;
const fs = require('fs'), path = require('path');
const SCH = require('../../tools/engine_schemas.js');
const FX = path.join(SCH.COURIER_DIR, 'fixtures');
const CTX = JSON.parse(fs.readFileSync(path.join(FX, 'reports', 'context.json'), 'utf8'));
const NOW = Date.parse('2026-12-04T22:30:00Z');
const COURIER = '6a1f0b2c-7d3e-4f5a-9b6c-1d2e3f4a5b6c';
const KEY = C.engineHexBytes(CTX.keys.secretHex);
const serves = id => (CTX.installations[id] || {}).boards || [];
const cases = () => fs.readdirSync(path.join(FX, 'reports-1.1')).filter(c => !/\.json$/.test(c)).sort().map(c => {
  const dir = path.join(FX, 'reports-1.1', c), x = JSON.parse(fs.readFileSync(path.join(dir, 'expected.json'), 'utf8'));
  return { name: c, x, bytes: Array.from(fs.readFileSync(path.join(dir, x.leaf, x.file))) };
});
const ctxFor = (leaf, rows) => {
  const inst = CTX.installations[leaf] || {}, eng = CTX.installations['2b3c4d5e-6f70-4182-a3b4-c5d6e7f8a9b0'];
  return { installationId: leaf, mode: 'B', key: { keyId: CTX.keys.current, secret: KEY }, feedId: inst.feedId || eng.feedId, epoch: inst.epoch || eng.epoch,
    published: () => false, serves, journal: () => null, nowMs: NOW, rows: rows || [], received: '2026-12-04T16:30:00' };
};
const check1 = () => JSON.parse(Buffer.from(cases().find(c => /^01-/.test(c.name)).bytes).toString('utf8'));
const signed = (seq, bc, at) => {
  const m = check1(); delete m.auth; m.reportSequence = seq; m.messageId = '00000000-0000-4000-8000-' + String(seq).padStart(12, '0');
  if (bc) m.buttonCheck = Object.assign({}, m.buttonCheck, bc); if (at) m.observedAt = at;
  const s = C.engineReportSign(m, KEY, 'k2'); return { name: C.engineReportName(s), bytes: Array.from(Buffer.from(JSON.stringify(s))), seenAt: 1 };
};

T('Q-057 (contract 1.1, R1): Core’s hand-written check agrees with the vendored Ajv (report-3.schema.json) on every 1.1 case and 400 mutations of them', () => {
  const docs = [];
  cases().forEach(c => { try { docs.push(JSON.parse(Buffer.from(c.bytes).toString('utf8'))); } catch (e) { /* none today */ } });
  const base = docs.filter(d => d.contractVersion === C.ENGINE_REPORT_3 && !SCH.check('report-3', d).length);
  assert.ok(base.length >= 8, 'the version 3 cases that fit the schema: ' + base.length);
  const vals = [null, 0, -1, 1.5, 100, 101, '', 'BD0001', 'BD1', 'BB0003', 'BB1', 'bb0003', 'Senior Night', ['BB0003'], ['BB0003', 'BB0003'], ['x'], [], {}, true,
    'button_check', 'button_map', 'courier_heartbeat', 'piraiders-engine-report/2', 'piraiders-engine-report/3'];
  let seed = 57; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const muts = [];
  for (let i = 0; i < 400; i++) {
    const d = clone(base[rnd(base.length)]), holders = [d, d.buttonCheck, d.buttonCheck], o = holders[rnd(holders.length)], ks = Object.keys(o), k = ks[rnd(ks.length)];
    if (rnd(6) === 0) delete o[k]; else o[k] = clone(vals[rnd(vals.length)]);
    if (rnd(8) === 0) d.courier = { paused: false, boards: [], jobs: [] };
    muts.push(d);
  }
  let valid = 0;
  docs.concat(muts).forEach(d => {
    const want = SCH.check('report-3', d).length === 0, mine = d && d.contractVersion === C.ENGINE_REPORT_3 && C.engineReportShape(d) === '';
    assert.equal(mine, want, JSON.stringify(d).slice(0, 400) + ' → ' + C.engineReportShape(d)); if (mine) valid++;
  });
  assert.ok(valid >= 10 && valid < docs.length + 400 - 100, 'a fair mix: ' + valid);
});

T('Q-057 (report-3.md, the courier’s 1.1 fixtures): every case gives its result for a 1.1 reader: button_check applied, B1 SCHEMA_INVALID, B2 NOT_PUBLISHED, an unknown key counted, a heartbeat in version 3 and a check in version 2 refused, 16,384 bytes, the wrong mac', () => {
  const list = cases(); assert.equal(list.length, 18, 'every case in docs/engine/courier/fixtures/reports-1.1');
  list.forEach(c => {
    const r = C.engineReportCheck({ name: c.x.file, bytes: c.bytes, seenAt: NOW - 3600000 }, ctxFor(c.x.leaf));
    assert.equal(r.result, c.x.result, c.name + ': ' + c.x.why);
  });
  const dir = path.join(FX, 'reports'), c16 = fs.readdirSync(dir).find(n => /^16-/.test(n)), x = JSON.parse(fs.readFileSync(path.join(dir, c16, 'expected.json'), 'utf8'));
  const r16 = C.engineReportCheck({ name: x.file, bytes: Array.from(fs.readFileSync(path.join(dir, c16, x.leaf, x.file))), seenAt: NOW - 3600000 }, ctxFor(x.leaf));
  assert.equal(r16.result, 'SCHEMA_INVALID');
  const b1 = list.find(c => /^06-/.test(c.name));
  assert.ok(C.engineReportCheck({ name: b1.x.file, bytes: b1.bytes, seenAt: NOW - 60000 }, ctxFor(b1.x.leaf)).wait);
});

T('Q-057 (R12 1.1, E5): a button check’s row has its board in Board Key and its counts and keys in Detail (never a name); one row per machine and board, the newer replaces the older and an older one read late is not recorded', () => {
  const ctx = Object.assign(ctxFor(COURIER), { rows: [] });
  let r = C.engineIngest([signed(201)], ctx);
  assert.equal(r.applied, 1);
  const row = r.rows[0];
  assert.equal(row.Kind, 'button_check'); assert.equal(row['Board Key'], 'BD0001');
  assert.equal(row.Detail, 'buttons 2; missing 1; unchecked 0; keys BB0003');
  assert.equal(C.engineReportPin(row), 'bc:' + COURIER + ':BD0001');
  r = C.engineIngest([signed(203, { missingCount: 0, missing: [] }), signed(202, { missingCount: 2, missing: ['BB0001', 'BB0003'] })], Object.assign({}, ctx, { rows: r.rows }));
  const mine = r.rows.filter(x => x.Kind === 'button_check');
  assert.equal(mine.length, 1, 'one row for the board'); assert.equal(+mine[0]['Report Sequence'], 203); assert.equal(mine[0].Detail, 'buttons 2; missing 0; unchecked 0; keys none');
  const st = C.engineCourierStatus(r.rows).buttonChecks;
  assert.deepEqual(st[COURIER].BD0001, { buttons: 2, missing: 0, unchecked: 0, keys: [], at: '2026-12-04T16:30:00', observedAt: mine[0]['Observed At'] });
  const filler = Array.from({ length: 30 }, (_, i) => Object.assign({}, mine[0], { Kind: 'prepared', Result: 'STALE', 'Bytes SHA-256': 'f' + i }));
  assert.ok(C.engineReportTrim(filler.concat(mine), 5).some(x => x.Kind === 'button_check'));
});

const healthDb = () => {
  const db = E.base();
  db['Board Buttons'].push(C.boardButtonRow({ key: 'BB0003', board: 'BD0001', label: 'Touchdown', name: 'TD.mp4' }), C.boardButtonRow({ key: 'BB0004', board: 'BD0002', label: 'Other board', name: 'x.png' }));
  return db;
};
T('Q-057 (decision J): Health check per machine and board: logos n of n (home teams too) copied at the listed version, colours only where its colours job is on, the last button check', () => {
  const st = { boards: { BD0001: { versions: { SC0001: { version: 2 }, SC0002: { version: 1 }, SC0003: { version: 1 }, 'BD0001-COLOURS': { version: 3 } }, logos: ['SC0001', 'SC0002', 'SC0003'], colours: { version: 3 } },
    BD0002: { versions: {} } } };
  const copied = { BD0001: { SC0001: { version: 2, got: 1 }, SC0002: { version: 1, got: 1 }, SC0003: { version: 1, got: 1 }, 'BD0001-COLOURS': { version: 3, got: 3 } } };
  const status = { couriers: { M1: { jobs: { school_colours: { state: 'ok' } } }, M2: { jobs: { school_colours: { state: 'off' } } } },
    buttonChecks: { M1: { BD0001: { buttons: 4, missing: 2, unchecked: 1, keys: ['BB0003', 'BB9999'], at: '2026-12-04T16:30:00' } } } };
  const h = C.courierHealth('M1', ['BD0001', 'BD0002'], st, copied, status);
  assert.deepEqual(h[0], { board: 'BD0001', logos: { have: 2, of: 3 }, colours: { got: true }, check: { buttons: 4, missing: 2, unchecked: 1, keys: ['BB0003', 'BB9999'], at: '2026-12-04T16:30:00' } });
  assert.deepEqual(h[1], { board: 'BD0002', logos: null, colours: null, check: null }, 'no list with logos yet: nothing counted');
  assert.equal(C.courierHealth('M2', ['BD0001'], st, copied, status)[0].colours, null, 'its colours job is off: not shown');
  assert.equal(C.courierHealth('M3', ['BD0001'], st, copied, status)[0].colours, null, 'no heartbeat yet: not shown');
  const M = E.model(healthDb());
  assert.deepEqual(C.buttonCheckNames(M, 'BD0001', h[0].check), { names: ['Touchdown'], made: 1 }, 'BB9999 is a button made on the machine');
  assert.deepEqual(C.buttonCheckNames(M, 'BD0001', { missing: 3, keys: ['BB0004'] }), { names: [], made: 3 }, 'another board’s key is not this board’s button');
  assert.deepEqual(C.buttonCheckNames(M, 'BD0001', null), { names: [], made: 0 });
  assert.deepEqual(C.courierHealthSum([{ health: h }, { health: [{ board: 'BD0003', logos: { have: 3, of: 3 }, colours: { got: false }, check: null }] }, {}]), { buttons: 2, logos: 1, colours: 1, unchecked: 1, known: 2 });
  assert.deepEqual(C.courierHealthSum(null), { buttons: 0, logos: 0, colours: 0, unchecked: 0, known: 0 });
});

T('Q-057 bug-check: no word from any machine is never “All there” (known counts the boards that sent anything); an older button check read late is not recorded at all, even with no check row of its board yet (report-3.md R12)', () => {
  assert.equal(C.courierHealthSum([{ health: [{ board: 'BD0001', logos: null, colours: null, check: null }] }, {}]).known, 0);
  assert.equal(C.courierHealthSum([{ health: [{ board: 'BD0001', logos: { have: 2, of: 2 }, colours: null, check: null }] }]).known, 1);
  const ctx = ctxFor(COURIER), hb = JSON.parse(Buffer.from(cases().find(c => /^15-/.test(c.name)).bytes).toString('utf8'));
  delete hb.auth; hb.reportSequence = 301; hb.messageId = '00000000-0000-4000-8000-000000000301';
  const s = C.engineReportSign(hb, KEY, 'k2'), f = { name: C.engineReportName(s), bytes: Array.from(Buffer.from(JSON.stringify(s))), seenAt: 1 };
  const r = C.engineIngest([f, signed(300)], ctx);
  assert.deepEqual(r.results.map(x => x[1]), ['applied', 'ignored']);
  assert.equal(r.rows.filter(x => x.Kind === 'button_check').length, 0);
});
