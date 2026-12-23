import { chrome } from '../tools/chrome.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const origin='http://127.0.0.1:'+(process.argv[2]||18640)+'/'
await chrome(async({open,js,resize,wait,send,shot})=>{
  const click = selector=>js('document.querySelector('+JSON.stringify(selector)+').click()')
  const act = a=>click('[data-act="'+a+'"]')
  const tab = i=>click('nav [data-page="'+i+'"]')
  const key = async(key,code=key)=>{
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code})
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code})
  }
  await open(origin)
  for (const width of [1000,1280,1920]) {
    await resize(width,Math.ceil(width*0.625))
    await wait(100)
    for (const [i,name] of ['arena','replay','league','versions','developer'].entries()) {
      await tab(i)
      await js('document.fonts.ready.then(()=>true)')
      assert.equal(await js('document.body.dataset.screen'),name)
      const layout=await js(`({
        width:document.documentElement.scrollWidth,
        height:document.documentElement.scrollHeight,
        overflow:[...document.querySelectorAll('button,aside,section,header,code,pre,main,footer,nav')].filter(e=>e.scrollWidth>e.clientWidth+4).map(e=>[e.className,e.scrollWidth-e.clientWidth])
      })`)
      console.log(name,width,layout)
      assert.ok(layout.width<=width+2)
      if (width===1280&&i===4) writeFileSync('/tmp/t1/dev.png',await shot())
    }
  }
  await resize()
  await tab(0)
  await act('play')
  assert.equal(await js('document.querySelector(".ruling").innerText'),'BOTH BIDS HIDDEN')
  await act('play')
  await act('next')
  await key('End')
  assert.match(await js('location.hash'),/entry=60$/)
  await key('Home')
  await key('ArrowRight')
  assert.match(await js('location.hash'),/entry=2$/)
  await key('ArrowLeft')
  assert.match(await js('location.hash'),/entry=1$/)
  await click('[data-go="39"]')
  await tab(1)
  await act('rerun')
  assert.equal(await js('document.querySelector(".details h2").textContent'),'✓ MATCH')
  await act('close')
  await tab(2)
  await click('[data-pair]')
  await click('[data-run]')
  assert.equal(await js('document.body.dataset.screen'),'replay')
  await tab(3)
  await click('[data-diff]')
  assert.equal(await js('document.querySelectorAll(".split .ruler").length'),2)
  await act('close')
  await tab(4)
  await click('#probe button')
  assert.ok(await js('document.querySelector("#returned").textContent.includes("→")'))
  await js(`(async()=>{
    const data = new DataTransfer()
    data.items.add(new File(['export default v => v.size * 3'], 'local.js'))
    const el = document.getElementById('module')
    el.files=data.files
    el.dispatchEvent(new Event('change',{bubbles:true}))
  })()`)
  await wait(120)
  assert.match(await js('document.getElementById("returned").textContent'),/below cost|capacity/)
  await js(`(async()=>{
    const {replayFromSeed} = await import('./replay/replay-from-seed.js')
    const {bot} = await import('./bots/roster.js')
    const log = replayFromSeed(1800,bot('sprint'),bot('taktik'))
    log.entries[43].gain = 20
    const data = new DataTransfer()
    data.items.add(new File([JSON.stringify(log)], 'test.json'))
    const el = document.getElementById('json')
    el.files = data.files
    el.dispatchEvent(new Event('change',{bubbles:true}))
  })()`)
  await wait(150)
  assert.match(await js('document.querySelector("dialog").innerText'),/MISMATCH[\s\S]*entry 44/)
  console.log('OK · 15 views, controls, match, matrix, split, module, mismatch at 44')
})
