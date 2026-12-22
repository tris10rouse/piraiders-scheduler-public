/* Shared setup for the core regression checks in this folder. Each part takes what it needs from here and adds checks with T(name, fn).
 * All data is made up: the preview seed plus _fictional.js. Never add exports or real names. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../../src/core');
const TESTS = path.resolve(__dirname, '..');
global.window = global.window || {};
if (!window.DEMO_DB) require('../../src/demo-data.js');
const demo = window.DEMO_DB, live = require('./_fictional.js')(demo);
const NOW = '2026-10-09T10:00';
const clone = o => JSON.parse(JSON.stringify(o));
const deq2 = (a, b, m) => assert.deepEqual(clone(a), clone(b), m);
// Low stakes is off until an event type is marked Yes.
const markLow = db => { (db['Event Types'] || []).forEach(t => { if (['Awards', 'Other', 'General Sport'].includes(t['Event Type'])) t['Low Stakes'] = 'Yes'; }); return db; };
const S = module.exports = { assert, fs, path, C, TESTS, live, demo, NOW, markLow, clone, deq2, T: (name, fn) => test(name, fn), x: {} };
S.serialToMin = s => Math.round((s * 86400) / 60);
S.dtToSerialMin = dt => C.dtMin(dt) - C.dtMin('1899-12-30T00:00');
