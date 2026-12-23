export function exportLog(log) {
  return JSON.stringify(log, null, 2)
}

export function importLog(text) {
  check(typeof text === 'string' && text.length <= 500000, 'file size')
  let data
  try { data = JSON.parse(text) } catch { throw Error('Unreadable JSON. Select a duel log ending in .json.') }
  fields(data, 'format seed bots tiePriority entries totals victor', 'log fields')
  const { format, seed, bots, tiePriority, totals, victor } = data
  check(format === 'BotArena/1' && integer(seed,0,999999), 'format or seed')
  check(Array.isArray(bots) && bots.length === 2 && bots[0] !== bots[1] &&
    bots.every(id => typeof id === 'string' && /^[a-z0-9_-]{1,40}$/.test(id)), 'bot IDs')
  check(integer(tiePriority,1,2) && (victor === null || bots.includes(victor)) &&
    Array.isArray(totals) && totals.length === 2 && totals.every(n => integer(n)), 'summary')
  check(Array.isArray(data.entries) && data.entries.length === 60, 'entry count (expected 60)')
  const entries = data.entries.map((row,i) => {
    const label = 'entry ' + (i+1)
    fields(row, 'playing order size ceiling cost bids winner outcome gain', label)
    const {playing, order, size, ceiling, cost, winner, outcome, gain} = row
    check(playing === 1 + Math.floor(i/30) && order === 1 + i%30 &&
      integer(size,1,5) && integer(ceiling,8,28) && integer(cost,0,28) &&
      (winner === null || integer(winner,1,2)) && integer(gain,0,28) &&
      typeof outcome === 'string' && outcome.length <= 60, label)
    check(Array.isArray(row.bids) && row.bids.length === 2, label + ' bids')
    const bids = row.bids.map((offer,s) => {
      fields(offer, 'id before bid reason capacity score total', label + ' offer')
      const {id,before,bid,reason,capacity,score,total} = offer
      check(id === bots[playing === 1 ? s : 1-s] && integer(before,0,24) && integer(capacity,0,24) &&
        integer(score) && integer(total) && typeof reason === 'string' && reason.length <= 60 &&
        (bid === null || Number.isFinite(bid) || typeof bid === 'string' && bid.length <= 48), label + ' bid')
      return {id,before,bid,reason,capacity,score,total}
    })
    return {playing,order,size,ceiling,cost,bids,winner,outcome,gain}
  })
  return {format,seed,bots,tiePriority,entries,totals,victor}
}

export function compareLogs(log, rerun) {
  const original = duelLogSHA256(log), repeated = duelLogSHA256(rerun)
  const first = log.entries.findIndex((entry,i) => JSON.stringify(entry) !== JSON.stringify(rerun.entries[i]))
  return {original, repeated, match: original === repeated, first}
}

function check(ok, field) {
  if (!ok) throw Error('Invalid ' + field + '. Use a complete BotArena/1 log.')
}
function integer(n, min=0, max=1500) {
  return Number.isInteger(n) && n >= min && n <= max
}
function fields(record, names, label) {
  check(record && Object.getPrototypeOf(record) === Object.prototype &&
    Object.keys(record).sort().join(' ') === names.split(' ').sort().join(' '), label)
}

import { duelLogSHA256 } from '../replay/duel-log-hash.js'
