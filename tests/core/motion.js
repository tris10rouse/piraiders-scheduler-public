const S = require('./_shared.js');
const { T, assert, fs, path } = S;

const css = fs.readFileSync(path.join(__dirname, '../../src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const motionDecls = () => {
  const out = [], re = /(?:^|[;{\s])((?:transition|animation)(?:-duration|-timing-function)?)\s*:\s*([^;}]+)/g;
  let m; while ((m = re.exec(css))) out.push([m[1], m[2].trim()]);
  return out;
};
const keyframes = () => {
  const out = {}, re = /@keyframes\s+([\w-]+)\s*\{/g; let m;
  while ((m = re.exec(css))) {
    let depth = 0, k = m.index + m[0].length - 1;
    for (; k < css.length; k++) { if (css[k] === '{') depth++; else if (css[k] === '}' && --depth === 0) break; }
    out[m[1]] = css.slice(m.index + m[0].length, k);
  }
  return out;
};

T('2.100.0 (R-142, 2537): no transition: all, and no ease-in (or any bare curve) on anything', () => {
  const decls = motionDecls();
  assert.ok(decls.length >= 12, 'found the motion in the stylesheet (' + decls.length + ')');
  decls.forEach(([p, v]) => {
    assert.ok(!/^all\b|[\s,]all\b/.test(v), p + ': ' + v + ' names "all"');
    const bare = v.replace(/var\(--[\w-]+\)/g, '');
    assert.ok(!/\bease(-in|-out|-in-out)?\b|cubic-bezier|steps\(/.test(bare), p + ': ' + v + ' has a curve that is not one of the named values');
  });
});

T('2.100.0 (R-142, 2536): every length of motion is a named value (--dur-…), and the window, pop-up and hover lengths are under 300 ms', () => {
  const root = (css.match(/:root\s*\{[^}]*--dur-1[^}]*\}/) || [''])[0];
  const ms = n => { const m = root.match(new RegExp('--' + n + ':\\s*([\\d.]+)(m?s)')); assert.ok(m, n + ' is defined on :root'); return m[2] === 's' ? +m[1] * 1000 : +m[1]; };
  ['dur-1', 'dur-2', 'dur-3'].forEach(n => assert.ok(ms(n) < 300, n + ' is under 300 ms'));
  ['dur-fade', 'dur-flash', 'dur-spin', 'dur-pulse', 'dur-slide', 'ease-out', 'ease-in-out', 'ease-drawer'].forEach(n => assert.ok(root.indexOf('--' + n + ':') >= 0, '--' + n + ' is defined'));
  motionDecls().forEach(([p, v]) => {
    if (v === 'none') return;
    const bare = v.replace(/var\(--[\w-]+\)/g, '');
    assert.ok(!/\d(\.\d+)?m?s\b/.test(bare), p + ': ' + v + ' has a length that is not a named value');
    if (/^transition/.test(p)) assert.ok(/var\(--dur-(1|2|3|fade)\)/.test(v), p + ': ' + v + ' uses a UI length');
  });
});

T('2.100.0 (R-142): nothing animates layout (left, top, width, height, margin, padding); the working bar slides with transform and a steady pace', () => {
  const kf = keyframes();
  Object.keys(kf).forEach(n => assert.ok(!/(^|[\s{;])(left|top|right|bottom|width|height|margin[\w-]*|padding[\w-]*)\s*:/.test(kf[n]), '@keyframes ' + n + ' moves a layout property'));
  assert.ok(/transform/.test(kf['ro-slide']), 'the working bar moves with transform');
  motionDecls().filter(([p, v]) => /\binfinite\b/.test(v) && /\b(ro-slide|spin)\b/.test(v)).forEach(([p, v]) => assert.ok(/\blinear\b/.test(v), v + ': constant motion is linear'));
  motionDecls().forEach(([p, v]) => { if (/^transition/.test(p)) assert.ok(!/(^|[\s,])(left|top|width|height|margin|padding)\b/.test(v), p + ': ' + v + ' animates layout'); });
});

T('2.100.0 (R-142, 2539): the landing outline is there at once: no fade-in animation on .jump', () => {
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = ruleRe.exec(css))) if (/\.jump\b/.test(m[1])) assert.ok(!/animation\s*:/.test(m[2]), m[1].trim() + ' still fades in');
  assert.ok(!/@keyframes\s+jump-/.test(css), 'the fade-in keyframes are gone');
});
