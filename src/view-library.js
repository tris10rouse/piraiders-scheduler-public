/* PiRaiders Scheduler — Library › Media (R-179 part 1, row 24s; decisions 3826–3829, 3837–3839; was two panes, R-158 part 1).
 * One full-width table, one row per file (the Event Files rows of the same file are one row "on N games"), Group by None · Game · School ·
 * Venue, Type chips with counts, the filters (Game, School, Venue, Sponsor, When, Show what the app made, school year) and
 * "N filters on · Clear"; ticks → Put on games…; cards at phone width. The rule is Core.libraryFiles; this file only draws it.
 * Read-and-place only: nothing here saves (Import media and scripts… is the one main button).
 * Q-153 (his Dec 11 design): Group by Drive folder (nested folders), every group folds (remembered: App.ui.libFold), Fold all / Open all,
 * Show the archive, Sort: Usual · Date added. */
/** Q-153: the media files' Drive folders, asked of the server as the app opens (Api.mediaFolders; again while its time cap leaves files,
 * and for a file saved since), and the folds' motion, for Library › Media and the Media Organizer's small list. */
const MFOLD = {
  /** Finish #25: when the server's time cap stopped it (more), the page asks again after PAUSE ms, at most TRIES times. */
  TRIES: 5, PAUSE: 4000,
  /** The Drive IDs this load has asked about: a file added since (an import, Add…) is asked about once more. */
  asked: {},
  /** { <Drive ID>: "Sponsors › Taco Place" }; null until the server answers (the first call asks). */
  map() {
    const t = App.tmp.mediaFolders;
    if (!t && App.M && !MFOLD.ids().length) App.tmp.mediaFolders = { folders: {} };  // Finish #25: nothing the server looks up (an older year on screen): no call
    else if (!t || (t.folders && !t.asking && MFOLD.fresh().length)) MFOLD.ask(false);
    return App.tmp.mediaFolders.folders;
  },
  /** The Drive IDs the server looks up (Core.mediaFolderIds: the Active School Year's, whatever year the masthead shows), leaving out rows
   * not saved yet: the server can't know them, so they are asked about once the save lands (its redraw calls map()). */
  ids() {
    const P = (typeof Store !== 'undefined' && Store.pending) || new Map(), I = MFOLD._ids;
    if (I && I.M === App.M && I.P === P && I.n === P.size && I.rev === Store.rev) return I.list;  // once per change: a redraw asks for every row
    const list = App.M ? C.mediaFolderIds(App.M, { skip: r => P.has('Event Files\u0001' + String(r['File Key'] || '')) }) : [];
    MFOLD._ids = { M: App.M, P, n: P.size, rev: Store.rev, list };
    return list;
  },
  /** The ones never asked about and not in the map: files an import or Add… added since the last ask. */
  fresh() { const F = (App.tmp.mediaFolders || {}).folders || {}; return MFOLD.ids().filter(id => !MFOLD.asked[id] && !Object.prototype.hasOwnProperty.call(F, id)); },
  /** Ask the server (again: a retry after its time cap stopped it, counted against TRIES). The map already shown stays until the answer. */
  ask(again) {
    const t = App.tmp.mediaFolders, tries = again && t ? (t.tries || 0) + 1 : 0;
    clearTimeout(MFOLD.timer); MFOLD.timer = 0;
    MFOLD.ids().forEach(id => { MFOLD.asked[id] = 1; });
    App.tmp.mediaFolders = Object.assign({}, t || {}, { loading: !(t && t.folders), folders: (t && t.folders) || null, asking: true, tries, failed: null });
    const seq = MFOLD.seq = (MFOLD.seq || 0) + 1, mine = () => seq === MFOLD.seq;  // an older ask's answer never replaces a newer one's
    Promise.resolve().then(() => WAIT.quiet(() => Api.mediaFolders())).then(r => {
      if (!mine()) return;
      const more = !!(r && r.more);
      App.tmp.mediaFolders = { folders: (r && r.folders) || {}, more, left: Math.max(0, Number(r && r.left) || 0), tries };
      if (more && tries < MFOLD.TRIES) MFOLD.timer = setTimeout(() => MFOLD.ask(true), MFOLD.PAUSE);
      MFOLD.redraw();
    }).catch(e => { if (!mine()) return; const o = App.tmp.mediaFolders || {}; App.tmp.mediaFolders = { folders: o.folders || {}, failed: String((e && e.message) || e), tries }; MFOLD.redraw(); });
  },
  /** A line under the list while the folders are on their way, while the server still has files to look up, or when it couldn't say. */
  note() {
    const t = App.tmp.mediaFolders || {}, p = s => '<p class="muted mfold-note" data-mfold-note role="status">' + esc(s) + '</p>';
    if (t.loading) return p('Looking up the Drive folders…');
    if (t.failed) return p('Couldn’t look up the Drive folders: ' + t.failed);
    if (t.more && t.left) return p((t.tries || 0) < MFOLD.TRIES ? 'Still looking up ' + plural(t.left, 'file') + '…' : plural(t.left, 'file') + ' not looked up yet. They’re looked up the next time the app opens.');
    return '';
  },
  /** Redraw the page the folders change, but never under a drag or a press of the Media Organizer (its list would move under the
   * pointer): the next redraw (the drop's) picks them up. */
  redraw() {
    const t = App.ui.tab, s = App.tmp.byev || {};
    if ((t !== 'e-library' && t !== 'e-byevent') || $('#overlay') || s.drag || s.sel || MFOLD.busy) return;
    UI.render();
  },
  /** A fold (§ 9: a fold, --dur-2, --ease-out; transform and opacity only): the rows fade and slide up as they close (a little faster),
   * and in as they open. out(els, done) runs done once they are gone; in(els) after the redraw. */
  ms() { const cs = getComputedStyle(document.documentElement); return { dur: parseFloat(cs.getPropertyValue('--dur-2')) || 0, ease: cs.getPropertyValue('--ease-out').trim() || 'ease-out' }; },
  out(els, done) {
    els = (els || []).filter(Boolean);
    if (!els.length || !Element.prototype.animate || MFOLD.busy) { if (!MFOLD.busy) done(); return; }
    MFOLD.busy = true; const m = MFOLD.ms();
    const A = els.map(el => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: Math.round(m.dur * 0.8), easing: m.ease, fill: 'forwards' }));
    Promise.all(A.map(a => a.finished.catch(() => null))).then(() => { MFOLD.busy = false; done(); });
  },
  in(els) {
    els = (els || []).filter(Boolean); if (!els.length || !Element.prototype.animate) return;
    const m = MFOLD.ms();
    els.forEach(el => el.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: m.dur, easing: m.ease }));
  },
  /** Under a folder: the path is the folder itself or one of its subfolders. */
  under(path, top) { return !!top && (path === top || path.indexOf(top + ' › ') === 0); }
};
/** Q-152 (his Dec 11 design): what a piece of media is (a dropdown: a guess shows "(guess)" and a ✓ that confirms it; its Drive folder can
 * settle the guess) and one small icon per playback system it plays on at its coming games (dim: not loaded yet; green: loaded), beside its
 * name on Library › Media and on each row of On your selection. The rule is Core.mediaInfo; picking writes Core.mediaRolePatch. */
const MROLE = {
  /** Core.mediaInfo once per model and folder map (each redraw of a long list asks it for every row). */
  of(ids, x) {
    const F = MFOLD.map() || {};
    if (MROLE._m !== App.M || MROLE._f !== F) { MROLE._m = App.M; MROLE._f = F; MROLE._of = C.mediaInfo(App.M, { folders: F }); }
    return MROLE._of(ids, x);
  },
  /** The dropdown, its ✓ and the icons. fid: a short name for the row (data-fid). Finish #27: nothing for a sound, a read or another file
   * (only a video, picture or slideshow has one); a slideshow is one piece: its first picture's Library row carries the dropdown (written on
   * every picture), its other pictures say which slideshow they are in; a past school year (x.year) shows the value, read only, no icons. */
  html(ids, x, fid) {
    const I = MROLE.of(ids, x); if (!I.fits) return '';
    if (I.slideshow && !I.slideshow.lead) return '<span class="mrole" data-mrole="' + esc(fid) + '" data-mrole-part><span class="mrole-none" title="What it is is set once for the whole slideshow, beside its first picture">' + esc('Part of the slideshow ' + I.slideshow.label) + '</span></span>';
    const past = !!x.year && x.year !== App.M.year, ro = App.readOnly() || past, word = C.mediaRoleWord(I.role), name = I.name || x.name, idj = JSON.stringify(I.ids);
    const how = past ? 'An earlier school year: shown as it was, not changed here' : I.folder ? 'Its Drive folder says so: ' + I.folder : I.guess ? 'A guess from its name and kind. Press ✓ if it’s right, or pick what it is.' : I.slideshow ? 'What it is, on every picture of the slideshow.' : 'What it is, on every copy of it.';
    const pick = ro ? '<span class="mrole-w" data-mrole-ro title="' + esc(how) + '">' + esc(word + (I.guess ? ' (guess)' : '')) + '</span>'
      : '<select class="sel sm mrole-sel' + (I.guess ? ' guess' : '') + '" data-change="mroleSet" data-ids="' + esc(idj) + '" data-name="' + esc(name) + '" data-fid="mrole-' + esc(fid) + '" aria-label="' + esc('What ' + name + ' is') + '" title="' + esc(how) + '">' +
        C.MEDIA_ROLES.map(r => '<option value="' + r[0] + '"' + (r[0] === I.role ? ' selected' : '') + '>' + esc(r[1] + (r[0] === I.role && I.guess ? ' (guess)' : '')) + '</option>').join('') + '</select>';
    const ok = I.guess && !ro ? '<button class="icon-btn sm mrole-ok" data-act="mroleOk" data-ids="' + esc(idj) + '" data-name="' + esc(name) + '" data-role="' + esc(I.role) + '" data-fid="mrole-ok-' + esc(fid) + '" aria-label="' + esc('The guess is right: ' + name + ' is ' + word) + '" title="' + esc('Confirm the guess: it’s a ' + word) + '">' + icon('check', 'ico-sm') + '</button>' : '';
    const sys = past ? '' : I.machines.length ? I.machines.map(m => {
      const t = m.name + (m.venue ? ' (' + m.venue + ')' : '') + ': ' + (m.slideshow ? 'on it (a slideshow has nothing to load)' : m.loaded ? 'loaded' : 'not loaded yet');
      return '<span class="mrole-mi' + (m.loaded ? ' on' : '') + '" role="img" data-mrole-sys="' + esc(m.key) + '" aria-label="' + esc(t) + '" title="' + esc(t) + '">' + icon(PBS.KIND_ICON[m.kind] || 'screen', 'ico-sm') + '</span>';
    }).join('') : '<span class="mrole-none" title="It isn’t on a coming game at a playback system">No machine</span>';
    return '<span class="mrole" data-mrole="' + esc(fid) + '" data-mrole-role="' + esc(I.role) + '"' + (I.guess ? ' data-mrole-guess' : '') + '>' + pick + ok + (sys ? '<span class="mrole-ms">' + sys + '</span>' : '') + '</span>';
  },
  /** Picking (or ✓): on every copy of the file (every picture of a slideshow), one save, one Undo, a toast that counts games. */
  set(el, role) {
    const ids = JSON.parse(el.dataset.ids || '[]'), name = el.dataset.name || '', word = C.mediaRoleWord(role), fid = el.dataset.fid || '';
    const p = C.mediaRolePatch(App.M, ids, role), games = C.mediaRoleGames(App.M, ids);
    if (!p.length || !word) { UI.render(); return; }
    Store.commit('What it is: ' + name + ' · ' + word, tx => p.forEach(x => tx.patch('Event Files', x.key, { Data: x.Data })));
    UI.render();
    UI.toast(name + ': ' + word + (games > 1 ? ', on all ' + games + ' games' : '') + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
    const b = $('[data-fid="' + cssv(fid.replace(/^mrole-ok-/, 'mrole-')) + '"]'); if (b) b.focus({ preventScroll: true });
  }
};
Object.assign(Act, {
  mroleSet(el) { MROLE.set(el, el.value); },
  mroleOk(el) { MROLE.set(el, el.dataset.role); }
});
['mroleSet', 'mroleOk'].forEach(a => EDIT_ACTS.add(a));
/** Q-154 (his Dec 11 words on the Q-150 prototype): a slideshow is one row on Library › Media. A Google Slides slideshow lists its slide
 * pictures' names and says its slides and title change in Google Slides; a slideshow of pictures shows its pictures as numbered chips (× takes
 * one out), Edit title and Add the ticked pictures. Make a slideshow… on the ticked bar makes one from two or more ticked pictures, then jumps
 * to its row, lit green for 3 seconds. Each is one save with Undo. The rules are Core.slideshowMake, slideshowRename, slideshowAdd, slideshowOut. */
const SSHOW = {
  LIT_MS: 3000,  // his words: lit green for 3 seconds (--dur-lit)
  tickN: 0,  // the ticked pictures that can join, counted once per redraw of the page
  /** Under the slideshow's name. */
  html(x, ro) {
    const pics = x.pics || [];
    if (x.show === 'deck') return '<span class="lib-ss" data-lib-ss="deck">' + (pics.length ? '<span class="lib-ssn" data-lib-ss-names>' + esc(pics.map(p => p.name).join(', ')) + '</span>' : '') + '<span class="lib-ssnote">Change its slides or title in Google Slides.</span></span>';
    const chips = pics.map((p, i) => '<span class="lib-chip" data-lib-chip="' + esc(p.fid) + '"><span class="lib-chipn">' + (i + 1) + '</span><span class="lib-chipt">' + esc(p.name) + '</span>' +
      (ro ? '' : '<button class="lib-chipx" data-act="libSsOut" data-id="' + esc(x.id) + '" data-pic="' + esc(p.fid) + '" data-name="' + esc(p.name) + '" data-fid="lib-ss-out-' + esc(p.key) + '" aria-label="' + esc('Take ' + p.name + ' out of the slideshow') + '" title="Take it out: it becomes its own item again">×</button>') + '</span>').join('');
    const n = SSHOW.tickN, acts = ro ? '' : '<span class="lib-ssacts"><button class="linkish" data-act="libSsEdit" data-id="' + esc(x.id) + '" data-fid="lib-ss-edit-' + esc(x.key) + '">Edit title</button>' +
      (n ? '<button class="linkish" data-act="libSsAdd" data-id="' + esc(x.id) + '" data-fid="lib-ss-add-' + esc(x.key) + '">' + esc('Add the ' + plural(n, 'ticked picture')) + '</button>' : '<span class="muted" data-lib-ss-tick>Tick pictures to add them</span>') + '</span>';
    return '<span class="lib-ss" data-lib-ss="pictures"><span class="lib-chips">' + chips + '</span>' + acts + '</span>';
  },
  /** Edit title: the box in the name's place, Save and Cancel. */
  titleBox(x) {
    const v = (App.tmp.libSsEdit || {}).title; const val = v === undefined ? x.name : v;
    return '<span class="lib-sstitle" data-lib-ss-title><input class="inp sm" maxlength="60" aria-label="' + esc('New title for ' + x.name) + '" data-input="libSsEditType" data-enter="libSsEditGo" data-id="' + esc(x.id) + '" data-fid="lib-ss-title" value="' + esc(val) + '">' +
      '<button class="btn xs primary" data-act="libSsEditGo" data-id="' + esc(x.id) + '" data-fid="lib-ss-title-save">Save</button><button class="linkish" data-act="libSsEditX" data-fid="lib-ss-title-x">Cancel</button></span>';
  },
  /** On the ticked bar, with two or more ticked pictures: Make a slideshow…, then a title box and Make it. */
  makeBar(tk) {
    SSHOW.tickN = App.readOnly() ? 0 : C.slideshowPicks(App.M, tk.map(o => o.k)).pics;
    if (SSHOW.tickN < 2) return '';
    const s = App.tmp.libSsMake;
    if (!s) return '<button class="btn sm" data-act="libSsMake" data-fid="lib-ss-make" title="The ticked pictures become one slideshow: one item on every game they are on">Make a slideshow…</button>';
    return '<span class="lib-ssmk" data-lib-ss-make><input class="inp sm" maxlength="60" placeholder="Slideshow title" aria-label="Slideshow title" data-input="libSsMakeType" data-enter="libSsMakeGo" data-fid="lib-ss-make-title" value="' + esc(s.title || '') + '">' +
      '<button class="btn sm primary" data-act="libSsMakeGo" data-fid="lib-ss-make-go">Make it</button><button class="linkish" data-act="libSsMakeX" data-fid="lib-ss-make-x">Cancel</button></span>';
  },
  count(P) { return plural(P.n, 'picture') + (P.games ? ', on ' + plural(P.games, 'game') : '') + '.'; },
  /** A slideshow's picture files left as they were, for the toast. */
  left(P) {
    const L = [P.inShow ? plural(P.inShow, 'ticked file') + ' already in a slideshow ' + (P.inShow === 1 ? 'was' : 'were') + ' left as ' + (P.inShow === 1 ? 'it was' : 'they were') : '',
      P.notPic ? plural(P.notPic, 'ticked file') + ' that ' + (P.notPic === 1 ? 'isn’t a picture was' : 'aren’t pictures were') + ' left out' : ''].filter(Boolean).join('; ');
    return L ? ' ' + L.charAt(0).toUpperCase() + L.slice(1) + '.' : '';
  },
  /** One save, one Undo, a toast. */
  save(label, patches, msg, P) {
    const used = [], now = App.now(), year = App.M.year;
    Store.commit(label, tx => {
      patches.forEach(p => tx.patch('Event Files', p.key, { Button: p.Button, Data: p.Data }));
      ((P && P.add) || []).forEach(a => { const key = H.newKey('Event Files', used); used.push(key); tx.put('Event Files', C.slideshowNewRow(a, { key, year: (a.event && App.M.eventByKey[a.event] && App.M.eventByKey[a.event].row['School Year']) || year, now })); });
      ((P && P.remove) || []).forEach(k => tx.del('Event Files', k));
    });
    UI.render();
    UI.toast(msg, '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  rowEl(id) { return $$('[data-lib-row]').find(r => r.dataset.libRow === id) || null; },
  /** Go to a slideshow's row: shown (its group unfolded; a filter that hides it cleared), scrolled to the middle, lit green (App.tmp.libLit,
   * so a redraw while it fades keeps it where it was: LIB.row draws the class with the time gone as a negative delay). */
  go(id) {
    if (!SSHOW.rowEl(id)) {
      let D = LIB.data();
      if (!D.rows.some(r => r.id === id)) { App.ui.libF = {}; App.ui.libKind = 'all'; App.persistUI(); UI.render(); D = LIB.data(); UI.toast('Filters cleared to show it'); }
      const g = D.groups.find(x => x.rows.indexOf(id) >= 0);
      if (g && (LIB.folded(D.group, g.key) || g.past)) { const f = Object.assign({}, App.ui.libFold || {}); delete f[LIB.foldKey(D.group, g.key)]; App.ui.libFold = f; if (g.past) App.ui.libPastOpen = true; App.persistUI(); }
    }
    App.tmp.libLit = { id, at: Date.now() };
    UI.render();
    const el = SSHOW.rowEl(id); if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const f = el.querySelector('[data-act="libSsEdit"]'); if (f) f.focus({ preventScroll: true }); else { el.tabIndex = -1; el.focus({ preventScroll: true }); }  // Finish #28: focus stays with the row, never the page
    clearTimeout(SSHOW._t); SSHOW._t = setTimeout(() => { App.tmp.libLit = null; $$('tr.lib-lit').forEach(r => r.classList.remove('lib-lit')); }, SSHOW.LIT_MS);
  },
  /** LIB.row's class and style for a lit row. */
  lit(x) {
    const L = App.tmp.libLit; if (!L || L.id !== x.id) return null;
    const gone = Date.now() - L.at; return gone < SSHOW.LIT_MS ? { cls: ' lib-lit', style: ' style="--lit-at:-' + Math.max(0, gone) + 'ms"' } : null;
  },
  /** Put on games… with a slideshow ticked: every picture of it, once each: the copy on the ticked copy's game, else the Library's (Finish #28:
   * a picture that game doesn't have comes from the Library), never the deck's own Google Slides file. */
  keysWith(x, k) {
    const r = Store.get('Event Files', k), out = C.slideshowPutKeys(App.M, x.keys, String((r || {})['Event Key'] || ''));
    return out.length ? out : [k];
  },
  ticks() { return LIB.tickedRows().map(o => o.k); }
};
Object.assign(Act, {
  libSsMake() { App.tmp.libSsMake = { title: '' }; UI.render(); const b = $('[data-fid="lib-ss-make-title"]'); if (b) b.focus(); },
  libSsMakeType(el) { if (App.tmp.libSsMake) App.tmp.libSsMake.title = el.value; },
  libSsMakeX() { App.tmp.libSsMake = null; UI.render(); const b = $('[data-fid="lib-ss-make"]'); if (b) b.focus(); },
  libSsMakeGo() {
    const box = $('[data-fid="lib-ss-make-title"]'), P = C.slideshowMake(App.M, SSHOW.ticks(), box ? box.value : (App.tmp.libSsMake || {}).title);
    if (!P.ok) { UI.toast(P.msg); if (box) box.focus(); return; }
    App.tmp.libSsMake = null; App.tmp.libTicks = {};
    SSHOW.save('Make the slideshow ' + P.title, P.patches, 'Made the slideshow “' + P.title + '”: ' + SSHOW.count(P) + SSHOW.left(P), P);
    SSHOW.go(P.id);
  },
  libSsEdit(el) {
    App.tmp.libSsEdit = { id: el.dataset.id }; UI.render();
    const b = $('[data-fid="lib-ss-title"]'); if (b) { b.focus(); b.select(); }
  },
  libSsEditType(el) { if (App.tmp.libSsEdit) App.tmp.libSsEdit.title = el.value; },
  libSsEditX() { const id = (App.tmp.libSsEdit || {}).id; App.tmp.libSsEdit = null; UI.render(); const r = id && SSHOW.rowEl(id), b = r && r.querySelector('[data-act="libSsEdit"]'); if (b) b.focus(); },
  libSsEditGo(el) {
    const id = el.dataset.id, box = $('[data-fid="lib-ss-title"]'), old = (C.libraryFiles(App.M, {}).rows.find(r => r.id === id) || {}).name || '';
    const P = C.slideshowRename(App.M, id, box ? box.value : '');
    if (!P.ok) { UI.toast(P.msg); if (box) box.focus(); return; }
    App.tmp.libSsEdit = null;
    if (!P.patches.length) { UI.render(); return; }
    SSHOW.save('Rename the slideshow ' + old, P.patches, 'Renamed the slideshow “' + old + '” to “' + P.title + '”.');
    const r = SSHOW.rowEl(P.id), b = r && r.querySelector('[data-act="libSsEdit"]'); if (b) b.focus({ preventScroll: true });
  },
  libSsAdd(el) {
    const P = C.slideshowAdd(App.M, el.dataset.id, SSHOW.ticks());
    if (!P.ok) { UI.toast(P.msg); return; }
    App.tmp.libTicks = {};
    SSHOW.save('Add pictures to the slideshow ' + P.title, P.patches, 'Added ' + plural(P.pics, 'picture') + ' to “' + P.title + '”: ' + SSHOW.count(P) + SSHOW.left(P), P);
    const r = SSHOW.rowEl(P.id), b = r && r.querySelector('[data-act="libSsEdit"]'); if (b) b.focus({ preventScroll: true });
  },
  libSsOut(el) {
    const id = el.dataset.id, P = C.slideshowOut(App.M, id, el.dataset.pic), title = (C.libraryFiles(App.M, {}).rows.find(r => r.id === id) || {}).name || '';
    if (!P.ok) { UI.toast(P.msg); return; }
    SSHOW.save('Take ' + el.dataset.name + ' out of the slideshow', P.patches, '“' + el.dataset.name + '” left the slideshow “' + title + '”: it is its own item again.' + (P.games ? ' It came off ' + plural(P.games, 'game') + ' it was on only through the slideshow.' : ''), P);
    const r = SSHOW.rowEl(id), b = r && (r.querySelector('.lib-chipx') || r.querySelector('[data-act="libSsEdit"]')); if (b) b.focus({ preventScroll: true });
  }
});
['libSsMake', 'libSsMakeGo', 'libSsEdit', 'libSsEditGo', 'libSsAdd', 'libSsOut'].forEach(a => EDIT_ACTS.add(a));
/** Q-155 (his Dec 11 words on the Q-150 prototype): "Allow double clicking of the name of any media anywhere to bring it to the item in the
 * library tab with a green highlight and scroll to of that option." A media name carries its piece's id (MEDIAGO.attr: data-media-name);
 * two clicks on it within DBL_MS at the same spot open Library › Media on its row (Core.mediaLibIds), scrolled to the middle and lit green
 * (SSHOW.go), shown first: the archive when it is archived, a filter that hides it cleared, its group unfolded. Told by timing, as BYEV's
 * bubbles are: the first click on a list item may redraw it (pressing media), so the browser's own dblclick never comes. */
const MEDIAGO = {
  DBL_MS: 450,  // the row's words: two clicks within 450 ms
  last: null,
  /** The attributes for a media name: its id and the hover hint. */
  attr(id) { return id ? ' data-media-name="' + esc(id) + '" data-dbl-tip="find it in Library › Media"' : ''; },
  /** Press and hold (phone, tablet) and Shift+Enter reach a media name through DBL (DBL.target finds it, DBL.run comes here). */
  run(id) { UI.closePop(); MEDIAGO.last = null; MEDIAGO.go(id); },
  /** A click inside a box (a game's Files tab name, open to rename it) is the box's own: selecting a word, placing the cursor. */
  inBox(t) { return !!(t && t.closest && t.closest('input, textarea, select, .cell.open')); },
  /** How far apart the two clicks may land: a finger's taps land further apart than a mouse's (Chromium moves a tap up to ~15 px). */
  near(e) { return e.pointerType === 'touch' || e.pointerType === 'pen' ? 24 : 12; },
  /** The click listener (window, capture: before DBL's and the list's own handlers, so the second click presses nothing). */
  click(e) {
    const now = performance.now(), L = MEDIAGO.last, t = e.target;
    if (now < DBL.swallowUntil) { MEDIAGO.last = null; return; }  // the tap that ends a press and hold (DBL already went)
    // The second click counts at the same spot whatever is under it now: pressing media shows "Now press where …" above the small list, so
    // the list moves down under the mouse (as DBL runs the first click's action). On a closed Files tab name the first click opened its box:
    // the second, in that box, still counts while nothing is typed in it; a double click in a box that was already open is the box's own.
    if (L && e.button === 0 && now - L.t < MEDIAGO.DBL_MS && Math.abs(e.clientX - L.x) + Math.abs(e.clientY - L.y) <= MEDIAGO.near(e) && MEDIAGO.second(L, t)) {
      MEDIAGO.last = null; e.preventDefault(); e.stopPropagation(); MEDIAGO.go(L.id); return;
    }
    const el = e.button === 0 && e.detail <= 1 && t && t.closest && !MEDIAGO.inBox(t) ? t.closest('[data-media-name]') : null;
    MEDIAGO.last = el ? { id: el.dataset.mediaName, t: now, x: e.clientX, y: e.clientY, cell: el.classList.contains('cell') ? el : null } : null;
  },
  /** Whether the second click may go: anywhere but a box, or in the box its first click opened while nothing is typed in it. */
  second(L, t) {
    if (!MEDIAGO.inBox(t)) return true;
    const b = L.cell && L.cell.contains(t) && L.cell.querySelector('.cell-box');
    return !!b && CELL.val(b) === b._was;
  },
  /** Open Library › Media on the piece's row. The first click may have pressed it in a media list: never left pressed. */
  go(id) {
    if (typeof BYEV !== 'undefined') BYEV.st().sel = '';
    if (typeof PBS !== 'undefined') PBS.st().sel = '';
    const ids = C.mediaLibIds(App.M, id), base = LIB.opts(), clear = { type: 'all' };
    LIB.F_KEYS.forEach(k => { clear[k] = ''; });
    const find = o => { const D = C.libraryFiles(App.M, Object.assign({}, base, o)); return ids.filter(x => D.rows.some(r => r.id === x))[0] || ''; };
    const arch = base.group === 'folder' && !base.archive;
    let to = find({}), open = false;
    if (!to && arch) { to = find({ archive: true }); open = !!to; }
    if (!to) to = find(clear);
    if (!to && arch) { to = find(Object.assign({ archive: true }, clear)); open = !!to; }
    if (!to) { UI.render(); UI.toast('It isn’t in Library › Media.'); return; }
    if (open) App.ui.libArchive = true;
    UI.goTo({ tab: 'e-library' });
    SSHOW.go(to);
  }
};
window.addEventListener('click', MEDIAGO.click, true);
const LOGOS = {
  health() { const L = MACH.list(), t = App.tmp.machines; return C.logosHealth(App.M, L, L && t && t.error); },
  dot(h) { return '<span class="pbs-h" data-logos-health="' + esc(h.state) + '" title="' + esc(h.title) + '">' + PBS.dot(h.state) + esc(h.words) + (h.state === 'warn' ? '<span class="sr">. ' + esc(h.title) + '</span>' : '') + '</span>'; },
  machines() { return (App.M.boards || []).some(b => C.boardHasCourier(b) && b.active); },
  html(fid) {
    const h = LOGOS.health(); if (!h.n && !h.rows.length) return '';
    return '<span class="ef-look fk-graphic" aria-hidden="true">' + icon('image', 'ico-sm') + '</span><span class="logos-fn"><b>Logos</b><span class="lib-sub">' + plural(h.n, 'school logo') + '</span><span class="row logos-r">' +
      LOGOS.dot(h) + '<button class="linkish" data-act="logosGo" data-fid="' + esc(fid) + '">' + (LOGOS.machines() ? 'Health check ›' : 'Library › Schools ›') + '</button></span></span>';
  },
  fill() { $$('[data-logos-health]').forEach(e => { e.outerHTML = LOGOS.dot(LOGOS.health()); }); }
};
Object.assign(Act, {
  /** Q-172 step 1: Health check › opens the Media Router on Sort by playback with the machine that is behind on logos (else the first with a
   * courier) open; a machine in no venue is under Other scoreboards and machines there. */
  logosGo() {
    if (!LOGOS.machines()) { UI.goTo({ tab: 'e-schools' }); return; }
    const where = LOGOS.where();
    if (!where) { UI.goTo(PBS.spec({ health: true })); return; }
    UI.goTo({ tab: 'e-byevent', ui: { byevSort: 'playback', pbsVenue: where.venue, pbsSys: where.sys, pbsGame: '' }, to: '[data-pbs-check="' + cssv(where.sys) + '"]' });
  }
});
/** Q-172 step 1: the venue and system the Logos item's Health check › opens: a machine C.logosHealth names as behind first. → { venue, sys } or null. */
LOGOS.where = function () {
  const V = C.playbackVenues(App.M), use = C.boardScoreboardsInUse(App.M).map(b => b.key);
  const behind = (MACH.list() || []).filter(m => (m.health || []).some(h => use.indexOf(h.board) >= 0 && h.logos && +h.logos.have < +h.logos.of)).map(m => m.board);  // C.logosHealth's rule for behind
  const all = []; V.forEach(v => v.systems.forEach(b => { if (C.boardHasCourier(b)) all.push({ venue: v.key, sys: b.key }); }));
  return all.find(x => behind.indexOf(x.sys) >= 0) || all[0] || null;
};
const LIB = {
  LOOK_ICON: { video: 'film', graphic: 'image', audio: 'sound', script: 'doc', ros: 'rows', board: 'board', other: 'clip' },
  F_KEYS: ['game', 'school', 'venue', 'sponsor', 'when', 'year'],  // Q-027 part 1a: On the TriCaster (tri) went with Next game
  group() { return C.libraryGroup(App.ui.libGroup); },
  /** The filters as remembered on this computer (3839). */
  f() { const f = Object.assign({}, App.ui.libF || {}); LIB.F_KEYS.forEach(k => { if (f[k] === undefined) f[k] = ''; }); delete f.tri; return f; },
  data() { return C.libraryFiles(App.M, LIB.opts()); },
  /** What the page asks libraryFiles for: Group by, Type, the filters, the sort, the archive (Q-155: MEDIAGO tries it with changes). */
  opts() {
    const f = LIB.f(), group = LIB.group();
    return Object.assign({ group, type: App.ui.libKind || 'all', made: !!App.ui.libMade, sort: C.librarySort(App.ui.libSort), archive: !!App.ui.libArchive, folders: group === 'folder' ? MFOLD.map() : null }, f);
  },
  /** Q-153: a group's fold key (by Group by and group, so each choice remembers its own), and whether it is folded. */
  foldKey(group, key) { return group + '|' + key; },
  folded(group, key) { return !!(App.ui.libFold || {})[LIB.foldKey(group, key)]; },
  tagCls(level) { return { cancel: 'bad', warn: 'warn', late: 'bad', info: 'outline', quiet: 'outline', ok: 'ok', past: 'outline' }[level] || 'outline'; },
  short(d) { return C.isDate(d) ? C.fmtDate(d) : ''; },
  /** The Games cell: one game by its date and name; several as the season strip (3831, part 2: this year's games of its kinds, filled where
   * it plays, in its school's colour, a ring on the group's game; point at a dot for the game) and "on N games ▾", which opens the list (A). */
  games(x, here) {
    if (!x.games.length) return '<span class="muted">' + esc(x.loose ? 'Not on a game yet' : '') + '</span>';
    if (x.games.length === 1) { const g = x.games[0]; return '<span class="lib-g1">' + esc((g.date ? C.fmtDate(g.date, { weekday: false }) + ' · ' : '') + g.name) + '</span>'; }
    const st = x.strip || [], on = st.filter(s => s.on).length;
    // Strips off screen aren't laid out until you scroll to them; the height given is the one they get (18 dots a line).
    const calm = here ? '' : ' style="contain-intrinsic-size:auto ' + (Math.min(st.length, 18) * 12 - 4) + 'px auto ' + (Math.ceil(st.length / 18) * 12 - 4) + 'px"';
    const dots = st.length ? '<span class="lib-strip"' + calm + ' data-lib-strip role="img" aria-label="' + esc('Plays on ' + on + ' of ' + plural(st.length, 'game') + ' of its kind this year') + '">' + st.map(s => '<span class="lib-dot' + (s.on ? ' on' : '') + (s.key === here ? ' ring' : '') + (s.past ? ' past' : '') + '" data-dot="' + esc(s.key) + '" style="--dc:' + esc(s.color) + '" title="' + esc((s.date ? C.fmtDate(s.date, { weekday: false }) + ' · ' : '') + s.name + (s.on ? '' : ' (not on it)')) + '"></span>').join('') + '</span>' : '';
    return '<button class="linkish lib-gn' + (dots ? ' lib-gs' + (here ? '' : ' lib-calm') : '') + '" data-act="libGames" data-id="' + esc(x.id) + '" data-fid="lib-' + esc(x.key) + '-games" aria-haspopup="true">' + dots + '<span class="lib-gw">on ' + esc(x.games.length) + ' games ▾</span></button>';
  },
  /** Under a game's (or a place's) group, a row's buttons act on that game's copy of the file (bug-check: not the file's next game elsewhere). */
  inGroup(x, g) {
    const today = App.M.now.slice(0, 10), V = g.key.indexOf('v:') === 0 ? g.key.slice(2) : '', ev = g.key.indexOf('ev:') === 0 ? g.key.slice(3) : '';
    let list = ev ? x.games.filter(e => e.key === ev) : V ? x.games.filter(e => C.norm(e.venue) === V) : [];
    if (!list.length) return x;
    const up = list.filter(e => !e.past && !e.cancelled), pick = up[0] || list[list.length - 1];
    return Object.assign({}, x, { key: pick.row, ev: pick.key, here: true });
  },
  seasonOnly(x) { return !x.key && !!(x.season && x.season.length); },
  tickKey(x) { return x.key || (LIB.seasonOnly(x) ? 'bb:' + x.season[0].key : ''); },
  allYear(x) { return x.season && x.season.length ? 'All year on ' + x.season.map(s => s.boardName).filter((n, i, a) => a.indexOf(n) === i).join(' and ') : ''; },
  /** One table row. Its one button: Open (a file). */
  row(x) {
    const ro = App.readOnly();
    const ver = x.version ? (x.older.length ? '<button class="linkish lib-ver" data-act="libVersions" data-key="' + esc(x.key) + '" data-event="' + esc(x.ev) + '" data-fid="lib-' + esc(x.key) + '-ver" aria-haspopup="true">v' + esc(x.version) + ' · ' + esc(x.older.length) + ' older ▾</button>' : 'v' + esc(x.version)) : '';
    const one = x.url || x.demo ? FILES.open({ key: x.key, kind: x.kind, name: x.name, url: x.url, demo: x.demo }, 'btn xs') : '';
    const so = LIB.seasonOnly(x), bk = so ? x.season[0].key : '', tkk = LIB.tickKey(x), fk = x.key || tkk;
    const more = so ? '<button class="icon-btn sm" data-act="libSeasonMore" data-button="' + esc(bk) + '" data-event="' + esc(x.here ? x.ev : '') + '" data-fid="lib-' + esc(fk) + '-more" aria-label="More for ' + esc(x.name) + '" aria-haspopup="true">…</button>'
      : '<button class="icon-btn sm" data-act="libMore" data-key="' + esc(x.key) + '" data-event="' + esc(x.ev) + '" data-n="' + esc(x.games.length) + '"' + (x.season && x.season.length ? ' data-button="' + esc(x.season[0].key) + '"' : '') + ' data-fid="lib-' + esc(x.key) + '-more" aria-label="More for ' + esc(x.name) + '" aria-haspopup="true">…</button>';
    const tk = '<td class="lib-tk">' + (LIB.tickable(x) && !ro ? '<label class="cbx"><input type="checkbox" data-change="libTick" data-key="' + esc(tkk) + '" data-fid="lib-' + esc(fk) + '-tick" aria-label="Tick ' + esc(x.name) + ' to put it on other games"' + ((App.tmp.libTicks || {})[tkk] ? ' checked' : '') + '></label>' : '') + '</td>';
    const added = C.librarySort(App.ui.libSort) === 'added' && x.added ? 'Added ' + C.fmtDate(x.added, { weekday: false }) : '';  // Q-153: Date added
    const sub = [x.lookLabel, x.every ? 'every game that fits' : '', LIB.allYear(x), added].filter(Boolean).join(' · ');
    const next = x.next ? C.fmtDate(x.next.date) : x.games.length ? 'Played' : '';
    const words = [x.name, x.sponsor, x.plays, sub].concat(x.games.map(g => g.name)).join(' ');
    const ico = x.show === 'deck' ? 'slides' : x.show === 'pictures' ? 'pictures' : LIB.LOOK_ICON[x.look] || 'clip';  // Q-154: a slideshow's own icon
    const nm = x.show === 'pictures' && !ro && (App.tmp.libSsEdit || {}).id === x.id ? SSHOW.titleBox(x) : '<b class="lib-name">' + esc(x.name) + '</b>';
    const lit = SSHOW.lit(x);  // Q-154: the row he was sent to, lit green as it fades
    return '<tr class="lib-tr' + (x.band ? ' lib-in fk-' + esc(x.look) : '') + (lit ? lit.cls : '') + '"' + (lit ? lit.style : '') + ' data-find-row data-find-text="' + esc(words + (x.pics ? ' ' + x.pics.map(p => p.name).join(' ') : '')) + '" data-lib-row="' + esc(x.id) + '" data-dbl="libGoRow" data-key="' + esc(x.key) + '" data-event="' + esc(x.ev) + '"' + (so ? ' data-button="' + esc(bk) + '"' : '') + '>' + tk +
      '<td class="lib-nm"><div class="row" style="gap:8px;align-items:flex-start"><span class="ef-look fk-' + esc(x.look) + '" role="img" aria-label="' + esc(x.lookLabel) + '" title="' + esc(x.lookLabel) + '">' + icon(ico, 'ico-sm') + '</span>' +
        '<span style="min-width:0">' + nm + '<span class="lib-sub">' + esc(sub) + '</span>' + (x.show ? SSHOW.html(x, ro) : '') +
        (LIB.isMedia(x) && x.keys.length ? MROLE.html(C.mediaRowIds(App.M, x.keys), { name: x.name, sponsor: x.sponsor ? true : undefined, year: LIB.f().year || '' }, x.key) : '') + '</span></div></td>' +  // Q-152: under its name
      '<td class="lib-games" data-lib-games>' + LIB.games(x, x.here ? x.ev : '') + '</td><td class="lib-next">' + esc(next) + '</td><td>' + esc(x.plays) + '</td><td>' + esc(x.length) + '</td><td>' + esc(x.sponsor) + '</td><td>' + ver + '</td>' +      '<td class="lib-act"><span class="row" style="gap:4px;justify-content:flex-end">' + one + more + '</span></td></tr>';
  },
  /** Q-152: a piece of media (a video, picture or slideshow file), not a script, run of show or a file the app made. */
  isMedia(x) { return !x.made && (x.kind === 'Media' || x.kind === 'Board'); },
  /** A file you can tick for Put on games… (2710): on a game, or a sponsor's ad on no game yet (R-179 part 3, 3836); not one the app made,
   * not a run of show's rundown. */
  tickable(x) { return !App.readOnly() && !x.made && x.kind !== 'Rundown' && (LIB.seasonOnly(x) || (!!x.key && (!!x.ev || x.loose))); },
  /** The ticked files still in the year's table (whatever the filters hide). */
  ticked() {  // bug-check: a tick on a file's copy under another game's group counts too (one per file)
    const out = [];
    LIB.tickedRows().forEach(o => { if (!o.x.show) { out.push(o.k); return; } SSHOW.keysWith(o.x, o.k).forEach(k => { if (out.indexOf(k) < 0) out.push(k); }); });  // Q-154: a slideshow puts every picture on games
    return out;
  },
  /** The ticked rows: [{ k (the File Key ticked), x (its Library row) }]. */
  tickedRows() {
    const t = App.tmp.libTicks || {}, out = [];
    if (!Object.keys(t).some(k => t[k])) return out;
    C.libraryFiles(App.M, { made: !!App.ui.libMade }).rows.forEach(x => { if (!LIB.tickable(x)) return; const k = [LIB.tickKey(x)].concat(x.games.map(g => g.row)).find(k => k && t[k]); if (k) out.push({ k, x }); });
    return out;
  },
  sel(k, label, list, cur, all) {
    if (cur && !list.some(o => o[0] === cur)) { const ev = k === 'game' ? App.M.eventByKey[cur] : null; list = list.concat([[cur, ev ? ev.name : cur]]); }  // a game with no files yet still shows as picked
    return '<label class="lib-fl"><span class="sr">' + esc(label) + '</span><select class="sel sm' + (cur ? ' lib-fon' : '') + '" data-change="libF" data-k="' + esc(k) + '" data-fid="lib-f-' + esc(k) + '" aria-label="' + esc(label) + '">' +
      '<option value="">' + esc(all) + '</option>' + list.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
  },
  /** The filters: Type chips with counts, then the dropdowns, then "N filters on · Clear" at the right (3828). */
  filters(D) {
    const f = LIB.f(), O = D.options, kind = App.ui.libKind || 'all';
    const chips = '<div data-lib-kinds>' + UI.rangeSeg('libKind', 'libKind', kind, C.LIB_TYPES.filter(k => k[0] === 'all' || D.counts[k[0]] || k[0] === kind).map(k => [k[0], k[1] + ' ' + (D.counts[k[0]] || 0)]), 'Type') + '</div>';
    const years = O.years.length > 1 ? '<label class="lib-fl"><span class="sr">School year</span><select class="sel sm" data-change="libF" data-k="year" data-fid="lib-f-year" aria-label="School year">' + O.years.map(y => '<option value="' + esc(y) + '"' + (y === D.year ? ' selected' : '') + '>' + esc(y) + '</option>').join('') + '</select></label>' : '';
    const sels = LIB.sel('game', 'Game', O.games, f.game, 'Every game') + (O.schools.length > 1 ? LIB.sel('school', 'School', O.schools, f.school, 'Both schools and all') : '') + (O.venues.length > 1 ? LIB.sel('venue', 'Venue', O.venues, f.venue, 'Every place') : '') +
      (O.sponsors.length ? LIB.sel('sponsor', 'Sponsor', O.sponsors, f.sponsor, 'Any sponsor') : '') + LIB.sel('when', 'When', C.LIB_WHEN.filter(w => w[0]), f.when, 'Any time') + years;
    const ticks = '<label class="cbx lib-made-t"><input type="checkbox" data-change="libMade" data-fid="lib-made"' + (App.ui.libMade ? ' checked' : '') + '> Show what the app made</label>';
    const on = D.on ? '<span class="lib-on" data-lib-on role="status"><b>' + esc(plural(D.on, 'filter')) + ' on</b> · <button class="linkish" data-act="libClear" data-fid="lib-clear">Clear</button></span>' : '';
    const open = !!App.tmp.libFOpen;  // on a phone the dropdowns fold behind Filters, so the files show on the first screen (5-second test)
    const btn = '<button class="btn sm lib-fbtn" data-act="libFToggle" data-fid="lib-f-toggle" aria-expanded="' + open + '">Filters' + (D.on ? ' · ' + D.on + ' on' : '') + ' ' + (open ? '▴' : '▾') + '</button>';
    return '<div class="lib-filters" data-lib-filters><div class="row lib-chips" style="gap:8px;flex-wrap:wrap">' + chips + '<span class="grow"></span>' + btn + on + '</div>' +
      '<div class="row lib-fsel' + (open ? '' : ' lib-fshut') + '" style="gap:8px;flex-wrap:wrap;align-items:center">' + sels + ticks + '</div></div>';
  },
  COLS: '<th><span class="sr">Tick</span></th><th>Name</th><th>Games</th><th>Next plays</th><th>When</th><th>Length</th><th>Sponsor</th><th>Version</th><th><span class="sr">Actions</span></th>',
  /** The table: one tbody, or one per group with its header row (Group by). */
  table(D) {
    const by = {}; D.rows.forEach(x => { by[x.id] = x; });
    const empty = msg => '<tbody><tr><td colspan="9" class="muted empty" data-lib-empty>' + msg + '</td></tr></tbody>';
    let body;
    if (!D.rows.length) body = empty(D.counts.all || D.on ? 'No files match these filters. <button class="linkish" data-act="libClear" data-fid="lib-clear-empty">Clear the filters</button>' : esc('No media yet. Add files on a game’s Files tab, or bring many at once with Import media and scripts….'));
    else if (D.group === 'none') body = '<tbody data-find-group>' + D.rows.map(LIB.row).join('') + '</tbody>';
    else {
      const pastOpen = LIB.pastOpen(D), parts = [];
      const shut = D.groups.filter(g => g.folder && LIB.folded(D.group, g.key)).map(g => g.path);  // Q-153: a folded folder hides its subfolders too
      D.groups.forEach(g => {
        if (g.past && !parts.pastDone) { parts.pastDone = true; parts.push(LIB.pastRow(D.pastN, pastOpen)); }
        if (g.past && !pastOpen) return;
        if (g.folder && shut.some(p => p !== g.path && MFOLD.under(g.path, p))) return;
        parts.push(LIB.groupBody(g, by, D.group));
      });
      body = parts.join('');
    }
    return '<div class="scroll-x"><table class="tbl lib-tbl" data-lib-table data-lib-group-by="' + esc(D.group) + '"><thead><tr>' + LIB.COLS + '</tr></thead>' + LIB.logosRow(D) + body + '</table></div>';
  },
  logosRow(D) {
    const k = App.ui.libKind || 'all', x = D.on || !/^(all|graphic)$/.test(k) ? '' : LOGOS.html('lib-logos-go');
    return x ? '<tbody data-find-group><tr class="lib-tr" data-find-row data-find-text="Logos" data-lib-logos-row><td class="lib-tk"></td><td colspan="8"><div class="row logos-r">' + x + '</div></td></tr></tbody>' : '';
  },
  /** Past games fold closed under Group by Game (3835), remembered (3839); a Game filter on a past game or When: Past opens them. */
  pastOpen(D) { const f = LIB.f(); return !!App.ui.libPastOpen || f.when === 'past' || (!!f.game && D.groups.some(g => g.past && g.ev === f.game)); },
  pastRow(n, open) {
    return '<tbody data-lib-past><tr class="lib-ghr lib-pastr"><th colspan="9" scope="colgroup"><button class="linkish lib-pastb" data-act="libPast" data-fid="lib-past" aria-expanded="' + open + '">' +
      '<span class="lib-gt">Past</span> · ' + esc(plural(n, 'game')) + ' ' + (open ? '▾' : '▸') + '</button></th></tr></tbody>';
  },
  /** One group: its header (a game's status, summary, See it in the Media Router ›, Open the event ›, its missing files), then its files in coloured
   * bands by type (3830), each band a tinted line with its name and count, its rows with the band's stripe. */
  groupBody(g, by, group) {
    const ev = g.ev, ro = App.readOnly(), bo = !!ev && !!(App.M.eventByKey[ev] || {}).boardOnly;
    const shut = LIB.folded(group, g.key);  // Q-153: every group folds (▾/▸), remembered per Group by
    const fold = '<button class="icon-btn sm lib-fold" data-act="libFold" data-k="' + esc(g.key) + '" data-fid="lib-fold-' + esc(g.key) + '" aria-expanded="' + !shut + '" aria-label="' + esc((shut ? 'Open ' : 'Fold ') + g.title) + '">' + (shut ? '▸' : '▾') + '</button>';
    const fico = g.folder ? '<span class="lib-fico" aria-hidden="true">' + icon('folder', 'ico-sm') + '</span>' : '';
    const open = bo ? ' <button class="linkish" data-act="libBoard" data-event="' + esc(ev) + '" data-fid="lib-board-' + esc(ev) + '">See it in the Media Router ›</button>' :  // R-179 part 3: an Unstaffed event opens in the Media Router
      ev ? ' <button class="linkish" data-act="openEvent" data-etab="files" data-event="' + esc(ev) + '" data-fid="lib-open-' + esc(ev) + '">Open the event ›</button>' : '';
    const st = g.status && g.status.text && g.status.level !== 'past' ? ' ' + tag(g.status.text, LIB.tagCls(g.status.level)) : '';
    const hn = ev ? C.highlightLinks(App.M, App.M.eventByKey[ev]).length : 0;  // R-161 part 2: the game has highlights linked (its Files tab › Footage)
    const hl = hn ? ' <span class="tag info" data-lib-hl title="' + esc(plural(hn, 'highlights link') + ' on the game’s Files tab › Footage') + '">Highlights</span>' : '';
    const sum = g.summary ? '<div class="lib-gsum" data-lib-sum><span class="muted">' + esc(g.summary) + '</span>' + (g.board ? '<button class="linkish" data-act="libBoard" data-event="' + esc(ev) + '" data-fid="lib-board-' + esc(ev) + '">See it in the Media Router ›</button>' : '') + '</div>' : '';
    const miss = (g.missing || []).length ? '<div class="note warn lib-miss" data-lib-miss role="status">' + icon('warn', 'ico-sm') + ' <b>Missing:</b> ' +
      esc(g.missing.map(m => m.text.replace(/: the run of show plays it, but the game has no file for it\.$/, ' (no file yet)').replace(/: it’s a PA read, but its words aren’t in Ad copy yet\.$/, ' (no words yet)')).join('; ')) + '</div>' : '';
    const mrows = (g.missing || []).filter(m => m.add).map(m => '<tr class="lib-tr lib-missing" data-lib-miss-row="' + esc(m.id) + '" data-find-follow><td class="lib-tk"></td>' +
      '<td class="lib-nm"><div class="row" style="gap:8px;align-items:flex-start"><span class="ef-look fk-other" role="img" aria-label="Missing" title="Missing">' + icon('warn', 'ico-sm') + '</span><span style="min-width:0"><b class="lib-name">' + esc(m.name) + '</b><span class="lib-sub">Missing: the run of show plays it, but the game has no file</span></span></div></td>' +
      '<td colspan="6"></td><td class="lib-act">' + (ro ? '' : '<button class="btn xs" data-act="efAttach" data-event="' + esc(ev) + '" data-kind="Media" data-fid="lib-' + esc(ev) + '-miss-' + esc(m.id) + '">Add a file…</button>') + '</td></tr>').join('');
    const bands = (g.bands && g.bands.length ? g.bands : [{ look: '', label: '', rows: g.rows }]).map(b => (b.look ? '<tr class="lib-band fk-' + esc(b.look) + '" data-lib-band="' + esc(b.look) + '" data-find-lead><td colspan="9"><span class="lib-bandt">' + esc(b.label) + '</span> <span class="lib-bandn">· ' + esc(b.rows.length) + '</span></td></tr>' : '') +
      b.rows.map(id => LIB.row(Object.assign({}, LIB.inGroup(by[id], g), { band: !!b.look }))).join('')).join('');
    return '<tbody data-find-group data-lib-group="' + esc(g.key) + '"' + (g.folder ? ' data-lib-path="' + esc(g.path) + '"' : '') + (g.past ? ' data-lib-pastg' : '') + (shut ? ' data-lib-shut' : '') + '><tr class="lib-ghr"><th colspan="9" scope="colgroup"' + (g.depth ? ' style="--d:' + esc(g.depth) + '"' : '') + '>' + fold + fico + '<span class="lib-gt">' + esc(g.title) + '</span> <span class="muted">' + esc(g.sub) + '</span>' + st + hl + open + (shut ? '' : sum + miss) + '</th></tr>' +
      (shut ? '' : mrows + bands) + '</tbody>';
  }
};
Views['e-library'] = {
  render() {
    const M = App.M, ro = App.readOnly(), D = LIB.data(), group = D.group;
    const clean = ro ? '' : '<button class="btn" data-act="libClean" data-fid="lib-clean" title="Files you probably don’t need: older run of show versions, files on cancelled games, a file twice on one game, the app’s files nothing uses. You tick what goes; one Undo brings it all back.">Clean up…</button>';  // R-158 part 4 (2791)
    const pass = '<button class="btn" data-act="hlpOpen" data-fid="lib-hlpass" title="Each home football game: highlights pulled from the replay machine, exported, and up in Drive">Summer highlights pass…</button>';  // R-161 part 1b
    const main = pass + GFX.button() + clean + (ro ? '' : '<button class="btn primary" data-act="mimpOpen" data-fid="lib-import" title="Many files at once onto their games: a Drive folder, an import list, or files you pick or drop">Import media and scripts…</button>');
    const G = C.mediaGames(M, { show: 'game' }), nx = G.groups.length && G.groups[0].key === 'next' ? G.groups[0].rows[0] : null;
    const lead = '<p class="set-lead lib-lead" data-lib-lead><b>' + esc(nx ? 'Next game: ' + nx.title + ', ' + C.fmtDate(nx.date) + '. ' + (nx.status.level === 'warn' ? nx.status.text + '.' : nx.status.text === 'Ready' ? 'Its media is ready.' : nx.status.text + '.') : D.counts.all ? plural(D.counts.all, 'file') + ' this school year.' : 'No media this school year yet.') + '</b> ' +
      '<span class="lib-lead-more">' + esc('One row per file: a file on several games says how many. Group them by game, school, venue or Drive folder.') + '</span></p>';
    const seg = '<div data-lib-by>' + UI.rangeSeg('libGroup', 'libGroup', group, C.LIB_GROUPS, 'Group by') + '</div>';
    // Q-153: Fold all / Open all beside Group by, Show the archive under Drive folder, Sort: Usual · Date added
    const shutP = D.groups.filter(g => g.folder && LIB.folded(group, g.key)).map(g => g.path);
    const anyOpen = D.groups.some(g => !LIB.folded(group, g.key) && !(g.folder && shutP.some(p => p !== g.path && MFOLD.under(g.path, p))));  // a subfolder under a folded folder isn't showing
    const foldAll = group !== 'none' && D.groups.length ? '<button class="btn sm" data-act="libFoldAll" data-fid="lib-fold-all" data-open="' + (anyOpen ? '' : '1') + '">' + (anyOpen ? 'Fold all' : 'Open all') + '</button>' : '';
    const arch = group === 'folder' && (D.archived || App.ui.libArchive) ? '<button class="btn sm' + (App.ui.libArchive ? ' on' : '') + '" data-act="libArchive" data-fid="lib-archive" aria-pressed="' + !!App.ui.libArchive + '" title="Files under the top folder named Archives or Archived">' + icon('archive', 'ico-sm') + (App.ui.libArchive ? 'Hide the archive' : 'Show the archive (' + D.archived + ')') + '</button>' : '';
    const sortSeg = '<span class="muted">Sort</span><div data-lib-sort>' + UI.rangeSeg('libSort', 'libSort', D.sort, C.LIB_SORTS, 'Sort') + '</div>';
    const tk = LIB.tickedRows(); SSHOW.tickN = 0;  // makeBar counts the ticked pictures (the rows' Add the N ticked pictures)
    const bar = tk.length ? '<div class="row lib-putbar" data-lib-put role="status"><b>' + esc(plural(tk.length, 'file')) + ' ticked</b><button class="btn sm" data-act="libPut" data-fid="lib-put" title="Put the ticked files on other games in one save">Put on games…</button>' + SSHOW.makeBar(tk) + '<button class="linkish" data-act="libTickClear" data-fid="lib-put-clear">Clear</button></div>' : '';
    return '<div class="ds lib-page"><div class="page-head"><h1 class="page-title">Media</h1><span class="grow"></span>' + main + '</div>' + lead +
      '<section class="panel lib-main" data-lib><div class="panel-b stack" style="gap:12px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="muted">Group by</span>' + seg + foldAll + arch + sortSeg + '<span class="grow"></span>' + FIND.box('library', 'a file, a game or a sponsor') + '</div>' +
      LIB.filters(D) + bar + (group === 'folder' ? MFOLD.note() : '') + '<div data-find-scope="library" data-keep="libtable">' + LIB.table(D) + '</div></div></section>' +
      (ro ? '' : '<input type="file" hidden data-change="efFile" data-fid="lib-file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.csv,image/*,.heic,.heif,.mp4,.mov">') + '</div>';  // a missing file's Add a file… (3940)
  }
};
Object.assign(Act, {
  libGroup(el) { App.ui.libGroup = C.libraryGroup(el.dataset.v); App.persistUI(); UI.render(); const b = $('[data-lib-by] [data-v="' + cssv(App.ui.libGroup) + '"]'); if (b) b.focus(); },
  /** Q-153: Sort: Usual · Date added (remembered). */
  libSort(el) { App.ui.libSort = C.librarySort(el.dataset.v); App.persistUI(); UI.render(); const b = $('[data-lib-sort] [data-v="' + cssv(App.ui.libSort) + '"]'); if (b) b.focus(); },
  /** Q-153: Show the archive (N) / Hide the archive under Drive folder (remembered). */
  libArchive() { App.ui.libArchive = !App.ui.libArchive; App.persistUI(); UI.render(); const b = $('[data-fid="lib-archive"]'); if (b) b.focus(); },
  /** Q-153: a group's ▾/▸: its rows (and a folder's subfolders) fade and slide up as it folds, and in as it opens; remembered per group. */
  libFold(el) {
    const group = LIB.group(), key = el.dataset.k, fk = LIB.foldKey(group, key), shut = LIB.folded(group, key);
    const tb = $$('[data-lib-table] tbody[data-lib-group]'), me = tb.find(t => t.dataset.libGroup === key), path = me && me.dataset.libPath;
    const mine = () => { const L = $$('[data-lib-table] tbody[data-lib-group]'), m = L.find(t => t.dataset.libGroup === key); return m ? Array.from(m.querySelectorAll('tr:not(.lib-ghr)')).concat(path ? L.filter(t => t !== m && MFOLD.under(t.dataset.libPath || '\u0000', path)) : []) : []; };
    const set = () => { const f = Object.assign({}, App.ui.libFold || {}); if (shut) delete f[fk]; else f[fk] = true; App.ui.libFold = f; App.persistUI(); UI.render(); const b = $('[data-fid="lib-fold-' + cssv(key) + '"]'); if (b) b.focus({ preventScroll: true }); };
    if (shut) { set(); MFOLD.in(mine()); } else MFOLD.out(mine(), set);
  },
  /** Q-153: Fold all / Open all, for the groups of this Group by. */
  libFoldAll(el) {
    const group = LIB.group(), open = !!el.dataset.open, D = LIB.data();
    const rows = () => $$('[data-lib-table] tbody[data-lib-group] tr:not(.lib-ghr)');
    const set = () => {
      const f = Object.assign({}, App.ui.libFold || {});
      D.groups.forEach(g => { const k = LIB.foldKey(group, g.key); if (open) delete f[k]; else f[k] = true; });
      App.ui.libFold = f; App.persistUI(); UI.render(); const b = $('[data-fid="lib-fold-all"]'); if (b) b.focus({ preventScroll: true });
    };
    if (open) { set(); MFOLD.in(rows()); } else MFOLD.out(rows(), set);
  },
  /** A filter dropdown (remembered, 3839). */
  libF(el) { const f = LIB.f(); f[el.dataset.k] = el.value; if (el.dataset.k === 'year' && el.value === String(App.M.year)) f.year = ''; App.ui.libF = f; App.persistUI(); UI.render(); const b = $('[data-fid="lib-f-' + cssv(el.dataset.k) + '"]'); if (b) b.focus(); },
  /** Past · N games ▸ (3835): open or fold the played games under Group by Game; remembered on this computer (3839). */
  libPast() { App.ui.libPastOpen = !App.ui.libPastOpen; App.persistUI(); UI.render(); const b = $('[data-fid="lib-past"]'); if (b) b.focus(); },
  libFToggle() { App.tmp.libFOpen = !App.tmp.libFOpen; UI.render(); const b = $('[data-fid="lib-f-toggle"]'); if (b) b.focus(); },
  libClear() { App.ui.libF = {}; App.ui.libMade = false; App.persistUI(); UI.render(); const b = $('[data-fid="lib-f-game"]'); if (b) b.focus(); },
  /** "on N games ▾": the games, by date, each opening that game's Files tab at the file. */
  libGames(el) {
    const x = LIB.data().rows.find(r => r.id === el.dataset.id) || C.libraryFiles(App.M, { made: true }).rows.find(r => r.id === el.dataset.id); if (!x) return;
    UI.pop(el, '<div class="lib-gpop" data-lib-gpop><div class="muted" style="margin-bottom:4px">' + esc(x.name) + ' plays on ' + esc(plural(x.games.length, 'game')) + '</div>' +
      x.games.map(g => '<button data-act="' + (g.season ? 'libBoardPop' : 'libGoPop') + '" data-key="' + esc(g.row) + '" data-event="' + esc(g.key) + '" data-fid="lib-gpop-' + esc(g.key) + '"' + (g.past ? ' class="lib-gpast"' : '') + '>' + icon('cal', 'ico-sm') + esc((g.date ? C.fmtDate(g.date) + ' · ' : '') + g.name) + (g.cancelled ? ' (cancelled)' : g.past ? ' (played)' : '') + '</button>').join('') + '</div>');
  },
  /** R-125 part 4a: tick a file for Put on games…; the bar above the table counts them. */
  libTick(el) { (App.tmp.libTicks = App.tmp.libTicks || {})[el.dataset.key] = !!el.checked; UI.render(); const b = $('[data-fid="lib-' + cssv(el.dataset.key) + '-tick"]'); if (b) b.focus({ preventScroll: true }); },
  libTickClear() { App.tmp.libTicks = {}; UI.render(); const b = $('[data-lib-table] [data-change="libTick"]'); if (b) b.focus(); },
  /** Put on games… (2710): the Add to other events… window for the ticked files. */
  libPut() { const keys = LIB.ticked(); if (!keys.length) return; App.tmp.efMore = { keys, pick: {}, q: '' }; Act._efMoreDraw(); },
  libKind(el) { App.ui.libKind = el.dataset.v; App.persistUI(); UI.render(); const b = $('[data-lib-kinds] [data-v="' + cssv(el.dataset.v) + '"]'); if (b) b.focus(); },
  libMade(el) { App.ui.libMade = !!el.checked; App.persistUI(); UI.render(); const b = $('[data-fid="lib-made"]'); if (b) b.focus(); },
  libBoard(el) { UI.goTo(PBS.spec({ event: el.dataset.event })); },
  /** "v3 · 2 older ▾": the versions, newest first, the one in use marked, each Open. */
  libVersions(el) {
    const T = C.mediaTable(App.M, el.dataset.event, { made: true }), x = T.rows.find(r => r.key === el.dataset.key); if (!x) return;
    const line = (v, cur) => '<div class="row lib-vl" style="gap:8px"><span class="grow">v' + esc(v.version || '') + (cur ? ' <span class="tag ok">In use</span>' : '') + '</span>' + (v.url || v.demo ? FILES.open({ key: v.key, kind: v.kind, name: v.name, url: v.url, demo: v.demo }, 'btn xs') : '') + '</div>';
    UI.pop(el, '<div class="lib-vpop" data-lib-vpop><div class="muted" style="margin-bottom:4px">Versions, newest first</div>' + line(x, true) + x.older.map(o => line(o, false)).join('') + '</div>');
  },
  /** A row's …: Show it on the game's Files tab · Show it on the run of show · Retire (a sponsor's ad, Q-046) · Copy the link · Remove from this game. */
  libMore(el) {
    const ev = App.M.eventByKey[el.dataset.event], row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const id = String(row['Drive ID'] || ''), url = String(row.Link || '') || (id && !/^demo-/.test(id) ? 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view' : '');
    const which = ev && +(el.dataset.n || 0) > 1 ? '<div class="muted lib-mwhich" style="margin-bottom:4px">' + esc((ev.date ? C.fmtDate(ev.date) + ' · ' : '') + ev.name) + '</div>' : '';  // R-179: a file on several games acts on this one
    UI.pop(el, which + (ev && ev.boardOnly ? '<button data-act="libBoardPop" data-event="' + esc(ev.key) + '" data-fid="lib-more-board">' + icon('doc', 'ico-sm') + 'Show it in the Media Router</button>' :  // R-179 part 3: board work has no Files tab of its own
      ev ? '<button data-act="libGoPop" data-key="' + esc(el.dataset.key) + '" data-event="' + esc(el.dataset.event || '') + '" data-fid="lib-more-files">' + icon('doc', 'ico-sm') + 'Show it on the game’s Files tab</button>' +
        '<button data-act="libRosPop" data-event="' + esc(el.dataset.event || '') + '" data-fid="lib-more-ros">' + icon('rows', 'ico-sm') + 'Show it on the run of show</button>' : '<button data-act="libGoPop" data-key="' + esc(el.dataset.key) + '" data-event="" data-sponsor="' + esc(row['Sponsor Key'] || '') + '" data-fid="lib-more-files">' + icon('doc', 'ico-sm') + 'Show it on its sponsor</button>') +
      (row['Sponsor Key'] && id && C.dlOn(App.M.settings) && !App.readOnly() ? '<button data-act="libRetire" data-id="' + esc(id) + '" data-name="' + esc(row.Name || '') + '" data-fid="lib-more-retire" title="Moves its file to Persistent Library › Retired. It stays on the games it’s on; Undo brings it back.">' + icon('archive', 'ico-sm') + 'Retire</button>' : '') +  // Q-046: a sponsor’s ad sits in Persistent Library
      (url ? '<button data-act="libCopyLink" data-url="' + esc(url) + '" data-fid="lib-more-copy">' + icon('copy', 'ico-sm') + 'Copy the link</button>' : '') +
      (C.fileRule(row) && !App.readOnly() ? '<button data-act="libEveryChange" data-key="' + esc(el.dataset.key) + '" data-fid="lib-more-every" title="' + esc(C.fileRuleWords(C.fileRule(row))) + '">' + icon('copy', 'ico-sm') + 'Change which games…</button><button class="danger" data-act="libEveryStop" data-key="' + esc(el.dataset.key) + '" data-fid="lib-more-stop">' + icon('minus', 'ico-sm') + 'Stop on every game</button>' :  // R-125 part 4b
      ev && !App.readOnly() ? '<button class="danger" data-act="libRemovePop" data-key="' + esc(el.dataset.key) + '" data-fid="lib-more-remove">' + icon('minus', 'ico-sm') + 'Remove from this game</button>' : '') +
      Act._libSeasonLink(el.dataset.button));
  },
  _libSeasonLink(bk) {
    const b = bk ? (App.M.boardButtons || []).find(y => y.key === bk) : null, bd = b && App.M.boardByKey[b.board]; if (!b) return '';
    return '<button data-act="libSeasonSwap" data-button="' + esc(bk) + '" data-fid="lib-more-allyear">' + icon('board', 'ico-sm') + esc('All year on ' + (bd ? bd.name : 'its display') + '…') + '</button>';
  },
  libSeasonSwap(el) { const a = UI._popAnchor && UI._popAnchor.isConnected ? UI._popAnchor : el; Act.libSeasonMore(a, el.dataset.button); },
  libGoPop(el) { UI.closePop(); Act.libGo(el); },
  libRetire(el) { UI.closePop(); RETIRE.run([{ id: el.dataset.id, name: el.dataset.name, what: 'ad' }]); },  // Q-046
  libBoardPop(el) { UI.closePop(); Act.libBoard(el); },
  libEveryChange(el) { UI.closePop(); Act.efEveryChange(el); },
  libEveryStop(el) { UI.closePop(); Act.efEveryStop(el); },
  libGoRow(el) { if (el.dataset.button) Act.libSeasonGo(el); else Act.libGo(el); },
  libSeasonMore(el, bk) {
    if (typeof bk !== 'string') bk = '';
    const b = (App.M.boardButtons || []).find(y => y.key === (bk || el.dataset.button)); if (!b) return;
    bk = b.key;
    const bd = App.M.boardByKey[b.board], ev = !el.dataset.key ? App.M.eventByKey[el.dataset.event] : null, sport = C.seasonButtonSport(App.M, bk);
    const where = '<div class="muted lib-mwhich" style="margin-bottom:4px">' + esc('All year on ' + (bd ? bd.name : 'its display') + (ev ? ', so at ' + ev.name + ' too' : '') + '.') + '</div>';
    const url = b.url && !b.demo ? b.url : '';
    const mid = '<button data-act="libSeasonGoPop" data-button="' + esc(bk) + '" data-fid="lib-more-season">' + icon('board', 'ico-sm') + esc(sport ? 'Show it in the Media Router' : 'Show it in Recurring media') + '</button>' +
      (url ? '<button data-act="libCopyLink" data-url="' + esc(url) + '" data-fid="lib-more-copy">' + icon('copy', 'ico-sm') + 'Copy the link</button>' : '');
    UI.pop(el, where + (App.readOnly() ? mid : BOARD.setItems(b, 'Remove from ' + (bd ? bd.name : 'its display'), mid)));
  },
  libSeasonGoPop(el) { UI.closePop(); Act.libSeasonGo(el); },
  libSeasonGo(el) {
    const bk = el.dataset.button, sport = C.seasonButtonSport(App.M, bk);
    if (sport) return UI.goTo(PBS.spec({ sport, button: bk }));
    return UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'playback' }, to: '[data-bd-season]' });
  },
  libRosPop(el) { UI.closePop(); const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; UI.goTo({ tab: ev.independent ? 'i-games' : 'events', ui: { evView: 'list', eventKey: ev.key, eventScope: 'season', evTab: ev.independent ? 'files' : 'ros' }, to: '[data-ros-tab]||[data-files="' + cssv(ev.key) + '"]', focus: false }); },  // R-178 part 1: the Run of show tab
  async libCopyLink(el) { UI.closePop(); try { await navigator.clipboard.writeText(el.dataset.url); UI.toast('Link copied.'); } catch (e) { UI.toast('Couldn’t copy the link here.', 'err'); } },
  libRemovePop(el) {
    UI.closePop(); const row = Store.get('Event Files', el.dataset.key); if (!row) return;
    const off = SPON.offPlans(row);
    if (off.length) BYEV.saveMany('Remove file: ' + (row.Name || 'file'), off); else Store.commit('Remove file: ' + (row.Name || 'file'), tx => tx.del('Event Files', row['File Key']));
    UI.toast('Removed from the game. The file stays in Google Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** A file: its line on the game's Files tab, an ad not on a game on its sponsor. */
  libGo(el) {
    const ev = App.M.eventByKey[el.dataset.event], key = el.dataset.key;
    if (!ev) { const row = Store.get('Event Files', key), sp = el.dataset.sponsor || (row && row['Sponsor Key']); if (sp && typeof SPON !== 'undefined') return UI.goTo({ tab: 'e-sponsors', ui: { sponsorKey: sp }, to: '[data-sp-page="' + cssv(sp) + '"]', focus: false }); return UI.toast('This file isn’t on a game.', 'err'); }
    if (ev.boardOnly) return Act.libBoard({ dataset: { event: ev.key } });  // R-179 part 3 bug-check: board work has no Files tab; it opens in the Media Router
    const f = C.eventFiles(App.M, ev).find(x => x.key === key);
    const rd = f && f.kind === 'Rundown' && !ev.independent;  // R-178 part 1 (3850): a rundown version is a Stored copy on the Run of show tab
    const to = rd ? '[data-stored="' + cssv(key) + '"]||[data-ros-tab]' : '[data-ef-item="' + cssv(key) + '"]||[data-files="' + cssv(ev.key) + '"]';
    if (rd) App.tmp.rosStoredOpen = ev.key;
    return UI.goTo({ tab: ev.independent ? 'i-games' : 'events', ui: { evView: 'list', eventKey: ev.key, eventScope: 'season', evTab: rd ? 'ros' : 'files' }, to, focus: false });
  }
});
['libRemovePop', 'libEveryStop', 'libEveryChange', 'libRetire'].forEach(a => EDIT_ACTS.add(a));
/* Show by: Left and Right arrows move along the choices (Tab reaches them too). */
document.addEventListener('keydown', e => {
  const b = e.target && e.target.closest && e.target.closest('[data-lib-by] .range-b, [data-lib-sort] .range-b, [data-lib-kinds] .range-b, [data-sch-by] .range-b, [data-sch-chips] .range-b'); if (!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const all = Array.from(b.parentElement.querySelectorAll('.range-b')), i = all.indexOf(b), nx = all[i + (e.key === 'ArrowRight' ? 1 : -1)];
  if (nx) { e.preventDefault(); nx.click(); }
});
/* R-158 part 4 (row 9o; decisions 2791–2793, 2977, 3079): Clean up… on Library › Media. One check window (DESIGN.md › Check screens):
 * the groups Core.libraryCleanup offers, a tick each (the first four ticked, "Media the night never played" not), each group's tag saying
 * what happens to it, and one main button with the count. Rows come off the library in one change saved at once (IMPW.saved); the app's
 * own unused files go to Google Drive's trash (Api.boardTrash, which checks again on the server); one Undo brings all of it back. */
const LIBC = {
  ROWS: 6,
  chunks(list, n) { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; },
  async open() {
    if (App.readOnly()) return;
    const t = App.tmp.libc = { unused: null, err: '', on: null, busy: true };
    this.draw();
    let r; try { r = await Api.libraryUnused(); } catch (e) { r = { error: String((e && e.message) || e) }; }
    if (App.tmp.libc !== t) return;
    t.busy = false; t.unused = (r && r.files) || []; t.more = !!(r && r.more); t.err = r && r.error ? r.error : '';
    this.draw();
  },
  plan() { const t = App.tmp.libc; return C.libraryCleanup(App.M, { unused: t.unused || [] }); },
  head() { return '<div class="modal-h"><div class="modal-t">Clean up the Library</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>'; },
  draw() {
    const t = App.tmp.libc; if (!t) return;
    if (t.busy) {
      UI.modal(this.head() + '<div class="modal-b stack" data-libc-win><div data-libc-busy aria-live="polite"><span class="spin" aria-hidden="true"></span> Looking through the year’s files, and in Google Drive for the app’s files nothing uses…</div></div>' +
        IMPW.foot({ busy: true, why: '', go: { act: 'libcGo', label: 'Clean up', disabled: true, fid: 'libc-go' } }), { wide: true, sticky: true });
      return;
    }
    const P = this.plan();
    if (!t.on) { t.on = {}; P.groups.forEach(g => { t.on[g.id] = g.tick; }); }
    const err = t.err ? '<div class="note warn" data-libc-err role="status">' + icon('warn', 'ico-sm') + ' Couldn’t look in Google Drive this time (' + esc(t.err) + '), so the app’s files nothing uses aren’t listed. The rest is.</div>' : '';
    if (!P.groups.length) {
      UI.modal(this.head() + '<div class="modal-b stack" data-libc-win>' + err + '<div class="empty" data-libc-empty>Nothing to clean up: every file is on a game it plays.</div></div>' +
        '<div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal" data-fid="libc-close">Close</button></div>', { wide: true, sticky: true });
      return;
    }
    const on = g => !!t.on[g.id], trash = P.groups.filter(g => g.trash && on(g)).reduce((n, g) => n + g.rows.length, 0), off = P.groups.filter(g => !g.trash && on(g)).reduce((n, g) => n + g.rows.length, 0), n = trash + off;
    const line = r => '<li class="libc-row" data-libc-row="' + esc(r.id) + '"><b>' + esc(r.name) + '</b>' + (r.sub ? ' <span class="muted">' + esc(r.sub) + '</span>' : '') + '</li>';
    const tagCls = g => g.trash ? 'bad' : g.tick ? 'outline' : 'warn';
    const group = g => '<fieldset class="lf-group libc-group" data-libc-group="' + esc(g.id) + '"><legend><label class="check"><input type="checkbox" data-change="libcTick" data-id="' + esc(g.id) + '" data-fid="libc-' + esc(g.id) + '"' + (on(g) ? ' checked' : '') + '>' +
      '<b>' + esc(g.label) + '</b> <span class="muted">· ' + g.rows.length + '</span></label> ' + tag(g.tag, tagCls(g)) + '</legend>' +
      '<ul class="libc-list">' + g.rows.slice(0, this.ROWS).map(line).join('') + '</ul>' +
      (g.rows.length > this.ROWS ? '<details class="libc-more"><summary>' + esc(plural(g.rows.length - this.ROWS, 'more file')) + '</summary><ul class="libc-list">' + g.rows.slice(this.ROWS).map(line).join('') + '</ul></details>' : '') + '</fieldset>';
    const lead = '<div data-libc-lead><b>' + esc(plural(P.count, 'file')) + ' you probably don’t need' + (n ? ', ' + n + ' ticked' : '') + '.</b> ' +
      esc(n ? [trash ? trash + ' go' + (trash === 1 ? 'es' : '') + ' to Google Drive’s trash (it keeps them 30 days)' : '', off ? off + ' come' + (off === 1 ? 's' : '') + ' off the library and stay' + (off === 1 ? 's' : '') + ' in Google Drive' : ''].filter(Boolean).join('; ') + '.' : 'Tick a group to clean it up.') + '</div>';
    const never = '<div class="muted" style="font-size:13px" data-libc-never>Never offered: anything a game still to come plays, a game’s newest run of show, recurring media, sponsor ads not on a game yet, independent games and last year’s files.' + (t.more ? ' Google Drive had more files than one look takes; Clean up again for the rest.' : '') + '</div>';
    const undo = n ? '<div class="muted" style="font-size:13px" data-libc-undo>Undo brings ' + (n === 1 ? 'it' : 'all ' + n) + ' back' + (trash ? ', trash included' : '') + '.</div>' : '';
    UI.modal(this.head() + '<div class="modal-b stack" data-libc-win>' + err + lead + P.groups.map(group).join('') + never + undo + '</div>' +
      IMPW.foot({ why: n ? '' : 'Tick a group first.', go: { act: 'libcGo', label: n ? 'Clean up ' + plural(n, 'file') : 'Clean up', disabled: !n, fid: 'libc-go' } }), { wide: true, sticky: true });
  }
};
Object.assign(Act, {
  libClean() { LIBC.open(); },
  libcTick(el) { const t = App.tmp.libc; if (!t || !t.on) return; t.on[el.dataset.id] = !!el.checked; const keep = el.dataset.fid; LIBC.draw(); const f = $('#overlay [data-fid="' + cssv(keep) + '"]'); if (f) f.focus(); },
  async libcGo() {
    const t = App.tmp.libc; if (!t || t.busy || !t.on) return;
    const pk = C.libraryCleanupPick(LIBC.plan(), t.on), keys = pk.keys.filter(k => Store.get('Event Files', k)), inUse = C.libraryUsedIds(Store.work), ids = pk.ids.filter(id => !inUse[id]);  // B-26: never a file a row names now, saved or not
    if (!keys.length && !ids.length) return;
    delete App.tmp.libc; UI.closeModal();
    let g = null, done = [], undone = false;
    const untrash = () => { if (!done.length) return Promise.resolve(); const back = done.slice(); return Promise.all(LIBC.chunks(back, 60).map(c => Api.boardTrash({ ids: c, undo: true }))).catch(() => UI.toast('Couldn’t take the files out of Google Drive’s trash. They’re there for 30 days.', 'err', 9000)); };
    if (keys.length) {
      Store.commit('Clean up the Library: ' + plural(keys.length + ids.length, 'file'), tx => keys.forEach(k => tx.del('Event Files', k)));
      g = Store.undo[Store.undo.length - 1];
      if (g) { g.onUndo = () => { undone = true; untrash(); }; g.onRedo = () => { undone = false; if (done.length) LIBC.chunks(done, 60).forEach(c => Api.boardTrash({ ids: c }).catch(() => {})); }; }  // set before the server call (bdRemove's lesson)
    }
    let kept = 0;
    if (ids.length) {
      for (const c of LIBC.chunks(ids, 60)) {
        let res; try { res = await Api.boardTrash({ ids: c }); } catch (e) { res = { done: [], kept: c.map(id => ({ id })) }; }
        done = done.concat((res && res.done) || []); kept += ((res && res.kept) || []).length;
      }
      if (undone) { untrash(); return; }
    }
    const said = [keys.length ? plural(keys.length, 'file') + ' off the library (they stay in Google Drive)' : '', done.length ? plural(done.length, 'file') + ' moved to Google Drive’s trash' : '', kept ? plural(kept, 'file') + ' kept (used again since, or not the app’s)' : ''].filter(Boolean).join('; ');
    if (keys.length) { await IMPW.saved('Cleaned up: ' + said); return; }
    UI.toast('Cleaned up: ' + said + '.', kept ? 'err' : '', 9000, done.length ? { label: 'Undo', own: true, run: () => untrash().then(() => UI.toast('The files are back out of Google Drive’s trash.')) } : null);
  }
});
['libClean', 'libcTick', 'libcGo'].forEach(a => EDIT_ACTS.add(a));

/* R-161 part 1b (decisions 3185, 3188, 3191, 3193, 3198): the summer highlights pass, one window from Library › Media. Each home varsity
 * football game of the year (Core.highlightGames) with Pulled and Exported ticks (his: Events › Highlights) and Uploaded (the app's: a clip
 * linked to the game, which then shows Pulled and Exported ticked too); … › No highlights for this game, Open the game, Notes (the game's
 * Notes tab, for the plays to pull); the clips the hourly look couldn't place, each with Pick a game…; Make the folders (one per game in
 * PiRaiders › <year> › Highlights; Undo trashes only the empty ones it made). Nothing in Drive is moved, renamed or opened. */
const HLP = {
  open() { App.tmp.hlp = {}; this.draw(); },
  isOpen() { return !!$('#overlay [data-hlp-win]'); },
  /** After a save or its Undo (the model is rebuilt first), with the cursor kept where it was. */
  redraw(to) { const a = document.activeElement, fid = to || (a && a.dataset && a.dataset.fid); setTimeout(() => { if (!HLP.isOpen()) return; HLP.draw(); const f = fid && $('#overlay [data-fid="' + cssv(fid) + '"]'); if (f) f.focus(); }, 0); },
  made() { const m = App.tmp.hlMade; return m && m.year === App.M.year ? m : (App.tmp.hlMade = { year: App.M.year, names: [], folder: '', gone: [] }); },
  /** Highlights' Drive id: the one just made, else Settings, else the last look's; never one Undo just put in the trash. */
  folderId() { const m = this.made(), S = App.M.settings || {}; return [m.folder, String(S[C.HL_FOLDER_KEY + ': ' + App.M.year] || ''), C.highlightLook(S, App.M.year).folder].filter(id => id && m.gone.indexOf(id) < 0)[0] || ''; },
  row(r, ro) {
    const nm = C.fmtDate(r.ev.date) + ' · ' + r.ev.name;
    const tick = w => {
      if (r.state === 'none') return '<td class="hlp-c"></td>';
      const on = w === 'Pulled' ? r.pulled : r.exported;
      return '<td class="hlp-c"><input type="checkbox" class="hlp-tk' + (r.byApp ? ' hlp-app' : '') + '" data-change="hlpTick" data-key="' + esc(r.key) + '" data-w="' + esc(w) + '" data-fid="hlp-' + esc(r.key) + '-' + w.toLowerCase() + '"' + (on ? ' checked' : '') + (ro || r.byApp ? ' disabled' : '') +
        ' aria-label="' + esc(w + ': ' + nm) + '"' + (r.byApp ? ' title="Ticked by the app: the clips arrived"' : '') + '></td>';
    };
    const up = r.state === 'uploaded' ? '<span data-hlp-up>' + icon('check', 'ico-sm') + ' ' + esc(r.up + (r.at ? ' · ' + C.fmtDate(r.at) : '')) + '</span>' :
      r.state === 'none' ? tag('No highlights', 'outline') : r.state === 'exported' ? '<span class="muted">Not up yet</span>' : '<span class="muted">—</span>';
    return '<tr data-hlp-row="' + esc(r.key) + '" data-state="' + esc(r.state) + '"><td><b>' + esc(C.fmtDate(r.ev.date)) + '</b> <span>' + esc(r.ev.name) + '</span></td>' + tick('Pulled') + tick('Exported') + '<td>' + up + '</td>' +
      '<td class="hlp-c"><button class="icon-btn sm" data-act="hlpMore" data-key="' + esc(r.key) + '" data-fid="hlp-' + esc(r.key) + '-more" aria-label="More for ' + esc(nm) + '" aria-haspopup="true">…</button></td></tr>';
  },
  loose(L, G, ro) {
    if (!L.length) return '';
    const opts = '<option value="">Pick a game…</option>' + G.map(e => '<option value="' + esc(e.key) + '">' + esc(C.fmtDate(e.date) + ' · ' + e.name) + '</option>').join('');
    return '<div class="stack" style="gap:8px" data-hlp-loose><div><b>Not on a game (' + L.length + ')</b> <span class="muted">In Highlights, but the name doesn’t say which game. Pick one to link it; the file stays where it is.</span></div>' +
      L.map(x => '<div class="drop-line ds-2" data-hlp-item="' + esc(x.item.id) + '"><span class="grow"><b>' + esc(x.item.name) + '</b> <span class="muted">' + esc([x.item.at ? C.fmtDate(x.item.at.slice(0, 10)) : '', C.highlightNote(x.item), x.why].filter(Boolean).join(' · ')) + '</span></span>' +
        (ro ? '' : '<select class="sel sm" data-change="hlpPick" data-id="' + esc(x.item.id) + '" data-fid="hlp-pick-' + esc(x.item.id) + '" aria-label="Pick a game for ' + esc(x.item.name) + '">' + opts + '</select>') + '</div>').join('') + '</div>';
  },
  draw() {
    const M = App.M, ro = App.readOnly(), t = App.tmp.hlp || (App.tmp.hlp = {}), P = C.highlightPass(M), G = P.rows.map(r => r.ev);
    const miss = ro ? [] : C.highlightFoldersMissing(M, this.made().names), fid = this.folderId(), g = G[0];
    const head = '<div class="modal-h"><div class="modal-t">Summer highlights pass · ' + esc(M.year) + ' football</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    const ex = g ? g.date + ' ' + g.home + ' vs ' + (g.away || 'Rockwall') : '2026-10-15 East vs Rockwall';
    const lead = '<p class="set-lead" data-hlp-lead><b>' + esc(P.counts.all ? C.highlightPassLine(P) + '.' : 'No home varsity football games with a crew this year yet.') + '</b> ' +
      esc('Name each clip like “' + ex + '”, or put it in the game’s own folder, in PiRaiders › ' + M.year + ' › Highlights. The app links it within the hour, reading names and sizes only.') + '</p>';
    const table = P.rows.length ? '<div class="hlp-box" style="overflow-x:auto"><table class="tbl hlp-tbl" data-hlp-table><thead><tr><th scope="col">Game</th><th scope="col" class="hlp-c">Pulled</th><th scope="col" class="hlp-c">Exported</th><th scope="col">Uploaded</th><th scope="col" class="hlp-c"><span class="sr">More</span></th></tr></thead><tbody>' +
      P.rows.map(r => this.row(r, ro)).join('') + '</tbody></table></div>' +
      '<div class="muted" style="font-size:13px" data-hlp-how>Greyed ticks are the app’s: it ticked them when the clips arrived. … holds No highlights for this game, Open the game and Notes (the game’s scratch pad, for the plays to pull).</div>' : '';
    const err = t.err ? '<div class="note bad" data-hlp-err role="status">' + icon('warn', 'ico-sm') + ' ' + esc(t.err) + '</div>' : '';
    const open = fid ? '<button class="btn" data-act="hlpDrive" data-fid="hlp-drive">Open Highlights in Drive</button>' : '<button class="btn" disabled aria-describedby="hlpDriveWhy" data-fid="hlp-drive">Open Highlights in Drive</button><span class="muted" id="hlpDriveWhy" style="font-size:13px">Make the folders first.</span>';
    const make = !ro && miss.length ? '<button class="btn primary" data-act="hlpMake" data-fid="hlp-make"' + BUSY.attr(t.busy) + ' title="' + esc('Makes PiRaiders › ' + M.year + ' › Highlights if it isn’t there, and a folder named like each game that has none yet. Undo moves the empty ones to Drive’s trash.') + '">' + esc(t.busy ? 'Making folders…' : 'Make ' + plural(miss.length, 'folder')) + '</button>' : '';
    const foot = '<div class="modal-f">' + open + '<span class="grow"></span><button class="btn' + (make ? '' : ' primary') + '" data-act="closeModal" data-fid="hlp-close">Close</button>' + make + '</div>';
    UI.modal(head + '<div class="modal-b stack" data-hlp-win>' + err + lead + table + this.loose(P.loose, G, ro) + '</div>' + foot, { wide: true, tag: 'hlp' });
  },
  /** Ticks and marks: one save each, with Undo (the window redraws on Undo and Redo too). */
  setMark(key, v, label, to) {
    const row = Store.get('Events', key); if (!row) return;
    if (!Store.commit(label, tx => tx.patch('Events', key, { Highlights: v }))) return HLP.redraw(to);
    const g = Store.undo[Store.undo.length - 1]; if (g) { g.onUndo = () => HLP.redraw(); g.onRedo = () => HLP.redraw(); }
    HLP.redraw(to);
    UI.toast(label + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });  // the top bar's Undo is behind the window
  }
};
Object.assign(Act, {
  hlpOpen() { HLP.open(); },
  hlpTick(el) {
    const ev = App.M.eventByKey[el.dataset.key]; if (!ev) return;
    const w = el.dataset.w, v = C.highlightMarkFor(ev.highlights, w, !!el.checked);
    HLP.setMark(ev.key, v, (el.checked ? w : 'Not ' + w.toLowerCase()) + ': ' + ev.name);
  },
  hlpMore(el) {
    const r = C.highlightPass(App.M).rows.find(x => x.key === el.dataset.key); if (!r) return;
    const ro = App.readOnly();
    UI.pop(el, (ro || r.state === 'uploaded' ? '' : r.state === 'none' ? '<button data-act="hlpNone" data-key="' + esc(r.key) + '" data-on="" data-fid="hlp-more-none">' + icon('undo', 'ico-sm') + 'Undo no highlights</button>' :
      '<button data-act="hlpNone" data-key="' + esc(r.key) + '" data-on="1" data-fid="hlp-more-none">' + icon('minus', 'ico-sm') + 'No highlights for this game</button>') +
      '<button data-act="hlpGame" data-key="' + esc(r.key) + '" data-tab="summary" data-fid="hlp-more-game">' + icon('doc', 'ico-sm') + 'Open the game</button>' +
      '<button data-act="hlpGame" data-key="' + esc(r.key) + '" data-tab="notes" data-fid="hlp-more-notes">' + icon('doc', 'ico-sm') + 'Notes</button>');
  },
  hlpNone(el) {
    UI.closePop(); const ev = App.M.eventByKey[el.dataset.key]; if (!ev) return;
    const on = !!el.dataset.on;
    HLP.setMark(ev.key, C.highlightMarkFor(ev.highlights, 'No highlights', on), (on ? 'No highlights: ' : 'Back on the pass: ') + ev.name, 'hlp-' + ev.key + '-more');  // bug-check: the cursor back on the row's …, not lost with the menu
  },
  hlpGame(el) {
    UI.closePop(); const ev = App.M.eventByKey[el.dataset.key]; if (!ev) return;
    UI.closeModal(); const tab = el.dataset.tab === 'notes' ? 'notes' : 'summary';
    UI.goTo({ tab: 'events', ui: { evView: 'list', eventKey: ev.key, eventScope: 'season', evTab: tab }, to: tab === 'notes' ? '[data-evnotes]' : '[data-evp]', focus: false });
  },
  hlpPick(el) {
    const id = el.dataset.id, key = el.value; if (!key) return;
    const x = C.highlightLoose(App.M).find(l => String(l.item.id) === id), ev = App.M.eventByKey[key]; if (!x || !ev) return;
    const row = C.highlightPickRow(App.M, x.item, key, { key: H.newKey('Event Files'), now: App.now() }); if (!row) return;
    if (!Store.commit('Highlights on ' + ev.name + ': ' + row.Name, tx => tx.put('Event Files', row))) return;
    const g = Store.undo[Store.undo.length - 1]; if (g) { g.onUndo = () => HLP.redraw(); g.onRedo = () => HLP.redraw(); }
    HLP.redraw();
    UI.toast('Linked to ' + ev.name + '. The file stays where it is in Drive.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  hlpDrive() {
    const id = HLP.folderId(); if (!id) return;
    if (/^demo-/.test(id)) return UI.toast('In the app this opens PiRaiders › ' + App.M.year + ' › Highlights in Google Drive (the preview’s folders are made up).', '', 6000);
    window.open('https://drive.google.com/drive/folders/' + encodeURIComponent(id), '_blank', 'noopener');
  },
  async hlpMake() {
    const t = App.tmp.hlp; if (!t || t.busy || App.readOnly()) return;
    t.busy = true; t.err = ''; HLP.draw();
    let r; try { r = await Api.highlightFolders({}); } catch (e) { r = { error: String((e && e.message) || e) }; }
    t.busy = false;
    if (!r || r.error) { t.err = 'Couldn’t make the folders: ' + ((r && r.error) || 'no answer') + '.'; if (HLP.isOpen()) HLP.draw(); return; }
    const m = HLP.made(), made = r.made || [], names = made.map(x => x.name);
    m.folder = r.folder || m.folder; m.names = m.names.concat(names); m.gone = m.gone.filter(id => id !== m.folder);
    if (HLP.isOpen()) { HLP.draw(); const c = $('#overlay [data-fid="hlp-close"]'); if (c) c.focus(); }
    const games = made.filter(x => x.name !== 'Highlights').length;
    UI.toast(games || made.length ? 'Made ' + plural(games, 'game folder') + ' in PiRaiders › ' + App.M.year + ' › Highlights.' : 'Every game already has its folder.', '', 9000, made.length ? { label: 'Undo', own: true, run: async () => {
      let u; try { u = await Api.highlightFolders({ undo: made.map(x => x.id) }); } catch (e) { u = null; }
      const gone = (u && u.gone) || [], left = made.filter(x => gone.indexOf(x.id) >= 0).map(x => x.name);  // bug-check: a folder with a clip in it stays, and still counts as made
      m.names = m.names.filter(n => left.indexOf(n) < 0);
      m.gone = m.gone.concat(gone); if (gone.indexOf(m.folder) >= 0) m.folder = '';  // bug-check: never Open a Highlights folder that went to the trash
      if (HLP.isOpen()) HLP.draw();
      UI.toast(u ? plural(u.undone || 0, 'empty folder') + ' moved to Google Drive’s trash. A folder with clips in it stays.' : 'Couldn’t take the folders away. They’re in PiRaiders › Highlights.', u ? '' : 'err', 9000);
    } } : null);
  }
});
['hlpTick', 'hlpNone', 'hlpPick', 'hlpMake'].forEach(a => EDIT_ACTS.add(a));
