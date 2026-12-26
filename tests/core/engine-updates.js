const crypto = require('crypto');
const S = require('./_shared.js');
const { T, assert, C } = S;
const deq = assert.deepStrictEqual;
const hex = s => crypto.createHash('sha256').update(s).digest('hex');

function manifest(o) {
  o = o || {};
  const parts = (o.sizes || [40000000, 40000000, 21234567]).map((b, i) => ({ name: 'PiRaiders-' + (o.version || '1.4.2') + '-win-x64.zip.' + String(i + 1).padStart(3, '0'), bytes: b, sha256: hex('part' + i + (o.version || '')) }));
  const m = { format: 'piraiders-engine-release', formatVersion: 1, version: o.version || '1.4.2', commit: 'a'.repeat(40),
    build: { name: 'PiRaiders-Development-win-x64.zip', bytes: parts.reduce((s, p) => s + p.bytes, 0), sha256: hex('build' + (o.version || '1.4.2')) }, partBytesMax: 40000000, parts };
  if (o.pack) m.pack = Object.assign({ name: 'PiRaiders-' + m.version + '-pack.zip', bytes: 123456, sha256: hex('pack'), appliesTo: '1.4.1', appliesToBuildSha256: hex('build1.4.1') }, o.pack);
  return m;
}

T('Q-079: release manifest format 1 is read rule for rule as the Engine’s validManifest (agreed as written, Dec 4)', () => {
  assert.ok(C.engineReleaseOk(manifest()), 'a full build');
  assert.ok(C.engineReleaseOk(manifest({ pack: {} })), 'with its update pack');
  const bad = [
    ['an extra key', m => { m.note = 'x'; }], ['no parts', m => { m.parts = []; }], ['another format', m => { m.format = 'x'; }], ['format 2', m => { m.formatVersion = 2; }],
    ['a version with a space', m => { m.version = '1.4 2'; }], ['a short commit', m => { m.commit = 'abc'; }], ['upper-case hex', m => { m.build.sha256 = m.build.sha256.toUpperCase(); }],
    ['a part over the limit', m => { m.partBytesMax = 40000001; }], ['a part bigger than partBytesMax', m => { m.partBytesMax = 30000000; }],
    ['the sum isn’t the build', m => { m.build.bytes += 1; }], ['a folder in a name', m => { m.parts[0].name = 'x/y.zip'; }], ['a device name', m => { m.parts[0].name = 'CON.zip'; }],
    ['a trailing dot', m => { m.parts[0].name = 'part.'; }], ['the manifest’s own name', m => { m.parts[0].name = 'release-manifest.json'; }],
    ['two names alike ignoring case', m => { m.parts[1].name = m.parts[0].name.toUpperCase(); }], ['a note’s name', m => { m.parts[0].name = 'complete-x.json'; }],
    ['100 parts', m => { m.parts = Array.from({ length: 100 }, (_, i) => ({ name: 'p' + i, bytes: 1, sha256: 'b'.repeat(64) })); m.build.bytes = 100; }],
    ['a pack named like a part', m => { m.pack = { name: m.parts[0].name, bytes: 1, sha256: 'c'.repeat(64), appliesTo: '1.4.1', appliesToBuildSha256: 'd'.repeat(64) }; }],
    ['a pack over 40 MB', m => { m.pack = { name: 'pack.zip', bytes: 40000001, sha256: 'c'.repeat(64), appliesTo: '1.4.1', appliesToBuildSha256: 'd'.repeat(64) }; }],
    ['a pack missing a key', m => { m.pack = { name: 'pack.zip', bytes: 1, sha256: 'c'.repeat(64), appliesTo: '1.4.1' }; }],
    ['a fraction of a byte', m => { m.parts[2].bytes += 0.5; m.build.bytes += 0.5; }]
  ];
  bad.forEach(([what, f]) => { const m = manifest(); f(m); assert.equal(C.engineReleaseOk(m), false, what); });
  assert.equal(C.engineReleaseOk(null), false); assert.equal(C.engineReleaseOk([]), false);
  assert.ok(C.engineReleaseOk(manifest({ version: '1.5.0-rc.1' })), 'a pre-release version');
});

T('Q-079: the pack only when it applies to a version already in Drive (same build), else the full parts; the newest full build and the packs since are kept', () => {
  const m = manifest({ pack: {} });
  const full = C.engineUpdPick(m, []);
  deq([full.kind, full.appliesTo, full.files.length, full.files[0].name], ['full', null, 3, 'PiRaiders-1.4.2-win-x64.zip.001']);
  deq(C.engineUpdPick(m, [{ version: '1.4.1', kind: 'full', buildSha256: hex('other') }]).kind, 'full', 'another build of 1.4.1');
  const pk = C.engineUpdPick(m, [{ version: '1.4.1', kind: 'full', buildSha256: hex('build1.4.1') }]);
  deq([pk.kind, pk.appliesTo, pk.files.map(f => f.name)], ['pack', '1.4.1', ['PiRaiders-1.4.2-pack.zip']]);
  deq(C.engineUpdPick(manifest(), [{ version: '1.4.1', kind: 'full', buildSha256: hex('build1.4.1') }]).kind, 'full', 'no pack in the release');
  deq(C.engineUpdKeep([{ version: '1.4.0', kind: 'full' }, { version: '1.4.1', kind: 'pack' }, { version: '1.4.2', kind: 'full' }, { version: '1.4.3', kind: 'pack' }, { version: '1.4.10', kind: 'pack' }]),
    { keep: ['1.4.2', '1.4.3', '1.4.10'], move: ['1.4.0', '1.4.1'] });
  deq(C.engineUpdKeep([{ version: '1.4.0', kind: 'full' }]), { keep: ['1.4.0'], move: [] });
  deq([C.engineVerCmp('1.10.0', '1.9.9'), C.engineVerCmp('1.5.0-rc.1', '1.5.0'), C.engineVerCmp('1.5.0', '1.5.0'), C.engineVerCmp('2.0.0', '')], [1, -1, 0, 1]);
  deq([C.engineVerCmp('1.0.0-rc.2', '1.0.0-rc.10'), C.engineVerCmp('1.0.0-beta', '1.0.0-rc.1'), C.engineVerCmp('1.0.0-rc', '1.0.0-rc.1')], [-1, -1, -1], 'bug-check: pre-release parts by semver');
});

T('one pairing code: the key’s 13 groups, then a group with its number and a check (contract 8.2)', () => {
  const secret = Array.from(Buffer.from('8f3a9c1d2e4b5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8', 'hex'));
  const k2 = C.enginePairingCode(secret, 'k2');
  assert.equal(k2, 'R45J YHJO JNPW A4MC SOSL LRWX 5D4Q UGZM HVHF 6YDR QKJ2 JNOG 27UA AAFH', 'the Engine’s and Courier’s tests hold the same example');
  assert.ok(k2.startsWith(C.engineBase32(secret).replace(/(.{4})(?=.)/g, '$1 ')), 'an older version takes the first 13 groups');
  const last = id => C.enginePairingCode(secret, id).slice(-4).split('').reduce((v, c) => v * 32 + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c), 0) >> 6;
  deq(['k1', 'k2', 'k77', 'k9999'].map(last), [1, 2, 77, 9999]);
  ['', 'k0', 'k10000', '2', null].forEach(id => assert.throws(() => C.enginePairingCode(secret, id), /not a pairing key/));
  assert.throws(() => C.enginePairingCode(secret.slice(1), 'k1'), /not a pairing key/);
});

T('Q-079: Fast looks every 10 minutes; Safe once a night between 1:00 and 5:00; Update now and a copy gone wrong look at once', () => {
  const t = Date.UTC(2026, 9, 9, 15, 0);
  assert.ok(C.engineUpdDue({}, 'fast', t, '2026-10-09T10:00:00'), 'never looked');
  assert.equal(C.engineUpdDue({ lookedAt: t - 599999 }, 'fast', t, '2026-10-09T10:00:00'), false);
  assert.ok(C.engineUpdDue({ lookedAt: t - 600000 }, 'fast', t, '2026-10-09T10:00:00'), 'ten minutes on');
  assert.equal(C.engineUpdDue({}, 'safe', t, '2026-10-09T10:00:00'), false, 'Safe never in the day');
  assert.ok(C.engineUpdDue({ nightOf: '2026-10-08' }, 'safe', t, '2026-10-09T01:30:00'), 'Safe at night');
  assert.equal(C.engineUpdDue({ nightOf: '2026-10-09' }, 'safe', t, '2026-10-09T03:30:00'), false, 'once a night');
  assert.equal(C.engineUpdDue({}, 'safe', t, '2026-10-09T05:00:00'), false, 'not after 5');
  assert.ok(C.engineUpdDue({ nightOf: '2026-10-09', lookedAt: t }, 'safe', t, '2026-10-09T14:00:00', true), 'Update now');
  assert.ok(C.engineUpdDue({ lookedAt: t, retry: true }, 'fast', t, '2026-10-09T10:00:00'), 'a part that didn’t match: look again');
});

T('Q-079: the note piraiders-engine-update/1 is signed with the machine’s pairing key like its reports; a changed mode is a different note', () => {
  const secret = C.engineHexBytes('11'.repeat(32)), m = manifest();
  const o = { installationId: '0f1e2d3c-4b5a-4697-8a8b-000000000001', manifest: m, manifestSha256: hex('mf'), kind: 'full', appliesTo: '1.4.1', mode: 'fast', now: false, completedAt: '2026-10-09T15:00:00Z' };
  const n = C.engineUpdNote(o, secret, 'k2');
  deq(Object.keys(n), ['format', 'formatVersion', 'installationId', 'version', 'commit', 'kind', 'buildSha256', 'manifestSha256', 'appliesTo', 'mode', 'now', 'completedAt', 'auth']);
  deq([n.format, n.formatVersion, n.version, n.kind, n.appliesTo, n.mode, n.buildSha256], ['piraiders-engine-update', 1, '1.4.2', 'full', null, 'fast', m.build.sha256]);
  const bare = Object.assign({}, n); delete bare.auth;
  const mac = crypto.createHmac('sha256', Buffer.from(secret)).update(C.engineJcs(bare), 'utf8').digest('hex');
  deq(n.auth, { alg: 'HMAC-SHA256', keyId: 'k2', mac }, 'HMAC-SHA256 over JCS without auth, as 8.2 mode B');
  assert.equal(C.engineUpdNote(Object.assign({}, o, { mode: 'anything' }), secret, 'k2').mode, 'safe', 'only fast is Fast');
  const p = C.engineUpdNote(Object.assign({}, o, { kind: 'pack' }), secret, 'k2'); assert.equal(p.appliesTo, '1.4.1');
  assert.ok(C.engineUpdNoteSame(n, C.engineUpdNote(Object.assign({}, o, { completedAt: '2026-10-10T00:00:00Z' }), secret, 'k2')), 'a later write of the same note');
  assert.equal(C.engineUpdNoteSame(n, C.engineUpdNote(Object.assign({}, o, { mode: 'safe' }), secret, 'k2')), false);
  assert.equal(C.engineUpdNoteSame(n, C.engineUpdNote(o, secret, 'k3')), false, 'a new key');
  assert.equal(C.engineUpdNoteName(o.installationId), 'complete-0f1e2d3c-4b5a-4697-8a8b-000000000001.json');
});

T('Q-079: his switch starts on Fast and stays where he puts it; the row says which, the version it runs and what waits', () => {
  deq([C.engineUpdMode({}, 'BD0010'), C.engineUpdMode({ 'Engine Updates: BD0010': 'Safe' }, 'BD0010'), C.engineUpdMode({ 'Engine Updates: BD0010': 'Fast' }, 'BD0010'), C.engineUpdMode({ 'Engine Updates: BD0009': 'Safe' }, 'BD0010')],
    ['fast', 'safe', 'fast', 'fast']);
  const w = u => C.engineUpdWords(u);
  deq(w({ mode: 'fast', running: '1.4.2', newest: { version: '1.4.2' } }), { mode: 'Updates: Fast (testing)', line: 'Engine 1.4.2 · up to date', problem: '' });
  assert.equal(w({ mode: 'safe', running: '1.4.1', newest: { version: '1.4.2' } }).line, 'Engine 1.4.1 · 1.4.2 waiting for tonight');
  assert.equal(w({ mode: 'safe', running: '1.4.1', newest: { version: '1.4.2' } }).mode, 'Updates: Safe');
  assert.equal(w({ mode: 'fast', running: '1.4.1', newest: { version: '1.4.2' } }).line, 'Engine 1.4.1 · 1.4.2 installs in the next few minutes');
  assert.equal(w({ mode: 'safe', now: true, running: '1.4.1', newest: { version: '1.4.2' } }).line, 'Engine 1.4.1 · 1.4.2 installs in the next few minutes', 'Update now');
  assert.equal(w({ mode: 'fast', running: '1.4.2', fetching: { version: '1.4.3', done: 5, total: 12 } }).line, 'Engine 1.4.2 · getting 1.4.3 (5 of 12 parts)', 'no claim while a newer one is copied');
  assert.equal(w({ mode: 'fast', running: '1.4.2', newest: { version: '1.4.2' }, fetching: { version: '1.4.3', done: 5, total: 12 } }).line, 'Engine 1.4.2 · getting 1.4.3 (5 of 12 parts)');
  assert.equal(w({ mode: 'fast', running: '1.4.2' }).line, 'Engine 1.4.2', 'nothing to compare with');
  assert.equal(w({ mode: 'fast', running: '1.4.1', newest: { version: '1.4.0-build.500' }, fetching: { version: '1.4.1-build.535', done: 5, total: 12 } }).line, 'Engine 1.4.1 · getting 1.4.1-build.535 (5 of 12 parts)');
  const bare = 'Engine 1.4.1 · it doesn’t say which build, so it may be out of date · 1.4.1-build.535 ready in Drive';
  for (const now of [false, true]) assert.equal(w({ mode: 'fast', now, running: '1.4.1', newest: { version: '1.4.1-build.535' } }).line, bare);
  assert.equal(w({ mode: 'fast', running: '1.4.1-build.534', newest: { version: '1.4.1-build.535' } }).line, 'Engine 1.4.1-build.534 · 1.4.1-build.535 installs in the next few minutes');
  assert.equal(w({ mode: 'fast', running: '1.4.1-build.535', newest: { version: '1.4.1-build.535' } }).line, 'Engine 1.4.1-build.535 · up to date');
  deq([C.engineBuildUnknown('1.4.1', '1.4.1-build.535'), C.engineBuildUnknown('1.4.10', '1.4.1-build.5'), C.engineBuildUnknown('1.4.2', '1.4.1-build.5'), C.engineBuildUnknown('1.4.1', '1.4.1')], [true, false, false, false]);
  assert.equal(w({ mode: 'fast', running: '', newest: { version: '1.4.2' } }).line, 'Engine version not reported yet · 1.4.2 ready in Drive');
  assert.equal(w({ mode: 'fast', running: '1.4.3', newest: { version: '1.4.2' } }).line, 'Engine 1.4.3 · up to date', 'installed by hand, newer');
  assert.match(w({ mode: 'fast', running: '1.4.2', error: { code: 'PART' } }).problem, /didn’t match its checksum.*fetches it again/);
  assert.match(w({ mode: 'fast', running: '1.4.2', error: { code: 'FETCH' } }).problem, /^Couldn’t reach the Engine’s builds on GitHub/);
  assert.equal(w({ error: { code: 'constructor' } }).problem, '', 'an unknown code says nothing');
});

T('Q-079: the newest applied report’s engineVersion is kept (every report carries it); a report set aside doesn’t count', () => {
  const secret = C.engineHexBytes('22'.repeat(32)), id = '0f1e2d3c-4b5a-4697-8a8b-000000000009';
  let n = 0;
  const msg = (seq, ver, at) => ({ contractVersion: 'piraiders-engine-report/1', messageId: '9b2f6c1e-3d4a-4f5b-8c6d-' + String(++n).padStart(12, '0'), installationId: id, reportEpoch: 1, reportSequence: seq,
    observedAt: at, engineVersion: ver, feedId: '123e4567-e89b-42d3-a456-426614174000', epoch: 1, kind: 'heartbeat', engine: { catalogSequence: null, rebindRequired: false, waitingCount: 0 } });
  const file = (m, s) => ({ name: C.engineReportName(m), bytes: Array.from(Buffer.from(JSON.stringify(C.engineReportSign(m, s, 'k1')))), seenAt: Date.UTC(2026, 9, 9, 13) });
  const ctx = { installationId: id, mode: 'B', key: { keyId: 'k1', secret }, feedId: '123e4567-e89b-42d3-a456-426614174000', epoch: 1, published: () => true, nowMs: Date.UTC(2026, 9, 9, 15), rows: [], received: '2026-10-09T10:00:00' };
  const r = C.engineIngest([file(msg(1, '1.4.1', '2026-10-09T09:00:00-05:00'), secret), file(msg(2, '1.4.2', '2026-10-09T09:30:00-05:00'), secret), file(msg(3, '9.9.9', '2026-10-09T09:40:00-05:00'), C.engineHexBytes('00'.repeat(32)))], ctx);
  deq(r.engineVersion, { v: '1.4.2', at: '2026-10-09T09:30:00-05:00' });
});
