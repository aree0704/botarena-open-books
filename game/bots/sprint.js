export function sprint({ size, ceiling, capacity }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 2) return null
  return 3 * size + Math.ceil(room * 0.54)
}

export function sprintV1({ size, ceiling, capacity }) {
  const cost = 3 * size
  if (size > capacity || ceiling < cost + 2) return null
  return Math.min(ceiling, cost + 5)
}
