/* Q-039 (Courier, part 2; decision D): this is Library › Engine now (it was Settings › General › Event feed), with each deck's Engine status;
 * machines are paired on their Playback machine rows in Settings › General › Playback Systems (MACH, below).
 * R-176 part 1b (row 24p): Settings › General › Event feed. The decks of board pictures for the Broadcast Engine on the stadium PC
 * (his decisions 1–8 of Nov 14, in the proposal "PiRaiders event feed"). The server publishes (gas/Feed.gs); this screen shows what it
 * did and holds his presses: Make the exchange folder, Share with the PC account… (decision 6: the app never shares by itself), Publish
 * now, Reset feed…, Turn off. After a save that changes board work the page asks the server to publish at once (afterSave below);
 * the timed job would find it within 1 to 15 minutes anyway (decision 4). The preview has no Drive: it says so. */
'use strict';

const FEED = {
  /** Library › Engine's body. The status is asked of the server once per visit (App.tmp.feed), and again after each press. */
  section() {
    const st = App.tmp.feed;
    if (!st && !App.tmp.feedAsk && !SetFind.building) { App.tmp.feedAsk = true; setTimeout(() => Act.feedCheck(), 0); }
    const what = '<p style="margin:0 0 12px">The app keeps a folder in your Drive with all the media of this school year as a checked deck of pictures, in play order. The Broadcast Engine on the stadium PC reads it through Google Drive for desktop. Crew, contacts, notes and scripts are never in it.</p>';
    const how = '<details class="set-how" data-feed-how style="margin:16px 0 0"><summary>How the Engine gets the decks</summary><ol style="margin:8px 0 0;padding-left:24px;line-height:1.5">' +
      '<li>Make the exchange folder: PiRaiders › PiRaiders Broadcast Exchange › To Engine.</li><li>Share with the PC account…: the stadium PC’s Google account can view To Engine, nothing else.</li>' +
      '<li>On the PC, as that account: Shared with me › To Engine › Add shortcut to Drive, then mark it Available offline in Drive for desktop, and point the Engine at it.</li>' +
      '<li>The app publishes seconds after you save a change, every minute on a Board-event day, and every 15 minutes otherwise. The Engine switches to a new deck only when someone reloads it on the PC.</li></ol></details>';
    let body;
    if (!st) body = BUSY.line('Reading the event feed…');
    else if (st.error) body = '<div class="note bad" role="alert">Couldn’t read the event feed: ' + esc(st.error) + '</div>';
    else if (st.preview) body = what + '<div class="note" data-feed-preview>The preview has no Drive, so it can’t make the folder or publish. In the app, Make the exchange folder makes PiRaiders › PiRaiders Broadcast Exchange › To Engine.</div>';
    else if (!st.made) body = what + (st.gone ? '<div class="note bad" role="alert" data-feed-gone>' + icon('warn') + ' The exchange folder is gone (trashed or deleted). Make it again; the Engine then needs to be pointed at the new one.</div>' : '') +
      (!st.service ? '<div class="note warn" data-feed-service>' + icon('warn') + ' Google’s Drive service isn’t turned on for the app yet. Paste the two starter files from the 2.77.0 package (Settings › General › Updates says how).</div>' : '') +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="feedMake" data-fid="feed-make">' + icon('plus') + 'Make the exchange folder</button><span class="muted ds-2">Makes PiRaiders › PiRaiders Broadcast Exchange › To Engine. Nothing is shared.</span></div>';
    else body = this.status(st);
    return '<section class="panel"><div class="panel-h"><span style="font-size:20px;font-weight:700">Engine</span><span class="muted" style="font-size:14px">For the Broadcast Engine on the stadium PC</span></div><div class="panel-b"><div data-feed data-fid="feed">' + body + how + '</div></div></section>' + (st && st.on ? this.sels(st) : '');
  },
  /** Q-039 (D): the lead line: what the page is for, and the first thing not done. */
  lead() {
    const st = App.tmp.feed;
    return '<p class="set-lead" data-feed-lead><b>Decks of board pictures for the Broadcast Engine on the stadium PC.</b> ' + (!st || st.error || st.preview ? 'The app keeps them up to date by itself once the folder is made.' : !st.made ? 'Start with Make the exchange folder; nothing is shared until you share it.' :
      !st.on ? 'It is off: Turn on publishes again.' : this.needShare(st) ? 'Start with Share with the PC account…: the folder isn’t shared yet.' :
      this.needPair(st) ? 'Next, pair the stadium PC on its row in Settings › General › Playback Systems: the app reads its answers only once it is paired.' : 'It publishes by itself after each change; Last published says when.') + '</p>';
  },
  /** Q-039 (D): each deck from today on with what the Engine last said of it (the same words as the tag beside a Loaded tick). */
  sels(st) {
    const L = st.sels || [];
    if (!L.length) return '';
    const rows = L.map(x => { const l = C.engineButtonLine(x.engine);
      return '<tr data-feed-sel="' + esc(x.event) + '"><td>' + esc(C.fmtDate(x.date)) + '</td><td><b>' + esc(x.label) + '</b><div class="muted ds-2">' + esc(x.eventName) + (x.board ? ' · ' + esc(x.board) : '') + '</div></td>' +
        '<td>' + (x.state === 'complete' ? 'Complete' : '<span class="tag warn">Won’t play as a whole</span>') + '</td><td>' + (l ? '<span class="tag ' + l.cls + '" title="' + esc(l.tip) + '">' + esc(l.text) + '</span>' : '<span class="muted">Nothing yet</span>') + '</td>' +
        '<td><button class="btn xs" data-act="openEvent" data-etab="board" data-event="' + esc(x.event) + '">Open</button></td></tr>'; }).join('');
    return '<section class="panel" style="margin-top:16px"><div class="panel-h"><h2 class="ds-h2">' + plural(L.length + (st.selsMore || 0), 'deck') + ' from today on</h2></div><div class="panel-b"><div class="scroll-x"><table class="tbl" data-feed-sels><thead><tr><th>Date</th><th>Media</th><th>Deck</th><th>Engine</th><th><span class="sr">Open</span></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (st.selsMore ? '<p class="muted ds-2" style="margin:8px 0 0">' + plural(st.selsMore, 'later deck') + ' not listed.</p>' : '') + '</div></section>';
  },
  /** The first step not done (the lead line and the one filled button): Share with the PC account… while nothing is shared (not needed when
   * the stadium PC signs in with his own account), then Pair the Engine… (R-176 part 2) for a stadium PC not paired yet. */
  needShare(st) { return !!st.on && !st.viewers.length && !(st.pcs || []).some(p => p.same); },
  needPair(st) { return !!st.on && !this.needShare(st) && (st.pcs || []).some(p => !p.paired); },
  /** When something happened, as the app shows times. */
  at(x) { return x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : ''; },
  status(st) {
    const kv = [['Status', st.on ? '<span class="tag ok">On</span> <span class="muted ds-2">' + esc(st.schedule === '1' ? 'Checks every minute today (a Board event)' : 'Checks every 15 minutes, and right after each change you save') + '</span>' : '<span class="tag outline">Off</span> <span class="muted ds-2">Nothing more is published; the Engine keeps the decks it has.</span>'],
      ['Folder', st.url ? '<a href="' + esc(st.url) + '" target="_blank" rel="noopener" data-feed-folder>' + esc(st.path || 'To Engine') + '</a>' : esc(st.path || '')],
      ['Last published', st.published ? esc(this.at(st.published.at)) + (st.published.n ? ' · ' + plural(st.published.n, 'deck') : '') : '<span class="muted">Not yet</span>'],
      ['Decks', plural(st.decks || 0, 'deck') + ' for ' + plural(st.events || 0, 'event') + (st.decks ? ' · ' + (st.complete || 0) + ' complete' : '')],
      ['Machines', this.pcs(st)],
      ...(st.lists && st.lists.boards.length ? [['Board lists', this.lists(st.lists)]] : []),
      ['Shared with', st.viewers.length ? st.viewers.map(e => '<span class="row" style="gap:8px;display:inline-flex" data-feed-viewer="' + esc(e) + '">' + esc(e) + ' <button class="btn xs" data-act="feedUnshare" data-email="' + esc(e) + '">Stop sharing</button></span>').join('<br>') : '<span class="muted">Nobody yet</span>']];
    const L = st.last, failed = L && !L.ok;
    const share = this.needShare(st);
    const acts = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:12px">' +
      (st.on ? '<button class="btn' + (share ? ' primary' : '') + '" data-act="feedShare" data-fid="feed-share">' + icon('users') + 'Share with the PC account…</button>' +
        '<button class="btn" data-act="feedPublish" data-fid="feed-publish">Publish now</button>' : '<button class="btn primary" data-act="feedMake" data-fid="feed-on">Turn on</button>') + '</div>';
    const probs = (st.problems || []).length ? '<div class="note warn" style="margin-top:12px" data-feed-problems>' + icon('warn') + ' <b>' + plural(st.problems.length, 'deck') + ' won’t play as a whole.</b> The Engine plays only a complete deck; fix each one on its event’s Board tab.' +
      '<ul class="feed-probs">' + st.problems.map(p => '<li data-feed-problem="' + esc(p.event) + '"><span><b>' + esc(p.label) + '</b> · ' + esc(C.fmtDate(p.date)) + ' ' + esc(p.eventName) + ': ' + esc(p.words.join('; ')) + '</span>' +
        '<button class="btn xs" data-act="openEvent" data-etab="board" data-event="' + esc(p.event) + '">Open</button></li>').join('') + '</ul></div>' : '';
    const health = (st.health || []).length ? '<div class="scroll-x"><table class="tbl feed-health" data-feed-health><thead><tr><th>Day</th><th class="num">Runs</th><th class="num" title="Half the runs took less">Typical run</th><th class="num" title="95 of 100 runs took less">Slowest</th><th class="num" title="Runs that found another one still publishing">Waited</th><th class="num" title="Decks held back because a picture changed while it was copied">Held back</th><th class="num">Pictures copied</th><th class="num" title="Scheduled time the feed used; a school account gets about 6 hours a day for all scheduled jobs">Time used</th></tr></thead><tbody>' +
      st.health.map(h => '<tr><td>' + esc(C.fmtDate(h.day)) + '</td><td class="num">' + h.runs + '</td><td class="num">' + this.secs(h.p50) + '</td><td class="num">' + this.secs(h.p95) + '</td><td class="num">' + h.busy + '</td><td class="num">' + h.abandoned + '</td><td class="num">' + h.assets + '</td><td class="num">' + this.mins(h.totalMs) + '</td></tr>').join('') + '</tbody></table></div>'
      : '<p class="muted" style="margin:0">Nothing yet: the numbers appear after the first runs.</p>';
    const more = SETUPNAV.more('feed-more', 'Feed health, reset and turning it off', '<div class="lbl" style="margin-bottom:8px">Feed health · the last 7 days</div>' + health +
      (st.on ? '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:16px"><button class="btn" data-act="feedReset" data-fid="feed-reset">Reset feed…</button><button class="btn" data-act="feedOff" data-fid="feed-off">Turn off…</button></div>' +
        '<p class="muted ds-2" style="margin:8px 0 0">Reset feed… publishes every deck again as a new version of the feed; the Engine asks to confirm it once. Turn off stops publishing and keeps the folder.</p>' : ''), failed);
    // Q-072: one quiet line while Old exchange files holds what the clean-up moved (never on Today › Needs you)
    const old = st.old && st.old.n ? '<p class="muted ds-2" style="margin:8px 0 0" data-feed-old>' + plural(st.old.n, 'old file') + ' moved to Old exchange files (safe to delete) · ' +
      (st.old.url ? '<a href="' + esc(st.old.url) + '" target="_blank" rel="noopener">Open</a>' : 'Open') + '</p>' : '';
    return '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' + old +
      (failed ? '<div class="note bad" role="alert" style="margin-top:12px" data-feed-failed>' + icon('warn') + ' The last run (' + esc(this.at(L.at)) + ') couldn’t finish: ' + esc(L.message) + '</div>' : '') +
      (st.on && !st.viewers.length ? '<p class="muted ds-2" style="margin:12px 0 0">On the PC, as its own account: open the shared To Engine in Drive, Add shortcut to Drive, then in Drive for desktop mark it Available offline.</p>' : '') +
      acts + probs + this.listsLeft(st.lists) + '<div style="margin-top:16px">' + more + '</div>';
  },
  /** Q-044 (Courier, part 1b): each board's list for the board computers (To Boards), as he sees it: the list's number, its files and when. */
  lists(L) {
    return L.boards.map(b => '<div data-feed-list="' + esc(b.key) + '">' + esc(b.name) + ' <span class="muted ds-2">· ' + (b.why ? 'not written: its name can’t be used on the board computer' : b.off ? 'turned off: its last list is empty' :
      'list ' + b.seq + ' · ' + plural(b.files, 'file') + (b.at ? ' · ' + esc(this.at(b.at)) : '')) + '</span></div>').join('');
  },
  /** P1, P4 (S-h): the files a board computer won't get, each with why and, for an event's file, Open to that event's Board tab. */
  listsLeft(L) {
    if (!L) return '';
    const hype = L.hypeOutside ? '<div class="note warn" style="margin-top:12px" data-feed-hype-outside>' + icon('warn') + ' <b>The Hype Videos folder isn’t in the PiRaiders folder,</b> so no video in it can reach a board computer. Move it into PiRaiders in Drive.</div>' : '';
    const rows = []; L.boards.forEach(b => (b.left || []).forEach(x => rows.push(Object.assign({ board: b.name }, x))));
    const more = L.boards.reduce((n, b) => n + (b.leftMore || 0), 0);
    if (!rows.length) return hype;
    return hype + '<div class="note warn" style="margin-top:12px" data-feed-left>' + icon('warn') + ' <b>' + plural(rows.length + more, 'file') + ' can’t go to a board computer.</b> The rest of each list still goes; fix each in the app or in Drive.' +
      '<ul class="feed-probs">' + rows.map(x => '<li data-feed-left-item><span><b>' + esc(x.name) + '</b> · ' + esc(x.board) + ': ' + esc(x.why) + '</span>' +
        (x.event ? '<button class="btn xs" data-act="openEvent" data-etab="board" data-event="' + esc(x.event) + '">Open</button>' : '') + '</li>').join('') + (more ? '<li class="muted">and ' + more + ' more</li>' : '') + '</ul></div>';
  },
  /** R-176 part 2 (8.1, 8.3): the stadium PC's folder for the Engine's answers, and the read-only check the upload test uses. */
  pcs(st) {
    const pcs = st.pcs || [];
    if (!pcs.length) return '<span class="muted">None paired yet</span> <span class="muted ds-2">· pair each playback machine on its row in Settings › General › Playback Systems</span> ' + this.goPlaces('');
    return pcs.map(p => '<div data-feed-pc="' + esc(p.id) + '"><span class="row" style="gap:8px;display:inline-flex;flex-wrap:wrap">' + esc(p.email) + (p.same ? ' <span class="muted ds-2">· your own account</span>' : '') +
      ' <a href="' + esc(p.url) + '" target="_blank" rel="noopener" class="muted ds-2">From Engine › ' + esc(p.id) + '</a>' +
      '<button class="btn xs" data-act="feedCheckPc" data-id="' + esc(p.id) + '">Check the stadium PC’s folder</button></span>' + this.answers(p) + this.pcCheck(App.tmp.feedPc && App.tmp.feedPc[p.id]) + '</div>').join('');
  },
  /** R-176 part 2 (8.2, 8.4, E1, E5): pairing, when the stadium PC last answered, and the decks it couldn't prepare. The Loaded ticks are
   * never changed by any of it. */
  answers(p) {
    const row = p.board && App.M.boardByKey[p.board], on = row ? ' on ' + esc(row.name) : '';
    const pair = p.paired  // Q-039 (D): Pair… is on the machine's row in Places › Boards
      ? '<span class="muted ds-2" data-feed-paired="' + esc(p.paired.keyId) + '">Paired ' + esc(this.at(p.paired.at)) + on + '</span> ' + this.goPlaces(p.id)
      : '<span class="muted ds-2">Not paired: the app reads no answers until it is paired on its row.</span> ' + this.goPlaces(p.id);
    const h = p.heard, n = p.counts || {};
    const heard = !p.paired ? '' : h ? '<div class="muted ds-2" data-feed-heard>Stadium PC last heard ' + esc(this.at(h.at)) + (h.waiting ? ' · waiting for ' + plural(h.waiting, 'file') : '') + '</div>'
      : '<div class="muted ds-2" data-feed-heard>Not heard from yet. The app looks for its answers on the feed’s schedule.</div>';
    const old = h && (h.oldFeed || h.rebind) ? '<div class="note warn" style="margin-top:8px" data-feed-rebind>' + icon('warn') + ' Stadium PC is bound to an old feed: rebind it on the PC. Until then the app sets its answers aside.</div>' : '';
    const paused = (p.paused || []).length ? '<div class="note warn" style="margin-top:8px" data-feed-paused>' + icon('warn') + ' <b>Engine reports paused: the stadium PC’s folder is shared with someone else.</b> Fix each in Drive; the app reads again on its next run.<ul style="margin:4px 0 0;padding-left:24px">' + p.paused.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
    const sum = p.paired && (n.prepared || n.preparation_failed || n.update_available) ? '<div class="muted ds-2" data-feed-counts>Engine answers: ' + [n.prepared ? n.prepared + ' ready' : '', n.update_available ? plural(n.update_available, 'update') + ' to load' : '', n.preparation_failed ? n.preparation_failed + ' couldn’t prepare' : ''].filter(Boolean).join(' · ') + '</div>' : '';
    const cant = (p.cant || []).length ? '<div class="note bad" role="alert" style="margin-top:8px" data-feed-cant>' + icon('warn') + ' <b>Couldn’t prepare ' + plural(p.cant.length + (p.cantMore || 0), 'deck') + ' on the stadium PC.</b> Fix the deck on its event’s Board tab; the Engine tries the new version.' +
      '<ul class="feed-probs">' + p.cant.map(c => '<li data-feed-cant-item="' + esc(c.event) + '"><span><b>' + esc(c.label) + '</b> (version ' + c.version + ') · ' + esc(C.fmtDate(c.date)) + ' ' + esc(c.eventName) + ': ' + esc(c.words) + (c.newer ? '; a newer version is published since' : '') + '</span>' +
        '<button class="btn xs" data-act="openEvent" data-etab="board" data-event="' + esc(c.event) + '">Open</button></li>').join('') + '</ul>' + (p.cantMore ? '<p class="muted ds-2" style="margin:4px 0 0">' + plural(p.cantMore, 'more deck') + ' not listed.</p>' : '') + '</div>' : '';
    return '<div style="margin-top:4px">' + pair + heard + sum + '</div>' + old + paused + cant;
  },
  /** Q-039: to the machine's row in Settings › General › Playback Systems (where Pair… is). */
  goPlaces(id) { return '<button class="btn xs" data-act="go" data-tab="hm-settings" data-ui-hm-set="playback" data-to="' + esc(id ? '[data-machine-id="' + H.css(id) + '"]||[data-bd-boards]' : '[data-bd-boards]') + '">Playback Systems ›</button>'; },  // Q-077
  pcCheck(r) {
    if (!r) return '';
    if (r.busy) return BUSY.line('Checking the stadium PC’s folder…');
    if (r.error) return '<div class="note bad" role="alert" style="margin-top:8px">Couldn’t check the folder: ' + esc(r.error) + '</div>';
    // Q-020: on his own account Drive can't tell the Engine's files from his, so the Engine signs its answers (mode B) and there is no verdict column.
    const ok = r.same ? 'The folder checks pass: it’s in your Drive and shared with no one. The stadium PC uses your account, so the Engine signs its answers. No upload test is needed.'
      : 'The folder checks pass: you own it, only ' + esc(r.email) + ' can add files, and nothing is shared by link.';
    const head = r.pass ? '<div class="note" style="margin-top:8px" data-feed-pc-pass>' + ok + ' Checked ' + esc(this.at(r.at)) + '.</div>'
      : '<div class="note warn" style="margin-top:8px" data-feed-pc-fail>' + icon('warn') + ' <b>The folder checks fail.</b> Fix each in Drive, then check again.<ul style="margin:4px 0 0;padding-left:24px">' + r.problems.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>';
    const rows = (r.files || []).map(f => '<tr data-feed-pc-file="' + esc(f.name) + '"><td>' + esc(f.name) + '</td><td class="num">' + esc(f.size.toLocaleString()) + ' B</td><td>' + esc(f.owner) + '</td><td>' + esc(f.lastBy) + '</td><td>' + esc(f.revBy) + '</td>' + (r.same ? '' : '<td>' + (f.pcAll ? '<span class="tag ok">Yes</span>' : '<span class="tag outline">No</span>') + '</td>') + '</tr>').join('');
    const tbl = rows ? '<div class="scroll-x" style="margin-top:8px"><table class="tbl" data-feed-pc-files><thead><tr><th>File</th><th class="num">Size</th><th>Owner</th><th>Last changed by</th><th>Newest version by</th>' + (r.same ? '' : '<th title="Owner, last changed by and newest version by are all the stadium PC’s account">All the PC</th>') + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
      : '<p class="muted" style="margin:8px 0 0">The folder is empty.</p>';
    return head + tbl + (r.more ? '<p class="muted ds-2" style="margin:4px 0 0">' + plural(r.more, 'more file') + ' not listed.</p>' : '');
  },
  secs(ms) { return ms ? (ms < 10000 ? (Math.round(ms / 100) / 10) : Math.round(ms / 1000)) + ' s' : '–'; },
  mins(ms) { return ms ? (ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' s' : Math.round(ms / 60000) + ' min') : '–'; }
};

Object.assign(Act, {
  async feedCheck() {
    try { App.tmp.feed = await Api.feedStatus(); } catch (e) { App.tmp.feed = { error: e.message || String(e) }; }
    App.tmp.feedAsk = false; UI.render();
  },
  /** Make the exchange folder, or Turn on after Turn off: the server writes the two Settings rows and hands back the Sheet. */
  async feedMake(el) {
    if (el) el.disabled = true;
    try {
      const res = await Api.feedSetup({ year: App.viewYear });
      if (res.db) { Store.rebase(res.db, res.revision); App.rebuild(); }
      App.tmp.feed = res.feed; UI.toast(res.message, 'ok');
    } catch (e) { UI.toast('Couldn’t make the folder: ' + (e.message || e), 'err'); }
    finally { if (el) el.disabled = false; UI.render(); }
  },
  async feedPublish(el) {
    if (el) el.disabled = true;
    try { const r = await Api.feedPublish({}); if (r.feed) App.tmp.feed = r.feed; UI.toast(r.message || 'Done.', r.ok ? 'ok' : 'err'); }
    catch (e) { UI.toast('Couldn’t publish: ' + (e.message || e), 'err'); }
    finally { if (el) el.disabled = false; UI.render(); }
  },
  async feedShare() {
    const email = await UI.prompt('Share with the PC account', 'Type the stadium PC’s Google account. It gets view-only access to To Engine and nothing else in your Drive; Google sends it no email.', '', 'Share');
    if (email === null || !String(email).trim()) return;
    try { const r = await Api.feedShare({ email: String(email).trim() }); App.tmp.feed = r.feed; UI.toast(r.message, 'ok', 8000); }
    catch (e) { UI.toast('Couldn’t share: ' + (e.message || e), 'err'); }
    UI.render();
  },
  /** Read only (8.3): who wrote each file in the stadium PC's folder, and mode A's folder checks. */
  async feedCheckPc(el) {
    const id = el.dataset.id, keep = App.tmp.feedPc = App.tmp.feedPc || {};
    keep[id] = { busy: true }; UI.render();
    try { keep[id] = await Api.feedCheckPc({ id }); } catch (e) { keep[id] = { error: e.message || String(e) }; }
    UI.render();
  },
  async feedUnshare(el) {
    const email = el.dataset.email;
    if (!await UI.confirm('Stop sharing with ' + email + '?', 'The stadium PC stops getting new decks; what it already copied stays on the PC until Drive for desktop removes it.', 'Stop sharing')) return;
    try { const r = await Api.feedUnshare({ email }); App.tmp.feed = r.feed; UI.toast(r.message, 'ok'); }
    catch (e) { UI.toast('Couldn’t stop sharing: ' + (e.message || e), 'err'); }
    UI.render();
  },
  async feedReset() {
    if (!await UI.confirm('Reset the feed?', 'Every deck is published again as a new version of the feed. On the PC, the Engine asks its operator to confirm the feed once before it uses anything new. Use it when the Engine was pointed at the wrong folder or its copy got mixed up.', 'Reset the feed')) return;
    try { const r = await Api.feedReset(); App.tmp.feed = r.feed; UI.toast(r.message, 'ok', 8000); }
    catch (e) { UI.toast('Couldn’t reset the feed: ' + (e.message || e), 'err'); }
    UI.render();
  },
  async feedOff() {
    if (!await UI.confirm('Turn off the event feed?', 'Nothing more is published. The folder and its files stay, so the Engine keeps the decks it has. Turn on starts again where it left off.', 'Turn off')) return;
    try { const r = await Api.feedOff({ year: App.viewYear }); if (r.db) { Store.rebase(r.db, r.revision); App.rebuild(); } App.tmp.feed = r.feed; UI.toast(r.message, 'ok'); }
    catch (e) { UI.toast('Couldn’t turn it off: ' + (e.message || e), 'err'); }
    UI.render();
  }
});

/* R-176 part 2 (contract 8.0, his decisions of Nov 14): what the Broadcast Engine last said of a button, as one tag beside its Loaded tick
 * on an event's Board tab and in the Media Router: "Engine ready: Senior Night (version 3) at Oct 9, 7:02 PM", "Couldn’t prepare: …" in red,
 * or "Engine has an update to load". The Engine's word never ticks or unticks Loaded. Asked of the server (Api.feedButtons) once a visit while
 * the feed is on, again after five minutes; kept in App.tmp only. The preview has no feed, so it never asks. */
const ENG = {
  /** The answers, asking the server when there are none (or they're over five minutes old). */
  buttons() {
    const t = App.tmp.engBtns;
    if (!C.feedOn(App.M && App.M.settings)) return null;
    if ((!t || Date.now() - t.got > 300000) && !App.tmp.engAsk) { App.tmp.engAsk = true; setTimeout(() => Act.engButtons(), 0); }
    return t ? t.buttons : null;
  },
  /** The tag for one button: an event's (b: a boardWork button) or, with season, a recurring button by its key. '' when the Engine said nothing. */
  tag(evKey, b, season) {
    const B = this.buttons(), at = B && B[evKey], x = at && (season ? at.s[b.key] : at.e[C.norm(b.label)]), l = C.engineButtonLine(x);
    return l ? '<span class="tag ' + l.cls + ' bd-eng" data-bd-eng="' + esc(x.kind) + '" title="' + esc(l.tip) + '">' + esc(l.text) + '</span>' : '';
  }
};
Object.assign(Act, {
  async engButtons() {
    try { const r = await Api.feedButtons(); App.tmp.engBtns = { got: Date.now(), buttons: (r && r.buttons) || {} }; }
    catch (e) { App.tmp.engBtns = { got: Date.now(), buttons: {} }; console.warn('Engine answers: ' + (e && e.message)); }
    App.tmp.engAsk = false; UI.render();
  }
});

/* After a save that changed board work, publish at once in the background (contract 4.3: only an accelerator; the timed job is the
 * guarantee). Quiet: Settings › General › Event feed shows what happened. */
App.afterSave.push(changes => {
  if (Api.demo || !C.feedOn(App.M && App.M.settings) || !C.feedDirtyKeys(changes).length) return;
  WAIT.quiet(() => Api.feedPublish({ why: 'save' })).then(r => { if (r && r.feed) App.tmp.feed = r.feed; }, e => console.warn('Event feed: ' + (e && e.message)));
});

/* Q-039 (Courier, part 2; decisions D, F): Library › Engine (the screen keeps the inside name e-engine), and the machines on their Playback
 * machine rows in Settings › General › Playback Systems: Serves (the boards its courier copies for), Pair… (a fresh folder and a code shown
 * once, "Pair one machine at a time"), when the app last heard from it and its free space. The machines are asked of the server once every
 * 10 minutes (App.tmp.machines); one silent for 2 hours is a Today › Needs you row (C.machineSilentRows). */
/* Q-077 (deck decision 4): Library › Engine is gone; its setup is in Settings › General › Playback Systems (Views['hm-settings'].playback).
 * Old links, Back and bookmarks to e-engine land there (MOVED.settle). */
const MACH = {
  look() {
    if (MACH._looking || !App.M) return;  // a closed year still reads them (bug-check): only Pair… is an edit
    const t = App.tmp.machines; if (t && Date.now() - t.got < 600000) return;
    MACH._looking = true;
    setTimeout(() => WAIT.quiet(() => Api.machines()).then(r => MACH.seen(r), e => MACH.put(Object.assign({ machines: [] }, App.tmp.machines, { got: Date.now(), error: (e && e.message) || String(e) })))
      .then(() => { MACH._looking = false; if (typeof NEEDS !== 'undefined') NEEDS.checkingSync(); }), 0);
  },
  seen(r) { const was = App.tmp.machines; MACH.put(Object.assign({ machines: [] }, was && was.courierKey ? { courierKey: was.courierKey } : {}, r, r && r.engineHeld === null ? { engineHeld: (was && was.engineHeld) || [] } : {}, { got: Date.now() })); },  // Q-095: an answer without the key's facts keeps the last ones
  /** Keep the answer; redraw only where it shows (a machine's row, Library › Engine) or when a Needs you row comes or goes, so a lookup that
   * lands while he types (Find, a box) never redraws the page (2.59.0's rule). */
  put(t) {
    // bug-check: an empty answer reads as no rows at all (never a redraw of its own: it wiped a message on the page)
    const rows = x => x ? C.machineSilentRows(x.machines || [], App.now()).map(r => r.id).concat(C.courierButtonTodo(App.M, x.machines || [], App.now().slice(0, 10), Store.work).map(r => r.id),
      C.courierHeldRows(App.M, x.machines || [], App.now()).map(r => r.id), C.engineHeldRows(App.M, x.engineHeld || [], App.now()).map(r => r.id), C.courierProblemRows(App.M, x.machines || [], App.now()).map(r => r.sub + r.id), C.engineServesNothingRows(App.M, x.machines || [], App.now()).map(r => r.sub + r.id), C.dakServesNothingRows(App.M, x.machines || [], App.now()).map(r => r.title + r.id), [((C.courierKeyRow(x.courierKey, App.now().slice(0, 10)) || {}).id || '')]).join() : '', was = rows(App.tmp.machines);  // Q-095: the key's reminder  // Q-056: a file waiting until after a game comes and goes too; Q-058: a courier failure, or its numbers changing
    const first = !App.tmp.machines && !!$('.out-pick');  // Q-108: its quiet line waits for the first answer
    App.tmp.machines = t; App.M.machines = t.machines || [];  // Q-055: the To-do's Daktronics buttons come and go with the answer
    const need = was !== rows(t); if (need && typeof NEEDS !== 'undefined') NEEDS._d = null;
    if (typeof LOGOS !== 'undefined') LOGOS.fill();
    if ((need || first || $('[data-bd-boards]') || $('[data-feed]') || $('[data-pbs-check]')) && !$('#overlay')) UI.render();  // Q-057: the Health check in the Media Router (Q-172)
  },
  /** The paired machines, or null while the first answer is on its way. */
  list() { MACH.look(); const t = App.tmp.machines; return t ? t.machines || [] : null; },
  onRow(key) { return (MACH.list() || []).find(m => m.board === key) || null; },
  name(m) { const b = App.M.boardByKey[m.board]; return b && C.boardIsMachine(b) ? b.name : 'The machine of ' + m.email; },
  free(n) { return n === null || n === undefined ? '' : n >= 1e9 ? (Math.round(n / 1e8) / 10) + ' GB free' : Math.max(0, Math.round(n / 1e6)) + ' MB free'; },
  when(dt) { const d = String(dt || ''); return d.slice(0, 10) === App.now().slice(0, 10) ? 'today ' + C.fmtTime(d.slice(11, 16)) : FEED.at(d); },
  /** The Serves cell: a tick per scoreboard (Kind Board) on a playback system with a courier (Q-073 part 3: Daktronics Playback, NDI Playback Engine). */
  /** Q-096: the Serves column shows only when a scoreboard row (Kind Board) is in use to tick (Core's rule: Today › Needs you counts the same rows). */
  servesShown() { return C.boardScoreboardsInUse(App.M).length > 0; },
  serves(b, dis) {
    if (!C.boardHasCourier(b)) return '<span class="muted" title="' + (C.boardIsMachine(b) ? 'No courier yet: you load this playback system by hand' : 'A scoreboard’s files are copied by the playback systems that serve it') + '">—</span>';
    const M = App.M, on = C.boardServes(M, b.key), use = C.boardScoreboardsInUse(M).map(x => x.key), list = M.boards.filter(x => use.indexOf(x.key) >= 0 || on.indexOf(x.key) >= 0);  // Q-096 review: in use, or ticked (so it can be unticked)
    if (!list.length) return '<span class="muted ds-2">No scoreboards yet</span>';
    // Q-096: an Engine row always gets its own games, ticks or not (a Daktronics reads only the lists of the scoreboards it serves)
    const own = C.boardKindOf(b.kind) === 'NDI Playback Engine' ? '<span class="muted ds-2" data-bd-serves-own>Its own games, and</span>' : '';
    return '<div class="stack" style="gap:4px" data-bd-serves="' + esc(b.key) + '">' + own + list.map(x => '<label class="check" style="white-space:nowrap"><input type="checkbox" data-change="bdServes" data-key="' + esc(b.key) + '" data-board="' + esc(x.key) + '"' +
      (on.indexOf(x.key) >= 0 ? ' checked' : '') + dis + ' aria-label="' + esc(b.name + ' serves ' + x.name) + '">' + esc(x.name) + '</label>').join('') + '</div>';
  },
  /** The Machine cell: Pair… (or Pair again…), when it was paired, last heard (red after 2 hours) and the least free space. */
  cell(b, ro) {
    if (C.boardIsMachine(b) && !C.boardHasCourier(b)) {  // Q-073 part 3: Switcher, Replay
      const on = MACH.list() && MACH.onRow(b.key);  // bug-check: a machine paired before the Kind was changed stays shown here, with what to do
      return on ? '<div class="note warn ds-2" style="margin:0" data-bd-kind-paired="' + esc(b.key) + '" data-machine-id="' + esc(on.id) + '">' + icon('warn') + ' A machine is paired on this row. Set its Kind back to Daktronics Playback or NDI Playback Engine: ' + esc(b.kind) + ' has no courier.</div>'
        : '<span class="muted ds-2" data-bd-by-hand="' + esc(b.key) + '">No courier yet · load by hand</span>';
    }
    if (!C.boardHasCourier(b)) return '<span class="muted" title="A scoreboard isn’t paired: the playback systems that serve it are">—</span>';
    const t = MACH.list(), m = MACH.onRow(b.key);
    if (!t) return '<span class="muted ds-2">Reading…</span>';
    if (App.tmp.machines.error && !m) return '<div data-bd-machine="' + esc(b.key) + '"><span class="tag warn">Couldn’t read the machines: ' + esc(App.tmp.machines.error) + '</span></div>';  // bug-check: never "Not paired" by mistake
    const btn = ro ? '' : '<button class="btn xs" data-act="machPair" data-key="' + esc(b.key) + '" data-fid="bd-set-' + esc(b.key) + '-pair">' + (m && m.paired ? 'Pair again…' : 'Pair…') + '</button>';
    // Q-095: the preview has no machines; a Daktronics Playback row shows the courier's switch with a made-up version there
    const pv = !m && App.tmp.machines.preview && App.tmp.machines.previewUpd && b.kind === 'Daktronics Playback' ? MACH.upd(b, { upd: App.tmp.machines.previewUpd }, ro) : '';
    if (!m) return '<div data-bd-machine="' + esc(b.key) + '"><span class="muted ds-2">Not paired</span> ' + btn + pv + '</div>';
    const silent = C.machineSilentRows([m], App.now()).length, heard = m.heard ? 'Last heard ' + FEED.at(m.heard) : 'Not heard from yet';
    return '<div data-bd-machine="' + esc(b.key) + '" data-machine-id="' + esc(m.id) + '"><div class="ds-2"><span class="' + (silent ? 'tag bad' : 'muted') + '" data-bd-heard>' + esc(heard) + '</span>' +
      (m.free !== null && m.free !== undefined ? ' <span class="muted" data-bd-free>· ' + esc(MACH.free(m.free)) + '</span>' : '') + '</div>' +
      '<div class="muted ds-2">' + (m.paired ? 'Paired ' + esc(FEED.at(m.paired.at)) : 'Not paired') + ' · ' + (m.same ? 'your account' : esc(m.email)) + '</div>' +
      (m.older ? '<div class="note warn ds-2" style="margin:4px 0" data-bd-older>' + icon('warn') + ' This PC is reporting to an older pairing: run Setup on it again.</div>' : '') + btn + MACH.upd(b, m, ro) + '</div>';  // Q-071
  },
  /** Q-079: Engine updates on an NDI Playback Engine row: the version it runs and what waits, his switch (Fast or Safe, a setting: the save
   * chip and Undo), Update now, and one plain line when a look or a copy failed. */
  upd(b, m, ro) {
    if (!m.upd) return '';
    const cour = m.upd.product === 'courier';  // Q-095: a Daktronics Playback row's courier, its own switch
    const mode = cour ? C.courierUpdMode(App.M.settings, b.key) : C.engineUpdMode(App.M.settings, b.key), w = C.engineUpdWords(Object.assign({}, m.upd, { mode })), busy = App.tmp.engUpdBusy === b.key;
    const sel = ro ? '<span class="muted ds-2" data-eng-upd-mode>' + esc(w.mode) + '</span>'
      : '<label class="ds-2" style="display:inline-flex;gap:8px;align-items:center">Updates <select class="sel sm" data-change="engUpdMode" data-key="' + esc(b.key) + '"' + (cour ? ' data-product="courier"' : '') + ' data-eng-upd-mode aria-label="' + esc((cour ? 'Courier' : 'Engine') + ' updates on ' + b.name) + '">' +
        opt('fast', 'Fast (testing)', mode) + opt('safe', 'Safe (game season)', mode) + '</select></label>';
    const now = ro ? '' : ' <button class="btn xs" data-act="engUpdNow" data-key="' + esc(b.key) + '"' + (cour ? ' data-product="courier"' : '') + ' data-fid="bd-set-' + esc(b.key) + '-updnow"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Looking…' : 'Update now') + '</button>';
    const how = cour ? (mode === 'safe' ? 'Safe: the app looks once a night and the courier installs overnight, never during a game that uses its files.' : 'Fast: the app looks every 10 minutes and the courier installs within minutes, never during a game that uses its files or while it copies.')
      : (mode === 'safe' ? 'Safe: the app looks once a night and the Engine installs overnight, never near a game.' : 'Fast: the app looks every 10 minutes and the Engine installs within minutes, never near a game or while anything is on.');
    return '<div class="stack" style="gap:4px;margin-top:8px" data-eng-upd="' + esc(b.key) + '"' + (cour ? ' data-cour-upd' : '') + '><div class="muted ds-2" data-eng-upd-line>' + esc(w.line) + '</div><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">' + sel + now + '</div>' +
      (ro ? '' : '<div class="muted ds-2">' + how + '</div>') +
      (w.problem ? '<div class="note bad ds-2" style="margin:0" data-eng-upd-problem>' + icon('warn') + ' ' + esc(w.problem) + '</div>' : '') + '</div>';
  },
  /** Q-095: Courier updates, under the table while a Daktronics Playback row is there: his read-only GitHub key (the courier's builds are
   * private). The page only ever sees whether a key is saved, whether it works, why not and when it expires; the box is emptied at once. */
  courierKey(boards, ro) {
    if (!boards.some(b => b.kind === 'Daktronics Playback')) return '';
    const t = App.tmp.machines, k = t ? t.courierKey : null, w = C.courierKeyWords(k, App.now().slice(0, 10)), busy = App.tmp.courKeyBusy;
    const box = ro || (t && t.preview) ? '' : '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><input class="inp" id="courKeyIn" type="password" autocomplete="off" spellcheck="false" placeholder="' + (w.saved ? 'Paste a new key to replace it' : 'Paste the key: github_pat_…') +
      '" data-fid="cour-key" aria-label="GitHub key for courier updates" style="min-width:260px;flex:1">' + '<button class="btn sm primary" data-act="courKeySave"' + (busy ? ' disabled' : '') + '>' + (busy === 'save' ? 'Checking…' : 'Save key') + '</button>' +
      (w.saved ? '<button class="btn sm" data-act="courKeyClear"' + (busy ? ' disabled' : '') + '>Remove key</button>' : '') + '</div>';
    const steps = ['On GitHub, signed in as you: your picture › <b>Settings</b> › <b>Developer settings</b> › <b>Personal access tokens</b> › <b>Fine-grained tokens</b> › <b>Generate new token</b>.',
      '<b>Token name:</b> PiRaiders courier updates. <b>Expiration:</b> a date after the school year (July 31, say). The app reminds you two weeks before it.',
      '<b>Repository access:</b> Only select repositories › <b>piraiders-courier</b>.', '<b>Permissions</b> › Repository permissions › <b>Contents: Read-only</b>. Leave everything else as it is.',
      '<b>Generate token</b>, copy it (GitHub shows it once) and paste it here, then Save key.'];
    return '<div class="lbl" style="margin-top:16px" data-cour-key>Courier updates</div><p class="muted ds-2" style="margin:4px 0 0">The courier’s builds are private on GitHub, so the app reads them with a read-only key you make once. It then copies each new build to PiRaiders Broadcast Exchange › Courier updates, and each Daktronics Playback machine installs it the way its row says.</p>' +
      '<div class="ds-2" style="margin-top:8px" data-cour-key-line>' + esc(t && t.preview ? 'Key saved · works (in the preview nothing is saved)' : w.line) + '</div>' +
      (w.problem ? '<div class="note ' + (k && (k.why === 'KEY' || k.why === 'REPO') ? 'bad' : 'warn') + ' ds-2" style="margin:8px 0 0" data-cour-key-problem>' + icon('warn') + ' ' + esc(w.problem) + '</div>' : '') + box +
      '<details class="ds-2" style="margin-top:8px" data-cour-key-how><summary>How to make the key</summary><ol style="margin:8px 0 0;padding-left:24px">' + steps.map(s => '<li>' + s + '</li>').join('') + '</ol></details>';
  },
  /** A machine paired before Q-039 is on no row: his pick says which playback system row (with a courier) it is. */
  loose(boards, ro) {
    const L = MACH.list(); if (!L) return '';
    const rows = boards.filter(b => C.boardHasCourier(b)), free = rows.filter(b => !L.some(m => m.board === b.key));
    // Q-073 part 3 bug-check: a machine on a Switcher or Replay row is on a row (that row says so)
    return L.filter(m => !boards.some(b => b.key === m.board && C.boardIsMachine(b))).map(m => '<div class="note warn" style="margin-top:12px" data-machine-loose="' + esc(m.id) + '" data-machine-id="' + esc(m.id) + '">' + icon('warn') +
      ' <b>A paired machine is on no row</b> (' + esc(m.email) + (m.heard ? ', last heard ' + esc(FEED.at(m.heard)) : '') + '). ' + (ro ? '' : free.length ? '<label>Which playback system is it? <select class="sel sm" data-change="machLink" data-id="' + esc(m.id) + '" aria-label="Which playback system is it">' +
        opt('', 'Pick its row', '') + free.map(b => opt(b.key, b.name, '')).join('') + '</select></label>' : 'Add a row of Kind Daktronics Playback or NDI Playback Engine for it, then pick it here.') + '</div>').join('');
  }
};
Object.assign(Act, {
  /** Q-039 (D, the courier's C-019): a fresh folder and a new code for one machine, shown once. Q-071: Pair again (same account) keeps the
   * machine's folder and makes only a new code with the next key number. */
  async machPair(el) {
    const key = el.dataset.key, b = App.M.boardByKey[key]; if (!b) return;
    const m = MACH.onRow(key);
    const email = await UI.prompt((m ? 'Pair ' + b.name + ' again' : 'Pair ' + b.name), m
      ? 'The machine keeps its folder in PiRaiders Broadcast Exchange › From Engine; the app makes a new code, shown once, and its old code stops being trusted at once. Type the Google account the machine signs in to Drive with, or leave it blank if it uses yours. A different account gets a new folder.'
      : 'Pair one machine at a time: finish this one’s setup before pairing the next. The app makes a new folder for it in PiRaiders Broadcast Exchange › From Engine and a code shown once. Type the Google account the machine signs in to Drive with, or leave it blank if it uses yours.', m && !m.same ? m.email : '', m ? 'Pair again' : 'Pair');
    if (email === null) return;
    let r;
    try { r = await Api.machinePair({ board: key, email: String(email).trim() }); } catch (e) { UI.toast('Couldn’t pair ' + b.name + ': ' + ((e && e.message) || e), 'err'); return; }
    MACH.seen({ made: true, machines: r.machines || [] });
    UI.modal('<div class="modal-h"><div class="modal-t">Pairing code for ' + esc(b.name) + '</div></div><div class="modal-b" data-mach-code>' + (r.kept
      ? '<p class="muted" style="margin:0 0 8px">On ' + esc(b.name) + ', enter this new code and key number <b data-mach-key>' + esc(r.keyId) + '</b> in the Engine’s (or the courier’s) pairing box. It keeps its folder, so nothing else changes there:</p>' +
        '<p style="margin:0 0 12px" data-mach-made><b>Same folder</b> <span class="muted ds-2">· ' + esc(r.folder) + '</span></p>'
      : '<p style="margin:0 0 8px"><b>Pair one machine at a time: finish this one’s setup before pairing the next.</b></p>' +
        '<p class="muted" style="margin:0 0 8px">On ' + esc(b.name) + ', type this code into the courier’s (or the Engine’s) pairing box (key ' + esc(r.keyId) + '). If it lists several new folders, pick the one made at this time:</p>' +
        '<p style="margin:0 0 12px" data-mach-made><b>Folder made ' + esc(MACH.when(r.made)) + '</b> <span class="muted ds-2">· ' + esc(r.folder) + '</span></p>') +
      '<div class="feed-code" aria-label="Pairing code">' + esc(r.secret) + '</div><p class="muted ds-2" style="margin:12px 0 0">It is shown only now: when you close this window it is gone. Lost it? Pair again.</p></div>' +
      '<div class="modal-f"><button class="btn primary" data-act="modalNo" autofocus>Done</button></div>');
  },
  async machLink(el) {
    const id = el.dataset.id, board = el.value, b = App.M.boardByKey[board]; if (!board || !b) return;
    try { const r = await Api.machineLink({ id, board }); MACH.seen({ made: true, machines: r.machines || [] }); UI.toast('It is ' + b.name + ' now.', 'ok'); }
    catch (e) { UI.toast('Couldn’t put it on ' + b.name + ': ' + ((e && e.message) || e), 'err'); UI.render(); }
  },
  engUpdMode(el) {
    const cour = el.dataset.product === 'courier', key = el.dataset.key, b = App.M.boardByKey[key], k = (cour ? C.COURIER_UPD_PREFIX : C.ENGINE_UPD_PREFIX) + key, v = C.engineUpdModeValue(el.value === 'safe' ? 'safe' : 'fast'); if (!b) return;
    Store.commit((cour ? 'Courier' : 'Engine') + ' updates: ' + (v === 'Safe' ? 'Safe (game season)' : 'Fast (testing)') + ' on ' + b.name, tx => { if (tx.get('Settings', k)) tx.patch('Settings', k, { Value: v }); else tx.put('Settings', { Setting: k, Value: v, Notes: '' }); });
  },
  async engUpdNow(el) {
    const cour = el.dataset.product === 'courier', who = cour ? 'courier' : 'Engine', Who = cour ? 'Courier' : 'Engine';  // Q-095
    const key = el.dataset.key, b = App.M.boardByKey[key]; if (!b || App.tmp.engUpdBusy) return;
    App.tmp.engUpdBusy = key; UI.render();
    try {
      const r = await (cour ? Api.courierUpdateNow({ board: key }) : Api.engineUpdateNow({ board: key })); MACH.seen(Object.assign({ made: true, machines: r.machines || [] }, r.courierKey ? { courierKey: r.courierKey } : {}));
      const m = (r.machines || []).find(x => x.board === key), u = m && m.upd;
      UI.toast(u && u.error ? C.engineUpdWords(u).problem : u && u.fetching ? 'Getting ' + Who + ' ' + u.fetching.version + ': the rest comes on the next runs, then the ' + who + ' installs it.' : u && u.newest ? Who + ' ' + u.newest.version + ' is in Drive. The ' + who + ' installs it at its next safe moment.' : 'No ' + who + ' build is published yet.', u && u.error ? 'err' : 'ok');
    } catch (e) { UI.toast('Couldn’t look for a new ' + who + ' build: ' + ((e && e.message) || e), 'err'); }
    finally { App.tmp.engUpdBusy = null; UI.render(); }
  },
  /** Q-095: Save key (checked with GitHub first: the server keeps it only when it reads the courier's builds) and Remove key. */
  async courKeySave() {
    const i = $('#courKeyIn'), k = i ? String(i.value || '').trim() : ''; if (i) i.value = '';
    if (!k) { UI.toast('Paste the key in the box first.', 'err'); return; }
    return Act._courKey('save', () => Api.courierKey({ key: k }));
  },
  async courKeyClear() {
    if (!(await UI.confirm('Remove the key?', 'No courier update arrives until you paste a new one. The key itself still works on GitHub until you delete it there.', 'Remove key'))) return;
    return Act._courKey('clear', () => Api.courierKey({ clear: true }));
  },
  async _courKey(kind, fn) {
    App.tmp.courKeyBusy = kind; UI.render();
    try { const r = await fn(); if (App.tmp.machines) MACH.seen(Object.assign({}, App.tmp.machines, { courierKey: r.key })); UI.toast(r.message, 'ok'); }
    catch (e) { UI.toast('Couldn’t save the key: ' + ((e && e.message) || e), 'err'); }
    finally { App.tmp.courKeyBusy = null; UI.render(); }
  },
  bdServes(el) {
    const key = el.dataset.key, b = App.M.boardByKey[key], x = App.M.boardByKey[el.dataset.board]; if (!b || !x) return;
    Store.commit((el.checked ? 'Serves ' : 'Doesn’t serve ') + x.name + ': ' + b.name, tx => tx.patch('Boards', key, { Serves: C.boardServesValue(App.M, key, x.key, el.checked) }));
  },
  /** Q-107: Today › Needs you's "<row> gets no files" button: add the venue's scoreboard and tick it under Serves (or tick the one there,
   * In use too), as one undo step, with Undo on its message (Core.dakScoreboardFix). */
  dakServesFix(el) {
    const f = C.dakScoreboardFix(App.M, el.dataset.board, H.newKey('Boards'), App.now());
    if (!f) { UI.toast('Nothing to tick: it already serves a scoreboard in use.'); return; }
    if (!Store.commit(f.label, tx => { if (f.put) tx.put('Boards', f.put); f.patches.forEach(p => tx.patch('Boards', p.key, p.fields)); })) return;
    UI.toast(f.toast, '', 8000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
/* Q-055 (Courier decisions M and N): the To-do's courier button items. Make a Daktronics button… shows the new button's name and the file name
 * it plays (already copied in by the machine), each with Copy, and Done ticks the item. A machine's button changes list what its button list
 * changed or added on the board's buttons, with Undo (newest wins: a button changed again since is left alone) and Keep them. */
Object.assign(Act, {
  _dakItem(item) { return C.courierButtonTodo(App.M, App.M.machines || [], App.now().slice(0, 10), Store.work).find(x => x.item === item) || null; },
  dakOpen(el) {
    const x = Act._dakItem(el.dataset.item); if (!x || !x.dak) { UI.toast('That Daktronics button is made: the machine’s list of Daktronics buttons shows it.'); return; }
    const d = x.dak, line = (l, v, what, fid, after) => '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><div style="flex:1 1 220px;min-width:0"><div class="lbl">' + esc(l) + '</div><div style="overflow-wrap:anywhere"><b data-dak-' + what + '>' + esc(v) + '</b>' + (after || '') + '</div></div>' +
      '<button class="btn sm" data-act="copyText" data-text="' + esc(v) + '" data-label="' + esc(l) + '" data-fid="' + esc(fid) + '">Copy the ' + (what === 'name' ? 'name' : 'file name') + '</button></div>';
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(x.title) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-dak-win><p style="margin:0">In Daktronics, make a Daktronics button with this name that plays this file. The machine already copied the file in, so it’s there to pick.</p>' +
      line('Name', d.name, 'name', 'dak-copy-name') + line('Plays', d.fileName, 'file', 'dak-copy-file', ' <span class="tag ok">already there</span>') +
      '<p class="muted ds-sm" style="margin:0">Named it differently in Daktronics? Change the name in the courier’s list of Daktronics buttons on the machine: it comes back here.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button>' + (App.readOnly() ? '' : '<button class="btn primary" data-act="dakDone" data-item="' + esc(x.item) + '" data-fid="dak-done">Done</button>') + '</div>', { tag: 'dakbtn' });
  },
  dakDone(el) {
    const x = Act._dakItem(el.dataset.item); UI.closeModal(); if (!x) return;
    Store.commit('Done: ' + x.title, tx => Act._todoLog(tx, x, 'Done'));
  },
  _bmap(board) { return C.buttonMapRead((App.M.settings || {})[C.BUTTON_MAP_KEY + board]); },
  bmapOpen(el) {
    const board = el.dataset.board, rec = Act._bmap(board), M = App.M;
    if (!rec || rec.undone || !((rec.changed || []).length + (rec.added || []).length)) { UI.toast('Nothing to undo: those Daktronics button changes were undone or kept.'); return; }
    const mach = M.boardByKey[rec.machine], bd = M.boardByKey[board], arrow = (a, b) => a === b ? esc(b) : '<s class="muted">' + esc(a || '(blank)') + '</s> → ' + esc(b);
    const rows = (rec.changed || []).map(c => '<tr><td>' + arrow(c.wasLabel, c.label) + '</td><td>' + arrow(c.wasPlays || '(its file’s name)', c.plays) + '</td></tr>')
      .concat((rec.added || []).map(a => '<tr><td>' + esc(a.label) + ' <span class="tag">New</span></td><td>' + esc(a.plays) + '</td></tr>')).join('');
    const can = !App.readOnly();
    UI.modal('<div class="modal-h"><div class="modal-t">Daktronics buttons changed on ' + esc(mach ? 'the ' + mach.name : 'the machine') + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b stack" data-bmap-win><p style="margin:0">' + esc((bd ? bd.name + '’s' : 'The board’s') + ' list of Daktronics buttons on the machine changed these ' + C.fmtDate(String(rec.at).slice(0, 10), { weekday: false }) + ', ' + C.fmtTime(String(rec.at).slice(11, 16)) + '. The newest change wins, so they’re in the app now.') + '</p>' +
      '<div class="scroll-x"><table class="tbl"><thead><tr><th>Daktronics button</th><th>File it plays</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="muted ds-sm" style="margin:0">Undo these restores the app’s names; the next board list takes them to the machine. A Daktronics button changed again since stays as it is.</p></div>' +
      '<div class="modal-f"><button class="btn" data-act="closeModal">Close</button>' + (can ? '<button class="btn" data-act="bmapUndo" data-board="' + esc(board) + '" data-fid="bmap-undo">Undo these</button><button class="btn primary" data-act="bmapKeep" data-board="' + esc(board) + '" data-fid="bmap-keep">Keep them</button>' : '') + '</div>', { tag: 'btnmap' });
  },
  _bmapItem(board) { return C.courierButtonTodo(App.M, [], App.now().slice(0, 10), Store.work).find(x => x.go === 'btnmap:' + board) || null; },
  bmapKeep(el) { const x = Act._bmapItem(el.dataset.board); UI.closeModal(); if (x) Store.commit('Done: ' + x.title, tx => Act._todoLog(tx, x, 'Done')); },
  bmapUndo(el) {
    const board = el.dataset.board, rec = Act._bmap(board), key = C.BUTTON_MAP_KEY + board; UI.closeModal(); if (!rec) return;
    const u = C.buttonMapUndo(Store.work, rec), now = App.now();
    Store.commit('Undo the machine’s Daktronics button changes', tx => {
      u.patches.forEach(p => tx.patch('Board Buttons', p.key, Object.assign({}, p.fields, { 'Updated At': now })));  // newer than the machine's list: the next board list takes them back
      u.dels.forEach(k => tx.del('Board Buttons', k));
      tx.patch('Settings', key, { Value: JSON.stringify(Object.assign({}, rec, { undone: true })) });
    });
    const left = (rec.changed || []).length + (rec.added || []).length - u.patches.length - u.dels.length;
    UI.toast('Restored ' + C.plural(u.patches.length + u.dels.length, 'button') + (left ? '; ' + C.plural(left, 'button') + ' changed again since stayed' : '') + '.', '', 6000, { label: 'Undo', run: () => Store.undoStep() });
  }
});
/* Q-056 (Courier decision G): Today › Needs you's "Waiting until after <game>: <file>". Send now tells the courier to copy it during the game (the
 * board's list is written at once when it can); Wait until after leaves it for after the game and the row goes. Each says what it did, with Undo
 * (the press taken back). A press counts only for that version and only until that game ends: a newer file waiting raises the row again. */
Object.assign(Act, {
  async _held(el, send) {
    const d = el.dataset, p = { board: d.board, fileKey: d.file, version: +d.version || 0 }, id = [p.board, p.fileKey, p.version].join('|');
    if (Act._heldBusy === id) return;  // bug-check: a double click asks once, one toast, one Undo
    Act._heldBusy = id;
    let r;
    try { r = await Api.courierHold(Object.assign({ send }, p)); }
    catch (e) {
      UI.toast('Couldn’t ' + (send ? 'send it now' : 'leave it until after') + ': ' + ((e && e.message) || e), 'err');
      if (App.tmp.machines) App.tmp.machines.got = 0; MACH.look();  // bug-check: the game ended or a newer version came: the row is read again
      return;
    } finally { Act._heldBusy = null; }
    MACH.seen({ made: true, machines: r.machines || [] });
    const undo = async () => {
      try {
        const u = await Api.courierHold(Object.assign({ send: null }, p)); MACH.seen({ made: true, machines: u.machines || [] });
        UI.toast(!send ? 'Undone: it’s back in Needs you.' : r.sent ? 'Undone: Send now is off. If the machine already copied it, that copy stays.' : 'Undone: Send now is off; it’s back in Needs you.');
      } catch (e) { UI.toast('Couldn’t undo: ' + ((e && e.message) || e), 'err'); }
    };
    UI.toast(send ? (r.sent ? 'Sent: the machine copies it during the game (never over a file on the screen).' : 'Send now is saved: the machine gets it with the board’s next list, within minutes.') :
      'It waits until after the game.', 'ok', 6000, { label: 'Undo', own: true, run: undo });
  },
  heldSend(el) { return Act._held(el, true); },
  heldWait(el) { return Act._held(el, false); }
});
EDIT_ACTS.add('heldSend'); EDIT_ACTS.add('heldWait');
Object.assign(Act, {
  async _engHeld(el, send) {
    const d = el.dataset, p = { eventKey: d.ev, selectionId: d.sel, generationSequence: +d.gen || 0 }, id = [p.eventKey, p.selectionId, p.generationSequence].join('|');
    if (Act._engHeldBusy === id) return;
    Act._engHeldBusy = id;
    const was = ((App.tmp.machines || {}).engineHeld || []).slice();
    const seen = h => MACH.seen(Object.assign({}, App.tmp.machines, { engineHeld: h || ((App.tmp.machines || {}).engineHeld || []).filter(x => [x.eventKey, x.selectionId, x.generationSequence].join('|') !== id) }));
    let r;
    try { r = await Api.engineHold(Object.assign({ send }, p)); }
    catch (e) {
      UI.toast('Couldn’t ' + (send ? 'send it now' : 'leave it until after') + ': ' + ((e && e.message) || e), 'err');
      if (App.tmp.machines) App.tmp.machines.got = 0; MACH.look();
      return;
    } finally { Act._engHeldBusy = null; }
    seen(r.engineHeld);
    const undo = async () => {
      try {
        const u = await Api.engineHold(Object.assign({ send: null }, p)); seen(u.engineHeld || was);
        UI.toast(!send ? 'Undone: it’s back in Needs you.' : r.sent ? 'Undone: Send now is off. If the Engine already loaded it, it keeps it until the game ends.' : 'Undone: Send now is off; it’s back in Needs you.');
      } catch (e) { UI.toast('Couldn’t undo: ' + ((e && e.message) || e), 'err'); }
    };
    UI.toast(send ? (r.sent ? 'Sent: the Engine takes it during the game, never over what is on air.' : 'Send now is saved: the Engine gets it with the next publish, within minutes, never over what is on air.') :
      'It waits until after the game.', 'ok', 6000, { label: 'Undo', own: true, run: undo });
  },
  engHeldSend(el) { return Act._engHeld(el, true); },
  engHeldWait(el) { return Act._engHeld(el, false); }
});
EDIT_ACTS.add('engHeldSend'); EDIT_ACTS.add('engHeldWait');
