import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
  type ShaderMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const iceCount = (setting: number) => [0, 2, 5][setting]
export const stagger = 0.18
export const fallTime = 0.52
export const sugarDelay = 0.14
export const sugarDuration = (dose: number) => (dose === 1 ? 0.52 : 0.95)

export function additions(
  set: Group,
  steel: ShaderMaterial,
  ice: ShaderMaterial,
  ripples: Vector3[],
) {
  const cube = new RoundedBoxGeometry(0.46, 0.42, 0.44, 4, 0.072)
  const cubes = [0, 2, 1, 3, 4].map((index) => {
    const piece = new Mesh(cube, ice)
    set.add(piece)
    return { piece, angle: (index * Math.PI * 2) / 5 }
  })
  const spoon = new Group()
  const bowl = new Mesh(
    new SphereGeometry(1, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    steel,
  )
  bowl.scale.set(0.37, 0.113, 0.25)
  bowl.position.x = 0.37
  const stem = new Mesh(new RoundedBoxGeometry(2.15, 0.045, 0.145, 3, 0.02), steel)
  stem.position.set(1.77, -0.008, 0)
  spoon.add(bowl, stem)
  set.add(spoon)
  const grains = new InstancedMesh(
    new BoxGeometry(),
    new MeshStandardMaterial({ color: '#ffedce', roughness: 0.45 }),
    260,
  )
  grains.frustumCulled = false
  set.add(grains)
  const particle = new Object3D()
  function sugar(top: number, rim: number, approach: number, clock: number, dose: number) {
    grains.visible = spoon.visible = approach > 0
    if (!spoon.visible) return
    const travel = 0.38
    const tip = rim + 0.63 + (1 - approach) * 2
    spoon.position.set(0.04 + 3.5 * (1 - approach), tip, 0)
    spoon.rotation.x = -0.26
    spoon.rotation.z = 0.08 + 0.68 * Math.min(1, Math.max(0, clock * 5)) * approach
    grains.count = 0
    const count = dose === 1 ? 110 : 260
    for (let i = 0; i < count; i++) {
      const phase = (clock - sugarDelay - (i / count) * sugarDuration(dose)) / travel
      if (phase < 0 || phase >= 1) continue
      const spread = 0.044 + 0.082 * phase
      particle.position.set(
        0.04 + Math.cos(i * 17) * spread,
        tip - (tip - top) * phase * phase,
        Math.sin(i * 43) * spread,
      )
      particle.rotation.set(i + phase * 5, i * 7, phase * 9)
      particle.scale.setScalar((0.018 + (0.011 * (i % 5)) / 4) * Math.min(1, (1 - phase) * 10))
      particle.updateMatrix()
      grains.setMatrixAt(grains.count++, particle.matrix)
    }
    grains.instanceMatrix.needsUpdate = true
  }
  function drop(top: number, radius: number, count: number, from: number, clock: number) {
    cubes.forEach(({ piece, angle }, i) => {
      const size = Math.min(1, Math.max(0, count - i))
      const elapsed = clock < 0 || i < from ? 10 : clock - (i - from) * stagger
      const age = elapsed - fallTime
      const x = 0.52 * Math.cos(angle),
        z = 0.52 * Math.sin(angle)
      ripples[i].set(x, z, age)
      piece.visible = size > 0 && elapsed >= 0
      if (!piece.visible) return
      // Accelerate until contact, then damp the rebound at the waterline.
      const fall = age < 0 ? 1 - (elapsed / fallTime) ** 2 : 0
      const bob = age < 0 ? 0 : Math.sin(age * 18) * Math.exp(-5 * age)
      const offset = fall * 0.12 + bob * 0.046
      piece.scale.setScalar(size * radius)
      piece.position.set(
        (x + offset) * radius,
        top + fall * 2.65 - radius * (0.066 + 0.235 * bob),
        (z - offset) * radius,
      )
      piece.rotation.set(
        0.29 * Math.cos(angle) + fall * 1.8 + bob * 0.41,
        angle + fall * 1.1,
        0.32 * Math.sin(angle + 1) - fall * 1.6 - bob * 0.26,
      )
    })
  }
  function dispose() {
    cube.dispose()
    stem.geometry.dispose()
    bowl.geometry.dispose()
    grains.geometry.dispose()
    grains.dispose()
  }
  return { drop, sugar, dispose }
}
