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

test('editable preview loads the registered local client in order and stays out of release HTML', () => {
  const dev = fs.readFileSync('dist/dev.html','utf8');
  const scripts = [...dev.matchAll(/<script src="([^"]+)">/g)].map(m => m[1]);
  const client = require('../tools/client.cjs').files;
  assert.deepEqual(scripts, ['demo-data.js', 'year-sim.js', 'demo-server.js', ...client].map(f => '../src/' + f));
  assert.match(dev, /@import url\("\.\.\/src\/styles\.css"\)/);
  assert.doesNotMatch(dev, /demo-real\.js/);
  for (const file of ['test.html','artifact.html','gas/Index.html']) {
    assert.doesNotMatch(fs.readFileSync('dist/' + file,'utf8'), /(?:<script src="|@import url\(")\.\.\/src\//);
  }
});
