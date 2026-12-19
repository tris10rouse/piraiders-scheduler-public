/* R-86 (row 24j, decisions 3681–3690): matchup pictures for BoxCast. Crews › Files › BoxCast import gets a Picture column, Make matchup pictures (N)
 * and Download pictures (N); Settings › Crews › BoxCast gets a Matchup pictures part with a live preview. Each picture is drawn here, on a canvas
 * at BoxCast's 1280 × 720, from Core.matchupPlan (Library › Schools' logos, names and mascots; the event's type, date, start, place and a short
 * note): nothing about a student is ever on it. The PNG goes to the server (Api.matchupPut), which keeps it in Exports › BoxCast › Matchup
 * pictures; the page then writes one Event Files row per event (Kind BoxCast picture) with what it was drawn from, in one Undo step. */
const MXP = {
  W: 1280, H: 720, FONT: '"Barlow Condensed","Arial Narrow","Roboto Condensed",Arial,sans-serif', BODY: '"Barlow","Segoe UI",Arial,sans-serif',
  t: null,
  /** A picture source loaded once per session: { im, tainted } or { err }. A web link is tried with CORS first, so a PNG can be made from it. */
  load(src) {
    const c = App.tmp.mxImg = App.tmp.mxImg || {};
    if (c[src]) return c[src];
    const one = cors => new Promise(ok => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
    return (c[src] = (async () => {
      const web = /^https:/i.test(src);
      let im = await one(web); if (im) return { im, tainted: false };
      if (web) { im = await one(false); if (im) return { im, tainted: true }; }
      delete c[src]; return { err: 'the picture didn’t open' };
    })());
  },
  /** The background: { im } (null = plain dark), or { err } in his words. Read from Drive once per session and per picture. */
  async bg() {
    const id = C.matchupOptions(App.M.settings).bg; if (!id) return { im: null };
    const c = App.tmp.mxBg; if (c && c.id === id) return c.got;
    const got = (async () => {
      let r; try { r = await Api.matchupBg(); } catch (e) { return { err: String((e && e.message) || e) }; }
      if (!r || r.none || !r.data) return { im: null };
      const x = await this.load('data:' + (r.mime || 'image/png') + ';base64,' + r.data);
      return x.im ? { im: x.im, name: r.name } : { err: 'The background picture didn’t open in this browser.' };
    })();
    // the server reads the saved setting: a background not saved yet isn't kept, so the picture after the save uses it
    if (!Store.pending.has('Settings\u0001' + C.MATCHUP_KEYS.bg)) { App.tmp.mxBg = { id, got }; got.then(x => { if (x.err && App.tmp.mxBg && App.tmp.mxBg.got === got) App.tmp.mxBg = null; }); }  // bug-check: a failed read is tried again next time
    return got;
  },
  /** A school's logo as a picture: { im, tainted } or { err }. Drive logos come through LOGO's copies (read from Drive once). */
  async logo(l) {
    if (!l) return { err: 'no logo' };
    if (l.link) return this.load(l.link);
    const m = LOGO.mem();
    if (m[l.id] === undefined) {
      let r; try { r = await Api.logoImages({ ids: [l.id] }); } catch (e) { r = null; }
      const src = String(((r && r.images) || {})[l.id] || ''); m[l.id] = src; if (src) LOGO.keep({ [l.id]: src });
    }
    return C.logoSrcOk(m[l.id]) ? this.load(m[l.id]) : { err: 'its logo can’t be read from Drive' };
  },
  /** Everything one picture needs: { bg, left, right } as loaded pictures. */
  async parts(plan) {
    const [bg, left, right] = await Promise.all([this.bg(), plan.left && plan.left.logo ? this.logo(plan.left.logo) : null, plan.right && plan.right.logo ? this.logo(plan.right.logo) : null]);
    return { bg, left, right };
  },
  /** Text at most w wide: the font shrinks (down to 60%) before it is cut. */
  fit(g, text, w, size, weight, family) {
    let s = size; g.font = weight + ' ' + s + 'px ' + family;
    while (s > size * 0.6 && g.measureText(text).width > w) { s -= 2; g.font = weight + ' ' + s + 'px ' + family; }
    if (g.measureText(text).width <= w) return text;
    let t = text; while (t.length > 1 && g.measureText(t + '…').width > w) t = t.slice(0, -1);
    return t + '…';
  },
  card(g, x, y, w, h, r) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 10; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); g.restore();
  },
  /** A logo contain-fit in a box. */
  logoIn(g, im, x, y, w, h) {
    const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, k = Math.min(w / iw, h / ih), dw = iw * k, dh = ih * k;
    g.imageSmoothingQuality = 'high'; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  },
  /** Draw one picture on a 2d context already scaled to 1280 × 720 (the mock's layout, docs/roadmap/mocks/R-86-matchups.html). */
  draw(g, plan, p) {
    const W = this.W, H = this.H, bg = p.bg && p.bg.im;
    if (bg) { const iw = bg.naturalWidth || bg.width, ih = bg.naturalHeight || bg.height, k = Math.max(W / iw, H / ih); g.drawImage(bg, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); }  // cover-fit
    else { const gr = g.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, W * 0.7); gr.addColorStop(0, '#35415a'); gr.addColorStop(0.55, '#1a2233'); gr.addColorStop(1, '#0d1220'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, H - 120, W, 120); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, H - 120, W, 3);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const sp = v => { if ('letterSpacing' in g) g.letterSpacing = v; };
    if (plan.top) { g.fillStyle = '#e9edf5'; sp('4px'); const t = this.fit(g, plan.top.toUpperCase(), W - 160, 40, '700', this.FONT); g.fillText(t, W / 2, 78); sp('0px'); }
    const name = (side, cx, y, w) => {
      g.fillStyle = '#fff'; g.fillText(this.fit(g, side.name.toUpperCase(), w, 52, '800', this.FONT), cx, y);
      if (side.mascot) { g.fillStyle = '#d8dde6'; g.fillText(this.fit(g, side.mascot, w, 28, '600', this.BODY), cx, y + 44); }
    };
    if (plan.kind === 'match') {
      [[plan.left, 150, p.left], [plan.right, 830, p.right]].forEach(([side, x, lg]) => {
        if (!side) return;
        this.card(g, x, 150, 300, 300, 28);
        if (lg && lg.im) this.logoIn(g, lg.im, x + 30, 180, 240, 240);
        name(side, x + 150, 498, 380);
      });
      g.fillStyle = '#fff'; g.font = '800 110px ' + this.FONT; g.fillText('VS', W / 2, 300);
    } else {
      if (plan.left && plan.left.logo) { this.card(g, 490, 120, 300, 300, 28); if (p.left && p.left.im) this.logoIn(g, p.left.im, 520, 150, 240, 240); }
      g.fillStyle = '#fff'; g.fillText(this.fit(g, String(plan.title || '').toUpperCase(), 1000, 60, '800', this.FONT), W / 2, plan.left && plan.left.logo ? 488 : 330);
    }
    // the bottom line: date and time bold, the place lighter
    const y = H - 58, a = plan.when, b = plan.place ? ' · ' + plan.place : '';
    g.font = '700 44px ' + this.FONT; let wa = g.measureText(a).width; g.font = '600 44px ' + this.FONT; let wb = g.measureText(b).width;
    const k = Math.min(1, (W - 80) / Math.max(1, wa + wb)); g.save(); g.translate(W / 2, y); g.scale(k, k); g.textAlign = 'left';
    g.font = '700 44px ' + this.FONT; g.fillStyle = '#fff'; g.fillText(a, -(wa + wb) / 2, 0); g.font = '600 44px ' + this.FONT; g.fillStyle = '#c9d2e0'; g.fillText(b, -(wa + wb) / 2 + wa, 0); g.restore();
  },
  /** One picture as a PNG (base64), or an error in his words. */
  async png(plan) {
    const p = await this.parts(plan);
    if (p.bg && p.bg.err) throw new Error(p.bg.err);
    [[plan.left, p.left], [plan.right, p.right]].forEach(([side, lg]) => {
      if (!side || !side.logo) return;
      if (!lg || lg.err) throw new Error('the logo of ' + side.name + ' didn’t open (' + ((lg && lg.err) || 'no picture') + ')');
      if (lg.tainted) throw new Error('the logo of ' + side.name + ' is a web link the app can’t put in a picture: save the picture into Drive and pick it in Library › Schools');  // 3689
    });
    const cv = document.createElement('canvas'); cv.width = this.W; cv.height = this.H;
    this.draw(cv.getContext('2d'), plan, p);
    return cv.toDataURL('image/png').split(',')[1];
  },
  /** Draw every small picture on the screen (the Picture column, the setting's preview), after the screen is drawn. */
  later() { if (this.t) return; this.t = setTimeout(() => { this.t = null; this.drawAll(); }, 0); },
  async drawAll() {
    const list = Array.from(document.querySelectorAll('canvas[data-mx-key]')); if (!list.length) return;
    const ents = {}; this.entries(true).forEach(e => { ents[e.key] = e; });
    for (const cv of list) {
      const e = ents[cv.dataset.mxKey]; if (!e || !cv.isConnected) continue;
      const plan = C.matchupPlan(App.M, e), p = await this.parts(plan); if (!cv.isConnected) continue;
      const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(cv.width / this.W, cv.height / this.H);
      this.draw(g, plan, Object.assign({}, p, { bg: p.bg && p.bg.err ? { im: null } : p.bg }));
      cv.dataset.mxDrawn = plan.hash;
    }
  },
  /** Every upcoming broadcast (all: the rest of the season) or the screen's range. */
  entries(all) { return all ? C.boxcastEntries(App.M, {}) : Views.export.boxEntries(); },
  /** One row's picture: plan and state. */
  of(e) { const plan = C.matchupPlan(App.M, e); return Object.assign({ plan }, C.matchupState(App.M, e, plan)); },
  /** The Picture cell: a small picture and its tag, or why there is none. */
  cell(e) {
    const x = this.of(e), ro = App.readOnly();
    if (x.state === 'nologo') return '<div class="mx-th none" data-mx-none="' + esc(e.key) + '">No logo</div><div class="mx-why">' + x.plan.missing.map(s => '<span>' + esc('No logo: ' + s.name) + '</span>' +
      (ro ? '' : s.key ? ' <button class="btn xs ghost" data-act="scLogo" data-key="' + esc(s.key) + '" data-fid="mx-find-' + esc(e.key) + '">Find it…</button>' : ' <button class="btn xs ghost" data-act="go" data-tab="e-schools" data-fid="mx-find-' + esc(e.key) + '" title="' + esc(s.name + ' isn’t in Library › Schools yet') + '">Add it…</button>')).join('<br>') + '</div>';
    const t = x.state === 'made' ? tag('Picture made', 'ok') : x.state === 'stale' ? tag(C.matchupStaleWords(x.changed), 'warn') + (e.exported ? '<div class="muted ds-2">Make it again, then change the picture in BoxCast</div>' : '') : '<span class="muted ds-2">Not made yet</span>';
    return '<canvas class="mx-th" width="192" height="108" data-mx-key="' + esc(e.key) + '" role="img" aria-label="' + esc('Matchup picture: ' + e.name) + '"></canvas><div class="mx-tag" data-mx-state="' + esc(x.state) + '">' + t + '</div>';
  },
  /** The ticked rows that need a picture (none or out of date), and the made ones in the range. */
  counts(entries, chosen) {
    const make = [], skip = [], made = [];
    entries.forEach(e => { const x = this.of(e); if (x.state === 'made') made.push(e); if (chosen.indexOf(e) < 0) return; if (x.state === 'none' || x.state === 'stale') make.push(e); else if (x.state === 'nologo') skip.push({ e, x }); });
    return { make, skip, made };
  },
  buttons(entries, chosen) {
    const n = this.counts(entries, chosen), ro = App.readOnly() ? ' disabled' : '';
    this.later();
    // 5-second test (round 1, 0/4 after making: the next step looked like plain text): the button with work to do is the outlined one
    const lead = !n.make.length && n.made.length;
    return '<button class="btn sm' + (lead ? ' ghost' : '') + '" data-act="mxMake" data-fid="mx-make"' + (n.make.length ? '' : ' disabled') + ro + ' title="Draws a 1280 × 720 picture for each ticked broadcast that has none, or whose picture is out of date">Make matchup pictures (' + n.make.length + ')</button>' +
      '<button class="btn sm' + (lead ? '' : ' ghost') + '" data-act="mxZip" data-fid="mx-zip"' + (n.made.length ? '' : ' disabled') + ' title="One zip of this range’s pictures, in date order">Download pictures (' + n.made.length + ')</button>';
  },
  /** Settings › Crews › BoxCast › Matchup pictures. */
  setup(ro) {
    const S = App.M.settings, o = C.matchupOptions(S), K = C.MATCHUP_KEYS, link = String(S[K.bg] || '');
    const seg = (k, label, items, cur) => '<div class="row mx-opt"><span class="mx-opt-l">' + esc(label) + '</span><div class="seg sm" role="group" aria-label="' + esc(label) + '">' + items.map(([v, l]) => '<button class="' + (cur === v ? 'on' : '') + '" data-act="mxOpt" data-k="' + esc(k) + '" data-v="' + esc(v) + '" aria-pressed="' + (cur === v) + '" data-fid="mx-' + esc(k) + '-' + esc(v) + '"' + ro + '>' + esc(l) + '</button>').join('') + '</div></div>';
    const next = this.entries(true).filter(e => !C.matchupPlan(App.M, e).missing.length)[0] || this.entries(true)[0];
    this.later();
    return '<div class="field mx-set" style="margin-top:16px" data-find="Matchup pictures" data-find-hint="The background, top line, under each logo and bottom line of the BoxCast matchup pictures" data-fid="pref-matchup">Matchup pictures <span class="hint">Files › BoxCast import › Make matchup pictures draws each broadcast’s thumbnail (1280 × 720) with these</span>' +
      '<div class="mx-set-grid"><div class="stack" style="gap:8px">' +
      '<label class="field">Background picture <span class="hint">A 16:9 picture in your Drive (your design without words), 1280 × 720 or bigger. Blank = a plain dark background</span><input class="inp" type="url" value="' + esc(link) + '" placeholder="https://drive.google.com/file/d/…" data-change="mxBg" data-fid="mx-bg"' + ro + '></label>' +
      seg('top', 'Top line', [['sport', 'The sport (and note)'], ['school', 'Your school’s name'], ['none', 'Nothing']], o.top) +
      seg('under', 'Under each logo', [['mascot', 'School and mascot'], ['school', 'School only']], o.under) +
      seg('bottom', 'Bottom line', [['place', 'Date, time and place'], ['time', 'Date and time']], o.bottom) +
      '<p class="muted ds-2" style="margin:0">Logos come from Library › Schools (the girls’ logo on girls’ games). The time is the event’s start, not the broadcast’s. A note shows on top only when it’s one short line.</p></div>' +
      '<div class="mx-prev-box">' + (next ? '<canvas class="mx-prev" width="640" height="360" data-mx-key="' + esc(next.key) + '" role="img" aria-label="' + esc('Preview: ' + next.name) + '"></canvas><div class="muted ds-2">Preview: ' + esc(next.name) + '</div>' : '<div class="note">No upcoming broadcast to preview.</div>') + '</div></div></div>';
  }
};
Object.assign(Act, {
  /** Make matchup pictures (N): the R-168 window, one picture at a time; then one commit (one Undo). */
  async mxMake() {
    if (App.readOnly()) return;
    if (App.tmp.mxBusy) { UI.toast('Still making the pictures.', 'err'); return; }
    if (Store.pending.has('Settings\u0001' + C.MATCHUP_KEYS.bg)) { UI.toast('Save first: the app reads the new background picture from the saved settings.', 'err', 8000); return; }
    const V = Views.export, entries = V.boxEntries(), sel = App.ui.boxSel || {}, chosen = entries.filter(e => !e.errors.length && V.boxOn(e, sel));
    const n = MXP.counts(entries, chosen); if (!n.make.length) return;
    App.tmp.mxBusy = true;
    const s = SLW.open({ title: 'Make matchup pictures', unit: 'picture', deck: plural(n.make.length, 'broadcast') + ' · 1280 × 720', label: '', n: n.make.length });
    n.skip.forEach(k => s.steps.push({ t: 'Skipped ' + k.e.name + ': no logo for ' + k.x.plan.missing.map(m => m.name).join(' and ') }));  // 3686
    s.state = 'pics'; s.t0 = performance.now(); SLW.draw();
    const made = [], bad = [];
    const bg = await MXP.bg();
    if (bg.err) { App.tmp.mxBusy = false; SLW.end('error', 'No picture was made. ' + bg.err); return; }
    for (const e of n.make) {
      if (s.cancel) break;
      const plan = C.matchupPlan(App.M, e);
      try {
        const data = await MXP.png(plan);
        const r = await Api.matchupPut({ event: e.key, data, name: plan.fileName }); if (!r || r.error || r.message) throw new Error((r && (r.error || r.message)) || 'no answer');
        if (!s.where) { s.where = r.where; s.folderUrl = r.folderUrl || ''; s.steps.push('Saving in ' + r.where); }
        made.push({ e, plan, r }); s.steps.push('Made ' + plan.fileName);
      } catch (x) { const w = e.name + ': ' + String((x && x.message) || x); bad.push(w); s.steps.push({ t: w }); }
      s.done++; s.ms = performance.now() - s.t0; SLW.draw();
    }
    App.tmp.mxBusy = false;
    if (!made.length) { SLW.end('error', bad.length ? 'No picture was made. ' + bad.join('; ') + '.' : 'Stopped before any picture was made. Nothing changed.'); return; }
    const M = App.M, now = App.now(), used = [];
    Store.commit('Matchup pictures (' + made.length + ')', tx => made.forEach(m => {
      const old = C.matchupRow(M, m.e.key), ev = M.eventByKey[m.e.key]; if (!ev) return;
      if (old && Store.get('Event Files', old['File Key'])) { const r = C.matchupRowFor({ key: old['File Key'], year: old['School Year'], event: ev.key, plan: m.plan, made: m.r, now }); tx.patch('Event Files', old['File Key'], { Name: r.Name, Link: r.Link, 'Drive ID': r['Drive ID'], Data: r.Data, 'Added At': r['Added At'] }); }
      else { const k = H.newKey('Event Files', used); used.push(k); tx.put('Event Files', C.matchupRowFor({ key: k, year: M.year, event: ev.key, plan: m.plan, made: m.r, now })); }
    }));
    s.made = made.length; s.doneMsg = plural(made.length, 'matchup picture') + ' made. Next: Download pictures, under the list.';
    s.donePlain = true; s.extra = '<button class="btn primary" data-act="mxZipEnd" data-fid="mx-zip-end">' + icon('down', 'ico-sm') + 'Download pictures</button>';
    const tail = ' Saved in ' + (s.where || 'Exports › BoxCast › ' + C.MATCHUP_FOLDER) + '. Next: Download pictures, then add each one on BoxCast’s confirmation screen after the CSV import.';
    if (bad.length || made.length < n.make.length) SLW.end('part', 'Only ' + made.length + ' of ' + n.make.length + ' pictures were made' + (s.cancel && !bad.length ? ' (you pressed Cancel)' : '') + '.' + tail);
    else SLW.end('done', plural(made.length, 'picture') + ' made.' + tail);
  },
  /** The window's Download pictures: saves first (the zip is made from the saved pictures), then the zip. */
  async mxZipEnd() {
    UI.closeModal(); SLW.st = null;
    if (Store.pending.size && !App.readOnly()) { try { await App.save(false, true); } catch (e) { /* its own message */ } }
    Act.mxZip();
  },
  /** Download pictures (N) (3690): one zip of the range's pictures, in date order. */
  async mxZip() {
    if (App.tmp.mxZipBusy) return;
    if ([...Store.pending.keys()].some(k => k.indexOf('Event Files\u0001') === 0)) { UI.toast('Save first: the zip is made from the saved pictures.', 'err', 8000); return; }
    const V = Views.export, ents = V.boxEntries().filter(e => MXP.of(e).state === 'made').sort((a, b) => a.date.localeCompare(b.date) || String(a.start).localeCompare(String(b.start)) || a.name.localeCompare(b.name));
    if (!ents.length) return;
    const sc = App.ui.boxScope, label = sc === 'season' ? 'rest of ' + App.M.year : sc === 'semester' ? V.boxSem().label : C.fmtMonth(App.ui.month);
    App.tmp.mxZipBusy = true; UI.toast('Zipping ' + plural(ents.length, 'picture') + '…', '', 4000);
    let r; try { r = await Api.matchupZip({ events: ents.map(e => e.key), label }); } catch (e) { App.tmp.mxZipBusy = false; UI.toast(String((e && e.message) || e), 'err', 10000); return; }
    App.tmp.mxZipBusy = false;
    const sk = (r && r.skipped) || [];
    UI.modal('<div class="modal-h"><div class="modal-t">Download pictures</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b stack" data-mx-zipwin>' +
      '<p style="margin:0">' + esc(plural(r.files || 0, 'picture')) + ', named by date so they sort like BoxCast’s confirmation screen.</p>' +
      (r.url ? '<p style="margin:0"><a class="btn primary" href="' + esc(r.url) + '" target="_blank" rel="noopener" data-mx-zip-link>' + icon('down', 'ico-sm') + 'Download ' + esc(r.name) + '</a></p>'
        : '<div data-mx-zip-names><b>' + esc(r.name) + '</b><ol class="muted" style="margin:4px 0 0;padding-left:16px">' + (r.names || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ol></div>') +
      (r.demo ? '<p class="muted" style="margin:0">The preview has no Google Drive: the app saves this zip in ' + esc(r.where) + ' and downloads it.</p>' : r.where ? '<p class="muted" style="margin:0">Saved in ' + esc(r.where) + '.</p>' : '') +
      (sk.length ? '<div class="note warn" data-mx-zip-skip><b>Not in the zip:</b><ul style="margin:4px 0 0;padding-left:16px">' + sk.map(x => '<li>' + esc(x.name) + ': ' + esc(x.why) + '</li>').join('') + '</ul></div>' : '') +
      '</div><div class="modal-f"><button class="btn" data-act="closeModal">Close</button></div>');
  },
  mxOpt(el) {
    if (App.readOnly()) return;
    const k = C.MATCHUP_KEYS[el.dataset.k]; if (!k) return;
    const dflt = { top: 'sport', under: 'mascot', bottom: 'place' }[el.dataset.k];
    Act._settingDflt(k, el.dataset.v, el.dataset.v === dflt, 'Matchup pictures: ' + el.textContent);
  },
  mxBg(el) {
    if (App.readOnly()) return;
    const v = String(el.value || '').trim(), id = C.driveFileId(v);
    if (v && !id) { UI.toast('Paste the Drive link of the picture (open it in Drive and copy the address bar).', 'err', 8000); el.value = String(App.M.settings[C.MATCHUP_KEYS.bg] || ''); return; }
    App.tmp.mxBg = null;
    Act._settingDflt(C.MATCHUP_KEYS.bg, v, v === '', v ? 'Matchup background picture' : 'No matchup background picture');
  }
});
['mxMake', 'mxOpt', 'mxBg'].forEach(a => EDIT_ACTS.add(a));
