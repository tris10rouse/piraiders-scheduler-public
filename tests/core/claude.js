const S = require('./_shared.js');
const { T, assert, C, live, clone } = S;

const NOW = '2026-10-09T10:00';
const model = db => C.buildModel(db, { year: '2026-2027', now: NOW });
let fk = 0;
const file = (ev, kind, name, x) => Object.assign({ 'File Key': 'EF108B-' + (++fk), 'School Year': '2026-2027', 'Event Key': ev, Kind: kind, Name: name, Link: '', 'Drive ID': 'DRV108B' + ('000000' + fk).slice(-6),
  'Crew Can See': false, 'Added At': '2026-10-01T09:' + ('0' + (fk % 60)).slice(-2), 'Plays As': '', Length: '', When: '', 'Ad Copy': '', Sponsor: '', 'Sponsor Key': '', 'Ad Key': '', Approved: '', 'On TriCaster': false, 'TriCaster Auto': '',
  Version: '', Data: '', 'Checks Cleared': '', Notes: '' }, x || {});
const row = (section, clock, seg, display, media) => ({ section, clock, time: '', seg, display: display || 'Live', audio: '', len: '', media: media || '', notes: '', check: '', plays: '' });
const rd = (ev, rows) => file(ev, 'Rundown', 'Run of show', { Version: 1, Data: JSON.stringify({ rows, info: 'AV tab', problems: [] }), 'Drive ID': '' });
const world = (rows, files, settings) => {
  const db = clone(live); db['Event Files'] = (db['Event Files'] || []).filter(r => r['Event Key'] !== 'EV0015').concat([rd('EV0015', rows)].concat(files));
  Object.keys(settings || {}).forEach(k => { db.Settings = (db.Settings || []).filter(s => s.Setting !== k).concat([{ Setting: k, Value: settings[k], Notes: '' }]); });
  const M = model(db); return { M, ev: M.eventByKey.EV0015 };
};
const ROWS = [row('Pregame', '6:00', 'WEHS Runout Video', 'Video'), row('Pregame', '2:00', 'Lazy Dog', 'Graphic', 'Lazy Dog'), row('Pregame', '0:00', 'Kickoff')];
const FILES = () => [file('EV0015', 'Media', 'Raider Runout 26 4K Final.mp4', { 'Plays As': 'Video', Length: '1:15' }), file('EV0015', 'Media', 'Lazy Dog.png', { 'Plays As': 'Graphic' }), file('EV0015', 'Media', 'Spirit read.txt', { 'Plays As': 'Read' })];
const opts = W => ({ files: C.mediaFiles(W.M, W.ev).map(f => f.name), media: [], videos: C.aliasGameFiles(W.M, W.ev), aliasRows: C.aliasGameRows(W.M, W.ev), aliases: C.videoNames(W.M.settings) });
const use = input => ({ id: 'toolu_1', name: 'remember_video', input });

T('R-108 part 2: remember_video is offered on the Files tab only, with the four kinds, and its rule tells Claude when to use it', () => {
  const t = C.ASSIST_FILE_TOOLS.find(x => x.name === 'remember_video');
  assert.ok(t, 'on the Files tab');
  assert.ok(!C.ASSIST_TOOLS.some(x => x.name === 'remember_video'), 'not in Edit rows (it has Put a file on a row, this game only)');
  assert.deepEqual(t.input_schema.properties.kind.enum, ['band', 'cheer', 'team', 'none']);
  assert.deepEqual(t.input_schema.required, ['file']);
  assert.equal(C.ASSIST_KINDS.remember_video, 'Remember a video');
  assert.match(C.ASSIST_RULES_FILES, /VIDEO ALIASES:[^]*remember_video[^]*otherwise ask him/);
  assert.match(C.ASSIST_RULES_FILES, /make_pdf, remember_video\)/);
  assert.ok(!/remember_video/.test(C.ASSIST_RULES), 'Edit rows’ rules don’t name it');
  const msgs = [{ role: 'user', content: [{ type: 'text', text: 'where does it go' }] }, { role: 'assistant', content: [{ type: 'tool_use', id: 'a', name: 'remember_video', input: { file: 'x', row: 'y' } }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'a', content: 'applied' }, { type: 'text', text: 'thanks' }] }];
  assert.ok(JSON.stringify(C.assistHistory(msgs, 20, C.ASSIST_FILE_TOOLS)).indexOf('remember_video') >= 0);
  assert.ok(JSON.stringify(C.assistHistory(msgs, 20, C.ASSIST_TOOLS)).indexOf('remember_video') < 0);
});

T('R-108 part 2: on the Files tab Claude reads where each video or graphic plays (plays_on); Edit rows reads no such thing', () => {
  const W = world(ROWS, FILES());
  const st = C.assistState(W.M, W.ev, ROWS, { now: NOW, where: 'files' });
  const by = n => st.files.find(f => f.name === n);
  assert.equal(by('Raider Runout 26 4K Final.mp4').plays_on, 'no row yet');
  assert.equal(by('Lazy Dog.png').plays_on, 'Lazy Dog');
  assert.match(C.assistStateText(st), /- name Raider Runout 26 4K Final\.mp4 · plays_as Video · length 1:15 · plays_on no row yet/);
  const ed = C.assistState(W.M, W.ev, ROWS, { now: NOW });
  assert.ok(ed.files.every(f => !f.plays_on), 'Edit rows: no plays_on');
  assert.ok(!/plays_on/.test(C.assistStateText(ed)));
});

T('R-108 part 2: a Remember a video card for a row or a kind says what Video aliases will remember, for every game', () => {
  const W = world(ROWS, FILES());
  let r = C.assistFileCards([use({ file: 'raider runout 26 4k final.mp4', row: 'wehs runout video' })], [], opts(W));
  assert.equal(r.lines.length, 0); const k = r.cards[0];
  assert.equal(k.kind, 'remember_video'); assert.equal(k.label, 'Remember a video');
  assert.deepEqual(k.remember, { key: C.mediaFiles(W.M, W.ev).find(f => /Runout/.test(f.name)).key, name: 'Raider Runout 26 4K Final.mp4', words: 'Raider Runout 26', row: 'WEHS Runout Video', kind: '', pick: 'row:WEHS Runout Video' });
  assert.equal(k.words, 'Raider Runout 26 4K Final.mp4 · plays on WEHS Runout Video on every game (Video aliases remembers “Raider Runout 26”)');
  r = C.assistFileCards([use({ file: 'Raider Runout 26 4K Final.mp4', kind: 'team' })], [], opts(W));
  assert.equal(r.cards[0].remember.pick, 'kind:team');
  assert.match(r.cards[0].words, /· is the Team video on every game/);
  r = C.assistFileCards([use({ file: 'Raider Runout 26 4K Final.mp4', kind: 'none' })], [], opts(W));
  assert.match(r.cards[0].words, /· is not one of these on every game/);
});

T('R-108 part 2: a wrong file, row or kind, both or neither, or what Video aliases already knows gives a line and no card', () => {
  const W = world(ROWS, FILES());
  const one = input => { const r = C.assistFileCards([use(input)], [], opts(W)); assert.equal(r.cards.length, 0, JSON.stringify(input)); return r.lines[0]; };
  assert.match(one({ file: 'Nope.mp4', row: 'WEHS Runout Video' }), /isn’t one of this game’s videos or graphics/);
  assert.match(one({ file: 'Spirit read.txt', row: 'WEHS Runout Video' }), /isn’t one of this game’s videos/, 'a PA read is never a video');
  assert.match(one({ file: 'Raider Runout 26 4K Final.mp4', row: 'Halftime show' }), /a row that isn’t on this game’s run of show/);
  assert.match(one({ file: 'Raider Runout 26 4K Final.mp4', kind: 'drumline' }), /a kind of video the app doesn’t have/);
  assert.match(one({ file: 'Raider Runout 26 4K Final.mp4', row: 'WEHS Runout Video', kind: 'team' }), /either the row/);
  assert.match(one({ file: 'Raider Runout 26 4K Final.mp4' }), /either the row/);
  assert.match(one({ file: 'Raider Runout 26 4K Final.mp4', row: { x: 1 } }), /either the row/, 'never "[object Object]"');
  const K = world(ROWS, FILES(), { [C.VIDEO_NAMES_KEY]: JSON.stringify([{ words: 'Raider Runout 26', row: 'WEHS Runout Video' }]) });
  const r = C.assistFileCards([use({ file: 'Raider Runout 26 4K Final.mp4', row: 'WEHS Runout Video' })], [], opts(K));
  assert.equal(r.cards.length, 0); assert.equal(r.lines[0], 'Video aliases already plays “Raider Runout 26” on WEHS Runout Video.');
});

T('R-108 part 2: the season count keeps Claude’s own number when a card is applied, and says it only when there is one', () => {
  let v = C.aliasCountsAdd('', { likely: 'row:Hype', chosen: 'row:Hype' });
  assert.ok(!/byClaude/.test(v), 'no Claude, no key (part 1’s value unchanged)');
  assert.ok(!/Claude/.test(C.aliasCountsLine(v)));
  v = C.aliasCountsAdd(v, { likely: '', chosen: 'row:Runout', claude: true });
  assert.deepEqual(C.aliasCounts(v), { byHand: 2, likelyTaken: 1, noLikely: 1, byClaude: 1 });
  assert.equal(C.aliasCountsLine(v), 'This season: 2 placed by hand · the Likely pick was right 1 time · no guess for 1 · Claude’s pick used 1 time');
  v = C.aliasCountsAdd(v, { likely: 'row:Runout', chosen: 'row:Runout', claude: true });
  assert.match(C.aliasCountsLine(v), /Claude’s pick used 2 times$/);
  assert.equal(C.aliasCounts('{"byClaude":"x"}').byClaude, undefined, 'a bad value reads as none');
});

T('R-108 part 2 bug-check: a row name past 80 characters reads whole in plays_on, so Claude’s row still makes a card; a non-string row beside a kind is still both', () => {
  const long = 'Pregame Runout Video with a very long name that goes past eighty characters in total length ok';
  const W = world([row('Pregame', '6:00', long, 'Video', 'Other'), row('Pregame', '0:00', 'Kickoff')], [file('EV0015', 'Media', 'Other.mp4', { 'Plays As': 'Video' })]);
  const st = C.assistState(W.M, W.ev, [], { now: NOW, where: 'files' });
  assert.equal(st.files.find(f => f.name === 'Other.mp4').plays_on, long);
  const r = C.assistFileCards([use({ file: 'Other.mp4', row: long })], [], opts(W));
  assert.equal(r.cards.length, 1, r.lines[0]);
  const b = C.assistFileCards([use({ file: 'Other.mp4', kind: 'band', row: 123 })], [], opts(W));
  assert.equal(b.cards.length, 0); assert.match(b.lines[0], /either the row/);
});
