import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { code, date, statuses, type Ticket } from './Staff'
import { money } from './recipe'

function day(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function Reports({ orders, page }: { orders: Ticket[]; page: string }) {
  const [period, setPeriod] = useState('Bulan')
  const [chosen, choose] = useState(day(new Date()))
  const [query, search] = useState('')
  const [state, filter] = useState(-1)
  const start = new Date(chosen + 'T00:00:00')
  const end = new Date(start)
  if (period === 'Tahun') {
    start.setMonth(0, 1)
    end.setFullYear(start.getFullYear() + 1, 0, 1)
  }
  if (period === 'Bulan') {
    start.setDate(1)
    end.setMonth(start.getMonth() + 1, 1)
  }
  if (period === 'Minggu') {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    end.setTime(start.valueOf())
    end.setDate(start.getDate() + 7)
  }
  if (period === 'Hari') end.setDate(start.getDate() + 1)
  const range = day(start) + ' — ' + day(new Date(end.valueOf() - 1))
  const transactions = page === 'transaksi'
  const selected = orders.filter((o) => {
    const d = new Date(o.time)
    return (
      d >= start &&
      d < end &&
      (!transactions ||
        ((state < 0 || o.status === state) &&
          [code(o.number), ...o.rows.map((r) => r.name)]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase())))
    )
  })
  const total = selected.reduce((n, o) => n + o.total, 0)
  const count = selected.reduce((n, o) => n + o.count, 0)
  const best = new Map<string, number>()
  const bins = Array<number>(
    period === 'Tahun' ? 12 : period === 'Hari' ? 24 : Math.round((+end - +start) / 86400000),
  ).fill(0)
  for (const o of selected) {
    const d = new Date(o.time)
    const index =
      period === 'Tahun'
        ? d.getMonth()
        : period === 'Hari'
          ? d.getHours()
          : Math.round((+new Date(day(d)) - +new Date(day(start))) / 86400000)
    bins[index] += o.total
    for (const r of o.rows) best.set(r.name, (best.get(r.name) || 0) + r.quantity)
  }
  const label = (i: number) =>
    period === 'Tahun'
      ? 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des'.split(' ')[i]
      : period === 'Minggu'
        ? 'Sen Sel Rab Kam Jum Sab Min'.split(' ')[i]
        : String(period === 'Hari' ? i : i + 1)
  const peak = Math.max(...bins, 1)
  const ranks = [...best].sort((a, b) => b[1] - a[1])
  const rows = selected.map((o) => [
    code(o.number),
    date(o.time),
    o.rows.map((r) => r.quantity + ' × ' + r.name).join(', '),
    o.count,
    statuses[o.status],
    o.total,
  ])
  const columns = ['Antrean', 'Waktu', 'Menu', 'Gelas', 'Status', 'Omzet (Rp)']
  return (
    <div className="report">
      <div className="filters">
        <div className="tabs">
          {['Hari', 'Minggu', 'Bulan', 'Tahun'].map((p) => (
            <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>
              {p}
            </button>
          ))}
        </div>
        <input
          type="date"
          aria-label="Tanggal acuan"
          value={chosen}
          onChange={(e) => {
            if (e.target.value) choose(e.target.value)
          }}
        />
      </div>
      {transactions && (
        <div className="filters">
          <input
            type="search"
            placeholder="Cari antrean atau menu"
            aria-label="Cari transaksi"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select
            value={state}
            aria-label="Filter status"
            onChange={(e) => filter(+e.target.value)}
          >
            <option value="-1">Semua status</option>
            {statuses.map((s, i) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="between">
        <p>Sela Kopi · {range}</p>
        {page !== 'dashboard' && (
          <div className="exports">
            <button onClick={() => window.print()}>
              <Printer size={16} />
              Cetak / PDF
            </button>
            <button
              onClick={async () => {
                const { excel } = await import('./excel.mjs')
                excel([columns, ...rows, ['Total', '', '', count, '', total]], day(start))
              }}
            >
              <Download size={16} />
              Excel
            </button>
          </div>
        )}
      </div>
      <div className="metrics">
        {[
          ['Omzet simulasi', money(total)],
          ['Transaksi', selected.length],
          ['Gelas terjual', count],
          ['Rata-rata pesanan', money(Math.round(total / (selected.length || 1)))],
        ].map(([k, v]) => (
          <article key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </article>
        ))}
      </div>
      {!transactions && (
        <div className="analysis">
          <article>
            <h3>Tren penjualan</h3>
            <small>
              {period === 'Hari' ? 'Per jam' : period === 'Tahun' ? 'Per bulan' : 'Per hari'} ·
              Tertinggi {money(Math.max(...bins))}
            </small>
            <div className="chart">
              {bins.map((n, i) => (
                <div key={i} title={label(i) + ' · ' + money(n)}>
                  <i style={{ height: Math.max(1, (100 * n) / peak) + '%' }} />
                  <small>{bins.length <= 12 || i % 5 === 0 ? label(i) : ''}</small>
                </div>
              ))}
            </div>
          </article>
          <article>
            <h3>Kopi terlaris</h3>
            {ranks.slice(0, page === 'dashboard' ? 5 : undefined).map(([name, n], i) => (
              <div key={name} className="rank">
                <small>{String(i + 1).padStart(2, '0')}</small>
                <strong>{name}</strong>
                <span>{n} gelas</span>
              </div>
            ))}
            {!ranks.length && <p>Belum ada penjualan.</p>}
          </article>
        </div>
      )}
      <article className="tablebox">
        <div className="between">
          <h3>{page === 'dashboard' ? 'Transaksi terbaru' : 'Rincian transaksi'}</h3>
          {page === 'dashboard' && <a href="/admin/transaksi">Lihat semua →</a>}
        </div>
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, page === 'dashboard' ? 5 : undefined).map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} data-label={columns[j]}>
                    {j === 5 ? money(+c) : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Tidak ada transaksi untuk periode ini.</p>}
      </article>
      <p>
        Omzet mencakup semua pembayaran simulasi yang dikonfirmasi, termasuk arsip. Biaya
        operasional belum dikurangi.
      </p>
    </div>
  )
}
