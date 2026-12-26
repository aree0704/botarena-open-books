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
      // Another winner first, then an order that moved the way this opponent's total moved.
      return (a.winner!==b.winner && a.winner && b.winner ? 8 : 0)+
        (Math.sign(earned(b)-earned(a))===Math.sign(row.diff) ? 5 : 0)+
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

const verdict = word => '<b class="verdict '+word.toLowerCase()+'">'+word+'</b>'
const orderWord = row => row.winner===row.playing?'WON':row.winner?'LOST':'OPEN'

// One bar per opponent, drawn from zero: the old score, then what the new version adds or gives up.
function rivalBar({opp,scores,wins,draws},duels,most) {
  const [a,b]=scores, share=n=>(n/most*100).toFixed(2)+'%'
  const record=[0,1].map(i=>{
    const lost=duels-wins[i]-draws[i]
    return verdict(wins[i]>lost?'WON':wins[i]<lost?'LOST':'LEVEL')+' '+[wins[i],...(draws[i]?[draws[i]]:[]),lost].join('–')
  })
  return '<button class="versus" data-filter="'+opp.id+'" title="Duels against '+opp.name+' · list the orders that changed">'+
    face(opp.id,0,'head',true)+'<strong>'+opp.name+'</strong><span class="bar"><i style="width:'+share(Math.min(a,b))+'">'+a+'</i>'+
    '<i class="'+(b<a?'cut':'plus')+'" style="width:'+share(Math.abs(b-a))+'"></i><b>'+b+'</b></span>'+
    '<span class="record2">'+record.join(to)+'</span></button>'
}

// A changed order as a crate with its number, and what became of it.
function orderChip({run,index,i}) {
  const [a,b]=run.logs.map(log=>log.entries[index])
  const bids=[a,b].map(row=>subjectFirst(row).map(bidLabel).join(' against ')).join(', then ')
  return '<button class="chip" data-diff="'+i+'" title="'+run.opp.name+' · seed '+run.seed+' · '+position(index)+' · bids '+bids+'"><i>'+(index%30+1)+'</i>'+
    verdict(orderWord(a))+to+verdict(orderWord(b))+'</button>'
}

function mapPanel(s,changes) {
  const {x,y,rows,seeds}=s.comparison
  return '<div popover id="orderMap"><h2>'+label(x)+' → '+label(y)+'</h2><p>'+seeds.length+' seeds down, 60 orders across. Click a cell to compare both replays. '+
    '<i class="more"></i>more points <i class="less"></i>fewer <i class="same"></i>only the rival’s points changed</p>'+
    rows.map(row=>'<section>'+face(row.opp.id,0,'head',true)+'<b>'+row.opp.name+'<small>'+signed(row.diff)+'</small></b>'+orderMap(row,changes)+'</section>').join('')+'</div>'
}

// The developer's side of the same comparison: one function, a real call from the first order shown, its answer.
function yourBot(s,sample) {
  const {y}=s.comparison
  const row=sample?sample.run.logs[1].entries[sample.index]:s.log.entries[s.cursor]
  const own=sample?subjectFirst(row)[0]:row.bids[0]
  const local=s.locals.some(b=>b.id===y.id)
  return '<div class="yourbot"><div><h2>YOUR BOT: ONE FUNCTION</h2>'+
    (local?'<button class="loadedFile" data-act="local" title="Load other files">✓ '+y.name+' LOADED</button>':'<button class="loadedFile" data-act="local">LOAD YOUR .JS</button>')+
    '<button data-act="export" title="Active duel · seed '+s.log.seed+'">EXPORT</button><button data-act="import">IMPORT</button></div>'+
    '<code title="bid({size, ceiling, capacity, order, left}) returns a whole number, or null to pass">bid({size:'+row.size+', ceiling:'+row.ceiling+', capacity:'+own.before+', …})'+to+'<b>'+own.bid+'</b></code></div>'
}

function table(changes,s) {
  return '<div class="changes"><div><span>SEED / OPPONENT</span><span>ORDER</span><span>BEFORE / RIVAL</span><span></span><span>AFTER / RIVAL</span><span>FIRST BID SPLIT</span></div>'+
    changes.map(({run,index,i})=>
    '<button data-diff="'+i+'"><span>'+run.seed+' · '+run.opp.name+'</span><b>'+position(index)+'</b>'+result(run.logs[0].entries[index],s)+'<strong>→</strong>'+
    result(run.logs[1].entries[index],s)+'<span>'+position(run.firstBid)+'　↗</span></button>').join('')+'</div>'
}

const codeLine = ({mark,text}) => '<code class="'+({'+':'added','-':'removed'}[mark]||'kept')+'">'+(mark==='-'?'−':mark)+' '+escapeHTML(text.trim())+'</code>'

function codePanel({x,y}) {
  const all=codeThatChanged(x.bid,y.bid), changed=all.filter(line=>line.mark!==' ')
  // A single changed line stands alone and large. The rest of the file is one click away.
  const lines=changed.length===1?changed:changedLines(all)
  return '<button class="code '+(changed.length===1?'single':'')+'" data-act="code" title="Show both versions in full"><b>'+
    (changed.length===1?changed[0].mark==='+'?'NEW<br>LINE':'LINE<br>GONE':'THE CODE<br>THAT CHANGED')+'</b><span>'+
    (lines.length?lines.map(codeLine).join(''):'<code class="kept">  Both files hold the same code</code>')+'</span></button>'
}

export function fullCode(s) {
  const {x,y}=s.comparison
  return '<h2>'+label(x)+' → '+label(y)+'</h2><p>The strategies as they are loaded in this page. Green lines are new, red lines are gone.</p><pre class="source">'+
    codeThatChanged(x.bid,y.bid).map(({mark,text})=>'<span class="'+({'+':'added','-':'removed'}[mark]||'kept')+'">'+(mark==='-'?'−':mark)+' '+escapeHTML(text)+'</span>').join('\n')+'</pre>'
}

export function versions(s) {
  const { x,y,delta,totals,rows,changed,seeds,count,rules } = s.comparison
  const family = y.id+'1'===x.id
  const numbered=changed.map(({run,index},i)=>({run,index,i}))
  const changes=numbered.filter(({run})=>!s.filter||run.opp.id===s.filter)
  const title=family?y.name+' v1 → v2':x.name+' → '+y.name
  const summary=delta===0?'NO CHANGE':delta>0?'POINTS MORE':'POINTS LESS'
  const picks=highlights([...numbered],rows)
  const most=Math.max(1,...rows.flatMap(r=>r.scores))
  return '<div class="heading study"><h1 class="'+(title.length>30?'widest':title.length>18?'wideName':'')+'">'+title.replace(' → ',to)+'</h1>'+
    '<section><small title="The rule check judged every order of both versions’ duels">'+seeds.length*rows.length+' DUELS EACH · RULES '+rules.passed+'/'+rules.total+(rules.ok?' ✓':' ×')+'</small><strong>'+totals.join(to)+'</strong></section>'+
    '<section class="delta '+(delta<0?'down':'')+'"><b>'+signed(delta)+'</b><small>'+summary+'</small></section></div>'+
    codePanel(s.comparison)+
    (s.list?'':'<div class="rivals">'+rows.map(row=>rivalBar(row,seeds.length,most)).join('')+'</div>')+
    '<div class="samples"><section class="changeTitle"><h2>'+changes.length+' ORDERS CHANGED</h2><span>OF '+count+'</span><button data-act="list">'+(s.list?'↶ RESULTS':'LIST ALL')+'</button>'+
    (s.list?'':'<button popovertarget="orderMap">MAP</button>')+'<button data-act="configure">VERSIONS</button></section>'+
    (s.list?'':picks.map(orderChip).join('')+mapPanel(s,numbered))+'</div>'+
    (s.list?'<div class="filters">'+rows.map(r=>'<button data-filter="'+r.opp.id+'" aria-pressed="'+(s.filter===r.opp.id)+'">'+r.opp.name+' '+r.scores.join(' → ')+' · '+signed(r.diff)+' · '+r.wins[0]+'W '+r.draws[0]+'D → '+r.wins[1]+'W '+r.draws[1]+'D</button>').join('')+'</div>':'')+
    (!changes.length?'<p class="nothing">Same winner and points on every order. Choose another version or rival.</p>':s.list?table(changes,s):'')+
    yourBot(s,picks[0])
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
