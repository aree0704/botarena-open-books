// The lead after every order, first bot minus second. With a changed bid the line forks at that order.
export function leadAfterEveryOrder(log) {
  return log.entries.map(({playing,bids:[a,b]}) => playing === 1 ? a.total-b.total : b.total-a.total)
}

const signed = n => n>0?'+'+n:n<0?'−'+-n:'0'

export function leadChart(log, name, trial, width=1224, height=268) {
  // The line starts a few orders before the fork, so that the part that differs is large.
  const fork = trial.index, from = Math.max(0,Math.min(fork-5,48))
  const before = leadAfterEveryOrder(log), after = leadAfterEveryOrder(trial.log)
  const seen = [...before,...after].filter((_,i)=>i%60>=from-1)
  // Room for a line of large type on both sides of level.
  const top = Math.max(14,...seen)+2, bottom = Math.min(-13,...seen)-1
  const left = 14, right = width-150, column = (right-left)/(60-from)
  const x = i => left+(i-from+1)*column
  const y = v => 10+(top-v)*(height-20)/(top-bottom)
  const corners = (l,first) => {
    let level = first ? before[first-1] : 0
    const list = [[x(first-1),y(level)]]
    for (let i=first;i<60;i++) {
      list.push([x(i-.5),y(level)])
      level = l[i]
      list.push([x(i-.5),y(level)])
    }
    list.push([x(59),y(level)])
    return list
  }
  const path = list => 'M'+list.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')
  const zero = y(0)
  const old = path(corners(before,from)), fresh = path(corners(after,fork))
  const between = path([...corners(after,fork),...corners(before,fork).reverse()])+'Z'
  const ends = [y(before[59]),y(after[59])]
  // Keep the two final leads apart when they end close together.
  if (Math.abs(ends[0]-ends[1])<62) {
    const middle = Math.max(66,Math.min(height-66,(ends[0]+ends[1])/2)), upper = after[59]>=before[59]?1:0
    ends[upper] = middle-31
    ends[1-upper] = middle+31
  }
  const tag = (at,value,fill,ink) => '<g transform="translate('+(right+12)+' '+(Math.max(30,Math.min(height-30,at))-28)+')"><rect width="126" height="56" fill="'+fill+'" stroke="#111518" stroke-width="4"/>'+
    '<text x="63" y="47" text-anchor="middle" font-size="58" fill="'+ink+'">'+signed(value)+'</text></g>'
  const hits = log.entries.slice(from).map((row,k)=>{
    const i = from+k
    return '<rect data-go="'+i+'" x="'+(x(i)-column).toFixed(1)+'" y="0" width="'+column.toFixed(1)+'" height="'+height+'" fill="transparent"><title>Playing '+row.playing+', order '+row.order+' · lead '+before[i]+' → '+after[i]+'</title></rect>'
  }).join('')
  return '<svg class="lead" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Lead after every order, original and what if">'+
    '<defs><pattern id="gained" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff3a6"/><path d="M0 14L14 0M-3 3L3 -3M11 17L17 11" stroke="#ffda24" stroke-width="5"/></pattern></defs>'+
    '<rect width="'+width+'" height="'+zero+'" fill="#fff"/><rect y="'+zero+'" width="'+width+'" height="'+(height-zero)+'" fill="#d5dde6"/>'+
    '<path d="'+between+'" fill="url(#gained)"/>'+
    '<path d="M'+x(fork-.5).toFixed(1)+' 0V'+(fork-from<8?height-66:height)+'" stroke="#111518" stroke-width="3" stroke-dasharray="9 7"/>'+
    '<path d="M0 '+zero+'H'+width+'" stroke="#111518" stroke-width="4"/>'+
    '<g font-size="50" font-weight="800" fill="#111518"><text x="'+(right-8)+'" y="52" text-anchor="end">'+name(log.bots[0]).toUpperCase()+' AHEAD</text>'+
    '<text x="16" y="'+(height-13)+'">'+name(log.bots[1]).toUpperCase()+' AHEAD</text></g>'+
    '<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="'+old+'" stroke="#5a6672" stroke-width="13"/>'+
    '<path d="'+fresh+'" stroke="#111518" stroke-width="25"/><path class="fork" d="'+fresh+'" stroke="#ffda24" stroke-width="14"/></g>'+
    '<g font-weight="800" transform="translate('+x(fork-.5).toFixed(1)+' '+y(fork?before[fork-1]:0)+')"><circle r="29" fill="#ef4023" stroke="#111518" stroke-width="5"/>'+
    '<text y="14" text-anchor="middle" font-size="40" fill="#fff">'+log.entries[fork].order+'</text></g>'+
    '<g font-weight="800">'+tag(ends[0],before[59],'#5a6672','#fff')+tag(ends[1],after[59],'#ffda24','#111518')+'</g>'+hits+'</svg>'
}
