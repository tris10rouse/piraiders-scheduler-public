const S = require('./_shared.js');
const { C, T, assert, demo, clone } = S;
const NOW = '2026-10-09T10:00';
const base = () => {
  const db = clone(demo), y = '2026-2027', ev = (k, d, n, more) => Object.assign({ 'Event Key': k, 'School Year': y, 'Event Name': n, 'Event Type': 'Football', 'Event Date': d, 'Event Start': '19:00', Venue: 'Check Stadium', 'Home School': 'High' }, more);
  db.Events = [ev('E1', '2026-09-25', 'High vs Juniper'), ev('E2', '2026-10-16', 'High vs Marigold'), ev('E3', '2026-10-30', 'High vs Juniper B'), ev('E4', '2026-10-23', 'High vs Tamarack', { Cancelled: true })];
  db.Shifts = []; db.Assignments = []; db.Attendance = []; db.Availability = [];
  db.Schools = [{ 'School Key': 'SC1', School: 'Juniper', Mascot: 'Otters', Shorthand: 'JUN', 'Also Called': 'Juniper Hills', Active: true }, { 'School Key': 'SC2', School: 'North Juniper', Active: false }];
  db.Sponsors = [{ 'Sponsor Key': 'SP1', Name: 'Peña’s Tacos', Kind: 'Sponsor', Active: true }];
  db['Event Files'] = [
    { 'File Key': 'F1', 'School Year': y, 'Event Key': 'E1', Kind: 'Media', Name: 'halftime_show-v2.mp4', 'Drive ID': 'd1' },
    { 'File Key': 'F2', 'School Year': y, 'Event Key': 'E2', Kind: 'Media', Name: 'halftime_show-v2.mp4', 'Drive ID': 'd1' },
    { 'File Key': 'F3', 'School Year': '2025-2026', 'Event Key': 'OLD', Kind: 'Media', Name: 'halftime old.mp4', 'Drive ID': 'd2' },
    { 'File Key': 'F4', 'School Year': y, 'Event Key': 'E2', Kind: 'Rundown', Name: 'Rundown' }];
  db.Students[0] = Object.assign({}, db.Students[0], { 'Scheduling Name': 'Juni Example', 'District Student ID': '9988776', 'Student Email': 'someone@example.test', Phone: '2145550100' });
  return db;
};
const list = db => C.searchEntries(C.buildModel(db || base(), { year: '2026-2027', now: NOW }), null);
const got = (l, q, o) => C.searchFind(l, q, o).groups.map(g => [g.kind, g.items.map(x => x.key)]);

T('search: a name typed in part puts its best kind first, what is over after what is coming', () => {
  const l = list(), r = got(l, 'juniper');
  assert.deepEqual(r[0], ['school', ['SC1', 'SC2']], 'the whole name first, an inactive school after it');
  assert.deepEqual(r.find(g => g[0] === 'event')[1], ['E3', 'E1'], 'the coming game before the played one');
  assert.equal(got(l, 'juni ex')[0][0], 'student');
  assert.deepEqual(got(l, 'tamarack')[0], ['event', ['E4']], 'a cancelled game is still found');
});
T('search: every word must be there, in any order; accents, apostrophes and file name marks do not matter', () => {
  const l = list();
  assert.deepEqual(got(l, 'penas')[0], ['sponsor', ['SP1']]);
  assert.deepEqual(got(l, 'tacos peña')[0], ['sponsor', ['SP1']]);
  assert.deepEqual(got(l, 'show halftime')[0], ['file', ['key:F1']], 'one row for a file on two games, never an old year’s or a rundown');
  assert.deepEqual(got(l, 'halftime_show-v2.mp4')[0], ['file', ['key:F1']]);
  assert.deepEqual(got(l, 'halftime zebra'), []);
  assert.deepEqual(got(l, '  '), []);
});
T('search: a game is found by its date however it is typed', () => {
  const l = list();
  ['10/16', 'oct 16', 'october 16', 'friday oct 16'].forEach(q => assert.equal((got(l, q).find(g => g[0] === 'event') || [0, []])[1][0], 'E2', q));
});
T('search: an ID number, a phone number or an email finds nobody', () => {
  const l = list();
  ['9988776', '2145550100', 'someone'].forEach(q => assert.deepEqual(got(l, q), [], q));
  assert.ok(!/9988776|2145550100|someone@/.test(JSON.stringify(l)), 'nor is it in the list');
});
T('search: a long group is cut to a few, says how many there are, and can be shown whole', () => {
  const l = list(), few = C.searchFind(l, 'high', { per: 2 }).groups.find(g => g.kind === 'event');
  assert.deepEqual([few.items.length, few.n], [2, 4]);
  assert.equal(C.searchFind(l, 'high', { per: 2, all: 'event' }).groups.find(g => g.kind === 'event').items.length, 4);
});
T('search: settings, which come in late, go under what is already on screen', () => {
  const l = list().concat(C.searchItem({ kind: 'setting', key: 's', label: 'Marigold', sub: 'Settings' }));
  assert.deepEqual(got(l, 'marigold').map(g => g[0]), ['event', 'file', 'setting']);
});
T('search: a PDF the app made opens on its game, and a file whose game is gone is left out', () => {
  const db = base(), y = '2026-2027';
  db['Event Files'].push({ 'File Key': 'F5', 'School Year': y, 'Event Key': 'E2', Kind: 'Run of show', Name: 'Zephyr v1.pdf', 'Drive ID': 'd5', Notes: 'Made by the app from the run of show' },
    { 'File Key': 'F6', 'School Year': y, 'Event Key': 'GONE', Kind: 'Media', Name: 'Zephyr lost.mp4', 'Drive ID': 'd6' });
  const f = C.searchFind(list(db), 'zephyr').groups[0].items;
  assert.deepEqual(f.map(x => [x.key, x.on]), [['key:F5', 'E2']]);
});
