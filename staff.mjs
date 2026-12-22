import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { presets } from './src/recipe.ts'

const token = () => randomBytes(24).toString('hex')
function passwordHash(password, salt = token()) {
  return salt + '.' + scryptSync(password, salt, 32).toString('hex')
}
export function store(db) {
  if (
    !db
      .prepare('PRAGMA table_info(orders)')
      .all()
      .some((c) => c.name === 'status')
  )
    db.exec('ALTER TABLE orders ADD COLUMN status INTEGER')
  db.exec(`
 CREATE TABLE IF NOT EXISTS team(username TEXT PRIMARY KEY, password TEXT NOT NULL,role TEXT NOT NULL,active INTEGER DEFAULT 1);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,username TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,template INTEGER,name TEXT UNIQUE,price INTEGER,note TEXT,active INTEGER DEFAULT 1);
 `)
  const create = db.prepare('INSERT INTO team(username,password,role) VALUES (?,?,?)')
  if (!db.prepare('SELECT 1 FROM team LIMIT 1').get()) {
    create.run('admin', passwordHash('admin123'), 'admin')
    create.run('pegawai', passwordHash('kopi1234'), 'pegawai')
  }
  const seed = db.prepare(
    'INSERT OR IGNORE INTO products(id,template,name,price,note) VALUES(?,?,?,?,?)',
  )
  presets.forEach((p, i) => seed.run(i, i, p.name, p.price, p.note))
  const menu = () => db.prepare('SELECT * FROM products ORDER BY id').all()
  const catalog = () => menu().map((p) => ({ ...presets[p.template], ...p }))
  function snapshot(role) {
    const orders = db
      .prepare(
        'SELECT rowid AS number,created_at,total,items,status FROM orders ORDER BY rowid DESC',
      )
      .all()
      .map((r) => {
        const rows = JSON.parse(r.items)
        const count = rows.reduce((sum, x) => sum + x.quantity, 0)
        return {
          number: r.number,
          time: r.created_at.replace(' ', 'T') + 'Z',
          status: r.status ?? 4,
          count,
          ...(role === 'admin' ? { total: r.total, rows } : { rows }),
        }
      })
    return {
      orders,
      ...(role === 'admin'
        ? {
            products: menu(),
            team: db.prepare('SELECT username,role,active FROM team ORDER BY username').all(),
          }
        : {}),
    }
  }
  async function api(req, res, next) {
    const path = req.url.split('?')[0]
    if (path === '/orders' || path === '/orders/') return next()
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    const fail = (code, error) => send(code, { error })
    const post = req.method === 'POST'
    try {
      if (!post && req.method !== 'GET') return fail(405, 'Metode tidak tersedia.')
      if (!post && path === '/menu') return send(200, menu())
      let data = {}
      if (post) {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json')
          return fail(415, 'Gunakan JSON.')
        let raw = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > 8192) return fail(413, 'Data terlalu besar.')
        }
        try {
          data = JSON.parse(raw)
        } catch {
          return fail(400, 'Data tidak valid.')
        }
        if (!data || typeof data !== 'object') return fail(400, 'Data tidak valid.')
      }
      const sid = req.headers.cookie?.match(/(?:^|; *)sela=([a-f0-9]{48})(?:;|$)/)?.[1] ?? ''
      const cookie = (value, ttl) =>
        res.setHeader(
          'Set-Cookie',
          'sela=' + value + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + ttl,
        )
      if (post && path === '/login') {
        const user = db
          .prepare('SELECT * FROM team WHERE username=? AND active=1')
          .get(String(data.username).trim().toLowerCase())
        if (
          !user ||
          typeof data.password !== 'string' ||
          !timingSafeEqual(
            Buffer.from(user.password),
            Buffer.from(passwordHash(data.password, user.password.split('.')[0])),
          )
        )
          return fail(401, 'Nama pengguna atau kata sandi salah.')
        const id = token()
        db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(Date.now(), sid)
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
          id,
          user.username,
          Date.now() + 28800000,
        )
        cookie(id, 28800)
        return send(200, { role: user.role, username: user.username })
      }
      if (post && path === '/logout') {
        db.prepare('DELETE FROM sessions WHERE token=?').run(sid)
        cookie('', 0)
        return send(200, {})
      }
      const user = db
        .prepare(
          'SELECT team.username,role FROM team JOIN sessions USING(username) WHERE token=? AND expires>? AND active=1',
        )
        .get(sid, Date.now())
      if (!user) return fail(401, 'Silakan masuk kembali.')
      if (!post && path === '/staff') return send(200, { ...user, ...snapshot(user.role) })
      if (post && path === '/status') {
        if (!Number.isSafeInteger(data.number) || ![0, 1, 2].includes(data.status))
          return fail(400, 'Tahap tidak valid.')
        const result = db
          .prepare('UPDATE orders SET status=status+1 WHERE rowid=? AND status=?')
          .run(data.number, data.status)
        if (!result.changes) return fail(409, 'Status sudah berubah. Periksa antrean terbaru.')
        return send(200, {})
      }
      if (user.role !== 'admin') return fail(403, 'Khusus admin.')
      if (post && path === '/product') {
        const { id, template, name, note, price, active } = data
        if (
          typeof name !== 'string' ||
          !name.trim() ||
          name.length > 32 ||
          typeof note !== 'string' ||
          !note.trim() ||
          note.length > 110 ||
          !Number.isInteger(price) ||
          price < 1 ||
          price > 99999999 ||
          ![0, 1].includes(active) ||
          !Number.isInteger(template) ||
          !presets[template]
        )
          return fail(400, 'Periksa nama, deskripsi, harga dan resep.')
        if (
          db
            .prepare('SELECT 1 FROM products WHERE lower(name)=lower(?) AND id<>?')
            .get(name.trim(), id ?? -1)
        )
          return fail(409, 'Nama menu sudah digunakan.')
        if (id == null)
          db.prepare('INSERT INTO products(template,name,note,price,active) VALUES(?,?,?,?,?)').run(
            template,
            name.trim(),
            note.trim(),
            price,
            active,
          )
        else if (
          !Number.isInteger(id) ||
          !db
            .prepare('UPDATE products SET name=?,note=?,price=?,active=? WHERE id=? AND template=?')
            .run(name.trim(), note.trim(), price, active, id, template).changes
        )
          return fail(400, 'Menu tidak ditemukan.')
        return send(200, {})
      }
      if (post && path === '/team') {
        const username = String(data.username ?? '')
          .trim()
          .toLowerCase()
        if (
          !/^[a-z0-9._-]{3,28}$/.test(username) ||
          username === user.username ||
          !['admin', 'pegawai'].includes(data.role) ||
          ![0, 1].includes(data.active)
        )
          return fail(400, 'Periksa nama atau peran. Akun sendiri tidak dapat diubah.')
        const old = db.prepare('SELECT * FROM team WHERE username=?').get(username)
        if (!!old !== !!data.edit)
          return fail(409, 'Nama pengguna sudah digunakan atau tidak ditemukan.')
        if (
          (!old || data.password) &&
          (typeof data.password !== 'string' ||
            data.password.length < 8 ||
            data.password.length > 100)
        )
          return fail(400, 'Gunakan kata sandi 8–100 karakter.')
        const password = data.password ? passwordHash(data.password) : old.password
        db.prepare(
          'INSERT INTO team VALUES(?,?,?,?) ON CONFLICT(username) DO UPDATE SET password=excluded.password,role=excluded.role,active=excluded.active',
        ).run(username, password, data.role, data.active)
        db.prepare('DELETE FROM sessions WHERE username=?').run(username)
        return send(200, {})
      }
      return fail(404, 'Tidak ditemukan.')
    } catch (err) {
      console.error(err)
      return fail(500, 'Tidak dapat mengakses data kedai.')
    }
  }
  return { api, catalog }
}
