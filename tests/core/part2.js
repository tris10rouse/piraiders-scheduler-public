const S = require('./_shared.js');
const { C, NOW, T, assert, clone, demo } = S;

const A = 'https://script.google.com/macros/s/AKfycbMINEaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/exec';
const A2 = A.replace('/macros/s/', '/a/macros/school.example/s/');  // the same deployment in Google's other form
const B = 'https://script.google.com/macros/s/AKfycbOLDbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/exec';
const DEV = 'https://script.google.com/macros/s/AKfycbMINEaaaa/dev';

T('R-145 part 2: App URL Seen is "<link> <day>"; only a real /exec link is kept; emails use it when App URL is blank', () => {
  assert.equal(C.appUrlSeenValue(A + '?go=home', '2026-11-13'), A + ' 2026-11-13');
  assert.equal(C.appUrlSeenValue(DEV, '2026-11-13'), '', 'a /dev link is never kept');
  assert.equal(C.appUrlSeenValue('https://script.google.com/', '2026-11-13'), '', 'the bare site (what a browser often shows) is not a link');
  assert.deepEqual(C.appUrlSeen({ 'App URL Seen': A + ' 2026-11-13' }), { url: A, on: '2026-11-13' });
  assert.deepEqual(C.appUrlSeen({ 'App URL Seen': DEV + ' 2026-11-13' }), { url: '', on: '' });
  assert.deepEqual(C.emailAppLink({ 'App URL': '', 'App URL Seen': A + ' 2026-11-13' }), { url: A, from: 'seen', on: '2026-11-13' });
  assert.deepEqual(C.emailAppLink({ 'App URL': B, 'App URL Seen': A + ' 2026-11-13' }), { url: B, from: 'setting' }, 'App URL still wins');
  assert.ok(C.settingOwn('App URL Seen'), 'stays with this workbook: never in a settings file');
});

T('R-145 part 2: appLinkCheck: the line, the warning and Use this link (blank, not /exec, differs; the same app in another form is not "differs")', () => {
  let a = C.appLinkCheck({ 'App URL': A }, A2);
  assert.equal(a.from, 'setting'); assert.equal(a.text, 'from App URL'); assert.ok(!a.differs && !a.warn && !a.needs, 'the same deployment id in Google’s other form');
  a = C.appLinkCheck({ 'App URL': B }, A);
  assert.ok(a.differs && a.useOpen && a.needs && /isn’t the link this app is open at/.test(a.warn), 'App URL is another deployment');
  assert.equal(a.url, B, 'emails still use App URL until he changes it');
  a = C.appLinkCheck({ 'App URL': '' }, '');
  assert.ok(a.blank && !a.url && a.from === 'none' && !a.useOpen && a.needs && /no link/.test(a.warn), 'blank and nothing seen: Needs you');
  a = C.appLinkCheck({ 'App URL': '', 'App URL Seen': A + ' 2026-11-13' }, '');
  assert.ok(a.blank && a.url === A && a.from === 'seen' && a.useOpen && !a.needs, 'blank but seen: emails use it; the warning offers it');
  assert.equal(a.text, 'the link the app was last open at, Nov 13');
  a = C.appLinkCheck({ 'App URL': DEV }, A);
  assert.ok(!a.blank && a.useOpen && /isn’t a web app link/.test(a.warn), 'a /dev link in App URL');
  a = C.appLinkCheck({ 'App URL': B }, DEV);
  assert.ok(!a.differs && !a.warn, 'a /dev page never counts as the link the app is open at');
  a = C.appLinkCheck({ 'App URL': '', 'Email Alerts': 'FALSE', 'Weekly Email': 'FALSE', 'Run of Show Email': 'FALSE' }, '');
  assert.ok(a.warn && !a.needs, 'every email off: the warning stays in Settings, but Needs you doesn’t ask');
});

T('R-145 part 2: Needs you has one "Set the app’s link for emails" row only when emails have no link or App URL differs', () => {
  const rows = (settings, open) => {
    const db = clone(demo); db.Settings = (db.Settings || []).filter(r => !/^App URL/.test(r.Setting));
    Object.keys(settings).forEach(k => db.Settings.push({ Setting: k, Value: settings[k], Notes: '' }));
    return C.todoItems(C.buildModel(db, { now: NOW }), { openUrl: open }).filter(x => x.go === 'appurl');
  };
  const none = rows({}, '');
  assert.equal(none.length, 1); assert.equal(none[0].title, 'Set the app’s link for emails'); assert.equal(none[0].note, 'Emails have no link to open the app');
  assert.equal(rows({ 'App URL': A }, '').length, 0, 'App URL set, nothing seen');
  assert.equal(rows({ 'App URL': A }, A2).length, 0, 'App URL is the link the app is open at');
  assert.equal(rows({ 'App URL Seen': A + ' 2026-10-09' }, '').length, 0, 'blank, but the emails have the seen link');
  const d = rows({ 'App URL': B, 'App URL Seen': A + ' 2026-10-09' }, '');
  assert.equal(d.length, 1); assert.equal(d[0].note, 'App URL isn’t the link this app is open at');
  assert.notEqual(d[0].item, none[0].item, 'a new problem is a new row (a tick on the old one doesn’t hide it)');
});
