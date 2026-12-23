import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { replayFromSeed } from '../game/replay/replay-from-seed.js'
import { bot } from '../game/bots/roster.js'

const port = String(33000+process.pid%10000)
const server = spawn(process.execPath,['serve.ts','--port',port])
const seed=Number(process.argv[2] || 1800)
const [a,b]=process.argv.slice(3,5).length===2?process.argv.slice(3,5):['sprint','taktik']
const log=replayFromSeed(seed,bot(a),bot(b))
try {
  await once(server.stdout,'data')
  await chrome(async({js,open,send})=>{
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
    await open('http://127.0.0.1:'+port+'/#arena?a='+a+'&b='+b+'&seed='+seed+'&entry=60')
    const frames=await js(`new Promise(resolve=>{
      const frames=[]
      const speed=document.querySelector('#speed')
      speed.value='4'
      speed.dispatchEvent(new Event('change',{bubbles:true}))
      const watch=new MutationObserver(()=>{
        const all=q=>Array.from(document.querySelectorAll(q),e=>e.textContent)
        const frame={
          i:Number(new URLSearchParams(location.hash.split('?')[1]).get('entry'))-1,
          sealed:all('.ruling')[0]==='BOTH BIDS HIDDEN',
          scores:all('.total b').map(Number),
          left:all('.capacity').map(s=>parseInt(s)),
          crates:[...document.querySelectorAll('.truck')].map(svg=>svg.querySelectorAll('text').length),
          symbols:all('.ruler text').filter((_,i)=>i===0||i===2),
          names:[...document.querySelectorAll('aside select')].map(e=>e.value)
        }
        frames.push(frame)
        if(!frame.sealed&&frame.i===59) { watch.disconnect(); resolve(frames) }
      })
      watch.observe(document.querySelector('#app'),{childList:true})
      document.querySelector('[data-act=play]').click()
    })`)
    assert.equal(frames.length,120)
    for(const [j,frame] of frames.entries()){
      assert.equal(frame.i,j>>1)
      assert.equal(frame.sealed,j%2===0)
      const e=log.entries[frame.i]
      assert.deepEqual(frame.names,e.bids.map(b=>b.id))
      assert.deepEqual(frame.scores,e.bids.map((b,i)=>b.total-(frame.sealed&&e.winner===i+1?e.gain:0)))
      assert.deepEqual(frame.left,e.bids.map(b=>frame.sealed?b.before:b.capacity))
      assert.deepEqual(frame.crates,frame.left.map(n=>24-n))
      assert.deepEqual(frame.symbols,e.bids.map(b=>frame.sealed?'?':String(b.bid??'PASS')))
    }
    console.log('Playback OK',seed,a,b,'120 frames · 60 sealed, 60 revealed · total',log.totals)
  })
} finally { server.kill() }
