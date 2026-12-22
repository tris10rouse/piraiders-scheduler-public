const S = require('./_shared.js');
const { T, assert, C, live, clone } = S;

const FORM = { 'School Year': '2026-2027', 'Form Group': 'Hiring Application', 'Form ID': 'FORMAPP000001', 'Responder URL': 'https://docs.google.com/forms/d/e/abc/viewform', State: 'Linked' };
const SETS = { 'Hiring Flyer Picture': 'https://drive.google.com/file/d/PICTURE000001/view', 'Hiring Flyer Template': 'TEMPLATE00001', 'Hiring Hourly Pay': '14.25' };

T('R-140: flyerPlan says what is missing first (picture, then template, then the application form) and why', () => {
  const miss = (s, f) => { const p = C.flyerPlan(s, f, '2026-2027'); return [p.ok, p.missing, p.why]; };
  assert.deepStrictEqual(miss({}, [FORM]), [false, 'picture', 'Add your flyer picture in Settings › Hiring › Flyer first.']);
  assert.deepStrictEqual(miss({ 'Hiring Flyer Picture': SETS['Hiring Flyer Picture'] }, [FORM]).slice(0, 2), [false, 'template']);
  assert.deepStrictEqual(miss(SETS, []), [false, 'form', 'Build the application form first.']);
  assert.deepStrictEqual(miss(SETS, [Object.assign({}, FORM, { 'School Year': '2025-2026' })]).slice(0, 2), [false, 'form'], 'last year’s form is not this year’s');
  assert.deepStrictEqual(miss(SETS, [Object.assign({}, FORM, { 'Responder URL': '' })]).slice(0, 2), [false, 'form'], 'a form with no link to put in the QR code');
  assert.deepStrictEqual(miss(SETS, [FORM]), [true, '', '']);
  assert.strictEqual(C.flyerPlan({ 'Hiring Flyer Picture': 'not a link' }, [FORM], '2026-2027').missing, 'picture');
});

T('R-140: flyerPlan names the flyer for the hires’ year, puts it in PiRaiders › that year › Hiring, and the QR code opens the form’s own link', () => {
  const p = C.flyerPlan(SETS, [FORM], '2026-2027');
  assert.deepStrictEqual([p.name, p.forYear, p.folder, p.where, p.qrUrl, p.formId, p.picture, p.template],
    ['PiRaiders Hiring Flyer 27-28', '2027-2028', ['2027-2028', 'Hiring'], 'PiRaiders › 2027-2028 › Hiring', FORM['Responder URL'], 'FORMAPP000001', 'PICTURE000001', 'TEMPLATE00001']);
  assert.strictEqual(p.linkText, '', 'blank Link on the flyer: the server prints the form’s short link');
  assert.strictEqual(C.flyerPlan(Object.assign({}, SETS, { 'Hiring Flyer Link Text': '  tinyurl.com/PiRaider27 ' }), [FORM], '2026-2027').linkText, 'tinyurl.com/PiRaider27');
});

T('R-140: the pay on the flyer comes from Hourly pay: $14.25/hr, $15/hr for whole dollars, $14.25/hr when blank', () => {
  const pay = v => C.flyerPlan(Object.assign({}, SETS, { 'Hiring Hourly Pay': v }), [FORM], '2026-2027').pay;
  assert.deepStrictEqual([pay('14.25'), pay('15'), pay('14.5'), pay(''), pay('abc')], ['$14.25/hr', '$15/hr', '$14.50/hr', '$14.25/hr', '$14.25/hr']);
});

T('R-140: flyerPlan reads the year’s made mark and its three files, and nothing from another year', () => {
  const s = Object.assign({}, SETS, { 'Hiring Flyer Made: 2026-2027': '2027-01-10T09:00:00', 'Hiring Flyer Files: 2026-2027': JSON.stringify({ slides: 'S1', png: 'P1', pdf: 'D1' }), 'Hiring Flyer Files: 2025-2026': JSON.stringify({ slides: 'OLD' }) });
  const p = C.flyerPlan(s, [FORM], '2026-2027');
  assert.deepStrictEqual([p.made, p.files], ['2027-01-10T09:00:00', { slides: 'S1', png: 'P1', pdf: 'D1' }]);
  assert.strictEqual(C.flyerPlan(Object.assign({}, s, { 'Hiring Flyer Files: 2026-2027': 'not json' }), [FORM], '2026-2027').files, null);
});

T('R-140: the print sheet is four flyers in a 2 × 2 grid inside the page, the same shape as the flyer, with one cut line each way', () => {
  const W = 9144000, H = 5143500, g = C.flyerSheetBoxes(W, H, 182880);
  assert.strictEqual(g.boxes.length, 4);
  g.boxes.forEach(b => { assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, 'inside the page'); assert.ok(Math.abs(b.w / b.h - W / H) < 0.01, 'same shape'); });
  assert.ok(g.boxes[0].x + g.boxes[0].w < g.boxes[1].x && g.boxes[0].y + g.boxes[0].h < g.boxes[2].y, 'a gap for the cut');
  assert.deepStrictEqual(g.cuts, [{ x1: W / 2, y1: 0, x2: W / 2, y2: H }, { x1: 0, y1: Math.floor(H / 2), x2: W, y2: Math.floor(H / 2) }]);
});

T('R-140 (3340): the flyer step reads “Make this year’s flyer (link, QR code, pay)” and ticks itself once this year’s flyer is made', () => {
  const db = clone(live), year = C.settingsMap(db)['Active School Year'];
  const step = () => { const H = C.hiringModel(db, { now: '2026-10-09T10:00' }); return C.hiringChecklist(db, H, C.hiringFacts(db, H)).find(x => x.id === 'flyer'); };
  db['Hiring Checklist'] = (db['Hiring Checklist'] || []).filter(r => String(r.Auto || r['Task Key']) !== 'flyer');
  let s = step();
  assert.deepStrictEqual([s.task, s.done, s.auto], ['Make this year’s flyer (link, QR code, pay)', false, false]);
  db.Settings.push({ Setting: 'Hiring Flyer Made: ' + year, Value: '2026-10-09T09:00:00', Notes: '' });
  s = step();
  assert.deepStrictEqual([s.done, s.auto], [true, true]);
  const H = C.hiringModel(db, { now: '2026-10-09T10:00' }), st = C.hiringSteps(db, H, C.hiringFacts(db, H)).find(x => x.id === 'flyer');
  assert.match(st.autoText, /make this year’s flyer/);
});

T('R-140: the flyer’s picture, template, files, made mark and This year’s flyer (the app writes it) stay with this workbook (never in a settings file for another one)', () => {
  ['Hiring Flyer Picture', 'Hiring Flyer Template', 'Hiring Flyer Link', 'Hiring Flyer Made: 2026-2027', 'Hiring Flyer Files: 2026-2027'].forEach(k => assert.strictEqual(C.settingOwn(k), true, k));
  assert.strictEqual(C.settingOwn('Hiring Flyer Link Text'), false, 'your own short link travels like Hourly pay');
});
