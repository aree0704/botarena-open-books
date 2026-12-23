export function roundRobin(bots, seeds, duel) {
  const table = bots.map(bot => ({ bot, w: 0, d: 0, l: 0, points: 0, score: 0, pairs: {} }))
  const games = []
  for (const [i, a] of table.entries()) {
    for (const b of table.slice(i + 1)) {
      for (const seed of seeds) {
        const { totals, victor } = duel(seed, a.bot, b.bot)
        const game = { seed, bots: [a.bot.id, b.bot.id], totals, victor }
        games.push(game)
        for (const [seat, row] of [a, b].entries()) {
          const result = !victor ? 'd' : victor === row.bot.id ? 'w' : 'l'
          row[result]++
          row.points += { w: 3, d: 1, l: 0 }[result]
          row.score += totals[seat]
          const pair = row.pairs[game.bots[1-seat]] ??= { w: 0, d: 0, l: 0, games: [] }
          pair[result]++
          pair.games.push(game)
        }
      }
    }
  }
  for (const row of table) row.average = row.score / (row.w + row.d + row.l || 1)
  table.sort((a,b) => b.points - a.points || b.score - a.score)
  return { table, games, seeds }
}

export const leagueSeeds = [1024, 2026, 3141, 4096, 5120, 6283, 7654, 8192, 9012]
