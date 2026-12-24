import { face, coat } from './dispatchers.js'

// Every bot stands on the crates it earned: the height of a stack is its league points.
function stack(row, i, last, top) {
  const {bot,w,d,l,average,points} = row
  const mood = i===0 ? 'win' : i===last ? 'lost' : 'ready'
  return '<div class="rank" style="--coat:'+coat(bot.id)[1]+';--shade:'+coat(bot.id)[2]+';--rise:'+(top ? points/top : 0).toFixed(3)+'">'+
    '<div class="stand">'+face(bot.id,0,mood,true)+'<div class="pile"><big>'+points+'<small>PTS</small></big></div></div>'+
    '<div class="plate"><i>'+(i+1)+'</i><strong>'+bot.name+'</strong><div class="record">'+[[w,'WON'],[d,'DRAW'],[l,'LOST']].map(([n,word])=>'<b>'+n+'<small>'+word+'</small></b>').join('')+'</div><span>AVG '+average.toFixed(1)+'</span></div></div>'
}

export function leaderboard(s) {
  const {table, games, seeds} = s.league
  const head = bot => '<b title="'+bot.name+'">'+face(bot.id,0,'head',true)+'</b>'
  return '<div class="heading"><h1>LEADERBOARD</h1><div class="basis"><strong>'+games.length+' DUELS</strong>ROUND ROBIN · BOTH SEAT ORDERS</div>'+
    '<div class="points"><b>WIN 3</b><b>DRAW 1</b><b>LOSS 0</b></div>'+
    '<button data-act="archive">'+(s.archive?'CURRENT SIX':'INCLUDE V1 BOTS')+'</button></div>'+
    '<main class="league"><section class="ranks '+(table.length>6?'many':'')+'" style="--count:'+table.length+'">'+
    table.map((row,i)=>stack(row,i,table.length-1,table[0].points)).join('')+
    (table.length>6?'':'<p class="idea"><b>'+table[0].bot.name+'</b> '+table[0].bot.idea.replace(/^./,c=>c.toLowerCase())+'</p>')+
    '</section><section class="matrix" style="--size:'+(table.length+1)+'"><h2>HEAD TO HEAD</h2><p>Row’s wins in '+seeds.length+' duels · click to replay</p><div><span></span>'+
    table.map(({bot})=>head(bot)).join('')+
    table.map(({bot,pairs},i)=>head(bot)+table.map(({bot:opp},j)=>{
      const p = pairs[opp.id]
      if (!p) return '<span class="self"></span>'
      return '<button data-pair="'+i+'-'+j+'" class="'+(p.w>p.l?'higher':p.w<p.l?'lower':'level')+'" title="'+bot.name+' vs '+opp.name+' · '+p.w+'W '+p.d+'D '+p.l+'L">'+p.w+'</button>'
    }).join('')).join('')+'</div></section></main>'+
    '<div class="notes"><b>EQUAL POINTS: HIGHER AVERAGE SCORE LEADS</b><code>SEEDS '+seeds.join(' ')+'</code></div>'
}

export function pairDetails(s,pair) {
  const [a,b] = pair.split('-').map(n=>s.league.table[Number(n)].bot)
  const games = s.league.table.find(r=>r.bot===a).pairs[b.id].games
  return '<h2>'+a.name+' vs '+b.name+'</h2><p>Select a seed to open its replay</p>'+games.map(g=>
    '<button class="game" data-run="'+[...g.bots,g.seed,59].join(',')+'">SEED '+g.seed+'　'+a.name+' '+g.totals[g.bots.indexOf(a.id)]+'　'+b.name+' '+g.totals[g.bots.indexOf(b.id)]+'　↗</button>').join('')
}
