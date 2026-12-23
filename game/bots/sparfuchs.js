export function sparfuchs({ size, ceiling, capacity, left }) {
  const room = ceiling - size * 3
  if (size > capacity || room < 1 || left > 3 && room < size * 6) return null
  return 3 * size + Math.ceil(room * 0.62)
}
