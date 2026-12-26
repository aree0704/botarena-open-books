import { face, coat } from './dispatchers.js'

// Every bot stands on the crates it earned: the height of a stack is its league points.
function stack(row, i, last, top) {
  const {bot,w,d,l,average,points} = row
  const mood = i===0 ? 'win' : i===last ? 'lost' : 'ready'
  return '<div class="rank" style="--coat:'+coat(bot.id)[1]+';--shade:'+coat(bot.id)[2]+';--rise:'+(top ? points/top : 0).toFixed(3)+'">'+
    '<div class="stand">'+face(bot.id,0,mood,true)+'<div class="pile"><big>'+points+'<small>PTS</small></big></div></div>'+
    '<div class="plate"><i>'+(i+1)+'</i><strong>'+bot.name+'</strong>'+
    '<div class="record" title="'+w+' won, '+d+' drawn, '+l+' lost">'+[w,d,l].map(n=>'<b>'+n+'</b>').join('-')+'</div><small>WON-DRAW-LOST</small>'+
    '<div class="average">'+average.toFixed(1)+'</div><small>AVERAGE SCORE</small></div></div>'
}

export function leaderboard(s) {
  const {table, games, seeds, rules} = s.league
  return '<div class="heading"><h1>LEADERBOARD</h1><div class="basis"><strong>'+games.length+' DUELS</strong></div>'+
    '<div class="audit2 '+(rules.ok?'good':'bad')+'" title="The rule check judged every order of all '+games.length+' duels again">RULES '+rules.passed+'/'+rules.total+(rules.ok?' ✓':' ×')+'</div>'+
    '<button data-act="archive">'+(s.archive?'CURRENT<br>SIX':'INCLUDE<br>V1 BOTS')+'</button></div>'+
    '<main class="league"><section class="ranks '+(table.length>6?'many':'')+'" style="--count:'+table.length+'">'+
    table.map((row,i)=>stack(row,i,table.length-1,table[0].points)).join('')+
    (table.length>6?'':'<p class="idea"><b>'+table[0].bot.name+'</b> '+table[0].bot.idea.replace(/^./,c=>c.toLowerCase())+'</p>')+
    '</section><section class="matrix" style="--size:'+table.length+'"><h2>HEAD TO HEAD</h2><div>'+
    // Each bot stands on the diagonal: its own wins lie in its row, its opponents' in its column.
    table.map(({bot,pairs},i)=>table.map(({bot:opp},j)=>{
      const p = pairs[opp.id]
      if (!p) return '<b class="self" title="'+bot.name+'">'+face(bot.id,0,'head',true)+'</b>'
      return '<button data-pair="'+i+'-'+j+'" class="'+(p.w>p.l?'higher':p.w<p.l?'lower':'level')+'" title="'+bot.name+' vs '+opp.name+' · '+p.w+'W '+p.d+'D '+p.l+'L">'+p.w+'</button>'
    }).join('')).join('')+'</div><p>Row’s wins against column, of '+seeds.length+' · click: replay</p></section></main>'+
    '<div class="notes"><b>ROUND ROBIN, BOTH SEATS · WIN 3, DRAW 1, LOSS 0 · EQUAL POINTS: HIGHER AVERAGE LEADS</b><code>SEEDS '+seeds.join(' ')+'</code></div>'
}

export function pairDetails(s,pair) {
  const [a,b] = pair.split('-').map(n=>s.league.table[Number(n)].bot)
  const games = s.league.table.find(r=>r.bot===a).pairs[b.id].games
  return '<h2>'+a.name+' vs '+b.name+'</h2><p>Select a seed to open its replay</p>'+games.map(g=>
    '<button class="game" data-run="'+[...g.bots,g.seed,59].join(',')+'">SEED '+g.seed+'　'+a.name+' '+g.totals[g.bots.indexOf(a.id)]+'　'+b.name+' '+g.totals[g.bots.indexOf(b.id)]+'　↗</button>').join('')
}
