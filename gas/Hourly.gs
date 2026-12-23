/**
 * The hourly runs: which jobs, in what order, and what happens when there isn't time for all of them.
 *
 * Google stops a run at 6 minutes, and several jobs may use two minutes each on a big Drive folder. Run straight through, one slow job
 * near the top kept the ones below it (updates, the monthly backup, the email alerts) from ever running. So:
 *   - no job starts after HOURLY_START_MS; the next run starts with the first one that was left;
 *   - each job is noted before it starts, so a run Google stopped part-way goes on after the job it was in, which then goes last;
 *   - a job that throws is logged and the rest carry on.
 * The note is one script property for each list: { next: job to start with, on: job running now }. No note = from the top.
 */
var HOURLY_START_MS = 210000;  // 3.5 minutes: a job that takes its two-minute budget still ends inside Google's 6

/** triggerSync_'s jobs, [name, words for the log, job]. A job gets the time this run started. New ones go above 'alerts', which lists what the others found. */
var HOURLY_JOBS = [
  ['forms', 'Hourly sync', function () { var r = apiSyncForms(''); if (r.failed) console.warn('Hourly sync: ' + r.message); }],
  ['calendar', 'Calendar links', function () { calendarAutoCheck_(); }],  // once a week (Settings › Independent)
  ['district', 'District calendar', function () { districtAutoCheck_(); }],
  ['signups', 'Sign-up sheet', function () { signupAutoSync_(); }],
  ['equipment', 'Equipment form', function () { equipAutoSync_(); }],
  ['drops', 'Drop-offs', function () { dropAutoLook_(); }],
  ['dropshare', 'Drop Off sharing', function () { dropShareAuto_(); }],  // once a day, only the Drop Off the app made
  ['highlights', 'Highlights', function () { highlightAutoLook_(); }],
  ['reports', 'Report form', function () { invReportAutoSync_(); }],
  ['hypeform', 'Hype coach form', function () { hypeFormAutoSync_(); }],
  ['hypedrop', 'Tang Drop Off', function () { hypeDropAuto_(); }],
  ['crewcheck', 'Crew form check', function () { crewCheckAuto_(); }],  // once a day
  ['shortcuts', 'Imported shortcuts', function () { mediaImportSwap_(); }],  // once a day, a finished game's shortcut becomes a copy
  ['nextgame', 'Next game', function (started) { nextGameAuto_(started); }],  // each morning, and the hour an event ends
  ['rosemail', 'Run of show email', function () { rosPrintEmailRun_(); }],  // game day, from 6 AM, once per version
  ['updates', 'Updates', function () { autoUpdateHourly_(); }],  // while the app isn't in use
  ['checkin', 'Check-in summary', function () { checkinAuto_(); }],
  ['logos', 'Logo finder', function () { logoFindAuto_(); }],  // once a night
  ['backup', 'Monthly backup', function () { monthlyBackupAuto_(); }],  // the 1st of each month, 1 to 5 AM
  ['alerts', 'Email alerts', function () { alertsRun_(); }],
  ['pickup', 'AV teachers’ email', function () { pickupHourly_(); }]
];
/** hiringTick_'s jobs: read the forms, tomorrow's reminders (from the reminder hour on), then the rest. */
var HIRING_JOBS = [
  ['sync', 'Hiring sync', function () { apiHiringSync(''); }],
  ['reminders', 'Hiring reminders', function () { hiringReminders_(''); }],
  ['close', 'Application form close', function () { hiringAutoClose_(''); }],
  ['choices', 'Interview form refresh', function () { var db = dbReadAll_(); hiringRefreshChoices_(db, Core.settingsMap(db)['Active School Year']); }],  // slots pass the booking cut-off as time goes by
  ['pcf', 'PCF folder', function () { hiringCheckPcf_(''); }],  // "PCF filed" ticks itself
  ['calendar', 'Calendar links', function () { calendarAutoCheck_(); }],  // whichever hourly run comes first
  ['district', 'District calendar', function () { districtAutoCheck_(); }]
];

function hourlyNote_(key) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(key) || 'null') || {}; } catch (e) { return {}; } }
/** Never throws: without its note a run is only less careful. */
function hourlySetNote_(key, o) {
  try { var p = PropertiesService.getScriptProperties(); if (o) p.setProperty(key, JSON.stringify(o)); else p.deleteProperty(key); }
  catch (e) { console.warn('Hourly run: ' + e.message); }
}
/** Where to start: the job left last time, or the one after the job a stopped run was in. A name no longer on the list = the top. */
function hourlyFrom_(jobs, note) {
  var at = function (name) { for (var i = 0; i < jobs.length; i++) if (jobs[i][0] === name) return i; return -1; };
  if (note.on) return (at(note.on) + 1) % jobs.length;
  return Math.max(0, at(note.next));
}
/** Runs one list. started: when this execution began (ms). Returns { ran: [names], left: how many wait for the next run }. */
function hourlyRun_(key, jobs, started) {
  var note = hourlyNote_(key), from = hourlyFrom_(jobs, note), ran = [];
  if (note.on) console.warn('Hourly run: the last one was stopped during ' + note.on + '. This one starts after it.');
  for (var i = 0; i < jobs.length; i++) {
    var job = jobs[(from + i) % jobs.length];
    // the first job always runs, so a slow start never leaves every hour with nothing done
    if (i && Date.now() - started > HOURLY_START_MS) {
      hourlySetNote_(key, { next: job[0] });
      console.warn('Hourly run: out of time before ' + job[0] + '; the next run starts there.');
      return { ran: ran, left: jobs.length - i };
    }
    hourlySetNote_(key, { on: job[0] });
    try { job[2](started); } catch (e) { console.warn(job[1] + ': ' + Core.noAddresses(String((e && e.message) || e))); }
    ran.push(job[0]);
  }
  hourlySetNote_(key, null);
  return { ran: ran, left: 0 };
}
