import { face } from './dispatchers.js'

export function leaderboard(s) {
  const {table, games, seeds} = s.league
  return '<div class="heading"><h1>LEADERBOARD</h1><div><strong>'+games.length+' DUELS</strong><br>ROUND ROBIN · BOTH SEATS</div>'+
    '<button data-act="archive">'+(s.archive?'CURRENT SIX':'INCLUDE V1 BOTS')+'</button></div>'+
    '<main class="league"><section class="ranks"><div class="rank"><span>#</span><span></span><span>BOT</span><span>W</span><span>D</span><span>L</span><span>AVG</span><span>PTS</span></div>'+
    table.map((row,i)=>'<div class="rank"><b>'+String(i+1).padStart(2,'0')+'</b>'+face(row.bot.id,i%2,i===0?'win':'ready')+
      '<strong>'+row.bot.name+'</strong><b>'+row.w+'</b><b>'+row.d+'</b><b>'+row.l+'</b><span>'+row.average.toFixed(1)+'</span><big>'+row.points+'</big></div>').join('')+
    '</section><section class="matrix" style="--size:'+(table.length+1)+'"><h2>HEAD TO HEAD</h2><p>Row wins of '+seeds.length+' · Click for replay</p><div><b>VS</b>'+
    table.map((_,i)=>'<b>'+(i+1)+'</b>').join('')+
    table.map(({bot,pairs},i)=>'<b>'+(i+1)+'</b>'+table.map(({bot:opp},j)=>{
      const p = pairs[opp.id]
      if (!p) return '<span>—</span>'
      return '<button data-pair="'+i+'-'+j+'" class="'+(p.w>p.l?'higher':p.w<p.l?'lower':'level')+'" title="'+bot.name+' vs '+opp.name+' · '+p.w+'W '+p.d+'D '+p.l+'L">'+p.w+'</button>'
    }).join('')).join('')+'</div></section></main>'+
    '<div class="notes">WIN 3　 DRAW 1　 LOSS 0　 /　 TIES BY AVERAGE SCORE <code>SEEDS　'+seeds.join('　')+'</code></div>'
}

export function pairDetails(s,pair) {
  const [a,b] = pair.split('-').map(n=>s.league.table[Number(n)].bot)
  const games = s.league.table.find(r=>r.bot===a).pairs[b.id].games
  return '<h2>'+a.name+' vs '+b.name+'</h2><p>Select a seed to open its replay</p>'+games.map(g=>
    '<button class="game" data-run="'+[...g.bots,g.seed,59].join(',')+'">SEED '+g.seed+'　'+a.name+' '+g.totals[g.bots.indexOf(a.id)]+'　'+b.name+' '+g.totals[g.bots.indexOf(b.id)]+'　↗</button>').join('')
}
