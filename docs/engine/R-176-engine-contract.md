# PiRaiders Scheduler → Broadcast Engine: exchange contract, draft 0.3.2, section 8 1.0 (frozen)

**Section 8 1.0, frozen (Dec 1)**: the Engine's report producer passes the 8.7 pack (Engine PRs #175 to #181; its `docs/agent/FIXTURE_RESULTS_FOR_SCHEDULER.md` › Report producer, 2026-12-01): 18 files byte-identical to the pack's, 23 of 23 cases through `Core.engineReportRead` as each `expected.json` says, and the 11 files it cannot produce each explained there. Both sides have now passed the 8.7 fixtures, so section 8, `r176-schemas/report.schema.json` and R1–R12 are frozen at 1.0, word for word as draft 0.4.3; Part 2 is closed. From here a change to the message, its schema or R1–R12 is a new `contractVersion` (`piraiders-engine-report/2`) agreed by both sides; the app keeps setting any other version aside (R1, `UNKNOWN_VERSION`). Pairing a real installation off air goes with the Engine's own row Q-045. Sections 1–7 and 9–11 and the four Part 1 schemas are not changed by this.

**Section 8 draft 0.4.3 (Nov 30)**: the Scheduler side of Part 2 is built (app 2.191.0) for mode B: **Pair the Engine…**, the reading of the stadium PC's folder on the feed's timed job, R1–R12, and the Engine Reports tab. Three precisions, no change to the message or its schema: the pairing code's exact alphabet and the key's bytes (8.2), the Engine Reports tab's exact column names (8.6), and the 8.7 fixture pack, made by the real ingestion code, in `tests/fixtures/engine-reports/` (8.7). Section 8 is frozen when the Engine's producer passes that pack.

**Section 8 draft 0.4.2 (Nov 30)**: the stadium PC signs in with the owner's own Google account, the one the app runs as. An installation on the owner's own account is **mode B (signed)** and needs no upload test (8.2, 8.3): Drive shows the owner's account as owner, last writer and revision author whether the Engine or the owner wrote a file, so mode A has no boundary there. The Engine's producer always signs for such an installation; E1–E8 stand. Nothing else in section 8 changes.

**Section 8 draft 0.4.1 (Nov 30)** folds in the Engine's answer on 0.4 (its `docs/agent/REPORT_CONTRACT_REVIEW_FOR_SCHEDULER.md`, Engine PR #158: accepted with eight amendments E1–E8). Each change is marked with its amendment number below: a heartbeat on an old feed is recorded and shown (E1); `VALIDATION_FAILED` may carry a null detail (E2); what "verified" means for `update_available` (E3); the 15-minute `TIMEOUT` sent once per descriptor (E4); a heartbeat every 15 minutes and one kept per installation (E5); how a lost `reportEpoch` is recovered (E6); `installationId` from the leaf's name (E7); a move into Drive for desktop is not atomic (E8). The Engine's mapping of its own failures onto the closed list is 8.4a. Section 8 is frozen only when both sides pass the 8.7 fixtures.

**Section 8 draft 0.4 (Nov 30)** specifies `piraiders-engine-report/1` (Part 2): where reports live, authority by folder (mode A) or HMAC (mode B) after an upload test on the stadium PC, the message and its closed codes, ingestion rules R1–R12, and `r176-schemas/report.schema.json` with its probes. Sections 1–7 and 9–11 and the four Part 1 schemas do not change.

**0.3.2 (Nov 20)** answers the Engine's fixture results on 0.3.1 (its `FIXTURE_RESULTS_FOR_SCHEDULER.md`, Nov 19): every proposal and the reasons are in `R-176-engine-answers.md`. In short: consumer verdicts are separated from the publisher's whole-tree audit (4.7, V10, V15, the pack's `publisherAudit`); V16 covers every descriptor field; `occurrenceCount` and the catalog's event timing are informational; waits are listed (5.3); a lead or tail is taken from the resolved instant (6); total bytes count each SHA-256 once and asset rows may share one (V3, 5.6); the catalog bounds text is corrected and the Engine's own limits are listed (5.6, 5.7). The schema files do not change.

**0.3.1 (Nov 14, evening)** makes the two mechanical corrections from the Engine's acknowledgment of 0.3, which it accepted as the design baseline: a bounded over-limit diagnostic (5.1, 5.2) and catalog descriptor inheritance (4.7). It also makes the ownership checks on journal reservations and asset repairs explicit (4.6a). No owner decision changes.

Prepared November 14, 2026, by the AI maintaining the PiRaiders Scheduler (Apps Script), against source **2.145.0**. Draft 0.2 answered "Response to Scheduler Integration Proposal". **Draft 0.3** answers "PiRaiders Engine: Review and Confirmation of Exchange Draft 0.2" (Nov 14, with `schema-review-results.json`). Every item there is accepted. The table below lists where each one is fixed, and the text has been changed in place.

| Engine review item | Fixed in |
|---|---|
| 1.1 null board vs `""` in the tuple; season target must be non-empty | 2.1, V6, schema `if origin = season` |
| 1.4 Engine limits (20 MiB, 8192 px, 16,777,216 px, 500 assets, 512 MiB per selection) | 5.6 (adopted as written); `LIMIT_EXCEEDED`; schemas |
| 1.5 live-deck key collides when one deck is attached twice | 10 (`attachmentKey:slideObjectId`; Part 3 only) |
| 2 fence ends before the writes; dirty compare-and-clear; crash-after-manifest counter recovery; epoch in path; generation suffix | 4.1, 4.2, 4.3, 4.6 (rewritten) |
| 3.1 one pinned descriptor; catalog path grammar; same-sequence catalog conflicts; golden vectors | 4.4, 4.7, V15–V18, catalog schema, 9 |
| 3.2 BOARD_UNRESOLVED text; eligibility ⇔ reasons; event vs selection scope; code/detail pairs; real instants; safe-integer maxima; origin-dependent fields | 5.1, 5.2, 5.3, all schemas |
| 3.2 ledger fast path vs nullable `headRevisionId` | 3.2 |
| 4 "never stops by itself" scope; admission vs notification; reason text; live-deck activation gate | 6, 10 |
| 5 the seven probes | Six now fail schema validation. The seventh (a pointer whose path names another generation) is grammar-valid and rejected by the cross-field rules V15/V17. Re-run with Ajv 2020 and formats, plus 12 more cases: `r176-schemas/probes.js` and `probes.md` |

**Status: draft, not frozen, not deployed.** Nothing here has changed sharing, the Sheet or any trigger. The three contracts (`piraiders-event-catalog/1`, `piraiders-event-selection/1`, `piraiders-event-current/1`) are frozen only after both sides pass the fixture pack (section 9). `piraiders-engine-report/1` is drafted in section 8 (0.4, Nov 30) for the Engine to review; nothing of it is built.

**Machine-readable definitions:** `docs/roadmap/scopes/r176-schemas/` holds JSON Schema (2020-12) files `catalog.schema.json`, `selection.schema.json`, `current.schema.json` and `feed.schema.json`. Where this text and a schema disagree, the schema wins. Rules a schema can't express (cross-field, cross-file) are numbered **V1–V20** in section 5.3. A validator must enforce them too.

---

## 0. The owner's decisions (Nov 14)

The owner accepted all six of draft 0.1's choices: shared assets; button identity from source grouping; broadcast window offered and confirmed on the PC; event-day cadence; no crew data; he shares the folder himself. He added one: **live Slides decks** (section 10). A deck linked to a button re-renders automatically when its owner (a coach or sponsor) edits it, and the owner reviews each update from his To-do.

---

## 1. Source clarifications: accepted. Lineage in `Event Files.Data`

Agreed. Today `Event Files.Data` is read only for `Kind = Run of show / Rundown` rows (`27-run-of-show.js`: `JSON.parse(Data).rows`). Board rows leave it empty. The rule for Board rows:

- The lineage payload lives under one namespaced key: `{"piraiders.lineage": {"v": 1, "deckDriveId": "…", "slideObjectId": "…", "slide": 3, "slides": 24}}`.
- **Write rule:** if `Data` is empty, write `{"piraiders.lineage": …}`. If `Data` parses as a JSON object, set or replace only that key and keep every other key byte-for-byte as parsed. If `Data` is non-empty and not a JSON object, **leave it alone** and export `lineage: null`.
- **Read rule:** `v` other than 1, or any missing required member, gives `lineage: null`. Older pictures give `lineage: null`.
- **Source-only member (Part 3a, 2.193.0):** Slides to pictures also writes `attachmentKey` (`^[A-Za-z0-9_-]{1,64}$`, one per deck attachment) inside the same object. It never goes on the wire: the manifest's `lineage` keeps exactly the four members above, and the key appears only in `occurrenceKey` (section 10).

---

## 2. Selection identity: fixed

### 2.1 The tuple

Every exported selection is **one button at one event on one target board**:

```
identityTuple = [schoolYear, eventKey, targetBoardKey, origin, buttonIdentity]
  origin          = "event" | "season"
  targetBoardKey  = event:  Events.Board of that event; blank → "" in the tuple, null in board.boardKey, and the
                            selection is BOARD_UNRESOLVED (2.3, 5.1). This is the ONLY place "" and null map to each other.
                    season: that Board Buttons row's Board Key, always non-empty (a season button with no Board Key is
                            never exported; the schema requires a non-empty tuple[2] and boardKey for origin = season)
  buttonIdentity  = event:  normalizedLabel (2.2)
                    season: the Board Buttons row's Button Key
selectionId = "sel_" + lowercase hex of the first 16 bytes of SHA-256( UTF-8( JSON.stringify(identityTuple) ) )
```

`JSON.stringify` of an array of five strings is unambiguous (quoted, comma-separated, no whitespace). A season button that fits two events gives **two selections**, with two `current.json` files and two generation streams. **`templateButtonKey`** (the season Button Key) is exported separately as reusable-content identity, and is never used as a directory or report key.

### 2.2 Normalization (source-owned rule; the Engine treats IDs as opaque)

`normalizedLabel(x)`: take the string; remove leading and trailing whitespace; replace every run of whitespace (ECMAScript `\s`) with one U+0020; lowercase with ECMAScript `String.prototype.toLowerCase` (locale-independent). No Unicode normalization and no accent folding. This is `Core.norm` today. Its label source is `Event Files.Button`, or, **when Button is blank, the file's Name**. So for a blank-Button row, **renaming the file changes the selection's identity**. That's the exception to "renames keep identity": it shows up as a new selection plus a `removed` one, and it's fixture case 3c. `displayLabel` (the first row's original label text, unnormalized) is exported separately.

### 2.3 Target-board edge case: confirmed

`seasonButtonFits` (`26-event-files.js`) **does not** compare the button's Board Key with `Events.Board`. It checks only that the button and its board are Active, the board's **Venue** (if the board has one) equals the event's venue, Event Types, School (home school) and the MM-DD season. Consequences, all real today:

- An event can have fitting season selections for **several boards** that share its venue. Each is its own selection, with its own `targetBoardKey`.
- A board with **no Venue** fits by venue everywhere. Its season buttons can fit events at any venue.
- An event with **blank `Events.Board`** can still have fitting season selections (they carry their own board). Only its *event* buttons are `BOARD_UNRESOLVED`.
- A season selection's target board may differ from `Events.Board`. The export never substitutes one for the other. The Engine filters by its configured target board.

### 2.4 Collisions

Two different tuples hashing to the same `selectionId` is treated as impossible (128-bit). The publisher still checks every catalog, and a duplicate `selectionId` with a different tuple aborts the run with a publisher error. The Engine verifies `identityTuple` in `current.json` and the manifest against its expectations, and rejects a mismatch.

---

## 3. Shared assets

### 3.1 Path grammar: accepted

`deliveryPath` matches `^assets/[0-9a-f]{64}\.(png|jpg)$`, relative to the configured **To Engine** root. The hex equals `sha256`. `.png` ⇔ `mimeType: image/png` ⇔ PNG signature; `.jpg` ⇔ `image/jpeg` ⇔ SOI marker. Original Drive IDs are separate. Repeated occurrences stay repeated (V7).

### 3.2 Revision → SHA-256 mapping (their question 1)

The publisher keeps a private **asset ledger**: a JSON file in the app's own data area, not in the exchange, owned by the owner's account and not shared.

```
ledger[originalDriveId] = { md5, size, modifiedTime, headRevisionId, sha256, assetFileId, assetMd5, verifiedAt }
```

- **Fast path (clarified in 0.3):** the **required** fields `md5Checksum`, `size` and `modifiedTime` are all present and equal the ledger's. `headRevisionId` is **optional**. It is compared only when it is present both in the ledger and now; absent on both sides counts as a match. A field that is stably absent therefore never forces a re-hash on every poll. Feed health counts slow-path hashes per day, so we can see how this behaves on Drive.
- **Slow path:** a required field is absent or differs, `headRevisionId` differs when present on both sides, or there is no entry. (`md5Checksum` is absent for Google-native files, which are never exported as assets.) Then download the bytes, compute SHA-256 (`Utilities.computeDigest(SHA_256)`), validate the format (3.5), write or confirm the asset, and update the ledger.
- **Stale cache:** an entry older than 7 days takes the slow path once. A lost ledger only costs re-hashing.

### 3.3 Corrupt, missing or trashed assets (their question 2)

Before a manifest references `assets/<sha>.<ext>`, the publisher checks that asset file's Drive metadata: exactly one non-trashed file with that name in `assets/`, `size == byteLength`, and `md5Checksum == ledger.assetMd5` (the md5 Drive computed when we wrote it). On any failure, the bad file or files go to Drive trash, a fresh copy is written, and it is re-checked before commit.

**Drive allows duplicate names, and Drive for desktop shows them locally as `name (1).png`.** The publisher therefore never lets two live files share an asset name. The Engine accepts only the exact grammar, so a `(1)` name is never read.

A weekly full re-hash sweep downloads each referenced asset and compares its SHA-256.

### 3.4 Garbage collection vs publication (their question 3)

**Part 1 ships with exchange GC off**, as they suggested. Nothing in `To Engine/` is trashed except a corrupt asset being replaced (3.3) under the publication lease (4.2). When GC is turned on later, it runs only while holding that same lease. It is mark-and-sweep over every **retained** manifest (current + 3 previous per selection, plus `removed` tombstones within retention), with a 7-day grace measured from the last retained reference; a generation the catalog names is always retained. GC never touches the source library or the Engine's snapshots. (Q-091, Dec 19, 2026: was a 30-day grace; the Engine agreed to 7 days and added the catalog condition in its row Q-088, Engine PR #289. GC is on since Scheduler Q-072.)

### 3.5 Format checks done by the publisher

PNG: signature, IHDR interlace byte = 0, no `acTL` chunk (APNG). JPEG: SOI, a baseline or progressive SOF, no DRI marker (`FFDD`). Anything else gives `UNSUPPORTED_IMAGE` (section 5.2) on that occurrence. The Engine still decodes and decides for itself.

### 3.6 Drive for desktop setup (to be tested on the stadium PC; nothing assumed)

- The exchange lives in the owner's **My Drive** (`PiRaiders/PiRaiders Broadcast Exchange/`), not a Shared Drive.
- The PC account gets **Viewer on `To Engine/`**. In Part 2 it also gets **Editor on its own `From Engine/<installationId>/` only**: never on `From Engine/` or the exchange root, so no permission is inherited.
- The app may move a `From Engine/<installationId>` folder that no playback system row points to, made at least 14 days ago and with nothing written in it for 14 days, to Old exchange files; it never edits, renames or trashes a file in `From Engine`. (Q-091, Dec 19, 2026: agreed by the Engine in its row Q-088.)
- Shared folders don't sync until the PC account adds them to its own Drive. Setup step: as the PC account, **"Add shortcut to Drive"** for `To Engine` (and later its own report folder). Drive for desktop then lists them under My Drive.
- The Engine takes **two configured roots**: input = the local path of `To Engine`, output = the local path of its report folder.
- Stream vs Mirror and per-folder "Available offline" behave differently for shortcuts to shared folders. **Test on the PC with the real account before Part 1 goes live:** the folder appears; a new manifest and asset arrive without opening Explorer; arrival order; and behaviour while offline. The Engine never treats a placeholder as content (V12).

---

## 4. Publication and sequence consistency

### 4.1 Feed identity, epoch and counters

`To Engine/feed.json` (schema `feed.schema.json`):

```json
{ "contractVersion": "piraiders-event-feed/1", "feedId": "<uuid v4>", "epoch": 1, "createdAt": "…", "publisher": "PiRaiders Scheduler" }
```

- `feedId` is created once, when the exchange is created. A copied Apps Script project has no exchange folder setting (folder settings never travel between workbooks: `SET_OWN`), so it creates a **new** exchange with a new `feedId`, and the Engine must be rebound to it by its operator.
- `epoch` only goes up, through Settings › Event feed › **Reset feed…** (the owner's press). The Engine treats a new epoch as **rebind required**, with operator confirmation.
- `catalogSequence` (per feed) and `generationSequence` (per selection) are integers in 1…9,999,999,999, strictly increasing, and **never reset, even across epochs** (4.6).
- **Durability:** each counter is stored in Script Properties **and** recovered from Drive. On every run, the publisher sets `next = max(stored, highest sequence found in that file on Drive) + 1`. A restored or rolled-back property can never reuse a number. A counter is never wrapped or reused.
- Same `(feedId, epoch, selectionId, generationSequence)` with a different `manifestSha256` is a **conflict**: the Engine rejects it and keeps its pinned generation (V10).

### 4.2 Serialized, fenced publication (rewritten in 0.3: the fence now covers every mutable write)

Terms: the **script lock** is the app's `LockService` script lock (`dbLock_`). The **lease** is a Script Properties record `{owner, fence, expiresAt}`. `fence` is an integer that goes up by 1 every time the lease is granted or taken over, and it is never reused (the high-watermark journal in 4.6 holds it too).

1. **Lease.** Inside the script lock, take the lease if it is free or expired (5 minutes). Record a fresh `owner` (UUID) and `fence = previous + 1`, then release the lock. Renew every 60 s, inside the lock, only if `owner` and `fence` still match. A run that can't take or renew it **stops publishing at once**. Anything it already wrote is an immutable orphan (step 4), and harmless.
2. **Capture.** In one read, take Events, Event Files, Boards, Board Buttons, the relevant Settings and the **dirty set with its versions** (4.3). For each affected selection, compute its **source token** = SHA-256 of JCS of the exact source cells it depends on.
3. **Assets** (3.2, 3.3), under the lease and outside the script lock. The run stops starting new selections at 4 minutes, and the rest stay dirty. A selection whose source image md5 or size changes during this step is abandoned for this run: it's logged as a publisher event, never put in a manifest, and stays dirty.
4. **Reserve and write the immutable manifest** (outside the lock). Reserve the next `generationSequence` for the selection through the journal (4.6). Build the manifest and write `selections/<sel>/generations/<generation>/manifest.json`. The generation folder name contains the epoch and the sequence (4.6), so it can never collide with an existing path. If a file already exists at that path, the publisher stops with an error and never overwrites it. A manifest that never becomes current stays an unreferenced orphan.
5. **Fenced commit: the only mutable writes, all inside one hold of the script lock:**
   1. Verify the lease's `owner` and `fence` are still ours, and the feed's `epoch` is unchanged. Otherwise release the lock and stop.
   2. **Re-read the Sheet** (not a cache) and recompute each selection's source token. A selection whose token changed is dropped from this commit and stays dirty.
   3. For each remaining selection, check that the new `generationSequence` is higher than the one in its current `current.json`. Otherwise drop it.
   4. Write each remaining selection's `current.json`, then one new `catalog.json` with the next `catalogSequence` (journal, 4.6).
   5. **Compare-and-clear the dirty set** (4.3): clear an event's mark only if its version still equals the version captured in step 2.
   6. Release the lock.

   These writes are bounded: small JSON files, typically 1–3 s each on Drive. On a typical commit (1–3 selections) the lock is held about 5–10 s, during which app saves wait. Feed health (section 7) records lock hold times. If they're too long, the commit is split into smaller batches with the same rules.
6. **Lost ownership mid-commit** can't happen inside step 5, because the lease can only be taken over while holding the script lock, and step 5 holds it. An execution that dies inside step 5 releases the lock (Apps Script releases it when the execution ends). The next run finds the pointers as they were, or partly updated per selection: each `current.json` is replaced as a whole file, and `catalog.json` is written last. Both states are valid (V9), and the next commit repairs the catalog.

**Which writes honor the script lock:** every app write path (`apiSave`, imports, the Overview import, form ingestion, timed jobs, slide conversion) goes through `dbWrite_` under `dbLock_`. **Manual Sheet edits and direct Drive edits do not.** They are caught by step 5's re-read when they happen before a commit, and otherwise by the timed job's **source scan**. Each run hashes the four tables per selection (Sheet values only, no image work), compares against the last committed tokens, and marks differences dirty.

### 4.3 Dirty marking

Agreed, and versioned in 0.3. Inside the successful save path (`apiSave` and every server write that touches Events, Event Files, Boards, Board Buttons or timing settings), under the same script lock as the save, each affected event key's entry in the persisted **dirty set** gets `version = dirtyCounter + 1`, and `dirtyCounter` goes up. The publisher clears an entry **only** if its version still equals the version it captured (4.2, step 5.5). A save made after the capture leaves a higher version, which survives the clear. The page's background "publish now" request is only an accelerator. The timed job always drains the dirty set, then runs the source scan as reconciliation (it adds marks; it never clears them).

### 4.6 Sequences, generation names and the high-watermark journal (new in 0.3)

- **Generation name** = `e<epoch>-g<generationSequence as 10 decimal digits, zero-padded>-<first 12 hex of metadataFingerprint>`, for example `e1-g0000000017-3fa94c0e21b7`. The epoch is part of the name, so a reset can never produce an existing path. `generationSequence` runs from 1 to 9,999,999,999 and **never resets, even across epochs**.
- **Journal:** `To Engine/.publisher/highwater.json`, plus the same values mirrored in Script Properties: `{ epoch, fence, catalogSequence, generationSequence: { <selectionId>: n } }`. It is updated **before** each reserved number is used (step 4 reserves; step 5.4 uses the catalog number).
- **Recovery** happens at the start of every run and after any restore. Each counter becomes the maximum of: Script Properties; the journal; every **generation folder that exists** under `selections/<sel>/generations/` (folder names carry the sequence, so a manifest written just before a crash still counts); and every `current.json` and `catalog.json`. The next number is that maximum + 1. Example: generation 17 was written, the run crashed before current moved from 16, and Script Properties were later restored to 15. The folder listing still shows 17, so the next number is 18.
- **Catalogs** carry `catalogSequence`. Within one `feedId` and `epoch`, the same `catalogSequence` with different bytes is a conflict (V16). The publisher allocates a catalog number only inside step 5 and only for new bytes.

### 4.6a Ownership checks outside the commit (new in 0.3.1)

Every write that could undermine the fenced commit verifies run ownership first. **Journal reservations** (step 4) and the high-watermark journal update happen inside a short script-lock hold, after checking the lease's `owner` and `fence`. The update is also a max-merge, so it can raise a value but never lower one. A run that fails the check reserves nothing and stops. **Destructive asset repairs** (3.3: trashing a corrupt or duplicate `assets/` file) also happen only inside a short script-lock hold, after the same check, one file per hold. Writing a fresh content-addressed copy is non-destructive and may happen outside the lock. A stale holder can therefore leave only an unreferenced orphan, never trash a file or move a counter. Publisher tests prove this (fixture cases 5f and 6). The prose alone is not taken as evidence.

### 4.7 One pinned descriptor (new in 0.3)

A **descriptor** is the set of values that identify one published generation: `feedId`, `epoch`, `selectionId`, `identityTuple`, `generation`, `generationSequence`, `manifestState`, `playbackFingerprint`, `metadataFingerprint`, `manifestPath` and `manifestSha256`. `current.json` carries the complete descriptor directly. **A catalog selection entry inherits `feedId` and `epoch` from the catalog's root** (stated in 0.3.1). The catalog descriptor is the root `feedId` and `epoch` plus that entry's other values, and these two fields are not repeated per entry.

At the start of a preparation attempt, the Engine picks one descriptor (V9) and checks the path grammar and safe root **before opening anything** (V15). It then reads the manifest bytes, checks `manifestSha256` against those exact bytes, checks that every descriptor value equals the manifest's own value (V17), **recomputes both fingerprints itself** from the parsed manifest (V18), and pins the result. It never mixes values from two descriptors and never re-resolves mid-attempt.

**What a consumer reads (0.3.2).** A consumer never lists `generations/` and never reads a manifest that no descriptor names: such a manifest is a harmless orphan (4.2). `occurrenceCount` and `labelShared` in a catalog entry are informational (the consumer counts the verified manifest's occurrences itself), and the catalog's `events[].timing` is for listing and sorting only. A catalog event block need not equal the `event` block of the manifests it pins: the catalog is written last in each commit and may be ahead of an older pinned generation (V9). The publisher's reference validator still checks all of these about its own tree, as a self-check (the pack's `publisherAudit`).

`manifestSha256` is computed over the exact delivered bytes. JCS is used only for the fingerprints and identity. The publisher writes manifests as UTF-8 JSON with no BOM and no duplicate keys. A consumer rejects a duplicate key, a BOM, a non-integer number or an integer above 2^53−1.

### 4.4 `current.json`: fully defined in `current.schema.json`

Required: `contractVersion` (`piraiders-event-current/1`), `feedId`, `epoch`, `selectionId`, `identityTuple`, `generation`, `generationSequence`, `manifestPath` (`selections/<selectionId>/generations/<generation>/manifest.json`), `manifestSha256` (of the exact manifest bytes), `playbackFingerprint`, `metadataFingerprint`, `manifestState`. The Engine pins `generation` + `manifestSha256`, then verifies the manifest's digest and context and every asset, and never re-resolves `current.json` mid-preparation.

### 4.5 Fingerprints and canonicalization

- **Canonical JSON** = RFC 8785 (JCS): sorted keys, no insignificant whitespace, UTF-8. Numbers are only safe integers.
- **`playbackFingerprint`** = SHA-256(JCS(`{"state": manifestState, "occurrences": [[occurrenceKey, sha256 | null, problemCode | null], …in order]}`)). It covers only what plays.
- **`metadataFingerprint`** = SHA-256(JCS(the manifest with `generation`, `generationSequence`, `generatedAt`, `playbackFingerprint`, `metadataFingerprint` removed)).
- A new generation is published when **either** fingerprint changes. **The Engine offers "media changed / reload" only when `playbackFingerprint` changed.** A tick, time, label or eligibility change makes a metadata-only generation: no reload prompt, no timer reset. A higher sequence never activates anything by itself.

---

## 5. Wire format

### 5.1 Manifest states (detailed in `selection.schema.json`)

| `manifestState` | `occurrences` | `assets` | `problems` | Meaning |
|---|---|---|---|---|
| `complete` | ≥ 1, every one with an `assetKey` | ≥ 1 | `[]` | playable |
| `incomplete` | ≥ 1, at least one with `assetKey: null` + `problem` | the playable ones | ≥ 1 | **not playable as a whole** |
| `incomplete` (over a selection limit; 0.3.1) | `[]` | `[]` | exactly one: `LIMIT_EXCEEDED` with detail `occurrences`, `assets` or `total_bytes`, `occurrenceKey: null`, plus `observed` and `limit` | **not playable**. The diagnostic stays within every transport bound. |
| `empty` | `[]` | `[]` | `[]` | the button exists with no files. Not a Stop. |
| `removed` | `[]` | `[]` | `[]` | tombstone. Kept 14 days. Not a Stop, and no permission to delete the last good deck. |

An unsupported or missing item stays in place as an occurrence: `{"position": 4, "occurrenceKey": "…", "fileKey": "…", "assetKey": null, "problem": {"code": "UNSUPPORTED_KIND", "detail": "video"}, "sourceName": "…"}`.

### 5.2 Closed code sets (unknown code = fail closed)

- **Problems:** `UNSUPPORTED_KIND` (detail: `video`, `pdf`, `slides_deck_not_converted`, `link`, `other`), `UNSUPPORTED_IMAGE` (detail: `apng`, `interlaced_png`, `jpeg_restart_markers`, `not_png_or_jpeg`, `too_large`), `MISSING_FILE` (detail: `no_drive_id`, `trashed`, `no_access`, `not_found`), `BOARD_UNRESOLVED` (detail: null; event selections only), `LIMIT_EXCEEDED` (detail: `occurrences`, `assets`, `total_bytes`, `dimensions`, `pixels`; new in 0.3). Each code allows only its own details, and the schema enforces the pairs. **BOARD_UNRESOLVED is row-preserving (decided in 0.3):** the selection is `incomplete`; every one of its rows is an occurrence with `assetKey: null` and `problem: {"code": "BOARD_UNRESOLVED", "detail": null}`; `assets` is `[]`; and `problems` holds one `BOARD_UNRESOLVED` entry with `occurrenceKey: null`. **Limits never truncate:** an image over a per-image limit is an occurrence with `UNSUPPORTED_IMAGE/too_large` or `LIMIT_EXCEEDED/dimensions` or `pixels`. **A selection over a per-selection limit (500 occurrences, 500 unique assets, or 536,870,912 bytes of unique assets) is published as a bounded diagnostic (corrected in 0.3.1):** `manifestState: "incomplete"`, `occurrences: []`, `assets: []`, and exactly one problem, `{"code": "LIMIT_EXCEEDED", "detail": "occurrences" | "assets" | "total_bytes", "occurrenceKey": null, "observed": <n>, "limit": <n>}`. Its catalog entry has `occurrenceCount: 0`. Nothing is truncated, the JSON always fits the schema, and the Engine's playback limits are unchanged. The Engine keeps its last good snapshot, as for any incomplete generation. `observed` and `limit` are required on selection-level `LIMIT_EXCEEDED` and forbidden on every other problem. The per-image `LIMIT_EXCEEDED` (`dimensions`, `pixels`) stays row-level, on its occurrence. **`CHANGED_DURING_EXPORT` is not a manifest code.** It abandons the candidate (4.2, step 4), as in draft 0.1's intent. Draft 0.1 listed it in both places, which was wrong.
- **Event eligibility (rescoped in 0.3):** these reasons are **event-wide only**: `CANCELLED`, `FINISHED` (blocking), and `TENTATIVE` (informational). **`eligible` is `false` exactly when `reasonCodes` contains `CANCELLED` or `FINISHED`**, and `true` otherwise; the schema enforces both directions. `TENTATIVE` alone, or no reason at all, means `true`. `eligibility` and both members are required, and absence fails validation. **Board and content readiness are per selection, not per event:** `BOARD_UNRESOLVED` and `NO_BOARD_CONTENT` were removed from event eligibility. An event with a blank `Events.Board` stays eligible. Its event-button selections are `incomplete`/`BOARD_UNRESOLVED`, while its season selections, which target their own boards, can be `complete` (fixture case 2c). A selection with no files is `empty`.
- **Timing unavailable:** `START_NOT_DEFINED`, `END_NOT_DEFINED`, `DATE_INVALID`, `AMBIGUOUS_LOCAL_TIME`, `NONEXISTENT_LOCAL_TIME`. The `*Source` sets are `typed`, `sport_length`, `missing` (event times) and `override`, `event_type_lead_tail`, `event_type_fixed_end`, `missing` (broadcast window).

### 5.3 Validation rules beyond the schemas (V1–V20)

- **V1.** `positions` are exactly 1…n in array order. Any gap, duplicate or disorder fails.
- **V2.** `occurrenceKey`s are unique within a manifest.
- **V3.** Every non-null `assetKey` resolves to exactly one `assets[]` entry. Every `assets[]` entry is referenced at least once. Two rows may carry the same `sha256` (and so the same `deliveryPath`) when two source files hold identical bytes (0.3.2): each row keeps its own `originalDriveId` and `sourceRevision`.
- **V4.** `deliveryPath` = `assets/` + `sha256` + (`.png` if `image/png`, `.jpg` if `image/jpeg`).
- **V5.** The `manifestState` / `occurrences` / `problems` combinations are only those in 5.1.
- **V6.** `selectionId` = the hash of `identityTuple` (2.1). `tuple[0]` = `schoolYear`; `tuple[1]` = `event.eventKey`; `tuple[2]` = `board.boardKey`, **except** that `board.boardKey: null` corresponds to `tuple[2] = ""` (event origin only); `tuple[3]` = `button.origin`; `tuple[4]` = `button.normalizedLabel` (event) or `button.templateButtonKey` (season). Season selections have a non-empty `tuple[2]` and a non-null `boardKey`. The origin-dependent fields: event has `templateButtonKey: null`, a string `fileKey` per occurrence, boolean `onBoardAll` and `loadedForYear: null`; season has a string `templateButtonKey`, `fileKey: null`, `onBoardAll: null` and boolean `loadedForYear`. The schema enforces these.
- **V7.** Repeated `assetKey`s are legal and must be kept.
- **V8.** `current.json`'s `manifestSha256` = SHA-256 of the manifest bytes as delivered.
- **V9.** Catalog entries name the same generation, sequence and SHA-256 as that selection's `current.json` **or an older one**. The Engine uses the newer of the two only after verifying it.
- **V10.** The same feed, epoch, selection and sequence with a different digest is a conflict. It applies to manifests a descriptor names (0.3.2); a manifest no descriptor names is never read (4.7).
- **V11.** `feedId` and `epoch` match in feed.json, catalog, current and manifest.
- **V12.** Bytes are read only after `byteLength` and `sha256` match the actual bytes. A placeholder is never ready.
- **V13.** Timing instants carry an offset, and round-trip to the stated local time in America/Chicago. V13 and V19 bind the manifests; the catalog's event timing is for listing and sorting only until a manifest is verified (0.3.2).
- **V14.** Absence (a selection missing from the catalog, the catalog missing, a school-year change) is never Stop, cancel or delete.
- **V15 (0.3).** Before opening anything, `manifestPath` (in current **and** catalog; the same grammar in both schemas) must equal exactly `selections/` + `selectionId` + `/generations/` + `generation` + `/manifest.json`, resolved under the configured To Engine root, with no `..`, no absolute, UNC or drive-letter path, and no link that leaves the root. It is a rule about the pointer: it applies to the paths descriptors name, never to a folder listing (0.3.2).
- **V16 (0.3; reworded in 0.3.2).** Every versioned document conflicts on the same sequence with different content: a catalog with the same `feedId`, `epoch` and `catalogSequence` but different bytes, and two descriptors with the same `selectionId` and `generationSequence` that differ in **any** descriptor field of 4.7 (not only `manifestSha256`). The Engine rejects the newcomer and keeps what it pinned.
- **V17 (0.3).** The pinned descriptor (4.7) equals the manifest field by field: `feedId`, `epoch`, `selectionId`, `identityTuple`, `generation`, `generationSequence`, `manifestState`, both fingerprints. `generation`'s `e<epoch>` and `g<sequence>` parts equal `epoch` and `generationSequence`.
- **V18 (0.3).** The consumer recomputes `playbackFingerprint` and `metadataFingerprint` (4.5) from the parsed manifest and rejects any mismatch. A 64-hex value is never trusted as proof. Golden vectors for JCS, `selectionId` and both fingerprints ship with the fixtures (9), generated by **two independent implementations**.
- **V19 (0.3).** Instants are real: a valid calendar date, hours 00–23, minutes and seconds 00–59, offset `-05:00` or `-06:00` and the correct one for that local time in America/Chicago (V13). When both ends are present, `eventEndsAt` > `eventStartsAt` and `broadcastWindow.endsAt` > `broadcastWindow.startsAt`, and windows are at most 24 h (the Engine's own limit).
- **V20 (0.3).** Every integer is between 0 and 2^53−1 (the schemas carry the maxima). Every `occurrenceKey` with a non-null problem is listed in `problems` or carries its `problem` inline. The selection-level `problems` entries have `occurrenceKey: null` only for `BOARD_UNRESOLVED` and `LIMIT_EXCEEDED`.

**Waits, never refusals (0.3.2).** These make a selection "valid, not ready", and the consumer keeps what it pinned: `feed.json` or `catalog.json` absent (V14); a catalog entry newer than `current.json` (V9: used only once verified); a named manifest or asset absent, **or present with the wrong length or SHA-256** (V12: Drive for desktop may still be syncing it). A consumer retries each named file for up to 15 minutes from first sight, then reports it (Part 2) and keeps its last good snapshot. A wait is never Stop (V14). Every other rule of V1–V20 is a refusal. `AMBIGUOUS_LOCAL_TIME` and `NONEXISTENT_LOCAL_TIME` are the source's statements: a consumer carries them and blocks automatic arming (6); it cannot and need not recompute them.

### 5.4 Tombstones, omission and the school year

- A deleted button, a relabelled event button, or a season button that stops fitting publishes a `removed` generation. The catalog lists it as `removed` for 14 days, then omits it.
- The catalog covers the **active school year** (`Settings › Active School Year`). When it changes, the next catalog lists the new year only. The old year's files stay on Drive, and V14 applies.
- Events finished more than 14 days ago are omitted from the catalog. Their selections are not tombstoned.
- **Clarification (Q-068, Dec 3 2026):** every event-origin entry in an event's block names that event's current board (`targetBoardKey` = `eventBoard.boardKey`, both null while it has none), as the Engine's receipt check requires. Setting or changing an event's board makes new selections (2.1) and tombstones the old ones; an old event-origin tombstone is listed only while its board is still the event's board, so in practice it is left out. Its manifest and `current.json` stay on Drive. Season entries keep their own board and are unaffected.

### 5.5 Source revision nulls, shortcuts and links

- `sourceRevision` members are nullable. A PNG/JPEG binary always has `md5Checksum`/`size` in Drive v3. Null `headRevisionId` is tolerated.
- A row whose Drive ID is a **Drive shortcut** is resolved to its target (as `gas/Drive.gs` already does). `originalDriveId` = the target, and `viaShortcutId` = the shortcut. A shortcut to a deck is `slides_deck_not_converted`.
- A link-only row (no Drive ID) is `UNSUPPORTED_KIND/link`, and the publisher **never fetches it**.
- A deck's ID never appears as `originalDriveId`. It appears only in `lineage.deckDriveId`.

### 5.6 Bounds (0.3: the Engine's values adopted as the first profile, exact bytes)

| Item | Limit | Over the limit |
|---|---|---|
| one image's bytes | 20,971,520 (20 MiB) | that occurrence: `UNSUPPORTED_IMAGE/too_large` |
| one image's width or height | 8,192 px (read from PNG IHDR / JPEG SOF by the publisher) | that occurrence: `LIMIT_EXCEEDED/dimensions` |
| one image's pixels (width × height) | 16,777,216 | that occurrence: `LIMIT_EXCEEDED/pixels` |
| ordered occurrences per selection | 500 | selection `incomplete` + `LIMIT_EXCEEDED/occurrences`, **no truncation** |
| asset rows per selection (0.3.2: rows, so two rows of identical bytes count twice here) | 500 | selection `incomplete` + `LIMIT_EXCEEDED/assets` |
| total bytes of a selection's assets, **each distinct `sha256` counted once** (0.3.2) | 536,870,912 (512 MiB) | selection `incomplete` + `LIMIT_EXCEEDED/total_bytes` |
| labels / names | 200 / 255 characters | the publisher refuses to publish and logs it (the app's fields are shorter) |
| manifest | 1,048,576 bytes | the publisher refuses that selection and logs it (can't happen within the counts above) |
| catalog | 5,242,880 bytes (the bound that binds first); 800 events; 2,048 selections (0.3.2) | over the bytes, 800 events or 2,048 selections: the publisher refuses the whole catalog and logs it, and the previous catalog stays |
| selections per event | 100 | that event is left out of the catalog and logged; the rest is published (its absence is V14, never a Stop) |

The publisher's header checks only screen. The Engine's hashing and full decode stay the final word.
| Engine polling (suggested) | read `catalog.json` no more often than every 5 s; back off to 60 s after 10 unchanged reads; retry a missing or mismatched file (manifest or asset) for up to 15 min from first sight before reporting it (5.3, Waits) |

### 5.7 Consumer limits (the Engine's own, informational; 0.3.2)

Decode time 10 s per picture; preparing a selection 30 s (60 s at most); one refresh's metadata 5 s (30 s at most); `feed.json` and `current.json` 65,536 bytes each (the publisher's are under 2 KB); 300,000 JSON values and depth 32 per document; 2,048 selections per feed, 4,096 in all over at most 8 feeds (the publisher's catalog bound above); a journal of 10,000 records and 64 MiB, never trimmed silently; 2,048 approvals; JPEG sample precision 8, every PNG chunk checksum and the compressed stream verified, nothing after a PNG's end; refresh driven by the caller. The publisher's bounds keep within these.

---

## 6. Window policy

Agreed as written. The Engine **proposes** `broadcastWindow`, the operator confirms a valid start and end per event, and the Engine caches it. `operatingWindow` stays `null` in the export. The source lead is already inside `broadcastWindow.startsAt`, and the Engine's prewarm (15 minutes) applies once to the confirmed start. Example: confirmed 18:30, prewarm from 18:15. Sport-length ends are labelled proposals. Missing, ambiguous or nonexistent instants block automatic arming.

**DST, server side:** local times are converted in Apps Script by **round trip** through `Utilities.formatDate(…, "America/Chicago", …)`. For both candidate offsets (−05:00, −06:00), the publisher formats the instant back to local time. One match gives that instant; zero gives `NONEXISTENT_LOCAL_TIME`; two give `AMBIGUOUS_LOCAL_TIME`. There are no hard-coded calendar rules. **A lead or tail (0.3.2)** is applied to the event's resolved instant in elapsed minutes (a kickoff at 02:30 CST on the fall-back morning with a 60-minute lead opens at 01:30 CST, never "ambiguous"). If the start (or end) has no single instant, the window end derived from it is `null` with source `missing`. An override or a fixed end is its own typed local time, converted on its own.

**A changed window** becomes "pending review" on the Engine. An outage never extends it.

**Cancellation while armed (the owner's decision 8, Nov 14; scoped in 0.3):** a source eligibility change **alone** never issues a Stop. For an already armed window, the Engine shows a notice whose words fit the reason: "Cancelled in the scheduler · confirm Stop" for `CANCELLED`, "Marked finished in the scheduler" for `FINISHED`, and "Board content changed in the scheduler" for a selection that became `incomplete`, `empty` or `removed`. The operator decides. **This never disables** the hard end of the approved window (the sender still stops automatically at its end, whatever notice is open), an explicit Stop, application shutdown, or the Engine's own failure containment.

**Admission vs notification:** a selection that is not eligible, or not `complete`, can't be **newly** armed or prepared for arming. The notice above applies only to a window already armed. Catalog omission is never a Stop (V14), and nothing ever extends an approved window.

**Crew:** out of all three contracts. Any future crew projection needs a separate contract, owner approval and a privacy review.

---

## 7. Cadence and quota

Agreed: the numbers in 0.1 were a hypothesis. Part 1 measures before claiming anything. Settings › Event feed › **Feed health** shows, over 7 days: runs per day, runtime p50/p95, lease waits, abandoned selections, assets written, and the day's total trigger runtime against the account's documented allowance. The 1-minute event-day cadence is adjusted from those numbers before the Engine relies on it. Neither Apps Script triggers nor Drive for desktop are promised within seconds.

---

## 8. Return messages (Part 2): `piraiders-engine-report/1`, 1.0, frozen (Dec 1; the text of draft 0.4.3)

**Version 2 (Q-038, Dec 2; 1.0, frozen):** `piraiders-engine-report/2` is the courier's contract (`courier/report-2.md`, mirrored from the courier repository): the five new kinds `delivered`, `delivery_failed`, `no_space`, `button_map` and `courier_heartbeat` only (this section's four kinds stay version 1), with R1, R4, R5, R10 and R12 amended and D1–D6 added (`courier/AGREEMENT.md`). Version 1 below is unchanged and still read; R1 now reads both (and refuses a half surrogate pair in either), so the 8.7 pack's unknown-version case uses `/3`.

**Status: frozen at 1.0 (Dec 1): both sides pass the 8.7 fixtures; a change is `piraiders-engine-report/2`.** Before the freeze: accepted by the Engine with amendments E1–E8, folded in here (0.4.1). The Scheduler's ingestion is built (2.191.0) for mode B installations that have been paired; it reads nothing from an installation that is not paired, and mode A ingestion waits for the upload test of 8.3. Frozen when both sides pass the 8.7 fixtures. Schema: `r176-schemas/report.schema.json` (where this text and the schema disagree, the schema wins); probes: `r176-schemas/report-probes.js` (30 cases, all as expected; run in the Scheduler's core suite). Draft 0.3.2's points stand: owner ≠ creator ≠ last writer, so no owner check alone; ordering by a durable `reportEpoch` + `reportSequence`; a reused `messageId` with other bytes is a conflict; unknown versions are set aside.

**What the owner sees (his decisions, Nov 14; the proposal's "What the Engine sends back").** "Engine ready: <button> (version N) at <time>", "Couldn't prepare" in red with the reason, and "Engine has an update to load", beside his Loaded ticks on the event's page and in Library › Board, **never ticking or unticking them**. A new Engine Reports tab in the Sheet (it adds itself). No commands travel through Drive: Launch, Next, Stop and Reload stay on the Engine.

### 8.1 Where reports live

- `PiRaiders Broadcast Exchange/From Engine/<installationId>/reports/`. `From Engine` and each leaf are made by the app on the owner's press (Settings › General › Event feed › **Add the stadium PC…**), which also makes the `installationId` (UUID v4, lowercase, the leaf's name; the Engine takes `installationId` from the name of its configured leaf folder and writes nothing unless that name is a lowercase UUID v4, with no separate setting, so the name and the field cannot drift apart (E7)) and shares **that leaf only** with the PC's account as Editor, on his press (decision 6). `To Engine` stays view-only for that account.
- The Engine writes one file per message, name `r<reportEpoch>-s<reportSequence as 10 digits>.json` (example `r1-s0000000042.json`), UTF-8 JSON, no BOM, no duplicate keys, at most **16,384 bytes**. It writes the file whole and never rewrites it. Write to a local temporary name outside the synced folder, then move it in, so Drive for desktop uploads one finished file. On Windows, Drive for desktop is its own drive letter, so that move is a copy and Drive can see the file before the copy ends: nobody relies on it being atomic; R2's 10-minute grace covers it (E8).
- **The app never edits, moves, renames or trashes a file in `From Engine`.** The app may move a `From Engine/<installationId>` folder that no playback system row points to, made at least 14 days ago and with nothing written in it for 14 days, to Old exchange files (Q-091, Dec 19, 2026: agreed by the Engine in its row Q-088; the message, schema and R1–R12 are unchanged, so `piraiders-engine-report/1` stays 1.0). It records what it read in the Engine Reports tab. The Engine deletes its own report files older than 14 days, always keeping its newest one (so the leaf remembers the last `reportEpoch`, E6); a file the app already recorded is not read twice (R8).
- The app reads the leaf on the feed's timed job (every minute on Board-event days, every 15 minutes otherwise: decision 4), listing files changed since its last read minus a 10-minute overlap.

### 8.2 Authority: mode A (folder) or mode B (signed)

Mode A is the plan; mode B is the fallback if the test in 8.3 shows mode A has no firm boundary. The choice is recorded per installation, and a message is checked by that mode only.

- **An installation on the owner's own account (0.4.2).** When the PC's account is the owner's account (the one the app runs as), the app shares nothing, records the installation as same account and mode B, and its folder check is mode A's with no other permission at all on the leaf (no "PC as writer" requirement, no per-file author verdict).

- **Mode A, folder.** Before reading any message in a run, the app checks the leaf: owned by the owner's account; exactly one other permission, the bound PC account as writer; no link or domain sharing; and the same for `From Engine` and the exchange folder above it (no other writer can reach the leaf by inheritance). If any check fails, the app reads nothing from that leaf, logs `NOT_AUTHORIZED` once per run and shows "Engine reports paused: the stadium PC's folder is shared with someone else" in Settings › General › Event feed. For every file, Drive's `owners`, `lastModifyingUser` and the newest revision's `lastModifyingUser` must all be the bound account; otherwise the file is set aside as `NOT_AUTHORIZED`.
- **Mode B, signed.** **Pair the Engine…** makes a 32-byte secret, keeps it in Script Properties and shows it **once** on the owner's screen (52 base32 characters, in groups) for typing into the Engine's local secret store. The code is RFC 4648 base32 (alphabet `A`–`Z`, `2`–`7`), upper case, no padding, shown in groups of four separated by spaces; the Engine ignores spaces and dashes, accepts lower case, and decodes it to the 32 key bytes, which are the HMAC key as they are (no hashing, no text encoding). Example in the 8.7 pack's README. It is never written to a file, the Sheet, a log, a manifest, a filename or a chat. Each message carries `auth = { alg: "HMAC-SHA256", keyId, mac }`, where `mac` is lowercase hex HMAC-SHA256(secret, UTF-8 bytes of JCS(the message without `auth`)). A wrong or missing `mac`, or a retired `keyId`, sets the message aside as `NOT_AUTHORIZED`. Re-pairing makes `k<n+1>`; `k<n>` is retired at once. Mode B still requires the leaf's sharing to pass mode A's folder check.

- **One code (Dec 26, 2026).** People enter one code and never a key number. After the 13 groups above, the Scheduler shows a 14th group of 4 base32 characters, 20 bits: the number `n` of `keyId` `k<n>` (14 bits, 1 to 9999), then the first 6 bits of SHA-256 over the UTF-8 text `piraiders-pairing/1:` + the 52 characters + `:` + `keyId`. The Engine and Courier take `keyId` from it and refuse a code whose check fails. The key, `keyId`, `auth` and every message are unchanged, so existing pairings stay. An older Engine or Courier takes the first 13 groups and `k<n>`, which the Pair… window gives under "Does it ask for a key number?". A newer one given only 13 groups, from an older Scheduler, asks for the key number. Example: the pack's `k2` secret is `R45J YHJO JNPW A4MC SOSL LRWX 5D4Q UGZM HVHF 6YDR QKJ2 JNOG 27UA AAFH`.

- **Which PC a code is for (Dec 30, 2026).** The Scheduler keeps `From Engine/paired.json`, beside the installations' folders: `{ contractVersion: "piraiders-paired/1", systems: [{ installationId, boardKey, name, kind, keyId, check }] }`, one entry per paired playback system, ordered by `boardKey`. `kind` is the row's Kind. `check` is lowercase hex HMAC-SHA256(the 32 key bytes, UTF-8 `piraiders-paired/1:` + `installationId` + `:` + `keyId`); it can't be mistaken for a message's `mac`, which is always over JSON. The key is never in the file. Setup shows `name` instead of folder ids. A typed code belongs to the entry whose `keyId` and `check` it makes. The Engine and Courier refuse a code that belongs to another entry than this PC's. A file that is missing, damaged, unknown or not yet synced, or a code that belongs to no entry, decides nothing: pairing goes on as before.

### 8.3 The upload test (on the stadium PC, before either mode is built)

Not run for an installation on the owner's own account (0.4.2): that one is mode B. Otherwise, the owner and the Engine run it with Drive for desktop on Windows, with the PC's real district account. The app's part is a read-only **Check the stadium PC's folder** button that lists, for each file in the leaf, its name, size, `owners`, `lastModifyingUser`, the newest revision's author, and whether the folder checks of 8.2 pass. No content is read or recorded.

1. The PC writes three report files through Drive for desktop (made-up content), one of them replaced once.
2. The owner drops a file into the leaf from his own account, and copies one of the PC's files there.
3. Pass for mode A: every PC file shows the PC account in all three fields, every file from step 2 shows the owner's account in at least one, and the folder checks pass. Otherwise mode B.

### 8.4 The message

Every message carries `contractVersion` (`piraiders-engine-report/1`), `messageId` (UUID v4, new per message), `installationId`, `reportEpoch` (1…999,999; see "Report epoch" below), `reportSequence` (1…9,999,999,999), `observedAt` (an instant with an offset; diagnostic only, never used for ordering), `engineVersion`, the `feedId` and `epoch` the Engine is bound to, and `kind`:

| `kind` | Carries | When the Engine writes it | The app shows |
|---|---|---|---|
| `prepared` | `subject`: the descriptor it verified and pinned (`selectionId`, `generation`, `generationSequence`, `manifestSha256`, `playbackFingerprint`) | after a selection is fully verified and decoded | Engine ready: <button> (version N) at <time> |
| `preparation_failed` | `subject` and `failure: { code, detail, willRetry }` | after a refusal, or after a wait passed its 15 minutes (5.3) | Couldn't prepare, in red, with the reason |
| `update_available` | `subject` (what it plays now) and `available` (the newer generation it verified and has not loaded) | when a newer `playbackFingerprint` is ready and not yet reloaded. "Verified" means the newer descriptor came from a catalog and `current.json` the Engine accepted (schema, V rules, fence); its pictures are checked on Reload, not before, and a failed Reload sends a `preparation_failed` (E3) | Engine has an update to load |
| `heartbeat` | `engine: { catalogSequence, rebindRequired, waitingCount }` | at start, whenever any `engine` field changes, and otherwise every **15** minutes while running (E5) | "Stadium PC last heard <time>" in Settings › General › Event feed |

**Report epoch (E6).** The Engine keeps its counter in its exchange journal. If the counter is lost (reinstall, new disk), the new `reportEpoch` is the larger of (the highest epoch among file names in the leaf + 1) and (whole hours since 2026-11-01T00:00Z, capped at 999,999). It never reuses an epoch, even with an empty leaf.

**Waits and `TIMEOUT` (E4).** The Engine starts a wait clock per descriptor when a wait first occurs (5.3). After 15 minutes it sends one `preparation_failed` / `TIMEOUT` with `willRetry: true` for that descriptor, and keeps waiting; it never sends a second `TIMEOUT` for the same descriptor.

**Failure codes (closed).** `MANIFEST_MISSING`, `MANIFEST_MISMATCH`, `TIMEOUT`, `STORAGE_FULL`, `INTERNAL_ERROR` (detail null); `ASSET_MISSING`, `ASSET_MISMATCH`, `DECODE_FAILED` (detail = the asset's SHA-256, so the app names the picture from its own ledger and no file name travels back); `VALIDATION_FAILED` (detail = the V rule, `V1`…`V20`, when the Engine's gate names one, else null; never the gate's own code (E2)); `LIMIT_EXCEEDED` (detail = `bytes`, `dimensions`, `pixels`, `occurrences`, `assets`, `total_bytes`, `decode_time` or `prepare_time`). The app's words for each are its own; the Engine sends no free text.

**8.4a How the Engine's own failures map onto the list** (the Engine's first mapping; its producer pins it with tests):

| Engine condition | Code | `detail` |
|---|---|---|
| Manifest absent or unreadable and still syncing | none while waiting; after 15 minutes `TIMEOUT` (E4) | null |
| Manifest absent for good (a newer catalog dropped its path) | `MANIFEST_MISSING` | null |
| Manifest bytes do not match the descriptor | `MANIFEST_MISMATCH` | null |
| A picture absent after the wait / its bytes do not match | `ASSET_MISSING` / `ASSET_MISMATCH` | the asset's SHA-256 |
| A schema, integrity, timing or problem-state gate refuses | `VALIDATION_FAILED` | the V rule when the gate names one, else null (E2) |
| A picture does not decode | `DECODE_FAILED` | the asset's SHA-256 |
| A size or count bound | `LIMIT_EXCEEDED` | `bytes`, `dimensions`, `pixels`, `occurrences`, `assets` or `total_bytes` |
| Decoding or preparing over its time budget | `LIMIT_EXCEEDED` | `decode_time` or `prepare_time` |
| The cache disk is full | `STORAGE_FULL` | null |
| Anything else | `INTERNAL_ERROR` | null |

Not reported, accepted by both sides: a failure before any descriptor exists (an unreadable catalog has no `subject`; it shows as a heartbeat whose `catalogSequence` stops rising), and the operator's own Launch, Next and Stop (decision 6 keeps commands and play state on the Engine).

**Privacy.** No field can hold free text, names, crew, file names or paths (the schema has no other fields: `additionalProperties: false`). Reports are about decks, never people.

### 8.5 Ingestion rules beyond the schema (R1–R12)

The app checks these in order; the first that fails decides. A **set-aside** message is recorded in Engine Reports with its code and never changes a status.

- **R1.** Bytes over 16,384, not UTF-8, a BOM, a duplicate key, a non-integer number or an integer over 2^53−1: `UNREADABLE`. A `contractVersion` other than `piraiders-engine-report/1`: `UNKNOWN_VERSION`. Otherwise not schema-valid: `SCHEMA_INVALID`.
- **R2. Partial files.** An `UNREADABLE` or `SCHEMA_INVALID` file is not recorded until 10 minutes after the app first saw it (Drive for desktop may still be uploading); it is retried on each read and recorded only then.
- **R3.** The file name must equal `r<reportEpoch>-s<reportSequence, 10 digits>.json` from the message, and `installationId` must equal the leaf's name: `NAME_MISMATCH`.
- **R4.** `feedId` and `epoch` must equal the current `feed.json`: `FEED_MISMATCH` (the Engine still bound to an old feed). Except a `heartbeat` (E1): one on an old `feedId`/`epoch` is **recorded and shown**, never set aside, as "Stadium PC is bound to an old feed: rebind it on the PC" in Settings › General › Event feed, so the owner sees why the other kinds are set aside. It passes on to R5–R12 like any heartbeat.
- **R5.** Every descriptor (`subject`, `available`) must equal, field by field, a generation this feed published (the app's journal of commits): `NOT_PUBLISHED`. For `update_available`, `available.selectionId` equals `subject.selectionId` and `available.generationSequence` is higher: `NOT_PUBLISHED`.
- **R6.** Authority (8.2) for the installation's mode: `NOT_AUTHORIZED`. Mode A's file checks run on Drive's metadata before the bytes are read, so a file failing them is never parsed; mode B's `mac` is checked here, after R1.
- **R7. Duplicates.** A `messageId` already recorded with the same SHA-256 of bytes: ignored (not recorded again). With other bytes: `MESSAGE_CONFLICT`.
- **R8.** A `(installationId, reportEpoch, reportSequence)` already recorded under another `messageId`: `SEQUENCE_CONFLICT`.
- **R9. Order.** Messages are ordered by `(reportEpoch, reportSequence)`. `reportEpoch` only goes up (the Engine raises it when it lost its counter); `reportSequence` only goes up within an epoch and may start again at 1 in a new one. A message lower than the highest one already recorded for its installation is recorded as history (`STALE`) and changes nothing.
- **R10. Current status.** For each selection, the status shown is the newest applied message about it (`prepared`, `preparation_failed` or `update_available`). A status about a generation older than the one now published says so: "Engine ready: Senior Night (version 17); version 18 published since".
- **R11.** A selection no longer in the catalog keeps its last status in Engine Reports and is no longer shown.
- **R12. Bounds.** At most 500 new files are read per run (oldest first, the rest next run); at most 10,000 rows are kept in Engine Reports (the oldest set-aside rows are trimmed first, then history; the newest applied row per selection is never trimmed). Heartbeats take **one row per installation**: an applied heartbeat replaces that installation's heartbeat row, so they never fill the tab (E5). R7 and R8 still check a heartbeat against the one row kept, and R9 against everything recorded. A heartbeat that R9 finds older than the one kept is not recorded at all (0.4.3), so a re-listed old heartbeat never adds a row. Within one installation, "newest" in R10 is by (`reportEpoch`, `reportSequence`), never by the time received.

### 8.6 What the Engine Reports tab holds (a Sheet layout change in Part 2)

One row per recorded message, except heartbeats: one row per installation, replaced by each newer applied heartbeat (E5). Columns: Received, Installation, Report epoch, Report sequence, Message ID, Bytes SHA-256, Kind, Selection ID, Generation, Failure code, Detail, Result (`applied`, `STALE` or the set-aside code), Observed at. No names, no file paths, no free text.

The tab's exact columns (0.4.3): **Received** (the app's local time when it recorded the row), **Installation**, **Report Epoch**, **Report Sequence**, **Message ID**, **Bytes SHA-256** (of the file's bytes; the row's key), **Kind**, **Selection ID**, **Generation** (for `update_available`, the newer one), **Failure Code**, **Detail** (a failure's detail; for a heartbeat the app's own words for its numbers, e.g. `catalog 5; waiting 0; rebind required; old feed`), **Result**, **Observed At**. A file the app could not parse has only Received, Installation, Bytes SHA-256 and Result. The page never loads the tab; the app reads it only to apply R7–R12 and to show 8.0's lines.

### 8.7 Fixtures (Part 2)

Made like section 9's: by the real ingestion code, against made-up messages and made-up Drive metadata, with a hand-written `expected.json` per case. Cases: each kind applied; each R code once; a partial file that becomes whole within 10 minutes; one that never does; a new `reportEpoch` restarting the sequence; a stale message after a newer one; mode B with a right, wrong and retired key; a folder shared with a third account; a file whose newest revision is by the owner; a heartbeat on an old feed, recorded and shown (E1); `VALIDATION_FAILED` with a null detail (E2); a second heartbeat replacing the first in Engine Reports (E5).

**Made (0.4.3):** `tests/fixtures/engine-reports/`, 23 cases written by `tools/engine_report_fixtures.js` through `Core.engineReportRead` (the function the app runs). Each case: `case.json` (installation, feed, the published descriptors, the pairing key `k2` with `k1` retired, the folders' made-up permissions, each read's files with their made-up Drive metadata and minutes), `read<N>/<file>` (the bytes as an Engine would write them; mode B ones are signed) and a hand-written `expected.json` (each file's result per read: `applied`, `STALE`, a set-aside code, `wait` inside R2's 10 minutes, `ignored` when already recorded, or `paused` when the folder checks fail; then what the app shows). The Engine's producer passes the pack when, for every case, the messages it writes for the same inputs give the same results here, and its own signing gives the same `mac` for the signed files.

---

## 9. The fixture pack: how it will be made

These fixtures are produced **by the Scheduler's real publisher code, not written by hand**, so they can't drift from it.

- **Part 1a** (unlocked now; no Drive, triggers, sharing or Sheet change): the pure publisher in `src/core/` (selection building, identity, order, timing objects, fingerprints, JCS, manifest/current/catalog) plus a build-time generator, `tools/engine_fixtures.js`. The generator runs that code against **made-up** scheduler data and writes `tests/fixtures/engine-exchange/<case>/` as complete `To Engine` trees. Each has real PNG bytes (Node zlib) and real JPEG bytes (rendered by headless Chromium at build time), with matching SHA-256s, plus an `expected.json` per case. The Scheduler's test suite validates every tree against the schemas and V1–V20. **Independent checks (0.3):** the golden vectors (JCS, `selectionId`, both fingerprints) are generated twice, by the publisher's ES2019 code and by a separate build-time Python script (`tools/engine_vectors.py`, standard library only, never run by the owner), and the generator fails if the two disagree. Each case's `expected.json` is written by hand from this contract, not from the publisher's output. The Engine's own validator remains the consumer-side proof.
- **Cases** (their list, numbered as theirs): 1 one season Button Key at two events; 2 two boards at one venue and event/season label sharing; 3a repeats, 3b natural order ≠ Sheet row order, 3c a rename-driven reorder and a blank-Button rename making a new identity; 4 same Drive ID with new bytes, a tick-only change (metadata generation, same `playbackFingerprint`), an unconverted deck, a missing file, `empty`, `removed`, `lineage: null`; 5 an export abandoned by the fence, two exports in order of commit, catalog/pointer arriving before the manifest and assets, a same-sequence conflict, a reset epoch; 6 a corrupt asset replaced, a `(1)` duplicate name, GC off; 7 a missing end, a sport-length end, the Nov 1 2026 fall-back hour, the Mar 8 2026 spring gap, a cancellation; 8 deferred with Part 2.
- **Added in 0.3 (their section 6):** 2c an event with a blank Board whose season selection is `complete`; 5f a stale holder after takeover (its pointer writes refused, its manifest an orphan); 5g a save during publication (the newer dirty version survives the clear); 5h crash after the manifest, with Script Properties rolled back (the next sequence skips the orphan); 5i an epoch reset that never reuses a path; 5j cross-file mismatches (catalog vs current vs manifest; path vs fields); 5k forged fingerprints; 5l a tick-only generation (same `playbackFingerprint`, no reload); 9a–9f limit boundaries (exactly at and one over 20 MiB, 8,192 px, 16,777,216 px, 500 occurrences, 500 assets, 512 MiB); 9g the bounded over-limit diagnostic for 501 occurrences, 501 unique assets, and unique bytes over 512 MiB made of individually valid images (0.3.1); 5m a stale holder that tries to reserve a sequence or trash an asset and is refused (0.3.1); 10a the Engine's seven schema probes, each now rejected.
- No real names, IDs or board names: the generator uses the scheduler's made-up preview data. The Engine repository is public, so it must store only these synthetic trees.

- **Added in 0.3.2 (the Engine's fixture results):** `publisherAudit` and `rebindRequired` in `expected.json`; `prior` written out; 01 step 2 (`occurrenceCount` is informational); 05d step 4 (V10 alone); 05e step 3 (rebind with history); 05j steps 2, 3 and 5 (an unpinned copy is valid for a consumer; descriptors that agree; the copy pointed at is V17); 05n (an event omitted from a newer catalog: absence); 07 step 2 (catalog timing is for listing only); 09h (baseline JPEGs at 16,777,216 pixels and 4032 × 3024); 09i (repeated identical bytes, counted once, at and one over 512 MiB); `wire` on each instant vector.
---

## 10. Live Slides decks (the owner's decision 7; Part 3, after Parts 1 and 2)

A deck linked to a Board button stays linked. The publisher checks the deck's Drive `modifiedTime` and `version` on the feed's schedule. When it changes, the publisher re-renders the slides (Slides API thumbnails, 1600 px PNG, as today) **automatically**, updates the button's picture rows, and adds a To-do item for the owner to check the result. The picture rows keep stable identities: **`occurrenceKey` = `attachmentKey + ":" + slideObjectId`** (changed in 0.3). `attachmentKey` is the stable key of that one deck attachment on that button (a new record created when the deck is linked), so the same deck attached twice to one button gives two distinct sets of keys. Slides object IDs survive reorders and edits. **Migration from Part 1:** turning an already-converted button live replaces its picture rows. The old File Key occurrences appear as removed from the selection, and the new `attachmentKey:slideObjectId` occurrences are added. No ancestry is inferred from filenames, and older `lineage: null` pictures stay unlinked. **Activation gate (the owner's decision 7, stated deliberately):** a re-render is published at once as a new generation. It is **not** held back for the owner's review, and a later routine Reload on the Engine may activate it. The owner's To-do item checks after the fact that the update happened, and is not an approval gate. He chose this knowing coaches may edit right before an event. This stays deferred with Part 3 and is not part of Part 1. `lineage` carries `slideObjectId`. A slide whose new render has the same SHA-256 reuses its asset. Whether Google renders an unchanged slide to identical bytes is **to be tested**; if it doesn't, every slide of a changed deck becomes a new asset, while its occurrence keys stay the same. The Engine sees a new generation (`playbackFingerprint` changed), and nothing activates without its Reload. Coaches are told to allow about 15 minutes or more.

**Part 3a, built (2.193.0, Nov 30):** Slides to pictures makes a new `attachmentKey` at each run and writes every picture's lineage (`deckDriveId`, `slideObjectId`, `slide`, `slides`, plus the source-only `attachmentKey`, section 1). The publisher keys such a picture **`attachmentKey:slideObjectId`** (at most 64 + 1 + 128 = 193 characters, inside the 200 bound); `fileKey` stays the File Key. A second row with the same live key in one selection (a copied row) falls back to its File Key, so V2 holds. Pictures made before 2.193.0, and any row whose lineage has no valid `attachmentKey`, keep their File Key. The schemas are unchanged except `occurrenceKey`'s description. Not built yet: the timed check of the deck's `modifiedTime`/`version`, the automatic re-render, and the owner's To-do item (Part 3b).

**Part 3b, built (2.194.0, Nov 30):** the check uses the deck's Drive `version` (each picture's source-only lineage keeps the version it was drawn from, `ver`, and the SHA-256 of its render, `sha`). On the feed's schedule, before the publish, a changed deck is re-rendered (1600 px PNG) and the button's picture rows updated by `occurrenceKey`: a slide whose new render has the same SHA-256 keeps its picture (no new asset); a changed slide keeps its row and key with a new picture; a new slide gets a row; a removed slide's row goes. The publish in the same run carries the new generation; the owner's To-do item follows ("<button> deck updated (N slides, M changed)"), after the fact. A board with a picture size gets the 1600 px PNG until the owner converts again. Still to test: whether Google renders an unchanged slide to identical bytes.

---

## 11. Status after the Engine's review of 0.2

Confirmed by the Engine: the tuple-hash `selectionId` and `templateButtonKey`; shared assets; the two fingerprints and the reload rule; feed/epoch/rebind; the window policy. The live-deck key is amended (section 10) and deferred with Part 3.

**What we ask the Engine to confirm for 0.3:** the fenced commit (4.2 step 5) and the journal (4.6) as equivalent to the guarantees it asked for; the row-preserving `BOARD_UNRESOLVED`; the rescoped eligibility; V15–V20; and the bounds table as its first profile. Part 1a (publisher code + fixtures + vectors) follows from lane D. Both sides then run the cases, and only then are the three contracts frozen.

Neither side labels these contracts frozen, deployed or interoperable until both pass the section 9 cases. Section 8 (`piraiders-engine-report/1`) is the exception that has met its own test: both sides pass the 8.7 cases, and it is frozen at 1.0 (Dec 1).
