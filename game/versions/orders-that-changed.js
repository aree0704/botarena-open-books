export function ordersThatChanged(before, after) {
  const changes = []
  let firstBid = null
  let firstCapacity = null
  before.entries.forEach((a, index) => {
    const b = after.entries[index]
    if (a.bids.some((offer, seat) => offer.bid !== b.bids[seat].bid || offer.reason !== b.bids[seat].reason)) {
      firstBid ??= index
    }
    if (a.winner !== b.winner) firstCapacity ??= index
    if (a.winner !== b.winner || a.gain !== b.gain) changes.push(index)
  })
  return { changes, firstBid, firstCapacity }
}

export function compareVersions(x, y, opponents, seeds, duel) {
  let count = 0
  const totals=[0,0]
  const rows = opponents.map(opp => {
    const scores = [0,0], wins = [0,0], draws = [0,0]
    const runs = seeds.map(seed => {
      const logs = [x,y].map((bot,i) => {
        const log = duel(seed, bot, opp)
        scores[i] += log.totals[0]
        totals[i] += log.totals[0]
        wins[i] += Number(log.victor === bot.id)
        draws[i] += Number(log.victor === null)
        return log
      })
      count += logs[0].entries.length
      return { seed, opp, logs, ...ordersThatChanged(...logs) }
    })
    return { opp, scores, wins, draws, diff:scores[1]-scores[0], runs }
  })
  const changed = rows.flatMap(row => row.runs.flatMap(run =>
    run.changes.map(index => ({ run, index }))))
  return { rows, count, totals, delta:totals[1]-totals[0], changed, x, y, seeds }
}
