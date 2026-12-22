const S = require('./_shared.js');
const { T, assert, fs, path } = S;

const css = fs.readFileSync(path.join(__dirname, '../../src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = () => {
  const out = [], walk = (txt, ctx) => {
    let i = 0;
    while (i < txt.length) {
      const o = txt.indexOf('{', i); if (o < 0) break;
      const sel = txt.slice(i, o).trim(); let d = 0, k = o;
      for (; k < txt.length; k++) { if (txt[k] === '{') d++; else if (txt[k] === '}' && --d === 0) break; }
      const body = txt.slice(o + 1, k);
      if (/^@(media|starting-style|supports)/.test(sel)) walk(body, (ctx ? ctx + ' ' : '') + sel); else if (!/^@/.test(sel)) out.push({ sel, body, ctx });
      i = k + 1;
    }
  };
  walk(css, ''); return out;
};
const has = (pred) => rules().filter(pred);
const selHas = (r, s) => r.sel.split(',').some(x => x.trim() === s);

T('R-142 part 2 (3704): the hover fades of "+ add" (Hiring) and an event card\'s quick buttons run only where there is a mouse', () => {
  ['.h-margin-add', '.ev-quick', '.tl-quick'].forEach(s => {
    const all = has(r => r.sel.split(',').some(x => x.trim().startsWith(s)) && /transition\s*:/.test(r.body));
    assert.ok(all.length >= 1, s + ' keeps its fade');
    all.forEach(r => assert.ok(/hover:\s*hover/.test(r.ctx) && /pointer:\s*fine/.test(r.ctx), s + ': its transition is outside @media (hover: hover) and (pointer: fine)'));
  });
});

T('R-142 part 2 (3704): Library\'s right pane fades in by a transition from @starting-style, not by keyframes', () => {
  assert.ok(!has(r => /\.lib-pane/.test(r.sel) && /animation\s*:/.test(r.body)).length, 'no animation: on .lib-pane');
  assert.ok(!/@keyframes\s+lib-in\b/.test(css), 'the lib-in keyframes are gone');
  assert.ok(has(r => /\.lib-pane\.lib-swap/.test(r.sel) && /transition\s*:\s*opacity var\(--dur-1\) var\(--ease-out\)/.test(r.body)).length, 'a --dur-1 opacity transition');
  assert.ok(has(r => /starting-style/.test(r.ctx) && /\.lib-pane\.lib-swap/.test(r.sel) && /opacity\s*:\s*0/.test(r.body)).length, 'it starts from opacity 0');
});

T('R-142 part 2 (3705, 3706, 3707): a window opened by a click rises from scale(.96) with its backdrop fading in, --dur-3 --ease-out', () => {
  const ov = has(r => selHas(r, '.overlay.ov-in') && !r.ctx);
  assert.ok(ov.some(r => /transition\s*:\s*opacity var\(--dur-3\) var\(--ease-out\)/.test(r.body)), 'the backdrop fades');
  const md = has(r => selHas(r, '.overlay.ov-in > .modal') && !r.ctx);
  assert.ok(md.some(r => /transform var\(--dur-3\) var\(--ease-out\)/.test(r.body) && /opacity var\(--dur-3\)/.test(r.body)), 'the window rises and fades');
  assert.ok(has(r => /starting-style/.test(r.ctx) && !/reduce/.test(r.ctx) && selHas(r, '.overlay.ov-in > .modal') && /scale\(\.96\)/.test(r.body) && /opacity\s*:\s*0/.test(r.body)).length, 'from scale(.96), never scale(0)');
  assert.ok(!has(r => /^\.(overlay|modal)$/.test(r.sel.trim()) && /transition|animation/.test(r.body)).length, 'a plain window (a redraw, one opened by a key) has no motion');
});

T('R-142 part 2 (3708): a message rises 8 px and fades in as a transition, leaves in --dur-1; beside a window it fades only', () => {
  assert.ok(has(r => selHas(r, '.toast') && !r.ctx && /transition\s*:/.test(r.body) && /opacity var\(--dur-2\) var\(--ease-out\)/.test(r.body) && /transform var\(--dur-2\)/.test(r.body)).length, 'a transition (not keyframes): two close together pick up where they are');
  assert.ok(!has(r => /\.toast\b/.test(r.sel) && /animation\s*:/.test(r.body)).length, 'no keyframes on a toast');
  assert.ok(has(r => /starting-style/.test(r.ctx) && !/reduce/.test(r.ctx) && selHas(r, '.toast') && /translateY\(8px\)/.test(r.body) && /opacity\s*:\s*0/.test(r.body)).length, 'from 8 px below, transparent');
  assert.ok(has(r => /starting-style/.test(r.ctx) && /body:has\(\.modal\) \.toast/.test(r.sel) && /transform\s*:\s*none/.test(r.body)).length, 'beside a window: a fade only');
  assert.ok(has(r => selHas(r, '.toast.toast-out') && /opacity\s*:\s*0/.test(r.body) && /var\(--dur-1\)/.test(r.body)).length, 'leaving: a --dur-1 fade');
});

const src = f => fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8');

T('R-142 part 2 (3722, 3723): a pop-up opened by a click grows from scale(.95), --dur-2 --ease-out; the Save chip\'s list only fades (--dur-1)', () => {
  assert.ok(has(r => selHas(r, '.pop.pop-in') && !r.ctx && /opacity var\(--dur-2\) var\(--ease-out\)/.test(r.body) && /transform var\(--dur-2\) var\(--ease-out\)/.test(r.body)).length, 'grows and fades');
  assert.ok(has(r => /starting-style/.test(r.ctx) && !/reduce/.test(r.ctx) && selHas(r, '.pop.pop-in') && /scale\(\.95\)/.test(r.body) && /opacity\s*:\s*0/.test(r.body)).length, 'from scale(.95), never scale(0)');
  assert.ok(has(r => selHas(r, '.pop.pop-in:has(.pend-pop)') && !r.ctx && /transition\s*:\s*opacity var\(--dur-1\)/.test(r.body) && !/transform/.test(r.body)).length, 'the Save chip list: a quick fade');
  assert.ok(!has(r => /^\.pop$/.test(r.sel.trim()) && /transition|animation/.test(r.body)).length, 'a plain pop (opened by a key) has no motion');
  const pop = src('app-base.js'); assert.ok(/grow = UI\.inputKind !== 'key'[\s\S]{0,200}'pop' \+ \(grow \? ' pop-in'[\s\S]{0,200}offsetWidth[\s\S]{0,1600}if \(grow\) \{[\s\S]{0,200}transformOrigin/.test(pop), 'UI.pop: the class before the size is read (bug-check), the origin from its button, only after a click');
});

T('R-142 part 2 (3724): Tune Auto-fill slides in from the right (a phone: from the bottom) with --dur-3 --ease-drawer, only on .tune-in', () => {
  assert.ok(has(r => selHas(r, '#tune.tune-in') && !r.ctx && /transform var\(--dur-3\) var\(--ease-drawer\)/.test(r.body)).length, 'the drawer curve');
  assert.ok(has(r => r.ctx === '@starting-style' && selHas(r, '#tune.tune-in') && /translateX\(100%\)/.test(r.body)).length, 'from the right edge');
  assert.ok(has(r => /max-width:\s*720px/.test(r.ctx) && /starting-style/.test(r.ctx) && selHas(r, '#tune.tune-in') && /translateY\(100%\)/.test(r.body)).length, 'a phone: from the bottom');
  assert.ok(!has(r => /margin-right/.test(r.body) && /transition/.test(r.body)).length, 'the page margin is never animated');
  const t = src('view-tune.js');
  assert.ok(/slideIn = true/.test(t) && /classList\.remove\('tune-in'\)/.test(t), 'TUNE.open sets it once; hiding takes it off, so a tab switch never replays it');
});

T('R-142 part 2 (3725, 3726): a fold\'s body and the Slides to pictures result fade in (opacity only); a fold closes at once and never replays on a redraw', () => {
  assert.ok(has(r => selHas(r, 'details[open]::details-content') && !r.ctx && /transition\s*:\s*opacity var\(--dur-2\) var\(--ease-out\)/.test(r.body) && !/transform/.test(r.body)).length, 'opens with a fade');
  assert.ok(has(r => selHas(r, 'details::details-content') && !r.ctx && /opacity\s*:\s*0/.test(r.body) && !/transition/.test(r.body)).length, 'closed: no transition, so closing is instant');
  assert.ok(!has(r => /starting-style/.test(r.ctx) && /details/.test(r.sel)).length, 'no @starting-style: a fold drawn open is just there');
  assert.ok(has(r => selHas(r, '[data-sl-result] > .note') && /transition\s*:\s*opacity var\(--dur-2\)/.test(r.body)).length && has(r => /starting-style/.test(r.ctx) && selHas(r, '[data-sl-result] > .note') && /opacity\s*:\s*0/.test(r.body)).length, 'the Slides to pictures result fades in');
});

T('R-142 part 2 (3727): Mark interviewed, the letters link in Offers and an Inventory item on a phone scroll by UI.scrollHow (glide on a click, jump by key)', () => {
  assert.ok(/scrollHow\(\)\s*\{\s*return UI\.inputKind === 'key' \? 'auto' : 'smooth'/.test(src('app-base.js')), 'one rule');
  [['view-hiring.js', /#hScoreNow[\s\S]{0,120}behavior: UI\.scrollHow\(\)/], ['view-offers.js', /#hLetters[\s\S]{0,120}behavior: UI\.scrollHow\(\)/], ['view-inv.js', /data-inv-detail[\s\S]{0,160}behavior: UI\.scrollHow\(\)/]].forEach(([f, re]) => assert.ok(re.test(src(f)), f));
});

T('R-142 part 2, part 2: a message keeps role="status" (an error role="alert"): part 1 had left the line inside a comment', () => {
  assert.ok(/\n\s+el\.setAttribute\('role', kind === 'err' \? 'alert' : 'status'\);/.test(src('app-base.js')), 'the role is set on its own line');
});
