import { face, truck } from './dispatchers.js'
import { bidLabel, priceRuler, pad, escapeHTML, to } from './ruler.js'
import { book } from './book.js'
import { ruleBadge } from './rule-check.js'
import { whyItWasWon } from '../replay/explain.js'

const speedControl = s =>
  '<select aria-label="Playback speed" id="speed">'+[0.5,1,2,4].map(n=>'<option value="'+n+'" '+(n===s.speed?'selected':'')+'>'+n+'×</option>').join('')+'</select>'

export function transport(s, speed=true) {
  return '<div class="transport"><button data-act="start" title="First entry · Home">|◀</button><button data-act="back" title="Previous · Left arrow">◀</button>'+
    '<button data-act="play">'+(s.running?'Ⅱ PAUSE':s.cursor===59&&!s.sealed?'↺ RESTART':'▶ PLAY')+'</button>'+
    '<button data-act="next" title="Next · Right arrow">▶</button><button data-act="end" title="Last entry · End">▶|</button>'+
    (speed?speedControl(s):'')+'</div>'
}

export function seedControl(s) {
  return '<form id="seedForm"><label>SEED <input aria-label="Seed" id="seed" inputmode="numeric" maxlength="6" value="'+s.log.seed+'"></label><button title="Run seed">↵</button></form>'
}

export function botMenu(s, chosen, id, label) {
  const info=s.bots.find(b=>b.id===chosen)
  return '<select aria-label="'+label+'" title="'+label+' · '+escapeHTML(info?.idea||'Local module')+'" id="'+id+'">'+s.bots.map(b=>
    '<option value="'+b.id+'" '+(chosen===b.id?'selected':'')+'>'+escapeHTML(b.name)+'</option>').join('')+'</select>'
}

// What the dispatcher feels follows from the log: sealed, won, lost, passed or no room left.
export function mood(row, seat, sealed) {
  if (sealed) return 'sealed'
  if (row.winner === seat+1) return 'win'
  const offer = row.bids[seat]
  if (offer.before < row.size) return 'full'
  return offer.reason === 'pass' ? 'pass' : 'lost'
}

function side(s, seat) {
  const {log,cursor,sealed} = s
  const row = log.entries[cursor], b = row.bids[seat]
  const winner = row.winner===seat+1
  const loaded = winner && !sealed
  const cargo = log.entries.slice(cursor-row.order+1, cursor+1-Number(sealed))
    .flatMap(e=>e.winner===seat+1?Array(e.size).fill(e.order):[])
  const current = sealed?b.before:b.capacity
  const total = b.total - (sealed && winner ? row.gain : 0)
  const index = row.playing===1?seat:1-seat
  // After the last order the faces answer to the duel, not to the order.
  const finished = cursor===log.entries.length-1 && !sealed && log.victor
  const cheers = finished ? log.victor===b.id : loaded
  const feeling = finished ? cheers?'win':'lost' : mood(row,seat,sealed)
  return '<aside class="side s'+seat+(cheers?' winner':'')+'">'+
    '<div class="seat">'+(seat?'◆ SEAT 2':'● SEAT 1 · WINS TIES')+'</div>'+
    botMenu(s,b.id,'bot'+index,'Bot '+(index?'B':'A'))+
    '<div class="driver">'+face(b.id,seat,feeling)+
    '<div class="total">'+(loaded?'<em>+'+row.gain+'</em>':'')+'<b>'+total+'</b>DUEL PTS</div></div>'+
    '<div class="capacity"><b>'+current+' / 24</b> LEFT</div>'+
    truck(cargo,seat,loaded?row.size:0)+'</aside>'
}

// The ticket ends on the verdict: who wins and why in one sentence, then what it cost and brought.
export function ticket(s) {
  const row = s.log.entries[s.cursor]
  const {winner,order,cost,size} = row
  const [verdict,account] = s.sealed ? ['BOTH BIDS HIDDEN','They open together'] : whyItWasWon(row,s.name)
  return '<article class="ticket"><div class="order"><b>ORDER '+pad(order)+'</b><span class="units">'+'<i></i>'.repeat(size)+'</span><span title="3 points per unit">SIZE '+size+' · COST '+cost+'</span></div>'+
    priceRuler(row,s.sealed)+
    '<div class="result s'+(winner&&!s.sealed?winner-1:'x')+'"><div class="ruling '+(verdict.length>48?'long':'')+'">'+escapeHTML(verdict)+'</div>'+
    '<strong class="'+(account.length>42?'long':'')+'">'+escapeHTML(account)+'</strong></div></article>'
}

// League and comparison in the last band, each a door to its screen.
function highlights(s) {
  const leader=s.league.table[0]
  const {x,y,delta,changed}=s.comparison
  const pair=y.id+'1'===x.id ? y.name+' v1'+to+'v2' : x.name+to+y.name
  return '<div class="highlights"><button data-page="2" title="'+s.league.games.length+' duels"><small>LEAGUE #1</small>'+
    face(leader.bot.id,0,'head',true)+'<b>'+leader.bot.name+'</b><strong>'+leader.points+'</strong></button>'+
    '<button data-page="3" title="'+changed.length+' orders changed"><b>'+pair+'</b><strong>'+(delta>0?'+':'')+delta+'</strong></button></div>'
}

// The road the trucks stand on is the evidence: the whole input a bot received and what it returned.
function road(s) {
  const row = s.log.entries[s.cursor]
  const field = (name,value) => name+':<u>'+value+'</u>'
  return '<div class="road">'+row.bids.map((b,i)=>'<code class="s'+i+'" title="Order '+row.order+' · input before bidding, then the returned value">bid({'+
    [field('size',row.size),field('ceiling',row.ceiling),field('capacity',b.before),field('order',row.order),field('left',30-row.order)].join(',')+'})<b>'+to+(s.sealed?'?':b.bid===null&&b.reason==='pass'?'null':bidLabel(b))+'</b></code>').join('')+'</div>'
}

export function arena(s) {
  const {log,cursor,proof,sealed} = s
  const finished = cursor===log.entries.length-1&&!sealed
  const phase = finished?(log.victor?s.name(log.victor)+' WINS DUEL':'DUEL DRAW'):'ORDER '+pad(log.entries[cursor].order)+' / 30'
  return '<div class="meta">'+seedControl(s)+
    '<button class="hash" data-act="proof"><small>LOG<br>SHA-256</small>'+proof.original.slice(0,8)+'</button>'+
    '<button data-act="rerun" class="status '+(proof.match?'good':'bad')+'">RE-RUN<br>'+(proof.match?'✓ MATCH':'× DIFFERS')+'</button>'+ruleBadge(s.rules)+'</div>'+
    '<main class="arena">'+side(s,0)+ticket(s)+side(s,1)+'</main>'+road(s)+
    book(log,cursor,sealed,s.turn,s.name)+
    '<div class="toolbar">'+transport(s,false)+'<b class="phase">'+phase+'</b>'+highlights(s)+
    '<button popovertarget="logTools" title="Export, import, speed, entry">LOG ▴</button><div popover id="logTools"><h2>Duel log and playback</h2>'+
    '<label>ENTRY <input id="scrub" type="range" aria-label="Order" min="0" max="59" value="'+cursor+'"></label><label>SPEED '+speedControl(s)+'</label>'+
    '<button data-act="export" title="Save this duel log">EXPORT JSON</button><button data-act="import" title="Open and check a saved duel log">IMPORT</button><button data-page="1">REPLAY ↗</button></div></div>'
}
