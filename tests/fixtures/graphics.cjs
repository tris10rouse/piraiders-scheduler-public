'use strict';
// Made-up OGraf packages for docs/engine/graphics-1/fixtures: the same bytes every time. `node tests/fixtures/graphics.cjs --write` writes them.
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const DIR = path.join(__dirname, '../../docs/engine/graphics-1/fixtures');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }, u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; };

/** A zip of [{ name, data, deflate, flags, method, attr, local (another name in the local header), size (a false size) }]. */
function zip(entries) {
  const parts = [], dir = []; let at = 0;
  for (const e of entries) {
    const data = Buffer.from(e.data || ''), body = e.deflate ? zlib.deflateRawSync(data) : data, name = Buffer.from(e.name), local = Buffer.from(e.local || e.name), size = e.size ?? data.length;
    const mid = [u16(e.flags ?? 0x800), u16(e.method ?? (e.deflate ? 8 : 0)), u16(0), u16(0x21), u32(zlib.crc32(data)), u32(body.length), u32(size)];
    const head = Buffer.concat([u32(0x04034b50), u16(20), ...mid, u16(local.length), u16(0), local]);
    dir.push(Buffer.concat([u32(0x02014b50), u16(0x0314), u16(20), ...mid, u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(e.attr ?? 0x81a40000), u32(at), name]));
    parts.push(head, body); at += head.length + body.length;
  }
  const cd = Buffer.concat(dir);
  return Buffer.concat([...parts, cd, u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(cd.length), u32(at), u16(0)]);
}
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64');
const text = (title, more) => ({ type:'string', title, ...more });
const manifest = (more = {}) => ({
  $schema:'https://ograf.ebu.io/v1/specification/json-schemas/graphics/schema.json', id:'synthetic-matchup', version:'1.0.0', name:'Matchup', main:'graphic.mjs', supportsRealTime:true, supportsNonRealTime:false, stepCount:1, customActions:[],
  v_piraiders:{ package:1, preview:'preview.png', checksums:'checksums.json', needs:['schools', 'game'] },
  schema:{ type:'object', properties:{
    homeName:text('Home', { default:'HOME' }), homeLogo:text('Home logo', { default:'' }), homeColor:text('Home colour', { default:'#112233', v_spx:{ ftype:'color' } }),
    awayName:text('Away', { default:'AWAY' }), awayLogo:text('Away logo', { default:'' }), awayColor:text('Away colour', { default:'#445566', v_spx:{ ftype:'color' } }),
    date:text('Date', { default:'' }), time:text('Time', { default:'' }), eventName:text('Game', { default:'' }), sponsorName:text('Sponsor', { default:'' }), logoFolder:text('Logo folder', { default:'' }),
    title:text('Title', { default:'GAME NIGHT', v_spx:{ ftype:'textfield' } }), note:text('Note', { default:'', v_spx:{ ftype:'textarea' } }),
    look:text('Look', { default:'dark', v_spx:{ ftype:'dropdown', items:[{ text:'Dark', value:'dark' }, { text:'Light', value:'light' }] } }), seconds:{ type:'integer', default:8 } } },
  ...more
});
/** One package. o: { manifest, files (more), sums (change checksums.json), entries (change the zip's entries) }. */
function pack(o = {}) {
  const m = o.manifest || manifest(), files = { 'matchup.ograf.json':JSON.stringify(m, null, 2) + '\n', 'graphic.mjs':'export default class extends HTMLElement {}\n', 'preview.png':PNG, 'art/mark.svg':'<svg xmlns="http://www.w3.org/2000/svg"/>\n', ...o.files };
  let sums = { files:Object.keys(files).map(p => ({ path:p, bytes:Buffer.byteLength(files[p]), sha256:sha(Buffer.from(files[p])) })) };
  if (o.sums) sums = o.sums(sums) || sums;
  let entries = [...Object.entries(files), ['checksums.json', JSON.stringify(sums, null, 2) + '\n']].map(([p, data]) => ({ name:'matchup/' + p, data, deflate:/json$|mjs$/.test(p) && !!o.deflate }));
  if (o.entries) entries = o.entries(entries) || entries;
  return zip(entries);
}
const props = more => ({ schema:{ type:'object', properties:{ ...manifest().schema.properties, ...more } } });
/** What each fixture is, and what a reader says of it. */
const PACKAGES = {
  'valid':{ result:'ok', bytes:() => pack() },
  'replaced':{ result:'ok', why:'a new version of valid, which takes its place', bytes:() => pack({ manifest:manifest({ version:'1.1.0' }) }) },
  'damaged':{ result:'checksums_mismatch', bytes:() => pack({ sums:s => { s.files[1].sha256 = sha('other bytes'); } }) },
  'unknown-need':{ result:'unknown_needs', bytes:() => pack({ manifest:manifest({ v_piraiders:{ ...manifest().v_piraiders, needs:['schools', 'weather'] } }) }) },
  'button-field':{ result:'unsupported_field', bytes:() => pack({ manifest:manifest(props({ go:text('Go', { v_spx:{ ftype:'button' } }) })) }) },
  'people-field':{ result:'unsupported_field', why:'a person’s field with sample text', bytes:() => pack({ manifest:manifest(props({ playerName:text('Name', { default:'Sample Name' }) })) }) },
  'unsafe-path':{ result:'unsafe_path', bytes:() => pack({ entries:L => { L[3].name = 'matchup/../mark.svg'; } }) },
  'version-conflict':{ result:'version_conflict', why:'the id and version of valid with other bytes; good on its own', bytes:() => pack({ manifest:manifest({ name:'Matchup again' }) }) }
};
/** Lineups of the valid package. The bad ones have the right fingerprints, so only the name is wrong: each refuses the whole lineup. */
const lineup = change => () => {
  const C = require('../../src/core'), d = JSON.parse(JSON.stringify(require('../../docs/engine/graphics-1-example.json'))), b = PACKAGES.valid.bytes(), p = d.packages[0], x = d.items[0];
  p.sha256 = sha(b); p.byteLength = p.sourceRevision.size = b.length; p.sourceRevision.md5 = crypto.createHash('md5').update(b).digest('hex'); p.deliveryPath = 'graphics/packages/' + p.sha256 + '.ograf.zip';
  Object.assign(x, { graphicVersion:'1.0.0', needs:['schools', 'game'] }); if (change) change(x);
  d.playbackFingerprint = C.graphicPlaybackFp(d); d.metadataFingerprint = C.engineMetadataFp(d); d.generation = C.engineGeneration(d.epoch, d.generationSequence, d.metadataFingerprint);
  return d;
};
const LINEUPS = { 'valid':lineup(), 'unlisted-field':lineup(x => { x.fields.stadiumName = 'Synthetic Stadium'; }), 'people-field':lineup(x => { x.typed.playerName = 'Sample Name'; }) };
/** Version 2 (docs/engine/GRAPHICS_2.md): one graphic that takes the standings, and its lineup with a table, without one, and three that are refused. */
const DIR2 = path.join(__dirname, '../../docs/engine/graphics-2/fixtures');
const area = title => text(title, { default:'1|AAA|Sample|9-9', v_spx:{ ftype:'textarea' } });
const standingsManifest = () => manifest({ id:'synthetic-standings', name:'Standings', v_piraiders:{ ...manifest().v_piraiders, needs:['schools', 'standings'] },
  schema:{ type:'object', properties:{ ...manifest().schema.properties, standings:area('Standings'), standingsTitle:text('Table title', { default:'SAMPLE' }), standingsDate:text('Table date', { default:'SAMPLE' }) } } });
const PACKAGES2 = { 'standings':{ result:'ok', bytes:() => pack({ manifest:standingsManifest() }) } };
const TABLE = { standings:'1|SYN|Synthetic High|3-0|6-1|2|#112233\n2|EXA|Example East|2-1|4-3|1|#445566\nT3|MAD|Made Up|0-2||3|\nT3||Sample Creek|0-2|1-6|4|#778899', standingsTitle:'District 1-X', standingsDate:'Through Friday, October 2' };
const lineup2 = change => () => {
  const C = require('../../src/core'), d = lineup()(), b = PACKAGES2.standings.bytes(), p = d.packages[0], x = d.items[0];
  p.sha256 = sha(b); p.byteLength = p.sourceRevision.size = b.length; p.sourceRevision.md5 = crypto.createHash('md5').update(b).digest('hex'); p.deliveryPath = 'graphics/packages/' + p.sha256 + '.ograf.zip';
  d.contractVersion = 'piraiders-graphics-lineup/2'; Object.assign(x, { graphicId:'synthetic-standings', displayName:'Standings', needs:['schools', 'standings'] }); Object.assign(x.fields, TABLE); if (change) change(x);
  d.playbackFingerprint = C.graphicPlaybackFp(d); d.metadataFingerprint = C.engineMetadataFp(d); d.generation = C.engineGeneration(d.epoch, d.generationSequence, d.metadataFingerprint);
  return d;
};
const LINEUPS2 = { 'standings':lineup2(), 'no-table':lineup2(x => { Object.keys(TABLE).forEach(k => delete x.fields[k]); }), 'half-table':lineup2(x => { delete x.fields.standingsDate; }), 'not-asked':lineup2(x => { x.needs = ['schools']; }), 'bad-line':lineup2(x => { x.fields.standings += '\n5|BAD|No Record'; }) };
module.exports = { DIR2, PACKAGES2, LINEUPS2, standingsManifest, DIR, PACKAGES, LINEUPS, PNG, manifest, pack, zip, sha, text };
if (require.main === module && process.argv.includes('--write')) {
  fs.mkdirSync(DIR, { recursive:true });
  for (const [n, x] of Object.entries(PACKAGES)) fs.writeFileSync(path.join(DIR, n + '.ograf.zip'), x.bytes());
  fs.mkdirSync(DIR2, { recursive:true });
  for (const [n, x] of Object.entries(PACKAGES2)) fs.writeFileSync(path.join(DIR2, n + '.ograf.zip'), x.bytes());
  for (const [n, d] of Object.entries(LINEUPS2)) fs.writeFileSync(path.join(DIR2, n + '.lineup.json'), JSON.stringify(d(), null, 2) + '\n');
  for (const [n, d] of Object.entries(LINEUPS)) fs.writeFileSync(path.join(DIR, n + '.lineup.json'), JSON.stringify(d(), null, 2) + '\n');
}
