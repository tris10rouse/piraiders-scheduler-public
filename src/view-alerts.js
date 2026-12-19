/**
 * PiRaiders Scheduler: Home › Settings › Email alerts (2.57.0, R-83, decisions 1603–1622).
 * The switches, each alert's "how soon", the quiet hours, what would go out now, the last 50 sent and Send a test alert.
 * The rules are Core.alertOptions / alertsDue / alertPlan; the server's hourly run (gas/Alerts.gs) sends them.
 */
Object.assign(Views.setup, {
  /** What is due now with what's on screen (unsaved changes included). */
  alertsNow() {
    return C.alertsDue(App.M, { db: Store.work, SK: App.SK, HM: App.HM, trips: FT.all(), hiringFacts: C.hiringFacts(Store.work, App.HM) });
  },
  alerts() {
    const S = App.M.settings, A = C.alertOptions(S), st = App.tmp.alerts, dis = App.readOnly() ? ' disabled' : '';
    if (!st && !App.tmp.alertsAsk && !SetFind.building) { App.tmp.alertsAsk = true; setTimeout(() => Act.alertCheck(), 0); }
    const sent = C.alertsSent(S), seen = {}; sent.forEach(r => { seen[r.k] = r; });
    const at = x => x ? C.fmtDate(String(x).slice(0, 10)) + ', ' + C.fmtTime(String(x).slice(11, 16)) : '';
    const hour = +String(App.M.now).slice(11, 13), quiet = A.quietFrom === A.quietTo ? false : A.quietFrom > A.quietTo ? (hour >= A.quietFrom || hour < A.quietTo) : (hour >= A.quietFrom && hour < A.quietTo);
    const hours = []; for (let h = 0; h <= 23; h++) hours.push([String(h), C.fmtTime(C.pad(h) + ':00')]);
    const hourSel = (k, fid, cur) => '<select class="sel" data-change="alertQuiet" data-k="' + esc(k) + '" data-fid="' + esc(fid) + '"' + dis + '>' + hours.map(([v, l]) => opt(v, l, String(cur))).join('') + '</select>';
    const soon = k => {
      if (k[3] === 'days') return '<input class="in" type="number" min="0" max="30" style="width:64px" value="' + A.n[k[0]] + '" data-change="alertN" data-kind="' + esc(k[0]) + '" data-fid="al-n-' + esc(k[0]) + '" aria-label="' + esc(k[1]) + ': days before"' + dis + '> days before';
      if (k[3] === 'hour') return 'the day before, from ' + '<select class="sel" data-change="alertN" data-kind="' + esc(k[0]) + '" data-fid="al-n-' + esc(k[0]) + '" aria-label="' + esc(k[1]) + ': from"' + dis + '>' + hours.map(([v, l]) => opt(v, l, String(A.n[k[0]]))).join('') + '</select>';
      return 'when it happens';
    };
    let status = '';
    if (!st) status = BUSY.line('Checking…');
    else if (st.error) status = '<div class="note warn">Couldn’t check: ' + esc(st.error) + '</div>';
    else {
      const L = st.last, kv = [['Status', A.on ? '<span class="tag ok">On</span> checked every hour' : '<span class="tag outline">Off</span>']];
      kv.push(['Goes to', st.preview ? 'you (the preview never sends)' : st.to && st.to.length ? esc(st.to.join(' and ')) : 'no address found']);
      if (L) kv.push([L.test ? 'Last test' : 'Last alert', L.ok ? esc(at(L.at)) + ' · ' + plural(L.count || 0, 'item') : '<span class="tag bad">Failed</span> ' + esc(at(L.at))]);
      status = '<dl class="kv" style="gap:8px 16px">' + kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' +
        (L && !L.ok ? '<div class="note bad" style="margin-top:12px">' + esc(L.message) + '</div>' : '') + (st.note ? '<div class="note warn" style="margin-top:12px">' + esc(st.note) + '</div>' : '');
    }
    const rows = C.ALERT_KINDS.map(k => '<tr data-alert="' + esc(k[0]) + '"><td><label class="check"><input type="checkbox" data-change="alertKind" data-kind="' + esc(k[0]) + '" data-fid="al-on-' + esc(k[0]) + '"' + (!A.off[k[0]] ? ' checked' : '') + dis + '> <b>' + esc(k[1]) + '</b></label><div class="muted" style="font-size:13px">' + esc(k[2]) + '</div></td><td>' + soon(k) + '</td></tr>').join('');
    const due = this.alertsNow(), label = id => (C.ALERT_KINDS.find(k => k[0] === id) || [id, id])[1];
    const stateOf = a => !A.on ? ['outline', 'Alerts are off'] : A.off[a.kind] ? ['outline', 'This alert is off'] : seen[a.key] ? ['ok', 'Sent ' + at(seen[a.key].at)] : quiet ? ['warn', 'Waits for ' + C.fmtTime(C.pad(A.quietTo) + ':00')] : ['info', 'Goes out within the hour'];
    const nowList = due.length ? '<ul class="al-now" style="margin:0;padding-left:16px">' + due.map(a => { const s = stateOf(a); return '<li data-alert-key="' + esc(a.key) + '"><b>' + esc(label(a.kind)) + ':</b> ' + esc(a.title) + (a.when && a.when !== 'now' ? ' <span class="muted">(' + esc(a.when) + ')</span>' : '') + ' <span class="tag ' + s[0] + '">' + esc(s[1]) + '</span></li>'; }).join('') + '</ul>'
      : '<div class="muted">Nothing urgent right now.</div>';
    const last = sent.slice(-50).reverse();
    const lastList = last.length ? '<div class="scroll-x"><table class="tbl al-sent"><thead><tr><th>Sent</th><th>Alert</th></tr></thead><tbody>' + last.map(r => '<tr><td style="white-space:nowrap">' + esc(at(r.at)) + '</td><td>' + esc(r.t) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="muted">No alerts sent yet.</div>';
    const pend = [C.ALERT_KEY, C.ALERT_SET_KEY].some(k => Store.pending.has('Settings\u0001' + k));
    return this.panel('Email alerts', 'One email when something can’t wait for the weekly email', '<div class="stack" style="gap:16px">' +
      '<p class="muted" style="margin:0">Only to you, at the weekly email’s addresses (Settings › General › Weekly email › Send to). Each thing is sent once; it’s sent again only if it changes. Ticking or skipping its To-do item stops it. Students show as first name and last initial, with no contact details.</p>' +
      '<label class="check"><input type="checkbox" data-change="alertAll" data-fid="al-all"' + (A.on ? ' checked' : '') + dis + '> Send me email alerts</label>' + status +
      '<div class="scroll-x"><table class="tbl al-kinds"><thead><tr><th>Alert</th><th>How soon</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="field" data-find="Quiet hours"><b>Quiet hours</b> <span class="hint">Nothing is sent from</span> ' + hourSel('quietFrom', 'al-qfrom', A.quietFrom) + ' <span class="hint">to</span> ' + hourSel('quietTo', 'al-qto', A.quietTo) + ' <span class="hint">What came up waits and goes out then, in one email</span></div>' +
      '<div><h3 style="margin:0 0 8px;font-size:16px">Would go out now</h3>' + nowList + '</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="alertTest"' + (App.tmp.alertBusy ? BUSY.attr(1) : App.readOnly() ? ' disabled' : '') + '>' + icon('mail') + (App.tmp.alertBusy ? 'Sending…' : 'Send a test alert') + '</button>' +
      (pend ? '<span class="muted" style="align-self:center">Save first: the hourly check and the test use what is saved.</span>' : '') + '</div>' +
      '<div><h3 style="margin:0 0 8px;font-size:16px">Last 50 alerts</h3>' + lastList + '</div></div>');
  }
});

Object.assign(Act, {
  async alertCheck() {
    try { App.tmp.alerts = await Api.alertState(); } catch (e) { App.tmp.alerts = { error: e.message || String(e) }; }
    App.tmp.alertsAsk = false;
    if (App.ui.tab === 'hm-settings' && App.ui.hmSet === 'alerts') UI.render();
  },
  _alertSet(o, label) { const v = C.alertSettingsValue(o); Act._settingDflt(C.ALERT_SET_KEY, v, v === '', label); },
  alertAll(el) { Act._settingDflt(C.ALERT_KEY, el.checked ? 'TRUE' : 'FALSE', el.checked, el.checked ? 'Turn on email alerts' : 'Turn off email alerts'); },
  alertKind(el) {
    const o = C.alertOptions(App.M.settings), k = el.dataset.kind, name = (C.ALERT_KINDS.find(x => x[0] === k) || [k, k])[1];
    if (el.checked) delete o.off[k]; else o.off[k] = true;
    Act._alertSet(o, (el.checked ? 'Turn on the alert: ' : 'Turn off the alert: ') + name);
  },
  alertN(el) {
    const o = C.alertOptions(App.M.settings), k = el.dataset.kind, kind = C.ALERT_KINDS.find(x => x[0] === k); if (!kind) return;
    const n = Math.round(Number(el.value)); if (el.value === '' || !isFinite(n)) { UI.render(true); return; }
    o.n[k] = kind[3] === 'hour' ? Math.max(0, Math.min(23, n)) : Math.max(0, Math.min(30, n));
    Act._alertSet(o, 'Change how soon: ' + kind[1]);
  },
  alertQuiet(el) { const o = C.alertOptions(App.M.settings); o[el.dataset.k] = +el.value; Act._alertSet(o, 'Change the alerts’ quiet hours'); },
  async alertTest() {
    if ([C.ALERT_KEY, C.ALERT_SET_KEY].some(k => Store.pending.has('Settings\u0001' + k))) { UI.toast('Save first: the test uses what is saved.', 'err'); return; }
    App.tmp.alertBusy = true; UI.render();
    try {
      const r = await Api.alertTest();
      App.tmp.alerts = Object.assign({}, App.tmp.alerts || {}, r); App.tmp.alertBusy = false; UI.render();
      if (r.mail) Act.weeklyShow(r.mail, 'Test alert (preview)');
      UI.toast(r.message);
    } catch (e) { App.tmp.alertBusy = false; UI.render(); UI.toast(e.message || String(e), 'err', 8000); }
  }
});
