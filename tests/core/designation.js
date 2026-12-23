const E = require('./_engine.js');
const { C, T, assert, base, model, fileRow } = E;

const sys = (key, name, kind, venue, serves) => Object.assign(C.boardRow({ key, name, kind, venue }), { Serves: serves || '' });
const db0 = () => { const db = base(); db.Boards.push(sys('BD0011', 'Stadium Engine', 'NDI Playback Engine', 'Test Stadium', 'BD0090'), sys('BD0090', 'Engine only', 'Board', 'Test Stadium'), sys('BD0013', 'Stadium Daktronics', 'Daktronics Playback', 'Test Stadium', 'BD0001')); return db; };
const info = (db, folders) => { const M = model(db); return { M, of: C.mediaInfo(M, { folders: folders || {} }) }; };
const idsOf = (M, keys) => C.mediaRowIds(M, keys);

T('Q-152: the guesses: a sponsor’s ad, then the name (hype or runout, cheer, band, an ad), a slideshow, a picture, else Other', () => {
  const g = (name, o) => C.mediaRoleGuess(Object.assign({ name }, o || {}));
  assert.deepEqual(C.MEDIA_ROLES.map(r => r[1]), ['Hype video', 'Cheer video', 'Band video', 'Ad', 'Graphic', 'Slideshow', 'Other']);
  assert.equal(g('Pirate hype.mp4', { sponsor: true }), 'sponsor', 'a sponsor’s ad first');
  assert.equal(g('Pirate HYPE 2026.mp4'), 'hype'); assert.equal(g('Team runout.mp4'), 'hype'); assert.equal(g('Run-out.mov'), 'hype'); assert.equal(g('Run out tunnel.mp4'), 'hype');
  assert.equal(g('Cheerleaders.mp4'), 'cheer');
  assert.equal(g('Band_intro.mp4'), 'band'); assert.equal(g('Pacesetters.mp4'), 'band'); assert.equal(g('Drumline cam.mov'), 'band'); assert.equal(g('Bandana day.mp4'), 'other', 'band as a word only');
  assert.equal(g('Taco ad 1.mp4'), 'sponsor'); assert.equal(g('Burger commercial.mp4'), 'sponsor'); assert.equal(g('Radio spot.mp4'), 'sponsor');
  assert.equal(g('Stadium tour.mp4'), 'other', '"ad" inside a word is no ad'); assert.equal(g('Loading.mp4'), 'other');
  assert.equal(g('Seniors', { kind: 'slideshow' }), 'slideshow'); assert.equal(g('Senior slideshow.pptx'), 'slideshow');
  assert.equal(g('Walk-on.png', { kind: 'still' }), 'graphic'); assert.equal(g('Lower third graphic.mov', { kind: 'video' }), 'graphic');
  assert.equal(g('Intro.mp4', { kind: 'video' }), 'other');
});

T('Q-152: the Drive folder settles a guess when it (or a folder above it) says the same; one that disagrees never does', () => {
  const db = db0(), drv = 'DRV_EF9708_xxxxxx', walk = M => idsOf(M, ['EF9708']);
  let x = info(db);
  const w0 = x.of(walk(x.M), { name: 'Walk-on.png' });
  assert.deepEqual([w0.fits, w0.role, w0.set, w0.guess, w0.folder, w0.slideshow], [true, 'graphic', false, true, '', null], 'a picture: Graphic, a guess');
  x = info(db, { [drv]: 'Spirit › Graphics › Walk-ons' });
  const a = x.of(walk(x.M), { name: 'Walk-on.png' });
  assert.deepEqual([a.role, a.set, a.guess, a.folder], ['graphic', false, false, 'Spirit › Graphics › Walk-ons'], 'a folder above it says Graphic: settled');
  x = info(db, { [drv]: 'Hype videos' });
  const b = x.of(walk(x.M), { name: 'Walk-on.png' });
  assert.deepEqual([b.role, b.guess, b.folder], ['graphic', true, ''], 'a folder that disagrees never overrides or settles it');
  assert.ok(C.mediaRoleFolderSays('Sponsors › Taco Place', 'sponsor') && C.mediaRoleFolderSays('Game day › Ads', 'sponsor') && C.mediaRoleFolderSays('Spirit › Drumline', 'band') && C.mediaRoleFolderSays('Slides', 'slideshow'));
  assert.ok(!C.mediaRoleFolderSays('Bandana', 'band') && !C.mediaRoleFolderSays('Loads', 'sponsor') && !C.mediaRoleFolderSays('', 'hype') && !C.mediaRoleFolderSays('Other stuff', 'other'), 'Other is never settled by a folder');
  db['Event Files'].push(fileRow('EF9780', 'EV9704', 'Intro.mp4', { Kind: 'Media', 'Sponsor Key': 'SP0001' }));
  x = info(db);
  assert.equal(x.of(idsOf(x.M, ['EF9780']), { name: 'Intro.mp4' }).role, 'sponsor');
  db['Event Files'].push(fileRow('EF9781', 'EV9704', 'Clip 7.mp4', { Button: 'Run-out' }));
  x = info(db);
  assert.equal(x.of(idsOf(x.M, ['EF9781']), { name: 'Clip 7.mp4' }).role, 'hype'); assert.equal(x.of(idsOf(x.M, ['EF9781']), { name: 'Run-out' }).role, 'hype');
});

T('Q-152: picking one writes it on every copy of the file this year (every other Data key kept); it then reads as set, not a guess', () => {
  const db = db0();
  db['Event Files'].push(fileRow('EF9790', 'EV9704', 'Walk-on.png', { 'Drive ID': 'DRV_EF9708_xxxxxx', Data: JSON.stringify({ 'piraiders.plays': ['BD0011'] }) }),
    fileRow('EF9791', 'EV9706', 'Walk-on.png', { 'Drive ID': 'DRV_EF9708_xxxxxx', 'School Year': '2025-2026' }));
  const M = model(db), ids = idsOf(M, ['EF9708']), p = C.mediaRolePatch(M, ids, 'hype');
  assert.deepEqual(p.map(x => x.key), ['EF9708', 'EF9790'], 'each game’s copy, not last year’s');
  assert.deepEqual(JSON.parse(p[1].Data), { 'piraiders.plays': ['BD0011'], 'piraiders.role': 'hype' }, 'the playback systems stay');
  p.forEach(x => { db['Event Files'].find(r => r['File Key'] === x.key).Data = x.Data; });
  const x = info(db), a = x.of(idsOf(x.M, ['EF9790']), { name: 'Walk-on.png' });
  assert.deepEqual([a.role, a.set, a.guess, a.folder], ['hype', true, false, ''], 'read from any copy');
  const both = idsOf(x.M, ['EF9708', 'EF9790']);
  assert.deepEqual(both, ['id:DRV_EF9708_xxxxxx'], 'each identity once');
  assert.equal(C.mediaInfo(model(db0()), {})(['id:DRV_EF9708_xxxxxx', 'id:DRV_EF9708_xxxxxx'], { name: 'Walk-on.png' }).role, 'graphic', 'not a slideshow');
  assert.deepEqual(C.mediaRolePatch(x.M, ids, 'hype'), [], 'the same again changes nothing');
  assert.deepEqual(C.mediaRolePatch(x.M, ids, 'nonsense'), C.mediaRolePatch(x.M, ids, ''), 'an unknown value takes it off');
  const off = C.mediaRolePatch(x.M, ids, '');
  assert.deepEqual(off.map(o => [o.key, o.Data]), [['EF9708', ''], ['EF9790', JSON.stringify({ 'piraiders.plays': ['BD0011'] })]], 'taking it off keeps the rest');
  const m = C.byEventMedia(x.M).find(e => e.label === 'Walk-on.png'), d = C.byEventDrop(x.M, 'EV9705', m, '');
  assert.ok(d.ok && d.add.length, d.msg); assert.equal(JSON.parse(d.add[0].data)['piraiders.role'], 'hype');
});

T('Q-152: the machine icons: each playback system it plays on at its coming games, loaded only when every coming game’s own copy is ticked', () => {
  const db = db0();
  let x = info(db), hype = x.of(idsOf(x.M, ['EF9704']), { name: 'Hype.mp4' });
  assert.deepEqual(hype.machines, [{ key: 'BD0013', kind: 'Daktronics Playback', name: 'Stadium Daktronics', venue: 'Test Stadium', loaded: false, slideshow: false }], 'a video: the Daktronics (the Engine can’t play it); not loaded yet');
  db['Event Files'].find(r => r['File Key'] === 'EF9704')['On Board'] = true;
  x = info(db); assert.equal(x.of(idsOf(x.M, ['EF9704']), { name: 'Hype.mp4' }).machines[0].loaded, true, 'its Loaded tick: green');
  db['Event Files'].push(fileRow('EF9792', 'EV9704', 'Hype.mp4', { Button: 'Hype', 'Drive ID': 'DRV_EF9704_xxxxxx' }));
  x = info(db); assert.equal(x.of(idsOf(x.M, ['EF9704']), { name: 'Hype.mp4' }).machines[0].loaded, false, 'another coming game’s copy isn’t ticked yet');
  db['Event Files'].find(r => r['File Key'] === 'EF9792')['On Board'] = true;
  db['Event Files'].find(r => r['File Key'] === 'EF9792').Data = JSON.stringify({ 'piraiders.plays': ['BD0013'] });
  x = info(db); assert.equal(x.of(idsOf(x.M, ['EF9704']), { name: 'Hype.mp4' }).machines[0].loaded, true);
  const walk = x.of(idsOf(x.M, ['EF9708']), { name: 'Walk-on.png' });
  assert.deepEqual(walk.machines.map(m => m.key + ':' + m.loaded), ['BD0011:false', 'BD0013:false']);
  assert.deepEqual(x.of(idsOf(x.M, ['EF9706']), { name: 'Drumline 1.png' }).machines, []);
  const grp = JSON.stringify({ 'piraiders.group': { sport: 'Football', school: '', gender: '', from: '2026-10-01' } });
  db['Event Files'].push(fileRow('EF9793', '', 'Cheer.png', { Button: 'Cheer', Data: grp, 'Season From': '07-01', 'On Board': true }));
  x = info(db);
  const r = x.of(idsOf(x.M, ['EF9793']), { name: 'Cheer.png' });
  assert.ok(r.machines.length && r.machines.every(m => !m.loaded), JSON.stringify(r.machines));
  assert.equal(r.role, 'cheer');
});

T('Finish #27: a slideshow is one piece on Library › Media: each picture finds its slideshow, the first picture leads, a pick writes every picture, the toast counts games', () => {
  const db = db0();
  db['Event Files'].push(fileRow('EF9794', 'EV9704', 'Senior slide 1.png', { Button: 'Senior Night', 'Drive ID': 'DRV_EF9701_xxxxxx' }),
    fileRow('EF9795', 'EV9704', 'Senior slide 2.png', { Button: 'Senior Night', 'Drive ID': 'DRV_EF9702_xxxxxx' }), fileRow('EF9796', 'EV9704', 'Senior slide 10.png', { Button: 'Senior Night', 'Drive ID': 'DRV_EF9710_xxxxxx' }));
  const x = info(db), sel = C.byEventMedia(x.M).find(e => e.kind === 'slideshow' && e.ids.indexOf('id:DRV_EF9702_xxxxxx') >= 0);
  assert.ok(sel, 'On your selection’s piece');
  const pics = ['EF9701', 'EF9702', 'EF9710'].map(k => x.of(idsOf(x.M, [k]), { name: k }));
  pics.forEach(p => {
    assert.ok(p.slideshow && p.slideshow.label === sel.label && p.slideshow.n === sel.n, JSON.stringify(p.slideshow));
    assert.deepEqual(p.ids.slice().sort(), sel.ids.slice().sort(), 'a pick writes every picture');
    assert.deepEqual([p.role, p.guess, p.name], ['slideshow', true, sel.label], 'Slideshow, never Graphic: the same guess as On your selection');
  });
  assert.equal(pics.filter(p => p.slideshow.lead).length, 1, 'one picture carries the dropdown');
  const s = x.of(sel.ids, { name: sel.label, kind: sel.kind, whole: true });
  assert.deepEqual([s.role, s.guess, s.slideshow], ['slideshow', true, null], 'On your selection: the same guess');
  const lead = pics.find(p => p.slideshow.lead), p = C.mediaRolePatch(x.M, lead.ids, 'hype');
  assert.deepEqual(p.map(r => r.key).sort(), ['EF9701', 'EF9702', 'EF9703', 'EF9710', 'EF9794', 'EF9795', 'EF9796']);
  assert.equal(C.mediaRoleGames(x.M, lead.ids), 2, 'the toast: on all 2 games, not 7 copies');
  assert.equal(C.mediaRoleGames(x.M, idsOf(x.M, ['EF9704'])), 1, 'one game: no count');
  p.forEach(r => { db['Event Files'].find(e => e['File Key'] === r.key).Data = r.Data; });
  const y = info(db), sel2 = C.byEventMedia(y.M).find(e => e.kind === 'slideshow' && e.ids.indexOf('id:DRV_EF9702_xxxxxx') >= 0);
  ['EF9701', 'EF9702', 'EF9710'].forEach(k => { const q = y.of(idsOf(y.M, [k]), { name: k }); assert.deepEqual([q.role, q.set], ['hype', true], k); });
  assert.deepEqual([y.of(sel2.ids, { name: sel2.label, kind: sel2.kind, whole: true }).role], ['hype'], 'the Media Organizer agrees');
});

T('Finish #27: a slideshow has nothing to load (Q-070), so its machine icon is green once it is on the system', () => {
  const db = db0();
  db['Event Files'].forEach(r => { if (/^EF97(01|02|03|10)$/.test(r['File Key'])) r['On Board'] = false; });
  const x = info(db), m = x.of(idsOf(x.M, ['EF9701']), { name: 'Senior slide 1.png' }).machines;
  assert.deepEqual(m.map(k => [k.key, k.loaded, k.slideshow]), [['BD0011', true, true]], 'the Engine plays it; no Loaded tick needed');
  assert.deepEqual(x.of(idsOf(x.M, ['EF9708']), { name: 'Walk-on.png' }).machines.map(k => k.loaded + ':' + k.slideshow), ['false:false', 'false:false'], 'a picture still needs its tick');
});

T('Finish #27: only a video, picture or slideshow has a designation: no sound, read, PDF or web link; no Graphic guess for a file that is no picture', () => {
  const db = db0();
  db['Event Files'].push(fileRow('EF9797', 'EV9704', 'Fight song.mp3', { Kind: 'Media' }), fileRow('EF9798', 'EV9704', 'Welcome', { Kind: 'Media', 'Plays As': 'Read' }),
    fileRow('EF9799', 'EV9704', 'Rules.pdf', { Kind: 'Media' }), fileRow('EF979A', 'EV9704', 'Crowd shot', { Kind: 'Board' }), fileRow('EF979B', 'EV9704', 'Logo.png', { Kind: 'Media' }));
  const x = info(db), fit = k => { const r = x.of(idsOf(x.M, [k]), { name: k }); return r.fits + ':' + r.role; };
  assert.equal(fit('EF9797'), 'false:', 'a sound'); assert.equal(fit('EF9798'), 'false:', 'a read'); assert.equal(fit('EF9799'), 'false:', 'a PDF');
  assert.equal(fit('EF9705'), 'false:', 'a web link');
  assert.equal(fit('EF979A'), 'true:graphic', 'a Board picture Drive named without an extension'); assert.equal(fit('EF979B'), 'true:graphic');
  assert.equal(fit('EF9704'), 'true:hype', 'a video'); assert.equal(x.of(idsOf(x.M, ['EF9701']), {}).fits, true, 'a slideshow');
  assert.equal(C.mediaRoleGuess({ name: 'Fight song.mp3', kind: 'still' }), 'other'); assert.equal(C.mediaRoleGuess({ name: 'Rules.pdf', kind: 'still' }), 'other');
  assert.equal(C.mediaRoleGuess({ name: 'Logo.png', kind: 'still' }), 'graphic');
  assert.equal(C.mediaRoleKind([]), ''); assert.equal(C.mediaRoleKind([{ name: 'Clip.mov', row: { Kind: 'Media' } }]), 'video');
});

T('Finish #27: a past school year’s row reads that year’s designation (no machines); this year never reads last year’s', () => {
  const db = db0();
  db['Event Files'].push(fileRow('EF979C', 'EV9706', 'Old intro.png', { 'School Year': '2025-2026', Data: JSON.stringify({ 'piraiders.role': 'cheer' }) }),
    fileRow('EF979D', 'EV9704', 'Old intro.png', { 'Drive ID': 'DRV_EF979C_xxxxxx' }));
  const x = info(db), ids = idsOf(x.M, ['EF979C']);
  const past = x.of(ids, { name: 'Old intro.png', year: '2025-2026' }), now = x.of(ids, { name: 'Old intro.png' });
  assert.deepEqual([past.fits, past.role, past.set, past.machines.length], [true, 'cheer', true, 0]);
  assert.deepEqual([now.role, now.set], ['graphic', false], 'this year’s copy is its own');
});
