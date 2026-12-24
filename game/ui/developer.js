import { botMenu } from './arena.js'
import { escapeHTML } from './ruler.js'

export const template = `export default function bid(view) {
  const { size, ceiling, capacity,
          order, left } = view
  const cost = 3 * size
  if (size > capacity) return null
  if (ceiling <= cost) return null
  const room = ceiling - cost
  const share = left < 5 ? 0.5 : 0.7
  return cost + Math.ceil(room * share)
}`
export function developer(s) {
  const row = s.log.entries[s.cursor]
  const values = [
    ['size',1,5,row.size],['ceiling',8,28,row.ceiling],
    ['capacity',0,24,row.bids[0].before],['order',1,30,row.order]
  ]
  const local = s.locals.length>=2 ?
    '<div class="loaded"><b>'+s.locals.slice(-2).map(b=>b.name).join(' → ')+'</b> <button data-act="duelLocal">DUEL</button> <button data-act="compareLocal">COMPARE</button></div>':
    '<b>FROZEN INPUT　→　INTEGER BID OR NULL</b>'
  return '<div class="heading"><h1>BOT WORKSHOP</h1>'+local+'</div>'+
    '<main class="developer"><section><h2>01　WRITE A BOT</h2><pre>'+escapeHTML(template)+'</pre>'+
    '<button data-act="template">COPY TEMPLATE</button> <button data-act="local">LOAD LOCAL .JS FILES</button>'+
    '<p>Choose two trusted files to compare. Code runs in this page until reload. State between calls can break replays. Use pure functions.</p></section>'+
    '<section><h2>02　TEST ONE ORDER</h2><form id="probe">'+botMenu(s,s.local||s.log.bots[0],'probeBot','Strategy')+
    '<div class="inputs">'+values.map(([name,min,max,value])=>'<label>'+name+'<input type="number" name="'+name+'" value="'+value+'" min="'+min+'" max="'+max+'" required></label>').join('')+'</div>'+
    '<pre id="visible"></pre><button>RUN ONE ORDER</button> <div id="returned" aria-live="polite"></div></form><p>Left counts future orders. Bid above 3 × size, up to the ceiling. Seat 1 wins ties.</p><div id="tester"></div></section></main>'+
    '<div class="interface"><b>03　DUEL LOG · SEED '+s.log.seed+'　'+s.proof.original.slice(0,8)+'</b><button data-act="export">EXPORT LOG</button><button data-act="import">IMPORT LOG</button><button data-act="proof">SHA-256</button></div>'
}

export async function loadStrategy(file) {
  if (!file.name.endsWith('.js') || file.size>200000) throw Error('Choose a .js file under 200 KB.')
  const url = URL.createObjectURL(new Blob([file],{type:'text/javascript'}))
  try {
    const module = await import(url)
    if (typeof module.default !== 'function') throw Error('Expected export default function bid(view).')
    return module.default
  } catch (e) {
    if (e instanceof TypeError) throw Error('Module blocked or missing an import. This host may forbid local modules. Try a local static server.')
    throw e
  } finally {
    URL.revokeObjectURL(url)
  }
}
