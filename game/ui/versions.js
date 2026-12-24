import { face, paints } from './dispatchers.js'
import { bidLabel, pad, priceRuler, valid } from './ruler.js'
import { botMenu } from './arena.js'

const signed = n => n>0?'+'+n:String(n)
const position = i => i===null?'none':'P'+(i<30?1:2)+' #'+pad(i%30+1)
const label = bot => bot.name+(bot.version===2?' v2':'')
const subjectFirst = row => row.playing===1?row.bids:[...row.bids].reverse()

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

function miniRuler(row,id) {
  const x=n=>9+6*n
  const dots=row.bids.map((b,s)=>{
    if (!valid(b)) return ''
    const pos=x(b.bid), y=s?22:10
    return s?'<path d="M'+pos+' '+(y-7)+'l7 7 -7 7 -7 -7Z" fill="'+paints[s]+'"/>':
      '<circle cx="'+pos+'" cy="'+y+'" r="6" fill="'+paints[s]+'"/>'
  }).join('')
  const bids=subjectFirst(row)
  return '<span class="mini"><b>'+bids.map((b,i)=>'<i class="s'+(row.playing===1?i:1-i)+'">'+bidLabel(b)+'</i>').join(' / ')+'</b>'+
    '<svg viewBox="0 0 186 32" aria-label="Cost '+row.cost+', ceiling '+row.ceiling+'"><defs><pattern id="'+id+'" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#111518" stroke-width="2"/></pattern></defs>'+
    '<g stroke="#111518" stroke-width="2"><rect x="2" y="5" width="182" height="22" fill="url(#'+id+')"/>'+
    '<rect x="'+x(row.cost+.5)+'" y="5" width="'+Math.max(0,6*(row.ceiling-row.cost))+'" height="22" fill="#cdfade"/>'+dots+'</g></svg></span>'
}

function highlight({run,index,i},s) {
  const stats=s.comparison.rows.find(row=>row.opp===run.opp)
  const pair=run.logs.map((log,j)=>{
    const row=log.entries[index]
    const won=row.winner===row.playing
    const title=row.winner?s.name(row.bids[row.winner-1].id)+' earned '+row.gain:'Nobody scored'
    return miniRuler(row,'m'+i+'-'+j)+'<span class="verdict" title="'+title+'">'+(won?'WON':row.winner?'LOST':'OPEN')+'</span>'
  })
  return '<button class="sample" data-diff="'+i+'"><span class="rival">'+face(run.opp.id,0)+'<span>'+run.opp.name+
    '<small>'+stats.scores.join(' → ')+'</small></span></span>'+
    '<span class="where">'+position(index)+'<small>SEED '+run.seed+'</small></span>'+pair.join('<strong>→</strong>')+'</button>'
}

function table(changes,s) {
  return '<div class="changes"><div><span>SEED / OPPONENT</span><span>ORDER</span><span>BEFORE / RIVAL</span><span></span><span>AFTER / RIVAL</span><span>FIRST BID SPLIT</span></div>'+
    changes.map(({run,index,i})=>
    '<button data-diff="'+i+'"><span>'+run.seed+' · '+run.opp.name+'</span><b>'+position(index)+'</b>'+result(run.logs[0].entries[index],s)+'<strong>→</strong>'+
    result(run.logs[1].entries[index],s)+'<span>'+position(run.firstBid)+'　↗</span></button>').join('')+'</div>'
}

export function versions(s) {
  const { x,y,delta,totals,rows,changed,seeds } = s.comparison
  const family = y.id+'1'===x.id
  const changes=changed.map(({run,index},i)=>({run,index,i})).filter(({run})=>!s.filter||run.opp.id===s.filter)
  const title=family?y.name+' v1 → v2':x.name+' → '+y.name
  const duels=seeds.length*rows.length
  const summary=delta===0?'NO CHANGE':delta>0?'POINTS MORE':'POINTS LESS'
  return '<div class="heading study"><div><h1 class="'+(title.length>18?'wideName':'')+'">'+title+'</h1>'+
    '<p>'+(family&&y.id==='taktik'?'v2 skips low surplus orders until the last six.':family?'v2 bids a share of the surplus.':'Identical orders, opponents and seat swaps.')+'</p></div>'+
    '<section><small>TOTAL POINTS · '+duels+' DUELS</small><strong>'+totals.join(' → ')+'</strong></section>'+
    '<section><small>'+summary+'</small><b>'+signed(delta)+'</b></section></div>'+
    '<div class="changeTitle"><h2>'+changes.length+' CHANGED ORDERS</h2><b>'+seeds.length+' SAME SEEDS · '+rows.length+' OPPONENTS</b><button data-act="configure">VERSIONS</button><button data-act="list">'+(s.list?'HIGHLIGHTS':'ALL CHANGES')+'</button></div>'+
    (s.list?'<div class="filters">'+rows.map(r=>'<button data-filter="'+r.opp.id+'" aria-pressed="'+(s.filter===r.opp.id)+'">'+r.opp.name+' '+r.scores.join(' → ')+' · '+signed(r.diff)+' · '+r.wins[0]+'W '+r.draws[0]+'D → '+r.wins[1]+'W '+r.draws[1]+'D</button>').join('')+'</div>':'')+
    (!changes.length?'<div class="samples"><p>Same winner and points on every order. Choose another version or rival.</p></div>':s.list?table(changes,s):
    '<div class="samples"><div class="sample"><span>RIVAL · TOTAL SCORE</span><span>ORDER</span><span>'+label(x)+' / RIVAL</span><span>BEFORE</span><span></span><span>'+label(y)+' / RIVAL</span><span>AFTER</span></div>'+
    highlights(changes,rows).map(c=>highlight(c,s)).join('')+'</div>')+
    '<div class="interface"><code>bid({size, ceiling, capacity, order, left}) → integer | null</code><button data-act="export" title="Active duel · seed '+s.log.seed+'">EXPORT LOG</button><button data-act="import">IMPORT LOG</button></div>'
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
