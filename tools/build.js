/* 2.73.0 (R-92): view-ros.js after view-ai.js. */
/* Build: one source tree, two outputs. (2.63.1: Core.gs's header line names src/core/, decision 1779.) (2.63.0: src/core/NN-*.js glued into dist/core.js and Core.gs; see src/core/README.md.) (2.55.0: src/year-sim.js goes into the preview pages, before demo-server.js.)
 *   dist/artifact.html      preview page (demo data + in-browser server), published as an artifact
 *   dist/gas/Index.html     the real web app for Apps Script (data injected by Code.gs)
 *   dist/gas/Core.gs        the same scheduling logic for the server
 *   dist/gas/*.gs           server files copied from gas/ */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const shell = src('shell.html').replace('/*CSS*/', () => src('styles.css'));
// 2.63.0 (the AI maintenance plan, session 3): the Core module is src/core/NN-*.js, glued by src/core/glue.js into one text that is
// byte for byte the old src/core.js. dist/core.js keeps that text (Node and stack traces use it); Core.gs is the same text with its header line.
const coreSrc = require(path.join(root, 'src/core/glue.js')).source();
// 2.63.1 (your Change on decision 1779): Core.gs's first line names the files to edit (it said src/core.js until 2.63.0).
const CORE_GS_HEADER = '/** Shared scheduling logic. Generated from src/core/ (00-base.js … 35-api.js, glued by tools/build.js) — edit there. */';
try { new (require('vm').Script)(coreSrc, { filename: 'dist/core.js' }); } catch (e) { throw new Error('src/core/*.js does not parse once glued (dist/core.js): ' + e.message); }
// R-120 part 2d-2 (row 5c, 3930): the page's own code ships without comments and indentation (tools/strip_js.js; nothing renamed,
// line breaks kept). The vendored QR code library keeps its licence text as is; dist/core.js and Core.gs keep their comments.
const STRIP = require('./strip_js.js'), stripChecked = (js, name) => { const out = STRIP.strip(js); try { new (require('vm').Script)(out, { filename: name }); } catch (e) { throw new Error(name + ' does not parse once stripped (tools/strip_js.js): ' + e.message); } return out; };
const app = ['vendor-qrcode.js', 'app-base.js', 'view-impw.js', 'view-lists.js', 'view-layout.js', 'view-home.js', 'view-today.js', 'view-schedule.js', 'view-tune.js', 'view-cover.js', 'view-availability.js', 'view-events.js', 'view-evpage.js', 'view-files.js', 'view-board.js', 'view-mimport.js', 'view-contacts.js', 'view-sponsors.js', 'view-schools.js', 'view-library.js', 'view-byevent.js', 'view-playback.js', 'view-hype.js', 'view-evgrid.js', 'view-evcal.js', 'view-attgrid.js', 'view-evind.js', 'view-ind.js', 'view-export.js', 'view-matchup.js', 'view-setup.js', 'view-backup.js', 'view-trips.js', 'view-tell.js', 'view-crewfiles.js', 'view-people.js', 'view-extras.js', 'view-training.js', 'view-season.js', 'view-deck.js', 'view-trainai.js', 'view-compose.js', 'view-hiring.js', 'view-offers.js', 'view-forms.js', 'view-formpic.js', 'view-hours.js', 'view-homeset.js', 'view-feed.js', 'view-alerts.js', 'view-ai.js', 'view-ros.js', 'view-assist.js', 'view-fix.js', 'view-inv.js', 'view-invai.js', 'view-send.js', 'view-bug.js', 'view-help.js', 'view-help-text.js', 'view-tour.js'].map(f => f === 'vendor-qrcode.js' ? src(f) : stripChecked(src(f), f)).join('\n');
// 2.24.0: every client file must at least parse; a syntax error would otherwise only show as a page that never loads.
fs.readdirSync(path.join(root, 'src')).filter(f => /\.js$/.test(f) && f !== 'demo-data.js' && f !== 'demo-real.js').forEach(f => { try { new (require('vm').Script)(src(f), { filename: f }); } catch (e) { throw new Error('src/' + f + ' does not parse: ' + e.message); } });
const tag = js => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>';
// R-22 part 1 (decision 3473): Season in review loads only when opened. Its rules (the /*LAZY-SEASON*/ blocks of core) are cut out of the
// page's core and go, with src/season/*.css and *.js, into dist/gas/SeasonReview.html: the starter skips it, apiSeasonAssets reads it
// from the installed zip when the screen first opens. The preview carries it as one string (window.SEASON_SRC), parsed only on open.
const LAZY_RE = /\/\*LAZY-SEASON\*\/[\s\S]*?\/\*END LAZY-SEASON\*\//g;
const seasonRules = (/\/\*LAZY-SEASON\*\/[\s\S]*?var seasonPart = (function \(K\) \{[\s\S]*?\n  \});\s*\/\*END LAZY-SEASON\*\//.exec(coreSrc) || [])[1];
if (!seasonRules) throw new Error('core: the Season in review block (var seasonPart = function (K) {…}) is missing');
const seasonDir = path.join(root, 'src/season'), seasonFiles = ext => fs.readdirSync(seasonDir).filter(f => f.endsWith(ext)).sort().map(f => fs.readFileSync(path.join(seasonDir, f), 'utf8'));
const seasonJs = '(function () { var seasonPart = ' + seasonRules + '; var sp = seasonPart(Core); Object.keys(sp).forEach(function (k) { Core[k] = sp[k]; }); })();\n' + seasonFiles('.js').join('\n');
try { new (require('vm').Script)(seasonJs, { filename: 'SeasonReview.js' }); } catch (e) { throw new Error('src/season/*.js does not parse: ' + e.message); }
const seasonHtml = '<style>\n' + seasonFiles('.css').join('\n') + '\n</style>\n<script>\n' + seasonJs.replace(/<\/script/gi, '<\\/script') + '\n</script>\n';
if (seasonHtml.indexOf('<?') >= 0) throw new Error('"<?" would break Apps Script templates (SeasonReview.html)');
const seasonSrcJs = 'window.SEASON_SRC = ' + JSON.stringify(seasonHtml).replace(/<\//g, '<\\/') + ';';
// The page gets core.js without its server-only parts (the one-time Overview import): less to load every time.
const pageSource = coreSrc.replace(/\/\*SERVER-ONLY[\s\S]*?\/\*END SERVER-ONLY\*\//g, '').replace(LAZY_RE, '');
if (/importOverview\s*\(/.test(pageSource)) throw new Error('server-only code left in the page');
if (/seasonPart/.test(pageSource)) throw new Error('Season in review\'s rules left in the page');
const clientCore = stripChecked(pageSource, 'core.js (page)');
for (const js of [app, coreSrc, src('demo-server.js')]) if (js.indexOf('<?') >= 0) throw new Error('"<?" would break Apps Script templates');
// R-163: What's new, the newest 30 versions' "For you:" lines from docs/CHANGELOG.md (tools/whats_new.js stops the build if the newest has none).
const WN = require('./whats_new.js'), whatsNewJs = stripChecked(WN.whatsNewJs(WN.fromRepo(require(path.join(root, 'src/core')))), 'whats-new.js');
fs.mkdirSync(path.join(root, 'dist/gas'), { recursive: true });
if (!process.argv.includes('--app-only')) {
  const demoIcs = 'window.DEMO_ICS = ' + JSON.stringify(fs.readFileSync(path.join(root, 'tests/fixtures/wylie-varsity.ics'), 'utf8')) + ';' +
    ' window.DEMO_DISTRICT_ICS = ' + JSON.stringify(fs.readFileSync(path.join(root, 'tests/fixtures/wylie-district-dates.ics'), 'utf8')) + ';';  // 2.50.0 (R-70): a made-up District Dates calendar
  const artifact = shell.replace('/*SCRIPTS*/', () => [tag(clientCore), tag(whatsNewJs), tag(src('demo-data.js')), tag(demoIcs), tag(seasonSrcJs), tag(src('year-sim.js')), tag(src('demo-server.js')), tag(app), tag('App.start();')].join('\n'));
  // R-146: the preview carries the tab icon in its page (the real app's comes from appPage_: Google ignores a link inside its pages).
  const tabIcon = (/TAB_ICON_PNG_ = '([A-Za-z0-9+/=]+)'/.exec(fs.readFileSync(path.join(root, 'gas/TabIcon.gs'), 'utf8')) || [])[1];
  if (!tabIcon) throw new Error('gas/TabIcon.gs has no icon: run node tools/make_icon.js');
  const artifactIco = artifact.replace('</title>', () => '</title>\n<link rel="icon" type="image/png" href="data:image/png;base64,' + tabIcon + '">');
  fs.writeFileSync(path.join(root, 'dist/artifact.html'), artifactIco);
  const wrap = a => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style></head><body>\n' + a + '\n</body></html>';
  fs.writeFileSync(path.join(root, 'dist/test.html'), wrap(artifact));
}
const gasHtml = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<base target="_top">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
  shell.split('<header')[0] + '</head>\n<body>\n<header' + shell.split('<header')[1].replace('/*SCRIPTS*/', () => [
    // 5c part 1 (the Opening screen): the page's data, then src/opening.js (it draws at once and asks for the data), then the app's code
    // as one script it runs once the screen is drawn (type text/x-pr: the browser keeps it unrun; the same text as before, in one piece).
    '<script>window.__BOOT__ = <?!= bootJson ?>;</script>', tag(stripChecked(src('opening.js'), 'opening.js')),
    prCodeTag()].join('\n')) + '\n</body>\n</html>\n';
// Q-041 (5c part 2): the code carries its version and check value (Core.codeSum of exactly the script's text), so the page can tell a copy
// kept on this computer is this version's and undamaged; the server sends the page with this script left empty (gas/Code.gs pageCodeSplit_).
function prCodeTag() {
  const t = tag([clientCore, whatsNewJs, app, 'App.start();'].join('\n;\n')), body = t.slice('<script>'.length, t.length - '</script>'.length);
  if (body.indexOf('</script>') >= 0) throw new Error('the app code has a </script> in it');
  const C = require(path.join(root, 'src/core'));
  return '<script type="text/x-pr" id="prCode" data-v="' + C.VERSION + '" data-sum="' + C.codeSum(body) + '">' + body + '</script>';
}
if ((gasHtml.match(/<script type="text\/x-pr" id="prCode"[ >]/g) || []).length !== 1) throw new Error('the page needs exactly one #prCode script (5c part 1)');
fs.writeFileSync(path.join(root, 'dist/gas/Index.html'), gasHtml);
fs.writeFileSync(path.join(root, 'dist/gas/SeasonReview.html'), seasonHtml);  // R-22 part 1: in the zip's apps-script/, read by apiSeasonAssets
// R-22 part 1 (3473): the page every open gets carries only Season in review's loader (src/view-season.js), at most 2 KB.
if (Buffer.byteLength(src('view-season.js')) > 2048) throw new Error('src/view-season.js is over 2 KB: Season in review belongs in src/season/ (it loads only when opened)');
if (gasHtml.indexOf('srAwardsOpen') >= 0) throw new Error('Season in review\'s screen code is in the page: it belongs in SeasonReview.html');
fs.writeFileSync(path.join(root, 'dist/core.js'), coreSrc);
fs.writeFileSync(path.join(root, 'dist/gas/Core.gs'), CORE_GS_HEADER + '\n' + coreSrc);
for (const f of fs.readdirSync(path.join(root, 'gas'))) fs.copyFileSync(path.join(root, 'gas', f), path.join(root, 'dist/gas', f));
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema.json'), 'utf8'));
fs.writeFileSync(path.join(root, 'dist/gas/Schema.gs'), '/** Sheet layout. Generated from schema.json — edit there. */\nvar SCHEMA = ' + JSON.stringify({ schemaVersion: schema.schemaVersion, tables: schema.tables }, null, 1) + ';\n');
console.log('Built Apps Script and starter');
// The starter (2.6.0): the one file pasted into Apps Script for automatic updates from Drive. Its manifest is the
// app's manifest, and it must name every function the app hands to a menu or trigger (Google calls those by name).
{
  const manifest = fs.readFileSync(path.join(root, 'gas/appsscript.json'), 'utf8'), man = JSON.parse(manifest);
  const starter = fs.readFileSync(path.join(root, 'starter/Starter.gs'), 'utf8');
  if (starter.indexOf('/*MANIFEST*/null') < 0) throw new Error('starter: manifest placeholder missing');
  const handlers = JSON.parse(/var UPD_HANDLERS = (\[[^\]]*\]);/.exec(starter)[1].replace(/'/g, '"').replace(/\s+/g, ' '));
  const gasAll = fs.readdirSync(path.join(root, 'dist/gas')).filter(f => f.endsWith('.gs')).map(f => fs.readFileSync(path.join(root, 'dist/gas', f), 'utf8')).join('\n');
  const re = /addItem\(\s*'(?:[^'\\]|\\.)*'\s*,\s*'([A-Za-z0-9_$]+)'\s*\)|newTrigger\(\s*'([A-Za-z0-9_$]+)'\s*\)/g; let m;
  while ((m = re.exec(gasAll))) { const fn = m[1] || m[2]; if (handlers.indexOf(fn) < 0) throw new Error('starter: the app hands ' + fn + ' to a menu or trigger; add it to UPD_HANDLERS and a stub in starter/Starter.gs'); }
  handlers.forEach(fn => { if (!new RegExp('\\nfunction ' + fn.replace(/\$/g, '\\$') + '\\(').test(starter)) throw new Error('starter: no stub for ' + fn); });
  if (/\n(function|var) (upd[A-Z_]|updater|UPD_)/.test('\n' + gasAll)) throw new Error('starter: app code uses a name reserved for the starter (upd…/updater…/UPD_…)');
  if (!/\nfunction appPage_\(/.test(gasAll) || !/\nfunction api\(/.test(gasAll)) throw new Error('starter: the app needs appPage_ and api for the starter');
  const keep = { oauthScopes: man.oauthScopes, dependencies: man.dependencies || {} };
  fs.mkdirSync(path.join(root, 'dist/starter'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/starter/Code.gs'), starter.replace('/*MANIFEST*/null', () => JSON.stringify(keep)));
  fs.writeFileSync(path.join(root, 'dist/starter/appsscript.json'), manifest);
}
