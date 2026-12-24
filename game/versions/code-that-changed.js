// Line difference of the two strategies as they are loaded, so the comparison starts from the real code.
export function codeThatChanged(before, after) {
  const a = sourceLines(before), b = sourceLines(after)
  const longest = Array.from({length:a.length+1},()=>Array(b.length+1).fill(0))
  for (let i=a.length-1;i>=0;i--) {
    for (let j=b.length-1;j>=0;j--) {
      longest[i][j] = a[i].trim() === b[j].trim() ? 1+longest[i+1][j+1] : Math.max(longest[i+1][j],longest[i][j+1])
    }
  }
  const lines = []
  let i = 0, j = 0
  while (i<a.length || j<b.length) {
    if (i<a.length && j<b.length && a[i].trim() === b[j].trim()) {
      lines.push({mark:' ',text:b[j]})
      i++
      j++
    } else if (i<a.length && (j===b.length || longest[i+1][j] >= longest[i][j+1])) lines.push({mark:'-',text:a[i++]})
    else lines.push({mark:'+',text:b[j++]})
  }
  return lines
}

// The name of a function is not a change in behaviour, and neither is a comment or a blank line.
export function sourceLines(strategy) {
  return String(strategy).replace(/^function\s*[\w$]*/,'function bid').split('\n')
    .filter(text=>text.trim() && !text.trim().startsWith('//'))
}

// The first changed lines with a little of their surroundings.
export function changedLines(lines, limit=3) {
  const first = lines.findIndex(line=>line.mark!==' ')
  if (first<0) return []
  const changed = lines.filter(line=>line.mark!==' ')
  if (changed.length>=limit) return changed.slice(0,limit)
  const start = Math.max(0,Math.min(first-1,lines.length-limit))
  return lines.slice(start,start+limit)
}
