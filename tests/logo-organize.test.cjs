'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../src/core');

const ME = 'me@example.org';
/** A pretend Drive: a file is { id, name, parent, mime, owner, trashed }. Trashing or overwriting a file, other than the app's own record, fails the test. */
function drive() {
  const items = new Map(), log = []; let n = 0;
  const iter = list => { let i = 0; return { hasNext:() => i < list.length, next:() => list[i++] }; };
  const wrap = x => ({
    getId:() => x.id, getName:() => x.name, getMimeType:() => x.mime, getUrl:() => 'https://drive.example/' + x.id, isTrashed:() => !!x.trashed,
    getOwner:() => ({ getEmail:() => x.owner }), getParents:() => iter(x.parent ? [wrap(items.get(x.parent))] : []), getSharingAccess:() => x.shared ? 'LINK' : 'PRIVATE',
    moveTo:f => { if (x.stuck) throw new Error('Drive said no'); log.push(['move', x.id]); if (log.slow) log.slow(); x.parent = f.getId(); },
    setName:v => { log.push(['name', x.id]); x.name = v; },
    setTrashed:() => assert.fail('trashed ' + x.name),
    setContent:v => { assert.match(x.name, /record\.json$/); x.body = v; }, getBlob:() => ({ getDataAsString:() => x.body || '' }),
    getFiles:() => iter([...items.values()].filter(y => y.parent === x.id && y.mime !== 'folder').map(wrap)),
    getFolders:() => iter([...items.values()].filter(y => y.parent === x.id && y.mime === 'folder').map(wrap)),
    getFoldersByName:v => iter([...items.values()].filter(y => y.parent === x.id && y.mime === 'folder' && y.name === v).map(wrap)),
    createFolder:v => wrap(add('made-folder-' + ++n, v, x.id, 'folder')), createFile:(v, body) => { const f = add('made-file-000' + ++n, v, x.id, 'application/json'); f.body = body; return wrap(f); }
  });
  const add = (id, name, parent, mime = 'image/png', more = {}) => { const x = { id, name, parent, mime, owner:ME, ...more }; items.set(id, x); return x; };
  add('root', 'My Drive', '', 'folder');
  const get = id => { if (!items.has(id)) throw new Error('not found'); return wrap(items.get(id)); };
  return { items, add, log, where:id => [items.get(items.get(id).parent).name, items.get(id).name],
    App:{ Access:{ PRIVATE:'PRIVATE' }, getFileById:get, getFolderById:get, getRootFolder:() => get('root'), getFoldersByName:v => iter([...items.values()].filter(x => x.mime === 'folder' && x.name === v).map(wrap)) } };
}
const school = (key, name, mascot, code, logo, more) => ({ 'School Key':key, School:name, Mascot:mascot, Shorthand:code, 'Logo Drive ID':logo, Active:true, ...more });
function setup() {
  const D = drive();
  D.add('main-folder-1', 'PiRaiders', 'root', 'folder'); D.add('logos-folder-1', 'Logos', 'main-folder-1', 'folder'); D.add('found-folder-1', 'Found online', 'logos-folder-1', 'folder');
  D.add('sixa-folder-1', '6A School Logos', 'root', 'folder'); D.add('edit-folder-1', 'Logos Edit-assets', 'sixa-folder-1', 'folder'); D.add('proj-folder-1', 'Matchup project', 'edit-folder-1', 'folder');
  D.add('logo-maple-1', 'Maple logo.png', 'logos-folder-1'); D.add('logo-cedar-1', 'cedar_FINAL.jpeg', 'edit-folder-1', 'image/jpeg'); D.add('logo-cedarg-1', 'CED lady.png', 'found-folder-1');
  D.add('logo-other-1', 'Elm.png', 'sixa-folder-1', 'image/png', { owner:'someone@example.org' });
  D.add('stray-aaaa-1', 'Banner.psd', 'edit-folder-1', 'image/psd'); D.add('stray-bbbb-1', 'Old Maple.png', 'logos-folder-1'); D.add('stray-proj-1', 'Maple.png', 'proj-folder-1');
  D.add('used-adad-1', 'Dental ad.png', 'edit-folder-1'); D.add('cand-aaaa-1', 'Oak logo (found online).png', 'found-folder-1'); D.add('sitemap-aa-1', 'Logo Project pages.json', 'logos-folder-1', 'application/json');
  const db = { Settings:[{ Setting:'PiRaiders Folder ID', Value:'main-folder-1' }, { Setting:'Active School Year', Value:'2026-2027' }], 'Change Log':[{ Old:'stray-bbbb-1' }], 'Event Files':[{ 'File Key':'F1', 'Drive ID':'used-adad-1' }],
    Schools:[school('S1', 'Maple', 'Moose', 'MAP', 'logo-maple-1'), school('S2', 'Cedar', 'Colts', 'CED', 'logo-cedar-1', { 'Girls Logo':'logo-cedarg-1' }), school('S3', 'Elm', 'Elks', 'ELM', 'logo-other-1'),
      school('S4', 'Oak', 'Owls', 'OAK', '', { 'Logo Check':JSON.stringify({ s:'check', cand:'cand-aaaa-1' }) }), school('S5', 'Pine', 'Pumas', 'PIN', '', { 'Logo Link':'https://example.org/pine.png' })] };
  const kept = new Map(), copy = v => JSON.parse(JSON.stringify(v));
  const ctx = { Core:C, DriveApp:D.App, console:{ warn() {} }, CacheService:{ getScriptCache:() => ({ get:k => kept.get(k) || null, put:(k, v) => kept.set(k, v), remove:k => kept.delete(k) }) }, SpreadsheetApp:{ flush() {} } };
  for (const f of ['Drive', 'Media']) vm.runInNewContext(fs.readFileSync('gas/' + f + '.gs', 'utf8'), vm.isContext(ctx) ? ctx : vm.createContext(ctx));
  const clock = { now:Date.now() };
  Object.assign(ctx, { ownerOnly_() {}, importsMe_:() => ME, importsTrashed_:f => f.isTrashed(), importsOwned_:(f, me) => f.getOwner().getEmail() === me, backupsShared_:f => f.getSharingAccess() !== 'PRIVATE',
    miFolder_:() => null, dbNow_:() => '2026-12-22T10:00:00', dbLock_:() => ({ releaseLock() {} }), dbReadAll_:() => copy(db), dbRead_:() => copy(db), dbWrite_:d => { db.Settings = copy(d.Settings); }, dbBumpRevision_() {}, viewFor_:() => ({ db:{} }),
    dbSetting_:(d, k, v) => { const r = d.Settings.find(x => x.Setting === k); if (r) r.Value = v; else d.Settings.push({ Setting:k, Value:v }); }, Date:{ now:() => clock.now } });
  return { D, db, ctx, clock, kept, org:p => ctx.apiLogoOrganize(p), state:() => [...D.items.values()].filter(x => !/^made-/.test(x.id)).map(x => [x.id, x.parent, x.name]) };
}
const ticked = r => r.plan.folders.filter(f => f.on).map(f => f.id);

test('the list changes nothing and names what would move, stay and why', () => {
  const t = setup(), before = t.state(), r = t.org({});
  assert.deepEqual(t.state(), before);
  assert.deepEqual(r.plan.logos.map(x => x.to), ['Cedar Colts (CED).jpg', 'Cedar Colts girls (CED).png', 'Maple Moose (MAP).png']);
  assert.deepEqual(r.plan.folders.map(f => [f.name, f.on, f.files.map(x => x.name)]), [['Logos', true, ['Old Maple.png']], ['6A School Logos › Logos Edit-assets', true, ['Banner.psd']], ['6A School Logos › Logos Edit-assets › Matchup project', false, ['Maple.png']]]);
  assert.deepEqual(r.plan.stays.map(x => x.name).sort(), ['Dental ad.png', 'Elm logo', 'Oak logo (found online).png']);
  assert.deepEqual(r.plan.links, ['Pine logo']);
});

test('organizing moves and renames only, can run again, and Undo restores every place and name', () => {
  const t = setup(), before = t.state(), r = t.org({ move:true, folders:ticked(t.org({})) });
  assert.equal(r.message, '3 logos organized and 2 other files moved to To organize.');
  assert.deepEqual(t.D.where('logo-cedar-1'), ['Logos', 'Cedar Colts (CED).jpg']);
  assert.deepEqual(t.D.where('stray-aaaa-1'), ['Logos Edit-assets', 'Banner.psd']);
  assert.equal(t.D.items.get(t.D.items.get(t.D.items.get('stray-aaaa-1').parent).parent).name, 'To organize');
  assert.deepEqual(t.D.where('stray-bbbb-1'), ['To organize', 'Old Maple.png']);
  for (const id of ['stray-proj-1', 'used-adad-1', 'cand-aaaa-1', 'logo-other-1', 'sitemap-aa-1']) assert.deepEqual([t.D.items.get(id).parent, t.D.items.get(id).name], before.find(x => x[0] === id).slice(1));
  const moves = t.D.log.length, again = t.org({ move:true, folders:ticked(r) });
  assert.equal(t.D.log.length, moves); assert.equal(again.undo.count, 5);  // a run with nothing to do keeps the last run's Undo
  assert.equal(t.org({ undo:true }).undo, null);
  assert.deepEqual(t.state(), before);
});

test('a run cut short carries on, and Undo still knows where everything started', () => {
  const t = setup(), before = t.state(), folders = ticked(t.org({}));
  t.D.log.slow = () => { t.clock.now += 90000; }; let r = t.org({ move:true, folders }), calls = 1;
  assert.ok(r.left > 0 && r.moved > 0);
  while (r.left && calls++ < 10) r = t.org({ move:true, folders });
  assert.equal(r.left, 0); assert.equal(r.plan.logos.length, 0);
  t.D.log.slow = null; t.org({ undo:true });
  assert.deepEqual(t.state(), before);
});

test('Undo leaves alone what he moved or renamed since', () => {
  const t = setup(); t.org({ move:true, folders:ticked(t.org({})) });
  t.D.items.get('logo-maple-1').name = 'My Maple.png'; t.D.items.get('stray-bbbb-1').parent = 'root';
  t.org({ undo:true });
  assert.equal(t.D.items.get('logo-maple-1').name, 'My Maple.png'); assert.equal(t.D.items.get('stray-bbbb-1').parent, 'root');
});

test('a file Drive won’t move is named and the rest go; a second run at once is refused', () => {
  const t = setup(); t.D.items.get('logo-cedar-1').stuck = true;
  assert.match(t.org({ move:true, folders:[] }).message, /^2 logos organized\. 1 file stayed: cedar_FINAL\.jpeg\.$/);
  t.kept.set('logofiling', '1'); assert.throws(() => t.org({ move:true, folders:[] }), /organized already/);
});

test('a shared Logos folder takes no other files, and a folder that holds everything is never swept', () => {
  const t = setup(); t.D.items.get('logos-folder-1').shared = true;
  assert.equal(t.org({}).shared, true); assert.equal(t.org({}).plan.folders.length, 0);
  const u = setup(); u.db.Settings.push({ Setting:'Logos Folder ID', Value:'main-folder-1' }); u.D.add('workbook-aa-1', 'Scheduler', 'main-folder-1', 'sheet');
  assert.ok(!u.org({}).plan.folders.some(f => f.files.some(x => x.id === 'workbook-aa-1')));
});

test('two files never get one name in Logos, and a filed name is still matched to its school', () => {
  const M = { schools:C.schoolList({ Schools:[school('A', 'Maple', 'Moose', 'MAP', 'aaaaaaaaaaa1'), school('B', 'Maple', 'Moose', 'MAP', 'bbbbbbbbbbb1'), school('C', 'Garland', 'Owls', 'GAR', 'ccccccccccc1')] }) };
  const f = id => ({ id, name:id + '.png', mime:'image/png', parent:'x', owned:true });
  const P = C.logoFilePlan(M, { home:'h', files:{ aaaaaaaaaaa1:f('aaaaaaaaaaa1'), bbbbbbbbbbb1:f('bbbbbbbbbbb1') }, folders:[{ id:'h', name:'Logos', on:false, files:[{ id:'zz', name:'Maple Moose (MAP).png', owned:true }] }] });
  assert.deepEqual(P.logos.map(x => x.to), ['Maple Moose (MAP) 2.png', 'Maple Moose (MAP) 3.png']);
  assert.equal(C.logoSchoolFor(M, 'Garland Owls (GAR).png').s.key, 'C');
  assert.equal(C.logoSchoolFor(M, 'Garland Owls girls (GAR).png').girls, true);
  assert.equal(C.logoSchoolFor(M, 'North Garland (GAR).png'), null);
});

test('the download names every logo by Shorthand and says which schools are left out', () => {
  const Z = C.schoolLogoZipList({ schools:C.schoolList({ Schools:[school('A', 'Cedar', 'Colts', 'CED', 'aaaaaaaaaaa1', { 'Girls Logo':'bbbbbbbbbbb1' }), school('B', 'Cedar Park', '', 'ced', 'ccccccccccc1'), school('C', 'Elm', '', '', 'ddddddddddd1'), school('D', 'Oak', '', 'OAK', '')] }) });
  assert.deepEqual(Z.files.map(f => f.file), ['Logos/CED.png', 'Logos/CED-girls.png']);
  assert.deepEqual(Z.missing.map(m => m.need), ['same', 'code', 'logo']);
});
