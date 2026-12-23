# Graphics, version 2: schema and made-up fixtures

For [`GRAPHICS_2.md`](../GRAPHICS_2.md). That text wins where they differ. The other schemas are version 1's, in `../graphics-1/`. Everything here is made up.

| Fixture | A reader says |
|---|---|
| `standings.ograf.zip` | good: a graphic that takes the standings |
| `standings.lineup.json` | good, with a table |
| `no-table.lineup.json` | good; its graphic is not Ready until a table is typed at the PC |
| `half-table.lineup.json` | the whole lineup is refused: one of the three names is missing |
| `not-asked.lineup.json` | the whole lineup is refused: the graphic doesn't need `standings` |
| `bad-line.lineup.json` | the whole lineup is refused: a line that isn't seven parts |

`node tests/fixtures/graphics.cjs --write` makes them again, always with the same bytes.
