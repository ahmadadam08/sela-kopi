import { additions, iceCount, stagger, fallTime, sugarDelay, sugarDuration } from './addons'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { useLayoutEffect, useMemo, useRef, Suspense, type MutableRefObject } from 'react'
import {
  Group,
  Mesh,
  Vector3,
  Vector2,
  LatheGeometry,
  PerspectiveCamera,
  CanvasTexture,
  PlaneGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  CylinderGeometry,
  Quaternion,
} from 'three'
import { gsap } from 'gsap'
import cups from './cups.json'
import { type Mix, presets } from './recipe'
import { finishes } from './finish'

import type { Cue } from './sound'
export type Action = 'brew' | 'ice' | 'extra' | 'sugar' | 'reveal' | 'still'
export type View = {
  play?: (kind: Cue, duration?: number) => void
  turn: number
  tilt: number
  draw?: () => void
  photo?: () => string
}
type Props = {
  mix: Mix
  bean: number
  action: Action
  serial: number
  view: MutableRefObject<View>
  stage: (title: string) => void
  ready: () => void
  done: () => void
}

function groundTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, '#441904')
  g.addColorStop(0.45, '#66290998')
  g.addColorStop(0.75, '#8f49122e')
  g.addColorStop(1, '#a4612100')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return new CanvasTexture(c)
}

export function studio(nodes: Record<string, unknown>, id: keyof typeof cups) {
  const { radius, height, foot, curve, plate, handle } = cups[id]
  const lift = plate ? 0.09 : 0
  const span = Math.max(radius, plate * 0.77)
  const framing = Math.max(height / 2.14, span * 0.85, 0.83)

  const finish = finishes()
  const set = new Group()
  function part(name: string, material: typeof finish.glass) {
    const mesh = new Mesh((nodes[name] as Mesh).geometry, material)
    set.add(mesh)
    return mesh
  }
  finish.uniforms.styleId.value = {
    Espresso: 1,
    Doppio: 1,
    Americano: 1,
    Macchiato: 2,
    Cappuccino: 3,
    FlatWhite: 4,
    Piccolo: 0,
    Latte: 0,
  }[id]
  finish.uniforms.shape.value.set(radius, height, foot, curve)
  function layer(material: typeof finish.liquid, foam: boolean) {
    const points = [
      new Vector2(0, 0),
      ...Array.from({ length: 33 }, (_, i) => new Vector2(1, (i / 32) ** 2 * (foam ? 0.93 : 1))),
    ]
    if (foam) points.push(new Vector2(0.99, 0.97), new Vector2(0.94, 0.99))
    points.push(new Vector2(0, 1))
    const obj = new Mesh(new LatheGeometry(points, 96), material)
    obj.position.y = lift + 0.13
    obj.frustumCulled = false
    set.add(obj)
    return obj
  }
  const coffee = layer(finish.liquid, false),
    cap = layer(finish.foam, true)
  if (plate) part('Saucer', finish.porcelain).scale.set(plate, 1, plate)
  else finish.porcelain.dispose()
  const glass = part(id, finish.glass),
    pitcher = part('Pitcher', finish.steel)
  const addon = additions(set, finish.steel, finish.ice, finish.uniforms.drops.value)
  glass.renderOrder = 5
  glass.position.y = lift
  glass.rotation.y = 0.22
  const spout = (nodes.Spout as Group).position.clone()
  const stream = new Mesh(
    new CylinderGeometry(1, 0.78, 1, 24),
    id === 'Americano'
      ? finish.water
      : new MeshStandardMaterial({ color: '#ffeed4', roughness: 0.3 }),
  )
  set.add(stream)
  // A portafilter with one or two outlets, depending on the order.
  const groupHead = new Group()
  function steel(top: number, bottom: number, length: number, y: number, x = 0) {
    const part = new Mesh(new CylinderGeometry(top, bottom, length, 48), finish.steel)
    part.position.set(x, y, 0)
    groupHead.add(part)
  }
  steel(0.73, 0.73, 1.5, 1.23)
  steel(0.76, 0.76, 0.105, 0.5)
  steel(0.67, 0.62, 0.21, 0.32)
  steel(0.62, 0.38, 0.105, 0.17)
  const jets = [-1, 1].map((side) => {
    const jet = new Mesh(
      new CylinderGeometry(0.035, 0.018, 1, 16),
      new MeshStandardMaterial({ color: '#a84812', roughness: 0.23 }),
    )
    const nozzle = new Mesh(new CylinderGeometry(0.096, 0.058, 0.18, 24), finish.steel)
    nozzle.position.y = 0.065
    groupHead.add(nozzle)
    set.add(jet)
    return { jet, nozzle, side }
  })
  set.add(groupHead)
  const water = id === 'Americano'
  if (!water) finish.water.dispose()
  const tex = groundTexture(),
    plane = new PlaneGeometry()
  function shadow(x: number, z: number, width: number, height: number, opacity: number) {
    const ground = new Mesh(
      plane,
      new MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.scale.set(width * span, height * span, 1)
    ground.position.set(x, -0.004, z)
    set.add(ground)
  }
  shadow(0.5, -0.03, 4.75, 2.82, 0.55)
  shadow(0, 0, 2.95, 2.84, 0.99)
  shadow(0, 0, 3.3, 2.48, 0.48)
  shadow(0.98, -0.15, 4.2, 1.68, 0.3)
  for (const [x, z, turn, tilt, size] of [
    [-1.22, 0.58, 0.8, 0.03, 1.16],
    [-1.58, 0.27, -0.55, 0.42, 0.95],
    [-1.35, 0.02, 0.43, 2.6, 1.03],
    [1.16, 0.96, -1.21, 0.28, 1.15],
    [1.53, 0.65, 0.9, 2.78, 1.06],
  ]) {
    const bean = part('Bean', finish.bean)
    bean.scale.setScalar(size)
    const offset = plate ? plate / 1.07 : radius
    bean.position.set(x * offset, 0.09 * size, z * offset)
    bean.rotation.set(0.29, turn, tilt, 'YXZ')
    shadow(x * offset + 0.04, z * offset, 0.64 / span, 0.52 / span, 0.92)
  }
  const up = new Vector3(0, 1, 0),
    diff = new Vector3(),
    tip = new Vector3(),
    end = new Vector3()
  const q = new Quaternion(),
    axis = new Vector3(0, 0, 1)
  const anim = {
    extract: 0,
    machine: 0,
    twin: 0,
    draw: 1,
    overhead: 0,
    swing: 0,
    jug: 0,
    dropClock: -1,
    from: 0,
    spoon: 0,
    sugarClock: -1,
    dose: 0,
    sweet: 0,
    shot: 0,
    strength: 0,
    ice: 0,
    level: 0,
    head: 0,
    milk: 0,
    wide: 0,
    near: 0,
    flow: 0,
    t: 0,
    orbit: 0,
    tilt: 0,
  }
  function render(camera: PerspectiveCamera, view: View, bean: number) {
    const { level, head, milk, wide, near, flow, t, orbit, tilt } = anim
    const top = lift + 0.13 + level + head
    finish.uniforms.fill.value.set(level, head, 0, 0)
    const surface = radius * (foot + (1 - foot) * (level / (height - 0.157)) ** curve) - 0.055
    addon.drop(top, surface, anim.ice, anim.from, anim.dropClock)
    addon.sugar(top, height + lift, anim.spoon, anim.sugarClock, anim.dose)
    const u = finish.uniforms
    coffee.visible = cap.visible = level > 0.0001
    groupHead.visible = anim.machine > 0.001
    groupHead.position.y = height + lift + 0.88 + (1 - anim.machine) * 3.7
    for (const { jet, nozzle, side } of jets) {
      nozzle.visible = side < 0 || anim.twin === 1
      nozzle.position.x = side * 0.156 * anim.twin
      jet.visible = nozzle.visible && anim.extract > 0.001
      if (!jet.visible) continue
      const length = groupHead.position.y - top
      const width = anim.extract * (1 + 0.08 * Math.sin(34 * t + side))
      jet.scale.set(width, length, width)
      jet.position.set(nozzle.position.x, top + length * 0.5, 0)
    }
    const painting = anim.draw > 0
    const tulip = id === 'Latte' || id === 'Piccolo'
    const x =
      painting && tulip ? 0.21 * Math.sin(anim.draw * 28) * Math.sin(Math.PI * anim.draw) : 0
    const z = tulip ? (0.68 - 1.38 * anim.draw) * Math.min(1, anim.draw * 10) : 0
    u.impact.value.set(x, flow ? z : 0, anim.extract, anim.draw)
    u.dose.value = anim.sweet
    u.shot.value = anim.shot
    u.strength.value = anim.strength
    u.dilution.value = water ? Math.max(0, level / height - 0.16) : 0
    u.froth.value = (head * 4.8) / height
    u.milk.value = milk
    u.time.value = t
    u.flow.value = water ? 0 : flow
    u.waterFlow.value = water ? flow : 0
    u.roast.value = [0, 1, -1][bean]
    const yaw = view.turn * (1 - wide) + orbit + anim.swing
    const angle =
      0.43 + view.tilt * (1 - wide) + anim.overhead * 0.74 + near * 0.16 + 0.14 * Math.sin(orbit)
    const normalDistance =
      (8.6 * (framing + (1 - framing) * wide) +
        wide * 7.45 -
        near * (0.34 + wide * 10.05) +
        Math.abs(view.tilt) * 2 +
        1.52 * Math.abs(Math.sin(orbit))) *
      Math.max(1, (plate ? 1.5 : 1.34) / camera.aspect)
    const normalFocus =
      (height * 0.46 + lift - 0.07 * plate) * (1 - wide) +
      wide * (2.31 + near * (Math.max(1.3, top) - 2.31))
    const focus = normalFocus + (top - normalFocus) * anim.overhead
    const dist =
      normalDistance +
      (radius * 6.9 * Math.max(1, 1.14 / camera.aspect) - normalDistance) * anim.overhead
    camera.position.set(
      Math.sin(yaw) * Math.cos(angle) * dist,
      focus + Math.sin(angle) * dist,
      Math.cos(yaw) * Math.cos(angle) * dist,
    )
    camera.lookAt(handle * 0.18 * Math.cos(yaw) * (1 - wide), focus, 0)
    pitcher.visible = anim.jug > 0.001
    stream.visible = flow > 0.001
    if (pitcher.visible) {
      // Anchor the pitcher at its Blender spout, independent of its tilt.
      tip.set(
        0.19 + x * surface + 4.6 * (1 - anim.jug),
        height + lift + 1.13 - 0.68 * anim.overhead + 1.7 * (1 - anim.jug),
        z * surface - 0.02,
      )
      q.setFromAxisAngle(axis, tilt)
      pitcher.quaternion.copy(q)
      pitcher.scale.setScalar(0.74)
      pitcher.position.copy(tip).sub(diff.copy(spout).multiplyScalar(0.74).applyQuaternion(q))
      end.set(x * surface, top - 0.007, z * surface)
      diff.subVectors(tip, end)
      stream.position.lerpVectors(tip, end, 0.5)
      const width = (water ? 0.059 : id === 'Macchiato' ? 0.074 : 0.045) * flow
      stream.scale.set(width, diff.length(), width)
      stream.quaternion.setFromUnitVectors(up, diff.normalize())
    }
  }
  function dispose() {
    groupHead.children.forEach((obj) => (obj as Mesh).geometry.dispose())
    jets.forEach(({ jet }) => jet.geometry.dispose())
    const materials = new Set(set.children.filter((o) => o instanceof Mesh).map((o) => o.material))
    materials.forEach((material) => material.dispose())
    addon.dispose()
    coffee.geometry.dispose()
    cap.geometry.dispose()
    tex.dispose()
    plane.dispose()
    stream.geometry.dispose()
    finish.art.dispose()
  }
  return { set, anim, render, dispose }
}

export function contentsFor(mix: Mix, shots = mix.shot, ice = mix.ice) {
  const recipe = presets.find((r) => r.cup === mix.cup)!
  const { height } = cups[mix.cup]
  const total = shots * 30 + mix.water + mix.milk
  const strength = shots - recipe.shot
  const depth = (height - 0.157) * (0.81 + 0.048 * strength + iceCount(ice) * 0.007)
  const head = depth * (mix.foam ? mix.foam / (total + mix.foam) : 0.044)
  return { level: depth - head, head, milk: mix.milk / total, strength }
}

function DrinkSet({ mix, bean, action, serial, view, ready, done, stage }: Props) {
  const [base, collection] = useLoader(GLTFLoader, ['/kopi.glb', '/cups.glb'])
  const model = useMemo(
    () => studio({ ...base.nodes, ...collection.nodes }, mix.cup),
    [base, collection, mix.cup],
  )
  const { gl, camera, scene, invalidate } = useThree()

  const current = useRef({ bean, done, stage })
  current.current = { bean, done, stage }
  const previous = useRef(mix)
  const slowFrames = useRef(0)
  useFrame((state, delta) => {
    // Ignore idle gaps between renders. Lower pixel density only on sustained slow frames.
    slowFrames.current = delta > 1 / 28 && delta < 0.3 ? slowFrames.current + 1 : 0
    if (slowFrames.current >= 8 && state.viewport.dpr > 1) {
      state.setDpr(Math.max(1, state.viewport.dpr - 0.4))
      slowFrames.current = 0
    }
    model.render(camera as PerspectiveCamera, view.current, current.current.bean)
  })
  useLayoutEffect(() => {
    const api = view.current
    api.draw = invalidate
    api.photo = () => {
      Object.assign(model.anim, { orbit: 0, near: 0, wide: 0, flow: 0 })
      const portrait = (camera as PerspectiveCamera).clone()
      portrait.zoom = cups[mix.cup].plate ? 0.66 : 0.8
      portrait.updateProjectionMatrix()
      model.render(portrait, { turn: 0, tilt: 0 }, current.current.bean)
      gl.render(scene, portrait)
      const src = gl.domElement,
        size = Math.min(src.width, src.height)
      const crop = document.createElement('canvas')
      crop.width = crop.height = Math.min(size, 1000)
      const ctx = crop.getContext('2d')!
      ctx.drawImage(
        src,
        (src.width - size) / 2,
        (src.height - size) / 2,
        size,
        size,
        0,
        0,
        crop.width,
        crop.height,
      )
      const edge = ctx.createLinearGradient(0, 0, crop.width, 0)
      for (const [at, alpha] of [
        [0, 0],
        [0.062, 1],
        [0.938, 1],
        [1, 0],
      ]) {
        edge.addColorStop(at, 'rgba(0,0,0,' + alpha + ')')
      }
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, crop.width, crop.height)
      invalidate()
      return crop.toDataURL()
    }
    ready()
    return () => {
      model.dispose()
      delete api.photo
      delete api.draw
    }
  }, [model])
  useLayoutEffect(() => {
    const announce = (label: string) => current.current.stage(label)
    const a = model.anim
    const before = previous.current
    previous.current = mix
    const recipe = presets.find((r) => r.cup === mix.cup)!
    const contents = (shots: number, ice: number) => contentsFor(mix, shots, ice)
    const target = {
      extract: 0,
      machine: 0,
      twin: mix.shot > 1 ? 1 : 0,
      draw: 1,
      overhead: 0,
      swing: 0,
      jug: 0,
      ice: iceCount(mix.ice),
      dropClock: -1,
      from: 0,
      spoon: 0,
      sugarClock: -1,
      dose: mix.sugar,
      sweet: 0,
      shot: 0,
      ...contents(mix.shot, mix.ice),
      wide: 0,
      near: 0,
      tilt: 0,
      flow: 0,
      t: 0,
      orbit: 0,
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const complete = () => {
      Object.assign(a, target)
      invalidate()
      announce('')
      if (action === 'reveal') current.current.done()
    }
    if (reduced || action === 'still') {
      complete()
      return
    }
    const tl = gsap.timeline({
      onUpdate: invalidate,
      onComplete: complete,
      defaults: { ease: 'power2.inOut' },
    })
    function cue(kind: Cue, at: number, duration?: number) {
      tl.call(() => view.current.play?.(kind, duration), [], at)
    }
    function dropIce(start: number, from: number) {
      for (let i = from; i < target.ice; i++) cue('ice', start + fallTime + (i - from) * stagger)
      const duration = fallTime + (target.ice - from - 1) * stagger + 0.88
      const showIce = () => announce('Tambahkan es')
      if (action === 'ice') showIce()
      else tl.call(showIce, [], start)
      tl.set(a, { ice: target.ice, dropClock: 0, from }, start)
        .to(a, { dropClock: duration, duration, ease: 'none' }, start)
        .to(a, { ...contents(mix.shot, mix.ice), duration: duration - fallTime }, start + fallTime)
      return start + duration
    }
    function sugar(start: number) {
      const duration = mix.sugar === 1 ? 1.15 : 1.58
      cue('sugar', start + 0.54 + sugarDelay, sugarDuration(mix.sugar))
      const showSugar = () => announce(mix.sugar === 1 ? 'Sedikit gula' : 'Tuang gula')
      if (start === 0) showSugar()
      else tl.call(showSugar, [], start)
      tl.to(a, { spoon: 1, wide: 0.39, duration: 0.54 }, start)
        .set(a, { sugarClock: 0 }, start + 0.54)
        .to(a, { sugarClock: duration, duration, ease: 'none' }, start + 0.54)
        .to(a, { sweet: 1, duration: 0.28 }, start + 1)
        .to(a, { spoon: 0, duration: 0.51 }, start + 0.54 + duration)
        .to(a, { sweet: 0, duration: 0.61 }, start + 0.54 + duration)
      return start + duration + 1.15
    }
    function addShot(start: number, shots = mix.shot, ice = mix.ice) {
      cue('espresso', start + 0.52, 1.42)
      const showShot = () => announce('Extra shot')
      if (start === 0) showShot()
      else tl.call(showShot, [], start)
      tl.set(a, { twin: 0 }, start)
        .to(a, { wide: 0.32, machine: 1, duration: 0.54 }, start)
        .to(a, { extract: 1, duration: 0.16 }, start + 0.52)
        .to(a, { shot: 1, duration: 0.46 }, start + 0.61)
        .to(a, { ...contents(shots, ice), duration: 1.28, ease: 'sine.inOut' }, start + 0.62)
        .to(a, { extract: 0, duration: 0.2 }, start + 1.74)
        .to(a, { machine: 0, duration: 0.49 }, start + 1.95)
        .to(a, { shot: 0, duration: 0.76 }, start + 1.96)
      return start + 2.72
    }
    if (action === 'brew') {
      const base = contents(recipe.shot, 0)
      const { head } = base
      const total = recipe.shot * 30 + mix.milk + mix.water
      view.current.turn = view.current.tilt = 0
      const id = mix.cup
      const water = !!mix.water
      const foamOnly = id === 'Macchiato'
      const black = !mix.foam && !water
      const espresso = (base.level * recipe.shot * 30) / total
      const seconds = 1.32 + 0.24 * recipe.shot
      const cut = seconds + 0.56
      cue('espresso', 0.5, cut - 0.5)
      Object.assign(a, target, {
        twin: recipe.shot > 1 ? 1 : 0,
        strength: 0,
        level: 0,
        head: 0.001,
        milk: 0,
        ice: 0,
        draw: 0,
        swing: -0.31,
      })
      announce(recipe.shot === 1 ? 'Espresso' : recipe.shot + ' shot espresso')
      tl.to(a, { machine: 1, wide: 0.31, duration: 0.55 }, 0)
        .to(a, { extract: 1, duration: 0.14 }, 0.5)
        .to(
          a,
          { level: espresso, head: black ? head : 0.023, duration: seconds, ease: 'sine.inOut' },
          0.56,
        )
        .to(a, { swing: 0.18, duration: cut, ease: 'sine.inOut' }, 0)
        .to(a, { extract: 0, duration: 0.2 }, cut - 0.18)
        .to(a, { machine: 0, duration: 0.45 }, cut)
      let finish = cut + 0.4
      if (black) {
        tl.call(() => announce('Crema'), [], cut).to(
          a,
          { overhead: 0.63, wide: 0.12, duration: 0.86 },
          cut,
        )
        finish = cut + 1.25
      } else {
        const start = cut + 0.83
        const milkTime = water ? 2 : foamOnly ? 0 : id === 'Piccolo' ? 1 : 1.56
        const artTime = water ? 0 : id === 'Latte' ? 2.25 : id === 'Cappuccino' ? 1.6 : 1.26
        const artStart = start + milkTime
        const stop = artStart + artTime
        cue(water ? 'water' : 'milk', start, stop - start)
        tl.call(
          () => announce(water ? 'Tuang air' : foamOnly ? 'Busa susu' : 'Tuang susu'),
          [],
          cut + 0.36,
        )
          .to(a, { wide: 1, jug: 1, duration: 0.81 }, cut + 0.08)
          .to(a, { tilt: 1.15, duration: 0.54 }, cut + 0.35)
          .to(a, { flow: 1, duration: 0.18 }, start)
          .to(a, { near: 0.91, swing: -0.21, duration: 1.26 }, start + 0.18)
        if (milkTime)
          tl.to(
            a,
            {
              level: base.level,
              milk: base.milk,
              head: water ? head : 0.026,
              duration: milkTime,
              ease: 'sine.inOut',
            },
            start + 0.04,
          )
        if (!water) {
          const label = foamOnly
            ? 'Busa susu'
            : id === 'FlatWhite'
              ? 'Motif hati'
              : id === 'Cappuccino'
                ? 'Busa tebal'
                : id === 'Piccolo'
                  ? 'Microfoam'
                  : 'Latte art'
          tl.call(() => announce(label), [], artStart)
            .to(a, { overhead: foamOnly ? 0.62 : 1, swing: 0, duration: 0.94 }, artStart - 0.34)
            .to(a, { head, draw: 1, duration: artTime, ease: 'sine.inOut' }, artStart)
        }
        tl.to(a, { flow: 0, duration: 0.2 }, stop - 0.15).to(
          a,
          { tilt: 0, jug: 0, duration: 0.59 },
          stop,
        )
        finish = stop + 0.66
      }
      if (mix.sugar || mix.ice || target.strength) {
        tl.to(a, { wide: 0.36, near: 0, overhead: 0, swing: 0, duration: 0.7 }, finish)
        finish += 0.7
      }
      for (let n = recipe.shot + 1; n <= mix.shot; n++) finish = addShot(finish, n, 0)
      if (mix.sugar) finish = sugar(finish)
      if (mix.ice) finish = dropIce(finish, 0)
      tl.call(() => announce('Siap disajikan'), [], finish)
        .to(a, { t: finish, duration: finish, ease: 'none' }, 0)
        .to(a, { wide: 0, near: 0, overhead: 0, swing: 0, duration: 1.04 }, finish)
    } else if (action === 'reveal') {
      Object.assign(a, target)
      view.current.turn = 0
      view.current.tilt = 0
      tl.to(a, { orbit: Math.PI * 2, duration: 3.5, ease: 'power1.inOut' }, 0).to(
        a,
        { near: 0.68, duration: 1.75, yoyo: true, repeat: 1 },
        0,
      )
    } else {
      Object.assign(a, target, contents(before.shot, before.ice), { ice: iceCount(before.ice) })
      let finish = 0

      if (action === 'ice' && target.ice > a.ice) {
        tl.to(a, { wide: 0.37, duration: 0.44 }, 0)
        finish = dropIce(0.25, a.ice)
      } else if (action === 'extra' && mix.shot > before.shot) {
        finish = addShot(0)
      } else if (action === 'sugar' && mix.sugar) {
        finish = sugar(0)
      } else {
        announce(
          action === 'ice' ? 'Sesuaikan es' : action === 'extra' ? 'Kurangi shot' : 'Tanpa gula',
        )
        tl.to(a, { ...target, duration: 0.64 }, 0).to(
          a,
          { sweet: 0.7, duration: 0.28, yoyo: true, repeat: 1 },
          0,
        )
        finish = 0.64
      }
      tl.to(a, { t: finish, duration: finish, ease: 'none' }, 0).to(
        a,
        { wide: 0, duration: 0.55 },
        finish,
      )
    }
    return () => {
      tl.kill()
    }
  }, [serial, model])
  return <primitive object={model.set} />
}

export default function Coffee(props: Props) {
  return (
    <Canvas
      camera={{ fov: 22, near: 0.1, far: 60 }}
      dpr={[1, 1.8]}
      frameloop="demand"
      gl={{ alpha: true, antialias: true }}
      fallback={<span>WebGL tidak tersedia</span>}
    >
      <ambientLight intensity={1.8} />
      <directionalLight position={[-4, 6, 3]} intensity={2.2} />
      <Suspense fallback={null}>
        <DrinkSet {...props} />
      </Suspense>
    </Canvas>
  )
}
