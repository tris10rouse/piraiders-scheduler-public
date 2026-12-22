/* 2.130.0 (R-168, 3006–3012): the Slides to pictures window: a bar on the real count, the time left, the list of steps, Cancel. */
/* 2.81.0 (2006, 2007): Turn a slide deck into pictures when it’s attached; the toast names the deck’s shortcut. */
/* 2.77.0 (R-93, decisions 2006–2009): Slides to pictures… on a button whose file is a slide deck (Google Slides or PowerPoint): one picture per slide,
 * the button becomes a slideshow of them. Attach a button… keeps a deck's .pptx in its name so the app knows it.
 * 2.75.0 (R-95, 1983): a board only event's Rolls over next year offers Yes, same date. */
/**
 * PiRaiders 2.68.0 (your marks on 1887–1896): files with one label are one button (a slideshow, 1897), Attach a button… takes several pictures at
 * once; Season buttons are Recurring buttons on screen (1898; code names keep "season"); the event's contacts are its Contact for the graphics, not
 * who pushes it (your Change on 1895); Events › Board has a Grid (your note on 1894).
 * PiRaiders 2.67.0 (R-88, decisions 1863–1883): board work. Graphics and videos you load on a scoreboard (the stadium's Daktronics board)
 * for someone else to push. Events › Board lists every event with board work, whatever its kind (1864, 1877); an event with nothing
 * but board work (a Board only type: the drumline button) has its details here, never on a crew screen (1865). Any event's details get a
 * Board part (BOARD.panel): which board, its buttons (Event Files of Kind Board, each with its label and a Loaded tick, 1869), Loaded on the
 * board, who pushes it (the event's contacts, 1868) and the season buttons already on the board (1878). Home › Settings › General › Playback Systems
 * keeps your boards and their season buttons. The rules are in Core (src/core/26-event-files.js); this file only draws.
 */
const BOARD = {
  /** "Unstaffed event" (was Board only, Q-093), "Crew event" or "Independent game". */
  kindOf(ev) { return ev.boardOnly ? 'Unstaffed event' : ev.independent ? 'Independent game' : 'Crew event'; },
  /** R-158 part 1 (3077): a button's first picture, 128×72 (small: a play-order tile). The kind's icon until Drive's thumbnail arrives
   * (BOARD.thumbs fills [data-bd-thumb] for the cards on screen); a file with no Drive ID keeps the icon. */
  thumb(f, alt, small) {
    const id = f && f.driveId, ico = /\.(mp4|mov|m4v|webm)$/i.test((f && f.name) || '') ? 'film' : 'image';
    return '<span class="bd-thumb' + (small ? ' sm' : '') + '"' + (id ? ' data-bd-thumb="' + esc(id) + '"' : '') + ' role="img" aria-label="' + esc(alt || 'Picture') + '">' + icon(ico, 'ico-sm') + '</span>';
  },
  /** R-158 part 1 (3077): fill the cards' first pictures on screen from Drive's thumbnails (Api.boardThumbs, owner only), kept in memory for
   * this visit only (App.tmp: never the Sheet, a draft or localStorage). A file with no picture keeps its icon. */
  thumbs() {
    const els = $$('[data-bd-thumb]'); if (!els.length) return;
    const T = App.tmp.bdThumbs || (App.tmp.bdThumbs = {}), want = [];
    els.forEach(el => { const id = el.dataset.bdThumb, u = T[id]; if (u) BOARD.fillThumb(el, u); else if (u === undefined && want.indexOf(id) < 0) want.push(id); });
    if (!want.length || BOARD._thumbBusy) return;
    const ids = want.slice(0, 40); ids.forEach(id => { T[id] = null; }); BOARD._thumbBusy = true;
    Promise.resolve().then(() => Api.boardThumbs({ ids })).then(r => { const im = (r && r.images) || {}; ids.forEach(id => { T[id] = typeof im[id] === 'string' ? im[id] : ''; }); },
      () => { ids.forEach(id => { T[id] = ''; }); })
      .then(() => { BOARD._thumbBusy = false; $$('[data-bd-thumb]').forEach(el => { const u = T[el.dataset.bdThumb]; if (u) BOARD.fillThumb(el, u); }); if (want.length > ids.length) BOARD.thumbs(); });
  },
  /** R-94 part 1 (3489): the board check's sizes. Elements marked data-bd-size-f (Event Files keys) or data-bd-size-b (Board Buttons keys) have a
   * file whose size and type Drive hasn't told the app yet: ask once a visit (Api.boardSizes reads Drive and writes only Picture Info), then
   * patch this page's own copy (no save, nothing pending: as App URL Seen) and redraw. A file Drive can't read yet stays "Size not read yet". */
  sizes() {
    if (App.readOnly() || BOARD._sizeBusy) return;
    const asked = App.tmp.bdSizeAsked || (App.tmp.bdSizeAsked = {}), f = [], b = [];
    const id = (t, k) => String((Store.get(t, k) || {})['Drive ID'] || '');  // bug-check: asked once per file, so a replaced file (a new Drive ID) is asked again
    $$('[data-bd-size-f]').forEach(el => el.dataset.bdSizeF.split(',').forEach(k => { if (k && !asked['f' + k + '|' + id('Event Files', k)] && f.indexOf(k) < 0) f.push(k); }));
    $$('[data-bd-size-b]').forEach(el => el.dataset.bdSizeB.split(',').forEach(k => { if (k && !asked['b' + k + '|' + id('Board Buttons', k)] && b.indexOf(k) < 0) b.push(k); }));
    const fs = f.slice(0, 60), bs = b.slice(0, Math.max(0, 60 - fs.length)); if (!fs.length && !bs.length) return;
    fs.forEach(k => { asked['f' + k + '|' + id('Event Files', k)] = 1; }); bs.forEach(k => { asked['b' + k + '|' + id('Board Buttons', k)] = 1; }); BOARD._sizeBusy = true;
    Promise.resolve().then(() => Api.boardSizes({ files: fs, buttons: bs })).then(r => {
      let n = 0;
      [['Event Files', 'File Key', (r && r.files) || {}], ['Board Buttons', 'Button Key', (r && r.buttons) || {}]].forEach(([t, kc, got]) => {
        Object.keys(got).forEach(k => { const v = String(got[k] || ''); if (!v) return; [Store.base, Store.work].forEach(db => { const row = (db[t] || []).find(x => String(x[kc]) === k); if (row && !row['Picture Info']) { row['Picture Info'] = v; n++; } }); });
        Store.reindex(t);
      });
      BOARD._sizeBusy = false;
      if (n) { App.rebuild(); UI.render(true); } else if (f.length + b.length > fs.length + bs.length) BOARD.sizes();
    }, () => { BOARD._sizeBusy = false; });  // can't tell now: the tag keeps "Size not read yet" until the app is opened again
  },
  /** R-94 part 1 (3490): a button's check: its tag and, when something is to fix, the reasons under it in plain words. */
  checkHtml(c, kind, keys) {
    const t = C.boardCheckTag(c); if (!t.text) return '';
    const want = keys && keys.length ? ' data-bd-size-' + kind + '="' + esc(keys.join(',')) + '"' : '';
    return '<div class="bd-check" data-bd-check' + want + '>' + (t.level === 'muted' ? '<span class="muted ds-2" title="Google Drive hasn’t said this file’s size yet (a video still processing, say). The app asks again next time.">' + esc(t.text) + '</span>' : tag(t.text, t.level)) +
      (c.reasons.length ? '<ul class="bd-why">' + c.reasons.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (c.items.some(i => i.codes.some(x => /^(tall|wide|small|big)$/.test(x))) ? '<div class="muted ds-2" data-bd-still>It still plays as it is. A picture made at the board’s size shows with no black sides or blur.</div>' : '') + '</div>';  // 5-second test: is it a blocker?
  },
  /** R-94 part 1 (5-second test): this picture of a slideshow has something to fix (its tile gets an amber outline). */
  picBad(b, f) { const it = b.check && b.check.items ? b.check.items[b.files.filter(x => x.driveId || (x.row && x.row['Drive ID'])).indexOf(f)] : null; return !!(it && it.codes.some(c => c !== 'unknown')); },  // bug-check: by its place, never its name (two files can share one)
  /** R-94 part 2b (3491, 3492): a picture (base64 and its type) drawn at the board's size on a canvas, black where it doesn't cover (Fit) or with
   * its edges cut (Fill): resolves to the JPG's base64. Made here because Apps Script can't resize a picture. */
  drawFit(b64, mime, size, mode) {
    return new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => {
        try {
          const r = C.boardFitRect(im.naturalWidth, im.naturalHeight, size.w, size.h, mode); if (!r) throw new Error('the picture has no size');
          const cv = document.createElement('canvas'); cv.width = size.w; cv.height = size.h; const g = cv.getContext('2d');
          g.fillStyle = '#000'; g.fillRect(0, 0, size.w, size.h); g.imageSmoothingQuality = 'high';
          g.drawImage(im, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
          ok(cv.toDataURL('image/jpeg', C.BOARD_FIT_JPG).split(',')[1]);
        } catch (e) { no(e); }
      };
      im.onerror = () => no(new Error('this browser can’t open that picture'));
      im.src = 'data:' + (mime || 'image/png') + ';base64,' + b64;
    });
  },
  /** R-94 part 3 (3497, 3498): may this button's picture go to Claude? '' yes; else why not (Check with Claude… isn't shown). from 'season' (b: a
   * recurring button) or 'event' (b: a boardWork button: only a sponsor's ad). Settings › AI off, or its Board pictures switch off: 'off'. */
  lookNo(from, b) {
    const O = C.aiOptions(App.M.settings); if (!O.on || !O.boardLook || App.readOnly()) return 'off';  // bug-check: a closed school year writes nothing, not even an AI Log row
    return C.boardLookRefuse(from, from === 'season' ? [b.row] : b.files.map(f => f.row), Object.keys(App.M.sponsorByKey || {}));
  },
  fileInput(change) {  // change: bdSetFile (a set) or bdFiles (a game's own media, Q-172 step 4); a screen with none of its own gets one kept on the page
    let i = $('input[type="file"][data-change="' + change + '"]'); if (i) return i;
    i = document.createElement('input'); i.type = 'file'; i.hidden = true; i.accept = 'image/*,.mp4,.mov,.ppt,.pptx,.pdf'; i.dataset.change = change; i.dataset.fid = change + '-kept';
    document.body.appendChild(i); return i;
  },
  /** Q-172 step 3: new dates or a new school left the media no game this school year: it is out of every set, so say where it went. was: it was in one. */
  setLeft(b, was) {
    if (!was || C.boardSetSports(App.M, b.key).length) return;
    UI.toast(b.label + ' plays at no game this school year now, so it left the set. It is in Settings › General › Playback Systems.', '', 9000, { label: 'Undo', run: () => Store.undoStep() });
  },
  setItems(b, remove, mid) {
    return '<button data-act="bdSetRename" data-key="' + esc(b.key) + '" data-fid="bd-set-rename">' + icon('edit', 'ico-sm') + 'Rename…</button>' +
      '<button data-act="bdSetPlays" data-key="' + esc(b.key) + '" data-fid="bd-set-plays">' + icon('edit', 'ico-sm') + 'File it plays…</button>' +  // Q-055 (decision M)
      '<button data-act="bdSetReplace" data-key="' + esc(b.key) + '" data-fid="bd-set-replace">' + icon('up', 'ico-sm') + 'Replace…</button>' +
      '<button data-act="bdSetDates" data-key="' + esc(b.key) + '" data-fid="bd-set-dates">' + icon('cal', 'ico-sm') + 'Season dates…</button>' +
      '<button data-act="bdSetSchool" data-key="' + esc(b.key) + '" data-fid="bd-set-school">' + icon('home', 'ico-sm') + 'School…</button>' +
      (BOARD.lookNo('season', b) ? '' : BOARD.lookBtn('season', b.key, '', 'bd-set-look', '')) +
      (b.url && !b.demo ? '<a class="pop-a" href="' + esc(b.url) + '" target="_blank" rel="noopener" data-fid="bd-set-open">' + icon('drive', 'ico-sm') + 'Open</a>' : '') + (mid || '') +
      '<button class="danger" data-act="bdSetRemove" data-key="' + esc(b.key) + '" data-fid="bd-set-remove">' + icon('minus', 'ico-sm') + esc(remove) + '</button>';
  },
  lookBtn(from, key, ev, fid, cls) {
    return '<button' + (cls === '' ? '' : ' class="' + (cls || 'btn sm') + '"') + ' data-act="bdLook" data-from="' + esc(from) + '" data-key="' + esc(key) + '"' + (ev ? ' data-event="' + esc(ev) + '"' : '') + ' data-fid="' + esc(fid) + '" title="Claude looks for small print, low contrast, anything cut off and misspellings. It never changes the picture. About 1¢.">' + icon('spark', 'ico-sm') + 'Check with Claude…</button>';
  },
  /** R-94 part 3: the picture drawn as the board shows it (Fit, black sides) as a JPG; no board size: as it is, at most 1920 pixels across. */
  drawLook(b64, mime, size) {
    return new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => {
        try {
          const iw = im.naturalWidth, ih = im.naturalHeight, k = Math.min(1, 1920 / Math.max(iw || 1, ih || 1));
          const s = size && size.w ? size : { w: Math.max(1, Math.round(iw * k)), h: Math.max(1, Math.round(ih * k)) };
          const r = C.boardFitRect(iw, ih, s.w, s.h, 'fit'); if (!r) throw new Error('the picture has no size');
          const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const g = cv.getContext('2d');
          g.fillStyle = '#000'; g.fillRect(0, 0, s.w, s.h); g.imageSmoothingQuality = 'high';
          g.drawImage(im, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
          ok(cv.toDataURL('image/jpeg', 0.85).split(',')[1]);
        } catch (e) { no(e); }
      };
      im.onerror = () => no(new Error('this browser can’t open that picture'));
      im.src = 'data:' + (mime || 'image/png') + ';base64,' + b64;
    });
  },
  /** R-94 part 2b: show Fit to the board… for this button? (a board with a size, and a picture to copy) */
  fitWants(w, b) { return App.readOnly() || !w.board ? null : C.boardFitWants(w.board, b); },
  /** The Event Files keys of a button's files with no size yet (the ones BOARD.sizes asks about). */
  sizeWants(b) { return b.files.filter(f => (f.driveId || (f.row && f.row['Drive ID'])) && !C.picInfo(f.row)).map(f => f.key); },
  fillThumb(el, u) {
    if (!/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(u) || el.querySelector('img')) return;
    el.innerHTML = '<img alt="" src="' + u + '">'; el.classList.add('has-pic');
  },
  /** R-158 part 1 (3079): the Drive files of these rows that no other Event Files row (any year) and no recurring button uses. */
  trashable(keys) {
    const ids = [], used = {}, mine = {}; keys.forEach(k => { mine[k] = 1; });
    Store.rows('Event Files').forEach(x => { if (!mine[x['File Key']] && x['Drive ID']) used[x['Drive ID']] = 1; });
    Store.rows('Board Buttons').forEach(x => { if (x['Drive ID']) used[x['Drive ID']] = 1; });
    keys.forEach(k => { const id = (Store.get('Event Files', k) || {})['Drive ID']; if (id && !used[id] && ids.indexOf(id) < 0) ids.push(id); });
    return ids;
  },
  /** Q-070: a still on a Daktronics machine is one picture, never a slide of a deck. */
  notStill: 'That’s a slide deck, a slideshow: it never goes to Daktronics. Add the picture itself as a still.',
  /** The email button's words: the pusher's first name when the board has one. */
  mailWord(bd) { const c = bd && bd.who && (App.M.contacts || []).find(x => x.key === bd.who && x.name); return c ? 'Email ' + esc(c.name.split(/\s+/)[0]) + ' the media…' : 'Email the media…'; },
  addWord(from) { return from === 'drive' ? 'Pick from Drive…' : from === 'link' ? 'Paste the link…' : 'Pick the files…'; },
  tagCls(level) { return level === 'ok' ? 'ok' : level === 'late' ? 'bad' : level === 'warn' ? 'warn' : 'outline'; },
  /** A board pick: your active boards, New board… at the bottom. */
  boardPick(cur, attrs) {
    const list = (App.M.boards || []).filter(b => b.active || b.key === cur);
    return '<select class="sel sm" ' + attrs + '>' + opt('', list.length ? 'Pick a board' : 'No board yet', cur) + list.map(b => opt(b.key, b.name + (b.kind === 'Board' ? '' : ' (' + b.kind + ')'), cur)).join('') +
      (App.readOnly() ? '' : opt('__new', 'New board…', '')) + '</select>';
  },
  /** One piece of an event's own media as a card, drawn by the Board part and by the Media Router (Q-172 step 4). w: the board work it is in
   * (its board is what Fit to the board… goes by); o.system: the playback system it is shown under, for its Download. */
  card(ev, w, b, o) {
    const M = App.M, ro = App.readOnly(), dis = ro ? ' disabled' : '', gym = C.boardStillsOnly(M, ev);  // Q-070: a slideshow is nothing to load
    const keys = b => esc(b.keys.join(',')), noFile = '<span class="tag warn" title="Copied from last year: add this year’s file">No file yet</span>';
    const kindOf = b => b.files.length > 1 ? 'Slideshow · ' + plural(b.files.length, 'picture') + ', in play order' : /\.(mp4|mov|m4v|avi|webm)$/i.test(b.file.name) || /video/i.test(b.file.row.Mime || '') ? 'Video' : C.slideDeckLike(b.file) ? 'Slide deck' : b.slideshow ? 'Slideshow · 1 picture' : 'Picture';
    const quiet = C.boardSlideshowWords(M, ev);
    const eng = b => ENG.tag(ev.key, b);
    const many = b.files.length > 1, thumb = BOARD.thumb(b.file, b.label);
    return '<div class="bd-card' + (b.onBoard && !b.updated ? ' is-on' : '') + '" data-bd-btn="' + esc(b.key) + '">' + thumb +
      '<div class="bd-card-main"><div class="bd-name" title="The media’s name, as the playback system shows it"' + MEDIAGO.attr(C.byEventMediaId(b)) + '>' + esc(b.label) + '</div>' +  // Q-155
        '<div class="muted bd-kind">' + esc(kindOf(b)) + (many ? '' : ' · <span class="bd-file" title="' + esc(b.name) + '">' + esc(b.name) + '</span>') + '</div>' +
        (b.slideshow ? '<div class="muted bd-play" data-bd-slideshow>' + esc(quiet) + '</div>' : '') +  // Q-070: one quiet line, no warning
        (many ? '<div class="bd-files" aria-label="Its pictures, in play order">' + b.files.map((f, i) => { const bad = BOARD.picBad(b, f); return '<span class="bd-pic' + (bad ? ' is-bad' : '') + '" title="' + esc((i + 1) + '. ' + f.name + (bad ? ' (to fix: see below)' : '')) + '">' + BOARD.thumb(f, f.name, true) + '<span class="bd-pic-n">' + (i + 1) + '</span></span>'; }).join('') + '</div>' : '') +
        (b.updated ? '<div class="bd-upd">' + tag('Updated ' + C.fmtDate(b.updated, { weekday: false }) + ' · reload it', 'warn') + '</div>' : '') +
        (eng(b) ? '<div class="bd-upd">' + eng(b) + '</div>' : '') +  // R-176 part 2 (8.0): what the Engine last said of it, beside his tick
        BOARD.checkHtml(b.check, 'f', BOARD.sizeWants(b)) +  // R-94 part 1 (3490)
        (!many && !ro && !gym && w.board && w.board.kind === 'Board' && (b.url || b.file.driveId) && C.slideDeckLike(b.file) ? '<div><button class="btn sm" data-act="bdSlides" data-event="' + esc(ev.key) + '" data-key="' + esc(b.file.key) + '" data-fid="bd-' + esc(b.key) + '-slides">' + icon('board', 'ico-sm') + 'Slides to pictures…</button></div>' : '') +  // 5-second test: the way out beside the reason
        (b.check.items.some(i => i.codes.some(x => /^(tall|wide|small|big|type)$/.test(x))) && (BOARD.fitWants(w, b) || { files: [] }).files.length ? '<div><button class="btn sm" data-act="bdFit" data-event="' + esc(ev.key) + '" data-key="' + esc(b.key) + '" data-fid="bd-' + esc(b.key) + '-fit" title="Copies of the pictures made at the board’s size; the originals don’t change">' + icon('board', 'ico-sm') + 'Fit to the board…</button></div>' : '') + '</div>' +  // R-94 part 2b (3491): the fix beside the reasons
      '<div class="bd-card-act">' + (!many && !(b.url || b.file.driveId) ? noFile : '') +
        (b.slideshow ? '' : '<label class="check" title="On the board"><input type="checkbox" data-change="bdOnBoard" data-keys="' + keys(b) + '" data-fid="bd-' + esc(b.key) + '-on"' + (b.onBoard ? ' checked' : '') + dis + '>Loaded</label>') +  // Q-070: nothing of a slideshow is loaded on Daktronics
        '<button class="btn sm icon-only" data-act="bdBtnMore" data-event="' + esc(ev.key) + '"' + (o && o.system ? ' data-system="' + esc(o.system) + '"' : '') + ' data-key="' + esc(b.key) + '" data-fid="bd-' + esc(b.key) + '-more"' + (!many && !ro && (b.url || b.file.driveId) && C.slideDeckLike(b.file) ? ' data-deck="1"' : '') + ' aria-haspopup="true" aria-label="More for ' + esc(b.label) + '" title="Rename, add pictures, open, remove">…</button></div></div>';
  },
  /** The Board part on an event's details (any event, 1877). */
  panel(ev, o) {
    const M = App.M, w = C.boardWork(M, ev), ro = App.readOnly(), dis = ro ? ' disabled' : '', what = ev.boardOnly ? 'event' : ev.independent ? 'game' : 'event';
    const season = w.season.length && !(o && o.sport) ? '<div class="muted bd-season">Also on this board all year: ' + w.season.map(b => '<b>' + esc(b.label) + '</b>' + (M.boardByKey[b.board] && M.boardByKey[b.board].key !== ev.boardKey ? ' (' + esc(M.boardByKey[b.board].name) + ')' : '') + (ENG.tag(ev.key, b, true) ? ' ' + ENG.tag(ev.key, b, true) : '')).join(' · ') +
      ' (loaded once a school year: the sport’s set in Library › Board)</div>' : '';  // R-158 part 1: one quiet line under the cards
    // Q-073 (last part): media a group rule puts on this game (dropped on its sport, school or boys or girls bubble in Library › By event),
    // one quiet line like the season's: its name, its group, the playback systems it plays on. It is changed in By event, not here.
    const rules = C.boardRuleMedia(M, ev);
    const ruled = rules.length ? '<div class="muted bd-rules" data-bd-rules>Also on this ' + what + ' from a group: ' + rules.map(r => '<b' + MEDIAGO.attr(r.id) + '>' + esc(r.label) + '</b> (every ' + esc(r.group) + ' game · ' +
      (r.on.length ? esc(r.on.join(', ')) : 'on no playback system') + ')').join(' · ') + '. Change it in the Media Router.</div>' : '';
    if (!w.any) {
      return '<section class="panel" data-board="' + esc(ev.key) + '"><div class="panel-h"><span class="lbl">Board</span><span class="muted" style="font-size:13px">' + (rules.length ? 'No media of its own' : 'Nothing to load on a scoreboard for this ' + what) + '</span><span class="grow"></span>' +
        (ro ? '' : '<button class="btn sm" data-act="bdAdd" data-event="' + esc(ev.key) + '" data-fid="bd-add" title="Pick the playback system and add the graphics or videos it plays, for a senior night or a group whose media plays there">' + icon('plus', 'ico-sm') + 'Add board work…</button>') +
        '</div>' + (season || ruled || BUSUAL.line(ev) ? '<div class="panel-b">' + BUSUAL.line(ev) + ruled + season + '</div>' : '') + '</section>';  // R-109 part 3 (3054): Last year: … · Add it…
    }
    // R-158 part 1 (decisions 3072–3080): the Board section. Its head says where it stands ("Load by Tue Jan 5 · 2 of 3 loaded"; the To-do
    // sentence is its tooltip) with Mark all loaded and Add a button…; each button is a card with its name big, what it is, its pictures in play
    // order, one Loaded tick, "Updated <date> · reload it" when a file came after it was loaded, and a … menu. On an event's page (o.page) there
    // is no Add a button…: the Library does adding, removing and reordering.
    o = o || {};
    const st = C.libraryStatus(M, ev, 'board'), by = C.boardLoadBy(M, ev), who = C.boardWho(M, ev), today = M.now.slice(0, 10), all = w.dak;  // Q-070: a slideshow is nothing to load
    const left = ev.cancelled || (C.isDate(ev.date) && ev.date < today) ? '' : !all ? (by && !w.buttons.length ? 'Load by ' + C.fmtDate(by) : '') : (by && !w.loaded ? 'Load by ' + C.fmtDate(by) + ' · ' : '') + (w.loaded ? all : all - w.left) + ' of ' + all + ' loaded';
    const head = '<div class="panel-h bd-head"><span class="lbl">Board</span>' +
      '<span class="bd-which">' + BOARD.boardPick(ev.boardKey, 'class="sel sm" data-change="bdBoard" data-event="' + esc(ev.key) + '" data-fid="bd-board" aria-label="Board"' + dis) + '</span>' +
      (left ? '<span class="bd-left" data-bd-left title="' + esc(by && !w.loaded ? 'The To-do asks you on ' + C.fmtDate(by) + ' (Settings › General › Your to-do)' : '') + '">' + esc(left) + '</span>' : '') +
      (st.level === 'warn' || st.level === 'late' ? tag(st.text, BOARD.tagCls(st.level)) : '') + (w.fix ? '<span data-bd-fix>' + tag(w.fix === 1 ? 'To fix: ' + w.buttons.find(b => b.check.fix).label : plural(w.fix, 'button') + ' to fix', 'warn') + '</span>' : '') + '<span class="grow"></span>' +  // R-94 part 1 (3490)
      (ro || !all || (w.loaded && !w.buttons.some(b => b.updated)) || !C.boardMarkAll(M, ev).length ? '' : '<button class="btn sm" data-act="bdMarkAll" data-event="' + esc(ev.key) + '" data-fid="bd-markall" title="Ticks its media Loaded (one Undo). Media you put only on a Switcher or Replay is left for you to tick.">' + icon('check', 'ico-sm') + 'Mark all loaded</button>') +
      (ro || !w.board || w.board.kind !== 'Board' || !w.buttons.some(b => !b.slideshow && b.files.some(f => f.driveId || f.row['Drive ID'])) ? '' : '<button class="btn sm" data-act="bdZip" data-event="' + esc(ev.key) + '" data-fid="bd-zip" title="One zip of all its media’s files, named in play order, for loading on the Daktronics computer">' + icon('down', 'ico-sm') + 'Download for the board</button>') +  // R-94 part 2a (3493)
      (ro || !w.loaded || !w.board || (w.buttons.length && !all) ? '' : '<button class="btn sm" data-act="bmOpen" data-event="' + esc(ev.key) + '" data-fid="bd-mail" title="A reminder to whoever plays the media: the media in order and the playback system’s how-to video">' + icon('mail', 'ico-sm') + BOARD.mailWord(w.board) + '</button>') +  // R-96 (5-second test: the pusher's name, not a second plain Email)
      (ro || o.page ? '' : '<button class="btn sm" data-act="bdAddBtn" data-event="' + esc(ev.key) + '" data-fid="bd-attach">' + icon('plus', 'ico-sm') + 'Add media…</button>') +
      (ro ? '' : '<input type="file" hidden multiple data-change="bdFiles" data-fid="bd-file" accept="image/*,.heic,.heif,.mp4,.mov,.ppt,.pptx,.pdf">') +  // Add pictures… uses it on the event page too
      (ro || o.page || w.buttons.length || ev.boardOnly ? '' : '<button class="btn sm icon-only" data-act="bdSecMore" data-event="' + esc(ev.key) + '" data-fid="bd-sec-more" aria-haspopup="true" aria-label="More for the board work" title="No board work after all">…</button>') + '</div>';
    // R-158 part 1, 5-second test (3153): on the event page the blue Open the Board in the Library above says where; no second link here.
    const pageNote = '';
    return '<section class="panel bd-sec" data-board="' + esc(ev.key) + '">' + head +
      '<div class="panel-b stack" style="gap:8px">' + (w.buttons.length ? '' : BUSUAL.line(ev)) +  // R-109 part 3 (3054)
      (w.buttons.length ? '<div class="stack bd-btns" style="gap:8px">' + w.buttons.map(b => BOARD.card(ev, w, b)).join('') + '</div>' : '<div class="muted">No media yet. ' + (o.page ? 'Add it in the Library.' : C.boardStillsOnly(M, ev) ? 'Add media… for each still or video to load: one file each.' : 'Add media… for each graphic or video to load. Pick several pictures at once for a slideshow: they play as one.') + '</div>') +
      pageNote + ruled + season +
      '<div class="muted bd-contact"><b>Contact for this ' + what + '’s graphics:</b> ' + (who.length ? esc(who.map(c => c.name).join(', ')) : 'nobody yet: add who sends you the graphics under Contacts on this ' + what + ' (People › Contacts)') + '</div>' +
      '</div></section>';
  },
  /** The details of an event with nothing but board work (a Board only type), on the Board view. */
  detail(ev) { return BOARD.facts(ev) + CT.panel(ev) + BOARD.panel(ev) + FILES.panel(ev); },
  /** Its name, type, date, venue, times, roll-over and notes, on the Board view and in the Media Router (Q-172 step 4). */
  facts(ev) {
    const M = App.M, r = ev.row, ro = App.readOnly(), types = Object.keys(M.types).filter(t => M.types[t].board).concat(M.types[ev.type] && M.types[ev.type].board ? [] : [ev.type]);
    const f = (label, k, type) => '<label class="field">' + label + '<input class="inp" type="' + type + '" value="' + esc(r[k] || '') + '" data-change="evField" data-event="' + esc(ev.key) + '" data-k="' + esc(k) + '" data-fid="bd-ev-' + esc(k) + '"' + (/^(date|time)$/.test(type) ? ' data-hold="1"' : '') + (ro ? ' disabled' : '') + '></label>';
    const chk = (label, k, inverse) => '<label class="check"><input type="checkbox" data-change="evCheck" data-event="' + esc(ev.key) + '" data-k="' + esc(k) + '"' + (inverse ? ' data-inverse="1"' : '') + ((inverse ? !C.bool(r[k]) : C.bool(r[k])) ? ' checked' : '') + (ro ? ' disabled' : '') + '>' + label + '</label>';
    const main = '<section class="panel bd-detail" data-bd-detail="' + esc(ev.key) + '"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + esc(ev.name) + '</span>' + tag('Unstaffed', 'outline') + (ev.cancelled ? tag('Cancelled', 'bad') : '') + (ev.tentative ? tag('Date not confirmed', 'dashed') : '') + '<span class="grow"></span>' +
      (ro ? '' : '<button class="btn sm" data-act="evDup" data-event="' + esc(ev.key) + '">' + icon('copy', 'ico-sm') + 'Duplicate…</button>' + (C.deleteBlockers(M, ev.key).length ? '' : '<button class="btn sm danger" data-act="evDelete" data-event="' + esc(ev.key) + '">' + icon('trash', 'ico-sm') + 'Delete</button>')) + '</div>' +
      '<div class="panel-b stack"><div class="muted" style="font-size:13px">Nothing but board work: no crew, never on Schedule, the post, BoxCast or field trips.</div>' +
      '<div class="grid-2">' + f('Event name', 'Event Name', 'text') +
        '<label class="field">Type<select class="sel" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Event Type" data-fid="bd-ev-type"' + (ro ? ' disabled' : '') + '>' + types.map(t => opt(t, t, ev.type)).join('') + '</select></label>' +
        f('Date', 'Event Date', 'date') + '<label class="field">Venue<select class="sel" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Venue" data-fid="bd-ev-venue"' + (ro ? ' disabled' : '') + '>' + opt('', 'Choose a venue', r.Venue) + Views.events.venues(r.Venue).map(x => opt(x, x, r.Venue)).join('') + (ro ? '' : opt('__new', 'New venue…', '')) + '</select></label>' +
        f('Starts', 'Event Start', 'time') + f('Ends', 'Event End', 'time') + '</div>' +
      '<div class="row">' + chk('Date confirmed', 'Tentative', true) + chk('Cancelled', 'Cancelled') + '</div>' +
      '<label class="field" style="max-width:320px">Rolls over next year<select class="sel" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Rolls Over" data-fid="bd-ev-roll" title="The year-end rollover copies it, with its playback system, media names (no files) and notes"' + (ro ? ' disabled' : '') + '>' +
        opt('', 'Same as ' + ev.type + ' (' + C.typeRollWord(M, ev.type) + ')', C.rollMarkOf(r['Rolls Over'])) + C.ROLL_CHOICES.map(v => opt(v, C.rollMarkLabel(v), C.rollMarkOf(r['Rolls Over']))).join('') + '</select></label>' +  // 2.75.0 (R-95, 1983)
      '<label class="field">Notes<textarea class="inp" data-change="evField" data-event="' + esc(ev.key) + '" data-k="Notes" data-fid="bd-ev-notes" style="min-height:56px"' + (ro ? ' disabled' : '') + '>' + esc(r.Notes) + '</textarea></label></div></section>';
    return main;
  },
  /** A crew event or a game with board work: what it is, and its Board part. */
  other(ev, o) {
    return '<section class="panel" data-bd-detail="' + esc(ev.key) + '"><div class="panel-h"><span style="font-size:20px;font-weight:700">' + esc(ev.name) + '</span>' + tag(BOARD.kindOf(ev), 'outline') + (ev.cancelled ? tag('Cancelled', 'bad') : '') + '<span class="grow"></span>' +
      '<button class="btn sm" data-act="openEvent" data-etab="board" data-event="' + esc(ev.key) + '" data-fid="bd-open">Open the ' + (ev.independent ? 'game' : 'event') + '</button></div>' +
      '<div class="panel-b"><div class="facts"><div><span class="k">When </span><b>' + esc(C.fmtDate(ev.date) + (C.isTime(ev.start) ? ', ' + C.fmtTime(ev.start) : '')) + '</b></div><div><span class="k">Where </span><b>' + esc(ev.venue || 'No venue') + '</b></div><div><span class="k">Type </span><b>' + esc(ev.type) + '</b></div></div></div></section>' +
      BOARD.panel(ev, o);
  }
};

/* ---------------- Board (1864); 2.103.0 (R-121 part 2, decision 2582): its own place in the side menu (was Events › Board) */
Views.board = {
  after() { BOARD.thumbs(); },  // R-158 part 1 (3077)
  /** The title row: Board, List or Grid, Find, and New board event (its blue button). */
  head(seg, find) {
    return '<div class="page-head"><h1 class="page-title">Board</h1>' + seg + '<span class="grow"></span>' + (find || '') +
      '<button class="btn primary" data-act="bdNew" data-fid="bd-new"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('plus') + 'New unstaffed event</button></div>';
  },
  /** R-180 part 1 (row 24t; decisions 3858–3860, 3863, 3866, 3867, 3870): Library › Board by sport (option B). The sports that play home games
   * in front of a scoreboard on the left (one status chip each), Other events (Board only events and the rest) under them (Q-021: every sport its
   * own row under its board's heading, finished seasons behind a tick); the picked sport on the right: its season's set (the recurring buttons, loaded once a school year), then its
   * games, each with only what it adds. Open on a game shows its own buttons, the set as one line. The rules are C.boardSports. */
  render() {
    const M = App.M, u = App.ui, B = C.boardSports(M);
    let open = M.eventByKey[u.boardKey] || null; const where = open ? C.boardSportOf(M, open, B) : '';
    if (open && !where) { open = null; u.boardKey = ''; }
    if (open) u.boardSport = where;  // a jump to a game (the To-do, the event page, Find) lands on its sport with the game opened
    const logoBoard = /^logos:/.test(u.boardSport || '') ? B.sports.map(x => x.board).find(bd => 'logos:' + bd.key === u.boardSport && C.boardLogos(M, bd.key).rows.length) || null : null;  // Q-042
    const machRows = (M.boards || []).filter(b => C.boardHasCourier(b) && b.active);  // Q-073 part 3: Daktronics Playback, NDI Playback Engine (a courier)  // Q-057: the Health check shows once a machine has a row
    let pick = u.boardSport === 'other' ? (B.other.length ? 'other' : '') : u.boardSport === 'health' ? (machRows.length ? 'health' : '') : logoBoard ? u.boardSport : Views.board.sportById(B, u.boardSport) ? u.boardSport : '';
    if (!pick) { pick = (B.sports.find(s => /^(warn|late)$/.test(s.status.level)) || B.sports[0] || {}).id || (B.other.length ? 'other' : ''); u.boardSport = pick; }
    const waits = [B.toLoad ? plural(B.toLoad, 'sport') : '', B.otherWait ? plural(B.otherWait, 'event') : ''].filter(Boolean);
    let lead = '<p class="bd-lead" data-bd-lead style="margin:0 0 12px"><b>What goes on the scoreboards, sport by sport.</b> ' + (waits.length ? waits.join(' and ') + ' to load. ' : 'Nothing left to load. ') +
      'Load a sport’s set once for its season; a game only needs its own extras.</p>';
    const mode = u.boardGrid ? 'grid' : 'list';
    const seg = '<div class="seg" role="group" aria-label="Board view">' + [['list', 'By sport'], ['grid', 'Grid']].map(([k, l]) => '<button class="' + (mode === k ? 'on' : '') + '" data-act="bdMode" data-v="' + esc(k) + '" aria-pressed="' + (mode === k) + '">' + l + '</button>').join('') + '</div>';
    const head = Views.board.head(seg, FIND.box('board', mode === 'grid' ? 'a game or event' : 'a sport or game'));
    lead += HYPE.lead();  // Q-022: new videos in the Hype Videos folder
    if (mode === 'grid') return head + lead + Views.board.grid(B) + '<div style="margin-top:8px">' + Views.board.side() + '</div>';
    // Q-021 (his chat, Dec 1): every sport its own row, under its board's heading; two lines (the sport and its chip, then when it plays next);
    // a finished season only on the tick below the list (or when it is the one picked, so the picked row always shows).
    const item = (id, name, chip, sub, find, cls) => '<div class="ev-wrap" data-find-row="1" data-find-text="' + esc(find) + '"><button class="ev-item bd-item' + (cls ? ' ' + cls : '') + (id === pick ? ' on' : '') + '" data-act="bdSport" data-sport="' + esc(id) + '"' + (id === pick ? ' aria-current="true"' : '') + '>' +
      '<span class="bd-item-main"><span class="tl-name">' + esc(name) + '</span><span class="muted bd-sub">' + esc(sub) + '</span></span><span class="tl-chips" data-bd-chips>' + chip + '</span></button></div>';
    const range = s => s.from ? C.fmtDate(s.from, { weekday: false }) + (s.to && s.to !== s.from ? ' – ' + C.fmtDate(s.to, { weekday: false }) : '') : '';
    const sportItem = s => item(s.id, s.sport, tag(s.status.text.replace(/ · season starts .*$/, ''), BOARD.tagCls(s.status.level)),  // the second line says when it starts
      s.coming.length ? [s.next ? 'next ' + C.fmtDate(s.next) : '', s.coming.length + ' to come'].filter(Boolean).join(' · ') : [range(s), plural(s.games.filter(e => !e.cancelled).length, 'home game')].filter(Boolean).join(' · '),
      s.sport + ' ' + s.board.name + ' ' + s.games.map(e => e.name + ' ' + C.fmtDate(e.date)).join(' '), s.coming.length ? '' : 'bd-done');
    // Q-042: each board's Logos part is its first row (logos aren't buttons: Allsport shows them from the code)
    const logoItem = bd => { const L = C.boardLogos(M, bd.key); if (!L.rows.length) return '';
      return item('logos:' + bd.key, 'Logos', tag(L.left ? L.left + ' not in the folder' : L.coming ? 'All in the folder' : 'Season over', L.left ? 'warn' : L.coming ? 'ok' : 'outline'),
        plural(L.rows.length, 'opponent') + ' · ' + C.boardLogoWhere(L), 'Logos ' + bd.name + ' ' + L.rows.map(r => r.name + ' ' + r.code).join(' '), 'bd-logos-item'); };
    const group = (key, title, list, bd) => '<div class="bd-group" data-bd-group="' + esc(key) + '"><div class="lbl bd-group-h">' + esc(title) + '</div>' + (bd ? logoItem(bd) : '') + list.map(sportItem).join('') + '</div>';
    const boardsIn = []; B.sports.forEach(s => { if (boardsIn.indexOf(s.board) < 0) boardsIn.push(s.board); });
    const showDone = B.done.length && (!!u.boardShowDone || B.done.some(s => s.id === pick));
    // Q-057 (decision J): the machines' Health check, the first row (what each playback machine has, board by board)
    const healthItem = () => { if (!machRows.length) return ''; const L = Views.board.healthInUse(MACH.list()), H = C.courierHealthSum(L || []), bad = H.buttons + H.logos + H.colours;
      const words = [H.buttons ? plural(H.buttons, 'button') + ' missing a file' : '', H.logos ? plural(H.logos, 'logo') + ' not copied' : '', H.colours ? 'colours not copied' : ''].filter(Boolean);
      return '<div class="bd-group" data-bd-group="machines"' + (L ? '' : ' data-bd-health-reading') + '><div class="lbl bd-group-h">Machines</div>' + item('health', 'Health check', !L ? tag('Reading…', 'outline') :(!bad && !H.known ? tag('Nothing sent yet', 'outline') : tag(bad ? words[0] : 'All there', bad ? 'warn' : 'ok')),
        plural(machRows.length, 'playback machine') + (words.length > 1 ? ' · ' + words.slice(1).join(' · ') : ''), 'Health check machines ' + machRows.map(b => b.name).join(' '), 'bd-health-item') + '</div>'; };
    const items = healthItem() + boardsIn.map(bd => group(bd.key, bd.name, B.sports.filter(s => s.board === bd), bd)).join('') +
      (showDone ? group('done', 'Finished seasons', B.done) : '') +
      (B.other.length ? '<div class="bd-group" data-bd-group="other">' + item('other', 'Other events', tag(B.otherWait ? plural(B.otherWait, 'event') + ' to load' : 'Nothing to load', B.otherWait ? 'warn' : 'outline'),
        B.other.slice(0, 2).map(e => e.name).join(' · ') + (B.other.length > 2 ? ' and ' + (B.other.length - 2) + ' more' : ''), 'Other events ' + B.other.map(e => e.name + ' ' + C.fmtDate(e.date)).join(' ')) + '</div>' : '');
    const doneTick = B.done.length ? '<label class="check bd-done-tick"><input type="checkbox" data-change="bdShowDone" data-fid="bd-done"' + (showDone ? ' checked' : '') + '>Show finished seasons (' + B.done.length + ')</label>' : '';
    const s = Views.board.sportById(B, pick);
    let right;
    if (open && s) right = Views.board.game(s, open);
    else if (s) right = Views.board.sport(s);
    else if (logoBoard) right = Views.board.logos(logoBoard);
    else if (pick === 'health') right = Views.board.health(machRows);
    else if (pick === 'other') right = Views.board.others(B, open);
    else right = '<div class="panel empty">No sport plays at a scoreboard yet. Add your boards in Settings › General › Playback Systems, or add an unstaffed event.</div>';
    return head + lead +
      '<div class="split"><section class="panel ev-panel bd-list" style="flex:1 1 360px;max-width:100%;overflow:hidden"><div class="ev-list" data-keep="bdlist" data-find-scope="board">' +
        (items || '<div class="empty">' + (B.done.length ? 'Every season is over. Show finished seasons brings them back.' : 'Nothing to load on a scoreboard yet. <b>New unstaffed event</b> is for one with nothing else (a group whose media plays on the playback system); a sport shows here once its games play at a board in Settings › General › Playback Systems.') + '</div>') + '</div>' + doneTick + Views.board.side() + '</section>' +
      '<div style="flex:999 1 620px;min-width:0;display:flex;flex-direction:column;gap:16px" data-bd-right>' + right + '</div></div>';
  },
  /** R-45 part 3 (3737): one status chip; buttons to fix join it in amber (it waits on you), never once played or cancelled. */
  chip(st, fix) { const f = fix && !/^(past|cancel)$/.test(st.level); return tag(st.text + (f ? ' · ' + fix + ' to fix' : ''), f && st.level !== 'late' ? 'warn' : BOARD.tagCls(st.level)); },
  /** The note under the list: your boards and recurring buttons, and where they're kept. */
  side() {
    const M = App.M, boards = (M.boards || []).filter(b => b.active), season = (M.boardButtons || []).filter(b => b.active);
    return '<div class="note" style="font-size:13px;margin:8px">' + (boards.length ? plural(boards.length, 'board') + (season.length ? ' · ' + plural(season.length, 'recurring media', 'recurring media') : '') + '. ' : '') +
      '<button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="playback" data-to="[data-bd-boards]">Boards: Settings › Playback Systems ›</button></div>';  // Q-077  // R-180 part 2 (3868): the sets are edited here, on each sport
  },
  /** A set button (a recurring button) as a card: its picture, its name big, what it is, the board check, one Loaded tick (this school year). */
  setCard(b) {
    const M = App.M, ro = App.readOnly(), on = b.loadedFor === M.year, has = !!(b.url || b.driveId), upd = C.boardSetUpdated(M, b);
    const kind = !has ? 'No file yet' : /\.(mp4|mov|m4v|avi|webm)$/i.test(b.name) ? 'Video' : C.slideDeckLike({ url: b.url, name: b.name }) ? 'Slide deck' : 'Picture';
    return '<div class="bd-card' + (on ? ' is-on' : '') + '" data-bd-set-btn="' + esc(b.key) + '">' + BOARD.thumb({ driveId: b.driveId, name: b.name }, b.label) +
      '<div class="bd-card-main"><div class="bd-name" title="The media’s name, as the playback system shows it">' + esc(b.label) + '</div>' +
        '<div class="muted bd-kind">' + esc(kind) + (b.name ? ' · <span class="bd-file" title="' + esc(b.name) + '">' + esc(b.name) + '</span>' : '') + (b.types.length ? '' : ' · <span data-bd-allsports title="No Event types: it plays at every sport’s games at this board, loaded once">all sports</span>') + '</div>' +
        (upd ? '<div class="bd-upd" data-bd-set-upd>' + tag('Updated ' + C.fmtDate(upd, { weekday: false }) + ' · reload it', 'warn') + '</div>' : '') +  // R-180 part 2 (3862)
        BOARD.checkHtml(C.boardSeasonCheck(M, b), 'b', b.driveId && !C.picInfo(b.row) ? [b.key] : []) + HYPE.steps(b) + HYPE.project(b) + '</div>' +  // Q-022: the loading checklist; Q-049: its project
      '<div class="bd-card-act">' + (has ? FILES.open({ key: b.key, kind: 'Board', name: b.name, url: b.url, driveId: b.driveId, demo: b.demo }) : '') +
        '<label class="check" title="On the board this school year"><input type="checkbox" data-change="bdSeasonLoaded" data-key="' + esc(b.key) + '" data-fid="bd-set-' + esc(b.key) + '-on"' + (on ? ' checked' : '') + (ro ? ' disabled' : '') + '>Loaded</label>' +
        (ro ? '' : '<button class="btn sm icon-only" data-act="bdSetMore" data-key="' + esc(b.key) + '" data-fid="bd-set-' + esc(b.key) + '-more" aria-haspopup="true" aria-label="More for ' + esc(b.label) + '" title="Rename, replace the file, season dates, school, remove">…</button>') + '</div></div>';  // R-180 part 2 (3868)
  },
  /** A sport on the screen by its id: a listed sport or a folded one (R-180 part 2: a folded sport opens, so Add to the set… is there). */
  sportById(B, id) { return B.all.find(s => s.id === id) || null; },
  /** Q-042 (row 2): under a sport's buttons, its opponents' logos as a part of their own (never pressed), opening the board's Logos part. */
  logoLine(s, ev) {
    const L = C.boardLogos(App.M, s.board.key);
    const rows = L.rows.filter(r => ev ? r.games.some(g => g.key === ev.key) : r.sports.indexOf(s.sport) >= 0 && r.next);
    if (!rows.length) return '';
    const words = ev ? rows.map(r => r.name + (r.code ? ' (' + r.code + ')' : '') + ': ' + (r.state === 'in' ? 'in ' + C.boardLogoWhere(L) : r.state === 'new' ? 'needs the new logo' : r.state === 'none' ? 'not in Library › Schools yet' : 'not in ' + C.boardLogoWhere(L) + ' yet')).join(' · ')
      : rows.filter(r => r.state === 'in').length + ' of ' + plural(rows.length, 'opponent') + ' in ' + C.boardLogoWhere(L);
    return '<div class="row bd-logo-line" data-bd-logo-line style="gap:8px;flex-wrap:wrap;align-items:center"><span class="lbl">Logos (Allsport shows them from the code)</span><span class="muted">' + esc(words) + '</span>' +
      '<button class="linkish" data-act="bdSport" data-sport="' + esc('logos:' + s.board.key) + '" data-fid="bd-logos-open">Open Logos ›</button></div>';
  },
  /** Q-042 (rows 1, 2, 9–11): a board's Logos part. This school year's opponents at the board, each with its code and colours and one tick "in
   * the logos folder" (per school per board per year, not per game). A new logo or code in Library › Schools reads "Needs the new logo". */
  logos(bd, o) {
    const M = App.M, ro = App.readOnly(), L = C.boardLogos(M, bd.key), where = C.boardLogoWhere(L), inner = !!(o && o.inner);
    const row = r => {
      const s = r.school, fid = 'bd-logo-' + bd.key + '-' + (s ? s.key : r.key), on = r.state === 'in';
      const games = r.next ? 'next ' + C.fmtDate(r.next.date) + (r.coming.length > 1 ? ' · ' + r.coming.length + ' to come' : '') : 'Played (' + plural(r.games.length, 'game') + ')';
      const said = r.state === 'in' ? 'Since ' + C.fmtDate(r.tick.at, { weekday: false }) + (r.tick.by === 'courier' ? ' (the Courier)' : ' (you)') : '';
      const tick = !s ? '<span class="muted">Not in Library › Schools yet</span>'
        : '<label class="check"><input type="checkbox" data-change="bdLogoTick" data-board="' + esc(bd.key) + '" data-key="' + esc(s.key) + '" data-fid="' + esc(fid) + '"' + (on ? ' checked' : '') + (ro ? ' disabled' : '') + ' aria-label="' + esc(r.name + '’s logo is in ' + where + ' on the ' + bd.name) + '">In the folder</label>' +
          (r.state === 'new' ? ' ' + tag('Needs the new logo', 'warn') : said ? '<div class="muted bd-logo-since">' + esc(said) + '</div>' : '');
      return '<tr data-bd-logo="' + esc(s ? s.key : r.key) + '"' + (r.next ? '' : ' class="muted"') + '><td>' + (s ? LOGO.img(s, 'logo-sm') : '') + '</td>' +
        '<td><b>' + esc(r.name) + '</b><div class="muted">' + esc(r.sports.join(', ')) + '</div></td>' +
        '<td class="bd-logo-code">' + (r.code ? '<b>' + esc(r.code) + '</b>' : s ? tag('No code yet', 'warn') : '') + '</td>' +
        '<td>' + (s ? SCH.swatches(s, true) : '') + '</td><td>' + esc(games) + '</td><td>' + tick + '</td></tr>';
    };
    const head = '<div class="panel-h bd-head"><span style="font-size:20px;font-weight:700">Logos</span><span class="muted">' + esc([bd.name, plural(L.rows.length, 'opponent') + ' this school year'].join(' · ')) + '</span><span class="grow"></span>' +
      // Q-043: Download for the board › Logos: one zip of the logos named by their codes (Logos/ROW.png), for the board's logos folder
      (ro || !L.rows.length ? '' : '<button class="btn sm" data-act="bdLogoZip" data-board="' + esc(bd.key) + '" data-fid="bd-logos-zip" title="One zip of this school year’s logos, named by their Shorthand codes (ROW.png), to copy into ' + esc(where) + '">' + icon('down', 'ico-sm') + 'Download for the board</button>') + '</div>';
    const lead = '<p class="bd-logos-lead" data-bd-logos-lead style="margin:0"><b>Logos (Allsport shows them from the code).</b> ' +
      (L.left ? plural(L.left, 'logo') + ' to put in ' + esc(where) + '. ' : L.coming ? 'Every logo is in ' + esc(where) + '. ' : '') +
      'Nobody presses these: tick a school once its logo is in the folder under its code. One tick covers every game here this school year.</p>';
    const folder = L.folder ? '' : '<div class="note" data-bd-logos-folder style="font-size:13px">Give this board’s logos folder its real name (Media › RTD, say): <button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="playback" data-to="[data-fid=&quot;bd-set-' + esc(bd.key) + '-logos&quot;]">Settings › General › Playback Systems › Logos folder ›</button></div>';
    const tbl = '<div class="scroll-x"><table class="tbl bd-logo-tbl"><thead><tr><th aria-label="Logo"></th><th>School</th><th>Code</th><th>Colours</th><th>Games here</th><th>' + esc(L.folder || 'Logos folder') + '</th></tr></thead><tbody>' +
      L.rows.map(row).join('') + '</tbody></table></div>';
    if (inner) {  // Q-172 step 1: inside the Media Router's system panel, a part of it (no panel in a panel)
      const zip = ro || !L.rows.length ? '' : '<button class="btn sm" data-act="bdLogoZip" data-board="' + esc(bd.key) + '" data-fid="pbs-logos-zip-' + esc(bd.key) + '" title="One zip of this school year’s logos, named by their Shorthand codes (ROW.png), to copy into ' + esc(where) + '">' + icon('down', 'ico-sm') + 'Download for the board</button>';
      return '<div class="stack pbs-part" style="gap:8px" data-pbs-logos="' + esc(bd.key) + '"><div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap"><h3 class="byev-h3">Logos</h3><span class="muted ds-2">' + esc([bd.name, plural(L.rows.length, 'opponent') + ' this school year'].join(' · ')) + '</span><span class="grow"></span>' + zip + '</div>' +
        lead + folder + tbl + '</div>';
    }
    return '<section class="panel bd-logos" data-bd-logos="' + esc(bd.key) + '">' + head + '<div class="panel-b stack" style="gap:8px">' + lead + folder + tbl + '</div></section>';
  },
  /** Q-096 review 6: Today › Needs you's line for this machine (Core.engineServesNothingRows), its words, or ''. Health check shows it first,
   * table or not (a stale tick on a scoreboard with In use unticked leaves a table and still sends the Engine nothing). */
  healthToday(m, L) {
    const all = (L || [m]).map(x => Object.assign({}, x, { name: MACH.name(x) }));
    const r = C.engineServesNothingRows(App.M, all, App.now()).concat(C.dakServesNothingRows(App.M, all, App.now()))  // Q-107: a Daktronics that serves no scoreboard too
      .filter(x => x.machine === m.id || (x.blocked || []).includes(m.id))[0];
    // Q-107 review: the sub is its own sentence (capital first), so the title ends one: "X gets no files. Its courier…"
    return r ? r.title + (/[.?!]$/.test(r.title) ? ' ' : '. ') + r.sub : '';
  },
  /** Q-096 review 6: the machines with their Health check cut to the scoreboards in use (Core.boardScoreboardsInUse, the server's feedHealth_ rule). */
  healthInUse(L) {
    if (!L) return L;
    const use = C.boardScoreboardsInUse(App.M).map(x => x.key);
    return L.map(m => m.health ? Object.assign({}, m, { health: m.health.filter(h => use.indexOf(h.board) >= 0) }) : m);
  },
  /** Q-096: Health check's line for a machine whose row serves no scoreboard, by the rule Today › Needs you uses (Core.engineServesNothingRows):
   * an Engine is sent games with nothing ticked unless that line says otherwise (its own, or under catalog version 1 what any Engine row serves); a Daktronics copies only for the scoreboards it serves. */
  healthNone(b, m, L) {
    // Q-096 review 4: Today's line first, whatever the row's Kind (an Engine heard on a Daktronics row gets "Set the Kind of…" here too)
    const r = Views.board.healthToday(m, L);
    if (r) return r;
    if (C.boardKindOf(b.kind) === 'NDI Playback Engine') {  // Q-096 review: by the row's Kind, heard from or not
      return m.engine ? 'It serves no scoreboard: the Engine is still sent games, so there is nothing here to check.'
        : 'The Engine on it hasn’t been heard from yet. Start the Engine on it so it reports to the app; then this says what it gets.';
    }
    return MACH.servesShown() ? 'It serves no scoreboard yet: tick the ones it copies for in Settings › General › Playback Systems › Serves.'
      : 'It copies only for a scoreboard, and none is in use: add a row of Kind Board in Settings › General › Playback Systems.';
  },
  /** Q-057 (decision J): Library › Board › Health check. Per playback machine: when it was last heard, then per scoreboard it serves its logos
   * n of n (home teams too), its colours where the machine takes them, and the Daktronics buttons whose file is missing, by their names (a key
   * the app doesn't know is "made on the machine"). The numbers are the server's (Core.courierHealth); Check now reads the reports first. */
  health(rows) {
    const M = App.M, L = Views.board.healthInUse(MACH.list()), t = App.tmp.machines || {}, busy = !!App.tmp.healthChecking, H = C.courierHealthSum(L || []);
    const head = '<div class="panel-h bd-head"><span style="font-size:20px;font-weight:700">Health check</span><span class="muted">' + esc(plural(rows.length, 'playback machine')) + '</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="bdHealthCheck" data-fid="bd-health-check"' + (busy ? ' disabled' : '') + ' title="Reads what the machines sent just now (the app reads them every 10 minutes by itself)">' + icon('refresh', 'ico-sm') + (busy ? 'Checking…' : 'Check now') + '</button></div>';
    const left = [H.buttons ? plural(H.buttons, 'button') + ' missing a file' : '', H.logos ? plural(H.logos, 'logo') + ' not copied yet' : '', H.colours ? plural(H.colours, 'colours file') + ' not copied yet' : ''].filter(Boolean);
    const lead = '<p class="bd-health-lead" data-bd-health-lead style="margin:0"><b>What each machine has, board by board.</b> ' + (!L ? 'Asking the machines…' : left.length ? esc(left.join(', ')) + '. ' : H.known ? 'Everything is there. ' : 'No machine has sent anything yet. ') +
      'The machines send this on their own; Check now reads it right away.</p>';
    const err = Views.board.healthErr(t);
    return '<section class="panel bd-health" data-bd-health="1">' + head + '<div class="panel-b stack" style="gap:16px">' + lead + err + rows.map(b => Views.board.healthMachine(b, L)).join('') + '</div></section>';
  },
  /** Q-172 step 1: one machine's part of the Health check (last heard, then a row per scoreboard it serves), drawn by Library › Board's
   * Health check and by the Media Router's system panel (o.bare: no name, the panel already says it). L: the machines, Health check's cut. */
  healthMachine(b, L, o) {
    const M = App.M;
    const bname = k => { const b = M.boardByKey[k]; return b ? b.name : k; };
    const cell = (cls, html) => '<td class="' + cls + '">' + html + '</td>';
    const boardRow = h => {
      const logos = !h.logos ? '<span class="muted">No list sent yet</span>' : !h.logos.of ? '<span class="muted">None this school year</span>'
        : tag(h.logos.have + ' of ' + h.logos.of, h.logos.have < h.logos.of ? 'warn' : 'ok');
      const colours = h.colours ? tag(h.colours.got ? 'Copied' : 'Not copied yet', h.colours.got ? 'ok' : 'warn') : '<span class="muted" title="This machine doesn’t take school colours (only the stadium Daktronics PC and the Engine do)">—</span>';
      const k = h.check, n = C.buttonCheckNames(M, h.board, k);
      const btns = !k ? '<span class="muted">Not checked yet</span>'
        : (!k.missing && !k.unchecked ? tag('All ' + plural(k.buttons, 'button') + ' there', 'ok')
          : (k.missing ? tag(plural(k.missing, 'button') + ' missing a file', 'warn') : '') +
            (n.names.length ? '<div data-bd-health-names>' + esc(n.names.join(', ')) + '</div>' : '') +
            (n.made ? '<div class="muted" data-bd-health-made>' + esc(plural(n.made, 'button') + ' made on the machine') + '</div>' : '') +
            (k.unchecked ? '<div class="muted" data-bd-health-unchecked>' + esc(plural(k.unchecked, 'button') + ' couldn’t be checked (its folder can’t be read)') + '</div>' : '')) +
          '<div class="muted ds-2">Checked ' + esc(MACH.when(k.at)) + '</div>';
      return '<tr data-bd-health-board="' + esc(h.board) + '">' + cell('', '<b>' + esc(bname(h.board)) + '</b>') + cell('', logos) + cell('', colours) + cell('', btns) + '</tr>';
    };
    const m = (L || []).find(x => x.board === b.key) || null, fid = 'bd-health-' + b.key;
    let body;
    if (!L) body = '<p class="muted" style="margin:0">Reading…</p>';
    else if (!m) body = '<p class="muted" style="margin:0">Not paired yet. <button class="linkish" data-act="go" data-tab="hm-settings" data-ui-hm-set="playback" data-to="[data-fid=&quot;bd-set-' + esc(b.key) + '-pair&quot;]" data-fid="' + esc(fid) + '-pair">Pair it in Settings › General › Playback Systems ›</button></p>';
    else if (!m.health) body = '<p class="muted" style="margin:0">Not checked yet.</p>';  // bug-check: an answer from before 2.223.0
    else if (!m.health.length) body = '<p class="muted" style="margin:0" data-bd-health-none>' + esc(Views.board.healthNone(b, m, L)) + '</p>';
    else body = (today => today ? '<p class="muted" style="margin:0" data-bd-health-none>' + esc(today) + '</p>' : '')(Views.board.healthToday(m, L)) +  // Q-096 review 6: Today's line first, table or not
      '<div class="scroll-x"><table class="tbl bd-health-tbl"><thead><tr><th>Scoreboard</th><th>Logos</th><th>Colours</th><th>Daktronics buttons</th></tr></thead><tbody>' + m.health.map(boardRow).join('') + '</tbody></table></div>';
    const silent = m && C.machineSilentRows([m], App.now()).length, heard = !m ? '' : m.heard ? 'Last heard ' + MACH.when(m.heard) : 'Not heard from yet';
    return '<div class="stack bd-health-machine" style="gap:8px" data-bd-health-machine="' + esc(b.key) + '"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap">' + (o && o.bare ? '' : '<span style="font-weight:600">' + esc(b.name) + '</span>') +
      (heard ? '<span class="' + (silent ? 'tag bad' : 'muted') + '" data-bd-health-heard>' + esc(heard) + '</span>' : '') + '</div>' + body + '</div>';
  },
  /** The red note when the machines (or their reports) couldn't be read just now, or ''. t: App.tmp.machines. */
  healthErr(t) {
    t = t || {};
    return t.error ? '<div class="note bad" data-bd-health-err>' + icon('warn') + ' Couldn’t read the machines: ' + esc(t.error) + '. Press Check now to try again.</div>'
      : t.readError ? '<div class="note bad" data-bd-health-err>' + icon('warn') + ' Couldn’t read the machines’ reports just now: ' + esc(t.readError) + '. This is what they sent before; press Check now to try again.</div>' : '';
  },
  /** The picked sport: its set on top, its games below (3858, 3860, 3863). */
  sport(s) {
    const M = App.M, u = App.ui, ro = App.readOnly(), today = M.now.slice(0, 10), past = !!u.boardShowPast;
    const range = s.from ? C.fmtDate(s.from, { weekday: false }) + (s.to && s.to !== s.from ? ' – ' + C.fmtDate(s.to, { weekday: false }) : '') : '';
    const set = '<section class="panel bd-sport" data-bd-sport="' + esc(s.id) + '"><div class="panel-h bd-head"><span class="bd-sp-title" style="font-size:20px;font-weight:700">' + esc(s.sport) + '</span>' +
        '<span class="muted">' + esc([s.board.name, range, plural(s.games.filter(e => !e.cancelled).length, 'home game')].filter(Boolean).join(' · ')) + '</span><span class="grow"></span>' +
        // Q-014: Download for the board and Email the buttons… for the set, as on an event (the zip once a set button has a Drive file; the email once it's all loaded)
        (ro || !s.set.some(b => b.driveId) ? '' : '<button class="btn sm" data-act="bdZip" data-sport="' + esc(s.id) + '" data-fid="bd-set-zip" title="One zip of the set’s files, named in play order, for loading on the Daktronics computer">' + icon('down', 'ico-sm') + 'Download for the board</button>') +
        (ro || !s.set.length || s.left ? '' : '<button class="btn sm" data-act="bmOpen" data-sport="' + esc(s.id) + '" data-fid="bd-set-mail" title="A reminder to whoever plays the media: the set in order, the home games to come and the board’s how-to video">' + icon('mail', 'ico-sm') +
          BOARD.mailWord(s.board) + '</button>') +
        (ro || !s.left ? '' : '<button class="btn sm" data-act="bdSetLoaded" data-sport="' + esc(s.id) + '" data-fid="bd-set-markall" title="Ticks all the media in the set Loaded for this school year (one Undo)">' + icon('check', 'ico-sm') + 'Mark the set loaded</button>') +
        (ro ? '' : '<button class="btn sm" data-act="bdSetAdd" data-sport="' + esc(s.id) + '" data-fid="bd-set-add" title="A graphic or video loaded once and played at every ' + esc(s.sport) + ' home game at ' + esc(s.board.name) + '">' + icon('plus', 'ico-sm') + 'Add to the set…</button>' +
          '<input type="file" hidden data-change="bdSetFile" data-fid="bd-set-file" accept="image/*,.mp4,.mov,.ppt,.pptx,.pdf">') + '</div>' +  // R-180 part 2 (3868)
      '<div class="panel-b stack" style="gap:8px"><div class="row" style="gap:8px;flex-wrap:wrap"><span class="lbl" data-bd-buttons-h>Media (played by the operator)</span><span class="muted" data-bd-set-left>' +
        (s.set.length ? s.loaded + ' of ' + s.set.length + ' on the board · stays there all season' + (s.due && s.left ? ' · load by ' + C.fmtDate(s.due) : '') : 'Empty') + '</span></div>' +
        (s.set.length ? '<div class="stack bd-btns" style="gap:8px">' + s.set.map(b => Views.board.setCard(b)).join('') + '</div>'
          : '<div class="muted" data-bd-set-empty>No media in ' + esc(s.sport) + '’s set yet. Add to the set… puts a graphic or video here; it plays at every home game at ' + esc(s.board.name) + ', loaded once a season.</div>') +
        Views.board.logoLine(s) + '</div></section>';
    const rows = s.rows.filter(r => past || r.ev.cancelled || r.ev.date >= today), hidden = s.rows.length - rows.length;
    const own = r => r.own.length ? esc(r.own.map(b => b.label + (b.files.length > 1 ? ' (' + plural(b.files.length, 'picture') + ')' : '')).join(' · ')) : '<span class="muted">' + (r.work.any && !r.work.season.length ? 'No media yet' : 'none: the set plays') + '</span>';
    const games = '<section class="panel bd-games" data-bd-games><div class="panel-h"><span class="lbl">Games</span><span class="muted">Each game shows only what it adds to the set.</span><span class="grow"></span>' +
        (s.rows.some(r => !r.ev.cancelled && r.ev.date < today) ? '<label class="check"><input type="checkbox" data-change="bdPast" data-fid="bd-past"' + (past ? ' checked' : '') + '>Show past games</label>' : '') + '</div>' +
      '<div class="scroll-x"><table class="tbl bd-gtbl"><thead><tr><th>Date</th><th>Game</th><th>This game’s own media</th><th>Where it stands</th><th></th></tr></thead><tbody>' +
      (rows.map(r => '<tr data-bd-game="' + esc(r.ev.key) + '"' + (r.ev.date < today || r.ev.cancelled ? ' class="muted"' : '') + '><td>' + esc(C.fmtDate(r.ev.date)) + '</td><td><b>' + esc(r.ev.name) + '</b></td><td>' + own(r) + '</td>' +
        '<td data-bd-chips>' + Views.board.chip(r.status, r.work.fix) + '</td><td><button class="btn xs" data-act="bdOpen" data-event="' + esc(r.ev.key) + '" data-fid="bd-gm-' + esc(r.ev.key) + '-open">Open</button></td></tr>').join('') ||
        '<tr><td colspan="5" class="muted">' + (hidden ? 'Every game has been played. Show past games brings them back.' : 'No home games yet.') + '</td></tr>') + '</tbody></table></div></section>';
    return set + games;
  },
  /** A game opened under its sport (3863, 3864): the set as one line, then the game's own buttons (today's Board part). */
  game(s, ev) {
    const M = App.M, set = s.set.length ? '<div class="note bd-already" data-bd-already><b>Already on the board for the season:</b> ' + s.set.map(b => esc(b.label) + (b.loadedFor === M.year ? '' : ' <span class="muted">(not loaded yet)</span>')).join(' · ') + ' <span class="muted">— ' + esc(s.sport) + '’s set</span></div>' : '';
    // Q-042 (row 3): + Add the visitor's logo is gone (a logo is never a button); the opponent's logo shows as where it stands in the board's logos folder.
    // Logo buttons added before stay until he removes them (they are ordinary buttons now).
    const vis = Views.board.logoLine(s, ev);
    return '<div class="row bd-crumb" data-bd-crumb style="gap:8px;flex-wrap:wrap"><button class="linkish" data-act="bdSport" data-sport="' + esc(s.id) + '" data-fid="bd-back">‹ ' + esc(s.sport) + '</button><span class="muted">' + esc(C.fmtDate(ev.date) + ' · ' + ev.name) + '</span></div>' +
      set + vis + BOARD.other(ev, { sport: s.id });
  },
  /** Other events (3866): Board only events and any other event with board work, as a short table; the opened one below it. */
  others(B, open) {
    const M = App.M, today = M.now.slice(0, 10);
    let cur = open && B.other.indexOf(open) >= 0 ? open : null;
    if (!cur) { cur = B.other.find(e => !e.cancelled && e.date >= today) || B.other[B.other.length - 1] || null; App.ui.boardKey = cur ? cur.key : ''; }
    const rows = B.other.map(e => { const st = C.libraryStatus(M, e, 'board');
      return '<tr data-bd-other="' + esc(e.key) + '"' + (cur && e.key === cur.key ? ' class="on"' : e.date < today ? ' class="muted"' : '') + '><td>' + esc(C.fmtDate(e.date)) + '</td><td><b>' + esc(e.name) + '</b> <span class="muted">' + esc([BOARD.kindOf(e), (C.boardWork(M, e).board || {}).name].filter(Boolean).join(' · ')) + '</span></td><td data-bd-chips>' + Views.board.chip(st, C.boardWork(M, e).fix) + '</td>' +
        '<td><button class="btn xs" data-act="bdOpen" data-event="' + esc(e.key) + '" data-fid="bd-ot-' + esc(e.key) + '-open">Open</button></td></tr>'; }).join('');
    return '<section class="panel" data-bd-others><div class="panel-h"><span style="font-size:20px;font-weight:700">Other events</span><span class="muted">Unstaffed events, and events that aren’t a sport’s home game</span></div>' +
      '<div class="scroll-x"><table class="tbl"><thead><tr><th>Date</th><th>Event</th><th>Where it stands</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>' +
      (cur ? (cur.boardOnly ? BOARD.detail(cur) : BOARD.other(cur)) : '');
  },
  /** 2.68.0 (your note on 1894): the Board view as a grid, one row per game and event by date, like a spreadsheet: the board and Loaded change in
   * place; Open shows its details. R-180 (3867): every home game of a sport with something to load is a row too, with its Sport and the set. */
  grid(B) {
    const M = App.M, ro = App.readOnly(), dis = ro ? ' disabled' : '', today = M.now.slice(0, 10), rowOf = {}, sportOf = {};
    B.all.forEach(s => s.rows.forEach(r => { rowOf[r.ev.key] = r; sportOf[r.ev.key] = s; }));
    const list = B.other.concat(B.all.reduce((a, s) => a.concat(s.games), [])).sort((a, b) => (a.startDT || a.date).localeCompare(b.startDT || b.date) || a.key.localeCompare(b.key));
    const rows = list.map(e => {
      const w = C.boardWork(M, e), r = rowOf[e.key], s = sportOf[e.key], st = r ? r.status : C.boardStatus(M, e, w), by = C.boardLoadBy(M, e), who = C.boardWho(M, e).map(c => c.name).join(', '), done = w.buttons.filter(b => b.onBoard && !b.slideshow).length;  // Q-070: a slideshow is nothing to load
      const own = !!w.buttons.length || (w.any && !(s && s.set.length));
      return '<tr data-find-row="1" data-bd-row="' + esc(e.key) + '"' + (e.date < today ? ' class="muted"' : '') + '><td>' + esc(C.fmtDate(e.date)) + '</td><td class="bd-g-name"><b>' + esc(e.name) + '</b></td><td>' + esc(s ? s.sport : 'Other events') + '</td><td>' + esc(BOARD.kindOf(e)) + '</td>' +
        '<td>' + (s && !w.any ? esc(s.board.name) : BOARD.boardPick(e.boardKey, 'data-change="bdBoard" data-event="' + esc(e.key) + '" data-fid="bd-g-' + esc(e.key) + '-board" aria-label="' + esc(e.name) + ' board"' + dis)) + '</td>' +
        '<td>' + (w.dak ? done + ' of ' + w.dak + ' loaded' + (s && s.set.length ? ' + the set' : '') : w.buttons.length ? '<span class="muted">Nothing to load</span>' : s && s.set.length ? 'the set' : '<span class="muted">None yet</span>') + '</td>' +
        '<td>' + (own ? '<label class="cbx"><input type="checkbox" data-change="bdLoaded" data-event="' + esc(e.key) + '" data-fid="bd-g-' + esc(e.key) + '-loaded"' + (w.loaded ? ' checked' : '') + (w.loaded && !w.ticked ? ' disabled title="All its media is ticked Loaded"' : '') + dis + ' aria-label="' + esc(e.name) + ' loaded on the board"></label>' : '') + '</td>' +
        '<td>' + tag(st.text, BOARD.tagCls(st.level)) + '</td><td>' + esc(own && by && !w.loaded && e.date >= today ? C.fmtDate(by, { weekday: false }) : '') + '</td><td>' + esc(who) + '</td>' +
        '<td><button class="btn xs" data-act="bdOpen" data-event="' + esc(e.key) + '" data-fid="bd-g-' + esc(e.key) + '-open">Open</button></td></tr>';
    }).join('');
    return '<section class="panel"><div class="scroll-x" data-keep="bdgrid" data-find-scope="board"><table class="tbl bd-grid"><thead><tr><th>Date</th><th>Event</th><th>Sport</th><th>Kind</th><th>Board</th><th>Media</th><th title="Loaded on the board">Loaded</th><th>Where it stands</th><th title="The To-do asks this day">Load by</th><th title="Who sends you the graphics">Contact</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="11" class="muted">No board work yet.</td></tr>') + '</tbody></table></div></section>';
  }
};

/* ---------------- Settings › General › Playback Systems (1867, 1878; Q-077: was Places › Boards). `mid` goes between the list and the
 * recurring buttons (the Engine's setup). */
BOARD.setupPart = function (mid) {
  const M = App.M, ro = App.readOnly(), dis = ro ? ' disabled' : '', db = M.db, schools = db.Lists.map(l => l.Schools).filter(Boolean), boards = M.boards || [];
  const used = {}; (db.Events || []).forEach(e => { if (e.Board) used[e.Board] = 1; }); (M.boardButtons || []).forEach(b => { used[b.board] = 1; });
  // R-136 part 5 (decisions 3437–3450): Boards and Recurring buttons read as plain text; a click opens one box (CELL.box, app-base.js).
  // Picture size keeps its two boxes (it saves once both are filled, so the second box has to be there while you type the first).
  const cb = (box, label, fid, w) => CELL.box(box, { label, fid, w });
  const bin = (b, k, w) => cb('<input class="inp sm" style="width:' + w + 'px" value="' + esc(b.row[k] || '') + '" data-change="bdSet" data-key="' + esc(b.key) + '" data-k="' + esc(k) + '" aria-label="' + esc(b.name + ' ' + k) + '">', k + ', ' + b.name, 'bd-set-' + b.key + '-' + k, 0);  // the name shows whole (up to the cap)
  const bsel = (b, k, opts, blank) => cb('<select class="sel sm" data-change="bdSet" data-key="' + esc(b.key) + '" data-k="' + esc(k) + '" aria-label="' + esc(b.name + ' ' + k) + '">' + (blank !== undefined ? opt('', blank, b.row[k]) : '') + opts.map(o => opt(o, o, k === 'Kind' ? b.kind : b.row[k])).join('') + '</select>', k + ', ' + b.name, 'bd-set-' + b.key + '-' + k);
  const venues = (db.Venues || []).map(v => v.Venue).filter(Boolean).sort();
  const pushers = C.buttonMailContacts(M);  // R-96: who pushes its buttons (People › Contacts with an email) and its how-to video
  const who = b => cb('<select class="sel sm" style="min-width:140px" data-change="bdSet" data-key="' + esc(b.key) + '" data-k="Who Pushes It" aria-label="' + esc(b.name) + ' who pushes it">' + opt('', 'Nobody picked', b.who) +
    pushers.map(c => opt(c.key, c.name, b.who)).join('') + (b.who && !pushers.some(c => c.key === b.who) ? opt(b.who, 'No email on file', b.who) : '') + '</select>', 'Who pushes it, ' + b.name, 'bd-set-' + b.key + '-who');
  const vid = b => cb('<input class="inp sm" type="url" style="width:180px" value="' + esc(b.video) + '" placeholder="A link to your video" data-change="bdSet" data-key="' + esc(b.key) + '" data-k="How-to Video" aria-label="' + esc(b.name) + ' how-to video">', 'How-to video, ' + b.name, 'bd-set-' + b.key + '-video');
  // R-94 part 1 (3488): the board's picture size, width × height in pixels; blank = only the file checks. Playback machines aren't asked.
  const size = b => {
    if (b.kind !== 'Board') return '<span class="muted" title="A playback machine plays videos on another screen: no picture size">—</span>';
    const s = b.size || {}, box = (k, v, l) => '<input class="inp sm" type="number" min="16" max="20000" step="1" inputmode="numeric" style="width:68px" value="' + esc(v || '') + '" placeholder="' + (k === 'w' ? '1920' : '1080') + '" data-change="bdSize" data-key="' + esc(b.key) + '" data-dim="' + esc(k) + '" data-fid="bd-set-' + esc(b.key) + '-size-' + k + '" aria-label="' + esc(b.name + ' ' + l) + '"' + dis + '>';
    return '<span class="row bd-size" style="gap:4px;flex-wrap:nowrap;align-items:center">' + box('w', s.w, 'width in pixels') + '<span aria-hidden="true">×</span>' + box('h', s.h, 'height in pixels') + '</span>';
  };
  const sv = MACH.servesShown();  // Q-096: no scoreboard row, nothing to tick: no Serves column
  const boardTbl = (boards.length ? CELL.hint() : '') + '<div class="scroll-x" data-bd-boards><table class="tbl"><thead><tr><th>Board</th><th>Kind</th><th>Venue</th><th>School</th><th title="The board’s size in pixels, width × height (its manual or Daktronics says: 1920 × 1080, say). The app checks every graphic against it. Blank: only the file checks.">Picture size</th><th title="The media email goes to them (People › Contacts)">Who pushes it</th><th title="Your video on using this board: where the iPad is, charging it, pressing a Daktronics button">How-to video</th><th title="Where the board’s computer keeps the logos Allsport shows from each school’s code (Media › RTD, say). Blank: “the logos folder”.">Logos folder</th>' + (sv ? '<th title="A playback machine’s boards: its courier copies their files">Serves</th>' : '') + '<th title="A playback machine’s pairing: Pair… shows its code once; then when the app last heard from it and its free space">Machine</th><th>In use</th><th></th></tr></thead><tbody>' +
    (boards.length ? boards.map(b => '<tr data-bd-board="' + esc(b.key) + '"><td>' + bin(b, 'Name', 180) + '</td><td>' + bsel(b, 'Kind', C.BOARD_KINDS) + '</td><td>' + bsel(b, 'Venue', venues, 'Any venue') + '</td><td>' + bsel(b, 'School', schools, 'Both schools') + '</td><td>' + size(b) + '</td><td>' + who(b) + '</td><td>' + vid(b) + '</td>' +
      '<td>' + (b.kind !== 'Board' ? '<span class="muted" title="A playback machine shows no logos">—</span>' : cb('<input class="inp sm" style="width:140px" value="' + esc(C.boardLogoFolder(M, b.key)) + '" placeholder="the logos folder" maxlength="80" data-change="bdLogoFolder" data-key="' + esc(b.key) + '" aria-label="' + esc(b.name) + ' logos folder">', 'Logos folder, ' + b.name, 'bd-set-' + b.key + '-logos')) + '</td>' +  // Q-042 (row 10)
      (sv ? '<td>' + MACH.serves(b, dis) + '</td>' : '') + '<td>' + MACH.cell(b, ro) + '</td>' +  // Q-039 (Courier, decision D); Q-096: Serves only with a scoreboard row
      '<td><label class="cbx"><input type="checkbox" data-change="bdSetActive" data-key="' + esc(b.key) + '"' + (b.active ? ' checked' : '') + dis + ' aria-label="' + esc(b.name) + ' in use"></label></td>' +
      '<td>' + (ro ? '' : '<button class="icon-btn sm" data-act="bdDelBoard" data-key="' + esc(b.key) + '" aria-label="Remove ' + esc(b.name) + '"' + (used[b.key] ? ' disabled title="Events or recurring media use it: untick In use instead"' : '') + '>' + icon('minus', 'ico-sm') + '</button>') + '</td></tr>').join('')
      : '<tr><td colspan="' + (sv ? 12 : 11) + '" class="muted">No boards yet. Add the scoreboard you load graphics on (the stadium’s Daktronics board, say).</td></tr>') + '</tbody></table></div>' + MACH.loose(boards, ro) + MACH.courierKey(boards, ro);  // Q-095: Courier updates, his GitHub key
  // R-180 part 2 (3868): a sport's set is added to and changed on Library › Board; here only the buttons no sport's set holds (a Board only
  // event's, a board no sport plays at), so nothing becomes unreachable.
  const BS = C.boardSports(M), inSet = {}; BS.all.forEach(s => s.set.forEach(b => { inSet[b.key] = 1; }));
  const all = M.boardButtons || [], btns = all.filter(b => !inSet[b.key]), contacts = (M.contacts || []).filter(c => c.active && !c.sponsor);
  const SBK = { Label: 'Media', 'File It Plays': 'File it plays', 'Event Types': 'Event types', 'Season From': 'From', 'Season To': 'To' };
  const sin = (b, k, w, ph) => cb('<input class="inp sm" style="width:' + w + 'px" value="' + esc(b.row[k] || '') + '" placeholder="' + esc(ph || '') + '" data-change="bdSeason" data-key="' + esc(b.key) + '" data-k="' + esc(k) + '" aria-label="' + esc(b.label + ' ' + k) + '">', SBK[k] + ', ' + b.label, 'bd-sb-' + b.key + '-' + k, k === 'Season From' || k === 'Season To' ? 0 : undefined);  // 5-second test: MM-DD shows whole
  const seasonTbl = !btns.length ? '' : '<div class="lbl" style="margin-top:12px">Not in a sport’s set</div><p class="muted ds-2" style="margin:4px 0 8px">' + plural(btns.length, 'recurring media', 'recurring media') + ' that play at no sport’s home games on their playback system (an Unstaffed event’s, say). Change them here.</p>' + CELL.hint() + '<div class="scroll-x" data-bd-season><table class="tbl"><thead><tr><th>Media</th><th>Board</th><th>File</th><th title="The exact file name the Daktronics button plays on the board’s machine (Senior night.mp4). Blank: the app’s own name for it">File it plays</th><th title="Event types it plays at, “; ” between. Blank = every event at the board">Event types</th><th>School</th><th title="Month-day, like 08-15. Blank = the whole school year">From</th><th>To</th><th title="Who sends you the graphic (People › Contacts)">Contact</th><th title="Loaded on the board this school year">Loaded</th><th></th></tr></thead><tbody>' +
    (btns.length ? btns.map(b => '<tr data-bd-sb="' + esc(b.key) + '"><td>' + sin(b, 'Label', 150) + '</td><td>' + cb(BOARD.boardPick(b.board, 'data-change="bdSeason" data-key="' + esc(b.key) + '" data-k="Board Key" aria-label="' + esc(b.label) + ' board"'), 'Board, ' + b.label, 'bd-sb-' + b.key + '-Board Key') + '</td>' +
      '<td>' + (b.url || b.driveId ? FILES.open({ key: b.key, kind: 'Board', name: b.name, url: b.url, driveId: b.driveId, demo: b.demo }) : '<span class="muted">No file</span>') + BOARD.checkHtml(C.boardSeasonCheck(M, b), 'b', b.driveId && !C.picInfo(b.row) ? [b.key] : []) +  // R-94 part 1: checked like an event's button
        (BOARD.lookNo('season', b) ? '' : '<div class="bd-look">' + BOARD.lookBtn('season', b.key, '', 'bd-sb-' + b.key + '-look', 'btn xs') + '</div>') + '</td>' +  // R-94 part 3 (3497, 3498)
      '<td>' + sin(b, 'File It Plays', 150, 'Its file’s name') + '</td>' +  // Q-055 (decision M)
      '<td>' + sin(b, 'Event Types', 130, 'Every event') + (b.types.length ? '' : ' <span class="tag warn" title="Blank plays it at every event at its board. Pick the event types it plays at.">Every event</span>') + '</td><td>' + cb('<select class="sel sm" data-change="bdSeason" data-key="' + esc(b.key) + '" data-k="School" aria-label="' + esc(b.label) + ' school">' + opt('', 'Both', b.school) + schools.map(x => opt(x, x, b.school)).join('') + '</select>', 'School, ' + b.label, 'bd-sb-' + b.key + '-School') + '</td>' +
      '<td>' + sin(b, 'Season From', 64, 'MM-DD') + '</td><td>' + sin(b, 'Season To', 64, 'MM-DD') + '</td>' +
      '<td>' + cb('<select class="sel sm" data-change="bdSeason" data-key="' + esc(b.key) + '" data-k="Contact Key" aria-label="' + esc(b.label) + ' contact">' + opt('', 'Nobody picked', b.contact) + contacts.map(c => opt(c.key, c.name, b.contact)).join('') + '</select>', 'Contact, ' + b.label, 'bd-sb-' + b.key + '-Contact Key') + '</td>' +
      '<td><label class="cbx"><input type="checkbox" data-change="bdSeasonLoaded" data-key="' + esc(b.key) + '"' + (b.loadedFor === M.year ? ' checked' : '') + dis + ' aria-label="' + esc(b.label) + ' loaded this school year"></label></td>' +
      '<td>' + (ro ? '' : '<button class="icon-btn sm" data-act="bdDelSeason" data-key="' + esc(b.key) + '" aria-label="Remove ' + esc(b.label) + '">' + icon('minus', 'ico-sm') + '</button>') + '</td></tr>').join('')
      : '') + '</tbody></table></div>';
  // R-158 part 1 (decision 3080): the slide-deck setting lives here only (it was on every event's Board panel)
  const auto = '<label class="check" style="margin-top:8px" data-find="Convert a slide deck when attached" title="A slide deck you add becomes one picture per slide at once (Slides to pictures…), a slideshow the Engine plays. A slideshow never goes to Daktronics. Untick it to do that yourself."><input type="checkbox" data-change="settingBool" data-k="' + esc(C.BOARD_SLIDES_AUTO_KEY) + '" data-fid="bd-slides-auto"' + (C.boardSlidesAuto(M.settings) ? ' checked' : '') + dis + '>Turn a slide deck into pictures for the Engine when it’s added</label>';  // Q-070: his words
  // Q-022: the Hype Videos folder (per school year); blank = this year's media folder › each venue's Hype Videos
  const hk = C.hypeKey('folder', M.year), hv = String(M.settings[hk] || ''), hs = App.tmp.hype && App.tmp.hype.year === M.year ? App.tmp.hype : null;
  const hypeNow = hs && hs.folders.length ? 'Reading: ' + hs.folders.map(f => f.name).join(' and ') + (hs.from === 'media' ? ' in this year’s media folder' : '') : hs && hs.message ? hs.message : '';
  const hype = '<div class="row" data-hype-folder data-find="Hype Videos folder" style="gap:8px 16px;flex-wrap:wrap;align-items:flex-start;margin-top:12px"><div style="flex:1 1 260px"><div style="font-weight:600">Hype Videos folder (' + esc(M.year) + ')</div>' +
      '<div class="muted ds-sm">The app reads the hype videos you add here and puts each in its sport’s media. Blank: your media folder’s Hype Videos.' + (hypeNow ? ' ' + esc(hypeNow) + '.' : '') + '</div></div>' +
    '<input class="inp" style="flex:1 1 300px" value="' + esc(hv) + '" placeholder="Paste the Google Drive folder’s link" data-change="hypeFolder" data-fid="hype-folder" aria-label="Hype Videos folder link"' + dis + '></div>';
  return Views.setup.panel('Playback Systems', 'Scoreboards and playback machines you load graphics and videos on', boardTbl + '<p class="muted ds-2" style="margin:8px 0 0">Picture size is what the board check goes by: every graphic in its media is checked against it (the wrong shape, too small, too big).</p>' + auto + hype, ro ? '' : '<button class="btn sm" data-act="bdNewBoard" data-fid="bd-new-board">' + icon('plus') + 'Add board</button>') +
    (mid || '') + Views.setup.panel('Recurring media', 'Loaded once a school year, played at every event that fits',
      '<div class="row" data-bd-season-link style="gap:8px;flex-wrap:wrap;align-items:center"><span>' + (all.length ? plural(all.length, 'recurring media', 'recurring media') + '. ' : '') + 'Each sport’s set is added to and changed on the sport, in Library › Board.</span>' +
        '<button class="btn sm" data-act="go" data-tab="board" data-fid="bd-sb-open">Open Library › Board</button></div>' + seasonTbl);
};

/* R-168 (decisions 3006–3010): the Slides to pictures window. The deck's name, a bar on the real count with the time left from the pace so far,
 * and the list of what really happened, growing as each server call comes back; then the result in the window, Open the folder and Done.
 * It is drawn once and then updated in place (the bar, its words, the new lines), so the cursor stays on Cancel or Done. */
const SLW = {
  st: null,
  open(o) {
    this.st = Object.assign({ title: 'Slides to pictures', unit: 'slide', deck: '', label: '', n: 0, slides: 0, done: 0, where: '', folderUrl: '', steps: [], pics: [], drawn: 0, state: 'open', cancel: false, t0: 0, ms: 0, made: 0, result: '' }, o);
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(this.st.title) + '</div></div>' +
      '<div class="modal-b stack" data-slides><div class="sl-deck">' + esc(this.st.deck) + '</div>' +
      '<div class="sl-prog" data-sl-prog><div class="sl-bar" role="progressbar" aria-label="Pictures made" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0"><i></i></div>' +
      '<div class="sl-words" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span> <span data-sl-words>' + (this.st.unit === 'slide' ? 'Opening the deck…' : 'Getting the first picture…') + '</span></div></div>' +
      '<div data-sl-result></div><ol class="sl-steps" data-sl-steps aria-label="What the app did"></ol></div>' +
      '<div class="modal-f" data-sl-foot>' + this.foot() + '</div>', { sticky: true, tag: 'slides' });
    return this.st;
  },
  foot() {
    const s = this.st;
    if (s.state === 'end') return (s.extra || '') + (s.folderUrl ? '<a class="btn" href="' + esc(s.folderUrl) + '" target="_blank" rel="noopener" data-sl-folder>Open the folder</a>' : '') + '<span class="grow"></span><button class="btn' + (s.donePlain ? '' : ' primary') + '" data-act="slwDone" data-esc-btn autofocus>Done</button>';  // R-86: its own next step leads
    return '<span class="grow"></span><button class="btn" data-act="slwCancel" data-esc-btn data-esc-stay' + (s.cancel ? ' disabled aria-describedby="slStopWhy"' : '') + '>' + (s.cancel ? 'Stopping…' : 'Cancel') + '</button>' + (s.cancel ? '<span class="muted" id="slStopWhy" style="font-size:13px">It stops after the ' + esc(s.unit) + 's being drawn now.</span>' : '');
  },
  /** Bring the open window up to date with st (only the parts that changed). */
  draw() {
    const s = this.st, o = $('#overlay'); if (!s || !o || o.dataset.tag !== 'slides') return;
    const bar = o.querySelector('.sl-bar'), w = o.querySelector('[data-sl-words]'), list = o.querySelector('[data-sl-steps]');
    if (bar) { bar.setAttribute('aria-valuemax', String(s.n || 1)); bar.setAttribute('aria-valuenow', String(s.done)); bar.firstChild.style.transform = 'scaleX(' + (s.n ? Math.min(1, s.done / s.n) : 0) + ')'; }
    if (w && s.state !== 'open') w.textContent = s.cancel ? 'Stopping after the ' + s.unit + 's being drawn now…' : C.slidesBarWords(s.done, s.n, s.unit) + ' · ' + (s.done >= s.n ? 'finishing…' : C.slidesEtaWords(C.slidesEta(s.done, s.n, s.ms)));
    // 5-second test: a stop is not ticked like a step done (an object step is drawn with the warning icon)
    if (list) { while (s.drawn < s.steps.length) { const li = document.createElement('li'); const st = s.steps[s.drawn], warn = typeof st === 'object'; if (warn) li.className = 'warn'; li.innerHTML = icon(warn ? 'warn' : 'check') + '<span>' + esc(warn ? st.t : st) + '</span>'; list.appendChild(li); s.drawn++; } list.scrollTop = list.scrollHeight; }
    const f = o.querySelector('[data-sl-foot]'), sig = s.state + (s.cancel ? 'c' : '');
    if (f && f.dataset.sig !== sig) { const had = f.contains(document.activeElement); f.dataset.sig = sig; f.innerHTML = this.foot(); if (had || s.state === 'end') { const b = f.querySelector('button:not([disabled])') || f.querySelector('#slStopWhy'); if (b) { if (b.id === 'slStopWhy') b.tabIndex = 0; b.focus(); } } }
  },
  /** The end: 'done', 'part' (some made, then an error) or 'error' (nothing made). The result sits in the window. */
  end(kind, words) {
    const s = this.st; if (!s) return; s.state = 'end'; s.result = words;
    const o = $('#overlay');
    if (!o || o.dataset.tag !== 'slides') { UI.toast(words, kind === 'done' ? '' : 'err', 12000, s.made ? { label: 'Undo', run: () => Store.undoStep() } : undefined); this.st = null; return; }  // closed meanwhile: say it in a message
    const p = o.querySelector('[data-sl-prog]'); if (p) p.remove();
    const r = o.querySelector('[data-sl-result]'); if (r) r.innerHTML = '<div class="note ' + (kind === 'done' ? 'ok' : kind === 'part' ? 'warn' : 'bad') + '" role="status" data-sl-' + kind + '>' + (kind === 'done' ? '' : icon('warn') + ' ') + (kind === 'done' ? esc(words) : '<b>' + esc(words.split('. ')[0]) + '.</b> ' + esc(words.split('. ').slice(1).join('. '))) + '</div>';  // 5-second test: a part result is amber (Needs you), never green
    this.draw();
  },
};
Object.assign(Act, {
  bdPick(el) { App.ui.boardKey = el.dataset.event; App.persistUI(); UI.render(true); },
  /** R-180 part 1: a sport (or Other events) on the left list; no game opened. */
  bdSport(el) { App.ui.boardSport = el.dataset.sport; App.ui.boardKey = ''; App.persistUI(); UI.render(true); },
  bdPast(el) { App.ui.boardShowPast = !!el.checked; App.persistUI(); UI.render(); },
  /** Q-057 (decision J): Health check › Check now: the server reads the machines' reports, then answers as the 10-minute look does. */
  async bdHealthCheck() {
    if (App.tmp.healthChecking) return;
    App.tmp.healthChecking = true; UI.render();
    try {
      const r = await Api.machines({ read: true }); MACH.seen(r);
      UI.toast(r.readError ? 'Couldn’t read the machines’ reports: ' + r.readError : 'Checked the machines.', r.readError ? 'err' : 'ok');
    } catch (e) { MACH.put(Object.assign({ machines: [] }, App.tmp.machines, { got: Date.now(), error: (e && e.message) || String(e) })); UI.toast('Couldn’t check the machines: ' + ((e && e.message) || e), 'err'); }
    finally { App.tmp.healthChecking = false; UI.render(); }
  },
  /** Q-021: Show finished seasons (a sport with no home game to come) on Library › Board's list. Unticking it while one is picked picks the first sport. */
  bdShowDone(el) { App.ui.boardShowDone = !!el.checked; if (!el.checked) { const B = C.boardSports(App.M); if (B.done.some(s => s.id === App.ui.boardSport)) { App.ui.boardSport = ''; App.ui.boardKey = ''; } } App.persistUI(); UI.render(); },
  /** R-180 part 1 (3860): Mark the set loaded: every button in the sport's set Loaded for this school year, one commit (one Undo). */
  bdSetLoaded(el) {
    const M = App.M, s = C.boardSports(M).all.find(x => x.id === el.dataset.sport); if (!s) return;
    const left = s.set.filter(b => b.loadedFor !== M.year); if (!left.length) return;
    Store.commit('Loaded this year: ' + s.sport + '’s set', tx => left.forEach(b => tx.patch('Board Buttons', b.key, { 'Loaded For': M.year })));
    UI.toast(plural(left.length, 'button') + ' of ' + s.sport + '’s set ticked Loaded.', '', 5000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /* R-180 part 2 (row 24t; decisions 3861, 3862, 3865, 3868): the set edited on the sport. Add to the set… and Replace… share one window: the name
   * on the button (Add only), then where the file comes from; the main button follows the pick (as an event's Add a button…). */
  _bdSetSport(id) { return Views.board.sportById(C.boardSports(App.M), id); },
  _bdSetBtn(key) { return (App.M.boardButtons || []).find(b => b.key === key) || null; },
  bdSetAdd(el) {
    const s = Act._bdSetSport(el.dataset.sport), rb = el.dataset.replace ? Act._bdSetBtn(el.dataset.replace) : null; if (!s && !rb) return;
    const from = App.tmp.bdSetFrom === 'drive' ? 'drive' : 'computer';
    const ch = (v, l, hint) => '<label class="check bd-from"><input type="radio" name="bdSetFrom" value="' + v + '" data-change="bdSetFrom"' + (from === v ? ' checked' : '') + '><span><b>' + l + '</b><br><span class="muted">' + hint + '</span></span></label>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + (rb ? 'Replace the file on ' + esc(rb.label) : 'Add to ' + esc(s.sport) + '’s set') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bd-setwin="' + esc(rb ? 'replace' : 'add') + '">' +
      (rb ? '<p style="margin:0">The media keeps its name, season and school. ' + (rb.loadedFor === App.M.year || C.boardSetUpdated(App.M, rb) ? 'It’s loaded on the board now, so it will say <b>reload it</b> until you tick Loaded again.' : 'It isn’t loaded yet.') + '</p>'
        : '<p style="margin:0">Loaded once a season and played at every ' + esc(s.sport) + ' home game at ' + esc(s.board.name) + '.</p><label class="field">Name <span class="hint">Optional: the file’s name</span><input id="bdsName" class="inp" maxlength="60" placeholder="Hype video" autofocus></label>') +
      '<div class="stack" role="radiogroup" aria-label="Where it comes from" style="gap:8px">' +
        ch('computer', 'From this computer', 'A picture, a video or a slide deck, up to 10 MB.') +
        ch('drive', 'From Google Drive', 'Paste the file’s link: it stays where it is in your Drive.') + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdSetGo" data-sport="' + esc(s ? s.id : '') + '" data-replace="' + esc(rb ? rb.key : '') + '" data-fid="bd-set-go">' + BOARD.addWord(from) + '</button></div>');
  },
  bdSetFrom(el) { App.tmp.bdSetFrom = el.value; const b = $('[data-fid="bd-set-go"]'); if (b) b.textContent = BOARD.addWord(el.value); },
  async bdSetGo(el) {
    const want = { sport: el.dataset.sport || '', replace: el.dataset.replace || '', label: C.cleanText(($('#bdsName') || {}).value || '').slice(0, 60) }, from = App.tmp.bdSetFrom === 'drive' ? 'drive' : 'computer';
    UI.closeModal();
    if (from === 'computer') { App.tmp.bdSet = want; BOARD.fileInput('bdSetFile').click(); return; }
    const url = await UI.prompt('Link from Google Drive', 'Paste the link of the graphic or video in Google Drive. It stays where it is.', '', 'Link it');
    if (url === null || url === undefined) return;
    const u = String(url).trim();
    if (!/^https:\/\/(drive|docs)\.google\.com\//i.test(u) || !C.driveFileId(u)) { UI.toast('Paste a Google Drive file link.', 'err'); return; }
    const r = await FILES.save({ url: u, kind: 'Board' }); if (r) Act._bdSetPut(want, r);
  },
  async bdSetFile(el) {
    const want = App.tmp.bdSet || {}, f = el.files && el.files[0]; el.value = ''; App.tmp.bdSet = null; if (!f) return;
    const got = await FILES.read(f); if (!got) return;
    const own = String(f.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    const r = await FILES.save({ year: App.M.year, date: '', name: 'Recurring media', kind: 'Board', mime: got.mime, data: got.data, own }); if (!r) return;
    Act._bdSetPut(want, Object.assign({}, r, { name: own || r.name }));
  },
  /** The file is in Drive: a new button in the sport's set, or (Replace…) the new file on the button, a reload when it was loaded (3862). One Undo. */
  _bdSetPut(want, r) {
    const M = App.M, file = { name: r.name, link: r.url || '', driveId: r.id || '' };
    if (want.replace) {
      const b = Act._bdSetBtn(want.replace); if (!b) { UI.toast('That media is gone. The file is in Google Drive.', 'err'); return; }
      const f = C.boardSetReplaceFields(M, b, file, App.now()), keep = BYEV.keepSel(b.key);
      Store.commit('New file on ' + b.label, tx => tx.patch('Board Buttons', b.key, f)); keep();
      UI.toast('New file on ' + b.label + (f['Loaded For'] ? ': it says reload it until you tick Loaded again.' : '.') + ' Save to keep it.', '', 8000, { label: 'Undo', run: () => { Store.undoStep(); keep(); } });
      return;
    }
    const s = Act._bdSetSport(want.sport); if (!s) { UI.toast('That sport isn’t on the board any more. The file is in Google Drive.', 'err'); return; }
    const k = H.newKey('Board Buttons');
    Store.commit('Add to ' + s.sport + '’s set: ' + (want.label || C.importBase(file.name || 'Media')), tx => tx.put('Board Buttons', C.boardSetButtonRow(s, Object.assign({ key: k, label: want.label, now: App.now() }, file))));
    UI.toast('Added to ' + s.sport + '’s set. Save to keep it.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** A set button's … menu (3868): Rename…, Replace…, Season dates…, School…, Check with Claude…, Open, Remove. */
  bdSetMore(el) {
    const b = Act._bdSetBtn(el.dataset.key); if (!b) return;
    UI.pop(el, BOARD.setItems(b, 'Remove'));
  },
  async bdSetRename(el) {
    UI.closePop(); const b = Act._bdSetBtn(el.dataset.key); if (!b) return;
    const v = await UI.prompt('Rename the media', 'Its name, as the playback system shows it.', b.label, 'Rename');
    if (v === null || v === undefined) return;
    const t = C.cleanText(v).slice(0, 60); if (!t) { UI.toast('Media needs a name. Use Remove to take it off.', 'err'); return; }
    if (t !== b.label) Store.commit('Rename ' + b.label + ' to ' + t, tx => tx.patch('Board Buttons', b.key, { Label: t }));
  },
  /** Q-055 (decision M): the exact file name the Daktronics button plays on the board's machine; the courier saves the file under it. Blank:
   * the app's own name for it (a hype video's steady name, else the file's name). */
  async bdSetPlays(el) {
    UI.closePop(); const b = Act._bdSetBtn(el.dataset.key); if (!b) return;
    const v = await UI.prompt('File it plays', 'The exact file name the ' + b.label + ' Daktronics button plays, with its ending (Senior night.mp4). Blank: the app’s own name for it.', b.plays, 'Save');
    if (v === null || v === undefined) return;
    const t = String(v).trim();
    if (t && !C.courierFileNameOk(t)) { UI.toast('That can’t be a file name on the board computer: no \\ / : * ? " < > |, and not ending in a dot or space.', 'err', 8000); return; }
    if (t !== b.plays) Store.commit('File it plays: ' + b.label, tx => tx.patch('Board Buttons', b.key, { 'File It Plays': t }));
  },
  bdSetReplace(el) { UI.closePop(); Act.bdSetAdd({ dataset: { replace: el.dataset.key } }); },
  bdSetRemove(el) { UI.closePop(); Act.bdDelSeason(el); UI.focusSoon('[data-fid="' + cssv('pbs-ld-' + PBS.st().setOpen + '-add') + '"]', '[data-fid="bd-set-add"]'); },  // Q-172 step 3: its card is gone
  /** Season dates…: From and To as month-day (blank = the whole school year), the rule recurring buttons already use. */
  bdSetDates(el) {
    UI.closePop(); const b = Act._bdSetBtn(el.dataset.key); if (!b) return;
    const box = (id, l, v) => '<label class="field">' + l + '<input id="' + esc(id) + '" class="inp" value="' + esc(v) + '" placeholder="MM-DD"></label>';
    UI.modal('<div class="modal-h"><div class="modal-t">Season dates for ' + esc(b.label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bd-datewin><p style="margin:0">It plays at the games between these days each school year. Month and day, like 08-15 or Aug 15. Blank: the whole school year.</p>' +
      '<div class="grid-2">' + box('bdsFrom', 'From', b.from) + box('bdsTo', 'To', b.to) + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdSetDatesGo" data-key="' + esc(b.key) + '" data-fid="bd-set-dates-go">Save the dates</button></div>');
    const i = $('#bdsFrom'); if (i) i.focus();
  },
  bdSetDatesGo(el) {
    const b = Act._bdSetBtn(el.dataset.key); if (!b) { UI.closeModal(); return; }
    const raw = id => String(($('#' + id) || {}).value || '').trim(), f = raw('bdsFrom'), t = raw('bdsTo'), mf = C.sponsorMd(f), mt = C.sponsorMd(t);
    if ((f && !mf) || (t && !mt)) { UI.toast('Type a month and day, like 08-15 or Aug 15.', 'err'); return; }
    UI.closeModal();
    if (mf === b.from && mt === b.to) return;
    const was = C.boardSetSports(App.M, b.key).length;
    Store.commit('Season dates: ' + b.label, tx => tx.patch('Board Buttons', b.key, { 'Season From': mf, 'Season To': mt }));
    BOARD.setLeft(b, was);
  },
  /** School…: both schools, or one school's home games only. */
  bdSetSchool(el) {
    UI.closePop(); const b = Act._bdSetBtn(el.dataset.key); if (!b) return; const schools = App.M.db.Lists.map(l => l.Schools).filter(Boolean);
    UI.modal('<div class="modal-h"><div class="modal-t">School for ' + esc(b.label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bd-schoolwin><p style="margin:0">A school’s media plays at that school’s home games only.</p>' +
      '<label class="field">School<select id="bdsSchool" class="sel">' + opt('', 'Both schools', b.school) + schools.map(x => opt(x, x, b.school)).join('') + '</select></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdSetSchoolGo" data-key="' + esc(b.key) + '" data-fid="bd-set-school-go">Set the school</button></div>');
    const i = $('#bdsSchool'); if (i) i.focus();
  },
  bdSetSchoolGo(el) {
    const b = Act._bdSetBtn(el.dataset.key), v = String(($('#bdsSchool') || {}).value || ''); UI.closeModal(); if (!b || v === b.school) return;
    const was = C.boardSetSports(App.M, b.key).length;
    Store.commit('School for ' + b.label + ': ' + (v || 'both'), tx => tx.patch('Board Buttons', b.key, { School: v }));
    BOARD.setLeft(b, was);
  },
  /** + Add the visitor's logo (3865): a button "<school> logo" on the game, pointing at the Library's logo file (no copy). One Undo. */
  /** Q-042: one school's logo is (or isn't) in a board's logos folder this school year: one change, one Undo. */
  bdLogoTick(el) {
    const M = App.M, bd = M.boardByKey[el.dataset.board], s = M.schoolByKey[el.dataset.key]; if (!bd || !s) return;
    const k = C.boardLogosKey(M.year), v = C.boardLogoTickValue(M, bd.key, s.key, !!el.checked, { by: 'you', now: App.now() });
    Store.commit((el.checked ? 'In the logos folder: ' : 'Not in the logos folder: ') + s.name + ' at the ' + bd.name, tx => {
      if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else if (v) tx.put('Settings', { Setting: k, Value: v, Notes: '' });
    });
  },
  /** Q-042 (row 10): a board's logos folder, named as it really is (Settings › General › Playback Systems). Blank = "the logos folder". */
  bdLogoFolder(el) {
    const M = App.M, bd = M.boardByKey[el.dataset.key]; if (!bd) return;
    const k = C.BOARD_LOGO_FOLDERS_KEY, v = C.boardLogoFolderValue(M, bd.key, el.value);
    if (v === String(M.settings[k] || '')) return;
    Store.commit('Logos folder: ' + bd.name, tx => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else if (v) tx.put('Settings', { Setting: k, Value: v, Notes: '' }); });
  },
  bdMode(el) { App.ui.boardGrid = el.dataset.v === 'grid'; App.persistUI(); UI.render(); },
  bdOpen(el) { App.ui.boardKey = el.dataset.event; App.ui.boardGrid = false; App.persistUI(); UI.render(); },
  /** Board work on an event: the board at its venue (or your only board), else a new one. */
  async bdAdd(el) {
    const M = App.M, ev = M.eventByKey[el.dataset.event]; if (!ev) return;
    const act = (M.boards || []).filter(b => b.active), here = act.filter(b => b.venue && C.norm(b.venue) === C.norm(ev.venue));
    const pick = here[0] || (act.length === 1 ? act[0] : null);
    if (!pick && !act.length) { await Act._bdNewBoard(ev.venue, (tx, k) => tx.patch('Events', ev.key, { Board: k }), 'Add board work: ' + ev.name); return; }
    Store.commit('Add board work: ' + ev.name, tx => tx.patch('Events', ev.key, { Board: pick ? pick.key : act[0].key }));
    if (!pick) UI.toast('Pick the board under Board if it isn’t ' + act[0].name + '.', '', 6000);
  },
  bdClear(el) { const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; Store.commit('No board work: ' + ev.name, tx => tx.patch('Events', ev.key, { Board: '', 'Board Loaded': false })); },
  async bdBoard(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    let v = el.value;
    if (v === '__new') { el.value = ev.boardKey; await Act._bdNewBoard(ev.venue, (tx, k) => tx.patch('Events', ev.key, { Board: k }), 'Board for ' + ev.name); return; }  // bug-check: one Undo
    Store.commit('Board for ' + ev.name, tx => tx.patch('Events', ev.key, { Board: v }));
  },
  bdLoaded(el) { const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; Store.commit((el.checked ? 'Loaded on the board: ' : 'Not loaded: ') + ev.name, tx => tx.patch('Events', ev.key, { 'Board Loaded': el.checked })); },
  /** A button's files (data-keys, or data-key from before 2.68.0). */
  _bdKeys(el) { return String(el.dataset.keys || el.dataset.key || '').split(',').filter(k => k && Store.get('Event Files', k)); },
  /** The label: every file in the button gets it, so a label that matches another button joins them as one (a slideshow, 1897). */
  bdButton(el) {
    const ks = Act._bdKeys(el); if (!ks.length) return;
    const v = C.cleanText(el.value).slice(0, 60); if (!v) { UI.toast('Media needs a name. Use Remove to take it off.', 'err'); UI.render(true); return; }
    const r0 = Store.get('Event Files', ks[0]), ev = App.M.eventByKey[r0['Event Key']];
    const joins = ev ? C.boardWork(App.M, ev).buttons.filter(b => ks.indexOf(b.key) < 0 && b.keys.every(k => ks.indexOf(k) < 0) && C.norm(b.label) === C.norm(v)) : [];
    Store.commit('Media name: ' + v, tx => ks.forEach(k => tx.patch('Event Files', k, { Button: v })));
    if (joins.length) UI.toast('Joined with the other “' + v + '”: one slideshow now, played in order.', '', 7000, { label: 'Undo', run: () => Store.undoStep() });
  },
  bdOnBoard(el) {
    const ks = Act._bdKeys(el); if (!ks.length) return; const r = Store.get('Event Files', ks[0]);
    Store.commit((el.checked ? 'Loaded: ' : 'Not loaded: ') + (r.Button || r.Name), tx => ks.forEach(k => tx.patch('Event Files', k, { 'On Board': el.checked })));
  },
  /** Remove… (R-158 part 1, decision 3079): a window asks first; "Also move its N pictures to the trash" (not ticked) shows only when no other
   * row of any year and no recurring button uses those files. The server checks again and trashes only the app's own files; one Undo puts the
   * button back and takes them out of the trash. */
  bdRemove(el) {
    const ks = Act._bdKeys(el); if (!ks.length) return; const r = Store.get('Event Files', ks[0]), ev = App.M.eventByKey[r['Event Key']];
    const ids = BOARD.trashable(ks), name = r.Button || r.Name, many = ks.length > 1;
    App.tmp.bdRm = { keys: ks, ids };
    UI.modal('<div class="modal-h"><div class="modal-t">Remove “' + esc(name) + '”' + (ev ? ' from ' + esc(ev.name) : '') + '?</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bd-rmwin>' + '<p style="margin:0">The media comes off this ' + (ev && ev.independent ? 'game' : 'event') + '. ' + (many ? 'Its ' + ks.length + ' files stay' : 'Its file stays') + ' in Google Drive unless you tick below.</p>' +
      (ids.length ? '<label class="check"><input type="checkbox" id="bdRmTrash" data-fid="bd-rm-trash">Also move ' + (ids.length === 1 ? 'its picture' : 'its ' + ids.length + ' pictures') + ' to the trash</label>' +
        '<p class="muted" style="margin:0;font-size:13px">Only files the app made or filed go, and only ones nothing else uses. Google Drive keeps its trash 30 days; Undo brings them back.</p>' : '') + '</div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn danger" data-act="bdRemoveGo" data-fid="bd-rm-go">Remove</button></div>');
  },
  async bdRemoveGo() {
    const t = App.tmp.bdRm; if (!t) return; const trash = !!($('#bdRmTrash') || {}).checked && t.ids.length; App.tmp.bdRm = null; UI.closeModal();
    const ks = t.keys.filter(k => Store.get('Event Files', k)); if (!ks.length) return; const r = Store.get('Event Files', ks[0]), ks0 = r['Event Key'];
    Store.commit('Remove media: ' + (r.Button || r.Name), tx => ks.forEach(k => tx.del('Event Files', k)));
    UI.focusSoon('[data-fid="' + cssv('pbs-ld-' + PBS.st().setOpen + '-add') + '"]', '[data-fid="' + cssv('pbs-ld-' + ks0 + '-add') + '"]', '[data-fid="bd-attach"]');  // Q-172 step 4: its card is gone
    const g = Store.undo[Store.undo.length - 1], undo = { label: 'Undo', run: () => Store.undoStep() };
    if (!trash) { UI.toast('Removed. ' + (ks.length > 1 ? 'Its files stay' : 'The file stays') + ' in Google Drive.', '', 6000, undo); return; }
    // bug-check: the Undo hooks are set before the server call, so an Undo pressed while it runs still takes the pictures out of the trash
    let done = [], undone = false;
    const untrash = () => { if (done.length) Api.boardTrash({ ids: done, undo: true }).catch(() => UI.toast('Couldn’t take the pictures out of Google Drive’s trash. They’re there for 30 days.', 'err', 9000)); };
    if (g) { g.onUndo = () => { undone = true; untrash(); }; g.onRedo = () => { undone = false; if (done.length) Api.boardTrash({ ids: done, except: ks }).catch(() => {}); }; }
    let res; try { res = await Api.boardTrash({ ids: t.ids, except: ks }); } catch (e) { res = { done: [], kept: t.ids.map(id => ({ id })) }; }
    done = (res && res.done) || []; const kept = ((res && res.kept) || []).length;
    if (undone) { untrash(); return; }
    UI.toast('Removed. ' + (done.length ? plural(done.length, 'picture') + ' moved to Google Drive’s trash' : 'Nothing moved to the trash') + (kept ? '; ' + plural(kept, 'file') + ' kept (not the app’s, or used elsewhere)' : '') + '.', kept ? 'err' : '', 8000, undo);
  },
  /** R-158 part 1 (3074): Mark all loaded: every button ticked in one commit, one Undo; the old event-wide tick off. */
  bdMarkAll(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; const ps = C.boardMarkAll(App.M, ev); if (!ps.length) return;
    Store.commit('Mark all loaded: ' + ev.name, tx => ps.forEach(p => tx.patch(p.table, p.key, p.fields)));
    const hand = C.boardWork(App.M, ev).buttons.filter(b => !b.onBoard && !b.slideshow).length;  // Q-172 step 4: only on a Switcher or Replay
    UI.toast(hand ? 'Ticked Loaded. ' + plural(hand, 'piece') + ' that ' + (hand === 1 ? 'plays' : 'play') + ' only on a Switcher or Replay left as ' + (hand === 1 ? 'it is.' : 'they are.') : 'All the media on ' + ev.name + ' is ticked Loaded.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  },
  /** A button's … menu (3077): Rename, Add pictures…, Slides to pictures… (a deck), Open, Remove…. */
  bdBtnMore(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; const bw = C.boardWork(App.M, ev), b = C.boardWorkSized(App.M, ev).buttons.find(x => x.key === el.dataset.key); if (!b) return;
    const sys = el.dataset.system || '', zw = sys ? C.playbackLoadWork(App.M, ev, sys) : bw, zip = !!zw && !!zw.board && zw.board.kind === 'Board' && zw.buttons.some(x => x.key === b.key);  // Q-172 step 4: from the Media Router, what that system loads
    const one1 = C.boardStillsOnly(App.M, ev), one = b.files.length === 1 ? b.file : null, url = one && (one.url || (one.driveId ? 'https://drive.google.com/file/d/' + encodeURIComponent(one.driveId) + '/view' : ''));
    UI.pop(el, '<button data-act="bdRename" data-keys="' + esc(b.keys.join(',')) + '" data-fid="bd-rename">' + icon('edit', 'ico-sm') + 'Rename…</button>' +
      (one1 ? '' : '<button data-act="bdAttachPop" data-event="' + esc(ev.key) + '" data-button="' + esc(b.label) + '" data-fid="bd-more-pics">' + icon('plus', 'ico-sm') + 'Add pictures…</button>') +  // Q-054: a gym board's button plays one file
      // Q-070: Slideshow or step through… is gone, and a slideshow has no Download (it never goes to Daktronics)
      (zip && !b.slideshow && b.files.some(f => f.driveId || f.row['Drive ID']) && !App.readOnly() ? '<button data-act="bdZipPop" data-event="' + esc(ev.key) + '"' + (sys ? ' data-system="' + esc(sys) + '"' : '') + ' data-button="' + esc(b.key) + '" data-fid="bd-more-zip">' + icon('down', 'ico-sm') + 'Download only this media</button>' : '') +  // R-94 part 2a (3493)
      ((BOARD.fitWants(C.boardWorkSized(App.M, ev), b) || { files: [] }).files.length ? '<button data-act="bdFitPop" data-event="' + esc(ev.key) + '" data-key="' + esc(b.key) + '" data-fid="bd-more-fit">' + icon('board', 'ico-sm') + 'Fit to the board…</button>' : '') +  // R-94 part 2b (3491)
      (BOARD.lookNo('event', b) ? '' : BOARD.lookBtn('event', b.key, ev.key, 'bd-more-look', '')) +  // R-94 part 3 (3498): a sponsor's ad only
      (one && !one1 && (one.driveId || one.url) && C.slideDeckLike(one) ? '<button data-act="bdSlidesPop" data-event="' + esc(ev.key) + '" data-key="' + esc(one.key) + '" data-fid="bd-more-slides">' + icon('board', 'ico-sm') + 'Slides to pictures…</button>' : '') +
      (url && !one.demo ? '<a class="pop-a" href="' + esc(url) + '" target="_blank" rel="noopener" data-fid="bd-more-open">' + icon('drive', 'ico-sm') + 'Open</a>' : '') +
      '<button class="danger" data-act="bdRemovePop" data-keys="' + esc(b.keys.join(',')) + '" data-fid="bd-more-remove">' + icon('minus', 'ico-sm') + 'Remove…</button>');
  },
  async bdRename(el) {
    UI.closePop(); const ks = Act._bdKeys(el); if (!ks.length) return; const r = Store.get('Event Files', ks[0]);
    const v = await UI.prompt('Rename the media', 'Its name, as the playback system shows it. A name other media has joins them as one slideshow.', r.Button || r.Name, 'Rename');
    if (v === null || v === undefined) return; Act.bdButton({ dataset: { keys: ks.join(',') }, value: v });
  },
  bdAttachPop(el) { UI.closePop(); Act.bdAttach(el); },
  bdSlidesPop(el) { UI.closePop(); Act.bdSlides(el); },
  bdFitPop(el) { UI.closePop(); Act.bdFit(el); },
  /** R-94 part 3 (3497, 3498): Check with Claude… on a recurring button or a sponsor's ad: the window opens at once ("Claude is looking…"),
   * the page draws the picture at the board's size and sends it; Claude's notes show in the window only (Copy the notes, Done). Nothing is
   * saved. A window closed meanwhile, or another check started, drops the answer. */
  async bdLook(el) {
    UI.closePop(); const M = App.M, from = el.dataset.from === 'event' ? 'event' : 'season', key = el.dataset.key, evKey = el.dataset.event || '';
    let label = '', no = '';
    if (from === 'season') { const b = (M.boardButtons || []).find(x => x.key === key); if (!b) return; label = b.label; no = BOARD.lookNo('season', b); }
    else { const ev = M.eventByKey[evKey]; const b = ev && C.boardWork(M, ev).buttons.find(x => x.key === key); if (!b) return; label = b.label; no = BOARD.lookNo('event', b); }
    if (no) { UI.toast(no === 'off' ? 'Check with Claude is turned off in Settings › General › AI (Claude).' : no, 'err', 8000); return; }
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0 || k.indexOf('Board Buttons\u0001') === 0)) { UI.toast('Save first: Claude looks at the picture saved in the Sheet.', 'err', 8000); return; }
    const run = App.tmp.bdLook = { id: Math.random().toString(36).slice(2), label };
    const win = body => {
      if (App.tmp.bdLook !== run || (run.shown && !UI.modalIs('bdlook'))) return;
      run.shown = true;
      UI.modal('<div class="modal-h"><div class="modal-t">Claude’s look: ' + esc(label) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' + body, { tag: 'bdlook' });
    };
    win('<div class="modal-b stack" data-bd-look="working" aria-live="polite"><p class="muted" style="margin:0">Claude is looking at the picture, as the board will show it…</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal" data-fid="bd-look-cancel">Cancel</button></div>');
    const fail = msg => win('<div class="modal-b stack" data-bd-look="failed"><div class="note bad" role="alert">' + esc(msg) + '</div><p class="muted" style="margin:0">Nothing was changed.</p></div>' +
      '<div class="modal-f"><button class="btn primary" data-act="closeModal" data-fid="bd-look-done">Done</button></div>');
    const p = { from, key, event: evKey };
    let jpg = '', r;
    try {
      const g = await Api.boardLookGet(p); if (g.error || g.message) throw new Error(g.error || g.message);
      jpg = await BOARD.drawLook(g.data, g.mime, g.size);
      if (App.tmp.bdLook !== run || !UI.modalIs('bdlook')) return;  // closed: nothing goes to Claude
      r = await Api.aiBoardLook(Object.assign({ data: jpg }, p)); if (r.error || r.message) throw new Error(r.error || r.message);
    } catch (e) { fail(String(e.message || e)); return; }
    const v = C.boardLookView(r, label);
    win('<div class="modal-b stack" data-bd-look="done">' +
      '<img class="bd-look-pic" alt="' + esc(label + ', as the board shows it') + '" src="data:image/jpeg;base64,' + jpg + '">' +
      (v.items.length ? '<ul class="bd-look-list">' + v.items.map(i => '<li data-bd-look-kind="' + esc(i.kind) + '"><b>' + esc(i.label) + ':</b> ' + esc(i.words) + (i.where ? ' <span class="muted">(' + esc(i.where) + ')</span>' : '') + '</li>').join('') + '</ul>' : '') +
      (v.clear ? '<p style="margin:0" data-bd-look-clear>' + esc(v.clear) + '</p>' : '') +
      '<p class="muted ds-2" style="margin:0">' + (v.items.length ? 'It still plays as it is. To fix it, change the picture yourself, then check again. ' : '') + 'Claude only reads: nothing on the picture or the media changed' + (r.cost !== undefined ? ' (' + esc(C.aiMoney(r.cost)) + ')' : '') + '.</p></div>' +  // 5-second test: a verdict and the next step, no jargon
      '<div class="modal-f"><button class="btn" data-act="copyText" data-text="' + esc(v.text) + '" data-label="Claude’s notes" data-fid="bd-look-copy">' + icon('copy', 'ico-sm') + 'Copy the notes</button><button class="btn primary" data-act="closeModal" data-fid="bd-look-done">Done</button></div>');
  },
  /** R-94 part 2b (3491): Fit to the board… on a button: Fit (the whole picture, black sides; the default) or Fill (the board covered, edges cut).
   * Copies at the board's size go in a For the board folder beside the originals, the button plays them, the originals never change; one Undo. */
  bdFit(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; const w = C.boardWorkSized(App.M, ev), b = w.buttons.find(x => x.key === el.dataset.key); if (!b) return;
    const want = BOARD.fitWants(w, b); if (!want || !want.files.length) return;
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0 || k.indexOf('Boards\u0001') === 0)) { UI.toast('Save first: the app copies the pictures saved on the event.', 'err', 8000); return; }
    if (App.tmp.bdSlidesBusy) { UI.toast('Still making the pictures for ' + App.tmp.bdSlidesBusy + '.', 'err'); return; }
    const n = want.files.length, dims = want.size.w + ' × ' + want.size.h, ch = (v, l, hint, on) => '<label class="check bd-from"><input type="radio" name="bdFitMode" value="' + v + '"' + (on ? ' checked' : '') + '><span><b>' + l + '</b><br><span class="muted">' + hint + '</span></span></label>';
    UI.modal('<div class="modal-h"><div class="modal-t">Fit ' + esc(b.label) + ' to the board</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-bd-fitwin="' + esc(b.key) + '">' +
      '<p style="margin:0">' + esc(n === 1 ? 'The app makes a copy of ' + (b.files.length > 1 ? 'one picture' : 'the picture') : 'The app makes a copy of ' + n + ' pictures') + ' at ' + esc(dims) + ', the ' + esc(w.board.name) + '’s size, in a <b>For the board</b> folder beside ' + (n === 1 ? 'it' : 'them') + '. The media plays the ' + (n === 1 ? 'copy' : 'copies') + '; the originals don’t change.</p>' +
      '<div class="stack" role="radiogroup" aria-label="How it fills the board" style="gap:8px">' +
        ch('fit', 'Fit', 'The whole picture shows, with black sides where its shape isn’t the board’s.', true) +
        ch('fill', 'Fill', 'The picture covers the board; what doesn’t fit is cut off its edges.', false) + '</div>' +
      (want.ready ? '<p class="muted" style="margin:0" data-bd-fit-ready>' + esc(plural(want.ready, 'picture') + (want.ready === 1 ? ' is' : ' are') + ' already ' + dims + ': left as ' + (want.ready === 1 ? 'it is' : 'they are') + '.') + '</p>' : '') +
      (want.skipped.length ? '<div class="note warn" data-bd-fit-skip><b>Left as they are:</b><ul style="margin:4px 0 0;padding-left:16px">' + want.skipped.map(s => '<li>' + esc(s.name) + ': ' + esc(s.why) + '</li>').join('') + '</ul></div>' : '') +
      '<p class="muted" style="margin:0">The loaded tick comes off: load the copies on the board again. Undo puts the old pictures back.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdFitGo" data-event="' + esc(ev.key) + '" data-key="' + esc(b.key) + '" data-fid="bd-fit-go">Make the copies</button></div>');
  },
  async bdFitGo(el) {
    const ev0 = App.M.eventByKey[el.dataset.event]; if (!ev0) return; const w = C.boardWorkSized(App.M, ev0), b = w.buttons.find(x => x.key === el.dataset.key); if (!b) return;
    const want = BOARD.fitWants(w, b); if (!want || !want.files.length) { UI.closeModal(); return; }
    const mode = ($('input[name="bdFitMode"]:checked') || {}).value === 'fill' ? 'fill' : 'fit', size = want.size;
    UI.closeModal(); App.tmp.bdSlidesBusy = b.label;
    const s = SLW.open({ title: 'Fit to the board', unit: 'picture', deck: b.label + ' · ' + size.w + ' × ' + size.h + ' · ' + (mode === 'fill' ? 'Fill' : 'Fit'), label: b.label, n: want.files.length });
    s.state = 'pics'; s.t0 = performance.now(); SLW.draw();
    const made = [], bad = [];
    for (const f of want.files) {
      if (s.cancel) break;
      try {
        const g = await Api.boardFitGet({ event: ev0.key, file: f.key }); if (g.error || g.message) throw new Error(g.error || g.message);
        const jpg = await BOARD.drawFit(g.data, g.mime, size, mode);
        const r = await Api.boardFitPut({ event: ev0.key, file: f.key, data: jpg }); if (r.error || r.message) throw new Error(r.error || r.message);
        if (!s.where) { s.where = r.where; s.steps.push(C.slidesStepWords('folder', { where: r.where })); }
        made.push(Object.assign({ key: f.key, driveId: f.driveId }, r)); s.steps.push(C.slidesStepWords('fit', { i: b.files.findIndex(x => x.key === f.key) + 1, size }));
      } catch (e) { bad.push(f.name + ': ' + (e.message || String(e))); s.steps.push({ t: f.name + ': ' + (e.message || String(e)) }); }
      s.done++; s.ms = performance.now() - s.t0; SLW.draw();
    }
    App.tmp.bdSlidesBusy = '';
    // the rows still on the button with the same file as when it started (a change meanwhile is left alone)
    const ok = made.filter(m => { const r = Store.get('Event Files', m.key); return r && String(r['Drive ID'] || '') === m.driveId; });
    if (!ok.length) { SLW.end('error', bad.length ? 'No copy was made. ' + bad.join('; ') + '.' : s.cancel ? 'Stopped before any copy was made. Nothing changed.' : 'The media changed meanwhile. Nothing changed on it.'); return; }
    const now = App.now();
    Store.commit('Fit to the board: ' + b.label, tx => ok.forEach(m => tx.patch('Event Files', m.key, C.boardFitFields(m, size, now))));
    s.steps.push(C.slidesStepWords('fitbutton', { label: b.label, n: ok.length })); s.made = ok.length;
    const left = want.files.length - ok.length, where = 'In ' + (s.where || 'a For the board folder') + '. Save to keep them.';
    if (left) SLW.end('part', 'Only ' + ok.length + ' of ' + want.files.length + ' pictures were copied' + (s.cancel && !bad.length ? ' (you pressed Cancel)' : '') + '. The media plays those; the rest are as they were. ' + where);
    else SLW.end('done', (ok.length === 1 ? 'The media “' + b.label + '” plays a copy' : 'The media “' + b.label + '” plays ' + ok.length + ' copies') + ' at ' + size.w + ' × ' + size.h + '. ' + where);
  },
  bdRemovePop(el) { UI.closePop(); Act.bdRemove(el); },
  /** R-94 part 2a (3493): Download for the board: the server zips the files in play order into the event's folder; the window has the link
   * (a link he clicks: his Chrome only allows pop-ups from the district's own sites). Unsaved edits aren't in the Sheet yet: save first. */
  bdZipPop(el) { UI.closePop(); Act.bdZip(el); },
  /** Q-043: Download for the board › Logos. At once when every opponent's logo can go in; otherwise a window names the schools left off first
   * (as Print for the scoreboard does), with Fill them in (Library › Schools › Needs work) and Download n logos. */
  bdLogoZip(el, anyway) {
    const bk = el.dataset.board, Z = C.boardLogoZipList(App.M, bk); if (!Z.board) return;
    if (!Z.files.length) { UI.toast('Nothing to download yet. ' + C.boardLogoMissingText(Z.missing).join(' '), 'err', 10000); return; }
    if (Z.missing.length && anyway !== true) {
      UI.modal('<div class="modal-h"><div class="modal-t">Download for the board › Logos</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-b stack" data-bd-logo-zip-check><div class="note warn">' + C.boardLogoMissingText(Z.missing).map(t => '<div>' + esc(t) + '</div>').join('') + '</div>' +
        '<div>The zip will have the other ' + esc(plural(Z.files.length, 'logo')) + '. Fill the blanks in first, or download without them.</div></div>' +
        '<div class="modal-f"><button class="btn" data-act="bdLogoZipFill" data-fid="bd-logos-zip-fix">Fill them in</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button>' +
        '<button class="btn primary" data-act="bdLogoZipGo" data-board="' + esc(bk) + '" data-fid="bd-logos-zip-go">Download ' + esc(plural(Z.files.length, 'logo')) + '</button></div>');
      return;
    }
    UI.closeModal();
    return Act.bdZip({ dataset: { logos: bk } });
  },
  bdLogoZipGo(el) { return Act.bdLogoZip(el, true); },
  bdLogoZipFill() { UI.closeModal(); UI.goTo({ tab: 'e-schools', ui: { schShow: 'needs', schPick: '', schChip: 'all' } }); },
  async bdZip(el) {
    const logos = el.dataset.logos || '';  // Q-043: a board's logos
    if (logos) { const bd = (App.M.boards || []).find(b => b.key === logos); if (!bd) return; }
    const sport = logos ? '' : el.dataset.sport || '', ev = sport || logos ? null : App.M.eventByKey[el.dataset.event]; if (!ev && !sport && !logos) return;  // Q-014: a sport's set
    const unsaved = logos ? /^(Schools|Events|Boards)\u0001/ : /^(Event Files|Events|Boards|Board Buttons)\u0001/;  // Q-043: the logos zip reads Library › Schools
    if ([...Store.pending.keys()].some(k => unsaved.test(k))) { UI.toast('Save first: the zip is made from what’s saved.', 'err', 7000); return; }
    if (App.tmp.bdZipBusy) return; App.tmp.bdZipBusy = true;
    const busy = UI.toast('Making the zip in Google Drive…', '', 120000);
    let r; try { r = await Api.boardZip(logos ? { logos } : sport ? { sport } : { event: ev.key, button: el.dataset.button || '', system: el.dataset.system || '' }); } catch (e) { App.tmp.bdZipBusy = false; if (busy) busy.remove(); UI.toast(String((e && e.message) || e), 'err', 10000); return; }
    App.tmp.bdZipBusy = false; if (busy) busy.remove();
    const parts = (r && r.parts) || [], sk = (r && r.skipped) || [], notes = (r && r.notes) || [];
    const where = logos ? C.boardLogoWhere(C.boardLogos(App.M, logos)) : '', eng = App.M.boardByKey[el.dataset.system];  // Q-172 step 2: an Engine has no Daktronics buttons
    const ndi = eng && eng.kind === 'NDI Playback Engine' ? eng.name : '';
    UI.modal('<div class="modal-h"><div class="modal-t">Download for the board' + (logos ? ' › Logos' : '') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-bd-zipwin>' +
      (logos ? '<p style="margin:0" data-bd-zip-logos>' + esc(plural(r.files || 0, 'logo')) + ', named by their Shorthand codes in one Logos folder (ROW.png), as saved. Copy the zip to the board’s computer, unzip, put the logos in ' + esc(where) + ', then tick In the folder for each school on the Logos part.</p>' : '') +
      (logos ? '' : '<p style="margin:0">' + esc(plural(r.files || 0, 'file')) + ', named in play order' + (parts.length > 1 ? ', in ' + parts.length + ' zips (Google holds up to 45 MB in one)' : '') + '. Copy the zip' + (parts.length > 1 ? 's' : '') + (ndi ? ' to ' + esc(ndi) + '’s computer, unzip, load each file, then ' : ' to the Daktronics computer, unzip, load each file on its Daktronics button, then ') + (sport ? 'mark the set loaded' : 'tick Loaded') + ' here.</p>') +
      parts.map(p => p.url ? '<p style="margin:0"><a class="btn primary" href="' + esc(p.url) + '" target="_blank" rel="noopener" data-bd-zip-link>' + icon('down', 'ico-sm') + 'Download ' + esc(p.name) + '</a></p>'
        : '<div data-bd-zip-names><b>' + esc(p.name) + '</b><ol class="muted" style="margin:4px 0 0;padding-left:16px">' + (p.names || []).map(n => '<li>' + esc(n) + '</li>').join('') + '</ol></div>').join('') +
      (r.demo ? '<p class="muted" style="margin:0">The preview has no Google Drive: the app saves this zip in ' + esc(r.where || 'the event’s folder') + ' and downloads it.</p>' : r.where ? '<p class="muted" style="margin:0">Saved in ' + esc(r.where) + '.</p>' : '') +
      (notes.length ? '<div class="note" data-bd-zip-notes><b>Turned into PNGs:</b><ul style="margin:4px 0 0;padding-left:16px">' + notes.map(n => '<li>' + esc(n.name) + ' ' + esc(n.why) + '</li>').join('') + '</ul></div>' : '') +  // Q-043
      (sk.length ? '<div class="note warn" data-bd-zip-skip><b>Not in the zip:</b><ul style="margin:4px 0 0;padding-left:16px">' + sk.map(s => '<li>' + esc(s.name) + ': ' + esc(s.why) + (s.url ? ' (<a href="' + esc(s.url) + '" target="_blank" rel="noopener">open in Drive</a>)' : '') + '</li>').join('') + '</ul></div>' : '') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>');
  },
  /** The head's … (no buttons yet): No board work after all. */
  bdSecMore(el) { UI.pop(el, '<button data-act="bdClearPop" data-event="' + esc(el.dataset.event) + '" data-fid="bd-clear">No board work after all</button>'); },
  bdClearPop(el) { UI.closePop(); Act.bdClear(el); },
  /** Add a button… (3078): one window: the name on the button, then where it comes from; the main button follows the pick. */
  bdAddBtn(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return;
    const one = C.boardStillsOnly(App.M, ev), what = App.tmp.bdWhat === 'video' ? 'video' : 'still';  // Q-054 (decision K): a gym board takes a still or a video
    let from = App.tmp.bdFrom || 'computer'; if (one && from === 'link') from = 'computer';
    const ch = (v, l, hint) => '<label class="check bd-from"><input type="radio" name="bdFrom" value="' + v + '" data-change="bdFromPick"' + (from === v ? ' checked' : '') + '><span><b>' + l + '</b><br><span class="muted">' + hint + '</span></span></label>';
    const wh = (v, l, hint) => '<label class="check bd-from"><input type="radio" name="bdWhat" value="' + v + '" data-change="bdWhatPick"' + (what === v ? ' checked' : '') + '><span><b>' + l + '</b><br><span class="muted">' + hint + '</span></span></label>';
    const bd = one ? App.M.boardByKey[ev.boardKey] : null;
    UI.modal('<div class="modal-h"><div class="modal-t">Add media to ' + esc(ev.name) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-bd-addwin="' + esc(ev.key) + '"' + (one ? ' data-bd-one' : '') + '>' +
      '<label class="field">Name<input id="bdaName" class="inp" maxlength="60" placeholder="Senior night" autofocus></label>' +
      (one ? '<p class="muted" style="margin:0" data-bd-one-why>The ' + esc(bd.name) + ' plays one file per Daktronics button: the machine there copies it to its Daktronics button.</p>' +
        '<div class="stack" role="radiogroup" aria-label="What it is" style="gap:8px">' +
          wh('still', 'A still', 'One picture. A slide deck is a slideshow: it never goes to Daktronics.') +  // Q-070: no slide of a deck as a still
          wh('video', 'A video', 'An MP4 or MOV.') + '</div>' : '') +
      '<div class="stack" role="radiogroup" aria-label="Where it comes from" style="gap:8px">' +
        ch('computer', 'From this computer', one ? 'One file, up to 10 MB.' : 'Pictures, a video or a slide deck, up to 10 MB each. Several pictures at once make a slideshow.') +
        ch('drive', 'From Google Drive', 'Paste the file’s link: it stays where it is in your Drive.') +
        (one ? '' : ch('link', 'A link', 'Google Slides, Canva or any web page (https://…).')) + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdAddGo" data-event="' + esc(ev.key) + '" data-fid="bd-add-go">' + BOARD.addWord(from) + '</button></div>');
  },
  /** "Open the Board in the Library" / "Media in the Library" from an event's page (3081): the Library's tab, on this game. */
  libOpen(el) { const ev = App.M.eventByKey[el.dataset.event]; if (ev) { App.ui.boardKey = ev.key; if ((el.dataset.tab || 'board') === 'board') App.ui.boardGrid = false; if ((el.dataset.tab || 'board') === 'e-library') { App.ui.libF = { game: ev.key }; App.ui.libKind = 'all'; } } UI.goTo({ tab: el.dataset.tab || 'board' }); },  // bug-check: Media in the Library opens on this game; R-179: filtered to it
  bdFromPick(el) { App.tmp.bdFrom = el.value; const b = $('[data-fid="bd-add-go"]'); if (b) b.textContent = BOARD.addWord(el.value); },
  bdWhatPick(el) { App.tmp.bdWhat = el.value; },
  bdAddGo(el) {
    const ev = App.M.eventByKey[el.dataset.event]; if (!ev) return; const name = C.cleanText(($('#bdaName') || {}).value || '').slice(0, 60), one = C.boardStillsOnly(App.M, ev);
    const from = one && App.tmp.bdFrom === 'link' ? 'computer' : App.tmp.bdFrom || 'computer', what = one ? (App.tmp.bdWhat === 'video' ? 'video' : 'still') : '';
    UI.closeModal();
    if (from === 'computer') return Act.bdAttach({ dataset: { event: ev.key, button: name, what } });
    if (one) return Act.bdDriveOne(ev, name, what);
    return Act.efLink({ dataset: { event: ev.key, kind: 'Board', button: name } });
  },
  /** Q-054: a gym board's From Google Drive: a Drive file only (the machine there can't play a web page). */
  async bdDriveOne(ev, name, what) {
    const sent = typeof SEND !== 'undefined' ? SEND.take() : '';  // R-113 part 1: a link sent to the app is already in the box
    const url = await UI.prompt(name ? 'Link for the media “' + name + '”' : 'Link for the media', what === 'video' ? 'Paste the link of the video in Google Drive. It stays where it is.' : 'Paste the link of the picture in Google Drive. It stays where it is.', sent, 'Link it');
    if (url === null || url === undefined) return;
    const u = String(url).trim();
    if (!/^https:\/\/(drive|docs)\.google\.com\//i.test(u) || !C.driveFileId(u) || /\/folders\//i.test(u)) { UI.toast('Paste a Google Drive file link.', 'err'); return; }
    if (/docs\.google\.com\/(document|spreadsheets|forms|presentation)\//i.test(u)) { UI.toast(what === 'video' ? 'That isn’t a video: paste a video’s Drive link.' : /\/presentation\//i.test(u) ? BOARD.notStill : 'That isn’t a picture: paste a picture’s Drive link.', 'err', 8000); return; }  // Q-054 bug-check; Q-070: a deck is never a still
    const r = await FILES.save({ url: u, kind: 'Board' }); if (!r) return;
    if (C.slideDeckLike({ url: r.url, name: r.name, mime: r.mime })) { UI.toast(BOARD.notStill, 'err', 8000); return; }  // Q-070: a .pptx in Drive too
    if (App.M.eventByKey[ev.key]) Act._efAdd(App.M.eventByKey[ev.key], 'Board', Object.assign({}, r, { button: name }));
  },
  /** Attach a button… / Add files… (1897): one or more files from this computer. Several at once are one button (a slideshow), in name order. */
  bdAttach(el) {
    const what = el.dataset.what || '';  // Q-054: a gym board's still or video: one file, of that kind
    App.tmp.bd = { event: el.dataset.event, button: el.dataset.button || '', what };
    const i = BOARD.fileInput('bdFiles');
    i.multiple = !what; i.accept = what === 'video' ? '.mp4,.mov' : what === 'still' ? 'image/*,.heic,.heif,.pdf' : 'image/*,.heic,.heif,.mp4,.mov,.ppt,.pptx,.pdf';
    i.click();
  },
  async bdFiles(el) {
    const want = App.tmp.bd || {}, fs = Array.from(el.files || []).slice(0, want.what ? 1 : Infinity); el.value = ''; App.tmp.bd = null; if (!fs.length) return;
    if (want.what && !(want.what === 'video' ? /\.(mp4|mov)$/i.test(fs[0].name) : /\.(png|jpe?g|gif|webp|bmp|heic|heif|pdf)$/i.test(fs[0].name))) { UI.toast(want.what === 'video' ? 'That isn’t a video: pick an MP4 or MOV.' : /\.(mp4|mov|m4v|avi|webm)$/i.test(fs[0].name) ? 'That’s a video: pick A video for it.' : /\.(pptx?|ppsx?|odp|key)$/i.test(fs[0].name) ? BOARD.notStill : 'That isn’t a picture: pick one.', 'err', 8000); return; }  // Q-054; Q-070: a deck is never a still
    const ev0 = App.M.eventByKey[want.event]; if (!ev0) return;
    const own = f => String(f.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    fs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    let label = want.button;
    if (!label && fs.length > 1) {
      const st = C.boardSlideStem(own(fs[0]));
      label = await UI.prompt('One slideshow for ' + fs.length + ' files', 'The label for this slideshow. The Engine plays the pictures in order, by file name; a slideshow never goes to Daktronics.', st || own(fs[0]) || 'Slideshow', 'Add');
      if (label === null || label === undefined) return;
      label = C.cleanText(label).slice(0, 60) || 'Slideshow';
    }
    const got = [];
    for (let i = 0; i < fs.length; i++) {
      const d = await FILES.read(fs[i]); if (!d) continue;
      const r = await FILES.save({ year: ev0.row['School Year'] || App.M.year, event: ev0.key, date: ev0.date, name: ev0.name, kind: 'Board', mime: d.mime, data: d.data, own: own(fs[i]) }, fs.length > 1 ? 'Saving ' + (i + 1) + ' of ' + fs.length + ' in Google Drive…' : '');
      if (r) got.push(Object.assign({}, r, { name: C.officeKind(d.mime, fs[i].name) === 'slides' ? String(fs[i].name).trim() : own(fs[i]) || r.name, deck: C.officeKind(d.mime, fs[i].name) === 'slides', own: own(fs[i]), mime: d.mime || '' }));  // 2.77.0 (R-93): a deck keeps its .pptx so Slides to pictures… knows it
    }
    const ev = App.M.eventByKey[ev0.key]; if (!ev) { if (got.length) UI.toast('That event is gone. The files are in Google Drive.', 'err'); return; }
    if (!got.length) return;
    const used = [], rows = got.filter(r => !Store.rows('Event Files').some(x => x['Event Key'] === ev.key && r.id && x['Drive ID'] === r.id)).map(r => {
      const k = H.newKey('Event Files', used); used.push(k);
      return C.eventFileRow({ key: k, year: ev.row['School Year'] || App.M.year, event: ev.key, kind: 'Board', name: r.name, link: r.url || '', driveId: r.id || '', mime: r.mime || '', now: App.now(), button: label || (r.deck ? r.own : undefined) });
    });
    if (!rows.length) { UI.toast('Those files are already on this ' + (ev.independent ? 'game' : 'event') + '.', 'err'); return; }
    Store.commit((label ? 'Media ' + label : 'Add media') + ': ' + ev.name, tx => rows.forEach(r => tx.put('Event Files', r)));
    const deck = rows.length === 1 && C.slideDeckLike({ name: rows[0].Name });
    if (deck && C.boardSlidesAuto(App.M.settings)) { UI.toast('Added. It’s a slide deck: saving it and making a picture of each slide…', '', 6000); Act._bdSlidesAuto(ev.key, rows[0]['File Key']); return; }  // 2.81.0 (2006)
    UI.toast(rows.length > 1 ? plural(rows.length, 'file') + ' in the media “' + (label || rows[0].Button) + '”. Save to keep them.' : deck ? 'Added. It’s a slide deck: save, then press Slides to pictures… to make one picture per slide.' : 'Added. Save to keep it.', '', deck ? 10000 : 7000);
  },
  /** 2.77.0 (R-93, 2006–2009): Slides to pictures…: the server makes a PNG of each slide in the event's folder; the button's deck row comes off and
   * one row per picture goes on under the same label (a slideshow, none Loaded). One Undo puts the deck back; the pictures stay in Drive. */
  bdSlides(el) { return Act._bdSlidesRun(el.dataset.event, el.dataset.key, { confirm: true }); },
  /** 2.81.0 (your Change on 2006): Convert when attached: save, then make the pictures without asking (the tick is on the Board part). */
  async _bdSlidesAuto(evKey, fileKey) {
    if (!C.boardSlidesAuto(App.M.settings) || App.readOnly()) return false;
    if (Store.pending.size) { await App.save(); if (Store.pending.size) return false; }
    await Act._bdSlidesRun(evKey, fileKey, { confirm: false }); return true;
  },
  async _bdSlidesRun(evKey, key, o) {
    const ev0 = App.M.eventByKey[evKey], row0 = Store.get('Event Files', key); if (!ev0 || !row0) return;
    if (App.tmp.bdSlidesBusy) { UI.toast('Still making the pictures for ' + App.tmp.bdSlidesBusy + '.', 'err'); return; }
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0)) { UI.toast('Save first: the app reads the deck saved on the event.', 'err', 8000); return; }
    const bd0 = C.boardFitPlace(App.M, ev0), bsz = bd0 && bd0.kind === 'Board' ? C.boardSize(bd0) : null;  // R-94 part 2b (3492): at the board's size when it has one
    // Q-070 (his words, Dec 4: "Use one slide as a still needs to be axed"): where only Daktronics plays, a deck stays on the game as a slideshow, never one slide of it
    if (C.boardStillsOnly(App.M, ev0)) { UI.toast('Only Daktronics plays at the ' + ((App.M.boardByKey[ev0.boardKey] || {}).name || 'board') + ', and a slideshow never goes to it: ' + (row0.Name || 'the deck') + ' stays on this game, not playing.', '', 9000); return; }
    const ok = !o.confirm || await UI.confirm('Slides to pictures','The app makes one picture (' + (bsz ? 'JPG, ' + bsz.w + ' × ' + bsz.h + ', the ' + bd0.name + '’s size' : 'PNG, 1600 pixels wide') + ') of each slide of ' + (row0.Name || 'the deck') + ' in this ' + (ev0.independent ? 'game' : 'event') + '’s folder in Google Drive, and turns the media “' + (row0.Button || row0.Name) + '” into a slideshow of them, in slide order. The deck stays in Drive. About a second a slide; up to ' + C.SLIDES_MAX + ' slides.', 'Make the pictures');
    if (!ok) return;
    // R-168 (3006–3010): a window with a bar and the list of what really happened, over short server calls (Start, Part, Finish).
    App.tmp.bdSlidesBusy = row0.Button || row0.Name;
    const s = SLW.open({ deck: row0.Name || 'the deck', label: row0.Button || row0.Name });
    let job = '', fin = null, err = '';
    try {
      const st = await Api.boardSlidesStart({ event: ev0.key, file: key });
      if (st.error || st.message) throw new Error(st.error || st.message);
      job = st.job; Object.assign(s, { n: st.n, slides: st.slides, where: st.where, folderUrl: st.folderUrl || '', label: st.label || s.label, deck: st.deck || s.deck, attach: st.attach || '', deckId: st.deckId || '', ver: st.ver || '' });
      s.steps.push(C.slidesStepWords('open', { deck: s.deck, slides: st.slides, n: st.n }), C.slidesStepWords('folder', { where: st.where }));
      s.state = 'pics'; s.t0 = performance.now(); SLW.draw();
      const size = st.size && st.size.w ? st.size : null;
      while (s.done < s.n && !s.cancel) {
        const p = await Api.boardSlidesPart(size ? { job, from: s.done, raw: true } : { job, from: s.done });
        if (p.error || p.message) throw new Error(p.error || p.message);
        if (size && p.shots) {  // R-94 part 2b (3492): each slide drawn here at the board's size (black sides for a deck of another shape), then kept
          for (const sh of p.shots) {
            if (s.cancel) break;
            const jpg = await BOARD.drawFit(sh.data, 'image/png', size, 'fit'), r = await Api.boardSlidesPut({ job, i: sh.i, data: jpg });
            if (r.error || r.message) throw new Error(r.error || r.message);
            s.pics.push(r.pic); s.done++; s.steps.push(C.slidesStepWords('pic', { i: s.done })); s.ms = performance.now() - s.t0; SLW.draw();
          }
          if (!p.shots.length) break;
          continue;
        }
        (p.pics || []).forEach(x => { s.pics.push(x); s.done++; s.steps.push(C.slidesStepWords('pic', { i: s.done })); });  // bug-check: kept here too, so a failed Finish still puts them on the button
        s.ms = performance.now() - s.t0; SLW.draw();
        if (!(p.pics || []).length) break;
      }
    } catch (e) { err = e.message || String(e); }
    if (job) { try { fin = await Api.boardSlidesFinish({ job, cancel: s.cancel || !!err }); if (fin && (fin.error || fin.message)) { err = err || fin.error || fin.message; fin = null; } } catch (e) { err = err || e.message || String(e); } }
    App.tmp.bdSlidesBusy = '';
    if (!fin && s.pics.length) fin = { pics: s.pics, where: s.where, slides: s.slides, more: Math.max(0, s.slides - s.pics.length), shortcut: false, trashed: 0 };  // Finish failed: the pictures made are still in Drive
    const pics = (fin && fin.pics) || [];
    if (fin && fin.trashed) s.steps.push(C.slidesStepWords('old', { n: fin.trashed }));
    if (fin && fin.shortcut) s.steps.push(C.slidesStepWords('shortcut'));
    if (s.cancel && pics.length < s.n) s.steps.push({ t: C.slidesStepWords('stopped', { n: pics.length, total: s.n }) });
    const ev = App.M.eventByKey[ev0.key], row = Store.get('Event Files', key);
    if (!pics.length) { SLW.end('error', err || (s.cancel ? 'Stopped before any picture was made. Nothing changed.' : 'No slide was turned into a picture. Try again.')); return; }
    if (!ev || !row) { SLW.end('error', 'The media changed while the pictures were made. ' + plural(pics.length, 'picture') + ' are in Google Drive: ' + (s.where || 'the event’s folder') + '.'); return; }
    const used = [], keys = pics.map(() => { const k = H.newKey('Event Files', used); used.push(k); return k; });
    const sw = C.slideshowRows(row, pics, keys, App.now(), { deck: s.deckId, attach: s.attach, slides: s.slides, ver: s.ver }, Store.rows('Event Files'));  // Q-078: every copy of the deck on this media comes off; R-176 3a: each picture remembers its slide (contract 10); 3b: and the deck's version and each render's hash
    Store.commit('Slides to pictures: ' + sw.label, tx => { sw.del.forEach(k => tx.del('Event Files', k)); sw.put.forEach(x => tx.put('Event Files', x)); });
    s.steps.push(C.slidesStepWords('button', { label: sw.label, n: sw.put.length })); s.label = sw.label; s.made = sw.put.length;
    const more = fin.more || 0, whyShort = err ? ' (then: ' + err + ')' : s.cancel ? ' (you stopped it)' : ' (Google stopped there)', where = 'In ' + (fin.where || 'the event’s folder') + (fin.shortcut ? ', with a shortcut to the deck' : '') + '. Save to keep them.';
    // 5-second test (R-168): a part result leads with what is missing and what to do, in the Needs you look
    if (more) SLW.end('part', 'Only ' + sw.put.length + ' of ' + fin.slides + ' slides are pictures' + (s.cancel && !err ? ' (you pressed Cancel)' : whyShort) + '. They’re in the media “' + sw.label + '”; add the other ' + more + ' with Add files… on that media. ' + where);
    else SLW.end(err ? 'part' : 'done', plural(sw.put.length, 'picture') + ' in the media “' + sw.label + '”. ' + where + (err ? ' The app couldn’t finish tidying up (' + err + '): the older pictures of this deck, if any, are still in the folder.' : ''));
  },
  /** R-168: the window's Cancel stops after the pictures in flight; Done closes it (with Undo on its message). */
  slwCancel(el) { const s = SLW.st; if (!s || s.state === 'end') { UI.closeModal(); return; } s.cancel = true; SLW.draw(); },
  slwDone() {
    const s = SLW.st; UI.closeModal(); SLW.st = null;
    if (s && s.made) UI.toast(s.doneMsg || plural(s.made, 'picture') + ' in the media “' + s.label + '”. Save to keep them.', '', 8000, { label: 'Undo', run: () => Store.undoStep() });  // R-86: its own words
  },
  /** A new board: its name (and the venue it's at), and what uses it (then, in the same Undo step). Returns its key, or '' when cancelled. */
  async _bdNewBoard(venue, then, label) {
    const name = await UI.prompt('New board', 'The board’s name, as you call it (Stadium Daktronics board, say).' + (venue ? ' It goes at ' + venue + '; change that in Settings › General › Playback Systems.' : ''), '', 'Add board');
    if (name === null || name === undefined || !String(name).trim()) return '';
    const k = H.newKey('Boards');
    Store.commit(label || 'Add board: ' + String(name).trim(), tx => { tx.put('Boards', C.boardRow({ key: k, name, venue: venue || '', now: App.now() })); if (then) then(tx, k); });
    return k;
  },
  bdNewBoard() { Act._bdNewBoard(''); },
  bdSet(el) {
    const k = el.dataset.k; let v = el.value; if (k === 'Name') { v = C.cleanText(v).slice(0, 60); if (!v) { UI.toast('A board needs a name.', 'err'); UI.render(true); return; } }
    if (k === 'How-to Video') { v = v.trim(); if (v && !/^https:\/\/\S+$/i.test(v)) { UI.toast('Paste the video’s link (it starts with https://).', 'err'); UI.render(true); return; } }  // R-96
    Store.commit('Edit board', tx => tx.patch('Boards', el.dataset.key, { [k]: v }));
  },
  /** R-94 part 1 (3488): Picture size from its two boxes; both filled with whole numbers saves "1920x1080", both blank clears it, one box alone waits. */
  bdSize(el) {
    const k = el.dataset.key, b = App.M.boardByKey[k]; if (!b) return;
    const box = d => $('[data-change="bdSize"][data-key="' + H.css(k) + '"][data-dim="' + H.css(d) + '"]'), w = String((box('w') || {}).value || '').trim(), h = String((box('h') || {}).value || '').trim();
    if (!w && !h) { if (String(b.row['Picture Size'] || '')) Store.commit('No picture size: ' + b.name, tx => tx.patch('Boards', k, { 'Picture Size': '' })); return; }
    if (!w || !h) return;  // the other box is next
    const v = C.boardSizeValue(w, h);
    if (!v) { UI.toast('A picture size is two whole numbers from 16 to 20000 (1920 × 1080, say).', 'err'); UI.render(true); return; }
    if (v !== String(b.row['Picture Size'] || '')) Store.commit('Picture size ' + v.replace('x', ' × ') + ': ' + b.name, tx => tx.patch('Boards', k, { 'Picture Size': v }));
  },
  bdSetActive(el) { Store.commit((el.checked ? 'In use: ' : 'Not in use: ') + ((App.M.boardByKey[el.dataset.key] || {}).name || 'board'), tx => tx.patch('Boards', el.dataset.key, { Active: el.checked })); },
  bdDelBoard(el) { const b = App.M.boardByKey[el.dataset.key]; if (!b) return; Store.commit('Remove board: ' + b.name, tx => tx.del('Boards', b.key)); UI.toast(b.name + ' removed.', '', 5000, { label: 'Undo', run: () => Store.undoStep() }); },
  async bdSeason(el) {
    const k = el.dataset.k; let v = el.value;
    if (k === 'Board Key' && v === '__new') { const cur = Store.get('Board Buttons', el.dataset.key) || {}, bk = el.dataset.key; el.value = cur['Board Key'] || ''; await Act._bdNewBoard('', (tx, nk) => tx.patch('Board Buttons', bk, { 'Board Key': nk }), 'Edit recurring media'); return; }
    if (k === 'Season From' || k === 'Season To') { const md = C.sponsorMd(v); if (v.trim() && !md) { UI.toast('Type a month and day, like 08-15 or Aug 15.', 'err'); UI.render(true); return; } v = md; }
    if (k === 'Label') { v = C.cleanText(v).slice(0, 60); if (!v) { UI.toast('Media needs a name.', 'err'); UI.render(true); return; } }
    if (k === 'Event Types') v = C.sponsorTypes(v).join('; ');
    if (k === 'File It Plays') { v = v.trim(); if (v && !C.courierFileNameOk(v)) { UI.toast('That can’t be a file name on the board computer: no \\ / : * ? " < > |, and not ending in a dot or space.', 'err', 8000); UI.render(true); return; } }  // Q-055
    Store.commit('Edit recurring media', tx => tx.patch('Board Buttons', el.dataset.key, { [k]: v }));
  },
  bdSeasonLoaded(el) { const y = App.M.year; Store.commit((el.checked ? 'Loaded this year: ' : 'Not loaded: ') + ((Store.get('Board Buttons', el.dataset.key) || {}).Label || 'button'), tx => tx.patch('Board Buttons', el.dataset.key, { 'Loaded For': el.checked ? y : '' })); },
  bdDelSeason(el) { const r = Store.get('Board Buttons', el.dataset.key); if (!r) return; Store.commit('Remove recurring media: ' + r.Label, tx => tx.del('Board Buttons', r['Button Key'])); UI.toast(r.Label + ' removed. The file stays in Google Drive.', '', 5000, { label: 'Undo', run: () => Store.undoStep() }); },
  // R-180 part 2 (3868): Attach / Link a recurring button… left Settings › Places; Add to the set… on a sport does it (bdSetAdd).
  /** + New board event (1864): an event with nothing but board work. */
  bdNew() {
    const M = App.M, types = Object.keys(M.types).filter(t => M.types[t].board);
    if (!types.length) { UI.toast('Add an event type with Staffing Unstaffed first: Settings › Crews › Event types.', 'err', 7000); return; }
    const d = C.nextOpenDate(M, M.now.slice(0, 10));  // 2.104.0 (R-121 part 3): the next date with nothing on it (was the 15th of the picked month)
    UI.modal('<div class="modal-h"><div class="modal-t">New unstaffed event</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack">' +
      '<p class="muted" style="margin:0;font-size:13px">For something with nothing but board work, like a group whose media you loaded plays on the playback system. For a game or crew event, open it and use Add board work… under Board.</p>' +
      '<label class="field">Name<input id="bdnName" class="inp" placeholder="Drumline showcase" autofocus></label>' +
      '<div class="grid-2"><label class="field">Date<input id="bdnDate" class="inp" type="date" value="' + esc(d) + '"></label>' +
      '<label class="field">Type<select id="bdnType" class="sel">' + types.map(t => opt(t, t, types[0])).join('') + '</select></label>' +
      '<label class="field">Starts <span class="hint">Optional</span><input id="bdnStart" class="inp" type="time"></label><label class="field">Ends <span class="hint">Optional</span><input id="bdnEnd" class="inp" type="time"></label>' +
      '<label class="field">Venue<select id="bdnVenue" class="sel">' + opt('', 'Choose a venue', '') + Views.events.venues('').map(x => opt(x, x, '')).join('') + '</select></label>' +
      '<label class="field">Board' + BOARD.boardPick(((M.boards || []).filter(b => b.active)[0] || {}).key || '', 'id="bdnBoard"').replace(opt('__new', 'New board…', ''), '') + '</label></div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="bdCreate">Add the unstaffed event</button></div>');
  },
  bdCreate() {
    const v = id => (($('#' + id) || {}).value || ''), M = App.M;
    const name = C.noLeadSym(v('bdnName')).trim(), date = v('bdnDate'), type = v('bdnType'), st = v('bdnStart'), en = v('bdnEnd');
    if (!name || !C.isDate(date)) { UI.toast('Add a name and a date.', 'err'); return; }
    const yr = M.yearRow;
    if (yr['First Day'] && yr['Last Day'] && (date < yr['First Day'] || date > yr['Last Day'])) { UI.toast(C.fmtDate(date, { year: true }) + ' is outside ' + M.year + '. Pick a date in this school year.', 'err'); return; }
    const ek = H.newKey('Events'), board = v('bdnBoard'), venue = v('bdnVenue');
    UI.closeModal();
    const rows = C.newEventRows(M, { name, type, date, start: C.isTime(st) ? st : '', end: C.isTime(en) ? en : '', home: '', away: '', venue }, { event: ek, shift: 'none' }, App.now());
    Store.commit('Add ' + name, tx => tx.put('Events', Object.assign(rows.event, { Board: board, 'Board Loaded': false, 'Broadcast Needed': false })));  // never a shift: board work only
    App.ui.boardKey = ek; if (PBS.on()) { App.ui.pbsGame = ek; PBS.st().unfold = 'game:' + ek; } App.rebuild(); App.persistUI(); UI.render();  // Q-172 step 4: it opens where he made it
    UI.toast(name + ' created. Add its media, and add who sends you the graphics under Contacts.', '', 8000);
  }
});
['bdLook', 'bdMarkAll', 'bdRemoveGo', 'bdRename', 'bdAttachPop', 'bdSlidesPop', 'bdRemovePop', 'bdClearPop', 'bdAddBtn', 'bdAddGo', 'bdSlides', 'bdRemove', 'bdAttach', 'bdFiles', 'bdAdd', 'bdClear', 'bdBoard', 'bdLoaded', 'bdButton', 'bdOnBoard', 'bdNewBoard', 'bdSet', 'bdSize', 'bdSetActive', 'bdDelBoard', 'bdSeason', 'bdSeasonLoaded', 'bdDelSeason', 'bdNew', 'bdCreate',
  'bdSetAdd', 'bdSetGo', 'bdSetFile', 'bdSetMore', 'bdSetRename', 'bdSetPlays', 'dakDone', 'bmapUndo', 'bmapKeep', 'bdSetReplace', 'bdSetRemove', 'bdSetDates', 'bdSetDatesGo', 'bdSetSchool', 'bdSetSchoolGo', 'bdLogoTick', 'bdLogoFolder'].forEach(a => EDIT_ACTS.add(a));  // R-180 part 2

/* ---------------- R-96 (row 24g): Email the buttons… A reminder to whoever pushes the board's buttons (Settings › General › Playback Systems ›
 * Who pushes it, or anyone in People › Contacts for this one send): the buttons in order, the board's how-to video and who sends the graphics.
 * From you, you in Cc, only on your press of Send; Send me a test goes to you only. The page sends a Contact Key; the server finds the address. */
const BMAIL = {
  html(evKey) {
    const M = App.M, t = App.tmp.bm || {}, sp = t.sport ? C.boardSportById(M, t.sport) : null;  // Q-014: a sport's set
    const ev = sp ? null : M.eventByKey[evKey] || (M.boardEvents || []).find(e => e.key === evKey); if (!ev && !sp) return '';
    const mail = sp ? C.boardSetEmail(M, sp, { to: t.to }) : C.buttonEmail(M, ev, { to: t.to, system: t.system }), body = t.edited ? t.body : mail.body, again = !!t.again && !!mail.sent;
    const title = sp ? sp.sport + '’s set' : ev.name, target = sp ? ' data-sport="' + esc(sp.id) + '"' : ' data-event="' + esc(ev.key) + '"';
    const people = C.buttonMailContacts(M);
    const toSel = '<select class="sel sm" data-change="bmTo" data-fid="bm-to" aria-label="To" style="min-width:200px">' + opt('', mail.pusher ? mail.pusher.name + ' (pushes the ' + (mail.board ? mail.board.name : 'board') + ')' : 'Pick someone', t.to || '') +
      people.filter(c => !mail.pusher || c.key !== mail.pusher.key).map(c => opt(c.key, c.name + (c.title ? ', ' + c.title : ''), t.to || '')).join('') + '</select>';
    const sentNote = mail.sent ? '<div class="note' + (again ? ' warn' : '') + '" data-bm-sent>Sent ' + esc(C.fmtStamp(mail.sent.at)) + ' to ' + esc(mail.sent.to) + '.' + (again ? ' Send it again?' : '') + '</div>' : '';
    const send = mail.sent && !again ? '<button class="btn" data-act="bmAgain" data-fid="bm-again">Send again…</button>' :
      '<button class="btn primary" data-act="bmSend"' + target + ' data-fid="bm-send"' + (mail.missing ? ' disabled title="' + esc(mail.missing) + '"' : '') + '>' + icon('mail', 'ico-sm') + (again ? 'Send again' : 'Send') + '</button>';
    return '<div class="modal-h"><div class="modal-t">Email the media: ' + esc(title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bm><p style="margin-top:0" class="muted">A reminder to whoever plays the media, from you, with you in Cc. Nothing goes until you press Send.</p>' + sentNote +
      (mail.missing ? '<div class="note bad" data-bm-why>' + esc(mail.missing) + '</div>' : '') +
      '<div class="fv-list"><div class="fv"><div class="fv-k">To</div><div class="fv-v">' + toSel + '</div><span></span></div><div class="fv"><div class="fv-k">Cc</div><div class="fv-v">You</div><span></span></div>' +
      '<div class="fv"><div class="fv-k">Subject</div><div class="fv-v" data-bm-subject>' + esc(mail.subject) + '</div><span></span></div></div>' +
      '<label class="field">Message <span class="muted ds-sm">(change it for this email only)</span><textarea class="inp" data-change="bmBody" data-fid="bm-body" rows="12" maxlength="' + C.BOARD_MAIL_MAX + '">' + esc(body) + '</textarea></label></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button><span class="grow"></span><button class="btn" data-act="bmSend" data-test="1"' + target + ' data-fid="bm-test" title="To you only">Send me a test</button>' + send + '</div>';
  },
  show() { const t = App.tmp.bm; if (t) UI.modal(BMAIL.html(t.event), { wide: true, tag: 'boardmail' }); }
};
Object.assign(Act, {
  bmOpen(el) {
    if (Store.pending.size) { UI.toast('Save first, so the email matches the Sheet.', 'err'); return; }
    App.tmp.bm = { event: el.dataset.event || '', sport: el.dataset.sport || '', system: el.dataset.system || '', to: '', body: '', edited: false, again: false };
    BMAIL.show();
  },
  bmTo(el) { const t = App.tmp.bm; if (!t) return; t.to = el.value; if (!t.edited) t.body = ''; BMAIL.show(); const s = $('#overlay [data-fid="bm-to"]'); if (s) s.focus(); },  // bug-check: the arrow keys keep stepping through the list
  bmBody(el) { const t = App.tmp.bm; if (!t) return; t.body = el.value; t.edited = true; },
  bmAgain() { const t = App.tmp.bm; if (!t) return; t.again = true; BMAIL.show(); },
  async bmSend(el) {
    const t = App.tmp.bm; if (!t || App.tmp.bmBusy) return;
    if (Store.pending.size) { UI.toast('Save first, so the email matches the Sheet.', 'err'); return; }
    const box = $('[data-fid="bm-body"]'); if (box && box.value !== box.defaultValue) { t.body = box.value; t.edited = true; }  // typed, then Send without leaving the box
    App.tmp.bmBusy = true; el.disabled = true;
    try {
      const res = await Api.buttonEmail({ year: App.viewYear, event: el.dataset.event || '', sport: el.dataset.sport || '', system: t.system || '', to: t.to, body: t.edited ? t.body : '', test: !!el.dataset.test, again: !!t.again });
      if (res.db) { Store.rebase(res.db, res.revision); App.rebuild(); }
      if (!el.dataset.test) t.again = false;
      if ($('#overlay')) BMAIL.show();
      UI.toast(res.message, res.demo ? '' : 'ok', 10000);
    } catch (e) { UI.toast('Couldn’t send it: ' + e.message, 'err', 10000); el.disabled = false; }
    finally { App.tmp.bmBusy = false; }
  }
});
['bmOpen', 'bmSend', 'bmAgain'].forEach(a => EDIT_ACTS.add(a));

/* R-109 part 3 (decisions 3053–3056): Board work these events usually have. One window for every coming event with no button whose twin last
 * year had some (Core.usualBoardWork over App.M.boardPast: the page holds one year, so the server sends last years' events with buttons).
 * Add the ticked buttons puts each label on its event with no file (like the roll-over's copies; one Undo); Not this year is remembered
 * (Settings › Usual Board Skipped: <year>, the app's own). Opened from Needs you and from the event's Board line (focus: that event). */
const BUSUAL = {
  list() { return C.usualBoardWork(App.M, App.M.boardPast); },
  html() {
    const t = App.tmp.bu || { tick: {} }, rows = BUSUAL.list(), n = rows.filter(u => t.tick[u.event] !== false).length;
    const head = '<div class="modal-h"><div class="modal-t">Board work these events usually have</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    if (!rows.length) return head + '<div class="modal-b"><div class="note" data-bu-none>No event is missing the board work it had last year.</div></div><div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Close</button></div>';
    const row = u => '<div class="row" data-bu-row="' + esc(u.event) + '" style="flex-wrap:nowrap;align-items:flex-start;gap:12px;padding:8px 0;border-top:1px solid var(--line)">' +
      '<input type="checkbox" data-change="buTick" data-event="' + esc(u.event) + '" data-fid="bu-tick-' + esc(u.event) + '"' + (t.tick[u.event] !== false ? ' checked' : '') + ' aria-label="Add this media to ' + esc(u.name) + '" style="margin-top:4px">' +
      '<div class="grow" style="min-width:0"><div><b>' + esc(u.name) + '</b> <span class="muted ds-sm">' + esc(C.fmtDate(u.date)) + '</span></div>' +
        '<div data-bu-labels>Media: ' + esc(u.labels.join(', ')) + '</div>' +
        '<div class="muted ds-sm">Last year: ' + esc(u.twin.name) + ', ' + esc(C.fmtDate(u.twin.date, { year: true })) + '</div>' +
        '<div style="margin-top:4px"><button class="btn sm" data-act="buSkip" data-event="' + esc(u.event) + '" data-fid="bu-skip-' + esc(u.event) + '" title="Stops asking about this event for the rest of the school year">Not this year</button></div></div></div>';
    return head + '<div class="modal-b stack" data-bu-window><p style="margin:0">Last year’s twin of each event (same sport, same school, near the same date) had media. Tick an event to add its media; you attach this year’s files later.</p>' +
      '<div data-bu-list>' + rows.map(row).join('') + '</div></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button><span class="grow"></span><button class="btn primary" data-act="buAdd" data-fid="bu-add"' + (n ? '' : ' disabled') + '>' + (n ? 'Add the media to ' + plural(n, 'event') : 'Add the ticked media') + '</button></div>';
  },
  show(focus) {
    UI.modal(BUSUAL.html(), { wide: true, tag: 'boardusual' });
    const el = focus && $('#overlay [data-fid="' + cssv(focus) + '"]'); if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus(); }
  },
  /** The grey line on an event's Board part (3054): "Last year: Senior Night Slideshow · Add it", or ''. */
  line(ev) {
    if (App.readOnly()) return '';
    const u = BUSUAL.list().find(x => x.event === ev.key); if (!u) return '';
    return '<div class="row" data-bu-line style="gap:8px;align-items:center"><span class="muted ds-sm">Last year’s ' + esc(u.twin.name) + ' had: ' + esc(u.labels.join(', ')) + '</span>' +
      '<button class="btn sm" data-act="buOpen" data-event="' + esc(ev.key) + '" data-fid="bu-line" title="Adds them as media to load; you attach this year’s files">Add last year’s media…</button></div>';  // 5-second test: a plain button, not "Add it…
  }
};
Object.assign(Act, {
  buOpen(el) {
    if (App.readOnly()) return;
    App.tmp.bu = { tick: {} };
    const k = el && el.dataset && el.dataset.event;
    if (k) BUSUAL.list().forEach(u => { App.tmp.bu.tick[u.event] = u.event === k; });  // from an event's line: only that event ticked
    BUSUAL.show(k ? 'bu-tick-' + k : '');
  },
  buTick(el) { const t = App.tmp.bu; if (!t) return; t.tick[el.dataset.event] = el.checked; BUSUAL.show('bu-tick-' + el.dataset.event); },
  buSkip(el) {
    const M = App.M, k = C.USUAL_BOARD_KEY + M.year, ev = M.eventByKey[el.dataset.event]; if (!ev) return;
    const keys = Object.keys(C.usualBoardSkipped(M.settings, M.year)); if (keys.indexOf(ev.key) < 0) keys.push(ev.key);
    Act._setting(k, keys.join(','), 'Not this year: board work on ' + ev.name);
    if ($('#overlay[data-tag="boardusual"]')) BUSUAL.show();
    const next = $('#overlay [data-change="buTick"]') || $('#overlay [data-fid="bu-add"]') || $('#overlay [data-act="closeModal"]'); if (next) next.focus();
  },
  buAdd() {
    const t = App.tmp.bu || { tick: {} }, M = App.M, rows = BUSUAL.list().filter(u => t.tick[u.event] !== false);
    App.tmp.bu = null; UI.closeModal();
    if (!rows.length) { UI.toast('Nothing ticked: no media added.'); return; }
    const used = [], now = App.now(); let nb = 0;
    const plan = rows.map(u => { const keys = u.labels.map(() => { const k = H.newKey('Event Files', used); used.push(k); return k; }); const r = C.usualBoardRows(M, u, { keys, now }); nb += r.files.length; return r; });
    const done = Store.commit('Add last year’s board work to ' + plural(rows.length, 'event'), tx => plan.forEach(r => {
      r.files.forEach(f => tx.put('Event Files', f));
      r.events.forEach(e => { if (tx.get('Events', e.key)) tx.patch('Events', e.key, e.fields); });
    }));
    const said = plural(nb, 'button') + ' added to ' + plural(rows.length, 'event') + ': attach this year’s files on the Board';
    if (done) IMPW.saved(said); else UI.toast(said + '.');  // one Undo, as Find dates' Set
  }
});
['buOpen', 'buSkip', 'buAdd', 'buTick'].forEach(a => EDIT_ACTS.add(a));

/* Q-022 (his plan, Dec 1): hype videos from the Hype Videos folder onto their laptop buttons. The page asks the server for the folder's videos
 * (names and dates only) once when the app opens and again when Library › Board opens (at most every 10 minutes); Core.hypeFound reads each name
 * and puts it on the button of its sport's set at its school's board. One check screen: each video → board › tab › button, ticked; a name the app
 * can't place waits on a Pick a sport… box (never a guess); Use N videos saves at once with Undo. On a hype button's card: the loading checklist,
 * whose last tick ticks Loaded, then Next: Email the buttons…. */
const HYPE = {
  busy: false,
  maybe() {
    const M = App.M; if (!M || HYPE.busy || App.readOnly() || typeof Api === 'undefined' || !Api.hypeVideos) return;
    const t = App.tmp.hype, board = App.ui.tab === 'board', now = Date.now();
    if (t && t.year === M.year && !(board && now - t.ms > 600000)) return;
    HYPE.look();
  },
  async look() {
    const M = App.M; HYPE.busy = true;
    const ticked = !!(App.tmp.hype && App.tmp.hype.copied && Object.keys(App.tmp.hype.copied).length);  // bug-check: a machine tick that goes away redraws too
    try {
      const r = await Api.hypeVideos({ year: M.year });
      App.tmp.hype = { year: M.year, files: (r && r.files) || [], folders: (r && r.folders) || [], from: (r && r.from) || '', message: (r && r.message) || '', copied: (r && r.copied) || {}, ms: Date.now() };
      const had = (App.M.hypeFound || []).length;
      App.rebuild();
      if (had || ticked || App.M.hypeFound.length || Object.keys(App.tmp.hype.copied).length) UI.render();  // Q-040 part 3a: a machine's Copied to the drive ticks too
    } catch (e) { App.tmp.hype = { year: M.year, files: [], folders: [], from: '', message: 'Couldn’t read the Hype Videos folder: ' + (e.message || e), ms: Date.now() }; }
    finally { HYPE.busy = false; }
  },
  /** The line on Library › Board when new videos wait: "2 new hype videos in Hype Videos · Check them…". */
  lead() {
    const f = (App.M.hypeFound || []).filter(x => !x.older); if (!f.length || App.readOnly()) return '';
    return '<div class="note warn row" data-hype-lead style="gap:8px;align-items:center;margin:0 0 12px"><span>' + esc(plural(f.length, 'new hype video')) + ' in your Hype Videos folder.</span><span class="grow"></span>' +
      '<button class="btn sm" data-act="hypeOpen" data-fid="hype-lead">Check them…</button></div>';
  },
  /** The pick box's choices: every place a hype video can go, then Leave it out. */
  opts(sel) {
    const T = C.hypeTargets(App.M, null, true), n = {};
    T.forEach(t => { n[t.pick] = (n[t.pick] || 0) + 1; });
    const word = t => t.pick + (n[t.pick] > 1 ? ' · ' + t.s.board.name : '');
    return '<option value="">Pick a sport…</option>' + T.slice().sort((a, b) => word(a).localeCompare(word(b))).map(t => '<option value="' + esc(t.id) + '"' + (sel === t.id ? ' selected' : '') + '>' + esc(word(t)) + '</option>').join('') +
      '<option value="-"' + (sel === '-' ? ' selected' : '') + '>Leave it out</option>';
  },
  adds(t) {
    const bd = t && t.s.board; if (!bd || !bd.fresh) return '';
    return ' <span class="muted ds-sm" data-hype-adds>(' + esc(bd.note) + ')</span>';
  },
  /** What he chose for each video: a target, null (left out) or undefined (no choice yet). */
  choice(x) {
    const t = App.tmp.hypeW || { tick: {}, pick: {} };
    if (x.target) return t.tick[x.id] === undefined ? (x.older ? null : x.target) : t.tick[x.id] ? x.target : null;
    const p = t.pick[x.id]; if (p === '-') return null; if (!p) return undefined;
    return C.hypeTargets(App.M, null, true).find(y => y.id === p) || undefined;
  },
  html() {
    const M = App.M, list = M.hypeFound || [], h = App.tmp.hype || {};
    const head = '<div class="modal-h"><div class="modal-t">' + esc(list.length ? plural(list.filter(x => !x.older).length || list.length, 'new hype video') + ' found' : 'Hype videos') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    if (!list.length) return head + '<div class="modal-b"><div class="note" data-hype-none>' + esc(h.message || (h.folders && h.folders.length ? 'Every video in the folder is in its media.' : 'No Hype Videos folder yet: pick it in Settings › General › Playback Systems.')) + '</div></div><div class="modal-f"><span class="grow"></span><button class="btn primary" data-act="closeModal">Close</button></div>';
    const use = list.filter(x => HYPE.choice(x)), wait = list.filter(x => HYPE.choice(x) === undefined).length;
    const row = x => {
      const ch = HYPE.choice(x), t = x.target;
      const where = t ? '<div data-hype-to>→ ' + esc(t.s.board.name + ' › ' + t.tab + ' › ' + t.label) + (t.button && t.button.driveId ? ' <span class="muted ds-sm">(new file in the media: reload it)</span>' : t.button ? '' : t.s.board.fresh ? HYPE.adds(t) : ' <span class="muted ds-sm">(new media in ' + esc(t.s.sport) + '’s set)</span>') + '</div>' +
          (x.older ? '<div class="muted ds-sm">Older: a newer video fits this media</div>' : '')
        : '<div class="muted ds-sm" data-hype-why>' + esc(x.why) + '</div><label class="field" style="margin-top:4px"><span class="sr-only">Where ' + esc(x.name) + ' goes</span><select class="sel sm" data-change="hypePick" data-id="' + esc(x.id) + '" data-fid="hype-pick-' + esc(x.id) + '">' + HYPE.opts((App.tmp.hypeW || { pick: {} }).pick[x.id] || '') + '</select></label>' +
          (ch && ch.s.board.fresh ? '<div>' + HYPE.adds(ch) + '</div>' : '');
      return '<div class="row" data-hype-row="' + esc(x.id) + '" style="flex-wrap:nowrap;align-items:flex-start;gap:12px;padding:8px 0;border-top:1px solid var(--line)">' +
        (t ? '<input type="checkbox" data-change="hypeTick" data-id="' + esc(x.id) + '" data-fid="hype-tick-' + esc(x.id) + '"' + (ch ? ' checked' : '') + ' aria-label="Use ' + esc(x.name) + '" style="margin-top:4px">' : '<span style="width:16px;flex:none"></span>') +
        '<div class="grow" style="min-width:0"><div style="overflow-wrap:anywhere"><b>' + esc(x.name) + '</b></div>' + where + '</div></div>';
    };
    return head + '<div class="modal-b stack" data-hype-window><p style="margin:0">From ' + esc((h.folders || []).map(f => f.name).join(' and ') || 'your Hype Videos folder') + '. Each goes in its sport’s media; the media keeps the laptop’s words. Untick one to leave it out.</p>' +
      '<div class="muted ds-sm" data-hype-counts>' + esc([use.length + ' to use', wait ? wait + ' waiting on your pick' : ''].filter(Boolean).join(' · ')) + '</div>' +
      '<div data-hype-list>' + list.map(row).join('') + '</div></div>' +
      '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="hypeUse" data-fid="hype-use"' + (use.length ? '' : ' disabled') + '>' + (use.length ? 'Use ' + plural(use.length, 'video') : 'Use the ticked videos') + '</button></div>';
  },
  show(focus) {
    UI.modal(HYPE.html(), { wide: true, tag: 'hype' });
    const el = focus && $('#overlay [data-fid="' + cssv(focus) + '"]'); if (el) el.focus();
  },
  /** Q-049: the hype video project a button's video belongs to, as a link back to it on Hype videos (one count per model). */
  project(b) {
    const M = App.M; if (!C.hypeButton(b)) return '';
    if (HYPE.linksFor !== M) { HYPE.linksFor = M; HYPE.links = C.hypeLinks(M); }
    const p = HYPE.links.byButton[b.key]; if (!p) return '';
    return '<div class="ds-sm" data-bd-hype-proj="' + esc(p.key) + '"><button class="linkish" data-act="hypeProjFrom" data-key="' + esc(p.key) + '" data-fid="bd-hp-' + esc(b.key) + '">Hype video project: ' + esc(p.name) + '</button></div>';
  },
  /** The loading checklist on a hype button's card (not loaded yet, a file on it). */
  steps(b) {
    const M = App.M; if (!C.hypeButton(b) || !b.driveId || b.loadedFor === M.year) return '';
    // Q-040 part 3a (decision L): Copied to the drive is ticked by the machine's report (then it can't be unticked by hand, and says so);
    // without a report it is his tick, for a machine with no courier yet. Button tested sets Loaded.
    const on = C.hypeSteps(M, b), ro = App.readOnly(), h = App.tmp.hype, cp = C.hypeCopied(h && h.year === M.year && h.copied && h.copied[b.board] ? h.copied[b.board][b.key] : null);
    return '<div class="bd-hype-steps row" data-hype-steps="' + esc(b.key) + '" style="gap:4px 12px;flex-wrap:wrap" role="group" aria-label="Loading ' + esc(b.label) + '">' + C.HYPE_STEPS.map((s, i) => {
      const mac = i === 0 && cp.on, tick = mac || on.indexOf(i) >= 0;
      return '<label class="check ds-sm"' + (i === 0 && cp.text ? ' title="' + esc(cp.text) + '"' : '') + '><input type="checkbox" data-change="hypeStep" data-key="' + esc(b.key) + '" data-i="' + esc(String(i)) + '" data-fid="hype-step-' + esc(b.key) + '-' + i + '"' +
        (tick ? ' checked' : '') + (ro || mac ? ' disabled' : '') + '>' + esc(i === 0 && cp.text ? cp.text : s) + '</label>';
    }).join('') + '</div>';
  }
};
Object.assign(Act, {
  hypeFolder(el) {
    const v = el.value.trim(), id = C.driveFolderId(v);
    if (v && !id) { UI.toast('Paste a Google Drive folder link.', 'err'); return; }
    Act._setting(C.hypeKey('folder', App.M.year), v, 'Hype Videos folder');
    App.save(false, true).then(() => HYPE.look()).catch(() => { /* the save chip says it */ });  // the server reads the folder from the Sheet
  },
  hypeOpen() { App.tmp.hypeW = { tick: {}, pick: {} }; if (!App.tmp.hype) HYPE.look().then(() => HYPE.show()); else HYPE.show(); },
  hypeTick(el) { const t = App.tmp.hypeW = App.tmp.hypeW || { tick: {}, pick: {} }; t.tick[el.dataset.id] = el.checked; HYPE.show(el.dataset.fid); },
  hypePick(el) { const t = App.tmp.hypeW = App.tmp.hypeW || { tick: {}, pick: {} }; t.pick[el.dataset.id] = el.value; HYPE.show(el.dataset.fid); },
  hypeUse() {
    const M = App.M, list = M.hypeFound || [];
    const picks = list.map(x => ({ item: x, target: HYPE.choice(x) })).filter(p => p.target !== undefined);
    App.tmp.hypeW = null; UI.closeModal();
    const plan = C.hypePlan(M, picks, App.now(), (t, u) => H.newKey(t, u)); if (!plan.puts.length && !plan.patches.length && !plan.skip.length) return;
    const used = []; plan.puts.forEach(r => { const k = H.newKey('Board Buttons', used); used.push(k); r['Button Key'] = k; });
    const sk = C.hypeKey('skip', M.year), skv = plan.skip.length ? C.hypeSkipValue(M, plan.skip) : '';
    const n = plan.puts.length + plan.patches.length;
    Store.commit('Hype videos into their media (' + n + ')', tx => {
      plan.boards.forEach(r => tx.put('Boards', r));
      plan.serves.forEach(s => tx.patch('Boards', s.key, { Serves: s.value }));
      plan.puts.forEach(r => tx.put('Board Buttons', r));
      plan.patches.forEach(p => tx.patch('Board Buttons', p.key, p.fields));
      if (skv) { if (tx.get('Settings', sk)) tx.patch('Settings', sk, { Value: skv }); else tx.put('Settings', { Setting: sk, Value: skv, Notes: '' }); }
    });
    const first = plan.used[0];
    const said = n ? plural(n, 'hype video') + ' on ' + (n === 1 ? 'its media' : 'their media') + (plan.skip.length ? ', ' + plan.skip.length + ' left out' : '') : plural(plan.skip.length, 'video') + ' left out';
    const sport = first ? C.boardSports(App.M).all.find(s => s.board.name === first.board && s.sport === first.sport) : null;
    IMPW.saved(said, { next: sport ? { label: 'Next: load ' + sport.sport + '’s set', run: () => UI.goTo({ tab: 'board', ui: { boardSport: sport.id, boardKey: '' }, to: '[data-bd-sport]' }) } : null });
  },
  hypeStep(el) {
    const M = App.M, b = (M.boardButtons || []).find(x => x.key === el.dataset.key); if (!b) return;
    const r = C.hypeStepsValue(M, b, +el.dataset.i, el.checked), k = C.hypeKey('steps', M.year);
    Store.commit((el.checked ? 'Ticked ' : 'Unticked ') + C.HYPE_STEPS[+el.dataset.i] + ': ' + b.label, tx => {
      if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: r.value }); else if (r.value) tx.put('Settings', { Setting: k, Value: r.value, Notes: '' });
      if (r.done) tx.patch('Board Buttons', b.key, { 'Loaded For': M.year });
    });
    if (!r.done) return;
    const s = C.boardSports(App.M).all.find(x => x.set.some(y => y.key === b.key));
    UI.toast(b.label + ' is loaded. Save to keep it.', '', 9000, [{ label: 'Undo', run: () => Store.undoStep() }].concat(s && !s.left && s.set.length ? [{ label: 'Next: Email the media…', run: () => App.save(false, true).then(() => Act.bmOpen({ dataset: { sport: s.id } })) }] : []));
  }
});
['hypeFolder', 'hypeOpen', 'hypeTick', 'hypePick', 'hypeUse', 'hypeStep'].forEach(a => EDIT_ACTS.add(a));
