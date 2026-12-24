// The six dispatchers: one drawing per strategy, six moods, all plain SVG lit from the upper left.
const ink = '#111518'
const snow = '#fffef6'
const yellow = '#ffda24'
export const paints = ['#164ef4','#ef4023']

// light, base, shade. Seats own blue and vermilion, the league gives every bot its own coat.
const coats = {
  s0: ['#6f9bff','#164ef4','#0a2c9c'],
  s1: ['#ff8f70','#ef4023','#a41d08'],
  sprint: ['#5fd8ff','#0d9fe0','#07619a'],
  taktik: ['#ff8f70','#ef4023','#a41d08'],
  marge: ['#ff9ad0','#e23d94','#8f1558'],
  zufall: ['#b99bff','#7a4df0','#44219c'],
  sparfuchs: ['#ffb55c','#f27d0c','#a34a00'],
  kante: ['#6fe0a4','#12a35c','#066037'],
  local: ['#c3ccd6','#75828f','#3e4853']
}
let serial = 0

const line = (d,width=5,color=ink,fill='none') =>
  '<path d="'+d+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+width+'"/>'
const fillOnly = (d,fill,opacity=1) => '<path d="'+d+'" fill="'+fill+'" fill-opacity="'+opacity+'" stroke="none"/>'
const shape = (d,fill,width=5) => line(d,width,ink,fill)
const disc = (x,y,r,fill=snow,width=5) =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke-width="'+width+'"/>'
const glow = (x,y,r,fill,opacity=1) =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" fill-opacity="'+opacity+'" stroke="none"/>'
const box = (x,y,w,h,r,fill,width=5) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke-width="'+width+'"/>'

const family = id => {
  const kind = id.replace(/1$/,'')
  return coats[kind] && kind.length > 2 ? kind : 'local'
}

export const coat = id => coats[family(id)]

function hats(kind, coat, base, light, dark) {
  if (kind === 'sprint') return shape('M62 74Q58 22 118 18Q176 16 188 68Z',coat)+
    fillOnly('M90 70Q86 36 124 22L142 21Q112 40 116 70Z',snow)+
    fillOnly('M168 70Q168 40 148 24Q182 34 184 68Z',dark,.55)+
    shape('M96 66Q150 52 232 62Q240 70 226 76Q150 78 92 82Z',base)+
    fillOnly('M108 68Q160 58 222 65Q160 65 110 73Z',light)+
    shape('M58 60L18 40L34 62L4 66L38 80L24 98L62 84Z',yellow)
  if (kind === 'taktik') return line('M96 46L88 14M154 46L166 12',6)+disc(87,13,10,yellow)+disc(167,11,8,snow)+
    shape('M54 76V58Q58 42 78 40H172Q194 42 196 60V76Z',coat)+
    fillOnly('M168 74V43Q190 46 192 60V74Z',dark,.5)+
    line('M78 53H128M140 53H146',6,snow)+
    line('M206 118Q206 150 172 150',6)+disc(168,150,8,yellow,4)
  if (kind === 'sparfuchs') return shape('M50 80L32 6L96 42H154L218 6L200 80Z',coat)+
    fillOnly('M52 48L46 26L74 44Z',snow)+fillOnly('M198 48L204 26L176 44Z',ink)+
    fillOnly('M176 78L186 28L210 12L198 78Z',dark,.5)+fillOnly('M108 80L125 48L142 80Z',snow)
  if (kind === 'marge') return shape('M46 74Q42 26 108 24H142Q206 26 204 74Z',yellow)+
    fillOnly('M170 72Q172 42 148 27Q200 32 200 72Z','#d59b00',.75)+
    fillOnly('M64 66Q66 40 98 34Q80 46 80 66Z',snow)+
    shape('M108 68V18Q124 12 142 18V68Z',coat)+
    shape('M32 70H220V82H32Z',yellow)+line('M40 74H150',4,snow)
  if (kind === 'zufall') return shape('M68 66L96 8L186 22L190 66Z',snow)+
    fillOnly('M186 24L188 64H160L164 20Z','#c9c3e6')+line('M96 8L186 22',5)+
    glow(108,28,7,ink)+glow(150,33,7,ink)+glow(127,44,7,ink)+glow(90,56,7,ink)+glow(166,56,7,ink)
  if (kind === 'kante') return shape('M50 78L58 52L222 6L200 78Z',coat)+
    fillOnly('M172 76L184 20L214 11L196 76Z',dark,.55)+fillOnly('M62 70L66 57L150 33L120 70Z',light,.8)+
    line('M54 74H200',7,yellow)
  return shape('M60 74Q62 34 125 34Q188 34 190 74Z',coat)+line('M125 34V14',6)+disc(125,12,9,yellow)
}

function look(kind, mood, lamp) {
  const glasses = kind === 'marge' ? line('M112 104H138',6,snow) : ''
  if (mood === 'win') return line('M78 110Q92 84 106 108M144 108Q158 84 172 110',10,lamp)+
    shape('M96 122H154Q150 152 125 152Q100 152 96 122Z',snow,4)+fillOnly('M108 144Q125 132 142 144Q134 152 125 152Q114 152 108 144Z','#ff6f61')
  if (mood === 'lost') return line('M76 92L106 104M174 92L144 104',9,lamp)+
    line('M92 108V116M158 108V116',10,lamp)+line('M98 142L108 133L118 142L128 133L138 142L150 134',6,snow)
  if (mood === 'pass') return line('M76 104H106M144 104H174',9,lamp)+line('M112 138H142',6,snow)
  if (mood === 'full') return line('M80 92L100 102L80 112M170 92L150 102L170 112',9,lamp)+
    '<ellipse cx="125" cy="138" rx="15" ry="10" fill="'+snow+'" stroke="none"/>'
  if (mood === 'sealed') return line('M76 96Q91 88 106 100M174 96Q159 88 144 100',7,lamp)+
    glow(96,110,8,lamp)+glow(154,110,8,lamp)+line('M106 136Q128 144 146 130',6,snow)
  const eye = kind === 'zufall' ? glow(91,104,15,lamp)+glow(159,104,9,lamp) :
    kind === 'kante' ? fillOnly('M74 94L108 104L104 116H78ZM176 94L142 104L146 116H172Z',lamp) :
    kind === 'marge' ? line('M91 104m-17 0a17 17 0 1 0 34 0a17 17 0 1 0 -34 0M159 104m-17 0a17 17 0 1 0 34 0a17 17 0 1 0 -34 0',5,snow)+glow(94,106,8,lamp)+glow(156,106,8,lamp) :
    '<rect x="82" y="88" width="17" height="32" rx="8" fill="'+lamp+'" stroke="none"/><rect x="150" y="88" width="17" height="32" rx="8" fill="'+lamp+'" stroke="none"/>'
  return eye+glasses+line('M104 134Q125 148 146 134',6,snow)
}

// Sleeves are drawn as a thick dark stroke with a coloured stroke on top, so any pose stays round.
function arm(d, hand, base, light) {
  return line(d,34)+line(d,24,base)+line(d,6,light)+disc(hand[0],hand[1],17,snow)+
    line('M'+(hand[0]-5)+' '+(hand[1]-6)+'v9M'+(hand[0]+4)+' '+(hand[1]-7)+'v9',3.5)
}

function poses(mood, base, light) {
  if (mood === 'win') return [arm('M54 224Q8 206 20 142',[18,128],base,light),arm('M196 224Q246 204 232 134',[234,118],base,light)]
  if (mood === 'lost') return [arm('M56 224Q24 246 40 276',[42,284],base,light),arm('M194 224Q234 190 208 146',[204,136],base,light)]
  if (mood === 'pass') return [arm('M56 224Q8 226 22 184',[24,176],base,light),arm('M194 224Q242 226 228 184',[226,176],base,light)]
  if (mood === 'full') return [arm('M56 224Q12 200 48 156',[56,150],base,light),arm('M194 224Q238 200 202 156',[194,150],base,light)]
  return [arm('M56 224Q28 262 78 262',[86,260],base,light),arm('M194 224Q222 262 172 262',[164,260],base,light)]
}

export function face(id, seat=0, mood='ready', own=false) {
  const kind = family(id)
  const [light,base,dark] = coats[own ? kind : seat ? 's1' : 's0']
  const n = 'f'+(serial = (serial+1)%100000)
  const coat = 'url(#'+n+'c)'
  const lamp = mood === 'lost' || mood === 'full' ? '#9fb2c6' : mood === 'win' ? '#7dffb2' : '#8fe9ff'
  const slim = mood === 'head'
  const tilt = {win:-5,lost:7,sealed:3}[mood] ?? 0
  const drop = {lost:12,full:4}[mood] ?? 0
  const [left,right] = slim ? ['',''] : poses(mood,base,light)
  const torso = slim ? '' :
    shape('M54 296Q48 206 84 190H166Q202 206 196 296Z',coat)+
    fillOnly('M160 193Q200 208 193 294H164Q176 232 160 193Z',dark,.55)+
    line('M96 192L120 236H130L154 192',5,ink,snow)+
    box(104,232,42,30,5,yellow,4)+line('M113 243H137M113 251H129',3.5)+
    line('M70 296Q66 246 78 214',5,light)
  const head =
    box(30,84,30,52,12,coat)+box(190,84,30,52,12,coat)+
    box(48,56,154,112,40,snow)+
    fillOnly('M176 58Q199 66 199 96V128Q199 165 160 165H100Q170 160 174 122Z','#b9c4d3')+
    fillOnly('M58 100V90Q60 64 90 62H112Q70 68 66 104Z','#ffffff')+
    box(62,78,126,80,26,'url(#'+n+'g)',5)+
    look(kind,mood,lamp)+
    fillOnly('M72 92Q76 84 88 83H128L104 104H70Z','#ffffff',.13)+
    hats(kind,coat,base,light,dark)
  const extra = mood === 'win' ? shape('M228 30L235 48L253 54L235 60L228 78L221 60L203 54L221 48Z',snow,4) :
    mood === 'lost' || mood === 'full' ? shape('M222 66Q204 96 222 100Q240 96 222 66Z','#9be4ff',4)+fillOnly('M216 88Q214 94 220 95Q216 90 219 82Z',snow) : ''
  const view = slim ? '14 0 226 176' : '-6 -4 262 300'
  return '<svg class="face '+mood+'" viewBox="'+view+'" aria-hidden="true"><defs>'+
    '<linearGradient id="'+n+'c" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="'+light+'"/><stop offset=".38" stop-color="'+base+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>'+
    '<radialGradient id="'+n+'g" cx=".5" cy=".62" r=".75"><stop stop-color="#2a3d55"/><stop offset="1" stop-color="#0b0f14"/></radialGradient></defs>'+
    '<g stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round" transform="'+(seat?'translate(250 0) scale(-1 1)':'')+'">'+
    (mood === 'win' ? '' : left)+torso+(mood === 'win' ? left : '')+
    '<g class="skull" transform="translate(0 '+drop+') rotate('+tilt+' 125 170)">'+head+extra+'</g>'+right+'</g></svg>'
}

// 24 places, filled in the order the orders were won. Crates of the current order are still settling.
export function truck(cargo, seat, fresh=0) {
  const [light,base,dark] = coats[seat ? 's1' : 's0']
  const origin = seat ? 98 : 6
  const first = cargo.length-fresh
  let cells = '', landing = ''
  for (let i=0;i<24;i++) {
    const x = origin+7+(i%8)*32, y = 74-Math.floor(i/8)*32
    if (cargo[i] === undefined) {
      cells += '<rect x="'+(x+2)+'" y="'+(y+2)+'" width="27" height="27" rx="3" fill="#ffffff" fill-opacity=".55" stroke="#8d8466" stroke-width="2" stroke-dasharray="5 4"/>'
      continue
    }
    const isNew = i >= first
    const crate = '<g class="crate'+(isNew?' fresh" style="--n:'+(i-first):'')+'" transform="translate('+x+' '+y+')">'+
      box(0,0,31,31,3,isNew?yellow:base,3)+
      fillOnly('M2.5 3H28.5L25 8H6V25L2.5 28.5Z',isNew?'#fff6b8':light,.9)+
      fillOnly('M28.5 3V28.5H2.5L6 25H25V8Z',isNew?'#d79c00':dark,.75)+
      '<text x="15.5" y="22.5" fill="'+(isNew?ink:'white')+'" text-anchor="middle" stroke="none" font-size="19" font-weight="800">'+cargo[i]+'</text></g>'
    if (isNew) landing += crate
    else cells += crate
  }
  const wheel = x => disc(x,128,20,ink,2)+disc(x,128,11,'#c9d2dc',2)+disc(x,128,4,ink,1)+
    fillOnly('M'+(x-14)+' 120Q'+(x-6)+' 110 '+(x+4)+' 112L'+(x+2)+' 115Q'+(x-6)+' 114 '+(x-11)+' 121Z','#ffffff',.35)
  const shade = 't'+(serial = (serial+1)%100000)
  return '<svg class="truck" viewBox="0 0 372 150" aria-hidden="true"><defs><linearGradient id="'+shade+'" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="'+light+'"/><stop offset=".45" stop-color="'+base+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs>'+
    '<g stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round">'+
    '<rect x="'+origin+'" y="3" width="269" height="110" rx="5" fill="'+snow+'" stroke-width="5"/>'+cells+landing+
    '<g transform="'+(seat?'translate(372 0) scale(-1 1)':'')+'">'+
    shape('M281 30H322Q332 30 337 39L356 70Q364 76 364 88V114H281Z','url(#'+shade+')',5)+
    shape('M294 41H320L336 70H294Z','#bdeaff',4)+fillOnly('M297 44H308L298 60H297Z',snow)+
    line('M296 86H312',5)+disc(355,92,6,yellow,3)+
    box(3,112,364,12,3,ink,2)+wheel(46)+wheel(94)+wheel(316)+'</g></g></svg>'
}
