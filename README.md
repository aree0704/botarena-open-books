# BotArena: sealed bids, open books. 30 delivery orders, played twice with the seats swapped, every bid replayable from its seed

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aree0704/botarena-open-books/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aree0704/botarena-open-books/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

**Sealed bids, open books.** Follow a delivery from two sealed envelopes to numbered crates. The ruler shows the valid price range. Each occupied place on a truck carries the order number that used it.

## Open in desktop Chrome

Run `node serve.ts` with Node 22.18 or newer and open http://localhost:8080/ in Chrome. The static app in `game/` needs no installation, build or external service. Chrome requires an HTTP origin for ES modules.

Use **1–5** to switch screens and **?** for help. In Arena and Replay, **Space** toggles playback, **← / →** step and **Home / End** jump to either end. Choose a bot by name and apply a numeric seed with Enter. Circles mark Seat 1 and diamonds mark Seat 2. The league leader and version difference below the live duel open those reports.

**How to read the arena.** Each opened envelope holds up its bid and points at the exact place on the price ruler. Green is the valid range from cost + 1 to the ceiling. Crates of the current order are yellow, earlier ones carry their order number in the seat's colour. The dispatchers react to the log: a sealed bid, a win, a loss, a pass, or no room left for the order. The foot of the ticket says in one sentence who wins and why, then what the winner spends and earns. The black road shows the whole input each bot received and the value it returned. **Log** opens export, import, playback speed and an entry slider. **The open book** below lists all 60 orders. A block in a bot's lane is an order it won, with the points it earned, so each lane adds up to the score beside it. Hatched orders went to nobody. Click any order to inspect it.

## Rules and replay

Each seed from 0 through 999999 produces 30 orders with sizes 1–5 and ceilings 8–28. Each bot starts each playing with 24 units. A pass is null. A valid bid is a whole number strictly above three times the size, at most the ceiling, with enough capacity for the order. Other returns and exceptions are recorded as invalid. Lowest valid bid wins. **Seat 1 wins equal valid bids.** Without a valid bid the order stays unassigned. The winner spends the units and scores its bid minus cost.

The same orders run again with seats swapped and fresh capacity. Each bot keeps its combined score. Higher total wins and equal totals draw. The star marks where the final leader last took the lead, or where a final draw was last restored. No star means level throughout.

**Rule check.** `game/rules/check-every-order.js` is a second judge. It imports nothing and never calls the engine or a bot. It reads a finished log and decides all 60 orders again under five headings:

1. **Valid**: a whole number above 3 × size, at most the ceiling, and the order fits.
2. **Winner**: lowest valid bid, equal bids to Seat 1, no valid bid to nobody.
3. **Earns**: bid minus cost for the winner, nothing for the other. Scores, totals and the duel winner add up.
4. **Space**: falls by the size, never below 0, 24 again at the start of playing 2.
5. **Same**: playing 2 has the same orders in the same sequence with the seats swapped.

The badge is green only at 60/60. Click it for the count per rule and a button to each order that breaks one. Replay lists the five answers with their numbers for the order shown, and in **What if** those of the changed duel. The league and the version comparison send every duel through the same check. The rule check and the hash answer different questions: a forged log that still obeys the rules passes the check and fails the hash comparison.

Replay compares both outcomes for the same order. Click either outcome to switch playing. The advice gives the highest bid that would win against the actual opposing offer when possible. **Bots & Log** offers bot selection, the final result and JSON files. **Copy Link** stores the bot IDs, seed and entry in the URL fragment.

Click the short hash to see all 64 hex digits. **Re-run and compare** regenerates all 60 entries and compares SHA-256 hashes. The digest covers compact UTF-8 JSON in fixed field order, including rules, bids, reasons, per-seat capacity, scores, outcome and totals. Export adds indentation. Import validates the structure and restores field order before hashing. A mismatch identifies the first differing entry or a change in the header or summary. This checks reproducibility. It cannot authenticate the author of a file.

## What if one bid changes?

On a matching replay select **What if?** and either seat. Enter a whole number or pass. Normal cost, ceiling and capacity checks apply, including when you deliberately try an invalid offer.

The simulation preserves earlier entries and the opponent's offer at the selected order. It settles that order again, then calls the real bots on every later order with updated capacity. A new playing still resets both capacities. The first later change reported is the first different bid or validation result from a bot whose available capacity changed. A different running score by itself does not count.

The screen tells it in three beats: **1** the seed gives the same hash twice, **2** one bid changes, **3** the winner and the totals before and after, in the same bot order, with a separate What if hash. The lead chart starts a few orders before the changed bid and forks there into the original line (grey) and the alternate line (yellow), with both final leads at the end. **Order card** brings back the envelopes, ruler, reason and book of the original order, and **What if** returns to the story. Click the scores or hash to inspect the capacity change and full digest. **Original** returns in one click. **Copy Link** includes the changed seat and bid. The original log, its verification and JSON export remain intact.

[Try seed 2701 locally](http://localhost:8080/#replay?a=sprint&b=taktik&seed=2701&entry=47&seat=2&bid=8). In playing 2, order 17, both bid 9. Taktik wins in Seat 1. Changing Sprint's bid to 8 flips the duel from 158–164 to 165–158 in Sprint / Taktik order. On order 20 Taktik has 11 units available instead of 10 and bids 16 instead of 20, beating Sprint's 17. The original digest starts with `4b449354`, the alternate with `5ee9473a`.

## League and version study

The six current strategies play every pair on seeds 1024, 2026, 3141, 4096, 5120, 6283, 7654, 8192 and 9012. Each duel includes both seat orders. A win earns three league points, a draw one and a loss zero. The height of a stack of crates follows the league points. Average is total duel score divided by duels played. Each plate reads won-draw-lost and average score. In the head-to-head grid every bot stands on the diagonal, and its row shows its wins out of nine against the bot of each column, green for the better side. Click a square to choose a replay. Include V1 bots expands the roster to all eight built-in versions.

The version totals sum the subject's duel scores across the same three rivals and nine seeds. Each version plays 27 duels, including both playings of each seed.

| Rival | Taktik v1 | Taktik v2 | Change |
| --- | ---: | ---: | ---: |
| Sprint | 1,283 | 1,516 | +233 |
| Marge | 1,312 | 1,702 | +390 |
| Zufall-fix | 1,246 | 1,707 | +461 |
| **Total** | **3,841** | **4,925** | **+1,084** |

**The code that changed** is a line difference of the two strategies as they are loaded in the page, for built-in bots and for your own files. Click it to read both versions in full.

Each rival has one bar drawn from zero: black is the old score, green what the new version adds, hatched red what it gives up. The words beside it are duels won and lost of nine, before and after. Click a bar to list that rival's changed orders.

A changed result means a different winner or gain. The three numbered crates are examples, one per rival. They favor a change of winner in the direction that rival's total moved, so they illustrate the difference and are not a random sample. **Map** has a row for each seed and a column for each of the 60 orders. Green orders earned the new version more points, red ones fewer, and on grey ones only the rival's result changed. Every coloured cell opens its order. **List all** lists every change and offers rival filters. Each row opens synchronized replays with controls to jump to the first bid difference or return to the selected change.

Taktik v2 adds one rule to v1, passing when surplus is below two points per unit until the last six orders. Sprint v2 switches from a capped five-point margin to a fraction of surplus.

## Add your own versions

Copy the Developer template into a local .js file. A self-contained module exports one synchronous function by default.

```js
export default function bid({size, ceiling, capacity, order, left}) {
  if (capacity < size || ceiling <= 3 * size) return null
  return 3 * size + 1
}
```

The only argument is a frozen plain object. Order starts at 1 each playing. Left counts subsequent orders. The engine passes no rival state or future orders. Zufall-fix derives its pseudo-random choice from the current order number, size and ceiling.

1. Choose **Load local .js files** and select two trusted modules, for example tests/taktik-v1.js and tests/taktik-v2.js, or tests/parcel-x.js and tests/parcel-y.js. They can also be loaded one at a time. **Your bot: one function** on the comparison page names the loaded file and shows a real call with its answer, taken from the first example order.
2. Check the file names and select **Duel** or **Compare**. The last two loaded files are the default pair. **Versions** on the comparison page changes the pair and opponents. Loaded bots also join the league.
3. Use **Run one order** to see the frozen input, return and validation reason. Exceptions, strings and fractional bids lose the order.
4. Keep bots pure. Retained state, external clocks and randomness can change later calls. A differing re-run shows MISMATCH. A matching replay alone cannot prove the absence of state.

A module runs with page privileges. Only use trusted code. There is no isolation against hostile code or infinite loops. A host may block blob imports. The included server supports them. Local IDs use a digest of filename and content. After a refresh, load the same modules again before importing their logs. Share the JSON to preserve edits.

## Reproduce the evidence

- `node tools/verify.mjs` captures all four screenshots, runs every check side by side in about a minute and compares two hand-ins. `node tools/check.mjs` runs the checks alone, `node tools/check.mjs quick` a shorter set. Browser scripts use Node WebSocket and a local Chromium headless shell in the Playwright cache.
- `node tests/code-diff.mjs` checks that Taktik v2 differs by one line, that both sources can be read back from the difference, and that the lead chart ends on the totals.
- `node tests/engine.mjs` covers boundaries, tied seats, visibility, 200 generated seeds, SHA-256 vectors, another Node process, tampering, league totals and independent version checks.
- `node tests/rule-check.mjs` runs the second judge over 26,640 orders, among them 144 pairs of bots that return invalid values, then forges a log in 16 ways and expects the right rule and order each time. In Chrome it turns the badge red by importing a log with one changed gain.
- `node tests/scene.mjs` checks the drawings against the log on 120 orders: lane sums, new crates, faces, the printed call, the exported file, league stacks and the change map.
- `node tests/clear-screens.mjs` checks that the two Taktik sample files answer like the built-in versions on all 78,750 inputs, and that the three beats, league figures, bars, loaded file name, call and map equal the engine at three window widths.
- `node tests/what-if.mjs` tests unchanged hashes, invalid bids, later capacity and the winning reversal. `node tests/totals.mjs` checks both version totals against every rival and order.
- Additional browser probes are `node tests/experiment.mjs`, `node tests/local.mjs`, `node tests/playback.mjs`, `node tests/sweep.mjs 2701` and `node tests/reports.mjs 1280 0` with the final group number ranging from 0 to 3.
- `node tools/tune.mjs` measures both leagues. `node tools/find-flip.mjs` searches for close, valid cover bids and a tie in both playings where a lower bid reverses the duel.
- To capture separately, run `node serve.ts --port 18640` followed by `node tools/shoot.mjs`. All shots retain Sprint against Taktik, seed **2701**. Arena shows playing 2 order 19, where Taktik's 18 beats Sprint's 19 and closes the duel to 141 against 142. Replay shows playing 2 order 17 with Sprint bidding 8 in What if. League and Versions each use the nine seeds above for their own aggregates. For Versions the script loads tests/taktik-v1.js and tests/taktik-v2.js through the page's own file input. Captures are repacked without loss by `tools/png.mjs`. `node tools/look.mjs` builds a contact sheet of all four.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the game, four 1280×800 PNGs and dossier.json via the supplied library.

## License

MIT, see LICENSE. Original SVG dispatchers and interface. Local Latin webfonts from Fontsource, Barlow Condensed 5.3.1 and IBM Plex Mono 5.3.2, both under the SIL Open Font License 1.1. Their notices are in game/vendor/fonts. The supplied make.fun library and server remain unchanged.
