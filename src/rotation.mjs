import { capacity, suspension } from './rig.mjs'

// Positions stay on the branches. The album has its own stable order so
// changing the contents of a clip never changes pagination or deletion IDs.
export { capacity }
const front = (item, yaw) => Math.cos(item.rig.angle + yaw)
export function rotation(items, preferred = -1) {
  const count = Math.min(items.length, capacity)
  const queue = [],
    watched = new Set()
  items.forEach((item, i) => {
    const rig = suspension(i % capacity)
    rig.index = i
    item.rig = rig
    item.mounted = i < count
    if (!item.mounted) queue.push(i)
  })
  function exchange(i, j) {
    const out = items[i],
      incoming = items[j]
    const p = queue.indexOf(j)
    if (!out.mounted || p < 0) return
    queue.splice(p, 1)
    queue.push(i)
    watched.delete(i)
    // Reuse the exact same pendulum, including its momentum.
    const spare = incoming.rig
    incoming.rig = out.rig
    incoming.rig.index = j
    incoming.mounted = true
    out.rig = spare
    out.rig.index = i
    out.mounted = false
  }
  // On import, put the newest picture in a real clip before the tree appears.
  if (preferred >= count && items[preferred]) exchange(preferred % count, preferred)
  function watch(i) {
    if (queue.length && items[i]?.mounted) watched.add(i)
  }
  function update(yaw) {
    for (const i of watched) {
      if (front(items[i], yaw) < -0.34) exchange(i, queue[0])
    }
  }
  // A lucky draw or a swipe can explicitly request an off-tree photo.
  // Bring it in through a fully hidden clip before turning towards it.
  function locate(i, yaw) {
    if (!items[i].mounted) {
      let back = -1,
        depth = -0.34
      for (let j = 0; j < items.length; j++) {
        if (!items[j].mounted) continue
        const z = front(items[j], yaw)
        if (z < depth) {
          back = j
          depth = z
        }
      }
      if (back >= 0) exchange(back, i)
    }
    return items[i].rig.angle
  }
  return {
    watch,
    update,
    locate,
    get pending() {
      return watched.size > 0
    },
  }
}
