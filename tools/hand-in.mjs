// Two hand-ins into fresh folders must hold identical bytes. Prints the start of the outline a judge reads.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'

const outs = ['out','.work/out2']
mkdirSync('.work',{recursive:true})
const digests = await Promise.all(outs.map(async out=>{
  // main.ts copies and never deletes, so a generated folder from an earlier run would keep old files.
  rmSync(out,{recursive:true,force:true})
  const [code] = await once(spawn(process.execPath,['main.ts'],{stdio:'inherit',env:{MAKEFUN_OUTPUT_DIR:out}}),'exit')
  if (code) throw Error('main.ts exited with '+code)
  return readdirSync(out,{recursive:true}).sort().filter(p=>statSync(out+'/'+p).isFile())
    .map(p=>p+' '+createHash('sha256').update(readFileSync(out+'/'+p)).digest('hex'))
}))
const different = digests[0].filter((entry,i)=>entry!==digests[1][i])
if (different.length || digests[0].length!==digests[1].length) throw Error('Hand-ins differ: '+different.join(', '))

const dossier = JSON.parse(readFileSync('out/dossier.json','utf8'))
console.log('Identical hand-ins:',digests[0].length,'files · dossier',statSync('out/dossier.json').size,'bytes')
for (const block of dossier.text.split('\n### ').slice(1,12)) {
  const first = block.match(/^(?:export )?(?:async )?(?:function|const|class) .*/m)?.[0]||''
  console.log(block.split('\n')[0],first.slice(0,76))
}
