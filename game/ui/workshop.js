import { loadStrategy } from './developer.js'
import { escapeHTML } from './ruler.js'
import { face } from './dispatchers.js'

const $ = id=>document.getElementById(id)

export function workshop(s,engine,paint,toast) {
  function probe(run) {
    const form = $('probe')
    const args = ['size','ceiling','capacity','order'].map(n=>form.elements[n].valueAsNumber)
    const input = engine.visibleState(...args)
    $('visible').textContent = form.checkValidity()?JSON.stringify(input,null,2):'Enter values within the permitted ranges.'
    const output = $('returned')
    output.textContent = 'Run to inspect the bid'
    let mood = 'sealed'
    if (run && form.checkValidity()) {
      const offer = engine.sealedBid(engine.bot($('probeBot').value).bid,...args)
      const value = offer.reason==='exception'?'threw':JSON.stringify(offer.bid)
      const invalid = !['valid','pass'].includes(offer.reason)
      output.textContent='→ '+value+' · '+(invalid?'invalid · ':'')+offer.reason
      output.title=output.textContent
      mood = invalid ? 'lost' : offer.reason==='pass' ? 'pass' : 'win'
    }
    $('tester').innerHTML = face($('probeBot').value,0,mood,true)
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
    s.league=engine.league(s.archive)
    if(s.locals.length>=2) compareLocal()
    paint()
    toast(additions.map(b=>b.file).join(' + ')+' loaded · Arena, Leaderboard and Versions')
  }
  return {probe,compareLocal,register}
}
