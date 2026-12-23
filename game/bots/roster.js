import { sprint, sprintV1 } from './sprint.js'
import { marge } from './marge.js'
import { taktikV1, taktikV2 } from './taktik.js'
import { zufall } from './zufall-fix.js'
import { sparfuchs } from './sparfuchs.js'
import { kante } from './kante.js'

export const roster = [
  { id: 'taktik', name: 'Taktik', version: 2, bid: taktikV2, idea: 'Paces capacity and skips thin margins' },
  { id: 'sprint', name: 'Sprint', version: 2, bid: sprint, idea: 'Bids low for volume' },
  { id: 'marge', name: 'Marge', bid: marge, idea: 'Targets a high margin' },
  { id: 'zufall', name: 'Zufall-fix', bid: zufall, idea: 'Rolls a fixed bid from the order' },
  { id: 'sparfuchs', name: 'Sparfuchs', bid: sparfuchs, idea: 'Saves space for rich orders' },
  { id: 'kante', name: 'Kante', bid: kante, idea: 'Hugs the ceiling' }
]
export const strategies = [...roster,
  { id: 'taktik1', name: 'Taktik v1', version: 1, bid: taktikV1, idea: 'Paces capacity' },
  { id: 'sprint1', name: 'Sprint v1', version: 1, bid: sprintV1, idea: 'Takes up to five points per order' }
]
export function bot(id) { return strategies.find(item => item.id === id) }
