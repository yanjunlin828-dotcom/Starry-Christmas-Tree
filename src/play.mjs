import { makeCharms, nudge } from './charms.mjs'
import { rotation } from './rotation.mjs'
import { clamp, delta, soft } from './rig.mjs'
const { PI, abs, exp, cos, sin, min, max, hypot, random } = Math
const tau = 2 * PI
const toward = (v, t, s) => v + (t - v) * (1 - exp(-s))
export function play(items, { addPhoto = () => {}, removePhoto = () => {} } = {}) {
  const b = {
    hangers: makeCharms(),
    toys: [],
    t: 0,
    yaw: -0.18,
    velocity: 0,
    accel: 0,
    xs: 1,
    ys: 1,
    spread: 1,
    open: 0,
    focus: 0,
    starPop: 0,
    isAlbum: false,
    selectedMode: false,
    selected: -1,
    target: -1,
    tug: -1,
    look: 0,
    joy: 0,
    shift: 0,
    pageShift: 0,
    entering: -1,
    placedAt: 0,
    reduced: false,
    pointer: null,
    pulses: [],
    motes: [],
    cards: [],
    charge: 0,
    star: null,
    page: 0,
    items: [],
    sc: 1,
    scale: 1,
  }
  let lastPick = -1,
    touch = null,
    idle = 2,
    opening = 0,
    focusing = 0,
    turn = null,
    lastV = 0,
    hover = 0,
    flip = null,
    paging = null
  function layout(w, h, dpr = 1) {
    b.mobile = w / h < 0.91
    const fit = (b.scale = min(w / 754, h / 852))
    b.sc = fit * dpr
    b.left = 800 - w / (2 * fit)
    b.right = 1600 - b.left
    b.top = 405 - h / (2 * fit)
    b.bot = b.top + h / fit
  }
  function replace(photos, show = -1, stayInAlbum = false, entering = -1) {
    b.entering = entering
    b.placedAt = b.t
    if (!photos.length) throw new Error('相册为空')
    b.items = photos.map((p) => ({ ...p }))
    b.rotation = rotation(b.items, show)
    b.turning = false
    b.page = 0
    b.target = b.tug = b.selected = -1
    b.selectedMode = b.isAlbum = false
    b.open =
      b.focus =
      b.pageShift =
      b.shift =
      b.charge =
      opening =
      focusing =
      b.velocity =
      lastV =
        0
    b.toys = []
    b.hangers = makeCharms()
    b.cards = []
    paging = flip = turn = touch = b.pointer = null
    idle = 1.5
    if (show >= 0) {
      b.yaw = -b.items[show].rig.angle - 0.2
      b.joy = 1
    }
    if (stayInAlbum) {
      b.isAlbum = true
      b.open = opening = 1
      b.page = Math.max(0, Math.floor(show / 6))
      b.starPop = 1
    }
  }
  function burst(x, y, power = 0) {
    const big = power > 0.1,
      count = big ? 126 : 26
    b.pulses.push({ x, y, rad: 0, cut: 135 ** 2, force: 1 + power })
    if (b.pulses.length > 4) b.pulses.shift()
    b.joy = 1
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        d = big ? 111 + power * 82 : 36 + random() * 57
      const z = 1 + (random() - 0.5) * (big ? 0.13 : 0.7)
      const dx = (big ? sin(a) ** 3 : cos(a)) * d * z
      const dy =
        (big ? (-13 * cos(a) + 5 * cos(2 * a) + 2 * cos(3 * a) + cos(4 * a)) / 16 : sin(a)) * d * z
      const life = (big ? 1.6 : 0.72) * (0.81 + random() * 0.45)
      b.motes.push({
        x,
        y,
        ox: x,
        oy: y,
        dx,
        dy,
        age: 0,
        life,
        size: 7 + random() * 11,
        color: (big ? [8, 9, 8, 0, 9, 3, 1] : [0, 1, 2, 8, 10, 1, 5])[i % 7],
        kind: i % 7 === 0 ? 8 : i % 4 === 0 ? 6 : i % 5 === 0 ? 5 : i % 2,
        glow: i % 3 === 0,
        rot: a,
        big,
      })
    }
    if (b.motes.length > 430) b.motes.splice(0, b.motes.length - 430)
  }
  function toggle() {
    if (b.selectedMode) {
      close()
      return
    }
    b.target = b.tug = -1
    turn = flip = paging = null
    b.pageShift = 0
    b.velocity = 0
    b.pointer = null
    b.isAlbum = !b.isAlbum
    b.starPop = 1
    b.joy = 1
    b.charge = 0
    idle = 0
  }
  function close() {
    if (b.selectedMode) {
      b.rotation.watch(b.selected)
      b.selectedMode = false
      b.turning = false
      flip = null
      b.shift = 0
      idle = 0
    } else if (b.target >= 0) {
      b.target = -1
      turn = null
      idle = 0
    } else if (b.isAlbum) toggle()
  }
  function drawOne() {
    let i = Math.floor(random() * b.items.length)
    if (i === lastPick) i = (i + 1) % b.items.length
    lastPick = i
    show(i, true)
  }
  function show(i, lucky = false) {
    if (!b.items[i] || paging || b.selectedMode) return
    idle = 0
    b.velocity = 0
    b.tug = -1
    b.pointer = null
    if (b.isAlbum) {
      b.page = Math.floor(i / 6)
      inspect(i)
      return
    }
    b.target = i
    const angle = delta(-b.rotation.locate(i, b.yaw), b.yaw)
    if (b.reduced) {
      b.yaw += angle
      inspect(i)
      return
    }
    b.starPop = lucky ? 1 : 0
    turn = {
      i,
      start: b.yaw,
      angle,
      time: 0,
      lucky,
      total: lucky ? 1.04 + 0.31 * abs(angle) : 0.28 + 0.39 * abs(angle),
    }
    b.joy = 1
  }
  function inspect(i) {
    turn = null
    b.target = -1
    b.selected = i
    b.selectedMode = true
    b.shift = 0
    flip = null
    b.joy = 1
  }
  function next(dir) {
    if (b.selectedMode) {
      if (b.items.length < 2 || flip) return
      b.turning = true
      flip = { time: 0, dir, start: b.shift, done: false }
      return
    }
    if (b.isAlbum) {
      const n = Math.ceil(b.items.length / 6)
      if (n < 2 || paging || b.focus > 0) return
      paging = { time: 0, dir, start: b.pageShift, dest: (b.page + dir + n) % n, done: false }
      b.starPop = 1
    } else {
      b.target = -1
      turn = null
      b.velocity = dir * 2.7
      idle = 0
    }
  }
  function hit(x, y) {
    if (b.selectedMode) return -3
    if (b.star && hypot(x - b.star.x, y - b.star.y) < max(b.star.w * 0.5, 24 / b.scale)) return -2
    let index = -1,
      best = Infinity
    for (const c of b.cards) {
      if (c.op < 0.29 || (!b.isAlbum && c.front < 0.15)) continue
      if (b.isAlbum) {
        const dx = x - c.x,
          dy = y - c.y,
          cs = cos(c.angle),
          sn = sin(c.angle)
        const pad = 2 / b.scale
        if (
          abs(dx * cs + dy * sn) <= c.w * 0.5 + pad &&
          abs(dy * cs - dx * sn) <= c.w * 0.564 + pad
        )
          return c.photo
        continue
      }
      const d = hypot(c.x - x, (c.y - y) * 0.93)
      if (d < best && d < max(23 / b.scale, c.w * 0.69)) {
        index = c.photo
        best = d
      }
    }
    if (!b.isAlbum && b.open === 0)
      for (const toy of b.toys) {
        if (toy.op < 0.42) continue
        const d = hypot(x - toy.x, (y - toy.y) * 0.87)
        if (d < max(toy.w * 0.34, 18 / b.scale) && d < best) {
          index = -5 - toy.id
          best = d
        }
      }
    if (
      index === -1 &&
      !b.isAlbum &&
      b.open === 0 &&
      abs(x - 800) < max(38, 24 / b.scale) &&
      abs(y - 739) < max(36, 24 / b.scale)
    )
      return -4
    return index
  }
  function overPrint(x, y) {
    const c = b.cards.find((card) => card.chosen)
    return c && c.focus > 0.95 && abs(x - c.x) < c.w * 0.5 && abs(y - c.y) < (c.paperH || c.w) * 0.5
  }
  function hoverAt(x, y) {
    const i = hit(x, y)
    if (b.isAlbum && !b.selectedMode && !paging) b.tug = i >= 0 ? i : -1
    if (!b.selectedMode && !b.isAlbum && !turn) {
      b.tug = i >= 0 ? i : -1
      b.pointer = { x, y, strength: 0.34 }
      b.look = clamp((x - 800) / 96, -4, 4)
      hover = 1.35
    }
    return i
  }
  function leave() {
    if (!touch) {
      hover = 0
      b.tug = -1
      b.pointer = null
      b.look = 0
    }
  }
  function press(x, y, now) {
    if (flip || paging || (!b.selectedMode && b.focus > 0.05)) return
    const i = hoverAt(x, y)
    b.target = -1
    turn = null
    b.velocity = 0
    idle = 0
    touch = { x, y, last: x, time: now, latest: now, i, drag: false, v: 0 }
    if (b.pointer) b.pointer.strength = 0.85
  }
  function move(x, y, now) {
    if (!touch) return hoverAt(x, y)
    const a = touch,
      dx = x - a.x
    if (hypot(dx, y - a.y) * b.scale > 7 && b.charge < 0.12) a.drag = true
    if (!b.isAlbum && !b.selectedMode) b.pointer = { x, y, strength: 0.91 }
    if (!a.drag) return a.i
    b.charge = 0
    b.tug = -1
    if (b.selectedMode) {
      if (!flip) b.shift = clamp(dx, -310, 310)
    } else if (b.isAlbum) {
      if (!paging && b.items.length > 6) b.pageShift = clamp(dx * 0.8, -310, 310)
    } else {
      const angle = (x - a.last) * 0.0053
      b.yaw += angle
      const rate = angle / max(0.009, (now - a.latest) / 1000)
      if (x !== a.last) b.velocity = a.v = clamp(0.46 * a.v + 0.54 * rate, -5, 5)
    }
    if (x !== a.last) {
      a.latest = now
      a.last = x
    }
    return -1
  }
  function release(x, y, now, cancel = false) {
    if (!touch) return
    const a = touch,
      power = b.charge
    touch = null
    b.charge = 0
    leave()
    idle = 0
    b.velocity = 0
    if (cancel) {
      b.shift = b.pageShift = 0
      return
    }
    if (a.drag) {
      if (b.selectedMode || b.isAlbum) {
        if (abs(x - a.x) > abs(y - a.y) && abs(x - a.x) * b.scale > 36) next(x > a.x ? -1 : 1)
      } else if (now - a.latest < 120) b.velocity = a.v
      return
    }
    if (b.selectedMode) {
      if (!b.items[b.selected]?.example && now - a.time > 900 && overPrint(a.x, a.y) && !flip)
        removePhoto(b.selected)
      else close()
      return
    }
    if (a.i <= -5) {
      nudge(b, -5 - a.i)
      return
    }
    if (a.i === -4) {
      if (hit(x, y) === -4) addPhoto()
      return
    }
    if (a.i === -2) {
      if (!b.isAlbum && now - a.time >= 700) drawOne()
      else toggle()
      return
    }
    if (a.i >= 0) {
      show(a.i)
      return
    }
    if (b.isAlbum) {
      close()
      return
    }
    burst(x, y, max(power, soft(0.22, 0.96, (now - a.time) / 1000)))
  }
  function tick(dt, now) {
    dt = b.dt = clamp(dt, 0, 0.065)
    b.t += dt
    b.u = (b.t * tau) / 15
    b.ys = 1 + 0.011 * sin(4 * b.u)
    b.fan = 0.23 * sin(0.7 * b.t)
    b.starPop = max(0, b.starPop - dt * 2.1)
    b.joy = max(0, b.joy - dt * 0.89)
    if (touch) {
      if (!touch.drag && touch.i === -1 && !b.isAlbum && !b.selectedMode) {
        b.charge = soft(0.15, 0.96, (now - touch.time) / 1000)
        if (b.pointer) b.pointer.strength = 1 - 2.3 * b.charge
      }
      if (touch.drag && now - touch.latest > 65) b.velocity *= exp(-dt * 11)
    } else if (hover > 0 && (hover -= dt) <= 0) leave()
    b.wish = 0
    if (turn) {
      const a = turn
      a.time += dt
      if (a.lucky) b.wish = clamp(a.time / a.total)
      const yaw = a.start + a.angle * soft(0, a.lucky ? a.total * 0.74 : a.total, a.time)
      b.velocity = (yaw - b.yaw) / max(0.001, dt)
      b.yaw = yaw
      if (a.time > a.total + 0.13) inspect(a.i)
    } else if (!touch && !b.selectedMode && !b.isAlbum) {
      idle += dt
      let speed = 0
      if (!b.reduced && idle > (b.rotation.pending ? 1.1 : 2) && b.tug < 0) {
        speed = b.rotation.pending
          ? 0.195
          : b.items.length > 4
            ? 0.098
            : clamp(delta(0.42 * sin(0.37 * b.t) - 0.062, b.yaw) * 1.12, -1.27, 1.27)
      }
      b.velocity = toward(b.velocity, speed, dt * 2.85)
      b.yaw += b.velocity * dt
    }
    b.accel = clamp((b.velocity - lastV) / max(dt, 0.001), -20, 20)
    lastV = b.velocity
    opening = b.reduced ? Number(b.isAlbum) : clamp(opening + ((b.isAlbum ? 1 : -1) * dt) / 0.8)
    focusing = b.reduced
      ? Number(b.selectedMode)
      : clamp(focusing + ((b.selectedMode ? 1 : -1) * dt) / 0.42)
    b.open = soft(0, 1, opening)
    b.focus = soft(0, 1, focusing)
    if (!b.selectedMode && !b.focus) b.selected = -1
    if (!b.focus && !b.selectedMode && !b.open && !b.isAlbum && !turn && !flip && !paging) {
      b.rotation.update(b.yaw)
    }
    if (paging) {
      const f = paging
      f.time += b.reduced ? 1 : dt / 0.48
      if (f.time >= 0.5 && !f.done) {
        f.done = true
        b.page = f.dest
      }
      const out = b.right - b.left
      b.pageShift = f.done
        ? f.dir * out * (1 - soft(0.5, 1, f.time))
        : f.start + (-f.dir * out - f.start) * soft(0, 0.5, f.time)
      if (f.time >= 1) paging = null
    } else if (!touch) b.pageShift *= exp(-dt * 15)
    if (flip) {
      const f = flip
      f.time += b.reduced ? 1 : dt / 0.38
      if (f.time >= 0.5 && !f.done) {
        b.rotation.watch(b.selected)
        f.done = true
        b.selected = (b.selected + f.dir + b.items.length) % b.items.length
        b.page = Math.floor(b.selected / 6)
        if (!b.isAlbum) b.yaw = -b.rotation.locate(b.selected, b.yaw)
      }
      const out = b.right - b.left
      b.shift = f.done
        ? f.dir * out * (1 - soft(0.5, 1, f.time))
        : f.start + (-f.dir * out - f.start) * soft(0, 0.5, f.time)
      if (f.time >= 1) flip = null
    } else if (!touch) b.shift *= exp(-dt * 13)
    b.turning = !!(paging || flip)
    for (const a of b.motes) {
      a.age += dt
      const f = 1 - exp(-a.age * (a.big ? 5.8 : 7))
      a.x = a.ox + a.dx * f + sin(a.rot * 4 + a.age * 5) * a.age * 8
      a.y = a.oy + a.dy * f + (a.big ? 94 : 154) * a.age * a.age - (a.big ? 86 : 49) * a.age
      a.rot += dt * 1.8
    }
    b.motes = b.motes.filter((a) => a.age < a.life)
    for (const p of b.pulses) {
      p.rad += dt * 595
      p.cut = (p.rad + 140) ** 2
      p.force *= exp(-dt * 1.75)
    }
    b.pulses = b.pulses.filter((p) => p.rad < 905)
  }
  replace(items)
  return {
    b,
    tick,
    layout,
    replace,
    toggle,
    close,
    next,
    drawOne,
    show,
    press,
    release,
    move,
    hit,
    leave,
    burst,
  }
}
