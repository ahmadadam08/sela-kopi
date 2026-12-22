import { test } from 'node:test'
import assert from 'node:assert/strict'
import { synthesize, rate } from '../src/sound.ts'

test('Efek suara tetap dalam batas volume dan mereda di akhir', () => {
  let seed = 42
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const [kind, length] of [
    ['espresso', 1.86],
    ['water', 2],
    ['milk', 3.81],
    ['ice', 0.15],
    ['sugar', 0.52],
    ['sugar', 0.95],
    ['chime', 0.15],
  ]) {
    const buffer = synthesize(kind, length, random)
    assert.equal(buffer.length, Math.ceil(rate * (length + 0.36)))
    assert.ok(
      buffer.every((x) => Number.isFinite(x) && Math.abs(x) < 0.95),
      kind,
    )
    assert.ok(
      buffer.some((x) => Math.abs(x) > 0.02),
      kind,
    )
    assert.ok(Math.abs(buffer.at(-1)) < 0.001, kind)
  }
})

test('Percikan es lembut tanpa dengung panjang', () => {
  const ice = synthesize('ice', 0.15, () => 0.42)
  const power = ice.reduce((sum, x) => sum + x * x, 0) / ice.length
  assert.ok(Math.sqrt(power) < 0.03)
  assert.ok(ice.slice(rate * 0.22).every((x) => Math.abs(x) < 0.001))
})
