import test from 'node:test'
import assert from 'node:assert/strict'
import { race, step, honk, crossed, sweep, timeScale } from './race.js'
test('swept impact includes tunnelling and excludes touching', () => {
  for (let [d, v, t, want] of [
    [5, -100, 0.12, true],
    [6, -20, 0.1, false],
    [-4.5, 10, 0.1, true],
  ])
    assert.equal(crossed(d, d + v * t), want)
})
const idle = { steer: 0 }
test('loss states', () => {
  for (let [init, want] of [
    [{ x: 6.46 }, 'コースアウト！'],
    [{ gap: 79 }, '見失った！'],
    [{ police: 0 }, '現行犯逮捕！'],
    ...[
      ['work', '工事中だって！'],
      ['normal', 'クラッシュ！'],
      ['wrong', '逆走車と衝突！'],
    ].map(([kind, label]) => [{ cars: [{ d: 2, x: 0, speed: 0, kind }] }, label]),
  ]) {
    const g = Object.assign(race(2), init)
    step(g, 1 / 120, idle)
    assert.equal(g.end, want)
  }
})
test('one press gives points, a three-second physical sweep and no re-trigger', () => {
  for (let [gap, score] of [
    [8, 500],
    [16, 250],
    [30, 60],
  ]) {
    const g = race(0)
    g.gap = gap
    assert.ok(honk(g))
    assert.equal(g.points, score)
    assert.equal(honk(g), false)
  }
  const g = race(0),
    control = race(0)
  g.cars = []
  control.cars = []
  honk(g)
  const samples = new Map([
    [72, 0],
    [120, -2.325],
    [180, 3.1],
    [360, 0],
  ])
  for (let i = 1; i <= 360; i++) {
    step(g, 1 / 120, idle)
    step(control, 1 / 120, idle)
    if (samples.has(i)) assert.ok(Math.abs(g.x - control.x - samples.get(i)) < 1e-6)
  }
  assert.equal(g.weave, 0)
  assert.ok(honk(g))
})
test('swerve can hit a car or go off the edge', () => {
  for (let x of [0, 5]) {
    const g = race(0)
    g.x = x
    g.cars = x ? [] : [{ x: 4, d: 20, speed: 17, kind: 'normal' }]
    honk(g)
    for (let i = 0; i < 360; i++) step(g, 1 / 120, idle)
    assert.equal(g.end, x ? 'コースアウト！' : 'クラッシュ！')
  }
})
test('slow motion requires clearing an obstacle, respects race clock and expires', () => {
  for (const [kind, x, bonus] of [
    ['normal', 1, false],
    ['normal', 2.29, true],
    ['normal', 2.35, true],
    ['normal', 2.51, true],
    ['normal', 2.67, true],
    ['normal', 2.69, false],
    ['normal', 4, false],
    ['work', 2.53, true],
    ['work', 2.63, true],
    ['work', 2.82, true],
    ['work', 2.94, true],
    ['work', 2.96, false],
  ]) {
    const g = race(0)
    g.cars = [{ x, d: kind === 'work' ? -2.6 : -3.9, speed: 0, kind }]
    step(g, 1 / 120, idle)
    if (!bonus) {
      assert.equal(g.slow, 0)
      continue
    }
    assert.equal(timeScale(g), 0.38)
    const before = g.time
    for (let i = 0; i < 91; i++) step(g, 1 / 120, idle)
    assert.equal(timeScale(g), 1)
    assert.ok(g.time - before > 0.3 && g.time - before < 0.4)
    assert.equal(g.combo, 2)
  }
})
for (let stage = 0; stage < 3; stage++)
  test('complete stage ' + (stage + 1) + ' by following taxi at 10 Hz', () => {
    const g = race(stage),
      seen = new Set()
    let steer = 0
    for (let i = 0; i < 120 * 90 && !g.end; i++) {
      if (i % 12 === 0) {
        const e = g.tx - g.x + sweep(g.weave)
        steer = Math.abs(e) < 0.38 ? 0 : Math.sign(e)
        if (g.goal - g.s < 0.4 * g.speed) honk(g)
      }
      step(g, 1 / 120, { gas: true, steer })
      for (let car of g.cars) seen.add(car.kind)
    }
    assert.equal(g.end, 'FINISH!', 'at ' + g.s + ' ' + g.end)
    assert.ok(g.combo > 1 && g.points > 4000 && g.pace > 50)
    assert.equal(seen.size, stage === 1 ? 2 : 3)
  })
test('release lets the car coast briefly, then holds its lane through every curve', () => {
  for (let stage = 0; stage < 3; stage++) {
    const g = race(stage)
    g.spawn = 100
    g.cars = []
    for (let i = 0; i < 30; i++) step(g, 1 / 120, { steer: 1 })
    const start = g.x
    const previous = structuredClone(g)
    for (let i = 0; i < 60; i++) step(g, 1 / 120, idle)
    const x = g.x
    for (let i = 0; i < 60; i++) step(previous, 1 / 120, idle, 4)
    assert.ok(x - start > (previous.x - start) * 1.1 && x - start < 1.25)
    for (let i = 0; i < 1200; i++) step(g, 1 / 120, { steer: 0, gas: true })
    assert.equal(g.x, x)
    assert.equal(g.vx, 0)
  }
})
test('all local obstacles collide with the player and prevent a bonus', () => {
  for (let kind of ['cones', 'delivery', 'rock']) {
    const g = race(0)
    g.cars = [{ x: 0, d: 2, speed: 0, kind }]
    step(g, 1 / 120, idle)
    assert.match(g.end, /激突/)
    assert.equal(g.awards, 0)
  }
})
test('swerve suppresses held controls through slow motion and restores them when it ends', () => {
  const g = race(0)
  g.cars = []
  g.spawn = 100
  g.vx = 4
  honk(g)
  const control = structuredClone(g)
  g.slow = control.slow = 0.75
  const held = { steer: 1, gas: true, brake: true }
  let frames = 0
  while (g.weave && frames++ < 600) {
    step(g, 1 / 120, held)
    step(control, 1 / 120, idle)
    assert.deepEqual(g, control)
  }
  assert.equal(g.weave, 0)
  assert.ok(frames > 360)
  step(g, 1 / 120, held)
  assert.ok(g.vx > 0)
  assert.ok(g.speed < control.speed)
})

test('a short press moves immediately and reversal first brakes lateral motion', () => {
  for (const stage of [0, 1, 2]) {
    const game = race(stage)
    const previous = race(stage)
    step(previous, 1 / 120, { steer: 1 }, 1)
    step(game, 1 / 120, { steer: 1 })
    assert.ok(game.x > 4 * previous.x)
    const oldSpeed = game.vx
    step(game, 1 / 120, { steer: -1 })
    assert.ok(game.vx > 0 && game.vx < oldSpeed)
    for (let i = 0; i < 12; i++) step(game, 1 / 120, { steer: -1 })
    assert.ok(game.vx < 0)
  }
})

test('the current controls start slightly faster than the previous version', () => {
  for (const stage of [0, 1, 2]) {
    const current = race(stage)
    const previous = race(stage)
    step(current, 1 / 120, { steer: 1 })
    step(previous, 1 / 120, { steer: 1 }, 2)
    assert.ok(current.x > previous.x * 1.07 && current.x < previous.x * 1.15)
  }
})
