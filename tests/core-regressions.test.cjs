'use strict';
// Runs every part of tests/core/ in one process. Filter with: node --test --test-name-pattern="words" tests/core-regressions.test.cjs
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, 'core');
fs.readdirSync(dir).filter(f => /^[a-z0-9].*\.js$/.test(f)).sort().forEach(f => require(path.join(dir, f)));
