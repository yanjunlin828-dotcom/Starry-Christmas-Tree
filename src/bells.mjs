// The player supplies the rhythm. All controls share one place in the chorus.
const C = 523,
  D = 587,
  E = 659,
  F = 698,
  G = 784
const refrain = [E, E, E, E, E, E, E, G, C, D, E]
const chorus = [
  ...refrain,
  F,
  F,
  F,
  F,
  F,
  E,
  E,
  E,
  E,
  D,
  D,
  E,
  D,
  G,
  ...refrain,
  F,
  F,
  F,
  F,
  F,
  E,
  E,
  E,
  G,
  G,
  F,
  D,
  C,
]

export function createBells(makeContext, unavailable) {
  let audio,
    output,
    position = 0,
    enabled = true
  function fail() {
    if (!enabled) return
    enabled = false
    unavailable()
  }
  function ring() {
    if (!enabled) return
    try {
      // Create/resume audio only inside an actual user gesture.
      if (!audio || audio.state === 'closed') {
        audio = makeContext()
        output = null
      }
      if (audio.state !== 'running') audio.resume().catch(fail)
      if (!output) {
        output = audio.createGain()
        output.connect(audio.destination)
      }
      const when = audio.currentTime
      const v = audio.createGain(),
        o = audio.createOscillator()
      o.type = 'sine'
      o.frequency.value = chorus[position]
      v.gain.setValueAtTime(0.0001, when)
      v.gain.exponentialRampToValueAtTime(0.061, when + 0.012)
      v.gain.exponentialRampToValueAtTime(0.0001, when + 0.79)
      o.connect(v)
      v.connect(output)
      o.start(when)
      o.stop(when + 0.81)
      position = (position + 1) % chorus.length
    } catch {
      fail()
    }
  }
  function toggle() {
    enabled = !enabled
    if (enabled) ring()
    else if (output) {
      // Let the current bell fade without leaking its tail after unmuting.
      output.gain.setTargetAtTime(0, audio.currentTime, 0.006)
      output = null
    }
  }
  return {
    ring,
    toggle,
    get enabled() {
      return enabled
    },
  }
}
