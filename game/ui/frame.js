import { rules } from '../rules/lowest-valid-bid-wins.js'

const labels = ['Arena','Replay','Leaderboard','Versions','Developer']
const hints = 'SPACE Play or pause　 ← → Step　 HOME / END First or last　 1–5 Switch screens　 ? Help'

export function frame(s, content) {
  const nav = labels.map((label,i)=>'<button aria-current="'+(s.page===i)+'" data-page="'+i+'"><small>'+(i+1)+'</small>'+label+'</button>').join('')
  const shortcuts = s.page===4?'<div class="shortcuts">'+hints+'</div>':''
  const line = ['SAME '+rules.orders+' ORDERS TWICE, SEATS SWAPPED',rules.capacity+' UNITS EACH','COST '+rules.costPerUnit+' PER UNIT',
    'LOWEST VALID BID WINS','TIE: SEAT '+rules.tiePriority,'NO VALID BID: NOBODY']
  return '<header><div class="brand"><i></i>BOTARENA</div><span>SEALED BIDS,<br>OPEN BOOKS.</span><nav>'+
    nav+'<button class="help" data-act="help" aria-label="Keyboard shortcuts and rules">?</button></nav></header>'+
    content+shortcuts+'<footer class="rules">'+line.map(text=>'<b>'+text+'</b>').join('<i>/</i>')+'</footer>'
}

export function help() {
  return '<h2>Keyboard & rules</h2><p>'+hints+'</p><p>Choose two bots and a seed. Each seat gets '+rules.capacity+
    ' units per playing. A bid must be a whole number above cost and at most the ceiling. The order must fit.</p>'+
    '<p>Lowest valid bid wins. Seat '+rules.tiePriority+' takes ties. The winner spends the units and scores its bid minus cost. With no valid bid neither bot scores.</p>'+
    '<p>Play the same orders twice with seats swapped. Higher combined score wins. Equal totals draw. The star marks the last change to the final lead or draw.</p>'
}
