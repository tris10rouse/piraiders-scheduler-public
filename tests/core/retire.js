const S = require('./_shared.js');
const { C, T, assert, deq2 } = S;

T('Q-046: dlRetirable: any Persistent Library folder but Retired; never Current year, Archives, AppData or the top; dlRetired is the reverse', () => {
  const yes = [['Persistent Library'], ['Persistent Library', 'Sponsors', 'Example Sponsor'], ['Persistent Library', 'Logos'], ['Persistent Library', 'Equipment', 'Inventory']];
  const no = [[], null, ['Current year', 'Stadium', 'Library', 'Promos'], ['Archives', '2025-2026'], ['AppData'], ['Persistent Library', 'Retired', '2026-2027'], ['Persistent Library', 'Retired'], ['2026-2027', 'Persistent Library']];
  deq2(yes.map(C.dlRetirable), [true, true, true, true]);
  deq2(no.map(C.dlRetirable), [false, false, false, false, false, false, false, false]);
  deq2([['Persistent Library', 'Retired', '2026-2027'], ['Persistent Library', 'Sponsors'], ['Current year', 'Retired']].map(C.dlRetired), [true, false, false]);
  deq2(C.dlHome('retired', { active: '2026-2027' }), ['Persistent Library', 'Retired', '2026-2027'], 'Retired › the active school year');
});

T('Q-046: sponsorRetireAsk: the sponsor’s other ad files, any year, one per Drive file, never the new one, a link, a Read or another sponsor’s; newest year first', () => {
  const row = (k, sp, id, name, year, extra) => Object.assign({ 'File Key': k, 'Sponsor Key': sp, 'Drive ID': id, Name: name, 'School Year': year, Kind: 'Media', 'Event Key': '' }, extra || {});
  const M = { db: { 'Event Files': [
    row('F1', 'SP1', 'OLDAD0000001', 'Fall ad', '2026-2027'),
    row('F2', 'SP1', 'OLDAD0000001', 'Fall ad', '2026-2027', { 'Event Key': 'E1' }),
    row('F3', 'SP1', 'LASTYEAR0001', 'Last year’s ad', '2025-2026'),
    row('F4', 'SP1', 'NEWAD0000001', 'Spring ad', '2026-2027'),
    row('F5', 'SP1', '', 'Web ad', '2026-2027', { Link: 'https://example.org/ad' }),
    row('F6', 'SP1', '', 'Example read', '2026-2027', { 'Plays As': 'Read' }),
    row('F7', 'SP2', 'OTHERSP00001', 'Another sponsor', '2026-2027'),
    row('F8', 'SP1', 'SCRIPT000001', 'A script', '2026-2027', { Kind: 'Script' })] } };
  deq2(C.sponsorRetireAsk(M, 'SP1', 'NEWAD0000001'), [{ id: 'OLDAD0000001', name: 'Fall ad', year: '2026-2027' }, { id: 'LASTYEAR0001', name: 'Last year’s ad', year: '2025-2026' }]);
  deq2(C.sponsorRetireAsk(M, 'SP2', 'OTHERSP00001'), [], 'its only file is the new one: nothing to ask');
  deq2(C.sponsorRetireAsk(M, '', 'X'), []);
  deq2(C.sponsorRetireAsk({}, 'SP1', 'X'), []);
});
