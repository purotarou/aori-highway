import * as T from 'three'
import { random } from './models.js'

export function carDebris(body) {
  const rng = random(631)
  const mesh = new T.InstancedMesh(body.geometry, body.material, body.count * 2)
  const matrix = new T.Matrix4()
  const color = new T.Color()
  const pose = new T.Object3D()
  const pieces = []
  for (let i = 0; i < body.count; i++) {
    body.getMatrixAt(i, matrix)
    matrix.decompose(pose.position, pose.quaternion, pose.scale)
    body.getColorAt(i, color)
    const axis = pose.scale.z > pose.scale.x ? 'z' : 'x'
    const slices = pose.scale[axis] > 1 ? 2 : 1
    pose.scale[axis] /= slices
    for (let j = 0; j < slices; j++) {
      const origin = pose.position.clone()
      origin[axis] += (j - (slices - 1) / 2) * pose.scale[axis]
      mesh.setColorAt(pieces.length, color)
      pieces.push({
        origin,
        size: pose.scale.clone(),
        velocity: new T.Vector3(origin.x * 3.5 + (rng() - 0.5) * 9, 3 + rng() * 6, -4 - rng() * 9),
        spin: new T.Vector3((rng() - 0.5) * 24, (rng() - 0.5) * 24, (rng() - 0.5) * 24),
      })
    }
  }
  mesh.count = pieces.length
  mesh.frustumCulled = false
  const update = (t) => {
    const gravity = 18
    const shrink = Math.min(1, Math.max(0.04, (1.24 - t) / 0.38))
    pieces.forEach(({ origin, size, velocity, spin }, i) => {
      const floor = Math.min(size.y, 0.22) * 0.5
      const hit =
        (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * gravity * Math.max(0, origin.y - floor))) / gravity
      const bounce = Math.max(0, t - hit)
      const rebound = (gravity * hit - velocity.y) * 0.35
      const y =
        bounce > 0
          ? Math.max(floor, floor + rebound * bounce - (gravity * bounce ** 2) / 2)
          : origin.y + velocity.y * t - (gravity * t ** 2) / 2
      const travel = t - bounce * 0.2
      pose.position.set(origin.x + velocity.x * travel, y, origin.z + velocity.z * travel)
      pose.rotation.set(spin.x * t, spin.y * t, spin.z * t)
      pose.scale.copy(size).multiplyScalar(shrink)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}
