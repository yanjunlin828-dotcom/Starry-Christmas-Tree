// Reserve the most views for the front, where the embroidery is visible.
// The earlier Christmas hood retains its equally spaced views.
export const cellSize = 192,
  columns = 11
export function yawDegrees(i) {
  const t = (2 * i) / (columns ** 2 - 1) - 1
  return 48 * t * (1 + Math.abs(t))
}
export function frameAt(radians, cols) {
  const t = Math.max(-1, Math.min(1, (radians * 180) / (Math.PI * 96)))
  const u = cols === columns ? (Math.sign(t) * (Math.sqrt(1 + 8 * Math.abs(t)) - 1)) / 2 : t
  return ((cols ** 2 - 1) * (1 + u)) / 2
}
