/**
 * PiRaiders Forms 2.53.0 (R-79: the check-in never adds an assistant seat, checkinGroups_). 2.52.1 (his note: a shift that is over moves to a hidden last page, crewHidePast_, decision 1551). 2.49.1 (bug-check: an empty month page goes, crewRepair_; a new Crew form is recorded before the last read). 2.49.0 (his Nov 2 screenshot: the Crew form's questions and month pages move by index, formMoveTo_; Google's moveItem refused a MultipleChoiceItem)
 * 2.33.0 (R-42: Check the Crew form — crewFacts_, apiCrewCheck with Fix, apiCrewTrash, the daily check; a new Crew form is recorded before its questions)
 * 2.31.0 (R-23: the Crew form, a page per month and the check-in last; Testing; past shifts optional) — availability forms and the skills check-in, without spreadsheet formulas.
 * Answers are read straight from Google Forms (FormApp), matched to students by their school
 * email, and stored one row per student and shift in the Availability tab.
 * Existing forms and their question IDs from v1 keep working: the Form Map links each
 * question to a Shift Key, exactly as before.
 */

var FORM_CHOICES = ['Available', 'Not Available'];
var FORM_BOTH = 'Available for both shifts (a double)';  // offered when an event has two or more shifts that day
var CHECKIN_GROUP = 'Skills Check-in';
var CHECKIN_TITLES = { comfort: 'How comfortable are you running each position on your own?', interest: 'Which positions do you want more of?',
  doubles: 'Would you work a double (two shifts in one day, like both WMI shifts, 8 AM–11 PM)?', notes: 'Anything else? Positions you want to shadow, days that are hard, etc.' };
var CHECKIN_DOUBLES = { 'Yes, happy to': 'Yes', 'Ask me first': 'Ask', 'No': 'No' };

/** Read new and edited responses into Availability. Incremental, with a full pass once a day.
 * The slow part (reading Google Forms) runs without the lock, so saves from the app are never
 * blocked by a sync; only the short merge-and-write step takes the lock. */
function apiSyncForms(year) {
  var started = Date.now(), base = dbRead_(['Settings', 'Students', 'Forms', 'Form Map', 'School Years']), S = Core.settingsMap(base);
  year = year || S['Active School Year'];
  // 2.19.1 (QA): a closed school year is read-only: its forms aren't read again (the save would be refused anyway).
  if ((base['School Years'] || []).some(function (y) { return String(y['School Year']) === String(year) && String(y.Status) === 'Closed'; })) return Object.assign(viewFor_(dbReadAll_(), year), { updated: 0, message: year + ' is closed, so its forms are not read.' });
  // The hiring forms (2.5) are read by Hiring.gs, never as availability.
  var forms = (base.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form ID'] && f.State !== 'Closed' && !Core.isHiringForm(f['Form Group']); });
  if (!forms.length) return Object.assign(viewFor_(dbReadAll_(), year), { updated: 0, message: 'No forms for ' + year + ' yet. Build them from Availability › Forms.' });
  var tz = dbSs_().getSpreadsheetTimeZone(), props = PropertiesService.getScriptProperties();
  var byEmail = {}; (base.Students || []).forEach(function (s) { var e = String(s['Student Email'] || '').toLowerCase().trim(); if (e) byEmail[e] = s['Student Key']; });
  // An answer from an email not on the roster is left out. Once that email is added (or any changes), every answer is read again, not only the new ones.
  var rosterSig = Core.hashText(Object.keys(byEmail).sort().join('\n')), rosterNew = props.getProperty('PR_FORMS_ROSTER') !== rosterSig;
  var qmap = {}; (base['Form Map'] || []).forEach(function (q) { qmap[q['Form ID'] + '|' + q['Question ID']] = q['Shift Key']; });
  var answers = [], reports = [], responses = 0, unknown = {}, fullDone = [], failed = [], okIds = {};
  forms.forEach(function (f) {
    var id = f['Form ID'];
    // One broken or deleted form must not stop the others from syncing.
    try {
      var form = FormApp.openById(id);
      if (f['Form Group'] === CHECKIN_GROUP) { responses += checkinRead_(form, byEmail, tz, reports, unknown); fullDone.push(id); okIds[id] = 1; props.deleteProperty('PR_FAILED_' + id); return; }  // bug-check: cleared here too
      if (f['Form Group'] === Core.CREW_GROUP) checkinRead_(form, byEmail, tz, reports, unknown);  // 2.31.0: its last page is the check-in
      try { formsPastOptional_(form, id, base, Core.nowIn(tz)); } catch (e) { /* next time */ }  // 2.31.0 (933, 948): within the hour, not only on a build
      if (f['Form Group'] === Core.CREW_GROUP) { try { crewHidePast_(form, id, base, Core.nowIn(tz)); } catch (e) { /* next time */ } }  // 2.52.1 (1551): off the pages students see, within the hour
      var lastMs = Number(props.getProperty('PR_LASTSYNC_' + id) || 0), lastFull = Number(props.getProperty('PR_FULLSYNC_' + id) || 0);
      var full = !lastMs || rosterNew || started - lastFull > 24 * 3600 * 1000;
      // Incremental reads start 15 minutes before the last sync (real time, so DST changes cannot open a gap).
      var list = full ? form.getResponses() : form.getResponses(new Date(lastMs - 15 * 60000));
      // B-03 (backlog): counted even when the read stops part-way, so "responses read" matches the answers kept.
      try { formReadResponses_(list, id, f['Form Group'], byEmail, qmap, tz, answers, unknown); } finally { responses += list.length; }
      if (full) fullDone.push(id);
      okIds[id] = 1;
      props.deleteProperty('PR_FAILED_' + id);
    } catch (e) {
      failed.push(f['Form Group'] + ' (' + String(e && e.message || e).slice(0, 80) + ')');
      // B-03 (backlog): when it failed. Opening the app tries again after 10 minutes, not on every load, and Settings shows "Can't be opened".
      props.setProperty('PR_FAILED_' + id, String(started));
    }
  });
  var lock = dbLock_(), db, updated = 0;
  try {
    db = dbReadAll_();
    var now = dbNow_(), avail = {};
    (db.Availability || []).forEach(function (a) { avail[a['Student Key'] + '|' + a['Shift Key']] = a; });
    answers.forEach(function (x) {
      var k = x.stu + '|' + x.shift, cur = avail[k];
      if (cur && String(cur['Response At']) > x.at) return;
      if (cur && cur.Answer === x.ans && !!cur.Double === x.both && cur['Response At'] === x.at) return;
      var row = { 'Student Key': x.stu, 'Shift Key': x.shift, 'School Year': year, Answer: x.ans, Double: x.both, 'Source Form': x.group, 'Response At': x.at, Email: x.email, 'Synced At': now };
      if (cur) Object.assign(cur, row); else { db.Availability.push(row); avail[k] = row; }
      updated++;
    });
    var selfUpdated = checkinMerge_(db, reports, year, now);
    if (updated || selfUpdated) {
      (db.Forms || []).forEach(function (f) { if (okIds[f['Form ID']]) f['Last Synced At'] = now; });
      dbBumpRevision_(db);
      dbWrite_(db, ['Availability', 'Forms', 'Settings'].concat(selfUpdated ? ['Self Reports', 'Students'] : []));  // nothing new = no write, so no hourly entries in version history
      updated += selfUpdated;
    }
  } finally { lock.releaseLock(); }
  // A form that could not be read keeps its old sync time, so its answers are picked up next time.
  forms.forEach(function (f) { if (okIds[f['Form ID']]) props.setProperty('PR_LASTSYNC_' + f['Form ID'], String(started)); });
  if (rosterNew && !failed.length) props.setProperty('PR_FORMS_ROSTER', rosterSig);
  fullDone.forEach(function (id) { props.setProperty('PR_FULLSYNC_' + id, String(started)); });
  var miss = Object.keys(unknown).map(maskEmail_);
  return Object.assign(viewFor_(db, year), { updated: updated, failed: failed.length,
    message: (failed.length === forms.length ? 'No answers could be read.' : (updated ? updated + ' answer' + (updated === 1 ? '' : 's') + ' updated' : 'Answers are up to date') + ' (' + responses + ' responses read).') +
      (failed.length ? ' Could not read: ' + failed.join('; ') + '. Check that the form still exists and that you can open it. If you deleted it on purpose, set its State to Closed in the Forms tab.' : '') +
      (miss.length ? ' Answers from ' + miss.length + ' email' + (miss.length === 1 ? '' : 's') + ' not on the roster: ' + miss.slice(0, 5).join(', ') + (miss.length > 5 ? '…' : '') + '. Add their school email in People › Roster.' : '') });
}
/** Turn availability responses into plain answer rows (one per student and shift). */
function formReadResponses_(list, id, group, byEmail, qmap, tz, answers, unknown) {
  list.forEach(function (r) {
    var email = String(r.getRespondentEmail() || '').toLowerCase().trim(), stu = byEmail[email];
    if (!stu) { if (email) unknown[email] = 1; return; }
    var at = Utilities.formatDate(r.getTimestamp(), tz, "yyyy-MM-dd'T'HH:mm:ss");
    r.getItemResponses().forEach(function (ir) {
      var shift = qmap[id + '|' + ir.getItem().getId()]; if (!shift) return;
      var raw = String(ir.getResponse() || ''), both = /both shifts/i.test(raw);
      var ans = both ? 'Available' : raw; if (FORM_CHOICES.indexOf(ans) < 0) return;
      answers.push({ stu: stu, shift: shift, ans: ans, both: both, at: at, email: email, group: group });
    });
  });
}
/** "ab•••@school.org": enough to recognise who it is without showing the whole address. */
function maskEmail_(e) { var p = String(e).split('@'); return (p[0] || '').slice(0, 2) + '\u2022\u2022\u2022@' + (p[1] || ''); }

/** Only one form build at a time. Two at once (the menu and the app, say) could each create the
 * same form. The marker expires after 6 minutes, Apps Script's longest run, so a crash cannot leave it stuck. */
function formsBuildBegin_() {
  var lock = dbLock_();
  try {
    var p = PropertiesService.getScriptProperties(), at = Number(p.getProperty('PR_BUILDING') || 0);
    if (at && Date.now() - at < 6 * 60000) throw new Error('Forms are already being built or updated. Try again in a few minutes (if a run was stopped part-way, this clears itself within 6 minutes).');
    p.setProperty('PR_BUILDING', String(Date.now()));
  } finally { lock.releaseLock(); }
}
/** Move a form we just created (and could not finish or record) to the Drive trash. */
function trashForm_(form) { try { DriveApp.getFileById(form.getId()).setTrashed(true); } catch (e) { console.error('Could not trash form ' + form.getId() + ': ' + e.message); } }
function formsBuildEnd_() { try { PropertiesService.getScriptProperties().deleteProperty('PR_BUILDING'); } catch (e) { /* expires on its own */ } }

/** Create this year's two forms if needed, add questions for new shifts, and retitle changed ones.
 * Google Forms work happens outside the lock and inside a time budget; whatever was created is
 * recorded in the Form Map even if something fails part-way, so running it again never duplicates
 * a question. */
function apiBuildForms(year, opts) {
  formsBuildBegin_();
  try { return buildForms_(year, opts); } finally { formsBuildEnd_(); }
}
/** opts (2.8.0, Setup › Google Forms and Drive): groups = only these ('Games', 'Extra Dates'); empty = create the form even
 * before it has a shift (so its link can go in the welcome email). An existing form only ever gets new questions. */
/** 2.16.0 (decision 490): a student form takes only your school's accounts: students sign in, and the form keeps the verified
 * school email. Applied to new forms and to existing ones when they're built again; answers already in stay. */
function formSchoolOnly_(form) {
  try { if (FormApp.EmailCollectionType && form.setEmailCollectionType) form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { /* older forms: collect email already uses the sign-in */ }
  try { form.setRequireLogin(true); } catch (e) { /* not a Workspace domain form */ }
  return form;
}
/** 2.32.0 bug-check: a closed school year is read-only, so no form is made for it (the same rule as Sync answers). */
function yearOpenForForms_(db, year) {
  if ((db['School Years'] || []).some(function (y) { return String(y['School Year']) === String(year) && String(y.Status) === 'Closed'; })) throw new Error(year + ' is closed, so no forms are made for it.');
}
function buildForms_(year, opts) {
  opts = opts || {};
  var started = Date.now(), BUDGET = 4.5 * 60 * 1000, failure = null;
  var db0 = dbReadAll_(), S = Core.settingsMap(db0), now = dbNow_(), ss = dbSs_();
  year = year || S['Active School Year'];
  yearOpenForForms_(db0, year);
  var M = Core.buildModel(db0, { year: year, now: now.slice(0, 16) });  // 2.31.0: the Sheet's clock, like the rest of the server
  // 2.31.0 (R-23): the Crew form is the default; the Games and Extra Dates forms are built only when asked for by name.
  var groups = opts.groups && opts.groups.length ? opts.groups : [Core.CREW_GROUP];
  var name = S['Program Name'] || 'PiRaiders', added = 0, retitled = 0, created = 0, outOfTime = false;
  var newForms = [], newQuestions = [], retitles = [], closes = [], st = { optional: 0, closed: 0, testing: false };
  try {
    if (groups.indexOf(Core.CREW_GROUP) >= 0) {
      var cr = crewBuild_({ year: year, db: db0, M: M, S: S, ss: ss, now: now, name: name, started: started, budget: BUDGET, empty: !!opts.empty,
        newForms: newForms, newQuestions: newQuestions, retitles: retitles, closes: closes, st: st });
      added += cr.added; retitled += cr.retitled; created += cr.created; outOfTime = outOfTime || cr.outOfTime; st.renamed = cr.renamed || 0;
    }
    ['Games', 'Extra Dates'].forEach(function (group) {
      if (outOfTime || groups.indexOf(group) < 0) return;
      var shifts = M.activeShifts.filter(function (s) { return s.form === group && !s.event.tentative && s.end > M.now; });
      var rec = (db0.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form Group'] === group; })[0];
      if (!rec && !shifts.length && !opts.empty) return;
      var form;
      if (!rec) {
        var title = name + ' ' + year + ' ' + group + ' availability';
        try { form = FormApp.create(title, true); } catch (e) { form = FormApp.create(title); }
        try {
          form.setCollectEmail(true).setLimitOneResponsePerUser(true).setAllowResponseEdits(true).setShowLinkToRespondAgain(false)
            .setDescription('Use your school Google account. Answer every shift. Come back and edit your answers whenever your plans change.')
            .setConfirmationMessage('Thanks! You can come back and edit your answers any time.');
        } catch (e) { trashForm_(form); throw e; }  // a half-set-up form would otherwise be orphaned, and the retry would make another
        try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
        formSchoolOnly_(form);
        try { form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId()); } catch (e) { /* the response tab is a backup only */ }
        rec = { 'School Year': year, 'Form Group': group, 'Form ID': form.getId(), 'Edit URL': form.getEditUrl(), 'Responder URL': form.getPublishedUrl(), State: 'Linked', 'Last Synced At': '', 'Workbook ID': ss.getId() };
        newForms.push(rec); created++;
        drivePlace_(form.getId(), year, S, { kind: 'form', group: group });  // Q-052: by its group (Scheduling or Hiring)
      } else { form = FormApp.openById(rec['Form ID']); formSchoolOnly_(form); }
      shifts.forEach(function (s) {
        if (outOfTime || Date.now() - started > BUDGET) { outOfTime = true; return; }
        var title = Core.fmtDate(s.date, { year: true }) + ' | ' + s.label + ' | Work: ' + Core.fmtRange(s.start, s.end);
        var q = (db0['Form Map'] || []).filter(function (x) { return x['Shift Key'] === s.key && x['Form ID'] === rec['Form ID']; })[0];
        if (q) {
          if (String(q['Work Start']).slice(0, 16) === s.start && String(q['Work End']).slice(0, 16) === s.end) return;
          var item = form.getItemById(Number(q['Question ID']));
          if (item) item.setTitle(title);
          // New date: answers given before now count as "asked later" until the student re-answers (a new time on the same day keeps them, 2.36.0).
          retitles.push({ 'Form ID': q['Form ID'], 'Question ID': q['Question ID'], 'Question Title': title, 'Work Start': s.start, 'Work End': s.end, 'Added At': String(q['Work Start']).slice(0, 10) === s.date ? (q['Added At'] || '') : now });  // 2.36.0 (R-49, 1038): a new time on the same day keeps every answer
          retitled++;
          return;
        }
        var sameDay = s.event.shifts.filter(function (x) { return !x.cancelled && x.date === s.date; }).length > 1;
        var mc = form.addMultipleChoiceItem().setTitle(title).setChoiceValues(sameDay ? [FORM_CHOICES[0], FORM_BOTH, FORM_CHOICES[1]] : FORM_CHOICES).setRequired(true)
          .setHelpText('Work ' + Core.fmtRange(s.start, s.end) + (s.event.venue ? ' at ' + s.event.venue : '') + '.');
        newQuestions.push({ 'School Year': year, 'Form Group': group, 'Form ID': rec['Form ID'], 'Question ID': String(mc.getId()), 'Shift Key': s.key, 'Question Title': title,
          'Work Start': s.start, 'Work End': s.end, 'Event Key': s.eventKey, 'Added At': now });
        added++;
      });
      if (!outOfTime && rec['State'] !== 'Closed') st.optional += formsPastOptional_(form, rec['Form ID'], db0, M.now);
    });
  } catch (e) { failure = e; }
  // Record everything that now exists in Google Forms, even if the loop above stopped early.
  // Wait longer than a normal save for the lock: anything not recorded here would be added twice next time.
  if (newForms.length || newQuestions.length || retitles.length || closes.length) {
    var lock;
    // B-03 (backlog): the same "delete these first" message when the write itself fails, not only when the lock times out.
    var notRecorded = function (why, err) {
      return new Error('Google Forms were updated, but ' + why + ', so the changes were not recorded. Before running this again, ' +
        (newForms.length ? 'delete the new form' + (newForms.length > 1 ? 's' : '') + ' (' + newForms.map(function (r) { return r['Edit URL']; }).join(', ') + ')' + (newQuestions.length ? ' and ' : '') : '') +
        (newQuestions.length ? 'delete the newest ' + (newQuestions.length === 1 ? 'question' : newQuestions.length + ' questions') + ' at the bottom of the existing form' : '') +
        (!newForms.length && !newQuestions.length ? 'check the forms' : '') + ', or they will appear twice.' + (err ? ' (The workbook said: ' + String(err.message || err).slice(0, 160) + ')' : '') + (failure ? ' (Also: ' + failure.message + ')' : ''));
    };
    try { lock = dbLock_(60000); }
    catch (e) { throw notRecorded('the workbook stayed busy for a minute'); }
    try {
      var db = dbReadAll_();
      db.Forms = db.Forms || []; db['Form Map'] = db['Form Map'] || [];
      newForms.forEach(function (r) { if (!db.Forms.some(function (f) { return f['Form ID'] === r['Form ID']; })) db.Forms.push(r); });
      closes.forEach(function (id) { db.Forms.forEach(function (f) { if (f['Form ID'] === id) f.State = 'Closed'; }); });
      newQuestions.forEach(function (r) { if (!db['Form Map'].some(function (q) { return q['Form ID'] === r['Form ID'] && String(q['Question ID']) === r['Question ID']; })) db['Form Map'].push(r); });
      retitles.forEach(function (r) { db['Form Map'].forEach(function (q) { if (q['Form ID'] === r['Form ID'] && String(q['Question ID']) === String(r['Question ID'])) Object.assign(q, r); }); });
      dbBumpRevision_(db);
      dbWrite_(db, ['Forms', 'Form Map', 'Settings']);
      db0 = db;
    } catch (e) { throw notRecorded('the workbook could not save them', e); }
    finally { lock.releaseLock(); }
  }
  if (failure) throw new Error(failure.message + (created || added || retitled ? ' (What was done before that was saved. Run it again to finish.)' : ''));
  var parts = [];
  if (created) parts.push(created + ' form' + (created > 1 ? 's' : '') + ' created' + (st.testing ? ' (the Crew form is in testing: students don’t get its link until you let them see it in Settings › General › Drive and forms)' : ''));
  if (st.closed) parts.push(st.closed + ' older form' + (st.closed > 1 ? 's' : '') + ' closed (replaced by the Crew form; their answers stay)');
  if (added) parts.push(added + ' shift question' + (added > 1 ? 's' : '') + ' added');
  if (retitled) parts.push(retitled + ' question' + (retitled > 1 ? 's' : '') + ' updated for new times (students should re-answer those)');
  if (st.renamed) parts.push(st.renamed + ' question title' + (st.renamed > 1 ? 's' : '') + ' updated (answers kept)');
  if (st.optional) parts.push(st.optional + ' past shift' + (st.optional > 1 ? 's are' : ' is') + ' no longer required');
  if (outOfTime) parts.push('stopped before the time limit — run it again to add the rest');
  return Object.assign(viewFor_(db0, year), { added: added, message: parts.length ? parts.join('; ') + '.' : 'Every upcoming shift is already on its form.' });
}

/* ================================================================ the Crew form (2.31.0, R-23) */
/** The check-in questions (the old skills check-in form's, word for word, so the reader finds them by title). */
function checkinItems_(form, groups) {
  form.addGridItem().setTitle(CHECKIN_TITLES.comfort).setRows(groups).setColumns(Core.SELF_COMFORT).setRequired(true);
  form.addGridItem().setTitle(CHECKIN_TITLES.interest).setRows(groups).setColumns(Core.SELF_INTEREST);
  form.addMultipleChoiceItem().setTitle(CHECKIN_TITLES.doubles).setChoiceValues(Object.keys(CHECKIN_DOUBLES)).setRequired(true);
  form.addParagraphTextItem().setTitle(CHECKIN_TITLES.notes);
}
/** Position groups the check-in rates (every active role but Training). */
function checkinGroups_(M) {  // 2.53.0 (R-79): never an assistant seat (Camera 5 Assistant counts on Camera 5); a form that already asks keeps its rows
  return Core.checkinGroups(M);  // R-133 part 2: one rule, shared with See it as a student… (Core.crewPicture)
}
/** New positions go at the end of the check-in's grids; rows already there are never removed or renamed. Returns rows added. */
function checkinRows_(form, groups) {
  var n = 0;
  form.getItems(FormApp.ItemType.GRID).forEach(function (it) {
    var g = it.asGridItem(), rows = g.getRows().slice(), add = groups.filter(function (x) { return rows.indexOf(x) < 0; });
    if (add.length) { g.setRows(rows.concat(add)); n += add.length; }
  });
  return n;
}
/** The Crew form's items as Core.crewSlot reads them. qmap: Question ID → Work Start, for this form. */
function crewLayout_(form, qmap) {
  return form.getItems().map(function (it) {
    var t = it.getType(), id = String(it.getId());
    if (t === FormApp.ItemType.PAGE_BREAK) {
      var title = String(it.getTitle() || ''), m = Core.crewMonthOf(title);
      return m ? { kind: 'month', month: m, id: id } : title === Core.CREW_CHECKIN_PAGE ? { kind: 'checkin', id: id } : title === Core.CREW_PAST_PAGE ? { kind: 'past', id: id } : { kind: 'other', id: id };
    }
    return qmap[id] ? { kind: 'shift', start: qmap[id], id: id } : { kind: 'other', id: id };
  });
}
/** 2.49.0: Google's Form.moveItem takes a plain Item or two indexes, never the MultipleChoiceItem / PageBreakItem that
 * add…Item() returns ("The parameters (FormApp.MultipleChoiceItem,number) don't match…"). Move by index: every item has getIndex(). */
function formMoveTo_(form, item, to) { var from = item.getIndex(); if (from !== to) form.moveItem(from, to); }  // QA: nothing to move, no call
/** Put an item (already on the form, anywhere) where its shift belongs: a new month page first when needed. */
function crewPlace_(form, L, item, start) {
  var id = String(item.getId()), had = false;
  for (var i = L.length - 1; i >= 0; i--) if (L[i].id === id) { L.splice(i, 1); had = true; }
  if (had) formMoveTo_(form, item, form.getItems().length - 1);  // bug-check: off the list and to the end, so L's indexes are the form's
  var slot = Core.crewSlot(L, start), month = String(start).slice(0, 7);
  if (slot.header >= 0) {
    var pb = form.addPageBreakItem().setTitle(Core.crewMonthTitle(month)).setHelpText(Core.CREW_TEXT.monthHelp);
    formMoveTo_(form, pb, slot.header);
    L.splice(slot.header, 0, { kind: 'month', month: month, id: String(pb.getId()) });
  }
  formMoveTo_(form, item, slot.at);
  L.splice(slot.at, 0, { kind: 'shift', start: start, id: id });
}
/** Bug-check: a build stopped part-way (or a page moved by hand) can leave a question under the wrong month or after the
 * check-in. Month pages found after the check-in are removed (a page break holds no answers); then every shift question
 * that isn't under its own month's page goes there. extra = questions recorded in this run (not in db yet). */
function crewRepair_(form, formId, db, extra, nowStr) {
  var qmap = {}, qend = {};
  (db['Form Map'] || []).concat(extra || []).forEach(function (q) { if (String(q['Form ID']) === String(formId)) { qmap[String(q['Question ID'])] = String(q['Work Start']).slice(0, 16); qend[String(q['Question ID'])] = String(q['Work End']).slice(0, 16); } });
  var items = form.getItems(), seenCheckin = false;
  items.forEach(function (it) {
    if (it.getType() !== FormApp.ItemType.PAGE_BREAK) return;
    var t = String(it.getTitle() || '');
    if (t === Core.CREW_CHECKIN_PAGE) seenCheckin = true; else if (seenCheckin && Core.crewMonthOf(t)) { try { form.deleteItem(it); } catch (e) { /* leave it */ } }
  });
  var L = crewLayout_(form, qmap), page = '', after = false, past = false, wrong = [];
  L.forEach(function (x) {
    if (x.kind === 'month') page = x.month; else if (x.kind === 'checkin') after = true; else if (x.kind === 'past') past = true;
    else if (x.kind === 'shift' && past) { if (!nowStr || qend[x.id] > nowStr) wrong.push(x); }  // 2.52.1 (1551): over = stays hidden; moved later = back to its month
    else if (x.kind === 'shift' && (after || page !== String(x.start).slice(0, 7))) wrong.push(x);
  });
  wrong.forEach(function (x) { var it = form.getItemById(Number(x.id)); if (it) crewPlace_(form, L, it, x.start); });
  // 2.49.1 (bug-check): a month page left with no questions (its last shift moved to another month) goes; students would see a blank page.
  // A page with anything else on it (a note you added) stays. A month that gets a question later gets its page back (crewPlace_).
  var L2 = crewLayout_(form, qmap);
  L2.forEach(function (x, i) {
    var next = L2[i + 1];
    if (x.kind === 'month' && (!next || next.kind === 'month' || next.kind === 'checkin' || next.kind === 'past')) { var it = form.getItemById(Number(x.id)); if (it) { try { form.deleteItem(it); } catch (e) { /* leave it */ } } }
  });
  return wrong.length;
}
/** Shifts that are over stop being required (decision 933), so a student who joins later isn't asked about them.
 * Each form remembers the last Work End it handled (PR_OPT_<form id>). Returns how many changed. */
function formsPastOptional_(form, formId, db, nowStr) {
  var props = PropertiesService.getScriptProperties(), key = 'PR_OPT_' + formId, done = props.getProperty(key) || '', last = done, n = 0;
  (db['Form Map'] || []).forEach(function (q) {
    var end = String(q['Work End']).slice(0, 16);
    if (String(q['Form ID']) !== String(formId) || !end || end > nowStr || end <= done) return;
    try {
      var it = form.getItemById(Number(q['Question ID']));
      if (it && it.getType() === FormApp.ItemType.MULTIPLE_CHOICE) { var mc = it.asMultipleChoiceItem(); if (mc.isRequired()) { mc.setRequired(false); n++; } }
      if (end > last) last = end;
    } catch (e) { /* a deleted question: nothing to do */ }
  });
  if (last !== done) props.setProperty(key, last);
  return n;
}
/** 2.52.1 (his note, decision 1551): a shift that is over leaves the Crew form students see. Its question moves to a last page,
 * "Shifts that are over", after the check-in; that page's break says Submit form, so the form ends after the check-in and nobody
 * sees it. Nothing is deleted (deleting a question deletes its answers in Google); the app already has the answers. Returns how many moved. */
function crewHidePast_(form, formId, db, nowStr) {
  var over = {}, n = 0;
  (db['Form Map'] || []).forEach(function (q) { var e = String(q['Work End']).slice(0, 16); if (String(q['Form ID']) === String(formId) && e && e <= nowStr) over[String(q['Question ID'])] = 1; });
  if (!Object.keys(over).length) return 0;
  var items = form.getItems(), pastAt = -1, hasCheckin = false;
  items.forEach(function (it, i) { if (it.getType() !== FormApp.ItemType.PAGE_BREAK) return; var t = String(it.getTitle() || ''); if (t === Core.CREW_PAST_PAGE) pastAt = i; else if (t === Core.CREW_CHECKIN_PAGE) hasCheckin = true; });
  if (!hasCheckin) return 0;  // a build stopped part-way: the build puts the check-in back first
  var todo = items.filter(function (it, i) { return (pastAt < 0 || i < pastAt) && over[String(it.getId())]; });
  if (!todo.length && pastAt >= 0) { try { items[pastAt].asPageBreakItem().setGoToPage(FormApp.PageNavigationType.SUBMIT); } catch (e) { /* kept as it was */ } return 0; }
  if (!todo.length) return 0;
  var pb;
  if (pastAt < 0) { pb = form.addPageBreakItem().setTitle(Core.CREW_PAST_PAGE).setHelpText(Core.CREW_TEXT.pastHelp); formMoveTo_(form, pb, form.getItems().length - 1); }
  else pb = items[pastAt].asPageBreakItem();
  try { pb.setGoToPage(FormApp.PageNavigationType.SUBMIT); } catch (e) { console.warn('Crew form: the hidden page could not be set to Submit: ' + e.message); }
  todo.forEach(function (it) { try { formMoveTo_(form, it, form.getItems().length - 1); n++; } catch (e) { console.warn('Crew form: a finished shift could not move: ' + e.message); } });
  // A month page left with nothing on it goes (as crewRepair_ does): students would see a blank page.
  var all = form.getItems(), empty = [];
  all.forEach(function (it, i) {
    if (it.getType() !== FormApp.ItemType.PAGE_BREAK || !Core.crewMonthOf(String(it.getTitle() || ''))) return;
    var next = all[i + 1]; if (!next || next.getType() === FormApp.ItemType.PAGE_BREAK) empty.push(it.getId());
  });
  empty.forEach(function (id) { var it = form.getItemById(id); if (it) { try { form.deleteItem(it); } catch (e) { /* leave it */ } } });
  return n;
}
/** Make the Crew form if the year has none, close the older availability forms and the check-in it replaces, put each new
 * shift on its month's page in date order, move a shift whose date changed, and keep the check-in's positions current. */
function crewBuild_(c) {
  var year = c.year, db0 = c.db, M = c.M, out = { added: 0, retitled: 0, created: 0, outOfTime: false };
  var rec = Core.crewFormOf(db0, year), form;
  var wants = Core.crewWants(M, db0, rec ? rec['Form ID'] : '');
  if (!rec && !wants.length && !c.empty) return out;
  if (!rec) {
    var title = crewFormTitle_(c.S, year);
    try { form = FormApp.create(title, true); } catch (e) { form = FormApp.create(title); }
    try {
      form.setCollectEmail(true).setLimitOneResponsePerUser(true).setAllowResponseEdits(true).setShowLinkToRespondAgain(false)
        .setDescription(Core.CREW_TEXT.description).setConfirmationMessage(Core.CREW_TEXT.thanks);
      try { if (form.setProgressBar) form.setProgressBar(true); } catch (e) { /* cosmetic */ }
      form.addSectionHeaderItem().setTitle(Core.CREW_TEXT.intro).setHelpText(Core.CREW_TEXT.introHelp);
      form.addPageBreakItem().setTitle(Core.CREW_CHECKIN_PAGE).setHelpText(Core.CREW_TEXT.checkinHelp);
      checkinItems_(form, checkinGroups_(M));
    } catch (e) { trashForm_(form); throw new Error(e.message + ' The half-built Crew form was moved to the trash, so running this again is safe.'); }
    try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
    formSchoolOnly_(form);
    // No response tab in the workbook (decision 934): the form keeps every answer and the app reads it.
    rec = { 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': form.getId(), 'Edit URL': form.getEditUrl(), 'Responder URL': form.getPublishedUrl(), State: 'Testing', 'Last Synced At': '', 'Workbook ID': c.ss.getId() };
    c.newForms.push(rec); out.created++; c.st.testing = true;
    drivePlace_(form.getId(), year, c.S, { kind: 'form', group: Core.CREW_GROUP });  // Q-052: Current year › Scheduling
    // 2.49.1 (bug-check): recorded before the last read of the older forms too, so a run stopped during that read never leaves a second Crew form.
    try { var lk0 = dbLock_(30000); try { var d0 = dbReadAll_(); d0.Forms = d0.Forms || []; if (!d0.Forms.some(function (f) { return f['Form ID'] === rec['Form ID']; })) { d0.Forms.push(rec); dbBumpRevision_(d0); dbWrite_(d0, ['Forms', 'Settings']); } } finally { lk0.releaseLock(); } }
    catch (e) { console.warn('Crew form: recorded after the last read instead (' + e.message + ')'); }
    // It replaces the year's older availability forms and the separate check-in (your note on 928): closed, kept, answers stay.
    // Bug-check: one last read first, so answers given since the last hourly sync aren't left unread.
    try { apiSyncForms(year); } catch (e) { console.warn('Last read of the older forms: ' + e.message); }
    (db0.Forms || []).forEach(function (f) {
      if (String(f['School Year']) !== String(year) || f.State === 'Closed' || ['Games', 'Extra Dates', CHECKIN_GROUP].indexOf(String(f['Form Group'])) < 0 || !f['Form ID']) return;
      c.closes.push(String(f['Form ID'])); c.st.closed++;
      try { FormApp.openById(f['Form ID']).setAcceptingResponses(false); } catch (e) { /* deleted already: the row still closes */ }
    });
    // 2.33.0 (R-42): record the new form (and the closed ones) now, before the questions. A run stopped by Apps Script's 6-minute
    // limit then leaves questions the check can record (Check the Crew form › Fix), never a second Crew form on the next build.
    try {
      var lk = dbLock_(30000);
      try {
        var dn = dbReadAll_(); dn.Forms = dn.Forms || [];
        if (!dn.Forms.some(function (f) { return f['Form ID'] === rec['Form ID']; })) dn.Forms.push(rec);
        c.closes.forEach(function (id) { dn.Forms.forEach(function (f) { if (String(f['Form ID']) === id) f.State = 'Closed'; }); });
        dbBumpRevision_(dn); dbWrite_(dn, ['Forms', 'Settings']);
      } finally { lk.releaseLock(); }
    } catch (e) { console.warn('Crew form: recorded at the end instead (' + e.message + ')'); }
  } else {
    form = FormApp.openById(rec['Form ID']); formSchoolOnly_(form);
    if (!form.getItems(FormApp.ItemType.PAGE_BREAK).some(function (it) { return String(it.getTitle()) === Core.CREW_CHECKIN_PAGE; })) {  // a build stopped part-way: the check-in goes back at the end
      form.addPageBreakItem().setTitle(Core.CREW_CHECKIN_PAGE).setHelpText(Core.CREW_TEXT.checkinHelp);
      checkinItems_(form, checkinGroups_(M));
    }
    checkinRows_(form, checkinGroups_(M));
  }
  var qmap = {};
  (db0['Form Map'] || []).forEach(function (q) { if (String(q['Form ID']) === String(rec['Form ID'])) qmap[String(q['Question ID'])] = String(q['Work Start']).slice(0, 16); });
  var L = crewLayout_(form, qmap);
  wants.forEach(function (w) {
    if (out.outOfTime || Date.now() - c.started > c.budget) { out.outOfTime = true; return; }
    var s = w.shift, words = Core.crewQuestion(s);
    if (w.q && w.words) {  // 2.32.0: the title only (your Change on 944, or a renamed event): answers still count
      var it0 = form.getItemById(Number(w.q['Question ID']));
      if (it0) { it0.setTitle(words.title); try { it0.asMultipleChoiceItem().setHelpText(words.help); } catch (e) { /* not a choice question */ } }
      c.retitles.push({ 'Form ID': w.q['Form ID'], 'Question ID': w.q['Question ID'], 'Question Title': words.title });
      out.renamed = (out.renamed || 0) + 1;
      return;
    }
    if (w.q) {
      var item = form.getItemById(Number(w.q['Question ID']));
      if (item) { item.setTitle(words.title); try { item.asMultipleChoiceItem().setHelpText(words.help).setRequired(true); } catch (e) { /* not a choice question */ } crewPlace_(form, L, item, s.start); }  // bug-check: a shift moved later is required again
      c.retitles.push({ 'Form ID': w.q['Form ID'], 'Question ID': w.q['Question ID'], 'Question Title': words.title, 'Work Start': s.start, 'Work End': s.end, 'Added At': String(w.q['Work Start']).slice(0, 10) === s.date ? (w.q['Added At'] || '') : c.now });  // 2.36.0 (R-49, 1038): same day keeps answers
      out.retitled++;
      return;
    }
    var sameDay = s.event.shifts.filter(function (x) { return !x.cancelled && x.date === s.date; }).length > 1;
    var mc = form.addMultipleChoiceItem().setTitle(words.title).setChoiceValues(sameDay ? [FORM_CHOICES[0], FORM_BOTH, FORM_CHOICES[1]] : FORM_CHOICES).setRequired(true).setHelpText(words.help);
    c.newQuestions.push({ 'School Year': year, 'Form Group': Core.CREW_GROUP, 'Form ID': rec['Form ID'], 'Question ID': String(mc.getId()), 'Shift Key': s.key, 'Question Title': words.title,
      'Work Start': s.start, 'Work End': s.end, 'Event Key': s.eventKey, 'Added At': w.keepAdded !== null ? w.keepAdded : c.now });
    out.added++;
    crewPlace_(form, L, mc, s.start);
  });
  if (!out.outOfTime) {
    // The times as they are now (a moved shift's new start and end), for the repair and so a shift moved later isn't made optional again.
    var now = {}; c.retitles.forEach(function (r) { now[String(r['Question ID'])] = r; });
    var mapNow = (db0['Form Map'] || []).map(function (q) { var r = now[String(q['Question ID'])]; return r && String(q['Form ID']) === String(r['Form ID']) ? Object.assign({}, q, r) : q; });
    crewRepair_(form, rec['Form ID'], { 'Form Map': mapNow }, c.newQuestions, M.now);
    c.st.optional += formsPastOptional_(form, rec['Form ID'], { 'Form Map': mapNow }, M.now);
    try { crewHidePast_(form, rec['Form ID'], { 'Form Map': mapNow }, M.now); } catch (e) { console.warn('Crew form: finished shifts not moved yet: ' + e.message); }  // 2.52.1 (1551)
  }
  return out;
}

/* ================================================================ Check the Crew form (2.33.0, R-42) */
/** The title crewBuild_ gives a new Crew form. */
function crewFormTitle_(S, year) { return (S['Program Name'] || 'PiRaiders') + ' ' + year + ' Crew form'; }
/** What Google says about the Crew form, for Core.crewCheck: its items in order, its settings, and other Crew forms for this year in Drive. */
function crewFacts_(rec, S, year, db) {
  var f = { opened: false, error: '', items: [], checkinTitles: Object.keys(CHECKIN_TITLES).map(function (k) { return CHECKIN_TITLES[k]; }), others: [] }, form;
  try { form = FormApp.openById(rec['Form ID']); f.opened = true; } catch (e) { f.error = String(e.message || e).slice(0, 160); return f; }
  try { if (DriveApp.getFileById(rec['Form ID']).isTrashed()) { f.opened = false; f.error = 'it is in the Drive trash'; return f; } } catch (e) { /* no Drive access to the file: the form itself opened */ }
  var mapped = {}; ((db || {})['Form Map'] || []).forEach(function (q) { if (String(q['Form ID']) === String(rec['Form ID'])) mapped[String(q['Question ID'])] = 1; });
  form.getItems().forEach(function (it) {
    var x = { id: String(it.getId()), type: String(it.getType()), title: String(it.getTitle() || '') };
    // B-20: a question the app never recorded: its choices too, so one typed by hand is only taken when the app can read its answers.
    if (x.type === 'MULTIPLE_CHOICE' && !mapped[x.id]) { try { x.choices = it.asMultipleChoiceItem().getChoices().map(function (c) { return String(c.getValue()); }); } catch (e) { /* unknown: never taken */ } }
    f.items.push(x);
  });
  try { f.accepting = form.isAcceptingResponses(); } catch (e) { /* unknown */ }
  try { f.published = typeof form.isPublished === 'function' ? form.isPublished() : true; } catch (e) { /* older forms are always published */ }
  try { f.requireLogin = form.requiresLogin(); } catch (e) { /* not a Workspace form */ }
  try { if (form.getEmailCollectionType && FormApp.EmailCollectionType) f.verified = form.getEmailCollectionType() === FormApp.EmailCollectionType.VERIFIED; } catch (e) { /* older forms */ }
  // A build stopped part-way (Apps Script's 6-minute limit) could leave a Crew form the app never recorded.
  try {
    var known = {}; (dbRead_(['Forms']).Forms || []).forEach(function (r) { known[String(r['Form ID'])] = 1; });
    // B-20: by its exact name (Drive's "title contains" only promises to match the start of a name; the Crew form's starts with the program name).
    var title = crewFormTitle_(S, year), it = DriveApp.getFilesByName(title), n = 0;
    while (it.hasNext() && n < 50 && f.others.length < 10) {
      var file = it.next(); n++;
      if (known[file.getId()] || String(file.getName()) !== title) continue;
      try { if (String(file.getMimeType()) !== 'application/vnd.google-apps.form' || file.isTrashed()) continue; } catch (e) { continue; }
      try { var ow = file.getOwner(), me0 = Session.getEffectiveUser().getEmail(); if (ow && me0 && String(ow.getEmail()).toLowerCase() !== String(me0).toLowerCase()) continue; } catch (e) { /* can't tell: listed */ }  // QA: only forms you own  // QA: only this workbook's title (another PiRaiders workbook has its own name)
      var responses = 0; try { responses = FormApp.openById(file.getId()).getResponses().length; } catch (e) { responses = -1; }
      f.others.push({ id: file.getId(), name: file.getName(), url: file.getUrl(), responses: responses });  // -1: couldn't count, never offered for the trash
    }
  } catch (e) { console.warn('Crew form check, Drive search: ' + e.message); }
  return f;
}
/** Setup › Google Forms and Drive › Check the Crew form (and the hourly sync, once a day). opts.fix: record questions the app
 * never recorded, forget questions deleted from the form, then build (adds the missing ones, puts the order right). Never deletes a question. */
function apiCrewCheck(year, opts) {
  opts = opts || {};
  if (opts.fix) ownerOnly_();
  var db = dbReadAll_(), S = Core.settingsMap(db);
  year = year || S['Active School Year'];
  var rec = Core.crewFormOf(db, year);
  if (!rec) return { check: { none: true, ok: true, problems: [] } };
  if (formsBuilding_()) return { check: null, message: 'The forms are being built right now. The app checks the Crew form when the build ends; press Check now in a few minutes.' };
  var now = dbNow_().slice(0, 16), M = Core.buildModel(db, { year: year, now: now });
  var res = Core.crewCheck(M, db, rec, crewFacts_(rec, S, year, db)), fixed = [];
  if (opts.fix) yearOpenForForms_(db, year);
  if (opts.fix && (res.adopt.length || res.forget.length)) {
    var lock = dbLock_(30000);
    try {
      var d2 = dbReadAll_(), fid = String(rec['Form ID']), gone = {};
      d2['Form Map'] = d2['Form Map'] || [];
      res.forget.forEach(function (id) { gone[String(id)] = 1; });
      var swap = {}; res.adopt.forEach(function (q) { swap[String(q['Shift Key'])] = 1; });  // B-20: typed again by hand: recorded below, not asked again
      var again = d2['Form Map'].filter(function (q) { return String(q['Form ID']) === fid && gone[String(q['Question ID'])] && !swap[String(q['Shift Key'])]; }).length;
      d2['Form Map'] = d2['Form Map'].filter(function (q) { return !(String(q['Form ID']) === fid && gone[String(q['Question ID'])]); });
      if (again) fixed.push(crewPlural_(again, 'deleted question') + ' forgotten (Build asks ' + (again === 1 ? 'it' : 'them') + ' again)');
      var adopted = 0;
      res.adopt.forEach(function (q) { if (!d2['Form Map'].some(function (x) { return String(x['Form ID']) === fid && (String(x['Question ID']) === q['Question ID'] || String(x['Shift Key']) === q['Shift Key']); })) { d2['Form Map'].push(q); adopted++; } });
      if (adopted) fixed.push(crewPlural_(adopted, 'question') + ' recorded');
      dbBumpRevision_(d2); dbWrite_(d2, ['Form Map', 'Settings']);
    } finally { lock.releaseLock(); }
  }
  var built = null;
  if (opts.fix && res.problems.some(function (p) { return p.fix === 'build' || p.fix === 'fix'; })) {
    formsBuildBegin_();
    try { built = buildForms_(year, { groups: [Core.CREW_GROUP] }); } finally { formsBuildEnd_(); }
  }
  if (opts.fix) { db = dbReadAll_(); M = Core.buildModel(db, { year: year, now: now }); rec = Core.crewFormOf(db, year) || rec; res = Core.crewCheck(M, db, rec, crewFacts_(rec, S, year, db)); }
  // Keep the result (Settings › Crew Form Check: <year>): the To-do and the screen show it until the next check. A closed year is read-only: shown, never kept.
  var closedYr = (db['School Years'] || []).some(function (y) { return String(y['School Year']) === String(year) && String(y.Status) === 'Closed'; });
  if (closedYr) return { check: crewCheckPage_(res, now), message: Core.crewCheckSummary(res) };
  var lock2 = dbLock_(30000);
  try { var d3 = dbReadAll_(); dbSetting_(d3, Core.crewCheckKey(year), Core.crewCheckValue(res, now)); dbBumpRevision_(d3); dbWrite_(d3, ['Settings']); db = d3; } finally { lock2.releaseLock(); }
  return Object.assign(viewFor_(db, year), { check: crewCheckPage_(res, now), message: (fixed.length ? fixed.join('; ') + '. ' : '') + (built ? built.message + ' ' : '') + Core.crewCheckSummary(res) });
}
/** The page gets only the problems, and for an extra Crew form its id and Drive link (the owner's own file, for Open it and Move to trash). */
function crewCheckPage_(res, at) { return { at: at, ok: res.ok, none: !!res.none, questions: res.questions, problems: res.problems.map(function (p) { return { code: p.code, level: p.level, text: p.text, fix: p.fix, n: p.n, id: p.code === 'extra' ? p.ids[0] : '', url: p.url || '' }; }) }; }
function crewPlural_(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
/** QA: a build under way (its questions are recorded at its end): the check would see questions it hasn't recorded yet. */
function formsBuilding_() { var at = Number(PropertiesService.getScriptProperties().getProperty('PR_BUILDING') || 0); return !!at && Date.now() - at < 6 * 60000; }
/** Move an extra Crew form (one the app doesn't use) to the Drive trash: only one with no answers, and never the one the app uses. */
function apiCrewTrash(p) {
  ownerOnly_(); p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'], id = String(p.id || '');
  if (!id || (db.Forms || []).some(function (f) { return String(f['Form ID']) === id; })) throw new Error('That form is one the app uses, so it stays.');
  var form; try { form = FormApp.openById(id); } catch (e) { throw new Error('That form can’t be opened (already deleted?).'); }
  if (form.getResponses().length) throw new Error('That form has answers, so it stays. Open it and check before you delete it yourself.');
  if (formsBuilding_()) throw new Error('The forms are being built right now. Try again in a few minutes.');
  yearOpenForForms_(db, year);
  try { var own = DriveApp.getFileById(id).getOwner(), me = Session.getEffectiveUser().getEmail(); if (own && me && String(own.getEmail()).toLowerCase() !== String(me).toLowerCase()) throw new Error('mine'); } catch (e) { if (e.message === 'mine') throw new Error('That form belongs to someone else, so it stays.'); }
  if (String(form.getTitle()) !== crewFormTitle_(S, year)) throw new Error('That isn’t this workbook’s Crew form for ' + year + '.');
  DriveApp.getFileById(id).setTrashed(true);
  return apiCrewCheck(year, {});
}
/** The hourly sync: once a day, or the first hour after a build. Quiet unless something is wrong (the To-do says so). */
function crewCheckAuto_() {
  var db = dbRead_(['Settings', 'Forms', 'School Years']), S = Core.settingsMap(db), year = S['Active School Year'];
  if (!year || !Core.crewFormOf(db, year) || formsBuilding_() || !Core.crewCheckDue(S, year, dbNow_())) return;
  apiCrewCheck(year, {});
}

/* ================================================================ skills check-in */
/** Create (or reopen) this year's skills check-in form. Students rate each position, say what they
 * want more of, and answer the doubles question. Sync form answers reads it into Self Reports. */
function apiBuildSelfReport(year) {
  formsBuildBegin_();
  try { return buildSelfReport_(year); } finally { formsBuildEnd_(); }
}
function buildSelfReport_(year) {
  var db = dbReadAll_(), S = Core.settingsMap(db);
  year = year || S['Active School Year'];
  var M = Core.buildModel(db, { year: year });
  var groups = checkinGroups_(M);  // 2.53.0 bug-check: never an assistant seat
  // 2.31.0 (R-23): the check-in is the Crew form's last page. With a Crew form (or no form yet), this keeps its positions current.
  var crew = Core.crewFormOf(db, year), rec = (db.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form Group'] === CHECKIN_GROUP && f.State !== 'Closed'; })[0];
  if (crew || !rec) {
    var r0 = buildForms_(year, { groups: [Core.CREW_GROUP], empty: true }), c2 = Core.crewFormOf(dbReadAll_(), year);
    return Object.assign(r0, { message: 'The skills check-in is the last page of the Crew form. ' + r0.message, url: c2 ? c2['Responder URL'] : '' });
  }
  var form0;
  try { form0 = FormApp.openById(rec['Form ID']); }
  catch (e) { throw new Error('The skills check-in form for ' + year + ' can\'t be opened (deleted, or not yours). On the Forms tab, delete its row, then build it again.'); }
  formSchoolOnly_(form0);
  // New role groups are added at the end; rows already on the form are never removed or renamed (2.8.0), so answers stay put.
  checkinRows_(form0, groups);
  return Object.assign(viewFor_(db, year), { message: 'The check-in form is ready. Send students this link: ' + rec['Responder URL'], url: rec['Responder URL'] });
}
function menuBuildSelfReport_() { ensureTabs_(); var r = apiBuildSelfReport(''); SpreadsheetApp.getActiveSpreadsheet().toast(r.message, 'PiRaiders', 12); }

/** Read every check-in response (each student's latest) into plain rows. Returns the number read. */
function checkinRead_(form, byEmail, tz, out, unknown) {
  var n = 0, latest = {};
  form.getResponses().forEach(function (r) {
    n++;
    var email = String(r.getRespondentEmail() || '').toLowerCase().trim(), stu = byEmail[email];
    if (!stu) { if (email) unknown[email] = 1; return; }
    if (latest[stu] && latest[stu].getTimestamp() > r.getTimestamp()) return;
    latest[stu] = r;
  });
  Object.keys(latest).forEach(function (stu) {
    var r = latest[stu], at = Utilities.formatDate(r.getTimestamp(), tz, "yyyy-MM-dd'T'HH:mm:ss"), email = String(r.getRespondentEmail() || '').toLowerCase().trim();
    var rows = {};
    r.getItemResponses().forEach(function (ir) {
      var item = ir.getItem(), t = item.getTitle(), v = ir.getResponse();
      if (item.getType() === FormApp.ItemType.GRID) {
        var g = item.asGridItem().getRows();
        (v || []).forEach(function (ans, i) { if (!g[i] || !ans) return; rows[g[i]] = rows[g[i]] || {}; rows[g[i]][t === CHECKIN_TITLES.interest ? 'Interest' : 'Answer'] = String(ans); });
      } else if (t === CHECKIN_TITLES.doubles) rows.Doubles = { Answer: String(v || '') };
      else if (t === CHECKIN_TITLES.notes && String(v || '').trim()) rows.Notes = { Answer: String(v).slice(0, 1000) };
    });
    Object.keys(rows).forEach(function (topic) { out.push({ stu: stu, topic: topic, answer: rows[topic].Answer || '', interest: rows[topic].Interest || '', at: at, email: email }); });
  });
  return n;
}
/** Merge check-in rows into Self Reports (and the doubles answer into Students). Returns rows changed. */
function checkinMerge_(db, reports, year, now) {
  if (!reports.length) return 0;
  db['Self Reports'] = db['Self Reports'] || [];
  var idx = {}, n = 0;
  db['Self Reports'].forEach(function (r) { idx[r['Student Key'] + '|' + r['School Year'] + '|' + r.Topic] = r; });
  reports.forEach(function (x) {
    var k = x.stu + '|' + year + '|' + x.topic, cur = idx[k], prior = cur ? String(cur.Answer) : null;
    if (cur && String(cur['Response At']) > x.at) return;  // a newer answer is already stored
    if (cur && String(cur['Response At']) >= x.at && cur.Answer === x.answer && cur.Interest === x.interest) return;
    var row = { 'Student Key': x.stu, 'School Year': year, Topic: x.topic, Answer: x.answer, Interest: x.interest, 'Response At': x.at, Email: x.email, 'Synced At': now };
    if (cur) Object.assign(cur, row); else { db['Self Reports'].push(row); idx[k] = row; }
    n++;
    // Only a changed doubles answer updates Doubles OK, so a setting you changed by hand is not undone.
    if (x.topic === 'Doubles' && CHECKIN_DOUBLES[x.answer] && prior !== x.answer) {
      var s = (db.Students || []).filter(function (st) { return st['Student Key'] === x.stu; })[0];
      if (s && s['Doubles OK'] !== CHECKIN_DOUBLES[x.answer]) { s['Doubles OK'] = CHECKIN_DOUBLES[x.answer]; s['Updated At'] = now; }
    }
  });
  return n;
}
