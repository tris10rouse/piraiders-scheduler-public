const S = require('./_shared.js');
const { C, T, assert, deq2 } = S;

T('Q-052: dlKnown: forms by their group and year, the equipment form, the sign-up sheet, the QR report form, the PCF folder and the archive copies; demo ids never', () => {
  const db = {
    Forms: [{ 'Form ID': 'FORMHIRE0001', 'Form Group': 'Hiring Application', 'School Year': '2026-2027' }, { 'Form ID': 'FORMCREW0001', 'Form Group': 'Crew', 'School Year': '2026-2027' }, { 'Form ID': 'demo-form-1', 'Form Group': 'Crew', 'School Year': '2026-2027' }],
    'School Years': [{ 'School Year': '2025-2026', 'Archive URL': 'https://docs.google.com/spreadsheets/d/ARCHIVECOPY2526/edit' }]
  };
  const K = C.dlKnown(db, { 'Active School Year': '2026-2027', 'Equipment Form ID: 2026-2027': 'EQUIPFORM001', 'Signup Sheet ID: 2026-2027': 'SIGNUPSHEET1', 'Gear Report Form ID': 'GEARFORM0001', 'Hiring PCF Folder': 'https://drive.google.com/drive/folders/PCFFOLDER001' });
  deq2(Object.keys(K).sort(), ['ARCHIVECOPY2526', 'EQUIPFORM001', 'FORMCREW0001', 'FORMHIRE0001', 'GEARFORM0001', 'PCFFOLDER001', 'SIGNUPSHEET1']);
  deq2([K.FORMHIRE0001.kind, K.FORMHIRE0001.group, K.EQUIPFORM001.kind, K.SIGNUPSHEET1.kind, K.GEARFORM0001.kind, K.PCFFOLDER001.kind, K.ARCHIVECOPY2526.kind, K.ARCHIVECOPY2526.year],
    ['form', 'Hiring Application', 'equipment-form', 'signups', 'inventory-form', 'pcf', 'archive', '2025-2026']);
  deq2([C.dlHome('form', { group: 'Hiring Application', active: '2026-2027' }), C.dlHome('form', { group: 'Crew', active: '2026-2027' }), C.dlHome('archive', { year: '2025-2026' }), C.dlHome('hiring-library', {})],
    [['Current year', 'Hiring'], ['Current year', 'Scheduling'], ['Archives', '2025-2026'], ['Persistent Library']]);
  const P = C.dlPlan({ items: [{ id: 'FORMHIRE0001', name: 'Hiring application', type: 'file', parent: 'Y', path: ['2026-2027'] }] }, { active: '2026-2027', known: K });
  deq2(P.moves.map(m => m.to), [['Current year', 'Hiring']]);
});

T('Q-052: dlState: off with no record; a record part-way says started; a finished one says when; a broken or file-less record is none', () => {
  deq2(C.dlState({}), { on: false, at: '', finished: '', started: false, count: 0 });
  const part = { [C.DL_MOVE_KEY]: JSON.stringify({ at: '2026-12-20T09:00', file: 'RECORDFILE01', count: 12, finished: '' }) };
  deq2(C.dlState(part), { on: false, at: '2026-12-20T09:00', finished: '', started: true, count: 12 });
  const done = { [C.DL_KEY]: C.DL_ON, [C.DL_MOVE_KEY]: JSON.stringify({ at: '2026-12-20T09:00', file: 'RECORDFILE01', count: 40, finished: '2026-12-20T09:07' }) };
  deq2(C.dlState(done), { on: true, at: '2026-12-20T09:00', finished: '2026-12-20T09:07', started: true, count: 40 });
  assert.equal(C.dlMoveRead({ [C.DL_MOVE_KEY]: '{not json' }), null);
  assert.equal(C.dlMoveRead({ [C.DL_MOVE_KEY]: JSON.stringify({ at: '2026-12-20T09:00' }) }), null, 'no record file: nothing to undo');
  assert.ok(C.settingOwn(C.DL_MOVE_KEY), 'the record stays with this workbook (never copied by Import settings)');
});
