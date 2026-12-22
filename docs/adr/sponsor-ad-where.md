# Where it plays reads the run of show it will print

Accepted for Q-175 step 3.

Add an ad…'s last step offers three kinds of place: Where the app puts it (the ad's When stays the sponsor's), a run of show row, or a time. `Core.sponsorAdSpots(M, sp, { events })` lists the rows from each ticked game's `gameRundown`: a row that names the sponsor by `mediaNameMatch` (the same rule `mediaPlayOrder` uses, so "names Smith Dental" is never a promise the run of show breaks), or a `rosNoFile` row that is not a band, cheer, team, hype or intro row. Times come from `whenChoices` of the first football game, without the vague ones: a sponsor ad with If time allows takes its template slots anyway.

`Core.sponsorAdLands(M, sp, o)` never re-derives a rule. It builds the ad's rows with `sponsorAdNewRows` under made-up keys, takes the sponsor's other ads off those games (as `adGiveWayPlan` will), puts a picked row's alias in a copy of the settings (`aliasPut`), and reads `rosPlayOrder` per game: a row, the template slots, the When's places, or nothing. The words shown are that answer, grouped by game count.

A row pick is a Video alias `{ words: aliasWordsFor(name), row }`, written in the same commit as the ad's rows, so one Undo takes both. A row that names the sponsor still plays its ad beside the row picked; a row whose alias held other words gives it to the new ad, as Video aliases does, and the step says so first.
