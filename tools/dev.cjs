'use strict';
// Local iteration only. Run the full application check and relevant CI jobs before release.
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');
const root = path.resolve(__dirname, '..');

function plan(cwd, explicit = [], quick = false) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding:'utf8', stdio:'pipe' });
  try {
    let base = 'HEAD', files = explicit;
    if (!files.length) {
      base = git('merge-base', 'origin/main', 'HEAD').trim();
      const tracked = git('diff', '--no-renames', '--name-only', '-z', base, '--');
      const newFiles = git('ls-files', '--others', '--exclude-standard', '-z');
      files = (tracked + newFiles).split('\0').filter(Boolean);
    }
    const result = choose(files, quick);
    if (result.mode !== 'full' && !files.every(f => fs.lstatSync(path.join(cwd, f), { throwIfNoEntry:false })?.isFile()))
      return { ...result, mode:'full', tests:[] };
    if (result.mode === 'tests') {
      // Pick up a module's own regression file as the test suite grows.
      const tests = new Set(result.tests);
      for (const file of files) {
        const part = /^src\/core\/\d\d-([a-z0-9-]+)\.js$/.exec(file);
        if (!part) continue;
        const test = 'tests/' + part[1] + '.test.cjs';
        if (fs.lstatSync(path.join(cwd, test), {throwIfNoEntry:false})?.isFile()) tests.add(test);
      }
      result.tests = [...tests].sort();
    }
    if (result.mode !== 'docs') return result;
    if (explicit.length) base = git('merge-base', 'origin/main', 'HEAD').trim();
    return { ...result, base, files };
  } catch {
    return choose([]); // Missing base or unreadable path.
  }
}

function choose(files, quick = false) {
  const tests = new Set();
  const client = new Set();
  let full = !files.length;
  let pack = false;
  for (const f of files) {
    if (f === 'DEPLOYMENT.md' || /^tools\/(package\.py|package-check\.cjs|build_workbook\.py)$/.test(f)) {
      pack = true;
    } else if (/^(README|AGENTS|CLAUDE)\.md$/.test(f)) {
      continue;
    } else if (quick && /^src\/(?:view-[\w-]+|app-base)\.js$/.test(f) &&
               require('./client.cjs').files.includes(f.slice(4))) {
      client.add(f);
    } else if (/^tests\/(saves|preview|dev|find|strip|event-files)\.test\.cjs$/.test(f)) {
      tests.add(f);
    } else if (f === 'tools/dev.cjs' || f === 'tools/find.cjs') {
      tests.add('tests/' + path.basename(f, '.cjs') + '.test.cjs');
    } else if (/^src\/core\/\d\d-[a-z0-9-]+\.js$/.test(f)) {
      // Both suites import fresh source via src/core/index.js. Only artifact.test.cjs reads dist/.
      tests.add('tests/saves.test.cjs');
      if (f !== 'src/core/17-saving.js') tests.add('tests/preview.test.cjs');
      tests.add('tests/core-regressions.test.cjs');
    } else if (f === 'tests/core-regressions.test.cjs' || /^tests\/core\/[\w-]+\.js$/.test(f)) {
      tests.add('tests/core-regressions.test.cjs');
    } else {
      full = true;
      if (/^(gas|starter)\//.test(f) || f === 'schema.json') pack = true;
    }
  }
  return {
    mode: full ? 'full' : tests.size || client.size ? 'tests' : pack ? 'package' : 'docs',
    ...(!full && client.size ? { client: [...client].sort() } : {}),
    tests: full ? [] : [...tests].sort(),
    package: pack
  };
}

function commands(plan) {
  const steps = [];
  if (plan.mode === 'full') steps.push(['npm', 'run', 'check']);
  else if (plan.mode === 'docs') steps.push(['git', 'diff', '--check', plan.base, '--', ...new Set(plan.files)]);
  else if (plan.tests.length === 1) steps.push(['node', '--test-reporter=tap', ...plan.tests]);
  else if (plan.tests.length) steps.push(['node', '--test', '--test-reporter=tap', ...plan.tests]);
  if (plan.package) {
    // The full check already built both the app and the preview.
    steps.push(plan.mode === 'full' ? ['python3', '-I', 'tools/package.py'] : ['npm', 'run', 'package']);
  }
  return steps;
}

function run(args) {
  const start = Date.now();
  const [bin, ...argv] = args;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(bin === 'node' ? process.execPath : bin, argv, {
    cwd: root, env, encoding:'utf8', stdio:'pipe', maxBuffer:8 * 1024 * 1024,
    // Only the two fixed npm commands ever need a shell on Windows.
    shell: process.platform === 'win32' && bin === 'npm'
  });
  const command = args.join(' ');
  const out = (result.stdout || '') + '\n' + (result.stderr || '');
  const counts = Array.from(out.matchAll(/^# (pass|fail|skipped) (\d{1,9})$/gm), m => m[1] + ' ' + m[2]).slice(-3);
  if (result.status !== 0 || (bin === 'node' && !counts.length) || counts.includes('pass 0')) {
    const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'scheduler-check-')), 'check.log');
    fs.writeFileSync(log, out, {mode:0o600});
    const first = out.search(/^(?:not ok |[A-Za-z]*Error: | +location: )/m);
    console.error('FAIL ' + command + ' • ' + (result.error?.code || result.signal ||
      (first < 0 ? out.slice(-600) : out.slice(first, first + 600))));
    console.error('Local log:', log);
    return result.status || 1;
  }
  console.log('PASS ' + command + ' • ' + [...counts, (Date.now() - start) + 'ms'].join(', '));
  return 0;
}

function main() {
  let args;
  try {
    args = parseArgs({allowPositionals:true, options:{plan:{type:'boolean'}, full:{type:'boolean'}, quick:{type:'boolean'}}});
    if (args.values.full && (args.values.quick || args.positionals.length)) throw new Error('invalid --full');
  } catch {
    console.error('Usage: node tools/dev.cjs [--plan] [--full | [--quick] repo-relative files...]');
    return 2;
  }
  const files = args.positionals.map(f => f.replaceAll('\\', '/').replace(/^\.\//, ''));
  const selected = plan(root, files, args.values.quick);
  if (selected.mode === 'tests' && selected.client) {
    const label = 'client compile ' + selected.client.join(', ');
    if (args.values.plan) console.log(label);
    else {
      for (const file of selected.client) {
        try {
          require('./client.cjs').checkClient(fs.readFileSync(path.join(root, file), 'utf8'), file.slice(4));
        } catch (e) {
          const location = e.stack?.split('\n')[0];
          console.error('FAIL ' + file + ' ' + (location?.startsWith(file.slice(4) + ':') ? location + ' ' : '') + e.message.slice(0, 300));
          return 1;
        }
      }
      console.log('PASS ' + label);
    }
  }
  const steps = commands(args.values.full ? { ...selected, mode:'full' } : selected);
  for (const cmd of steps) {
    if (args.values.plan) console.log(cmd.join(' '));
    else {
      const status = run(cmd);
      if (status) return status;
    }
  }
  return 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { choose, plan };
