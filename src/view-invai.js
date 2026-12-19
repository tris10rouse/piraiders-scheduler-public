/* 2.81.2 (2092): Keep the photos says a shortcut. */
/* 2.80.0 (R-104, R-105; your Keep on 2044–2045): Claude reads it, in Inventory › Items.
 * Add from photos…: up to 10 photos, shrunk here to 1600 px; Claude lists the gear; Import items' own check screen decides (a match by serial
 * number, or name in the same kit, fills blanks only; a line Claude wasn't sure of starts unticked). Keep the photos puts each one on the items
 * seen in it (PiRaiders › Inventory › Added from photos until you press Add; then each new item's own folder: 2.81.1, decision 2092).
 * Add a receipt…: one PDF or photo, kept in PiRaiders › Inventory › Receipts; each line goes on the item with its model number (a line of 2 = two
 * items), as Cost (one item's price) and Bought (the receipt's date), with a Receipt line in the item's history that opens the file. */
const INVAI = {
  MAX_PHOTOS: 10,
  on() { return C.aiOptions(App.M.settings).on; },
  /** A file as base64 (no data: prefix). */
  async b64(f) { const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let j = 0; j < buf.length; j += 8192) bin += String.fromCharCode.apply(null, buf.subarray(j, j + 8192)); return btoa(bin); },
  /** A photo shrunk to max px on its long side, as a JPEG: { data, mime, w, h }. A HEIC photo the browser can't open says so. */
  shrink(f, max) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => {
        try {
          const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
          URL.revokeObjectURL(url); ok({ data: cv.toDataURL('image/jpeg', 0.85).split(',')[1], mime: 'image/jpeg', w, h });
        } catch (e) { URL.revokeObjectURL(url); no(e); }
      };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error(/\.(heic|heif)$/i.test(f.name || '') ? 'this browser can’t open HEIC photos: save it as a JPG (on an iPhone: Settings › Camera › Formats › Most Compatible)' : 'not a photo this browser can open')); };
      im.src = url;
    });
  },
  /* ---- Add from photos… */
  gearModal() {
    const t = App.tmp.invg; if (!t) return;
    const M = App.M, kits = C.equipList(M, 'Equipment Kits'), places = C.invOptions(M.settings).places, n = t.photos.length;
    const list = n ? '<div class="stack" style="gap:4px" data-gear-list>' + t.photos.map((p, i) => '<div class="row" style="gap:8px"><span class="tag outline">Photo ' + (i + 1) + '</span><span class="grow">' + esc(p.name) + ' <span class="muted">' + p.w + '×' + p.h + '</span></span><button class="btn xs ghost" data-act="invGearDrop" data-i="' + esc(i) + '" aria-label="Take off ' + esc(p.name) + '">Remove</button></div>').join('') + '</div>' : '<p class="muted" style="margin:0">No photos yet.</p>';
    const body = '<p class="muted" style="margin:0;font-size:13px">Photos of a shelf, an open kit or close-ups of labels. Claude lists the gear it can see (name, make and model, serial number) and you check each one before anything is added. A serial number is copied only when it’s clear on a label, never guessed. Up to ' + INVAI.MAX_PHOTOS + ' photos.</p>' +
      '<div class="row" style="gap:8px"><button class="btn sm" data-act="invGearPick" data-fid="inv-gear-pick"' + (n >= INVAI.MAX_PHOTOS || t.busy ? ' disabled' : '') + '>' + icon('plus', 'ico-sm') + 'Choose photos…</button><input type="file" multiple accept="image/*" style="display:none" data-change="invGearFiles" data-gear-input>' + (t.busy ? '<span class="muted">' + esc(t.busy) + '</span>' : '') + '</div>' + list +
      (t.error ? '<div class="note bad" data-gear-err>' + esc(t.error) + '</div>' : '') +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><label class="fld" style="min-width:150px"><span>Use</span><select class="sel sm" data-change="invGearSet" data-k="use" data-fid="inv-gear-use">' + C.INV_USES.map(u => opt(u, u, t.use)).join('') + '</select></label>' +
      (t.use === 'Crew' ? '' : '<label class="fld" style="min-width:150px"><span>Kit</span><select class="sel sm" data-change="invGearSet" data-k="kit" data-fid="inv-gear-kit">' + opt('', 'No kit', t.kit) + kits.map(k => opt(k, k, t.kit)).join('') + '</select></label>') +
      '<label class="fld" style="min-width:150px"><span>Where it lives</span><select class="sel sm" data-change="invGearSet" data-k="where" data-fid="inv-gear-where">' + opt('', 'Not set', t.where) + places.map(p => opt(p, p, t.where)).join('') + '</select></label></div>' +
      '<label class="cbx"><input type="checkbox" data-change="invGearSet" data-k="keep" data-fid="inv-gear-keep"' + (t.keep ? ' checked' : '') + '> Keep the photos on the items (a shortcut in each new item’s folder, PiRaiders › Inventory › its tag, when you press Add)</label>';
    const foot = IMPW.foot({ why: t.busy ? '' : 'Choose a photo first.', go: { act: 'invGearRead', fid: 'inv-gear-go', label: 'Read with Claude', disabled: !(n && !t.busy) } });  // 2.89.0 (R-118 slice 6, 2303): Cancel, then the blue button
    UI.modal(IMPW.head('Add from photos') + '<div class="modal-b stack">' + body + '</div>' + foot, { tag: 'invg', wide: true });
  },
  /* ---- Add a receipt… */
  rcptModal() {
    const t = App.tmp.invr; if (!t) return;
    const M = App.M, R = t.R, items = C.invItems(M).filter(it => it.status !== 'Retired');
    const lbl = it => INV.label(it) + (it.make ? ' · ' + it.make : '') + (it.cost ? ' · $' + it.cost : '');
    const rows = R.rows.map((r, i) => {
      const pick = t.picks[i], cur = pick && pick !== 'new' && pick !== 'skip' ? INV.item(pick) : null;
      const was = r.noPrice ? 'No price read: Cost stays as it is' : cur && (String(cur.cost) !== '' && +cur.cost !== +r.each ? 'Cost $' + cur.cost + ' → $' + r.each.toFixed(2) : '') + (cur && R.date && t.bought && cur.bought && cur.bought !== R.date ? (cur.cost !== '' && +cur.cost !== +r.each ? '; ' : '') + 'Bought ' + C.fmtDate(cur.bought, { year: true }) + ' → ' + C.fmtDate(R.date, { year: true }) : '');
      return '<div class="ct-f-row ' + (pick === 'skip' ? 'same' : pick === 'new' ? 'new' : 'fill') + '" data-rcpt-row="' + esc(i) + '"><div class="grow"><b>' + esc(r.what) + '</b> <span class="tnum">' + (r.noPrice ? 'no price' : '$' + esc(r.each.toFixed(2))) + '</span>' + (was ? '<div class="muted" style="font-size:13px" data-rcpt-was>' + esc(was) + '</div>' : '') + '</div>' +
        '<select class="sel sm" style="max-width:280px" data-change="invRcptPick" data-i="' + esc(i) + '" data-fid="inv-rcpt-' + esc(i) + '" aria-label="Which item: ' + esc(r.what) + '">' + opt('skip', 'Skip this line', pick) + opt('new', 'New item', pick) +
        items.filter(it => it.key === pick || !Object.keys(t.picks).some(j => +j !== i && t.picks[j] === it.key)).map(it => opt(it.key, lbl(it), pick)).join('') + '</select></div>';
    }).join('');
    const on = R.rows.filter((r, i) => t.picks[i] && t.picks[i] !== 'skip'), add = on.filter((r, i) => t.picks[R.rows.indexOf(r)] === 'new').length, upd = on.length - add;
    const body = '<p style="margin:0"><b>' + esc(R.store || 'The receipt') + '</b>' + (R.date ? ', ' + esc(C.fmtDate(R.date, { year: true })) : '') + ': ' + plural(R.rows.length, 'item') + '. <span class="muted">Read by Claude (' + esc(t.model) + ', ' + t.seconds + ' s). Saved in ' + esc(t.where) + '.</span></p>' +
      (R.unsure ? '<div class="note warn" data-rcpt-unsure>' + esc(C.AI_UNSURE + R.unsure) + '</div>' : '') +
      '<p class="muted" style="margin:0;font-size:13px">Each line goes on the item with its model number; pick another, New item, or Skip. Cost is the price of one (tax and shipping left out).</p>' +
      (R.rows.length ? '<div class="stack" style="gap:4px;max-height:50vh;overflow:auto">' + rows + '</div>' : '<div class="note">Claude found no items on it. Nothing to add.</div>') +
      '<div class="row" style="gap:12px;flex-wrap:wrap;align-items:center">' + (R.date ? '<label class="cbx"><input type="checkbox" data-change="invRcptBought" data-fid="inv-rcpt-bought"' + (t.bought ? ' checked' : '') + '> Set Bought to ' + esc(C.fmtDate(R.date, { year: true })) + '</label>' : '') +
      (add ? '<label class="row" style="gap:8px">New items’ Use <select class="sel sm" style="width:auto" data-change="invRcptUse" data-fid="inv-rcpt-use">' + C.INV_USES.map(u => opt(u, u, t.use)).join('') + '</select></label>' : '') + '</div>';
    const foot = IMPW.foot({ why: 'Nothing to add: pick what each line is.', go: { act: 'invRcptApply', fid: 'inv-rcpt-apply', label: C.importGoLabel(add, upd), disabled: !(add || upd) } });  // 2.89.0 (2303)
    UI.modal(IMPW.head('Add a receipt') + '<div class="modal-b stack">' + body + '</div>' + foot, { tag: 'invr', wide: true });
  }
};
Object.assign(INV, {
  /** The Items buttons (only while AI is on in Home › Settings › AI). */
  claudeTools() {
    if (!INVAI.on()) return '';
    // Backlog B-10 part 2 (IV-6): these two sit in Items' More ways to add… (INV.addMore); the receipt's file box stays on the page (claudeInput)
    return '<button data-act="invAddPick" data-do="invGearOpen" data-fid="inv-gear" title="Claude lists the gear in your photos; you check each one">' + icon('plus', 'ico-sm') + 'Add from photos…</button>' +
      '<button data-act="invAddPick" data-do="invRcptOpen" data-fid="inv-rcpt" title="Claude reads a receipt and puts the cost and date on the items">' + icon('plus', 'ico-sm') + 'Add a receipt…</button>';
  },
  claudeInput() { return INVAI.on() ? '<input type="file" accept="application/pdf,image/*" style="display:none" data-change="invRcptFile" data-rcpt-input>' : ''; },
  /** Backlog B-10 part 2 (IV-6): the other ways to add, under Items' More ways to add…. */
  addMore(el) {
    UI.pop(el, '<div class="stack" role="group" aria-label="More ways to add" data-inv-addmore style="gap:4px;min-width:220px">' +
      '<button data-act="invAddPick" data-do="invManyOpen" data-fid="inv-many" title="Type your gear one per line">' + icon('plus', 'ico-sm') + 'Add several…</button>' +
      '<button data-act="invAddPick" data-do="invFile" data-fid="inv-file" title="A spreadsheet with a Name column, from PiRaiders Imports or a link">' + icon('plus', 'ico-sm') + 'Import items…</button>' +
      INV.claudeTools() + '</div>');
  }
});
Object.assign(Act, {
  /** A second click on More ways to add… closes its menu (the page's click closed it a moment ago: don't open it again). */
  invAddMore(el, e) { if (UI._popAnchor === el && e && typeof e === 'object' && e.timeStamp && UI._popClosed >= e.timeStamp && !$('#pop')) return; INV.addMore(el); },
  /** A pick in More ways to add…: the menu closes, then the usual action runs (the receipt's file box opens in the same click). */
  invAddPick(el) { const a = el.dataset.do; UI.closePop(); if (a && Act[a]) Act[a](el); },
  invGearOpen() { App.tmp.invg = App.tmp.invg && !App.tmp.invg.busy ? Object.assign(App.tmp.invg, { error: '' }) : { photos: [], use: 'Crew', kit: '', where: '', keep: true }; INVAI.gearModal(); },
  invGearBack() { App.tmp.invf = null; if (App.tmp.invg) INVAI.gearModal(); else Act.invGearOpen(); },
  invGearPick() { const i = document.querySelector('[data-gear-input]'); if (i) i.click(); },
  invGearDrop(el) { const t = App.tmp.invg; if (!t) return; t.photos.splice(+el.dataset.i, 1); INVAI.gearModal(); },
  invGearSet(el) { const t = App.tmp.invg; if (!t) return; const k = el.dataset.k; t[k] = k === 'keep' ? el.checked : el.value; if (k === 'use' && t.use === 'Crew') t.kit = ''; INVAI.gearModal(); },
  async invGearFiles(el) {
    const t = App.tmp.invg, files = Array.from(el.files || []); el.value = ''; if (!t || !files.length) return;
    const room = INVAI.MAX_PHOTOS - t.photos.length, bad = [];
    t.busy = 'Getting the photos ready…'; t.error = ''; INVAI.gearModal();
    for (const f of files.slice(0, room)) { try { const p = await INVAI.shrink(f, 1600); t.photos.push(Object.assign({ name: (f.name || 'Photo').slice(0, 80) }, p)); } catch (e) { bad.push((f.name || 'A photo') + ': ' + (e.message || e)); } }
    if (files.length > room) bad.push('only ' + INVAI.MAX_PHOTOS + ' photos at a time');
    t.busy = ''; t.error = bad.length ? 'Not added: ' + bad.join('; ') + '.' : '';
    if (App.tmp.invg === t && UI.modalIs('invg')) INVAI.gearModal();
  },
  async invGearRead() {
    const t = App.tmp.invg; if (!t || !t.photos.length || t.busy) return;
    if (App.tmp.aiGearBusy) { UI.toast('Claude is still reading your photos.', 'err'); return; }
    const O = C.aiOptions(App.M.settings), n = t.photos.length;
    UI.closeModal(); App.tmp.aiGearBusy = true;
    AIWAIT.start({ title: 'Claude is looking at your gear', what: plural(n, 'photo'), files: t.photos.map(p => p.name), model: C.aiModelLabel(O.models.gear), effort: O.effort.gear });
    let r = null, err = '';
    try { r = await Api.aiGear({ photos: t.photos.map(p => ({ data: p.data, mime: p.mime })), keep: !!t.keep }); } catch (e) { err = e.message || String(e); } finally { App.tmp.aiGearBusy = false; }
    const waiting = AIWAIT.isOpen(); AIWAIT.end(err ? 'fail' : 'done');
    const show = () => Act._invGearDone(r, err, t);
    if ($('#overlay') && !waiting) { UI.toast(err ? 'Claude couldn’t read the photos this time.' : 'The gear from your photos is ready to check.', err ? 'err' : '', 600000, { label: 'Show', run: show }); return; }
    show();
  },
  _invGearDone(r, err, t) {
    if ($('#overlay')) UI.closeModal();
    if (err) { App.tmp.invg = Object.assign(t, { error: err }); INVAI.gearModal(); return; }
    if (App.ui.mode !== 'inv') UI.setMode('inv');
    if (App.ui.tab !== 'v-items') { App.ui.tab = 'v-items'; App.persistUI(); UI.render(); }
    const G = C.aiGearRows(r, { use: t.use, kit: t.kit, where: t.where, photos: t.photos.length });
    if (!G.rows.length) { App.tmp.invg = Object.assign(t, { error: 'Claude saw no gear in ' + (t.photos.length === 1 ? 'that photo' : 'those photos') + '. Try closer photos, with the labels showing.' }); INVAI.gearModal(); return; }
    const plan = C.invFilePlan(App.M, G.rows), picks = {}; plan.items.forEach((it, i) => { if ((it.state === 'new' || it.state === 'fill') && !G.unsure[i]) picks[i] = true; });
    App.tmp.invf = { step: 'check', name: 'Add from photos (' + plural(t.photos.length, 'photo') + ')', tab: '', fileId: '', plan, picks, dropped: 0, gear: { photo: G.photo, files: r.files || [], where: r.kept ? r.where : '', model: r.model, seconds: r.seconds } };
    INV.fileModal();
  },
  invRcptOpen() { const i = document.querySelector('[data-rcpt-input]'); if (i) i.click(); },
  async invRcptFile(el) {
    const f = (el.files || [])[0]; el.value = ''; if (!f) return;
    if (App.tmp.aiRcptBusy) { UI.toast('Claude is still reading a receipt.', 'err'); return; }
    const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
    if (!pdf && !/^image\//.test(f.type || '') && !/\.(heic|heif)$/i.test(f.name || '')) { UI.toast('Use a PDF or a photo of the receipt.', 'err'); return; }
    if (pdf && f.size > C.EVENT_FILE_MAX) { UI.toast(f.name + ' is over 10 MB.', 'err'); return; }
    let src; try { src = pdf ? { data: await INVAI.b64(f), mime: 'application/pdf' } : await INVAI.shrink(f, 2000); } catch (e) { UI.toast((f.name || 'That photo') + ': ' + (e.message || e) + '.', 'err', 9000); return; }
    const O = C.aiOptions(App.M.settings), name = (f.name || 'Receipt').slice(0, 100);
    if ($('#overlay')) UI.closeModal();
    App.tmp.aiRcptBusy = true;
    AIWAIT.start({ title: 'Claude is reading the receipt', what: name, files: [name], model: C.aiModelLabel(O.models.receipt), effort: O.effort.receipt });
    let r = null, err = '';
    try { r = await Api.aiReceipt({ data: src.data, mime: src.mime, name: pdf ? name : name.replace(/\.[a-z0-9]+$/i, '') + '.jpg' }); } catch (e) { err = e.message || String(e); } finally { App.tmp.aiRcptBusy = false; }
    const waiting = AIWAIT.isOpen(); AIWAIT.end(err ? 'fail' : 'done');
    const show = () => Act._invRcptDone(r, err, name);
    if ($('#overlay') && !waiting) { UI.toast(err ? 'Claude couldn’t read ' + name + ' this time.' : 'The receipt is ready to check.', err ? 'err' : '', 600000, { label: 'Show', run: show }); return; }
    show();
  },
  _invRcptDone(r, err, name) {
    if ($('#overlay')) UI.closeModal();
    if (err) {
      UI.modal(IMPW.head('No receipt read') + '<div class="modal-b stack" data-ai-err><div class="note bad">' + esc(err) + '</div><div class="muted" style="font-size:13px">Nothing was changed.</div></div><div class="modal-f"><span class="grow"></span>' + (/Settings › (General › )?AI/.test(err) ? '<button class="btn" data-act="aiGoSettings">Open Settings › General › AI</button>' : '') + '<button class="btn primary" data-act="closeModal">OK</button></div>');
      return;
    }
    if (App.ui.mode !== 'inv') UI.setMode('inv');
    if (App.ui.tab !== 'v-items') { App.ui.tab = 'v-items'; App.persistUI(); UI.render(); }
    const R = C.aiReceiptPlan(App.M, r.receipt), picks = {}; R.rows.forEach((x, i) => { picks[i] = x.item || 'new'; });
    App.tmp.invr = { R, picks, bought: !!R.date, use: 'Crew', file: r.file, fileName: r.fileName || name, where: r.where || 'Drive', model: r.model, seconds: r.seconds };
    INVAI.rcptModal();
  },
  invRcptPick(el) { const t = App.tmp.invr; if (!t) return; t.picks[el.dataset.i] = el.value; INVAI.rcptModal(); },
  invRcptUse(el) { const t = App.tmp.invr; if (!t) return; t.use = el.value; INVAI.rcptModal(); },
  invRcptBought(el) { const t = App.tmp.invr; if (!t) return; t.bought = el.checked; INVAI.rcptModal(); },
  invRcptApply() {
    const t = App.tmp.invr; if (!t) return; const R = t.R, now = App.now(), text = r => C.rcptLogText(R.store, R.date, r.each);
    const opts = C.invOptions(App.M.settings), taken = {};
    App.tmp.invr = null; UI.closeModal();
    let n = 0, fl = 0;
    const nDone = Store.commit('Receipt: ' + (R.store || t.fileName), tx => {
      R.rows.forEach((r, i) => {
        const pick = t.picks[i], log = key => tx.put('Item Log', { 'Log Key': H.newKey('Item Log'), 'Item Key': key, At: now.slice(0, 16), Kind: 'Receipt', Text: text(r), Who: '', Due: '', Ref: '', 'File ID': t.file || '' });
        if (!pick || pick === 'skip') return;
        if (pick === 'new') {  // a new item: named as the receipt has it, its type from the name, the next free tag (as Add several…)
          const name = r.what.replace(/\s+/g, ' ').slice(0, 80), type = C.invTypeOf(name, opts.types) || 'Other', use = t.use || 'Crew', tg = C.invTagSuggest(App.M, { type, use, name }, taken); taken[tg] = 1;
          const key = H.newKey('Inventory'); tx.put('Inventory', C.invRow({ key, name, type, use, kit: '', tag: tg, make: name, where: '', bought: t.bought ? R.date : '', cost: r.noPrice ? '' : r.each, now })); log(key); n++; return;
        }
        if (!Store.get('Inventory', pick)) return;
        tx.patch('Inventory', pick, Object.assign(r.noPrice ? {} : { Cost: r.each }, { 'Updated At': now }, t.bought && R.date ? { Bought: R.date } : {})); log(pick); fl++;
      });
      IMPW.record(tx, { kind: 'Inventory', id: t.file || ('receipt ' + now.slice(0, 16)), name: 'Receipt: ' + t.fileName, added: n, updated: fl });
    });
    if (nDone) IMPW.saved((n ? plural(n, 'item') + ' added' : '') + (n && fl ? ', ' : '') + (fl ? plural(fl, 'item') + ' with the cost' + (t.bought && R.date ? ' and date' : '') : '') + (n || fl ? '' : 'Nothing changed') + (n || fl ? '; the receipt is on each one’s history' : ''));  // 2.89.0 (R-118 slice 6, 2298): saved at once
  }
});
['invAddPick', 'invGearOpen', 'invGearBack', 'invGearPick', 'invGearDrop', 'invGearSet', 'invGearFiles', 'invGearRead', 'invRcptOpen', 'invRcptFile', 'invRcptPick', 'invRcptUse', 'invRcptBought', 'invRcptApply'].forEach(a => EDIT_ACTS.add(a));
