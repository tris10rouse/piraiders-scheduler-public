const E = require('./_engine.js');
const { C, T, assert, base, sels, find, model } = E;
const { deq2 } = E.S;

const H = c => c.repeat(64);
const deckRow = () => C.eventFileRow({ key: 'EF0500', year: '2026-2027', event: 'EV9701', kind: 'Board', name: 'Senior Night', driveId: 'DECK00000001', now: '2026-10-01T09:00', button: 'Senior night' });
const drawn = (objs, shas, o) => C.slideshowRows(deckRow(), objs.map((ob, i) => ({ id: 'PIC_' + ob + '_xxxxxxxx', name: C.slidePicName('Senior Night', i + 1, objs.length), url: 'https://drive.google.com/file/d/PIC_' + ob + '/view', obj: ob, slide: i + 1, sha: shas[i] })),
  objs.map((x, i) => 'EF98' + String(i + 1).padStart(2, '0')), '2026-10-09T09:00', Object.assign({ deck: 'DECK00000001', attach: 'DA1', slides: objs.length, ver: '5' }, o || {})).put;
const withRows = (rows, o) => { const db = base(); db['Event Files'] = db['Event Files'].filter(r => !/^senior/i.test(String(r.Button).trim())).concat(rows); Object.assign(db, o || {}); return db; };
const lin = r => JSON.parse(r.Data)['piraiders.lineage'];

T('R-176 3b: Slides to pictures keeps the deck’s Drive version and each render’s SHA-256 in the lineage (source only); a bad one is left out, never kept', () => {
  const rows = drawn(['p', 'g2'], [H('a'), H('b')]);
  deq2(rows.map(r => [lin(r).ver, lin(r).sha]), [['5', H('a')], ['5', H('b')]]);
  deq2(C.engineLineage(rows[0].Data), { deckDriveId: 'DECK00000001', slideObjectId: 'p', slide: 1, slides: 2 }, 'the Engine still sees the contract’s four members');
  const bad = drawn(['p'], ['not a hash'], { ver: 'v5' });
  deq2([lin(bad[0]).ver, lin(bad[0]).sha, C.engineLiveKey(bad[0].Data)], [undefined, undefined, 'DA1:p']);
});

T('R-176 3b: the linked decks are this year’s Board pictures with a live key, from today on, one group per attachment; a deck is drawn again only when its version changed (pictures from 2.193.0 just remember it)', () => {
  const M = model(withRows(drawn(['p', 'g2', 'g3'], [H('a'), H('b'), H('c')])));
  const g = C.deckLiveGroups(M);
  deq2(g.map(x => [x.attach, x.deck, x.eventKey, x.button, x.rows.map(r => r.key)]), [['DA1', 'DECK00000001', 'EV9701', 'Senior night', ['EF9801', 'EF9802', 'EF9803']]]);
  deq2(['5', '7', '', 'x'].map(v => C.deckLiveNeeds(g[0], v)), ['same', 'draw', 'same', 'same'], 'no version read: nothing happens');
  const old = drawn(['p', 'g2'], [H('a'), H('b')], { ver: '' }), Mo = model(withRows(old)), go = C.deckLiveGroups(Mo)[0];
  deq2(C.deckLiveNeeds(go, '7'), 'baseline');
  const base0 = C.deckLiveBaseline(go, '7');
  deq2(base0.map(c => [c.table, c.key, lin(c.after).ver, c.after['Drive ID'] === c.before['Drive ID'], c.after.Name === c.before.Name]), [['Event Files', 'EF9801', '7', true, true], ['Event Files', 'EF9802', '7', true, true]]);
  const past = drawn(['p'], [H('a')]).map(r => Object.assign(r, { 'Event Key': 'EV9707' })), cancelled = drawn(['p'], [H('a')], { attach: 'DA2' }).map(r => Object.assign(r, { 'Event Key': 'EV9703' }));
  deq2([C.deckLiveGroups(model(withRows(past))).length, C.deckLiveGroups(model(withRows(past)), { all: true }).length, C.deckLiveGroups(model(withRows(cancelled))).length], [0, 1, 0]);
  const rows = drawn(['p', 'g2'], [H('a'), H('b')]), copy = Object.assign({}, rows[0], { 'File Key': 'EF9809' });
  deq2(C.deckLiveGroups(model(withRows(rows.concat([copy])))).length, 0, 'a copied row: never a guess about which one to keep');
});

T('R-176 3b: drawing a changed deck again keeps each slide’s row (and the Engine’s key): same bytes keep the picture and the tick, a changed slide gets its new picture unticked, a new slide a new row, a slide gone loses its row', () => {
  const rows = drawn(['p', 'g2', 'g3'], [H('a'), H('b'), H('c')]); rows.forEach(r => { r['On Board'] = true; });
  const g = C.deckLiveGroups(model(withRows(rows)))[0];
  deq2([C.deckLiveKeep(g, 'p', H('a')), C.deckLiveKeep(g, 'g3', H('d')), C.deckLiveKeep(g, 'n1', H('e'))], [true, false, false]);
  const shots = [{ obj: 'g3', slide: 1, sha: H('d'), id: 'NEW_g3_xxxxxxxx', url: 'https://drive.google.com/file/d/NEW_g3/view' }, { obj: 'p', slide: 2, sha: H('a'), id: '', url: '' },
    { obj: 'n1', slide: 3, sha: H('e'), id: 'NEW_n1_xxxxxxxx', url: 'https://drive.google.com/file/d/NEW_n1/view' }];
  const plan = C.deckLivePlan(g, shots, { slides: 3, ver: '7', at: '2026-10-09T10:00', name: 'Senior Night', keys: ['EF9900'] });
  deq2([plan.n, plan.m, plan.trash.sort(), plan.rename], [3, 3, ['PIC_g2_xxxxxxxx', 'PIC_g3_xxxxxxxx'], [{ id: 'PIC_p_xxxxxxxx', name: 'Senior Night slide 02' }]]);
  const by = {}; plan.changes.forEach(c => { by[c.key] = c; });
  deq2(Object.keys(by).sort(), ['EF9801', 'EF9802', 'EF9803', 'EF9900']);
  deq2([by.EF9803.after['Drive ID'], by.EF9803.after.Name, by.EF9803.after['On Board'], lin(by.EF9803.after).slide, lin(by.EF9803.after).sha], ['NEW_g3_xxxxxxxx', 'Senior Night slide 01', false, 1, H('d')], 'g3: same row, new picture, unticked');
  deq2([by.EF9801.after['Drive ID'], by.EF9801.after.Name, by.EF9801.after['On Board'], lin(by.EF9801.after).slide], ['PIC_p_xxxxxxxx', 'Senior Night slide 02', true, 2], 'p: same picture, tick kept');
  deq2([by.EF9802.after, by.EF9900.before, by.EF9900.after.Button, by.EF9900.after['Event Key'], by.EF9900.after['Drive ID']], [null, null, 'Senior night', 'EV9701', 'NEW_n1_xxxxxxxx']);
  deq2([by.EF9801, by.EF9803, by.EF9900].map(c => [lin(c.after).ver, lin(c.after).slides, lin(c.after).upd]), [0, 1, 2].map(() => ['7', 3, { at: '2026-10-09T10:00', n: 3, m: 3 }]));
  const db = withRows(rows); C.applyChanges(db, plan.changes, { now: '2026-10-09T10:00', user: 'x', year: '2026-2027' });
  const s = find(sels(db), 'EV9701', x => x.button.normalizedLabel === 'senior night')[0];
  deq2(s.rows.map(r => [r.occurrenceKey, r.fileKey]), [['DA1:g3', 'EF9803'], ['DA1:p', 'EF9801'], ['DA1:n1', 'EF9900']], 'in the new slide order, by name');
  const same = C.deckLivePlan(g, ['p', 'g2', 'g3'].map((o, i) => ({ obj: o, slide: i + 1, sha: H('abc'[i]), id: '', url: '' })), { slides: 3, ver: '8', at: '2026-10-09T10:00', name: 'Senior Night', keys: [] });
  deq2([same.m, same.trash, same.rename, same.changes.length, same.changes.every(c => lin(c.after).ver === '8' && !lin(c.after).upd)], [0, [], [], 3, true]);
});

T('R-176 3b: the To-do says “<button> deck updated (N slides, M changed)” with Check it on the event’s board; ticked, it leaves; a board with a picture size says the new pictures are 1600 pixels wide', () => {
  const rows = drawn(['p', 'g2'], [H('a'), H('b')]), g = C.deckLiveGroups(model(withRows(rows)))[0];
  const plan = C.deckLivePlan(g, [{ obj: 'p', slide: 1, sha: H('f'), id: 'NEW_p_xxxxxxxx', url: 'https://drive.google.com/file/d/NEW_p/view' }, { obj: 'g2', slide: 2, sha: H('b'), id: '', url: '' }], { slides: 2, ver: '7', at: '2026-10-09T10:00', name: 'Senior Night', keys: [] });
  const db = withRows(rows); C.applyChanges(db, plan.changes, { now: '2026-10-09T10:00', user: 'x', year: '2026-2027' });
  const M = model(db), items = C.todoItems(M).filter(x => x.source === 'deck');
  deq2(items.map(x => [x.item, x.title, x.due, x.go, x.group, x.state, x.superseded]), [['DECK-DA1-202610091000', 'Senior night deck updated (2 slides, 1 changed)', '2026-10-09', 'deckcheck:EV9701', 'prep', '', false]]);
  assert.match(items[0].note, /^Oct 23 /);
  assert.ok(!/1600/.test(items[0].note), 'no picture size on the board: no word about it');
  const sized = withRows([]); sized['Event Files'] = db['Event Files']; sized.Boards = sized.Boards.map(b => b['Board Key'] === 'BD0001' ? Object.assign({}, b, { 'Picture Size': '1920x1080' }) : b);
  assert.match(C.todoItems(model(sized)).filter(x => x.source === 'deck')[0].note, /the new pictures are 1600 pixels wide: Slides to pictures… makes them at the Stadium board’s size$/);
  db['To-do Log'] = (db['To-do Log'] || []).concat([{ 'School Year': '2026-2027', Item: 'DECK-DA1-202610091000', 'Due Date': '2026-10-09', State: 'Done', 'Done At': '2026-10-09T10:05' }]);
  deq2(C.todoItems(model(db)).filter(x => x.source === 'deck').map(x => x.state), ['done']);
  deq2(C.todoItems(model(withRows(rows))).filter(x => x.source === 'deck').length, 0, 'drawn by Slides to pictures: nothing to check');
});

T('R-176 3b bug-check: drawing a deck again keeps each row’s Play as (piraiders.board); a new slide plays as the button’s first row', () => {
  const rows = drawn(['p', 'g2'], [H('a'), H('b')]).map(r => Object.assign(r, { Data: C.boardPlayData(r.Data, 'step', 5) }));
  const g = C.deckLiveGroups(model(withRows(rows)))[0];
  const plan = C.deckLivePlan(g, [{ obj: 'p', slide: 1, sha: H('a'), id: '', url: '' }, { obj: 'g2', slide: 2, sha: H('c'), id: 'NEW_g2_xxxxxxxx', url: '' }, { obj: 'n1', slide: 3, sha: H('d'), id: 'NEW_n1_xxxxxxxx', url: '' }],
    { slides: 3, ver: '7', at: '2026-10-09T10:00', name: 'Senior Night', keys: ['EF9900'] });
  deq2(plan.changes.map(c => [c.key, C.boardPlayOf(c.after).play, C.engineLiveKey(c.after.Data)]), [['EF9801', 'step', 'DA1:p'], ['EF9802', 'step', 'DA1:g2'], ['EF9900', 'step', 'DA1:n1']]);
});

T('R-176 3b bug-check: a deck grown past 500 slides is left linked as it was; an update not ticked yet stays on the To-do after a redraw that changed nothing; a picture he renamed keeps his name', () => {
  const rows = drawn(['p', 'g2'], [H('a'), H('b')]), g = C.deckLiveGroups(model(withRows(rows)))[0];
  const big = C.deckLivePlan(g, [{ obj: 'p', slide: 1, sha: H('a'), id: '', url: '' }], { slides: 600, ver: '9', at: '2026-10-09T10:00', name: 'Senior Night', keys: [] });
  deq2([big.refused, big.changes, big.trash], [true, [], []]);
  const one = C.deckLivePlan(g, [{ obj: 'p', slide: 1, sha: H('c'), id: 'NEW_p_xxxxxxxx', url: '' }, { obj: 'g2', slide: 2, sha: H('b'), id: '', url: '' }], { slides: 2, ver: '7', at: '2026-10-09T09:00', name: 'Senior Night', keys: [] });
  const db = withRows(rows); C.applyChanges(db, one.changes, { now: '2026-10-09T09:00', user: 'x', year: '2026-2027' });
  db['Event Files'] = db['Event Files'].map(r => r['File Key'] === 'EF9802' ? Object.assign({}, r, { Name: 'Opening title' }) : r);
  const g2 = C.deckLiveGroups(model(db))[0];
  const quiet = C.deckLivePlan(g2, [{ obj: 'p', slide: 1, sha: H('c'), id: '', url: '' }, { obj: 'g2', slide: 2, sha: H('b'), id: '', url: '' }], { slides: 2, ver: '8', at: '2026-10-09T10:00', name: 'Senior Night', keys: [] });
  C.applyChanges(db, quiet.changes, { now: '2026-10-09T10:00', user: 'x', year: '2026-2027' });
  deq2(C.todoItems(model(db)).filter(x => x.source === 'deck').map(x => x.title), ['Senior night deck updated (2 slides, 1 changed)']);
  deq2([db['Event Files'].find(r => r['File Key'] === 'EF9802').Name, quiet.rename], ['Opening title', []]);
});
