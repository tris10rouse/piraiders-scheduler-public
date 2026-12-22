const crypto = require('crypto');
const S = require('./_shared.js');
const { T, assert, C } = S;
const deq = assert.deepStrictEqual;
const hex = s => crypto.createHash('sha256').update(s).digest('hex');

function manifest(o) {
  o = o || {};
  const v = o.version || '0.3.0-build.41';
  const parts = [30000000, 1234567].map((b, i) => ({ name: 'PiRaiders-Courier-' + v + '-win-x64.zip.' + String(i + 1).padStart(3, '0'), bytes: b, sha256: hex('part' + i + v) }));
  return { format: o.format || 'piraiders-courier-release', formatVersion: 1, version: v, commit: 'b'.repeat(40),
    build: { name: 'PiRaiders-Courier-win-x64.zip', bytes: parts.reduce((s, p) => s + p.bytes, 0), sha256: hex('build' + v) }, partBytesMax: 40000000, parts };
}

T('Q-095: the courier’s release manifest is format 1 under its own name; neither product’s manifest passes as the other’s', () => {
  assert.equal(C.COURIER_UPD.format, 'piraiders-courier-release');
  assert.equal(C.COURIER_UPD.note, 'piraiders-courier-update');
  assert.ok(C.engineReleaseOk(manifest(), C.COURIER_UPD.format), 'a courier build');
  assert.equal(C.engineReleaseOk(manifest(), C.ENGINE_UPD.format), false, 'never taken for an Engine build');
  assert.equal(C.engineReleaseOk(manifest()), false, 'the Engine’s reader by default');
  assert.equal(C.engineReleaseOk(manifest({ format: 'piraiders-engine-release' }), C.COURIER_UPD.format), false, 'an Engine build is never a courier build');
  const m = manifest(); m.parts[0].name = 'CON.zip'; assert.equal(C.engineReleaseOk(m, C.COURIER_UPD.format), false, 'the same name rules');
  deq([C.engineVerCmp('0.3.0-build.41', '0.3.0-build.40'), C.engineVerCmp('0.3.0-build.100', '0.3.0-build.99'), C.engineVerCmp('0.4.0-build.101', '0.3.0-build.100')], [1, 1, 1],
    'the courier’s versions (<package version>-build.<count>) go up build by build');
});

T('Q-095: the courier’s note is piraiders-courier-update/1, signed with that machine’s pairing key like the Engine’s', () => {
  const key = Buffer.alloc(32, 7), o = { installationId: '0f1e2d3c-4b5a-4968-a7b6-c5d4e3f2a1b0', manifest: manifest(), manifestSha256: hex('m'), kind: 'full', appliesTo: null, mode: 'fast', now: true, completedAt: '2026-10-09T15:00:00Z' };
  const n = C.engineUpdNote(o, Array.from(key), 'k2', C.COURIER_UPD.note);
  deq([n.format, n.formatVersion, n.version, n.kind, n.mode, n.now, n.appliesTo, n.auth.keyId], ['piraiders-courier-update', 1, '0.3.0-build.41', 'full', 'fast', true, null, 'k2']);
  const bare = Object.assign({}, n); delete bare.auth;
  assert.equal(n.auth.mac, crypto.createHmac('sha256', key).update(C.engineJcs(bare), 'utf8').digest('hex'));
  assert.equal(C.engineUpdNote(o, Array.from(key), 'k2').format, 'piraiders-engine-update', 'the Engine’s note stays as it was');
  assert.equal(C.engineUpdNote(Object.assign({}, o, { mode: 'whatever' }), Array.from(key), 'k2', C.COURIER_UPD.note).mode, 'safe', 'anything but fast is safe');
});

T('Q-095: his switch on a courier row is its own setting (blank = Fast); the row’s words say Courier', () => {
  assert.equal(C.COURIER_UPD_PREFIX, 'Courier Updates: ');
  deq([C.courierUpdMode({}, 'BD0009'), C.courierUpdMode({ 'Courier Updates: BD0009': 'Safe' }, 'BD0009'), C.courierUpdMode({ 'Engine Updates: BD0009': 'Safe' }, 'BD0009')], ['fast', 'safe', 'fast'],
    'the Engine’s switch never moves the courier’s');
  assert.equal(C.engineUpdMode({ 'Courier Updates: BD0010': 'Safe' }, 'BD0010'), 'fast', 'nor the courier’s the Engine’s');
  const w = u => C.engineUpdWords(Object.assign({ product: 'courier' }, u));
  deq(w({ mode: 'fast', running: '0.3.0-build.40', newest: { version: '0.3.0-build.41' } }).line, 'Courier 0.3.0-build.40 · 0.3.0-build.41 installs in the next few minutes');
  deq(w({ mode: 'safe', running: '0.3.0-build.40', newest: { version: '0.3.0-build.41' } }).line, 'Courier 0.3.0-build.40 · 0.3.0-build.41 waiting for tonight');
  deq(w({ mode: 'fast', running: '0.3.0-build.41', newest: { version: '0.3.0-build.41' } }).line, 'Courier 0.3.0-build.41 · up to date');
  deq(w({ running: '', newest: null, fetching: { version: '0.3.0-build.42', done: 1, total: 2 } }).line, 'Courier version not reported yet · getting 0.3.0-build.42 (1 of 2 parts)');
  assert.equal(w({ mode: 'safe' }).mode, 'Updates: Safe');
  assert.match(w({ error: { code: 'DRIVE' } }).problem, /PiRaiders Broadcast Exchange › Courier updates/);
  assert.match(w({ error: { code: 'FETCH' } }).problem, /courier’s builds on GitHub/);
  assert.match(w({ error: { code: 'NO_KEY' } }).problem, /Paste a GitHub key/);
  assert.match(w({ error: { code: 'KEY' } }).problem, /GitHub refused the key/);
  assert.equal(C.engineUpdWords({ running: '1.4.1', newest: { version: '1.4.2' }, mode: 'fast' }).line, 'Engine 1.4.1 · 1.4.2 installs in the next few minutes', 'the Engine’s words stay');
  assert.match(C.engineUpdWords({ error: { code: 'DRIVE' } }).problem, /› Engine updates/);
  assert.equal(C.engineUpdWords({ error: { code: 'NO_KEY' } }).problem, '', 'the Engine needs no key');
});

T('Q-095: the key: what the page sees (never the key), and the reminder two weeks before it expires', () => {
  const kw = C.courierKeyWords;
  deq(kw(null, '2026-10-09'), { line: 'No key yet', problem: '', soon: false, saved: false });
  deq(kw({ saved: true, works: true, expires: '' }, '2026-10-09').line, 'Key saved · works');
  deq(kw({ saved: true, works: true, expires: '2027-06-30' }, '2026-10-09').line, 'Key saved · works · expires Jun 30, 2027');
  const soon = kw({ saved: true, works: true, expires: '2026-10-20' }, '2026-10-09');
  deq([soon.soon, soon.line], [true, 'Key saved · works · expires Tue Oct 20']);
  assert.match(soon.problem, /expires in 11 days/);
  const gone = kw({ saved: true, works: true, expires: '2026-10-08' }, '2026-10-09');
  deq(gone.soon, true); assert.match(gone.problem, /expired on Thu Oct 8/);
  assert.match(kw({ saved: true, works: false, why: 'KEY', expires: '' }, '2026-10-09').problem, /GitHub refused the key/);
  assert.match(kw({ saved: true, works: false, why: 'REPO', expires: '' }, '2026-10-09').problem, /can’t read piraiders-courier/);
  assert.equal(C.courierKeyRow({ saved: true, works: true, expires: '2026-10-24' }, '2026-10-09'), null, '15 days: not yet');
  const r = C.courierKeyRow({ saved: true, works: true, expires: '2026-10-23' }, '2026-10-09');
  deq([r.id, r.level, r.title], ['courierkey:warn:2026-10-23', 'warn', 'The GitHub key for courier updates expires Fri Oct 23']);
  assert.match(r.sub, /Make a new one/);
  deq(C.courierKeyRow({ saved: true, works: false, why: 'KEY' }, '2026-10-09').level, 'bad');
  assert.equal(C.courierKeyRow(null, '2026-10-09'), null, 'no key: no reminder (the row says so)');
});

T('Q-095: a pasted key is checked for its shape (fine-grained or classic); GitHub’s expiry header becomes a date', () => {
  const fine = 'github_pat_' + '11ABCDEFG0'.repeat(3) + '_' + 'x'.repeat(59), classic = 'ghp_' + 'A1b2C3d4E5'.repeat(3) + 'zzzzzz';
  deq([C.courierKeyShape(fine), C.courierKeyShape(' ' + classic + '\n'), C.courierKeyShape('sk-ant-abc'), C.courierKeyShape('github_pat_short'), C.courierKeyShape('')], [fine, classic, '', '', '']);
  deq([C.courierKeyExpiry('2027-06-30 00:00:00 -0500'), C.courierKeyExpiry('2027-06-30 05:00:00 UTC'), C.courierKeyExpiry(''), C.courierKeyExpiry('soon')], ['2027-06-30', '2027-06-30', '', '']);
});

const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, '..', '..', 'docs', 'engine', 'courier', 'fixtures', 'updates');
T('Q-095: the agreed fixtures: every manifest case read as expected (M1-M5), strict bytes and all', () => {
  const dir = path.join(FIX, 'manifests'), cases = fs.readdirSync(dir).sort();
  assert.ok(cases.length >= 34, 'every case');
  const wrong = cases.filter(c => { const want = JSON.parse(fs.readFileSync(path.join(dir, c, 'expected.json'), 'utf8')).valid; return (C.courierReleaseRead(fs.readFileSync(path.join(dir, c, 'release-manifest.json'))) !== null) !== want; });
  deq(wrong, []);
});
T('Q-095: the agreed fixtures: every ready note with a mode the Scheduler writes is exactly the note it makes, signed with the machine’s key', () => {
  const ctx = JSON.parse(fs.readFileSync(path.join(FIX, 'context.json'), 'utf8')), dir = path.join(FIX, 'notes');
  let n = 0;
  fs.readdirSync(dir).sort().forEach(c => {
    const exp = JSON.parse(fs.readFileSync(path.join(dir, c, 'expected.json'), 'utf8')); if (exp.result !== 'ready') return;
    const f = path.join(dir, c, exp.folder), note = JSON.parse(fs.readFileSync(path.join(f, 'complete-' + ctx.installationId + '.json'), 'utf8'));
    if (note.mode !== 'fast' && note.mode !== 'safe') return;
    const mb = fs.readFileSync(path.join(f, 'release-manifest.json')), m = C.courierReleaseRead(mb);
    assert.ok(m, c + ': its manifest reads'); assert.equal(note.manifestSha256, hex(mb), c);
    const made = C.engineUpdNote({ installationId: ctx.installationId, manifest: m, manifestSha256: hex(mb), kind: 'full', appliesTo: null, mode: note.mode, now: note.now, completedAt: note.completedAt },
      Array.from(Buffer.from(ctx.secretHex, 'hex')), ctx.keyId, C.COURIER_UPD.note);
    deq(made, note, c); n++;
  });
  assert.ok(n >= 2, 'Fast, and Safe with Update now');
});
T('Q-095: the courier’s versions are always X.Y.Z-build.N; the build’s own name and a pack for its own version are refused', () => {
  const ok = C.courierReleaseOk;
  assert.ok(ok(manifest()));
  ['1.0.0', '01.2.3-build.1', '0.3.0-build.042', '0.3.0-rc.1', '0.3.0-build.1234567890'].forEach(v => assert.equal(ok(manifest({ version: v })), false, v));
  const m = manifest(); m.build.name = m.parts[1].name.toUpperCase(); assert.equal(ok(m), false, 'the build named as a part (M4)');
  const p = manifest(); p.pack = { name: 'pack.zip', bytes: 1, sha256: 'c'.repeat(64), appliesTo: p.version, appliesToBuildSha256: 'd'.repeat(64) }; assert.equal(ok(p), false, 'a pack for its own version (M5)');
});
T('Q-095 bug-check: an expired key never reads “works”; the day it expires says today; a key GitHub refuses changes the Today row’s id (so it redraws)', () => {
  assert.equal(C.courierKeyWords({ saved: true, works: true, why: '', expires: '2026-10-08' }, '2026-10-09').line, 'Key saved · expires Thu Oct 8');
  assert.match(C.courierKeyWords({ saved: true, works: true, why: '', expires: '2026-10-09' }, '2026-10-09').problem, /^The key expires today\./);
  const warn = C.courierKeyRow({ saved: true, works: true, why: '', expires: '2026-10-20' }, '2026-10-09'), bad = C.courierKeyRow({ saved: true, works: false, why: 'KEY', expires: '2026-10-20' }, '2026-10-09');
  assert.notEqual(warn.id, bad.id);
});
