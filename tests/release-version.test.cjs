'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { release, pending } = require('../tools/release-version.cjs');
const { whatsNew } = require('../tools/whats_new.js');
const script = path.resolve('tools/release.sh');

function repo(t, version = '2.9.4') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-')), at = f => path.join(dir, f);
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }));
  for (const d of ['gas', 'src/core', 'docs/changes']) fs.mkdirSync(at(d), { recursive:true });
  fs.writeFileSync(at('gas/Code.gs'), `// app\nvar APP_VERSION = '${version}';\n`);
  fs.writeFileSync(at('src/core/00-base.js'), `  var VERSION = '${version}';\n`);
  fs.writeFileSync(at('docs/CHANGELOG.md'), `## [${version}] – 2026-12-01\n\n**For you:** Before.\n`);
  fs.writeFileSync(at('docs/changes/README.md'), 'How to write one.\n');
  return { dir, at, read:f => fs.readFileSync(at(f), 'utf8'), note:(name, body) => fs.writeFileSync(at('docs/changes/' + name), body) };
}

test('waiting notes become one version, features first, and are used up', t => {
  const r = repo(t);
  assert.equal(release(r.dir, '2026-12-22'), '', 'no note: nothing to release');
  assert.match(r.read('gas/Code.gs'), /2\.9\.4/);
  r.note('a-fix.md', 'patch\n**For you:** The fix.\n');
  assert.equal(release(r.dir, '2026-12-22'), '2.9.5');
  r.note('b-fix.md', 'patch\n\n**For you:** Another fix.\r\n'); r.note('c-new.md', 'minor\n**For you:** The feature.\n');
  assert.equal(release(r.dir, '2026-12-23'), '2.10.0');
  assert.match(r.read('gas/Code.gs'), /APP_VERSION = '2\.10\.0';/); assert.match(r.read('src/core/00-base.js'), /VERSION = '2\.10\.0';/);
  assert.match(r.read('docs/CHANGELOG.md'), /^## \[2\.10\.0\] – 2026-12-23\n\n\*\*For you:\*\* The feature\. Another fix\.\n\n## \[2\.9\.5\]/);
  assert.deepEqual(fs.readdirSync(r.at('docs/changes')), ['README.md']);
});

test('a note without a kind or a For you line stops the release and changes nothing', t => {
  for (const body of ['**For you:** No kind.\n', 'major\n**For you:** Wrong kind.\n', 'patch\n', 'patch\n**For you:** One.\n**For you:** Two.\n']) {
    const r = repo(t); r.note('bad.md', body);
    assert.throws(() => release(r.dir, '2026-12-22'), /docs\/changes\/bad\.md/);
    assert.match(r.read('docs/CHANGELOG.md'), /^## \[2\.9\.4\]/);
  }
});

test('the notes waiting in this repository can be shown in What’s new', () => {
  for (const n of pending(path.resolve('.'))) whatsNew(`## [9.9.9] – 2026-12-22\n\n**For you:** ${n.text}\n`);
});

test('the version is saved on main before its ZIP is published; a newer merge takes the release over', t => {
  const r = repo(t), git = (...a) => execFileSync('git', a, { cwd:r.dir, encoding:'utf8', stdio:'pipe' }).trim();
  const remote = r.dir + '-remote.git'; t.after(() => fs.rmSync(remote, { recursive:true, force:true }));
  execFileSync('git', ['init', '-q', '--bare', remote]);
  git('init', '-q', '-b', 'main'); git('config', 'user.name', 'Test'); git('config', 'user.email', 'test@example.invalid');
  fs.writeFileSync(r.at('.gitignore'), '*.zip\n'); git('remote', 'add', 'origin', remote);
  const merge = name => { r.note(name + '.md', 'patch\n**For you:** ' + name + '.\n'); git('add', '-A'); git('commit', '-q', '-m', name); };
  const run = () => { const v = release(r.dir, '2026-12-22'), zip = r.at(`PiRaiders_v2_package_${v}.zip`); fs.writeFileSync(zip, v); return spawnSync('bash', [script, v, zip], { cwd:r.dir, encoding:'utf8' }); };
  const zips = () => execFileSync('git', ['--git-dir', remote, 'ls-tree', '--name-only', 'packages', 'packages/'], { encoding:'utf8' }).match(/\d+\.\d+\.\d+/g);
  const onMain = f => execFileSync('git', ['--git-dir', remote, 'show', 'main:' + f], { encoding:'utf8' });
  merge('one'); git('push', '-q', 'origin', 'main');
  let done = run(); assert.equal(done.status, 0, done.stderr);
  assert.match(onMain('gas/Code.gs'), /2\.9\.5/); assert.deepEqual(zips(), ['2.9.5']);
  // two merges in a row: the first one's run finds main ahead and publishes nothing, the second releases both notes
  merge('two'); const second = git('rev-parse', 'HEAD'); merge('three'); const third = git('rev-parse', 'HEAD'); git('push', '-q', 'origin', 'main');
  git('reset', '-q', '--hard', second); done = run(); assert.equal(done.status, 0, done.stderr); assert.match(done.stdout, /moved on/);
  assert.deepEqual(zips(), ['2.9.5']); assert.match(onMain('gas/Code.gs'), /2\.9\.5/);
  git('reset', '-q', '--hard', third); done = run(); assert.equal(done.status, 0, done.stderr);
  assert.deepEqual(zips(), ['2.9.5', '2.9.6']); assert.match(onMain('docs/CHANGELOG.md'), /For you:\*\* three\. two\./);
  // a push main refuses for another reason fails loudly
  fs.writeFileSync(path.join(remote, 'hooks/pre-receive'), '#!/bin/sh\nexit 1\n', { mode:0o755 });
  merge('four'); execFileSync('git', ['--git-dir', remote, 'fetch', '-q', r.dir, 'main:main']);
  done = run(); assert.equal(done.status, 1); assert.deepEqual(zips(), ['2.9.5', '2.9.6']);
});
