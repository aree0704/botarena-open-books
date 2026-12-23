import { pad, valid } from './ruler.js'
import { paints } from './dispatchers.js'

export function book(log, cursor, sealed, turn, replay=false) {
  const y = n => 44 - n*1.45
  function column(row,index) {
    const shown = (replay || index <= cursor) && !(index === cursor && sealed)
    const {size,cost,ceiling,bids,order,winner} = row
    const leading = shown && winner
    const label = 'Playing '+row.playing+', order '+order+' · '+size+' units · cost '+cost+' · ceiling '+ceiling+
      (shown ? winner ? ' · Seat '+winner+' +'+row.gain : ' · Unassigned' : ' · Sealed')
    const [a,b] = bids
    const dots = !shown ? '' :
      (valid(a)?'<circle cx="11" cy="'+y(a.bid)+'" r="4.6" fill="'+paints[0]+'"/>':'')+
      (valid(b)?'<path d="M22 '+y(b.bid)+'l5.4 0 -5.4 5.4 -5.4 -5.4 5.4 -5.4 5.4 5.4Z" fill="'+paints[1]+'"/>':'')
    return '<button data-go="'+index+'" title="'+label+'" aria-label="'+label+'" aria-current="'+(index===cursor)+'" class="'+(shown?'seen':'future')+'">'+
      '<svg viewBox="0 0 33 50" preserveAspectRatio="none"><rect x="2" y="2" width="29" height="42" fill="#c8cbd0"/>'+
      (cost<ceiling?'<rect x="2" y="'+y(ceiling)+'" width="29" height="'+((ceiling-cost)*1.45)+'" fill="white"/>':'<path d="M8 16L25 32M25 16L8 32" stroke="black" stroke-width="2"/>')+
      dots+'<rect y="45" width="33" height="5" fill="'+(leading ? paints[winner-1] : '#13171a')+'"/></svg>'+
      '<span>'+pad(order)+'</span>'+(turn===index?'<em title="Last lead change">★</em>':'')+'</button>'
  }
  return '<div class="book">'+[0,1].map(p=>{
    const current = Math.floor(cursor/30)===p
    const latest = Math.min(p*30+29,cursor-Number(sealed))
    const scores = latest < 30*p ? [0,0] : log.entries[latest].bids.map(b=>b.score)
    return '<div class="track '+(current?'active':'')+'"><div class="trackLabel"><b>PLAYING '+(p+1)+'</b>'+
      (p?'<small>(SEATS SWAPPED)</small>':'')+'<strong><i>● '+scores[0]+'</i> <i>◆ '+scores[1]+'</i></strong></div>'+
      log.entries.slice(p*30,p*30+30).map((row,i)=>column(row,i+p*30)).join('')+'</div>'
  }).join('')+'</div>'
}
