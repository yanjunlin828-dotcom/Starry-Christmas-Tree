// All the marks here are in the same y-up, 3D coordinate system as the foliage.
export function addBase({ particles, stamp, rand, rr, pick, V }) {
  const { sin, cos, sqrt, PI } = Math,
    tau = PI * 2,
    golden = 2.39996323
  const bark = ['#664339', '#724337', '#875139', '#935c41', '#a46743', '#c4844e', '#dc9b61'].map(
    (col) => [0, 1, 2].map((k) => stamp(k, col)),
  )
  function dot(angle, r, y, rad, k, col, part, brightness, rot = 0) {
    const ph = rr(0, tau),
      end = rr(0, tau),
      dist = rr(0.27, 1)
    const a = {
      orig: new V(r * sin(angle), 450 - y, r * cos(angle)),
      p: new V(),
      rad,
      k,
      col,
      ph,
      rot,
      spin: rr(-0.38, 0.38),
      speed: pick([1, 2]),
      offset: rr(-0.08, 0.12),
      swirl: rr(0.48, 1.2),
      cloud: new V(545 * dist * sin(end), rr(-267, 175), 398 * dist * cos(end)),
      part,
      brightness,
      leaf: part === 'sprig',
      bright: part === 'ember',
    }
    if (part === 'wood') a.texture = bark[col][k]
    particles.push(a)
  }
  // Broken strokes in a short, flared column. The upper part sits inside the canopy.
  for (let i = 0; i < 146; i++) {
    const h = (i + 0.5) / 146,
      angle = i * golden + rr(-0.12, 0.12)
    const r = (18 - 1.8 * sin(h * PI) + 5.5 * h ** 4) * sqrt(rr(0.07, 1))
    const y = 660 + 100 * h + rr(-2, 2)
    const shape = pick([0, 1, 1, 2, 2, 2])
    const c = pick(h < 0.52 ? [0, 1, 2, 2, 3] : [1, 2, 2, 3, 4, 4, 5, 5, 6])
    dot(
      angle,
      r,
      y,
      rr(13, 19),
      shape,
      c,
      'wood',
      0.94 * Math.min(1, Math.max(0.04, (h - 0.15) * 2.45)),
      shape === 2 ? rr(-1.18, -0.81) : rr(-0.6, 0.6),
    )
  }
  // Drooping sprays bridge the thin top of the trunk and the lower boughs.
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16 + rr(-0.12, 0.12),
      long = rr(57, 134),
      low = rr(697, 712)
    for (let i = 0; i < 8; i++) {
      const t = (i + rand()) / 8,
        r = 25 + t * long
      const y = low - 48 * t + 6 * sin(t * PI) + rr(-11, 11)
      const k = pick([0, 1, 2, 2]),
        col = pick([0, 1, 1, 2, 2, 3, 4, 5, 6])
      dot(a + rr(-0.24, 0.24), r, y, rr(10, 19), k, col, 'sprig', rr(0.79, 0.99), rr(-0.95, 0.95))
    }
  }
  // The last few beads of warm light spiral down into scattered flecks at the foot.
  for (let j = 0; j < 21; j++) {
    const h = j / 20,
      a = -1.7 + tau * 1.32 * h
    dot(
      a,
      29 + 57 * (1 - h) ** 3,
      671 + 77 * h + rr(-2, 2),
      rr(5, 9),
      j % 7 === 0 ? 3 : 0,
      pick([0, 1, 2, 3]),
      j % 3 === 0 ? 'ember' : 'bead',
      0.85,
    )
  }
  for (let j = 0; j < 79; j++) {
    const a = j * golden,
      r = rr(18, 116)
    dot(
      a,
      r,
      759 + rr(-4, 4),
      rr(3.7, 8.8) * (1 - (0.35 * r) / 117),
      pick([0, 1, 2]),
      pick([0, 2, 3, 4, 5, 6, 11]),
      j % 13 === 2 ? 'ember' : 'foot',
      rr(0.33, 0.84),
    )
  }
}
