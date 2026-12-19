/* 2.83.0 (2138–2146): Make PiRaiders › year › Media, Move in from PiRaiders Shared. 2.82.0 (R-117, 2113–2121): Drive and forms › Media (your media folder) and Tidy up…. 2.81.2 (R-116, 2101, 2104, 2105): Drive and forms › My other accounts and Event files › Check…. */
/* 2.31.0 (R-23): the Crew form replaces Games, Extra Dates and the skills check-in (those rows show only when the year has
 * one); a Crew form in testing (State Testing) is never sent to students: "Let students see it" turns that off. The Drive
 * part on top: Put everything in one folder… (a check screen, then a move), Restore, and links to the folders.
 * 2.33.0 (R-42): Check the Crew form on its row (Check now, Fix, Move it to the trash), and a check after every Crew form build.
 * 2.48.0 (R-44, 1396): FH.own(area) is a workspace's Setup › Forms; FH.body is Home › Settings › Drive and forms.
 * Google Forms in one place (2.8.0): Setup › Google Forms and Drive and Hiring › Setup › Google Forms and Drive show the same list of
 * every form the app builds for the school year, with its links, a Build button for a missing one and the safe
 * update each kind has. Building never changes or removes a question on a form that already exists. */
'use strict';

const FH = {
  /** The forms, in the order you use them. kind: avail | checkin | hire. */
  DEFS: [
    { group: 'Crew', area: 'setup', kind: 'avail', name: 'Crew form', what: 'Every shift, a page per month, then the skills check-in. Students answer once and edit any time.', update: 'Add new shifts' },
    { group: 'Games', area: 'setup', kind: 'avail', old: true, name: 'Games availability', what: 'Students answer for each football game (and any event with an opponent).', update: 'Add new shifts' },
    { group: 'Extra Dates', area: 'setup', kind: 'avail', old: true, name: 'Extra Dates availability', what: 'Students answer for every other event: awards, track, ceremonies.', update: 'Add new shifts' },
    { group: 'Skills Check-in', area: 'setup', kind: 'checkin', old: true, name: 'Skills check-in', what: 'Returning students rate how ready they feel on each position.', update: 'Add new positions' },
    { group: 'Hiring Application', area: 'hire', kind: 'hire', hk: 'application', name: 'Hiring application', what: 'Students apply. Its text uses the dates in Settings › Hiring › Season and dates.', update: '' },
    { group: 'Interview Sign-up', area: 'hire', kind: 'hire', hk: 'interview', name: 'Interview sign-up', what: 'Students pick an interview time.', update: 'Refresh times' },
    { group: 'Reference Check', area: 'hire', kind: 'hire', hk: 'reference', name: 'Reference check', what: 'References rate the student. Each reference gets a link with the first answers filled in.', update: '' },
    { group: 'Offer Reply', area: 'hire', kind: 'hire', hk: 'offer', name: 'Offer reply', what: 'Hires accept or decline; accepting asks for their details.', update: '' }
  ],
  rec: g => (Store.rows('Forms') || []).find(f => f['School Year'] === App.viewYear && f['Form Group'] === g && f['Form ID']) || null,
  list(area) { return FH.DEFS.filter(d => !area || d.area === area).map(d => Object.assign({ rec: FH.rec(d.group) }, d)).filter(d => !d.old || d.rec); },  // 2.31.0: an older form shows only when the year has one
  missing: area => FH.list(area).filter(d => !d.rec),
  /** 2.126.0 (R-133, 2959): the older forms the Crew form replaced (Core.formsReplaced), which fold into one Older forms row. */
  replaced(area) { const ids = new Set(C.formsReplaced(App.M.db, App.viewYear).map(f => f['Form ID'])); return FH.list(area).filter(d => d.rec && ids.has(d.rec['Form ID'])); },
  inUse(area) { const rep = FH.replaced(area); return FH.list(area).filter(d => !rep.some(x => x.group === d.group)); },
  badge(area) { const all = FH.inUse(area), n = all.filter(d => d.rec).length; return '<span class="tag outline">' + n + ' of ' + all.length + '</span>'; },  // 2.126.0 (R-133, 2961): the forms in use
  failed: r => ((App.boot && App.boot.formsFailed) || []).indexOf(r['Form ID']) >= 0,  // B-03 (backlog): the last sync couldn't open it (deleted in Drive?)
  row(d) {
    const r = d.rec, url = r && /^https:\/\//.test(r['Responder URL']) ? r['Responder URL'] : '', closed = r && (C.formState(r) === 'closed' || (d.hk === 'application' && HR.closedAt()));
    const ro = App.readOnly() ? ' disabled' : '';
    const testing = r && C.formState(r) === 'testing';
    const status = !r ? tag('Not built', 'outline') : closed ? tag(d.hk === 'application' ? 'Closed to new applications' : d.old && FH.rec('Crew') && FH.rec('Crew').State !== 'Closed' ? 'Closed: replaced by the Crew form' : 'Closed', 'outline') : testing ? tag('Testing only', 'warn') : FH.failed(r) ? '<span title="The last sync couldn’t open it. If you deleted it on purpose, set its State to Closed in the Forms tab.">' + tag('Can’t be opened', 'warn') + '</span>' : tag('Linked', 'ok');
    const acts = r ? (url ? '<a class="btn xs" href="' + esc(url) + '" target="_blank" rel="noopener">Open</a><button class="btn xs" data-act="copyText" data-text="' + esc(url) + '" data-label="' + esc(d.name) + ' link">' + icon('copy') + 'Copy link</button>' : '') +
        (r['Edit URL'] ? '<button class="btn xs" data-act="fhEdit" data-g="' + esc(d.group) + '">Edit in Google Forms…</button>' : '') +
        (d.group === 'Crew' && r ? (testing ? '<button class="btn xs primary" data-act="fhStudents" data-v="on"' + ro + ' title="Reminders, Remind them… and the welcome email start using its link">Let students see it</button>' : r.State !== 'Closed' ? '<button class="btn xs ghost" data-act="fhStudents" data-v="off"' + ro + '>Back to testing only</button>' : '') : '') +
        (d.update && !closed ? '<button class="btn xs" data-act="fhUpdate" data-g="' + esc(d.group) + '"' + ro + ' title="Never deletes a question">' + d.update + '</button>' : '')
      : '<button class="btn xs primary" data-act="fhBuild" data-g="' + esc(d.group) + '"' + ro + '>Build</button>';
    const pic = d.group === 'Crew' ? '<button class="btn xs ghost" data-act="formPic" data-fid="fh-formpic">' + (r ? 'See it as a student…' : 'See what students would get…') + '</button>' : '';  // R-133 part 2 (3379)
    const what = d.what + (testing ? ' In testing: students aren’t sent its link (the availability reminder, Remind them… and the welcome email leave it out) until you let them see it.' : '');
    return '<div class="fh-row" data-fh="' + esc(d.group) + '"' + (d.group === 'Crew' ? ' data-find="Crew form: Let students see it (testing only)" data-fid="fh-crew"' : '') + '><div class="fh-what"><b>' + esc(d.name) + '</b> ' + status + '<div class="muted">' + esc(what) + '</div>' + (d.group === 'Crew' && r ? FH.checkLine(r) : '') + '</div><div class="row fh-acts">' + pic + acts + '</div></div>';
  },
  /** 2.33.0 (R-42): Check the Crew form — the last check (every day in the background, and after each build), what it found, and Fix. */
  checkLine(r) {
    const live = App.tmp.crewCheck && App.tmp.crewCheck.year === App.viewYear ? App.tmp.crewCheck.res : null, saved = C.crewCheckSaved(App.M.settings, App.viewYear);
    const fromSaved = saved ? { at: saved.at, problems: saved.problems, ok: !saved.problems.length } : null;
    const res = live && (!fromSaved || String(live.at) >= String(fromSaved.at)) ? live : fromSaved || live, ro = App.readOnly() ? ' disabled' : '';  // the newer of this visit's check and the kept one
    const when = res ? (res.at.slice(0, 10) === App.M.now.slice(0, 10) ? C.fmtTime(res.at.slice(11, 16)) : C.fmtDate(res.at.slice(0, 10)) + ' ' + C.fmtTime(res.at.slice(11, 16))) : '';
    const busy = BUSY.attr(App.tmp.crewChecking);
    const btn = '<button class="btn xs ghost" data-act="fhCheck" data-fid="fh-check"' + busy + (App.readOnly() ? ' disabled' : '') + ' title="Reads the form in Google: every upcoming shift once, each under its month, the check-in last, school sign-in, taking answers">' + (App.tmp.crewChecking ? 'Checking…' : 'Check now') + '</button>';
    if (!res) return '<div class="fh-check row" data-fh-check="none"><span class="muted">Not checked yet. The app checks it every day and after each build.</span>' + btn + '</div>';
    if (res.ok) return '<div class="fh-check row" data-fh-check="ok"><span class="ok-t">' + icon('check', 'ico-sm') + ' Checked ' + esc(when) + ': all good.</span>' + btn + '</div>';
    const fixable = res.problems.some(p => p.fix === 'fix' || p.fix === 'build');
    const line = p => '<li class="' + (p.level === 'bad' ? 'bad-t' : 'warn-t') + '" data-fh-prob="' + esc(p.code) + '">' + esc(p.text) +
      (p.fix === 'trash' && p.id && res === live ? ' <button class="btn xs danger" data-act="fhCheckTrash" data-id="' + esc(p.id) + '"' + ro + '>Move it to the trash</button>' : p.fix === 'trash' ? ' <span class="muted">(Check now, then Move it to the trash.)</span>' : '') +
      (p.url && res === live ? ' <a class="btn xs" href="' + esc(p.url) + '" target="_blank" rel="noopener">Open it</a>' : '') +
      (p.fix === 'open' && r['Edit URL'] ? ' <a class="btn xs" href="' + esc(r['Edit URL']) + '" target="_blank" rel="noopener">Open in Google Forms</a>' : '') + '</li>';
    return '<div class="fh-check" data-fh-check="problems"><div class="row" style="gap:8px"><b>Checked ' + esc(when) + ':</b>' + (fixable ? '<button class="btn xs primary" data-act="fhCheckFix"' + ro + (App.tmp.crewChecking ? ' disabled' : '') + ' title="Records questions the app missed, asks deleted ones again, then builds. Never deletes a question.">Fix</button>' : '') + btn + '</div><ul style="margin:4px 0 0;padding-left:16px">' + res.problems.map(line).join('') + '</ul></div>';
  },
  section(area, title, note) {
    const miss = FH.missing(area);
    return '<div class="fh-sec"><div class="row" style="gap:8px;margin-bottom:8px"><span class="lbl">' + title + '</span><span class="grow"></span>' +
      (miss.length ? '<button class="btn xs" data-act="fhBuildAll" data-area="' + esc(area) + '"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('plus') + 'Build the ' + plural(miss.length, 'missing form') + '…</button>' : '<span class="muted" style="font-size:13px">All built</span>') + '</div>' +
      (note ? '<p class="muted" style="margin:0 0 8px;font-size:13px">' + note + '</p>' : '') + FH.inUse(area).map(FH.row).join('') + FH.olderRow(area) + '</div>';
  },
  /** 2.126.0 (R-133, 2960): the forms the Crew form replaced, as one row that opens to their rows (unchanged). */
  olderRow(area) {
    const rep = FH.replaced(area); if (!rep.length) return '';
    return '<details class="fh-older" data-fh="older" data-det="fh-older"' + (HR.det('fh-older') ? ' open' : '') + '><summary><b>Older forms</b> ' + tag('Closed: replaced by the Crew form', 'outline') +
      '<div class="muted">' + esc(rep.map(d => d.name).join(', ')) + '. Their answers stay.</div></summary><div class="fh-older-rows">' + rep.map(FH.row).join('') + '</div></details>';
  },
  /** 2.16.0 (decision 504): the equipment form and the sign-up sheet, made and managed in Independent › Setup. */
  indSection() {
    const M = App.M, S = M.settings, ro = App.readOnly() || App.viewYear !== App.boot.activeYear ? ' disabled' : '';
    const eqUrl = String(S['Equipment Form URL: ' + App.viewYear] || ''), eqId = String(S['Equipment Form ID: ' + App.viewYear] || ''), suId = String(S[C.signupKey(App.viewYear)] || '');
    const real = v => v && !/^demo-/.test(v);
    const eq = '<div class="fh-row" data-fh="Equipment"><div class="fh-what"><b>Equipment form</b> ' + (eqUrl ? tag('Linked', 'ok') : tag('Not built', 'outline')) + '<div class="muted">Checkouts, SD card offloads and returns, with the Completion Report. Read every hour.</div></div><div class="row fh-acts">' +
      (eqUrl ? (real(eqUrl) ? '<a class="btn xs" href="' + esc(eqUrl) + '" target="_blank" rel="noopener">Open</a><button class="btn xs" data-act="copyText" data-text="' + esc(eqUrl) + '" data-label="Equipment form link">' + icon('copy') + 'Copy link</button>' : '<button class="btn xs" data-act="eqPeek">Open</button>') +
        (real(eqId) ? '<a class="btn xs" href="https://docs.google.com/forms/d/' + esc(eqId) + '/edit" target="_blank" rel="noopener">Edit in Google Forms…</a>' : '') + '<button class="btn xs" data-act="eqForm" data-v="sync"' + ro + '>Sync answers now</button>'
        : '<button class="btn xs primary" data-act="eqForm" data-v="make"' + ro + '>Build</button>') + '</div></div>';
    const su = '<div class="fh-row" data-fh="Signups"><div class="fh-what"><b>Sign-up sheet</b> <span class="muted">(a Google Sheet)</span> ' + (suId ? tag('Linked', 'ok') : tag('Not built', 'outline')) + '<div class="muted">Students pick the games they film. Shared with the cleared students only.</div></div><div class="row fh-acts">' +
      (suId ? Views.evind.openLink(suId, 'btn xs') + '<button class="btn xs" data-act="indSheet" data-v="update"' + ro + '>Update the sign-up sheet</button>' : '<button class="btn xs primary" data-act="indSheet" data-v="make"' + ro + '>Build</button>') + '</div></div>';
    return '<div class="fh-sec"><div class="row" style="gap:8px;margin-bottom:8px"><span class="lbl">Independent filming</span><span class="grow"></span><button class="btn xs ghost" data-act="go" data-tab="i-setup" data-ui-i-setup="equip">Settings › Independent</button></div>' +
      '<p class="muted" style="margin:0 0 8px;font-size:13px">Make these once a year in Settings › Independent. Don’t rename a question on the equipment form: the app reads answers by its words.</p>' + eq + su + '</div>';
  },
  /** 2.31.0 (R-23): the Drive part. State comes from Settings; the check screen asks the server (Api.drivePlan). */
  drive() {
    const S = App.M.settings, on = !!String(S['PiRaiders Folder ID'] || ''), rec = C.driveUndoRead(S), name = String(S['Program Name'] || 'PiRaiders');
    const ro = App.readOnly() ? ' disabled' : '', id = String(S['PiRaiders Folder ID'] || ''), real = id && !/^demo-/.test(id);
    const link = real ? '<a class="btn xs" href="https://drive.google.com/drive/folders/' + esc(id) + '" target="_blank" rel="noopener">Open ' + esc(name) + ' in Drive</a>' : '';
    return '<div class="fh-sec" data-find="Drive folder: Put everything in one folder, tidy up, Restore (put back)" data-fid="fh-drive"><div class="row" style="gap:8px;margin-bottom:8px"><span class="lbl">Your Drive</span><span class="grow"></span>' + (on ? tag('One ' + name + ' folder', 'ok') : tag('Files loose in My Drive', 'outline')) + '</div>' +
      '<p class="muted" style="margin:0 0 8px;font-size:13px">' + (on ? 'Everything the app makes goes into ' + esc(name) + ': the folders you use all year at its top, and every form and sheet in its school year’s folder (' + esc(App.viewYear) + '). Moving never changes a link, an answer or an item’s own sharing.'
        : 'One ' + esc(name) + ' folder for the workbook, its updates, imports, backups, forms and sheets, with a folder per school year. You see the list first; moving never changes a link, an answer or its sharing.') + '</p>' +  // 2.95.2 (2434): shorter
      '<div class="row" style="gap:8px">' + '<button class="btn xs' + (on ? '' : ' primary') + '" data-act="fhDrive"' + ro + '>' + (on ? 'Tidy up again…' : 'Put everything in one folder…') + '</button>' + link +
        (rec ? '<button class="btn xs ghost" data-act="fhDriveUndo"' + ro + ' title="Every item the tidy-up moved goes back where it was">Restore (' + plural(rec.items.length, 'item') + ')</button>' : '') + '</div>' +
      FH.mine(ro) + '</div>';
  },
  /** 2.81.2 (R-116, 2101, 2105): My other accounts, and Event files › Check… (what landed outside PiRaiders, extra copies). */
  mine(ro) {
    const S = App.M.settings, mine = C.driveMine(S), mv = (() => { try { const r = JSON.parse(S[C.DRIVE_MOVE_KEY] || 'null'); return r && r.items && r.items.length ? r : null; } catch (e) { return null; } })();
    return '<label class="field" style="margin-top:12px" data-find="My other accounts" data-find-hint="Your own Google accounts (a personal Gmail) that can open PiRaiders: not sharing" data-fid="fh-mine">My other accounts <span class="hint">Your own Google accounts (a personal Gmail) that can open PiRaiders: they don’t count as sharing. Never a student’s or a colleague’s.</span>' +
      '<input class="inp" data-change="fhMine" data-fid="fh-mine-in" value="' + esc(mine.join(', ')) + '" placeholder="sample@example.invalid"' + ro + '></label>' +
      '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap" data-find="Event files: what landed outside PiRaiders, extra copies" data-fid="fh-outside"><span class="lbl">Event files</span>' +
      '<button class="btn xs" data-act="fhOutside" data-fid="fh-outside-check"' + ro + '>Check…</button>' +
      (mv ? '<button class="btn xs ghost" data-act="fhOutsideUndo" data-fid="fh-outside-undo"' + ro + ' title="What Bring them in moved goes back where it was">Restore (' + plural(mv.items.length, 'item') + ')</button>' : '') +
      '<span class="muted" style="font-size:13px">Game folders or Inventory photos outside PiRaiders, and the same file copied twice.</span></div>';
  },
  /** 2.82.0 (R-117, 2113, 2118, 2119): Media: your media folder for the year (the TriCaster bookmarks it), and Tidy up…. */
  media() {
    const S = App.M.settings, yr = App.viewYear, k = C.MEDIA_KEY + yr, v = String(S[k] || ''), id = C.mediaFolderId(S, yr), ro = App.readOnly() ? ' disabled' : '';
    const rec = (() => { try { const r = JSON.parse(S[C.MEDIA_TIDY_KEY] || 'null'); return r && ((r.moves || []).length + (r.trash || []).length + (r.rows || []).length) ? r : null; } catch (e) { return null; } })();
    const real = id && !/^demo-/.test(id), name = String(S['Program Name'] || 'PiRaiders'), main = !!String(S['PiRaiders Folder ID'] || ''), from = String(S[C.MEDIA_FROM_KEY] || '');
    return '<div class="fh-sec" data-find="Media folder: where your TriCaster media lives, Move in from PiRaiders Shared, Tidy up" data-fid="fh-media"><div class="row" style="gap:8px;margin-bottom:8px"><span class="lbl">Media</span><span class="grow"></span>' + (id ? tag('Your media folder is set', 'ok') : tag('Not set', 'outline')) + '</div>' +
      '<p class="muted" style="margin:0 0 8px;font-size:13px">The folder your TriCaster bookmarks: ' + esc(name) + ' › ' + esc(yr) + ' › Media (H:\\My Drive\\' + esc(name) + '\\' + esc(yr) + '\\Media).</p>' +
      // 2.95.2 (2434; Drive and forms 2/4: "a wall of long text"): where each file goes folds under one line
      '<details class="set-how" style="margin:0 0 8px"><summary>Where each file goes</summary><div class="note">Once it’s set, your media stays there and the events link it: no game folders, shortcuts or copies. A file you attach goes to its place in it: an ad to Ads › its sponsor, a hype video to Hype Videos, anything for one night to Events › that event, a script or the app’s run of show and ad copy PDFs to Scripts and Docs › the event.</div></details>' +
      (id ? '' : '<div class="row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap"><button class="btn xs primary" data-act="fhMediaMake" data-fid="fh-media-make"' + (main ? ro : ' disabled title="Make your ' + esc(name) + ' folder first (Your Drive, above)"') + '>Make ' + esc(name) + ' › ' + esc(yr) + ' › Media</button><span class="muted" style="font-size:13px">with Stadium Playback, Arena Playback, Scripts and Docs and Quick Edits inside</span></div>') +
      '<label class="field">Media folder for ' + esc(yr) + ' <span class="hint">' + (id ? 'Its link. Clear it to stop using it.' : 'Or paste another folder’s link from Drive.') + '</span><input class="inp" data-change="fhMedia" data-fid="fh-media-in" value="' + esc(v) + '" placeholder="https://drive.google.com/drive/folders/…"' + ro + '></label>' +
      '<label class="field">Move in from <span class="hint">Your old folder (PiRaiders Shared). Tidy up… moves its ' + esc(C.mediaYearName(yr)) + ' folder into your media folder and the rest to ' + esc(name) + '; links you handed out keep working.</span><input class="inp" data-change="fhMediaFrom" data-fid="fh-media-from" value="' + esc(from) + '" placeholder="https://drive.google.com/drive/folders/…"' + ro + '></label>' +
      '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn xs' + (id ? ' primary' : '') + '" data-act="fhTidy" data-fid="fh-tidy"' + (id ? ro : ' disabled title="Set your media folder first, then Save"') + '>Tidy up…</button>' +
        (real ? '<a class="btn xs" href="https://drive.google.com/drive/folders/' + esc(id) + '" target="_blank" rel="noopener">Open it in Drive</a>' : '') +
        (rec ? '<button class="btn xs ghost" data-act="fhTidyUndo" data-fid="fh-tidy-undo"' + ro + ' title="Everything Move in and Tidy up did goes back as it was">Undo the tidy-up (' + plural((rec.moves || []).length + (rec.trash || []).length + (rec.rows || []).length, 'item') + ')</button>' : '') +
        '<span class="muted" style="font-size:13px">Puts new files in their place any time; you see the list first, and it asks when it isn’t sure.</span></div>' + '</div>';
  },
  /** 2.82.0 (R-117, 2119–2121): the Tidy up… window: what it would do, your answers to its questions, Apply. */
  tidyDraw() {
    const t = App.tmp.fht; if (!t || !t.r) return; const r = t.r, P = r.plan || { repoint: [], trash: [], moves: [], asks: [], keep: [] }, home = r.home || {};
    const to = a => esc((home.name || 'Media') + ' › ' + a.join(' › '));
    const tick = (id, label) => '<label class="check"><input type="checkbox" data-change="fhTidySkip" data-id="' + esc(id) + '"' + (t.skip[id] ? '' : ' checked') + (t.busy ? ' disabled' : '') + '>' + label + '</label>';
    const none = !P.repoint.length && !P.trash.length && !P.moves.length && !P.asks.length;
    const mi = r.movein, miOn = !!(mi && !mi.error);  // 2.83.0 (2138–2140): Move in first; the list below is drawn from what's there after
    const sel = a => '<select class="sel sm" data-change="fhTidyAsk" data-id="' + esc(a.id) + '" aria-label="' + esc('Where ' + a.name + ' goes') + '"' + (t.busy ? ' disabled' : '') + '>' +
      a.choices.map((c, i) => '<option value="' + i + '"' + (String(t.ans[a.id] || 0) === String(i) ? ' selected' : '') + '>' + esc(c.label) + '</option>').join('') + '</select>';
    UI.modal('<div class="modal-h"><div class="modal-t">Tidy up ' + esc(home.name || 'your media folder') + '</div>' + HR.close() + '</div><div class="modal-b stack" data-fht' + (t.busy ? ' aria-busy="true" inert' : '') + '>' +
      (home.open ? '<div class="note warn" data-fht-open><b>Link sharing is on</b> for ' + esc(home.name) + ' (anyone with the link can open it). The run of show shows the crew’s names, so the app keeps it in your private PiRaiders folder until you turn link sharing off in Drive (Share › General access › Restricted).</div>' : '') +
      (mi && mi.error ? '<div class="note warn" data-fht-mierr>' + esc(mi.error) + '</div>' : '') +
      (miOn ? '<h3 style="margin:0">Move in from ' + esc(mi.from) + ' (' + mi.items.length + ')</h3>' + (mi.items.length ? '' : '<p style="margin:0" data-fht-miempty>It’s empty: Move in puts it in Drive’s trash.</p>') + '<ul style="margin:0" data-fht-movein>' + mi.items.map(x => '<li>' + (x.folder ? icon('drive', 'ico-sm') : '') + esc(x.name) + ' → ' + esc(x.where) + (x.to === 'main' && mi.open ? ' <span class="muted">(its link keeps working)</span>' : '') + '</li>').join('') + '</ul>' +
        '<p class="muted" style="margin:0;font-size:13px">A folder of the same name that’s already there takes the files. Nothing is renamed or deleted; once ' + esc(mi.from) + ' is empty it goes to Drive’s trash. Then the list of what goes where in your media folder shows here.</p>' +
        '<div><button class="btn sm primary" data-act="fhMoveIn" data-fid="fht-movein"' + (t.busy ? ' disabled' : '') + '>Move in</button></div>' : '') +
      (miOn ? '' : (none ? '<p style="margin:0" data-fht-none>Everything is in its place.</p>' : '') +
      (P.repoint.length ? '<h3 style="margin:0">Your events use the originals (' + P.repoint.length + ')</h3><p class="muted" style="margin:0;font-size:13px">Each file on an event points at the file in your media folder, not a copy or shortcut the app made.</p><ul style="margin:0" data-fht-repoint>' + P.repoint.map(x => '<li>' + tick(x.key, esc(x.name)) + '</li>').join('') + '</ul>' : '') +
      (P.moves.length ? '<h3 style="margin:0">Put in place (' + P.moves.length + ')</h3><ul style="margin:0" data-fht-moves>' + P.moves.map(x => '<li>' + tick(x.id, (x.folder ? icon('drive', 'ico-sm') : '') + esc(x.name) + ' <span class="muted">' + esc(x.from) + '</span> → ' + to(x.to) + (x.why ? ' <span class="muted">(' + esc(x.why) + ')</span>' : '')) + '</li>').join('') + '</ul>' +
        '<p class="muted" style="margin:0;font-size:13px">Folders are renamed to their event (“date name”); files never are.</p>' : '') +
      (P.asks.length ? '<h3 style="margin:0">Where do these go? (' + P.asks.length + ')</h3><div class="stack" style="gap:8px" data-fht-asks>' + P.asks.map(a => '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + (a.folder ? icon('drive', 'ico-sm') : '') + '<b>' + esc(a.name) + '</b><span class="muted" style="font-size:13px">' + esc(a.from) + '</span><span class="grow"></span>' + sel(a) + '</div>').join('') + '</div>' : '') +
      (P.trash.length ? '<h3 style="margin:0">To Drive’s trash: what the app made (' + P.trash.length + ')</h3><ul style="margin:0" data-fht-trash>' + P.trash.map(x => '<li>' + tick(x.id, esc(x.name) + ' <span class="muted">' + esc(x.where) + ' · ' + esc(x.why) + '</span>') + '</li>').join('') + '</ul>' +
        '<p class="muted" style="margin:0;font-size:13px">Never a file of yours. Drive keeps trashed files 30 days, and Undo brings them back.</p>' : '')) + '</div>' +
      '<div class="modal-f">' + (t.busy ? '<span class="grow mimp-progress" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span> ' + esc(t.busy) + '</span>' : '<span class="grow"></span>') +
      '<button class="btn" data-act="closeModal"' + (t.busy ? ' disabled' : '') + '>' + (none && !miOn ? 'Close' : 'Cancel') + '</button>' +
      (none || miOn ? '' : '<button class="btn primary" data-act="fhTidyGo" data-fid="fht-go"' + BUSY.attr(t.busy) + '>' + (t.busy ? 'Tidying…' : 'Tidy up') + '</button>') + '</div>', { wide: true, sticky: true });
  },
  /** 2.81.2 (R-116): the Event files check window. */
  outsideDraw() {
    const r = App.tmp.fho; if (!r) return; const name = r.main || String(App.M.settings['Program Name'] || 'PiRaiders');
    const out = r.outside || [], ex = r.extras || [];
    UI.modal('<div class="modal-h"><div class="modal-t">Event files</div>' + HR.close() + '</div><div class="modal-b stack" data-fho>' +
      // 2.95.1 (R-118 step 6 release 4b, 2420): with no folder yet, making it is the one thing to do: a Needs you note with its filled
      // button (it opens Put everything in one folder… in this window's place); Bring them in is outlined and greyed with its reason
      (!r.main ? '<div class="note warn row" data-fho-nomain>' + icon('warn', 'ico-sm') + '<span class="grow"><b>Make your ' + esc(name) + ' folder first.</b> Then these files can move into it.</span><button class="btn sm primary" data-act="fhDrive" data-fid="fho-make">Put everything in one folder…</button></div>' :
        r.shared ? '<div class="note warn" data-fho-shared>Your ' + esc(name) + ' folder is shared with someone who isn’t on <b>My other accounts</b>, so game folders and Inventory photos go to My Drive instead. If it’s your own account, add it there and Save; if not, stop sharing it in Drive.</div>' :
        '<div class="note ok" data-fho-ok>Your ' + esc(name) + ' folder is yours alone (your other accounts don’t count), so new event files land in it.</div>') +
      '<h3 style="margin:0">Outside ' + esc(name) + '</h3>' +
      (out.length ? '<ul style="margin:0">' + out.map(x => '<li>My Drive › ' + esc(x.path) + ': ' + plural(x.count, x.kind === 'inv' ? 'folder or file' : 'game folder or file', x.kind === 'inv' ? 'folders and files' : 'game folders and files') + ' → ' + esc(name) + (x.kind === 'inv' ? ' › Inventory' : ' › ' + esc(x.path.replace(/^.* › /, '')) + ' › Event files') + '</li>').join('') + '</ul>' +
        '<p class="muted" style="margin:0;font-size:13px">A game folder that’s already in ' + esc(name) + ' takes the files. Nothing is renamed, copied or deleted; the files on your events keep working.</p>' +
        // 2.95.0 (fresh-eyes check, 0/4; 2398): a greyed Bring them in says why beside it (DESIGN.md › Warnings: a greyed-out button says why)
        '<div class="row" style="gap:8px"><button class="btn sm' + (r.main ? ' primary' : '') + '" data-act="fhOutsideGo" data-fid="fho-go"' + (r.main && !r.shared ? '' : ' disabled aria-describedby="fho-why"') + '>Bring them in</button>' + (r.main && !r.shared ? '' : '<span class="muted ds-2" id="fho-why">' + (r.main ? 'Your ' + esc(name) + ' folder is shared with someone who isn’t on My other accounts, so nothing moves into it.' : 'Make your ' + esc(name) + ' folder first (Put everything in one folder…).') + '</span>') + '</div>'
        : '<p class="muted" style="margin:0" data-fho-none>Nothing outside ' + esc(name) + '.</p>') +
      '<h3 style="margin:0">Extra copies</h3>' +
      (ex.length ? '<p style="margin:0;font-size:14px">The same file made again in one game folder (an import run twice before 2.81.2). The copy your events use stays.</p><ul style="margin:0" data-fho-extras>' + ex.map(x => '<li>' + esc(x.name) + ' <span class="muted">in ' + esc(x.folder) + '</span></li>').join('') + '</ul>' +
        (r.more ? '<p class="muted" style="margin:0">' + plural(r.more, 'more') + ' after these.</p>' : '') + '<div><button class="btn sm danger" data-act="fhExtrasTrash" data-fid="fho-trash">Move ' + plural(ex.length, 'extra') + ' to Drive’s trash</button></div>'
        : '<p class="muted" style="margin:0" data-fho-noextras>No extra copies.</p>') + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>');
  },
  /** 2.48.0 (R-44, 1396): a workspace's own forms (its Setup › Forms); every form and the Drive folder are in Home › Settings › Drive and forms. */
  own(area) {
    const part = area === 'hire' ? FH.section('hire', 'Hiring forms', 'Build these in the spring, when hiring starts. Settings › Hiring › Season and dates sets the application’s dates.')
      : area === 'ind' ? FH.indSection() : FH.section('setup', 'Crews forms', 'Build the Crew form at the start of the school year, once the football games are in Events. The welcome email and the reminder link it once students can see it.');
    return '<div class="stack" style="gap:16px">' + part + '<p class="muted" style="margin:0;font-size:13px">Every form, your Drive folder and what’s safe to change by hand: <button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="drive">Settings › General › Drive and forms</button></p></div>';
  },
  body(first) {
    const sched = FH.section('setup', 'Crews forms', 'Build the Crew form at the start of the school year, once the football games are in Events. The welcome email and the reminder link it once students can see it.');
    const hire = FH.section('hire', 'Hiring forms', 'Build these in the spring, when hiring starts. Settings › Hiring › Season and dates sets the application’s dates.');
    const ind = FH.indSection();
    const safe = '<details class="fh-safe"' + (HR.det('fh-safe') ? ' open' : '') + ' data-det="fh-safe"><summary><b>Changing a form by hand: what is safe</b></summary><div class="stack" style="gap:8px;margin-top:8px;font-size:14px">' +
      '<div><b>The buttons here never delete.</b> Build makes a form that doesn’t exist yet. Add new shifts puts new shifts on their month’s page of the Crew form (and moves a shift whose date changed); shifts that are over stop being required; if a shift’s times changed, it also updates that question’s title, and students answer it again. New positions are added at the end of the check-in’s rows. Refresh times changes only the time choices on the interview sign-up. Answers already given stay where they are.</div>' +
      '<div><b>Safe in Google Forms:</b> the form’s title and description, help text under a question, the confirmation message, colors and the header image.</div>' +
      '<div><b>Not safe:</b> renaming a question, changing the words of its choices, or deleting it. The app reads answers by each question’s exact words, so a renamed question stops being read (on the application it lands in Other answers). Don’t delete a form either: the app keeps looking for it. To start over, ask before you do.</div></div></details>';
    return '<div class="stack" style="gap:16px">' + FH.drive() + FH.media() + (first === 'hire' ? hire + sched + ind : first === 'ind' ? ind + sched + hire : sched + hire + ind) + safe + '</div>';
  },
  /** Build one form (only if it is missing). */
  async build(d) {
    if (d.kind === 'avail') return Api.buildForms(App.viewYear, { groups: [d.group], empty: true });
    if (d.kind === 'checkin') return Api.buildSelfReport(App.viewYear);
    return Api.hiringBuildForm({ kind: d.hk, year: App.viewYear });
  }
};

Object.assign(Act, {
  async fhBuild(el) {
    if (HR.needsSave()) return;
    const d = FH.list().find(x => x.group === el.dataset.g); if (!d || d.rec) return;
    if (d.hk === 'application' && !await UI.confirm('Build the application form?', 'Its text says applications close ' + C.fmtDate(App.HM.dates.close) + ' (Settings › Hiring › Season and dates). Check the dates first: they are written into the form when it is built.', 'Build it')) return;
    el.disabled = true;
    try { const res = await FH.build(d); HR.adopt(res); UI.toast(res.message || d.name + ' built.', '', 8000); if (d.group === 'Crew') Act.crewAfterBuild(false); }
    catch (e) { el.disabled = false; UI.toast(d.name + ': ' + e.message, 'err', 8000); if (d.group === 'Crew') Act.crewAfterBuild(true); }
  },
  async fhBuildAll(el) {
    if (HR.needsSave()) return;
    const miss = FH.missing(el.dataset.area); if (!miss.length) return;
    const app = miss.some(d => d.hk === 'application');
    if (!await UI.confirm('Build ' + plural(miss.length, 'form') + '?', miss.map(d => d.name).join(', ') + '. Forms that already exist are not touched.' + (app ? ' The application form’s text uses the dates in Settings › Hiring › Season and dates (applications close ' + C.fmtDate(App.HM.dates.close) + ').' : ''), 'Build them')) return;
    el.disabled = true;
    const done = [], failed = [];
    const avail = miss.filter(d => d.kind === 'avail').map(d => d.group);
    const steps = (avail.length ? [{ name: avail.join(' and ') + ' availability', run: () => Api.buildForms(App.viewYear, { groups: avail, empty: true }) }] : [])
      .concat(miss.filter(d => d.kind !== 'avail').map(d => ({ name: d.name, run: () => FH.build(d) })));
    for (const s of steps) {
      UI.toast('Building ' + s.name + '…', '', 2500);
      try { HR.adopt(await s.run()); done.push(s.name); } catch (e) { failed.push(s.name + ' (' + e.message + ')'); }
    }
    el.disabled = false;
    UI.toast((done.length ? 'Built: ' + done.join(', ') + '.' : '') + (failed.length ? ' Not built: ' + failed.join('; ') : ''), failed.length ? 'err' : '', 10000);
    if (avail.indexOf('Crew') >= 0) Act.crewAfterBuild(failed.some(f => /availability/.test(f)));
  },
  async fhUpdate(el) {
    if (HR.needsSave()) return;
    const d = FH.list().find(x => x.group === el.dataset.g); if (!d || !d.rec) return;
    el.disabled = true;
    try {
      const res = d.kind === 'avail' ? await Api.buildForms(App.viewYear, { groups: [d.group] }) : d.kind === 'checkin' ? await Api.buildSelfReport(App.viewYear) : await Api.hiringBuildForm({ kind: d.hk, year: App.viewYear });
      HR.adopt(res); UI.toast(res.message || 'Done.', '', 8000); if (d.group === 'Crew') Act.crewAfterBuild(false);
    } catch (e) { el.disabled = false; UI.toast(d.name + ': ' + e.message, 'err', 8000); if (d.group === 'Crew') Act.crewAfterBuild(true); }
  },
  /** 2.33.0 (R-42): Check the Crew form now (also runs by itself after each build, and every day). */
  async fhCheck(el, e, quiet) {
    if (App.tmp.crewChecking) return;
    App.tmp.crewChecking = true; UI.render();
    try {
      const res = await Api.crewCheck(App.viewYear, quiet === 'fix' ? { fix: true } : null);
      App.tmp.crewChecking = false;
      if (res.check) App.tmp.crewCheck = { year: App.viewYear, res: res.check };
      if (res.db) HR.adopt(res); else UI.render();
      UI.toast(res.message || C.crewCheckSummary(res.check), res.check && !res.check.ok && res.check.problems.some(p => p.level === 'bad') ? 'err' : '', 9000);
    } catch (x) { App.tmp.crewChecking = false; UI.render(); if (quiet !== 'auto') UI.toast('Check the Crew form: ' + x.message, 'err', 8000); }
  },
  async fhCheckFix(el) {
    if (HR.needsSave()) return;
    if (!await UI.confirm('Fix the Crew form?', 'The app records questions it missed, asks again any shift whose question was deleted, then builds (new shifts, the order of the pages, the check-in, school sign-in). It never deletes a question or an answer.', 'Fix it')) return;
    return Act.fhCheck(el, null, 'fix');
  },
  async fhCheckTrash(el) {
    if (HR.needsSave()) return;
    if (!await UI.confirm('Move the extra Crew form to the trash?', 'It has no answers and the app doesn’t use it. You can take it back out of the Drive trash for 30 days.', 'Move to trash')) return;
    el.disabled = true;
    try { const res = await Api.crewTrash({ id: el.dataset.id, year: App.viewYear }); if (res.check) App.tmp.crewCheck = { year: App.viewYear, res: res.check }; HR.adopt(res); UI.toast('Moved to the trash. ' + (res.message || ''), '', 8000); }
    catch (x) { el.disabled = false; UI.toast(x.message, 'err', 8000); }
  },
  /** After a Crew form build (it worked or it said it failed): check it, so a build that looked wrong is confirmed one way or the other. */
  crewAfterBuild(failed) {
    if (!FH.rec('Crew') && !failed) return;
    setTimeout(() => { if (failed) UI.toast('Checking the Crew form…', '', 3000); Act.fhCheck(null, null, 'auto'); }, failed ? 2500 : 300);
  },
  /** 2.31.0 (decision 939): the Crew form starts in testing; this lets students get its link (or takes it back). An unsaved change. */
  fhStudents(el) {
    const r = FH.rec('Crew'); if (!r) return;
    const on = el.dataset.v === 'on';
    Store.commit(on ? 'Let students see the Crew form' : 'Crew form back to testing only', tx => tx.patch('Forms', C.rowKey('Forms', r), { State: on ? 'Linked' : 'Testing' }));
    UI.toast(on ? 'Save, and the availability reminder, Remind them… and the welcome email use the Crew form’s link.' : 'Save, and students stop getting the Crew form’s link.', '', 7000);
  },
  /** 2.31.0 (R-23): Put everything in one folder… — the check screen, then the move. 2.32.0: Put back is called Restore (your note on 950). */
  async fhDrive(el) {
    if (HR.needsSave()) return;
    el.disabled = true;
    let plan;
    try { plan = await Api.drivePlan(); } catch (e) { el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    el.disabled = false;
    App.tmp.drive = plan;
    const rows = plan.rows || [], move = rows.filter(r => r.status === 'move' && !r.warn), name = plan.folderName || 'PiRaiders';
    const line = r => '<tr data-drive-row="' + esc(r.id) + '"><td>' + (r.status === 'move' ? '<input type="checkbox"' + (r.warn ? '' : ' checked') + ' data-drive-tick="' + esc(r.id) + '" aria-label="Move ' + esc(r.what) + '">' : '') + '</td><td><b>' + esc(r.what) + '</b>' + (r.name && r.name !== r.what ? '<div class="muted" style="font-size:13px">' + esc(r.name) + '</div>' : '') + (r.warn ? '<div class="note warn" style="font-size:13px;margin-top:4px">' + esc(r.warn) + ' Unticked: tick it to move it anyway.</div>' : '') + '</td><td>' + esc(r.from || 'My Drive') + '</td><td>' + (r.status === 'move' ? esc(r.to) : '<span class="muted">' + (r.status === 'there' ? 'Already there' : 'Stays where it is: ' + esc(r.reason || '')) + '</span>') + '</td></tr>';
    UI.modal('<div class="modal-h"><div class="modal-t">Put everything in one folder</div>' + HR.close() + '</div><div class="modal-b stack">' +
      (plan.main && plan.main.shared ? '<div class="note warn">Your ' + esc(name) + ' folder is shared. The workbook and PiRaiders Backups hold students’ details, so nothing moves into it until you stop sharing it in Drive.</div>' : '') +
      '<p style="margin:0">' + (plan.main ? 'Into your ' + esc(name) + ' folder.' : 'A new folder, <b>' + esc(name) + '</b>, at the top of My Drive (or the one you already have there).') + ' Nothing is renamed, copied or deleted; links, answers and each item’s own sharing stay the same. Untick anything to leave it where it is.' + (plan.demo ? ' <span class="muted">(Preview: nothing leaves the browser.)</span>' : '') + '</p>' +
      '<div class="scroll-x"><table class="tbl"><thead><tr><th></th><th>What</th><th>Where it is</th><th>Where it goes</th></tr></thead><tbody>' + rows.map(line).join('') + '</tbody></table></div>' +
      (rows.some(r => r.status === 'move') ? '' : '<p class="muted" style="margin:0">Everything is already in place.</p>') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="fhDriveGo"' + (rows.some(r => r.status === 'move') ? '' : ' disabled') + '>Move ticked items</button></div>');
  },
  async fhDriveGo(el) {
    const plan = App.tmp.drive; if (!plan) return;
    const skip = $$('[data-drive-tick]').filter(x => !x.checked).map(x => x.dataset.driveTick);
    el.disabled = true;
    try { const res = await Api.driveMove({ skip, year: App.viewYear }); UI.closeModal(); App.accept(res); UI.render(); UI.toast(res.message, res.failed ? 'err' : '', 10000); }
    catch (e) { el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); }
  },
  async fhDriveUndo(el) {
    if (HR.needsSave()) return;
    if (!await UI.confirm('Restore everything?', 'Every file and folder the tidy-up moved goes back to the folder it came from. The ' + String(App.M.settings['Program Name'] || 'PiRaiders') + ' folder stays, with anything made after the tidy-up, and new files stop landing in it.', 'Restore')) return;
    el.disabled = true;
    try { const res = await Api.driveUndo({ year: App.viewYear }); App.accept(res); UI.render(); UI.toast(res.message, '', 9000); }
    catch (e) { el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); }
  },
  /** 2.81.2 (R-116, 2101): My other accounts: addresses only, lowercase, one each; cleared = no row. */
  fhMine(el) {
    const v = C.driveMine({ [C.DRIVE_MINE_KEY]: el.value }).join(', '), k = C.DRIVE_MINE_KEY, had = Store.get('Settings', k);
    if (el.value.trim() && !v) { UI.toast('Type an email address, like sample@example.invalid.', 'err'); return; }
    if (!v) { if (had) Store.commit('My other accounts: none', tx => tx.del('Settings', k)); return; }
    Act._setting(k, v, 'My other accounts');
    UI.toast('Saved with the next Save. Then Check… under Event files says what landed outside PiRaiders.', '', 7000);
  },
  /** 2.81.2 (R-116, 2105, 2104): Event files › Check…: changes nothing; Bring them in and Trash the extras are buttons in it. */
  async fhOutside(el) {
    if (HR.needsSave()) return;
    if (el) el.disabled = true;
    let r; try { r = await Api.driveOutside({}); } catch (e) { if (el) el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    if (el) el.disabled = false;
    App.tmp.fho = r; FH.outsideDraw();
  },
  async fhOutsideGo(el) {
    const r0 = App.tmp.fho; if (!r0 || el.disabled) return; el.disabled = true; el.textContent = 'Moving…';
    let r; try { r = await Api.driveOutside({ move: true, year: App.viewYear }); } catch (e) { el.disabled = false; el.textContent = 'Bring them in'; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    App.accept(r); App.tmp.fho = r; UI.render(); FH.outsideDraw(); UI.toast(r.message, '', 10000);
  },
  async fhOutsideUndo(el) {
    if (HR.needsSave()) return;
    if (!await UI.confirm('Restore them?', 'Every game folder, file and Inventory folder that Bring them in moved goes back to the folder in My Drive it came from.', 'Restore')) return;
    if (el) el.disabled = true;
    let r; try { r = await Api.driveOutside({ undo: true, year: App.viewYear }); } catch (e) { if (el) el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    App.accept(r); UI.render(); UI.toast(r.message, '', 9000);
  },
  async fhExtrasTrash(el) {
    const r0 = App.tmp.fho; if (!r0 || !r0.extras.length || el.disabled) return;
    if (!await UI.confirm('Move ' + plural(r0.extras.length, 'extra copy', 'extra copies') + ' to Drive’s trash?', 'Each one is the same file (same name and size) made again in the same game folder. The copy your events use stays. Drive keeps trashed files 30 days, so you can restore one from Drive’s trash.', 'Move to the trash', 'danger')) return;
    el.disabled = true;
    let r; try { r = await Api.driveOutside({ trash: r0.extras.map(x => x.id) }); } catch (e) { el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    App.tmp.fho = r; FH.outsideDraw(); UI.toast(r.message, '', 9000);
  },
  /** 2.82.0 (R-117, 2113): the media folder's link for the year you're looking at; cleared = no row. */
  fhMedia(el) {
    const k = C.MEDIA_KEY + App.viewYear, v = String(el.value || '').trim(), had = Store.get('Settings', k);
    if (v && !C.mediaFolderId({ [k]: v, 'Active School Year': App.viewYear }, App.viewYear)) { UI.toast('Paste the folder’s link from Drive (it has /folders/ in it).', 'err', 7000); return; }
    if (!v) { if (had) Store.commit('Media folder: none', tx => tx.del('Settings', k)); return; }
    Act._setting(k, v, 'Media folder for ' + App.viewYear);
    UI.toast('Saved with the next Save. Then Tidy up… shows what it would put in place.', '', 7000);
  },
  /** 2.83.0 (2138): make PiRaiders › <year> › Media with its layout and use it. */
  async fhMediaMake(el) {
    if (HR.needsSave()) return;
    if (el) el.disabled = true;
    let r; try { r = await Api.mediaMake({ year: App.viewYear }); } catch (e) { if (el) el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    App.accept(r); UI.render(); UI.toast(r.message, '', 10000);
  },
  /** 2.83.0 (2138): your old folder to move in from (PiRaiders Shared); cleared = no row. */
  fhMediaFrom(el) {
    const k = C.MEDIA_FROM_KEY, v = String(el.value || '').trim(), had = Store.get('Settings', k);
    if (v && !C.mediaFolderLinkId(v)) { UI.toast('Paste the folder’s link from Drive (it has /folders/ in it).', 'err', 7000); return; }
    if (!v) { if (had) Store.commit('Move in from: none', tx => tx.del('Settings', k)); return; }
    Act._setting(k, v, 'Move in from');
    UI.toast('Saved with the next Save. Then Tidy up… shows what moves in.', '', 7000);
  },
  /** 2.83.0 (2138–2140): Move in, then the window shows the list for what's in your media folder now. */
  async fhMoveIn(el) {
    const t = App.tmp.fht; if (!t || t.busy) return;
    t.busy = 'Moving in from ' + ((t.r.movein || {}).from || 'your old folder') + ': this can take a minute…'; FH.tidyDraw();
    let r; try { r = await Api.mediaTidy({ movein: true, year: App.viewYear }); } catch (e) { t.busy = ''; FH.tidyDraw(); UI.toast('Drive: ' + e.message, 'err', 9000); return; }
    App.accept(r); UI.render(); App.tmp.fht = { r, skip: {}, ans: {}, busy: '' }; FH.tidyDraw(); UI.toast(r.message, '', 12000);
  },
  /** 2.82.0 (R-117, 2119): Tidy up…: a check first (changes nothing). */
  async fhTidy(el) {
    if (HR.needsSave()) return;
    if (el) el.disabled = true;
    let r; try { r = await Api.mediaTidy({ year: App.viewYear }); } catch (e) { if (el) el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    if (el) el.disabled = false;
    App.tmp.fht = { r, skip: {}, ans: {}, busy: '' }; FH.tidyDraw();
  },
  fhTidySkip(el) { const t = App.tmp.fht; if (!t) return; if (el.checked) delete t.skip[el.dataset.id]; else t.skip[el.dataset.id] = 1; },
  fhTidyAsk(el) { const t = App.tmp.fht; if (!t) return; t.ans[el.dataset.id] = Number(el.value) || 0; },
  async fhTidyGo(el) {
    const t = App.tmp.fht; if (!t || t.busy) return;
    const answers = {}; ((t.r.plan || {}).asks || []).forEach(a => { const c = a.choices[t.ans[a.id] || 0]; if (c) answers[a.id] = c.to; });
    t.busy = 'Tidying up in Drive: this can take a minute…'; FH.tidyDraw();
    let r; try { r = await Api.mediaTidy({ apply: true, year: App.viewYear, answers, skip: Object.keys(t.skip) }); } catch (e) { t.busy = ''; FH.tidyDraw(); UI.toast('Drive: ' + e.message, 'err', 9000); return; }
    App.accept(r); UI.render(); App.tmp.fht = { r, skip: {}, ans: {}, busy: '' }; FH.tidyDraw(); UI.toast(r.message, '', 12000);
  },
  async fhTidyUndo(el) {
    if (HR.needsSave()) return;
    if (!await UI.confirm('Undo the tidy-up?', 'Every file and folder it moved goes back where it was (with its old name), what it put in Drive’s trash comes back, and your events point at the files they used before.', 'Undo')) return;
    if (el) el.disabled = true;
    let r; try { r = await Api.mediaTidy({ undo: true, year: App.viewYear }); } catch (e) { if (el) el.disabled = false; UI.toast('Drive: ' + e.message, 'err', 8000); return; }
    App.accept(r); UI.render(); UI.toast(r.message, '', 9000);
  },
  fhEdit(el) {
    const d = FH.list().find(x => x.group === el.dataset.g); if (!d || !d.rec) return;
    UI.modal('<div class="modal-h"><div class="modal-t">Edit ' + esc(d.name) + '</div>' + HR.close() + '</div><div class="modal-b stack">' +
      '<p style="margin:0"><b>Safe:</b> the title and description, help text under a question, the confirmation message, colors.</p>' +
      '<p style="margin:0"><b>Not safe:</b> renaming a question, changing its choices or deleting it. The app reads answers by each question’s exact words.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><a class="btn primary" href="' + esc(d.rec['Edit URL']) + '" target="_blank" rel="noopener">Open the form editor</a></div>');
  }
});
['fhMine', 'fhOutside', 'fhOutsideGo', 'fhOutsideUndo', 'fhExtrasTrash'].forEach(a => EDIT_ACTS.add(a));  // 2.81.2 (R-116)
['fhMedia', 'fhTidy', 'fhTidyGo', 'fhTidyUndo', 'fhMediaMake', 'fhMediaFrom', 'fhMoveIn'].forEach(a => EDIT_ACTS.add(a));  // 2.82.0 (R-117), 2.83.0
