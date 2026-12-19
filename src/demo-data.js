// Fictional practice data, created from the table names in schema.json.
window.DEMO_DB_VERSION = 'sample-season-2';
window.DEMO_DB = (function () {
  const db = Object.fromEntries(["Settings","School Years","Students","Skills","Skill Rules","Roles","Event Types","Crew Templates","Events","Shifts","Assignments","Attendance","Skyward Hours","Work Log","Availability","Availability Overrides","Availability Reviews","Self Reports","Forms","Form Map","Publications","Messages","Notice States","Applicants","Hiring Scores","Hiring Criteria","References","Interview Slots","Room Holds","Hiring Contacts","Hiring Checklist","Field Trips","Venues","Schedule Links","Contacts","Sponsors","Boards","Board Buttons","Schools","Scratch Pad","Training Sessions","Training Items","Imports","Signups","Equipment","Inventory","Item Log","Repairs","Campuses","Bell Schedule","Prep Tasks","Event Files","Task Templates","To-do Tasks","To-do Log","Change Log","AI Log","Engine Reports","Lists","Drop-offs","Skill Changes","Season Awards","Hype Videos"].map(name => [name, []]));
  const year = '2026-2027';
  db.Settings = [
    { Setting: 'Active School Year', Value: year },
    { Setting: 'Time Zone', Value: 'America/Chicago' },
    { Setting: 'Data Revision', Value: '1' },
    { Setting: 'Schema Version', Value: '2.272.0' }
  ];
  db['School Years'] = [{ 'School Year': year, 'Season Start Year': 2026, 'First Day': '2026-08-10', 'Last Day': '2027-05-28', Status: 'Active' }];
  // All names and activities are invented here. No input file or network is used.
  const names = [
    'Aster Brightfern', 'Bryn Cloudbay', 'Cleo Goldfinch', 'Dax Moonwood',
    'Ellis Rainleaf', 'Fern Meadowsong', 'Gale Sunvale', 'Hana Winterbrook',
    'Indy Cloverfield', 'Juno Silverpine', 'Kit Amberhill', 'Lena Mistvale',
    'Milo Northlight', 'Nico Bluewater', 'Ola Hazelbrook', 'Pax Copperfield',
    'Quinn Redfern', 'Remy Fairwind', 'Sage Pineglow', 'Tali Snowcrest',
    'Uma Daystar', 'Vale Foxgrove', 'Wren Starling', 'Zuri Lakebloom'
  ];
  db.Students = names.map((name, i) => ({
    'Student Key': 'DEMO' + (i + 1), 'First Name': name.split(' ')[0], 'Last Name': name.split(' ')[1],
    'Scheduling Name': name, School: i % 2 ? 'East' : 'High', 'Graduation Year': 2027 + Math.floor(i / 6),
    'First Season Year': 2023 + Math.floor(i / 6), Status: 'Active', 'Doubles OK': i % 3 === 0
  }));
  db.Roles = [['CAM','Camera'], ['DIR','Director'], ['AUD','Audio'], ['GFX','Graphics'],
    ['RPL','Replay'], ['PRO','Producer']].map(([key, name], i) => ({
      'Role Key': key, 'Role Name': name, 'Short Name': key, 'Role Group': name,
      'Display Order': i + 1, 'Fill Order': i + 1, Active: true
    }));
  db.Students.forEach((student, i) => {
    for (const offset of [0, 1]) db.Skills.push({
      'Student Key': student['Student Key'], 'Role Group': db.Roles[(i + offset) % 6]['Role Group'],
      Level: offset ? 'Novice' : i < 12 ? 'Advanced' : 'Intermediate'
    });
  });
  db['Event Types'] = [{ 'Event Type': 'Practice', 'Staffing Mode': 'Crew', 'Default Timing': 'Event' }];
  db['Crew Templates'] = db.Roles.map(r => ({ 'Event Type': 'Practice', 'Role Key': r['Role Key'], Included: true }));
  const sessions = [
    ['09-18', 'Studio practice', 'Studio A', 0, 0],
    ['09-04', 'Camera workshop', 'North gym', 0, 6],
    ['09-11', 'Halftime rehearsal', 'East field', 6, 6],
    ['09-21', 'Volleyball scrimmage', 'North gym', 12, 3],
    ['09-25', 'Friday football preview', 'East field', 18, 6],
    ['10-02', 'Fall showcase', 'Studio B', 0, 0]
  ];
  sessions.forEach(([day, name, venue, start, count], i) => {
    const event = 'SAMPLE' + (i + 1), shift = 'SHIFT' + (i + 1);
    db.Events.push({ 'Event Key': event, 'School Year': year, 'Event Date': '2026-' + day,
      'Event Name': name, 'Event Type': 'Practice', Venue: venue, 'Event Start': '17:00', 'Event End': '18:00' });
    db.Shifts.push({ 'Shift Key': shift, 'Event Key': event, 'Shift Name': 'Broadcast', Timing: 'Event' });
    db.Students.forEach((s, j) => {
      const ref = { 'Shift Key': shift, 'School Year': year, 'Student Key': s['Student Key'] };
      const assigned = j >= start && j < start + count;
      if (assigned || (i !== 0 && (j + i) % 5 !== 0))
        db.Availability.push({ ...ref, Answer: assigned || (i+j) % 3 ? 'Available' : 'Not Available', 'Response At': '2026-09-01T12:00' });
      if (!assigned) return;
      db.Assignments.push({ ...ref, 'Assignment Key': 'DEMO-A' + (db.Assignments.length + 1),
        'Role Key': db.Roles[j - start]['Role Key'], Status: 'Scheduled' });
      if (day < '09-17') db.Attendance.push({ ...ref, Status: 'Present', 'Hours Credited': 1,
        'Recorded At': '2026-' + day + 'T18:00' });
    });
  });
  return db;
}());
