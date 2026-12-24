// Everything before a commit: node tools/verify.mjs [quick]. First the shots, then tests and hand-ins side by side.
import { spawn } from 'node:child_process'
import { once } from 'node:events'

async function run(file,args=[]) {
  const [code] = await once(spawn(process.execPath,[file,...args],{stdio:'inherit'}),'exit')
  if (code) throw Error(file+' failed')
}

const port = String(12000+process.pid%6000)
const server = spawn(process.execPath,['serve.ts','--port',port])
try {
  await once(server.stdout,'data')
  await run('tools/shoot.mjs',[port])
} finally { server.kill() }
await Promise.all([run('tools/check.mjs',process.argv.slice(2)),run('tools/hand-in.mjs')])
