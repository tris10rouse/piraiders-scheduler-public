/* Shared setup for the R-176 checks (parts 97 and 98): made-up Board data, made-up PNG headers and an Intl-based local clock. Not a check file. */
'use strict';
const S = require('./_shared.js');
const { C, T, assert, clone, live } = S;
const crypto = require('crypto');

const NOW = '2026-10-09T10:00';
const model = (db, now) => C.buildModel(db, { year: '2026-2027', now: now || NOW });
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const localOf = ms => { const p = {}; fmt.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute + ':' + p.second; };
const FEED = '123e4567-e89b-42d3-a456-426614174000';
const fileRow = (key, ev, name, o) => Object.assign({ 'File Key': key, 'School Year': '2026-2027', 'Event Key': ev, Kind: 'Board', Name: name, Link: '', 'Drive ID': 'DRV_' + key + '_xxxxxx',
  'Crew Can See': false, 'Added At': '2026-10-01T09:00', Button: '', 'On Board': false, Data: '', Notes: '' }, o || {});
const base = () => {
  const db = clone(live);
  const ev0 = db.Events.find(e => e['Event Key'] === 'EV0003');
  const add = (k, o) => db.Events.push(Object.assign({}, ev0, { 'Event Key': k, 'Event Date': '2026-10-23', Venue: 'Test Stadium', Board: 'BD0001', 'Board Loaded': false, Cancelled: false, Tentative: false }, o || {}));
  add('EV9701'); add('EV9702', { Board: '', Venue: 'Practice Field' });  /* Q-073 part 1: at a venue with no board, so its blank Board stays unresolved */ add('EV9703', { Cancelled: true }); add('EV9704', { 'Event Date': '2026-11-01', 'Event Start': '01:30', 'Event End': '' });
  add('EV9705', { 'Event Date': '2027-03-14', 'Event Start': '02:30' }); add('EV9706', { 'Event Date': '2026-09-01' }); add('EV9707', { 'Event Date': '2026-10-02' });
  db.Boards = [C.boardRow({ key: 'BD0001', name: 'Stadium board', venue: 'Test Stadium' }), C.boardRow({ key: 'BD0002', name: 'Ribbon board', venue: 'Test Stadium' }), C.boardRow({ key: 'BD0003', name: 'Anywhere board', venue: '' })];
  db['Board Buttons'] = [C.boardButtonRow({ key: 'BB0001', board: 'BD0002', label: 'Sponsors', name: 'Sponsors loop.png', driveId: 'DRV_BB0001_xxxxxx', types: 'Football' }),
    C.boardButtonRow({ key: 'BB0002', board: 'BD0003', label: 'Senior Night', name: 'Senior.png', driveId: 'DRV_BB0002_xxxxxx', types: 'Football' })];
  db['Event Files'] = (db['Event Files'] || []).concat([
    fileRow('EF9710', 'EV9701', 'Senior slide 10.png', { Button: 'Senior  Night ' }), fileRow('EF9702', 'EV9701', 'Senior slide 2.png', { Button: 'senior night', 'On Board': true }),
    fileRow('EF9701', 'EV9701', 'Senior slide 1.png', { Button: 'Senior Night' }), fileRow('EF9703', 'EV9701', 'Senior slide 3.png', { Button: 'Senior Night', 'Drive ID': 'DRV_EF9701_xxxxxx' }),
    fileRow('EF9704', 'EV9701', 'Hype.mp4', { Button: 'Hype' }), fileRow('EF9705', 'EV9701', 'Link only', { Button: 'Link', 'Drive ID': '', Link: 'https://example.invalid/x' }),
    fileRow('EF9706', 'EV9702', 'Drumline 1.png', { Button: 'Drumline' }), fileRow('EF9707', 'EV9702', 'Drumline 2.png', { Button: 'Drumline' }), fileRow('EF9708', 'EV9701', 'Walk-on.png')]);
  return db;
};
const png = (w, h) => { const b = Buffer.alloc(45); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]).copy(b); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); b[24] = 8; b[25] = 6; b.write('IEND', 37); return b; };
const assetOf = (id, bytes) => { const i = C.engineImageInfo(bytes); return Object.assign({ originalDriveId: id, viaShortcutId: null, sourceRevision: { md5: 'd'.repeat(32), size: bytes.length, modifiedTime: '2026-10-01T14:00:00.000Z', headRevisionId: null }, sha256: sha(bytes) }, i); };
const table = () => { const t = {}; ['DRV_EF9701_xxxxxx', 'DRV_EF9702_xxxxxx', 'DRV_EF9710_xxxxxx', 'DRV_BB0001_xxxxxx', 'DRV_BB0002_xxxxxx', 'DRV_EF9706_xxxxxx', 'DRV_EF9707_xxxxxx'].forEach((id, i) => { t[id] = assetOf(id, png(1600 + i, 900)); });
  t.DRV_EF9704_xxxxxx = { problem: C.engineKindProblem('video/mp4') }; return t; };
const ctx = (seq, o) => Object.assign({ feedId: FEED, epoch: 1, generationSequence: seq || 1, generatedAt: '2026-10-09T15:00:00Z', assets: table() }, o || {});
const sels = (db, now) => C.engineSelections(model(db || base(), now), { localOf });
const find = (r, ev, pred) => r.events.find(e => e.eventKey === ev).selections.filter(pred || (() => true));
module.exports = { S, C, T, assert, clone, live, crypto, NOW, model, sha, localOf, FEED, fileRow, base, png, assetOf, table, ctx, sels, find };
