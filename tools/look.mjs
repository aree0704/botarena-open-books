// Builds the contact sheet a judge sees: the cover in 768x480, the other three in 253x158 each.
// node tools/look.mjs [name] [picture.png zoom x y w h]   ->  .work/look/<name>.jpg
import { chrome } from './chrome.mjs'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const [name='sheet', only, zoom=1, x=0, y=0, w=1280, h=800] = process.argv.slice(2)
const data = file => 'data:image/png;base64,'+readFileSync('screenshots/'+file).toString('base64')
const files = readdirSync('screenshots').filter(f=>f.endsWith('.png')).sort()
const img = (file,width,left,top) => '<img src="'+data(file)+'" style="position:absolute;width:'+width+'px;left:'+left+'px;top:'+top+'px">'
mkdirSync('.work/look',{recursive:true})

await chrome(async({js,send,wait})=>{
  const size = only ? [w*zoom,h*zoom].map(Math.round) : [768,642]
  await send('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:1,mobile:false})
  const html = only ? img(only,1280*zoom,-x*zoom,-y*zoom) :
    img(files[0],768,0,0)+files.slice(1).map((f,i)=>img(f,253,i*257.5,484)).join('')
  await js('document.body.style.cssText="margin:0;background:#888;overflow:hidden";document.body.innerHTML='+JSON.stringify(html)+
    ';Promise.all([...document.images].map(i=>i.decode())).then(()=>true)')
  await wait(80)
  let bytes, quality = 80
  do {
    quality -= 6
    const {data:out} = await send('Page.captureScreenshot',{format:'jpeg',quality})
    bytes = Buffer.from(out,'base64')
  } while (bytes.length > 88000 && quality > 20)
  writeFileSync('.work/look/'+name+'.jpg',bytes)
  console.log('.work/look/'+name+'.jpg',size.join('x'),bytes.length,'bytes')
})
