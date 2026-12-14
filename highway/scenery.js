import { blocks, car } from './models.js'

export function suburb(b, r, s, index) {
  const q = (x, ...args) => b(s * x, ...args)
  q(14, -0.06, 0, 15, 0.25, 24, 0xbfc8ca)
  q(8.8, 2.6, 0, 0.19, 5.2, 0.19, 0x635667)
  q(8.8, 5.15, 0, 1.7, 0.14, 0.15, 0x423d53)
  for (let k of [-1, 1]) {
    q(8.8 + k * 0.61, 5.44, 0, 0.16, 0.48, 0.15, 0x444459)
    for (let j = 0; j < 8; j++)
      q(8.8 + k * 0.61, 5.57 + (0.27 * Math.abs(j - 3.5)) / 4, j * 3 - 10.5, 0.04, 0.05, 3, 0x2d3c56)
    const z = k * 6,
      style = Math.floor(r() * 4)
    const roof = [0xd74c35, 0x3866a2, 0x355861, 0x953a41][style]
    const wall = [0xffe7b3, 0xfff9ea, 0xecaa8b, 0xb5e0ce][style]
    const h = style === 2 ? 3.3 : 5.6
    q(14, h / 2, z, 8, h, 8.3, wall)
    for (let j = 0; j < 8; j++) q(14, h + j * 0.32, z, 9.3 - j * 1.04, 0.35, 9.25, roof)
    q(16, h + 1.7, z - 2, 0.82, 2, 0.89, 0xa86457)
    q(10, 2.84, z, 0.65, 0.22, 8.5, roof)
    for (let i = 0; i < (h > 4 ? 2 : 1); i++) {
      for (let dz of [-2.4, 2.4]) {
        q(9.97, 1.65 + i * 2.56, z + dz, 0.18, 1.67, 2.02, 0xfff9ee)
        for (let j of [-0.42, 0.42]) q(9.83, 1.65 + i * 2.56, z + dz + j, 0.13, 1.4, 0.72, 0x4284af)
        q(9.7, 0.87 + i * 2.56, z + dz, 0.45, 0.16, 2.29, roof)
        q(14 + dz, 1.64 + i * 2.56, z + 4.17, 1.78, 1.48, 0.1, 0x437aa4)
        q(14 + dz, 1.64 + i * 2.56, z + 4.26, 0.12, 1.51, 0.1, 0xfff7dc)
      }
    }
    q(9.94, 1.17, z, 0.3, 2.36, 1.37, 0x8b513e)
    q(9.67, 1.8, z, 0.26, 0.59, 0.73, 0x7db8da)
    q(9.53, 0.19, z, 1, 0.38, 1.95, 0xffedcb)
    q(8.65, 0.88, z + 1.26, 0.2, 1.76, 0.2, 0x46394b)
    q(8.65, 1.62, z + 1.26, 0.64, 0.54, 0.76, 0xe8432a)
    q(8.318, 1.69, z + 1.26, 0.04, 0.09, 0.46, 0x432834)
    for (let j of [-1, 1]) {
      q(8.98, 0.51, z + j * 3.98, 0.65, 1, 4, 0xb1b4b4)
      q(8.98, 1.17, z + j * 3.98, 0.88, 0.82, 4, 0x6fba4d)
    }
    q(9.6, 1.55, z - 4.86, 0.44, 3.1, 0.44, 0x885041)
    for (let j = 0; j < 3; j++)
      q(
        9.6,
        2.8 + j * 0.95,
        z - 4.86,
        2.55 - j * 0.48,
        1.16,
        2.68 - j * 0.52,
        [0x33985a, 0x5cc34e, 0xa0df47][j]
      )
  }
  if (index % 2 === 1) for (let j = -7; j <= 7; j++) b(j * 0.83, 0.028, s * 1, 0.5, 0.018, 2, 0xfff9e9)
}

export function mountain(b, r, s, index) {
  const q = (x, ...args) => b(s * x, ...args)
  const cliff = (index % 6 < 3 ? 1 : -1) === s
  for (let i = 0; i < 6; i++) {
    const z = i * 4 - 10
    const height = cliff ? Math.floor(r() * 5) + 3 : 0
    for (let j = 0; j <= height; j++) {
      const color = [0x604655, 0x725665, 0x9a6a69][Math.floor(r() * 3)]
      q(12.9 + j * 0.55, j - 1, z, 10, 1.12, 4.04, j === height ? 0x596546 : color)
    }
    const x = 9 + height * 0.57 + r() * 3
    const h = 3 + r() * 6
    q(x, height + h * 0.32 - 1, z, 0.42, h * 0.66, 0.48, 0x502f43)
    for (let j = 0; j < 6; j++) {
      let w = (6 - j) * 0.095 * h
      q(
        x,
        height - 1 + h * (0.4 + j * 0.12),
        z,
        w,
        h * 0.155,
        w,
        [0x183947, 0x214952, 0x2b5551, 0x30655d, 0x417557, 0x56825d][j]
      )
    }
  }
}
export function hazard(kind) {
  if (kind === 'delivery') {
    const van = car('van', 0xfff5cf)
    van.add(
      blocks((b) => {
        b(0, 1.43, 2.18, 1.8, 1.01, 0.16, 0x14606a)
        b(0, 1.44, 2.285, 0.86, 0.71, 0.1, 0xe4a158)
        b(0, 1.62, 2.345, 0.14, 0.34, 0.03, 0xffedb5)
        for (let s of [-1, 1]) b(s * 0.71, 2.13, 1.44, 0.29, 0.19, 0.32, 0xff9e0e)
      })
    )
    return van
  }
  return blocks((b) => {
    if (kind === 'cones') {
      for (let x of [-0.87, 0, 0.87]) {
        b(x, 0.09, 0, 0.79, 0.18, 0.75, 0x252034)
        for (let j = 0; j < 7; j++)
          b(
            x,
            0.24 + j * 0.16,
            0,
            0.68 - 0.082 * j,
            0.164,
            0.68 - 0.082 * j,
            j === 2 || j === 4 ? 0xffffff : 0xff4a0c
          )
      }
    } else {
      for (let [x, z, h] of [
        [0.53, 0.42, 0.77],
        [-0.64, -0.52, 1.32],
        [0.27, -0.4, 1.92],
        [-0.53, 0.52, 0.98],
      ]) {
        for (let j = 0; j < h / 0.33; j++) {
          const size = 1.13 - 0.37 * ((j * 0.33) / h) ** 3
          b(x, 0.16 + j * 0.33, z, size, 0.34, size, [0x503e4a, 0x7a5c5b, 0x97716c, 0xac7968][j % 4])
        }
      }
    }
  })
}
