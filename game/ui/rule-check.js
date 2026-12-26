import { theRules } from '../rules/check-every-order.js'
import { bidLabel, pad, valid } from './ruler.js'

const tick = ok => '<i>'+(ok?'✓':'×')+'</i>'

export function ruleBadge(check, words='RULE CHECK') {
  return '<button class="rulecheck '+(check.ok?'good':'bad')+'" data-act="rules" title="A second function judged every order of both playings again">'+
    '<span>'+words+'</span><b>'+check.passed+'/'+check.total+'</b><em>'+(check.ok?'✓':'×')+'</em></button>'
}

// The five verdicts on one order, each with the numbers it was reached from.
export function ruleLines(row, verdict) {
  const {bids,winner,cost,ceiling,size,gain} = row
  const best = bids[winner-1], other = bids[2-winner]
  const offer = b => (typeof b.bid === 'number' && !valid(b) ? 'NOT ' : '')+bidLabel(b)
  const text = {
    valid: ceiling <= cost ? 'NO VALID RANGE' : 'VALID '+(cost+1)+'–'+ceiling+': '+bids.map(offer).join(', '),
    winner: !winner ? 'NOBODY WINS' : !valid(other) ? 'ONLY VALID BID: '+bidLabel(best) :
      best.bid === other.bid ? 'TIE '+bidLabel(best)+' = '+bidLabel(other)+': SEAT 1' : 'LOWEST: '+bidLabel(best)+' < '+bidLabel(other),
    earns: winner ? 'EARNS '+bidLabel(best)+' − '+cost+' = +'+gain : 'NOBODY EARNS',
    space: winner ? 'SPACE '+best.before+' − '+size+' = '+best.capacity : 'SPACE UNCHANGED',
    same: 'SAME ORDER TWICE'
  }
  return Object.keys(theRules).map(rule =>
    '<li class="'+(verdict[rule]?'kept':'broken')+'" title="'+theRules[rule]+'">'+tick(verdict[rule])+text[rule]+'</li>').join('')
}

export function ruleDetails(check) {
  return '<div class="details ruleDetails"><h2>'+(check.ok?'✓':'×')+' RULE CHECK '+check.passed+'/'+check.total+'</h2>'+
    '<p>A second function reads the finished log and judges every order of both playings again. It shares no code with the engine that played them.</p><ol>'+
    Object.entries(theRules).map(([rule,text])=>'<li class="'+(check.byRule[rule]===check.total?'kept':'broken')+'">'+tick(check.byRule[rule]===check.total)+
      '<span>'+text+'</span><b>'+check.byRule[rule]+'/'+check.total+'</b></li>').join('')+'</ol>'+
    (check.ok?'<p>An edit that still obeys the rules passes here. The hash comparison with the re-run finds it.</p>':
      '<p>Open an order that breaks a rule</p>'+check.failed.slice(0,12).map(i=>'<button data-go="'+i+'">P'+(i<30?1:2)+' #'+pad(i%30+1)+'</button> ').join(''))+'</div>'
}
