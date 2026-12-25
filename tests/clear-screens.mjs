// The large figures of the replay, league and version screens must equal the engine, and what left the first view stays one click away.
import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { whatIfOneBidChanges } from '../game/replay/what-if-one-bid-changes.js'
import { bot, roster } from '../game/bots/roster.js'
import { sealedBid } from '../game/bots/bot-interface.js'
import { roundRobin, leagueSeeds } from '../game/league/round-robin.js'
import { compareVersions } from '../game/versions/orders-that-changed.js'
import { leadAfterEveryOrder } from '../game/ui/lead-chart.js'
import fileV1 from './taktik-v1.js'
import fileV2 from './taktik-v2.js'

// The two sample files are the two built-in versions, on every input a bot can get.
let inputs = 0
for (let size=1;size<=5;size++) for (let ceiling=8;ceiling<=28;ceiling++) {
  for (let capacity=0;capacity<=24;capacity++) for (let order=1;order<=30;order++) {
    for (const [file,id] of [[fileV1,'taktik1'],[fileV2,'taktik']]) {
      assert.deepEqual(sealedBid(file,size,ceiling,capacity,order),sealedBid(bot(id).bid,size,ceiling,capacity,order))
      inputs++
    }
  }
}

const port = String(22000+process.pid%2000)
const server = spawn(process.execPath,['serve.ts','--port',port])
const url = 'http://127.0.0.1:'+port+'/'
const signed = n => n>0?'+'+n:n<0?'−'+-n:'0'
try {
  await once(server.stdout,'data')
  await chrome(async({open,js,send,resize,wait})=>{
    const click = q=>js('document.querySelector('+JSON.stringify(q)+').click()')
    const text = q=>js('document.querySelector('+JSON.stringify(q)+').textContent')
    const all = q=>js('[...document.querySelectorAll('+JSON.stringify(q)+')].map(e=>e.textContent)')
    const seen = q=>js('!!document.querySelector('+JSON.stringify(q)+')?.getClientRects().length')
    const fits = async()=>assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1 &&
      document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1`))
    const widths = [1000,1280,1920]

    // Replay: three beats, then the order card and back.
    const log = replayFromSeed(2701,bot('sprint'),bot('taktik'))
    const trial = whatIfOneBidChanges(log,46,2,8,bot)
    await open(url+'#replay?a=sprint&b=taktik&seed=2701&entry=47&seat=2&bid=8')
    assert.deepEqual(await all('.proofbar>i, .trial button>i'),['1','2','3'])
    assert.deepEqual(await all('.change b :is(s,em)'),['9','8'])
    assert.deepEqual(await all('.flip :is(s,em)'),[log,trial.log].map(l=>l.totals.join('–')))
    assert.deepEqual(await all('.who span'),['Taktik wins','Sprint wins'])
    assert.deepEqual(await all('.lead g g text'),[log,trial.log].map(l=>signed(leadAfterEveryOrder(l)[59])))
    for (const width of widths) {
      await resize(width,width*.625)
      await wait(60)
      assert.equal(await seen('.review'),false)
      await fits()
      await click('[data-act=card]')
      assert.equal(await seen('.review .receipt'),true)
      assert.equal(await seen('.book'),true)
      assert.equal(await seen('.trial'),false)
      assert.ok(await js('document.querySelector(".running").getBoundingClientRect().bottom<=document.querySelector(".toolbar").getBoundingClientRect().top'))
      await fits()
      await click('[data-act=card]')
      assert.equal(await seen('.trial'),true)
    }
    await resize()

    // League: three figures per bot, and heads on the diagonal.
    await open(url+'#league')
    const {table} = roundRobin(roster,leagueSeeds,replayFromSeed)
    assert.deepEqual(await all('.record'),table.map(r=>[r.w,r.d,r.l].join('-')))
    assert.deepEqual(await all('.average'),table.map(r=>r.average.toFixed(1)))
    assert.equal(await js('document.querySelectorAll(".matrix .self .face").length'),table.length)

    // Versions from two local files: every bar, word and answer.
    await open(url+'#versions')
    const {root} = await send('DOM.getDocument')
    const {nodeId} = await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#module'})
    await send('DOM.setFileInputFiles',{nodeId,files:['tests/taktik-v1.js','tests/taktik-v2.js'].map(f=>resolve(f))})
    for (let i=0;i<60 && !await js('document.body.classList.contains("custom")');i++) await wait(50)
    const study = compareVersions(bot('taktik1'),bot('taktik'),['sprint','marge','zufall'].map(bot),leagueSeeds,replayFromSeed)
    assert.equal(await text('h1'),'taktik-v1.js → taktik-v2.js')
    assert.equal(await text('.loadedFile'),'✓ taktik-v2.js LOADED')
    assert.equal(await text('.delta b'),signed(study.delta))
    const bars = await js(`[...document.querySelectorAll('.versus')].map(row=>({
      scores:[row.querySelector('.bar i'),row.querySelector('.bar b')].map(e=>Number(e.textContent)),
      wide:[...row.querySelectorAll('.bar i')].map(e=>e.getBoundingClientRect().width),
      words:row.querySelector('.record2').textContent}))`)
    study.rows.forEach((row,i)=>{
      const words = [0,1].map(n=>{
        const lost = leagueSeeds.length-row.wins[n]-row.draws[n]
        return (row.wins[n]>lost?'WON':'LOST')+' '+row.wins[n]+'–'+lost
      })
      assert.deepEqual(bars[i].scores,row.scores)
      assert.equal(bars[i].words,words.join(' → '))
      assert.ok(Math.abs(bars[i].wide[1]/bars[i].wide[0]-row.diff/row.scores[0])<.01,'bar lengths follow the scores')
    })
    const [,size,ceiling,capacity,answer] = (await text('.yourbot code')).match(/size:(\d+), ceiling:(\d+), capacity:(\d+), ….* → (\d+)/).map(Number)
    const first = await js('Number(document.querySelector(".chip").dataset.diff)')
    const {run,index} = study.changed[first], offer = run.logs[1].entries[index]
    assert.deepEqual([size,ceiling],[offer.size,offer.ceiling])
    assert.equal(sealedBid(fileV2,size,ceiling,capacity,offer.order).bid,answer)
    for (const width of widths) {
      await resize(width,width*.625)
      await wait(60)
      await fits()
    }
    await resize()
    assert.equal(await seen('.map'),false)
    await click('[popovertarget=orderMap]')
    assert.equal(await seen('.map'),true)
    await js('document.querySelector(".map [data-diff]").dispatchEvent(new MouseEvent("click",{bubbles:true}))')
    assert.equal(await js('document.querySelectorAll("dialog .split section").length'),2)
    await click('dialog [data-act=close]')
    await click('.versus')
    assert.equal(await js('document.querySelectorAll(".changes>button").length'),study.changed.filter(c=>c.run.opp.id==='sprint').length)
    await click('.changeTitle [data-act=list]')
    assert.equal(await seen('.versus'),true)

    // A worse version with many changed lines: red bars, minus sign, still one screen.
    await click('[data-act=configure]')
    await js(`document.querySelector('#before').value='taktik';document.querySelector('#after').value='sprint1'
      document.querySelector('#opp0').value='kante';document.querySelector('#config button').click()`)
    const worse = compareVersions(bot('taktik'),bot('sprint1'),['kante','marge','zufall'].map(bot),leagueSeeds,replayFromSeed)
    assert.ok(worse.rows.every(row=>row.diff<0))
    assert.equal(await text('.delta b'),signed(worse.delta))
    assert.deepEqual((await all('.versus .bar b')).map(Number),worse.rows.map(row=>row.scores[1]))
    assert.equal(await js('document.querySelectorAll(".bar .cut").length'),3)
    assert.match(await text('.loadedFile'),/LOAD YOUR/)
    for (const width of widths) {
      await resize(width,width*.625)
      await wait(60)
      await fits()
    }
    console.log('OK ·',inputs,'inputs: sample files equal both Taktik versions · three beats, order card, league figures, 3 bars, file name, call and map equal the engine at 3 widths')
  })
} finally { server.kill() }
