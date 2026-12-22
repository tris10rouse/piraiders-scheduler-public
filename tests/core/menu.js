const S = require('./_shared.js');
const { T, assert, fs, path } = S;

const css = fs.readFileSync(path.join(__dirname, '../../src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(path.join(__dirname, '../../src/app-base.js'), 'utf8');
const rule = sel => { const re = new RegExp('(^|[}\\s])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}', 'g'); const out = []; let m; while ((m = re.exec(css))) out.push(m[2]); return out.join(';'); };

T('2.102.0 (R-121, 2577): the side menu slides with transform on --ease-drawer, --dur-3 in and --dur-2 out; by a key it does not move; the dimmed page fades', () => {
  const closed = rule('.side-menu'), open = rule('html.menu-open .side-menu');
  assert.match(closed, /transform:\s*translateX\(/, 'closed, it sits off the left edge');
  assert.match(closed, /transition:\s*transform var\(--dur-2\) var\(--ease-drawer\)/, 'it leaves on --dur-2 and the drawer curve');
  assert.match(open, /transition-duration:\s*var\(--dur-3\)/, 'it comes in on --dur-3');
  assert.match(rule('html.menu-key .side-menu, html.menu-key .side-scrim'), /transition:\s*none/, 'by Alt+M or Esc: at once');
  assert.match(rule('.side-scrim'), /transition:\s*opacity var\(--dur-2\) var\(--ease-out\)/, 'the dim fades');
  assert.doesNotMatch(closed + open, /\b(left|width|margin)[\w-]*\s*:[^;]*\btransition/, 'no layout animated');
});

T('2.102.0 (R-121, 2575): the bar has no workspace buttons; the side menu keeps them (data-act="mode", data-v) so every old way in lands; Alt+M opens it', () => {
  const mast = app.slice(app.indexOf('  renderMast() {'), app.indexOf("let fab = $('#saveFab')"));
  assert.doesNotMatch(mast, /data-v="(home|sched|evt|ind|hire|inv|ppl)"/, 'no workspace buttons in the bar');
  assert.match(mast, /class="menu-btn" data-act="menu"/, '☰');
  const side = app.slice(app.indexOf('const SIDE = {'), app.indexOf('const Nav = {'));
  assert.match(side, /data-act="mode" data-v="/, 'the menu items are the workspace buttons');
  assert.match(app, /e\.altKey && e\.code === 'KeyM'\) \{ e\.preventDefault\(\); SIDE\.show\(true\)/, 'Alt+M');
  const shell = fs.readFileSync(path.join(__dirname, '../../src/shell.html'), 'utf8');
  assert.match(shell, /<nav id="sideMenu" class="side-menu" aria-label="Workspaces" inert><\/nav>/, 'closed at load, out of the Tab order');
});
