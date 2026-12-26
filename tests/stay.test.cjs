'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { C, base, fileRow } = require('./core/_engine.js'), { world } = require('./core/_server.js');
const md5 = c => c.repeat(32), KEY = C.STAY_KEY, put = (S, ids, label, on) => { const r = C.staySet(S, ids, label, on); assert.equal(r.ok, true, r.msg); return { ...S, [KEY]:r.value }; };
const model = (S, rows = []) => ({ settings:S, db:{ 'Event Files':rows } });

test('media is marked by its files, a deck by itself, and a mark comes off again', () => {
  let S = put({}, ['id:B', 'id:A'], 'Seniors', true); S = put(S, ['deck:D', 'id:P1'], 'Welcome', true);
  assert.deepEqual([C.stayOn(S, ['id:A']), C.stayOn(S, ['id:A', 'id:C']), C.stayOn(S, ['deck:D', 'id:P2']), C.stayOn(S, ['id:P1'])], [true, false, true, false]);
  assert.deepEqual(C.stayList(S), [{ label:'Seniors', ids:['id:A', 'id:B'], n:2 }, { label:'Welcome', ids:['deck:D'], n:1 }]);
  const T = put(put({}, ['id:X'], 'Seniors', true), ['id:A', 'id:B'], 'Seniors', true); assert.deepEqual(C.stayList(T).map(x => x.ids.join()).sort(), ['id:A,id:B', 'id:X'], 'two pieces of one name');
  assert.deepEqual(C.stayList(put(T, ['id:X'], 'Seniors', false)), C.stayList(put({}, ['id:A', 'id:B'], 'Seniors', true)));
  S = put(S, ['id:A', 'id:B'], 'Seniors', false); S = put(S, ['deck:D'], 'Welcome', false); assert.equal(S[KEY], '');
  assert.equal(C.staySet({}, ['url:https://example.invalid'], 'Link', true).ok, false);
  assert.equal(C.staySet({ [KEY]:'{oops' }, ['id:A'], 'A', true).ok, false, 'never saved over'); assert.ok(C.stayBroken({ [KEY]:'[]' })); assert.ok(!C.stayBroken({}));
  const many = Object.fromEntries(Array.from({ length:700 }, (_, i) => ['x'.repeat(30) + i, 'A long name for a file of media']));
  assert.equal(C.staySet({ [KEY]:JSON.stringify(many) }, ['id:A'], 'A', true).ok, false, 'more than a cell holds'); assert.equal(C.staySet({ [KEY]:JSON.stringify(many) }, ['id:' + 'x'.repeat(30) + 1], 'A', false).ok, true, 'taking off always works');
});
test('a new version is named beside the old one, a file gone from Drive stays named, and only its own mark coming off drops them', () => {
  const S = put(put({}, ['id:A'], 'A', true), ['id:B'], 'B', true); let d = { A:{ md5:md5('a') }, B:{ md5:md5('b') } }; const drive = id => d[id] || { why:'gone' };
  let r = C.courierStay(model(S), null, [], drive); assert.deepEqual(r.files, [md5('a'), md5('b')]);
  d = { A:{ md5:md5('c') } }; r = C.courierStay(model(S), r.state, [], drive); assert.deepEqual(r.files, [md5('a'), md5('b'), md5('c')]);
  const off = C.courierStay(model(put(S, ['id:A'], 'A', false)), r.state, [], drive); assert.deepEqual(off.files, [md5('b')]);
  const lost = C.courierStay(model(S), null, [md5('a'), md5('b'), 'junk'], drive); assert.deepEqual(lost.files, [md5('a'), md5('b'), md5('c')], 'the state was lost: what Drive named stays'); assert.deepEqual(C.courierStay(model(S), lost.state, [], drive).files, lost.files);
  const older = C.courierStayOlder(model(S, [{ 'File Key':'EF1', 'Drive ID':'B' }]), { BD1:{ versions:{ EF1:{ md5:md5('d') } }, journal:{ files:{ EF1:[{ md5:md5('e') }] } } } });
  assert.deepEqual(C.courierStay(model(S), { md5s:{} }, [], drive, older).files, [md5('c'), md5('d'), md5('e')], 'gone before it was marked: what its lists carried');
  assert.deepEqual(C.courierStay(model({}), lost.state, [], drive).files, []);
});
test('a deck’s mark covers the pictures it has now, in any year', () => {
  const lin = id => ({ 'Drive ID':id, Data:JSON.stringify({ 'piraiders.lineage':{ v:1, deckDriveId:'D' } }) }), S = put({}, ['deck:D'], 'Welcome', true), drive = id => ({ md5:md5({ P1:'1', P2:'2', P3:'3' }[id]) });
  const r = C.courierStay(model(S, [lin('P1'), lin('P2'), { 'Drive ID':'X' }]), null, [], drive); assert.deepEqual(r.files, [md5('1'), md5('2')]);
  assert.deepEqual(C.courierStay(model(S, [lin('P3')]), r.state, [], drive).files, [md5('1'), md5('2'), md5('3')]);
});
test('the server writes stay.json beside each list once something is marked, and again only when it changes', () => {
  const src = base(); src.Boards = [C.boardRow({ key:'BD0001', name:'Video board', kind:'Board', venue:'Test Stadium' }), C.boardRow({ key:'BD0002', name:'Gym board', kind:'Board', venue:'Test Arena' })];
  const w = world({ drive:true, seed:db => { db.Boards = src.Boards; } });
  const pi = w.folder('PiRaiders'), ex = w.folder('PiRaiders Broadcast Exchange', pi), to = w.folder('To Engine', ex), media = w.folder('Event Files', pi);
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:'0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', epoch:1 }));
  const set = (k, v) => { const b = w.row('Settings', k) || null; w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:v } }); };
  set('Event Feed Folder ID', ex.id); set(C.DRIVE_MAIN_KEY, pi.id);
  const files = n => Object.values(w.items).filter(x => x.kind === 'file' && x.name === n && !x.trashed), docs = () => files('stay.json').map(x => JSON.parse(x.text)).sort((a, b) => a.boardKey < b.boardKey ? -1 : 1);
  const T0 = Date.parse('2026-10-09T15:00:00Z'), run = min => { assert.ok(w.gas.feedBoardsRun_(T0 + min * 60000)); };
  run(0); assert.equal(files('list.json').length, 2); assert.equal(docs().length, 0, 'nothing marked, no file');
  const f = media.createFile('Intro.png', 'picture one'), mark = on => set(KEY, C.staySet({ [KEY]:(w.row('Settings', KEY) || {}).Value }, ['id:' + f.id], 'Intro', on).value);
  mark(true); run(10); const a = docs(); assert.deepEqual(a.map(x => [x.contractVersion, x.boardKey, x.files.length]), [['piraiders-stay/1', 'BD0001', 1], ['piraiders-stay/1', 'BD0002', 1]]);
  assert.deepEqual(Object.keys(a[0]).sort(), ['boardKey', 'contractVersion', 'files', 'staySequence']); assert.match(a[0].files[0].md5, /^[0-9a-f]{32}$/);
  run(20); assert.deepEqual(docs(), a, 'no change, not written again');
  w.items[f.id].trashed = true; run(60 * 24 * 300); assert.deepEqual(docs().map(x => x.files), a.map(x => x.files), 'gone from Drive, months later');
  files('Board lists state.json').forEach(x => { x.trashed = true; }); run(60 * 24 * 300 + 10); assert.deepEqual(docs().map(x => x.files), a.map(x => x.files), 'the state was lost');
  set(KEY, '{broken'); run(60 * 24 * 300 + 20); assert.deepEqual(docs()[0].files, a[0].files, 'a setting that can’t be read takes no mark off');
  set(KEY, ''); run(60 * 24 * 300 + 30); const z = docs(); assert.deepEqual(z.map(x => x.files), [[], []]); assert.ok(z.every((x, i) => x.staySequence > a[i].staySequence));
  const twin = media.createFile('Twin.png', 'twin'), trashed = media.createFile('Old.png', 'old'); media.createFile('Twin.png', 'other'); w.items[trashed.id].trashed = true;
  set(KEY, C.staySet({}, ['id:' + twin.id, 'id:' + trashed.id], 'Pair', true).value); run(60 * 24 * 300 + 40); assert.equal(docs()[0].files.length, 2, 'two of one name, and one in the trash');
  files('Board lists state.json').forEach(x => { x.trashed = true; }); const off = w.row('Boards', 'BD0002'); w.save({ table:'Boards', key:'BD0002', before:off, after:{ ...off, Active:false } });
  set(KEY, C.staySet({ [KEY]:w.row('Settings', KEY).Value }, ['id:' + twin.id], 'Pair', false).value); set(KEY, C.staySet({ [KEY]:w.row('Settings', KEY).Value }, ['id:' + f.id], 'Intro', true).value);
  run(60 * 24 * 300 + 50); assert.equal(docs().length, 2); assert.deepEqual(docs()[1].files, docs()[0].files, 'a display turned off, after the state was lost'); assert.equal(docs()[1].files.length, 3);
  assert.deepEqual(w.errors.filter(e => !/setting can’t be read/.test(e)), []);
});
