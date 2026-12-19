/* The glue for the Core module (2.63.0, the AI maintenance plan, session 3).
 * src/core/NN-*.js are pieces of ONE module (the old src/core.js cut at its section lines): they are not valid files alone.
 * source() gives the module's text: the parts in name order, each without its first line (the "PiRaiders Core, part NN" header),
 * joined with a newline. tools/build.js writes that text to dist/core.js and (with one header line) dist/gas/Core.gs;
 * src/core/index.js runs it for Node (require('../src/core')). Node only: never shipped to the page or Apps Script. */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = __dirname;
const PART_RE = /^\d\d-[a-z0-9-]+\.js$/, HEAD_RE = /^\/\* PiRaiders Core, part \d\d: .*\*\/$/;

/** The part files, in the order they are glued. */
function files() { return fs.readdirSync(DIR).filter(f => PART_RE.test(f)).sort(); }
/** One part's text without its header line (the header must be there: it is how a reader knows the file is a piece). */
function body(file) {
  const t = fs.readFileSync(path.join(DIR, file), 'utf8'), nl = t.indexOf('\n'), head = nl < 0 ? t : t.slice(0, nl);
  if (!HEAD_RE.test(head)) throw new Error('src/core/' + file + ': the first line must be the part header "/* PiRaiders Core, part NN: … */"');
  return t.slice(nl + 1);
}
/** The whole module, exactly as src/core.js was before the split. */
function source() { return files().map(body).join('\n'); }
module.exports = { files, body, source, DIR, PART_RE };
