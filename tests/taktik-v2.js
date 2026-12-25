// Taktik as a file of its own, second version: one new line keeps space for orders with a wide margin.
export default function bid({ size, ceiling, capacity, left }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 1) return null
  if (left > 5 && ceiling < 5 * size) return null
  const share = capacity > left ? 0.49 : 0.70
  return 3 * size + Math.ceil(room * share)
}
