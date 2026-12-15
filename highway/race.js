const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const lengths = [1600, 2000, 2400]
export const crossed = (d0, d1, r = 4) => Math.min(d0, d1) < r && Math.max(d0, d1) > -r
export function race(stage) {
  return {
    stage,
    s: 0,
    x: 0,
    vx: 0,
    speed: 29 + stage * 2,
    time: 0,
    tx: 0,
    gap: 16,
    pace: 31 + stage * 2,
    police: 40,
    goal: lengths[stage],
    cars: [
      { d: 15, speed: 18, x: 4, kind: 'normal', to: 0 },
      { d: 65, speed: 18, x: -4, kind: 'normal', to: 0 },
    ],
    wave: 0,
    awards: 0,
    peak: 1,
    dodges: 0,
    spawn: 0,
    points: 0,
    combo: 1,
    chain: 0,
    flash: 0,
    weave: 0,
    lateral: 0,
    slow: 0,
    note: '',
    life: 0,
    boost: 0,
    end: '',
    lane: 0,
  }
}
export const close = (g) => g.gap < 18 && Math.abs(g.tx - g.x) < 2.2
function award(g, msg, points) {
  g.awards++
  g.note = msg + '  +' + points * g.combo
  g.points += points * g.combo
  g.life = 0.78
  g.chain = 4.4
  g.combo = Math.min(9, g.combo + 1)
  g.peak = Math.max(g.peak, g.combo)
}
export function honk(g) {
  if (g.weave > 0 || g.end) return false
  g.weave = 3
  g.vx = 0
  g.flash = 0.16
  const near = close(g)
  award(
    g,
    near ? (g.gap < 10 ? '近すぎィ！' : '爆音番長！') : 'プップー！',
    near ? (g.gap < 10 ? 500 : 250) : 60
  )
  if (near) g.boost = 1.45
  return true
}
// The ends have zero lateral velocity.
export const sweep = (t) =>
  t <= 0 || t >= 3 ? 0 : 3.1 * Math.sin((5 * Math.PI * t) / 3) * Math.sin((Math.PI * t) / 3)
export const timeScale = (g) => (g.slow > 0 ? 0.38 + 0.62 * Math.max(0, 1 - g.slow / 0.25) ** 2 : 1)
export const curvePhase = (s) => Math.max(0, s - 99) / 48
export const curvePower = (stage) => [16, 20, 22][stage]
// Each wave has one safe lane for the taxi, alternating the direction of its dodge.
function spawn(g) {
  const i = g.wave++,
    stage = g.stage
  const from = g.lane
  const to = from === 0 ? [1, -1, -1, 1, 1, -1, 1][i % 7] : 0
  g.lane = to
  const series = [
    ['cones', 'delivery', 'normal', 'delivery', 'cones', 'normal'],
    ['rock', 'normal', 'rock', 'rock', 'normal', 'rock'],
    ['normal', 'work', 'wrong', 'normal', 'wrong', 'work'],
  ]
  const kind = series[stage][i % 6]
  const speed = kind === 'wrong' ? -31 : kind === 'normal' ? 17 : 0
  const eta = stage === 0 ? 4.35 : stage === 1 ? 3.75 : 3.42
  const d = g.gap + (g.pace - speed) * eta + 3
  const add = (lane) =>
    g.cars.push({ x: lane * 4, d, speed, kind, to: to * 4, passed: false, avoid: false })
  add(from)
  if ((stage === 0 && i % 4 === 3) || (stage === 1 && i % 2 === 1) || (stage === 2 && i % 2 === 1))
    add(-from - to)
  g.spawn = eta - 0.28
}
export function step(g, dt, input, rulesVersion = 5) {
  if (g.end) return
  // Only the effect duration uses wall time. The time trial follows the simulation.
  const scale = timeScale(g)
  g.slow = Math.max(0, g.slow - dt)
  dt *= scale
  const wet = g.stage === 2
  g.time += dt
  for (const k of ['chain', 'life', 'boost', 'flash', 'spawn']) g[k] = Math.max(0, g[k] - dt)
  if (!g.chain) g.combo = 1
  const pace =
    Math.min(61 + g.stage * 2, 31 + 2 * g.stage + g.time * (0.56 + g.stage * 0.042)) + (g.boost ? 3 : 0)
  g.pace += clamp(pace - g.pace, -4 * dt, 5 * dt)
  const desired = g.weave ? g.speed : input.brake ? 18 : input.gas ? g.pace + 13 : g.pace - 1.55
  g.speed += clamp(desired - g.speed, -21 * dt, 12 * dt)
  g.gap += (g.pace - g.speed) * dt
  // The arcade slipstream holds the minimum distance so the target stays ahead.
  if (g.gap < 7.2) {
    g.speed = g.pace
    g.gap = 7.2
  }
  const ds = g.speed * dt
  g.s += ds
  const steer = g.weave ? 0 : input.steer
  if (!steer) {
    if (g.weave || rulesVersion < 4) g.vx = 0
    else {
      const drag = rulesVersion === 4 ? (wet ? 13 : 19) : wet ? 11.5 : 16.5
      g.vx *= Math.exp(-dt * drag)
      if (Math.abs(g.vx) < 0.22) g.vx = 0
    }
  } else {
    // From rest, a tap bites immediately. A moving car needs to brake before reversing.
    const reversing = steer * g.vx < 0
    if (rulesVersion >= 2 && (g.vx === 0 || (rulesVersion < 4 && reversing))) {
      const launchSpeed = rulesVersion === 2 ? (wet ? 4.5 : 5.5) : wet ? 5 : 6
      g.vx = steer * launchSpeed
    }
    const maxLateralSpeed = rulesVersion <= 2 ? (wet ? 12.5 : 12) : wet ? 13.5 : 13.2
    const response = rulesVersion >= 4 && reversing ? (wet ? 19 : 24) : wet ? 6.7 : 12
    g.vx += (steer * maxLateralSpeed - g.vx) * (1 - Math.exp(-dt * response))
  }
  const prev = sweep(g.weave)
  g.weave = Math.max(0, g.weave - dt)
  if (g.weave < 1e-9) g.weave = 0
  g.lateral = g.vx + (sweep(g.weave) - prev) / dt
  g.x += g.lateral * dt
  if (Math.abs(g.x) > 6.45) g.end = 'コースアウト！'
  if (g.gap > 78) g.end = '見失った！'
  if (!g.spawn) spawn(g)
  const nearMissMargin = rulesVersion <= 2 ? 0.32 : rulesVersion <= 4 ? 0.48 : 0.6
  let dodged = false
  let lane = g.tx
  for (const o of g.cars) {
    const before = o.d
    o.d += (o.speed - g.speed) * dt
    const eta = (o.d - g.gap) / Math.max(1, g.pace - o.speed)
    if (eta < 1.72 && eta > 0) o.avoid = true
    if (o.avoid && eta > -0.22) lane = o.to
    const dx = Math.abs(g.x - o.x)
    const short = ['rock', 'cones', 'work'].includes(o.kind)
    const radius = short ? 2.75 : 4.1
    const impactWidth = short ? 2.35 : 2.08
    if (crossed(before, o.d, radius)) {
      if (dx < impactWidth) {
        g.impact = true
        g.end =
          {
            work: '工事中だって！',
            wrong: '逆走車と衝突！',
            rock: '落石に激突！',
            cones: 'コーンに激突！',
            delivery: '配送車に激突！',
          }[o.kind] || 'クラッシュ！'
      } else if (dx - impactWidth < nearMissMargin) o.tight = true
    }
    if (o.d <= -radius && !o.passed) {
      o.passed = true
      if (o.tight) dodged = true
    }
  }
  if (dodged && !g.end) {
    award(g, 'ギリギリ回避！', 250)
    g.dodges++
    g.slow = 0.75
  }
  g.cars = g.cars.filter((o) => o.d > -14)
  g.tx += clamp(lane - g.tx, -dt * 5, dt * 5)
  if (close(g)) g.points += dt * (g.gap < 10 ? 110 : 45) * g.combo
  if (g.stage === 2) {
    g.police = Math.min(50, g.police + dt * (g.speed - g.pace - 0.4 + (g.boost ? 1.7 : 0)))
    if (!g.end && g.police <= 0) g.end = '現行犯逮捕！'
  }
  if (!g.end && g.s >= g.goal) g.end = 'FINISH!'
}
