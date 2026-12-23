import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'

const port=String(18000+process.pid%10000)
const server=spawn(process.execPath,['serve.ts','--port',port])
async function run(file,build=false) {
  const child=spawn(process.execPath,[file,port],{stdio:'inherit',env:build?{MAKEFUN_OUTPUT_DIR:'out'}:undefined})
  const [code] = await once(child,'exit')
  assert.equal(code,0,file)
}
function digest() {
  const list=readdirSync('out',{recursive:true}).sort()
  return list.filter(p=>statSync('out/'+p).isFile()).map(p=>[p,createHash('sha256').update(readFileSync('out/'+p)).digest('hex')])
}
try {
  await once(server.stdout,'data')
  await Promise.all([run('tests/engine.mjs'),run('tools/shoot.mjs')])
  await run('tests/browser.mjs')
  await run('main.ts',true)
  const files=digest()
  await run('main.ts',true)
  assert.deepEqual(digest(),files)
  const dossier=JSON.parse(readFileSync('out/dossier.json','utf8'))
  console.log('Identical outputs:',files.length,'files · dossier',statSync('out/dossier.json').size,'bytes')
  for(const block of dossier.text.split('\n### ').slice(1,11)){
    const first=block.match(/^(?:export )?(?:async )?(?:function|const|class) .*/m)?.[0]||''
    console.log(block.split('\n')[0],first.slice(0,76))
  }
} finally {
  server.kill()
}
