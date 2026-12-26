import { arena } from './arena.js'
import { replay, proofDetails } from './replay.js'
import { leaderboard, pairDetails } from './league.js'
import { versions, configure, split, fullCode } from './versions.js'
import { developer, template } from './developer.js'
import { workshop } from './workshop.js'
import { escapeHTML } from './ruler.js'
import { frame, help } from './frame.js'
import { ruleDetails } from './rule-check.js'
import { editBid, effects, tryBid } from './what-if.js'

const $ = id => document.getElementById(id)
const screens = [arena,replay,leaderboard,versions,developer]
const paths = ['arena','replay','league','versions','developer']
const modal = $('modal')
let timer, notice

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
  const {probe,compareLocal,register}=workshop(s,engine,paint,toast)
  function link(page) {
    const [a,b] = s.log.bots
    const params=new URLSearchParams({a,b,seed:s.log.seed,entry:s.cursor+1})
    if(page===1 && s.trial) {
      params.set('seat',s.trial.seat)
      params.set('bid',s.trial.bid??'pass')
    }
    return '#'+paths[page]+'?'+params
  }
  function paint() {
    const focus = document.activeElement
    const selector = ['act','page','go'].find(k=>focus?.dataset[k])
    document.body.dataset.screen = paths[s.page]
    document.body.classList.toggle('custom',s.locals.length>0)
    $('app').innerHTML = frame(s,screens[s.page](s))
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
    Object.assign(s,{cursor:Math.max(0,Math.min(s.log.entries.length-1,cursor)),page,sealed,trial:null})
    paint()
  }
  function load(log,cursor=0,page=s.page,imported=false) {
    if (log.bots.some(id=>!engine.bot(id))) throw Error('Unknown bot. Load the matching local module first.')
    Object.assign(s,{log,imported,proof:engine.verify(log),rules:engine.checkRules(log),turn:engine.turningPoint(log)})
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
      if (name==='replay' && p.has('bid')) {
        tryBid(s,p.get('seat'),p.get('bid'))
        paint()
      }
    } catch(e) { paint(); error(e) }
  }
  function tick() {
    s.trial=null
    if (!s.sealed) s.cursor = (s.cursor+1)%60
    s.sealed = !s.sealed
    if (!s.sealed && s.cursor===59) pause()
    paint()
    if (s.running) timer = setTimeout(tick,(s.sealed?480:1280)/s.speed)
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
    if (act==='help') { pause(); paint(); show(help()) }
    if (act==='what') {
      pause()
      s.sealed=false
      paint()
      show(editBid(s))
    }
    if (act==='card') { s.card=!s.card; paint() }
    if (act==='effects') show(effects(s))
    if (act==='restore') go()
    if (act==='proof' || act==='rerun') {
      pause()
      if (act==='rerun') s.proof=engine.verify(s.log)
      paint()
      show(proofDetails(s))
    }
    if (act==='rules') {
      pause()
      paint()
      show(ruleDetails(s.page===1&&s.trial&&!s.card?s.trial.rules:s.rules))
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
    if (act==='archive') { s.archive=!s.archive; s.league=engine.league(s.archive); paint() }
    if (act==='list') { s.list=!s.list; s.filter=null; paint() }
    if (act==='configure') show(configure(s))
    if (act==='code') show(fullCode(s))
  }
  document.addEventListener('click',event=>{
    const d = event.target.closest('button,[data-go],[data-diff]')?.dataset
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
      if (d.filter) {
        s.filter=s.list && s.filter===d.filter?null:d.filter
        s.list=true
        paint()
      }
    } catch(e) { error(e) }
  })
  document.addEventListener('submit',event=>{
    event.preventDefault()
    try {
      const id=event.target.id
      if (id==='experiment') {
        const fields=new FormData(event.target)
        tryBid(s,fields.get('seat'),event.submitter?.value==='pass'?'pass':fields.get('offer'))
        modal.close()
        paint()
      }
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
    if (e.key==='?') return action('help')
    if (/^[1-5]$/.test(e.key)) return go(s.cursor,Number(e.key)-1)
    if (s.page>1) return
    const act = {' ':'play',ArrowRight:'next',ArrowLeft:'back',Home:'start',End:'end'}[e.key]
    if (act) { e.preventDefault(); action(act) }
  })
  addEventListener('hashchange',route)
  route()
}
