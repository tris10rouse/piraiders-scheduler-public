/* Crews › Files, Field trips and Crews › Hours › Report (2.84.0, R-118 slice 1: decision 2188 (U-23); built to docs/DESIGN.md).
 * Files is the rest of what Crews › Export was: BoxCast import and the Calendar file (view-export.js). 2.103.0 (R-121 part 2, 2581):
 * Field trips (view-trips.js) left Files for a place of its own in the side menu (Views.trips); Files opens on BoxCast import.
 * Crews › Hours › Report is Export's Hours report, next to Skyward's checks; its range sits on the report (Hours has no month in its tab row).
 * Each keeps its rules and buttons; only where it lives, its title and its look changed. */
'use strict';

Views.files = {
  VIEWS: [['boxcast', 'BoxCast import', 'A CSV for BoxCast › Schedule › Bulk Import.'],
    ['calendar', 'Calendar file', 'An .ics file of the shifts for Outlook or Google Calendar.']],
  view() { const v = App.ui.filesView; return this.VIEWS.some(x => x[0] === v) ? v : 'boxcast'; },
  /** The title row's one blue button (DESIGN.md › The page; 2.84.0's 5-second test): what the file view is for, with why it's greyed out beside it. */
  main(v) {
    if (v === 'trips') { const t = Object.assign({}, App.tmp.ftMain || { n: 0, why: '' });
      if (t.fix === 'legal') t.why = 'The district form needs ' + plural(t.nick, 'legal first name') + ' first.';
      const fix = t.fix === 'legal' ? '<button class="btn primary" data-act="ftLegal">Add legal names…</button>' : t.fix === 'setup' ? '<button class="btn primary" data-act="ftSetup">Settings › Crews › Field trip forms</button>' : '';
      return (t.why ? '<span class="muted ds-2 ds-why" id="ftWhy" data-ft-why data-why>' + esc(t.why) + '</span>' : '') +
        // 2.94.0 (2341, your Keep): with edits waiting it says it saves them first, and never greys out for them.
        '<button class="btn' + (fix ? '' : ' primary') + '" data-act="ftDownload" data-mode="download"' + (t.why ? ' disabled aria-describedby="ftWhy" title="' + esc(t.why) + '"' : t.save ? ' title="Saves your ' + esc(plural(t.save, 'unsaved edit')) + ' to the Sheet, then builds the file from it"' : '') + '>' + icon('down') + (t.save && !t.why ? 'Save and download' : 'Download') + ' for FieldTrips.ahk' + (t.n ? ' (' + t.n + ')' : '') + '</button>' + fix; }
    const X = Views.export;
    if (v === 'boxcast') { const sel = App.ui.boxSel || {}, n = X.boxEntries().filter(e => !e.errors.length && X.boxOn(e, sel)).length;
      return X.mainDownload('boxcast', 'Download BoxCast CSV' + (n ? ' (' + n + ')' : ''), n ? '' : 'Tick a broadcast to download it.'); }
    return X.mainDownload('ics', 'Download calendar file', X.calEntries().length ? '' : 'Nothing to export for that choice.');
  },
  render() {
    const v = this.view(), body = Views.export[v]();  // row 25 part 2 (3961): the view's line under the title is Help's now  // the body first: it works out the main button's count and reason
    return '<div class="ds files" data-files-tab="' + esc(v) + '">' +
      '<div class="ds-head"><h1 class="ds-title">Files</h1>' +
      '<div class="seg" role="group" aria-label="Which file">' + this.VIEWS.map(([k, l]) => '<button class="' + (v === k ? 'on' : '') + '" data-act="filesView" data-v="' + esc(k) + '" aria-pressed="' + (v === k) + '">' + esc(l) + '</button>').join('') + '</div>' +
      '<span class="grow"></span>' + this.main(v) + '</div>' +
      '<div class="stack">' + body + '</div></div>';
  }
};

/** 2.103.0 (R-121 part 2, decision 2581): Field trips, a place of its own (was Crews › Files › Field trips). The same screen: one list for
 * crew shifts and independent games on school days, Download for FieldTrips.ahk its blue button. */
Views.trips = {
  badge() { return NEEDS.tripCount(); },
  render() {
    const body = Views.export.trips();  // first: it works out the main button's count and reason
    return '<div class="ds files" data-files-tab="trips" data-trips-page>' +
      '<div class="ds-head"><h1 class="ds-title">Field trips</h1>' +
      '<span class="grow"></span>' + Views.files.main('trips') + '</div>' +
      '<div class="stack">' + body + '</div></div>';
  }
};

Views['k-report'] = {
  render() {
    return '<div class="ds hrs-report" data-hours-report>' +
      '<div class="ds-head"><h1 class="ds-title">Hours report</h1>' + HRS.views() + '<span class="grow"></span>' + Views.export.mainDownload('hours', 'Download the report') + '</div>' +
      '<div class="stack">' + Views.export.hours() + '</div></div>';  // hours() first would be tidier, but its rows don't change the button
  }
};

Object.assign(Act, {
  filesView(el) { App.ui.filesView = el.dataset.v; App.persistUI(); UI.render(); }
});
