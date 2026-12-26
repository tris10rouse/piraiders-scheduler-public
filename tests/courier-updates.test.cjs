'use strict';
// The courier's builds from its public releases to the note a machine installs from. GitHub, Drive and Script Properties are stand-ins.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../src/core');

const WEB = 'https://github.com/' + C.COURIER_UPD.repo + '/releases/', SIGNED = 'https://release-assets.githubusercontent.com/f/';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const ID = '11111111-2222-4333-8444-555555555555', HEX = 'ab'.repeat(32);

function release(version, tag = 'courier-' + version) {
  const parts = [Buffer.from('first part ' + version), Buffer.from('second ' + version)], build = Buffer.concat(parts), name = 'piraiders-courier-' + version + '-win-x64.zip';
  const files = {}, list = parts.map((b, i) => { files[name + '.00' + (i + 1)] = b; return { name:name + '.00' + (i + 1), bytes:b.length, sha256:sha(b) }; });
  files['release-manifest.json'] = Buffer.from(JSON.stringify({ format:'piraiders-courier-release', formatVersion:1, version, commit:'c'.repeat(40),
    build:{ name, bytes:build.length, sha256:sha(build) }, partBytesMax:40000000, parts:list }));
  return { tag, files };
}
function blob(bytes, name) { return { bytes:Buffer.from(bytes), name, getBytes() { return this.bytes; }, setName(n) { return blob(this.bytes, n); }, getDataAsString() { return this.bytes.toString(); } }; }
function iter(list) { let i = 0; return { hasNext:() => i < list.length, next:() => list[i++] }; }

function world() {
  const w = { latest:null, all:{}, asked:[], props:{}, folders:{}, badLink:'', n:0 };
  w.publish = r => { w.latest = r.tag; w.all[r.tag] = r.files; };
  const folder = (name, parent) => {
    const f = { id:'F' + (++w.n), name, parent, files:[], dirs:[], getId:() => f.id, getParents:() => iter(f.parent ? [f.parent] : []),
      getFoldersByName:n => iter(f.dirs.filter(d => d.name === n)), getFilesByName:n => iter(f.files.filter(x => x.name === n)),
      createFolder:n => { const d = folder(n, f); f.dirs.push(d); return d; },
      createFile:(a, text) => { const b = typeof a === 'string' ? blob(text, a) : a, file = { name:b.name, b, getBlob:() => file.b, getSize:() => file.b.bytes.length, setContent:t => { file.b = blob(t, file.name); }, setTrashed:() => { f.files = f.files.filter(x => x !== file); } }; f.files.push(file); return file; },
      moveTo:to => { f.parent.dirs = f.parent.dirs.filter(d => d !== f); f.parent = to; to.dirs.push(f); } };
    w.folders[f.id] = f; return f;
  };
  const exchange = folder('PiRaiders Broadcast Exchange', folder('PiRaiders'));
  const reply = (code, headers = {}, bytes = Buffer.alloc(0)) => ({ getResponseCode:() => code, getHeaders:() => headers, getContent:() => bytes, getBlob:() => blob(bytes, 'x') });
  const ctx = vm.createContext({ Core:C, console:{ warn() {} }, dbNow_:() => 'now', dbRead_:() => ({ Boards:[], Settings:[] }), importsTrashed_:() => false,
    feedGet_:k => w.props[k] ? JSON.parse(w.props[k]) : null, feedSet_:(k, v) => { if (v) w.props[k] = JSON.stringify(v); else delete w.props[k]; }, feedLocked_:f => f(),
    feedHex_:b => b, feedLocalOf_:() => '2026-12-22T12:00', feedIso_:() => '2026-12-22T18:00:00Z', feedFolders_:() => ({ exchange }), feedRptStateRead_:() => ({}), feedService_:() => null,
    Utilities:{ getUuid:() => 'run' + (++w.n), DigestAlgorithm:{ SHA_256:1 }, computeDigest:(a, b) => sha(b), newBlob:(b, t, n) => blob(b, n) },
    DriveApp:{ getFolderById:id => w.folders[id] },
    UrlFetchApp:{ fetch(url, o) {
      w.asked.push([url, o]);
      if (url.startsWith(SIGNED)) { const [tag, name] = url.slice(SIGNED.length).split('/'); return reply(200, {}, w.all[tag][name]); }
      if (url === WEB + 'latest/download/release-manifest.json') return w.latest ? reply(302, { Location:WEB + 'download/' + w.latest + '/release-manifest.json' }) : reply(404);
      const [tag, name] = url.slice((WEB + 'download/').length).split('/');
      if (!w.all[tag] || !w.all[tag][name]) return reply(404);
      return reply(302, { Location:w.badLink || SIGNED + tag + '/' + name });
    } } });
  vm.runInContext(fs.readFileSync('gas/EngineUpdates.gs', 'utf8'), ctx);
  ctx.engUpdMachines_ = () => [{ id:ID, board:'BD0001', email:'', same:true, key:{ hex:HEX, keyId:'k1' } }];
  ctx.Core = Object.assign({}, C, { feedOn:() => true });
  w.run = () => ctx.engUpdRun_({ force:true }, ctx.engUpdCourier_());
  w.updates = () => { const d = exchange.dirs.find(x => x.name === 'Courier updates'); return d ? d.dirs : []; };
  w.ctx = ctx;
  return w;
}

test('a public courier release reaches Drive with a signed note, and no key or login is sent', () => {
  const w = world(); w.publish(release('0.2.0-build.6'));
  const out = w.run();
  assert.equal(out.error, ''); assert.equal(out.complete, '0.2.0-build.6');
  assert.deepEqual(w.updates().map(d => d.name), ['0.2.0-build.6']);
  const files = Object.fromEntries(w.updates()[0].files.map(f => [f.name, f.b.bytes]));
  for (const [name, bytes] of Object.entries(w.all['courier-0.2.0-build.6'])) assert.deepEqual(files[name], bytes, name);
  const note = JSON.parse(files['complete-' + ID + '.json']);
  assert.equal(note.format, 'piraiders-courier-update'); assert.equal(note.version, '0.2.0-build.6'); assert.equal(note.kind, 'full');
  assert.equal(note.manifestSha256, sha(files['release-manifest.json']));
  for (const [url, o] of w.asked) { assert.equal(o.followRedirects, false, url); assert.equal(o.headers, undefined, url); }
  assert.equal(w.asked.filter(([u]) => u.includes('/latest/')).length, 1, 'one release for the whole run');
});

test('the first public release replaces a private build; an older release never does', () => {
  const w = world(); w.publish(release('0.1.0-build.900')); w.run();
  w.publish(release('0.2.0-build.6')); assert.equal(w.run().complete, '0.2.0-build.6');
  assert.deepEqual(w.updates().map(d => d.name), ['0.2.0-build.6']);
  w.publish(release('0.2.0-build.5')); assert.equal(w.run().complete, '');
  assert.deepEqual(w.updates().map(d => d.name), ['0.2.0-build.6']);
});

test('nothing is copied before a first release, from another tag, or from a host that isn’t GitHub’s', () => {
  const none = world(); assert.equal(none.run().error, ''); assert.deepEqual(none.updates(), []);
  const other = world(); other.publish(release('0.2.0-build.6', 'engine-0.2.0-build.6')); other.run(); assert.deepEqual(other.updates(), []);
  const bad = world(); bad.publish(release('0.2.0-build.6')); bad.badLink = 'https://github.com.example.invalid/file';
  assert.equal(bad.run().error, 'LINK'); assert.deepEqual(bad.updates(), []);
  assert.ok(!bad.asked.some(([u]) => u === bad.badLink));
  for (const loc of ['https://github.com/someone/else/releases/download/courier-1/x', 'http://github.com/' + C.COURIER_UPD.repo + '/releases/download/t/x', WEB + 'download/a/b/c', ''])
    assert.equal(bad.ctx.curUpdTagOf_(loc), '', loc);
});

test('Update now stays on for an Engine that does not say which build it runs, until it reports the newest one', () => {
  const held = { version:'1.4.1-build.535', commit:'c'.repeat(40), kind:'full', msha:'d'.repeat(64), buildSha256:'e'.repeat(64), folderId:'none' };
  for (const [v, done] of [['1.4.1', []], ['1.4.1-build.534', []], ['1.4.1-build.535', [ID]]]) {
    const w = world(); w.ctx.feedRptStateRead_ = () => ({ [ID]:{ engineVersion:{ v } } });
    const st = { held:[held], now:{ [ID]:true }, wrote:{}, pending:null };
    assert.deepEqual([...w.ctx.engUpdNotes_(st, {}, w.ctx.engUpdMachines_(), {}, w.ctx.engUpdEngine_())], done, v);
    assert.equal(!!st.now[ID], !done.length, v);
  }
});
