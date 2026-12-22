import { test } from 'node:test'
import assert from 'node:assert/strict'
import { presets, defaults, customize } from '../src/recipe.ts'

test('Delapan menu mempertahankan nama dan muat sampai dua extra shot', () => {
  assert.equal(new Set(presets.map((r) => r.name)).size, 8)
  presets.forEach((r, i) => {
    const base = customize(i, 0, defaults)
    const full = customize(i, 0, { ...defaults, extra: 2 })
    assert.equal(base.price, r.price)
    assert.equal(full.mix.name, r.name)
    assert.equal(full.volume, base.volume + 60)
    assert.ok(full.volume <= 270)
    assert.equal(full.price, base.price + 6000)
    assert.equal(full.mix.shot, r.shot + 2)
  })
})

test('Americano dingin dengan biji Kintamani dan add-on', () => {
  const order = customize(2, 1, { sugar: 1, ice: 1, extra: 1 })
  assert.equal(order.mix.name, 'Americano')
  assert.equal(order.price, 29000)
  assert.equal(order.mix.ice, 1)
  assert.equal(order.mix.sugar, 1)
  assert.deepEqual(
    order.summary.map((row) => row[1]),
    ['Kintamani', 'Less Sugar', 'Less Ice', '+1 shot', '3 shot'],
  )
})

test('Setiap resep merujuk ke satu mesh unik di file Blender ekspor', async () => {
  const { readFileSync } = await import('node:fs')
  const cups = JSON.parse(readFileSync('src/cups.json', 'utf8'))
  const file = readFileSync('public/cups.glb')
  const scene = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
  const meshes = presets.map(({ cup }, i) => {
    assert.ok(cups[cup])
    assert.ok(readFileSync('public/cup-' + i + '.webp').length > 1000)
    return scene.nodes.find((n) => n.name === cup).mesh
  })
  assert.equal(new Set(meshes).size, 8)
  assert.ok(scene.nodes.some((n) => n.name === 'Saucer'))
})
