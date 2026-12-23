/* 2.81.0 (1961): Ad slot template. */
/* 2.78.0 (R-98, your Keep on 2015–2026): Import sponsors… (was Add sponsors from a file…) in the one import window (IMPW); the Usual ad slots note says your 2026 football games (no AV sheets). */
/* 2.73.0 (R-92, 1948): Usual ad slots and Video names moved to Crews › Setup › Events › Run of show (still drawn by SPON.usual and SPON.videoNames). */
/* 2.69.0 (R-99, your Change on 1840): Video names under Usual ad slots (videoNames, vnAdd, vnWords, vnKind, vnDel). */
/* 2.65.0 (R-87 part 2): Usual ad slots under the sponsor list (usual, usSlot, usReset). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* PiRaiders Scheduler 2.46.1 — Add sponsors from a file… shows each new sponsor's Plays on, When and Inactive (1373, 1374).
 * 2.46.0 — Sponsors and organizations (R-56, decisions 1328–1348 and the calls made while building).
 * Scheduler › Setup › Sponsors: the list (Active, Inactive or All; Sponsors or Organizations), a sponsor's page (details, contacts, preferences,
 * this year's ads with their checks, the games they play at, history), Copy ad from last year, Copy returning sponsors…, Add sponsors from a
 * file…, and making a sponsor Inactive. The rules are in core.js (sponsorList, sponsorFits, sponsorAdIndex, adChecks, adGameChoices, adOnGameRows,
 * adRow, sponsorRenameOps, sponsorUpcomingRows, sponsorCopyPlan, adCopiedRow, sponsorFilePlan/Ops). An ad is a Media file (R-35): the Files panel's
 * own actions (efMedia, efAdCopy, efRemove) work on it too. Every change is an ordinary unsaved change (Undo works); files go to Drive at once. */
const SPON = {
  idx() { return C.sponsorAdIndex(App.M); },
  past(sp) { return (App.boot && App.boot.sponsorPast && App.boot.sponsorPast[sp.key]) || []; },
  section() {
    const M = App.M, sp = App.ui.sponsorKey && M.sponsorByKey[App.ui.sponsorKey];
    return sp ? this.page(sp) : this.list();  // 2.73.0 (R-92, 1948): Usual ad slots and Video names moved to Settings › Crews › Events › Run of show
  },
  /** 2.65.0 (R-87 part 2, 1808, 1809, 1840): Usual ad slots: where a football game's ad plays when nothing else says. Settings › Usual Ad Slots. */
  usual() {
    const M = App.M, ro = App.readOnly(), U = C.usualSlots(M.settings), any = U.some(u => u.changed);
    const row = u => '<tr data-us="' + esc(u.id) + '"><td><b>' + esc(u.label) + '</b><div class="muted" style="font-size:13px">' + esc(u.tip) + '</div></td>' +
      // R-136 part 4 (decisions 3437–3450): plain text; a click opens the box (CELL.box, app-base.js)
      '<td>' + CELL.box('<input class="inp sm" value="' + esc(u.text) + '" data-change="usSlot" data-id="' + esc(u.id) + '" maxlength="200" placeholder="None" aria-label="' + esc(u.label + ': when it plays') + '">', { fid: 'us-' + u.id, label: 'When it plays, ' + u.label }) +
      (u.changed ? '<div class="muted" style="font-size:12px">From your 2026 games: ' + esc(u.def) + '</div>' : '') + '</td></tr>';
    return '<section class="panel" data-us-section data-find="Ad slot template" data-find-hint="Where a football game’s ads play (was Usual ad slots)"><div class="panel-h"><span class="lbl">Ad slot template</span><span class="muted" style="font-size:13px">Where a football game’s ad plays when its run of show and When say nothing</span></div>' +
      '<div class="panel-b stack" style="gap:8px">' + (ro ? '' : CELL.hint()) + '<div class="scroll-x"><table class="tbl us-tbl"><thead><tr><th>What</th><th>When it plays (more than one: put ; between)</th></tr></thead><tbody>' + U.map(row).join('') + '</tbody></table></div>' +
      (!ro && any ? '<div><button class="btn sm ghost" data-act="usReset" data-fid="us-reset">Reset to the 2026 slots</button></div>' : '') +
      '<div class="note" style="font-size:13px">From your 2026 football games (decision 1808). A file in its template slot prints in the run of show marked “(template slot)”. The run of show’s own rows or a When you type always win. A band, cheer or team video found only by the words in its name says “guessed from the file name”: teach the app its name in Video aliases, below. High’s 7:00 PSA plays only when you give it a When. Blank = no slot in the template.</div></div></section>';
  },
  /** 2.69.0 (R-99, your Change on 1840): Video names. A file whose name has these words is that video, no guessing (Settings › Video Names). */
  /** 2.108.0 (R-124 part 1, 2665): renamed Video aliases; "is" also lists the run of show rows (value "row:<name>"), so a file can be a row on every game. */
  videoNames() {
    const M = App.M, ro = App.readOnly(), list = C.videoNames(M.settings), rowNames = C.aliasRowNames(M), count = C.aliasCountsLine(M.settings[C.ALIAS_COUNT_PREFIX + (App.viewYear || M.year)]);  // R-108 part 1 (3022)
    const pick = x => {
      const cur = x.row ? 'row:' + x.row : x.kind;
      const opt = (v, l) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>';
      return '<optgroup label="Kinds">' + C.VIDEO_NAME_KINDS.map(([v, l]) => opt(v, l)).join('') + '</optgroup>' +
        (rowNames.length ? '<optgroup label="Run of show rows">' + rowNames.map(n => opt('row:' + n, n)).join('') + '</optgroup>' : '');
    };
    // R-136 part 4 (decisions 3437–3450): plain text; a click opens the box (CELL.box, app-base.js); the add row stays boxes
    const row = (x, i) => '<tr data-vn="' + esc(String(i)) + '"><td>' + CELL.box('<input class="inp sm" value="' + esc(x.words) + '" data-change="vnWords" data-i="' + esc(String(i)) + '" maxlength="60" aria-label="Words in the file name">', { fid: 'vn-words-' + i, label: 'Words in the file name, ' + x.words }) + '</td>' +
      '<td>' + CELL.box('<select class="sel sm" data-change="vnKind" data-i="' + esc(String(i)) + '" aria-label="' + esc('What ' + x.words + ' is') + '">' + pick(x) + '</select>', { fid: 'vn-kind-' + i, label: 'Is, ' + x.words }) + '</td>' +
      '<td>' + (ro ? '' : '<button class="linkish" data-act="vnDel" data-i="' + esc(String(i)) + '" aria-label="' + esc('Remove ' + x.words + ' from Video aliases') + '">Remove</button>') + '</td></tr>';
    return '<section class="panel" data-vn-section><div class="panel-h"><span class="lbl">Video aliases</span><span class="muted" style="font-size:13px">Videos and graphics. A file whose name has these words is that video, or plays on that row on every game</span></div>' +
      '<div class="panel-b stack" style="gap:8px">' + (count ? '<div class="muted" style="font-size:13px" data-fid="vn-count" title="How often the Likely pick in Where it plays… and Pick its file… was the one you saved. It decides next August whether Claude is worth adding.">' + esc(count) + '</div>' : '') + (list.length ? CELL.hint() + '<div class="scroll-x"><table class="tbl vn-tbl"><thead><tr><th>A file whose name has these words</th><th>is</th><th></th></tr></thead><tbody>' + list.map(row).join('') + '</tbody></table></div>' : '<div class="muted">None yet. Without one, a video whose name says band or walk-on, cheer, or team, hype or intro takes that template slot as a guess, and a run of show row plays only a file with its own name.</div>') +
      (ro ? '' : '<div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp sm" data-fid="vn-new" maxlength="60" placeholder="Words from a file name, like WEHS Football Hype" aria-label="Words in a file name"><select class="sel sm" data-fid="vn-new-kind" aria-label="What it is">' + pick({ kind: 'team' }) + '</select><button class="btn sm" data-act="vnAdd" data-fid="vn-add">Add</button></div>') +
      '<div class="note" style="font-size:13px">Every word must be in the name, in any order. A kind: the name with the most words wins; “Not one of these” stops a guess (a sponsor’s video with “team” in its name). A row: that game’s own file plays there (the oldest if two fit); a File you type on a game’s own row still wins. One file per row. The run of show and the Media checks say when a slot was only guessed.</div></div></section>';
  },
  /** The list (1328): one row per sponsor. */
  list() {
    const M = App.M, ro = App.readOnly(), idx = this.idx(), f = ['inactive', 'all'].indexOf(App.ui.spFilter) >= 0 ? App.ui.spFilter : 'active', kind = ['Sponsor', 'Organization'].indexOf(App.ui.spKind) >= 0 ? App.ui.spKind : '';
    const all = M.sponsors || [], nAct = all.filter(s => s.active).length;
    const list = all.filter(s => (f === 'all' || (f === 'inactive' ? !s.active : s.active)) && (!kind || s.kind === kind));
    const seg = (key, cur, opts) => '<span class="seg" role="group" aria-label="Show">' + opts.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-act="' + esc(key) + '" data-v="' + esc(v) + '" aria-pressed="' + (cur === v) + '">' + esc(l) + '</button>').join('') + '</span>';
    const returning = this.returning(idx);
    const btns = ro ? '' : (nAct ? '<button class="btn sm" data-act="spWiz" data-fid="sp-add-any" title="A video, picture or PDF in Drive, or a web page: the app reads it, works out whose it is and asks where it goes, one question at a time">' + icon('drive', 'ico-sm') + 'Add media…</button>' : '') + '<button class="btn sm" data-act="spNew" data-fid="sp-new">' + icon('plus', 'ico-sm') + 'New sponsor</button>' +
      '<button class="btn sm" data-act="spFile" data-fid="sp-file" data-find="Import sponsors" data-find-hint="Add sponsors from a file" title="A CSV, Google Sheet or Excel file with a Name column (and Kind, School, Contact, Email, Work Phone, Notes), from PiRaiders Imports or a link">Import sponsors…</button>' +
      '<button class="btn sm" data-act="spSheet" data-fid="sp-sheet" data-find="Shared sheet" data-find-hint="A Google Sheet for whoever organizes the sponsors" title="A Google Sheet you share with whoever organizes the sponsors. It and the app keep each other up to date">Shared sheet…</button>' +
      (returning.length ? '<button class="btn sm" data-act="spReturning" data-fid="sp-returning" title="Copy last year’s ads for the active sponsors that have none this year">Copy returning sponsors… (' + returning.length + ')</button>' : '');
    const card = sp => {
      const ads = idx[sp.key] || [], ready = ads.filter(a => a.ready).length, miss = [];
      ads.forEach(a => a.missing.forEach(m => { if (miss.indexOf(m) < 0) miss.push(m); }));
      const adsTxt = ads.length ? ads.map(a => (a.playsAs || 'Media').toLowerCase() + (a.len ? ' ' + a.len : '')).join(', ') : (this.past(sp).length ? 'none yet (last: ' + this.past(sp)[0].year + ')' : 'none yet');
      // B-11 (EV-09): an active sponsor with no ad says so (its games can't remind you: there is nothing to add yet)
      const chk = !ads.length ? (sp.active ? '<span data-sp-noad title="Nothing reminds you on its games until it has an ad: open it to attach, link or add a read">' + tag('No ad yet', 'warn') + '</span>' : '') : ready === ads.length ? tag(ads.length === 1 ? 'Ready' : 'All ' + ads.length + ' ready', 'ok') : tag(miss.join(', ') + ' missing', 'warn');
      return '<article class="sp-card' + (sp.active ? '' : ' off') + '" data-sp-row="' + esc(sp.key) + '" data-find-row data-dbl="spOpen" data-key="' + esc(sp.key) + '" data-dbl-tip="opens the sponsor">' +
        '<div class="sp-card-top">' + this.logo(sp, 'logo-md') + '<div class="sp-card-id"><button class="linkish sp-name" data-act="spOpen" data-key="' + esc(sp.key) + '">' + esc(sp.name || '(no name)') + '</button>' +
        '<span class="muted">' + esc(C.sponsorKindText(sp.kind) + ' · ' + C.sponsorSchoolText(sp)) + '</span></div>' + (sp.active ? '' : tag('Inactive', '')) + '</div>' +
        '<dl class="sp-card-facts"><dt>Games</dt><dd data-sp-games>' + esc(C.sponsorPlays(M, sp, idx).words) + '<span class="muted">' + esc(C.sponsorCovers(sp) + (sp.every ? ' · reminds you' : '')) + '</span></dd>' +
        '<dt>This year’s ads</dt><dd>' + esc(adsTxt) + '</dd></dl>' + this.pics(ads) + (chk || (!ro && sp.active) ? '<div class="sp-card-chk">' + chk + '<span class="grow"></span>' + (ro || !sp.active ? '' : '<button class="btn xs" data-act="spWiz" data-key="' + esc(sp.key) + '" data-fid="sp-' + esc(sp.key) + '-card-add" aria-label="' + esc('Add media for ' + sp.name) + '">' + icon('plus', 'ico-sm') + 'Add media…</button>') + '</div>' : '') + '</article>';
    };
    const body = list.length ? '<div class="sp-cards" data-find-scope="sponsors" data-sp-cards>' + list.map(card).join('') + '</div>'
      : '<div class="empty">' + (all.length ? 'No ' + (f === 'inactive' ? 'inactive ' : '') + (kind ? kind.toLowerCase() + 's' : 'sponsors') + ' here.' : 'No sponsors yet. Add one, or bring in your list with Import sponsors….') + '</div>';
    return '<section class="panel" data-sp-section>' +  // 2.91.0 (2328): the page's title says Sponsors (Events › Sponsors)
      '<div class="panel-b stack" style="gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap">' + seg('spFilter', f, [['active', 'Active (' + nAct + ')'], ['inactive', 'Inactive (' + (all.length - nAct) + ')'], ['all', 'All']]) +
      seg('spKind', kind, [['', 'Both kinds'], ['Sponsor', 'Sponsored'], ['Organization', 'In district']]) + '<span class="grow"></span>' + btns + FIND.box('sponsors', 'a sponsor') + '</div>' + SPSHEET.line() + body +  // 2.59.0 (R-81)
      // R-45 part 4b (3741): the explanation folds under How this works (open or shut is kept for the visit: data-set-more)
      '<details class="set-how" data-set-more="sp-how" data-sp-how' + ((App.tmp.setMore || {})['sp-how'] ? ' open' : '') + ' style="margin-top:0"><summary>How this works</summary><div class="note" style="font-size:13px">An ad is a Media file: open a sponsor to add its media and tick the games it plays at. A sponsor’s page shows where its ads play, dot by dot; <b>In the Media Router</b> on an ad lets you drag it onto games, groups and playback systems, and both places show the same games. When <b>Remind me when a game that fits is missing its ad</b> is ticked, a game that fits without its ad shows a problem with <b>Add</b> (the app never adds one by itself). The To-do checks each game’s ads ' + plural(C.todoOptions(M.settings).adDays, 'day') + ' before. <b>Inactive</b> keeps a sponsor and its history but takes it off the games to come.</div></details></div></section>';
  },
  /** An ad's picture (Drive's thumbnail, filled in by BOARD.thumbs), or its kind's icon. */
  pic(a, small) { return a.driveId ? BOARD.thumb({ driveId: a.driveId, name: a.playsAs === 'Video' ? 'a.mp4' : a.name }, a.name, small) : '<span class="bd-thumb' + (small ? ' sm' : '') + '" role="img" aria-label="' + esc(a.name) + '">' + icon(a.playsAs === 'Read' ? 'doc' : a.playsAs === 'Video' ? 'film' : 'clip', 'ico-sm') + '</span>'; },
  pics(ads) { return ads.length ? '<div class="sp-card-pics">' + ads.slice(0, 5).map(a => this.pic(a, true)).join('') + (ads.length > 5 ? '<span class="muted">+' + (ads.length - 5) + '</span>' : '') + '</div>' : ''; },
  logo(sp, cls) {
    const l = C.sponsorLogo(sp);
    return l ? '<span class="sp-logo has ' + esc(cls) + '">' + LOGO.img({ name: sp.name }, cls, l) + '</span>' : '<span class="sp-logo ' + esc(cls) + '" aria-hidden="true">' + esc(C.sponsorInitials(sp.name)) + '</span>';
  },
  logoBtn(sp, ro) {
    const has = !!C.sponsorLogo(sp);
    return ro ? this.logo(sp, 'logo-lg') : '<button class="sp-logo-btn" data-act="spLogo" data-key="' + esc(sp.key) + '" data-fid="sp-' + esc(sp.key) + '-logo" aria-label="' + esc(sp.name + ': ' + (has ? 'logo (change or remove)' : 'add a logo')) + '" title="' + (has ? 'Change or remove the logo' : 'Add a logo') + '">' + this.logo(sp, 'logo-lg') + '</button>';
  },
  logoWin(key) {
    const sp = App.M.sponsorByKey[key]; if (!sp) return;
    const l = C.sponsorLogo(sp); App.tmp.spLogoKey = key;
    UI.modal('<div class="modal-h"><div class="modal-t">Logo: ' + esc(sp.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sp-logo-win="' + esc(key) + '">' +
      (l ? '<div class="row sc-logo-now">' + LOGO.img({ name: sp.name }, 'logo-lg', l) + '<span class="grow muted">' + (l.id ? 'A picture in your Drive' : 'A picture from a link') + '</span><button class="btn sm" data-act="spLogoDel" data-fid="sp-logo-del">Remove the logo</button></div>' : '') +
      '<div class="sc-drop" data-sp-drop>' + icon('plus', 'ico-sm') + '<span>Drop a picture here, or <button class="linkish" data-act="spLogoPick" data-fid="sp-logo-pick">choose one…</button></span><span class="muted">PNG, JPG, GIF or WebP, up to 2 MB; saved in the sponsor’s folder in your media folder</span></div>' +
      '<input type="file" hidden accept="image/png,image/jpeg,image/gif,image/webp" data-change="spLogoFile" data-fid="sp-logo-file">' +
      '<label class="field">Or paste a Google Drive file link or an image link<input class="inp" data-sp-logo-link data-fid="sp-logo-link" spellcheck="false" placeholder="https://drive.google.com/file/d/…"></label>' +
      '<div class="muted" data-sp-logo-why aria-live="polite"></div>' +
      '<div class="note" style="font-size:13px">The logo shows on the sponsor’s card and page. A Drive picture you link stays where it is in your Drive; nothing is copied.</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="spLogoLink" data-fid="sp-logo-go">Use the link</button></div>');
    const z = $('#overlay [data-sp-drop]'), box = $('#overlay [data-sp-logo-link]');
    if (z) {
      z.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0) { e.preventDefault(); z.classList.add('over'); } });
      z.addEventListener('dragleave', e => { if (!z.contains(e.relatedTarget)) z.classList.remove('over'); });
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('over'); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) SPON.logoFile(key, f); });
    }
    if (box) { box.focus(); box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Act.spLogoLink(); } }); }
  },
  async logoFile(key, f) {
    const sp = App.M.sponsorByKey[key]; if (!sp || !f) return;
    if (App.tmp.spLogoBusy) { this.logoWhy(key, 'Still saving the last picture…'); return; }
    const mime = String(f.type || '').toLowerCase();
    if (C.LOGO_MIMES.indexOf(mime) < 0) { this.logoWhy(key, 'A logo is a PNG, JPG, GIF or WebP picture.'); return; }
    if (f.size > C.LOGO_MAX) { this.logoWhy(key, 'That picture is over 2 MB. Save a smaller copy, or put it in Drive and paste its link.'); return; }
    this.logoWhy(key, 'Saving ' + f.name + ' in Drive…'); App.tmp.spLogoBusy = true;
    let r;
    try {
      const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      r = await Api.logoSave({ data: btoa(bin), mime, sponsor: key, sponsorName: sp.name, year: App.M.year });
    } catch (e) { r = { message: String(e.message || e) }; } finally { App.tmp.spLogoBusy = false; }
    if (!r || r.message || !r.id) { this.logoWhy(key, (r && r.message) || 'The picture wasn’t saved.'); return; }
    this.logoSet(key, r.id, '', 'a picture you added', r.where);
  },
  logoWinOpen(key) { const w = $('#overlay [data-sp-logo-win]'); return !!w && w.getAttribute('data-sp-logo-win') === key; },
  logoWhy(key, t) { const w = $('#overlay [data-sp-logo-why]'); if (w && this.logoWinOpen(key)) w.textContent = t; },
  logoSet(key, id, link, what, where) {
    const sp = App.M.sponsorByKey[key]; if (!sp) return;
    Store.commit('Logo: ' + sp.name + (what ? ' (' + what + ')' : ''), tx => tx.patch('Sponsors', key, { 'Logo Drive ID': id || '', 'Logo Link': link || '', 'Updated At': App.now() }));
    if (this.logoWinOpen(key)) UI.closeModal();
    UI.toast(id || link ? sp.name + '’s logo is on.' + (where ? ' Saved in ' + where + '.' : '') : sp.name + '’s logo is off.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Active sponsors with no ad this year and last year's ads to copy. */
  returning(idx) {
    const M = App.M, prev = C.sponsorPrevYear(M.year);
    return C.sponsorsNoAd(M, idx).filter(sp => this.past(sp).some(y => y.year === prev && y.ads.length));
  },
  /** A sponsor's page. */
  page(sp) {
    const M = App.M, ro = App.readOnly(), dis = ro ? ' disabled' : '', k = sp.key, r = sp.row, idx = this.idx(), ads = idx[k] || [];
    const fid = s => ' data-fid="sp-' + esc(k) + '-' + s + '"';
    const inp = (f, label, extra) => '<input class="inp sm" value="' + esc(r[f] || '') + '" data-change="spField" data-key="' + esc(k) + '" data-k="' + esc(f) + '" aria-label="' + esc(label) + '"' + fid(f.toLowerCase().replace(/\W+/g, '')) + (extra || '') + dis + '>';
    const schools = CT.schools().slice(); if (sp.school && schools.indexOf(sp.school) < 0) schools.push(sp.school);
    const types = Object.keys(M.types).filter(t => !M.types[t].independent).sort();
    const details = '<div class="sp-grid">' +
      '<label class="field">Name' + inp('Name', 'Name', ' maxlength="80"') + '</label>' +
      '<label class="field">Kind<select class="sel sm" data-change="spField" data-key="' + esc(k) + '" data-k="Kind"' + fid('kind') + dis + '>' + C.SPONSOR_KINDS.map(x => opt(x, x === 'Organization' ? 'In district (school, program, club or boosters)' : 'Sponsored (outside business)', sp.kind)).join('') + '</select></label>' +
      '<label class="field">School<select class="sel sm" data-change="spField" data-key="' + esc(k) + '" data-k="School"' + fid('school') + dis + '>' + opt('', 'Both schools', sp.school) + schools.map(s => opt(s, s, sp.school)).join('') + '</select></label>' +
      '<label class="field">Notes' + inp('Notes', 'Notes', ' maxlength="400" placeholder="Always use the blue logo"') + '</label>' +
      '<label class="check sp-active" title="Inactive keeps the sponsor and its history, but it isn’t offered for games"><input type="checkbox" data-change="spActive" data-key="' + esc(k) + '"' + (sp.active ? ' checked' : '') + fid('active') + dis + '>Active</label></div>';
    const pl = C.sponsorPlays(M, sp, idx), stripTip = d => C.fmtDate(d.date, { weekday: false }) + ' · ' + d.name + (d.on ? '' : ' (not on it)');
    const strip = pl.strip.length ? '<span class="lib-strip sp-strip" data-sp-strip role="img" aria-label="' + esc(pl.words) + '">' + pl.strip.map(d => '<span class="lib-dot' + (d.on ? ' on' : '') + (d.past ? ' past' : '') + '" data-dot="' + esc(d.key) + '" style="--dc:' + esc(d.color) + '" title="' + esc(stripTip(d)) + '"></span>').join('') + '</span>' : '';
    const placeable = ads.filter(a => !a.retired && a.playsAs !== 'Read' && a.playsAs !== 'Audio' && (a.driveId || a.url)).length;
    const plays = '<div class="stack sp-plays" data-sp-plays style="gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + strip + '<span data-sp-plays-words>' + esc(pl.words + '.') + '</span></div>' +
      '<div class="muted" style="font-size:13px">' + (ads.length ? 'Tick its games above' + (placeable && !ro && sp.active ? ', or drag its media onto games and playback systems with <b>In the Media Router</b>' : '') + '.' : 'Add its media above, then tick its games.') + '</div>' +
      '<label class="check" title="A game that fits without its ad shows a problem with Add, and the To-do checks its ads before the game"><input type="checkbox" data-change="spEvery" data-key="' + esc(k) + '"' + (sp.every ? ' checked' : '') + fid('playson') + dis + '>Remind me when a game that fits is missing its ad</label></div>';
    const prefs = plays + '<div class="row sp-fit-h" data-sp-fit-h style="gap:8px;flex-wrap:wrap;align-items:baseline"><b>Which games fit</b><span class="muted" style="font-size:13px">' + esc(C.sponsorCovers(sp)) + '</span></div><div class="sp-grid">' +
      '<div class="field"><span>Event types</span><div class="sp-types">' + types.map(t => '<label class="check"><input type="checkbox" data-change="spType" data-key="' + esc(k) + '" data-type="' + esc(t) + '"' + (sp.types.some(x => C.norm(x) === C.norm(t)) ? ' checked' : '') + dis + '>' + esc(t) + '</label>').join('') + '</div><span class="hint">None ticked = every game type</span></div>' +
      '<label class="field">Season from<input class="inp sm" type="date" value="' + esc(C.sponsorMdDate(M, sp.from)) + '" data-change="spSeason" data-key="' + esc(k) + '" data-k="Season From"' + fid('from') + dis + '><span class="hint">Blank = the start of the school year. Only the month and day count, so it carries to next year.</span></label>' +
      '<label class="field">Season to<input class="inp sm" type="date" value="' + esc(C.sponsorMdDate(M, sp.to)) + '" data-change="spSeason" data-key="' + esc(k) + '" data-k="Season To"' + fid('to') + dis + '><span class="hint">Blank = the end</span></label>' +
      '<label class="field">When it plays' + inp('When', 'When it plays', ' maxlength="80" placeholder="Halftime, End of 1st Q…"') + '<span class="hint">A new ad starts with this</span></label></div>';
    const cs = C.sponsorContacts(M, sp);
    const crow = c => '<div class="sp-c" data-sp-c="' + esc(c.key) + '">' +
      ['Name', 'Email', 'Work Phone'].map(f => '<input class="inp sm sp-c-' + f.toLowerCase().replace(/\W+/g, '') + '" value="' + esc(c.row[f] || '') + '" data-change="ctField" data-key="' + esc(c.key) + '" data-k="' + esc(f) + '" placeholder="' + esc(f) + '" aria-label="' + esc(f) + '" data-fid="ct-' + esc(c.key) + '-' + f.toLowerCase().replace(/\W+/g, '') + '"' + (f === 'Email' ? ' type="email"' : f === 'Work Phone' ? ' type="tel"' : '') + dis + '>').join('') +
      (c.active ? '' : tag('Inactive', '')) + '<span class="grow"></span>' + CT.mailLink([c], 'hello', { event: { name: sp.name } }, 'Email') +
      (ro ? '' : '<button class="linkish" data-act="ctDel" data-key="' + esc(c.key) + '" title="Takes them off the list. Undo brings them back.">Remove</button>') + '</div>';
    const contacts = (cs.length ? cs.map(crow).join('') : '<div class="muted">No contact yet.</div>') +
      (ro ? '' : '<div class="row" style="gap:8px"><button class="btn xs" data-act="spContactAdd" data-key="' + esc(k) + '"' + fid('cadd') + '>' + icon('plus', 'ico-sm') + 'Add contact</button></div>');
    const prev = C.sponsorCopyPlan(M, sp, this.past(sp), idx), canCopy = !ro && prev.ads.some(a => !a.already);
    const adsHtml = (ads.length ? ads.map(a => this.adCard(a, ro)).join('') : '<div class="' + (sp.active && !ro ? 'note warn' : 'muted') + '" data-sp-noad>No ad this year yet.' + (prev.ads.length ? ' Last year’s: ' + esc(prev.ads.map(a => a.name).join(', ')) + '.' : '') + (sp.active && !ro ? ' Add one below so it can go on games' + (canCopy ? ', or Copy ad from last year' : '') + '.' : '') + '</div>') +
      this.unlinked(sp, ro) +
      (ro ? '' : '<div class="row sp-add" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="spAdAttach" data-key="' + esc(k) + '"' + fid('attach') + ' title="A video (MP4 or MOV, up to 10 MB), a picture or a PDF from this computer">' + icon('plus', 'ico-sm') + 'Attach from this computer…</button>' +
        '<button class="btn sm" data-act="spAdRead" data-key="' + esc(k) + '"' + fid('read') + ' title="Words the PA reads, with no file">' + icon('doc', 'ico-sm') + 'Add a read…</button>' +
        (canCopy ? '<button class="btn sm primary" data-act="spCopy" data-key="' + esc(k) + '"' + fid('copy') + ' title="Brings last year’s ad, its words and its settings into ' + esc(M.year) + ' in one click">Copy ad from last year</button>' : '') +
        (ads.some(a => a.copy) ? '<button class="btn sm ghost" data-act="spPrint" data-key="' + esc(k) + '"' + fid('print') + '>Print ad copy</button>' : '') + '</div>') +
      '<input type="file" hidden data-change="spAdFile" data-fid="sp-file-in" accept=".pdf,image/*,.heic,.heif,.mp4,.mov">';
    const hist = this.past(sp);
    const history = hist.length ? '<div class="scroll-x"><table class="tbl sp-hist"><thead><tr><th>School year</th><th>Ads</th><th>Played on</th></tr></thead><tbody>' + hist.map(y => '<tr><td>' + esc(y.year) + '</td><td>' + y.ads.map(a => esc(a.name) + ' <span class="muted">' + esc([a.playsAs, a.len].filter(Boolean).join(' ')) + '</span>').join('<br>') + '</td>' +
      '<td>' + y.ads.map(a => esc(a.games.length + (y.fits ? ' of ' + y.fits : '') + ' ' + ((y.fits || a.games.length) === 1 ? 'game' : 'games')) + (a.games.length ? ' <span class="muted">(' + esc(a.games.slice(0, 3).map(g => C.fmtDate(g.date, { weekday: false })).join(', ') + (a.games.length > 3 ? '…' : '')) + ')</span>' : '')).join('<br>') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<div class="muted">No earlier years in this workbook yet. From next year, last year’s ads show here and Copy ad from last year brings them back.</div>';
    const ups = C.sponsorUpcomingRows(M, sp, idx).length;
    const today = M.now.slice(0, 10), live = ads.filter(a => !a.retired), next = live.reduce((a, x) => a.concat(x.upcoming), []).sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
    const lead = cs.find(c => c.active), when = sp.when || ((live.find(a => a.when) || {}).when) || '';
    const fact = (id, label, big, sub) => '<div class="sp-fact" data-sp-fact="' + id + '"><span class="muted">' + esc(label) + '</span><b>' + esc(big) + '</b>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</div>';
    const nReady = live.filter(a => a.ready).length, need = []; live.forEach(a => a.missing.forEach(m => { if (need.indexOf(m) < 0) need.push(m); }));
    const facts = '<div class="sp-facts">' +
      fact('media', M.year + ' media', !live.length ? 'None yet' : nReady < live.length ? nReady + ' of ' + live.length + ' ready' : live.length > 1 ? 'All ' + live.length + ' ready' : 'Ready', need.length ? need.join(', ') + ' missing' : live.map(a => (a.playsAs || 'Media') + (a.len ? ' ' + a.len : '')).slice(0, 3).join(', ')) +
      fact('games', 'Games to come', pl.of ? pl.on + ' of ' + pl.of : 'None fit', C.sponsorCovers(Object.assign({}, sp, { when: '' }))) +
      fact('next', 'Plays next', next ? C.fmtDate(next.date, { weekday: next.date !== today }) : 'Not on a game', next ? next.name : '') +
      fact('when', 'When it plays', when || 'Where the app puts it', sp.when || !when ? '' : 'from its ad') + '</div>';
    const head = '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><button class="btn sm ghost" data-act="spBack" data-fid="sp-back">' + icon('left', 'ico-sm') + 'All sponsors</button><span class="grow"></span>' +
      (ro || ads.length || hist.length || cs.length ? '' : '<button class="linkish" data-act="spDel" data-key="' + esc(k) + '" title="No ads, history or contacts: it goes. Undo brings it back.">Remove</button>') + '</div>' +
      '<div class="sp-hero">' + this.logoBtn(sp, ro) + '<div class="sp-hero-id"><h2 class="sp-hero-name">' + esc(sp.name || '(no name)') + '</h2>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' + tag(C.sponsorKindText(sp.kind), 'outline') + '<span class="muted">' + esc(C.sponsorSchoolText(sp)) + '</span>' + (sp.active ? '' : tag('Inactive', '')) + '</div>' +
      (lead ? '<div class="sp-hero-c" data-sp-hero-contact>' + icon('mail', 'ico-sm') + '<span>' + esc([lead.name, lead.email, lead.row['Work Phone']].filter(Boolean).join(' · ')) + '</span></div>' : '') +
      (sp.notes ? '<div class="muted sp-hero-n">' + esc(sp.notes) + '</div>' : '') + '</div>' +
      '<div class="sp-hero-act">' + (ro || !sp.active ? '' : '<button class="btn primary" data-act="spWiz" data-key="' + esc(k) + '"' + fid('add') + ' title="A Drive file or a web page: the app reads its type and length, then asks its name, its words, its games and where it plays, one at a time">' + icon('plus', 'ico-sm') + 'Add media…</button>') +
      (!ro && sp.active && cs.some(c => c.active && /@/.test(c.email)) ? this.mailLink(sp, 'year', 'Email about ' + M.year) : '') + '</div></div>' + facts;
    const mk = 'sp-details-' + k, more = '<details class="sp-more" data-set-more="' + esc(mk) + '" data-sp-sec="details"' + ((App.tmp.setMore || {})[mk] ? ' open' : '') + '><summary>' + (ro ? 'Details' : 'Edit details') + ' <span class="muted">name, kind, school, notes, active</span></summary>' + details + '</details>';
    const sec = (id, title, sub, body) => '<div class="sp-sec" data-sp-sec="' + esc(id) + '"><div class="sp-sec-h"><b>' + esc(title) + '</b>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</div>' + body + '</div>';  // bug-check: the preferences' words are typed text
    return '<section class="panel" data-sp-page="' + esc(k) + '"><div class="panel-b stack" style="gap:12px">' + head +
      more + sec('ads', M.year + ' media', ads.length ? plural(ads.length, 'ad') + (ups ? ' · on ' + plural(ups, 'game') + ' to come' : '') : '', adsHtml) +
      (ro || !sp.active || !ads.length ? '' : sec('pick', 'Which games does it play at?', '', this.picker(sp, ads))) +
      sec('prefs', 'Where its ads play', '', prefs) + sec('contacts', 'Contacts', 'They live in People › Contacts too', contacts) + sec('history', 'History', '', history) + '</div></section>';
  },
  /** R-181 part 2 (row 24u): On games, not linked yet: files already on games with no sponsor that look like this sponsor's (C.sponsorUnlinked),
   * each with Make it <sponsor>'s ad (one change, Undo). Shown above Attach from this computer… so the same video isn't added a second time. */
  unlinked(sp, ro) {
    const list = ro || !sp.active ? [] : C.sponsorUnlinked(App.M, sp); if (!list.length) return '';
    const games = u => u.events.slice(0, 3).map(e => C.fmtDate(e.date, { weekday: false }) + ' ' + e.name).join(', ') + (u.events.length > 3 ? ' and ' + (u.events.length - 3) + ' more' : '');
    return '<div class="note warn stack sp-unl" data-sp-unlinked style="gap:8px"><div><b>On games, not linked yet:</b> ' + esc(list.length === 1 ? 'this file is' : 'these files are') + ' on games with no sponsor, and ' + esc(list.length === 1 ? 'its' : 'their') + ' name says ' + esc(sp.name) + '. Make one the ad instead of adding it again.</div>' +
      list.map((u, i) => '<div class="row sp-unl-row" data-sp-unl="' + esc(u.id) + '" style="gap:8px;flex-wrap:wrap;align-items:center"><span><b>' + esc(u.name || '(no name)') + '</b> <span class="muted">On ' + esc(plural(u.events.length, 'game')) + ': ' + esc(games(u)) + '</span></span><span class="grow"></span>' +
        '<button class="btn xs" data-act="spLink" data-key="' + esc(sp.key) + '" data-id="' + esc(u.id) + '" data-fid="sp-unl-' + esc(String(i)) + '" title="It becomes ' + esc(sp.name) + '’s ad on the games it’s on. Undo brings it back.">Make it ' + esc(sp.name) + '’s ad</button></div>').join('') + '</div>';
  },
  /** One ad: its file or read, settings, the checks (1334), the games it's on, Choose games, Replace…, Remove. */
  adCard(a, ro) {
    const M = App.M, dis = ro ? ' disabled' : '', k = a.key, r = a.base, today = M.now.slice(0, 10);
    const f = { key: k, kind: 'Media', name: a.name, url: a.url, demo: a.demo };
    const noCopy = a.checks.missing.some(c => c.id === 'copy');  // 2.95.3 (R-119 #6): the Ad copy… button moves beside "Ad copy missing"
    const chk = a.checks.list.filter(c => c.applies).map(c => '<span class="sp-ck' + (c.done ? ' on' : '') + '" title="' + esc(c.id === 'copy' ? 'Ticks itself when Ad copy is filled' : 'Ticks itself when a file is attached or linked') + '">' + (c.done ? '✓ ' : '○ ') + esc(c.label) + '</span>').join('');
    const games = a.events.map(ev => '<span class="sp-game' + (ev.date < today ? ' past' : '') + '">' + H.cov(ev, '') + esc(C.fmtDate(ev.date, { weekday: false }) + ' ' + ev.name) + (ro || ev.date < today ? '' : '<button class="icon-btn xs" data-act="spGameOff" data-key="' + esc(k) + '" data-event="' + esc(ev.key) + '" data-fid="sp-ad-' + esc(k) + '-off-' + esc(ev.key) + '" aria-label="' + esc('Remove it ' + ev.name) + '" title="Remove it this game">' + icon('minus', 'ico-sm') + '</button>') + '</span>').join('');
    return '<div class="sp-ad" data-sp-ad="' + esc(k) + '"><div class="sp-ad-pic">' + this.pic(a) + '</div><div class="sp-ad-b">' +
      '<div class="row sp-ad-l1"><input class="inp sm sp-ad-name" value="' + esc(a.name) + '" data-change="spAdName" data-key="' + esc(k) + '" data-fid="sp-ad-' + esc(k) + '-name" maxlength="120" aria-label="Ad name"' + dis + '>' +
        (a.retired ? tag('Retired', 'outline') : a.ready ? tag('Ready', 'ok') : tag(a.missing.join(', ') + ' missing', 'warn')) +  // Q-053
        (noCopy ? '<button class="btn xs" data-act="efAdCopy" data-key="' + esc(k) + '" data-fid="sp-ad-' + esc(k) + '-copy" title="The words the PA reads">Ad copy…</button>' : '') + '<span class="grow"></span>' +  // 2.95.3 (R-119 #6, 2453): beside what's missing
        (a.playsAs === 'Read' && !a.driveId && !a.url ? '' : FILES.open(f)) +
        (ro || a.playsAs === 'Read' ? '' : '<button class="btn xs ghost" data-act="spAdReplace" data-key="' + esc(k) + '" title="A new version from this computer: it replaces the file on its games still to come; the old one retires">' + (a.driveId || a.url ? 'Replace…' : 'Attach the file…') + '</button>') +
        (ro || !(App.M.sponsorByKey[a.sponsor] || {}).active ? '' : '<button class="btn xs primary" data-act="spPickAd" data-key="' + esc(k) + '" data-fid="sp-ad-' + esc(k) + '-put">Choose games</button>') +
        (ro || a.retired || a.playsAs === 'Read' || a.playsAs === 'Audio' || !(a.driveId || a.url) || !(App.M.sponsorByKey[a.sponsor] || {}).active ? '' : '<button class="btn xs" data-act="spRouter" data-ad="' + esc(a.adKey) + '" data-fid="sp-ad-' + esc(k) + '-router" title="Opens the Media Router with this ad picked up: press a game, a group or a playback system to put it there">In the Media Router</button>') +
        (ro || !a.driveId || a.retired || !C.dlOn(M.settings) ? '' : '<button class="linkish" data-act="spRetire" data-key="' + esc(k) + '" data-fid="sp-ad-' + esc(k) + '-retire" title="Moves its file to Persistent Library › Retired. It stays on the games it’s on; Undo brings it back.">Retire</button>') +  // Q-046
        (ro ? '' : '<button class="linkish" data-act="spAdDel" data-key="' + esc(k) + '" title="Takes the ad off the sponsor and every game. The file stays in Drive.">Remove</button>') + '</div>' +
      '<div class="row ef-media sp-ad-l2">' +
        '<select class="sel sm" data-change="efMedia" data-key="' + esc(k) + '" data-k="Plays As" data-fid="sp-ad-' + esc(k) + '-plays" aria-label="Plays as"' + dis + '>' + opt('', 'Plays as…', r['Plays As']) + C.PLAYS_AS.map(v => opt(v, v, r['Plays As'])).join('') + '</select>' +
        (a.playsAs === 'Read' ? '' : '<input class="inp sm ef-len" value="' + esc(r.Length || '') + '" placeholder=":30" data-change="efMedia" data-key="' + esc(k) + '" data-k="Length" data-fid="sp-ad-' + esc(k) + '-len" maxlength="10" aria-label="Length"' + dis + '>') +
        '<input class="inp sm ef-when" value="' + esc(r.When || '') + '" placeholder="When (Halftime…)" data-change="efMedia" data-key="' + esc(k) + '" data-k="When" data-fid="sp-ad-' + esc(k) + '-when" maxlength="80" aria-label="When it plays"' + dis + '>' +
        (noCopy ? '' : '<button class="btn xs ghost" data-act="efAdCopy" data-key="' + esc(k) + '" data-fid="sp-ad-' + esc(k) + '-copy" title="The words the PA reads">' + (a.copy ? 'Ad copy ✓' : 'Ad copy…') + '</button>') + '</div>' +
      '<div class="sp-cks">' + chk + '</div>' +
      '<div class="sp-games"><span class="muted">' + (a.events.length ? 'On ' + plural(a.events.length, 'game') + ':' : 'Not on a game yet.') + '</span>' + games + '</div></div></div>';
  },
  /** An Outlook link to the sponsor's contacts (1342): kind 'year' (are you back?) or 'hello'. */
  mailLink(sp, kind, label) {
    const m = C.sponsorMail(App.M, sp, kind); if (!m.to) return '';
    const mt = HR.mailto(m.to, m.subject, m.body);
    return '<a class="btn xs" href="' + esc(mt.href) + '" data-cmail="hello" data-contact="" data-copy="' + esc(mt.full ? '' : m.body) + '">' + icon('mail', 'ico-sm') + esc(label) + '</a>';
  },
  open(key) {
    App.ui.sponsorKey = key || '';
    return UI.goTo({ tab: 'e-sponsors', ui: { sponsorKey: key || '' }, to: key ? '[data-sp-page="' + cssv(key) + '"]' : '[data-sp-section]', focus: false });
  },
  /** The rows of every copy of an ad (by its row on the sponsor, or any of its rows). */
  copies(key) { const row = Store.get('Event Files', key); return row ? C.fileCopies({ 'Event Files': Store.rows('Event Files') }, row) : []; },
  ad(key) { const row = Store.get('Event Files', key), M = App.M; if (!row) return null; const sp = M.sponsorByKey[row['Sponsor Key']]; return C.sponsorAds(M, sp).find(a => a.rows.some(r => r['File Key'] === key)) || null; },

  /* ---- 2.91.0 (2329): Put on every game that fits… */
  fillDraw() {
    const t = App.tmp.spFill; if (!t) { UI.closeModal(); return; }
    const plan = Views['e-sponsors'].plan(), n = plan.filter(r => t.pick[r.id]).length, by = [];
    plan.forEach(r => { const g = by.find(x => x.ev.key === r.event.key); if (g) g.rows.push(r); else by.push({ ev: r.event, rows: [r] }); });
    const line = r => '<label class="check sp-put-row"><input type="checkbox" data-change="spFillPick" data-id="' + esc(r.id) + '"' + (t.pick[r.id] ? ' checked' : '') + '><span>' + esc(r.sponsor.name) + '</span><span class="muted">' + esc(r.ad.name) + '</span></label>';
    UI.modal('<div class="modal-h"><div class="modal-t">Put sponsor ads on every game that fits</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sp-fill><div class="muted">Games still to come that fit a sponsor who asked to be reminded, but are missing its ad. Other sponsors aren’t here: tick their games on their page.</div>' +
      '<div class="sp-put-list">' + by.map(g => '<div class="sp-put-g" data-find-group><b>' + esc(C.fmtDate(g.ev.date) + ' · ' + g.ev.name) + '</b> <span class="muted">' + esc(g.ev.type) + '</span></div>' + g.rows.map(line).join('')).join('') + '</div></div>' +
      '<div class="modal-f"><span class="grow muted" data-sp-fill-why>' + (n ? '' : 'Tick a game to add its ad.') + '</span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="spFillSave" data-sp-fill-save' + (n ? '' : ' disabled') + '>Add ' + plural(n, 'ad') + '</button></div>', { wide: true });
  },
  /* ---- Which games does it play at? (2026-12-22, his pick of the mockup): one ad's games as ticks, or as days on a calendar. A tick is a drop in the
   * Media Router and an untick takes it off there too (C.adOnPlan, C.adOffPlan), so the two always show the same games. */
  pick(sp, ads) {
    const all = ads.filter(a => !a.retired), t = App.tmp.spPick && App.tmp.spPick.sponsor === sp.key ? App.tmp.spPick : (App.tmp.spPick = { sponsor: sp.key, ad: '', view: 'list', school: sp.school || '', type: null });
    const ad = all.find(a => a.key === t.ad) || all.find(a => a.driveId || a.url) || all[0] || null;
    if (!ad) return null;
    const types = C.adPickGames(App.M, ad, {}).types;
    if (t.type === null || (t.type && types.indexOf(t.type) < 0)) t.type = types.find(x => sp.types.some(y => C.norm(x) === C.norm(y))) || types.find(x => C.norm(x) === 'football') || '';
    return { t, ad, all, types, P: C.adPickGames(App.M, ad, { school: t.school, type: t.type }) };
  },
  picker(sp, ads) {
    const p = this.pick(sp, ads); if (!p) return '<div class="muted">Add its media first.</div>';
    const { t, ad, all, types, P } = p, L = P.games, n = L.filter(g => g.has).length, schools = CT.schools().slice(0, 4);
    if (t.school && schools.indexOf(t.school) < 0) schools.push(t.school);
    const seg = (act, cur, opts, label) => '<span class="seg" role="group" aria-label="' + esc(label) + '">' + opts.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-act="' + act + '" data-v="' + esc(v) + '" data-fid="' + act + '-' + esc(v || 'both') + '" aria-pressed="' + (cur === v) + '">' + esc(l) + '</button>').join('') + '</span>';
    const line = g => '<label class="sp-pick-g' + (g.has ? ' on' : '') + '"><input type="checkbox" data-change="spPickGame" data-event="' + esc(g.key) + '" data-fid="sp-pick-' + esc(g.key) + '"' + (g.has ? ' checked' : '') + '><span><b>' + esc(g.name) + '</b><span class="muted">' + esc(C.fmtDate(g.date) + (t.type ? '' : ' · ' + g.type)) + '</span></span></label>';
    const month = d => C.fmtMonth(d.slice(0, 7));
    let m = '';
    const list = () => '<div class="sp-pick-list">' + L.map(g => { const k = g.date.slice(0, 7), h = k === m ? '' : '<div class="sp-pick-m">' + esc(month(g.date)) + '</div>'; m = k; return h + line(g); }).join('') + '</div>';
    const body = !L.length ? '<div class="empty">No ' + (t.type ? esc(t.type) + ' ' : '') + 'games still to come' + (t.school ? ' for ' + esc(C.byEventSchool(App.M, t.school)) : '') + '.</div>' : t.view === 'dates' ? this.pickDates(L, month) : list();
    const bare = C.adOnPlan(App.M, ad, L.filter(g => g.has).map(g => g.key)).n;  // on the game before the two were kept together
    return '<div class="stack sp-pick" data-sp-pick="' + esc(ad.key) + '" style="gap:12px"><div class="row sp-pick-f">' +
      (all.length > 1 ? '<label class="field">Media<select class="sel" data-change="spPickMedia" data-fid="sp-pick-media">' + all.map(a => opt(a.key, a.name, ad.key)).join('') + '</select></label>' : '') +
      '<div class="field"><span>School</span>' + seg('spPickSchool', t.school, schools.map(s => [s, C.byEventSchool(App.M, s)]).concat([['', 'Both']]), 'School') + '</div>' +
      '<label class="field">Sport<select class="sel" data-change="spPickType" data-fid="sp-pick-type">' + types.map(x => opt(x, x, t.type)).join('') + opt('', 'Every sport', t.type) + '</select></label>' +
      '<div class="field"><span>Show</span>' + seg('spPickView', t.view, [['list', 'Checkboxes'], ['dates', 'Dates']], 'Show games as') + '</div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><span class="grow" data-sp-pick-n aria-live="polite"><b>' + esc('On ' + plural(P.on, 'game') + ' to come') + '</b>' + (P.on !== n ? ' <span class="muted">' + n + ' of them listed here</span>' : '') + '</span>' +
      (L.length ? '<button class="btn sm" data-act="spPickAll" data-fid="sp-pick-all"' + (n === L.length ? ' disabled' : '') + '>Tick all ' + L.length + '</button><button class="btn sm" data-act="spPickNone" data-fid="sp-pick-none"' + (n ? '' : ' disabled') + '>Clear</button>' : '') + '</div>' +
      (bare ? '<div class="note warn row" style="gap:8px;flex-wrap:wrap" data-sp-pick-bare><span class="grow">' + (bare === 1 ? 'One of these games has' : bare + ' of these games have') + ' it in the run of show but on no playback system.</span><button class="btn sm" data-act="spPickBare" data-fid="sp-pick-bare">Put it on them</button></div>' : '') + body +
      (P.past.length ? '<details data-set-more="sp-pick-past" data-sp-past' + ((App.tmp.setMore || {})['sp-pick-past'] ? ' open' : '') + '><summary>Past games (' + P.past.length + ')</summary><div class="sp-pick-list" style="margin-top:8px">' + P.past.slice().reverse().map(line).join('') + '</div></details>' : '') +
      '<div class="muted" style="font-size:13px">The Media Router and each game’s run of show follow these ticks, and a drop in the Media Router ticks the game here.</div></div>';
  },
  /** The Dates view: each month with a game, its game days as buttons (every listed game that day goes on or off together). */
  pickDates(L, month) {
    const by = {}; L.forEach(g => { (by[g.date] = by[g.date] || []).push(g); });
    const cal = k => {
      const y = +k.slice(0, 4), m = +k.slice(5), lead = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate(); let h = '';
      for (let i = 0; i < lead; i++) h += '<span></span>';
      for (let d = 1; d <= days; d++) {
        const date = k + '-' + String(d).padStart(2, '0'), g = by[date];
        h += !g ? '<span class="sp-cal-d">' + d + '</span>' : '<button data-act="spPickDay" data-date="' + date + '" data-fid="sp-pick-' + date + '" aria-pressed="' + g.every(x => x.has) + '" title="' + esc(g.map(x => x.name).join(', ')) + '" aria-label="' + esc(C.fmtDate(date) + ', ' + g.map(x => x.name).join(', ')) + '"><b>' + d + '</b><small>' + esc(g.length > 1 ? g.length + ' games' : g[0].both ? 'Both' : g[0].home) + '</small></button>';
      }
      return '<div class="sp-cal-m"><b>' + esc(month(k + '-01')) + '</b><div class="sp-cal">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => '<i aria-hidden="true">' + d + '</i>').join('') + h + '</div></div>';
    };
    return '<div class="sp-cals">' + Array.from(new Set(L.map(g => g.date.slice(0, 7)))).map(cal).join('') + '</div>';
  },
  /** His own picks say which games: a sponsor he picks games for stops asking for the rest. */
  picked(tx, key) { const s = App.M.sponsorByKey[key]; if (s && s.every) tx.patch('Sponsors', key, { 'Plays On': C.PLAYS_ON[1], 'Updated At': App.now() }); },
  /** The ad a row is, on its game or on a playback system there, and what takes it off that game everywhere at once ([] when it isn't an ad's). */
  adOf(row) {
    if (C.fileKind(row.Kind) === 'Media') return row['Sponsor Key'] ? this.ad(row['File Key']) : null;
    const ev = App.M.eventByKey[row['Event Key']]; if (ev && !C.byEventItems(App.M, ev).some(x => x.n === 1 && x.keys.includes(row['File Key']))) return null;  // one picture of a slideshow isn't the ad
    const idx = this.idx(), url = row['Drive ID'] ? '' : row.Link;
    for (const k in idx) { const a = idx[k].find(x => row['Drive ID'] ? x.driveId === row['Drive ID'] : url && !x.driveId && x.base.Link === url); if (a) return a; }
    return null;
  },
  offPlans(row) {
    const ev = row && App.M.eventByKey[row['Event Key']], a = ev ? this.adOf(row) : null;
    return a ? C.adOffPlan(App.M, a, [row['Event Key']]).plans : [];
  },
  setGames(adKey, keys, on) {
    const ad = this.ad(adKey); if (!ad || App.readOnly() || !keys.length) return;
    const P = on ? C.adOnPlan(App.M, ad, keys) : C.adOffPlan(App.M, ad, keys); if (!P.plans.length) { UI.render(); if (P.no) UI.toast(P.why, 'err'); return; }
    const what = P.n === 1 ? (App.M.eventByKey[P.plans[0].ev] || {}).name || '1 game' : plural(P.n, 'game');
    BYEV.saveMany((on ? 'Put “' : 'Take “') + ad.name + (on ? '” on ' : '” off ') + what, P.plans); UI.render();
    UI.toast('“' + ad.name + '” is ' + (on ? 'on ' : 'off ') + what + '. Save to keep it.' + (P.no ? ' ' + plural(P.no, 'game') + (on ? ' couldn’t take it on a playback system: ' : ' kept it: ') + P.why : ''), P.no ? 'err' : '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },

  wizDraw() {
    const t = App.tmp.spWiz, M = App.M, sp = t && M.sponsorByKey[t.sponsor]; if (!t || (!sp && t.step > 1)) { App.tmp.spWiz = null; UI.closeModal(); return; }
    const g = t.got || {}, sys = sp && t.step > 3 ? SPON.wizSystems(t, sp) : null, steps = ['The file', 'Its name', 'Words the PA reads', 'Games', 'Where it plays'].concat(sys && !sys.length ? [] : ['Playback systems']), video = C.sponsorAdPlaysAs(g.mime) === 'Video';
    let body = '', main = 'Next', act = 'spWizNext';
    if (t.step === 1) body = '<label class="field">Paste the link of the Drive file (a video, a picture or a PDF), or of a web page<input class="inp" data-sp-wiz="url" data-fid="sp-wiz-url" spellcheck="false" autocomplete="off" placeholder="https://drive.google.com/file/d/…" value="' + esc(t.url || '') + '"></label>' +
      (t.any ? '<label class="field">Whose is it?<select class="sel" data-sp-wiz="sponsor" data-fid="sp-wiz-sponsor">' + opt('', 'Go by the file’s name', t.sponsor) + (M.sponsors || []).filter(x => x.active).map(x => opt(x.key, x.name, t.sponsor)).join('') + '</select></label>' : '') +
      '<div class="muted">The app reads its type and length from Drive, then asks its name, its words, its games and where it plays, filling in what it knows.</div>';
    else if (t.step === 2) {
      const ext = (/\.([a-z0-9]{2,5})$/i.exec(String(g.name || '')) || ['', ''])[1].toUpperCase();
      const facts = g.web ? ['A web page'] : [video ? 'Video' : g.mime === 'application/pdf' ? 'PDF' : 'Picture', video ? (g.len || 'length not known yet (Drive is still processing it)') : '', ext].filter(Boolean);
      const where = g.web ? 'A web page: nothing moves in Drive.' : g.how === 'move' ? 'It moves into ' + g.where + ' and takes this name.' : g.how === 'copy' ? 'It’s someone else’s file: a copy goes into ' + g.where + ' under this name, and theirs stays where it is.'
        : g.how === 'there' ? 'It’s already in ' + g.where + '; it takes this name.' : g.mine ? 'There’s no media folder this year, so it stays where it is and takes this name.' : 'It stays where it is with its own name: it’s someone else’s, and there’s no media folder this year.';
      body = '<div class="row sp-wiz-file" data-sp-wiz-facts>' + icon(g.web ? 'clip' : video ? 'film' : g.mime === 'application/pdf' ? 'doc' : 'image', 'ico-sm') + '<span class="sp-wiz-fname">' + esc(g.name || g.url || '') + '</span><span class="muted">' + esc(facts.join(' · ')) + '</span></div>' +
        (t.twin ? '<div class="note warn" data-sp-wiz-twin>“' + esc(t.twin.name || 'This file') + '” is already on ' + esc(plural(t.twin.events.length, 'game')) + ' with no sponsor. Make it ' + esc(sp.name) + '’s ad there; it stays where it is in Drive.</div>'
          : '<label class="field">Name<input class="inp" data-sp-wiz="name" data-fid="sp-wiz-name" maxlength="100" value="' + esc(t.name || '') + '"></label>' +
            (video && !g.len ? '<label class="field">Length<input class="inp sm ef-len" data-sp-wiz="len" data-fid="sp-wiz-len" maxlength="10" placeholder=":30" value="' + esc(t.len || '') + '"><span class="hint">Drive hasn’t read it yet. Type it, or leave it blank.</span></label>' : '') +
            '<div class="muted" data-sp-wiz-where>' + esc(where) + '</div>');
      if (t.twin) { main = 'Make it ' + sp.name + '’s ad'; act = 'spWizGo'; }
    } else if (t.step === 3) {
      const W = SPON.wizHints(t, sp).words, from = W.find(w => w.copy === String(t.copy || '').trim());
      body = '<label class="field">Words the PA reads <span class="muted" style="font-weight:400">(leave it blank if there are none yet: Ad copy… on the ad adds them later)</span><textarea class="inp" rows="5" autofocus data-sp-wiz="copy" data-fid="sp-wiz-copy" maxlength="2000">' + esc(t.copy || '') + '</textarea></label>' +
        (from ? '<div class="note" data-sp-wiz-from>These are the words from “' + esc(from.from) + '”. Change them if this ad says something else.</div>' : '') +
        (W.some(w => w !== from) ? '<div class="stack" style="gap:4px"><span class="muted">Words from its other ads:</span>' + W.map((w, i) => w === from || i > 5 ? '' : '<div class="row sp-wiz-words"><button class="btn xs" data-act="spWizWords" data-i="' + esc(String(i)) + '" data-fid="sp-wiz-words-' + i + '">Use these</button><span class="grow"><b>' + esc(w.from) + '</b> <span class="muted">' + esc(w.copy.length > 140 ? w.copy.slice(0, 140) + '…' : w.copy) + '</span></span></div>').join('') + '</div>' : '');
    } else if (t.step === 6) {
      const n = SPON.wizGames(t, sp).length;
      body = '<div class="muted">Where “' + esc(t.name) + '” is loaded for its ' + esc(plural(n, 'game')) + '. You can change one game later in the Media Router.</div><div class="sp-put-list" data-sp-wiz-sys>' +
        sys.map(x => '<label class="check sp-wiz-opt"><input type="checkbox" data-change="spWizSys" data-sys="' + esc(x.key) + '"' + (t.sys[x.key] ? ' checked' : '') + '><span class="stack sp-wiz-optt"><span>' + esc(x.name) + '</span><span class="muted">' + esc([x.kind === x.name ? '' : x.kind, 'at ' + plural(x.games, 'game'), MACH.byHand(x) ? 'you load it by hand' : ''].filter(Boolean).join(' · ')) + '</span></span></label>').join('') + '</div>' + SPON.wizSum(t, sp);
      main = 'Add the ad' + (n ? ' on ' + plural(n, 'game') : ''); act = 'spWizGo';
    } else if (t.step === 5) {
      const P = SPON.wizSpots(t, sp), groups = {}, n = SPON.wizGames(t, sp).length;
      const pickOne = (v, label, sub) => '<label class="check sp-wiz-opt"><input type="radio" name="spWizWhere" data-change="spWizWhere" value="' + esc(v) + '"' + ((t.where || '') === v ? ' checked' : '') + '><span class="stack sp-wiz-optt"><span>' + esc(label) + '</span>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</span></label>';
      P.times.forEach(c => { (groups[c.group] = groups[c.group] || []).push(c); });
      body = '<div class="muted">Where “' + esc(t.name) + '” plays in the night. The run of show, its ad copy and the script check go by it.</div><div class="sp-put-list" data-sp-wiz-places>' +
        pickOne('', 'Where the app puts it', P.usual) +
        (P.rows.length ? '<div class="sp-put-g"><b>A row in the run of show</b></div>' + P.rows.map(r => pickOne('row:' + r.seg, r.seg, [r.named ? 'names ' + sp.name : 'no file yet', 'on ' + plural(r.games, 'game'), r.took ? 'plays “' + r.took + '” now' : ''].filter(Boolean).join(' · '))).join('') : '') +
        Object.keys(groups).map(k => '<div class="sp-put-g"><b>' + esc(k === 'During the game' ? 'A time in the game' : k) + '</b></div>' + groups[k].map(c => pickOne('when:' + c.when, c.label, c.sub)).join('')).join('') +
        '</div>' + (t.whenFrom && t.where === 'when:' + t.whenAt ? '<div class="muted" data-sp-wiz-when>Picked because “' + esc(t.whenFrom) + '” plays then.</div>' : '') + '<div class="note" data-sp-wiz-lands>' + SPON.wizLands(t, sp) + '</div>' + (sys.length ? '' : SPON.wizSum(t, sp));
      if (!sys.length) { main = 'Add the ad' + (n ? ' on ' + plural(n, 'game') : ''); act = 'spWizGo'; }
    } else {
      const ch = C.adGameChoices(M, { sponsor: sp.key, events: [] }), fits = ch.filter(c => c.fits), other = ch.filter(c => !c.fits);
      const others = SPON.wizOthers(t, sp);
      const line = c => '<label class="check sp-put-row"><input type="checkbox" data-change="spWizPick" data-event="' + esc(c.key) + '"' + (t.pick[c.key] ? ' checked' : '') + '><span class="tnum">' + esc(C.fmtDate(c.date)) + '</span><span>' + esc(c.name) + '</span><span class="muted">' + esc(c.type) + '</span></label>';
      body = '<div class="muted">' + esc(sp.name) + ': ' + esc(C.sponsorCovers(sp)) + '. Tick the games it plays at, or leave them for later.</div>' +
        (others.length ? '<label class="check sp-wiz-opt"><input type="checkbox" data-change="spWizReplace"' + (t.replace ? ' checked' : '') + ' data-fid="sp-wiz-replace"><span class="stack sp-wiz-optt"><span>It takes the place of ' + esc(others.map(a => '“' + a.name + '”').join(', ')) + '</span><span class="muted">On games still to come; the old file retires. Untick to keep both.</span></span></label>' : '') +
        '<div class="sp-put-list">' + (fits.length ? '<div class="sp-put-g"><b>Fits</b></div>' + fits.map(line).join('') : '<div class="muted">No game still to come fits its preferences.</div>') +
        (other.length ? '<details' + (fits.length ? '' : ' open') + '><summary>Other events (' + other.length + ')</summary>' + other.map(line).join('') + '</details>' : '') + '</div>';
    }
    UI.modal('<div class="modal-h"><div class="modal-t">Add media' + (sp ? ': ' + esc(sp.name) : '') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close"' + (t.busy ? ' disabled' : '') + '>' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sp-wiz="' + esc(String(t.step)) + '"><div class="muted sp-wiz-step">Step ' + t.step + ' of ' + steps.length + ' · ' + esc(steps[t.step - 1]) + '</div>' + body + (t.err ? '<div class="note bad" data-sp-wiz-err>' + esc(t.err) + '</div>' : '') + '</div>' +
      '<div class="modal-f">' + (t.step > 1 ? '<button class="btn" data-act="spWizBack" data-fid="sp-wiz-back"' + (t.busy ? ' disabled' : '') + '>' + icon('left', 'ico-sm') + 'Back</button>' : '') + '<span class="grow"></span><button class="btn" data-act="closeModal"' + (t.busy ? ' disabled' : '') + '>Cancel</button>' +
      '<button class="btn primary" data-act="' + esc(act) + '" data-fid="sp-wiz-go"' + (t.busy ? ' disabled' : '') + '>' + esc(t.busy || main) + '</button></div>', t.step >= 4 || t.busy ? { wide: t.step >= 4, sticky: !!t.busy } : undefined);
  },
  /** The sponsor's other ad files this year (what a new ad takes the place of). */
  wizOthers(t, sp) { return (SPON.idx()[sp.key] || []).filter(a => a.driveId && !a.retired && a.driveId !== (t.got || {}).id); },
  wizHints(t, sp) { return C.sponsorAdHints(App.M, sp, this.past(sp), { name: t.name, playsAs: C.sponsorAdPlaysAs((t.got || {}).mime) }); },
  /** The games it goes on: the ticked ones, and the ones its other ads give up to it. */
  wizGames(t, sp) {
    const out = Object.keys(t.pick).filter(k => t.pick[k]);
    if (t.replace) this.wizOthers(t, sp).forEach(a => a.upcoming.forEach(e => { if (out.indexOf(e.key) < 0) out.push(e.key); }));
    return out;
  },
  /** The systems at the picked games; t.sys keeps what he ticked, and starts as the app would do it. */
  wizSystems(t, sp) {
    const g = t.got || {}, L = C.sponsorAdSystems(App.M, sp, { events: this.wizGames(t, sp), mime: g.mime, web: g.web });
    L.forEach(x => { if (t.sys[x.key] === undefined) t.sys[x.key] = x.on; });
    return L;
  },
  /** What Add the ad will do, in one list. */
  wizSum(t, sp) {
    const g = t.got || {}, n = this.wizGames(t, sp).length, others = t.replace ? this.wizOthers(t, sp) : [], len = g.len || t.len;
    const li = [['File', '“' + t.name + '”' + (len ? ' (' + len + ')' : '') + (g.how === 'move' ? ', moved into ' + g.where : g.how === 'copy' ? ', copied into ' + g.where : g.how === 'there' ? ', in ' + g.where : '')],
      ['Words', String(t.copy || '').trim() ? 'go on the ad copy page' : 'none yet'], ['Games', n ? plural(n, 'game') + ' still to come' : 'none yet'], others.length ? ['Replaces', others.map(a => '“' + a.name + '”').join(', ')] : null].filter(Boolean);
    return '<dl class="sp-wiz-sum" data-sp-wiz-sum>' + li.map(x => '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl>';
  },
  wizSpots(t, sp) {
    const events = Object.keys(t.pick).filter(k => t.pick[k]), P = C.sponsorAdSpots(App.M, sp, { events }), list = C.videoNames(App.M.settings), words = C.aliasWordsFor(t.name);
    P.rows.forEach(r => { const old = C.aliasPut(list, { words, row: r.seg }).replaced; r.took = old ? old.words : ''; });
    const ok = [''].concat(P.rows.map(r => 'row:' + r.seg), P.times.map(c => 'when:' + c.when)); if (ok.indexOf(t.where || '') < 0) t.where = '';
    return P;
  },
  wizLands(t, sp) {
    const events = Object.keys(t.pick).filter(k => t.pick[k]), w = t.where || '', g = t.got || {};
    if (!events.length) return 'It’s on no game yet, so it has no place in a run of show until you put it on one.';
    const L = C.sponsorAdLands(App.M, sp, { name: t.name, mime: g.web ? '' : g.mime, len: g.len || t.len, copy: t.copy, events, keep: !t.replace, when: w.indexOf('when:') === 0 ? w.slice(5) : '', row: w.indexOf('row:') === 0 ? w.slice(4) : '' });
    return '<b>On the run of show:</b> ' + L.map(x => esc((events.length > 1 ? plural(x.games, 'game') + ' ' : '') + x.text)).join('; ') + '.';
  },
  /* ---- Copy ad from last year (1341) and Copy returning sponsors… */
  copyDraw() {
    const t = App.tmp.spCopy; if (!t) return;
    const n = t.items.filter(x => t.pick[x.i]).length;
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(t.title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sp-copy><p class="muted" style="margin:0;font-size:13px">Each ad comes back for ' + esc(App.M.year) + ' with its words, length and when it plays. A file is copied into this year’s Event files › Media (last year’s stays where it is). <b>Approved</b> starts unticked.</p>' +
      '<div class="sp-put-list">' + t.items.map(x => '<label class="check sp-put-row"><input type="checkbox" data-change="spCopyPick" data-i="' + esc(String(x.i)) + '"' + (t.pick[x.i] ? ' checked' : '') + '><span><b>' + esc(x.sponsor.name) + '</b>: ' + esc(x.ad.name) + '</span><span class="muted">' + esc([x.ad.playsAs, x.ad.len].filter(Boolean).join(' ') + (x.ad.already ? ' · already has an ad of that name' : '')) + '</span></label>').join('') + '</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="spCopyGo" data-fid="sp-copy-go"' + (n ? '' : ' disabled') + '>Copy ' + plural(n, 'ad') + '</button></div>', { wide: true });
  },

  /* ---- Import sponsors… (1345; was Add sponsors from a file…, 2.78.0: the one import window, R-98) */
  fileModal() {
    const t = App.tmp.spf; if (!t) return;
    let body = '', foot = IMPW.foot({});
    if (t.step === 'pick') {
      body = IMPW.pick({ kind: 'Sponsors', files: t.files, folder: t.folder, more: t.more, act: 'spFileRead', linkAct: 'spFileLink', busy: t.busy, error: t.error, filter: f => f.kind === 'csv' || f.kind === 'sheet' || f.kind === 'excel',
        note: 'Your sponsors file: a CSV, Google Sheet or Excel file with a <b>Name</b> column, and any of Kind, School, Contact, Email, Work Phone, Plays on, When, Active and Notes. A new sponsor doesn’t remind you of missing ads unless Plays on says Every game.' });
    } else if (t.step === 'busy') {
      body = IMPW.wait('Reading ' + (t.name || 'the file') + '…');
    } else if (t.step === 'tab') {
      body = IMPW.tabs({ name: t.name, tabs: t.tabs, act: 'spFileTab' }); foot = IMPW.foot({ back: 'spFile' });
    } else {
      const plan = t.plan, word = { new: 'New', fill: 'Fills in', same: 'Same' };
      const line = (it, i) => {
        const what = it.kind === 'fill' ? Object.keys(it.fields).map(f => f + ': “' + it.fields[f] + '”').concat(it.contactRows.map(c => 'contact ' + (c.Name || c.Email))).join('; ')
          : it.kind === 'new' ? [C.sponsorKindText(it.orgKind), it.school || 'both schools', it.playsOn, it.when ? 'plays ' + it.when : '', it.active === false ? 'Inactive' : '', it.schoolUnknown ? '“' + it.row.School + '” isn’t one of your schools: set it on its page' : '', it.contactRows.length ? plural(it.contactRows.length, 'contact') + ': ' + it.contactRows.map(c => c.Name || c.Email).join(', ') : ''].filter(Boolean).join(' · ') : 'already on your list';
        const box = it.kind === 'same' ? '<span style="width:20px"></span>' : '<label class="cbx"><input type="checkbox" data-change="spFilePick" data-i="' + esc(i) + '"' + (t.picks[i] ? ' checked' : '') + ' aria-label="Add ' + esc(it.row.Name) + '"></label>';
        return '<div class="ct-f-row ' + it.kind + '">' + box + tag(word[it.kind], it.kind === 'same' ? 'outline' : 'A') + '<div><b>' + esc(it.row.Name) + '</b>' + (what ? '<div class="muted" style="font-size:13px">' + esc(what) + '</div>' : '') + '</div></div>';
      };
      const on = plan.items.filter((it, i) => t.picks[i]), add = on.filter(it => it.kind === 'new').length, upd = on.length - add;
      body = IMPW.counts({ add, update: upd, left: t.dropped || 0 }) + '<p style="margin:0"><b>' + esc(t.name) + '</b>' + (t.tab ? ' › ' + esc(t.tab) : '') + ': ' + ['new', 'fill', 'same'].filter(k => plan.counts[k]).map(k => plural(plan.counts[k], { new: 'new sponsor', fill: 'to fill in', same: 'already there' }[k], { new: 'new sponsors', fill: 'to fill in', same: 'already there' }[k])).join(', ') + '. A sponsor you have already keeps what you typed; only its blanks fill in.</p>' +
        (t.dropped ? '<p class="muted" style="margin:0;font-size:13px" data-impw-left>Left out: ' + plural(t.dropped, 'row') + ' that name one of your students.</p>' : '') +
        '<div class="ct-f-list">' + plan.items.map(line).join('') + '</div>' + IMPW.land();
      foot = IMPW.foot({ back: 'spFile', why: 'Nothing to add: tick a sponsor, or everything here is already in the app.', go: { act: 'spFileApply', fid: 'sp-file-apply', label: C.importGoLabel(add, upd), disabled: !(add || upd) } });
    }
    UI.modal(IMPW.head('Import sponsors') + '<div class="modal-b stack">' + body + '</div>' + foot, { wide: true, tag: 'spf' });
  }
};

/* 2.91.0 (R-118 slice 8, 2328, 2329): Events › Sponsors, the page. Its title row's filled button is Put on every game that fits… while a game
 * that fits an Every game that fits sponsor is missing its ad (C.sponsorFillPlan), else New sponsor; the list and a sponsor's page are SPON's. */
Views['e-sponsors'] = {
  plan() { return C.sponsorFillPlan(App.M); },
  after() { if (document.querySelector('[data-bd-thumb]')) BOARD.thumbs(); },
  render() {
    const M = App.M, ro = App.readOnly(), sp = App.ui.sponsorKey && M.sponsorByKey[App.ui.sponsorKey];
    const plan = ro ? [] : this.plan(), games = {}; plan.forEach(r => { games[r.event.key] = 1; });
    const nG = Object.keys(games).length;
    const main = ro ? '' : plan.length ? '<button class="btn primary" data-act="spFill" data-fid="sp-fill" title="Every game still to come that fits a sponsor who reminds you, but is missing its ad">Put on every game that fits… (' + plan.length + ')</button>'
      : '<button class="btn primary" data-act="spNew" data-fid="sp-new-top">' + icon('plus', 'ico-sm') + 'New sponsor</button>';
    const lead = sp ? '' : plan.length ? '<div class="note warn row" data-sp-lead><span class="grow"><b>' + esc(plural(plan.length, 'ad') + ' missing') + '</b> from ' + esc(plural(nG, 'game') + ' that ' + (nG === 1 ? 'fits' : 'fit') + ' an Every game that fits sponsor. Put on every game that fits… adds them; nothing is saved until you save.') + '</span></div>' : '';
    return '<div class="page-head"><h1 class="page-title">Sponsors</h1><span class="grow"></span>' + (sp ? '' : main) + '</div>' + lead + SPON.section();
  }
};
Object.assign(Act, {
  /** 2.91.0 (2329): Put on every game that fits…: the gaps, all ticked; Add N ads makes the rows Put on games… makes (an unsaved change, Undo). */
  spFill() {
    const plan = Views['e-sponsors'].plan(); if (!plan.length || App.readOnly()) return;
    const pick = {}; plan.forEach(r => { pick[r.id] = true; });
    App.tmp.spFill = { pick }; SPON.fillDraw();
  },
  spFillPick(el) {
    const t = App.tmp.spFill; if (!t) return; t.pick[el.dataset.id] = el.checked;
    const n = Object.keys(t.pick).filter(k => t.pick[k]).length, b = $('#overlay [data-sp-fill-save]');
    if (b) { b.disabled = !n; b.textContent = 'Add ' + plural(n, 'ad'); }
    const w = $('#overlay [data-sp-fill-why]'); if (w) w.textContent = n ? '' : 'Tick a game to add its ad.';
  },
  spFillSave() {
    const t = App.tmp.spFill; if (!t) return;
    const plan = Views['e-sponsors'].plan().filter(r => t.pick[r.id]), byAd = {};
    plan.forEach(r => { (byAd[r.ad.key] = byAd[r.ad.key] || { ad: r.ad, keys: [] }).keys.push(r.event.key); });
    let rows = []; const taken = {};
    Object.keys(byAd).forEach(k => { rows = rows.concat(C.adOnPlan(App.M, byAd[k].ad, byAd[k].keys, taken).plans); });
    App.tmp.spFill = null; UI.closeModal(); if (!rows.length) return;
    const evs = []; rows.forEach(r => { if (evs.indexOf(r.ev) < 0) evs.push(r.ev); });
    evs.sort((a, b) => String((App.M.eventByKey[a] || {}).date).localeCompare(String((App.M.eventByKey[b] || {}).date)));
    BYEV.saveMany('Put sponsor ads on ' + plural(evs.length, 'game'), rows, true);
    const first = App.M.eventByKey[evs[0]];
    // DESIGN.md › Job chains, 19 (2330): Next: Media checks on the first of those games (its event page's Files tab).
    UI.toast(plural(rows.length, 'ad') + ' on ' + plural(evs.length, 'game') + '. Save to keep them.', '', 9000, [{ label: 'Undo', run: () => Store.undoStep() }].concat(first ? [{ label: 'Next: Media checks (' + C.fmtDate(first.date) + ')', run: () => Act.openEvent({ dataset: { event: first.key, etab: 'files' } }) }] : []));
  },

  /** 2.65.0 (1808): one line of Usual ad slots. Blank = none; the usual words = nothing stored. */
  usSlot(el) {
    const M = App.M, k = C.USUAL_SLOTS_KEY, v = C.usualSlotsValue(M.settings, el.dataset.id, el.value), row = Store.get('Settings', k);
    if (String(M.settings[k] || '') === v) return;
    Store.commit('Ad slot template', tx => row ? tx.patch('Settings', k, { Value: v }) : tx.put('Settings', { Setting: k, Value: v, Notes: 'Settings › Crews › Run of show › Ad slot template: only the lines you changed. Blank = the 2026 slots.' }));
  },
  usReset() {
    const k = C.USUAL_SLOTS_KEY; if (!Store.get('Settings', k)) return;
    Store.commit('Ad slot template: reset', tx => tx.patch('Settings', k, { Value: '' }));
    UI.toast('Reset to the 2026 slots.', '', 6000, { label: 'Undo' });
  },
  /** 2.69.0 (R-99): Video names. */
  _vnSave(list, what, more) {  // R-108 part 1: more(tx), one more change in the same commit (the Likely count)
    const k = C.VIDEO_NAMES_KEY, v = C.videoNamesValue(list), row = Store.get('Settings', k);
    if (String(App.M.settings[k] || '') === v) return false;  // bug-check: nothing placed, nothing counted
    Store.commit('Video aliases: ' + what, tx => { if (row) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: 'Settings › Crews › Run of show › Video aliases: words in a file name → the home band, cheer or team video (or not one of these), or a run of show row.' }); if (more) more(tx); });
    return true;
  },
  /** R-108 part 1 (3022): the season's count, as a step of the commit that places a file (likely: the Likely pick shown, or ''; chosen: what was saved). */
  _aliasCount(likely, chosen, claude) {  // R-108 part 2: claude, a card from Ask Claude
    return tx => {
      const k = C.ALIAS_COUNT_PREFIX + (App.viewYear || App.M.year), row = Store.get('Settings', k), v = C.aliasCountsAdd(App.M.settings[k], { likely: likely || '', chosen: chosen || '', claude: !!claude });
      if (row) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: 'Settings › Crews › Run of show › Video aliases: how often the Likely pick was right this school year (the app keeps it; no file names).' });
    };
  },
  /** 2.108.0 (R-124): set an entry's "is" from the pick's value (a kind, or row:<name>). One file per row (2670): another alias on that row asks once and goes. */
  async _vnIs(list, x, value) {
    if (String(value).indexOf('row:') !== 0) {
      const flat = w => String(w).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();  // bug-check: a kind's words stay one each, never dropped silently
      if (list.some(y => y !== x && !y.row && flat(y.words) === flat(x.words))) { UI.toast('That name is on the list already.', 'err'); return false; }
      delete x.row; x.kind = value; return true;
    }
    const name = String(value).slice(4), k = C.aliasRowKey(name), j = list.findIndex(y => y !== x && y.row && C.aliasRowKey(y.row) === k);
    if (j >= 0) {
      if (!await UI.confirm(name + ' plays ' + list[j].words, 'One file per row. Play ' + x.words + ' there instead? ' + list[j].words + ' comes off Video aliases.', 'Play ' + x.words)) return false;
      list.splice(j, 1);
    }
    delete x.kind; x.row = name; return true;
  },
  async vnAdd() {
    const w = $('[data-fid="vn-new"]'), kd = $('[data-fid="vn-new-kind"]'), words = String(w ? w.value : '').trim(); if (!words) { UI.toast('Type the words from the file name first.', 'err'); return; }
    const list = C.videoNames(App.M.settings);
    const flat = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!flat(words)) { UI.toast('Use letters or numbers from the file name.', 'err'); return; }
    const toRow = String(kd ? kd.value : '').indexOf('row:') === 0;  // bug-check: the same words may play on two rows; a kind's words stay one each
    if (!toRow && list.some(x => !x.row && flat(x.words) === flat(words))) { UI.toast('That name is on the list already.', 'err'); return; }
    if (list.length >= C.VIDEO_ALIAS_MAX) { UI.toast('Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names. Remove one first.', 'err'); return; }
    const x = { words }; if (!await Act._vnIs(list, x, kd ? kd.value : 'team')) return;  // 2.108.0 (R-124): a kind or a run of show row
    list.push(x); Act._vnSave(list, 'add ' + words); UI.render();
  },
  vnWords(el) {
    const list = C.videoNames(App.M.settings), i = +el.dataset.i, x = list[i]; if (!x) return; const v = String(el.value || '').trim();
    if (!v) { list.splice(i, 1); Act._vnSave(list, 'remove'); UI.render(); return; }
    const flat = w => String(w).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();  // bug-check: a rename never silently drops another line
    if (!flat(v) || (!x.row && list.some((y, j) => j !== i && !y.row && flat(y.words) === flat(v)))) { UI.toast(flat(v) ? 'That name is on the list already.' : 'Use letters or numbers from the file name.', 'err'); UI.render(); return; }
    x.words = v; Act._vnSave(list, 'change ' + v); UI.render();
  },
  async vnKind(el) { const list = C.videoNames(App.M.settings), x = list[+el.dataset.i]; if (!x) return; if (await Act._vnIs(list, x, el.value)) Act._vnSave(list, x.words); UI.render(); },
  vnDel(el) { const list = C.videoNames(App.M.settings), x = list[+el.dataset.i]; if (!x) return; list.splice(+el.dataset.i, 1); Act._vnSave(list, 'remove ' + x.words); UI.render(); UI.toast('Took “' + x.words + '” off Video aliases.', '', 6000, { label: 'Undo' }); },
  spFilter(el) { App.ui.spFilter = el.dataset.v; UI.render(); },
  spKind(el) { App.ui.spKind = el.dataset.v; UI.render(); },
  spOpen(el) { SPON.open(el.dataset.key); },
  spLogo(el) { if (!App.readOnly()) SPON.logoWin(el.dataset.key); },
  spLogoDel() { SPON.logoSet(App.tmp.spLogoKey, '', '', 'removed'); },
  spLogoPick() { const i = $('#overlay input[data-change="spLogoFile"]'); if (i) i.click(); },
  spLogoFile(el) { const f = el.files && el.files[0]; el.value = ''; if (f) SPON.logoFile(App.tmp.spLogoKey, f); },
  async spLogoLink() {
    const key = App.tmp.spLogoKey, v = String((($('#overlay [data-sp-logo-link]') || {}).value) || '').trim();
    if (!v) { SPON.logoWhy(key, 'Paste a link first.'); const b = $('#overlay [data-sp-logo-link]'); if (b) b.focus(); return; }
    if (/^https:\/\/(drive|docs)\.google\.com\//i.test(v)) {
      SPON.logoWhy(key, 'Reading the Drive file…');
      let r; try { r = await Api.logoSave({ url: v }); } catch (e) { r = { message: String(e.message || e) }; }
      if (!r || r.message || !r.id) { SPON.logoWhy(key, (r && r.message) || 'That file can’t be used.'); return; }
      SPON.logoSet(key, r.id, '', 'a Drive file'); return;
    }
    if (!C.logoLinkOk(v)) { SPON.logoWhy(key, 'Paste a link that starts with https://'); return; }
    SPON.logoSet(key, '', v, 'a link');
  },
  spBack() { SPON.open(''); },
  spNew() {
    const taken = new Set((App.M.sponsors || []).map(s => C.norm(s.name))); let name = 'New sponsor', n = 1; while (taken.has(C.norm(name))) name = 'New sponsor ' + (++n);  // 2.49.1: never two with one name
    const key = H.newKey('Sponsors'), row = C.sponsorRow(App.M, { key, name, now: App.now() });
    Store.commit('New sponsor', tx => tx.put('Sponsors', row));
    App.ui.spFilter = 'active'; App.ui.spKind = ''; App.tmp.setMore = Object.assign({}, App.tmp.setMore, { ['sp-details-' + key]: true }); SPON.open(key);
    setTimeout(() => { const x = $('[data-fid="sp-' + cssv(key) + '-name"]'); if (x) { x.focus(); x.select(); } }, 60);
  },
  /** Name, Kind, School, Notes, When, Plays On. A new name follows on its media rows and contacts (1351). */
  spField(el) {
    const key = el.dataset.key, k = el.dataset.k, cur = Store.get('Sponsors', key); if (!cur) return;
    let v = String(el.value || '');
    if (k === 'Name' || k === 'Notes' || k === 'When') v = C.noLeadSym(C.fileText(v)).slice(0, k === 'Notes' ? 400 : 80);
    if (k === 'Kind' && C.SPONSOR_KINDS.indexOf(v) < 0) v = 'Sponsor';
    if (k === 'Plays On' && C.PLAYS_ON.indexOf(v) < 0) v = C.PLAYS_ON[1];
    if (k === 'Name') {
      if (!v) { el.value = cur.Name || ''; UI.toast('A sponsor needs a name.', 'err'); return; }
      const twin = (App.M.sponsors || []).find(s => s.key !== key && C.norm(s.name) === C.norm(v));
      if (twin) { el.value = cur.Name || ''; UI.toast('“' + twin.name + '” is already on your list.', 'err', 6000); return; }
    }
    if (String(cur[k] || '') === v) return;
    const more = k === 'Name' ? C.sponsorRenameOps(App.M, key, v) : [], p = { [k]: v, 'Updated At': App.now() };
    Store.commit((k === 'Name' ? 'Rename sponsor: ' : 'Sponsor ' + k + ': ') + v, tx => { tx.patch('Sponsors', key, p); more.forEach(o => tx.patch(o.table, o.key, o.fields)); });
  },
  spEvery(el) {
    const key = el.dataset.key, cur = Store.get('Sponsors', key); if (!cur) return;
    const v = el.checked ? C.PLAYS_ON[0] : C.PLAYS_ON[1]; if (String(cur['Plays On'] || '') === v) return;
    Store.commit(el.checked ? 'Sponsor: remind me when a game is missing its ad' : 'Sponsor: no reminder for missing ads', tx => tx.patch('Sponsors', key, { 'Plays On': v, 'Updated At': App.now() }));
  },
  spRouter(el) {
    const ad = el.dataset.ad, x = BYEV.mediaList().find(m => (m.from && m.from.ad === ad) || (m.ad && m.ad.key === ad));
    if (!x) { UI.toast('Couldn’t find that ad in the Media Router.', 'err'); return; }
    const s = BYEV.st(); s.q = x.label; s.kind = 'all'; s.off = false; s.only = false; s.sel = x.id;
    UI.goTo({ tab: 'e-byevent', ui: { byevSort: BYEV.sort() === 'playback' ? 'venue' : BYEV.sort() }, to: '[data-byev-media="' + cssv(x.id) + '"]' });
  },
  spType(el) {
    const key = el.dataset.key, sp = App.M.sponsorByKey[key]; if (!sp) return;
    let list = sp.types.filter(t => C.norm(t) !== C.norm(el.dataset.type)); if (el.checked) list.push(el.dataset.type);
    const types = Object.keys(App.M.types); list.sort((a, b) => types.indexOf(a) - types.indexOf(b));
    Store.commit('Sponsor event types: ' + (list.join(', ') || 'every game type'), tx => tx.patch('Sponsors', key, { 'Event Types': list.join('; '), 'Updated At': App.now() }));
  },
  spSeason(el) {
    const md = el.value ? C.sponsorMd(el.value) : '';
    if (el.value && !md) { UI.toast('Pick a day.', 'err'); return; }
    Store.commit('Sponsor ' + el.dataset.k + ': ' + (md || 'blank'), tx => tx.patch('Sponsors', el.dataset.key, { [el.dataset.k]: md, 'Updated At': App.now() }));
  },
  /** Active / Inactive (1340): going Inactive with its ad on games still to come asks first. */
  async spActive(el) {
    const key = el.dataset.key, sp = App.M.sponsorByKey[key]; if (!sp) return;
    if (el.checked) { Store.commit('Sponsor active: ' + sp.name, tx => tx.patch('Sponsors', key, { Active: true, 'Updated At': App.now() })); return; }
    const ups = C.sponsorUpcomingRows(App.M, sp);
    if (!ups.length) { Store.commit('Sponsor inactive: ' + sp.name, tx => tx.patch('Sponsors', key, { Active: false, 'Updated At': App.now() })); return; }
    const games = Array.from(new Set(ups.map(u => u.event.key))).length;
    App.tmp.spOff = { key };
    UI.modal('<div class="modal-h"><div class="modal-t">Make ' + esc(sp.name) + ' inactive?</div></div><div class="modal-b"><p style="margin:0">Its ad is on ' + plural(games, 'game') + ' still to come: ' + esc(Array.from(new Set(ups.map(u => C.fmtDate(u.event.date, { weekday: false }) + ' ' + u.event.name))).join(', ')) + '. Remove it from those games, or leave it on them?</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><span class="grow"></span><button class="btn" data-act="spOffGo" data-v="leave">Leave them</button><button class="btn primary" data-act="spOffGo" data-v="take" autofocus>Remove it from ' + plural(games, 'game') + '</button></div>');
    UI.render();
  },
  spOffGo(el) {
    const t = App.tmp.spOff, sp = t && App.M.sponsorByKey[t.key]; App.tmp.spOff = null; UI.closeModal(); if (!sp) return;
    const take = el.dataset.v === 'take', ups = take ? C.sponsorUpcomingRows(App.M, sp) : [], off = new Set(); if (take) C.sponsorAds(App.M, sp).forEach(a => C.adGoneKeys(App.M, a, App.M.now.slice(0, 10)).forEach(k => off.add(k)));
    const used = [], past = !take ? [] : C.sponsorAds(App.M, sp).reduce((x, a) => x.concat(C.adPastRows(App.M, a, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now())), []);  // a group's games already played keep it
    Store.commit('Sponsor inactive: ' + sp.name + (take ? ' (off ' + plural(ups.length, 'game') + ')' : ''), tx => { tx.patch('Sponsors', t.key, { Active: false, 'Updated At': App.now() }); off.forEach(k => tx.del('Event Files', k)); past.forEach(r => tx.put('Event Files', r)); });
    UI.toast(sp.name + ' is inactive' + (take ? ' and off ' + plural(ups.length, 'game') : '') + '. Save to keep it.', '', 7000, { label: 'Undo', run: () => Store.undoStep() });
  },
  spDel(el) { const r = Store.get('Sponsors', el.dataset.key); Store.commit('Remove sponsor' + (r ? ': ' + r.Name : ''), tx => tx.del('Sponsors', el.dataset.key)); SPON.open(''); UI.toast('Removed. Undo brings it back.', '', 6000, { label: 'Undo', run: () => Store.undoStep() }); },
  spContactAdd(el) {
    const sp = App.M.sponsorByKey[el.dataset.key]; if (!sp) return;
    const key = H.newKey('Contacts'), row = { 'Contact Key': key, Name: '', Title: 'Other', School: '', Email: '', 'Work Phone': '', 'Event Type': '', Events: '', Sponsor: sp.name, Dates: false, Files: false, 'Check Each Year': false, 'Checked For': App.M.year, Active: true, Source: '', Notes: '', 'Updated At': App.now() };
    Store.commit('Add contact for ' + sp.name, tx => tx.put('Contacts', row));
    setTimeout(() => { const x = $('[data-fid="ct-' + cssv(key) + '-name"]'); if (x) x.focus(); }, 60);
  },
  /* ---- ads (1332, 1333) */
  spAdAttach(el) { App.tmp.spAd = { sponsor: el.dataset.key }; const i = $('input[type="file"][data-change="spAdFile"]'); if (i) i.click(); },
  spAdReplace(el) { App.tmp.spAd = { replace: el.dataset.key }; const i = $('input[type="file"][data-change="spAdFile"]'); if (i) i.click(); },
  async spAdFile(el) {
    const f = el.files && el.files[0], want = App.tmp.spAd || {}; el.value = ''; App.tmp.spAd = null; if (!f) return;
    const got = await FILES.read(f); if (!got) return;
    const own = String(f.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    if (want.replace) {
      const row = Store.get('Event Files', want.replace); if (!row) return;
      const r = await FILES.save({ year: row['School Year'] || App.M.year, name: row.Sponsor || '', sponsor: row['Sponsor Key'] || '', kind: 'Media', mime: got.mime, data: got.data, own: row.Name || own }, 'Saving the new version in Google Drive…'); if (!r) return;
      const games = RETIRE.replaceAd(want.replace, Object.assign({ mime: got.mime }, r));  // Q-053: the games already played keep the old file, which retires by itself
      UI.toast('New version saved' + (r.where ? ' in ' + r.where : '') + (games ? ', on ' + plural(games, 'game') + ' still to come' : '') + '. Save to keep it.', '', 9000);
      return;
    }
    const sp = App.M.sponsorByKey[want.sponsor]; if (!sp) return;
    const m = C.sponsorFileMatch(App.M, sp, { name: own });  // R-181 (decision 3883): a file of the same name already on games: asked before anything is saved in Drive
    if (m) { const how = await Act._spAdTwinAsk(sp, m); if (!how) return; if (how === 'use') { Act._spAdLinkGame(sp, m.item); return; } }
    const r = await FILES.save({ year: App.M.year, name: sp.name, sponsor: sp.key, kind: 'Media', mime: got.mime, data: got.data, own: own || sp.name }); if (!r) return;
    const nk = Act._spAdAdd(sp, { name: own || sp.name, driveId: r.id, link: r.url, playsAs: /^video\//.test(got.mime) ? 'Video' : /^image\/|pdf/.test(got.mime) ? 'Graphic' : '' });
    if (r.where) UI.toast('Saved in ' + r.where + '. Save to keep the ad.', '', 8000);
    if (nk) RETIRE.newAd(App.M.sponsorByKey[sp.key], nk);  // Q-053: the old ad retires by itself
  },
  /** Add media…: on a sponsor (data-key), or from the list with no sponsor yet (t.any: the first step asks, or the file's name says). */
  spWiz(el) {
    const key = el.dataset.key || '', sp = App.M.sponsorByKey[key]; if ((key && !sp) || App.readOnly()) return;
    App.tmp.spWiz = { sponsor: key, any: !sp, step: 1, url: '', name: '', len: '', got: null, twin: null, err: '', busy: '' };
    Act._spWizFresh(App.tmp.spWiz); SPON.wizDraw();
  },
  /** The answers that go by the sponsor and the file start over when either changes. */
  _spWizFresh(t) { Object.assign(t, { copy: '', copied: false, pick: {}, where: '', placed: false, whenAt: '', whenFrom: '', replace: true, sys: {}, len: '' }); },
  _spWizKeep() {
    const t = App.tmp.spWiz; if (!t) return null;
    $$('#overlay [data-sp-wiz]').forEach(x => { const f = x.dataset.spWiz; if (['url', 'sponsor', 'name', 'len', 'copy'].indexOf(f) >= 0) t[f] = x.value; });
    return t;
  },
  spWizWords(el) { const t = Act._spWizKeep(), sp = t && App.M.sponsorByKey[t.sponsor], w = sp && SPON.wizHints(t, sp).words[+el.dataset.i]; if (!w) return; t.copy = w.copy; SPON.wizDraw(); },
  spWizReplace(el) { const t = App.tmp.spWiz; if (t) t.replace = el.checked; },
  spWizSys(el) { const t = App.tmp.spWiz; if (t) t.sys[el.dataset.sys] = el.checked; },
  spWizBack() { const t = Act._spWizKeep(); if (!t || t.busy || t.step < 2) return; t.err = ''; t.step--; if (t.step === 1 && t.guessed) { t.sponsor = ''; t.guessed = false; } SPON.wizDraw(); },
  spWizPick(el) {
    const t = App.tmp.spWiz; if (!t) return; t.pick[el.dataset.event] = el.checked;
  },
  spWizWhere(el) {
    const t = App.tmp.spWiz, sp = t && App.M.sponsorByKey[t.sponsor]; if (!sp || !el.checked) return; t.where = el.value;
    const n = $('#overlay [data-sp-wiz-lands]'); if (n) n.innerHTML = SPON.wizLands(t, sp);
  },
  async spWizNext() {
    const t = Act._spWizKeep(); if (!t || t.busy) return;
    const M = App.M; let sp = M.sponsorByKey[t.sponsor]; if (!sp && t.step > 1) { SPON.wizDraw(); return; }
    const no = msg => { t.busy = ''; t.err = msg; SPON.wizDraw(); }, call = async f => { let r; try { r = await f(); } catch (e) { r = { message: String(e.message || e) }; } return App.tmp.spWiz === t ? r || {} : null; };
    t.err = '';
    if (t.step === 1) {
      const u = String(t.url || '').trim(), drive = /^https:\/\/(drive|docs)\.google\.com\//i.test(u);
      if (!u) return no('Paste the link of the file first.');
      if (!drive && !C.isWebLink(u)) return no('Paste a link that starts with https://');
      if (drive) { t.busy = 'Reading the file…'; SPON.wizDraw(); }
      if (!sp) {
        let nm = C.linkName(u);
        if (drive) { const f = await call(() => Api.eventFileSave({ url: u, kind: 'Media' })); if (!f) return; if (!f.id) return no(f.message || 'The file couldn’t be read. Check the link.'); nm = f.name; }
        sp = C.sponsorOfFile(M, nm); if (!sp) return no('“' + nm + '” doesn’t say which sponsor it’s for. Pick whose it is.');
        t.sponsor = sp.key; t.guessed = true;
      }
      let got;
      if (drive) {
        const r = await call(() => Api.sponsorAdRoute({ url: u, sponsor: sp.key, sponsorName: sp.name, sponsorKind: sp.kind, year: M.year })); if (!r) return;
        if (!r.id) return no(r.message || 'The file couldn’t be read. Check the link.');
        if (Store.rows('Event Files').some(x => x['Sponsor Key'] === sp.key && x['Drive ID'] === r.id && x['School Year'] === M.year)) return no('That file is already one of ' + sp.name + '’s ads.');
        got = r;
      } else got = { web: true, url: u, name: C.linkName(u) };
      const m = C.sponsorFileMatch(App.M, sp, drive ? { driveId: got.id } : { link: u }), same = sp.key + '|' + (got.id || u);
      if (t.of !== same) { t.of = same; Act._spWizFresh(t); t.name = drive ? C.sponsorAdName(sp, got.name) : got.name; }  // Back and Next keep what he typed
      t.busy = ''; t.got = got; t.twin = m && m.sure ? m.item : null;
    } else if (t.step === 2) {
      if (!C.cleanText(C.fileText(t.name))) return no('An ad needs a name.');
      const len = C.adLength(t.len); if (len === null) return no('Type a length like :30 or 1:15.');
      t.len = len;
      if (!t.copied) { t.copied = true; const w = SPON.wizHints(t, sp).words.find(x => x.auto); if (w) t.copy = w.copy; }
    } else if (t.step === 4 && !t.placed) {
      t.placed = true; const h = SPON.wizHints(t, sp);
      if (h.when && C.sponsorAdSpots(M, sp, { events: Object.keys(t.pick).filter(k => t.pick[k]) }).times.some(c => c.when === h.when)) { t.where = 'when:' + h.when; t.whenAt = h.when; t.whenFrom = h.whenFrom; }
    }
    t.step = Math.min(6, t.step + 1); SPON.wizDraw();
  },
  async spWizGo() {
    const t = Act._spWizKeep(); if (!t || t.busy || !t.got) return;
    const M = App.M, sp = M.sponsorByKey[t.sponsor]; if (!sp) { SPON.wizDraw(); return; }
    if (t.twin) { App.tmp.spWiz = null; UI.closeModal(); Act._spAdLinkGame(sp, t.twin); return; }
    let r = t.got;
    const w = t.where || '', row = w.indexOf('row:') === 0 ? w.slice(4) : '', when = w.indexOf('when:') === 0 ? w.slice(5) : '';
    const alias = row ? C.aliasPut(C.videoNames(M.settings), { words: C.aliasWordsFor(t.name), row }) : null;
    if (alias && alias.list.length > C.VIDEO_ALIAS_MAX) { t.err = 'Video aliases holds ' + C.VIDEO_ALIAS_MAX + ' names. Remove one in Settings › Crews › Run of show, or pick Where the app puts it.'; SPON.wizDraw(); return; }
    if (!r.web) {
      t.err = ''; t.busy = r.how === 'copy' ? 'Copying the file…' : 'Putting the file in its place…'; SPON.wizDraw();
      try { r = await Api.sponsorAdRoute({ url: t.url, sponsor: sp.key, sponsorName: sp.name, sponsorKind: sp.kind, year: M.year, name: t.name, go: true }); } catch (e) { r = { message: String(e.message || e) }; }
      if (App.tmp.spWiz !== t) return;
      t.busy = '';
      if (!r || !r.id) { t.err = (r && r.message) || 'The file wasn’t added.'; SPON.wizDraw(); return; }
    }
    const events = Object.keys(t.pick).filter(k => t.pick[k]), used = [], asked = SPON.wizSystems(t, sp).map(x => x.key), systems = asked.filter(k => t.sys[k]);
    const rows = C.sponsorAdNewRows(App.M, sp, { name: t.name, driveId: r.web ? '' : r.id, link: r.url, mime: r.mime, len: r.len || t.len, copy: t.copy, events, when }, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now());
    App.tmp.spWiz = null; UI.closeModal();
    const s0 = Store.undoSeq || 0, vk = C.VIDEO_NAMES_KEY, vv = alias ? C.videoNamesValue(alias.list) : '';
    Store.commit('Add ad for ' + sp.name + ': ' + rows[0].Name + (rows.length > 1 ? ' (on ' + plural(rows.length - 1, 'game') + ')' : ''), tx => {
      rows.forEach(x => tx.put('Event Files', x));
      if (alias) { if (tx.get('Settings', vk)) tx.patch('Settings', vk, { Value: vv }); else tx.put('Settings', { Setting: vk, Value: vv, Notes: '' }); }
    });
    const did = r.web ? '' : r.how === 'move' ? ', moved into ' + r.where : r.how === 'copy' ? ', copied into ' + r.where : '';
    if (t.replace) RETIRE.newAd(App.M.sponsorByKey[sp.key], rows[0]['File Key'], { systems: asked, off: asked.length > 0 && !systems.length });  // the old ad comes off every system he was asked about, ticked for the new one or not
    const made = SPON.ad(rows[0]['File Key']), P = systems.length && made ? C.sponsorAdPlay(App.M, made.adKey, made.upcoming.map(e => e.key), systems) : { plans: [], n: 0, no: 0 };
    if (P.plans.length) BYEV.saveMany('Play “' + rows[0].Name + '” on ' + plural(P.plans.length, 'game'), P.plans);
    const nSteps = Math.min((Store.undoSeq || 0) - s0, Store.undo.length);
    if (nSteps > 1) { const steps = Store.undo.splice(Store.undo.length - nSteps); Store.undo.push({ label: steps[0].label, changes: steps.reduce((a, t) => a.concat(t.changes), []) }); }
    const ad = rows[0]['Ad Key'], acts = [{ label: 'Undo', run: () => Store.undoStep() }];
    if (!r.web) acts.push({ label: 'Next: In the Media Router', run: () => Act.spRouter({ dataset: { ad } }) });
    const at = row ? ' It plays on the run of show row “' + row + '”.' : when ? ' It plays at ' + when + '.' : '';
    const names = systems.map(k => (App.M.boardByKey[k] || {}).name).filter(Boolean), on = (P.n ? ' It’s on ' + names.join(' and ') + '.' : '') + (P.no ? ' ' + plural(P.no, 'game') + ' couldn’t take it on a playback system: ' + P.why : '');
    UI.toast('Added “' + rows[0].Name + '”' + did + (rows.length > 1 ? ', on ' + plural(rows.length - 1, 'game') : '') + '.' + at + on + ' Save to keep it.', P.no ? 'err' : '', 9000, acts);
  },
  spAdRead(el) {
    const sp = App.M.sponsorByKey[el.dataset.key]; if (!sp) return;
    const key = Act._spAdAdd(sp, { name: sp.name + ' read', playsAs: 'Read' });
    if (key) setTimeout(() => Act.efAdCopy({ dataset: { key } }), 0);
  },
  /** R-181 (row 24u): the same file is already on games with no sponsor: it becomes the ad (one item, no second row). Returns its row's key on the sponsor. */
  _spAdLinkGame(sp, item) {
    const used = [], r = C.adSponsorOps(App.M, item.rows[0], sp, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now());
    Store.commit('Ad for ' + sp.name + ': ' + (item.name || 'ad') + ' (already on ' + plural(item.events.length, 'game') + ')', tx => { r.patches.forEach(p => tx.patch('Event Files', p.key, p.fields)); if (r.put) tx.put('Event Files', r.put); r.del.forEach(k => tx.del('Event Files', k)); });
    UI.toast('“' + (item.name || 'The file') + '” was already on ' + plural(item.events.length, 'game') + ': it’s now ' + sp.name + '’s ad there too. Save to keep it.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
    return r.put ? r.put['File Key'] : '';
  },
  /** R-181 (decision 3883): a file with the same name is on games with no sponsor. 'use' (Use that one), 'both' (Keep both) or '' (closed). */
  async _spAdTwinAsk(sp, m) {
    const evs = m.item.events.map(k => App.M.eventByKey[k]).filter(Boolean).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const list = evs.slice(0, 3).map(e => C.fmtDate(e.date, { weekday: false }) + ' ' + e.name).join(', ') + (evs.length > 3 ? ', …' : '');
    App.tmp.spTwinBoth = false;
    const p = UI.confirm('Use the file already on ' + plural(evs.length, 'game') + '?', '“' + m.item.name + '” is already on ' + plural(evs.length, 'game') + ' (' + list + ') with no sponsor. Use that one, so ' + sp.name + ' and its games share one ad? Keep both adds this file as a second, separate ad.', 'Use that one');
    const f = $('#overlay .modal-f [data-act="modalYes"]'); if (f) f.insertAdjacentHTML('beforebegin', '<button class="btn" data-act="spTwinBoth" data-fid="sp-twin-both">Keep both</button>');
    const ok = await p;
    return ok ? 'use' : App.tmp.spTwinBoth ? 'both' : '';
  },
  spTwinBoth() { App.tmp.spTwinBoth = true; Act.modalNo(); },
  _spAdAdd(sp, o) {
    const same = o.driveId && Store.rows('Event Files').find(x => x['Sponsor Key'] === sp.key && x['Drive ID'] === o.driveId && x['School Year'] === App.M.year);
    if (same) { UI.toast('That file is already one of ' + sp.name + '’s ads.', 'err'); return ''; }
    const m = C.sponsorFileMatch(App.M, sp, o); if (m && m.sure) return Act._spAdLinkGame(sp, m.item);  // R-181: the same Drive file or link is already on games: it becomes the ad
    const key = H.newKey('Event Files'), row = C.adRow(App.M, sp, Object.assign({ key, year: App.M.year, now: App.now() }, o));
    Store.commit('Add ad for ' + sp.name + ': ' + row.Name, tx => tx.put('Event Files', row));
    return key;
  },
  spAdName(el) {
    const v = C.cleanText(C.fileText(el.value)).slice(0, 120), copies = SPON.copies(el.dataset.key); if (!copies.length) return;
    if (!v) { el.value = copies[0].Name || ''; UI.toast('An ad needs a name.', 'err'); return; }
    if (copies.every(c => c.Name === v)) return;
    Store.commit('Rename ad: ' + v, tx => copies.forEach(c => tx.patch('Event Files', c['File Key'], { Name: v })));
  },
  async spAdDel(el) {
    const copies = SPON.copies(el.dataset.key); if (!copies.length) return;
    const games = copies.filter(c => c['Event Key']).length;
    if (games && !await UI.confirm('Remove “' + (copies[0].Name || 'this ad') + '”?', 'It’s on ' + plural(games, 'game') + '. Remove takes it off the sponsor and every game; the file stays in Google Drive.', 'Remove', 'danger')) return;
    const ad = SPON.ad(el.dataset.key), gone = new Set(copies.map(c => c['File Key']).concat(C.adGoneKeys(App.M, ad, '')));
    Store.commit('Remove ad: ' + (copies[0].Name || 'ad'), tx => gone.forEach(k => tx.del('Event Files', k)));
    UI.toast('Removed. The file stays in Google Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** Choose games on an ad: the picker below, on this ad. */
  spPickAd(el) {
    const a = SPON.ad(el.dataset.key); if (!a) return;
    SPON.pick(App.M.sponsorByKey[a.sponsor], SPON.idx()[a.sponsor] || []); App.tmp.spPick.ad = a.key; UI.render();
    const s = $('[data-sp-sec="pick"]'); if (s) { s.scrollIntoView({ block: 'start', behavior: 'smooth' }); const b = $('input, button, select', s); if (b) b.focus({ preventScroll: true }); }
  },
  spPickMedia(el) { App.tmp.spPick.ad = el.value; UI.render(); },
  spPickSchool(el) { App.tmp.spPick.school = el.dataset.v; UI.render(); },
  spPickType(el) { App.tmp.spPick.type = el.value; UI.render(); },
  spPickView(el) { App.tmp.spPick.view = el.dataset.v; UI.render(); },
  _spPick() { const sp = App.M.sponsorByKey[App.ui.sponsorKey]; return sp ? SPON.pick(sp, SPON.idx()[sp.key] || []) : null; },
  spPickGame(el) { const p = Act._spPick(); if (p) SPON.setGames(p.ad.key, [el.dataset.event], el.checked); },
  spPickDay(el) { const p = Act._spPick(), L = p ? p.P.games.filter(g => g.date === el.dataset.date) : []; if (L.length) { const on = !L.every(g => g.has); SPON.setGames(p.ad.key, L.filter(g => g.has !== on).map(g => g.key), on); } },
  spPickAll() { const p = Act._spPick(); if (p) SPON.setGames(p.ad.key, p.P.games.filter(g => !g.has).map(g => g.key), true); },
  spPickNone() { const p = Act._spPick(); if (p) SPON.setGames(p.ad.key, p.P.games.filter(g => g.has).map(g => g.key), false); },
  spPickBare() { const p = Act._spPick(); if (p) SPON.setGames(p.ad.key, p.P.games.filter(g => g.has).map(g => g.key), true); },
  spGameOff(el) { SPON.setGames(el.dataset.key, [el.dataset.event], false); },
  /** R-181 part 2 (row 24u): Make it <sponsor>'s ad on a file of On games, not linked yet (joins its ad of the same name when there is one). */
  spLink(el) {
    const sp = App.M.sponsorByKey[el.dataset.key]; if (!sp) return;
    const it = C.sponsorUnlinked(App.M, sp).find(x => x.id === el.dataset.id); if (!it) return;
    const used = [], r = C.sponsorLinkOps(App.M, sp, it.id, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now()); if (!r) return;
    Store.commit('Ad for ' + sp.name + ': ' + (it.name || 'ad') + ' (on ' + plural(it.events.length, 'game') + ')', tx => { r.patches.forEach(p => tx.patch('Event Files', p.key, p.fields)); if (r.put) tx.put('Event Files', r.put); r.del.forEach(k => tx.del('Event Files', k)); });
    UI.toast('“' + (it.name || 'The file') + '” is now ' + sp.name + '’s ad on ' + plural(it.events.length, 'game') + '. Save to keep it.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  },
  spPrint(el) {
    const sp = App.M.sponsorByKey[el.dataset.key]; if (!sp) return;
    const items = C.sponsorAds(App.M, sp).filter(a => a.copy).map(a => ({ name: sp.name, len: a.len, when: a.when, copy: a.copy }));
    if (!items.length) { UI.toast('No ad copy yet.'); return; }
    FILES.printHtml(C.adCopyHtml(items, { game: App.M.year, title: 'Ad copy - ' + sp.name }));
  },
  /** Copy ad from last year (1341), one sponsor or every returning one. */
  spCopy(el) { Act._spCopyOpen([App.M.sponsorByKey[el.dataset.key]].filter(Boolean), 'Copy ad from last year'); },
  spReturning() { Act._spCopyOpen(SPON.returning(SPON.idx()), 'Copy returning sponsors'); },
  _spCopyOpen(sps, title) {
    if (SPON._copying) { UI.toast('Still copying last year’s ads. Try again when it’s done.', 'err'); return; }  // 2.61.1 (bug-check): twice would copy each file twice
    const M = App.M, idx = SPON.idx(), items = [];
    sps.forEach(sp => C.sponsorCopyPlan(M, sp, SPON.past(sp), idx).ads.forEach(ad => items.push({ i: items.length, sponsor: sp, ad })));
    if (!items.length) { UI.toast('There’s no ad from ' + C.sponsorPrevYear(M.year) + ' to copy.'); return; }
    const pick = {}; items.forEach(x => { pick[x.i] = !x.ad.already; });
    App.tmp.spCopy = { title, items, pick }; SPON.copyDraw();
  },
  spCopyPick(el) { const t = App.tmp.spCopy; if (!t) return; t.pick[el.dataset.i] = el.checked; SPON.copyDraw(); },
  async spCopyGo() {
    const t = App.tmp.spCopy; if (!t) return;
    const want = t.items.filter(x => t.pick[x.i]); if (!want.length) return;
    const files = want.filter(x => x.ad.driveId).map(x => ({ id: x.ad.driveId, name: x.ad.name }));
    UI.closeModal(); App.tmp.spCopy = null;
    let got = { files: [] };
    if (files.length) {
      SPON._copying = true;
      const wait = UI.toast('Copying ' + plural(files.length, 'file') + ' into this year’s Media folder…', '', 60000);
      try { got = await Api.sponsorAdCopy({ year: App.M.year, files }); } catch (e) { got = { files: [], message: String(e.message || e) }; } finally { if (wait) wait.remove(); SPON._copying = false; }
    }
    const byFrom = {}; (got.files || []).forEach(f => { byFrom[f.from] = f; });
    const used = [], rows = [], failed = [];
    want.forEach(x => {
      const sp = App.M.sponsorByKey[x.sponsor.key]; if (!sp) return;
      const g = x.ad.driveId ? byFrom[x.ad.driveId] : {};
      if (x.ad.driveId && (!g || !g.id)) { failed.push(x.ad.name + (g && g.message ? ' (' + g.message + ')' : '')); return; }
      const k = H.newKey('Event Files', used); used.push(k);
      rows.push(C.adCopiedRow(App.M, sp, x.ad, g, k, App.now()));
    });
    if (rows.length) Store.commit('Copy ' + plural(rows.length, 'ad') + ' from ' + C.sponsorPrevYear(App.M.year), tx => rows.forEach(r => tx.put('Event Files', r)));
    UI.toast((rows.length ? plural(rows.length, 'ad') + ' copied' + (got.where ? ' (files in ' + got.where + ')' : '') + '. Tick the games they play at. Save to keep them.' : '') + (failed.length ? ' Not copied: ' + failed.join(', ') + '.' : '') + (got.message ? ' ' + got.message : ''), failed.length || got.message ? 'err' : '', 10000);
  },
  /* ---- Import sponsors… (1345; 2.78.0 the one import window) */
  async spFile() {
    App.tmp.spf = { step: 'pick', busy: true }; SPON.fileModal();
    const mine = App.tmp.spf;
    try { const r = await Api.importFiles(); if (App.tmp.spf !== mine || !UI.modalIs('spf')) return; App.tmp.spf = { step: 'pick', files: r.files || [], folder: r.folder, more: r.more }; }
    catch (e) { if (App.tmp.spf !== mine) return; if (!UI.modalIs('spf')) { App.tmp.spf = null; UI.toast(e.message || String(e), 'err', 8000); return; } App.tmp.spf = { step: 'pick', error: 'Couldn’t open PiRaiders Imports: ' + (e.message || e) }; }  // 2.61.1: another window open by then stays
    SPON.fileModal();
  },
  spFileRead(el) { const id = el.dataset.id, f = ((App.tmp.spf && App.tmp.spf.files) || []).find(x => x.id === id); Act._spRead({ id }, f ? f.name : ''); },
  spFileLink() { const url = IMPW.link(); if (url) Act._spRead({ url }, url); },
  spFileTab(el) { const t = App.tmp.spf; if (t && t.src) Act._spRead(Object.assign({}, t.src, { tab: el.dataset.tab }), t.name); },
  async _spRead(src, name) {
    App.tmp.spf = Object.assign({}, App.tmp.spf, { step: 'busy', name: name || '' }); SPON.fileModal();
    const mine = App.tmp.spf;
    try {
      const r = await Api.sponsorsRead(src); if (App.tmp.spf !== mine || !UI.modalIs('spf')) return;
      if (r.needTab) { App.tmp.spf = Object.assign({}, mine, { step: 'tab', src, name: r.name, tabs: r.tabs || [] }); SPON.fileModal(); return; }
      const plan = C.sponsorFilePlan(App.M, r.rows || []), picks = {};
      plan.items.forEach((it, i) => { if (it.kind !== 'same') picks[i] = true; });
      App.tmp.spf = { step: 'check', name: r.name, tab: r.tab || '', fileId: IMPW.fileId(r, src), link: !!r.link, plan, picks, dropped: r.dropped || 0 };
    } catch (e) { if (App.tmp.spf !== mine) return; App.tmp.spf = Object.assign({}, mine, { step: 'pick' }); if (UI.modalIs('spf')) SPON.fileModal(); UI.toast(e.message || String(e), 'err', 9000); return; }
    SPON.fileModal();
  },
  spFilePick(el) { const t = App.tmp.spf; if (!t) return; t.picks[el.dataset.i] = el.checked; SPON.fileModal(); },
  spFileApply() {
    const t = App.tmp.spf; if (!t || !t.plan) return;
    const ops = C.sponsorFileOps(App.M, t.plan, t.picks, { now: App.now(), keyMax: App.boot.keyMax || {} });
    App.tmp.spf = null; UI.closeModal(); App.ui.spFilter = 'active'; App.ui.spKind = '';
    if (!ops.length) { UI.toast('Nothing to add.'); return; }
    const n = ops.filter(o => o.table === 'Sponsors' && o.row).length, c = ops.filter(o => o.table === 'Contacts').length;
    const nDone = Store.commit('Sponsors from ' + t.name, tx => { ops.forEach(o => { if (o.row) tx.put(o.table, o.row); else tx.patch(o.table, o.key, o.patch); }); IMPW.record(tx, { kind: 'Sponsors', id: t.fileId || 'link', name: t.name + (t.tab ? ' › ' + t.tab : ''), added: n, updated: ops.filter(o => o.table === 'Sponsors' && !o.row).length }); });  // 2.78.0 (R-98, 2018)
    if (nDone) IMPW.saved(plural(n, 'sponsor') + ' added' + (c ? ', ' + plural(c, 'contact') : ''), { file: { kind: 'Sponsors', id: t.fileId, link: t.link } });  // R-141: the file to Done  // 2.89.0 (R-118 slice 6, 2298): saved at once
  },
  /* ---- the Files panel's Sponsor pick (2.46.0): ties every copy of the media file to the sponsor (Sponsor Key, one Ad Key, a row on the sponsor) */
  async efSponsor(el) {
    const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    let sp = null, newRow = null;
    if (el.value === '__new') {
      const name = await UI.prompt('New sponsor', 'The sponsor’s or organization’s name. Open it in Sponsors later for its contacts and preferences.', row.Sponsor || '', 'Add');
      const v = C.noLeadSym(C.fileText(name || '')).slice(0, 80);
      if (!v) { UI.render(); return; }
      const twin = (App.M.sponsors || []).find(s => C.norm(s.name) === C.norm(v));
      if (twin) sp = twin;
      else { const key = H.newKey('Sponsors'); newRow = C.sponsorRow(App.M, { key, name: v, now: App.now() }); sp = { key, name: v }; }  // 2.49.1: made in the same step as the link, so one Undo takes both
    } else sp = el.value ? App.M.sponsorByKey[el.value] : null;
    if (el.value && !sp) return;
    const cur = Store.get('Event Files', el.dataset.key); if (!cur || String(cur['Sponsor Key'] || '') === (sp ? sp.key : '')) { UI.render(); return; }
    const used = [], r = C.adSponsorOps(App.M, cur, sp, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now());
    Store.commit((sp ? 'Sponsor: ' + sp.name : 'No sponsor') + ' · ' + (cur.Name || 'media'), tx => { if (newRow) tx.put('Sponsors', newRow); r.patches.forEach(p => tx.patch('Event Files', p.key, p.fields)); if (r.put) tx.put('Event Files', r.put); r.del.forEach(k => tx.del('Event Files', k)); });
  }
});
['spFill', 'spFillPick', 'spFillSave', 'spNew', 'spField', 'spEvery', 'spType', 'spSeason', 'spActive', 'spOffGo', 'spDel', 'spContactAdd', 'spAdAttach', 'spAdReplace', 'spAdFile', 'spWiz', 'spWizNext', 'spWizBack', 'spWizPick', 'spWizWhere', 'spWizWords', 'spWizReplace', 'spWizSys', 'spWizGo', 'spAdRead', 'spAdName', 'spAdDel', 'spPickGame', 'spPickDay', 'spPickAll', 'spPickNone', 'spPickBare', 'spGameOff', 'spLink', 'spCopy', 'spReturning', 'spCopyGo', 'spFile', 'spFileRead', 'spFileApply', 'spFileLink', 'spFileTab', 'efSponsor', 'usSlot', 'usReset', 'vnAdd', 'vnWords', 'vnKind', 'vnDel'].forEach(a => EDIT_ACTS.add(a));
/* Q-046 (Q-027 row 3, his chat Dec 2): Retire. A Persistent Library file moves to Persistent Library › Retired › <year>; the server checks it
 * is in Persistent Library and not retired yet (Api.driveRetire); a move keeps its link, so the games it's on still open it.
 * Q-053 (his Dec 4 answer: "I want the process to be automatic and it to just prompt me to check and fix it if it got it wrong. I don't need a
 * million clicks to retire something"): replacing or removing a school's logo, a training material or a sponsor's ad retires the old file by
 * itself, with no question. One: the toast "Retired “<name>”." with Undo. Several at once, or from an import: one row on Today › Needs you,
 * "Check what was retired (n)", whose list has Restore on each (opening it clears the row). Restore (and Undo) moves the file back and
 * connects it where it stood (core's retireRestoreOps), unless that spot holds something else now. A web link or a file outside Persistent
 * Library is left alone, silently; with the four-folder layout off nothing retires. What was retired: Settings › Retired Files (core). */
const RETIRE = {
  /** Retire by hand (Retire on an ad, in a material's …, on an ad's … in Library › Media): a file that can't be is said. */
  async run(list) {
    if (App.readOnly() || !list.length) return;
    const one = list.length === 1 ? '“' + (list[0].name || 'the file') + '”' : plural(list.length, 'file');
    let r; try { r = await Api.driveRetire({ ids: list.map(x => x.id) }); } catch (e) { UI.toast('Couldn’t retire ' + one + ': ' + String((e && e.message) || e), 'err'); return; }
    const done = (r && r.done) || [], failed = (r && r.failed) || [];
    if (!done.length) { UI.toast('Couldn’t retire ' + one + ': ' + ((failed[0] && failed[0].message) || 'nothing moved.'), 'err'); return; }
    RETIRE.told(RETIRE.got(list, done), false);
  },
  /** Q-053: retire what a replace or a remove left behind (recs from core: logoRetireList, materialRetireList, adReplacePlan, adGiveWayPlan).
   * o.batch: an import (the Needs you row, even for one). Nothing is asked; a file that isn't in Persistent Library stays where it is, silently. */
  async auto(recs, o) {
    o = o || {}; recs = (recs || []).filter(x => x && x.id);
    if (App.readOnly() || !recs.length || !C.dlOn(App.M.settings)) return;
    let r; try { r = await Api.driveRetire({ ids: recs.map(x => x.id) }); } catch (e) { return; }  // can't now: nothing retires, nothing is said
    const done = (r && r.done) || []; if (!done.length) return;
    RETIRE.told(RETIRE.got(recs, done), !!o.batch || done.length > 1);
  },
  got(recs, done) { return done.map(d => Object.assign({ back: [] }, recs.find(x => x.id === d.id) || {}, { id: d.id, name: d.name || ((recs.find(x => x.id === d.id) || {}).name) || 'the file', from: d.from || '' })); },
  /** Keep the record (Settings › Retired Files) and say so: one toast with Undo, or the Needs you row and a toast that opens its list. */
  told(got, check) {
    const v = C.retiredAdd(App.M.settings, got, App.now(), { check });
    Act._setting(C.RETIRED_KEY, v, 'Retired ' + (got.length === 1 ? '“' + got[0].name + '”' : plural(got.length, 'file')));
    if (check) UI.toast('Retired ' + plural(got.length, 'old file') + '. Check them on Today › Needs you.', '', 9000, { label: 'Check them', run: () => RETIRE.listOpen() });
    else UI.toast('Retired “' + got[0].name + '”.', '', 9000, { label: 'Undo', own: true, run: () => RETIRE.restore([got[0].id]) });  // own: a Drive move and its links, not the last Sheet change
  },
  /** Restore (Undo on the toast, or Restore in the list): the file goes back to its folder and, where its spot still holds what replaced it,
   * is connected there again. o.list: redraw the list. */
  async restore(ids, o) {
    o = o || {};
    const recs = C.retiredRead(App.M.settings).filter(x => ids.indexOf(x.id) >= 0); if (!recs.length || App.readOnly()) return;
    const what = recs.length === 1 ? '“' + recs[0].name + '”' : plural(recs.length, 'file');
    let b; try { b = await Api.driveRetire({ undo: recs.map(x => ({ id: x.id, from: x.from })) }); } catch (e) { UI.toast('Couldn’t restore ' + what + ': ' + String((e && e.message) || e), 'err'); return; }
    if (!b || !b.back) { UI.toast('Couldn’t restore ' + what + ': it was moved again since.', 'err'); return; }
    const db = { Schools: Store.rows('Schools'), 'Training Items': Store.rows('Training Items'), 'Event Files': Store.rows('Event Files') };
    let taken = 0; const ops = [];
    recs.forEach(rc => { const x = C.retireRestoreOps(db, rc); taken += x.taken; ops.push.apply(ops, x.ops); });
    const v = C.retiredDrop(App.M.settings, recs.map(x => x.id));
    Store.commit('Restore ' + what, tx => {
      ops.forEach(p => { if (p.op === 'put') tx.put(p.t, p.row); else tx.patch(p.t, p.k, p.fields); });
      if (tx.get('Settings', C.RETIRED_KEY)) tx.patch('Settings', C.RETIRED_KEY, { Value: v }); else if (v) tx.put('Settings', { Setting: C.RETIRED_KEY, Value: v, Notes: '' });
    });
    UI.toast('Restored ' + what + ' to where it was.' + (taken ? ' ' + (recs.length === 1 ? 'Its place holds something else now, so it’s back in its folder only.' : 'Some places hold something else now: those files are back in their folders only.') : ''));
    if (o.list) RETIRE.listDraw();
  },
  /** Check what was retired: the files waiting on Needs you (or the newest 10), each with Restore. Opening it clears the row. */
  listOpen() {
    const S = App.M.settings, wait = C.retiredToCheck(S);
    App.tmp.retList = { ids: (wait.length ? wait : C.retiredRead(S).slice(0, 10)).map(x => x.id) };
    if (wait.length && !App.readOnly()) Act._setting(C.RETIRED_KEY, C.retiredSeen(S), 'Checked what was retired');
    RETIRE.listDraw();
  },
  listDraw() {
    const t = App.tmp.retList; if (!t) return;
    const all = C.retiredRead(App.M.settings), list = t.ids.map(id => all.find(x => x.id === id)).filter(Boolean), ro = App.readOnly();
    const row = x => '<div class="row ret-row" data-ret-row="' + esc(x.id) + '"><div class="grow"><b>' + esc(x.name) + '</b><div class="muted">' + esc(C.RETIRE_WHAT_WORDS[x.what] + (x.label && x.what !== 'material' ? ' · ' + x.label : '') + (x.at ? ' · ' + C.fmtDate(x.at.slice(0, 10)) : '')) + '</div></div>' +
      (ro ? '' : '<button class="btn sm" data-act="retRestore" data-id="' + esc(x.id) + '" data-fid="ret-restore-' + esc(x.id) + '">Restore</button>') + '</div>';
    UI.modal('<div class="modal-h"><div class="modal-t">What was retired</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-ret-list><p class="muted" style="margin:0">Something new replaced each of these, so the app moved the old file to Persistent Library › Retired. Restore puts one back where it was.</p>' +
      (list.length ? list.map(row).join('') : '<div class="empty">Nothing retired is waiting. Everything here was restored.</div>') + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal" data-fid="ret-close">Close</button></div>');
  },
  /** A new ad came in for a sponsor (Attach an ad…, Link an ad, Send to PiRaiders; key: its File Key): its other ad files retire by themselves,
   * and this year each old ad gives way to the new one on the games still to come (the games already played keep it). No question. */
  newAd(sp, key, o) {
    if (!sp || !key || App.readOnly()) return;
    const ad = SPON.ad(key); if (!ad) return;
    const used = [], plan = C.adGiveWayPlan(App.M, sp, ad, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now(), o);
    if (plan.dels.length || plan.puts.length || (plan.swaps || []).length) Store.commit('“' + ad.name + '” takes the old ad’s place on ' + plural(new Set(plan.puts.map(r => r['Event Key']).concat(plan.dels.map(k => (Store.get('Event Files', k) || {})['Event Key']))).size, 'game'),
      tx => { plan.dels.forEach(k => tx.del('Event Files', k)); (plan.swaps || []).forEach(x => tx.patch('Event Files', x.key, x.fields)); plan.puts.forEach(r => tx.put('Event Files', r)); });
    RETIRE.auto(plan.retire);
  },
  /** Replace… on an ad: the new file on its sponsor and its games still to come; the games already played keep the old one, which retires. */
  replaceAd(adKey, r) {
    const ad = SPON.ad(adKey); if (!ad || !r) return 0;
    const used = [], plan = C.adReplacePlan(App.M, ad, r.id, r.url, r.mime, () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, App.now()), games = new Set(plan.patches.map(p => (Store.get('Event Files', p.key) || {})['Event Key']).filter(Boolean)).size;
    Store.commit('Replace ad: ' + ad.name, tx => { plan.patches.forEach(p => tx.patch('Event Files', p.key, p.fields)); plan.puts.forEach(x => tx.put('Event Files', x)); });
    RETIRE.auto(plan.retire);
    return games;
  }
};
Object.assign(Act, {
  spRetire(el) { const a = SPON.ad(el.dataset.key); if (a && a.driveId) RETIRE.run([{ id: a.driveId, name: a.name, what: 'ad', label: a.sponsorName }]); },
  retCheckOpen() { RETIRE.listOpen(); },
  retRestore(el) { RETIRE.restore([el.dataset.id], { list: true }); }
});
['spRetire', 'retRestore'].forEach(a => EDIT_ACTS.add(a));

/* ---------------- the shared sheet (docs/adr/sponsor-sheet.md): a Google Sheet for whoever organizes the sponsors. gas/SponsorSheet.gs keeps it and the app in step */
const SPSHEET = {
  on() { return C.sponsorSheetOptions(App.M && App.M.settings).on; },
  /** Ask the server. Its answer brings the page's data along when the Sheet has moved on (an edit on the shared sheet). */
  async ask(kind) {
    const r = await Api.sponsorSheet({ do: kind, rev: Store.rev, year: App.viewYear }) || {};
    if (r.db) { const dropped = Store.rebase(r.db, r.revision); COPY.keep(); App.rebuild(); if (dropped.length) UI.conflictDialog([], dropped); }
    const was = App.tmp.spSheet || {};
    if (r.sheet) App.tmp.spSheet = Object.assign(r.sheet, { got: Date.now() }); else if (r.last) App.tmp.spSheet = Object.assign(was, { last: r.last });
    return r;
  },
  /** While it is on, opening Sponsors looks for edits that came in (at most once a minute). */
  look() {
    const t = App.tmp.spSheet; if (this._busy || (t && Date.now() - t.got < 60000)) return;
    this._busy = true; setTimeout(() => WAIT.quiet(() => this.ask('state')).catch(e => { App.tmp.spSheet = Object.assign({ settings: {} }, t, { got: Date.now(), error: e.message || String(e) }); }).then(() => { this._busy = false; this.draw(); if (App.ui.tab === 'e-sponsors') UI.render(); }), 0);
  },
  at(x) { return C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)); },
  line() {
    if (!this.on() || SetFind.building) return ''; this.look();
    const L = (App.tmp.spSheet || {}).last, n = L && L.ok ? L.lookN || 0 : 0;
    if (!L || (L.ok && !n)) return '';
    return '<div class="note warn" data-sp-sheet-note>' + esc(L.ok ? 'Shared sheet: ' + plural(n, 'sponsor') + ' need' + (n === 1 ? 's' : '') + ' a look.' : 'The shared sheet isn’t updating: ' + L.message) + ' <button class="linkish" data-act="spSheet">Show</button></div>';
  },
  draw() {
    if (!document.querySelector('[data-sp-sheet]')) return;
    const st = App.tmp.spSheet, ro = App.readOnly(), busy = App.tmp.spSheetBusy, L = st && st.last;
    const btn = (kind, label, cls) => '<button class="btn ' + (cls || '') + '" data-act="spSheetDo" data-kind="' + kind + '" data-fid="sp-sheet-' + kind + '"' + (busy === kind ? BUSY.attr(1) : ro || busy ? ' disabled' : '') + '>' + (busy === kind ? 'Working…' : label) + '</button>';
    const about = '<p style="margin:0">Whoever organizes the year’s sponsors works in this sheet, with no access to the app. One tab lists every sponsor with its contacts and a Drive link to its media. The other picks which football games each one plays at.</p>';
    const rules = '<ul class="muted" style="margin:0;padding-left:24px;font-size:13px"><li>An edit on the sheet reaches the app in about a minute. A change you save here reaches the sheet in seconds. New files added to a linked folder take up to an hour.</li>' +
      '<li>Linked pictures, videos and PDFs are copied into the sponsor’s folder. The originals are never moved or changed.</li><li>A deleted row comes back. Nothing on the sheet can delete a sponsor or its media.</li><li>If you both change the same thing, yours is kept and the sheet says so.</li><li>It holds sponsor contacts and football games only, never students or your notes.</li></ul>';
    let body, foot = '';
    if (!st) body = BUSY.line('Checking the sheet…');
    else if (!st.made) {
      body = (st.gone ? '<div class="note warn">The sheet can’t be opened. If it is in Drive’s trash, restore it there. Or make a new one: it starts from what the app has.</div>' : '') + about + rules;
      foot = btn('make', st.gone ? 'Make a new sheet' : 'Make the sheet', 'primary');
    } else {
      const look = L && L.ok ? L.look || [] : [];
      body = '<dl class="kv" style="gap:8px 16px"><dt>Updates</dt><dd>' + (st.on ? '<span class="tag ok">On</span>' : '<span class="tag outline">Off</span> The sheet and the app no longer follow each other.') + '</dd>' +
        (L ? '<dt>Last update</dt><dd>' + (L.ok ? '' : '<span class="tag bad">Problem</span> ') + esc(this.at(L.at) + ' · ' + L.message) + '</dd>' : '') + '</dl>' +
        (st.error ? '<div class="note warn">' + esc(st.error) + '</div>' : '') +
        (look.length ? '<div class="note warn" data-sp-sheet-look><b>Needs a look</b><ul style="margin:4px 0 0;padding-left:24px">' + look.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (L.lookN > look.length ? esc('And ' + (L.lookN - look.length) + ' more on the sheet.') : '') + '</div>' : '') +
        '<p style="margin:0">To share it, open the sheet, press <b>Share</b> and add the organizer as an <b>Editor</b>.</p>' + rules;
      foot = btn(st.on ? 'off' : 'on', st.on ? 'Turn off' : 'Turn on', st.on ? 'ghost' : 'primary') + btn('make', 'Repair the sheet', 'ghost') + (st.on ? btn('sync', 'Update now') : '') +
        (st.url ? '<a class="btn' + (st.on ? ' primary' : '') + '" target="_blank" rel="noopener" href="' + esc(st.url) + '">Open the sheet</a>' : '');
    }
    UI.modal('<div class="modal-h"><div class="modal-t">Shared sponsor sheet</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-sp-sheet style="gap:12px">' + body + '</div><div class="modal-f" style="flex-wrap:wrap"><span class="grow"></span>' + foot + '</div>', { wide: true });
  }
};
Object.assign(Act, {
  spSheet() {
    UI.modal('<div class="modal-b" data-sp-sheet></div>', { wide: true }); SPSHEET.draw();
    SPSHEET.ask('state').catch(e => { App.tmp.spSheet = App.tmp.spSheet || null; UI.toast(e.message || String(e), 'err', 8000); }).then(() => SPSHEET.draw());
  },
  async spSheetDo(el) {
    const kind = el.dataset.kind; if (App.tmp.spSheetBusy || App.readOnly()) return;
    if (Store.pending.size) { UI.toast('Save first: the sheet uses what is saved.', 'err'); return; }
    App.tmp.spSheetBusy = kind; SPSHEET.draw();
    try { const r = await SPSHEET.ask(kind); UI.toast(r.message || (kind === 'off' ? 'The shared sheet is off. It stays in Drive.' : 'Done.')); }
    catch (e) { UI.toast(e.message || String(e), 'err', 8000); try { await SPSHEET.ask('state'); } catch (e2) { /* the first message says it */ } }
    finally { App.tmp.spSheetBusy = ''; UI.render(); SPSHEET.draw(); }
  }
});
/* What you save here goes to the sheet in the background; the hourly run is the guarantee. */
App.afterSave.push(changes => {
  if (Api.demo || !SPSHEET.on()) return;
  const about = c => { const r = c.after || c.before || {}; return c.table === 'Sponsors' || (c.table === 'Contacts' && !!(r.Sponsor || (c.before || {}).Sponsor)) || (c.table === 'Event Files' && (!!r['Sponsor Key'] || r.Kind === 'Board')) || (c.table === 'Events' && /football/i.test(String(r['Event Type']) + String((c.before || {})['Event Type']))); };
  if (!changes.some(about)) return;
  clearTimeout(SPSHEET._later); SPSHEET._later = setTimeout(() => WAIT.quiet(() => SPSHEET.ask('saved')).then(() => UI.render(), e => console.warn('Shared sheet: ' + (e && e.message))), 3000);
});
