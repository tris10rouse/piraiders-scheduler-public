/* 2.78.0 (R-98, your Keep on 2015–2026): Import students…, Import settings… and Import data… in the one import window (IMPW): a link everywhere (an Excel link too), which tab for a roster, the same footer, a record in Imports; Old data (used once) holds Scan footage folders… and Fill from the old data…. */
/* 2.56.0 (1592): after Export data the page takes the year back (Last Data Export) when nothing is unsaved. */
/* PiRaiders Scheduler 2.30.0 — Setup › Backup and move (2.30.0, R-36: Setup › Students › Merge or delete… lives at the end of this file; R-24, decisions 718–736; 2.29.0, R-15: Import data…, Undo import, Scan footage folders…).
 * 2.33.0 (R-43): Export data names its folder (Exports › Data exports).
 * Export settings… / Import settings… (one .json file in PiRaiders Backups), Export data… (a Sheet for your records) and
 * Import students… (a roster sheet). The rules live in core (settingsExport, settingsPlan, settingsApply, studentImportPlan);
 * this file only draws the dialogs and puts an import into the waiting list as unsaved changes (730). */
/* 2.48.0 (R-44): Backup and move is a section of Home › Settings (view-homeset.js). */

const BK = {
  /** This computer's view settings (722). The Events screens' keys are kept per workspace (sched, ind). */
  local() {
    const u = App.ui, ind = u.mode === 'ind', out = {}, here = {}, away = {}, other = (ind ? u.schedUi : u.indUi) || {};
    C.LOCAL_KEYS.forEach(k => { if (u[k] !== undefined) out[k] = clone(u[k]); });
    C.LOCAL_SCOPE_KEYS.forEach(k => { if (u[k] !== undefined) here[k] = clone(u[k]); if (other[k] !== undefined) away[k] = clone(other[k]); });
    out[ind ? 'ind' : 'sched'] = here; out[ind ? 'sched' : 'ind'] = away;
    return out;
  },
  /** exact: put back a snapshot from BK.local() (Undo), so a view setting that wasn't set before goes back to unset. */
  setLocal(l, exact) {
    if (!l || typeof l !== 'object') return;
    const u = App.ui, ind = u.mode === 'ind';
    C.LOCAL_KEYS.forEach(k => { if (l[k] !== undefined) u[k] = clone(l[k]); else if (exact) delete u[k]; });
    if (exact && u.theme === undefined) u.theme = 'system';
    const put = (obj, src) => { if (src && typeof src === 'object') C.LOCAL_SCOPE_KEYS.forEach(k => { if (src[k] !== undefined) obj[k] = clone(src[k]); }); };
    put(u, l[ind ? 'ind' : 'sched']);
    const holder = ind ? 'schedUi' : 'indUi', away = l[ind ? 'sched' : 'ind'];
    if (away && Object.keys(away).length) { u[holder] = Object.assign({}, u[holder] || {}); put(u[holder], away); }
    App.persistUI(); UI.applyTheme();
  },
  /** A .json file to the viewer (the preview, which has no Drive). A published preview hands it over through the viewer's
   * downloads capability (it asks you first); opened as a plain page it is an ordinary browser download. */
  async download(name, text) {
    let dl = null;
    try { dl = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (dl) {
      try { await dl.save({ filename: name, data: text }); return true; }
      catch (e) { if (e && e.code === 'declined') { UI.toast('Download cancelled.'); return false; } UI.toast('This view can’t save files (' + ((e && e.code) || 'unavailable') + ').', 'err'); return false; }
    }
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch (e) { UI.toast('Your browser blocked the download.', 'err'); }
  },
  /** Keys already handed out (a row deleted but not saved, a key the server gave since, a To-do task's old ticks): never reused. */
  taken() {
    const km = (App.boot && App.boot.keyMax) || {}, out = {};
    C.SETUP_TABLES.forEach(t => { const k = C.KEYS[t]; if (!k || k.length !== 1) return; out[t] = (Store.base[t] || []).map(r => String(r[k[0]])).concat(km[t] ? [km[t]] : []); });
    out['To-do Tasks'] = (out['To-do Tasks'] || []).concat(Store.rows('To-do Log').map(r => String(r.Item)));
    return out;
  },
  head(title, busy) { return '<div class="modal-h"><div class="modal-t">' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close"' + (busy ? ' disabled' : '') + '>' + icon('x') + '</button></div>'; },
  wait(t) { return '<div class="muted" style="padding:8px 0">' + icon('refresh', 'ico-sm') + ' ' + esc(t) + '</div>'; },
  fileRows(files, act) {
    return '<div class="imp-list">' + files.map(f => '<div class="imp-row"><div style="min-width:0"><b class="imp-name">' + esc(f.name) + '</b><div class="muted" style="font-size:13px">' +
      esc([f.kind === 'sheet' ? 'Google Sheet' : f.kind === 'excel' ? 'Excel (read through a Google copy)' : f.kind === 'csv' ? 'CSV' : f.sample ? 'Sample (preview)' : '', f.updated ? C.fmtDate(String(f.updated).slice(0, 10)) + ' ' + C.fmtTime(String(f.updated).slice(11, 16)) : ''].filter(Boolean).join(' · ')) +
      '</div></div><button class="btn sm" data-act="' + esc(act) + '" data-id="' + esc(f.id) + '" data-name="' + esc(f.name) + '">Open</button></div>').join('') + '</div>';
  }
};

Object.assign(Views.setup, {
  /* ---------------- Setup › Backup and move (726) */
  backup() {
    const t = App.tmp.bk || {}, ro = App.readOnly();
    const done = t.done ? '<div class="note ok" style="margin-top:12px" data-bk-done>' + esc(t.done.preview ? 'Downloaded ' + t.done.name + ' (the preview has no Drive; in Apps Script it goes in PiRaiders Backups).' : 'Saved ' + t.done.name + ' in ' + ((t.done.folder || {}).name || 'PiRaiders Backups') + '.') +
      (t.done.url ? ' <a href="' + esc(t.done.url) + '" target="_blank" rel="noopener">Open it</a>' : '') + (t.done.folder && t.done.folder.url ? ' · <a href="' + esc(t.done.folder.url) + '" target="_blank" rel="noopener">Open the folder</a>' : '') +
      (t.done.warning ? '<div class="warn-t" style="margin-top:8px">' + icon('warn') + ' ' + esc(t.done.warning) + '</div>' : '') + '</div>' : '';
    const settings = this.panel('Settings file', 'Back up your setup, or move it to another workbook',
      '<p style="margin:0 0 12px">One <b>.json</b> file in your Drive folder <b>PiRaiders Backups</b>: everything you set in Settings (General, Crews, Hiring, Independent, Hours), your layouts, and this computer’s view settings. ' +
        'Never anything about a student, and never this workbook’s own forms, sign-up sheet or folders.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
        '<button class="btn" data-act="bkExport" data-fid="bk-export" data-find="Export settings" data-find-hint="Save or download a backup of your settings as a .json file in Drive">' + icon('down', 'ico-sm') + 'Export settings…</button>' +
        '<button class="btn" data-act="bkImport" data-fid="bk-import" data-find="Import settings" data-find-hint="Restore a backup, or bring settings in from another PiRaiders workbook; Copy setup"' + (ro ? ' disabled title="Switch to the active school year to import"' : '') + '>' + icon('refresh', 'ico-sm') + 'Import settings…</button></div>' +
      done +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Import shows every change first, part by part. It adds and updates, and removes only what you tick. It saves a backup of your settings before it changes anything, and the changes wait for <b>Save to Sheet</b>, so Undo works.</p>');
    const d = t.data;
    const data = this.panel('Data', 'Copies for your records, and new or changed students',
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
        '<button class="btn" data-act="bkData" data-fid="bk-data" data-find="Export data" data-find-hint="Students, events, crews, hours, skills or applicants for one school year, in a Google Sheet">' + icon('doc', 'ico-sm') + 'Export data…</button>' +
        '<button class="btn" data-act="bkStudents" data-fid="bk-students" data-find="Import students" data-find-hint="Add or update students from a roster sheet"' + (ro ? ' disabled title="Switch to the active school year to import"' : '') + '>' + icon('users', 'ico-sm') + 'Import students…</button></div>' +
      (d ? '<div class="note ok" style="margin-top:12px" data-bk-data>' + esc(d.message || ('Saved ' + d.name + ' in PiRaiders Backups.')) + (d.url ? ' <a href="' + esc(d.url) + '" target="_blank" rel="noopener">Open it</a>' : '') +
        (d.warning ? '<div class="warn-t" style="margin-top:8px">' + icon('warn') + ' ' + esc(d.warning) + '</div>' : '') + '</div>' : '') +
      this.bkDataImportRow() +
      '<p class="muted" style="margin:12px 0 0;font-size:13px">Events come in through Events › Grid › Import events…. <b>Import data…</b> brings in a Sheet laid out like Export data, past school years included. To move everything to a new workbook, use <b>File › Make a copy</b> in Google Sheets.</p>');
    // 2.78.0 (R-98, your Keep on 2024): the tools that were for the 2024–26 data, in one fold, out of the everyday screens.
    const ro2 = App.readOnly(), fill = typeof IND !== 'undefined' ? IND.fillOld() : '';
    const old = '<details class="panel bk-old" data-bk-old' + (App.tmp.bkOldOpen ? ' open' : '') + '><summary class="panel-h" data-act="bkOldOpen"><b>Old data (used once)</b><span class="muted">Tools for the 2024–26 data that came in with Import data</span></summary><div class="panel-b stack">' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="bkFScan" data-fid="bk-fscan" data-find="Scan footage folders" data-find-hint="Count the files in old drop-off folders for the old independent games"' + (ro2 ? ' disabled title="Switch to the active school year"' : '') + '>' + icon('search', 'ico-sm') + 'Scan footage folders…</button></div>' + fill + '</div></details>';
    return this.bkMonthly() + settings + data + this.bkDrive() + old;
  },
  /** Q-052 (Q-045 part 1d, his row 5): Reorganize the Drive folder…: the list first, then Move, then Undo. He runs it when he chooses. */
  bkDrive() {
    const S = App.M.settings, st = C.dlState(S), ro = App.readOnly(), hasMain = !!String(S[C.DRIVE_MAIN_KEY] || ''), name = esc(S['Program Name'] || 'PiRaiders');
    const four = '<b>Current year</b>, <b>Persistent Library</b>, <b>Archives</b> and <b>AppData</b>';
    const when = st.at ? C.fmtDate(st.at.slice(0, 10), { weekday: false, year: true }) : '';
    const why = !hasMain ? 'Make your ' + name + ' folder first (Drive and forms › Put everything in one folder…).' : ro ? 'Switch to the active school year.' : '';
    const go = '<button class="btn' + (st.started ? '' : ' primary') + '" data-act="bkDl" data-fid="bk-dl" data-find="Reorganize the Drive folder" data-find-hint="Move your PiRaiders folder into Current year, Persistent Library, Archives and AppData; the list first, then Move, then Undo"' + (why ? ' disabled aria-describedby="bk-dl-why" title="' + esc(why) + '"' : '') + '>' + icon('drive', 'ico-sm') + (st.started ? 'Finish reorganizing…' : 'Reorganize the Drive folder…') + '</button>';
    const undo = '<button class="btn" data-act="bkDlUndo" data-fid="bk-dl-undo"' + (ro ? ' disabled aria-describedby="bk-dl-undo-why" title="Switch to the active school year."' : '') + '>Undo reorganize…</button>' + (ro ? '<span class="muted ds-2" id="bk-dl-undo-why">Switch to the active school year.</span>' : '');
    const body = st.finished
      ? '<p style="margin:0 0 12px" data-bk-dl="on">Your ' + name + ' folder has four folders: ' + four + '. Reorganized ' + esc(when) + '. New files go into them, and folders keep their place and link every year.</p><div class="row" style="gap:8px;flex-wrap:wrap">' + undo + '</div>'
      : st.started
        ? '<div class="note warn" data-bk-dl="part">' + icon('warn') + ' Reorganize stopped part-way (' + esc(when) + '). Finish it, or Undo to put everything back.</div><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">' + go + undo + '</div>'
        : '<p style="margin:0 0 12px" data-bk-dl="off">Moves everything in your ' + name + ' folder into four folders: ' + four + '. Folders then keep their place and link every year. You see the whole list first, and Undo puts it all back.</p>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap">' + go + (why ? '<span class="muted ds-2" id="bk-dl-why">' + why + '</span>' : '') + '</div>';
    return this.panel('Drive layout', 'Current year, Persistent Library, Archives and AppData', body + this.bkSweep(ro));
  },
  /** Q-047: the newest Archive last year (Start the next school year), with Finish when it stopped part-way, and Undo. */
  bkSweep(ro) {
    const last = C.dlSweepLast(App.M.settings); if (!last) return '';
    const r = last.rec, y = esc(last.year), when = C.fmtDate(String(r.finished || r.at).slice(0, 10), { weekday: false, year: true });
    const dis = ro ? ' disabled aria-describedby="bk-sw-why" title="Switch to the active school year."' : '';
    const undo = '<button class="btn" data-act="bkSwUndo" data-fid="bk-sw-undo" data-year="' + esc(last.year) + '"' + dis + '>Undo archive…</button>', why = ro ? '<span class="muted ds-2" id="bk-sw-why">Switch to the active school year.</span>' : '';
    if (!r.finished) return '<div class="note warn" style="margin-top:12px" data-bk-sw="part">' + icon('warn') + ' Archive last year stopped part-way (' + esc(when) + '). Finish it, or Undo to put everything back into Current year.</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-act="bkSwGo" data-fid="bk-sw-go" data-year="' + esc(last.year) + '"' + dis + '>Finish archiving</button>' + undo + why + '</div>';
    return '<p style="margin:12px 0" data-bk-sw="on">Current year was archived into Archives › ' + y + ' ' + esc(when) + ' (' + esc(plural((+r.moved || 0) + (+r.copied || 0), 'file or folder', 'files and folders')) + ').</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' + undo + why + '</div>';
  },
  /** The Reorganize window: the list (asks first, then the moves; what stays folded), then Move. */
  bkDlModal() {
    const t = App.tmp.bkdl || {}, P = t.plan, busy = !!t.busy;
    let body;
    if (t.error) body = '<div class="note bad" data-bkdl-err>' + icon('warn') + ' ' + esc(t.error) + '</div>';
    else if (!P) body = '<p class="muted" data-bkdl-load>' + esc(t.progress || 'Reading your Drive folder…') + '</p>';
    else {
      const n = P.moves.length + P.asks.filter(a => (t.answers || {})[a.id]).length, where = p => esc(C.dlWhere(p, t.main));
      const asks = P.asks.length ? '<h4 style="margin:0">Where do these go?</h4>' + P.asks.map(a => '<div class="note warn" data-bkdl-ask="' + esc(a.id) + '">' + icon('warn') + '<span class="grow"><b>' + esc(a.name) + '</b> <span class="muted">in ' + esc(a.from) + ': ' + esc(a.why) + '</span></span>' +
        '<select data-change="bkDlAsk" data-id="' + esc(a.id) + '" aria-label="Where ' + esc(a.name) + ' goes"' + (busy ? ' disabled' : '') + '>' + a.choices.map((c, i) => '<option value="' + i + '"' + (JSON.stringify(c.to) === JSON.stringify((t.answers || {})[a.id] || null) ? ' selected' : '') + '>' + esc(c.label) + '</option>').join('') + '</select></div>').join('') : '';
      const moves = P.moves.length ? '<div class="tbl-wrap"><table class="tbl" data-bkdl-moves><thead><tr><th>What</th><th>From</th><th>To</th><th>Why</th></tr></thead><tbody>' + P.moves.map(m => '<tr><td>' + icon(m.type === 'folder' ? 'drive' : 'doc', 'ico-sm') + esc(m.name) + (m.rename ? ' <span class="muted">(as ' + esc(m.rename) + ')</span>' : '') + '</td><td>' + esc(m.from) + '</td><td>' + where(m.to) + '</td><td class="muted">' + esc(m.why) + (m.shared ? ' · shared: it keeps its sharing' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nothing to move.</p>';
      const stays = P.stays.length ? '<details data-bkdl-stays><summary>' + esc(plural(P.stays.length, 'thing stays', 'things stay')) + ' where ' + (P.stays.length === 1 ? 'it is' : 'they are') + '</summary><ul style="margin:8px 0 0">' + P.stays.map(s => '<li>' + esc(s.name) + ' <span class="muted">(' + esc(s.why) + ')</span></li>').join('') + '</ul></details>' : '';
      body = '<p class="muted" style="margin:0" data-bkdl-counts>' + esc(plural(P.moves.length, 'folder or file', 'folders and files')) + ' to move' + (P.asks.length ? ' · ' + plural(P.asks.length, 'to answer', 'to answer') : '') + (P.stays.length ? ' · ' + plural(P.stays.length, 'stays', 'stay') : '') + '</p>' + asks + moves + stays +
        '<div class="note" data-bkdl-note>Nothing is deleted. ' + (P.emptied ? esc(plural(P.emptied, 'folder')) + ' left empty go' + (P.emptied === 1 ? 'es' : '') + ' to Drive’s trash. ' : '') + 'A file someone else owns is copied, so the copy is yours. A shared folder keeps its sharing. Undo puts it all back.</div>' +
        (t.progress ? '<p class="muted" data-bkdl-progress>' + esc(t.progress) + '</p>' : '');
      t.count = n;
    }
    const ready = P && !t.error && t.count > 0;
    UI.modal(BK.head('Reorganize the Drive folder', busy) + '<div class="modal-b stack">' + body + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal"' + (busy ? ' disabled' : '') + '>Cancel</button><button class="btn primary" data-act="bkDlGo" data-fid="bk-dl-go"' + (ready && !busy ? '' : ' disabled') + '>' + (busy ? 'Moving…' : 'Reorganize: move ' + (t.count || 0)) + '</button></div>', { wide: true, sticky: busy });
  },
  /** Q-026 (his Keep, Dec 1, 2026): the monthly backup's switch and its last file. The hourly job makes it; nothing here to press. */
  bkMonthly() {
    const S = App.M.settings, o = C.monthlyBackupOptions(S), ro = App.readOnly() ? ' disabled' : '', K = C.MONTHLY_BACKUP_KEYS;
    const last = o.last ? 'Last made ' + C.fmtDate(o.last.at, { weekday: false, year: true }) + ', ' + C.fmtTime(o.last.at) + (o.last.name ? ': ' + o.last.name : '') + '.' : 'None made yet: the first comes on the 1st of next month.';
    return this.panel('Monthly backup', 'Made for you on the 1st of each month',
      '<label class="check" data-find="Monthly backup" data-find-hint="Back up your data: on the 1st of each month, overnight, the app makes an Export data file by itself" data-set-key="' + esc(K.on) + '">' +
        '<input type="checkbox" data-change="prefSetting" data-k="' + esc(K.on) + '" data-dflt="TRUE" data-fid="bk-monthly"' + (o.on ? ' checked' : '') + ro + '>Make a backup every month</label>' +
      '<p class="muted" style="margin:4px 0 0 24px;font-size:13px" data-bk-monthly>' + (o.on
        ? 'Overnight on the 1st, the same file as Export data (everything this school year, no phones, personal emails or IDs) goes in PiRaiders › ' + esc(S['Active School Year'] || '') + ' › Exports › Data exports. It keeps the newest ' + C.MONTHLY_BACKUP_KEEP + '; older ones go to your Drive trash. ' + esc(last)
        : 'Off: no backup is made. Google still keeps the Sheet’s own history (File › Version history), and Export data… makes a file when you want one.') +
        (o.on && o.last && o.last.shared ? '<span class="warn-t" style="display:block;margin-top:8px">' + icon('warn') + ' Its folder is shared with other people.</span>' : '') +
        (o.on && o.problem ? '<span class="warn-t" style="display:block;margin-top:8px">' + icon('warn') + ' The last try didn’t work (' + esc(C.fmtDate(o.problem.day, { weekday: false })) + (o.problem.why ? ': ' + esc(o.problem.why) : '') + '). It tries again tonight.</span>' : '') + '</p>');
  }
});

['bkDl', 'bkDlGo', 'bkDlUndo', 'bkSwGo', 'bkSwUndo'].forEach(a => EDIT_ACTS.add(a));  // Q-052: Reorganize the Drive folder…  // Q-047: Archive last year
Object.assign(Act, {
  /* ---------- Q-047: Archive last year's Finish and Undo */
  async bkSwGo(el) {
    if (el && el.disabled) return;
    if (el) el.disabled = true;
    try { const r = await Views.setup.archRun(el.dataset.year); UI.render(); UI.toast(r.message, r.left ? 'err' : '', 12000); }
    catch (e) { if (el) el.disabled = false; UI.toast('Couldn’t archive: ' + (e.message || e), 'err', 10000); }
  },
  async bkSwUndo(el) {
    if (el && el.disabled) return;
    const y = el.dataset.year;
    if (!await UI.confirm('Undo archive?', 'Everything Archive last year moved goes back into Current year, with its old name. The copies it made go to Drive’s trash.', 'Undo archive')) return;
    if (el) el.disabled = true;
    try { const r = await Views.setup.archRun(y, true); UI.render(); UI.toast(r.message, '', 10000); }
    catch (e) { if (el) el.disabled = false; UI.toast('Couldn’t undo: ' + (e.message || e), 'err', 10000); }
  },
  /* ---------- Q-052: Reorganize the Drive folder… */
  async bkDl(el) {
    if (el && el.disabled) return;
    if (typeof HR !== 'undefined' && HR.needsSave && HR.needsSave()) return;
    App.tmp.bkdl = { answers: {} }; Views.setup.bkDlModal();
    try { const r = await Api.driveReorganize({}); App.tmp.bkdl = Object.assign(App.tmp.bkdl || {}, { plan: r.plan || { moves: [], stays: [], asks: [], emptied: 0 }, main: r.main }); }
    catch (e) { App.tmp.bkdl = { error: 'Couldn’t read your Drive folder: ' + (e.message || e) }; }
    if ($('#overlay')) Views.setup.bkDlModal();
  },
  bkDlAsk(el) {
    const t = App.tmp.bkdl; if (!t || !t.plan) return;
    const a = t.plan.asks.find(x => x.id === el.dataset.id), c = a && a.choices[+el.value];
    if (c && c.to) t.answers[a.id] = c.to; else delete t.answers[el.dataset.id];
    Views.setup.bkDlModal();
  },
  async bkDlGo(el) {
    const t = App.tmp.bkdl; if (!t || !t.plan || (el && el.disabled)) return;
    t.busy = true; t.progress = 'Moving… keep this window open.'; Views.setup.bkDlModal();
    let r;
    try {
      for (let i = 0; i < 40; i++) {  // Apps Script stops a run at 6 minutes: each press does about 4, and this one carries on from the record
        r = await Api.driveReorganize({ move: true, answers: t.answers, year: App.viewYear });
        if (!r.more) break;
        t.progress = r.message; Views.setup.bkDlModal();
      }
    } catch (e) { t.busy = false; t.progress = ''; Views.setup.bkDlModal(); UI.toast('Couldn’t reorganize: ' + (e.message || e), 'err', 10000); return; }
    App.accept(r); App.tmp.bkdl = null; UI.closeModal(); UI.render(); UI.toast(r.message, '', 12000);
  },
  async bkDlUndo(el) {
    if (el && el.disabled) return;
    if (!await UI.confirm('Undo reorganize?', 'Every folder and file goes back to the folder it came from, with its old name, and the app files the old way again. The copies Reorganize made go to Drive’s trash.', 'Undo reorganize')) return;
    if (el) el.disabled = true;
    let r;
    try { for (let i = 0; i < 40; i++) { r = await Api.driveReorganize({ undo: true, year: App.viewYear }); if (!r.more) break; } }
    catch (e) { if (el) el.disabled = false; UI.toast('Couldn’t undo: ' + (e.message || e), 'err', 10000); return; }
    App.accept(r); UI.render(); UI.toast(r.message, '', 10000);
  },
  bkOldOpen(el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); App.tmp.bkOldOpen = !App.tmp.bkOldOpen; UI.render(); },
  /* ---------- Export settings… (718–723) */
  bkExport() {
    UI.modal(BK.head('Export settings') + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Saves one .json file in PiRaiders Backups with everything you set. Nothing about a student goes in.</p>' +
      '<label class="check bk-opt"><input type="checkbox" id="bkLocal" checked><span>This computer’s view settings too <span class="hint">theme, calendar switches, filters and sorts</span></span></label>' +
      '<label class="check bk-opt"><input type="checkbox" id="bkOther"><span>Leave out my own details (for someone else) <span class="hint">leaves out your sponsor ID and cell, your Outlook busy-times link, your signature and From name, the addresses your emails and invites go to, and your staff contacts</span></span></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bkExportGo" data-fid="bk-export-go">Export</button></div>');
  },
  async bkExportGo(el) {
    const other = !!($('#bkOther') || {}).checked, local = !!($('#bkLocal') || {}).checked; el.disabled = true; el.textContent = 'Saving…';
    try {
      const r = await Api.backupExport({ local: local ? BK.local() : null, forOther: other });
      if (r.content) await BK.download(r.name, r.content);
      App.tmp.bk = Object.assign({}, App.tmp.bk, { done: { name: r.name, url: r.url || '', folder: r.folder || null, warning: r.warning || '', preview: !!r.content } });
      UI.closeModal(); UI.render(); UI.toast((r.content ? 'Downloaded ' : 'Saved ') + r.name + '.', '', 6000);
    } catch (e) { el.disabled = false; el.textContent = 'Export'; UI.toast('Couldn’t export: ' + (e.message || e), 'err', 8000); }
  },
  /* ---------- Import settings… (725–731) */
  async bkImport() {
    App.tmp.bki = { step: 'pick', busy: true }; Views.setup.bkPickModal();
    try { const r = await Api.backupList(); App.tmp.bki = { step: 'pick', files: r.files, more: r.more, folder: r.folder }; }
    catch (e) { App.tmp.bki = { step: 'pick', error: 'Couldn’t open PiRaiders Backups: ' + (e.message || e) }; }
    if ($('#overlay') && App.tmp.bki) Views.setup.bkPickModal();
  },
  bkImportOpen(el) { Act._bkRead({ id: el.dataset.id }, el.dataset.name, el); },
  bkImportLink(el) { const url = IMPW.link(); if (url) Act._bkRead({ url }, url, el); },
  async _bkRead(p, label, el) {
    if (el) el.disabled = true;
    try {
      const r = await Api.backupRead(p), why = C.settingsFileCheck(r.file, C.VERSION);
      if (why) throw new Error(why);
      const plan = C.settingsPlan(Store.work, r.file, { inUse: r.inUse || {}, here: r.here || '', local: BK.local(), extraKeys: BK.taken() });
      const parts = {}; plan.parts.forEach(x => { if (x.add || x.change) parts[x.id] = true; });
      App.tmp.bki = Object.assign({}, App.tmp.bki, { step: 'check', name: r.name || label, fileId: String(p.id || C.driveFileId(p.url || '') || 'link'), file: r.file, workbook: !!r.workbook, plan, picks: { parts, remove: {} }, open: {} });
      Views.setup.bkCheckModal();
    } catch (e) { if (el) el.disabled = false; UI.toast(e.message || String(e), 'err', 9000); }
  },
  bkBack() { if (App.tmp.bki && App.tmp.bki.busy) return; Act.bkImport(); },
  bkPart(el) { const st = App.tmp.bki; if (!st || !st.picks || st.busy) return; st.picks.parts[el.dataset.id] = el.checked; Views.setup.bkCheckModal('[data-bk-part="' + cssv(el.dataset.id) + '"]'); },
  bkRemove(el) { const st = App.tmp.bki; if (!st || !st.picks || st.busy) return; st.picks.remove[el.dataset.id] = el.checked; if (el.checked) st.picks.parts[el.dataset.part] = true; Views.setup.bkCheckModal('[data-bk-rm="' + cssv(el.dataset.id) + '"]'); },
  bkOpenPart(el) { const st = App.tmp.bki; if (!st || st.busy) return; st.open[el.dataset.id] = !st.open[el.dataset.id]; Views.setup.bkCheckModal('[data-bk-open="' + cssv(el.dataset.id) + '"]'); },
  async bkImportGo(el) {
    const st = App.tmp.bki; if (!st || !st.plan || st.busy) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to import.', 'err'); return; }
    const res = C.settingsApply(Store.work, st.plan, st.picks);
    if (!res.ops.length && !res.local) { UI.toast('Nothing to import: tick a part with changes.', 'err'); return; }
    st.busy = true; Views.setup.bkCheckModal();  // bug-check: nothing on the check screen changes while the backup is saved
    let backup = null;
    try { backup = await Api.backupExport({ local: BK.local(), note: 'backup before import' }); }
    catch (e) {
      st.busy = false;
      if (!await UI.confirm('No backup saved', 'The app couldn’t save a backup of your settings first (' + (e.message || e) + '). Import anyway? Undo still works until you save.', 'Import anyway', 'danger')) { Views.setup.bkCheckModal(); return; }
    }
    if (App.tmp.bki !== st) return;
    const label = {}, partOf = {};
    st.plan.parts.forEach(p => { label[p.id] = 'Imported ' + p.name + ' from ' + st.name; p.items.forEach(i => { if (i.table) partOf[i.table + '\u0001' + i.key] = p.id; }); });
    const localBefore = res.local ? BK.local() : null;
    const n = res.ops.length ? Store.commit('Import settings from ' + st.name, tx => { res.ops.forEach(op => { if (op.after) tx.put(op.table, op.after); else tx.del(op.table, op.key); }); IMPW.record(tx, { kind: 'Settings', id: st.fileId || 'link', name: st.name, added: res.ops.filter(op => op.after && !Store.get(op.table, op.key)).length, updated: res.ops.filter(op => !op.after || Store.get(op.table, op.key)).length, notes: res.parts.length + ' parts' }); }) : 0;  // 2.78.0 (R-98, 2018)
    res.ops.forEach(op => { const id = op.table + '\u0001' + op.key, cur = Store.get(op.table, op.key); Store.groups.set(id, { label: label[op.table === 'Lists' ? 'prefs' : partOf[id]] || 'Imported settings from ' + st.name, after: cur ? clone(cur) : null }); });
    if (res.local) {
      BK.setLocal(st.file.local);
      // Bug-check: Undo puts this computer's view settings back too.
      const g = n ? Store.undo[Store.undo.length - 1] : null, after = BK.local();
      if (g) { g.onUndo = () => { BK.setLocal(localBefore, true); UI.render(); }; g.onRedo = () => { BK.setLocal(after); UI.render(); }; }
    }
    App.tmp.bki = null; UI.closeModal(); UI.render();
    const parts = res.parts.map(id => (st.plan.parts.find(p => p.id === id) || {}).name).filter(Boolean);
    // 2.89.0 (R-118 slice 6, 2298): saved at once, Undo takes it all back (this computer's view settings too)
    if (n) { IMPW.saved('Imported ' + parts.join(', ') + ': ' + plural(n, 'change') + (backup ? ' (backup saved first: ' + backup.name + ')' : '')); return; }
    UI.toast('Imported ' + parts.join(', ') + '.' + (backup ? ' Backup saved: ' + backup.name + '.' : ''), '', 10000,
      localBefore ? { label: 'Restore', run: () => { BK.setLocal(localBefore, true); UI.render(); UI.toast('This computer’s view settings are back as they were.'); } } : null);
  },
  /* ---------- Export data… (732, 733) */
  bkData() {
    const yrs = (App.years && App.years.length ? App.years.map(y => y.year) : [App.viewYear]).slice().reverse();
    UI.modal(BK.head('Export data') + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Copies one school year into a new Google Sheet, one tab per table, in ' + esc(C.exportFolderPath('data', App.viewYear, App.M.settings['PiRaiders Folder ID'] ? String(App.M.settings['Program Name'] || 'PiRaiders') : '')) + ' (the year you pick). Your workbook is only read.</p>' +
      '<label class="field">School year<select class="sel" id="bkYear">' + yrs.map(y => opt(y, y, App.viewYear)).join('') + '</select></label>' +
      '<div class="field">What to copy<div class="stack" style="gap:2px;margin-top:4px">' + C.DATA_PARTS.map(p => '<label class="check"><input type="checkbox" data-bk-dpart="' + esc(p[0]) + '" checked>' + esc(p[1]) + '</label>').join('') + '</div></div>' +
      '<label class="check bk-opt"><input type="checkbox" id="bkPriv"><span>Include private details <span class="hint">phones, personal emails and district IDs. The file name ends “(private)”: keep it to yourself</span></span></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bkDataGo" data-fid="bk-data-go">Export</button></div>');
  },
  async bkDataGo(el) {
    const parts = $$('[data-bk-dpart]').filter(x => x.checked).map(x => x.dataset.bkDpart), year = ($('#bkYear') || {}).value || App.viewYear, priv = !!($('#bkPriv') || {}).checked;
    if (!parts.length) { UI.toast('Tick at least one part to export.', 'err'); return; }
    el.disabled = true; el.textContent = 'Making the Sheet…';
    try {
      const r = await Api.dataExport({ year, parts, private: priv, view: App.viewYear });
      if (r.db && !Store.pending.size) App.accept(r);  // 2.55.0 (1592): the To-do's Back up your data ticks itself (with unsaved edits it shows after the next save)
      App.tmp.bk = Object.assign({}, App.tmp.bk, { data: { name: r.name, url: r.url || '', warning: r.warning || '', message: r.message || ('Saved ' + r.name + ' in ' + (r.folder || 'Drive') + ': ' + r.tabs.map(t => t.tab + ' ' + plural(t.rows, 'row')).join(', ') + '.') } });
      UI.closeModal(); UI.render();
    } catch (e) { el.disabled = false; el.textContent = 'Export'; UI.toast('Couldn’t export: ' + (e.message || e), 'err', 8000); }
  },
  /* ---------- Import students… (734) */
  async bkStudents() {
    App.tmp.bks = { step: 'pick', busy: true }; Views.setup.bkStuPickModal();
    try { const r = await Api.importFiles(); App.tmp.bks = { step: 'pick', files: r.files, more: r.more, folder: r.folder }; }
    catch (e) { App.tmp.bks = { step: 'pick', error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }
    if ($('#overlay') && App.tmp.bks) Views.setup.bkStuPickModal();
  },
  bkStuOpen(el) { Act._bkStuRead(el.dataset.id === 'sample' ? { sample: true } : { id: el.dataset.id }, el.dataset.name, el); },
  bkStuLink(el) { const url = IMPW.link(); if (url) Act._bkStuRead({ url }, url, el); },
  bkStuTab(el) { const st = App.tmp.bks; if (st && st.src) Act._bkStuRead(Object.assign({}, st.src, { tab: el.dataset.tab }), st.name, el); },
  async _bkStuRead(p, label, el) {
    if (el) el.disabled = true;
    try {
      const r = await Api.rosterRead(p), M = App.M;
      if (r.needTab) { App.tmp.bks = Object.assign({}, App.tmp.bks, { step: 'tab', src: p, name: r.name, tabs: r.tabs || [] }); Views.setup.bkStuPickModal(); return; }  // 2.78.0 (R-98, 2019)
      const plan = C.studentImportPlan(Store.work, r.rows, { season: M.season, now: App.now(), schools: (M.db.Lists || []).map(l => l.Schools).filter(Boolean), newKey: (t, used) => H.newKey(t, used) });
      const pick = {}; plan.items.forEach(i => { if (i.kind === 'add' || i.kind === 'change') pick[i.id] = true; });
      App.tmp.bks = { step: 'check', name: (r.name || label) + (r.tab ? ' › ' + r.tab : ''), fileId: IMPW.fileId(r, p), link: !!r.link, plan, pick, dropped: r.dropped || 0 };
      Views.setup.bkStuCheckModal();
    } catch (e) { if (el) el.disabled = false; UI.toast(e.message || String(e), 'err', 9000); }
  },
  bkStuBack() { Act.bkStudents(); },
  bkStuPick(el) { const st = App.tmp.bks; if (!st) return; st.pick[el.dataset.id] = el.checked; Views.setup.bkStuCheckModal('[data-bk-stu="' + cssv(el.dataset.id) + '"]'); },
  bkStuGo() {
    const st = App.tmp.bks; if (!st || !st.plan) return;
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to import.', 'err'); return; }
    const items = st.plan.items.filter(i => (i.kind === 'add' || i.kind === 'change') && st.pick[i.id]);
    if (!items.length) { UI.toast('Tick at least one student.', 'err'); return; }
    const g = 'Imported students from ' + st.name;
    const nAdd = items.filter(i => i.kind === 'add').length, n = Store.commit(g, tx => { items.forEach(i => tx.put('Students', i.after)); IMPW.record(tx, { kind: 'Students', id: st.fileId || 'link', name: st.name, added: nAdd, updated: items.length - nAdd }); });  // 2.78.0 (R-98, 2018)
    items.forEach(i => { const cur = Store.get('Students', i.key); Store.groups.set('Students\u0001' + i.key, { label: g, after: cur ? clone(cur) : null }); });
    App.tmp.bks = null; UI.closeModal(); UI.render();
    const a = items.filter(i => i.kind === 'add').length, c = items.length - a;
    if (n) IMPW.saved([a ? plural(a, 'student') + ' added' : '', c ? plural(c, 'student') + ' updated' : ''].filter(Boolean).join(', '), { file: { kind: 'Students', id: st.fileId, link: st.link } });  // R-141: the file to Done  // 2.89.0 (R-118 slice 6, 2298): saved at once
  }
});

Object.assign(Views.setup, {
  bkPickModal() {
    const st = App.tmp.bki || {};
    UI.modal(IMPW.head('Import settings') + '<div class="modal-b stack">' +
      IMPW.pick({ kind: 'Settings', files: (st.files || []).map(f => Object.assign({ kind: 'json' }, f)), folder: st.folder, more: st.more, act: 'bkImportOpen', linkAct: 'bkImportLink', busy: st.busy, busyText: 'Looking in PiRaiders Backups…', error: st.error,
        empty: 'No settings files in PiRaiders Backups yet. Export settings… makes one.', linkHint: 'to a .json settings file in Drive, or to another PiRaiders workbook (it is only read)',
        note: 'Your files in <b>PiRaiders Backups</b>, newest first. Opening one shows what would change; nothing changes until you press the button at the bottom.' }) + '</div>' + IMPW.foot({}), { wide: true });
  },
  /** The check screen (728): one row per part, with what changes inside it and what could be removed (unticked, 729). */
  bkCheckModal(focus) {
    const st = App.tmp.bki; if (!st || !st.plan) return;
    const plan = st.plan, picks = st.picks, ro = App.readOnly();
    const on = p => !!picks.parts[p.id];
    const rows = plan.parts.map(p => {
      const has = p.add || p.change, rm = p.items.filter(i => i.kind === 'remove'), rmOn = rm.filter(i => picks.remove[i.id] && !i.blocked).length, any = has || rm.length;
      const text = p.id === 'local' ? (has ? 'this browser only' : 'nothing new') : C.settingsPartText(p, on(p) ? rmOn : 0);
      const open = st.open[p.id], list = p.items.filter(i => i.kind !== 'remove');
      return '<div class="bk-part' + (any ? '' : ' bk-none') + '" data-bk-row="' + esc(p.id) + '">' +
        '<div class="row bk-part-h"><label class="check" style="margin:0"><input type="checkbox" data-change="bkPart" data-id="' + esc(p.id) + '" data-bk-part="' + esc(p.id) + '"' + (on(p) ? ' checked' : '') + (any ? '' : ' disabled') + '><b>' + esc(p.name) + '</b></label><span class="grow"></span>' +
        (list.length ? '<button class="linkish" data-act="bkOpenPart" data-id="' + esc(p.id) + '" data-bk-open="' + esc(p.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' + esc(text) + ' ' + (open ? '▾' : '▸') + '</button>' : '<span class="muted">' + esc(text) + '</span>') + '</div>' +
        (open && list.length ? '<ul class="bk-items">' + list.map(i => '<li>' + esc(i.label) + '</li>').join('') + '</ul>' : '') +
        (rm.length ? '<div class="bk-rm"><div class="muted" style="font-size:13px">Also remove ' + plural(rm.length, 'thing') + ' not in the file:</div>' + rm.map(i => '<label class="check"><input type="checkbox" data-change="bkRemove" data-id="' + esc(i.id) + '" data-part="' + esc(p.id) + '" data-bk-rm="' + esc(i.id) + '"' + (picks.remove[i.id] && !i.blocked ? ' checked' : '') + (i.blocked ? ' disabled' : '') + '>' + esc(i.label) + (i.blocked ? ' <span class="hint">kept: ' + esc(i.blocked) + '</span>' : '') + '</label>').join('') + '</div>' : '') +
        '</div>';
    }).join('');
    const nParts = plan.parts.filter(p => on(p) && (p.add || p.change || p.items.some(i => i.kind === 'remove' && picks.remove[i.id] && !i.blocked))).length, busy = !!st.busy;
    // Bug-check: settings that change who gets an email are named up front.
    const mail = plan.parts.filter(on).reduce((a, p) => a.concat(p.items.filter(i => i.table === 'Settings' && C.SET_MAIL_KEYS.indexOf(i.key) >= 0 && (i.kind !== 'remove' || picks.remove[i.id]))), []);
    UI.modal(IMPW.head('Import settings', { busy }) + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">From <b>' + esc(st.name) + '</b>' + (plan.app ? ' · made by ' + esc(plan.app) : '') + (plan.made ? ' · ' + esc(C.fmtDate(plan.made.slice(0, 10))) : '') + (st.workbook ? ' · read from that workbook' : plan.sameBook ? ' · a backup of this workbook' : plan.otherBook ? ' · from another workbook' : '') + '.' +
        (plan.forOther ? ' It was made for someone else, so their own details and staff contacts aren’t in it: yours stay.' : '') + '</p>' +
      (mail.length ? '<div class="note warn" data-bk-mail>' + icon('warn') + ' This changes who gets emails: ' + esc(mail.map(i => i.label).join('; ')) + '</div>' : '') +
      '<div class="bk-parts"' + (busy ? ' aria-busy="true" style="opacity:.6;pointer-events:none"' : '') + '>' + rows + '</div>' +
      '<p class="muted" style="margin:0;font-size:13px">A backup of your settings is saved first. This computer’s view settings change at once. Each workbook keeps its own forms, sign-up sheet, folders and school year.</p>' + IMPW.land(false) + '</div>' +
      IMPW.foot({ back: 'bkBack', busy, why: ro ? 'This school year is closed.' : 'Nothing to import: tick a part with changes.', go: { act: 'bkImportGo', fid: 'bk-import-go', label: busy ? 'Saving a backup first…' : 'Import ' + plural(nParts, 'part'), disabled: !(nParts && !ro) } }), { wide: true, sticky: true });
    if (focus) { const f = $('#overlay ' + focus); if (f) f.focus(); }
  },
  bkStuPickModal() {
    const st = App.tmp.bks || {};
    if (st.step === 'tab') { UI.modal(IMPW.head('Import students') + '<div class="modal-b stack">' + IMPW.tabs({ name: st.name, tabs: st.tabs, act: 'bkStuTab' }) + '</div>' + IMPW.foot({ back: 'bkStuBack' }), { wide: true }); return; }
    const files = (Api.demo ? [{ id: 'sample', name: 'District roster (sample)', sample: true }] : []).concat(st.files || []);
    UI.modal(IMPW.head('Import students') + '<div class="modal-b stack">' +
      IMPW.pick({ kind: 'Students', files, folder: st.folder, more: st.more, act: 'bkStuOpen', linkAct: 'bkStuLink', busy: st.busy, error: st.error, filter: f => f.sample || f.kind === 'csv' || f.kind === 'sheet' || f.kind === 'excel',
        empty: 'No files in PiRaiders Imports. Drop a roster (CSV, Google Sheet or Excel) there, or paste a link below.',
        note: 'A roster with a header row: names (or one Name column), school or campus, graduation year or grade, and school emails. Phones, IDs and personal or parent emails in it are ignored. Nothing changes until you press the button at the bottom.' }) + '</div>' + IMPW.foot({}), { wide: true });
  },
  bkStuCheckModal(focus) {
    const st = App.tmp.bks; if (!st || !st.plan) return;
    const it = st.plan.items, group = (kind, title) => { const l = it.filter(i => i.kind === kind); if (!l.length) return '';
      return '<div class="bk-part"><div class="bk-part-h"><b>' + esc(title) + '</b> <span class="muted">' + l.length + '</span></div>' + (kind === 'add' || kind === 'change' ?
        l.map(i => '<label class="check"><input type="checkbox" data-change="bkStuPick" data-id="' + esc(i.id) + '" data-bk-stu="' + esc(i.id) + '"' + (st.pick[i.id] ? ' checked' : '') + '>' + esc(i.label) + '</label>').join('') :
        '<ul class="bk-items">' + l.map(i => '<li>' + esc(i.label || i.name) + '</li>').join('') + '</ul>') + '</div>'; };
    const on = it.filter(i => (i.kind === 'add' || i.kind === 'change') && st.pick[i.id]), n = on.length, nAdd = on.filter(i => i.kind === 'add').length;
    UI.modal(IMPW.head('Import students') + '<div class="modal-b stack">' + IMPW.counts({ add: nAdd, update: n - nAdd, left: it.filter(i => i.kind === 'unsure').length }) +  // 2.89.0 bug-check (2302)
      '<p class="muted" style="margin:0">From <b>' + esc(st.name) + '</b>. Matched by school email, then by name and graduation year. Nobody is removed.' + (st.dropped ? ' ' + plural(st.dropped, 'email') + ' that didn’t look like a school email ' + (st.dropped === 1 ? 'was' : 'were') + ' left out.' : '') + '</p>' +
      '<div class="bk-parts">' + group('add', 'New students') + group('change', 'Changes') + group('unsure', 'Not sure (left as they are)') + (st.plan.same ? '<p class="muted" style="margin:0">' + plural(st.plan.same, 'student') + ' already match.</p>' : '') + '</div>' + IMPW.land(false) + '</div>' +
      IMPW.foot({ back: 'bkStuBack', why: App.readOnly() ? 'This school year is closed.' : 'Nothing to add: tick a student, or everyone already matches.', go: { act: 'bkStuGo', fid: 'bk-stu-go', label: C.importGoLabel(nAdd, n - nAdd), disabled: !(n && !App.readOnly()) } }), { wide: true, sticky: true });
    if (focus) { const f = $('#overlay ' + focus); if (f) f.focus(); }
  }
});

/* ---------------- Import data… (2.29.0, R-15 Past years' data, decisions 865–897)
 * A Google Sheet laid out like Export data. The server plans and imports on the whole Sheet (this page holds one school year), so the
 * import saves at once; Undo import takes the last one back (897). The page only ever gets counts and the left-out list. */
Object.assign(Act, {
  async bkDImport() {
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to import.', 'err'); return; }
    if (Store.pending.size) { UI.toast('Save first, so the import starts from the Sheet.', 'err'); return; }
    App.tmp.bkd = { step: 'pick', busy: true }; Views.setup.bkDPickModal();
    try { const r = await Api.importFiles(); App.tmp.bkd = { step: 'pick', files: (r.files || []).filter(f => f.kind === 'sheet' || f.kind === 'excel' || f.sample), more: r.more, folder: r.folder }; }
    catch (e) { App.tmp.bkd = { step: 'pick', error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }
    if ($('#overlay') && App.tmp.bkd) Views.setup.bkDPickModal();
  },
  bkDOpen(el) { Act._bkDRead(el.dataset.id === 'sample' ? { sample: true } : { id: el.dataset.id }, el.dataset.name, el); },
  bkDLink(el) { const url = IMPW.link(); if (url) Act._bkDRead({ url }, url, el); },
  async _bkDRead(src, label, el) {
    if (el) el.disabled = true;
    try {
      const plan = await Api.dataPlan(src), picks = {};
      plan.parts.forEach(p => { if (p.add || p.fill) picks[p.id] = true; });
      App.tmp.bkd = { step: 'check', src, name: plan.name || label, plan, picks, open: {} };
      Views.setup.bkDCheckModal();
    } catch (e) { if (el) el.disabled = false; UI.toast(e.message || String(e), 'err', 9000); }
  },
  bkDBack() { if (App.tmp.bkd && App.tmp.bkd.busy) return; Act.bkDImport(); },
  bkDPart(el) { const st = App.tmp.bkd; if (!st || st.busy) return; st.picks[el.dataset.id] = el.checked; Views.setup.bkDCheckModal('[data-bkd-part="' + cssv(el.dataset.id) + '"]'); },
  bkDYear(el) { const st = App.tmp.bkd; if (!st || st.busy) return; st.plan.parts.filter(p => p.year === el.dataset.year && (p.add || p.fill)).forEach(p => { st.picks[p.id] = el.checked; }); Views.setup.bkDCheckModal('[data-bkd-year="' + cssv(el.dataset.year) + '"]'); },
  bkDOpenLeft() { const st = App.tmp.bkd; if (!st) return; st.open.left = !st.open.left; Views.setup.bkDCheckModal('[data-bkd-left]'); },
  async bkDGo() {
    const st = App.tmp.bkd; if (!st || !st.plan || st.busy) return;
    const parts = Object.keys(st.picks).filter(k => st.picks[k]);
    if (!parts.length) { UI.toast('Tick at least one part to import.', 'err'); return; }
    st.busy = true; Views.setup.bkDCheckModal();  // 2.89.0 bug-check: busy before the save, so a second click can't import twice
    const saved = await IMPW.saveFirst();  // 2.89.0 (R-118 slice 6, 2300): your unsaved edits are saved first, instead of a refusal
    if (App.tmp.bkd !== st) return;  // closed while it saved: nothing is imported
    if (!saved) { st.busy = false; Views.setup.bkDCheckModal(); return; }
    try {
      const r = await Api.dataImport(Object.assign({}, st.src, { parts, year: App.viewYear }));
      App.tmp.bkd = null; UI.closeModal(); App.accept(r); App.tmp.bk = Object.assign({}, App.tmp.bk, { predict: null }); UI.render();
      UI.toast(r.message, '', 12000, C.lastDataImport(App.M.settings) ? { label: 'Undo import…', run: () => Act.bkDUndo() } : null);  // 2.89.0 (2300): Undo import on its message too
    } catch (e) { st.busy = false; Views.setup.bkDCheckModal(); UI.toast('Couldn’t import: ' + (e.message || e), 'err', 10000); }
  },
  async bkDUndo() {
    const last = C.lastDataImport(App.M.settings); if (!last) return;
    if (!await IMPW.saveFirst()) return;  // 2.89.0 (2300)
    const n = Object.keys(last.added).reduce((t, k) => t + C.keyExpand(last.added[k]).length, 0);
    if (!await UI.confirm('Undo the import?', 'This removes what the import from ' + (last.file || 'that file') + ' (' + C.fmtDate(String(last.at).slice(0, 10)) + ') added: ' + plural(n, 'row') + ', with the answers and scores that hang off them, and blanks the fields it filled if they still hold what it wrote.', 'Undo import', 'danger')) return;
    try { const r = await Api.dataUndo({ year: App.viewYear }); App.accept(r); UI.render(); UI.toast(r.message, '', 9000); }
    catch (e) { UI.toast('Couldn’t undo: ' + (e.message || e), 'err', 9000); }
  },
  /* ---------- Scan footage folders (893–895) */
  bkFScan() {
    App.tmp.bkf = { step: 'link' }; Views.setup.bkFModal();
  },
  async bkFGo(el) {
    const url = (($('#bkFLink') || {}).value || '').trim() || (App.tmp.bkf || {}).url || '';
    if (!url) { UI.toast('Paste the folder’s link first.', 'err'); return; }
    if (el) el.disabled = true;
    const st = App.tmp.bkf = { step: 'scan', url, busy: true, folders: 0 }; Views.setup.bkFModal();
    try {
      let r = await Api.footageScan({ url });
      for (let i = 0; r.more && i < 40 && App.tmp.bkf === st; i++) { st.folders = r.folders; st.root = r.root; Views.setup.bkFModal(); r = await Api.footageScan({ url, more: true }); }
      if (App.tmp.bkf !== st) return;
      Object.assign(st, { step: 'done', busy: false, res: r }); Views.setup.bkFModal();
    } catch (e) { if (App.tmp.bkf !== st) return; st.busy = false; st.step = 'link'; Views.setup.bkFModal(); UI.toast(e.message || String(e), 'err', 9000); }  // stopped: stay closed
  },
  /** 2.29.0 QA: Stop a scan (nothing was saved; the next scan starts over). */
  bkFStop() { App.tmp.bkf = null; UI.closeModal(); UI.toast('Scan stopped. Nothing was saved.'); },
  async bkFSave(el) {
    const st = App.tmp.bkf; if (!st || !st.res) return;
    if (Store.pending.size) { UI.toast('Save first.', 'err'); return; }
    el.disabled = true;
    try { const r = await Api.footageSave({ url: st.url, year: App.viewYear }); App.tmp.bkf = null; UI.closeModal(); App.accept(r); UI.render(); UI.toast(r.message, '', 9000); }
    catch (e) { el.disabled = false; UI.toast(e.message || String(e), 'err', 9000); }
  }
});

Object.assign(Views.setup, {
  /** The Data panel's Import data line (and Undo import when there is one). */
  bkDataImportRow() {
    const last = C.lastDataImport((App.M || {}).settings), ro = App.readOnly();
    return '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">' +
      '<button class="btn" data-act="bkDImport" data-fid="bk-dimport" data-find="Import data" data-find-hint="Bring in a Sheet laid out like Export data: past years’ crews, attendance, applicants, independent filming"' + (ro ? ' disabled title="Switch to the active school year to import"' : '') + '>' + icon('refresh', 'ico-sm') + 'Import data…</button>' +
      '</div>' +
      (last ? '<div class="note" style="margin-top:12px" data-bk-last>Last import: <b>' + esc(last.file || 'a data file') + '</b>, ' + esc(C.fmtDate(String(last.at).slice(0, 10))) + '. <button class="linkish" data-act="bkDUndo" data-fid="bk-dundo"' + (ro ? ' disabled' : '') + '>Undo import</button></div>' : '');
  },
  bkDPickModal() {
    const st = App.tmp.bkd || {};
    const files = (Api.demo && window.DEMO_OLD_FILE ? [{ id: 'sample', name: 'PiRaiders old data (sample)', sample: true }] : []).concat(st.files || []);  // 2.29.0 QA: only when the preview has one
    UI.modal(IMPW.head('Import data') + '<div class="modal-b stack">' +
      IMPW.pick({ kind: 'Data', files, folder: st.folder, more: st.more, act: 'bkDOpen', linkAct: 'bkDLink', busy: st.busy, error: st.error, filter: f => f.sample || f.kind === 'sheet' || f.kind === 'excel',
        empty: 'No Google Sheets or Excel files in PiRaiders Imports. Put the file there, or paste a link below.', linkHint: 'to a Google Sheet or an Excel file in Drive (Share › Copy link)',
        note: 'A Google Sheet or Excel file laid out like Export data: one tab per table (Students, Events, Shifts…), headers in row 1. It can hold past school years. Phones, personal emails and IDs in it are never read. Opening one shows what would come in; nothing changes until you press the button at the bottom.' }) + '</div>' + IMPW.foot({}), { wide: true });
  },
  /** The check screen: a block per school year (Every year first), a tick per table, and what is left out and why. */
  bkDCheckModal(focus) {
    const st = App.tmp.bkd; if (!st || !st.plan) return;
    const plan = st.plan, busy = !!st.busy, years = [''].concat(plan.years.filter(y => y)).filter((y, i, a) => a.indexOf(y) === i);
    const block = y => {
      const ps = plan.parts.filter(p => p.year === y); if (!ps.length) return '';
      const can = ps.filter(p => p.add || p.fill), all = can.length && can.every(p => st.picks[p.id]);
      return '<div class="bk-part" data-bkd-block="' + esc(y || 'all') + '"><div class="row bk-part-h"><label class="check" style="margin:0"><input type="checkbox" data-change="bkDYear" data-year="' + esc(y) + '" data-bkd-year="' + esc(y) + '"' + (all ? ' checked' : '') + (can.length ? '' : ' disabled') + '><b>' + esc(y || 'Every year') + '</b></label></div>' +
        ps.map(p => '<label class="check" style="margin-left:24px"><input type="checkbox" data-change="bkDPart" data-id="' + esc(p.id) + '" data-bkd-part="' + esc(p.id) + '"' + (st.picks[p.id] ? ' checked' : '') + (p.add || p.fill ? '' : ' disabled') + '>' +
          esc((C.DATA_NOUN[p.table] || [p.table, p.table])[1].replace(/^./, c => c.toUpperCase())) + ' <span class="hint">' + esc(p.text) + '</span></label>').join('') + '</div>';
    };
    const why = {}; plan.unsure.forEach(u => { const k = u.table + ': ' + u.why; (why[k] = why[k] || []).push(u); });
    const left = plan.unsure.length ? '<div class="bk-part"><button class="linkish" data-act="bkDOpenLeft" data-bkd-left aria-expanded="' + (st.open.left ? 'true' : 'false') + '"><b>Left out: ' + plural(plan.unsure.length + plan.unsureMore, 'row') + '</b> ' + (st.open.left ? '▾' : '▸') + '</button>' +
      (st.open.left ? '<ul class="bk-items">' + Object.keys(why).map(k => '<li>' + esc(why[k].length + ' × ' + k) + (why[k][0].label ? ' <span class="hint">(' + esc(why[k].slice(0, 3).map(u => u.label).join('; ')) + (why[k].length > 3 ? '…' : '') + ')</span>' : '') + '</li>').join('') + '</ul>' : '') + '</div>' : '';
    const dropped = Object.keys(plan.dropped || {}).length ? '<p class="muted" style="margin:0;font-size:13px">Not read: ' + esc(Object.keys(plan.dropped).map(t => t + ' › ' + plan.dropped[t].join(', ')).join('; ')) + '.</p>' : '';
    const n = plan.parts.filter(p => st.picks[p.id] && (p.add || p.fill)).length;
    UI.modal(IMPW.head('Import data', { busy }) + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">From <b>' + esc(st.name) + '</b>. Each row is matched to what your Sheet already has (students by school email, then name and class; events by date, type, school and opponent). A match only fills blank fields; nothing is deleted.' +
        (plan.kind ? '' : '') + '</p>' +
      '<div class="bk-parts"' + (busy ? ' aria-busy="true" style="opacity:.6;pointer-events:none"' : '') + '>' + years.map(block).join('') + left + '</div>' + dropped +
      '<p class="muted" style="margin:0;font-size:13px">Closed school years are included. <b>Undo import</b> is in Settings › General › Backup and move.</p>' + IMPW.land(true) + '</div>' +
      IMPW.foot({ back: 'bkDBack', busy, go: { act: 'bkDGo', fid: 'bk-dimport-go', label: busy ? 'Importing…' : 'Import ' + plural(n, 'part'), disabled: !n } }), { wide: true, sticky: true });
    if (focus) { const f = $('#overlay ' + focus); if (f) f.focus(); }
  },
  bkFModal() {
    const st = App.tmp.bkf || {}, r = st.res;
    const body = st.step === 'scan' ? BK.wait('Counting files' + (st.root ? ' in ' + st.root : '') + (st.folders ? ' (' + plural(st.folders, 'folder') + ' so far)' : '') + '… This can take a few minutes.') :
      st.step === 'done' && r ? '<div class="note ok" data-bkf-result>' + esc(r.root) + ': ' + plural(r.folders, 'folder') + ' scanned. ' + plural(r.matched, 'old game') + ' with footage' + (r.zeros ? ', ' + plural(r.zeros, 'game') + ' with a sign-up and no folder found' : '') + (r.years && r.years.length ? ' (' + esc(r.years.join(', ')) + ')' : '') + '.' + (r.skipped ? ' ' + plural(r.skipped, 'folder') + ' couldn’t be opened and ' + (r.skipped > 1 ? 'were' : 'was') + ' skipped.' : '') + '</div>' +
        (r.unmatched.length ? '<details class="bk-part"><summary>' + plural(r.unmatched.length + (r.unmatchedMore || 0), 'folder') + ' with files that match no old game</summary><ul class="bk-items">' + r.unmatched.map(n => '<li>' + esc(n) + '</li>').join('') + (r.unmatchedMore ? '<li>…</li>' : '') + '</ul></details>' : '') :
      '<label class="field">Drop-off folder link <span class="hint">Share › Copy link in Drive</span><input class="inp" id="bkFLink" placeholder="https://drive.google.com/drive/folders/…" value="' + esc(st.url || '') + '"></label>';
    UI.modal(BK.head('Scan footage folders', st.busy) + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">Counts the files in an old drop-off folder for the old independent games (Imported from old data), matched by folder name. It never opens, moves or renames a file, and the folder doesn’t become the app’s footage folder.</p>' + body + '</div>' +
      '<div class="modal-f">' + (st.busy ? '<button class="btn" data-act="bkFStop" data-fid="bk-fscan-stop">Stop</button>' : '<button class="btn" data-act="closeModal">' + (st.step === 'done' ? 'Close' : 'Cancel') + '</button>') +
      (st.step === 'done' ? '<button class="btn primary" data-act="bkFSave" data-fid="bk-fscan-save"' + (r && (r.matched || r.zeros) ? '' : ' disabled') + '>Save counts</button>' : '<button class="btn primary" data-act="bkFGo" data-fid="bk-fscan-go"' + (st.busy ? ' disabled' : '') + '>Scan</button>') + '</div>', { sticky: !!st.busy });
    if (st.step === 'link' || !st.step) { const f = $('#bkFLink'); if (f) f.focus(); }  // 2.29.0 QA
  }
});

/* ---------- 2.30.0 (R-36): Setup › Students › Merge or delete… (one student, every school year; runs on the server). */
Object.assign(Act, {
  stuMerge(el) {
    if (App.readOnly()) { UI.toast('This school year is closed: switch to this year to merge or delete a student.', 'err'); return; }
    if (Store.pending.size) { UI.toast('Save first, so the change starts from the Sheet.', 'err'); return; }
    App.tmp.stm = { from: el.dataset.key, mode: 'merge', to: '', plan: null }; Views.setup.stuMergeModal();
  },
  stuMergeMode(el) { const st = App.tmp.stm; if (!st) return; st.mode = el.dataset.v; st.plan = null; Views.setup.stuMergeModal(); },
  stuMergeTo(el) { const st = App.tmp.stm; if (!st) return; st.to = el.value; st.plan = null; Views.setup.stuMergeModal(); },
  async stuMergeCheck() {
    const st = App.tmp.stm; if (!st || st.busy) return;
    if (st.mode === 'merge' && !st.to) { UI.toast('Pick the student to merge into.', 'err'); return; }
    st.busy = true; Views.setup.stuMergeModal();
    try { st.plan = await Api.studentPlan({ from: st.from, to: st.to, del: st.mode === 'delete' }); }
    catch (e) { UI.toast(e.message || String(e), 'err', 9000); }
    st.busy = false; if (App.tmp.stm === st) Views.setup.stuMergeModal();
  },
  async stuMergeGo() {
    const st = App.tmp.stm; if (!st || !st.plan || st.busy) return;
    if (Store.pending.size) { UI.toast('Save first.', 'err'); return; }
    st.busy = true; Views.setup.stuMergeModal();
    try {
      const r = await Api.studentChange({ from: st.from, to: st.to, del: st.mode === 'delete', year: App.viewYear });
      App.tmp.stm = null; UI.closeModal(); App.accept(r); App.tmp.bk = Object.assign({}, App.tmp.bk, { predict: null }); UI.render();
      UI.toast(r.message + (r.warning ? ' ' + r.warning : ''), '', 12000);
    } catch (e) { st.busy = false; Views.setup.stuMergeModal(); UI.toast('Couldn’t change it: ' + (e.message || e), 'err', 10000); }
  },
  async stuUndo() {
    const last = C.lastStudentChange(App.M.settings); if (!last) return;
    if (Store.pending.size) { UI.toast('Save first.', 'err'); return; }
    const what = last.kind === 'merge' ? 'the merge of ' + last.from + ' into ' + last.to : 'the delete of ' + last.from;
    if (!await UI.confirm('Undo ' + what + '?', last.from + ' comes back with every row they had. Anything ' + (last.kind === 'merge' ? last.to + ' got from them goes back to them; blanks filled on ' + last.to + ' are cleared if they still hold what was copied.' : 'about them comes back.'), 'Undo', 'danger')) return;
    try { const r = await Api.studentUndo({ year: App.viewYear }); App.accept(r); UI.render(); UI.toast(r.message, '', 9000); }
    catch (e) { UI.toast('Couldn’t undo: ' + (e.message || e), 'err', 9000); }
  }
});
Object.assign(Views.setup, {
  /** The Last change line above Setup › Students' table (Undo). */
  stuLastNote() {
    const last = C.lastStudentChange(App.M.settings); if (!last) return '';
    return '<div class="note" style="margin-bottom:12px" data-stu-last>Last change: ' + (last.kind === 'merge' ? 'merged <b>' + esc(last.from) + '</b> into <b>' + esc(last.to) + '</b>' : 'deleted <b>' + esc(last.from) + '</b>') + ', ' + esc(C.fmtDate(String(last.at).slice(0, 10))) +
      '. <button class="linkish" data-act="stuUndo" data-fid="stu-undo"' + (App.readOnly() ? ' disabled' : '') + '>Undo</button></div>';
  },
  stuMergeModal() {
    const st = App.tmp.stm || {}, M = App.M, me = (M.db.Students || []).find(s => s['Student Key'] === st.from) || {}, busy = !!st.busy, p = st.plan;
    const label = s => (s['Scheduling Name'] || '') + ' (' + [s.Status || 'Active', s['Graduation Year'] ? 'class of ' + s['Graduation Year'] : ''].filter(Boolean).join(', ') + ')';
    const others = (M.db.Students || []).filter(s => s['Student Key'] !== st.from).sort((a, b) => (((a.Status || 'Active') === 'Active' ? 0 : 1) - ((b.Status || 'Active') === 'Active' ? 0 : 1)) || String(a['Scheduling Name']).localeCompare(b['Scheduling Name']));
    const radio = (v, t, hint) => '<label class="check"><input type="radio" name="stmMode" data-change="stuMergeMode" data-v="' + esc(v) + '"' + (st.mode === v ? ' checked' : '') + (busy ? ' disabled' : '') + '>' + t + ' <span class="hint">' + hint + '</span></label>';
    const name = me['Scheduling Name'] || 'this student';
    UI.modal(BK.head('Merge or delete ' + name, busy) + '<div class="modal-b stack">' +
      '<p class="muted" style="margin:0">' + esc(label(me)) + '. This changes every school year at once and saves right away; <b>Undo</b> in People › Roster takes it back.</p>' +
      radio('merge', 'Merge into another student', 'for a duplicate: their crews, attendance, answers, sign-ups and applications move over') +
      (st.mode === 'merge' ? '<label class="field">Merge into<select class="sel" id="stmTo" data-change="stuMergeTo" data-fid="stm-to"' + (busy ? ' disabled' : '') + '><option value="">Pick a student…</option>' + others.map(s => opt(s['Student Key'], label(s), st.to)).join('') + '</select></label>' : '') +
      radio('delete', 'Delete permanently', 'for a student who should never have been added: they and every row about them go') +
      (p ? '<div class="note ' + (p.kind === 'delete' ? 'warn' : 'ok') + '" data-stm-plan>' + esc(p.text) + '</div>' : '') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal"' + (busy ? ' disabled' : '') + '>Cancel</button><span class="grow"></span>' +
      (p ? '<button class="btn ' + (p.kind === 'delete' ? 'danger' : 'primary') + '" data-act="stuMergeGo" data-fid="stm-go"' + BUSY.attr(busy) + '>' + (busy ? 'Working…' : p.kind === 'delete' ? 'Delete ' + esc(name) + ' permanently' : 'Merge into ' + esc(p.to)) + '</button>'
        : '<button class="btn primary" data-act="stuMergeCheck" data-fid="stm-check"' + (busy || (st.mode === 'merge' && !st.to) ? ' disabled' : '') + '>' + (busy ? 'Checking…' : 'Check what changes') + '</button>') + '</div>', { sticky: busy });
  }
});
