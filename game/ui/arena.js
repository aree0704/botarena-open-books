import { face, truck } from './dispatchers.js'
import { bidLabel, priceRuler, pad, escapeHTML, to, valid } from './ruler.js'
import { book } from './book.js'

export function transport(s) {
  return '<div class="transport"><button data-act="start" title="First entry · Home">|◀</button><button data-act="back" title="Previous · Left arrow">◀</button>'+
    '<button data-act="play">'+(s.running?'Ⅱ PAUSE':s.cursor===59&&!s.sealed?'↺ RESTART':'▶ PLAY')+'</button>'+
    '<button data-act="next" title="Next · Right arrow">▶</button><button data-act="end" title="Last entry · End">▶|</button>'+
    '<select aria-label="Playback speed" id="speed">'+[0.5,1,2,4].map(n=>'<option value="'+n+'" '+(n===s.speed?'selected':'')+'>'+n+'×</option>').join('')+'</select></div>'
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

export function reasonLine(row, sealed) {
  const {winner,bids,cost,size,ceiling} = row
  if (sealed) return 'BOTH BIDS HIDDEN'
  const invalid = bids.filter(b=>!['valid','pass'].includes(b.reason))
  if (invalid.length) return 'Invalid · '+invalid.map(b=>b.reason).join(' / ')
  if (winner && bids.every(valid)) {
    const gap = Math.abs(bids[0].bid-bids[1].bid)
    return gap ? 'lowest valid bid wins by '+gap : 'equal bids · seat 1 has priority'
  }
  if (winner) return row.outcome
  return ceiling<=cost?'ceiling ≤ cost':bids.every(b=>b.before<size)?'neither has room':'both passed'
}

export function ticket(s) {
  const row = s.log.entries[s.cursor]
  const {winner,bids,order,cost,size,ceiling,gain} = row
  const title = s.sealed?'BIDS SEALED':winner?s.name(bids[winner-1].id)+(s.cursor===59?' WINS ORDER':' WINS'):ceiling<=cost?'NO VALID BID EXISTS':'UNASSIGNED'
  const calc = s.sealed?'WAITING':!winner?'0 PTS':bids[winner-1].bid+' − '+cost+' = +'+gain
  const reason = reasonLine(row,s.sealed)
  return '<article class="ticket"><div class="order"><b>ORDER '+pad(order)+'</b><span class="units">'+'<i></i>'.repeat(size)+'</span><span title="3 points per unit">SIZE '+size+' · COST '+cost+'</span></div>'+
    priceRuler(row,s.sealed)+'<div class="ruling '+(reason.length>32?'long':'')+'">'+escapeHTML(reason)+'</div>'+
    '<div class="result s'+(winner&&!s.sealed?winner-1:'x')+'"><b class="'+(title.length>16?'long':'')+'">'+escapeHTML(title)+'</b><strong>'+calc+'</strong></div></article>'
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
  const {playing,order} = log.entries[cursor]
  const finished = cursor===log.entries.length-1&&!sealed
  const phase = finished?(log.victor?s.name(log.victor)+' WINS DUEL':'DUEL DRAW'):'PLAYING '+playing+' OF 2'
  return '<div class="meta">'+seedControl(s)+
    '<button class="hash" data-act="proof"><small>LOG<br>SHA-256</small>'+proof.original.slice(0,8)+'</button>'+
    '<button data-act="rerun" class="status '+(proof.match?'good':'bad')+'">RE-RUN '+(proof.match?'✓ MATCH':'× MISMATCH')+'</button>'+
    '<div class="phase">'+phase+'<small>'+(finished?'HIGHEST TWO-PLAYING TOTAL WINS':playing===2?'SAME ORDERS, SEATS SWAPPED':'THEN AGAIN WITH SEATS SWAPPED')+'</small></div></div>'+
    '<main class="arena">'+side(s,0)+ticket(s)+side(s,1)+'</main>'+road(s)+
    '<div class="toolbar">'+transport(s)+'<b>ORDER '+pad(order)+' / 30</b>'+
    '<input id="scrub" type="range" aria-label="Order" min="0" max="59" value="'+cursor+'">'+
    '<button data-act="export" title="Save this duel log">EXPORT JSON</button><button data-act="import" title="Open and check a saved duel log">IMPORT</button><button data-page="1">REPLAY ↗</button></div>'+
    book(log,cursor,sealed,s.turn,s.name)
}
