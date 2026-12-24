// Six frames of one order being opened, to judge the movement: node tools/motion.mjs [port]  ->  .work/look/motion.jpg
import { chrome } from './chrome.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'

const origin = 'http://127.0.0.1:'+(process.argv[2]||18640)+'/'
const times = [0,70,150,260,400,700]
const frames = []
await chrome(async({open,js,shot})=>{
  await open(origin+'#arena?a=sprint&b=taktik&seed=2701&entry=48')
  await js('document.querySelector("[data-act=next]").click()')
  for (const t of times) {
    // Freeze every running animation at the same moment.
    await js('document.getAnimations().forEach(a=>{a.pause();a.currentTime='+t+'});true')
    frames.push((await shot('jpeg',80,.5)).toString('base64'))
  }
})
mkdirSync('.work/look',{recursive:true})
await chrome(async({js,shot})=>{
  await js('document.body.style.cssText="margin:0;background:#888;overflow:hidden";document.body.innerHTML='+
    JSON.stringify(frames.map(d=>'<div style="float:left;width:422px;height:176px;margin:2px;overflow:hidden"><img style="width:422px;margin-top:-41px" src="data:image/jpeg;base64,'+d+'"></div>').join(''))+
    ';Promise.all([...document.images].map(i=>i.decode())).then(()=>true)')
  const image = await shot('jpeg',40,.7)
  writeFileSync('.work/look/motion.jpg',image)
  console.log('motion.jpg',image.length)
})
