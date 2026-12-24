import { whatIfOneBidChanges } from '../replay/what-if-one-bid-changes.js'
import { bidLabel, escapeHTML, pad, to, valid } from './ruler.js'
import { leadChart } from './lead-chart.js'
import { bot } from '../bots/roster.js'

export function tryBid(s,seat,text) {
  if(!s.proof.match) throw Error('This log differs from the seed. Reopen a matching replay before changing a bid.')
  if(text!=='pass' && (!/^-?\d+$/.test(text)||!Number.isSafeInteger(Number(text)))) {
    throw Error('Enter a whole number or choose Pass.')
  }
  s.trial=whatIfOneBidChanges(s.log,s.cursor,Number(seat),text==='pass'?null:Number(text),bot)
}

function winner(s,row) {
  return row.winner?s.name(row.bids[row.winner-1].id):'Nobody'
}

export function editBid(s) {
  const row=s.log.entries[s.cursor]
  const seat=s.trial?.seat ?? (row.winner===1?2:1)
  const limit=valid(row.bids[2-seat])?row.bids[2-seat].bid-(seat-1):row.ceiling
  const value=s.trial ? s.trial.bid : Math.max(0,limit)
  return '<h2>What if?</h2><p>Playing '+row.playing+' · Order '+pad(row.order)+' · Cost '+row.cost+' · Ceiling '+row.ceiling+'</p>'+
    '<form id="experiment"><fieldset><legend>Change one offer</legend>'+row.bids.map((b,i)=>
      '<label><input type="radio" name="seat" value="'+(i+1)+'" '+(seat===i+1?'checked':'')+'> Seat '+(i+1)+' · '+s.name(b.id)+' · '+bidLabel(b)+' · '+b.before+' units left</label>').join('')+
    '</fieldset><label>New bid <input type="number" step="1" required name="offer" value="'+(value??'')+'"></label>'+
    '<button value="bid">TRY BID</button><button formnovalidate value="pass">PASS</button></form>'+
    '<p>The other offer stays sealed in the record. Both strategies play all later orders with their new capacity. The original log stays intact.</p>'
}

export function trialSummary(s) {
  const {index,log,hash,next,seat,bid}=s.trial
  const original=s.log.entries[index], row=log.entries[index]
  const offer=row.bids[seat-1]
  const question=s.name(offer.id)+(bid===null?' passes':' bids '+bid)
  const reason=valid(offer)||bid===null?'':' · '+offer.reason
  const verdict=l=>l.victor?s.name(l.victor)+' wins':'Draw'
  const flips=s.log.victor!==log.victor
  const effect=next===-1?'No later bid changes':'First bid change · #'+pad(log.entries[next].order)
  const was=original.bids[seat-1]
  return '<section class="trial"><button data-act="what" title="Change the bid">'+
    '<small>WHAT IF</small><b class="'+(question.length>15?'long':'')+'">'+question+'?</b>'+
    '<small>NOT '+bidLabel(was)+' ON ORDER '+pad(row.order)+reason+'</small></button>'+
    leadChart(s.log,s.name,s.cursor,s.trial)+
    '<div><button data-act="effects" class="'+(flips?'flips':'')+'" title="See before and after"><small>'+(flips?'WAS '+(s.log.victor?s.name(s.log.victor).toUpperCase():'A DRAW')+', NOW':'STILL')+'</small><b>'+verdict(log)+'</b>'+
    '<strong>'+s.log.totals.join('–')+to+log.totals.join('–')+'</strong><small>'+effect+' ↗</small></button>'+
    '<p><button data-act="effects" title="Full changed hash">WHAT IF #'+hash.slice(0,8)+'</button><button data-act="restore">↶ ORIGINAL</button></p></div></section>'
}

export function effects(s) {
  const {index,seat,log,hash,next}=s.trial
  const row=log.entries[index]
  function compare(i) {
    const changed=log.entries[i]
    return '<h3>Playing '+changed.playing+' · Order '+changed.order+'</h3><div class="effects">'+[s.log,log].map((l,j)=>{
      const r=l.entries[i]
      return '<section><b>'+(j?'WHAT IF':'ORIGINAL')+'</b>'+r.bids.map(b=>
        '<p>'+s.name(b.id)+' · '+b.before+' left · '+bidLabel(b)+' ('+escapeHTML(b.reason)+')</p>').join('')+
        '<strong>'+winner(s,r)+' +'+r.gain+'</strong></section>'
    }).join('')+'</div>'
  }
  return '<h2>What if · '+s.name(row.bids[seat-1].id)+' '+bidLabel(row.bids[seat-1])+'</h2>'+
    compare(index)+(next<0?'<p>No later bid changed because of capacity.</p>':'<p>First later decision changed by capacity</p>'+compare(next))+
    '<p>Final · '+log.bots.map((id,i)=>s.name(id)+' '+s.log.totals[i]+' → '+log.totals[i]).join('　')+'</p>'+
    '<b>What if SHA-256</b><code>'+hash+'</code><button data-act="restore">↶ Original</button>'
}
