// Runs every test side by side, two browsers at most: node tools/check.mjs [quick]
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const engine = [['tests/engine.mjs'],['tests/what-if.mjs'],['tests/totals.mjs'],['tests/code-diff.mjs']]
const quick = [['tests/sweep.mjs','2701'],['tests/scene.mjs'],['tests/clear-screens.mjs'],['tests/rule-check.mjs'],['tests/experiment.mjs'],['tests/local.mjs'],['tests/browser.mjs']]
// The longest jobs start first so that both lanes end together.
const full = [['tests/playback.mjs','2701'],['tests/playback.mjs','1800'],...quick,['tests/sweep.mjs','1800','1000'],['tests/sweep.mjs','2701','1920'],
  ...[0,1,2,3].map(group=>['tests/reports.mjs','1280',String(group)])]
const jobs = process.argv[2]==='quick' ? quick : full
const failed = []

async function run(args) {
  const started = performance.now()
  const child = spawn(process.execPath,args)
  let text = ''
  child.stdout.on('data',data=>text+=data)
  child.stderr.on('data',data=>text+=data)
  const [code] = await once(child,'exit')
  const lines = text.trim().split('\n')
  console.log((code?'FAIL ':'ok   ')+args.join(' ')+' · '+((performance.now()-started)/1000).toFixed(1)+' s · '+(code?text.slice(0,1500):lines.at(-1).slice(0,190)))
  if (code) failed.push(args.join(' '))
}
async function lane(queue) {
  while (queue.length) await run(queue.shift())
}

const port = String(19000+process.pid%7000)
const server = spawn(process.execPath,['serve.ts','--port',port])
try {
  await once(server.stdout,'data')
  const queue = jobs.map(args=>args[0]==='tests/browser.mjs'?[...args,port]:args)
  await Promise.all([lane([...engine]),lane(queue),lane(queue)])
} finally { server.kill() }
console.log(failed.length ? failed.length+' FAILED: '+failed.join(', ') : 'All '+(engine.length+jobs.length)+' checks passed')
process.exitCode = failed.length ? 1 : 0
