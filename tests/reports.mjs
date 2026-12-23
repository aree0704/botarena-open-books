import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const port=String(27000+process.pid%10000)
const server=spawn(process.execPath,['serve.ts','--port',port])
const width=Number(process.argv[2]||1280)
const group=Number(process.argv[3]||0)
try {
  await once(server.stdout,'data')
  await chrome(async({open,js,resize,wait,shot})=>{
    await resize(width,Math.round(width*.625))
    await open('http://127.0.0.1:'+port+'/#league')
    const click=q=>js('document.querySelector('+JSON.stringify(q)+').click()')
    for(const n of [6,8]) {
      const counts=await js(`[...document.querySelectorAll('[data-pair]')].map(cell=>{
        cell.click()
        const n=document.querySelectorAll('dialog [data-run]').length
        document.querySelector('dialog .close').click()
        return n
      })`)
      assert.equal(counts.length,n*(n-1))
      assert.ok(counts.every(count=>count===9))
      if(n===6) await click('[data-act=archive]')
    }
    await click('nav [data-page="3"]')
    await click('[data-act=configure]')
    assert.equal(await js('document.querySelectorAll(".audit").length'),27)
    await click('dialog .close')
    await click('[data-act=list]')
    const changes=await js('document.querySelectorAll("[data-diff]").length')
    assert.ok(changes>300)
    const chunk=Math.ceil(changes/4)
    const checked=await js(`(()=>{
      let count=0
      for(const el of [...document.querySelectorAll('[data-diff]')].slice(${group*chunk},${(group+1)*chunk})) {
        el.click()
        const modal=document.querySelector('dialog')
        const headline=()=>modal.querySelector('h2').textContent
        const origin=headline()
        if(modal.querySelectorAll('.ruler').length!==2) throw Error('Missing ruler')
        if(modal.scrollWidth>modal.clientWidth+1) throw Error('Horizontal overflow')
        const actions=()=>[...modal.querySelectorAll('[data-step]')]
        const target=actions()[3].disabled?0:3
        actions()[target].click()
        if(headline()===origin) throw Error('Stuck on '+origin)
        actions()[2].click()
        if(headline()!==origin) throw Error('Return failed')
        modal.querySelector('.close').click()
        count++
      }
      return count
    })()`)
    if(width===1280&&group===0) {
      await click('[data-diff]')
      await wait(250)
      writeFileSync('/tmp/t1/pair.png',await shot('png',95,.6))
    }
    console.log('Report checks',width,'86 pair cells × 9 seeds and',checked,'paired replays')
  })
} finally { server.kill() }
