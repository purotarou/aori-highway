export function createAudio() {
  let ctx,
    loops,
    motor,
    sirenG,
    siren,
    lfo,
    noiseBuf,
    muted = true
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

  const tone = (type, f, t, d, v = 0.12, f2 = f) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f2, t + d)
    g.gain.setValueAtTime(v, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + d)
    o.connect(g).connect(ctx.destination)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
    o.start(t)
    o.stop(t + d + 0.02)
  }
  const noise = (t, d, v, cutoff) => {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain()
    s.buffer = noiseBuf
    f.type = 'lowpass'
    f.frequency.setValueAtTime(cutoff, t)
    f.frequency.exponentialRampToValueAtTime(100, t + d)
    g.gain.setValueAtTime(v, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + d)
    s.connect(f).connect(g).connect(ctx.destination)
    s.onended = () => {
      s.disconnect()
      f.disconnect()
      g.disconnect()
    }
    s.start(t)
    s.stop(t + d)
  }
  const seq = (type, notes, t, step, dur, v) =>
    notes.forEach((n, i) => tone(type, n, t + i * step, dur, v))

  const SFX = {
    horn: (t) => {
      tone('square', 392, t, 0.12, 0.1, 440)
      tone('square', 262, t + 0.15, 0.35, 0.1, 196)
    },
    flash: (t) => tone('sawtooth', 500, t, 0.14, 0.08, 2000),
    bonus: (t) => seq('square', [660, 880, 1320], t, 0.07, 0.12, 0.08),
    crash: (t) => {
      noise(t, 0.6, 0.35, 3000)
      tone('sine', 160, t, 0.5, 0.3, 40)
    },
    finish: (t) => {
      seq('square', [523, 659, 784, 1047], t, 0.14, 0.2, 0.09)
      tone('triangle', 1047, t + 0.56, 0.7, 0.12)
    },
    go: (t) => {
      tone('square', 440, t, 0.15, 0.1)
      tone('square', 440, t + 0.4, 0.15, 0.1)
      tone('square', 880, t + 0.8, 0.4, 0.1)
    },
  }

  return {
    unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return
        ctx = new AC()
        loops = ctx.createGain()
        loops.gain.value = 0
        loops.connect(ctx.destination)
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const d = noiseBuf.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        // motor: saw + square sub-octave through a lowpass, retro putter
        const mf = ctx.createBiquadFilter(),
          mg = ctx.createGain()
        mf.type = 'lowpass'
        mg.gain.value = 0.08
        motor = [ctx.createOscillator(), ctx.createOscillator(), mf, mg]
        motor[0].type = 'sawtooth'
        motor[1].type = 'square'
        motor[0].connect(mf)
        motor[1].connect(mf)
        mf.connect(mg).connect(loops)
        // siren: triangle swept by a sine LFO
        siren = ctx.createOscillator()
        siren.type = 'triangle'
        siren.frequency.value = 800
        lfo = ctx.createOscillator()
        lfo.frequency.value = 1
        const depth = ctx.createGain()
        depth.gain.value = 260
        sirenG = ctx.createGain()
        sirenG.gain.value = 0
        lfo.connect(depth).connect(siren.frequency)
        siren.connect(sirenG).connect(loops)
        ;[motor[0], motor[1], siren, lfo].forEach((o) => o.start())
      }
      if (ctx.state === 'suspended') ctx.resume()
    },
    update(kmh, police) {
      if (!ctx) return
      const t = ctx.currentTime,
        s = clamp(kmh || 0, 0, 260),
        p = clamp(police || 0, 0, 1)
      if (muted) {
        muted = false
        loops.gain.setTargetAtTime(1, t, 0.08)
      }
      const f = 36 + s * 0.85
      motor[0].frequency.setTargetAtTime(f, t, 0.06)
      motor[1].frequency.setTargetAtTime(f / 2, t, 0.06)
      motor[2].frequency.setTargetAtTime(250 + s * 7, t, 0.08)
      motor[3].gain.setTargetAtTime(0.05 + (s / 260) * 0.05, t, 0.1)
      sirenG.gain.setTargetAtTime(p * p * 0.09, t, 0.1)
      lfo.frequency.setTargetAtTime(0.8 + p * 1.6, t, 0.2)
    },
    reward(combo, major) {
      if (!ctx) return
      const base = 392 * 2 ** ([0, 0, 2, 4, 5, 7, 9, 11, 12, 14][combo] / 12)
      const t = ctx.currentTime
      if (!major) {
        tone('sine', base * 2, t, 0.09, 0.055, base * 2.25)
        return
      }
      seq('triangle', [base, base * 1.25, base * 1.5, base * 2], t, 0.048, 0.23, 0.18)
      tone('sine', base * 3, t + 0.14, 0.32, 0.065)
    },
    beep(name) {
      if (!ctx || !SFX[name]) return
      if (ctx.state === 'suspended') ctx.resume()
      SFX[name](ctx.currentTime + 0.01)
    },
    stop() {
      if (!ctx || muted) return
      muted = true
      loops.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
    },
  }
}
