'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('the built browser preview carries only the synthetic seed', () => {
  const html = fs.readFileSync('dist/test.html','utf8');
  assert.match(html, /sample-season-2/);
  assert.doesNotMatch(html, /window\.DEMO_REAL_DB\s*=[^=]/);
  assert.doesNotMatch(html, /https:\/\/(?:docs|drive)\.google\.com\/[^\s'"]*\/(?:folders|d)\/[a-zA-Z0-9_-]{24,}/);
});
