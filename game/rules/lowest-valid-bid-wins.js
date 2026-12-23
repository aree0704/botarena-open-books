export function lowestValidBidWins(seat1, seat2) {
  const a = seat1.reason === 'valid'
  const b = seat2.reason === 'valid'
  if (!a && !b) return { winner: null, outcome: 'unassigned' }
  if (a && b && seat1.bid === seat2.bid) return { winner: 1, outcome: 'tie · Seat 1 priority' }
  return { winner: a && (!b || seat1.bid < seat2.bid) ? 1 : 2,
    outcome: a && b ? 'lowest valid bid' : 'only valid bid' }
}

export function validateBid(bid, { size, ceiling, capacity }) {
  if (bid === null) return 'pass'
  if (typeof bid !== 'number') return 'expected a number or null'
  if (!Number.isFinite(bid)) return 'not finite'
  if (!Number.isInteger(bid)) return 'fractional bid'
  if (capacity < size) return 'insufficient capacity'
  if (bid <= 3 * size) return 'at or below cost'
  if (bid > ceiling) return 'above ceiling'
  return 'valid'
}
