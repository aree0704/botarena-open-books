export default function bid({ size, capacity, ceiling }) {
  if (size>capacity || ceiling<=size*3) return null
  return Math.min(ceiling,size*3+4)
}
