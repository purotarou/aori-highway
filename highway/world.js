import { carDebris } from './debris.js'
import { suburb, mountain, hazard } from './scenery.js'
import { curvePower, curvePhase } from './race.js'
import * as T from 'three'
import { blocks, car, barrier, random } from './models.js'
const { sin, cos, PI } = Math
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(50, 1, 0.1, 330)
const renderer = new T.WebGLRenderer({ alpha: true, antialias: false })
document.querySelector('#world').append(renderer.domElement)
const sky = document.querySelector('#sky'),
  fx = document.querySelector('#fx')
let W, H, dusk, night, menu, stage, portrait
const mirror = new T.PerspectiveCamera(24, 3.7, 0.1, 150)
const rear = document.querySelector('#rear')
const lead = { value: 0 },
  phase = { value: 0 },
  amp = { value: 0 }
const brokenSide = { value: 0 }
const asphalt = new T.MeshBasicMaterial({ vertexColors: true })
asphalt.onBeforeCompile = (s) => {
  s.uniforms.brokenSide = brokenSide
  s.uniforms.lead = lead
  s.uniforms.phase = phase
  s.uniforms.amp = amp
  s.vertexShader =
    'uniform float phase,amp,lead,brokenSide;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      `
 vec4 p=modelMatrix*instanceMatrix*vec4(transformed,1.);
 vec3 center=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
 if(abs(center.z)<3.6 && abs(center.x*brokenSide-6.92)<.18 && center.y>0.1 && center.y<0.9) p.y-=40.;
 float t=(-p.z-lead)/48.;
 if(lead>0.) t=max(0.,t);
 p.x+=amp*(sin(phase+t)-sin(phase)-t*cos(phase));
 vec4 mvPosition=viewMatrix*p;
 gl_Position=projectionMatrix*mvPosition;`
    )
}
const curveT = (d) => (lead.value > 0 ? Math.max(0, d - lead.value) : d) / 48
const bend = (d) =>
  amp.value * (sin(phase.value + curveT(d)) - sin(phase.value) - curveT(d) * cos(phase.value))
function backdrop() {
  sky.width = Math.round((420 * W) / H)
  sky.height = 420
  const w = sky.width,
    c = sky.getContext('2d'),
    r = random(743)
  const box = (x, y, a, b, f) => {
    c.fillStyle = f
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b))
  }
  const grad = c.createLinearGradient(0, 0, 0, 220)
  ;(dusk
    ? ['#60489d', '#ff8561', '#ffdf76']
    : night
      ? ['#0a1034', '#263373', '#c35a91']
      : ['#1889ed', '#4fd5ff', '#fff4c0']
  ).forEach((v, i) => grad.addColorStop(i * 0.5, v))
  c.fillStyle = grad
  c.fillRect(0, 0, w, 420)
  const sunX = w * (menu ? 0.712 : 0.6),
    sunY = dusk ? 86 : 84
  for (let i = 46; i >= 0; i -= 2) {
    let color = night ? '#a8e8ff' : '#fffed3'
    c.globalAlpha = i > 34 ? 0.075 : 1
    for (let j = -i; j <= i; j += 3) {
      const a = Math.round(Math.sqrt(i * i - j * j) / 3) * 3
      box(sunX - a, sunY + j, a * 2, 3, color)
    }
    if (i <= 34) break
  }
  for (let i = 0; i < 33; i++) {
    let x = r() * w,
      y = 8 + r() * 146,
      k = 1 + r() * 2
    if (dusk && Math.abs(x - sunX) < 103 && y > 55) y += 80
    for (let j = 0; j < 10; j++) {
      const dx = (j - 4) * 7 * k,
        h = (1 + Math.floor(r() * 4 * (1 - Math.abs(j - 5) / 6))) * 3 * k
      box(x + dx, y - h, 9 * k, h, dusk ? '#bf5973' : night ? '#232d60' : '#ecffff')
      box(x + dx, y - 2 * k, 9 * k, 2 * k, dusk ? '#ffb275' : night ? '#303569' : '#b6ecff')
    }
  }
  for (let l = 0; l < 2; l++)
    for (let x = 0; x < w; x += 4) {
      const y = Math.round((156 + l * 21 + sin(x / 52) * 11 + cos(x / 22) * 8 + r() * 4) / 4) * 4
      box(
        x,
        y,
        4,
        130,
        dusk ? ['#ed856a', '#ad5b7b'][l] : night ? ['#443874', '#352c5c'][l] : ['#92def1', '#76c4df'][l]
      )
    }
  if (dusk) {
    for (let j = 0; j < 4; j++)
      for (let x = 0; x < w; x += 4) {
        let y = 93 + j * 25 + Math.sin(x * 0.026 + j * 3) * 29 + Math.sin(x * 0.082 + j) * 8 + r() * 6
        if (j === 0) y += Math.max(0, 66 - Math.abs(x - sunX) * 0.68)
        box(x, y, 4, 300, ['#e17a68', '#aa5166', '#673c62', '#422f54'][j])
      }
    return
  }
  // Red and white lattice observation tower
  const tx = Math.round(w * (menu ? 0.81 : 0.69)),
    ty = menu ? 32 : 61
  const red = night ? '#ff7143' : '#fb4931'
  for (let i = 0; i < 59; i++) {
    const x = Math.round(1 + Math.pow(i / 58, 3) * 21),
      f = i % 12 < 6 ? red : '#fff7db'
    for (let s of [-1, 1]) box(tx + s * x - 1, ty + i * 3, 3, 3, f)
    if (i > 14) {
      box(tx - x, ty + i * 3, 2 * x, 3, i % 5 === 0 ? f : 'transparent')
      box(tx - x + Math.round(((i % 6) / 6) * x * 2), ty + i * 3, 3, 3, f)
    }
  }
  for (let i of [53, 98]) {
    let a = i === 53 ? 7 : 14
    box(tx - a, ty + i, 2 * a, 11, red)
    box(tx - a - 1, ty + i, 2 * a + 2, 4, '#ffefd9')
    box(tx - a, ty + i + 4, 2 * a, 4, '#344561')
  }
  for (let i = 0; i < w / 6; i++) {
    const x = r() * w,
      y = 135 + r() * 60,
      a = 9 + r() * 21
    box(x, y, a, 120, dusk ? '#72446b' : night ? '#232952' : '#6cafd2')
    box(x, y, a * 0.65, 120, dusk ? '#a56479' : night ? '#363263' : '#a3d9eb')
    for (let j = y + 4; j < 215; j += 6)
      box(
        x + 2,
        j,
        a * 0.5,
        2,
        dusk
          ? r() < 0.4
            ? '#ffdc84'
            : '#6d4266'
          : night
            ? r() < 0.4
              ? '#ffbf82'
              : '#7063ab'
            : '#72b7db'
      )
  }
}
function tile(index) {
  const r = random(100 + index),
    road = dusk ? 0x483852 : night ? 0x22273f : 0x58627a
  return blocks((b) => {
    for (let j = 0; j < 12; j++) {
      let z = 11 - j * 2
      b(0, -0.33, z, 14, 0.66, 2.002, road)
      for (let k = 0; k < 12; k++)
        b(
          r() * 13 - 6.5,
          0.002,
          z + (r() - 0.5) * 1.7,
          0.04 + r() * 0.21,
          0.004,
          0.13 + r() * 0.42,
          dusk ? 0x513f5d : night ? (r() < 0.5 ? 0x343c59 : 0x1b233a) : r() < 0.6 ? 0x525e74 : 0x606982
        )
      for (let s of [-1, 1]) {
        if (j % 4 < 2) b(s * 2, 0.011, z, 0.165, 0.016, 2, 0xfffef1)
        b(s * 6.03, 0.011, z, 0.16, 0.018, 2, 0xffca43)
        b(s * 6.52, 0.01, z, 0.85, 0.015, 2, j % 2 ? 0xfff6dc : 0xf45239)
        const rail = night ? 0x515774 : 0xadc1d6
        b(s * 6.95, 0.14, z, 0.32, 0.28, 2, rail)
        b(s * 6.95, 0.72, z, 0.23, 0.25, 2, rail)
        b(s * 6.94, 0.86, z, 0.24, 0.052, 2, night ? 0x929bb5 : 0xf3fcff)
        b(s * 6.93, 0.43, z, 0.16, 0.72, 0.14, 0x536381)
        if (j % 2 === 0) b(s * 6.81, 0.738, z, 0.07, 0.105, 0.32, 0xff9426)
        if (night && j % 3 === 0)
          for (let m = 0; m < 8; m++)
            b(
              s * (4.4 + r() * 1.55),
              0.012,
              z + r() * 1.9,
              0.09 + r() * 0.31,
              0.008,
              0.06 + r() * 0.2,
              dusk ? 0xb26760 : r() < 0.6 ? 0x38769e : 0x615074
            )
      }
    }
    for (const s of [-1, 1]) {
      const post = night ? 0x35395a : 0x425775
      b(s * 7.15, 3.59, -3, 0.18, 7.18, 0.22, post)
      for (let j = 0; j < 4; j++) b(s * (7.02 - j * 0.18), 7.2 + j * 0.16, -3, 0.29, 0.23, 0.22, post)
      b(s * 5.92, 7.75, -3, 1.31, 0.17, 0.35, post)
      b(s * 5.65, 7.63, -3, 0.93, 0.09, 0.32, 0xfffdd7)
      if (night) b(s * 5.66, 7.56, -3, 0.84, 0.06, 0.31, 0x83ffff)
      if (stage === 0) {
        suburb(b, r, s, index)
        continue
      }
      if (dusk) {
        mountain(b, r, s, index)
        continue
      }
      if (index % 3 === 2) {
        for (let k = 0; k < 3; k++) {
          let z = 6 - k * 3
          b(s * 6.92, 1.46, z, 0.13, 1.24, 1.35, 0xffb41b)
          for (let j = -2; j <= 2; j++)
            b(s * 6.83, 1.46 + j * 0.2, z - 0.24 + Math.abs(j) * 0.19, 0.08, 0.21, 0.4, 0x212638)
        }
      }
      for (let k = 0; k < 3; k++) {
        const x = s * (17 + r() * 20),
          z = k * 8 - 9,
          h = 4 + Math.floor(r() * 16)
        if (index === 0 || (index === 1 && s === 1)) continue
        b(
          x,
          h / 2 - 5,
          z,
          7,
          h + 10,
          7,
          dusk ? 0x613e62 : night ? 0x1c274a : [0x92bdd7, 0xcedfeb, 0x86a4c8][index % 3]
        )
        b(x, h + 0.5, z, 4, 1, 4, dusk ? 0x8c516b : night ? 0x272a4c : 0xbad3e4)
        for (let j = 0; j < h; j += 1.2) {
          for (let i = -2; i <= 2; i++) {
            let cl = dusk
              ? r() < 0.3
                ? 0xffbc68
                : 0x433250
              : night
                ? r() < 0.32
                  ? r() < 0.5
                    ? 0xffcc76
                    : 0x72e3ff
                  : 0x343e68
                : 0x537ca4
            b(x + i * 1.25, j, z + 3.51, 0.93, 0.57, 0.032, cl)
            b(x - 3.51 * s, j, z + i * 1.25, 0.032, 0.57, 0.93, cl)
          }
        }
      }
    }
  }, asphalt)
}
let tiles = []
const player = car('sport', 0xff311c),
  target = car('taxi', 0xffbd09),
  cop = car('police', 0xf9fcff)
const railParts = new T.Group()
const fragmentRandom = random(72)
const beam = new T.BoxGeometry(0.62, 0.16, 0.25)
const metal = new T.MeshBasicMaterial({ color: 0xbddaf4 })
const reflector = new T.MeshBasicMaterial({ color: 0xff9012 })
for (let i = 0; i < 38; i++) {
  const fragment = new T.Mesh(beam, i % 5 ? metal : reflector)
  fragment.userData = {
    out: 1 + fragmentRandom() * 5,
    up: 3 + fragmentRandom() * 6,
    spin: fragmentRandom() * 20 - 10,
    z0: fragmentRandom() * 7 - 3.5,
  }
  railParts.add(fragment)
}
scene.add(railParts)
function breakRail(side, t) {
  brokenSide.value = side
  railParts.visible = !!side
  if (!side) return
  for (const part of railParts.children) {
    const { out, up, spin, z0 } = part.userData
    part.position.set(side * (6.95 + out * t), 0.72 + up * t - 8 * t * t, z0 * (1 + t) - t * 2)
    part.rotation.set(spin * t, spin * t * 0.7, spin * t * 1.4)
    part.scale.setScalar((part.material === metal ? 1 : 0.48) * Math.max(0, Math.min(1, (1.2 - t) * 3)))
  }
}
const debris = carDebris(player.children[0])
scene.add(player, target, cop, debris.mesh)
const pool = Array.from({ length: 12 }, (_, i) => {
  const obj =
    i % 4 === 3
      ? barrier()
      : car(['van', 'sedan', 'van'][i % 4], [0x62c5e6, 0xf4f7ff, 0x9560e5, 0xf69032, 0x48d2a0][i % 5])
  scene.add(obj)
  return obj
})
const specials = {}
for (let kind of ['rock', 'cones', 'delivery']) {
  specials[kind] = Array.from({ length: 5 }, () => hazard(kind))
  scene.add(...specials[kind])
}
const sign = new T.Group()
sign.add(
  blocks((b) => {
    for (const x of [-7.26, 7.26]) b(x, 3.81, 0, 0.27, 7.62, 0.35, 0x526a84)
    b(0, 7.37, 0, 14.52, 0.29, 0.36, 0x526a84)
    b(0, 5.46, 0, 14.52, 0.18, 0.24, 0x526a84)
    for (let x = -6; x <= 6; x++) b(x, 6.41, 0, 0.09, 1.91, 0.13, 0x819ab1)
    b(0, 6.46, 0.23, 8.2, 2.64, 0.21, 0x192e4c)
  })
)
const board = document.createElement('canvas')
board.width = 640
board.height = 200
const texture = new T.CanvasTexture(board)
const face = new T.Mesh(new T.PlaneGeometry(8.12, 2.52), new T.MeshBasicMaterial({ map: texture }))
face.position.set(0, 6.46, 0.35)
sign.add(face)
scene.add(sign)
function drawSign() {
  const c = board.getContext('2d')
  c.fillStyle = '#008567'
  c.fillRect(0, 0, 640, 200)
  c.strokeStyle = 'white'
  c.lineWidth = 5
  c.strokeRect(8, 8, 624, 184)
  c.fillStyle = 'white'
  c.font = '900 68px sans-serif'
  c.fillText(['住 宅 街', '山　 道', '封 鎖 区'][stage], 185, 92)
  c.font = 'bold 31px sans-serif'
  c.fillText(['SAKURA TOWN', 'SUNSET PASS', 'LOCKDOWN'][stage], 188, 145)
  c.fillStyle = '#154aa2'
  c.beginPath()
  c.arc(98, 99, 61, 0, PI * 2)
  c.fill()
  c.stroke()
  c.fillStyle = 'white'
  c.font = 'bold 65px sans-serif'
  c.fillText('0' + (stage + 1), 62, 122)
  c.lineWidth = 16
  c.beginPath()
  c.moveTo(545, 158)
  c.lineTo(545, 48)
  c.moveTo(500, 96)
  c.lineTo(545, 48)
  c.lineTo(590, 96)
  c.stroke()
  texture.needsUpdate = true
}
export function configure(level, title) {
  let changed = stage !== level
  stage = level
  night = level === 2
  dusk = level === 1
  menu = title
  if (changed) {
    for (let t of tiles) {
      scene.remove(t)
      t.dispose()
    }
    tiles = Array.from({ length: 10 }, (_, i) => tile(i))
    scene.add(...tiles)
    scene.fog = new T.Fog(
      dusk ? 0xe78b7c : night ? 0x393969 : 0xbce8fa,
      night ? 33 : 45,
      night ? 176 : 208
    )
    drawSign()
  }
  resize()
}
export function resize() {
  W = innerWidth
  H = innerHeight
  portrait = W / H < 1.05
  renderer.setSize(W, H)
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, 1850 / W))
  fx.width = W
  fx.height = H
  camera.aspect = W / H
  camera.fov = menu ? 44 : portrait ? 69 : 56
  camera.setViewOffset(
    W,
    H,
    menu && !portrait ? -W * 0.064 : 0,
    H * (menu ? (portrait ? -0.13 : 0.046) : portrait ? 0.139 : 0.181),
    W,
    H
  )
  camera.updateProjectionMatrix()
  backdrop()
}
function place(obj, x, d, yaw = 0) {
  obj.visible = true
  obj.position.set(x + bend(d), 0, -d)
  obj.rotation.y = yaw - Math.atan((amp.value * (cos(phase.value + curveT(d)) - cos(phase.value))) / 48)
}
const finish = blocks((b) => {
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 4; j++)
      b(i * 0.45 - 6.075, 0.045, (j - 1.5) * 0.45, 0.45, 0.025, 0.45, (i + j) % 2 ? 0xfafafa : 0x101837)
  for (let s of [-1, 1])
    for (let j = 0; j < 12; j++)
      b(6.65 * s, 0.25 + 0.5 * j, 0, 0.42, 0.5, 0.51, j % 2 ? 0xffce18 : 0x19233b)
  for (let i = 0; i < 31; i++)
    for (let j = 0; j < 3; j++)
      b(i * 0.44 - 6.6, 5.65 + j * 0.44, 0, 0.44, 0.44, 0.51, (i + j) % 2 ? 0xffffff : 0x132247)
})
const shine = blocks((b) => {
  for (let s of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const width = 0.54 + i * 0.13
      b(s * 0.86, 0.029, -2.6 - i * 0.51, width, 0.01, 0.51, 0xfff9db)
    }
})
const shadow = blocks((b) => b(0, 0.048, 0, 2.62, 0.02, 4.9, 0x111227))
for (let o of [shine, shadow]) {
  o.material = o.material.clone()
  o.material.transparent = true
  o.material.depthWrite = false
}
shadow.material.opacity = 0.43
scene.add(finish, shine, shadow)
const arrow = document.querySelector('#marker'),
  v = new T.Vector3()
export function render(g, t) {
  const dist = menu ? 0 : g.s
  const speedEffect = menu || !g.time ? 0 : Math.max(0, Math.min(1, (g.speed - 21) / 42))
  const shake = !menu && g.impact ? Math.max(0, 1 - (g.anim || 0) * 3) : 0
  camera.fov = menu ? 44 : (portrait ? 69 : 56) + speedEffect * 10
  camera.updateProjectionMatrix()
  lead.value = menu ? 0 : Math.max(0, 99 - dist)
  phase.value = menu ? 1.2 : curvePhase(dist)
  amp.value = menu ? 5 : curvePower(stage)
  tiles.forEach((tile, i) => {
    tile.position.z = 24 - ((24 - (dist % 240) + i * 24 + 240) % 240)
  })
  for (let o of pool) o.visible = false
  cop.visible = false
  for (const group of Object.values(specials)) for (const obj of group) obj.visible = false
  let dx = menu ? (portrait ? 0.28 : Math.min(2.4, (W / H) * 2.85 - 2.95)) : g.x
  breakRail(!menu && g.anim && g.end === 'コースアウト！' ? Math.sign(dx) : 0, g?.anim || 0)
  debris.mesh.visible = false
  place(player, dx, 0, menu ? 0.24 : -Math.tanh(g.lateral / 16) * 0.36)
  player.rotation.z = menu ? 0 : -Math.tanh(g.lateral / 16) * 0.11
  player.position.y = 0.008 * sin(t * 33)
  finish.visible = false
  place(shadow, dx, 0, player.rotation.y)
  shine.visible = false
  if (menu) {
    camera.position.set(0, portrait ? 2.56 : 2.37, portrait ? 13.9 : 8.57)
    place(target, 0, 11)
    place(pool[0], -4, 16)
    place(pool[1], 4, 25)
    place(pool[6], -4, 42)
    place(sign, 0, 31)
  } else {
    camera.position.set(g.x * (portrait ? 0.87 : 0.59), portrait ? 6.2 : 5.95, portrait ? 14.2 : 11.9)
    camera.position.x += sin(t * 92) * 0.34 * shake
    camera.position.y += cos(t * 77) * (0.06 * speedEffect + 0.26 * shake)
    place(target, g.tx, g.gap)
    place(sign, 0, 91 - ((dist + 10) % 310) + ((dist + 10) % 310 > 110 ? 310 : 0))
    sign.position.y = 3.6
    if (g.goal - dist < 170) place(finish, 0, g.goal - dist)
    if (night || g.flash > 0) {
      place(shine, g.x, 0, -Math.tanh(g.lateral / 16) * 0.36)
      shine.material.opacity = (night ? 0.1 : 0) + g.flash * 2.5
    }
    const crash = g.anim || 0
    if (crash && g.end === 'コースアウト！') {
      player.position.x += Math.sign(dx) * crash * 6
      player.position.y += crash * (6 - 18 * crash)
      player.rotation.z -= Math.sign(dx) * crash * 4
      shadow.visible = false
    } else if (g.impact && g.anim !== undefined) {
      player.visible = false
      shadow.visible = false
      shine.visible = false
      debris.mesh.position.copy(player.position)
      debris.mesh.rotation.y = player.rotation.y
      debris.mesh.visible = true
      debris.update(crash)
    }
    let used = new Set()
    for (let o of g.cars) {
      if (o.d > 205 || o.d < -9) continue
      if (specials[o.kind]) {
        const model = specials[o.kind].find((obj) => !obj.visible)
        if (model) place(model, o.x, o.d)
        continue
      }
      let i =
        o.slot ??
        pool.findIndex((_, i) => !used.has(i) && (o.kind === 'work' ? i % 4 === 3 : i % 4 !== 3))
      if (i < 0) continue
      o.slot = i
      used.add(i)
      place(pool[i], o.x, o.d, o.kind === 'wrong' ? PI : 0)
    }
    if (stage === 2) place(cop, g.x * 0.84, -5.5 - g.police * 0.42)
  }
  camera.lookAt(camera.position.x, camera.position.y, 0)
  renderer.render(scene, camera)
  if (!menu && stage === 2) {
    const rect = rear.getBoundingClientRect()
    renderer.setScissorTest(true)
    renderer.setScissor(rect.x, H - rect.bottom, rect.width, rect.height)
    renderer.setViewport(rect.x, H - rect.bottom, rect.width, rect.height)
    renderer.setClearColor((t * 5) % 2 < 1 ? 0x76305b : 0x244478, 1)
    mirror.position.set(g.x * 0.84, 1.77, 2.6)
    mirror.lookAt(g.x * 0.84, 1.13, 12)
    mirror.aspect = rect.width / rect.height
    mirror.updateProjectionMatrix()
    player.visible = false
    renderer.render(scene, mirror)
    renderer.setScissorTest(false)
    renderer.setClearColor(0, 0)
    renderer.setViewport(0, 0, W, H)
  }
  v.copy(target.position)
  v.y = 2.28
  v.project(camera)
  arrow.style.left = (v.x + 1) * 50 + '%'
  arrow.style.top = (1 - v.y) * 50 + '%'
  arrow.hidden = !menu && g.gap > 65
  const c = fx.getContext('2d')
  c.clearRect(0, 0, W, H)
  if (night) {
    c.fillStyle = 'rgba(175,226,255,.48)'
    for (let i = 0; i < W * 0.34; i++) {
      let y = ((i * 487.55 + t * (530 + (i % 8) * 76)) % (H + 50)) - 25,
        x = (i * 173.6 - y * 0.29) % W
      for (let j = 0; j < 4; j++) c.fillRect(x - j, y + j * 3, 1.4, 3)
    }
  }
  if (!menu) {
    if (stage === 2) {
      const l = c.createLinearGradient(0, H, 0, H * 0.68)
      l.addColorStop(
        0,
        ((t * 5) % 2 < 1 ? 'rgba(255,20,55,' : 'rgba(25,96,255,') +
          (0.19 + 0.52 * (1 - g.police / 50)) +
          ')'
      )
      l.addColorStop(1, 'transparent')
      c.fillStyle = l
      c.fillRect(0, H * 0.68, W, H * 0.32)
    }
    if (g.boost > 0 && !g.anim) {
      for (let s of [-1, 1])
        for (let i = 0; i < 8; i++) {
          const a = (t * 4 + i * 0.125) % 1
          v.set(g.x + s * 0.77 - Math.tanh(g.lateral / 16) * 0.84, 0.23 + a * 0.28, 2.55 + a * 1.5)
          v.project(camera)
          c.fillStyle = i % 2 ? '#ffb115' : '#fff392'
          const size = (1 - a) * H * 0.018
          c.fillRect(((1 + v.x) * W) / 2 - size / 2, ((1 - v.y) * H) / 2, size, size)
        }
    }
    if (g.impact && g.anim !== undefined) {
      const burst = Math.min(1, g.anim / 0.32)
      v.copy(player.position)
      v.y += 0.55
      v.project(camera)
      const x = ((1 + v.x) * W) / 2,
        y = ((1 - v.y) * H) / 2
      c.globalAlpha = 1 - burst
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4,
          reach = H * (0.04 + burst * (0.06 + (i % 4) * 0.045))
        c.strokeStyle = i % 2 ? '#fff4ab' : '#ff6323'
        c.lineWidth = 2 + (i % 3)
        c.beginPath()
        c.moveTo(x + cos(a) * reach * 0.62, y + sin(a) * reach * 0.62)
        c.lineTo(x + cos(a) * reach, y + sin(a) * reach)
        c.stroke()
      }
      c.globalAlpha = 1
    }
    if (g.flash > 0) {
      c.fillStyle = 'rgba(255,252,208,' + g.flash + ')'
      c.fillRect(0, 0, W, H)
    }
    if (speedEffect > 0 && !g.end) {
      const centerX = W * 0.5,
        centerY = H * 0.4
      for (let i = 0; i < 48; i++) {
        const angle = i * 2.4,
          r = 0.25 + ((g.s * 0.031 + i * 0.371) % 1) * 0.43
        const edge = Math.min(1, (r - 0.25) * 8)
        const width = W * cos(angle),
          height = H * sin(angle)
        const tail = r - (0.024 + speedEffect * 0.09) * (1 + (i % 4) * 0.12) * edge
        c.strokeStyle = i % 5 ? '#e5f7ff' : '#ffe4a0'
        c.lineWidth = (1 + (i % 3) * 0.44) * (1 + speedEffect * 0.44)
        c.globalAlpha = speedEffect * edge * (0.16 + (i % 4) * 0.14)
        c.beginPath()
        c.moveTo(centerX + width * tail, centerY + height * tail)
        c.lineTo(centerX + width * r, centerY + height * r)
        c.stroke()
      }
      c.globalAlpha = 1
    }
  }
}
