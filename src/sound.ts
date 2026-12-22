export type Cue = 'espresso' | 'water' | 'milk' | 'sugar' | 'ice' | 'chime'
export const rate = 32000

// A short damped resonance. Rising pitch gives falling droplets a hollow pop.
export function synthesize(kind: Cue, duration: number, random = Math.random) {
  const samples = new Float32Array(Math.ceil((duration + 0.36) * rate))
  const tau = 2 * Math.PI
  const between = (lo: number, hi: number) => lo + (hi - lo) * random()
  function ring(at: number, hz: number, amplitude: number, decay: number, rise = 0) {
    const first = Math.floor(at * rate)
    const length = Math.min(samples.length - first, Math.ceil(7 * decay * rate))
    const damp = Math.exp(-1 / (decay * rate))
    let phase = 0
    for (let j = 0; j < length; j++) {
      phase += ((tau * hz) / rate) * (1 + (rise * j) / length)
      samples[first + j] += amplitude * Math.sin(phase) * Math.min(1, j / 12)
      amplitude *= damp
    }
  }
  // Subtract two low-pass bands to shape the texture of a stream or splash.
  function texture(
    at: number,
    length: number,
    low: number,
    high: number,
    gain: number,
    attack: number,
    release: number,
  ) {
    const first = Math.floor(at * rate)
    const a = 1 - Math.exp((-tau * low) / rate),
      b = 1 - Math.exp((-tau * high) / rate)
    let dark = 0,
      bright = 0,
      flutter = 0
    for (let j = 0; j < length * rate && first + j < samples.length; j++) {
      const t = j / rate
      const noise = 2 * random() - 1
      dark += a * (noise - dark)
      bright += b * (noise - bright)
      flutter += 0.003 * (noise - flutter)
      const envelope = Math.min(1, t / attack, (length - t) / release)
      samples[first + j] += (bright - dark) * gain * envelope * (1 + flutter * 7)
    }
  }
  if (kind === 'chime') {
    ring(0, 820, 0.052, 0.033)
  } else if (kind === 'ice') {
    // A soft splash and a pocket of air rising beneath the cube.
    const force = between(0.76, 1)
    texture(0, 0.16, 100, 1300, 0.092 * force, 0.012, 0.14)
    texture(0.012, 0.083, 900, 3200, 0.024 * force, 0.009, 0.07)
    ring(0.008, between(205, 320), 0.115 * force, 0.019, 1.65)
    for (let i = 0; i < 18; i++) {
      const at = between(0.015, 0.155)
      const gain = between(0.016, 0.058) * force * (1 - at / 0.21)
      ring(at, between(360, 1370), gain, between(0.006, 0.014), between(0.7, 1.8))
    }
  } else if (kind === 'sugar') {
    // Dry grains scrape the spoon, followed by softer impacts on the drink.
    texture(0, duration, 2600, 10500, 0.07, 0.07, 0.16)
    texture(0.38, duration, 650, 3700, 0.047, 0.09, 0.17)
    ring(0.014, 3270, 0.042, 0.051)
    ring(0.006, 1980, 0.039, 0.057)
    for (let i = 0; i < duration * 40; i++)
      texture(random() * duration, 0.018, 900, 7100, between(0.04, 0.15), 0.002, 0.016)
    for (let i = 0; i < duration * 540; i++) {
      const at = random() * duration
      const amp = between(0.02, 0.104) * Math.min(1, at * 18, (duration - at) * 9)
      ring(at, between(2700, 9600), amp, between(0.00032, 0.0013))
      ring(at + 0.38, between(900, 3400), amp * 0.29, 0.0012)
    }
  } else {
    const coffee = kind === 'espresso',
      milk = kind === 'milk'
    texture(0, duration, 130, milk ? 1150 : 1850, milk ? 0.16 : 0.19, 0.12, 0.18)
    texture(0.025, duration, 1250, milk ? 3300 : 6200, milk ? 0.038 : 0.061, 0.1, 0.2)
    // Overlapping bubbles vary in size as the cup fills.
    for (let at = 0.02; at < duration; at += between(0.002, 0.012)) {
      const progress = at / duration
      const hz = (coffee ? 490 : milk ? 310 : 390) * (1 + 0.56 * progress) * Math.pow(4.6, random())
      const amp = between(0.012, 0.065) * Math.min(1, at * 12, (duration - at) * 8)
      ring(at, hz, amp * (milk ? 0.56 : 1), between(0.002, 0.01), between(0.18, 0.78))
      if (random() < 0.19) ring(at, hz * 0.42, amp, 0.016, 0.65)
    }
    if (coffee) {
      texture(duration - 0.02, 0.102, 420, 4600, 0.066, 0.008, 0.078)
      ring(duration + 0.01, 830, 0.055, 0.008, 0.7)
      ring(duration + 0.112, 1150, 0.037, 0.006, 0.7)
    }
  }
  for (let i = 0; i < samples.length; i++)
    samples[i] = Math.tanh(samples[i] * 1.22) * Math.min(1, (samples.length - i) / 160)
  return samples
}

export function createSound(ctx: AudioContext) {
  const active = new Set<AudioBufferSourceNode>()
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  return {
    play(kind: Cue, duration = 0.15) {
      if (ctx.state !== 'running') return
      const samples = synthesize(kind, duration)
      const buffer = ctx.createBuffer(1, samples.length, rate)
      buffer.copyToChannel(samples, 0)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(bus)
      source.onended = () => {
        active.delete(source)
        source.disconnect()
      }
      active.add(source)
      source.start()
    },
    stop() {
      const now = ctx.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setValueAtTime(bus.gain.value, now)
      bus.gain.linearRampToValueAtTime(0, now + 0.015)
      for (const source of active) source.stop(now + 0.016)
      active.clear()
      bus.gain.setValueAtTime(1, now + 0.017)
    },
  }
}
