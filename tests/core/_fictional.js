/* A made-up school year for the recovered core tests. Every school, venue, date and person here is invented. */
'use strict';
const type = (name, o) => Object.assign({ 'Event Type': name, 'Staffing Mode': 'Roles', 'Default Timing': 'Event times', 'Work Before (min)': 150, 'Work After (min)': 30,
  'Broadcast Lead (min)': 15, 'Broadcast Tail (min)': 15, 'Broadcast Fixed End': '', 'Broadcast By Default': true, 'Availability Form': 'Auto', 'Low Stakes': 'No',
  'Backups Wanted': '', 'Usual Start': '', 'Usual Length (min)': '', Notes: '', 'Has Opponent': false }, o || {});
const TYPES = [
  type('Football', { 'Default Timing': 'Standard', 'Broadcast Lead (min)': 60, 'Broadcast Fixed End': '23:45', 'Availability Form': 'Games', 'Has Opponent': true }),
  type('General Sport'), type('Awards', { 'Availability Form': 'Extra Dates' }),
  type('Training', { 'Staffing Mode': 'Everyone', 'Work Before (min)': 0, 'Work After (min)': 0, 'Broadcast By Default': false, 'Availability Form': 'Extra Dates' }),
  type('Other'), type('Scrimmage', { 'Staffing Mode': 'Everyone', 'Default Timing': 'Standard', 'Broadcast Lead (min)': 60, 'Availability Form': 'Games' })];
const event = (n, date, name, t, o) => Object.assign({ 'Event Key': 'EV' + String(n).padStart(4, '0'), 'School Year': '2026-2027', 'Event Date': date, 'Event Name': name,
  'Event Type': t, 'Home School': '', 'Away School': '', Venue: 'Example Hall', 'Event Start': '19:00', 'Event End': '22:30', 'Broadcast Needed': true,
  'Broadcast Channel': '', 'Broadcast Start Override': '', 'Broadcast End Override': '', 'Broadcast Description': '', Cancelled: false, Tentative: false, Notes: '',
  'Created At': '2026-07-01T09:00', 'Updated At': '2026-07-01T09:00', 'Checks Hidden': '' }, o || {});
const game = (n, date, away) => event(n, date, 'North Example vs ' + away, 'Football', { 'Home School': 'North Example', 'Away School': away, Venue: 'Example Stadium' });

module.exports = function fictional(seed) {
  const db = JSON.parse(JSON.stringify(seed));
  db['Event Types'] = TYPES.map(t => Object.assign({}, t));
  db.Events = [event(1, '2026-08-11', 'Camera training', 'Training', { 'Event Start': '08:00', 'Event End': '13:00' }), game(3, '2026-08-21', 'Prairie Sample'),
    game(4, '2026-08-28', 'Riverbend Sample'), event(9, '2026-09-23', 'Fall awards', 'Awards', { 'Event Start': '17:45', 'Event End': '21:00' }),
    event(13, '2026-10-01', 'Open house', 'Other', { Cancelled: true }), game(14, '2026-10-09', 'Hilltop Sample'), game(15, '2026-10-16', 'Mesa Sample'),
    event(17, '2026-10-28', 'Cross country meet', 'General Sport', { 'Event Start': '08:00', 'Event End': '15:00' })];
  ['Shifts', 'Assignments', 'Attendance'].forEach(k => { db[k] = []; });
  db.Venues = ['Example Hall', 'Example Stadium', 'Test Stadium', 'Practice Field'].map(v => ({ Venue: v }));
  return db;
};
