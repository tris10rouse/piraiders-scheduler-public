'use strict';
// One made-up night: a home football game on 2026-10-09 with a crew of six (one seat open), a run of show, two board files, gear and last game's note.
const YEAR = '2026-2027';
function gameNight(demo) {
  const db = JSON.parse(JSON.stringify(demo)), add = (t, ...rows) => { db[t] = (db[t] || []).concat(rows); };
  add('Event Types', { 'Event Type': 'Football', 'Staffing Mode': 'Roles', 'Has Opponent': true, 'Default Timing': 'Standard', 'Work Before (min)': 150, 'Work After (min)': 0, 'Default Duration (min)': 180 });
  const ROLES = ['PRO', 'DIR', 'CAM', 'AUD', 'GFX', 'RPL'];
  add('Crew Templates', ...ROLES.map(r => ({ 'Event Type': 'Football', 'Role Key': r, Included: true })));
  const game = (key, date, away) => ({ 'Event Key': key, 'School Year': YEAR, 'Event Date': date, 'Event Name': 'North Example vs ' + away, 'Event Type': 'Football', Venue: 'Example Stadium', 'Home School': 'North Example', 'Away School': away, 'Event Start': '19:00', 'Event End': '22:00' });
  add('Events', game('GAME0', '2026-10-02', 'Prairie Sample'), game('GAME1', '2026-10-09', 'Hilltop Sample'));
  add('Shifts', ...['0', '1'].map(n => ({ 'Shift Key': 'GS' + n, 'Event Key': 'GAME' + n, 'Shift Name': 'Broadcast' })));
  ROLES.slice(0, 5).forEach((r, i) => add('Assignments', { 'Assignment Key': 'GA' + i, 'School Year': YEAR, 'Shift Key': 'GS1', 'Role Key': r, 'Student Key': 'DEMO' + (i + 1), Status: 'Scheduled' }));
  add('Availability', { 'Shift Key': 'GS1', 'School Year': YEAR, 'Student Key': 'DEMO3', Answer: 'Not Available', 'Response At': '2026-10-08T12:00' },
    { 'Shift Key': 'GS1', 'School Year': YEAR, 'Student Key': 'DEMO9', Answer: 'Available', 'Response At': '2026-10-08T12:00' });
  const cue = (section, time, clock, seg, display) => ({ section, time, clock, seg, display });
  add('Event Files', { 'File Key': 'GF-RD', 'School Year': YEAR, 'Event Key': 'GAME1', Kind: 'Rundown', Name: 'Rundown v1', Version: 1, Data: JSON.stringify({ info: 'made up', problems: [], rows: [
    cue('Pregame', '6:30 PM', '30:00', 'Sponsor loop', 'Slideshow'), cue('Pregame', '6:52 PM', '08:00', 'National anthem', 'Live camera'), cue('First half', '', '', 'Kickoff', 'Live camera'),
    cue('First half', '', '1Q 0:00', 'End of first quarter', 'Sponsor card'), cue('Halftime', '', '', 'Band show', 'Live camera')] }) },
  ...['Welcome graphic', 'Starting lineup'].map((n, i) => ({ 'File Key': 'GF-B' + i, 'School Year': YEAR, 'Event Key': 'GAME1', Kind: 'Board', Name: n + '.png', Button: n, 'Drive ID': 'fake-' + i })));
  add('Boards', { 'Board Key': 'GB1', Name: 'Example board', Kind: 'Board', Venue: 'Example Stadium', Active: true });
  add('Inventory', ...['Camera kit A', 'Headset case'].map((Name, i) => ({ 'Item Key': 'GI' + i, Name, Type: 'Camera', Use: 'Crew', Status: 'In service', Tag: 'T' + i })));
  add('Scratch Pad', { 'Note Key': 'GN0', Text: 'Bring the long headset cable for the end zone camera.', Tags: 'next-time', 'Event Key': 'GAME0', 'School Year': YEAR, 'Created At': '2026-10-02T22:30' });
  return db;
}
module.exports = { gameNight };
