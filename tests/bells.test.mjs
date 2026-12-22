import assert from 'node:assert/strict'
import { createBells } from '../src/bells.mjs'

const notes = [],
  envelope = []
let created = 0
const context = {
  state: 'running',
  currentTime: 0,
  destination: {},
  createGain() {
    return {
      connect() {},
      gain: {
        setValueAtTime(v, t) {
          envelope.push([v, t])
        },
        exponentialRampToValueAtTime(v, t) {
          envelope.push([v, t])
        },
        setTargetAtTime() {},
      },
    }
  },
  createOscillator() {
    return {
      frequency: {},
      connect() {},
      stop(t) {
        assert.equal(t, context.currentTime + 0.81)
      },
      start(t) {
        assert.equal(t, context.currentTime)
        assert.equal(this.type, 'sine')
        notes.push(this.frequency.value)
      },
    }
  },
}
const bells = createBells(
  () => {
    created++
    return context
  },
  () => assert.fail('Audio unavailable'),
)
assert.equal(created, 0)
const expected = '33333335123 44444333322325 33333335123 4444433355421'.replaceAll(' ', '')
for (let i = 0; i < expected.length * 2; i++) {
  const start = notes.length
  if (i === 12) {
    bells.toggle()
    bells.ring()
    assert.equal(notes.length, start)
    bells.toggle()
  } else bells.ring()
  assert.equal(notes.length, start + 1)
  assert.equal(notes.at(-1), [0, 523, 587, 659, 698, 784][expected[i % expected.length]])
  assert.deepEqual(envelope.splice(0), [
    [0.0001, context.currentTime],
    [0.061, context.currentTime + 0.012],
    [0.0001, context.currentTime + 0.79],
  ])
  context.currentTime += i % 8 === 0 ? 20 : 0.07
}
assert.equal(created, 1)
console.log(
  'Two 49-note choruses, one sine per gesture, unchanged envelope, long pauses, fast taps and mute/resume passed',
)
