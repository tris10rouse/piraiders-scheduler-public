'use strict';
// OGraf graphics for the Broadcast Engine (docs/engine/GRAPHICS_1.md): packages, places, lineups and the publisher. Everything here is made up.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const F = require('./fixtures/graphics.cjs'), S = require('../tools/engine_schemas.js'), example = require('../docs/engine/graphics-1-example.json');
const { C, clone } = require('./core/_shared.js'), { world } = require('./core/_server.js');
const FIX = path.join(__dirname, '../docs/engine/graphics-1/fixtures'), YEAR = '2026-2027', PC = '11111111-1111-4111-8111-111111111111', FEED = '33333333-3333-4333-8333-333333333333';
const PLAYS = { contracts:['piraiders-graphics/1'], packages:[1], needs:['schools', 'game', 'standings', 'person'] };
const eq = (a, b, m) => assert.deepEqual(clone(a), clone(b), m);

/* ---- packages */
/** What the server does with a file's bytes, without Drive. */
function check(zip) {
  const z = C.graphicZip(zip); if (!z.ok) return z;
  const zlib = require('node:zlib'), files = {}, data = {};
  for (let at = zip.readUInt32LE(zip.length - 6), n = zip.readUInt16LE(zip.length - 12); n--;) {
    const len = zip.readUInt16LE(at + 28), lo = zip.readUInt32LE(at + 42), from = lo + 30 + zip.readUInt16LE(lo + 26), body = zip.subarray(from, from + zip.readUInt32LE(at + 20));
    const p = zip.toString('utf8', at + 46, at + 46 + len); if (!p.endsWith('/')) { const k = p.slice(p.indexOf('/') + 1); data[k] = zip.readUInt16LE(at + 10) ? zlib.inflateRawSync(body) : body; files[k] = { size:data[k].length, sha256:F.sha(data[k]) }; }
    at += 46 + len;
  }
  return C.graphicPackage({ zip:z, files, text:p => data[p].toString('utf8'), head:p => [...data[p].subarray(0, 8)] });
}
const why = zip => { const r = check(zip); return r.ok ? 'ok' : r.problem.detail; };
const man = more => why(F.pack({ manifest:F.manifest(more) }));
const field = more => { const m = F.manifest(); m.schema.properties.x = more; return why(F.pack({ manifest:m })); };
const entry = change => why(F.pack({ entries:L => { change(L); } }));

test('graphics: the made-up packages are the bytes in docs/engine, and each reads as its name says', () => {
  for (const [name, x] of Object.entries(F.PACKAGES)) {
    const b = fs.readFileSync(path.join(FIX, name + '.ograf.zip'));
    assert.ok(b.equals(x.bytes()), name + ': run node tests/fixtures/graphics.cjs --write');
    assert.equal(why(b), x.result === 'version_conflict' ? 'ok' : x.result, name);
  }
  assert.equal(why(F.pack({ deflate:true })), 'ok', 'deflated too');
  const z = JSON.parse(JSON.stringify(F.manifest())); assert.deepEqual(S.check('graphics-package', z), []);
  assert.ok(S.check('graphics-package', F.manifest({ stepCount:2 })).length); assert.ok(S.check('graphics-package', F.manifest({ schema:{ properties:{ playerName:F.text('Name', { default:'Sample' }) } } })).length);
});
test('graphics: a good package gives its game facts and the fields he may type in', () => {
  const g = check(F.pack()).graphic;
  assert.deepEqual([g.id, g.version, g.name, g.needs], ['synthetic-matchup', '1.0.0', 'Matchup', ['schools', 'game']]);
  assert.deepEqual(g.facts, ['homeName', 'homeLogo', 'homeColor', 'awayName', 'awayLogo', 'awayColor', 'date', 'time', 'eventName', 'sponsorName']);
  assert.deepEqual(g.fields.map(f => [f.n, f.k]), [['title', 'textfield'], ['note', 'textarea'], ['look', 'dropdown']], 'never the logo folder, a number or a colour');
  assert.deepEqual(g.fields[2].o, [{ v:'dark', t:'Dark' }, { v:'light', t:'Light' }]);
});
test('graphics: a zip that isn’t plain is refused before it is unpacked', () => {
  assert.equal(entry(L => { L[0].flags = 0x801; }), 'not_a_package', 'encrypted');
  assert.equal(entry(L => { L[0].method = 12; }), 'not_a_package', 'another method');
  assert.equal(entry(L => { L[3].attr = 0xa1ff0000; }), 'not_a_package', 'a link');
  assert.equal(entry(L => { L[3].local = 'matchup/art/else.svg'; }), 'not_a_package', 'two names for one entry');
  assert.equal(entry(L => { L[3].size = 9; }), 'not_a_package', 'a false length');
  assert.equal(entry(L => { L[3].name = 'other/mark.svg'; }), 'not_a_package', 'two top folders');
  assert.equal(entry(L => { L[3].name = 'mark.svg'; }), 'not_a_package', 'a file beside the top folder');
  assert.equal(entry(L => { L.unshift({ name:'matchup/' }, { name:'matchup/art/' }); }), 'ok', 'folder entries are fine');
  assert.equal(why(Buffer.concat([F.pack(), Buffer.from('x')])), 'not_a_package', 'bytes after the end'); assert.equal(why(F.pack().subarray(0, 900)), 'not_a_package', 'cut short'); assert.equal(why(Buffer.from('hello')), 'not_a_package');
  assert.equal(why(F.zip(Array.from({ length:4097 }, (_, i) => ({ name:'a/' + i })))), 'too_large');
  assert.equal(why(F.zip([{ name:'a/x', data:'x', method:8, size:268435457 }])), 'too_large');
  for (const p of ['a/../b', 'a//b', '/a', 'a\\b', 'c:/x', 'a/b?', 'a/b.', 'a/b ', 'a/CON', 'a/con.js', 'a/Lpt1.txt', 'a/\u0007', 'x'.repeat(256)]) assert.ok(!C.graphicPathOk(p), p);
  for (const p of ['a/console.js', 'a/.hidden', 'a/b c.png', 'a/é.png']) assert.ok(C.graphicPathOk(p), p);
  assert.equal(entry(L => { L[3].name = 'matchup/GRAPHIC.mjs'; }), 'unsafe_path', 'one path in two letter cases');
  assert.equal(entry(L => { L[3].name = 'matchup/graphic.mjs/x'; }), 'unsafe_path', 'a file that is also a folder');
});
test('graphics: every manifest rule refuses with its own reason', () => {
  const v = F.manifest().v_piraiders;
  assert.equal(man({ id:'Matchup' }), 'not_a_package'); assert.equal(man({ version:'V1' }), 'not_a_package'); assert.equal(man({ name:' ' }), 'not_a_package'); assert.equal(man({ supportsRealTime:false }), 'not_a_package');
  assert.equal(man({ main:'missing.mjs' }), 'not_a_package'); assert.equal(man({ main:'preview.png' }), 'not_a_package'); assert.equal(man({ v_piraiders:undefined }), 'not_a_package');
  assert.equal(man({ v_piraiders:{ ...v, package:2 } }), 'unknown_package_version'); assert.equal(man({ v_piraiders:{ ...v, preview:'graphic.mjs' } }), 'not_a_package');
  assert.equal(man({ v_piraiders:{ ...v, needs:['game', 'game'] } }), 'unknown_needs'); assert.equal(man({ stepCount:2 }), 'unsupported_steps'); assert.equal(man({ stepCount:undefined, customActions:undefined, schema:undefined }), 'ok');
  assert.equal(man({ customActions:[{ id:'go' }] }), 'unsupported_field');
  assert.equal(field({ type:'object' }), 'unsupported_field'); assert.equal(field({ type:['string'] }), 'unsupported_field'); assert.equal(field({ type:'string', v_spx:{} }), 'unsupported_field'); assert.equal(field({ type:'string', v_spx:{ ftype:'Plugin' } }), 'unsupported_field');
  const people = (n, x) => { const m = F.manifest(); m.schema.properties[n] = x; return why(F.pack({ manifest:m })); };
  assert.equal(people('homeRosterLine', { type:'string', default:'x' }), 'unsupported_field'); assert.equal(people('jerseyNo', { type:'integer' }), 'unsupported_field'); assert.equal(people('playerName', { type:'string', default:'' }), 'ok');
  assert.equal(why(F.pack({ files:{ 'second.ograf.json':'{}' } })), 'not_a_package', 'two manifests');
});
test('graphics: checksums.json names every other file once, in the spellings a package may use', () => {
  const sums = f => why(F.pack({ sums:f })), map = (s, top) => Object.fromEntries(s.files.map(x => [(top || '') + x.path, { size:x.bytes, sha256:x.sha256.toUpperCase() }]));
  assert.equal(sums(s => s.files), 'ok', 'a bare list'); assert.equal(sums(s => map(s)), 'ok', 'a map'); assert.equal(sums(s => ({ algorithm:'sha256', files:map(s, 'matchup/') })), 'ok', 'paths from the top folder');
  assert.equal(sums(s => ({ files:s.files.map(x => ({ name:x.path, byteLength:x.bytes, sha256:x.sha256 })) })), 'ok');
  assert.equal(sums(s => { s.files.pop(); }), 'checksums_mismatch', 'one left out'); assert.equal(sums(s => { s.files.push({ ...s.files[0], path:'more.txt' }); }), 'checksums_mismatch', 'one too many');
  assert.equal(sums(s => { s.files.push(s.files[0]); }), 'checksums_mismatch', 'one twice'); assert.equal(sums(s => { s.files[0].bytes++; }), 'checksums_mismatch'); assert.equal(sums(s => { s.files[0].size = s.files[0].bytes; }), 'checksums_mismatch', 'two lengths');
  assert.equal(sums(s => { delete s.files[0].bytes; }), 'checksums_mismatch', 'no length'); assert.equal(sums(() => ({ files:{} })), 'checksums_mismatch');
});

/* ---- places and lineups */
const row = (o = {}) => ({ v:1, ...check(F.pack()).graphic, file:{ id:'FAKEDRIVEID01', name:'matchup.ograf.zip', md5:'d'.repeat(32), size:4000, mod:'2026-10-01T12:00:00.000Z', head:'', sha:'e'.repeat(64) }, was:{}, problem:null, added:'2026-10-01T12:00', on:[], ...o });
const place = more => ({ k:'a', year:YEAR, sport:'Football', system:'ENG', output:2, typed:{}, ...more });
const boards = [['SB', 'Board'], ['DAK', 'Daktronics Playback'], ['ENG', 'NDI Playback Engine']].map(([k, kind]) => ({ 'Board Key':k, Name:k + ' system', Kind:kind, Venue:'Example Stadium', Active:true, Serves:kind === 'Board' ? '' : 'SB' }));
const seed = (rows = []) => db => {
  db.Boards = clone(boards); db.Students = [['ST1', 'Zed', 'Quill'], ['ST2', 'Ana-María', "O'Dell"]].map(([k, a, b]) => ({ 'Student Key':k, 'First Name':a, 'Last Name':b, 'Scheduling Name':a + ' ' + b, Status:'Active' }));
  db.Schools = [C.schoolRow({ key:'SC1', school:'North Example', mascot:'Owls', code:'NEX', primary:'#1f3a93', secondary:'' }), C.schoolRow({ key:'SC2', school:'Hilltop Sample', mascot:'<Rams>', code:'con', primary:'', secondary:'abc' })];
  db.Sponsors = [{ 'Sponsor Key':'SP1', Name:'Example Tire', Kind:'Sponsor', Active:true }];
  rows.forEach(g => db.Settings.push({ Setting:C.GRAPHIC_KEY + g.id, Value:C.graphicValue(g), Notes:'' }, { Setting:C.GRAPHIC_ON_KEY + g.id, Value:C.graphicOnValue(g), Notes:'' }));
};
const model = (rows, change) => { const db = clone(require('./core/_shared.js').live); seed(rows)(db); if (change) change(db); return C.buildModel(db, { year:YEAR, now:'2026-10-09T10:00' }); };
const localOf = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 19);
const lineups = (M, o) => C.graphicLineups(M, { localOf, machines:[{ board:'ENG', graphics:PLAYS }], ...o });
const doc = (s, more) => C.graphicLineup(s, { feedId:FEED, epoch:1, generationSequence:1, generatedAt:'2026-10-09T15:00:00Z', ...more });
const on = (M, key) => lineups(M).lineups.find(s => s.lineupTuple[1] === key);

test('graphics: the frozen example’s own id and fingerprints come out the same', () => {
  assert.equal(C.graphicLineupId(example.lineupTuple), example.lineupId); assert.equal(C.graphicPlaybackFp(example), example.playbackFingerprint); assert.equal(C.engineMetadataFp(example), example.metadataFingerprint);
  assert.deepEqual(S.check('graphics-lineup', example), []);
  for (const [name, d] of Object.entries(F.LINEUPS)) {
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(FIX, name + '.lineup.json'), 'utf8')), d(), name + ': run node tests/fixtures/graphics.cjs --write');
    assert.equal(C.graphicPlaybackFp(d()), d().playbackFingerprint); assert.equal(S.check('graphics-lineup', d()).length > 0, name !== 'valid', name);
  }
});
test('graphics: a lineup holds the game’s facts, the typed words and the output, and fits the schema', () => {
  const M = model([row({ on:[place({ sponsor:'SP1', typed:{ title:'HOMECOMING', note:'Two\nlines', look:'light' } })] })]), s = on(M, 'EV0014'), d = doc(s);
  assert.deepEqual(S.check('graphics-lineup', d), []); assert.equal(d.lineupState, 'complete'); assert.equal(d.items[0].output, 2); assert.equal(d.items[0].itemKey, 'gr:synthetic-matchup');
  eq(d.items[0].typed, { title:'HOMECOMING', note:'Two\nlines', look:'light' });
  eq(d.items[0].fields, { homeName:'North Example', homeLogo:'NEX', homeColor:'#1F3A93', awayName:'Hilltop Sample', awayLogo:'', date:'Friday, October 9', time:'7:00 PM', eventName:'North Example vs Hilltop Sample', sponsorName:'Example Tire' }, 'a device name is no team code, and an unknown colour is left out');
  const cur = C.graphicCurrent(d, C.engineSha256(C.engineJson(d))); assert.deepEqual(S.check('graphics-current', cur), []);
  const e = C.graphicEntry(d, cur.lineupSha256), plan = C.engineCatalogPlan(M, [{ id:PC, board:'ENG' }], {}), cat = C.graphicCatalog({ feedId:FEED, epoch:1, generatedAt:'2026-10-09T15:00:00Z', schoolYear:YEAR, systems:plan.systems, rows:[{ entry:e, event:s.event }] });
  assert.deepEqual(S.check('graphics-catalog', cat), []); assert.equal(cat.events[0].lineups[0].itemCount, 1); assert.deepEqual(cat.systems[0].installationIds, [PC]);
  const none = on(model([row({ on:[place()] })]), 'EV0015'); assert.equal(doc(none).items[0].fields.awayName, '', 'a school not on the list is never guessed');
  const gone = doc(d, { removed:true, generationSequence:2 }); assert.deepEqual(S.check('graphics-lineup', gone), []); assert.equal(gone.lineupState, 'removed');
});
test('graphics: a field that isn’t on the closed list or names a person never goes out', () => {
  const g = row({ facts:['homeName', 'constructor', 'playerName', 'made'], on:[place({ typed:{ title:'OK', playerName:'Someone', homeName:'Mine', logoFolder:'x', made:'x' } })] });
  g.fields.push({ n:'playerName', k:'textfield' }, { n:'homeName', k:'textfield' });
  const d = doc(on(model([g]), 'EV0014')); eq(d.items[0].fields, { homeName:'North Example' }); eq(d.items[0].typed, { title:'OK' });
  for (const [k, v] of [['fields', { homeName:'A', mascotName:'x' }], ['fields', { playerName:'x' }], ['typed', { studentPhoto:'x' }], ['typed', { homeName:'x' }], ['typed', { title:'see //x' }], ['typed', { title:'logo.PNG ' }], ['typed', { title:'' }], ['fields', { homeColor:'#abcdef' }]]) {
    const b = clone(d); b.items[0][k] = v; assert.ok(S.check('graphics-lineup', b).length, JSON.stringify(v));
  }
});
test('graphics 2: the table goes out only to a playback PC that reads version 2, and nothing else changes', () => {
  for (const [name, d] of Object.entries(F.LINEUPS2)) {
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(F.DIR2, name + '.lineup.json'), 'utf8')), d(), name + ': run node tests/fixtures/graphics.cjs --write');
    assert.equal(S.check('graphics-lineup-2', d()).length > 0, !['standings', 'no-table'].includes(name), name); assert.ok(S.check('graphics-lineup', d()).length, 'version 1 refuses it');
  }
  for (const line of ['1|AAA|A|1-0|1-0|1|#abcdef', '1|con|A|1-0|||', '1|CON|A|1-0|||', '0|AAA|A|1-0|||', '1|AAA||1-0|||', '1|AAA|A\\\\b|1-0|||', '1|AAA|A|1-0||']) { const d = F.LINEUPS2.standings(); d.items[0].fields.standings = line + '\n2|BBB|B|0-1|||'; assert.ok(S.check('graphics-lineup-2', d).length, line); }
  const type = require('./core/_shared.js').live.Events.find(e => e['Event Key'] === 'EV0014')['Event Type'], table = C.standingsValue({ v:1, sport:type, name:'District 1-X', teams:['SC1', 'SC2'], start:{}, ties:[], games:[{ i:'g1', d:'2026-10-02', h:'SC1', a:'SC2', w:'h' }] });
  const two = { ...PLAYS, contracts:['piraiders-graphics/1', 'piraiders-graphics/2'] }, both = [{ board:'ENG', graphics:two }], g = row({ needs:['schools', 'standings'], on:[place()] }), plain = row({ id:'synthetic-other', name:'Other', on:[place()] });
  const M = model([g, plain], db => { db.Settings.push({ Setting:C.STANDINGS_KEY + YEAR, Value:table, Notes:'' }); }), at = (m, machines) => C.graphicLineups(m, { localOf, machines }).lineups.find(s => s.lineupTuple[1] === 'EV0014');
  const new2 = doc(at(M, both)); assert.deepEqual(S.check('graphics-lineup-2', new2), []); assert.equal(new2.items.find(x => x.graphicId === 'synthetic-matchup').fields.standings, '1|NEX|North Example|1-0||' + '|#1F3A93\n2||Hilltop Sample|0-1|||'); assert.equal(new2.items.find(x => x.graphicId === 'synthetic-other').fields.standings, undefined);
  const mixed = doc(at(M, both.concat({ board:'ENG', graphics:PLAYS }))); assert.deepEqual(S.check('graphics-lineup', mixed), [], 'one PC of the system still on version 1'); assert.equal(mixed.items[0].fields.standings, undefined);
  const none = doc(at(model([g]), both)); assert.deepEqual(S.check('graphics-lineup-2', none), []); assert.equal(none.items[0].fields.standings, undefined, 'no table yet');
  const only = model([plain]); assert.equal(doc(at(only, both)).contractVersion, 'piraiders-graphics-lineup/1'); assert.equal(C.graphicToken(at(only, both)), C.graphicToken(at(only, [{ board:'ENG', graphics:PLAYS }])), 'nothing is published again without a standings graphic'); assert.notEqual(C.graphicToken(at(model([g]), both)), C.graphicToken(at(model([g]), [{ board:'ENG', graphics:PLAYS }])));
  assert.deepEqual(S.check('graphics-lineup', doc(new2, { removed:true, generationSequence:2 })), [], 'a removed lineup is version 1');
});
test('graphics: what he types is checked in plain words, and a student’s name is refused', () => {
  const g = row(), M = model([g]), put = (typed, more) => C.graphicPlace(M, g, { ...place(), typed, ...more });
  assert.equal(put({ title:'SENIOR NIGHT', look:'dark', note:'  ' }).why, ''); eq(put({ title:'A', note:' ' }).place.typed, { title:'A' }, 'a blank one keeps the designed words');
  for (const t of ['Zed Quill', 'quill, ZED', 'Go Z. Quill!', 'Ana Maria ODell', 'Ana-María O’Dell', 'O dell  A']) assert.match(put({ title:t }).why, /student’s name/, t);
  assert.match(put({ title:'Zed', note:'Quill' }).why, /student’s name/, 'split over two fields'); for (const t of ['Quills and Zedd', 'ZQUILLS', 'Fizzed quill']) assert.equal(put({ title:t }).why, '', 'whole words only: ' + t);
  for (const t of ['Zed Quill’s Senior Night', "Z. QUILL'S NIGHT", 'Zed Quills night', 'zedquill']) assert.match(put({ title:t }).why, /student’s name/, t);
  const N = (a, b, t) => C.graphicStudent(model([], db => { db.Students = [{ 'Student Key':'S', 'First Name':a, 'Last Name':b, 'Scheduling Name':a + ' ' + b, Status:'Active' }]; }), t);
  assert.ok(!N('Sam', 'Owl', 'Owls vs Rams') && !N('Carl', 'Hill', 'Chill') && N('Sam', 'Owl', 'S. Owl')); assert.ok(N('Maria de los Angeles', 'Lopez Garcia Perez', 'For Maria de los Angeles Lopez Garcia Perez')); assert.ok(N('Zed', 'Quill Jr.', 'Zed Quill'));
  for (const t of ['a<b', 'http://x', 'pic.jpg', '/x', '..', 'a\tb', 'two\nlines', 'x'.repeat(501), '\ud800']) assert.notEqual(put({ title:t }).why, '', JSON.stringify(t));
  assert.match(put({ look:'blue' }).why, /its own choices/); assert.equal(put({ note:'two\r\nlines' }).place.typed.note, 'two\nlines');
  assert.match(put({}, { output:4 }).why, /Output/); assert.match(put({}, { system:'DAK' }).why, /playback system/); assert.match(put({}, { sport:'', events:[] }).why, /at least one game/);
  const two = row({ on:[place()] }), M2 = model([two]); assert.match(C.graphicPlace(M2, two, place({ k:'b' })).why, /already goes on every Football/); assert.equal(C.graphicPlace(M2, two, place({ k:'b', sport:'', events:['EV0014'], output:1 })).why, '');
  assert.match(C.graphicPlace(M, row({ needs:['weather'] }), place()).why, /doesn’t know/);
});
test('graphics: a place for the game wins over its sport, and a student added later is left out', () => {
  const g = row({ on:[place(), place({ k:'b', sport:'', events:['EV0014'], output:3, typed:{ title:'ONE' } })] }), M = model([g]);
  assert.deepEqual([doc(on(M, 'EV0014')).items[0].output, doc(on(M, 'EV0015')).items[0].output], [3, 2]); assert.equal(doc(on(M, 'EV0014')).items.length, 1);
  assert.equal(lineups(model([{ ...g, on:g.on.map(p => ({ ...p, year:'2025-2026' })) }])).lineups.length, 0, 'last year’s places stay last year’s');
  const M2 = model([row({ on:[place({ typed:{ title:'Quill, Z', note:'fine' } })] })], db => { db.Events.find(e => e['Event Key'] === 'EV0014')['Event Name'] = 'Zed Quill night'; }), d = doc(on(M2, 'EV0014'));
  eq(d.items[0].typed, { note:'fine' }); assert.equal(d.items[0].fields.eventName, ''); assert.equal(d.event.displayName, ''); assert.ok(!/quill/i.test(JSON.stringify(d)));
  assert.equal(lineups(model([row({ name:'Zed Quill', on:[place()] })])).lineups.length, 0);
});
test('graphics: a damaged file shows on its own item, and over 50 graphics nothing is cut short', () => {
  const bad = row({ id:'b-two', name:'B two', problem:{ code:'GRAPHIC_INVALID', detail:'checksums_mismatch', md5:'x' }, on:[place()] }), d = doc(on(model([row({ on:[place()] }), bad]), 'EV0014'));
  assert.equal(d.lineupState, 'incomplete'); assert.equal(d.packages.length, 1); assert.deepEqual(S.check('graphics-lineup', d), []);
  eq(d.items[0], { position:1, itemKey:'gr:b-two', output:2, packageKey:null, problem:{ code:'GRAPHIC_INVALID', detail:'checksums_mismatch' }, graphicId:null, graphicVersion:null, displayName:'B two', needs:[], fields:{}, typed:{} });
  const many = n => doc(on(model(Array.from({ length:n }, (_, i) => row({ id:'g' + i, name:'G ' + i, on:[place()] }))), 'EV0014'));
  assert.equal(many(50).items.length, 50); const over = many(51); eq(over.problems, [{ code:'LIMIT_EXCEEDED', detail:'items', observed:51, limit:50 }]); assert.deepEqual(S.check('graphics-lineup', over), []);
  assert.equal(many(50).items[9].displayName, 'G 9', 'by name, as a person counts');
});
test('graphics: a system gets them only when every paired PC says it plays them', () => {
  const M = model([row({ on:[place()] })]), n = machines => lineups(M, { machines }).lineups.length, all = lineups(M).lineups.length; assert.ok(all > 0);
  assert.equal(n([]), 0); assert.equal(n([{ board:'ENG', graphics:null }]), 0); assert.equal(n([{ board:'ENG', graphics:PLAYS }, { board:'ENG', graphics:null }]), 0); assert.equal(n([{ board:'ENG', graphics:{ ...PLAYS, needs:['schools'] } }]), 0); assert.equal(n([{ board:'ENG', graphics:PLAYS }, { board:'DAK', graphics:null }]), all);
  assert.deepEqual(C.graphicCaps(PLAYS), PLAYS); for (const x of [null, [], {}, { ...PLAYS, more:1 }, { ...PLAYS, needs:[] }, { ...PLAYS, packages:['1'] }, { ...PLAYS, contracts:['piraiders-graphics/1', 'piraiders-graphics/1'] }]) assert.equal(C.graphicCaps(x), null);
  const caps = { contractVersion:'piraiders-engine-capabilities/1', installationId:PC, engineVersion:'1.0.0', writtenAt:'2026-10-09T10:00:00-05:00', catalogs:['piraiders-event-catalog/3'], graphics:PLAYS, auth:{ alg:'HMAC-SHA256', keyId:'k1', mac:'' } }, secret = Array(32).fill(7);
  const read = m => { m.auth.mac = C.engineReportMac(m, secret); return C.engineCapsRead(JSON.stringify(m), { installationId:PC, key:{ keyId:'k1', secret } }); };
  eq(read(caps), { ok:true, catalogs:['piraiders-event-catalog/3'], why:'', graphics:PLAYS }); assert.deepEqual(S.check('engine-capabilities-1', caps), []);
  eq(read({ ...caps, graphics:{ contracts:1 } }), { ok:true, catalogs:['piraiders-event-catalog/3'], why:'' }, 'the media still works');
});
test('graphics: the To-do asks for a new one until it goes somewhere, and says when a file is bad', () => {
  const todo = g => C.graphicTodo(model([g]), '2026-10-09', {}).map(x => x.title);
  assert.deepEqual(todo(row()), ['Say where the graphic “Matchup” goes']); assert.deepEqual(todo(row({ on:[place()] })), []); assert.deepEqual(todo(row({ on:[place()], problem:{ code:'MISSING_FILE', detail:'trashed' } })), ['Fix the graphic “Matchup”']);
  const M = model([row()]), it = C.graphicTodo(M, '2026-10-09', {})[0]; assert.equal(C.graphicTodo(M, '2026-10-09', { 'To-do Log':[{ 'School Year':YEAR, Item:it.item, State:'Skipped' }] })[0].state, 'skipped'); assert.ok(C.settingOwn ? C.settingOwn(C.GRAPHIC_KEY + 'x') : true);
  [C.GRAPHIC_KEY, C.GRAPHIC_ON_KEY].forEach(k => assert.deepEqual(C.feedDirtyKeys([{ table:'Settings', key:k + 'x' }]), ['~graphics']));
});

test('graphics: a place that reaches no game any more counts as not assigned', () => {
  const g = row({ on:[place({ sport:'', events:['EV0014'], sponsor:'GONE' })] }), todo = M => C.graphicTodo(M, '2026-10-09', {}).map(x => x.title), M = model([g]); assert.deepEqual(todo(M), []);
  const gone = model([g], db => { db.Events = db.Events.filter(e => e['Event Key'] !== 'EV0014'); }); assert.deepEqual(todo(gone), ['Say where the graphic “Matchup” goes']); assert.match(C.graphicPlace(gone, g, { ...g.on[0], sponsor:'' }).why, /at least one game/);
  const away = model([g], db => { db.Events.find(e => e['Event Key'] === 'EV0014').Venue = 'Elsewhere'; }); assert.equal(todo(away).length, 1);
  assert.match(C.graphicPlace(M, g, g.on[0]).why, /sponsor/); assert.equal(C.graphicPlace(M, { ...g, facts:[] }, g.on[0]).why, '', 'no sponsor on the graphic: an old one is let go');
  assert.deepEqual(C.graphicTodo(model([row({ on:[place({ typed:{ title:'Zed Quill' } })] })]), '2026-10-09', {}).map(x => x.title), ['Fix the graphic “Matchup”']);
  const db = clone(require('./core/_shared.js').live); seed([row({ on:[place(), place({ k:'b', year:'2025-2026' })] })])(db);
  const ops = C.typeRenameOps(db, 'Football', 'Gridiron', { 'Active School Year':YEAR }, true).filter(o => o.table === 'Settings'); assert.deepEqual(JSON.parse(ops[0].fields.Value).map(p => p.sport), ['Gridiron', 'Football']);
});

/* ---- the server */
function server(rows, o = {}) {
  const w = world({ drive:true, seed:db => { seed(rows)(db); (o.seed || (() => {}))(db); } }), ex = w.folder('Exchange'), to = w.folder('To Engine', ex);
  w.imports = w.folder('PiRaiders Imports'); to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:FEED, epoch:1 }));
  w.save({ table:'Settings', key:'Event Feed Folder ID', before:null, after:{ Setting:'Event Feed Folder ID', Value:ex.id, Notes:'' } });
  Object.assign(w.props, { PR_FEED_PCS:JSON.stringify({ list:[{ id:PC, email:'pc@example.invalid', leafId:'x', board:'ENG', mode:'B' }] }), PR_FEED_KEYS:JSON.stringify({ [PC]:{ keyId:'k1', hex:'07'.repeat(32) } }) });
  w.can = g => { w.props.PR_FEED_CAPS = JSON.stringify({ [PC]:{ keyId:'k1', catalogs:['piraiders-event-catalog/2', 'piraiders-event-catalog/3'], ...(g ? { graphics:g } : {}) } }); }; w.can(PLAYS);
  w.drop = (name, bytes, mod) => w.file(name, w.imports, { bytes, mod, mime:'application/zip' });
  w.look = force => clone(w.gas.graphicsLook_({ force:!!force })); w.gfx = id => C.graphicList({ settings:w.settings() }).find(g => g.id === (id || 'synthetic-matchup')) || null;
  w.publish = () => { const r = clone(w.gas.feedRun_({ why:'now' })); assert.ok(r.ok, r.message); return r; };
  w.under = p => Object.values(w.items).filter(x => x.kind === 'file' && !x.isTrashed()).map(x => [w.where(x) + ' › ' + x.name, x]).filter(([n]) => n.startsWith('Exchange › To Engine › ' + p));
  w.json = p => { const L = w.under(p); assert.equal(L.length, 1, p); return JSON.parse(L[0][1].text); };
  w.lineup = ev => { const id = C.graphicLineupId([YEAR, ev, 'ENG', 'graphics']), c = w.json('graphics › lineups › ' + id + ' › current.json'); return { cur:c, doc:w.json('graphics › lineups › ' + id + ' › generations › ' + c.generation + ' › lineup.json') }; };
  w.put = g => { const k = C.GRAPHIC_ON_KEY + g.id, b = w.row('Settings', k) || null; return w.save({ table:'Settings', key:k, before:b, after:{ Setting:k, Notes:'', ...b, Value:C.graphicOnValue(g) } }); };
  return w;
}
const PK = n => F.PACKAGES[n].bytes();

test('server: a computer on an old Engine, or never heard from, leaves the catalog at version 3 for the others', () => {
  const NEW = '4d5e6f7a-8b9c-4dae-9f01-3b4c5d6e7f03', heard = (id, n) => ({ 'Message ID':'m' + n, 'Bytes SHA-256':String(n).repeat(64), Installation:id, Kind:'heartbeat', Result:'applied', Received:'2026-10-09T09:00:00', 'Observed At':'2026-10-09T09:00:00', 'Report Epoch':1, 'Report Sequence':n, Detail:'catalog 1' });
  const planOf = (ids, reports, caps, broken) => {
    const w = server([], { seed:db => { db['Engine Reports'] = reports; } }), pc = JSON.parse(w.props.PR_FEED_PCS).list[0];
    w.props.PR_FEED_PCS = JSON.stringify({ list:ids.map(id => ({ ...pc, id })) }); w.props.PR_FEED_KEYS = JSON.stringify(Object.fromEntries(ids.map(id => [id, { keyId:'k1', hex:'07'.repeat(32) }])));
    if (caps) w.props.PR_FEED_CAPS = JSON.stringify({ ...JSON.parse(w.props.PR_FEED_CAPS), ...caps });
    if (broken) w.gas.dbRead_ = () => { throw new Error('Sheet busy'); };
    return w.gas.feedCatalogPlan_(model([])).version;
  };
  assert.equal(planOf([PC], [heard(PC, 1)]), 3);
  assert.equal(planOf([PC, NEW], [heard(PC, 1)]), 3, 'paired only');
  assert.equal(planOf([PC, NEW], [heard(PC, 1), heard(NEW, 2)]), 3, 'heard, and it reads no new list');
  assert.equal(planOf([PC, NEW], [heard(PC, 1), heard(NEW, 2)], { [NEW]:{ keyId:'k1', catalogs:['piraiders-event-catalog/1'] } }), 3, 'its signed file says so');
  assert.equal(planOf([NEW], [heard(NEW, 2)]), 1, 'the old one on its own still gets the old list');
  assert.equal(planOf([PC, NEW], [heard(PC, 1)], { [NEW]:{ keyId:'k1', catalogs:['piraiders-event-catalog/2'] } }), 2, 'one that reads version 2 keeps it at 2');
  assert.equal(planOf([PC, NEW], [heard(PC, 1)], null, true), 3, 'the Sheet isn’t needed to decide');
});

test('graphics server: a package comes in once, a new version takes its place, and a damaged one never does', () => {
  const w = server([]), f = w.drop('matchup.ograf.zip', PK('valid'), '2026-10-02T00:00:00.000Z'); w.file('notes.ograf.zip', w.imports, { mime:'application/vnd.google-apps.shortcut' }); w.file('matchup.ograf.zip', w.root, { bytes:PK('valid') });
  assert.deepEqual(w.look(), { folder:true, added:['synthetic-matchup'], changed:[], refused:[] });
  const g = w.gfx(); assert.equal(g.file.id, f.id); assert.equal(g.file.sha, F.sha(PK('valid'))); w.put({ ...g, on:[place()] });
  const cells = w.cells(); assert.deepEqual(w.look(), { folder:true, added:[], changed:[], refused:[] }); assert.deepEqual(w.cells(), cells, 'a quiet look writes nothing');
  w.drop('damaged.ograf.zip', PK('damaged'), '2026-10-03T00:00:00.000Z'); w.drop('conflict.ograf.zip', PK('version-conflict'), '2026-10-03T01:00:00.000Z');
  const r = w.look(); assert.deepEqual(r.refused.map(x => x.name), ['damaged.ograf.zip', 'conflict.ograf.zip']); assert.match(r.refused[0].words, /damaged/); assert.match(r.refused[1].words, /new version/); assert.equal(w.gfx().file.id, f.id); assert.deepEqual(w.cells(), cells);
  assert.equal(w.look().refused.length, 2, 'said again, not read again');
  const n = w.drop('matchup v2.ograf.zip', PK('replaced'), '2026-10-04T00:00:00.000Z'); assert.deepEqual(w.look().changed, ['synthetic-matchup']);
  assert.deepEqual([w.gfx().version, w.gfx().file.id, w.gfx().on.length], ['1.1.0', n.id, 1], 'on the same games'); w.look(true); assert.equal(w.gfx().file.id, n.id, 'the older copy never comes back');
  n.bytes = PK('damaged'); n.mod = '2026-10-05T00:00:00.000Z'; w.look(); assert.equal(w.gfx().problem.detail, 'checksums_mismatch'); n.bytes = PK('replaced'); w.look(); assert.equal(w.gfx().problem, null);
  n.setTrashed(true); w.look(); assert.deepEqual([w.gfx().version, w.gfx().file.id, w.gfx().problem], ['1.0.0', f.id, null], 'the older copy still in the folder counts again');
  f.setTrashed(true); w.look(); eq(w.gfx().problem, { code:'MISSING_FILE', detail:'trashed' }); assert.equal(w.errors.length, 0, w.errors.join());
});
test('graphics server: a package already taken in isn’t a new file in PiRaiders Imports; one not read yet, or refused, is', () => {
  const w = server([]), names = () => clone(w.gas.apiSendWaiting({ full:true })).files.map(f => f.name).sort(), n = () => w.gas.apiSendWaiting({}).n;
  w.drop('matchup.ograf.zip', PK('valid'), '2026-10-02T00:00:00.000Z'); w.file('roster.csv', w.imports, { mime:'text/csv' });
  assert.deepEqual(names(), ['matchup.ograf.zip', 'roster.csv'], 'not read yet');
  w.look(); assert.deepEqual(names(), ['roster.csv']); assert.equal(n(), 1);
  w.drop('matchup v2.ograf.zip', PK('replaced'), '2026-10-04T00:00:00.000Z'); w.drop('damaged.ograf.zip', PK('damaged'), '2026-10-05T00:00:00.000Z'); w.look();
  assert.deepEqual(names(), ['damaged.ograf.zip', 'roster.csv'], 'the copy it replaced isn’t new either');
  delete w.props.PR_GFX_SEEN; assert.ok(!names().includes('matchup v2.ograf.zip'), 'the graphic’s own row is enough');
});
test('graphics server: a package with a student’s name, or one too big, stays out', () => {
  const w = server([]); w.drop('Zed Quill.ograf.zip', PK('valid')); w.drop('b.ograf.zip', F.pack({ manifest:F.manifest({ name:'Quill, Zed' }) })); const m = F.manifest(); m.schema.properties.title.default = 'ZED QUILL'; w.drop('c.ograf.zip', F.pack({ manifest:m }));
  w.drop('d.ograf.zip', Buffer.alloc(41943041)); const r = w.look(); assert.deepEqual(r.added, []); assert.equal(r.refused.filter(x => /student’s name/.test(x.words)).length, 3); assert.equal(r.refused.filter(x => /too big/.test(x.words)).length, 1);
});
test('graphics server: lineups go out with the event catalog, once, and a change makes one new generation', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look(); assert.equal(w.publish().graphics, undefined); assert.equal(w.under('graphics').length, 0, 'not assigned: nothing is sent');
  w.put({ ...w.gfx(), on:[place({ typed:{ title:'HOMECOMING' } })] }); const r = w.publish(); assert.ok(r.graphics >= 2); assert.match(r.message, /graphics for/);
  const a = w.lineup('EV0014'), cat = w.json('graphics › catalog.json'), sha = F.sha(PK('valid'));
  assert.deepEqual(S.check('graphics-lineup', a.doc), []); assert.deepEqual(S.check('graphics-current', a.cur), []); assert.deepEqual(S.check('graphics-catalog', cat), []); assert.equal(a.cur.lineupSha256, C.engineSha256(C.engineJson(a.doc)));
  const pk = w.under('graphics › packages'); assert.deepEqual(pk.map(([, x]) => x.name), [sha + '.ograf.zip']); assert.ok(pk[0][1].bytes.equals(PK('valid'))); assert.equal(a.doc.packages[0].deliveryPath, 'graphics/packages/' + sha + '.ograf.zip');
  assert.ok(!cat.events.some(e => e.eventKey === 'EV0003'), 'a game over two weeks ago is left out');
  const tree = w.tree(), texts = () => w.under('').filter(([n]) => !/highwater/.test(n)).map(([n, x]) => n + (x.text || '')).join('\n'), was = texts(); assert.equal(w.publish().message, 'Nothing changed since the last publish.'); assert.deepEqual(w.tree(), tree); assert.equal(texts(), was, 'a quiet run writes nothing');
  w.put({ ...w.gfx(), on:[place({ typed:{ title:'SENIOR NIGHT' } })] }); w.publish(); const b = w.lineup('EV0014'); assert.equal(b.cur.generationSequence, 2); assert.equal(b.doc.items[0].typed.title, 'SENIOR NIGHT'); assert.notEqual(b.cur.playbackFingerprint, a.cur.playbackFingerprint); assert.equal(w.json('graphics › catalog.json').graphicsCatalogSequence, 2);
  w.drop('v2.ograf.zip', PK('replaced'), '2026-10-08T00:00:00.000Z'); w.look(); w.publish(); const c = w.lineup('EV0014'); assert.equal(c.doc.items[0].graphicVersion, '1.1.0'); assert.equal(c.doc.items[0].itemKey, a.doc.items[0].itemKey);
  w.put({ ...w.gfx(), on:[] }); w.publish(); const d = w.lineup('EV0014'); assert.equal(d.cur.lineupState, 'removed'); assert.equal(d.cur.generationSequence, 4); assert.equal(w.json('graphics › catalog.json').events.find(e => e.eventKey === 'EV0014').lineups[0].lineupState, 'removed');
  delete w.props.PR_FEED_COUNTERS; w.put({ ...w.gfx(), on:[place()] }); w.publish(); assert.equal(w.lineup('EV0014').cur.generationSequence, 5, 'a number is never used twice'); assert.equal(w.errors.length, 0, w.errors.join());
});
test('graphics server: a playback PC that stops saying it can keeps what it has', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look(); w.can(null); w.put({ ...w.gfx(), on:[place()] }); w.publish(); assert.equal(w.under('graphics').length, 0);
  w.can(PLAYS); w.publish(); const was = w.lineup('EV0014').cur, cat = w.json('graphics › catalog.json'); w.can(null); w.put({ ...w.gfx(), on:[place({ output:3 })] }); w.publish(); eq(w.lineup('EV0014').cur, was);
  w.put({ ...w.gfx(), on:[] }); w.publish(); eq(w.lineup('EV0014').cur, was); eq(w.json('graphics › catalog.json').events, cat.events); w.can(PLAYS); w.publish(); assert.equal(w.lineup('EV0014').cur.lineupState, 'removed');
});
test('graphics server: a file that changed since it was checked is never sent, and a wrong copy is replaced', () => {
  const w = server([]), f = w.drop('matchup.ograf.zip', PK('valid')); w.look(); w.put({ ...w.gfx(), on:[place()] }); f.bytes = PK('damaged'); const r = w.publish(); assert.equal(r.graphics, undefined); assert.equal(w.under('graphics › packages').length, 0); assert.ok(!('PR_GFX_LOOK' in w.props), 'looked at again before the next run');
  w.look(); w.publish(); const d = w.lineup('EV0014').doc; assert.equal(d.lineupState, 'incomplete'); assert.equal(d.items[0].problem.detail, 'checksums_mismatch');
  f.bytes = PK('valid'); w.look(); w.publish(); const copy = w.under('graphics › packages')[0][1]; copy.bytes = Buffer.from('broken'); w.put({ ...w.gfx(), on:[place({ output:1 })] }); w.publish();
  const now = w.under('graphics › packages'); assert.equal(now.length, 1); assert.ok(now[0][1].bytes.equals(PK('valid')));
});
test('graphics server: a problem with the graphics never holds the media back', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look(); w.put({ ...w.gfx(), on:[place()] }); w.gas.graphicsPrepare_ = () => { throw new Error('Drive said no'); }; const r = w.publish(); assert.ok(r.catalogSequence > 0); assert.equal(w.under('graphics').length, 0); assert.match(w.errors.join(), /Drive said no/);
});
test('graphics server: an error while the graphics are written leaves the media published', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look(); w.put({ ...w.gfx(), on:[place()] });
  const flush = w.gas.feedFlush_; w.gas.feedFlush_ = (T, a, b) => { if (Object.keys(b).some(p => /^graphics\//.test(p) && a[p] !== b[p])) throw new Error('Drive said no'); return flush(T, a, b); };
  assert.ok(w.publish().catalogSequence > 0); assert.ok(w.json('catalog.json').events.length); assert.match(w.errors.join(), /Drive said no/); w.gas.feedFlush_ = flush; w.errors.length = 0;
  assert.ok(w.publish().ok); assert.equal(w.lineup('EV0014').cur.lineupState, 'complete'); assert.deepEqual(S.check('graphics-catalog', w.json('graphics › catalog.json')), []);
});
test('graphics server: a stopped look or a passing Drive error never condemns a good package', () => {
  const w = server([]), f = w.drop('matchup.ograf.zip', PK('valid')), lock = w.gas.feedLocked_; w.gas.feedLocked_ = () => { throw new Error('Another save is running'); }; assert.throws(() => w.look(), /Another save/); w.gas.feedLocked_ = lock;
  assert.deepEqual(w.look().added, ['synthetic-matchup']); w.put({ ...w.gfx(), on:[place()] }); w.publish();
  f.parent = w.root; w.failDrive = x => { if (x.id === f.id) throw new Error('User Rate Limit Exceeded'); }; w.look(); assert.equal(w.gfx().problem, null, 'a passing error'); w.failDrive = x => { if (x.id === f.id) throw new Error('File not found: x'); }; w.look(); assert.equal(w.gfx().problem.detail, 'not_found'); w.failDrive = null; w.look(); assert.equal(w.gfx().problem, null);
  w.failDrive = x => { if (/^[0-9a-f]{64}/.test(x.name)) throw new Error('Internal error'); }; w.put({ ...w.gfx(), on:[place({ output:1 })] }); w.publish(); assert.equal(w.under('graphics › packages').length, 1, 'nothing is thrown away'); assert.equal(w.lineup('EV0014').doc.items[0].output, 2);
  w.failDrive = null; w.publish(); assert.equal(w.lineup('EV0014').doc.items[0].output, 1);
});
test('graphics server: a package that stops the run is left alone after two tries, until he asks', () => {
  const w = server([]), f = w.drop('matchup.ograf.zip', PK('valid')), md5 = require('node:crypto').createHash('md5').update(PK('valid')).digest('hex'), seen = (n, ago) => { w.props.PR_GFX_SEEN = JSON.stringify({ [f.id]:{ m:md5, d:'trying', at:w.ms - ago, n } }); };
  seen(1, 1000); eq(w.look(), { folder:true, added:[], changed:[], refused:[] }, 'another look is reading it'); seen(2, 600000); assert.match(w.look().refused[0].words, /too big/); assert.deepEqual(w.look(true).added, ['synthetic-matchup']);
});
test('graphics server: a copy that lost to one now gone counts again', () => {
  const w = server([]), a = w.drop('matchup.ograf.zip', PK('valid'), '2026-10-01T00:00:00.000Z'); w.look(); const b = w.drop('matchup (1).ograf.zip', PK('valid'), '2026-10-02T00:00:00.000Z'); w.look(); assert.equal(w.gfx().file.id, a.id); a.setTrashed(true); w.look(); assert.deepEqual([w.gfx().file.id, w.gfx().problem], [b.id, null]);
  const c = w.drop('v2.ograf.zip', PK('replaced'), '2026-10-04T00:00:00.000Z'); w.look(); w.drop('v1 again.ograf.zip', PK('valid'), '2026-10-03T00:00:00.000Z'); w.look(); assert.equal(w.gfx().file.id, c.id);
  c.bytes = Buffer.from('junk'); w.look(); assert.equal(w.gfx().problem.detail, 'not_a_package'); const d = w.drop('v2 again.ograf.zip', PK('replaced'), '2026-10-04T00:00:00.000Z'); w.look(); assert.deepEqual([w.gfx().file.id, w.gfx().problem], [d.id, null], 'a good copy as another file repairs it');
  const k = C.GRAPHIC_KEY + 'synthetic-matchup'; c.setTrashed(true); d.setTrashed(true); w.drop('v2.ograf.zip', PK('replaced'), '2026-10-05T00:00:00.000Z'); w.look(); w.save({ table:'Settings', key:k, before:w.row('Settings', k), after:null }); w.look(); assert.equal(w.gfx(), null, 'removed stays removed'); w.look(true); assert.equal(w.gfx().version, '1.1.0', 'until he asks');
});
test('graphics server: a run that is stopped, or a Sheet that can’t be written, loses nothing', () => {
  const w = server([]), g = w.drop('good.ograf.zip', PK('valid'), '2026-10-01T00:00:00.000Z'), bad = w.drop('bad.ograf.zip', F.pack({ manifest:F.manifest({ id:'other' }) }), '2026-10-02T00:00:00.000Z'), read = w.gas.graphicsRead_, set = w.gas.feedSet_;
  w.gas.graphicsRead_ = (f, M) => { if (f.id !== bad.id) return read(f, M); w.gas.feedSet_ = () => {}; throw Object.assign(new Error('stopped')); }; const lock = w.gas.feedLocked_; w.gas.feedLocked_ = () => { throw new Error('stopped'); };
  for (let i = 0; i < 2; i++) { assert.throws(() => w.look()); w.gas.feedSet_ = set; w.ms += 600000; }
  w.gas.graphicsRead_ = read; w.gas.feedLocked_ = lock; const r = w.look(); assert.deepEqual(r.added, ['synthetic-matchup']); assert.deepEqual(r.refused.map(x => x.name), ['bad.ograf.zip'], 'only the one that stopped it');
  g.bytes = PK('replaced'); g.mod = '2026-10-06T00:00:00.000Z'; w.props.PR_GFX_SEEN = JSON.stringify({ [g.id]:{ m:require('node:crypto').createHash('md5').update(g.bytes).digest('hex'), d:'trying', at:0, n:2 } }); w.look(); assert.equal(w.gfx().problem.detail, 'too_large'); w.look(true); assert.deepEqual([w.gfx().problem, w.gfx().version], [null, '1.1.0'], 'his press reads it again');
  const x = server([]), write = x.gas.dbWrite_; x.drop('matchup.ograf.zip', PK('valid')); x.gas.dbWrite_ = () => { throw new Error('no'); }; assert.throws(() => x.look()); x.gas.dbWrite_ = write; assert.deepEqual(x.look().added, ['synthetic-matchup']);
});
test('graphics server: the graphics catalog follows the game, and drops a name that became a student’s', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look(); w.put({ ...w.gfx(), on:[place()] }); w.publish(); w.put({ ...w.gfx(), on:[] }); w.publish();
  const ev = w.row('Events', 'EV0014'); w.save({ table:'Events', key:'EV0014', before:ev, after:{ ...ev, 'Event Start':'18:00', 'Event Name':'Zed Quill Night' } }); w.publish();
  const of = p => w.json(p).events.find(e => e.eventKey === 'EV0014'), g = of('graphics › catalog.json'); eq(g.timing, of('catalog.json').timing); assert.equal(g.lineups[0].lineupState, 'removed'); assert.equal(g.displayName, '');
});
test('graphics server: the nightly clean-up keeps a package while a kept lineup names it', () => {
  const w = server([]); w.drop('matchup.ograf.zip', PK('valid')); w.look();
  for (let i = 0; i < 6; i++) { w.put({ ...w.gfx(), on:[place({ typed:{ title:'Take ' + i } })] }); w.publish(); }
  const gens = () => w.under('graphics › lineups › ' + C.graphicLineupId([YEAR, 'EV0014', 'ENG', 'graphics'])).filter(([n]) => /lineup\.json$/.test(n)).length; assert.equal(gens(), 6);
  w.ms += 30 * 86400000; const r = w.gas.sweepRun_({ force:true }); assert.ok(!r.error, r.error); assert.equal(gens(), 4, 'the current one and the three before it'); assert.equal(w.under('graphics › packages').length, 1);
});
