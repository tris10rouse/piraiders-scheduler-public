/* Saving, on the server: gas/Code.gs apiSave and gas/Db.gs against a Sheet held in memory (_server.js). */
'use strict';
const { T, assert, clone } = require('./_shared.js'), { world } = require('./_server.js');

for (const api of [true, false]) {
  const how = api ? 'through the Sheets service' : 'without the Sheets service';
  T('server save, ' + how + ': only the edited record changes, and your own column and row order stay', () => {
    const w = world({ api }), sh = w.tab('Events'), head = sh.rows[0];
    sh.maxCols++; sh.rows.forEach((r, i) => r.splice(3, 0, i ? { formula:'=ROW()+' + i } : 'My notes'));  // your own column, in the middle
    sh.rows.splice(1, 0, ...sh.rows.splice(4, 2));  // sorted by hand
    const before = clone(sh.rows), venue = head.indexOf('Venue'), key = head.indexOf('Event Key');
    const out = w.save(w.edit('Events', 'EV0004', { Venue:'New Hall' }));
    assert.equal(out.savedCount, 1); assert.equal(out.warning, '');
    before.find(r => r[key] === 'EV0004')[venue] = 'New Hall';
    assert.deepEqual(clone(sh.rows), before);
    assert.equal(w.settings()['Data Revision'], '2');
    assert.equal(w.read('Change Log')[0]['Record Key'], 'EV0004');
    assert.equal(w.held, 0, 'the lock is let go');
  });
  T('server save, ' + how + ': deleting, adding and editing together keep every value on its own record', () => {
    const w = world({ api }), before = w.read('Events'), gone = w.row('Events', 'EV0009');
    const added = Object.assign({}, gone, { 'Event Key':'EV0050', 'Event Name':'Spring concert', 'Event Date':'2027-03-04' });
    const out = w.save({ table:'Events', key:'EV0009', before:gone, after:null }, { table:'Events', key:'EV0050', before:null, after:added }, w.edit('Events', 'EV0017', { Notes:'Bring rain covers' }));
    assert.equal(out.conflicts, undefined);
    const want = before.filter(r => r['Event Key'] !== 'EV0009').map(r => r['Event Key'] === 'EV0017' ? Object.assign({}, r, { Notes:'Bring rain covers' }) : r).concat([added]);
    const strip = rows => clone(rows).map(r => { delete r['Updated At']; delete r['Created At']; return r; });
    assert.deepEqual(strip(w.read('Events')), strip(want));
  });
  T('server save, ' + how + ': words that look like a formula stay words', () => {
    const w = world({ api });
    for (const words of ['=IMPORTXML("x")', '+1 camera', '-2 degrees', '@home']) { w.save(w.edit('Events', 'EV0003', { Notes:words })); assert.equal(w.row('Events', 'EV0003').Notes, words); }
  });
  T('server save, ' + how + ': more new rows than the tab has room for all land', () => {
    const w = world({ api }), base = w.row('Events', 'EV0003');
    w.save(...Array.from({ length:60 }, (_, i) => ({ table:'Events', key:'EV' + (1000 + i), before:null, after:Object.assign({}, base, { 'Event Key':'EV' + (1000 + i), 'Event Name':'Meet ' + i }) })));
    const rows = w.read('Events'); assert.equal(rows.length, 68); assert.equal(rows[67]['Event Name'], 'Meet 59');
  });
}

T('server save: two editors on one field stop the whole save, and nothing is written', () => {
  const w = world(), old = w.row('Events', 'EV0003'), other = w.edit('Events', 'EV0004', { Notes:'Mine' });
  w.save(w.edit('Events', 'EV0003', { Venue:'First Hall' }));
  const before = w.cells(), out = w.save(w.edit('Events', 'EV0003', { Venue:'Second Hall' }, old), other);
  assert.equal(out.conflicts.length, 1); assert.equal(out.conflicts[0].key, 'EV0003');
  assert.deepEqual(w.cells(), before);
  assert.equal(out.db.Events.find(r => r['Event Key'] === 'EV0003').Venue, 'First Hall', 'the page gets the other editor’s value');
  assert.equal(w.held, 0);
});
T('server save: two editors on different fields of one event both keep their change', () => {
  const w = world(), old = w.row('Events', 'EV0003');
  w.save(w.edit('Events', 'EV0003', { Venue:'First Hall' })); w.save(w.edit('Events', 'EV0003', { Notes:'Park at gate 2' }, old));
  const now = w.row('Events', 'EV0003'); assert.equal(now.Venue, 'First Hall'); assert.equal(now.Notes, 'Park at gate 2');
});
T('server save: while another save holds the lock, this one is refused before it writes', () => {
  const w = world(), before = w.cells(); w.busy = true;
  assert.throws(() => w.save(w.edit('Events', 'EV0003', { Venue:'New Hall' })), /Another save or sync is running/);
  assert.deepEqual(w.cells(), before);
});
T('server save: one value too long for a cell stops every tab, and says which field', () => {
  const w = world(), before = w.cells();
  assert.throws(() => w.save(w.edit('Venues', 'Example Hall', { 'Street Address':'1 Sample Way' }), w.edit('Events', 'EV0003', { Notes:'x'.repeat(50001) })), /Events › Notes of EV0003.*Nothing was saved/);
  assert.deepEqual(w.cells(), before); assert.equal(w.held, 0);
});
T('server save: when the Sheets service fails part-way, the save still finishes', () => {
  const w = world(); w.failWrite = () => { throw new Error('Service unavailable'); };
  const gone = w.row('Events', 'EV0009'), out = w.save({ table:'Events', key:'EV0009', before:gone, after:null }, w.edit('Events', 'EV0014', { Notes:'=kept as typed' }));
  assert.equal(out.savedCount, 2);
  assert.equal(w.row('Events', 'EV0009'), undefined); assert.equal(w.row('Events', 'EV0014').Notes, '=kept as typed'); assert.equal(w.row('Events', 'EV0017')['Event Name'], 'Cross country meet');
});
T('server save: a Change Log that can’t be written says so, and the change itself is kept', () => {
  const w = world(); w.book.sheets = w.book.sheets.filter(s => s.name !== 'Change Log'); w.book.insertSheet = () => { throw new Error('Limit reached'); };
  assert.match(w.save(w.edit('Events', 'EV0003', { Venue:'New Hall' })).warning, /Change Log could not be written/);
  assert.equal(w.row('Events', 'EV0003').Venue, 'New Hall'); assert.equal(w.held, 0);
});
T('server save: a renamed column in the Sheet stops the save instead of blanking it', () => {
  const w = world(), edit = w.edit('Events', 'EV0003', { Notes:'Hello' }), head = w.tab('Events').rows[0]; head[head.indexOf('Event Date')] = 'When';
  const before = w.cells();
  assert.throws(() => w.save(edit), /Event Date.*Nothing was changed/); assert.deepEqual(w.cells(), before);
});
T('server save: a student’s private details never reach the page, and a save from the page doesn’t erase them', () => {
  const secret = { Phone:'555-010-0199', 'Personal Email':'aster@home.example.invalid', 'District Student ID':'990011', 'Employee Number':'E7788' };
  const w = world({ seed:db => Object.assign(db.Students[0], secret) });
  const page = w.gas.apiBootstrap('2026-2027'), seen = JSON.stringify(page);
  for (const v of Object.values(secret)) assert.ok(!seen.includes(v), v);
  const before = clone(page.db.Students.find(s => s['Student Key'] === 'DEMO1'));
  const out = w.save({ table:'Students', key:'DEMO1', before, after:Object.assign({}, before, { Notes:'Prefers audio' }) });
  assert.equal(out.conflicts, undefined);
  const row = w.row('Students', 'DEMO1'); assert.equal(row.Notes, 'Prefers audio');
  for (const [k, v] of Object.entries(secret)) assert.equal(row[k], v, k);
  for (const v of Object.values(secret)) assert.ok(!JSON.stringify([out, w.read('Change Log')]).includes(v), 'not in the reply or the Change Log');
  const page2 = out.db.Students.find(s => s['Student Key'] === 'DEMO1');  // a delete compares the whole row the page holds, which lacks the hidden parts
  assert.equal(w.save({ table:'Students', key:'DEMO1', before:clone(page2), after:null }).conflicts, undefined); assert.equal(w.row('Students', 'DEMO1'), undefined);
});
T('the server answers only its owner, and only its own api functions', () => {
  const w = world(); assert.throws(() => w.gas.api('dbReadAll_', []), /no server function/);
  w.asking = 'visitor@example.invalid'; const before = w.cells();
  assert.throws(() => w.gas.api('apiBootstrap', []), /Only the owner/); assert.throws(() => w.save(w.edit('Events', 'EV0003', { Venue:'X' }, {})), /Only the owner/);
  w.asking = w.me; assert.deepEqual(w.cells(), before); assert.equal(w.held, 0);
});

T('server save: only the rows that changed are sent, and a row the Sheet holds another way is put right', () => {
  const w = world(), sent = []; w.failWrite = ranges => sent.push(...ranges);
  w.save(w.edit('Events', 'EV0004', { Venue:'New Hall' })); sent.length = 0;
  w.save(w.edit('Events', 'EV0004', { Venue:'Newer Hall' }));
  const at = w.tab('Events').rows.findIndex(r => r.includes('EV0004')) + 1, events = sent.filter(r => r.startsWith("'Events'"));
  assert.ok(events.length && events.every(r => r.endsWith(String(at)) && r.includes('!A' + at + ':')), events.join(' '));
  assert.equal(sent.filter(r => r.startsWith("'Settings'")).length, 1);
  const sh = w.tab('Events'), notes = sh.rows[0].indexOf('Notes'); sh.rows[1][notes] = 42;  // typed by hand, held as a number
  w.save(w.edit('Events', 'EV0004', { Venue:'Last Hall' }));
  assert.equal(sh.rows[1][notes], '42');
});

T('server save: a tab deleted by hand is made again, with the save’s row on it', () => {
  const w = world(), file = w.read('Boards'); w.book.sheets = w.book.sheets.filter(s => s.name !== 'Boards');
  w.gas.dbWrite_({ Boards:file, Settings:w.read('Settings') }, ['Boards', 'Settings']);
  assert.deepEqual(w.read('Boards'), file);
});

T('server open: this year’s changes show even behind hundreds of newer ones from another year', () => {
  const w = world(), one = (year, i) => ({ 'Change ID':year + i, 'Batch ID':'B', Timestamp:'2026-10-01T10:00:00', User:'x', 'School Year':year, Action:'Edit', Table:'Events', 'Record Key':'EV1', Summary:year + ' ' + i, Before:'', After:'' });
  w.gas.dbAppendLog_(Array.from({ length:450 }, (_, i) => one('2026-2027', i)).concat(Array.from({ length:600 }, (_, i) => one('2025-2026', i))));
  const log = w.gas.apiOpen('2026-2027').db['Change Log'];
  assert.equal(log.length, 400); assert.equal(log[399].Summary, '2026-2027 449'); assert.ok(log.every(r => r['School Year'] === '2026-2027'));
});
