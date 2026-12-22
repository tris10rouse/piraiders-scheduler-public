const S = require('./_shared.js');
const { C, T, assert, clone, live, deq2 } = S;

const NOW = '2026-10-09T10:00';
const model = db => C.buildModel(db, { year: '2026-2027', now: NOW });
let fk = 0;
const file = (ev, kind, name, x) => Object.assign({ 'File Key': 'EF1242-' + (++fk), 'School Year': '2026-2027', 'Event Key': ev, Kind: kind, Name: name, Link: '', 'Drive ID': 'DRV1242' + ('000000' + fk).slice(-6),
  'Crew Can See': false, 'Added At': '2026-10-01T09:' + ('0' + (fk % 60)).slice(-2), 'Plays As': '', Length: '', When: '', 'Ad Copy': '', Sponsor: '', 'Sponsor Key': '', 'Ad Key': '', Approved: '', 'On TriCaster': false, 'TriCaster Auto': '',
  Version: '', Data: '', 'Checks Cleared': '', Notes: '' }, x || {});
const row = (section, clock, seg, display, media, plays) => ({ section, clock, time: '', seg, display: display || 'Live', audio: '', len: '', media: media || '', notes: '', check: '', plays: plays || '' });
const rd = (ev, rows) => file(ev, 'Rundown', 'Run of show', { Version: 1, Data: JSON.stringify({ rows, info: 'AV tab', problems: [] }), 'Drive ID': '' });
const ROWS = [row('1st Quarter', '', 'Logo bug', 'Graphic'), row('Pregame', '60:00', 'Clock starts', 'Logo'), row('Pregame', '6:00', 'WEHS Runout Video', 'Video'), row('Pregame', '0:00', 'Kickoff'), row('Pregame', '5:00', 'WEHS Runout Video', 'Video')];
const HYPE = 'WEHS Football 2026-2027 Hype Video 4k Edit';

T('2.109.0 (R-124 part 2, 2671): This file is… lists the game’s rows that play something, in page order, once each; Plays this file… lists its videos and graphics', () => {
  const db = clone(live);
  db['Event Files'] = (db['Event Files'] || []).concat([rd('EV0015', ROWS), file('EV0015', 'Media', HYPE, { 'Plays As': 'Video' }), file('EV0015', 'Media', 'Lazy Dog read', { 'Plays As': 'Read' }),
    file('EV0015', 'Media', 'band walk-on.mov'), file('EV0015', 'Media', 'Song', { 'Plays As': 'Audio' }), file('EV0019', 'Media', 'Other game.mp4', { 'Plays As': 'Video' })]);
  const M = model(db);
  deq2(C.aliasGameRows(M, M.eventByKey.EV0015), ['WEHS Runout Video', 'Logo bug'], 'Pregame first, Kickoff and Clock starts play nothing, the second Runout row once');
  deq2(C.aliasGameFiles(M, M.eventByKey.EV0015).map(f => f.name), ['band walk-on.mov', HYPE], 'no read, no audio, nothing from another game');
  deq2(C.aliasGameRows(M, null), []);
});

T('2.109.0 (R-124 part 2, 2670): aliasPut keeps one file per row (the old one comes back as replaced), the same words again replace nothing, a kind replaces its words quietly', () => {
  const start = [{ words: 'WHS Band', kind: 'band' }, { words: 'WEHS Football Hype', row: 'WEHS Runout Video' }];
  let r = C.aliasPut(start, { words: 'WEHS Hype 2', row: 'wehs runout video' });
  deq2(r.list, [{ words: 'WHS Band', kind: 'band' }, { words: 'WEHS Hype 2', row: 'wehs runout video' }]);
  deq2(r.replaced, { words: 'WEHS Football Hype', row: 'WEHS Runout Video' });
  r = C.aliasPut(start, { words: 'wehs football hype', row: 'WEHS Runout Video' });
  assert.equal(r.replaced, null, 'the same words: nothing to ask'); assert.equal(r.list.length, 2);
  r = C.aliasPut(start, { words: 'WHS Band', kind: 'team' });
  deq2(r.list, [{ words: 'WEHS Football Hype', row: 'WEHS Runout Video' }, { words: 'WHS Band', kind: 'team' }]); assert.equal(r.replaced, null);
  r = C.aliasPut(start, { words: 'WEHS Logo', row: 'Logo bug' });
  assert.equal(r.list.length, 3); assert.equal(r.replaced, null);
  deq2(start.length, 2, 'the list given is not changed');
  assert.equal(C.aliasWordsFor(HYPE + '.mp4'), 'WEHS Football Hype');
  assert.equal(C.aliasWordsFor('2026.mp4'), '2026', 'nothing left: the name');
});

T('2.109.0 (R-124 part 2, 2667): this game only: every row of that name plays the file, its Game’s own video cleared; the game’s run of show then plays it with no alias', () => {
  const rows = ROWS.map(r => Object.assign({}, r)); rows[2].plays = 'team';
  const out = C.rosRowsSetFile(rows, 'wehs runout video', HYPE);
  deq2(out.filter(r => r.media === HYPE).map(r => r.clock), ['6:00', '5:00']);
  assert.equal(out[2].plays, '', 'Game’s own video cleared');
  assert.equal(out[0], rows[0], 'other rows untouched'); assert.equal(rows[2].media, '', 'the rows given are not changed');
  const db = clone(live);
  db['Event Files'] = (db['Event Files'] || []).concat([rd('EV0015', out), file('EV0015', 'Media', HYPE, { 'Plays As': 'Video' })]);
  const M = model(db), D = C.runOfShow(M, M.eventByKey.EV0015, { now: NOW });
  deq2(D.checks.filter(c => /Runout/.test(c)), []);
  assert.equal(D.media.find(m => m.name === HYPE).n, '01');
});

T('2.109.0 (R-124 part 2, 2672, 2673): a “no file” check names its row (seg), in the run of show’s checks and Media check 1', () => {
  const db = clone(live);
  db['Event Files'] = (db['Event Files'] || []).concat([rd('EV0015', [row('Pregame', '6:00', 'WEHS Runout Video', 'Video', 'Runout 2026')]), file('EV0015', 'Media', 'Lazy Dog promo', { 'Plays As': 'Graphic' })]);
  const M = model(db), ev = M.eventByKey.EV0015, D = C.runOfShow(M, ev, { now: NOW });
  const ck = D.allChecks.find(c => c.nofile);
  assert.equal(ck.seg, 'WEHS Runout Video'); assert.ok(/^Runout 2026: no media file/.test(ck.text), ck.text);
  const mc = C.mediaChecks(M, ev, { now: NOW });
  assert.equal(mc.find(c => c.n === 1).seg, 'WEHS Runout Video');
  assert.equal(mc.find(c => c.n === 3).seg, '', 'check 3 has its file, not a row');
});
