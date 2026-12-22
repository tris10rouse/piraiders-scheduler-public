# Graphics, version 1: schemas and made-up fixtures

The JSON Schemas and test files for [`GRAPHICS_1.md`](../GRAPHICS_1.md). That text wins where the two differ. The Scheduler owns these files and the Engine
copies them byte for byte. Everything in them is made up.

| Schema | For |
|---|---|
| `graphics-lineup.schema.json`, `graphics-current.schema.json`, `graphics-catalog.schema.json` | the three files under `graphics/` |
| `engine-capabilities-1.schema.json` | the Engine's capabilities file, with `graphics` as an optional member |
| `graphics-package.schema.json` | the manifest and `checksums.json` inside a package |

**Not confirmed yet:** how a real package spells `checksums.json`. The schema records the Scheduler's own spelling, and its reader also takes the common others
(`graphicChecksums` in `src/core/34-graphics.js`). Confirm it on the first real package, then record it here.

| Fixture | A reader says |
|---|---|
| `valid.ograf.zip` | good |
| `replaced.ograf.zip` | good: version 1.1.0 of `valid`, which takes its place |
| `damaged.ograf.zip` | `checksums_mismatch` |
| `unknown-need.ograf.zip` | `unknown_needs` |
| `button-field.ograf.zip`, `people-field.ograf.zip` | `unsupported_field` |
| `unsafe-path.ograf.zip` | `unsafe_path` |
| `version-conflict.ograf.zip` | good on its own, `version_conflict` beside `valid` |
| `valid.lineup.json` | good, with `valid.ograf.zip` |
| `unlisted-field.lineup.json`, `people-field.lineup.json` | the whole lineup is refused |

`node tests/fixtures/graphics.cjs --write` makes the fixtures again, always with the same bytes.
