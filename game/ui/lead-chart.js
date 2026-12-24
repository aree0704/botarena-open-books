// The lead after every order, first bot minus second. With a changed bid the line forks at that order.
export function leadAfterEveryOrder(log) {
  return log.entries.map(({playing,bids:[a,b]}) => playing === 1 ? a.total-b.total : b.total-a.total)
}

export function leadChart(log, name, cursor, trial=null, width=620, height=184) {
  const from = trial && trial.index >= 30 ? 30 : 0
  const lines = [log,...(trial?[trial.log]:[])].map(leadAfterEveryOrder)
  const seen = lines.flatMap(l=>l.slice(from))
  const top = Math.max(8,...seen), bottom = Math.min(-8,...seen)
  const left = 12, right = width-16
  const x = i => left+(i-from+1)*(right-left)/(60-from)
  const y = v => 14+(top-v)*(height-28)/(top-bottom)
  const start = from ? lines[0][from-1] : 0
  const steps = (l,first,last) => {
    let d = 'M'+x(first-1).toFixed(1)+' '+y(first===from?start:l[first-1]).toFixed(1)
    for (let i=first;i<=last;i++) d += 'H'+x(i).toFixed(1)+'V'+y(l[i]).toFixed(1)
    return d
  }
  const zero = y(0)
  const fork = trial ? trial.index : null
  const end = (l,fill,shape) => '<g stroke="#111518" stroke-width="4" fill="'+fill+'" transform="translate('+x(59).toFixed(1)+' '+y(l[59]).toFixed(1)+')">'+shape+'</g>'
  const hits = log.entries.slice(from).map((row,k)=>{
    const i = from+k
    return '<rect data-go="'+i+'" x="'+(x(i)-(right-left)/(60-from)).toFixed(1)+'" y="0" width="'+((right-left)/(60-from)).toFixed(1)+'" height="'+height+'" fill="transparent"><title>Playing '+row.playing+', order '+row.order+' · lead '+lines[0][i]+(trial?' → '+lines[1][i]:'')+'</title></rect>'
  }).join('')
  return '<svg class="lead" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Lead after every order'+(trial?', original and what if':'')+'">'+
    '<rect x="0" y="0" width="'+width+'" height="'+zero+'" fill="#ffffff"/><rect x="0" y="'+zero+'" width="'+width+'" height="'+(height-zero)+'" fill="#dfe5ec"/>'+
    '<path d="M0 '+zero+'H'+width+'" stroke="#111518" stroke-width="3"/>'+
    '<g font-size="25" font-weight="800" fill="#111518"><text x="'+(width-12)+'" y="31" text-anchor="end">'+name(log.bots[0]).toUpperCase()+' AHEAD ▲</text>'+
    '<text x="14" y="'+(height-11)+'">'+name(log.bots[1]).toUpperCase()+' AHEAD ▼</text></g>'+
    (from===0?'<path d="M'+x(29)+' 0V'+height+'" stroke="#111518" stroke-width="2" stroke-dasharray="4 6"/>':'')+
    '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
    '<path d="'+steps(lines[0],from,59)+'" stroke="#111518" stroke-width="7"'+(trial?' stroke-opacity=".62"':'')+'/>'+
    (trial?'<path d="'+steps(lines[1],fork,59)+'" stroke="#111518" stroke-width="17"/><path d="'+steps(lines[1],fork,59)+'" stroke="#ffda24" stroke-width="9"/>':'')+'</g>'+
    end(lines[0],'#ffffff','<circle r="8"/>')+
    (trial?end(lines[1],'#ffda24','<path d="M0 -13L13 0L0 13L-13 0Z"/>'):'')+
    '<path d="M'+x(cursor)+' 0V'+height+'" stroke="#ef4023" stroke-width="4" stroke-dasharray="9 6"/>'+
    (trial?'<circle cx="'+x(fork-1)+'" cy="'+y(lines[0][fork-1])+'" r="11" fill="#ef4023" stroke="#111518" stroke-width="4"/>':'')+hits+'</svg>'
}
