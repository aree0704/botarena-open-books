import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const port=String(29000+process.pid%10000)
const server=spawn(process.execPath,['serve.ts','--port',port])
try {
  await once(server.stdout,'data')
  await chrome(async({open,resize,js,send,wait})=>{
    const url='http://127.0.0.1:'+port+'/'
    const click=q=>js('document.querySelector('+JSON.stringify(q)+').click()')
    const act=a=>click('[data-act="'+a+'"]')
    const text=q=>js('document.querySelector('+JSON.stringify(q)+').textContent')
    await open(url)
    await act('help')
    assert.match(await text('dialog'),/HOME \/ END/)
    await act('close')
    for(const n of [2,3]){
      await click('.highlights [data-page="'+n+'"]')
      assert.equal(await js('document.body.dataset.screen'),n===2?'league':'versions')
      await click('nav [data-page="0"]')
    }
    await open(url+'#replay?a=sprint&b=taktik&seed=2701&entry=47')
    await act('what')
    await js('document.querySelector("#experiment [name=offer]").value="8"')
    await click('#experiment button[value=bid]')
    assert.match(await text('.trial'),/158–164 → 165–158/)
    assert.match(await text('.trial'),/5ee9473a/)
    assert.match(await text('.proofbar'),/4b449354.*4b449354.*MATCH/)
    for(const width of [1000,1280,1920]){
      await resize(width,width*0.625)
      await wait(60)
      assert.ok(await js(`document.documentElement.scrollWidth<=innerWidth+1 &&
        document.querySelector('.review .running').getBoundingClientRect().bottom<=document.querySelector('.toolbar').getBoundingClientRect().top &&
        document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1`))
    }
    const link=await js('location.href')
    assert.match(link,/seat=2&bid=8/)
    await act('effects')
    assert.match(await text('dialog'),/Order 20.*20 \(valid\).*16 \(valid\)/)
    await click('dialog [data-act=restore]')
    assert.equal(await js('!!document.querySelector(".trial")'),false)
    assert.match(await text('.proofbar'),/4b449354/)
    await act('what')
    await click('#experiment input[value="1"]')
    await click('#experiment button[value=pass]')
    assert.match(await text('.trial'),/Taktik passes/)
    await act('restore')
    await act('what')
    await js('document.querySelector("#experiment [name=offer]").value="1"')
    await click('#experiment button[value=bid]')
    assert.match(await text('.trial'),/at or below cost/)
    await open(link)
    assert.match(await text('.trial'),/5ee9473a/)
    console.log('OK · shortcuts, both cover links, WHAT IF at three widths, order 20, reset, pass, invalid, shared link')
  })
} finally { server.kill() }
