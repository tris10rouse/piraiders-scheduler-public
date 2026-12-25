const S = require('./_shared.js');
const { T, assert } = S;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');

function screens() {
  const dir = path.join(ROOT, 'src');
  return fs.readdirSync(dir).filter(f => /^(view-.*|app-base)\.js$/.test(f)).map(f => ({
    f, s: fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1') }));
}
const RETIRED = [
  ['>Back to the usual view<', 'Reset to default'], ['>Back to the usual text<', 'Reset to default'], ['>Back to standard<', 'Reset to default'],
  ['Boxes back to Default', 'Reset boxes to default'], ['Sliders back to Default', 'Reset sliders to default'], ['>Reset to defaults<', 'Reset to default'],
  ['>This is fine<', 'It’s fine'], ["'This is fine'", 'It’s fine'], ['>Keep anyway<', 'It’s fine'],
  ["'Create event'", 'Add the event'], ["'Create game'", 'Add the game'], ['>Create board event<', 'Add the unstaffed event'], ['Add the board event', 'Add the unstaffed event'], ['New board event', 'New unstaffed event'],
  ["'Create the check-in form", 'Make the check-in form'], ["'Create the ' + esc(M.year)", 'Make the … Crew form'],
  ['Trash the extras', 'Move N extras to Drive’s trash'], ['Put them back', 'Restore'], ["'Put back'", 'Restore'], ['Put mine back', 'Restore mine'],
  ['Read the answers now', 'Sync answers now'], ["'Sync answers<", 'Sync answers now'], ['>Go to the kits<', 'Open the kits'],
  ['>See the queue<', 'Open the queue'], ['>See the questions<', 'Preview the questions…'], ["'See sign-ups'", 'Open sign-ups'], ["'See who'", 'Open the answers'],
  ["'See problems'", 'Open the problems'], ["'See changes'", 'Open the changes'], ["'See overdue fixes'", 'Open overdue fixes'], ["'See loose ends'", 'Open loose ends'],
  ["'See seniors'", 'Open seniors'], ["'See offers'", 'Open offers'], ["'Jump to now<", 'Show the next event'], [">View</button>", 'Open'],
  ['Clear this shift (keeps locked)', 'Remove this shift’s crew (locked picks stay)'], ['Clear upcoming month (keeps locked)', 'Remove this month’s crews still to come (locked picks stay)'],
  ['>Clear the mark<', 'Remove the mark'], ["'Clear anyway'", 'Remove anyway'], ['Clear my entry (use the form)', 'Remove my entry (use the form)'],
  ["'Nothing to clear.'", 'Nothing to remove.'], ['>Delete all<', 'Remove all'], ['Task deleted.', 'Task removed.'], ['aria-label="Delete task"', 'Remove task'],
  ['aria-label="Delete this link"', 'Remove this link'], ['Use the bin to remove it', 'Use Remove (−) to take it off'],
  ["UI.toast('Taken off", 'Removed'], ['For someone else <span', 'Leave out my own details (for someone else)'], ["'That To-do item", 'That Needs you row'],
  ['>Start over<', 'Reset to default'], ['Could not ', 'Couldn’t'], ["failed: '", 'Couldn’t …:'],
  ['Back to the default', 'Reset to default'], ['>Back to the rule<', 'Reset to the rule'], ['>Back to the plan<', 'Reset to the plan'], ['>Default</button>', 'Reset to default'],
  ["'Take it off", 'Remove it'], ["'Take ' + from + ' off the form?'", 'Remove … from the form?'], ['Clear all skip it', 'Remove this shift’s crew'], ["'Open', 'invOpen'", 'Open <its tag>'],
  ['(keeps locked)', '(locked picks stay)'],
];

T('2.93.0 (R-45, 2348): no screen shows a retired label; each kind of action has one word', () => {
  const left = [];
  screens().forEach(({ f, s }) => RETIRED.forEach(([old, now]) => { if (s.indexOf(old) >= 0) left.push(f + ': “' + old + '” (say “' + now + '”)'); }));
  assert.deepEqual(left, []);
});

T('2.93.0 (2362): the bin means Delete (it asks first); a row taken off a list shows − and says Remove; × only closes or clears', () => {
  const bin = [], cross = [];
  screens().forEach(({ f, s }) => {
    for (const m of s.matchAll(/data-act="([A-Za-z]+)"[^<]{0,400}?icon\('trash'/g)) if (m[1] !== 'evDelete') bin.push(f + ': ' + m[1]);
    for (const m of s.matchAll(/aria-label="(Remove|Take|Delete)[^"]*"[^<]{0,120}?icon\('x'/g)) cross.push(f + ': ' + m[0].slice(0, 60));
  });
  assert.deepEqual(bin, [], 'the bin only on Delete');
  assert.deepEqual(cross, [], 'no × on a Remove');
});

T('2.93.0 (2342, your Keep): words that leave the app keep their words; the stored values and tag strings never change', () => {
  const C = S.C;
  const setup = fs.readFileSync(path.join(ROOT, 'src', 'view-setup.js'), 'utf8'), avail = fs.readFileSync(path.join(ROOT, 'src', 'view-availability.js'), 'utf8');
  assert.ok(/Decision: 'Keep anyway'/.test(setup), 'the stored decision is still Keep anyway');
  assert.ok(/data-d="Keep anyway">It’s fine</.test(avail), 'the button says It’s fine and records Keep anyway');
  assert.equal(C.coverMarkNote(3, '', ''), 'Taken off after posting v3; left open');
  assert.ok(/'Create the run of show'/.test(fs.readFileSync(path.join(ROOT, 'src', 'core', '18-todo.js'), 'utf8')));
});

T('what people look at is a display, on every screen; the names kept in the Sheet and in Drive stay', () => {
  const C = S.C;
  assert.equal(C.BOARD_MAIL_PURPOSE, 'Board buttons', 'Messages › Purpose finds the emails already sent');
  assert.equal(C.BOARD_FIT_FOLDER, 'For the board', 'the folder already in Drive');
  const old = [];
  screens().forEach(({ f, s }) => { for (const m of s.matchAll(/\bscoreboards?\b|\b(?:on|for|to) the board\b(?! folder|<\/b>)|\bboard work\b/gi)) old.push(f + ': ' + s.slice(Math.max(0, m.index - 40), m.index + 40)); });
  assert.deepEqual(old.filter(x => !/^view-people|skills check-in/.test(x)), [], 'the skills board on People is a real board');
});
