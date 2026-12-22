'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { choose, plan } = require('../tools/dev.cjs');

test('source tests need no generated files, even for a mixed core edit', () => {
  const saves = 'src/core/17-saving.js';
  assert.deepEqual(choose([saves]).tests, ['tests/core-regressions.test.cjs', 'tests/saves.test.cjs']);
  assert.deepEqual(choose(['tests/core/buttons.js']).tests, ['tests/core-regressions.test.cjs']);
  assert.deepEqual(choose(['CLAUDE.md', 'src/core/03-model.js', saves]).tests,
    ['tests/core-regressions.test.cjs', 'tests/preview.test.cjs', 'tests/saves.test.cjs']);
  assert.deepEqual(choose(['tools/find.cjs', 'tools/dev.cjs', 'tests/find.test.cjs']).tests,
    ['tests/dev.test.cjs', 'tests/find.test.cjs']);
  assert.equal(choose(['README.md']).mode, 'docs');
  assert.ok(choose(['tools/package.py']).package);
});

test('a matching core regression joins the standard model tests when present', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'core-tests-'));
  t.after(() => fs.rmSync(cwd, {recursive:true, force:true}));
  fs.mkdirSync(path.join(cwd, 'src/core'), {recursive:true});
  fs.mkdirSync(path.join(cwd, 'tests'));
  const file = 'src/core/28-sponsors.js';
  const regression = 'tests/sponsors.test.cjs';
  fs.writeFileSync(path.join(cwd, file), '');
  const existing = plan(cwd, [file], true).tests;
  fs.writeFileSync(path.join(cwd, regression), '');
  assert.deepEqual(plan(cwd, [file], true).tests, [...existing, regression]);
});

test('quick compiles known views, keeps core tests and falls back on unknown inputs', () => {
  const { files } = require('../tools/client.cjs');
  assert.equal(files.length, new Set(files).size);
  assert.ok(files.includes('view-season.js'));
  for (const name of fs.readdirSync(path.join(__dirname, '../src')).filter(f => /^view-.*\.js$/.test(f))) {
    assert.deepEqual(choose(['src/' + name], true).client, ['src/' + name], name);
  }
  const view = 'src/view-schedule.js';
  assert.equal(choose([view]).mode, 'full');
  const both = choose([view, 'src/core/17-saving.js', view], true);
  assert.deepEqual(both.client, [view]);
  assert.deepEqual(both.tests, ['tests/core-regressions.test.cjs', 'tests/saves.test.cjs']);
  assert.deepEqual(choose([view, 'src/app-base.js'], true).client, ['src/app-base.js', view]);
  for (const file of ['src/view-new.js', 'src/vendor-qrcode.js', 'src/shell.html', 'tools/client.cjs',
    'src/styles.css', 'src/demo-real.js', 'gas/Code.gs']) {
    const p = choose([file, view], true);
    assert.equal(p.mode, 'full', file);
    assert.equal(p.client, undefined);
  }
});

test('client check shares build guards and needs no dist or browser', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'client-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  fs.mkdirSync(path.join(dir, 'tools'));
  fs.mkdirSync(path.join(dir, 'src'));
  for (const file of ['dev.cjs','client.cjs','strip_js.js'])
    fs.copyFileSync(path.join(__dirname, '../tools', file), path.join(dir, 'tools', file));
  const file = 'src/view-schedule.js';
  const run = (...args) => spawnSync(process.execPath, ['tools/dev.cjs', '--quick', ...args, file],
    {cwd:dir, encoding:'utf8'});
  assert.match(run('--plan').stdout, /npm run check/);
  const write = body => fs.writeFileSync(path.join(dir, file), body);
  write('function missing( {');
  assert.match(run('--plan').stdout, /client compile/);
  assert.equal(run().status, 1);
  write("const template = '<?';");
  assert.match(run().stderr, /Apps Script/);
  write("const js = 1; // <?");
  assert.match(run().stdout, /PASS client compile/);
  assert.equal(fs.existsSync(path.join(dir,'dist')), false);
  const { checkClient } = require('../tools/client.cjs');
  assert.throws(() => checkClient(' '.repeat(2049), 'view-season.js'), /2 KB/);
  assert.throws(() => checkClient('srAwardsOpen()', 'app-base.js'), /Season/);
});

test('a full check takes precedence, and packaging checks are never dropped', () => {
  for (const file of ['tools/build.js', 'tools/strip_js.js', 'tests/artifact.test.cjs',
    'src/demo-data.js', 'docs/CHANGELOG.md', 'src/styles.css', '.github/workflows/check.yml',
    'tools/pr.cjs', 'tests/pr.test.cjs', 'unknown']) {
    assert.equal(choose([file, 'tests/saves.test.cjs']).mode, 'full', file);
    assert.equal(choose(['README.md', file]).mode, 'full', file);
  }
  assert.equal(choose([]).mode, 'full');
  const mixed = choose(['src/styles.css', 'tools/build_workbook.py']);
  assert.equal(mixed.mode, 'full');
  assert.equal(mixed.package, true);
  for (const file of ['schema.json','starter/Starter.gs','gas/Code.gs']) {
    assert.deepEqual(choose([file]), {mode:'full', tests:[], package:true});
  }
});

test('git selection sees commits, index, working files and untracked files, or falls back', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scheduler-plan-'));
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }));
  const git = (...args) => execFileSync('git', args, {cwd:dir, stdio:'pipe'});
  const put = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  assert.equal(plan(dir).mode, 'full');
  git('init','-q');
  const commit = () => git('-c','user.name=Test','-c','user.email=test@example.invalid',
    '-c','commit.gpgsign=false','commit','-qm','test');
  put('README.md','old');
  git('add','.');
  commit();
  assert.equal(plan(dir).mode, 'full');
  git('update-ref','refs/remotes/origin/main','HEAD');
  put('CLAUDE.md','new');
  git('add','.');
  commit();
  put('README.md','new');
  put('AGENTS.md','staged');
  git('add','AGENTS.md');
  assert.deepEqual(plan(dir).files.sort(), ['AGENTS.md','CLAUDE.md','README.md']);
  put('untracked file','not added');
  assert.equal(plan(dir).mode, 'full');
  fs.unlinkSync(path.join(dir, 'untracked file'));
  assert.equal(plan(dir).mode, 'docs');
  put('DEPLOYMENT.md','pack');
  assert.equal(plan(dir).mode, 'package');
  git('add','DEPLOYMENT.md');
  commit();
  fs.unlinkSync(path.join(dir, 'README.md'));
  assert.deepEqual(plan(dir), {mode:'full', tests:[], package:true});
});

test('the CLI plans without executing, rejects bad options and propagates failure concisely', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scheduler-cli-'));
  t.after(() => fs.rmSync(dir, { recursive:true, force:true }));
  fs.mkdirSync(path.join(dir, 'tools'));
  fs.mkdirSync(path.join(dir, 'tests'));
  fs.copyFileSync(require.resolve('../tools/dev.cjs'), path.join(dir, 'tools/dev.cjs'));
  fs.writeFileSync(path.join(dir, 'tests/saves.test.cjs'),
    "require('node:test')('forced failure', () => { console.log('x'.repeat(20000)); throw Error('reason'); });");
  const env = {...process.env, TMPDIR:dir, TEMP:dir, TMP:dir};
  const run = (...args) => spawnSync(process.execPath, ['tools/dev.cjs', ...args], {cwd:dir, env, encoding:'utf8'});
  const plan = run('--plan', 'tests/saves.test.cjs');
  assert.equal(plan.status, 0);
  assert.match(plan.stdout, /saves\.test\.cjs/);
  assert.match(run('--full','--plan').stdout, /npm run check/);
  assert.equal(run('--full','tests/saves.test.cjs').status, 2);
  assert.equal(run('--oops').status, 2);
  const result = run('tests/saves.test.cjs');
  assert.equal(result.status, 1);
  const msg = result.stdout + result.stderr;
  assert.match(msg, /saves\.test\.cjs/);
  assert.ok(msg.length < 1000);
  assert.match(msg, /forced failure/);
  assert.match(msg, /reason/);
  const log = msg.match(/Local log: (.*)/)[1];
  assert.ok(fs.readFileSync(log, 'utf8').includes('x'.repeat(20000)));
  fs.writeFileSync(path.join(dir, 'tests/saves.test.cjs'),
    "require('node:test')('passes', () => console.log('x'.repeat(20000)));");
  const ok = run('tests/saves.test.cjs');
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /pass 1/);
  assert.ok(ok.stdout.length < 200);
});
