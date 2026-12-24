export function replayFromSeed(seed, a, b) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 999999) throw Error('Use a seed from 0 to 999999.')
  if (!a || !b || a.id === b.id) throw Error('Choose two different strategies.')
  const orders = deliveryOrders(seed)
  return {
    format: 'BotArena/1', seed, bots: [a.id, b.id], tiePriority: rules.tiePriority,
    ...playTwiceReset24(orders, a, b)
  }
}

export function deliveryOrders(seed) {
  let x = seed >>> 0
  function roll(n) {
    x = (x + 0x9e3779b9) >>> 0
    let r = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
    r = Math.imul(r ^ (r >>> 15), 0x735a2d97)
    return ((r ^ (r >>> 15)) >>> 0) % n
  }
  return Array.from({ length: rules.orders }, () => ({ size: 1 + roll(5), ceiling: 8 + roll(21) }))
}

export function turningPoint(log) {
  const sign = Math.sign(log.totals[0] - log.totals[1])
  const last = log.entries.findLastIndex(({playing, bids}) =>
    Math.sign((bids[0].total - bids[1].total) * (playing === 1 ? 1 : -1)) !== sign)
  return last < 0 ? null : Math.min(last + 1, log.entries.length-1)
}

import { playTwiceReset24 } from '../rules/same-orders-swapped-seats.js'
import { rules } from '../rules/lowest-valid-bid-wins.js'
