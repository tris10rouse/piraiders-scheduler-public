const E = require('./_engine.js');
const { C, T, assert, base, model } = E;

const db0 = () => {
  const db = base();
  db.Boards.push(C.boardRow({ key: 'BD0030', name: 'Stadium PC', kind: 'Daktronics Playback', venue: 'Test Stadium' }), C.boardRow({ key: 'BD0031', name: 'Arena laptop', kind: 'Daktronics Playback', venue: 'Test Gym' }));
  db.Schools = [C.schoolRow({ key: 'SC0001', school: 'Made-up High' }), C.schoolRow({ key: 'SC0002', school: 'Pretend Prep' }), C.schoolRow({ key: 'SC0003', school: 'No Logo Academy' }), C.schoolRow({ key: 'SC0004', school: 'Closed Tech' })];
  db.Schools[0]['Logo Drive ID'] = 'DRV_logo_madeup1'; db.Schools[1]['Logo Link'] = 'https://example.org/pretend.png';
  db.Schools[3]['Logo Drive ID'] = 'DRV_logo_closed1'; db.Schools[3].Active = false;
  return db;
};
const mach = (board, health) => ({ id: 'inst-' + board, board, health });
const h = (board, have, of) => ({ board, logos: of === null ? null : { have, of }, colours: null, check: null });

T('Q-164 step 4: Logos is one item: counts the active schools with a logo; green when every machine has every logo, the hover counts each', () => {
  const M = model(db0());
  const r = C.logosHealth(M, [mach('BD0030', [h('BD0001', 12, 12), h('BD0002', 12, 12)]), mach('BD0031', [h('BD0003', 4, 4)])]);
  assert.deepEqual([r.n, r.state, r.words], [2, 'ok', 'Synced on every machine']);
  assert.equal(r.title, 'Stadium PC: 12 of 12 logos copied for Stadium board\nStadium PC: 12 of 12 logos copied for Ribbon board\nArena laptop: 4 of 4 logos copied for Anywhere board');
});

T('Q-164 step 4: Logos’ dot is amber when a machine is behind, and the hover names that machine', () => {
  const M = model(db0());
  const one = C.logosHealth(M, [mach('BD0030', [h('BD0001', 10, 12)]), mach('BD0031', [h('BD0003', 4, 4)])]);
  assert.deepEqual([one.state, one.words, one.title], ['warn', 'Stadium PC is behind', 'Behind: Stadium PC: 10 of 12 logos copied for Stadium board']);
  const two = C.logosHealth(M, [mach('BD0030', [h('BD0001', 10, 12)]), mach('BD0031', [h('BD0003', 0, 1)])]);
  assert.deepEqual([two.state, two.words, two.title], ['warn', '2 machines are behind', 'Behind: Stadium PC: 10 of 12 logos copied for Stadium board\nArena laptop: 0 of 1 logo copied for Anywhere board']);
});

T('Q-164 step 4: Logos’ dot is grey (never green) until a machine has logos to copy, while reading, and when the read failed', () => {
  const M = model(db0());
  assert.deepEqual(['state', 'words'].map(k => C.logosHealth(M, null)[k]), ['wait', 'Checking the machines…']);
  assert.deepEqual(['state', 'words'].map(k => C.logosHealth(M, [])[k]), ['wait', 'Not on a machine yet']);
  assert.deepEqual(['state', 'words'].map(k => C.logosHealth(M, [mach('BD0030', [h('BD0001', 0, null), h('BD0002', 0, 0)])])[k]), ['wait', 'Not on a machine yet'], 'no list yet, or none this year');
  const e = C.logosHealth(M, [mach('BD0030', [h('BD0001', 12, 12)])], 'Timed out');
  assert.deepEqual([e.state, e.words], ['wait', 'Couldn’t read the machines']);
  assert.match(e.title, /Timed out/);
});

T('Q-164 step 4: a scoreboard turned off is left out of Logos’ dot (as Library › Board › Health check does)', () => {
  const db = db0(); db.Boards.find(b => b['Board Key'] === 'BD0001').Active = false;
  const r = C.logosHealth(model(db), [mach('BD0030', [h('BD0001', 0, 12), h('BD0002', 12, 12)])]);
  assert.deepEqual([r.state, r.rows.map(x => x.board)], ['ok', ['Ribbon board']]);
});
