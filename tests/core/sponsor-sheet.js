/* The shared sponsor sheet: what the organizer types reaches the app, what changes in the app reaches the sheet, and nothing typed, deleted or linked
 * there can lose a sponsor, an ad or a file. Google is held in memory. Every name, address and file is made up. */
'use strict';
const { T, assert, C, clone } = require('./_shared.js'), { world, ME } = require('./_server.js');
const YEAR = '2026-2027', ORG = 'organizer@school.example.invalid', PEOPLE = { getEmail:() => ORG };
const SPON = (key, Name, o) => Object.assign({ 'Sponsor Key':key, Name, Kind:'Sponsor', School:'', Active:true, 'Event Types':'Football', 'Season From':'', 'Season To':'', When:'', 'Plays On':'Games I pick', Notes:'private words', 'Updated At':'' }, o);
const CON = (key, Name, Email, Sponsor, o) => Object.assign({ 'Contact Key':key, Name, Title:'Other', School:'', Email, 'Work Phone':'', 'Event Type':'', Events:'', Sponsor, Dates:false, Files:false, 'Check Each Year':false, 'Checked For':YEAR, Active:true, Source:'', Notes:'', 'Updated At':'' }, o);
const AD = (key, sp, name, driveId, o) => Object.assign({ 'File Key':key, 'School Year':YEAR, 'Event Key':'', Kind:'Media', Name:name, Link:'https://drive.google.com/file/d/' + driveId + '/view', 'Drive ID':driveId, 'Plays As':'Graphic', 'Sponsor Key':sp, 'Ad Key':key }, o);
function start(o = {}) {
  const w = world({ drive:true, seed:db => {
    const g = db.Events.find(e => e['Event Key'] === 'EV0015');
    [['EV0901', '2026-10-23'], ['EV0902', '2026-10-30'], ['EV0903', '2026-11-06']].forEach(([k, d], i) => db.Events.push(Object.assign({}, g, { 'Event Key':k, 'Event Date':d, 'Event Name':'Test Game ' + (i + 1) })));
    db.Events.push(Object.assign({}, g, { 'Event Key':'EV0904', 'Event Type':'Volleyball', 'Event Name':'Not football' }));
    db.Sponsors = [SPON('SN0001', 'Maple Dental'), SPON('SN0002', 'North Robotics Club', { Kind:'Organization' }), SPON('SN0003', 'Old Diner', { Active:false })];
    db.Contacts = (db.Contacts || []).concat(CON('CT0901', 'Mara Fake', 'mara@maple.example.invalid', 'Maple Dental', { 'Work Phone':'555-0100' }));
    db['Event Files'] = (db['Event Files'] || []).concat(AD('EF0901', 'SN0001', 'Smile', 'old-ad-file-000001', { Sponsor:'Maple Dental' }));
    if (o.more) o.more(db);
  } });
  // a property holds 9 KB, as Google's does
  w.gas.PropertiesService = (P => ({ getScriptProperties:() => { const p = P.getScriptProperties(), put = p.setProperty; p.setProperty = (k, v) => { if (Buffer.byteLength(String(v)) > 9216) throw new Error('Argument too large: value'); put(k, v); }; return p; } }))(w.gas.PropertiesService);
  w.triggers = []; /** Someone types while a run is between the app and the sheet. */
  w.during = fn => { const f = w.gas.sponsorSheetLists_; let once = true; w.gas.sponsorSheetLists_ = (...a) => { if (once) { once = false; fn(); } return f(...a); }; w.edited(); w.gas.sponsorSheetLists_ = f; w.edited(); };  // the edit's own trigger comes after
  const make = fn => { const t = { id:'t' + (++w.n), fn }, b = { timeBased:() => b, everyHours(n) { t.hours = n; return b; }, forSpreadsheet(id) { t.book = id; return b; }, onEdit() { t.edit = true; return b; }, create() { w.triggers.push(t); return { getUniqueId:() => t.id }; } }; return b; };
  w.gas.ScriptApp = { newTrigger:make, getProjectTriggers:() => w.triggers.map(t => ({ getHandlerFunction:() => t.fn, getUniqueId:() => t.id, t })), deleteTrigger(x) { w.triggers = w.triggers.filter(t => t !== x.t); } };
  w.call = d => w.gas.apiSponsorSheet({ do:d });
  w.tabOf = t => w.books[w.settings()['Sponsor Sheet ID']].getSheetByName(C.SPS_TABS[t]);
  const col = (t, f) => C.SPS_COLS[t].findIndex(c => c[0] === f) + 1;
  /** Each row of a tab as { row, <field>: text }, blank rows left out. */
  w.rows = t => w.tabOf(t).rows.slice(1).map((r, i) => Object.assign({ row:i + 2 }, Object.fromEntries(C.SPS_COLS[t].map((c, j) => [c[0], String(r[j] === undefined ? '' : r[j])])))).filter(r => Object.keys(r).some(k => k !== 'row' && r[k]));
  w.of = (t, q) => w.rows(t).find(r => Object.keys(q).every(k => r[k].includes(q[k])));
  w.type = (t, row, vals) => Object.entries(vals).forEach(([f, v]) => w.tabOf(t).put(row, col(t, f), v, true));
  w.add = (t, vals) => { const row = w.tabOf(t).getLastRow() + 1; w.type(t, row, vals); return row; };
  w.wipe = (t, row) => { w.tabOf(t).rows[row - 1] = []; };
  w.edited = () => w.gas.timedRun_({ triggerUid:w.triggers.find(t => t.edit).id, range:{} });
  w.hourly = () => w.gas.timedRun_({ triggerUid:w.triggers.find(t => t.hours).id });
  w.last = () => JSON.parse(w.props.PR_SPS_LAST);
  w.model = () => C.buildModel(w.gas.dbReadAll_(), { year:YEAR, now:w.now.slice(0, 16) });
  w.on = sp => [...new Set((C.sponsorAdIndex(w.model())[sp] || []).flatMap(a => a.events.map(e => e.key)))].sort();
  w.game = k => C.sponsorSheetGames(w.model()).find(g => g.key === k).label;
  w.rev = () => w.settings()['Data Revision'];
  /** Another run finds nothing to do on either side. */
  w.still = () => { const a = [w.rev(), JSON.stringify(w.tabOf('sponsors').rows), JSON.stringify(w.tabOf('games').rows)]; w.edited(); w.hourly(); assert.deepEqual([w.rev(), JSON.stringify(w.tabOf('sponsors').rows), JSON.stringify(w.tabOf('games').rows)], a, 'a second run changes nothing'); assert.equal(w.last().ok, true, w.last().message); };
  if (!o.off) w.call('make');
  return w;
}
const link = x => 'https://drive.google.com/' + (x.kind === 'folder' ? 'drive/folders/' + x.id : 'file/d/' + x.id + '/view');

T('sponsor sheet: nothing exists or runs until the sheet is made', () => {
  const w = start({ off:true }), before = w.tree();
  assert.equal(w.gas.apiSponsorSheet({ do:'saved' }).last, null); assert.equal(w.call('state').sheet.on, false); w.gas.sponsorSheetTimed_({ range:{} });
  assert.deepEqual(w.tree(), before); assert.equal(w.triggers.length, 0);
});
T('sponsor sheet: making it lists every sponsor with contacts and media, only football games, and nothing private', () => {
  const w = start({ more:db => { db.Contacts.push(CON('CT0902', db.Students[0]['First Name'] + ' ' + db.Students[0]['Last Name'], '', 'Maple Dental')); } }), m = w.of('sponsors', { name:'Maple' });
  assert.deepEqual(w.rows('sponsors').map(r => [r.name, r.kind, r.active]), [['Maple Dental', 'Sponsored', 'Yes'], ['North Robotics Club', 'In district', 'Yes'], ['Old Diner', 'Sponsored', 'No']]);
  assert.deepEqual([m.n1, m.e1, m.p1, m.n2, m.media, m.years], ['Mara Fake', 'mara@maple.example.invalid', '555-0100', '', 'Smile (graphic)', YEAR]);
  assert.deepEqual(Object.values(w.tabOf('sponsors').rich), [[['Smile', 'https://drive.google.com/file/d/old-ad-file-000001/view']]]);
  assert.ok(!JSON.stringify(w.tabOf('sponsors').rows).includes('private words'));
  const games = w.tabOf('lists').rows.map(r => r[0]).join('\n'); assert.match(games, /Test Game 1/); assert.doesNotMatch(games, /Not football/);
  assert.deepEqual(w.triggers.map(t => [t.fn, !!t.edit, t.hours || 0]), [['timedRun_', true, 0], ['timedRun_', false, 1]]);
  const g = w.tabOf('sponsors').guard; assert.deepEqual(g.people, [ME]); assert.equal(g.domain, false); assert.ok(g.open.every(r => r.r === 2 && r.c <= 10), 'headings and the app’s columns are locked');
  assert.deepEqual([w.tabOf('lists').guard.open, w.tabOf('lists').guard.people], [[], [ME]]);
  w.still(); assert.equal(w.triggers.length, 2);
});
T('sponsor sheet: a new row becomes a sponsor with its contacts once it has a type, and one row at a time', () => {
  const w = start(), row = w.add('sponsors', { name:'Birch Books', n2:'Bo Fake', e2:'BO@birch.example.invalid' }); w.edited();
  assert.match(w.of('sponsors', { name:'Birch' }).note, /Choose a type/); assert.equal(w.read('Sponsors').length, 3);
  w.type('sponsors', row, { kind:'Sponsored' }); w.edited();
  const s = w.read('Sponsors').find(r => r.Name === 'Birch Books'), r = w.of('sponsors', { name:'Birch' });
  assert.deepEqual([s.Kind, s.Active, s['Plays On'], r.row, r.id, r.active], ['Sponsor', true, 'Games I pick', row, s['Sponsor Key'], 'Yes']);
  assert.deepEqual(w.read('Contacts').filter(c => c.Sponsor === 'Birch Books').map(c => [c.Name, c.Email]), [['Bo Fake', 'bo@birch.example.invalid']]);
  assert.deepEqual([r.n1, r.n2], ['', 'Bo Fake'], 'the contact stays where it was typed'); w.still();
  assert.ok(w.read('Change Log').some(l => l.User === 'Sponsor sheet'));
});
T('sponsor sheet: a change on one side goes to the other, and a change on both keeps the app’s and says so', () => {
  const w = start(), r = w.of('sponsors', { name:'Maple' });
  w.type('sponsors', r.row, { p1:'555-0199', name:'Maple Family Dental' }); w.edited();
  assert.equal(w.row('Contacts', 'CT0901')['Work Phone'], '555-0199'); assert.equal(w.row('Contacts', 'CT0901').Sponsor, 'Maple Family Dental'); assert.equal(w.row('Event Files', 'EF0901').Sponsor, 'Maple Family Dental');
  w.save(w.edit('Contacts', 'CT0901', { Email:'new@maple.example.invalid' })); w.gas.apiSponsorSheet({ do:'saved' });
  assert.equal(w.of('sponsors', { name:'Maple' }).e1, 'new@maple.example.invalid'); w.still();
  w.save(w.edit('Contacts', 'CT0901', { 'Work Phone':'555-0111' })); w.type('sponsors', r.row, { p1:'555-0222' }); w.edited();
  assert.equal(w.row('Contacts', 'CT0901')['Work Phone'], '555-0111'); const now = w.of('sponsors', { name:'Maple' }); assert.equal(now.p1, '555-0111'); assert.match(now.note, /something different for the contact’s phone/); w.still();
  w.type('sponsors', r.row, { p1:'555-0333' }); w.edited(); assert.equal(w.row('Contacts', 'CT0901')['Work Phone'], '555-0333'); assert.doesNotMatch(w.of('sponsors', { name:'Maple' }).note, /different/);
});
T('sponsor sheet: a deleted row or tab never deletes a sponsor or takes ads off games', () => {
  const w = start(); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901']);
  w.wipe('sponsors', w.of('sponsors', { name:'Maple' }).row); w.wipe('games', w.of('games', { sponsor:'Maple' }).row); w.edited();
  assert.equal(w.read('Sponsors').length, 3); assert.deepEqual(w.on('SN0001'), ['EV0901']);
  assert.match(w.of('sponsors', { name:'Maple' }).note, /put it back/); assert.equal(w.of('sponsors', { name:'Maple' }).e1, 'mara@maple.example.invalid'); assert.match(w.of('games', { sponsor:'Maple' }).note, /put it back/); w.still();
  const data = () => clone([w.read('Sponsors'), w.read('Contacts'), w.read('Event Files')]), before = data(), book = w.books[w.settings()['Sponsor Sheet ID']];
  const tab = w.tabOf('games'); book.sheets = book.sheets.filter(s => s !== tab); w.edited(); assert.equal(w.last().ok, false); assert.match(w.last().message, /Games tab is missing/);
  book.sheets.push(tab); tab.rows[0][1] = 'Oops'; w.edited(); assert.match(w.last().message, /Football game/); assert.deepEqual(data(), before);
  w.items[book.id].trashed = true; w.edited(); assert.match(w.last().message, /trash/); assert.equal(w.call('state').sheet.gone, true); assert.deepEqual(data(), before);
});
T('sponsor sheet: the organizer’s Yes, No and a changed game follow into the app, and the app’s follow onto the sheet', () => {
  const w = start(), row = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.deepEqual([w.of('games', {}).plays, w.of('games', {}).note], ['Yes', 'On this game.']); w.still();
  w.type('games', row, { game:w.game('EV0902') }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0902']); assert.equal(w.rows('games').length, 1); w.still();
  w.type('games', row, { plays:'No' }); w.edited(); assert.deepEqual(w.on('SN0001'), []); w.still();
  w.type('games', row, { plays:'Yes' }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0902']);
  let M = w.model(), o = C.adSetGames(M, C.sponsorAdIndex(M).SN0001[0], ['EV0903'], (n => () => 'EF77' + (10 + n++))(0), M.now); w.save(...w.gas.sponsorSheetFileChanges_(M, o)); w.gas.apiSponsorSheet({ do:'saved' });
  assert.deepEqual(w.rows('games').map(r => [r.game, r.plays]), [[w.game('EV0902'), 'No'], [w.game('EV0903'), 'Yes']]); w.still();
});
T('sponsor sheet: a game that is over or today, a cancelled one, and a mistyped or repeated row change nothing', () => {
  const w = start({ more:db => { db.Events.find(e => e['Event Key'] === 'EV0903').Cancelled = true; } });
  w.add('games', { sponsor:'Maple Dental', game:w.game('EV0014') }); w.add('games', { sponsor:'Nobody', game:w.game('EV0901') }); w.add('games', { sponsor:'Maple Dental', game:'some game' }); w.add('games', { game:w.game('EV0901') });
  w.add('games', { sponsor:'Maple Dental', game:w.game('EV0903') }); w.edited(); assert.deepEqual(w.on('SN0001'), []);
  assert.deepEqual(w.rows('games').map(r => r.note.slice(0, 26)), ['That game is today or over,', 'That name isn’t on the Spon', 'Choose a football game from', 'Choose a sponsor.', 'That game is cancelled.'].map(x => x.slice(0, 26))); w.still();
  w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.add('games', { sponsor:'maple dental', game:w.game('EV0901'), plays:'No' }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.match(w.rows('games').pop().note, /Same as another row/); w.still();
});
T('sponsor sheet: a sponsor marked No keeps its ads, and both sides hear about the games left', () => {
  const w = start(); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  w.type('sponsors', w.of('sponsors', { name:'Maple' }).row, { active:'No' }); w.edited();
  assert.equal(w.row('Sponsors', 'SN0001').Active, false); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.match(w.of('sponsors', { name:'Maple' }).note, /Still on 1 game to come/); assert.match(w.last().look.join(), /Maple Dental/);
  w.add('games', { sponsor:'Maple Dental', game:w.game('EV0902') }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.match(w.of('games', { game:'Test Game 2' }).note, /Choose Yes/);
  w.type('sponsors', w.of('sponsors', { name:'Maple' }).row, { active:'Yes' }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901', 'EV0902']); w.still();
});
T('sponsor sheet: a student, a bad email, a second row of a sponsor and a formula are refused or made harmless', () => {
  const w = start(), st = w.read('Students')[0], full = st['First Name'] + ' ' + st['Last Name'], n = w.read('Contacts').length;
  const a = w.add('sponsors', { name:'Cedar Cafe', kind:'Sponsored', n1:full }), b = w.add('sponsors', { name:'Dogwood', kind:'Sponsored', e1:'not an email' }), c = w.add('sponsors', { name:'maple dental', kind:'Sponsored' }), d = w.add('sponsors', { name:'=HYPERLINK("x")', kind:'Sponsored' });
  w.type('sponsors', w.of('sponsors', { name:'Robotics' }).row, { n1:full, p1:'555-0123' }); w.edited();
  const at = r => w.rows('sponsors').find(x => x.row === r); assert.equal(at(a).note, 'In the app. No media for this year yet.', 'the sheet doesn’t say who is a student'); assert.match(w.last().look.join(), /Cedar Cafe: .*matches a student/); assert.match(at(b).note, /email/); assert.match(at(c).note, /Already on this list/);
  assert.equal(w.read('Contacts').length, n); assert.match(w.last().look.join(), /Robotics Club: .*matches a student/); assert.doesNotMatch(w.of('sponsors', { name:'Robotics' }).note, /match|student/);
  assert.equal(w.row('Sponsors', at(d).id).Name, 'HYPERLINK("x")'); assert.ok(!JSON.stringify(w.tabOf('sponsors').rows).includes('formula')); w.still();
});
T('sponsor sheet: a Drive chip counts as its link', () => {
  const w = start(), f = w.file('Chip.png', w.root, { owner:ORG, mime:'image/png', text:'chip' }), row = w.of('sponsors', { name:'Robotics' }).row; w.type('sponsors', row, { link:'Chip.png' });
  w.gas.Sheets.Spreadsheets.get = () => ({ sheets:[{ data:[{ rowData:Array.from({ length:row - 1 }, (_, i) => i === row - 2 ? { values:[{ chipRuns:[{ chip:{ richLinkProperties:{ uri:link(f) } } }] }] } : {}) }] }] });
  w.edited(); assert.equal(C.sponsorAdIndex(w.model()).SN0002.length, 1); assert.doesNotMatch(w.of('sponsors', { name:'Robotics' }).note, /isn’t a Google Drive/); w.still();
});
T('sponsor sheet: a removed contact is kept but off the list, and a sponsor deleted in the app leaves the sheet', () => {
  const w = start({ more:db => db.Contacts.push(CON('CT0902', 'Nia Fake', 'nia@maple.example.invalid', 'Maple Dental'), CON('CT0903', 'Zed Fake', 'zed@maple.example.invalid', 'Maple Dental')) }), r = w.of('sponsors', { name:'Maple' });
  w.type('sponsors', r.row, { n1:'', e1:'', p1:'' }); w.edited(); assert.equal(w.row('Contacts', 'CT0901').Active, false); assert.equal(w.row('Contacts', 'CT0902').Active, true); assert.equal(w.row('Contacts', 'CT0903').Active, true);
  w.edited(); assert.equal(w.of('sponsors', { name:'Maple' }).n1, 'Zed Fake', 'the third one moves up'); w.still();
  w.save({ table:'Sponsors', key:'SN0003', before:w.row('Sponsors', 'SN0003'), after:null }); w.gas.apiSponsorSheet({ do:'saved' }); assert.equal(w.of('sponsors', { name:'Diner' }), undefined); assert.equal(w.read('Sponsors').length, 2); w.still();
});
T('sponsor sheet: linked media is copied once into the app’s folder, the original is never touched, and the picked game follows', () => {
  const w = start(), shop = w.folder('Shop files', w.root, { owner:ORG }); w.folder('PiRaiders');
  const pic = w.file('Fall ad.png', shop, { owner:ORG, mime:'image/png', text:'picture one' }), clip = w.file('Clip.mp4', shop, { owner:ORG, mime:'video/mp4', text:'clip' }); w.file('Invoice.xlsx', shop, { owner:ORG, mime:'application/vnd.ms-excel', text:'x' });
  const old = JSON.stringify([w.where(pic), pic.name, w.where(clip), clip.name]), row = w.add('sponsors', { name:'Elm Tires', kind:'Sponsored', link:link(pic) }); w.add('games', { sponsor:'Elm Tires', game:w.game('EV0901') }); w.edited();
  const s = () => w.read('Sponsors').find(r => r.Name === 'Elm Tires')['Sponsor Key'], ads = () => C.sponsorAdIndex(w.model())[s()] || [];
  assert.deepEqual(ads().map(a => [a.name, a.playsAs]), [['Elm Tires - Fall ad', 'Graphic']]); assert.notEqual(ads()[0].driveId, pic.id); assert.equal(w.items[ads()[0].driveId].text, 'picture one'); assert.deepEqual(w.on(s()), ['EV0901']); w.still();
  w.type('sponsors', row, { link:link(shop) }); w.edited(); assert.equal(ads().length, 2, 'the picture is not copied again'); assert.match(w.rows('sponsors').find(r => r.row === row).note, /isn’t a picture, video or PDF/); assert.match(w.rows('sponsors').find(r => r.row === row).note, /not on the games already picked/);
  assert.equal(JSON.stringify([w.where(pic), pic.name, w.where(clip), clip.name]), old); w.still();
  const gone = w.read('Event Files').filter(r => r['Drive ID'] === ads().find(a => a.playsAs === 'Video').driveId); w.save(...gone.map(r => ({ table:'Event Files', key:r['File Key'], before:r, after:null }))); w.edited(); w.hourly(); assert.equal(ads().length, 1, 'one you removed stays off');
  w.file('Winter.png', shop, { owner:ORG, mime:'image/png', text:'picture two' }); w.edited(); assert.equal(ads().length, 1); w.hourly(); assert.equal(ads().length, 2, 'the hourly run finds a new file in the folder');
});
T('sponsor sheet: a game picked before the media waits for it', () => {
  const w = start(); w.add('games', { sponsor:'North Robotics Club', game:w.game('EV0901') }); w.edited(); assert.match(w.of('games', {}).note, /Waiting for their media/); w.still();
  const f = w.file('Robot.png', w.root, { owner:ORG, mime:'image/png', text:'robot' }); w.type('sponsors', w.of('sponsors', { name:'Robotics' }).row, { link:link(f) }); w.edited(); assert.deepEqual(w.on('SN0002'), ['EV0901']); assert.equal(w.of('games', {}).note, 'On this game.'); w.still();
});
T('sponsor sheet: a link to the app’s own files, to your private file, to nothing or to another site copies nothing', () => {
  const w = start(), row = w.of('sponsors', { name:'Maple' }).row, n = () => w.read('Event Files').length, was = n(), up = w.folder('PiRaiders Backups'), files = Object.values(w.items).length; w.items[w.settings()['Sponsor Sheet ID']].viewers = [ORG];
  const theirs = w.file('Someone medical.pdf', w.root, { owner:'third@else.example.invalid', mime:'application/pdf', text:'m' }), school = w.file('Pay.pdf', w.root, { mime:'application/pdf', text:'p', access:'DOMAIN' }), den = w.folder('Den', w.root, { owner:'third@else.example.invalid' }); w.file('In den.png', den, { owner:'third@else.example.invalid', mime:'image/png', text:'d' });
  const mine = w.file('My taxes.pdf', w.root, { mime:'application/pdf', text:'secret' }), app = w.file('backup.pdf', up, { owner:ORG, mime:'application/pdf', text:'b' });
  for (const [u, why] of [[link(mine), /can’t use that link/], [link(theirs), /can’t use/], [link(school), /can’t use/], [link(den), /can’t use/], [link(app), /app’s own files/], [link(up), /can’t use|own files/], ['https://drive.google.com/file/d/aaaaaaaaaaaaaaaaaaaa/view', /can’t use/], ['https://example.invalid/pic.png', /isn’t a Google Drive link/], ['ask Mara', /isn’t a Google Drive link/]]) {
    w.type('sponsors', row, { link:u }); w.edited(); const note = w.of('sponsors', { name:'Maple' }).note; assert.match(note, why, u); assert.doesNotMatch(note, /taxes|medical|Pay/);
  }
  assert.equal(n(), was); assert.equal(Object.values(w.items).length, files + 6);
  mine.viewers = [ORG]; w.type('sponsors', row, { link:'' }); w.edited(); w.type('sponsors', row, { link:link(mine) }); w.edited(); assert.equal(n(), was + 1, 'yours, once you share it with them');
});
T('sponsor sheet: a run cut short after a copy finishes later without a second copy, and a failed copy is tried again', () => {
  const w = start(), f = w.file('Ad.png', w.root, { owner:ORG, mime:'image/png', text:'pic' }), copies = () => Object.values(w.items).filter(x => x.text === 'pic').length, save = w.gas.sponsorSheetSave_;
  w.type('sponsors', w.of('sponsors', { name:'Robotics' }).row, { link:link(f) }); w.failCopy = () => { throw new Error('Service error: Drive'); }; w.edited(); assert.equal(copies(), 1); assert.match(w.of('sponsors', { name:'Robotics' }).note, /tries again/);
  w.failCopy = null; w.gas.sponsorSheetSave_ = () => { throw new Error('cut short'); }; w.hourly(); assert.equal(copies(), 2); assert.equal(w.last().ok, false);
  w.gas.sponsorSheetSave_ = save; w.hourly(); assert.equal(copies(), 2); assert.equal(C.sponsorAdIndex(w.model()).SN0002.length, 1); w.still();
});
T('sponsor sheet: a cell typed while the app is working is never written over', () => {
  const w = start(), r = w.of('sponsors', { name:'Maple' }), lists = w.gas.sponsorSheetLists_; let once = true;
  w.save(w.edit('Contacts', 'CT0901', { 'Work Phone':'555-0777' }));
  w.gas.sponsorSheetLists_ = (...a) => { if (once) { once = false; w.type('sponsors', r.row, { n2:'Typed Now' }); } return lists(...a); }; w.gas.apiSponsorSheet({ do:'saved' });
  const now = w.of('sponsors', { name:'Maple' }); assert.deepEqual([now.n2, now.p1], ['Typed Now', '555-0777']); assert.ok(w.read('Contacts').some(c => c.Name === 'Typed Now')); w.still();
});
T('sponsor sheet: a correction typed while the app is working wins over what was typed first', () => {
  const w = start(), m = w.of('sponsors', { name:'Maple' }).row; w.type('sponsors', m, { p1:'555-01' }); w.during(() => w.type('sponsors', m, { p1:'555-0199' })); assert.equal(w.row('Contacts', 'CT0901')['Work Phone'], '555-0199'); assert.doesNotMatch(w.of('sponsors', { name:'Maple' }).note, /different/); w.still();
  let g = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.during(() => w.type('games', g, { plays:'No' })); assert.deepEqual(w.on('SN0001'), []); w.still();
  g = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0902') }); w.during(() => w.type('games', g, { game:w.game('EV0903') })); assert.deepEqual(w.on('SN0001'), ['EV0903']); w.still();
  const b = w.add('sponsors', { name:'Birch Book', kind:'Sponsored', n1:'Bo Fake' }), n = w.read('Sponsors').length; w.during(() => w.type('sponsors', b, { name:'Birch Books' }));
  assert.deepEqual(w.read('Sponsors').slice(n).map(r => r.Name), ['Birch Books']); assert.equal(w.rows('sponsors').filter(r => /Birch/.test(r.name)).length, 1); assert.equal(w.read('Contacts').filter(c => c.Name === 'Bo Fake').length, 1); w.still();
});
T('sponsor sheet: a sponsor deleted in the app stays deleted, even when its row is edited at that moment', () => {
  const w = start(), r = w.of('sponsors', { name:'Diner' }).row; w.save({ table:'Sponsors', key:'SN0003', before:w.row('Sponsors', 'SN0003'), after:null }); w.during(() => w.type('sponsors', r, { p1:'555-0101' }));
  assert.equal(w.read('Sponsors').length, 2); assert.equal(w.of('sponsors', { name:'Diner' }), undefined); w.still();
});
T('sponsor sheet: new dates and names in the app never move a pick to another game or sponsor', () => {
  const w = start(); w.save(w.edit('Events', 'EV0901', { 'Event Name':'JV' }), w.edit('Events', 'EV0902', { 'Event Name':'JV' })); w.gas.apiSponsorSheet({ do:'saved' }); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  w.save(w.edit('Events', 'EV0901', { 'Event Date':'2026-11-20' }), w.edit('Events', 'EV0902', { 'Event Date':'2026-10-23' })); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.equal(w.rows('games')[0].game, w.game('EV0901')); w.still();
  w.save(w.edit('Sponsors', 'SN0001', { Name:'Maple Two' }), w.edit('Sponsors', 'SN0003', { Name:'Maple Dental' })); w.edited(); assert.deepEqual([w.on('SN0001'), w.on('SN0003')], [['EV0901'], []]); assert.equal(w.rows('games')[0].sponsor, 'Maple Two'); w.still();
});
T('sponsor sheet: contacts moved, swapped or typed again keep their own record', () => {
  const w = start({ more:db => { db.Contacts.find(c => c['Contact Key'] === 'CT0901').Notes = 'about Mara'; db.Contacts.push(CON('CT0902', 'Nia Fake', 'nia@maple.example.invalid', 'Maple Dental')); } }), row = w.of('sponsors', { name:'Maple' }).row, n = w.read('Contacts').length;
  const A = { n1:'Mara Fake', e1:'mara@maple.example.invalid', p1:'555-0100' }, B = { n1:'Nia Fake', e1:'nia@maple.example.invalid', p1:'' }, two = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k[0] + 2, v])), none = { n1:'', e1:'', p1:'' };
  const own = () => { assert.equal(w.read('Contacts').length, n); assert.deepEqual([w.row('Contacts', 'CT0901').Name, w.row('Contacts', 'CT0901').Notes, w.row('Contacts', 'CT0902').Name], ['Mara Fake', 'about Mara', 'Nia Fake']); };
  w.type('sponsors', row, { ...B, ...two(A) }); w.edited(); own(); w.still();
  w.type('sponsors', row, { ...none, ...two({ ...A, p1:'555-0177' }) }); w.edited(); own(); assert.deepEqual([w.row('Contacts', 'CT0901').Active, w.row('Contacts', 'CT0902').Active, w.row('Contacts', 'CT0901')['Work Phone']], [true, false, '555-0177']); w.still();
  w.type('sponsors', row, two(none)); w.edited(); assert.equal(w.row('Contacts', 'CT0901').Active, false); w.type('sponsors', row, A); w.edited(); own(); assert.equal(w.row('Contacts', 'CT0901').Active, true); w.still();
});
T('sponsor sheet: a new main contact with the old one moved down, and a move made in two steps, lose nobody', () => {
  const w = start(), row = w.of('sponsors', { name:'Maple' }).row, n = w.read('Contacts').length, two = { n2:'Mara Fake', e2:'mara@maple.example.invalid', p2:'555-0100' };
  w.type('sponsors', row, two); w.edited(); assert.equal(w.read('Contacts').length, n); assert.match(w.of('sponsors', { name:'Maple' }).note, /listed twice/); w.still();
  w.type('sponsors', row, { n1:'', e1:'', p1:'' }); w.edited(); assert.equal(w.read('Contacts').length, n); assert.equal(w.row('Contacts', 'CT0901').Active, true); assert.equal(w.of('sponsors', { name:'Maple' }).n2, 'Mara Fake'); w.still();
  const x = start(), m = x.of('sponsors', { name:'Maple' }).row; x.type('sponsors', m, { n1:'Zoe Fake', e1:'zoe@maple.example.invalid', p1:'555-0155', ...two }); x.edited();
  assert.deepEqual(x.read('Contacts').filter(c => c.Sponsor === 'Maple Dental').map(c => [c.Name, c['Work Phone'], c.Active]), [['Mara Fake', '555-0100', true], ['Zoe Fake', '555-0155', true]]); assert.equal(x.of('sponsors', { name:'Maple' }).n1, 'Zoe Fake'); x.still();
});
T('sponsor sheet: a copied row can become a new sponsor, and a row put in above during a run takes over nobody’s', () => {
  const w = start(), src = w.tabOf('sponsors').rows[w.of('sponsors', { name:'Maple' }).row - 1]; w.tabOf('sponsors').rows.push(src.slice()); const at = w.tabOf('sponsors').rows.length;
  w.type('sponsors', at, { name:'Brand New Co', n1:'Kit Fake', e1:'', p1:'' }); w.edited(); const k = w.of('sponsors', { name:'Brand New' }).id; assert.ok(k && k !== 'SN0001'); assert.equal(w.row('Sponsors', 'SN0001').Name, 'Maple Dental'); w.still();
  const b = w.add('sponsors', { name:'Birch Books', kind:'Sponsored' }); w.during(() => { w.tabOf('sponsors').rows.splice(b - 1, 0, []); w.type('sponsors', b, { name:'Elm Co', kind:'Sponsored' }); w.type('sponsors', b + 1, { name:'Birch Bookstore' }); });
  assert.equal(w.read('Sponsors').filter(s => /Elm/.test(s.Name)).length, 1); assert.ok(w.read('Sponsors').some(s => /^Birch/.test(s.Name))); w.still();
  const g = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.during(() => { w.tabOf('games').rows.splice(g - 1, 0, []); w.type('games', g, { game:w.game('EV0902') }); }); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.match(w.of('games', { game:'Test Game 2' }).note, /Choose a sponsor/); w.still();
});
T('sponsor sheet: something unknown typed over a pick is left as typed, says so and changes no game', () => {
  const w = start(), g = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited(); w.type('games', g, { sponsor:'Mapel' }); w.edited();
  assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.equal(w.rows('games').length, 1); assert.equal(w.rows('games')[0].sponsor, 'Mapel'); assert.match(w.rows('games')[0].note, /isn’t on the Sponsors tab.*still Maple Dental/); w.still();
  w.type('games', g, { sponsor:'Maple Dental' }); w.edited(); assert.equal(w.rows('games')[0].note, 'On this game.'); w.still();
});
T('sponsor sheet: a copied game row waits until its own sponsor and game are known', () => {
  const w = start(), g = w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited(); const rows = w.tabOf('games').rows;
  rows.push(rows[g - 1].slice()); w.type('games', rows.length, { sponsor:'Elm Co', game:w.game('EV0902') }); w.edited(); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.match(w.of('games', { sponsor:'Elm' }).note, /isn’t on the Sponsors tab/); w.still();
  rows.push(rows[g - 1].slice()); w.type('games', rows.length, { sponsor:'North Robotics Club', game:'Nope' }); w.edited(); assert.deepEqual(w.on('SN0002'), []); assert.match(w.of('games', { sponsor:'North' }).note, /Choose a football game/); w.still();
  const e = w.add('sponsors', { name:'Elm Co', kind:'Sponsored' }); w.edited(); w.edited(); assert.ok(w.row('Sponsors', w.rows('sponsors').find(r => r.row === e).id)); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.equal(w.of('games', { sponsor:'Elm' }).game, w.game('EV0902')); w.still();
});
T('sponsor sheet: two contacts can share an email, and one copied over the other renames nobody', () => {
  const w = start(), row = w.of('sponsors', { name:'Maple' }).row, n = w.read('Contacts').length; w.type('sponsors', row, { n2:'Nia Fake', e2:'mara@maple.example.invalid', p2:'555-0144' }); w.edited();
  assert.equal(w.read('Contacts').length, n + 1); assert.doesNotMatch(w.of('sponsors', { name:'Maple' }).note, /twice/); w.still();
  w.type('sponsors', row, { n1:'Nia Fake', p1:'555-0144' }); w.edited(); w.type('sponsors', row, { n2:'', e2:'', p2:'' }); w.edited(); assert.equal(w.row('Contacts', 'CT0901').Name, 'Mara Fake'); assert.equal(w.read('Contacts').length, n + 1); w.still();
  w.type('sponsors', row, { n1:'Kit Fake', e1:'kit@maple.example.invalid', p1:'', n2:'Kit Fake', e2:'kit@maple.example.invalid', p2:'' }); w.edited(); assert.equal(w.read('Contacts').filter(c => c.Name === 'Kit Fake').length, 1); w.still();
  const x = start({ more:db => db.Contacts.push({ ...CON('CT0902', 'Nia Fake', 'nia@maple.example.invalid', 'Maple Dental'), Active:false }) }); x.type('sponsors', x.of('sponsors', { name:'Maple' }).row, { n1:'Nia Fake' }); x.edited();
  assert.deepEqual(['CT0901', 'CT0902'].map(k => [x.row('Contacts', k).Name, x.row('Contacts', k).Email]), [['Mara Fake', 'mara@maple.example.invalid'], ['Nia Fake', 'nia@maple.example.invalid']]); assert.equal(x.row('Contacts', 'CT0902').Active, true); assert.equal(x.of('sponsors', { name:'Maple' }).e1, 'nia@maple.example.invalid'); x.still();
});
T('sponsor sheet: a slip at the start of a new name, corrected during the run, is still one sponsor', () => {
  const w = start(), n = w.read('Sponsors').length, b = w.add('sponsors', { name:'Brich Books', kind:'Sponsored' }); w.during(() => w.type('sponsors', b, { name:'Birch Books' })); assert.deepEqual(w.read('Sponsors').slice(n).map(s => s.Name), ['Birch Books']); w.still();
  const t = w.tabOf('sponsors').rows; t.push(t[w.of('sponsors', { name:'Maple' }).row - 1].slice()); const c = t.length; w.type('sponsors', c, { name:'Aple Farm', n1:'', e1:'', p1:'' }); w.during(() => w.type('sponsors', c, { name:'Apple Farm' }));
  assert.deepEqual(w.read('Sponsors').slice(n).map(s => s.Name), ['Birch Books', 'Apple Farm']); assert.equal(w.row('Sponsors', 'SN0001').Name, 'Maple Dental'); w.still();
});
T('sponsor sheet: a file refused for its sharing is picked up once it is shared', () => {
  const w = start(), f = w.file('Late.png', w.root, { owner:ORG + '.else', mime:'image/png', text:'late' }), n = () => (C.sponsorAdIndex(w.model()).SN0002 || []).length; w.items[w.settings()['Sponsor Sheet ID']].viewers = [ORG];
  w.type('sponsors', w.of('sponsors', { name:'Robotics' }).row, { link:link(f) }); w.edited(); assert.equal(n(), 0); f.access = 'ANYONE_WITH_LINK'; w.hourly(); assert.equal(n(), 1); assert.doesNotMatch(w.of('sponsors', { name:'Robotics' }).note, /can’t use/); w.still();
});
T('sponsor sheet: Repair never clears what a lost column held', () => {
  const w = start(); w.tabOf('sponsors').rows[0][4] = 'Mail'; w.edited(); assert.equal(w.last().ok, false); w.call('make'); assert.equal(w.row('Contacts', 'CT0901').Email, 'mara@maple.example.invalid');
  const h = w.tabOf('sponsors').rows; assert.equal(h.find(r => r[0] === 'Maple Dental')[h[0].indexOf('Contact email')], 'mara@maple.example.invalid');
});
T('sponsor sheet: a read is not media on a game, and two files with one name both play', () => {
  const w = start({ more:db => db['Event Files'].push(AD('EF0902', 'SN0001', 'Words', '', { 'Plays As':'Read', Link:'', 'Drive ID':'', 'Event Key':'EV0901' })) }); assert.equal(w.rows('games').length, 0); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  assert.ok(C.sponsorAdIndex(w.model()).SN0001.find(a => a.key === 'EF0901').events.some(e => e.key === 'EV0901')); w.still();
  const shop = w.folder('Two', w.root, { owner:ORG }); w.file('Fall ad.png', shop, { owner:ORG, mime:'image/png', text:'one' }); w.file('Fall ad.mp4', shop, { owner:ORG, mime:'video/mp4', text:'two' });
  w.type('sponsors', w.of('sponsors', { name:'Robotics' }).row, { link:link(shop) }); w.add('games', { sponsor:'North Robotics Club', game:w.game('EV0901') }); w.edited();
  const ads = C.sponsorAdIndex(w.model()).SN0002; assert.equal(new Set(ads.map(a => a.name)).size, 2); assert.ok(ads.every(a => a.events.length === 1)); w.still();
});
T('sponsor sheet: ten links, sixty copied files and long notes still fit what Google keeps', () => {
  const w = start(), row = w.of('sponsors', { name:'Robotics' }).row, id = i => 'x'.repeat(28) + String(i).padStart(5, '0'), L = [];
  for (let i = 0; i < 80; i++) { const f = w.file('Ad ' + i + '.png', w.root, { owner:ORG, mime:'image/png', text:'pic ' + i }); delete w.items[f.id]; f.id = id(i); w.items[f.id] = f; L.push(link(f)); }
  for (let i = 0; i < 80; i += 10) { w.type('sponsors', row, { link:L.slice(i, i + 10).join('\n') }); w.edited(); assert.equal(w.last().ok, true, w.last().message); }
  assert.equal(C.sponsorAdIndex(w.model()).SN0002.length, 60); assert.match(w.of('sponsors', { name:'Robotics' }).note, /Too many files/); w.still();
});
T('sponsor sheet: only the owner may ask for it', () => { const w = start(), was = w.rev(); w.asking = 'someone@else.example.invalid'; for (const d of ['state', 'make', 'sync', 'off', 'saved']) assert.throws(() => w.call(d)); w.asking = ME; assert.equal(w.rev(), was); });
T('sponsor sheet: rows sorted or moved by hand stay with their sponsor, off stops everything, and Repair puts a heading back', () => {
  const w = start(), sh = w.tabOf('sponsors'); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  sh.rows = [sh.rows[0], ...sh.rows.slice(1).reverse()]; const rev = w.rev(); w.edited(); assert.equal(w.rev(), rev); w.still();
  w.call('off'); assert.equal(w.triggers.length, 0); w.add('sponsors', { name:'Fir', kind:'Sponsored' }); w.gas.apiSponsorSheet({ do:'saved' }); assert.equal(w.read('Sponsors').length, 3);
  w.call('on'); assert.equal(w.read('Sponsors').length, 4); assert.equal(w.triggers.length, 2);
  w.tabOf('games').rows[0][3] = ''; w.edited(); assert.equal(w.last().ok, false); w.call('make'); assert.equal(w.last().ok, true, w.last().message); assert.deepEqual(w.on('SN0001'), ['EV0901']); assert.equal(Object.keys(w.books).length, 2, 'no second sheet');
});
T('sponsor sheet: last year’s games leave the sheet, and a new sheet after a lost one starts from the app', () => {
  const w = start(); w.add('games', { sponsor:'Maple Dental', game:w.game('EV0901') }); w.edited();
  w.items[w.settings()['Sponsor Sheet ID']].trashed = true; w.call('make'); assert.doesNotMatch(w.rows('sponsors').map(r => r.note).join(), /put it back/); assert.deepEqual(w.rows('games').map(r => r.plays), ['Yes']); w.still();
  w.save(w.edit('Events', 'EV0901', { 'School Year':'2025-2026' })); w.gas.apiSponsorSheet({ do:'saved' }); assert.equal(w.rows('games').length, 0); w.still();
});
T('sponsor sheet: its settings stay with this workbook, and the Drive tidy-up knows the file', () => {
  const S = { 'Sponsor Sheet ID':'sheet-id-000001', 'Sponsor Sheet On':'TRUE', 'Active School Year':YEAR };
  assert.ok(C.driveItems({}, S).some(x => x.id === 'sheet-id-000001')); assert.equal(C.dlKnown({}, S)['sheet-id-000001'].kind, 'sponsors');
});
