import { spawn } from 'node:child_process'
import { globSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'

export async function chrome(run) {
  const root = process.cwd()+'/.work'
  mkdirSync(root,{ recursive:true })
  const dir = mkdtempSync(root+'/chrome-')
  const [bin] = globSync(homedir()+'/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell')
  const browser = spawn(bin, ['--no-sandbox','--disable-dev-shm-usage','--disable-gpu',
    '--user-data-dir='+dir,'--remote-debugging-port=0','about:blank'],
    {env:{HOME:dir,TMPDIR:dir,LANG:'en_US.UTF-8'}})
  const ended = once(browser,'exit')
  const timeout = setTimeout(()=>browser.kill('SIGKILL'),55000)
  try {
    let port
    for await (const chunk of browser.stderr) {
      port = String(chunk).match(/DevTools listening on ws:\/\/[^:]+:(\d+)/)?.[1]
      if (port) break
    }
    assert.ok(port,'Chrome failed to start')
    const [target] = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
    const socket = new WebSocket(target.webSocketDebuggerUrl)
    await once(socket,'open')
    let id = 0, origin
    const pending = new Map(), problems = []
    socket.onmessage = ({data}) => {
      const {id,result,error,method,params} = JSON.parse(data)
      if (id && pending.has(id)) {
        const {resolve,reject} = pending.get(id)
        pending.delete(id)
        error ? reject(Error(error.message)) : resolve(result)
      }
      if (method === 'Runtime.exceptionThrown') problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text)
      if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.push(params.args.map(a=>a.value))
      if (method === 'Log.entryAdded' && params.entry.level === 'error') problems.push(params.entry.text)
      if (method === 'Network.requestWillBeSent') {
        const url = new URL(params.request.url)
        if (url.protocol !== 'data:' && url.origin !== origin) problems.push(params.request.url)
      }
      if (method === 'Network.responseReceived' && params.response.status>=400) problems.push(params.response.url)
    }
    socket.onclose = () => {
      for (const request of pending.values()) request.reject(Error('Chrome disconnected'))
      pending.clear()
    }
    const send = (method,params={}) => new Promise((resolve,reject)=>{
      pending.set(++id,{resolve,reject})
      socket.send(JSON.stringify({id,method,params}))
    })
    async function js(expression) {
      const {result,exceptionDetails} = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
      if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text)
      return result.value
    }
    const resize = (width=1280,height=800,deviceScaleFactor=1) =>
      send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
    async function open(url) {
      origin = new URL(url).origin
      const {errorText} = await send('Page.navigate',{url})
      if (errorText) throw Error(errorText)
      for (let i=0;i<100;i++) {
        if (await js('document.readyState === "complete" && !!document.querySelector("nav")')) break
        await wait(20)
      }
      await js('document.fonts.ready.then(()=>true)')
      await wait(60)
      assert.ok(await js('!!document.querySelector("nav")'),JSON.stringify(problems))
    }
    async function shot(format='png',quality=95,scale=1) {
      const {data} = await send('Page.captureScreenshot',{format,quality,clip:{x:0,y:0,width:1280,height:800,scale}})
      return Buffer.from(data,'base64')
    }
    for (const domain of ['Page','Runtime','Network','Log']) await send(domain+'.enable')
    await resize()
    await run({js,send,open,resize,shot,problems,wait})
    assert.deepEqual(problems,[])
    socket.close()
  } finally {
    browser.kill()
    await ended
    clearTimeout(timeout)
    rmSync(dir,{recursive:true,force:true,maxRetries:3})
  }
}
