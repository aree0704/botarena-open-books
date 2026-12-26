// The rule check must accept every duel the engine plays, and name the order and the rule of every kind of forgery.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { chrome } from '../tools/chrome.mjs'
import { checkEveryOrderAgainstTheRules as check, theRules } from '../game/rules/check-every-order.js'
import { playTwiceReset24 } from '../game/rules/same-orders-swapped-seats.js'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { whatIfOneBidChanges } from '../game/replay/what-if-one-bid-changes.js'
import { whyItWasWon } from '../game/replay/explain.js'
import { importLog, exportLog } from '../game/log/export-import-log.js'
import { bot, strategies } from '../game/bots/roster.js'

const source = readFileSync('game/rules/check-every-order.js','utf8')
assert.ok(!/^\s*import\b/m.test(source) && !source.includes('import('),'the checker stands alone')

let orders = 0
for (let seed=0;seed<300;seed++) {
  const a = strategies[seed%8], b = strategies[(seed+1+(seed>>3)%7)%8]
  const log = replayFromSeed(seed*3331%1000000,a,b), result = check(log)
  assert.deepEqual([result.passed,result.total,result.ok,result.failed],[60,60,true,[]])
  assert.ok(Object.values(result.byRule).every(n=>n===60))
  orders += result.total
}
// Unruly bots: every return a bot must not give, ties, passes and exceptions are judged the same way.
const answers = [v=>v.size*3+1,v=>v.ceiling,()=>null,v=>v.ceiling+1,v=>v.size*3,()=>10.5,()=>'12',()=>NaN,()=>undefined,()=>{throw Error()},()=>({}),()=>-4]
for (const [i,one] of answers.entries()) for (const two of answers) {
  const list = Array.from({length:30},(_,n)=>({size:1+(n*7+i)%5,ceiling:8+(n*11+i)%21}))
  const pair = [{id:'one',bid:one},{id:'two',bid:two}]
  const log = {format:'BotArena/1',seed:1,bots:['one','two'],tiePriority:1,...playTwiceReset24(list,...pair)}
  assert.equal(check(log).passed,60,'unruly pair '+i)
  assert.equal(check(importLog(exportLog(log))).passed,60)
  orders += 60
}
const base = replayFromSeed(2701,bot('sprint'),bot('taktik'))
for (const bid of [8,null,1,99]) assert.equal(check(whatIfOneBidChanges(base,46,2,bid,bot).log).passed,60)

// One forgery per rule and boundary: which rule speaks up, and at which order.
const forged = edit => { const log = structuredClone(base); edit(log); return check(log) }
const at = 48, row = base.entries[at], w = row.winner-1
const cases = [
  ['a gain too high','earns',[at],l=>{l.entries[at].gain++}],
  ['the higher bid wins','winner',[at],l=>{l.entries[at].winner=3-row.winner}],
  ['nobody wins a valid bid','winner',[at],l=>{l.entries[at].winner=null}],
  ['space not spent','space',[at,at+1],l=>{l.entries[at].bids[w].capacity+=row.size}],
  ['a bid below cost called valid','valid',[at],l=>{l.entries[at].bids[1-w].bid=row.cost}],
  ['a valid bid called invalid','valid',[at],l=>{l.entries[at].bids[1-w].reason='above ceiling'}],
  ['a fraction called valid','valid',[at],l=>{l.entries[at].bids[1-w].bid+=.5}],
  ['another cost','valid',[at],l=>{l.entries[at].cost++}],
  ['another ceiling in playing 2','same',[at-30,at],l=>{l.entries[at].ceiling++}],
  ['25 units at the start','space',[30],l=>{l.entries[30].bids[0].before=25}],
  ['seats not swapped','same',[at],l=>{l.entries[at].bids.reverse()}],
  ['a total too high','earns',[at,at+1],l=>{l.entries[at].bids[w].total++}],
  ['the wrong duel winner','earns',[59],l=>{l.victor='sprint'}],
  ['a final total too high','earns',[59],l=>{l.totals[0]++}]
]
for (const [name,rule,expected,edit] of cases) {
  const result = forged(edit)
  assert.equal(result.ok,false,name)
  for (const index of expected) assert.equal(result.rows[index][rule],false,name+' at '+index)
  assert.ok(result.passed>=57 && result.failed.every(i=>expected.includes(i)),name+' touches only its orders')
}
assert.equal(forged(l=>{l.tiePriority=2}).passed,0)
// Ties belong to Seat 1: hand one to Seat 2.
const tie = base.entries.findIndex(e=>e.bids.every(b=>b.reason==='valid') && e.bids[0].bid===e.bids[1].bid)
assert.equal(forged(l=>{l.entries[tie].winner=2}).rows[tie].winner,false)

const name = id => bot(id).name
assert.deepEqual(whyItWasWon(row,name),['Taktik wins: 18 is the lowest valid bid','Spends 3 units, earns 18 − 9 = +9'])
assert.equal(whyItWasWon(base.entries[46],name)[0],'Taktik wins: both bid 9, ties go to Seat 1')

const port = String(20000+process.pid%2000)
const server = spawn(process.execPath,['serve.ts','--port',port])
try {
  await once(server.stdout,'data')
  await chrome(async({open,js,resize,wait})=>{
    const url = 'http://127.0.0.1:'+port+'/'
    const text = q=>js('document.querySelector('+JSON.stringify(q)+').textContent')
    const click = q=>js('document.querySelector('+JSON.stringify(q)+').click()')
    const paint = q=>js('getComputedStyle(document.querySelector('+JSON.stringify(q)+')).backgroundColor')
    await open(url+'#arena?a=sprint&b=taktik&seed=2701&entry=49')
    assert.equal(await text('.meta .rulecheck'),'RULE CHECK60/60✓')
    const green = await paint('.meta .rulecheck')
    assert.equal(await text('.ruling'),'Taktik wins: 18 is the lowest valid bid')
    assert.equal(await text('.result strong'),'Spends 3 units, earns 18 − 9 = +9')
    for (const width of [1000,1280,1920]) {
      await resize(width,width*.625)
      await wait(60)
      assert.ok(await js('document.querySelector("footer").getBoundingClientRect().bottom<=innerHeight+1 && document.documentElement.scrollWidth<=innerWidth+1'))
    }
    await resize()
    await click('.meta .rulecheck')
    assert.deepEqual(await js('[...document.querySelectorAll(".ruleDetails li b")].map(e=>e.textContent)'),Object.keys(theRules).map(()=>'60/60'))
    await click('dialog .close')
    await click('nav [data-page="1"]')
    assert.equal(await js('document.querySelectorAll(".ruleStrip .kept").length'),5)
    assert.match(await text('.ruleStrip'),/LOWEST: 18 < 19.*EARNS 18 − 9 = \+9.*SPACE 13 − 3 = 10/)
    await click('nav [data-page="2"]')
    assert.equal(await text('.audit2'),'RULES 8100/8100 ✓')
    await click('nav [data-page="3"]')
    assert.equal(await text('.study small'),'27 DUELS EACH · RULES 3240/3240 ✓')
    await open(url+'#replay?a=sprint&b=taktik&seed=2701&entry=47&seat=2&bid=1')
    assert.match(await text('.ruleCard'),/60\/60.*VALID 4–14: 9, NOT 1.*ONLY VALID BID: 9.*EARNS 9 − 3 = \+6/)
    // The badge computes: the same file with one forged gain turns it red, on both screens.
    await js(`(async()=>{
      const {replayFromSeed} = await import('./replay/replay-from-seed.js')
      const {bot} = await import('./bots/roster.js')
      const log = replayFromSeed(2701,bot('sprint'),bot('taktik'))
      log.entries[48].gain++
      const data = new DataTransfer()
      data.items.add(new File([JSON.stringify(log)],'forged.json'))
      const el = document.getElementById('json')
      el.files = data.files
      el.dispatchEvent(new Event('change',{bubbles:true}))
    })()`)
    await wait(150)
    await click('dialog .close')
    assert.equal(await text('.ruleStrip .rulecheck'),'RULES59/60×')
    assert.match(await text('.ruleStrip .broken'),/× ?EARNS/)
    await click('nav [data-page="0"]')
    assert.equal(await text('.meta .rulecheck'),'RULE CHECK59/60×')
    assert.notEqual(await paint('.meta .rulecheck'),green)
    await click('.meta .rulecheck')
    assert.match(await text('.ruleDetails'),/59\/60.*P2 #19/)
    await click('.ruleDetails [data-go]')
    assert.equal(await text('.ticket .order b'),'ORDER 19')
  })
  console.log('OK · rule check on',orders,'orders incl. 144 unruly pairs ·',cases.length+2,'forgeries named · badge 60/60 green, 59/60 red after an edit · league 8100/8100')
} finally { server.kill() }
