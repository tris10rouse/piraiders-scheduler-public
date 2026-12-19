/* PiRaiders 2.51.1: list editors (his Nov 3 note: "I don't love the set up for the forms being comma separated lists and lists
 * separated by page breaks"). One row per entry: rename in its box, ↑ ↓ to move, × to remove, and a box at the end to add one.
 * The rule is Core.listEdit; each list says where it lives with LED.defs[id] = { get(M) → [words], save(list, info), o (listEdit's
 * options), extra(M, v, i) → more cells for a row (the kits' Inventory column), noun, ph (the add box's placeholder) }.
 * Boxes: data-fid "led-<id>-<i>" (a row) and "led-<id>-new" (the add box). */
const LED = {
  defs: {},
  /** The editor for list id (a <div class="led">). opts.ro: read only; opts.head: column titles when there are extra cells. */
  html(id, opts) {
    const d = LED.defs[id], M = App.M, ro = (opts && opts.ro) || App.readOnly(), l = d.get(M), n = l.length;
    const btn = (act, i, ic, label, off) => '<button class="icon-btn sm led-b' + (act === 'ledUp' ? ' led-up' : act === 'ledDown' ? ' led-down' : '') + '" data-act="' + esc(act) + '" data-led="' + esc(id) + '" data-i="' + esc(i) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (off || ro ? ' disabled' : '') + '>' + icon(ic) + '</button>';
    const head = d.extra && opts && opts.head ? '<div class="led-row led-head" aria-hidden="true"><span class="led-name muted">' + esc(opts.head[0]) + '</span><span class="led-x muted">' + esc(opts.head[1]) + '</span><span class="led-bs"></span></div>' : '';
    const rows = l.map((v, i) => '<div class="led-row" data-led-row="' + esc(id) + '" data-i="' + esc(i) + '">' +
      '<input class="inp sm led-name" value="' + esc(v) + '" data-change="ledSet" data-led="' + esc(id) + '" data-i="' + esc(i) + '" data-fid="led-' + esc(id) + '-' + i + '" aria-label="' + esc(d.noun + ' ' + (i + 1)) + '"' + (ro ? ' disabled' : '') + '>' +
      (d.extra ? '<span class="led-x">' + d.extra(M, v, i) + '</span>' : '') +
      '<span class="led-bs">' + btn('ledUp', i, 'left', 'Move up', i === 0) + btn('ledDown', i, 'left', 'Move down', i === n - 1) + btn('ledDel', i, 'x', 'Remove ' + v) + '</span></div>').join('');
    const add = ro ? '' : '<div class="led-row led-add"><input class="inp sm led-name" placeholder="' + esc(d.ph || 'Add one') + '" data-change="ledAdd" data-led="' + esc(id) + '" data-fid="led-' + esc(id) + '-new" aria-label="' + esc('Add a ' + d.noun) + '">' +
      '<button class="btn sm" data-act="ledAddBtn" data-led="' + esc(id) + '">' + icon('plus', 'ico-sm') + 'Add</button></div>';
    return '<div class="led' + (d.extra ? ' led-wide' : '') + '" data-led-list="' + esc(id) + '">' + head + rows + (n ? '' : '<p class="muted" style="margin:0 0 8px">None yet.</p>') + add + '</div>';
  },
  /** Apply one edit; a refused one says why and puts the box back. */
  async edit(id, ed) {
    const d = LED.defs[id]; if (!d) return;
    const r = C.listEdit(d.get(App.M), ed, d.o || {});
    if (r.err) { UI.toast(r.err, 'err'); UI.render(true); return; }
    if (!r.changed) { UI.render(true); return; }
    await d.save(r.list, Object.assign({ op: ed.op }, r));
    if (ed.op === 'add') UI.flash('[data-fid="led-' + cssv(id) + '-new"]', true);
  }
};
Object.assign(Act, {
  ledSet(el) { LED.edit(el.dataset.led, { op: 'set', i: +el.dataset.i, v: el.value }); },
  ledAdd(el) { if (!C.cleanText(el.value)) return; LED.edit(el.dataset.led, { op: 'add', v: el.value }); },
  ledAddBtn(el) { const b = $('[data-fid="led-' + cssv(el.dataset.led) + '-new"]'); if (!b || !C.cleanText(b.value)) { if (b) b.focus(); return; } LED.edit(el.dataset.led, { op: 'add', v: b.value }); },
  ledDel(el) { LED.edit(el.dataset.led, { op: 'del', i: +el.dataset.i }); },
  ledUp(el) { LED.edit(el.dataset.led, { op: 'up', i: +el.dataset.i }); },
  ledDown(el) { LED.edit(el.dataset.led, { op: 'down', i: +el.dataset.i }); }
});
['ledSet', 'ledAdd', 'ledAddBtn', 'ledDel', 'ledUp', 'ledDown'].forEach(a => EDIT_ACTS.add(a));
