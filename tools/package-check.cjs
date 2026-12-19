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
assert.equal(ctx.updProblems_(code).length, 0, 'Starter refused the rehearsal package');
assert.equal(code.version, require('../src/core').VERSION);
const missing = load(blobs.filter(b => !b.getName().endsWith('/Core.gs')));
assert.ok(ctx.updProblems_(missing).length, 'Starter accepted a missing core');
