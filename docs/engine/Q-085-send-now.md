# Send now for the Engine: `piraiders-send-now/1`, draft 0.1 (the Scheduler's proposal)

**Agreed and frozen (1.0):** the Engine agreed this as written on Dec 11, 2026; its answer is `SEND_NOW.md` beside this file and the
schema is `r176-schemas/send-now.schema.json`, both copied unchanged. The Scheduler built section 4 in Q-085.

Written Dec 4, 2026 for Scheduler row Q-085 and Engine row Q-111 ("Send now: media sent during a game is accepted and loaded"), against
Scheduler 2.239.1. The Engine's in-game hold is its row Q-095 (`HELD_IN_GAME`). **Nothing here is built and nothing is frozen.** It is a new,
small contract beside the frozen ones: `R-176-engine-contract.md` (catalog, selection, current and feed `/1`, report `/1`) and the courier's
`piraiders-board-list/1` are not changed by a word. An Engine that has not built Q-111 never opens the new file, so nothing it does today
changes. Until the Engine agrees in writing, the Scheduler offers no Send now for an NDI Playback Engine playback system.

The owner's words this rests on (chat, Dec 4): asked "Media added to a game while it's on is held and never reaches the Engine. Do you want a
way to push it mid-game?", he answered "I want a way to push it mid game as well." Engine standing go (R-176).

## 0. In one paragraph

Today the Engine accepts nothing new for a game from its 15-minute warm-up to its end (Q-095). The courier already solved the same thing for
Daktronics machines (Q-056): Today › Needs you shows "Waiting until after <game>: <media>" with **Send now** and **Wait until after**, and the
board list carries `sendNow` per file (`board-list.md`, L12). This proposal gives the Engine the same mark, per selection and per game, in one
small file the Scheduler publishes in the same fenced commit as the catalog. With the mark set, the Engine prepares and loads that selection's
newest generation during the game, **never over what is on air**. Removing media during a game is not sped up.

## 1. Where it lives

```
To Engine/
  feed.json, catalog.json, selections/, assets/, .publisher/     unchanged (R-176)
  send-now.json                                                  new: piraiders-send-now/1
```

Written by the same fenced publication as everything else (R-176 4.2), **before** `catalog.json` in each commit, with the same `feedId`,
`epoch` and a `catalogSequence` equal to the catalog it goes with. Absent means "no marks" (never an error, never a wait).

## 2. The file

```json
{
  "contractVersion": "piraiders-send-now/1",
  "feedId": "<as feed.json>",
  "epoch": 3,
  "catalogSequence": 418,
  "generatedAt": "2026-12-04T18:52:10-06:00",
  "marks": [
    {
      "eventKey": "EV1501",
      "selectionId": "<as the catalog entry>",
      "generationSequence": 7,
      "sendNow": "2026-12-04T18:40:00-06:00",
      "until": "2026-12-04T21:30:00-06:00"
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `eventKey` | the game the press was made for; the selection must be listed under this event in the catalog of the same `catalogSequence` |
| `selectionId` | as in that catalog entry |
| `generationSequence` | the generation he pressed Send now for. A newer generation of the same selection during the same game is **not** covered: it is held again and the Scheduler shows a new row (as the courier's mark is per `version`) |
| `sendNow` | when he pressed Send now (RFC 3339 with offset, America/Chicago), the same meaning as the courier's `sendNow` |
| `until` | the end of that game's window as the Scheduler sees it (`broadcastWindow.endsAt`); after it the mark means nothing and the Scheduler stops publishing it |

Bounds: at most 500 marks; the file under 262,144 bytes; no duplicate (`eventKey`, `selectionId`). Unknown `contractVersion`, a `feedId` or
`epoch` that differs from `feed.json`, or a malformed file: the Engine ignores the whole file (no marks) and may report it; it never Stops.

## 3. Rules

- **S1. The mark only lifts the hold.** With a mark matching its event, selection and generation, the Engine treats that generation as it would
  outside a game: wait, verify, prepare (R-176 5.3, V1 to V20 unchanged). Everything a refusal or a wait means stays the same.
- **S2. Never over what is on air.** A selection whose media is playing or cued on air keeps it; the new generation loads beside it and takes
  over only when the operator plays it (or, for a picture loop, at its next item boundary if the Engine already does that outside games). If the
  Engine cannot load without touching what is on air, it waits until it can and says so on its own screen.
- **S3. Removals are never sped up.** A selection gone from the catalog during a game stays loaded until the game ends, mark or not.
- **S4. One game only.** A mark applies to the game in its `eventKey`. The Scheduler never carries a mark to another game; the Engine ignores a
  mark whose `eventKey` is not the game whose window it is in.
- **S5. Taking it back.** **Wait until after** or **Undo** removes the mark in the next commit. If the Engine had already loaded the generation,
  it keeps it (nothing is unloaded mid-game); if not, it is held again.
- **S6. Not part of the descriptor.** `send-now.json` is outside R-176 4.7: no fingerprint, no V16 or V17 change, no new generation.
- **S7. Privacy.** The file carries keys, numbers and instants only: no names, no student data. Every fixture is made up.

## 4. What the Scheduler shows (built once this is agreed)

As the courier's (Q-056), on Today › Needs you, one row per held media and NDI Playback Engine playback system: "Waiting until after
<game>: <media>", with **Send now** and **Wait until after**, each with Undo, the toast "the Engine takes it during the game, never over what is
on air". Two Engine machines serving one playback system give one row. A game with Daktronics and Engine systems gives one row each.

When a row shows is worked out by the Scheduler from its own window: media put on a game, or changed, after `broadcastWindow.startsAt` minus 15
minutes and before `broadcastWindow.endsAt`. One Core function with an injectable `now`, shared by the page, the server and the preview.

## 5. Questions for the Engine's answer (its Q-111)

1. **A separate `send-now.json`** rather than a `sendNow` field in catalog selection entries? Our reason: catalog `/1` is frozen with
   `additionalProperties: false`, so a field there is `piraiders-event-catalog/2`, which an Engine without Q-111 would refuse (unknown version,
   fail closed) and stop taking anything. The other option: catalog `/2` = `/1` plus `sendNow` (instant or null) per selection entry, published
   only once the Engine says it reads `/2`. We lean to the separate file.
2. **The hold window:** does Q-095 hold from the operator-confirmed start minus the 15-minute prewarm until the confirmed end (R-176 6)? The
   Scheduler only knows its own proposed `broadcastWindow`. If the operator moves the window on the PC, our row may show a few minutes early or
   late. Acceptable, or should the Engine report its holds (that would be `piraiders-engine-report/3`)?
3. **S2 for each kind:** video, picture loop and slideshow. Does the Engine already load beside what is on air, or does a kind need a rule here?
4. **S5:** keep a generation already loaded when the mark is taken back (our lean), or unload it if it has not played yet?
5. The bounds in section 2: do they fit the Engine's limits (R-176 5.7)?

Once both sides agree, the JSON Schema (`send-now.schema.json`) and a fixture pack (a press, an undo, a newer generation after a press, a mark
for another game, a game with two machines) are made as R-176 section 9 did, and this document becomes 1.0. The Scheduler then builds section 4
(Q-085 step 2).
