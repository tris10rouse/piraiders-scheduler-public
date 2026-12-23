'use strict';
// The server is some 30 files joined by name alone, so a renamed function fails only when its button or trigger is used, in the live app.
// These checks read the sources: every name one part uses from another is there.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const Core = require('../src/core');
const ROOT = path.resolve(__dirname, '..');
const read = (dir, re) => fs.readdirSync(path.join(ROOT, dir)).filter(f => re.test(f)).map(f => ({ file:dir + '/' + f, text:code(fs.readFileSync(path.join(ROOT, dir, f), 'utf8')) }));
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
const server = read('gas', /\.gs$/), page = read('src', /\.js$/), all = server.map(x => x.text).join('\n');
const defined = [...all.matchAll(/^function ([A-Za-z_]\w*)/gm)].map(m => m[1]), has = new Set(defined);
const uses = (files, re, ok) => files.flatMap(x => [...new Set([...x.text.matchAll(re)].map(m => m[1]))].filter(n => !ok(n)).map(n => x.file + ': ' + n));

test('the checks see the sources', () => { assert.ok(defined.length > 700 && page.length > 50 && Object.keys(Core).length > 1000); });
test('every Core function the server and the page use exists', () => {
  assert.deepEqual(uses(server.concat(page), /\bCore\.([A-Za-z_]\w*)/g, n => n in Core), []);
});
test('every server function the page calls exists', () => {
  assert.deepEqual(uses(page.filter(x => !/demo-server/.test(x.file)), /['"](api[A-Z]\w*)['"]/g, n => has.has(n)), []);
});
test('every function a menu or trigger names exists', () => {
  assert.deepEqual(uses(server, /(?:newTrigger\(|addItem\('[^']*', )'(\w+)'/g, n => has.has(n)), []);
});
test('no server function is defined twice, where the last file would win', () => {
  assert.deepEqual(defined.filter((n, i) => defined.indexOf(n) !== i), []);
});
test('no two parts of Core define the same function: they are glued into one, so the last would win for both', () => {
  const names = read('src/core', /^\d.*\.js$/).flatMap(x => [...x.text.matchAll(/^  function (\w+)/gm)].map(m => m[1]));
  assert.ok(names.length > 1000); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('every private server function the server calls exists', () => {
  const starter = new Set(['updaterInfo_']), locals = new Set([...all.matchAll(/\b(?:var|function) (\w+_)\b|, (\w+_) = /g)].map(m => m[1] || m[2]));
  assert.deepEqual(uses(server, /(?<![.\w$'"])([A-Za-z]\w*_)\(/g, n => has.has(n) || starter.has(n) || locals.has(n)), []);
});
