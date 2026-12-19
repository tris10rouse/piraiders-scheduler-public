/**
 * PiRaiders R-113 part 1 (Send to PiRaiders; his Keep on 2093–2100): the window a sent link opens.
 * The bookmark button (Home › General settings › Send to PiRaiders) opens the app with ?send=<a page's address>&t=<its title> (boot.send);
 * Send a link… on Home's Needs you opens the same window with a paste box first (2098). The window looks at the link (Api.sendLook: a
 * Drive file's name and type, nothing inside it read), lists where that kind of link can go, most likely first (C.sendChoices, 2096),
 * asks which event when a choice needs one (C.sendEvents: the coming ones first, 2097), and opens the screen you already have with the
 * link in it. Nothing is kept until you finish there; Close leaves no trace (no draft, no localStorage, no Change Log).
 * R-113 part 2: a Doc or Word file's words into an event's ad's Ad copy… (event, then ad); a calendar link onto the calendar links.
 */
const SEND = {
  /** A link waiting for the next Link… box (an event's Files or a board button): efLink takes it once as the box's text. */
  preset: '',
  take() { const u = SEND.preset; SEND.preset = ''; return u; },
  open(url, title) {
    const u = C.sendLink(url);
    App.tmp.send = { url: u, title: C.sendTitle(title || ''), step: u ? 'look' : 'paste', busy: !!u, typed: url && !u ? String(url).slice(0, 2000) : '' };
    SEND.draw();
    if (u) SEND.look();
  },
  async look() {
    const st = App.tmp.send; if (!st || !st.url) return;
    let r;
    try { r = await Api.sendLook(st.url); } catch (e) { r = { ok: true, kind: C.sendKind(st.url), cant: true, failed: true }; }
    if (App.tmp.send !== st || !UI.modalIs('send')) return;  // closed while it looked: stays closed
    Object.assign(st, { busy: false, step: 'pick', look: r || {} });
    SEND.draw();
  },
  name(st) { const l = st.look || {}; return l.name || st.title || C.linkName(st.url); },
  choices(st) {
    const l = st.look || {};
    if (!l.ok) return [];
    if (st.sendFile) return C.sendFileChoices(l.kind);  // R-114: a sent file's own places
    if (l.cant) return C.sendChoices('web').filter(c => c.id === 'files');  // a file your account can't open can still be linked
    return C.sendChoices(l.kind || C.sendKind(st.url));
  },
  draw() {
    const st = App.tmp.send; if (!st) return;
    const head = '<div class="modal-h"><div class="modal-t">Send to PiRaiders</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>';
    let body = '', foot = '';
    if (st.step === 'files') { body = SENDF.body(st); foot = SENDF.foot(st); }  // R-114 part 1
    else if (st.step === 'paste') {
      // R-114 part 1: files from this computer first (up to 10, 15 MB each), then a page's address
      body = '<div class="row send-files-row" style="gap:12px;flex-wrap:wrap;align-items:center" data-send-files-pick><button class="btn" data-act="sendFilesPick" data-fid="send-files">' + icon('up', 'ico-sm') + 'Choose files…</button>' +
        '<span class="muted ds-2">Up to ' + C.SEND_UP_COUNT + ' files, 15 MB each, or drop them anywhere on the app. They’re saved in PiRaiders Imports.</span>' +
        '<input type="file" multiple hidden data-send-input data-change="sendFilesIn"></div>' +
        '<label class="field">Or a page’s address <span class="hint">Copy it from the address bar (or a message), then paste it here</span>' +
        '<input class="inp" id="sendLinkIn" data-fid="send-link" placeholder="https://…" value="' + esc(st.typed || '') + '"></label>' +
        (st.typed ? '<div class="note warn" data-send-bad>' + icon('warn') + ' That isn’t a page’s address the app can take. It must start with https://.</div>' : '');
      foot = '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="sendNext" data-fid="send-next">Next</button></div>';
    } else if (st.step === 'look') {
      body = BUSY.line('Looking at the link…', 'data-send-wait');
      foot = '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button></div>';
    } else if (st.step === 'pick') {
      const l = st.look || {}, list = SEND.choices(st), ro = App.readOnly();
      const what = l.ok ? C.sendKindWords(l.kind || C.sendKind(st.url)) : '';
      body = '<div class="send-what" data-send-what><b class="send-name">' + esc(SEND.name(st)) + '</b>' + (what ? '<div class="muted ds-2">' + esc(what) + '</div>' : '') +
        '<a class="send-url ds-2" href="' + esc(st.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(st.url) + '">' + esc(st.url) + '</a></div>' +
        (l.ok ? '' : '<div class="note warn" data-send-refused>' + icon('warn') + ' ' + esc(l.error || 'The app can’t take that link.') + '</div>') +
        (l.cant ? '<div class="note" data-send-cant>' + icon('info') + ' Your account can’t open this file' + (l.failed ? ' (or Google didn’t answer)' : '') + ', so the app can’t read it. Ask whoever sent it to share it with you. You can still link it on an event’s Files.</div>' : '') +
        (ro && list.length ? '<div class="note" data-send-ro>' + icon('info') + ' You’re looking at a past school year. Switch to this year to use the link.</div>' : '') +
        (list.length ? '<div class="lbl">Where should it go?</div><div class="stack send-list" style="gap:8px" data-send-choices>' + list.map((c, i) =>
          '<div class="send-row"><button class="btn sm' + (i ? '' : ' primary') + '" data-act="sendPick" data-k="' + esc(c.id) + '" data-fid="send-' + esc(c.id) + '"' + (ro ? ' disabled' : '') + '>' + esc(c.label) + '</button>' +
          '<span class="muted ds-2">' + esc(c.note) + '</span></div>').join('') + '</div>' : '');
      foot = '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">' + (list.length ? 'Cancel' : 'Close') + '</button></div>';
    } else if (st.step === 'event') {
      const c = SEND.choiceOf(st.choice), w = SEND.PICK[c.pick] || 'event';  // R-114 part 2b: or which school, sponsor or session
      body = (st.sendFile && c.pick ? '<p style="margin:0"><b class="send-name">' + esc(st.sendFile.name) + '</b></p>' : '') + '<p style="margin:0">' + esc(c.label) + ': which ' + w + '?</p>' +
        '<input class="inp" type="search" id="sendFind" data-input="sendFind" data-fid="send-find" placeholder="Find ' + (w === 'event' ? 'an' : 'a') + ' ' + w + '" value="' + esc(st.q || '') + '" aria-label="Find ' + (w === 'event' ? 'an' : 'a') + ' ' + w + '">' +
        '<div data-send-evwrap>' + SEND.evList(st) + '</div>';
      foot = '<div class="modal-f"><button class="btn" data-act="sendBack" data-fid="send-back">Back</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button></div>';
    } else if (st.step === 'ad') {
      // R-113 part 2: which of the event's ads gets the Doc's words (a Read first); "words on file" when it already has some
      const ev = App.M.eventByKey[st.ev] || { name: '', date: '' }, ads = C.sendAds(App.M, st.ev);
      body = '<p style="margin:0">' + esc(C.fmtDate(ev.date) + ' · ' + ev.name) + '</p><p style="margin:0"><b>Which ad should get this Doc’s words?</b> Press it: its Ad copy… opens with the words in the box. Nothing saves until you press Save there.</p>' +
        (ads.length ? '<div class="stack send-list" style="gap:8px" data-send-ads>' + ads.map((a, i) =>
          '<div class="send-row"><button class="btn sm' + (i ? '' : ' primary') + ' send-ev" style="justify-content:flex-start" data-act="sendAd" data-key="' + esc(a.key) + '" data-fid="send-ad-' + esc(a.key) + '">' + esc(a.name) + '</button>' +
          '<span class="muted ds-2">' + esc([a.plays === 'Read' ? 'Read by the PA' : a.plays, a.sponsor, a.hasCopy ? 'already has words: the Doc’s replace them in the box, and you can put the old ones back' : ''].filter(Boolean).join(' · ')) + '</span></div>').join('') + '</div>'
          : '<div class="empty" style="padding:12px" data-send-none>This event has no ad on its Files any more.</div>');
      foot = '<div class="modal-f"><button class="btn" data-act="sendBack" data-fid="send-back">Back</button><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button></div>';
    }
    UI.modal(head + '<div class="modal-b stack" data-send>' + body + '</div>' + foot, { tag: 'send', wide: st.step === 'files' });  // R-114: the cards need the room
    const box = $('#sendLinkIn') || (st.step === 'event' && $('#sendFind'));
    if (box) { box.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (box.id === 'sendLinkIn') Act.sendNext(); else { const b = $('[data-act="sendEvent"]'); if (b) b.click(); } } }); setTimeout(() => { box.focus(); if (box.id === 'sendFind') box.setSelectionRange(box.value.length, box.value.length); }, 0); }
  },
  /** R-114 part 2b: what a Library or Training place asks for, in words, and what it says when there is none. */
  PICK: { school: 'school', sponsor: 'sponsor', session: 'training session' },
  NONE: { school: 'No schools yet. Add them in Library › Schools.', sponsor: 'No sponsors yet. Add one on Sponsors first.', session: 'No training sessions this school year yet. Add one in Extras › Training first.' },
  /** A choice by its id, from any kind's list. */
  choiceOf(id) { return ['web', 'slides', 'doc', 'ics'].reduce((a, k) => a.concat(C.sendChoices(k)), []).concat(C.sendFileChoices('pdf'), C.sendFileChoices('picture')).find(x => x.id === id) || { label: '' }; },  // R-114: a file's places too
  /** The events a choice can go on (2097): the coming ones first, at most 12, filtered by the Find box. Ad copy: only events with an ad (part 2). */
  evList(st) {
    const pk = SEND.choiceOf(st.choice).pick;
    if (pk) {  // R-114 part 2b: a school, a sponsor or a training session, A to Z (sessions in the plan's order)
      const all = C.sendTargets(App.M, pk, App.M.year), q = String(st.q || '').trim().toLowerCase();
      const shown = (q ? all.filter(t => t.name.toLowerCase().indexOf(q) >= 0) : all).slice(0, 12);
      return shown.length ? '<div class="stack send-list" style="gap:8px" data-send-events data-send-targets="' + esc(pk) + '">' + shown.map((t, i) =>
        '<button class="btn sm' + (i ? ' ghost' : ' primary') + ' send-ev" style="justify-content:flex-start" data-act="sendEvent" data-event="' + esc(t.key) + '">' + esc(t.name) +
        (t.sub ? ' <span style="font-weight:400;opacity:.8">· ' + esc(t.sub) + '</span>' : '') + '</button>').join('') + '</div>'
        : '<div class="empty" style="padding:12px" data-send-none>' + (all.length ? 'Nothing matches.' : SEND.NONE[pk]) + '</div>';
    }
    const today = C.dayOf(App.now()), adc = SEND.choiceOf(st.choice).ad, all = adc ? C.sendAdEvents(App.M, today) : C.sendEvents(App.M, today), q = String(st.q || '').trim().toLowerCase();
    const shown = (q ? all.filter(e => (e.name + ' ' + C.fmtDate(e.date)).toLowerCase().indexOf(q) >= 0) : all).slice(0, 12);
    return shown.length ? '<div class="stack send-list" style="gap:8px" data-send-events>' + shown.map((e, i) =>
      '<button class="btn sm' + (i ? ' ghost' : ' primary') + ' send-ev" style="justify-content:flex-start" data-act="sendEvent" data-event="' + esc(e.key) + '">' + esc(C.fmtDate(e.date)) + ' · ' + esc(e.name) +
      (e.date < today ? ' <span class="muted" style="font-weight:400">· past</span>' : '') + '</button>').join('') + '</div>'
      : '<div class="empty" style="padding:12px" data-send-none>' + (all.length ? 'No event matches.' : adc ? 'No event has an ad on its Files yet. Put the ad on the event’s Files first, then send the Doc again.' : 'No events this school year yet.') + '</div>';
  },
  /** Open the screen for a choice, with the link in it. ev = the event's key when the choice needs one. */
  async go(id, ev, ad) {
    const st = App.tmp.send; if (!st || !st.url) return;
    const name = SEND.name(st), kind = (st.look && st.look.kind) || C.sendKind(st.url), sf = st.sendFile;
    let url = st.url;
    // R-114 part 1 (3660): a sent file goes on an event only once it is out of PiRaiders Imports (the app never links a file there)
    if (sf && ['files', 'board', 'script', 'media'].indexOf(id) >= 0) {
      if (!App.M.eventByKey[ev]) { UI.toast('That event isn’t in the schedule any more.', 'err'); return; }
      try { const r = await Api.sendPlace({ id: sf.id, event: ev }); SENDF.waitStale(); url = r.url; UI.toast('Moved ' + sf.name + ' into ' + r.where + '.', '', 6000); }
      catch (e) { UI.toast(String(e && e.message || e), 'err', 9000); return; }
    }
    if (sf && SEND.choiceOf(id).pick) return SEND.goPick(id, ev);  // R-114 part 2b
    App.tmp.send = null; UI.closeModal(true);
    const fill = async (open, read) => {
      await open();
      const box = $('#impwLink'); if (!box) return;  // the window couldn't open (it says why)
      box.value = url; read();
    };
    switch (id) {
      case 'events': case 'eventsAi':
        UI.goTo({ tab: 'events', ui: { evView: 'grid' } });
        return fill(() => Act.gImport(), () => Act.gImportLink($('[data-fid="impw-link-go"]')));
      case 'library':  // Q-076 (deck decision 3): the Library's Add… window, at its link step with the link in
        UI.goTo({ tab: 'e-byevent' });
        return LIBADD.open(C.libAddKindOf(kind) || 'slideshow', url);
      case 'contacts': UI.goTo({ tab: 'hm-contacts' }); return fill(() => Act.ctFile(), () => Act.ctFileLink());
      case 'sponsors': UI.goTo({ tab: 'e-sponsors' }); return fill(() => Act.spFile(), () => Act.spFileLink());
      case 'items': UI.goTo({ tab: 'v-items' }); return fill(() => Act.invFile(), () => Act.invFileLink());
      case 'paste': {
        UI.goTo({ tab: 'events', ui: { evView: 'grid' } }); Act.gPaste();
        const b = $('#overlay .modal-b');
        if (b) b.insertAdjacentHTML('afterbegin', '<p class="note" data-send-note style="margin:0">' + icon('info') + ' Open <a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a>, copy its schedule table, then paste it here.</p>');
        return;
      }
      case 'files': case 'board': case 'script': case 'media': {
        if (!App.M.eventByKey[ev]) { UI.toast('That event isn’t in the schedule any more.', 'err'); return; }
        Act.openEvent({ dataset: { event: ev, etab: id === 'board' ? 'board' : 'files' } });
        SEND.preset = url;
        return Act.efLink({ dataset: { event: ev, kind: id === 'board' ? 'Board' : id === 'script' ? 'Script' : id === 'media' ? 'Media' : sf ? 'Other' : C.sendFileKind(kind) } });  // bug-check: never the kind the Files box last held
      }
      case 'adcopy': {  // R-113 part 2: the ad's own Ad copy… window, with the Doc's words read in as its A Google Doc… does; nothing saves until Save
        const row = Store.get('Event Files', ad);
        if (!App.M.eventByKey[ev] || !row) { UI.toast('That ad isn’t on the event any more.', 'err'); return; }
        const id = sf ? '' : C.driveFileId(url); if (!sf && !id) { UI.toast('The app can only read a Google Doc or a Word file in Drive.', 'err'); return; }
        Act.openEvent({ dataset: { event: ev, etab: 'files' } });
        Act.efAdCopy({ dataset: { key: ad } });
        const m = App.tmp.efCopy; if (!$('#efCopyText') || !m) return;
        const r = sf ? await Act._efCopyRead({ data: await INVAI.b64(sf.f), mime: sf.mime || (/\.txt$/i.test(sf.name) ? 'text/plain' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') }) : await Act._efCopyRead({ id });  // R-114: a sent Word file's words from this computer
        if (App.tmp.efCopy !== m) return;  // bug-check: closed, or another ad's window opened while the Doc was read: the words go nowhere
        return Act._efCopyFill(r);
      }
      case 'cal': {  // R-113 part 2 (D-c): one row, All sports and Both schools, waiting for Save; never a second row for the same link
        const has = C.sendCalHas(App.M.db, url);
        UI.goTo({ tab: 'i-setup', ui: { iSetup: 'links' } });
        if (has) { UI.flash('[data-fid="sl-' + cssv(has) + '-calendar"]', true); UI.toast('That calendar link is already on the list.', '', 6000); return; }
        const key = H.newKey('Schedule Links');
        Store.commit('Add a calendar link', tx => tx.put('Schedule Links', { 'Link Key': key, 'Event Type': '', School: '', 'Schedule URL': '', 'Calendar URL': url, Notes: '' }));
        UI.flash('[data-fid="sl-' + cssv(key) + '-calendar"]', true);
        UI.toast('Added to the calendar links. Save to keep it.', '', 8000);
        return;
      }
      default: return;
    }
  },
  /** R-114 part 2b (3250): a sent file for the Library or Training. It moves out of PiRaiders Imports (the server checks it is a picture
   * a logo can be, a saved sponsor, the PiRaiders folder), then: a school's logo goes on (an unsaved change, Undo); a sponsor gets it as an
   * ad not on a game yet (Undo); a training session's Add a material opens with its link in (nothing saves until Add the material). */
  async goPick(id, key) {
    const st = App.tmp.send, sf = st && st.sendFile, M = App.M; if (!sf) return;
    const target = id === 'logo' ? M.schoolByKey[key] : id === 'sponsor' ? M.sponsorByKey[key] : C.trainingPlan(M, M.year).find(s => s.key === key);
    if (!target) { UI.toast({ logo: 'That school isn’t in the Library any more.', sponsor: 'That sponsor isn’t on Sponsors any more.', training: 'That session isn’t in this year’s training any more.' }[id], 'err'); return; }
    if (id === 'logo' && !C.sendLogoOk(sf.name, sf.mime)) { UI.toast('A logo is a PNG, JPG, GIF or WebP picture.', 'err'); return; }
    let r; try { r = await Api.sendPlace({ id: sf.id, to: id, sponsor: id === 'sponsor' ? key : '' }); } catch (e) { UI.toast(String(e && e.message || e), 'err', 9000); return; }
    SENDF.waitStale();
    if (App.tmp.send === st) App.tmp.send = null;
    UI.closeModal(true);
    const name = String(sf.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim();
    if (id === 'logo') {
      UI.goTo({ tab: 'e-schools' });
      App.tmp.scLogoSlot = '';  // the school's main logo, never the girls' one
      SCH.logoSet(key, r.id, '', 'a file you sent');
      UI.flash('[data-fid="sc-' + cssv(key) + '-logo"]', true);
      return;
    }
    if (id === 'sponsor') {
      UI.goTo({ tab: 'e-sponsors', ui: { sponsorKey: key }, to: '[data-sp-page="' + cssv(key) + '"]', focus: false });
      const k = Act._spAdAdd(target, { name: name || target.name, driveId: r.id, link: r.url, playsAs: sf.kind === 'video' ? 'Video' : sf.kind === 'picture' || sf.kind === 'pdf' ? 'Graphic' : '' });
      if (k) UI.toast('Added to ' + target.name + '’s ads; moved into ' + r.where + '. Save to keep it.', '', 9000, { label: 'Undo', run: () => Store.undoStep() });
      if (k) RETIRE.newAd(App.M.sponsorByKey[key], k);  // Q-053: the old ad retires by itself
      return;
    }
    UI.goTo({ tab: 'x-training' });
    TRN.openMaterial(key, '');
    const t = App.tmp.trn; if (!t) return;
    t.f.link = r.url; t.f.title = name;
    TRN.drawMaterial('[data-trn-f="title"]');
    UI.toast('Moved ' + sf.name + ' into ' + r.where + '. Add the material to keep it on the session.', '', 8000);
  },
  /** Home › General settings › Send to PiRaiders (2094): the button to drag to the bookmarks bar, Copy, and what each kind can do. */
  settings() {
    const S = App.M.settings, a = C.appLinkCheck(S, App.openUrl), app = a.url || C.execUrl(App.openUrl), bm = C.sendBookmark(app);
    const how = '<ul class="bk-items send-kinds" data-send-kinds>' +
      '<li><b>A Google Slides deck:</b> Slides to pictures as media, or a link on an event’s Files.</li>' +
      '<li><b>A PowerPoint in Google Drive:</b> the same (Slides to pictures reads it through a Google copy).</li>' +
      '<li><b>A PowerPoint in OneDrive or SharePoint:</b> a link on an event’s Files only. The app can’t read the district’s Microsoft side; put a copy in Drive to make pictures.</li>' +
      '<li><b>A Canva design:</b> a link on an event’s Files only. To use its pictures, download it from Canva as a PDF or pictures and put them in Drive.</li>' +
      '<li><b>A Google Sheet or Excel file:</b> Import events…, contacts…, sponsors… or items…, or a link on Files.</li>' +
      '<li><b>A PDF or a picture in Drive:</b> Import events… (read by Claude), or a link on Files.</li>' +
      '<li><b>A Google Doc or a Word file in Drive:</b> a link on an event’s Files (as a script), or its words into an ad’s Ad copy….</li>' +
      '<li><b>A calendar link (.ics):</b> added to the calendar links (Independent › Settings), or a link on Files.</li>' +
      '<li><b>Any other page:</b> a link on an event’s Files, or Paste a schedule…</li></ul>';
    // 5-second test (round 2): the button reads as a bookmark to drag, not a button to press: a dashed chip with a grab handle, the drag
    // as the lead line, Copy as the quiet other way, the rest folded
    const btn = bm ? '<p class="send-lead" style="margin:0" data-send-lead><b>Drag this to your bookmarks bar:</b></p>' +
        '<div class="row send-bm-row" style="gap:12px;flex-wrap:wrap;align-items:center">' +
        '<a class="send-bm" href="' + esc(bm) + '" data-send-bm draggable="true" title="Drag me to your bookmarks bar"><span class="send-grip" aria-hidden="true">⠿</span>Send to PiRaiders</a>' +
        '<span class="muted ds-2">Then press it on any page (a Slides deck, a schedule). Ctrl+Shift+B shows the bar.</span></div>' +
        '<details class="send-hand" data-send-hand><summary>Can’t drag it?</summary><p class="ds-2">Press Copy, right-click the bookmarks bar › Add page…, name it Send to PiRaiders, paste into URL, and Save.</p>' +
        '<button class="btn sm" data-act="sendCopy" data-fid="send-copy">Copy</button></details>' +
        '<p class="muted ds-2" style="margin:0" data-send-holds>It opens your app at: <span class="app-url-link" title="' + esc(app) + '">…/s/' + esc(C.execId(app).slice(0, 12)) + '…/exec</span> (' + esc(a.url ? a.text : 'the link the app is open at') + ').</p>'
      : '<div class="note warn" data-send-nolink>' + icon('warn') + ' The app doesn’t know its own link yet, so it can’t make the button. Put the link you open the app with in App URL (General settings › Program), then come back.</div>';
    const test = '<details data-send-test><summary>The 2-minute test</summary><ol class="ds-2"><li>Drag the button to your bookmarks bar.</li><li>Open a Google Slides deck, a PowerPoint and a Canva design, and press the button on each.</li>' +
      '<li>The app opens in a new tab with Send to PiRaiders showing the link. If nothing happens, or Chrome won’t keep the bookmark, use Send a link… on Today instead and tell Claude what you saw.</li></ol></details>';
    return Views.setup.panel('Send to PiRaiders', 'A bookmark that sends the page you’re on to the app',
      '<div class="stack" style="gap:12px" data-send-settings>' + btn +
      '<details data-send-what-fold><summary>What it sends, and what the app can do with each kind of link</summary><p class="ds-2">It sends only the page’s address, never what’s on the page, and the app opens in a new tab asking where it should go. On your phone, or if the bookmark is blocked, use <b>Send a link…</b> on Today.</p>' + how + '</details>' + test + '</div>');
  }
};
Object.assign(Act, {
  sendOpen() { SEND.open('', ''); },
  sendNext() {
    const st = App.tmp.send, v = (($('#sendLinkIn') || {}).value || '').trim(); if (!st) return;
    if (!v) { UI.toast('Paste a link first.', 'err'); return; }
    if (!C.sendLink(v)) { st.typed = v.slice(0, 2000); SEND.draw(); return; }
    SEND.open(v, '');
  },
  sendPick(el) {
    const st = App.tmp.send, id = el && el.dataset && el.dataset.k; if (!st || !id || App.readOnly()) return;
    const c = SEND.choices(st).find(x => x.id === id); if (!c) return;
    if (c.event || c.pick) { Object.assign(st, { step: 'event', choice: id, q: '' }); SEND.draw(); return; }  // bug-check (part 2b): a school, sponsor or session too
    SEND.go(id);
  },
  sendEvent(el) {
    const st = App.tmp.send; if (!st || !st.choice || !el || !el.dataset) return;
    if (SEND.choiceOf(st.choice).ad) { Object.assign(st, { step: 'ad', ev: el.dataset.event }); SEND.draw(); return; }  // part 2: then which ad
    SEND.go(st.choice, el.dataset.event);
  },
  sendAd(el) { const st = App.tmp.send; if (st && st.ev && el && el.dataset && !App.readOnly()) SEND.go('adcopy', st.ev, el.dataset.key); },
  sendBack() {
    const st = App.tmp.send; if (!st) return;
    if (st.sendFile && st.step === 'event' && App.tmp.sendFiles) { const fs = App.tmp.sendFiles; if (fs.queue) fs.queue.unshift(st.sendFile); App.tmp.send = fs; fs.cards = fs.queue ? fs.queue.slice() : fs.cards; fs.queue = null; SEND.draw(); return; }  // R-114: back to the files
    st.step = st.step === 'ad' ? 'event' : 'pick'; SEND.draw();
  },
  sendFind(el) { const st = App.tmp.send, w = $('[data-send-evwrap]'); if (st && el && w) { st.q = el.value; w.innerHTML = SEND.evList(st); } },
  async sendCopy() {
    const a = C.appLinkCheck(App.M.settings, App.openUrl), bm = C.sendBookmark(a.url || C.execUrl(App.openUrl)); if (!bm) return;
    try { await navigator.clipboard.writeText(bm); UI.toast('Copied. Paste it as the bookmark’s URL.'); } catch (e) { UI.toast('Couldn’t copy here. Drag the button instead.', 'err'); }
  }
});
/* Pressing the bookmark button inside the app would run it here: it only says what to do with it. */
document.addEventListener('click', ev => {
  const a = ev.target && ev.target.closest && ev.target.closest('[data-send-bm]');
  if (a) { ev.preventDefault(); UI.toast('Drag the button to your bookmarks bar, then press it there on any page.'); }
}, true);

/* R-114 part 1 (Import with AI; his blank marks on 3236–3250 = the leans): Send to PiRaiders takes files as well as links (3236).
 * ⇪ Send in the bar (every screen, beside ✎ Note), a file dropped anywhere on the app, or Send a file or link… on Today opens it (3237).
 * Up to 10 files, 15 MB each (3245): each is saved in PiRaiders Imports (3247) and gets a card: the app's own rules say what it is and where
 * it goes when they can (C.sendGuess, 3238); Claude looks only when they can't (Api.sendClaude, 3239–3243), and the card shows what that
 * cost. Game footage keeps going to the Drop Off folder (3246). Go through n files opens each ticked file's own screen in turn, with the file
 * in it, and a Next file button (3244, 3248). Nothing saves in this window: every place has its own check list and Undo. */
const SENDF = {
  /** Files picked or dropped: the window's files step. Up to C.SEND_UP_COUNT a time; the rest are named as left out. */
  open(list, fix) {
    const all = Array.from(list || []).filter(f => f && typeof f.size === 'number');
    if (!all.length || App.readOnly()) return;
    const take = all.slice(0, C.SEND_UP_COUNT);
    const st = { step: 'files', cards: take.map(f => SENDF.card(f)), left: all.length - take.length, fix: fix || null };  // part 2b: fix = { ev, where } from Still needs
    App.tmp.sendFiles = st; App.tmp.send = st;
    SEND.draw();
    SENDF.work(st);
  },
  /** R-114 part 2a: the files already waiting in PiRaiders Imports (Needs you's row): a card each, already saved there, so nothing is uploaded. */
  async openWaiting() {
    if (App.readOnly()) return;
    let r; try { r = await Api.sendWaiting({ full: true }); } catch (e) { UI.toast(String(e && e.message || e), 'err', 9000); return; }
    SENDF.waitSeen(r);
    const files = (r && r.files) || [];
    if (!files.length) { UI.toast('Nothing is waiting in PiRaiders Imports.'); return; }
    const st = { step: 'files', cards: files.map(x => SENDF.cardHave(x)), left: Math.max(0, (+r.n || 0) - files.length), waiting: true };
    App.tmp.sendFiles = st; App.tmp.send = st;
    SEND.draw();
    SENDF.work(st);
  },
  cardHave(x) {
    const c = SENDF.card({ name: x.name, type: x.mime, size: +x.size || 0 });
    return Object.assign(c, { f: null, id: x.id, url: x.url, have: { headKind: x.headKind || '', never: x.never || '' }, status: c.footage ? 'footage' : 'up', err: '', tick: !c.footage });  // already in Drive: no 15 MB limit to upload
  },
  /** A waiting file's bytes, as a File, for a place that reads it from this computer (Add a receipt…, Add from photos…, Ad copy…). */
  async fileOf(c) {
    if (c.f) return c.f;
    const r = await Api.sendBytes({ id: c.id }), bin = atob(String(r.data || '')), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    c.f = new File([u8], r.name || c.name, { type: r.mime || c.mime || '' });
    return c.f;
  },
  /** Needs you's count of waiting files: fetched after the page is drawn (never while it loads), again after a send, a place or an import,
   * and at most every 10 minutes. App.tmp.sendWait = { n, oldest, at }. */
  waitSeen(r) {
    const old = App.tmp.sendWait, n = r ? +r.n || 0 : 0;
    App.tmp.sendWait = { n, oldest: (r && r.oldest) || '', at: Date.now() };
    if (!old || old.n !== n) { NEEDS._d = null; if ((old || n) && !$('#overlay')) UI.render(); }  // never under an open window: the next redraw shows it
  },
  waitStale() { SENDF._gen = (SENDF._gen || 0) + 1; if (App.tmp.sendWait) App.tmp.sendWait.at = 0; if (typeof NEEDS !== 'undefined') NEEDS._d = null; },
  waitLook() {
    if (SENDF._looking || App.readOnly() || !App.M) return;
    // every 10 minutes; a minute after an edit or a save (an import's file moves to Done when it is saved)
    const w = App.tmp.sendWait, age = w ? Date.now() - w.at : Infinity; if (w && age < 600000 && !(w.rev !== Store.rev && age >= 60000)) return;
    SENDF._looking = true;
    const rev = Store.rev, gen = SENDF._gen || 0;  // bug-check: a file sent while it looked is counted by one more look
    setTimeout(() => WAIT.quiet(() => Api.sendWaiting({})).then(r => { SENDF.waitSeen(r); App.tmp.sendWait.rev = rev; }).catch(() => { App.tmp.sendWait = Object.assign({ n: 0, oldest: '' }, App.tmp.sendWait, { at: Date.now() }); }).then(() => { SENDF._looking = false; if ((SENDF._gen || 0) !== gen) { App.tmp.sendWait.at = 0; NEEDS._d = null; SENDF.waitLook(); } if (typeof NEEDS !== 'undefined') NEEDS.checkingSync(); }), 1500);
  },
  card(f) {
    const g = C.sendGuess({ name: f.name, mime: f.type, size: f.size }, {});
    const c = { f, name: String(f.name || 'File').slice(0, 120), mime: f.type || '', size: f.size, kind: g.it, where: g.where, ev: '', tag: '', why: g.why, cost: 0, tick: !g.footage, footage: g.footage, status: 'up', err: '' };
    if (g.footage) c.status = 'footage';
    else if (f.size > C.SEND_UP_MAX) Object.assign(c, { status: 'err', tick: false, err: 'Over 15 MB: put it in Drive and paste its link instead.' });
    return c;
  },
  /** Upload each file, then let the app's rules (and Claude, when they can't tell) place it. One file at a time. */
  async work(st) {
    // bug-check: closed (Cancel, Esc) while it works: nothing more is uploaded and Claude isn't asked (each look costs)
    const gone = () => { if (App.tmp.send === st && UI.modalIs('send')) return false; if (App.tmp.sendFiles === st) App.tmp.sendFiles = null; if (App.tmp.send === st) App.tmp.send = null; return true; };
    for (const c of st.cards) {
      if (c.status !== 'up') continue;
      if (gone()) return;
      try {
        const up = c.have ? Object.assign({ id: c.id, url: c.url }, c.have) : await Api.sendUpload({ name: c.name, mime: c.mime, data: await INVAI.b64(c.f) });  // part 2a: a waiting file is in Drive already
        if (!c.have) SENDF.waitStale();
        Object.assign(c, { id: up.id, url: up.url, never: up.never || '' });
        let g = C.sendGuess({ name: c.name, mime: c.mime, size: c.size }, { headKind: up.headKind || '' });
        if (st.fix) { const x = C.sendFixGuess(g, c.kind, st.fix, App.M); g = Object.assign({}, g, x); c.ev = x.ev; }  // part 2b: its game, and the place Still needs asked for
        Object.assign(c, { where: g.where, why: g.why, tag: g.sure ? 'app' : '' });
        c.status = !g.sure && c.kind !== 'file' && !c.never && C.aiOptions(App.M.settings).on ? 'look' : 'ready';
        if (c.status === 'ready' && !g.sure) { c.tag = 'unsure'; if (c.never) c.why = c.never + ': pick where it goes'; }
      } catch (e) { Object.assign(c, { status: 'err', tick: false, err: String(e && e.message || e) }); }
      SENDF.redraw(st);
      if (c.status !== 'look') continue;
      if (gone()) return;
      try {
        const seen = (App.tmp.sendLooked || {})[c.id];  // part 2a: a file Claude already looked at this session isn't asked (or paid for) again
        const r = seen || await Api.sendClaude({ id: c.id });
        if (!seen) App.tmp.sendLooked = Object.assign({}, App.tmp.sendLooked, { [c.id]: r });
        c.cost = +r.cost || 0;
        if (r.ok) Object.assign(c, { where: r.where, ev: r.eventKey || (st.fix ? c.ev : ''), why: r.why || '', tag: r.sure ? 'claude' : 'unsure' });
        else Object.assign(c, { tag: 'unsure', why: 'Claude’s answer didn’t fit; pick where it goes' });
      } catch (e) { Object.assign(c, { tag: 'unsure', why: 'Claude couldn’t look (' + String(e && e.message || e).slice(0, 80) + ')' }); }
      c.status = 'ready';
      SENDF.redraw(st);
    }
  },
  redraw(st) { if (App.tmp.send === st && UI.modalIs('send')) SEND.draw(); },
  busy(st) { return st.cards.some(c => c.status === 'up' || c.status === 'look'); },
  goable(st) { return st.cards.filter(c => c.tick && c.status === 'ready'); },
  cost(n) { return Math.max(1, Math.round(n * 100)) + '¢'; },
  tagOf(c) {
    if (c.status === 'up') return tag('Uploading…', 'outline');
    if (c.status === 'look') return tag('Claude is looking…', 'ai');
    if (c.status === 'err' || c.status === 'footage') return '';
    return c.tag === 'app' ? tag('Placed by the app', 'ok') : c.tag === 'claude' ? tag('Claude looked · ' + SENDF.cost(c.cost), 'ai') : tag(c.cost ? 'Not sure · Claude ' + SENDF.cost(c.cost) : 'Not sure', 'warn');
  },
  body(st) {
    const today = C.dayOf(App.now()), evs = C.sendEvents(App.M, today).slice(0, 60);
    const cards = st.cards.map((c, i) => {
      const head = '<div class="send-card-h"><label class="send-tick"><input type="checkbox" data-change="sendFileTick" data-i="' + esc(i) + '" data-fid="send-tick-' + esc(i) + '"' + (c.tick ? ' checked' : '') + (c.status === 'err' || c.footage ? ' disabled' : '') + '>' +
        '<b class="send-name">' + esc(c.name) + '</b></label>' + SENDF.tagOf(c) + '</div>';
      if (c.footage) return '<div class="send-card" data-send-card="' + esc(i) + '">' + head + '<div class="note" data-send-footage>' + icon('info') + ' Footage goes in the Drop Off folder: Independent filming picks it up there.</div></div>';
      if (c.status === 'err') return '<div class="send-card" data-send-card="' + esc(i) + '">' + head + '<div class="note warn" data-send-err>' + icon('warn') + ' ' + esc(c.err) + '</div></div>';
      const ch = C.sendFileChoices(c.kind), cur = ch.find(x => x.id === c.where) || ch[0], off = c.status !== 'ready' ? ' disabled' : '';
      const where = '<select class="inp sm" data-change="sendFileWhere" data-i="' + esc(i) + '" data-fid="send-where-' + esc(i) + '" aria-label="Where ' + esc(c.name) + ' goes"' + off + '>' +
        ch.map(x => '<option value="' + esc(x.id) + '"' + (x.id === cur.id ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select>';
      const ev = cur.event && !cur.ad ? '<select class="inp sm" data-change="sendFileEv" data-i="' + esc(i) + '" data-fid="send-ev-' + esc(i) + '" aria-label="Which event"' + off + '><option value="">Event: you pick it when you get there</option>' +
        evs.map(e => '<option value="' + esc(e.key) + '"' + (e.key === c.ev ? ' selected' : '') + '>' + esc(C.fmtDate(e.date) + ' · ' + e.name) + '</option>').join('') + '</select>' : '';
      return '<div class="send-card" data-send-card="' + esc(i) + '">' + head +
        '<div class="send-card-b"><span class="muted ds-2">' + esc(C.sendKindWords(c.kind)) + ' →</span>' + where + ev + '</div>' +
        (c.why ? '<div class="muted ds-2" data-send-why>' + esc(c.why) + '</div>' : '') + '</div>';
    }).join('');
    return '<p style="margin:0" data-send-lead>' + (SENDF.busy(st) ? 'Saving the files in PiRaiders Imports and looking at each…' : (C.sendTogether(st.cards, App.M).length ? 'Pick where each file goes. Files with an event picked go on it when you press the blue button (Undo takes them off); any others open their own screen after.' : 'Check where each file goes, then go through them. Each opens the screen you already use for it; nothing is saved here.')) + '</p>' +
      (st.left ? '<div class="note warn" data-send-left>' + icon('warn') + ' Only ' + C.SEND_UP_COUNT + ' files at a time: ' + plural(st.left, 'file') + ' left out. Send them after these.</div>' : '') +
      '<div class="stack send-cards" style="gap:8px" data-send-cards>' + cards + '</div>';
  },
  foot(st) {
    // R-114 part 2a (3248): files for events (their Files as script, media or other, with the event picked) go on together, one Undo; the
    // rest go through one at a time. Add is the window's blue button only when nothing else is left to go through.
    // 5-second test (round 1: two buttons read alike, 0 of 4): one blue button. Files with an event picked (their Files as script, media or
    // other) go on together first, one Undo; then any others open their own screens one at a time.
    const add = C.sendTogether(st.cards, App.M).length, n = SENDF.goable(st).length, rest = n - add, b = SENDF.busy(st) || !!st.adding;
    const ev = add === 1 ? 'its event' : 'their events', label = st.adding ? 'Adding…' : !add ? (n === 1 ? 'Go to the file' : 'Go through ' + plural(n, 'file'))
      : !rest ? 'Add ' + plural(add, 'file') + ' to ' + ev : 'Add ' + add + ' to ' + ev + ', then open ' + (rest === 1 ? (SENDF.goable(st).find((c, i) => C.sendTogether(st.cards, App.M).indexOf(st.cards.indexOf(c)) < 0) || {}).name || 'the other' : 'the other ' + rest);  // 5-second test round 2 (0 of 4: “the other” was vague): name it
    return '<div class="modal-f"><span class="grow"></span><button class="btn" data-act="closeModal">Cancel</button>' +
      '<button class="btn primary" data-act="sendFilesGo" data-fid="send-go"' + (n && !b && !(add && App.readOnly()) ? '' : ' disabled') + '>' + label + '</button></div>';
  },
  /** Add n to their events (part 2a, 3247): each file moves out of PiRaiders Imports into your media folder (as one does in Go through,
   * 3660 of part 1), then every row goes on in one change with one Undo. A file that can't move stays on its card with why. */
  async add(st) {
    const idx = C.sendTogether(st.cards, App.M); if (!idx.length) return;
    st.adding = true; SENDF.redraw(st);
    const done = []; let failed = 0;
    for (const i of idx) {
      const c = st.cards[i], kind = C.sendTogetherKind(c.where);
      try {
        const p = c.placed || await Api.sendPlace({ id: c.id, event: c.ev }); c.placed = p;  // bug-check: once moved, it isn't in PiRaiders Imports any more
        const r = await Api.eventFileSave({ url: p.url, kind });
        if (!r || !r.id) throw new Error(((r && r.message) || 'The file wasn’t added.') + ' It’s now in ' + p.where + ': link it from the event’s Files › Link….');
        done.push({ c, kind, r, where: p.where });
      } catch (e) { failed++; Object.assign(c, { status: 'err', tick: false, err: String(e && e.message || e) }); }
      SENDF.redraw(st);
    }
    SENDF.waitStale();
    const rows = [];
    done.forEach(d => {
      const ev = App.M.eventByKey[d.c.ev]; if (!ev) return;
      if (Store.rows('Event Files').some(x => x['Event Key'] === ev.key && x['Drive ID'] === d.r.id)) return;
      const row = C.eventFileRow({ key: H.newKey('Event Files', rows.map(r => r['File Key'])), year: ev.row['School Year'] || App.M.year, event: ev.key, kind: d.kind, name: String(d.r.name || d.c.name).replace(/\.[a-z0-9]{2,5}$/i, '') || 'File', link: d.r.url || '', driveId: d.r.id || '', now: App.now() });
      if (row.Kind === 'Media' && !String(row.Length || '').trim() && d.r.len) row.Length = String(d.r.len);  // R-126
      rows.push(row);
    });
    st.adding = false;
    st.cards = st.cards.filter(c => !done.some(d => d.c === c));
    if (rows.length) Store.commit('Add ' + plural(rows.length, 'sent file') + ' to ' + (rows.length === 1 ? 'its event' : 'their events'), tx => rows.forEach(r => tx.put('Event Files', r)));
    const where = done.length ? done[0].where : '';
    if (!st.cards.length && App.tmp.send === st) { App.tmp.send = null; App.tmp.sendFiles = null; UI.closeModal(true); } else SENDF.redraw(st);
    if (rows.length) UI.toast('Added ' + plural(rows.length, 'file') + ' to ' + (rows.length === 1 ? 'its event' : 'their events') + (where ? '; moved into ' + where : '') + '. Save to keep them.', '', 9000, { label: 'Undo', run: () => Store.undoStep() });
    return failed;  // bug-check: a file that couldn't go on stays on its card with why, and the others wait for you
  },
  /** Open the next ticked file's screen; a toast offers Next file while more wait. */
  async next() {
    const st = App.tmp.sendFiles; if (!st || !st.queue || !st.queue.length) return;
    const c = st.queue.shift(), left = st.queue.length;
    if (!left) App.tmp.sendFiles = null;  // the last one: nothing waits behind it (its screen may stay open a while)
    const done = SENDF.go(c);
    if (left) UI.toast('Send to PiRaiders: ' + plural(left, 'more file') + ' to go.', '', 600000, { label: 'Next file', run: () => SENDF.next() });
    await done;
  },
  async go(c) {
    const look = { ok: true, kind: c.kind, name: c.name };
    const ch = C.sendFileChoices(c.kind).find(x => x.id === c.where) || { id: 'files', event: true };
    if (c.where === 'receipt' || c.where === 'gear' || c.where === 'adcopy') {  // part 2a: a waiting file's bytes first (it isn't on this computer)
      try { await SENDF.fileOf(c); } catch (e) { UI.toast(String(e && e.message || e), 'err', 9000); return; }
    }
    if (c.where === 'receipt' || c.where === 'gear') {
      App.tmp.send = null; UI.closeModal(true);
      UI.goTo({ tab: 'v-items' });
      if (c.where === 'receipt') await Act.invRcptFile({ files: [c.f], value: '' });
      else { Act.invGearOpen(); await Act.invGearFiles({ files: [c.f], value: '' }); }
      Api.sendUsed({ id: c.id }).catch(() => {}).then(() => SENDF.waitStale());
      return;
    }
    App.tmp.send = { url: c.url, title: c.name, step: 'pick', look, sendFile: c };
    if (ch.pick || (ch.event && (ch.ad || !c.ev))) {  // part 2b: which school, sponsor or session
      Object.assign(App.tmp.send, { step: 'event', choice: ch.id, q: '' }); SEND.draw(); return; }
    return SEND.go(ch.id, c.ev);
  }
};
Object.assign(Act, {
  sendFilesPick() { const i = $('[data-send-input]'); if (i) i.click(); },
  sendFilesIn(el) { const list = Array.from((el && el.files) || []); if (el) el.value = ''; if (list.length) SENDF.open(list); },
  sendFileTick(el) { const st = App.tmp.sendFiles, c = st && st.cards[+el.dataset.i]; if (c) { c.tick = !!el.checked; SENDF.redraw(st); } },
  sendFileWhere(el) { const st = App.tmp.sendFiles, c = st && st.cards[+el.dataset.i]; if (c) { c.where = el.value; SENDF.redraw(st); } },
  sendFileEv(el) { const st = App.tmp.sendFiles, c = st && st.cards[+el.dataset.i]; if (c) { c.ev = el.value; SENDF.redraw(st); } },
  sendWaitOpen() { return SENDF.openWaiting(); },  // part 2a: Needs you's row
  /** R-114 part 2b: Send a file… on a Still needs item: choose files from this computer; they come in with this game and the item's place. */
  sendNeedFile(el) {
    const ev = el && el.dataset && App.M.eventByKey[el.dataset.event]; if (!ev || App.readOnly()) return;
    const fix = { ev: ev.key, where: el.dataset.where || '' };
    $$('[data-send-need-input]').forEach(x => x.remove());  // one left from a picker that was cancelled
    const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.hidden = true; i.setAttribute('data-send-need-input', '');
    i.addEventListener('change', () => { const list = Array.from(i.files || []); i.remove(); if (list.length) SENDF.open(list, fix); });
    document.body.appendChild(i); i.click();
  },
  async sendFilesGo() {
    const st = App.tmp.sendFiles; if (!st || SENDF.busy(st) || st.adding) return;
    if (C.sendTogether(st.cards, App.M).length) { if (App.readOnly()) return; if (await SENDF.add(st) || App.tmp.sendFiles !== st) return; }  // part 2a: the event files first
    st.queue = SENDF.goable(st).slice(); if (!st.queue.length) return;
    SENDF.next();
  },
  /** ⇪ Send in the bar: the files left to go through, if any; else the window's first step (choose files or paste a link). */
  sendBar() {
    const st = App.tmp.sendFiles;
    if (st && st.queue && st.queue.length) { App.tmp.send = st; st.cards = st.queue.slice(); st.queue = null; SEND.draw(); return; }
    SEND.open('', '');
  }
});
/* A file dragged over the app shows the drop sign; dropped, it opens Send to PiRaiders (3237). Never over a window (its own drop places
 * take files) or a place on the page that takes the drop itself (it handles the event first), and never on a past school year. */
(function () {
  let hide = 0;
  const sign = () => { let d = $('#sendDrop'); if (!d) { d = document.createElement('div'); d.id = 'sendDrop'; d.className = 'send-drop'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<div class="send-drop-in">' + icon('up') + ' Drop to send to PiRaiders</div>'; document.body.appendChild(d); } return d; };
  const off = () => { clearTimeout(hide); const d = $('#sendDrop'); if (d) d.classList.remove('on'); };
  const files = e => !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0);
  const ours = e => files(e) && !e.defaultPrevented && !$('#overlay') && typeof App !== 'undefined' && App.M && !App.readOnly();
  document.addEventListener('dragover', e => {
    if (!ours(e)) { if (files(e)) off(); return; }
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    sign().classList.add('on'); clearTimeout(hide); hide = setTimeout(off, 250);
  });
  document.addEventListener('drop', e => {
    off(); if (!ours(e)) return;
    e.preventDefault(); SENDF.open(e.dataTransfer.files);
  });
  document.addEventListener('dragend', off);
})();
