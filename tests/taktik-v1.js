// Taktik as a file of its own, first version. Load it with taktik-v2.js on the developer page.
export default function bid({ size, ceiling, capacity, left }) {
  const room = ceiling - 3 * size
  if (size > capacity || room < 1) return null
  const share = capacity > left ? 0.49 : 0.70
  return 3 * size + Math.ceil(room * share)
}
