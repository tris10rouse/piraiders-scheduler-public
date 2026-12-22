/* Field trips: one district request per shift and school, the CSV that FieldTrips.ahk fills the
 * district form from, a copy-by-hand fallback, and the venue, campus and bell schedule tables
 * behind it (Setup › Field trips). The rules live in Core.fieldTrips so the server and the page agree.
 * 2.83.2 (R-118 step 2b, 2200): a greyed-out Download, Save to Drive or Roster CSV says why (FT.whyOff, FT.whyRoster).
 * 2.47.0 (R-67, 1381, 1384): Hide approved and not needed (App.ui.ftHideDone); Setup › Field trips › Names matched on imports (Forget).
 * 2.33.0 (R-43): Save to Drive puts the field trip CSV in Exports › Field trips.
 * 2.12.0: "open the event" links land on Events › List.
 * 2.25.1: an unconfirmed date's Show me goes to the event's Date confirmed box (fix kind eventConfirm).
 * 2.21.0 (decision 648): the bell schedule has column headings, so Find a setting finds it. */
'use strict';

const FT = {
  label: { OnCampus: 'On campus', Day: 'Day trip' },
  cls: { 'To do': 'warn', Exported: 'info', Submitted: 'info', Approved: 'ok', 'Not needed': 'outline' },
  statuses: ['To do', 'Exported', 'Submitted', 'Approved', 'Not needed'],
  /** Every request this year (cached on the model, which is rebuilt after each edit). */
  all() { const M = App.M; if (!M._ft) M._ft = C.fieldTrips(M); return M._ft; },
  /** Students on these requests with no legal first name yet (one entry each). */
  needLegal(reqs) {
    const seen = {}, out = [];
    reqs.forEach(r => r.students.forEach(st => { if (!st.hasLegal && !seen[st.key]) { seen[st.key] = 1; out.push(st); } }));
    return out;
  },
  forShift(key) { return FT.all().filter(r => r.shift.key === key); },
  /** 2.47.0 (R-67, 1381): what Hide approved and not needed hides. A request that changed after you filed it, or a form to withdraw, always shows. */
  done(r) { return (r.status === 'Approved' || r.status === 'Not needed') && !r.changed && !(r.withdrawn && r.status !== 'Not needed') && !(r.status === 'Approved' && !(r.students || []).length); },  // 2.49.1: an approved form with nobody left on it is one to withdraw: always shown
  hidden(r) { return !!App.ui.ftHideDone && FT.done(r); },
  /** One status for a shift with several schools: the one that needs you most. */
  summary(sh) {
    const reqs = FT.forShift(sh.key);
    if (!reqs.length) return { text: 'Crew first', cls: 'outline' };
    if (reqs.some(r => r.changed)) return { text: 'Changed', cls: 'bad' };
    for (const st of ['To do', 'Exported', 'Submitted', 'Approved']) if (reqs.some(r => r.status === st)) return { text: st, cls: FT.cls[st] };
    return { text: 'Not needed', cls: 'outline' };
  },
  /** Requests that still need you soon (Home). */
  due(days) {
    const today = App.M.now.slice(0, 10), until = C.addDays(today, days || 21);
    return FT.all().filter(r => r.date >= today && r.date <= until && (r.status === 'To do' || r.changed || (r.withdrawn && r.status !== 'Not needed')));  // 2.19.1: a form to withdraw counts
  },
  defaultPick(r, today) { return r.ready && r.date >= today && (r.status === 'To do' || r.changed); },
  /** A Show me button for one problem on a request (2.9.0): lands on the box that fixes it. */
  /** R-45 part 2 (3735): a problem the Students column already shows as a tag (no legal name, no ID). */
  byTag: f => !!f && (f.kind === 'id' || (f.kind === 'student' && f.field === 'First Name' && !f.sym)),  // bug-check: a name starting with a symbol has no tag: it keeps its red line
  showMe(f) { const t = FT.showAttrs(f); return t ? ' <button class="btn xs ghost" data-act="go"' + t + '>Show me</button>' : ''; },
  /** The data-* of a Show me jump (2.34.0: also the row's double-click, decision 1004). '' = none. */
  showAttrs(f) {
    if (!f) return '';
    // Values go inside the selector's quotes (H.css); the whole selector then goes into the attribute (esc).
    const to = sel => ' data-to="' + esc(sel) + '"', v = H.css;
    const trips = ' data-tab="setup" data-ui-setup-view="trips"';
    const stu = (k, field) => ' data-tab="setup" data-ui-setup-view="students" data-ui-stu-filter="All"' + to('[data-key="' + v(k) + '"][data-k="' + v(field) + '"]||[data-stu-row="' + v(k) + '"]');
    const t = { campus: trips + to('[data-school="' + v(f.school) + '"][data-k="' + v(f.field || 'Campus Name') + '"]'),
      address: trips + to('[data-key="' + v(f.venue) + '"][data-k="' + v(f.field || 'Street Address') + '"]||[data-key="' + v(f.venue) + '"][data-k="Street Address"]'),
      venueNew: '',  // 2.34.0: its Edit venue… button opens the venue itself (decision 1003)
      // 2.34.0 (decision 1004): the setting that's wrong (or the first one missing), not the first empty box.
      settings: trips + to(f.keys && f.keys[0] ? '[data-fid="' + (f.keys[0] === 'Field Trip Form URL' ? 'ft-url' : 'ft-' + v(f.keys[0])) + '"]' : f.missing && f.missing[0] ? '[data-fid="ft-' + v(f.missing[0]) + '"]' : '[data-change="ftSetting"][value=""]||[data-change="ftSetting"]'),
      eventVenue: ' data-tab="' + ((App.M.eventByKey[f.event] || {}).independent ? 'i-games' : 'events') + '" data-ui-event-key="' + esc(f.event) + '" data-ui-event-scope="season" data-ui-ev-view="list"' + to('[data-fid="ev-Venue"]'),
      eventName: ' data-tab="' + ((App.M.eventByKey[f.event] || {}).independent ? 'i-games' : 'events') + '" data-ui-event-key="' + esc(f.event) + '" data-ui-event-scope="season" data-ui-ev-view="list"' + to('[data-fid="ev-Event Name"]'),
      eventConfirm: ' data-tab="' + ((App.M.eventByKey[f.event] || {}).independent ? 'i-games' : 'events') + '" data-ui-event-key="' + esc(f.event) + '" data-ui-event-scope="season" data-ui-ev-view="list"' + to('[data-change="evCheck"][data-k="Tentative"]'),
      student: f.student ? stu(f.student, f.field) : '', school: f.student ? stu(f.student, 'School') : '',
      id: f.student ? ' data-tab="people" data-ui-people-view="students" data-ui-person-key="' + esc(f.student) + '"' + to('[data-fid="ct-id"]||[data-act="contactEdit"][data-student="' + v(f.student) + '"]||[data-act="showContact"]') : '' }[f.kind];
    return t || '';
  },
  /** 2.83.2 (R-118 step 2b): why Download for FieldTrips.ahk and Save to Drive are greyed out ('' = they work). */
  whyOff(nChosen, reqs) {
    if (App.readOnly()) return 'This school year is read-only: nothing to download.';
    // 2.94.0 (2341, your Keep): unsaved edits no longer grey it out; Download saves them first (Views.files.main says so on the button).
    if (!reqs.length) return 'No request in this range to download.';
    if (!reqs.some(r => r.ready)) return 'No request is ready: fix the problems in the list first.';
    return nChosen ? '' : 'Tick a request to download it.';
  },
  /** Why one request's Roster CSV is greyed out. */
  whyRoster(r) { return r.past ? 'This trip is over.' : r.withdrawn ? 'Not needed any more.' : !r.students.length ? 'Nobody is on this shift yet.' : 'Fix its problems first.'; },
  setupMissing() { const S = App.M.settings; return ['Field Trip Sponsor ID', 'Field Trip Sponsor Last Name', 'Field Trip Sponsor Cell'].filter(k => !String(S[k] || '').trim()); },
  /** Everything FieldTrips.ahk types into the district form, in the form's order (no student IDs). */
  formValues(r) {
    const S = k => C.ftSetting(App.M, k), day = r.type === 'Day', t = x => C.fmtTime(x).replace(' ', ' ');
    const md = d => d.slice(5, 7) + '/' + d.slice(8, 10) + '/' + d.slice(0, 4);
    const rows = [['Sponsor employee ID', S('Field Trip Sponsor ID')], ['Sponsor last name', S('Field Trip Sponsor Last Name')], ['Sponsor cell', S('Field Trip Sponsor Cell')],
      ['Substitute needed', 'No'], ['Department', 'PiRaider'], ['Requesting campus', r.campus['Campus Name'] || ''], ['Field trip type', day ? 'Day' : 'On Campus (During Regular School Day)']];
    if (day) rows.push(['Depart from other than a district campus', 'No'], ['Departing from this campus', r.campus['Campus Name'] || ''], ['Sack lunch required', 'No']);
    rows.push(['Field trip event name', r.name], ['Destination / venue', r.venue['Form Name'] || r.venue.Venue || '']);
    if (day) rows.push(['Address', r.venue['Street Address'] || ''], ['City', r.venue.City || ''], ['State', r.venue.State || ''], ['ZIP', r.venue.ZIP || '']);
    rows.push(['Departure date', md(r.departDate)], ['Class release time', t(r.release)], ['Departure time', t(r.depart)], ['Return date', md(r.returnDate)], ['Return time', t(r.ret)],
      ['Itinerary', S('Field Trip Itinerary')], ['TEKS correlation', S('Field Trip TEKS')], ['Transportation required', 'No'], ['Student group', S('Field Trip Student Group')],
      ['Number of students', String(r.students.length)], ['Number of faculty', S('Field Trip Faculty Count')], ['Number of non-staff', S('Field Trip Non-Staff Count')], ['Roster file (FieldTrips.ahk makes it)', r.roster]);
    return rows;
  }
};

/* ---------------- Field trips (2.103.0: its own place; was Crews › Files › Field trips) */
/* 2.84.0 (R-118 slice 1): Crews › Files › Field trips (was Crews › Files › Field trips); built to DESIGN.md (.ds). */
Views.export.trips = function () {
  const M = App.M, u = App.ui, today = M.now.slice(0, 10), scope = u.ftScope || 'upcoming';
  let reqs = FT.all();
  if (scope === 'month') reqs = reqs.filter(r => r.date.slice(0, 7) === u.month);
  else if (scope === 'upcoming') reqs = reqs.filter(r => r.date >= today);
  // 2.47.0 (R-67): Hide approved and not needed. A request that changed after it was filed, or a form to withdraw, always shows.
  const hideDone = !!u.ftHideDone, before = reqs.length;
  if (hideDone) reqs = reqs.filter(r => !FT.done(r));
  const nHidden = before - reqs.length;
  const hideBox = '<label class="check" title="Approved and Not needed requests. A request that changed after you filed it always shows."><input type="checkbox" data-change="ftHideDone" data-fid="ftHideDone"' + (hideDone ? ' checked' : '') + '>Hide approved and not needed</label>';
  const hiddenNote = nHidden ? '<span class="muted ds-2" data-ft-hidden>' + plural(nHidden, 'request') + ' hidden · <button class="linkish" data-act="ftShowDone">Show them</button></span>' : '';
  const sel = u.ftSel || {}, picked = r => r.ready && (sel[r.key] !== undefined ? sel[r.key] : FT.defaultPick(r, today));
  const chosen = reqs.filter(picked), students = chosen.reduce((n, r) => n + r.students.length, 0);
  const missing = FT.setupMissing();
  const nFix = FIX.fixAllCount('trips');
  // 2.83.2 (R-118 step 2b): a greyed-out button says why, on it and beside it.
  const whyOff = FT.whyOff(chosen.length, reqs), whyDrive = whyOff || (Api.demo ? 'Save to Drive works in your real app, not in this preview.' : '');
  const head = '<div class="row">' + UI.rangeSeg('ftScope', 'ftScope', scope, [['upcoming', 'Upcoming'], 'MONTH', ['all', 'Whole year']], 'Which requests') + hideBox + hiddenNote + '<span class="grow"></span>' + FIX.fixAllButton('trips', nFix, true) +
    '' +  // 2.84.0 (5-second test): Download for FieldTrips.ahk is the Files title row's blue button (Views.files.main)
    '<button class="btn sm" data-act="ftDownload" data-mode="drive"' + (whyDrive ? ' disabled aria-describedby="ftWhy" title="' + esc(whyDrive) + '"' : '') + '>' + icon('drive') + 'Save to Drive</button></div>' +
    (whyDrive && !whyOff ? '<div class="muted ft-why ds-2" id="ftWhy" data-ft-why>' + esc('Save to Drive: ' + whyDrive.charAt(0).toLowerCase() + whyDrive.slice(1)) + '</div>' : '');
  // 2.84.0 (5-second test): when Download is blocked by something this screen fixes, that fix is the blue button (Views.files.main).
  const nick0 = FT.needLegal(reqs.filter(r => !r.past && !r.withdrawn));
  App.tmp.ftMain = { n: chosen.length, why: whyOff, fix: whyOff && missing.length ? 'setup' : whyOff && nick0.length && !chosen.length ? 'legal' : '', nick: nick0.length, save: App.readOnly() ? 0 : Store.pending.size };  // 2.94.0 (2341): save = edits Download saves first
  // Row 25 part 2 (3961): the grey line that said how a field trip goes is Field trips' Help now.
  const intro = (missing.length ? '<div class="note warn row"><span>Add your ' + esc(missing.map(k => k.replace('Field Trip ', '').toLowerCase()).join(', ')) + ' before the first download.</span>' + (App.tmp.ftMain.fix === 'setup' ? '' : '<span class="grow"></span><button class="btn xs" data-act="ftSetup">Settings › Crews › Field trip forms</button>') + '</div>' : '') +  // 2.84.0: the title row's blue button while it blocks Download
    (Store.pending.size && !App.readOnly() ? '<div class="muted ds-2" data-ft-savefirst>Download saves your ' + plural(Store.pending.size, 'unsaved edit') + ' to the Sheet first: the file is built from what’s in the Sheet.</div>' : '');  // 2.94.0 (2341)
  if (!reqs.length) return intro + head + '<div class="empty">' + (nHidden ? 'Every request in this range is approved or not needed.' : FT.all().length ? 'No requests in this range.' : 'No shift needs a field trip form yet. Tick “Needs a field trip form” on a shift in Events.') + '</div>';
  const nick = FT.needLegal(reqs.filter(r => !r.past && !r.withdrawn));  // past requests are done; only upcoming ones need names
  const nickNote = nick.length ? '<div class="note warn row"><span>The district form takes legal first names. ' + (nick.length === 1 ? '1 student needs one' : nick.length + ' students need one') + ' (' + esc(nick.slice(0, 6).map(st => st.name).join(', ') + (nick.length > 6 ? '…' : '')) + '). Schedules and posts keep the names they go by.</span>' + (App.tmp.ftMain.fix === 'legal' ? '' : '<span class="grow"></span><button class="btn xs" data-act="ftLegal">Add legal names</button>') + '</div>' : '';  // 2.84.0: the title row's blue button while it blocks Download
  const rows = reqs.map(r => {
    const on = picked(r), st = r.status;
    // 2.34.0 (R-37): each problem's Fix or Choose buttons beside Show me (decision 1002).
    // R-45 part 2 (3735): a missing legal name or district ID is said once, by the student's tag; its red line goes and its Fill in… / Show me
    // move under the students (FT.byTag). Every other problem keeps its red line.
    const fixBtns = (x, i) => (r.past ? '' : ' ' + FIX.buttons({ src: 'trips', id: r.key + '#' + i, fx: C.tripFix(M, r, (r.fixes || [])[i], x) }, null, true)) + FT.showMe((r.fixes || [])[i]);
    const tagged = r.issues.map((x, i) => FT.byTag((r.fixes || [])[i]));
    const flags = r.issues.map((x, i) => tagged[i] ? '' : '<div class="ft-issue">' + icon('warn', 'ico-sm') + '<span class="ft-msg">' + esc(x) + '</span>' + fixBtns(x, i) + '</div>').join('') + r.notes.map((x, i) => '<div class="' + (r.changed && i === 0 ? 'ft-issue' : 'ft-note') + '">' + esc(x) + '</div>').join('');
    const who = r.name + ', ' + r.school;
    const jump = !r.past && FT.showAttrs((r.fixes || [])[0]);  // 2.34.0 (decision 1004): double-click lands on the first problem's box
    return '<tr class="' + (r.ready ? '' : r.past ? 'past' : 'blocked') + '"' + ' data-event="' + esc(r.event.key) + '"' + (jump ? ' data-dbl="go"' + jump + ' data-dbl-tip="go to its first problem"' : ' data-dbl="openEvent" data-dbl-tip="open the event"') + '><td class="ft-pick"><label class="cbx"><input type="checkbox" data-change="ftPick" data-key="' + esc(r.key) + '"' + (on ? ' checked' : '') + (r.ready ? '' : ' disabled') + ' aria-label="Include ' + esc(who) + '"></label></td>' +
      '<td class="tnum ft-date"><b>' + esc(C.fmtDate(r.date)) + '</b>' + (r.past ? '<div class="muted ds-sm">Past</div>' : '') + '</td>' +
      '<td class="ft-req"><div><b>' + esc(r.name) + '</b></div><div class="row" style="gap:4px;margin-top:4px">' + tag(r.school, 'outline') + tag(FT.label[r.type], r.type === 'Day' ? 'info' : 'outline') + (r.periods ? tag('Periods ' + r.periods, 'outline') : '') + '</div>' + flags + '</td>' +
      '<td class="ft-stu" data-l="Students">' + (r.students.length ? r.students.map(s => '<div>' + esc((s.first || s.name) + ' ' + s.last) + (s.hasLegal ? '' : ' <span class="tag warn">no legal name</span>') + (s.hasId ? '' : ' <span class="tag bad">no ID</span>') + '</div>').join('') : '<span class="muted">Nobody</span>') +
        r.issues.map((x, i) => tagged[i] ? '<div class="row ft-tagfix" data-ft-tagfix style="gap:4px;margin-top:4px">' + fixBtns(x, i) + '</div>' : '').join('') + '</td>' +
      '<td class="tnum ft-time" data-l="Release → return">' + esc(C.fmtTime(r.release)) + ' → ' + esc(C.fmtTime(r.ret)) + (r.returnDate !== r.departDate ? ' <span class="muted">(+1 day)</span>' : '') + '</td>' +
      '<td class="ft-status" data-l="Status"><select class="sel sm" style="width:auto;min-width:120px" data-change="ftStatus" data-key="' + esc(r.key) + '" aria-label="Status of ' + esc(who) + '">' + FT.statuses.map(x => opt(x, x, st)).join('') + '</select>' +
        (r.row && r.row['Exported At'] ? '<div class="muted ds-sm ds-mt1">Exported ' + esc(C.fmtDate(String(r.row['Exported At']).slice(0, 10))) + '</div>' : '') + '</td>' +
      '<td class="ft-acts"><button class="btn xs" data-act="ftValues" data-key="' + esc(r.key) + '" aria-label="Form values for ' + esc(who) + '">Form values</button> <button class="btn xs ghost" data-act="ftRoster" data-key="' + esc(r.key) + '"' + (r.ready ? '' : ' disabled title="' + esc(FT.whyRoster(r)) + '"') + ' aria-label="Roster CSV for ' + esc(who) + '">Roster CSV</button>' + (r.ready || r.issues.length ? '' : '<div class="muted ds-sm ds-mt1" data-ft-why-row>' + esc(FT.whyRoster(r)) + '</div>') + '</td></tr>';  // R-45 part 2 (3735): "Fix its problems first." stays on the button's mouse-over only: the problems are in the row
  }).join('');
  return intro + head +
    '<div class="muted ds-2">' + (chosen.length ? plural(chosen.length, 'request') + ' with ' + plural(students, 'student') + ' selected.' : 'Nothing selected. Ready requests that still need a form are ticked for you.') + '</div>' +
    nickNote + '<div class="scroll-x" data-keep="ft"><table class="tbl ft-tbl"><thead><tr><th></th><th>Date</th><th>Request</th><th>Students</th><th>Release → return</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="note">FieldTrips.ahk never signs or submits. It fills one browser tab per request and stops for your review. Without it, use <b>Form values</b> and <b>Roster CSV</b> to fill a form by hand (open the CSV in Excel and save it as .xlsx if the form wants a workbook). <b>Excel drops a leading 0 from a Student ID#</b>: open the CSV with Data › From Text/CSV and set that column to Text, or retype those IDs.</div>';
};

/* ---------------- Setup › Field trip forms (2.48.0, R-44, 1394, 1395, 1400: Form details here; Venues, Campuses and Names matched on imports in
 * Home › Settings › Places; the Bell schedule in Home › Settings › School calendar). */
Views.setup.trips = function () { return this.tripParts().form + this.officePanel(); };  // R-138: Attendance offices under Form details
Views.setup.tripParts = function () {
  const M = App.M, S = M.settings, listed = M.db.Lists.map(l => l.Schools).filter(Boolean);
  // 2.9.3: also schools your students or campuses use that aren't in Lists › Schools, so a field trip's Show me has a box to land on.
  const schools = listed.concat(M.students.map(s => s.school).concat((M.db.Campuses || []).map(c => c.School)).filter((sc, i, a) => sc && listed.indexOf(sc) < 0 && a.indexOf(sc) === i));
  const set = (label, k, type, hint) => '<label class="field">' + label + (hint ? ' <span class="hint">' + hint + '</span>' : '') + '<input class="inp" ' + (type ? 'type="' + type + '" ' : '') +
    'value="' + esc(S[k] !== undefined && S[k] !== '' ? S[k] : (k === 'Field Trip Earliest Release' ? '08:00' : '')) + '" placeholder="' + esc(C.ftSetting(M, k)) + '" data-change="ftSetting" data-k="' + esc(k) + '" data-fid="ft-' + esc(k) + '"></label>';
  const form = this.panel('Form details', 'What every request repeats', '<div class="grid-2">' +
    set('Sponsor employee ID', 'Field Trip Sponsor ID', '', 'Required') + set('Sponsor last name', 'Field Trip Sponsor Last Name', '', 'Required') + set('Sponsor cell', 'Field Trip Sponsor Cell', 'tel', 'Required') +
    set('Student group', 'Field Trip Student Group') + set('Itinerary', 'Field Trip Itinerary') + set('TEKS correlation', 'Field Trip TEKS') +
    set('Faculty going', 'Field Trip Faculty Count', 'number') + set('Non-staff going', 'Field Trip Non-Staff Count', 'number') +
    set('Release lead (minutes)', 'Field Trip Release Lead (min)', 'number', 'Only for a school with no bell schedule') + set('Earliest release', 'Field Trip Earliest Release', 'time') +
    '</div><label class="field" style="margin-top:12px">District form address <span class="hint">FieldTrips.ahk checks that Chrome is on this page</span><input class="inp" value="' + esc(S['Field Trip Form URL'] || '') + '" placeholder="' + esc(C.ftSetting(M, 'Field Trip Form URL')) + '" data-change="ftSetting" data-k="Field Trip Form URL" data-fid="ft-url"></label>' +
    '<div class="note" style="margin-top:12px">Every request says: substitute <b>No</b>, department <b>PiRaider</b>, transportation <b>No</b>, sack lunch <b>No</b>. With a bell schedule (your Field Tripper rule): students leave at the start of the period the work starts in and are back at the start of the next period after work ends, or at the end of the school day; periods missed skip Lunch. Without one: release is the work start minus the lead (never before the earliest release) and the return is the work end.</div>');
  // R-136 part 5 (decisions 3437–3450): Campuses, Venues and the Bell schedule read as plain text; a click opens one box (CELL.box, app-base.js)
  const cb = (box, label, fid) => CELL.box(box, { label, fid });
  const camp = this.panel('Campuses', 'As the district form lists them', CELL.hint() + '<div class="scroll-x"><table class="tbl ft-camp"><thead><tr><th>School</th><th>Campus name on the form</th><th>Campus number</th></tr></thead><tbody>' +
    schools.map(sc => { const r = (M.db.Campuses || []).find(c => c.School === sc) || {};
      return '<tr><td><b>' + esc(sc) + '</b></td><td>' + cb('<input class="inp sm" style="min-width:220px" value="' + esc(r['Campus Name'] || '') + '" data-change="ftCampus" data-school="' + esc(sc) + '" data-k="Campus Name" aria-label="' + esc(sc) + ' campus name">', 'Campus name on the form, ' + sc, 'camp-' + sc + '-name') + '</td>' +
        '<td>' + cb('<input class="inp sm" style="width:90px" value="' + esc(r['Campus ID'] || '') + '" data-change="ftCampus" data-school="' + esc(sc) + '" data-k="Campus ID" aria-label="' + esc(sc) + ' campus number">', 'Campus number, ' + sc, 'camp-' + sc + '-id') + '</td></tr>'; }).join('') + '</tbody></table></div>');
  const used = {}; M.events.forEach(e => { if (e.venue) used[C.norm(e.venue)] = (used[C.norm(e.venue)] || 0) + 1; });
  const VK = { 'Form Name': 'Name on the form', 'Street Address': 'Street address', City: 'City', State: 'State', ZIP: 'ZIP', 'Home School': 'Home school' };
  const vin = (r, k, w) => cb('<input class="inp sm" style="width:' + w + 'px" value="' + esc(r[k] || '') + '" data-change="ftVenue" data-key="' + esc(r.Venue) + '" data-k="' + esc(k) + '" aria-label="' + esc(r.Venue + ' ' + k) + '">', VK[k] + ', ' + r.Venue, 'ven-' + r.Venue + '-' + k);
  const venues = (M.db.Venues || []).slice().sort((a, b) => String(a.Venue).localeCompare(b.Venue));
  const missingVenues = Object.keys(used).filter(v => !venues.some(x => C.norm(x.Venue) === v));
  const ven = this.panel('Venues', 'Home school decides: On campus or Day trip', (missingVenues.length ? '<div class="note warn" style="margin-bottom:12px">Events use venues that are not listed yet: ' + esc(M.events.filter(e => missingVenues.indexOf(C.norm(e.venue)) >= 0).map(e => e.venue).filter((v, i, a) => a.indexOf(v) === i).join(', ')) + '.</div>' : '') +
    (venues.length ? CELL.hint() : '') + '<div class="scroll-x" data-keep="venues"><table class="tbl ft-ven"><thead><tr><th>Venue (as on events)</th><th>Name on the form</th><th>Home school</th><th>Street address</th><th>City</th><th>State</th><th>ZIP</th><th></th></tr></thead><tbody>' +
    venues.map(r => '<tr><td style="max-width:220px;overflow-wrap:anywhere"><b>' + esc(r.Venue) + '</b><div class="muted" style="font-size:12px">' + plural(used[C.norm(r.Venue)] || 0, 'event') + '</div></td><td>' + vin(r, 'Form Name', 170) + '</td>' +
      '<td>' + cb('<select class="sel sm" style="min-width:190px" data-change="ftVenue" data-key="' + esc(r.Venue) + '" data-k="Home School" aria-label="' + esc(r.Venue) + ' home school">' + opt('', 'None (Day trip for all)', r['Home School']) + schools.map(x => opt(x, x, r['Home School'])).join('') + '</select>', VK['Home School'] + ', ' + r.Venue, 'ven-' + r.Venue + '-Home School') + '</td>' +
      '<td>' + vin(r, 'Street Address', 200) + '</td><td>' + vin(r, 'City', 100) + '</td><td>' + vin(r, 'State', 54) + '</td><td>' + vin(r, 'ZIP', 72) + '</td>' +
      '<td><button class="icon-btn sm" data-act="ftVenueDel" data-key="' + esc(r.Venue) + '" aria-label="Remove ' + esc(r.Venue) + '"' + (used[C.norm(r.Venue)] ? ' disabled title="Used by events"' : '') + '>' + icon('minus', 'ico-sm') + '</button></td></tr>').join('') +
    '</tbody></table></div><div class="note" style="margin-top:12px">A venue whose home school matches the student’s school is an <b>On campus</b> request (no address needed). Anything else is a <b>Day</b> trip from the student’s own campus and needs the full address.</div>',
    '<button class="btn sm" data-act="ftVenueAdd">' + icon('plus') + 'Add venue</button>');
  const bells = M.db['Bell Schedule'] || [];
  const bell = this.panel('Bell schedule', 'Sets release, return and the periods each trip misses', (bells.length ? CELL.hint() : '') + '<div class="grid-2" data-bell-table>' + schools.map(sc => {
    const rows = bells.filter(b => b.School === sc).sort((a, b) => String(a.Start).localeCompare(String(b.Start)));
    return '<div style="min-width:0"><div class="lbl" style="margin-bottom:8px">' + esc(sc) + '</div><div class="scroll-x"><table class="tbl"><thead><tr><th>Period</th><th title="When each period starts; the last bell is the end of the last period">Bell schedule start</th><th>Bell schedule end</th><th></th></tr></thead><tbody>' + rows.map(b => '<tr><td><b>' + esc(b.Period) + '</b></td>' +
      ['Start', 'End'].map(k => '<td>' + cb('<input class="inp sm" type="time" style="width:120px" value="' + esc(b[k]) + '" data-hold="1" data-change="ftBell" data-key="' + esc(sc + '|' + b.Period) + '" data-k="' + esc(k) + '" aria-label="' + esc(sc + ' period ' + b.Period + ' ' + k) + '">', 'Bell schedule ' + k.toLowerCase() + ', ' + sc + ' period ' + b.Period, 'bell-' + sc + '-' + b.Period + '-' + k) + '</td>').join('') +
      '<td><button class="icon-btn sm" data-act="ftBellDel" data-key="' + esc(sc + '|' + b.Period) + '" aria-label="Remove period ' + esc(b.Period) + '">' + icon('minus', 'ico-sm') + '</button></td></tr>').join('') +
      '</tbody></table></div><div class="row" style="margin-top:8px;flex-wrap:wrap">' + [['bp', 'Period', 'text', 80], ['bs', 'Start', 'time', 120], ['be', 'End', 'time', 120]].map(([id, l, t, w]) =>
      '<input class="inp sm" type="' + t + '" style="width:' + w + 'px" id="' + esc(id) + '-' + esc(sc) + '" data-fid="' + esc(id) + '-' + esc(sc) + '" data-input="ftBellDraft" data-enter="ftBellAdd" data-school="' + esc(sc) + '" data-k="' + esc(id) + '"' + (App.readOnly() ? ' disabled' : '') + (t === 'text' ? ' placeholder="Period"' : '') + ' value="' + esc(((App.ui.ftBellNew || {})[sc] || {})[id] || '') + '" aria-label="New period ' + l.toLowerCase() + ' (' + esc(sc) + ')">').join('') +
      '<button class="btn xs" data-act="ftBellAdd" data-school="' + esc(sc) + '">Add</button></div></div>';
  }).join('') + '</div>');
  return { form, camp, ven, memo: Views.setup.tripsMemo(), bell };
};
/** 2.47.0 (R-67): the names you matched to yours (Settings › Import Names): each import and Match it to a venue I already have use them.
 * A sport you don't film (an empty match) is listed in Independent › Setup › Sports instead. */
Views.setup.tripsMemo = function () {
  const memo = C.importMemo(App.M.settings), KIND = { venue: 'Venue', school: 'School', type: 'Event type' }, ro = App.readOnly();
  const rows = Object.keys(memo).filter(k => memo[k] !== '' && KIND[k.split(':')[0]]).sort((a, b) => a.localeCompare(b));
  if (!rows.length) return '';
  return this.panel('Names matched on imports', plural(rows.length, 'name'), '<div class="scroll-x" data-import-memo><table class="tbl memo-tbl"><thead><tr><th>On a schedule</th><th>Yours</th><th class="memo-kind">Kind</th><th></th></tr></thead><tbody>' +
    rows.map(k => '<tr><td>' + esc(k.slice(k.indexOf(':') + 1)) + '</td><td><b>' + esc(memo[k]) + '</b></td><td class="muted memo-kind">' + KIND[k.split(':')[0]] + '</td><td>' +
      (ro ? '' : '<button class="btn xs ghost" data-act="importForget" data-k="' + esc(k) + '" aria-label="' + esc('Forget ' + k.slice(k.indexOf(':') + 1)) + '">Forget</button>') + '</td></tr>').join('') +
    '</tbody></table></div><div class="note" style="margin-top:12px">Every import (Events › Grid › Import events…, calendar links) matches these names by itself, and so does <b>Match it to a venue I already have</b> when a venue isn’t listed. Forget one and the next import asks again.</div>');
};

/* ---------------- actions */
Object.assign(Act, {
  ftScope(el) { App.ui.ftScope = el.dataset.v; App.persistUI(); UI.render(); },
  /** 2.47.0 (R-67): Hide approved and not needed (this computer remembers it). */
  ftHideDone(el) { App.ui.ftHideDone = !!el.checked; App.persistUI(); UI.render(); },
  ftShowDone() { App.ui.ftHideDone = false; App.persistUI(); UI.render(); },
  /** 2.47.0 (R-67): forget a name matched on imports (Setup › Field trips › Names matched on imports). */
  importForget(el) {
    const memo = C.importMemo(App.M.settings), k = el.dataset.k; if (!(k in memo)) return;
    delete memo[k];
    Store.commit('Forget a matched name', tx => tx.patch('Settings', 'Import Names', { Value: JSON.stringify(memo) }));
    UI.toast('Forgotten: the next import asks again. Save to keep it.', '', 5000, { label: 'Undo', run: () => Store.undoStep() });
  },
  ftPick(el) { App.ui.ftSel = Object.assign({}, App.ui.ftSel, { [el.dataset.key]: el.checked }); UI.render(); },
  ftSetup() { UI.goTo({ tab: 'setup', ui: { setupView: 'trips' } }); },
  ftStudents() { UI.goTo({ tab: 'hm-students' }); },
  ftStatus(el) {
    const k = el.dataset.key, r = FT.all().find(x => x.key === k); if (!r) return;
    const now = App.now(), v = el.value;
    Store.commit('Field trip ' + r.school + ' · ' + r.name + ': ' + v, tx => Act._ftPut(tx, r, v, now));
  },
  /** One request's status row (Status, the first Submitted At, the fingerprint of what was filed). */
  _ftPut(tx, r, v, now) {
    const k = r.key, cur = tx.get('Field Trips', k);
    const base = cur || { 'Shift Key': r.shift.key, School: r.school, 'School Year': App.M.year, Status: 'To do', 'Exported At': '', 'Export Hash': '', 'Submitted At': '', Notes: '', 'Updated At': now };
    // 2.19.1 (QA): a request you filed by hand keeps a fingerprint too, so a later change still says "Changed since exported".
    const filed = ['Exported', 'Submitted', 'Approved'].indexOf(v) >= 0;
    tx.put('Field Trips', Object.assign({}, base, { Status: v, 'Submitted At': v === 'Submitted' && !base['Submitted At'] ? now : base['Submitted At'], 'Export Hash': filed && !base['Export Hash'] && r.hash ? r.hash : base['Export Hash'], 'Updated At': now }));
  },
  async ftDownload(el) {
    // 2.94.0 (R-118 step 6, 2341, your Keep, Nov 10): your unsaved edits are saved to the Sheet first, then the file is built from the saved
    // Sheet (the server reads it). If the save fails, nothing downloads and the message says why. The CSV and its SchemaVersion don't change.
    if (App.tmp.ftBusy) return;  // a second press while it works does nothing
    App.tmp.ftBusy = true;
    try { await Act._ftDownload(el); } finally { App.tmp.ftBusy = false; }
  },
  async _ftDownload(el) {
    let saved = 0;
    if (Store.pending.size) {
      for (let i = 0; App.busy && i < 200; i++) await new Promise(r => setTimeout(r, 50));  // a save already on its way finishes first
      const win = !!$('#overlay'); saved = Store.pending.size; await App.save(false, true);
      if (!win && $('#overlay')) { UI.toast('Nothing downloaded: the Sheet changed while you worked. Read the window, then download again.', 'err', 12000); return; }  // the save's conflict window
      if (Store.pending.size || App.saveError) { UI.toast('Nothing downloaded: your ' + plural(saved, 'edit') + ' couldn’t be saved to the Sheet' + (App.saveError ? ' (' + App.saveError.replace(/\.$/, '') + ')' : '') + ', and the file is built from the Sheet. They’re kept here: press Save to Sheet, then download again.', 'err', 12000); return; }
    }
    const today = App.M.now.slice(0, 10), sel = App.ui.ftSel || {}, scope = App.ui.ftScope || 'upcoming';
    const keys = FT.all().filter(r => (scope === 'all' || (scope === 'month' ? r.date.slice(0, 7) === App.ui.month : r.date >= today)) && r.ready && !FT.hidden(r) && (sel[r.key] !== undefined ? sel[r.key] : FT.defaultPick(r, today))).map(r => r.key);
    if (!keys.length) { UI.toast((saved ? 'Saved your ' + plural(saved, 'edit') + ' to the Sheet. ' : '') + 'Tick at least one ready request.'); return; }
    const filed = FT.all().filter(r => keys.indexOf(r.key) >= 0 && (r.status === 'Submitted' || r.status === 'Approved'));
    if (filed.length && !await UI.confirm('Send ' + plural(filed.length, 'filed request') + ' again?', filed.map(r => r.name + ' (' + r.school + ', ' + r.status.toLowerCase() + ')').join('; ') +
      '. Downloading marks ' + (filed.length === 1 ? 'it' : 'them') + ' Exported again, so you know a corrected form still has to be submitted.', 'Download anyway')) return;
    // B-03 (backlog, 2602): what each request was before, so a file that never arrives puts them back (an unsaved change with Undo).
    const prev = keys.map(k => ({ k, row: Object.assign({}, Store.get('Field Trips', k) || {}) }));
    let marked = false;
    try {
      App.busy = true; UI.renderMast();
      const res = await Api.fieldTrips({ year: App.viewYear, keys, mark: true });
      if (res.db) { Store.rebase(res.db, res.revision); App.ui.ftSel = {}; App.rebuild(); marked = true; }
      // 2.33.0 (R-43): Save to Drive puts it in Exports › Field trips.
      if (el.dataset.mode === 'drive') { if (await UI.drive(res.filename, res.csv, 'text/csv', 'trips') === false) { Act._ftUnmark(prev); return; } }
      else UI.file(res.filename, res.csv, 'text/csv', 'Field trip CSV');
      // 2.94.0 (2349; DESIGN.md › Job chains, 15): Next opens Mark N Submitted… for the requests just downloaded; nothing is marked until you press it there.
      const sub = FT.all().filter(r => keys.indexOf(r.key) >= 0 && r.status === 'Exported').map(r => r.key);
      UI.toast((saved ? 'Saved your ' + plural(saved, 'edit') + ' to the Sheet, then built the file. ' : '') + res.message, '', 12000, sub.length ? { label: 'Next: Mark ' + sub.length + ' Submitted…', run: () => Act.ftSubmitOpen({ dataset: { keys: sub.join(',') } }) } : null);
    } catch (e) { if (marked) Act._ftUnmark(prev, e.message); else UI.toast('Couldn’t build the file: ' + e.message, 'err', 8000); }
    finally { App.busy = false; UI.render(); }
  },
  /** B-03 (backlog, 2602): the requests were marked Exported but the file never arrived (the download or the Drive save failed):
   * each goes back to the status it had (a new one to To do), as an unsaved change with Undo, like the Status menu. */
  _ftUnmark(prev, why) {
    const now = App.now();
    Store.commit('Put back ' + plural(prev.length, 'field trip request') + ' (the file didn’t arrive)', tx => prev.forEach(p => {
      const cur = tx.get('Field Trips', p.k); if (!cur) return;
      const was = p.row.Status ? p.row : { Status: 'To do', 'Exported At': '', 'Export Hash': '' };
      tx.put('Field Trips', Object.assign({}, cur, { Status: was.Status, 'Exported At': was['Exported At'] || '', 'Export Hash': was['Export Hash'] || '', 'Updated At': now }));
    }));
    UI.toast((why ? 'Couldn’t build the file: ' + why + '. ' : 'The file wasn’t saved. ') + 'The ' + plural(prev.length, 'request') + ' went back to the status ' + (prev.length === 1 ? 'it' : 'they') + ' had: press Save to Sheet, then try again.', 'err', 12000);
  },
  /** 2.94.0 (2349; DESIGN.md › Job chains, 15): Mark N Submitted… after a download: the requests just exported, all ticked. Nothing changes
   * until you press Mark N Submitted, after you've filed the forms; then it's an unsaved change with Undo, as the Status menu is. */
  ftSubmitOpen(el) {
    const keys = String(el.dataset.keys || '').split(',').filter(Boolean), list = FT.all().filter(r => keys.indexOf(r.key) >= 0 && r.status === 'Exported');
    if (!list.length) { UI.toast('Those requests aren’t waiting to be submitted any more.'); return; }
    App.tmp.ftSub = { keys: list.map(r => r.key), on: Object.fromEntries(list.map(r => [r.key, true])) };
    Act._ftSubDraw();
  },
  _ftSubDraw() {
    const st = App.tmp.ftSub; if (!st) return;
    const list = FT.all().filter(r => st.keys.indexOf(r.key) >= 0), n = list.filter(r => st.on[r.key]).length;
    UI.modal('<div class="modal-h"><div class="modal-t">Mark ' + plural(list.length, 'request') + ' Submitted</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-ft-submit>' +
      '<p class="muted" style="margin:0">Mark them once you’ve reviewed, signed and submitted each form in Chrome. Untick one you haven’t submitted yet.</p>' +
      '<div class="stack" style="gap:8px">' + list.map(r => '<label class="check"><input type="checkbox" data-change="ftSubPick" data-key="' + esc(r.key) + '"' + (st.on[r.key] ? ' checked' : '') + '><span><b>' + esc(C.fmtDate(r.date)) + '</b> ' + esc(r.name) + ' <span class="muted">' + esc(r.school + ' · ' + plural(r.students.length, 'student')) + '</span></span></label>').join('') + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="ftSubmitGo" data-fid="ft-submit-go"' + (n ? '' : ' disabled title="Tick a request you submitted"') + '>Mark ' + n + ' Submitted</button></div>');
  },
  ftSubPick(el) { const st = App.tmp.ftSub; if (!st) return; st.on[el.dataset.key] = !!el.checked; const b = $('#overlay [data-act="ftSubmitGo"]'), n = st.keys.filter(k => st.on[k]).length;
    if (b) { b.textContent = 'Mark ' + n + ' Submitted'; b.disabled = !n; if (n) b.removeAttribute('title'); else b.title = 'Tick a request you submitted'; UI.whyTabs($('#overlay')); } },  // bug-check (2350): its reason a Tab stop when greyed
  ftSubmitGo() {
    const st = App.tmp.ftSub; if (!st) return;
    const now = App.now(), list = FT.all().filter(r => st.keys.indexOf(r.key) >= 0 && st.on[r.key] && r.status === 'Exported');
    App.tmp.ftSub = null; UI.closeModal();
    if (!list.length) { UI.toast('Nothing ticked, so nothing changed.'); return; }
    if (Store.commit('Field trips: ' + plural(list.length, 'request') + ' Submitted', tx => list.forEach(r => Act._ftPut(tx, r, 'Submitted', now))))
      UI.toast('Marked ' + plural(list.length, 'request') + ' Submitted. Save to keep it.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  },
  async ftRoster(el) {
    if (Store.pending.size) { UI.toast('Save first, so the roster matches the Sheet.', 'err'); return; }
    try { const res = await Api.fieldTrips({ year: App.viewYear, keys: [el.dataset.key], kind: 'roster', mark: false }); UI.file(res.filename, res.csv, 'text/csv', 'Roster'); }
    catch (e) { UI.toast('Couldn’t build the roster: ' + e.message, 'err', 8000); }
  },
  ftValues(el) {
    const r = FT.all().find(x => x.key === el.dataset.key); if (!r) return;
    const rows = FT.formValues(r);
    App._ftCopy = rows;
    UI.modal('<div class="modal-h"><div class="modal-t" style="overflow-wrap:anywhere;min-width:0">Form values: ' + esc(r.name) + ' · ' + esc(r.school) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' +
      (r.issues.length ? '<div class="note bad" style="margin-bottom:12px">' + r.issues.map(esc).join('<br>') + '</div>' : '') +
      // 2.95.1 (R-118 step 6 release 4b, 2421): the title says what the window is; one line says what to do with it
      '<p style="margin-top:0" data-fv-lead><b>Copy each value into the district field trip form, top to bottom.</b> <span class="muted">FieldTrips.ahk types them for you; this is for filling one by hand. Student IDs are only in the roster.</span></p><div class="fv-list">' +
      rows.map((x, i) => '<div class="fv"><div class="fv-k">' + esc(x[0]) + '</div><div class="fv-v">' + esc(x[1] || '—') + '</div>' + (x[1] ? '<button class="icon-btn sm" data-act="ftCopy" data-i="' + esc(i) + '" aria-label="Copy ' + esc(x[0]) + '">' + icon('copy', 'ico-sm') + '</button>' : '<span></span>') + '</div>').join('') +
      '</div></div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>', { wide: true });
  },
  ftCopy(el) { const x = (App._ftCopy || [])[+el.dataset.i]; if (x) UI.copy(x[1], null, x[0]); },
  /** Legal first names for the students on upcoming requests who do not have one yet. */
  ftLegal() {
    const list = FT.needLegal(FT.all().filter(r => !r.past && !r.withdrawn));
    if (!list.length) { UI.toast('Everyone on an upcoming request has a legal first name.'); return; }
    UI.modal('<div class="modal-h"><div class="modal-t">Legal first names</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b">' +
      '<p class="muted" style="margin-top:0">For the district form and rosters only. Schedules, posts and messages keep the name each student goes by. Leave a box empty to skip that student for now.</p>' +
      '<div class="stack" style="gap:8px">' + list.map(st => '<div class="row legal-row"><span class="legal-who"><b>' + esc(st.name) + '</b> <span class="muted">' + esc(st.last) + '</span></span>' +
        '<input class="inp sm" id="lg-' + esc(st.key) + '" data-legal="' + esc(st.key) + '" placeholder="Legal first name" autocomplete="off" aria-label="' + esc(st.name + ' legal first name') + '">' +
        '<button class="btn xs ghost" data-act="ftLegalSame" data-student="' + esc(st.key) + '" title="Their legal first name is the same">Same as ' + esc(st.name) + '</button></div>').join('') + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="ftLegalSave">Save names</button></div>');
  },
  ftLegalSame(el) { const i = $('#lg-' + el.dataset.student); if (i) { i.value = H.stu(el.dataset.student).name; i.focus(); } },
  ftLegalSave() {
    const vals = Array.from(document.querySelectorAll('[data-legal]')).map(i => [i.dataset.legal, i.value.trim()]).filter(x => x[1]);
    UI.closeModal();
    if (!vals.length) return;
    const n = Store.commit('Legal first names', tx => vals.forEach(([k, v]) => { if (tx.get('Students', k)) tx.patch('Students', k, { 'First Name': v }); }));
    if (n) UI.toast(plural(vals.length, 'legal first name') + ' added. Save to Sheet to keep them.');
  },
  ftSetting(el) {
    let v = el.type === 'text' || el.tagName === 'TEXTAREA' ? C.noLeadSym(el.value).trim() : el.value.trim();  // 2.49.1: = + - @ come off as you type (the CSV)
    if (el.type === 'number' && v !== '') { const n = Math.round(Number(v)); if (!isFinite(n) || n < 0 || n > 240) { UI.toast('Enter a whole number from 0 to 240.', 'err'); UI.render(true); return; } v = String(n); }
    if (el.type === 'time' && v) v = C.normTime(v);
    if (el.dataset.k === 'Field Trip Form URL' && v && !/^https:\/\//i.test(v)) { UI.toast('The form address starts with https://', 'err'); UI.render(true); return; }
    if (el.dataset.k === 'Field Trip Sponsor Cell' && v && v.replace(/\D/g, '').length !== 10) { UI.toast('Enter a 10-digit phone number, like (972) 555-0100.', 'err'); UI.render(true); return; }
    Act._setting(el.dataset.k, v, 'Field trip setting: ' + el.dataset.k.replace('Field Trip ', ''));
  },
  ftCampus(el) {
    const sc = el.dataset.school, k = el.dataset.k, v = C.noLeadSym(el.value).trim();  // 2.49.1: the CSV
    Store.commit('Campus ' + sc + ': ' + k, tx => { const cur = tx.get('Campuses', sc); if (cur) tx.patch('Campuses', sc, { [k]: v }); else tx.put('Campuses', { School: sc, 'Campus Name': '', 'Campus ID': '', Notes: '', [k]: v }); });
  },
  ftVenue(el) {
    const v = ['Form Name', 'Street Address', 'City'].indexOf(el.dataset.k) >= 0 ? C.noLeadSym(el.value).trim() : el.value.trim();  // 2.34.0 (decision 1005)
    if (el.dataset.k === 'ZIP' && v && !/^\d{5}(-\d{4})?$/.test(v)) { UI.toast('ZIP is 5 digits (or ZIP+4).', 'err'); UI.render(true); return; }
    if (el.dataset.k === 'State' && v && !/^[A-Za-z]{2}$/.test(v)) { UI.toast('Use the two-letter state, like TX.', 'err'); UI.render(true); return; }
    Store.commit('Venue ' + el.dataset.key + ': ' + el.dataset.k, tx => tx.patch('Venues', el.dataset.key, { [el.dataset.k]: el.dataset.k === 'State' ? v.toUpperCase() : v })); },
  async ftVenueDel(el) {
    const k = el.dataset.key, others = (App.years || []).filter(y => y.year !== App.viewYear).length;
    if (others && !await UI.confirm('Remove ' + k + '?', 'No ' + App.viewYear + ' event uses it, but events in other school years might. Their past field trip records keep their status; only new requests need the venue.', 'Remove venue', 'danger')) return;
    Store.commit('Remove venue ' + k, tx => tx.del('Venues', k)); UI.toast('Venue removed.', '', 4000, { label: 'Undo', run: () => Store.undoStep() });
  },
  ftVenueAdd() {
    UI.modal('<div class="modal-h"><div class="modal-t">Add venue</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<label class="field">Venue name <span class="hint">Exactly as you will pick it on events</span><input id="nvName" class="inp" autofocus></label>' +
      '<p class="muted" style="margin:0">Fill in its home school and address in the table afterwards.</p></div><div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="ftVenueCreate">Add</button></div>');
  },
  ftVenueCreate() {
    const name = (($('#nvName') || {}).value || '').trim().replace(/\s+/g, ' ');
    if (!name) { UI.toast('Type the venue name.', 'err'); return; }
    if ((App.M.db.Venues || []).some(v => C.norm(v.Venue) === C.norm(name))) { UI.toast('That venue is already listed.', 'err'); return; }
    UI.closeModal();
    Store.commit('Add venue ' + name, tx => tx.put('Venues', { Venue: name, 'Form Name': name, 'Home School': '', 'Street Address': '', City: 'Wylie', State: 'TX', ZIP: '', Notes: '' }));
  },
  ftBell(el) {
    const [sc, p] = el.dataset.key.split('|'), v = el.value ? C.normTime(el.value) : '', cur = Store.get('Bell Schedule', el.dataset.key) || {};
    if (!v) { UI.toast('A period needs a start and an end. Remove the period instead.', 'err'); UI.render(true); return; }
    const st = el.dataset.k === 'Start' ? v : cur.Start, en = el.dataset.k === 'End' ? v : cur.End;
    if (st && en && C.timeMin(en) <= C.timeMin(st)) { UI.toast('Period ' + p + ' has to end after it starts.', 'err'); UI.render(true); return; }
    Store.commit('Bell schedule ' + sc + ' ' + p, tx => tx.patch('Bell Schedule', el.dataset.key, { [el.dataset.k]: v }));
  },
  ftBellDraft(el) {
    const sc = el.dataset.school, n = App.ui.ftBellNew = App.ui.ftBellNew || {};
    n[sc] = Object.assign({}, n[sc], { [el.dataset.k]: el.value });
  },
  ftBellDel(el) { Store.commit('Remove period', tx => tx.del('Bell Schedule', el.dataset.key)); },
  ftBellAdd(el) {
    const sc = el.dataset.school, g = id => (($('#' + id + '-' + CSS.escape(sc)) || {}).value || '').trim();
    const p = g('bp'), st = g('bs'), en = g('be');
    if (!p || !st || !en) { UI.toast('Give the period a name, a start and an end.', 'err'); return; }
    if (C.timeMin(C.normTime(en)) <= C.timeMin(C.normTime(st))) { UI.toast('The period has to end after it starts.', 'err'); return; }
    if (Store.rows('Bell Schedule').some(b => b.School === sc && C.norm(b.Period) === C.norm(p))) { UI.toast('Period ' + p + ' is already listed for ' + sc + '.', 'err'); return; }
    if (App.ui.ftBellNew) delete App.ui.ftBellNew[sc];
    Store.commit('Add period ' + p + ' (' + sc + ')', tx => tx.put('Bell Schedule', { School: sc, Period: p, Start: C.normTime(st), End: C.normTime(en) }));
    const f = $('#bp-' + CSS.escape(sc)); if (f) f.focus();
  }
});
EDIT_ACTS.add('ftStatus'); EDIT_ACTS.add('ftDownload'); EDIT_ACTS.add('ftSubmitOpen'); EDIT_ACTS.add('ftSubPick'); EDIT_ACTS.add('ftSubmitGo'); EDIT_ACTS.add('ftSetting'); EDIT_ACTS.add('ftCampus'); EDIT_ACTS.add('ftVenue'); EDIT_ACTS.add('ftVenueDel');
EDIT_ACTS.add('ftBellDraft'); EDIT_ACTS.add('ftVenueAdd'); EDIT_ACTS.add('ftVenueCreate'); EDIT_ACTS.add('ftBell'); EDIT_ACTS.add('ftBellDel'); EDIT_ACTS.add('ftBellAdd');

/* ---------------- R-138 part 1 (decisions 3034 to 3043): Email attendance to the offices… on the event's Prep tab. One email per
 * school that had students field-tripped out, from you, only on your press of Send: the event's FieldTrips.ahk rows for that school
 * plus an Attendance column. The window shows IDs as ••12; the server builds the file with the real ones and sends it. */
const OFC = {
  list(evKey) { return C.officeTrips(App.M, evKey, FT.all()); },
  /** The Prep tab's button: once a filed request's shift is over. */
  button(ev) {
    const l = OFC.list(ev.key).filter(o => o.over);
    if (!l.length) return '';
    const left = l.filter(o => !o.sent).length;
    return '<div class="row" data-of-row style="gap:8px;margin-top:4px"><span class="muted ds-sm">' + (left ? 'Attendance for the attendance offices: ' + plural(left, 'school') + ' not sent yet.' : 'Attendance emailed to ' + (l.length === 1 ? 'the attendance office.' : 'both attendance offices.')) + '</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="ofOpen" data-event="' + esc(ev.key) + '" data-fid="of-open">' + icon('mail') + 'Email attendance to the offices…</button></div>';
  },
  html(evKey) {
    const M = App.M, ev = M.eventByKey[evKey]; if (!ev) return '';
    const t = App.tmp.of || {}, l = OFC.list(evKey).filter(o => o.over), first = l.find(o => !o.sent && !o.unmarked && C.officeAddresses(M, o.school).length);
    const sec = l.map(o => {
      const to = C.officeAddresses(M, o.school), mail = C.officeMail(M, ev, o), again = t.again === o.school, main = again || (first && first.school === o.school);
      const why = o.unmarked ? 'Mark attendance first: ' + o.unmarked + ' of ' + o.total + ' not marked (the Crew tab).' : !to.length ? 'Add ' + o.campus + '’s attendance office address in Settings › Crews › Field trip forms › Attendance offices.' : '';
      const sendBtn = o.sent && !again ? '<button class="btn sm" data-act="ofAgain" data-school="' + esc(o.school) + '">Send again…</button>' :
        '<button class="btn sm' + (main ? ' primary' : '') + '" data-act="ofSend" data-event="' + esc(evKey) + '" data-school="' + esc(o.school) + '"' + (again ? ' data-again="1"' : '') + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' + (again ? 'Send again to ' : 'Send to ') + esc(o.campus) + '</button>';
      return '<section class="stack of-school" style="gap:8px" data-of-school="' + esc(o.school) + '"><div class="row" style="gap:8px"><b>' + esc(o.campus) + '</b>' + (o.sent ? tag('Sent ' + C.fmtStamp(o.sent.at), 'ok') : '') + '<span class="grow"></span></div>' +
        (again ? '<div class="note warn" data-of-again>Sent ' + esc(C.fmtStamp(o.sent.at)) + ' to ' + esc(o.sent.to) + '. Send it again?</div>' : '') +
        (why ? '<div class="note bad" data-of-why>' + esc(why) + '</div>' : '') +
        '<div class="fv-list"><div class="fv"><div class="fv-k">To</div><div class="fv-v" data-of-to>' + esc(to.join(', ') || '—') + '</div><span></span></div><div class="fv"><div class="fv-k">Cc</div><div class="fv-v">You</div><span></span></div>' +
        '<div class="fv"><div class="fv-k">Subject</div><div class="fv-v">' + esc(mail.subject) + '</div><span></span></div><div class="fv"><div class="fv-k">Message</div><div class="fv-v" style="white-space:pre-wrap">' + esc(mail.body) + '</div><span></span></div>' +
        '<div class="fv"><div class="fv-k">Attached</div><div class="fv-v">' + esc(mail.filename) + ' · the FieldTrips.ahk columns plus Attendance · ' + plural(o.rows.length, 'row') + '</div><span></span></div></div>' +
        '<div class="scroll-x"><table class="tbl" data-of-rows><thead><tr><th>Student</th><th>Shift</th><th>Student ID</th><th>Attendance</th></tr></thead><tbody>' +
        o.rows.map(x => '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.shift) + '</td><td>' + (x.idTail ? '••' + esc(x.idTail) : '—') + '</td><td>' + (x.word ? esc(x.word) : tag('Not marked', 'bad')) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="row" style="gap:8px"><button class="btn sm ghost" data-act="ofFile" data-event="' + esc(evKey) + '" data-school="' + esc(o.school) + '"' + (o.unmarked ? ' disabled title="' + esc(why) + '"' : '') + '>' + icon('down') + 'Download the file</button><span class="muted ds-sm">To attach it yourself instead</span><span class="grow"></span>' + sendBtn + '</div></section>';
    }).join('');
    return '<div class="modal-h"><div class="modal-t">Email attendance to the offices: ' + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack"><p style="margin-top:0" class="muted">One email per school, from you, with you in Cc: the field trip file for that school’s students, with whether each was there. Nothing goes until you press Send.</p>' +
      (sec || '<div class="note">No filed field trip form on this event has ended yet.</div>') + '</div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>';
  }
};
Object.assign(Act, {
  ofOpen(el) {
    if (Store.pending.size) { UI.toast('Save first, so the file matches the Sheet.', 'err'); return; }
    App.tmp.of = { event: el.dataset.event, again: '' };
    UI.modal(OFC.html(el.dataset.event), { wide: true, tag: 'office' });
  },
  ofAgain(el) { const t = App.tmp.of; if (!t) return; t.again = el.dataset.school; UI.modal(OFC.html(t.event), { wide: true, tag: 'office' }); },
  async ofSend(el) {
    const t = App.tmp.of; if (!t || App.tmp.ofBusy) return;
    if (Store.pending.size) { UI.toast('Save first, so the file matches the Sheet.', 'err'); return; }
    App.tmp.ofBusy = true; el.disabled = true;
    try {
      const res = await Api.officeSend({ year: App.viewYear, event: el.dataset.event, school: el.dataset.school, again: !!el.dataset.again });
      if (res.db) { Store.rebase(res.db, res.revision); App.rebuild(); }
      t.again = '';
      if ($('#overlay')) UI.modal(OFC.html(t.event), { wide: true, tag: 'office' });
      UI.toast(res.message, res.demo ? '' : 'ok', 10000);
    } catch (e) { UI.toast('Couldn’t send it: ' + e.message, 'err', 10000); el.disabled = false; }
    finally { App.tmp.ofBusy = false; }
  },
  async ofFile(el) {
    if (Store.pending.size) { UI.toast('Save first, so the file matches the Sheet.', 'err'); return; }
    try { const res = await Api.officeFile({ year: App.viewYear, event: el.dataset.event, school: el.dataset.school }); UI.file(res.filename, res.csv, 'text/csv', 'Attendance file'); }
    catch (e) { UI.toast('Couldn’t build the file: ' + e.message, 'err', 8000); }
  },
  ofAddr(el) {
    const v = el.value.split(/[\s,;]+/).map(a => a.trim()).filter(Boolean).join(', ');
    Act._setting(el.dataset.k, v, 'Attendance office: ' + el.dataset.k.replace(C.OFFICE_KEY, ''));
  },
  async ofRead() {
    if (App.tmp.ofBusy) return; App.tmp.ofBusy = true;
    if (Store.pending.size) { UI.toast('Save first, then read the page.', 'err'); App.tmp.ofBusy = false; return; }
    try { const res = await Api.attendanceOfficeRead({ year: App.viewYear }); if (res.db) { Store.rebase(res.db, res.revision); App.rebuild(); } UI.toast(res.message, 'ok'); UI.render(); }
    catch (e) { UI.toast(e.message, 'err', 10000); }
    finally { App.tmp.ofBusy = false; }
  }
});
EDIT_ACTS.add('ofSend'); EDIT_ACTS.add('ofAgain'); EDIT_ACTS.add('ofAddr'); EDIT_ACTS.add('ofRead');

/** Settings › Crews › Field trip forms › Attendance offices (R-138). */
Views.setup.officePanel = function () {
  const M = App.M, S = M.settings, read = S[C.OFFICE_READ_KEY + 'East'], dom = C.districtDomain(S);
  const box = (school, label, hint) => {
    const bad = C.officeAddressBad(M, school), k = C.OFFICE_KEY + school, v = S[k] !== undefined && S[k] !== '' ? S[k] : '';
    return '<label class="field" data-find="Attendance office ' + esc(label) + '" data-set-key="' + esc(k) + '">' + esc(label) + ' <span class="hint">' + hint + '</span>' +
      '<input class="inp" value="' + esc(v) + '" placeholder="' + esc((school === 'High' ? 'attendance@' : 'first.last@' + dom + ', first.last@') + dom) + '" data-change="ofAddr" data-k="' + esc(k) + '" data-fid="of-' + esc(school) + '"></label>' +
      (bad.length ? '<div class="note bad">Not sent to (only @' + esc(dom) + ' addresses): ' + esc(bad.join(', ')) + '</div>' : '');
  };
  return this.panel('Attendance offices', 'Where Email attendance to the offices… sends each school’s field trip attendance',
    '<div class="stack">' + box('High', 'Wylie High', 'The attendance office’s address') +
    box('East', 'Wylie East', 'The two Attendance Clerks on East’s attendance office page' + (read ? ' · read ' + esc(C.fmtDate(read)) : ' · not read yet')) +
    '<div class="row" style="gap:8px"><button class="btn sm" data-act="ofRead" data-fid="of-read">Read East’s page again</button><span class="muted ds-sm">The app reads the clerks’ names and makes first.last@' + esc(dom) + '. If it can’t, type them.</span></div>' +
    '<div class="note">Only @' + esc(dom) + ' addresses typed here ever get this email. It goes only when you press Send on an event’s Prep tab.</div></div>');
};
