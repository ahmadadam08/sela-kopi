export const beans = [
  { name: 'Gayo', note: 'Cokelat & rempah', surcharge: 0 },
  { name: 'Kintamani', note: 'Jeruk & bunga', surcharge: 3000 },
  { name: 'Toraja', note: 'Karamel & kacang', surcharge: 2000 },
]

export const presets = [
  {
    name: 'Espresso',
    cup: 'Espresso' as const,
    note: 'Satu shot espresso dengan crema keemasan.',
    shot: 1,
    water: 0,
    milk: 0,
    foam: 0,
    price: 18000,
  },
  {
    name: 'Doppio',
    cup: 'Doppio' as const,
    note: 'Dua shot espresso untuk rasa yang lebih intens.',
    shot: 2,
    water: 0,
    milk: 0,
    foam: 0,
    price: 21000,
  },
  {
    name: 'Americano',
    cup: 'Americano' as const,
    note: 'Espresso dan air dengan rasa ringan dan bersih.',
    shot: 2,
    water: 150,
    milk: 0,
    foam: 0,
    price: 23000,
  },
  {
    name: 'Macchiato',
    cup: 'Macchiato' as const,
    note: 'Espresso dengan sedikit busa susu di atasnya.',
    shot: 2,
    water: 0,
    milk: 0,
    foam: 15,
    price: 24000,
  },
  {
    name: 'Piccolo',
    cup: 'Piccolo' as const,
    note: 'Espresso dan susu hangat dalam gelas kecil.',
    shot: 1,
    water: 0,
    milk: 60,
    foam: 10,
    price: 25000,
  },
  {
    name: 'Flat White',
    cup: 'FlatWhite' as const,
    note: 'Espresso ganda dengan susu bertekstur halus.',
    shot: 2,
    water: 0,
    milk: 120,
    foam: 10,
    price: 29000,
  },
  {
    name: 'Cappuccino',
    cup: 'Cappuccino' as const,
    note: 'Espresso dan susu dengan lapisan busa tebal.',
    shot: 2,
    water: 0,
    milk: 90,
    foam: 60,
    price: 32000,
  },
  {
    name: 'Caffè Latte',
    cup: 'Latte' as const,
    note: 'Espresso dengan banyak susu dan busa tipis.',
    shot: 1,
    water: 0,
    milk: 150,
    foam: 30,
    price: 30000,
  },
]
export type Mix = (typeof presets)[number] & { ice: number; sugar: number }
export const sugars = ['No Sugar', 'Less Sugar', 'Normal']
export const iceLevels = ['Panas', 'Less Ice', 'Normal Ice']
export const defaults = { sugar: 2, ice: 0, extra: 0 }
export function customize(
  index: number,
  bean: number,
  options: typeof defaults,
  catalog = presets,
) {
  const drink = catalog[index]
  const { extra, sugar, ice } = options
  const mix = { ...drink, shot: drink.shot + extra, ice, sugar }
  const volume = mix.shot * 30 + mix.water + mix.milk + mix.foam
  const price = drink.price + beans[bean].surcharge + extra * 3000
  const summary = [
    ['Biji kopi', beans[bean].name],
    ['Gula', sugars[sugar]],
    ['Penyajian', iceLevels[ice]],
    ['Extra shot', extra ? '+' + extra + ' shot' : 'Tanpa tambahan'],
    ['Total espresso', mix.shot + ' shot'],
  ]
  return { mix, volume, price, summary }
}
export const money = (value: number) => 'Rp' + value.toLocaleString('id-ID')
