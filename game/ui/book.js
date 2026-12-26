import { pad } from './ruler.js'

// The open book: every order of both playings. The block sits in the winner's lane and carries its gain,
// so each lane adds up to the score beside it.
export function book(log, cursor, sealed, turn, name, replay=false) {
  function column(row,index) {
    const shown = (replay || index <= cursor) && !(index === cursor && sealed)
    const {size,cost,ceiling,bids,order,winner,gain} = row
    const label = 'Playing '+row.playing+', order '+order+' · '+size+' units · cost '+cost+' · ceiling '+ceiling+
      (shown ? ' · bids '+bids.map(b=>b.bid??'pass').join(' and ')+(winner ? ' · Seat '+winner+' +'+gain : ' · Unassigned') : ' · Sealed')
    const lane = seat => shown && winner === seat ? '<i class="won s'+(seat-1)+'">'+gain+'</i>' : '<i></i>'
    return '<button data-go="'+index+'" title="'+label+'" aria-label="'+label+'" aria-current="'+(index===cursor)+'" class="'+(shown?winner?'seen':'seen nobody':'future')+'">'+
      lane(1)+lane(2)+'<span>'+pad(order)+'</span>'+(turn===index && (replay || shown)?'<em title="Last lead change">★</em>':'')+'</button>'
  }
  return '<div class="book">'+[0,1].map(p=>{
    const current = Math.floor(cursor/30)===p
    const latest = Math.min(p*30+29,cursor-Number(sealed))
    const scores = latest < 30*p ? [0,0] : log.entries[latest].bids.map(b=>b.score)
    return '<div class="track '+(current?'active':'')+'"><div class="trackLabel"><b>PLAYING '+(p+1)+(p?'<small title="Same orders, seats swapped">SWAPPED</small>':'<small>30 ORDERS</small>')+'</b>'+
      log.entries[p*30].bids.map((b,s)=>'<span class="lane s'+s+'"><u>'+(s?'◆':'●')+' '+name(b.id)+'</u><strong>'+scores[s]+'</strong></span>').join('')+'</div>'+
      log.entries.slice(p*30,p*30+30).map((row,i)=>column(row,i+p*30)).join('')+'</div>'
  }).join('')+'</div>'
}
