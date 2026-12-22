import assert from 'node:assert/strict'
import { play } from '../src/play.mjs'
import { postcards } from '../src/postcards.mjs'
import { capacity } from '../src/rotation.mjs'

const memories = postcards.map((_, i) => ({ src: 'example-' + i, example: true }))
const game = play(memories),
  { b } = game
game.layout(390, 844)
let time = 0
function advance(frames) {
  for (let i = 0; i < frames; i++) game.tick(0.05, (time += 50))
}
const mounted = () => b.items.flatMap((item, i) => (item.mounted ? [i] : []))
const angle = (i) => b.items[i].rig.angle
const initial = mounted()
function check() {
  const list = mounted()
  assert.equal(list.length, Math.min(capacity, b.items.length))
  assert.equal(new Set(list.map(angle)).size, list.length)
  b.items.forEach((p, i) => assert.equal(p.rig.index, i))
}
check()
advance(1800)
assert.deepEqual(mounted(), initial)
let prev = 0
for (const next of [8, 9, 10, 11, 0, 8]) {
  const before = mounted(),
    branch = b.items[prev].rig
  game.show(prev)
  advance(50)
  assert.equal(b.selected, prev)
  assert.equal(b.focus, 1)
  assert.deepEqual(mounted(), before)
  game.close()
  advance(15)
  assert.equal(b.focus, 0)
  assert.deepEqual(mounted(), before)
  b.yaw = -angle(prev) + Math.PI / 2
  game.tick(0.01, (time += 10))
  assert.deepEqual(mounted(), before)
  b.yaw = -angle(prev) + 2.02
  game.tick(0.01, (time += 10))
  assert.equal(b.items[next].rig, branch)
  assert.equal(b.items[prev].mounted, false)
  assert.equal(before.includes(next), false)
  assert.ok(Math.cos(branch.angle + b.yaw) < -0.34)
  assert.deepEqual(
    b.items.map((p) => p.src),
    memories.map((p) => p.src),
  )
  check()
  prev = next
}
game.replace(memories, 0)
game.show(0)
advance(50)
game.close()
advance(140)
assert.deepEqual(initial, mounted())
advance(150)
assert.equal(b.items[0].mounted, false)
assert.equal(b.items[8].mounted, true)
check()
game.replace(memories)
game.toggle()
advance(24)
game.next(1)
advance(12)
assert.equal(b.page, 1)
game.show(11)
advance(12)
assert.equal(b.selected, 11)
game.next(1)
advance(15)
assert.equal(b.selected, 0)
game.close()
advance(20)
assert.equal(b.isAlbum, true)
assert.deepEqual(initial, mounted())
game.toggle()
advance(20)
b.yaw = -angle(0) - Math.PI
advance(1)
assert.equal(b.items[0].mounted, false)
check()
game.show(11, true)
advance(55)
assert.equal(b.selected, 11)
assert.ok(b.items[11].mounted)
for (let i = 0; i < 36; i++) {
  game.next(1)
  advance(12)
  assert.equal(b.selected, i % 12)
  assert.ok(b.items[b.selected].mounted)
  check()
}
b.reduced = true
game.replace(memories, 2)
game.show(2)
advance(1)
game.close()
advance(300)
assert.ok(b.items[2].mounted)
game.press(800, 420, time)
game.move(340, 420, time + 200)
advance(1)
game.release(340, 420, time + 210)
assert.ok(!b.items[2].mounted)
for (const n of [1, 4, 8, 9, 12, 13, 36, 48]) {
  const set = Array.from({ length: n }, (_, i) => ({ src: String(i) }))
  game.replace(set, n - 1, true)
  assert.equal(b.page, Math.floor((n - 1) / 6))
  assert.ok(b.items[n - 1].mounted)
  check()
}
console.log(
  'Passed: 8 unique clips, no swaps before viewing, FIFO loop, full return before swap, hidden back only, idle & reverse turn, album, swipes, lucky draw, reduced motion and local additions',
)
