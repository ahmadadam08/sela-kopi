import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { orderApi } from '../orders.mjs'

test('Akses staf, arsip, harga historis dan perpindahan tahap pesanan', async (t) => {
  const db = new DatabaseSync(':memory:')
  db.exec(
    "CREATE TABLE orders(id TEXT PRIMARY KEY,created_at TEXT DEFAULT CURRENT_TIMESTAMP,total INTEGER NOT NULL,items TEXT NOT NULL);INSERT INTO orders(id,total,items) VALUES('old',50000,'[]')",
  )
  const checkout = orderApi(db)
  const server = createServer((req, res) => checkout.staff(req, res, () => checkout(req, res)))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
    db.close()
  })
  async function call(path, cookie = '', data) {
    return fetch('http://127.0.0.1:' + server.address().port + '/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  }
  async function login(username, password) {
    const res = await call('login', '', { username, password })
    assert.equal(res.status, 200)
    return res.headers.get('set-cookie').split(';')[0]
  }
  assert.equal((await call('staff')).status, 401)
  const employee = await login('pegawai', 'kopi1234')
  const admin = await login('admin', 'admin123')
  const staff = async (c) => (await call('staff', c)).json()
  const initial = await staff(employee)
  assert.equal(initial.orders[0].status, 4)
  assert.equal(initial.orders[0].total, undefined)
  assert.equal(initial.team, undefined)
  assert.equal((await call('product', employee, {})).status, 403)
  assert.equal((await call('team', employee, {})).status, 403)
  const body = {
    id: crypto.randomUUID(),
    items: [{ index: 2, bean: 0, quantity: 2, sugar: 1, ice: 1, extra: 0 }],
    total: 46000,
  }
  const receipt = await (await call('orders', '', body)).json()
  assert.equal(receipt.number, 2)
  assert.equal((await staff(employee)).orders[0].status, 0)
  for (const status of [0, 1, 2]) {
    assert.equal((await call('status', employee, { number: 2, status })).status, 200)
    assert.equal((await call('status', employee, { number: 2, status })).status, 409)
  }
  const product = (await staff(admin)).products[2]
  assert.equal((await call('product', admin, { ...product, price: 30000 })).status, 200)
  assert.equal((await call('orders', '', body)).status, 200)
  assert.equal((await call('orders', '', { ...body, id: crypto.randomUUID() })).status, 409)
  assert.equal((await staff(admin)).orders[0].total, 46000)
  assert.equal((await call('product', admin, { ...product, active: 0 })).status, 200)
  assert.equal((await call('orders', '', { ...body, id: crypto.randomUUID() })).status, 409)
  await call('team', admin, { username: 'pegawai', active: 0, role: 'pegawai', edit: true })
  assert.equal((await call('staff', employee)).status, 401)
  await call('logout', admin, {})
  assert.equal((await call('staff', admin)).status, 401)
})
