// The drawings must say what the log says: lanes, crates, faces, stacks, map and exported file.
import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { bot, roster } from '../game/bots/roster.js'
import { roundRobin, leagueSeeds } from '../game/league/round-robin.js'
import { compareVersions } from '../game/versions/orders-that-changed.js'

const port = String(24000+process.pid%2000)
const server = spawn(process.execPath,['serve.ts','--port',port])
const url = 'http://127.0.0.1:'+port+'/'
let orders = 0
try {
  await once(server.stdout,'data')
  await chrome(async({open,js})=>{
    for (const [a,b,seed] of [['sprint','taktik',2701],['zufall','kante',77]]) {
      const log = replayFromSeed(seed,bot(a),bot(b))
      await open(url+'#arena?a='+a+'&b='+b+'&seed='+seed+'&entry=1')
      const seen = await js(`Array.from({length:60},(_,i)=>{
        document.querySelector('.book [data-go="'+i+'"]').click()
        const all=(q,root=document)=>[...root.querySelectorAll(q)]
        return {
          lanes:all('.track').map(t=>[1,2].map(n=>all('button i:nth-of-type('+n+').won',t).reduce((sum,e)=>sum+Number(e.textContent),0))),
          printed:all('.track').map(t=>all('.lane strong',t).map(e=>Number(e.textContent))),
          fresh:all('.truck').map(t=>all('.fresh',t).length),
          faces:all('.driver .face').map(e=>e.classList[1]),
          code:all('.road code').map(e=>e.textContent),
          gain:all('.total em').map(e=>e.textContent)
        }
      })`)
      seen.forEach((view,i)=>{
        const row = log.entries[i], won = [1,2].map(seat=>row.winner===seat)
        assert.deepEqual(view.lanes,view.printed,'lane sums at entry '+(i+1))
        assert.deepEqual(view.printed[row.playing-1],row.bids.map(offer=>offer.score))
        assert.deepEqual(view.fresh,won.map(w=>w?row.size:0))
        assert.deepEqual(view.gain,row.winner?['+'+row.gain]:[])
        row.bids.forEach((offer,s)=>{
          const expected = i===59 && log.victor ? log.victor===offer.id?'win':'lost' :
            won[s]?'win':offer.before<row.size?'full':offer.reason==='pass'?'pass':'lost'
          assert.equal(view.faces[s],expected,'face at entry '+(i+1))
          assert.equal(view.code[s],'bid({size:'+row.size+',ceiling:'+row.ceiling+',capacity:'+offer.before+',order:'+row.order+
            ',left:'+(30-row.order)+'}) → '+offer.bid)
        })
        orders++
      })
    }
    // The exported file is the log itself.
    const saved = await js(`new Promise(done=>{
      const make=URL.createObjectURL
      URL.createObjectURL=blob=>{ blob.text().then(done); URL.createObjectURL=make; return make.call(URL,blob) }
      HTMLAnchorElement.prototype.click=()=>{}
      document.querySelector('.toolbar [data-act=export]').click()
    })`)
    assert.deepEqual(JSON.parse(saved),replayFromSeed(77,bot('zufall'),bot('kante')))

    await open(url+'#league')
    const league = roundRobin(roster,leagueSeeds,replayFromSeed)
    const stacks = await js(`[...document.querySelectorAll('.rank')].map(e=>({
      points:parseInt(e.querySelector('big').textContent), high:e.querySelector('.pile').offsetHeight,
      record:[...e.querySelectorAll('.record b')].map(b=>parseInt(b.textContent)) }))`)
    assert.deepEqual(stacks.map(x=>[x.points,...x.record]),league.table.map(r=>[r.points,r.w,r.d,r.l]))
    stacks.slice(1).forEach((x,i)=>assert.ok(x.high<stacks[i].high))

    await open(url+'#versions')
    const study = compareVersions(bot('taktik1'),bot('taktik'),['sprint','marge','zufall'].map(bot),leagueSeeds,replayFromSeed)
    const earned = row => row.winner===row.playing?row.gain:0
    const kinds = {more:0,less:0,same:0}
    for (const {run,index} of study.changed) {
      const [x,y] = run.logs.map(log=>earned(log.entries[index]))
      kinds[y>x?'more':y<x?'less':'same']++
    }
    assert.deepEqual(await js(`Object.fromEntries(['more','less','same'].map(k=>[k,document.querySelectorAll('.map .'+k).length]))`),kinds)
    assert.equal(Object.values(kinds).reduce((a,b)=>a+b),study.changed.length)
    assert.match(await js('document.querySelector(".code .added").textContent'),/left > 5 && ceiling < 5 \* size/)
    await js('document.querySelector("[data-act=code]").click()')
    assert.equal(await js('document.querySelectorAll(".source .added").length'),1)
    console.log('Scene OK ·',orders,'orders: lanes, crates, faces and code equal the log · export equals the log · 6 stacks · map',JSON.stringify(kinds))
  })
} finally { server.kill() }
