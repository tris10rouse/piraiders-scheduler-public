'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const files = JSON.parse(fs.readFileSync(0, 'utf8'));
const blobs = Object.entries(files).map(([path, body]) => ({
  getName: () => path, getDataAsString: () => body
}));
const ctx = {Utilities: {unzip: value => value}};
vm.runInNewContext(files['PiRaiders_v2_package/starter/Code.gs'], ctx);
const load = parts => ctx.updReadZip_({getBlob: () => parts});
const code = load(blobs);
assert.doesNotMatch(code.html, /window\.DEMO_DB\s*=(?!=)/, 'Preview seed present in the app');
assert.equal(ctx.updProblems_(code).length, 0, 'Starter refused the package');
assert.equal(code.version, require('../src/core').VERSION, 'gas/Code.gs and src/core/00-base.js name different versions');
assert.equal(/^## \[([\d.]+)\]/m.exec(fs.readFileSync('docs/CHANGELOG.md', 'utf8'))?.[1], code.version, 'The newest CHANGELOG entry is another version');
const layout = JSON.parse(fs.readFileSync('schema.json', 'utf8')).schemaVersion;
assert.ok(code.files.find(f => f.n === 'Migrate.gs').s.includes(`Setting: 'Schema Version', Value: '${layout}'`), 'Migrate.gs writes another Sheet layout version');
const missing = load(blobs.filter(b => !b.getName().endsWith('/Core.gs')));
assert.ok(ctx.updProblems_(missing).length, 'Starter accepted a missing core');
