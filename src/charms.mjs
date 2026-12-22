import { cellSize, frameAt } from './views.mjs'
import { suspended, soft, delta } from './rig.mjs'
const { sin, cos, exp, abs, hypot, atan2, min } = Math

// Independent hangers between the four photo rings, never album entries.
// Around the tree: stocking, calico, Miffy, cape. Leave unequal arcs
// between neighbours and place consecutive toys on different branches.
const deg = Math.PI / 180
export function makeCharms() {
  return [
    {
      angle: 69 * deg,
      radius: 133,
      y: 344,
      size: 47,
      cord: 17,
      phase: 0.38,
      bias: -0.32,
      width: 59,
      attach: 0.3,
    },
    {
      angle: 165 * deg,
      radius: 214,
      y: 531,
      size: 48,
      cord: 15,
      phase: 4.28,
      bias: -0.39,
      width: 56,
      attach: 0.36,
    },
    {
      angle: -113 * deg,
      radius: 143,
      y: 439,
      size: 46,
      cord: 16,
      phase: 2.43,
      bias: 0.16,
      width: 58,
      attach: 0.39,
    },
    {
      angle: -12 * deg,
      radius: 206,
      y: 541,
      size: 49,
      cord: 15,
      phase: 5.56,
      bias: 0.22,
      width: 59,
      attach: 0.375,
    },
  ].map((spec, id) => ({
    ...spec,
    id,
    index: 100 + id,
    bend: 0,
    tilt: 0,
    v: 0,
    twist: 0,
    torsion: 0,
    shine: 0,
    lift: 0,
    since: 100,
  }))
}

export function nudge(b, id) {
  const r = b.hangers[id]
  r.since = 0
  r.v = (id ? 1 : -1) * 2.14
  r.torsion = (id ? -1 : 1) * 1.65
  b.joy = 1
}
export function placeCharms(b, project) {
  const toys = []
  for (const r of b.hangers) {
    r.since += b.dt
    if (b.isAlbum || b.selectedMode || b.target >= 0 || abs(b.velocity) > 0.65) r.since = 100
    const frame = suspended(r, b)
    const a = delta(b.yaw + r.angle, 0)
    const visible =
      soft(-0.06, 0.43, frame.front) * (1 - soft(0.02, 0.56, b.open)) * (1 - soft(0, 0.55, b.focus))
    const target = 1 - soft(1.16, 2.05, r.since)
    r.lift += (target - r.lift) * (1 - exp(-b.dt * 8.5))
    if (visible < 0.004) continue
    const pin = project(frame.hook),
      p = project(frame.p),
      twig = project(frame.branch)
    const pop = r.lift,
      k = 1 + 1.03 * pop
    const tilt = atan2(pin.x - p.x, p.y - pin.y)
    const side = sin(a)
    const roll = tilt + 0.043 * sin(b.u * 4 + r.phase) + r.twist * 0.09
    const spin = 0.78 * a + cos(a) * r.bias + r.twist
    const yaw = spin * (1 - 0.83 * pop) + sin(r.since * 4.9) * pop * 0.32
    const w = r.width * p.s * k * (1 - 0.48 * b.open)
    const x = p.x + sin(-roll) * 9 * pop + side * pop * 9
    const y = p.y + pop * 7 - 10 * b.open
    const shade = soft(0.02, 0.87, frame.front)
    const attach = w * r.attach
    const clip = { x: x + sin(roll) * attach, y: y - cos(roll) * attach }
    toys.push({
      id: r.id,
      x,
      y,
      w,
      roll,
      yaw,
      hook: frame.hook,
      origin: pin,
      clip,
      twig,
      tether: 1,
      op: visible,
      shade,
      pop,
      world: frame.p,
      z: frame.p.z + 10 + pop * 155,
    })
  }
  return toys.sort((x, y) => x.z - y.z)
}

// Linear interpolation between neighbouring 3D renders, in premultiplied
// colour. The atlas grid determines the angular sampling.
export function plushRenderer(createCanvas, atlases, tools) {
  const w = cellSize,
    temp = createCanvas(w, w),
    q = temp.getContext('2d')
  const { sprite, spark } = tools
  function projectFur(toy, lights) {
    const { id, world, yaw, shade, pop } = toy
    const cols = atlases[id].width / w,
      frame = frameAt(yaw, cols),
      j = Math.floor(frame),
      m = frame - j
    const drawCell = (i, opacity) => {
      if (opacity < 0.0001) return
      q.globalAlpha = opacity
      q.drawImage(atlases[id], (i % cols) * w, Math.floor(i / cols) * w, w, w, 0, 0, w, w)
    }
    q.clearRect(0, 0, w, w)
    q.save()
    q.globalCompositeOperation = 'lighter'
    drawCell(j, 1 - m)
    drawCell(j + 1, m)
    let L = 0,
      R = 0
    for (const a of lights) {
      let dx = a.world.x - world.x,
        dy = a.world.y - world.y,
        dz = a.world.z - world.z
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 > 125 * 125) continue
      const amt = exp(-d2 / 3400) * a.light
      if (dx < 0) L += amt
      else R += amt
    }
    q.globalCompositeOperation = 'source-atop'
    q.globalAlpha = (0.075 + 0.44 * (1 - shade)) * (1 - pop * 0.76)
    q.fillStyle = '#131932'
    q.fillRect(0, 0, w, w)
    const grad = q.createLinearGradient(18, 0, 174, 0)
    for (const [s, v] of [
      [0, L],
      [1, R],
    ]) {
      grad.addColorStop(s, 'rgba(255,192,103,' + min(0.52, 0.065 + 0.14 * v) + ')')
    }
    grad.addColorStop(0.45, 'rgba(255,216,142,0)')
    grad.addColorStop(0.57, 'rgba(255,216,142,0)')
    q.globalAlpha = 0.44 + shade * 0.56
    q.fillStyle = grad
    q.fillRect(0, 0, w, w)
    q.restore()
  }
  return function drawToy(g, toy, lights, list, b) {
    const { x, y, w, op, pop, roll } = toy
    projectFur(toy, lights)
    g.save()
    g.globalAlpha = op
    const shadow = g.createRadialGradient(x, y + 3, 0, x, y + 3, w * 0.52)
    shadow.addColorStop(0, 'rgba(22,16,22,.65)')
    shadow.addColorStop(0.65, 'rgba(22,18,23,.32)')
    shadow.addColorStop(1, 'rgba(18,15,29,0)')
    g.fillStyle = shadow
    g.fillRect(x - w * 0.55, y - w * 0.53, w * 1.1, w * 1.1)
    sprite(g, temp, x, y, w, roll, op)
    // Allow a few nearer flecks in front of the perimeter, keeping the eyes legible.
    if (pop < 0.3) {
      for (const a of list) {
        if (a.z <= toy.z || abs(a.x - x) > w * 0.42 || abs(a.y - y) > w * 0.46) continue
        const d = hypot((a.x - x) * 1.12, a.y - y) / w
        const s = soft(0.22, 0.4, d) * (1 - soft(0.4, 0.52, d)) * soft(0, 18, a.z - toy.z)
        if (s > 0.003)
          sprite(g, a.img, a.x, a.y, a.w, a.angle, a.op * op * s * 0.62 * (1 - pop / 0.3))
      }
    }
    if (pop > 0.02) {
      for (let i = 0; i < 3; i++) {
        const angle = b.u * 2 + i * 2.094,
          r = w * 0.44
        const f = 0.6 + 0.4 * cos(b.u * 13 + i)
        sprite(g, spark, x + r * cos(angle), y + r * sin(angle), 7 + f * 8, angle, op * pop * f)
      }
    }
    g.restore()
  }
}
