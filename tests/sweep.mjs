import { chrome } from '../tools/chrome.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const port = String(31000+process.pid%10000)
const server=spawn(process.execPath,['serve.ts','--port',port])
const base='http://127.0.0.1:'+port+'/'
const pairs=[['sprint','taktik'],['sparfuchs','zufall'],['taktik1','sprint1'],['marge','kante']]
const seed=Number(process.argv[2] || 1800)
const width=Number(process.argv[3] || 1280)
try {
  await once(server.stdout,'data')
  await chrome(async({js,resize,open})=>{
    await resize(width,Math.round(width*.625))
    let count=0
    const failures=[]
    for (const [a,b] of pairs) {
      await open(base+'#arena?a='+a+'&b='+b+'&seed='+seed+'&entry=1')
      for (const page of [0,1]) {
        const result=await js(`(()=>{
          document.querySelector('nav [data-page="${page}"]').click()
          const failures=[]
          for(let i=0;i<60;i++) {
            document.querySelector('.book [data-go="'+i+'"]').click()
            const select=q=>document.querySelector(q)
            const toolbar=select('.toolbar').getBoundingClientRect()
            const inspect=q=>Array.from(document.querySelectorAll(q)).forEach(el=>{
              if(el.scrollHeight>el.clientHeight+4 || el.scrollWidth>el.clientWidth+3)
                failures.push([i,el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
            })
            inspect('.side,.why,.ticket,.meta,.toolbar,.book,.trackLabel,.driver,.running,.review,.proofbar,.outcome')
            const edge=select('.why')||select('.side')
            if(edge.getBoundingClientRect().bottom>toolbar.top+1) failures.push([i,'overlap'])
            if(select('.result')&&select('.result').getBoundingClientRect().bottom>select('.ticket').getBoundingClientRect().bottom) failures.push([i,'stamp'])
            if(!select('.book [data-go="'+i+'"][aria-current=true]')) failures.push([i,'cursor'])
          }
          return failures
        })()`)
        count+=60
        if (result.length) failures.push([a,b,page,result.length,result.slice(0,4)])
      }
    }
    console.log('Layout sweep',seed,width,count,'states · failures',JSON.stringify(failures))
    assert.equal(failures.length,0)
  })
} finally { server.kill() }
