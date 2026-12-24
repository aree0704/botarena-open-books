export function visibleState(size, ceiling, capacity, order) {
  return Object.freeze({ size, ceiling, capacity, order, left: rules.orders - order })
}

export function sealedBid(strategy, size, ceiling, capacity, order) {
  const view = visibleState(size, ceiling, capacity, order)
  try {
    const value = strategy(view)
    const reason = validateBid(value, view)
    if (value === null || Number.isFinite(value)) return { bid: value, reason }
    if (value instanceof Promise) value.catch(() => {})
    const bid = typeof value === 'object' || typeof value === 'function'
      ? '[' + typeof value + ']' : String(value).slice(0, 48)
    return { bid, reason }
  } catch {
    return { bid: null, reason: 'exception' }
  }
}

import { validateBid, rules } from '../rules/lowest-valid-bid-wins.js'
