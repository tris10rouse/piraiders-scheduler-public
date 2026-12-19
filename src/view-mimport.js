/* 2.81.2 (R-116, 2106, 2107): Add greys out with its progress in the window, one run at a time; the AV workbook in PiRaiders Imports is offered (Read it too). */
/* 2.78.0 (R-98, 2015, 2018, 2020): the check screen says where it lands; each import leaves a record in the Imports tab (Kind Media). The AV tab convert stays until the one-time import is done (2023). */
/**
 * PiRaiders 2.69.0 (R-97, R-101; your Nov 7 marks on 1835, 1836, 1843): a tab of an old AV sheet becomes its game's run of show (once); Where the files
 * stay: Leave files where they are (the usual) or Move them into the PiRaiders folders, with what moves, a TriCaster warning, and Undo moving them back.
 * PiRaiders 2.65.0 (R-87 part 2, 1814, 1848): Script contacts also offers who shared a script or AV sheet (unticked) when that school's football has none.
 * PiRaiders 2.64.0 (R-87 part 1, decisions 1800–1807, 1812, 1814–1816, 1820–): Events › Grid › Import media and scripts… (also on an
 * event's Files). Three ways in (1800): a Drive folder link (Stadium Playback), an import list (1801), files you pick from Drive or drop here.
 * The check screen sorts every file Sure / Guess / No idea (Core.mediaImportPlan: code only, 1803); Sure rows start ticked. Add makes the shortcuts
 * and copies in the game folders (Api.mediaImportPlace, 1802), then adds the Event Files rows and any script contacts in one Undo. A game that's
 * over gets its files as a record only (1807). Ad copy… reads the words of a Word file or Google Doc (your comment on the "no read" warning).
 */
const MIMP = {
  st() { return App.tmp.mimp; },
  open(o) { const h = MIMP.home(); App.tmp.mimp = { step: 'src', folder: h ? 'https://drive.google.com/drive/folders/' + h : '', list: '', picked: [], busy: '', event: (o && o.event) || '' }; MIMP.draw(); },  // 2.82.0 (R-117, 2122): your media folder to start
  /** 2.82.0 (R-117, 2115): your media folder's id when it's set for the year you're looking at (then the import only links), else ''. */
  home() { return C.mediaFolderId(App.M.settings, App.viewYear); },
  draw() {
    const m = MIMP.st(); if (!m) return;
    const b = $('#overlay [data-mimp]'), same = b && b.dataset.mimp === m.step, top = same ? b.scrollTop : 0;  // bug-check: a tick never jumps the list back to the top
    if (m.step === 'check') MIMP.drawCheck(); else if (m.step === 'pick') MIMP.drawPick(); else MIMP.drawSrc();
    const nb = $('#overlay [data-mimp]'); if (same && nb) nb.scrollTop = top;
  },
  head(t) { const m = MIMP.st(), busy = !!(m && m.adding); return '<div class="modal-h"><div class="modal-t">' + esc(t) + '</div><button class="icon-btn" data-act="mimpClose" aria-label="Close"' + (busy ? ' disabled' : '') + '>' + icon('x') + '</button></div>'; },
  drawSrc() {
    const m = MIMP.st(), busy = !!m.busy;
    UI.modal(MIMP.head('Import media and scripts') + '<div class="modal-b stack" data-mimp="src">' +
      '<div class="note" style="font-size:13px">Put a season’s scripts, ads and videos on their events, past or upcoming. Nothing is added until you check the list. ' + (MIMP.home() ? 'The files stay in your media folder and the events link them: no copies or shortcuts. ' : 'Usually the originals stay where they are: an upcoming game gets a link and a shortcut in its Drive folder, a game that’s over gets a copy (you can choose to move them instead on the next screen). ') + 'A tab of an old AV sheet becomes that game’s run of show, read once.</div>' +
      '<label class="field"><span><b>1. A Drive folder</b> (Stadium Playback, or any folder of scripts and media; its folders are read too)</span><input class="inp" data-input="mimpFolder" data-fid="mimp-folder" value="' + esc(m.folder) + '" placeholder="https://drive.google.com/drive/folders/…"' + (busy ? ' disabled' : '') + '></label>' +
      '<label class="field"><span><b>2. An import list</b> (a Google Sheet or CSV: File · Goes on · Kind · Plays as · Slot · Runs at · Note; Claude can make one from a chat)</span><input class="inp" data-input="mimpList" data-fid="mimp-list" value="' + esc(m.list) + '" placeholder="https://docs.google.com/spreadsheets/d/…"' + (busy ? ' disabled' : '') + '></label>' +
      '<div class="field"><span><b>3. Files</b></span><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="mimpPick" data-fid="mimp-pick"' + (busy ? ' disabled' : '') + '>' + icon('drive', 'ico-sm') + 'Pick from Drive…</button>' +
        '<button class="btn sm" data-act="mimpChoose" data-fid="mimp-choose"' + (busy ? ' disabled' : '') + '>' + icon('plus', 'ico-sm') + 'From this computer…</button></div>' +
        '<div class="mimp-drop" data-mimp-drop tabindex="-1">Or drop Word, PDF, picture or video files here (up to 10 MB each). They’re saved in Drive first, in PiRaiders › ' + esc(App.M.year) + ' › Event files.</div>' +
        (m.picked.length ? '<ul class="mimp-picked">' + m.picked.map((f, i) => '<li><span>' + esc(f.name) + '</span><button class="linkish" data-act="mimpUnpick" data-i="' + esc(String(i)) + '" aria-label="' + esc('Take ' + f.name + ' off the list') + '">Remove</button></li>').join('') + '</ul>' : '') + '</div>' +
      '<input type="file" hidden multiple data-change="mimpFiles" data-fid="mimp-file" accept=".pdf,.doc,.docx,.txt,.rtf,.csv,image/*,.heic,.heif,.mp4,.mov,.mp3,.wav,.m4a">' +
      (m.error ? '<div class="note bad" role="alert">' + esc(m.error) + '</div>' : '') + '</div>' +
      '<div class="modal-f"><span class="grow muted" style="font-size:13px">' + (busy ? esc(m.busy) : 'Any one of them, or all three at once.') + '</span><button class="btn" data-act="mimpClose">Cancel</button><button class="btn primary" data-act="mimpRead" data-fid="mimp-read"' + BUSY.attr(busy) + '>Read and check</button></div>', { wide: true, sticky: true, tag: 'mimp' });
    const z = $('#overlay [data-mimp-drop]');
    if (z && !busy) {
      z.addEventListener('dragover', e => { e.preventDefault(); z.classList.add('on'); });
      z.addEventListener('dragleave', () => z.classList.remove('on'));
      z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('on'); MIMP.upload(Array.from((e.dataTransfer && e.dataTransfer.files) || [])); });
    }
  },
  /** Files from this computer go to Drive first (the same way Attach… does), then on the list. */
  async upload(list) {
    const m = MIMP.st(); if (!m || !list.length) return;
    for (const f of list) {
      m.busy = 'Saving ' + f.name + ' in Google Drive…'; MIMP.draw();
      const got = await FILES.read(f); if (!got) continue;
      const own = String(f.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
      let r; try { r = await Api.eventFileSave({ year: App.M.year, date: '', name: '', kind: 'Media', mime: got.mime, data: got.data, own }); } catch (e) { r = { message: String(e.message || e) }; }
      if (!MIMP.st()) return;
      if (r && r.id) m.picked.push({ id: r.id, name: f.name }); else UI.toast(f.name + ': ' + ((r && r.message) || 'not saved'), 'err', 8000);
    }
    m.busy = ''; MIMP.draw();
  },
  /** Pick from Drive…: one folder at a time, starting at your PiRaiders folder. */
  async browse(folder) {
    const m = MIMP.st(); if (!m) return;
    m.step = 'pick'; m.pick = { busy: true, folder: null, folders: [], files: [], sel: m.pick ? m.pick.sel : {} }; MIMP.draw();
    let r; try { r = await Api.mediaImportBrowse({ folder: folder || '' }); } catch (e) { r = { message: String(e.message || e) }; }
    const cur = MIMP.st(); if (!cur || cur.step !== 'pick') return;
    cur.pick = Object.assign(cur.pick, { busy: false }, r && r.folder ? r : { message: (r && r.message) || 'That folder can’t be opened.' });
    MIMP.draw();
  },
  drawPick() {
    const m = MIMP.st(), p = m.pick || {}, sel = p.sel || {}, n = Object.keys(sel).length;
    UI.modal(MIMP.head('Pick from Drive') + '<div class="modal-b stack" data-mimp="pick">' +
      '<div class="row" style="gap:8px"><input class="inp sm grow" data-input="mimpGo" data-fid="mimp-go" placeholder="Paste a folder link to open it" value="' + esc(p.go || '') + '"><button class="btn sm" data-act="mimpGoOpen">Open</button></div>' +
      (p.busy ? '<div class="muted">Opening the folder…</div>' : p.message ? '<div class="note bad">' + esc(p.message) + '</div>' :
        '<div class="row" style="gap:8px;align-items:center">' + (p.up ? '<button class="btn xs ghost" data-act="mimpOpenFolder" data-id="' + esc(p.up.id) + '">↑ ' + esc(p.up.name) + '</button>' : '') + '<b>' + esc(p.folder ? p.folder.name : '') + '</b></div>' +
        '<div class="mimp-browse">' + p.folders.map(f => '<button class="mimp-folder" data-act="mimpOpenFolder" data-id="' + esc(f.id) + '">' + icon('drive', 'ico-sm') + esc(f.name) + '</button>').join('') +
        p.files.map(f => '<label class="check mimp-file' + (f.refused ? ' faint' : '') + '"><input type="checkbox" data-change="mimpPickFile" data-id="' + esc(f.id) + '" data-name="' + esc(f.name) + '"' + (sel[f.id] ? ' checked' : '') + (f.refused ? ' disabled' : '') + '>' + esc(f.name) + (f.refused ? ' <span class="muted">(' + esc(f.refused) + ')</span>' : '') + '</label>').join('') +
        (!p.folders.length && !p.files.length ? '<div class="empty">This folder is empty.</div>' : '') + '</div>' +
        (p.folder ? '<button class="linkish" data-act="mimpUseFolder" data-url="' + esc(p.folder.url) + '">Use this whole folder instead</button>' : '')) + '</div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="mimpBack">Back</button><button class="btn primary" data-act="mimpPickDone"' + (n ? '' : ' disabled') + '>Add ' + plural(n, 'file') + '</button></div>', { wide: true, sticky: true, tag: 'mimp' });
  },
  /** Read the sources, then plan (code only). */
  async read() {
    const m = MIMP.st(); if (!m) return;
    const fi = $('#overlay [data-fid="mimp-folder"]'), li = $('#overlay [data-fid="mimp-list"]');  // what's in the boxes now (a paste and a click within the typing pause)
    if (fi) m.folder = fi.value; if (li) m.list = li.value;
    if (!(m.folder.trim() || m.list.trim() || m.picked.length)) { m.error = 'Paste a folder link or an import list, or pick some files.'; MIMP.draw(); return; }
    m.busy = 'Reading the files in Drive…'; m.error = ''; MIMP.draw();
    let r; try { r = await Api.mediaImportScan({ folder: m.folder.trim(), list: m.list.trim(), ids: m.picked.map(f => f.id) }); } catch (e) { r = { errors: [String(e.message || e)], items: [] }; }
    const cur = MIMP.st(); if (!cur) return;
    cur.busy = '';
    if (!r || (!(r.items || []).length && !(r.list && r.list.rows && r.list.rows.length))) { cur.error = ((r && r.errors) || []).join(' ') || 'No files found there.'; MIMP.draw(); return; }
    cur.scan = r; cur.plan = C.mediaImportPlan(App.M, { items: r.items, list: r.list }, { now: App.now() });
    cur.picks = {}; cur.play = {}; cur.keep = C.importKeepCopies(App.M.settings);
    cur.plan.files.forEach(f => f.targets.forEach(t => { if (t.ticked) cur.picks[C.mediaImportPickKey(f, t.key)] = true; }));
    const offers = cur.plan.offers || [], listed = cur.plan.contacts.filter(c => String(c.Name || '').trim()), crows = listed.concat(offers.map(o => o.contact));  // 2.65.0 (1814, 1848): who shared a script, unticked
    cur.cplan = crows.length ? C.contactFilePlan(App.M, crows) : null; cur.offerFrom = listed.length;  // bug-check: a list row with no name makes no plan item, so the offers' places count only named ones
    cur.offerFile = offers.map(o => o.file);
    cur.cpicks = {}; if (cur.cplan) cur.cplan.items.forEach((it, i) => { if (it.kind !== 'skip' && it.kind !== 'same' && i < cur.offerFrom) cur.cpicks[i] = true; });
    cur.step = 'check'; MIMP.draw();
  },
  GROUPS: [['sure', 'Sure', 'Ticked: the name, a tab’s date or an AV sheet says where it goes.'], ['guess', 'Guesses', 'Not ticked: check the event, tick it or pick another.'], ['none', 'No idea', 'Pick its event once; the app remembers it for next year.'], ['skip', 'Left out', '']],
  drawCheck() {
    const m = MIMP.st(), P = m.plan, files = P.files.filter(f => f.level !== 'paired'), today = App.M.now.slice(0, 10);
    const nPick = Object.keys(m.picks).filter(k => m.picks[k]), nFiles = new Set(nPick.map(k => k.split('|')[0] + '|' + k.split('|')[1])).size, nEv = new Set(nPick.map(k => k.split('|')[2])).size;
    const count = l => files.filter(f => f.level === l).length;
    const pool = App.M.events.filter(e => !e.cancelled && C.isDate(e.date)).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
    const kindTag = f => '<span class="tag outline">' + esc(f.audio ? 'Audio' : f.kind === 'Media' ? f.playsAs || 'Media' : f.tab ? 'Run of show (AV sheet tab)' : f.kind) + '</span>';
    const card = f => {
      const fk = f.id + '|' + (f.tab ? f.tab.gid : '');
      const tg = f.targets.map(t => {
        const pk = C.mediaImportPickKey(f, t.key), mode = t.over ? (f.targets.filter(x => m.picks[C.mediaImportPickKey(f, x.key)]).length > 1 && !m.keep ? 'shortcut' : 'copy') : 'shortcut';
        return '<label class="check mimp-ev' + (t.over ? ' past' : '') + (t.best ? ' best' : '') + '"><input type="checkbox" data-change="mimpTick" data-pk="' + esc(pk) + '"' + (m.picks[pk] ? ' checked' : '') + (t.has ? ' disabled' : '') + '>' +
          '<span class="tnum">' + esc(C.fmtDate(t.date)) + '</span> ' + esc(t.name) + (t.when ? ' <span class="muted">· ' + esc(t.when) + '</span>' : '') +
          (t.has ? ' <span class="tag outline">already on it</span>' : ' <span class="muted mimp-mode">' + (f.tab ? 'its run of show' : MIMP.home() ? 'link' : m.move && MIMP.movable(f) ? 'moves into the PiRaiders folders' : mode === 'copy' ? 'copy' : t.over ? 'shortcut (shared)' : 'link + shortcut') + '</span>') + (t.best ? ' <span class="tag outline">probably</span>' : '') + '</label>';
      }).join('');
      const addSel = f.skip ? '' : '<select class="sel sm mimp-add" data-change="mimpAddEv" data-file="' + esc(fk) + '" aria-label="' + esc('Put ' + f.base + ' on another event') + '">' + opt('', f.targets.length ? '+ Another event…' : 'Pick its event…', '') +
        pool.filter(e => !f.targets.some(t => t.key === e.key) && !(e.independent && (f.kind === 'Media' || f.audio))).map(e => opt(e.key, C.fmtDate(e.date) + ' ' + e.name + (e.date < today ? ' (over)' : ''), '')).join('') + '</select>';
      return '<div class="mimp-card" data-mimp-file="' + esc(fk) + '"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap">' + kindTag(f) + '<b class="mimp-name">' + esc(f.base) + '</b>' +
        (f.path.length ? '<span class="muted" style="font-size:13px">' + esc(f.path.join(' › ')) + '</span>' : '') + '</div>' +
        (f.skip ? '<div class="muted" style="font-size:13px">Left out: ' + esc(f.skip) + '</div>' : '<div class="muted" style="font-size:13px">' + esc(f.why || '') + (f.copy ? ' · ad copy ' + (f.pairedRead ? 'from “' + esc(f.pairedRead) + '”' : 'from the file') : '') + (f.sponsor ? ' · sponsor ' + esc(f.sponsor.name) : '') + '</div>') +
        (f.audio ? '<label class="check" title="Off: kept with the event as a file (Kind Other). On: Media you play, on the run of show’s Media to load."><input type="checkbox" data-change="mimpPlay" data-id="' + esc(f.id) + '"' + (m.play[f.id] ? ' checked' : '') + '>We play it</label>' : '') +
        (tg ? '<div class="mimp-evs">' + tg + '</div>' : '') + addSel + '</div>';
    };
    const groups = MIMP.GROUPS.map(([lvl, title, note]) => {
      const fs = files.filter(f => f.level === lvl); if (!fs.length) return '';
      const inner = fs.map(card).join('');
      return lvl === 'skip' ? '<details class="mimp-group"><summary><b>' + title + '</b> (' + fs.length + ')</summary>' + inner + '</details>' :
        '<section class="mimp-group" data-mimp-group="' + esc(lvl) + '"><h3>' + title + ' (' + fs.length + ')</h3>' + (note ? '<div class="muted" style="font-size:13px">' + note + '</div>' : '') + inner + '</section>';
    }).join('');
    const C2 = m.cplan;
    const contacts = C2 && C2.items.length ? '<section class="mimp-group" data-mimp-group="contacts"><h3>Script contacts (' + C2.items.length + ')</h3><div class="muted" style="font-size:13px">They’re asked for the script before each game they cover (People › Contacts › Ask for: Files).</div>' +
      C2.items.map((it, i) => '<label class="check"><input type="checkbox" data-change="mimpContact" data-i="' + esc(String(i)) + '"' + (m.cpicks[i] ? ' checked' : '') + (it.kind === 'skip' || it.kind === 'same' ? ' disabled' : '') + '>' +
        esc(it.row.Name) + ' <span class="muted">· ' + esc([it.row.School, it.row['Event Type']].filter(Boolean).join(' ') || 'every event') + ' · ' + esc(it.kind === 'new' ? 'new contact' : it.kind === 'same' ? 'already in Contacts' : it.kind === 'skip' ? 'left out: ' + (it.why || '') : 'updates ' + (it.cur ? it.cur.name : 'a contact')) +
        (i >= (m.offerFrom || 0) ? esc(' · shared ' + ((m.offerFile || [])[i - m.offerFrom] || 'a script') + '; tick to add them as the script contact') : '') + '</span></label>').join('') + '</section>' : '';
    const extra = [];
    if (P.notInApp.length) extra.push('<b>Not in the app</b> (add the event, then import again): ' + P.notInApp.map(x => esc(C.fmtDate(x.date) + ' (' + x.name + ')')).join('; ') + '. A playoff at a neutral site isn’t ours (standing rule).');
    if (P.notFound.length) extra.push('<b>From your import list:</b> ' + P.notFound.map(esc).join('; '));
    if ((m.scan.errors || []).length) extra.push(m.scan.errors.map(esc).join(' '));
    if (m.scan.more) extra.push(plural(m.scan.more, 'more file') + ' or folder' + (m.scan.more === 1 ? '' : 's') + ' weren’t read (the app reads ' + C.IMPORT_MAX_FILES + ' files at a time). Import the rest in a second run.');
    if (m.scan.list && m.scan.list.error) extra.push(esc(m.scan.list.error));
    // 2.81.2 (R-116, 2106): ads but no AV workbook in this import: offer the AV workbooks in PiRaiders Imports, so their yellow rows place the ads.
    if ((m.scan.avNearby || []).length && !P.files.some(f => f.tab)) extra.push('<span data-mimp-avnear><b>No AV workbook was read</b>, so ads were matched by their names only. In PiRaiders Imports: ' + m.scan.avNearby.map(x => esc(x.name) + ' <button class="btn xs" data-act="mimpReadAv" data-id="' + esc(x.id) + '" data-name="' + esc(x.name) + '">Read it too</button>').join(' · ') + '</span>');
    if (m.scan.list && m.scan.list.dropped) extra.push(plural(m.scan.list.dropped, 'contact') + ' left out: a student.');
    UI.modal(MIMP.head('Check the import') + '<div class="modal-b stack' + (m.adding ? ' mimp-busy' : '') + '" data-mimp="check"' + (m.adding ? ' aria-busy="true" inert' : '') + '>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span>' + plural(files.length, 'file') + ': ' + count('sure') + ' sure, ' + count('guess') + ' guesses, ' + count('none') + ' no idea' + (count('skip') ? ', ' + count('skip') + ' left out' : '') + '.</span><span class="grow"></span>' +
        (MIMP.home() ? '' : '<label class="check" title="A file on more than one game that’s over: a copy in each game’s folder (on), or a shortcut (off: the file isn’t duplicated). A file on one game always gets a copy once the game is over."><input type="checkbox" data-change="mimpKeep"' + (m.keep ? ' checked' : '') + '>Keep copies of shared files</label>') + '</div>' +
      (extra.length ? '<div class="note" style="font-size:13px">' + extra.join('<br>') + '</div>' : '') + MIMP.whereBox() + groups + contacts + IMPW.land(false) + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="mimpBackSrc"' + (m.adding ? ' disabled' : '') + '>Back</button>' +
      (m.adding ? '<span class="grow mimp-progress" role="status" aria-live="polite" data-mimp-progress><span class="spin" aria-hidden="true"></span> ' + esc(m.adding) + '</span>'  // 2.81.2 (R-116, 2107): one run at a time, its progress here
        : '<span class="grow muted" style="font-size:13px">Games that are over get their files as a record: the emails ignore them.</span>') +
      '<button class="btn" data-act="mimpClose"' + (m.adding ? ' disabled' : '') + '>Cancel</button>' +
      '<button class="btn primary" data-act="mimpAdd" data-fid="mimp-add"' + (!m.adding && (nPick.length || Object.keys(m.cpicks).some(k => m.cpicks[k])) ? '' : ' disabled') + '>' + (m.adding ? 'Adding…' : 'Add ' + plural(nFiles, 'file') + ' to ' + plural(nEv, 'event')) + '</button></div>', { wide: true, sticky: true, tag: 'mimp' });
  },
  /** 2.69.0 (R-101): a file the Move choice can move: a Drive file (not a web page, not an AV sheet tab). */
  movable(f) { return !f.skip && f.level !== 'paired' && !f.tab && /^[A-Za-z0-9_-]{10,}$/.test(String(f.id || '')) && (Api.demo || !/^demo-/.test(f.id)); },
  /** What the Move choice would move: [{ f, on: [targets], to }]. */
  moves() {
    const m = MIMP.st(); if (!m || !m.plan) return [];
    return m.plan.files.filter(f => MIMP.movable(f)).map(f => {
      const on = f.targets.filter(t => m.picks[C.mediaImportPickKey(f, t.key)] && !t.has); if (!on.length) return null;
      const rows = (Store.rows('Event Files') || []).filter(r => r['Drive ID'] === f.id), evs = new Set(on.map(t => t.key).concat(rows.filter(r => r['Event Key']).map(r => r['Event Key']))), ev = App.M.eventByKey[on[0].key];
      const shared = evs.size > 1 || !!f.sponsor || rows.some(r => !r['Event Key']);  // as C.mediaHome: on several events, or a sponsor's ad, lives in Media
      return { f, on, shared, to: shared ? 'Event files › Media (' + (evs.size < 2 ? 'a sponsor’s ad' : 'it’s on ' + plural(evs.size, 'event')) + ')' : 'Event files › ' + (ev ? C.gameFolderName(ev) : on[0].name) };
    }).filter(Boolean);
  },
  /** Where the files stay (R-101, your Change on 1835): Leave (the usual) or Move, with what moves and the TriCaster warning. */
  whereBox() {
    if (MIMP.home()) return '<section class="mimp-group mimp-where" data-mimp-where="home"><h3>Where the files stay</h3><div class="muted" style="font-size:13px">In your media folder, where they are: the events link them (no copies, shortcuts or game folders). Tidy up… in Settings › General › Drive and forms › Media puts loose ones in place.</div></section>';  // 2.82.0 (R-117, 2115, 2122)
    const m = MIMP.st(), mv = m.move ? MIMP.moves() : [];
    return '<section class="mimp-group mimp-where" data-mimp-where><h3>Where the files stay</h3><div class="row" style="gap:12px;flex-wrap:wrap">' +
      '<label class="check"><input type="radio" name="mimpMove" data-change="mimpMove" data-v="leave"' + (m.move ? '' : ' checked') + '>Leave files where they are (the usual)</label>' +
      '<label class="check"><input type="radio" name="mimpMove" data-change="mimpMove" data-v="move" data-fid="mimp-move"' + (m.move ? ' checked' : '') + '>Move them into the PiRaiders folders</label></div>' +
      (m.move ? '<div class="note warn" role="note" style="font-size:13px"><b>The TriCaster’s bookmarks:</b> a file that moves out of Stadium Playback (or any folder the TriCaster reads) is no longer where its bookmark points. Re-point the bookmarks after, or choose Leave. Undo (on the message after Add) moves every file back.</div>' +
        '<details class="mimp-moves" data-mimp-moves' + (mv.length <= 8 ? ' open' : '') + '><summary><b>What moves</b> (' + plural(mv.length, 'file') + ')</summary>' +
        (mv.length ? '<ul>' + mv.map(x => '<li>' + esc(x.f.base) + (x.f.path.length ? ' <span class="muted">from ' + esc(x.f.path.join(' › ')) + '</span>' : '') + ' → ' + esc(x.to) + '</li>').join('') + '</ul>' : '<div class="muted">Nothing ticked can move (web pages and AV sheet tabs stay as they are).</div>') + '</details>' : '') + '</section>';
  },
  /** Add (1802, 1807): shortcuts and copies first (30 at a time), then the rows in one Undo. A file Google wouldn't copy is linked instead. */
  async add() {
    const m = MIMP.st(); if (!m || !m.plan || m.adding) return;  // 2.81.2 (R-116, 2107): a second click while it works does nothing
    m.adding = 'Saving your changes first…'; MIMP.draw();
    try { await MIMP.addRun(m); } finally { if (MIMP.st() === m) { m.adding = ''; MIMP.draw(); } }
  },
  async addRun(m) {
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return; }
    const P = m.plan, picks = m.picks, placed = {}, jobs = [], seen = {};
    const home = !!MIMP.home(), moving = m.move && !home ? MIMP.moves() : [], movingIds = new Set(moving.map(x => x.f.id));  // 2.82.0 (R-117, 2115): with your media folder set, links only
    moving.forEach(x => jobs.push({ id: x.f.id, event: x.on[0].key, mode: 'move', shared: x.shared }));  // 2.69.0 (R-101): the file itself, once
    P.files.forEach(f => {
      if (home || f.tab || movingIds.has(f.id)) return;  // bug-check: an AV tab gets no job at all (run of show data, never a copy of the sheet)
      const on = f.targets.filter(t => picks[C.mediaImportPickKey(f, t.key)] && !t.has);
      const others = (Store.rows('Event Files') || []).filter(r => f.id && r['Drive ID'] === f.id && r['Event Key']).length;
      on.forEach(t => {
        const mode = C.mediaImportMode(t, { drive: /^[A-Za-z0-9_-]{10,}$/.test(f.id) && !/^demo-/.test(f.id) || Api.demo, shared: on.length + others > 1, keepCopies: m.keep, tab: !!f.tab });
        const jk = f.id + '|' + t.key; if (mode === 'link' || seen[jk]) return; seen[jk] = 1; jobs.push({ id: f.id, event: t.key, mode });
      });
    });
    let failed = 0, where = '', nCopy = 0, nShort = 0; const moved = [];
    let outside = '';
    for (let i = 0; i < jobs.length; i += 30) {
      m.adding = (moving.length ? 'Moving files into the PiRaiders folders, and making shortcuts and copies: ' : 'Making shortcuts and copies in the game folders: ') + Math.min(i + 30, jobs.length) + ' of ' + jobs.length + '…'; if (MIMP.st() === m) MIMP.draw();
      let r; try { r = await Api.mediaImportPlace({ jobs: jobs.slice(i, i + 30) }); } catch (e) { r = { done: [], failed: jobs.slice(i, i + 30) }; }
      if (r.outside) outside = r.where || '';
      (r.done || []).forEach(d => {
        if (d.mode === 'move') { P.files.forEach(f => { if (f.id === d.id && !f.tab) f.targets.forEach(t => { placed[C.mediaImportPickKey(f, t.key)] = d; }); }); const mv = moving.find(x => x.f.id === d.id); moved.push(Object.assign({ shared: !!(mv && mv.shared) }, d)); return; }
        P.files.forEach(f => { if (f.id === d.id) placed[C.mediaImportPickKey(f, d.event)] = d; }); if (d.mode === 'copy') nCopy++; else nShort++;
      });
      failed += (r.failed || []).length; if (r.where) where = r.where;
    }
    if (!MIMP.st() && !moved.length) return;  // bug-check: files already moved still get their rows (and Undo), even if the window was closed
    const used = [], out = C.mediaImportRows(App.M, P, picks, placed, { key: () => { const k = H.newKey('Event Files', used); used.push(k); return k; }, now: App.now(), play: m.play });
    const cops = m.cplan ? C.contactFileOps(App.M, m.cplan, m.cpicks, { now: App.now(), keyMax: (App.boot && App.boot.keyMax || {}).Contacts }) : [];
    const keepNow = C.importKeepCopies(App.M.settings) !== !!m.keep;
    if (!out.rows.length && !cops.length && !keepNow) { App.tmp.mimp = null; UI.closeModal(); UI.toast('Nothing new to add: those files are already on their events.'); return; }
    const evs = new Set(out.rows.filter(r => r['Event Key']).map(r => r['Event Key'])).size;
    Store.commit('Import media and scripts: ' + plural(out.rows.filter(r => r['Event Key']).length, 'file'), tx => {
      out.rows.forEach(r => tx.put('Event Files', r));
      cops.forEach(op => { if (op.row) tx.put(op.table, op.row); else tx.patch(op.table, op.key, op.patch); });
      const set = (k, v, note) => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: note }); };
      if (out.memo) set(C.IMPORT_NAMES_KEY, out.memo, 'Files you put on an event at Import media and scripts…, remembered by name for next year. Written by the app.');
      if (keepNow) set(C.IMPORT_COPIES_KEY, m.keep ? 'Yes' : 'No', 'Import media and scripts…: Yes = a file on several games that are over gets a copy in each game’s folder.');
      // 2.78.0 (R-98, 2018): its record in the Imports tab, one row per import (MED- and the minute)
      if (out.rows.length) IMPW.record(tx, { kind: 'Media', id: App.now().replace(/\D/g, '').slice(0, 12), name: [m.folder ? 'a Drive folder' : '', m.list ? 'an import list' : '', m.picked.length ? plural(m.picked.length, 'file') + ' you picked' : ''].filter(Boolean).join(', ') || 'Import media and scripts', added: out.rows.length, updated: 0, notes: plural(evs, 'event') });
    });
    m.adding = ''; App.tmp.mimp = null; UI.closeModal();
    const mine = Store.undo[Store.undo.length - 1];  // R-101: Undo here undoes this import only, never a newer edit
    // 2.89.0 (R-118 slice 6, 2194, 2298): saved to the Sheet at once; Undo saves the Sheet back too
    for (let i = 0; App.busy && i < 200; i++) await new Promise(r => setTimeout(r, 50));
    await App.save(false, true);
    const unsaved = !!App.saveError || mine.changes.some(c => Store.pending.has(c.table + '\u0001' + c.key));
    UI.toast('Added ' + plural(out.rows.filter(r => r['Event Key']).length, 'file') + ' to ' + plural(evs, 'event') + (nShort || nCopy ? ' (' + [nShort ? plural(nShort, 'shortcut') : '', nCopy ? plural(nCopy, 'copy', 'copies') : ''].filter(Boolean).join(', ') + ' in the game folders' + (where && !Api.demo ? ', ' + where.replace(/ › [^›]+$/, '') : '') + ')' : '') +
      (cops.length ? ', ' + plural(cops.filter(o => o.row).length, 'new contact') : '') + (moved.length ? '. Moved ' + plural(moved.length, 'file') + ' into the PiRaiders folders' : '') + (failed ? '. ' + plural(failed, 'file') + ' Google wouldn’t ' + (moving.length ? 'move, copy or shortcut (or already in the PiRaiders folders) is linked where it is' : 'copy or shortcut is linked instead') : '') +
      (outside && !Api.demo ? '. They went to My Drive › ' + outside.replace(/ › [^›]+$/, '') + ', not your PiRaiders folder: Settings › General › Drive and forms › Event files says why' : '') + (unsaved ? '. It isn’t in the Sheet yet: press Save to Sheet to try again' : ', saved to the Sheet') + '. Undo takes them off the events' + (moved.length ? ' and moves the files back' : '; shortcuts and copies stay in Drive') + '.', failed || unsaved ? 'err' : '', moved.length ? 30000 : 12000,
      [moved.length ? { label: 'Undo and move them back', run: () => MIMP.undo(moved, mine).then(() => { if (Store.pending.size) App.save(false, true); }) } : { label: 'Undo', save: true }].concat(MIMP.next(m, out.rows)));
  },
  /** 2.94.0 (R-118 step 6, 2349; DESIGN.md › Job chains, 17): Next after the import: Media checks on the game's Files tab (the game you opened
   * it from, else the first game still to come that got files), where Next: Run of show, then Next: Load the board, follow. Only opens. */
  next(m, rows) {
    const M = App.M, keys = rows.map(r => r['Event Key']).filter(Boolean), today = M.now.slice(0, 10);
    const ev = (m.event && keys.indexOf(m.event) >= 0 && M.eventByKey[m.event]) || keys.map(k => M.eventByKey[k]).filter(e => e && !e.independent && !e.cancelled && e.date >= today).sort((a, b) => String(a.date).localeCompare(b.date))[0];
    if (!ev || ev.independent) return [];
    return [{ label: 'Next: Media checks (' + C.fmtDate(ev.date) + ')', run: () => { App.tmp.chain17 = ev.key; App.tmp.chain17Sig = ''; Act.openEvent({ dataset: { event: ev.key, etab: 'files' } }); UI.chainHere('chain17'); UI.flash('[data-fid="chain17-next"]', true); } }];
  },
  /** B-14: moves the files back to the folder each came from (mode 'back') or into the PiRaiders folders again (mode 'move', which
   * records the folder it left in d.from). → the files it moved. */
  async shift(moved, mode) {
    const ok = [];
    for (let i = 0; i < moved.length; i += 30) {
      let r; try { r = await Api.mediaImportPlace({ jobs: moved.slice(i, i + 30).map(d => mode === 'back' ? { id: d.id, event: d.event, mode: 'back', from: d.from } : { id: d.id, event: d.event, mode: 'move', shared: !!d.shared }) }); } catch (e) { r = { done: [] }; }
      (r.done || []).forEach(x => { const d = moved.find(m => m.id === x.id); if (!d || !x.from) return; if (mode === 'move') d.from = x.from; ok.push(d); });
    }
    return ok;
  },
  /** B-14: once its files went back, Redo (Ctrl+Y) of the import moves them into the PiRaiders folders again, and a later Undo moves them
   * back, so the rows and the files never part. */
  hooks(moved, g) {
    const run = async (mode) => {
      const n = (await MIMP.shift(moved, mode)).length, all = n === moved.length;
      UI.toast((mode === 'move' ? 'Moved ' + n + ' of ' + plural(moved.length, 'file') + ' into the PiRaiders folders again' : 'Moved ' + n + ' of ' + plural(moved.length, 'file') + ' back where they were') + (all ? '.' : '. The rest: move them in Drive (their folder is in the file’s Notes).'), all ? '' : 'err', 10000);
    };
    g.onRedo = () => { run('move'); };
    g.onUndo = () => { run('back'); };
  },
  /** Undo (R-101): the rows come off; a file Move moved goes back into the folder it came from. */
  async undo(moved, mine) {
    const at = mine ? Store.undo.indexOf(mine) : -1;
    if (mine && at >= 0 && at !== Store.undo.length - 1) { UI.toast('Newer edits came after the import. Use Undo at the top to step back in order; the moved files stay in the PiRaiders folders (their old folder is in each file’s Notes).', 'err', 10000); return; }
    if (mine && mine.onUndo) { if (at === Store.undo.length - 1) Store.undoStep(); return; }  // B-14: its own Undo hook moves them back
    if (mine && at === Store.undo.length - 1) Store.undoStep();  // bug-check: already undone (Ctrl+Z): just move the files back
    if (!moved || !moved.length) return;
    const back = (await MIMP.shift(moved, 'back')).length;
    if (mine && back) MIMP.hooks(moved, mine);
    UI.toast(back === moved.length ? 'Moved ' + plural(back, 'file') + ' back where ' + (back === 1 ? 'it was' : 'they were') + '.' : 'Moved ' + back + ' of ' + plural(moved.length, 'file') + ' back. The rest: move them in Drive (their folder is in the file’s Notes).', back === moved.length ? '' : 'err', 10000);
  }
};

Object.assign(Act, {
  mimpOpen(el) { if (App.readOnly()) return; MIMP.open({ event: el && el.dataset ? el.dataset.event : '' }); },
  mimpClose() { const m = MIMP.st(); if (m && m.adding) return; App.tmp.mimp = null; UI.closeModal(); },
  mimpFolder(el) { const m = MIMP.st(); if (m) m.folder = el.value; },
  mimpList(el) { const m = MIMP.st(); if (m) m.list = el.value; },
  mimpChoose() { const i = $('#overlay input[type="file"][data-change="mimpFiles"]'); if (i) i.click(); },
  mimpFiles(el) { const list = Array.from(el.files || []); el.value = ''; MIMP.upload(list); },
  mimpUnpick(el) { const m = MIMP.st(); if (!m) return; m.picked.splice(+el.dataset.i, 1); MIMP.draw(); },
  mimpPick() { MIMP.browse(''); },
  mimpOpenFolder(el) { MIMP.browse(el.dataset.id); },
  mimpGo(el) { const m = MIMP.st(); if (m && m.pick) m.pick.go = el.value; },
  mimpGoOpen() { const m = MIMP.st(); if (m && m.pick && String(m.pick.go || '').trim()) MIMP.browse(String(m.pick.go).trim()); },
  mimpPickFile(el) { const m = MIMP.st(); if (!m || !m.pick) return; if (el.checked) m.pick.sel[el.dataset.id] = el.dataset.name; else delete m.pick.sel[el.dataset.id]; const n = Object.keys(m.pick.sel).length, b = $('#overlay [data-act="mimpPickDone"]'); if (b) { b.disabled = !n; b.textContent = 'Add ' + plural(n, 'file'); } },
  mimpPickDone() { const m = MIMP.st(); if (!m || !m.pick) return; Object.keys(m.pick.sel).forEach(id => { if (!m.picked.some(f => f.id === id)) m.picked.push({ id, name: m.pick.sel[id] }); }); m.pick = null; m.step = 'src'; MIMP.draw(); },
  mimpUseFolder(el) { const m = MIMP.st(); if (!m) return; m.folder = el.dataset.url || ''; m.pick = null; m.step = 'src'; MIMP.draw(); },
  mimpBack() { const m = MIMP.st(); if (!m) return; m.pick = null; m.step = 'src'; MIMP.draw(); },
  mimpBackSrc() { const m = MIMP.st(); if (!m || m.adding) return; m.step = 'src'; MIMP.draw(); },
  mimpRead() { MIMP.read(); },
  mimpReadAv(el) { const m = MIMP.st(); if (!m || m.adding) return; if (!m.picked.some(f => f.id === el.dataset.id)) m.picked.push({ id: el.dataset.id, name: el.dataset.name }); MIMP.read(); },  // 2.81.2 (R-116, 2106)
  mimpTick(el) { const m = MIMP.st(); if (!m) return; m.picks[el.dataset.pk] = el.checked; MIMP.draw(); },
  mimpPlay(el) { const m = MIMP.st(); if (!m) return; m.play[el.dataset.id] = el.checked; },
  mimpKeep(el) { const m = MIMP.st(); if (!m) return; m.keep = el.checked; MIMP.draw(); },
  mimpMove(el) { const m = MIMP.st(); if (!m) return; m.move = el.dataset.v === 'move'; MIMP.draw(); },  // 2.69.0 (R-101)
  mimpContact(el) { const m = MIMP.st(); if (!m) return; m.cpicks[+el.dataset.i] = el.checked; MIMP.draw(); },
  /** + Another event… / Pick its event…: put the file on it, ticked (remembered for next year when it had no sure match). */
  mimpAddEv(el) {
    const m = MIMP.st(), ev = App.M.eventByKey[el.value]; if (!m || !ev) return;
    const [id, gid] = String(el.dataset.file).split('|'), f = m.plan.files.find(x => x.id === id && (x.tab ? x.tab.gid : '') === gid); if (!f) return;
    if (!f.targets.some(t => t.key === ev.key)) f.targets.push({ key: ev.key, date: ev.date, name: ev.name, when: '', len: '', ticked: true, has: false, over: C.eventOverAt(ev) <= App.M.now.slice(0, 16), best: false });
    m.picks[C.mediaImportPickKey(f, ev.key)] = true; MIMP.draw();
  },
  mimpAdd() { MIMP.add(); }
});
['mimpAdd'].forEach(a => EDIT_ACTS.add(a));

/* Ad copy… from a file (your comment on the "no read" warning): drop a Word file on the box, pick one from this computer, or paste a Google Doc link. */
Object.assign(Act, {
  async efCopyFromDoc() {
    const m = App.tmp.efCopy, url = await UI.prompt('Ad copy from a Google Doc', 'Paste the link of the Google Doc (or a Word file in Drive) with the words the PA reads.', '', 'Read it');
    if (!url) return; const id = C.driveFileId(url); if (!id) { UI.toast('That isn’t a Google Drive or Docs link.', 'err'); return; }
    Act._efCopyFill(await Act._efCopyRead({ id }), m);  // B-24: the words go only to the ad they were picked for
  },
  efCopyFromFile() { const i = $('#overlay input[data-change="efCopyFile"]'); if (i) i.click(); },
  async efCopyFile(el) { const f = el.files && el.files[0]; el.value = ''; const m = App.tmp.efCopy; if (f) Act._efCopyFill(await Act._efCopyLocal(f), m); },
  async _efCopyLocal(f) {
    if (f.size > C.EVENT_FILE_MAX) return { message: 'That file is over 10 MB.' };
    const mime = /\.docx$/i.test(f.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : /\.txt$/i.test(f.name) ? 'text/plain' : f.type;
    if (mime === 'text/plain') return { text: await f.text() };
    if (!/wordprocessingml/.test(mime)) return { message: 'Use a Word .docx, a text file or a Google Doc.' };
    const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return Act._efCopyRead({ data: btoa(bin), mime });
  },
  async _efCopyRead(p) {
    const wait = UI.toast('Reading the file…', '', 20000);
    try { return await Api.mediaImportText(p); } catch (e) { return { message: String(e.message || e) }; } finally { if (wait) wait.remove(); }
  },
  _efCopyFill(r, m) {
    if (m !== undefined && App.tmp.efCopy !== m) { UI.toast('That Ad copy… window was closed while the file was read, so its words went nowhere. Open the ad’s Ad copy… and pick the file again.', '', 8000); return; }  // B-24: closed, or another ad's window opened, while the file was read
    const box = $('#efCopyText'); if (!box) return;
    if (!r || !r.text) { UI.toast((r && r.message) || 'No words found in that file.', 'err', 8000); return; }
    const was = box.value; box.value = String(r.text).slice(0, 4000); box.focus();
    UI.toast('The words are in the box. Check them, then Save.', '', 8000, was.trim() ? { label: 'Put the old words back', run: () => { const b2 = $('#efCopyText'); if (b2) b2.value = was; } } : undefined);  // bug-check: what you typed isn't lost
  }
});
