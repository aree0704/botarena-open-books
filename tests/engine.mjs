import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lowestValidBidWins, validateBid } from '../game/rules/lowest-valid-bid-wins.js'
import { playTwiceReset24 } from '../game/rules/same-orders-swapped-seats.js'
import { visibleState, sealedBid } from '../game/bots/bot-interface.js'
import { roster, strategies, bot } from '../game/bots/roster.js'
import { replayFromSeed as duel } from '../game/replay/replay-from-seed.js'
import { duelLogSHA256, sha256 } from '../game/replay/duel-log-hash.js'
import { roundRobin, leagueSeeds } from '../game/league/round-robin.js'
import { compareVersions } from '../game/versions/orders-that-changed.js'
import { exportLog, importLog, compareLogs } from '../game/log/export-import-log.js'

const sample = duel(1800, bot('sprint'), bot('taktik'))
if (process.argv[2] === 'digest') {
  console.log(duelLogSHA256(sample))
  process.exit()
}
const state = visibleState(3, 22, 3, 12)
assert.deepEqual(state, { size:3, ceiling:22, capacity:3, order:12, left:18 })
assert.equal(validateBid(9,state), 'at or below cost')
assert.equal(validateBid(10,state), 'valid')
assert.equal(validateBid(22,state), 'valid')
assert.equal(validateBid(23,state), 'above ceiling')
assert.equal(validateBid(12,{...state, capacity:2}), 'insufficient capacity')
assert.equal(validateBid(null,state), 'pass')
for (const bad of [NaN, Infinity, -Infinity, 12.2, undefined, '12', true, {}, [], 11n]) {
  const invalid = sealedBid(() => bad, 3,22,3,12)
  assert.ok(!['pass','valid'].includes(invalid.reason))
  assert.equal(lowestValidBidWins(invalid,invalid).winner,null)
}
assert.equal(sealedBid(() => { throw Error() },3,22,3,12).reason, 'exception')
let calls = 0
function inspect(view) {
  assert.equal(arguments.length,1)
  assert.equal(this,undefined)
  assert.equal(Object.getPrototypeOf(view), Object.prototype)
  assert.deepEqual(Reflect.ownKeys(view), ['size','ceiling','capacity','order','left'])
  assert.ok(Object.isFrozen(view))
  assert.ok(Object.values(view).every(Number.isInteger))
  assert.throws(() => { view.order++ }, TypeError)
  calls++
  return 4
}
const fake = [{id:'one',bid:inspect},{id:'two',bid:inspect}]
const ties = playTwiceReset24(Array(30).fill({size:1,ceiling:4}), ...fake)
assert.equal(calls,120)
assert.deepEqual(ties.totals,[30,30])
assert.equal(ties.victor,null)
for (const start of [0,30]) {
  const e = ties.entries[start]
  assert.equal(e.winner,1)
  assert.equal(e.bids[0].id,start ? 'two':'one')
  assert.equal(ties.entries[start+23].bids[0].capacity,0)
  assert.equal(ties.entries[start+24].winner,2)
}
const impossible = playTwiceReset24([{size:5,ceiling:12}],...fake)
assert.equal(impossible.entries[0].winner,null)
assert.deepEqual(impossible.totals,[0,0])
assert.equal(sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
for (const text of ['a'.repeat(55),'a'.repeat(56),'a'.repeat(64),'a'.repeat(1000000),'運送',JSON.stringify(sample)]) {
  assert.equal(sha256(text),createHash('sha256').update(text).digest('hex'))
}
const hash = duelLogSHA256(sample)
assert.equal(execFileSync(process.execPath,[process.argv[1],'digest'],{encoding:'utf8'}).trim(),hash)
assert.equal(duelLogSHA256(duel(1800,bot('sprint'),bot('taktik'))),hash)
const imported = importLog(exportLog(sample))
assert.equal(duelLogSHA256(imported),hash)
imported.entries[43].bids[0].bid = 99
assert.equal(compareLogs(importLog(exportLog(imported)),sample).first,43)
for (const bad of ['[', '{}', exportLog({...sample, entries:[]}),exportLog({...sample,bots:['<a>','two']})]) {
  assert.throws(() => importLog(bad))
}

const league = roundRobin(roster,leagueSeeds,duel)
assert.equal(league.games.length,roster.length*(roster.length-1)/2*leagueSeeds.length)
assert.equal(league.table.reduce((sum,row) => sum+row.points,0),league.games.reduce((sum,g) => sum+(g.victor ? 3:2),0))
for (const row of league.table) {
  assert.ok(row.w && row.l)
  assert.equal(row.w+row.d+row.l,(roster.length-1)*leagueSeeds.length)
  assert.equal(row.points,3*row.w+row.d)
}
const comp = compareVersions(bot('taktik1'),bot('taktik'),roster.slice(1,4),leagueSeeds,duel)
const naive = []
for (const opp of roster.slice(1,4)) for (const seed of leagueSeeds) {
  const x = duel(seed,bot('taktik1'),opp), y = duel(seed,bot('taktik'),opp)
  for (let i=0;i<60;i++) {
    function points(row) { return row.bids.map((b,j) => b.score - (i%30 ? row.previous.bids[j].score : 0)) }
    const scores = log => points({...log.entries[i],previous:log.entries[i-1]})
    if (scores(x).join() !== scores(y).join()) naive.push([opp.id,seed,i])
  }
}
assert.deepEqual(comp.changed.map(c => [c.run.opp.id,c.run.seed,c.index]),naive)
let x = 12345
for (let i=0;i<200;i++) {
  x = (Math.imul(x,1664525)+1013904223) >>> 0
  const a = strategies[x%8], b = strategies[(x+1+(x>>>8)%7)%8]
  const log = duel(x%1000000,a,b)
  assert.equal(log.entries.length,60)
  const totals = [0,0]
  let capacity
  for (const [n,e] of log.entries.entries()) {
    if (!(n%30)) capacity = [24,24]
    const original = log.entries[n%30]
    assert.equal(e.size,original.size)
    assert.equal(e.ceiling,original.ceiling)
    assert.ok(e.size>=1 && e.size<=5 && e.ceiling>=8 && e.ceiling<=28)
    for (const [s,bid] of e.bids.entries()) {
      const j = log.bots.indexOf(bid.id)
      assert.equal(bid.before,capacity[j])
      if (s+1 === e.winner) {
        assert.ok(bid.bid>3*e.size && bid.bid<=e.ceiling)
        assert.equal(e.gain,bid.bid-e.size*3)
        capacity[j] -= e.size
        totals[j] += e.gain
      }
      assert.ok(bid.capacity>=0)
      assert.equal(bid.capacity,capacity[j])
      assert.equal(bid.total,totals[j])
    }
  }
  assert.deepEqual(totals,log.totals)
}
console.log('OK · rules, 120 isolated inputs, 8 SHA checks, 2 processes, import + edit #44, 200 seeds / 12000 entries,',league.games.length,'league duels,',comp.changed.length,'of',comp.count,'orders changed ·',hash)
