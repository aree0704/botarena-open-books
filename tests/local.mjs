import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
import { chrome } from '../tools/chrome.mjs'

const port=String(26000+process.pid%10000)
const server=spawn(process.execPath,['serve.ts','--port',port])
try {
  await once(server.stdout,'data')
  await chrome(async({open,send,js,wait,shot})=>{
    await open('http://127.0.0.1:'+port+'/#developer?a=sprint&b=taktik&seed=1800&entry=18')
    const click=q=>js('document.querySelector('+JSON.stringify(q)+').click()')
    const act=name=>click('[data-act="'+name+'"]')
    const tab=n=>click('nav [data-page="'+n+'"]')
    const text=q=>js('document.querySelector('+JSON.stringify(q)+').textContent')
    async function files(paths) {
      const {root}=await send('DOM.getDocument')
      const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#module'})
      await send('DOM.setFileInputFiles',{nodeId,files:paths.map(p=>resolve(p))})
      const end=paths.at(-1).split('/').at(-1)
      for (let n=0;n<50;n++) {
        await wait(50)
        if((await text('#probeBot')).includes(end)) return
      }
      throw Error('Module failed to load '+end)
    }
    const names = ['parcel-x.js','parcel-y.js']
    await files(names.map(n=>'tests/'+n))
    const both=async q=>{
      const str=await text(q)
      for(const name of names) assert.ok(str.includes(name),q+' missing '+name)
    }
    await both('.loaded')
    await act('duelLocal')
    assert.deepEqual(await js('[...document.querySelectorAll(".side select")].map(s=>s.selectedOptions[0].textContent)'),names)
    await act('rerun')
    assert.match(await text('dialog'),/MATCH/)
    await act('close')
    await tab(2)
    await both('.ranks')
    assert.equal(await js('document.querySelectorAll("[data-pair]").length'),56)
    await tab(3)
    await both('h1')
    await both('.samples')
    await click('[data-diff]')
    await both('.split')
    await act('close')
    writeFileSync('/tmp/t1/custom.png',await shot('png',95,.6))
    await tab(4)
    const invalid=[
      ['throws.js','export default function bid(){throw Error()}',/invalid · exception/],
      ['text.js','export default () => "12"',/"12".*invalid · expected/],
      ['fraction.js','export default () => 10.25',/10.25.*invalid · fractional/],
      ['state.js','let calls=0; export default () => ++calls',/invalid/]
    ]
    for (const [name,source,pattern] of invalid) {
      const path='/tmp/t1/'+name
      writeFileSync(path,source)
      await files([path])
      assert.match(await text('#returned'),pattern)
    }
    await act('duelLocal')
    await act('rerun')
    assert.match(await text('dialog'),/MISMATCH.*State kept between calls/)
    console.log('OK · 2 local JS files in Arena, League and comparison · invalid exceptions, text, fractions · stateful MISMATCH')
  })
} finally { server.kill() }
