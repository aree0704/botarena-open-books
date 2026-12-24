import { face } from './dispatchers.js'
import { bidLabel, escapeHTML, pad, priceRuler, to, valid } from './ruler.js'
import { botMenu } from './arena.js'
import { codeThatChanged, changedLines } from '../versions/code-that-changed.js'

const signed = n => n>0?'+'+n:n<0?'−'+-n:'0'
const position = i => i===null?'none':'P'+(i<30?1:2)+' #'+pad(i%30+1)
const label = bot => bot.name+(bot.version===2?' v2':'')
const subjectFirst = row => row.playing===1?row.bids:[...row.bids].reverse()
const earned = row => row.winner===row.playing ? row.gain : 0

function result(row,s) {
  const who = row.winner===null?'Nobody':s.name(row.bids[row.winner-1].id)
  return '<span class="diff"><b>'+subjectFirst(row).map(bidLabel).join(' / ')+'</b><span>'+who+' +'+row.gain+'</span></span>'
}

function highlights(changes,rows) {
  const picked=[]
  for (const row of rows) {
    const candidates=changes.filter(c=>c.run.opp===row.opp)
    const score=({run,index})=>{
      const [a,b]=run.logs.map(log=>log.entries[index])
      return (a.winner!==b.winner && a.winner && b.winner ? 4 : 0)+
        [...a.bids,...b.bids].filter(valid).length
    }
    const best=candidates.sort((a,b)=>score(b)-score(a))[0]
    if (best) picked.push(best)
  }
  return [...picked,...changes.filter(c=>!picked.includes(c))].slice(0,3)
}

// All orders against one rival: a row for each seed, a column for each of the 60 orders.
function orderMap(stats,changes) {
  const w=8, h=10
  const cells=changes.filter(c=>c.run.opp===stats.opp).map(({run,index,i})=>{
    const [a,b]=run.logs.map(log=>earned(log.entries[index]))
    const kind=b>a?'more':b<a?'less':'same'
    const x=index*w+(index>29?6:0), y=stats.runs.indexOf(run)*h
    return '<rect class="'+kind+'" data-diff="'+i+'" x="'+x+'" y="'+y+'" width="'+(w-1)+'" height="'+(h-1)+'"><title>Seed '+run.seed+' · '+position(index)+' · '+signed(b-a)+' points</title></rect>'
  }).join('')
  const height=stats.runs.length*h
  const field=x=>'<rect x="'+x+'" y="0" width="'+(30*w-1)+'" height="'+(height-1)+'" fill="url(#cells)"/>'
  return '<svg class="map" viewBox="0 0 '+(60*w+5)+' '+(height-1)+'" role="img" aria-label="Changed orders against '+stats.opp.name+'">'+
    '<defs><pattern id="cells" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse"><rect width="'+(w-1)+'" height="'+(h-1)+'" fill="#dfe4ea"/></pattern></defs>'+
    field(0)+'<g transform="translate('+(30*w+6)+' 0)">'+field(0)+'</g>'+cells+'</svg>'
}

function verdict(row) {
  const [own,rival]=subjectFirst(row)
  const word=row.winner===row.playing?'WON':row.winner?'LOST':'OPEN'
  return '<span class="verdict '+word.toLowerCase()+'">'+word+'<small>'+(valid(own)?'BID '+bidLabel(own):bidLabel(own))+' <u>VS '+bidLabel(rival)+'</u></small></span>'
}

function rivalRow({run,index,i},s,changes) {
  const stats=s.comparison.rows.find(row=>row.opp===run.opp)
  return '<div class="sample"><button data-diff="'+i+'"><span class="rival">'+face(run.opp.id,0,'head',true)+'<span>'+run.opp.name+
    '<small>'+stats.scores.join(to)+'</small></span></span><b class="gain">'+signed(stats.diff)+'</b>'+
    '<span class="where">'+position(index)+'<small>SEED '+run.seed+'</small></span>'+
    run.logs.map(log=>verdict(log.entries[index])).join('<strong>'+to+'</strong>')+'</button>'+orderMap(stats,changes)+'</div>'
}

function table(changes,s) {
  return '<div class="changes"><div><span>SEED / OPPONENT</span><span>ORDER</span><span>BEFORE / RIVAL</span><span></span><span>AFTER / RIVAL</span><span>FIRST BID SPLIT</span></div>'+
    changes.map(({run,index,i})=>
    '<button data-diff="'+i+'"><span>'+run.seed+' · '+run.opp.name+'</span><b>'+position(index)+'</b>'+result(run.logs[0].entries[index],s)+'<strong>→</strong>'+
    result(run.logs[1].entries[index],s)+'<span>'+position(run.firstBid)+'　↗</span></button>').join('')+'</div>'
}

const codeLine = ({mark,text}) => '<code class="'+({'+':'added','-':'removed'}[mark]||'kept')+'">'+(mark==='-'?'−':mark)+' '+escapeHTML(text.trim())+'</code>'

function codePanel({x,y}) {
  const lines=changedLines(codeThatChanged(x.bid,y.bid))
  return '<button class="code" data-act="code" title="Show both versions in full"><b>THE CODE<br>THAT CHANGED</b><span>'+
    (lines.length?lines.map(codeLine).join(''):'<code class="kept">  Both files hold the same code</code>')+'</span></button>'
}

export function fullCode(s) {
  const {x,y}=s.comparison
  return '<h2>'+label(x)+' → '+label(y)+'</h2><p>The strategies as they are loaded in this page. Green lines are new, red lines are gone.</p><pre class="source">'+
    codeThatChanged(x.bid,y.bid).map(({mark,text})=>'<span class="'+({'+':'added','-':'removed'}[mark]||'kept')+'">'+(mark==='-'?'−':mark)+' '+escapeHTML(text)+'</span>').join('\n')+'</pre>'
}

export function versions(s) {
  const { x,y,delta,totals,rows,changed,seeds,count } = s.comparison
  const family = y.id+'1'===x.id
  const numbered=changed.map(({run,index},i)=>({run,index,i}))
  const changes=numbered.filter(({run})=>!s.filter||run.opp.id===s.filter)
  const title=family?y.name+' v1 → v2':x.name+' → '+y.name
  const summary=delta===0?'NO CHANGE':delta>0?'POINTS MORE':'POINTS LESS'
  return '<div class="heading study"><h1 class="'+(title.length>18?'wideName':'')+'">'+title.replace(' → ',to)+'</h1>'+
    '<section><small>TOTAL OVER '+seeds.length*rows.length+' DUELS</small><strong>'+totals.join(to)+'</strong></section>'+
    '<section class="delta '+(delta<0?'down':'')+'"><b>'+signed(delta)+'</b><small>'+summary+'</small></section></div>'+
    codePanel(s.comparison)+
    '<div class="changeTitle"><h2>'+changes.length+' CHANGED ORDERS</h2><b>OF '+count+' · SAME '+seeds.length+' SEEDS · SAME '+rows.length+' OPPONENTS</b><button data-act="configure">VERSIONS</button><button data-act="list">'+(s.list?'HIGHLIGHTS':'LIST ALL')+'</button></div>'+
    (s.list?'<div class="filters">'+rows.map(r=>'<button data-filter="'+r.opp.id+'" aria-pressed="'+(s.filter===r.opp.id)+'">'+r.opp.name+' '+r.scores.join(' → ')+' · '+signed(r.diff)+' · '+r.wins[0]+'W '+r.draws[0]+'D → '+r.wins[1]+'W '+r.draws[1]+'D</button>').join('')+'</div>':'')+
    (!changes.length?'<div class="samples"><p>Same winner and points on every order. Choose another version or rival.</p></div>':s.list?table(changes,s):
    '<div class="samples"><div class="legend"><span>OPPONENT · POINTS</span><span>ONE CHANGED ORDER · '+label(x)+' → '+label(y)+'</span><span>'+seeds.length+' SEEDS × 60 <i class="more"></i>MORE <i class="less"></i>FEWER <i class="same"></i>RIVAL’S</span></div>'+
    highlights([...changes],rows).map(c=>rivalRow(c,s,numbered)).join('')+'</div>')+
    '<div class="interface"><code>bid({size, ceiling, capacity, order, left}) → integer | null</code><button data-act="local">LOAD YOUR .JS</button><button data-act="export" title="Active duel · seed '+s.log.seed+'">EXPORT LOG</button><button data-act="import">IMPORT LOG</button></div>'
}

export function configure(s) {
  const {x,y,rows,seeds}=s.comparison
  return '<h2>Compare strategies</h2><form id="config"><label>Before '+botMenu(s,x.id,'before','Before')+'</label><label>After '+botMenu(s,y.id,'after','After')+'</label><p>Choose three different opponents</p>'+
    rows.map(({opp},i)=>botMenu(s,opp.id,'opp'+i,'Opponent '+(i+1))).join('')+
    '<p>Fixed seeds · '+seeds.join(', ')+'</p><button>COMPARE</button></form>'+
    '<details><summary>First differences across all '+rows.length*seeds.length+' duels</summary>'+
    '<p>Seed / rival · first different bid · first capacity split · changed results</p>'+
    rows.map(({runs})=>runs.map(run=>'<div class="audit">'+run.seed+' / '+run.opp.name+' · '+position(run.firstBid)+' · '+position(run.firstCapacity)+' · '+run.changes.length+'</div>').join('')).join('')+'</details>'
}

export function split(s,i,step) {
  const {run,index} = s.comparison.changed[i]
  const at=step??index
  return '<h2>'+run.opp.name+' · SEED '+run.seed+' · '+position(at)+'</h2>'+
    '<p>First bid difference '+position(run.firstBid)+'　 /　 First capacity difference '+position(run.firstCapacity)+'. Later offers can depend on earlier wins.</p>'+
    '<div class="split">'+run.logs.map((log,j)=>{
      const row = log.entries[at]
      const title=label(j?s.comparison.y:s.comparison.x)
      return '<section><h2>'+(j?'After':'Before')+' · '+title+'</h2>'+priceRuler(row,false,'diff'+j)+
        row.bids.map((b,k)=>'<p>Seat '+(k+1)+' · '+(b.id===log.bots[0]?title:s.name(b.id))+' · '+b.before+' → '+b.capacity+' left · '+b.total+' pts</p>').join('')+
        '<b>'+(row.winner?s.name(row.bids[row.winner-1].id)+' earned '+row.gain:'Unassigned')+'</b>　<button data-run="'+[...log.bots,log.seed,at].join(',')+'">REPLAY ↗</button></section>'
    }).join('')+'</div><div class="pairControls">'+
    [[at-1,'◀ Prev'],[run.firstBid,'First bid split'],[index,'Changed order'],[at+1,'Next ▶']].map(([n,text])=>
      '<button data-step="'+i+','+n+'" '+(n===null||n<0||n>59||n===at?'disabled':'')+'>'+text+'</button>').join('')+'</div>'
}
