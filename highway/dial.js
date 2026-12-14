export function createDial(svg) {
  const NS = 'http://www.w3.org/2000/svg',
    C = 100,
    A0 = 135,
    SWEEP = 270,
    MAX = 300
  const clamp = (v) => Math.min(Math.max(v, 0), MAX)
  const ang = (v) => A0 + (clamp(v) / MAX) * SWEEP
  const pt = (r, a) => [C + r * Math.cos((a * Math.PI) / 180), C + r * Math.sin((a * Math.PI) / 180)]
  const arc = (r, a, b) => {
    const [x0, y0] = pt(r, a),
      [x1, y1] = pt(r, b)
    return `M${x0} ${y0}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}`
  }
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag)
    for (const k in attrs) e.setAttribute(k, attrs[k])
    if (text !== undefined) e.textContent = text
    svg.appendChild(e)
    return e
  }

  svg.replaceChildren()
  svg.setAttribute('viewBox', '0 0 200 200')
  svg.setAttribute('width', '165')
  svg.setAttribute('height', '165')

  el('circle', { cx: C, cy: C, r: 98, fill: '#091633', stroke: '#e8eefc', 'stroke-width': 2 })
  el('path', { d: arc(86, ang(250), ang(300)), fill: 'none', stroke: '#e5252a', 'stroke-width': 5 })

  for (let v = 0; v <= MAX; v += 10) {
    const major = v % 50 === 0,
      a = ang(v)
    const [x0, y0] = pt(major ? 68 : 74, a),
      [x1, y1] = pt(80, a)
    el('line', { x1: x0, y1: y0, x2: x1, y2: y1, stroke: '#fff', 'stroke-width': major ? 4 : 1.5 })
    if (major) {
      const [tx, ty] = pt(60, a)
      el(
        'text',
        {
          x: tx,
          y: ty - (v === 0 || v === MAX ? 7 : 0),
          fill: '#fff',
          'font-size': 13,
          'font-weight': 900,
          'font-family': 'sans-serif',
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
        },
        v
      )
    }
  }

  const glow = el('path', {
    fill: 'none',
    stroke: '#27e6ff',
    'stroke-width': 9,
    'stroke-opacity': 0.3,
    'stroke-linecap': 'round',
  })
  const bar = el('path', {
    fill: 'none',
    stroke: '#27e6ff',
    'stroke-width': 4,
    'stroke-linecap': 'round',
  })
  const needle = el('line', {
    x1: C - 12,
    y1: C,
    x2: C + 70,
    y2: C,
    stroke: '#ffd21f',
    'stroke-width': 4,
    'stroke-linecap': 'round',
  })
  el('circle', { cx: C, cy: C, r: 6, fill: '#ffd21f', stroke: '#0b1d4a', 'stroke-width': 2 })
  const num = el(
    'text',
    {
      x: C,
      y: 162,
      fill: '#fff',
      'font-size': 27,
      'font-weight': 900,
      'font-style': 'italic',
      'font-family': 'sans-serif',
      'text-anchor': 'middle',
    },
    '0'
  )
  el(
    'text',
    {
      x: C,
      y: 177,
      fill: '#9fb3e0',
      'font-size': 10,
      'font-weight': 700,
      'font-family': 'sans-serif',
      'text-anchor': 'middle',
    },
    'km/h'
  )

  return function update(kmh) {
    const v = clamp(Number(kmh) || 0),
      a = ang(v)
    needle.setAttribute('transform', `rotate(${a} ${C} ${C})`)
    const d = v > 0 ? arc(92, A0, a) : ''
    bar.setAttribute('d', d)
    glow.setAttribute('d', d)
    num.textContent = Math.round(v)
  }
}
