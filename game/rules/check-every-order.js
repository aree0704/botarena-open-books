export function checkEveryOrderAgainstTheRules(log) {
  // A second opinion: this file imports nothing, least of all the engine that played the duel.
  const rows = log.entries.map((row,i) => judge(row,i,log))
  const passed = rows.filter(row => row.ok).length
  const failed = rows.flatMap((row,i) => row.ok ? [] : [i])
  const byRule = Object.fromEntries(Object.keys(theRules).map(rule => [rule, rows.filter(row => row[rule]).length]))
  return { rows, passed, total: rows.length, ok: passed === rows.length, failed, byRule }
}

export const theRules = {
  valid: 'A valid bid is a whole number above 3 × size, at most the ceiling, and the order must fit.',
  winner: 'The lowest valid bid wins. Equal bids go to Seat 1. Without a valid bid the order goes to nobody.',
  earns: 'The winner earns bid minus cost, the other bot nothing. Scores, totals and the duel winner add up.',
  space: 'The winner’s space falls by the size and never below 0. Both bots start each playing with 24.',
  same: 'Playing 2 repeats the same 30 orders in the same sequence with the seats swapped.'
}

function judge(row, i, log) {
  const {size, ceiling, bids} = row
  const cost = 3 * size
  const opening = i % 30 === 0
  const lawful = bids.map(({bid,before}) =>
    typeof bid === 'number' && bid % 1 === 0 && bid > cost && bid <= ceiling && before >= size)
  // Seat 2 needs a strictly lower bid. That is the whole tie rule.
  const winner = lawful[0] && lawful[1] ? bids[1].bid < bids[0].bid ? 2 : 1 : lawful[0] ? 1 : lawful[1] ? 2 : null
  const gain = winner ? bids[winner-1].bid - cost : 0
  const past = id => log.entries[i-1]?.bids.find(offer => offer.id === id)
  const twin = log.entries[i < 30 ? i+30 : i-30]

  const valid = row.cost === cost && bids.every((offer,s) =>
    lawful[s] === (offer.reason === 'valid') && (offer.bid === null) === ['pass','exception'].includes(offer.reason))
  let earns = row.gain === gain && bids.every((offer,s) => {
    const share = winner === s+1 ? gain : 0
    return offer.score === (opening ? 0 : past(offer.id)?.score) + share &&
      offer.total === (i ? past(offer.id)?.total : 0) + share
  })
  if (i === log.entries.length-1) {
    const sums = log.bots.map(id => bids.find(offer => offer.id === id)?.total)
    const best = sums[0] === sums[1] ? null : log.bots[sums[0] > sums[1] ? 0 : 1]
    earns &&= sums.every((sum,s) => sum === log.totals[s]) && log.victor === best
  }
  const space = bids.every((offer,s) =>
    offer.before === (opening ? 24 : past(offer.id)?.capacity) &&
    offer.capacity === offer.before - (winner === s+1 ? size : 0) && offer.capacity >= 0)
  const second = i >= 30
  const same = row.playing === (second ? 2 : 1) && row.order === i % 30 + 1 &&
    twin?.size === size && twin.ceiling === ceiling && bids.every((offer,s) => offer.id === log.bots[second ? 1-s : s])
  const result = { valid, winner: row.winner === winner && log.tiePriority === 1, earns, space, same }
  return { ...result, ok: Object.values(result).every(Boolean) }
}
