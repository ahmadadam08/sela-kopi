import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Snowflake,
  Minus,
  Plus,
  RotateCcw,
  Rotate3D,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
  Play,
  GlassWater,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react'
import type { Action, View } from './Coffee'
import { beans, money, presets, defaults, customize, sugars, iceLevels } from './recipe'
import { Menu, illustrations, available, applyMenu } from './menu'
import { Basket, loadCart, saveCart, submit, offline } from './Basket'
import { add, order, type Item, type Order } from './cart'
import { createSound } from './sound'
import './style.css'
const OrderReveal = lazy(() => import('./OrderReveal'))
const Coffee = lazy(() => import('./Coffee'))

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

function Logo() {
  return (
    <div className="brand flex items-center gap-3">
      <svg
        width="47"
        height="47"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 23c2 14 10 17 18 17s16-6 17-17c-10 4-25 4-35 0ZM40 24c8-3 8 10-4 10M6 42q16 5 33 0" />
        <path d="M6 23q16-6 33 0M12 19a11 11 0 0 1 21 0M22 2v3m-9-1 2 3M6 10l3 2M3 17l4 1M32 4l-2 3m9 3-3 2m6 5-4 1" />
      </svg>
      Sela Kopi
    </div>
  )
}

function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="heading"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <button className="close icon" aria-label="Tutup" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

class Boundary extends Component<{ children: ReactNode; onFail: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function App() {
  const [cart, setCart] = useState(loadCart)
  const [number, setNumber] = useState<number>()
  const [paid, setPaid] = useState<Order>(order([]))
  const [editing, setEditing] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function cycle(step: number) {
    for (let n = 1; n <= presets.length; n++) {
      const i = (index + step * n + presets.length) % presets.length
      if (available.has(i)) {
        choose(i)
        return
      }
    }
  }
  const basket = order(cart.items)
  function change(items: Item[]) {
    setError('')
    setCart(saveCart(items))
  }
  function openCart() {
    setEditing(null)
    setMode('checkout')
  }
  function addCoffee() {
    const quantity = editing === null ? 1 : cart.items[editing].quantity
    const item = { index, bean, ...options, quantity }
    change(
      add(
        cart.items.filter((_, i) => i !== editing),
        item,
      ),
    )
    animate('still')
    openCart()
  }
  function editCoffee(i: number) {
    const row = cart.items[i]
    choose(row.index)
    setBean(row.bean)
    setOptions({ sugar: row.sugar, ice: row.ice, extra: row.extra })
    setEditing(i)
    setMode('edit')
    animate('still')
  }
  const [menu, setMenu] = useState(true)
  const [index, setIndex] = useState(2)
  const [options, setOptions] = useState(defaults)
  const [bean, setBean] = useState(0)
  const [mode, setMode] = useState<'edit' | 'help' | 'checkout' | 'reveal' | 'card'>('edit')
  const [shot, setShot] = useState('')
  const [scene, setScene] = useState({ action: 'still' as Action, serial: 0 })
  const [stage, setStage] = useState('')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(() => !window.WebGL2RenderingContext)
  const [audible, setAudible] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const effects = useRef<ReturnType<typeof createSound> | null>(null)
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  const view = useRef<View>({ turn: 0, tilt: 0 })
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const { mix, volume: drinkSize, price: total } = customize(index, bean, options)
  const preview = illustrations[index]
  const name = mix.name
  const price = money(total)
  const revealing = mode === 'reveal'
  useEffect(() => {
    if (failed && revealing) setMode('card')
  }, [failed, revealing])
  function update(key: keyof typeof defaults, value: number) {
    if (value === options[key]) return
    setOptions({ ...options, [key]: value })
    animate(key)
  }
  function animate(action: Action) {
    effects.current?.stop()
    setStage('')
    if (audible && action === 'reveal') effects.current?.play('chime')
    setScene((s) => ({ action, serial: s.serial + 1 }))
  }
  function choose(i: number) {
    setEditing(null)
    setIndex(i)
    setMenu(false)
    setOptions(defaults)
    view.current.turn = view.current.tilt = 0
    animate('brew')
    window.scrollTo(0, 0)
  }
  function reset() {
    view.current.turn = view.current.tilt = 0
    setBean(0)
    setOptions(defaults)
    animate('still')
    setMode('edit')
  }
  function back() {
    setEditing(null)
    reset()
    effects.current?.stop()
    setReady(false)
    setMenu(true)
    window.scrollTo(0, 0)
  }
  function turn(x: number, y = 0) {
    if (revealing) return
    view.current.turn += x
    view.current.tilt = clamp(view.current.tilt + y, -0.24, 0.76)
    view.current.draw?.()
  }
  function finish() {
    setShot(view.current.photo?.() || '')
    setMode('card')
  }
  async function confirm() {
    if (busy || !basket.count) return
    setBusy(true)
    setError('')
    try {
      const receipt = await submit(cart.id, cart.items)
      setNumber(receipt.number)
      setPaid(receipt)
      change([])
      setShot('')
      if (receipt.count > 1) {
        setMenu(true)
        setReady(false)
        effects.current?.stop()
        const skipMotion = failed || matchMedia('(prefers-reduced-motion: reduce)').matches
        setMode(skipMotion ? 'card' : 'reveal')
        window.scrollTo(0, 0)
        return
      }
      const row = receipt.rows[0]
      setIndex(row.index)
      setBean(row.bean)
      setOptions({ sugar: row.sugar, ice: row.ice, extra: row.extra })
      setMenu(false)
      if (failed) {
        setMode('card')
        return
      }
      setMode('reveal')
      animate('reveal')
      window.scrollTo(0, 0)
    } catch (e) {
      setError(
        e instanceof Error && /^(Harga|Menu)/.test(e.message)
          ? e.message
          : 'Pesanan belum dikonfirmasi. Keranjang tetap tersimpan. Coba lagi.',
      )
    } finally {
      setBusy(false)
    }
  }
  function skip() {
    animate('still')
    finish()
  }
  return (
    <>
      <header className="flex items-center justify-between">
        {menu ? (
          <Logo />
        ) : (
          <button className="guide flex items-center gap-2" onClick={back} disabled={revealing}>
            <ChevronLeft size={18} />
            Menu Coffee
          </button>
        )}
        <div className="tools flex items-center">
          <button
            className="bag"
            onClick={openCart}
            aria-label={'Keranjang, ' + basket.count + ' gelas'}
            disabled={revealing}
          >
            <ShoppingBag size={19} />
            <span>Keranjang</span>
            <b>{basket.count}</b>
          </button>
          <button
            className="icon"
            aria-label={audible ? 'Matikan suara' : 'Aktifkan suara'}
            title={audible ? 'Matikan suara' : 'Aktifkan suara'}
            aria-pressed={audible}
            onClick={() => {
              effects.current?.stop()
              if (!audible) {
                audio.current ??= new AudioContext()
                effects.current ??= createSound(audio.current)
                view.current.play = effects.current.play
                void audio.current.resume().then(() => view.current.play?.('chime'))
              } else delete view.current.play
              setAudible(!audible)
            }}
          >
            {audible ? <Volume2 /> : <VolumeX />}
          </button>
          <i />
          <button
            aria-label="Panduan"
            className="guide help flex items-center gap-2"
            onClick={() => setMode('help')}
            disabled={revealing}
          >
            <CircleHelp size={19} />
            <span>Panduan</span>
          </button>
        </div>
      </header>
      {revealing && paid.count > 1 ? (
        <Boundary onFail={() => setMode('card')}>
          <Suspense
            fallback={
              <button className="replay mx-auto" onClick={() => setMode('card')}>
                Lihat pesanan
              </button>
            }
          >
            <OrderReveal paid={paid} done={() => setMode('card')} />
          </Suspense>
        </Boundary>
      ) : menu ? (
        <Menu choose={choose} />
      ) : (
        <main className={revealing ? 'revealing' : ''}>
          <section className="stage" aria-label="Pratinjau kopi">
            <div className="land" />
            <div className="headline text-center">
              <div className="eyebrow">
                <span /> {revealing ? 'Pesanan dikonfirmasi' : 'Pratinjau 3D'} <span />
              </div>
              <h1 aria-live="polite">{name}</h1>
              <div className="facts flex items-center justify-center gap-3">
                {mix.ice ? <Snowflake size={16} /> : <Flame size={16} />}{' '}
                {mix.ice ? 'Dingin' : 'Panas'} <i /> <GlassWater size={16} /> {drinkSize} ml
              </div>
            </div>
            <div
              className="viewport"
              tabIndex={0}
              role="group"
              aria-label="Gelas 3D, geser atau gunakan tombol panah untuk memutar"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                pointer.current = { x: e.clientX, y: e.clientY }
              }}
              onLostPointerCapture={() => {
                pointer.current = null
              }}
              onPointerMove={(e) => {
                const last = pointer.current
                if (!last) return
                turn((last.x - e.clientX) * 0.012, (e.clientY - last.y) * 0.005)
                pointer.current = { x: e.clientX, y: e.clientY }
              }}
              onKeyDown={(e) => {
                if (e.key.startsWith('Arrow')) {
                  e.preventDefault()
                  turn(
                    e.key === 'ArrowRight' ? 0.3 : e.key === 'ArrowLeft' ? -0.3 : 0,
                    e.key === 'ArrowUp' ? 0.12 : e.key === 'ArrowDown' ? -0.12 : 0,
                  )
                }
              }}
            >
              {!ready && !failed && (
                <div className="loading" role="status">
                  Menyiapkan gelas…
                </div>
              )}
              {!failed && (
                <Boundary onFail={() => setFailed(true)}>
                  <Suspense>
                    <Coffee
                      mix={mix}
                      bean={bean}
                      {...scene}
                      view={view}
                      ready={() => setReady(true)}
                      stage={setStage}
                      done={finish}
                    />
                  </Suspense>
                </Boundary>
              )}
              {failed && <img className="fallback" alt={name} src={preview} />}
            </div>
            {!revealing && (
              <>
                <button
                  className="prev arrow"
                  aria-label="Resep sebelumnya"
                  onClick={() => cycle(-1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="next arrow"
                  aria-label="Resep berikutnya"
                  onClick={() => cycle(1)}
                >
                  <ChevronRight />
                </button>
              </>
            )}
            <div className="stage-actions flex items-center justify-center">
              {revealing ? (
                <button className="replay" onClick={skip}>
                  Lewati animasi <ArrowRight size={17} />
                </button>
              ) : failed ? (
                <span>Mode gambar · 3D tidak tersedia</span>
              ) : (
                <>
                  <span aria-live="polite" className="flex items-center gap-2">
                    {stage || (
                      <>
                        <Rotate3D size={19} />
                        Geser untuk memutar
                      </>
                    )}
                  </span>
                  <button
                    className="replay"
                    disabled={!ready}
                    onClick={() => animate(stage ? 'still' : 'brew')}
                  >
                    {stage ? (
                      <>
                        Lewati <ArrowRight size={16} />
                      </>
                    ) : (
                      <>
                        <Play size={14} fill="currentColor" />
                        Putar animasi
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </section>
          <section className="panel" inert={revealing}>
            <div className="panel-top flex items-center justify-between">
              <h2>Racik kopimu</h2>
              <button className="reset flex items-center gap-1.5" onClick={reset}>
                <RotateCcw size={15} />
                Atur ulang
              </button>
            </div>
            <p className="note">{mix.note}</p>
            <div>
              <h3>
                <label htmlFor="bean">Biji kopi</label>
              </h3>
              <div className="bean flex items-center">
                <img src="/beans.webp" alt="" />
                <strong>{beans[bean].name}</strong>
                <span>{beans[bean].note}</span>
                <ChevronDown size={18} />
                <select
                  id="bean"
                  value={bean}
                  onChange={(e) => {
                    setBean(+e.target.value)
                    animate('still')
                  }}
                >
                  {beans.map((b, i) => (
                    <option key={i} value={i}>
                      {b.name} · {b.note}
                      {b.surcharge ? ' (+' + money(b.surcharge) + ')' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="extras">
              <h3>Add-on</h3>
              {(['sugar', 'ice'] as const).map((key) => (
                <fieldset key={key}>
                  <legend>{key === 'sugar' ? 'Tingkat gula' : 'Penyajian & es'}</legend>
                  <div className="choices">
                    {(key === 'sugar' ? sugars : iceLevels).map((label, i) => (
                      <button
                        key={label}
                        aria-pressed={options[key] === i}
                        onClick={() => update(key, i)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <div className="ingredient flex items-center">
                <div>
                  Extra shot<small>+Rp3.000 per shot</small>
                </div>
                <div className="counter flex items-center">
                  <button
                    aria-label="Kurangi extra shot"
                    disabled={!options.extra}
                    onClick={() => update('extra', options.extra - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <output>{options.extra} shot</output>
                  <button
                    aria-label="Tambah extra shot"
                    disabled={options.extra === 2}
                    onClick={() => update('extra', options.extra + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </div>
            <div className="bottom flex items-center justify-between">
              <div>
                <small>Harga per gelas</small>
                <strong aria-live="polite">{price}</strong>
              </div>
              <button
                className="primary"
                disabled={(!ready && !failed) || !available.has(index)}
                onClick={addCoffee}
              >
                <ShoppingBag size={19} />
                {!available.has(index)
                  ? 'Tidak tersedia'
                  : editing === null
                    ? 'Tambah ke keranjang'
                    : 'Simpan perubahan'}
              </button>
            </div>
          </section>
        </main>
      )}
      {mode === 'help' && (
        <Modal close={() => setMode('edit')}>
          <h2 id="heading">Cara meracik</h2>
          <ol className="list-decimal pl-5 space-y-4">
            <li>Pilih kopi dari menu, lalu pilih biji sesuai selera.</li>
            <li>
              Atur gula, pilih panas atau dingin, dan tambahkan hingga dua shot espresso. Less Ice
              berarti lebih sedikit es dari Normal Ice.
            </li>
            <li>
              Geser gelas untuk mengubah sudut pandang. Tekan <b>Putar animasi</b> untuk melihat
              prosesnya lagi.
            </li>
            <li>
              Pilih <b>Tambah ke keranjang</b>. Atur jumlah gelas atau pilih <b>Tambah kopi lain</b>.
              Tekan <b>Bayar simulasi</b> untuk melihat ringkasan pesanan.
            </li>
          </ol>
        </Modal>
      )}
      {(mode === 'checkout' || mode === 'card') && (
        <Modal
          close={() => {
            if (!busy) setMode('edit')
          }}
        >
          <div className="eyebrow">
            {mode === 'card' ? 'Pesanan dikonfirmasi' : 'Simulasi pembayaran'}
          </div>
          <h2 id="heading">{mode === 'card' ? 'Pesananmu' : 'Keranjang'}</h2>
          {mode === 'card' && number && (
            <p className="text-center">
              Nomor antrean <b>#{String(number).padStart(4, '0')}</b>
            </p>
          )}
          {mode === 'card' && paid.count === 1 && (
            <img className="result" alt={name} src={shot || preview} />
          )}
          {mode === 'checkout' && !basket.count ? (
            <p className="text-center">Keranjang masih kosong. Pilih kopi pertamamu.</p>
          ) : (
            <Basket
              value={mode === 'card' ? paid : basket}
              busy={busy}
              edit={editCoffee}
              readOnly={mode === 'card'}
              change={(i, n) =>
                change(
                  cart.items
                    .map((row, j) => (j === i ? { ...row, quantity: n } : row))
                    .filter((row) => row.quantity > 0),
                )
              }
            />
          )}
          {mode === 'checkout' ? (
            <>
              {basket.count > 0 && (
                <>
                  <p>
                    {offline
                      ? 'Mode offline. Pesanan hanya disimulasikan di perangkat ini.'
                      : 'Simulasi tanpa biaya. Pesanan disimpan di server lokal.'}
                  </p>
                  {error && <p role="alert">{error}</p>}
                  <button className="primary" disabled={busy} onClick={confirm}>
                    {busy ? 'Menyimpan…' : 'Bayar simulasi'} <ArrowRight size={17} />
                  </button>
                </>
              )}
              <button className="secondary" disabled={busy} onClick={back}>
                <Plus size={17} />
                {basket.count ? 'Tambah kopi lain' : 'Pilih kopi'}
              </button>
            </>
          ) : (
            <button className="primary" onClick={back}>
              Racik lagi
            </button>
          )}
        </Modal>
      )}
    </>
  )
}

const Staff = lazy(() => import('./Staff'))
function Storefront() {
  const [loaded, setLoaded] = useState(offline)
  const [, redraw] = useState(0)
  useEffect(() => {
    if (offline) return
    let last = ''
    async function sync() {
      try {
        const res = await fetch('/api/menu', {
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        })
        if (!res.ok) return
        const rows = await res.json()
        const text = JSON.stringify(rows)
        if (text !== last && Array.isArray(rows) && rows.length) {
          applyMenu(rows)
          last = text
          redraw((v) => v + 1)
        }
      } catch {
      } finally {
        setLoaded(true)
      }
    }
    void sync()
    const timer = setInterval(sync, 8000)
    window.addEventListener('focus', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', sync)
    }
  }, [])
  return loaded ? <App /> : <div className="loading">Menyiapkan menu…</div>
}
const internal = !offline && /^\/(login|admin|pegawai)(\/|$)/.test(location.pathname)
createRoot(document.getElementById('root')!).render(
  internal ? (
    <Suspense fallback={<div className="loading">Sela Kopi…</div>}>
      <Staff />
    </Suspense>
  ) : (
    <Storefront />
  ),
)
