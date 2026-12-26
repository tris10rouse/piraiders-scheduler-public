'use strict';
// Videos for the Broadcast Engine (docs/engine/VIDEOS_1.md): where they go, the list and the publisher. Everything here is made up.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const F = require('./fixtures/videos.cjs'), S = require('../tools/engine_schemas.js'), { C, clone } = require('./core/_shared.js'), { world } = require('./core/_server.js');
const { file, model, sels, PC, YEAR } = F, eq = (a, b, m) => assert.deepEqual(clone(a), clone(b), m), FEED = '33333333-3333-4333-8333-333333333333';
const item = (M, ev, label) => C.byEventGame(M, ev).items.find(x => x.label === label), event = (M, k) => sels(M).sels.events.find(e => e.eventKey === k);

test('videos: the made-up lists are the ones in docs/engine, and only the good ones fit the schema', () => {
  for (const [name, [make, good]] of Object.entries(F.LISTS)) {
    eq(JSON.parse(fs.readFileSync(path.join(F.DIR, name + '.json'), 'utf8')), make(), name + ': run node tests/fixtures/videos.cjs --write');
    assert.equal(S.check('videos-catalog', make()).length === 0, good, name + ' ' + S.check('videos-catalog', make()));
  }
  const d = F.LISTS.valid[0]();
  eq(d.events[0].videos.map(v => [v.displayLabel, v.output, v.atEnd, v.sound, v.fileKey]), [['Hype', 1, 'loop', false, 'f1'], ['Intro', 2, 'hold', true, 'f2']]);
  eq(d.events[1].videos.map(v => [v.displayLabel, v.fileKey, v.problem]), [['Intro', 'f2', null], ['Late', null, { code:'WAITING', detail:'copying' }]], 'one file for both games');
});
test('videos: a video goes to Daktronics where there is one, and to the Engine when he puts it there or nothing else plays it', () => {
  eq(item(model([file('V', 'G1')]), 'G1', 'V').on, ['NDI']); eq(item(model([file('V', 'G1')], { dak:true }), 'G1', 'V').on, ['DAK']);
  const M = model([file('V', 'G1', { 'piraiders.plays':['DAK', 'NDI'] })], { dak:true }); eq(item(M, 'G1', 'V').on, ['DAK', 'NDI']); eq(event(M, 'G1').videos.map(v => v.label), ['V']);
  assert.ok(C.byEventDrop(model([file('V', 'G1')], { dak:true }), 'G1', C.byEventMedia(model([file('V', 'G1')], { dak:true }))[0], 'NDI').ok);
});
test('videos: a video is never a picture selection, and a slideshow with one in it is as before', () => {
  const M = model([file('V', 'G1'), file('P', 'G1', null, { Name:'P.png' }), file('A', 'G1', null, { Name:'1.png', Button:'Show' }), file('B', 'G1', null, { Name:'2.mp4', Button:'Show' })]), e = event(M, 'G1');
  eq(e.selections.map(s => s.button.displayLabel), ['P', 'Show']); eq(e.videos.map(v => v.label), ['V']);
  assert.equal(e.videos[0].videoId, 'vid_' + C.engineSelectionId([YEAR, 'G1', 'NDI', 'event', 'v']).slice(4));
  const btn = more => ({ 'Button Key':'B1', 'Board Key':'SB', Label:'All year', Name:'All year.mov', 'Drive ID':'fake-Y', 'Event Types':'Volleyball', Active:true, ...more });
  eq(event(model([], { buttons:[btn()] }), 'G1').videos.map(v => [v.label, v.end, v.sound]), [['All year', 'black', true]]); assert.equal(event(model([], { buttons:[btn()] }), 'G1').selections.length, 0);
  assert.equal(event(model([], { buttons:[btn()], dak:true }), 'G1').videos.length, 0, 'the Daktronics plays it'); assert.equal(event(model([], { buttons:[btn({ 'Board Key':'NDI' })], dak:true }), 'G1').videos.length, 1, 'put on the Engine itself');
});
test('videos: the end and the sound are kept on the video, for one game or a whole group', () => {
  const M = model([file('V', 'G1', { 'piraiders.outputs':{ NDI:3 } })]), it = item(M, 'G1', 'V'); eq(it.video, { end:'black', sound:true });
  const p = C.byEventVideo(M, 'G1', it.key, { end:'loop' }); eq(JSON.parse(p.patch[0].Data), { 'piraiders.outputs':{ NDI:3 }, 'piraiders.video':{ end:'loop' } });
  const d = C.videoPlayData(p.patch[0].Data, { sound:false }); eq(C.videoPlayOf([{ row:{ Data:d } }]), { end:'loop', sound:false }); assert.equal(C.videoPlayData(C.videoPlayData('{"piraiders.video":{"end":"hold"}}', { end:'black' }), { sound:true }), '');
  assert.equal(C.byEventVideo(M, 'G1', it.key, { end:'black' }).patch.length, 0, 'the same again saves nothing'); assert.equal(C.byEventVideo(M, 'G1', 'none', { end:'hold' }).ok, false);
  const G = model([file('R', '', { 'piraiders.group':{ sport:'Volleyball', school:'', gender:'', from:'2026-09-01' } })]), own = C.byEventVideo(G, 'G1', item(G, 'G1', 'R').key, { end:'hold' });
  assert.ok(own.ok && own.own, own.msg); assert.equal(JSON.parse(own.add[0].data)['piraiders.video'].end, 'hold');
  const rule = C.byEventRules(G)[0]; eq(rule.video, { end:'black', sound:true }); assert.equal(JSON.parse(C.byEventRuleVideo(G, rule.id, { sound:false }).patch[0].Data)['piraiders.video'].sound, false);
  assert.equal(item(model([file('P', 'G1', null, { Name:'P.png' })]), 'G1', 'P').video, null);
});
test('videos: only for an engine that plays them; past 50 GB the later games wait', () => {
  const M = model([file('A', 'G1'), file('B', 'G2')]); eq(C.videoEvents(sels(M).sels, {}), []);
  const big = n => ({ sha256:String(n).repeat(64), byteLength:4294967296, type:'mov' }), rows = Array.from({ length:14 }, (_, i) => file('V' + String(i).padStart(2, '0'), 'G1')), files = {};
  rows.forEach((r, i) => { files[r['Drive ID']] = { ...big(0), sha256:i.toString(16).repeat(64) }; });
  const d = F.catalog(model(rows), files); eq(S.check('videos-catalog', d), []); assert.equal(d.files.length, 12); assert.equal(d.events[0].videos[12].problem.detail, 'total_bytes');
  eq(C.videoProblems(d, '2026-10-01').map(p => p.label), ['V12', 'V13']); eq(C.videoProblems(d, '2026-10-02'), []);
  assert.ok(C.videoAble('NDI', [{ board:'NDI', videos:false }, { board:'NDI', videos:true }])); assert.ok(!C.videoAble('NDI', [{ board:'X', videos:true }]));
});

/* ---- the server */
function server() {
  const w = world({ drive:true, seed:db => { Object.assign(db, F.db([])); } }), ex = w.folder('Exchange'), to = w.folder('To Engine', ex); w.lib = w.folder('Library');
  to.createFile('feed.json', JSON.stringify({ contractVersion:'piraiders-event-feed/1', feedId:FEED, epoch:1 }));
  w.save({ table:'Settings', key:'Event Feed Folder ID', before:null, after:{ Setting:'Event Feed Folder ID', Value:ex.id, Notes:'' } });
  Object.assign(w.props, { PR_FEED_PCS:JSON.stringify({ list:[{ id:PC, email:'pc@example.invalid', leafId:'x', board:'NDI', mode:'B' }] }), PR_FEED_KEYS:JSON.stringify({ [PC]:{ keyId:'k1', hex:'07'.repeat(32) } }) });
  w.can = on => { w.props.PR_FEED_CAPS = JSON.stringify({ [PC]:{ keyId:'k1', catalogs:['piraiders-event-catalog/2', 'piraiders-event-catalog/3', ...(on ? ['piraiders-videos/1'] : [])] } }); }; w.can(true);
  w.video = (name, bytes, more) => w.file(name, w.lib, { bytes, mime:'video/mp4', ...more });
  w.put = (key, f, data) => { const before = w.row('Event Files', key); return w.save({ table:'Event Files', key, before:before || null, after:{ ...(before || {}), ...file(key, 'G2', data), 'Drive ID':f.id } }); };
  w.publish = () => { const r = clone(w.gas.feedRun_({ why:'now' })); assert.ok(r.ok, r.message); return r; };
  w.under = p => Object.values(w.items).filter(x => x.kind === 'file' && !x.isTrashed() && (w.where(x) + ' › ' + x.name).startsWith('Exchange › To Engine › ' + p));
  w.list = () => { const L = w.under('videos › catalog.json'); assert.equal(L.length, 1); const d = JSON.parse(L[0].text); eq(S.check('videos-catalog', d), []); return d; };
  return w;
}
test('videos server: Drive copies a video once, the list goes out with it, and a quiet run writes nothing', () => {
  const w = server(), f = w.video('Intro.mp4', F.BYTES.intro); w.now = '2026-10-02T09:00'; w.put('Intro', f, { 'piraiders.video':{ end:'hold' } });
  const r = w.publish(); assert.match(r.message, /list of videos/); const d = w.list(); eq(d.events.map(e => [e.eventKey, e.videos[0].atEnd, e.videos[0].fileKey]), [['G2', 'hold', 'f1']]); assert.equal(d.videosSequence, 1);
  const c = w.under('videos › files'); eq(c.map(x => x.name), [F.sha(F.BYTES.intro) + '.mp4']); assert.ok(c[0].bytes.equals(F.BYTES.intro)); assert.equal(d.files[0].deliveryPath, 'videos/files/' + c[0].name);
  assert.ok(!JSON.stringify(JSON.parse(w.under('catalog.json')[0].text)).includes('Intro'), 'the event catalog says nothing of it');
  const tree = w.tree(); assert.equal(w.publish().message, 'Nothing changed since the last publish.'); eq(w.tree(), tree); assert.equal(w.list().videosSequence, 1);
  w.put('Intro', f, { 'piraiders.video':{ end:'loop', sound:false } }); w.publish(); eq([w.list().videosSequence, w.list().events[0].videos[0].atEnd, w.list().events[0].videos[0].sound], [2, 'loop', false]); assert.equal(w.under('videos › files').length, 1);
  delete w.props.PR_FEED_COUNTERS; w.put('Intro', f); w.publish(); assert.equal(w.list().videosSequence, 3, 'a number is never used twice'); assert.equal(w.errors.length, 0, w.errors.join());
});
test('videos server: an engine that says nothing of videos gets none, and one that stops saying it keeps the last list', () => {
  const w = server(), f = w.video('Intro.mp4', F.BYTES.intro); w.now = '2026-10-02T09:00'; w.can(false); w.put('Intro', f); w.publish(); assert.equal(w.under('videos').length, 0);
  w.can(true); w.publish(); const was = w.list(); w.can(false); w.put('Intro', f, { 'piraiders.video':{ end:'hold' } }); w.publish(); eq(w.list(), was);
});
test('videos server: a replaced file is copied again; one Drive gives no fingerprint for, a shortcut and a stopped copy work too', () => {
  const w = server(), f = w.video('Intro.mp4', F.BYTES.intro, { noSha:true }); w.now = '2026-10-02T09:00'; w.put('Intro', f); w.publish(); assert.equal(w.list().files[0].sha256, F.sha(F.BYTES.intro));
  f.bytes = F.BYTES.hype; w.ms += 3700000; w.publish(); assert.equal(w.list().files[0].sha256, F.sha(F.BYTES.hype)); assert.equal(w.under('videos › files').length, 2, 'the old copy waits for the clean-up');
  const two = w.video('Two.mov', Buffer.from('two'), { mime:'video/quicktime' }), link = w.lib.createShortcut(two.id), dir = w.under('videos › files')[0].parent; two.makeCopy('new-' + require('node:crypto').createHash('md5').update('two').digest('hex') + '.mov', dir);
  let copies = 0; w.failCopy = () => { copies++; }; w.put('Two', link); w.publish(); assert.equal(copies, 0, 'the copy a stopped run left is used'); assert.ok(w.under('videos › files').some(x => x.name === F.sha(Buffer.from('two')) + '.mov')); assert.equal(w.list().files.length, 2);
});
test('videos server: a file that can’t play or be copied says why, and never holds the rest back', () => {
  const w = server(), f = w.video('Intro.mp4', F.BYTES.intro), bad = w.video('Bad.mp4', F.BYTES.hype, { mime:'video/x-ms-wmv' }); w.now = '2026-10-02T09:00'; w.put('Bad', bad); w.put('Intro', f);
  w.failCopy = () => { throw new Error('Service error: Drive'); }; assert.match(w.publish().message, /still being copied/); eq(w.list().events[0].videos.map(v => v.problem && v.problem.detail), ['type', 'copying']);
  const st = clone(w.gas.feedStatus_(w.settings())); eq(st.problems.map(p => [p.label, p.board]), [['Bad', 'NDI'], ['Intro', 'NDI']]); assert.match(st.problems[0].words[0], /MP4/);
  w.failCopy = null; w.publish(); eq(w.list().events[0].videos.map(v => v.problem && v.problem.detail), ['type', null]);
  f.setTrashed(true); w.ms += 700000; w.publish(); assert.equal(w.list().events[0].videos[1].problem.detail, 'trashed'); assert.equal(w.list().files.length, 0);
  w.gas.videosEnsure_ = () => { throw new Error('Drive said no'); }; f.setTrashed(false); w.ms += 700000; assert.ok(w.publish().ok); assert.match(w.errors.join(), /Drive said no/);
});
test('videos server: a wrong copy is replaced, and the clean-up moves only what the list no longer names', () => {
  const w = server(), f = w.video('Intro.mp4', F.BYTES.intro); w.now = '2026-10-02T09:00'; w.put('Intro', f); w.publish(); w.under('videos › files')[0].bytes = Buffer.from('broken'); w.publish();
  assert.equal(w.under('videos › files').length, 1); assert.ok(w.under('videos › files')[0].bytes.equals(F.BYTES.intro));
  w.ms += 30 * 86400000; let r = w.gas.sweepRun_({ force:true }); assert.ok(!r.error, r.error); assert.equal(w.under('videos › files').length, 1);
  f.bytes = F.BYTES.hype; w.publish(); assert.equal(w.under('videos › files').length, 2); r = w.gas.sweepRun_({ force:true }); assert.ok(!r.error, r.error); eq(w.under('videos › files').map(x => x.name), [F.sha(F.BYTES.hype) + '.mp4']);
  w.under('videos › catalog.json')[0].text = '{'; w.gas.sweepRun_({ force:true }); assert.equal(w.under('videos › files').length, 1, 'an unreadable list moves nothing');
});
