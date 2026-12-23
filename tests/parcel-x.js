export default function bid({ size, capacity, ceiling }) {
  return capacity>=size && ceiling>size*3 ? size*3+1 : null
}
