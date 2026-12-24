import { explanation, winningBid } from '../replay/explain.js'
import { escapeHTML, pad, priceRuler, bidLabel, to } from './ruler.js'
import { botMenu, seedControl, transport, mood } from './arena.js'
import { book } from './book.js'
import { face } from './dispatchers.js'
import { trialSummary } from './what-if.js'

export function proofDetails(s) {
  const {original, repeated, match, first} = s.proof
  const hint = !match && s.log.bots.some(id=>id.startsWith('local-')) ?
    '<p>A local bot gave a different result. State kept between calls, clocks or randomness can change bids. Use only the five input fields. Edits to an imported file also change its hash.</p>' : ''
  return '<div class="details"><h2>'+(match?'✓ MATCH':'× MISMATCH')+'</h2><p>'+(match?'All 60 entries and the summary match.':first===-1?'The header or summary differs.':'First difference at playing '+(first<30?1:2)+', order '+(1+first%30)+' (entry '+(first+1)+').')+'</p>'+hint+
    '<b>'+(s.imported?'Imported':'Original')+' log</b><code>'+original+'</code><b>Re-run from seed '+s.log.seed+'</b><code>'+repeated+'</code>'+
    (first<0?'':'<button data-go="'+first+'">Inspect difference</button>')+'</div>'
}

function outcome(s,index) {
  const row = s.log.entries[index]
  const active = index===s.cursor
  const winner = row.bids[row.winner-1]
  const title = s.sealed && active?'SEALED':winner?s.name(winner.id)+' '+bidLabel(winner)+' · WON':'UNASSIGNED'
  return '<button class="outcome" data-go="'+index+'" aria-pressed="'+active+'"><small>PLAYING '+row.playing+
    (row.playing===2?' <u>SEATS SWAPPED</u>':'')+'</small><b>'+title+'</b></button>'
}

export function replay(s) {
  const {log,proof,cursor,sealed} = s, row = log.entries[cursor]
  const {order,bids,winner,cost,ceiling,gain,size} = row
  const loser = winner ? 2-winner : 0
  const advice = seat => '<div class="advice"><b>'+s.name(bids[seat].id)+'</b> · '+winningBid(row,seat)+'</div>'
  const tie = winner && bids.every(b=>b.reason==='valid') && bids[0].bid===bids[1].bid
  const note = sealed?'Both bids are sealed.':explanation(row,s.name)
  const sum = winner && !sealed ? bids[winner-1].bid+' − '+cost+' = +'+gain : sealed?'SEALED':'0 PTS'
  const compact = !winner || note.length>75 || bids.some(b=>b.id.startsWith('local-'))
  const speaker = winner && !sealed ? winner-1 : 0
  return '<div class="proofbar">'+seedControl(s)+'<button data-act="proof"><small>'+(s.imported?'IMPORTED':'LOG')+' SHA-256</small>'+proof.original.slice(0,8)+'</button>'+
    to+'<button data-act="proof"><small>RE-RUN SHA-256</small>'+proof.repeated.slice(0,8)+'</button>'+
    '<button class="'+(proof.match?'good':'bad')+'" data-act="proof">'+(proof.match?'✓ MATCH':'MISMATCH')+'</button></div>'+
    '<div class="outcomes"><b>SAME<br>ORDER</b>'+outcome(s,order-1)+'<span>⇄</span>'+outcome(s,order+29)+'</div>'+
    '<main class="review"><section class="receipt"><div>ORDER '+pad(order)+' · SIZE '+size+'<b>'+sum+'</b></div>'+
    priceRuler(row,sealed)+'</section><section class="why '+(compact?'compact':'')+(tie?' tied':'')+'">'+
    '<h2>'+escapeHTML(note)+'</h2>'+
    (sealed?'':advice(loser)+(winner||ceiling<=cost?'':advice(1)))+
    '<div class="running">'+bids.map((b,i)=>'<b class="s'+i+'">'+(i?'◆':'●')+' '+s.name(b.id)+' · '+(sealed?b.before:b.capacity)+' left · '+(b.total-(sealed&&winner===i+1?gain:0))+' pts</b>').join('')+'</div></section>'+
    '<div class="teller">'+face(bids[speaker].id,speaker,mood(row,speaker,sealed))+'</div></main>'+
    '<div class="toolbar">'+transport(s)+'<b>'+(cursor+1)+' / 60</b><button data-act="turn" title="Last change to the final lead or draw">★ TURN</button>'+
    '<button data-act="what">WHAT IF?</button><button data-act="rerun">RE-RUN + COMPARE</button><button popovertarget="replayTools">BOTS & LOG</button><button data-act="link">COPY LINK</button></div>'+
    '<div popover id="replayTools"><h2>Replay settings</h2><p>Final · '+log.bots.map((id,i)=>s.name(id)+' '+log.totals[i]).join(' / ')+' · '+(log.victor?s.name(log.victor)+' wins':'Draw')+'</p>'+
    log.bots.map((id,i)=>botMenu(s,id,'bot'+i,'Bot '+(i?'B':'A'))).join('')+
    '<button data-act="export">EXPORT LOG</button><button data-act="import">IMPORT LOG</button></div>'+
    (s.trial?trialSummary(s):book(log,cursor,sealed,s.turn,s.name,true))
}
