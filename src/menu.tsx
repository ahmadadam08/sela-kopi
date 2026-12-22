import { Coffee, CupSoda, ArrowUpRight } from 'lucide-react'
import { presets, money } from './recipe'

export const illustrations = [
  '/cup-0.webp',
  '/cup-1.webp',
  '/cup-2.webp',
  '/cup-3.webp',
  '/cup-4.webp',
  '/cup-5.webp',
  '/cup-6.webp',
  '/cup-7.webp',
]

export type Product = {
  id: number
  name: string
  price: number
  note: string
  active: number
  template: number
}
const base = presets.slice()
const images = illustrations.slice()
export const available = new Set(presets.map((_, i) => i))
export function applyMenu(products: Product[]) {
  available.clear()
  for (const product of products) {
    presets[product.id] = { ...base[product.template], ...product }
    illustrations[product.id] = images[product.template]
    if (product.active) available.add(product.id)
  }
}

export function Menu({ choose }: { choose: (i: number) => void }) {
  return (
    <section className="catalog">
      <h1>Pilih kopimu</h1>
      <div className="categories">
        <button aria-pressed="true">
          <Coffee size={18} />
          Coffee
        </button>
        <button disabled>
          <CupSoda size={18} />
          Non-Coffee <small>Segera</small>
        </button>
      </div>
      <div className="selection">
        {!available.size && <p>Belum ada kopi tersedia.</p>}
        {presets.map(
          (drink, i) =>
            available.has(i) && (
              <button key={i} className="menu-item" onClick={() => choose(i)}>
                <img src={illustrations[i]} alt="" />
                <strong>{drink.name}</strong>
                <span>{drink.note}</span>
                <b>
                  {money(drink.price)} <ArrowUpRight size={16} />
                </b>
              </button>
            ),
        )}
      </div>
    </section>
  )
}
