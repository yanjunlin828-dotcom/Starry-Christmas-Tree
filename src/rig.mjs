import { Vector3 as V, Quaternion, Matrix4 } from 'three'
const { PI, sin, cos, abs, exp } = Math
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b))
export const delta = (a, b) => Math.atan2(sin(a - b), cos(a - b))
export const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const maxPhotos = 36
// Irregular heights leave room for the four plush charms between branches.
// Each half-turn has a high, middle and low print, with extra low side clips.
const slots = [
  [-4, 92, 280],
  [-50, 183, 468],
  [39, 145, 401],
  [88, 227, 584],
  [173, 104, 297],
  [130, 184, 466],
  [-140, 135, 382],
  [-95, 229, 594],
]
export const capacity = slots.length

export function suspension(i) {
  const [degrees, radius, y] = slots[i]
  return {
    index: i,
    angle: (degrees * PI) / 180,
    radius,
    y,
    size: 32 + (i % 3),
    cord: 18 + ((i * 5) % 7),
    phase: i * 2.4,
    bend: 0,
    tilt: 0,
    v: 0,
    twist: 0,
    torsion: 0,
    shine: 0,
  }
}
// Integrate a gravity pendulum and a torsional spring in a moving local
// reference frame. Limit impulses from rapid finger drags.
export function suspended(r, b) {
  const { u, yaw, dt, velocity, accel } = b
  const a = r.angle + yaw,
    phi = r.phase,
    side = sin(a),
    front = cos(a)
  const wind = 1.92 * sin(9 * u + phi) + 0.78 * cos(14 * u + phi)
  const tug = b.tug === r.index
  const steps = Math.max(1, Math.ceil(dt * 120))
  for (let j = 0; j < steps; j++) {
    const h = dt / steps
    const inertial = clamp(-accel * r.radius * 0.011, -17, 17)
    r.v += (wind + inertial - (1450 / (r.cord + r.size * 0.5)) * sin(r.bend) - 3.3 * r.v) * h
    r.bend = clamp(r.bend + h * r.v, -0.64, 0.64)
    const target = tug
      ? clamp(-delta(a, 0), -0.5, 0.5)
      : 0.115 * sin(7 * u + phi) - 0.085 * velocity
    r.torsion += (23 * (target - r.twist) - 6 * r.torsion) * h
    r.twist = clamp(r.twist + r.torsion * h, -0.65, 0.65)
  }
  const off = sin(3 * u + phi) * 2.7,
    radial = new V(side, 0, front)
  const hook = radial.clone().multiplyScalar((r.radius + off) * b.xs)
  hook.y = (702 - r.y) * b.ys - 252 + 3 * cos(6 * u + phi)
  const y = new V(-front * sin(r.bend), cos(r.bend), side * sin(r.bend))
  const x = y
    .clone()
    .cross(new V(sin(a + r.twist), 0, cos(a + r.twist)))
    .normalize()
  const z = x.clone().cross(y).normalize()
  const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
  const p = hook.clone().addScaledVector(y, -r.cord - r.size / 2)
  // Require both a front-facing print and a location near the front of the tree.
  const facing = z.dot(new V(-p.x, -p.y, 1490 - p.z).normalize())
  const light = soft(0.56, 0.96, facing) * soft(0.56, 0.97, front)
  r.shine += (light - r.shine) * (1 - exp(-dt * 11))
  const branch = hook.clone().addScaledVector(radial, -26)
  branch.y -= 8
  return { p, hook, branch, orientation, front, light: r.shine }
}
