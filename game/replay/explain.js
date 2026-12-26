export function winningBid(row, seat) {
  const offer = row.bids[seat], other = row.bids[1-seat]
  if (row.ceiling <= row.cost) return 'No valid bid exists'
  if (offer.before < row.size) return 'Needs '+row.size+' units · only '+offer.before+' left'
  const limit = other.reason === 'valid' ? other.bid - seat : row.ceiling
  if (limit <= row.cost) return 'No winning bid · Seat 1 has priority'
  return 'Bid '+limit+' to win'+(other.reason === 'valid' && seat === 0 ? ' on a tie' : '')
}

// The verdict in one sentence, and what it cost and brought the winner.
export function whyItWasWon(row, name) {
  const {bids, winner, size, cost, ceiling, gain} = row
  const broken = bids.filter(({reason}) => !['valid','pass'].includes(reason)).map(({reason}) => reason).join(' / ')
  if (!winner) {
    const cause = cost >= ceiling ? 'no valid bid exists' : broken ? 'no bid is valid' :
      bids.every(({before}) => before < size) ? 'neither bot has room' : 'both pass'
    return ['Nobody wins: '+cause, cost >= ceiling ? 'Ceiling '+ceiling+', cost '+cost+': 0 points' : broken ? 'Invalid: '+broken : 'No space spent, 0 points']
  }
  const {id, bid} = bids[winner-1], other = bids[2-winner]
  const cause = other.reason !== 'valid' ? bid+' is the only valid bid' :
    other.bid === bid ? 'both bid '+bid+', ties go to Seat 1' : bid+' is the lowest valid bid'
  return [name(id)+' wins: '+cause, 'Spends '+size+(size > 1 ? ' units' : ' unit')+', earns '+bid+' − '+cost+' = +'+gain]
}

export function explanation(row, name) {
  const {bids, winner, size, cost, ceiling} = row
  const [a,b] = bids
  const title = i => name(bids[i].id)
  const status = i => {
    const {bid,reason} = bids[i]
    if (reason === 'pass') return title(i)+' passed'
    if (reason === 'valid') return title(i)+' bid '+bid
    return title(i)+' invalid ('+reason+')'
  }
  if (cost >= ceiling) return 'No valid bid exists. Cost '+cost+' meets or exceeds ceiling '+ceiling+'.'
  if (!winner) return status(0)+' and '+status(1)+'. Nobody scores.'
  if (a.reason === 'valid' && b.reason === 'valid') {
    if (a.bid === b.bid) return 'Both bid '+a.bid+', so '+title(0)+' wins with Seat 1 priority.'
    const low = winner - 1, high = 1 - low
    return status(low)+' and '+status(high)+'. The lower valid bid wins by '+Math.abs(a.bid-b.bid)+'.'
  }
  return status(2-winner)+'. '+title(winner-1)+' wins with '+bids[winner-1].bid+' for '+size+' units.'
}
