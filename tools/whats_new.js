/* R-163 (row 9t): What's new, inside the app. Build-time only (Node): reads docs/CHANGELOG.md and gives the page its newest 30
 * versions in plain words (Core.whatsNewList), as one small script: window.WHATS_NEW = [{ v, date, text }, …].
 * The build stops when the newest version has no "**For you:**" line, or when a line shown would carry a decision number, an R-number,
 * a file name or a code mark (the release skill, step 3: every release writes its For you line in his words). */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');

/** The list from a CHANGELOG's text; throws with a plain reason when it can't be shown. */
function whatsNew(md, Core) {
  Core = Core || require(path.join(root, 'src/core'));
  const list = Core.whatsNewList(md, Core.WHATS_NEW_MAX);
  if (!list.length) throw new Error('docs/CHANGELOG.md: no "## [x.y.z] – YYYY-MM-DD" headings found for What\'s new');
  if (!list[0].own) throw new Error('docs/CHANGELOG.md: the newest version (' + list[0].v + ') has no "**For you:**" line (R-163: what he gets and where, in his words)');
  list.forEach(x => {
    if (!x.text) throw new Error('docs/CHANGELOG.md: ' + x.v + ' has nothing to show in What\'s new (write its "**For you:**" line)');
    const m = Core.WHATS_NEW_BAD.exec(x.text);
    if (m) throw new Error('docs/CHANGELOG.md: ' + x.v + '\'s What\'s new line says "' + m[0] + '" (no decision numbers, R-numbers, file names or code marks: rewrite its "**For you:**" line)');
  });
  return list.map(x => ({ v: x.v, date: x.date, text: x.text }));
}
/** The script the page gets ("<" written as <, so no "</script>" or "<?" can come from the text). */
function whatsNewJs(list) { return 'window.WHATS_NEW = ' + JSON.stringify(list).replace(/</g, '\\u003c') + ';'; }
function fromRepo(Core) { return whatsNew(fs.readFileSync(path.join(root, 'docs/CHANGELOG.md'), 'utf8'), Core); }

module.exports = { whatsNew, whatsNewJs, fromRepo };
