# BotArena: sealed bids, open books. 30 delivery orders, played twice with the seats swapped, every bid replayable from its seed

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aree0704/botarena-open-books/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/aree0704/botarena-open-books/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

**Sealed bids, open books.** Follow an order from sealed envelopes to numbered crates. The price ruler shows the legal range. Each filled place on a truck carries the order number that used it.

## Open in desktop Chrome

With Node 22.18 or newer, run `node serve.ts` here and open http://localhost:8080/ in Chrome. The app consists of the static files under `game/`. No package installation, build or external service is needed. Chrome requires an HTTP origin for ES modules.

Use **1–5** to change screens. In Arena and Replay, **Space** toggles playback, **← / →** step and **Home / End** jump to either end. Click an order in either strip to inspect it. Choose a bot by its name and apply a numeric seed with Enter. Circles mark Seat 1 and diamonds mark Seat 2.

## Rules and replay

Each seed from 0 through 999999 produces 30 orders with size 1–5 and ceiling 8–28. Each bot starts each playing with 24 units. A pass is null. A valid bid is a whole number strictly above three times the size, at most the ceiling, with enough capacity for the order. Other returns and exceptions are recorded as invalid. Lowest valid bid wins. **Seat 1 wins equal valid bids.** Without a valid bid the order stays unassigned. The winner spends the units and scores its bid minus cost.

Play the same orders again with seats swapped and fresh capacity. Each bot keeps the sum of its scores from both playings. Higher total wins and equal totals draw. The star marks where the final leader last took the lead, or where a final draw was last restored. No star means level throughout.

Replay compares both outcomes for the same order. Click either outcome to switch playing. The advice gives the highest bid that would win against the other actual offer when one is possible. Use **Bots & Log** for bot selection, the final result and JSON files. **Copy Link** stores the two bot IDs, seed and entry in the URL fragment.

Click the short hash to inspect all 64 hex digits. **Re-run and compare** regenerates all 60 entries and compares SHA-256 hashes. The digest covers compact UTF-8 JSON in the engine's fixed field order, including rule metadata, bids, reasons, per-seat capacity, scores, outcome and totals. Export adds indentation. Import validates the structure and restores field order before hashing. A mismatch identifies the first differing entry or a change in the header or summary. This verifies reproducibility. It cannot authenticate the author of a file.

## League and version study

The six current strategies play every pair on seeds 1024, 2026, 3141, 4096, 5120, 6283, 7654, 8192 and 9012. Each duel includes both seat orders. A win earns three league points, a draw one and a loss zero. Average is total duel score divided by duels played. Click a matrix square to choose a replay. Include V1 bots expands the roster to all eight built-in versions.

Versions compares matched entries against three opponents on the same nine seeds. A changed result means a different winner or gain. Highlights favor orders with a change of winner and valid bids on both sides. Bids appear in subject / opponent order even after seats swap. Select **All changes** for the complete list and opponent filters. Each row opens synchronized replays with controls to return to the first bid difference or the selected change. The first offer difference can precede the first capacity difference.

Taktik v2 adds one rule to v1, passing when surplus is below two points per unit until the last six orders. Sprint v2 switches from a capped five-point margin to a fraction of the surplus.

## Add your own versions

Copy the Developer template into a local .js file. A self-contained module exports one synchronous function by default.

```js
export default function bid({size, ceiling, capacity, order, left}) {
  if (capacity < size || ceiling <= 3 * size) return null
  return 3 * size + 1
}
```

The only argument is a frozen plain object. Order starts at 1 each playing. Left counts subsequent orders. The engine passes no rival state or future orders. Zufall-fix derives its pseudo-random choice from the current order number, size and ceiling.

1. Choose **Load local .js files** and select two trusted modules, for example tests/parcel-x.js and tests/parcel-y.js. They can also be loaded one at a time.
2. Check the file names, then select **Duel** or **Compare**. The last two loaded files are the default pair. **Versions** on the comparison page changes the pair and opponents. Loaded bots also join the league.
3. Use **Run one order** to see the frozen input, actual return and validation reason. Exceptions, strings and fractional bids lose the order.
4. Keep bots pure. Retained state, external clocks and randomness can change later calls. A differing re-run shows MISMATCH. A matching replay alone cannot prove the absence of state.

A module runs in this page with page privileges. Only use trusted code. There is no isolation against hostile code or infinite loops. A host may block blob imports. The included server supports them. Local IDs use a digest of filename and content. After a refresh, load the same modules again before importing their logs. Share the JSON to preserve edits.

## Reproduce the evidence

- `node tests/engine.mjs` covers rule boundaries, ties, visibility, 200 generated seeds, SHA-256 vectors, a second Node process, import and tampering, league totals and independent version checks.
- `node tools/tune.mjs` measures both leagues. `node tools/find-order.mjs` searches for close valid bids with occupied and free space on both trucks.
- `node tools/verify.mjs` starts a local server, runs the engine and browser tests, captures four screenshots and compares two hand-ins. Browser scripts use Node WebSocket and a local Chromium headless shell in the Playwright cache.
- Additional browser probes are `node tests/local.mjs`, `node tests/playback.mjs`, `node tests/sweep.mjs` and `node tests/reports.mjs 1280 0` with the final group number ranging from 0 to 3.
- To capture separately, run `node serve.ts --port 18640` then `node tools/shoot.mjs`. The four routes in shots.json retain Sprint against Taktik, seed **1800**, digest **f220123a**. Arena shows playing 1 order 18. Replay shows playing 2 order 14, entry 44, where both bid 9 and swapping seats changes the winner. League and Versions use the nine seeds above for their own aggregates. The version comparison is Taktik v1 and v2 against Sprint, Marge and Zufall-fix.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the game, four 1280×800 PNGs and dossier.json using the supplied library.

## License

MIT, see LICENSE. Original SVG dispatchers and interface. Local Latin webfonts from Fontsource, Barlow Condensed 5.3.1 and IBM Plex Mono 5.3.2, both under the SIL Open Font License 1.1. Their notices are in game/vendor/fonts. The supplied make.fun library and server are unchanged.
