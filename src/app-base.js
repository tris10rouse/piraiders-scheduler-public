/* 2.167.0: an Undo made while a save is in flight is saved too (App.save keeps what the page holds for a sent row). */
/* 2.126.1 (R-151, 2982): logos drawn from the browser's copy (LOGO in view-schools.js). */
/* 2.117.0 (R-131, 2827–2830): the save chip lists what is waiting (UI.pendingPop, Act.pendingList; Core.pendingSummary). */
/* 2.105.1 (backlog B-04, 2636): a closed year turns off a box whose Enter adds something ([data-enter] in EDIT_ACTS). */
/* 2.100.0 (R-142 part 1): UI.inputKind; UI.flash jumps after a key, glides after a click. 2.99.0 (R-130 part 2): SET_LEAD['setup:tasks']. */
/* 2.83.2 (R-118 step 2b, 2185, 2197, 2198): UI.escSticky: Esc closes a window that only closed by its buttons, and asks first when something was typed. */
/* 2.83.0: Api.mediaMake. 2.82.0 (R-117): Api.mediaTidy. 2.81.2 (R-116): Api.driveOutside. */
/* 2.81.0 (1971): Api.timelineRead is gone. */
/* 2.77.0 (R-93): Api.boardSlides. 2.74.0 (R-92 part 2, 1956): Api.timelineRead. */
/* 2.73.0 (R-92): Api.scriptTimes; an old link to Usual ad slots or Video names under Sponsors lands in Run of show. */
/* 2.67.0 (R-88): a Board only type isn’t one of Crews’ types for New event (H.scopeTypes). */
/* 2.66.0 (R-91): closing a window shows the corner chip at once while Claude works (AIWAIT.chip). */
/* 2.61.1: bug-check round fixes (see CHANGELOG [2.61.1]). */
/* 2.55.0 (R-78): the preview band's day buttons in the scenario Your year, day by day (dayCtl, Act.demoYearDay). */
/* 2.54.0 (his note on 1560): PINHEAD keeps a table's header row under the tabs as the page scrolls ([data-pinhead]), so it works with and
 *   without Batch edit, on a board wider than the window.
 * 2.53.0 (R-79): a Big game's assistant seat keeps a Novice suggestion.
 * 2.52.0: UI.holdTyped (1531), the Grid first (uiRev 3, 1527), the Inventory masthead spot (1529), App.autoUpdate when the app opens (1533). */
/* PiRaiders app shell: data adapter, draft store with undo, rendering loop, shared UI helpers.
 * 2.79.0 (R-103, R-102): Api.aiSchedule, aiAdCopy, importUpload; Import events…'s upload acts are edits.
 * 2.80.0 (R-104, R-105, R-107): Api.aiGear, aiReceipt, aiCheckin.
 * 2.78.0 (R-98): Api.importRead, contactsRead, sponsorsRead, inventoryRead and rosterRead take { id } or { url } and { tab } (an id alone still works); Api.hoursUndo.
 * 2.51.0 (R-71): the INVENTORY workspace (INV_TABS, mode 'inv', its button after Hours, no month or year picker); Api.inventoryRead.
 * 2.50.0 (R-70): Api.districtCalendar; districtUrl and districtAdd are edits.
 * 2.49.1 (bug-check): render rebuilds when the shift is from another month; goTo's tries of moved places are quiet for the landing rule; unsent text only goes back to its own record; Home from Home's tabs.
 * 2.49.0 (R-69, 1435–1436): the Scheduler workspace is Crews; the month picker is in the tab row, right after the tabs (UI.monthCtl).
 * 2.48.0 (R-44, 1385–1416): Home has tabs (Home · Students · Contacts · Settings); Hours has a Setup tab; MOVED sends every old Setup place to its
 *   new one (UI.render and UI.goTo, which tries each place until it finds the box); SETUPNAV draws the six headings; the landing rule (LAND).
 * 2.47.0 (R-67, 1382): UI.render puts typed-but-unsaved text back into a data-change box's new copy (data-pending saves it on leave).
 * 2.46.0 (R-56): Api.sponsorsRead, Api.sponsorAdCopy; App.boot.sponsorPast (earlier years' sponsor ads, from the server).
 * 2.45.0 (R-62, 1315, 1323): H.autoWeights/setAutoWeights (Settings › Auto-fill Weights); setAutoOpts saves the sliders first while the old boxes decide them; TUNE.place after each render.
 * 2.43.0 (1268, 1288): pruneSeats drops a suggestion whose planned progress is gone or no longer before it (Core.planBasis with the slot's shift).
 * 2.42.0 (R-30, 1236): App.openSlots (a slot Auto-fill left open keeps its closest fits until it's filled or the next run).
 * 2.40.0 (R-52, R-58): Api.contactsRead; attPick and the contacts edits are edit actions.
 * 2.39.0 (R-35): Api.nextGame (Make PDF, PiRaiders › Next game).
 * 2.64.0 (R-87): Api.mediaImportBrowse / Scan / Place / Text. 2.65.0 (R-87 part 2): Api.mediaScriptCheck (gone in 2.69.0, R-100).
 * 2.38.0 (R-34, R-51): Api.eventFileSave / eventFileCheck / eventFileShare; H.cov, the school stripe on an event; the clip icon.
 * 2.37.0 (R-47): Api.agreementSave; UI.prompt (one line of text).
 * 2.33.0 (R-42): Api.crewCheck / crewTrash.
 * 2.30.0 (R-36): Api.studentPlan / studentChange / studentUndo.
 * 2.29.0 (R-15): Api.dataPlan / dataImport / dataUndo / footageScan / footageSave / hirePredict.
 * 2.28.0 (R-07): H.assign takes extra.notes ("Covers for …"); coverGo and coverUnmark are edit actions.
 * 2.27.0 (R-21): the HOURS button and workspace (HOURS_TABS: Checks, Weeks, Events, Import); Api.hoursPreview / hoursImport / hoursSample.
 * 2.26.0: the preview band's Data picker (Demo mix / Your data only), next to Scenario.
 * 2.9.0: double-click (press and hold, Shift+Enter) opens details; "show me" jumps outline the box to fix (R-16).
 * 2.10.0: a weekly email link (boot.go) opens the app on its item; the weekly email's Api calls.
 * 2.10.1: the availability reminder's Api calls.
 * 2.11.0: closing a dialog puts the cursor back on the button that opened it; To-do edits are EDIT_ACTS.
 * 2.25.0 (R-24): Store.groups names an import's rows, so a save logs one Change history line per imported part (decision 730); Api.backup*, dataExport, rosterRead.
 * 2.24.0 (R-29): UI.flash shows a section hidden in your layout for this visit (LAY.peekAt); UI.render ends Arrange and peeks when the tab changes.
 * 2.12.0: a toast can carry several buttons (after a move: Undo, Change notice, Email the crew); Events › Grid and Calendar.
 * 2.12.1: Undo field by field; a refused save drops what it refused (and what goes with it) and saves the rest; dialogs keep Tab inside; keys deleted but not saved stay taken.
 * 2.18.0: Back and Forward remember Home's calendar view, month and week (hcView, hcMonth, hcWeek).
 * 2.19.0: the preview band folds to one line after the first visit; Back remembers the picked interview (iSlot).
 * 2.20.0 (R-26): Home is its own place (mode 'home', left of the three workspaces) and the app opens there; the Scheduler's first tab
 *   is Overview (s-overview); each calendar's Month/Week and place are Back steps. The preview band has Scenarios (R-27).
 * 2.21.0 (R-28): H.autoOpts/boxOpts (in the Sheet), H.typeTimes, H.autoChannel. */
/* 2.71.0 (R-74): Api.invPhotoSave, Api.invReportForm. */
'use strict';

/* ================================================================ helpers */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ESC[c]);
const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
const sortObj = o => (o && typeof o === 'object' && !Array.isArray(o)) ? Object.keys(o).sort().reduce((a, k) => (a[k] = sortObj(o[k]), a), {}) : o;
const same = (a, b) => JSON.stringify(sortObj(a)) === JSON.stringify(sortObj(b));
const C = Core;

const ICONS = {
  funnel: '<path d="M4 5h16l-6 7.5V18l-4 2v-7.5z"/>',  // 2.119.0 (R-135): a Roster header's filter
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', up: '<path d="M12 15V4"/><path d="M7 9l5-5 5 5"/><path d="M5 20h14"/>', print: '<path d="M7 9V4h10v5"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6H7z"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>', image: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',  // 2.95.3 (R-119 #11): the Files tab's kinds
  play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',  // Q-049: Hype videos in the side menu
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.6 13.4 7.5 21l4.5-2.6 4.5 2.6-1.1-7.6"/>',
  sound: '<path d="M4 10h4l5-4v12l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>', rows: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9h16M4 14h16M9 4v16"/>',clip: '<path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.2a1.7 1.7 0 0 1-2.4-2.4L15 7"/>', note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', minus: '<path d="M6 12h12"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',  // R-147 part 3: Ask Claude's mic
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',  // 2.88.0 (R-118 slice 5): Settings
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', down: '<path d="M12 4v12M6 11l6 6 6-6M5 20h14"/>',
  drive: '<path d="M8 4h8l5 9-4 7H7l-4-7z"/><path d="M8 4l9 16M16 4L7 20M3 13h18"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', swap: '<path d="M7 7h12l-4-4M17 17H5l4 4"/>', grip: '<circle cx="9" cy="7" r="1"/><circle cx="15" cy="7" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="17" r="1"/><circle cx="15" cy="17" r="1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',
  pbs: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 7.2v4.3M12 11.5L5.8 17M12 11.5l6.2 5.5"/>',  // Q-074: Playback Systems (the mockup's tree)
  football: '<ellipse cx="12" cy="12" rx="9.5" ry="5.5" transform="rotate(-35 12 12)"/><path d="M9.5 14.5l5-5M10.5 11l1.5 1.5M12 9.5l1.5 1.5M9 12.5l1.5 1.5"/>',  // Q-075 part 2: By event's sports (the mockup's icons)
  soccer: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.5 2.5-1.3 4h-4.4l-1.3-4z"/><path d="M12 7.5V3.2M15.5 10l4-1.5M14.2 14l2.6 3.6M9.8 14l-2.6 3.6M8.5 10l-4-1.5"/>',
  basketball: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 2.6 3 10.2 0 12.8M18.4 5.6c-3 2.6-3 10.2 0 12.8"/>',
  volleyball: '<circle cx="12" cy="12" r="9"/><path d="M12 3c-1 4 0 7 3 9M21 12c-4-1-7 0-9 3M12 21c-2-3-5-4-9-3"/>',
  baseball: '<circle cx="12" cy="12" r="9"/><path d="M6.5 5.5c2 2 2 11 0 13M17.5 5.5c-2 2-2 11 0 13"/>',
  track: '<rect x="2.5" y="6" width="19" height="12" rx="6"/><rect x="6.5" y="9.5" width="11" height="5" rx="2.5"/><path d="M12 6v3.5"/>',  // Q-150: Track & Field (a track's lanes and its finish line)
  wrestling: '<circle cx="8" cy="5" r="2"/><circle cx="16" cy="5" r="2"/><path d="M8 7.5v4.5l4 2 4-2V7.5M8 12l-3 8M16 12l3 8M12 14v6"/>',  // Q-150: Wrestling (two wrestlers locked)
  stadium: '<ellipse cx="12" cy="14" rx="9" ry="5"/><ellipse cx="12" cy="14" rx="4.5" ry="2.2"/><path d="M5 5v5M19 5v5"/>', arena: '<path d="M3 20V10l9-6 9 6v10z"/><path d="M8 20v-5h8v5"/>',
  engine: '<path d="M12 3c3 2 4.5 5 4.5 9l-2 4h-5l-2-4c0-4 1.5-7 4.5-9z"/><circle cx="12" cy="10" r="1.5"/><path d="M9.5 16l-2 4M14.5 16l2 4"/>', switcher: '<rect x="3" y="11" width="18" height="8" rx="1.5"/><rect x="6" y="4" width="12" height="5" rx="1"/><path d="M7 15h.01M11 15h.01M15 15h.01"/>',
  replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/><path d="M10.5 9.5l4 2.5-4 2.5z"/>', screen: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  warn: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17v.5"/>', board: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4M7 8h4M7 11h6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',  // Q-153: a Drive folder
  // Q-154: a slideshow from Google Slides (a presentation on its stand) and a slideshow of pictures (pictures stacked)
  slides: '<path d="M2.5 4.5h19"/><rect x="4" y="4.5" width="16" height="11" rx="1"/><path d="M12 15.5v3M8.5 21l3.5-2.5 3.5 2.5M8 12l2.5-3 2 2 1.5-1.5 2 2.5"/>',
  pictures: '<rect x="7" y="3" width="14" height="11" rx="1.5"/><path d="M4.5 6.5v9a1.5 1.5 0 0 0 1.5 1.5h11.5"/><path d="M2 9.5v9.5a1.5 1.5 0 0 0 1.5 1.5h11.5"/><path d="M9 12l3.5-3.5 2.5 2.5 1.5-1.5 2.5 2.5"/>'
};
const icon = (n, cls) => '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
const dot = code => '<span class="dot ' + code + '"></span>';
const tag = (text, cls) => '<span class="tag ' + (cls || '') + '">' + esc(text) + '</span>';
const opt = (value, label, cur) => '<option value="' + esc(value) + '"' + (String(value) === String(cur) ? ' selected' : '') + '>' + esc(label) + '</option>';
const store_ = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};
/* 2.96.0 (R-120 part 1, decisions 2462–2467): the last 10 opens on this computer, for Settings › General › Updates › Opening the app.
 * Only times and "cache"/"Drive": nothing about students, nothing in the Sheet. The server's stages come with the page (boot.timing). */
const OPENS = {
  KEY: 'piraiders.opens.v1', id: '',
  list() { const v = store_.get(this.KEY, []); return Array.isArray(v) ? v.filter(o => o && typeof o === 'object' && o.ms && typeof o.ms === 'object').slice(0, 10) : []; },
  begin(boot) {
    const t = boot && boot.timing, ms = {};
    if (t && t.ms && typeof t.ms === 'object') Object.keys(t.ms).forEach(k => { if (typeof t.ms[k] === 'number') ms[k] = Math.max(0, Math.round(t.ms[k])); });
    // Sending and drawing: from the server's last stage to drawn, by two clocks (Google's and this computer's: the hint says so).
    // The preview has no server: from this page starting to load to drawn.
    if (t && typeof t.end === 'number') ms.page = Math.max(0, Date.now() - t.end);
    else if (window.performance && performance.now) ms.page = Math.round(performance.now());
    // 2.101.0 (R-120 part 2a, decisions 2555–2560): Draw page's browser parts. Download and read: from Google's frame starting to load
    // to this code having been read (App.start); First draw: from then to drawn. Fill page comes from the server (fill()); Hand over is what's left.
    if (typeof this.readAt === 'number' && window.performance && performance.now) { ms.read = Math.max(0, Math.round(this.readAt)); ms.draw = Math.max(0, Math.round(performance.now() - this.readAt)); }
    // 5c part 1: with the Opening screen the data comes after the page: Wait for data = from the code read to the data here (0 when it
    // came first); First draw starts at the later of the two; Opening screen = when it showed, in this frame's clock (fill() adds the rest).
    const op = t && t.open;
    if (op && typeof op.dataAt === 'number' && typeof ms.read === 'number') {
      ms.data = Math.max(0, Math.round(op.dataAt - this.readAt)); ms.draw = Math.max(0, Math.round(performance.now() - Math.max(this.readAt, op.dataAt)));
      if (typeof op.shownAt === 'number') ms.shownAt = Math.max(0, Math.round(op.shownAt));
    }
    if (typeof this.copyAt === 'number') ms.copyAt = Math.max(0, Math.round(this.copyAt));  // when Today showed from the kept copy
    const o = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: App.now().slice(0, 16), src: t && (t.src === 'Drive' || t.src === 'cache') ? t.src : '', ms, preview: !!Api.demo };
    // Q-041 (5c part 2): the app's code from the copy kept on this computer, or sent
    const cf = typeof OPENING !== 'undefined' && OPENING && typeof OPENING.codeFrom === 'function' ? OPENING.codeFrom() : '';
    if (cf === 'computer' || cf === 'sent') o.code = cf;
    store_.set(this.KEY, [o].concat(this.list()).slice(0, 10)); this.id = o.id;
    if (typeof window.__FILL__ === 'number') this.fill(window.__FILL__, window.__FILLWAY__);
  },
  /** The server's Fill page (added to the page after the fill); Hand over = Draw page less the other three, so the four add up to it.
   * R-120 part 2c: way = how the server made the page ('direct' or 'template'), kept with the open for the readout. */
  fill(n, way) {
    const l = this.list(), o = l.find(x => x.id === this.id), ms = o && o.ms;
    if (!ms || typeof n !== 'number' || !(n >= 0) || typeof ms.page !== 'number' || typeof ms.read !== 'number' || typeof ms.draw !== 'number') return;
    ms.fill = Math.min(Math.round(n), ms.page); ms.hand = Math.max(0, ms.page - ms.fill - ms.read - (ms.data || 0) - ms.draw);
    // 5c part 1: the Opening screen showed after the server's part, the fill, the hand-over and its own moment in this frame
    const since = k0 => ['code', 'start', 'layout', 'fill', 'hand', k0].reduce((a, k) => a + (typeof ms[k] === 'number' ? ms[k] : 0), 0);
    if (typeof ms.shownAt === 'number') ms.shown = since('shownAt');
    if (typeof ms.copyAt === 'number') ms.copy = since('copyAt');
    if (way === 'direct' || way === 'template') o.fillBy = way;
    store_.set(this.KEY, l);
  },
  /** A stage that runs after the app shows (the sync, the update check): its time joins this open's row. */
  note(key, ms) {
    const l = this.list(), o = l.find(x => x.id === this.id);
    if (!o) return;
    o.ms[key] = Math.max(0, Math.round(ms)); store_.set(this.KEY, l);
    if (App.ui && App.ui.tab === 'hm-settings' && App.ui.hmSet === 'updates' && !document.querySelector('.modal')) UI.render();
  },
  async timed(key, run) { const t0 = performance.now(); try { return await run(); } finally { this.note(key, performance.now() - t0); } }
};

/* ================================================================ data adapters
 * Same interface in both places. In Apps Script the calls go to Code.gs;
 * in the preview an in-memory "server" behaves the same way, including
 * revisions, conflicts and the change log. */
const HAS_GAS = typeof google !== 'undefined' && google.script && google.script.run;
const Api = HAS_GAS ? {
  demo: false,
  // Every call goes through the server's one door, api(name, args) (2.6.0): with automatic updates the
  // app's functions are loaded from Drive at run time, and google.script.run only sees the starter's.
  // While the copy kept in this browser is on screen (COPY), a call waits for the Sheet's own data.
  call(fn, ...args) {
    if (App.early) return App.fresh.then(() => this.call(fn, ...args));
    return new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(e => rej(e instanceof Error ? e : new Error(String(e && e.message || e)))).api(fn, args));
  },
  // Setup › Updates talks to the starter directly, so it still works when the installed version can't start.
  updater(fn, ...args) {
    return new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(e => rej(e instanceof Error ? e : new Error(String(e && e.message || e))))[fn](...args));
  },
  bootstrap(year) { return this.call('apiBootstrap', year || ''); },
  autoUpdate(o) { return this.call('apiAutoUpdate', o || {}); },  // 2.52.0 (1533)
  updatesWarnings(list) { return this.call('apiUpdatesWarnings', list || []); },  // 2.95.3 (R-119 #3, 2450)
  appUrlSeen(url) { return this.call('apiAppUrlSeen', url || ''); },  // R-145 part 2 (D-b)
  save(payload) { return this.call('apiSave', payload); },
  syncForms(year) { return this.call('apiSyncForms', year); },
  buildForms(year, opts) { return this.call('apiBuildForms', year, opts || null); },
  crewCheck(year, opts) { return this.call('apiCrewCheck', year || '', opts || null); },  // 2.33.0 (R-42)
  pcfFolder(o) { return this.call('apiPcfFolder', o || {}); },  // 2.34.0 (decision 996)
  agreementSave(p) { return this.call('apiAgreementSave', p || {}); },
  eventFileSave(p) { return this.call('apiEventFileSave', p || {}); },  // 2.38.0 (R-34): attach a file, or read a linked Drive file's title
  sponsorSheet(p) { return this.call('apiSponsorSheet', p); },  // Sponsors › Shared sheet…
  sponsorAdRoute(p) { return this.call('apiSponsorAdRoute', p || {}); },
  eventFileCheck(p) { return this.call('apiEventFileCheck', p || {}); },  // 2.38.0 (decision 1078): who can open it
  readLengths(p) { return this.call('apiReadLengths', p || {}); },  // R-126: videos' lengths from Drive (Read lengths)
  officeSend(p) { return this.call('apiOfficeSend', p || {}); },  // R-138: field trip attendance to an attendance office
  officeFile(p) { return this.call('apiOfficeFile', p || {}); },
  buttonEmail(p) { return this.call('apiButtonEmail', p || {}); },  // R-96: the button email to whoever pushes the board's buttons
  attendanceOfficeRead(p) { return this.call('apiAttendanceOfficeRead', p || {}); },
  feedStatus() { return this.call('apiFeedStatus'); },  // R-176 part 1b: Settings › General › Event feed
  feedSetup(p) { return this.call('apiFeedSetup', p || {}); },
  feedPublish(p) { return this.call('apiFeedPublish', p || {}); },
  graphicsLook(p) { return this.call('apiGraphicsLook', p || {}); },  // Library › Media › Graphics…: new packages in PiRaiders Imports
  feedShare(p) { return this.call('apiFeedShare', p || {}); },
  feedUnshare(p) { return this.call('apiFeedUnshare', p || {}); },
  feedReset() { return this.call('apiFeedReset'); },
  feedOff(p) { return this.call('apiFeedOff', p || {}); },
  feedCheckPc(p) { return this.call('apiFeedCheckPc', p || {}); },
  feedButtons() { return this.call('apiFeedButtons'); },
  engineUpdateNow(p) { return this.call('apiEngineUpdateNow', p || {}); },  // Q-079: Update now on an NDI Playback Engine row
  courierUpdateNow(p) { return this.call('apiCourierUpdateNow', p || {}); },  // Q-095: Update now on a Daktronics Playback row
  machines(p) { return this.call('apiMachines', p || {}); },  // Q-057: { read: true } is the Health check's Check now (reads the reports first)  // Q-039: the machines paired on their Playback machine rows (Settings › General › Playback Systems)
  machinePair(p) { return this.call('apiMachinePair', p || {}); },
  courierHold(p) { return this.call('apiCourierHold', p || {}); },  // Q-056 (decision G): Send now, Wait until after, or take the press back
  engineHold(p) { return this.call('apiEngineHold', p || {}); },
  machineLink(p) { return this.call('apiMachineLink', p || {}); },  // R-176 part 2 (8.0): the Engine's line beside each Loaded tick
  payrollLook(p) { return this.call('apiPayrollLook', p || {}); },  // R-153: the district's Payroll page
  dropLook(p) { return this.call('apiDropLook', p || {}); },  // R-155 part 1: Look now in the Drop Off folder
  dropShare(p) { return this.call('apiDropShare', p || {}); },  // R-182 (24v): the Drop Off's sharing, Check now
  dropRoll(p) { return this.call('apiDropRoll', p || {}); },  // R-182 (24v): Start the next school year's Drop Off line
  hypeRoll(p) { return this.call('apiHypeRoll', p || {}); },  // Q-024 part 1: Start sweeps Tang Drop Off into its Archive
  hypeForm(p) { return this.call('apiHypeForm', p || {}); },  // Q-028 part 2: make the coach form, or sync its answers now
  hypeDrop(p) { return this.call('apiHypeDrop', p || {}); },  // Q-029 part 3: make Tang Drop Off, look in it now, or file the videos he picked a program for
  footageRoll(p) { return this.call('apiFootageRoll', p || {}); },  // Q-015: Start's Footage step, one short call at a time
  footageSize(p) { return this.call('apiFootageSize', p || {}); },  // Q-015: a year's Footage size, carried call to call
  dropTidy(p) { return this.call('apiDropTidy', p || {}); },  // R-156 part 2: Tidy up the Drop Off…, one row per call
  eventFileShare(p) { return this.call('apiEventFileShare', p || {}); },
  mediaImportBrowse(p) { return this.call('apiMediaImportBrowse', p || {}); },  // 2.64.0 (R-87): Pick from Drive…
  trainingFolder() { return this.call('apiTrainingFolder'); },
  bugReport(p) { return this.call('apiBugReport', p || {}); },  // R-175 part 1: ☰ › Report a bug…
  bugReports() { return this.call('apiBugReports'); },  // R-175 part 2: Your reports
  logoScan(p) { return this.call('apiLogoScan', p || {}); },  // 2.111.0 (R-125 part 2): Import logos from Drive…
  logoImages(p) { return this.call('apiLogoImages', p || {}); },
  boardThumbs(p) { return this.call('apiBoardThumbs', p || {}); },
  hypeVideos(p) { return this.call('apiHypeVideos', p || {}); },  // Q-022: the Hype Videos folder's videos (names and dates only)
  boardSizes(p) { return this.call('apiBoardSizes', p || {}); },  // R-94 part 1: the board check's sizes from Drive (written by the server, patched here)
  boardTrash(p) { return this.call('apiBoardTrash', p || {}); },
  boardZip(p) { return this.call('apiBoardZip', p || {}); },  // R-94 part 2a (3493): Download for the board
  boardFitGet(p) { return this.call('apiBoardFitGet', p || {}); },  // R-94 part 2b (3491): Fit to the board…: a picture's bytes, drawn here
  boardFitPut(p) { return this.call('apiBoardFitPut', p || {}); },
  matchupBg(p) { return this.call('apiMatchupBg', p || {}); },  // R-86: the background picture's bytes, drawn behind each matchup picture
  matchupPut(p) { return this.call('apiMatchupPut', p || {}); },  // R-86: one picture the page drew, into Exports › BoxCast › Matchup pictures
  matchupZip(p) { return this.call('apiMatchupZip', p || {}); },  // R-86 (3690): Download pictures
  boardSlidesPut(p) { return this.call('apiBoardSlidesPut', p || {}); },  // R-94 part 2b (3492): a slide drawn here at the board's size
  boardLookGet(p) { return this.call('apiBoardLookGet', p || {}); },  // R-94 part 3 (3497, 3498): Check with Claude…: the picture's bytes, drawn here at the board's size
  aiBoardLook(p) { return this.call('apiAiBoardLook', p || {}); },
  highlightFolders(p) { return this.call('apiHighlightFolders', p || {}); },  // R-161 part 1b: Make the folders, and its Undo
  libraryUnused() { return this.call('apiLibraryUnused', {}); },  // R-158 part 4 (2977): Clean up…'s files nothing uses  // R-158 part 1 (3079): Remove…'s trash, and its Undo  // R-158 part 1 (3077): a board button's first picture
  mediaFolders() { return this.call('apiMediaFolders', {}); },  // Q-153: each media file's Drive folder path, once per load
  logoStamps(p) { return this.call('apiLogoStamps', p || {}); },  // R-151
  logoOrganize(p) { return this.call('apiLogoOrganize', p || {}); },  // Library › Schools › Organize logos…
  logoSave(p) { return this.call('apiLogoSave', p || {}); },
  logoFind(p) { return this.call('apiLogoFind', p || {}); },  // R-172 part 2: one school a call
  logoFindUndo(p) { return this.call('apiLogoFindUndo', p || {}); },
  logoFindInfo() { return this.call('apiLogoFindInfo'); },
  mediaImportScan(p) { return this.call('apiMediaImportScan', p || {}); },  // 2.64.0 (R-87): a folder, an import list, picked files
  mediaImportPlace(p) { return this.call('apiMediaImportPlace', p || {}); },  // 2.64.0 (1802): shortcuts and copies in the game folders
  mediaImportText(p) { return this.call('apiMediaImportText', p || {}); },  // 2.64.0: ad copy from a Word file or Google Doc
  nextGame(p) { return this.call('apiNextGame', p || {}); },  // 2.39.0 (R-35): Make PDF (Q-027 part 1a: PiRaiders › Next game is gone)  // 2.38.0 (your Change on 1078): view only, to the crew's school emails  // 2.37.0 (R-47): an agreement copy into PiRaiders › Independent agreements
  crewTrash(p) { return this.call('apiCrewTrash', p || {}); },
  archiveYear(year) { return this.call('apiArchiveYear', year); },
  rollover(payload) { return this.call('apiRollover', payload); },
  saveFile(name, content, mime, kind, year) { return this.call('apiSaveFile', name, content, mime, kind || '', year || ''); },  // 2.33.0 (R-43): its own folder
  emailSchedules(payload) { return this.call('apiEmailSchedules', payload); },
  emailTeam(payload) { return this.call('apiEmailTeam', payload); },
  emailNotice(payload) { return this.call('apiEmailNotice', payload); },
  emailOpenShift(payload) { return this.call('apiEmailOpenShift', payload); },
  emailFilmers(payload) { return this.call('apiEmailFilmers', payload); },  // Q-035: Ask for filmers… (cleared filmers' school emails on Bcc, you in To; counts back)
  emailOpenShiftCovered(payload) { return this.call('apiEmailOpenShiftCovered', payload); },  // R-152 part 2 (2763): It's covered, to the same students only  // R-152: Email who's free… (school emails in To, you in Cc; counts back)  // 2.83.1 (U-1): each affected student's own change email
  emailCounts(payload) { return this.call('apiEmailCounts', payload); },
  contact(key) { return this.call('apiContact', key); },
  setContact(payload) { return this.call('apiSetContact', payload); },
  buildSelfReport(year) { return this.call('apiBuildSelfReport', year); },
  fieldTrips(payload) { return this.call('apiFieldTrips', payload); },
  hiringSync(year) { return this.call('apiHiringSync', year); },
  hiringBuildForm(p) { return this.call('apiHiringBuildForm', p); },
  hiringEmail(p) { return this.call('apiHiringEmail', p); },
  hiringCounts(p) { return this.call('apiHiringCounts', p); },
  hiringRefLinks(p) { return this.call('apiHiringRefLinks', p); },
  hiringCalendar(p) { return this.call('apiHiringCalendar', p); },
  hiringBusy(p) { return this.call('apiHiringBusy', p); },
  hiringAutomation(p) { return this.call('apiHiringAutomation', p); },
  hiringAutomationState() { return this.call('apiHiringAutomationState'); },
  hiringFormAccepting(p) { return this.call('apiHiringFormAccepting', p); },
  hiringFormText(p) { return this.call('apiHiringFormText', p); },
  hiringFlyerTemplate(p) { return this.call('apiHiringFlyerTemplate', p || {}); },  // R-140
  hiringFlyerMake(p) { return this.call('apiHiringFlyerMake', p || {}); },
  hiringAddToRoster(p) { return this.call('apiHiringAddToRoster', p); },
  hiringPcfCheck(p) { return this.call('apiHiringPcfCheck', p); },
  hiringNewHireCsv(p) { return this.call('apiHiringNewHireCsv', p); },
  hiringSetContact(p) { return this.call('apiHiringSetContact', p); },
  weeklyEmailState() { return this.call('apiWeeklyEmailState'); },
  weeklyEmail(p) { return this.call('apiWeeklyEmail', p); },
  alertState() { return this.call('apiAlertState'); },  // 2.57.0 (R-83): Settings › General › Email alerts
  alertTest() { return this.call('apiAlertTest'); },
  aiState() { return this.call('apiAiState'); },  // 2.60.0 (R-55): Settings › General › AI (Claude)
  aiKey(p) { return this.call('apiAiKey', p || {}); },
  aiTest() { return this.call('apiAiTest'); },
  aiRundown(p) { return this.call('apiAiRundown', p || {}); },  // Files › Make rundown with AI… (2.73.0: Adjust with Claude… sends base rows)
  aiSchedule(p) { return this.call('apiAiSchedule', p || {}); },  // 2.79.0 (R-103): Import events… › a PDF or a picture
  aiAdCopy(p) { return this.call('apiAiAdCopy', p || {}); },
  aiAssist(p) { return this.call('apiAiAssist', p || {}); },  // R-147 part 1: Ask Claude in Edit rows
  aiTrainDeck(p) { return this.call('apiAiTrainDeck', p || {}); },  // R-166 part 3 (2945): Draft with Claude in Training › Deck
  aiTrainYear(p) { return this.call('apiAiTrainYear', p || {}); },  // R-166 part 3 (2946): Draft next year's training
  aiSchoolNames(p) { return this.call('apiAiSchoolNames', p || {}); },  // R-158 part 2 (3076): Clean up names with Claude… (Library › Schools)
  aiShortName(p) { return this.call('apiAiShortName', p || {}); },
  aiSeasonLines(p) { return this.call('apiAiSeasonLines', p || {}); },  // R-22 part 3b: Polish the words with Claude  // 2.107.0 (R-123 part 3, 2621): Shorten… in Edit rows  // 2.79.0 (R-102): Ad copy… › From an email…
  aiGear(p) { return this.call('apiAiGear', p || {}); },
  invGearFile(p) { return this.call('apiInvGearFile', p || {}); },  // 2.81.1 (2087): the kept photos into each new item's folder  // 2.80.0 (R-104): Inventory › Items › Add from photos…
  aiReceipt(p) { return this.call('apiAiReceipt', p || {}); },  // 2.80.0 (R-105): Inventory › Items › Add a receipt…
  aiCheckin(p) { return this.call('apiAiCheckin', p || {}); },  // 2.80.0 (R-107): People › Check-in › Monthly summary › Make it now
  importUpload(p) { return this.call('apiImportUpload', p || {}); },
  importDone(p) { return this.call('apiImportDone', p || {}); },  // R-141: a saved import's file to PiRaiders Imports › Done
  importBack(p) { return this.call('apiImportBack', p || {}); },  // R-141: and back, on Undo  // 2.79.0 (2038): Upload… into PiRaiders Imports
  scriptTimes(p) { return this.call('apiScriptTimes', p || {}); },
  boardSlides(p) { return this.call('apiBoardSlides', p || {}); },  // 2.77.0 (R-93): Slides to pictures…
  boardSlidesStart(p) { return this.call('apiBoardSlidesStart', p || {}); },  // R-168: the same, in short calls the window shows
  boardSlidesPart(p) { return this.call('apiBoardSlidesPart', p || {}); },
  boardSlidesFinish(p) { return this.call('apiBoardSlidesFinish', p || {}); },
  sendLook(url) { return this.call('apiSendLook', url); },  // R-113 part 1: the Send to PiRaiders window's look at a sent link
  sendUpload(p) { return this.call('apiSendUpload', p || {}); },  // R-114 part 1: a file from this computer into PiRaiders Imports, with what its columns say
  sendClaude(p) { return this.call('apiSendClaude', p || {}); },  // R-114 part 1 (3239): Claude looks when the app's rules can't tell
  sendPlace(p) { return this.call('apiSendPlace', p || {}); },  // R-114 part 1 (3660): onto an event's folder before it is linked
  sendUsed(p) { return this.call('apiSendUsed', p || {}); },  // R-114 part 1: handed to Add a receipt… or Add from photos…
  sendWaiting(p) { return this.call('apiSendWaiting', p || {}); },  // R-114 part 2a: what waits in PiRaiders Imports (Needs you, and the window)
  sendBytes(p) { return this.call('apiSendBytes', p || {}); },  // R-114 part 2a: a waiting file, for a place that reads it from this computer
  // 2.81.0 (your Change on 1971): timelineRead (Run of show from a sheet…) is gone.  // 2.73.0 (R-92, 1954): Check the script's times
  reminderState() { return this.call('apiReminderState'); },
  reminder(p) { return this.call('apiReminder', p); },
  pickupState() { return this.call('apiPickupState'); },  // 2.58.0 (R-82): Settings › Independent › AV teachers' email
  pickup(p) { return this.call('apiPickup', p); },
  indRemindState() { return this.call('apiIndRemindState'); },  // Q-103: Settings › Independent › Filmer reminders
  indRemind(p) { return this.call('apiIndRemind', p); },
  shiftCalState() { return this.call('apiShiftCalState'); },  // Settings › Crews › Shifts on calendars
  shiftCal(p) { return this.call('apiShiftCal', p); },
  importFiles(p) { return this.call('apiImportFiles', p || {}); },  // 2.13.0; 2.79.0: { claude: true } lists PDFs and pictures too (Import events… only)
  importRead(id) { return this.call('apiImportRead', id); },
  contactsRead(id) { return this.call('apiContactsRead', id); },  // 2.40.0 (R-52)
  contactsRankOne() { return this.call('apiContactsRankOne'); },  // 2.61.0 (R-60): Update contacts from a file… › From Rank One
  sponsorsRead(id) { return this.call('apiSponsorsRead', id); },
  invPhotoSave(p) { return this.call('apiInvPhotoSave', p || {}); },  // 2.71.0 (R-74 rung 4): a photo on an item or a repair
  invReportForm(p) { return this.call('apiInvReportForm', p || {}); },  // 2.71.0 (R-74 rung 7): the QR report form
  inventoryRead(id) { return this.call('apiInventoryRead', id); },  // 2.51.0 (R-71, 1480): Add items from a file…  // 2.46.0 (R-56): Add sponsors from a file…
  sponsorAdCopy(p) { return this.call('apiSponsorAdCopy', p || {}); },
  mediaTidy(p) { return this.call('apiMediaTidy', p || {}); },
  mediaRollList(p) { return this.call('apiMediaRollList', p || {}); },  // R-117 part 2 (24b): Start the next school year's media line
  mediaRoll(p) { return this.call('apiMediaRoll', p || {}); },
  mediaMake(p) { return this.call('apiMediaMake', p || {}); },  // 2.83.0: PiRaiders › <year> › Media  // 2.82.0 (R-117): Settings › General › Drive and forms › Media › Tidy up…  // 2.46.0 (R-56): Copy ad from last year
  calendarRead(p) { return this.call('apiCalendarRead', p || {}); },
  districtCalendar(p) { return this.call('apiDistrictCalendar', p || {}); },  // 2.50.0 (R-70)
  signupSheet(p) { return this.call('apiSignupSheet', p || {}); },  // 2.14.0
  signupBackfill(p) { return this.call('apiSignupBackfill', p || {}); },  // 2.41.0 (R-59)
  equipmentForm(p) { return this.call('apiEquipmentForm', p || {}); },  // 2.15.0
  backupExport(p) { return this.call('apiBackupExport', p || {}); },  // 2.25.0 (R-24): Settings › General › Backup and move
  backupList() { return this.call('apiBackupList'); },
  backupRead(p) { return this.call('apiBackupRead', p || {}); },
  dataExport(p) { return this.call('apiDataExport', p || {}); },
  rosterRead(p) { return this.call('apiRosterRead', p || {}); },
  dataPlan(p) { return this.call('apiDataPlan', p || {}); },  // 2.29.0 (R-15): Settings › General › Backup and move › Import data
  dataImport(p) { return this.call('apiDataImport', p || {}); },
  dataUndo(p) { return this.call('apiDataUndo', p || {}); },
  footageScan(p) { return this.call('apiFootageScan', p || {}); },
  footageSave(p) { return this.call('apiFootageSave', p || {}); },
  hirePredict() { return this.call('apiHirePredict'); },
  studentPlan(p) { return this.call('apiStudentPlan', p || {}); },  // 2.30.0 (R-36)
  studentChange(p) { return this.call('apiStudentChange', p || {}); },
  studentUndo(p) { return this.call('apiStudentUndo', p || {}); },
  drivePlan() { return this.call('apiDrivePlan'); },  // 2.31.0 (R-23): Settings › General › Drive and forms
  driveMove(p) { return this.call('apiDriveMove', p || {}); },
  driveUndo(p) { return this.call('apiDriveUndo', p || {}); },
  driveOutside(p) { return this.call('apiDriveOutside', p || {}); },  // 2.81.2 (R-116): Settings › General › Drive and forms › Event files
  archiveSweep(p) { return this.call('apiArchiveSweep', p || {}); },  // Q-047: Start the next school year › Archive last year (and its Undo)
  driveReorganize(p) { return this.call('apiDriveReorganize', p || {}); },  // Q-052: Settings › General › Backup and move › Reorganize the Drive folder…
  driveRetire(p) { return this.call('apiDriveRetire', p || {}); },  // Q-046: Retire a Persistent Library file (check, ids, undo)
  hoursPreview(p) { return this.call('apiHoursPreview', p || {}); },
  seasonAssets() { return this.call('apiSeasonAssets'); },  // R-22 part 1: Season in review's file, when it first opens
  yearNumbers(p) { return this.call('apiYearNumbers', p || {}); },  // R-173 part 1: Charts and numbers' last year (numbers only)  // 2.27.0 (R-21): Crews › Hours › Import
  aiCopyDates(p) { return this.call('apiAiCopyDates', p || {}); },  // R-109 part 2 (3050): Ask Claude about the N left
  copyDates() { return this.call('apiCopyDates'); },  // R-109 part 1: Find dates for last year's copies (the ties to last year's events are found on the server)
  hoursImport(p) { return this.call('apiHoursImport', p || {}); },
  hoursUndo(p) { return this.call('apiHoursUndo', p || {}); },  // 2.78.0 (R-98, 2020)
  hoursSample() { return Promise.resolve({ text: '' }); }
} : DemoServer.api();
/* 2.48.0 (R-44, 1407): what counts as real work for the landing rule: a save, an import, an email or post sent, a form built, Install. */
['save', 'saveFile', 'buildForms', 'buildSelfReport', 'dataImport', 'dataUndo', 'emailSchedules', 'emailTeam', 'emailNotice', 'emailOpenShift', 'emailOpenShiftCovered', 'emailFilmers', 'hiringEmail', 'hiringCalendar', 'hiringBuildForm', 'hiringFormText', 'hiringFormAccepting', 'hiringAutomation', 'hiringFlyerTemplate', 'hiringFlyerMake',
  'hoursImport', 'hoursUndo', 'rollover', 'archiveYear', 'signupSheet', 'equipmentForm', 'driveMove', 'driveUndo', 'studentChange', 'studentUndo', 'eventFileSave', 'sponsorAdRoute', 'eventFileShare', 'logoSave', 'logoFind', 'logoFindUndo', 'hiringAddToRoster', 'hiringSetContact', 'setContact',
  'agreementSave', 'crewTrash', 'footageSave', 'backupExport', 'pcfFolder', 'reminder', 'pickup', 'indRemind', 'shiftCal', 'weeklyEmail', 'alertTest', 'sponsorAdCopy', 'mediaImportPlace', 'mediaTidy', 'mediaMake', 'mediaRoll', 'dropRoll', 'hypeRoll', 'hypeForm', 'dropShare', 'footageRoll', 'updater'].forEach(n => {
  const f = Api[n]; if (typeof f !== 'function') return;
  Api[n] = function (...args) {
    const r = f.apply(this, args), m = typeof App !== 'undefined' && App.ui ? App.ui.mode : '';  // bug-check: the workspace the call came from, not the one open when it answers
    if (n === 'updater' && args[0] !== 'updaterInstall' && args[0] !== 'updaterRollBack') return r;
    // bug-check: a call that did nothing (ok: false, nothing sent, a save refused for conflicts) isn't work
    return Promise.resolve(r).then(x => { if (typeof LAND !== 'undefined' && !(x && (x.ok === false || x.sent === 0 || (x.conflicts && x.conflicts.length)))) LAND.work(m); return x; });
  };
});

/* Q-016 (his Nov 22 marks on the loading indicator proposal): busy is never gray.
 * WAIT: the thin bar along the top runs whenever a call to Google is on its way (every Api function; a call made through another
 * counts twice and ends twice). It shows after 250 ms, so a quick answer doesn't flicker.
 * BUSY: the button you pressed, while its job waits, keeps its colour, shows the spinner, says what it is doing (Core.busyWords) and
 * after 10 s the seconds. A handler still disables its button (so it can't be pressed twice); BUSY sees that from the click and marks it.
 * A button a view draws busy carries data-busy itself (UI.busyAttr). */
const WAIT = {
  n: 0, timer: 0, SHOW_MS: 250, MAX_MS: 7 * 60000, quietN: 0,
  quiet(f) { this.quietN++; try { return f(); } finally { this.quietN--; } },
  /** Counts a call in and returns what ends it, once. A call that never answers (the laptop slept) ends by itself after MAX_MS, past the
   * server's own 6-minute limit, so the bar can't stay on for good. */
  begin() {
    let open = true; const end = () => { if (!open) return; open = false; clearTimeout(limit); this.end(); }, limit = setTimeout(end, this.MAX_MS);
    this.n++; if (!this.timer && !this.shown()) this.timer = setTimeout(() => { this.timer = 0; this.show(); }, this.SHOW_MS); BUSY.run();
    return end;
  },
  end() { this.n = Math.max(0, this.n - 1); if (!this.n) { clearTimeout(this.timer); this.timer = 0; this.show(); } },
  shown() { const b = document.getElementById('workbar'); return !!(b && b.classList.contains('on')); },
  show() { const b = document.getElementById('workbar'); if (b) b.classList.toggle('on', this.n > 0); },
  wrap(o) {
    Object.keys(o).forEach(n => {
      const f = o[n]; if (typeof f !== 'function') return;
      o[n] = function (...args) {
        const r = f.apply(this, args); if (!r || typeof r.then !== 'function' || WAIT.quietN) return r;
        const end = WAIT.begin(); return r.then(x => { end(); return x; }, e => { end(); throw e; });
      };
    });
  }
};
WAIT.wrap(Api);
const BUSY = {
  on: new Set(), since: {}, iv: 0, SECS: 10, LONG: 18,
  /** From the click dispatcher: a handler that returned a promise. Its button is marked busy while the handler keeps it disabled. */
  watch(el, r) {
    if (!el || el.tagName !== 'BUTTON' || !r || typeof r.then !== 'function') return;
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const look = () => { if (el.disabled && el.isConnected) this.mark(el, label); else this.unmark(el); };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(look) : null;
    if (mo) mo.observe(el, { attributes: true, attributeFilter: ['disabled'] });
    look();
    const done = () => { if (mo) mo.disconnect(); this.unmark(el); };
    r.then(done, e => { done(); throw e; });  // bug-check: a handler's error still reaches the page's error log (unhandledrejection)
  },
  /** A button a view draws while its job waits: can't be pressed twice, but looks busy, not gray. */
  attr(b) { return b ? ' disabled data-busy aria-busy="true"' : ''; },
  /** Call 5: a list that fills in after its screen opens shows the spinner and a line of words (never grey placeholder rows). */
  line(t, attrs, tag, cls) { tag = tag || 'div'; return '<' + tag + ' class="muted wait-line' + (cls ? ' ' + cls : '') + '" role="status" aria-busy="true"' + (attrs ? ' ' + attrs : '') + '><span class="spin" aria-hidden="true"></span><span>' + esc(t) + '</span></' + tag + '>'; },
  text(el) { const ns = Array.from(el.childNodes).filter(n => n.nodeType === 3 && n.nodeValue.trim()); return ns.length === 1 ? ns[0] : null; },
  mark(el, label) {
    if (this.on.has(el)) return;
    el.setAttribute('data-busy', ''); el.setAttribute('aria-busy', 'true');
    const tn = this.text(el), w = tn && tn.nodeValue.replace(/\s+/g, ' ').trim() === label ? C.busyWords(label) : '';  // a handler that set its own words keeps them
    if (w) { el._busyWas = [tn, tn.nodeValue, w]; tn.nodeValue = w; }
    if ((w || label).length > this.LONG) el.setAttribute('data-busy-long', '');
    el._busyAt = Date.now(); this.on.add(el); this.run();
  },
  unmark(el) {
    if (!this.on.delete(el)) return;
    ['data-busy', 'aria-busy', 'data-busy-s', 'data-busy-long'].forEach(a => el.removeAttribute(a));
    const w = el._busyWas; el._busyWas = null; if (w && w[0].nodeValue === w[2]) w[0].nodeValue = w[1];  // only the words BUSY put there
  },
  run() { if (!this.iv) this.iv = setInterval(() => this.tick(), 1000); },
  /** Once a second while anything waits: the seconds on each busy button (a button drawn busy counts from when it was first seen). */
  tick() {
    this.on.forEach(el => { if (!el.isConnected) this.unmark(el); });
    const now = Date.now(), seen = {};
    $$('button[data-busy]').forEach(el => {
      let t = el._busyAt;
      if (!t) { const k = el.dataset.fid || el.dataset.act || ''; t = this.since[k] || (this.since[k] = now); seen[k] = 1; }
      const s = Math.floor((now - t) / 1000); if (s >= this.SECS) el.setAttribute('data-busy-s', ' ' + s + ' s');
    });
    Object.keys(this.since).forEach(k => { if (!seen[k]) delete this.since[k]; });
    if (!this.on.size && !WAIT.n && !Object.keys(this.since).length) { clearInterval(this.iv); this.iv = 0; }
  }
};

/* ================================================================ store
 * base    = last state the server confirmed
 * work    = what the app shows (base + your edits)
 * pending = edits not saved yet, one entry per row: {table, key, before, after}
 * undo/redo hold groups of row changes so a whole drag or auto-fill undoes in one step. */
const Store = {
  base: {}, work: {}, rev: 0, pending: new Map(), undo: [], redo: [], idx: {},
  // 2.25.0 (decision 730): row id → { label: "Imported … from …", after }, so the Change history gets one line per imported part.
  // The label rides a save only while the row is still exactly as imported (bug-check: Undo, a later edit, a reused key); it survives a rebase.
  groups: new Map(),
  groupOf(c) {  // re-check: a rebase replays the changed fields only, so Updated At may differ
    const g = this.groups.get(c.table + '\u0001' + c.key), x = o => { if (!o) return o; const r = Object.assign({}, o); delete r['Updated At']; return r; };
    return g && same(x(g.after), x(c.after)) ? g.label : '';
  },
  load(db, rev) {
    this.base = db; this.work = clone(db); this.rev = rev; this.pending = new Map(); this.reindex();
  },
  reindex(table) {
    (table ? [table] : Object.keys(this.work)).forEach(t => {
      if (!C.KEYS[t]) return;
      const m = new Map(); (this.work[t] || []).forEach((r, i) => m.set(C.rowKey(t, r), i)); this.idx[t] = m;
    });
  },
  get(table, key) { const i = this.idx[table] && this.idx[table].get(key); return i === undefined ? null : this.work[table][i]; },
  rows(table) { return this.work[table] || []; },
  /** Write one row change into work and pending. */
  _apply(c) {
    if (App.M) App.M.memo = null;  // what was worked out from the rows before this edit is over (App.rebuild starts afresh)
    const t = c.table, rows = this.work[t] = this.work[t] || [];
    const i = this.idx[t] ? this.idx[t].get(c.key) : undefined;
    if (c.after === null) { if (i !== undefined) { rows.splice(i, 1); this.reindex(t); } }
    else if (i !== undefined) rows[i] = clone(c.after);
    else { rows.push(clone(c.after)); if (!this.idx[t]) this.idx[t] = new Map(); this.idx[t].set(c.key, rows.length - 1); }
    const id = t + '\u0001' + c.key, prev = this.pending.get(id);
    const before = prev ? prev.before : c.before;
    if (same(before, c.after)) this.pending.delete(id);
    else this.pending.set(id, { table: t, key: c.key, before: clone(before), after: clone(c.after) });
  },
  /** Group edits into one undo step. fn receives tx.put/patch/del. Returns the number of row changes. */
  commit(label, fn, opts) {
    if (App.early) { COPY.wait(); return 0; }
    if (App.readOnly()) { UI.toast('This school year is closed. Switch to the active year to edit.', 'err'); return 0; }
    const changes = [];
    const stage = c => { if (same(c.before, c.after)) return; changes.push(c); this._apply(c); };
    const tx = {
      put: (table, row) => { const key = C.rowKey(table, row); stage({ table, key, before: clone(this.get(table, key)), after: clone(row) }); return row; },
      patch: (table, key, fields) => {
        const before = this.get(table, key); if (!before) throw new Error(table + ' ' + key + ' not found');
        const after = Object.assign({}, before, fields);
        if ('Updated At' in before && !('Updated At' in fields)) after['Updated At'] = App.now();
        if (same(before, after)) return before;
        stage({ table, key, before: clone(before), after }); return after;
      },
      del: (table, key) => { const before = this.get(table, key); if (before) stage({ table, key, before: clone(before), after: null }); },
      get: (table, key) => this.get(table, key)
    };
    fn(tx);
    if (!changes.length) return 0;
    this.undo.push({ label, changes }); if (this.undo.length > 200) this.undo.shift();
    this.undoSeq = (this.undoSeq || 0) + 1;  // 2.13.1: counts steps, so one action can fold its steps into one even at the 200 cap
    this.redo = [];
    App.changed(opts);
    return changes.length;
  },
  /** One row of an undo step, field by field (2.12.1): only the fields that step changed go back, so another tab's
   * edit to another field, brought in by a sync or a refused save, stays. */
  _step(c, back) {
    const want = back ? c.before : c.after, had = back ? c.after : c.before, cur = this.get(c.table, c.key);
    if (!want) { if (cur) this._apply({ table: c.table, key: c.key, before: cur, after: null }); return; }
    if (!had || !cur) { this._apply({ table: c.table, key: c.key, before: cur, after: clone(want) }); return; }
    const next = Object.assign({}, cur);
    Object.keys(Object.assign({}, had, want)).forEach(f => { if (!same(had[f], want[f])) next[f] = want[f]; });
    if (!same(cur, next)) this._apply({ table: c.table, key: c.key, before: cur, after: next });
  },
  undoStep() {
    const g = this.undo.pop(); if (!g) return;
    g.changes.slice().reverse().forEach(c => this._step(c, true));
    if (g.onUndo) try { g.onUndo(); } catch (e) { console.warn(e); }  // 2.25.0: an import's This computer part
    // 2.25.0 bug-check: an undone import's labels go with it (Redo brings them back), so a later hand edit is never logged as imported.
    g.labels = []; g.changes.forEach(c => { const id = c.table + '\u0001' + c.key, l = this.groups.get(id); if (l) { g.labels.push([id, l]); this.groups.delete(id); } });
    // R-132 (3346): a step that was already saved goes back to the Sheet after the wait, and says so
    const back = AUTO.on() && g.changes.some(c => this.pending.has(c.table + '\u0001' + c.key));
    this.redo.push(g); App.changed(); UI.toast('Undid: ' + g.label + (back ? '. Saving the Sheet back as it was.' : ''));
  },
  redoStep() {
    const g = this.redo.pop(); if (!g) return;
    g.changes.forEach(c => this._step(c, false));
    if (g.onRedo) try { g.onRedo(); } catch (e) { console.warn(e); }
    (g.labels || []).forEach(([id, l]) => this.groups.set(id, l));
    this.undo.push(g); App.changed(); UI.toast('Redid: ' + g.label);
  },
  pendingList() { return Array.from(this.pending.values()); },
  /** Re-base onto fresh server data and replay edits that still apply.
   * refused (2.12.1): the save's conflicts. Those edits are dropped here (the dialog lists them), and a delete of an
   * event or shift that didn't go through takes the rest of its delete with it (its shifts, prep tasks, answers). */
  rebase(db, rev, refused) {
    const mine = this.pendingList();
    this.load(db, rev);
    const no = new Set((refused || []).map(c => c.table + '\u0001' + c.key)), dropped = [], keep = [];
    // 2.28.0 bug-check (R-07): a refused cover takes its mark with it (the mark's note names the cover).
    const covers = mine.filter(p => no.has(p.table + '\u0001' + p.key) && p.table === 'Assignments' && p.after && !p.before && String(p.after.Notes || '').indexOf(C.COVER_NOTE) === 0)
      .map(p => String(p.after['Shift Key']) + '\u0001' + String(p.after['Created At']));
    if (covers.length) mine.forEach(p => { const r = p.after || p.before || {}; if (p.table === 'Availability Overrides' && p.after && (covers.indexOf(String(r['Shift Key']) + '\u0001' + String(p.after['Recorded At'])) >= 0 || covers.indexOf(String(r['Shift Key']) + '\u0001' + String(p.after['Resolved At'])) >= 0)) no.add(p.table + '\u0001' + p.key); });
    mine.forEach(p => {
      if (no.has(p.table + '\u0001' + p.key)) { p.refused = true; return; }
      const cur = this.get(p.table, p.key);
      if (cur && p.before && p.after) {
        const fields = Object.keys(p.after).filter(f => f !== 'Updated At' && !same(p.before[f], p.after[f]));
        if (fields.some(f => !same(cur[f], p.before[f]) && !same(cur[f], p.after[f]))) { dropped.push(p); return; }
        keep.push(p); return;
      }
      if (!same(cur, p.before) && !same(cur, p.after)) { dropped.push(p); return; }
      keep.push(p);
    });
    // A delete that won't happen: the event (or shift) stays, so everything deleted with it stays too.
    const lost = mine.filter(p => (p.refused || dropped.indexOf(p) >= 0) && !p.after && (p.table === 'Events' || p.table === 'Shifts'));
    const evs = new Set(lost.filter(p => p.table === 'Events').map(p => p.key)), shs = new Set(lost.filter(p => p.table === 'Shifts').map(p => p.key));
    keep.forEach(p => { if (p.table === 'Shifts' && !p.after && p.before && evs.has(String(p.before['Event Key']))) shs.add(p.key); });
    const kept = keep.filter(p => {
      const b = p.before || {};
      if (!p.after && (evs.has(String(b['Event Key'] || '')) || shs.has(String(b['Shift Key'] || '')) || (p.table === 'Shifts' && shs.has(p.key)))) {
        dropped.push(Object.assign({}, p, { message: 'Kept with its event' })); return false;
      }
      return true;
    });
    kept.forEach(p => {
      const cur = this.get(p.table, p.key);
      if (cur && p.before && p.after) {
        // Field by field, like the server: another edit to a different field (or a new Updated At) is fine.
        const fields = Object.keys(p.after).filter(f => f !== 'Updated At' && !same(p.before[f], p.after[f]));
        const next = Object.assign({}, cur); fields.forEach(f => { next[f] = p.after[f]; });
        if (!same(cur, next)) this._apply({ table: p.table, key: p.key, before: cur, after: next });
        return;
      }
      if (!same(cur, p.after)) this._apply({ table: p.table, key: p.key, before: cur, after: p.after });
    });
    if (dropped.length || no.size) { this.undo = []; this.redo = []; }
    return dropped;
  }
};

/* ================================================================ app state */
/* Never written to localStorage (2.1 builds before the fix could have stored them, so they are dropped on load too). */
const UI_PRIVATE = ['contact', 'contactEdit', 'wl', 'ro', 'hcMonth', 'hcWeek', 'scMonth', 'scWeek', 'hhMonth', 'hhWeek', 'icMonth', 'icWeek', 'lastLib'];  // R-158 part 1 (3068): the Library's last tab is this visit's only  // 2.20.0: every calendar opens on this month  // ro = the rollover checklist: it must start over after a reload
function uiFromStore_() {
  const u = store_.get('piraiders.ui.v2', {}) || {}; UI_PRIVATE.forEach(k => delete u[k]);
  // 2.5.2: Applicants opens on the Board once, even if an older build remembered the list (decision 136).
  if (!(u.uiRev >= 2)) { u.hView = 'board'; u.hPaper = ''; u.uiRev = 2; }
  // 2.52.0 (his note, decision 1527): Events opens on the Grid. Once, a List left from before switches; a later pick of List stays.
  if (!(u.uiRev >= 3)) { if (!u.evView || u.evView === 'list') u.evView = 'grid'; if (u.schedUi && u.schedUi.evView === 'list') u.schedUi.evView = 'grid'; u.uiRev = 3; }
  // 2.103.0 (R-121 part 2, 2581, 2582): Field trips and Board are places of their own. A Files or Events left on them opens the new place;
  // otherwise Files opens on BoxCast import and Events on its Grid (a remembered Field trips or Board view would send the tab elsewhere).
  if (!(u.uiRev >= 4)) { if (u.filesView === 'trips') { if (u.tab === 'files') u.tab = 'trips'; u.filesView = 'boxcast'; }
    if (u.evView === 'board') { if (u.tab === 'events' && u.mode !== 'ind') u.tab = 'board'; u.evView = 'grid'; } if (u.schedUi && u.schedUi.evView === 'board') u.schedUi.evView = 'grid'; u.uiRev = 4; }
  // 2.104.0 (R-121 part 3, 2585): Events' Grid and List and Independent › Games open on Upcoming each time the app opens (a pick holds until then).
  ['eventScope', 'gScope'].forEach(k => { u[k] = 'upcoming'; ['schedUi', 'indUi'].forEach(w => { if (u[w]) u[w][k] = 'upcoming'; }); });
  // Searches start empty after a reload (a remembered search left an empty list with no clue why).
  delete u.poolQuery; if (u.hr) delete u.hr.q; if (u.pf) delete u.pf.q; if (u.hf) delete u.hf.q;  // 2.32.0 bug-check: People and Applicants too
  // 2.20.0 (R-26): the Scheduler's first tab was Home, then Overview. 2.85.0 (R-118 slice 2, 2186): the four Overviews are gone; a
  // workspace remembered on one opens its first tab (MOVED.OVERVIEW_TO lands links and Back).
  if (u.lastSched === 'home' || u.lastSched === 's-overview' || !u.lastSched) u.lastSched = 'schedule';
  if (u.lastHire === 'h-overview') u.lastHire = 'h-applicants'; if (u.lastInd === 'i-overview') u.lastInd = 'i-games'; if (u.lastInv === 'v-overview') u.lastInv = 'v-items';
  return u;
}
const DEFAULT_UI = { tab: 'home', month: '', shiftKey: '', schedView: 'shift', sel: '', poolSort: 'hours', poolSchool: 'All', poolQuery: '', showUnavailable: false,
  evView: 'grid', evTab: 'summary', calView: 'month', calMonth: '', calWeek: '', gScope: 'upcoming', gType: '', gProblems: false,
  availView: 'decide', availSchool: 'All', onlyMissing: false, eventKey: '', eventScope: 'upcoming', exportView: 'parentsquare', tellStep: '', filesView: 'boxcast', hrMonth: '', setupView: 'crew', theme: 'system', look: 'standard',
  autoOpts: clone(Core.AUTO_DEFAULTS), icsWho: 'crew', icsScope: 'month', hoursScope: 'month', boxSel: {}, showAcked: false,
  peopleView: 'students', personKey: '', peopleFilter: 'Active', boardFilter: 'all', hoursBy: 'year',
  mode: 'home', lastSched: 'schedule', lastHire: 'h-applicants', lastInd: 'i-games', lastHours: 'k-checks', lastEvt: 'events', lastLib: 'e-library', lastInv: 'v-items', invItem: '', invQuery: '', invUse: '', invStatus: 'active', schedUi: null, indUi: null, hView: 'board', hKey: '', hf: {}, hSort: { k: 'applied', dir: 1 }, rView: 'action', iView: 'week', iWeek: '', hPaper: '', hSetup: 'season', uiRev: 2, hmSet: 'year', ctFor: 'all', landMin: 10, wsLeft: {}, workAt: {}, lastHome: 'home' };
/** The copy of your data kept in this browser (src/opening.js has its store): Today shows from it while the server reads the Sheet, then the
 * Sheet's data replaces it whole. Until then only moving between screens works: nothing can be changed, sent or dragged, so an edit never
 * starts from old data, and calls to the server wait. */
const COPY = {
  MOVES: new Set(['search', 'menu', 'mode', 'tab', 'go', 'backTo', 'setBack', 'copyAgain']),
  timer: 0, err: '', asked: false,  // asked: a change was tried, so the line says when it can be made
  store() { const O = window.OPENING; return O && O.on && O.keepCopy ? O : null; },
  on() { const O = this.store(); return O ? O.copyOn() : store_.get('piraiders.copy', '') !== 'off'; },
  /** App.start's data: the Sheet's, with the copy on screen until it comes (when there is one, and it is here first). */
  async open(O) {
    const fresh = O.data(), rec = O.copy ? await Promise.race([fresh.then(() => null), O.copy()]) : null;
    if (rec) {
      try {
        App.fresh = fresh; App.early = { at: rec.at };
        App.accept(rec.boot); GD.land(true); UI.render(); O.finish(); OPENS.copyAt = performance.now();
        this.pill();
      } catch (e) { console.warn(e); O.dropCopy(); }  // a copy that can't be drawn: wait for the Sheet
      O.onFail(e => { this.err = e; this.pill(); });  // either way the Opening screen may be gone, so a failed read shows here
    }
    try { return await fresh; } finally { App.early = null; this.err = ''; this.asked = false; this.pill(); }
  },
  /** Keeps what the Sheet holds now (Store.base: never an unsaved edit), a few seconds after the page settles. */
  keep() {
    if (!this.store()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const O = this.store(), b = App.boot; if (!O || App.early || !b || b.year !== b.activeYear || App.viewYear !== b.year) return;
      const boot = Object.assign({}, b, { db: Store.base, revision: Store.rev }); ['timing', 'go', 'send'].forEach(k => delete boot[k]);
      O.keepCopy(boot);
    }, 4000);
  },
  /** The line at the bottom of the screen (over it, so nothing moves when it goes). */
  pill() {
    let p = $('#copyPill');
    if (!App.early) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('div'); p.id = 'copyPill'; p.className = 'copy-pill'; p.setAttribute('role', 'status'); document.body.appendChild(p); }
    p.classList.toggle('err', !!this.err);
    const at = C.fmtStamp(C.nowIn((App.M && App.M.tz) || 'America/Chicago', new Date(App.early.at)).slice(0, 16));
    p.innerHTML = this.err ? '<span><b>Couldn’t read your Sheet:</b> ' + esc(this.err) + ' This is your data from ' + esc(at) + '; you can’t change it yet.</span><button class="btn sm primary" data-act="copyAgain">Try again</button>' :
      '<span>Your data from ' + esc(at) + '. Getting the latest' + (this.asked ? ' from your Sheet; you can make changes in a moment.' : '…') + '</span>';
  },
  wait() { this.asked = true; this.pill(); },
  /** Everything but moving around stops here, before any screen's own handler. */
  guard(e) {
    if (!App.early || (typeof SEARCH !== 'undefined' && SEARCH.owns(e))) return;  // searching is moving around too
    const t = e.target && e.target.closest ? e.target : null, act = t && t.closest('[data-act]'), key = e.type === 'keydown';
    const move = act ? this.MOVES.has(act.dataset.act) : !!(t && t.closest('a[href], summary'));
    if (key) {
      const mod = e.ctrlKey || e.metaKey || e.altKey, press = e.key === 'Enter' || e.key === ' ';
      if (/^(Shift|Control|Alt|Meta|Tab)$/.test(e.key) || (press && move && !mod && !e.shiftKey)) return;
      if (e.key === 'Escape' && SIDE.open) return;
      if (/^(Arrow|Page|Home$|End$)/.test(e.key) && !mod && (SIDE.open || !(t && t.closest('input, select, textarea, [data-act], [tabindex]')))) return;
      e.stopImmediatePropagation();
      if (!mod && (press || e.key.length === 1 || /^(Arrow|Backspace|Delete)/.test(e.key))) { e.preventDefault(); if (!/^Arrow/.test(e.key)) this.wait(); }
      else if ((e.ctrlKey || e.metaKey) && /^s$/i.test(e.key)) { e.preventDefault(); this.wait(); }
      return;
    }
    if (move && /^(pointerdown|mousedown|click)$/.test(e.type)) return;
    e.stopImmediatePropagation();
    if (/^(pointerdown|contextmenu)$/.test(e.type)) return;  // the click after it says why; scrolling by touch still works
    e.preventDefault();
    if (e.type === 'click' ? !!(t && t.closest('button, input, select, textarea, label, [data-act], [data-dbl], .cell')) : /^(drop|paste)$/.test(e.type)) this.wait();
  }
};
['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'keydown', 'beforeinput', 'input', 'change', 'paste', 'dragstart', 'dragenter', 'dragover', 'drop'].forEach(t => window.addEventListener(t, e => COPY.guard(e), true));
const App = {
  // tmp holds things that must never be saved in the browser: fetched phone numbers, open editors.
  M: null, ui: Object.assign({}, DEFAULT_UI, uiFromStore_()), tmp: {}, boot: null, suggestions: [], shadowSugg: [], openSlots: {}, busy: false, saveError: '', drag: null, lastSaved: '',
  viewYear: '', user: '', years: [], HM: null, afterSave: [],
  early: null, fresh: null,  // the copy kept in this browser is on screen ({ at }), and the Sheet's own data on its way (COPY)
  now() { return C.nowIn((this.M && this.M.tz) || 'America/Chicago').slice(0, 16) + ':' + C.pad(new Date().getSeconds()); },
  readOnly() { return !!(this.M && this.M.readOnly); },
  /** R-145 part 2 (D-b): the link the app is open at, only when the browser hands over the exact /exec link (Google's frame may show
   * only the site: then it stays unknown, no guessing). Kept once a day as Settings › App URL Seen; the page patches its own copy (no save). */
  openUrl: '',
  seeOpenUrl(ref) {
    const u = C.execUrl(ref === undefined ? document.referrer || '' : ref); this.openUrl = u;
    if (!u || this.readOnly()) return null;
    const have = C.appUrlSeen(this.M.settings), day = this.now().slice(0, 10);
    if (have.url === u && have.on === day) return null;
    return WAIT.quiet(() => Api.appUrlSeen(u)).then(r => {
      if (!r || !r.ok || !r.value) return;
      [Store.base, Store.work].forEach(db => { const rows = db.Settings = db.Settings || [], row = rows.find(x => x.Setting === C.APP_SEEN_KEY); if (row) row.Value = r.value; else rows.push({ Setting: C.APP_SEEN_KEY, Value: r.value, Notes: '' }); });
      Store.reindex('Settings'); this.rebuild(); UI.render(true);
    }).catch(() => { /* the line just says "not known here" */ });
  },
  persistUI() { const u = Object.assign({}, this.ui); UI_PRIVATE.forEach(k => delete u[k]); store_.set('piraiders.ui.v2', u); },
  rebuild() {
    this.M = C.buildModel(Store.work, { year: this.viewYear });
    this.M.memo = {};  // what core works out once per model (C.eventFiles); Store._apply drops it before an edit lands
    this.M.boardPast = this.boot && this.boot.year === this.viewYear ? this.boot.boardPast || [] : [];  // R-109 part 3: last years' events with board buttons (the page holds one year)
    this.M.otherYearTypes = this.boot && this.boot.year === this.viewYear && Array.isArray(this.boot.otherYearTypes) ? this.boot.otherYearTypes : null;  // Q-099 review: not known → a renamed type keeps its row
    this.M.hypeFound = this.tmp && this.tmp.hype && this.tmp.hype.year === this.M.year ? C.hypeFound(this.M, this.tmp.hype.files) : [];  // Q-022: new videos in the Hype Videos folder
    this.M.machines = this.tmp && this.tmp.machines ? this.tmp.machines.machines || [] : [];  // Q-055 (decision N): the paired machines, with each one's files that wait for a Daktronics button
    this.SK = C.skills(this.M, (this.boot && this.boot.history) || {});
    this.HM = C.hiringModel(Store.work, { year: this.viewYear, now: this.M.now });  // the Hiring workspace (2.5)
    // 2.12.1: the shift you were on moved to another month (the pop-up from Schedule): follow it there.
    const follow = this.tmp && this.tmp.followShift && this.M.shiftByKey[this.tmp.followShift]; if (this.tmp) this.tmp.followShift = '';
    if (follow && follow.key === this.ui.shiftKey && follow.month) this.ui.month = follow.month;
    if (!this.ui.month || this.M.months.indexOf(this.ui.month) < 0) this.ui.month = this.defaultMonth();
    const inMonth = this.M.shifts.filter(s => s.month === this.ui.month);
    // R-129 part 2 (bug-check): with Hide cancelled events on, a cancelled shift stays open only when it was opened on purpose
    // (Open in Month, gotoShift sets keepCancelled); a left-over or default one gives way, and a month of only cancelled shifts opens none
    const hideX = C.schedHideCancelled(this.M.settings), curSh = this.M.shiftByKey[this.ui.shiftKey];
    if (!curSh || curSh.month !== this.ui.month || (hideX && curSh.cancelled && this.keepCancelled !== curSh.key)) {
      const next = inMonth.filter(s => !s.cancelled && C.notOver(this.M, s))[0] || inMonth.filter(s => !s.cancelled)[0] || (hideX ? null : inMonth[0]);
      this.ui.shiftKey = next ? next.key : '';
    }
    // Drop suggestions that no longer fit (slot filled, role removed, student now busy).
    this.suggestions = this.suggestions.filter(p => {
      const sh = this.M.shiftByKey[p.shift]; if (!sh) return false;
      if (!(sh.needed.indexOf(p.role) >= 0 && !C.slotsFor(this.M, sh)[p.role] && !C.studentsOnShift(this.M, sh)[p.student])) return false;
      // 2.32.0 bug-check: and they still can: active, not Not available, not booked by hand on a shift at the same time.
      const st = this.M.studentByKey[p.student]; if (!st || !st.active) return false;
      if (C.availability(this.M, p.student, sh.key).code === 'N') return false;
      return !C.shiftsOfStudent(this.M, p.student).some(x => x && x.key !== sh.key && !x.cancelled && C.overlaps(x, sh));
    });
    this.pruneSeats();
    this.shadowSugg = this.shadowSugg.filter(p => { const a = this.M.assignments.find(x => x.key === p.assignment); return a && !a.shadow && a.student === p.student; });
    // 2.42.0 (R-30, 1236): a slot Auto-fill left open keeps its closest fits until the next run. B-05 (2.107.1): filling it hides
    // Why open? (the button is only on an empty slot) but keeps the fits, so Place then Undo brings it back
    Object.keys(this.openSlots || {}).forEach(k => { const [sk, rk] = k.split('|'), sh = this.M.shiftByKey[sk]; if (!sh || sh.needed.indexOf(rk) < 0) delete this.openSlots[k]; });
  },
  /** 2.42.0 bug-check (1249, 1266): a learning seat needs its mentor on the other lead seat (placed or still suggested); on a Big game
   * (ticked after the run) only Intermediate or better stays suggested. */
  pruneSeats() {
    this.suggestions = this.suggestions.filter(p => {
      const sh = this.M.shiftByKey[p.shift]; if (!sh) return false;
      if (sh.bigGame) { const r = this.M.roleByKey[p.role], gi = r && C.skillInfo(this.SK, p.student, r.group), asst = !!r && C.skillGroupOf(this.M, r.group) !== r.group; return !p.seat && !!r && C.levelRank(gi ? gi.level : C.skillLevel(this.M, p.student, r.group)) >= (asst ? 1 : 2); }  // the rule Auto-fill used (2.53.0, R-79: an assistant seat needs Novice)
      if (!p.seat) return true;
      const sl = C.slotsFor(this.M, sh), lead = rk => { const r = this.M.roleByKey[rk]; return r && r.lead && rk !== p.role; };
      return Object.keys(sl).some(rk => lead(rk) && sl[rk].student === p.mentor) || this.suggestions.some(q => q !== p && q.shift === p.shift && lead(q.role) && q.student === p.mentor);
    });
    // 2.43.0 (1268): a suggestion counting on planned progress goes when what it counts on does (that earlier suggestion or shadow rejected, or the shift changed)
    for (let i = 0; i < 3; i++) {
      const before = this.suggestions.length, ex = { picks: this.suggestions, shadows: this.shadowSugg };
      this.suggestions = this.suggestions.filter(p => !p.plan || p.plan.uses.every(k => C.planBasis(this.M, p.student, k, p.plan.group, ex, p.shift)));
      if (this.suggestions.length === before) break;
    }
  },
  defaultMonth() {
    const nowMonth = this.M.now.slice(0, 7);
    if (this.M.months.indexOf(nowMonth) >= 0) return nowMonth;
    const later = this.M.months.filter(m => m > nowMonth);
    return later[0] || this.M.months[this.M.months.length - 1] || nowMonth;
  },
  changed(opts) {
    this.rebuild(); this.persistUI(); this.saveDraft();
    AUTO.edited();  // R-132: the wait starts again
    if (!(opts && opts.noRender)) NEEDS.later(() => UI.render());
  },
  saveDraft() {
    if (this.early) return;  // an earlier visit's draft is offered once the Sheet's data is here
    let p = Store.pendingList().map(c => { const g = Store.groupOf(c); return g ? Object.assign({}, c, { group: g }) : c; });  // 2.101.2 (B-02): an import's label rides the draft
    // While an old draft is still waiting for an answer, keep it inside the new one, so a second
    // crash loses neither the old edits nor the new ones.
    const old = this.offeredDraft;
    if (old) { const mine = new Set(p.map(x => x.table + '\u0001' + x.key)); p = p.concat(old.pending.filter(x => !mine.has(x.table + '\u0001' + x.key))); }
    if (p.length) store_.set(this.draftKey(), { rev: old ? old.rev : Store.rev, year: this.viewYear, at: old ? old.at : this.now(), pending: p });
    else store_.del(this.draftKey());
  },
  draftKey() { return 'piraiders.draft.v2.' + (Api.demo ? 'demo' : 'live'); },
  /** 2.52.0 (his note, decisions 1532–1535): when the app opens, a newer zip in PiRaiders Updates installs itself (Home › Settings › Updates ›
   * Install new versions by themselves); a message with Reload the app stays until you press it. */
  async autoUpdate(boot) {
    const u = (boot && boot.updates) || {};
    if (u.mode !== 'drive' || !u.auto || !u.auto.auto || App.readOnly()) return;
    let r; try { r = await WAIT.quiet(() => OPENS.timed('check', () => Api.autoUpdate({ when: 'start' }))); } catch (e) { return; }  // 2.96.0 (R-120): timed
    if (!r) return;
    App.tmp.autoUpdate = r;
    if (!r.installed) { if (r.error) console.warn('Updates: ' + r.error); return; }
    const url = (App.boot && App.boot.updates && App.boot.updates.appUrl) || u.appUrl || '';
    // Bug-check: Google's frame lets the page move the whole tab only after a click, so the reload is a button (it stays until you use it).
    const reload = () => { if (url) window.open(url, '_top'); else location.reload(); };
    UI.toast('Version ' + r.installed + ' was in your Updates folder: installed.' + (Store.pending.size ? ' Save your changes, then reload to use it.' : ' Reload to use it.'), '', 600000, [{ label: 'Reload the app', run: reload }]);
  },
  async start() {
    try { OPENS.readAt = performance.now(); } catch (e) { /* 2.101.0 (R-120 part 2a): the code has been read */ }
    // 5c part 1: the Opening screen (src/opening.js, the real app's page only) brings the data; it shows each step until Today is drawn
    const O = typeof window.OPENING === 'object' && window.OPENING ? window.OPENING : null;
    try {  // 5c part 1 bug-check: a throw before the data is waited for shows its error, never a screen left waiting
    UI.applyTheme();
    const h = (location.hash || '').slice(1);
    // 2.20.0 (decision 577): the app opens on Home, whatever screen you left it on; the preview's address names a screen, so a reload there keeps it.
    MOVED.clean();  // 2.48.0 bug-check: a sub-view remembered from before 2.48.0 (Setup › Students) is forgotten once
    LAND.quiet = true;  // 2.48.0 bug-check: opening the app isn't leaving a workspace (pagehide stamped that when you closed it)
    if (h === 'export') { const x = MOVED.exportTo(this.ui.exportView); UI.setMode(UI.modeOf(x.tab)); this.ui.tab = x.tab; Object.assign(this.ui, x.ui); }  // 2.84.0: a bookmark of Crews › Export
    else if (MOVED.OVERVIEW_TO[h]) { const x = MOVED.overviewTo(h); UI.setMode(UI.modeOf(x.tab)); this.ui.tab = x.tab; }  // 2.85.0: a bookmark of an Overview
    else if (h === 'e-engine') { UI.setMode('home'); this.ui.tab = 'hm-settings'; this.ui.hmSet = 'playback'; }  // Q-077: a bookmark of Library › Engine
    else if (h === 'e-pbs') { UI.setMode('sched'); this.ui.tab = 'e-byevent'; this.ui.byevSort = 'playback'; }  // Q-150: a bookmark of Playback Systems opens the Media Organizer on Sort by playback
    else if (h === 'board') { UI.setMode('sched'); this.ui.tab = 'e-byevent'; this.ui.byevSort = 'playback'; }  // Q-172: a bookmark of Library › Board opens the Media Router on Sort by playback
    else if (UI.allTabs().some(x => x[0] === h)) { UI.setMode(UI.modeOf(h)); this.ui.tab = h; } else { UI.setMode('home'); this.ui.tab = 'home'; }
    LAND.quiet = false;
    if (!UI.tabs.some(x => x[0] === this.ui.tab)) this.ui.tab = UI.tabs[0][0];
    } catch (e) { if (O) O.finish(); UI.fatal(e); return; }
    if (O) O.step('code');
    try {
      const boot = window.__BOOT__ && window.__BOOT__.db ? window.__BOOT__ : O && O.on ? await COPY.open(O) : await Api.bootstrap('');
      if (O) O.step('data');
      this.accept(boot);
      const draft = store_.get(this.draftKey(), null);
      if (draft && draft.pending && draft.pending.length && draft.year === this.viewYear) UI.offerDraft(draft);
      if (!boot.go) GD.land();  // on a phone, on the night of an event
      UI.render();
      if (O) O.finish();
      COPY.keep();
      try { if (typeof MFOLD !== 'undefined') MFOLD.map(); } catch (e) { /* Q-153: the media's Drive folders, asked once per load as it opens (never mid-drag later) */ }
      try { OPENS.begin(boot); } catch (e) { /* the timing never stops the app */ }
      try { this.seeOpenUrl(); } catch (e) { /* R-145 part 2: never stops the app */ }
      if (boot.go && Views.home.goPlace) Views.home.goPlace(boot.go);  // a link from the weekly email (2.10.0)
      if (boot.send && boot.send.url && typeof SEND !== 'undefined') SEND.open(boot.send.url, boot.send.title);  // R-113 part 1: the bookmark button
      if (!Api.demo && boot.syncDue) this.syncForms(true, true);  // 2.96.0 (R-120): timed for Settings › General › Updates
      if (!Api.demo) setTimeout(() => this.autoUpdate(boot), 5000);  // 2.52.0 (1533): after the page has settled
    } catch (e) { if (O) O.finish(); UI.fatal(e); }
    window.addEventListener('beforeunload', ev => { if (Store.pending.size) { ev.preventDefault(); ev.returnValue = ''; } });
    // 2.48.0 bug-check (1406): closing or reloading the app is leaving the workspace you were in
    window.addEventListener('resize', () => { try { UI.stickyH(); } catch (e) { /* not drawn yet */ } });  // 2.49.0 (QA)
    window.addEventListener('pagehide', () => { try { LAND.left(App.ui.mode); const u = store_.get('piraiders.ui.v2', {}) || {}; u.wsLeft = App.ui.wsLeft; store_.set('piraiders.ui.v2', u); } catch (e) { /* storage blocked */ } });  // bug-check: only the time you left; never other settings another tab saved since
  },
  accept(boot) {
    this.boot = boot; this.viewYear = boot.year; this.user = boot.user || ''; this.years = boot.years || [];
    Store.load(boot.db, boot.revision); Store.groups = new Map();
    Store.undo = []; Store.redo = []; this.suggestions = []; this.shadowSugg = []; this.openSlots = {}; if (this.tmp) this.tmp.autoSummary = null;  // 2.42.0 bug-check: the run's summary goes with its suggestions
    this.rebuild();
    if (typeof AUTO !== 'undefined') AUTO.saved();  // R-132 bug-check: a fresh load starts with no failure
  },
  async save(again, quiet) {  // 2.89.0 (R-118 slice 6, 2307): quiet = an import's own message says it was saved
    // A field you are still typing in commits on blur; do that first so Ctrl+S includes it.
    // R-132: an autosave leaves the cursor where it is (it never runs while a box holds text not yet handed over: AUTO.typing)
    const ae = AUTO.running ? null : document.activeElement, held = !!(ae && ae._holdWait);  // 2.52.0 (1531): a data-hold box saves just after its blur
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.id !== 'poolSearch') ae.blur();
    if (held || (ae && ae.type === 'date' && ae._dateHold !== undefined)) await new Promise(r => setTimeout(r, 0));  // 2.36.0 bug-check: a typed date commits just after its blur (UI.holdDate)
    if (held) await new Promise(r => setTimeout(r, 0));
    if (typeof EvEdit !== 'undefined' && EvEdit.inflight) { this.saveSoon = true; try { await EvEdit.inflight; } catch (e) { /* its own toast */ } finally { this.saveSoon = false; } }  // 2.12.0: an event edit being checked; backlog B-08: its toast knows this save follows
    if (this.busy || this.early || !Store.pending.size) return;
    this.busy = true; this.saveError = ''; UI.renderMast();
    // R-173 part 2 (3271): the skill level changes since the last save ride with this one (the Skill Changes tab), outside any undo step.
    // Bug-check: rows a failed save left waiting are worked out again from the saved ones, so an undone or refused level never counts.
    Store.pendingList().filter(p => p.table === C.SKILL_TAB).forEach(p => Store._apply({ table: p.table, key: p.key, before: clone(Store.get(p.table, p.key)), after: p.before ? clone(p.before) : null }));
    if (!this.readOnly() && this.M && this.SK) { try { C.skillChangeRows(this.M, this.SK, Store.rows(C.SKILL_TAB), this.now(), this.M.year).forEach(r => { const key = C.rowKey(C.SKILL_TAB, r); Store._apply({ table: C.SKILL_TAB, key, before: clone(Store.get(C.SKILL_TAB, key)), after: r }); }); } catch (e) { console.warn(e); } }
    if (!Store.pending.size) { this.busy = false; this.saveDraft(); UI.render(); return; }  // only an old level row was waiting: nothing to save
    const changes = Store.pendingList().map(c => { const g = Store.groupOf(c); return g ? Object.assign({}, c, { group: g }) : c; });
    try {
      const res = await Api.save({ year: this.viewYear, baseRevision: Store.rev, changes });
      if (res && res.applied && typeof res.applied === 'object' && this.boot) this.boot.applied = res.applied;  // Applied before stays fresh (2.8.0)
      if (res.keyMax && this.boot) this.boot.keyMax = res.keyMax;  // 2.12.1: keys handed out since stay taken
      if (res.conflicts && res.conflicts.length) {
        // 2.12.1: the Sheet saves all or nothing. Drop what it refused (and what goes with it), then save the rest once more.
        const dropped = Store.rebase(res.db, res.revision, res.conflicts);
        this.saveDraft(); this.rebuild(); UI.render();  // the browser's backup matches what is left
        UI.conflictDialog(res.conflicts, dropped);
        if (!again && Store.pending.size) { this.busy = false; return await this.save(true, quiet); }
      } else {
        // Keep anything edited while the save was in flight, then adopt the server's copy.
        const sent = new Map(changes.map(c => [c.table + '\u0001' + c.key, c.after]));
        sent.forEach((v, id) => Store.groups.delete(id));  // saved: its import label is used up
        const later = Store.pendingList().filter(p => !sent.has(p.table + '\u0001' + p.key) || !same(sent.get(p.table + '\u0001' + p.key), p.after));
        // 2.167.0: an Undo made while this save was in flight can cancel against the change being sent and leave nothing waiting
        // (an import's new rows undone: insert + delete = no change), though the Sheet now has the sent rows. Whatever the page holds
        // for a sent row that differs from what was sent goes back as a change of its own.
        changes.forEach(c => { const id = c.table + '\u0001' + c.key; if (Store.pending.has(id)) return; const cur = Store.get(c.table, c.key); if (!same(cur, c.after)) later.push({ table: c.table, key: c.key, after: cur ? clone(cur) : null }); });
        const undo = Store.undo, redo = Store.redo;
        Store.load(res.db, res.revision); Store.undo = undo; Store.redo = redo;
        later.forEach(p => Store._apply({ table: p.table, key: p.key, before: clone(Store.get(p.table, p.key)), after: p.after }));
        this.lastSaved = this.now(); this.saveDraft(); this.rebuild(); AUTO.saved(); COPY.keep();
        if (!quiet || res.weekly) UI.toast('Saved ' + plural(changes.filter(c => c.table !== C.SKILL_TAB).length || changes.length, 'change') + ' to the Sheet' + (Api.demo ? ' (demo copy)' : '') + '.' + (res.weekly ? ' ' + res.weekly : ''), '', res.weekly ? 6000 : undefined);
        if (res.weekly) { App.tmp.weekly = null; App.tmp.reminder = null; }  // Settings › General › Weekly email asks the server again
        if (changes.some(c => c.table === 'Settings' && C.PICKUP_KEYS.indexOf(String(c.key)) >= 0)) { App.tmp.pickup = null; App.tmp.pickupAsk = false; }
        if (changes.some(c => c.table === 'Settings' && C.IND_REMIND_KEYS.indexOf(String(c.key)) >= 0)) { App.tmp.indRemind = null; App.tmp.indRemindAsk = false; }  // Q-103: the filmer reminders' status asks again  // 2.58.0 bug-check: the AV teachers' email's status asks again
        if (changes.some(c => c.table === 'Settings' && C.SHIFT_CAL_KEYS.indexOf(String(c.key)) >= 0)) { App.tmp.shiftCal = null; App.tmp.shiftCalAsk = false; }
        this.afterSave.forEach(f => { try { f(changes); } catch (e) { console.warn(e); } });  // e.g. Hiring: calendar invites follow slot changes
      }
    } catch (e) {
      this.saveError = e.message || String(e);
      // R-132 (3349): autosave tries again by itself twice, quietly (the chip says when); the message comes when it gives up, or when you pressed Save
      const auto = AUTO.running && AUTO.on(); AUTO.failed();
      if (!auto || AUTO.gaveUp()) UI.toast('Couldn’t save: ' + this.saveError + ' Your edits are kept here; ' + (auto ? 'press Try again.' : 'try again.'), 'err', 8000);
    } finally { this.busy = false; UI.render(); }
  },
  async reload(year) {
    if (Store.pending.size && !await UI.confirm('Discard unsaved changes?', 'You have ' + plural(Store.pending.size, 'unsaved change') + '. Reloading replaces them with what is in the Sheet.', 'Discard and reload', 'danger')) return;
    try { this.busy = true; UI.renderMast(); const boot = await Api.bootstrap(year || this.viewYear); this.accept(boot); store_.del(this.draftKey()); }
    catch (e) { UI.toast('Couldn’t load: ' + e.message, 'err'); }
    finally { this.busy = false; UI.render(); }
  },
  async syncForms(quiet, opening) {  // opening: the sync when the app opens, timed for Settings › General › Updates (2.96.0, R-120)
    try {
      const res = await (opening ? WAIT.quiet(() => OPENS.timed('sync', () => Api.syncForms(this.viewYear))) : Api.syncForms(this.viewYear));
      if (res && res.formsFailed && this.boot) this.boot.formsFailed = res.formsFailed;  // B-03: Settings' "Can't be opened"
      if (res && res.db) { const dropped = Store.rebase(res.db, res.revision); COPY.keep(); this.rebuild(); UI.render(); if (dropped.length) UI.conflictDialog([], dropped); }
      if (!quiet || (res && (res.updated || res.failed))) UI.toast(res && res.message ? res.message : 'Answers are up to date.', res && res.failed ? 'err' : '');
    } catch (e) { if (!quiet) UI.toast('Couldn’t sync: ' + e.message, 'err'); }
  }
};

/* R-132 (row 18, decisions 3342–3353): autosave. Settings › General › Saving (two Sheet settings, Core.autosaveOptions); Core.autosaveDue says
 * when. One tick a second while edits wait: it keeps the chip's "saving in N s" true and saves when the wait is up (a quiet App.save: no
 * "Saved N changes" message). Never while text is still being typed in a box, while a window with its own button is open (#overlay, the
 * deck), mid-save or read-only. A failed save tries again after 30 s and 2 minutes, then the chip turns red and waits for you. Hiding or
 * closing the tab saves at once. window.__AUTOSAVE_OFF__ (set only by the browser tests written before R-132) works as the switch off. */
const AUTO = {
  lastEditAt: 0, failedAt: null, tries: 0, sig: '', iv: null, running: false, shown: '',
  opts() { return C.autosaveOptions(App.M ? App.M.settings : {}); },
  on() { return !window.__AUTOSAVE_OFF__ && !!App.M && this.opts().on && !App.readOnly(); },
  typing() {
    const ae = document.activeElement;
    if (!ae || ae.id === 'poolSearch' || (ae.dataset && ae.dataset.find !== undefined)) return false;
    // bug-check: a search or filter box (Find a setting, Find a row…) is never an edit; only a box that hands its text over on change counts
    if (ae.type === 'search' || (ae.dataset && ae.dataset.input !== undefined && ae.dataset.change === undefined)) return false;
    if (ae.isContentEditable) return true;
    if (!/^(INPUT|TEXTAREA)$/.test(ae.tagName) || /^(checkbox|radio|button|submit|range|file|color)$/.test(ae.type || '')) return false;
    return ae.value !== ae.defaultValue;  // a box with text not yet handed over (it is, when you leave the box)
  },
  windowOpen() { return !!(document.getElementById('overlay') || document.getElementById('deck')); },
  state(now) {
    return C.autosaveDue({ on: this.on(), pending: Store.pending.size, lastEditAt: this.lastEditAt, now: now === undefined ? Date.now() : now, wait: this.opts().wait,
      typing: this.typing(), windowOpen: this.windowOpen(), busy: !!App.busy, readOnly: App.readOnly(), failedAt: this.failedAt, tries: this.tries });
  },
  /** App.changed: an edit, an Undo or a Redo restarts the wait (a filter or a sort changes nothing waiting, so it doesn't). */
  edited() {
    const sig = (Store.undoSeq || 0) + ':' + Store.undo.length + ':' + Store.redo.length + ':' + Store.pending.size;
    if (sig !== this.sig) { this.sig = sig; this.lastEditAt = Date.now(); }
    this.arm();
  },
  arm() {
    if (!Store.pending.size) this.saved();  // bug-check: nothing waiting (Undo, Discard, a reload): an old failure is over, the next edit waits the usual time
    if (Store.pending.size && this.on()) { if (!this.iv) this.iv = setInterval(() => this.tick(), 1000); }
    else if (this.iv) { clearInterval(this.iv); this.iv = null; }
  },
  tick() {
    if (!Store.pending.size || !this.on()) { this.arm(); return; }
    const s = this.state();
    if (s.due) { this.save(); return; }
    this.paint(s);
  },
  /** The chip's "· saving in N s" (aria-hidden: the chip's own words stay put for a screen reader). */
  when(s) {
    s = s || this.state();
    if (!this.on() || !Store.pending.size || App.busy) return '';
    if (s.why === 'failed') return '';
    if (s.inMs === null) return s.why === 'typing' ? 'saves when you leave the box' : s.why === 'window' ? 'saves when the window closes' : '';
    const sec = Math.max(1, Math.ceil(s.inMs / 1000));
    return (s.retry ? 'trying again in ' : 'saving in ') + sec + ' s';
  },
  paint(s) {
    const el = document.querySelector('#mast .save-when'), t = this.when(s), txt = t ? ' · ' + t : '';
    if (el && el.textContent !== txt) el.textContent = txt;
  },
  async save() {
    if (this.running) return;
    this.running = true;
    try { await App.save(false, true); } finally { this.running = false; this.arm(); }
  },
  /** App.save's outcome, whoever started it. */
  saved() { this.failedAt = null; this.tries = 0; },
  failed() { if (!this.on()) return; this.failedAt = Date.now(); this.tries++; this.arm(); },  // bug-check: a manual save failing with autosave off counts nothing
  /** The red chip: tried and gave up (until Try again / Save now). */
  gaveUp() { return this.on() && this.failedAt !== null && this.tries > 2; },
  /** The tab hides or closes: save at once (a window with its own button still holds it: its edits aren't in yet). */
  leave() {
    if (!this.on() || App.busy || this.windowOpen() || this.gaveUp()) return;
    if (this.typing()) App.save(false, true);  // a box being typed in: App.save hands its text over first
    else if (Store.pending.size) this.save();
  }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') AUTO.leave(); });
window.addEventListener('pagehide', () => AUTO.leave());

/* ================================================================ UI shell */
const Views = {};
const Act = {};
/* 2.20.0 (R-26, decision 572): Home is its own place, left of the three workspaces. */
const HOME_TABS = [['home', 'Today'], ['hm-students', 'Roster'], ['hm-contacts', 'Contacts'], ['hm-settings', 'General settings'], ['x-notes', 'Scratch pad'], ['x-charts', 'Charts and numbers'], ['x-training', 'Training'], ['x-season', 'Season in review'], ['x-themes', 'Themes']];  // R-164 part 1: Themes; R-165: Extras' screens are Home's inside (like People's), lit as Extras  // 2.48.0 (R-44, 1385); 2.85.0 (R-118 slice 2, 2244): the first tab is Today
/* 2.84.0 (R-118 slice 1, decision 2188): Export split into Tell people and Files; Hours report went to Hours, New hire forms to Hiring › Offers (EXPORT_TO). */
/* 2.85.0 (R-118 slice 2, 2186): the four Overviews are gone; Today has their Needs you, each workspace's first tab its strip (NEEDS). */
const SCHED_TABS = [['schedule', 'Schedule'], ['availability', 'Availability'], ['events', 'Events'], ['people', 'Skills'], ['tell', 'Tell people'], ['files', 'Files'], ['e-sponsors', 'Sponsors'], ['e-schools', 'Schools'], ['e-standings', 'Standings'], ['e-library', 'Library'], ['e-byevent', 'Media Router'], ['e-hype', 'Hype videos'], ['trips', 'Field trips'], ['game', 'Game day'], ['setup', 'Crews settings']];  // 2.88.0 (R-118 slice 5, 2289): People is Skills
/* 2.91.0 (R-118 slice 8, 2326): Events is its own button (EVT_TABS: Events and Sponsors, 2328) and Hours is a Crews tab (2331). Like Settings and
 * People (2.88.0), the screens keep their inside names and their workspace (Events' are the Crews workspace's, Hours' the hours one's), so
 * Independent's games, Hours' year and every link, bookmark and Back step are unchanged; UI.face says which button is lit. */
const EVT_TABS = [['events', 'Events']];  // R-158 part 1 (3068, 3070): Sponsors, Schools and Library moved to the Library place (LIB_TABS)
/* R-158 part 1 (decision 3070): the Events button's top row is its four views (EVT_VIEWS), drawn as tabs that set App.ui.evView on the one
 * Events screen; Independent › Games keeps its own view switch in the page. */
const EVT_VIEWS = [['grid', 'Grid'], ['list', 'List'], ['cal', 'Calendar'], ['att', 'Attendance']];  // 2.110.0 (R-125 part 1, 2694): Schools. 2.112.0 (R-125 part 3, 2706): Library
/* 2.103.0 (R-121 part 2, decisions 2581, 2582): Board (was Events › Board) and Field trips (was Crews › Files › Field trips) are places of
 * their own in the side menu. Like Events, their screens stay in the Crews workspace (the month, every rule that reads App.ui.mode), and
 * UI.face says which is lit. Old links, the weekly email, To-do rows, Back and bookmarks land on them (MOVED.settle). */
/* R-158 part 1 (decisions 3068, 3069): one Library place, Media · Board · Schools · Sponsors; the screens keep their inside names
 * (e-library, board, e-schools, e-sponsors), so every old link, To-do row, bookmark and Back step lands on its tab unchanged. */
const LIB_TABS = [['e-library', 'Media'], ['e-schools', 'Schools'], ['e-standings', 'Standings']];  // Q-150: By event is the Media Organizer's  // Q-073 part 5: By event  // Q-039 (D): Engine is Settings › General › Event feed's place now  // Q-049: Hype videos (a Library tab since Q-024) is its own place
const TRIPS_TABS = [['trips', 'Field trips']];
/* Q-049 (his words, Dec 2): Hype videos is a place of its own, right after the Library; the screen keeps its inside name (e-hype), so every old
 * link, To-do row, Needs you button, bookmark and Back step lands on it unchanged. The videos themselves still land in their sport's set. */
const HYPE_TABS = [['e-hype', 'Hype videos']];
const SPON_TABS = [['e-sponsors', 'Sponsors']];
/* Q-074 (his Dec 3 approval): Playback Systems is a place of its own, right before the Library (the mockup's bar); its setup stays in
 * Settings › General › Playback Systems (the gear goes there). */
/* Q-150 (his Dec 11 design): the place is the Media Organizer, one tab: By event's screen (e-byevent) with Sort by venue · sport · playback;
 * Playback Systems (e-pbs) is its Sort by playback, and an old link to e-pbs lands there (UI.render, UI.goTo, the address bar). */
const PBS_TABS = [['e-byevent', 'Media Router']];
/** The places of their own beside Crews: face → [their tabs, the App.ui key of the tab used last, the first tab]. */
/* R-165 part 1 (decision 2908): Extras, a place of its own after People: Scratch pad (Charts and numbers, Training and Themes join it later). */
const EXTRA_TABS = [['x-notes', 'Scratch pad'], ['x-charts', 'Charts and numbers'], ['x-training', 'Training'], ['x-season', 'Season in review'], ['x-themes', 'Themes']];  // R-165 part 2 (2920)
/** Game day: tonight's event on one phone page (view-game.js), a place of its own right after Today. */
const GAME_TABS = [['game', 'Game day']];
const OWN_FACES = { game: [GAME_TABS, '', 'game'], evt: [EVT_TABS, 'lastEvt', 'events'], lib: [LIB_TABS, 'lastLib', 'e-library'], hype: [HYPE_TABS, '', 'e-hype'], spon: [SPON_TABS, '', 'e-sponsors'], pbs: [PBS_TABS, '', 'e-byevent'], trip: [TRIPS_TABS, '', 'trips'], extra: [EXTRA_TABS, 'lastExtra', 'x-notes'] };
/* 2.16.0 (decision 495): the Independent workspace, for games juniors and seniors film on their own. */
const IND_TABS = [['i-games', 'Games'], ['i-signups', 'Sign-ups'], ['i-equipment', 'Equipment'], ['i-students', 'Filmers'], ['i-setup', 'Independent settings']];  // 2.88.0 (2289): Students is Filmers
/* The Events screens' own state, kept apart per workspace (the Scheduler's crew events, Independent's games). */
const SCOPE_KEYS = ['evView', 'eventKey', 'evTab','eventScope', 'calView', 'calMonth', 'calWeek', 'gScope', 'gType', 'gProblems', 'gCover', 'listCover', 'calCover'];
const IND_UI = { evView: 'ind', eventScope: 'upcoming', gCover: 'all', listCover: '', calCover: '' };
/* 2.27.0 (R-21, your Change on 775): Hours, Skyward's clocked hours for crew shifts and independent games together. */
const HOURS_TABS = [['k-checks', 'Checks'], ['k-weeks', 'Weeks'], ['k-events', 'Events'], ['k-report', 'Report'], ['k-import', 'Import'], ['k-setup', 'Hours settings']];  // 2.84.0: Report was Crews › Hours › Report  // 2.48.0 (1393): Settings › Hours
/* 2.51.0 (R-71, 1465): Inventory, your gear, after Hours; only you use it. */
const INV_TABS = [['v-items', 'Items'], ['v-repairs', 'Repairs'], ['v-setup', 'Inventory settings']];
const HIRE_TABS = [['h-applicants', 'Applicants'], ['h-interviews', 'Interviews'], ['h-references', 'References'], ['h-offers', 'Offers'], ['h-season', 'Season'], ['h-setup', 'Hiring settings']];  // 2.85.0 (2236): Season was Overview's plan
/* 2.88.0 (R-118 slice 5, 2283, 2287): one Settings behind the gear, a tab per workspace (each was that workspace's Setup), and a People
 * workspace (Roster, Contacts: were Home › Students and Contacts). The screens keep their inside names and their workspace (UI.modeOf),
 * so every rule that reads App.ui.mode (Independent's events, Hiring's year, the month) is unchanged: UI.face(tab) says which button is
 * lit and which tab row is drawn (UI.shownTabs). Old links, bookmarks and Back land unchanged (2292). */
const SET_TABS = [['hm-settings', 'General'], ['setup', 'Crews'], ['i-setup', 'Independent'], ['h-setup', 'Hiring'], ['k-setup', 'Hours'], ['v-setup', 'Inventory']];
const PEOPLE_TABS = [['hm-students', 'Roster'], ['hm-contacts', 'Contacts']];
/** The Settings tab of each workspace: the gear opens it from there (2284). */
const SET_OF = { sched: 'setup', game: 'setup', evt: 'setup', trip: 'setup', lib: 'setup', spon: 'setup', hype: 'hm-settings', pbs: 'hm-settings', ind: 'i-setup', hire: 'h-setup', hours: 'k-setup', inv: 'v-setup', home: 'hm-settings' };
/** 2.97.0 (R-122, decisions 2468–2473): each screen names its Settings section, as 'settings tab:section'; the gear opens it and outlines
 * it. A screen not listed (Roster, Contacts) keeps the rule above; Hours and Inventory have one page (SET_OF). Files, Events and an
 * event's page pick by the view or tab on screen (GEAR.to). The ui test checks every entry names a section that exists. */
const GEAR_TO = {
  home: 'hm-settings:homeov', schedule: 'setup:autofill', availability: 'setup:reminder', people: 'setup:skills', tell: 'setup:messages',
  trips: 'setup:trips', 'files:boxcast': 'setup:boxcast', events: 'setup:types', 'e-sponsors': 'setup:ros', 'e-schools': 'hm-settings:places', 'e-library': 'setup:ros', 'e-byevent': 'hm-settings:playback', 'e-pbs': 'hm-settings:playback', 'e-hype': 'hm-settings:places',
  'evp:summary': 'setup:types', 'evp:crew': 'setup:crew', 'evp:files': 'setup:ros', 'evp:board': 'hm-settings:playback', 'evp:prep': 'setup:tasks',
  'i-games': 'i-setup:sports', 'i-signups': 'i-setup:sheet', 'i-equipment': 'i-setup:equip', 'i-students': 'i-setup:clear',
  'h-applicants': 'h-setup:scorecard', 'h-interviews': 'h-setup:times', 'h-references': 'h-setup:forms', 'h-offers': 'h-setup:offers', 'h-season': 'h-setup:season'
};
const GEAR = {
  /** Each Settings tab's section key in App.ui and its section list's button action. */
  KEY: { setup: ['setupView', 'setupView'], 'hm-settings': ['hmSet', 'hmSet'], 'i-setup': ['iSetup', 'iSetup'], 'h-setup': ['hSetup', 'hSetupView'] },
  /** The GEAR_TO key for the screen on now: an event's page by its lit tab, Files and Events by their view. */
  key() {
    const u = App.ui, t = u.tab;
    if (t === 'events' && u.evView === 'list' && u.eventKey) { const b = typeof $ === 'function' ? $('[data-evp] .evp-tabs button.on') : null; return 'evp:' + (b ? b.dataset.v : 'summary'); }
    if (t === 'files' && Views.files && Views.files.view() === 'boxcast') return 'files:boxcast';
    return t;
  },
  /** { tab, ui, to } for UI.goTo, or null when this screen has no section of its own. */
  to(key) {
    const s = GEAR_TO[key || GEAR.key()]; if (!s) return null;
    const [tab, sec] = s.split(':'), k = GEAR.KEY[tab]; if (!k) return null;
    if (tab === 'i-setup' && typeof UI !== 'undefined' && UI.indOn && !UI.indOn()) return null;
    return { tab, ui: { [k[0]]: sec }, to: '.sub-nav [data-act="' + k[1] + '"][data-v="' + cssv(sec) + '"]', focus: true, stay: true };
  }
};
const HOURS_IN = t => /^k-/.test(t || '') && t !== 'k-setup';
/* ================================================================ 2.48.0 (R-44): where things live */
/* Every Setup lists its sections under the same six headings, in this order (1391). groups = [[heading, [[key, label], …]], …]. */
const SETUP_HEADS = ['Events', 'People', 'Forms', 'Messages', 'To-do', 'Checks and automation'];
const SETUPNAV = {
  flat(groups) { return groups.reduce((a, g) => a.concat(g[1]), []); },
  /** The section list: a heading over each group (an empty one is skipped), then the sections. badge(k) adds a tag or count. */
  html(groups, cur, act, badge) {
    return '<div class="sub-nav">' + groups.filter(g => g[1].length).map(([h, list]) => '<div class="sub-grp">' + esc(h) + '</div>' + list.map(([k, l]) =>
      '<button class="' + (cur === k ? 'on' : '') + '" data-act="' + esc(act) + '" data-v="' + esc(k) + '">' + l + (badge ? badge(k) || '' : '') + '</button>').join('')).join('') + '</div>';
  },
  /** 1412: the foot of a Setup list listed what moved to Home. 2.88.0 (R-118 slice 5, 2290): gone; Settings' own tab row and Find a
   * setting reach every place it linked to. Kept as a no-op so each Setup's list still calls it. */
  moved() { return ''; },
  /** 2.95.1 (R-118 step 6 release 4b, decision 2411): a long Settings section starts with one line, what it is for and what you
   * usually change there (the 5-second test: these sections have no filled button by design, so the line says where to start). */
  lead(tab, key) {
    const t0 = SET_LEAD[tab + ':' + key], t = typeof t0 === 'function' ? t0() : t0;  // 2.95.2 (2434): a lead may name the next thing from the data
    return t ? '<p class="set-lead" data-set-lead="' + esc(tab + ':' + key) + '"><b>' + t[0] + '</b> ' + t[1] + '</p>' : '';
  },
  /** 2.95.2 (R-118 step 6 release 4c, decision 2434): the rarely changed part of a long Settings section folds under one labelled group,
   * so what you change first is the first thing on screen. Open or shut stays while you're here (App.tmp.setMore); open says whether it
   * starts open (something inside needs you). Find a setting still reaches a box inside (UI.flash opens the fold). */
  more(id, label, html, open) {
    const m = App.tmp.setMore || {}, on = Object.prototype.hasOwnProperty.call(m, id) ? m[id] : !!open;
    return '<details class="set-more" data-set-more="' + esc(id) + '"' + (on ? ' open' : '') + '><summary>' + label + '</summary><div class="set-more-b">' + html + '</div></details>';
  },
  /** Shown while the active school year is 2026-2027, the year 2.48.0 arrived in: Start 2027-2028 ends it (1412). */
  movedShown() { const y = String(App.boot && App.boot.activeYear || App.viewYear || ''); return !y || y <= '2026-2027'; }
};
/* 2.95.2 (2434): a fold's open or shut is remembered for this visit (SETUPNAV.more). */
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.setMore) App.tmp.setMore = Object.assign({}, App.tmp.setMore, { [d.dataset.setMore]: d.open }); }, true);
/* 2.95.1 (2411): each long Settings section's lead: [what it is for, where to start]. Keyed 'settings tab:section'. */
const SET_LEAD = {
  // row 25 part 3 (3964): what is set for the year and the first thing not set, from the data
  'hm-settings:guide': () => { const g = C.setupGuide(App.M), f = g.first;
    return [g.set + ' of ' + plural(g.of, 'thing') + ' ' + (g.set === 1 ? 'is' : 'are') + ' set for ' + esc(g.year) + '.', (f ? 'Start with ' + esc(f.label) + ': ' + esc(f.word.charAt(0).toLowerCase() + f.word.slice(1)) + '. Walk me through goes to each one not set.' : 'Nothing is left to set.') + ' Each row opens the place it is set.']; },  // part 4 (3964)
  'hm-settings:weekly': ['One email to you each week: this week’s shifts and what needs you.', 'To start it, tick Send me the weekly email under When and where; Preview shows this week’s.'],
  // 2.95.2 (R-118 step 6 release 4c, 2434): a lead names the ONE thing to do first, from the data where it can (a function), not "usually"
  'hm-settings:drive': () => { const S = App.M.settings, name = esc(String(S['Program Name'] || 'PiRaiders')), yr = esc(App.viewYear);
    return ['Where the app keeps its files in Drive, and the Google Forms it builds.', !String(S['PiRaiders Folder ID'] || '') ? 'Start with Put everything in one folder…: the app’s files are loose in My Drive.' :
      !C.mediaFolderId(S, App.viewYear) ? 'Start with Make ' + name + ' › ' + yr + ' › Media, under Media: your TriCaster media’s place.' : 'Your folder and media folder are set; a form that isn’t built shows Build under its heading.']; },
  'setup:tasks': () => { const f = C.prefOptions(App.M.settings).todoFold; return ['The prep tasks every new event of a type starts with.', 'Days before sets when a task is due; Show on Today from sets how early it appears in Today › Needs you (Usual: ' + (f ? plural(f, 'day') + ' before' : 'all month') + ').']; },  // 2.99.0 (R-130 part 2, 5-second test)
  'setup:types': ['How each kind of event is timed and staffed.', 'Usually you add a type or change its Work before and Work after; How the columns work explains the rest.'],
  'setup:skills': ['When students’ levels rise in each position.', 'Start with the hours in Intermediate at and Advanced at; when positions open and shadowing fold below. One student’s level is set on the Skills board.'],
  'setup:messages': ['The words each message to students starts from.', 'Open one below to change its words; a message you already sent keeps its own.'],
  'setup:ros': ['What happens at every home football game, by school.', 'A game with no run of show of its own follows its school’s; press Edit rows… to change it once for every game.'],
  'setup:autofill': ['How Auto-fill picks students for shifts.', 'Start with Daily hours cap and Monthly hours target, just below; the options and sliders fold under them (the same as Tune Auto-fill).'],
  'h-setup:season': ['The dates the hiring season runs on.', 'Each year, check Applications open and close; every hiring step’s date counts from them.'],
  'h-setup:scorecard': ['What you rate on each application and interview, 0 to 5.', 'Start with each criterion’s Weight; what 1 and 5 mean and its questions fold under it. Scores already given stay.'],
  'h-setup:offers': ['How long an offer stays open, and the links new hires get.', 'Start with Each year: the pay schedule links and when HR forms are due. The PCF boxes NewHires.ahk types fold at the end.'],
  'h-setup:rooms': ['Where interviews happen.', 'Type each school’s rooms; tick when each school’s students may use a shared room.'],
  'h-setup:todo': () => { const n = HR.nextStep();
    return ['Every hiring step and when it’s due.', n ? 'Start with the one marked Next: ' + esc(n.task) + (n.due ? ', ' + esc(C.fmtDate(n.due)) : '') + '. Change its date under This year, or tick Hide.' : 'Every step is done or hidden; change a date under This year.']; },
  'i-setup:equip': () => ['The equipment form filmers fill in when they take or return a kit, and its kits.', String(App.M.settings['Equipment Form URL: ' + App.M.year] || '') ? 'Start with the kit list: rename a kit, or Set up its items… for one with nothing in Inventory.' : 'Start with Make the equipment form; the kits are listed under it.'],
  'i-setup:sday': ['Games during the school day and the note filmers get about them.', 'Start with the note, just below; to change one game, press Open Games › Grid.'],
  'i-setup:clear': ['Who may film games on their own.', 'Pick the lowest grade and what clears a student; tick each student’s steps on Independent › Filmers.'],
  'i-setup:pickup': ['The weekly email to the AV teachers about gear pickups.', 'To start it, tick Email the AV teachers each week under When and what; Preview shows what they get.'],
  'i-setup:remind': ['An email to each filmer a few days before the game they signed up for.', 'To start it, tick Email each filmer before their game under When and what; Preview shows what they get.']
};
/* Old places and where they live now (1411). key 'tab:sub-view'. A place that still exists lists itself first (its box may have moved). */
const MOVED = {
  UI_KEYS: ['setupView', 'iSetup', 'hSetup', 'hmSet', 'ctFor'],
  KEY: { setup: 'setupView', 'i-setup': 'iSetup', 'h-setup': 'hSetup' },
  MAP: {
    'setup:students': [['hm-students']], 'setup:contacts': [['hm-contacts', { ctFor: 'crew' }]],
    'setup:year': [['hm-settings', { hmSet: 'year' }]], 'setup:todo': [['hm-settings', { hmSet: 'todo' }]], 'setup:history': [['hm-settings', { hmSet: 'history' }]],
    'setup:updates': [['hm-settings', { hmSet: 'updates' }]], 'setup:backup': [['hm-settings', { hmSet: 'backup' }]],
    'setup:weekly': [['hm-settings', { hmSet: 'weekly' }], ['setup', { setupView: 'reminder' }]],
    'setup:prefs': [['hm-settings', { hmSet: 'program' }], ['hm-settings', { hmSet: 'computer' }], ['hm-settings', { hmSet: 'homeov' }], ['setup', { setupView: 'messages' }], ['setup', { setupView: 'autofill' }], ['setup', { setupView: 'boxcast' }], ['k-setup']],
    'setup:trips': [['setup', { setupView: 'trips' }], ['hm-settings', { hmSet: 'places' }], ['hm-settings', { hmSet: 'year' }]],
    'setup:forms': [['setup', { setupView: 'forms' }], ['hm-settings', { hmSet: 'drive' }]],
    'i-setup:coaches': [['hm-contacts', { ctFor: 'ind' }]], 'i-setup:forms': [['i-setup', { iSetup: 'forms' }], ['hm-settings', { hmSet: 'drive' }]],
    'h-setup:contacts': [['hm-contacts', { ctFor: 'hire' }]], 'h-setup:forms': [['h-setup', { hSetup: 'forms' }], ['hm-settings', { hmSet: 'drive' }]],
    'setup:sponsors': [['e-sponsors', {}]]  // 2.91.0 (R-118 slice 8, 2328): Events › Sponsors is Events › Sponsors
  },
  /** 2.84.0 (R-118 slice 1): Crews › Export's screens and where they live now: [tab, ui, where to land]. Old links, bookmarks (#export),
   * Back and the Messages tab's Reuse all go through here. */
  EXPORT_TO: { parentsquare: ['tell', { tellStep: 'post' }], students: ['tell', { tellStep: 'email' }], notice: ['tell', { tellStep: 'changes' }], messages: ['tell', { tellStep: '' }, '[data-sent]'],
    trips: ['trips', {}], boxcast: ['files', { filesView: 'boxcast' }], calendar: ['files', { filesView: 'calendar' }], hours: ['k-report', {}], newhires: ['h-offers', { oView: 'newhires' }] },
  /** 2.85.0 (R-118 slice 2, 2186, 2236): the four Overviews and where they land: Today's rows for that workspace, or Hiring › Season.
   * A Show me into an Overview (an outlined card, a panel) lands on that workspace's rows on Today, or on Season's own boxes. */
  OVERVIEW_TO: { 's-overview': ['home', '[data-need-ws="crew"]||[data-needs-list]'], 'i-overview': ['home', '[data-need-ws="ind"]||[data-needs-list]'], 'v-overview': ['home', '[data-need-ws="inv"]||[data-needs-list]'], 'h-overview': ['h-season', ''] },
  overviewTo(tab, to) {
    const m = MOVED.OVERVIEW_TO[tab]; if (!m) return null;
    const keep = tab === 'h-overview' && to && /h-check|data-fid="h-|data-fid="ht-|data-panel="(todo|target|funnel|forms|flyer|season|predict)"|h-predict/.test(to);
    return { tab: m[0], to: keep ? to : tab === 'h-overview' ? (to ? '[data-need-ws="hire"]||[data-needs-list]' : '') : m[1], home: tab === 'h-overview' && to && !keep };
  },
  /** An old Export place (view: its old sub-view) → { tab, ui, to }. */
  exportTo(view) { const m = MOVED.EXPORT_TO[view] || MOVED.EXPORT_TO.parentsquare; return { tab: m[0], ui: Object.assign({}, m[1]), to: m[2] || '' }; },
  /** The new places for an old one, or null when nothing moved. */
  places(tab, ui) {
    const k = MOVED.KEY[tab], v = k && ui ? ui[k] : '', m = v ? MOVED.MAP[tab + ':' + v] : null;
    return m ? m.map(([t, u]) => ({ tab: t, ui: Object.assign({}, u) })) : null;
  },
  /** UI.render: the screen you're on may be an old place (a helper set tab and sub-view, Back): open its new one. The old sub-view is
   * then forgotten (bug-check: otherwise the Setup tab sent you to Home every time). */
  settle() {
    const u = App.ui;
    if (u.tab === 'export') { const x = MOVED.exportTo(u.exportView); UI.setMode(UI.modeOf(x.tab)); u.tab = x.tab; Object.assign(u, x.ui); return; }  // 2.84.0: a step of Back from before, a helper
    if (MOVED.OVERVIEW_TO[u.tab]) { const x = MOVED.overviewTo(u.tab); UI.setMode(UI.modeOf(x.tab)); u.tab = x.tab; return; }  // 2.85.0: an Overview from before (Back, a helper)
    // 2.103.0 (R-121 part 2, 2581, 2582): Files › Field trips and Events › Board from before (a step of Back, a bookmark, a helper) open
    // Field trips and Board; the old view is forgotten either way, so the Files and Events tabs never send you there again.
    // Q-039 (D): Settings › General › Event feed became Library › Engine; Q-077: both land on Settings › General › Playback Systems
    if ((u.tab === 'hm-settings' && u.hmSet === 'feed') || u.tab === 'e-engine') { UI.setMode(UI.modeOf('hm-settings')); u.tab = 'hm-settings'; u.hmSet = 'playback'; return; }
    if (u.filesView === 'trips') { if (u.tab === 'files') u.tab = 'trips'; u.filesView = 'boxcast'; }
    if (u.evView === 'board' && u.mode !== 'ind') { if (u.tab === 'events') u.tab = 'board'; u.evView = 'grid'; }
    if (u.schedUi && u.schedUi.evView === 'board') u.schedUi.evView = 'grid';
    if (u.tab === 'board') { const x = PBS.fromBoard(u); UI.setMode(UI.modeOf(x.tab)); u.tab = x.tab; Object.assign(u, x.ui); return; }  // Q-172: Library › Board (Back, a remembered tab, a helper) is in the Media Router
    const k = MOVED.KEY[u.tab]; if (!k) return;
    const view = Views[u.tab], has = view && (view.sections || []).some(x => x[0] === u[k]);
    if (has) return;
    const m = MOVED.MAP[u.tab + ':' + u[k]]; if (!m) return;
    const from = u.tab, t = m[0][0], x = m[0][1]; UI.setMode(UI.modeOf(t)); u.tab = t; MOVED.clean(from); Object.assign(u, x || {});
  },
  /** A remembered sub-view that no longer exists (Setup › Students from before 2.48.0): its Setup opens on its first section. */
  clean(only) {
    Object.keys(MOVED.KEY).forEach(tab => {
      const k = MOVED.KEY[tab], view = Views[tab]; if ((only && only !== tab) || !view || !App.ui[k]) return;
      if (!(view.sections || []).some(x => x[0] === App.ui[k])) App.ui[k] = view.sections[0][0];
    });
  }
};
/* Landing after time away (1406–1410): a workspace button opens where you left off when you're back within the minutes (Home › Settings ›
 * This computer, 10 by default) and did no real work elsewhere; otherwise its Overview, with Back to where you were. Links never use it. */
const LAND = {
  OVERVIEW: { sched: 'schedule', hire: 'h-applicants', ind: 'i-games', hours: 'k-checks', inv: 'v-items', home: 'home' },  // 2.85.0 (2241): the first tab, with its Needs you strip
  CHOICES: [['0', '0 (always the first tab)'], ['5', '5 minutes'], ['10', '10 minutes'], ['30', '30 minutes'], ['never', 'Never (always where I left off)']],
  ms() { return Date.now(); },
  key(m) { return m; },
  minutes() { const v = String(App.ui.landMin === undefined ? '10' : App.ui.landMin); return v === 'never' ? -1 : ['0', '5', '10', '30'].indexOf(v) >= 0 ? +v : 10; },
  left(m) { m = LAND.key(m); if (m) App.ui.wsLeft = Object.assign({}, App.ui.wsLeft, { [m]: LAND.ms() }); },
  work(m) { m = LAND.key(m || App.ui.mode); if (!m) return; App.ui.workAt = Object.assign({}, App.ui.workAt, { [m]: LAND.ms() }); App.persistUI(); },
  /** The tab a workspace button opens. last = where you were in it. */
  pick(m, last) {
    const ov = LAND.OVERVIEW[m], min = LAND.minutes(), left = (App.ui.wsLeft || {})[m], work = App.ui.workAt || {};
    App.tmp.backTo = null;
    if (!ov || !last || last === ov || min < 0) return last || ov;
    const away = left && LAND.ms() >= left ? LAND.ms() - left : Infinity,  // bug-check: a time in the future (a clock change) counts as long ago
      busy = !!left && Object.keys(work).some(w => LAND.key(w) !== m && work[w] > left);
    if (min > 0 && away < min * 60000 && !busy) return last;
    App.tmp.backTo = { on: ov, tab: last, month: App.ui.month };
    return ov;
  },
  /** The link at the top of the Overview you landed on (1408). */
  bar() {
    const b = App.tmp.backTo; if (!b || b.on !== App.ui.tab) return '';
    const name = (UI.allTabs().find(x => x[0] === b.tab) || [0, 'where you were'])[1], m = (NAV_TAB_KEYS[b.tab] || []).indexOf('month') >= 0 && b.month ? ' · ' + C.fmtMonth(b.month) : '';
    return '<div class="back-to" data-back-to><button class="linkish" data-act="backTo">← Back to ' + esc(name + m) + '</button></div>';
  }
};
/** R-162 (row 9s, docs/roadmap/scopes/R-162.md): Settings' way back. Every redraw outside Settings notes that screen (Nav.snap(): tab,
 * workspace, month, event, event tab, views) and its scroll; the redraw that enters Settings, however it was reached, keeps it as the
 * screen he left until he leaves Settings ("← Back to …" and Esc put it back). The side menu's Settings opens the last Settings tab and
 * section, and its scroll on this computer (App.ui.setScroll); the gear keeps opening this screen's section (R-122). */
const SETBACK = {
  last: null, from: null, inSet: false, timer: null, MAX: 48,
  /** UI.render calls it with the face being drawn: before drawing (entering Settings keeps the screen he left) and after (a screen
   * outside Settings is noted as its view left it: a view may settle its month or event while it draws). */
  note(face, drawn) {
    if (face === 'set') { if (!this.inSet) { this.from = this.last; this.inSet = true; } return; }
    if (!drawn) return;
    this.inSet = false; this.from = null;
    this.last = { s: Nav.snap(), y: Math.round(window.scrollY || 0) };
  },
  /** The section on screen in a Settings tab ('' for a tab with one page). */
  sec() { const b = typeof $ === 'function' ? $('#main .sub-nav button.on') : null; return b && b.dataset.v || ''; },
  scrolled() {
    if (!App.M || !App.ui) return;
    if (UI.face() === 'set') {
      App.ui.setScroll = { tab: App.ui.tab, sec: this.sec(), y: Math.round(window.scrollY || 0) };
      clearTimeout(this.timer); this.timer = setTimeout(() => App.persistUI(), 300);
    } else if (this.last && !this.inSet) this.last.y = Math.round(window.scrollY || 0);
  },
  /** The screen's name as he sees it: its tab's name; an event's page "Events › date name"; cut with … when long. */
  name() {
    const b = this.from; if (!b) return 'Today';
    const s = b.s, ev = s.tab === 'events' && s.evView === 'list' && s.eventKey && s.year === App.viewYear && App.M.eventByKey ? App.M.eventByKey[s.eventKey] : null;
    const n = ev ? 'Events › ' + [ev.date ? C.fmtDate(ev.date) : '', ev.name].filter(Boolean).join(' ') : (UI.allTabs().find(x => x[0] === s.tab) || [0, 'Today'])[1];
    return n.length > this.MAX ? n.slice(0, this.MAX - 1).replace(/\s+$/, '') + '…' : n;
  },
  bar() { return '<div class="back-to set-back" data-set-back><button class="linkish" data-act="setBack" title="Back to the screen you left (Esc)">← Back to ' + esc(this.name()) + '</button></div>'; },
  /** Put the screen he left back (the keys Nav.restore puts back, and its scroll). Settings he changed stay saved. Another school year
   * (he switched year inside Settings): the same tab and views in the year now open, without its event, shift or person (decision). */
  go() {
    const b = this.from;
    if (!b) return Act.mode({ dataset: { v: 'home' } });
    const s = b.s, same = !s.year || s.year === App.viewYear, months = App.M.months || [];
    UI.closePop(); UI.flashing = null;
    const monthChanged = same && s.month !== undefined && s.month !== App.ui.month && months.indexOf(s.month) >= 0;
    if (s.mode) UI.setMode(s.mode);
    Object.keys(s).forEach(k => {
      if (k === 'year' || k === 'mode') return;
      if (k === 'month' && months.indexOf(s.month) < 0) return;
      if (!same && /Key$/.test(k)) return;
      App.ui[k] = s[k];
    });
    if (monthChanged) App.rebuild();
    App.persistUI(); UI.render(); window.scrollTo(0, same ? b.y : 0);
  },
  /** The side menu's Settings: the last tab and section (General the first time; a gone section is the tab's first, by each view's own
   * rule), and the scroll when it is the same tab and section. */
  openLast() {
    const t0 = App.ui.lastSet, t = SET_TABS.some(x => x[0] === t0) && (t0 !== 'i-setup' || UI.indOn()) ? t0 : 'hm-settings', r = App.ui.setScroll;
    Act.tab({ dataset: { tab: t } });
    if (r && r.tab === t && r.sec === this.sec() && r.y > 0) window.scrollTo(0, r.y);
  }
};
window.addEventListener('scroll', () => SETBACK.scrolled(), { passive: true });

const UI = {
  /* Two workspaces (2.5): the Scheduler and Hiring, each with its own tabs. */
  get tabs() { return App.ui.mode === 'hire' ? HIRE_TABS : App.ui.mode === 'ind' ? IND_TABS : App.ui.mode === 'home' ? HOME_TABS : App.ui.mode === 'hours' ? HOURS_TABS : App.ui.mode === 'inv' ? INV_TABS : SCHED_TABS; },
  allTabs() { return HOME_TABS.concat(SCHED_TABS, HIRE_TABS, IND_TABS, HOURS_TABS, INV_TABS); },
  /** 2.88.0 (R-118 slice 5): which button a screen lights: 'set' (Settings, the gear), 'ppl' (People), else its workspace. */
  face(tab) { tab = tab || App.ui.tab; return SET_TABS.some(x => x[0] === tab) ? 'set' : PEOPLE_TABS.some(x => x[0] === tab) ? 'ppl' : EVT_TABS.some(x => x[0] === tab) ? 'evt' : EXTRA_TABS.some(x => x[0] === tab) ? 'extra' : LIB_TABS.some(x => x[0] === tab) ? 'lib' : tab === 'e-hype' ? 'hype' : tab === 'e-sponsors' ? 'spon' : tab === 'e-byevent' || tab === 'e-pbs' ? 'pbs' : tab === 'trips' ? 'trip' : tab === 'game' ? 'game' : UI.modeOf(tab); },  // 2.103.0 (R-121 part 2): Board and Field trips  // 2.91.0: Events, and Hours inside Crews
  /** The tab row drawn: Settings' groups, People's two, or the workspace's own tabs without them. */
  shownTabs() {
    const f = UI.face(), out = x => !SET_TABS.some(s => s[0] === x[0]) && !PEOPLE_TABS.some(s => s[0] === x[0]) && !Object.keys(OWN_FACES).some(o => OWN_FACES[o][0].some(s => s[0] === x[0]));
    if (f === 'evt') return EVT_VIEWS.map(([k, l]) => ['ev:' + k, l]);  // R-158 part 1 (3070): Events' views are its tabs
    if (OWN_FACES[f]) return OWN_FACES[f][0];  // 2.91.0 (2326): Events; 2.103.0: Board, Field trips; R-158: the Library
    if (f === 'hours') return [[UI.hoursTab(), 'Hours']];
    return f === 'set' ? SET_TABS.filter(x => x[0] !== 'i-setup' || UI.indOn() || App.ui.tab === 'i-setup') : f === 'ppl' ? PEOPLE_TABS : this.tabs.filter(out);
  },
  hoursTab() { return HOURS_IN(App.ui.tab) ? App.ui.tab : HOURS_IN(App.ui.lastHours) && App.ui.lastHours !== 'k-import' ? App.ui.lastHours : 'k-checks'; },
  modeOf(tab) { return HIRE_TABS.some(x => x[0] === tab) ? 'hire' : IND_TABS.some(x => x[0] === tab) ? 'ind' : HOME_TABS.some(x => x[0] === tab) ? 'home' : HOURS_TABS.some(x => x[0] === tab) ? 'hours' : INV_TABS.some(x => x[0] === tab) ? 'inv' : 'sched'; },
  /** Switch workspace. Going into or out of Independent swaps the Events screens' state (SCOPE_KEYS), so each workspace
   * keeps its own view, selected event and filters. Every change of App.ui.mode goes through here. */
  setMode(m) {
    const was = App.ui.mode; if (m === was) return;
    if (was && typeof LAND !== 'undefined' && !LAND.quiet && LAND.key(was) !== LAND.key(m)) LAND.left(was);
    if ((was === 'ind') !== (m === 'ind')) {
      const park = {}; SCOPE_KEYS.forEach(k => { park[k] = App.ui[k]; });
      const load = (m === 'ind' ? App.ui.indUi : App.ui.schedUi) || (m === 'ind' ? IND_UI : {});
      SCOPE_KEYS.forEach(k => { App.ui[k] = load[k] !== undefined ? load[k] : m === 'ind' && IND_UI[k] !== undefined ? IND_UI[k] : DEFAULT_UI[k]; });
      if (m === 'ind') App.ui.schedUi = park; else App.ui.indUi = park;
    }
    App.ui.mode = m;
  },
  /** The events this workspace shows: Independent's games, or the Scheduler's crew events (decision 497). */
  inScope(e) { return App.ui.mode === 'ind' ? !!e.independent : !e.independent; },
  /** The Independent button is always there: with no sport set up yet, its Setup is where you add one. */
  indOn() { return true; },
  applyTheme() {
    const t = App.ui.theme; if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    // R-164 part 1 (3691–3693): the theme (Standard or ON AIR) is its own choice beside Light or dark, kept on this computer only
    if (App.ui.look === 'onair') document.documentElement.setAttribute('data-look', 'onair'); else document.documentElement.removeAttribute('data-look');
  },
  KEEP_IN: '#main, #mast, #tabs',
  /** 2.32.0 (R-38): the box you are typing in (a search or any box that redraws as you type, data-input) is never replaced
   * by a redraw: the new page goes in around it, so a phone keyboard keeps every letter and its word suggestions.
   * Walks the old and new trees only along the path to that box; anywhere else the new copy simply replaces the old.
   * Returns false when the new page has no such box (the caller then draws the page whole). */
  keepTyping(oldParent, newParent, keep, sel) {
    const oldKids = Array.from(oldParent.childNodes), newKids = Array.from(newParent.childNodes);
    const i = oldKids.findIndex(n => n === keep || (n.nodeType === 1 && n.contains(keep)));
    const j = newKids.findIndex(n => n.nodeType === 1 && (n.matches(sel) || n.querySelector(sel)));
    if (i < 0 || j < 0) return false;
    const o = oldKids[i], nw = newKids[j];
    if (o !== keep && (o.nodeType !== 1 || o.tagName !== nw.tagName)) return false;
    if (o !== keep) {  // the same element on the way down: take the new attributes, then go one level deeper
      Array.from(o.attributes).forEach(a => { if (!nw.hasAttribute(a.name)) o.removeAttribute(a.name); });
      Array.from(nw.attributes).forEach(a => { if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); });
      if (!this.keepTyping(o, nw, keep, sel)) return false;
    }
    oldKids.forEach((n, k) => { if (k !== i) oldParent.removeChild(n); });
    newKids.slice(0, j).forEach(n => oldParent.insertBefore(n, o));
    newKids.slice(j + 1).forEach(n => oldParent.appendChild(n));
    return true;
  },
  /** The box being typed in that a redraw must keep (a text box with data-input and data-fid inside #main), or null. */
  typingIn() {
    const a = document.activeElement;
    if (!a || !a.dataset || !a.dataset.input || !a.dataset.fid || !/^(INPUT|TEXTAREA)$/.test(a.tagName) || /^(checkbox|radio|button|date|time|number)$/i.test(a.type || '')) return null;
    return a.closest && a.closest('#main') ? a : null;
  },
  KEEP_CTRLS: '#main input, #main select, #main textarea, #main button, #main a[href], #main [tabindex], #mast button, #mast select, #tabs button, #tabs select',  // links and rows too (2.19.1)
  render(force) {
    if (!App.M) return;
    if (UI._redrawing) { setTimeout(() => UI.render(true), 0); return; }  // 2.90.0: asked for from inside a redraw (a blur handler): right after it
    if (App.ui.tab === 'e-pbs') { App.ui.tab = 'e-byevent'; App.ui.byevSort = 'playback'; App.persistUI(); }  // Q-150: Playback Systems (a tab button, Back, a remembered tab) is the Media Organizer's Sort by playback
    // 2.49.1 (bug-check): a link that changed the month (the weekly email, a To-do line) without a rebuild left Schedule on last month's shift.
    // Verification: also when no shift was picked (the month before had none) and this month has some; rebuild then picks one, so it runs once.
    { const mo = App.ui.month, s0 = App.ui.shiftKey && App.M.shiftByKey[App.ui.shiftKey]; if (mo && App.M.months.indexOf(mo) >= 0 && (s0 ? s0.month !== mo : App.M.shifts.some(s => s.month === mo))) App.rebuild(); }
    // A blur-time edit must not replace the button the pointer is pressing (the click would be lost).
    if (UI.pointerDown && !force) { UI.deferred = true; return; }
    // B-07: a calendar's View settings pop-out doesn't follow you to another page's calendar (it stayed open there until the next click)
    { const pg = App.ui.mode + '|' + App.ui.tab; if (UI._page !== pg) { if (UI._page) App.tmp.hcMore = false; UI._page = pg; } }
    const scroll = {};
    $$('[data-keep]').forEach(el => { scroll[el.dataset.keep] = [el.scrollLeft, el.scrollTop]; });
    const active = document.activeElement, fid = active && active.dataset ? active.dataset.fid : '', selStart = active && active.selectionStart;
    // R-171: the whole highlight (both ends and its direction), not just where it starts: a redraw while a box was highlighted left Backspace deleting one letter
    let selEnd = selStart, selDir = 'none'; try { if (active && active.selectionEnd !== undefined && active.selectionEnd !== null) { selEnd = active.selectionEnd; selDir = active.selectionDirection || 'none'; } } catch (e) { /* not text */ }
    const putSel = el => { try { el.setSelectionRange(selStart, Math.max(selStart, Math.min(selEnd, el.value.length)), selDir); } catch (e) { /* not text */ } };
    // A field without data-fid is found again by what it is (tag, type and data-* attributes), so keyboard users keep their place.
    const sig = el => el && el !== document.body && el.closest && el.closest(UI.KEEP_IN) ? el.tagName + '|' + (el.type || '') + '|' + Object.keys(el.dataset).filter(k => k !== 'pending').sort().map(k => k + '=' + el.dataset[k]).join('&') + '|' + (el.getAttribute('aria-label') || '') : '';
    // 2.19.1 (QA): Tab out of a box that saves: the browser's next box is replaced by this redraw, so go to the one the Tab was aiming at.
    const tabbing = UI.tabbing && (UI.tabbing.from === active || !active || active === document.body) && performance.now() - UI.tabbing.at < 400 ? UI.tabbing : null; UI.tabbing = null;
    const asig = fid ? '' : sig(active);
    const recent = !fid && !asig && UI.goingTo && Date.now() - UI.leftAt < 300 ? UI.goingTo : null;
    const going = recent ? { fid: (recent.dataset && recent.dataset.fid) || '', sig: sig(recent) } : null; UI.goingTo = null;
    // Unsaved text in an open form (data-draft) survives a re-render, e.g. Ctrl+S while editing a contact.
    const drafts = {}; $$('#main [data-draft]').forEach(el => { drafts[el.id] = el.value; });
    // 2.47.0 (R-67): text typed or pasted into a box that saves when you leave it (data-change), not saved yet, survives a redraw that
    // lands before you leave it (another box's save, a reply from the server). Before, the redraw put the saved value back and the paste was gone.
    const unsent = active && /^(INPUT|TEXTAREA)$/.test(active.tagName) && active.dataset && active.dataset.change && !/^(checkbox|radio|button|date|time|file|range|hidden)$/i.test(active.type || '')
      && active.closest && active.closest('#main') && !active.classList.contains('cell-box') && active.value !== active.defaultValue && UI.changeTurn !== active && active._handled !== active.value ? { value: active.value, was: active.defaultValue, chg: active.dataset.change, ev: active.dataset.event || '', key: active.dataset.key || '' } : null;
    // Bug-check: Chrome sends a focused box's change when the redraw removes it, which saved mid-redraw and then drew the older page over it.
    // The old box stops listening first; its new copy gets the text back (below) and saves once when you leave it.
    if (unsent) { delete active.dataset.pending; active.removeAttribute('data-change'); }
    const cellWas = CELL.was(active);  // R-136: a cell open in a table you edit in place opens again in the new copy (CELL.again, below)
    if (cellWas && !cellWas.back) active.removeAttribute('data-change');  // the old box stops listening (Chrome sends its change as the redraw removes it)
    if (App.ui.mode !== 'ind' && App.ui.evView === 'ind') App.ui.evView = 'list';  // a 2.14/2.15 Events › Independent left in the browser
    MOVED.settle();  // 2.48.0 (R-44, 1411): a place that moved (a helper that set tab and sub-view, Back, a remembered tab) opens its new place
    document.documentElement.classList.toggle('mode-hire', App.ui.mode === 'hire'); document.documentElement.classList.toggle('mode-ind', App.ui.mode === 'ind'); document.documentElement.classList.toggle('mode-home', App.ui.mode === 'home'); document.documentElement.classList.toggle('mode-hours', App.ui.mode === 'hours'); document.documentElement.classList.toggle('mode-inv', App.ui.mode === 'inv');
    if (!this.tabs.some(x => x[0] === App.ui.tab)) {  // 2.16.0: a tab of another workspace switches to it (a helper that set only the tab)
      if (UI.allTabs().some(x => x[0] === App.ui.tab)) { const t = App.ui.tab; UI.setMode(UI.modeOf(t)); App.ui.tab = t; } else App.ui.tab = this.tabs[0][0];
    }
    // 2.20.0: each workspace remembers its tab, even across a reload (the app itself opens on Home).
    // 2.88.0 (R-118 slice 5): a Settings or People screen is remembered as Settings' or People's own, never as its workspace's last tab.
    const face = UI.face();
    if (face === 'set') App.ui.lastSet = App.ui.tab; else if (face === 'ppl') App.ui.lastPeople = App.ui.tab; else if (face === 'evt') App.ui.lastEvt = App.ui.tab;  // 2.91.0 (2326)
    else if (face === 'lib') App.ui.lastLib = App.ui.tab;  // R-158 part 1 (3068): the Library opens on the tab used last this visit
    else if (face === 'trip' || face === 'hype' || face === 'spon' || face === 'pbs' || face === 'game') { /* 2.103.0: a place of its own, never Crews' last tab (Q-049: Hype videos too) */ }
    else if (App.ui.mode === 'sched') App.ui.lastSched = App.ui.tab; else if (App.ui.mode === 'hire') App.ui.lastHire = App.ui.tab; else if (App.ui.mode === 'ind') App.ui.lastInd = App.ui.tab; else if (App.ui.mode === 'hours') App.ui.lastHours = App.ui.tab; else if (App.ui.mode === 'inv') App.ui.lastInv = App.ui.tab; else if (App.ui.mode === 'home') App.ui.lastHome = App.ui.tab;
    document.documentElement.classList.toggle('face-set', face === 'set'); document.documentElement.classList.toggle('face-ppl', face === 'ppl'); document.documentElement.classList.toggle('face-evt', face === 'evt'); document.documentElement.classList.toggle('face-game', face === 'game');
    if (App.tmp.backTo && App.tmp.backTo.on !== App.ui.tab) App.tmp.backTo = null;  // 2.48.0 (1408): Back to where you were goes once you leave the Overview
    this.renderMast();
    // 2.48.0 (R-44, 1385): Home has tabs too (Home · Students · Contacts · Settings).
    // 2.49.0 (his Nov 2 ask) put the month picker in the tab row; 2.104.0 (R-121 part 3) moved it to the per-month screens' title rows.
    $('#tabs').innerHTML = '<div class="tabs-row"><div class="tabs-in" role="tablist"' + (face === 'set' ? ' aria-label="Settings"' : face === 'evt' ? ' aria-label="Events views"' : face === 'lib' ? ' aria-label="Library"' : face === 'hype' ? ' aria-label="Hype videos"' : face === 'spon' ? ' aria-label="Sponsors"' : face === 'pbs' ? ' aria-label="Media Router"' : '') + '>' + this.shownTabs().map(([k, l]) => {
      if (/^ev:/.test(k)) { const ev = k.slice(3), on = App.ui.tab === 'events' && (App.ui.evView || 'grid') === ev; return '<button class="tab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + on + '" data-act="evView" data-v="' + esc(ev) + '" data-tab="' + esc(k) + '">' + l + '</button>'; }  // R-158 part 1 (3070)
      const bv = HOURS_IN(k) ? Views['k-checks'] : Views[k], n = bv && bv.badge ? bv.badge() : 0;
      return '<button class="tab' + (App.ui.tab === k ? ' on' : '') + '" role="tab" aria-selected="' + (App.ui.tab === k) + '" data-act="tab" data-tab="' + esc(k) + '">' + l + (n ? '<span class="badge">' + n + '</span>' : '') + '</button>';
    }).join('') + '</div></div>';  // 2.104.0 (R-121 part 3): no month here any more (UI.monthCtl sits on the per-month screens' title rows)
    // 2.24.0 (R-29): Arrange and a hidden section shown for one visit end when you leave the screen (decision 704).
    if (App.tmp.arrange && (App.tmp.arrange.tab !== App.ui.tab || App.readOnly())) App.tmp.arrange = null;  // a closed school year ends it too (697)
    if (App.tmp.layPeek && App.tmp.layPeek.tab !== App.ui.tab) App.tmp.layPeek = null;
    if (App.tmp.indFewer && (App.tmp.indFewer.tab !== App.ui.tab || (App.ui.evView || 'ind') !== 'ind')) App.tmp.indFewer = null;
    if (App.tmp.stuOrder && App.tmp.stuOrder.tab !== App.ui.tab) App.tmp.stuOrder = null;  // 2.119.0 (R-135): the Roster's held order ends when you leave it
    UI.chainLeft();  // 2.94.0 bug-check: a job chain's one-time view ends when you leave its screen
    const v = Views[App.ui.tab] || Views.home;
    SETBACK.note(face);  // R-162: where Settings' Back goes
    const html = LAND.bar() + (face === 'set' ? SETBACK.bar() : '') + NEEDS.place(v.render(), App.ui.tab), typingBox = UI.typingIn();  // 2.85.0 (2234): a workspace's first tab gets its Needs you strip
    let kept = false;
    if (typingBox) {  // 2.32.0 (R-38): keep the box being typed in, unless something set its text (a pick clears Find a setting)
      const tpl = document.createElement('template'); tpl.innerHTML = html;
      const sel = '[data-fid="' + H.css(typingBox.dataset.fid) + '"]', twin = tpl.content.querySelector(sel);
      const own = UI.inputTurn === typingBox, recent = UI.lastInput && UI.lastInput.el === typingBox && performance.now() - UI.lastInput.at < 1500;
      if (twin && (own || (recent && twin.value !== '') || twin.value === typingBox.value)) { try { kept = UI.keepTyping($('#main'), tpl.content, typingBox, sel); } catch (e) { kept = false; } }
    }
    // 2.90.0: replacing the screen blurs a focused box; a blur handler that redraws then (a time box's hold) would pull the page out from under
    // this one ("no longer a child"). It is told it's a redraw (UI._redrawing), and any redraw it asks for runs right after.
    if (!kept) { UI._redrawing = true; try { $('#main').innerHTML = html; } finally { UI._redrawing = false; } }
    if (v.after) v.after();
    if (typeof BOARD !== 'undefined' && BOARD.sizes && document.querySelector('[data-bd-size-f],[data-bd-size-b]')) BOARD.sizes();  // R-94 part 1: any screen showing a board check with a size not read yet
    if (typeof HYPE !== 'undefined') HYPE.maybe();  // Q-022: the Hype Videos folder, once when the app opens and again on the Media Router's Sort by playback
    SETBACK.note(face, true);  // R-162
    PINHEAD.run();  // 2.54.0: a redrawn table's header starts where the page is
    FIND.apply();  // 2.59.0 (R-81): every Find box filters the rows just drawn
    if (typeof TUNE !== 'undefined') TUNE.place();  // 2.45.0 (R-62): the Tune Auto-fill panel sits outside #main
    if (typeof SetFind !== 'undefined' && /(^|-)setup$|^hm-settings$/.test(App.ui.tab)) SetFind.warmSoon();  // 2.32.0 (R-38): Find a setting's list is ready before you type
    // A control that also opens details on double-click stays enabled; its single click is refused below (the toast says why).
    // 2.105.1 (B-04): a box whose Enter adds something (Hiring › Setup › Scorecard's new criterion, Hiring steps' own step) is off too, so nothing is typed that can't be saved
    if (App.readOnly()) $$('#main [data-act], #main [data-change], #main [data-enter]').forEach(x => { if (EDIT_ACTS.has(x.dataset.act || x.dataset.change || x.dataset.enter) && !x.dataset.dbl) { x.disabled = true; x.setAttribute('aria-disabled', 'true'); } });
    UI.whyTabs($('#main'));  // 2.94.0 (2350): a greyed-out button's reason is a Tab stop
    UI.oneFilled($('#main'));  // 2.95.0 (2352): one filled button per screen
    // Double-click hints in the hover text (2.9.0).
    $$('#main [data-dbl-tip]').forEach(x => { const t = x.getAttribute('title'); x.setAttribute('title', (t ? t + '\n' : '') + 'Double-click: ' + x.dataset.dblTip); });
    $$('#main [data-dbl]').forEach(x => {
      if (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(x.tagName) && !x.hasAttribute('tabindex')) x.setAttribute('tabindex', '0');  // Shift+Enter reaches rows too
      // 2.9.1: anything you can double-click underlines its name on hover (the name, not the whole row).
      const n = DBL_NAMES.map(s => x.querySelector(s)).filter(Boolean)[0];
      if (n) n.classList.add('dbl-n'); else x.classList.add(x.tagName === 'TR' ? 'dbl-none' : 'dbl-self');  // a row whose name is a box (People › Roster): nothing to underline
    });
    $$('#main [data-media-name]:not([tabindex])').forEach(x => x.setAttribute('tabindex', '0'));  // Q-155: Shift+Enter reaches a media name
    // A box you were sent to stays outlined for its 3 seconds, even if the page redraws.
    if (UI.flashing && UI.flashing.sel && performance.now() - UI.flashing.at < 3000) { try { const fx = $(UI.flashing.sel); if (fx) { fx.classList.add('jump'); if (performance.now() - UI.flashing.at > 2300) fx.classList.add('jump-out'); } } catch (e) { UI.flashing = null; } }  // a redraw keeps it lit, without fading in again
    const on = $('#tabs .tab.on'); if (on && on.scrollIntoView) { const box = on.parentNode; if (on.offsetLeft < box.scrollLeft || on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = on.offsetLeft - 16; }
    $$('[data-keep]').forEach(el => { const s = scroll[el.dataset.keep]; if (s) { el.scrollLeft = s[0]; el.scrollTop = s[1]; } });
    Object.keys(drafts).forEach(id => { const el = document.getElementById(id); if (el && el.dataset.draft !== undefined) el.value = drafts[id]; });
    const refocus = el => { if (!el || (kept && el === typingBox)) return; el.focus(); if (el === document.activeElement && selStart !== undefined && selStart !== null && el.setSelectionRange && el.dataset.fid === fid) putSel(el); };
    const findTo = t => t.fid ? $('[data-fid="' + H.css(t.fid) + '"]') : t.sig ? $$(UI.KEEP_CTRLS).filter(x => sig(x) === t.sig)[0] : null;
    if (tabbing && (tabbing.to.fid || tabbing.to.sig)) { const nx = findTo(tabbing.to); if (nx) { nx.focus(); setTimeout(() => { if (document.activeElement !== nx && nx.isConnected) nx.focus(); }, 0); } else if (fid) refocus($('[data-fid="' + H.css(fid) + '"]')); }
    else if (fid) refocus($('[data-fid="' + H.css(fid) + '"]'));
    else if (asig && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(UI.KEEP_IN))) refocus($$(UI.KEEP_CTRLS).filter(x => sig(x) === asig)[0]);  // 2.19.1 (QA): the tabs and the masthead keep focus too
    if (cellWas && !App.readOnly()) CELL.again(cellWas);
    if (unsent) {  // 2.47.0 (R-67): the new copy of the box gets what you typed back (when its saved value didn't change underneath); leaving it saves it
      const nb = document.activeElement;
      if (nb && nb !== active && nb.isConnected && /^(INPUT|TEXTAREA)$/.test(nb.tagName) && nb.dataset.change === unsent.chg && nb.defaultValue === unsent.was && nb.value === unsent.was && (nb.dataset.event || '') === unsent.ev && (nb.dataset.key || '') === unsent.key) {  // 2.49.1 (bug-check): only the same record's box
        nb.value = unsent.value; nb.dataset.pending = '1';
        if (selStart !== undefined && selStart !== null && nb.setSelectionRange) putSel(nb);  // R-171: the highlight too
      } else if (Act[unsent.chg] && !(App.readOnly() && EDIT_ACTS.has(unsent.chg))) {  // no copy to give it back to: save it, as leaving the box would have
        active.setAttribute('data-change', unsent.chg); setTimeout(() => Act[unsent.chg](active, null), 0);
      }
    }
    // Tab or click out of a field that saves: the change event fires while focus is between fields, so the field the
    // browser was moving to is replaced by this render. Focus its new copy once the browser has finished moving.
    if (going && (going.fid || going.sig)) setTimeout(() => {
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.isConnected) return;  // the browser managed
      const el = going.fid ? $('[data-fid="' + H.css(going.fid) + '"]') : $$(UI.KEEP_CTRLS).filter(x => sig(x) === going.sig)[0];
      if (el) el.focus();
    }, 0);
    // Back and Forward (2.9.1): each new screen is a step in the browser's history; the address bar follows the tab.
    Nav.afterRender();
    document.documentElement.style.setProperty('--mast-h', ($('#mast').offsetHeight || 60) + 'px');
    document.documentElement.style.setProperty('--tabs-h', ($('#tabs').offsetHeight || 0) + 'px');  // 2.24.0: the Arrange bar sits under the tabs (2.49.0: Home has tabs since 2.48.0)
    UI.moreCue($('#main'));  // R-45 part 1a (3732): after the kept scroll positions are back
    if (typeof HELP !== 'undefined') HELP.after();  // row 25 part 1: ? Help on the title row; an open Help panel follows the screen
  },
  /** 2.49.0 (QA): the sticky offsets follow a resize or a phone turned sideways, not only a redraw. */
  stickyH() { const m = $('#mast'), t = $('#tabs'); if (!m || !t) return; document.documentElement.style.setProperty('--mast-h', (m.offsetHeight || 60) + 'px'); document.documentElement.style.setProperty('--tabs-h', (t.offsetHeight || 0) + 'px'); },
  /** 2.104.0 (R-121 part 3, decisions 2583–2585): the month is no longer in the tab row. ‹ month › sits on the title row of the screens
   * that are one month (Schedule, Availability, Tell people, Files: the shared App.ui.month); Today goes by today's date (UI.nowMonth).
   * Same ids as before (#monthPick, data-act="month"). o.scope: a ui key the arrows and the box also set to 'month' (UI.rangeSeg). */
  monthCtl(o) {
    o = o || {}; const months = App.M.months, month = App.ui.month, i = months.indexOf(month), sc = o.scope ? ' data-scope="' + esc(o.scope) + '"' : '';
    return '<div class="month-step' + (o.on ? ' on' : '') + '" role="group" aria-label="Month">' +
      '<button class="icon-btn sm" data-act="month" data-dir="-1"' + sc + ' aria-label="Previous month"' + (i <= 0 ? ' disabled' : '') + '>' + icon('left') + '</button>' +
      (o.act ? '<button class="month-step-btn" data-act="' + esc(o.act) + '" data-v="month" aria-pressed="' + !!o.on + '"><span class="mo-l">' + esc(C.fmtMonth(month)) + '</span><span class="mo-s" aria-hidden="true">' + esc(C.fmtMonth(month).replace(/^(\w{3})\w*/, '$1')) + '</span></button>' :  // a phone shows "Oct 2026"  // in a range: the month is a choice, its arrows step it
      '<label class="sr" for="monthPick">Month</label><select id="monthPick" class="month-step-sel" data-change="month" data-fid="monthPick"' + sc + '>' +
        months.map(m => opt(m, C.fmtMonth(m), month)).join('') + '</select>') +
      '<button class="icon-btn sm" data-act="month" data-dir="1"' + sc + ' aria-label="Next month"' + (i >= months.length - 1 ? ' disabled' : '') + '>' + icon('right') + '</button></div>';
  },
  /** 2.104.0 (R-121 part 3, 2585): one choice of ranges in one box, e.g. Upcoming · ‹ month › · Whole year (Events › Grid and List,
   * Independent › Games, Field trips), ‹ month › · Whole year (Attendance), Files' ranges. key: the ui key that holds the choice; act: its
   * handler (gets data-v); items: [v, label, title] or 'MONTH' (the shared month as a choice, its arrows step it and pick it). */
  rangeSeg(key, act, cur, items, label) {
    const b = (v, l, t) => '<button class="range-b' + (cur === v ? ' on' : '') + '" data-act="' + esc(act) + '" data-v="' + esc(v) + '" aria-pressed="' + (cur === v) + '"' + (t ? ' title="' + esc(t) + '"' : '') + '>' + esc(l) + '</button>';
    return '<div class="range-seg" role="group" aria-label="' + esc(label || 'Which events') + '">' + items.map(x => x === 'MONTH' ? this.monthCtl({ scope: key, on: cur === 'month', act }) : b(x[0], x[1], x[2])).join('') + '</div>';
  },
  /** 2.104.0 (R-121 part 3, 2584): the month Today, its Needs you list and the To-do go by: today's (or the school year's nearest). */
  nowMonth() { return App.defaultMonth(); },
  renderMast() {
    const M = App.M, n = Store.pending.size;
    // R-132 (3347, 3349): with autosave on, "All saved · 10:42" and, after the tries, a red "Couldn't save · Try again" (a button: it saves now)
    const auto = AUTO.on(), gaveUp = AUTO.gaveUp() && n;
    const state = App.busy ? ['busy', 'Saving…'] : gaveUp ? ['err', 'Couldn’t save · Try again'] : App.saveError && !(auto && n) ? ['err', 'Not saved'] : n ? ['dirty', plural(n, 'unsaved change')] :
      ['', auto ? (App.lastSaved ? 'All saved · ' + C.fmtTime(App.lastSaved) : 'All saved') : App.lastSaved ? 'Saved ' + C.fmtTime(App.lastSaved) : 'All changes saved'];
    const when = AUTO.when(), whenH = auto && state[0] === 'dirty' ? '<span class="save-when" aria-hidden="true">' + (when ? ' · ' + esc(when) : '') + '</span>' : '';
    const hire = App.ui.mode === 'hire', ind = App.ui.mode === 'ind', home = App.ui.mode === 'home', hrs = App.ui.mode === 'hours', inv = App.ui.mode === 'inv', sch = !(hire || ind || home || hrs || inv);
    // 2.85.0 (R-118 slice 2, 2242): one count everywhere: each button shows its workspace's Needs you rows; Home the total (NEEDS.count).
    const face = UI.face(), lit = k => face === k;
    // 2.95.3 (R-119 #2, decision 2449): the count stays on the workspace you're in, quieter (grey), so the buttons never move when clicked
    const nb = (ws, on, also) => { const n = NEEDS.count(ws) + (also ? NEEDS.count(also) : 0); return n ? '<span class="badge' + (on ? ' quiet' : '') + '" aria-label="' + esc(plural(n, 'thing') + ' need you') + '">' + n + '</span>' : ''; };
    // 2.102.0 (R-121 part 1, decisions 2575–2580, 2586, 2587): the workspaces moved into the side menu (SIDE); the bar is ☰ with the
    // workspace you're in (a red dot when another one has something waiting), the name, the school year, the save zone and the gear.
    const ready = Views['hm-settings'] && Views['hm-settings'].badge && Views['hm-settings'].badge();
    const counts = { home: NEEDS.count(''), sched: NEEDS.count('crew'), hours: NEEDS.count('hours'), trip: NEEDS.tripCount(), ind: UI.indOn() ? NEEDS.count('ind') : 0, hire: NEEDS.count('hire'), inv: NEEDS.count('inv'), set: ready ? 1 : 0 };
    if (face === 'trip') counts.sched = Math.max(0, counts.sched - counts.trip);  // 2.103.0 bug-check: Crews' Field trip forms row is the screen you're on, not "elsewhere"
    const elsewhere = Object.keys(counts).some(k => k !== 'home' && k !== face && counts[k] > 0);
    SIDE.draw(face, nb, !!ready);
    ONAIR.watch();  // R-164 part 2: the sign's minute check, ON AIR only (stops in Standard)
    const hadChipFocus = !!(document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('save-list'));
    $('#mast').innerHTML = '<div class="mast-in">' +
      '<button class="menu-btn" data-act="menu" aria-controls="sideMenu" aria-expanded="' + SIDE.open + '" aria-label="' + esc('Menu: ' + SIDE.name(face) + (elsewhere ? ', something is waiting in another workspace' : '')) + '" title="All the workspaces (Alt+M)">' + icon('menu', 'ico-sm') +
        '<span class="menu-face">' + esc(SIDE.name(face)) + '</span>' + (elsewhere ? '<span class="menu-dot" aria-hidden="true"></span>' : '') + '</button>' +
      '<div class="brand">' + (ONAIR.on() ? ONAIR.sign() : '<span class="tally' + (n ? '' : ' idle') + '"></span>') + '<span class="brand-name">' + esc(M.settings['Program Name'] || 'PiRaiders') + '</span></div>' +
      (hire ? '<div class="mast-ctl"><label class="sr" for="yearPick">School year</label><select id="yearPick" class="mast-select" data-change="year" data-fid="yearPick">' +
          App.years.map(y => opt(y.year, y.year + (y.status === 'Closed' ? ' (closed)' : y.status === 'Planning' ? ' (planning)' : ''), App.viewYear)).join('') + '</select>' +
          '<span class="mast-note">Hiring for ' + esc(App.HM ? App.HM.forYear : C.nextYearName(App.viewYear)) + '</span></div>' : '') +
      (hrs ? '<div class="mast-ctl"><label class="sr" for="yearPick">School year</label><select id="yearPick" class="mast-select" data-change="year" data-fid="yearPick">' +
          App.years.map(y => opt(y.year, y.year + (y.status === 'Closed' ? ' (closed)' : y.status === 'Planning' ? ' (planning)' : ''), App.viewYear)).join('') + '</select></div>' : '') +
      (inv ? '<div class="mast-ctl mast-ph" aria-hidden="true"><select class="mast-select" tabindex="-1" disabled>' + opt(App.viewYear, App.viewYear, App.viewYear) + '</select></div>' : '') +  // 2.52.0 (1529): the picker's room, so the tabs don't jump
      (hire || hrs || inv ? '' : '<div class="mast-ctl">' +  // 2.51.0: Inventory isn't by school year
        '<label class="sr" for="yearPick">School year</label><select id="yearPick" class="mast-select" data-change="year" data-fid="yearPick">' +
          App.years.map(y => opt(y.year, y.year + (y.status === 'Closed' ? ' (closed)' : y.status === 'Planning' ? ' (planning)' : ''), App.viewYear)).join('') + '</select>' +
      '</div>') +
      '<div class="save-zone">' +
        // 2.117.0 (R-131): with edits waiting the chip is a button: a rest of the mouse, a click or Enter lists what's waiting (Act.pendingList)
        '<span class="save-state" role="status"' + (state[0] === 'dirty' && !App.readOnly() ? '><button class="save-list" data-act="pendingList" aria-haspopup="true" aria-expanded="' + !!UI.pendingOpen() + '" aria-label="' + esc(state[1] + ': show what’s waiting') + '" title="What’s waiting">' +
          '<span class="save-dot dirty"></span><span class="txt">' + esc(state[1]) + whenH + '</span><span class="save-caret" aria-hidden="true">▾</span></button>' :
          gaveUp && !App.readOnly() ? '><button class="save-list save-retry" data-act="save" aria-label="' + esc('Couldn’t save ' + plural(n, 'change') + '. Try again') + '" title="Try again (Ctrl+S)"><span class="save-dot err"></span><span class="txt">' + esc(state[1]) + '</span></button>' :
          ' title="' + esc(state[1]) + '"><span class="save-dot ' + state[0] + '"></span><span class="txt">' + esc(state[1]) + '</span>') + '</span>' +
        '<button class="icon-btn" data-act="undo" aria-label="Undo" title="Undo (Ctrl+Z)"' + (Store.undo.length ? '' : ' disabled') + '>' + icon('undo') + '</button>' +
        '<button class="icon-btn" data-act="redo" aria-label="Redo" title="Redo (Ctrl+Shift+Z)"' + (Store.redo.length ? '' : ' disabled') + '>' + icon('redo') + '</button>' +
        (auto ? '' : '<button class="btn-mast" data-act="discard"' + (n && !App.busy ? '' : ' disabled') + '>Discard</button>') +  // R-132 (3348): Undo does its job while autosave is on
        '<button class="btn-mast primary" data-act="save" title="' + (auto ? 'Save now, without waiting (Ctrl+S)' : 'Save (Ctrl+S)') + '"' + (n && !App.busy ? '' : ' disabled') + '>' + (auto ? 'Save now' : 'Save to Sheet') + '</button>' +
      '</div>' +
      '<button class="mast-note-btn mast-search-btn" data-act="search" data-fid="mast-search" aria-label="Search everything (Ctrl+K)" title="Search everything: a student, game, school, sponsor, file or setting (Ctrl+K)">' + icon('search', 'ico-sm') + '</button>' +
      // R-114 part 1 (3237, 3249): ⇪ Send beside ✎ Note on every screen: files from this computer or a page's address into Send to PiRaiders
      '<button class="mast-note-btn mast-send-btn" data-act="sendBar" data-fid="mast-send" aria-label="Send to PiRaiders: files or a link" title="Send to PiRaiders: files from this computer, or a link (you can also drop files anywhere)"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('up', 'ico-sm') + '</button>' +  // icon only: the bar keeps one row (2448, 2575)
      // R-165 part 1 (2913): ✎ Note beside the gear on every screen (and the key N): a note on what is on screen
      '<button class="mast-note-btn" data-act="noteNew" data-fid="mast-note" aria-label="Write a note (N)" title="Write a note (N)"' + (App.readOnly() ? ' disabled' : '') + '>' + icon('edit', 'ico-sm') + '<span class="mast-note-l">Note</span></button>' +
      // 2.88.0 (2283) the gear; 2.97.0 (R-122) it opens this screen's settings; 2.102.0 (R-121, 2586) at the bar's right end
      '<button class="mast-gear' + (lit('set') ? ' on' : '') + '" data-act="mode" data-v="set" aria-pressed="' + lit('set') + '" aria-label="Settings" title="Settings: this screen’s settings, with Find a setting">' + icon('gear', 'ico-sm') + (ready ? '<span class="badge' + (lit('set') ? ' quiet' : '') + '" aria-label="An update is ready">1</span>' : '') + '</button>' +
      '</div>';
    // R-131: the list follows the edits; the cursor stays on the chip if it was there (bug-check)
    if (this.pendingOpen()) { const ch = $('#mast .save-list'), pp = $('#pop .pend-pop'); if (ch) { this.pendingPop(ch, !!(pp && pp.dataset.byMouse)); if (hadChipFocus) ch.focus(); } else this.closePop(); }
    let fab = $('#saveFab');
    if (!fab) { fab = document.createElement('button'); fab.id = 'saveFab'; fab.className = 'save-fab'; fab.dataset.act = 'save'; document.body.appendChild(fab); }
    fab.hidden = !n || App.readOnly() || (face === 'game' && auto && !gaveUp);  // Game day saves by itself, and the button would sit on a name
    fab.disabled = !!App.busy;
    fab.innerHTML = '<span class="n">' + n + '</span>' + (App.busy ? 'Saving…' : gaveUp ? 'Try again' : auto ? 'Save now' : 'Save');  // R-132
    fab.setAttribute('aria-label', 'Save ' + plural(n, 'unsaved change'));
    const band = $('#band');
    let html = '';
    // 2.19.0 (R-10, decision 560): after the first visit the band is one line; click it to read it again.
    let seen = false; try { seen = !!localStorage.getItem('piraiders.band.seen'); if (!seen) localStorage.setItem('piraiders.band.seen', '1'); } catch (e) { seen = false; }
    if (App.tmp.bandSeen === undefined) App.tmp.bandSeen = seen;  // this visit: as it was when the page opened
    // 2.20.0 (R-27): Scenarios, a pretend date and a fresh copy of the data for testing one thing (preview only).
    const scs = Api.demo && typeof DemoServer !== 'undefined' && DemoServer.scenarios ? DemoServer.scenarios() : null, scCur = scs ? scs.list.find(x => x.id === scs.current) : null;
    const scPick = scs ? '<label class="demo-sc"><span>Scenario</span><select class="sel sm" data-change="demoScenario" data-fid="demoScenario" aria-label="Preview scenario">' + scs.list.map(x => opt(x.id, x.name, scs.current)).join('') + '</select></label>' : '';
    // 2.55.0 (R-78): Your year, day by day: step a day or a week, or pick the date.
    const yd = scCur && scCur.id === 'year' && DemoServer.yearDay ? DemoServer.yearDay() : '';
    const dayCtl = yd ? '<div class="demo-day" role="group" aria-label="Day of the year"><button class="btn xs" data-act="demoYearDay" data-step="-7" title="A week back" aria-label="A week back">◀◀</button><button class="btn xs" data-act="demoYearDay" data-step="-1" title="A day back" aria-label="A day back">◀</button>' +
      '<input type="date" class="inp sm" data-change="demoYearDay" data-fid="demoYearDay" value="' + esc(yd) + '" min="2026-08-01" max="2027-07-31" aria-label="Pick a day of the school year"><button class="btn xs" data-act="demoYearDay" data-step="1" title="A day on" aria-label="A day on">▶</button><button class="btn xs" data-act="demoYearDay" data-step="7" title="A week on" aria-label="A week on">▶▶</button></div>' : '';
    const scNote = scCur && scCur.id !== 'usual' ? '<span class="demo-sc-note"><b>' + esc(scCur.name) + ':</b> ' + esc(scCur.note) + '</span>' : '';
    // 2.26.0: Data: the demo mix or Your data only (your latest export); works with every scenario.
    const dss = Api.demo && typeof DemoServer !== 'undefined' && DemoServer.datasets ? DemoServer.datasets() : null, dsCur = dss && dss.list.length ? dss.list.find(x => x.id === dss.current) : null;
    const dsPick = dsCur ? '<label class="demo-sc"><span>Data</span><select class="sel sm" data-change="demoData" data-fid="demoData" aria-label="Preview data">' + dss.list.map(x => opt(x.id, x.name + (x.label ? ' (' + C.fmtDate(x.label.slice(0, 10)) + ')' : ''), dss.current)).join('') + '</select></label>' : '';
    const realOnly = dsCur && dsCur.id === 'real';
    if (Api.demo && App.tmp.bandSeen && !App.tmp.bandOpen) html += '<div class="demo-band slim"><div><button class="linkish" data-act="bandOpen" aria-expanded="false">' +
      (String(window.DEMO_DB_VERSION || '').indexOf('sample-') === 0 ? 'Preview with sample data' : realOnly ? 'Preview with your data only' : 'Preview with your real 2026-27 data') + (scCur && scCur.id !== 'usual' ? ' · ' + esc(scCur.name) : '') + ' ▸</button>' + dsPick + scPick + dayCtl + '<button class="btn xs" data-act="resetDemo">Reset demo</button></div></div>';
    else if (Api.demo) html += String(window.DEMO_DB_VERSION || '').indexOf('sample-') === 0 ?
      '<div class="demo-band' + (App.tmp.bandOpen ? ' open' : '') + '"><div><b>Preview with sample data.</b><span>' + esc((App.M && App.M.settings['Demo Note']) || 'Made-up data for testing.') + ' Edits stay in this browser.</span>' + scNote + scPick + dayCtl + '<button class="btn xs" data-act="resetDemo">Reset demo</button></div></div>' :
      (realOnly ? '<div class="demo-band' + (App.tmp.bandOpen ? ' open' : '') + '"><div><b>Preview with your data only.</b><span>' + esc(dsCur.note) + ' Last names are initials; emails, sponsor details and your signature are samples. Edits stay in this browser.</span>' + scNote + dsPick + scPick + dayCtl + '<button class="btn xs" data-act="resetDemo">Reset demo</button></div></div>' :
      '<div class="demo-band' + (App.tmp.bandOpen ? ' open' : '') + '"><div><b>Preview with your real 2026-27 data.</b><span>Crews, attendance, form answers and skills come from your Overview sheet. Hiring, independent games and sign-ups are made up. Last names are initials. Emails, district IDs and sponsor details are made up, and phone numbers are left out. Edits stay in this browser.</span>' + scNote + dsPick + scPick + dayCtl + '<button class="btn xs" data-act="resetDemo">Reset demo</button></div></div>');
    if (App.offeredDraft) {
      const d = App.offeredDraft;
      html += '<div class="draft-band"><div>' + icon('warn') + '<span data-draft-words>' + plural(d.pending.length, 'change') + ' from an earlier visit (' + esc(C.fmtDate(d.at.slice(0, 10)) + ' ' + C.fmtTime(d.at.slice(0, 16))) + ') ' + (d.pending.length === 1 ? 'was' : 'were') + ' never saved to the Sheet' + (d.rev === Store.rev ? '.' : ' (the Sheet changed since).') + '</span>' +
        '<button class="btn xs primary" data-act="draftRestore">Restore them</button><button class="btn xs" data-act="draftDiscard">Discard</button></div></div>';
    }
    if (App.readOnly()) html += '<div class="readonly-band"><div>' + icon('lock') + '<span>' + esc(App.viewYear) + ' is closed and read-only.</span><button class="btn xs" data-act="toActiveYear">Go to ' + esc(App.boot.activeYear) + '</button></div></div>';
    band.innerHTML = html;
  },
  /** 2.94.0 (2349, bug-check): the screen you're on, for the job chains' one-time views (Files' Media checks line, Data check's "left
   * after Fix all"): each lasts while you stay on the screen its Next opened, and ends when you leave it (or pick another event). */
  sig() { const u = App.ui; return [u.tab, u.setupView || '', u.evTab || '', u.eventKey || ''].join('|'); },
  chainHere(key) { App.tmp[key + 'Sig'] = UI.sig(); },
  chainLeft() { ['chain17', 'dcLeft'].forEach(k => { if (App.tmp[k] && App.tmp[k + 'Sig'] && App.tmp[k + 'Sig'] !== UI.sig()) { App.tmp[k] = k === 'dcLeft' ? false : null; App.tmp[k + 'Sig'] = ''; } }); },
  /** 2.94.0 (R-118 step 6, 2350): a greyed-out button can't take the keyboard, so its reason does: Tab lands on the reason beside it (the
   * line its aria-describedby names), or, when the reason is only its hover text, on a small note just after it that shows while it has
   * the cursor. Pressing does nothing; the reason is read out with the button's name. Buttons greyed while the app works (no reason) and
   * a closed school year's controls (the band says why) are left alone. */
  whyTabs(root) {
    if (!root) return;
    root.querySelectorAll('.why-tab').forEach(n => { const b = n.previousElementSibling; if (!b || !b.disabled) n.remove(); });  // its button is back on (bug-check: a window that greys and un-greys a button itself)
    root.querySelectorAll('button[disabled]').forEach(b => {
      if (b.closest('.mast, #toasts') || b.dataset.noWhy !== undefined || (App.readOnly() && b.getAttribute('aria-disabled') === 'true')) return;
      const had = b.nextElementSibling && b.nextElementSibling.classList.contains('why-tab') ? b.nextElementSibling : null; if (had) had.remove();  // drawn again with today's reason
      const id = b.getAttribute('aria-describedby'), tgt = id ? document.getElementById(id) : null;
      const why = ((tgt && tgt.textContent) || b.getAttribute('title') || '').replace(/\s+/g, ' ').trim(); if (!why) return;
      const name = (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim(), say = (name ? name + ' is greyed out: ' : 'Greyed out: ') + why;
      if (tgt && tgt.offsetParent !== null) { if (!tgt.hasAttribute('tabindex')) { tgt.setAttribute('tabindex', '0'); tgt.setAttribute('aria-label', say); tgt.classList.add('why-stop'); } return; }
      const n = document.createElement('span'); n.className = 'why-tab'; n.tabIndex = 0; n.setAttribute('role', 'note'); n.setAttribute('aria-label', say); n.textContent = why;
      n.addEventListener('focus', () => { if (!b.disabled && b.isConnected) b.focus(); });  // it came back on while you weren't looking
      b.after(n);
    });
  },
  /** 2.95.0 (R-118 step 6, decision 2352; DESIGN.md › The page): a screen has exactly one filled button. Views mark their main
   * action .primary; when more than one shows (row buttons on a check list, a setup step beside another), the first in reading order
   * keeps it and the rest are outlined. A greyed-out one never wins while an enabled one shows. Screens with nothing to press have none
   * (DESIGN.md › One filled button: the exceptions). */
  oneFilled(root) {
    if (!root) return;
    // 2.95.1 (2423): a button folded inside a closed <details> isn't shown, though Chromium still gives it a box (its content is only
    // content-visibility: hidden); it kept the fill on Data check after Fix all, so no button on screen was filled
    const folded = b => { const d = b.closest('details:not([open])'); return d && !(b.closest('summary') && b.closest('summary').parentElement === d); };
    const all = [...root.querySelectorAll('.btn.primary')].filter(b => b.getClientRects().length && !b.closest('.save-fab, #overlay, .pop'));
    const shown = all.filter(b => !folded(b)), hid = all.filter(folded);
    if (shown.length + hid.length < 2) return;
    const keep = shown.find(b => !b.disabled) || shown[0] || hid[0];  // a folded one keeps the fill only when nothing shown has one
    all.forEach(b => { if (b !== keep) { b.classList.remove('primary'); b.dataset.filledOff = '1'; } });
  },
  toast(msg, kind, ms, action) {
    const box = $('#toasts'), el = document.createElement('div');
    el.className = 'toast' + (kind === 'err' ? ' err' : '') + (UI.inputKind === 'key' ? ' toast-key' : '');  // R-142 part 2 bug-check: after a key, no rise
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');  // R-142 part 2, part 2: this line had slipped into the comment above, so messages lost role="status"
    const acts = (Array.isArray(action) ? action : action ? [action] : []).filter(Boolean);  // 2.12.0: several buttons
    el.innerHTML = '<span>' + esc(msg) + '</span>' + acts.map(a => '<button type="button">' + esc(a.label) + '</button>').join('');
    acts.forEach((a, i) => {
      if (a.label === 'Undo' && !a.own) {  // R-158 part 4: own = an Undo that isn't a Sheet change (Clean up's trash alone)
        // An Undo button undoes the change it was shown for, never a newer one.
        $$('#toasts .toast[data-undo] button[data-undo]').forEach(b => b.remove());
        el.dataset.undo = '1';
        const mine = a.step || Store.undo[Store.undo.length - 1], save = !!a.save, after = a.after;  // R-141: after = what else Undo puts back once the Sheet is (an import's file, from PiRaiders Imports › Done)  // 2.89.0 bug-check: an import names its own step (an edit made while it saved must not be the one undone)  // 2.89.0 (R-118 slice 6, 2298): an import's Undo saves the Sheet back too
        a = acts[i] = { label: 'Undo', run: () => { if (mine && Store.undo[Store.undo.length - 1] === mine) { Store.undoStep(); if (save) App.save(false, true).then(async () => { if (App.saveError) return; const more = after ? await Promise.resolve().then(after).catch(() => '') : ''; UI.toast('Undid: ' + mine.label + '. The Sheet is back as it was.' + (more ? ' ' + more : '')); }); } else UI.toast('Newer edits came after that one. Use Undo at the top to step back in order.'); } };
        el.querySelectorAll('button')[i].dataset.undo = '1';
      }
      el.querySelectorAll('button')[i].onclick = () => { a.run(); el.remove(); };
    });
    // Backlog B-09 (HI-10): only the newest message keeps a Next (two stacked Nexts, the older one pointing at what you just did). An older
    // message left with no button goes; its other buttons (I didn't send it, Undo) stay.
    if (acts.some(a => /^Next\b/.test(a.label))) $$('#toasts .toast').forEach(t => { const nx = [...t.querySelectorAll('button')].filter(b => /^Next\b/.test(b.textContent)); if (!nx.length) return; nx.forEach(b => b.remove()); if (!t.querySelector('button')) t.remove(); });
    el.dataset.t = String(performance.now()); box.appendChild(el);  // 2.95.0 (2387): two at most; the oldest plain one goes first, so an error or one with Undo or Next stays (bug-check)
    [...box.children].forEach(t => { if (t.classList.contains('toast-out')) t.remove(); });  // R-142 part 2: one already leaving goes at once, so it never counts
    while (box.children.length > 2) { const plain = [...box.children].find(t => t !== el && !t.classList.contains('err') && !t.querySelector('button')); if (plain) plain.remove(); else if (box.children.length > 3) box.firstChild.remove(); else break; }
    setTimeout(() => UI.toastGo(el), ms || (acts.length ? 6000 : 3600));
    return el;  // 2.37.0: a "Saving…" toast can be taken down when the work is done
  },
  /** R-142 part 2: a message whose time is up fades out (--dur-1) and then goes. It leaves the count of two at once (.toast-out), and a
   * button pressed on it still works. A button press or a newer message removes one at once. */
  toastGo(el) {
    if (!el || !el.isConnected || el.classList.contains('toast-out')) return;
    el.classList.add('toast-out'); if (!el.querySelector('button')) el.setAttribute('aria-hidden', 'true');  // bug-check: one with a button (Undo) stays reachable while it leaves
    let done = false; const go = () => { if (!done) { done = true; el.remove(); } };
    el.addEventListener('transitionend', e => { if (e.target === el && e.propertyName === 'opacity') go(); });
    setTimeout(go, 200);  // a little over --dur-1 (120 ms): it goes even when no transition ran (a hidden tab)
  },
  /** R-142 part 2, part 2: how a scroll the app makes moves: it glides after a click and jumps after a key
   * (the view-extras.js chJump rule, DESIGN.md › 9). */
  scrollHow() {
    return UI.inputKind === 'key' ? 'auto' : 'smooth';
  },
  /** R-45 part 1a (decisions 3732, 3787, 3788): a wide table says it has more columns to its right. Every .scroll-x box whose columns run past
   * its right edge gets a quiet "More →" chip at the right edge of the part of the box you can see, near its bottom (a 0-high sticky rail
   * as the box's last child, so nothing moves and no column is hidden; like PINHEAD, the chip follows the PAGE's scroll, since a tall box
   * only scrolls sideways); it fades out when the box is scrolled to the end and back in when scrolled back. Not a button and not a Tab
   * stop (the box already scrolls by keyboard and Shift+wheel): a click on it scrolls the box about one screen right. Kept current after
   * each draw (render, a window), on any scroll and on a resize, by three listeners set once. */
  moreCue(root) {
    if (!UI._moreOn) {
      UI._moreOn = true;
      document.addEventListener('scroll', e => {
        const b = e.target;
        if (b && b.classList && b.classList.contains('scroll-x')) { UI.moreCueOne(b); return; }
        if (UI._moreF) return;  // the page (or a window) scrolled: the chips on show follow, once a frame
        UI._moreF = requestAnimationFrame(() => { UI._moreF = 0; document.querySelectorAll('.more-rail.on').forEach(r => UI.moreCueOne(r.parentNode)); });
      }, { capture: true, passive: true });
      window.addEventListener('resize', () => { clearTimeout(UI._moreT); UI._moreT = setTimeout(() => UI.moreCue(document), 100); }, { passive: true });
      document.addEventListener('click', e => {
        const c = e.target && e.target.closest ? e.target.closest('.more-cue') : null; if (!c) return;
        e.preventDefault(); e.stopPropagation();
        // bug-check: the chip may sit over the edge of a tick box or button; a click there goes to that control, not the scroll
        c.style.pointerEvents = 'none'; const under = document.elementFromPoint(e.clientX, e.clientY); c.style.pointerEvents = '';
        const ctl = under && under.closest ? under.closest('input, select, textarea, button, a[href], label, [data-act], [data-change], [tabindex]') : null;
        if (ctl && !c.contains(ctl)) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(ctl.tagName) && ctl.type !== 'checkbox' && ctl.type !== 'radio') ctl.focus(); else ctl.click(); return; }
        const b = c.closest('.scroll-x'); if (b) b.scrollBy({ left: Math.max(80, b.clientWidth - 80), behavior: UI.scrollHow() });
      }, true);
    }
    if (root) root.querySelectorAll('.scroll-x').forEach(b => UI.moreCueOne(b));
  },
  moreCueOne(b) {
    if (!b || !b.isConnected) return;
    const more = b.clientWidth > 0 && b.scrollWidth - b.clientWidth - b.scrollLeft > 2;
    let rail = b.lastElementChild && b.lastElementChild.classList.contains('more-rail') ? b.lastElementChild : null;
    if (!rail) { if (!more) return; rail = document.createElement('div'); rail.className = 'more-rail'; rail.setAttribute('aria-hidden', 'true'); rail.innerHTML = '<span class="more-cue" title="More columns to the right: click here or use Shift+wheel">More →</span>'; b.appendChild(rail); }
    rail.classList.toggle('on', more);
    if (!more) return;
    // Lift the chip from the box's bottom edge to the bottom of what you can see of it (never above its top row).
    const r = b.getBoundingClientRect(), railY = r.top + b.clientTop + b.clientHeight;
    const seenTop = Math.max(r.top, typeof PINHEAD !== 'undefined' ? PINHEAD.top() : 0), seenBottom = Math.min(railY, window.innerHeight);
    const up = Math.max(0, Math.min(railY - seenBottom, railY - seenTop - 36, b.clientHeight - 36));
    // bug-check: a box lower than the chip and its 8 px (a one-row table) centres it, so it is never cut off at the top
    rail.style.setProperty('--more-up', Math.round(up + Math.min(0, (b.clientHeight - 24) / 2 - 8)) + 'px');
  },
  modal(html, opts) {
    if (typeof SIDE !== 'undefined' && SIDE.open) SIDE.hide(true, false);  // 2.102.0 bug-check: a window never opens over the side menu
    if (!$('#overlay')) this._typed = false;  // 2.83.2: a new window starts with nothing typed; one redrawing itself keeps the mark
    // 2.95.0 (fresh-eyes check, 2387): a new window clears the plain messages about the screen behind it (no button, not an error); one with Undo or Next stays.
    // Only ones older than a second: a message raised as the window opens is about the window ("2 left out").
    if (!$('#overlay')) $$('#toasts .toast:not(.err)').forEach(t => { if (!t.querySelector('button') && performance.now() - (+t.dataset.t || 0) > 1000) t.remove(); });
    if (!$('#overlay')) this._opener = this.focusSig(document.activeElement) || (performance.now() - (this._popClosed || 0) < 1000 ? this.focusSig(this._popAnchor) : null);  // a … menu closed just now: its button
    this._popAnchor = null;  // 2.11.0: where the cursor goes back to when it closes (from a … menu: its button)
    const opening = !$('#overlay');  // R-142 part 2: only a window that opens animates; one redrawing itself is just there
    this.closeModal(true);  // a dialog redrawing itself keeps its state
    const o = document.createElement('div'); o.className = 'overlay' + (opening && UI.inputKind !== 'key' ? ' ov-in' : ''); o.id = 'overlay';  // by a key (N, ?, Enter on a button): no animation
    o.innerHTML = '<div class="modal' + (opts && opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    // 2.9.3: the second half of a fast double-click on the button that opened it doesn't close it again.
    const born = performance.now(); if (opts && opts.sticky) o.dataset.sticky = '1'; if (opts && opts.tag) o.dataset.tag = opts.tag;  // 2.61.1: modalIs
    o.addEventListener('mousedown', e => { if (e.target === o && !(opts && opts.sticky) && performance.now() - born > 500) this.closeModal(); });
    o.addEventListener('input', e => { if (!(e.target.dataset && e.target.dataset.find !== undefined)) UI._typed = true; });  // 2.83.2 (R-118 2b, decision 2185): Esc asks before it throws typing away
    document.body.appendChild(o);
    UI.whyTabs(o);  // 2.94.0 (2350)
    UI.moreCue(o);  // R-45 part 1a (3732)
    const t = o.querySelector('.modal-t'); if (t) { t.id = 'modalTitle'; o.firstChild.setAttribute('aria-labelledby', 'modalTitle'); }
    if (!this._trap) {
      // 2.12.1: the keyboard stays inside an open dialog (Tab wraps; the page behind can't be edited).
      this._trap = true;
      const items = () => $$('#overlay .modal input:not([disabled]):not([type=hidden]), #overlay .modal select:not([disabled]), #overlay .modal textarea:not([disabled]), #overlay .modal button:not([disabled]), #overlay .modal a[href], #overlay .modal [tabindex]:not([tabindex="-1"])').filter(x => x.offsetParent !== null || x === document.activeElement);
      document.addEventListener('keydown', e => {
        if (e.key !== 'Tab' || !$('#overlay')) return;
        const all = items(); if (!all.length) return;
        const a = document.activeElement, i = all.indexOf(a), inside = a && $('#overlay').contains(a);
        if (i < 0 && inside) return;  // a scrolling box or another focusable part of the dialog: the browser moves on
        if (e.shiftKey && i <= 0) { e.preventDefault(); all[all.length - 1].focus(); }
        else if (!e.shiftKey && (i < 0 || i === all.length - 1)) { e.preventDefault(); all[0].focus(); }
      }, true);
      document.addEventListener('focusin', e => {
        const ov = $('#overlay'); if (!ov || ov.contains(e.target) || (e.target.closest && e.target.closest('#toasts, .pop'))) return;
        const all = items(); if (all.length) all[0].focus();
      }, true);
    }
    // B-07: a box or button marked autofocus wins (a confirm's OK, not its Cancel); then the first box; then the footer's first button (the
    // safe one: Cancel, Leave it; a blue button that changes something is never pressed by a stray Enter or a scanner's Enter, bug-check);
    // then any button but the × in the title bar, which only when there is nothing else (Enter on a window that opened on the × closed it).
    // querySelector with a list takes whichever comes first on the page, so each is asked in turn.
    const f = o.querySelector('input[autofocus], textarea[autofocus], select[autofocus]') || o.querySelector('[autofocus]') || o.querySelector('.modal input:not([type=hidden]):not([hidden]):not([disabled]), .modal select:not([disabled])') ||
      o.querySelector('.modal-f button:not([disabled])') || Array.from(o.querySelectorAll('.modal button:not([disabled])')).find(x => !(x.closest('.modal-h') && x.getAttribute('aria-label') === 'Close')) || o.querySelector('.modal button'); if (f) { f.focus(); if (f.hasAttribute('autofocus') && f.select && /^(number|text)$/.test(f.type)) f.select(); }  // 2.12.0: a box marked autofocus wins over the Close button
    return o;
  },
  /** 2.61.1 (bug-check): is the open dialog this one? A slow load that ends after you closed it, or moved to another dialog, leaves that other dialog alone. */
  modalIs(tag) { const o = $('#overlay'); return !!o && o.dataset.tag === tag; },
  closeModal(redraw) {
    const o = $('#overlay');
    if (o) {
      if (!redraw && o.querySelector('[data-compose]')) App.tmp.compose = null; if (!redraw && o.querySelector('[data-review]')) App.tmp.review = null; if (!redraw && o.querySelector('[data-cover]')) App.tmp.cover = null; if (!redraw && o.querySelector('[data-scn-win]')) App.tmp.scn = null; if (!redraw && o.querySelector('[data-libc-win]')) App.tmp.libc = null; o.remove();  // R-158 part 4 bug-check: nor Clean up…  // R-158 part 2 bug-check: a late answer never reopens Clean up names  // 2.28.0 bug-check
      const dist = !redraw && o.querySelector('[data-dist-modal]') && App.tmp.dist; if (dist) { App.tmp.dist = null; Act.districtSeen(dist.plan.sig, dist.at); }  // R-174 (3309): closed any way = looked at
      if (!redraw && this._opener) { const sig = this._opener; this._opener = null; setTimeout(() => this.focusBack(sig), 0); }
      if (!redraw) this._typed = false; if (!redraw && typeof AIWAIT !== 'undefined') setTimeout(() => AIWAIT.chip(), 0);  // 2.66.0 (R-91) verification: Esc or a click outside the window shows the corner chip at once
    }
    if (this._resolve) { const r = this._resolve; this._resolve = null; r(false); }
  },
  /** 2.83.2 (R-118 step 2b, decision 2185): Esc in a window that only closes by its own buttons (a check screen, a composer, an import).
   * Nothing typed: Esc presses the window's own Close or Cancel, so its tidy-up runs. Something typed or ticked: it asks first, in the window. */
  escSticky() {
    const o = $('#overlay'); if (!o) return;
    const ask = o.querySelector('.esc-ask'); if (ask) { ask.remove(); const f = o.querySelector('.modal textarea, .modal input, .modal button'); if (f) f.focus(); return; }  // Esc again: keep working
    const btn = o.querySelector('.modal-f [data-esc-btn]') || o.querySelector('.modal-h [aria-label="Close"]') || Array.from(o.querySelectorAll('.modal-f button')).find(b => /^(Cancel|Close|Done)$/.test(b.textContent.trim()));  // R-168: a window can name its own Esc button
    if (btn && btn.disabled) { UI.toast('It’s still working. Esc closes this window when it’s done.'); return; }
    const go = () => { this._typed = false; if (btn) btn.click(); if ($('#overlay') === o && !(btn && btn.hasAttribute('data-esc-stay'))) this.closeModal(); };  // R-168: data-esc-stay: its button decides (Cancel that stops a job, not the window)
    if (!this._typed) { go(); return; }
    const bar = document.createElement('div'); bar.className = 'esc-ask'; bar.setAttribute('role', 'alertdialog'); bar.setAttribute('aria-label', 'Close and lose what you typed?');
    bar.innerHTML = '<span class="grow">Close and lose what you typed?</span><button class="btn" data-esc="stay">Keep working</button><button class="btn danger" data-esc="go">Close</button>';
    bar.querySelector('[data-esc="stay"]').onclick = () => { bar.remove(); const f = o.querySelector('.modal textarea, .modal input, .modal button'); if (f) f.focus(); };
    bar.querySelector('[data-esc="go"]').onclick = go;
    o.querySelector('.modal').appendChild(bar); bar.querySelector('[data-esc="stay"]').focus();
  },
  /** 2.11.0: remember the control that opened a dialog (it may be redrawn while the dialog is open: then the same button is found again). */
  focusSig(el) {
    if (!el || el === document.body || !el.closest || el.closest('#overlay')) return null;
    const a = ['act', 'change', 'key', 'id', 'k', 'v', 'kind', 'shift', 'student', 'event', 'tab', 'g', 'role', 'i', 'to', 'due', 'go', 'fid'].filter(k => el.dataset && el.dataset[k] !== undefined).map(k => '[data-' + k + '="' + H.css(el.dataset[k]) + '"]').join('');
    return { el, sel: el.id ? '#' + H.css(el.id) : a ? el.tagName.toLowerCase() + a : '' };
  },
  focusBack(sig) {
    if (!sig || $('#overlay')) return;
    const a = document.activeElement; if (a && a !== document.body && a.closest && !a.closest('#overlay')) return;  // something else already has the cursor
    let el = sig.el && sig.el.isConnected ? sig.el : null;
    if (!el && sig.sel) try { const all = $$(sig.sel); el = all.length === 1 ? all[0] : null; } catch (e) { el = null; }  // redrawn: only when it is clearly the same button
    if (el && !el.disabled) try { el.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
  },
  /** B-07: after a change that redraws the control you used away (a row leaving a filtered list, Remove turning into Attach…), put the
   * cursor on the first of these selectors that is on the page, but only when nothing has it (a redraw that kept the control keeps it). */
  focusSoon(...sels) {
    setTimeout(() => {
      const a = document.activeElement; if (a && a !== document.body && a.isConnected) return;
      for (const s of sels) { let el = null; try { el = s && $(s); } catch (e) { el = null; } if (el && !el.disabled) { el.focus(); return; } }
    }, 0);
  },
  /** B-07 (3364): opens on OK; a red one (Discard, Delete) opens on Cancel, so a stray Enter never throws work away. */
  confirm(title, body, okLabel, kind) {
    return new Promise(res => {
      this.modal('<div class="modal-h"><div class="modal-t">' + esc(title) + '</div></div><div class="modal-b"><p class="muted" style="margin:0">' + esc(body) + '</p></div>' +
        '<div class="modal-f"><button class="btn" data-act="modalNo"' + (kind === 'danger' ? ' autofocus' : '') + '>Cancel</button><button class="btn ' + (kind || 'primary') + '" data-act="modalYes"' + (kind === 'danger' ? '' : ' autofocus') + '>' + esc(okLabel || 'OK') + '</button></div>');
      this._resolve = res;
    });
  },
  /** 2.37.0 (R-47): one line of text (Link a Drive file). Resolves with the text, or null on Cancel. */
  prompt(title, body, value, okLabel) {
    return new Promise(res => {
      this.confirm(title, body, okLabel).then(ok => res(ok ? val : null));
      let val = String(value || '');
      const b = $('#overlay .modal-b'); if (!b) return;
      b.insertAdjacentHTML('beforeend', '<input class="inp" id="uiPromptIn" style="margin-top:12px;width:100%" aria-label="' + esc(title) + '">');
      const inp = $('#uiPromptIn'); inp.value = val; inp.addEventListener('input', () => { val = inp.value; });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Act.modalYes(); } });
      setTimeout(() => inp.focus(), 0);
    });
  },
  /** o (2.95.2, decision 2433): { beside: an element the pop must not cover (it opens at that element's left, level with what opened it,
   * when there is room), quiet: true (the screen's Needs you strip and hints fade while it is open, so the pop is the one question) }. */
  pop(anchor, html, o) {
    this.closePop(); this._popAnchor = anchor; o = o || {};
    // R-142 part 2, part 2 (bug-check): the grow class goes on before the size is read: reading it resolves the style, and @starting-style
    // only counts on that first resolution (offsetWidth ignores the scale, so the place is unchanged).
    const grow = UI.inputKind !== 'key';
    const p = document.createElement('div'); p.className = 'pop' + (grow ? ' pop-in' : ''); p.id = 'pop'; p.innerHTML = html; document.body.appendChild(p);
    const r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    const vw = document.documentElement.clientWidth || window.innerWidth;  // R-155 part 2 (5-second test): not under the scroll bar
    let left = Math.min(vw - w - 8, Math.max(8, r.left)), top = r.bottom + 6;
    // B-14: on a phone the floating Save to Sheet button is the bottom edge, so a long list never runs under it (it flips up, or shortens)
    const fab = document.querySelector('.save-fab'), fr = fab && !fab.hidden && fab.getClientRects().length ? fab.getBoundingClientRect() : null;
    const floor = fr && fr.left < left + w && fr.right > left ? Math.min(window.innerHeight, fr.top) - 8 : window.innerHeight - 8;
    if (top + h > floor) {
      if (r.top - h - 6 >= 8 || !fr) top = Math.max(8, r.top - h - 6);
      else if (r.top - 14 > floor - top) { top = 8; p.style.maxHeight = (r.top - 14) + 'px'; }  // more room above: it fits there and scrolls
      else p.style.maxHeight = Math.max(120, floor - top) + 'px';  // more room below: it stops above the Save button and scrolls
    }
    const bx = o.beside && o.beside.getBoundingClientRect && o.beside.getBoundingClientRect();
    if (bx && bx.left - 12 - w >= 8) { left = bx.left - 12 - w; top = Math.max(8, Math.min(r.top - 8, window.innerHeight - h - 8)); p.classList.add('pop-beside'); }
    p.style.left = left + 'px'; p.style.top = top + 'px';
    // R-142 part 2, part 2: opened by a click it grows from its button (the origin at the button: above it when it flipped up, beside it
    // when it opened beside); opened by a key it is just there (no .pop-in).
    if (grow) {
      const ox = Math.max(0, Math.min(w, r.left + r.width / 2 - left)), up = top < r.top;
      p.style.transformOrigin = p.classList.contains('pop-beside') ? '100% ' + Math.max(0, Math.min(h, r.top + r.height / 2 - top)) + 'px' : ox + 'px ' + (up ? '100%' : '0');
    }
    // 2.95.2: a fold opened inside it (Shadow one anyway, Why …) grows it; it moves up so it stays on screen
    p.addEventListener('toggle', () => { const t = parseFloat(p.style.top) || 0, hh = p.offsetHeight; if (t + hh > window.innerHeight - 8) p.style.top = Math.max(8, window.innerHeight - hh - 8) + 'px'; }, true);
    if (o.quiet) document.body.classList.add('pop-quiet');
    const b = p.querySelector('button'); if (b) b.focus();
  },
  /** 2.117.0 (R-131, decisions 2827–2830): the save chip's list of what's waiting, from Core.pendingSummary (one rule). byMouse: it opened
   * on a rest of the mouse, so it closes when the mouse leaves the chip and the list. */
  pendingOpen() { const p = $('#pop'); return !!(p && p.querySelector('.pend-pop')); },
  pendingPop(anchor, byMouse) {
    const groups = C.pendingSummary(Store.pendingList(), Store.work), n = Store.pending.size, MAX = 6;
    if (!n || !anchor) { if (this.pendingOpen()) this.closePop(); return; }
    const more = groups.length - MAX;
    const rows = groups.slice(0, more > 1 ? MAX : MAX + 1).map(g => '<li><span class="pend-l">' + esc(C.pendingLine(g)) + '</span><span class="pend-n">' + g.n + '</span></li>').join('');
    this.pop(anchor, '<div class="pend-pop" data-by-mouse="' + (byMouse ? 1 : '') + '" role="dialog" aria-label="' + esc(plural(n, 'unsaved change')) + '"><div class="pop-h"><b>' + esc(plural(n, 'unsaved change')) + '</b></div>' +
      '<ul class="pend-list">' + rows + '</ul>' + (more > 1 ? '<div class="pend-more">and ' + more + ' more places</div>' : '') +
      '<div class="pop-t">Save to Sheet saves them all (Ctrl+S).</div></div>');
    anchor.setAttribute('aria-expanded', 'true');
  },
  closePop(back) {
    const ex = $('.save-list[aria-expanded="true"]'); if (ex) ex.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('pop-quiet');
    const p = $('#pop'); if (!p) return;
    const sig = back ? this.focusSig(this._popAnchor) : null;  // 2.12.1: Esc or Save puts the cursor back on what opened it
    p.remove(); this._popClosed = performance.now();
    if (sig) setTimeout(() => this.focusBack(sig), 0);
  },
  /** "Show me what to edit" (2.9.0, R-16): open a screen, then scroll to one box or row, outline it in green for
   * 3 seconds and put the cursor in it. spec: { tab, ui: {App.ui keys}, to: CSS selector, focus (default true) }.
   * Returns true when it found the box. */
  goTo(spec) {
    spec = spec || {};
    // 2.48.0 (R-44, 1411): an old Setup place opens its new place; with a box to land on, each new place is tried until the box is found.
    // 2.73.0 (R-92, 1948): Usual ad slots and Video names moved from Sponsors to Run of show; an old link to them lands there.
    if (spec.tab === 'e-pbs') spec = Object.assign({}, spec, { tab: 'e-byevent', ui: Object.assign({}, spec.ui, { byevSort: 'playback' }) });  // Q-150: an old Playback Systems link opens the Media Organizer on Sort by playback
    if (spec.tab === 'board') spec = PBS.fromBoard(spec.ui);  // Q-172: an old Library › Board link opens its part of the Media Router
    if ((spec.tab || App.ui.tab) === 'setup' && spec.ui && spec.ui.setupView === 'sponsors' && /data-(us|vn)-section|"(us|vn)-/.test(String(spec.to || ''))) spec = Object.assign({}, spec, { ui: Object.assign({}, spec.ui, { setupView: 'ros' }) });
    // 2.85.0 (R-118 slice 2): an Overview's link opens Today's rows for that workspace, or Hiring › Season.
    if (spec.tab && MOVED.OVERVIEW_TO[spec.tab]) { const x = MOVED.overviewTo(spec.tab, spec.to); spec = Object.assign({}, spec, { tab: x.home ? 'home' : x.tab, to: x.to }); }
    // 2.84.0 (R-118 slice 1): an old Crews › Export link opens Tell people, Files, Crews › Hours › Report or Hiring › Offers.
    if (spec.tab === 'export') { const x = MOVED.exportTo((spec.ui || {}).exportView), rest = Object.assign({}, spec.ui); delete rest.exportView; spec = Object.assign({}, spec, { tab: x.tab, ui: Object.assign(rest, x.ui), to: spec.to || x.to || undefined }); }
    const alts = spec.alts ? null : MOVED.places(spec.tab || App.ui.tab, spec.ui || {});
    if (alts) {
      const rest = Object.assign({}, spec.ui); MOVED.UI_KEYS.forEach(k => { delete rest[k]; });
      const at = x => Object.assign({}, spec, { tab: x.tab, ui: Object.assign({}, rest, x.ui), alts: true });
      if (!spec.to) return UI.goTo(at(alts[0]));
      // 2.49.1 (bug-check): trying each place doesn't count as leaving a workspace; only where you end up does (the landing rule).
      const w0 = Object.assign({}, App.ui.wsLeft || {}), m0 = App.ui.mode, q0 = LAND.quiet;
      const done = ok => { LAND.quiet = q0; App.ui.wsLeft = w0; if (App.ui.mode !== m0 && !q0) LAND.left(m0); App.persistUI(); return ok; };
      LAND.quiet = true;
      try {
        for (const x of alts) { const one = at(x); one.quiet = true; if (UI.goTo(one)) return done(true); }
        return done(UI.goTo(at(alts[0])));
      } catch (e) { done(false); throw e; }
    }
    if (spec.tab) { UI.setMode(UI.modeOf(spec.tab)); App.ui.tab = spec.tab; }  // the workspace first: its Events state is swapped in (2.16.0)
    const newMonth = !!(spec.ui && spec.ui.month && spec.ui.month !== App.ui.month);  // 2.104.0 bug-check: a link that sets the month rebuilds (the shift on screen follows)
    if (spec.ui) Object.assign(App.ui, spec.ui);
    if (App.ui.tab === 'hm-students' && spec.to && Act.stuReveal) Act.stuReveal(String(spec.to));  // 2.119.0 (R-135, D-c): a link to a student shows them
    if (newMonth) spec = Object.assign({}, spec, { rebuild: true });
    if (spec.to && App.tmp.arrange) App.tmp.arrange = null;  // 2.24.0 bug-check: a jump shows the real screen, not Arrange
    App.persistUI(); if (spec.rebuild) App.rebuild();
    UI.render(true); window.scrollTo(0, 0);
    return spec.to ? UI.flash(spec.to, spec.focus !== false, spec.stay) : true;  // 2.97.0 (R-122): stay = no scroll when it's already in view
  },
  flash(sel, focus, stay) {
    if (typeof EVP !== 'undefined' && EVP.seek(sel)) UI.render(true);  // 2.86.0 (R-118 slice 3, 2260): a target on another tab of the event page opens that tab first
    const list = typeof sel === 'string' ? sel.split('||').map(s => s.trim()) : [sel];
    let el = null, used = '';
    for (const s of list) { try { el = typeof s === 'string' ? $(s) : s; } catch (e) { el = null; } if (el) { used = typeof s === 'string' ? s : ''; break; } }  // a||b: the first that exists; a bad selector is skipped
    // R-136 part 5: a jump written for a box (Field trips' Show me: [data-school][data-k]) lands on the cell that holds that box now
    if (!el) for (const s of list) { el = typeof s === 'string' ? CELL.byBox(s) : null; if (el) { used = '[data-fid="' + H.css(el.dataset.fid) + '"]'; break; } }
    if (!el) return false;
    // 2.24.0 (R-29, decision 704): a section you hid in your layout is shown for this visit, then outlined like any other.
    const lh = el.closest && el.closest('[data-lay-hidden]');
    if (lh) { LAY.peekAt(lh.dataset.layHidden); UI.render(true); const again = used ? $(used) : null; if (again && !again.closest('[data-lay-hidden]')) el = again; else if (!used) return false; }
    // 2.9.3: a box inside a closed fold-out (an email text in Hiring › Setup) opens it first, so you can see it.
    const shut = []; for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) shut.push(d);
    if (shut.length) {
      shut.forEach(d => { if (d.dataset.det) { App.tmp.hDet = App.tmp.hDet || {}; App.tmp.hDet[d.dataset.det] = true; } d.open = true; });
      if (used && shut.some(d => d.dataset.det)) { UI.render(true); const again = $(used); if (again) el = again; }
    }
    $$('.jump').forEach(x => x.classList.remove('jump'));
    UI.flashing = { sel: used, at: performance.now() };
    el.classList.remove('jump-out'); el.classList.add('jump');
    // Cursor first (without jumping), then glide to it from where you were, usually above; no motion when the computer asks for less,
    // and 2.100.0 (R-142, DESIGN.md › 9. Motion): none when you got here by a key (Find, a shortcut, Enter on a row): the page is just there.
    if (focus && el.matches('.cell') && !App.readOnly()) CELL.open(el, { at: 'end', list: false });  // R-136 (D-i): a jump to a cell opens its box
    else if (focus) {
      const f = el.matches('input,select,textarea,button,a') ? el : el.querySelector('input:not([type=hidden]):not([type=checkbox]):not([disabled]),select:not([disabled]),textarea:not([disabled])') || el.querySelector('button:not([disabled])');
      if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* not focusable */ }
    }
    const rr = el.getBoundingClientRect(), seen = stay && rr.top >= 0 && rr.bottom <= window.innerHeight;  // the gear: a section button already on screen keeps the page at its top
    const edge = stay && !seen && rr.top >= 0 && rr.top < window.innerHeight;  // backlog B-24: one cut by the fold (under 2.128.0's Back line) moves only as far as it needs, not to the middle
    const keyed = UI.inputKind === 'key';
    if (edge) window.scrollBy({ top: Math.ceil(rr.bottom - window.innerHeight) + 12, behavior: keyed ? 'auto' : 'smooth' });  // its outline and glow (12 px) show; .jump's 90 px scroll-margin is for a jump from far
    else if (el.scrollIntoView && !seen) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: keyed ? 'auto' : 'smooth' });
    clearTimeout(UI.flashTimer); clearTimeout(UI.flashFade);
    UI.flashFade = setTimeout(() => { $$('.jump').forEach(x => x.classList.add('jump-out')); }, 2300);  // fade out over the last 0.7 s
    UI.flashTimer = setTimeout(() => { $$('.jump').forEach(x => x.classList.remove('jump', 'jump-out')); UI.flashing = null; }, 3000);
    return true;
  },
  fatal(e) {
    $('#main').innerHTML = '<div class="panel" style="max-width:640px;margin:40px auto;padding:24px"><div class="page-title">Couldn’t open the schedule</div><p>' + esc(e && e.message || e) +
      '</p><p class="muted">Check that the Sheet has the v2 tabs (run PiRaiders &gt; Migrate from v1 once), then reload this page.</p><button class="btn primary" onclick="location.reload()">Reload</button></div>';
  },
  /** Offer an old draft in a band that stays until you answer (a toast could time out unseen). */
  offerDraft(draft) { App.offeredDraft = draft; this.renderMast(); },
  restoreDraft() {
    const d = App.offeredDraft; App.offeredDraft = null; if (!d) return;
    let skipped = 0;
    const back = [];
    // Merge: rows you edited since reloading keep your newer edit; rows changed in the Sheet are skipped.
    Store.commit('Restore unsaved changes', tx => d.pending.forEach(p => {
      const id = p.table + '\u0001' + p.key, cur = tx.get(p.table, p.key);
      if (same(cur, p.after)) return;  // 2.24.0 bug-check: already as the draft had it
      if (Store.pending.has(id) || !same(cur, p.before)) { skipped++; return; }
      if (p.after === null) tx.del(p.table, p.key); else tx.put(p.table, p.after);
      if (p.group) back.push(p);
    }));
    // 2.101.2 (B-02): an import restored from the draft still saves as one Change history line per part, not one per row
    back.forEach(p => { const cur = Store.get(p.table, p.key); Store.groups.set(p.table + '\u0001' + p.key, { label: p.group, after: cur ? clone(cur) : null }); });
    App.saveDraft(); this.renderMast();
    UI.toast(skipped ? 'Restored, except ' + plural(skipped, 'row') + ' that changed since.' : 'Restored your unsaved changes.');
  },
  conflictDialog(conflicts, dropped) {
    const items = conflicts.concat(dropped.map(d => ({ table: d.table, key: d.key, message: d.message || 'Changed elsewhere since you loaded it' })));
    if (!items.length) return;
    this.modal('<div class="modal-h"><div class="modal-t">Some edits were not saved</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-b"><p class="muted" style="margin-top:0">Someone (or another tab) changed these rows after you loaded them. The app reloaded the latest Sheet data and kept your other edits' + (conflicts.length ? ' (they are saved now, unless Save says otherwise)' : '') + '.</p>' +
      '<table class="tbl"><thead><tr><th>Table</th><th>Row</th><th>What happened</th></tr></thead><tbody>' +
      items.map(c => { const lay = c.table === 'Settings' && /^Layout: /.test(String(c.key));  // 2.24.0 bug-check: a layout by its screen's name
        return '<tr><td>' + esc(lay ? 'Layout' : c.table) + '</td><td>' + esc(lay ? String(c.key).replace(/^Layout: /, '') : c.key) + '</td><td>' + esc(lay && /Changed elsewhere|already exists/i.test(String(c.message || '')) ? 'Changed on another computer or tab; that layout is kept' : (c.message || 'Conflict')) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="modal-f"><button class="btn primary" data-act="closeModal">OK</button></div>');
  },
  /** Copy text (and HTML). done: { msg, action } replaces the "copied" toast (2.84.0: Tell people's Copy says what's next). True when it reached the clipboard. */
  async copy(text, html, label, done) {
    try {
      if (html && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      } else await navigator.clipboard.writeText(text);
      if (done && done.msg) UI.toast(done.msg, '', 9000, done.action || undefined); else UI.toast((label || 'Text') + ' copied.');
      return true;
    } catch (e) {
      this.modal('<div class="modal-h"><div class="modal-t">Copy ' + esc((label || 'text').toLowerCase()) + '</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-b"><p class="muted" style="margin-top:0">Your browser blocked automatic copying. The text is selected below; press Ctrl+C.</p><textarea id="copyBox" class="inp" style="min-height:240px" readonly>' + esc(text) + '</textarea></div>');
      const b = $('#copyBox'); if (b) { b.focus(); b.select(); }
    }
  },
  /** Offer a file: download (Apps Script), Drive copy, or copy fallback in the preview. */
  async file(name, content, mime, label) {
    if (Api.demo) { UI.copy(content, null, label); return; }
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      UI.toast('Download started: ' + name + '. If nothing appears, use Save to Drive.');
    } catch (e) { UI.toast('Download blocked. Use Save to Drive instead.', 'err'); }
  },
  async drive(name, content, mime, kind) {
    if (Api.demo) { UI.toast('Save to Drive works in the Apps Script app' + (kind ? ' (it goes in ' + C.exportFolderPath(kind, App.viewYear, String(App.M.settings['Program Name'] || 'PiRaiders')) + ')' : '') + '. Copy the text for now.'); return; }
    try { const r = await Api.saveFile(name, content, mime, kind, App.viewYear); UI.modal('<div class="modal-h"><div class="modal-t">Saved to Drive</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b"><p><a href="' + esc(r.url) + '" target="_blank" rel="noopener">Open ' + esc(name) + '</a></p>' + (r.where ? '<p class="muted" data-save-where>In ' + esc(r.where) + '</p>' : '') + (r.warning ? '<p class="warn-t" data-save-warn>' + icon('warn') + ' ' + esc(r.warning) + '</p>' : '') + '</div>'); }
    catch (e) { UI.toast('Couldn’t save to Drive: ' + e.message, 'err'); return false; }  // B-03: false, so Field trips can put its requests back
    return true;
  }
};

/* ================================================================ shared bits used by several views */
const H = {
  /** 2.21.0 (decision 620): Auto-fill options from the Settings sheet; before you first change one there, what this browser kept. */
  autoOpts: () => { if (C.autoOptionsSaved(App.M.settings)) return C.autoOptionsSaved(App.M.settings); const o = Object.assign({}, C.AUTO_DEFAULTS), u = App.ui.autoOpts || {}; C.AUTO_SHOWN.forEach(k => { if (u[k] !== undefined) o[k] = u[k]; }); return o; },  // 2.44.0 (1300): a box that's gone keeps its usual value
  setAutoOpts: (o, label) => {
    // 2.45.0 (R-62, 1323): before the first slider save, the old boxes decide the sliders; saving the boxes would drop them, so the sliders are saved first
    if (!C.weightsSaved(App.M.settings)) { const w = C.weightsOf(App.M.settings); if (C.weightsValue(w) !== C.weightsValue(C.weightsDefault())) Act._setting(C.WEIGHT_KEY, C.weightsValue(w), 'Keep the Auto-fill sliders'); }
    App.ui.autoOpts = o; App.persistUI(); const v = C.autoOptionsValue(o); Act._settingDflt(C.AUTO_KEY, v, v === C.autoOptionsValue(C.AUTO_DEFAULTS), label || 'Change Auto-fill options');
  },
  /** 2.45.0 (R-62): the Tune Auto-fill sliders in force (Settings › Auto-fill Weights; before that, from the old boxes). */
  autoWeights: () => C.weightsOf(App.M.settings),
  setAutoWeights: (w, label) => {
    const v = C.weightsValue(w), none = {}; Object.keys(App.M.settings).forEach(k => { if (k !== C.WEIGHT_KEY) none[k] = App.M.settings[k]; });
    Act._settingDflt(C.WEIGHT_KEY, v, v === C.weightsValue(C.weightsOf(none)), label || 'Change Auto-fill sliders');  // no row needed when it reads the same without one
  },
  /** Q-003: Tune Auto-fill › Turn sharing in force (Settings › Auto-fill Turn Sharing; never saved = the lead seats, all four rules). */
  turnSharing: () => C.tsOf(App.M.settings, App.M),
  /** Q-003: Save weights keeps the sliders and Turn sharing in one step (one Undo). A value that reads the same as no row leaves no row. */
  setAutoTune: (w, ts, label) => {
    const S = App.M.settings, rows = [[C.WEIGHT_KEY, C.weightsValue(w)], [C.TS_KEY, C.tsValue(ts, App.M)]].map(([k, v]) => {
      const none = {}; Object.keys(S).forEach(x => { if (x !== k) none[x] = S[x]; });
      const dflt = k === C.WEIGHT_KEY ? v === C.weightsValue(C.weightsOf(none)) : v === C.tsValue(C.tsDefault(App.M), App.M);
      return { k, v, drop: dflt && !(Store.base.Settings || []).some(r => r.Setting === k) };
    });
    if (rows.every(r => r.drop ? !Store.get('Settings', r.k) : String((Store.get('Settings', r.k) || {}).Value) === r.v)) { UI.render(); return; }
    Store.commit(label || 'Save Auto-fill weights', tx => rows.forEach(r => {
      if (r.drop) { if (tx.get('Settings', r.k)) tx.del('Settings', r.k); return; }
      if (tx.get('Settings', r.k)) tx.patch('Settings', r.k, { Value: r.v }); else tx.put('Settings', { Setting: r.k, Value: r.v, Notes: '' });
    }));
  },
  /** 2.21.0 (decision 621): Files › BoxCast import's Source, Type and Resolution from the Settings sheet. */
  boxOpts: () => C.boxOptions(App.M.settings, App.ui.boxOpts),
  /** 2.21.0 (decision 623): a type's usual start and end (Setup › Event types › Usual start, Usual length); blank = the fallback times. */
  /** 2.21.0 bug-check: the times a type with no Usual start or length gets: a game 7–9 PM, Training 8 AM–1 PM, anything else 7–10:30 PM (the hints' "Blank = 3 h 30"). */
  typeFallback: t => App.ui.mode === 'ind' || (App.M.types[t] || {}).independent ? ['19:00', '21:00'] : t === 'Training' ? ['08:00', '13:00'] : ['19:00', '22:30'],
  /** Picking a type: its Usual start (else the fallback start) and that plus its Usual length (else the fallback's length). */
  pickedTimes: t => { const f = H.typeFallback(t); return H.typeTimes(t, f[0], f[1]); },
  typeTimes: (t, fbStart, fbEnd) => {
    const ty = App.M.types[t] || {}, st = ty.usualStart || fbStart;
    const dur = ty.length || (C.isTime(fbStart) && C.isTime(fbEnd) ? (C.timeMin(fbEnd) - C.timeMin(fbStart) + 1440) % 1440 : 0);
    if (!C.isTime(st)) return { start: fbStart, end: fbEnd };
    const m = (C.timeMin(st) + dur) % 1440;
    return { start: st, end: dur ? C.pad(m / 60 | 0) + ':' + C.pad(m % 60) : fbEnd };
  },
  /** 2.21.0 (decision 625): the Automatic channel's short name for a home school ('none' when the school has none). */
  autoChannel: home => (C.channelFor(App.M.channels || C.schoolChannels(App.M.settings), home) || 'none').replace(/ Live Broadcasts$/, ''),
  /** 2.16.0: the event types this workspace uses (Independent: the sports filmed on their own; the Scheduler: crew types). */
  /** 2.16.0: which events this workspace's import brings in ('ind' or 'crew'). */
  importScope: () => App.ui.mode === 'ind' ? 'ind' : 'crew',
  scopeTypes: () => Object.keys(App.M.types).filter(t => App.ui.mode === 'ind' ? App.M.types[t].independent : !App.M.types[t].independent && !App.M.types[t].board),  // 2.67.0: a Board only type is made on Events › Board
  stu: k => App.M.studentByKey[k] || { key: k, name: k, school: '', active: false },
  /** 2.94.0 (2349): a student as a Next names them: first name and last initial ("Alice M."), as Today's rows do. */
  short: k => { const s = H.stu(k), l = String(s.last || '').trim(); return s.name + (l ? ' ' + l.charAt(0) + '.' : ''); },
  role: k => App.M.roleByKey[k] || { key: k, name: k, short: k, group: k },
  shiftDate: sh => C.fmtDate(sh.date),
  monthShifts: () => App.M.shifts.filter(s => s.month === App.ui.month),
  avail: (st, sh) => C.availability(App.M, st, sh),
  availLabel: a => a.answer + (a.source === 'override' ? ' (reported)' : a.source === 'stale' ? (a.was ? ' (answered for the old time)' : ' (asked later)') : ''),
  stamp: () => App.now(),
  ringCls: c => c.pct >= 1 ? '' : c.pct >= .5 ? 'part' : 'none',
  ring: c => '<span class="ring ' + H.ringCls(c) + '" style="--p:' + Math.round(c.pct * 100) + '" title="' + c.filled + ' of ' + c.needed + ' roles filled"><span>' + c.filled + '/' + c.needed + '</span></span>',
  /* Not enough sign-ups (2.9.0, R-03): "Short by 2" (red) or "No backup" (amber) on an upcoming shift; '' when it's fine. */
  sign: sh => C.signups(App.M, sh),
  /** 2.83.1 (Fix now #9, CP-2): " · 1 can't come" after "12 of 12 filled" when someone on the crew said Not available (so it never reads full beside "Short by 1"). */
  cantCome: sh => { if (!sh || sh.cancelled || sh.mode === 'Everyone') return ''; const n = new Set(C.crewOf(App.M, sh).filter(a => C.availability(App.M, a.student, sh.key).code === 'N').map(a => a.student)).size; /* bug-check: students, not roles */ return n ? ' · ' + n + ' can’t come' : ''; },
  signTip: x => x.yes + ' said yes for ' + plural(x.positions, 'position') + (x.want ? ', you want ' + plural(x.want, 'backup') : '') + (x.noAnswer ? ' · ' + x.noAnswer + ' haven’t answered' : ''),
  signTag: (sh, x) => { x = x || H.sign(sh); return x.level === 'short' || x.level === 'nobackup' ? '<span class="tag ' + (x.level === 'short' ? 'bad' : 'warn') + '" title="' + esc(H.signTip(x)) + '">' + esc(x.text) + '</span>' : ''; },
  /** The Remind button for one shift's students who haven't answered (R-06). */
  remindBtn: (sh, x, cls) => { x = x || H.sign(sh); return x.noAnswer && (x.level === 'short' || x.level === 'nobackup') ? '<button class="btn ' + (cls || 'xs') + '" data-act="remindNonResp" data-shift="' + esc(sh.key) + '">' + icon('mail', 'ico-sm') + 'Remind ' + x.noAnswer + ' who haven’t answered…</button>' : ''; },
  /** A value inside a CSS attribute selector's quotes (names with quotes, backslashes, line breaks or ||). */
  css: v => String(v === null || v === undefined ? '' : v).replace(/[\\"]/g, '\\$&').replace(/\r?\n|\r/g, '\\a ').replace(/\|/g, '\\|'),
  stuMeta: st => [st.school, st.grade ? 'Gr ' + st.grade : '', st.year ? 'Yr ' + st.year : ''].filter(Boolean).join(' · '),
  /* Hours on the Schedule tab: the whole school year (default) or the month you are looking at. */
  byMonth: () => App.ui.hoursBy === 'month',
  hrs: (k, month) => C.hoursIn(App.M, k, H.byMonth() ? month : null),
  hrsAvg: month => C.teamAverage(App.M, H.byMonth() ? month : null),
  hrsWord: month => H.byMonth() ? 'in ' + C.fmtMonth(month).split(' ')[0] : 'this year',
  hrsToggle: () => '<div class="seg sm" role="group" aria-label="Count hours for"><button class="' + (H.byMonth() ? '' : 'on') + '" data-act="hoursBy" data-v="year" title="Hours scheduled this school year">School year</button><button class="' + (H.byMonth() ? 'on' : '') + '" data-act="hoursBy" data-v="month" title="Hours scheduled in the month you are viewing">Month</button></div>',
  /** Place a student in a role. Replaces whoever was there; moves them if already on the shift in another role. */
  assign(tx, shKey, roleKey, stuKey, source, fromRole, extra) {
    const M = App.M, sh = M.shiftByKey[shKey], slots = C.slotsFor(M, sh), now = App.now();
    const existing = slots[roleKey];
    if (fromRole && fromRole !== roleKey && slots[fromRole]) {
      if (existing) tx.patch('Assignments', existing.key, { 'Role Key': fromRole, 'Role Name': H.role(fromRole).name });
      tx.patch('Assignments', slots[fromRole].key, { 'Role Key': roleKey, 'Role Name': H.role(roleKey).name });
      return;
    }
    if (existing && existing.student === stuKey) return;
    if (existing) tx.patch('Assignments', existing.key, { Status: 'Removed' });
    if (sh.mode !== 'Everyone') Object.keys(slots).forEach(r => { if (slots[r].student === stuKey && r !== roleKey) tx.patch('Assignments', slots[r].key, { Status: 'Removed' }); });
    const key = H.newKey('Assignments');
    tx.put('Assignments', { 'Assignment Key': key, 'School Year': M.year, 'Shift Key': shKey, 'Role Key': roleKey, 'Student Key': stuKey, 'Shadow Role': (extra && extra.shadow) || '', Status: 'Scheduled', Locked: false,
      Source: source || 'Manual', Notes: (extra && extra.notes) || '', 'Created At': now, 'Updated At': now, 'Student Name': H.stu(stuKey).name, 'Role Name': H.role(roleKey).name, 'Shift Label': sh.date + ' ' + sh.label });
  },
  unassign(tx, assignmentKey) { tx.patch('Assignments', assignmentKey, { Status: 'Removed' }); },
  /** Next key for a table, never reusing a key that exists in another school year. */
  newKey(table, used) {
    const km = (App.boot && App.boot.keyMax) || {}, extra = table === 'To-do Tasks' ? Store.rows('To-do Log').map(r => r.Item) : [];  // 2.11.0: a deleted task's ticks keep its number taken
    return C.nextKey(table, Store.rows(table).concat(Store.base[table] || []), (used || []).concat(km[table] ? [km[table]] : [], extra));  // a row deleted but not saved keeps its key taken
  },
  /** 2.38.0 (R-51, decisions 1082–1088): an event's school stripe: High maroon, East navy, the crosstown game both, other events green.
   * side: '' (left edge), 'r' (right edge: a Calendar chip's left edge is its type), 'top' (a column head). '' when Colour events by school is off.
   * Its hover text names the school, so colour is never the only signal. */
  cov(ev, side, cancelled) {
    const M = App.M; if (!ev || !M || !C.schoolColoursOn(M.settings)) return '';
    const raw = String(M.settings[C.POST_COLOR_KEY] || '');
    if (!H._cov || H._cov.m !== M || H._cov.raw !== raw) H._cov = { m: M, raw, colors: C.postColors(M.settings) };
    const c = C.coverColor(M, ev, H._cov.colors);
    return '<i class="cov-bar cov-' + c.kind + (side ? ' cov-' + side : '') + (cancelled || ev.cancelled ? ' cov-cancel' : '') + '" style="--cov-a:' + c.a + ';--cov-b:' + (c.b || c.a) + '" title="' + esc(c.label) + '" data-cov="' + esc(c.kind) + '" aria-hidden="true"></i>';
  }
};
/** 2.32.0 bug-check: a value inside a CSS selector's quotes, safe where a screen has its own local H (Hiring's model). */
const cssv = v => H.css(v);

/* Actions that change data. On a closed school year they are refused and their controls disabled. */
const EDIT_ACTS = new Set(['spSheetDo', 'sgNotUsed', 'bdServes', 'bdPlayer', 'dakServesFix','engUpdMode', 'engUpdNow', 'machPair', 'machLink', 'availPop', 'availSet', 'availClear', 'dropLook', 'dropShare', 'dropTidyOpen', 'dropTidyGo', 'dropTidyFinish', 'dropTidyUndo', 'dropNotThis', 'dropUndo', 'trnNew', 'trnMore', 'trnEdit', 'trnMoveS', 'trnRemove', 'trnAgendaAdd', 'trnMatAdd', 'trnItemMore', 'trnItemEdit', 'trnItemMove', 'trnItemRemove', 'openShiftEmail', 'osSend', 'filmersOpen', 'indMovedEmail', 'fmSend', 'openShiftTook', 'tkGo', 'indFlagHandled', 'alertAll', 'alertKind', 'alertN', 'alertQuiet', 'trainAdd', 'trainAsst', 'noticeDelAll', 'fhStudents', 'fhDrive', 'fhDriveGo', 'fhDriveUndo', 'coverGo', 'coverUnmark', 'fillSlot', 'unassign', 'toggleLock', 'toggleShiftRole', 'resetRoles', 'toggleRolePick', 'toggleAttendee', 'addAllAvailable', 'clearAttendees', 'autofill', 'runAuto',
  'acceptOne', 'acceptAll', 'clearUnlocked', 'lockShift', 'copyCrewDialog', 'copyCrew', 'review', 'unreview', 'confirmByText', 'quickOverride', 'clearOverride', 'saveOverride', 'toggleOverride',
  'buildForms', 'syncForms', 'replace', 'evField', 'evCheck', 'evTrains', 'shField', 'shCrew', 'shCrewUsual', 'shCheck', 'addShift', 'newEvent', 'createEvent', 'taskDone', 'taskOwner', 'taskDel', 'taskAdd', 'taskTemplates', 'tripStatus',
  'attOpen', 'attSet', 'attHours', 'attAll', 'attPick', 'recordPub', 'crewCell', 'crewReviewed', 'setting', 'settingWhole', 'typeField', 'typeCheck', 'addType', 'createType', 'roleField', 'roleCheck', 'addRole', 'createRole',
  'stuField', 'addStudent', 'createStudent', 'skill', 'tplField', 'tplCheck', 'tplDel', 'addTpl', 'listEdit', 'revertBatch', 'roStart', 'ovr', 'respCell',
  'setSkill', 'pinSkill', 'calWhenSave', 'calWhenReset', 'pBulk', 'pSkillSet', 'noticeSet', 'noticeAll', 'cmpDraft', 'cmpCopy', 'cmpEmail', 'cmpSend', 'ruleField', 'ruleCheck', 'resetRules', 'wlSave', 'wlOpen', 'wlHelper', 'wlClear', 'shadowPop', 'setShadow', 'acceptShadow', 'sampleSelf', 'buildSelfReport', 'saveContact', 'rotRole', 'settingBool', 'roSkill', 'ftLegalSave',
  // 2.21.0 (R-28)
  'indTick', 'indPaper', 'indAgreeFile', 'indAgreeLink', 'indAgreeRemove', 'prefSetting', 'everyCard', 'holiField', 'holiDel', 'holiAdd', 'districtUrl', 'districtAdd', 'prefMsg', 'prefMsgReset', 'hSettingPick', 'hSetText', 'hSetTextReset', 'hStepHide', 'hFormText', 'indClearDate', 'indFolderPart', 'eqItems', 'eqText', 'prefChannel', 'prefPostColor', 'prefPostColorReset', 'prefPostRow', 'hrsSettle', 'hrsPdf', 'hrsPasteGo', 'hrsSample', 'hrsAddEvent', 'hrsGo', 'prefFolder', 'prefAppUrl', 'appUrlUseOpen', 'autoOpt', 'autoScope', 'autoBalanceBy', 'resetAutoOpts', 'prefWeight', 'prefWeightsDefault', 'tuneRun', 'tuneSave', 'tuneSaveClose', 'tuneDefault', 'boxOpt', 'schoolYearDay',
  // Hiring (2.5)
  'hSetting', 'hSettingBool', 'hSignature', 'hRooms', 'hText', 'hTextReset', 'hCrit', 'hCritOn', 'hContact', 'hContactChk', 'hContactAdd', 'hContactDel', 'hTask', 'hTaskDone', 'hAddTask', 'hStage', 'hStageBulk',
  'hNotSelected', 'hNotSelectedGo', 'hNotes', 'hScore', 'hScoreNote', 'hInviteNext', 'hCompose', 'hMailSend', 'hAsk', 'hRefLinks', 'hRefReplied', 'hRefRepliedGo', 'hAddSlots', 'hAddSlotsGo', 'hBookRefresh', 'hSlot', 'hSlotOk',
  'hSlotCancel', 'hSlotReopen', 'hMove', 'hInterviewed', 'hCalendar', 'hBuildForm', 'hFormOpen', 'hSync', 'hAuto',
  // 2.5.1
  'hMargin', 'hMarginOpen', 'hCritAdd', 'hCritDel', 'hTimes', 'hTimesAdd', 'hTimesDel', 'hShared', 'hSharedTime', 'hSharedAdd', 'hSharedDel',
  // 2.8.0
  'fhBuild', 'fhBuildAll', 'fhUpdate', 'nyTick', 'nyHide',
  // 2.9.0
  'remindNonResp',
  // 2.9.3 (bug-check): emailing schedules and a hire's phone or ID are edits too
  'reviewSchedules', 'rvConfirm', 'rvSend', 'hContactHire', 'hContactHireGo',
  // 2.11.0: To-do
  'todoTick', 'todoSkip', 'todoAddOpen', 'todoAdd', 'todoPrepAdd', 'todoPrepRemove', 'todoPrepDismiss', 'tdField', 'tdRepeats', 'tdYearDate', 'tdCheck', 'tdDel', 'tdAdd', 'todoSetting',
  'hStepDue', 'hStepReset', 'hMyStep', 'hMyStepDel', 'bxRecord',
  // 2.12.0: Events › Grid and Calendar, the event pop-up, This is fine, delete and duplicate
  'gCell', 'importForget', 'gShift', 'gNewAdd', 'gBulk', 'gBulkGo', 'gMove', 'gMoveGo', 'gDup', 'gDupGo', 'gCancel', 'gDelete', 'gPaste', 'gPasteGo', 'gPick', 'gPickGo', 'gImport', 'gImportOpen', 'gImportUpload', 'gImportUploadFile', 'gImportCal', 'gPasteAddType', 'gPasteSkipSport', 'sportBack', 'gPasteShowPassed', 'indSuggest', 'indFewer', 'indConfirm', 'indSheet', 'indFillOld', 'indFillTick', 'indFillGo', 'indOffer', 'suFolder', 'eqForm', 'eqList', 'linkField', 'linkAdd', 'linkDel', 'sportBack', 'linkAdd', 'linkField', 'linkDel',
  'chkHide', 'chkShow', 'evPop', 'evPopSave', 'evDelete', 'evDup', 'classDay']);

/* ================================================================ double-click (2.9.0, R-16)
 * data-dbl="<action>" on a name or a row: double-click it (press and hold on a phone, Shift+Enter on the keyboard) to open
 * its details. data-dbl-tip says where it goes (added to the hover text).
 * The second click of a double-click only counts on the same control as the first. A double-click on a button that opens
 * another screen used to press whatever sat under the mouse there (2.8.0: Home › Next up could place a student on Schedule). */
/** Where a double-clickable thing keeps its name (the first that exists is underlined on hover). */
const DBL_NAMES = ['.dbl-n', '.chip-name', '.who-name', '.tl-name', '.mt', '.h-cs-n', '.ft-req b', '.conf-who b', '.colname', 'b'];
const DBL = {
  last: null, swallowUntil: 0, timer: null, press: null, held: false,
  /** The [data-dbl] element a click lands on, unless it lands in a field or a button of its own inside it. */
  target(t) {
    for (let el = t; el && el !== document && el.nodeType === 1; el = el.parentNode) {
      if (el.dataset && (el.dataset.dbl || el.dataset.mediaName)) return el;  // Q-155: a media name (MEDIAGO) holds and Shift+Enters too
      if (/^(INPUT|SELECT|TEXTAREA|OPTION|LABEL|A)$/.test(el.tagName)) return null;
      // A button inside a row is its own thing (Remove, Schedule…), except the row's name.
      if (el.tagName === 'BUTTON' && !el.classList.contains('namebtn')) return null;
    }
    return null;
  },
  /** What a click landed on, by what it is (the page may have been redrawn between the two clicks). */
  sig(t) {
    const el = (t && t.closest && t.closest('[data-act],[data-change],[data-dbl],input,select,textarea,a,button,label')) || t;
    return el && el.tagName ? el.tagName + '|' + (el.id || '') + '|' + JSON.stringify(Object.assign({}, el.dataset)) : '';
  },
  /** Run the double-click action from a copy of the element's data-* (the element itself may be gone). */
  run(d) {
    if (!d.dbl && d.mediaName && typeof MEDIAGO !== 'undefined') { MEDIAGO.run(d.mediaName); return true; }  // Q-155: its row in Library › Media
    const fn = Act[d.dbl]; if (!fn) return false;
    if (App.readOnly() && EDIT_ACTS.has(d.dbl)) return false;
    UI.closePop(); try { const s = window.getSelection(); if (s && s.removeAllRanges) s.removeAllRanges(); } catch (e) { /* no selection */ }
    fn({ dataset: d, closest: () => null }, null);
    return true;
  },
  cancel() { clearTimeout(DBL.timer); DBL.timer = null; DBL.press = null; }
};
document.addEventListener('click', e => {
  if (performance.now() < DBL.swallowUntil) { e.preventDefault(); e.stopPropagation(); return; }  // the click that ends a long press
  if (!e.detail) return;  // Enter or Space on a button
  if (e.detail === 1) { const d = DBL.target(e.target); DBL.last = { sig: DBL.sig(e.target), dbl: d ? Object.assign({}, d.dataset) : null, x: e.clientX, y: e.clientY }; return; }
  const first = DBL.last; if (!first) return;
  if (Math.abs(e.clientX - first.x) + Math.abs(e.clientY - first.y) > 12) { DBL.last = null; return; }  // two quick taps on different things (phones): two clicks
  if (first.dbl) { e.preventDefault(); e.stopPropagation(); if (e.detail === 2) DBL.run(first.dbl); return; }
  if (DBL.sig(e.target) !== first.sig) { e.preventDefault(); e.stopPropagation(); }  // landed on something else: the screen changed under the mouse
}, true);
// Phone and tablet: press and hold (half a second) does what double-click does; a double-tap zooms on phones.
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
  const el = DBL.target(e.target); if (!el) return;
  const d = Object.assign({}, el.dataset);
  DBL.cancel(); DBL.press = { x: e.clientX, y: e.clientY };
  DBL.timer = setTimeout(() => { DBL.press = null; DBL.timer = null; DBL.held = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { /* not allowed */ } DBL.run(d); }, 500);
}, true);
document.addEventListener('pointermove', e => { if (DBL.press && Math.abs(e.clientX - DBL.press.x) + Math.abs(e.clientY - DBL.press.y) > 10) DBL.cancel(); }, true);
// The tap that ends a long press is not a click (it lands right after the finger lifts).
['pointerup', 'pointercancel', 'dragstart'].forEach(t => document.addEventListener(t, () => { if (DBL.timer) DBL.cancel(); if (DBL.held) { DBL.held = false; DBL.swallowUntil = performance.now() + 400; } }, true));
window.addEventListener('scroll', () => { if (DBL.timer) DBL.cancel(); }, true);

/* R-136 part 1 (decisions 3437–3450; DESIGN.md › 4 Tables you edit in place): a table's cells read as plain text; a click (or Enter, F2
 * or a letter on the highlighted cell) turns that one cell into the box today's code draws, with the same data-change, data-key and data-k,
 * so the same Act handler saves it (one save model). The box waits in the cell's <template> until then. Enter keeps and moves down, Tab
 * keeps and moves on, Esc puts it back, leaving keeps; the arrows move the highlight (Core.cellMove). Tick boxes, tags and buttons stay. */
const CELL = {
  /** box: the box's HTML. o: { fid, key, k, text (what shows), label ("<column>, <row name>"), need (blank shows an amber Add), bold,
   *  list (a dropdown: opens its list at once), w (the box's width today, px), table (the Store table, for the not-saved-yet mark),
   *  cls (R-136 part 2: more classes, e.g. sc-shorthand's code type) }. */
  html(box, o) {
    const v = o.text === undefined || o.text === null ? '' : String(o.text), blank = !v.trim(), ro = App.readOnly();
    const p = o.table && Store.pending.get(o.table + '\u0001' + o.key), chg = !!(p && p.before && p.after && String(p.before[o.k] === undefined ? '' : p.before[o.k]) !== String(p.after[o.k] === undefined ? '' : p.after[o.k]));
    return '<span class="cell' + (o.cls ? ' ' + o.cls : '') + (o.bold ? ' cell-b' : '') + (o.list ? ' cell-list' : '') + (chg ? ' cell-chg' : '') + (ro ? ' cell-ro' : '') + '" tabindex="0" role="button" data-cell="' + (o.list ? 'list' : 'text') + '"' +
      ' data-key="' + esc(o.key) + '" data-k="' + esc(o.k) + '"' + (o.fid ? ' data-fid="' + esc(o.fid) + '"' : '') + (o.w ? ' style="width:' + o.w + 'px"' : '') + (o.attr || '') +  // Q-155: attr = more attributes, already escaped (a media name's data-media-name)
      ' aria-label="' + esc(o.label + ': ' + (blank ? (o.need ? 'missing' : 'blank') : v) + (ro ? '' : '. Enter to change')) + '"' + (chg ? ' title="Changed here, not saved to the Sheet yet"' : '') + '>' +
      '<span class="cell-v">' + (blank ? (o.need ? '<span class="cell-add">Add</span>' : '') : esc(v)) + '</span><template>' + box + '</template></span>';
  },
  /** R-136 part 4 (Settings tables): a box's HTML drawn as a cell, its text, label, width and list-ness read from the box itself.
   *  o: { fid (else c-<its data-change>-<its key>-<its k>), label (else the box's aria-label), table, need, bold, cls, text, key }.
   *  A blank number or text box with a grey placeholder (what blank means, decision 649) shows that placeholder, faint.
   *  The box keeps its own data-change, data-key, data-k (or data-group, data-i, data-id); its data-fid moves to the cell. */
  box(box, o) {
    o = o || {};
    const t = document.createElement('template'); t.innerHTML = box; const el = t.content.firstElementChild; if (!el) return box;
    const d = el.dataset, list = el.tagName === 'SELECT', type = (el.getAttribute('type') || '').toLowerCase();
    let text = o.text;
    if (text === undefined) {
      if (list) { const s = el.querySelector('option[selected]') || el.querySelector('option'); text = s ? s.textContent : ''; }
      else { const v = el.getAttribute('value') || ''; text = type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? C.fmtDate(v) : type === 'time' && C.isTime(v) ? C.fmtTime(v) : v; }
    }
    const key = o.key !== undefined ? o.key : d.key || d.group || d.i || d.id || '', k = d.k || d.change || '';
    const fid = o.fid || d.fid || 'c-' + (d.change || 'x') + '-' + key + '-' + k;
    el.removeAttribute('data-fid'); el.removeAttribute('disabled');
    const st = el.getAttribute('style') || '', w = /(?:^|[;\s])width:\s*(\d+)px/.exec(st), mw = /min-width:\s*(\d+)px/.exec(st);
    const ph = !list && !o.need && !String(text).trim() ? el.getAttribute('placeholder') || '' : '';
    const html = CELL.html(el.outerHTML, Object.assign({}, o, { cls: 'cell-s' + (o.cls ? ' ' + o.cls : ''), fid, key, k, text, label: o.label || el.getAttribute('aria-label') || k, list, w: o.w !== undefined ? o.w : w ? +w[1] : 0 }));
    let out = mw && !w ? html.replace(' tabindex="0"', () => ' style="min-width:' + mw[1] + 'px" tabindex="0"') : html;  // a box's min-width stays a minimum: its words show whole
    const bw = o.w !== undefined ? o.w : w ? +w[1] : 0;  // R-136 part 5 (5-second test): a fixed-width cell that cuts its words shows them whole on pointing too
    if (String(text).length > (bw ? Math.min(28, Math.floor(bw / 8)) : 28) && out.indexOf(' title="') < 0) out = out.replace(' tabindex="0"', () => ' title="' + esc(text) + '" tabindex="0"')  // bug-check: a function, so a $& or $' in his text stays text;  // 5-second test: a long task cut off with … shows whole on pointing
    return ph ? out.replace('<span class="cell-v"></span>', () => '<span class="cell-v"><span class="cell-ph">' + esc(ph) + '</span></span>') : out;
  },
  /** R-136 part 4: the line over a table you edit in place (the 5-second tests of parts 1–3: a table of plain text needs to say how). */
  hint() { return App.readOnly() ? '' : '<p class="stu-edit" data-cell-hint><b>Click any cell to change it.</b> Enter keeps it, Esc puts it back.</p>'; },
  /** What a box holds now (a dropdown's pick). */
  val(b) { return b ? String(b.value === undefined || b.value === null ? '' : b.value) : ''; },
  /** Open one cell: its box in its place, the cursor in it (at = a caret offset, 'end' or 'all'; char = a letter typed on the highlight). */
  open(cell, how) {
    how = how || {};
    if (!cell || !cell.isConnected || App.readOnly() || !cell.classList.contains('cell')) return null;
    if (cell.classList.contains('open')) return cell.querySelector('.cell-box');
    const tpl = cell.querySelector(':scope > template'), src = tpl && tpl.content.firstElementChild; if (!src) return null;
    const box = src.cloneNode(true);
    box.classList.add('cell-box'); box._was = CELL.val(box);
    cell.classList.add('open'); cell.removeAttribute('tabindex'); cell.appendChild(box);
    try { box.focus({ preventScroll: true }); } catch (e) { box.focus(); }
    if (box.tagName === 'SELECT') { if (how.list !== false) try { if (box.showPicker) box.showPicker(); } catch (e) { /* not from a click or a key: the box has the cursor */ } return box; }
    if (how.char !== undefined) { box.value = how.char; if (box.type === 'number' && box.value !== how.char) box.value = ''; }
    const n = box.value.length, at = how.char !== undefined || how.at === 'end' || how.at === undefined ? n : how.at === 'all' ? null : Math.min(n, Math.max(0, +how.at || 0));
    try { if (at === null) box.select(); else box.setSelectionRange(at, at); } catch (e) { const v = box.value; box.value = ''; box.value = v; }  // email and number boxes have no caret position: this puts it at the end
    return box;
  },
  /** Close a cell without saving (Esc, or leaving a box that changed nothing). */
  close(cell) {
    if (!cell || !cell.classList.contains('open')) return;
    const b = cell.querySelector('.cell-box'); if (b) { b._closing = true; b.remove(); }
    cell.classList.remove('open'); cell.setAttribute('tabindex', '0');
  },
  /** Hand a box's change over the way leaving it does (its Act saves; that redraws); returns the cell's data-fid. */
  keep(box) {
    const cell = box.closest('.cell'), fid = cell ? cell.dataset.fid : '';
    // R-136 part 5: a box that waits while you type (data-hold: the Bell schedule's times) is being left, so its change goes through now
    if (CELL.val(box) !== box._was && box._handled !== box.value) { box._holdGo = true; try { box.dispatchEvent(new Event('change', { bubbles: true })); } finally { box._holdGo = false; } }
    if (cell && cell.isConnected) CELL.close(cell);
    return fid;
  },
  find(fid) { return fid ? $('#main .cell[data-fid="' + H.css(fid) + '"]') : null; },
  /** R-136 part 5: the closed cell whose box matches a selector written for the box (an older jump, Show me). */
  byBox(sel) {
    return $$('#main .cell:not(.open)').find(c => { const t = c.querySelector(':scope > template'), b = t && t.content.firstElementChild; try { return !!(b && c.dataset.fid && b.matches(sel)); } catch (e) { return false; } }) || null;
  },
  /** The table's cells as Core.cellMove reads them, and where this one is. */
  grid(cell) {
    const tb = cell.closest('tbody'), td = cell.closest('td'); if (!tb || !td) return null;
    // R-136 part 2: a cell may sit in a wrapper (a school's logo and name). Part 3: columns as you see them, so a cell that spans two
    // (an Events › Grid shift row) marks both with its number (Core.cellMove goes cell by cell) and Up/Down keep the column you see.
    const rows = Array.from(tb.rows), grid = rows.map(tr => {
      if (tr.classList.contains('find-out') || tr.hidden) return [];
      const a = []; Array.from(tr.cells).forEach(c => { const v = c.querySelector('.cell') ? c.cellIndex + 1 : 0; for (let i = 0; i < (c.colSpan || 1); i++) a.push(v); });
      return a;
    });
    return { rows, grid, at: { r: rows.indexOf(td.parentNode), c: CELL.col(td) } };
  },
  /** R-136 part 3: where a td starts, in columns as you see them; and the td that covers a column you see. */
  col(td) { let x = 0; for (const c of td.parentNode.cells) { if (c === td) return x; x += c.colSpan || 1; } return x; },
  /** R-136 part 3: the save opened a window (Events › Grid: a date students already saw asks first): it keeps the cursor, not the table. */
  asked() { return !!$('#overlay'); },
  /** R-136 part 3: what Tab (Shift+Tab) reaches after a cell, in the page's order. */
  tabFrom(el, back) {
    const all = $$('#main a[href], #main button, #main input, #main select, #main textarea, #main [tabindex]').filter(x => !x.disabled && x.tabIndex >= 0 && x.type !== 'hidden' && (x.offsetParent !== null || x === el));
    const i = all.indexOf(el); return i < 0 ? null : all[i + (back ? -1 : 1)] || null;
  },
  inside(td) { return td ? td.querySelector('.cell') : null; },
  at(tr, x) { let n = 0; for (const c of (tr ? tr.cells : [])) { n += c.colSpan || 1; if (x < n) return c; } return null; },
  /** An arrow key (Home, End) on a highlighted cell: the next one has the highlight. */
  move(cell, key) {
    const g = CELL.grid(cell); if (!g) return null;
    const to = C.cellMove(key, g.at, g.grid);
    // R-136 part 3: Down from the last row goes into a table's add row (a <tr data-cell-foot> in its foot: Events › Grid's new event)
    // (bug-check: from a column with no box in the add row, such as Channel, the nearest box to its left)
    if (!to && key === 'ArrowDown') { const tf = cell.closest('table').tFoot, f = tf && tf.querySelector('tr[data-cell-foot]'); let x = null; for (let c = g.at.c; f && c >= 0 && !x; c--) { const td = CELL.at(f, c); x = td && td.querySelector('input:not([type="checkbox"]), select'); } if (x) { x.focus(); if (x.select && x.tagName === 'INPUT') x.select(); } return x || null; }
    if (!to) return null;
    const td = CELL.at(g.rows[to.r], to.c), t = td && td.querySelector('.cell'); if (t) { t.focus(); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    return t;
  },
  /** UI.render: a cell open when the page redraws (another save, a reply from the server) opens again in the new copy, with what you typed. */
  was(active) {
    const b = active && active.classList && active.classList.contains('cell-box') ? active : null, cell = b && b.closest('.cell');
    if (!cell) return null;
    if (UI.changeTurn === b || b._handled === b.value) return { fid: cell.dataset.fid, back: true };  // bug-check: a pick from a list saved and redrew: the highlight stays on the cell
    let s = null; try { s = [b.selectionStart, b.selectionEnd, b.selectionDirection]; } catch (e) { s = null; }  // R-136 part 2: the highlight's direction too (R-171)
    return { fid: cell.dataset.fid, value: CELL.val(b), was: b._was, sel: s };
  },
  again(w) {
    const c = w && CELL.find(w.fid); if (!c) return;
    if (w.back) { if (!document.activeElement || document.activeElement === document.body) c.focus(); return; }
    const b = CELL.open(c, { list: false }); if (!b) return;
    if (b._was === w.was) { b.value = w.value; if (w.sel && w.sel[0] !== null) try { b.setSelectionRange(w.sel[0], w.sel[1], w.sel[2] || 'none'); } catch (e) { /* no caret */ } }
  }
};
document.addEventListener('click', e => {
  const t = e.target, cell = t && t.closest && t.closest('#main .cell'); if (!cell || cell.classList.contains('open') || e.defaultPrevented) return;
  if (App.readOnly()) return;  // a closed year: the cell stays text
  // the cursor where you clicked (a letter's position in the text)
  let at = 'end'; try { const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (r && cell.querySelector('.cell-v').contains(r.startContainer)) at = r.startOffset; } catch (x) { /* end */ }
  CELL.open(cell, { at });
});
document.addEventListener('focusout', e => {
  const b = e.target; if (!b || !b.classList || !b.classList.contains('cell-box') || b._closing || !b.isConnected || UI._redrawing) return;
  if (CELL.val(b) !== b._was && b._handled !== b.value) { CELL.keep(b); return; }  // a letter typed on the highlight isn't a change the browser sends by itself
  const cell = b.closest('.cell'); if (cell && !(e.relatedTarget && cell.contains(e.relatedTarget))) CELL.close(cell);
});
// Before the app's own keys (the document's): a cell's keys are its own.
window.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.closest || e.isComposing) return;
  const cell = t.closest('#main .cell'); if (!cell) return;
  const mod = e.ctrlKey || e.metaKey || e.altKey, stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (t === cell) {  // the highlighted cell
    if (mod) return;
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) { stop(); CELL.move(cell, e.key); return; }
    if (App.readOnly()) return;
    if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'F2' || e.key === ' ') { stop(); CELL.open(cell, { at: 'end' }); return; }
    if (e.key.length === 1) { stop(); CELL.open(cell, cell.dataset.cell === 'list' ? {} : { char: e.key }); }
    return;
  }
  if (!t.classList.contains('cell-box')) return;
  if (e.key === 'Escape') { stop(); t.value = t._was; CELL.close(cell); cell.focus(); return; }
  if (e.key === 'Enter' && !e.shiftKey && !mod) {
    // R-136 part 2 bug-check: the cell below is picked before the save, so a row that re-sorts (a school renamed) or leaves the list
    // (Needs work) still hands the highlight to the row that was under it
    stop(); const pos = CELL.grid(cell), to0 = pos ? C.cellMove('ArrowDown', pos.at, pos.grid) : null, below = to0 && to0.r !== pos.at.r ? CELL.inside(CELL.at(pos.rows[to0.r], to0.c)) : null, belowFid = below ? below.dataset.fid : '';
    const fid = CELL.keep(t); if (CELL.asked()) return;
    const now = CELL.find(fid) || (cell.isConnected ? cell : null), nx = belowFid ? CELL.find(belowFid) : null;
    const go = nx || now; if (!go) return;
    go.focus(); if (nx) nx.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  if (e.key === 'Tab' && !mod) {
    // keep it, then on to the next thing Tab reaches (Shift: back). R-136 part 3: moved here, not by the browser: a save that asks first
    // (Events › Grid: a date students saw) opens its window right after this, and the browser's own Tab would then move inside it.
    stop(); const fid = CELL.keep(t); if (CELL.asked()) return;
    const now = CELL.find(fid) || (cell.isConnected ? cell : null); if (!now) return;
    const nx = CELL.tabFrom(now, e.shiftKey); (nx || now).focus();
  }
}, true);

/* 2.54.0 (his note on 1560): a table inside [data-pinhead] keeps its header row in view as the PAGE scrolls. The box only scrolls sideways,
 * so CSS sticky can't do the top edge; the header cells move down by --pin-y (styles.css) to sit under whatever header is stuck at the top
 * (the masthead and the tabs), and stop one row before the table ends. */
const PINHEAD = {
  top() { let t = 0; ['#mast', '#tabs'].forEach(s => { const e = $(s); if (e && e.offsetParent !== null) { const r = e.getBoundingClientRect(); if (r.bottom > t && r.top <= t + 1) t = r.bottom; } }); return t; },
  run() {
    const boxes = document.querySelectorAll('[data-pinhead]'); if (!boxes.length) return;
    const top = PINHEAD.top();
    boxes.forEach(box => {
      const t = box.querySelector('table'), h = t && t.tHead; if (!h) return;
      const r = t.getBoundingClientRect(), hh = h.offsetHeight, row = t.tBodies[0] && t.tBodies[0].rows[0] ? t.tBodies[0].rows[0].offsetHeight : 0;
      const y = Math.max(0, Math.min(top - r.top, r.height - hh - row));
      t.style.setProperty('--pin-y', Math.round(y) + 'px'); t.classList.toggle('pin-on', y > 0);
    });
  }
};
/* ================================================================ Find everywhere (2.59.0, R-81, decisions 1657–1668)
 * One box, one look, one rule on every screen with a list. A view puts FIND.box(id, noun) in its filter row and
 * data-find-scope="<id>" on the element that holds the rows (rows = [data-find-row], else tbody > tr). FIND.apply hides
 * rows that don't match (Core.findMatch on the row's own text, 1661), highlights the letters (1666) and writes "3 of 41"
 * (of the rows the screen's other filters left, 1667). Typing never redraws the page (R-38): only the rows change.
 * What you typed is App.tmp.find[id]: kept while you move around, gone on a reload (1665). */
const FIND = {
  q(id) { return ((App.tmp.find || {})[id]) || ''; },
  box(id, noun, o) {
    o = o || {}; const q = FIND.q(id);
    return '<div class="findbar" data-findbar="' + esc(id) + '"><label class="search find-box"><span class="sr">Find ' + esc(noun) + '</span>' + icon('search', 'ico-sm') +
      '<input class="inp sm" type="search" autocomplete="off" spellcheck="false" placeholder="Find ' + esc(noun) + '…" value="' + esc(q) + '" data-find="' + esc(id) + '" data-fid="find-' + esc(id) + '" aria-label="Find ' + esc(noun) + '"></label>' +
      '<button class="icon-btn find-x" data-find-clear="' + esc(id) + '" aria-label="Clear Find"' + (q ? '' : ' hidden') + '>' + icon('x') + '</button><span class="find-n muted" data-find-n="' + esc(id) + '" aria-live="polite"></span></div>';
  },
  /** A row's words as you see them (1661): its text (not a dropdown's other choices), what's typed in its boxes, each dropdown's pick; or the view's own data-find-text. */
  text(row) {
    if (row.dataset.findText) return row.dataset.findText;
    const out = [], walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest('select, option, datalist, script, style, .sr') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    while (walk.nextNode()) out.push(walk.currentNode.nodeValue);
    row.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea').forEach(i => { if (i.value) out.push(i.value); });
    row.querySelectorAll('select').forEach(x => { const o = x.options[x.selectedIndex]; if (o && o.value) out.push(o.textContent); });
    return out.join(' ');
  },
  rows(scope) { const own = scope.querySelectorAll('[data-find-row]'); return Array.from(own.length ? own : scope.querySelectorAll('tbody > tr')).filter(r => !r.querySelector(':scope > td.empty') && !r.classList.contains('tot') && !r.hasAttribute('data-find-follow')); },  // bug-check: not the "Nobody matches" row, a totals row or a row that follows its event
  unmark(row) { row.querySelectorAll('mark.find-hit').forEach(m => { const t = document.createTextNode(m.textContent); m.replaceWith(t); }); row.normalize(); },
  mark(row, words) {
    const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest('button.icon-btn, select, option, datalist, script, style, input, textarea, .sr') && n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(n => {
      const sp = C.findSpans(n.nodeValue, words); if (!sp.length) return;
      const f = document.createDocumentFragment(); let at = 0;
      sp.forEach(([a, b]) => { if (a > at) f.appendChild(document.createTextNode(n.nodeValue.slice(at, a))); const m = document.createElement('mark'); m.className = 'find-hit'; m.textContent = n.nodeValue.slice(a, b); f.appendChild(m); at = b; });
      if (at < n.nodeValue.length) f.appendChild(document.createTextNode(n.nodeValue.slice(at)));
      n.replaceWith(f);
    });
  },
  apply(id) {
    const ids = id ? [id] : Array.from(new Set($$('[data-find-scope]').map(x => x.dataset.findScope)));
    ids.forEach(k => {
      const words = C.findWords(FIND.q(k)), scopes = $$('[data-find-scope="' + H.css(k) + '"]'); let all = 0, shown = 0;
      scopes.forEach(sc => FIND.rows(sc).forEach(r => {
        FIND.unmark(r); all++;
        const hit = !words.length || C.findMatch(FIND.text(r), words);
        r.classList.toggle('find-out', !hit); if (hit) { shown++; if (words.length) FIND.mark(r, words); }
      }));
      scopes.forEach(sc => sc.querySelectorAll('[data-find-group]').forEach(g => { g.classList.toggle('find-out', !!words.length && !FIND.rows(g).some(r => !r.classList.contains('find-out'))); }));  // a group inside the list (a To-do heading)
      scopes.forEach(sc => sc.querySelectorAll('[data-find-follow]').forEach(f => { let p = f.previousElementSibling; while (p && p.hasAttribute('data-find-follow')) p = p.previousElementSibling; f.classList.toggle('find-out', !!(p && p.classList.contains('find-out'))); }));  // a shift row goes with its event (Events › Grid)
      scopes.forEach(sc => sc.querySelectorAll('[data-find-lead]').forEach(f => { let n = f.nextElementSibling, any = false; while (n && !n.hasAttribute('data-find-lead')) { if (n.hasAttribute('data-find-row') && !n.classList.contains('find-out')) { any = true; break; } n = n.nextElementSibling; } f.classList.toggle('find-out', !!words.length && !any); }));  // R-179 part 2: a band line goes with the rows under it, up to the next one
      scopes.forEach(sc => sc.classList.toggle('find-on', !!words.length));  // rows past "Show all" show while Find has words (Tell people › Sent)
      $$('[data-find-group]').forEach(g => { const inner = Array.from(g.querySelectorAll('[data-find-scope="' + H.css(k) + '"]')); if (!inner.length) return; g.classList.toggle('find-out', !!words.length && !inner.some(sc => FIND.rows(sc).some(r => !r.classList.contains('find-out')))); });  // a day or a group with nothing left hides too
      const n = $('[data-find-n="' + H.css(k) + '"]'); if (n) n.textContent = words.length && all ? shown + ' of ' + all : '';
      const x = $('[data-find-clear="' + H.css(k) + '"]'); if (x) x.hidden = !FIND.q(k);
      // bug-check: after the last list (outside any group Find can hide), and only when there was something to find in
      const lastSc = scopes[scopes.length - 1]; let anchor = lastSc || null; for (let g = anchor && anchor.parentElement ? anchor.parentElement.closest('[data-find-group]') : null; g; g = g.parentElement ? g.parentElement.closest('[data-find-group]') : null) anchor = g;
      let none = $('.find-none[data-find-none="' + H.css(k) + '"]');
      if (anchor && words.length && all && !shown) { if (!none) { none = document.createElement('p'); none.className = 'find-none muted'; none.dataset.findNone = k; } if (none.previousElementSibling !== anchor) anchor.insertAdjacentElement('afterend', none); none.textContent = 'Nothing matches “' + FIND.q(k) + '”.'; }
      else if (none) none.remove();
    });
  },
  /** Which rows Find hides on screen now, by a data attribute (bulk actions act only on what shows: "Select all shown"). */
  /** What Find hides, then shows: "Select all shown" and the group ticks act on what you can see. */
  hidden(id, attr) { const out = {}; $$('[data-find-scope="' + H.css(id) + '"]').forEach(sc => FIND.rows(sc).forEach(r => { if (r.classList.contains('find-out')) { const el = r.dataset[attr] !== undefined ? r : r.querySelector('[data-' + attr.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ']'); if (el && el.dataset[attr]) out[el.dataset[attr]] = 1; } })); return out; },
  set(id, v) { App.tmp.find = App.tmp.find || {}; App.tmp.find[id] = v; FIND.apply(id); if (FIND.after[id]) FIND.after[id](); },
  /** 2.111.1 (backlog B-23, 2487): a list's own step after typing in its Find (Hiring › Applicants unticks the rows Find hides). */
  after: {},
  /** Start a list with no Find (Count, a kit's link, Clear): the box empties on the next draw. */
  clear(id) { if (App.tmp.find) delete App.tmp.find[id]; },
  /** 1662: / puts you in this screen's Find box (Setup: Find a setting; Schedule: the student search, as before). */
  focus() {
    const vis = e => e && e.offsetParent !== null;
    const box = $$('#main input[data-find]').find(vis) || (vis($('#setFind')) ? $('#setFind') : null) || (vis($('#poolSearch')) ? $('#poolSearch') : null);
    if (!box) return false; box.focus(); box.select && box.select(); return true;
  },
  /** 1664: Enter opens the first row that shows: its double-click, else its first link or button. */
  open(id) {
    const r = $$('[data-find-scope="' + H.css(id) + '"]').map(sc => FIND.rows(sc).find(x => !x.classList.contains('find-out'))).filter(Boolean)[0]; if (!r) return;
    const t = r.matches('[data-dbl]') ? r : r.querySelector('[data-dbl]');
    if (t && Act[t.dataset.dbl]) { Act[t.dataset.dbl]({ dataset: Object.assign({}, t.dataset) }); return; }
    const b = r.querySelector('.namebtn'); if (b) b.click(); else if (r.dataset.act && r.matches('tr, .h-pcard, .ec-chip, .hc-chip')) r.click();  // verify: never a Copy, Email or fold button
  }
};
document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('input[data-find]')) FIND.set(t.dataset.find, t.value); });  // bug-check: other buttons use data-find for Find a setting's words
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.matches || !t.matches('input[data-find]')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (t.value) { t.value = ''; FIND.set(t.dataset.find, ''); } else t.blur(); }
  else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); FIND.open(t.dataset.find); }
}, true);
document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-find-clear]'); if (!b) return; e.preventDefault(); const id = b.dataset.findClear, i = $('[data-find="' + H.css(id) + '"]'); if (i) { i.value = ''; i.focus(); } FIND.set(id, ''); });
// 2.117.0 (R-131, decision 2830): half a second's rest of the mouse on the save chip lists what's waiting; leaving the chip and the list
// closes a list the mouse opened (a short grace, so the mouse can cross the gap between them).
document.addEventListener('mouseover', e => {
  const t = e.target && e.target.closest ? e.target : null; if (!t) return;
  const chip = t.closest('.save-list'), pop = $('#pop'), inPend = pop && pop.contains(t) && pop.querySelector('.pend-pop');
  if (chip || inPend) clearTimeout(UI._pendLeave);
  // bug-check: a rest never replaces another pop the owner opened on purpose
  if (chip && !pop) { clearTimeout(UI._pendHover); UI._pendHover = setTimeout(() => { if (!$('#pop') && document.body.contains(chip) && chip.matches(':hover')) UI.pendingPop(chip, true); }, 500); }
});
document.addEventListener('mouseout', e => {
  const t = e.target && e.target.closest ? e.target : null; if (!t) return;
  const to = e.relatedTarget, pop = $('#pop'), into = el => !!(el && el.closest && (el.closest('.save-list') || (pop && pop.contains(el))));
  if (t.closest('.save-list') && !into(to)) clearTimeout(UI._pendHover);
  if ((t.closest('.save-list') || (pop && pop.contains(t))) && !into(to)) {
    clearTimeout(UI._pendLeave);
    UI._pendLeave = setTimeout(() => { const p = $('#pop'), pp = p && p.querySelector('.pend-pop'); if (pp && pp.dataset.byMouse && !p.matches(':hover') && !($('.save-list') && $('.save-list').matches(':hover'))) UI.closePop(); }, 250);
  }
});
window.addEventListener('scroll', () => PINHEAD.run(), { passive: true });
window.addEventListener('resize', () => PINHEAD.run());
document.addEventListener('contextmenu', e => { if (DBL.timer || DBL.held || performance.now() < DBL.swallowUntil) { if (DBL.target(e.target)) e.preventDefault(); } }, true);

/* ================================================================ events */
function closestAct(el, attr) { while (el && el !== document) { if (el.dataset && el.dataset[attr]) return el; el = el.parentNode; } return null; }
document.addEventListener('click', e => {
  const pop = $('#pop');
  // 2.117.0 (R-131): a click on the save chip while its list is open closes it (opened by a click) or keeps it (opened by the mouse's rest)
  const pend = pop && pop.querySelector('.pend-pop'); UI._pendClick = pend && e.target.closest && e.target.closest('.save-list') ? (pend.dataset.byMouse ? 'mouse' : 'click') : '';
  if (pop && !pop.contains(e.target)) UI.closePop();
  const el = closestAct(e.target, 'act'); if (!el || el.disabled) return;
  const fn = Act[el.dataset.act]; if (!fn) return;
  e.preventDefault();
  if (fn !== Act.go) UI.flashing = null;  // you moved on: an earlier green outline doesn't come back on the next redraw
  if (App.readOnly() && EDIT_ACTS.has(el.dataset.act)) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); return; }
  BUSY.watch(el, fn(el, e));  // Q-016: a job that waits shows it on its button
});
document.addEventListener('pointerdown', () => { UI.pointerDown = true; UI.inputKind = 'pointer'; }, true);
document.addEventListener('keydown', e => { if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) UI.inputKind = 'key'; }, true);  // 2.100.0 (R-142): UI.flash jumps after a key, glides after a click
const releasePointer = () => { if (!UI.pointerDown) return; UI.pointerDown = false; if (UI.deferred) { UI.deferred = false; setTimeout(() => UI.render(), 0); } };
document.addEventListener('pointerup', releasePointer, true);
document.addEventListener('pointercancel', releasePointer, true);
document.addEventListener('dragend', releasePointer, true);
['contextmenu', 'visibilitychange'].forEach(t => document.addEventListener(t, releasePointer, true));
window.addEventListener('blur', e => { if (e.target === window) releasePointer(); }, true);  // 2.47.0 bug-check: only the window losing focus; a box's blur (heard here in capture) let a redraw replace the button being clicked
/** 2.36.0 (R-49): Chrome sends a date box's change as soon as the year has one digit (0002), and the redraw put the cursor
 * back on the month. A date you are typing saves when you leave the box; a year that isn't four digits is marked, not saved.
 * A date picked from the calendar saves at once. Returns true when the change waits. */
UI.holdDate = (el, e) => {
  if (!el || el.type !== 'date' || el.dataset.change === 'evField' || e.target !== el) return false;
  const y = Number(String(el.value || '').slice(0, 4)), typing = el._typedAt && performance.now() - el._typedAt < 4000;
  const inBox = document.activeElement === el || (el.matches && el.matches(':focus-within'));  // bug-check: between the month, day and year parts Chrome reports BODY as focused
  if (!(inBox && (typing || (el.value && y < 1900)))) return false;
  if (!el._dateHold) {
    el._dateHold = true;
    el.addEventListener('blur', () => {
      el._dateHold = false; el._typedAt = 0; if (!el.isConnected) return;
      const yy = Number(String(el.value || '').slice(0, 4));
      if (el.value && (yy < 1900 || yy > 2200)) { el.setAttribute('aria-invalid', 'true'); UI.toast('That year doesn’t look right (' + String(el.value).slice(0, 4) + '). Type all four digits.', 'err', 7000); return; }
      el.removeAttribute('aria-invalid'); setTimeout(() => { if (el.isConnected) Act[el.dataset.change](el, e); }, 0);  // bug-check: after focus has moved on, so the redraw doesn't pull it back
    }, { once: true });
  }
  return true;
};
document.addEventListener('keydown', e => { const t = e.target; if (t && /^(date|time|datetime-local)$/.test(t.type) && (e.key.length === 1 || /^(Arrow|Backspace|Delete)/.test(e.key))) t._typedAt = performance.now(); }, true);
/** 2.52.0 (his note, decision 1531): a box marked data-hold (Events' dates and times, Crew call, Crew done) saves when you leave it or
 * press Enter, never while you're still in it: Chrome sends a change as each part of a time fills, and the save's toast and redraw cut in. */
UI.holdTyped = (el, e) => {
  if (!el || !el.dataset || !el.dataset.hold || e.target !== el || el._holdGo) return false;
  const typing = el._typedAt && performance.now() - el._typedAt < 4000;
  const inBox = document.activeElement === el || (el.matches && el.matches(':focus-within')) || (typing && document.activeElement === document.body);  // between a time's parts Chrome reports BODY as focused
  if (!inBox) return false;
  if (!el._holdWait) {
    el._holdWait = true;
    const key = k => { if (k.key === 'Enter' && !el.classList.contains('cell-box')) { k.preventDefault(); el.blur(); } };  // R-136 part 5: a cell's Enter keeps it and goes down (CELL)
    const go = () => {
      el.removeEventListener('blur', go); el.removeEventListener('keydown', key); el._holdWait = false; el._typedAt = 0;
      if (!el.isConnected || el.value === el.defaultValue) return;
      setTimeout(() => { if (!el.isConnected) return; el._holdGo = true; try { el.dispatchEvent(new Event('change', { bubbles: true })); } finally { el._holdGo = false; } }, 0);  // after focus has moved on
    };
    el.addEventListener('blur', go); el.addEventListener('keydown', key);
  }
  return true;
};
document.addEventListener('change', e => {
  const el = closestAct(e.target, 'change'); if (!el || !Act[el.dataset.change]) return;
  if (App.readOnly() && EDIT_ACTS.has(el.dataset.change)) { UI.toast('This school year is closed. Switch to ' + App.boot.activeYear + ' to edit.', 'err'); UI.render(true); return; }
  if (UI.holdTyped(el, e) || UI.holdDate(el, e)) return;
  if (el._closing) return;  // R-136 part 3: a cell's box put back with Esc: the browser may still send a change as it goes (Events › Grid redrew and lost the highlight)
  if (UI.changeTurn === el && el._handled === el.value) return;  // R-136 part 2 bug-check: a redraw inside its own handler (a refusal) blurs the box, and the browser sends the same change again: once is enough
  UI.changeTurn = el; el._handled = el.value; try { Act[el.dataset.change](el, e); } finally { UI.changeTurn = null; }  // 2.47.0 bug-check: a redraw inside it doesn't keep the text it just refused
});
let inputTimer = null;
/** 2.32.0 bug-check: a pick made before the typing timer fires (Enter in Find a setting) drops that pending update. */
UI.dropTyping = () => { clearTimeout(inputTimer); inputTimer = null; };
document.addEventListener('input', e => {
  const el = closestAct(e.target, 'input'); if (!el || !Act[el.dataset.input]) return;
  UI.lastInput = { el, at: performance.now() };
  clearTimeout(inputTimer); inputTimer = setTimeout(() => { UI.inputTurn = el; try { Act[el.dataset.input](el, e); } finally { UI.inputTurn = null; } }, el.type === 'search' ? 60 : 120);  // 2.32.0 (R-38): searches answer sooner
});
document.addEventListener('dragstart', e => {
  const el = closestAct(e.target, 'drag'); if (!el) return;
  App.drag = { student: el.dataset.drag, shift: el.dataset.shift || '', role: el.dataset.role || '' };
  try { e.dataTransfer.setData('text/plain', el.dataset.drag); e.dataTransfer.effectAllowed = 'move'; } catch (x) { /* old browsers */ }
});
document.addEventListener('dragend', () => { App.drag = null; $$('.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => {
  const el = closestAct(e.target, 'drop'); if (!el || !App.drag) return;
  if (el.dataset.drop === 'pool' && !App.drag.role) return;
  e.preventDefault(); if (!el.classList.contains('over')) { $$('.over').forEach(x => x.classList.remove('over')); el.classList.add('over'); }
});
document.addEventListener('dragleave', e => { const el = closestAct(e.target, 'drop'); if (el && !el.contains(e.relatedTarget)) el.classList.remove('over'); });
document.addEventListener('drop', e => {
  const el = closestAct(e.target, 'drop'); if (!el || !App.drag) return;
  e.preventDefault(); el.classList.remove('over');
  const d = App.drag; App.drag = null;
  if (App.readOnly()) { UI.toast('This school year is closed.', 'err'); return; }
  if (Act['drop_' + el.dataset.drop]) Act['drop_' + el.dataset.drop](el, d);
});
// Where focus was heading when a field lost it (see UI.render: a save on blur re-renders the page mid-move).
document.addEventListener('focusout', e => { UI.goingTo = e.relatedTarget || null; UI.leftAt = Date.now(); }, true);
// 2.19.1 (QA): Tab in a box that saves when you leave it: note where the Tab is going before the redraw replaces it (Events › Grid has its own).
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey || !t || !t.closest || !t.closest('#main') || t.closest('.eg-tbl')) return;
  if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !(t.dataset.change || t.dataset.input) || t.type === 'checkbox' || t.type === 'radio') return;
  const all = $$('a[href], button, input, select, textarea, [tabindex]').filter(x => !x.disabled && x.tabIndex >= 0 && x.type !== 'hidden' && (x.offsetWidth || x.offsetHeight || x.getClientRects().length));
  const nx = all[all.indexOf(t) + (e.shiftKey ? -1 : 1)]; if (!nx) return;
  const ks = x => x.closest(UI.KEEP_IN) ? x.tagName + '|' + (x.type || '') + '|' + Object.keys(x.dataset).filter(k => k !== 'pending').sort().map(k => k + '=' + x.dataset[k]).join('&') + '|' + (x.getAttribute('aria-label') || '') : '';
  UI.tabbing = { from: t, at: performance.now(), to: { fid: nx.dataset.fid || '', sig: nx.dataset.fid ? '' : ks(nx) } };
}, true);
document.addEventListener('keydown', e => {
  const mod = e.ctrlKey || e.metaKey, tagName = (e.target.tagName || '').toLowerCase();
  const typing = tagName === 'textarea' || (tagName === 'input' && !/^(checkbox|radio|button)$/i.test(e.target.type || '')) || (tagName === 'select' && !mod);
  // Shift+Enter on a name or row does what double-click does (2.9.0).
  if (e.key === 'Enter' && e.shiftKey && !mod && !e.altKey && !e.isComposing && !$('#overlay')) {
    const el = DBL.target(e.target); if (el) { e.preventDefault(); DBL.run(Object.assign({}, el.dataset)); return; }
  }
  if (e.key === 'Enter' && !e.shiftKey && !mod && !e.isComposing) {
    const t = e.target;
    // data-enter: Enter in this field runs an action (e.g. "Add" rows); in a dialog, Enter presses its main button.
    if (t.dataset && t.dataset.enter && Act[t.dataset.enter]) { e.preventDefault(); if (!(App.readOnly() && EDIT_ACTS.has(t.dataset.enter))) Act[t.dataset.enter](t); return; }
    if (tagName === 'input' && t.closest && t.closest('#overlay') && !/^(checkbox|radio|button)$/i.test(t.type || '')) {
      // Commit the field being typed in first (its change handler), then press the button.
      const b = $('#overlay .modal-f .btn.primary'); if (b && !b.disabled) { e.preventDefault(); if (t.dataset.change) t.dispatchEvent(new Event('change', { bubbles: true })); b.click(); return; }
    }
  }
  if (SIDE.open && $('#overlay')) SIDE.hide(true, false);  // bug-check: a window opened over the menu (a result arriving): the menu closes, the window has the keys
  if (SIDE.open) {  // 2.102.0 (R-121): while the side menu is open, Esc, Alt+M and the arrows are its own
    if (e.key === 'Escape' || (e.altKey && e.code === 'KeyM')) { e.preventDefault(); SIDE.hide(true, true); return; }
    if (/^(ArrowUp|ArrowDown|Home|End|Tab)$/.test(e.key)) { SIDE.key(e); return; }
    if (e.altKey && /^[0-9]$/.test(e.key)) SIDE.hide(true, false);
  }
  // 2.106.0 (R-123 part 2): a pick list in a pop (the When pick): ↑ ↓ Home End move between its choices; Enter presses the one you're on.
  if (/^(ArrowUp|ArrowDown|Home|End)$/.test(e.key) && $('#pop [data-pop-arrows]') && $('#pop').contains(document.activeElement)) {
    const it = $$('#pop [data-pop-arrows] button.opt:not([disabled])'), k = it.indexOf(document.activeElement);
    if (it.length) { e.preventDefault(); const j = e.key === 'Home' ? 0 : e.key === 'End' ? it.length - 1 : e.key === 'ArrowDown' ? (k < 0 ? 0 : Math.min(it.length - 1, k + 1)) : (k < 0 ? it.length - 1 : Math.max(0, k - 1)); it[j].focus(); it[j].scrollIntoView({ block: 'nearest' }); return; }
  }
  // Row 25 part 1 (Help, his Nov 23 Keep on 3960): F1 opens or closes this screen's Help anywhere but under a window; Esc closes an open
  // Help panel before anything else on the page (a pop or a window still closes first).
  if (e.key === 'F1' && !mod && !$('#overlay') && typeof HELP !== 'undefined') { e.preventDefault(); if (SIDE.open) SIDE.hide(true, false); Act.help(null, true); return; }  // bug-check: the side menu closes first (Help would open under its scrim)
  if (e.key === 'Escape' && typeof HELP !== 'undefined' && HELP.open && !$('#pop') && !$('#overlay') && !(typing && !HELP.el().contains(e.target))) { e.preventDefault(); HELP.hide(true, true); return; }
  if (e.key === 'Escape') { if ($('#pop')) { UI.closePop(true); return; } if ($('#overlay')) { if ($('#overlay').dataset.sticky) { UI.escSticky(); return; } UI.closeModal(); return; } if (!typing && App.ui.tab === 'e-hype' && App.tmp.hpOpen) { HYPEP.close(); return; } if (!typing && App.ui.tab === 'e-byevent' && (PBS.on() ? PBS.esc() : BYEV.esc())) return; /* Q-150: the Media Organizer's Sort by playback is Playback Systems' */ /* Q-074: Esc lets go of pressed media, then closes the open panel */ /* Q-073 part 5: Esc lets go of the media you pressed */ if (App.ui.sel && !typing) { App.ui.sel = ''; UI.render(); return; } if (!typing && !mod && UI.face() === 'set' && !(e.target.closest && e.target.closest('.set-res'))) { e.preventDefault(); SETBACK.go(); } return; }  // R-162: Esc in Settings = ← Back to … (bug-check: not on a Find a setting result, whose Esc goes back to its box)
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); App.save(); return; }
  // backlog B-13: Ctrl+Z (Ctrl+Y) in a table cell you opened but haven't typed in undoes (redoes) the app's last change, as on the closed cell;
  // once you've typed, the box's own undo takes your typing back first (R-171)
  if (mod && /^[zy]$/i.test(e.key) && !e.altKey && !$('#overlay') && e.target && e.target.classList && e.target.classList.contains('cell-box') && CELL.val(e.target) === e.target._was) {
    e.preventDefault(); const c = e.target.closest('.cell'); CELL.close(c); if (c && c.isConnected) c.focus();
    if (e.key.toLowerCase() === 'y' || e.shiftKey) Store.redoStep(); else Store.undoStep(); return;
  }
  if (mod && $('#overlay') && /^[zy]$/i.test(e.key)) { if (!typing) e.preventDefault(); return; }  // a dialog is open: undo would change what's behind it (R-171: in a text box, the browser's own undo of your typing still works)
  if (mod && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) Store.redoStep(); else Store.undoStep(); return; }
  if (mod && !typing && e.key.toLowerCase() === 'y') { e.preventDefault(); Store.redoStep(); return; }
  if (typing || mod || $('#overlay')) return;
  if (e.altKey && e.code === 'KeyM') { e.preventDefault(); SIDE.show(true); return; }  // 2.102.0 (R-121, 2577): the side menu, at once
  if (e.altKey && e.key === '0') { e.preventDefault(); Act.mode({ dataset: { v: 'home' } }); return; }  // 2.20.0: Home from anywhere
  if (e.altKey && /^[1-9]$/.test(e.key) && UI.shownTabs()[+e.key - 1]) { e.preventDefault(); Act.tab({ dataset: { tab: UI.shownTabs()[+e.key - 1][0] } }); return; }  // 2.88.0: the tabs on screen (Settings' groups inside Settings)
  if (App.ui.tab === 'schedule' && App.ui.schedView !== 'month' && (e.key === '[' || e.key === ']')) { e.preventDefault(); Act.shiftStep({ dataset: { dir: e.key === '[' ? -1 : 1 } }); return; }
  // 2.95.3 (R-119 #7, 2454): Events › List with an event open: [ and ] open the one before or after it in the list on screen (they stop at the ends, as Schedule does)
  if (App.ui.tab === 'events' && App.ui.evView === 'list' && (e.key === '[' || e.key === ']')) {
    const l = Array.from(document.querySelectorAll('#main .ev-item[data-event]')), i = l.findIndex(b => b.classList.contains('on')), nx = i < 0 ? null : l[i + (e.key === '[' ? -1 : 1)];
    if (i >= 0) e.preventDefault();
    if (nx) { Act.pickEvent(nx); const b = document.querySelector('#main .ev-item.on'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); }
    return;
  }
  if (e.key === '/' && FIND.focus()) { e.preventDefault(); return; }  // 2.59.0 (R-81, 1662): this screen's Find box
  if ((e.key === 'n' || e.key === 'N') && !e.altKey && !e.shiftKey && App.M && !App.readOnly() && typeof NOTE !== 'undefined') { e.preventDefault(); Act.noteNew(); return; }  // R-165 part 1 (2913): N writes a note
  if ((e.key === 'b' || e.key === 'B') && !e.altKey && !e.shiftKey && typeof BUG !== 'undefined') { e.preventDefault(); Act.bugReport(); return; }  // R-175 (3280): B reports a bug
  if (e.key === '?') { e.preventDefault(); Act.shortcuts(); }
});
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (Nav.restoring || Nav.loading || !App.M || t === App.ui.tab) return;
  // B-12: the address typed in the bar is already a step of Back, so the screen it opens replaces it (not a second step), and an old
  // place (Crews › Export, an Overview) opens its new one and the bar names that.
  if (t === 'export') { Nav.typed = true; UI.goTo({ tab: 'export', ui: { exportView: App.ui.exportView } }); return; }  // 2.84.0: an old bookmark
  if (MOVED.OVERVIEW_TO[t]) { const x = MOVED.overviewTo(t); Nav.typed = true; UI.goTo({ tab: x.tab, to: x.to }); return; }
  if (t === 'e-engine') { Nav.typed = true; UI.goTo({ tab: 'hm-settings', ui: { hmSet: 'playback' } }); return; }  // Q-077: Library › Engine is Settings › General › Playback Systems
  if (t === 'e-pbs') { Nav.typed = true; UI.goTo({ tab: 'e-byevent', ui: { byevSort: 'playback' } }); return; }  // Q-150: Playback Systems is the Media Organizer's Sort by playback
  if (t === 'board') { Nav.typed = true; UI.goTo({ tab: 'board' }); return; }  // Q-172: Library › Board is in the Media Router
  if (UI.allTabs().some(x => x[0] === t)) { Nav.typed = true; UI.setMode(UI.modeOf(t)); App.ui.tab = t; App.persistUI(); UI.render(); } });

/* ================================================================ Back and Forward (2.9.1)
 * Every change of screen (tab, sub-view, the shift, event, student or application you're looking at, the month) is a
 * step in the browser's history, so the browser's Back and Forward buttons (and a mouse's back button, Alt+←) move
 * through the app. In Apps Script the page sits inside Google's frame, so it uses google.script.history; the preview
 * uses the normal history. Your unsaved edits stay as they are: Back only changes what you're looking at. */
/* What makes a screen on each tab (QA 2.9.1: only these are steps, so a data change elsewhere never adds one). */
const NAV_TAB_KEYS = { game: [], 'v-items': ['invItem'], 'v-repairs': [], 'v-setup': [], home: ['month', 'hcView', 'hcMonth', 'hcWeek'], schedule: ['month', 'schedView', 'shiftKey'], availability: ['month', 'availView'], events: ['month', 'eventScope', 'eventKey', 'evView', 'evTab', 'calView', 'calMonth', 'calWeek'],
  people: ['peopleView', 'personKey'], tell: ['month', 'tellStep'], files: ['month', 'filesView'], trips: ['month', 'ftScope'], setup: ['setupView', 'sponsorKey'], 'e-sponsors': ['sponsorKey'], 'e-schools': ['schShow', 'schPick', 'schChip', 'schOpen'], 'e-library': ['libGroup', 'libKind', 'libMade', 'libF'], 'e-byevent': ['byevSort', 'byevPath', 'byevGame', 'byevPast', 'pbsVenue', 'pbsSys', 'pbsGame', 'pbsHide'], 'h-season': [], 'h-applicants': ['hView', 'hPaper', 'hPaperView'],
  'h-interviews': ['iView', 'iWeek', 'iSlot'], 'h-references': ['rView'], 'h-offers': ['oView'], 'h-setup': ['hSetup'],
  'i-games': ['month', 'eventScope', 'eventKey', 'evView', 'evTab', 'calView', 'calMonth', 'calWeek'], 'i-signups': [], 'i-equipment': [], 'i-students': [], 'i-setup': ['iSetup'], 'hm-students': [], 'hm-contacts': ['ctFor'], 'hm-settings': ['hmSet'], 'k-setup': [], 'k-checks': [], 'k-weeks': ['hrsWho', 'hrsSel', 'hrsWeek'], 'k-events': [], 'k-report': ['hoursScope', 'hrMonth'], 'k-import': [] };
/** R-163 (row 9t): What's new. WHATS_NEW is the newest 30 versions in his words (tools/whats_new.js puts it in the page from
 * docs/CHANGELOG.md's "For you:" lines). What this computer has seen is one version in localStorage (piraiders.whatsnew.seen): the
 * note on Today shows what came since (Core.whatsNewSince) until he closes it or opens What's new. */
const WHATSNEW = {
  KEY: 'piraiders.whatsnew.seen',
  list() { return typeof WHATS_NEW !== 'undefined' && Array.isArray(WHATS_NEW) ? WHATS_NEW : []; },
  running() { return String((App.boot && App.boot.version) || C.VERSION); },
  seen() { try { return localStorage.getItem(this.KEY) || ''; } catch (e) { return ''; } },
  markSeen() { App.tmp.whatsNewDone = true; try { localStorage.setItem(this.KEY, this.running()); } catch (e) { /* storage unavailable: the note stays closed for this visit */ } },
  /** The versions the note tells about (none once closed this visit). The seen version is read once per visit, so the note's
   * words don't change under him while he is here. */
  items() {
    if (App.tmp.whatsNewDone) return [];
    if (App.tmp.whatsNewFrom === undefined) App.tmp.whatsNewFrom = this.seen();
    return C.whatsNewSince(this.list(), App.tmp.whatsNewFrom, this.running());
  },
  /** The note on Today (DESIGN.md › Note look: grey, nothing to do): one line, What's new, and × to close it. */
  note() {
    const it = this.items(); if (!it.length) return '';
    return '<div class="note row whatsnew-note" role="status" data-fid="whatsnew-note"><span class="grow">' + esc(C.whatsNewNote(it, this.list(), App.tmp.whatsNewFrom)) + ' ' +
      '<button class="linkish" data-act="whatsNew">What’s new</button></span>' +
      '<button class="icon-btn" data-act="whatsNewClose" aria-label="Close this note" title="Close this note">' + icon('x') + '</button></div>';
  }
};
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.setMore === 'upd-whatsnew' && d.open && !(typeof SetFind !== 'undefined' && SetFind.building)) WHATSNEW.markSeen(); }, true);
/** 2.102.0 (R-121 part 1, decisions 2575–2580, 2586, 2587): the side menu. ☰ in the bar opens it over the page with the page dimmed; a
 * pick, Esc, ☰ again or a click on the dimmed page closes it. Work: Today, Crews, Events, Independent; Running the program: Hiring,
 * Inventory, People; Settings at its foot. It slides (DESIGN.md › 9. Motion: --ease-drawer, --dur-3 in, --dur-2 out); by Alt+M or Esc it
 * is there or gone at once (html.menu-key). Closed, it is inert (no Tab stop, no click). */
/** R-164 part 2 (decisions 3695–3698): ON AIR's live parts. Who is live is Core's rule (C.liveEvents: a crew event today between its crew
 * call and done time); this only draws it. In ON AIR the masthead's dot becomes the sign; a minute check flips the sign in place (so its
 * glow fades on or off once) and redraws the page only when the live events change. Standard: nothing here draws, no timer runs. */
const ONAIR = {
  on() { return App.ui.look === 'onair'; },
  /** The live events now (keys), '' outside ON AIR. */
  live() {  // bug-check: worked out once per model and minute, not once per row
    if (!this.on() || !App.M) return [];
    const t = App.now().slice(0, 16);
    if (this.memo && this.memo.M === App.M && this.memo.t === t) return this.memo.evs;
    this.memo = { M: App.M, t, evs: C.liveEvents(App.M, t) }; return this.memo.evs;
  },
  isLive(ev) { return !!ev && this.live().some(x => x.key === ev.key); },
  /** The ON AIR · UNDER WAY tag beside a running event's name, '' otherwise (and always in Standard). */
  tag(ev) { return this.isLive(ev) ? '<span class="tag onair-tag" data-fid="onair-tag"><span>ON AIR ·</span> <span>UNDER WAY</span></span>' : ''; },
  label(evs) { return evs.length ? 'On air: ' + evs.map(e => e.name).join(', ') : 'Off air: no crew event under way'; },
  /** The sign in the masthead (in the dot's place). */
  sign() { const evs = this.live(); this.was = evs.map(e => e.key).join(','); return '<span class="onair-sign' + (evs.length ? ' lit' : '') + '" role="img" data-fid="onair-sign" aria-label="' + esc(this.label(evs)) + '" title="' + esc(this.label(evs)) + '">On air</span>'; },
  /** Once a minute while ON AIR is on: the sign changes in place at crew call and done time; the page redraws then for the tags. */
  watch() {
    if (!this.on()) { clearInterval(this.iv); this.iv = null; return; }
    if (this.iv) return;
    this.iv = setInterval(() => this.check(), 60000);
  },
  /** The minute check: the live events changed → the sign flips in place (its glow fades once), then the page redraws for the tags. */
  check() {
    if (!this.on()) { clearInterval(this.iv); this.iv = null; return false; }
    const evs = this.live(), k = evs.map(e => e.key).join(',');
    if (k === this.was) return false;
    this.was = k;
    const el = document.querySelector('.onair-sign');
    if (el) { el.classList.toggle('lit', !!evs.length); el.setAttribute('aria-label', this.label(evs)); el.title = this.label(evs); }
    setTimeout(() => { if (!document.querySelector('#overlay')) UI.render(); }, 400);  // after the glow's fade (--dur-3), for the tags
    return true;
  }
};
const SIDE = {
  open: false,
  NAMES: { home: 'Today', game: 'Game day', sched: 'Crews', hours: 'Hours', evt: 'Events', pbs: 'Media Router', lib: 'Library', hype: 'Hype videos', spon: 'Sponsors', trip: 'Field trips', ind: 'Independent', hire: 'Hiring', inv: 'Inventory', ppl: 'People', extra: 'Extras', set: 'Settings' },
  name(f) { return this.NAMES[f] || 'Menu'; },
  /** The menu's buttons (renderMast calls it on every redraw, so the counts and the current workspace follow). The workspace buttons keep
   * their 2.88.0 parts (.mode-sw, data-act="mode", data-v, aria-pressed), so every old way of pressing one still lands. */
  draw(face, nb, ready) {
    const nav = $('#sideMenu'); if (!nav) return;
    const had = nav.contains(document.activeElement) ? (document.activeElement.dataset.v || 'close') : '';  // bug-check: the ✕ keeps the cursor too
    const item = (v, ico, count) => '<button class="side-item' + (face === v ? ' on' : '') + '" data-act="mode" data-v="' + esc(v) + '" aria-pressed="' + (face === v) + '"' + (face === v ? ' aria-current="page"' : '') + '>' +
      icon(ico, 'ico-sm') + '<span class="mode-l">' + esc(this.name(v)) + '</span>' + (count || '') + '</button>';
    nav.innerHTML = '<div class="side-head"><span class="brand-name">' + esc(App.M.settings['Program Name'] || 'PiRaiders') + '</span>' +
        '<button class="icon-btn" data-act="menu" aria-label="Close the menu (Esc)" title="Close (Esc)">' + icon('x') + '</button></div>' +
      '<div class="mode-sw" role="group" aria-label="Workspaces">' +
        '<div class="side-group">Work</div>' +
        item('home', 'home', nb('', face === 'home')) + item('game', 'stadium', '') + item('sched', 'rows', nb('crew', face === 'sched')) + item('evt', 'cal', '') +
        item('pbs', 'pbs', '') + item('lib', 'board', '') + item('hype', 'play', '') + item('spon', 'award', '') + item('trip', 'clip', NEEDS.badge(NEEDS.tripCount(), face === 'trip')) +  // 2.103.0 (R-121 part 2, 2581, 2582)
        (UI.indOn() ? item('ind', 'film', nb('ind', face === 'ind')) : '') + item('hours', 'clock', nb('hours', face === 'hours')) +
        '<div class="side-group">Running the program</div>' +
        item('hire', 'doc', nb('hire', face === 'hire')) + item('inv', 'archive', nb('inv', face === 'inv')) + item('ppl', 'users', '') + item('extra', 'spark', '') +  // R-165 (2908): Extras
        '<div class="side-foot">' + item('set', 'gear', ready ? '<span class="badge' + (face === 'set' ? ' quiet' : '') + '" aria-label="An update is ready">1</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="side-more"><button class="side-item" data-act="whatsNew" data-v="whatsnew">' + icon('info', 'ico-sm') + '<span class="mode-l">What’s new</span></button>' +
        '<button class="side-item" data-act="bugReport" data-v="bugreport" title="Report a bug (B)">' + icon('warn', 'ico-sm') + '<span class="mode-l">Report a bug…</span></button></div>';  // R-175 (3280)  // R-163 (decision 2954): not a workspace, so outside .mode-sw
    nav.inert = !this.open;
    if (had) { const b = had === 'close' ? nav.querySelector('.side-head button') : nav.querySelector('[data-v="' + H.css(had) + '"]'); if (b) b.focus(); }
  },
  items() { return Array.from(document.querySelectorAll('#sideMenu .side-item')); },
  show(byKey) {
    const nav = $('#sideMenu'); if (!nav || this.open) return;
    this.open = true; document.documentElement.classList.toggle('menu-key', !!byKey);
    nav.inert = false; document.documentElement.classList.add('menu-open');
    const b = $('#mast .menu-btn'); if (b) b.setAttribute('aria-expanded', 'true');
    const cur = nav.querySelector('.side-item.on') || this.items()[0]; if (cur) cur.focus({ preventScroll: true });
  },
  /** back: the cursor goes back to ☰ (Esc, ☰, the dimmed page); a pick leaves it to the screen it opens. */
  hide(byKey, back) {
    const nav = $('#sideMenu'); if (!nav || !this.open) return;
    this.open = false; document.documentElement.classList.toggle('menu-key', !!byKey);
    document.documentElement.classList.remove('menu-open'); nav.inert = true;
    const b = $('#mast .menu-btn'); if (b) { b.setAttribute('aria-expanded', 'false'); if (back) b.focus(); }
  },
  /** ↑ ↓ Home End move between the workspaces; Tab stays inside the menu while it is open. */
  key(e) {
    const it = this.items(), k = it.indexOf(document.activeElement);
    const go = j => { e.preventDefault(); if (it.length) it[(j + it.length) % it.length].focus(); };
    if (e.key === 'ArrowDown') return go(k < 0 ? 0 : k + 1);
    if (e.key === 'ArrowUp') return go(k < 0 ? it.length - 1 : k - 1);
    if (e.key === 'Home') return go(0);
    if (e.key === 'End') return go(it.length - 1);
    if (e.key === 'Tab') { e.preventDefault(); const order = [document.querySelector('#sideMenu .side-head button')].concat(it).filter(Boolean), p = order.indexOf(document.activeElement); if (order.length) order[(p + (e.shiftKey ? -1 : 1) + order.length) % order.length].focus(); }
  }
};
const Nav = {
  cur: null, restoring: false, timer: null, loading: false, latest: null, typed: false,
  gs: () => HAS_GAS && google.script.history ? google.script.history : null,
  snap() {
    const o = { tab: App.ui.tab, mode: App.ui.mode, year: App.viewYear };
    (NAV_TAB_KEYS[App.ui.tab] || []).forEach(k => { o[k] = App.ui[k] === undefined || App.ui[k] === null ? '' : App.ui[k]; });
    if (o.schedView === 'month') delete o.shiftKey;  // the month grid doesn't show one shift
    return o;
  },
  write(how, s) {
    try {
      const g = Nav.gs();
      if (g) g[how]({ nav: s }, null, s.tab);
      else if (how === 'push') history.pushState({ nav: s }, '', '#' + s.tab); else history.replaceState({ nav: s }, '', '#' + s.tab);
    } catch (e) { /* a sandboxed preview: no history there */ }
  },
  /** After a render: one step per change of screen, decided once the page has settled (a save can redraw twice). */
  afterRender() {
    if (Nav.restoring || !App.M) return;
    clearTimeout(Nav.timer);
    Nav.timer = setTimeout(() => {
      if (Nav.restoring || !App.M) return;
      const s = Nav.snap(), k = JSON.stringify(s);
      if (Nav.cur === null) { Nav.write('replace', s); Nav.cur = k; return; }
      if (k === Nav.cur) { if (Nav.typed) Nav.write('replace', s); Nav.typed = false; return; }  // bug-check: an old address that leads where you already are still names this screen
      Nav.write(Nav.typed ? 'replace' : 'push', s); Nav.cur = k; Nav.typed = false;  // B-12: an address typed in the bar is already its own step
    }, 0);
  },
  /** Stay where you are: the browser already stepped, so put this screen back on top. */
  stay(msg) { Nav.write('push', Nav.snap()); Nav.cur = JSON.stringify(Nav.snap()); if (msg) UI.toast(msg); },
  restore(state) {
    const s = state && state.nav; if (!s || !App.M) return;
    if (Nav.loading) { Nav.latest = state; return; }
    // A window is open (an email, the schedule review, the work log): Back waits, so nothing you typed is lost.
    if (UI.modalIs('gd')) { UI.closeModal(); Nav.stay(''); return; }  // Game day's sheets hold nothing typed: Back closes them
    if ($('#overlay')) { Nav.stay('Close this window first, then use Back.'); return; }
    // A box you're typing in saves first (its change runs on blur), as Save does.
    const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.closest && ae.closest('#main')) ae.blur();
    // 2.9.3: a step in another school year switches to it (it used to refuse, and Back got stuck after a year switch).
    // While that year loads, a further Back or Forward only updates where to land.
    if (s.year && s.year !== App.viewYear) {
      if (App.busy) { Nav.stay(); return; }
      Nav.restoring = true; Nav.loading = true; Nav.latest = null;
      const done = () => {
        Nav.restoring = false; Nav.loading = false;
        const want = Nav.latest || state; Nav.latest = null;
        if (want.nav.year === App.viewYear || want !== state) Nav.restore(want); else Nav.stay();
      };
      App.reload(s.year).then(done, done);
      return;
    }
    Nav.restoring = true;
    try {
      UI.closePop();
      const monthChanged = s.month !== undefined && s.month !== App.ui.month;
      if (s.mode) UI.setMode(s.mode);
      Object.keys(s).forEach(k => { if (k !== 'year' && k !== 'mode') App.ui[k] = s[k]; });
      if (monthChanged) App.rebuild();
      if (Act._hPrune) try { Act._hPrune(); } catch (e) { /* no Hiring yet */ }  // a ticked applicant the list no longer shows is unticked
      UI.flashing = null; App.persistUI(); UI.render(true); window.scrollTo(0, 0);
      const now = Nav.snap(); Nav.cur = JSON.stringify(now);
      if (now.tab !== s.tab) Nav.write('replace', now);  // B-12: a step from before that opened somewhere new (Crews › Export, an Overview) names where you are
    } finally { Nav.restoring = false; }
  }
};
window.addEventListener('popstate', e => Nav.restore(e.state));
try { if (Nav.gs()) Nav.gs().setChangeHandler(e => Nav.restore(e.state)); } catch (e) { /* older client */ }

/* ================================================================ shell actions */
Object.assign(Act, {
  hoursBy(el) { App.ui.hoursBy = el.dataset.v === 'month' ? 'month' : 'year'; App.persistUI(); UI.render(); },
  /** Switch between the Scheduler and Hiring; each remembers the tab you were on. */
  /** 2.102.0 (R-121): ☰ opens or closes the side menu (and its own ✕); by a click it slides, by a key it is there at once. */
  menu(el, ev) { const byKey = !!(ev && typeof ev === 'object' && ev.detail === 0); if (SIDE.open) SIDE.hide(byKey, true); else SIDE.show(byKey); },
  /** The copy is on screen and the Sheet couldn't be read: read it again. */
  copyAgain() { const O = COPY.store(); COPY.err = ''; COPY.pill(); if (O) O.ask(); },
  mode(el, ev) {
    const v = el.dataset.v;
    // 2.102.0 (R-121, 2591): a pick closes the menu and the cursor goes back to ☰, as the workspace button kept it before (2.19.1)
    const fromMenu = SIDE.open && el && el.closest && !!el.closest('#sideMenu');
    if (SIDE.open) SIDE.hide(!!(ev && typeof ev === 'object' && ev.detail === 0), false);
    if (fromMenu) setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || !a.isConnected || (a.closest && a.closest('#sideMenu'))) { const t = $('#mast .menu-btn'); if (t) t.focus(); } }, 0);
    if (v === 'set' || v === 'ppl') return Act.face(v, fromMenu);
    if (v === 'board') return UI.goTo({ tab: 'board' });  // Q-172: an old helper's Board button opens the Media Router  // 2.88.0 (R-118 slice 5): the gear and People; R-162: the side menu's Settings is told apart
    // 2.103.0 (R-121 part 2, 2581, 2582): Board and Field trips are places of their own too (OWN_FACES).
    if (OWN_FACES[v]) { const fv = UI.face(), o = OWN_FACES[v]; if (fv === v) return; if (fv === 'sched' && !LAND.quiet) LAND.left('sched');  // bug-check: Events is a button of its own, so leaving Crews for it counts as leaving Crews (the landing rule)
      const t = o[1] && o[0].some(x => x[0] === App.ui[o[1]]) ? App.ui[o[1]] : o[2]; return Act.tab({ dataset: { tab: t } }); }
    if (v === 'hours') { if (HOURS_IN(App.ui.tab)) return; return Act.tab({ dataset: { tab: UI.hoursTab() } }); }
    const m = v === 'hire' ? 'hire' : v === 'ind' ? 'ind' : v === 'home' ? 'home' : v === 'inv' ? 'inv' : 'sched', face = UI.face();
    if (m !== 'home' && face === m) return;
    if (m === App.ui.mode && (face === m || m === 'home')) { if (m === 'home' && App.ui.tab !== 'home') { App.ui.tab = 'home'; App.persistUI(); UI.render(); window.scrollTo(0, 0); } return; }  // 2.49.1: Today (and Alt+0) from People or General settings opens Today
    if (face === App.ui.mode) { if (App.ui.mode === 'hire') App.ui.lastHire = App.ui.tab; else if (App.ui.mode === 'ind') App.ui.lastInd = App.ui.tab; else if (App.ui.mode === 'sched') App.ui.lastSched = App.ui.tab; else if (App.ui.mode === 'hours') App.ui.lastHours = App.ui.tab; else if (App.ui.mode === 'inv') App.ui.lastInv = App.ui.tab; }
    const own = t => !!t && !MOVED.OVERVIEW_TO[t] && UI.face(t) === m;  // 2.85.0: a remembered Overview opens the first tab; 2.88.0: so does a remembered Setup (it's in Settings now)
    const ok = (t, d) => own(t) ? t : d;
    const last = m === 'hire' ? ok(App.ui.lastHire, 'h-applicants') : m === 'ind' ? ok(App.ui.lastInd, 'i-games') : m === 'home' ? 'home' : m === 'hours' ? ok(App.ui.lastHours, 'k-checks') : m === 'inv' ? ok(App.ui.lastInv, 'v-items') : ok(App.ui.lastSched, 'schedule');
    UI.setMode(m); App.ui.tab = LAND.pick(m, last);  // 2.48.0 (R-44, 1406): back soon after only looking = where you left off; else the first tab
    // 2.90.0 (R-118 slice 7, 2320): Hiring opens Applicants on To score when someone waits (not while you're in an application).
    if (m === 'hire' && App.ui.tab === 'h-applicants' && !App.ui.hPaper && App.HM && C.hiringToScore(App.HM).length) { App.ui.hView = 'unscored'; App.ui.hf = {}; FIND.clear('applicants'); }
    else if (m === 'hire' && App.ui.hView === 'unscored' && !App.ui.hPaper && App.HM && !C.hiringToScore(App.HM).length) App.ui.hView = 'all';  // bug-check: nobody left to score: In play, not an empty To score
    Act.tab({ dataset: { tab: App.ui.tab } });
  },
  /** 2.88.0 (R-118 slice 5, 2284): the gear opens the settings of the workspace you're in; from Today or People, the Settings tab you used
   * last (General the first time). People opens the tab you used last there (Roster the first time). */
  face(v, fromMenu) {
    const f = UI.face(), has = (list, t) => list.some(x => x[0] === t);
    let t;
    if (v === 'set' && fromMenu === true) { if (f === 'set') return; if (f !== 'ppl' && !LAND.quiet) LAND.left(f); SETBACK.openLast(); return; }  // R-162: the last place in Settings
    if (v === 'ppl') { if (f === 'ppl') return; t = has(PEOPLE_TABS, App.ui.lastPeople) ? App.ui.lastPeople : 'hm-students'; }
    else { if (f === 'set') return; const own = f !== 'home' && f !== 'ppl' ? SET_OF[f] : ''; t = own && (own !== 'i-setup' || UI.indOn()) ? own : has(SET_TABS, App.ui.lastSet) ? App.ui.lastSet : 'hm-settings'; }
    const g = v === 'ppl' ? null : GEAR.to();  // 2.97.0 (R-122): this screen's own section, outlined
    if (f !== 'set' && f !== 'ppl' && !LAND.quiet) LAND.left(f);  // back to the workspace soon = where you were (the landing rule)
    if (g) { UI.goTo(g); return; }
    Act.tab({ dataset: { tab: t } });
  },
  /** R-162: ← Back to the screen you left for Settings (and Esc there). */
  setBack() { SETBACK.go(); },
  /** 2.48.0 (1408): Back to where you were, from the Overview the landing rule opened. */
  backTo() { const b = App.tmp.backTo; App.tmp.backTo = null; if (!b) return; if (b.month && (NAV_TAB_KEYS[b.tab] || []).indexOf('month') >= 0 && App.M && App.M.months.indexOf(b.month) >= 0 && b.month !== App.ui.month) { App.ui.month = b.month; App.rebuild(); } Act.tab({ dataset: { tab: b.tab } }); },
  /** 2.48.0 (1412): hide the Moved to Home line (this computer). */
  movedHide() { App.ui.movedHide = true; App.persistUI(); UI.render(); },
  tab(el) { if (/^ev:/.test(el.dataset.tab || '')) return Act.evView({ dataset: { v: el.dataset.tab.slice(3) } });  // R-158 part 1 (3070): Alt+1–4 on Events
    UI.flashing = null; MOVED.clean(el.dataset.tab);  // 2.48.0 bug-check: the Setup tab itself opens Setup, never an old section's new place
    if (el.dataset.tab === 'tell') App.ui.tellStep = '';  // 2.84.0: the tab opens on the step that's next
    if (el.dataset.tab === 'e-sponsors' && App.ui.tab === 'e-sponsors' && App.ui.sponsorKey && typeof SPON !== 'undefined') return SPON.open('');  // B-06: Sponsors while a sponsor is open goes back to the list (as Back does)
    UI.setMode(UI.modeOf(el.dataset.tab)); App.ui.tab = el.dataset.tab; App.persistUI(); UI.render(); window.scrollTo(0, 0); },
  month(el) {
    const m = App.M.months, i = el.dataset.dir ? m.indexOf(App.ui.month) + (+el.dataset.dir) : m.indexOf(el.value);
    if (el.dataset && el.dataset.scope && /^(eventScope|gScope|ftScope|attScope|boxScope|icsScope)$/.test(el.dataset.scope)) App.ui[el.dataset.scope] = 'month';  // 2.104.0 (2585): a range's arrows pick the month too
    if (i >= 0 && i < m.length) { App.ui.month = m[i]; App.ui.shiftKey = ''; App.rebuild(); App.persistUI(); }
    UI.render();
  },
  async year(el) { if (el.value !== App.viewYear) { await App.reload(el.value); UI.render(); } },
  toActiveYear() { App.reload(App.boot.activeYear); },
  undo() { Store.undoStep(); }, redo() { Store.redoStep(); }, save() { App.save(); },
  /** 2.117.0 (R-131): the save chip, clicked (or Enter): open its list, or close it when it was open from a click. A list opened by a
   * rest of the mouse stays open on the click (it now stays until Esc or a click elsewhere). */
  pendingList(el) {
    clearTimeout(UI._pendHover);
    const was = UI._pendClick; UI._pendClick = '';
    if (was === 'click') return;  // this click closed a list it had opened
    UI.pendingPop(el, false);
  },
  async discard() {
    if (!await UI.confirm('Discard unsaved changes?', 'This removes ' + plural(Store.pending.size, 'change') + ' you have not saved. The Sheet stays as it is.', 'Discard', 'danger')) return;
    Store.rebase(Store.base, Store.rev); Store.pending = new Map(); Store.work = clone(Store.base); Store.reindex(); Store.undo = []; Store.redo = [];
    App.changed(); UI.toast('Changes discarded.');
  },
  closeModal() { UI.closeModal(); },
  /** A "show me" button: data-tab, data-to (where to land) and data-ui-<key> for screen settings, e.g. data-ui-setup-view="students". */
  go(el) {
    const d = el.dataset, ui = {};
    Object.keys(d).forEach(k => { if (/^ui[A-Z]/.test(k)) ui[k.charAt(2).toLowerCase() + k.slice(3)] = d[k]; });
    UI.closeModal();
    if (!UI.goTo({ tab: d.tab || App.ui.tab, ui, to: d.to }) && d.to) UI.toast(d.miss || 'That box isn’t on this screen any more.');
  },
  draftRestore() { UI.restoreDraft(); },
  draftDiscard() { App.offeredDraft = null; App.saveDraft(); UI.renderMast(); UI.toast('Old unsaved changes discarded.'); },
  modalYes() { const r = UI._resolve; UI._resolve = null; UI.closeModal(); if (r) r(true); },
  modalNo() { UI.closeModal(); },
  bandOpen() { App.tmp.bandOpen = true; UI.render(); setTimeout(() => { const b = $('.demo-band [data-act="resetDemo"]'); if (b) b.focus(); }, 0); },  // 2.19.0: the folded preview band opens again
  /** 2.20.0 (R-27): load a preview scenario: its pretend date and a fresh copy of the data with its changes. Opens Home. */
  async demoScenario(el) {
    if (!Api.demo || typeof DemoServer === 'undefined') return;
    const list = DemoServer.scenarios().list, sc = list.find(x => x.id === el.value) || list[0];
    if (!await UI.confirm('Load “' + sc.name + '”?', (sc.id === 'usual' ? 'Back to today’s date and the data as it is. ' : sc.note + ' ') + 'Your edits to the demo copy in this browser are replaced. Your real app is never touched.', 'Load it')) { UI.render(); return; }
    DemoServer.setScenario(sc.id); store_.del(App.draftKey()); Store.pending = new Map();
    ['hcMonth', 'hcWeek', 'scMonth', 'scWeek', 'hhMonth', 'hhWeek', 'icMonth', 'icWeek', 'calMonth', 'calWeek', 'iWeek', 'shiftKey'].forEach(k => { App.ui[k] = ''; }); App.ui.month = '';
    App.accept(await Api.bootstrap('')); UI.setMode('home'); App.ui.tab = 'home'; App.persistUI(); UI.render(); window.scrollTo(0, 0);
    UI.toast(sc.id === 'usual' ? 'Back to the usual preview.' : 'Loaded “' + sc.name + '”. The preview thinks it’s ' + C.fmtDate(App.M.now.slice(0, 10), { year: true }) + '.', '', 6000);
  },
  /** 2.55.0 (R-78): Your year, day by day: another morning of the replayed year. Stays on the page you're on. */
  async demoYearDay(el) {
    if (!Api.demo || typeof DemoServer === 'undefined' || !DemoServer.setYearDay || App.tmp.yearBusy) return;  // bug-check: a second change while the day loads (the box's change and Enter) drew Home with no month
    const cur = DemoServer.yearDay(), step = +(el.dataset && el.dataset.step) || 0, typed = step ? C.addDays(cur, step) : String(el.value || '');
    if (!C.isDate(typed) || typed.slice(0, 4) < '1900') { UI.render(); return; }  // bug-check: a typed year 0002 puts the day back in the box
    const v = typed < '2026-08-01' ? '2026-08-01' : typed > '2027-07-31' ? '2027-07-31' : typed;  // the replayed year (YearSim.FROM–TO): the question names the day it goes to
    if (v === cur) { if (!step) UI.render(); return; }
    if (Store.pending.size && !await UI.confirm('Go to ' + C.fmtDate(v) + '?', 'Your unsaved edits to the demo copy are dropped: each day is the replayed year as it stood that morning.', 'Go there')) { UI.render(); return; }
    App.tmp.yearBusy = true;
    try {
    const day = DemoServer.setYearDay(v); store_.del(App.draftKey()); Store.pending = new Map();
    ['hcMonth', 'hcWeek', 'scMonth', 'scWeek', 'hhMonth', 'hhWeek', 'icMonth', 'icWeek', 'calMonth', 'calWeek', 'iWeek', 'shiftKey'].forEach(k => { App.ui[k] = ''; }); App.ui.month = '';
    App.accept(await Api.bootstrap('')); App.ui.month = String(day).slice(0, 7); App.persistUI(); UI.render();  // bug-check: Home's cards need the month (a blank one threw)
    const back = $(step ? '[data-act="demoYearDay"][data-step="' + H.css(String(step)) + '"]' : '[data-fid="demoYearDay"]'); if (back) back.focus();  // bug-check: Enter, Enter steps two days
    UI.toast('The preview thinks it’s ' + C.fmtDate(day, { year: true }) + ', 7 AM.', '', 1500);
    } finally { App.tmp.yearBusy = false; }
  },
  /** 2.26.0: switch the preview's data (the demo mix or Your data only). The scenario that's on stays on. Opens Home. */
  async demoData(el) {
    if (!Api.demo || typeof DemoServer === 'undefined' || !DemoServer.datasets) return;
    const list = DemoServer.datasets().list, ds = list.find(x => x.id === el.value) || list[0];
    if (!ds) return;
    if (!await UI.confirm('Use “' + ds.name + '”?', ds.note + ' Your edits to the demo copy in this browser are replaced. Your real app is never touched.', 'Use it')) { UI.render(); return; }
    DemoServer.setData(ds.id); store_.del(App.draftKey()); Store.pending = new Map();
    ['hcMonth', 'hcWeek', 'scMonth', 'scWeek', 'hhMonth', 'hhWeek', 'icMonth', 'icWeek', 'calMonth', 'calWeek', 'iWeek', 'shiftKey'].forEach(k => { App.ui[k] = ''; }); App.ui.month = '';
    App.accept(await Api.bootstrap('')); UI.setMode('home'); App.ui.tab = 'home'; App.persistUI(); UI.render(); window.scrollTo(0, 0);
    UI.toast(ds.id === 'real' ? 'Now showing your data only.' : 'Back to the demo mix.', '', 5000);
  },
  async resetDemo() {
    if (!await UI.confirm('Reset the demo?', 'This clears your edits to the demo copy in this browser and reloads the sample data' + (typeof DemoServer !== 'undefined' && DemoServer.scenarios && DemoServer.scenarios().current !== 'usual' ? ' (the scenario starts over)' : '') + '.', 'Reset demo', 'danger')) return;
    DemoServer.reset(); store_.del(App.draftKey()); Store.pending = new Map(); App.accept(await Api.bootstrap('')); UI.render(); UI.toast('Demo data reset.');
    setTimeout(() => { const b = $('.demo-band [data-act="resetDemo"]'); if (b) b.focus(); }, 0);  // 2.19.0 (QA): the cursor stays in the band
  },
  shortcuts() {
    UI.modal('<div class="modal-h"><div class="modal-t">Keyboard shortcuts</div><button class="icon-btn" data-act="closeModal" aria-label="Close">' + icon('x') + '</button></div><div class="modal-b"><dl class="kv" style="gap:8px 16px">' +
      [['Ctrl S', 'Save to Sheet'], ['Ctrl Z', 'Undo'], ['Ctrl Shift Z', 'Redo'], (UI.shownTabs().length > 1 ? ['Alt 1–' + UI.shownTabs().length, 'Switch tabs on this screen (Settings: its groups)'] : ['Alt 1–' + UI.shownTabs().length, 'Switch tabs (in Crews, Hiring or Independent)']), ['Alt 0', 'Today'], ['Enter Tab ↑ ↓', 'Events › Grid: save a cell and move down, right, up or down (Esc puts the cell back)'], ['Ctrl (drop)', 'Events › Calendar: hold Ctrl while you drop an event to copy it instead of moving it. In Week, drag an event to a new time, or its bottom edge to a new end. On a phone, press and hold an event'], ['[ and ]', 'Previous / next shift (Schedule: the shift beside the month), event (Events › List) or applicant (Hiring › Open application)'], ['Ctrl K', 'Search everything: a student, game, school, sponsor, file or setting'], ['/', 'Find on this screen (Setup: Find a setting)'], ['N', 'Write a note (on the event or student on screen)'], ['B', 'Report a bug (saved in PiRaiders › Bug reports for the fixes lane)'], ['Shift Enter', 'On a name or row: what double-click does (open the details). On a phone, press and hold'], ['Esc', 'Clear selection, close dialogs, end Arrange'], ['F1', 'Help for this screen (? Help on its title row)'], ['?', 'This list']]
        .map(([k, d]) => '<dt>' + k.split(' ').map(x => '<kbd>' + x + '</kbd>').join(' ') + '</dt><dd>' + d + '</dd>').join('') + '</dl>' +
      '<p class="muted" style="margin:16px 0 0;font-size:13px">PiRaiders Scheduler ' + esc((App.boot && App.boot.version) || C.VERSION) + (Api.demo ? ' (preview)' : '') + '</p></div>');
  }
});
