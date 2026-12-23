import { paints } from './dispatchers.js'

export const escapeHTML = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])

export function bidLabel(offer) {
  if (offer.reason === 'pass') return 'PASS'
  if (offer.reason === 'exception') return 'ERROR'
  const value = String(offer.bid)
  return value.length > 7 ? 'INVALID' : escapeHTML(value)
}
export const pad = n => String(n).padStart(2,'0')
export const valid = offer => offer.reason === 'valid'

function envelope(s,label,status,sealed) {
  const color = paints[s]
  const x = s ? 266 : 40
  const statusColor = status==='VALID'?'#00733e':'#111518'
  const size = label.length<=2?80:label.length<=4?49:33
  return '<g transform="translate('+x+' 0)" stroke-width="3" stroke-linejoin="round">'+
    (sealed ? '<rect x="0" y="22" width="170" height="80" rx="4" fill="'+color+'"/><path d="M0 24L85 83L170 24" fill="none"/>' :
    '<path d="M0 42L74 6Q85 0 96 6L170 42V104H0Z" fill="#111518"/>'+
    '<rect x="10" y="12" width="150" height="87" rx="5" fill="'+color+'"/>'+
    '<path d="M0 42L65 94H105L170 42V103H0Z" fill="'+color+'"/>'+
    '<path d="M0 42L65 94H105L170 42V103H0Z" fill="white" fill-opacity=".23"/>')+
    '<text x="85" y="80" fill="white" stroke="none" font-size="'+size+'">'+label+'</text>'+
    '<rect x="28" y="89" width="114" height="27" fill="white" stroke-width="2.5"/>'+
    '<text x="85" y="110" font-size="21" fill="'+statusColor+'" stroke="none">'+(s?'◆':'●')+' '+(s+1)+' · '+status+'</text></g>'
}

export function priceRuler(row, sealed=false, prefix='main') {
  const {bids,cost,ceiling} = row
  const x = value => 28 + value * 15
  const hatch = 'url(#stripe-'+prefix+')'
  let ticks = '', pointers = '', markers = '', cards = ''
  for (let n=0;n<=28;n++) {
    ticks += '<path d="M'+x(n)+' 151v'+(n%5?8:14)+'" stroke-width="2"/>'
  }
  bids.forEach((b,s) => {
    const status = sealed ? 'SEALED' : valid(b) ? 'VALID' : b.reason === 'pass' ? 'PASS' : 'INVALID'
    cards += envelope(s, sealed ? '?' : bidLabel(b), status, sealed)
    if (sealed || typeof b.bid !== 'number') return
    const color = paints[s], centre = s ? 351 : 125
    const target = x(Math.max(0, Math.min(28, b.bid)))
    const tie = bids[0].bid === bids[1].bid
    const point = target + (tie ? s ? 9 : -9 : 0)
    pointers += '<path stroke="'+color+'" fill="none" stroke-width="5" d="M'+centre+' 104L'+point+' 137L'+target+' 151"/>'
    markers += s ? '<path d="M'+point+' 129l9 9 -9 9 -9 -9Z" fill="'+color+'" stroke-width="2"/>' :
      '<circle cx="'+point+'" cy="138" r="8" stroke-width="2" fill="'+color+'"/>'
  })
  return '<svg class="ruler" viewBox="0 0 476 210" aria-label="Cost '+cost+', ceiling '+ceiling+'"><defs><pattern id="stripe-'+prefix+'" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="#111518" stroke-width="2"/></pattern></defs>'+
    '<g stroke="#111518" text-anchor="middle" font-weight="800">'+
    '<rect x="20" y="150" width="436" height="27" fill="'+hatch+'" stroke-width="3"/>'+
    (ceiling>cost?'<rect x="'+(x(cost)+7.5)+'" y="150" width="'+((ceiling-cost)*15)+'" height="27" fill="#c5f6d6" stroke-width="3"/>':'')+
    ticks+pointers+markers+cards+
    '<g fill="#111518" stroke="none" font-size="25"><text x="20" y="203" text-anchor="start">COST '+cost+'</text>'+
    '<text x="235" y="203" fill="'+(ceiling>cost?'#00733e':'#111518')+'">'+(ceiling>cost?'VALID '+(cost+1)+'–'+ceiling:'NO RANGE')+'</text>'+
    '<text x="456" y="203" text-anchor="end">CEILING '+ceiling+'</text></g></g></svg>'
}
