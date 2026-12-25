# Logos live on the playback PC (Q-083, Dec 4, 2026)

His words (Dec 4): "I want all logos to live on the SPX engines machine and they can be referenced by the app. They can use the same
shorthand code system the courier does for them for the daktronics machines if that makes things simpler. I don't want to send files like
logos everytime there's an event to reduce the points of failure." Engine standing go (R-176). The Engine's side is its row Q-100.

## The contract answer: no new version

Settled against the courier's board-list contract `piraiders-board-list/1` (1.0, frozen Dec 2; the mirror in `courier/` is pinned, unchanged):

- **Which logos a list carries is the Scheduler's choice.** P5 says what a logo entry is (a school's main logo, a PNG under the PiRaiders
  folder, `teamCode` its Shorthand in capitals, saved as `<teamCode>.png`); it does not limit which schools. Only the colours file names its
  schools ("ours and this year's opponents at that board", S-a), and that file is not changed here.
- **A logo no game uses is allowed:** `eventKeys` may be empty ("none: no event uses it in the next 7 days"); such an entry is never held (L12)
  and copies any time.
- **Room:** at most 2,000 entries per list; his Schools tab is about 21 rows today (the colours file's 200 schools is a separate limit).
- **Versions:** a logo's `version` rises only when its bytes do (its Drive `size` and `md5`), as for every entry; a new game changes at most
  its `eventKeys`, so the courier copies nothing.

So nothing new is agreed with the Courier or the Engine for this: version 1.0 already carries it. The game side (a game's values naming its
two schools by team code) is part of the graphics contract, Q-080.

## What the Scheduler publishes (2.234.0)

- **A scoreboard an active NDI Playback Engine row serves** (Settings › General › Playback Systems, its Serves): its list carries a logo
  entry for **every active school** in Library › Schools with a PNG main logo and a usable Shorthand (1 to 12 capitals or digits, never a
  Windows device name), plus, as before, our two and this year's opponents there. `Core.courierEngineBoard`, `Core.courierLogoSchools`.
- **Any other scoreboard** (only a Daktronics Playback serves it): its logos as before (`Core.courierSchools`: our two and this year's
  opponents at that board). A scoreboard served by both gets every school's logo on both machines (small PNGs; one list per scoreboard).
- **The codes:** a logo is saved as the school's Shorthand in capitals; the same codes are what a game's values will name (Q-080).
- **A shared Shorthand:** a school added only for the Engine never takes a code one of our two or this year's opponents there already has, so it can't knock their logo out; two such added schools sharing one code are both left out (L10, `courierSeveral`). Library › Schools already names a shared code.

## No scoreboard row needed (Dec 24, 2026)

Every paired NDI Playback Engine row has a list of its own, `To Boards/<its Board Key>/list.json`, with every active school's logo and the
colours file (`courier/machine-list.md`, O8). The PC picks it by the row's name in Setup.

## Still to do (moved to Q-080)

Before a game, for a game with a graphic lined up: a school whose logo the playback PC has not reported is named on the event and in the
To-do ("The playback PC has no logo for Riverbend yet"), from the logo counts its reports already carry. It needs Q-080's "graphic lined up".
