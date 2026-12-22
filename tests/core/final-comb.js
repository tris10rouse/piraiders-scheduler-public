const S = require('./_shared.js');
const { T, assert } = S;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');

const SIZES = [12, 13, 14, 16, 20, 26];
const SPACE = [0, 1, 2, 4, 8, 12, 16, 24, 32];
const DOC = /h-paper|h-iv|\.h-q\b|h-q-t|h-flag|h-margin|h-text|cmp-preview|preview-doc|@media print|@keyframes/;   // a document's own look (2.92.0, decision 2344): the application and interview sheet are paper (2.8.0's large type), a preview is the message
const SPACE_RE = /\b(gap|row-gap|column-gap|margin(?:-top|-right|-bottom|-left|-inline|-block)?|padding(?:-top|-right|-bottom|-left|-inline|-block)?)\s*:\s*([^;"'}]+)/g;

function rules(css) {
  const out = [], stack = []; let last = 0;
  const s = css.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '{') { const pre = s.slice(last, i); stack.push(pre.slice(pre.lastIndexOf('}') + 1).trim()); last = i + 1; }
    else if (s[i] === '}') { const body = s.slice(last, i), sel = stack.pop() || ''; if (body.indexOf('{') < 0) out.push({ sel, ctx: stack.join(' '), body }); last = i + 1; }
  }
  return out;
}
function offScale(body, where, phoneChip) {
  const bad = [];
  body.replace(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g, (m, n) => { const px = +n; if (SIZES.indexOf(px) < 0 && !(px === 11 && phoneChip)) bad.push(where + ': font-size ' + px + 'px'); });
  body.replace(/\bfont\s*:\s*(\d{3})\s+(\d+(?:\.\d+)?)px/g, (m, w, n) => { if (SIZES.indexOf(+n) < 0) bad.push(where + ': font ' + n + 'px'); if ([400, 600, 700].indexOf(+w) < 0) bad.push(where + ': weight ' + w); });
  body.replace(/font-weight\s*:\s*(\d{3})\b/g, (m, w) => { if ([400, 600, 700].indexOf(+w) < 0) bad.push(where + ': weight ' + w); });
  body.replace(SPACE_RE, (m, prop, val) => { val.replace(/-?(\d+(?:\.\d+)?)px\b/g, (mm, n) => { const px = +n; if (SPACE.indexOf(px) < 0 && px < 40) bad.push(where + ': ' + prop + ' ' + px + 'px'); }); });
  return bad;
}


T('2.92.0 (R-118 step 6, 2344): the screens’ inline styles use only the scales too', () => {
  const dir = path.join(ROOT, 'src'), bad = [];
  fs.readdirSync(dir).filter(f => /^view-.*\.js$|^app-base\.js$/.test(f)).forEach(f => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    src.replace(/style=(\\?["'])([^"'\\]*?)\1/g, (m, q, css) => { bad.push.apply(bad, offScale(css, f, false)); });
  });
  assert.deepEqual(bad.slice(0, 12), [], bad.length + ' inline sizes or gaps off the scale');
});

T('2.92.0 (R-118 step 6, 2345): the two retired greys point at their roles; a selected row uses Selected', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles.css'), 'utf8');
  const roots = css.split(/:root/).slice(1, 4).join(' ');
  assert.ok(!/--faint:\s*#/.test(roots) && !/--surface-3:\s*#/.test(roots), '--faint and --surface-3 are no longer colours of their own');
  assert.ok(/\.tbl tr\.sel td \{ background: var\(--accent-soft\); \}/.test(css), 'a selected table row is --accent-soft (--accent-softer is for hover)');
});

T('2.92.0 (R-118 step 6, 2346): every tap target is 44 px on a phone and 24 px on the desktop', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles.css'), 'utf8');
  assert.ok(/@media \(max-width: 560px\) \{ :root \{ --ctl: 44px; --ctl-sm: 44px; \} \}/.test(css), 'controls grow to 44 px on a phone');
  const phone = css.slice(css.indexOf('decision 2346; your U-14'));
  ['.linkish', '.namebtn', 'summary', '[data-act="hScore"]', 'input[type=checkbox]', '.ec-chip', '.search .inp'].forEach(s => assert.ok(phone.indexOf(s) > 0, s + ' is covered on a phone'));
  assert.ok(/\.linkish, \.namebtn, \.lv-btn, \.th-btn, \.ec-chip, \.hc-chip, summary \{ min-height: 24px; \}/.test(css), 'the desktop’s small ones reach 24 px');
});

T('2.92.0 bug-check (2360): the application paper and the interview sheet keep their own sizes (paper read at arm’s length, 2.8.0)', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles.css'), 'utf8');
  assert.ok(/\.h-q-t \{ font-size: 13\.5px;[^}]*margin-bottom: 3px; \}/.test(css), 'a question’s title on the paper is still 13.5 px');
  assert.ok(/\.h-flag \{[^}]*gap: 6px;[^}]*font-size: 13\.5px/.test(css), 'a flag on the paper is unchanged');
  assert.ok(/\.h-iv \.h-kit \{ font-size: 17\.5px/.test(css), 'the interview sheet’s questions are still large');
});
