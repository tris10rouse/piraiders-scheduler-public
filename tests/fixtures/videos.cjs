'use strict';
// Made-up lists of videos for docs/engine/VIDEOS_1.md. `node tests/fixtures/videos.cjs --write` writes them to docs/engine/videos-1/fixtures.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), C = require('../../src/core');
const DIR = path.join(__dirname, '../../docs/engine/videos-1/fixtures'), sha = b => crypto.createHash('sha256').update(b).digest('hex');
const YEAR = '2026-2027', PC = '11111111-1111-4111-8111-111111111111', localOf = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 19);
/** Bytes that are no video: only the list and the copy are tested with them. */
const BYTES = { intro:Buffer.from('made-up video one'), hype:Buffer.from('made-up video two, a little longer') };
const file = (key, event, data, more) => ({ 'File Key':key, 'School Year':YEAR, 'Event Key':event, Kind:'Board', Name:key + '.mp4', Button:key, 'Drive ID':'fake-' + key, Data:data ? JSON.stringify(data) : '', ...more });
const game = (key, date, more) => ({ 'Event Key':key, 'School Year':YEAR, 'Event Date':date, 'Event Name':'Game ' + key, 'Event Type':'Volleyball', Venue:'Test Arena', 'Home School':'North', 'Away School':'Visitors ' + key, 'Event Start':'18:00', ...more });
const db = (files, o = {}) => ({
  Settings:[{ Setting:'Active School Year', Value:YEAR }], 'School Years':[{ 'School Year':YEAR, 'First Day':'2026-08-01', 'Last Day':'2027-06-01' }],
  'Event Types':[{ 'Event Type':'Volleyball', 'Has Opponent':true, 'Staffing Mode':'Crew' }], Venues:[{ Venue:'Test Arena' }],
  Boards:[['SB', 'Board'], ...(o.dak ? [['DAK', 'Daktronics Playback']] : []), ['NDI', 'NDI Playback Engine']].map(([k, kind]) => ({ 'Board Key':k, Name:k, Kind:kind, Venue:'Test Arena', Active:true, Serves:kind === 'Board' ? '' : 'SB' })),
  'Board Buttons':o.buttons || [], Events:[game('G1', '2026-10-01'), game('G2', '2026-10-08')], 'Event Files':files });
const model = (files, o) => C.buildModel(db(files, o), { year:YEAR, now:'2026-09-17T09:00' });
const sels = M => { const plan = C.engineCatalogPlan(M, [{ id:PC, board:'NDI' }], { [PC]:['piraiders-event-catalog/2', 'piraiders-event-catalog/3'] }); return { plan, sels:C.engineSelections(M, { localOf, plan }) }; };
const drive = b => ({ sha256:sha(b), byteLength:b.length, type:'mp4' });
function catalog(M, files, more) {
  const x = sels(M);
  return C.videoCatalog({ feedId:'33333333-3333-4333-8333-333333333333', epoch:1, generatedAt:'2026-09-17T14:00:00Z', schoolYear:YEAR, systems:x.plan.systems, events:C.videoEvents(x.sels, { NDI:1 }), files, ...more });
}
const valid = () => catalog(model([file('Intro', 'G1', { 'piraiders.outputs':{ NDI:2 }, 'piraiders.video':{ end:'hold' } }), file('Hype', 'G1', { 'piraiders.video':{ end:'loop', sound:false } }), file('Intro', 'G2'), file('Late', 'G2')]),
  { 'fake-Intro':drive(BYTES.intro), 'fake-Hype':drive(BYTES.hype) });
const change = f => () => { const d = valid(); f(d); return d; };
/** name: [the list, whether an Engine takes it] */
const LISTS = { valid:[valid, true], empty:[change(d => { d.events = []; d.files = []; }), true],
  'unknown-detail':[change(d => { d.events[1].videos.find(v => v.problem).problem.detail = 'something_new'; }), false], 'both-file-and-problem':[change(d => { d.events[0].videos[0].problem = { code:'WAITING', detail:'copying' }; }), false],
  'extra-member':[change(d => { d.events[0].videos[0].loop = true; }), false], 'unknown-end':[change(d => { d.events[0].videos[0].atEnd = 'fade'; }), false] };
if (process.argv.includes('--write')) { fs.mkdirSync(DIR, { recursive:true }); for (const [n, [f]] of Object.entries(LISTS)) fs.writeFileSync(path.join(DIR, n + '.json'), JSON.stringify(f(), null, 1) + '\n'); }
module.exports = { DIR, LISTS, BYTES, YEAR, PC, file, game, db, model, sels, catalog, drive, sha };
