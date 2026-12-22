import { store } from './staff.mjs'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { order } from './src/cart.ts'

export function orderApi(db) {
  db.exec(
    'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, created_at TEXT DEFAULT CURRENT_TIMESTAMP, total INTEGER NOT NULL, items TEXT NOT NULL)',
  )
  const { api, catalog } = store(db)
  const insert = db.prepare(
    'INSERT INTO orders(id,total,items,status) VALUES(?,?,?,0) ON CONFLICT(id) DO NOTHING',
  )
  const find = db.prepare('SELECT rowid AS number,items FROM orders WHERE id=?')
  async function checkout(req, res) {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    if (req.method !== 'POST') return send(405, { error: 'Gunakan POST.' })
    if (req.headers['content-type']?.split(';')[0] !== 'application/json')
      return send(415, { error: 'Gunakan JSON.' })
    let id, receipt
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 1024 * 1024) return send(413, { error: 'Pesanan terlalu besar.' })
      }
      const data = JSON.parse(body)
      id = data.id
      if (typeof id !== 'string' || !/^[-a-f0-9]{36}$/.test(id) || !data.items?.length)
        throw new Error()
      const prior = find.get(id)
      if (prior) {
        const rows = JSON.parse(prior.items)
        if (
          rows.length !== data.items.length ||
          rows.some((row, i) =>
            ['index', 'bean', 'quantity', 'sugar', 'ice', 'extra'].some(
              (k) => row[k] !== data.items[i][k],
            ),
          )
        )
          return send(409, { error: 'Nomor pesanan sudah digunakan.' })
        return send(200, {
          id,
          number: prior.number,
          rows,
          total: rows.reduce((n, r) => n + r.subtotal, 0),
          count: rows.reduce((n, r) => n + r.quantity, 0),
        })
      }
      const products = catalog()
      if (data.items.some((r) => products[r.index]?.active === 0))
        return send(409, { error: 'Menu tidak tersedia. Muat ulang halaman.' })
      receipt = order(data.items, products)
      if (data.total !== receipt.total)
        return send(409, { error: 'Harga berubah. Muat ulang halaman untuk memeriksa total.' })
    } catch {
      return send(400, { error: 'Periksa kembali isi keranjang.' })
    }
    try {
      const items = JSON.stringify(receipt.rows)
      const { changes } = insert.run(id, receipt.total, items)
      if (!changes && find.get(id).items !== items)
        return send(409, { error: 'Nomor pesanan sudah digunakan.' })
      send(changes ? 201 : 200, { id, number: find.get(id).number, ...receipt })
    } catch {
      send(500, { error: 'Pesanan belum dapat disimpan. Coba lagi.' })
    }
  }
  checkout.staff = api
  return checkout
}

export function registerOrders(server) {
  mkdirSync('.data', { recursive: true })
  const db = new DatabaseSync('.data/orders.sqlite')
  const checkout = orderApi(db)
  server.middlewares.use('/api', checkout.staff)
  server.middlewares.use('/api/orders', checkout)
  server.httpServer?.once('close', () => db.close())
}
