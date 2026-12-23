const ink = '#111518'
const snow = '#fffef6'
const yellow = '#ffda24'
export const paints = ['#164ef4','#ef4023']

function circle(cx,cy,r,fill=snow,stroke=ink,width=5) {
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
}
function path(d,fill='none',width=5,stroke=ink) {
  return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
}
function rect(x,y,w,h,r,fill,width=5) {
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke-width="'+width+'"/>'
}

export function face(id, seat=0, mood='ready') {
  const color = paints[seat]
  const kind = id.replace(/1$/,'')
  const speedy = kind === 'sprint'
  const tact = kind === 'taktik'
  const fox = kind === 'sparfuchs'
  const shy = kind === 'marge'
  const roll = kind === 'zufall'
  const win = mood === 'win', lost = mood === 'lost'
  const helmet = speedy ?
    path('M43 67Q40 23 92 16L133 13Q170 12 186 58Z',color) +
    path('M73 54Q67 25 105 14L131 13Q99 27 104 54Z',snow,0) +
    path('M83 53L198 43Q218 44 218 54L179 69L80 69Z',color) +
    path('M11 66L54 72L40 109L7 88L26 87Z',yellow) :
    tact ? path('M116 52L123 19M151 46L174 25') + circle(123,15,10,yellow) + circle(179,21,8,snow) +
      path('M50 67V42L71 29H160L184 48V68Z',color) +
      path('M81 40H135M149 40H154','none',5,snow) :
    fox ? path('M43 74L28 10L94 41H143L197 10L190 79Z',color) +
      path('M49 48L43 28L79 48M160 47L185 28L180 50',snow,2) :
    shy ? path('M34 65Q33 26 84 26L158 24Q193 25 198 59Z',color) +
      path('M91 47L88 13H134L131 47Z',yellow) + path('M67 53H210','none',10) :
    roll ? rect(75,9,79,54,12,snow)+circle(94,23,4,ink)+circle(135,37,4,ink)+circle(115,30,4,ink) :
      path('M57 57L59 25H89L101 40H141L149 25H177L180 60Z',color)
  const eyes = win ?
    path('M79 92Q91 66 104 87M134 87Q148 64 159 89','none',8,snow) :
    lost ? path('M77 80L105 90M132 90L159 80','none',8,snow) +
      path('M94 91V97M144 90V96','none',7,snow) :
    roll ? circle(91,86,14,snow)+circle(144,86,10,yellow) :
    shy ? circle(92,85,16,ink,snow,4)+circle(145,85,16,ink,snow,4)+path('M108 85H129M91 82V88M144 82V88','none',5,snow) :
    path('M94 78V92M145 78V92','none',13,snow)
  const mouth = win ? path('M93 112H146Q124 148 93 112Z',snow,4)+path('M104 122H135','none',3) :
    lost ? path('M102 125L109 117L118 124L127 116L137 123','none',5) :
    path('M101 116Q119 129 137 115','none',5)
  const extras = win ? path('M197 7L202 19L214 23L202 27L197 40L193 27L182 23L193 19Z',snow,3) :
    lost ? path('M209 49Q188 77 209 79Q230 78 209 49Z',snow,4) : ''
  const ear = speedy ? rect(28,71,28,42,11,color) : circle(43,90,21,color)+circle(43,90,10,yellow,ink,4)
  const body = path('M43 146Q49 127 89 127H142Q176 126 187 146V158H43Z',ink) +
    path('M61 156L73 129H156L167 156Z',color) +
    path('M79 139L89 156M151 139L141 156','none',6,snow)
  return '<svg class="face" viewBox="0 0 230 164" aria-hidden="true"><g stroke="'+ink+'" stroke-linecap="round" stroke-linejoin="round" transform="'+(seat?'translate(230 0) scale(-1 1)':'')+'">'+
    body+'<g transform="rotate('+(win?-5:lost?5:0)+' 115 85)">'+
    rect(171,69,29,46,12,color)+rect(38,48,149,95,speedy?44:22,ink)+
    rect(46,43,143,95,speedy?38:22,snow)+
    path('M54 109Q63 132 102 132H167Q177 132 182 120Q167 138 143 136H82Z','#c6d1dd',0)+
    rect(61,58,115,51,shy?22:16,ink,2)+eyes+mouth+ear+
    path('M72 115H80M156 115H164','none',5,color)+
    helmet+extras+'</g></g></svg>'
}

export function truck(cargo, seat) {
  const fill = paints[seat]
  const origin = seat ? 81 : 5
  let cells = ''
  for (let i=0;i<24;i++) {
    const x = origin + 4 + (i%8)*29, y = 63 - Math.floor(i/8)*29
    cells += rect(x,y,27,27,2,cargo[i] ? fill : snow,2)
    if (cargo[i]) cells += '<text x="'+(x+13.5)+'" y="'+(y+20)+'" fill="white" text-anchor="middle" stroke="none" font-size="18" font-weight="700">'+cargo[i]+'</text>'
    else cells += path('M'+(x+10)+' '+(y+14)+'h7','none',2,'#a1a6a9')
  }
  const wheel = x => circle(x,104,16,ink,ink,2)+circle(x,104,8,snow,ink,2)+circle(x,104,3,ink,ink,1)
  return '<svg class="truck" viewBox="0 0 324 124" aria-hidden="true"><g stroke="'+ink+'" stroke-linejoin="round">'+
    rect(origin,2,238,94,3,snow,4)+cells+
    '<g transform="'+(seat?'translate(324 0) scale(-1 1)':'')+'">'+
    path('M248 31H287L311 61V93H248Z',fill,4)+
    path('M260 41H283L299 63H260Z',snow,4)+
    path('M259 73H271M303 80H311','none',4)+
    rect(4,92,314,11,2,ink,2)+wheel(37)+wheel(75)+wheel(274)+'</g></g></svg>'
}
