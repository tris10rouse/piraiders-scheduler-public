/* 2.126.1 (R-151): logoStamps, the pretend Drive change check for kept logos. */
/* 2.83.0: mediaMake, Move in from a pretend PiRaiders Shared. 2.82.0 (R-117): mediaTidy (a pretend 26-27 as on Nov 9). 2.81.2 (R-116, 2092): driveOutside (a pretend PiRaiders Event files tree and two extra copies); a copy reused on a second run; invGearFile makes shortcuts. */
/* 2.81.1 (2087): invGearFile (pretend copies of the kept photos in each new item's folder). */
/* 2.81.0: timelineRead is gone; aiRundown has a made-up production timeline; boardSlides says it made a shortcut; aiCheckin uses checkinNew. */
/* 2.80.0 (R-104, R-105, R-107): aiGear, aiReceipt and aiCheckin answer with made-up lists, as Ai.gs does. */
/* 2.79.0 (R-103, R-102, 2050): importUpload, aiSchedule (made-up games for a schedule PDF or picture, demoAiGames) and aiAdCopy (the greeting and sign-off off by simple rules; a :15 cut keeps the first sentences). */
/* 2.77.0 (R-93): boardSlides (made-up pictures of a deck's slides). 2.74.0 (R-92 part 2): timelineRead (a made-up production timeline); aiRundown writes made-up rows for a band contest or an event script and returns kind. */
/* 2.73.0 (R-92): made-up AV-tab run of shows on earlier home football games (demoFiles); scriptTimes; aiRundown with base rows (Adjust with Claude…); Next game's "Run of show Usual". */
/* 2.72.0 (R-74 rungs 5, 9 and 10): the sample repair has its stages, Camera 1 a warranty, Headset 1 a repair fixed and tested in September. */
/* 2.71.0 (R-74): invPhotoSave (a pretend file) and invReportForm (a pretend form; Read the reports now brings one made-up report). */
/* 2.70.0 (R-74): demoInventory adds a made-up district tech (Home › Contacts) picked in Inventory › Setup › Repairs, and a ticket on the sample repair. */
/* 2.67.0 (R-88): demoFiles ignores the made-up board buttons (tools/board_demo.js); Boards and Board Buttons get key counters. */
/* 2.66.0 (R-91): the made-up aiRundown takes 5 s, so the window while Claude works shows. */
/* 2.65.0 (R-87 part 2): a sample script's sharer (Pat Example) for the who-shared-it offer. 2.69.0: mediaScriptCheck gone (R-100); mediaImportPlace moves (R-101); AV tabs carry their rundown (R-97). */
/* 2.64.0 (R-87): mediaImportBrowse / Scan / Place / Text, pretend (demoImportDrive: a made-up Stadium Playback folder and AV workbook). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* 2.56.0 (1592): dataExport records Last Data Export like Code.gs.
 * 2.58.0 (R-82): pickupState and pickup (the AV teachers' email; the test opens on screen, nothing is sent). Q-103: indRemindState and indRemind (the filmer reminders, the same way).
 * 2.57.0 (R-83): alertState and alertTest (the preview never sends; the test opens on screen).
 * 2.55.0 (R-78): the scenario Your year, day by day (YearSim.dayDb, src/year-sim.js); yearBase for the replay test.
 * 2.52.0 (1535): autoUpdate never installs in the preview. */
/* 2.51.0 (R-71): demoInventory (made-up gear, a repair, a crew problem and MC 2's battery story on the equipment form); inventoryRead reads a made-up gear list.
 * 2.50.0 (R-70): districtCalendar reads the made-up District Dates calendar (DEMO_DISTRICT_ICS).
 * 2.42.0 (R-30, 1246): the scenario Auto-fill replay (Aug 21, this fall's crews cleared; your posts kept).
 * 2.46.0 (R-56): sponsorsRead, sponsorAdCopy (pretend), sponsorPast in the view, made-up sponsors on the pretend media (demoSponsors).
 * 2.40.0 (R-52): contactsRead reads a made-up coaches file; the start-of-year scenario's extra events are rollover copies.
 * 2.39.0 (R-35): nextGame is pretend (Make PDF adds the app's PDF rows; nothing is copied); demoFiles adds a rundown and media to the first game.
 * 2.38.0 (R-34): eventFileSave / eventFileCheck / eventFileShare are pretend (nothing uploaded or shared); demoFiles puts pretend files on the next two games.
   2.37.0 (R-47): agreementSave gives a made-up file id; nothing is uploaded.
   2.33.0: crewCheck / crewTrash against a pretend Crew form (demoCrewFacts), the scenario A Crew form that needs a fix (formfix).
   2.30.0 (R-36): studentPlan / studentChange / studentUndo (Merge into… / Delete permanently), the record kept in the preview's copy.
   2.29.0 (R-15): dataPlan / dataImport / dataUndo on the sample file (window.DEMO_OLD_FILE), hirePredict; footage scan says there is no Drive.
   2.27.0 (R-21): Skyward Hours, a sample Skyward report, the import; a report you choose is shortened to "L., First" with made-up numbers first.
   2.25.1: room heads-ups follow new words (Core.holdHash), like Hiring.gs.
   2.25.0 (R-24): Backup and move in the preview: exports download, a sample settings file and a sample roster.
 * In-browser stand-in for Code.gs, used only by the preview. It keeps a copy of the demo
 * workbook in localStorage and answers the same calls with the same rules (revisions,
 * field-level conflicts, change log), so the app behaves here as it will in Apps Script.
 * 2.10.0: the weekly email's state and test (the test email is shown, not sent).
 * 2.11.0: To-do Log is year-scoped; To-do Tasks keys never repeat.
 * 2.10.1: the availability reminder's state and test (counts only; shown, not sent).
 * 2.12.1: Add new shifts puts the new time on a moved shift's question, like Forms.gs.
 * 2.13.0: Import a file… (two sample files in a pretend PiRaiders Imports) and the calendar links (a sample East Volleyball feed).
 * 2.20.0 (R-27): Scenarios: a pretend date plus small changes to a fresh copy of the data (a quiet week, a busy game week,
 *   hiring season, the start of a school year), so you can test one thing without the rest of the season in the way. Preview only.
 * 2.20.1 (R-27 follow-up, decision 603): Hiring season is Tue Apr 13, 2027; this year's made-up hiring moves 26 weeks later for it.
 * 2.26.0: Data: the demo mix (synthetic examples, DEMO_DB) or Your data only (your latest Export data and
 *   settings files, scrubbed: DEMO_REAL_DB from tools/real_demo.js). Every scenario works with either.
 * 2.28.0 (R-07, decision 862): scenario A cover after posting.
 */
var DemoServer = (function () {
  'use strict';
  var KEY = 'piraiders.sample.server.v1';
  var state = null, demoAuto = false, demoWeeklyLast = null, demoReminderLast = null, demoAlertLast = null, demoPickupLast = null, demoIndRemindLast = null, demoFileN = 0, demoAiLog = [], demoSlideN = 0, demoSlideJobs = {}, demoTrashed = {};  // R-158 part 4: files the preview pretends are in Drive's trash  // R-168: Slides to pictures jobs
  var demoBugs = [];  // R-175 part 1: the preview's Bug reports folder (memory only)
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function seed() { var db = copy(baseDb()), sc = scenario(); demoFiles(db); demoHighlights(db); demoInventory(db); if (sc.apply) sc.apply(db, sc.at); return { db: db, revision: 1 }; }
  /** 2.38.0 (R-34): pretend files on the next two games with a crew, so Files has something to show (decision 1081 in the preview).
   * Made-up names and ids; Open says it's a pretend file. Works on either dataset. */
  function demoFiles(db) {
    if ((db['Event Files'] || []).some(function (r) { return Core.fileKind(r.Kind) !== 'Board'; })) return;  // 2.67.0: the made-up board buttons (tools/board_demo.js) don't count
    var S = {}; (db.Settings || []).forEach(function (r) { S[r.Setting] = r.Value; });
    var year = String(S['Active School Year'] || ''), shifts = {};
    (db.Shifts || []).forEach(function (s) { shifts[s['Event Key']] = 1; });
    var games = (db.Events || []).filter(function (e) { return e['School Year'] === year && shifts[e['Event Key']] && String(e['Away School'] || '') && !Core.bool(e.Cancelled) && String(e['Event Date'] || '') >= '2026-10-09'; })
      .sort(function (a, b) { return String(a['Event Date']).localeCompare(String(b['Event Date'])); }).slice(0, 2);
    if (!games.length) return;
    var rows = [], n = 0, add = function (ev, o) { n++; rows.push(Core.eventFileRow({ key: 'EF' + ('000' + n).slice(-4), year: year, event: ev['Event Key'], kind: o.kind, name: o.name, link: o.link || '', driveId: o.id || '', crew: !!o.crew, now: '2026-10-05T09:00' })); };
    add(games[0], { kind: 'Run of show', name: 'Run of show (pretend)', id: 'demo-file-ros1', crew: true });
    add(games[0], { kind: 'Script', name: 'Football open script (pretend)', id: 'demo-file-script' });
    if (games[1]) { add(games[1], { kind: 'Script', name: 'Football open script (pretend)', id: 'demo-file-script' }); add(games[1], { kind: 'Other', name: 'example.org › roster', link: 'https://example.org/roster' }); }
    // 2.39.0 (R-35): a pretend rundown and media on the first game, so the run of show, Media, ad copy and Next game have something to show.
    var g = games[0], k0 = g['Event Key'];
    var RD = [['Info', '', '', 'Made-up rundown for the preview'], ['Pregame', '75:00', '5:45 PM', 'Clock starts', 'Logo', 'Music', '', '', 'Logo up. Stream goes live'],
      ['Pregame', '55:00', '6:05 PM', 'UIL announcement', 'Logo', 'PA', '', '', 'PA read'], ['Pregame', '40:00', '6:20 PM', 'Varsity cheer intro', 'Video', 'Video', '1:05', 'Cheer intro video', '', 'The script says 35:00, the sheet 40:00. Drafted as the sheet.'],
      ['Pregame', '18:00', '6:42 PM', 'Band pregame', 'Live', 'Live', '', '', ''], ['Pregame', '9:00', '6:51 PM', 'School songs', 'Live', 'Live', '', '', ''],
      ['Pregame', '7:00', '6:53 PM', 'Craft and vendor fair', 'Graphic', 'PA', ':20', 'Vendor fair', ''], ['Pregame', '6:00', '6:54 PM', 'Pirate hype video', 'Video', 'Video', '1:15', 'Pirate hype video', ''],
      ['Pregame', '4:45', '6:56 PM', 'Team takes the field', 'Live', 'PA', '', '', 'Cam 5 follows the captains on the field for the coin toss'], ['Pregame', '2:00', '6:58 PM', 'National anthem', 'Live', 'Live', '', '', ''],
      ['Pregame', '0:00', '7:00 PM', 'Kickoff', 'Live', 'Live', '', '', ''], ['1st Quarter', 'End', '', 'Sample Pizza', 'Video', 'Video', ':30', 'Sample Pizza', 'At the end of the quarter'],
      ['2nd Quarter', 'End', '', 'Theatre promo', 'Graphic', 'PA read', ':30', 'Theatre promo', 'At the end of the quarter'], ['Halftime', '', '', 'Sample Pizza', 'Video', 'Video', ':30', 'Sample Pizza', 'Right after the home band']];
    var csv = [Core.RUNDOWN_HEADERS.join(',')].concat(RD.map(function (r) { return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(','); })).join('\n');
    var rdRow = Core.eventFileRow({ key: 'EF' + ('000' + (++n)).slice(-4), year: year, event: k0, kind: 'Rundown', name: 'Rundown v1', driveId: 'demo-file-rundown', now: '2026-10-06T09:00' });
    rdRow.Version = 1; rdRow.Data = Core.rundownData(Core.rundownParse(csv)); rows.push(rdRow);
    [['Cheer intro video', 'Video', '1:05', 'Pregame', true, ''], ['Pirate hype video', 'Video', '1:15', 'Pregame', true, ''], ['Vendor fair', 'Graphic', ':20', 'Pregame', false, ''],
      ['Sample Pizza', 'Video', ':30', 'End of 1st Q; halftime', false, 'Sample Pizza: hand-tossed pies, two blocks from the stadium. Show your ticket for a free garlic knot tonight.'],
      ['Theatre promo', 'Graphic', ':30', 'End of 2nd Q', false, 'The theatre department presents its fall play next weekend. Tickets are on the school website.']].forEach(function (m, i) {
      var r = Core.eventFileRow({ key: 'EF' + ('000' + (++n)).slice(-4), year: year, event: k0, kind: 'Media', name: m[0], driveId: 'demo-file-media' + (i + 1), now: '2026-10-06T09:00' });
      r['Plays As'] = m[1]; r.Length = m[2]; r.When = m[3]; r['On TriCaster'] = m[4]; if (m[4]) r['TriCaster Auto'] = '2026-09-11T07:00'; r['Ad Copy'] = m[5]; rows.push(r);
    });
    // R-108 part 1 (3025): the next East home football game after those two gets a made-up run of show whose runout row has no file yet, and a made-up video whose name the
    // Video aliases don't know ("Runout" in both), so Where it plays… / Pick its file… show Likely and the Media checks offer Yes.
    var east = (db.Events || []).filter(function (e) { return e['School Year'] === year && shifts[e['Event Key']] && String(e['Home School']) === 'East' && /football/i.test(String(e['Event Type'])) && !Core.bool(e.Cancelled) && String(e['Event Date'] || '') >= '2026-10-09' && games.indexOf(e) < 0; })
      .sort(function (a, b) { return String(a['Event Date']).localeCompare(String(b['Event Date'])); })[0];  // not one of the two games the older checks use
    if (east) {
      var er = Core.eventFileRow({ key: 'EF' + ('000' + (++n)).slice(-4), year: year, event: east['Event Key'], kind: 'Rundown', name: 'Rundown v1', driveId: '', now: '2026-10-07T09:00' });
      er.Version = 1; er.Data = Core.rundownData({ rows: [['Pregame', '60:00', 'Clock starts', 'Logo', 'Music'], ['Pregame', '6:00', 'WEHS Runout Video', 'Video', 'Video'], ['Pregame', '0:00', 'Kickoff', 'Live', 'Live']]
        .map(function (r) { return { section: r[0], clock: r[1], time: '', seg: r[2], display: r[3], audio: r[4], len: '', media: '', notes: '', check: '' }; }), info: 'Made-up run of show (preview)', problems: [] });
      rows.push(er);
      var ef = Core.eventFileRow({ key: 'EF' + ('000' + (++n)).slice(-4), year: year, event: east['Event Key'], kind: 'Media', name: 'Raider Runout 26 4K Final.mp4', driveId: 'demo-file-media-runout', now: '2026-10-07T09:00' });
      ef['Plays As'] = 'Video'; ef.Length = '1:10'; rows.push(ef);
    }
    (db['Event Files'] || []).forEach(function (r) { if (Core.fileKind(r.Kind) === 'Board') rows.push(r); });  // 2.67.0: the board buttons stay (pushed, so demoSponsors' ads still land in the same list)
    // 2.73.0 (R-92): made-up AV-sheet run of shows on up to four earlier home football games per school (as Import media and scripts… leaves
    // them), so Make from this year's games… has something to read. The ads differ game to game; one game has a one-off promo.
    var ADS = ['Sample Pizza', 'Sample Tacos', 'Sample Burgers', 'Sample Wings'];
    ['High', 'East'].forEach(function (school) {
      var past = (db.Events || []).filter(function (e) { return e['School Year'] === year && shifts[e['Event Key']] && String(e['Home School']) === school && /football/i.test(String(e['Event Type'])) && !Core.bool(e.Cancelled) && String(e['Event Date'] || '') < '2026-10-09'; })
        .sort(function (a, b) { return String(a['Event Date']).localeCompare(String(b['Event Date'])); }).slice(0, 4);
      past.forEach(function (e, gi) {
        var w = school === 'High' ? 'WHS' : 'WEHS', cheer = school === 'High' ? '38:00' : '8:00';
        var R = [['Pregame', '60:00', 'Clock starts', 'Logo', 'Music', '', '', w + ' logo up'], ['Pregame', '30:00', 'UIL announcement', 'Logo', 'PA', '', '', 'PA read'],
          ['Pregame', '25:00', 'Welcome announcement', 'Logo', 'PA', '', '', 'PA read'], ['Pregame', cheer, 'Cheerleader video', 'Video', 'Video', '1:03', w + ' Cheer video', 'Then PA welcomes the cheerleaders'],
          ['Pregame', '15:00', 'Band pregame show', 'Live', 'Live', '', '', ''], ['Pregame', '6:00', 'Team runout video', 'Video', 'Video', '1:15', w + ' Team intro', 'Players in the tunnel'],
          ['Pregame', '5:00', 'Coin toss', 'Live', 'PA', '', '', 'Cam 5, on field'], ['Pregame', '2:00', 'National anthem', 'Live', 'PA / Live', '', '', 'ROTC colors read first'],
          ['Pregame', '0:00', 'Kickoff', 'Live', 'Live', '', '', ''], ['1st Quarter', 'End', ADS[gi % ADS.length], 'Graphic', 'PA read', ':30', ADS[gi % ADS.length], 'At the end of the quarter'],
          ['Halftime', '', 'Home band video', 'Video', 'Video', '1:00', (school === 'High' ? 'Pride of Wylie' : 'Pride of the East') + ' band video', 'Right after the visiting band']];
        if (gi === 1) R.splice(9, 0, ['Pregame', '0:00', 'Veterans Day promo', 'Graphic', 'PA read', ':20', 'Veterans Day promo', 'If time allows']);
        if (gi === 2) R.splice(2, 1);  // one game without the UIL read: still in 3 of 4
        var rd = { rows: R.map(function (r) { return { section: r[0], clock: r[1], time: '', seg: r[2], display: r[3], audio: r[4], len: r[5], media: r[6], notes: r[7], check: '' }; }), info: 'Made-up AV sheet tab (preview)', problems: [] };
        var x = Core.eventFileRow({ key: 'EF' + ('000' + (++n)).slice(-4), year: year, event: e['Event Key'], kind: 'Rundown', name: 'Run of show from the AV sheet (made-up ' + w + ' tab)', link: '', driveId: '', now: '2026-10-07T09:00' });
        x.Version = 1; x.Data = Core.rundownData(rd); x.Notes = 'Imported 2026-10-07 · From the AV sheet'; rows.push(x);
      });
    });
    db['Event Files'] = rows;
    demoSponsors(db, year, games, rows, n);
  }
  /** R-161 part 1a (3766): made-up highlight clips in a pretend PiRaiders › <year> › Highlights: the two earliest home football games
   * with a crew get one each (linked by their names, as the hourly look does: Core.highlightPlan), and one clip whose name fits no game
   * waits loose. Made-up ids and sizes; Open in Drive says it's pretend. Works on either dataset. */
  function demoHighlights(db) {
    if ((db['Event Files'] || []).some(function (r) { return Core.fileKind(r.Kind) === Core.HL_KIND; })) return;
    var S = {}; (db.Settings || []).forEach(function (r) { S[r.Setting] = r.Value; });
    var year = String(S['Active School Year'] || ''); if (!year) return;
    var M = Core.buildModel(db, { year: year, now: '2026-10-09T10:00' }), G = Core.highlightGames(M).filter(function (e) { return e.date < '2026-10-09'; }).slice(0, 2);
    if (!G.length) return;
    var GB = 1e9, items = G.map(function (e, i) { return { id: 'demo-hl-' + (i + 1), kind: 'File', name: e.date + ' ' + e.home + ' vs ' + (e.away || 'Opponent') + '.mp4', files: 1, bytes: Math.round((1.4 + i * 0.6) * GB), at: Core.addDays(e.date, 3) + 'T16:00' }; });
    items.push({ id: 'demo-hl-loose', kind: 'File', name: 'Homecoming highlights FINAL.mp4', files: 1, bytes: Math.round(0.9 * GB), at: '2026-10-06T16:00' });
    var p = Core.highlightPlan(M, items, { now: '2026-10-07T17:00' });
    db['Event Files'] = (db['Event Files'] || []).concat(p.adds.map(function (r, i) { r['File Key'] = 'EFH' + ('00' + (i + 1)).slice(-3); return r; }));
    db.Settings.push({ Setting: Core.HL_LOOK_KEY + ': ' + year, Value: JSON.stringify({ at: '2026-10-07T17:00', folder: 'demo-hl-folder', items: items, seen: p.seen }), Notes: '' });
    // R-161 part 1b: the pass part-way through: the next past games are Exported, Pulled and No highlights (made-up marks)
    var keys = {}; G.forEach(function (e) { keys[e.key] = 1; });
    var rest = Core.highlightGames(M).filter(function (e) { return e.date < '2026-10-09' && !keys[e.key]; }), marks = ['Exported', 'Pulled', 'No highlights'];
    rest.slice(0, 3).forEach(function (e, i) { (db.Events || []).forEach(function (r) { if (String(r['Event Key']) === e.key) r.Highlights = marks[i]; }); });
  }
  /** 2.51.0 (R-71): made-up gear for Inventory (either dataset): kits MC 1 and MC 2 with their items, crew gear in the control room
   * (Camera 3 in repair, Headset 2 with a problem reported), two shared things, and four made-up equipment answers on MC 2 in which its
   * battery is fine three times and then "won't turn on" (When did it break). Students are ones already on the equipment form. */
  function demoInventory(db) {
    if ((db.Inventory || []).length) return;
    var S = {}; (db.Settings || []).forEach(function (r) { S[r.Setting] = r.Value; });
    var year = String(S['Active School Year'] || ''), rows = [], n = 0;
    var it = function (name, type, use, kit, tag, where, status, extra) { n++; var r = Core.invRow(Object.assign({ key: 'IT' + ('000' + n).slice(-4), name: name, type: type, use: use, kit: kit, tag: tag, where: where, status: status || 'In service', now: '2026-09-20T09:00' }, extra || {})); rows.push(r); return r; };
    ['MC 1', 'MC 2'].forEach(function (k) { var c = Core.invKitCode(k);
      it('Camera', 'Camera', 'Independent', k, c + '-CAM', 'Equipment locker', '', { make: 'Sample Cam HD-20', serial: 'SN-HD20-' + c });
      it('Battery', 'Battery', 'Independent', k, c + '-BAT', 'Equipment locker'); it('Charging station', 'Charger', 'Independent', k, c + '-CHG', 'Equipment locker');
      it('SD card ' + k, 'SD card', 'Independent', k, c + '-SD', 'Equipment locker'); it('Bag', 'Bag', 'Independent', k, c + '-BAG', 'Equipment locker'); });
    it('Camera 1', 'Camera', 'Crew', '', 'CR-CAM01', 'Control room', '', { make: 'Sample Cam PX-300', serial: 'SN-PX300-0141', district: 'WISD-55001' })['Warranty Until'] = '2027-06-30';  // 2.72.0 (R-74 rung 9)
    it('Camera 2', 'Camera', 'Crew', '', 'CR-CAM02', 'Control room', '', { make: 'Sample Cam PX-300', serial: 'SN-PX300-0142', district: 'WISD-55002' });
    var cam3 = it('Camera 3', 'Camera', 'Crew', '', 'CR-CAM03', 'Control room', 'In repair', { make: 'Sample Cam PX-300', serial: 'SN-PX300-0143', district: 'WISD-55003' });
    it('TriCaster', 'Computer', 'Crew', '', 'CR-PC01', 'Control room'); it('Replay computer', 'Computer', 'Crew', '', 'CR-PC02', 'Control room');
    it('Headset 1', 'Headset', 'Crew', '', 'CR-HS01', 'Control room'); var hs2 = it('Headset 2', 'Headset', 'Crew', '', 'CR-HS02', 'Control room'); it('Headset 3', 'Headset', 'Crew', '', 'CR-HS03', 'Control room');
    it('Spare battery', 'Battery', 'Shared', '', 'PR-BAT01', 'Equipment locker'); it('Tripod', 'Tripod', 'Shared', '', 'PR-TRI01', 'Equipment locker');
    db.Inventory = rows;
    db['Item Log'] = [{ 'Log Key': 'IL0001', 'Item Key': hs2['Item Key'], At: '2026-09-26T08:30', Kind: 'Fine', Text: 'Checked before the season', Who: '', Due: '', Ref: '' },
      { 'Log Key': 'IL0002', 'Item Key': hs2['Item Key'], At: '2026-10-06T08:15', Kind: 'Problem', Text: 'Left earcup crackles', Who: '', Due: '', Ref: '' }];
    db.Repairs = [{ 'Repair Key': 'RP0001', 'Item Key': cam3['Item Key'], Opened: '2026-09-29', Problem: 'Zoom rocker sticks', 'Problem Kind': 'Other', 'Sent To': 'District tech', Ticket: 'HD-20417', Cost: '', Back: '', Result: '', Ref: '', Notes: '', Diagnosed: '2026-09-30', 'Sent Out': '2026-10-01', Tested: '' }];
    // 2.72.0 (R-74 rungs 5 and 10): a headset fixed in September, so Repairs › Done and Patterns have something
    var hs1 = rows.filter(function (r) { return r.Tag === 'CR-HS01'; })[0];
    if (hs1) db.Repairs.push({ 'Repair Key': 'RP0002', 'Item Key': hs1['Item Key'], Opened: '2026-09-02', Problem: 'Earcup cracked', 'Problem Kind': 'Earcup', 'Sent To': 'District tech', Ticket: 'HD-20311', Cost: 35, Back: '', Result: '', Ref: '', Notes: '', Diagnosed: '2026-09-03', 'Sent Out': '2026-09-03', Tested: '' });
    if (hs1) Object.assign(db.Repairs[1], { Back: '2026-09-10', Result: 'Fixed', Tested: '2026-09-10' });
    // 2.70.0 (R-74, 1539): a made-up district tech in Home › Contacts, picked in Inventory › Setup › Repairs, so Email the tech has someone to write to.
    var cts = db.Contacts || (db.Contacts = []), ck = Core.nextKey('Contacts', cts);
    cts.push({ 'Contact Key': ck, Name: 'Sam Tech', Title: 'District technology', School: '', Email: 'sam.tech@district.example.org', 'Work Phone': '', 'Event Type': '', Events: '', Sponsor: '', Dates: false, Files: false, 'Check Each Year': false, 'Checked For': '', Active: true, Source: 'Sample (made up)', Notes: '', 'Updated At': '2026-09-01T09:00' });
    (db.Settings || (db.Settings = [])).push({ Setting: 'Inventory Repair Contact', Value: 'sam.tech@district.example.org', Notes: '' });
    // MC 2's battery: fine at three answers, then "won't turn on" at the fourth.
    var eq = db.Equipment || (db.Equipment = []), studs = []; eq.forEach(function (r) { if (r['Student Key'] && studs.indexOf(r['Student Key']) < 0) studs.push(r['Student Key']); });
    (db.Students || []).forEach(function (s) { if (studs.length < 2 && String(s.Status || 'Active') === 'Active' && studs.indexOf(s['Student Key']) < 0) studs.push(s['Student Key']); });  // the sample dataset has fewer answers
    if (studs.length < 2 || !year) return;
    var indT = {}; (db['Event Types'] || []).forEach(function (t) { if (String(t['Staffing Mode']) === 'Independent') indT[t['Event Type']] = 1; });
    var games = (db.Events || []).filter(function (e) { return e['School Year'] === year && indT[e['Event Type']] && String(e['Event Date']) >= '2026-09-28' && String(e['Event Date']) <= '2026-10-04'; }).map(function (e) { return e['Event Key']; });
    var labels = rows.filter(function (r) { return r.Kit === 'MC 2'; }).map(function (r) { return Core.invLabel({ name: r.Name, tag: r.Tag }); }), k = Core.nextKey('Equipment', eq), m = +k.slice(2);
    var add = function (at, action, st, g, works, dmg, note) { eq.push({ 'Record Key': 'EQ' + ('000' + (m++)).slice(-4), 'School Year': year, 'Response ID': 'demo-inv-' + m, 'Submitted At': at, 'Student Key': st, Email: '', Action: action, Games: g || '', Kit: action === 'Offload' ? '' : 'MC 2', Card: 'MC 2', Staff: 'Staff member',
      Inventory: labels.join(', '), Missing: '', Notes: note || '', Works: works, Damaged: dmg || '', Outcome: '', Formatted: '', 'Card Back': '', 'Keeping Kit': '', 'Clock In': '', 'Clock Out': '', Where: '', 'Locker Locked': '', 'Locked By': '', Report: '' }); };
    add('2026-09-28T15:40', 'Checkout', studs[1], games[0] || '', 'Yes'); add('2026-09-30T08:10', 'Return', studs[1], '', 'Yes');
    add('2026-10-01T15:35', 'Checkout', studs[0], games[1] || games[0] || '', 'Yes'); add('2026-10-05T08:05', 'Return', studs[0], '', 'No', Core.invLabel({ name: 'Battery', tag: 'MC2-BAT' }), 'Battery won’t turn on');
  }
  /** 2.46.0 (R-56): made-up sponsors for Setup › Sponsors (either dataset): Sample Pizza and the theatre's promo are the pretend media above;
   * Main Street Burgers plays every game that fits but is on the first game only (so the other games show Add); Lakeside Dental had an ad last year and none yet (Copy ad from
   * last year); Corner Coffee is Inactive. Contacts are made up (sponsor.example.org). */
  function demoSponsors(db, year, games, rows, n) {
    if ((db.Sponsors || []).length) return;
    var m = /^(\d{4})-(\d{4})$/.exec(year), prev = m ? (+m[1] - 1) + '-' + (+m[2] - 1) : '';
    var sp = function (k, name, kind, school, every, when, active) { return { 'Sponsor Key': k, Name: name, Kind: kind, School: school, Active: active !== false, 'Event Types': kind === 'Sponsor' ? 'Football' : '', 'Season From': '', 'Season To': '', When: when, 'Plays On': every ? 'Every game that fits' : 'Games I pick', Notes: '', 'Updated At': '2026-09-01T09:00' }; };
    db.Sponsors = [sp('SP0001', 'Sample Pizza', 'Sponsor', '', false, 'End of 1st Q; halftime'), sp('SP0002', 'Theatre department', 'Organization', 'High', false, 'End of 2nd Q'),
      sp('SP0003', 'Main Street Burgers', 'Sponsor', '', true, 'Pregame'), sp('SP0004', 'Lakeside Dental', 'Sponsor', 'High', true, 'Halftime'), sp('SP0005', 'Corner Coffee', 'Sponsor', 'East', false, '', false)];
    var add = function (r) { rows.push(r); return r; }, key = function () { n++; return 'EF' + ('000' + n).slice(-4); };
    var tie = function (name, spk, spName, approved) {
      var r = rows.filter(function (x) { return x.Name === name && Core.fileKind(x.Kind) === 'Media'; })[0]; if (!r) return;
      r.Sponsor = spName; r['Sponsor Key'] = spk; r['Ad Key'] = r['File Key']; r.Approved = approved || '';
      var lib = add(Core.eventFileRow({ key: key(), year: year, event: '', kind: 'Media', name: r.Name, driveId: r['Drive ID'], now: '2026-09-02T09:00', from: r })); lib['Ad Key'] = r['File Key'];
    };
    tie('Sample Pizza', 'SP0001', 'Sample Pizza', '2026-09-03'); tie('Theatre promo', 'SP0002', 'Theatre department', '');
    if (games.length) {
      var msb = Core.adRow({ season: 2026, year: year }, { key: 'SP0003', name: 'Main Street Burgers', when: 'Pregame' }, { key: key(), year: year, name: 'Main Street Burgers :15', driveId: 'demo-file-msb', playsAs: 'Video', len: ':15', now: '2026-09-05T09:00' });
      msb.Approved = '2026-09-06'; add(msb); var g1 = Core.eventFileRow({ key: key(), year: year, event: games[0]['Event Key'], kind: 'Media', name: msb.Name, driveId: msb['Drive ID'], now: '2026-09-05T09:00', from: msb }); add(g1);
    }
    var lastGames = (db.Events || []).filter(function (e) { return e['School Year'] === prev && e['Event Type'] === 'Football' && !Core.bool(e.Cancelled); }).sort(function (a, b) { return String(a['Event Date']).localeCompare(String(b['Event Date'])); });
    if (prev) [['SP0004', 'Lakeside Dental', 'Lakeside Dental graphic', 'Graphic', ':10', 'Smile, Raiders! Lakeside Dental is proud to cheer on Wylie High.', 'demo-file-lake-2025'], ['SP0001', 'Sample Pizza', 'Sample Pizza :30', 'Video', ':30', '', 'demo-file-pizza-2025']].forEach(function (a) {
      var lib = add(Core.adRow({ season: 2025, year: prev }, { key: a[0], name: a[1], when: 'Halftime' }, { key: key(), year: prev, name: a[2], driveId: a[6], playsAs: a[3], len: a[4], copy: a[5], now: prev.slice(0, 4) + '-09-01T09:00' })); lib.Approved = prev.slice(0, 4) + '-09-02';
      lastGames.filter(function (e) { return a[0] === 'SP0001' || e['Home School'] === 'High'; }).forEach(function (e) { add(Core.eventFileRow({ key: key(), year: prev, event: e['Event Key'], kind: 'Media', name: lib.Name, driveId: lib['Drive ID'], now: prev.slice(0, 4) + '-09-01T09:00', from: lib })); });
    });
    var c0 = (db.Contacts || []).length;
    db.Contacts = (db.Contacts || []).concat([['Pat Lee', 'Main Street Burgers', 'pat.lee'], ['Dr. Ames', 'Lakeside Dental', 'ames'], ['Robin Hale', 'Corner Coffee', 'robin']].map(function (c, i) {
      return { 'Contact Key': 'CT' + ('000' + (c0 + 90 + i)).slice(-4), Name: c[0], Title: 'Other', School: '', Email: c[2] + '@sponsor.example.org', 'Work Phone': '', 'Event Type': '', Events: '', Sponsor: c[1], Dates: false, Files: false, 'Check Each Year': false, 'Checked For': '', Active: true, Source: 'Sample (made up)', Notes: '', 'Updated At': '2026-09-01T09:00' };
    }));
  }
  /* ---- Data (2.26.0): which workbook the preview starts from. Kept in localStorage piraiders.demo.data ('real' or nothing). */
  var DATA_KEY = 'piraiders.demo.data', dataCur = null;
  function hasReal() { return typeof window !== 'undefined' && !!window.DEMO_REAL_DB; }
  function dataId() {
    var id = dataCur;
    if (!id) try { id = localStorage.getItem(DATA_KEY) || ''; } catch (e) { id = ''; }
    return id === 'real' && hasReal() ? 'real' : 'mix';
  }
  function baseDb() { return dataId() === 'real' ? window.DEMO_REAL_DB : window.DEMO_DB; }
  /** The stored copy belongs to one dataset and one scenario: anything else reseeds. */
  function seedVer() { return (dataId() === 'real' ? window.DEMO_REAL_VERSION : window.DEMO_DB_VERSION) + '|' + dataId() + (scenario().id === 'year' ? '|' + yearDay() : ''); }

  /* ---- Scenarios (2.20.0, R-27, decisions 592–595). Each is a pretend "now" (Central time) and what it changes in a fresh copy of the
   * preview's data. Nothing here exists in the real app: Code.gs has no scenarios and no pretend clock. */
  var SCEN_KEY = 'piraiders.demo.scenario';
  /** Tick every To-do item due on or before `until` (prep tasks and hiring steps where they live, the rest in the To-do Log), except the workspaces in keep. */
  function tickTodo(db, now, until, keep) {
    var M = Core.buildModel(db, { now: now }), HM = Core.hiringModel(db, { now: now }), n = 0;
    db['To-do Log'] = db['To-do Log'] || []; db['Hiring Checklist'] = db['Hiring Checklist'] || [];
    Core.todoItems(M, { HM: HM, hiringFacts: Core.hiringFacts(db, HM), db: db }).forEach(function (x) {
      if (x.done || x.due > until || (keep && keep.indexOf(x.ws) >= 0)) return;
      if (x.source === 'prep') { (db['Prep Tasks'] || []).forEach(function (t) { if (t['Task Key'] === x.key) { t.Done = true; t['Done At'] = now; n++; } }); return; }
      if (x.source === 'hiring') {
        var row = db['Hiring Checklist'].filter(function (r) { return x.key && r['Task Key'] === x.key; })[0];
        if (row) { row.Done = true; row['Done At'] = now; }
        else db['Hiring Checklist'].push({ 'Task Key': Core.nextKey('Hiring Checklist', db['Hiring Checklist']), 'School Year': M.year, Phase: '', Task: '', 'Due Date': '', Done: true, 'Done At': now, Auto: x.hireId, Order: 0, Notes: '' });
        n++; return;
      }
      db['To-do Log'].push({ 'School Year': M.year, Item: x.item, 'Due Date': x.due, State: 'Done', 'Done At': now, Notes: x.item.indexOf(Core.NEWG_PREFIX) === 0 ? String(x.key || '') : 'Preview scenario' }); n++;  // 2.33.0: a new games tick names its games
    });
    return n;
  }
  /** What hadn't happened yet on the pretend date: change log lines, equipment answers and invites stamped later (QA). */
  function dropFuture(db, at) {
    var later = function (v) { v = String(v || ''); return v && v.slice(0, 16) > at; };
    db['Change Log'] = (db['Change Log'] || []).filter(function (r) { return !later(r.Timestamp); });
    db.Equipment = (db.Equipment || []).filter(function (r) { return !later(r['Submitted At']); });
    // 2.51.0 bug-check: Inventory's notes and repairs from later; an item whose repair hadn't started is In service.
    db['Item Log'] = (db['Item Log'] || []).filter(function (r) { return !later(r.At); });
    var repLater = {}; db.Repairs = (db.Repairs || []).filter(function (r) { if (later(String(r.Opened || '') + 'T00:00')) { repLater[r['Item Key']] = 1; return false; } if (later(String(r.Back || '') + 'T00:00')) { r.Back = ''; r.Result = ''; } ['Diagnosed', 'Sent Out', 'Tested'].forEach(function (c) { if (later(String(r[c] || '') + 'T00:00')) r[c] = ''; }); return true; });  // 2.72.0 bug-check: the stages too
    (db.Inventory || []).forEach(function (r) { if (repLater[r['Item Key']] && r.Status === 'In repair') r.Status = 'In service'; });
    (db.Applicants || []).forEach(function (a) { if (later(a['Invited At'])) a['Invited At'] = ''; });
    (db['Hiring Checklist'] || []).forEach(function (r) { if (later(r['Done At'])) { r.Done = false; r['Done At'] = ''; } });
  }
  /** 2.20.1 (your Change on 592): hiring is in March–April, so the Hiring season scenario moves this year's made-up hiring 26 weeks later
   * (same weekdays): the season's dates, applications, references, scores, interview slots, room holds and hiring steps. Last year's
   * applications stay (Applied before); the usual preview keeps its fall dates. */
  var HIRE_SHIFT = 182, HIRE_TABLES = ['Applicants', 'References', 'Hiring Scores', 'Interview Slots', 'Room Holds', 'Hiring Checklist'],
    HIRE_DATES = ['Hiring Applications Open', 'Hiring Applications Close', 'Hiring Interviews Until', 'Hiring Decisions By', 'Hiring Days Off'];
  function shiftDates(v, days) { return String(v).replace(/\d{4}-\d{2}-\d{2}/g, function (d) { return Core.addDays(d, days); }); }
  function shiftHiring(db, days) {
    var year = Core.settingsMap(db)['Active School Year'], isDate = /^\d{4}-\d{2}-\d{2}/;
    // Invites already sent stay sent: remember which booked slots match their invite now, and re-stamp them after the move.
    var H0 = Core.hiringModel(db, { year: year }), inSync = {};
    H0.slots.forEach(function (sl) { if (sl.status === 'Booked' && sl.row['Invite Sent'] && String(sl.row['Invite Sent']) === Core.inviteHash(sl, H0)) inSync[sl.key] = 1; });
    HIRE_TABLES.forEach(function (t) {
      (db[t] || []).forEach(function (r) {
        if (String(r['School Year']) !== year) return;
        Object.keys(r).forEach(function (k) { if (k !== 'School Year' && typeof r[k] === 'string' && isDate.test(r[k])) r[k] = shiftDates(r[k], days); });
      });
    });
    (db.Applicants || []).forEach(function (a) { if (String(a['School Year']) === year && /^Accepted on the reply form /.test(a['Stage Reason'] || '') && a['Replied At']) a['Stage Reason'] = 'Accepted on the reply form ' + Core.fmtDate(String(a['Replied At']).slice(0, 10)); });
    (db['Interview Slots'] || []).forEach(function (s) { if (/game call time/.test(s.Notes || '')) s.Notes = ''; });  // the fall game it clashed with isn't in April
    (db.Settings || []).forEach(function (s) { if (HIRE_DATES.indexOf(s.Setting) >= 0 && s.Value) s.Value = shiftDates(s.Value, days); });
    var H1 = Core.hiringModel(db, { year: year });
    H1.slots.forEach(function (sl) { if (inSync[sl.key]) sl.row['Invite Sent'] = Core.inviteHash(sl, H1); });
  }
  /** R-109 part 1 (3058): two copies came over with no date (Date to be set), so Find dates for last year's copies can be tried: a Coronation
   * that sat 2 days before last year's Homecoming game (offered 2 days before this year's), and an awards night with nothing to tie it to.
   * Made-up rows; the last year's Coronation and the Homecoming notes are added here. */
  function startCopies(db) {
    var ev = db.Events || [], one = function (yr, n) { return ev.filter(function (e) { return e['School Year'] === yr && e['Event Name'] === n; })[0]; };
    var cor = one('2026-2027', 'WEHS Homecoming Coronation'), award = one('2026-2027', 'WHS Senior Award Ceremony');
    if (!cor) return;
    var game = ev.filter(function (e) { return e['School Year'] === '2026-2027' && e['Event Type'] === 'Football' && e['Home School'] === 'East' && String(e['Event Date']) >= String(cor['Event Date']); }).sort(function (a, b) { return a['Event Date'] < b['Event Date'] ? -1 : 1; })[0];
    if (!game) return;
    var last = one('2025-2026', game['Event Name']), lastCor = one('2025-2026', cor['Event Name']);
    if (!last) { last = Object.assign({}, game, { 'Event Key': Core.nextKey('Events', ev), 'School Year': '2025-2026', 'Event Date': Core.addDays(game['Event Date'], -364), Notes: 'Imported from old data' }); ev.push(last); }
    if (!lastCor) { lastCor = Object.assign({}, cor, { 'Event Key': Core.nextKey('Events', ev), 'School Year': '2025-2026', 'Event Date': Core.addDays(String(last['Event Date']).slice(0, 10), -2), Tentative: false, Notes: 'Imported from old data' }); ev.push(lastCor); }
    game.Notes = (game.Notes ? game.Notes + '\n' : '') + 'Homecoming'; last.Notes = (last.Notes ? last.Notes + '\n' : '') + 'Homecoming';
    Object.assign(cor, { 'Event Date': '', Tentative: true, Notes: 'Copied from ' + String(lastCor['Event Date']).slice(0, 10) + ' (2025-2026). Set the date.' });
    var lastAward = award && one('2025-2026', award['Event Name']);
    if (award) Object.assign(award, { 'Event Date': '', Tentative: true, Notes: 'Copied from ' + (lastAward ? String(lastAward['Event Date']).slice(0, 10) : Core.addDays(String(award['Event Date']).slice(0, 10), -364)) + ' (2025-2026). Set the date.' });
  }
  /** R-109 part 3 (3053): last year's Senior Night game had two board buttons and this year's has none, so Board work these events usually
   * have can be tried: Needs you, the window and the line on the game's Board. Made-up rows (last year's game and its buttons are added here). */
  function startBoard(db) {
    var ev = db.Events || [], ef = db['Event Files'] = db['Event Files'] || [], has = {};
    ef.forEach(function (f) { if (Core.fileKind(f.Kind) === 'Board') has[f['Event Key']] = 1; });
    var game = ev.filter(function (e) { return e['School Year'] === '2026-2027' && e['Event Type'] === 'Football' && e['Home School'] === 'High' && !has[e['Event Key']] && !Core.bool(e.Cancelled); })
      .sort(function (a, b) { return a['Event Date'] < b['Event Date'] ? 1 : -1; })[0];
    if (!game) return;
    game.Notes = (game.Notes ? game.Notes + '\n' : '') + 'Senior Night';
    var last = Object.assign({}, game, { 'Event Key': Core.nextKey('Events', ev), 'School Year': '2025-2026', 'Event Date': Core.addDays(String(game['Event Date']).slice(0, 10), -364), Board: 'BD0001', Notes: 'Senior Night' });
    ev.push(last);
    ['Senior Night Slideshow', 'Senior walkout video'].forEach(function (label) {
      ef.push(Core.eventFileRow({ key: Core.nextKey('Event Files', ef), year: '2025-2026', event: last['Event Key'], kind: 'Board', name: label, button: label, link: '', driveId: '', now: '2025-10-20T09:00' }));
    });
  }
  function setOne(db, name, value) { var r = (db.Settings || []).filter(function (x) { return x.Setting === name; })[0]; if (r) r.Value = String(value); else db.Settings.push({ Setting: name, Value: String(value), Notes: '' }); }
  var SCENARIOS = [
    { id: 'usual', name: 'Practice season', at: '2026-09-17T10:00', note: 'Fictional crew on September 17. Try filling tomorrow’s studio shift.' },
    { id: 'quiet', name: 'A quiet week', at: '2026-11-02T09:00', note: 'Monday, Nov 2. Every To-do item due by today is ticked, so the To-do starts nearly empty: anything new is what you just did. The cards and Needs you still count what the data shows.',
      apply: function (db, at) { tickTodo(db, at, at.slice(0, 10)); } },
    { id: 'busy', name: 'A busy game week', at: '2026-10-26T08:00', note: 'Monday, Oct 26: two track meet days and two football games this week. Last week’s To-do is ticked, so you see this week’s.',
      apply: function (db, at) { tickTodo(db, at, Core.addDays(at.slice(0, 10), -1)); } },
    { id: 'hiring', name: 'Hiring season', at: '2027-04-13T10:00', hireShift: HIRE_SHIFT, note: 'Tuesday, Apr 13, in the middle of interviews: applications opened Mar 22 and close Apr 16, interviews run to Apr 30, decisions by May 14. The made-up hiring data moves to the spring for this scenario only. Crews’ and Independent’s To-do items are ticked, so Hiring stands out.',
      noteReal: 'Tuesday, Apr 13. Your export has no applicants yet, so Hiring shows your season’s dates with an empty queue. Crews’ and Independent’s To-do items are ticked, so Hiring stands out.',
      apply: function (db, at) { shiftHiring(db, HIRE_SHIFT); dropFuture(db, at); tickTodo(db, at, at.slice(0, 10), ['hire']); } },
    // 2.28.0 (R-07, decision 852): October posted, then one cover after the post, so the question and the lists can be tried.
    { id: 'cover', name: 'A cover after posting', at: '2026-10-14T16:00', note: 'Wednesday, Oct 14. October was posted on Monday; since then one student was taken off a shift, someone covers and she is marked not available. Take another posted name off to see the question.',
      apply: function (db, at) { coverScenario(db, at); } },
    // 2.33.0 (R-42): a Crew form build that stopped part-way, as the daily check finds it.
    { id: 'formfix', name: 'A Crew form that needs a fix', at: '2026-10-13T08:00', note: 'Tuesday, Oct 13. Yesterday’s Crew form build stopped part-way: two questions were added but not recorded, one question was deleted in Google Forms, and a second, empty Crew form was left in Drive. The morning check found it: see the To-do and Settings › General › Drive and forms, then press Fix.',
      apply: function (db, at) { formFixScenario(db, at); } },
    // 2.34.0 (R-37): one of each kind of problem, so every Fix, Choose and Show me button can be tried (decision 1013).
    { id: 'messy', name: 'A messy week', at: '2026-10-12T08:00', note: 'Monday, Oct 12. A schedule import and some hand edits left a mess: a venue that isn’t in your list, an event type with a typo, an event with no shifts, dates not confirmed, a role taken out of the app but still in a crew template, a form question for a deleted shift, a broadcast override that isn’t a time, and a field trip setting that isn’t a number. Open Settings › Crews › Data check and press Fix all, or fix them one at a time.',
      apply: function (db, at) { messyScenario(db, at); } },
    // 2.42.0 (R-30, decision 1246): this fall's crews cleared, so Auto-fill can rebuild them and you can compare with what you built.
    { id: 'replay', name: 'Auto-fill replay', at: '2026-08-21T09:00', note: 'Friday, Aug 21, after the training days. This fall’s crew shifts are on the calendar with nobody on them, and their attendance is cleared; training days, answers and skills stay. In Schedule, switch to Month and press Auto-fill month for August, then September, October and November, accepting each month, to see what Auto-fill builds on its own.',
      // 2.42.0 bug-check (1259): only your data has a posted month to compare with (October)
      noteReal: 'Friday, Aug 21, after the training days. This fall’s crew shifts are on the calendar with nobody on them, and their attendance is cleared; training days, answers and skills stay. In Schedule, switch to Month and press Auto-fill month for August, then September, October and November, accepting each month. Your October post is kept, so once you accept October, Crews › Overview › Changes since posting lists every October seat Auto-fill filled differently from you.',
      apply: function (db, at) { replayScenario(db, at); } },
    // 2.55.0 (R-78): the whole school year replayed (src/year-sim.js); the day is picked in the band (◀ ▶ or the date box).
    { id: 'year', name: 'Your year, day by day', at: YearSim.FROM + 'T07:00', note: '',
      apply: function (db, at) { yearScenario(db, at); } },
    { id: 'start', name: 'The start of a school year', at: '2026-08-03T09:00', note: 'Monday, Aug 3, before the training days: no attendance, sign-ups or equipment answers yet, and this year’s hiring hasn’t started.',
      apply: function (db, at) {
        ['Attendance', 'Equipment', 'Signups', 'Work Log', 'Self Reports', 'To-do Log'].forEach(function (t) { if (db[t]) db[t] = []; });
        // This fall's hiring hasn't started on Aug 3; last year's applications stay (Applied before).
        ['Applicants', 'References', 'Hiring Scores', 'Interview Slots', 'Room Holds', 'Hiring Checklist'].forEach(function (t) { if (db[t]) db[t] = db[t].filter(function (r) { return String(r['School Year']) !== '2026-2027'; }); });
        db.Publications = (db.Publications || []).filter(function (p) { return String(p['Recorded At'] || '') <= at; });
        dropFuture(db, at);
        setOne(db, 'To-do Started', at.slice(0, 10));
        setOne(db, 'New Year Checklist: 2026-2027', 'started');
        // 2.40.0 (R-52): the extra events came over from last year (tentative, date to confirm), so Ask for dates shows; one is confirmed already.
        (db['School Years'] || []).forEach(function (y) { if (y['School Year'] === '2026-2027') y.Notes = 'Started by rollover 2026-07-28'; });
        var copied = 0;
        (db.Events || []).forEach(function (e) {
          if (e['School Year'] !== '2026-2027' || ['Awards', 'General Sport', 'Other'].indexOf(e['Event Type']) < 0 || String(e['Event Date']) <= at.slice(0, 10) || Core.bool(e.Cancelled)) return;
          e.Notes = 'Copied from ' + Core.addDays(e['Event Date'], -364) + ' (2025-2026). Confirm the date.'; e.Tentative = copied++ > 0;
        });
        startCopies(db);
        startBoard(db);
      } }
  ];
  /* 2.33.0 (R-42): the preview's pretend Crew form for Check the Crew form. Its questions follow the Form Map (each shift under its
   * month, the check-in last); the scenario plants problems in Settings › Demo Crew Form (JSON: stray = questions the app never recorded,
   * gone = question ids deleted from the form, others = extra Crew forms in Drive). */
  var DEMO_CHECKIN = ['How comfortable are you running each position on your own?', 'Which positions do you want more of?', 'Would you work a double (two shifts in one day, like both WMI shifts, 8 AM–11 PM)?', 'Anything else? Positions you want to shadow, days that are hard, etc.'];
  function demoPlant(db) { try { return JSON.parse(settings(db)['Demo Crew Form'] || '{}') || {}; } catch (e) { return {}; } }
  function demoCrewFacts(db, rec) {
    var plant = demoPlant(db), gone = plant.gone || [], items = [{ id: 'demo-intro', type: 'SECTION_HEADER', title: 'How this form works' }], month = '';
    var qs = (db['Form Map'] || []).filter(function (q) { return q['Form ID'] === rec['Form ID'] && gone.indexOf(String(q['Question ID'])) < 0; })
      .map(function (q) { return { id: String(q['Question ID']), title: String(q['Question Title']), start: String(q['Work Start']).slice(0, 16) }; })
      .concat(plant.stray || []).sort(function (a, b) { return a.start.localeCompare(b.start); });
    qs.forEach(function (q) { var m = q.start.slice(0, 7); if (m !== month) { month = m; items.push({ id: 'demo-pb-' + m, type: 'PAGE_BREAK', title: Core.crewMonthTitle(m) }); } var it = { id: q.id, type: 'MULTIPLE_CHOICE', title: q.title }; if (Array.isArray(q.choices)) it.choices = q.choices; items.push(it); });  // B-20: a planted question's choices, as crewFacts_ reads them
    items.push({ id: 'demo-pb-checkin', type: 'PAGE_BREAK', title: Core.CREW_CHECKIN_PAGE });
    DEMO_CHECKIN.forEach(function (t, i) { items.push({ id: 'demo-ci-' + i, type: i < 2 ? 'GRID' : i === 2 ? 'MULTIPLE_CHOICE' : 'PARAGRAPH_TEXT', title: t }); });
    return { opened: true, items: items, checkinTitles: DEMO_CHECKIN, accepting: true, published: true, requireLogin: true, verified: true,
      others: (plant.others || []).map(function (o) { return { id: o.id, name: o.name, url: '', responses: 0 }; }) };
  }
  function demoCrewPage(res, at) { return { at: at, ok: res.ok, none: !!res.none, questions: res.questions, problems: res.problems.map(function (p) { return { code: p.code, level: p.level, text: p.text, fix: p.fix, n: p.n, id: p.code === 'extra' ? p.ids[0] : '', url: '' }; }) }; }
  /** The Crew form as the start of the year leaves it: built (in testing), every upcoming shift on it, the older forms closed. */
  function demoCrewBuilt(db, year, now) {
    var M = Core.buildModel(db, { year: year, now: now }), crew = Core.crewFormOf(db, year);
    db.Forms = db.Forms || []; db['Form Map'] = db['Form Map'] || [];
    if (!crew) {
      crew = { 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': 'demo-crew-' + year, 'Edit URL': '', 'Responder URL': 'https://forms.gle/demo-crew', State: 'Testing', 'Last Synced At': '', 'Workbook ID': 'demo' };
      db.Forms.forEach(function (f) { if (f['School Year'] === year && ['Games', 'Extra Dates', 'Skills Check-in'].indexOf(f['Form Group']) >= 0) f.State = 'Closed'; });
      db.Forms.push(crew);
    }
    Core.crewWants(M, db, crew['Form ID']).forEach(function (w, i) {
      if (w.q) return;
      var sh = w.shift; db['Form Map'].push({ 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': crew['Form ID'], 'Question ID': String(700000 + i), 'Shift Key': sh.key, 'Question Title': Core.crewQuestion(sh).title,
        'Work Start': sh.start, 'Work End': sh.end, 'Event Key': sh.eventKey, 'Added At': now });
    });
    return crew;
  }
  /** 2.42.0 (R-30, 1246): the crews (and their attendance and Work Log) of every crew shift after the pretend date are cleared. */
  function replayScenario(db, at) {
    var M = Core.buildModel(db, { now: at }), keys = {};
    M.shifts.forEach(function (s) { if (!s.cancelled && s.mode !== 'Everyone' && s.start && s.start > at) keys[s.key] = 1; });
    db.Assignments = (db.Assignments || []).filter(function (a) { return !keys[String(a['Shift Key'])] || (String(a['School Year'] || M.year) !== M.year); });
    db.Attendance = (db.Attendance || []).filter(function (a) { return !keys[String(a['Shift Key'])]; });
    db['Work Log'] = (db['Work Log'] || []).filter(function (a) { return !keys[String(a['Shift Key'])]; });
    dropFuture(db, at);
  }
  /** Scenario: a build that stopped part-way, as the app would find it the next morning. */
  function formFixScenario(db, at) {
    var year = settings(db)['Active School Year'], crew = demoCrewBuilt(db, year, at);
    var mine = db['Form Map'].filter(function (q) { return q['Form ID'] === crew['Form ID'] && String(q['Work Start']) > at; }).sort(function (a, b) { return String(a['Work Start']).localeCompare(String(b['Work Start'])); });
    var plant = { stray: [], gone: [], others: [{ id: 'demo-crew-extra', name: 'PiRaiders ' + year + ' Crew form' }] };
    mine.slice(-2).forEach(function (q) { plant.stray.push({ id: String(q['Question ID']), title: String(q['Question Title']), start: String(q['Work Start']).slice(0, 16) }); });  // the last two questions were added, never recorded
    db['Form Map'] = db['Form Map'].filter(function (q) { return !plant.stray.some(function (x) { return x.id === String(q['Question ID']); }); });
    if (mine[0]) plant.gone.push(String(mine[0]['Question ID']));  // and one was deleted in Google Forms
    setOne(db, 'Demo Crew Form', JSON.stringify(plant));
    var M = Core.buildModel(db, { year: year, now: at });
    setOne(db, Core.crewCheckKey(year), Core.crewCheckValue(Core.crewCheck(M, db, crew, demoCrewFacts(db, crew)), at));
  }
  function coverScenario(db, at) {
    var mo = at.slice(0, 7), M = Core.buildModel(db, { now: at }), posted = Core.addDays(at.slice(0, 10), -2) + 'T08:00:00', when = Core.addDays(at.slice(0, 10), -1) + 'T15:30:00';
    if (M.months.indexOf(mo) < 0) return;
    var ver = (db.Publications || []).filter(function (p) { return p.Month === mo && p.Kind === 'Published'; }).reduce(function (m, p) { return Math.max(m, +p.Version || 0); }, 0) + 1;
    db.Publications = (db.Publications || []).concat([{ 'Publication Key': Core.nextKey('Publications', db.Publications || []), 'School Year': M.year, Month: mo, Kind: 'Published', Version: ver, 'Recorded At': posted,
      Snapshot: Core.snapshot(M, mo), Hash: '', Notes: 'Posted to ParentSquare (preview)' }]);
    M = Core.buildModel(db, { now: at });
    // The first upcoming shift where someone is free to cover.
    var sh = null, a = null, cover = null;
    M.shifts.filter(function (s) { return s.month === mo && s.start > at && !s.cancelled && s.mode !== 'Everyone' && Core.crewOf(M, s).length >= 2; }).some(function (s) {
      return Core.crewOf(M, s).some(function (x) { var c = Core.coverCandidates(M, s, x.role, x.student, null)[0]; if (c) { sh = s; a = x; cover = c; } return !!c; });
    });
    if (!cover) return;
    db.Assignments.forEach(function (r) { if (r['Assignment Key'] === a.key) { r.Status = 'Removed'; r['Updated At'] = when; } });
    db.Assignments.push({ 'Assignment Key': Core.nextKey('Assignments', db.Assignments), 'School Year': M.year, 'Shift Key': sh.key, 'Role Key': a.role, 'Student Key': cover.key, 'Shadow Role': '', Status: 'Scheduled', Locked: false, Source: 'Manual',
      Notes: Core.coverNote(M, a.student), 'Created At': when, 'Updated At': when, 'Student Name': cover.name, 'Role Name': (M.roleByKey[a.role] || {}).name || a.role, 'Shift Label': sh.date + ' ' + sh.label });
    db['Availability Overrides'] = (db['Availability Overrides'] || []).concat([{ 'Override Key': Core.nextKey('Availability Overrides', db['Availability Overrides'] || []), 'School Year': M.year, 'Student Key': a.student, 'Shift Key': sh.key,
      Answer: 'Not Available', Channel: 'Other', Note: Core.coverMarkNote(ver, Core.weeklyName(M.studentByKey[cover.key]), 'texted me'), Status: 'Active', 'Recorded At': when, 'Resolved At': '' }]);
  }
  /** 2.34.0 (R-37): plant one of each fixable problem on upcoming crew events (works on either dataset). */
  function messyScenario(db, at) {
    var M = Core.buildModel(db, { now: at }), year = M.year, today = at.slice(0, 10);
    var evs = M.events.filter(function (e) { return !e.independent && !e.cancelled && !e.old && e.date >= today && e.shifts.length; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var row = function (k) { return db.Events.filter(function (r) { return r['Event Key'] === k; })[0]; };
    if (evs[0]) { row(evs[0].key).Venue = 'Wylie Stadium'; row(evs[0].key)['Import Note'] = 'Venue "Wylie Stadium" isn’t in Settings › General › Places › Venues yet.'; }
    if (evs[1]) row(evs[1].key).Venue = 'Wylie Stadium';
    if (evs[2]) row(evs[2].key).Tentative = true;
    if (evs[3]) row(evs[3].key).Tentative = true;
    if (evs[4]) row(evs[4].key)['Event Type'] = evs[4].type + 's';  // a typo
    var bc = evs.filter(function (e) { return e.broadcast; })[0];
    if (bc) row(bc.key)['Broadcast End Override'] = 'late';
    var t0 = evs[0] ? evs[0].type : Object.keys(M.types)[0];
    db['Crew Templates'] = (db['Crew Templates'] || []).concat([{ 'Event Type': t0, 'Role Key': 'DRONE', Included: true }]);
    if (evs[0]) {
      var ek = Core.nextKey('Events', db.Events), d = Core.addDays(evs[0].date, 1);
      db.Events.push(Object.assign({}, row(evs[0].key), { 'Event Key': ek, 'Event Date': d, 'Event Name': 'Booster Club Night', Venue: '', 'Import Note': '', 'Broadcast End Override': '', 'Broadcast Start Override': '', Tentative: false, 'Checks Hidden': '', 'Calendar ID': '', 'Created At': at, 'Updated At': at }));
      db['Form Map'] = (db['Form Map'] || []).concat([{ 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': 'demo-messy-form', 'Question ID': 'demo-q-gone', 'Shift Key': 'SH9990', 'Question Title': 'A shift that was deleted', 'Work Start': d + 'T18:00', 'Work End': d + 'T21:00', 'Event Key': ek, 'Added At': at }]);
    }
    var fac = (db.Settings || []).filter(function (x) { return x.Setting === 'Field Trip Faculty Count'; })[0];
    if (fac) fac.Value = 'two'; else db.Settings.push({ Setting: 'Field Trip Faculty Count', Value: 'two', Notes: '' });
  }
  /** 2.55.0 (R-78): the day the year scenario is on (this browser), and the data on that morning: everything due before it done the way
   * you'd do it (the replay's pretend owner), this year's made-up hiring in the spring. */
  var YEAR_DAY_KEY = 'piraiders.demo.yearday', yearDayCur = '';
  function yearDay() {
    var d = yearDayCur; if (!d) try { d = localStorage.getItem(YEAR_DAY_KEY) || ''; } catch (e) { d = ''; }
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= YearSim.FROM && d <= YearSim.TO ? d : '2026-08-03';
  }
  function yearScenario(db, at) {
    shiftHiring(db, HIRE_SHIFT);
    var y = YearSim.dayDb(db, at.slice(0, 10));
    Object.keys(db).forEach(function (k) { delete db[k]; }); Object.keys(y).forEach(function (k) { db[k] = y[k]; });
  }
  var scenCur = null;  // this visit's choice (QA: with the browser's storage blocked, a scenario still loads for this visit)
  function scenario() {
    var id = scenCur || 'usual';
    if (!scenCur) try { var v = JSON.parse(localStorage.getItem(SCEN_KEY) || 'null'); if (v && v.id) id = v.id; } catch (e) { /* storage unavailable */ }
    var sc = SCENARIOS.filter(function (x) { return x.id === id; })[0] || SCENARIOS[0];
    if (sc.id === 'year') { var yd = yearDay(); sc = Object.assign({}, sc, { at: yd + 'T07:00', day: yd,
      note: Core.fmtDate(yd, { year: true }) + ' at 7 AM. The whole school year is replayed: everything due before today is done the way you would do it (posts, attendance, ticks), and the app’s own checks happened on their days. The To-do shows what today and this week bring. Step a day or a week with ◀ ▶, or pick a date (Aug 1 to Jul 31). Hiring is in the spring.' }); return sc; }
    // 2.26.0: on Your data only, the usual preview is the moment of your export (a fixed date, so nothing goes stale), and a scenario's note
    // doesn't promise made-up data that isn't there.
    if (dataId() === 'real') {
      if (sc.id === 'usual' && window.DEMO_REAL_AT) return Object.assign({}, sc, { at: window.DEMO_REAL_AT, note: 'The moment of your export: ' + Core.fmtDate(window.DEMO_REAL_AT.slice(0, 10), { year: true }) + ', ' + Core.fmtTime(window.DEMO_REAL_AT.slice(11, 16)) + '.' });
      if (sc.noteReal) return Object.assign({}, sc, { note: sc.noteReal });
    }
    return sc;
  }
  /* The pretend clock: while a scenario is on, the page's "now" starts at its date and time on each visit (and runs on from there). */
  var RealDate = window.Date, clockOff = 0;
  function setClock(sc) {
    clockOff = 0;
    if (!sc || !sc.at) return;
    var p = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(sc.at), want = Date.UTC(+p[1], +p[2] - 1, +p[3], +p[4], +p[5]);
    // The Central wall clock at an instant, shifted by the difference; twice, so a date just after a clock change (Mar 14, Nov 7) lands on its hour (2.55.0 bug-check).
    var wall = function (t) { var o = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(Core.nowIn('America/Chicago', new RealDate(t))); return Date.UTC(+o[1], +o[2] - 1, +o[3], +o[4], +o[5]); };
    var at = want + (want - wall(want)); at = at + (want - wall(at));
    clockOff = at - RealDate.now();
  }
  (function installClock() {
    try {
      var Pretend = function () {
        var a = Array.prototype.slice.call(arguments);
        if (!(this instanceof Pretend)) return new RealDate(RealDate.now() + clockOff).toString();
        return a.length ? new (Function.prototype.bind.apply(RealDate, [null].concat(a)))() : new RealDate(RealDate.now() + clockOff);
      };
      Pretend.prototype = RealDate.prototype;
      Pretend.now = function () { return RealDate.now() + clockOff; };
      Pretend.UTC = RealDate.UTC; Pretend.parse = RealDate.parse;
      window.Date = Pretend;
      setClock(scenario());
    } catch (e) { clockOff = 0; }
  })();
  function load() {
    if (state) return state;
    try { var raw = localStorage.getItem(KEY); state = raw ? JSON.parse(raw) : null; } catch (e) { state = null; }
    if (!state || !state.db || state.seedVersion !== seedVer()) { state = seed(); state.seedVersion = seedVer(); }
    return state;
  }
  // Contact details typed into the preview live only for this visit: what is kept in the browser has the
  // sample values back (blank phone and personal email, the made-up ID), like the page never seeing them.
  function persist() {
    try {
      var keep = copy(state), seedIds = {};
      (baseDb().Students || []).forEach(function (r) { seedIds[r['Student Key']] = r['District Student ID'] || ''; });
      var seedSky = {}; (baseDb().Students || []).forEach(function (r) { seedSky[r['Student Key']] = r; });
      (keep.db.Students || []).forEach(function (r) { var o = seedSky[r['Student Key']] || {}; r.Phone = ''; r['Personal Email'] = ''; r['District Student ID'] = seedIds[r['Student Key']] || '';
        r['Employee Number'] = o['Employee Number'] || ''; r['Skyward Name'] = o['Skyward Name'] || ''; });  // 2.27.0: a real report read into the preview never stays in this browser
      if (keep.studentRecord && keep.studentRecord.changed) keep.studentRecord.changed = keep.studentRecord.changed.filter(function (c) { return !(c[0] === 'Students' && (HIDDEN.indexOf(c[2]) >= 0 || c[2] === 'Skyward Name')); });  // verification: a merge's filled-in phone or ID
      ((((keep.studentRecord || {}).removed) || {}).Students || []).forEach(function (r) { var o = seedSky[r['Student Key']] || {}; r.Phone = ''; r['Personal Email'] = ''; r['District Student ID'] = seedIds[r['Student Key']] || ''; r['Employee Number'] = o['Employee Number'] || ''; r['Skyward Name'] = o['Skyward Name'] || ''; });  // 2.61.1
      var seedApp = {}; (baseDb().Applicants || []).forEach(function (r) { seedApp[r['Applicant Key']] = r; });
      ((((keep.studentRecord || {}).removed) || {}).Applicants || []).forEach(function (r) { var o = seedApp[r['Applicant Key']] || {}; r['Personal Email'] = ''; r['Response Edit URL'] = ''; r.Phone = o.Phone || ''; r['District Student ID'] = o['District Student ID'] || ''; });  // 2.61.1
      (keep.db.Applicants || []).forEach(function (r) { var o = seedApp[r['Applicant Key']] || {}; r['Personal Email'] = ''; r['Response Edit URL'] = ''; r.Phone = o.Phone || ''; r['District Student ID'] = o['District Student ID'] || ''; });
      localStorage.setItem(KEY, JSON.stringify(keep));
    } catch (e) { /* storage unavailable: demo still works for this visit */ }
  }
  function scrubLog(rows) {  // same as scrubLog_ in Code.gs
    return rows.map(function (r) {
      var o = Object.assign({}, r);
      ['Before', 'After'].forEach(function (f) { if (o[f] && typeof o[f] === 'object') { var c = {}; Object.keys(o[f]).forEach(function (k) { if (HIDDEN.indexOf(k) < 0) c[k] = o[f][k]; }); o[f] = c; } });
      return o;
    });
  }
  /** Same as apiEmailCounts in Code.gs: how many addresses, never the addresses. */
  function counts(keys) {
    var want = {}, out = { students: 0, school: 0, personal: 0, both: 0, none: 0 }, ok = function (e) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(String(e || '').trim()); };
    (keys || []).forEach(function (k) { want[k] = 1; });
    (load().db.Students || []).forEach(function (s) {
      if (!want[s['Student Key']] || ['Active', 'Incoming'].indexOf(s.Status || 'Active') < 0) return;  // blank = Active; new hires (Incoming) too, as on the server
      out.students++; var a = ok(s['Student Email']), b = ok(s['Personal Email']);
      if (a) out.school++; if (b) out.personal++; out.both += (a ? 1 : 0) + (b && !(a && String(s['Personal Email']).trim().toLowerCase() === String(s['Student Email']).trim().toLowerCase()) ? 1 : 0); if (!a && !b) out.none++;
    });
    return out;
  }
  function reminderState() {
    var db = load().db, S = settings(db), o = Core.reminderOptions(S), M = Core.buildModel(db, { year: S['Active School Year'] }), plan = Core.reminderPlan(M, o);
    return { on: o.on, next: o.on ? Core.reminderNext(Core.nowIn('America/Chicago'), o, '') : '', last: demoReminderLast, students: plan.students.length, addresses: plan.students.length, forms: plan.forms, skip: plan.skip, fixed: '', plan: plan };
  }
  var demoShiftTest = false, demoSponsorSheet = null;
  function shiftCalDemo() {
    var db = load().db, S = settings(db), o = Core.shiftCalOptions(S), M = Core.buildModel(db, { year: S['Active School Year'] }), byKey = {};
    (db.Students || []).forEach(function (s) { byKey[s['Student Key']] = s; });
    var P = Core.shiftCalPlan(M, [], function (k) { return (byKey[k] || {})['Student Email'] || ''; });
    return { on: o.on, remind: o.remind, last: null, lastRemind: null, test: demoShiftTest, out: 0, waiting: o.on ? P.add.length : 0, noMail: o.on || o.remind ? P.noMail.length : 0, error: '', preview: true };
  }
  function weeklyState() {
    var o = Core.weeklyOptions(settings(load().db));
    return { on: o.on, next: o.on ? Core.weeklyNext(Core.nowIn('America/Chicago'), o.day, o.hour) : '', last: demoWeeklyLast, to: ['your Google account (preview)'], note: '', fixed: '' };
  }
  /* 2.13.0: the pretend PiRaiders Imports folder (made up; public schools only, no students). The calendar is the district's public one (2.13.1). */
  var DEMO_IMPORTS = [
    { id: 'demo-import-hbb-2627', name: 'PiRaiders import – High Girls Basketball 2026-27.csv', updated: '2026-10-08T16:40', text: [
      'Date,Event name,Type,Level,Opponent,Home school,Home or away,Venue,Starts,Ends,Coverage,Notes,Check',
      '2026-12-04,,Girls Basketball,Varsity,Rock Hill,Wylie High,Home,Montgomery Center Gym,6:30 PM,,Independent,,',
      '2027-01-12,,Girls Basketball,Varsity,Forney,Wylie High,Home,Montgomery Center Gym,5:30 PM,,Independent,,',
      '2027-01-19,,Girls Basketball,Varsity,Wylie East,Wylie High,Home,Montgomery Center Gym,5:30 PM,,Independent,Crosstown,',
      '2027-01-29,,Girls Basketball,Varsity,Royse City,Wylie High,Home,Montgomery Center Gym,,,Independent,,Time not on the schedule'].join('\n') },
    { id: 'demo-import-ews-2627', name: 'PiRaiders import – East Girls Soccer 2026-27.csv', updated: '2026-10-07T12:05', text: [
      'Date,Event name,Type,Level,Opponent,Home school,Home or away,Venue,Starts,Ends,Coverage,Notes,Check',
      '2027-01-12,,Girls Soccer,Varsity,Rowlett,Wylie East,Home,Sample district Stadium,7:00 PM,,Independent,,',
      '2027-01-26,,Girls Soccer,Varsity,Garland,Wylie East,Home,Sample district Stadium,7:00 PM,,Independent,,'].join('\n') },
    // 2.79.0 (R-103, 2050): a schedule PDF and a phone photo of one, read with made-up Claude answers (demoAiGames)
    { id: 'demo-import-pdf-mbb-2627', name: 'WEHS Boys Basketball 2026-27.pdf', kind: 'pdf', updated: '2026-10-08T18:10' },
    { id: 'demo-import-img-vb-2627', name: 'Volleyball playoffs (photo).jpg', kind: 'image', updated: '2026-10-08T18:30' },
    // 2.40.0 (R-52): what the PiRaiders contacts skill writes (made-up coaches): one changed, one new head coach (replaces Jamie Fox), one new sport
    { id: 'demo-import-coaches-2627', name: 'PiRaiders contacts – head coaches 2026-27.csv', updated: '2026-10-08T17:20', text: [
      'Name,Title,School,Email,Work Phone,Event Type,Events,Dates,Files,Check Each Year,Source,Notes',
      'Avery Kim,Head coach,High,avery.kim@staff.example.org,972-555-0199,Volleyball,,Yes,No,Yes,example.invalid (sample),',
      'Blake Moreno,Head coach,East,blake.moreno@staff.example.org,,Volleyball,,Yes,No,Yes,example.invalid (sample),Email not on the page: blank',
      'Quinn Rivera,Head coach,High,quinn.rivera@staff.example.org,972-555-0119,Women\'s Basketball,,Yes,No,Yes,example.invalid (sample),',
      'Harper Wells,Head coach,East,harper.wells@staff.example.org,,Tennis,,Yes,No,Yes,example.invalid (sample),'].join('\n') },
    { id: 'demo-import-gear', name: 'Broadcast gear list (sample).csv', updated: '2026-10-08T18:30', text: [  // 2.51.0 (R-71): Add items from a file… (made up)
      'Item,Category,Used for,Location,Make/Model,Serial #,Asset Tag,Purchase Date,Price',
      'Camera 1,Camera,Crew,Control room,Sample Cam PX-300,SN-PX300-0141,WISD-55001,8/15/2022,2400',
      'Camera 2,Camera,Crew,Control room,Sample Cam PX-300,SN-PX300-0142,WISD-55002,8/15/2022,2400',
      'TriCaster,Computer,Crew,Control room,Sample Switcher 410,SN-SW410-0009,WISD-55010,7/1/2021,9800',
      'Replay computer,Computer,Crew,Control room,Sample Replay 2,SN-RP2-0033,WISD-55011,7/1/2021,3100',
      'Headset 1,Headset,Crew,Control room,Sample Comms H2,,,,',
      'XLR cables,Cable,Crew,Control room,,,,,'].join('\n') },
    { id: 'demo-import-sponsors', name: 'Sponsors 2026-27 (sample).csv', updated: '2026-10-08T18:00', text: [  // 2.46.0 (R-56): Add sponsors from a file… (made up)
      'Name,Kind,School,Contact,Email,Work Phone,Notes',
      'Corner Coffee,Sponsor,East,Robin Hale,robin@corner.example.org,972-555-0141,Back after a year off',
      'Lakeside Dental,Sponsor,High,Dr. Ames,ames@lakeside.example.org,,Blue logo only',
      'Band Boosters,Organization,High,Sam Reed,sam.reed@boosters.example.org,,Fundraiser reads',
      'Riverside Auto,Sponsor,,Jo Park,jo@riverside.example.org,972-555-0177,'].join('\n') },
    { id: 'demo-import-coaches-xlsx', name: 'Coaches by school (sample).xlsx', kind: 'excel', updated: '2026-10-08T19:10', tabs: {  // 2.78.0 (R-98, 2019): a workbook with two tabs asks which
      High: ['Name,Title,School,Email,Work Phone,Event Type,Events,Dates,Files,Check Each Year,Source,Notes', 'Rowan Tate,Athletic coordinator,High,rowan.tate@staff.example.org,,,,Yes,No,Yes,example.invalid (sample),'].join('\n'),
      East: ['Name,Title,School,Email,Work Phone,Event Type,Events,Dates,Files,Check Each Year,Source,Notes', 'Sage Brandt,Athletic coordinator,East,sage.brandt@staff.example.org,,,,Yes,No,Yes,example.invalid (sample),'].join('\n') } }
  ];
  /** 2.78.0 (R-98, 2017, 2019): as Imports.gs importsOpen_: p = { id } or { url } (the preview reads a link that names one of its own sample
   * files; any other link can't be read here) and { tab }. A file with two tabs comes back { needTab, tabs } until a tab is picked. */
  /** R-141: the preview's PiRaiders Imports › Done, as file ids (kept with the rest of the preview's state). */
  function demoDone() { var s = load(); s.importsDone = s.importsDone || {}; return s.importsDone; }
  function demoImportOpen(p) {
    if (typeof p === 'string') p = { id: p };
    p = p || {};
    var url = String(p.url || '').trim(), id = String(p.id || '') || (url ? Core.driveFileId(url) || (DEMO_IMPORTS.filter(function (x) { return url.indexOf(x.id) >= 0; })[0] || {}).id || '' : '');
    var f = DEMO_IMPORTS.filter(function (x) { return x.id === id; })[0];
    if (!f) throw new Error(url ? 'Preview: a pasted link is read in Apps Script. Here, pick a file from the list (or paste the link of one of them).' : 'That file isn’t in your PiRaiders Imports folder any more.');
    var out = { id: f.id, name: f.name, kind: f.kind || 'csv', link: !p.id, tabs: [] };
    if (f.kind === 'pdf' || f.kind === 'image') { if (!p.claude) throw new Error(f.name + ' isn’t a CSV file, a Google Sheet or an Excel file.'); out.claude = f.kind; return out; }  // 2.79.0 (R-103)
    if (f.tabs) {
      out.tabs = Object.keys(f.tabs).map(function (k) { return { name: k, rows: f.tabs[k].split('\n').length }; });
      if (!p.tab) { out.needTab = true; return out; }
      if (!f.tabs[p.tab]) throw new Error(f.name + ' has no tab named ' + p.tab + ' any more.');
      out.tab = String(p.tab); out.grid = Core.parsePasted(f.tabs[p.tab]); return out;
    }
    out.grid = Core.parsePasted(f.text); return out;
  }
  function demoAskTab(g) { return { needTab: true, id: g.id, name: g.name, kind: g.kind, link: g.link, tabs: g.tabs }; }
  /** 2.79.0 (R-103, 2050): made-up games, as Claude would copy them (every line, JV and away included; one it wasn't sure of). */
  function demoAiGames(f) {
    var g = function (date, time, opp, ha, venue, level, note, unsure) { return { date: date, time: time, opponent: opp, home_away: ha, venue: venue, level: level, note: note || '', unsure: unsure || '' }; };
    if (f.kind === 'image') return [g('2026-11-03', '6:00 PM', 'Rockwall', 'home', '', 'Varsity', 'Bi-district'), g('2026-11-06', '', 'Lovejoy', 'neutral', 'Allen ISD', 'Varsity', 'Area round', 'time cut off in the photo')];
    return [g('2026-11-17', '5:30 PM', 'Sachse', 'home', '', 'JV'), g('2026-11-17', '7:00 PM', 'Sachse', 'home', '', 'Varsity'),
      g('2026-11-21', '7:00 PM', 'Rowlett', 'away', 'Rowlett HS', 'Varsity'), g('2026-12-08', '7:00 PM', 'Garland', 'home', '', 'Varsity', 'Senior Night'),
      g('2027-01-09', '7:00 PM', 'Wylie', 'home', '', 'Varsity', 'Crosstown'), g('2027-01-16', '7:30 PM', 'Naaman Forest', 'home', '', 'Varsity', '', 'opponent hard to read')];
  }
  /** 2.79.0 (R-102): the preview's stand-in for Claude: the greeting, the instructions and the sign-off off by simple rules. */
  function demoRead(t) {
    var lines = t.split('\n'), out = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (/^(thanks|thank you|best|sincerely|regards|cheers|--)/i.test(l)) break;
      if (!l || /^(hi|hello|dear|hey|good (morning|afternoon))\b/i.test(l) || /^(please|can you|could you) (read|play|run)/i.test(l) || /^(from|sent|to|subject|cc):/i.test(l)) continue;
      out.push(l);
    }
    return out.join('\n');
  }
  function demoCut(t, words) {
    var parts = t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/), out = '';
    parts.some(function (s) { var next = (out + ' ' + s.trim()).trim(); if (next.split(' ').length > words) return true; out = next; return false; });
    return out || t.split(' ').slice(0, words).join(' ');
  }
  /** 2.78.0 (R-98, 2020): Undo import's own part (the students' numbers before), as the server keeps it in Script Properties: never saved. */
  var demoHoursUndoSecret = null;
  /** 2.13.1: a copy of the district's public varsity calendar (tests/fixtures/wylie-varsity.ics, built into DEMO_ICS). */
  /** 2.27.0: the report's rows from { pdf: base64 } or { text }, as Hours.gs does it. */
  /** Backlog B-08: a Skyward import or its Undo writes one Change Log line, as Hours.gs does (the summary only: counts, no names). */
  function demoHoursLog(db, now, batch, action, msg, tail) {
    db['Change Log'] = (db['Change Log'] || []).concat([{ 'Change ID': 'CH' + String(now).replace(/\D/g, '').slice(2, 14) + tail, 'Batch ID': batch, Timestamp: String(now).slice(0, 16) + ':00', User: 'you (demo)',
      'School Year': settings(db)['Active School Year'], Action: action, Table: 'Skyward Hours', 'Record Key': '', Summary: msg, Before: '', After: '' }]);
  }
  function demoHoursRows(p) {
    p = p || {}; var lines;
    if (p.pdf) { var bin = atob(String(p.pdf)), bytes = new Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) & 255; lines = Core.pdfLines(bytes); }
    else lines = String(p.text || '').split(/\r?\n/);
    var got = Core.skywardRows(lines);
    if (!got.rows.length) throw new Error(p.pdf ? 'No timesheet weeks found in that PDF. Is it Skyward’s Timesheet Weeks report?' : 'No timesheet weeks found in that text. Copy the whole report from the PDF and paste it again.');
    return shieldRows(got);
  }
  /** The preview never keeps a real last name or employee number (2.27.0, decision 822): a report you choose here is shortened to
   * "L., First" (the way the preview's students are) and each employee number becomes the one on file for that name, or a made-up one. */
  /** The preview's own secret for employee-number codes (like PR_HOURS_SALT on the server), kept in this browser. */
  var hSalt = null;
  function demoSalt() {
    if (hSalt) return hSalt;
    try { hSalt = localStorage.getItem('piraiders.demo.hsalt'); } catch (e) { hSalt = null; }
    if (!hSalt) { hSalt = String(Math.random()).slice(2) + String(Math.random()).slice(2); try { localStorage.setItem('piraiders.demo.hsalt', hSalt); } catch (e) { /* in memory only */ } }
    return hSalt;
  }
  function shieldRows(got) {
    var db = load().db, byName = {}, used = {}, memo = {};
    (db.Students || []).forEach(function (s) { var n = String(s['Skyward Name'] || ''); if (n && s['Employee Number']) byName[n] = String(s['Employee Number']); });
    got.rows.forEach(function (r) {
      var parts = String(r.name).split(','), last = parts[0].replace(/[^A-Za-z\u00C0-\u024F]/g, ''), first = String(parts.slice(1).join(' ')).trim().split(/\s+/)[0] || '';
      r.name = (last ? last.charAt(0).toUpperCase() + '.' : '?') + ', ' + first;
      if (!memo[r.emp]) { var on = byName[r.name]; memo[r.emp] = on && !used[on] ? on : '8' + String(parseInt(Core.hashText('demo|' + demoSalt() + '|' + r.emp).slice(0, 7), 16)).slice(-5); used[memo[r.emp]] = 1; }
      r.emp = memo[r.emp];
    });
    return got;
  }
  /** A sample report in Skyward's layout from the preview's students and weeks (made-up employee numbers, 9000xx). */
  function demoSkywardText() {
    var db = load().db, mdy = function (d) { return d.slice(5, 7) + '/' + d.slice(8, 10) + '/' + d.slice(0, 4); }, out = ['Timesheet Weeks', 'Full Name\tEmp Nbr\tStart Date\tEnd Date\tManual Edits\tStatus\tTotal\tTotal In\tTime Off\tHoliday'];
    var stu = {}; (db.Students || []).forEach(function (s) { stu[s['Student Key']] = s; });
    var rows = db['Skyward Hours'] || [];
    if (!rows.length) {  // the Demo mix has no Skyward weeks: make a report from what was planned, a few minutes off here and there
      var M = Core.buildModel(db, { now: Core.nowIn('America/Chicago') }), P = Core.hoursPlanned(M);
      rows = Object.keys(P).filter(function (k) { return P[k].week <= M.now.slice(0, 10); }).map(function (k, i) { var w = P[k], h = Math.max(0, w.planned + ((parseInt(Core.hashText(k).slice(0, 4), 16) % 61) - 30) / 60);
        return { 'Student Key': w.student, 'Week Start': w.week, 'Week End': Core.addDays(w.week, 6), Status: i % 37 === 5 ? 'Unsubmitted' : 'Approved', 'Manual Edits': i % 11 === 3 ? 'TRUE' : 'FALSE', 'Total In': h, Total: h }; });
    }
    rows.slice().sort(function (a, b) { return String(a['Student Key']).localeCompare(String(b['Student Key'])) || String(a['Week Start']).localeCompare(String(b['Week Start'])); }).forEach(function (r) {
      var s = stu[r['Student Key']]; if (!s) return;
      var name = s['Skyward Name'] || ((s['Last Name'] || 'Student') + ', ' + (s['First Name'] || String(s['Scheduling Name'] || '').split(' ')[0]));
      var emp = s['Employee Number'] || ('9000' + String(r['Student Key']).replace(/\D/g, '').slice(-2));
      out.push([name, emp, mdy(String(r['Week Start'])), mdy(String(r['Week End'])), Core.bool(r['Manual Edits']) ? 'True' : 'False', r.Status || 'Approved', Core.fmtHM(r.Total), Core.fmtHM(r['Total In']), Core.fmtHM(r['Time Off'] || 0), Core.fmtHM(r.Holiday || 0)].join('\t'));
    });
    return out.join('\n');
  }
  /** 2.50.0 (R-70): a made-up copy of the district's District Dates calendar (tests/fixtures/wylie-district-dates.ics, built into DEMO_DISTRICT_ICS). */
  function demoDistrictIcs() { return (typeof window !== 'undefined' && window.DEMO_DISTRICT_ICS) || 'BEGIN:VCALENDAR\r\nEND:VCALENDAR'; }
  function demoIcs() { return (typeof window !== 'undefined' && window.DEMO_ICS) || 'BEGIN:VCALENDAR\r\nEND:VCALENDAR'; }
  /** 2.29.0: the Import data sample (made-up 2024-25 data, tools/old_demo.js), read the way Backups.gs reads a Sheet. */
  function demoOldFile(p) {
    p = p || {};
    if (!p.sample || typeof window === 'undefined' || !window.DEMO_OLD_FILE) throw new Error('In the preview, use the sample file. In Apps Script a Google Sheet in PiRaiders Imports, or its link, works.');
    var f = Core.dataFileRows(window.DEMO_OLD_FILE, null); f.name = 'PiRaiders old data (sample)'; return f;
  }
  function demoAiState() { return { preview: true, hasKey: true, last4: '••demo', month: Core.aiMonth(demoAiLog, Core.nowIn('America/Chicago')), recent: demoAiLog.slice(-20).reverse().map(function (r) { return { when: r.When, feature: r.Feature, model: Core.aiModelLabel(r.Model), seconds: r.Seconds, cost: r.Cost, result: r.Result, note: r.Note }; }) }; }
  /* 2.64.0 (R-87): the preview's pretend Drive for Import media and scripts…. Every name is made up or a generic file name; no student data. */
  var DEMO_IMPORT_LIST = [['File', 'Goes on', 'Kind', 'Plays as', 'Slot', 'Runs at', 'Note'],
    ['0. 2026 Script MTP', '2026-08-14 High vs Princeton', 'Script', '', '', '', 'Meet the Pirates after the scrimmage'],
    ['0. 26 MTP Run of Show', '2026-08-14 High vs Princeton', 'Run of show', '', '', '', ''],
    ['East scripts (sample)', 'East Football', 'Contact', '', 'Scripts', '', 'east.scripts@example.com'],  // 2.89.0: not the preview's student domain (example.org), or the save refuses them (imports now save at once)
    ['High scripts (sample)', 'High Football', 'Contact', '', 'Scripts', '', 'high.scripts@example.com']];
  function demoAvTab(rows) {  // [section] or [clock, time, event, display, audio, len, yellow]
    var values = [['Friday'], ['Kick Off: 7:00 PM'], [], ['CLOCK TIME', 'TIME', 'EVENT', 'DISPLAY', 'AUDIO', 'SEGMENT', 'NOTES']], bgs = values.map(function () { return []; });
    rows.forEach(function (r) { if (r.length === 1) { values.push([r[0]]); bgs.push(['#ffffff']); } else { values.push(r.slice(0, 6)); bgs.push(r[6] ? ['#ffff00', '#ffff00', '#ffff00'] : ['#ffffff']); } });
    return { y: Core.avSheetRows(values, bgs), rd: Core.avSheetRundown(values, bgs) };  // 2.69.0 (R-97): the whole tab as run of show data too
  }
  var demoDriveCache = null;
  /** 2.111.0 (R-125 part 2): a made-up logo: a round badge in a colour from its id, with the code (the end of the id) on it. Never a real logo. */
  /** R-158 part 1: a board button's made-up first picture, a 16:9 tile in a colour from its id (the preview has no Drive). */
  function demoTileSvg(id) {
    var h = 0; for (var i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) % 360;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="72" viewBox="0 0 128 72"><rect width="128" height="72" fill="hsl(' + h + ',45%,30%)"/><rect x="8" y="8" width="112" height="56" rx="4" fill="none" stroke="hsl(' + h + ',60%,70%)" stroke-width="2"/>' +
      '<path d="M20 56l22-22 16 16 12-10 22 16z" fill="hsl(' + h + ',50%,55%)"/><circle cx="96" cy="24" r="8" fill="hsl(' + ((h + 40) % 360) + ',70%,65%)"/></svg>';
    return 'data:image/svg+xml;base64,' + btoa(svg);
  }
  /** Organize logos… in the preview: made-up files in a pretend Drive (kept until a reload) go through the real plan (Core.logoFilePlan). */
  var demoLogoFiles = null, demoLogoRun = null;
  function demoLogoOrg(p) {
    var s = load(), db = s.db, S = settings(db), M = Core.buildModel(db, { year: S['Active School Year'], now: Core.nowIn('America/Chicago').slice(0, 16) }), home = 'demo-logos-home', org = 'demo-logos-org', msg = '', n = 0;
    if (!demoLogoFiles) demoLogoFiles = { 'demo-logo-bg01': { name: 'Background.png', parent: 'demo-logos' }, 'demo-logo-bg02': { name: 'District 9-6A banner.png', parent: 'demo-logos-raw' }, 'demo-logo-old1': { name: 'Old scoreboard logo.png', parent: home } };
    var F = demoLogoFiles;
    M.schools.forEach(function (x) { [[Core.schoolLogo(x), ' logo.png'], [Core.girlsLogo(x), ' girls logo.png']].forEach(function (l) { if (l[0] && l[0].id && !F[l[0].id]) F[l[0].id] = { name: x.name + l[1], parent: 'demo-logos' }; }); });
    var plan = function () {
      var files = {}; Object.keys(F).forEach(function (id) { files[id] = { id: id, name: F[id].name, mime: 'image/png', parent: F[id].parent, owned: true }; });
      return Core.logoFilePlan(M, { home: home, files: files, folders: [[home, 'Logos', true], ['demo-logos', '6A School Logos › Logos Edit-assets', true], ['demo-logos-raw', '6A School Logos › Unedited', false]].map(function (d) {
        return { id: d[0], name: d[1], on: d[2], files: Object.keys(files).filter(function (id) { return files[id].parent === d[0]; }).map(function (id) { return files[id]; }) }; }) });
    };
    if (p.move) {
      var P = plan(), run = []; var go = function (id, to, name) { run.push([id, F[id].parent, F[id].name]); F[id] = { name: name, parent: to }; n++; };
      P.logos.forEach(function (x) { go(x.id, home, x.to); });
      P.folders.forEach(function (d) { if ((p.folders || []).indexOf(d.id) >= 0) d.files.forEach(function (f) { go(f.id, org, f.name); }); });
      if (n) demoLogoRun = { at: Core.nowIn('America/Chicago').slice(0, 16), items: run };
      msg = 'Preview: in Apps Script this organizes ' + Core.plural(n, 'file') + ' in your Drive.';
    } else if (p.undo) {
      if (!demoLogoRun) throw new Error('There is nothing to undo.');
      demoLogoRun.items.forEach(function (x) { F[x[0]] = { name: x[2], parent: x[1] }; n++; }); demoLogoRun = null;
      msg = 'Preview: put ' + Core.plural(n, 'file') + ' back.';
    }
    var res = { left: 0, moved: n, message: msg, folder: { name: 'Logos', where: 'PiRaiders › Logos', url: '' }, plan: plan(), more: 0, shared: false, undo: demoLogoRun ? { at: demoLogoRun.at, count: demoLogoRun.items.length } : null };
    return p.move || p.undo ? Object.assign(view(p.year || ''), res) : res;
  }
  function demoLogoSvg(id) {
    var code = String(id || '').replace(/^demo-logo-/, '').replace(/^(new|link)\d+$/, 'NEW').replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase() || 'LOGO', h = 0;
    for (var i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) % 360;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><circle cx="48" cy="48" r="45" fill="hsl(' + h + ',55%,38%)" stroke="hsl(' + h + ',55%,22%)" stroke-width="4"/>' +
      '<text x="48" y="56" font-family="Arial,Helvetica,sans-serif" font-size="' + (code.length > 3 ? 20 : 26) + '" font-weight="700" fill="#fff" text-anchor="middle">' + code + '</text></svg>';
    return 'data:image/svg+xml;base64,' + btoa(svg);
  }
  /** R-166 part 2: the preview's training pictures, drawn (a replay panel, a score bug, a lower third); made up, no people. */
  function demoTrainPic(id) {
    var k = String(id).replace(/^demo-trn-pic-/, ''), body;
    if (k === 'replay-panel') body = '<rect x="20" y="30" width="360" height="160" rx="12" fill="#2b3442"/><rect x="40" y="50" width="140" height="80" rx="6" fill="#0d1520"/><rect x="200" y="50" width="160" height="80" rx="6" fill="#0d1520"/>' +
      '<circle cx="110" cy="160" r="22" fill="#4a5568" stroke="#a0aec0" stroke-width="3"/><rect x="200" y="148" width="40" height="24" rx="4" fill="#c53030"/><rect x="250" y="148" width="40" height="24" rx="4" fill="#2f855a"/><rect x="310" y="140" width="12" height="40" rx="4" fill="#cbd5e0"/>' +
      '<text x="110" y="96" fill="#9fb3c8" font-size="13" text-anchor="middle" font-family="Arial">HIGH CAM</text><text x="280" y="96" fill="#9fb3c8" font-size="13" text-anchor="middle" font-family="Arial">END ZONE</text>';
    else if (k === 'score-bug') body = '<rect x="20" y="80" width="360" height="60" rx="8" fill="#1d3b6f"/><rect x="20" y="80" width="90" height="60" rx="8" fill="#7a1f2b"/><text x="65" y="118" fill="#fff" font-size="22" font-weight="700" text-anchor="middle" font-family="Arial">HOME</text>' +
      '<text x="140" y="120" fill="#fff" font-size="26" font-weight="700" font-family="Arial">21</text><text x="190" y="120" fill="#cbd5e0" font-size="18" font-family="Arial">AWAY 14</text><text x="290" y="106" fill="#f2c14e" font-size="16" font-family="Arial">Q3 4:12</text><text x="290" y="128" fill="#fff" font-size="14" font-family="Arial">2nd &amp; 7</text>';
    else body = '<rect x="20" y="20" width="360" height="180" rx="8" fill="#3a4a5e"/><rect x="40" y="140" width="250" height="44" rx="4" fill="#1d3b6f"/><rect x="40" y="140" width="8" height="44" fill="#f2c14e"/>' +
      '<text x="60" y="160" fill="#fff" font-size="16" font-weight="700" font-family="Arial">NAME OF THE COACH</text><text x="60" y="178" fill="#cbd5e0" font-size="12" font-family="Arial">Head coach · sample</text>';
    return 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220" viewBox="0 0 400 220"><rect width="400" height="220" fill="#e2e8f0"/>' + body + '</svg>');
  }
  function demoImportDrive() {
    if (demoDriveCache) return demoDriveCache;
    var n = 0, byId = {}, V = 'video/mp4', P = 'image/png', G = 'application/vnd.google-apps.document', X = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', SH = 'application/vnd.google-apps.spreadsheet', A = 'audio/mpeg';
    var file = function (name, mime, created, extra) { n++; var f = Object.assign({ id: 'demo-imp-' + ('0000' + n).slice(-4) + 'abcdef', name: name, mime: mime, created: created || '2026-08-10' }, extra || {}); byId[f.id] = f; return f; };
    var fold = function (name, kids, id) { var f = { id: id || 'demo-fold-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: name, kids: kids }; byId[f.id] = f; kids.forEach(function (k) { k.parent = f; }); return f; };
    var tabs = [
      { name: '918 WHS vs. Sachse', gid: '101', rows: demoAvTab([['Pregame'], ['40:00', '18:20', 'Cheerleader Video', 'VIDEO', 'VIDEO', '', 1], ['6:00', '18:54', 'WHS Football Video', 'Video', 'Video', '1:36', 1], ['1st Quarter'], ['0:00', '', 'Jake’s', 'Video', 'Video', ':30', 1], ['2nd Quarter'], ['0:00', '', 'Craft and Vendor Fair', 'PA', 'Graphic', ':30', 1], ['Half Time'], ['Immediately After Sachse Band', '', 'That Wylie Band Walk On Video', 'Video', 'Video', '1:00', 1], ['Immediately After WEHS Ban', '', 'Jake’s', 'Video', 'Video', ':30', 1]]) },
      { name: '109 WHS vs. WEHS', gid: '102', rows: demoAvTab([['Pregame'], ['6:00', '18:54', 'PIRATE Hype Video', 'Video', 'Video', '', 1], ['1st Quarter'], ['0:00', '', 'CoCo Scrimp', 'Video', 'Video', ':30', 1], ['2nd Quarter'], ['0:00', '', 'Craft and Vendor Fair', 'PA', 'Graphic', ':30', 1], ['Half Time'], ['Immediately After WEHS Band', '', 'TWB Walk On Video', 'Video', 'Viceo', '1:00', 1], ['Immediately After WHS Band', '', 'CoCo Shrimp', 'Video', 'Video', ':30', 1]]) },
      { name: '1015 WEHS vs. Rowlett', gid: '103', rows: demoAvTab([['Pregame'], ['10:00', '17:20', 'WHES Cheer Video', 'VIDEO', 'VIDEO', '1:03', 1], ['6:00', '17:24', 'WEHS Runout Video', 'Video', 'Video', '1:15', 1], ['1st Quarter'], ['0:00', '', 'Napoli’s', 'Video', 'Video', ':30', 1], ['Half Time'], ['Immediately after RHS Band', '', 'Pride of the East Band Video', 'Video', 'Video', '1:00', 1], ['Immediately WEHS Band', '', 'Napoli’s', 'Video', 'Video', ':30', 1]]) },
      { name: '1029 WEHS vs. Sachse', gid: '104', rows: demoAvTab([['Pregame'], ['8:00', '18:52', 'Cheerleader Video', 'Live', 'PA', '1:03', 1], ['1st Quarter'], ['0:00', '', 'Lazy Dog', 'Graphic', 'PA Read', ':30', 1], ['2nd Quarter'], ['0:00', '', 'Veteran’s Day Program Promo', 'Graphic', 'PA Read', ':30', 1], ['Half Time'], ['Immediately after Sachse Band', '', 'Pride of the East Video', 'Video', 'Video', '1:00', 1], ['Immediately WEHS Band', '', 'Lazy Dog', 'Graphic', 'PA Read', ':30', 1]]) },
      { name: '1113 WEHS PLAYOFF vs.', gid: '105', rows: demoAvTab([['1st Quarter'], ['0:00', '', 'Chiloso', 'Video', 'Video', ':30', 1]]) }];
    tabs = tabs.map(function (t) { return { name: t.name, gid: t.gid, rows: t.rows.y, rundown: t.rows.rd }; });
    var root = fold('Stadium Playback (sample)', [
      fold('Ads', [file('Napolis.mp4', V, '2026-10-06'), file('Lazy Dog.png', P, '2026-10-20', { copy: '' }), file('WHS Craft and Vendor Fair.png', P, '2026-09-01'), file('2026/2027-Football Announcement: WHS Craft & Vendor Fair', G, '2026-09-01', { copy: 'Wylie friends and neighbors, please mark your calendars for the Wylie High School Craft & Vendor Fair on Saturday, October 24 from 9am to 4pm. Shop small and support local businesses!' }),
        file('CoCo Shrimp.mp4', V, '2026-10-01'), file('Jakes.mp4', V, '2026-09-14'), file('Veterans Day Program Promo.png', P, '2026-10-20'), fold('Pei Wei', [file('PeiWei 30.mp4', V, '2026-10-19')]), fold('1x', []), file('desktop.ini', 'text/plain')]),
      fold('Hype Videos', [file('Wylie East HS Football 2026-2027 Hype Video 4K.mp4', V, '2026-08-18'), file('Wylie HS Football Hype Video 2026-2027 4K.mp4', V, '2026-08-06'), file('Wylie HS Cheer Hype Video 2026-2027 4K.mp4', V, '2026-08-16'), file('Wylie East HS Cheer Hype Video 2026-2027 4K.mp4', V, '2026-08-20')]),
      fold('Band Night 2026', [file('Band Night Script 2026', SH, '2026-09-20'), file('000 Pregame Montage.mp4', V, '2026-09-25')]),
      fold('MTP 2026', [file('1. The Star-Spangled Banner.mp3', A, '2026-08-10'), file('2.SWAGSURF.mp3', A, '2026-08-10'), file('That Wylie Band Walk On Video 2026.mp4', V, '2026-08-12')]),
      fold('WMI 2026', [file('000 Welcome.png', P, '2026-09-20'), file('001 Heritage.png', P, '2026-09-20'), file('001 Sherman.png', P, '2026-09-20')]),
      fold('Scripts 2026', [file('HORNSCRIPT26.docx', X, '2026-09-08'), file('PREGAMESACHSE.docx', X, '2026-09-16'), file('PREGAMEWYLIEEAST26.docx', X, '2026-10-06'), file('PREGAMENG2026.docx', X, '2026-10-20'), file('PREGAMEROWLETT.docx', X, '2026-10-28'),
        file('8/20/26- Meet The Raider', G, '2026-08-18'), file('9/11 - vs Royse City', G, '2026-09-09'), file('9/25/26- Senior Night/HOCO', G, '2026-09-23'), file('10/15/26- Fall Break Game vs. Rowlett', G, '2026-10-12', { owner: { name: 'Pat Example', email: 'pat.example@staff.example.org' } }), file('10/29/26- Future Raider Night', G, '2026-10-27'),
        file('Football - September 11th PA.docx', X, '2026-09-09', { copy: 'Ladies and gentlemen, tonight we remember the lives lost on September 11, 2001, and honor the first responders who answered the call.' }), file('0. 2026 Script MTP', G, '2026-08-10'), file('0. 26 MTP Run of Show', G, '2026-08-10'), file('Wylie Marching Invitational 2026.docx', X, '2026-09-15')]),
      file('2026 Football AV Run of Shows', SH, '2026-08-25', { tabs: tabs })], 'demo-fold-stadium');
    var list = file('PiRaiders import list (sample)', SH, '2026-11-06'); list.id = 'demo-file-list'; byId['demo-file-list'] = list;
    var top = fold('PiRaiders (sample)', [root, list], 'demo-fold-top');
    // R-166 part 1 (2939): PiRaiders › Training, kept apart from the import sample (Pick from Drive… doesn't list it)
    // R-166 part 2 (2940): three made-up pictures in Pictures (fixed ids, outside the import sample's numbering; drawn by demoTrainPic)
    var pic = function (name, id) { var f = { id: id, name: name, mime: P, created: '2026-07-30' }; byId[id] = f; return f; };
    fold('Training', [fold('Pictures', [pic('replay-panel.png', 'demo-trn-pic-replay-panel'), pic('score-bug.png', 'demo-trn-pic-score-bug'), pic('lower-third.png', 'demo-trn-pic-lower-third')], 'demo-fold-training-pictures'), file('Camera checklist (sample)', G, '2026-07-30'), file('Replay cheat sheet (sample)', G, '2026-07-30'),
      file('Clip marking demo (sample).mp4', V, '2026-07-31'), file('Graphics templates (sample)', 'application/vnd.google-apps.presentation', '2026-08-01')], 'demo-fold-training');
    var url = function (f) { return f.kids ? 'https://drive.google.com/drive/folders/' + f.id : f.mime === SH ? 'https://docs.google.com/spreadsheets/d/' + f.id + '/edit' : f.mime === G ? 'https://docs.google.com/document/d/' + f.id + '/edit' : 'https://drive.google.com/file/d/' + f.id + '/view'; };
    var folderOf = function (v) { var id = Core.driveFolderId(String(v || '')) || String(v || ''); return byId[id] && byId[id].kids ? byId[id] : null; };
    demoDriveCache = {
      byId: byId, url: url, folderOf: folderOf,
      item: function (f, path) { var it = { id: f.id, name: f.name, mime: f.mime, url: url(f), path: path, created: f.created || '', size: 0, refused: '' }; if (f.tabs) it.tabs = f.tabs; if (f.copy !== undefined) it.copy = f.copy; if (f.owner) it.owner = f.owner; return it; },
      walk: function (f, path, push) { f.kids.forEach(function (k) { if (k.kids) demoDriveCache.walk(k, path.concat([k.name]), push); else push(k, path); }); },
      browse: function (v) {
        var f = v ? folderOf(v) : top; if (!f) return { message: 'Preview: that folder isn’t in the sample Drive. Open the folders shown here.' };
        return { folder: { id: f.id, name: f.name, url: url(f) }, up: f.parent ? { id: f.parent.id, name: f.parent.name } : null,
          folders: f.kids.filter(function (k) { return k.kids; }).map(function (k) { return { id: k.id, name: k.name }; }),
          files: f.kids.filter(function (k) { return !k.kids; }).map(function (k) { return { id: k.id, name: k.name, mime: k.mime, url: url(k), refused: '' }; }) };
      }
    };
    return demoDriveCache;
  }
  function later(fn, ms) { return new Promise(function (res, rej) { setTimeout(function () { try { res(fn()); } catch (e) { rej(e); } }, ms || 140); }); }
  function settings(db) { return Core.settingsMap(db); }
  /** R-94 part 3: the button Check with Claude asks about, by the server's rule (boardLookRow_ in gas/Ai.gs), or a plain stop. */
  function demoBoardLook(db, p) {
    var O = Core.aiOptions(settings(db)); if (!O.on || !O.boardLook) throw new Error('Check with Claude is turned off in Settings › General › AI (Claude).');
    var rows = [], label = '', boardKey = '', from = String(p.from || '');
    if (from === 'season') {
      var b = (db['Board Buttons'] || []).filter(function (r) { return String(r['Button Key']) === String(p.key); })[0];
      if (!b) throw new Error('That recurring media isn’t in the Sheet any more. Save, then try again.');
      rows = [b]; label = String(b.Label || b.Name || ''); boardKey = String(b['Board Key'] || '');
    } else if (from === 'event') {
      var one = (db['Event Files'] || []).filter(function (r) { return String(r['File Key']) === String(p.key) && String(r['Event Key']) === String(p.event || ''); })[0];
      if (!one || Core.fileKind(one.Kind) !== 'Board') throw new Error('That media isn’t on the event any more. Save, then try again.');
      var lab = function (r) { return Core.norm(String(r.Button || '') || String(r.Name || '')); }, want = lab(one);
      rows = (db['Event Files'] || []).filter(function (r) { return String(r['Event Key']) === String(p.event) && Core.fileKind(r.Kind) === 'Board' && (want ? lab(r) === want : r === one); });
      label = String(one.Button || one.Name || ''); var ev = (db.Events || []).filter(function (r) { return String(r['Event Key']) === String(p.event); })[0]; boardKey = String(ev && ev.Board || '');
    }
    var no = Core.boardLookRefuse(from, rows, (db.Sponsors || []).map(function (s) { return s['Sponsor Key']; })); if (no) throw new Error(no);
    var bd = (db.Boards || []).filter(function (r) { return String(r['Board Key']) === boardKey; })[0];
    return { row: rows[0], label: label, size: bd && String(bd.Kind || 'Board') === 'Board' ? Core.boardSize(bd) : null };
  }
  /* R-138: officeBuild_ in FieldTrips.gs, with the preview's sample IDs. */
  function demoOffice(p) {
    p = p || {};
    var db = load().db, year = p.year || settings(db)['Active School Year'], M = Core.buildModel(db, { year: year, now: Core.nowIn('America/Chicago') });
    var ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;
    if (!ev) throw new Error('That event isn’t in ' + year + '.');
    var o = Core.officeTrips(M, ev.key).filter(function (x) { return x.school === p.school; })[0];
    if (!o) throw new Error('No filed field trip form for ' + p.school + ' on ' + ev.name + '.');
    if (!o.over) throw new Error('The shift isn’t over yet. Send the attendance once it is.');
    if (o.unmarked) throw new Error('Mark attendance first: ' + o.unmarked + ' of ' + o.total + ' not marked (the event’s Crew tab).');
    var ids = {}; (db.Students || []).forEach(function (s) { ids[String(s['Student Key'])] = String(s['District Student ID'] || ''); });
    return { M: M, ev: ev, o: o, csv: Core.officeCsv(M, o, ids), mail: Core.officeMail(M, ev, o) };
  }
  /* ---- 2.25.0 (R-24): Setup › Backup and move. The preview has no Drive: exports download, and the files live for this visit. */
  var demoBackups = [];
  /** The sample settings file Import settings… offers in the preview: today's settings with a few differences to look at. */
  function demoSampleSettings(db) {
    var f = Core.settingsExport(db, { now: '2026-10-20T15:32', app: Core.VERSION, schema: settings(db)['Schema Version'] || '', from: 'PiRaiders', workbook: 'demo' });
    var set = function (k, v) { var r = f.settings.filter(function (x) { return x.Setting === k; })[0]; if (r) r.Value = v; else f.settings.push({ Setting: k, Value: v, Notes: '' }); };
    set('Look Ahead Days', '21'); set('Week Starts On', 'Monday'); set('Next Up Shifts', '10'); set('Hiring Reply Days', '5');
    set('Layout: Home', '{"order":["needs","calendar","todo"]}');
    var off = (f.settings.filter(function (x) { return x.Setting === 'Hiring Days Off'; })[0] || {}).Value || '';
    if (off.indexOf('2027-01-18') < 0) set('Hiring Days Off', (off ? off + ', ' : '') + '2027-01-18 MLK Day');
    var v = f.tables.Venues || []; if (v.length > 1) v.pop();
    v.push({ Venue: 'Sample district Natatorium', 'Form Name': 'Sample district Natatorium', 'Home School': '', 'Street Address': '', City: 'Wylie', State: 'TX', ZIP: '', Notes: '' });
    (f.tables['Event Types'] || []).forEach(function (r) { if (r['Event Type'] === 'Football') r['Work Before (min)'] = (Number(r['Work Before (min)']) || 150) + 15; });
    f.local = { todoHide: true };
    return f;
  }
  /** The preview's sample roster: two students you have (one changed campus) and two new ones. Made-up names, last initials only. */
  function demoRoster(db) {
    var S = settings(db), season = Number(String(S['Active School Year'] || '2026').slice(0, 4)), dom = S['Hiring Student Email Domain'] || 'example.org';
    var have = (db.Students || []).filter(function (s) { return s.Status === 'Active' && s['Student Email'] && s['Graduation Year']; }).slice(0, 2);
    var grade = function (g) { return String(12 - (Number(g) - (season + 1))); };
    var rows = [['Student ID', 'Last Name', 'First Name', 'Grade', 'Campus', 'Student Email', 'Cell Phone']];
    have.forEach(function (s, i) { rows.push(['000000', s['Last Name'] || '', s['Scheduling Name'], grade(s['Graduation Year']), i === 0 ? (s.School === 'East' ? 'High' : 'East') : s.School, s['Student Email'], '555-0100']); });
    rows.push(['000000', 'E.', 'Riley', '10', 'High', 'riley.e@' + dom, '555-0101'], ['000000', 'S.', 'Sam', '9', 'East', 'sam.s@' + dom, '555-0102']);
    return rows;
  }
  function demoInUse(db) {
    var t = {}, r = {}; (db.Events || []).forEach(function (e) { t[e['Event Type']] = 1; }); (db.Assignments || []).forEach(function (a) { r[a['Role Key']] = 1; });
    return { types: Object.keys(t), roles: Object.keys(r) };
  }
  function setSetting(db, name, value) {
    var row = (db.Settings || []).filter(function (r) { return r.Setting === name; })[0];
    if (row) row.Value = String(value); else db.Settings.push({ Setting: name, Value: String(value), Notes: '' });
  }
  var HIDDEN = ['District Student ID', 'Phone', 'Personal Email', 'Response Edit URL', 'Employee Number'];  // 2.27.0: same as Code.gs
  var YEAR_TABLES = ['Events', 'Assignments', 'Attendance', 'Work Log', 'Availability', 'Availability Overrides', 'Availability Reviews', 'Self Reports', 'Forms', 'Form Map', 'Publications', 'Field Trips', 'Prep Tasks', 'Messages', 'Notice States',
    'Applicants', 'Hiring Scores', 'References', 'Interview Slots', 'Room Holds', 'Hiring Checklist', 'To-do Log', 'Signups', 'Equipment', 'Skyward Hours', 'Event Files', 'Drop-offs', 'Skill Changes', 'Season Awards', 'Hype Videos'];
  function keyMax(db) {
    var out = {}, held = Core.keysHeld(db);  // B-15: like Code.gs
    ['Students', 'Events', 'Shifts', 'Assignments', 'Availability Overrides', 'Publications', 'Prep Tasks', 'Task Templates', 'Messages', 'Applicants', 'References', 'Interview Slots', 'Hiring Contacts', 'Hiring Checklist', 'To-do Tasks', 'Signups', 'Equipment', 'Event Files', 'Contacts', 'Sponsors', 'Inventory', 'Item Log', 'Repairs', 'Boards', 'Board Buttons', 'Schools', 'Scratch Pad', 'Training Sessions', 'Training Items', 'Drop-offs', 'Hype Videos'].forEach(function (t) {  // Sponsors also counts the Sponsor Keys on ads (as Code.gs)
      try { out[t] = Core.nextKey(t, (db[t] || []).concat(t === 'Sponsors' ? (db['Event Files'] || []).filter(function (r) { return r['Sponsor Key']; }).map(function (r) { return { 'Sponsor Key': r['Sponsor Key'] }; }) : []), held[t]); } catch (e) { /* table without prefix */ }
    });
    out['To-do Tasks'] = Core.nextKey('To-do Tasks', (db['To-do Tasks'] || []).concat((db['To-do Log'] || []).map(function (r) { return { 'Task Key': r.Item }; })));  // 2.11.0: like Code.gs
    return out;
  }
  /** What Code.gs sends: everything for one school year plus the shared tables. */
  function view(year) {
    var s = load(), db = s.db, S = settings(db), active = S['Active School Year'];
    year = year || active;
    var out = {};
    Object.keys(db).forEach(function (t) {
      if (t === 'Change Log') out[t] = scrubLog(db[t].filter(function (r) { return !r['School Year'] || r['School Year'] === year; }).slice(-400));
      else if (t === 'Applicants') out[t] = db[t].filter(function (r) { return r['School Year'] === year || (Core.hiredFor(r) === year && (r.Stage === 'Accepted' || r.Stage === 'On roster')); });  // same as Code.gs
      else if (YEAR_TABLES.indexOf(t) >= 0) out[t] = db[t].filter(function (r) { return r['School Year'] === year; });
      else if (t === 'Shifts') {
        var evs = {}; (db.Events || []).forEach(function (e) { if (e['School Year'] === year) evs[e['Event Key']] = 1; });
        out[t] = db[t].filter(function (r) { return evs[r['Event Key']]; });
      } else if (t === 'Students') {
        // Same as Code.gs: contact data never reaches the page; the district ID only as "on file".
        out[t] = db[t].map(function (r) { var c = {}; Object.keys(r).forEach(function (k) { if (HIDDEN.indexOf(k) < 0) c[k] = r[k]; }); var id = String(r['District Student ID'] || ''); c['District Student ID'] = id ? '\u2022\u2022' + id.slice(-2) : ''; if (r['Employee Number'] !== undefined) c['Employee Number'] = Core.empMask(r['Employee Number']); return c; });
      } else out[t] = db[t];
      if (t === 'Applicants') out[t] = out[t].map(function (r) { var c = {}; Object.keys(r).forEach(function (k) { if (HIDDEN.indexOf(k) < 0) c[k] = r[k]; }); var id = String(r['District Student ID'] || ''); c.Phone = String(r.Phone || '').trim() ? 'on file' : ''; c['District Student ID'] = id ? '\u2022\u2022' + id.slice(-2) : '';
        var own = String(r['Personal Email'] || '').toLowerCase().trim(); [1, 2].forEach(function (n) { if (own && String(c['Ref ' + n + ' Email'] || '').toLowerCase().trim() === own) c['Ref ' + n + ' Email'] = Core.OWN_EMAIL_MASK; });  // 2.61.1: same as Code.gs
        return c; });  // same as Code.gs
      if (t === 'References') out[t] = out[t].map(function (r) { var a = (db.Applicants || []).filter(function (x) { return x['Applicant Key'] === r['Applicant Key']; })[0], own = a ? String(a['Personal Email'] || '').toLowerCase().trim() : '';
        return own && String(r.Email || '').toLowerCase().trim() === own ? Object.assign({}, r, { Email: Core.OWN_EMAIL_MASK }) : r; });  // 2.61.1: same as Code.gs
      if (t === 'AI Log') delete out[t];  // 2.61.1: same as Code.gs (read only by Settings › General › AI)
    });
    // Experience from earlier school years, as totals (same as Code.gs).
    var history = {};
    (db['School Years'] || []).forEach(function (y) {
      var yy = y['School Year'];
      if (!yy || yy >= year || !(db.Events || []).some(function (e) { return e['School Year'] === yy; })) return;
      Core.experienceTotals(Core.experience(Core.buildModel(db, { year: yy })), history);
    });
    return { db: copy(out), revision: s.revision, year: year, activeYear: active, user: 'you (demo)', tz: S['Time Zone'], history: history, applied: Core.priorApplications(db, year, Core.nowIn('America/Chicago')), sponsorPast: Core.sponsorHistory(db, year), boardPast: Core.usualBoardPast(db, year), otherYearTypes: Core.typesOtherYears(db, year),  // 2.46.0: as Code.gs  // R-109 part 3  // Q-099 review
      years: (db['School Years'] || []).map(function (y) { return { year: y['School Year'], status: y.Status }; }).sort(function (a, b) { return a.year.localeCompare(b.year); }),
      keyMax: keyMax(db), syncDue: false, updates: demoUpdates() };
  }
  /* Setup › Updates in the preview: a pretend Updates folder (2.6.0). Nothing is installed here. */
  var demoUpd = { active: { id: 'demo-260', version: Core.VERSION, name: 'PiRaiders_v2_package.zip', at: '2026-10-15T21:00:00.000Z' }, previous: null };
  function demoUpdates() {
    return { mode: 'drive', starter: 1, active: copy(demoUpd.active), previous: demoUpd.previous ? copy(demoUpd.previous) : null,
      folderUrl: '', source: 'cache', readMs: 60, warnings: [], preview: true, auto: Core.autoUpdateOptions(settingsNow()), last: null };  // 2.52.0 (1532)
  }
  function settingsNow() { try { return Core.settingsMap(load().db); } catch (e) { return {}; } }
  function demoReleases() {
    return [
      { id: 'demo-260', name: 'PiRaiders_v2_package.zip', version: Core.VERSION, date: '2026-10-15', problems: [] },
      { id: 'demo-253', name: 'PiRaiders_v2.5.3_package.zip', version: '2.5.3', date: '2026-10-15', problems: ['Version 2.5.3 is older than 2.6.0, so it can\'t run from Drive. Only 2.6.0 and later can be installed here.'] }
    ].map(function (r) { r.active = !!(demoUpd.active && demoUpd.active.id === r.id); r.previous = !!(demoUpd.previous && demoUpd.previous.id === r.id); return r; });
  }
  var demoUpdater = {
    updaterStatus: function () { return demoUpdates(); },
    updaterCheck: function () { return Object.assign(demoUpdates(), { releases: demoReleases(), newest: Core.VERSION, updateAvailable: false }); },
    updaterInstall: function (id) {
      var r = demoReleases().filter(function (x) { return x.id === id; })[0];
      if (!r) return { ok: false, message: 'That zip is not in your "PiRaiders Updates" folder any more. Press Check for updates.' };
      if (r.problems.length) return { ok: false, message: r.problems.join(' ') };
      if (r.active) return { ok: true, version: r.version, message: 'Version ' + r.version + ' is already installed.' };
      return { ok: false, message: 'Preview: nothing is installed here.' };
    },
    updaterRollBack: function () { return { ok: false, message: 'There is no earlier version to go back to.' }; }
  };
  function save(payload) {
    var s = load(), work = copy(s.db);
    var now = Core.nowIn(settings(work)['Time Zone'] || 'America/Chicago') + ':00';
    var res = Core.applyChanges(work, payload.changes, { now: now, user: 'you (demo)', year: payload.year, ignore: HIDDEN.concat(['School Email']) });  // same as SAVE_IGNORE in Code.gs
    if (res.conflicts.length) return Object.assign(view(payload.year), { conflicts: res.conflicts });
    work['Change Log'] = (work['Change Log'] || []).concat(scrubLog(res.log));
    s.revision += 1; setSetting(work, 'Data Revision', s.revision);
    s.db = work; persist();
    // Same as apiSave: a change to Setup › Scheduled emails re-makes the weekly schedule (here, only the message).
    var weekly = '';
    if ((payload.changes || []).some(function (c) { return c.table === 'Settings' && Core.WEEKLY_KEYS.indexOf(String(c.key)) >= 0; })) {
      var wo = Core.weeklyOptions(settings(work));
      weekly = wo.on ? 'The weekly email goes out ' + wo.dayName + 's, ' + Core.hourRange(wo.hour) + '.' : 'The weekly email is off.';
    }
    if ((payload.changes || []).some(function (c) { return c.table === 'Settings' && Core.REMINDER_KEYS.indexOf(String(c.key)) >= 0; })) {
      var ro = Core.reminderOptions(settings(work));
      weekly += (weekly ? ' ' : '') + (ro.on ? 'The availability reminder goes to students ' + ro.everyLabel.toLowerCase() + ', ' + ro.dayName + 's ' + Core.hourRange(ro.hour) + '.' : 'The availability reminder is off.');
    }
    if ((payload.changes || []).some(function (c) { return c.table === 'Settings' && Core.PICKUP_KEYS.indexOf(String(c.key)) >= 0; })) {  // 2.58.0 (R-82)
      var po = Core.pickupOptions(settings(work));
      weekly += (weekly ? ' ' : '') + (po.on ? 'The AV teachers’ email goes out ' + po.dayName + 's, ' + Core.hourRange(po.hour) + '.' : 'The AV teachers’ email is off.');
    }
    if ((payload.changes || []).some(function (c) { return c.table === 'Settings' && Core.IND_REMIND_KEYS.indexOf(String(c.key)) >= 0; })) {  // Q-103
      var io = Core.indRemindOptions(settings(work));
      weekly += (weekly ? ' ' : '') + (io.on ? 'The filmer reminders go out every day, ' + Core.hourRange(io.hour) + ', ' + io.days + ' day' + (io.days === 1 ? '' : 's') + ' before each game.' : 'The filmer reminders are off.');
    }
    if ((payload.changes || []).some(function (c) { return c.table === 'Settings' && Core.SHIFT_CAL_KEYS.indexOf(String(c.key)) >= 0; })) {
      var so = Core.shiftCalOptions(settings(work));
      weekly += (weekly ? ' ' : '') + 'Shifts on students’ calendars: ' + (so.on ? 'on' : 'off') + '. Day-before reminder: ' + (so.remind ? 'on, ' + Core.hourRange(so.hour) : 'off') + '.';
    }
    return Object.assign(view(payload.year), { savedCount: res.log.length, batch: res.batch, weekly: weekly });
  }
  /** 2.31.0 (R-23): the preview's pretend Drive for Setup › Google Forms and Drive. Nothing leaves the browser. */
  function demoDrive(act, p) {
    var s = load(), db = s.db, S = settings(db), name = String(S['Program Name'] || 'PiRaiders');
    var setS = function (k, v) { var r = (db.Settings || []).filter(function (x) { return x.Setting === k; })[0]; if (r) r.Value = v; else db.Settings.push({ Setting: k, Value: v, Notes: '' }); };
    var rec = Core.driveUndoRead(S), moved = {}; (rec ? rec.items : []).forEach(function (x) { moved[x[0]] = 1; });
    var items = [{ id: 'demo-workbook', type: 'file', what: 'This workbook (its Apps Script is inside it)', year: '' }, { id: 'demo-updates', type: 'folder', what: 'PiRaiders Updates (keeps its name: the starter finds it by name)', year: '' },
      { id: 'demo-imports', type: 'folder', what: 'PiRaiders Imports', year: '' }, { id: 'demo-backups', type: 'folder', what: 'PiRaiders Backups', year: '' }];
    if (S['Hiring PCF Folder']) items.push({ id: 'demo-pcf', type: 'folder', what: 'PCF folder (Settings › Hiring › Offers and new hires)', year: '' });
    if (S['Footage Folder ID']) items.push({ id: 'demo-footage', type: 'folder', what: 'Footage folder (Settings › Independent; stays shared with students)', year: '' });
    (db.Forms || []).forEach(function (f) { items.push({ id: 'demo-f-' + f['Form ID'], type: 'file', what: Core.FORM_NAMES[f['Form Group']] || f['Form Group'] + ' form', year: String(f['School Year']) }); });
    Object.keys(S).forEach(function (k) { var m = /^(Equipment Form ID|Signup Sheet ID): (\d{4}-\d{4})$/.exec(k); if (m && S[k]) items.push({ id: 'demo-' + k, type: 'file', what: m[1] === 'Equipment Form ID' ? 'Equipment form' : 'Independent filming sign-up sheet', year: m[2] }); });
    var on = !!S[Core.DRIVE_MAIN_KEY];
    var skipped = {}; String(S['Demo Drive Left Out'] || '').split(',').forEach(function (id) { if (id) skipped[id] = 1; });
    var placed = function (id) { return on && (moved[id] || !skipped[id]); };  // as drivePlace_: after the tidy-up, new files land in place; what you unticked stays out
    var rows = items.map(function (it) { return { id: it.id, type: it.type, what: it.what, year: it.year, name: '', from: placed(it.id) ? (it.year ? name + ' › ' + it.year : name) : 'My Drive', to: it.year ? name + ' › ' + it.year : name, status: placed(it.id) ? 'there' : 'move', reason: placed(it.id) ? 'Already there' : '' }; });
    var sum = function () { var S2 = settings(db), r2 = Core.driveUndoRead(S2); return { main: S2[Core.DRIVE_MAIN_KEY] ? { id: 'demo-pi-folder', name: name, url: '' } : null, folderName: name, undo: r2 ? { at: r2.at, count: r2.items.length } : null, demo: true }; };
    if (act === 'plan') return Object.assign(sum(), { rows: rows });
    var now = Core.nowIn('America/Chicago');
    if (act === 'move') {
      var skip = {}; (p.skip || []).forEach(function (id) { skip[id] = 1; });
      var list = rec ? rec.items.slice() : [], n = 0;
      rows.forEach(function (r) { if (r.status === 'move' && !skip[r.id]) { if (!moved[r.id]) list.push([r.id, r.type, 'root']); n++; } });
      setS('Demo Drive Left Out', Object.keys(skip).join(','));
      setS(Core.DRIVE_MAIN_KEY, 'demo-pi-folder'); setS(Core.DRIVE_UNDO_KEY, list.length ? JSON.stringify({ at: now, items: list }) : '');
      s.revision += 1; persist();
      return Object.assign(view(p.year || ''), sum(), { moved: n, message: n ? 'Preview: in Apps Script this moves ' + n + ' item' + (n > 1 ? 's' : '') + ' into ' + name + ' in your Drive. Links, sharing and answers stay the same.' : 'Nothing needed moving.' });
    }
    if (!rec) throw new Error('There is nothing to restore.');
    setS(Core.DRIVE_UNDO_KEY, ''); setS(Core.DRIVE_MAIN_KEY, ''); setS('Demo Drive Left Out', ''); s.revision += 1; persist();
    return Object.assign(view((p && p.year) || ''), sum(), { message: 'Preview: restored ' + rec.items.length + ' item' + (rec.items.length === 1 ? '' : 's') + ' where they were.' });
  }
  /** Q-052 (Q-045 part 1d): Settings › General › Backup and move › Reorganize the Drive folder… in the preview. A pretend PiRaiders folder as it is
   * today (made-up names, no student's name) goes through the real plan (Core.dlPlan); Move and Undo change only the pretend state (Drive Layout
   * and its summary), as the server's do. */
  function demoReorgScan(S, year) {
    var items = [], n = 0, add = function (name, type, path, parent, extra) { n++; var it = Object.assign({ id: 'demo-dl-' + n, name: name, type: type, path: path, parent: parent, mime: type === 'folder' ? '' : 'application/pdf' }, extra || {}); items.push(it); return it.id; };
    var prev = String(Number(String(year).slice(0, 4)) - 1) + '-' + String(year).slice(0, 4);
    ['PiRaiders Updates', 'PiRaiders Imports', 'PiRaiders Backups', 'Bug reports', 'Logos', 'Training', 'Inventory', 'Hiring', 'PiRaiders Broadcast Exchange'].forEach(function (nm) { add(nm, 'folder', [], 'demo-pi'); });
    add('PiRaiders Scheduler', 'file', [], 'demo-pi', { id: 'demo-workbook', mime: 'application/vnd.google-apps.spreadsheet' });
    add('Booster club logos (yours)', 'folder', [], 'demo-pi');
    add(prev, 'folder', [], 'demo-pi');
    var y = add(year, 'folder', [], 'demo-pi'), yp = [year];
    var ex = add('Exports', 'folder', yp, y); add('Field trips', 'folder', [year, 'Exports'], ex); add('Data exports', 'folder', [year, 'Exports'], ex);
    add('Drop Off', 'folder', yp, y, { shared: true }); add('Footage', 'folder', yp, y); add('Highlights', 'folder', yp, y); add('Hiring', 'folder', yp, y);
    add('PiRaiders Equipment Checkout, Offload and Return ' + year, 'file', yp, y, { mime: 'application/vnd.google-apps.form' });
    add('PiRaiders Independent Filming ' + year, 'file', yp, y, { mime: 'application/vnd.google-apps.spreadsheet' });
    return items;
  }
  /** Q-046: Retire in the preview, as apiDriveRetire. With the four-folder layout on, a sponsor ad's Drive file counts as one in Persistent Library
   * › Sponsors until it is retired (kept in memory only: a reload brings them back, as nothing in the Sheet changes). */
  var demoRetired = {};
  function demoRetire(p) {
    var db = load().db, S = settings(db), year = String(S['Active School Year'] || ''), on = Core.dlOn(S) && !!S[Core.DRIVE_MAIN_KEY];
    var where = Core.dlWhere(Core.dlHome('retired', { year: year }) || [], String(S['Program Name'] || 'PiRaiders'));
    var names = {}; (db['Event Files'] || []).forEach(function (r) { if (r['Sponsor Key'] && r['Drive ID']) names[String(r['Drive ID'])] = String(r.Name || ''); });
    // Q-053: a school's logo and a training material sit in Persistent Library too; a made-up id starting demo-out- is a file elsewhere in Drive
    (db.Schools || []).forEach(function (r) { if (r['Logo Drive ID']) names[String(r['Logo Drive ID'])] = String(r.School || '') + ' logo'; if (/^[A-Za-z0-9_-]{10,}$/.test(String(r['Girls Logo'] || ''))) names[String(r['Girls Logo'])] = String(r.School || '') + ' girls’ logo'; });
    (db['Training Items'] || []).forEach(function (r) { var id = Core.driveFileId(r.Link); if (id && r.Kind === 'Material') names[id] = String(r.Title || ''); });
    var lib = function (id) { id = String(id || ''); return /^[A-Za-z0-9_-]{10,}$/.test(id) && !/^demo-out-/.test(id) && !demoRetired[id]; };
    if (p.check) return on ? { on: true, where: where, ids: (p.check || []).filter(lib).map(String) } : { on: false, ids: [], where: '' };
    if (!on) throw new Error('Retire works once your Drive folder is reorganized into the four folders (Settings › General › Backup and move › Reorganize the Drive folder…).');
    if (p.undo) { var back = 0; (p.undo || []).forEach(function (j) { if (j && demoRetired[String(j.id)]) { delete demoRetired[String(j.id)]; back++; } }); return { back: back }; }
    var done = [], failed = [];
    (p.ids || []).forEach(function (id) {
      id = String(id || '');
      if (demoRetired[id]) failed.push({ id: id, name: names[id] || '', message: 'It’s retired already.' });
      else if (!lib(id)) failed.push({ id: id, name: '', message: 'It isn’t in Persistent Library, so it isn’t retired: only Persistent Library files are.' });
      else { demoRetired[id] = true; done.push({ id: id, name: names[id] || '', from: 'demo-sponsor-folder' }); }
    });
    return { done: done, failed: failed, where: where };
  }
  function demoReorg(p) {
    var s = load(), db = s.db, S = settings(db), year = String(S['Active School Year'] || ''), name = String(S['Program Name'] || 'PiRaiders'), now = Core.nowIn('America/Chicago').slice(0, 16), msg = '';
    var setS = function (k, v) { var r = (db.Settings || []).filter(function (x) { return x.Setting === k; })[0]; if (r) r.Value = v; else db.Settings.push({ Setting: k, Value: v, Notes: '' }); };
    if (!S[Core.DRIVE_MAIN_KEY]) throw new Error('Make your ' + name + ' folder first (Settings › General › Drive and forms › Put everything in one folder…).');
    var plan = function () { var P = Core.dlPlan({ items: demoReorgScan(S, year) }, { active: year, workbook: 'demo-workbook', known: {}, M: Core.buildModel(db, { year: year, now: now }) }); return { moves: P.moves, stays: P.stays, asks: P.asks, emptied: P.emptied.length, later: P.later, make: P.make.length }; };
    if (p.move) {
      if (Core.dlState(S).finished) throw new Error('Your Drive folder is already reorganized. Undo puts it back first.');
      var P = plan(), n = P.moves.length + Object.keys(p.answers || {}).length;
      setS(Core.DL_KEY, Core.DL_ON); setS(Core.DL_MOVE_KEY, JSON.stringify({ at: now, file: 'demo-dl-record', count: n, finished: now }));
      msg = 'Preview: in Apps Script this moves ' + Core.plural(n, 'folder or file', 'folders and files') + ' into the four folders. New files go into them from now on. Undo puts it all back.';
    } else if (p.undo) {
      var st = Core.dlState(S); if (!st.started) throw new Error('There is nothing to undo.');
      setS(Core.DL_KEY, ''); setS(Core.DL_MOVE_KEY, '');
      msg = 'Preview: put ' + Core.plural(st.count, 'thing') + ' back as they were. The app files the old way again.';
    }
    if (p.move || p.undo) { s.revision += 1; persist(); }
    var S2 = settings(db), st2 = Core.dlState(S2), res = { main: name, state: st2, message: msg, more: 0, preview: true };
    if (!st2.finished) res.plan = plan();
    return p.move || p.undo ? Object.assign(view(p.year || ''), res) : res;
  }
  /** Q-047: Start the next school year › Archive last year in the preview. A pretend Current year (made-up names, no student's name) goes
   * through the real plan (Core.dlSweepPlan); go and Undo change only the pretend state (Settings › Archive Sweep: <year>), as the server's do. */
  function demoSweep(p) {
    var s = load(), db = s.db, S = settings(db), year = String(p.from || ''), now = Core.nowIn('America/Chicago').slice(0, 16), key = Core.DL_SWEEP_KEY + ': ' + year;
    var setS = function (k, v) { var r = (db.Settings || []).filter(function (x) { return x.Setting === k; })[0]; if (r) r.Value = v; else db.Settings.push({ Setting: k, Value: v, Notes: '' }); };
    if (!/^\d{4}-\d{4}$/.test(year)) throw new Error('Pick the school year first.');
    if (!Core.dlOn(S) || !S[Core.DRIVE_MAIN_KEY]) { if (p.look) return { on: false }; throw new Error('Your PiRaiders folder doesn’t use the four folders yet (Settings › General › Backup and move › Reorganize the Drive folder…).'); }
    var items = [], n = 0, add = function (name, type, path, created) { items.push({ id: 'demo-sw-' + (++n), name: name, type: type, path: path, created: created || year.slice(0, 4) + '-09-15' }); };
    var cy = 'Current year', end = year.slice(5) + '-08-01';
    add('The Outsiders Poster FINAL.pdf', 'file', [cy, 'Stadium', 'Library', 'Promos']); add('Football hype.mp4', 'file', [cy, 'Stadium', 'Library', 'Hype Videos']);
    add('Meet the Pirates', 'folder', [cy, 'Stadium', 'Library', 'Slideshows']); add('Slide 1.png', 'file', [cy, 'Stadium', 'Library', 'Slideshows', 'Meet the Pirates']); add('Slide 2.png', 'file', [cy, 'Stadium', 'Library', 'Slideshows', 'Meet the Pirates']);
    add('Football vs Example HS run of show.pdf', 'file', [cy, 'Stadium', 'Docs']); add('Volleyball AV sheet.pdf', 'file', [cy, 'Montgomery Center', 'Docs']);
    add('Crew form ' + year, 'file', [cy, 'Scheduling']); add('Field trips', 'folder', [cy, 'Scheduling']); add('Trip.csv', 'file', [cy, 'Scheduling', 'Field trips']);
    add('Flyer ' + year, 'file', [cy, 'Hiring']); add('WHS File Drop Off', 'folder', [cy, 'Independent', 'Drop Off']); add('clip.mp4', 'file', [cy, 'Independent', 'Drop Off', 'WHS File Drop Off']);
    add('Next season hype.mp4', 'file', [cy, 'Stadium', 'Library', 'Hype Videos'], end);  // made after the last day of school: it stays
    items[11].shared = true;
    var P = Core.dlSweepPlan({ items: items }, { year: year, cutoff: Core.dlSweepCutoff(S, db, year), keep: {} }), rec = Core.dlSweepRead(S, year), msg = '';
    if (p.look) return rec && rec.finished ? { on: true, done: rec.finished } : { on: true, files: P.files, folders: P.folders, stays: P.stays.length, more: false, started: !!rec };
    if (p.go) {
      if (rec && rec.finished) msg = 'Current year was already archived into Archives › ' + year + '.';
      else { setS(key, JSON.stringify({ at: now, file: 'demo-sw-record', count: P.moves.length, finished: now, moved: P.moves.length, copied: 0, left: 0 })); msg = 'Preview: in Apps Script this moves ' + Core.plural(P.moves.length, 'file or folder', 'files and folders') + ' from Current year into Archives › ' + year + '. Every Current year folder keeps its link. Undo is in Settings › General › Backup and move.'; }
    } else if (p.undo) {
      if (!rec) throw new Error('There is nothing to undo.');
      setS(key, ''); msg = 'Preview: put ' + Core.plural(rec.count, 'thing') + ' back into Current year.';
    }
    s.revision += 1; persist();
    return Object.assign(view(p.year || ''), { left: 0, message: msg, preview: true });
  }
  /** 2.81.2 (R-116): Home › Settings › Drive and forms › Event files › Check… in the preview: a pretend PiRaiders Event files tree in My Drive and two
   * extra copies of Day 2.png, as your first real import left them. Bring them in and Trash the extras change only the pretend state. */
  function demoOutside(p) {
    var s = load(), db = s.db, S = settings(db), name = String(S['Program Name'] || 'PiRaiders'), now = Core.nowIn('America/Chicago').slice(0, 16);
    var setS = function (k, v) { var r = (db.Settings || []).filter(function (x) { return x.Setting === k; })[0]; if (r) r.Value = v; else db.Settings.push({ Setting: k, Value: v, Notes: '' }); };
    var st; try { st = JSON.parse(S['Demo Outside'] || 'null'); } catch (e) { st = null; }
    if (!st) st = { outside: [{ kind: 'event', path: 'PiRaiders Event files › 2026-2027', count: 4 }, { kind: 'inv', path: 'PiRaiders Inventory', count: 2 }], extras: [{ id: 'demo-extra-day2-b', name: 'Day 2.png', folder: '2026-10-29 4th Grade Track Meet Day 2' }, { id: 'demo-extra-day2-c', name: 'Day 2.png', folder: '2026-10-29 4th Grade Track Meet Day 2' }] };
    var shared = !!S[Core.DRIVE_MAIN_KEY] && !Core.driveMine(S).length, msg = '', changed = false;  // the pretend PiRaiders is shared with one account: yours, once you list it
    if (p.move) {
      if (!S[Core.DRIVE_MAIN_KEY]) throw new Error('Make your ' + name + ' folder first (Put everything in one folder…).');
      if (shared) throw new Error('Your ' + name + ' folder is shared with someone who isn’t on My other accounts, so nothing moves into it.');
      var n = st.outside.reduce(function (a, x) { return a + x.count; }, 0); st.outside = []; changed = true;
      setS(Core.DRIVE_MOVE_KEY, n ? JSON.stringify({ at: now, items: Array.from({ length: n }, function (_, i) { return ['demo-moved-' + i, 'folder', 'demo-loose']; }) }) : '');
      msg = 'Preview: in Apps Script this moves ' + n + ' folders and files into ' + name + '. Links and the files on your events are unchanged.';
    } else if (p.undo) {
      st = null; setS(Core.DRIVE_MOVE_KEY, ''); changed = true; msg = 'Preview: put them back where they were.';
    } else if (p.trash) {
      var want = {}; (p.trash || []).forEach(function (id) { want[id] = 1; }); var before = st.extras.length;
      st.extras = st.extras.filter(function (x) { return !want[x.id]; }); changed = true; msg = 'Put ' + (before - st.extras.length) + ' extra copies in Drive’s trash (Drive keeps them 30 days).';
    }
    if (changed) { setS('Demo Outside', st ? JSON.stringify(st) : ''); s.revision += 1; persist(); }
    var S2 = settings(db), mv; try { mv = JSON.parse(S2[Core.DRIVE_MOVE_KEY] || 'null'); } catch (e) { mv = null; }
    var cur = st || { outside: [{ kind: 'event', path: 'PiRaiders Event files › 2026-2027', count: 4 }, { kind: 'inv', path: 'PiRaiders Inventory', count: 2 }], extras: [] };
    var res = { main: S2[Core.DRIVE_MAIN_KEY] ? name : '', shared: shared, outside: cur.outside, extras: cur.extras, more: 0, undo: mv && mv.items ? { at: mv.at, count: mv.items.length } : null, message: msg };
    return p.move || p.undo ? Object.assign(view(p.year || ''), res) : res;
  }
  /** 2.82.0 (R-117, 2119–2121): Home › Settings › Drive and forms › Media › Tidy up… in the preview: a pretend 26-27 as it was on Nov 9 (made-up ids;
   * file names only, no student), the app's game folder with a shortcut and a copy, and Next game. Apply and Undo change only the pretend state. */
  function demoTidyStart(M) {
    var it = [], n = 0, add = function (name, parent, path, o) { var id = 'demo-tidy-' + (++n) + '-xxxx'; it.push(Object.assign({ id: id, name: name, parent: parent, path: path, folder: false, app: '', size: 1000 + n, mime: 'video/mp4' }, o || {})); return id; };
    var SP = 'Stadium Playback', sp = add(SP, 'ROOT', [SP], { folder: true }), ads = add('Ads', sp, [SP, 'Ads'], { folder: true });
    ['Sample Pizza 30 Second Spot v2.mp4', 'Main Street Burgers Graphic.png', 'Theatre department promo.mp4', 'Veterans Day Promo.mp4', 'Craft and Vendor Fair.mp4'].forEach(function (f) { add(f, ads, [SP, 'Ads']); });
    var pw = add('Lakeside Dental', ads, [SP, 'Ads', 'Lakeside Dental'], { folder: true }); add('Lakeside_Dental_6s_Pool[1].mp4', pw, [SP, 'Ads', 'Lakeside Dental']);
    var hv = add('Hype Videos', sp, [SP, 'Hype Videos'], { folder: true }); add('Pirate Hype 2026.mp4', hv, [SP, 'Hype Videos']);
    var ev = M.events.filter(function (e) { return /track meet/i.test(e.name); })[0], wmi = M.events.filter(function (e) { return /marching|wmi/i.test(e.name); })[0];
    var tr = add('4th Grade Track Meet', sp, [SP, '4th Grade Track Meet'], { folder: true }); add('Day 1.png', tr, [SP, '4th Grade Track Meet'], { mime: 'image/png' }); add('Day 2.png', tr, [SP, '4th Grade Track Meet'], { mime: 'image/png' });
    if (wmi) { var wf = add('WMI 2026', sp, [SP, 'WMI 2026'], { folder: true }); add('WMI Welcome.png', wf, [SP, 'WMI 2026'], { mime: 'image/png' }); }
    var AR = 'Arena Playback', ar = add(AR, 'ROOT', [AR], { folder: true }); add('Volleyball Hype 2026.mp4', ar, [AR]);
    var qe = add('Quick Edits', 'ROOT', ['Quick Edits'], { folder: true }); add('Outsiders poster.png', qe, ['Quick Edits'], { mime: 'image/png' });
    var g = add(ev ? Core.gameFolderName(ev) : '2026-10-29 4th Grade Track Meet Day 2', 'EF', [ev ? Core.gameFolderName(ev) : 'Game'], { folder: true, app: 'ef' });
    add('Day 2.png', g, it[it.length - 1].path, { app: 'ef', mime: 'application/vnd.google-apps.shortcut', shortcut: true, size: 0 });
    add('Day 2.png', g, it[it.length - 2].path, { app: 'ef', mime: 'image/png', desc: Core.importCopyTag('demo-original') });
    var ng = add('Next game', 'NG', [], { folder: true, app: 'next' }); add('01 Sample Pizza.mp4', ng, [], { app: 'next' });
    return { items: it };
  }
  function demoTidy(p) {
    var s = load(), db = s.db, S = settings(db), year = p.year || S['Active School Year'], now = Core.nowIn('America/Chicago').slice(0, 16);
    var id = Core.mediaFolderId(S, year);
    var st; try { st = JSON.parse(S['Demo Media Tidy'] || 'null'); } catch (e) { st = null; }
    var M = Core.buildModel(db, { year: year, now: now });
    if (!st) st = { scan: demoTidyStart(M) };
    if (!id && !p.undo) throw new Error('Paste your media folder’s link first (Settings › General › Drive and forms › Media), then Save.');
    var answers = p.answers || {}, msg = '', changed = false, fromId = Core.mediaFolderLinkId(S[Core.MEDIA_FROM_KEY] || '');
    var pretendOld = function () {  // 2.83.0: the old folder as it was on Nov 9 (names only, made-up ids)
      var y = Core.mediaYearName(year), n = 0, f = function (name, folder) { return { id: 'demo-old-' + (++n) + '-xxxx', name: name, folder: folder }; };
      var kids = [f(y, true), f('Training', true), f('Important Docs', true), f('6A School Logos', true), f('Archived', true), f('How To Run Time and Graphics for your event.mp4', false), f('How To Run Time and Graphics for your event video qr code.png', false), f('Sample_Camera_Checkout_Agreement.docx', false)];
      return Core.mediaMoveInPlan(year, kids, [f('Stadium Playback', true), f('Arena Playback', true), f('Quick Edits', true)]);
    };
    if (p.movein) {
      if (!fromId || st.movedIn) throw new Error('Paste your old folder’s link in Move in from, then Save.');
      var mv = pretendOld().items; st.movedIn = true; st.from = S[Core.MEDIA_FROM_KEY]; changed = true; setSetting(db, Core.MEDIA_FROM_KEY, '');
      setSetting(db, Core.MEDIA_TIDY_KEY, JSON.stringify({ at: now, moves: mv.map(function (x) { return [x.id, x.folder ? 'folder' : 'file', '', x.name]; }), trash: [['demo-old-root', 'folder']], rows: [] }));
      msg = 'Preview: in Apps Script this moves ' + mv.length + ' folders and files out of PiRaiders Shared (the ones you share by link keep their link), and PiRaiders Shared goes to Drive’s trash once it’s empty. Undo puts it all back. Now check the list below.';
    } else if (p.apply) {
      var P = Core.mediaTidyPlan(M, st.scan, { answers: answers }), skip = {}; (p.skip || []).forEach(function (k) { skip[k] = 1; });
      var before = JSON.stringify(st.scan), items = st.scan.items, byId = {}; items.forEach(function (x) { byId[x.id] = x; });
      var under = function (fid) { return items.filter(function (x) { var q = byId[x.parent]; while (q) { if (q.id === fid) return true; q = byId[q.parent]; } return false; }); };
      var nMove = 0, nTrash = 0;
      P.moves.forEach(function (m) {
        if (skip[m.id] || !byId[m.id]) return; var x = byId[m.id]; nMove++;
        if (x.folder) { var old = x.path; x.name = m.to[m.to.length - 1]; x.path = m.to.slice(); x.app = ''; under(x.id).forEach(function (k) { k.path = m.to.concat(k.path.slice(old.length)); k.app = ''; }); }
        else { x.path = m.to.slice(); x.app = ''; x.parent = 'demo-placed-' + m.to.join('/'); }
      });
      P.trash.forEach(function (t) { if (skip[t.id] || !byId[t.id]) return; nTrash++; var gone = [t.id].concat(under(t.id).map(function (k) { return k.id; })); st.scan.items = st.scan.items.filter(function (k) { return gone.indexOf(k.id) < 0; }); });
      // the folders the moves need, so a second check sees the layout
      var have = {}; st.scan.items.forEach(function (x) { if (x.folder && !x.app) have[x.path.join('/')] = x.id; });
      st.scan.items.forEach(function (x) { if (x.folder || x.app) return; for (var i = 1; i <= x.path.length; i++) { var k = x.path.slice(0, i).join('/'); if (!have[k]) { have[k] = 'demo-placed-' + k; st.scan.items.push({ id: have[k], name: x.path[i - 1], parent: i > 1 ? have[x.path.slice(0, i - 1).join('/')] : 'ROOT', path: x.path.slice(0, i), folder: true, app: '' }); } } x.parent = have[x.path.join('/')]; });
      st.undo = before; changed = true;
      setSetting(db, Core.MEDIA_TIDY_KEY, JSON.stringify({ at: now, moves: Array.from({ length: nMove }, function (_, i) { return ['demo-' + i, 'file', '', '']; }), trash: Array.from({ length: nTrash }, function (_, i) { return ['demo-t' + i, 'file']; }), rows: [] }));
      msg = 'Preview: in Apps Script this puts ' + nMove + ' files and folders in place and ' + nTrash + ' things the app made in Drive’s trash. Undo puts it all back.';
    } else if (p.undo) {
      if (!st.undo && !st.movedIn) throw new Error('There is nothing to undo.');
      if (st.movedIn && st.from) setSetting(db, Core.MEDIA_FROM_KEY, st.from);  // the old folder is back, so Move in from is too
      st = { scan: st.undo ? JSON.parse(st.undo) : st.scan }; setSetting(db, Core.MEDIA_TIDY_KEY, ''); changed = true; msg = 'Preview: put everything back as it was.';
    }
    if (changed) { setSetting(db, 'Demo Media Tidy', JSON.stringify(st)); s.revision += 1; persist(); }
    var S3 = settings(db), from3 = Core.mediaFolderLinkId(S3[Core.MEDIA_FROM_KEY] || ''), mi = from3 && !st.movedIn ? pretendOld() : null;
    if (mi) mi.items.forEach(function (x) { x.where = x.to === 'media' ? 'Media' : 'PiRaiders'; });
    var res = { home: id ? { name: 'Media', id: id, open: false } : null, plan: id ? Core.mediaTidyPlan(Core.buildModel(db, { year: year, now: now }), st.scan, { answers: {} }) : null, undo: null, message: msg,
      movein: mi ? { from: 'PiRaiders Shared', id: from3, items: mi.items, open: true } : null };
    return p.apply || p.undo || p.movein ? Object.assign(view(p.year || ''), res) : res;
  }
  /** 2.83.0: Make PiRaiders › year › Media, pretend. */
  function demoMediaMake(p) {
    var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'];
    setSetting(db, Core.MEDIA_KEY + year, 'https://drive.google.com/drive/folders/demo-mf'); s.revision += 1; persist();
    return Object.assign(view(p.year || ''), { message: 'Preview: in Apps Script this makes PiRaiders › ' + year + ' › Media with Stadium Playback, Arena Playback, Scripts and Docs and Quick Edits. Point the TriCaster’s bookmark there.' });
  }
  /** R-117 part 2 (24b): a pretend media folder's hype videos and sponsors' folders (the preview's sponsors), for Start the next school year. */
  function demoMediaRollList(p) {
    var db = load().db, S = settings(db), from = p.from || S['Active School Year'];
    if (!Core.mediaFolderId(S, from)) return { on: false, why: '' };
    var M = Core.buildModel(db, { year: from, now: Core.nowIn('America/Chicago') }), kids = [
      { id: 'demo-hype-1', name: 'Football Hype 2026.mp4', folder: false, venue: 'Stadium Playback', sub: 'Hype Videos' },
      { id: 'demo-hype-2', name: 'Volleyball Walk Ons.mp4', folder: false, venue: 'Arena Playback', sub: 'Hype Videos' }];
    (M.sponsors || []).filter(function (sp) { return sp.kind === 'Sponsor'; }).slice(0, 4).forEach(function (sp, i) { kids.push({ id: 'demo-ad-' + i, name: sp.name, folder: true, venue: 'Stadium Playback', sub: 'Ads' }); });
    kids.push({ id: 'demo-ad-x', name: 'Old car wash ad.mp4', folder: false, venue: 'Stadium Playback', sub: 'Ads' });
    return { on: true, from: 'PiRaiders › ' + from + ' › Media', list: Core.mediaRollList(M, kids) };
  }
  function demoMediaRoll(p) {
    var s = load(), db = s.db, n = (p.ids || []).length;
    setSetting(db, Core.MEDIA_KEY + p.to, 'https://drive.google.com/drive/folders/demo-mf2'); s.revision += 1; persist();
    return Object.assign(view(p.to), { moved: n, failed: 0, left: 0, message: 'Preview: in Apps Script this makes PiRaiders › ' + p.to + ' › Media with the same folders' + (n ? ' and moves the ' + n + ' you ticked into it' : '') + '. Point the TriCaster’s bookmark there.' });
  }
  /** R-182 (24v): Start the next school year's Drop Off line in the preview: a made-up folder id, the same Settings as the app, counts only. */
  function demoDropRoll(p) {
    var s = load(), db = s.db, S = settings(db), to = p.to, from = p.from, M = Core.buildModel(db, { year: from, now: Core.nowIn('America/Chicago') });
    var id = 'demo-drop-' + to, subs = Core.dropRollFolders(M, S), schools = {};
    subs.forEach(function (x, i) { if (x.school) schools[x.school] = { id: 'demo-drop-' + to + '-' + i, name: x.name }; });
    setSetting(db, Core.DROP_FOLDER_KEY + ': ' + to, 'https://drive.google.com/drive/folders/' + id);
    var sports = Core.dropRollSports(M, S);  // Q-015: as apiDropRoll
    setSetting(db, Core.DROP_SPORTS_KEY + ': ' + to, sports.length ? JSON.stringify({ ids: sports.map(function (x, i) { return 'demo-drop-sport-' + to + '-' + i; }) }) : '');
    var foot = String(S['Footage Folder ID'] || '');
    if (foot !== id) { if (foot && !S[Core.DROP_OLD_KEY + ': ' + to]) setSetting(db, Core.DROP_OLD_KEY + ': ' + to, JSON.stringify({ id: foot, from: from })); setSetting(db, 'Footage Folder ID', id); setSetting(db, Core.DROP_SCHOOLS_KEY, JSON.stringify(schools)); setSetting(db, Core.FOOTAGE_PROBLEM_KEY, ''); }  // as apiDropRoll
    var M2 = Core.buildModel(db, { year: to, now: Core.nowIn('America/Chicago') }), L = Core.dropShareList(M2, Core.contactDomain(settings(db)));
    setSetting(db, Core.DROP_SHARE_KEY, JSON.stringify({ at: Core.nowIn('America/Chicago'), students: L.emails.length, added: L.emails.length, removed: 0, off: L.off.length, why: '' }));
    s.revision += 1; persist();
    return Object.assign(view(to), { where: 'PiRaiders › ' + to + ' › Drop Off', message: 'Preview: in Apps Script this makes PiRaiders › ' + to + ' › Drop Off with ' + subs.map(function (x) { return x.name; }).join(', ') + ', makes it the Footage folder and shares it with ' + L.emails.length + (L.emails.length === 1 ? ' student’s school email.' : ' students’ school emails.') + (sports.length ? ' Sport folders: ' + sports.map(function (x) { return x.name; }).join(', ') + '.' : '') });
  }
  /** Q-015: Start's Footage step in the preview: next year's made-up Footage folder, the same Settings as the app, counts only. The preview's
   * folders are made up, so nothing is trashed. */
  function demoFootageRoll(p) {
    var s = load(), db = s.db, S = settings(db), to = p.to, main = !!S[Core.DRIVE_MAIN_KEY];
    if (main && !S[Core.DROP_SHELF_KEY + ': ' + to]) setSetting(db, Core.DROP_SHELF_KEY + ': ' + to, 'demo-footage-' + to);
    setSetting(db, Core.FOOT_ROLL_KEY + ': ' + to, JSON.stringify({ at: Core.nowIn('America/Chicago'), trashed: 0, made: main }));
    s.revision += 1; persist();
    return Object.assign(view(to), { pos: 0, total: 0, done: true, trashed: 0, made: main, message: 'Preview: in Apps Script this ' + (main ? 'makes PiRaiders › ' + to + ' › Footage and ' : '') + 'trashes only empty folders the app made. No footage was deleted.' });
  }
  /** Q-015: a year's Footage size in the preview: the drop-offs Tidy filed in that year's Footage (their sizes), each game once. */
  function demoFootageSize(p) {
    var s = load(), db = s.db, year = String(p.year || ''), bytes = 0, files = 0, games = {};
    (db['Drop-offs'] || []).forEach(function (r) {
      if (String(r['School Year']) !== year || !Core.dropFiled({ path: r.Path })) return;
      bytes += Number(r.Bytes) || 0; files += Number(r.Files) || 0; games[r['Event Key'] || r['Drop Key']] = 1;
    });
    return { year: year, done: true, bytes: bytes, files: files, games: Object.keys(games).length, carry: null };
  }
  function demoDropShare() {
    var s = load(), db = s.db, S = settings(db), year = S['Active School Year'];
    if (!Core.dropAppMade(S, year)) throw new Error('The app shares only the Drop Off it made, while it’s the Footage folder.');
    var M = Core.buildModel(db, { year: year, now: Core.nowIn('America/Chicago') }), L = Core.dropShareList(M, Core.contactDomain(S));
    setSetting(db, Core.DROP_SHARE_KEY, JSON.stringify({ at: Core.nowIn('America/Chicago'), students: L.emails.length, added: 0, removed: 0, off: L.off.length, why: '' }));
    s.revision += 1; persist();
    return Object.assign(view(year), { message: 'Shared with ' + Core.plural(L.emails.length, 'student') + '. (The preview’s Drop Off is made up.)' });
  }
  return {
    bugReports: function () { return demoBugs.slice(); },  // R-175: what the preview's Bug reports folder holds (the UI tests read it)
    reset: function () { setClock(scenario()); state = seed(); state.seedVersion = seedVer(); persist(); },  // QA: the scenario's clock starts over too
    /** 2.20.0 (R-27): the scenarios, and which one is on. */
    scenarios: function () { var cur = scenario(), real = dataId() === 'real'; return { list: SCENARIOS.map(function (x) { var n = x.id === cur.id ? cur : x; return { id: x.id, name: x.name, note: real && x.noteReal ? x.noteReal : n.note, at: n.at || '' }; }), current: cur.id }; },
    /** Load a scenario: a fresh copy of the data with its changes, and its pretend date (Reset demo starts it over). */
    setScenario: function (id) {
      var sc = SCENARIOS.filter(function (x) { return x.id === id; })[0] || SCENARIOS[0];
      scenCur = sc.id;
      try { if (sc.id === 'usual') localStorage.removeItem(SCEN_KEY); else localStorage.setItem(SCEN_KEY, JSON.stringify({ id: sc.id })); } catch (e) { /* this visit only */ }
      sc = scenario(); setClock(sc); state = seed(); state.seedVersion = seedVer(); persist();
      return sc.id;
    },
    /** 2.55.0 (R-78): the year scenario's day; setting it reloads that morning (the scenario turns on). */
    yearDay: function () { return yearDay(); },
    setYearDay: function (day) {
      yearDayCur = day < YearSim.FROM ? YearSim.FROM : day > YearSim.TO ? YearSim.TO : day;
      try { localStorage.setItem(YEAR_DAY_KEY, yearDayCur); } catch (e) { /* this visit only */ }
      return this.setScenario('year') && yearDayCur;
    },
    /** 2.26.0: the two datasets, and which one is on. Empty list when the page has only one (the test pages). */
    datasets: function () {
      if (!hasReal()) return { list: [], current: 'mix' };
      return { list: [
        { id: 'mix', name: 'Demo mix', note: 'Your crews and answers from the Overview sheet (Oct 9), with made-up hiring, independent games and sign-ups so every screen has something in it.' },
        { id: 'real', name: 'Your data only', label: String(window.DEMO_REAL_LABEL || ''), note: 'Exactly what your Export data and Export settings files held on ' + Core.fmtDate(String(window.DEMO_REAL_LABEL || '').slice(0, 10), { year: true }) + ', nothing made up. Not in an export: availability answers, forms, To-do ticks, messages and the change log, so those start empty.' }
      ], current: dataId() };
    },
    /** Switch the dataset: a fresh copy of it, with the scenario that's on (its date and changes). */
    setData: function (id) {
      dataCur = id === 'real' && hasReal() ? 'real' : 'mix';
      try { if (dataCur === 'real') localStorage.setItem(DATA_KEY, 'real'); else localStorage.removeItem(DATA_KEY); } catch (e) { /* this visit only */ }
      setClock(scenario()); state = seed(); state.seedVersion = seedVer(); persist();
      return dataCur;
    },
    /** 2.55.0 (R-78): the preview's data before any scenario, with this year's made-up hiring in the spring (the year simulation's start). */
    yearBase: function () { var db = copy(baseDb()); demoFiles(db); demoInventory(db); shiftHiring(db, HIRE_SHIFT); return db; },
    /** Test hook: edit the stored "Sheet" directly, as if someone typed in it. */
    mutate: function (fn) { load(); fn(state.db); state.revision += 1; persist(); },
    api: function () {
      return {
        demo: true,
        autoUpdate: function () { return later(function () { return { skipped: 'preview' }; }); },  // 2.52.0 (1533): nothing installs in the preview
        sendLook: function (url) {  // R-113 part 1: as apiSendLook, with made-up names (the preview has no Drive)
          return later(function () {
            var u = Core.sendLink(url);
            if (!u) return { ok: false, error: 'The app takes only a page’s address that starts with https://.' };
            if (/^https:\/\/(docs|drive)\.google\.com\/.*\/folders\//i.test(u.split(/[?#]/)[0])) return { ok: false, error: 'That’s a folder. Open a file inside it and send that.' };
            var kind = Core.sendKind(u), names = { slides: 'Senior Night slides (sample)', sheet: 'Spring schedule (sample)', doc: 'PA script (sample)', drive: 'A file in Drive (sample)' };
            return names[kind] ? { ok: true, kind: kind, name: names[kind] } : { ok: true, kind: kind };
          });
        },
        updatesWarnings: function (list) { return later(function () { return (list || []).slice(); }); },  // 2.95.3 (R-119 #3): no Drive folder in the preview
        appUrlSeen: function (url) {  // R-145 part 2 (D-b): as apiAppUrlSeen: only a real /exec link, no revision bump
          return later(function () {
            load(); var value = Core.appUrlSeenValue(url, Core.nowIn('America/Chicago').slice(0, 10)); if (!value) return { ok: false, value: '' };
            var rows = state.db.Settings = state.db.Settings || [], row = rows.filter(function (r) { return r.Setting === Core.APP_SEEN_KEY; })[0];
            if (row) row.Value = value; else rows.push({ Setting: Core.APP_SEEN_KEY, Value: value, Notes: '' });
            persist(); return { ok: true, value: value };
          });
        },
        updater: function (fn) { var args = Array.prototype.slice.call(arguments, 1); return later(function () { if (!demoUpdater[fn]) throw new Error('No updater function ' + fn); return demoUpdater[fn].apply(null, args); }, 400); },
        bootstrap: function (year) { return later(function () { return view(year); }, 60); },
        save: function (p) { return later(function () { return save(p); }, 220); },
        syncForms: function (year) { return later(function () { return Object.assign(view(year), { updated: 0, message: 'Answers are up to date. (The demo has no live form, so nothing new arrives.)' }); }); },
        buildForms: function (year, opts) {
          return later(function () {
            var s = load(), db = s.db, now = Core.nowIn('America/Chicago');
            var M = Core.buildModel(db, { year: year });
            opts = opts || {};
            var groups = opts.groups && opts.groups.length ? opts.groups : [Core.CREW_GROUP];
            var created = 0, closed = 0, added = 0;
            db.Forms = db.Forms || []; db['Form Map'] = db['Form Map'] || [];
            // 2.31.0 (R-23), same as Forms.gs: the Crew form (in testing at first) replaces the year's older forms; each shift on its month's page.
            if (groups.indexOf(Core.CREW_GROUP) >= 0) {
              var crew = Core.crewFormOf(db, year), wants = Core.crewWants(M, db, crew ? crew['Form ID'] : '');
              if (!crew && (wants.length || opts.empty)) {
                crew = { 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': 'demo-crew-' + year, 'Edit URL': '', 'Responder URL': 'https://forms.gle/demo-crew', State: 'Testing', 'Last Synced At': '', 'Workbook ID': 'demo' };
                db.Forms.forEach(function (f) { if (f['School Year'] === year && ['Games', 'Extra Dates', 'Skills Check-in'].indexOf(f['Form Group']) >= 0 && f.State !== 'Closed') { f.State = 'Closed'; closed++; } });
                db.Forms.push(crew); created++;
              }
              if (crew) wants.forEach(function (w) {
                var sh = w.shift, words = Core.crewQuestion(sh);
                if (w.q && w.words) { w.q['Question Title'] = words.title; added++; return; }  // 2.32.0: the title only (answers kept), as Forms.gs
                if (w.q) { w.q['Question Title'] = words.title; w.q['Work Start'] = sh.start; w.q['Work End'] = sh.end; w.q['Added At'] = now; added++; return; }
                db['Form Map'].push({ 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': crew['Form ID'], 'Question ID': String(100000 + Math.floor(Math.random() * 899999)), 'Shift Key': sh.key, 'Question Title': words.title,
                  'Work Start': sh.start, 'Work End': sh.end, 'Event Key': sh.eventKey, 'Added At': w.keepAdded !== null ? w.keepAdded : now });
                added++;
              });
            }
            // The older Games and Extra Dates forms, only when asked for by name (as Forms.gs).
            ['Games', 'Extra Dates'].forEach(function (g) {
              if (groups.indexOf(g) < 0) return;
              var has = db.Forms.some(function (f) { return f['School Year'] === year && f['Form Group'] === g; });
              var any = M.activeShifts.some(function (sh) { return sh.form === g && !sh.event.tentative && sh.end > M.now; });
              if (!has && (any || opts.empty)) { db.Forms.push({ 'School Year': year, 'Form Group': g, 'Form ID': 'demo-' + g.replace(/\W/g, '').toLowerCase() + '-' + year, 'Edit URL': '', 'Responder URL': 'https://forms.gle/demo-' + g.replace(/\W/g, '').toLowerCase(), State: 'Linked', 'Last Synced At': '', 'Workbook ID': 'demo' }); created++; }
              var form = db.Forms.filter(function (f) { return f['School Year'] === year && f['Form Group'] === g; })[0];
              if (!form) return;
              M.activeShifts.forEach(function (sh) {
                if (sh.form !== g || sh.event.tentative || sh.end <= M.now) return;
                var q0 = db['Form Map'].filter(function (q) { return q['Shift Key'] === sh.key && q['Form ID'] === form['Form ID']; })[0];
                var title = Core.fmtDate(sh.date, { year: true }) + ' | ' + sh.label + ' | Work: ' + Core.fmtRange(sh.start, sh.end);
                if (q0) { if (String(q0['Work Start']).slice(0, 16) !== sh.start || String(q0['Work End']).slice(0, 16) !== sh.end) { q0['Question Title'] = title; q0['Work Start'] = sh.start; q0['Work End'] = sh.end; q0['Added At'] = now; added++; } return; }
                db['Form Map'].push({ 'School Year': year, 'Form Group': g, 'Form ID': form['Form ID'], 'Question ID': String(100000 + Math.floor(Math.random() * 899999)), 'Shift Key': sh.key, 'Question Title': title, 'Work Start': sh.start, 'Work End': sh.end, 'Event Key': sh.eventKey, 'Added At': now });
                added++;
              });
            });
            if (added || created || closed) { s.revision += 1; persist(); }
            var parts = [];
            if (created) parts.push(created + ' form' + (created > 1 ? 's' : '') + ' created (demo)' + (Core.crewFormOf(db, year) && Core.crewFormOf(db, year).State === 'Testing' && groups.indexOf(Core.CREW_GROUP) >= 0 ? '; the Crew form is in testing, so students don’t get its link yet' : ''));
            if (closed) parts.push(closed + ' older form' + (closed > 1 ? 's' : '') + ' closed (replaced by the Crew form)');
            if (added) parts.push(added + ' shift question' + (added > 1 ? 's' : '') + ' added or updated (demo)');
            return Object.assign(view(year), { added: added, message: parts.length ? parts.join('; ') + '.' : 'Every upcoming shift is already on its form.' });
          });
        },
        /* 2.31.0 (R-23): Put everything in one folder… The preview has no Drive: it shows the same check screen and remembers the move in its copy. */
        /* 2.33.0 (R-42): Check the Crew form, against the pretend form (demoCrewFacts). Fix records, forgets and builds, as Forms.gs. */
        crewCheck: function (year, opts) {
          var api = this;
          return later(function () {
            var s = load(), db = s.db; year = year || settings(db)['Active School Year']; opts = opts || {};
            var rec = Core.crewFormOf(db, year); if (!rec) return { check: { none: true, ok: true, problems: [] } };
            var now = Core.nowIn('America/Chicago'), res = Core.crewCheck(Core.buildModel(db, { year: year, now: now }), db, rec, demoCrewFacts(db, rec)), done = [];
            var finish = function (built) {
              var s2 = load(), d2 = s2.db, r2 = Core.crewFormOf(d2, year) || rec, res2 = Core.crewCheck(Core.buildModel(d2, { year: year, now: now }), d2, r2, demoCrewFacts(d2, r2));
              setOne(d2, Core.crewCheckKey(year), Core.crewCheckValue(res2, now)); s2.revision += 1; persist();
              return Object.assign(view(year), { check: demoCrewPage(res2, now), message: (done.length ? done.join('; ') + '. ' : '') + (built ? built.message + ' ' : '') + Core.crewCheckSummary(res2) });
            };
            if (!opts.fix) return finish(null);
            var plant = demoPlant(db);
            if (res.forget.length) {
              // B-20: a deleted question typed again by hand is recorded below, not asked again (as apiCrewCheck counts it).
              var again = db['Form Map'].filter(function (q) { return q['Form ID'] === rec['Form ID'] && res.forget.indexOf(String(q['Question ID'])) >= 0 && !res.adopt.some(function (a) { return a['Shift Key'] === q['Shift Key']; }); }).length;
              db['Form Map'] = db['Form Map'].filter(function (q) { return !(q['Form ID'] === rec['Form ID'] && res.forget.indexOf(String(q['Question ID'])) >= 0); }); plant.gone = [];
              if (again) done.push(again + ' deleted question' + (again > 1 ? 's' : '') + ' forgotten (Build asks ' + (again > 1 ? 'them' : 'it') + ' again)');
            }
            if (res.adopt.length) { res.adopt.forEach(function (q) { db['Form Map'].push(q); }); plant.stray = (plant.stray || []).filter(function (x) { return !res.adopt.some(function (q) { return q['Question ID'] === x.id; }); }); done.push(res.adopt.length + ' question' + (res.adopt.length > 1 ? 's' : '') + ' recorded'); }
            setOne(db, 'Demo Crew Form', JSON.stringify(plant)); s.revision += 1; persist();
            return res.problems.some(function (p) { return p.fix === 'build' || p.fix === 'fix'; }) ? api.buildForms(year, { groups: [Core.CREW_GROUP] }).then(finish) : finish(null);
          }, 500);
        },
        crewTrash: function (p) {
          var api = this;
          return later(function () {
            var s = load(), db = s.db, plant = demoPlant(db);
            if (!(plant.others || []).some(function (o) { return o.id === p.id; })) throw new Error('That form is one the app uses, so it stays.');
            plant.others = plant.others.filter(function (o) { return o.id !== p.id; }); setOne(db, 'Demo Crew Form', JSON.stringify(plant)); s.revision += 1; persist();
            return api.crewCheck(p.year, {});
          }, 300);
        },
        /* 2.34.0 (decision 996): the PCF folder in the PiRaiders folder. The preview's Drive is pretend: a folder it made, or one you moved, is inside. */
        pcfFolder: function (o) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), main = S['PiRaiders Folder ID'] ? 'PiRaiders' + (S['Active School Year'] ? ' › ' + S['Active School Year'] : '') : '', moved = JSON.parse(S['Demo PCF Inside'] || '[]');
            o = o || {};
            if (o.make) { var name = Core.pcfFolderName(S), id = 'demo-pcf-' + name.replace(/\W+/g, '').toLowerCase(); moved.push(id); setOne(db, 'Demo PCF Inside', JSON.stringify(moved)); s.revision += 1; persist();
              return { id: id, url: 'https://drive.google.com/drive/folders/' + id, name: name, where: main || 'the workbook’s folder' }; }
            var fid = Core.driveFolderId(o.id || S['Hiring PCF Folder']); if (!fid) return { none: true };
            if (o.move && main && moved.indexOf(fid) < 0) { moved.push(fid); setOne(db, 'Demo PCF Inside', JSON.stringify(moved)); s.revision += 1; persist(); }
            return { id: fid, inside: !!main && moved.indexOf(fid) >= 0, hasMain: !!main, name: 'PCF folder', main: main, moved: !!o.move && !!main };
          }, 200);
        },
        /* 2.37.0 (R-47, decision 1059): an agreement copy. The preview's Drive is pretend: nothing is uploaded or kept, only a made-up id. */
        agreementSave: function (p) {
          return later(function () {
            p = p || {}; var s = load(), row = (s.db.Students || []).filter(function (r) { return String(r['Student Key']) === String(p.student || ''); })[0];
            if (!row) return { message: 'That student isn’t on the roster.' };
            var st = { firstName: String(row['First Name'] || ''), last: String(row['Last Name'] || ''), name: String(row['Scheduling Name'] || '') };
            if (p.data) { var ext = Core.AGREE_MIMES[String(p.mime || '')]; if (!ext) return { message: 'Attach a PDF or a photo (JPG, PNG, HEIC).' };
              return { id: 'demo-agree-' + String(p.student).toLowerCase(), name: Core.agreementFileName(st, ext), where: 'PiRaiders › ' + Core.AGREE_FOLDER + ' (pretend)' }; }
            if (!Core.driveFileId(p.url)) return { message: 'That isn’t a Google Drive file link.' };
            return { id: 'demo-agree-' + String(p.student).toLowerCase(), name: Core.agreementFileName(st, 'pdf'), where: 'PiRaiders › ' + Core.AGREE_FOLDER + ' (pretend)', moved: true };
          }, 300);
        },
        // 2.38.0 (R-34): a pretend file; nothing is uploaded and no link is read. Open says it's a pretend file.
        eventFileSave: function (p) {
          return later(function () {
            p = p || {}; demoFileN++;
            if (p.data !== undefined && p.data !== null && !p.url) { var ext = Core.fileExtFor(p.mime); if (!ext) return { message: 'Attach a PDF, Word, Excel, PowerPoint, text or CSV file, a photo, or an MP4 or MOV video.' };
              if (!String(p.data)) return { message: 'That file is empty.' };  // 2.61.1: same as Drive.gs
              return { id: 'demo-file-' + demoFileN, name: Core.eventFileName({ date: p.date, name: p.name }, p.kind, ext, String(p.own || '').slice(0, 100)), url: '', where: 'PiRaiders › ' + (p.year || '') + ' › ' + Core.EVENT_FILES_FOLDER + ' (pretend)', access: 'private', mime: String(p.mime) }; }
            if (/\/drive\/(u\/\d+\/)?folders\//.test(String(p.url || ''))) return { message: 'That’s a folder. Link a file inside it.' };  // 2.61.1: same as Drive.gs
            if (!Core.driveFileId(p.url) || !/^https:\/\/(drive|docs)\.google\.com\//i.test(String(p.url || '').trim())) return { message: 'That isn’t a Google Drive or Google Docs link.' };
            // Q-076: Add… in the Library says what it wants (p.want), so the pretend file is that kind
            var want = { slideshow: ['application/vnd.google-apps.presentation', ''], video: ['video/mp4', '.mp4'], still: ['image/png', '.png'] }[p.want];
            if (want) return { id: 'demo-file-' + demoFileN, name: 'Linked file ' + demoFileN + ' (pretend)' + want[1], url: String(p.url || ''), access: 'school', mime: want[0] };
            return { id: 'demo-file-' + demoFileN, name: 'Linked file ' + demoFileN + ' (pretend)', url: '', access: 'school' };
          }, 300);
        },
        eventFileShare: function (p) { return later(function () { return { added: 0, already: 0, crew: 0, message: 'Preview: nothing is shared. In the app, the crew gets view access with their school email.' }; }, 200); },
        /* 2.64.0 (R-87): Import media and scripts…, pretend. A made-up Stadium Playback folder shaped like yours (ads, hype videos, Band Night,
         * MTP, WMI, the season's scripts) and a made-up AV workbook with four tabs; shortcuts and copies are pretend ids. Nothing is read or made in Drive. */
        mediaImportBrowse: function (p) { return later(function () { return demoImportDrive().browse(String((p || {}).folder || '')); }, 200); },
        /* R-166 part 1 (2939): PiRaiders › Training, pretend: a made-up folder with a Pictures folder and four made-up materials. */
        bugReport: function (r) {  // R-175 part 1: as apiBugReport; the cleaned file goes in a made-up Drive list kept in memory only (never localStorage)
          return later(function () {
            r = r || {}; if (!String(r.what || '').trim()) return { ok: false, why: 'empty' };
            var db = load().db, S = Core.settingsMap(db), when = Core.nowIn('America/Chicago').slice(0, 16) + ':00';
            var names = Core.bugNames(db);  // hunt Nov 15: as apiBugReport
            var rep = Core.bugReportText({ what: r.what, expected: r.expected, urgent: !!r.urgent, screen: r.screen, tab: r.tab, version: Core.VERSION, layout: S['Schema Version'] || '', year: r.year || S['Active School Year'] || '', when: when, browser: r.browser, errors: r.errors }, names);
            var name = rep.name;
            demoBugs.push({ name: name, text: rep.text });
            return { ok: true, name: name, url: '', where: 'PiRaiders (sample) › ' + Core.BUG_FOLDER };
          }, 200);
        },
        /* R-175 part 2: Your reports, as apiBugReports: the reports sent in this visit, plus three made-up older ones with the loop's lines
         * (no student's details: they say Student 1 as a cleaned report would). */
        bugReports: function () {
          return later(function () {
            var mk = function (when, screen, what, urgent, tail) { var r = Core.bugReportText({ what: what, screen: screen, version: '2.144.0', year: '2026-2027', when: when, urgent: urgent }, []); return { name: r.name, text: r.text + (tail ? tail + '\n' : '') }; };
            var rows = demoBugs.concat([
              mk('2026-10-07T15:40:00', 'Crews › Schedule', 'Auto-fill put Student 1 on two cameras at the same game after I moved the shift.', false, 'Queued as serious on Oct 7'),
              mk('2026-10-05T08:05:00', 'Today', 'The weekly email said 3 games but Today shows 2.', false, 'Queued as small on Oct 5\nFixed in 2.144.0'),
              mk('2026-10-02T19:12:00', 'Hiring › Interviews', 'The interview slot jumped an hour when I saved.', false, 'Couldn’t repeat it on Oct 3: the slot saved at 4:30 each time we tried. Send another if it happens again.')
            ]);
            return { ok: true, reports: Core.bugReportRows(rows, []), url: '', where: 'PiRaiders (sample) › ' + Core.BUG_FOLDER };
          }, 150);
        },
        trainingFolder: function () { return later(function () { var d = demoImportDrive(), f = d.byId['demo-fold-training']; return { folder: { id: f.id, name: f.name, url: d.url(f) }, where: 'PiRaiders (sample) › Training' }; }, 150); },
        /* 2.111.0 (R-125 part 2): logos, pretend. A made-up "Logos Edit-assets" folder named like his (a picture per Shorthand, Royse City's by name
         * in Unedited, two that fit no school); each picture is a made-up badge with the code on it. Nothing is read from Drive or saved. */
        logoScan: function (p) {
          return later(function () {
            var f = String((p || {}).folder || '').trim();
            if (f && !/demo-logos|drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(f)) return { message: 'That folder can’t be opened. Check the link, and that it’s shared with you.', ask: true };
            var files = Core.SCHOOL_SEED.filter(function (s) { return s[2] !== 'RCHS'; }).map(function (s) { return { id: 'demo-logo-' + s[2], name: s[2] + '.png', mime: 'image/png', path: '' }; });
            files.push({ id: 'demo-logo-RCHS', name: 'RoyseCity_Logo.png', mime: 'image/png', path: 'Unedited' }, { id: 'demo-logo-bg01', name: 'Background.png', mime: 'image/png', path: '' }, { id: 'demo-logo-bg02', name: 'District 9-6A banner.jpg', mime: 'image/jpeg', path: 'Unedited' });
            files.push({ id: 'demo-logo-SG-girls', name: 'SG-girls.png', mime: 'image/png', path: '' }, { id: 'demo-logo-GAR-lady', name: 'Garland Lady Owls.png', mime: 'image/png', path: 'Unedited' });  // R-158 part 3b: girls' logos
            return { folder: { id: 'demo-logos', name: 'Logos Edit-assets', url: '' }, files: files, more: 0 };
          }, 250);
        },
        logoStamps: function (p) { return later(function () { var out = {}; ((p || {}).ids || []).slice(0, 200).forEach(function (id) { out[id] = '2026-01-01T00:00:00'; }); return { stamps: out }; }, 150); },  // R-151: the made-up logos never change
        logoImages: function (p) { return later(function () { var out = {}; ((p || {}).ids || []).slice(0, 40).forEach(function (id) { out[id] = /^demo-trn-pic-/.test(id) ? demoTrainPic(id) : demoLogoSvg(id); }); var st = {}; Object.keys(out).forEach(function (id) { st[id] = '2026-01-01T00:00:00'; }); return { images: out, stamps: st }; }, 150); },
        /* R-172 part 2: Find logos online…, pretend. No network: each school gets a made-up result by its name (found by code, found by
         * Claude, one to check, Low quality, or none), a drawn badge for its picture and a made-up page address. Costs are made up too. */
        logoFindInfo: function () { return later(function () { var S = settings(load().db), c = Core.logoFindCapLeft(demoAiLog, S, Core.nowIn('America/Chicago')); return { cap: c.cap, used: c.used, left: c.left, year: c.year, on: true, key: true, preview: true }; }, 80); },
        logoFind: function (p) {
          return later(function () {
            p = p || {}; var s0 = load(), db = s0.db, S = settings(db), now = Core.nowIn('America/Chicago'), year = p.year || S['Active School Year'];
            var cap = Core.logoFindCapLeft(demoAiLog, S, now); if (cap.left <= 0 && p.over !== true) return { capped: true, cap: cap.cap, used: cap.used };  // R-172 part 3 (3301): Go ahead anyway passes the budget
            var row = (db.Schools || []).filter(function (r) { return String(r['School Key']) === String(p.key || ''); })[0], s = row ? Core.schoolList({ Schools: [row] })[0] : null;
            if (!s) return { message: 'That school isn’t on the list any more.' };
            if (Core.logoFindOwn(s) || Core.schoolLogo(s)) return { skipped: true, key: s.key };
            var h = 0; for (var i = 0; i < s.name.length; i++) h = (h * 31 + s.name.charCodeAt(i)) % 997;
            var kind = ['code', 'claude', 'check', 'low', 'none'][h % 5], slug = Core.logoSlug(s.name) + '-' + (Core.logoSlug(s.mascot) || 'school');
            var answer = kind === 'none' ? { found: false, why: 'Preview: no logo found (made up).' } : { found: true, img: 'https://example.org/logos/' + slug + '.png', page: kind === 'code' ? Core.LOGO_FIND_SITE + slug + '/' : 'https://example.org/' + slug + '/athletics', kind: kind === 'code' ? 'logo project' : 'school site', sure: kind === 'check' ? 'unsure' : 'sure', why: 'Preview: a made-up page.', alts: kind === 'code' ? [{ url: 'https://example.org/logos/' + slug + '-lady.png', tag: 'lady' }] : [] };
            var size = kind === 'none' ? null : kind === 'low' ? { w: 300, h: 260 } : { w: 1200, h: 800 }, look = kind === 'none' ? null : { is_logo: true, matches: kind !== 'check', main: true, watermark: false, blurry: false, why: 'Preview (made up).' };
            var v = Core.logoFindVerdict({ answer: answer, look: look, size: size }), cost = kind === 'code' ? 0.006 : 0.11, run = String(p.run || 'LFdemo');
            demoAiLog.push({ When: now, Feature: 'logo', Model: 'claude-sonnet-5-5', Seconds: 4, Cost: cost, Result: 'ok', Note: 'Preview (made up)' });
            var patch = Core.logoFindPatch(s, v, { how: kind === 'code' ? 'code' : 'claude', img: answer.img, page: answer.page, kind: answer.kind, size: size, file: kind === 'none' ? '' : 'demo-logo-' + ((s.code || '').replace(/[^A-Za-z0-9]/g, '') || 'NEW'), run: run, now: now, year: year, alts: answer.alts });
            if (patch) { Object.keys(patch).forEach(function (k) { row[k] = patch[k]; }); s0.revision++; persist(); }
            return Object.assign(view(year), { key: s.key, s: v.s, why: v.why, how: kind === 'code' ? 'code' : 'claude', cost: cost, run: run, cap: cap.cap, used: Math.round((cap.used + cost) * 10000) / 10000 });
          }, 500);
        },
        logoFindUndo: function (p) {
          return later(function () {
            p = p || {}; var s0 = load(), db = s0.db, S = settings(db), now = Core.nowIn('America/Chicago'), n = 0;
            Core.logoFindUndo({ schools: Core.schoolList(db) }, String(p.run || ''), now).forEach(function (u) { var row = (db.Schools || []).filter(function (r) { return String(r['School Key']) === u.key; })[0]; if (row) { Object.keys(u.patch).forEach(function (k) { row[k] = u.patch[k]; }); n++; } });
            if (n) { s0.revision++; persist(); }
            return Object.assign(view(p.year || S['Active School Year']), { undone: n });
          }, 300);
        },
        boardTrash: function (p) { return later(function () { var ids = ((p || {}).ids || []).slice(0, 60).map(String); ids.forEach(function (id) { if ((p || {}).undo) delete demoTrashed[id]; else demoTrashed[id] = 1; }); return { done: ids, kept: [] }; }, 200); },  // R-158 part 1: the preview has no Drive: it says done
        // R-158 part 4 (2977): the preview has no Drive: three made-up pictures of a button removed earlier, until Clean up trashes them
        highlightFolders: function (p) { return later(function () {  // R-161 part 1b: Make the folders (made-up ids; nothing in a real Drive)
          if (p && p.undo) return { undone: (p.undo || []).length, gone: (p.undo || []).slice() };
          var db = load().db, S = Core.settingsMap(db), M = Core.buildModel(db, { year: String(S['Active School Year'] || ''), now: '2026-10-09T10:00' });
          return { folder: 'demo-hl-folder', made: Core.highlightFoldersMissing(M).map(function (e, i) { return { id: 'demo-hlf-' + (i + 1), name: Core.gameFolderName(e) }; }), had: 0 };
        }, 400); },
        // Q-153: as apiMediaFolders, with made-up folders (the preview has no Drive): a sponsor's ad under Sponsors › its sponsor, hype
        // videos, slideshows under Slideshows › the show, the band and cheer under Spirit, anything named for last year in Archives › 2025-2026
        // (the Drive layout's name); Finish #25: every kind, as the server: scripts and reads under Scripts, runs of show under Run of show,
        // highlights under Highlights, other files under Other files
        mediaFolders: function () { return later(function () {
          var db = load().db, S = Core.settingsMap(db), year = String(S['Active School Year'] || ''), out = {};
          var spName = function (k) { var s = (db.Sponsors || []).filter(function (x) { return String(x['Sponsor Key']) === String(k); })[0]; return String((s && (s.Name || s['Sponsor Name'])) || 'Other sponsors'); };
          (db['Event Files'] || []).forEach(function (r) {
            var kind = Core.fileKind(r.Kind), id = String(r['Drive ID'] || ''), nm = String(r.Name || r.Button || '');
            if (!id || (r['School Year'] && year && String(r['School Year']) !== year)) return;
            out[id] = /last year|2025/i.test(nm) ? 'Archives › 2025-2026' : kind === 'Script' ? 'Scripts' : kind === 'Run of show' || kind === 'Rundown' ? 'Run of show'
              : kind === 'Highlights' ? 'Highlights' : kind === 'Other' || kind === 'BoxCast picture' ? 'Other files' : r['Sponsor Key'] ? 'Sponsors › ' + spName(r['Sponsor Key']) : /hype|runout/i.test(nm) ? 'Hype videos'
              : /slide/i.test(nm) ? 'Slideshows › ' + (nm.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/\s*slides?(\s*\d+)?$/i, '').trim() || 'Other') : /drumline|band|pacesetter|cheer/i.test(nm) ? 'Spirit › Band and cheer' : 'Game night';
          });
          var venueOf = {}; (db.Boards || []).forEach(function (b) { venueOf[String(b['Board Key'])] = String(b.Venue || ''); });
          Core.seasonMediaDriveIds(db).forEach(function (id) {
            if (out[id]) return;
            var b = (db['Board Buttons'] || []).filter(function (r) { return String(r['Drive ID'] || '') === id; })[0];
            out[id] = venueOf[String(b && b['Board Key'])] || 'Season media';
          });
          return { folders: out, more: false, left: 0 };
        }, 50); },
        libraryUnused: function () { return later(function () { var used = Core.libraryUsedIds(load().db); return { files: [['demo-orphan-1', 'Senior night slide 1.png'], ['demo-orphan-2', 'Senior night slide 2.png'], ['demo-orphan-3', 'Senior night slide 3.png']].filter(function (f) { return !demoTrashed[f[0]] && !used[f[0]]; }).map(function (f) { return { id: f[0], name: f[1], where: 'Senior night slides', at: '2026-09-28T16:05' }; }), more: false, looked: true }; }, 400); },
        // R-94 part 1: as apiBoardSizes, with made-up sizes (the preview has no Drive): a tall phone picture for Senior night's slide 2, the
        // drumline's PowerPoint as a slide deck, the hype video at 1920 × 1080, anything else a 1600 × 900 PNG; a file that isn't the preview's: not read.
        boardSizes: function (p) {
          return later(function () {
            load(); p = p || {}; var out = { files: {}, buttons: {}, notReady: 0, failed: 0, off: false };
            var made = function (id) { return id === 'demo-board-4' ? { mime: 'image/jpeg', w: 1080, h: 1920 } : id === 'demo-board-2' ? { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' } : /hype/.test(id) ? { mime: 'video/mp4', w: 1920, h: 1080 } : { mime: 'image/png', w: 1600, h: 900 }; };
            [['Event Files', 'File Key', p.files, out.files, true], ['Board Buttons', 'Button Key', p.buttons, out.buttons, false]].forEach(function (t) {
              var keys = {}; (t[2] || []).slice(0, 60).forEach(function (k) { keys[String(k)] = 1; });
              (state.db[t[0]] || []).forEach(function (r) {
                var id = String(r['Drive ID'] || '');
                if (!keys[String(r[t[1]])] || (t[4] && Core.fileKind(r.Kind) !== 'Board') || r['Picture Info'] || !id) return;
                if (!/^demo-/.test(id)) { out.failed++; return; }
                r['Picture Info'] = Core.picInfoValue(made(id)); t[3][String(r[t[1]])] = r['Picture Info'];
              });
            });
            persist(); return out;
          }, 250);
        },
        // R-94 part 2a (3493): as apiBoardZip, without Drive: the same names in play order and what's left out; no file is made (url '').
        boardZip: function (p) {
          return later(function () {
            var s0 = load(), db = s0.db; p = p || {}; var M = Core.buildModel(db, { year: settings(db)['Active School Year'], now: Core.nowIn('America/Chicago').slice(0, 16) }), ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;
            if (p.logos || p.allLogos) {  // Q-043: a board's logos, as apiBoardZip (the names it would hold; no picture is read or converted)
              var Z = p.allLogos ? Core.schoolLogoZipList(M) : Core.boardLogoZipList(M, String(p.logos)); if (!Z.board && !Z.all) throw new Error('That playback system isn’t in Settings › General › Playback Systems any more. Save, then try again.');
              var zs = Z.missing.map(function (m) { return { name: m.name, why: m.why }; });
              if (!Z.files.length) throw new Error(zs.length ? 'Nothing to zip: ' + zs.map(function (s) { return s.name + ': ' + s.why; }).join('; ') + '.' : Z.all ? 'No school has a logo yet.' : 'There are no opponents on ' + Z.board.name + '’s Logos part yet.');
              return { parts: [{ name: Core.boardLogoZipName(M, Z) + '.zip', id: '', url: '', open: '', names: Z.files.map(function (f) { return f.file; }) }], files: Z.files.length, skipped: zs, notes: [], where: 'Event files › Media', demo: true, logos: true };
            }
            if (p.sport) {  // Q-014: a sport's set, as apiBoardZip
              var sp = Core.boardSportById(M, p.sport); if (!sp) throw new Error('That sport isn’t in the Media Router any more. Save, then try again.');
              var sl = Core.boardSetZipList(sp);
              if (!sl.files.length) throw new Error(sl.skipped.length ? 'Nothing to zip: ' + sl.skipped.map(function (s) { return s.name + ' is ' + s.why; }).join('; ') + '.' : 'There are no files on the set yet.');
              return { parts: [{ name: Core.boardSetZipName(sp) + '.zip', id: '', url: '', open: '', names: sl.files.map(function (f) { return f.name; }) }], files: sl.files.length, skipped: sl.skipped, where: 'Event files › Media', demo: true };
            }
            if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
            var w = p.system ? Core.playbackLoadWork(M, ev, String(p.system)) : Core.boardWork(M, ev);  // Q-172 step 2: from the Media Router, only what that system loads
            if (!w) throw new Error('That playback system doesn’t load this game any more. Save, then try again.');
            var b = p.button ? w.buttons.filter(function (x) { return x.key === String(p.button) || x.keys.indexOf(String(p.button)) >= 0; })[0] : null;
            if (p.button && !b) throw new Error('That media isn’t on the event any more. Save, then try again.');
            var list = Core.boardZipList(w, b ? b.key : '');
            if (!list.files.length) throw new Error(list.skipped.length ? 'Nothing to zip: ' + list.skipped.map(function (s) { return s.name + ' is ' + s.why; }).join('; ') + '.' : 'There are no files on ' + (b ? 'that media' : 'the display') + ' yet.');
            return { parts: [{ name: Core.boardZipName(ev, b) + '.zip', id: '', url: '', open: '', names: list.files.map(function (f) { return f.name; }) }], files: list.files.length, skipped: list.skipped, where: 'Event files › ' + Core.gameFolderName(ev), demo: true };
          }, 400);
        },
        // R-86: as apiMatchupBg / apiMatchupPut / apiMatchupZip, without Drive. The background is a made-up gradient drawn here (never a real
        // picture); a picture is "kept" as a pretend Drive id (no file); the zip names the pictures in order and makes no file (url '').
        matchupBg: function () {
          return later(function () {
            var S = settings(load().db), id = Core.matchupOptions(S).bg; if (!id) return { none: true };
            if (typeof document === 'undefined') throw new Error('The preview draws its pictures in the browser.');
            var cv = document.createElement('canvas'); cv.width = 1600; cv.height = 900; var g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 1600, 900);
            gr.addColorStop(0, '#0b2545'); gr.addColorStop(0.55, '#13315c'); gr.addColorStop(1, '#8d1b2b'); g.fillStyle = gr; g.fillRect(0, 0, 1600, 900);
            return { data: cv.toDataURL('image/png').split(',')[1], mime: 'image/png', name: 'Matchup background (made up for the preview).png', id: id };
          }, 200);
        },
        matchupPut: function (p) {
          return later(function () {
            p = p || {}; var db = load().db;
            if (!(db.Events || []).some(function (r) { return r['Event Key'] === p.event; })) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
            if (!/^[A-Za-z0-9+\/]+=*$/.test(String(p.data || '')) || String(p.data).slice(0, 8) !== 'iVBORw0K') throw new Error('The picture the page made isn’t a PNG. Try again.');
            demoFileN++; return { id: 'demoMatchup' + String(demoFileN).padStart(6, '0'), url: '', where: 'PiRaiders › ' + settings(db)['Active School Year'] + ' › Exports › BoxCast › ' + Core.MATCHUP_FOLDER, folderUrl: '', demo: true };
          }, 150);
        },
        matchupZip: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db), names = [];
            (Array.isArray(p.events) ? p.events : []).forEach(function (k) {
              var r = (db['Event Files'] || []).filter(function (x) { return x['Event Key'] === k && Core.fileKind(x.Kind) === Core.MATCHUP_KIND && x['Drive ID']; })[0];
              if (r && names.indexOf(r.Name + '.png') < 0) names.push(r.Name + '.png');
            });
            if (!names.length) throw new Error('None of those broadcasts has a picture yet.');
            return { name: Core.matchupZipName(S['Program Name'], String(p.label || '')), id: '', url: '', open: '', files: names.length, names: names, skipped: [], where: 'PiRaiders › ' + S['Active School Year'] + ' › Exports › BoxCast › ' + Core.MATCHUP_FOLDER, demo: true };
          }, 300);
        },
        // R-94 part 2b (3491): as apiBoardFitGet / apiBoardFitPut, without Drive: a made-up picture of the size its Picture Info says (drawn here:
        // a plain panel with its name, never a real picture), and a pretend copy in "For the board" (no file is kept).
        boardFitGet: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, f = (db['Event Files'] || []).filter(function (r) { return r['File Key'] === p.file && r['Event Key'] === p.event && Core.fileKind(r.Kind) === 'Board'; })[0];
            if (!f) throw new Error('That media isn’t on the event any more. Save, then try again.');
            var info = Core.picInfo(f) || {}, w = Math.min(4000, info.w || 1600), h = Math.min(4000, info.h || 900);
            if (typeof document === 'undefined') throw new Error('The preview draws its pictures in the browser.');
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d');
            g.fillStyle = '#7a1f2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c14e'; g.fillRect(Math.round(w * 0.08), Math.round(h * 0.08), Math.round(w * 0.84), Math.round(h * 0.84));
            g.fillStyle = '#111'; g.font = Math.round(Math.min(w, h) / 10) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(String(f.Name || 'Picture').slice(0, 30), w / 2, h / 2);
            return { data: cv.toDataURL('image/png').split(',')[1], mime: 'image/png', name: String(f.Name || '') };
          }, 300);
        },
        // R-94 part 3 (3497, 3498): as apiBoardLookGet / apiAiBoardLook, by the same rule (Core.boardLookRefuse), without Drive or Claude: a made-up
        // picture drawn here (a panel with the button's name, never a real picture) and a made-up answer. Nothing is sent anywhere.
        boardLookGet: function (p) {
          return later(function () {
            var x = demoBoardLook(load().db, p || {});
            if (typeof document === 'undefined') throw new Error('The preview draws its pictures in the browser.');
            var w = 1600, h = 900, cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d');
            g.fillStyle = '#1d3557'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1faee'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.fillText(String(x.label).slice(0, 24), w / 2, h / 2);
            g.fillStyle = '#8d99ae'; g.font = '28px sans-serif'; g.fillText('Open Saturdays · call for an appointment', w / 2, h - 60);
            return { data: cv.toDataURL('image/png').split(',')[1], mime: 'image/png', name: String(x.row.Name || x.label), size: x.size };
          }, 300);
        },
        aiBoardLook: function (p) {
          return later(function () {
            var x = demoBoardLook(load().db, p || {});
            if (!/^\/9j\//.test(String((p || {}).data || ''))) throw new Error('The picture the page made isn’t a JPG. Try again.');
            return { findings: [{ kind: 'small', words: '“Open Saturdays · call for an appointment” is about 30 pixels tall on a 1080-pixel display: too small to read from the stands.', where: 'bottom' },
              { kind: 'contrast', words: 'The grey line at the bottom is close in colour to the dark blue behind it.', where: 'bottom' }], model: 'Haiku 5.5', seconds: 4, cost: 0.006, scrubbed: 0,
              note: 'Preview: in the app Claude looks at the picture. These notes are made up.' };
          }, 1500);
        },
        boardFitPut: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, f = (db['Event Files'] || []).filter(function (r) { return r['File Key'] === p.file && r['Event Key'] === p.event && Core.fileKind(r.Kind) === 'Board'; })[0];
            if (!f) throw new Error('That media isn’t on the event any more. Save, then try again.');
            if (!/^\/9j\//.test(String(p.data || ''))) throw new Error('The picture the page made isn’t a JPG. Try again.');
            var ev = (db.Events || []).filter(function (e) { return e['Event Key'] === p.event; })[0] || {}, size = Core.eventBoardSize(db, ev);
            if (!size) throw new Error('Set the display’s picture size first (Settings › General › Playback Systems).');
            demoFileN++;
            return { id: 'demo-file-' + demoFileN, name: Core.boardFitName(f.Name, size), url: '', where: Core.gameFolderName({ date: ev['Event Date'], name: ev['Event Name'] }) + ' › ' + Core.BOARD_FIT_FOLDER + ' (pretend)' };
          }, 300);
        },
        hypeVideos: function (p) {  // Q-022: pretend videos in a pretend folder (names only; nothing to download), once a Hype Videos folder is pasted in Settings › General › Playback Systems
          return later(function () {
            var S = settingsNow(), year = String((p || {}).year || S['Active School Year'] || '');
            if (!Core.driveFolderId(S[Core.hypeKey('folder', year)] || '')) return { folders: [], files: [], from: '', message: '' };  // the usual preview: no folder, nothing found (its Needs you stays as it was)
            var files = [{ id: 'demo-hype-vb-2026', name: 'Wylie HS Volleyball Hype Video 2026-2027 edit.mp4', mime: 'video/mp4', at: '2026-10-05T16:20' },
              { id: 'demo-hype-bb-2026', name: 'Wylie HS Basketball Hype Video Re-Edit 2026 4K V2 - fixed.mp4', mime: 'video/mp4', at: '2026-10-06T09:10' },
              { id: 'demo-hype-ini', name: 'desktop.ini', mime: 'application/octet-stream', at: '2026-10-01T08:00' }].filter(function (f) { return Core.hypeIsVideo(f); });
            return { folders: [{ id: 'demo-hype-folder', name: 'Hype Videos', url: '' }], files: files, from: 'media', message: '' };
          }, 200);
        },
        boardThumbs: function (p) { return later(function () { var out = {}; ((p || {}).ids || []).slice(0, 40).forEach(function (id) { out[id] = demoTileSvg(id); }); return { images: out }; }, 200); },  // R-158 part 1: drawn tiles, never a real picture
        logoOrganize: function (p) { return later(function () { return demoLogoOrg(p || {}); }, 300); },  // Library › Schools › Organize logos…
        logoSave: function (p) {
          return later(function () {
            p = p || {}; demoFileN++;
            if (p.data !== undefined && p.data !== null && !p.url) {
              if (['image/png', 'image/jpeg', 'image/gif', 'image/webp'].indexOf(String(p.mime || '').toLowerCase()) < 0) return { message: 'A logo is a PNG, JPG, GIF or WebP picture.' };
              if (p.sharper && String(p.mime || '').toLowerCase() !== 'image/png') return { message: 'A sharper copy is saved as a PNG.' };  // R-172 part 4
              if (!String(p.data)) return { message: 'That picture is empty.' };
              if (p.sponsor) { var spn = Core.cleanText(p.sponsorName) || 'Sponsor'; return { id: 'demo-logo-new' + demoFileN, name: spn + ' logo (pretend)', where: 'PiRaiders › Persistent Library › Sponsors › ' + spn + ' (pretend)' }; }
              return { id: 'demo-logo-new' + demoFileN, name: String(p.school || 'School') + ' logo' + (p.sharper ? ' (sharper)' : '') + ' (pretend)' };
            }
            if (/\/drive\/(u\/\d+\/)?folders\//.test(String(p.url || ''))) return { message: 'That’s a folder. Paste the link of the picture inside it.' };
            if (!Core.driveFileId(p.url) || !/^https:\/\/(drive|docs)\.google\.com\//i.test(String(p.url || '').trim())) return { message: 'That isn’t a Google Drive link.' };
            return { id: 'demo-logo-link' + demoFileN, name: 'Linked picture ' + demoFileN + ' (pretend)' };
          }, 300);
        },
        mediaImportScan: function (p) {
          return later(function () {
            p = p || {}; var D = demoImportDrive(), items = [], seen = {}, errors = [], folder = null, list = null;
            var push = function (f, path) { if (seen[f.id]) return; seen[f.id] = 1; items.push(D.item(f, path)); };
            if (p.folder) { var top = D.folderOf(p.folder); if (!top) errors.push('Preview: paste the sample folder’s link (Pick from Drive… › Use this whole folder instead), or pick files.'); else { folder = { name: top.name, url: D.url(top) }; D.walk(top, [top.name], push); } }
            if (p.list) {
              var lf = D.byId[Core.driveFileId(p.list) || String(p.list)] || D.byId['demo-file-list'];
              var lr = Core.importListRows(DEMO_IMPORT_LIST, {}, {}); list = { name: lf ? lf.name : 'PiRaiders import list (sample)', rows: lr.rows, dropped: lr.dropped, error: lr.error };
              lr.rows.forEach(function (r) { var id = Core.driveFileId(r.file); if (id && D.byId[id]) push(D.byId[id], ['Import list']); });
            }
            (p.ids || []).forEach(function (id) { var f = D.byId[id]; if (f && !f.kids) push(f, ['Picked']); else if (/^demo-file-\d+$/.test(String(id))) push({ id: String(id), name: 'Dropped file (pretend).docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', created: '2026-11-06' }, ['Picked']); });
            return { items: items, list: list, folder: folder, more: 0, errors: errors };
          }, 500);
        },
        mediaImportPlace: function (p) { return later(function () { var n = 0; return { done: ((p || {}).jobs || []).map(function (j) { n++; return j.mode === 'move' ? { id: j.id, event: j.event, mode: 'move', from: 'demo-fold-stadium', fromName: 'Stadium Playback (sample)' } : j.mode === 'back' ? { id: j.id, event: j.event, mode: 'back', from: j.from } : j.mode === 'copy' ? { id: j.id, event: j.event, mode: 'copy', copyId: 'demo-copy-' + j.id.slice(-6) + '-' + j.event } : { id: j.id, event: j.event, mode: 'shortcut', shortcutId: 'demo-short-' + j.id.slice(-6) + '-' + n }; }), failed: [], where: 'PiRaiders › Event files (pretend)' }; }, 400); },
        mediaImportText: function (p) { return later(function () { return { text: 'Made-up ad copy from the preview: come see us at the stadium, two blocks from the field. Show your ticket for a free drink tonight.' }; }, 250); },
        // R-126: made-up lengths for the preview's pretend videos (Drive isn't asked); a pretend Graphic-like id gives none.
        /* R-138: the same checks as officeBuild_ in FieldTrips.gs; the preview sends nothing and reads no web page. */
        officeFile: function (p) { return later(function () { var b = demoOffice(p); return { csv: b.csv, filename: b.mail.filename, count: b.o.rows.length, message: 'Sample IDs in the preview.' }; }, 200); },
        officeSend: function (p) {
          return later(function () {
            var b = demoOffice(p), to = Core.officeAddresses(b.M, b.o.school);
            if (!to.length) throw new Error('Add ' + b.o.campus + '’s attendance office address in Settings › Crews › Field trip forms › Attendance offices.');
            if (b.o.sent && !p.again) throw new Error('Already sent ' + Core.fmtStamp(b.o.sent.at) + ' to ' + b.o.sent.to + '. Use Send again… to send it again.');
            return { sent: 0, demo: true, message: 'The preview doesn’t send email. In the app this goes to ' + to.length + ' attendance office address' + (to.length === 1 ? '' : 'es') + ' with you in Cc and the file attached.' };
          }, 300);
        },
        /* R-96: the same checks as apiButtonEmail in Media.gs; the preview sends nothing. */
        buttonEmail: function (p) {
          return later(function () {
            p = p || {};
            var db = load().db, year = p.year || settings(db)['Active School Year'], M = Core.buildModel(db, { year: year, now: Core.nowIn('America/Chicago') });
            var sp = p.sport ? Core.boardSportById(M, p.sport) : null, ev = p.sport ? null : Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[String(p.event)] : null;  // Q-014: a sport's set
            if (p.sport && !sp) throw new Error('That sport isn’t in the Media Router any more. Save, then try again.');
            if (!p.sport && !ev) throw new Error('That event isn’t in ' + year + '.');
            var mail = sp ? Core.boardSetEmail(M, sp, { to: p.to || '' }) : Core.buttonEmail(M, ev, { to: p.to || '', system: String(p.system || '') });
            if (p.test) return { sent: 0, demo: true, test: true, message: 'The preview doesn’t send email. In the app, Send me a test goes to you only.' };
            if (mail.missing) throw new Error(mail.missing);
            if (mail.sent && !p.again) throw new Error('Already sent ' + Core.fmtStamp(mail.sent.at) + ' to ' + mail.sent.to + '. Use Send again… to send it again.');
            return { sent: 0, demo: true, message: 'The preview doesn’t send email. In the app this goes to ' + mail.to.name + ' with you in Cc.' };
          }, 300);
        },
        /* R-153: Look now in the preview reads a made-up Payroll page (nothing is fetched): the first look finds the same file, later looks a new one. */
        payrollLook: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), active = S['Active School Year'], next = Core.nextYearName(active), n = (+S['Demo Payroll Looks'] || 0) + 1;
            var pdf = 'https://example.com/preview/monthly-payroll-cutoff-calendar-' + (n > 1 ? 'new' : 'now') + '.pdf';
            var html = '<main><h1>Payroll</h1><a href="' + pdf + '">Monthly Payroll Cutoff Calendar</a> <a href="https://example.com/preview/semi-monthly.pdf">Semi Monthly Payroll Calendar</a></main>';
            var seen = Core.payrollLook(S, next, active, { code: 200, html: html }, Core.nowIn('America/Chicago'));
            setSetting(db, Core.PAYROLL_SEEN_PREFIX + next, JSON.stringify(seen)); setSetting(db, 'Demo Payroll Looks', String(n)); s.revision += 1; persist();
            var msg = seen.state === 'new' ? 'A new pay schedule may be out (a made-up file in the preview).' : 'Looked: the Monthly Payroll Cutoff Calendar is the same file. (The preview reads a made-up page: Look now again and a new file appears.)';
            return Object.assign(view((p || {}).year || ''), { seen: seen, message: msg });
          }, 300);
        },
        /* R-155 part 1: Look now in the preview looks in a made-up Drop Off folder (nothing in Drive): the first look finds one new
         * made-up folder of clips in a sport folder (R-183) from someone who isn't on file, which waits for you; later looks find nothing new. Core.dropPlan decides, as in the app. */
        dropLook: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = (p || {}).year || S['Active School Year'], now = Core.nowIn('America/Chicago');
            if (!String(S['Footage Folder ID'] || '')) throw new Error('Paste the Drop Off folder’s link first (Settings › Independent › Drop-offs).');
            var M = Core.buildModel(db, { year: year, now: now });
            // R-183: it sits in a sport folder (school › sport › game), as his students' do.
            var plan = Core.dropPlan(M, [{ id: 'demo-drop-new', parent: 'demo-drop-sport', kind: 'Folder', name: 'card 2 tennis', path: 'WEHS File Drop Off › WEHS Tennis', area: 'school', school: 'East', sport: 'Tennis', student: '', at: now, files: 12, bytes: 31000000000 }], { now: now, keyMax: Core.nextKey(Core.DROP_TAB, db[Core.DROP_TAB] || []) });
            db[Core.DROP_TAB] = db[Core.DROP_TAB] || []; plan.adds.forEach(function (r) { db[Core.DROP_TAB].push(r); });
            setSetting(db, Core.DROP_LAST_KEY, JSON.stringify({ at: now, seen: plan.seen, placed: plan.placed, toPlace: plan.toPlace, why: '' }));
            s.revision += 1; persist();
            return Object.assign(view(year), { seen: plan.seen, placed: plan.placed, toPlace: plan.toPlace, message: plan.seen ? '1 new drop-off: none placed, 1 to place. (The preview’s Drop Off folder is made up.)' : 'No new drop-offs. (The preview’s Drop Off folder is made up.)' });
          }, 300);
        },
        /* R-156 part 2: Tidy up the Drop Off… in the preview: the same journal and steps as the app (one row per call, written before and
         * after), with nothing in Drive: a row "moves" by its Drop-offs Path (Core.dropTidyRows), as the app's rows follow a real move. */
        dropTidy: function (p) {
          return later(function () {
            p = p || {}; var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], now = Core.nowIn('America/Chicago'), j = Core.dropTidyRead(S), act = String(p.act || '');
            var put = function () { setSetting(db, Core.DROP_TIDY_KEY, JSON.stringify(j)); persist(); };
            var tab = function () { return db[Core.DROP_TAB] = db[Core.DROP_TAB] || []; };
            if (act === 'scan') {  // Q-013: the made-up Drop Off's clip names, all in one call (each day's clips undated, all .mp4; one clip there twice in the first game folder)
              var units = Core.dropScanUnits(Core.buildModel(db, { year: year, now: now })), groups = {}, doubles = [];
              (db[Core.DROP_TAB] || []).forEach(function (r) { var id = String(r['Drive ID'] || ''); if (Core.dropDayGroup(id)) groups[id] = { dates: {}, clips: Number(r.Files) || 0, mp4: Number(r.Files) || 0 }; });
              var g1 = units.filter(function (u) { return u.kind === 'game'; })[0];
              if (g1) doubles.push({ folder: g1.id, where: g1.where, name: 'C0003.MP4', bytes: 2.4e9, n: 2 });
              return { scan: { at: units.length, total: units.length, groups: groups, doubles: doubles }, done: true };
            }
            if (act === 'start') {
              if (j && !Core.dropTidySum(j).settled) return { error: 'A tidy stopped partway: finish it or undo what moved first.', tidy: j };
              j = Core.dropTidyStart(Core.buildModel(db, { year: year, now: now }), p.keys || [], { now: now, scan: p.scan });
              if (!j) return { error: 'Nothing to move: tick a row first.' };
              j.items.forEach(function (it) { it.from = 'demo-from'; it.dest = 'demo-dest'; }); put(); return { tidy: j };
            }
            if (!j) return { error: 'There is no tidy to finish or undo.' };
            if (act === 'next') {
              if (j.state === 'undoing') return { error: 'An Undo stopped partway: finish the Undo first.', tidy: j };  // as the app's server
              if (j.state !== 'running') return { tidy: j, done: true };
              var it = j.items.filter(function (x) { return x.state === 'moving' || x.state === 'todo'; })[0];
              if (it) {
                if (Core.dropTidyClips(it)) { it.moved = []; for (var i = 0; i < (it.files || 0); i++) it.moved.push('demo-clip-' + i); }
                var ch = Core.dropTidyRows(Core.buildModel(db, { year: year, now: now }), it); it.rows = ch.sets; it.state = 'done';
                ch.sets.forEach(function (c) { tab().forEach(function (r) { if (r['Drop Key'] === c.key) Object.keys(c.set).forEach(function (k) { r[k] = c.set[k]; }); }); });
                if (ch.remove) { var gone = tab().filter(function (r) { return r['Drop Key'] === ch.remove; })[0]; if (gone) { it.removed = Object.assign({}, gone); db[Core.DROP_TAB] = tab().filter(function (r) { return r !== gone; }); } }
                s.revision += 1;
              }
              if (!j.items.some(function (x) { return x.state === 'todo' || x.state === 'moving'; })) { j.state = 'done'; put(); return Object.assign(view(year), { tidy: j, done: true }); }
              put(); return { tidy: j };
            }
            if (act === 'undo') {
              if (j.state === 'undone') return { error: 'Nothing to undo.', tidy: j };
              j.state = 'undoing';
              var back = j.items.filter(function (x) { return x.state === 'done' || x.state === 'moving' || x.state === 'undoing'; }), u = back[back.length - 1];
              if (!u) { j.items.forEach(function (x) { if (x.state === 'todo') { x.state = 'skipped'; x.why = 'not moved'; } }); j.state = 'undone'; put(); return Object.assign(view(year), { tidy: j, done: true }); }
              (u.rows || []).forEach(function (c) { tab().forEach(function (r) { if (r['Drop Key'] === c.key) Object.keys(c.was || {}).forEach(function (k) { r[k] = c.was[k]; }); }); });
              if (u.removed && !tab().some(function (r) { return r['Drop Key'] === u.removed['Drop Key']; })) tab().push(u.removed);
              u.rows = []; u.removed = null; u.state = 'undone'; s.revision += 1; put(); return { tidy: j, more: true };
            }
            return { error: 'Unknown step.' };
          }, 250);
        },
        attendanceOfficeRead: function () { return later(function () { throw new Error('The preview can’t read East’s page. In the app, Read East’s page again fills in the two Attendance Clerks.'); }, 200); },
        /* R-176 part 1b: the preview has no Drive, so Settings › General › Event feed says so and nothing is made, published or shared. */
        feedStatus: function () { return later(function () { return { preview: true, made: false, service: true, viewers: [], problems: [], health: [] }; }, 150); },
        feedSetup: function () { return later(function () { throw new Error('The preview has no Drive. In the app, this makes PiRaiders › PiRaiders Broadcast Exchange › To Engine.'); }, 200); },
        feedPublish: function () { return later(function () { return { ok: false, preview: true, message: 'The preview has no Drive, so nothing is published.' }; }, 200); },
        // The preview has no Drive: the first look brings in one made-up graphic, so its window can be tried.
        graphicsLook: function (p) { return later(function () {
          var s = load(), db = s.db, key = Core.GRAPHIC_KEY + 'sample-matchup', look = { folder: true, added: [], changed: [], refused: [] };
          if (db.Settings.some(function (r) { return r.Setting === key; })) return { look: look };
          db.Settings.push({ Setting: key, Notes: '', Value: JSON.stringify({ v: 1, id: 'sample-matchup', version: '1.0.0', name: 'Sample matchup', needs: ['schools', 'game', 'person'], facts: ['homeName', 'awayName', 'sponsorName'],
            fields: [{ n: 'title', k: 'textfield', l: 'Title', d: 'GAME NIGHT' }, { n: 'note', k: 'textarea', l: 'Second line', d: '' }, { n: 'look', k: 'dropdown', l: 'Look', d: 'dark', o: [{ v: 'dark', t: 'Dark' }, { v: 'light', t: 'Light' }] }],
            file: { id: 'demo-graphic-1', name: 'sample-matchup.ograf.zip', md5: '', size: 1, mod: '', head: '', sha: '' }, was: {}, problem: null, added: Core.nowIn('America/Chicago').slice(0, 16) }) });
          s.revision += 1; save(s); look.added.push('sample-matchup'); return Object.assign(view((p || {}).year), { look: look });
        }, 300); },
        feedShare: function () { return later(function () { throw new Error('The preview shares nothing.'); }, 200); },
        feedUnshare: function () { return later(function () { throw new Error('The preview shares nothing.'); }, 200); },
        feedReset: function () { return later(function () { throw new Error('The preview has no feed to reset.'); }, 200); },
        feedOff: function () { return later(function () { throw new Error('The preview has no feed to turn off.'); }, 200); },
        feedCheckPc: function () { return later(function () { throw new Error('The preview has no Drive to check.'); }, 200); },
        machines: function () { return later(function () { return { made: false, preview: true, machines: [], engineHeld: [],  // Q-039
          // Q-095: a Daktronics Playback row shows the courier's switch with a made-up version (no machine, no key: nothing is saved here)
          previewUpd: { product: 'courier', mode: 'fast', running: '0.3.0-build.40', newest: { version: '0.3.0-build.41' }, fetching: null, error: null, now: false } }; }, 150); },
        courierUpdateNow: function () { return later(function () { throw new Error('The preview has no Drive, so it fetches no courier build.'); }, 200); },  // Q-095
        machinePair: function () { return later(function () { throw new Error('The preview has no Drive, so it can’t pair a machine.'); }, 200); },
        courierHold: function () { return later(function () { throw new Error('The preview has no Drive, so no machine is waiting on a file.'); }, 150); },  // Q-056
        engineHold: function () { return later(function () { throw new Error('The preview has no Drive, so the Engine is waiting on no media.'); }, 150); },
        machineLink: function () { return later(function () { throw new Error('The preview has no Drive.'); }, 200); },
        feedButtons: function () { return later(function () { return { on: false, paired: false, buttons: {} }; }, 150); },
        readLengths: function (p) { return later(function () { var out = { lengths: {}, notReady: 0, notVideo: 0, failed: 0, off: false }; ((p || {}).ids || []).slice(0, 60).forEach(function (id) { id = String(id); if (!/^demo-/.test(id)) { out.failed++; return; } var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973; out.lengths[id] = (15 + h % 76) * 1000 + 400; }); return out; }, 200); },
        eventFileCheck: function (p) { return later(function () { var id = String((p || {}).id || ''); return { access: /^demo-file-/.test(id) && +id.slice(10) % 2 ? 'private' : 'school' }; }, 150); },
        // 2.39.0 (R-35): Make PDF, pretend: the app's run of show and ad copy rows appear (pretend files, nothing in Drive).
        nextGame: function (p) {
          return later(function () {
            p = p || {}; var s = load(), db = s.db, S = settings(db), year = p.year || S['Active School Year'], now = Core.nowIn('America/Chicago');
            var M = Core.buildModel(db, { year: year, now: now }), ev = Core.nextGameEvent(M, now), made = [], list = [];
            if (p.event && Object.prototype.hasOwnProperty.call(M.eventByKey, p.event)) list.push(M.eventByKey[p.event]);
            if (ev && list.indexOf(ev) < 0) list.push(ev);
            db['Event Files'] = db['Event Files'] || [];
            list.forEach(function (e) {
              var D = Core.runOfShow(M, e, { now: now }), mk = function (kind, name, hash) {
                var old = db['Event Files'].filter(function (r) { return r['Event Key'] === e.key && Core.fileKind(r.Kind) === kind && (kind === 'Other' ? /ad copy/i.test(String(r.Name)) : Core.rosPdfVersionOf(r.Name) === D.version) && String(r.Notes || '').indexOf(Core.ROS_MADE_NOTE) === 0; })[0];  // 2.39.1: as the server: by version, so a renamed game replaces its PDF
                if (old && String(old.Notes).indexOf(hash) > 0 && !p.remake) return;
                var row = old || Core.eventFileRow({ key: Core.nextKey('Event Files', db['Event Files'], []), year: year, event: e.key, kind: kind, name: name, driveId: 'demo-file-made-' + e.key.toLowerCase() + '-' + (kind === 'Other' ? 'ad' : D.version), now: now });
                row.Notes = Core.ROS_MADE_NOTE + ' · ' + hash; row.Name = name; if (!old) db['Event Files'].push(row); made.push(name + '.pdf');
              };
              if (D.rundown) mk('Run of show', Core.rosFileName(e, D.version).replace(/\.pdf$/, ''), Core.runOfShowHash(D));
              var items = Core.adCopyItems(M, e); if (items.length) mk('Other', Core.adCopyFileName(e).replace(/\.pdf$/, ''), Core.hashText(JSON.stringify(items)).slice(0, 12));
            });
            if (made.length) { s.revision++; persist(); }
            // Q-027 part 1a: as the server, nothing is copied to Next game and nothing is ticked On the TriCaster.
            return Object.assign(view(year), { made: made, message: 'Preview: ' + (made.length ? 'made ' + made.join(' and ') + ' (pretend PDFs).' : p.event ? 'the PDF is up to date.' : 'nothing to do.') });
          }, 500);
        },
        drivePlan: function () { return later(function () { return demoDrive('plan'); }, 200); },
        driveOutside: function (p) { return later(function () { return demoOutside(p || {}); }, 300); },  // 2.81.2 (R-116)
        driveReorganize: function (p) { return later(function () { return demoReorg(p || {}); }, 300); },  // Q-052
        driveRetire: function (p) { return later(function () { return demoRetire(p || {}); }, 300); },  // Q-046
        mediaTidy: function (p) { return later(function () { return demoTidy(p || {}); }, 300); },  // 2.82.0 (R-117)
        mediaMake: function (p) { return later(function () { return demoMediaMake(p || {}); }, 300); },  // 2.83.0
        mediaRollList: function (p) { return later(function () { return demoMediaRollList(p || {}); }, 200); },  // R-117 part 2 (24b)
        mediaRoll: function (p) { return later(function () { return demoMediaRoll(p || {}); }, 300); },
        dropRoll: function (p) { return later(function () { return demoDropRoll(p || {}); }, 300); },  // R-182 (24v)
        hypeRoll: function () { return later(function () { return { moved: 0, failed: 0, message: '' }; }, 200); },  // Q-024: the preview has no Tang Drop Off
        archiveSweep: function (p) { return later(function () { return demoSweep(p || {}); }, 300); },  // Q-047
        /* Q-028 part 2: the coach form. The preview makes no Google Form; Sync answers now brings one made-up answer for the first program without one. */
        hypeForm: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], made = !!S[Core.hypeFormKey('url', year)], msg;
            var mine = (db['Hype Videos'] || []).filter(function (r) { return r['School Year'] === year && r['Project Key']; });
            if (p && p.action === 'make' && !made) {
              if (!mine.length) throw new Error('Add the programs first (Hype videos › Add programs…): the form lists them.');
              setSetting(db, Core.hypeFormKey('id', year), 'demo-hype-form'); setSetting(db, Core.hypeFormKey('url', year), 'https://docs.google.com/forms/d/e/DEMO-hype-form/viewform');
              setSetting(db, Core.hypeFormKey('entry', year), 'entry.1000002'); s.revision += 1; persist(); made = true;
              msg = 'Preview: a pretend coach form. The kickoff email links it, and the app reads the answers every hour.';
            } else if (made) {
              var r = mine.filter(function (x) { return !Core.hypeAnswers(x['Form Answers']).length; })[0], now = Core.nowIn('America/Chicago').slice(0, 16);
              var res = r ? Core.hypeFormApply(db, year, [{ id: 'demo-' + r['Project Key'], at: now, program: Core.hypeProgramName(r.School, r.Sport), when: 'Any weekday evening the next two weeks', song: Core.HYPE_SONG_ASK,
                copy: 'Our assistant coach (made up)', where: 'The main gym', access: Core.HYPE_ACCESS[2], contact: 'The building manager', cell: '', feature: 'The whole team, please' }], now) : { rows: [], matched: 0 };
              res.rows.forEach(function (x) { db['Hype Videos'] = db['Hype Videos'].map(function (y) { return y['Project Key'] === x['Project Key'] ? x : y; }); });
              if (res.matched) { s.revision += 1; persist(); }
              msg = res.matched ? 'Preview: 1 new coach form answer (made up).' : 'Preview: no new coach form answers.';
            } else msg = 'There’s no coach form for ' + year + ' yet. Make it in Settings › General › Places › Hype videos.';
            return Object.assign(view(year), { message: msg });
          }, 300);
        },
        hypeDrop: function (p) {  // Q-029 part 3: the preview has no Drive: Make sets a pretend Tang Drop Off; a look finds nothing new
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], msg = '';
            if (p && p.action === 'sheet' && !S[Core.hypeSheetKey(year)]) { setSetting(db, Core.hypeSheetKey(year), 'DEMO-sheet'); s.revision += 1; persist(); msg = 'Preview: a pretend shared sheet, ' + Core.hypeSheetTitle(year) + ' (the preview has no Google Sheets).'; }  // Q-030
            else if (p && p.action === 'make' && !S[Core.HYPE_DROP_KEY]) { setSetting(db, Core.HYPE_DROP_KEY, 'https://drive.google.com/drive/folders/DEMO-tang'); s.revision += 1; persist(); msg = 'Preview: a pretend Tang Drop Off (Invoices, Completed videos › Without logo and With logo, Archive).'; }
            else if (!S[Core.HYPE_DROP_KEY]) msg = 'Make Tang Drop Off first (Settings › General › Places › Hype videos).';
            else if (p && p.action === 'share') {  // his Dec 3 ask: sharing with Kody is its own press
              if (!Core.hypeKodyAccount(S)) throw new Error('Type ' + Core.hypePeople(S).kody.first + '’s Google account (or his email) first.');
              if (!Core.hypeKodyShareOn(S)) { setSetting(db, Core.HYPE_DROP_SHARE, Core.nowIn('America/Chicago').slice(0, 10)); s.revision += 1; persist(); }
              msg = 'Preview: Tang Drop Off is shared with ' + Core.hypePeople(S).kody.first + ' (pretend; nothing leaves the preview).';
            } else if (p && p.action === 'place') {  // his picks: the waiting videos and invoices are filed (pretend copies)
              var wait = Core.hypeDropWaiting(S, year), picks = p.picks || {}, now = Core.nowIn('America/Chicago').slice(0, 16);
              var mine = function (inv) { return wait.filter(function (x) { return picks[x.id] && (x.kind === 'invoice') === inv; }).map(function (x) { return { key: picks[x.id], kind: x.kind, id: 'demo-copy-' + x.id, src: x.id, at: inv ? now : x.at, name: x.name }; }); };
              var done = mine(false), invs = mine(true), rows = Core.hypeDropApply(db, year, done, now).rows, byKey = {}; rows.forEach(function (r) { byKey[r['Project Key']] = r; });
              db['Hype Videos'] = (db['Hype Videos'] || []).map(function (r) { return byKey[r['Project Key']] || r; });
              var ir = Core.hypeInvoiceApply(db, year, invs, now).rows; byKey = {}; ir.forEach(function (r) { byKey[r['Project Key']] = r; });
              db['Hype Videos'] = (db['Hype Videos'] || []).map(function (r) { return byKey[r['Project Key']] || r; });
              var left = wait.filter(function (x) { return !picks[x.id]; });
              setSetting(db, Core.hypeDropKey('wait', year), left.length ? JSON.stringify(left) : ''); s.revision += 1; persist();
              msg = 'Preview: ' + [done.length && rows.length ? Core.plural(done.length, 'video') + ' filed' : '', invs.length && ir.length ? Core.plural(invs.length, 'invoice') + ' filed (nothing is emailed in the preview)' : ''].filter(Boolean).join(', ') + ' (pretend copies).';
              if (!(done.length && rows.length) && !(invs.length && ir.length)) msg = 'Preview: 0 videos filed (pretend copies).';
            } else msg = 'Preview: Tang Drop Off has nothing new (the preview has no Drive).';
            return Object.assign(view(year), { message: msg });
          }, 300);
        },
        footageRoll: function (p) { return later(function () { return demoFootageRoll(p || {}); }, 300); },  // Q-015
        footageSize: function (p) { return later(function () { return demoFootageSize(p || {}); }, 200); },
        dropShare: function (p) { return later(function () { return demoDropShare(p || {}); }, 300); },
        driveMove: function (p) { return later(function () { return demoDrive('move', p || {}); }, 400); },
        driveUndo: function (p) { return later(function () { return demoDrive('undo', p || {}); }, 300); },
        archiveYear: function (year) { return later(function () { return { url: '', message: 'In Apps Script this makes a read-only copy of the whole workbook named "PiRaiders ' + year + ' archive".' }; }, 400); },
        rollover: function (p) {
          return later(function () {
            if (!p || !p.from || !p.to || !/^\d{4}-\d{4}$/.test(p.to)) throw new Error('The rollover plan is incomplete. Start the checklist again.');  // 2.61.1: same as Rollover.gs
            var s = load(), now = Core.nowIn('America/Chicago') + ':00';
            if (settings(s.db)['Active School Year'] !== p.from) throw new Error(p.from + ' is no longer the active year. Reload the app.');
            var res = Core.applyChanges(s.db, p.changes || [], { now: now, user: 'you (demo)', year: p.from, batch: 'ROLLOVER-' + p.to, ignore: HIDDEN.concat(['School Email']) });  // same columns as Rollover.gs
            if (res.conflicts.length) throw new Error('Rollover stopped before changing anything: ' + res.conflicts[0].message + ' Reload and try again.');
            s.db['Change Log'] = (s.db['Change Log'] || []).concat(scrubLog(res.log));
            // Same as rolloverClearApplicants_ in Rollover.gs: private details of non-hires and of last year's hires go.
            (s.db.Applicants || []).forEach(function (a) { var hf = Core.hiredFor(a); if ((a['School Year'] === p.from && ['Accepted', 'On roster'].indexOf(a.Stage) < 0) || (hf && hf <= p.from)) { a['Personal Email'] = ''; a.Phone = ''; a['District Student ID'] = ''; a['Response Edit URL'] = ''; } });
            (s.db['School Years'] || []).forEach(function (y) { if (y['School Year'] === p.from) y['Archive URL'] = 'demo: archive copy would be linked here'; });
            s.revision += 1; persist();
            return view(p.to);
          }, 500);
        },
        saveFile: function () { return later(function () { throw new Error('Not available in the preview.'); }); },
        emailSchedules: function (p) { return later(function () { return { sent: 0, message: 'Email is sent from your account in the Apps Script app. The preview only shows the messages.' }; }); },
        emailTeam: function (p) {
          return later(function () {
            // 2.61.1: same as Code.gs: each address once, and nothing to send is an error, not "0 addresses".
            var o = { school: p.school !== false, personal: !!p.personal }, want = {}, emails = [], ok = function (e) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(e); };
            (p.students || []).forEach(function (k) { want[k] = 1; });
            (load().db.Students || []).forEach(function (r) { if (!want[r['Student Key']] || ['Active', 'Incoming'].indexOf(r.Status || 'Active') < 0) return;
              [o.school ? r['Student Email'] : '', o.personal ? r['Personal Email'] : ''].forEach(function (e) { e = String(e || '').trim().toLowerCase(); if (ok(e) && emails.indexOf(e) < 0) emails.push(e); }); });
            if (!o.school && !o.personal) throw new Error('Tick school emails, personal emails or both.');
            if (!emails.length) throw new Error('None of those students has ' + (o.personal && o.school ? 'an email' : o.personal ? 'a personal email' : 'a school email') + ' on file.');
            var n = emails.length;
            return { sent: 0, message: 'Preview: in the Apps Script app this sends one email to you with ' + n + ' addresses on Bcc' + (p.personal ? ' (school and personal)' : '') + '.' };
          });
        },
        /* R-152: same rules as apiEmailOpenShift in Code.gs (active students, school emails, at most 49); the preview sends nothing. */
        emailOpenShift: function (p) {
          return later(function () {
            var want = {}, n = 0, keys = p.students || [], ok = function (e) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(String(e || '').trim()); };
            keys.forEach(function (k) { want[k] = 1; });
            if (keys.length > Core.OPEN_SHIFT_MAX) throw new Error('Google allows ' + Core.OPEN_SHIFT_MAX + ' students per email (you are the 50th). Untick ' + (keys.length - Core.OPEN_SHIFT_MAX) + '.');
            (load().db.Students || []).forEach(function (r) { if (want[r['Student Key']] && (r.Status || 'Active') === 'Active' && ok(r['Student Email'])) n++; });
            if (!n) throw new Error('None of those students has a school email on file.');
            return { sent: 0, demo: true, message: 'The preview doesn\u2019t send email. In the app this goes to ' + n + ' student' + (n === 1 ? '' : 's') + ' (school emails, in To) with you in Cc.' };
          });
        },
        /* Q-035: same rules as apiEmailFilmers in Code.gs (cleared filmers only, school emails by the sign-up sheet's rule); the preview sends nothing. */
        emailFilmers: function (p) {
          return later(function () {
            var d = load().db, M = Core.buildModel(d, { now: Core.nowIn('America/Chicago') }), want = {};
            (p.students || []).forEach(function (k) { want[k] = 1; });
            var picked = Core.clearedStudents(M).filter(function (st) { return want[st.key]; }), n = Core.signupShareList(picked, Core.contactDomain(M.settings)).emails.length;
            if (!picked.length) throw new Error('None of those students is cleared to film.');
            if (!n) throw new Error('None of those students has a school email on file.');
            if (!String(p.text || '').trim()) throw new Error('Write the email first.');
            return { sent: 0, demo: true, message: 'The preview doesn’t send email. In the app this goes to ' + n + ' filmer' + (n === 1 ? '' : 's') + ' (school emails, on Bcc) with you in To.' };
          });
        },
        /* R-152 part 2 (2763): same rules as apiEmailOpenShiftCovered in Code.gs (the first email's own students only); the preview sends nothing. */
        emailOpenShiftCovered: function (p) {
          return later(function () {
            var d = load().db, row = (d.Messages || []).filter(function (r) { return String(r['Message Key']) === String(p.message || '') && r.Purpose === Core.OPEN_SHIFT_PURPOSE && r.Action === 'Emailed'; })[0];
            var nt = row && Core.openShiftNoteRead(row.Notes), want = {}, n = 0, ok = function (e) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(String(e || '').trim()); };
            if (!nt) throw new Error('The first open-shift email isn’t in your Sheet yet. Save, then try again.');
            if (p.shift && nt.shift !== String(p.shift)) throw new Error('That email was about another shift.');
            if (!nt.to.length) throw new Error('That email was sent before the app kept who it went to. Reply all from Gmail instead.');
            nt.to.forEach(function (k) { want[k] = 1; });
            (d.Students || []).forEach(function (r) { if (want[r['Student Key']] && (r.Status || 'Active') === 'Active' && ok(r['Student Email'])) n++; });
            if (!n) throw new Error('None of those students has a school email on file.');
            if (n > Core.OPEN_SHIFT_MAX) throw new Error('Google allows ' + Core.OPEN_SHIFT_MAX + ' students per email.');
            return { sent: 0, demo: true, message: 'The preview doesn’t send email. In the app this tells ' + n + ' student' + (n === 1 ? '' : 's') + ' it’s covered (the same students, in To) with you in Cc.' };
          });
        },
        /* 2.83.1 (U-1): same rules as apiEmailNotice in Code.gs; the preview sends nothing. */
        emailNotice: function (p) {
          return later(function () {
            var by = {}, ok = function (e) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(String(e || '').trim()); }, n = 0, off = 0;
            (load().db.Students || []).forEach(function (r) { by[r['Student Key']] = r; });
            (p.messages || []).forEach(function (m) { var r = by[m.student]; if (!r || ['Active', 'Incoming'].indexOf(r.Status || 'Active') < 0) return; if (ok(r['Student Email']) || (p.personal && !m.off && ok(r['Personal Email']))) { n++; if (m.off) off++; } });
            return { sent: 0, message: 'Preview: in the Apps Script app this sends ' + n + ' email' + (n === 1 ? '' : 's') + ', one per student, each to you with the student on Bcc' + (off ? ' (' + off + ' taken off a shift: school email only)' : '') + '.' };
          });
        },
        emailCounts: function (p) { return later(function () { return counts(p.students); }, 60); },
        contact: function (key) {
          return later(function () {
            var s = (load().db.Students || []).filter(function (r) { return r['Student Key'] === key; })[0];
            if (!s) throw new Error('No student ' + key + '.');
            var id = String(s['District Student ID'] || '').trim();
            return { key: key, phone: String(s.Phone || ''), personalEmail: String(s['Personal Email'] || ''), studentId: id, masked: id ? '\u2022\u2022' + id.slice(-2) : '', hasId: !!id, sample: true };
          }, 120);
        },
        setContact: function (p) {
          return later(function () {
            var st = load(), s = (st.db.Students || []).filter(function (r) { return r['Student Key'] === p.key; })[0];
            if (!s) throw new Error('No student ' + p.key + '.');
            var mail = String(p.personalEmail || '').trim();
            if (mail && !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(mail)) throw new Error('That personal email does not look right (one address, no commas).');
            var id = p.studentId === undefined ? null : String(p.studentId).trim();
            if (id !== null && !/^[A-Za-z0-9-]{0,20}$/.test(id)) throw new Error('A district ID is letters and digits only (up to 20).');
            s.Phone = String(p.phone || '').trim(); s['Personal Email'] = mail; if (id !== null) s['District Student ID'] = id; persist();
            var v = String(s['District Student ID'] || '');
            return { key: p.key, phone: s.Phone, personalEmail: s['Personal Email'], studentId: v, masked: v ? '\u2022\u2022' + v.slice(-2) : '', hasId: !!v, sample: true };
          }, 160);
        },
        buildSelfReport: function (year) {
          return later(function () {
            var s = load(), db = s.db;
            year = year || settings(db)['Active School Year'];
            var rec = (db.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form Group'] === 'Skills Check-in' && f.State !== 'Closed'; })[0];
            if (Core.crewFormOf(db, year) || !rec) return DemoServer.api().buildForms(year, { groups: [Core.CREW_GROUP], empty: true }).then(function (r) { return Object.assign(r, { message: 'The skills check-in is the last page of the Crew form. ' + r.message }); });  // 2.31.0, as Forms.gs
            if (!rec) { db.Forms.push({ 'School Year': year, 'Form Group': 'Skills Check-in', 'Form ID': 'demo-checkin', 'Edit URL': '', 'Responder URL': 'https://forms.gle/demo-checkin', State: 'Linked', 'Last Synced At': '', 'Workbook ID': '' }); s.revision += 1; persist(); }
            return Object.assign(view(year), { message: 'Preview: in the Apps Script app this creates the check-in form in your Drive and gives you its link for students.' });
          });
        },
        /* ---- Hiring (2.5): the same calls as Hiring.gs; nothing leaves the browser. */
        hiringSync: function (year) { return later(function () { return Object.assign(view(year), { message: 'Preview: there are no live forms, so nothing new arrives. In Apps Script this reads the application, reference and interview forms.' }); }); },
        hiringBuildForm: function (p) {
          return later(function () {
            var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'], g = { application: 'Hiring Application', reference: 'Reference Check', interview: 'Interview Sign-up', offer: 'Offer Reply' }[p.kind];
            if (!(db.Forms || []).some(function (f) { return f['School Year'] === year && f['Form Group'] === g; })) {
              db.Forms.push({ 'School Year': year, 'Form Group': g, 'Form ID': 'demo-' + p.kind, 'Edit URL': '', 'Responder URL': 'https://example.org/forms/demo-' + p.kind, State: 'Linked', 'Last Synced At': '', 'Workbook ID': '' });
              s.revision += 1; persist();
            }
            return Object.assign(view(year), { message: 'Preview: in Apps Script this ' + (p.kind === 'interview' ? 'builds the sign-up form, or refreshes its times,' : 'builds the ' + g.toLowerCase() + ' form') + ' in your Drive.' });
          });
        },
        hiringEmail: function (p) {
          return later(function () {
            var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'], now = Core.nowIn('America/Chicago') + ':00';
            if (['fix', 'invite', 'ask', 'update', 'custom', 'offer', 'letter', 'nextsteps'].indexOf(p.kind) < 0) throw new Error('Unknown email.');  // 2.61.1: same as Hiring.gs
            var H = Core.hiringModel(db, { year: year, now: now.slice(0, 16) });
            if (p.kind === 'letter' && !p.override && H.lettersLocked) throw new Error(H.openOffers.length + ' offer' + (H.openOffers.length === 1 ? '' : 's') + ' still waiting for an answer. Letters go out once every offer is answered (or press Send anyway).');
            var keys = (p.messages || []).map(function (m) { return m.applicant; }).filter(function (k) { return H.byKey[k]; })
              .filter(function (k) { var a = H.byKey[k], st = a.stage; return p.kind === 'invite' ? ['Applied', 'Eligible', 'Needs fix', 'Invited'].indexOf(st) >= 0 : (p.kind === 'update' || p.kind === 'fix') ? !a.closed : p.kind === 'offer' ? st === 'Offer' : p.kind === 'letter' ? st === 'Not selected' && (!a.letterSent || p.again) : p.kind === 'nextsteps' ? (st === 'Accepted' || st === 'On roster') && (!a.nextSteps || p.again) : true; });  // same rule as Hiring.gs
            var fixDue = Core.addSchoolDays(now, H.opt.fixDays, H.off);
            (db.Applicants || []).forEach(function (a) {
              if (keys.indexOf(a['Applicant Key']) < 0) return;
              if (p.kind === 'fix') { Object.assign(a, { 'Fix Requested At': now, 'Fix Due': fixDue }); if (['Applied', 'Eligible', 'Needs fix'].indexOf(a.Stage) >= 0) Object.assign(a, { Stage: 'Needs fix', 'Stage At': now, 'Stage Reason': 'Fix requested' }); }  // same as Hiring.gs
              if (p.kind === 'invite') { if (['Applied', 'Eligible', 'Needs fix'].indexOf(a.Stage) >= 0) Object.assign(a, { Stage: 'Invited', 'Stage At': now, 'Stage Reason': '' }); a['Invited At'] = now; }
              if (p.kind === 'offer') Object.assign(a, { 'Offer Sent At': now, 'Reply By': Core.isDate(String(p.replyBy || '')) ? p.replyBy : Core.addSchoolDays(now, H.opt.replyDays, H.off) });
              if (p.kind === 'letter') a['Letter Sent At'] = now;
              if (p.kind === 'nextsteps') a['Next Steps Sent At'] = now;
            });
            if (p.kind === 'ask') (db.References || []).forEach(function (r) { if ((p.refs || []).indexOf(r['Reference Key']) >= 0) r['Student Asked At'] = now; });
            if (p.kind !== 'custom' && p.kind !== 'update') { s.revision += 1; persist(); }
            return Object.assign(view(year), { sent: 0, skipped: [], message: 'Preview: nothing was sent. In Apps Script this emails ' + keys.length + ' applicant' + (keys.length === 1 ? '' : 's') + ' from your Google account' + (p.personal !== false && !Core.offWord(settings(load().db)['Hiring Email Personal Too']) ? ' (school and personal emails)' : '') + '.' });
          });
        },
        hiringCounts: function (p) { return later(function () { var n = (p.applicants || []).length; return { applicants: n, school: n, personal: 0, editLinks: n }; }, 60); },
        hiringRefLinks: function (p) {
          return later(function () {
            var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'], links = {};
            (db.References || []).forEach(function (r) { if ((p.keys || []).indexOf(r['Reference Key']) >= 0) { r['Form Link'] = 'https://example.org/forms/reference?code=' + r.Code; links[r['Reference Key']] = r['Form Link']; } });
            s.revision += 1; persist();
            return Object.assign(view(year), { links: links });
          });
        },
        hiringCalendar: function (p) {
          return later(function () {
            // Same rules as hiringSyncCalendar_: only invites that don't match their slot change; Invite Sent records what was sent.
            var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'], n = 0;
            var H = Core.hiringModel(db, { year: year, now: Core.nowIn('America/Chicago') });
            H.slots.forEach(function (sl) {
              if (p.slots && p.slots.indexOf(sl.key) < 0) return;
              var r = sl.row, hash = Core.inviteHash(sl, H);
              var owner = Core.inviteOwner(r['Invite Sent']);
              if (hash && sl.eventId && owner && owner !== sl.applicant) { r['Calendar Event ID'] = ''; n++; }  // the previous student's invite is cancelled, never handed over
              if (hash && (!r['Calendar Event ID'] || hash !== String(r['Invite Sent'] || ''))) { if (!r['Calendar Event ID']) r['Calendar Event ID'] = 'demo-' + sl.key + '-' + sl.applicant; r['Invite Sent'] = hash; n++; }
              else if (!hash && sl.eventId) { r['Calendar Event ID'] = ''; r['Invite Sent'] = ''; n++; }
            });
            var holds = Core.roomHolds(H, db['Hiring Contacts'] || []), keep = {}, said = Core.holdSent(db, year), saidNow = {};
            holds.forEach(function (h) { keep[h.key] = 1; var hh = Core.holdHash(H, h), textNew = said[h.key] !== undefined && String(said[h.key]) !== hh; saidNow[h.key] = hh; var row = (db['Room Holds'] || []).filter(function (r) { return r['School Year'] === year && String(r.Date).slice(0, 10) + '|' + r.Room === h.key; })[0];
              var vals = { 'School Year': year, Date: h.date, Room: h.room, Start: h.start.slice(11), End: h.end.slice(11), Guests: h.guests.join(','), 'Calendar Event ID': 'demo-hold-' + h.key };
              if (!row) { (db['Room Holds'] = db['Room Holds'] || []).push(vals); n++; } else if (row.Start !== vals.Start || row.End !== vals.End || row.Guests !== vals.Guests || textNew) { Object.assign(row, vals); n++; } });
            var hsk = Core.holdSentKey(year), hsr = (db.Settings = db.Settings || []).filter(function (r) { return r.Setting === hsk; })[0];  // 2.25.1: same fingerprint as Hiring.gs
            if (holds.length || hsr) { if (hsr) hsr.Value = JSON.stringify(saidNow); else db.Settings.push({ Setting: hsk, Value: JSON.stringify(saidNow), Notes: 'What each room heads-up says (the app writes this).' }); }
            db['Room Holds'] = (db['Room Holds'] || []).filter(function (r) { var k = String(r.Date).slice(0, 10) + '|' + r.Room; if (r['School Year'] === year && !keep[k]) { n++; return false; } return true; });
            s.revision += 1; persist();
            return Object.assign(view(year), { message: n ? 'Preview: in Apps Script this sends, updates or cancels ' + n + ' calendar invite' + (n === 1 ? '' : 's') + ' (you in Outlook, the student, and room heads-ups).' : 'Calendar invites are up to date.' });
          });
        },
        hiringBusy: function () { return later(function () { var S = settings(load().db), d = scenario().hireShift || 0; return S['Hiring Outlook Busy URL'] ? { busy: [{ start: shiftDates('2026-10-14T12:45', d), end: shiftDates('2026-10-14T13:15', d) }, { start: shiftDates('2026-10-20T13:00', d), end: shiftDates('2026-10-20T14:00', d) }], message: 'Preview: 2 sample busy times (Outlook is read in Apps Script).' } : { busy: [], message: '' }; }); },
        hiringAutomation: function (p) { return later(function () { demoAuto = !!(p && p.on); return { on: demoAuto, message: 'Preview: in Apps Script this turns ' + (demoAuto ? 'on' : 'off') + ' instant bookings and the hourly reminders.' }; }); },
        hiringAutomationState: function () { return later(function () { return { on: demoAuto }; }, 60); },
        /* ---- weekly email (2.10.0): the same email, shown instead of sent */
        weeklyEmailState: function () { return later(function () { return weeklyState(); }, 60); },
        /* ---- email alerts (2.57.0, R-83, 1610): the preview never sends; the test opens here instead */
        alertState: function () { return later(function () { return { to: [], preview: true, last: demoAlertLast }; }, 60); },
        alertTest: function () {
          return later(function () {
            var db = load().db, S = settings(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year }), HM = Core.hiringModel(db, { year: year, now: M.now });
            var plan = Core.alertPlan(M, Core.alertsDue(M, { db: db, SK: Core.skills(M, {}), HM: HM, hiringFacts: Core.hiringFacts(db, HM) }), { test: true });
            demoAlertLast = { at: Core.nowIn('America/Chicago') + ':00', ok: true, test: true, count: plan.send.length, subject: plan.subject };
            return { preview: true, last: demoAlertLast, to: [], mail: { subject: plan.subject, html: plan.html }, message: 'Preview: in Apps Script this emails the test to you. Here it opens instead.' };
          }, 300);
        },
        /* ---- the app calls Claude (2.60.0, R-55): the preview never keeps a key and never calls Claude. Make rundown with AI… gives a made-up rundown. */
        aiState: function () { return later(function () { return demoAiState(); }, 60); },
        aiKey: function (p) { return later(function () { return Object.assign(demoAiState(), { message: p && p.clear ? 'Preview: nothing to remove (the preview never keeps a key).' : 'Preview: the key wasn’t kept. Paste it in the app itself (Settings › General › AI).' }); }, 150); },
        aiTest: function () { return later(function () { demoAiLog.push(Core.aiLogRow({ id: 'AIDEMO' + demoAiLog.length, now: Core.nowIn('America/Chicago') + ':00', feature: 'test', result: 'ok', note: 'Test the key' })); return Object.assign(demoAiState(), { message: 'Preview: in the app this asks Claude whether the key works. Models: Sonnet 5.5, Haiku 5.5.' }); }, 300); },
        aiRundown: function (p) {
          return later(function () {
            var db = load().db, S = settings(db), O = Core.aiOptions(S); p = p || {};
            if (!O.on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var ev = (db.Events || []).filter(function (e) { return e['Event Key'] === p.event; })[0]; if (!ev) throw new Error('That event isn’t here any more.');
            var start = Core.timeMin(String(ev['Event Start'] || '19:00').slice(-5)) || 1140, t = function (m) { var x = start - m; return Core.fmtTime(Core.pad(Math.floor(x / 60)) + ':' + Core.pad(x % 60)); };
            var rows = [['Info', '', '', 'Made-up AV sheet and script (preview)', '', '', '', '', '', ''], ['Pregame', '60:00', t(60), 'Clock starts', 'Logo', 'Music', '', '', 'Logo up', ''],
              ['Pregame', '25:00', t(25), 'Welcome announcement', 'Logo', 'PA', '', '', 'PA read; thanks tonight’s sponsor', ''],
              ['Pregame', '8:00', t(8), 'Spirit video', 'Video', 'Video', '1:03', 'Spirit video', 'Then the PA welcomes the cheerleaders', 'The sheet says Live / PA, the script says play the video (1:03). Drafted as Video.'],
              ['Pregame', '4:45', t(5), 'Team takes the field', 'Live', 'Live', '', '', 'Flags run, team runs out on the fight song', ''], ['Pregame', '0:00', t(0), 'Kickoff', 'Live', 'Live', '', '', '', ''],
              ['1st Quarter', 'End', '', 'Lazy Dog', 'Graphic', 'PA read', ':30', 'Lazy Dog', 'At the end of the quarter', ''], ['Halftime', '', '', 'Band show', 'Live', 'Live', '', '', '', '']].map(function (r) {
                return { section: r[0], clock: r[1], time: r[2], segment: r[3], display: r[4], audio: r[5], length: r[6], media: r[7], notes: r[8], check: r[9] }; });
            var base = Array.isArray(p.base) ? p.base.slice(0, 120).map(Core.rosEditRow).filter(function (r) { return r.seg; }) : null;
            if (base && base.length) {  // 2.73.0 (R-92, 1955): Adjust with Claude…: the game's run of show with one row the made-up script adds
              rows = [{ section: 'Info', clock: '', time: '', segment: String(p.baseInfo || 'The run of show template') + ' adjusted to the script', display: '', audio: '', length: '', media: '', notes: '', check: '' }]
                .concat(base.map(function (r) { return { section: r.section, clock: r.clock, time: r.time, segment: r.seg, display: r.display, audio: r.audio, length: r.len, media: r.media, notes: r.notes, check: '' }; }));
              var at = 1; rows.forEach(function (r, i) { if (r.section === 'Pregame' && /^\d{1,3}:\d{2}$/.test(r.clock) && Core.timeMin(r.clock) >= 20 * 60) at = i + 1; });
              rows.splice(at, 0, { section: 'Pregame', clock: '20:00', time: t(20), segment: 'Senior recognition', display: 'Live', audio: 'PA', length: '', media: '', notes: 'Cam 5, on field', check: 'Script adds Senior recognition at 20:00: added.' });
            }
            var kind = ['contest', 'script', 'timeline'].indexOf(String(p.kind || '')) >= 0 ? String(p.kind) : 'football';  // 2.74.0 (R-92 part 2, 1957): made-up rows for each kind
            var st = function (m) { var x = start + m; return Core.fmtTime(Core.pad(Math.floor(x / 60)) + ':' + Core.pad(x % 60)); }, R = function (a) { return { section: a[0], clock: '', time: a[1], segment: a[2], display: a[3], audio: a[4] || '', length: a[5] || '', media: a[6] || '', notes: a[7] || '', check: a[8] || '' }; };
            if (kind === 'contest' && !(base && base.length)) rows = [R(['Info', '', 'Made-up WMI packet, performance schedule (preview)', ''])].concat([['Prelims', 0, 'National anthem', 'Live', 'Live'], ['Prelims', 10, 'Sample Ridge HS Band', 'Live', '', '', '', 'Class 5A'], ['Prelims', 25, 'Sample Creek HS Band', 'Live', '', '', '', 'Class 6A'],
              ['Prelims', 40, 'Break', 'Logo', 'Music'], ['Prelims', 55, 'Sample Valley HS Band', 'Live', '', '', '', 'Class 5A', 'The packet lists Sample Valley at 10:25 on page 3 and 10:30 on page 7. Drafted as page 7.'], ['Awards', 90, 'Awards ceremony', 'Live', 'PA read']].map(function (a) { return R([a[0], st(a[1])].concat(a.slice(2))); }));
            if (kind === 'script' && !(base && base.length)) rows = [R(['Info', '', 'Made-up event script (preview)', ''])].concat([['Opening', 0, 'Welcome', 'Logo', 'PA read'], ['Opening', 2, 'Hype music', 'Audio', 'Music', '1:30', 'Walkout music'], ['Introductions', 5, 'Seniors run out', 'Live', 'PA read', '', '', 'Cam 5, tunnel'],
              ['Introductions', 12, 'Season video', 'Video', 'Video', '2:00', 'Season video'], ['Closing', 20, 'Fight song', 'Live', 'Live']].map(function (a) { return R([a[0], st(a[1])].concat(a.slice(2))); }));
            if (kind === 'timeline' && !(base && base.length)) rows = [R(['Info', '', 'Made-up Band Night production timeline (preview)', ''])].concat([['Pre-show', -90, 'Crew call', '', '', '', '', 'Call time stays put'], ['Pre-show', -30, 'Doors open', 'Logo', 'Music'], ['Act 1', 0, 'Welcome', 'Live', 'PA read', '2:00'], ['Act 1', 5, 'Jazz band', 'Live', 'Live', '12:00'],
              ['Intermission', 45, 'Sponsor slides', 'Graphic', 'Music', '10:00', 'Sponsor slides'], ['Act 2', 60, 'Pride of Wylie band video', 'Video', 'Video', '3:00', 'Pride of Wylie band video'], ['Act 2', 65, 'Combined bands finale', 'Live', 'Live'], ['Act 2', 0, 'Bows', 'Live', '', '', '', 'TBA (time as written: after the finale)', 'No clock time for Bows: kept, time in notes.']].map(function (a, i) { var r = R([a[0], i === 7 ? '' : st(a[1])].concat(a.slice(2))); return r; }));  // 2.81.0 (your Change on 1971)
            var tc = kind === 'football' || (base && base.length) ? Core.aiScriptTimeChecks(rows, t(-2) + ' Team takes the field', base && base.length ? 'the run of show' : '') : { rows: rows, added: 0 };  // the made-up script runs the team out 7 minutes later
            var usage = { input_tokens: 9200, output_tokens: 3100, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 }, model = O.models.rundown;
            demoAiLog.push(Core.aiLogRow({ id: 'AIDEMO' + demoAiLog.length, now: Core.nowIn('America/Chicago') + ':00', feature: 'rundown', model: model, event: ev['Event Key'], seconds: 48, usage: usage, note: (p.files || []).length + ' files, ' + O.effort.rundown }));
            return { csv: Core.aiRundownCsv(tc.rows), name: 'Claude rundown ' + String(ev['Event Date']).slice(0, 10) + '.csv', model: Core.aiModelLabel(model), effort: O.effort.rundown, seconds: 48, cost: Core.aiCost(usage, model), cached: 2400,
              notes: ['Preview: in the app Claude reads the ticked files. This rundown is made up.'], scrubbed: 0, added: tc.added, adjust: !!(base && base.length), kind: kind };
          }, 5000);  // 2.66.0 (R-91): long enough to see the window while Claude works (it was 0.9 s)
        },
        /* ---- 2.77.0 (R-93): Slides to pictures…: made-up pictures (pretend Drive files), as many as a short deck. */
        boardSlides: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, ev = (db.Events || []).filter(function (e) { return e['Event Key'] === p.event; })[0];
            if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
            var f = (db['Event Files'] || []).filter(function (r) { return r['File Key'] === p.file && r['Event Key'] === p.event && Core.fileKind(r.Kind) === 'Board'; })[0];
            if (!f) throw new Error('That media isn’t on the event any more. Save, then try again.');
            if (!Core.slideDeckLike(f)) throw new Error(String(f.Name || 'That file') + ' isn’t a slide deck (Google Slides or PowerPoint).');
            var pics = []; for (var i = 1; i <= 4; i++) { demoFileN++; pics.push({ id: 'demo-file-' + demoFileN, name: Core.slidePicName(f.Name, i, 4), url: '', obj: 'demo_slide_' + i, slide: i }); }
            return { attach: 'DAdemo' + (++demoSlideN), deckId: String(f['Drive ID'] || 'demo-deck-' + f['File Key']), pics: pics, where: 'PiRaiders › ' + (ev['School Year'] || '') + ' › ' + Core.EVENT_FILES_FOLDER + ' › ' + Core.gameFolderName({ date: ev['Event Date'], name: ev['Event Name'] }) + ' › ' + Core.slideFolderName(f.Name) + ' (pretend)', slides: 4, more: 0, label: String(f.Button || ''), shortcut: true };  // 2.81.0 (2007): a shortcut to the deck beside them
          }, 1200);
        },
        /* ---- R-168: the same in short calls (Start, Part, Finish), so the window's bar and list move: 6 made-up slides, about a second each. */
        boardSlidesStart: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, ev = (db.Events || []).filter(function (e) { return e['Event Key'] === p.event; })[0];
            if (!ev) throw new Error('That event isn’t in the Sheet any more. Save, then try again.');
            var f = (db['Event Files'] || []).filter(function (r) { return r['File Key'] === p.file && r['Event Key'] === p.event && Core.fileKind(r.Kind) === 'Board'; })[0];
            if (!f) throw new Error('That media isn’t on the event any more. Save, then try again.');
            if (!Core.slideDeckLike(f)) throw new Error(String(f.Name || 'That file') + ' isn’t a slide deck (Google Slides or PowerPoint).');
            var id = 'SLDEMO' + (++demoSlideN), where = 'PiRaiders › ' + (ev['School Year'] || '') + ' › ' + Core.EVENT_FILES_FOLDER + ' › ' + Core.gameFolderName({ date: ev['Event Date'], name: ev['Event Name'] }) + ' › ' + Core.slideFolderName(f.Name) + ' (pretend)';
            var size = Core.eventBoardSize(db, ev);  // R-94 part 2b (3492)
            var attach = 'DAdemo' + demoSlideN + 'x' + Math.floor(Math.random() * 1e9).toString(36), deckId = String(f['Drive ID'] || 'demo-deck-' + f['File Key']);  // R-176 3a: as the server
            demoSlideJobs[id] = { name: String(f.Name || ''), slides: 6, made: [], where: where, label: String(f.Button || ''), size: size, attach: attach, deckId: deckId };
            return { attach: attach, deckId: deckId, job: id, deck: String(f.Name || ''), slides: 6, n: 6, where: where, folderUrl: '', copy: /\.pptx?$/i.test(String(f.Name || '')), label: String(f.Button || ''), size: size };
          }, 900);
        },
        boardSlidesPart: function (p) {
          p = p || {}; var j = demoSlideJobs[String(p.job || '')];
          if (!j) return later(function () { throw new Error('That Slides to pictures run has ended. Press Slides to pictures… again.'); });
          var from = j.made.length, to = Math.min(j.slides, from + Core.SLIDES_BATCH);
          if (p.raw && j.size) return later(function () {  // R-94 part 2b (3492): made-up 16:10 slides, drawn here, for the page to fit
            var shots = []; for (var i = from; i < to; i++) {
              if (typeof document === 'undefined') throw new Error('The preview draws its pictures in the browser.');
              var cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1000; var g = cv.getContext('2d');
              g.fillStyle = '#1d3557'; g.fillRect(0, 0, 1600, 1000); g.fillStyle = '#fff'; g.font = '96px sans-serif'; g.textAlign = 'center'; g.fillText('Slide ' + (i + 1), 800, 520);
              shots.push({ i: i, data: cv.toDataURL('image/png').split(',')[1] });
            }
            return { shots: shots, next: to, done: false };
          }, 500 * (to - from));
          return later(function () {
            var pics = []; for (var i = from; i < to; i++) { demoFileN++; var pic = { id: 'demo-file-' + demoFileN, name: Core.slidePicName(j.name, i + 1, j.slides), url: '', obj: 'demo_slide_' + (i + 1), slide: i + 1 }; j.made.push(pic); pics.push(pic); }
            return { pics: pics, next: to, done: to >= j.slides };
          }, 900 * (to - from));
        },
        boardSlidesPut: function (p) {
          return later(function () {
            p = p || {}; var j = demoSlideJobs[String(p.job || '')];
            if (!j || !j.size) throw new Error('That Slides to pictures run has ended. Press Slides to pictures… again.');
            var i = Math.floor(Number(p.i)); if (i >= 0 && i < j.made.length) return { pic: j.made[i], next: j.made.length, done: j.made.length >= j.slides };
            if (i !== j.made.length) throw new Error('That slide isn’t the next one. Press Slides to pictures… again.');
            if (!/^\/9j\//.test(String(p.data || ''))) throw new Error('The picture the page made isn’t a JPG. Try again.');
            demoFileN++; var pic = { id: 'demo-file-' + demoFileN, name: Core.slidePicName(j.name, i + 1, j.slides), url: '', obj: 'demo_slide_' + (i + 1), slide: i + 1 }; j.made.push(pic);
            return { pic: pic, next: j.made.length, done: j.made.length >= j.slides };
          }, 200);
        },
        boardSlidesFinish: function (p) {
          return later(function () {
            p = p || {}; var j = demoSlideJobs[String(p.job || '')];
            if (!j) throw new Error('That Slides to pictures run has ended. Press Slides to pictures… again.');
            delete demoSlideJobs[String(p.job)];
            return { pics: j.made, where: j.where, slides: j.slides, more: Math.max(0, j.slides - j.made.length), label: j.label, shortcut: j.made.length > 0, cancelled: !!p.cancel, trashed: 0, attach: j.attach, deckId: j.deckId };
          }, 500);
        },
        /* ---- 2.73.0 (R-92, 1954): Check the script's times. The preview's script is made up from the run of show: its second time is 2 minutes later. */
        scriptTimes: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db), year = p.year || S['Active School Year'], now = Core.nowIn('America/Chicago');
            var M = Core.buildModel(db, { year: year, now: now }), ev = Object.prototype.hasOwnProperty.call(M.eventByKey, String(p.event || '')) ? M.eventByKey[p.event] : null;
            if (!ev) throw new Error('That event isn’t here any more.');
            var rows = Core.rosTimedRows(M, ev), sig = Core.rosSegSig(rows), k = 0;
            var text = rows.filter(function (r) { return Core.rosSection(r.section) === 'Pregame' && Core.parseTimeText(r.time, true); }).map(function (r) {
              var m = Core.timeMin(Core.parseTimeText(r.time, true)) + (++k === 2 ? 2 : 0); return Core.fmtTime(Core.pad(Math.floor(m / 60)) + ':' + Core.pad(m % 60)) + '  ' + r.seg;
            }).join('\n');
            var finds = Core.scriptTimeFinds(text, rows, ev), out = [];
            Core.eventFiles(M, ev).forEach(function (f) { if (f.kind === 'Script') out.push({ key: f.key, data: Core.scriptTimeData(finds, now, sig) }); });
            return { scripts: out, read: out.length, found: out.length ? finds.length : 0, notes: out.length ? ['Preview: in the app the script itself is read. This one is made up: its second time is 2 minutes later.'] : [] };
          }, 300);
        },
        /* ---- Import a file… and calendar links (2.13.0) */
        importFiles: function (p) {
          var withAi = !!(p && p.claude);  // 2.79.0 bug-check (2057), as Imports.gs
          return later(function () {
            var done = {}; (load().db.Imports || []).forEach(function (r) { done[r['Source ID']] = r; });
            return { folder: { name: 'PiRaiders Imports', url: 'https://drive.google.com/drive/my-drive' }, more: 0,
              files: DEMO_IMPORTS.filter(function (f) { return withAi || (f.kind !== 'pdf' && f.kind !== 'image'); }).map(function (f) { var d = done[f.id], o = { id: f.id, name: f.name, kind: f.kind || 'csv', updated: f.updated, size: (f.text || '').length, imported: d ? { at: String(d['Imported At']).slice(0, 16), added: +d.Added || 0, updated: +d.Updated || 0 } : null }; if (demoDone()[f.id]) o.done = true; return o; })
                .sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); }) };  // R-141: Done's files after the folder's, as Imports.gs
          }, 200);
        },
        contactsRead: function (p) {  // 2.40.0 (R-52): Import contacts… (2.78.0: a link or a tab too)
          return later(function () { var f = demoImportOpen(p); if (f.needTab) return demoAskTab(f);
            var db = load().db, r = Core.contactFileRows(f.grid, settings(db), Core.contactKnownPeople(db)); if (r.error) throw new Error(f.name + ': ' + r.error); return { id: f.id, name: f.name, tab: f.tab || '', link: f.link, rows: r.rows, dropped: r.dropped }; }, 200);
        },
        contactsRankOne: function () {  // 2.61.0 (R-60): the preview can't reach Rank One: made-up coaches for your sports, through the same rules
          return later(function () {
            var db = load().db, S = settings(db), types = {}; (db['Event Types'] || []).forEach(function (t) { types[String(t['Event Type']).toLowerCase()] = { name: t['Event Type'] }; });
            var first = ['Avery', 'Jordan', 'Morgan', 'Riley', 'Casey', 'Quinn', 'Reese', 'Drew', 'Sage', 'Rowan'], last = ['Hale', 'Brandt', 'Okafor', 'Lindqvist', 'Moreno', 'Tran', 'Whitcomb', 'Ellison', 'Pryor', 'Vance'], n = 0;
            var staff = function (head) { var i = n++ % 10, nm = first[i] + ' ' + last[(i * 3) % 10]; return [{ name: nm, position: head ? 'Head Coach' : 'Assistant Coach', phone: '(972) 555-01' + ('0' + i).slice(-2), email: nm.toLowerCase().replace(' ', '.') + '@coaches.example.net' }]; };
            var sports = [['Football', 'Combined'], ['Volleyball', 'Women'], ['Basketball', 'Men'], ['Basketball', 'Women'], ['Soccer', 'Women'], ['Tennis', 'Combined'], ['Golf', 'Combined'], ['Cross Country', 'Combined'], ['Wrestling', 'Combined'], ['Swimming', 'Combined']];
            var read = ['High', 'East'].map(function (school, si) { return { school: school, sports: sports.map(function (sp, k) { return { name: sp[0], gender: sp[1], staff: Core.rankOneTypes(sp[0], sp[1], types).length ? staff(!(si === 0 && k === 1)).concat(k === 2 || k === 3 ? staff(false) : [], k === 2 ? [{ name: 'Blair Kent', position: 'JV Head Coach', phone: '', email: '' }] : []) : [] }; }) }; });  // Q-024: varsity assistants on basketball (never the JV coach)
            var g = Core.rankOneGrid(read, types, Core.rankOneSite(S)), r = Core.contactFileRows(g.grid, S, Core.contactKnownPeople(db));
            return { id: 'rankone', name: 'Rank One (pretend coaches: the preview can’t reach the site)', rows: r.rows, dropped: r.dropped, gaps: g.gaps, notYours: g.notYours, reads: 21, seconds: 1 };
          }, 600);
        },
        sponsorsRead: function (p) {  // 2.46.0 (R-56): Import sponsors… (as Imports.gs: Core.sponsorFileRows; 2.78.0: a link or a tab too)
          return later(function () { var f = demoImportOpen(p); if (f.needTab) return demoAskTab(f);
            var db = load().db, r = Core.sponsorFileRows(f.grid, settings(db), Core.contactKnownPeople(db)); if (r.error) throw new Error(f.name + ': ' + r.error); return { id: f.id, name: f.name, tab: f.tab || '', link: f.link, rows: r.rows, dropped: r.dropped }; }, 200);
        },
        inventoryRead: function (p) {  // 2.51.0 (R-71, 1480): Import items… (as Imports.gs: Core.invFileRows; 2.78.0: a link or a tab too)
          return later(function () { var f = demoImportOpen(p); if (f.needTab) return demoAskTab(f);
            var r = Core.invFileRows(f.grid, Core.contactKnownPeople(load().db)); if (r.error) throw new Error(f.name + ': ' + r.error); return { id: f.id, name: f.name, tab: f.tab || '', link: f.link, rows: r.rows, dropped: r.dropped || 0 }; }, 200);
        },
        /* ---- the shared sponsor sheet: only its switch; no sheet is made here */
        sponsorSheet: function (p) {
          return later(function () {
            var kind = p && p['do'], held = load(), db = held.db, K = Core.SPS_KEYS, had = Core.sponsorSheetOptions(settings(db));
            if (kind === 'make' || kind === 'on' || kind === 'off') {
              if (kind === 'make') setSetting(db, K.id, 'demo-sponsor-sheet'); setSetting(db, K.on, kind === 'off' ? 'FALSE' : 'TRUE'); held.revision += 1; persist();
              demoSponsorSheet = kind === 'off' ? demoSponsorSheet : { at: Core.nowIn('America/Chicago'), ok: true, look: [], lookN: 0, message: 'Preview: in Apps Script this makes a real Google Sheet and keeps it up to date.' };
            } else if (kind === 'sync') demoSponsorSheet = { at: Core.nowIn('America/Chicago'), ok: true, look: [], lookN: 0, message: 'Preview: nothing is sent from here.' };
            var o = Core.sponsorSheetOptions(settings(load().db)), out = { sheet: { made: !!o.id, gone: false, on: o.on, url: '', last: o.id ? demoSponsorSheet : null, settings: {}, error: '' }, message: kind === 'state' ? '' : kind === 'off' ? '' : demoSponsorSheet ? demoSponsorSheet.message : '' };
            return had.id !== o.id || had.on !== o.on ? Object.assign(view(p.year), out) : out;
          }, 200);
        },
        sponsorAdRoute: function (p) {
          return later(function () {
            p = p || {}; var url = String(p.url || '').trim();
            if (/\/drive\/(u\/\d+\/)?folders\//.test(url)) return { message: 'That’s a folder. Link a file inside it.' };
            if (!Core.driveFileId(url) || !/^https:\/\/(drive|docs)\.google\.com\//i.test(url)) return { message: 'That isn’t a Google Drive link.' };
            var sp = Core.sponsorList(load().db).filter(function (x) { return x.key === String(p.sponsor || ''); })[0] || (Core.cleanText(p.sponsorName) ? { name: Core.cleanText(p.sponsorName) } : null);
            if (!sp) return { message: 'That sponsor isn’t on the list any more.' };
            var id = 'demo-ad-' + Core.driveFileId(url).slice(0, 24), nm = Core.cleanText(Core.fileText(p.name)).slice(0, 100);
            return { id: id, name: p.go && nm ? nm + '.mp4' : 'spot 30 final.mp4', url: '', mime: 'video/mp4', len: '0:30', how: 'move', mine: true, where: 'PiRaiders › Persistent Library › Sponsors › ' + sp.name + ' (pretend)' };
          }, 300);
        },
        sponsorAdCopy: function (p) {  // 2.46.0 (R-56): Copy ad from last year, pretend: a new pretend file for each (nothing in Drive)
          return later(function () { var db = load().db, y = Core.sponsorCopyYear(db, p && p.year), ok = {};
            (db['Event Files'] || []).forEach(function (r) { if (r['Sponsor Key'] && Core.fileKind(r.Kind) === 'Media' && r['School Year'] && r['School Year'] < y) ok[String(r['Drive ID'] || '')] = 1; });  // as Code.gs: earlier years' ads only
            return { where: 'PiRaiders › ' + y + ' › Event files › Media (pretend)', files: ((p && p.files) || []).map(function (x) { if (!ok[String(x.id)]) return { from: String(x.id), message: 'That isn’t one of last year’s sponsor ads.' }; demoFileN++; return { from: String(x.id), id: 'demo-file-copy-' + demoFileN, name: String(x.name || 'Ad'), url: '' }; }) }; }, 300);
        },
        importRead: function (p) {  // 2.78.0 (R-98): a link or a tab too, as Imports.gs
          return later(function () { var f = demoImportOpen(Object.assign({}, typeof p === 'string' ? { id: p } : p, { claude: true })); if (f.needTab) return demoAskTab(f); if (f.claude) return { claude: f.claude, id: f.id, name: f.name, link: f.link }; var rows = f.grid.map(function (r) { return r.map(function (c) { return String(c).trim(); }); }).filter(function (r) { return r.some(Boolean); }); var c = Core.scrubImportRows(rows); return { id: f.id, name: f.name, tab: f.tab || '', link: f.link, rows: c.rows, dropped: c.dropped }; }, 200);
        },
        /* ---- 2.79.0 (R-103, R-102; 2050): "Claude reads it", pretend: made-up answers through the app's real rules (the preview has no key). */
        /* ---- R-141: a saved import's file moves to PiRaiders Imports › Done, and back on Undo (a flag here: there is no Drive) */
        importDone: function (p) { return later(function () { var id = Core.importDoneFile((p || {}).kind, (p || {}).id), m = demoDone(); if (!id || m[id] || !DEMO_IMPORTS.some(function (f) { return f.id === id; })) return { moved: false }; m[id] = true; persist(); return { moved: true }; }, 150); },
        importBack: function (p) { return later(function () { var id = Core.importDoneFile((p || {}).kind, (p || {}).id), m = demoDone(); if (!id || !m[id]) return { moved: false }; delete m[id]; persist(); return { moved: true }; }, 150); },
        importUpload: function (p) {
          return later(function () {
            p = p || {}; var name = String(p.name || 'Upload').replace(/^[=+\-@\s.]+/, '').slice(0, 120) || 'Upload', mime = String(p.mime || '');
            var kind = /\.pdf$/i.test(name) || mime === 'application/pdf' ? 'pdf' : /^image\//.test(mime) || /\.(jpe?g|png|heic|heif|webp|gif)$/i.test(name) ? 'image' : /\.(csv|tsv|txt)$/i.test(name) ? 'csv' : /\.xlsx?$/i.test(name) ? 'excel' : '';
            if (!kind) throw new Error(name + ' isn’t a file an import reads (a PDF, a picture, a CSV or an Excel file).');
            var f = { id: 'demo-import-up-' + (++demoFileN), name: name, kind: kind, updated: Core.nowIn('America/Chicago').slice(0, 16), text: kind === 'csv' ? 'Date,Opponent' : '' };
            DEMO_IMPORTS.unshift(f);
            return { id: f.id, name: f.name, kind: kind, updated: f.updated, size: 0, imported: null };
          }, 300);
        },
        // R-114 part 1: Send to PiRaiders with files, as apiSendUpload / apiSendClaude / apiSendPlace / apiSendUsed (the preview has no Drive:
        // a sent file joins the made-up PiRaiders Imports; a CSV's words are kept so the imports can read it; Claude's answer is made up from the name)
        sendUpload: function (p) {
          return later(function () {
            p = p || {}; var name = String(p.name || 'Sent file').replace(/^[=+\-@\s.]+/, '').slice(0, 120) || 'Sent file', mime = String(p.mime || '');
            var data = String(p.data || ''), size = Math.floor(data.length * 3 / 4);
            if (!data) throw new Error(name + ' is empty.');
            if (size > Core.SEND_UP_MAX) throw new Error(name + ' is over 15 MB. Put it in Drive and paste its link instead.');
            var kind = Core.sendFileOf(name, mime), text = '';
            if (kind === 'csv') { try { text = decodeURIComponent(escape(atob(data))); } catch (e) { text = ''; } }
            var head = text ? (Core.parsePasted(text.split(/\r?\n/)[0] || '')[0] || []) : [];
            var f = { id: 'demo-send-up-' + (++demoFileN) + 'x', name: name, kind: kind === 'csv' ? 'csv' : kind === 'pdf' ? 'pdf' : kind === 'picture' ? 'image' : kind === 'excel' ? 'excel' : kind, updated: Core.nowIn('America/Chicago').slice(0, 16), text: text, sent: true, mime: mime, size: size, data: size <= 2097152 ? data : '' };  // part 2a: kept so a waiting file can be handed on
            DEMO_IMPORTS.unshift(f);
            return { id: f.id, name: name, mime: mime, size: size, url: 'https://drive.google.com/file/d/' + f.id + '/view', headKind: Core.sendHeadKind(head), never: Core.sendNeverClaude(name, head) };
          }, 300);
        },
        sendClaude: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var f = DEMO_IMPORTS.filter(function (x) { return x.id === String(p.id || ''); })[0]; if (!f) throw new Error('That file isn’t in PiRaiders Imports any more.');
            var head = f.text ? (Core.parsePasted(f.text.split(/\r?\n/)[0] || '')[0] || []) : [], never = Core.sendNeverClaude(f.name, head);
            if (never) throw new Error(never + ', so it never goes to Claude. Pick where it goes yourself.');
            var M = Core.buildModel(db, { now: Core.nowIn('America/Chicago') }), kind = Core.sendFileOf(f.name, ''), n = f.name.toLowerCase();
            var where = /\blogo\b|mascot/.test(n) ? (/sponsor|\bad\b/.test(n) || kind !== 'picture' ? 'sponsor' : 'logo') : /handout|training|lesson|how ?to|quiz/.test(n) ? 'training' : /receipt|invoice|order/.test(n) ? 'receipt' : /script|packet|timeline|run of show|rundown/.test(n) ? 'script' : /schedule|calendar/.test(n) ? 'eventsAi' : /\bad\b|sponsor|hype|graphic|promo/.test(n) ? 'media' : /camera|gear|tripod/.test(n) ? 'gear' : 'files';
            var ev = Core.sendEvents(M, Core.nowIn('America/Chicago').slice(0, 10)).filter(function (e) { var w = String(e.away || e.name || '').toLowerCase().split(/\s+/)[0]; return w && w.length > 3 && n.indexOf(w) >= 0; })[0];
            var ok = Core.sendClaudeOk({ where: where, eventKey: ev ? ev.key : '', why: where === 'receipt' ? 'Reads like a receipt for gear' : where === 'script' ? 'A script for ' + (ev ? ev.name : 'a game') : where === 'eventsAi' ? 'A schedule of games' : where === 'media' ? 'Looks like an ad or a graphic' : where === 'gear' ? 'Photos of the crew’s gear' : where === 'logo' ? 'A school’s logo' : where === 'sponsor' ? 'A sponsor’s logo' : where === 'training' ? 'Training material for the crew' : 'Can’t tell; it may be for an event', sure: where !== 'files' }, kind, M);
            demoAiLog.push(Core.aiLogRow({ id: 'demo-' + demoAiLog.length, now: Core.nowIn('America/Chicago'), feature: 'send', model: 'claude-haiku-5-5', seconds: 3, usage: { input_tokens: 2200, output_tokens: 60 }, note: 'send' }));
            return { ok: !!ok, where: ok ? ok.where : '', eventKey: ok ? ok.eventKey : '', why: ok ? ok.why : '', sure: !!(ok && ok.sure), how: 'name only', model: 'Haiku 5.5', seconds: 3, cost: 0.01, scrubbed: 0, preview: true };
          }, 900);
        },
        sendPlace: function (p) { return later(function () { p = p || {}; var f = DEMO_IMPORTS.filter(function (x) { return x.id === String(p.id || ''); })[0]; if (!f || f.gone) throw new Error('That file isn’t in PiRaiders Imports any more.');
          if (p.to) {  // R-114 part 2b: as sendPlaceTo_
            if (['logo', 'sponsor', 'training'].indexOf(String(p.to)) < 0) throw new Error('The app can’t put a file there.');
            if (p.to === 'logo' && !Core.sendLogoOk(f.name, f.mime)) throw new Error('A logo is a PNG, JPG, GIF or WebP picture.');
            if (p.to === 'sponsor' && !Core.sponsorList(load().db).some(function (x) { return x.key === String(p.sponsor || ''); })) throw new Error('That sponsor isn’t saved yet. Save, then try again.');
            f.gone = true;
            return { id: f.id, url: 'https://drive.google.com/file/d/' + f.id + '/view', where: { logo: 'PiRaiders › Logos', sponsor: 'PiRaiders › 2026-2027 › Media › Sponsors', training: 'PiRaiders › Training' }[p.to] };
          }
          f.gone = true; return { url: 'https://drive.google.com/file/d/' + p.id + '/view', where: 'PiRaiders › 2026-2027 › Media' }; }); },
        sendUsed: function (p) { return later(function () { var f = DEMO_IMPORTS.filter(function (x) { return x.id === String((p || {}).id || ''); })[0]; if (f) f.gone = true; return { moved: !!f }; }); },  // part 2a: out of the waiting list
        // R-114 part 2a: as apiSendWaiting / apiSendBytes. The made-up PiRaiders Imports' own schedule files count as imported (the preview's
        // Needs you stays as it was); a file sent in the preview waits until it is placed, used or imported.
        sendWaiting: function (p) {
          return later(function () {
            var done = demoDone(), list = DEMO_IMPORTS.filter(function (f) { return f.sent && !f.gone && !done[f.id]; }).map(function (f) { return { id: f.id, name: f.name, mime: f.mime || '', at: f.updated }; });
            var wait = Core.sendWaiting(list, []), oldest = wait.map(function (x) { return x.at; }).sort()[0] || '';
            if (!(p || {}).full) return { n: wait.length, oldest: oldest };
            return { n: wait.length, oldest: oldest, files: wait.slice(0, Core.SEND_UP_COUNT).map(function (x) { var f = DEMO_IMPORTS.filter(function (y) { return y.id === x.id; })[0]; var head = f.text ? (Core.parsePasted(f.text.split(/\r?\n/)[0] || '')[0] || []) : [];
              return { id: x.id, name: x.name, mime: x.mime, size: f.size || 1024, at: x.at, url: 'https://drive.google.com/file/d/' + x.id + '/view', headKind: Core.sendHeadKind(head), never: Core.sendNeverClaude(x.name, head) }; }) };
          }, 200);
        },
        sendBytes: function (p) { return later(function () { var f = DEMO_IMPORTS.filter(function (x) { return x.id === String((p || {}).id || '') && x.sent && !x.gone; })[0]; if (!f) throw new Error('That file isn’t in PiRaiders Imports any more.'); return { data: f.data || btoa('made up'), mime: f.mime || 'application/octet-stream', name: f.name }; }, 200); },
        aiSchedule: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var lid = p.url ? (DEMO_IMPORTS.filter(function (x) { return String(p.url).indexOf(x.id) >= 0; })[0] || {}).id : '';
            var f = DEMO_IMPORTS.filter(function (x) { return x.id === (p.id || lid); })[0];
            if (!f && p.url) throw new Error('Preview: a pasted link is read in Apps Script. Here, pick a file from the list (or paste the link of one of them).');
            if (!f) throw new Error('That file isn’t in your PiRaiders Imports folder any more.');
            if (f.kind !== 'pdf' && f.kind !== 'image') throw new Error(f.name + ' isn’t a PDF or a picture. A spreadsheet opens with Open, as before.');
            var no = Core.aiSchedRefuse(f.name); if (no) throw new Error(no);  // bug-check (2056), as Ai.gs
            var c = Core.scrubImportRows(Core.aiScheduleRows({ games: demoAiGames(f) }, {}));
            return { id: f.id, name: f.name, link: !!p.url, title: f.kind === 'image' ? 'Volleyball playoffs' : 'Wylie East Raiders Boys Basketball 2026-27', rows: c.rows, dropped: c.dropped,
              notes: ['Preview: in the app Claude reads the file. These games are made up.'], scrubbed: 0, model: 'Sonnet 5.5', seconds: 18, cost: 0.021 };
          }, 3000);
        },
        aiAssist: function (p) {  // R-147 part 1 (2906): the preview has no key; three made-up asks get working cards, anything else a plain line
          return later(function () {
            p = p || {}; var S = settings(load().db), O = Core.aiOptions(S); if (!O.on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var onFiles = p.where === 'files', msgs = Core.assistHistory(p.messages, Core.ASSIST_TURNS, onFiles ? Core.ASSIST_FILE_TOOLS : Core.ASSIST_TOOLS), last = msgs[msgs.length - 1], ask = '';
            (last ? last.content : []).forEach(function (b) { if (b.type === 'text') ask += b.text; });
            var rows = (p.state && Array.isArray(p.state.rows)) ? p.state.rows : [], files = (p.state && Array.isArray(p.state.files)) ? p.state.files : [];
            var find = function (re) { for (var i = 0; i < rows.length; i++) if (re.test(String(rows[i].segment || ''))) return i + 1; return 0; };
            var id = function () { return 'toolu_demo' + Math.floor(Math.random() * 1e9); }, out = { text: '', toolUses: [] }, t = ask.toLowerCase();
            // R-147 part 2 (2906): on the Files tab, three more made-up asks: what's left (an Open it card), when the Spirit Shop ad plays, the PDF
            var needs = (p.state && Array.isArray(p.state.needs)) ? p.state.needs : [], named = files.filter(function (x) { var w = String(x.name || '').toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/).slice(0, 2).join(' '); return w && t.indexOf(w) >= 0; })[0];
            if (onFiles && /still need|what.?s left|ready/.test(t)) {
              out.text = needs.length ? 'This game still needs ' + needs.slice(0, 3).map(function (x) { return String(x).replace(/ \(.*$/, ''); }).join(', ') + (needs.length > 3 ? ' and more' : '') + '. Start with Import media and scripts… for the files.' : 'Still needs is empty: the game is ready.';
              if (needs.some(function (x) { return !/^The final PDF|run of show check/.test(String(x)); })) out.toolUses.push({ id: id(), name: 'open_window', input: { window: 'import_media' } });
              else if (needs.some(function (x) { return /^The final PDF/.test(String(x)); })) out.toolUses.push({ id: id(), name: 'make_pdf', input: {} });
            } else if (onFiles && /\bplay\b/.test(t) && /halftime/.test(t)) {
              out.text = named ? 'I’ll set ' + named.name + ' to play at Halftime.' : 'Which file? Name it as the Files tab does.';
              if (named) out.toolUses.push({ id: id(), name: 'set_when', input: { file: named.name, when: 'Halftime' } });
            } else if (onFiles && /where (does|do|should)|which row|what is|what's|where.*\bgo\b/.test(t)) {
              // R-108 part 2: a made-up Remember a video card: the file he named (or the only one that plays nowhere), on the row whose name shares a word with it
              var loose = files.filter(function (x) { return x.plays_on === 'no row yet'; }), vf = named || (loose.length === 1 ? loose[0] : null);
              var skip = /^(video|videos|final|raider|raiders|wehs|whs|east|high|wylie|edit|graphic)$/, fw = vf ? String(vf.name).toLowerCase().replace(/\.[a-z0-9]{2,5}$/, '').split(/[^a-z]+/).filter(function (w) { return w.length > 3 && !skip.test(w); }) : [];
              var hit = vf ? rows.filter(function (r) { return String(r.display || '') !== 'Live' && fw.some(function (w) { return String(r.segment || '').toLowerCase().split(/[^a-z]+/).indexOf(w) >= 0; }); })[0] : null;
              out.text = !vf ? 'Which file? Name it as the Files tab does.' : hit ? 'From its name, ' + vf.name + ' is the one for ' + hit.segment + '. Apply it and every game finds it there.' : 'I can’t tell from its name which row ' + vf.name + ' plays on. Which one is it?';
              if (vf && hit) out.toolUses.push({ id: id(), name: 'remember_video', input: { file: vf.name, row: String(hit.segment) } });
            } else if (onFiles && /pdf/.test(t)) { out.text = 'I’ll make the run of show PDF.'; out.toolUses.push({ id: id(), name: 'make_pdf', input: {} }); }
            else if (/coin toss/.test(t)) { var n = find(/coin toss/i); out.text = n ? 'I’ll move the coin toss to 6:55 PM.' : 'There’s no coin toss row in Edit rows yet. Want me to add one?'; if (n) out.toolUses.push({ id: id(), name: 'change_row', input: { row: n, changes: { time: '6:55 PM' } } }); }
            else if (/senior walk/.test(t)) { var a = find(/anthem/i); out.text = 'I’ll add the senior walk' + (a ? ' after the anthem' : ' at the start of Pregame') + ', 3 minutes.'; out.toolUses.push({ id: id(), name: 'add_row', input: { after: a, section: a ? String(rows[a - 1].section || 'Pregame') : 'Pregame', segment: 'Senior walk', display: 'Live', length: '3:00' } }); }
            else if (/spirit shop/.test(t)) {
              var f = files.filter(function (x) { return /spirit shop/i.test(String(x.name || '')); })[0], q = find(/2nd quarter|q2|quarter 2|timeout|break/i), qi = 0;
              rows.forEach(function (r, i) { if (!qi && /2nd Quarter/.test(String(r.section || ''))) qi = i + 1; });
              q = qi || q;
              out.text = f && q ? 'I’ll put ' + f.name + ' on the 2nd quarter row.' : 'This game has no Spirit Shop file, or no 2nd quarter row, to put it on.';
              if (f && q) out.toolUses.push({ id: id(), name: 'set_row_file', input: { row: q, file: f.name } });
            } else out.text = onFiles ? 'The preview has no Claude key, so it only answers made-up asks: “What does this game still need?”, “Play <a file’s name> at halftime”, “Where does <a file’s name> go?”, “Make the PDF”, and on the rows “Move the coin toss to 6:55”.' :
              'The preview has no Claude key, so it only answers three made-up asks: “Move the coin toss to 6:55”, “Add the senior walk after the anthem, 3 minutes” and “Put the Spirit Shop ad on the Q2 break”.';
            var cap = Core.assistCapLeft([], S, '');
            return { text: out.text, toolUses: out.toolUses, preview: true, model: 'Sonnet 5.5', seconds: 2, cost: 0.03, cap: cap.cap, used: 0.03 };
          }, 900);
        },
        // R-166 part 3 (2945, 2946): the preview has no key; a made-up deck from the session's own agenda, and made-up cards for next year's plan
        aiTrainDeck: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var M = { year: S['Active School Year'], training: Core.trainingRows(db), notes: Core.noteList(db), eventByKey: {} };
            var s = Core.trainingPlan(M, M.year).filter(function (x) { return x.key === String(p.session || ''); })[0];
            if (!s) throw new Error('That session isn’t in this school year’s plan any more. Reload the app.');
            var notes = Core.trainingNotes(M, s), slides = [{ layout: 'Title', title: s.name, points: ['Training · ' + (s.minutes ? s.minutes + ' minutes' : 'one session')], notes: 'Say what we will learn today and why it matters on game night.' }];
            s.agenda.slice(0, 8).forEach(function (x) { slides.push({ layout: 'Points', title: x.title || 'Next up', points: (x.body || x.notes || 'Watch, then try it yourself').split(/[.;\n]/).map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 4), notes: 'Demonstrate ' + (x.title || 'it').toLowerCase() + ', then let each student try.' }); });
            slides.push({ layout: 'Picture', title: 'What it looks like', points: ['Look for this on game night'], notes: 'Photo: add a picture of the gear from PiRaiders › Training › Pictures.' });
            return { slides: Core.trainDeckDraft({ slides: slides }, s.slides), note: 'Preview: in the app Claude writes the deck from the agenda, materials and notes. This one is made from the agenda by a rule.', counts: Core.trainSendCounts(s, notes), read: s.materials.length, unread: [], model: 'Sonnet 5.5', seconds: 14, cost: 0.08, scrubbed: 0 };
          }, 1500);
        },
        aiTrainYear: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var M = { year: S['Active School Year'], training: Core.trainingRows(db), notes: Core.noteList(db), eventByKey: {} };
            if (!Core.trainDraftState(S, M.year)) throw new Error('Draft next year’s training starts after the roll-over copies the plan into the new school year.');
            var plan = Core.trainingPlan(M, M.year); if (!plan.length) throw new Error('The ' + M.year + ' plan has no sessions to look at.');
            var V = Core.trainYearCopy(plan), cards = [], made = 0, n = 0, use = function (name, input) { var r = Core.trainYearStep(V, { id: 'toolu_demo' + (++n), name: name, input: input }, made); if (r.made) made++; if (r.card) cards.push(r.card); };
            var s1 = plan[0], last = plan[plan.length - 1], a1 = s1.agenda[0], a2 = s1.agenda[s1.agenda.length - 1];
            if (a1) use('change_item', { item: a1.key, minutes: (a1.minutes || 20) + 15, reason: 'Notes: the first hands-on block ran over both days.' });
            if (a2 && a2 !== a1) use('change_item', { item: a2.key, minutes: Math.max(5, (a2.minutes || 20) - 10), reason: 'Notes: the wrap-up finished early; give the time to practice.' });
            use('add_session', { name: 'Replay and slow motion', after: s1.key, reason: 'Notes: students asked for more replay practice before the first game.' });
            use('add_item', { session: 'NEW1', kind: 'Agenda', title: 'Mark a replay, then play it back', minutes: 30, time: '', body: 'Each student marks and plays one play.', after: '', reason: 'The new session needs a hands-on block.' });
            if (plan.length > 2) use('move_session', { session: last.key, after: '', reason: 'Notes: safety first, before anyone touches the gear.' });
            if (s1.slides[0]) use('redraft_slide', { item: s1.slides[0].key, title: s1.slides[0].title, points: ['What we film, and why it matters', 'Your job on game night'], notes: 'Keep it to two minutes.', reason: 'Shorter opening, from your notes.' });
            if (s1.materials[0] && plan.length > 1) use('remove_item', { item: s1.materials[0].key, reason: 'Notes: nobody opened this last year; the deck covers it.' });
            return { cards: cards, summary: 'Preview: in the app Claude reads the plan and this year’s training notes. These changes are made up to show the review.', steps: 2,
              counts: { sessions: plan.length, rows: plan.reduce(function (t, s) { return t + s.agenda.length + s.slides.length + s.materials.length; }, 0), notes: 0 }, model: 'Sonnet 5.5', seconds: 41, cost: 0.62, estimate: 0.9 };
          }, 2500);
        },
        aiSchoolNames: function (p) {  // R-158 part 2 (3076): a made-up answer by simple rules (nothing is sent), through the app's own rules
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var M = Core.buildModel(db, { year: S['Active School Year'], now: Core.nowIn('America/Chicago') }), ask = Core.schoolNamesAsk(M).schools;
            if (!ask.length) throw new Error('There are no schools on the list yet.');
            if (p.estimate) return { schools: ask.length, cost: Core.schoolNamesCost(M, 'claude-sonnet-5-5'), model: 'Sonnet 5.5', preview: true };
            var MASCOTS = { wakeland: 'Wolverines', crandall: 'Pirates', lovejoy: 'Leopards', allen: 'Eagles', rockwall: 'Yellowjackets', plano: 'Wildcats' }, fixes = [];
            ask.forEach(function (s) {
              var tidy = Core.tidyOpponent(s.name), other = tidy !== s.name ? Core.schoolFor(M, tidy) : null;
              if (s.from_import && other && other.key !== s.key) fixes.push({ kind: 'merge', school: s.key, value: other.key, reason: 'same school', sure: true });
              else if (s.from_import && tidy && tidy !== s.name) fixes.push({ kind: 'name', school: s.key, value: tidy, reason: 'words the schedule added', sure: true });
              var m = MASCOTS[Core.schoolNorm(tidy || s.name)];
              if (!s.mascot) fixes.push({ kind: 'mascot', school: s.key, value: m || 'Hawks', reason: m ? 'Claude is sure' : 'a guess', sure: !!m });
              if (!s.code) fixes.push({ kind: 'code', school: s.key, value: (tidy || s.name).toUpperCase().replace(/[^A-Z]/g, '').replace(/[AEIOU]/g, '').slice(0, 5) || 'NEW', reason: '', sure: false });
            });
            demoAiLog.push(Core.aiLogRow({ id: 'demo-' + demoAiLog.length, now: Core.nowIn('America/Chicago'), feature: 'schoolNames', model: 'claude-sonnet-5-5', seconds: 9, usage: { input_tokens: 1200 + 45 * ask.length, output_tokens: 300 }, note: 'school names' }));
            return { plan: Core.schoolNameFixes(M, { fixes: fixes }), schools: ask.length, model: 'Sonnet 5.5', seconds: 9, cost: 0.02, preview: true,
              note: 'Preview: in the app Claude reads your schools. These suggestions are made up by simple rules to show the check list.' };
          }, 1200);
        },
        aiCopyDates: function (p) {  // R-109 part 2 (3050): a made-up answer by a simple rule (nothing is sent): the same weekday a year on
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var M = Core.buildModel(db, { now: Core.nowIn('America/Chicago') }), ask = Core.copyDatesAsk(M, db, p.events || []);
            if (!ask.copies.length) throw new Error('Every copy has a suggestion or a date already.');
            var answers = ask.copies.map(function (c) {
              var d = c.last_year_date ? Core.addDays(c.last_year_date, 364) : '';
              return { event: c.event, date: d, tied_to: '', reason: d ? 'Same ' + c.last_year_weekday + ' as last year; nothing ties it yet' : '' };
            });
            demoAiLog.push(Core.aiLogRow({ id: 'demo-' + demoAiLog.length, now: Core.nowIn('America/Chicago'), feature: 'copyDates', model: 'claude-sonnet-5-5', seconds: 6, usage: { input_tokens: 1000 + 900 * ask.copies.length, output_tokens: 80 * ask.copies.length }, note: 'roll-over dates' }));
            return { answers: answers, asked: ask.copies.length, model: 'Sonnet 5.5', seconds: 6, cost: Core.copyDatesCost(ask.copies.length, 'claude-sonnet-5-5'), preview: true,
              note: 'Preview: in the app Claude reads last year’s events around each copy. These suggestions are made up by a simple rule.' };
          }, 1200);
        },
        aiSeasonLines: function (p) {  // R-22 part 3b: made up by a rule, nothing is sent
          return later(function () {
            p = p || {}; var S = settings(load().db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var asked = Core.seasonPolishAsk(p.lines); if (!asked.length) throw new Error('There are no lines to polish.');
            var lines = Core.seasonPolishBack({ lines: asked.map(function (x) { return { id: x.id, line: x.line.replace(/[.!]*$/, '') + '. What a year!' }; }) }, asked);
            return { lines: lines, note: 'Preview: in the app Claude rewrites each line. Here a simple rule adds a cheer.', model: 'Sonnet 5.5', seconds: 2, cost: 0.004, scrubbed: 0 };
          }, 800);
        },
        aiShortName: function (p) {  // 2.107.0 (R-123 part 3): made up by a rule, nothing is sent
          return later(function () {
            p = p || {}; var S = settings(load().db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var full = String(p.name || '').trim(), t = full.split(/[:,;(]/)[0].trim();
            if (t.length > Core.ROS_LONG) t = t.split(' ').slice(0, 3).join(' ');
            var name = Core.aiShortNameText({ name: t }, full);
            if (!name) throw new Error('Claude didn’t find a shorter name. Type one in Segment.');
            return { name: name, note: 'Preview: in the app Claude shortens it. Here a simple rule keeps the part before the first colon or comma.', model: 'Sonnet 5.5', seconds: 2, cost: 0.001, scrubbed: 0 };
          }, 800);
        },
        aiAdCopy: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var cut = +p.cut || 0, t = String(p.text || '').replace(/\r\n?/g, '\n').trim();
            if (p.data) t = 'Visit Lazy Dog on Main Street for game-day specials. Show your ticket for a free dessert tonight. Go Raiders!';
            if (!t) throw new Error(cut ? 'There is no read to cut yet.' : 'Paste the email first.');
            var read = cut ? demoCut(t, Core.adCutWords(cut)) : demoRead(t);
            if (!read) throw new Error('Claude found no read in it. Paste the part with the words the PA reads.');
            return { text: Core.aiAdCopyText({ read: read }), length: Core.adReadLength(read), sponsor: '', note: cut ? 'Preview: in the app Claude makes the cut. This one keeps the first sentences.' : 'Preview: in the app Claude reads the email. Here the greeting and sign-off are taken off by a simple rule.',
              cut: cut, model: 'Sonnet 5.5', seconds: 6, cost: 0.004, scrubbed: 0 };
          }, 1500);
        },
        /* ---- 2.80.0 (R-104, R-105, R-107): made-up answers, as Ai.gs returns them. Nothing is sent anywhere. */
        aiGear: function (p) {
          return later(function () {
            p = p || {}; var S = settings(load().db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            var n = Math.min(10, (p.photos || []).length); if (!n) throw new Error('Pick one photo or more.');
            var items = [{ photo: 1, name: 'Camera 2', type: 'Camera', make_model: 'Sample Cam PX-300', serial: 'SN-PX300-0142', count: 1, unsure: '' },
              { photo: 1, name: 'Tripod', type: 'Tripod', make_model: 'Sample Pod T-5', serial: 'TP5-88120', count: 1, unsure: '' },
              { photo: 1, name: 'XLR cable 25 ft', type: 'Cable', make_model: '', serial: '', count: 4, unsure: '' },
              { photo: Math.min(2, n), name: 'Wireless mic receiver', type: 'Audio', make_model: 'Sample Mic W-2', serial: '', count: 1, unsure: 'serial too blurry to read' }];
            var stamp = Core.nowIn('America/Chicago').slice(0, 16).replace('T', ' ').replace(':', ''), files = [];
            if (p.keep) for (var i = 0; i < n; i++) files.push({ id: 'demo-gear-' + Math.random().toString(36).slice(2, 10), name: stamp + ' photo ' + (i + 1) + '.jpg' });
            return { items: items, files: files, where: p.keep ? 'PiRaiders › ' + Core.INV_FOLDER + ' › Added from photos (pretend)' : '', kept: !!p.keep, model: 'Sonnet 5.5', seconds: 14, cost: 0.018,
              note: 'Preview: in the app Claude looks at your photos. This list is made up.' };
          }, 2500);
        },
        invGearFile: function (p) {  // 2.81.1 (2087); 2.81.2 (your Change on 2092): a pretend shortcut in each new item's folder; the photo stays
          return later(function () {
            var out = [], count = {}, stamp = Core.nowIn('America/Chicago').slice(0, 16);
            ((p && p.moves) || []).slice(0, 10).forEach(function (m) { ((m && m.items) || []).forEach(function (x) {
              var it = { tag: String(x.tag || ''), name: String(x.name || '') }, k = Core.invPhotoFolderName(it); count[k] = (count[k] || 0) + 1;
              out.push({ file: String(m.file), item: String(x.key), id: String(m.file), shortcutId: 'demo-short-' + Math.random().toString(36).slice(2, 10), name: Core.invPhotoFileName(it, stamp, 'jpg', count[k]) }); }); });
            return { files: out, failed: 0 };
          }, 600);
        },
        aiReceipt: function (p) {
          return later(function () {
            p = p || {}; var S = settings(load().db); if (!Core.aiOptions(S).on) throw new Error('AI is turned off in Settings › General › AI (Claude).');
            if (!p.data) throw new Error('That file is empty.');
            return { receipt: { store: 'Sample Camera Supply', date: '2026-10-05', unsure: '', lines: [{ what: 'Sample Cam PX-300 camcorder', qty: 2, each: 2399 }, { what: 'Sample Pod T-5 tripod', qty: 1, each: 189.5 }, { what: 'Gaffer tape, black 2 in', qty: 1, each: 21.99 }] },
              file: 'demo-receipt-' + Math.random().toString(36).slice(2, 10), fileName: Core.nowIn('America/Chicago').slice(0, 10) + ' ' + String(p.name || 'Receipt'), where: 'PiRaiders › ' + Core.INV_FOLDER + ' › Receipts (pretend)',
              model: 'Sonnet 5.5', seconds: 9, cost: 0.011, scrubbed: 0 };
          }, 2000);
        },
        aiCheckin: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db);
            if (!Core.aiOptions(S).checkin) throw new Error('The check-in summary is off. Switch it on in Settings › General › AI (Claude), then Save to Sheet.');
            var now = Core.nowIn('America/Chicago'), y = +now.slice(0, 4), mo = +now.slice(5, 7) - 1; if (!mo) { y--; mo = 12; }
            var month = String(p.month || '') || (y + '-' + Core.pad(mo)), m = Core.checkinNew(db, S['Active School Year'], S, month, month);  // 2.81.0 (R-111): new or changed answers only
            var entry = m.answers.length < Core.CHECKIN_SUM_MIN ? { at: now.slice(0, 16), n: m.answers.length, few: true, wants: m.wants }
              : { at: now.slice(0, 16), n: m.answers.length, wants: m.wants, sent: m.hashes, points: ['Preview: in the app Claude writes this from the answers, without names.', 'Several want to shadow Replay.', 'Two say Thursdays are hard (practice).', 'One asks to try Director.'] };
            var v = Core.checkinSummaryValue(S, month, entry); setSetting(db, Core.CHECKIN_SUM_KEY, v); persist();
            return { month: month, entry: entry, value: v };
          }, 1500);
        },
        calendarRead: function () {
          return later(function () {
            var db = load().db, S = settings(db), yr = Core.yearBounds((db['School Years'] || []).filter(function (y) { return y['School Year'] === S['Active School Year']; })[0] || {}, S['Active School Year']);
            var links = Core.scheduleLinks(db).filter(function (l) { return l.feed; }), rows = [Core.icsGames('', {})[0]], results = [];
            if (!links.length) throw new Error('No calendar links yet. Add them in Settings › Independent.');
            links.forEach(function (l, i) {
              var label = [l.school, l.type].filter(Boolean).join(' ') || 'All sports';
              if (i) { results.push({ key: l.key, label: label, ok: false, message: 'Preview: only the first link has a sample calendar. In Apps Script the app reads each link.' }); return; }
              var g = Core.icsGames(demoIcs(), { type: l.type, home: l.school, tz: 'America/Chicago', from: yr['First Day'] || '', to: yr['Last Day'] || '' });
              g.slice(1).forEach(function (r) { rows.push(r); }); results.push({ key: l.key, label: label, ok: true, games: g.length - 1 });
            });
            return { rows: Core.scrubImportRows(rows).rows, results: results, links: links.length };
          }, 400);
        },
        /* 2.50.0 (R-70): Check now on the district calendar: any https link reads the sample, as Imports.gs would read the real one. */
        districtCalendar: function (p) {
          return later(function () {
            var db = load().db, S = settings(db), yr = Core.yearBounds((db['School Years'] || []).filter(function (y) { return y['School Year'] === S['Active School Year']; })[0] || {}, S['Active School Year']);
            var url = String((p && p.url) || S[Core.DISTRICT_URL_KEY] || '').trim().replace(/^webcal:\/\//i, 'https://'), at = Core.nowIn('America/Chicago').slice(0, 16);
            if (!url) throw new Error('Paste the district calendar link first (Settings › General › School calendar).');
            if (!/^https:\/\/[^\s]+$/i.test(url)) return { ok: false, at: at, message: 'The district calendar link isn’t a web address (https://…).' };
            return { ok: true, at: at, dd: Core.districtDates(demoDistrictIcs(), { from: yr['First Day'] || '', to: yr['Last Day'] || '', tz: 'America/Chicago' }) };
          }, 400);
        },
        /* ---- the independent filming sign-up sheet (2.14.0): the preview keeps it here; Open shows what the Google Sheet holds */
        signupSheet: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'];
            if (!S[Core.signupKey(year)] && !(p && p.action === 'make')) throw new Error('There’s no sign-up sheet yet. Make it in Settings › Independent.');
            var M = Core.buildModel(db, { year: year }), rows = Core.signupSheetRows(M, function () { return ''; }), names = Core.clearedStudents(M).length;
            setSetting(db, Core.signupKey(year), S[Core.signupKey(year)] || 'demo-signup-sheet');
            setSetting(db, Core.signupReadKey(year), Core.nowIn('America/Chicago') + ':00');
            s.revision += 1; persist();
            return Object.assign(view(year), { url: '', lines: [], message: 'Preview: the sign-up sheet has ' + Core.plural(rows.length, 'game') + '; ' + Core.plural(names, 'student') + ' can sign up. In Apps Script this ' + (p && p.action === 'make' ? 'makes' : 'updates') + ' the Google Sheet, shares it with their school emails and reads their sign-ups.' });
          }, 300);
        },
        /* ---- 2.41.0 (R-59): Fill from the old data…. The preview's pretend sign-up sheet shows what the app has (each offered game's
         * current name), so a sign-up the real sheet's first read took off shows as a blank cell to fill. Same plan and patches as Signups.gs. */
        signupBackfill: function (p) {
          return later(function () {
            p = p || {};
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], now = Core.nowIn('America/Chicago').slice(0, 16);
            if (!S[Core.signupKey(year)]) throw new Error('There’s no sign-up sheet yet. Make it in Settings › Independent.');
            var M = Core.buildModel(db, { year: year, now: now }), sheet = {};
            M.events.forEach(function (e) { if (e.independent && e.offered) sheet[e.key] = e.signup ? e.signup.name : ''; });
            var plan = Core.signupBackfillPlan(M, sheet);
            if (!p.apply) return { items: plan.items.map(function (it) { var c = Object.assign({}, it); delete c.name; delete c.student; return c; }), counts: plan.counts, last: Core.signupFilled(S, year) };
            var want = {}; (p.keys || []).forEach(function (k) { want[String(k)] = 1; });
            var picks = plan.items.filter(function (it) { return it.state === 'fill' && want[it.signup]; }), by = {};
            Core.signupBackfillPatches(db, picks, now).forEach(function (x) { by[x.key] = x; });
            (db.Signups || []).forEach(function (r) { var x = by[String(r['Signup Key'])]; if (x) { r.To = x.To; r.Notes = x.Notes; } });
            if (picks.length) { setSetting(db, Core.signupFilledKey(year), now + '|' + picks.length); s.revision += 1; persist(); }
            return Object.assign(view(year), { wrote: picks.length, skipped: [], message: picks.length ? 'Preview: filled ' + Core.plural(picks.length, 'name') + ' from the old data. In Apps Script each name goes into its game’s blank Sign up cell on the sign-up sheet.' : 'Nothing to fill: every game with an old sign-up is already on the sign-up sheet or left alone.' });
          }, 300);
        },
        /* ---- 2.71.0 (R-74 rung 4): a pretend photo: nothing is uploaded, only a made-up id. */
        invPhotoSave: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, row = (db.Inventory || []).filter(function (r) { return String(r['Item Key']) === String(p.item || ''); })[0];
            if (!row) return { message: 'That item isn’t in Inventory (was it deleted, or not saved yet?).' };
            var ext = Core.INV_PHOTO_MIMES[String(p.mime || '')]; if (!ext) return { message: 'Add a photo (JPG, PNG, HEIC) or a PDF.' };
            var it = { tag: String(row.Tag || ''), name: String(row.Name || '') };
            return { id: 'demo-photo-' + Math.random().toString(36).slice(2, 10), name: Core.invPhotoFileName(it, Core.nowIn('America/Chicago').slice(0, 16), ext, Number(p.n) || 1), where: 'PiRaiders › ' + Core.INV_FOLDER + ' › ' + Core.invPhotoFolderName(it) + ' (pretend)' };
          }, 300);
        },
        /* ---- 2.71.0 (R-74 rung 7): the report form. The preview makes no Google Form; Read the reports now brings one made-up report. */
        invReportForm: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], made = !!S[Core.INV_REPORT.url], msg;
            if (p && p.action === 'make' && !made) {
              setSetting(db, Core.INV_REPORT.id, 'demo-gear-report'); setSetting(db, Core.INV_REPORT.url, 'https://docs.google.com/forms/d/e/DEMO-gear-report/viewform'); setSetting(db, Core.INV_REPORT.entry, 'entry.1000001');
              s.revision += 1; persist(); made = true; msg = 'Preview: a pretend report form. Print labels (Inventory › Items) now puts a QR code on each label.';
            } else if (made) {
              var log = db['Item Log'] || (db['Item Log'] = []), hs = (db.Inventory || []).filter(function (r) { return r.Tag === 'CR-HS03'; })[0];
              var st = (db.Students || []).filter(function (r) { return String(r.Status || 'Active') === 'Active'; })[0];
              if (hs && !log.some(function (r) { return r.Ref === 'QR:demo-1'; })) {
                log.push({ 'Log Key': Core.nextKey('Item Log', log), 'Item Key': hs['Item Key'], At: Core.nowIn('America/Chicago').slice(0, 16), Kind: 'Problem', Text: 'Mic cuts out when the cable moves', Who: st ? st['Student Key'] : '', Due: '', Ref: 'QR:demo-1', 'File ID': '' });
                s.revision += 1; persist(); msg = 'Preview: 1 new problem report (made up: Headset 3).';
              } else msg = 'Preview: no new problem reports.';
            } else msg = 'There’s no report form yet. Make it in Settings › Inventory › Report a problem.';
            return Object.assign(view(year), { message: msg });
          }, 300);
        },
        /* ---- the equipment form (2.15.0): the preview makes no Google Form; See the questions shows what it would ask */
        equipmentForm: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = S['Active School Year'], made = !!S['Equipment Form URL: ' + year];
            if (p && p.action === 'make' && !made) { setSetting(db, 'Equipment Form URL: ' + year, 'demo-equipment-form'); setSetting(db, 'Equipment Form ID: ' + year, 'demo-equipment-form'); setSetting(db, Core.equipSinceKey(year), Core.nowIn('America/Chicago').slice(0, 10)); s.revision += 1; persist(); }
            return Object.assign(view(year), { message: !made && !(p && p.action === 'make') ? 'There’s no equipment form yet. Make it in Settings › Independent.' : 'Preview: no Google Form is made or read here. In Apps Script this ' + (made ? 'reads the new answers' : 'makes the form') + ' and reads it every hour.' });
          }, 300);
        },
        /* ---- Setup › Backup and move (2.25.0, R-24) */
        backupExport: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db), now = Core.nowIn('America/Chicago');
            var file = Core.settingsExport(db, { now: now, app: Core.VERSION, schema: S['Schema Version'] || '', from: S['Program Name'] || 'PiRaiders', local: p.local || null, forOther: !!p.forOther, workbook: 'demo' });
            var name = Core.settingsFileName(S, now, p.note ? String(p.note).slice(0, 40) : p.forOther ? 'for someone else' : ''), id = 'demo-backup-' + (demoBackups.length + 1), text = JSON.stringify(file, null, 1);
            demoBackups.push({ id: id, name: name, updated: now, text: text });
            return { id: id, name: name, url: '', folder: { name: 'PiRaiders Backups', url: '' }, warning: '', content: p.note ? '' : text };
          }, 300);
        },
        backupList: function () {
          return later(function () {
            return { folder: { name: 'PiRaiders Backups', url: '' }, more: 0, files: demoBackups.slice().reverse().map(function (f) { return { id: f.id, name: f.name, updated: f.updated }; })
              .concat([{ id: 'demo-sample', name: 'PiRaiders settings 2026-10-20 1532 (sample).json', updated: '2026-10-20T15:32', sample: true }]) };
          }, 200);
        },
        backupRead: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, file;
            if (p.url) throw new Error('In the preview, pick a file from the list. In Apps Script a pasted link to a .json file or a PiRaiders workbook works too.');
            if (p.id === 'demo-sample') file = demoSampleSettings(db);
            else { var f = demoBackups.filter(function (x) { return x.id === p.id; })[0]; if (!f) throw new Error('That file isn’t in your PiRaiders Backups folder any more.'); file = JSON.parse(f.text); }
            var why = Core.settingsFileCheck(file, Core.VERSION); if (why) throw new Error(why);
            return { name: p.id === 'demo-sample' ? 'PiRaiders settings 2026-10-20 1532 (sample).json' : demoBackups.filter(function (x) { return x.id === p.id; })[0].name, file: Core.settingsUpgrade(file, null), inUse: demoInUse(db), here: Core.workbookTag('demo') };
          }, 250);
        },
        dataExport: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db), year = p.year || S['Active School Year'], now = Core.nowIn('America/Chicago');
            if (!(p.parts || []).length) throw new Error('Tick at least one part to export.');
            var tabs = Core.dataExport(db, year, p.parts, null, { private: !!p.private }), name = Core.dataFileName(S, year, now, !!p.private);
            var st = load(); setSetting(st.db, Core.LAST_EXPORT_KEY, now.slice(0, 16)); st.revision += 1; setSetting(st.db, 'Data Revision', st.revision); persist();  // 2.55.0 (1592), as Code.gs
            return Object.assign(view(p.view || year), { name: name, url: '', private: !!p.private, tabs: tabs.map(function (x) { return { tab: x.tab, rows: x.rows.length }; }),
              message: 'Preview: in Apps Script this saves a Google Sheet named “' + name + '” in ' + Core.exportFolderPath('data', year, S['PiRaiders Folder ID'] ? (S['Program Name'] || 'PiRaiders') : '') + ' with ' + tabs.map(function (x) { return x.tab + ' (' + x.rows.length + ' row' + (x.rows.length === 1 ? '' : 's') + ')'; }).join(', ') + '.',
              warning: p.private ? 'With private details ticked, that file has phones, personal emails and IDs: keep it to yourself. (The preview has none.)' : '' });
          }, 300);
        },
        rosterRead: function (p) {
          return later(function () {
            p = p || {}; var db = load().db, S = settings(db), rows, name;
            if (p.sample) { rows = demoRoster(db); name = 'District roster (sample)'; }
            else if (p.id || p.url) { var f = demoImportOpen(p); if (f.needTab) return demoAskTab(f); rows = f.grid; name = f.name; var fid = f.id, ftab = f.tab || '', flink = f.link; }
            else throw new Error('In the preview, use the sample roster. In Apps Script a pasted link works too.');
            var out = Core.rosterRows(rows, { domain: S['Hiring Student Email Domain'] || '' });
            if (!out.columns.some(function (c) { return c === 'first' || c === 'last' || c === 'name' || c === 'email'; })) throw new Error(name + ' has no name or email column in its first row.');
            return { id: fid || (p.sample ? 'sample' : ''), name: name, tab: ftab || '', link: !!flink, rows: out.rows, dropped: out.dropped, columns: out.columns };
          }, 250);
        },
        /* ---- Import data, Undo import, footage scan and the score report (2.29.0, R-15): the same Core rules as Backups.gs, on the preview's copy */
        dataPlan: function (p) {
          return later(function () {
            var f = demoOldFile(p), db = load().db, plan = Core.dataImportPlan(db, f, { now: Core.nowIn('America/Chicago') });
            return Object.assign({ name: f.name, kind: f.kind, dropped: f.dropped }, Core.dataPlanSummary(plan));
          }, 300);
        },
        dataImport: function (p) {
          return later(function () {
            p = p || {}; var f = demoOldFile(p), s = load(), db = s.db, now = Core.nowIn('America/Chicago') + ':00', picks = {};
            (p.parts || []).forEach(function (id) { picks[id] = true; });
            var plan = Core.dataImportPlan(db, f, { now: now }), res = Core.dataImportApply(db, plan, picks, { now: now, file: f.name });
            if (!res.touched.length) return Object.assign(view(p.year), { message: 'Nothing to import: everything ticked is already here.' });
            setSetting(db, Core.LAST_IMPORT_KEY, JSON.stringify(res.record));
            var n = Object.keys(res.counts).reduce(function (t, k) { return t + res.counts[k]; }, 0);
            var irow = Core.importRecordRow({ kind: 'Data', id: p.sample ? 'sample' : (p.id || 'link'), name: f.name, year: settings(db)['Active School Year'], at: now, added: n, updated: res.fills.length });  // 2.78.0 (R-98, 2018), as Backups.gs
            db.Imports = (db.Imports || []).filter(function (r) { return r['Source ID'] !== irow['Source ID']; }).concat([irow]);
            var moved = false; if (p.id && !p.sample && DEMO_IMPORTS.some(function (x) { return x.id === p.id; }) && !demoDone()[p.id]) { demoDone()[p.id] = true; moved = true; }  // R-141, as Backups.gs
            s.revision += 1; persist();
            return Object.assign(view(p.year), { fileMoved: moved, imported: res.counts, message: 'Imported ' + Core.plural(n, 'row') + (res.fills.length ? ' and filled ' + Core.plural(res.fills.length, 'blank') : '') + ' from ' + f.name + '. Undo import is in Settings › General › Backup and move.' + (moved ? ' ' + Core.importDoneText({ moved: true }) : '') });
          }, 500);
        },
        dataUndo: function (p) {
          return later(function () {
            var s = load(), db = s.db, rec = Core.lastDataImport(settings(db));
            if (!rec) throw new Error('There is no import to undo.');
            var u = Core.dataImportUndo(db, rec), n = Object.keys(u.removed).reduce(function (t, k) { return t + u.removed[k]; }, 0);
            setSetting(db, Core.LAST_IMPORT_KEY, '');
            var back = Core.importFileOf(Core.importRecordFind(db, 'Data', rec.file || '', rec.at || '')), m = demoDone(), was = !!(back && m[back]); if (was) delete m[back];  // R-141, as Backups.gs
            Core.importRecordDrop(db, 'Data', rec.file || '', rec.at || '');  // bug-check (2034), as Backups.gs
            s.revision += 1; persist();
            return Object.assign(view((p || {}).year), { message: 'Import undone: ' + Core.plural(n, 'row') + ' removed.' + (was ? ' The file is back in PiRaiders Imports.' : '') });
          }, 400);
        },
        footageScan: function () { return later(function () { return { more: false, root: 'Drop-off folder (preview)', folders: 0, matched: 0, zeros: 0, years: [], unmatched: [], unmatchedMore: 0, preview: true }; }, 400); },
        footageSave: function (p) { return later(function () { return Object.assign(view((p || {}).year), { message: 'Preview: there is no Drive here. In Apps Script this saves the file counts on the old games.' }); }, 200); },
        hirePredict: function () { return later(function () { return Core.hirePredict(load().db, { now: Core.nowIn('America/Chicago') }); }, 200); },
        /* ---- Merge into… / Delete permanently (2.30.0, R-36): the same Core rules as Backups.gs; the record stays in the preview's copy (no Drive here) */
        studentPlan: function (p) {
          return later(function () {
            p = p || {}; if (!p.del && !p.to) throw new Error('Pick the student to merge into, or Delete permanently.');
            var db = JSON.parse(JSON.stringify(load().db)), res = Core.studentChange(db, p.from, p.del ? '' : p.to, { now: Core.nowIn('America/Chicago') });
            if (res.error) throw new Error(res.error);
            return { kind: res.record.kind, from: res.record.from.name, to: res.record.to ? res.record.to.name : '', counts: res.counts, text: Core.studentChangeText(res) };
          }, 200);
        },
        studentChange: function (p) {
          return later(function () {
            p = p || {}; if (!p.del && !p.to) throw new Error('Pick the student to merge into, or Delete permanently.');
            var s = load(), db = s.db, now = Core.nowIn('America/Chicago'), res = Core.studentChange(db, p.from, p.del ? '' : p.to, { now: now });
            if (res.error) throw new Error(res.error);
            var r = res.record;
            // 2.61.1: like Code.gs (a Drive file), the full record stays off the Settings tab, so its private columns never reach the page.
            s.studentRecord = r; setSetting(db, Core.LAST_STUDENT_KEY, JSON.stringify({ at: now.slice(0, 16), kind: r.kind, from: r.from.name, to: r.to ? r.to.name : '' }));
            s.revision += 1; persist();
            return Object.assign(view(p.year), { message: (r.kind === 'merge' ? 'Merged ' + r.from.name + ' into ' + r.to.name + '.' : 'Deleted ' + r.from.name + '.') + ' Undo is in People › Roster.' });
          }, 400);
        },
        studentUndo: function (p) {
          return later(function () {
            var s = load(), db = s.db, last = Core.lastStudentChange(settings(db));
            if (!last || !s.studentRecord) throw new Error('There is no merge or delete to undo.');
            if ((db.Students || []).some(function (x) { return x['Student Key'] === s.studentRecord.from.key; })) throw new Error('Nothing was put back: the Students tab already has a row with key ' + s.studentRecord.from.key + ' (a copied row?). Remove or re-key that row, then Undo again.');
            Core.studentChangeUndo(db, s.studentRecord); s.studentRecord = null; setSetting(db, Core.LAST_STUDENT_KEY, '');
            s.revision += 1; persist();
            return Object.assign(view((p || {}).year), { message: last.kind === 'merge' ? last.from + ' is back, with their rows.' : last.from + ' is back.' });
          }, 300);
        },
        /* ---- the AV teachers' pickup email (2.58.0, R-82): the test opens here instead of being sent */
        pickupState: function () {
          return later(function () { var o = Core.pickupOptions(settings(load().db)); return { on: o.on, next: o.on ? Core.weeklyNext(Core.nowIn('America/Chicago'), o.day, o.hour) : '', last: demoPickupLast, to: ['your Google account (preview)'], preview: true, fixed: '' }; }, 60);
        },
        pickup: function (p) {
          return later(function () {
            if (!p || p.kind !== 'test') throw new Error('Unknown AV teachers’ email request.');
            var db = load().db, S = settings(db), M = Core.buildModel(db, { year: S['Active School Year'] }), plan = Core.pickupPlan(M, { test: true }), o = Core.pickupOptions(S);
            demoPickupLast = { at: Core.nowIn('America/Chicago') + ':00', kind: 'test', ok: true, message: 'Preview: shown here instead of sent.' };
            return { on: o.on, next: '', last: demoPickupLast, to: [], preview: true, plan: plan, message: 'Preview: in Apps Script this emails each school’s email to you. Here they open instead.' };
          }, 300);
        },
        /* ---- the filmer reminders (Q-103): counts only; the test opens here instead of being sent */
        indRemindState: function () {
          return later(function () { var db = load().db, S = settings(db), o = Core.indRemindOptions(S), M = Core.buildModel(db, { year: S['Active School Year'] }), plan = Core.indRemindPlan(M, {}, o);
            return { on: o.on, next: o.on ? Core.indRemindNext(Core.nowIn('America/Chicago'), o, '') : '', last: demoIndRemindLast, due: plan.length, noMail: 0, preview: true, fixed: '' }; }, 60);
        },
        indRemind: function (p) {
          return later(function () {
            if (!p || p.kind !== 'test') throw new Error('Unknown filmer reminder request.');
            var o = Core.indRemindOptions(settings(load().db));
            demoIndRemindLast = { at: Core.nowIn('America/Chicago') + ':00', kind: 'test', ok: true, message: 'Preview: shown here instead of sent.' };
            return { on: o.on, next: '', last: demoIndRemindLast, due: 0, noMail: 0, preview: true, fixed: '', message: 'Preview: in Apps Script this emails a sample to you. Here it opens instead.' };
          }, 300);
        },
        /* ---- shifts on students' calendars: nothing leaves the browser; the test opens on screen */
        shiftCalState: function () { return later(shiftCalDemo, 60); },
        shiftCal: function (p) {
          return later(function () {
            var kind = p && p.kind, said = { test: 'Preview: in Apps Script this puts a test shift on your calendar and emails you a sample. Here it opens instead.', testMove: 'Preview: the test shift would move an hour later.',
              testRemove: 'Preview: the test shift would leave your calendar.', now: 'Preview: no calendar is changed here.', clear: 'Preview: no calendar is changed here.' }[kind];
            if (!said) throw new Error('Unknown request for shifts on calendars.');
            demoShiftTest = kind === 'test' || kind === 'testMove';
            var db = load().db, out = Object.assign(shiftCalDemo(), { message: said });
            if (kind === 'test') out.sample = Core.shiftCalSample(Core.buildModel(db, { year: settings(db)['Active School Year'] }));
            return out;
          }, 300);
        },
        /* ---- availability reminder (2.10.1): counts only; the test is shown, not sent */
        reminderState: function () { return later(function () { var st = reminderState(); delete st.plan; return st; }, 60); },
        reminder: function (p) {
          return later(function () {
            if (!p || p.kind !== 'test') throw new Error('Unknown reminder request.');
            var plan = reminderState().plan;
            demoReminderLast = { at: Core.nowIn('America/Chicago') + ':00', kind: 'test', ok: true, message: 'Preview: shown here instead of sent.' };
            var st = reminderState(); delete st.plan;
            return Object.assign(st, { preview: { subject: '[Test] ' + plan.subject, text: plan.text, students: plan.students.length, skip: plan.skip }, message: 'Preview: in Apps Script this emails the test to you. Here it opens instead.' });
          }, 300);
        },
        weeklyEmail: function (p) {
          return later(function () {
            if (!p || p.kind !== 'test') throw new Error('Unknown weekly email request.');
            var db = load().db, S = settings(db), year = S['Active School Year'], M = Core.buildModel(db, { year: year });
            var mail = Core.weeklyEmail(M, { SK: Core.skills(M, {}), HM: Core.hiringModel(db, { year: year, now: M.now }), db: db, test: true });
            demoWeeklyLast = { at: Core.nowIn('America/Chicago') + ':00', kind: 'test', ok: true, subject: mail.subject, message: 'Preview: shown here instead of sent.' };
            return Object.assign(weeklyState(), { preview: { subject: mail.subject, html: mail.html }, message: 'Preview: in Apps Script this emails it to you. Here it opens instead.' });
          }, 300);
        },
        /** 2.22.0 (decision 628): Update the form's text. */
        hiringFormText: function (p) { return later(function () { var s = load(); return Object.assign(view(p && p.year), { message: 'Preview: in Apps Script this changes the application form’s intro and thank-you. Its questions don’t change.' }); }); },
        /** R-140: the flyer, made up (the preview has no Drive): the same checks and settings as Hiring.gs, pretend links. */
        hiringFlyerTemplate: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), link = String((p && p.link) || S[Core.FLYER_PICTURE] || '').trim();
            if (!Core.driveFileId(link)) throw new Error('Paste the Drive link of your flyer picture first.');
            var made = !Core.driveFileId(S[Core.FLYER_TEMPLATE]);
            setSetting(db, Core.FLYER_PICTURE, link); if (made) setSetting(db, Core.FLYER_TEMPLATE, 'demoFlyerTemplate01');
            s.revision += 1; persist();
            return Object.assign(view(p && p.year), { template: '#demo-flyer-template', made: made, message: 'Preview: in Apps Script this ' + (made ? 'makes the template in PiRaiders › Hiring.' : 'puts the new picture in the template.') });
          }, 500);
        },
        hiringFlyerMake: function (p) {
          return later(function () {
            var s = load(), db = s.db, S = settings(db), year = String((p && p.year) || S['Active School Year']), plan = Core.flyerPlan(S, db.Forms, year);
            if (!plan.ok) throw new Error(plan.why);
            if (String(p.qrFor || '') !== plan.qrUrl) throw new Error('The QR code was drawn for another link. Reload the app and try again.');
            if (String(p.qr || '').length < 100) throw new Error('The QR code didn’t come through. Try again.');
            var again = !!(plan.files && plan.files.png), now = Core.nowIn('America/Chicago') + ':00', linkText = plan.linkText || 'forms.gle/demoPiRaiders';
            setSetting(db, Core.FLYER_FILES + year, JSON.stringify({ slides: 'demoFlyerSlides01', png: 'demoFlyerPng0001', pdf: 'demoFlyerPdf0001' }));
            setSetting(db, Core.FLYER_MADE + year, now); setSetting(db, 'Hiring Flyer Link', 'https://drive.google.com/file/d/demoFlyerPdf0001/view');
            s.revision += 1; persist();
            return Object.assign(view(year), { flyer: { name: plan.name, where: plan.where, linkText: linkText, pay: plan.pay, again: again, demo: true, slides: '#demo-flyer', png: '#demo-flyer', pdf: '#demo-flyer' },
              message: 'Preview: in Apps Script this ' + (again ? 'updates' : 'makes') + ' the flyer in ' + plan.where + '.' });
          }, 900);
        },
        hiringFormAccepting: function (p) {
          return later(function () { var s = load(), db = s.db; setSetting(db, 'Hiring Form Closed At: ' + (p.year || settings(db)['Active School Year']), p.open ? '' : Core.nowIn('America/Chicago') + ':00'); s.revision += 1; persist(); return Object.assign(view(p.year), { message: p.open ? 'The application form is open again (preview).' : 'The application form is closed to new applications (preview).' }); });
        },
        /* ---- Hiring, Part 2 (2.7.0) */
        hiringAddToRoster: function (p) {
          return later(function () {
            var s = load(), db = s.db, year = p.year || settings(db)['Active School Year'], now = Core.nowIn('America/Chicago') + ':00', added = 0, linked = 0, asked = [];
            (db.Applicants || []).forEach(function (a) {
              if ((p.keys || []).indexOf(a['Applicant Key']) < 0 || !(a['School Year'] === year || Core.hiredFor(a) === year) || a.Stage !== 'Accepted' || a['Student Key']) return;  // same rules as Hiring.gs
              var email = String(a['School Email'] || '').toLowerCase(), st = (db.Students || []).filter(function (x) { return String(x['Student Email'] || '').toLowerCase() === email && email; })[0];
              if (!st) {  // 2.111.1 (B-23, 2519): as Hiring.gs: a same-name student with no school email is asked about first
                var twins = Core.rosterTwins(db.Students, a), ans = String((p.answers || {})[a['Applicant Key']] || '');
                if (twins.length && (!ans || (ans !== 'new' && !twins.some(function (t) { return t.key === ans; })))) { asked.push(a['Applicant Key']); return; }
                if (twins.length && ans !== 'new') { st = db.Students.filter(function (x) { return String(x['Student Key']) === ans; })[0]; if (email && !String(st['Student Email'] || '').trim()) st['Student Email'] = email; }
              }
              if (st) linked++;
              else { st = Core.hireStudentRow(a, { key: Core.nextKey('Students', db.Students, Core.keysHeld(db).Students), now: now, names: db.Students.filter(function (x) { return x.Status !== 'Graduated'; }).map(function (x) { return x['Scheduling Name']; }) }); st.Phone = a.Phone || ''; st['Personal Email'] = ''; st['District Student ID'] = a['District Student ID'] || ''; if (Number(st['First Season Year']) <= Number(String(settings(db)['Active School Year'] || '').slice(0, 4))) st.Status = 'Active'; db.Students.push(st); added++; }
              Object.assign(a, { 'Student Key': st['Student Key'], Stage: 'On roster', 'Stage At': now, 'Stage Reason': '', 'Updated At': now });
            });
            s.revision += 1; persist();
            return Object.assign(view(year), { added: added, linked: linked, asked: asked, message: (added ? 'Added ' + added + ' new student' + (added === 1 ? '' : 's') + ' (Incoming until the year-end rollover)' : 'Nobody added') + (linked ? '; ' + linked + ' already on the roster and linked' : '') +
              (asked.length ? '; ' + asked.length + ' hire' + (asked.length === 1 ? '' : 's') + ' left out: a student with the same name has no school email on file, so press Add to roster again and say whether it’s them' : '') + '.' });
          });
        },
        hiringPcfCheck: function (p) { return later(function () { var S = settings(load().db); return Object.assign(view(p && p.year), { found: 0, message: S['Hiring PCF Folder'] ? 'Preview: in Apps Script this looks in your PCF folder for each hire\'s PDF (and does it every hour by itself).' : 'Add the PCF folder in Settings › Hiring › Offers and new hires first.' }); }); },
        hiringNewHireCsv: function (p) {
          return later(function () {
            var db = load().db, year = (p && p.year) || settings(db)['Active School Year'], S = settings(db), camp = {};
            (db.Campuses || []).forEach(function (c) { camp[c.School] = c['Campus Name']; });
            var hireRows = (db.Applicants || []).filter(function (a) { return (p.keys || []).indexOf(a['Applicant Key']) >= 0 && (a['School Year'] === year || Core.hiredFor(a) === year) && (a.Stage === 'Accepted' || a.Stage === 'On roster'); });
            var hires = hireRows.map(function (a) {
              var refs = (db.References || []).filter(function (r) { return r['Applicant Key'] === a['Applicant Key'] && r.Status !== 'Replaced'; }).sort(function (x, y) { return x.Slot - y.Slot; }).map(function (r) { return { name: r.Name, relationship: r.Relationship, comment: r.Comment }; });
              var season = Number(String(a['Hiring For']).slice(0, 4)), grad = Number(a['Graduation Year']);
              return { key: a['Applicant Key'], first: a['First Name'], last: a['Last Name'], preferred: a['Preferred Name'], phone: a.Phone, id: a['District Student ID'], email: a['School Email'], school: a.School, campusName: camp[a.School] || a.School, gradeNext: season && grad ? 13 + season - grad : '', refs: refs };
            });
            var res = Core.newHireCsv(hires, S, { now: Core.nowIn('America/Chicago'), forYear: Core.pcfForYear(hireRows) });  // 2.75.0 bug-check: as Hiring.gs
            if (p.save === 'drive' && res.csv && res.count > 0) return { url: 'https://drive.google.com/demo-new-hires', filename: res.filename, count: res.count, problems: res.problems, setup: res.setup, folder: 'PCF folder',
              message: 'Preview: in Apps Script this saves ' + res.count + ' new hire' + (res.count === 1 ? '' : 's') + ' to your PCF folder in Drive (' + res.filename + ').' };
            return { csv: res.csv, filename: res.filename, count: res.count, problems: res.problems, setup: res.setup, message: res.setup.length ? res.setup[0] : res.count + ' new hire' + (res.count === 1 ? '' : 's') + ' ready for NewHires.ahk (sample phones and IDs in the preview)' + (res.problems.length ? '; ' + res.problems.length + ' left out' : '') + '.' };
          }, 300);
        },
        /** 2.27.0 (R-21): the same as Hours.gs, on the preview's copy. A PDF is read here with the same Core reader. */
        hoursPreview: function (p) {
          return later(function () { var got = demoHoursRows(p), s = load(); var plan = Core.hoursImportPlan(s.db, got.rows, { salt: demoSalt(), picks: (p && p.picks) || {}, fillFirst: !p || p.fillFirst !== false, now: Core.nowIn('America/Chicago') }); return Object.assign(plan.page(), { odd: got.odd }); }, 300);
        },
        hoursImport: function (p) {
          return later(function () {
            p = p || {}; var got = demoHoursRows(p), s = load(), db = s.db, now = Core.nowIn('America/Chicago'), picks = p.picks || {};
            var plan = Core.hoursImportPlan(db, got.rows, { salt: demoSalt(), picks: picks, fillFirst: p.fillFirst !== false, now: now });
            var srcId = 'SKY-' + now.replace(/\D/g, '') + ('00' + ((db.Imports || []).filter(function (r) { return r.Kind === 'Skyward'; }).length + 1)).slice(-3), undo = Core.hoursUndoRecord(db, plan, { src: srcId, at: now, year: p.year || '', notOurs: settings(db)[Core.HOURS_NOT_OURS_KEY] || '' });  // 2.78.0 (R-98, 2020), as Hours.gs; bug-check (2034): the Source ID ends in the import's number, unique after a reload. As Hours.gs
            db['Skyward Hours'] = db['Skyward Hours'] || [];
            plan.add.forEach(function (r) { db['Skyward Hours'].push(r); });
            plan.change.forEach(function (c) { Object.assign(c.before, c.after); });
            plan.writes.students.forEach(function (w) { var st = (db.Students || []).filter(function (x) { return x['Student Key'] === w.key; })[0]; if (!st) return; st['Employee Number'] = w.emp; st['Skyward Name'] = w.skyName; if (w.first && !String(st['First Name'] || '').trim()) st['First Name'] = w.first; });
            var not = Core.hoursNotOurs(settings(db)); Object.keys(picks).forEach(function (t) { if (picks[t] === 'not' && not.indexOf(t) < 0) not.push(t); }); setSetting(db, Core.HOURS_NOT_OURS_KEY, not.join(','));
            db.Imports = db.Imports || [];
            // backlog B-08: the preview never keeps the name of a file you chose (it could name a person); the sample keeps its own
            db.Imports.push({ 'Source ID': srcId, Kind: 'Skyward', Name: p.name === 'Sample report' ? p.name : 'Timesheet Weeks', 'School Year': settings(db)['Active School Year'], 'Imported At': now,
              Added: plan.add.length, Updated: plan.change.length, 'Left Out': plan.emps.filter(function (x) { return x.not || !x.student; }).length, Notes: Core.fmtDate(plan.from) + ' to ' + Core.fmtDate(plan.to) + ' · ' + plan.rows + ' weeks in the report' });
            setSetting(db, Core.HOURS_UNDO_KEY, undo.value); demoHoursUndoSecret = undo.secret;
            var msg = 'Skyward hours imported: ' + Core.plural(plan.add.length, 'new week') + ', ' + Core.plural(plan.change.length, 'changed week') + ', ' + plan.same + ' already in. Undo import is on Hours › Import.' + (plan.gone.length ? ' ' + Core.plural(plan.gone.length, 'week') + ' on file are gone from Skyward: see Checks.' : '');
            demoHoursLog(db, now, srcId, 'Import', msg, '905');  // backlog B-08: one Change Log line, as Hours.gs
            s.revision += 1; persist();
            return Object.assign(view(p.year), { message: msg, gone: plan.gone });
          }, 500);
        },
        hoursUndo: function (p) {  // 2.78.0 (R-98, 2020): as Hours.gs apiHoursUndo
          return later(function () {
            p = p || {}; var s = load(), db = s.db, rec = Core.hoursUndoable(db);
            if (!rec) throw new Error('There is no Skyward import to undo (only the last one can be, and only until another import comes after it).');
            var sec = demoHoursUndoSecret, n = Core.hoursUndoApply(db, rec, sec); demoHoursUndoSecret = null;
            var msg = 'Skyward import undone: ' + Core.plural(n.removed, 'week') + ' taken out, ' + Core.plural(n.restored, 'week') + ' back as they were' + (sec && sec.src === rec.src ? '' : ' (the students’ employee numbers were left as they are)') + '.';
            demoHoursLog(db, Core.nowIn('America/Chicago'), rec.src + '-UNDO', 'Delete', msg, '906');  // backlog B-08, as Hours.gs
            s.revision += 1; persist();
            return Object.assign(view(p.year), { message: msg });
          }, 300);
        },
        /** The preview's sample report: Skyward's layout, built from the preview's own Skyward Hours (made-up employee numbers). */
        /** R-173 part 1: as Code.gs apiYearNumbers (last year's numbers, counted from every year's rows; numbers only). */
        /** R-109 part 1: as Rollover.gs apiCopyDates (the copies' ties to last year's events; read only). */
        /** R-22 part 1: as Season.gs apiSeasonAssets: Season in review's file, carried in the preview as one string (window.SEASON_SRC) until opened. */
        seasonAssets: function () { return later(function () { if (!window.SEASON_SRC) throw new Error('Season in review’s file isn’t in this preview'); return window.SEASON_SRC; }, 150); },
        copyDates: function () { return later(function () { var db = load().db, M = Core.buildModel(db, { now: Core.nowIn('America/Chicago') }); return { ok: true, year: M.year, anchors: Core.copyAnchors(M, db) }; }, 120); },
        yearNumbers: function (p) { return later(function () { var db = load().db; return Core.chartsReply(db, String((p && p.year) || Core.settingsMap(db)['Active School Year'] || ''), demoAiLog, { now: Core.nowIn('America/Chicago') }); }, 120); },  // R-173 part 3: as Code.gs
        hoursSample: function () { return later(function () { return { text: demoSkywardText() }; }, 100); },
        hiringSetContact: function (p) {
          return later(function () {
            var s = load(), a = (s.db.Applicants || []).filter(function (x) { return x['Applicant Key'] === p.key; })[0];
            if (!a) throw new Error('No applicant ' + p.key + '.');
            if (p.phone && !Core.phoneOk(String(p.phone).trim())) throw new Error('That phone number does not look right (digits, like 972-555-0123).');
            if (p.studentId && !Core.STUDENT_ID_RE.test(String(p.studentId).trim())) throw new Error('A student ID is letters and digits only (up to 20).');
            var mail = String(p.personalEmail || '').trim().toLowerCase();
            if (mail && !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(mail)) throw new Error('That personal email does not look right.');  // 2.61.1: same as Hiring.gs
            if (p.phone) a.Phone = Core.phoneFmt(p.phone); if (p.studentId) a['District Student ID'] = String(p.studentId).trim(); if (mail) a['Personal Email'] = mail;  // kept for this visit only (see persist)
            var st = a['Student Key'] ? (s.db.Students || []).filter(function (x) { return x['Student Key'] === a['Student Key']; })[0] : null;
            if (st) { if (p.phone) st.Phone = a.Phone; if (p.studentId) st['District Student ID'] = a['District Student ID']; if (mail) st['Personal Email'] = mail; }  // 2.61.1: same as Hiring.gs: on the roster already, both in step
            s.revision += 1; persist();
            return Object.assign(view(p.year), { message: 'Saved (preview: kept for this visit only).' });
          });
        },
        fieldTrips: function (p) {
          return later(function () {
            var s = load(), work = copy(s.db), year = p.year || settings(work)['Active School Year'];
            var now = Core.nowIn('America/Chicago') + ':00', kind = p.kind === 'roster' ? 'roster' : 'batch', mark = kind === 'batch' && p.mark !== false;
            var res = Core.fieldTripExport(work, Core.buildModel(work, { year: year }), p.keys || [], { now: now, mark: mark, kind: kind });
            var out = { csv: res.csv, filename: res.filename, count: res.count, message: kind === 'roster' ? 'Roster ready (sample IDs in the preview).' : res.count + ' request' + (res.count === 1 ? '' : 's') + ' ready for FieldTrips.ahk (sample IDs in the preview).' };
            if (res.changes.length) {
              var ap = Core.applyChanges(work, res.changes, { now: now, user: 'you (demo)', year: year, ignore: HIDDEN });
              if (ap.conflicts.length) throw new Error(ap.conflicts[0].message);
              work['Change Log'] = (work['Change Log'] || []).concat(ap.log);
              s.revision += 1; setSetting(work, 'Data Revision', s.revision); s.db = work; persist();
              Object.assign(out, view(year));
            }
            return out;
          }, 300);
        }
      };
    }
  };
})();
