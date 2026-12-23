import { chrome } from './chrome.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const shots = JSON.parse(readFileSync('shots.json','utf8'))
const origin = 'http://127.0.0.1:'+(process.argv[2]||18640)+'/'
await Promise.all([0,1].map(part=>chrome(async({open,shot,js,wait})=>{
  for (const [i,item] of shots.entries()) {
    if (i%2!==part) continue
    await open(origin+item.query)
    await js('document.fonts.ready.then(()=>true)')
    await wait(100)
    const image = await shot()
    const small = await shot('png',95,i?0.1975:0.6)
    console.log(item.name,image.length,await js('[document.body.dataset.screen,document.body.scrollWidth,document.body.scrollHeight]'))
    if (image.length>262144) throw Error('PNG over cap')
    writeFileSync('screenshots/'+item.name,image)
    writeFileSync('/tmp/t1/contact'+(i+1)+'.png',small)
  }
})))
