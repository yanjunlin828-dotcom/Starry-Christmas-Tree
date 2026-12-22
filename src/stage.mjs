import { postcards, drawPostcard } from './postcards.mjs'
import { placeCharms, plushRenderer } from './charms.mjs'
import { layout as wallLayout, albumTitle, washingLine, print } from './scrapbook.mjs'
import { addBase } from './roots.mjs'
// Real-time paper sprites projected from a Three.js scene.
import * as THREE from 'three'
import { suspended } from './rig.mjs'
import { mountCord, paintPaper, panelGeometry, sampleLamps, foregroundWeight } from './ornament.mjs'
export function createStage(createCanvas, atlases) {
  let greeting = null
  const { PI, sin, cos, sqrt, pow, abs, hypot, max, min, exp, floor, round, ceil } = Math
  const TAU = PI * 2,
    V = THREE.Vector3
  const clamp = (n, a = 0, b = 1) => max(a, min(n, b)),
    mix = (a, b, f) => a + (b - a) * f
  const smooth = (a, b, n) => {
    let t = clamp((n - a) / (b - a))
    return t * t * (3 - 2 * t)
  }
  const ease = (a, b, n) => {
    let t = clamp((n - a) / (b - a))
    return t * t * t * (10 + t * (6 * t - 15))
  }
  const pulse = (a, b, c, t) => smooth(a, b, t) * (1 - smooth(b, c, t))
  const wave = (a, b, t) => sin(PI * clamp((t - a) / (b - a)))
  let seed = 46267
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function rr(a, b) {
    return mix(a, b, rand())
  }
  const pick = (a) => a[floor(rand() * a.length)]
  const tex = (w, h = w) => {
    let c = createCanvas(w, h),
      g = c.getContext('2d')
    g.lineCap = g.lineJoin = 'round'
    return g
  }
  const fg = '#fff2d5',
    gold = '#ffd05b',
    ink = '#12172b',
    red = '#ff7569'
  const palette = [
    '#ffcf60',
    '#fff0b8',
    '#ffdc78',
    '#ffb571',
    '#a4d786',
    '#6ec198',
    '#80d5b4',
    '#c1db79',
    '#ff7165',
    '#fba4a9',
    '#93d3e6',
    '#f6eacf',
  ]
  function line(g, pts, col, width, fill = false, closed = false) {
    g.beginPath()
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
    if (closed) g.closePath()
    if (fill) {
      g.fillStyle = col
      g.fill()
    }
    if (width) {
      g.strokeStyle = col
      g.lineWidth = width
      g.stroke()
    }
  }
  function disk(g, x, y, r, col) {
    g.fillStyle = col
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
  }
  function arc(g, x, y, rx, ry, col, width, start = 0, end = PI) {
    g.strokeStyle = col
    g.lineWidth = width
    g.beginPath()
    g.ellipse(x, y, rx, ry, 0, start, end)
    g.stroke()
  }
  function grain(g, p = 0.08, d = 40) {
    let { width: w, height: h } = g.canvas,
      im = g.getImageData(0, 0, w, h),
      v = im.data
    for (let i = 0; i < v.length; i += 4)
      if (v[i + 3]) {
        let n = (rand() + rand() - 1) * d
        v[i] += n
        v[i + 1] += n
        v[i + 2] += n
        if (rand() < p) v[i + 3] *= rr(0.05, 0.7)
      }
    g.save()
    g.resetTransform()
    g.putImageData(im, 0, 0)
    g.restore()
    return g.canvas
  }
  function edge(g, x, y, w, h, r = 1.8) {
    const v = [],
      a = [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
      ]
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 100; k++)
        v.push(
          mix(a[j][0], a[j + 1][0], k / 100) + rr(-r, r),
          mix(a[j][1], a[j + 1][1], k / 100) + rr(-r, r),
        )
    line(g, v, fg, 1, true, true)
  }
  function heart(g, x, y, r, angle = 0, col = red) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.beginPath()
    g.moveTo(0, r * 0.91)
    g.bezierCurveTo(-2 * r, -0.66 * r, -0.66 * r, -1.42 * r, 0, -0.45 * r)
    g.bezierCurveTo(0.7 * r, -1.5 * r, 1.92 * r, -0.65 * r, 0, 0.91 * r)
    g.fillStyle = col
    g.fill()
    g.restore()
  }
  function sprite(g, img, x, y, w, angle = 0, alpha = 1, h = (w * img.height) / img.width) {
    if (alpha < 0.004 || w <= 0) return
    g.save()
    g.globalAlpha = clamp(alpha)
    g.translate(x, y)
    if (angle) g.rotate(angle)
    g.drawImage(img, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function stamp(k, col) {
    let g = tex(56),
      c = 28
    g.translate(c, c)
    g.rotate(rr(-0.4, 0.4))
    if (k === 0 || k === 1) {
      let pts = [],
        s = rr(0.84, 1)
      for (let j = 0; j < 28; j++) {
        let a = (TAU * j) / 28,
          r = rr(19, 23)
        pts.push(r * cos(a), s * r * sin(a))
      }
      line(g, pts, col, 1.8, true, true)
    } else if (k === 2) {
      line(g, [-16, 9, -5, 2, 5, -3, 16, -9], col, 14)
    } else if (k === 3 || k === 4) {
      let n = k === 3 ? 4 : 8
      for (let i = 0; i < n; i++) {
        let a = (i * TAU) / n + rr(-0.09, 0.09)
        line(g, [0, 0, cos(a) * rr(18, 24), sin(a) * rr(18, 24)], col, rr(4.5, 6.5))
      }
    } else if (k === 5) heart(g, 0, 0, 26, 0, col)
    else if (k === 6) {
      let pts = []
      for (let j = 0; j < 10; j++) {
        let a = (j * PI) / 5 - PI / 2
        let r = j % 2 ? 11 : 24
        pts.push(cos(a) * r, sin(a) * r)
      }
      line(g, pts, col, 3, true, true)
    } else if (k === 7) {
      arc(g, 0, 0, 18, 17, col, 7, 0, TAU)
    }
    return grain(g, 0.065, 42)
  }
  const stamps = palette.map((col) => Array.from({ length: 8 }, (_, k) => stamp(k, col)))
  const bg = tex(1920, 1080)
  const bgL = bg.createRadialGradient(970, 450, 50, 960, 480, 1150)
  bgL.addColorStop(0, '#192239')
  bgL.addColorStop(0.55, '#11192c')
  bgL.addColorStop(1, '#0d1324')
  bg.fillStyle = bgL
  bg.fillRect(0, 0, 1920, 1080)
  for (let i = 0; i < 63000; i++) {
    let x = rand() * 1920,
      y = rand() * 1080
    line(bg, [x, y, x + rr(1, 7), y - rr(0.5, 4)], pick(['#909aca09', '#07092228']), rr(0.4, 1.7))
  }
  grain(bg, 0, 10)
  function makeStar() {
    let g = tex(340),
      a = []
    g.translate(170, 170)
    for (let j = 0; j < 10; j++) {
      let u = j * PI * 0.2 - PI / 2,
        r = [149, 73, 151, 73, 142, 73, 147, 75, 149, 72][j]
      a.push(cos(u) * r, sin(u) * r)
    }
    g.save()
    line(g, a, '#ffcf55', 22, true, true)
    g.clip()
    for (let k = 0; k < 550; k++) {
      let x = rr(-180, 180),
        y = rr(-180, 180),
        l = rr(5, 135)
      line(
        g,
        [x, y, x + l, y - l * 0.59 + rr(-4, 5)],
        pick(['#e8873526', '#fff99361', '#fff19464', '#fdb945a5']),
        rr(1.3, 6),
      )
    }
    g.restore()
    return grain(g, 0.047, 41)
  }
  const starBody = makeStar()
  // Keep the established arrangement of lights and photos.
  seed = 4155711709
  function paper(img, x, y, d) {
    let g = tex(580, 654)
    edge(g, 3, 3, 574, 648, 2.6)
    grain(g, 0.006, 21)
    g.drawImage(img, x, y, d, d, 28, 28, 524, 524)
    return g.canvas
  }
  let prints = new WeakMap(),
    enlarged = null,
    garland = null
  function userPicture(full, src, x = 0.5, y = 0.5) {
    const size = min(full.width, full.height)
    return {
      img: paper(full, (full.width - size) * x, (full.height - size) * y, size),
      full,
      src,
      x,
      y,
    }
  }
  const examples = postcards.map((scene, i) => {
    const picture = createCanvas(600, 600)
    drawPostcard(picture.getContext('2d'), scene, i)
    return { ...userPicture(picture), example: true }
  })
  // World coordinates use y-up, measured in the plane of the tree's trunk.
  const focal = 1490
  const cam = new THREE.PerspectiveCamera((2 * Math.atan(450 / focal) * 180) / PI, 16 / 9, 10, 4500)
  cam.position.set(0, 0, focal)
  cam.updateMatrixWorld()
  const axis = new V(0, 1, 0),
    projected = new V()
  function project(p) {
    let s = focal / (focal - p.z)
    projected.copy(p).project(cam)
    return { x: 800 * (projected.x + 1), y: 450 * (1 - projected.y), s }
  }
  // Keep the canopy deterministic across platform differences in rasterized paper edges.
  seed = 3998290575
  const layers = [
    [195, 409, 169],
    [305, 566, 235],
    [435, 687, 312],
  ]
  const particles = [],
    snow = [],
    stars = []
  const channels = [0, 0, 1, 1, 2, 2, 2, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 9, 10, 11, 11]
  for (let i = 0; i < 1300; i++) {
    let j = i < 222 ? 0 : i < 673 ? 1 : 2
    let [top, bottom, rmax] = layers[j]
    let h = pow(rand(), 0.61),
      a = rr(0, TAU),
      ph = rr(0, TAU)
    let r =
      (rmax * pow(h, 0.98) + 10) * (1 + 0.045 * cos(a * 5 + j) + 0.034 * sin(a * 7 - ph * 0.06))
    r *= i % 5 === 0 ? rr(0.14, 0.91) : rr(0.79, 1.035)
    if (i % 18 === 0) r += rr(8, 28)
    let y = mix(top, bottom, h) + sin(7 * a + 0.5 * j) * h * 9 + rr(-7, 8)
    let col = pick(channels),
      k = pick([0, 0, 0, 1, 1, 1, 2]),
      rad = rr(5, 15.4)
    if (i % 7 === 0) {
      col = pick([0, 1, 2, 6, 8, 9, 10])
      rad = rr(14, 24)
    }
    if (i % 15 === 0) {
      col = pick([0, 2, 4, 11, 8])
      k = pick([3, 3, 4, 6, 7])
      rad = rr(16, 29)
    }
    if (i % 39 === 0) {
      col = pick([0, 1, 2])
      k = 4
      rad = rr(27, 44)
    }
    if (i % 64 === 0) {
      col = 8
      k = 5
      rad = rr(22, 36)
    }
    const lon = a + rr(-1, 1),
      lat = rr(-1, 1)
    const er = pow(rr(0.02, 1), 0.32),
      ex = 650 * sqrt(1 - lat * lat) * er * sin(lon)
    const ey = 315 * lat * er,
      ez = 456 * sqrt(1 - lat * lat) * er * cos(lon)
    particles.push({
      i,
      orig: new V(r * sin(a), 450 - y, r * cos(a)),
      spin: rr(-0.6, 0.6),
      ph,
      rad,
      col,
      k,
      bright: k === 4 || (col <= 2 && i % 8 === 0),
      offset: rr(-0.14, 0.14),
      swirl: rr(0.3, 1.24),
      cloud: new V(ex, ey, ez),
      rot: rr(-0.9, 0.9),
      speed: pick([1, 2, 3]),
      p: new V(),
      back: rr(0.56, 0.9),
    })
  }
  // A loose diagonal path of yellow dots passes alternately in front and behind.
  for (let j = 0; j < 194; j++) {
    let h = (j + 1) / 196,
      a = h * TAU * 3.24 - 0.84,
      r = 70 + h * 259,
      y = 240 + h * 421
    particles.push({
      i: particles.length,
      orig: new V(r * sin(a), 450 - y + rr(-4, 4), r * cos(a)),
      ph: rr(0, TAU),
      rot: 0,
      col: pick([0, 1, 2]),
      k: j % 11 === 0 ? 4 : 0,
      rad: j % 11 === 0 ? 32 : rr(8, 14),
      bright: true,
      offset: rr(-0.09, 0.09),
      swirl: rr(0.8, 1.2),
      cloud: new V(540 * sin(a + 1.1), 290 - h * 560, 366 * cos(a + 1.1)),
      p: new V(),
      spin: rr(-0.5, 0.5),
      speed: 2,
      back: 0.6,
    })
  }
  for (let i = 0; i < 105; i++)
    snow.push({ x: rr(0, 1600), y: rr(0, 900), w: rr(1.6, 6), o: rr(0.3, 1), p: rr(0, TAU) })
  for (let [x, y, size, k] of [
    [212, 188, 19, 3],
    [379, 665, 21, 4],
    [1289, 235, 24, 4],
    [1130, 119, 16, 3],
    [1450, 587, 25, 3],
    [158, 516, 15, 3],
    [1226, 758, 14, 3],
    [451, 325, 18, 3],
    [314, 91, 11, 3],
    [1490, 387, 11, 3],
    [530, 790, 13, 3],
  ])
    stars.push({ x, y, size, k, ph: rr(0, TAU) })
  // A second, deliberately matte layer fills the tree. Generate after existing
  // ornaments so their colours and the motion of the old scene are repeatable.
  const corePalette = [
    '#368e77',
    '#3c8979',
    '#58b285',
    '#80c997',
    '#86d3b7',
    '#c1d779',
    '#ffd68a',
    '#ffe59e',
  ]
  const leaves = corePalette.map((color) => [0, 1, 2].map((shape) => stamp(shape, color)))
  const leafCounts = [258, 402, 610]
  for (let j = 0; j < 3; j++) {
    const [top, base, radius] = layers[j]
    for (let i = 0; i < leafCounts[j]; i++) {
      // Stagger successive rings along the cone, to avoid clumps in projection.
      const h = sqrt((i + rand()) / leafCounts[j]),
        a = i * 2.39996323 + rr(-0.14, 0.14)
      const r = (12 + radius * pow(h, 0.82)) * (0.98 + 0.04 * cos(a * 5 + j)) * sqrt(rr(0.05, 1))
      const y = mix(top - 5, base - 4, h) + 8 * h * sin(7 * a + 0.5 * j) + rr(-3, 3)
      const ph = rr(0, TAU),
        color = pick([0, 0, 1, 2, 2, 3, 3, 4, 5, 6, 7])
      const k = pick([0, 1, 1, 2, 2]),
        lat = rr(-1, 1),
        radius2 = sqrt(1 - lat * lat) * rr(0.57, 1.14)
      particles.push({
        leaf: true,
        orig: new V(r * sin(a), 450 - y, r * cos(a)),
        spin: rr(-0.5, 0.5),
        ph,
        rad: rr(9, 18) * (color >= 6 ? 0.74 : 1),
        col: color,
        k,
        offset: rr(-0.15, 0.15),
        swirl: rr(0.5, 1.37),
        cloud: new V(635 * radius2 * sin(a), 300 * lat, 415 * radius2 * cos(a)),
        rot: rr(-1, 1),
        speed: pick([1, 2, 3]),
        p: new V(),
      })
    }
  }
  // Warm cores and falloff are separate, keeping the colour around each bulb
  // while leaving the paper texture intact on the larger objects.
  function halo(stops) {
    const g = tex(192),
      grad = g.createRadialGradient(96, 96, 0, 96, 96, 96)
    for (const [pos, color] of stops) grad.addColorStop(pos, color)
    g.fillStyle = grad
    g.fillRect(0, 0, 192, 192)
    return g.canvas
  }
  const amber = halo([
    [0, '#ffefaeff'],
    [0.09, '#ffcd5be6'],
    [0.21, '#ffa73792'],
    [0.46, '#ff9a372b'],
    [0.75, '#ff902010'],
    [1, '#ff981f00'],
  ])
  const mint = halo([
    [0, '#88efbd64'],
    [0.35, '#4ddfa336'],
    [0.7, '#2cc99515'],
    [1, '#32c19b00'],
  ])
  const sparkle = tex(88)
  line(
    sparkle,
    [44, 2, 48, 33, 54, 40, 79, 44, 53, 48, 48, 54, 44, 86, 40, 54, 34, 49, 8, 44, 35, 40, 40, 34],
    '#fff8cb',
    1,
    true,
    true,
  )
  grain(sparkle, 0.04, 28)
  const shine = stamp(0, '#fffae0')
  const garlandStart = 1300,
    garlandCount = 194
  for (let i = 0; i < garlandCount; i++) {
    const bead = particles[garlandStart + i],
      h = (i + 1) / (garlandCount + 2)
    bead.garland = true
    bead.phase = h
    // Fewer lit bulbs per turn at the narrow end. Intervening dots stay matte.
    bead.lamp = bead.k === 4 || (h < 0.38 ? i % 3 === 1 : h < 0.69 ? i % 2 === 0 : i % 3 !== 0)
    bead.rad *= bead.k === 4 ? 0.81 : bead.lamp ? 0.95 : 0.5
  }
  addBase({ particles, stamp, rand, rr, pick, V })
  const paperTools = {
    sprite,
    heart,
    amber,
    spark: sparkle.canvas,
    star: stamps[1][6],
    leaves,
    stamps,
  }
  const drawToy = plushRenderer(createCanvas, atlases, paperTools)
  const q = new V(),
    orbit = new THREE.Matrix4()
  function objectList(b) {
    const { u, t, open, focus, yaw, ys, xs, fan, spread } = b
    const list = []
    const fadeMore = b.mobile ? 0.055 : 0.024
    orbit.makeRotationY(fan)
    for (let a of particles) {
      let { i, col, k, rad, p, orig, ph, offset } = a
      let f = smooth(0, 1, clamp(open + offset * open * (1 - open) * 3))
      let twist = sin(PI * f)
      const wood = a.part === 'wood',
        still = wood ? 0.16 : a.part === 'foot' ? 0.24 : 1
      p.copy(orig)
      p.x = p.x * xs + sin(ph + u * 3) * 3.2 * still
      p.z = p.z * xs + cos(ph + u * 2) * 3 * still
      p.y = (p.y + 252) * ys - 252 + 4.3 * still * sin(ph + u * a.speed * 2)
      p.applyAxisAngle(
        axis,
        yaw +
          (a.garland ? 0.16 * sin(3 * u) : 0) +
          twist * a.swirl +
          0.055 * sin(ph * 0.05 + orig.y / 90 + 2 * u),
      )
      if (f > 0) {
        q.copy(a.cloud).applyMatrix4(orbit)
        q.x += 19 * sin(ph + u * 3)
        q.y += 23 * cos(ph + u * 4) - 5
        q.x *= spread
        q.y *= spread
        q.z *= spread
        p.lerp(q, f)
        p.y += twist * 65 * sin(ph * 6) + twist * 28
        p.x += twist * 85 * cos(ph * 2)
        if (focus > 0) {
          let d = hypot(p.x, p.y),
            move = focus * (228 + 245 * exp(-d / 255))
          p.x += (p.x / (d || 1)) * move * 1.55
          p.y += (p.y / (d || 1)) * move
        }
      }
      let { x, y, s } = project(p)
      if (x < b.left - 45 || x > b.right + 45 || y < -45 || y > 936) continue
      // A few flat colour levels, no specular highlights or continuously lit spheres.
      let depth = p.z / (f * 0.6 + 1)
      let value =
        0.23 +
        0.13 * smooth(-145, -95, depth) +
        0.25 * smooth(-32, 23, depth) +
        0.36 * smooth(26, 89, depth) +
        0.09 * smooth(112, 135, depth)

      let op =
        (value * (1 - 0.57 * f) + 0.51 * f) *
        (0.945 + 0.055 * sin(ph + u * 5)) *
        (1 - 0.21 * f) *
        (1 - 0.79 * focus)
      if (k >= 3 && k <= 6 && depth > 50) op = min(1, op * 1.16)
      if (open > 0) op *= 1 - 0.37 * open
      if (a.garland) op *= mix(1, 0.28, f)
      if (y < 138) op *= mix(1, smooth(90, 150, y), f)
      let sz =
        rad *
        s *
        (0.9 + 0.15 * smooth(-88, 80, depth)) *
        (1 + 0.09 * sin(6 * u + ph)) *
        (1 - 0.02 * f)
      if (a.leaf) {
        op *= mix(0.84, 0.27, f)
        sz *= mix(1, 0.55, f)
      }
      if (a.part) {
        // Shade the recess beneath the skirt. Local depth lights the small column.
        const value = wood
          ? 0.63 + 0.33 * smooth(-16, 17, depth)
          : 0.29 + 0.65 * smooth(-38, 51, depth)
        op = mix(value * a.brightness * (1 - 0.9 * focus), op, f)
        if (wood) op *= 1 - smooth(0.09, 0.78, open)
      }
      if (op < fadeMore) continue
      let light = 0,
        flash = 0
      if (a.part === 'ember') {
        light = op * (0.77 + 0.23 * sin(ph + u * 5)) * (1 - open)
        flash = light * 0.22
      } else if (a.lamp) {
        // Light chases in small groups, from the lower boughs towards the star.
        const chase = pow(0.5 + 0.5 * cos(TAU * a.phase * 2.7 + u * 4), 4)
        light = op * smooth(-60, 80, depth) * (0.57 + 0.61 * chase + 0.16 * sin(6 * u + ph))
        flash = k === 4 ? light * (0.33 + 0.67 * chase) : 0
      } else if (!a.garland && !a.leaf && (a.bright || i % 17 === 0)) {
        const pulse = pow(0.5 + 0.5 * sin(6 * u + ph), 3)
        light = op * smooth(-48, 69, depth) * (0.26 + 0.75 * pulse)
        flash = k === 4 || i % 51 === 0 ? light * pulse : 0
      }
      // The ripple is tied to the input in stage space, not a timed sequence.
      if (b.pointer && !open) {
        const dx = x - b.pointer.x,
          dy = y - b.pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < 15500) {
          const n = (1 - d2 / 15500) ** 2 * b.pointer.strength
          x += dx * 0.32 * n * still
          y += dy * 0.32 * n * still
          if (a.bright || a.lamp) light += n * 0.72
        }
      }
      for (const v of b.pulses) {
        const dx = x - v.x,
          dy = y - v.y,
          d2 = dx * dx + dy * dy
        if (d2 > v.cut) continue
        const d = sqrt(d2)
        const n = (d - v.rad) / 55
        if (abs(n) > 2.5) continue
        const k = exp(-n * n) * v.force * still
        x += ((k * dx) / (d + 3)) * 14
        y += ((k * dy) / (d + 3)) * 14
        sz *= 1 + 0.26 * k
        if (!a.leaf && (a.bright || a.garland || (k > 0.85 && i % 8 === 0))) {
          light += 0.92 * k
          flash += 0.48 * k
        }
      }
      list.push({
        z: p.z,
        x,
        y,
        w: sz,
        angle: a.rot + a.spin * sin(u * 3 + ph) + a.spin * twist * 2.6,
        op,
        world: p,
        img: a.texture ?? (a.leaf ? leaves[col][k] : stamps[col][k]),
        light,
        flash,
        bulb: a.garland,
      })
    }
    return list.sort((a, b) => a.z - b.z)
  }
  const Z = new V(0, 0, 1)
  function cardsAt(b) {
    const { u, t, open, focus, items, page, selected } = b
    const cards = [],
      start = page * 6,
      count = min(6, items.length - start)
    const scale = b.scale,
      vw = (b.right - b.left) * scale,
      vh = (b.bot - b.top) * scale
    const wall = (b.wall = wallLayout(vw, vh, count))
    const width = wall.width / scale
    for (let i = 0; i < items.length; i++) {
      const item = items[i],
        rig = item.rig
      if (!item.mounted && !open && selected !== i) continue
      const frame = suspended(rig, b)
      const p = frame.p
      const j = i - start,
        here = j >= 0 && j < count,
        chosen = selected === i
      const f = here ? open : 0,
        k = chosen ? focus : 0
      const visibility = mix(
        item.mounted ? smooth(-0.02, 0.55, frame.front) : 0,
        here ? 1 : 0,
        open,
      )
      const face = smooth(0.05, 0.45, f + k)
      if (visibility < 0.005 && !chosen) continue
      const slot = wall.slot(here ? j : 0)
      const active = b.tug === i || b.target === i
      const age = b.t - b.placedAt
      const landing =
        !b.reduced && b.entering >= 0 && i >= b.entering && age < 1.5
          ? exp(-age * 3.8) * 0.19 * sin(age * 13 + 1 + i)
          : 0
      const angle = slot.angle + (b.reduced ? 0 : 0.018 * sin(4 * u + i)) + landing
      const destX = b.left + slot.x / scale - sin(angle) * width * 0.56364
      const destY = b.top + slot.y / scale + cos(angle) * width * 0.56364
      const { x: x0, y: y0, s } = project(p)
      const lift = sin(PI * f)
      let x = mix(x0, destX, f) + sin(i * 3.4) * 31 * lift + b.pageShift * f
      let y = mix(y0, destY, f) - 54 * lift
      const rel = active && !b.selectedMode && (b.isAlbum || frame.front > 0.4)
      rig.zoom = (rig.zoom || 0) + ((rel ? 1 : 0) - (rig.zoom || 0)) * (1 - exp(-b.dt * 9))
      let w = mix(
        s * rig.size * (1 + 0.035 * frame.light + 0.24 * rig.zoom),
        width * (1 + 0.04 * rig.zoom),
        f,
      )
      y += width * 0.0225 * rig.zoom * f
      const reveal = smooth(0.09, 0.73, f + k)
      const orientation = frame.orientation.slerp(
        new THREE.Quaternion().setFromAxisAngle(Z, -angle),
        face,
      )
      // In tree mode the front hemisphere masks the back. Tiny edge-on cards
      // stay in the hit area until turned, without adding another bright rim.
      const c = {
        p,
        z: mix(p.z, 510, f) + 900 * k,
        x,
        y,
        s,
        w,
        angle,
        op: visibility,
        photo: i,
        img: item.img,
        orientation,
        hook: frame.hook,
        branch: frame.branch,
        tether: 1 - smooth(0, 0.075, f + k),
        reveal,
        bottom: mix(580, 654, reveal),
        pinLight: 0.57 + 0.3 * sin(6 * u + rig.phase),
        front: frame.front,
        litFront: frame.light,
        active,
        chosen,
        focus: k,
        item,
      }
      if (k > 0) {
        const im = item.full,
          ratio = im.width / im.height
        const unit = min(1.76, vw / 293, vh / 385)
        const innerH = min(
          vh - 2 * min(86, vh * 0.2) - 50 * unit,
          680,
          (vw * 0.89 - 22 * unit) / ratio,
          1020 / ratio,
        )
        // Keep a minimum paper margin for unusual panorama or portrait proportions.
        const finalUnit = min(unit, (innerH * ratio) / 128)
        const fullW = (innerH * ratio + 22 * finalUnit) / scale,
          fullH = (innerH + 50 * finalUnit) / scale
        c.x = mix(c.x, 800, k) + b.shift * k
        c.y = mix(c.y, 405, k) - sin(PI * k) * 36
        const unfold = mix(smooth(0.49, 1, k), k, open)
        const thumb = mix(w, mix(w, min(fullW, fullH * 0.87), k), 1 - open)
        c.w = mix(thumb, fullW, unfold)
        c.paperH = mix((thumb * c.bottom) / 580, fullH, unfold)
        c.unit = mix(thumb / 220, finalUnit / scale, unfold)
        c.angle = mix(angle, -0.021 + 0.008 * sin(3 * u), k)
        c.orientation.slerp(new THREE.Quaternion().setFromAxisAngle(Z, -c.angle), k)
        c.op = mix(c.op, 1, k)
      }
      panelGeometry(c, focal, project)
      cards.push(c)
    }
    return cards.sort((a, b) => a.z - b.z)
  }
  function mascot(g, b, cards) {
    const { u, t, open, focus } = b
    const selected = cards.find((c) => c.chosen)
    const go = selected ? focus : 0,
      move = sin(PI * go)
    const { titleSize, titleY } = b.wall
    const headW = (72 * titleSize) / b.scale
    const w = mix(mix(132, headW, open), min(94, 66 / b.scale, (b.bot - b.top) * 0.125), go)
    const homeX = 800 + sin(3 * u) * 5,
      homeY = 158 + 6 * cos(6 * u)
    const x =
      mix(
        mix(homeX, 800 - (110 * titleSize) / b.scale, open),
        selected ? selected.x + selected.w * 0.443 : 800,
        go,
      ) +
      move * 85
    const y =
      mix(
        mix(homeY, b.top + titleY / b.scale, open),
        selected
          ? selected.y - (selected.paperH ? selected.paperH * 0.5 : selected.w * 0.565)
          : 158,
        go,
      ) -
      move * 53
    b.star = { x, y, w }
    const tilt =
      mix(-0.11 + 0.115 * sin(4 * u), 0.17 + 0.08 * sin(6 * u), go) + move * 0.43 + 0.15 * b.starPop
    const squash = 1 - 0.135 * b.starPop + 0.07 * b.charge
    const blink = 1 - smooth(0.015, 0.13, abs(((t + 1.8) % 3.42) - 1.71))
    const happy = max(smooth(0.65, 1, go), b.charge, b.joy)
    const breath = 0.5 + 0.5 * sin(u * 5)
    g.save()
    g.globalCompositeOperation = 'lighter'
    sprite(
      g,
      amber,
      x,
      y,
      w * (2.7 + breath * 0.32),
      0,
      (0.52 + 0.18 * breath + 0.2 * move) * (1 - 0.62 * go),
    )
    g.restore()
    for (let j = 0; j < 5; j++) {
      const dir = j * 1.25 - 0.62,
        dist = (0.59 + 0.085 * sin(4 * u + j)) * w
      const spark = pow(0.5 + 0.5 * sin(5 * u + j * 2.1), 2)
      sprite(
        g,
        sparkle.canvas,
        x + cos(dir) * dist,
        y + sin(dir) * dist,
        ((7 + spark * 10) * w) / 139,
        dir * 0.17,
        spark * (1 - go),
      )
    }
    g.save()
    g.translate(x, y)
    g.rotate(tilt)
    g.scale((w / 160) * (2 - squash), (w / 160) * squash)
    sprite(g, starBody, 0, 0, 160)
    let look = -4 * open + 2 * focus + 2 * sin(3 * u) + b.look
    for (let a of [-1, 1]) {
      disk(g, a * 31, 13, 8.7, '#ff876f')
      const k = 22 * a + look
      if (happy > 0.32) arc(g, k, -1, 5.4, happy * 4.9, ink, 4, 0, PI)
      else if (blink > 0.79) line(g, [k - 4, -1, k + 4, -1], ink, 3.8)
      else {
        g.save()
        g.translate(k, -2 + open * 2)
        g.scale(1, 1.28 - blink)
        disk(g, 0, 0, 4.55, ink)
        g.restore()
      }
    }
    if (move > 0.29) disk(g, 0, 12, 5.4, ink)
    else arc(g, look * 0.5, 5, 6.8, 6 + happy * 1.4, ink, 3.9, 0.14, PI - 0.14)
    g.restore()
    let tap = b.starPop
    if (tap > 0)
      for (let j = 0; j < 3; j++) {
        let a = -1 + j * 0.41,
          r = w * 0.52 + 5 * tap
        line(
          g,
          [
            x + r * cos(a),
            y + r * sin(a),
            x + (r + tap * 16) * cos(a),
            y + (r + tap * 16) * sin(a),
          ],
          fg,
          3.3 * tap,
        )
      }
  }
  function paintLight(g, a, weight) {
    const d = clamp(a.w, 7, 20)
    sprite(
      g,
      amber,
      a.x,
      a.y,
      d * (a.bulb ? 5.25 : 4.8),
      0,
      weight * a.light * (a.bulb ? 0.84 : 0.59),
    )
    sprite(g, shine, a.x, a.y, d * 0.64, a.angle, weight * a.light * 0.9)
    if (a.flash > 0.035)
      sprite(
        g,
        sparkle.canvas,
        a.x,
        a.y,
        d * (1.45 + 0.78 * a.flash),
        a.angle * 0.44,
        weight * a.flash,
      )
  }
  // Offscreen paper keeps the fine pencil edges stable throughout the swing.
  // Cache by the source photo so imports and removed photos can be collected.
  function scrapbook(g, c, b) {
    const { x, y, w, angle, item, photo } = c,
      h = c.paperH || (w * 248) / 220
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.globalAlpha = c.op
    if (c.focus) {
      const unit = c.unit,
        clip = (1 - c.focus) * b.open
      const full = item.full
      if (c.focus === 1) {
        const key = [w, h, photo, b.sc].join(',')
        if (enlarged?.key !== key || enlarged.image !== full) {
          const d = min(b.sc, 2000 / max(w, h)),
            pad = 34 * unit
          const cache = tex(ceil((w + pad * 2) * d), ceil((h + pad * 2) * d))
          cache.translate(cache.canvas.width / 2, cache.canvas.height / 2)
          cache.scale(d, d)
          print(cache, full, w, h, photo, 0, unit)
          enlarged = { key, image: full, paper: cache.canvas, d }
        }
        const { paper, d } = enlarged
        g.drawImage(
          paper,
          -paper.width / (2 * d),
          -paper.height / (2 * d),
          paper.width / d,
          paper.height / d,
        )
      } else print(g, full, w, h, photo, clip, unit, item.x, item.y)
    } else {
      const type = photo % 6
      let cache = prints.get(item.full)
      if (!cache) prints.set(item.full, (cache = new Map()))
      if (!cache.has(type)) {
        const texture = tex(672, 744)
        texture.translate(336, 372)
        texture.scale(2.4, 2.4)
        print(texture, item.full, 220, 248, type, 1, 1, item.x, item.y)
        cache.set(type, texture.canvas)
      }
      g.scale(w / 220, w / 220)
      g.drawImage(cache.get(type), -140, -155, 280, 310)
    }
    g.restore()
  }
  function wallArt(g, b) {
    const { sc, scale, left, top, wall } = b
    const w = (b.right - left) * scale,
      h = (b.bot - top) * scale
    const key = [w, h, sc, wall.count].join(',')
    if (garland?.key !== key) {
      const d = sc / scale,
        layer = tex(round(w * d), round(h * d))
      layer.scale(d, d)
      washingLine(layer, w, h, wall)
      const lettering = tex(round(w * d), ceil((wall.titleY + 46 * wall.titleSize) * d))
      lettering.scale(d, d)
      albumTitle(lettering, w, wall)
      garland = { key, layer: layer.canvas, title: lettering.canvas }
    }
    g.save()
    g.globalAlpha = smooth(0.29, 0.87, b.open)
    g.drawImage(garland.layer, left, top, w / scale, h / scale)
    g.globalAlpha *= 1 - b.focus
    g.drawImage(garland.title, left, top, w / scale, garland.title.height / sc)
    g.restore()
  }
  function draw(g, b) {
    const { u, open, focus } = b
    const sc = b.sc,
      l = b.left,
      r = b.right,
      top = b.top,
      bot = b.bot
    g.imageSmoothingEnabled = true
    g.setTransform(sc, 0, 0, sc, -l * sc, -top * sc)
    g.drawImage(bg.canvas, l, top, r - l, bot - top)
    for (let a of snow) {
      let y =
        top - 10 + ((a.y / 900 + 0.012 * b.t + 0.012 * sin(a.p + 3 * u) + 1) % 1) * (bot - top + 20)
      let x = l + (a.x / 1600) * (r - l) + 20 * cos(a.p + u * 2)
      sprite(g, stamps[11][0], x, y, a.w, 0, a.o * (0.76 + 0.22 * sin(a.p + 4 * u)))
    }
    for (let a of stars)
      sprite(
        g,
        stamps[a.k === 4 ? 0 : 2][a.k],
        l + (a.x / 1600) * (r - l),
        a.y,
        a.size * (1 + 0.22 * cos(a.ph + u * 4)),
        0.17 * sin(a.ph + u * 3),
        0.9,
      )
    if (greeting)
      sprite(
        g,
        greeting,
        800,
        48 - 90 * focus,
        b.mobile ? 507 : 475,
        0,
        (1 - focus) * (1 - smooth(0, 0.58, open)),
      )
    g.save()
    g.globalCompositeOperation = 'lighter'
    sprite(g, mint, 800, 524, 865, 0, 0.6 * (1 - open), 850)
    sprite(g, amber, 800, 760, 467, 0, 0.21 * (1 - open) * (1 - focus), 85)
    g.restore()

    const list = open === 1 ? [] : objectList(b),
      cards = cardsAt(b),
      lights = []
    if (!focus) enlarged = null
    const toys = (b.toys = placeCharms(b, project).filter((t) => atlases[t.id]))
    // Merge the cords into the sorted branches at their actual anchor depth.
    // The hanging objects below them keep their own depth and hit targets.
    const mounts = [...cards, ...toys]
      .filter((c) => c.tether * c.op > 0.005)
      .sort((a, b) => a.hook.z - b.hook.z)
    let j = 0
    for (const a of list) {
      while (j < mounts.length && mounts[j].hook.z <= a.z) mountCord(g, mounts[j++], paperTools)
      if (a.light > 0.025) lights.push(a)
      sprite(g, a.img, a.x, a.y, a.w, a.angle, a.op * (1 - smooth(0.47, 1, open)))
    }
    while (j < mounts.length) mountCord(g, mounts[j++], paperTools)
    g.save()
    g.globalCompositeOperation = 'screen'
    for (const a of lights) paintLight(g, a, 1)
    g.restore()
    for (const toy of toys) if (toy.pop <= 0.12) drawToy(g, toy, lights, list, b)
    if (open > 0.29) wallArt(g, b)
    for (const c of cards) {
      const albumPrint = (c.reveal > 0.98 && open > 0.5) || c.focus >= 0.49
      if (!albumPrint) sampleLamps(c, lights)
      if (c.chosen && focus > 0) {
        g.fillStyle = 'rgba(8,14,31,' + focus * 0.76 + ')'
        g.fillRect(l, top, r - l, bot - top)
      }
      if (albumPrint) scrapbook(g, c, b)
      else paintPaper(g, c, paperTools)
      if (!albumPrint && c.reveal < 0.99 && c.op > 0.2) {
        g.save()
        g.beginPath()
        for (const pt of c.corners) g.lineTo(pt.x, pt.y)
        g.closePath()
        g.clip()
        const near = c.w * 0.91 + 42
        for (const a of list) {
          if (abs(a.x - c.x) > near || abs(a.y - c.y) > near) continue
          const f = c.op * foregroundWeight(c, a)
          if (f > 0) sprite(g, a.img, a.x, a.y, a.w, a.angle, a.op * f)
        }
        g.globalCompositeOperation = 'screen'
        for (const a of lights) {
          if (abs(a.x - c.x) > near + 40 || abs(a.y - c.y) > near + 40) continue
          const f = c.op * foregroundWeight(c, a)
          if (f > 0.01) paintLight(g, a, f)
        }
        g.restore()
      }
      if (c.active && !b.selectedMode) {
        const k = 1 + 0.11 * sin(u * 9)
        sprite(g, sparkle.canvas, c.x + c.w * 0.49, c.y - c.w * 0.48, 23 * k, 0.14)
        sprite(g, amber, c.x + c.w * 0.49, c.y - c.w * 0.48, 65 * k, 0.14, 0.7)
      }
    }
    for (const toy of toys) if (toy.pop > 0.12) drawToy(g, toy, lights, list, b)
    mascot(g, b, cards)
    if (b.wish > 0) {
      const dest = cards.find((c) => c.photo === b.target)
      const p = b.wish,
        trail = (t) => {
          const end = smooth(0.42, 1, t)
          const r = sin(t * PI)
          return {
            x: mix(b.star.x, dest?.x ?? 800, end) + r * 224 * sin(2 * PI * t),
            y: mix(b.star.y, dest?.y ?? 280, end) + r * (172 + 54 * cos(2 * PI * t)),
          }
        }
      for (let j = 23; j >= 0; j--) {
        let t = p - j * 0.009
        if (t < 0) continue
        const pt = trail(t),
          k = 1 - j / 24
        sprite(g, amber, pt.x, pt.y, 39 * k, 0.1, k * 0.77)
        sprite(
          g,
          j % 3 ? shine : sparkle.canvas,
          pt.x,
          pt.y,
          j === 0 ? 34 : (j % 3 ? 7 : 20) * k,
          t * 6,
          k,
        )
      }
    }
    b.cards = cards
    // Burst particles have a projected 3D drift. The longer the press, the
    // more they organise themselves into a heart just before falling as snow.
    for (const a of b.motes) {
      const k = a.age / a.life,
        alpha = 1 - smooth(0.5, 1, k)
      const x = a.x,
        y = a.y,
        d = a.size * alpha
      if (a.glow) sprite(g, amber, x, y, d * 4, 0, alpha * 0.48)
      sprite(g, a.kind === 8 ? sparkle.canvas : stamps[a.color][a.kind], x, y, d, a.rot, alpha)
    }
    if (b.charge > 0 && b.pointer) {
      const { x, y } = b.pointer,
        pow = b.charge
      sprite(g, amber, x, y, 46 + 104 * pow, 0, 0.4 + 0.53 * pow)
      for (let i = 0; i < 22; i++) {
        const theta = (i * TAU) / 22 + u * 4
        const dist = (24 + 34 * pow) * (1 + 0.18 * sin(3 * theta + u * 12))
        sprite(
          g,
          stamps[i % 3][i % 5 === 0 ? 4 : 1],
          x + dist * cos(theta),
          y + dist * sin(theta),
          6 + 7 * pow,
          theta,
          pow,
        )
      }
      heart(g, x, y, 6 + pow * 16, -0.12)
    }
  }
  return {
    draw,
    examples,
    userPicture,
    setGreeting: (image) => {
      greeting = image
    },
  }
}
