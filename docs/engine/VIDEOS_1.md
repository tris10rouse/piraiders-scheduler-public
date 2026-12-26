# Videos on the playback PC: `piraiders-videos/1`

**Status: agreed, 1.0, December 26, 2026. Frozen.** A change is version 2, never an edit. The owner asked for it on December 26, 2026 (Engine issue #315).
It sits beside the frozen contracts and changes none of them: `R-176` below is `R-176-engine-contract.md`. The schema and made-up examples are in `videos-1/`;
the Engine keeps them byte for byte. Where the schema and this text differ, this text wins.

## 1. In one paragraph

A video is one MP4 or MOV file from the owner's Drive, lined up on a game as its own item. The Scheduler has Drive copy each file once, named by its SHA-256, and
publishes one list: which video is on which game, playback system and output, what happens at its end, and whether its sound is sent. A video is never a
picture selection any more, so an Engine that knows nothing of videos sees nothing new.

## 2. Files

Under the configured **To Engine** root:

```
videos/catalog.json                     section 3
videos/files/<sha256>.mp4 or .mov       section 5
```

An Engine without videos never opens `videos/`. The transport rules are R-176's: UTF-8 JSON, no BOM, no duplicate key, no unpaired surrogate, whole numbers.
Every member is required and no other member is allowed.

## 3. `videos/catalog.json`

At most 5,242,880 bytes, 800 events, 100 videos on one event and 1,000 files. It is replaced whole, only when something but `generatedAt` changed.

- Root: `contractVersion` (`piraiders-videos-catalog/1`), `feedId` and `epoch` (those of `feed.json`), `videosSequence`, `generatedAt`, `schoolYear`, `systems`, `events`, `files`.
- `videosSequence` is its own counter in the Scheduler's journal and never goes back. The same number with other bytes is refused.
- `systems` has the shape and rules of `systems` in `EVENT_CATALOG_2.md` section 2.
- `events[]`: `eventKey`, `displayName`, `eventDate`, `eligibility`, `timing` as in the event catalog, and `videos`. An event with no video is left out.
- `videos[]`:
  - `position` runs 1 to n in the event, across its systems.
  - `videoId` is `vid_` and the 32 characters that `sel_` would have for the same button (R-176 2.4). It stays the same while the video stays on the game, also when its file is replaced.
  - `systemKey` is one of `systems`. An Engine reads only the videos of a system that lists its own installation id.
  - `displayLabel` is its name, 1 to 200 characters. `output` is `1`, `2` or `3`.
  - `atEnd` is `black` (the output goes to black), `hold` (the last frame stays) or `loop` (it starts again until something else is pressed).
  - `sound` is `true` when its sound is sent.
  - Exactly one of `fileKey` and `problem` is `null`.
- `files[]`: `fileKey` (`f1`, `f2`, …), `type` (`mp4` or `mov`), `byteLength`, `sha256`, and `deliveryPath`, which is exactly `videos/files/` + `sha256` + `.` + `type`. Each is used at least once.

A `problem` is `{ "code", "detail" }`:

| `code` | `detail` | Meaning |
|---|---|---|
| `WAITING` | `copying` | Drive has not copied it into the exchange yet. The next list has it |
| `MISSING_FILE` | `no_drive_id`, `trashed`, `no_access`, `not_found` | its file can't be read |
| `UNSUPPORTED_VIDEO` | `type`, `too_large` | not an MP4 or MOV, or over 4,294,967,296 bytes |
| `LIMIT_EXCEEDED` | `total_bytes` | the files before it in this list are 53,687,091,200 bytes together, or 1,000 |

A list with an unknown code, detail or member is refused whole, and the Engine keeps the one it has. A missing or unreadable file changes nothing. Neither is ever a Stop.

## 4. What the Engine does with it

- **Order.** On each output the event catalog's media comes first, then the videos by `position`, then the graphics. The owner can change that at the PC.
- **Changes during a game wait**, from the game's warm-up until its window ends, as for other media.
- **The file comes to the PC before the game.** The Engine copies it to its own disk while no game is on, checks length and SHA-256, and plays only that copy.
- **What plays is the Engine's to say.** The Scheduler sees only the file's type. The Engine opens each file itself, and says on its own screens why one can't play.
- **A video that can't play never takes anything off.** A press on it is refused and what is on stays on.

## 5. Copies and clean-up

Drive makes the copy, so the video's bytes never pass through the Scheduler. A copy is named only after Drive's own MD5, SHA-256 and length for it are the source's.
A copy the list no longer names is moved out 7 days after it was made, or later.

## 6. How the Scheduler knows

`catalogs` in the capabilities file (`EVENT_CATALOG_2.md` section 5) gets one more entry, `piraiders-videos/1`. The Scheduler puts a system's videos on the list when at
least one machine paired with it says so. When none does any more, the last list stays as it is.

Not in version 1: videos inside a slideshow, Send now for videos, start and end points, and reports to the Scheduler about videos.
