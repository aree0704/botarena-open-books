// Draws every dispatcher in every mood on one sheet for review: .work/look/cast.jpg
import { chrome } from './chrome.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { face, truck } from '../game/ui/dispatchers.js'

const ids = ['sprint','taktik','marge','zufall','sparfuchs','kante','local-1']
const moods = ['ready','sealed','win','lost','pass','full']
const cargo = [2,4,5,5,7,7,7,9,11,13,13,13,19,19,19]
const cells = moods.map((mood,m)=>'<div>'+ids.map((id,i)=>face(id,(i+m)%2,mood,m===0)).join('')+'</div>').join('')
mkdirSync('.work/look',{recursive:true})
await chrome(async({js,send})=>{
  await send('Emulation.setDeviceMetricsOverride',{width:1130,height:1050,deviceScaleFactor:1,mobile:false})
  await js('document.body.style.cssText="margin:0;background:#ffda24";document.body.innerHTML='+JSON.stringify(
    '<style>div{display:flex}.face{width:125px;height:143px}.truck{width:440px}.f .face{width:100px;height:78px}</style>'+cells+
    '<div class="f">'+ids.map(id=>face(id,0,'head',true)).join('')+'</div>'+
    '<div>'+truck(cargo,0,3)+truck(cargo.slice(0,9),1)+'</div>'))
  const {data} = await send('Page.captureScreenshot',{format:'jpeg',quality:36,clip:{x:0,y:0,width:1130,height:1050,scale:.66}})
  writeFileSync('.work/look/cast.jpg',Buffer.from(data,'base64'))
  console.log('cast.jpg',data.length*.75|0)
})
