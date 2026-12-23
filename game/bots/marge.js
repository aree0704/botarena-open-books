export function marge({ size, ceiling, capacity }) {
  if (size > capacity || ceiling - size * 3 < 4) return null
  return ceiling - Math.floor((ceiling - size * 3) * 0.23)
}
