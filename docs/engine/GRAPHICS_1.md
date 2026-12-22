# OGraf graphics on the playback PC: `piraiders-graphics/1`

**Status: agreed, 1.0, December 22, 2026. Frozen.** A change is version 2, never an edit. This is the Engine's answer to the
Scheduler's draft 0.2 (`Q-080-graphics.md`) with the changes both sides now follow. It stands alone: build from this file, not the draft.
Section 10 answers each point of the draft. Neither side is built yet: the Scheduler builds its half in its issue #19, the Engine in its issue #312.

It sits beside the frozen contracts and changes none of them. `R-176` below is `R-176-engine-contract.md`. A complete made-up lineup, with a real
`lineupId` and real fingerprints to test against, is `graphics-1-example.json`.

## 1. In one paragraph

A graphic is an OGraf package, one `.ograf.zip`. The Scheduler copies each package once, named by its SHA-256. For each game and each NDI Playback
Engine system with graphics, it publishes a **lineup**: the graphics in order, the output each one plays on, and the value of each field it fills.
Values are game facts from a closed list, plus text the owner typed. No logo file is sent, only a team code. No field for a person is ever sent.

## 2. Files

Under the configured **To Engine** root, beside today's files:

```
graphics/catalog.json                                            section 6
graphics/packages/<sha256>.ograf.zip                             section 3
graphics/lineups/<lineupId>/current.json                         section 5.4
graphics/lineups/<lineupId>/generations/<generation>/lineup.json section 5
```

`feed.json` is shared, so every file here carries its `feedId` and `epoch`. An Engine without graphics never opens `graphics/`. The transport rules
are R-176's: UTF-8 JSON, no BOM, no duplicate key, no unpaired surrogate, whole numbers from 0 to 2^53−1. Every member is required and no other
member is allowed, unless this file says otherwise.

## 3. Packages

`deliveryPath` is exactly `graphics/packages/` + `sha256` + `.ograf.zip`, and the media type is `application/zip`. The source is a file in the
owner's Drive whose name ends `.ograf.zip`. A link or a Drive shortcut is not followed. Repairs and clean-up follow R-176 3.3 and 3.4, and nothing is trashed while a
retained lineup names it.

**A package is code, not a picture.** Its script runs in the Engine's renderer page. So packages come only from the owner's own import folder, and the Engine
loads one only after its bytes match the lineup and every check below passes.

### 3.1 What a valid package is

1. A plain zip: entries stored or deflated, not encrypted, no links, everything under one top folder.
2. Every path is safe on Windows: no `..`, no empty part, no leading slash, no backslash, colon, control character or any of `< > " | ? *`, no part that
   ends in a dot or space or is a Windows device name with or without an extension (`CON`, `CON.js`), and no two
   entries with the same path in any letter case.
3. Exactly one `*.ograf.json` directly in the top folder. It is JSON with these members:

   | Member | Rule |
   |---|---|
   | `id` | `^[a-z][a-z0-9-]{0,63}$` |
   | `version` | `^[0-9a-z][0-9a-z._-]{0,63}$` |
   | `name` | 1 to 200 characters |
   | `main` | a `.mjs` or `.js` file in the package, as a path relative to the top folder |
   | `supportsRealTime` | `true` |
   | `stepCount` | absent or `1` |
   | `v_piraiders.package` | `1` |
   | `v_piraiders.preview`, `v_piraiders.checksums` | the paths of a PNG and of `checksums.json` in the package |
   | `v_piraiders.needs` | a list, each word once, of `schools`, `game`, `standings`, `person` (section 4.4) |
   | `customActions` | absent or `[]` |
   | `schema.properties` | the graphic's fields by name. Each is a `string`, `number`, `integer` or `boolean`, never an object or a list. If it has `v_spx`, that has an `ftype`, which is not `button` or `plugin`: those put the package's own script on the controller page |
   | a people field (section 4.3) in `schema.properties` | a `string` whose `default` is absent or `""` |

   Other OGraf and SPX members may be there. The Engine picks the layer and the output itself and does not take them from the manifest.
4. `checksums.json` lists every other file in the package and nothing else, each with its path, length in bytes and SHA-256, and all of them match.

The id and version rules exist because the Engine's renderer registers each graphic in the browser as `<id>-v<version>`, and a browser accepts only lower-case
names. It also registers a name once per page. So **two packages with
different bytes whose `<id>-v<version>` is the same are refused** (`version_conflict`): a new export needs a new `version`.

### 3.2 Who checks

The Scheduler also refuses a package whose file name, manifest name, defaults or dropdown choices match a student on file (section 4.5).

The Scheduler checks all of 3.1 on import and keeps the result per Drive revision (R-176 3.2). The Engine checks all of it again after the length and SHA-256
match, and only then shows the graphic as Ready. A package still arriving is a wait (R-176 5.3), not a failure.

| Bound | Limit |
|---|---|
| one package file | 41,943,040 bytes |
| one package unpacked | 268,435,456 bytes, counted while unpacking |
| entries in one package | 4,096 |
| one entry's path | 255 characters |

## 4. Field values

Each item has two objects, both from field name to text: `fields`, the game facts, and `typed`, the owner's own words. The Engine copies both into the
graphic's fields unchanged and never works out a value itself.

### 4.1 `fields`: the closed list

A name is sent only when the package's manifest has it as a `string` property. A name that is not in this table refuses the whole lineup.

| Name | Value | Form |
|---|---|---|
| `homeName`, `awayName` | Schools › School | text, at most 100 |
| `homeMascot`, `awayMascot` | Schools › Mascot | text, at most 100 |
| `homeLogo`, `awayLogo` | Schools › Shorthand in capitals | a team code: 1 to 12 of `A-Z 0-9`, never a Windows device name; or `""` |
| `homeColor`, `awayColor` | Schools › Primary Colour | `#RRGGBB` in upper case |
| `homeColor2`, `awayColor2` | Schools › Secondary Colour | `#RRGGBB` in upper case |
| `sport` | the event type's name | text, at most 100 |
| `date` | Events › Event Date | text ready to show, `Friday, October 9` |
| `time` | Events › Event Start | text ready to show, `7:00 PM` |
| `venue` | the venue's name | text, at most 100 |
| `eventName` | Events › Event Name | text, at most 200 |
| `sponsorName` | the sponsor picked for this graphic on this game | text, at most 100 |

- **Unknown text or code** is `""`, so a graphic never shows its sample text as a fact. **An unknown colour** is left out, so the designed colour stays.
- The Scheduler removes control characters, `<` and `>` from these texts and cuts them to length.
- An empty team code shows no logo, never another school's.

### 4.2 `typed`: the owner's words

At most 16 names per item. Each name matches `^[A-Za-z][A-Za-z0-9_]{0,63}$` and is a `string` property of the manifest that SPX shows as `textfield`, `textarea` or `dropdown`
(a property with no `v_spx` is a `textfield`). It is not a name in 4.1 or a reserved name in 4.3. A dropdown takes only one of its own values.

Each value is 1 to 500 characters. Line breaks are allowed only in a `textarea`. Other control characters, `<`, `>`, `\`, `//` and `data:` are not allowed anywhere, nor is a value that starts
with `/` or `.` or ends in a file extension for a picture, after spaces are trimmed: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg`, `.avif` or `.bmp`, in any letter case. So typed text can't point
at a picture, a file or a link. A name he left blank is not sent and keeps its designed value.

### 4.3 Names that are never sent

- **People.** `playerName`, `playerNumber`, `playerPosition`, `playerYear`, `playerPhoto`, `playerLine`, and any other name that contains `player`, `student`, `athlete`,
  `person`, `jersey`, `roster` or `photo` in any letter case.
- **Standings**, kept for a later version: `standings`, `standingsTitle`, `standingsDate`.
- **`logoFolder`.** The Engine fills it with the address of the logo folder on its own PC, ending in `/`.

One of these in `fields` or `typed` refuses the whole lineup. The Engine sets every people and standings field to `""` until someone types in it at the PC, so a sample never airs as
a fact. What is typed in a people field stays on that PC: never in a report, a log or a diagnostic file.

### 4.4 `needs`

| Word | Version 1 |
|---|---|
| `schools`, `game` | filled from 4.1 |
| `standings` | can be lined up; the fields are empty until typed at the PC |
| `person` | can be lined up; the fields are empty until typed at the PC |
| any other word | the package is refused, `GRAPHIC_INVALID/unknown_needs` |

### 4.5 Students

- A lineup is built from Events, Schools, Venues, event types, Sponsors and typed text only. Students, shifts, assignments and crews are never read into one.
- Before sending, the Scheduler looks for each student on file **anywhere inside** each typed value, all of an item's typed values joined in manifest order, and the Event Name. It looks for
  first and last name in either order, and first initial with last name, as whole words, ignoring letter case, punctuation and extra spaces or line breaks. A match in typed text is refused with
  a plain reason. A match in the Event Name sends `""` for `eventName` and for this contract's `displayName` of the event, in the lineup and the graphics catalog. The frozen event catalog
  is not changed by this.
- That check knows only the students on file, so it can't recognize every name in free text. The prompt therefore says that a student's name, number or photo does not belong
  there. Opening a field for a person needs the owner's own decision and a new version.

## 5. Lineups

### 5.1 Identity

```
lineupTuple = [schoolYear, eventKey, systemKey, "graphics"]
lineupId    = "gfx_" + lowercase hex of the first 16 bytes of SHA-256(UTF-8(JSON.stringify(lineupTuple)))
```

`systemKey` is the Board Key of the playback system, as in `EVENT_CATALOG_3.md`. One game with graphics on two Engine systems has two lineups.

### 5.2 `lineup.json`

At most 1,048,576 bytes, with the members of `graphics-1-example.json`:

- `contractVersion` is `piraiders-graphics-lineup/1`. `event` and `packages[].sourceRevision` have the shapes in `selection.schema.json`.
- `system` is `systemKey` and `displayName` (at most 200 characters).
- `items[]`:
  - `position` runs 1 to n in order across the whole lineup.
  - `itemKey` is 1 to 200 characters, unique in the lineup, and stays the same while the graphic stays on the game.
  - `output` is `1`, `2` or `3`.
  - `packageKey` names one entry of `packages`, or is `null` when `problem` is set. Exactly one of the two is `null`.
  - `graphicId`, `graphicVersion`, `displayName` and `needs` copy the package's `id`, `version`, `name` and `needs`. When `problem` is set they are `null`,
    `null`, the Library's name for the graphic (`""` if it matches a student) and `[]`.
  - `fields` and `typed` follow section 4, and both are `{}` when `problem` is set.
- `packages[]`: `packageKey` is `^p[1-9][0-9]?$`, unique and used by at least one item. `originalDriveId` is 10 to 128 characters.
- A `graphicId` is on a lineup once. A new version takes the old one's place, with the same `itemKey`, position and output.

The Engine trusts only the package it checked. What is wrong decides how much is refused:

- **The whole lineup:** anything wrong without opening a package. That is a wrong shape, an unlisted or reserved name, a value that breaks its form, length or characters, or a
  fingerprint that does not match.
- **That item only, which is not Ready:** anything that needs its package to see. That is a package that fails 3.1, a `graphicId`, `graphicVersion` or `needs` that differs from it, a name it
  does not have or that is not of an allowed kind, a dropdown value it does not offer, or a line break outside a `textarea`.

### 5.3 States and problems

| `lineupState` | `items` | `packages` | `problems` | Meaning |
|---|---|---|---|---|
| `complete` | 1 to 50, none with a problem | 1 or more | `[]` | every graphic can be prepared |
| `incomplete` | 1 to 50, one or more with a problem | those of the good items | `[]` | the good items play; the others show their problem |
| `incomplete` | `[]` | `[]` | exactly one | over a limit; nothing is cut short |
| `empty` | `[]` | `[]` | `[]` | no graphics on this system any more |
| `removed` | `[]` | `[]` | `[]` | kept 14 days, as R-176 5.4 |

None of these, and no missing file, is ever a Stop.

An item's `problem` is `null` or `{ "code", "detail" }`:

- `MISSING_FILE`: `no_drive_id`, `trashed`, `no_access`, `not_found`.
- `GRAPHIC_INVALID`: `not_a_package`, `unknown_package_version`, `checksums_mismatch`, `unsafe_path`, `unknown_needs`, `unsupported_steps`, `unsupported_field`, `version_conflict`, `too_large`.
  `unsupported_field` is a `schema.properties` or `customActions` rule of 3.1.

A lineup's one problem is `{ "code": "LIMIT_EXCEEDED", "detail", "observed", "limit" }`. The details are `items` (50), `total_bytes` (536,870,912, each package counted once) and
`document_bytes` (1,048,576). An unknown code or detail refuses the lineup.

### 5.4 Generations, pointer and fingerprints

As a selection in R-176 4.1 to 4.7 and V8 to V18, with these names:

- `current.json` has `contractVersion` (`piraiders-graphics-current/1`), `feedId`, `epoch`, `lineupId`, `lineupTuple`, `generation`, `generationSequence`, `lineupPath`,
  `lineupSha256`, `lineupState`, `playbackFingerprint` and `metadataFingerprint`. At most 65,536 bytes.
- `lineupPath` is exactly `graphics/lineups/<lineupId>/generations/<generation>/lineup.json`.
- `generationSequence` is counted per lineup in the same journal, under `graphicsGeneration`, and never resets.
- `playbackFingerprint` = SHA-256(JCS(`{"state": lineupState, "items": [[itemKey, output, sha256 | null, problemCode | null, fields, typed], … in order]}`)).
- `metadataFingerprint` = SHA-256(JCS(the lineup without `generation`, `generationSequence`, `generatedAt` and the two fingerprints)).

## 6. `graphics/catalog.json`

Written in the same fenced commit as the event catalog, just after it. At most 5,242,880 bytes, 800 events and 2,048 lineups.

- Root: `contractVersion` (`piraiders-graphics-catalog/1`), `feedId`, `epoch`, `graphicsCatalogSequence`, `generatedAt`, `schoolYear`, `systems`, `events`.
- `graphicsCatalogSequence` is its own counter in the same journal and never resets.
- `systems` has the shape and rules of `systems` in `EVENT_CATALOG_2.md` section 2. It is always here, also while the event catalog is version 1.
- `events[]`: `eventKey`, `displayName`, `eventDate`, `eligibility`, `timing` as in the event catalog, and `lineups`. An event with no lineup is left out.
- `lineups[]`: `lineupId`, `systemKey`, `generation`, `generationSequence`, `lineupState`, `lineupPath`, `lineupSha256`, `playbackFingerprint`, `metadataFingerprint`, `itemCount`.

An Engine keeps only lineups whose `systemKey` belongs to a system that lists its own installation id. Game Day still lists games from the event catalog. A lineup for a game
that is not there yet waits.

## 7. What the Engine does with a lineup

- **One lineup per output on screen.** On each output the event catalog's media comes first, in its order, then the graphics by `position`. He can reorder or move them at the PC.
- **Changes during a game wait.** From the game's warm-up until its window ends, a newer lineup generation is held, as for other media. It is also held while one of that
  game's graphics is on an output. Send now names selections only, so version 1 can't push a graphic mid-game. A last-minute wording change is typed at the PC and sent with Update.
- **The PC wins for that game.** A move, a reorder or a value typed at the PC stays for that game when a newer lineup arrives. None of it is written back to the Scheduler.
- **Play, Update and Stop** act on the graphic. **Next** goes to the next item in that output's lineup. That is why version 1 takes one-step graphics only.
- **A missing logo** is named before the game by comparing `homeLogo` and `awayLogo` with the logo folder.
- **By hand still works.** An OGraf added on SPX's own pages is not part of this contract.

## 8. How the Scheduler knows

The Engine adds one member to the capabilities file it already writes (`EVENT_CATALOG_2.md` section 5), under the same signature. `catalogs` and the other members stay as they are:

```json
"graphics": { "contracts": ["piraiders-graphics/1"], "packages": [1], "needs": ["schools", "game", "standings", "person"] }
```

- Each list has 1 to 8 entries, each once. `piraiders-graphics/1` stands for the lineup, pointer and catalog of this file.
- **The Engine writes it only from the version that really plays a graphic from a lineup**, with Play, Update and Stop proven on the renderer page. Update does not reach an OGraf there today.
- The Scheduler lines graphics up on a system only when at least one machine is paired with it and every one of them has a valid file with `piraiders-graphics/1`, package `1` and every word the package needs. Otherwise the
  Library says in plain words that the playback PC can't play graphics yet.
- If a machine stops saying so, the Scheduler publishes no new generation for its systems and leaves what is there.

## 9. Building it

1. The Scheduler's first step in its #19 is the four JSON Schemas (lineup, current, graphics catalog, and the capabilities schema with `graphics` as an optional member) and made-up
   fixtures. The Engine copies them byte for byte. Where a schema and this text differ, this text wins.
2. Fixtures cover a valid package, a damaged one, a replaced one, an unknown need, an unlisted field, a people field, an unsafe path and a version conflict.
3. **To confirm on the first real package:** the member names inside `checksums.json`. The package's own document is not in the public repositories, so section 3.1 fixes what the
   file must say, not how it spells it. The Scheduler records the spelling in the package schema when it builds the import. This does not change the contract.

Not in version 1: standings, people, graphics with more than one step, Send now for graphics, and reports to the Scheduler about graphics.

## 10. The Engine's answer to draft 0.2

Checked against the Engine at `b7ef762`: its OGraf import (`addOgrafTemplateToProfile`), renderer page, exchange readers and capabilities file.

| Draft | Answer |
|---|---|
| Question 1, a separate `graphics/` tree and catalog | **Accepted.** |
| Question 2, resolved `fields` on each item | **Accepted, and `values` is dropped.** Two copies of one fact could disagree, and the Engine needs only `fields`. |
| Question 3, colours sent with the game, the colours file as fallback | **Colours accepted, fallback refused.** Both come from the same Schools rows, so the file could only add an older colour that the fingerprint does not cover. |
| Question 4, `capabilities.json` | **Accepted** as a member of the file the Engine already writes, which must keep `catalogs`. |
| Question 5, the bounds | **Accepted**, with three changes. `lineup.json` may be 1 MiB, because 50 items of typed text do not fit in 256 KiB. Typed names are capped at 16 per item. A lineup's packages total at most 512 MiB, as a selection's assets. |
| Question 6, reports about graphics | **Later**, in their own version. The Engine shows problems on its own screens. |
| Question 7, `output` on each item and in the fingerprint | **Accepted.** |
| Section 2, package checks | **Accepted, and tightened:** Windows-safe paths, a plain zip, the `id` and `version` forms, no reuse of a version for different bytes, flat fields, and no buttons or plug-ins. |
| Section 3.2, any other manifest name takes typed text | **Changed.** Typed text moves to its own `typed` object, so `fields` is a closed list and an unlisted name is refused. Typed names and values have their own limits. |
| Section 3.3 and 7, `person` | **Accepted, and tightened:** the refusal covers any name that looks like a person's field, and the Engine empties those fields until they are typed at the PC. Standings fields are emptied too, so sample standings never air. |
| Section 4.2, `stepCount` | **Dropped from the lineup.** Only one-step packages are taken, because Next moves to the next item in the lineup. |
| Section 4.3, states and problems | **Accepted**, with `unsupported_steps`, `unsupported_field`, `version_conflict`, `total_bytes` and `document_bytes` added. |
| Section 4.4, a change waits while the game is on the output | **Changed** to the whole game window, the rule for all other media. |
| Section 5, the graphics catalog | **Accepted**, with `eligibility` added to each event, so a cancelled game is known. |
| Section 9, reserved names | **Accepted.** |
