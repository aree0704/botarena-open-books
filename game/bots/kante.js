export function kante({ size, ceiling, capacity }) {
  if (size > capacity || ceiling <= 3 * size) return null
  return Math.max(3 * size + 1, ceiling - 1)
}
