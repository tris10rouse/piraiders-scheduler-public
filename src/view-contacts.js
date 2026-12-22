/* 2.78.0 (R-98, your Keep on 2015–2026): Import contacts… (was Update contacts from a file…) in the one import window (IMPW): a link, which tab, Back, a record in Imports; Ask for › Files says the script and other files (no AV sheet). */
/* 2.69.0 (R-97, 1908): the Files tick asks for the script only (no AV sheets). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* PiRaiders Scheduler 2.53.0 (R-73, his Nov 3 note: "make the Home > contacts page look more like a spreadsheet. Like how the students page
 * looks"): one table, a row per contact and a column per box, with Find; the same boxes (data-fid ct-<key>-…) as the cards had.
 * 2.46.0 (R-56, 1331): a Sponsor box on each contact.
 * 2.40.0 — Points of contact (R-52, decisions 1167–1188, 1195–1196).
 * Scheduler › Setup › Contacts and Independent › Setup › Coaches (one list, 1167), the event's Contacts panel (1172), Ask for the
 * script in the Files panel, the To-do's Write email (1181), Update contacts from a file… (1187). The rules are in core.js
 * (contactList, eventContacts, askDates, coachesToCheck, contactMail, contactFilePlan, contactFileOps). Staff only, never a student. */
const CT = {
  schools() { const l = (App.M.db.Lists || []).map(x => x.Schools).filter(Boolean); return l.length ? l : ['High', 'East']; },
  /** Types a contact can cover as a whole (1195): games and sports. scope 'ind' = sports filmed on their own. */
  types(scope) {
    const M = App.M;
    return Object.keys(M.types).filter(t => C.contactTypeOk(M, t) && (scope === 'ind' ? M.types[t].independent : true)).sort();
  },
  /** The contacts a section shows. scope 'ind' (Coaches) = contacts of a sport filmed on its own; filter active | check | inactive. */
  list(scope, filter) {
    const M = App.M, ind = t => !!(M.types[t] && M.types[t].independent);
    let l = (M.contacts || []).filter(c => scope !== 'ind' || ind(c.type) || (!c.type && /head coach/i.test(c.title)));  // a coach with no sport yet stays on Coaches
    if (filter === 'check') l = l.filter(c => c.active && c.checkEach && c.checkedFor !== M.year);
    else if (filter === 'inactive') l = l.filter(c => !c.active);
    else l = l.filter(c => c.active);
    const rank = c => (c.type ? '0' + c.type + '|' + (c.school || '~') : '1') + '|' + (/head coach/i.test(c.title) ? '0' : /assistant coach/i.test(c.title) ? '1' : '2') + '|' + (c.name || '~');  // Q-024: assistants right after their head coach
    return l.sort((a, b) => rank(a).localeCompare(rank(b)));
  },
  /** How many of this year's events a contact covers, and any name that matches no event this year. */
  reach(c) {
    const M = App.M, evs = M.events.filter(e => C.eventContacts(M, e).indexOf(c) >= 0 || C.eventContacts(M, e).some(x => x.key === c.key));
    const names = M.events.map(e => C.norm(e.name)), lost = c.events.filter(n => names.indexOf(C.norm(n)) < 0);
    return { n: evs.length, lost };
  },
  section(scope) {
    const M = App.M, ro = App.readOnly(), f = ['check', 'inactive'].indexOf(App.ui.ctFilter) >= 0 ? App.ui.ctFilter : 'active';
    const all = (M.contacts || []).filter(c => scope !== 'ind' || (M.types[c.type] && M.types[c.type].independent) || (!c.type && /head coach/i.test(c.title)));
    const nAct = all.filter(c => c.active).length, nChk = all.filter(c => c.active && c.checkEach && c.checkedFor !== M.year).length, nIn = all.length - nAct;
    const q = '', list = this.list(scope, f).filter(c => !q || C.norm([c.name, c.title, c.school, c.email, c.phone, c.type, c.sponsor].concat(c.events || []).join(' ')).indexOf(q) >= 0);  // 2.53.0 (R-73): Find
    const seg = '<span class="seg" role="group" aria-label="Show">' + [['active', 'Active (' + nAct + ')'], ['check', 'To check for ' + M.year + ' (' + nChk + ')'], ['inactive', 'Inactive (' + nIn + ')']].map(([v, l]) =>
      '<button class="' + (f === v ? 'on' : '') + '" data-act="ctFilter" data-v="' + esc(v) + '" aria-pressed="' + (f === v) + '">' + esc(l) + '</button>').join('') + '</span>';
    const btns = ro ? '' : '<button class="btn sm primary" data-act="ctAdd" data-scope="' + esc(scope) + '" data-fid="ct-add">' + icon('plus', 'ico-sm') + 'Add contact</button>' +
      '<button class="btn sm ghost" data-act="ctFile" data-fid="ct-file" data-find="Import contacts" data-find-hint="Update contacts from a file; From Rank One" title="The PiRaiders contacts skill’s file (or any CSV, Google Sheet or Excel file with the same columns), from PiRaiders Imports or a link, or From Rank One">Import contacts…</button>';
    const titles = '<datalist id="ct-titles">' + C.CONTACT_TITLES.map(t => '<option value="' + esc(t) + '">').join('') + '</datalist>';
    const evNames = '<datalist id="ct-events">' + Array.from(new Set(M.events.filter(e => !C.contactTypeOk(M, e.type)).map(e => e.name))).sort().map(n => '<option value="' + esc(n) + '">').join('') + '</datalist>';
    const spon = (M.sponsors || []).length || list.some(c => c.sponsor);
    const empty = q ? 'Nobody matches “' + esc(App.ui.ctQ) + '”.' : f === 'check' ? 'Every contact you check each year is checked for ' + esc(M.year) + '.' : f === 'inactive' ? 'No inactive contacts.' : scope === 'ind' ? 'No coaches yet. Add one, or bring in the coaches file.' : 'No contacts yet. Add one, or bring in the coaches file.';
    const head = '<tr><th>Name</th><th>Title</th><th>School</th><th>Email</th><th>Work phone</th>' + (spon ? '<th>Sponsor</th>' : '') + '<th title="Every game of this type">Covers</th><th title="Events by name (; between names)">Events by name</th><th title="Dates: you ask them for next year’s dates. Files: the script and other files for the event">Ask for</th><th title="The new-year To-do asks you to check them each August">Each year</th><th>Active</th><th>This year</th><th></th></tr>';
    const body = '<div class="scroll-x ct-scroll" data-keep="ct-' + esc(scope) + '" data-find-scope="contacts-' + esc(scope) + '"><table class="tbl ct-tbl"><thead>' + head + '</thead><tbody>' +
      (list.length ? list.map(c => this.row(c, scope, ro, spon)).join('') : '<tr><td colspan="' + (spon ? 13 : 12) + '" class="empty">' + empty + '</td></tr>') + '</tbody></table></div>';
    const find = FIND.box('contacts-' + scope, scope === 'ind' ? 'a coach' : 'a contact');  // 2.59.0 (R-81): the one Find
    const title = scope === 'ind' ? 'Coaches' : 'Contacts', sub = scope === 'ind' ? 'The head coaches you ask for dates. The same list as People › Contacts, its sports only.' : 'The people you ask for dates and files. Staff and organizers only, never students.';
    return '<section class="panel" data-ct-section="' + esc(scope) + '"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + title + '</span><span class="muted" style="font-size:14px">' + sub + '</span></div>' +
      '<div class="panel-b stack" style="gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap">' + seg + '<span class="grow"></span>' + btns + find + '</div>' + titles + evNames +
      (ro ? '' : '<p class="stu-edit" data-cell-hint><b>Click any cell to change it.</b> Enter keeps it, Esc puts it back. <span class="cell-add">Add</span> marks a missing name, or an email someone you ask for dates or files needs.</p>') +  // R-136 part 2: the 5-second test (0/4 without it)
      '<div class="ct-list">' + body + '</div>' +
      '<div class="note" style="font-size:13px">A contact covers <b>every game of a type</b> (Volleyball at High; School blank = both schools) or <b>events by name</b> (; between names). Events by name carry over: next year’s event with the same name has the same contact. <b>Dates</b>: you ask them for next year’s dates (the To-do does, after the rollover). <b>Files</b>: you ask them for the script and other files for the event. <b>Check each year</b>: the To-do asks you to check them each August.</div></div></section>';
  },
  /** 2.53.0 (R-73): one contact as a table row; every box keeps its data-fid from the cards (ct-<key>-name, -email, -type…). */
  row(c, scope, ro, spon) {
    const M = App.M, k = c.key, dis = ro ? ' disabled' : '', r = c.row, fid = s => ' data-fid="ct-' + esc(k) + '-' + s + '"';
    // R-136 part 2 (decisions 3437–3450): each cell reads as plain text; a click (or a key) opens the same box as before (CELL, app-base.js).
    // The cell carries the box's old data-fid (ct-<key>-name…), so jumps and Add contact land in it.
    const cellOf = (f, label, w, box, more) => CELL.html(box, Object.assign({ fid: 'ct-' + k + '-' + (f === 'Event Type' ? 'type' : f.toLowerCase().replace(/\W+/g, '')), key: k, k: f, text: r[f] || '', label: label + ', ' + (c.name || 'a contact with no name'), w, table: 'Contacts' }, more || {}));
    const inp = (f, label, w, extra, more) => cellOf(f, label, w, '<input class="inp sm ct-' + f.toLowerCase().replace(/\W+/g, '') + '" style="width:' + w + 'px" value="' + esc(r[f] || '') + '" data-change="ctField" data-key="' + esc(k) + '" data-k="' + esc(f) + '" aria-label="' + esc((c.name || 'Contact') + ' ' + label) + '"' + (extra || '') + '>', more);
    const types = this.types(scope); if (c.type && types.indexOf(c.type) < 0) types.unshift(c.type);
    const schools = this.schools().slice(); if (c.school && schools.indexOf(c.school) < 0) schools.push(c.school);
    const chk = (f, label, on, tip) => '<label class="check" title="' + esc(tip) + '"><input type="checkbox" data-change="ctCheck" data-key="' + esc(k) + '" data-k="' + esc(f) + '"' + (on ? ' checked' : '') + fid(f.toLowerCase().replace(/\W+/g, '')) + dis + '>' + label + '</label>';
    const reach = this.reach(c), cov = C.contactCovers(M, c);
    const typeBad = c.type && !C.contactTypeOk(M, c.type);
    const sel = (f, label, list, cur, w, shown) => cellOf(f, label, w, '<select class="sel sm ct-' + f.toLowerCase().replace(/\W+/g, '') + '" style="width:' + w + 'px" data-change="ctField" data-key="' + esc(k) + '" data-k="' + esc(f) + '" aria-label="' + esc((c.name || 'Contact') + ' ' + label) + '">' + list + '</select>', { list: true, text: shown === undefined ? cur || '' : shown });
    const sponsorSel = sel('Sponsor', 'Sponsor', opt('', '—', c.sponsor) + (M.sponsors || []).filter(s => s.active || s.name === c.sponsor).map(s => opt(s.name, s.name, c.sponsor)).concat(c.sponsor && !(M.sponsors || []).some(s => s.name === c.sponsor) ? [opt(c.sponsor, c.sponsor, c.sponsor)] : []).join(''), c.sponsor, 120);  // 2.46.0 (R-56, 1331)
    const note = c.sponsor ? 'Contact for ' + esc(c.sponsor) + ': never asked for dates or files' : (cov.length ? esc(cov.join(' · ')) + ' · ' : '') + (reach.n ? plural(reach.n, 'event') : 'no event');
    return '<tr class="ct-row' + (c.active ? '' : ' off') + '" data-ct="' + esc(k) + '">' +
      '<td>' + inp('Name', 'Name', 150, ' placeholder="Name" maxlength="80"', { bold: true, need: true }) + '</td><td>' + inp('Title', 'Title', 130, ' placeholder="Title" list="ct-titles" maxlength="60"') + '</td>' +
      '<td>' + sel('School', 'School', opt('', 'Both / district', c.school) + schools.map(s => opt(s, s, c.school)).join(''), c.school, 110, c.school || 'Both / district') + '</td>' +
      '<td>' + inp('Email', 'Email', 210, ' type="email" placeholder="Email" maxlength="120"', { need: c.active && !c.sponsor && (c.dates || c.files) }) + '</td><td>' + inp('Work Phone', 'Work phone', 120, ' type="tel" placeholder="Work phone" maxlength="40"') + '</td>' +
      (spon ? '<td>' + sponsorSel + '</td>' : '') +
      '<td>' + sel('Event Type', 'Covers every game of', opt('', '—', c.type) + types.map(t => opt(t, t, c.type)).join(''), c.type, 130) + '</td>' +
      '<td>' + inp('Events', 'Events by name', 190, ' placeholder="; between names" list="ct-events" maxlength="400"') + '</td>' +
      '<td class="ct-chks">' + chk('Dates', 'Dates', c.dates, 'You ask them for next year’s dates') + chk('Files', 'Files', c.files, 'You ask them for the script') + '</td>' +
      '<td class="ct-chks">' + chk('Check Each Year', 'Check', c.checkEach, 'The new-year To-do asks you to check this contact (head coaches change often)') +
        (c.checkEach ? chk('Checked For', 'Done ' + esc(M.year.slice(2, 4) + '-' + M.year.slice(7)), c.checkedFor === M.year, 'You checked their name, email and phone for ' + M.year) : '') + '</td>' +
      '<td class="ct-chks">' + chk('Active', '<span class="sr">Active</span>', c.active, 'Inactive contacts stay on the list (history) but are never asked') + '</td>' +
      '<td class="ct-l3 muted">' + note + (typeBad ? '<div class="warn-t">' + esc(c.type) + ' isn’t a game type: add its events by name</div>' : '') +
        (reach.lost.length ? '<div class="warn-t">No event this year named ' + esc(reach.lost.map(n => '“' + n + '”').join(', ')) + '</div>' : '') + (c.source ? '<div>from ' + esc(c.source) + '</div>' : '') + '</td>' +
      '<td class="ct-acts">' + this.mailLink([c], 'hello', {}, 'Email') + (ro ? '' : '<button class="linkish" data-act="ctDel" data-key="' + esc(k) + '"' + fid('del') + ' title="Takes them off the list. Undo brings them back.">Remove</button>') + '</td></tr>';
  },
  /** An Outlook link (1176). kind dates | files | hello; o = { events, event }. data-cmail records Asked for a dates email. */
  mailLink(contacts, kind, o, label, cls) {
    const m = C.contactMail(App.M, contacts, kind, o), withEmail = contacts.filter(c => /@/.test(c.email));
    if (!withEmail.length) return kind === 'hello' ? '' : '<span class="muted" style="font-size:13px" title="Add an email in People › Contacts">no email on file</span>';
    const mt = HR.mailto(m.to, m.subject, m.body);
    return '<a class="btn xs' + (cls ? ' ' + cls : '') + '" href="' + esc(mt.href) + '" data-cmail="' + esc(kind) + '" data-contact="' + esc(contacts.map(c => c.key).join(',')) + '" data-copy="' + esc(mt.full ? '' : m.body) + '">' + icon('mail', 'ico-sm') + esc(label) + '</a>';
  },
  /** The To-do's Write email on an Ask for dates item (1181). */
  askBtn(key) {
    const M = App.M, g = C.askDates(M).byContact.find(x => x.contact.key === key); if (!g) return '';
    return this.mailLink([g.contact], 'dates', { events: g.events }, 'Write email', 'primary');
  },
  /** The event's Contacts panel (1172): who covers it, Email, and Add a contact for this event. */
  panel(ev) {
    const M = App.M, ro = App.readOnly(), cs = C.eventContacts(M, ev), game = C.contactTypeOk(M, ev.type);
    const row = c => '<div class="ct-ev" data-ct-ev="' + esc(c.key) + '"><div><b>' + esc(c.name || '(no name)') + '</b> <span class="muted">' + esc([c.title, c.school].filter(Boolean).join(' · ')) + '</span>' +
      (c.dates ? ' ' + tag('Dates', 'outline') : '') + (c.files ? ' ' + tag('Files', 'outline') : '') + '<div class="muted" style="font-size:13px">' + esc([c.email, c.phone].filter(Boolean).join(' · ') || 'No email or phone yet') + ' · ' + esc(C.contactCovers(M, c).join(' · ')) + '</div></div>' +
      '<span class="grow"></span>' + this.mailLink([c], 'hello', { event: ev }, 'Email') + '</div>';
    const add = ro ? '' : '<button class="btn xs" data-act="ctAdd" data-event="' + esc(ev.key) + '" data-fid="ct-ev-add">' + icon('plus', 'ico-sm') + 'Add a contact for this ' + (ev.independent ? 'game' : 'event') + '</button>' +
      (game ? '<button class="btn xs ghost" data-act="ctAdd" data-type="' + esc(ev.type) + '" data-school="' + esc(ev.home) + '" data-fid="ct-ev-addtype">Add one for every ' + esc([ev.home, ev.type].filter(Boolean).join(' ')) + ' game</button>' : '') +
      '<button class="btn xs ghost" data-act="go" data-tab="' + (ev.independent ? 'i-setup' : 'setup') + '"' + (ev.independent ? ' data-ui-i-setup="coaches"' : ' data-ui-setup-view="contacts"') + '>' + (ev.independent ? 'People › Contacts › Coaches' : 'People › Contacts') + '</button>';
    return '<section class="panel" data-contacts="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Contacts</span><span class="muted" style="font-size:13px">Who you ask for this ' + (ev.independent ? 'game' : 'event') + '’s dates' + (ev.independent ? '' : ' and files') + '</span></div>' +
      '<div class="panel-b stack" style="gap:8px">' + (cs.length ? cs.map(row).join('') : '<div class="muted">No contacts yet.</div>') + '<div class="row" style="gap:8px;flex-wrap:wrap">' + add + '</div></div></section>';
  },
  /** Ask for the script, in the Files panel: a crew event with Files contacts and no Script yet. */
  filesAsk(ev, fs) {
    if (ev.independent || ev.cancelled || ev.date < App.M.now.slice(0, 10) || (fs || []).some(f => f.kind === 'Script')) return '';  // bug-check: not for an event already over
    const cs = C.eventContacts(App.M, ev, 'files').filter(c => c.files); if (!cs.length) return '';
    return '<div class="row ct-files" style="gap:8px"><span class="muted" style="font-size:13px">No script yet.</span>' + this.mailLink(cs, 'files', { event: ev }, 'Ask ' + cs.map(c => (c.name || '').split(' ')[0]).filter(Boolean).join(' and ') + ' for the script') + '</div>';
  },

  /* ---- Import contacts… (1187; was Update contacts from a file…, 2.78.0: the one import window, R-98) */
  fileModal() {
    const t = App.tmp.ctf; if (!t) return;
    let body = '', foot = IMPW.foot({});
    if (t.step === 'pick') {
      const rank = '<div class="row ct-rankone" style="gap:8px;align-items:center;flex-wrap:wrap"><button class="btn sm primary" data-act="ctRankOne" data-fid="ct-rankone">' + icon('download', 'ico-sm') + 'From Rank One</button><span class="muted" style="font-size:13px">The head coach of each of your sports at each school, read from the district athletics site (about 30 seconds)</span></div>' +
        '<label class="field">Rank One site<input class="inp" type="url" data-change="ctRankSite" data-fid="ct-ranksite" value="' + esc(C.rankOneSite(App.M.settings)) + '" placeholder="https://….rankone.com"' + (App.readOnly() ? ' disabled' : '') + '></label>';
      body = IMPW.pick({ kind: 'Contacts', noPrimary: true, files: t.files, folder: t.folder, more: t.more, busy: t.busy, error: t.error, act: 'ctFileRead', linkAct: 'ctFileLink', top: rank, filter: f => f.kind === 'csv' || f.kind === 'sheet' || f.kind === 'excel',
        note: 'Or pick a contacts file: the PiRaiders contacts skill’s CSV, or a Google Sheet or Excel file with the same columns. Nothing changes until you press the button at the bottom.' });
    } else if (t.step === 'busy') {
      body = IMPW.wait('Reading ' + (t.name || 'the file') + '…' + (t.rankOne ? ' One page per sport: about 30 seconds.' : ''));
    } else if (t.step === 'tab') {
      body = IMPW.tabs({ name: t.name, tabs: t.tabs, act: 'ctFileTab' }); foot = IMPW.foot({ back: 'ctFile' });
    } else {
      const plan = t.plan, word = { new: 'New', changed: 'Changed', replaced: 'New head coach', same: 'Same', skip: 'Left out' };
      const line = (it, i) => {
        const r = it.row, who = esc(r.Name || '(no name)') + ' <span class="muted">' + esc([r.Title, r.School, r['Event Type']].filter(Boolean).join(' · ')) + '</span>';
        const what = it.kind === 'changed' ? Object.keys(it.fields).filter(f => f !== 'Active').map(f => f + ': ' + (it.cur.row[f] ? '“' + it.cur.row[f] + '” → ' : '') + '“' + it.fields[f] + '”').concat(it.fields.Active ? ['Active again'] : []).join('; ')
          : it.kind === 'replaced' ? 'replaces ' + it.replaces.map(c => c.name).join(', ') + ' (they become Inactive)' : it.kind === 'skip' ? it.why : it.kind === 'same' ? 'nothing to change' : '';
        const what2 = it.kind === 'changed' && it.replaces ? (what ? what + '; ' : '') + 'replaces ' + it.replaces.map(c => c.name).join(', ') + ' as head coach (they become Inactive)' : what;
        const box = it.kind === 'skip' || it.kind === 'same' ? '<span style="width:20px"></span>' : '<label class="cbx"><input type="checkbox" data-change="ctFilePick" data-i="' + esc(i) + '"' + (t.picks[i] ? ' checked' : '') + ' aria-label="Bring in ' + esc(r.Name || '') + '"></label>';
        return '<div class="ct-f-row ' + it.kind + '">' + box + tag(word[it.kind], it.kind === 'skip' ? 'warn' : it.kind === 'same' ? 'outline' : it.kind === 'replaced' ? 'info' : 'A') + '<div><b>' + who + '</b>' + (what2 ? '<div class="muted" style="font-size:13px">' + esc(what2) + '</div>' : '') + '</div></div>';
      };
      const sameN = plan.counts.same || 0, n = C.contactFileCounts(App.M, plan, t.picks), add = n.add, upd = n.update;  // backlog B-09 (PS2): the same counts as the message after Bring in (a new head coach is added, the one replaced is updated)
      body = IMPW.counts({ add, update: upd, left: plan.counts.skip || 0, problems: (t.gaps || []).length }) + '<p style="margin:0"><b>' + esc(t.name) + '</b>' + (t.tab ? ' › ' + esc(t.tab) : '') + ': ' + ['new', 'replaced', 'changed', 'same', 'skip'].filter(k => plan.counts[k]).map(k => plural(plan.counts[k], { new: 'new', replaced: 'new head coach', changed: 'changed', same: 'the same', skip: 'left out' }[k], { new: 'new', replaced: 'new head coaches', changed: 'changed', same: 'the same', skip: 'left out' }[k])).join(', ') + '. Each contact you bring in' + (sameN ? ', and the ' + sameN + ' unchanged,' : '') + ' is marked <b>Checked for ' + esc(App.M.year) + '</b>.</p>' +
        (t.dropped ? '<p class="muted" style="margin:0;font-size:13px" data-impw-left>Left out: ' + plural(t.dropped, 'row') + ' with a student’s school email.</p>' : '') +
        ((t.gaps || []).length ? '<div class="note warn ct-gaps" style="font-size:13px">' + t.gaps.map(g => '<div>⚑ ' + esc(g) + '</div>').join('') + '</div>' : '') +
        ((t.notYours || []).length ? '<p class="muted" style="margin:0;font-size:13px">Not your sports, so left out: ' + esc(t.notYours.join(', ')) + '. A sport becomes yours in Settings › Crews › Event types or Settings › Independent › Sports.</p>' : '') +
        '<div class="ct-f-list">' + plan.items.map(line).join('') + '</div>' + IMPW.land();
      foot = IMPW.foot({ back: 'ctFile', why: 'Nothing to add: tick a contact, or everything here is already in the app.', go: { act: 'ctFileApply', fid: 'ct-file-apply', label: C.importGoLabel(add, upd), disabled: !(add || upd) } });
    }
    UI.modal(IMPW.head('Import contacts') + '<div class="modal-b stack">' + body + '</div>' + foot, { wide: true, tag: 'ctf' });
  }
};

Object.assign(Act, {
  ctFilter(el) { App.ui.ctFilter = el.dataset.v; UI.render(); },
  ctFind(el) { App.ui.ctQ = el.value.slice(0, 60); UI.render(); },  // 2.53.0 (R-73)
  /** Add contact: in Setup, or from an event (its name in Events, 1195) or for every game of its type at its school. */
  ctAdd(el) {
    const M = App.M, ev = el.dataset.event ? M.eventByKey[el.dataset.event] : null, key = H.newKey('Contacts');
    const scope = el.dataset.scope || (ev && ev.independent ? 'ind' : '');
    const row = { 'Contact Key': key, Name: '', Title: scope === 'ind' || (ev && ev.independent) ? 'Head coach' : '', School: el.dataset.school || (ev ? ev.home : ''), Email: '', 'Work Phone': '',  // 2.53.0 bug-check: Work Phone (Phone is never saved)
      'Event Type': el.dataset.type || (ev && ev.independent ? ev.type : scope === 'ind' ? CT.types('ind')[0] || '' : ''), Events: ev && !ev.independent ? ev.name : '', Dates: true, Files: !(ev && ev.independent) && scope !== 'ind',
      'Check Each Year': scope === 'ind' || !!(ev && ev.independent), 'Checked For': M.year, Active: true, Source: '', Notes: '', 'Updated At': App.now() };  // a new contact counts as checked for this year (you just typed them)
    Store.commit('Add contact', tx => tx.put('Contacts', row));
    App.ui.ctFilter = 'active';
    const ind = scope === 'ind' || !!(row['Event Type'] && M.types[row['Event Type']] && M.types[row['Event Type']].independent);  // bug-check: Add contact on Coaches stays on Coaches
    UI.goTo({ tab: ind ? 'i-setup' : 'setup', ui: ind ? { iSetup: 'coaches' } : { setupView: 'contacts' }, to: '[data-fid="ct-' + cssv(key) + '-name"]' });
    setTimeout(() => { const x = $('[data-fid="ct-' + cssv(key) + '-name"]'); if (!x) return; if (x.classList.contains('cell')) CELL.open(x, { list: false }); else x.focus(); }, 60);  // R-136 part 2: the Name cell opens, cursor in it
  },
  ctField(el) {
    const k = el.dataset.k, key = el.dataset.key; let v = String(el.value || '');
    if (k === 'Email') { v = v.trim().toLowerCase(); if (v && !C.EMAIL_OK.test(v)) { UI.toast('That isn’t an email address.', 'err', 6000); UI.render(true); return; } }
    else if (k === 'Events') v = C.contactEventNames(v).map(C.noLeadSym).join('; ');
    else if (k === 'Name' || k === 'Title' || k === 'Work Phone') v = C.noLeadSym(v);
    const patch = { [k]: v, 'Updated At': App.now() };
    // B-06: a student's school email or name is refused in the box itself, before the Sheet would refuse the save (the same rule, applyChanges)
    if ((k === 'Email' || k === 'Name') && v) {
      const was = Store.get('Contacts', key) || {}, db = App.M.db || {};
      if (C.contactIsStudent({ Name: k === 'Name' ? v : was.Name, Email: k === 'Email' ? v : was.Email }, C.settingsMap(db), C.contactKnownPeople(db))) { UI.toast('A student can’t be a contact: that ' + (k === 'Email' ? 'email' : 'name') + ' is a student’s. Contacts are staff and coaches.', 'err', 8000); UI.render(true); return; }
    }
    // A new head coach checks each year (1174): switching the title ticks it once.
    const cur = Store.get('Contacts', key);
    if (k === 'Title' && /head coach/i.test(v) && cur && !/head coach/i.test(String(cur.Title || '')) && !C.bool(cur['Check Each Year'])) { patch['Check Each Year'] = true; if (!cur['Checked For']) patch['Checked For'] = App.M.year; }
    Store.commit('Edit contact: ' + k, tx => tx.patch('Contacts', key, patch));
  },
  ctCheck(el) {
    const k = el.dataset.k, v = k === 'Checked For' ? (el.checked ? App.M.year : '') : el.checked;
    // B-07: a tick that takes the contact out of the list you're looking at (Checked under To check, Active off) puts the cursor on the
    // same box of the next contact (or the one before), not back at the top of the page
    const tr = el.closest && el.closest('tr[data-ct]'), nb = tr && (tr.nextElementSibling || tr.previousElementSibling), part = String(el.dataset.fid || '').slice(('ct-' + el.dataset.key + '-').length);
    if (nb && nb.dataset.ct) UI.focusSoon('[data-fid="ct-' + cssv(nb.dataset.ct) + '-' + part + '"]', 'tr[data-ct="' + cssv(nb.dataset.ct) + '"] input:not([disabled])');
    Store.commit((k === 'Checked For' ? 'Checked for ' + App.M.year : 'Edit contact: ' + k), tx => tx.patch('Contacts', el.dataset.key, { [k]: v, 'Updated At': App.now() }));
  },
  ctDel(el) { const c = Store.get('Contacts', el.dataset.key); Store.commit('Remove contact' + (c && c.Name ? ': ' + c.Name : ''), tx => tx.del('Contacts', el.dataset.key)); UI.toast('Removed' + (c && c.Name ? ': ' + c.Name : '') + '.', '', 6000, [{ label: 'Undo' }]); },  // B-06: its own Undo (was "Undo brings them back." with no button)
  async ctFile() {
    App.tmp.ctf = { step: 'pick', busy: true }; CT.fileModal();
    const mine = App.tmp.ctf;
    try { const r = await Api.importFiles(); if (App.tmp.ctf !== mine || !UI.modalIs('ctf')) return; App.tmp.ctf = { step: 'pick', files: r.files || [], folder: r.folder, more: r.more }; }  // bug-check: closed while it loaded: stays closed
    catch (e) { if (App.tmp.ctf !== mine) return; if (!UI.modalIs('ctf')) { App.tmp.ctf = null; UI.toast(e.message || String(e), 'err', 8000); return; } App.tmp.ctf = { step: 'pick', error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }  // 2.61.1: another window open by then stays
    CT.fileModal();
  },
  ctFileRead(el) { const id = el.dataset.id, f = ((App.tmp.ctf && App.tmp.ctf.files) || []).find(x => x.id === id); Act._ctRead({ id }, f ? f.name : ''); },
  ctFileLink() { const url = IMPW.link(); if (url) Act._ctRead({ url }, url); },
  ctFileTab(el) { const t = App.tmp.ctf; if (t && t.src) Act._ctRead(Object.assign({}, t.src, { tab: el.dataset.tab }), t.name); },
  /** 2.78.0 (R-98): one read for a file, a link or a tab; a workbook with tabs asks which (2019). */
  async _ctRead(src, name) {
    App.tmp.ctf = Object.assign({}, App.tmp.ctf, { step: 'busy', name: name || '' }); CT.fileModal();
    const mine = App.tmp.ctf;
    try {
      const r = await Api.contactsRead(src); if (App.tmp.ctf !== mine || !UI.modalIs('ctf')) return;
      if (r.needTab) { App.tmp.ctf = Object.assign({}, mine, { step: 'tab', src, name: r.name, tabs: r.tabs || [] }); CT.fileModal(); return; }
      const plan = C.contactFilePlan(App.M, r.rows || []), picks = {};
      plan.items.forEach((it, i) => { if (it.kind === 'new' || it.kind === 'changed' || it.kind === 'replaced') picks[i] = true; });
      App.tmp.ctf = { step: 'check', name: r.name, tab: r.tab || '', fileId: IMPW.fileId(r, src), link: !!r.link, plan, picks, dropped: r.dropped || 0 };
    } catch (e) { if (App.tmp.ctf !== mine) return; App.tmp.ctf = Object.assign({}, mine, { step: 'pick' }); if (UI.modalIs('ctf')) CT.fileModal(); UI.toast(e.message || String(e), 'err', 9000); return; }
    CT.fileModal();
  },
  ctRankSite(el) {
    const v = el.value.trim().replace(/\/+$/, '');
    if (v && !C.rankOneSite({ [C.RANKONE_SITE_KEY]: v })) { UI.toast('Type the site’s address, like https://yourdistrict.rankone.com.', 'err'); return; }
    Act._setting(C.RANKONE_SITE_KEY, v, 'Rank One site');
  },
  /** 2.61.0 (R-60): From Rank One: the same check screen as a file, with ⚑ lines for a sport with no head coach listed. */
  async ctRankOne() {
    if (Store.pending.size) { UI.toast('Save first, then press From Rank One.', 'err'); return; }
    App.tmp.ctf = Object.assign({}, App.tmp.ctf, { step: 'busy', name: 'Rank One', rankOne: true }); CT.fileModal();
    const mine = App.tmp.ctf;
    try {
      const r = await Api.contactsRankOne(); if (App.tmp.ctf !== mine || !UI.modalIs('ctf')) return;
      const plan = C.contactFilePlan(App.M, r.rows || []), picks = {};
      plan.items.forEach((it, i) => { if (it.kind === 'new' || it.kind === 'changed' || it.kind === 'replaced') picks[i] = true; });
      App.tmp.ctf = { step: 'check', name: r.name, fileId: 'rankone', plan, picks, dropped: r.dropped || 0, gaps: r.gaps || [], notYours: r.notYours || [] };
    } catch (e) { if (App.tmp.ctf !== mine) return; App.tmp.ctf = Object.assign({}, mine, { step: 'pick', rankOne: false }); if (UI.modalIs('ctf')) CT.fileModal(); UI.toast(e.message || String(e), 'err', 9000); return; }
    CT.fileModal();
  },
  ctFilePick(el) { const t = App.tmp.ctf; if (!t) return; t.picks[el.dataset.i] = el.checked; CT.fileModal(); },
  ctFileApply() {
    const t = App.tmp.ctf; if (!t || !t.plan) return;
    const picks = {}; t.plan.items.forEach((it, i) => { picks[i] = it.kind === 'same' || !!t.picks[i]; });
    const ops = C.contactFileOps(App.M, t.plan, picks, { now: App.now(), keyMax: App.boot.keyMax && App.boot.keyMax.Contacts });
    if (!ops.length) { UI.toast('Nothing to change.'); return; }
    const label = 'Contacts from ' + t.name, nAdd = ops.filter(o => o.row).length;
    const nDone = Store.commit(label, tx => { ops.forEach(o => { if (o.row) tx.put('Contacts', o.row); else tx.patch('Contacts', o.key, o.patch); }); IMPW.record(tx, { kind: 'Contacts', id: t.fileId || 'link', name: t.name + (t.tab ? ' › ' + t.tab : ''), added: nAdd, updated: ops.length - nAdd }); });  // 2.78.0 (R-98, 2018)
    App.tmp.ctf = null; UI.closeModal();
    const n = C.contactFileCounts(App.M, t.plan, t.picks);  // backlog B-09 (PS2): the counts the button showed
    if (nDone) IMPW.saved(plural(n.add, 'contact') + ' added, ' + plural(n.update, 'contact') + ' updated', { file: { kind: 'Contacts', id: t.fileId, link: t.link } });  // R-141: the file to Done  // 2.89.0 (R-118 slice 6, 2298): saved at once
  }
});
EDIT_ACTS.add('ctRankSite'); EDIT_ACTS.add('ctAdd'); EDIT_ACTS.add('ctField'); EDIT_ACTS.add('ctCheck'); EDIT_ACTS.add('ctDel'); EDIT_ACTS.add('ctFile'); EDIT_ACTS.add('ctFileRead'); EDIT_ACTS.add('ctFilePick'); EDIT_ACTS.add('ctFileApply'); EDIT_ACTS.add('ctRankOne'); EDIT_ACTS.add('ctFileLink'); EDIT_ACTS.add('ctFileTab');

/* Outlook links for contacts: a real <a href="mailto:"> (an app action would block it). A long email is copied for pasting;
 * an Ask for dates email notes the day you opened it (Settings › Contacts Asked: <year>), so the To-do says "Asked Aug 3". */
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-cmail]'); if (!a) return;
  if (a.dataset.copy) UI.copy(a.dataset.copy, null, 'Email');
  if (a.dataset.cmail !== 'dates' || App.readOnly()) return;
  const keys = String(a.dataset.contact || '').split(',').filter(Boolean), M = App.M, k = C.CONTACTS_ASKED_PREFIX + M.year;
  const cur = C.contactsAsked(M.settings, M.year), today = App.now().slice(0, 10);
  keys.forEach(x => { cur[x] = today; });
  const had = Store.pending.size, row = Store.get('Settings', k);
  Store.commit('Asked for dates', tx => row ? tx.patch('Settings', k, { Value: JSON.stringify(cur) }) : tx.put('Settings', { Setting: k, Value: JSON.stringify(cur), Notes: 'When you opened each Ask for dates email (People › Contacts). The app keeps this.' }));
  if (!had) App.save();
  UI.toast('Noted: asked today. Send it in Outlook.', '', 5000);
});

/* R-109 part 1 (decisions 3047–3049, 3052): Find dates for last year's copies. One window for every roll-over copy with no date: the district
 * calendar's offer first (read as Check now reads it, when its link is set), then the date of last year's tie (Rollover.gs apiCopyDates:
 * the page holds one school year), else no offer yet. Nothing is saved until Set the ticked dates (one Undo). Rules: Core.findDates,
 * Core.findDatePatches. */
const FDATE = {
  html() {
    const t = App.tmp.fd || {}, rows = t.fd ? t.fd.rows : [], n = rows.filter(r => t.tick[r.i] && C.isDate(t.date[r.i])).length;
    const head = '<div class="modal-h"><div class="modal-t">Find dates for last year’s copies</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    if (t.loading) return head + '<div class="modal-b">' + IMPW.wait('Looking at last year’s events' + (t.dist ? ' and the district calendar' : '') + '…') + '</div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>';
    if (!rows.length) return head + '<div class="modal-b"><div class="note">Every copy from last year has a date.</div></div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>';
    const row = r => {
      const why = r.source === 'district' || r.source === 'claude' ? r.why : r.source === 'tied' ? 'Suggested: ' + r.why : 'No suggestion yet' + (r.why ? ' · ' + r.why : '');
      return '<tr data-fd-row="' + esc(r.event) + '"><td><input type="checkbox" data-change="fdTick" data-i="' + esc(r.i) + '"' + (t.tick[r.i] ? ' checked' : '') + ' aria-label="Use this date for ' + esc(r.name) + '"></td>' +
        '<td><b>' + esc(r.name) + '</b>' + (r.board ? ' <span class="muted ds-sm">Unstaffed</span>' : '') + '<div class="muted ds-sm">Last year ' + esc(C.isDate(r.last) ? C.fmtDate(r.last) : '—') + '</div><div class="ds-sm" data-fd-why' + (r.source === 'claude' ? ' data-fd-claude title="' + esc(why) + '"' : '') + '>' + esc(r.source === 'claude' ? FDATE.short(why) : why) + '</div></td>' +
        '<td><input class="inp" type="date" data-change="fdDate" data-i="' + esc(r.i) + '" data-fid="fd-date-' + esc(r.event) + '" value="' + esc(t.date[r.i] || '') + '" aria-label="New date for ' + esc(r.name) + '"></td></tr>';
    };
    return head + '<div class="modal-b stack" data-fd-window><p style="margin:0">The roll-over copied these from last year with no date. Tick the dates to use; nothing is saved until you press Set.</p>' +
      (t.err ? '<div class="note warn" data-fd-err>' + esc(t.err) + '</div>' : '') +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col"><span class="sr-only">Use</span></th><th scope="col">Event</th><th scope="col">New date</th></tr></thead><tbody>' + rows.map(row).join('') + '</tbody></table></div>' +
      FDATE.ask(rows) +
      '<p class="muted ds-sm" style="margin:0">Each date stays “to confirm” in Ask for dates until the coach confirms it. A district calendar date is confirmed already.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button><span class="grow"></span><button class="btn primary" data-act="fdSet" data-fid="fd-set">' + (n ? 'Set ' + plural(n, 'date') : 'Set the ticked dates') + '</button></div>';
  },
  /** R-109 part 2 (3050, 3051, 3059): Ask Claude about the N left (rows with no offer), only on his press; its answers come unticked. */
  ask(rows) {
    const t = App.tmp.fd, left = FDATE.left(rows), S = App.M.settings, O = C.aiOptions(S);
    const done = t.asked ? '<div class="note" data-fd-asked role="status">' + esc(t.asked.added ? 'Claude filled in ' + plural(t.asked.added, 'date') + ', not ticked yet: tick ' + (t.asked.added === 1 ? 'it' : 'the ones') + ' to use.' : 'Claude found no date it could suggest.') +
      (t.asked.dropped ? ' ' + esc(plural(t.asked.dropped, 'answer')) + ' left out: past, outside the school year or on a school holiday.' : '') + (t.asked.cost !== undefined ? ' <span class="muted">' + esc(C.centsText(t.asked.cost).replace(/^./, c => c.toUpperCase())) + '.</span>' : '') + '</div>' : '';
    if (t.asking) return done + '<div data-fd-busy role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span> Claude is reading the events around ' + esc(plural(left.length, 'copy', 'copies')) + '… This takes about half a minute.</div>';
    if (!left.length || !O.on || t.asked) return done;
    const cost = C.copyDatesCost(left.length, O.models.copyDates);
    return done + '<div class="stack" style="gap:4px" data-fd-ask><div><button class="btn" data-act="fdAsk" data-fid="fd-ask">Ask Claude about the ' + esc(left.length === 1 ? '1 left' : left.length + ' left') + '</button></div>' +
      '<div class="muted ds-sm">Claude sees the names, dates and notes of the events around them; no crews or students. ' + esc(C.centsText(cost).replace(/^./, c => c.toUpperCase())) + '.</div></div>';
  },
  /** The copies still with no offer and no date typed: what Ask Claude asks about (bug-check: a date he typed is his, never labelled Claude's). */
  left(rows) { const t = App.tmp.fd || { date: {} }; return rows.filter(r => !r.source && !C.isDate(t.date[r.i])); },
  /** Claude's reason on the row, short (5-second test: a long reason made a tall column on a phone); the whole of it in the tooltip. */
  short(why) { return why.length > 70 ? why.slice(0, 68).replace(/[\s,;:.]+\S*$/, '') + '…' : why; },
  show(focus) {
    UI.modal(FDATE.html(), { wide: true, tag: 'finddates' });
    const el = focus && $('#overlay [data-fid="fd-date-' + cssv(focus) + '"]'); if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus(); }
  }
};
Object.assign(Act, {
  async fdOpen(el) {
    if (App.readOnly()) return;
    const url = C.districtUrl(App.M.settings), focus = (el && el.dataset && el.dataset.event) || '';
    App.tmp.fd = { loading: true, dist: !!url, tick: {}, date: {}, fd: null, err: '', dd: null, asked: null, asking: false };
    FDATE.show();
    let anchors = [], dd = null, err = '';
    const [a, d] = await Promise.all([Api.copyDates().catch(e => ({ ok: false, message: e.message || String(e) })), url ? Api.districtCalendar({ url }).catch(e => ({ ok: false, message: e.message || String(e) })) : null]);
    if (a && a.ok) anchors = a.anchors || []; else err = 'Couldn’t look at last year’s events: ' + ((a && a.message) || 'try again');
    if (d && d.ok) dd = d.dd; else if (d) err = (err ? err + ' ' : '') + 'Couldn’t read the district calendar: ' + (d.message || 'try again');
    const t = App.tmp.fd; if (!t || !$('#overlay[data-tag="finddates"]')) return;  // closed while it looked
    t.loading = false; t.err = err; t.dd = dd; t.fd = C.findDates(App.M, anchors, dd);
    t.fd.rows.forEach(r => { t.tick[r.i] = r.tick; t.date[r.i] = r.offer; });
    FDATE.show(focus);
  },
  async fdAsk() {
    const t = App.tmp.fd; if (!t || !t.fd || t.asking) return;
    const keys = FDATE.left(t.fd.rows).map(r => r.event); if (!keys.length) return;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }  // the server reads the Sheet
    if (App.tmp.fd !== t || !$('#overlay[data-tag="finddates"]')) return;  // bug-check: closed while it saved
    t.asking = true; t.err = ''; FDATE.show();
    let r; try { r = await Api.aiCopyDates({ events: keys }); } catch (e) { r = { error: String(e.message || e) }; }
    if (App.tmp.fd !== t || !$('#overlay[data-tag="finddates"]')) return;  // closed while Claude read
    t.asking = false;
    if (r.error) { t.err = r.error; FDATE.show(); return; }
    const asked = {}; keys.forEach(k => { asked[k] = 1; });
    const m = C.copyDatesMerge(App.M, t.fd, (r.answers || []).filter(a => a && asked[a.event] && !C.isDate(t.date[(t.fd.rows.find(x => x.event === a.event) || {}).i])), t.dd);  // a date he typed meanwhile stays his, unlabelled
    m.fd.rows.forEach(x => { if (x.source === 'claude') { t.date[x.i] = x.offer; t.tick[x.i] = false; } });
    t.fd = m.fd; t.asked = { added: m.added, dropped: m.dropped, cost: r.cost };
    FDATE.show();
    const f = $('#overlay [data-fd-claude]'), box = f && f.closest('tr') && f.closest('tr').querySelector('input[type=checkbox]'); if (box) box.focus();
  },
  fdTick(el) { const t = App.tmp.fd; if (!t) return; t.tick[el.dataset.i] = el.checked; FDATE.show(); const b = $('#overlay [data-i="' + cssv(el.dataset.i) + '"][data-change="fdTick"]'); if (b) b.focus(); },
  fdDate(el) { const t = App.tmp.fd; if (!t) return; t.date[el.dataset.i] = el.value; t.tick[el.dataset.i] = C.isDate(el.value); FDATE.show(); const b = $('#overlay [data-i="' + cssv(el.dataset.i) + '"][data-change="fdDate"]'); if (b) b.focus(); },
  fdSet() {
    const t = App.tmp.fd; if (!t || !t.fd) return UI.closeModal();
    // bug-check: a date typed and not yet left (Chrome sends change on leaving the box) still counts
    document.querySelectorAll('#overlay [data-change="fdDate"]').forEach(b => { const i = b.dataset.i; if (b.value !== (t.date[i] || '')) { t.date[i] = b.value; t.tick[i] = C.isDate(b.value); } });
    const picks = {}; t.fd.rows.forEach(r => { if (t.tick[r.i] && C.isDate(t.date[r.i])) picks[r.i] = t.date[r.i]; });
    const n = Object.keys(picks).length, moves = C.findDatePatches(Store.work, App.M, t.fd, picks);
    App.tmp.fd = null; UI.closeModal();
    if (!n) { UI.toast('Nothing ticked: no dates set.'); return; }
    const done = Store.commit('Set dates for ' + plural(n, 'copy', 'copies') + ' from last year', tx => moves.forEach(m => { if (tx.get(m.table, m.key)) tx.patch(m.table, m.key, m.fields); }));
    const said = plural(n, 'copy', 'copies') + ' from last year ' + (n === 1 ? 'has' : 'have') + ' a date';
    if (done) IMPW.saved(said); else UI.toast(said + '.');
  }
});
['fdOpen', 'fdSet', 'fdTick', 'fdDate', 'fdAsk'].forEach(a => EDIT_ACTS.add(a));
