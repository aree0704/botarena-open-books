// BotArena hands in its static duel engine, replay tools and four Chrome captures.
import { cpSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDossier } from './vendor/makefun-game.ts'

const base = fileURLToPath(new URL('.', import.meta.url))
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output'
const pictures = ['1-live-duel.png','2-replay.png','3-leaderboard.png','4-versions.png']
for (const name of pictures) {
  const file = join(base,'screenshots',name)
  if (!statSync(file,{throwIfNoEntry:false})?.isFile()) {
    throw Error('Missing BotArena capture '+name)
  }
  // Stop here rather than at the gate: a capture is a 1280 by 800 PNG of at most 256 KiB.
  const picture = readFileSync(file)
  if (picture.length > 262144) throw Error(name+' is over 256 KiB')
  if (picture.readUInt32BE(16) !== 1280 || picture.readUInt32BE(20) !== 800) throw Error(name+' is not 1280 by 800')
}
mkdirSync(out,{recursive:true})
for (const tree of ['game','screenshots']) {
  cpSync(join(base,tree),join(out,tree),{recursive:true})
}
const dossier = buildDossier(out,{
  text_max_bytes: 163840,
  screenshots: {max:4,max_bytes:262144},
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
})
writeFileSync(join(out,'dossier.json'),dossier)
