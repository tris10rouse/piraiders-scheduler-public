'use strict';
// One load order for the preview, the Apps Script page and local checks.
const files = [
  'vendor-qrcode.js', 'app-base.js', 'view-impw.js', 'view-lists.js', 'view-layout.js',
  'view-home.js', 'view-today.js', 'view-schedule.js', 'view-tune.js', 'view-cover.js',
  'view-availability.js', 'view-events.js', 'view-evpage.js', 'view-files.js', 'view-board.js',
  'view-mimport.js', 'view-contacts.js', 'view-sponsors.js', 'view-schools.js', 'view-library.js', 'view-graphics.js', 'view-standings.js',
  'view-byevent.js', 'view-playback.js', 'view-game.js', 'view-hype.js', 'view-evgrid.js', 'view-evcal.js',
  'view-attgrid.js', 'view-evind.js', 'view-ind.js', 'view-export.js', 'view-matchup.js',
  'view-setup.js', 'view-backup.js', 'view-trips.js', 'view-tell.js', 'view-crewfiles.js',
  'view-people.js', 'view-extras.js', 'view-training.js', 'view-season.js', 'view-deck.js',
  'view-trainai.js', 'view-compose.js', 'view-hiring.js', 'view-offers.js', 'view-forms.js',
  'view-formpic.js', 'view-hours.js', 'view-homeset.js', 'view-feed.js', 'view-alerts.js',
  'view-ai.js', 'view-ros.js', 'view-assist.js', 'view-fix.js', 'view-inv.js',
  'view-invai.js', 'view-send.js', 'view-bug.js', 'view-search.js', 'view-help.js', 'view-help-text.js',
  'view-tour.js',
];

function stripChecked(js, name) {
  const out = require('./strip_js.js').strip(js);
  try { new (require('node:vm').Script)(out, { filename: name }); }
  catch (e) { throw new Error(name + ' does not parse once stripped (tools/strip_js.js): ' + e.message); }
  return out;
}

// The server's files (evaluated on every call to Google): no comments or indentation, every line still where it was.
function stripServer(js, name) {
  const { stripKeepLines, tokens } = require('./strip_js.js'), out = stripKeepLines(js) + '\n';
  try { new (require('node:vm').Script)(out, { filename: name }); }
  catch (e) { throw new Error(name + ' does not parse once stripped (tools/strip_js.js): ' + e.message); }
  if (tokens(out).join('\0') !== tokens(js).join('\0')) throw new Error(name + ' changed when stripped (tools/strip_js.js)');
  return out;
}

function checkClient(js, name) {
  new (require('node:vm').Script)(js, { filename: name });
  const out = stripChecked(js, name);
  if (out.includes('<?')) throw new Error('"<?" would break Apps Script templates');
  if (out.includes('srAwardsOpen')) throw new Error('Season in review belongs in SeasonReview.html');
  if (name === 'view-season.js' && Buffer.byteLength(js) > 2048)
    throw new Error('src/view-season.js is over 2 KB');
  return out;
}

module.exports = { files, stripChecked, stripServer, checkClient };
