/**
 * PiRaiders 2.79.0 (R-103, 2038): Upload… (o.upload) and the Read by Claude tag on a PDF or a picture.
 * PiRaiders 2.78.0 (R-98, your Keep on 2015–2026): the one import window. The seven file imports (Import events…, Import contacts…,
 * Import sponsors…, Import items…, Import students…, Import settings…, Import data…) draw their Pick step, Which tab step, the line that
 * says where an import lands and their footer here, so they look and read the same. Each keeps its own check list (what it matches).
 * The file list puts this import's files first and tags each file with its record in the Imports tab (Core.importFileOrder, 2018);
 * every picker takes a pasted link (2017); a workbook with more than one tab asks which (2019).
 */
const IMPW = {
  /** The title bar, with the close button (off while it works). */
  head(title, o) {
    o = o || {};
    return '<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="' + (o.close || 'closeModal') + '" data-fid="impw-close" aria-label="Close"' + (o.busy ? ' disabled' : '') + '>' + icon('x') + '</button></div>';
  },
  wait(t) { return BUSY.line(t, 'style="padding:8px 0" data-impw-wait'); },  // Q-016: the spinner, not a still arrow
  kindWord(f) {
    return f.sample ? 'Sample (preview)' : f.kind === 'sheet' ? 'Google Sheet' : f.kind === 'excel' ? 'Excel (read through a Google copy)' : f.kind === 'csv' ? 'CSV' : f.kind === 'json' ? 'Settings file' :
      f.kind === 'pdf' ? 'PDF' : f.kind === 'image' ? 'Picture' : '';
  },
  when(at) { at = String(at || ''); return at ? C.fmtDate(at.slice(0, 10), { weekday: false }) : ''; },
  /** The Pick step. o = { kind (Imports › Kind), files, folder, act (Open), linkAct (Read), filter, note, busy, busyText, error, more,
   * empty, linkHint, noLink, top (anything drawn above the list, e.g. From Rank One) }. */
  pick(o) {
    const rows = (App.M && App.M.db && App.M.db.Imports) || [];
    const all = C.importFileOrder((o.files || []).filter(o.filter || (() => true)), rows, o.kind);
    const files = all.filter(f => !f.done), done = all.filter(f => f.done), doneMore = done.reduce((n, f) => Math.max(n, +f.doneMore || 0), 0);  // backlog B-24: the server lists the newest 60  // R-141: files already imported live in PiRaiders Imports › Done, folded at the bottom
    const row = f => '<div class="imp-row" data-impw-file="' + esc(f.id) + '"><div style="min-width:0"><b class="imp-name">' + esc(f.name) + '</b><div class="muted" style="font-size:13px">' +
      esc([IMPW.kindWord(f), f.updated ? C.fmtDate(String(f.updated).slice(0, 10)) + (String(f.updated).length > 11 ? ' ' + C.fmtTime(String(f.updated).slice(11, 16)) : '') : ''].filter(Boolean).join(' · ')) +
      (f.kind === 'pdf' || f.kind === 'image' ? ' · ' + tag('Read by Claude', 'ai') : '') +  // 2.79.0 (R-103, 2038)
      (f.mine ? ' · ' + tag('Imported ' + IMPW.when(f.mine.at), 'ok') : '') + (f.others.length ? ' · ' + f.others.map(x => tag('Used for ' + x, 'outline')).join(' ') : '') + '</div></div>' +
      '<button class="btn sm' + (!o.noPrimary && f === IMPW._first ? ' primary' : '') + '" data-act="' + esc(o.act) + '" data-id="' + esc(f.id) + '" data-name="' + esc(f.name) + '">' + (f.mine ? 'Open again' : 'Open') + '</button></div>';
    // 2.89.0 (R-118 slice 6, 2301): the files that fit this import first; the ones another import used or that are named for one fold below
    const fit = o.allFiles ? { fit: files, other: [] } : C.importFileFit(files, o.kind);
    IMPW._first = fit.fit[0] || null;  // 2.89.0 (DESIGN.md › One main button): only the likeliest file's Open is blue (none when the step has its own, From Rank One)
    const other = fit.other.length ? '<details class="impw-other" data-impw-other' + (fit.fit.length ? '' : ' open') + '><summary>Files for other imports (' + fit.other.length + ')</summary>' +  // backlog B-09 (PS4): was "Other files in PiRaiders Imports", read as a list of unrelated files
      '<p class="muted" style="margin:4px 0 8px;font-size:13px">These are in the same PiRaiders Imports folder, but another import used them or their names say they’re for one. Open one only if it’s really the file you want.</p><div class="imp-list" data-impw-files-other>' + fit.other.map(row).join('') + '</div></details>' : '';
    const doneFold = done.length ? '<details class="impw-other" data-impw-done><summary>Already imported (' + done.length + ') · in PiRaiders Imports › Done</summary>' +
      '<p class="muted" style="margin:4px 0 8px;font-size:13px">Each file moved here after its import. Open again reads one again.</p><div class="imp-list" data-impw-files-done>' + done.map(row).join('') + '</div>' +
      (doneMore ? '<p class="muted" style="font-size:12px;margin:0" data-impw-done-more>' + plural(doneMore, 'older imported file') + ' not shown. Open PiRaiders Imports › Done to see them.</p>' : '') + '</details>' : '';
    const list = o.busy ? IMPW.wait(o.busyText || 'Looking in PiRaiders Imports…') : o.error ? '<div class="note warn">' + esc(o.error) + '</div>' :
      (files.length ? (fit.fit.length ? '<div class="imp-list" data-impw-files>' + fit.fit.map(row).join('') + '</div>' : '') + other + (o.more ? '<p class="muted" style="font-size:12px;margin:0">' + plural(o.more, 'older file') + ' not shown.</p>' : '')
      : '<div class="empty" style="padding:16px" data-impw-empty>' + esc(o.empty || 'No CSV, Google Sheet or Excel files in PiRaiders Imports yet. Put the file there, or paste a link below.') + '</div>') + doneFold;
    const link = o.noLink ? '' : '<label class="field" data-impw-link>Or paste a link <span class="hint">' + esc(o.linkHint || 'to a Google Sheet, an Excel file or a CSV in Drive (Share › Copy link)') + '</span>' +
      '<div class="row" style="gap:8px"><input class="inp" id="impwLink" data-fid="impw-link" placeholder="https://docs.google.com/… or https://drive.google.com/…" style="flex:1 1 220px;min-width:0"' + (o.busy ? ' disabled' : '') + '>' +
      '<button class="btn" data-act="' + esc(o.linkAct) + '" data-fid="impw-link-go"' + (o.busy ? ' disabled' : '') + '>Read</button></div></label>';
    const folder = o.folder && o.folder.url ? '<a href="' + esc(o.folder.url) + '" target="_blank" rel="noopener noreferrer" data-impw-folder>Open ' + esc(o.folder.name || 'PiRaiders Imports') + '</a>' : '';
    // 2.79.0 (2038): Upload… a file from this computer, or a phone's camera; it's saved in PiRaiders Imports
    const up = o.upload ? '<button class="btn xs" data-act="' + esc(o.upload) + '" data-fid="impw-upload"' + (o.busy ? ' disabled' : '') + '>' + icon('plus', 'ico-sm') + 'Upload…</button><input type="file" hidden data-change="' + esc(o.upload) + 'File" data-impw-upload accept="' + esc(o.accept || 'application/pdf,image/*,.csv,.xlsx,.xls') + '">' : '';
    const recent = C.importRecords(rows, o.kind, 5);
    const hist = recent.length ? '<details class="impw-recent" data-impw-recent><summary>Earlier imports (' + recent.length + ')</summary><ul class="bk-items">' +
      recent.map(r => '<li>' + esc(IMPW.when(r['Imported At'])) + ' · ' + esc(r.Name || '') + ' <span class="muted">· ' + esc([+r.Added ? (+r.Added) + ' added' : '', +r.Updated ? (+r.Updated) + ' updated' : ''].filter(Boolean).join(', ') || 'nothing new') + '</span></li>').join('') + '</ul></details>' : '';
    // 2.95.1 (R-118 step 6 release 4b, 2422): o.lead draws the note as the step's lead (ink, not muted); o.ways (with o.waysTitle) puts
    // the link box and the other ways in under one quiet heading below the files, so the files' Open reads as the thing to press
    const tail = o.waysTitle ? '<div class="impw-ways" data-impw-ways><div class="lbl">' + esc(o.waysTitle) + '</div>' + link + (o.ways || '') + '</div>' : link;
    return (o.top || '') + (o.note ? '<p class="' + (o.lead ? 'impw-lead' : 'muted') + '" style="margin:0" data-impw-note>' + o.note + '</p>' : '') + list + tail + (folder || up ? '<div class="row" style="gap:12px;flex-wrap:wrap;font-size:13px;align-items:center">' + up + folder + '</div>' : '') + hist;
  },
  /** The Which tab step (2019): one button per tab that has something in it. */
  tabs(o) {
    return '<p style="margin:0"><b>' + esc(o.name) + '</b> has ' + o.tabs.length + ' tabs. Which one should come in?</p><div class="stack" style="gap:8px" data-impw-tabs>' +
      o.tabs.map(t => '<button class="btn sm ghost" style="justify-content:flex-start" data-act="' + esc(o.act) + '" data-tab="' + esc(t.name) + '">' + icon('doc', 'ico-sm') + esc(t.name) + ' <span class="muted" style="font-weight:400">· ' + plural(Math.max(0, (+t.rows || 0) - 1), 'row') + '</span></button>').join('') +
      '</div><p class="muted" style="margin:0;font-size:13px">Bring the other tabs in one at a time afterwards.</p>';
  },
  /** Where it lands (2020): the same words under every check screen. */
  /** 2.89.0 (R-118 slice 6, 2306, 2299, 2300): every import saves at once; the line says so, with how many of your other unsaved edits
   * go with it (first: Import data and Hours save them before they import). */
  land(first) { return '<p class="muted impw-land" data-impw-land style="margin:0;font-size:13px">' + esc(C.importLandText(Store.pending.size, first)) + '</p>'; },
  /** 2.89.0 (2302): the counts line on top of a check screen. o = { add, update, left, problems, unsure } */
  counts(o) { return '<p class="impw-counts" data-impw-counts style="margin:0"><b>' + esc(C.importCountsText(o)) + '</b></p>'; },
  /** The footer: Back (to Pick), Cancel and the go button. o = { back, cancel, busy, left (html at the left), why (a greyed button's reason, 2303),
   * go: { act, label, disabled, fid } } */
  foot(o) {
    o = o || {};
    const off = o.go && (o.go.disabled || o.busy);
    return '<div class="modal-f">' + (o.back ? '<button class="btn" data-act="' + esc(o.back) + '" data-fid="impw-back"' + (o.busy ? ' disabled' : '') + '>Back</button>' : '') + (o.left || '') + '<span class="grow"></span>' +
      (o.go && o.go.disabled && o.why ? '<span class="muted impw-why" data-impw-why style="font-size:13px">' + esc(o.why) + '</span>' : '') +
      '<button class="btn" data-act="' + esc(o.cancel || 'closeModal') + '"' + (o.busy ? ' disabled' : '') + '>Cancel</button>' +
      (o.go ? '<button class="btn primary" data-act="' + esc(o.go.act) + '"' + (o.go.fid ? ' data-fid="' + esc(o.go.fid) + '"' : '') + (off ? ' disabled' : '') + (o.go.disabled && o.why ? ' title="' + esc(o.why) + '"' : '') + '>' + esc(o.go.label) + '</button>' : '') + '</div>';
  },
  /** 2.89.0 (R-118 slice 6, decisions 2194, 2298, 2307): call right after an import's Store.commit (its last step is the import).
   * It saves to the Sheet at once (with any other unsaved edits, 2299), then one message: what came in, saved, Undo (the whole
   * import comes back out and the Sheet is saved again) and o.next (DESIGN.md › Job chains). A failed save leaves the import waiting,
   * as any edit (the save chip says so). Resolves to the import's undo step when it saved (false when not). Its Undo is bound to that step (bug-check).
   * R-141: o.file = { kind (Imports › Kind), id, link }: a file picked from PiRaiders Imports moves to its Done folder after the save. */
  async saved(what, o) {
    o = o || {};
    const mine = Store.undo[Store.undo.length - 1];
    if (!mine) { if (what) UI.toast(what + '.'); return false; }
    for (let i = 0; App.busy && i < 200; i++) await new Promise(r => setTimeout(r, 50));  // a save already on its way finishes first
    await App.save(false, true);
    const left = mine.changes.some(c => Store.pending.has(c.table + '\u0001' + c.key));
    if (App.saveError || left) { UI.toast(what + '. It isn’t in the Sheet yet: press Save to Sheet to try again.', 'err', 9000); return false; }
    // R-141 (his Nov 11 note): a file picked from PiRaiders Imports moves to PiRaiders Imports › Done once the import is saved; Undo brings it back
    const f = o.file && !o.file.link ? { kind: o.file.kind, id: C.importDoneFile(o.file.kind, o.file.id) } : null;
    const mv = f && f.id ? await Api.importDone(f).catch(e => ({ moved: false, error: e.message || String(e) })) : null, said = C.importDoneText(mv);
    const after = mv && mv.moved ? () => Api.importBack(f).then(r => r && r.moved ? 'The file is back in PiRaiders Imports.' : 'The file is still in PiRaiders Imports › Done.', () => 'The file is still in PiRaiders Imports › Done.') : null;  // bug-check: a failed move back is said
    UI.toast(what + ', saved to the Sheet.' + (said ? ' ' + said : ''), '', 9000, [{ label: 'Undo', save: true, step: mine, after }].concat(o.next ? [o.next] : []));
    return mine;  // the import's undo step (truthy): Add from photos folds its photo rows into it
  },
  /** 2.89.0 (R-118 slice 6, 2300): Import data and Hours read the Sheet on the server, so your unsaved edits are saved first (they used to
   * refuse with "Save first"). Resolves true when nothing is left waiting. */
  async saveFirst() {
    for (let i = 0; App.busy && i < 200; i++) await new Promise(r => setTimeout(r, 50));
    if (Store.pending.size) await App.save();
    if (Store.pending.size) { UI.toast('Your unsaved edits couldn’t be saved, so nothing was imported. Press Save to Sheet, then try again.', 'err', 9000); return false; }
    return true;
  },
  /** The link box's text (a toast when it's empty). */
  link() { const v = (($('#impwLink') || {}).value || '').trim(); if (!v) UI.toast('Paste a link first.', 'err'); return v; },
  /** Where a read came from, for its record: the Drive ID (a file or a link), or what the server said. */
  fileId(r, src) { return String((r && r.id) || (src && src.id) || C.driveFileId((src && src.url) || '') || 'link'); },
  /** The record of an import (2018), put in the same commit as its rows, so Undo takes both. o = { kind, id, name, added, updated, left, notes } */
  record(tx, o) {
    const row = C.importRecordRow(Object.assign({ year: App.M.year, at: App.now() }, o));
    if (tx.get('Imports', row['Source ID'])) tx.patch('Imports', row['Source ID'], row); else tx.put('Imports', row);
  }
};
