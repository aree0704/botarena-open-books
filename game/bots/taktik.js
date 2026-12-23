export function taktikV1({ size, ceiling, capacity, left }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 1) return null
  const share = capacity > left ? 0.49 : 0.70
  return 3 * size + Math.ceil(room * share)
}

export function taktikV2(view) {
  // Reserve space when the surplus per unit is small.
  if (view.left > 5 && view.ceiling < 5 * view.size) return null
  return taktikV1(view)
}
