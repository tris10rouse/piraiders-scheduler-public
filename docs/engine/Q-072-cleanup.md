# The exchange cleans itself (Q-072, Dec 4, 2026): two questions for the Engine

His words (Dec 3): "It looks like a bunch of files that need to be deleted are in the broadcast exchange folder on Google drive. Can you
move all the ones out of there that will not break the app into a trash folder that I can delete. And implement a background cleanup of old
files in the app." Engine standing go (R-176). The Engine's side is its row **Q-088**. Nothing frozen changes until it answers.

## What the Scheduler does from 2.236.0 (no Engine change needed)

Contract 3.4's garbage collection, turned on **as written**:

- Once right after the update installs, then at most once a night (1:00 to 5:00 Central), on the feed's timed job, **under the publication
  lease** (4.2) for the whole sweep; the owner and fence are checked again inside the script lock before each move (4.6a).
- Mark-and-sweep: each selection keeps its **current generation and the 3 before it** (by `generationSequence`, among the generation folders
  on Drive). Any other generation folder moves once it has been out of those four for **30 days** (measured from when the generation that
  pushed it out was made). A generation never committed (above `current.json`'s, or of a selection with no `current.json`) moves 30 days
  after it was made. `removed` tombstones are current generations, so they always stay.
- An asset moves only when **no generation left in `To Engine`** names it (retained or not) and it is older than 30 days.
- Only `selections/<selectionId>/generations/<generation>/` folders and `assets/<sha256>.<png|jpg>` files with the contract's exact names ever
  move. `feed.json`, `catalog.json`, `.publisher/`, every `current.json`, and every other name stay where they are.
- "Move" means into `PiRaiders › Old exchange files (safe to delete)`, beside the exchange folder, which a playback PC never syncs. Nothing is
  deleted by the app. To the Engine a moved file looks deleted (Drive for desktop removes its local copy).
- `To Boards` is never touched (the courier contract has no rule for retiring a list). `From Engine` is never touched until question 2 is
  answered yes.

## Question 1: may the grace drop from 30 days to 7?

The Engine keeps its own prepared copy of each deck it plays (its snapshot), so an old generation or asset in `To Engine` is needed only
while the Engine might still start preparing it: from a catalog or `current.json` it read before the generation left the four. Seven days
covers a PC that was off for a week. **Proposed:** 3.4's "30-day grace" becomes "7-day grace"; nothing else changes. If yes, the Scheduler
changes one number (`SWEEP_GRACE_DAYS_` in `gas/Sweep.gs`). If no, it stays 30.

## Question 2: may the Scheduler move old pairing folders out of `From Engine`?

Today the contract says the app never touches `From Engine`. Each Pair… makes `From Engine/<installationId>/reports/`; a machine paired again on
a different account, or a row that was deleted, leaves its old folder behind (two such folders were made on Dec 3). **Proposed:** the Scheduler
moves a `From Engine/<installationId>` folder to Old exchange files only when **all** of these hold:

- no playback system row points to it (the app's pairing list), however long since its last report: a paired machine's folder never moves;
- the folder was made at least 14 days ago, and nothing in it or its `reports/` was written in the last 14 days;
- its name is an installation id (`Core.ENGINE_LEAF_RE`).

A courier does not make its report folder again, so a moved folder a machine still wrote to would leave it silent: that is why the first
rule has no exception and the 14 days count from the newest file. The reading side is built and tested (`Core.engineSweepFrom`, server
check "Q-072: From Engine is never touched until the Engine agrees …"); it stays off (`SWEEP_FROM_ON_`) until the Engine answers yes.

## How to answer

In the Engine's row Q-088: yes or no to each question, with any condition. A yes to 1 changes contract 3.4's number only; a yes to 2 adds a
sentence to 3.6 and 8.1 ("the Scheduler may move a From Engine folder no pairing points to, after 14 quiet days").

## The Engine's answer (its row Q-088, Engine PR #289, Dec 18, 2026): both yes. Built in Q-091 (Dec 19)

- **Question 1: yes, 7 days**, with one condition: the sweep never moves a generation `catalog.json` names, even when `current.json` is
  behind it (a commit that failed), since the Engine reads the newer of the two. `SWEEP_GRACE_DAYS_` is 7; `Core.engineSweepPlan` keeps the
  catalog's generation of each selection (and so the assets its manifest names); a `catalog.json` that can't be read moves no generation
  that sweep. Contract 3.4 says "a 7-day grace … a generation the catalog names is always retained".
- **Question 2: yes**, under the three conditions above. `SWEEP_FROM_ON_` is true; contract 3.6 and 8.1 have the Engine's sentence. A moved
  folder leaves that Engine answering `REPORT_FOLDER_UNAVAILABLE` (Game Day and Diagnose say so); the fix is to pair that PC again.
