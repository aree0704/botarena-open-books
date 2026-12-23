import { roster, strategies, bot } from '../game/bots/roster.js'
import { roundRobin, leagueSeeds } from '../game/league/round-robin.js'
import { compareVersions } from '../game/versions/orders-that-changed.js'
import { replayFromSeed as duel } from '../game/replay/replay-from-seed.js'
import assert from 'node:assert/strict'

for (const lineup of [roster,strategies]) {
  const {table,games} = roundRobin(lineup,leagueSeeds,duel)
  console.log(games.length,'duels · points W D L average')
  for (const r of table) {
    console.log(r.bot.name, r.points, r.w, r.d, r.l, r.average.toFixed(1))
    assert.ok(r.w && r.l)
  }
}
const result = compareVersions(bot('taktik1'), bot('taktik'), ['sprint','marge','zufall'].map(bot), leagueSeeds, duel)
console.log('v2 delta', result.delta, result.rows.map(r=>r.diff), 'changed', result.changed.length)
