'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { strip, stripKeepLines, tokens } = require('../tools/strip_js.js');

test('code and token modes preserve token boundaries and significant line breaks', () => {
  const js = '// greeting\n function run (x) {  /* hidden */\n    return\n      x + +x;\n }';
  assert.equal(strip(js), 'function run (x) {\nreturn\nx + +x;\n}');
  assert.deepEqual(tokens(js), ['function', 'run', '(', 'x', ')', '{', 'return', 'x', '+', '+', 'x', ';', '}']);
  assert.deepEqual(tokens(strip(js)), tokens(js));
  assert.equal(strip(' /* comment only */ '), '');
  assert.deepEqual(tokens(' /* comment only */ '), []);
});

test('comments inside literals survive and division stays distinct from regex', () => {
  const js = 'if (x) /[/*]/.test("/* literal */"); // hidden\nconst url = `https://example.org/${ x / 2 /* hidden */ }`;';
  assert.equal(strip(js), 'if (x) /[/*]/.test("/* literal */");\nconst url = `https://example.org/${ x / 2 }`;');
  assert.deepEqual(tokens(js), ['if', '(', 'x', ')', '/[/*]/', '.', 'test', '(', '"/* literal */"', ')', ';',
    'const', 'url', '=', '`https://example.org/${', 'x', '/', '2', '}`', ';']);
});

test('each block comment keeps the correct separator and reports malformed input', () => {
  for (const nl of ['\r', '\n', '\r\n', '\u2028', '\u2029']) {
    const js = 'a/* gap */b/* line' + nl + 'break */c';
    assert.equal(strip(js), 'a b\nc');
    assert.deepEqual(tokens(js), ['a', 'b', 'c']);
  }
  for (const read of [strip, tokens]) {
    assert.throws(() => read('x\n/* never closes'), /unclosed comment at line 2/);
    assert.throws(() => read('x\n`never closes'), /unclosed template literal at line 2/);
  }
});

test('server files keep every line where it was', () => {
  const js = '/* a\n b */\n\nvar a = 1; // one\r\n\n// two\nfunction f() {\n  /* x\n   y */ return /\\/\\*/.test("//");\n}\n';
  const out = stripKeepLines(js);
  assert.equal(out, '\n\n\nvar a = 1;\n\n\nfunction f() {\n\nreturn /\\/\\*/.test("//");\n}');
  assert.deepEqual(tokens(out), tokens(js));
});
