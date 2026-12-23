import { arena } from './arena.js'
import { replay, proofDetails } from './replay.js'
import { leaderboard, pairDetails } from './league.js'
import { versions, configure, split } from './versions.js'
import { developer, template, loadStrategy } from './developer.js'
import { escapeHTML } from './ruler.js'

const $ = id => document.getElementById(id)
const screens = [arena,replay,leaderboard,versions,developer]
const labels = ['Arena','Replay','Leaderboard','Versions','Developer']
const paths = ['arena','replay','league','versions','developer']
const modal = $('modal')
let timer, notice

function header(page) {
  return '<header><div class="brand"><i></i>BOTARENA</div><span>SEALED BIDS,<br>OPEN BOOKS.</span><nav>'+
    labels.map((label,i)=>'<button aria-current="'+(page===i)+'" data-page="'+i+'"><small>'+(i+1)+'</small>'+label+'</button>').join('')+'</nav></header>'
}
function toast(message) {
  clearTimeout(notice)
  $('toast').textContent = message
  $('toast').hidden = false
  notice = setTimeout(()=>$('toast').hidden=true,3600)
}
function show(html) {
  modal.innerHTML = '<button class="close" data-act="close" aria-label="Close">×</button>'+html+'<p id="dialogError" role="alert"></p>'
  if (!modal.open) modal.showModal()
}
function error(e) {
  if (modal.open) $('dialogError').textContent = e.message
  else show('<h2>Unable to continue</h2><p>'+escapeHTML(e.message)+'</p>')
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copied')
  } catch {
    show('<h2>Copy manually</h2><textarea readonly>'+escapeHTML(text)+'</textarea>')
    modal.querySelector('textarea').select()
  }
}
function resize() {
  document.body.style.zoom = Math.min(document.documentElement.clientWidth/1280,1.5)
}

export function start(s, engine) {
  resize()
  addEventListener('resize',resize)
  s.locals=[]
  s.localLeague=()=>engine.league(s.archive)
  function link(page) {
    const [a,b] = s.log.bots
    return '#'+paths[page]+'?'+new URLSearchParams({a,b,seed:s.log.seed,entry:s.cursor+1})
  }
  function paint() {
    const focus = document.activeElement
    const selector = ['act','page','go'].find(k=>focus?.dataset[k])
    document.body.dataset.screen = paths[s.page]
    document.body.classList.toggle('custom',s.locals.length>0)
    $('app').innerHTML = header(s.page)+screens[s.page](s)+
      '<footer><span>SPACE PLAY　← → STEP　HOME / END　1–5 SCREENS</span><span>'+s.log.entries.length/2+' ORDERS × 2 PLAYINGS　 /　 '+s.league.games.length+' LEAGUE DUELS　 /　 '+s.comparison.count+' ORDERS COMPARED</span></footer>'
    if (s.page===4) probe(true)
    if (selector) document.querySelector('[data-'+selector+'="'+focus.dataset[selector]+'"]')?.focus({preventScroll:true})
    else if (focus?.id) $(focus.id)?.focus({preventScroll:true})
    if (!s.imported) history.replaceState(null,'',link(s.page))
    resize()
  }
  function pause() {
    clearTimeout(timer)
    s.running = false
  }
  function go(cursor=s.cursor,page=s.page,sealed=false) {
    pause()
    if (modal.open) modal.close()
    if (page!==s.page) scrollTo(0,0)
    Object.assign(s,{cursor:Math.max(0,Math.min(59,cursor)),page,sealed})
    paint()
  }
  function load(log,cursor=0,page=s.page,imported=false) {
    if (log.bots.some(id=>!engine.bot(id))) throw Error('Unknown bot. Load the matching local module first.')
    Object.assign(s,{log,imported,proof:engine.verify(log),turn:engine.turningPoint(log)})
    go(cursor,page)
  }
  function duel(a,b,seed,cursor=0,page=s.page) {
    if (!/^\d{1,6}$/.test(seed)) throw Error('Seed must have one to six digits.')
    load(engine.run(Number(seed),engine.bot(a),engine.bot(b)),cursor,page)
  }
  function route() {
    if (!location.hash) return paint()
    try {
      const [name,q] = location.hash.slice(1).split('?')
      const p = new URLSearchParams(q)
      const n = Number(p.get('entry')??1)
      if (!Number.isInteger(n) || n<1 || n>60) throw Error('Entry must be from 1 to 60.')
      duel(p.get('a')??s.log.bots[0],p.get('b')??s.log.bots[1],p.get('seed')??s.log.seed,n-1,Math.max(0,paths.indexOf(name)))
    } catch(e) { paint(); error(e) }
  }
  function tick() {
    if (!s.sealed) s.cursor = (s.cursor+1)%60
    s.sealed = !s.sealed
    if (!s.sealed && s.cursor===59) pause()
    paint()
    if (s.running) timer = setTimeout(tick,(s.sealed?480:1280)/s.speed)
  }
  function probe(run) {
    const form = $('probe')
    const args = ['size','ceiling','capacity','order'].map(n=>form.elements[n].valueAsNumber)
    const input = engine.visibleState(...args)
    $('visible').textContent = form.checkValidity()?JSON.stringify(input,null,2):'Enter values within the permitted ranges.'
    const output = $('returned')
    output.textContent = 'Run to inspect the bid'
    if (run && form.checkValidity()) {
      const offer = engine.sealedBid(engine.bot($('probeBot').value).bid,...args)
      const value = offer.reason==='exception'?'threw':JSON.stringify(offer.bid)
      const invalid = !['valid','pass'].includes(offer.reason)
      output.textContent='→ '+value+' · '+(invalid?'invalid · ':'')+offer.reason
      output.title=output.textContent
    }
  }
  function compareLocal() {
    const [x,y]=s.locals.slice(-2)
    s.comparison=engine.compare(x.id,y.id,['sprint','marge','zufall'])
    s.list=false
    s.filter=null
  }
  async function register(files) {
    const additions=[]
    for (const file of files) {
      const bid=await loadStrategy(file)
      const id='local-'+engine.hash([file.name,await file.text()]).slice(0,16)
      if (engine.bot(id)||additions.some(b=>b.id===id)) continue
      const duplicate=[...s.locals,...additions].some(b=>b.file===file.name)
      const display=file.name+(duplicate?' '+id.slice(6,10):'')
      additions.push({id,name:escapeHTML(display),file:file.name,bid,idea:'Local · '+display})
    }
    if (!additions.length) return toast('Already loaded')
    s.bots.push(...additions)
    s.locals.push(...additions)
    s.local=s.locals.at(-1).id
    s.league=s.localLeague()
    if(s.locals.length>=2) compareLocal()
    paint()
    toast(additions.map(b=>b.file).join(' + ')+' loaded · Arena, Leaderboard and Versions')
  }
  function action(act) {
    if (act==='play') {
      if (s.running) { pause(); paint() }
      else { s.running=true; tick() }
    }
    if (act==='back') go(s.cursor-1)
    if (act==='next') go(s.cursor+Number(!s.sealed))
    if (act==='start') go(0)
    if (act==='end') go(59)
    if (act==='turn') s.turn===null?toast('The score was level throughout.'):go(s.turn,1)
    if (act==='close') modal.close()
    if (act==='proof' || act==='rerun') {
      pause()
      if (act==='rerun') s.proof=engine.verify(s.log)
      paint()
      show(proofDetails(s))
    }
    if (act==='link') {
      if (s.imported&&!s.proof.match) return toast('This edit needs a JSON export to preserve it.')
      copy(location.href.split('#')[0]+link(1))
    }
    if (act==='template') copy(template)
    if (act==='import') $('json').click()
    if (act==='local') $('module').click()
    if (act==='duelLocal') duel(...s.locals.slice(-2).map(b=>b.id),s.log.seed,0,0)
    if (act==='compareLocal') { compareLocal(); go(s.cursor,3) }
    if (act==='export') {
      const anchor = document.createElement('a')
      anchor.href = URL.createObjectURL(new Blob([engine.exportLog(s.log)],{type:'application/json'}))
      anchor.download='duel-'+s.log.seed+'-'+s.proof.original.slice(0,8)+'.json'
      anchor.click()
      setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)
    }
    if (act==='archive') { s.archive=!s.archive; s.league=s.localLeague(); paint() }
    if (act==='list') { s.list=!s.list; s.filter=null; paint() }
    if (act==='configure') show(configure(s))
  }
  document.addEventListener('click',event=>{
    const d = event.target.closest('button')?.dataset
    if (!d) return
    try {
      if (d.page) go(s.cursor,+d.page)
      if (d.go) go(+d.go,s.page)
      if (d.act) action(d.act)
      if (d.pair) show(pairDetails(s,d.pair))
      if (d.run) {
        const [a,b,seed,n] = d.run.split(',')
        duel(a,b,seed,+n,1)
      }
      if (d.diff) show(split(s,+d.diff))
      if (d.filter) { s.filter=s.filter===d.filter?null:d.filter; paint() }
    } catch(e) { error(e) }
  })
  document.addEventListener('submit',event=>{
    event.preventDefault()
    try {
      const id=event.target.id
      if (id==='seedForm') duel(...s.log.bots,$('seed').value)
      if (id==='probe') probe(true)
      if (id==='config') {
        const [x,y,...opp] = Array.from(event.target.querySelectorAll('select'),el=>el.value)
        if (new Set([x,y,...opp]).size!==5) throw Error('Pick five distinct strategies.')
        s.comparison=engine.compare(x,y,opp)
        s.list=false
        s.filter=null
        go()
      }
    } catch(e) { error(e) }
  })
  document.addEventListener('input',event=>{
    if (event.target.form?.id==='probe') probe(false)
  })
  document.addEventListener('change',async event=>{
    const el=event.target, id=el.id
    try {
      if (id==='speed') s.speed=+el.value
      if (id==='scrub') go(+el.value)
      if (/^bot[01]$/.test(id)) {
        const bots=[...s.log.bots]
        const slot=+id[3]
        if (bots.includes(el.value)) bots.reverse()
        else bots[slot]=el.value
        duel(...bots,s.log.seed)
      }
      if (id==='probeBot') probe(true)
      const files=Array.from(el.files||[])
      if (!files.length) return
      el.value=''
      if (id==='json') {
        if (files[0].size>500000) throw Error('Select a log under 500 KB.')
        load(engine.importLog(await files[0].text()),0,1,true)
        go(Math.max(0,s.proof.first))
        show(proofDetails(s))
      }
      if (id==='module') await register(files)
    } catch(e) { error(e) }
  })
  document.addEventListener('keydown',e=>{
    if (modal.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea')) return
    if (/^[1-5]$/.test(e.key)) return go(s.cursor,Number(e.key)-1)
    if (s.page>1) return
    const act = {' ':'play',ArrowRight:'next',ArrowLeft:'back',Home:'start',End:'end'}[e.key]
    if (act) { e.preventDefault(); action(act) }
  })
  addEventListener('hashchange',route)
  route()
}
