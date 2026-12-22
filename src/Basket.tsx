import { Minus, Plus, Trash2, Pencil } from 'lucide-react'
import { money } from './recipe'
import { order, key, type Item, type Order } from './cart'
import { illustrations } from './menu'

export function Basket({
  value,
  change,
  edit,
  readOnly,
  busy,
}: {
  value: Order
  change: (i: number, n: number) => void
  edit: (i: number) => void
  readOnly: boolean
  busy: boolean
}) {
  return (
    <div className="basket">
      {value.rows.map((row, i) => (
        <div className="line" key={key(row)}>
          <img src={illustrations[row.index]} alt="" />
          <div>
            <div className="line-title">
              <strong>
                {readOnly && row.quantity + ' × '}
                {row.name}
              </strong>
              <b>{money(row.subtotal)}</b>
            </div>
            <div className="details">
              {row.summary[0][1]} ·{' '}
              {row.summary[1][1] === 'Normal' ? 'Gula normal' : row.summary[1][1]} ·{' '}
              {row.summary[2][1]}
              {row.extra ? ' · +' + row.extra + ' shot' : ''}
            </div>
            {!readOnly && (
              <div className="line-controls">
                <button disabled={busy} onClick={() => edit(i)}>
                  <Pencil size={14} /> Ubah
                </button>
                <button
                  disabled={busy}
                  aria-label={'Hapus ' + row.name}
                  onClick={() => change(i, 0)}
                >
                  <Trash2 size={16} />
                </button>
                <div className="counter flex items-center">
                  <button
                    disabled={busy || row.quantity === 1}
                    aria-label={'Kurangi ' + row.name}
                    onClick={() => change(i, row.quantity - 1)}
                  >
                    <Minus size={15} />
                  </button>
                  <output>{row.quantity}</output>
                  <button
                    disabled={busy}
                    aria-label={'Tambah ' + row.name}
                    onClick={() => change(i, row.quantity + 1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
      <div className="sum">
        <span>Total · {value.count} gelas</span>
        <strong>{money(value.total)}</strong>
      </div>
    </div>
  )
}

export const offline = location.protocol === 'file:'
const storageKey = offline ? 'sela-offline-v1' : 'sela-cart-v1'
export function loadCart() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (
      data &&
      typeof data.id === 'string' &&
      /^[-a-f0-9]{36}$/.test(data.id) &&
      Array.isArray(data.items)
    ) {
      order(data.items)
      return { id: data.id as string, items: data.items as Item[] }
    }
  } catch {}
  return { id: crypto.randomUUID(), items: [] as Item[] }
}
export function saveCart(items: Item[]) {
  const data = { id: crypto.randomUUID(), items }
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {}
  return data
}
export async function submit(id: string, items: Item[]): Promise<Order & { number?: number }> {
  const receipt = order(items)
  if (offline) {
    try {
      localStorage.setItem('sela-last-order', JSON.stringify({ id, ...receipt }))
    } catch {}
    return receipt
  }
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, items, total: receipt.total }),
    signal: AbortSignal.timeout(12000),
  })
  const result = await response.json()
  if (!response.ok || result.id !== id || result.total !== receipt.total)
    throw new Error(result.error || 'Pesanan belum dikonfirmasi.')
  return { ...receipt, number: result.number }
}
