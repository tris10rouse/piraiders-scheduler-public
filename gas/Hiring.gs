/**
 * PiRaiders Hiring 2.167.0 (backlog B-29: one run at a time sends a slot's interview invite) 2.162.0 (backlog B-21: one run at a time sends room heads-ups; the read marks are written inside the lock) 2.105.1 (backlog B-04: a set-aside application brought back is checked; the sign-up form's times written only when they change; a deleted form isn't "ready") 2.50.0 (the hourly tick also runs the district calendar check, R-70) 2.31.0 (a new hiring form lands in its school year's folder) — the Hiring workspace on the server. (2.29.0, decision 896: an application from a student already on the crew is set aside, Withdrew.) (2.25.1: nothing sent twice when the lock is busy; heads-ups follow new words; weekend reminders. 2.13.0: the hourly tick also checks the calendar links.)
 *  - builds the four hiring forms (application, reference check, interview sign-up, offer reply) and reads them back
 *  - emails applicants from your Google account (fix requests, interview invites, confirmations, reminders)
 *  - makes each reference's pre-filled form link (you send the request from Outlook)
 *  - books interview slots the moment a student submits the sign-up form (an installable trigger, so the
 *    web app doesn't need to be open), and keeps Google Calendar invites to your Outlook, the student and
 *    the room's staff in step with the slots
 *  - reads your published Outlook calendar for busy times
 *  - Part 2 (2.7.0): the offer reply form, offer emails and not-selected letters, Add to roster, the PCF
 *    folder check and the new hire forms CSV for NewHires.ahk
 * Applicants' personal emails, phones, student IDs and response edit links never reach the page (CLIENT_HIDDEN).
 */

var HIRING_GROUPS = { application: 'Hiring Application', reference: 'Reference Check', interview: 'Interview Sign-up', offer: 'Offer Reply' };
var HIRING_NO_SLOTS = 'No times are open right now. Reply to my email and we\'ll find one.';
var ROOM_QUESTION = 'Where would you like to meet?';
var ROOM_ANY = 'No preference';
/** The setting that remembers when you closed this year's application form (one per school year). */
function hiringClosedKey_(year) { return 'Hiring Form Closed At: ' + year; }

function hiringForm_(db, year, kind) {
  return (db.Forms || []).filter(function (f) { return f['School Year'] === year && f['Form Group'] === HIRING_GROUPS[kind] && f['Form ID'] && f.State !== 'Closed'; })[0] || null;
}
function hiringNow_() { return dbNow_(); }
function hiringTz_() { return dbSs_().getSpreadsheetTimeZone(); }
function hiringWall_(d) { return Core.nowIn(hiringTz_(), d) + ':' + Core.pad(d.getSeconds()); }
function hiringNextKey_(db, table) { return Core.nextKey(table, db[table] || [], Core.keysHeld(db)[table]); }  // B-15: never a key still named elsewhere

/* ================================================================ building the forms */
/** Create (or reopen) one of the hiring forms. kind: application | reference | interview. */
function apiHiringBuildForm(p) {
  p = p || {};
  formsBuildBegin_();
  try { return hiringBuildForm_(p.kind, p.year); } finally { formsBuildEnd_(); }
}
function hiringBuildForm_(kind, year) {
  if (!HIRING_GROUPS[kind]) throw new Error('Unknown hiring form.');
  var db = dbReadAll_(), S = Core.settingsMap(db);
  year = year || S['Active School Year'];
  yearOpenForForms_(db, year);  // 2.32.0 bug-check
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), rec = hiringForm_(db, year, kind);
  if (rec) {
    // 2.105.1 (B-04): a form deleted in Drive no longer says "ready": say so, and how to make a new one
    try { FormApp.openById(rec['Form ID']); }
    catch (e) { throw new Error('The ' + HIRING_GROUPS[kind].toLowerCase() + ' form on file can\'t be opened (deleted in Drive, or no access). If it was there a minute ago, try again first. To make a new one, set its State to Closed on the Forms tab of the workbook, then press this again.'); }
    if (kind === 'interview') hiringRefreshChoices_(db, year);
    return Object.assign(viewFor_(dbReadAll_(), year), { url: rec['Responder URL'], message: 'The ' + HIRING_GROUPS[kind].toLowerCase() + ' form is ready: ' + rec['Responder URL'] });
  }
  var name = (S['Program Name'] || 'PiRaiders') + ' ' + H.forYear + ' ' + { application: 'application', reference: 'reference check', interview: 'interview sign-up', offer: 'offer reply' }[kind];
  var form;
  try { form = FormApp.create(name, true); } catch (e) { form = FormApp.create(name); }
  try {
    if (kind === 'application') hiringBuildApplication_(form, db, H);
    else if (kind === 'reference') hiringBuildReference_(form);
    else if (kind === 'offer') hiringBuildOffer_(form, H);
    else hiringBuildInterview_(form, db, H);
    try { if (typeof form.isPublished === 'function' && !form.isPublished()) form.setPublished(true); } catch (e) { /* older forms are always published */ }
  } catch (e) { trashForm_(form); throw new Error(e.message + ' The half-built form was moved to the trash, so running this again is safe.'); }
  drivePlace_(form.getId(), year, S, { kind: 'hiring' });  // 2.31.0 (Q-052: Current year › Hiring)
  var lock;
  try { lock = dbLock_(60000); } catch (e) { trashForm_(form); throw new Error('The workbook stayed busy, so the new form was moved to the trash. Try again.'); }
  try {
    db = dbReadAll_();
    rec = { 'School Year': year, 'Form Group': HIRING_GROUPS[kind], 'Form ID': form.getId(), 'Edit URL': form.getEditUrl(), 'Responder URL': form.getPublishedUrl(), State: 'Linked', 'Last Synced At': '', 'Workbook ID': dbSs_().getId() };
    (db.Forms = db.Forms || []).push(rec);
    dbBumpRevision_(db);
    dbWrite_(db, ['Forms', 'Settings']);
  } finally { lock.releaseLock(); }
  if (kind === 'interview') hiringTriggers_(true);
  return Object.assign(viewFor_(db, year), { url: rec['Responder URL'], message: HIRING_GROUPS[kind] + ' form created: ' + rec['Responder URL'] });
}
/** Case-insensitive "ends in @domain" for Google Forms' pattern check. */
function hiringDomainPattern_(domain) {
  return '^\\s*[^@\\s]+@' + String(domain).split('').map(function (ch) { return /[a-z]/i.test(ch) ? '[' + ch.toLowerCase() + ch.toUpperCase() + ']' : ch.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&'); }).join('') + '\\s*$';
}
function hiringBuildApplication_(form, db, H) {
  var schools = (db.Campuses || []).map(function (c) { return c['Campus Name']; }).filter(Boolean);
  var spec = Core.hiringFormSpec({ season: H.season, staffDomain: H.opt.staffDomain, schools: schools });
  var tx = Core.hiringFormTexts(H);  // 2.22.0 (decision 628): Settings › Hiring › Season and dates › Hourly pay, intro and thank-you
  form.setCollectEmail(true).setLimitOneResponsePerUser(true).setAllowResponseEdits(true).setShowLinkToRespondAgain(false)
    .setDescription(tx.description).setConfirmationMessage(tx.thanks);
  formSchoolOnly_(form);  // 2.17.2 bug-check (decision 537): verified school accounts only, like every student form
  var pages = {}, branching = [];
  spec.forEach(function (q, i) {
    if (q.page) { if (i > 0) pages[q.page] = form.addPageBreakItem().setTitle(q.page).setHelpText(q.help || ''); return; }
    var it;
    if (q.type === 'para') it = form.addParagraphTextItem();
    else if (q.type === 'choice') it = form.addMultipleChoiceItem();
    else if (q.type === 'check') it = form.addCheckboxItem();
    else it = form.addTextItem();
    it.setTitle(q.title).setRequired(!!q.required);
    if (q.help) it.setHelpText(q.help);
    if (q.type === 'email') it.setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Enter an email address.').build());
    if (q.type === 'staffEmail') it.setValidation(FormApp.createTextValidation().requireTextMatchesPattern(hiringDomainPattern_(q.domain)).setHelpText('Use their district work email, ending in @' + q.domain + '.').build());
    if (q.type === 'check') it.setChoiceValues(q.choices);
    if (q.type === 'choice') { if (q.branch) branching.push({ item: it, q: q }); else it.setChoiceValues(q.choices); }
  });
  branching.forEach(function (b) {
    b.item.setChoices(b.q.choices.map(function (c) { var to = b.q.branch[c]; return to && pages[to] ? b.item.createChoice(c, pages[to]) : b.item.createChoice(c, FormApp.PageNavigationType.CONTINUE); }));
  });
}
function hiringBuildReference_(form) {
  form.setCollectEmail(false).setAllowResponseEdits(false).setLimitOneResponsePerUser(false)
    .setDescription('Thank you for helping! This takes about two minutes. The first three answers are filled in for you.')
    .setConfirmationMessage('Thank you! Your reference has been recorded.');
  try { form.setRequireLogin(false); } catch (e) { /* not a Workspace form: anyone can answer already */ }
  Core.REF_FORM.forEach(function (q) {
    var it;
    if (q.type === 'scale') it = form.addScaleItem().setBounds(1, 5).setLabels('Needs work', 'Excellent');
    else if (q.type === 'choice') it = form.addMultipleChoiceItem().setChoiceValues(q.choices);
    else if (q.type === 'para') it = form.addParagraphTextItem();
    else it = form.addTextItem();
    it.setTitle(q.title).setRequired(!!q.required);
  });
}
/** The offer reply form (2.7.0): accept or decline, then the details HR needs. A decline skips the details. */
function hiringBuildOffer_(form, H) {
  form.setCollectEmail(true).setLimitOneResponsePerUser(true).setAllowResponseEdits(true).setShowLinkToRespondAgain(false)
    .setDescription('Your answer to my PiRaiders offer for ' + H.forYear + '. Sign in with your school Google account. Changed your mind? Edit your response, or reply to my email.')
    .setConfirmationMessage('Thank you! I\'ve got your answer. Watch your school email for what comes next.');
  // The reply is matched by the email Google collects, so make it the signed-in account (not a typed address).
  try { if (FormApp.EmailCollectionType && form.setEmailCollectionType) form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { /* older forms: collect email already uses the sign-in */ }
  try { form.setRequireLogin(true); } catch (e) { /* not a Workspace domain form */ }
  var pages = {}, branching = [], before = null;
  Core.OFFER_FORM.forEach(function (q) {
    if (q.page) { pages[q.page] = form.addPageBreakItem().setTitle(q.page).setHelpText(q.help || ''); if (q.submitBefore) before = pages[q.page]; return; }
    var it;
    if (q.type === 'para') it = form.addParagraphTextItem();
    else if (q.type === 'choice') it = form.addMultipleChoiceItem();
    else it = form.addTextItem();
    it.setTitle(q.title).setRequired(!!q.required);
    if (q.type === 'email') it.setValidation(FormApp.createTextValidation().requireTextIsEmail().setHelpText('Enter an email address.').build());
    if (q.type === 'phone') it.setValidation(FormApp.createTextValidation().requireTextMatchesPattern(Core.PHONE_RE.source).setHelpText('Digits, like 972-555-0123.').build());
    if (q.type === 'studentId') it.setValidation(FormApp.createTextValidation().requireTextMatchesPattern(Core.STUDENT_ID_RE.source).setHelpText('Letters and digits only, as on your student ID.').build());
    if (q.type === 'choice') { if (q.branch) branching.push({ item: it, q: q }); else it.setChoiceValues(q.choices); }
  });
  // Accepting ends after Your details (it never reaches the decline page); declining jumps straight to it.
  if (before) before.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  branching.forEach(function (b) {
    b.item.setChoices(b.q.choices.map(function (c) { var to = b.q.branch[c]; return to && pages[to] ? b.item.createChoice(c, pages[to]) : b.item.createChoice(c, FormApp.PageNavigationType.CONTINUE); }));
  });
}
function hiringBuildInterview_(form, db, H) {
  form.setCollectEmail(true).setLimitOneResponsePerUser(true).setAllowResponseEdits(true).setShowLinkToRespondAgain(false)
    .setDescription('Pick a time for your PiRaiders interview. Sign in with your school Google account. Interviews are short and happen at your school. ' +
      'Need to change it? Open this form again (or edit your response) and pick a new time.')
    .setConfirmationMessage('Thanks! Check your school email for the confirmation and calendar invite.');
  formSchoolOnly_(form);  // 2.17.2 bug-check (decision 537): verified school accounts only, like every student form
  form.addMultipleChoiceItem().setTitle(Core.SLOT_QUESTION).setRequired(true).setChoiceValues([HIRING_NO_SLOTS]);
  form.addMultipleChoiceItem().setTitle(ROOM_QUESTION).setHelpText(hiringRoomHelp_(H)).setRequired(true).setChoiceValues(hiringRoomChoices_(H).concat([ROOM_ANY]));
  form.addParagraphTextItem().setTitle('Anything I should know? (optional)');
  hiringSetChoices_(form, Core.bookableSlots(H));
}
/** Every room on the sign-up form: each school's rooms, then the rooms for both schools (your office). */
function hiringRoomChoices_(H) {
  var rooms = Core.hiringRooms(H.settings), all = [];
  Object.keys(rooms).forEach(function (k) { rooms[k].forEach(function (r) { if (all.indexOf(r) < 0) all.push(r); }); });
  Core.hiringSharedRooms(H.settings).forEach(function (r) { if (all.indexOf(r.room) < 0) all.push(r.room); });
  return all;
}
function hiringRoomHelp_(H) {
  var shared = Core.sharedRoomsHelp(H.settings, function (k) { return hiringCampus_(H, k); });
  return 'Pick a room at your school. I\'ll confirm it once I check it\'s free.' + (shared ? '\nAlso open to both schools:\n' + shared : '');
}
function hiringSetChoices_(form, slots) {
  var it = form.getItems(FormApp.ItemType.MULTIPLE_CHOICE).filter(function (x) { return x.getTitle() === Core.SLOT_QUESTION; })[0];
  if (!it) return;
  // 2.105.1 (B-04): only when the list changed (the hourly job no longer rewrites the same times on a big season)
  var mc = it.asMultipleChoiceItem(), want = slots.length ? slots.map(Core.slotChoice) : [HIRING_NO_SLOTS], have = mc.getChoices().map(function (c) { return c.getValue(); });
  if (have.join('\n') !== want.join('\n')) mc.setChoiceValues(want);
}
/** The interview form lists exactly the open, bookable slots (run after every booking and slot change). */
function hiringRefreshChoices_(db, year) {
  var rec = hiringForm_(db, year, 'interview'); if (!rec) return 0;
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), open = Core.bookableSlots(H);
  try {
    var form = FormApp.openById(rec['Form ID']);
    hiringSetChoices_(form, open);
    // The room list follows Hiring › Setup › Rooms too (a room you add, or your office).
    var it = form.getItems(FormApp.ItemType.MULTIPLE_CHOICE).filter(function (x) { return x.getTitle() === ROOM_QUESTION; })[0];
    if (it) { var want = hiringRoomChoices_(H).concat([ROOM_ANY]), mc = it.asMultipleChoiceItem(), have = mc.getChoices().map(function (c) { return c.getValue(); });
      if (have.join('|') !== want.join('|')) mc.setChoiceValues(want);
      if (it.getHelpText() !== hiringRoomHelp_(H)) it.setHelpText(hiringRoomHelp_(H)); }
  } catch (e) { console.warn('Could not update the interview form: ' + e.message); }
  return open.length;
}

/* ================================================================ reading the forms */
/** Read the application, reference and interview forms into Applicants, References and bookings.
 * Google is asked for the answers before the lock is taken: with a season of applications that takes long enough to refuse your saves. */
function apiHiringSync(year) {
  var base = dbRead_(['Settings', 'Forms', 'Applicants']), S = Core.settingsMap(base);
  year = year || S['Active School Year'];
  var out = { applications: 0, updated: 0, refs: 0, unmatched: 0, replies: 0, repliesUnmatched: 0, bookings: [], failed: [] }, read = {};
  var marks = hiringMarks_(), noLink = {};
  (base.Applicants || []).forEach(function (a) { if (a['Response ID'] && !a['Response Edit URL']) noLink[a['Response ID']] = 1; });
  var hold = { application: function (r) { return hiringHeld_(r, !hiringSeen_(marks, 'PR_HA_', r), noLink[r.getId()]); }, offer: function (r) { return hiringHeld_(r, !hiringSeen_(marks, 'PR_HO_', r)); },
    reference: function (r) { return hiringHeld_(r, true); }, interview: function (r) { return r; } };
  ['application', 'reference', 'interview', 'offer'].forEach(function (kind) {
    var rec = hiringForm_(base, year, kind); if (!rec) return;
    try { read[kind] = FormApp.openById(rec['Form ID']).getResponses().map(hold[kind]); }
    catch (e) { out.failed.push(HIRING_GROUPS[kind] + ' (' + String(e && e.message || e).slice(0, 80) + ')'); }
  });
  var lock = dbLock_(), db;
  try {
    db = dbReadAll_();
    var touched = {};
    if (read.application) hiringMergeApplications_(db, year, read.application, out, touched);
    if (read.reference) hiringMergeReferences_(db, year, read.reference, out, touched);
    if (read.offer) hiringMergeOffers_(db, year, read.offer, out, touched);
    if (Object.keys(touched).length) { dbBumpRevision_(db); dbWrite_(db, Object.keys(touched).concat(['Settings'])); }
    // B-21: the read marks go in before the lock is let go (after the write: a failed write is read again), so a run that waited for the lock sees them.
    if (out.seen) out.unmarked = !hiringMarkRead_(out.seen);
  } finally { lock.releaseLock(); }
  // the ones already booked are known from one read of the marks, so only new or changed answers open the Sheet
  if (read.interview) read.interview.filter(function (r) { return !(Number(marks['PR_HB_' + r.getId()]) >= r.getTimestamp().getTime()); }).forEach(function (r) { var b = hiringProcessBooking_(r, year); if (b && (b.status === 'booked' || b.status === 'moved')) out.bookings.push(b); });
  db = dbReadAll_();
  var parts = [];
  var fresh = out.applications - (out.setAside || 0);  // 2.29.0 QA: a set-aside application isn't counted twice
  parts.push(fresh ? plural_(fresh, 'new application') : 'No new applications');
  if (out.setAside) parts.push(plural_(out.setAside, 'application') + ' from students already on the crew, set aside (Withdrew)');
  if (out.updated) parts.push(plural_(out.updated, 'edited application'));
  if (out.refs) parts.push(plural_(out.refs, 'reference answer'));
  if (out.bookings.length) parts.push(plural_(out.bookings.length, 'interview booking'));
  if (out.replies) parts.push(plural_(out.replies, 'offer reply', 'offer replies'));
  var msg = parts.join(', ') + '.';
  if (out.unmatched) msg += ' ' + plural_(out.unmatched, 'reference answer') + ' had a code that matches no reference (left out).';
  if (out.repliesUnmatched) msg += ' ' + plural_(out.repliesUnmatched, 'offer reply', 'offer replies') + ' came from someone without an offer (left out; they are read again once you offer them).';
  if (out.failed.length) msg += ' Could not read: ' + out.failed.join('; ') + '.';
  if (out.unmarked) msg += ' ' + HIRING_UNMARKED;
  return Object.assign(viewFor_(db, year), { message: msg, failed: out.failed.length, hiring: { applications: out.applications, updated: out.updated, refs: out.refs, bookings: out.bookings.length, replies: out.replies } });
}
/** B-27: the read marks, tried twice (Google's property store fails now and then); false when both tries fail. */
var HIRING_UNMARKED = 'Google wouldn’t let the app note which answers it read, so the next read takes them again: a change you made in the app to one of them since could go back to the form’s words.';
function hiringMarkRead_(seen) {
  for (var i = 0; i < 2; i++) {
    try { PropertiesService.getScriptProperties().setProperties(seen); return true; } catch (e) { console.warn('Could not remember read responses: ' + e.message); }
  }
  return false;
}
/** Which answers were read before, all at once: { 'PR_HA_<response id>': when }. */
function hiringMarks_() { return PropertiesService.getScriptProperties().getProperties(); }
function hiringStamp_(resp) { return hiringWall_(resp.getTimestamp()).slice(0, 19); }
function hiringSeen_(marks, prefix, resp) { var at = marks[prefix + resp.getId()]; return !!at && at >= hiringStamp_(resp); }
/** One form response with what the merge needs already fetched, so nothing is asked of Google inside the lock. answers false (this version was
 * read before): its answers are fetched only if the merge wants them after all. link: fetch its edit link though the answers aren't wanted. */
function hiringHeld_(resp, answers, link) {
  var id = resp.getId(), ts = resp.getTimestamp(), email = null, items = null, edit = null;
  var held = {
    getId: function () { return id; }, getTimestamp: function () { return ts; },
    getRespondentEmail: function () { if (email === null) email = String(resp.getRespondentEmail() || ''); return email; },
    getItemResponses: function () {
      if (!items) items = resp.getItemResponses().map(function (ir) {
        var title = ir.getItem().getTitle(), v = ir.getResponse();
        return { getItem: function () { return { getTitle: function () { return title; } }; }, getResponse: function () { return v; } };
      });
      return items;
    },
    getEditResponseUrl: function () { if (edit === null) { try { edit = String(resp.getEditResponseUrl() || ''); } catch (e) { edit = ''; /* edits off */ } } return edit; }
  };
  if (answers) { held.getRespondentEmail(); held.getItemResponses(); }
  if (answers || link) held.getEditResponseUrl();
  return held;
}
function plural_(n, w, many) { return n + ' ' + (n === 1 ? w : many || w + 's'); }
function hiringAnswers_(resp, spec) {
  var byTitle = {}, other = [];
  // A title that names the staff email domain or the district still matches after either changes.
  var plain = function (t) { return String(t).replace(/\(ends in @[^)]*\)/, '').replace(/^(Reference 1 )\([^)]*teacher or staff\)/, '$1(teacher or staff)').trim(); };
  spec.forEach(function (q) { if (q.title) { byTitle[q.title] = q; byTitle[plain(q.title)] = byTitle[plain(q.title)] || q; } });
  var o = {};
  resp.getItemResponses().forEach(function (ir) {
    var t = ir.getItem().getTitle(), v = ir.getResponse(), q = byTitle[t] || byTitle[plain(t)];
    if (Array.isArray(v)) v = v.join(', ');
    v = String(v === null || v === undefined ? '' : v).trim();
    if (q && q.key) o[q.key] = v; else if (v) other.push(t + ': ' + v);
  });
  o._other = other.join('\n').slice(0, 5000);
  return o;
}
function hiringMergeApplications_(db, year, responses, out, touched) {
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), spec = Core.hiringFormSpec({ season: H.season, staffDomain: H.opt.staffDomain });
  var schoolByName = {}; (db.Campuses || []).forEach(function (c) { schoolByName[Core.norm(c['Campus Name'])] = c.School; });
  db.Applicants = db.Applicants || []; db.References = db.References || [];
  var byResp = {}; db.Applicants.forEach(function (a) { if (a['Response ID']) byResp[a['Response ID']] = a; });
  var now = hiringNow_(), marks = hiringMarks_();  // read inside the lock, so a run that waited for it sees what the other one marked
  responses.forEach(function (r) {
    var id = r.getId(), at = hiringStamp_(r);
    var cur = byResp[id];
    // Already read this version? Remembered per response, so an edit made in the app can't hide a newer form answer.
    var seenKey = 'PR_HA_' + id, seenAt = marks[seenKey];
    // 2.105.1 (B-04): an application set aside as "Already on the crew" that you brought back to Applied was never checked (no references, no queue):
    // check it now, as a new one would be, without waiting for the student to edit the form.
    var broughtBack = cur && cur.Stage === 'Applied' && (cur['Ref 1 Name'] || cur['Ref 1 Email'] || cur['Ref 2 Name'] || cur['Ref 2 Email']) &&
      !db.References.some(function (x) { return x['Applicant Key'] === cur['Applicant Key']; });
    if (cur && seenAt && seenAt >= at && !broughtBack) {  // this version, or an older copy read after a newer one
      var link = cur['Response Edit URL'] ? '' : r.getEditResponseUrl();
      if (link) { cur['Response Edit URL'] = link; touched.Applicants = 1; }  // only fill in a missing edit link
      return;
    }
    var ans = hiringAnswers_(r, spec);
    var fields = { 'School Email': String(r.getRespondentEmail() || '').toLowerCase().trim() };
    ['First Name', 'Last Name', 'Personal Email', 'Has Work Experience', 'Work Experience', 'Activities', 'Availability', 'Transportation', 'Film Classes', 'Video Experience', 'Software', 'Fast Paced', 'Motivation', 'Portfolio',
      'Ref 1 Name', 'Ref 1 Relationship', 'Ref 1 Email', 'Ref 2 Name', 'Ref 2 Relationship', 'Ref 2 Email'].forEach(function (k) { if (k in ans) fields[k] = /Email/.test(k) ? ans[k].toLowerCase() : ans[k]; });
    if ('School' in ans) fields.School = schoolByName[Core.norm(ans.School)] || ans.School;
    if ('Graduation Year' in ans) fields['Graduation Year'] = Number(ans['Graduation Year']) || ans['Graduation Year'];
    fields['Other Answers'] = ans._other;
    var edit = r.getEditResponseUrl();
    out.seen = out.seen || {}; out.seen[seenKey] = at;
    if (!cur) {
      var key = hiringNextKey_(db, 'Applicants');
      cur = Object.assign({ 'Applicant Key': key, 'School Year': year, 'Hiring For': H.forYear, 'Response ID': id, 'Applied At': at, Stage: 'Applied', 'Stage Reason': '', 'Stage At': now, Notes: '' }, fields);
      db.Applicants.push(cur); byResp[id] = cur; out.applications++;
      // 2.29.0 (decision 896): a student already on the crew never needs to apply again; set aside, nothing sent, no reference requests.
      var onCrew = Core.crewReapplicant(db, cur);
      if (onCrew) { cur.Stage = 'Withdrew'; cur['Stage Reason'] = Core.CREW_REAPPLY_REASON; cur.Notes = 'Set aside: ' + (onCrew['Scheduling Name'] || 'this student') + ' is already on the crew. Change the stage to bring it back.'; out.setAside = (out.setAside || 0) + 1; }
    } else if (broughtBack && seenAt && seenAt >= at) {
      // bug-check: nothing new from the form, so your edits in the app stay (only the check, the queue and the references run)
    } else {
      var changed = Object.keys(fields).some(function (k) { return String(cur[k] === undefined ? '' : cur[k]) !== String(fields[k]); });
      Object.assign(cur, fields);
      if (changed) out.updated++;
    }
    cur['Response Edit URL'] = edit;
    cur['Updated At'] = at;
    var ruleOpt = { staffDomain: H.opt.staffDomain, studentDomain: H.opt.studentDomain, season: H.season };
    var issues = Core.hiringIssues(cur, ruleOpt);
    // Rule Check keeps only what the page can't work out itself (a reference that is the student's personal email).
    // Everything else the page checks live, so a setting you change later never leaves stale problems behind.
    var pageSees = Core.hiringIssues(Object.assign({}, cur, { 'Personal Email': '' }), ruleOpt).map(function (i) { return i.text; });
    cur['Rule Check'] = issues.filter(function (i) { return pageSees.indexOf(i.text) < 0; }).map(function (i) { return i.text; }).join('\n');
    if (!issues.length && (cur.Stage === 'Applied' || cur.Stage === 'Needs fix') && H.opt.autoQueue) {
      if (cur.Stage === 'Needs fix') cur['Stage Reason'] = 'Fixed ' + Core.fmtDate(at);
      cur.Stage = 'Eligible'; cur['Stage At'] = now;
    } else if (!issues.length && cur.Stage === 'Needs fix') { cur.Stage = 'Applied'; cur['Stage Reason'] = 'Fixed ' + Core.fmtDate(at); cur['Stage At'] = now; }
    if (cur.Stage === 'Withdrew' && cur['Stage Reason'] === Core.CREW_REAPPLY_REASON) { touched.Applicants = 1; return; }  // 896: no rule check, no queue, no references
    hiringSyncRefs_(db, year, cur);
    touched.Applicants = 1; touched.References = 1;
  });
}
/** Keep the two reference rows in step with the application. A reference you already asked keeps its row;
 * if the student changes that reference, the old row becomes Replaced and a new one is added. */
function hiringSyncRefs_(db, year, a) {
  [1, 2].forEach(function (n) {
    var name = String(a['Ref ' + n + ' Name'] || ''), email = String(a['Ref ' + n + ' Email'] || '').toLowerCase(), rel = String(a['Ref ' + n + ' Relationship'] || '');
    if (!name && !email) return;
    var mine = db.References.filter(function (r) { return r['Applicant Key'] === a['Applicant Key'] && Number(r.Slot) === n && r.Status !== 'Replaced'; })[0];
    if (mine && String(mine.Email).toLowerCase() === email) { mine.Name = name; mine.Relationship = rel; return; }
    if (mine && mine.Status === 'Not sent') { mine.Name = name; mine.Email = email; mine.Relationship = rel; mine['Form Link'] = ''; mine['Updated At'] = hiringNow_(); return; }
    if (mine) { mine.Status = 'Replaced'; mine['Updated At'] = hiringNow_(); }
    var key = hiringNextKey_(db, 'References');
    db.References.push({ 'Reference Key': key, 'School Year': year, 'Applicant Key': a['Applicant Key'], Slot: n, Name: name, Relationship: rel, Email: email,
      Code: key + '-' + hiringCode_(), Status: 'Not sent', 'Requested At': '', 'Reminded At': '', 'Student Asked At': '', 'Replied At': '',
      Reliability: '', 'Work Ethic': '', Teamwork: '', Comment: '', 'Form Link': '', Notes: '', 'Updated At': hiringNow_() });
  });
}
/** Six random letters/digits, so a reference code can't be guessed from its neighbour. */
function hiringCode_() {
  var s = ''; while (s.length < 6) s += Math.floor(Math.random() * 36).toString(36);
  return s.toUpperCase();
}
function hiringMergeReferences_(db, year, responses, out, touched) {
  var byCode = {}; (db.References || []).forEach(function (r) { if (r.Code && r.Status !== 'Replaced') byCode[String(r.Code).toUpperCase().replace(/\s+/g, '')] = r; });
  var byTitle = {}; Core.REF_FORM.forEach(function (q) { byTitle[q.title] = q.key; });
  responses.forEach(function (resp) {
    var o = {}; resp.getItemResponses().forEach(function (ir) { var k = byTitle[ir.getItem().getTitle()]; if (k) o[k] = String(ir.getResponse() === null ? '' : ir.getResponse()).trim(); });
    var ref = byCode[String(o.code || '').toUpperCase().replace(/\s+/g, '')];
    if (!ref) { out.unmatched++; return; }
    var at = hiringWall_(resp.getTimestamp()).slice(0, 19);
    if (ref['Replied At'] && String(ref['Replied At']) >= at) return;
    ref.Reliability = Number(o.Reliability) || ''; ref['Work Ethic'] = Number(o['Work Ethic']) || ''; ref.Teamwork = Number(o.Teamwork) || '';
    ref.Comment = (o.recommend ? 'Recommends: ' + o.recommend + (o.Comment ? '\n' : '') : '') + (o.Comment || '');
    ref.Status = /don't know them/i.test(o.recommend || '') ? 'Declined' : 'Replied';
    ref['Replied At'] = at; ref['Updated At'] = hiringNow_();
    out.refs++; touched.References = 1;
  });
}

/** Offer replies (2.7.0): matched by the school email the student signed in with, for someone you offered a place.
 * Accept or decline moves the stage; the phone, student ID and personal email go to hidden columns. An edited
 * reply (a change of mind) is read again. */
function hiringMergeOffers_(db, year, responses, out, touched) {
  var byEmail = {};
  (db.Applicants || []).forEach(function (a) { if (a['School Year'] === year && a['School Email']) byEmail[String(a['School Email']).toLowerCase().trim()] = a; });
  var byTitle = {}; Core.OFFER_FORM.forEach(function (q) { if (q.title) byTitle[q.title] = q.key; });
  var marks = hiringMarks_(), now = hiringNow_();
  responses.forEach(function (resp) {
    var at = hiringStamp_(resp), seenKey = 'PR_HO_' + resp.getId(), seenAt = marks[seenKey];
    if (seenAt && seenAt >= at) return;  // this version (or a newer one) is already in
    var email = String(resp.getRespondentEmail() || '').toLowerCase().trim(), a = byEmail[email];
    // Only someone you offered a place (or who already answered) counts; anyone else is read again later.
    if (!a || ['Offer', 'Accepted', 'Declined', 'On roster'].indexOf(a.Stage) < 0) { out.repliesUnmatched++; return; }
    var o = {}; resp.getItemResponses().forEach(function (ir) { var k = byTitle[ir.getItem().getTitle()]; if (k) o[k] = String(ir.getResponse() === null ? '' : ir.getResponse()).trim(); });
    var reply = Core.offerReply(o.Reply); if (!reply) { out.repliesUnmatched++; return; }
    a.Reply = reply; a['Replied At'] = at;
    if (reply === 'Accepted') {
      if (o.Phone && Core.phoneOk(o.Phone)) a.Phone = Core.phoneFmt(o.Phone).slice(0, 40);
      if (o['District Student ID'] && Core.STUDENT_ID_RE.test(o['District Student ID'])) a['District Student ID'] = o['District Student ID'];
      if (o['Personal Email'] && EMAIL_RE.test(o['Personal Email'])) a['Personal Email'] = o['Personal Email'].toLowerCase();
      if ('Preferred Name' in o) a['Preferred Name'] = o['Preferred Name'].slice(0, 60);
      if (a['Student Key']) {  // already on the roster: an edited reply keeps the roster in step
        var stu = (db.Students || []).filter(function (x) { return x['Student Key'] === a['Student Key']; })[0];
        if (stu) { ['Phone', 'District Student ID', 'Personal Email'].forEach(function (f) { if (a[f]) stu[f] = a[f]; }); touched.Students = 1; }
      }
      if (a.Stage === 'Offer' || a.Stage === 'Declined') { a.Stage = 'Accepted'; a['Stage At'] = now; a['Stage Reason'] = 'Accepted on the reply form ' + Core.fmtDate(at); }
    } else if (a.Stage !== 'On roster') {  // already on the roster: the reply is kept and flagged on Offers, the stage stays
      a.Stage = 'Declined'; a['Stage At'] = now; a['Stage Reason'] = ('Declined on the reply form' + (o['Decline Note'] ? ': ' + o['Decline Note'].replace(/\s+/g, ' ') : '')).slice(0, 300);
    }
    a['Updated At'] = now;
    out.seen = out.seen || {}; out.seen[seenKey] = at;
    out.replies++; touched.Applicants = 1;
  });
}

/* ================================================================ emails to applicants */
/** Addresses on file for one applicant: school email, plus personal when wanted. The page never sees them. */
/** Personal emails too, unless Settings › Hiring Email Personal Too is FALSE (decision 88). */
function hiringPersonal_(S) { return !Core.offWord((S || {})['Hiring Email Personal Too']); }
function hiringAddresses_(a, personal) {
  var out = [], s = String(a['School Email'] || '').toLowerCase().trim(), p = String(a['Personal Email'] || '').toLowerCase().trim();
  if (EMAIL_RE.test(s)) out.push(s);
  if (personal && EMAIL_RE.test(p) && out.indexOf(p) < 0) out.push(p);
  return out;
}
/** Send one email per applicant: [{applicant, subject, body}]. kind: fix | invite | ask | update | custom | offer | letter | nextsteps (2.8.0).
 * The server fills {editLink} and records what was sent (stage, dates) for the ones that went out. */
function apiHiringEmail(p) {
  ownerOnly_();
  p = p || {};
  var kinds = ['fix', 'invite', 'ask', 'update', 'custom', 'offer', 'letter', 'nextsteps'];
  if (kinds.indexOf(p.kind) < 0) throw new Error('Unknown email.');
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), byKey = {};
  hiringOnboardRows_(db, year).forEach(function (a) { byKey[a['Applicant Key']] = a; });  // 2.32.0 bug-check: a hire carried over from an earlier year's hiring is on the list too (same rows as the screens)
  var personal = p.personal === true && hiringPersonal_(S);  // 2.32.0 bug-check: personal emails only when the send says so (a send with no tick is school email only)
  var quota = MailApp.getRemainingDailyQuota(), sent = [], skipped = [], failed = '', done = {};
  var FIX_OK = ['Applied', 'Eligible', 'Needs fix'];
  // Not-selected letters wait until every offer is answered, unless you said to send anyway (#172).
  if (p.kind === 'letter' && !p.override && H.lettersLocked) throw new Error(plural_(H.openOffers.length, 'offer') + ' still waiting for an answer. Letters go out once every offer is answered (or press Send anyway).');
  var replyBy = Core.isDate(String(p.replyBy || '')) ? String(p.replyBy) : '';
  (p.messages || []).forEach(function (m) {
    if (done[m.applicant]) return;  // one email per applicant per send
    done[m.applicant] = 1;
    var a = byKey[m.applicant];
    if (!a || failed) { skipped.push(m.applicant); return; }
    // Never an invite to someone already booked, interviewed or closed, nor an update to a closed applicant (same rule as the page).
    if (p.kind === 'invite' && ['Applied', 'Eligible', 'Needs fix', 'Invited'].indexOf(a.Stage) < 0) { skipped.push(m.applicant); return; }
    if ((p.kind === 'update' || p.kind === 'fix') && Core.HIRING_CLOSED.indexOf(a.Stage) >= 0) { skipped.push(m.applicant); return; }  // 2.32.0 bug-check: no fix request to a closed applicant
    if (p.kind === 'offer' && a.Stage !== 'Offer') { skipped.push(m.applicant); return; }  // only someone you set to Offer
    if (p.kind === 'letter' && (a.Stage !== 'Not selected' || (a['Letter Sent At'] && !p.again))) { skipped.push(m.applicant); return; }
    if (p.kind === 'nextsteps' && (['Accepted', 'On roster'].indexOf(a.Stage) < 0 || (a['Next Steps Sent At'] && !p.again))) { skipped.push(m.applicant); return; }  // 2.8.0: hires only, once
    var to = hiringAddresses_(a, personal);
    if (!to.length || to.length > quota) { skipped.push(m.applicant); return; }
    var body = String(m.body || '').slice(0, 20000), edit = String(a['Response Edit URL'] || '');
    if (/\{editLink\}/.test(body) && !edit) { skipped.push(m.applicant); return; }  // a fix request without its link is no use
    body = body.replace(/\{editLink\}/g, edit);
    try { MailApp.sendEmail({ to: to.join(','), subject: subjectLine_(m.subject), body: body, name: H.opt.fromName || 'PiRaiders' }); }
    catch (e) { failed = Core.noAddresses(e.message || String(e)); skipped.push(m.applicant); return; }
    quota -= to.length; sent.push(m.applicant);
  });
  var view = null;
  var unrecorded = false;
  if (sent.length && p.kind !== 'custom' && p.kind !== 'update') {
    var lock = dbLockAfterSend_(3, 60000);
    if (!lock) unrecorded = true; else try {
      db = dbReadAll_();
      var now = hiringNow_(), off = Core.daysOffSet(S['Hiring Days Off']);
      var fixDue = Core.addSchoolDays(now, H.opt.fixDays, off);
      sent.forEach(function (k) {
        var a = (db.Applicants || []).filter(function (x) { return x['Applicant Key'] === k; })[0]; if (!a) return;
        if (p.kind === 'fix') {
          // A fix request can go out at any stage (#116). Before the interview it also moves them to Needs fix;
          // later on their stage stays, and the Overview flags an offer with something still unfixed.
          a['Fix Requested At'] = now; a['Fix Due'] = fixDue;
          if (FIX_OK.indexOf(a.Stage) >= 0) { a.Stage = 'Needs fix'; a['Stage At'] = now; a['Stage Reason'] = 'Fix requested'; }
        }
        if (p.kind === 'invite') { if (['Applied', 'Eligible', 'Needs fix'].indexOf(a.Stage) >= 0) { a.Stage = 'Invited'; a['Stage At'] = now; a['Stage Reason'] = ''; } a['Invited At'] = now; }
        if (p.kind === 'offer') { a['Offer Sent At'] = now; a['Reply By'] = replyBy || Core.addSchoolDays(now, H.opt.replyDays, off); }
        if (p.kind === 'letter') a['Letter Sent At'] = now;
        if (p.kind === 'nextsteps') a['Next Steps Sent At'] = now;
        if (p.kind === 'ask') (db.References || []).forEach(function (r) { if (r['Applicant Key'] === k && (p.refs || []).indexOf(r['Reference Key']) >= 0) { r['Student Asked At'] = now; r['Updated At'] = now; } });
      });
      dbBumpRevision_(db);
      dbWrite_(db, ['Applicants', 'References', 'Settings']);
      try { dbAppendLog_([{ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + '903', 'Batch ID': 'HIRING-EMAIL', Timestamp: now, User: Session.getActiveUser().getEmail() || 'you', 'School Year': year,
        Action: 'Edit', Table: 'Applicants', 'Record Key': sent.join(' '), Summary: { fix: 'Fix request', invite: 'Interview invite', ask: 'Reference check-in', offer: 'Offer', letter: 'Not-selected letter', nextsteps: 'Next steps' }[p.kind] + ' emailed to ' + plural_(sent.length, 'applicant'), Before: '', After: '' }]); }
      catch (e) { console.error('Change Log write failed: ' + e.message); }
    } finally { lock.releaseLock(); }
    view = viewFor_(db, year);
  }
  var msg = 'Sent ' + plural_(sent.length, 'email') + (personal ? ' (school and personal emails)' : '') + (skipped.length ? '; skipped ' + skipped.length + ' (no email on file, no edit link yet, or the daily limit).' : '.');
  if (failed) msg = 'Sent ' + sent.length + ', then Google said: ' + failed + ' Check your Sent folder before trying again.';
  if (unrecorded) msg = 'Sent ' + plural_(sent.length, 'email') + ', but another save kept the app from recording it. Don’t send again: reload, and set their stage by hand if it didn’t change.';
  return Object.assign(view || {}, { sent: sent.length, skipped: skipped, message: msg });
}
/** How many applicants have a personal email on file (counts only). */
function apiHiringCounts(p) {
  var want = {}; ((p && p.applicants) || []).forEach(function (k) { want[k] = 1; });
  var out = { applicants: 0, school: 0, personal: 0, editLinks: 0 };
  (dbRead_(['Applicants']).Applicants || []).forEach(function (a) {
    if (!want[a['Applicant Key']]) return;
    out.applicants++;
    if (EMAIL_RE.test(String(a['School Email'] || '').trim())) out.school++;
    if (EMAIL_RE.test(String(a['Personal Email'] || '').trim())) out.personal++;
    if (a['Response Edit URL']) out.editLinks++;
  });
  return out;
}

/* ================================================================ reference links */
/** Pre-filled reference form links for these references (the form is built the first time). */
function apiHiringRefLinks(p) {
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'];
  if (!hiringForm_(db, year, 'reference')) { apiHiringBuildForm({ kind: 'reference', year: year }); db = dbReadAll_(); }
  var rec = hiringForm_(db, year, 'reference'), form = FormApp.openById(rec['Form ID']);
  var items = {}; form.getItems().forEach(function (it) { items[it.getTitle()] = it; });
  var t = function (key) { var q = Core.REF_FORM.filter(function (x) { return x.key === key; })[0]; return items[q.title]; };
  var apps = {}; (db.Applicants || []).forEach(function (a) { apps[a['Applicant Key']] = a; });
  var links = {}, want = p.keys || [];
  (db.References || []).forEach(function (r) {
    if (want.indexOf(r['Reference Key']) < 0) return;
    var a = apps[r['Applicant Key']] || {}, resp = form.createResponse();
    [['code', r.Code], ['student', (a['First Name'] + ' ' + a['Last Name']).trim()], ['name', r.Name], ['relation', r.Relationship]].forEach(function (x) {
      var it = t(x[0]); if (it && x[1]) resp.withItemResponse(it.asTextItem().createResponse(String(x[1])));
    });
    links[r['Reference Key']] = resp.toPrefilledUrl();
  });
  var lock = dbLock_(60000);
  try {
    db = dbReadAll_();
    var n = 0;
    (db.References || []).forEach(function (r) { if (links[r['Reference Key']] && r['Form Link'] !== links[r['Reference Key']]) { r['Form Link'] = links[r['Reference Key']]; n++; } });
    if (n) { dbBumpRevision_(db); dbWrite_(db, ['References', 'Settings']); }
  } finally { lock.releaseLock(); }
  return Object.assign(viewFor_(db, year), { links: links, form: rec['Responder URL'] });
}

/* ================================================================ interview bookings */
/** Book (or move) the student who sent this sign-up response. Safe to run twice for the same response. */
function hiringProcessBooking_(resp, year) {
  var props = PropertiesService.getScriptProperties(), id = resp.getId(), stamp = String(resp.getTimestamp().getTime());
  var seen = function () { var v = props.getProperty('PR_HB_' + id); return !!v && Number(v) >= Number(stamp); };  // this version or a newer one is done
  if (seen()) return null;
  var email = String(resp.getRespondentEmail() || '').toLowerCase().trim(), choice = '', room = '', note = '';
  resp.getItemResponses().forEach(function (ir) {
    var t = ir.getItem().getTitle(), v = String(ir.getResponse() || '').trim();
    if (t === Core.SLOT_QUESTION) choice = v; else if (t === ROOM_QUESTION) room = v; else if (/^Anything I should know/.test(t)) note = v.replace(/\s*\n\s*/g, ' ').slice(0, 990);
  });
  var slotKey = Core.slotFromChoice(choice), res = null, cancelAfter = '', lock = dbLock_(60000);
  try {
    if (seen()) return null;  // the form trigger and the hourly run both got here, or an older copy arrived late: only one confirms
    var db = dbReadAll_(), S = Core.settingsMap(db);
    year = year || S['Active School Year'];
    var H = Core.hiringModel(db, { year: year, now: hiringNow_() });
    var a = H.applicants.filter(function (x) { return x.email === email && !x.closed; })[0];
    var gone = !a && H.applicants.some(function (x) { return x.email === email; });
    var row = (db['Interview Slots'] || []).filter(function (s) { return s['Slot Key'] === slotKey && (s['School Year'] === year || !s['School Year']); })[0];
    var now = hiringNow_(), pref = room === ROOM_ANY ? '' : room;
    if (!a) res = { status: gone ? 'closed' : 'unknown' };
    else if (!slotKey || !row) res = { status: 'noslot', applicant: a.key, none: choice === HIRING_NO_SLOTS || !choice };
    else if (row['Applicant Key'] === a.key && row.Status === 'Booked') {
      // Same time, maybe a new room choice or note (an edited response).
      var changed = String(row['Room Preference'] || '') !== pref || Core.slotNote(row.Notes) !== note;
      if (changed) {
        var oldPref = String(row['Room Preference'] || '');
        if (!row['Room Confirmed'] && (!row.Room || row.Room === oldPref)) row.Room = pref;  // a room you picked stays
        row['Room Preference'] = pref; row.Notes = Core.slotWithNote(row.Notes, note); row['Updated At'] = now;
        dbBumpRevision_(db); dbWrite_(db, ['Interview Slots', 'Settings']);
      }
      res = { status: 'same', applicant: a.key, slot: slotKey, changed: changed };
    }
    else if (row.Status !== 'Open' || Core.bookableSlots(H, a.key).map(function (s) { return s.key; }).indexOf(slotKey) < 0) res = { status: 'taken', applicant: a.key, slot: slotKey };
    else {
      var old = (db['Interview Slots'] || []).filter(function (s) { return s['Applicant Key'] === a.key && s.Status === 'Booked' && (s['School Year'] === year || !s['School Year']); })[0];
      if (old) {
        // A move keeps the same calendar event, so Outlook and the student get one update instead of a cancel and a new invite.
        if (old['Calendar Event ID']) {
          if (row['Calendar Event ID'] && row['Calendar Event ID'] !== old['Calendar Event ID'] && hiringCalendarOk_()) {
            // This time still has the previous student's invite: cancel it (after the lock, 2.9.3), or it would be lost.
            cancelAfter = row['Calendar Event ID'];
          }
          row['Calendar Event ID'] = old['Calendar Event ID']; row['Invite Sent'] = a.key + ':moved';  // theirs, and out of date until the update goes
        }
        old['Calendar Event ID'] = ''; old['Invite Sent'] = '';
        if (!old['Room Confirmed'] && (!old.Room || old.Room === old['Room Preference'])) old.Room = '';  // a room you picked stays
        old.Status = 'Open'; old['Applicant Key'] = ''; old['Booked At'] = ''; old['Room Preference'] = ''; old['Reminder Sent At'] = ''; old['Updated At'] = now;
        old.Notes = Core.slotWithNote(old.Notes, '');  // the student's note goes with them, never to the next booker
      }
      row.Status = 'Booked'; row['Applicant Key'] = a.key; row['Booked At'] = now; row['Updated At'] = now; row['Reminder Sent At'] = '';
      row['Room Preference'] = pref;
      if (!row.Room && row['Room Preference']) { row.Room = row['Room Preference']; row['Room Confirmed'] = false; }
      row.Notes = Core.slotWithNote(row.Notes, note);
      var ap = db.Applicants.filter(function (x) { return x['Applicant Key'] === a.key; })[0];
      if (['Eligible', 'Invited', 'Applied'].indexOf(ap.Stage) >= 0) { ap.Stage = 'Booked'; ap['Stage At'] = now; ap['Stage Reason'] = ''; }
      dbBumpRevision_(db);
      dbWrite_(db, ['Interview Slots', 'Applicants', 'Settings']);
      res = { status: old ? 'moved' : 'booked', applicant: a.key, slot: slotKey, from: old ? old['Slot Key'] : '' };
    }
    // Not on file yet (the application may sync later): leave it unmarked so the next hourly run tries again.
    if (res.status !== 'unknown') props.setProperty('PR_HB_' + id, stamp);
  } finally { lock.releaseLock(); }
  if (cancelAfter) { try { Calendar.Events.remove('primary', cancelAfter, { sendUpdates: 'all' }); } catch (e) { if (!hiringGone_(e)) Logger.log('Leftover invite not cancelled: ' + e.message); } }
  if (res.status === 'unknown') return res;
  if (res.status === 'closed' || (res.status === 'noslot' && res.none)) return res;
  // Re-sent with the same time: still a confirmation every time (your call on #112); the invite updates only if something changed.
  if (res.status === 'same' && res.changed) hiringSyncCalendar_(year, [res.slot]);
  var db2 = dbReadAll_(), H2 = Core.hiringModel(db2, { year: year, now: hiringNow_() }), app = H2.byKey[res.applicant];
  var arow = (db2.Applicants || []).filter(function (x) { return x['Applicant Key'] === res.applicant; })[0];
  var sign = hiringForm_(db2, year, 'interview'), vars = hiringVars_(H2, app, H2.slotByKey[res.slot], sign);
  var tpl = Core.hiringText(H2.settings, res.status === 'taken' || res.status === 'noslot' ? 'Slot taken' : 'Interview confirmation');
  // Always the addresses on file (school, plus personal), never whoever happened to submit.
  var to = arow ? hiringAddresses_(arow, hiringPersonal_(H2.settings)) : [];
  if (to.length) {
    var bbody = Core.fillText(tpl.body, vars); if (res.status !== 'taken' && res.status !== 'noslot') bbody = Core.hiringReminderWords(H2, bbody);  // 2.25.1: no promise of a reminder that is off
    try { MailApp.sendEmail({ to: to.join(','), subject: Core.fillText(tpl.subject, vars), body: bbody, name: H2.opt.fromName }); }
    catch (e) { console.error('Could not email the booking: ' + e.message); }
  }
  if (res.status === 'booked' || res.status === 'moved') hiringSyncCalendar_(year, [res.slot].concat(res.from ? [res.from] : []));
  if (res.status !== 'same') hiringRefreshChoices_(dbReadAll_(), year);
  return res;
}
function hiringVars_(H, a, slot, signRec) {
  return { first: a ? a.first : '', student: a ? a.name : '', when: slot ? Core.slotText(slot, { where: false }) : '', where: slot ? (slot.room ? 'Room: ' + slot.room + (slot.roomOk ? '' : ' (I\'ll confirm the room)') : slot.pref ? 'Room: ' + slot.pref + ' (requested; I\'ll confirm it)' : 'Room: I\'ll email you the room') + (slot.place ? ', ' + slot.place : slot.school ? ', ' + hiringCampus_(H, slot.school) : '') : '',
    signupLink: signRec ? signRec['Responder URL'] : '', signature: H.opt.fromName, pickBy: Core.fmtDate(Core.hiringPickBy(H)), day: slot ? Core.dayWord(H.today, slot.date) : '', length: Core.hiringLengthWords(H), notice: H.opt.notice + ' hour' + (H.opt.notice === 1 ? '' : 's') };  // 2.83.1 (Fix now #11)
}
function hiringCampus_(H, school) {
  if (!H._campus) { H._campus = {}; (dbRead_(['Campuses']).Campuses || []).forEach(function (c) { H._campus[c.School] = c['Campus Name']; }); }
  return H._campus[school] || school;
}
/** The installable trigger on the interview form (instant booking) and the hourly hiring tick. */
function hiringTriggers_(on) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'hiringOnSubmit_' || t.getHandlerFunction() === 'hiringTick_') ScriptApp.deleteTrigger(t); });
  if (!on) return;
  var db = dbRead_(['Settings', 'Forms']), rec = hiringForm_(db, Core.settingsMap(db)['Active School Year'], 'interview');
  if (rec) ScriptApp.newTrigger('hiringOnSubmit_').forForm(rec['Form ID']).onFormSubmit().create();
  ScriptApp.newTrigger('hiringTick_').timeBased().everyHours(1).create();
  hiringTriggersTidy_();
}
/** B-27: two presses at once (or a run from before) can leave two of a kind: keep the oldest of each, so one hourly run and one booking run. */
function hiringTriggersTidy_() {
  var by = {};
  ScriptApp.getProjectTriggers().forEach(function (t) { var h = t.getHandlerFunction(); if (h === 'hiringOnSubmit_' || h === 'hiringTick_') (by[h] = by[h] || []).push(t); });
  Object.keys(by).forEach(function (h) {
    by[h].sort(function (a, b) { return String(a.getUniqueId()).localeCompare(String(b.getUniqueId()), 'en', { numeric: true }); }).slice(1)
      .forEach(function (t) { try { ScriptApp.deleteTrigger(t); } catch (e) { /* the other press took it */ } });
  });
}
function apiHiringAutomation(p) {
  ownerOnly_();  // 2.25.1 bug-check: the starter's api() doesn't check, and this changes triggers before any Sheet read
  hiringTriggers_(!!(p && p.on));
  var on = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'hiringTick_'; });
  return { on: on, message: on ? 'Automatic bookings and reminders are on.' : 'Automatic bookings and reminders are off.' };
}
function apiHiringAutomationState() { ownerOnly_(); return { on: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'hiringTick_'; }) }; }
function hiringOnSubmit_(e) { ensureTabs_(); if (e && e.response) hiringProcessBooking_(e.response, ''); }
/** The hourly hiring run (gas/Hourly.gs has its jobs). */
function hiringTick_() {
  var started = Date.now();
  ensureTabs_();
  try { hiringTriggersTidy_(); } catch (e) { console.warn('Hiring triggers: ' + e.message); }
  hourlyRun_('PR_HOURLY_HIRING', HIRING_JOBS, started);
}
function hiringReminders_(year) {
  var db = dbReadAll_(), S = Core.settingsMap(db); year = year || S['Active School Year'];
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), hour = Number(H.now.slice(11, 13));
  if (hour < H.opt.reminderHour) return 0;
  var tomorrow = Core.hiringReminderFor(H), sign = hiringForm_(db, year, 'interview'), sent = [], late = [];  // 2.22.0 (decision 632): the day before, the school day before, or off
  // 2.25.1 bug-check: a script property marks each reminder the moment it goes, so a busy lock afterwards never sends it twice.
  var props = PropertiesService.getScriptProperties(), remKey = function (s) { return 'PR_HR_' + s.key + '_' + s.date; };
  H.slots.forEach(function (s) { if (!s.reminded && props.getProperty(remKey(s))) late.push(s.key); });
  if (!tomorrow && !late.length) return 0;
  H.slots.forEach(function (s) {
    if (!tomorrow || s.status !== 'Booked' || !Core.hiringRemindsOn(H, s.date) || s.reminded || props.getProperty(remKey(s)) || !H.byKey[s.applicant] || H.byKey[s.applicant].closed) return;
    if (s.bookedAt && Core.dtMin(H.now) - Core.dtMin(s.bookedAt.slice(0, 16)) < 12 * 60) return;  // the confirmation just went out
    var arow = (db.Applicants || []).filter(function (x) { return x['Applicant Key'] === s.applicant; })[0], to = hiringAddresses_(arow, hiringPersonal_(S));
    if (!to.length) return;
    var tpl = Core.hiringText(S, 'Interview reminder'), vars = hiringVars_(H, H.byKey[s.applicant], s, sign);
    try { MailApp.sendEmail({ to: to.join(','), subject: Core.fillText(tpl.subject, vars), body: Core.fillText(tpl.body, vars), name: H.opt.fromName }); sent.push(s.key); props.setProperty(remKey(s), '1'); }
    catch (e) { console.error('Reminder failed: ' + e.message); }
  });
  if (!sent.length && !late.length) return 0;
  var lock = dbLockAfterSend_(2, 60000); if (!lock) return sent.length;  // the marks above stop a second reminder; the column is written next time
  var done = sent.concat(late);
  try {
    db = dbReadAll_();
    var now = hiringNow_();
    (db['Interview Slots'] || []).forEach(function (r) { if (done.indexOf(r['Slot Key']) >= 0) r['Reminder Sent At'] = now; });
    dbBumpRevision_(db); dbWrite_(db, ['Interview Slots', 'Settings']);
  } finally { lock.releaseLock(); }
  H.slots.forEach(function (s) { if (done.indexOf(s.key) >= 0) props.deleteProperty(remKey(s)); });
  return sent.length;
}

/* ================================================================ calendar invites */
/** After you change slots in the app (time, room, cancel), bring the calendar invites and the
 * interview form in step. Booked slots get one event each (you in Outlook + the student); confirmed
 * rooms get one heads-up per day and room for that room's staff. Google sends the updates. */
function apiHiringCalendar(p) {
  p = p || {};
  var year = p.year || Core.settingsMap(dbRead_(['Settings']))['Active School Year'];
  var r = hiringSyncCalendar_(year, p.slots || null);
  hiringRefreshChoices_(dbReadAll_(), year);
  return Object.assign(viewFor_(dbReadAll_(), year), r);
}
/** Calendar says the event no longer exists (deleted by hand in Calendar or Outlook). */
function hiringGone_(e) { return /\b(404|410)\b|not found|deleted/i.test(String(e && e.message || e)); }
function hiringCalendarOk_() { return typeof Calendar !== 'undefined' && Calendar.Events; }
function hiringEventBody_(H, slot, a) {
  var tz = H.tz, guests = [];
  if (H.opt.inviteTo && Core.EMAIL_OK.test(H.opt.inviteTo)) guests.push({ email: H.opt.inviteTo.toLowerCase() });
  if (a && a.email && Core.EMAIL_OK.test(a.email)) guests.push({ email: a.email });
  var tx = Core.inviteText(H, slot, a);  // 2.22.0 (decision 635): Settings › Hiring › Emails and signature › Calendar invite
  return { summary: tx.summary, location: [slot.room ? slot.room + (slot.roomOk ? '' : ' (to be confirmed)') : slot.pref ? slot.pref + ' (requested)' : '', slot.place || hiringCampus_(H, slot.school)].filter(Boolean).join(', '),
    description: tx.description,
    start: { dateTime: slot.start + ':00', timeZone: tz }, end: { dateTime: slot.end + ':00', timeZone: tz }, attendees: guests, guestsCanSeeOtherGuests: false, guestsCanInviteOthers: false, visibility: 'private',
    reminders: { useDefault: true } };
}
/** Write what the calendar calls did (event ids, invite fingerprints, room heads-ups) under the lock.
 * 2.25.1 bug-check: the invites already went out, so when the lock stays busy the record waits in a script property
 * (PR_CAL_PENDING) and the next sync writes it first; a retry never sends a second invite. */
function hiringCalRecord_(year, rec, lock) {
  var db, ids = rec.ids || {}, sent = rec.sent || {}, holdIds = rec.holdIds || {}, saidNow = rec.saidNow || {};
  try {
      db = dbReadAll_();
      var now = hiringNow_();
      (db['Interview Slots'] || []).forEach(function (r) { if (r['Slot Key'] in ids) r['Calendar Event ID'] = ids[r['Slot Key']]; if (r['Slot Key'] in sent) r['Invite Sent'] = sent[r['Slot Key']]; });
      db['Room Holds'] = (db['Room Holds'] || []).filter(function (r) { var k = String(r.Date).slice(0, 10) + '|' + r.Room; return !(r['School Year'] === year && holdIds[k] === null); });
      Object.keys(holdIds).forEach(function (k) {
        var x = holdIds[k]; if (!x) return;
        var row = db['Room Holds'].filter(function (r) { return r['School Year'] === year && String(r.Date).slice(0, 10) + '|' + r.Room === k; })[0];
        var vals = { 'School Year': year, Date: x.h.date, Room: x.h.room, Start: x.h.start.slice(11), End: x.h.end.slice(11), Guests: x.h.guests.join(','), 'Calendar Event ID': x.id, 'Updated At': now };
        if (row) Object.assign(row, vals); else db['Room Holds'].push(vals);
      });
      if (Object.keys(holdIds).length) {  // what each heads-up says now (Core.holdSent); the patched or failed ones keep their old fingerprint
        var keySet = Core.holdSentKey(year), all = Core.holdSent(db, year);
        Object.keys(holdIds).forEach(function (k) { if (holdIds[k] === null) delete all[k]; else if (k in saidNow) all[k] = saidNow[k]; });
        var srow = (db.Settings = db.Settings || []).filter(function (r) { return r.Setting === keySet; })[0];
        if (srow) srow.Value = JSON.stringify(all); else db.Settings.push({ Setting: keySet, Value: JSON.stringify(all), Notes: 'What each room heads-up says (the app writes this).' });
      }
      dbBumpRevision_(db); dbWrite_(db, ['Interview Slots', 'Room Holds', 'Settings']);
  } finally { lock.releaseLock(); }
}
/** B-21: one run at a time sends room heads-ups. Two bookings landing together each read the Room Holds tab before either had written to it,
 * so each sent the same heads-up. The mark is taken under the lock and expires after 6 minutes (Apps Script's longest run), so a stopped run
 * can't leave it stuck. False = another run has it, or its record still waits in PR_CAL_PENDING, or the lock is busy: leave the heads-ups to that run. */
function hiringHoldsBegin_() {
  var lock; try { lock = dbLock_(); } catch (e) { return false; }
  try {
    var p = PropertiesService.getScriptProperties(), at = Number(p.getProperty('PR_HOLDS_SENDING') || 0);
    if ((at && Date.now() - at < 6 * 60000) || p.getProperty('PR_CAL_PENDING')) return false;
    p.setProperty('PR_HOLDS_SENDING', String(Date.now()));
    return true;
  } finally { lock.releaseLock(); }
}
function hiringHoldsEnd_() { try { PropertiesService.getScriptProperties().deleteProperty('PR_HOLDS_SENDING'); } catch (e) { /* expires on its own */ } }
/** B-29: one run at a time sends (or changes, or cancels) a slot's invite. Update invites pressed while a booking's own run was sending that
 * booking's invite read the slot before the invite was recorded, and sent a second one. read = { slot key: 'event id|Invite Sent' as this run read them }.
 * Under the lock: a slot another run marked under 6 minutes ago (Apps Script's longest run), or whose record waits in PR_CAL_PENDING, is that run's
 * (busy); a slot whose two cells changed since this run's read was sent and recorded meanwhile (left alone); the rest are marked and are this run's.
 * The lock busy, or Google's property store failing: nothing is marked and every slot is this run's, as before B-29 (an invite is never held back). */
function hiringInvitesBegin_(read) {
  var keys = Object.keys(read), out = { mine: {}, marked: [], busy: 0 };
  var open = function () { out.marked = []; out.busy = 0; keys.forEach(function (k) { out.mine[k] = true; }); return out; };
  if (!keys.length) return out;
  var lock; try { lock = dbLock_(); } catch (e) { return open(); }
  try {
    var p = PropertiesService.getScriptProperties(), now = Date.now(), set = {}, rows = {}, pend = {};
    try { var pd = JSON.parse(p.getProperty('PR_CAL_PENDING') || 'null') || {}; pend = Object.assign({}, pd.ids || {}, pd.sent || {}); } catch (e) { pend = {}; }
    (dbRead_(['Interview Slots'])['Interview Slots'] || []).forEach(function (r) { rows[r['Slot Key']] = String(r['Calendar Event ID'] || '') + '|' + String(r['Invite Sent'] || ''); });
    keys.forEach(function (k) {
      var at = Number(p.getProperty('PR_INV_' + k) || 0);
      if ((at && now - at < 6 * 60000) || k in pend) { out.busy++; return; }
      if (rows[k] !== read[k]) return;
      set['PR_INV_' + k] = String(now); out.mine[k] = true; out.marked.push(k);
    });
    if (out.marked.length) p.setProperties(set);
    return out;
  } catch (e) { console.warn('Invite marks: ' + e.message); out.mine = {}; return open(); }
  finally { lock.releaseLock(); }
}
function hiringInvitesEnd_(keys) { keys.forEach(function (k) { try { PropertiesService.getScriptProperties().deleteProperty('PR_INV_' + k); } catch (e) { /* expires on its own */ } }); }
function hiringSyncCalendar_(year, only) {
  var st = { holds: false, inv: [] };
  try { return hiringSyncCalendarRun_(year, only, st); } finally { if (st.holds) hiringHoldsEnd_(); if (st.inv.length) hiringInvitesEnd_(st.inv); }  // after the record is written (or waits in PR_CAL_PENDING)
}
function hiringSyncCalendarRun_(year, only, st) {
  var out = { created: 0, updated: 0, removed: 0, holds: 0, errors: [] };
  if (!hiringCalendarOk_()) { out.errors.push('Turn on the Google Calendar API (Apps Script › Services › Google Calendar API) to send calendar invites.'); out.message = out.errors[0]; return out; }
  var pend = PropertiesService.getScriptProperties().getProperty('PR_CAL_PENDING');
  if (pend) {  // 2.25.1: a record a busy lock held back last time, written before anything else is sent
    var pl = dbLockAfterSend_(1, 60000); if (!pl) { out.errors.push('Another save or sync is running. Try again in a few seconds.'); out.message = out.errors[0]; return out; }
    var pr = null; try { pr = JSON.parse(pend); } catch (e) { console.error('Pending calendar record: ' + e.message); }
    if (pr) hiringCalRecord_(pr.year || year, pr, pl); else pl.releaseLock();
    PropertiesService.getScriptProperties().deleteProperty('PR_CAL_PENDING');
  }
  var db = dbReadAll_(), H = Core.hiringModel(db, { year: year, now: hiringNow_() }), ids = {}, holdIds = {}, sent = {};
  // B-21: only the run that holds the mark sends room heads-ups. It is taken here, before anything is sent, so no wait for the lock
  // sits between an invite and its record; a run with no heads-up wanted or on file takes none.
  var holds = Core.roomHolds(H, db['Hiring Contacts'] || []), have = {}, said = {}, saidNow = {};
  if (holds.length || (db['Room Holds'] || []).some(function (r) { return r['School Year'] === year; })) {
    st.holds = hiringHoldsBegin_();
    if (!st.holds) { if (Core.invitesPending(H, db).holds) out.holdsBusy = true; holds = []; }  // the other run sends them; said only when some are owed
  }
  // B-29: the invites this run would send, change or cancel are marked first (after the heads-up mark, before any Calendar call).
  var todo = {};
  H.slots.forEach(function (s) {
    if (only && only.indexOf(s.key) < 0) return;
    var a = s.applicant ? H.byKey[s.applicant] : null, want = s.status === 'Booked' && a && s.start;
    if (want ? s.eventId && Core.inviteHash(s, H) === String(s.row['Invite Sent'] || '') : !s.eventId) return;
    todo[s.key] = String(s.row['Calendar Event ID'] || '') + '|' + String(s.row['Invite Sent'] || '');
  });
  var inv = hiringInvitesBegin_(todo); st.inv = inv.marked; out.invitesBusy = inv.busy;
  H.slots.forEach(function (s) {
    if (only && only.indexOf(s.key) < 0) return;
    var a = s.applicant ? H.byKey[s.applicant] : null, want = s.status === 'Booked' && a && s.start, hash = Core.inviteHash(s, H);
    if (want && s.eventId && hash === String(s.row['Invite Sent'] || '')) return;  // already says this: no "updated invitation" for nothing
    if (!inv.mine[s.key]) return;  // B-29: another run's, or nothing to do
    try {
      var patched = false, owner = Core.inviteOwner(s.row['Invite Sent']);
      if (want && s.eventId && owner && owner !== s.applicant) {
        // A leftover invite from the student who had this time before: cancel theirs, then a new one below. Never hand it over.
        try { Calendar.Events.remove('primary', s.eventId, { sendUpdates: 'all' }); out.removed++; } catch (e) { if (!hiringGone_(e)) throw e; }
        s.eventId = ''; ids[s.key] = '';
      }
      if (want && s.eventId) {
        try { Calendar.Events.patch(hiringEventBody_(H, s, a), 'primary', s.eventId, { sendUpdates: 'all' }); out.updated++; patched = true; sent[s.key] = hash; }
        catch (e) { if (!hiringGone_(e)) throw e; }  // the event was deleted in Calendar: send a fresh invite below
      }
      if (patched) { /* done */ }
      else if (want) { var ev = Calendar.Events.insert(hiringEventBody_(H, s, a), 'primary', { sendUpdates: 'all' }); ids[s.key] = ev.id; sent[s.key] = hash; out.created++; }
      else if (s.eventId) { try { Calendar.Events.remove('primary', s.eventId, { sendUpdates: 'all' }); } catch (e) { if (!hiringGone_(e)) throw e; } ids[s.key] = ''; sent[s.key] = ''; out.removed++; }  // a refused cancel keeps its ID and is retried
    } catch (e) { out.errors.push(s.key + ': ' + e.message); }
  });
  // Room heads-ups: wanted holds vs the ones on file.
  // B-21: the Room Holds tab (and what each heads-up says) is read again here: the read above is seconds old by now, and another
  // booking's run may have sent and recorded these heads-ups since. With the mark held, nobody else changes them until this run is done.
  if (st.holds) {
    var hdb = dbRead_(['Room Holds', 'Settings']); said = Core.holdSent(hdb, year);
    (hdb['Room Holds'] || []).forEach(function (r) { if (r['School Year'] === year) have[String(r.Date).slice(0, 10) + '|' + r.Room] = r; });
  }
  holds.forEach(function (h) {
    var ht = Core.holdText(H, h), hh = Core.holdHash(H, h), cur = have[h.key], body = { summary: ht.summary, location: h.room + (h.place ? ', ' + h.place : h.school ? ', ' + hiringCampus_(H, h.school) : ''),
      description: ht.description,
      start: { dateTime: h.start + ':00', timeZone: H.tz }, end: { dateTime: h.end + ':00', timeZone: H.tz }, attendees: h.guests.map(function (g) { return { email: g }; }), guestsCanSeeOtherGuests: true };
    try {
      var kept = false, patchedNow = false;
      if (cur && cur['Calendar Event ID']) {
        kept = true;
        // 2.25.1 bug-check: a new title or text (or slot count) in Hiring › Setup updates it too; one sent before 2.25.1 has no fingerprint yet.
        var textNew = said[h.key] !== undefined && String(said[h.key]) !== hh;
        if (cur.Start !== h.start.slice(11) || cur.End !== h.end.slice(11) || cur.Guests !== h.guests.join(',') || textNew) {
          try { Calendar.Events.patch(body, 'primary', cur['Calendar Event ID'], { sendUpdates: 'all' }); out.holds++; patchedNow = true; }
          catch (e) { if (!hiringGone_(e)) throw e; kept = false; }
        }
        if (kept) { holdIds[h.key] = { id: cur['Calendar Event ID'], h: h, fresh: patchedNow }; saidNow[h.key] = hh; }
      }
      if (!kept) { var ev2 = Calendar.Events.insert(body, 'primary', { sendUpdates: 'all' }); holdIds[h.key] = { id: ev2.id, h: h, fresh: true }; saidNow[h.key] = hh; out.holds++; }
    } catch (e) { out.errors.push(h.room + ' ' + h.date + ': ' + e.message); }
    delete have[h.key];
  });
  Object.keys(have).forEach(function (k) {
    var r = have[k];
    if (r['Calendar Event ID']) {
      try { Calendar.Events.remove('primary', r['Calendar Event ID'], { sendUpdates: 'all' }); out.holds++; }
      catch (e) { if (!hiringGone_(e)) { out.errors.push(r.Room + ' ' + String(r.Date).slice(0, 10) + ': ' + e.message); return; } }  // keep the row; next run tries again
    }
    holdIds[k] = null;
  });
  if (Object.keys(ids).length || Object.keys(holdIds).length || Object.keys(sent).length) {
    var lock = dbLockAfterSend_(3, 60000), rec = { year: year, ids: ids, sent: sent, holdIds: holdIds, saidNow: saidNow };
    if (lock) hiringCalRecord_(year, rec, lock);
    else {
      // Only what can't be read again: new event ids and fingerprints, and heads-ups removed (a kept heads-up's row is already right). Stays small.
      var slim = { year: year, ids: ids, sent: sent, holdIds: {}, saidNow: {} };
      Object.keys(holdIds).forEach(function (k) { var x = holdIds[k]; if (x === null) slim.holdIds[k] = null; else if (x.fresh) { slim.holdIds[k] = { id: x.id, h: { date: x.h.date, room: x.h.room, start: x.h.start, end: x.h.end, guests: x.h.guests } }; if (k in saidNow) slim.saidNow[k] = saidNow[k]; } });
      var pendOld = null; try { pendOld = JSON.parse(PropertiesService.getScriptProperties().getProperty('PR_CAL_PENDING') || 'null'); } catch (e) { pendOld = null; }
      if (pendOld) ['ids', 'sent', 'holdIds', 'saidNow'].forEach(function (f) { slim[f] = Object.assign({}, pendOld[f] || {}, slim[f]); });  // a second busy run keeps the first's record too
      PropertiesService.getScriptProperties().setProperty('PR_CAL_PENDING', JSON.stringify(slim)); out.errors.push('Another save kept the app from recording the invites; the next sync records them (nothing is sent twice).'); }
  }
  out.message = (out.created || out.updated || out.removed || out.holds ? 'Calendar: ' + [out.created ? out.created + ' invite' + (out.created > 1 ? 's' : '') + ' sent' : '', out.updated ? out.updated + ' updated' : '',
    out.removed ? out.removed + ' cancelled' : '', out.holds ? out.holds + ' room heads-up' + (out.holds > 1 ? 's' : '') + ' sent or updated' : ''].filter(Boolean).join(', ') + '.' : out.errors.length ? 'Calendar: nothing changed.' : out.invitesBusy || out.holdsBusy ? '' : 'Calendar invites are up to date.') +  // Q-002: never "up to date" while another run is still sending
    (out.invitesBusy ? ' Another run is sending ' + out.invitesBusy + ' invite' + (out.invitesBusy > 1 ? 's' : '') + (out.holdsBusy ? ' and the room heads-ups' : '') + ' right now. If ' + (out.invitesBusy > 1 || out.holdsBusy ? 'one' : 'it') + ' still waits in a minute, press Update invites again.' :
      out.holdsBusy ? ' Another run is sending the room heads-ups right now. If one still waits in a minute, press Update invites again.' : '') +
    (out.errors.length ? ' Problems (' + out.errors.length + '): ' + out.errors.slice(0, 3).join('; ') : '');
  out.message = out.message.trim();
  return out;
}

/* ================================================================ Outlook busy times */
/** Busy times from your published Outlook calendar, for the interview season (times only, no titles). */
function apiHiringBusy(p) {
  var S = Core.settingsMap(dbRead_(['Settings'])), url = String(S['Hiring Outlook Busy URL'] || '').trim();
  if (!url) return { busy: [], message: '' };
  if (!/^https:\/\//i.test(url.replace(/^webcal:\/\//i, 'https://'))) return { busy: [], message: 'The Outlook calendar link must start with https:// (or webcal://).' };
  var cache = CacheService.getScriptCache(), ckey = 'PR_BUSY_' + Core.hashText(url), hit = cache.get(ckey), text;
  if (hit) text = hit;
  else {
    var res = UrlFetchApp.fetch(url.replace(/^webcal:\/\//i, 'https://'), { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return { busy: [], message: 'Outlook calendar link answered ' + res.getResponseCode() + '. Check the link in Settings › Hiring.' };
    text = res.getContentText();
    try { if (text.length < 95000) cache.put(ckey, text, 600); } catch (e) { /* too big to cache */ }
  }
  var from = (p && p.from) || Core.nowIn(hiringTz_()).slice(0, 10), to = (p && p.to) || Core.addDays(from, 120);
  var busy = Core.parseIcsBusy(text, hiringTz_(), from, to).map(function (b) { return { start: b.start, end: b.end }; });
  return { busy: busy, message: busy.length + ' busy time' + (busy.length === 1 ? '' : 's') + ' from Outlook.' };
}

/** Close (or reopen) the application form to new applications. Edits to existing ones still work. */
/** 2.22.0 (decision 628): Update the form's text: the application form's description and thank-you message only. Never a question
 * (answers are read by question title), never its settings. */
function apiHiringFormText(p) {
  p = p || {};
  var db = dbReadAll_(), year = p.year || Core.settingsMap(db)['Active School Year'], rec = hiringForm_(db, year, 'application');
  if (!rec) throw new Error('Build the application form first (Hiring › Season).');
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), tx = Core.hiringFormTexts(H);
  FormApp.openById(rec['Form ID']).setDescription(tx.description).setConfirmationMessage(tx.thanks);
  return Object.assign(viewFor_(db, year), { message: 'The application form’s intro and thank-you are updated. Its questions didn’t change.' });
}
/** 2.22.0 (decision 629): Close the application form by itself once Applications close is over (Hiring › Setup › Season and dates). Once a season. */
function hiringAutoClose_(year) {
  var db = dbReadAll_(), S = Core.settingsMap(db); year = year || S['Active School Year'];
  var H = Core.hiringModel(db, { year: year, now: hiringNow_() }), rec = hiringForm_(db, year, 'application');
  if (!rec || !Core.hiringAutoCloseDue(H, S)) return false;
  FormApp.openById(rec['Form ID']).setAcceptingResponses(false);
  var lock = dbLock_(60000);
  try {
    db = dbReadAll_(); var now = hiringNow_();
    dbSetting_(db, hiringClosedKey_(year), now); dbSetting_(db, 'Hiring Form Auto Closed: ' + year, now);
    dbBumpRevision_(db); dbWrite_(db, ['Settings']);
  } finally { lock.releaseLock(); }
  return true;
}
function apiHiringFormAccepting(p) {
  p = p || {};
  var db = dbReadAll_(), year = p.year || Core.settingsMap(db)['Active School Year'], rec = hiringForm_(db, year, 'application');
  if (!rec) throw new Error('Build the application form first.');
  FormApp.openById(rec['Form ID']).setAcceptingResponses(!!p.open);
  var lock = dbLock_();
  try {
    db = dbReadAll_();
    dbSetting_(db, hiringClosedKey_(year), p.open ? '' : hiringNow_());
    dbBumpRevision_(db); dbWrite_(db, ['Settings']);
  } finally { lock.releaseLock(); }
  return Object.assign(viewFor_(db, year), { message: p.open ? 'The application form is open again.' : 'The application form is closed to new applications.' });
}
/* ================================================================ Part 2 (2.7.0): roster, PCFs, contact details */
/** Applicants this year's offers and onboarding cover: this year's, and last spring's hires (hired for this year). */
function hiringOnboardRows_(db, year) {
  return (db.Applicants || []).filter(function (a) { return a['School Year'] === year || Core.hiredFor(a) === year; });
}
/** Add hires to the roster (#174): each becomes a student with Status Incoming, starting the season they were
 * hired for, with the phone, personal email and student ID from their reply copied here on the server. A student
 * already on file with the same school email is linked instead of added twice. */
function apiHiringAddToRoster(p) {
  p = p || {};
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'], now = dbNow_(), user = Session.getActiveUser().getEmail() || 'you';
    var rows = hiringOnboardRows_(db, year), want = {}, added = [], linked = [], skipped = [], asked = [], log = [], seq = 0, answers = p.answers || {};
    (p.keys || []).forEach(function (k) { want[k] = 1; });
    db.Students = db.Students || [];
    rows.forEach(function (a) {
      if (!want[a['Applicant Key']]) return;
      if (a.Stage !== 'Accepted' || a['Student Key']) { skipped.push(a['Applicant Key']); return; }
      var email = String(a['School Email'] || '').toLowerCase().trim();
      var st = email ? db.Students.filter(function (x) { return String(x['Student Email'] || '').toLowerCase().trim() === email; })[0] : null;
      // 2.111.1 (backlog B-23, decision 2519): a same-name student with no school email on file is asked about first (the page asks;
      // answers: { applicant key: the student's key, or 'new' }). No answer: left out, never a second row.
      if (!st) {
        var twins = Core.rosterTwins(db.Students, a), ans = String(answers[a['Applicant Key']] || '');
        if (twins.length && !ans) { asked.push(a['Applicant Key']); return; }
        if (twins.length && ans !== 'new') {
          if (!twins.some(function (t) { return t.key === ans; })) { asked.push(a['Applicant Key']); return; }
          st = db.Students.filter(function (x) { return String(x['Student Key']) === ans; })[0];
          if (email && !String(st['Student Email'] || '').trim()) st['Student Email'] = email;
        }
      }
      var isNew = !st;
      if (st) linked.push(st['Scheduling Name']);
      else {
        st = Core.hireStudentRow(a, { key: Core.nextKey('Students', db.Students, Core.keysHeld(db).Students), now: now, names: db.Students.filter(function (x) { return x.Status !== 'Graduated'; }).map(function (x) { return x['Scheduling Name']; }) });
        // Added after the rollover (their season has started): Active right away.
        if (Number(st['First Season Year']) <= Number(String(S['Active School Year'] || '').slice(0, 4))) st.Status = 'Active';
        db.Students.push(st); added.push(st['Scheduling Name']);
      }
      // The private details the reply form collected, unless the roster already has them.
      if (!String(st.Phone || '').trim() && a.Phone) st.Phone = a.Phone;
      if (!String(st['Personal Email'] || '').trim() && a['Personal Email']) st['Personal Email'] = a['Personal Email'];
      if (!String(st['District Student ID'] || '').trim() && a['District Student ID']) st['District Student ID'] = a['District Student ID'];
      a['Student Key'] = st['Student Key']; a.Stage = 'On roster'; a['Stage At'] = now; a['Stage Reason'] = ''; a['Updated At'] = now;
      log.push({ 'Change ID': 'CH' + now.replace(/\D/g, '').slice(2, 14) + Core.pad(++seq, 3) + '7', 'Batch ID': 'HIRING-ROSTER', Timestamp: now, User: user, 'School Year': year, Action: isNew ? 'Add' : 'Edit', Table: isNew ? 'Students' : 'Applicants',
        'Record Key': isNew ? st['Student Key'] : a['Applicant Key'], Summary: st['Scheduling Name'] + (isNew ? ' added to the roster from Hiring (' + st.Status + ')' : ': hire linked to the student already on the roster'), Before: '', After: '' });
    });
    if (added.length || linked.length) { dbBumpRevision_(db); dbWrite_(db, ['Students', 'Applicants', 'Settings']); try { dbAppendLog_(log); } catch (e) { console.error('Change Log write failed: ' + e.message); } }
    var msg = (added.length ? 'Added ' + plural_(added.length, 'new student') + (db.Students.filter(function (x) { return added.indexOf(x['Scheduling Name']) >= 0 && x.Status === 'Incoming'; }).length ? ' (Incoming until the year-end rollover)' : ' (Active: their season has started)') : 'Nobody added') +
      (linked.length ? '; ' + plural_(linked.length, 'hire was', 'hires were') + ' already on the roster and linked' : '') + (skipped.length ? '; ' + skipped.length + ' left out (not Accepted, or already on the roster)' : '') +
      (asked.length ? '; ' + plural_(asked.length, 'hire') + ' left out: a student with the same name has no school email on file, so press Add to roster again and say whether it’s them' : '') + '.';
    return Object.assign(viewFor_(db, year), { added: added.length, linked: linked.length, asked: asked, message: msg });
  } finally { lock.releaseLock(); }
}
/** Look in Hiring › Setup › PCF folder for each hire's PCF PDF (#176). Runs every hour with the hiring tick. */
function hiringCheckPcf_(year) {
  var base = dbRead_(['Settings']), S = Core.settingsMap(base), id = Core.driveFolderId(S['Hiring PCF Folder']);
  year = year || S['Active School Year'];
  if (!id) return { found: 0, message: 'Add the PCF folder in Settings › Hiring › Offers and new hires first.' };
  var db = dbRead_(['Applicants']), hires = hiringOnboardRows_(db, year).filter(function (a) { return (a.Stage === 'Accepted' || a.Stage === 'On roster') && !a['PCF Filed At']; })
    .map(function (a) { return { key: a['Applicant Key'], first: a['First Name'], last: a['Last Name'], preferred: a['Preferred Name'] }; });
  if (!hires.length) return { found: 0, message: 'Every hire already has a PCF.' };
  var folder = DriveApp.getFolderById(id), files = [], it = folder.getFiles();
  while (it.hasNext() && files.length < 500) {
    var f = it.next(), name = f.getName();
    if (f.getMimeType() === 'application/pdf' || /\.pdf$/i.test(name)) files.push({ name: name, url: f.getUrl(), at: hiringWall_(f.getDateCreated()).slice(0, 19) });
  }
  var hit = Core.pcfMatch(hires, files), keys = Object.keys(hit);
  if (!keys.length) return { found: 0, message: 'No PCF for ' + plural_(hires.length, 'hire') + ' in the PCF folder yet. Name each PDF with the student\'s first and last name.' };
  var lock = dbLock_(60000);
  try {
    var all = dbReadAll_();
    (all.Applicants || []).forEach(function (a) { var h = hit[a['Applicant Key']]; if (h && !a['PCF Filed At']) { a['PCF Filed At'] = h.at; a['PCF File'] = h.url; a['Updated At'] = hiringNow_(); } });
    dbBumpRevision_(all); dbWrite_(all, ['Applicants', 'Settings']);
  } finally { lock.releaseLock(); }
  return { found: keys.length, message: 'PCF found for ' + plural_(keys.length, 'hire') + '.' };
}
function apiHiringPcfCheck(p) {
  var year = (p && p.year) || Core.settingsMap(dbRead_(['Settings']))['Active School Year'], r = hiringCheckPcf_(year);
  return Object.assign(viewFor_(dbReadAll_(), year), r);
}
/** The new hire forms CSV for NewHires.ahk (#177). It holds phones and student IDs, so it is built here and
 * goes straight into the file you download, or (2.8.0) into a Drive file; the page keeps nothing. keys: the hires to include. */
function apiHiringNewHireCsv(p) {
  ownerOnly_();
  p = p || {};
  var db = dbReadAll_(), S = Core.settingsMap(db), year = p.year || S['Active School Year'], want = {};
  (p.keys || []).forEach(function (k) { want[k] = 1; });
  var stu = {}; (db.Students || []).forEach(function (x) { stu[x['Student Key']] = x; });
  var camp = {}; (db.Campuses || []).forEach(function (c) { camp[c.School] = c['Campus Name']; });
  var hireRows = hiringOnboardRows_(db, year).filter(function (a) { return want[a['Applicant Key']] && (a.Stage === 'Accepted' || a.Stage === 'On roster'); });
  var hires = hireRows.map(function (a) {
    var st = stu[a['Student Key']] || {}, season = Number(String(a['Hiring For'] || '').slice(0, 4)) || 0, grad = Number(a['Graduation Year']) || 0;
    var refs = (db.References || []).filter(function (r) { return r['Applicant Key'] === a['Applicant Key'] && r.Status !== 'Replaced'; })
      .sort(function (x, y) { return Number(x.Slot) - Number(y.Slot); }).map(function (r) { return { name: r.Name, relationship: r.Relationship, comment: r.Comment }; });
    return { key: a['Applicant Key'], first: a['First Name'], last: a['Last Name'], preferred: a['Preferred Name'], phone: a.Phone || st.Phone, id: a['District Student ID'] || st['District Student ID'],
      email: a['School Email'], school: a.School, campusName: camp[a.School] || a.School, gradeNext: season && grad ? 12 - (grad - season - 1) : '', refs: refs };
  });
  var res = Core.newHireCsv(hires, S, { now: dbNow_(), forYear: Core.pcfForYear(hireRows) });  // 2.75.0 bug-check: the hires' own year (a blank Hiring For is the year after), as the page checks it
  // 2.8.0 (your answer on #177): saved to your Drive, in the PCF folder (or the workbook's folder). Same name = replaced.
  if (p.save === 'drive' && res.csv && res.count > 0) {  // nobody complete: Drive is left alone, the message says who is missing what
    var folder = hiringCsvFolder_(S), file = folder.createFile(res.filename, res.csv, MimeType.CSV), old = folder.getFilesByName(res.filename);
    // Made first, then the older copies go: a failed save never leaves you with no file.
    while (old.hasNext()) { var f = old.next(); try { if (f.getId() !== file.getId()) f.setTrashed(true); } catch (e) { /* not yours: leave it */ } }
    var shared = false; try { shared = folder.getSharingAccess() !== DriveApp.Access.PRIVATE; } catch (e) { /* can't tell: say nothing */ }
    return { url: file.getUrl(), filename: res.filename, count: res.count, problems: res.problems, setup: res.setup, folder: folder.getName(),
      message: res.count + ' new hire' + (res.count === 1 ? '' : 's') + ' saved to Drive (' + folder.getName() + ' › ' + res.filename + ')' + (shared ? '. Note: this folder is shared by link, so anyone with the link can open the file' : '') + (res.problems.length ? '; ' + res.problems.length + ' left out (' + res.problems.map(function (x) { return x.name + ': ' + x.text; }).join('; ') + ')' : '') + '.' };
  }
  if (p.save === 'drive') return { filename: res.filename, count: 0, problems: res.problems, setup: res.setup, message: res.setup.length ? res.setup[0] : 'Nothing saved: no hire has a phone and student ID yet' + (res.problems.length ? ' (' + res.problems.map(function (x) { return x.name + ': ' + x.text; }).join('; ') + ')' : '') + '.' };
  return { csv: res.csv, filename: res.filename, count: res.count, problems: res.problems, setup: res.setup,
    message: res.setup.length ? res.setup[0] : res.count + ' new hire' + (res.count === 1 ? '' : 's') + ' ready for NewHires.ahk' + (res.problems.length ? '; ' + res.problems.length + ' left out (' + res.problems.map(function (x) { return x.name + ': ' + x.text; }).join('; ') + ')' : '') + '.' };
}
/** Where the new hire file goes in Drive: the PCF folder, else the workbook's folder, else My Drive. */
function hiringCsvFolder_(S) {
  var id = Core.driveFolderId(S['Hiring PCF Folder']);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* no access: fall back */ } }
  try { var parents = DriveApp.getFileById(dbSs_().getId()).getParents(); if (parents.hasNext()) return parents.next(); } catch (e) { /* fall back */ }
  return DriveApp.getRootFolder();
}
/** Fix a hire's phone, student ID or personal email (a reply by email or on paper). Written straight to the hidden
 * columns; the page gets back only what is on file, never the values. */
function apiHiringSetContact(p) {
  ownerOnly_();
  p = p || {};
  var lock = dbLock_();
  try {
    var db = dbReadAll_(), a = (db.Applicants || []).filter(function (x) { return x['Applicant Key'] === p.key; })[0];
    if (!a) throw new Error('No applicant ' + p.key + '.');
    var phone = String(p.phone || '').trim(), id = String(p.studentId || '').trim(), mail = String(p.personalEmail || '').trim().toLowerCase();
    if (phone && !Core.phoneOk(phone)) throw new Error('That phone number does not look right (digits, like 972-555-0123).');
    if (id && !Core.STUDENT_ID_RE.test(id)) throw new Error('A student ID is letters and digits only (up to 20).');
    if (mail && !EMAIL_RE.test(mail)) throw new Error('That personal email does not look right.');
    if (phone) a.Phone = Core.phoneFmt(phone); if (id) a['District Student ID'] = id; if (mail) a['Personal Email'] = mail;
    var st = a['Student Key'] ? (db.Students || []).filter(function (x) { return x['Student Key'] === a['Student Key']; })[0] : null;
    if (st) { if (phone) st.Phone = a.Phone; if (id) st['District Student ID'] = id; if (mail) st['Personal Email'] = mail; }  // on the roster already: keep both in step
    dbBumpRevision_(db); dbWrite_(db, ['Applicants', 'Students', 'Settings']);
    try { dbAppendLog_([{ 'Change ID': 'CH' + dbNow_().replace(/\D/g, '').slice(2, 14) + '904', 'Batch ID': 'HIRING-CONTACT', Timestamp: dbNow_(), User: Session.getActiveUser().getEmail() || 'you',
      'School Year': a['School Year'], Action: 'Edit', Table: 'Applicants', 'Record Key': a['Applicant Key'], Summary: (a['First Name'] + ' ' + a['Last Name']).trim() + ': contact details updated', Before: '', After: '' }]); }
    catch (e) { console.error('Change Log write failed: ' + e.message); }
    return Object.assign(viewFor_(db, p.year), { message: 'Saved. ' + [a.Phone ? 'Phone' : '', a['District Student ID'] ? 'student ID' : '', a['Personal Email'] ? 'personal email' : ''].filter(Boolean).join(', ') + ' on file.' });
  } finally { lock.releaseLock(); }
}
function menuHiringSync_() { ensureTabs_(); var r = apiHiringSync(''); SpreadsheetApp.getActiveSpreadsheet().toast(r.message, 'PiRaiders hiring', 8); }

/* ================================================================ R-153: the district's Payroll page */
/** One fetch of the district's Payroll page (slow: call it outside the lock). Never the PDF itself (3031). */
function payrollFetch_() {
  try {
    var r = UrlFetchApp.fetch(Core.payrollPage(Core.settingsMap(dbRead_(['Settings']))), { muteHttpExceptions: true, followRedirects: true }), code = r.getResponseCode();
    return { code: code, html: code === 200 ? r.getContentText() : '' };
  } catch (e) { return { code: 0, error: String((e && e.message) || e) }; }
}
/** The look's result into Settings (inside the caller's lock): Hiring Payroll Seen: <next year>. Never the pay schedule box (3030). */
function payrollRecord_(db, thisYear, res, now) {
  var S = Core.settingsMap(db), next = Core.nextYearName(thisYear), seen = Core.payrollLook(S, next, thisYear, res, now);
  dbSetting_(db, Core.PAYROLL_SEEN_PREFIX + next, JSON.stringify(seen));
  return seen;
}
/** Look now (Hiring settings › Offers and new hires › Pay schedule, next year). */
function apiPayrollLook(p) {
  ownerOnly_();
  var res = payrollFetch_(), lock = dbLock_();
  try {
    var db = dbReadAll_(), S = Core.settingsMap(db), active = S['Active School Year'], seen = payrollRecord_(db, active, res, dbNow_());
    dbSetting_(db, 'Data Revision', (Number(S['Data Revision']) || 1) + 1);
    dbWrite_(db, ['Settings']);
    var msg = seen.state === 'new' ? 'A new pay schedule may be out.' : seen.state === 'same' ? 'Looked: the Monthly Payroll Cutoff Calendar is the same file.' : 'Couldn’t read the Payroll page: ' + seen.why + '.';
    return Object.assign(viewFor_(db, (p && p.year) || active), { seen: seen, message: msg });
  } finally { lock.releaseLock(); }
}
/** The weekly job's look (3029): only while next year's pay schedule box is blank. Takes the lock briefly; never throws. */
function payrollWeekly_() {
  try {
    var S = Core.settingsMap(dbRead_(['Settings'])), active = S['Active School Year'];
    if (!active || !Core.payrollDue(S, Core.nextYearName(active))) return null;
    var res = payrollFetch_(), lock = dbLock_();
    try {
      var db = dbReadAll_(), S2 = Core.settingsMap(db);
      if (S2['Active School Year'] !== active) return null;
      var seen = payrollRecord_(db, active, res, dbNow_());
      dbSetting_(db, 'Data Revision', (Number(S2['Data Revision']) || 1) + 1);
      dbWrite_(db, ['Settings']);
      return seen;
    } finally { lock.releaseLock(); }
  } catch (e) { console.warn('Payroll page: ' + e.message); return null; }
}
/* ================================================================ R-140: the hiring flyer (decisions 3330–3341)
 * Everything goes through Google's Slides and Drive services the app already has (no new permission, no starter change): Slides can only
 * fetch a picture from a link, so a picture in Drive is handed over through Drive's own short-lived thumbnail link (=s2000). The page
 * draws the QR code (plain JSON: a base64 PNG). Slow Google work happens outside the lock; only the Settings write is inside. */
var FLYER_EMU_ = 12700;  // one point
function flyerServices_() {
  if (typeof Slides === 'undefined' || !Slides || !Slides.Presentations || typeof Drive === 'undefined' || !Drive || !Drive.Files) throw new Error(CONVERT_NO_SERVICE_.replace('Drive service', 'Slides and Drive services'));
}
/** A Drive file's details, or null when it is gone, in the trash or can't be opened. */
function flyerFile_(id) {
  if (!id) return null;
  try { var f = Drive.Files.get(String(id), { fields: 'id,name,mimeType,trashed,thumbnailLink', supportsAllDrives: true }) || null; return f && !f.trashed ? f : null; } catch (e) { return null; }
}
/** A link Slides can fetch the picture from: Drive's thumbnail link at up to 2000 pixels (Drive may need a few seconds after an upload). */
function flyerPictureUrl_(id) {
  for (var i = 0; i < 8; i++) {
    var f = flyerFile_(id), t = f ? String(f.thumbnailLink || '') : '';
    if (!f) throw new Error('The picture isn’t in Drive any more (or the app can’t open it).');
    if (/^https:\/\//.test(t)) return t.replace(/=s\d+(-[a-z0-9-]+)?$/i, '') + '=s2000';
    Utilities.sleep(1500);
  }
  throw new Error('Drive hasn’t finished reading the picture yet. Try again in a minute.');
}
/** The folder: PiRaiders › Hiring (template) or PiRaiders › <year> › Hiring; null before the PiRaiders folder exists (the file stays in My Drive). */
function flyerFolder_(S, year) {
  var main = driveMainFolder_(S); if (!main || backupsShared_(main)) return null;
  var dl = year ? dlFolder_(S, 'flyer', { year: year }) : dlNamed_(S, 'hiring-library', 'Hiring');  // Q-052: Current year › Hiring, or Persistent Library › Hiring (the template)
  if (dl) return dl.folder;
  return driveChild_(year ? driveYearFolder_(main, year) : main, 'Hiring');
}
function flyerMove_(id, folder) { if (!folder) return; try { DriveApp.getFileById(id).moveTo(folder); } catch (e) { console.warn('The flyer file stayed where Google made it: ' + e.message); } }
function flyerText_(el) {
  var t = ((el && el.shape && el.shape.text && el.shape.text.textElements) || []).map(function (x) { return x.textRun ? String(x.textRun.content || '') : ''; }).join('');
  return t.replace(/\n+$/, '');
}
/** Bug-check: a file the app just made is recorded at once (a later step can fail), so pressing again reuses it instead of making a second. */
function flyerRecord_(name, value) {
  var lock = dbLock_();
  try { var db = dbReadAll_(); dbSetting_(db, name, value); dbBumpRevision_(db); dbWrite_(db, ['Settings']); } finally { lock.releaseLock(); }
}
/** The three tagged boxes on a deck's first slide that aren't there (as words for the message). */
function flyerLost_(first) {
  var T = Core.FLYER_TAGS, have = {}; ((first && first.pageElements) || []).forEach(function (e) { have[String(e.title || '')] = 1; });
  return [['link', 'the link'], ['pay', 'the pay'], ['qr', 'the QR code']].filter(function (k) { return !have[T[k[0]]]; }).map(function (k) { return k[1] + ' (alt text title ' + T[k[0]] + ')'; });
}
function flyerUrl_(kind, id) { return kind === 'slides' ? 'https://docs.google.com/presentation/d/' + id + '/edit' : 'https://drive.google.com/file/d/' + id + '/view'; }
/** Settings › Hiring › Flyer › Make the template. p: { link } (your flyer picture in Drive, without the link, QR code and pay). The first time it
 * makes "PiRaiders Hiring Flyer template" (16:9) in PiRaiders › Hiring: the picture as the background, and three boxes tagged by their alt text
 * ({link}, {qr}, {pay}) that you drag into place once. Again later: the same template gets the new picture; your boxes stay where you put them. */
function apiHiringFlyerTemplate(p) {
  ownerOnly_(); p = p || {}; flyerServices_();
  var db = dbReadAll_(), S = Core.settingsMap(db), link = String(p.link || S[Core.FLYER_PICTURE] || '').trim(), pic = Core.driveFileId(link);
  if (!pic) throw new Error('Paste the Drive link of your flyer picture first.');
  var f = flyerFile_(pic);
  if (!f) throw new Error('The app can’t open that picture in Drive. Check the link (it should be your own file).');
  if (!/^image\/(png|jpe?g)$/i.test(String(f.mimeType || ''))) throw new Error('That file isn’t a PNG or JPEG picture. Export the flyer from Photoshop as a PNG and paste its link.');
  var url = flyerPictureUrl_(pic), old = flyerFile_(Core.driveFileId(S[Core.FLYER_TEMPLATE])), pid, slide, reqs = [];
  var pres, made = false;
  if (old && String(old.mimeType) === 'application/vnd.google-apps.presentation') { pid = String(old.id); pres = Slides.Presentations.get(pid); }
  else {
    pres = Slides.Presentations.create({ title: 'PiRaiders Hiring Flyer template' }); pid = String(pres.presentationId); made = true;
    flyerRecord_(Core.FLYER_TEMPLATE, pid);  // bug-check: recorded at once, so a failed first try is reused, never a second template
  }
  slide = (pres.slides || [])[0];
  if (!slide) throw new Error('The flyer template has no slide. Delete it in Drive and press Make the template again.');
  var W = Number(pres.pageSize && pres.pageSize.width && pres.pageSize.width.magnitude) || 9144000, H = Number(pres.pageSize && pres.pageSize.height && pres.pageSize.height.magnitude) || 5143500;
  var have = {}; (slide.pageElements || []).forEach(function (e) { if (made) reqs.push({ deleteObject: { objectId: e.objectId } }); else have[String(e.title || '')] = 1; });  // a new slide's placeholders go
  // Rough first places (bottom of the page, like your Photoshop flyer); you drag them where they go. Only the boxes that aren't there
  // (verification: a first try that failed half-way, or a box deleted by mistake, is built again on the next press).
  var stamp = Date.now().toString(36), T = Core.FLYER_TAGS, built = 0;
  var box = function (k, kind, text, x, y, w, h) {
    if (have[T[k]]) return; var id = 'flyer_' + k + '_' + stamp; built++;
    reqs.push({ createShape: { objectId: id, shapeType: kind, elementProperties: { pageObjectId: slide.objectId, size: { width: { magnitude: w, unit: 'EMU' }, height: { magnitude: h, unit: 'EMU' } }, transform: { scaleX: 1, scaleY: 1, translateX: x, translateY: y, unit: 'EMU' } } } });
    reqs.push({ insertText: { objectId: id, text: text, insertionIndex: 0 } });
    reqs.push({ updateTextStyle: { objectId: id, style: { fontSize: { magnitude: kind === 'RECTANGLE' ? 14 : 24, unit: 'PT' }, bold: true }, fields: 'fontSize,bold' } });
    reqs.push({ updatePageElementAltText: { objectId: id, title: T[k], description: 'Make this year’s flyer fills this box each year. Drag it where it goes; keep its alt text.' } });
    if (kind === 'RECTANGLE') reqs.push({ updateShapeProperties: { objectId: id, shapeProperties: { shapeBackgroundFill: { solidFill: { color: { rgbColor: { red: 1, green: 1, blue: 1 } } } } }, fields: 'shapeBackgroundFill.solidFill.color' } });
  };
  box('link', 'TEXT_BOX', T.link, Math.round(W * 0.06), Math.round(H * 0.80), Math.round(W * 0.40), Math.round(H * 0.09));
  box('pay', 'TEXT_BOX', T.pay, Math.round(W * 0.06), Math.round(H * 0.68), Math.round(W * 0.25), Math.round(H * 0.10));
  box('qr', 'RECTANGLE', 'QR code', Math.round(W * 0.80), Math.round(H * 0.62), Math.round(H * 0.30), Math.round(H * 0.30));
  reqs.unshift({ updatePageProperties: { objectId: slide.objectId, pageProperties: { pageBackgroundFill: { stretchedPictureFill: { contentUrl: url } } }, fields: 'pageBackgroundFill' } });
  Slides.Presentations.batchUpdate({ requests: reqs }, pid);
  made = made || built > 0; if (made) flyerMove_(pid, flyerFolder_(S, ''));
  var lock = dbLock_();
  try {
    db = dbReadAll_();
    dbSetting_(db, Core.FLYER_PICTURE, link); dbSetting_(db, Core.FLYER_TEMPLATE, pid);
    dbBumpRevision_(db); dbWrite_(db, ['Settings']);
  } finally { lock.releaseLock(); }
  return Object.assign(viewFor_(db, p.year), { template: flyerUrl_('slides', pid), made: made,
    message: made ? 'The flyer template is made. Open it once and drag the three boxes where they go.' : 'The flyer template has your new picture. Your boxes stayed where you put them.' });
}
/** The link printed on the flyer when Link on the flyer is blank: the form's own short link (forms.gle/…), else its long link, without https://. */
function flyerShortLink_(plan) {
  var url = plan.qrUrl;
  try { var s = FormApp.openById(plan.formId).shortenFormUrl(plan.qrUrl); if (/^https:\/\/\S+$/.test(String(s || ''))) url = String(s); } catch (e) { console.warn('The form’s short link: ' + e.message); }
  return url.replace(/^https?:\/\//, '');
}
/** Hiring › Season › Make this year's flyer. p: { year, qr (a base64 PNG of the QR code the page drew), qrFor (the link it encodes) }.
 * The first time: a copy of the template in PiRaiders › <hires' year> › Hiring named "PiRaiders Hiring Flyer 27-28", its three boxes filled,
 * slide 2 the print sheet (4 flyers and cut lines), and a PNG and a PDF beside it. Again the same year: the same three files are updated
 * (links already emailed keep working); other years' files are never touched. Fills This year's flyer (the PDF) and ticks the step. */
function apiHiringFlyerMake(p) {
  ownerOnly_(); p = p || {}; flyerServices_();
  var db = dbReadAll_(), S = Core.settingsMap(db), year = String(p.year || S['Active School Year']), plan = Core.flyerPlan(S, db.Forms, year);
  if (!plan.ok) throw new Error(plan.why);
  if (String(p.qrFor || '') !== plan.qrUrl) throw new Error('The QR code was drawn for another link. Reload the app and try again.');
  var qr = String(p.qr || '').replace(/^data:image\/png;base64,/, '');
  if (qr.length < 100 || qr.length > 500000 || !/^[A-Za-z0-9+\/]+=*$/.test(qr)) throw new Error('The QR code didn’t come through. Try again.');
  var tpl = flyerFile_(plan.template);
  if (!tpl || String(tpl.mimeType) !== 'application/vnd.google-apps.presentation') throw new Error('The flyer template is gone (deleted or in the trash). Press Make the template again in Settings › Hiring › Flyer.');
  var folder = flyerFolder_(S, plan.forYear), old = plan.files || {}, deck = flyerFile_(old.slides), pid;
  if (deck && String(deck.mimeType) === 'application/vnd.google-apps.presentation') pid = String(deck.id);
  else {
    var tlost = flyerLost_((Slides.Presentations.get(plan.template).slides || [])[0]);  // bug-check: checked before a copy is made
    if (tlost.length) throw new Error('The template is missing the box for ' + tlost.join(' and ') + '. Open the template, put it back, and try again.');
    var copy = folder ? DriveApp.getFileById(plan.template).makeCopy(plan.name, folder) : DriveApp.getFileById(plan.template).makeCopy(plan.name); pid = String(copy.getId());
    flyerRecord_(Core.FLYER_FILES + year, JSON.stringify({ slides: pid, png: '', pdf: '' }));  // bug-check: a failed first make is reused, never copied twice
  }
  var again = !!(deck && old.png), linkText = plan.linkText || flyerShortLink_(plan);
  var pres = Slides.Presentations.get(pid), slides = pres.slides || [], first = slides[0];
  if (!first) throw new Error('The flyer has no slide. Delete it in Drive and press Make this year’s flyer again.');
  var W = Number(pres.pageSize && pres.pageSize.width && pres.pageSize.width.magnitude) || 9144000, H = Number(pres.pageSize && pres.pageSize.height && pres.pageSize.height.magnitude) || 5143500;
  var byTag = {}; (first.pageElements || []).forEach(function (e) { var t = String(e.title || ''); if (t && !byTag[t]) byTag[t] = e; });
  var T = Core.FLYER_TAGS, lost = flyerLost_(first);
  if (lost.length) throw new Error('This year’s flyer (' + plan.name + ') is missing the box for ' + lost.join(' and ') + '. Open it in Slides, put it back, and try again.');
  // The QR code: a picture in Drive for a moment, so Slides can fetch it.
  var qrFile = (folder || DriveApp.getRootFolder()).createFile(Utilities.newBlob(Utilities.base64Decode(qr), 'image/png', plan.name + ' QR code.png'));
  var reqs = [];
  try {
    var qrUrl = flyerPictureUrl_(String(qrFile.getId()));
    slides.slice(1).forEach(function (s) { if (/^flyersheet/.test(String(s.objectId))) reqs.push({ deleteObject: { objectId: s.objectId } }); });  // the old print sheet
    [['link', linkText], ['pay', plan.pay]].forEach(function (k) {
      var el = byTag[T[k[0]]], was = flyerText_(el);
      if (was) reqs.push({ replaceAllText: { containsText: { text: was, matchCase: true }, replaceText: k[1], pageObjectIds: [first.objectId] } });
      else reqs.push({ insertText: { objectId: el.objectId, text: k[1], insertionIndex: 0 } });
    });
    var box = byTag[T.qr], pic = byTag[T.qrImage];
    if (pic) reqs.push({ replaceImage: { imageObjectId: pic.objectId, url: qrUrl, imageReplaceMethod: 'CENTER_INSIDE' } });
    else {
      var picId = 'flyer_qrpic_' + Date.now().toString(36);
      reqs.push({ createImage: { objectId: picId, url: qrUrl, elementProperties: { pageObjectId: first.objectId, size: box.size, transform: box.transform } } });
      reqs.push({ updatePageElementAltText: { objectId: picId, title: T.qrImage, description: 'The QR code to the application form. Make this year’s flyer replaces it.' } });
      reqs.push({ updateShapeProperties: { objectId: box.objectId, shapeProperties: { shapeBackgroundFill: { propertyState: 'NOT_RENDERED' }, outline: { propertyState: 'NOT_RENDERED' } }, fields: 'shapeBackgroundFill.propertyState,outline.propertyState' } });
      if (flyerText_(box)) reqs.push({ deleteText: { objectId: box.objectId, textRange: { type: 'ALL' } } });
    }
    Slides.Presentations.batchUpdate({ requests: reqs }, pid);
  } finally { try { qrFile.setTrashed(true); } catch (e) { /* left in the folder */ } }
  // The PNG of slide 1, then the print sheet from that picture: 4 flyers on slide 2 with cut lines (on Letter, landscape, they print 5.5" wide).
  var th = null;
  for (var tries = 0; tries < 3 && !th; tries++) {
    try { th = Slides.Presentations.Pages.getThumbnail(pid, first.objectId, { 'thumbnailProperties.mimeType': 'PNG', 'thumbnailProperties.thumbnailSize': 'LARGE' }); }
    catch (e) { if (tries === 2 || !/429|quota|rate/i.test(String(e.message))) throw new Error('Google didn’t draw the flyer (' + String(e.message).slice(0, 100) + ')'); Utilities.sleep(20000); }
  }
  var png = UrlFetchApp.fetch(String(th.contentUrl)).getBlob(); png.setName(plan.name + '.png');
  var sid = 'flyersheet' + Date.now().toString(36), grid = Core.flyerSheetBoxes(W, H, Math.round(W * 0.02)), sheet = [{ createSlide: { objectId: sid, insertionIndex: 1, slideLayoutReference: { predefinedLayout: 'BLANK' } } }];
  grid.boxes.forEach(function (b, i) {
    sheet.push({ createImage: { objectId: sid + 'p' + i, url: String(th.contentUrl), elementProperties: { pageObjectId: sid, size: { width: { magnitude: b.w, unit: 'EMU' }, height: { magnitude: b.h, unit: 'EMU' } }, transform: { scaleX: 1, scaleY: 1, translateX: b.x, translateY: b.y, unit: 'EMU' } } } });
  });
  grid.cuts.forEach(function (c, i) {
    var v = c.x1 === c.x2, cid = sid + 'c' + i;
    sheet.push({ createShape: { objectId: cid, shapeType: 'RECTANGLE', elementProperties: { pageObjectId: sid, size: { width: { magnitude: v ? FLYER_EMU_ : c.x2 - c.x1, unit: 'EMU' }, height: { magnitude: v ? c.y2 - c.y1 : FLYER_EMU_, unit: 'EMU' } }, transform: { scaleX: 1, scaleY: 1, translateX: v ? c.x1 - FLYER_EMU_ / 2 : c.x1, translateY: v ? c.y1 : c.y1 - FLYER_EMU_ / 2, unit: 'EMU' } } } });
    sheet.push({ updateShapeProperties: { objectId: cid, shapeProperties: { shapeBackgroundFill: { solidFill: { color: { rgbColor: { red: 0.6, green: 0.6, blue: 0.6 } } } }, outline: { propertyState: 'NOT_RENDERED' } }, fields: 'shapeBackgroundFill.solidFill.color,outline.propertyState' } });
  });
  Slides.Presentations.batchUpdate({ requests: sheet }, pid);
  var pdf = DriveApp.getFileById(pid).getAs('application/pdf'); pdf.setName(plan.name + '.pdf');
  var keep = function (id, blob, mime) {
    var f = flyerFile_(id);
    if (f && String(f.mimeType) === mime) { Drive.Files.update({ name: blob.getName() }, String(f.id), blob, { supportsAllDrives: true }); return String(f.id); }
    return String((folder || DriveApp.getRootFolder()).createFile(blob).getId());
  };
  var files = { slides: pid, png: keep(old.png, png, 'image/png'), pdf: keep(old.pdf, pdf, 'application/pdf') }, now = hiringNow_();
  var lock = dbLockAfterSend_(3, 30000);
  if (!lock) throw new Error('The flyer is made in ' + plan.where + ', but the Sheet was busy, so This year’s flyer isn’t filled in. Press Make this year’s flyer again.');
  try {
    db = dbReadAll_();
    dbSetting_(db, Core.FLYER_FILES + year, JSON.stringify(files)); dbSetting_(db, Core.FLYER_MADE + year, now); dbSetting_(db, 'Hiring Flyer Link', flyerUrl_('pdf', files.pdf));
    dbBumpRevision_(db); dbWrite_(db, ['Settings']);
  } finally { lock.releaseLock(); }
  return Object.assign(viewFor_(db, year), { flyer: { name: plan.name, where: folder ? plan.where : 'My Drive', linkText: linkText, pay: plan.pay, again: again,
    slides: flyerUrl_('slides', files.slides), png: flyerUrl_('png', files.png), pdf: flyerUrl_('pdf', files.pdf) },
    message: (again ? 'This year’s flyer is updated' : 'This year’s flyer is made') + ' in ' + (folder ? plan.where : 'My Drive') + '.' });
}
