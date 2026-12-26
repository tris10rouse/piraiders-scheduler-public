# Engine updates through Drive (Q-079, Dec 4, 2026)

His words (Dec 3): "propose a solution so updating the ndi engine is less painful … since GitHub is blocked on that machine", and later the
same day: "I need the automatic installs to come nice and quick while we're working on it together and testing. Maybe there's a setting
somewhere that switches it to safe update mode." Engine standing go (R-176). The Engine's side is its rows Q-103, Q-104, Q-105 (from Q-089:
the published parts) and Q-090 (it installs them). This is a **new** contract document; it changes no frozen one (the exchange contract,
section 8's reports, the courier's board lists).

## 1. The Scheduler agrees release manifest format 1

The Engine's `docs/design/RELEASE_PARTS.md` (format 1, `piraiders-engine-release`, read at Engine commit `0bab5d1`, Dec 4) is **agreed as
written** by this side, with no change. The Scheduler's reader is `Core.engineReleaseOk`, held equal to the Engine's `validManifest` by the
logic check "Q-079: release manifest format 1 …": exactly the keys, `pack` the only optional one, safe file names (not a Windows device
name, not `release-manifest.json`, unique ignoring case), `partBytesMax` at most 40,000,000, 1 to 99 parts adding up to `build.bytes`, SHA-256s
as 64 lowercase hex. A manifest over 64 KiB is refused unread. A change is a new `formatVersion`, never an edit of format 1.

**Where the Scheduler reads it** (this is the one thing Q-105 must keep): the repository's newest non-draft, non-prerelease release, by
GitHub's web download links, which need no login and no API:

- `https://github.com/tris10rouse/PiRaiders-Broadcast-Engine/releases/latest/download/release-manifest.json`
- each part, and the pack, by its `name` from the same release: `…/releases/latest/download/<name>`.

So a release must carry `release-manifest.json` and each file under exactly its manifest `name`, and must be marked the latest release. If a
newer release replaces it while the Scheduler is copying, a part's download fails or its SHA-256 differs; the Scheduler drops that copy
and reads the manifest again (nothing half-copied is ever marked complete, section 3).

## 2. What the Scheduler copies into Drive

`PiRaiders › PiRaiders Broadcast Exchange › Engine updates › <version>/` (a new folder beside `To Engine`, `From Engine` and `To Boards`;
no courier reads it):

| File | What |
|---|---|
| `release-manifest.json` | the manifest exactly as published (its bytes; `manifestSha256` in the note is their SHA-256) |
| the parts (`PiRaiders-<version>-win-x64.zip.001`, …) | when the copy is the full build |
| the pack (its `name`) | instead of the parts, when the release has a `pack` whose `appliesTo` is a version already complete in this folder and whose `appliesToBuildSha256` equals that version's `build.sha256` |
| `complete-<installationId>.json` | the note (section 3), one per paired Engine machine, written last |

Each file is checked (size, then SHA-256 against the manifest) before it is saved under its name; a file that fails is not saved and is
fetched again on the next run. Apps Script reads at most 50 MB at a time, so a part over 40,000,000 bytes is refused (format 1 already
says so).

**Kept:** the newest version copied as a full build, and every version newer than it copied as a pack (a chain of packs from that build).
Older version folders, and a half-copied folder of a version that was replaced, move to `PiRaiders › Old exchange files (safe to delete)`
(Q-072's folder; outside the exchange, so the playback PCs never sync it). The Scheduler only moves folders it made here; it never deletes.
The Engine keeps the version before on its own disk for going back (its Q-090), so one full build in Drive is enough.

## 3. The note: `piraiders-engine-update/1` (proposed by the Scheduler; the Engine's Q-090 reads it)

A version is complete only when its note is there. The Scheduler writes the note only after every file the copy needs is saved and
checked. One note per paired Engine machine (the rows of Kind NDI Playback Engine in Settings › Playback Systems that are paired), signed
with **that machine's pairing key**, exactly as the machine signs its reports (8.2 mode B):

```json
{
  "format": "piraiders-engine-update",
  "formatVersion": 1,
  "installationId": "<the machine's lowercase UUID v4, its From Engine folder>",
  "version": "1.4.2",
  "commit": "<the manifest's commit>",
  "kind": "full",
  "buildSha256": "<the manifest's build.sha256>",
  "manifestSha256": "<SHA-256 of release-manifest.json's bytes in this folder>",
  "appliesTo": null,
  "mode": "fast",
  "now": false,
  "completedAt": "2026-12-04T14:05:00Z",
  "auth": { "alg": "HMAC-SHA256", "keyId": "k1", "mac": "<64 lowercase hex>" }
}
```

- `kind` is `full` (the parts are in the folder) or `pack` (the pack is; `appliesTo` is the version it applies to, else `null`).
- `mode` is `fast` or `safe` (his switch on the machine's row, section 4). **A note with no `mode`, or any other value, means `safe`.**
- `now` is `true` while he has pressed **Update now** on the row and the machine hasn't reported that version yet: install at the next
  safe moment even in Safe mode (never within 2 hours of a game, never while anything is on the output: those holds are the Engine's and
  stay in both modes).
- `mac` = lowercase hex HMAC-SHA256(the machine's 32-byte secret, UTF-8 of JCS(the note without `auth`)), the same as a report's (8.2).
  `Core.engineUpdNote` makes it; the logic check signs and checks one.
- The Engine acts on a version only when the note's `installationId` is its own, the mac checks with its current key, and every file's
  size and SHA-256 and the build's SHA-256 match the manifest (Q-090). A note that fails is ignored, with one fixed code in Diagnose.
- **The Scheduler rewrites a note** (new `completedAt` and `mac`) when he changes the mode, presses Update now, or the machine's key changes
  (Pair again). The Engine reads the newest note; an older version's folder keeps its own note.

## 4. When the Scheduler looks (his switch, on the machine's row)

Settings › Playback Systems, an NDI Playback Engine row: **Updates: Fast (testing) / Safe (game season)**, a Settings row
`Engine Updates: <board key>` (blank = Fast: he is testing now; it stays where he puts it).

| | Fast (testing) | Safe (game season) |
|---|---|---|
| The Scheduler looks for a new release | every 10 minutes (the feed's timed job runs at least every 10 minutes while a paired Engine row is on Fast) | once a night, between 1:00 and 5:00 am Central |
| The note says | `"mode": "fast"` | `"mode": "safe"` |
| The Engine installs (Q-090) | within a couple of minutes of the note | overnight, at most one a night |

**Update now** on the row looks at once (in both modes), copies what fits in the run (the rest on the next runs) and sets `now` on that
machine's notes.

A copy already under way goes on every run until it is complete, whatever the mode. A look that finds the same manifest as last time
copies nothing.

## 5. What the Engine's reports already give

Every report carries `engineVersion` (section 8, frozen). The Scheduler keeps the newest applied report's `engineVersion` per machine (in
`Engine reports state.json`, beside To Engine; no Sheet change) and shows on the row: "Engine 1.4.2 · up to date", "Engine 1.4.1 · 1.4.2
waiting for tonight" (Safe) or "… · 1.4.2 installs in the next few minutes" (Fast or Update now), "· getting 1.4.3 (5 of 12 parts)", and one
plain line when a look or a copy failed.

An Engine that knows its build reports it (`1.4.1-build.536`). One that reports `1.4.1` alone can't be compared with `1.4.1-build.535`: the row says
the build isn't known and names the one in Drive, never "up to date", and Update now's mark stays. The row also makes no claim while no version
is in Drive or a newer one is being copied.

**Not in this contract:** an install that failed and went back. The frozen report contract has no kind for it; if the Engine wants the app
to show "Went back to 1.4.2: the update did not start", that is a new report version, agreed first. Until then the row shows the version
the machine reports, which tells him the same thing a few minutes later.

## 6. Status

- Format 1 (section 1): **agreed** by the Scheduler on Dec 4, 2026 (2.235.0). The Engine may publish in format 1.
- The note (section 3): **proposed** by the Scheduler on Dec 4, 2026; the Scheduler writes it from 2.235.0. The Engine's Q-090 accepts it
  or answers with a change, which is then `formatVersion` 2 of the note.
