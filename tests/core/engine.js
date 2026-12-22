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

T('R-176 1a.1: SHA-256 equals Node’s crypto on empty, ASCII, multibyte, 1 MiB and every length to 130 bytes; JCS sorts keys by UTF-16 code units and refuses non-integers', () => {
  ['', 'abc', 'é漢😀  ', 'x'.repeat(1 << 20)].forEach(s => assert.equal(C.engineSha256(s), sha(Buffer.from(s, 'utf8')), 'string ' + s.length));
  for (let n = 0; n <= 130; n++) { const b = crypto.randomBytes(n); assert.equal(C.engineSha256(b), sha(b), 'bytes ' + n); assert.equal(C.engineSha256(Array.from(b)), sha(b), 'array ' + n); }
  assert.deepEqual(C.engineUtf8('\ud800x'), [0xEF, 0xBF, 0xBD, 0x78], 'a lone surrogate is U+FFFD');
  assert.equal(C.engineJcs({ b: 1, a: [true, null, '€\n'], 'é': 0, A: -5, '😀': 1, 'ﬁ': 2 }), '{"A":-5,"a":[true,null,"€\\n"],"b":1,"é":0,"😀":1,"ﬁ":2}');
  assert.throws(() => C.engineJcs({ x: 1.5 })); assert.throws(() => C.engineJcs(9007199254740992)); assert.throws(() => C.engineJcs({ x: undefined }));
  assert.equal(C.engineSelectionId(['2026-2027', 'EV-1', 'BD-1', 'event', 'senior night']), 'sel_' + sha(JSON.stringify(['2026-2027', 'EV-1', 'BD-1', 'event', 'senior night'])).slice(0, 32));
  assert.equal(C.engineNormLabel('  Senior \t Night\n'), 'senior night');
});

T('R-176 1a.1: event buttons group by normalized label in the Board tab’s natural order with repeats kept; a blank Board keeps every row as BOARD_UNRESOLVED', () => {
  const r = sels(), ev = find(r, 'EV9701', s => s.origin === 'event');
  const sn = ev.find(s => s.button.normalizedLabel === 'senior night');
  assert.deepEqual(sn.identityTuple, ['2026-2027', 'EV9701', 'BD0001', 'event', 'senior night']);
  assert.equal(sn.selectionId, C.engineSelectionId(sn.identityTuple));
  assert.deepEqual(sn.rows.map(x => x.fileKey), ['EF9701', 'EF9702', 'EF9703', 'EF9710'], 'natural (1, 2, 3, 10), not Sheet row order');
  const m = C.engineManifest(sn, ctx(1));
  assert.equal(m.manifestState, 'complete');
  assert.deepEqual(m.occurrences.map(o => o.assetKey), ['a1', 'a2', 'a1', 'a3'], 'the same Drive file twice is one asset, two occurrences (V7)');
  assert.deepEqual(m.occurrences.map(o => o.position), [1, 2, 3, 4]);
  assert.equal(m.sourceTicks.onBoardAll, false); assert.equal(m.sourceTicks.loadedForYear, null); assert.equal(m.button.templateButtonKey, null);
  assert.equal(m.assets[0].deliveryPath, 'assets/' + m.assets[0].sha256 + '.png');
  const un = find(r, 'EV9702', s => s.origin === 'event')[0], mu = C.engineManifest(un, ctx(1));
  assert.deepEqual(un.identityTuple[2], ''); assert.equal(mu.board.boardKey, null);
  assert.equal(mu.manifestState, 'incomplete'); assert.deepEqual(mu.assets, []);
  assert.deepEqual(mu.occurrences.map(o => [o.assetKey, o.problem.code, o.problem.occurrenceKey]), [[null, 'BOARD_UNRESOLVED', 'EF9706'], [null, 'BOARD_UNRESOLVED', 'EF9707']]);
  assert.deepEqual(mu.problems, [{ code: 'BOARD_UNRESOLVED', detail: null, occurrenceKey: null }]);
  const hype = C.engineManifest(ev.find(s => s.button.normalizedLabel === 'hype'), ctx(1)), link = C.engineManifest(ev.find(s => s.button.normalizedLabel === 'link'), ctx(1));
  assert.deepEqual([hype.manifestState, hype.problems], ['incomplete', [{ code: 'UNSUPPORTED_KIND', detail: 'video', occurrenceKey: 'EF9704' }]]);
  assert.deepEqual(link.occurrences[0].problem, { code: 'UNSUPPORTED_KIND', detail: 'link', occurrenceKey: 'EF9705' }, 'a link is never fetched');
});

T('R-176 1a.1: a season button is one selection per fitting event on its own board (two boards at one venue; a board with no venue fits everywhere; a blank Events.Board doesn’t stop it)', () => {
  const r = sels();
  const s1 = find(r, 'EV9701', s => s.origin === 'season'), s2 = find(r, 'EV9702', s => s.origin === 'season');
  assert.deepEqual(s1.map(s => s.identityTuple.slice(2)), [['BD0002', 'season', 'BB0001'], ['BD0003', 'season', 'BB0002']]);
  assert.deepEqual(s2.map(s => s.identityTuple[2]), ['BD0003'], 'case 2c: the event’s Board is blank, its season selections are not');
  assert.equal(s1[1].button.templateButtonKey, s2[0].button.templateButtonKey);
  assert.notEqual(s1[1].selectionId, s2[0].selectionId, 'one Button Key at two events = two selections');
  const m = C.engineManifest(s1[0], ctx(1));
  assert.equal(m.manifestState, 'complete'); assert.equal(m.button.templateButtonKey, 'BB0001'); assert.equal(m.occurrences[0].fileKey, null); assert.equal(m.occurrences[0].occurrenceKey, 'BB0001');
  assert.equal(m.sourceTicks.onBoardAll, null); assert.equal(m.sourceTicks.loadedForYear, false);
  const sh = find(r, 'EV9701').filter(s => s.button.normalizedLabel === 'senior night');
  assert.deepEqual(sh.map(s => [s.origin, s.labelShared]), [['event', true], ['season', true]], 'an event and a season button share a label: flagged, never merged');
  const cx = find(r, 'EV9703', s => s.origin === 'season');
  assert.equal(cx.length, 2, 'a cancelled event keeps its season selections');
  assert.deepEqual(r.events.find(e => e.eventKey === 'EV9703').event.eligibility, { eligible: false, reasonCodes: ['CANCELLED'] });
});

T('R-176 1a.1: a blank-Button rename is a new identity; a tick-only change keeps playbackFingerprint and changes metadataFingerprint (a metadata-only generation)', () => {
  const db = base(), ids = d => find(sels(d), 'EV9701', s => s.origin === 'event').map(s => s.selectionId);
  const before = ids(db), walk = find(sels(db), 'EV9701', s => s.button.normalizedLabel === 'walk-on.png')[0];
  assert.ok(walk, 'a blank Button takes the file’s Name');
  const db2 = clone(db); db2['Event Files'].find(f => f['File Key'] === 'EF9708').Name = 'Walk-on v2.png';
  const after = ids(db2);
  assert.ok(after.indexOf(walk.selectionId) < 0, 'renaming a blank-Button file is a new identity (case 3c)');
  assert.equal(after.length, before.length);
  const db4 = clone(db); db4['Event Files'].find(f => f['File Key'] === 'EF9710').Name = 'Senior slide 0.png';
  assert.ok(ids(db4).indexOf(find(sels(db), 'EV9701', s => s.button.normalizedLabel === 'senior night')[0].selectionId) >= 0, 'a labelled button keeps its identity when a file is renamed');
  const a = C.engineManifest(find(sels(db), 'EV9701', s => s.button.normalizedLabel === 'senior night' && s.origin === 'event')[0], ctx(4));
  const db3 = clone(db); db3['Event Files'].filter(f => f['Event Key'] === 'EV9701').forEach(f => { f['On Board'] = true; });
  const b = C.engineManifest(find(sels(db3), 'EV9701', s => s.button.normalizedLabel === 'senior night' && s.origin === 'event')[0], ctx(5, { generatedAt: '2026-10-09T15:01:00Z' }));
  assert.equal(a.playbackFingerprint, b.playbackFingerprint); assert.notEqual(a.metadataFingerprint, b.metadataFingerprint); assert.equal(b.sourceTicks.onBoardAll, true);
  assert.ok(C.engineChanged(a, b));
  const again = C.engineManifest(find(sels(db), 'EV9701', s => s.button.normalizedLabel === 'senior night' && s.origin === 'event')[0], ctx(9, { generatedAt: '2027-01-01T00:00:00Z' }));
  assert.equal(again.metadataFingerprint, a.metadataFingerprint, 'sequence and time are outside the fingerprint'); assert.ok(!C.engineChanged(a, again));
  assert.equal(a.generation, 'e1-g0000000004-' + a.metadataFingerprint.slice(0, 12));
  const t = C.engineTombstone(a, ctx(6));
  assert.deepEqual([t.manifestState, t.occurrences, t.assets, t.problems, t.selectionId], ['removed', [], [], [], a.selectionId]);
});

T('R-176 1a.1: timing round-trips America/Chicago (Nov 1 2026 01:30 ambiguous, Mar 14 2027 02:30 nonexistent), typed and sport-length ends, the lead and the fixed end', () => {
  const r = sels(), t = k => r.events.find(e => e.eventKey === k).event.timing;
  assert.deepEqual([t('EV9701').eventStartsAt, t('EV9701').eventEndsAt, t('EV9701').endSource], ['2026-10-23T19:00:00-05:00', '2026-10-23T22:30:00-05:00', 'typed']);
  assert.deepEqual(t('EV9701').broadcastWindow, { startsAt: '2026-10-23T18:00:00-05:00', endsAt: '2026-10-23T23:45:00-05:00', startSource: 'event_type_lead_tail', endSource: 'event_type_fixed_end' });
  assert.deepEqual(t('EV9704').unavailableReasons.slice().sort(), ['AMBIGUOUS_LOCAL_TIME', 'END_NOT_DEFINED', 'START_NOT_DEFINED']);
  assert.ok(t('EV9704').unavailableReasons.indexOf('AMBIGUOUS_LOCAL_TIME') >= 0 && t('EV9704').eventStartsAt === null);
  assert.ok(t('EV9705').unavailableReasons.indexOf('NONEXISTENT_LOCAL_TIME') >= 0 && t('EV9705').eventStartsAt === null);
  assert.equal(C.engineInstant('2026-11-01T00:30', localOf).instant, '2026-11-01T00:30:00-05:00');
  assert.equal(C.engineInstant('2026-11-01T02:30', localOf).instant, '2026-11-01T02:30:00-06:00');
  assert.equal(C.engineInstant('2026-03-08T02:30', localOf).reason, 'NONEXISTENT_LOCAL_TIME');
  assert.equal(C.engineInstant('2026-02-30T19:00', localOf).reason, 'DATE_INVALID');
  const db = base(); db['Event Types'].find(x => x['Event Type'] === 'Football')['Usual Length (min)'] = 150; db['Event Types'].find(x => x['Event Type'] === 'Football')['Broadcast Fixed End'] = '';
  db.Events.find(e => e['Event Key'] === 'EV9701')['Event End'] = '';
  const t2 = sels(db).events.find(e => e.eventKey === 'EV9701').event.timing;
  assert.deepEqual([t2.eventEndsAt, t2.endSource, t2.broadcastWindow.endsAt, t2.broadcastWindow.endSource], ['2026-10-23T21:30:00-05:00', 'sport_length', '2026-10-23T21:45:00-05:00', 'event_type_lead_tail']);
});

T('R-176 1a.1: eligibility is event-wide (CANCELLED, FINISHED, TENTATIVE); events over more than 14 days drop out of the catalog without tombstones', () => {
  const db = base(); db.Events.find(e => e['Event Key'] === 'EV9701').Tentative = true;
  const r = sels(db), el = k => (r.events.find(e => e.eventKey === k) || {}).event;
  assert.deepEqual(el('EV9701').eligibility, { eligible: true, reasonCodes: ['TENTATIVE'] });
  assert.deepEqual(el('EV9707').eligibility, { eligible: false, reasonCodes: ['FINISHED'] }, 'Oct 2: a week ago');
  assert.ok(r.omitted.indexOf('EV9706') >= 0 && !el('EV9706'), 'Sep 1: over 14 days ago');
  assert.deepEqual(el('EV9702').eligibility, { eligible: true, reasonCodes: [] }, 'a blank Board stays eligible');
});

T('R-176 1a.1: image headers and limits: PNG/JPEG, interlace, APNG, DRI, 20 MiB, 8192 px, 16,777,216 px; a selection over 500 occurrences is the bounded diagnostic', () => {
  assert.deepEqual(C.engineImageInfo(png(1600, 900)), { mimeType: 'image/png', width: 1600, height: 900, byteLength: 45 });
  const il = png(10, 10); il[28] = 1; assert.deepEqual(C.engineImageInfo(il).problem, { code: 'UNSUPPORTED_IMAGE', detail: 'interlaced_png' });
  const ap = Buffer.concat([png(10, 10).slice(0, 33), Buffer.from([0, 0, 0, 8]), Buffer.from('acTL'), Buffer.alloc(12)]); assert.equal(C.engineImageInfo(ap).problem.detail, 'apng');
  assert.equal(C.engineImageInfo(png(8193, 10)).problem.detail, 'dimensions'); assert.equal(C.engineImageInfo(png(8192, 2048)).width, 8192);
  assert.equal(C.engineImageInfo(png(4097, 4096)).problem.detail, 'pixels'); assert.equal(C.engineImageInfo(png(4096, 4096)).height, 4096);
  const jpg = Buffer.from([0xFF, 0xD8, 0xFF, 0xC0, 0, 11, 8, 0, 90, 0, 160, 1, 1, 0x11, 0, 0xFF, 0xDA, 0, 2, 0xFF, 0xD9]);
  assert.deepEqual(C.engineImageInfo(jpg), { mimeType: 'image/jpeg', width: 160, height: 90, byteLength: 21 });
  const dri = Buffer.from([0xFF, 0xD8, 0xFF, 0xDD, 0, 4, 0, 8, 0xFF, 0xC0, 0, 11, 8, 0, 90, 0, 160, 1, 1, 0x11, 0]); assert.equal(C.engineImageInfo(dri).problem.detail, 'jpeg_restart_markers');
  assert.equal(C.engineImageInfo(Buffer.from('GIF89a')).problem.detail, 'not_png_or_jpeg');
  const sel = find(sels(), 'EV9701', s => s.button.normalizedLabel === 'senior night' && s.origin === 'event')[0];
  const big = clone(sel); big.rows = Array.from({ length: 501 }, (x, i) => Object.assign({}, sel.rows[0], { occurrenceKey: 'K' + i, fileKey: 'K' + i }));
  const m = C.engineManifest(big, ctx(1));
  assert.deepEqual([m.manifestState, m.occurrences, m.assets, m.problems], ['incomplete', [], [], [{ code: 'LIMIT_EXCEEDED', detail: 'occurrences', occurrenceKey: null, observed: 501, limit: 500 }]]);
  const at = clone(sel); at.rows = at.rows.slice(0, 500); at.rows = Array.from({ length: 500 }, (x, i) => Object.assign({}, sel.rows[0], { occurrenceKey: 'K' + i, fileKey: 'K' + i }));
  assert.equal(C.engineManifest(at, ctx(1)).manifestState, 'complete', 'exactly 500 is fine');
  const tb = table(); tb.DRV_EF9701_xxxxxx = Object.assign({}, tb.DRV_EF9701_xxxxxx, { byteLength: 20971521 });
  assert.deepEqual(C.engineManifest(sel, ctx(1, { assets: tb })).occurrences[0].problem, { code: 'UNSUPPORTED_IMAGE', detail: 'too_large', occurrenceKey: 'EF9701' });
});

T('R-176 1a.1: current.json carries the whole descriptor; the catalog lists committed entries, inherits feedId and epoch, and keeps a tombstone 14 days', () => {
  const r = sels(), sel = find(r, 'EV9701', s => s.origin === 'event')[0], m = C.engineManifest(sel, ctx(17));
  const bytes = C.engineJson(m), msha = C.engineSha256(bytes);
  assert.equal(msha, sha(Buffer.from(bytes, 'utf8'))); assert.ok(!/^﻿/.test(bytes));
  const cur = C.engineCurrent(m, msha);
  assert.equal(cur.manifestPath, 'selections/' + m.selectionId + '/generations/' + m.generation + '/manifest.json');
  assert.deepEqual(Object.keys(cur).sort(), ['contractVersion', 'epoch', 'feedId', 'generation', 'generationSequence', 'identityTuple', 'manifestPath', 'manifestSha256', 'manifestState', 'metadataFingerprint', 'playbackFingerprint', 'selectionId']);
  const entries = {}; entries[sel.selectionId] = C.engineCatalogEntry(m, msha, false);
  const gone = C.engineTombstone(m, ctx(18)), goneEntry = Object.assign(C.engineCatalogEntry(gone, 'f'.repeat(64)), { selectionId: 'sel_' + '0'.repeat(32) });
  const cat = C.engineCatalog(r, { feedId: FEED, epoch: 1, catalogSequence: 5, generatedAt: '2026-10-09T15:00:05Z', sourceVersion: '2.147.0', entries, now: NOW,
    tombstones: [{ eventKey: 'EV9701', entry: goneEntry, removedAt: '2026-10-01T09:00' }, { eventKey: 'EV9701', entry: Object.assign({}, goneEntry, { selectionId: 'sel_' + '1'.repeat(32) }), removedAt: '2026-09-20T09:00' }] });
  const ce = cat.events.find(e => e.eventKey === 'EV9701');
  assert.deepEqual(ce.selections.map(s => [s.selectionId, s.manifestState]), [[sel.selectionId, m.manifestState], ['sel_' + '0'.repeat(32), 'removed']], 'uncommitted selections aren’t listed; a tombstone over 14 days is gone');
  assert.ok(!('feedId' in ce.selections[0]) && !('epoch' in ce.selections[0]));
  assert.equal(ce.playbackArea, 'Stadium Playback'); assert.deepEqual(ce.eventBoard, { boardKey: 'BD0001', displayName: 'Stadium board' });
  assert.ok(cat.events.every(e => e.eventKey !== 'EV9706'));
  assert.equal(cat.schoolYear, '2026-2027'); assert.equal(cat.contractVersion, 'piraiders-event-catalog/1');
});


T('R-176 1a.1 (bug-check): a Button Key over 64, a venue or event type over 200 characters is refused, never written past the schema; a Broadcast End Override of 25:99 is not an override', () => {
  const db = base(); db['Board Buttons'][0]['Button Key'] = 'BB' + '0'.repeat(70);
  const r = sels(db);
  assert.ok(r.refused.some(x => x.eventKey === 'EV9701' && x.selectionId), 'the long season Button Key is refused');
  assert.ok(find(r, 'EV9701').every(s => (s.button.templateButtonKey || '').length <= 64));
  const db2 = base(); db2.Events.find(e => e['Event Key'] === 'EV9701').Venue = 'V'.repeat(250);
  const r2 = sels(db2);
  assert.ok(!r2.events.some(e => e.eventKey === 'EV9701') && r2.refused.some(x => x.eventKey === 'EV9701' && !x.selectionId));
  const db3 = base(); db3.Events.find(e => e['Event Key'] === 'EV9701')['Broadcast End Override'] = '25:99';
  const w = sels(db3).events.find(e => e.eventKey === 'EV9701').event.timing;
  assert.equal(w.broadcastWindow.endSource, 'event_type_fixed_end'); assert.ok(w.unavailableReasons.indexOf('NONEXISTENT_LOCAL_TIME') < 0);
});

const receiptContextOk = cat => cat.events.every(ce => ce.selections.every(s => s.origin !== 'event' ||
  (s.targetBoardKey || null) === ((ce.eventBoard && ce.eventBoard.boardKey) || null)));
T('Q-068: an event button tombstoned when the event got its board isn’t listed under the new board, so the Engine reads the catalog', () => {
  const db = base(), r0 = sels(db), old = find(r0, 'EV9702', s => s.origin === 'event')[0];
  assert.equal(old.board.boardKey, null);
  const m0 = C.engineManifest(old, ctx(1)), e0 = {}; e0[old.selectionId] = C.engineCatalogEntry(m0, 'a'.repeat(64), false);
  const cat0 = C.engineCatalog(r0, { feedId: FEED, epoch: 1, catalogSequence: 1, generatedAt: '2026-10-09T15:00:05Z', entries: e0, now: NOW });
  assert.ok(receiptContextOk(cat0), 'no board: null on both sides is fine');
  db.Events.find(e => e['Event Key'] === 'EV9702').Board = 'BD0001';
  const r1 = sels(db), now = find(r1, 'EV9702', s => s.origin === 'event')[0];
  assert.notEqual(now.selectionId, old.selectionId, 'the board is part of the identity (2.1)');
  const m1 = C.engineManifest(now, ctx(1)), e1 = {}; e1[now.selectionId] = C.engineCatalogEntry(m1, 'b'.repeat(64), false);
  const tomb = C.engineCatalogEntry(C.engineTombstone(m0, ctx(2)), 'c'.repeat(64));
  let left = null;
  const cat = C.engineCatalog(r1, { feedId: FEED, epoch: 1, catalogSequence: 2, generatedAt: '2026-10-09T15:00:05Z', entries: e1, now: NOW,
    tombstones: [{ eventKey: 'EV9702', entry: tomb, removedAt: '2026-10-09T09:55' }], leftOut: n => { left = n; } });
  assert.ok(receiptContextOk(cat), 'every event-origin entry names the event’s board');
  assert.deepEqual(cat.events.find(e => e.eventKey === 'EV9702').selections.map(s => s.selectionId), [now.selectionId]);
  assert.equal(left, 1, 'the count left out is reported');
  const season = find(r1, 'EV9701', s => s.origin === 'season')[0], ms = C.engineManifest(season, ctx(1));
  const stomb = Object.assign(C.engineCatalogEntry(C.engineTombstone(ms, ctx(2)), 'd'.repeat(64)), { selectionId: 'sel_' + '2'.repeat(32) });
  const cat2 = C.engineCatalog(r1, { feedId: FEED, epoch: 1, catalogSequence: 3, generatedAt: '2026-10-09T15:00:05Z', entries: e1, now: NOW,
    tombstones: [{ eventKey: 'EV9701', entry: stomb, removedAt: '2026-10-09T09:55' }] });
  assert.ok(cat2.events.find(e => e.eventKey === 'EV9701').selections.some(s => s.selectionId === stomb.selectionId));
});
