import { face, truck } from './dispatchers.js'
import { bidLabel, priceRuler, pad, escapeHTML } from './ruler.js'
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

function side(s, seat) {
  const {log,cursor,sealed} = s
  const row = log.entries[cursor], b = row.bids[seat]
  const winner = row.winner===seat+1
  const cargo = log.entries.slice(cursor-row.order+1, cursor+1-Number(sealed))
    .flatMap(e=>e.winner===seat+1?Array(e.size).fill(e.order):[])
  const current = sealed?b.before:b.capacity
  const total = b.total - (sealed && winner ? row.gain : 0)
  const index = row.playing===1?seat:1-seat
  return '<aside class="side s'+seat+'">'+
    '<div class="seat">'+(seat?'◆ SEAT 2':'● SEAT 1 · WINS TIES')+'</div>'+
    botMenu(s,b.id,'bot'+index,'Bot '+(index?'B':'A'))+
    '<div class="driver">'+face(b.id,seat,sealed||!row.winner?'ready':winner?'win':'lost')+
    '<div class="total"><b>'+total+'</b>DUEL PTS</div></div>'+
    truck(cargo,seat)+'<div class="capacity">'+current+' / 24 CAPACITY LEFT</div>'+
    '<code title="Order '+row.order+' · input before bidding">{size:'+row.size+',ceiling:'+row.ceiling+',capacity:'+b.before+',left:'+(30-row.order)+'} → '+(sealed?'?':bidLabel(b))+'</code></aside>'
}

export function ticket(s) {
  const row = s.log.entries[s.cursor]
  const {winner,bids,order,cost,size,ceiling,gain} = row
  const title = s.sealed?'BIDS SEALED':winner?s.name(bids[winner-1].id)+' WINS':ceiling<=cost?'NO VALID BID EXISTS':'UNASSIGNED'
  const calc = s.sealed?'WAITING':!winner?'0 PTS':bids[winner-1].bid+' − '+cost+' = +'+gain
  const invalid = bids.filter(b=>!['valid','pass'].includes(b.reason))
  let reason = winner?row.outcome==='lowest valid bid'?'lowest valid bid wins':row.outcome:
    ceiling<=cost?'ceiling ≤ cost':bids.every(b=>b.before<size)?'neither has room':'both passed'
  if (invalid.length) reason = 'Invalid · '+invalid.map(b=>b.reason).join(' / ')
  if (s.sealed) reason = 'BOTH BIDS HIDDEN'
  return '<article class="ticket"><div class="order"><b>ORDER '+pad(order)+' / 30</b><span>SIZE '+size+' × 3 = '+cost+'</span></div>'+
    priceRuler(row,s.sealed)+'<div class="ruling '+(reason.length>29?'long':'')+'">'+escapeHTML(reason)+'</div>'+
    '<div class="result s'+(winner?winner-1:'x')+'"><b>'+escapeHTML(title)+'</b><strong>'+calc+'</strong></div></article>'
}

export function arena(s) {
  const {log,cursor,proof,sealed} = s
  const {playing} = log.entries[cursor]
  const finished = cursor===log.entries.length-1&&!sealed
  const phase = finished?(log.victor?s.name(log.victor)+' WINS DUEL':'DUEL DRAW'):'PLAYING '+playing+(playing===2?' · SEATS SWAPPED':' · LIVE DUEL')
  return '<div class="meta">'+seedControl(s)+
    '<button class="hash" data-act="proof"><small>LOG<br>SHA-256</small>'+proof.original.slice(0,8)+'</button>'+
    '<button data-act="rerun" class="status '+(proof.match?'good':'bad')+'">RE-RUN '+(proof.match?'✓ MATCH':'× MISMATCH')+'</button>'+
    '<div class="phase">'+phase+'<small>HIGHEST TWO-PLAYING TOTAL WINS</small></div></div>'+
    '<main class="arena">'+side(s,0)+ticket(s)+side(s,1)+'</main>'+
    '<div class="toolbar">'+transport(s)+'<b>'+pad(cursor+1)+' / '+log.entries.length+'</b>'+
    '<input id="scrub" type="range" aria-label="Order" min="0" max="59" value="'+cursor+'">'+
    '<button data-act="turn" title="Last change to the final lead or draw">★ TURN</button><button data-page="1">REPLAY ↗</button></div>'+
    book(log,cursor,sealed,s.turn)
}
