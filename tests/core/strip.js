const S = require('./_shared.js');
const { T, assert } = S;
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const strip = () => require(path.join(ROOT, 'tools/strip_js.js')).strip;

T('R-120 2d-2: strip_js drops comments and indentation and leaves strings, templates and regular expressions exactly as they were', () => {
  const st = strip();
  const run = js => { const box = {}; vm.runInNewContext(js, box); return box; };
  const src = [
    '/* a block comment */',
    'var a = 1; // a line comment',
    '    var b = "// not a comment", c = \'/* nor this */\';',
    '\tvar r = /\\/\\/[/*]x/g, d = 10 / 2 / 5;',
    'var t = `line one',
    '    keeps its indent ${ a + /* inside */ 1 } and ${ { k: "}" }.k } // still text`;',
    'function f() {',
    '  return',
    '    7;',
    '}',
    'var g = a /**/+/**/ +d, h = a - -d, i = [1, 2]',
    '/ 2, m = (i) / 2;',
    'var j = a++ / 2, k = typeof /re/, u = "caf\\u00e9", w = \'it\\\'s\';',
    'var res = { a: a, b: b, c: c, r: String(r), d: d, t: t, f: f(), g: g, h: h, j: j, k: k, u: u, w: w };'
  ].join('\n');
  const out = st(src);
  assert.ok(out.indexOf('a block comment') < 0 && out.indexOf('a line comment') < 0 && out.indexOf('inside') < 0, 'comments gone');
  assert.ok(out.indexOf('\n    var b') < 0 && out.indexOf('\n\tvar r') < 0 && out.indexOf('\n    7;') < 0 && out.indexOf('\n7;') >= 0, 'no line of code starts with indentation');
  assert.equal(JSON.stringify(run(out).res), JSON.stringify(run(src).res), 'the code does exactly what it did');
  assert.strictEqual(run(out).res.f, undefined, 'return then a line break still returns nothing');
  assert.ok(out.indexOf('`line one\n    keeps its indent ${') >= 0, 'a template keeps its own spacing');
  assert.ok(out.indexOf('"// not a comment"') >= 0 && out.indexOf("'/* nor this */'") >= 0, 'strings untouched');
  const ctl = 'var r = 0, q = 0; if (1) /\'/.test("\'") && (r = 2); while (q < 1) /x\\/\\/y/.test("x//y") && q++; var res = [r, q, (q + 1) / 2];';
  assert.equal(st(ctl), ctl, 'kept as it was');
  assert.equal(JSON.stringify(run(st(ctl)).res), '[2,1,1]');
  assert.throws(() => st('var s = "open'),/strip_js: unclosed string at line 1/);
  assert.throws(() => st('var x = 1;\n/* open'), /strip_js: unclosed comment at line 2/);
});


T('R-120 2d-2: the page\'s core, stripped, is the same module: every export and VERSION, and a model built the same', () => {
  const st = strip(), glue = require(path.join(ROOT, 'src/core/glue.js')).source();
  const load = js => { const m = { exports: {} }; vm.runInNewContext('(function (module, exports) {' + js + '\n})', { console: console })(m, m.exports); return m.exports; };
  const a = load(glue), b = load(st(glue));
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), 'the same exports');
  assert.equal(b.VERSION, a.VERSION);
  const model = K => { const seen = new WeakSet(); return JSON.stringify(K.buildModel(S.clone(S.live), { now: S.NOW }), (k, v) => { if (v && typeof v === 'object') { if (seen.has(v)) return '[seen]'; seen.add(v); } return typeof v === 'function' ? 'fn' : v; }); };
  assert.equal(model(b), model(a), 'buildModel on the made-up data gives the same model');
});
