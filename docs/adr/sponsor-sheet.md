# The shared sponsor sheet is a separate workbook compared three ways

Accepted 2026-12-22. Football only.

The organizer works in a Google Sheet of its own, never the app's workbook, which holds student data. `Core.sponsorSheetPlan` decides everything and is pure; `gas/SponsorSheet.gs` reads, saves, copies and writes.

**What both sides agreed on.** Each sponsor has a record in script properties (`PR_SPS_REC_<key>`): a fingerprint per cell, never the words. A side that differs from the fingerprint changed. One side changed: it goes to the other. Both changed: the app's stays and the row says so. The record is saved only after the sheet is written, so a run cut short is repeated, and repeating a finished run does nothing.

**A deletion is not an instruction.** A row that goes missing is written back. "Sponsoring this year? No" makes a sponsor inactive; "Plays at this game? No" takes its media off a game. Nothing on the sheet deletes a sponsor, contact, ad or file. A missing tab or heading stops the run before anything changes.

**Typed text is untrusted.** Values are cleaned as on every other way in, a contact who matches a student is refused without saying why, and a sponsor needs a type before it is made. Only games after today can change.

**Media is copied.** `makeCopy` into the sponsor's folder, one record per source file saved straight after the copy. The source is never moved, renamed, shared or trashed. The app's own files are refused, and so is a file of the owner's that nobody on the sheet can open: the run has the owner's access, and a link must not borrow it. A copy the owner removes is not added again. A changed source is reported, not replaced.

**Timing.** An edit trigger on that sheet, an hourly trigger (new files in a linked folder, missed edits) and a call from the page after a save. All use the starter's `timedRun_`, so no new starter and no new permission. One run at a time; a change during a run makes it go round again. Before writing, the sheet is read again and a row that changed is left for the next round.
