// Lossless repack of a Chrome capture: same pixels, no alpha channel, better filters and compression.
import { deflateSync, inflateSync, crc32 } from 'node:zlib'

function paeth(a,b,c) {
  const p = a+b-c, pa = Math.abs(p-a), pb = Math.abs(p-b), pc = Math.abs(p-c)
  return pa<=pb && pa<=pc ? a : pb<=pc ? b : c
}

export function decode(png) {
  let at = 8, width, height, channels
  const parts = []
  while (at < png.length) {
    const length = png.readUInt32BE(at), type = png.toString('latin1',at+4,at+8), data = png.subarray(at+8,at+8+length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      channels = {2:3,6:4}[data[9]]
      if (data[8] !== 8 || !channels || data[12]) throw Error('Unexpected PNG kind')
    }
    if (type === 'IDAT') parts.push(data)
    at += 12+length
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = width*channels
  const pixels = Buffer.alloc(stride*height)
  for (let y=0;y<height;y++) {
    const filter = raw[y*(stride+1)]
    for (let i=0;i<stride;i++) {
      const a = i>=channels ? pixels[y*stride+i-channels] : 0
      const b = y ? pixels[(y-1)*stride+i] : 0
      const c = y && i>=channels ? pixels[(y-1)*stride+i-channels] : 0
      const guess = [0,a,b,(a+b)>>1,paeth(a,b,c)][filter]
      pixels[y*stride+i] = raw[y*(stride+1)+1+i]+guess
    }
  }
  const rgb = Buffer.alloc(width*height*3)
  for (let i=0;i<width*height;i++) {
    if (channels === 4 && pixels[i*4+3] !== 255) throw Error('Transparent capture')
    pixels.copy(rgb,i*3,i*channels,i*channels+3)
  }
  return {width,height,rgb}
}

function chunk(type,data) {
  const body = Buffer.concat([Buffer.from(type,'latin1'),data]), out = Buffer.alloc(body.length+8)
  out.writeUInt32BE(data.length,0)
  body.copy(out,4)
  out.writeUInt32BE(crc32(body),body.length+4)
  return out
}

export function repack(png) {
  const {width,height,rgb} = decode(png)
  const stride = width*3
  const lines = [0,1,2,3,4].map(()=>Buffer.alloc(stride+1))
  function filtered(choose) {
    const out = Buffer.alloc((stride+1)*height)
    for (let y=0;y<height;y++) {
      const sums = [0,0,0,0,0]
      for (let f=0;f<5;f++) lines[f][0] = f
      for (let i=0;i<stride;i++) {
        const v = rgb[y*stride+i]
        const a = i>2 ? rgb[y*stride+i-3] : 0
        const b = y ? rgb[(y-1)*stride+i] : 0
        const c = y && i>2 ? rgb[(y-1)*stride+i-3] : 0
        const guesses = [0,a,b,(a+b)>>1,paeth(a,b,c)]
        for (let f=0;f<5;f++) {
          const d = (v-guesses[f]) & 255
          lines[f][i+1] = d
          sums[f] += d ? choose === 'nonzero' ? 1 : d<128 ? d : 256-d : 0
        }
      }
      const best = typeof choose === 'number' ? choose : sums.indexOf(Math.min(...sums))
      lines[best].copy(out,y*(stride+1))
    }
    return deflateSync(out,{level:9,memLevel:9})
  }
  const data = [0,2,'nonzero','sum'].map(filtered).sort((a,b)=>a.length-b.length)[0]
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width,0)
  head.writeUInt32BE(height,4)
  head.set([8,2,0,0,0],8)
  const result = Buffer.concat([png.subarray(0,8),chunk('IHDR',head),chunk('IDAT',data),chunk('IEND',Buffer.alloc(0))])
  if (!decode(result).rgb.equals(rgb)) throw Error('Repack changed a pixel')
  return result
}
