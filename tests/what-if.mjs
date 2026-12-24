import assert from 'node:assert/strict'
import { bot } from '../game/bots/roster.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { duelLogSHA256 } from '../game/replay/duel-log-hash.js'
import { whatIfOneBidChanges } from '../game/replay/what-if-one-bid-changes.js'
import { exportLog, importLog } from '../game/log/export-import-log.js'

const original = replayFromSeed(2701,bot('sprint'),bot('taktik'))
const digest = duelLogSHA256(original)
const freeze = value=>{
  if (value && typeof value==='object') {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
}
freeze(original)
for(const [index,row] of original.entries.entries()) {
  for (const seat of [1,2]) {
    const unchanged=whatIfOneBidChanges(original,index,seat,row.bids[seat-1].bid,bot)
    assert.equal(unchanged.hash,digest)
    assert.equal(unchanged.next,-1)
  }
}
const run=bid=>whatIfOneBidChanges(original,46,2,bid,bot)
for (const [bid,reason] of [[3,'at or below cost'],[15,'above ceiling'],[8.5,'fractional bid'],['8','expected a number or null'],[null,'pass']]) {
  const row=run(bid).log.entries[46]
  assert.equal(row.bids[1].reason,reason)
  assert.equal(row.winner,1)
}
const trial=run(8)
assert.deepEqual(trial.log.entries.slice(0,46),original.entries.slice(0,46))
assert.equal(original.entries[46].winner,1)
assert.equal(trial.log.entries[46].winner,2)
assert.deepEqual(trial.log.entries[47].bids.map(b=>b.before),[15,7])
assert.equal(trial.next,49)
assert.equal(original.entries[49].bids[0].bid,20)
assert.equal(trial.log.entries[49].bids[0].bid,16)
assert.equal(trial.log.entries[49].winner,1)
assert.deepEqual(original.totals,[158,164])
assert.deepEqual(trial.log.totals,[165,158])
assert.notEqual(trial.hash,digest)
assert.equal(duelLogSHA256(importLog(exportLog(trial.log))),trial.hash)
assert.equal(duelLogSHA256(original),digest)
const first=whatIfOneBidChanges(original,16,1,null,bot)
assert.deepEqual(first.log.entries[30].bids.map(b=>b.before),[24,24])
assert.equal(first.log.entries[16].winner,2)
assert.equal(first.log.entries[16].bids[0].reason,'pass')
const dry=original.entries.findIndex(r=>r.bids.some(b=>b.before<r.size)&&r.cost<r.ceiling)
const row=original.entries[dry]
const seat=row.bids.findIndex(b=>b.before<row.size)
assert.equal(whatIfOneBidChanges(original,dry,seat+1,row.ceiling,bot).log.entries[dry].bids[seat].reason,'insufficient capacity')
console.log('What if OK · 120 unchanged hashes, 6 invalid/pass cases, reset, immutable prefix, order 20 changed ·',digest,trial.hash)
