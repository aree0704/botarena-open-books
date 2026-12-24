import assert from 'node:assert/strict'
import { bot } from '../game/bots/roster.js'
import { compareVersions } from '../game/versions/orders-that-changed.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { leagueSeeds } from '../game/league/round-robin.js'

for (const [x,y,rivals] of [
  ['taktik1','taktik',['sprint','marge','zufall']],
  ['sprint','sprint1',['kante','taktik','sparfuchs']]
]) {
  const result=compareVersions(bot(x),bot(y),rivals.map(bot),leagueSeeds,replayFromSeed)
  for (const i of [0,1]) {
    const name=[x,y][i]
    const sum=result.rows.reduce((n,row)=>n+row.scores[i],0)
    assert.equal(sum,result.totals[i])
    for (const row of result.rows) {
      const score=row.runs.flatMap(r=>r.logs[i].entries).reduce((n,e)=>
        n+(e.winner && e.bids[e.winner-1].id===name?e.gain:0),0)
      assert.equal(score,row.scores[i])
    }
  }
  assert.equal(result.delta,result.totals[1]-result.totals[0])
  assert.equal(result.delta,result.rows.reduce((n,r)=>n+r.diff,0))
  console.log(x,y,result.rows.map(r=>r.scores),'totals',result.totals,'delta',result.delta)
}
