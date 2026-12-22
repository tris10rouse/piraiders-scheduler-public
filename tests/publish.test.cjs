'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const script = path.resolve('tools/publish-package.sh');

test('publishing keeps the newest three versions and never replaces one', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-'));
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }));
  const git = (...a) => execFileSync('git', a, { cwd:dir, encoding:'utf8', stdio:'pipe' }).trim();
  git('init', '-q', '--bare', 'remote.git');
  git('init', '-q', '.');
  git('remote', 'add', 'origin', path.join(dir, 'remote.git'));
  const publish = (version, body = version) => {
    const file = path.join(dir, `PiRaiders_v2_package_${version}.zip`);
    fs.writeFileSync(file, body);
    return spawnSync('bash', [script, file], { cwd:dir, encoding:'utf8' });
  };
  const listed = () => git('--git-dir=remote.git', 'ls-tree', '--name-only', 'packages', 'packages/').split('\n').map(f => /(\d+\.\d+\.\d+)\.zip$/.exec(f)[1]).sort();
  for (const v of ['2.9.0', '2.10.0', '2.11.0', '2.12.0']) assert.equal(publish(v).status, 0, v);
  assert.deepEqual(listed(), ['2.10.0', '2.11.0', '2.12.0']);
  assert.equal(git('--git-dir=remote.git', 'rev-list', '--count', 'packages'), '1');
  const before = git('--git-dir=remote.git', 'rev-parse', 'packages');
  assert.match(publish('2.12.0', 'changed').stdout, /already published/);
  assert.match(publish('2.8.0').stdout, /Three newer/);
  assert.equal(git('--git-dir=remote.git', 'rev-parse', 'packages'), before);
  assert.equal(git('--git-dir=remote.git', 'show', 'packages:packages/PiRaiders_v2_package_2.12.0.zip'), '2.12.0');
  assert.equal(spawnSync('bash', [script, __filename], { cwd:dir }).status, 2);
});
