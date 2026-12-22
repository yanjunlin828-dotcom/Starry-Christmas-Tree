// The demo album is painted locally. No photo files or network requests.
export const postcards = [
  // Subject, sky, horizon, forest, accent, moon position
  ['cabin', '#283c68', '#efad9f', '#243c52', '#de6057', 74],
  ['snowman', '#669fbc', '#faedc1', '#316466', '#c4444a', 22],
  ['pine', '#21434c', '#6fae9b', '#18393e', '#ff8668', 76],
  ['village', '#bf6371', '#ffcc96', '#644357', '#59888a', 32],
  ['fox', '#465881', '#c5ade0', '#323953', '#e47949', 75],
  ['peak', '#274c70', '#a5d2d7', '#1f405a', '#fbd482', 24],
  ['pine', '#855177', '#fdb696', '#493c60', '#fb8263', 20],
  ['cabin', '#367078', '#adcec2', '#254953', '#b63f37', 27],
  ['peak', '#7a375b', '#fdaa7b', '#483451', '#f6c584', 72],
  ['fox', '#407487', '#d9e3cf', '#2c494e', '#e1743f', 28],
  ['village', '#222e57', '#8ba4d1', '#25364d', '#ca5561', 71],
  ['snowman', '#46558b', '#f2aca4', '#37375b', '#348679', 72],
]

export function drawPostcard(g, [subject, sky, horizon, forest, accent, moon], i) {
  const snow = '#fff8e5',
    light = '#ffdb76',
    ink = '#312b39'
  let seed = 100 + i
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function circle(x, y, r, c) {
    g.fillStyle = c
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fill()
  }
  function shape(c, ...points) {
    g.beginPath()
    for (let j = 0; j < points.length; j += 2) g.lineTo(points[j], points[j + 1])
    g.closePath()
    g.fillStyle = c
    g.fill()
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function at(x, y, k, paint) {
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    paint()
    g.restore()
  }
  function star(x, y, r) {
    shape(
      light,
      x,
      y - r,
      x + r * 0.3,
      y - r * 0.27,
      x + r,
      y - r * 0.18,
      x + r * 0.42,
      y + r * 0.23,
      x + r * 0.6,
      y + r * 0.86,
      x,
      y + r * 0.56,
      x - r * 0.68,
      y + r * 0.86,
      x - r * 0.44,
      y + r * 0.2,
      x - r,
      y - r * 0.18,
      x - r * 0.28,
      y - r * 0.29,
    )
  }
  function fir(x, y, k, festive = false) {
    at(x, y, k, () => {
      rect(-1, -9, 2, 9, ink)
      for (let j = 0; j < 3; j++) {
        const w = 12 - j * 2.3,
          h = -5 - j * 7
        shape(forest, -w, h, 0, h - 14, w, h, 2, h + 1)
        shape('#d4e6df', -w, h, -w * 0.32, h - 10, 0, h - 14, w * 0.44, h - 8, -0.5, h - 10)
        if (festive)
          for (let n = -1; n < 2; n++)
            circle(n * w * 0.53, h - 2.6 + n * 1.2, 1.3, [light, accent, snow][n + 1])
      }
      if (festive) star(0, -34, 3.8)
    })
  }
  function cabin(x, y, k, walls) {
    at(x, y, k, () => {
      rect(6, -22, 3.5, 12, forest)
      rect(-12, -13, 24, 13, walls)
      shape(walls, -12, -12, 0, -22, 12, -12)
      shape(forest, -16, -11, 0, -25, 16, -11, 11, -11, 0, -20, -11, -11)
      shape(snow, -16, -12, 0, -26, 16, -12, 12, -13, 0, -22, -12, -13)
      rect(-3, -9, 5.5, 9, forest)
      for (let j of [-8, 5]) {
        rect(j, -9, 3.5, 4, light)
        rect(j + 1.5, -9, 0.42, 4, walls)
        rect(j, -7.25, 3.5, 0.4, walls)
      }
      circle(0, -15, 1.6, light)
      for (let j = 1; j <= 4; j++) circle(7 + j * 0.9, -23 - 2.1 * j, j * 0.49, '#fff6dd66')
    })
  }
  g.save()
  g.scale(g.canvas.width / 100, g.canvas.height / 100)
  const wash = g.createLinearGradient(0, 0, 0, 76)
  wash.addColorStop(0, sky)
  wash.addColorStop(1, horizon)
  rect(0, 0, 100, 100, wash)
  circle(moon, 19, 11, '#ffeaba21')
  circle(moon, 19, 8, '#ffedb6')
  for (let j = 0; j < 36; j++) {
    const x = random() * 100,
      y = random() * 52
    if (j % 8 === 0) star(x, y, 1.3)
    else circle(x, y, 0.1 + 0.47 * random(), snow)
  }
  for (let j = -1; j < 5; j++) {
    const x = j * 28 + 14 * random(),
      h = 33 + random() * 20 - (subject === 'peak' ? 13 : 0)
    shape('#ffffff3d', x - 40, 72, x, h, x + 40, 72)
    shape('#ffeee1ab', x - 9, h + 10, x, h, x + 13, h + 13, x + 3, h + 6, x, h + 9, x - 2, h + 6)
  }
  for (let j = 0; j < 24; j++) fir(j * 4.8, 74 + random() * 6, 0.32 + random() * 0.67)
  shape('#c9dbdf', 0, 67, 30, 73, 68, 68, 100, 65, 100, 100, 0, 100)
  shape(snow, 0, 73, 35, 76, 100, 70, 100, 100, 0, 100)
  if (subject === 'cabin') {
    fir(17, 77, 1.54)
    fir(84, 78, 1.19)
    cabin(51, 77, 1.58, accent)
    shape('#d3dce0', 47, 77, 54, 77, 67, 85, 57, 100, 38, 100, 57, 86)
  } else if (subject === 'village') {
    cabin(20, 72, 1.01, forest)
    cabin(79, 72, 1.19, forest)
    cabin(48, 80, 1.43, accent)
    fir(8, 82, 1.02)
    fir(91, 81, 1.17)
  } else if (subject === 'pine') {
    fir(48, 83, 1.86, true)
    for (const [x, y, w, c] of [
      [26, 81, 13, accent],
      [38, 86, 10, light],
      [60, 83, 13, '#d44c4f'],
    ]) {
      rect(x, y - w * 0.84, w, w * 0.84, c)
      rect(x + w * 0.45, y - w * 0.84, w * 0.13, w * 0.84, snow)
      rect(x - 1, y - w * 0.82, w + 2, 1.6, snow)
    }
  } else if (subject === 'snowman') {
    for (let s of [-1, 1])
      shape(ink, 50 + s * 10, 64, 50 + s * 26, 52, 50 + s * 26, 54, 50 + s * 10, 68)
    circle(50, 69, 19.8, '#c9dbdf')
    circle(50, 69, 19, '#fffdf5')
    circle(50, 43, 14, '#fffdf5')
    for (let y of [63, 70, 77]) circle(50, y, 1.4, ink)
    for (let x of [44, 55]) circle(x, 42, 1.24, ink)
    for (let x of [41, 58]) circle(x, 46, 2, '#f3ae90')
    shape('#ee8c41', 49, 44, 57, 46, 49, 47)
    shape(accent, 35, 52, 52, 54, 65, 51, 66, 57, 37, 59)
    shape(accent, 58, 57, 63, 55, 69, 69, 63, 72)
    g.fillStyle = accent
    g.beginPath()
    g.arc(50, 35, 13, Math.PI, Math.PI * 2)
    g.fill()
    rect(34, 32, 32, 5, accent)
    circle(50, 21, 4, snow)
  } else if (subject === 'fox') {
    circle(52, 67, 21, accent)
    shape(accent, 25, 31, 43, 42, 58, 42, 74, 30, 71, 59, 49, 73, 28, 59)
    for (let s of [-1, 1]) {
      shape(ink, 50 + s * 21, 37, 50 + s * 20, 48, 50 + s * 12, 45)
      shape(snow, 50 + s * 22, 55, 50 + s * 12, 55, 50, 65, 50, 72, 50 + s * 21, 61)
      circle(50 + s * 10, 53, 1.5, ink)
    }
    circle(50, 64, 2.35, ink)
    shape('#fffdf5', 15, 61, 35, 75, 48, 82, 27, 84)
    shape(accent, 29, 72, 49, 78, 79, 65, 71, 83, 49, 90, 27, 84)
  } else {
    shape(forest, 0, 69, 36, 46, 68, 68, 100, 45, 100, 83, 0, 88)
    shape('#78a7b4', 0, 81, 100, 68, 100, 100, 0, 100)
    for (let j = 0; j < 10; j++)
      rect(moon - 10 + random() * 11, 76 + random() * 23, random() * 18, 0.55, accent)
    for (let x of [8, 15, 92]) fir(x, 88, 1.2 + random() * 0.6)
  }
  for (let j = 0; j < 72; j++)
    circle(random() * 100, random() * 100, 0.13 + random() * 0.52, '#fffdf1ab')
  for (let j = 0; j < 6800; j++)
    rect(random() * 100, random() * 100, 0.23, 0.38, j % 2 ? '#fff8dd26' : '#150d2922')
  g.restore()
}
