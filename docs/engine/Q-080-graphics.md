# His own graphics on the playback PC: `piraiders-graphics/1`, draft 0.2 (the Scheduler's proposal)

> **Answered December 22, 2026.** Agreed with changes as version 1.0 in [GRAPHICS_1.md](GRAPHICS_1.md). Build from that file. This draft is kept unedited below.

Written Dec 4, 2026 for Scheduler row Q-080 and Engine row Q-093, against Scheduler 2.234.0 and the Engine at `a969400`. **Draft 0.2**
(Dec 11, Scheduler row Q-108, Engine row Q-142): each lineup item carries its NDI output, 1, 2 or 3 (sections 4.2 and 4.4;
`Q-108-outputs.md`). The Engine had no proposal of its own in its `docs/` yet, so this is the Scheduler's, for the Engine to answer.
**Nothing here is built and nothing is frozen.** It is a new contract beside the frozen ones: `R-176-engine-contract.md` (catalog,
selection, current and feed `/1`, report `/1`) and the courier's `piraiders-board-list/1` are not changed by a word. An Engine that has
not built this never opens the new folder, so nothing it does today changes.

The package itself is the Creative Engine's `docs/contract/ograf-package.md` (version 1, in `tris10rouse/PiRaiders-Creative-Engine`; read on
its branch `claude/creative-engine-brief-0rb9fk`, Dec 4). This document does not repeat it: section numbers in the form **P3** point there.

The owner's words this rests on (Dec 3 and 4, chat): a graphic comes through the Scheduler like any other media and the Engine has each
game's lineup ready, in order; he never sees "projects"; he drops the `.ograf.zip` in Drive and the Library takes it in and prompts him to
assign it; colours are a live field; **all logos live on the playback PC by team code and no logo file is ever sent with a game**; standings
and player spotlights come later, so their names are reserved now. Engine standing go (R-176).

## 0. In one paragraph

The Scheduler copies each graphic package once, by SHA-256, into `To Engine/graphics/packages/`. For each game and each NDI Playback Engine
playback system that has graphics on it, it publishes a **lineup**: the game, the graphics in order, and for each graphic the exact value of
every field it fills. Lineups use the same feed, epoch, lease, fenced commit, generations, `current.json` and fingerprints as selections
(R-176 sections 4.1 to 4.7), in their own folder with their own catalog. Values are **game facts only**: two team codes, two names, two
mascots, four colours, the sport, date, time, venue, event name, a sponsor's name, and text he typed. Never a logo file, never anything about
a student. The Engine adds `logoFolder` itself and fills nothing else.

## 1. Where things live

Under the configured **To Engine** root (R-176 3.6), beside what is there today:

```
To Engine/
  feed.json, catalog.json, selections/, assets/, .publisher/     unchanged (R-176)
  graphics/
    catalog.json                                                 the graphics catalog (section 5)
    packages/<sha256>.ograf.zip                                  one file per distinct package (section 2)
    lineups/<lineupId>/current.json                              the pointer (section 4)
    lineups/<lineupId>/generations/<generation>/lineup.json      immutable, one per generation (section 4)
```

`feed.json` is shared: a lineup carries the same `feedId` and `epoch`, and a new epoch rebinds both (R-176 4.1). The Engine needs no new
root setting.

## 2. Packages

- **Path:** `deliveryPath` matches `^graphics/packages/[0-9a-f]{64}\.ograf\.zip$`; the hex is the SHA-256 of the file's exact bytes. Media type
  `application/zip`. Two exports with the same bytes are one file; a new export of the same graphic has new bytes, so a new file.
- **Only from Drive:** the source is a Drive file whose name ends `.ograf.zip` (P1). The Scheduler never fetches a link.
- **What the Scheduler checks before it lists a package** (once per Drive revision, kept in the asset ledger of R-176 3.2 like a picture):
  it unzips the bytes (`Utilities.unzip`); every entry sits under one top folder and none has `..`, a drive letter, a leading `/` or `\`, or
  a backslash; exactly one top-level `*.ograf.json`, JSON with `id`, `version`, `name`, `main` and `v_piraiders.package = 1`; `checksums.json`
  lists every other file and nothing else, each with its exact length and SHA-256 (P3); `preview.png` is there; every word in `needs` is one
  of `schools`, `game`, `standings`, `person` (section 3.3). Any failure: the package is not copied and the item is a problem (section 4.3).
- **What the Engine checks again** (the Scheduler's checks only screen, as R-176 3.5 says for pictures): the length and SHA-256 named in the
  lineup (a mismatch is a wait, R-176 5.3, then a report), the safe unpack, `checksums.json`, the package number and `needs`. Only then is
  the graphic Ready.
- **Bounds:**

| Item | Limit | Over the limit |
|---|---|---|
| one package file | 41,943,040 bytes (40 MiB; Apps Script reads at most 50 MB, P1) | that item: `GRAPHIC_INVALID/too_large` |
| unpacked bytes, all entries | 268,435,456 (256 MiB) | that item: `GRAPHIC_INVALID/too_large` |
| entries in one package | 4,096 | that item: `GRAPHIC_INVALID/too_large` |
| one entry's path | 255 characters | that item: `GRAPHIC_INVALID/unsafe_path` |

- **Repairs and clean-up** follow R-176 3.3 and 3.4 unchanged: a corrupt copy is replaced under the lease; nothing in `graphics/packages/` is
  trashed while any retained lineup generation names it.

## 3. The values

### 3.1 The game facts, once per lineup (`values`)

| Member | From the Scheduler | Form |
|---|---|---|
| `home`, `away` | Events › Home School and Away School, then that school's row in Library › Schools | an object below, or `null` when the event names no school there |
| `.teamCode` | Schools › Shorthand in capitals | 1 to 12 capitals or digits, never a Windows device name (`Core.courierTeamOk`, the codes the logos are saved under, Q-083); `null` when the school has no usable Shorthand |
| `.name`, `.mascot` | Schools › School, Mascot | text, at most 100 characters; `""` when blank |
| `.primaryColor`, `.secondaryColor` | Schools › Primary Colour, Secondary Colour | `#RRGGBB`, upper case; `null` when blank or not a colour |
| `game.sport` | the event type's name | text, at most 100 |
| `game.date` | Events › Event Date | text ready to show, `Friday, October 9` |
| `game.time` | Events › Event Start | text ready to show, `7:00 PM`; `""` when there is no start |
| `game.venue` | Events › Venue (its name in Settings › Venues) | text, at most 100 |
| `game.eventName` | Events › Event Name | text, at most 200 |
| `game.sponsorName` | the sponsor he picks for that game's graphics when he assigns them (Library › Sponsors, active), else `""` | text, at most 100 |

A school's name, mascot, code and colours are not student data. **Colours are sent with the game** (the Creative Engine left it to this
contract, P6): the lineup is then complete on its own and a colour is live the moment he changes it in Library › Schools. The colours file the
courier delivers (`piraiders-board-list/1`) holds only our two schools and this year's opponents at a scoreboard; when a colour here is
`null`, the Engine may look the code up there, and otherwise leaves the field at its designed value.

### 3.2 Per graphic: the field map (`fields`)

Each item carries `fields`: an object from a field name in that graphic's manifest (`schema.properties`, P4) to its value, a string of at most
500 characters. The Scheduler fills it; the Engine copies it into the rundown item's fields as they are and adds `logoFolder` (P6). So the
naming rule lives in one place, and the Engine never works out "home" from a field name.

| Field name (P5) | Value |
|---|---|
| `homeName`, `awayName`, `homeMascot`, `awayMascot` | `values.home.name` and so on; `""` when that school is `null` |
| `homeLogo`, `awayLogo` | the **team code**, `""` when it is `null` (the graphic then shows no logo, never another school's) |
| `homeColor`, `awayColor`, `homeColor2`, `awayColor2` | primary and secondary colours; **left out** of `fields` when `null` (3.1) |
| `sport`, `date`, `time`, `venue`, `eventName`, `sponsorName` | `values.game` |
| any other name in the manifest (the Matchup's `title`, `info`, `middle`) | the text he typed for it when he assigned the graphic; left out when he typed nothing (the designed value stays) |

**Never in `fields`:** `logoFolder` (the Engine's own, P6); the `standings` names (`standings`, `standingsTitle`, `standingsDate`: reserved
for a later version, section 9); and the `person` names (`playerName`, `playerNumber`, `playerPosition`, `playerYear`, `playerPhoto`,
`playerLine`: **closed**, section 7). A name the graphic's manifest does not have is never in `fields`.

### 3.3 `needs`

A package's `needs` (P3) says what to ask him and whether it can be lined up at all:

| Word | Graphics `/1` |
|---|---|
| `schools`, `game` | filled from `values` |
| `standings` | can be lined up; its standings fields keep their designed value or are typed at the playback PC (a later version fills them, section 9) |
| `person` | can be lined up; its player fields are typed at the playback PC, never sent (section 7) |
| any other word | the Scheduler takes the file into the Library but does not line it up ("an update is needed"); the Engine refuses it if it ever arrives (`GRAPHIC_INVALID/unknown_needs`) |

## 4. Lineups

### 4.1 Identity

One lineup is **the graphics of one game on one NDI Playback Engine playback system**:

```
lineupTuple = [schoolYear, eventKey, systemKey, "graphics"]
  systemKey = the Board Key of that playback system's row (Settings › General › Playback Systems, Kind "NDI Playback Engine";
              it never changes when rows are converted, Q-073 part 3)
lineupId    = "gfx_" + lowercase hex of the first 16 bytes of SHA-256( UTF-8( JSON.stringify(lineupTuple) ) )
```

The fourth member keeps a lineup's hash apart from every selection's, whose fourth member is `event` or `season` (R-176 2.1). A game with
graphics on two Engine systems has two lineups.

### 4.2 The lineup document

`lineup.json`, UTF-8 JSON, no BOM, no duplicate keys, at most 262,144 bytes. Made-up example:

```json
{
  "contractVersion": "piraiders-graphics-lineup/1",
  "feedId": "123e4567-e89b-42d3-a456-426614174000", "epoch": 1,
  "lineupId": "gfx_0123456789abcdef0123456789abcdef",
  "lineupTuple": ["2026-2027", "EV-1", "BD-9", "graphics"],
  "generation": "e1-g0000000003-3fa94c0e21b7", "generationSequence": 3, "generatedAt": "2026-10-09T15:00:00Z",
  "lineupState": "complete", "problems": [],
  "schoolYear": "2026-2027",
  "event": { "eventKey": "EV-1", "displayName": "Synthetic game", "eventDate": "2026-10-09",
             "eligibility": { "eligible": true, "reasonCodes": [] }, "timing": { "…": "exactly as a selection's event block, R-176 5.2 and 6" } },
  "system": { "systemKey": "BD-9", "displayName": "Synthetic Engine" },
  "values": {
    "home": { "teamCode": "AAA", "name": "Synthetic High", "mascot": "Ravens", "primaryColor": "#1F3A93", "secondaryColor": "#FFFFFF" },
    "away": { "teamCode": "BBB", "name": "Example High", "mascot": "Owls", "primaryColor": "#B22222", "secondaryColor": null },
    "game": { "sport": "Football", "date": "Friday, October 9", "time": "7:00 PM", "venue": "Synthetic Stadium",
              "eventName": "Synthetic game", "sponsorName": "" }
  },
  "items": [
    { "position": 1, "itemKey": "FK-41", "output": 1, "packageKey": "p1", "problem": null,
      "graphicId": "piraiders-matchup", "graphicVersion": "20261204-015445", "displayName": "Matchup",
      "needs": ["schools"], "stepCount": 1,
      "fields": { "homeLogo": "AAA", "homeName": "Synthetic High", "homeColor": "#1F3A93",
                  "awayLogo": "BBB", "awayName": "Example High", "awayColor": "#B22222", "title": "HOMECOMING" } }
  ],
  "packages": [
    { "packageKey": "p1", "originalDriveId": "SYNTHETIC_DRIVE_ID_G",
      "sourceRevision": { "md5": "dddddddddddddddddddddddddddddddd", "size": 7340032, "modifiedTime": "2026-12-04T08:00:00.000Z", "headRevisionId": null },
      "mimeType": "application/zip",
      "deliveryPath": "graphics/packages/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.ograf.zip",
      "byteLength": 7340032, "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }
  ],
  "playbackFingerprint": "…64 hex…", "metadataFingerprint": "…64 hex…"
}
```

- `itemKey` is the Event Files row's File Key of that graphic on that game (or the key of the group rule that put it there, Q-073 part 6).
  Unique within a lineup.
- `graphicId`, `graphicVersion`, `displayName`, `needs` and `stepCount` are read from the package's manifest (`stepCount` absent there is
  `null` here). They are for listing; the Engine trusts only the package it verified, and refuses an item whose `graphicId` or
  `graphicVersion` differs from that package's manifest.
- **A graphic is on a lineup at most once** (`graphicId` unique within `items`): dropping it twice adds nothing. A new version of the same
  graphic takes the old one's place, at the same position.
- **`output`** (draft 0.2, Scheduler Q-108): which of the system's three NDI outputs the graphic plays on, the integer `1`, `2` or `3`,
  required. His words (Dec 11): "Output 1, Output 2, Output 3". The Engine builds one rundown per output from the items with that number,
  in `position` order. A graphic is on one output only (it is on the lineup once); moving it is a changed item, never a new lineup.

### 4.3 States and problems (closed sets; an unknown code fails closed)

| `lineupState` | `items` | `packages` | `problems` | Meaning |
|---|---|---|---|---|
| `complete` | ≥ 1, every one with a `packageKey` | ≥ 1 | `[]` | every graphic can be prepared |
| `incomplete` | ≥ 1, at least one with `packageKey: null` and a `problem` | the good ones | ≥ 1 | the good items can be prepared; the others are shown with their problem (a lineup is not a slideshow: one bad graphic does not stop the rest) |
| `empty` | `[]` | `[]` | `[]` | the game has no graphics on this system any more. Not a Stop. |
| `removed` | `[]` | `[]` | `[]` | tombstone, kept 14 days (R-176 5.4). Not a Stop. |

Item problems: `MISSING_FILE` (details as R-176 5.2) and `GRAPHIC_INVALID` (details: `not_a_package`, `unknown_package_version`,
`checksums_mismatch`, `unsafe_path`, `unknown_needs`, `too_large`). A lineup over 50 items is `incomplete` with no items and one lineup-level
`LIMIT_EXCEEDED/items` problem carrying `observed` and `limit`, as R-176 5.2 does for a selection.

### 4.4 Generations, pointer, fingerprints

Exactly as a selection (R-176 4.1 to 4.7), with these names:

- `current.json` carries `contractVersion: "piraiders-graphics-current/1"`, `feedId`, `epoch`, `lineupId`, `lineupTuple`, `generation`,
  `generationSequence`, `lineupPath` (`graphics/lineups/<lineupId>/generations/<generation>/lineup.json`), `lineupSha256`, `lineupState`
  and both fingerprints. The Engine pins one descriptor, checks the path grammar under the root before opening anything, then the bytes, then
  every value against the lineup (R-176 4.7, V15 to V18 with these names).
- `generationSequence` per lineup, in the same high-watermark journal (`.publisher/highwater.json`, a new member `graphicsGeneration`
  beside `generationSequence`), never reset, recovered the same way (R-176 4.6).
- **`playbackFingerprint`** = SHA-256(JCS(`{"state": lineupState, "items": [[itemKey, output, sha256 | null, problemCode | null, fields], …in order]}`)).
  It covers what goes on air, so a changed name, colour, typed word or output is a playback change. **`metadataFingerprint`** as R-176 4.5.
- **The Engine never rebuilds a game's rundown while that game is on the output** (Engine Q-093): a newer generation waits until it is off.

## 5. The graphics catalog

`graphics/catalog.json`, written in the same fenced commit as `catalog.json` (R-176 4.2 step 5), after it:

```json
{ "contractVersion": "piraiders-graphics-catalog/1", "feedId": "…", "epoch": 1, "graphicsCatalogSequence": 12, "generatedAt": "…",
  "schoolYear": "2026-2027",
  "systems": [ { "systemKey": "BD-9", "displayName": "Synthetic Engine", "installationIds": ["0b7c…uuid v4…"] } ],
  "events": [ { "eventKey": "EV-1", "displayName": "Synthetic game", "eventDate": "2026-10-09", "timing": { "…": "as R-176" },
                "lineups": [ { "lineupId": "gfx_…", "systemKey": "BD-9", "generation": "…", "generationSequence": 3,
                               "lineupState": "complete", "lineupPath": "…", "lineupSha256": "…",
                               "playbackFingerprint": "…", "metadataFingerprint": "…", "itemCount": 1 } ] } ] }
```

- **`systems`** says which paired installations serve each Engine playback system (Settings › General › Playback Systems, its pairing),
  by installation id, no names of people. An Engine keeps only lineups whose `systemKey` lists its own installation id. This is the graphics
  side of what the Engine's Q-087 asks for selections; when that version is agreed for selections, both use the same rule.
- `graphicsCatalogSequence` is its own counter, in the same journal, never reset. Catalog rules as R-176 4.7, V9, V14, V16 and 5.4: absence
  is never a Stop; the catalog covers the active school year; games finished more than 14 days ago are left out.
- Bounds: 2,048 lineups, 800 events, 5,242,880 bytes.

## 6. How the Scheduler knows an Engine plays graphics

The Engine writes one small file in its own report folder, `From Engine/<installationId>/capabilities.json`, whole, never in place
(R-176 8.1), signed exactly as a report in mode B (R-176 8.2: `auth` with HMAC-SHA256 over JCS of the rest):

```json
{ "contractVersion": "piraiders-engine-capabilities/1", "installationId": "…", "engineVersion": "…", "writtenAt": "…",
  "graphics": { "contracts": ["piraiders-graphics-lineup/1"], "packages": [1], "needs": ["schools", "game", "standings", "person"] },
  "auth": { "alg": "HMAC-SHA256", "keyId": "k1", "mac": "…" } }
```

- Report `/1` is frozen, so this is a separate file, not a new report kind. The app reads it on the feed's timed job; one that fails its
  `mac` is ignored. A playback system whose paired installation has no valid file does not play graphics: the Library refuses to drop a
  graphic on it, in plain words, and publishes no lineup for it.
- `needs` here is the words the Engine knows. A package with a word outside it is not lined up for that system.

## 7. Privacy (Scheduler hard rule 3)

- `values` and `fields` hold **game facts only** (3.1, 3.2). The Scheduler fills them from Events, Schools, Venues, event types, Sponsors and
  what he typed, and from nothing else. No Students, Shifts, Assignments, crews, photos, phones, emails or IDs are read for a lineup.
- The `person` names are **closed**: they are never in `fields`. The Engine refuses the whole lineup (keeping what it pinned, as for any
  refusal) if one ever arrives, rather than playing it without that field. Opening them is the owner's own decision first, in its own row
  and a new contract version.
- Typed text is his own words about the game. The Library's prompt says that a student's name does not belong there, and the Scheduler
  refuses a typed value that matches a student's name on file (first and last name together), in plain words, before anything is sent.
- The exchange repository rule holds: every example here and every fixture is made up (`AAA`, `BBB`, synthetic schools).

## 8. What each side builds once this is agreed

**Scheduler (Q-080 step 2):** a `.ograf.zip` becomes its own media kind (tested before the zip rule that skips project files today); the
checks of section 2 on import; the Library tile with `preview.png`; the assign prompt (games or a sport, the system, the typed fields, the
sponsor); a To-do while a graphic is on no game; the lineup publisher and its catalog in the same fenced run; reading `capabilities.json`; the
"no logo on the playback PC yet" line for a game with a graphic lined up (from the courier report's logo counts, Q-083); fixtures for the
Engine as R-176 section 9 did.

**Engine (Q-093):** read `graphics/` when it has a valid binding; the safe unpack and checks of section 2; one SPX rundown per game, system
and output from `items` in order, `fields` as they are plus `logoFolder`; the Graphics tab; `capabilities.json`; the refusals of sections 3.3 and 7;
on-air Update for OGraf (P7).

## 9. Reserved for later versions (nothing to build now)

- **`standings`:** `piraiders-graphics-lineup/2` adds `values.standings` (`title`, `date`, and rows `TEAMCODE|School|W|L`, best first, wins and
  losses only, never a score) and lets `fields` carry `standings`, `standingsTitle` and `standingsDate`. Where the table comes from is a
  choice the owner sees, in its own row and proposal when he asks for that graphic.
- **`person`:** closed until the owner decides (section 7).
- **Reports about graphics** (a package the Engine refused, a code with no logo on the PC): the Engine shows them on its own screens now;
  carrying them to the Scheduler needs `piraiders-engine-report/2`. **Question for the Engine:** propose it with Q-093, or later?

## 10. Questions for the Engine's answer

1. Is a separate `graphics/` tree with its own catalog acceptable, rather than a new selection origin inside `catalog.json`? (Our reason:
   catalog and selection `/1` are frozen and an Engine without Q-093 must never see a graphic.)
2. Sending the resolved `fields` per item (3.2) rather than only `values`: agreed?
3. Colours with the game, the colours file only as a fallback (3.1): agreed?
4. `capabilities.json` (section 6) rather than a report kind: agreed?
5. The bounds of sections 2, 4.3 and 5: do they fit the Engine's own limits (R-176 5.7)?
6. Section 9's question on reports.
7. (Draft 0.2) `output` on each item and inside `playbackFingerprint` (4.2, 4.4), so a lineup stays one per game and system: agreed?

Once both sides agree, the JSON Schemas (`graphics-lineup`, `graphics-current`, `graphics-catalog`, `engine-capabilities`) and a fixture pack
are made as R-176 section 9 did, and this document becomes 1.0.
