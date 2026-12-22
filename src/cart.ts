import { presets, beans, customize, defaults, sugars, iceLevels } from './recipe.ts'

export type Item = typeof defaults & { index: number; bean: number; quantity: number }
export function key(item: Item) {
  return [item.index, item.bean, item.sugar, item.ice, item.extra].join('-')
}
export function add(items: Item[], item: Item) {
  const existing = items.find((row) => key(row) === key(item))
  if (!existing) return [...items, item]
  return items.map((row) =>
    row === existing ? { ...row, quantity: row.quantity + item.quantity } : row,
  )
}

export function order(items: Item[], catalog = presets) {
  if (!Array.isArray(items)) throw new Error('Keranjang tidak valid.')
  const rows = items.map(({ index, bean, sugar, ice, extra, quantity }) => {
    const valid = (n: number, max: number) => Number.isSafeInteger(n) && n >= 0 && n <= max
    if (
      !valid(index, catalog.length - 1) ||
      !valid(bean, beans.length - 1) ||
      !valid(sugar, sugars.length - 1) ||
      !valid(ice, iceLevels.length - 1) ||
      !valid(extra, 2) ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    )
      throw new Error('Racikan tidak valid.')
    const item = { index, bean, sugar, ice, extra, quantity }
    const { mix, volume, price, summary } = customize(index, bean, item, catalog)
    return {
      ...item,
      name: mix.name,
      volume,
      price,
      summary,
      water: mix.water,
      milk: mix.milk,
      foam: mix.foam,
      subtotal: price * quantity,
    }
  })
  const total = rows.reduce((sum, row) => sum + row.subtotal, 0)
  if (!Number.isSafeInteger(total)) throw new Error('Jumlah terlalu besar.')
  return { rows, total, count: rows.reduce((sum, row) => sum + row.quantity, 0) }
}
export type Order = ReturnType<typeof order>

// Read only the current tray, even for a large quantity of the same coffee.
export function tray(order: Order, offset: number, limit: number) {
  const result: Order['rows'] = []
  for (const row of order.rows) {
    if (offset >= row.quantity) {
      offset -= row.quantity
      continue
    }
    const take = Math.min(row.quantity - offset, limit - result.length)
    for (let i = 0; i < take; i++) result.push(row)
    if (result.length === limit) break
    offset = 0
  }
  return result
}
