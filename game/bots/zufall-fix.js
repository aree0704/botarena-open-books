export function zufall({ size, ceiling, capacity, order }) {
  const room = ceiling - size * 3
  if (size > capacity || room < 1) return null
  const seed = order * 257 + size * 31 + ceiling
  const roll = Math.imul(seed ^ 179, 0x76ac1d93) >>> 0
  if (roll % 5 === 0 || room < 3) return null
  return size * 3 + Math.ceil(room * (40 + roll % 61) / 100)
}
