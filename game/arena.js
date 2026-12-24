function startSealedBidArena(seed, a, b) {
  const league = archive => roundRobin(archive ? strategies : [...roster,...strategies.filter(b=>b.file)],leagueSeeds,replayFromSeed)
  const compare = (a,b,opponents) => compareVersions(bot(a),bot(b),opponents.map(bot),leagueSeeds,replayFromSeed)
  const rerun = log => replayFromSeed(log.seed,...log.bots.map(bot))
  const verify = log => compareLogs(log,rerun(log))
  const name = id => bot(id)?.name ?? 'Unavailable'
  const log = replayFromSeed(seed,bot(a),bot(b))
  const state = {
    log, proof: verify(log), turn: turningPoint(log), cursor: 12, page: 0, speed: 1,
    sealed:false, running:false, imported:false, archive:false, list:false,
    bots: strategies, league: league(false), name,
    comparison: compare('taktik1','taktik',['sprint','marge','zufall'])
  }
  navigation(state)
  start(state, {
    run: replayFromSeed, bot, league, compare, verify, turningPoint,
    exportLog, importLog, sealedBid, visibleState, hash: duelLogSHA256
  })
}

import './rules/lowest-valid-bid-wins.js'
import './rules/same-orders-swapped-seats.js'
import { replayFromSeed, turningPoint } from './replay/replay-from-seed.js'
import { duelLogSHA256 } from './replay/duel-log-hash.js'
import './replay/what-if-one-bid-changes.js'
import { roundRobin, leagueSeeds } from './league/round-robin.js'
import { compareVersions } from './versions/orders-that-changed.js'
import { sealedBid, visibleState } from './bots/bot-interface.js'
import { exportLog, importLog, compareLogs } from './log/export-import-log.js'
import { bot, roster, strategies } from './bots/roster.js'
import { start } from './ui/controller.js'
import { navigation } from './ui/navigation.js'

startSealedBidArena(2701,'sprint','taktik')
