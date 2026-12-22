const S = require('./_shared.js');
const { T, assert, C, live, clone, deq2 } = S;

const NOW = '2026-10-09T10:00';
const model = db => C.buildModel(db, { year: '2026-2027', now: NOW });
let fk = 0;
const file = (ev, kind, name, x) => Object.assign({ 'File Key': 'EF108-' + (++fk), 'School Year': '2026-2027', 'Event Key': ev, Kind: kind, Name: name, Link: '', 'Drive ID': 'DRV108' + ('000000' + fk).slice(-6),
  'Crew Can See': false, 'Added At': '2026-10-01T09:' + ('0' + (fk % 60)).slice(-2), 'Plays As': '', Length: '', When: '', 'Ad Copy': '', Sponsor: '', 'Sponsor Key': '', 'Ad Key': '', Approved: '', 'On TriCaster': false, 'TriCaster Auto': '',
  Version: '', Data: '', 'Checks Cleared': '', Notes: '' }, x || {});
const row = (section, clock, seg, display, media) => ({ section, clock, time: '', seg, display: display || 'Live', audio: '', len: '', media: media || '', notes: '', check: '', plays: '' });
const rd = (ev, rows) => file(ev, 'Rundown', 'Run of show', { Version: 1, Data: JSON.stringify({ rows, info: 'AV tab', problems: [] }), 'Drive ID': '' });
const world = (rows, files) => { const db = clone(live); db['Event Files'] = (db['Event Files'] || []).filter(r => r['Event Key'] !== 'EV0015').concat([rd('EV0015', rows)].concat(files)); const M = model(db); return { M, ev: M.eventByKey.EV0015 }; };
const ROWS = [row('Pregame', '6:00', 'WEHS Runout Video', 'Video'), row('Pregame', '2:00', 'Senior Night Graphic', 'Graphic'), row('Pregame', '0:00', 'Kickoff')];

T('R-108 part 1 (3021): aliasLikely picks the row a file shares a whole word with, school words aside, with its reason; the same in Pick its file…', () => {
  const W = world(ROWS, [file('EV0015', 'Media', 'WEHS Raider Runout 26 4K.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Lazy Dog promo.png', { 'Plays As': 'Graphic' })]);
  const f = C.mediaFiles(W.M, W.ev).find(x => /Runout/.test(x.name));
  const L = C.aliasLikely(W.M, W.ev, { fileKey: f.key });
  assert.equal(L.pick, 'row:WEHS Runout Video'); assert.equal(L.label, 'WEHS Runout Video');
  assert.equal(L.why, 'shares “Runout”', 'WEHS is on every row: not a reason');
  const R = C.aliasLikely(W.M, W.ev, { row: 'WEHS Runout Video' });
  assert.equal(R.pick, 'file:' + f.key); assert.match(R.why, /Runout/);
  assert.equal(C.aliasLikely(W.M, W.ev, { row: 'Kickoff' }), null, 'nothing shared, more than one file loose: no Likely');
});

T('R-108 part 1 (3021): a tie shows no Likely; no typo forgiveness', () => {
  const rows = [row('Pregame', '6:00', 'Band Intro', 'Video'), row('Pregame', '5:00', 'Cheer Intro', 'Video'), row('Pregame', '4:00', 'Lazy Dog', 'Graphic')];
  const W = world(rows, [file('EV0015', 'Media', 'Intro 2026.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Runuot.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Other.png', { 'Plays As': 'Graphic' })]);
  const fs = C.mediaFiles(W.M, W.ev);
  assert.equal(C.aliasLikely(W.M, W.ev, { fileKey: fs.find(x => /Intro/.test(x.name)).key }), null, '“Intro” is on two rows');
  const W2 = world([row('Pregame', '6:00', 'Runout', 'Video'), row('Pregame', '5:00', 'Lazy Dog', 'Graphic')], [file('EV0015', 'Media', 'Runuot.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Other.png', { 'Plays As': 'Graphic' })]);
  assert.equal(C.aliasLikely(W2.M, W2.ev, { fileKey: C.mediaFiles(W2.M, W2.ev).find(x => /Runuot/.test(x.name)).key }), null, 'a typo is not a match');
});

T('R-108 part 1 (3021): the last file for the last row is Likely by itself, both ways', () => {
  const rows = [row('Pregame', '6:00', 'Hype', 'Video'), row('Pregame', '2:00', 'Lazy Dog', 'Graphic', 'Lazy Dog')];
  const W = world(rows, [file('EV0015', 'Media', 'IMG_4410.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Lazy Dog.png', { 'Plays As': 'Graphic' })]);
  const f = C.mediaFiles(W.M, W.ev).find(x => /IMG/.test(x.name));
  const L = C.aliasLikely(W.M, W.ev, { fileKey: f.key });
  assert.equal(L.pick, 'row:Hype'); assert.equal(L.why, 'the only row still without a file');
  const R = C.aliasLikely(W.M, W.ev, { row: 'Hype' });
  assert.equal(R.pick, 'file:' + f.key); assert.equal(R.why, 'the only file the run of show doesn’t play yet');
});

T('R-108 part 1 (3021): a band-word file with no row to share gives the kind', () => {
  const W = world([row('Pregame', '6:00', 'Lazy Dog', 'Graphic', 'Lazy Dog')], [file('EV0015', 'Media', 'WHS Band Walk On 2026.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Lazy Dog.png', { 'Plays As': 'Graphic' }), file('EV0015', 'Media', 'Other.mp4', { 'Plays As': 'Video' })]);
  const L = C.aliasLikely(W.M, W.ev, { fileKey: C.mediaFiles(W.M, W.ev).find(x => /Band/.test(x.name)).key });
  assert.equal(L.pick, 'kind:band'); assert.equal(L.label, 'Home band video'); assert.match(L.why, /band/);
  assert.equal(C.aliasLikely(W.M, null, { fileKey: 'x' }), null);
});

T('R-108 part 1 (3022): the count adds up (placed by hand, Likely right, no Likely), reads as one line, and survives bad values', () => {
  let v = '';
  assert.equal(C.aliasCountsLine(v), '');
  v = C.aliasCountsAdd(v, { likely: 'row:Hype', chosen: 'row:Hype' });
  v = C.aliasCountsAdd(v, { likely: 'row:Hype', chosen: 'row:Runout' });
  v = C.aliasCountsAdd(v, { likely: '', chosen: 'row:Runout' });
  deq2(C.aliasCounts(v), { byHand: 3, likelyTaken: 1, noLikely: 1 });
  assert.equal(C.aliasCountsLine(v), 'This season: 3 placed by hand · the Likely pick was right 1 time · no guess for 1');
  deq2(C.aliasCounts('not json'), { byHand: 0, likelyTaken: 0, noLikely: 0 });
  deq2(C.aliasCounts('{"byHand":-4,"likelyTaken":"x"}'), { byHand: 0, likelyTaken: 0, noLikely: 0 });
  assert.ok(!/name|\.mp4/i.test(v), 'no file names kept');
});

T('R-108 part 1 (3022): the count is a per-year setting the app writes (never travels in a settings file)', () => {
  assert.equal(C.ALIAS_COUNT_PREFIX, 'Video Alias Counts: ');
  assert.ok(C.settingOwn('Video Alias Counts: 2026-2027'));
  assert.ok(!C.settingOwn('Video Names'), 'the aliases themselves still travel');
});

T('R-108 part 1 (3019): Media checks 1 and 3 carry the Likely, and Yes remembers it for every game as an alias', () => {
  const W = world(ROWS, [file('EV0015', 'Media', 'WEHS Raider Runout 26 4K.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Lazy Dog promo.png', { 'Plays As': 'Graphic' })]);
  const all = C.mediaChecks(W.M, W.ev, { now: NOW });
  const c3 = all.find(c => c.n === 3 && /Runout/.test(c.name));
  assert.equal(c3.likely, undefined, '5-second test: the same pair is one suggestion, on the Warn (check 1)');
  deq2(C.aliasYesEntry(W.M, W.ev, Object.assign({}, c3, { likely: C.aliasLikely(W.M, W.ev, { fileKey: c3.fileKey }) })), { words: 'WEHS Raider Runout 26', row: 'WEHS Runout Video' });
  const c1 = all.find(c => c.n === 1 && c.seg === 'WEHS Runout Video');
  assert.equal(c1.likely.label, 'WEHS Raider Runout 26 4K.mp4');
  deq2(C.aliasYesEntry(W.M, W.ev, c1), { words: 'WEHS Raider Runout 26', row: 'WEHS Runout Video' });
  assert.ok(!all.find(c => c.n === 1 && c.seg === 'Senior Night Graphic').likely, 'no shared word, two files loose: no Likely');
  W.M.settings[C.VIDEO_NAMES_KEY] = C.videoNamesValue([C.aliasYesEntry(W.M, W.ev, c1)]);
  const after = C.mediaChecks(W.M, W.ev, { now: NOW });
  assert.ok(!after.some(c => /Runout/.test(c.text)), 'the Runout checks are gone');
  assert.equal(C.aliasYesEntry(W.M, W.ev, { n: 3, fileKey: 'x' }), null);
});

T('R-108 part 1 bug-check: a row another file already plays is never Likely', () => {
  const rows = [row('Pregame', '6:00', 'Runout', 'Video', 'Runout'), row('Pregame', '2:00', 'Lazy Dog', 'Graphic')];
  const W = world(rows, [file('EV0015', 'Media', 'Runout.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Runout NEW.mp4', { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Other.png', { 'Plays As': 'Graphic' })]);
  const f = C.mediaFiles(W.M, W.ev).find(x => /NEW/.test(x.name));
  assert.equal(C.aliasLikely(W.M, W.ev, { fileKey: f.key }), null);
  assert.ok(!C.mediaChecks(W.M, W.ev, { now: NOW }).some(c => c.likely && c.likely.pick === 'row:Runout'));
});
