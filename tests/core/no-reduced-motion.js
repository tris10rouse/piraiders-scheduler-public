const S = require('./_shared.js');
const { T, assert, fs, path } = S;

T('Q-092: no prefers-reduced-motion rule or check anywhere in src/ (the app moves the same for him always)', () => {
  const root = path.join(__dirname, '../../src'), hits = [];
  const walk = d => fs.readdirSync(d).forEach(n => {
    const p = path.join(d, n);
    if (fs.statSync(p).isDirectory()) return walk(p);
    if (!/\.(js|css|html)$/.test(n)) return;
    const txt = fs.readFileSync(p, 'utf8');
    if (/prefers-reduced-motion|reducedMotion/i.test(txt)) hits.push(path.relative(root, p));
  });
  walk(root);
  assert.deepStrictEqual(hits, [], 'reduced-motion code is back in: ' + hits.join(', '));
});

T('Q-092 release: every comment in the stylesheets closes before the next one opens (an unclosed one swallowed the wide table\'s More → rule)', () => {
  ['styles.css', 'season/season.css'].forEach(f => {
    const css = fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8');
    const re = /\/\*([\s\S]*?)\*\//g; let m;
    while ((m = re.exec(css))) assert.ok(m[1].indexOf('/*') < 0, f + ': a comment opens inside another (one is unclosed) near: ' + m[1].slice(0, 80));
    assert.ok(css.replace(re, '').indexOf('/*') < 0, f + ': a comment never closes');
  });
});
