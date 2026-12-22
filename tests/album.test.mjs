import test from 'node:test'
import assert from 'node:assert/strict'
import { albumFrame } from '../src/album.mjs'
import { postcards } from '../src/postcards.mjs'
import { play } from '../src/play.mjs'

test('Local imports replace examples, deleting the last photo restores them', () => {
  const examples = postcards.map((_, i) => ({ example: true, src: 'card-' + i }))
  const { b, replace } = play(examples)
  const photos = Array.from({ length: 10 }, (_, i) => ({ src: String(i) }))
  function set(list, at) {
    const { items, show } = albumFrame(list, examples, at)
    replace(items, show, true)
    assert.equal(b.items.filter((item) => item.mounted).length, Math.min(8, items.length))
  }
  set(photos, 9)
  assert.ok(!b.items.some((item) => item.example))
  assert.equal(b.page, 1)
  assert.ok(b.items[9].mounted)
  set(photos.slice(0, 1), 6)
  assert.equal(b.page, 0)
  assert.equal(b.items.length, 1)
  set([], -1)
  assert.equal(b.items.length, 12)
  assert.ok(b.items.every((item) => item.example))
  set(photos, 9)
  assert.deepEqual(
    b.items.map((item) => item.src),
    photos.map((item) => item.src),
  )
})
