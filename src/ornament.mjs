// Shading and mounting details are drawn at the same scale as the crayon
// particles. Do not attach any bloom to the photograph itself.
import * as THREE from 'three'
const V = THREE.Vector3
const { hypot, exp, abs, max, min, sin, cos, PI } = Math
const clamp = (x, l = 0, h = 1) => min(h, max(l, x))
const lerp = (a, b, k) => a + (b - a) * k
function segment(g, p, q, colour, w) {
  g.strokeStyle = colour
  g.lineWidth = w
  g.beginPath()
  g.moveTo(p.x, p.y)
  g.lineTo(q.x, q.y)
  g.stroke()
}
function spot(g, x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, 2 * PI)
  g.fill()
}
export function mountCord(g, c, tools) {
  const { origin, clip, twig, tether } = c
  const a = tether * c.op * (0.38 + 0.62 * (c.litFront ?? c.shade))
  if (a < 0.005) return
  const end = {
    x: lerp(origin.x, clip.x, tether * tether),
    y: lerp(origin.y, clip.y, tether * tether),
  }
  g.save()
  g.lineCap = 'round'
  // A short length of thread catches the light below the needles.
  const thread = g.createLinearGradient(origin.x, origin.y, end.x, end.y)
  thread.addColorStop(0, '#9e97611c')
  thread.addColorStop(0.48, '#d1ad758e')
  thread.addColorStop(1, '#ffde9dda')
  g.globalAlpha = a
  segment(g, origin, end, thread, 1.16)
  if (c.id !== undefined) {
    g.save()
    g.translate(origin.x, origin.y)
    g.rotate(c.roll)
    g.strokeStyle = '#b95345a0'
    g.lineWidth = 1.45
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-6, -6, -8, 3, 0, 0)
    g.bezierCurveTo(6, -6, 8, 3, 0, 0)
    g.stroke()
    g.restore()
  }
  // The last needles extend over the knot, even between sparse branches.
  const dx = origin.x - twig.x,
    dy = origin.y - twig.y
  const length = hypot(dx, dy),
    dir = Math.atan2(dy, dx)
  segment(g, twig, origin, '#56836972', 1.3)
  for (let n = 0; n < 7; n++) {
    const j = n / 6,
      sign = n % 2 ? 1 : -1
    const r = (1 - j * 0.36) * min(1, length / 18)
    const x = twig.x + j * dx - sign * sin(dir) * 4 * r,
      y = twig.y + j * dy + sign * cos(dir) * 4 * r
    tools.sprite(
      g,
      tools.leaves[(n + 2 * (c.photo ?? c.id)) % 6][2],
      x,
      y,
      11 * r + 5,
      dir + sign * 0.62 + 0.5,
      a * 0.83,
    )
  }
  g.restore()
}

// The centre and two basis vectors come from the 3D panel. Project their
// local derivatives; for these small prints this avoids seams at the diagonal.
export function panelGeometry(c, focal, project) {
  const { p, orientation, w, x, y, bottom } = c
  const X = new V(1, 0, 0).applyQuaternion(orientation)
  const Y = new V(0, -1, 0).applyQuaternion(orientation)
  const N = new V(0, 0, 1).applyQuaternion(orientation)
  const dx = X.x + (X.z * p.x) / (focal - p.z),
    dy = -X.y - (X.z * p.y) / (focal - p.z)
  const ex = Y.x + (Y.z * p.x) / (focal - p.z),
    ey = -Y.y - (Y.z * p.y) / (focal - p.z)
  const det = dx * ey - dy * ex
  const corner = (u, v) => ({
    x: x + (w * (dx * u + ex * v)) / 580,
    y: y + (w * (dy * u + ey * v)) / 580,
  })
  c.clip = corner(0, -bottom / 2 + 8)
  c.origin = project(c.hook)
  c.twig = project(c.branch)
  c.N = N
  c.face = det
  c.basis = [dx, dy, ex, ey]
  c.X = X
  c.Y = Y
  c.corners = [
    corner(-290, -bottom / 2),
    corner(290, -bottom / 2),
    corner(290, bottom / 2),
    corner(-290, bottom / 2),
  ]
}

// Point light irradiance sampled across the paper. The brightest lamps on
// either side colour the rim. Rear lights transmit a little through the paper.
export function sampleLamps(c, lights) {
  const { p, X, Y, N } = c
  const shades = [{ u: 0, v: -32, power: 0.28 * c.pinLight }]
  let flux = 0.28 * c.pinLight
  const d = new V()
  for (const bulb of lights) {
    d.copy(bulb.world).sub(p)
    const d2 = d.lengthSq()
    if (d2 > 145 * 145) continue
    const incidence = d.dot(N) * Math.sign(c.face)
    const side = clamp(0.62 + incidence / 80, 0.41, 1)
    const power = bulb.light * side * exp(-d2 / (67 * 67))
    if (power < 0.01) continue
    flux += power
    shades.push({ u: d.dot(X), v: d.dot(Y), power, flash: bulb.flash })
  }
  shades.sort((a, b) => b.power - a.power)
  c.lit = 1 - exp(-flux * 0.85)
  c.shades = shades.slice(0, 4)
  // Find where light strikes an edge, in the changing coordinate system of
  // the paper. Blend all sources so the highlight never hops to a new lamp.
  let u = 0,
    v = 0
  for (const light of shades) {
    u += light.u * light.power
    v += light.v * light.power
  }
  const size = max(1, abs(u), abs(v))
  c.glint = {
    x: c.x + (c.w * 0.49 * (u * c.basis[0] + v * c.basis[2])) / size,
    y: c.y + (c.w * 0.49 * (u * c.basis[1] + v * c.basis[3])) / size,
    power: clamp(size / 16) * c.lit * (1 - c.reveal),
  }
}

// Split neighbouring particle coverage at the depth of the tilted plane,
// so a flake in front of the lower corner does not blink behind the print.
export function foregroundWeight(c, a) {
  if (c.reveal > 0.999 || abs(c.face) < 0.035) return 0
  const [dx, dy, ex, ey] = c.basis
  const vx = a.x - c.x,
    vy = a.y - c.y
  const xx = (vx * ey - vy * ex) / c.face,
    yy = (vy * dx - vx * dy) / c.face
  const z = c.p.z + (c.X.z * xx + c.Y.z * yy) / c.s
  const k = clamp((a.z - z + 2) / 17)
  // Keep the subject legible when a bright bulb crosses an inset print.
  const edge = clamp((max(abs(xx), abs(yy)) / c.w - 0.18) / 0.32)
  const cover = 1 - (1 - edge * edge * (3 - 2 * edge)) * 0.78 * c.litFront
  return k * k * (3 - 2 * k) * (1 - c.reveal) * cover
}

export function paintPaper(g, c, tools) {
  const { x, y, w, bottom, basis, face, photo, reveal, lit } = c
  const [dx, dy, ex, ey] = basis
  const H = 1 - reveal
  const exposure = lerp(c.litFront, 1, reveal)
  const alpha = c.op * (0.72 + 0.28 * exposure),
    rim = c.op * (0.12 + 0.88 * exposure)
  g.save()
  g.globalAlpha = alpha
  g.translate(x, y)
  // A narrow tinted edge remains at grazing angles.
  if (H > 0.01) {
    const m = c.corners
    g.save()
    g.globalAlpha = H * rim
    for (let j = 0; j < 4; j++) {
      const p = m[j],
        q = m[(j + 1) % 4]
      segment(
        g,
        { x: p.x - x, y: p.y - y + 0.45 },
        { x: q.x - x, y: q.y - y + 0.45 },
        j === 0 ? '#caa76f' : '#966647',
        1.6,
      )
    }
    g.restore()
  }
  if (abs(face) > 0.012) {
    g.transform(dx, dy, ex, ey, 0, 0)
    g.scale(w / 580, w / 580)
    g.translate(-290, -bottom / 2)
    if (face > 0) {
      g.drawImage(c.img, 0, 0, 580, bottom, 0, 0, 580, bottom)
      if (reveal > 0.01)
        tools.heart(
          g,
          290,
          (552 + bottom) * 0.5,
          23 * reveal,
          photo === 0 ? -0.12 : 0.14,
          ['#ef6756', '#ff8b81', '#f19b42'][photo % 3],
        )
    } else {
      g.fillStyle = '#a67442'
      g.fillRect(3, 3, 574, bottom - 6)
      tools.sprite(g, tools.star, 290, bottom / 2, 162, 0.14, 0.55 * alpha)
    }
    if (H > 0.002) {
      g.save()
      g.beginPath()
      g.rect(2, 2, 576, bottom - 4)
      g.clip()
      g.globalAlpha = clamp(H * alpha * (0.81 - 0.63 * exposure - 0.045 * lit))
      g.fillStyle = '#141f31'
      g.fillRect(0, 0, 580, bottom)
      g.globalCompositeOperation = 'screen'
      for (const l of c.shades) {
        const u = 290 + clamp(l.u * 13, -375, 375),
          v = bottom / 2 + clamp(l.v * 13, -375, 375)
        const radius = 825
        tools.sprite(g, tools.amber, u, v, radius, 0, H * rim * clamp(l.power * 1.4))
      }
      // Soft amber rim, guided by the direction of nearby sources.
      const grad = g.createLinearGradient(0, 0, 580, 0)
      const left = c.shades.reduce((s, v) => s + (v.u < 0 ? v.power : 0), 0)
      const right = c.shades.reduce((s, v) => s + (v.u > 0 ? v.power : 0), 0)
      grad.addColorStop(0, 'rgba(255,190,82,' + clamp(0.1 + left * 0.52) + ')')
      grad.addColorStop(0.25, 'rgba(255,188,82,0)')
      grad.addColorStop(0.75, 'rgba(255,188,82,0)')
      grad.addColorStop(1, 'rgba(255,190,82,' + clamp(0.1 + right * 0.52) + ')')
      g.globalAlpha = H * rim
      g.fillStyle = grad
      g.fillRect(0, 0, 580, bottom)
      g.restore()
      g.save()
      g.globalAlpha = c.tether * rim
      g.fillStyle = '#935732'
      g.fillRect(262, -21, 56, 85)
      g.fillStyle = '#e8b566'
      g.fillRect(269, -22, 42, 77)
      spot(g, 290, 28, 10, '#fff2b8')
      g.restore()
    }
  }
  g.restore()
  const h = c.glint
  if (h.power > 0.01) {
    g.save()
    g.globalCompositeOperation = 'screen'
    tools.sprite(g, tools.amber, h.x, h.y, 30, 0, h.power * 0.8 * rim)
    tools.sprite(g, tools.spark, h.x, h.y, 6 + 8 * h.power, 0.06, rim * h.power ** 3)
    tools.sprite(g, tools.amber, c.clip.x, c.clip.y, 18, 0, c.tether * c.pinLight * 0.55 * rim)
    g.restore()
  }
}
