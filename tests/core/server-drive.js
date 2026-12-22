/* Drive moves, on the server: what moves, what stays, and that going back restores every folder. Drive is held in memory (_server.js). */
'use strict';
const { T, assert, clone } = require('./_shared.js'), { world } = require('./_server.js');

/* Put everything in one folder… */
const loose = () => {
  const w = world(), old = w.folder('Old forms');
  const form = w.file('Crew form', old), closed = w.file('Last year’s form', old), backups = w.folder('PiRaiders Backups'), theirs = w.file('Shared form', old, { owner:'coach@example.invalid' });
  const d = { Forms:[['2026-2027', form], ['2025-2026', closed], ['2026-2027', theirs]].map(([y, f]) => ({ 'School Year':y, 'Form Group':'Crew', 'Form ID':f.id, State:'Closed' })) };
  w.gas.dbWrite_(d, ['Forms']);
  return Object.assign(w, { old, form, closed, backups, theirs });
};
T('one folder: each thing goes to its place, someone else’s file stays, and Restore puts every one back', () => {
  const w = loose(), before = w.tree(), out = w.gas.apiDriveMove({});
  assert.equal(out.failed, 0); assert.equal(out.moved, 4);
  assert.deepEqual([w.form, w.closed, w.backups, w.theirs].map(w.where), ['PiRaiders › 2026-2027', 'PiRaiders › 2025-2026', 'PiRaiders', 'Old forms']);
  w.gas.apiDriveUndo({});
  assert.deepEqual(w.tree().filter(l => !/\| (PiRaiders|202\d-202\d) \|/.test(l)), before); assert.equal(w.settings()['PiRaiders Folder ID'], '');
  assert.throws(() => w.gas.apiDriveUndo({}), /nothing to restore/);
});
T('one folder: an item Google won’t move is named, the rest move, and Restore still works', () => {
  const w = loose(), before = w.tree(); w.closed.stuck = true;
  const out = w.gas.apiDriveMove({}); assert.equal(out.moved, 3); assert.equal(out.failed, 1); assert.match(out.message, /Not moved: /); assert.equal(w.where(w.closed), 'Old forms');
  w.closed.stuck = false; w.gas.apiDriveUndo({}); assert.deepEqual(w.tree().filter(l => !/\| (PiRaiders|202\d-202\d) \|/.test(l)), before);
});
T('one folder: a run that runs out of time finishes on the next press, and Restore still knows every old place', () => {
  const w = loose(), before = w.tree(); w.perMove = 3 * 60000;
  const first = w.gas.apiDriveMove({}); assert.equal(first.moved, 2); assert.equal(first.left, 2);
  w.perMove = 0; const second = w.gas.apiDriveMove({}); assert.equal(second.moved, 2); assert.equal(second.left, 0);
  w.gas.apiDriveUndo({}); assert.deepEqual(w.tree().filter(l => !/\| (PiRaiders|202\d-202\d) \|/.test(l)), before);
});
T('one folder: when the Sheet is busy nothing moves', () => {
  const w = loose(), before = w.tree(); w.busy = true;
  assert.throws(() => w.gas.apiDriveMove({}), /Another save/); assert.deepEqual(w.tree().filter(l => !/\| PiRaiders \|/.test(l)), before);
});
T('one folder: a PiRaiders folder shared with someone is refused, because the workbook holds private details', () => {
  const w = loose(), main = w.folder('PiRaiders', w.root, { viewers:['friend@example.invalid'] }), before = w.tree();
  w.gas.dbWrite_({ Settings:w.read('Settings').concat([{ Setting:'PiRaiders Folder ID', Value:main.id, Notes:'' }]) }, ['Settings']);
  assert.throws(() => w.gas.apiDriveMove({}), /folder is shared/); assert.deepEqual(w.tree(), before);
});

/* Reorganize the Drive folder… */
const messy = () => {
  const w = world({ seed:db => { db.Settings.push({ Setting:'PiRaiders Folder ID', Value:'folder000000000099', Notes:'' }); } });
  const main = w.folder('PiRaiders', w.root, { id:'folder000000000099' });
  const year = w.folder('2026-2027', main), old = w.folder('2025-2026', main), exp = w.folder('Exports', year), box = w.folder('BoxCast imports', exp);
  w.csv = w.file('BoxCast October.csv', box, { text:'a,b' }); w.note = w.file('Notes from me', main); w.logo = w.file('North.png', w.folder('Logos', main)); w.kept = w.file('Roster 2025.csv', old); w.main = main;
  return w;
};
T('reorganize: files keep their ids, land in the four folders, and Undo puts back the same tree', () => {
  const w = messy(), before = w.tree(), out = w.gas.apiDriveReorganize({ move:true });
  assert.equal(out.more, 0); assert.equal(w.settings()['Drive Layout'], 'Four folders');
  assert.equal(w.where(w.logo), 'PiRaiders › Persistent Library › Logos'); assert.match(w.where(w.csv), /^PiRaiders › Current year › Scheduling/); assert.match(w.where(w.kept), /^PiRaiders › Archives › 2025-2026/);
  assert.equal([w.csv, w.note, w.logo, w.kept].filter(f => f.isTrashed()).length, 0);
  w.gas.apiDriveReorganize({ undo:true });
  assert.deepEqual(w.tree(), before); assert.equal(w.settings()['Drive Layout'], '');
});
T('reorganize: a file Google won’t move stays put, is named, and loses nothing', () => {
  const w = messy(), before = w.tree(); w.items[w.logo.parent.id].stuck = true;
  const out = w.gas.apiDriveReorganize({ move:true }); assert.match(out.message, /1 thing stayed where it was: Logos/); assert.equal(w.where(w.logo), 'PiRaiders › Logos');
  w.items[w.logo.parent.id].stuck = false; w.gas.apiDriveReorganize({ undo:true }); assert.deepEqual(w.tree(), before);
});
T('reorganize: a pass that runs out of time carries on, and Undo still restores the same tree', () => {
  const w = messy(), before = w.tree(); w.perMove = 3 * 60000;
  let out = w.gas.apiDriveReorganize({ move:true }), passes = 1; assert.ok(out.more > 0); assert.notEqual(w.settings()['Drive Layout'], 'Four folders', 'the switch goes on last');
  while (out.more && passes < 9) { out = w.gas.apiDriveReorganize({ move:true }); passes++; }
  assert.equal(out.more, 0); assert.equal(w.settings()['Drive Layout'], 'Four folders');
  w.perMove = 0; w.gas.apiDriveReorganize({ undo:true }); assert.deepEqual(w.tree(), before);
});
T('reorganize: a folder poured into one already there comes apart again on Undo', () => {
  const w = messy(), mine = w.file('Mine.png', w.folder('Logos', w.folder('Persistent Library', w.main))), before = w.tree();
  w.gas.apiDriveReorganize({ move:true }); assert.equal(w.logo.parent, mine.parent); assert.equal(w.where(w.logo), 'PiRaiders › Persistent Library › Logos');
  w.gas.apiDriveReorganize({ undo:true }); assert.deepEqual(w.tree(), before); assert.notEqual(w.logo.parent, mine.parent);
});

/* Retire a file */
T('retire: only Persistent Library files retire, and Undo returns each to its folder', () => {
  const w = messy(); w.gas.apiDriveReorganize({ move:true }); const before = w.tree();
  const out = w.gas.apiDriveRetire({ ids:[w.logo.id, w.csv.id, w.logo.id] });
  assert.deepEqual(clone(out.done).map(x => x.id), [w.logo.id]); assert.deepEqual(clone(out.failed).map(x => x.id), [w.csv.id]);
  assert.equal(w.where(w.logo), 'PiRaiders › Persistent Library › Retired › 2026-2027');
  assert.equal(w.gas.apiDriveRetire({ undo:out.done }).back, 1); assert.deepEqual(w.tree().filter(l => !/\| 2026-2027 \|/.test(l)), before);
});
