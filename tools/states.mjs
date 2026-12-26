// States outside the four pictures on review sheets of four: node tools/states.mjs [port] [sheet]  ->  .work/look/states-1.jpg to -4.jpg
import { chrome } from './chrome.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const origin = 'http://127.0.0.1:'+(process.argv[2]||18640)+'/'
const duel = 'a=sprint&b=taktik&seed=2701&entry='
const click = q=>'document.querySelector('+JSON.stringify(q)+').dispatchEvent(new MouseEvent("click",{bubbles:true}))'
const play = click('[data-act=play]')
const forge = `(async()=>{
  const {replayFromSeed} = await import('./replay/replay-from-seed.js')
  const {bot} = await import('./bots/roster.js')
  const log = replayFromSeed(2701,bot('sprint'),bot('taktik'))
  log.entries[48].gain++
  const data = new DataTransfer(), el = document.getElementById('json')
  data.items.add(new File([JSON.stringify(log)],'forged.json'))
  el.files = data.files
  el.dispatchEvent(new Event('change',{bubbles:true}))
  await new Promise(done=>setTimeout(done,200))
})()`
const groups = [[
  ['#arena?'+duel+'48',play],
  ['#arena?'+duel+'52'],
  ['#arena?'+duel+'60'],
  ['#replay?'+duel+'53']
],[
  ['#developer?'+duel+'49'],
  ['#league?'+duel+'49',click('[data-act=archive]')],
  ['#developer?'+duel+'50','local'],
  ['#versions?'+duel+'51',click('.map [data-diff]')]
],[
  ['#replay?a=zufall&b=sparfuchs&seed=77&entry=5&seat=1&bid=pass'],
  ['#replay?'+duel+'47&seat=2&bid=8',click('[data-act=card]')],
  ['#versions?'+duel+'51',click('[popovertarget=orderMap]')],
  ['#versions?'+duel+'51',click('.versus')]
],[
  // A forged gain: red on both screens. Then the dialog, and an order nobody can win.
  ['#arena?'+duel+'49',forge+'.then(()=>{'+click('dialog .close')+';'+click('nav [data-page="0"]')+'})'],
  ['#arena?'+duel+'49',forge+'.then(()=>'+click('dialog .close')+')'],
  ['#arena?'+duel+'49',click('.rulecheck')],
  ['#arena?a=sparfuchs&b=zufall&seed=77&entry=5']
]]
// One sheet: node tools/states.mjs [port] [sheet]
const only = Number(process.argv[3]||0)
mkdirSync('.work/look',{recursive:true})
await Promise.all(groups.map(async(group,g)=>{
  if (only ? only!==g+1 : g>1) return
  const shots = []
  await chrome(async({open,js,shot,send,wait})=>{
    for (const [query,action] of group) {
      await open(origin+query)
      if (action==='local') {
        const {root} = await send('DOM.getDocument')
        const {nodeId} = await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#module'})
        await send('DOM.setFileInputFiles',{nodeId,files:['tests/parcel-x.js','tests/parcel-y.js'].map(p=>resolve(p))})
        await wait(400)
        await js(click('nav [data-page="3"]'))
      } else if (action) await js(action)
      await wait(action===play?250:800)
      shots.push((await shot('jpeg',80,.5)).toString('base64'))
    }
  })
  await chrome(async({js,shot})=>{
    await js('document.body.style.cssText="margin:0;background:#888;overflow:hidden";document.body.innerHTML='+
      JSON.stringify(shots.map(d=>'<img style="float:left;width:636px;margin:2px" src="data:image/jpeg;base64,'+d+'">').join(''))+
      ';Promise.all([...document.images].map(i=>i.decode())).then(()=>true)')
    let bytes, quality = 72
    do {
      quality -= 8
      bytes = await shot('jpeg',quality,.8)
    } while (bytes.length>88000 && quality>20)
    writeFileSync('.work/look/states-'+(g+1)+'.jpg',bytes)
    console.log('states-'+(g+1),bytes.length)
  })
}))
