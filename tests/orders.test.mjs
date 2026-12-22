import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { orderApi } from '../orders.mjs'
import { add, order, tray } from '../src/cart.ts'
const americano = { index: 2, bean: 0, sugar: 2, ice: 0, extra: 0, quantity: 1 }
const latte = { index: 7, bean: 1, sugar: 1, ice: 1, extra: 1, quantity: 1 }
test('Racikan sama digabung, gula berbeda tetap terpisah', () => {
  const items = add(add([americano], americano), { ...americano, sugar: 0 })
  assert.equal(items.length, 2)
  assert.equal(items[0].quantity, 2)
  assert.equal(order(items).count, 3)
})
test('API menyimpan satu pesanan, memvalidasi harga dan tidak menggandakan percobaan ulang', async (t) => {
  const db = new DatabaseSync(':memory:')
  const server = createServer(orderApi(db))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
    db.close()
  })
  const post = (items, total) =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, items, total }),
    })
  const id = crypto.randomUUID()
  const items = [{ ...americano, quantity: 2 }, latte]
  for (const invalid of [
    [],
    [{ ...americano, quantity: 0 }],
    [{ ...latte, ice: 5 }],
    [{ ...latte, extra: -1 }],
    [{ ...latte, quantity: 1.5 }],
  ]) {
    assert.equal((await post(invalid, 0)).status, 400)
  }
  assert.equal((await post(items, 1)).status, 409)
  const result = await post(items, 82000)
  assert.equal(result.status, 201)
  assert.equal((await result.json()).count, 3)
  assert.equal((await post(items, 82000)).status, 200)
  assert.equal((await post([americano], 23000)).status, 409)
  const stored = db.prepare('SELECT * FROM orders').all()
  assert.equal(stored.length, 1)
  assert.equal(stored[0].total, 82000)
  assert.equal(JSON.parse(stored[0].items)[1].summary[1][1], 'Less Sugar')
})

test('Animasi menampilkan semua gelas sesuai jumlah dan racikan di setiap halaman', () => {
  const paid = order([
    { ...americano, quantity: 3 },
    { ...latte, quantity: 2 },
    { ...americano, sugar: 0, quantity: 2 },
  ])
  for (const limit of [4, 6]) {
    const shown = []
    for (let i = 0; i < paid.count; i += limit) shown.push(...tray(paid, i, limit))
    assert.deepEqual(
      shown,
      paid.rows.flatMap((row) => Array(row.quantity).fill(row)),
    )
  }
})
