'use strict';
// Turns the waiting notes in docs/changes/ into the next version: both version constants, the changelog entry, and the notes removed.
// Only the release job on main runs this, so parallel pull requests never pick a number. Prints the version, or nothing without notes.
const fs = require('node:fs');
const path = require('node:path');
const VERSION = /(\bAPP_VERSION = '|\bvar VERSION = ')(\d+)\.(\d+)\.(\d+)(?=';)/;
const FILES = ['gas/Code.gs', 'src/core/00-base.js'];

/** One note → { bump, text }, or an error naming the file. */
function readNote(name, body) {
  const m = /^(minor|patch)\n+\*\*For you:\*\* ([^\n]+)\n*$/.exec(body.replace(/\r\n/g, '\n'));
  if (!m) throw new Error(`docs/changes/${name}: write "minor" or "patch", then one "**For you:** …" line`);
  return { bump:m[1], text:m[2].trim() };
}

function pending(root) {
  const dir = path.join(root, 'docs/changes');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md').sort()
    .map(name => ({ name, ...readNote(name, fs.readFileSync(path.join(dir, name), 'utf8')) }));
}

function release(root, date) {
  const notes = pending(root);
  if (!notes.length) return '';
  const sources = FILES.map(f => fs.readFileSync(path.join(root, f), 'utf8'));
  const found = sources.map((s, i) => { const m = VERSION.exec(s); if (!m) throw new Error(FILES[i] + ' names no version'); return m.slice(2).map(Number); });
  if (found[0].join() !== found[1].join()) throw new Error(FILES.join(' and ') + ' name different versions');
  const [major, minor, patch] = found[0];
  const next = notes.some(n => n.bump === 'minor') ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
  const log = path.join(root, 'docs/CHANGELOG.md'), md = fs.readFileSync(log, 'utf8'), at = md.search(/^## \[/m);
  if (at < 0) throw new Error('docs/CHANGELOG.md has no version heading');
  const features = notes.filter(n => n.bump === 'minor'), fixes = notes.filter(n => n.bump === 'patch');
  const entry = `## [${next}] – ${date}\n\n**For you:** ${features.concat(fixes).map(n => n.text).join(' ')}\n\n`;
  FILES.forEach((f, i) => fs.writeFileSync(path.join(root, f), sources[i].replace(VERSION, (m, lead) => lead + next)));
  fs.writeFileSync(log, md.slice(0, at) + entry + md.slice(at));
  notes.forEach(n => fs.unlinkSync(path.join(root, 'docs/changes', n.name)));
  return next;
}

if (require.main === module) console.log(release(path.resolve(__dirname, '..'), new Date().toISOString().slice(0, 10)));
module.exports = { release, pending };
