export function taktikV1({ size, ceiling, capacity, left }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 1) return null
  const share = capacity > left ? 0.49 : 0.70
  return 3 * size + Math.ceil(room * share)
}

// One new line: until the last six orders, leave thin margins to the rival and keep the space.
export function taktikV2({ size, ceiling, capacity, left }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 1) return null
  if (left > 5 && ceiling < 5 * size) return null
  const share = capacity > left ? 0.49 : 0.70
  return 3 * size + Math.ceil(room * share)
}
