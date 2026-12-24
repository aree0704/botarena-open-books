import { rules } from '../rules/lowest-valid-bid-wins.js'
import { face } from './dispatchers.js'
import { to } from './ruler.js'

const labels = ['Arena','Replay','Leaderboard','Versions','Developer']
const hints = 'SPACE Play or pause　 ← → Step　 HOME / END First or last　 1–5 Switch screens　 ? Help'

function highlights(s) {
  const leader=s.league.table[0]
  const {x,y,delta,changed}=s.comparison
  const pair=y.id+'1'===x.id ? y.name+' v1'+to+'v2' : x.name+to+y.name
  return '<div class="highlights"><button data-page="2"><small>LEAGUE #1</small>'+
    face(leader.bot.id,0,'head',true)+'<b>'+leader.bot.name.toUpperCase()+'</b><strong>'+leader.points+' PTS</strong>'+
    '<small>'+s.league.games.length+' DUELS ↗</small></button>'+
    '<button data-page="3"><small>VERSIONS</small><b>'+pair+'</b><strong>'+(delta>0?'+':'')+delta+
    ' PTS</strong><small>'+changed.length+' ORDERS CHANGED ↗</small></button></div>'
}

export function frame(s, content) {
  const nav = labels.map((label,i)=>'<button aria-current="'+(s.page===i)+'" data-page="'+i+'"><small>'+(i+1)+'</small>'+label+'</button>').join('')
  const shortcuts = s.page===4?'<div class="shortcuts">'+hints+'</div>':''
  const line = [rules.orders+' ORDERS',rules.capacity+' CAPACITY EACH','COST '+rules.costPerUnit+' PER UNIT',
    'LOWEST VALID BID WINS','TIE: SEAT '+rules.tiePriority,'NO VALID BID: NOBODY',
    'SAME ORDERS TWICE, SEATS SWAPPED']
  return '<header><div class="brand"><i></i>BOTARENA</div><span>SEALED BIDS,<br>OPEN BOOKS.</span><nav>'+
    nav+'<button class="help" data-act="help" aria-label="Keyboard shortcuts and rules">?</button></nav></header>'+
    content+shortcuts+(s.page===0?highlights(s):'')+'<footer class="rules">'+line.map(text=>'<b>'+text+'</b>').join('<i>/</i>')+'</footer>'
}

export function help() {
  return '<h2>Keyboard & rules</h2><p>'+hints+'</p><p>Choose two bots and a seed. Each seat gets '+rules.capacity+
    ' units per playing. A bid must be a whole number above cost and at most the ceiling. The order must fit.</p>'+
    '<p>Lowest valid bid wins. Seat '+rules.tiePriority+' takes ties. The winner spends the units and scores its bid minus cost. With no valid bid neither bot scores.</p>'+
    '<p>Play the same orders twice with seats swapped. Higher combined score wins. Equal totals draw. The star marks the last change to the final lead or draw.</p>'
}
