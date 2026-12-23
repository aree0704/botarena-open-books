import { bot } from '../game/bots/roster.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { duelLogSHA256 } from '../game/replay/duel-log-hash.js'

let found = 0
for (let seed = 1000; seed < 10000 && found < 8; seed++) {
  const log = replayFromSeed(seed, bot('sprint'), bot('taktik'))
  for (const row of log.entries.slice(11,21)) {
    const [a,b] = row.bids
    if (row.size === 3 && row.ceiling >= 21 && row.ceiling <= 25 && row.winner === 1 &&
        b.reason === 'valid' && b.bid - a.bid >= 2 && Math.min(a.capacity,b.capacity) >= 4 &&
        Math.max(a.capacity,b.capacity) <= 18 && log.entries.some(e => e.outcome.startsWith('tie'))) {
      console.log(seed, row.order, row.ceiling, a.bid, b.bid, a.capacity,b.capacity,a.score,b.score, duelLogSHA256(log).slice(0,8))
      found++
    }
  }
}
