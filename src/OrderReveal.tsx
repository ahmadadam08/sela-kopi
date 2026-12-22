import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gsap } from 'gsap'
import { ArrowRight } from 'lucide-react'
import { studio, contentsFor } from './Coffee'
import { iceCount } from './addons'
import { tray, type Order } from './cart'
import { customize, money } from './recipe'

type Layout = { rows: Order['rows']; cols: number; label: number }
function Glasses({ rows, cols, label, next }: Layout & { next: () => void }) {
  const [base, cups] = useLoader(GLTFLoader, ['/kopi.glb', '/cups.glb'])
  const { invalidate } = useThree()
  const clock = useRef({ progress: 0 })
  const advance = useRef(next)
  advance.current = next
  // Identical orders share geometry, materials and a single WebGL context.
  const models = useMemo(() => {
    const nodes = { ...base.nodes, ...cups.nodes }
    return new Map(
      [...new Set(rows)].map((row) => {
        const { mix } = customize(row.index, row.bean, row)
        const model = studio(nodes, mix.cup)
        Object.assign(model.anim, contentsFor(mix), { ice: iceCount(mix.ice) })
        const scene = new Scene()
        scene.add(model.set)
        return [row, { scene, model, camera: new PerspectiveCamera(22, 1, 0.1, 80) }] as const
      }),
    )
  }, [base, cups, rows])
  useLayoutEffect(() => {
    clock.current.progress = 0
    const motion = gsap.to(clock.current, {
      progress: 1,
      duration: 4.2 + rows.length * 0.22,
      ease: 'none',
      onUpdate: invalidate,
      onComplete: () => advance.current(),
    })
    return () => {
      motion.kill()
      models.forEach(({ model }) => model.dispose())
    }
  }, [models, invalidate, rows])
  useFrame(({ gl, size }) => {
    const w = size.width / cols,
      h = size.height / Math.ceil(rows.length / cols),
      height = Math.max(1, h - label)
    const auto = gl.autoClear
    gl.autoClear = false
    gl.clear()
    gl.setScissorTest(true)
    rows.forEach((row, i) => {
      const { camera, scene, model } = models.get(row)!
      const line = Math.floor(i / cols)
      const cells = Math.min(cols, rows.length - line * cols)
      const x = ((i % cols) + (cols - cells) / 2) * w
      const y = size.height - (line + 1) * h + label
      gl.setViewport(x, y, w, height)
      gl.setScissor(x, y, w, height)
      const t = Math.min(1, Math.max(0, (clock.current.progress - i * 0.035) / 0.79))
      const ease = t * t * (3 - 2 * t)
      camera.aspect = w / height
      camera.zoom = (0.69 + 0.23 * Math.min(1, t * 4)) * (1 + 0.04 * Math.sin(t * Math.PI))
      camera.updateProjectionMatrix()
      model.render(
        camera,
        {
          turn: (i % 2 ? -1 : 1) * (0.98 * (1 - ease) - 0.22 * Math.sin(Math.PI * ease)),
          tilt: 0.21 * Math.sin(Math.PI * ease),
        },
        row.bean,
      )
      gl.render(scene, camera)
    })
    gl.setScissorTest(false)
    gl.setViewport(0, 0, size.width, size.height)
    gl.autoClear = auto
  }, 1)
  return null
}

export default function OrderReveal({ paid, done }: { paid: Order; done: () => void }) {
  const [offset, setOffset] = useState(0)
  const [compact, setCompact] = useState(() => window.innerWidth < 700)
  useEffect(() => {
    const resize = () => setCompact(window.innerWidth < 700)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const capacity = compact ? 4 : 6
  const rows = useMemo(() => tray(paid, offset, capacity), [paid, offset, capacity])
  const cols = Math.min(rows.length, compact || rows.length === 4 ? 2 : 3)
  const end = offset + rows.length
  const label = compact ? 86 : 78
  const next = () => (end < paid.count ? setOffset(end) : done())
  return (
    <section className="order-reveal">
      <div className="land" />
      <div className="headline text-center">
        <div className="eyebrow">
          <span />
          Pesanan dikonfirmasi
          <span />
        </div>
        <h1>{paid.count} gelas kopi</h1>
        <div className="facts">
          {paid.rows.length} racikan · {money(paid.total)}
        </div>
      </div>
      <div className="tray">
        <Canvas dpr={[1, 1.5]} frameloop="demand" gl={{ alpha: true, antialias: true }}>
          <Suspense fallback={null}>
            <Glasses rows={rows} cols={cols} label={label} next={next} />
          </Suspense>
        </Canvas>
        <div className="tray-labels" aria-live="polite">
          {rows.map((row, i) => (
            <div
              className="cup-label"
              key={offset + i}
              style={{ width: 100 / cols + '%', height: 100 / Math.ceil(rows.length / cols) + '%' }}
            >
              <div style={{ height: label }}>
                <strong>{row.name}</strong>
                <small>
                  {row.summary[0][1]} · {row.summary[2][1]}
                </small>
                <small>
                  {row.sugar === 2 ? 'Gula normal' : row.summary[1][1]}
                  {row.extra ? ' · +' + row.extra + ' shot' : ''}
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="stage-actions flex items-center justify-center">
        {paid.count > capacity && (
          <span>
            Gelas {offset + 1}
            {end > offset + 1 ? '–' + end : ''} dari {paid.count}
          </span>
        )}
        <button className="replay" onClick={done}>
          Lewati animasi <ArrowRight size={17} />
        </button>
      </div>
    </section>
  )
}
