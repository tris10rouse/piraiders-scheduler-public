const S = require('./_shared.js');
const { T, assert, C, live, clone, NOW } = S;

const info = (w, h, mime) => C.picInfoValue({ mime: mime || 'image/png', w, h });
const file = (name, inf, id) => ({ name, driveId: id === undefined ? 'DRV_' + name.replace(/\W/g, '') + '_xxxxxxxx' : id, row: { 'Picture Info': inf || '' } });
const BOARD = { key: 'BD1', name: 'Stadium board', kind: 'Board', size: { w: 1920, h: 1080 } };

T('R-94: boardSize reads "1920x1080" (and 1920 × 1080), boardSizeValue writes it; anything else is no size', () => {
  assert.deepStrictEqual(C.boardSize('1920x1080'), { w: 1920, h: 1080 });
  assert.deepStrictEqual(C.boardSize(' 1280 × 720 '), { w: 1280, h: 720 });
  assert.deepStrictEqual(C.boardSize({ row: { 'Picture Size': '768X384' } }), { w: 768, h: 384 });
  ['', '1920', '1920x', 'x1080', '10x10', '1920x1080x3', 'wide'].forEach(s => assert.strictEqual(C.boardSize(s), null, s));
  assert.strictEqual(C.boardSizeValue('1920', '1080'), '1920x1080');
  assert.strictEqual(C.boardSizeValue(1919.6, 1080), '1920x1080');
  assert.strictEqual(C.boardSizeValue('', '1080'), '');
  assert.strictEqual(C.boardSizeValue('12', '1080'), '');
  assert.strictEqual(C.boardSizeValue('25000', '1080'), '');
  assert.strictEqual(C.boardSizeValue('abc', '1080'), '');
});

T('R-94: Picture Info keeps only the size and the type; a blank or broken cell is "not read yet"', () => {
  assert.strictEqual(C.picInfoValue({ mime: 'IMAGE/JPEG', w: 1920, h: 1080, name: 'x', owner: 'y' }), '{"mime":"image/jpeg","w":1920,"h":1080}');
  assert.strictEqual(C.picInfoValue({ mime: 'application/pdf' }), '{"mime":"application/pdf"}');
  assert.strictEqual(C.picInfoValue({ w: 10, h: 10 }), '', 'no type: nothing');
  assert.deepStrictEqual(C.picInfo({ 'Picture Info': '{"mime":"image/png","w":1600,"h":900}' }), { w: 1600, h: 900, mime: 'image/png' });
  assert.strictEqual(C.picInfo({ 'Picture Info': '' }), null);
  assert.strictEqual(C.picInfo({ 'Picture Info': '{broken' }), null);
  assert.strictEqual(C.picInfo({}), null);
});

T('R-94: boardCheck: right size is ready; tall, wide, small, over 3×, a GIF, a PDF and a slide deck each say why in plain words', () => {
  const ok = C.boardCheck(BOARD, [file('Walk-on.png', info(1920, 1080))]);
  assert.deepStrictEqual([ok.on, ok.fix, ok.unknown, ok.reasons], [true, 0, 0, []]);
  assert.deepStrictEqual(C.boardCheckTag(ok), { text: 'Ready for the display', level: 'ok' });
  assert.strictEqual(C.boardCheck(BOARD, [file('a.jpg', info(1930, 1080, 'image/jpeg'))]).fix, 0, 'within 2% of the shape is fine');
  const one = C.boardCheck(BOARD, [file('Phone.jpg', info(1080, 1920, 'image/jpeg'))]);
  assert.deepStrictEqual([one.fix, one.items[0].codes], [1, ['tall']]);
  assert.strictEqual(one.reasons[0], 'Phone.jpg is tall (1080 × 1920): on this 1920 × 1080 display it shows with wide black sides.');
  assert.deepStrictEqual(C.boardCheckTag(one), { text: '1 to fix', level: 'warn' });
  const many = C.boardCheck(BOARD, [file('s1.png', info(1920, 1080)), file('s2.png', info(1440, 1080)), file('s3.png', info(3000, 1000)), file('s4.png', info(800, 450)), file('s5.png', info(7680, 4320)), file('s6.gif', info(1920, 1080, 'image/gif'))]);
  assert.deepStrictEqual(many.items.map(i => i.codes), [[], ['tall'], ['wide'], ['small'], ['big'], ['type']]);
  assert.strictEqual(many.fix, 5);
  assert.ok(/^Picture 2 is narrower than the display \(1440 × 1080\): on this 1920 × 1080 display it shows with black sides\.$/.test(many.reasons[0]), many.reasons[0]);
  assert.ok(/^Picture 3 is wider than the display \(3000 × 1000\).*black bars above and below\.$/.test(many.reasons[1]), many.reasons[1]);
  assert.ok(/^Picture 4 is small \(800 × 450\): .*stretched 2\.4 times and looks blurry\.$/.test(many.reasons[2]), many.reasons[2]);
  assert.ok(/^Picture 5 is very big \(7680 × 4320\): over 3 times this 1920 × 1080 display/.test(many.reasons[3]), many.reasons[3]);
  assert.strictEqual(many.reasons[4], 'Picture 6 is a GIF picture: the display reads JPG, PNG, BMP or TIFF pictures.');
  assert.strictEqual(C.boardCheck(BOARD, [file('Rules.pdf', C.picInfoValue({ mime: 'application/pdf' }))]).reasons[0], 'Rules.pdf is a PDF: the display reads JPG, PNG, BMP or TIFF pictures.');
  assert.ok(/slide deck.*\; Slides to pictures… turns it into them\.$/.test(C.boardCheck(BOARD, [file('Sponsors.pptx', C.picInfoValue({ mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }))]).reasons[0]));
  assert.deepStrictEqual(C.boardCheck(BOARD, [file('2× is fine.png', info(3840, 2160))]).fix, 0, 'two or three times is fine (Daktronics: not over 2–3×)');
  assert.deepStrictEqual(C.boardCheck(BOARD, [file('Hype.mp4', info(1920, 1080, 'video/mp4'))]).fix, 0, 'a video is never a wrong type');
  assert.deepStrictEqual(C.boardCheck(BOARD, [file('Hype.mp4', info(1080, 1920, 'video/mp4'))]).items[0].codes, ['tall'], 'a tall video is caught too');
});

T('R-94: boardCheck: over 75 pictures, sizes not read yet, a board with no size, a playback machine, no board, no Drive file', () => {
  const pics = []; for (let i = 0; i < 76; i++) pics.push(file('p' + i + '.png', info(1920, 1080)));
  const big = C.boardCheck(BOARD, pics);
  assert.deepStrictEqual([big.fix, big.reasons], [1, ['It has 76 pictures: a Daktronics playlist holds about 75. Split it in two.']]);
  assert.strictEqual(C.boardCheck(BOARD, pics.slice(0, 75)).fix, 0);
  const unk = C.boardCheck(BOARD, [file('a.png', ''), file('b.png', info(1920, 1080))]);
  assert.deepStrictEqual([unk.on, unk.fix, unk.unknown], [true, 0, 1]);
  assert.deepStrictEqual(C.boardCheckTag(unk), { text: 'Size not read yet', level: 'muted' }, 'not read yet is never a fault');
  assert.strictEqual(C.boardCheck(BOARD, [file('a.png', '{"mime":"image/png"}')]).unknown, 1, 'bug-check: a picture with a type but no size yet is not read yet, never ready');
  const noSize = Object.assign({}, BOARD, { size: null });
  assert.strictEqual(C.boardCheck(noSize, [file('Phone.jpg', info(1080, 1920, 'image/jpeg'))]).fix, 0, 'no Picture Size: no shape check');
  assert.strictEqual(C.boardCheck(noSize, [file('x.gif', info(10, 10, 'image/gif'))]).fix, 1, 'no Picture Size: the type still counts');
  assert.strictEqual(C.boardCheck(Object.assign({}, BOARD, { kind: 'Playback machine' }), [file('x.gif', info(10, 10, 'image/gif'))]).on, false);
  assert.strictEqual(C.boardCheck(null, [file('x.gif', info(10, 10, 'image/gif'))]).on, false);
  assert.strictEqual(C.boardCheck(BOARD, [file('Link only', '', '')]).on, false, 'a web link with no Drive file is not checked');
  assert.deepStrictEqual(C.boardCheckTag(C.boardCheck(null, [])), { text: '', level: '' });
});

T('R-94: boardWork gives every button its check and counts the buttons to fix; a recurring button is checked against its own board', () => {
  const db = clone(live), ev0 = db.Events.find(e => e['Event Key'] === 'EV0003');
  db.Events.push(Object.assign({}, ev0, { 'Event Key': 'EV9801', 'Event Date': '2026-10-23', Venue: 'Test Stadium', Board: 'BD0001', 'Board Loaded': false, Cancelled: false }));
  db.Boards = [Object.assign(C.boardRow({ key: 'BD0001', name: 'Stadium board', venue: 'Test Stadium' }), { 'Picture Size': '1920x1080' }), C.boardRow({ key: 'BD0002', name: 'Laptop', kind: 'Playback machine' })];
  const row = (k, name, button, inf) => Object.assign(C.eventFileRow({ key: k, year: '2026-2027', event: 'EV9801', kind: 'Board', name, driveId: 'DRV_' + k + '_xxxxxx', now: '2026-10-01T09:00' }), { Button: button, 'Picture Info': inf });
  db['Event Files'] = (db['Event Files'] || []).concat([row('EF9801', 'Senior 1.png', 'Senior night', info(1920, 1080)), row('EF9802', 'Senior 2.jpg', 'Senior night', info(1080, 1920, 'image/jpeg')),
    row('EF9803', 'Drumline.png', 'Drumline', info(1920, 1080)), row('EF9804', 'Hype.mp4', 'Hype', ''), row('EF9805', 'Captains.jpg', 'Captains', info(1080, 1920, 'image/jpeg'))]);
  db['Board Buttons'] = [Object.assign(C.boardButtonRow({ key: 'BB0001', board: 'BD0001', label: 'Sponsors', name: 'Sponsors.png', driveId: 'DRV_BB0001_xxxxxx' }), { 'Picture Info': info(800, 450) }),
    C.boardButtonRow({ key: 'BB0002', board: 'BD0002', label: 'Hype', name: 'Hype.mp4', driveId: 'DRV_BB0002_xxxxxx' })];
  const M = C.buildModel(db, { now: NOW }), ev = M.eventByKey.EV9801, w = C.boardWork(M, ev);
  assert.deepStrictEqual(M.boardByKey.BD0001.size, { w: 1920, h: 1080 });
  const by = l => w.buttons.find(b => b.label === l).check;
  assert.deepStrictEqual([by('Captains').fix, by('Drumline').fix, by('Hype').unknown], [1, 0, 1]);
  assert.ok(/^Captains\.jpg is tall/.test(by('Captains').reasons[0]), by('Captains').reasons[0]);
  assert.deepStrictEqual([by('Senior night').on, by('Senior night').fix], [false, 0], 'Q-070: a slideshow never goes to Daktronics, so the board check doesn’t apply (no warning)');
  assert.strictEqual(w.fix, 1, 'one button to fix');
  const sb = M.boardButtons.find(b => b.key === 'BB0001'), sb2 = M.boardButtons.find(b => b.key === 'BB0002');
  assert.strictEqual(C.boardSeasonCheck(M, sb).fix, 1);
  assert.strictEqual(C.boardSeasonCheck(M, sb2).on, false, 'a playback system with no picture size is not checked');
  assert.strictEqual(C.boardRow({ key: 'X', name: 'New' })['Picture Size'], '', 'a new board starts with no size');
});

const work2a = (extra) => {
  const db = clone(live), ev0 = db.Events.find(e => e['Event Key'] === 'EV0003');
  db.Events.push(Object.assign({}, ev0, { 'Event Key': 'EV9811', 'Event Name': 'Senior Night', 'Event Date': '2026-10-30', Venue: 'Test Stadium', Board: 'BD0001', 'Board Loaded': false, Cancelled: false }));
  db.Boards = [Object.assign(C.boardRow({ key: 'BD0001', name: 'Stadium board', venue: 'Test Stadium' }), { 'Picture Size': '1920x1080' })];
  const row = (k, name, button, o) => Object.assign(C.eventFileRow({ key: k, year: '2026-2027', event: 'EV9811', kind: 'Board', name, driveId: 'DRV_' + k + '_xxxxxx', now: '2026-10-01T09:00' }), { Button: button, 'Picture Info': info(1920, 1080) }, o || {});
  db['Event Files'] = (db['Event Files'] || []).concat([row('EF9811', 'Seniors 2.png', 'Seniors'), row('EF9812', 'Seniors 1.png', 'Seniors'), row('EF9813', 'Seniors 3.jpg', 'Seniors', { 'Picture Info': info(1920, 1080, 'image/jpeg') }),
    row('EF9814', 'Drumline.png', 'Drumline'), row('EF9815', 'Hype', 'Hype video', { 'Picture Info': '{"mime":"video/mp4","w":1920,"h":1080}' }),
    row('EF9816', 'Banquet.pptx', 'Banquet', { 'Picture Info': '' }), row('EF9817', 'Canva', 'Canva', { 'Drive ID': '', Link: 'https://www.canva.com/design/x' })].concat((extra || []).map(a => row.apply(null, a))));
  return db;
};
const wOf = db => { const M = C.buildModel(db, { now: NOW }); return { M, ev: M.eventByKey.EV9811, w: C.boardWork(M, M.eventByKey.EV9811) }; };

T('R-94 part 2a, Q-070: a button of several pictures is a slideshow (no Daktronics timer, no seconds); old Play as stays in Data beside the Engine’s lineage, unread', () => {
  const db = work2a(), { w } = wOf(db), b = w.buttons.find(x => x.label === 'Seniors');
  assert.deepStrictEqual([b.slideshow, b.play, b.sec, b.loop, b.steps], [true, undefined, undefined, undefined, undefined]);
  assert.deepStrictEqual([w.buttons.find(x => x.label === 'Drumline').slideshow, w.buttons.find(x => x.label === 'Banquet').slideshow], [false, true], 'one picture: a still; a slide deck: a slideshow');
  assert.deepStrictEqual([typeof C.boardPlayPatches, typeof C.boardPlayWords, typeof C.boardLoopWords], ['undefined', 'undefined', 'undefined'], 'Play as… is gone');
  const lineage = '{"piraiders.lineage":{"v":1,"deckDriveId":"DECK","slideObjectId":"s1","slide":1,"slides":3}}';
  const d = C.boardPlayData(lineage, 'step', 5);
  assert.deepStrictEqual(JSON.parse(d), { 'piraiders.lineage': { v: 1, deckDriveId: 'DECK', slideObjectId: 's1', slide: 1, slides: 3 }, 'piraiders.board': { play: 'step', sec: 5 } }, 'the lineage is kept');
  assert.deepStrictEqual(C.boardPlayOf({ Data: d }), { play: 'step', sec: 5 });
  assert.deepStrictEqual(C.boardPlayOf({ Data: 'not json' }), { play: '', sec: 0 });
  assert.deepStrictEqual([C.boardSecs('12 s'), C.boardSecs(0), C.boardSecs(601), C.boardSecs('abc'), C.boardSecs(3.4)], [12, 0, 0, 0, 3]);
});

T('Q-070: an old Step through or timed Slideshow is a slideshow like any other: no Daktronics button a picture, no playlist check, never in Download', () => {
  const db = work2a(); db['Event Files'].filter(r => /^Seniors/.test(r.Name)).forEach(r => { r.Data = C.boardPlayData(r.Data, 'step', 8); });
  const { w } = wOf(db), b = w.buttons.find(x => x.label === 'Seniors');
  assert.deepStrictEqual([b.slideshow, b.check.on, b.check.fix], [true, false, 0]);
  assert.deepStrictEqual(C.boardZipList(w).files.filter(f => /Seniors/.test(f.name)), []);
  assert.deepStrictEqual(C.boardZipList(w, b.key).files, [], 'Download only this media: nothing');
  const many = []; for (let i = 1; i <= 76; i++) many.push(['EF98' + (300 + i), 'Big ' + i + '.png', 'Big']);
  const big = wOf(work2a(many)).w.buttons.find(x => x.label === 'Big');
  assert.deepStrictEqual([big.slideshow, big.check.fix], [true, 0]);
});

T('R-94 part 2a, Q-070: the button email lists only what is on a Daktronics button: a slideshow or a deck is never in it', () => {
  const db = work2a(), { M, ev } = wOf(db);
  const body = C.buttonEmail(M, ev).body;
  assert.ok(/\d\. Drumline\n/.test(body + '\n'), 'one picture: just its name');
  assert.ok(!/Seniors|Banquet|slideshow|step through|seconds each/.test(body), body);
  const lines = body.split('\n').filter(l => /^\d+\. /.test(l));
  assert.deepStrictEqual(lines.map(l => l.replace(/^\d+\. /, '')), C.boardWork(M, ev).buttons.filter(b => !b.slideshow).map(b => b.label), 'numbered across the stills and videos');
  db['Event Files'] = db['Event Files'].filter(r => r['Event Key'] !== 'EV9811' || /^Seniors/.test(r.Name));
  const n = wOf(db); assert.ok(C.buttonEmail(n.M, n.ev).body.indexOf('Its graphics are loaded on the Stadium board.') >= 0, 'only a slideshow: no list');
});

T('R-94 part 2a, Q-070: Download for the board names the files in play order ("01 Drumline.png"), leaves out a link with why and a slideshow or deck quietly', () => {
  const db = work2a(), { ev, w } = wOf(db), z = C.boardZipList(w);
  const want = { Drumline: ['Drumline.png'], 'Hype video': ['Hype video.mp4'] }, exp = [];
  w.buttons.forEach(b => (want[b.label] || []).forEach(n => exp.push(String(exp.length + 1).padStart(2, '0') + ' ' + n)));
  assert.deepStrictEqual(z.files.map(f => f.name), exp, 'the media in the email’s order, numbered across');
  assert.deepStrictEqual(z.files.filter(f => /Seniors|Banquet/.test(f.name)), [], 'no slideshow, no deck');
  assert.deepStrictEqual(z.skipped.map(s => [s.name, /link/.test(s.why) ? 'link' : s.why]), [['Canva', 'link']], 'a slideshow isn’t named: it stays on the game quietly');
  const one = C.boardZipList(w, w.buttons.find(x => x.label === 'Drumline').key);
  assert.deepStrictEqual(one.files.map(f => f.name), ['01 Drumline.png'], 'one button: numbered from 1');
  assert.strictEqual(C.boardZipName(ev), 'Display – Senior Night, ' + C.fmtDate('2026-10-30'));
  assert.strictEqual(C.boardZipName(ev, { label: 'Drum/line' }), 'Drum line – Senior Night, ' + C.fmtDate('2026-10-30'), 'no slashes in a file name');
});

T('R-94 part 2a bug-check: seconds refuse "-30" and "1e2"; file names never end in a dot or a space (Windows)', () => {
  assert.deepStrictEqual(['8', '8 s', '12 seconds', '7.5', 12, '-30', '1e2', '', '0', '601', '5 5'].map(C.boardSecs), [8, 8, 12, 8, 12, 0, 0, 0, 0, 0, 0]);
  const w = { buttons: [{ label: 'Senior night.', key: 'k', keys: ['k'], files: [{ name: 'b', key: 'f', row: { 'Drive ID': 'DRVxxxxxxxxxx' } }] }] };
  assert.strictEqual(C.boardZipList(w).files[0].name, '01 Senior night');
  assert.strictEqual(C.boardZipName({ name: '..' }, { label: '.' }), '. –');
});

T('R-94 part 2b: Fit keeps the whole picture with black sides, centred; Fill covers the board and cuts the edges evenly; no size is null', () => {
  assert.deepStrictEqual(C.boardFitRect(1080, 1920, 1920, 1080, 'fit'), { sx: 0, sy: 0, sw: 1080, sh: 1920, dx: 656, dy: 0, dw: 608, dh: 1080 }, 'a tall phone picture: black sides');
  assert.deepStrictEqual(C.boardFitRect(1600, 900, 1920, 1080), { sx: 0, sy: 0, sw: 1600, sh: 900, dx: 0, dy: 0, dw: 1920, dh: 1080 }, 'the same shape fills it exactly (Fit is the default)');
  assert.deepStrictEqual(C.boardFitRect(4000, 1000, 1920, 1080, 'fit'), { sx: 0, sy: 0, sw: 4000, sh: 1000, dx: 0, dy: 300, dw: 1920, dh: 480 }, 'a wide banner: bars above and below');
  const f = C.boardFitRect(1080, 1920, 1920, 1080, 'fill');
  assert.deepStrictEqual([f.dx, f.dy, f.dw, f.dh, f.sx, f.sw], [0, 0, 1920, 1080, 0, 1080], 'Fill: the whole board, the full width kept');
  assert.ok(Math.abs(f.sh - 607.5) < 1e-9 && Math.abs(f.sy - (1920 - 607.5) / 2) < 1e-9, 'the top and bottom cut evenly');
  assert.strictEqual(C.boardFitRect(0, 100, 1920, 1080), null);
  assert.strictEqual(C.boardFitRect(100, 100, 'x', 1080), null);
});

T('R-94 part 2b: the copy is named with the board’s size (never twice) and goes in “For the board”', () => {
  assert.strictEqual(C.boardFitName('Senior night 04.png', { w: 1920, h: 1080 }), 'Senior night 04 1920x1080');
  assert.strictEqual(C.boardFitName('Senior night 04 1920x1080', { w: 1280, h: 720 }), 'Senior night 04 1280x720', 'fitting again replaces the size');
  assert.strictEqual(C.boardFitName('a/b:c.JPEG', { w: 10, h: 10 }), 'a b c 10x10');
  assert.strictEqual(C.boardFitName('', null), 'Picture');
  assert.strictEqual(C.BOARD_FIT_FOLDER, 'For the board');
});

T('R-94 part 2b: Fit to the board… copies the pictures not already at the board’s size; videos, decks, links and other files are left out with why', () => {
  const db = work2a([['EF9818', 'Tall.jpg', 'Seniors', { 'Picture Info': info(1080, 1920, 'image/jpeg') }], ['EF9819', 'Odd.webp', 'Drumline', { 'Picture Info': info(1920, 1080, 'image/webp') }],
    ['EF9820', 'Notes', 'Notes', { 'Picture Info': '{"mime":"application/pdf"}' }], ['EF9821', 'New.png', 'New', { 'Picture Info': '' }]]);
  const { w } = wOf(db), by = l => w.buttons.find(x => x.label === l);
  const s = C.boardFitWants(w.board, by('Seniors'));
  assert.deepStrictEqual(s.size, { w: 1920, h: 1080 });
  assert.deepStrictEqual([s.files.map(f => f.key), s.ready, s.skipped], [['EF9818'], 3, []], 'only the tall one; the three already 1920 × 1080 stay');
  assert.deepStrictEqual(C.boardFitWants(w.board, by('Drumline')).files.map(f => f.key), ['EF9819'], 'a WebP at the right size still becomes a JPG');
  assert.deepStrictEqual(C.boardFitWants(w.board, by('New')).files.map(f => f.key), ['EF9821'], 'a size not read yet: copied (the page reads it)');
  const why = l => C.boardFitWants(w.board, by(l)).skipped.map(x => /video/.test(x.why) ? 'video' : /slide deck/.test(x.why) ? 'deck' : /link/.test(x.why) ? 'link' : /not a picture/.test(x.why) ? 'other' : x.why);
  assert.deepStrictEqual([why('Hype video'), why('Banquet'), why('Canva'), why('Notes')], [['video'], ['deck'], ['link'], ['other']]);
  assert.deepStrictEqual(C.boardFitWants(Object.assign({}, w.board, { size: null, row: {} }), by('Seniors')).files, [], 'a board with no size: nothing');
  assert.deepStrictEqual(C.boardFitWants(Object.assign({}, w.board, { kind: 'Playback machine' }), by('Seniors')).files, [], 'a playback machine: nothing');
});

T('R-94 part 2b: the row’s edit puts the copy on the button (its file, size as a JPG, not loaded) and leaves the button, order and Play as alone', () => {
  const f = C.boardFitFields({ id: 'FITCOPY00001', name: 'Senior night 04 1920x1080', url: 'https://drive.google.com/file/d/FITCOPY00001/view' }, { w: 1920, h: 1080 }, '2026-10-09T10:00:33');
  assert.deepStrictEqual(f, { 'Drive ID': 'FITCOPY00001', Link: 'https://drive.google.com/file/d/FITCOPY00001/view', 'Picture Info': '{"mime":"image/jpeg","w":1920,"h":1080}', 'Added At': '2026-10-09T10:00', 'On Board': false });
  ['Name', 'Button', 'Data', 'Event Key', 'File Key', 'Sort'].forEach(k => assert.ok(!(k in f), k + ' stays as it was'));
  assert.strictEqual(C.boardFitFields({ id: 'X', name: 'n', url: 'javascript:alert(1)' }, { w: 1, h: 1 }, '').Link, '', 'only a web link');
  const db = work2a([['EF9818', 'Tall.jpg', 'Tall', { 'Picture Info': info(1080, 1920, 'image/jpeg') }]]), r = db['Event Files'].find(x => x['File Key'] === 'EF9818');  // Q-070: a still (a slideshow isn't checked)
  assert.strictEqual(wOf(db).w.buttons.find(x => x.label === 'Tall').check.fix, 1, 'before: 1 to fix');
  Object.assign(r, C.boardFitFields({ id: 'FITCOPY00001', name: 'Tall 1920x1080', url: '' }, { w: 1920, h: 1080 }, NOW));
  assert.strictEqual(wOf(db).w.buttons.find(x => x.label === 'Tall').check.fix, 0, 'after: ready for the board');
});

T('R-94 part 2b: the progress window counts pictures for Fit to the board… (slides as before) and says each copy and the button', () => {
  assert.deepStrictEqual([C.slidesBarWords(3, 12, 'picture'), C.slidesBarWords(12, 12, 'picture'), C.slidesBarWords(3, 12), C.slidesBarWords(3, 12, 'odd')], ['Picture 4 of 12', '12 pictures done', 'Slide 4 of 12', 'Slide 4 of 12']);
  assert.strictEqual(C.slidesStepWords('fit', { i: 4, size: { w: 1920, h: 1080 } }), 'Copy of picture 4 at 1920 × 1080');
  assert.strictEqual(C.slidesStepWords('fitbutton', { label: 'Seniors', n: 3 }), 'The media “Seniors” plays the 3 copies; the originals didn’t change');
  assert.strictEqual(C.slidesStepWords('fitbutton', { label: 'Seniors', n: 1 }), 'The media “Seniors” plays the copy; the originals didn’t change');
});

T('R-94 part 2b bug-check: Fit to the board… keeps a slideshow’s play order and a button’s label (the Name stays); the zip names a copy .jpg by its real type', () => {
  const db = work2a([['EF9830', 'Photo.png', 'Pics', { 'Picture Info': info(1080, 1920) }], ['EF9831', 'Photo 2.png', 'Pics', { 'Picture Info': info(1080, 1920) }], ['EF9832', 'Lone.png', '', { 'Picture Info': info(1080, 1920) }]]);
  const before = wOf(db).w, order = w => w.buttons.find(x => x.label === 'Pics').files.map(f => f.key);
  const o0 = order(before), labels0 = before.buttons.map(b => b.label).sort();
  ['EF9830', 'EF9831', 'EF9832'].forEach((k, i) => Object.assign(db['Event Files'].find(r => r['File Key'] === k), C.boardFitFields({ id: 'FITCOPY0000' + i, url: '' }, { w: 1920, h: 1080 }, NOW)));
  const after = wOf(db).w;
  assert.deepStrictEqual(order(after), o0, 'Photo before Photo 2, as before');
  assert.deepStrictEqual(after.buttons.map(b => b.label).sort(), labels0, 'a button with no label keeps its name');
  assert.ok(C.boardZipList(after).files.filter(f => /Pics|Lone/.test(f.name)).every(f => /\.jpg$/.test(f.name)), 'the copies zip as .jpg');
});

T('R-94 part 3 (3498): boardLookRefuse lets only a recurring button’s picture or a sponsor’s ad go: never an event’s own pictures, a video, a deck, a link, or more than one', () => {
  const pic = (o) => Object.assign({ Name: 'Ad.jpg', 'Drive ID': 'DRV_ad_xxxxxxxxxx', 'Picture Info': info(1920, 1080, 'image/jpeg') }, o || {});
  assert.strictEqual(C.boardLookRefuse('season', [pic()], []), '');
  assert.strictEqual(C.boardLookRefuse('event', [pic({ 'Sponsor Key': 'SP1' })], ['SP1']), '', 'a sponsor’s ad');
  assert.match(C.boardLookRefuse('event', [pic()], ['SP1']), /an event’s own pictures can show students/, 'senior night: no sponsor');
  assert.match(C.boardLookRefuse('event', [pic({ 'Sponsor Key': 'SP9' })], ['SP1']), /an event’s own pictures/, 'a sponsor no longer on file');
  assert.match(C.boardLookRefuse('event', [pic({ 'Sponsor Key': 'SP1' }), pic()], ['SP1']), /an event’s own pictures/, 'one picture of the button isn’t the sponsor’s');
  assert.match(C.boardLookRefuse('event', [pic({ 'Sponsor Key': 'SP1' }), pic({ 'Sponsor Key': 'SP1' })], ['SP1']), /one picture at a time, and this media has 2/);
  assert.match(C.boardLookRefuse('season', [pic({ Name: 'Hype.mp4', 'Picture Info': info(1920, 1080, 'video/mp4') })], []), /doesn’t look at videos/);
  assert.match(C.boardLookRefuse('season', [pic({ Name: 'Hype.mov', 'Picture Info': '' })], []), /doesn’t look at videos/);
  assert.match(C.boardLookRefuse('season', [pic({ Name: 'Sponsors.pptx', 'Picture Info': '' })], []), /slide deck/);
  assert.match(C.boardLookRefuse('season', [pic({ 'Drive ID': '' })], []), /a link, not a file/);
  assert.match(C.boardLookRefuse('season', [pic({ 'Picture Info': info(1920, 1080, 'image/tiff') })], []), /isn’t a picture Claude can read/);
  assert.match(C.boardLookRefuse('season', [pic({ Name: 'Welcome', 'Picture Info': '' })], []), /doesn’t know yet that it’s a picture/);
  assert.strictEqual(C.boardLookRefuse('season', [pic({ Name: 'Welcome.png', 'Picture Info': '' })], []), '', 'a picture by its name before Drive says its size');
  assert.match(C.boardLookRefuse('other', [pic()], []), /Only a sponsor’s ad or recurring media/);
  assert.match(C.boardLookRefuse('season', [], []), /no picture/);
});
T('R-94 part 3 (3497): boardLookView keeps the four kinds, at most 8, says which kinds were clear, and Copy the notes’ text; the ask names the board’s size', () => {
  const v = C.boardLookView({ findings: [{ kind: 'small', words: ' “Open Saturdays” is about 18 pixels tall ', where: 'bottom' }, { kind: 'contrast', words: 'grey on light grey', where: '' }, { kind: 'colour', words: 'I like red', where: '' }, { kind: 'cut', words: '', where: 'x' }] }, 'Main Street Dental');
  assert.deepStrictEqual(v.items.map(i => [i.kind, i.label, i.words, i.where]), [['small', 'Small print', '“Open Saturdays” is about 18 pixels tall', 'bottom'], ['contrast', 'Low contrast', 'grey on light grey', '']]);
  assert.strictEqual(v.clear, 'Also checked: nothing cut off, no spelling mistakes.');
  assert.strictEqual(v.text, 'Claude’s look: Main Street Dental\n- Small print: “Open Saturdays” is about 18 pixels tall (bottom)\n- Low contrast: grey on light grey\nAlso checked: nothing cut off, no spelling mistakes.');
  assert.strictEqual(C.boardLookView({ findings: [] }, 'X').clear, 'Claude found nothing to fix: no small print, no low contrast, nothing cut off, no spelling mistakes.');
  assert.strictEqual(C.boardLookView({ findings: Array.from({ length: 12 }, () => ({ kind: 'spelling', words: 'w', where: '' })) }, 'X').items.length, 8);
  assert.strictEqual(C.boardLookView(null, 'X').items.length, 0);
  assert.strictEqual(C.boardLookView({ findings: [{ kind: 'small', words: '=HYPERLINK("x")', where: '' }] }, 'X').items[0].words, 'HYPERLINK("x")', 'no formula lead');
  assert.match(C.boardLookAsk('Dental', { w: 1920, h: 1080 }), /^The board is 1920 × 1080 pixels\. The button: Dental\./);
  assert.match(C.boardLookAsk('Dental', null), /unknown size/);
  assert.deepStrictEqual(C.BOARD_LOOK_SCHEMA.properties.findings.items.properties.kind.enum, ['small', 'contrast', 'cut', 'spelling']);
  assert.ok(C.BOARD_LOOK_RULES.length > 1500, 'rules long enough to cache');
});
T('R-94 part 3 (3497): Board pictures is a feature in Settings › AI (Haiku, low) with its own switch, on until you turn it off', () => {
  const f = C.AI_FEATURES.find(x => x[0] === 'boardLook');
  assert.ok(f && f[1] === 'Display pictures' && f[3] === 'claude-haiku-5-5' && f[4] === 'low', JSON.stringify(f));
  assert.strictEqual(C.aiOptions({}).boardLook, true);
  const off = C.aiSettingsValue({}, { boardLook: false });
  assert.strictEqual(C.aiOptions({ [C.AI_SET_KEY]: off }).boardLook, false);
  assert.strictEqual(C.aiOptions({ [C.AI_SET_KEY]: C.aiSettingsValue({ [C.AI_SET_KEY]: off }, { on: true }) }).boardLook, false, 'another change keeps it off');
  assert.strictEqual(C.aiOptions({ [C.AI_SET_KEY]: C.aiSettingsValue({ [C.AI_SET_KEY]: off }, { boardLook: true }) }).boardLook, true);
});
T('Q-001 (3604): dropSchoolBetter prefers a “Drop Off” name, never swaps between two of a kind', () => {
  const b = C.dropSchoolBetter;
  assert.deepStrictEqual([b('', 'WEHS Archive'), b('WEHS Archive', 'WEHS File Drop Off'), b('WEHS File Drop Off', 'WEHS Archive'), b('WEHS Archive', 'WEHS Old'),
    b('WEHS File Drop Off', 'WEHS Drop-off 2'), b('WHS stuff', 'WHS dropoff')], [true, true, false, false, false, true]);
});
