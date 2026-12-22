const S = require('./_shared.js');
const { T, assert, C, demo, clone, NOW } = S;

const setS = (db, k, v) => { const r = db.Settings.find(x => x.Setting === k); if (r) r.Value = v; else db.Settings.push({ Setting: k, Value: v }); };
const delS = (db, k) => { db.Settings = db.Settings.filter(x => x.Setting !== k); };
const model = (db, now) => C.buildModel(db, { now: now || NOW });
const row = (g, id) => g.rows.find(r => r.id === id);

T('Setup guide: every row comes from the data, by workspace', () => {
  const db = clone(demo), g = C.setupGuide(model(db));
  assert.deepEqual(g.groups.map(x => x[0]), ['General', 'Crews', 'Independent', 'Hiring']);
  assert.ok(g.rows.length >= 18, 'about 20 things');
  g.rows.forEach(r => { assert.ok(r.id && r.label && r.go && r.detail, r.id + ' has its words and its place'); assert.ok(['set', 'own', 'todo', 'notused'].indexOf(r.state) >= 0); });
  assert.equal(new Set(g.rows.map(r => r.id)).size, g.rows.length, 'ids are unique');
  assert.equal(g.of, g.rows.length); assert.equal(g.set, g.of - g.todo.length);
  assert.ok(!/\d{3}[-. ]\d{3}[-. ]\d{4}|@/.test(JSON.stringify(g)), 'no phone or email');
});

T('Setup guide: a thing not set turns amber with its own word, and Set once it is', () => {
  const db = clone(demo); setS(db, 'Weekly Email', 'FALSE'); setS(db, 'Crew Templates Reviewed', '');
  delS(db, 'First Day of Classes: 2026-2027'); db['Schedule Links'] = [];
  let g = C.setupGuide(model(db));
  assert.equal(row(g, 'weekly').state, 'todo'); assert.equal(row(g, 'weekly').word, 'Off');
  assert.equal(row(g, 'crew').word, 'Not looked over');
  assert.match(row(g, 'crew').detail, /press These are right\.$/, 'a whole sentence that names the button (bug-check)');
  assert.equal(row(g, 'calendar').word, 'Not set'); assert.equal(row(g, 'links').word, 'None yet');
  assert.equal(g.first.id, g.todo[0].id); assert.equal(g.todo[0].id, 'calendar', 'the first one not set, in page order');
  setS(db, 'Weekly Email', 'TRUE'); setS(db, 'First Day of Classes: 2026-2027', '2026-08-12'); setS(db, 'Last Day of Classes: 2026-2027', '2027-05-21');
  g = C.setupGuide(model(db));
  assert.equal(row(g, 'weekly').state, 'set'); assert.equal(row(g, 'weekly').word, 'Set');
  assert.equal(row(g, 'calendar').detail, 'Aug 12, 2026 – May 21, 2027');
});

T('Setup guide: hiring forms count what is built; the usual rooms are the app’s own (fine)', () => {
  const db = clone(demo); db.Forms = (db.Forms || []).filter(f => !/^(Hiring Application|Interview Sign-up|Reference Check|Offer Reply)$/.test(f['Form Group']));
  db.Forms.push({ 'School Year': '2026-2027', 'Form Group': 'Hiring Application', 'Form ID': 'f1' }, { 'School Year': '2025-2026', 'Form Group': 'Offer Reply', 'Form ID': 'f0' });
  delS(db, 'Hiring Rooms');
  const g = C.setupGuide(model(db));
  assert.equal(row(g, 'hforms').word, '1 of 4 built', 'last year’s form doesn’t count');
  assert.match(row(g, 'hforms').detail, /Interview Sign-up, Reference Check, Offer Reply aren’t built/);
  assert.equal(row(g, 'rooms').state, 'own'); assert.equal(row(g, 'rooms').word, 'The app’s own (fine)');
});

T('Setup guide: a workspace that is off has no rows', () => {
  const g = C.setupGuide(model(clone(demo)), { parts: { ind: false, hire: false } });
  assert.deepEqual(g.groups.map(x => x[0]), ['General', 'Crews']);
});

T('Setup guide: Not used stops a row counting, for that school year only', () => {
  const db = clone(demo); db['Schedule Links'] = [];
  let g = C.setupGuide(model(db)); const before = g.todo.length, of = g.of;
  setS(db, C.SETUP_NOT_USED_PREFIX + '2026-2027', C.setupNotUsedValue(model(db).settings, '2026-2027', 'links', true));
  g = C.setupGuide(model(db));
  assert.equal(row(g, 'links').state, 'notused'); assert.equal(row(g, 'links').word, 'Not used');
  assert.equal(g.todo.length, before - 1); assert.equal(g.of, of - 1, 'it stops counting');
  assert.deepEqual(C.setupNotUsed(model(db).settings, '2027-2028'), [], 'another year counts it');
  assert.equal(C.setupNotUsedValue({ [C.SETUP_NOT_USED_PREFIX + 'Y']: 'links,weekly' }, 'Y', 'links', false), 'weekly', 'Restore counts it again');
  assert.equal(C.setupNotUsedValue({ [C.SETUP_NOT_USED_PREFIX + 'Y']: 'weekly' }, 'Y', 'links', true), 'links,weekly');
  db['Schedule Links'] = [{ 'Link Key': 'L1', 'Calendar URL': 'https://example.com/a.ics' }];
  assert.equal(row(C.setupGuide(model(db)), 'links').state, 'set');
});

T('Setup guide: Today › Needs you has one row in the first 3 weeks of a school year only', () => {
  const db = clone(demo); setS(db, 'Weekly Email', 'FALSE'); setS(db, 'Active School Year', '2027-2028');
  if (!db['School Years'].some(y => y['School Year'] === '2027-2028')) db['School Years'].push({ 'School Year': '2027-2028', Status: 'Active' });
  db['School Years'].forEach(y => { if (y['School Year'] !== '2027-2028' && y.Status === 'Active') y.Status = 'Closed'; });
  setS(db, 'First Day of Classes: 2027-2028', '2027-08-11'); setS(db, 'Last Day of Classes: 2027-2028', '2028-05-25');
  const item = now => { const M = model(db, now); return C.todoItems(M).find(x => x.item === 'SETUP-' + M.year); };
  const it = item('2027-08-03T09:00');
  assert.ok(it, 'Aug 3: the row'); assert.match(it.title, /^Setup guide: \d+ not set$/); assert.equal(it.go, 'setupguide'); const sg = C.setupGuide(model(db, '2027-08-03T09:00')); assert.equal(it.title, 'Setup guide: ' + sg.todo.length + ' not set'); assert.ok(sg.todo.some(r => r.id === 'weekly')); assert.ok(it.note.indexOf(sg.todo[0].label) === 0, 'names the first ones');
  assert.ok(item('2027-08-31T09:00'), 'still in the third week of classes');
  assert.equal(item('2027-09-01T09:00'), undefined, 'Sep 1: gone even though one is still not set');
  assert.equal(item('2027-06-20T09:00'), undefined, 'not before the school year');
  delS(db, 'First Day of Classes: 2027-2028');
  assert.ok(item('2027-08-31T09:00'), 'no first day: until Sep 1'); assert.equal(item('2027-09-01T09:00'), undefined);
});

T('Setup guide: no Today row with nothing left to set', () => {
  const M = model(clone(demo), '2026-08-03T09:00'), g = C.setupGuide(M);
  const nu = g.todo.map(r => r.id).join(',');
  const db = clone(demo); setS(db, C.SETUP_NOT_USED_PREFIX + M.year, nu);
  const M2 = model(db, '2026-08-03T09:00');
  assert.equal(C.setupGuide(M2).todo.length, 0);
  assert.equal(C.todoItems(M2).find(x => /^SETUP-/.test(x.item)), undefined);
});
