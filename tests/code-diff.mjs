import assert from 'node:assert/strict'
import { codeThatChanged, changedLines, sourceLines } from '../game/versions/code-that-changed.js'
import { leadAfterEveryOrder } from '../game/ui/lead-chart.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { strategies, bot } from '../game/bots/roster.js'
import x from './parcel-x.js'
import y from './parcel-y.js'

// The two versions of Taktik differ by exactly one new line, and that line is what the page shows.
const taktik = codeThatChanged(bot('taktik1').bid,bot('taktik').bid)
const changed = taktik.filter(line=>line.mark!==' ')
assert.deepEqual(changed.map(l=>l.mark+l.text.trim()),['+if (left > 5 && ceiling < 5 * size) return null'])
assert.equal(changedLines(taktik).length,3)
assert.equal(changedLines(taktik)[1].mark,'+')

let pairs = 0
for (const a of [...strategies.map(b=>b.bid),x,y]) {
  for (const b of [...strategies.map(b=>b.bid),x,y]) {
    const lines = codeThatChanged(a,b), trim = list=>list.map(t=>t.trim())
    // Both sources can be read back from the difference, line for line.
    assert.deepEqual(trim(lines.filter(l=>l.mark!=='+').map(l=>l.text)),trim(sourceLines(a)))
    assert.deepEqual(trim(lines.filter(l=>l.mark!=='-').map(l=>l.text)),trim(sourceLines(b)))
    if (a===b) assert.equal(changedLines(lines).length,0)
    pairs++
  }
}

// The lead chart ends on the difference of the totals, for every seed and in both playings.
for (let seed=0;seed<200;seed++) {
  const log = replayFromSeed(seed,bot('sprint'),bot('taktik')), lead = leadAfterEveryOrder(log)
  assert.equal(lead.at(-1),log.totals[0]-log.totals[1])
  let sum = 0
  log.entries.forEach((row,i)=>{
    if (row.winner) sum += (row.bids[row.winner-1].id==='sprint'?1:-1)*row.gain
    assert.equal(lead[i],sum)
  })
}
console.log('Code diff OK · Taktik v2 adds 1 line,',pairs,'pairs read back · lead chart equals totals on 200 seeds')
