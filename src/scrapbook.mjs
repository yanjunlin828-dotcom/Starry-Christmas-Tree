// Scale-independent pencil study. The same motifs can be used on different paper sizes.
const { PI, sin, cos, min, max, ceil, floor, abs, hypot } = Math
const honey = '#ffce64',
  milk = '#fff1cf',
  red = '#d95344',
  evergreen = '#34735d',
  ochre = '#ed9e36'
const rng = (seed) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
function stroke(g, pts, c, w = 2, fill = false) {
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.beginPath()
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  if (fill) {
    g.closePath()
    g.fillStyle = c
    g.fill()
  }
  if (w) {
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke()
  }
}
function dot(g, x, y, r, c, ry = r) {
  g.beginPath()
  g.ellipse(x, y, r, ry, 0, 0, PI * 2)
  g.fillStyle = c
  g.fill()
}
function pencil(g, pts, c, w = 2) {
  const r = rng(383 + floor(pts[0] * 72 + pts[1] * 51))
  let v = pts.slice(0, 2)
  for (let i = 2; i < pts.length; i += 2) {
    const x = pts[i - 2],
      y = pts[i - 1],
      dx = pts[i] - x,
      dy = pts[i + 1] - y,
      n = ceil(hypot(dx, dy) / 2.7)
    for (let j = 1; j <= n; j++)
      v.push(x + (dx * j) / n + (r() - 0.5) * w * 0.36, y + (dy * j) / n + (r() - 0.5) * w * 0.36)
  }
  stroke(g, v, c, w)
}
function inside(g, x, y, a, s, fn) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(s, s)
  fn()
  g.restore()
}
function shine(g, x, y, s, c) {
  inside(g, x, y, 0.13, s, () =>
    stroke(g, [0, -10, 2, -2, 7, 0, 1.5, 1, 0, 10, -2, 2, -7, 0, -2, -1], c, 0.8, true),
  )
}
function heart(g, x, y, s, c, a = -0.14) {
  inside(g, x, y, a, s, () => {
    stroke(
      g,
      [0, 8, -6, 2, -9, -3, -8, -7, -5, -8, -2, -7, 0, -3, 3, -7, 6, -8, 9, -6, 9, -2, 6, 2],
      c,
      1,
      true,
    )
    pencil(g, [-6, -4, -5, -5, -4, -5], '#fff5cb99', 1.35)
  })
}
function star(g, x, y, s, c, a = 0.12) {
  inside(g, x, y, a, s, () =>
    stroke(
      g,
      [0, -10, 3, -3, 10, -3, 5, 2, 6, 9, 0, 5, -7, 8, -5, 1, -10, -4, -3, -4],
      c,
      1.65,
      true,
    ),
  )
}
function vignette(g, n) {
  const ray = (x, y, a, c) =>
    inside(g, x, y, a, 1, () => {
      pencil(g, [0, 0, 3, -4], c, 1.5)
      pencil(g, [3, 2, 8, 1], c, 1.6)
    })
  switch (n % 6) {
    case 0: // paw
      inside(g, -1, 0, -0.17, 1, () => {
        for (const [x, y, r] of [
          [-9, -1, 2.1],
          [-4, -6, 2.45],
          [2, -7, 2.5],
          [8, -3, 2.2],
        ])
          dot(g, x, y, r, '#a96841', r * 1.27)
        stroke(
          g,
          [-7, 6, -4, 1, -1, -1, 2, -1, 6, 4, 6, 7, 3, 8, -1, 7, -5, 9, -7, 8],
          '#a96841',
          1.3,
          true,
        )
      })
      heart(g, 16, -4, 0.5, red, 0.24)
      break
    case 1:
      heart(g, 0, 1, 1.04, red)
      ray(14, -3, -0.16, ochre)
      ray(-14, 0, 2.76, ochre)
      break
    case 2:
      inside(g, 0, 0, 0.2, 1, () => {
        for (let j = 0; j < 3; j++)
          inside(g, 0, 0, (PI * j) / 3, 1, () => {
            pencil(g, [-11, 0, 11, 0], '#5988a3', 2.2)
            for (const i of [-1, 1]) pencil(g, [8 * i, -3, 5 * i, 0, 8 * i, 3], '#5988a3', 1.6)
          })
      })
      dot(g, -16, 3, 1.5, '#84aeae')
      shine(g, 16, -2, 0.48, ochre)
      break
    case 3:
      pencil(g, [-1, 5, -1, 10], '#895034', 3)
      stroke(
        g,
        [0, -9, -6, -2, -3, -2, -9, 3, -5, 3, -10, 7, 0, 6, 9, 7, 5, 3, 8, 3, 4, -2, 6, -2],
        evergreen,
        1.4,
        true,
      )
      star(g, 0, -9, 0.34, '#eda526')
      dot(g, -4, 3, 1.36, '#ffca68')
      dot(g, 2, 0, 1.6, '#ed7460')
      shine(g, -15, -4, 0.48, ochre)
      dot(g, 15, 1, 1.3, red)
      break
    case 4:
      star(g, -2, 0, 0.92, '#efac3a', -0.18)
      shine(g, 11, -5, 0.54, red)
      dot(g, 14, 5, 1.3, ochre)
      for (let i = 0; i < 2; i++)
        pencil(g, [-14, 0 + i * 4, -18, 2 + i * 4, -23, 2 + i * 4], i ? red : ochre, 1.4)
      break
    case 5:
      for (let i of [-1, 1])
        inside(g, i * 3, -1, i * 0.28, i === 1 ? 1 : -1, () => {
          stroke(
            g,
            [0, 1, 4, -4, 8, -4, 13, -8, 14, -4, 18, -2, 12, 1, 11, 4, 6, 2, 4, 4],
            evergreen,
            0.7,
            true,
          )
          pencil(g, [2, 0, 11, -3], '#8daa68', 1.2)
        })
      for (const [x, y] of [
        [-3, 1],
        [4, 1],
        [0, 6],
      ]) {
        dot(g, x, y, 3.8, red)
        dot(g, x - 1, y - 1, 1, '#ffa578')
      }
  }
}
function tape(g, n) {
  const r = rng(n * 37 + 171)
  let v = []
  for (let i = -30; i <= 30; i += 3) v.push(i, -8 + r() * 0.9)
  for (let i = -8; i < 8; i += 2) v.push(32 + r() * 3, i)
  for (let i = 30; i >= -30; i -= 3) v.push(i, 8 - r() * 0.7)
  for (let i = 8; i >= -8; i -= 2) v.push(-32 + r() * 3, i)
  g.save()
  stroke(g, v, ['#c85143', '#64957e', '#e8ab49'][n % 3], 0.4, true)
  g.clip()
  if (n % 3 === 2) {
    for (let x = -32; x <= 32; x += 7)
      for (let y = -6; y <= 6; y += 6) dot(g, x + y * 0.5, y, 1.2, '#fff3d4de')
  } else {
    for (let i = -36; i < 37; i += 7) stroke(g, [i, -9, i + 0.5, 9], '#fffad05f', 3.4)
    for (let i = -7; i < 9; i += 7) stroke(g, [-36, i, 36, i - 0.24], '#fffadc7a', 3.3)
  }
  g.restore()
}
export function print(g, image, width, height, n, clip = 1, s = width / 220, x = 0.5, y = 0.5) {
  const half = width / (2 * s),
    h = height / s
  const r = rng(980 + 11 * n)
  inside(g, 0, 0, 0, s, () => {
    let a = [],
      corners = [
        [-half, -h / 2],
        [half, -h / 2],
        [half, h / 2],
        [-half, h / 2],
        [-half, -h / 2],
      ]
    for (let i = 1; i < 5; i++) {
      const [x, y] = corners[i - 1],
        dx = corners[i][0] - x,
        dy = corners[i][1] - y
      for (let j = 0; j < 140; j++) {
        const d = j / 140
        a.push(x + dx * d + r() * 1.25, y + dy * d + r() * 1.19)
      }
    }
    g.save()
    g.shadowColor = '#02071590'
    g.shadowBlur = 12
    g.shadowOffsetY = 5
    stroke(g, a, ['#ffefce', '#fff4dc', '#fcf3df'][n % 3], 0.32, true)
    g.restore()
    for (let i = 0; i < 2100; i++) {
      const x = (2 * r() - 1) * half,
        y = (r() - 0.5) * h
      if (abs(x) > half - 12 || y < 16 - h / 2 || y > h / 2 - 38)
        (g.fillStyle = r() > 0.5 ? '#93522633' : '#ffffffcb'),
          g.fillRect(x, y, 0.3 + r() * 1.45, r() * 0.92)
    }
    const aW = half - 11,
      iw = 2 * aW,
      ih = h - 50,
      top = -h / 2 + 12
    const sw = min(image.width, (image.height * iw) / ih),
      sh = min(image.height, (image.width * ih) / iw)
    g.drawImage(image, (image.width - sw) * x, (image.height - sh) * y, sw, sh, -aW, top, iw, ih)
    pencil(
      g,
      [
        -aW - 2,
        top + ih - 1,
        -aW - 2,
        top,
        -25,
        top - 1,
        aW + 1,
        top,
        aW + 1,
        top + ih + 1,
        11,
        top + ih + 2,
        -aW,
        top + ih + 1,
      ],
      '#9659357d',
      1.15,
    )
    inside(g, 0, h / 2 - 18, -0.058, 1, () => vignette(g, n))
    if (n % 3 !== 1 && half > 42) {
      const sign = n % 3 === 0 ? -1 : 1
      inside(g, sign * (half - 19), -h / 2 + 11, sign * 0.65, 0.94, () =>
        tape(g, [0, 2, 1, 2, 0, 0][n % 6]),
      )
    }
    if (clip > 0)
      inside(g, 0, -h / 2, (-0.09 + 0.16 * r()) * (n % 2 ? 1 : -1), 1, () => {
        g.globalAlpha *= clip
        stroke(g, [-5, -20, 6, -20, 5, 14, -5, 14], '#8b4e29', 2, true)
        stroke(g, [-5, -21, 4, -21, 3, 12, -6, 12], '#edb779', 1, true)
        pencil(g, [-4, -19, -4, 8], '#ffe0a3', 1.65)
        stroke(g, [-5, -6, 4, -6], '#6b4231', 2)
        dot(g, 1, -5, 1.4, '#fff1b0')
      })
  })
}
export function layout(w, h, count) {
  const mobile = w / h < 0.91,
    cols = min(mobile ? 2 : 3, count),
    rows = ceil(count / cols)
  const stacked = w < 590 && h >= 445
  const head = min(h * 0.23, stacked ? 140 : 118),
    foot = min(h * 0.14, 78)
  const rowH = (h - head - foot) / rows,
    width = min(
      w / (cols + (mobile ? 0.61 : 1.06)),
      rowH / 1.44,
      cols === 1 ? min(345, w * 0.7) : 285,
    )
  const pitch = min(width * (mobile ? 1.27 : 1.39), w / cols)
  const titleSize = stacked
      ? min(0.78, w / 495, h / 865)
      : max(0.23, min(1.15, (w - 236) / 310, h / 760)),
    titleY = head * (stacked ? 0.705 : 0.52)
  const sag = min(w * 0.11, rowH * 0.21, head * 0.5, 75)
  const levels = Array.from({ length: rows }, (_, i) => head + rowH * (i + 0.5) - width * 0.515)
  const wire = (row, x) =>
    levels[row] - sag * ((2 * x) / w - 1) ** 2 + min(6, width * 0.03) * sin((7 * x) / w + row * 5)
  const slot = (j) => {
    const row = floor(j / cols),
      n = min(cols, count - row * cols)
    const x = w / 2 + pitch * ((j % cols) - (n - 1) / 2),
      y = wire(row, x)
    const angle = [-0.066, 0.038, -0.062, 0.065, -0.054, 0.047][j]
    return { x, y, width, angle }
  }
  return { rows, width, cols, wire, slot, titleSize, titleY, count }
}
function header(g) {
  // Hand-lettered 星星相册
  inside(g, -62, -18, 0, 1, () => {
    for (let k = 0; k < 2; k++)
      inside(g, k * 45, k === 0 ? 0 : -2, k === 0 ? -0.065 : 0.08, 1, () => {
        for (const p of [
          [8, 3, 9, 16],
          [9, 4, 29, 3, 28, 15, 10, 16],
          [10, 10, 28, 9],
          [10, 19, 5, 26],
          [10, 22, 34, 21],
          [20, 17, 19, 35],
          [11, 29, 29, 28],
          [3, 36, 20, 35, 36, 35],
        ])
          pencil(g, p, milk, 3.05)
      })
    inside(g, 91, -1, 0.034, 1, () => {
      for (const p of [
        [2, 12, 17, 10],
        [10, 2, 10, 36],
        [9, 13, 6, 21, 1, 27],
        [10, 16, 16, 21],
        [20, 7, 20, 34],
        [21, 7, 35, 6, 34, 34, 21, 34],
        [21, 16, 34, 15],
        [21, 25, 34, 24],
      ])
        pencil(g, p, milk, 3.25)
    })
    inside(g, 137, 0, -0.048, 1, () => {
      for (const p of [
        [2, 36, 6, 29, 7, 15, 7, 6, 16, 5, 16, 33, 13, 31],
        [18, 36, 22, 27, 23, 5, 33, 4, 33, 35, 28, 33],
        [1, 20, 38, 18],
      ])
        pencil(g, p, milk, 3.16)
    })
  })
  pencil(g, [-55, 28, -19, 25, 16, 24, 52, 24, 97, 27], honey, 1.74)
  pencil(g, [15, 29, 48, 28, 69, 29], honey, 1.22)
  heart(g, 108, 27, 0.67, '#ff897b', 0.25)
  for (let i = 0; i < 3; i++)
    pencil(g, [125, -5 + i * 7, 132 + (i === 1 ? 6 : 1), -9 + i * 11], i % 2 ? milk : honey, 2.5)
}
export function albumTitle(g, w, L) {
  inside(g, w / 2, L.titleY, 0, L.titleSize, () => header(g))
}
export function washingLine(g, w, h, L) {
  const { wire, width, rows, slot } = L
  for (let i = 0; i < rows; i++) {
    const rope = (x) => wire(i, x)
    const r = rng(3817 + i),
      p = []
    for (let x = -3; x < w + 7; x += 5) p.push(x, rope(x) + r() * 0.8)
    stroke(g, p, '#673d2b', 3.65)
    stroke(g, p, '#daac74', 1.7)
    const step = max(33, min(61, width * 0.287)),
      m = ceil(w / step)
    for (let j = 0; j < m; j++) {
      const x = (w * (j + 0.5)) / m,
        y = rope(x)
      if (
        Array.from({ length: min(L.cols, L.count - i * L.cols) }, (_, k) =>
          slot(i * L.cols + k),
        ).some((pt) => abs(x - pt.x) < width * 0.095)
      )
        continue
      const a = (r() - 0.5) * 0.82,
        len = 5 + r() * 7
      const col = ['#ffce79', '#fff1ad', '#ff996c', '#ffd86b', '#ffc47d'][j % 5]
      inside(g, x, y, a, min(1, width / 165), () => {
        const glow = g.createRadialGradient(0, len, 0, 0, len, 33)
        glow.addColorStop(0, col + 'ab')
        glow.addColorStop(0.36, col + '42')
        glow.addColorStop(1, col + '00')
        g.fillStyle = glow
        g.fillRect(-33, len - 33, 66, 66)
        stroke(g, [0, 0, 0, len - 1], '#bb8358', 2.4)
        stroke(g, [-2, len - 3, 2, len - 3], '#855239', 2.8)
        dot(g, 0, len + 3, 4, col, 5.3)
        dot(g, -0.4, len + 2.7, 2.5, '#fff6cf', 3.6)
      })
    }
  }
}
