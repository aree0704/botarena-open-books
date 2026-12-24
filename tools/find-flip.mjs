import { bot } from '../game/bots/roster.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { duelLogSHA256 } from '../game/replay/duel-log-hash.js'
import { whatIfOneBidChanges } from '../game/replay/what-if-one-bid-changes.js'

const examples=[]
for(let seed=1000;seed<3000;seed++) {
  const log=replayFromSeed(seed,bot('sprint'),bot('taktik'))
  const cover=log.entries.slice(10,21).find(r=>r.size===3 && r.ceiling>=20 && r.ceiling<=26 &&
    r.bids.every(b=>b.reason==='valid' && b.capacity>=3 && b.capacity<=19 && b.total>=10) &&
    Math.abs(r.bids[0].bid-r.bids[1].bid)>=2)
  if(!cover && seed!==1800) continue
  for(let i=30;i<59;i++) {
    const row=log.entries[i]
    if(!row.outcome.startsWith('tie') || !log.entries[i-30].outcome.startsWith('tie')) continue
    const bid=row.bids[0].bid-1
    if(bid<=row.cost) continue
    const branch=whatIfOneBidChanges(log,i,2,bid,bot)
    if(seed!==1800 && !(log.victor==='taktik' && branch.log.victor==='sprint')) continue
    examples.push({seed,cover:cover?.order,bids:cover?.bids.map(b=>b.bid),scores:cover?.bids.map(b=>b.total),
      capacity:cover?.bids.map(b=>b.capacity),order:row.order,bid,next:branch.next,final:log.totals,
      after:branch.log.totals,hash:duelLogSHA256(log).slice(0,8),whatIf:branch.hash.slice(0,8)})
  }
}
console.log(examples.length,'matches')
for (const example of examples.slice(0,15)) console.log(JSON.stringify(example))
