export function whatIfOneBidChanges(original, index, seat, bid, resolveBot) {
  if (!Number.isInteger(index) || !original.entries[index] || ![1,2].includes(seat)) {
    throw Error('Select an order and a seat.')
  }
  const [a,b] = original.bots.map(resolveBot)
  if (!a || !b) throw Error('Load both strategies to try another bid.')
  const orders = deliveryOrders(original.seed)
  const result = playTwiceReset24(orders,a,b,{original,index,seat,bid})
  const log = {...original, bots: [...original.bots], ...result}
  // A different balance alone is not a new decision. Find its first visible effect.
  const next = log.entries.findIndex((row,i)=>{
    if (i<=index || row.playing!==log.entries[index].playing) return false
    const before=original.entries[i]
    return row.bids.some((offer,s)=>{
      const previous=before.bids[s]
      return offer.before!==previous.before &&
        (offer.bid!==previous.bid || offer.reason!==previous.reason)
    })
  })
  return {index, seat, bid, log, next, hash:duelLogSHA256(log)}
}

import { playTwiceReset24 } from '../rules/same-orders-swapped-seats.js'
import { deliveryOrders } from './replay-from-seed.js'
import { duelLogSHA256 } from './duel-log-hash.js'
