export function playTwiceReset24(orders, a, b) {
  const entries = []
  const totals = [0, 0]
  for (const playing of [1, 2]) {
    const seats = playing === 1 ? [0, 1] : [1, 0]
    const capacity = [24, 24]
    const scores = [0, 0]
    orders.forEach(({size, ceiling}, i) => {
      const order = i + 1
      const cost = size * 3
      const bids = seats.map(index => {
        const bot = [a, b][index]
        const before = capacity[index]
        const offer = sealedBid(bot.bid, size, ceiling, before, order)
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

import { lowestValidBidWins } from './lowest-valid-bid-wins.js'
import { sealedBid } from '../bots/bot-interface.js'
