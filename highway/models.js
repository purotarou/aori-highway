import * as T from 'three'
const cube = new T.BoxGeometry(),
  shades = []
for (const k of [0.71, 0.9, 1.16, 0.38, 1, 0.8]) for (let i = 0; i < 4; i++) shades.push(k, k, k)
cube.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
const basic = new T.MeshBasicMaterial({ vertexColors: true })
export function blocks(build, material = basic) {
  const list = [],
    m = new T.Matrix4(),
    color = new T.Color()
  build((x, y, z, w, h, d, c) => list.push([x, y, z, w, h, d, c]))
  const obj = new T.InstancedMesh(cube, material, list.length)
  list.forEach(([x, y, z, w, h, d, c], i) => {
    obj.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z))
    obj.setColorAt(i, color.set(c))
  })
  obj.frustumCulled = false
  return obj
}
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rubber = 0x121629,
  glass = 0x163054,
  chrome = 0xb6d3ed
export function car(type, paint) {
  const sport = type === 'sport',
    police = type === 'police',
    van = type === 'van'
  const dark = new T.Color(paint).multiplyScalar(0.52),
    light = new T.Color(paint).lerp(new T.Color(0xfffbe7), 0.24)
  const g = new T.Group()
  const body = blocks((b) => {
    b(0, 0.085, 0, 2.33, 0.08, 4.4, 0x232841)
    b(0, 0.23, 0, 2.12, 0.19, 4.24, rubber)
    b(0, 0.52, 0, 2.19, 0.5, 4.48, paint)
    b(0, 0.79, 0.04, 2.12, 0.25, 4.25, paint)
    b(0, 0.92, -0.15, 2.01, 0.08, 3.88, paint)
    b(0, 0.52, 2.25, 2.22, 0.09, 0.07, dark)
    b(0, 0.41, 2.29, 2.26, 0.14, 0.17, paint)
    b(0, 0.29, 2.27, 2.22, 0.09, 0.23, rubber)
    b(0, 0.78, 2.18, 2.04, 0.29, 0.14, rubber)
    b(0, 0.81, 2.264, 0.17, 0.045, 0.03, chrome)
    b(0, 0.495, 2.34, 0.59, 0.29, 0.09, 0xfff5d3)
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 0.12
      b(x, 0.482, 2.391, 0.081, 0.126, 0.016, 0x163e49)
      b(x, 0.497, 2.401, 0.027, 0.034, 0.01, 0xfff5d3)
    }
    b(0, 0.588, 2.395, 0.23, 0.014, 0.01, 0x163e49)
    for (let side of [-1, 1]) {
      const q = (x, ...args) => b(side * x, ...args)
      q(1.09, 0.33, 0, 0.12, 0.14, 2.35, police ? rubber : dark)
      q(1.099, 0.7, 0, 0.026, 0.05, 3.45, police ? rubber : light)
      q(1.112, 0.776, 0.53, 0.04, 0.06, 0.22, rubber)
      for (let z of [-1.43, 1.43]) {
        q(1.036, 0.435, z, 0.25, 0.67, 0.87, rubber)
        q(1.04, 0.41, z, 0.26, 0.82, 0.61, rubber)
        q(1.04, 0.41, z, 0.26, 0.46, 0.935, rubber)
        q(1.18, 0.42, z, 0.035, 0.45, 0.45, 0x4a5265)
        q(1.205, 0.42, z, 0.026, 0.32, 0.32, rubber)
        for (let t of [-1, 1]) {
          q(1.22, 0.42 + 0.174 * t, z, 0.03, 0.12, 0.12, chrome)
          q(1.22, 0.42, z + 0.174 * t, 0.03, 0.12, 0.12, chrome)
        }
        q(1.222, 0.42, z, 0.03, 0.135, 0.135, chrome)
        q(1.092, 0.835, z, 0.14, 0.12, 0.83, paint)
      }
      q(1.157, 1, -0.74, 0.28, 0.11, 0.13, rubber)
      q(1.264, 1.07, -0.74, 0.235, 0.13, 0.19, paint)
      q(1.266, 1.077, -0.63, 0.174, 0.084, 0.04, glass)
      q(0.78, 0.74, -2.15, 0.49, 0.21, 0.2, 0xfffcce)
      q(0.98, 0.74, -2.19, 0.12, 0.21, 0.15, 0xffab29)
      q(0.86, 0.4, -2.25, 0.22, 0.08, 0.025, 0xfffee6)
      for (let x of [0.52, 0.855]) {
        q(x, 0.79, 2.269, 0.278, 0.209, 0.055, 0xcc0826)
        q(x, 0.79, 2.302, 0.21, 0.15, 0.025, 0xff4320)
        q(x, 0.79, 2.32, 0.107, 0.07, 0.015, 0xffbf65)
      }
      q(0.77, 0.247, 2.392, 0.273, 0.156, 0.14, chrome)
      q(0.77, 0.247, 2.47, 0.19, 0.094, 0.03, rubber)
      if (sport) {
        q(0.785, 1.093, 1.86, 0.113, 0.34, 0.19, rubber)
        q(1.085, 1.273, 1.86, 0.106, 0.218, 0.414, paint)
      }
    }
    b(0, 0.55, -2.254, 1.11, 0.22, 0.05, rubber)
    if (sport) {
      b(0, 1.215, 1.86, 2.13, 0.085, 0.356, dark)
      b(0, 1.294, 1.86, 2.13, 0.09, 0.374, paint)
    }
    const height = van ? 11 : sport ? 5 : 7
    for (let i = 0; i < height; i++) {
      let y = 1 + i * 0.09,
        front = -1.24 + i * (van ? 0.044 : 0.133),
        back = van ? 2.11 : 1.52 - i * (sport ? 0.139 : 0.102),
        w = 1.994 - i * 0.038
      b(0, y, (front + back) / 2, w, 0.095, back - front, glass)
      for (let s of [-1, 1]) {
        b(s * w * 0.484, y, front + 0.05, 0.083, 0.096, 0.174, paint)
        b(s * w * 0.484, y, back - 0.09, 0.106, 0.096, 0.21, paint)
        b(s * w * 0.5, y, 0.13, 0.04, 0.096, 0.11, rubber)
        if (i === height - 2 || i === height - 1)
          b(s * w * 0.501, y, (front + back) / 2, 0.017, 0.091, back - front - 0.31, 0x4582a1)
      }
      b(0, y, back, 0.88 * w, 0.1, 0.03, i >= height - 2 ? 0x38648c : 0x1d3756)
      if (!van) b(-0.31 + i * 0.082, y, back + 0.02, 0.176, 0.09, 0.02, 0x5988aa)
    }
    let top = 1 + height * 0.09
    b(0, top, van ? 0.66 : 0.131, van ? 1.73 : 1.8, 0.13, van ? 2.93 : sport ? 1.58 : 1.42, paint)
    if (police) {
      b(0, top + 0.1, 0, 1.39, 0.12, 0.4, rubber)
      for (let s of [-1, 1]) b(s * 0.43, top + 0.235, 0, 0.54, 0.19, 0.38, s > 0 ? 0xff1040 : 0x237bff)
    }
    if (type === 'taxi') {
      b(0, top + 0.17, 0, 0.61, 0.25, 0.32, 0xfffbd3)
      for (let i = -2; i <= 2; i++) b(i * 0.092, top + 0.17, 0.17, 0.05, 0.13, 0.02, rubber)
    }
  })
  g.add(body)
  return g
}
export function barrier() {
  return blocks((b) => {
    for (let x of [-1, 1]) {
      b(x, 0.54, 0, 0.16, 1.08, 0.2, 0x24314b)
      b(x, 0.09, 0, 0.56, 0.18, 0.8, 0xff8225)
      b(x, 1.26, 0, 0.28, 0.28, 0.28, 0xff4300)
      b(x, 1.38, 0, 0.2, 0.12, 0.2, 0xffff64)
    }
    for (let i = -6; i <= 6; i++)
      for (let j = 0; j < 3; j++)
        b(i * 0.217, 0.58 + 0.19 * j, 0, 0.218, 0.19, 0.27, (i + j + 10) % 4 < 2 ? 0xff5814 : 0xfff9de)
  })
}
