/* Imports, on the server: what a file may bring in, that importing twice adds nothing, and that Undo takes back exactly that import. */
'use strict';
const { T, assert, clone } = require('./_shared.js'), { world } = require('./_server.js');

const waiting = (w, name, o) => { const imp = w.imp = w.imp || w.folder('PiRaiders Imports'); return w.file(name, imp, o); };
const past = w => {
  const f = w.addBook('Old seasons', {
    'School Years':[['School Year', 'Season Start Year'], ['2024-2025', '2024']],
    Events:[['Event Key', 'School Year', 'Event Date', 'Event Name', 'Event Type', 'Venue', 'Event Start', 'Event End'],
      ['OLD1', '2024-2025', '2024-09-06', 'North Example vs Lakeview Sample', 'Football', 'Example Stadium', '19:00', '22:00'], ['OLD2', '2024-2025', '2024-10-04', 'Fall awards 2024', 'Awards', 'Example Hall', '18:00', '20:00']] }, waiting(w, 'x').parent);
  return w.items[f.id];
};
const parts = plan => plan.parts.map(p => p.id);
T('import data: old seasons come in on new keys, this year stays as it was, and the file moves to Done', () => {
  const w = world(), f = past(w), events = w.read('Events'), p = { id:f.id };
  const plan = w.gas.apiDataPlan(p); assert.ok(plan.parts.length);
  const out = w.gas.apiDataImport({ id:f.id, parts:parts(plan) });
  const now = w.read('Events'), added = now.filter(e => e['School Year'] === '2024-2025');
  assert.deepEqual(now.filter(e => e['School Year'] !== '2024-2025'), events); assert.deepEqual(added.map(e => e['Event Name']).sort(), ['Fall awards 2024', 'North Example vs Lakeview Sample']);
  assert.ok(added.every(e => /^EV\d+$/.test(e['Event Key'])), 'the file’s own keys are never used'); assert.equal(new Set(now.map(e => e['Event Key'])).size, now.length);
  assert.equal(w.row('School Years', '2024-2025').Status, 'Closed'); assert.equal(w.settings()['Active School Year'], '2026-2027');
  assert.equal(out.fileMoved, true); assert.equal(w.where(f), 'PiRaiders Imports › Done');
});
T('import data: the same file again adds nothing', () => {
  const w = world(), f = past(w), ids = parts(w.gas.apiDataPlan({ id:f.id })); w.gas.apiDataImport({ id:f.id, parts:ids });
  const before = w.cells(), again = w.gas.apiDataImport({ id:f.id, parts:ids }); assert.match(again.message, /Nothing to import/); assert.deepEqual(w.cells(), before);
});
T('import data: Undo removes that import only, keeps what you typed since, and brings the file back', () => {
  const w = world(), f = past(w), before = w.read('Events'), years = w.read('School Years'); w.gas.apiDataImport({ id:f.id, parts:parts(w.gas.apiDataPlan({ id:f.id })) });
  w.save(w.edit('Events', 'EV0003', { Notes:'Typed after the import' })); w.gas.apiDataUndo({});
  const want = clone(before), got = w.read('Events'); want.find(e => e['Event Key'] === 'EV0003').Notes = 'Typed after the import';
  for (const l of [want, got]) l.forEach(e => delete e['Updated At']);
  assert.deepEqual(got, want); assert.deepEqual(w.read('School Years'), years); assert.equal(w.read('Imports').length, 0); assert.equal(w.where(f), 'PiRaiders Imports');
  assert.throws(() => w.gas.apiDataUndo({}), /no import to undo/);
});
T('import data: when the Sheet is busy the file stays in Imports and nothing is written', () => {
  const w = world(), f = past(w), ids = parts(w.gas.apiDataPlan({ id:f.id })), before = w.cells(); w.busy = true;
  assert.throws(() => w.gas.apiDataImport({ id:f.id, parts:ids }), /Another save/); assert.deepEqual(w.cells(), before); assert.equal(w.where(f), 'PiRaiders Imports');
});
T('an import that is saved stands even when Drive won’t move its file', () => {
  const w = world(), f = past(w), ids = parts(w.gas.apiDataPlan({ id:f.id })); f.stuck = true;
  const out = w.gas.apiDataImport({ id:f.id, parts:ids }); assert.equal(out.fileMoved, false); assert.match(out.message, /The file stayed in PiRaiders Imports/); assert.equal(w.read('Events').length, 10);
});

T('a schedule file loses phones, emails and IDs before the page sees it', () => {
  const w = world(), f = waiting(w, 'fall.csv', { text:'Date,Event,Student ID,Contact\n10/9/2026,Fall concert,990011,call 555-010-0199\n10/16/2026,Open house,990012,pat@example.invalid' });
  const out = w.gas.apiImportRead({ id:f.id }), seen = JSON.stringify(out);
  assert.ok(/Fall concert/.test(seen) && /Open house/.test(seen)); for (const v of ['990011', '990012', '555-010', 'pat@']) assert.ok(!seen.includes(v), v); assert.ok(out.dropped >= 4);
});
T('a contacts file never brings in a student, by address or by name', () => {
  const w = world({ seed:db => { db.Students[0]['Personal Email'] = 'aster@home.example.invalid'; } });
  const f = waiting(w, 'contacts.csv', { text:'Name,Title,School,Email,Event Type\nPat Sample,Head Coach,High,pat@staff.example.invalid,Football\nSomeone Else,Coach,High,aster@home.example.invalid,Football\nBryn Cloudbay,Coach,East,bryn@staff.example.invalid,Football' });
  const out = w.gas.apiContactsRead({ id:f.id }); assert.deepEqual(clone(out.rows.map(r => r.Name)), ['Pat Sample']); assert.equal(out.dropped, 2);
});
T('imports read only from PiRaiders Imports, never the trash or this workbook', () => {
  const w = world(); waiting(w, 'x'); const out = w.file('elsewhere.csv', w.root, { text:'Date,Event\n10/9/2026,Fall concert' }), gone = waiting(w, 'old.csv', { text:'a,b', trashed:true });
  for (const f of [out, gone]) assert.throws(() => w.gas.apiImportRead({ id:f.id }), /isn’t in your PiRaiders Imports folder/);
  assert.throws(() => w.gas.apiImportRead({ url:w.book.getUrl() }), /That is this workbook/);
  assert.equal(w.gas.apiImportDone({ kind:'File', id:out.id }).moved, false); assert.equal(w.where(out), '');
});
