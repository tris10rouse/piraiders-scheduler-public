/* R-133 part 2 (row 16b; scope docs/roadmap/scopes/R-133.md part 2; decisions 3379–3390): the Crew form as a student sees it.
 * See it as a student… (See what students would get… before the form is made) on Crews › Availability › Forms' Crew form card and
 * on the Crew row of Settings › Crews › Forms opens this window: the pages on the left, the picture on the right (Core.crewPicture,
 * drawn from the app's own records, never from Google Forms), Computer / Phone, My notes. The choices are buttons that only mark
 * themselves: nothing is saved, sent or made an unsaved change, and they clear when the window closes. No student's details. */
const FPIC = {
  st: null,
  open(trigger) {
    const M = App.M, p = C.crewPicture(M, M.db, M.year);
    FPIC.st = { p, i: 0, phone: false, notes: true, picks: {} };
    UI.modal('<div class="modal-h"><div class="modal-t">' + esc(p.made ? 'The Crew form, as a student sees it' : 'What Make the ' + M.year + ' Crew form would build') + '</div>' +
      '<button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b fp" data-fp>' + FPIC.inner() + '</div>' +
      '<div class="modal-f">' + (p.url ? '<a class="btn" href="' + esc(p.url) + '" target="_blank" rel="noopener" data-fid="fp-real">Open the real form</a>' : '') +
      '<span style="flex:1"></span><button class="btn primary" data-act="closeModal" data-fid="fp-close">Close</button></div>', { wide: true, tag: 'formpic' });
    const md = $('#overlay .modal'); if (md) md.classList.add('xwide');
    const first = $('#overlay [data-fid="fp-next"]'); if (first && trigger !== 'quiet') first.focus();
  },
  /** Redraw the inside only; the cursor goes back to the control that had it. */
  redraw(focusFid) {
    const box = $('#overlay [data-fp]'); if (!box) return;
    box.innerHTML = FPIC.inner();
    const f = focusFid && $('#overlay [data-fid="' + H.css(focusFid) + '"]'); if (f) f.focus();
  },
  inner() {
    const s = FPIC.st, p = s.p, n = p.pages.length;
    const side = p.pages.map((pg, i) => (i === 1 || pg.kind === 'checkin' ? '<div class="fp-sep"></div>' : '') +
      '<button class="fp-p' + (i === s.i ? ' on' : '') + '" data-act="fpGo" data-i="' + esc(i) + '" data-fid="fp-page-' + esc(i) + '"' + (i === s.i ? ' aria-current="page"' : '') + '>' +
      '<span>' + esc(pg.title) + '</span>' + (pg.kind === 'month' ? '<small>' + pg.questions.length + '</small>' : '') + '</button>').join('');
    const legend = s.notes && p.made ? '<div class="fp-side-n" data-fp-legend><b>Only you see these chips:</b><br><span class="fp-mine n">New</span> added in the last 7 days<br><span class="fp-mine t">New time</span> the shift moved since students answered</div>' : '';
    const sideNotes = (p.over ? '<div class="fp-side-n" data-fp-over>Not shown: ' + plural(p.over, 'shift') + ' that ' + (p.over === 1 ? 'is' : 'are') + ' over. Students never see that page.</div>' : '') + legend +
      '';
    const ctl = '<div class="row fp-ctl"><span class="seg" role="group" aria-label="Show it as">' +
      '<button class="seg-b' + (s.phone ? '' : ' on') + '" data-act="fpPhone" data-v="0" aria-pressed="' + !s.phone + '" data-fid="fp-computer">Computer</button>' +
      '<button class="seg-b' + (s.phone ? ' on' : '') + '" data-act="fpPhone" data-v="1" aria-pressed="' + s.phone + '" data-fid="fp-phone">Phone</button></span>' +
      (p.made ? '<button class="btn sm ghost fp-notes" data-act="fpNotes" aria-pressed="' + s.notes + '" data-fid="fp-notes">' + (s.notes ? '☑' : '☐') + ' My notes</button>' : '') +  // before it's made nothing is new or moved
      '<span class="fp-pgof" data-fp-safe>A picture from the app’s records: try the choices, nothing is saved or sent.</span></div>';  // 5-second test: up where the eye starts
    return ctl + '<div class="fp-win"><nav class="fp-side" aria-label="Pages">' + side + sideNotes + '</nav>' +
      '<div class="fp-stage preview-doc' + (s.phone ? ' phone' : '') + '" data-fp-stage><div class="fp-col">' + FPIC.band() + FPIC.page() + '</div></div></div>';
  },
  band() {
    const p = FPIC.st.p, months = p.pages.filter(x => x.kind === 'month').length, ci = p.pages[p.pages.length - 1];
    if (!p.made) return '<div class="fp-ban acc" data-fp-band="notmade">Not made yet: ' + plural(p.questions, 'shift question') + ' on ' + plural(months, 'month page') + ', then the skills check-in (' + plural(ci.groups.length, 'position') + ').</div>';
    if (p.closed) return '<div class="fp-ban" data-fp-band="closed">Closed: students can’t answer it any more.</div>';
    if (p.testing) return '<div class="fp-ban warn" data-fp-band="testing">Testing only: students don’t have this link yet.</div>';
    return '';
  },
  choice(qid, v, label) {
    const on = FPIC.st.picks[qid] === v;
    return '<button class="fp-opt" role="radio" aria-checked="' + on + '" data-act="fpPick" data-q="' + esc(qid) + '" data-v="' + esc(v) + '"><span class="fp-rad' + (on ? ' on' : '') + '"></span>' + esc(label) + '</button>';
  },
  page() {
    const s = FPIC.st, p = s.p, pg = p.pages[s.i], n = p.pages.length, last = s.i === n - 1;
    const req = ' <span class="fp-req" aria-hidden="true">*</span>';
    let body = '';
    if (pg.kind === 'intro') {
      body = '<div class="fp-card top"><h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p><p class="fp-m">Signed in with your school Google account · your email is recorded with your answers</p><p class="fp-m"><span class="fp-req">*</span> Indicates required question</p></div>' +
        '<div class="fp-card"><h4>' + esc(pg.title) + '</h4>' + pg.help.split('\n\n').map(t => '<p>' + esc(t) + '</p>').join('') + '</div>';
    } else {
      body = '<div class="fp-card top"><h4>' + esc(pg.title) + '</h4><p class="fp-m">' + esc(pg.help) + '</p></div>';
      if (pg.kind === 'month') body += pg.questions.map((q, k) => '<div class="fp-card" role="radiogroup" aria-label="' + esc(q.title) + '" data-fp-q="' + esc(q.key) + '"><h4>' + esc(q.title) + req +
        (s.notes && q.isNew ? '<span class="fp-mine n" data-fp-chip="new">New</span>' : '') + (s.notes && q.retimed ? '<span class="fp-mine t" data-fp-chip="time">New time</span>' : '') + '</h4>' +
        '<p class="fp-m">' + esc(q.help) + '</p>' + q.choices.map(c => FPIC.choice('m' + s.i + '-' + k, c, c)).join('') + '</div>').join('');
      else body += pg.items.map((it, k) => {
        const id = 'c' + k, h = '<h4>' + esc(it.title) + (it.required ? req : '') + '</h4>';
        if (it.kind === 'grid') return '<div class="fp-card" data-fp-grid><div class="fp-gridwrap">' + h + '<table class="fp-grid"><thead><tr><th></th>' + it.cols.map(c => '<th scope="col">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
          it.rows.map((r, ri) => '<tr><th scope="row">' + esc(r) + '</th>' + it.cols.map(c => { const qid = id + '-' + ri, on = s.picks[qid] === c;
            return '<td><button class="fp-cell" role="radio" aria-checked="' + on + '" aria-label="' + esc(r + ': ' + c) + '" data-act="fpPick" data-q="' + esc(qid) + '" data-v="' + esc(c) + '"><span class="fp-rad' + (on ? ' on' : '') + '"></span></button></td>'; }).join('') + '</tr>').join('') + '</tbody></table></div></div>';
        if (it.kind === 'choice') return '<div class="fp-card" role="radiogroup" aria-label="' + esc(it.title) + '">' + h + it.choices.map(c => FPIC.choice(id, c, c)).join('') + '</div>';
        return '<div class="fp-card">' + h + '<div class="fp-text">Your answer</div></div>';
      }).join('');
    }
    const pct = Math.round((s.i + 1) / n * 100);
    return body + '<div class="fp-nav"><span class="row">' + (s.i > 0 ? '<button class="fp-btn o" data-act="fpStep" data-v="-1" data-fid="fp-back">Back</button>' : '') +
      (last ? '<button class="fp-btn" data-act="fpSubmit" data-fid="fp-submit">Submit</button>' : '<button class="fp-btn" data-act="fpStep" data-v="1" data-fid="fp-next">Next</button>') + '</span>' +
      '<span class="fp-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:' + pct + '%"></i></span><span class="fp-m">Page ' + (s.i + 1) + ' of ' + n + '</span></div>';
  },
  go(i, fid) {
    const s = FPIC.st; if (!s) return; s.i = Math.max(0, Math.min(s.p.pages.length - 1, i)); FPIC.redraw(fid);
    const st = $('#overlay [data-fp-stage]'); if (st) st.scrollTop = 0;
  }
};

Object.assign(Act, {
  formPic() { FPIC.open(); },
  fpGo(el) { FPIC.go(+el.dataset.i, 'fp-page-' + el.dataset.i); },
  fpStep(el) {
    const s = FPIC.st; if (!s) return; const to = s.i + (+el.dataset.v), last = to >= s.p.pages.length - 1;
    FPIC.go(to, +el.dataset.v < 0 ? (to > 0 ? 'fp-back' : 'fp-next') : (last ? 'fp-submit' : 'fp-next'));
  },
  fpPhone(el) { if (!FPIC.st) return; FPIC.st.phone = el.dataset.v === '1'; FPIC.redraw(FPIC.st.phone ? 'fp-phone' : 'fp-computer'); },
  fpNotes() { if (!FPIC.st) return; FPIC.st.notes = !FPIC.st.notes; FPIC.redraw('fp-notes'); },
  fpPick(el) {
    const s = FPIC.st; if (!s) return; const q = el.dataset.q, v = el.dataset.v;
    if (s.picks[q] === v) delete s.picks[q]; else s.picks[q] = v;
    const sel = el.closest('[role=radiogroup], tr') || el.parentElement;
    (sel ? sel.querySelectorAll('[data-act="fpPick"][data-q="' + CSS.escape(q) + '"]') : []).forEach(b => { const on = s.picks[q] === b.dataset.v; b.setAttribute('aria-checked', on); b.querySelector('.fp-rad').classList.toggle('on', on); });
  },
  fpSubmit() { UI.toast('Nothing is sent from this picture: it’s what a student would see.', '', 5000); }
});
