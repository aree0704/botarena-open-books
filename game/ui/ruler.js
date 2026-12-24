import { paints } from './dispatchers.js'

export const escapeHTML = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])

export function bidLabel(offer) {
  if (offer.reason === 'pass') return 'PASS'
  if (offer.reason === 'exception') return 'ERROR'
  const value = String(offer.bid)
  return value.length > 7 ? 'INVALID' : escapeHTML(value)
}
// Reads as an arrow in the text, drawn as a solid one.
export const to = '<span class="to"> → </span>'
export const pad =n => String(n).padStart(2,'0')
export const valid = offer => offer.reason === 'valid'

// An opened envelope holds up its letter with the bid. The winning letter stands higher.
function envelope(s, label, status, sealed, won) {
  const color = paints[s], left = s ? 270 : 28
  const good = status === 'VALID'
  const size = label.length<=2?88:label.length<=4?58:38
  const rise = won ? 0 : 10
  const back = '<path d="M0 62L101 12L202 62V134H0Z" fill="'+(s?'#8c1c0a':'#0a2a8f')+'"/>'
  const letter = '<g class="letter"><rect x="22" y="'+(2+rise)+'" width="158" height="110" rx="4" fill="'+(won?'#fff':'#eceff3')+'"/>'+
    '<text x="101" y="'+((size===88?77:66)+rise)+'" fill="'+(won?color:'#4a525b')+'" stroke="none" font-size="'+size+'">'+label+'</text></g>'
  const front = '<path d="M0 62L74 104H128L202 62V136H0Z" fill="'+color+'"/><path d="M0 136L74 104H128L202 136Z" fill="#fff" fill-opacity=".22"/>'
  const closed = '<rect x="0" y="24" width="202" height="112" rx="5" fill="'+color+'"/><path d="M0 28L101 98L202 28" fill="#fff" fill-opacity=".2"/>'+
    '<circle cx="101" cy="84" r="25" fill="#ffda24"/><text x="101" y="97" fill="#111518" stroke="none" font-size="38">'+label+'</text>'
  return '<g transform="translate('+left+' 0)" stroke-width="4" stroke-linejoin="round">'+(sealed?closed:back+letter+front)+
    '<rect x="25" y="112" width="152" height="31" rx="3" fill="'+(good?'#00733e':'#fff')+'" stroke-width="3"/>'+
    '<text x="101" y="136" font-size="25" fill="'+(good?'#fff':'#111518')+'" stroke="none">'+(s?'◆':'●')+' '+(s+1)+' '+status+'</text></g>'
}

export function priceRuler(row, sealed=false, prefix='main') {
  const {bids,cost,ceiling,winner} = row
  const x = value => 26 + value * 16
  const hatch = 'url(#stripe-'+prefix+')'
  const open = ceiling > cost
  let ticks = '', pointers = '', cards = ''
  for (let n=0;n<=28;n++) ticks += '<path d="M'+x(n)+' 181v'+(n%5?9:17)+'" stroke-width="2.5"/>'
  const tie = bids[0].bid === bids[1].bid
  const place = b => x(Math.max(0, Math.min(28, b.bid)))
  const crossing = !tie && place(bids[0]) > place(bids[1])
  bids.forEach((b,s) => {
    const status = sealed ? 'SEALED' : valid(b) ? 'VALID' : b.reason === 'pass' ? 'PASS' : 'INVALID'
    const won = winner === s+1
    cards += envelope(s, sealed ? '?' : bidLabel(b), status, sealed, won)
    if (sealed || typeof b.bid !== 'number') return
    // The line runs from the envelope to the exact place of the bid. Its tip is the bid.
    const at = place(b), tip = at + (tie ? s ? 7 : -7 : 0)
    const level = crossing ? s ? 165 : 153 : 158
    const track = 'M'+(s ? 371 : 129)+' 144V'+level+'H'+tip+'V176'
    const arrow = '<g fill="none" stroke-linejoin="round"><path d="'+track+'" stroke-width="13"/><path d="'+track+'" stroke="'+paints[s]+'" stroke-width="7"/>'+
      '<path d="M'+(at-(tie?s?0:15:8))+' 172H'+(at+(tie?s?15:0:8))+'L'+at+' 201Z" fill="'+paints[s]+'" stroke-width="3"/></g>'
    pointers = won ? pointers+arrow : arrow+pointers
  })
  return '<svg class="ruler" viewBox="0 0 500 246" aria-label="Cost '+cost+', ceiling '+ceiling+'"><defs><pattern id="stripe-'+prefix+'" patternUnits="userSpaceOnUse" width="10" height="10"><path d="M-2 2L2 -2M0 10L10 0M8 12L12 8" stroke="#111518" stroke-width="3"/></pattern></defs>'+
    '<g stroke="#111518" text-anchor="middle" font-weight="800">'+
    '<rect x="16" y="180" width="468" height="33" fill="#d9dde2" stroke-width="4"/><rect x="16" y="180" width="468" height="33" fill="'+hatch+'" fill-opacity=".55" stroke-width="4"/>'+
    (open?'<rect x="'+(x(cost)+8)+'" y="180" width="'+((ceiling-cost)*16)+'" height="33" fill="#5fe39b" stroke-width="4"/>':'')+
    ticks+cards+pointers+
    '<g fill="#111518" stroke="none" font-size="29"><text x="16" y="240" text-anchor="start">COST '+cost+'</text>'+
    '<text x="'+(open?Math.max(212,Math.min(262,x((cost+ceiling)/2))):250)+'" y="240" fill="'+(open?'#00733e':'#111518')+'">'+(open?'VALID '+(cost+1)+'–'+ceiling:'NO RANGE')+'</text>'+
    '<text x="484" y="240" text-anchor="end">CEILING '+ceiling+'</text></g></g></svg>'
}
