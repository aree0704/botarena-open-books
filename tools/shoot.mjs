// Captures the four pictures of shots.json from the running app: node tools/shoot.mjs [port] [number]
import { chrome } from './chrome.mjs'
import { repack } from './png.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const shots = JSON.parse(readFileSync('shots.json','utf8')).filter(item=>!process.argv[3]||item.name.startsWith(process.argv[3]))
const origin = 'http://127.0.0.1:'+(process.argv[2]||18640)+'/'
await Promise.all([0,1].slice(0,shots.length).map(part=>chrome(async({open,shot,js,wait,send})=>{
  for (const [i,item] of shots.entries()) {
    if (i%2!==part) continue
    await open(origin+item.query)
    await js('document.fonts.ready.then(()=>true)')
    if (item.files) {
      // The same file input a visitor uses; the message that follows must be gone before the picture.
      const {root} = await send('DOM.getDocument')
      const {nodeId} = await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#module'})
      await send('DOM.setFileInputFiles',{nodeId,files:item.files.map(f=>resolve(f))})
      await wait(2700)
    }
    await wait(1500)
    const image = repack(await shot())
    writeFileSync('screenshots/'+item.name,image)
    console.log(item.name,image.length,await js('[document.body.dataset.screen,document.body.scrollWidth,document.body.scrollHeight]'))
    if (image.length>262144) throw Error('PNG over cap')
  }
})))
