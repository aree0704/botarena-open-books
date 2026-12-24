export function playTwiceReset24(orders, a, b, change = null) {
  const entries = []
  const totals = [0, 0]
  for (let playing = 1; playing <= rules.playings; playing++) {
    const seats = playing === 1 ? [0, 1] : [1, 0]
    const capacity = [rules.capacity, rules.capacity]
    const scores = [0, 0]
    orders.forEach(({size, ceiling}, i) => {
      const order = i + 1
      const cost = size * rules.costPerUnit
      const at = entries.length
      // Restore the recorded prefix without calling either strategy again.
      if (change && at < change.index) {
        const row = structuredClone(change.original.entries[at])
        seats.forEach((index, s) => {
          const previous = row.bids[s]
          totals[index] = previous.total
          capacity[index] = previous.capacity
          scores[index] = previous.score
        })
        entries.push(row)
        return
      }
      const bids = seats.map((index, s) => {
        const bot = [a, b][index]
        const before = capacity[index]
        const replacing = change?.index === at
        if (replacing && change.seat !== s+1) {
          const {bid,reason} = change.original.entries[at].bids[s]
          return {id: bot.id, before, bid, reason}
        }
        const strategy = replacing ? () => change.bid : bot.bid
        const offer = sealedBid(strategy, size, ceiling, before, order)
        return { id: bot.id, before, ...offer }
      })
      const { winner, outcome } = lowestValidBidWins(...bids)
      const gain = winner ? bids[winner - 1].bid - cost : 0
      if (winner) {
        const index = seats[winner - 1]
        capacity[index] -= size
        scores[index] += gain
        totals[index] += gain
      }
      seats.forEach((index, s) => Object.assign(bids[s], {
        capacity: capacity[index], score: scores[index], total: totals[index]
      }))
      entries.push({ playing, order, size, ceiling, cost, bids, winner, outcome, gain })
    })
  }
  return { entries, totals, victor: totals[0] === totals[1] ? null : totals[0] > totals[1] ? a.id : b.id }
}

import { lowestValidBidWins, rules } from './lowest-valid-bid-wins.js'
import { sealedBid } from '../bots/bot-interface.js'
