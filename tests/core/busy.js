const S = require('./_shared.js');
const { C, T, assert, fs, path } = S;

const css = fs.readFileSync(path.join(__dirname, '../../src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const shell = fs.readFileSync(path.join(__dirname, '../../src/shell.html'), 'utf8');

T('Q-016 (call 1): a busy button says what it is doing: the first word in its -ing form, the rest kept', () => {
  assert.equal(C.busyWords('Build'), 'Building…');
  assert.equal(C.busyWords('Send to attendance offices'), 'Sending to attendance offices…');
  assert.equal(C.busyWords('Tidy the Drive folder…'), 'Tidying the Drive folder…', 'a trailing … is not doubled');
  assert.equal(C.busyWords('  Move   them '), 'Moving them…');
  assert.equal(C.busyWords('Who can upload…'), '', 'not a doing word: the words stay, the spinner alone shows it is busy');
  assert.equal(C.busyWords(''), '');
  assert.equal(C.busyWords(null), '');
  assert.equal(C.busyWords('Building…'), '', 'already busy words are left alone');
});

T('Q-016 (call 2): a busy button keeps its colour (no fading) and shows the spinner; seconds after 10 s (call 3); phone: long words give way to the spinner', () => {
  const rule = sel => { const m = css.match(new RegExp('(^|\\})\\s*([^{}]*' + sel.replace(/[[\]().:*]/g, '\\$&') + '[^{}]*)\\{([^}]*)\\}')); return m ? m[3] : ''; };
  assert.ok(/opacity:\s*1\b/.test(rule('button[data-busy]:disabled')), 'a busy button is not faded like a button you can’t press');
  assert.ok(/cursor:\s*progress/.test(rule('button[data-busy]:disabled')));
  assert.ok(/animation:\s*spin var\(--dur-spin\) linear infinite/.test(rule('button[data-busy]::before')), 'the spinner, the app’s own');
  assert.ok(/attr\(data-busy-s\)/.test(rule('button[data-busy-s]::after')), 'the seconds');
  assert.ok(/@media \(max-width: 600px\)\s*\{[^}]*button\[data-busy-long\][^{]*\{[^}]*font-size:\s*0/.test(css), 'phone: long words give way to the spinner');
});

T('Q-016 (calls 1 and 4): the top working bar and the opening page’s spinner and bar', () => {
  assert.ok(/id="workbar"[^>]*class="workbar"/.test(shell), 'the top bar is in the page shell');
  assert.ok(/<div id="workbar"[^>]*>\s*<div class="ro-bar"><i><\/i><\/div>/.test(shell), 'it is the app’s working bar');
  assert.ok(/class="boot"[\s\S]*class="spin"[\s\S]*Loading the schedule…[\s\S]*class="ro-bar"/.test(shell), 'opening the app: the words with a spinner and the moving bar');
  assert.ok(/\.workbar\s*\{[^}]*position:\s*fixed/.test(css));
  assert.ok(/\.workbar\s*\{[^}]*opacity:\s*0/.test(css) && /\.workbar\.on\s*\{[^}]*opacity:\s*1/.test(css), 'the bar fades in and out (opacity only)');
});
