import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Bell,
  BellOff,
  ChartColumn,
  Coffee,
  Users,
  History,
  ClipboardList,
  LogOut,
  Printer,
  Plus,
  Pencil,
  X,
  TrendingUp,
  ReceiptText,
} from 'lucide-react'
import { money, presets } from './recipe'
import { illustrations, type Product } from './menu'
import type { Order } from './cart'
import { Reports } from './Reports'
import './staff.css'

type User = { username: string; role: 'admin' | 'pegawai'; active: number }
export type Ticket = Order & { number: number; time: string; status: number }
type Data = User & { orders: Ticket[]; products?: Product[]; team?: User[] }
export const statuses = ['Baru', 'Diproses', 'Siap diambil', 'Selesai', 'Arsip']
export const code = (n: number) => '#' + String(n).padStart(4, '0')
export const date = (time: string) =>
  new Date(time).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
async function api(path: string, body?: object) {
  const r = await fetch('/api/' + path, {
    headers: { 'Content-Type': 'application/json' },
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  })
  const result = await r.json()
  if (!r.ok) throw Object.assign(new Error(result.error), { status: r.status })
  return result
}

function Login({ onLogin }: { onLogin: () => void }) {
  const [error, setError] = useState('')
  const [loading, busy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    busy(true)
    try {
      await api('login', Object.fromEntries(new FormData(e.currentTarget)))
      onLogin()
    } catch (e) {
      setError((e as Error).message)
      busy(false)
    }
  }
  return (
    <div className="sign">
      <div className="sign-art">
        <a href="/" className="mark">
          <Coffee /> Sela Kopi
        </a>
        <div>
          <div className="eyeline">Ruang staf</div>
          <h1>
            Dari pesanan
            <br />
            ke cangkir.
          </h1>
        </div>
        <div className="cups">
          {[2, 6, 7].map((i) => (
            <img key={i} src={illustrations[i]} alt="" />
          ))}
        </div>
      </div>
      <form onSubmit={submit}>
        <div className="eyeline">Sela Kopi · Simulasi</div>
        <h2>Masuk ke kedai</h2>
        <label>
          Nama pengguna
          <input name="username" required autoComplete="username" placeholder="Nama akun" />
        </label>
        <label>
          Kata sandi
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            placeholder="Kata sandi akun"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={loading} className="solid">
          Masuk <ArrowRight size={17} />
        </button>
        <div className="demo">
          <strong>Akun demo</strong>
          <div>
            Admin <code>admin / admin123</code>
          </div>
          <div>
            Pegawai <code>pegawai / kopi1234</code>
          </div>
        </div>
        <a href="/">Kembali ke menu pelanggan</a>
      </form>
    </div>
  )
}

function recipeDetails(row: Order['rows'][number]) {
  const { water, milk, foam } = row.water === undefined ? presets[row.index] : row
  return [
    water && 'Air ' + water + ' ml',
    milk && 'Susu ' + milk + ' ml',
    foam && 'Busa ' + foam + ' ml',
  ]
    .filter(Boolean)
    .join(' · ')
}

function Details({ ticket, customer = false }: { ticket: Ticket; customer?: boolean }) {
  return (
    <>
      {ticket.rows.map((r, i) => (
        <div key={i} className="drink-row">
          <strong>
            {r.quantity} × {r.name}
          </strong>
          {customer && <b>{money(r.subtotal)}</b>}
          <div>
            {r.summary[0][1]} · {r.summary[2][1]} ·{' '}
            {r.sugar === 2 ? 'Gula normal' : r.summary[1][1]}
          </div>
          <div>
            {r.volume} ml/gelas · {r.summary[4][1]} espresso{' '}
            {r.extra > 0 && <b>(termasuk +{r.extra})</b>}
          </div>
          {!customer && <div>{recipeDetails(r)}</div>}
        </div>
      ))}
    </>
  )
}

function Queue({
  list,
  admin,
  history,
  change,
}: {
  list: Ticket[]
  admin: boolean
  history: boolean
  change: (ticket: Ticket) => void
}) {
  const [filter, setFilter] = useState(-1)
  const [search, setSearch] = useState('')
  const [slip, setSlip] = useState<Ticket>()
  const [width, setWidth] = useState('80')
  const [customer, setCustomer] = useState(false)
  const base = list.filter((o) => (history ? o.status >= 3 : o.status < 3))
  const visible = base.filter(
    (o) =>
      (o.status === filter || filter === -1) &&
      [code(o.number), ...o.rows.map((r) => r.name)]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  )
  if (!history) visible.reverse()
  return (
    <>
      <div className="filters">
        <div className="tabs">
          {(history ? [-1, 3, 4] : [-1, 0, 1, 2]).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {statuses[f] ?? 'Semua'}{' '}
              <b>{f < 0 ? base.length : base.filter((t) => t.status === f).length}</b>
            </button>
          ))}
        </div>
        <input
          type="search"
          aria-label="Cari pesanan"
          placeholder="Cari nomor atau kopi"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="queue">
        {visible.map((o) => (
          <article key={o.number}>
            <div className="between">
              <h3>{code(o.number)}</h3>
              <span className={'badge st' + o.status}>{statuses[o.status]}</span>
            </div>
            <small>
              {date(o.time)} · {o.count} gelas
            </small>
            <Details ticket={o} />
            <div className="actions">
              <button onClick={() => setSlip(o)}>
                <Printer size={16} /> Cetak
              </button>
              {!history ? (
                <button className="solid" onClick={() => change(o)}>
                  {['Mulai proses', 'Siap diambil', 'Selesaikan'][o.status]}{' '}
                  <ArrowRight size={15} />
                </button>
              ) : (
                admin && <b>{money(o.total)}</b>
              )}
            </div>
          </article>
        ))}
      </div>
      {!visible.length && (
        <div className="empty">
          <Coffee size={36} />
          <h3>{base.length ? 'Tidak ada yang cocok' : 'Belum ada pesanan'}</h3>
          {!history && !base.length && (
            <p>Pesanan baru akan muncul otomatis setelah pelanggan mengonfirmasi pembayaran.</p>
          )}
        </div>
      )}
      {slip && (
        <div className="shade">
          <div role="dialog" aria-label="Cetak struk" className="sheet">
            <div className="between">
              <h2>Cetak struk</h2>
              <button aria-label="Tutup" onClick={() => setSlip(undefined)}>
                <X size={18} />
              </button>
            </div>
            <div className="between">
              <select
                aria-label="Ukuran kertas"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
              >
                <option value="80">80 mm</option>
                <option value="58">58 mm</option>
              </select>
              <select
                aria-label="Jenis struk"
                value={customer ? 'customer' : 'barista'}
                onChange={(e) => setCustomer(e.target.value === 'customer')}
              >
                <option value="barista">Barista</option>
                <option value="customer">Pelanggan</option>
              </select>
            </div>
            <div className="paper" style={{ width: Number(width) - 8 + 'mm' }}>
              <center>
                SELA KOPI
                <br />
                {customer ? 'STRUK SIMULASI' : 'TIKET BARISTA'}
                <h3>{code(slip.number)}</h3>
                {date(slip.time)}
              </center>
              <Details ticket={slip} customer={customer} />
              <strong>
                Total {slip.count} gelas{' '}
                {customer && ' · ' + money(slip.rows.reduce((s, r) => s + r.price * r.quantity, 0))}
              </strong>
            </div>
            <button className="solid" onClick={() => window.print()}>
              <Printer size={17} /> Cetak sekarang
            </button>
          </div>
        </div>
      )}
    </>
  )
}

type Save = (path: string, body: object) => Promise<boolean>
function Manage({ data, team, save }: { data: Data; team: boolean; save: Save }) {
  const [edit, setEdit] = useState<number | null>(null)
  const product = team ? undefined : data.products?.[edit ?? -1]
  const user = team ? data.team?.[edit ?? -1] : undefined
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    const common = { ...values, active: values.active ? 1 : 0 }
    if (
      await save(
        team ? 'team' : 'product',
        team
          ? { ...common, edit: !!user }
          : {
              ...common,
              id: product?.id,
              price: Number(values.price),
              template: product?.template ?? Number(values.template),
            },
      )
    )
      setEdit(null)
  }
  return (
    <>
      <div className="between">
        <p>{team ? data.team?.length + ' akun staf' : data.products?.length + ' menu kopi'}</p>
        <button className="solid" onClick={() => setEdit(-1)}>
          <Plus size={18} />
          Tambah {team ? 'akun' : 'menu'}
        </button>
      </div>
      <div className="records">
        {team
          ? data.team?.map((u, i) => (
              <div key={u.username}>
                <strong>{u.username}</strong>
                <span>{u.role}</span>
                <small>{u.active ? 'Aktif' : 'Nonaktif'}</small>
                <button disabled={u.username === data.username} onClick={() => setEdit(i)}>
                  <Pencil size={15} /> Ubah
                </button>
              </div>
            ))
          : data.products?.map((m, i) => (
              <div key={m.id}>
                <strong>
                  <img src={illustrations[m.template]} alt="" />
                  {m.name}
                </strong>
                <span>{money(m.price)}</span>
                <small>{m.active ? 'Tersedia' : 'Nonaktif'}</small>
                <button onClick={() => setEdit(i)}>
                  <Pencil size={15} /> Ubah
                </button>
              </div>
            ))}
      </div>
      {edit !== null && (
        <div className="shade">
          <form className="sheet" onSubmit={submit}>
            <div className="between">
              <h2>
                {edit < 0 ? 'Tambah' : 'Ubah'} {team ? 'akun' : 'menu'}
              </h2>
              <button type="button" aria-label="Tutup" onClick={() => setEdit(null)}>
                <X size={17} />
              </button>
            </div>
            {team ? (
              <>
                <label>
                  Nama pengguna
                  <input
                    name="username"
                    required
                    minLength={3}
                    maxLength={28}
                    readOnly={!!user}
                    defaultValue={user?.username}
                  />
                </label>
                <label>
                  Kata sandi {user && '(kosongkan jika tetap)'}
                  <input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={100}
                    required={!user}
                  />
                </label>
                <label>
                  Peran
                  <select name="role" defaultValue={user?.role}>
                    <option>pegawai</option>
                    <option>admin</option>
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Nama menu
                  <input name="name" required maxLength={32} defaultValue={product?.name} />
                </label>
                <label>
                  Resep dan gelas 3D
                  <select name="template" disabled={!!product} defaultValue={product?.template}>
                    {presets.map((p, i) => (
                      <option key={i} value={i}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Deskripsi
                  <input name="note" required maxLength={110} defaultValue={product?.note} />
                </label>
                <label>
                  Harga (Rp)
                  <input
                    name="price"
                    type="number"
                    required
                    min={1}
                    max={99999999}
                    defaultValue={product?.price}
                  />
                </label>
              </>
            )}
            <label>
              <input
                type="checkbox"
                name="active"
                defaultChecked={!!((team ? user : product)?.active ?? 1)}
              />{' '}
              {team ? 'Akun aktif' : 'Tersedia untuk dipesan'}
            </label>
            <button className="solid">Simpan</button>
          </form>
        </div>
      )}
    </>
  )
}

const pages = [
  ['dashboard', 'Ringkasan', ChartColumn],
  ['pesanan', 'Antrean', ClipboardList],
  ['riwayat', 'Riwayat', History],
  ['penjualan', 'Penjualan', TrendingUp],
  ['transaksi', 'Transaksi', ReceiptText],
  ['laporan', 'Laporan', Printer],
  ['menu', 'Menu kopi', Coffee],
  ['pegawai', 'Akun staf', Users],
] as const
export default function Staff() {
  const [data, setData] = useState<Data | null>()
  const [error, setError] = useState('')
  const [sound, setSound] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const highest = useRef<number | undefined>(undefined)
  const serial = useRef(0)
  const [notice, setNotice] = useState('')
  const path = location.pathname.split('/')
  const admin = data?.role === 'admin'
  const links = pages.filter(([k]) => admin || k === 'riwayat' || k === 'pesanan')
  const page = links.find(([k]) => k === path[2]) || links[0]
  const [tab, title] = page
  async function refresh() {
    const n = ++serial.current
    try {
      const result: Data = await api('staff')
      if (n !== serial.current) return
      const latest = result.orders[0]?.number ?? 0
      if (highest.current !== undefined && latest > highest.current) {
        setNotice('Pesanan baru ' + code(latest))
        const ctx = audio.current
        if (ctx?.state === 'running')
          for (const [i, hz] of [660, 880].entries()) {
            const oscillator = ctx.createOscillator(),
              gain = ctx.createGain(),
              time = ctx.currentTime + i * 0.13
            oscillator.frequency.value = hz
            gain.gain.setValueAtTime(0.065, time)
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34)
            oscillator.connect(gain).connect(ctx.destination)
            oscillator.start(time)
            oscillator.stop(time + 0.35)
          }
      }
      highest.current = latest
      setData(result)
      setError((e) => (e === 'Koneksi terputus. Mencoba lagi…' ? '' : e))
    } catch (e) {
      if ((e as { status?: number }).status === 401) setData(null)
      else setError('Koneksi terputus. Mencoba lagi…')
    }
  }
  useEffect(() => {
    void refresh()
    const timer = setInterval(() => {
      if (highest.current !== undefined) void refresh()
    }, 2500)
    return () => {
      clearInterval(timer)
      void audio.current?.close()
    }
  }, [])
  useEffect(() => {
    if (data === undefined) return
    const route = data ? '/' + data.role + '/' + tab : '/login'
    if (location.pathname !== route) history.replaceState(null, '', route)
    document.title = (data ? title : 'Masuk') + ' · Sela Kopi'
  }, [data, tab, title])
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(''), 3500)
      return () => clearTimeout(id)
    }
  }, [notice])
  const save: Save = async (path, body) => {
    try {
      await api(path, body)
      setError('')
      await refresh()
      setNotice(path === 'status' ? 'Status diperbarui' : 'Perubahan disimpan')
      return true
    } catch (e) {
      setError((e as Error).message)
      await refresh()
      return false
    }
  }
  if (!data)
    return (
      <div className="ops">
        {data === null ? (
          <Login onLogin={() => void refresh()} />
        ) : (
          <p>{error || 'Menyiapkan kedai…'}</p>
        )}
      </div>
    )
  return (
    <div className="ops shell">
      <aside>
        <a href={admin ? '/admin/dashboard' : '/pegawai/pesanan'} className="mark">
          <Coffee /> Sela Kopi
        </a>
        <div className="eyeline">{admin ? 'Administrator' : 'Pegawai'}</div>
        <nav>
          {links.map(([id, label, Icon]) => (
            <a
              key={id}
              aria-current={id === tab ? 'page' : undefined}
              href={'/' + data.role + '/' + id}
            >
              <Icon size={18} />
              {label}
              {id === 'pesanan' && <b>{data.orders.filter((t) => t.status < 3).length}</b>}
            </a>
          ))}
        </nav>
        <button
          onClick={async () => {
            await api('logout', {})
            location.assign('/login')
          }}
        >
          <LogOut size={18} />
          Keluar · {data.username}
        </button>
      </aside>
      <div className="desk">
        <div className="between mast">
          <div>
            <div className="eyeline">Simulasi kedai</div>
            <h1>{title}</h1>
          </div>
          <button
            aria-pressed={sound}
            onClick={async () => {
              const ctx = (audio.current ??= new AudioContext())
              if (sound) await ctx.suspend()
              else await ctx.resume()
              setSound(!sound)
            }}
          >
            {sound ? <Bell size={18} /> : <BellOff size={18} />} Suara {sound ? 'aktif' : 'mati'}
          </button>
        </div>
        {error && (
          <button className="toast" role="alert" onClick={() => setError('')}>
            {error} ×
          </button>
        )}
        {notice && !error && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        {tab === 'pesanan' || tab === 'riwayat' ? (
          <Queue
            list={data.orders}
            admin={admin}
            history={tab === 'riwayat'}
            change={(o) => void save('status', { number: o.number, status: o.status })}
          />
        ) : tab === 'menu' || tab === 'pegawai' ? (
          <Manage data={data} team={tab === 'pegawai'} save={save} />
        ) : (
          <Reports orders={data.orders} page={tab} />
        )}
      </div>
    </div>
  )
}
