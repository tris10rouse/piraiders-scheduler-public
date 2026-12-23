# The standings on a graphic: `piraiders-graphics/2`

**Status: agreed, 2.0, December 23, 2026. Frozen.** A change is version 3, never an edit.

Version 1 (`GRAPHICS_1.md`) stays as it is and in use. Version 2 is version 1 with the one addition below: the Scheduler can send a district table to a graphic that needs
`standings`. Everything this file does not name follows version 1. It is about schools only. No person is ever in it.

## 1. What changes

| File | Version |
|---|---|
| `graphics/lineups/…/lineup.json` | `piraiders-graphics-lineup/2` when a graphic on it needs `standings`, else `piraiders-graphics-lineup/1` |
| `current.json`, `graphics/catalog.json`, the package | version 1, unchanged |
| a lineup that is `empty`, `removed` or over a limit | always `piraiders-graphics-lineup/1` |

One lineup may go from version 1 to 2 and back between generations. Its id, sequence, pointer and fingerprints work as in version 1.

## 2. Three more names in `fields`

An item whose `needs` has `standings` has **all three or none** of these. On any other item, one of them refuses the whole lineup. In `typed` they stay refused, as in version 1.

| Name | Value | Form |
|---|---|---|
| `standings` | the table, best first | 2 to 20 lines (2.1), at most 3,000 characters |
| `standingsTitle` | what the owner calls it, `District 1-X` | text, at most 100, or `""` |
| `standingsDate` | the last day with every result in, `Through Friday, October 9` | text, at most 100; `""` before the first district game |

The Engine fills those of the three the package has, and ignores the others: a package may leave out the title or the date. That is the one difference from version 1's rule for a name the package does not have.

### 2.1 A line

Lines are parted by one line feed, with none at the end. A line is always seven parts with `|` between them:

`place|code|school|district|overall|before|color`

| Part | Form |
|---|---|
| `place` | `1` to `99`, with a `T` in front when schools share it: `T4` |
| `code` | a team code as `homeLogo` in version 1, or empty |
| `school` | 1 to 100 characters, no control character, `<`, `>`, `\` or `\|`. The same text as `homeName` or `awayName` when that school plays |
| `district` | wins and losses, `4-1` |
| `overall` | the same, or empty when it isn’t known |
| `before` | the line the school was on the week before, counted from 1, or empty when there was no table then |
| `color` | `#RRGGBB` in upper case, or empty |

Schools that share a place keep their order of the week before, so a graphic can show who moved by comparing `before` with the line.

## 3. No table yet

When the Scheduler has no table for that game’s sport, the three names are left out. The package still goes out. The Engine then shows the item as **not Ready, with a plain reason, and plays the rest of
the game**, so an empty table never airs. Someone can still type a table at the PC. The item is Ready as soon as its `standings` field is not empty. An Engine takes such an item in at the game’s next start.

## 4. What stays the same for the Engine

- What is typed at the PC wins for that game, with version 1’s limit of 500 characters.
- A newer table waits from the game’s warm-up until its window ends, like every other change.
- A sample in the package never airs as a fact: without a table the three fields are `""`.

## 5. How the Scheduler knows

The Engine adds `"piraiders-graphics/2"` to `graphics.contracts` in its capabilities file. It keeps `"piraiders-graphics/1"` there.

The Scheduler sends version 2 only when every machine paired with that system lists both. Otherwise it sends version 1, with the standings left to be typed at the PC. So either side can be updated first.

## 6. Files

`graphics-2/` has the one new schema and made-up fixtures, which the Engine copies byte for byte. Where a schema and this text differ, this text wins.
