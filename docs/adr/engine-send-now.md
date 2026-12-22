# Send now for the Engine: one file of marks, held rows from the Scheduler's own clock

Accepted for Q-085 (contract `piraiders-send-now/1`, `docs/engine/SEND_NOW.md`, the Engine's answer of Dec 11, 2026).

The Engine holds a game from its catalog `broadcastWindow.startsAt` minus 15 minutes until its `endsAt`, and takes nothing new for it in
between. The Scheduler works out the same window from the catalog it published, so its Today › Needs you rows show exactly when the
Engine holds; no report of holds is needed.

Media is held when its generation was first published after the window opened. The publisher keeps, per selection, the generation it
last wrote and when (`since` in Publisher state.json). A generation published before this release has no time and is never shown as held,
so old media never raises a row.

His presses live in a Script Property (`PR_FEED_SENDNOW`), not the state file a run rewrites whole, so a press made while a run is on is
never lost. A press is for one generation of one selection in one game. A newer generation, another game or the game's end drops it.

`send-now.json` is written by the same fenced commit as the catalog, before it, with the `catalogSequence` of the catalog on Drive after
the commit. A press with no catalog change still makes a commit: the quiet-minute shortcut is taken only when the marks on Drive are the
ones the presses give now. To skip reading the file, the count of marks on Drive is kept in `PR_FEED_SENDNOW_MARKS`: before the flush it
holds the larger of the old and new counts, after it the new one; a missing count means "read the file once" (Q-185). A mark carries only a press made inside that game's window, the Engine's own rule, so a mark never counts in
another game.

Removals are never sped up: a removed selection gets no row and no mark.
