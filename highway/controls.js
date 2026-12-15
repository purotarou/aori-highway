// Rebuild held inputs from the complete live touch list on every change.
// A finger sliding outside a button releases it even before it leaves the screen.
export function bindControls(active, honk) {
  const pad = document.querySelector('#touch')
  const buttons = [...pad.querySelectorAll('button')]
  const keyboard = new Set()
  const fingers = new Map()
  const pointers = new Map()
  const excluded = new Set()
  const pointButton = (p) => document.elementFromPoint(p.clientX, p.clientY)?.closest('#touch button')
  function held(key) {
    if (keyboard.has(key)) return true
    for (const inputs of [fingers, pointers]) {
      for (const button of inputs.values()) if (button?.dataset.k === key) return true
    }
    return false
  }
  function paint() {
    for (const button of buttons) button.classList.toggle('active', held(button.dataset.k))
  }
  function clear() {
    keyboard.clear()
    for (const id of fingers.keys()) excluded.add(id)
    fingers.clear()
    pointers.clear()
    paint()
  }
  function sync(event) {
    const started = event.type === 'touchstart'
    const live = new Set()
    for (const touch of event.touches) {
      const id = touch.identifier
      live.add(id)
      const origin = touch.target.closest?.('#touch button')
      if (!origin || !active()) continue
      const fresh = started && Array.from(event.changedTouches).some((t) => t.identifier === id)
      if (fresh) excluded.delete(id)
      if (excluded.has(id)) continue
      const button = pointButton(touch)
      fingers.set(id, button)
      if (fresh && button?.dataset.k === 'Space') honk()
    }
    for (const id of fingers.keys()) if (!live.has(id)) fingers.delete(id)
    for (const id of excluded) if (!live.has(id)) excluded.delete(id)
    if (event.cancelable && pad.contains(event.target)) event.preventDefault()
    paint()
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    window.addEventListener(type, sync, { capture: true, passive: false })
  }
  // iOS may present a text callout when a second finger is held down.
  for (const type of ['selectstart', 'contextmenu', 'dragstart']) {
    document.addEventListener(
      type,
      (event) => {
        if (!event.target.closest?.('input')) event.preventDefault()
      },
      true
    )
  }
  document.addEventListener('selectionchange', () => {
    if (document.activeElement?.matches('input')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) selection.removeAllRanges()
  })
  const mouseOrPen = (e) => e.pointerType !== 'touch' || !('ontouchstart' in window)
  pad.addEventListener('pointerdown', (e) => {
    if (!mouseOrPen(e) || !active() || e.button !== 0) return
    const button = pointButton(e)
    if (!button) return
    e.preventDefault()
    pointers.set(e.pointerId, button)
    pad.setPointerCapture(e.pointerId)
    if (button.dataset.k === 'Space') honk()
    paint()
  })
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!pointers.has(e.pointerId)) return
      if (e.buttons & 1) pointers.set(e.pointerId, pointButton(e))
      else pointers.delete(e.pointerId)
      paint()
    },
    true
  )
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(
      type,
      (e) => {
        if (pointers.delete(e.pointerId)) paint()
      },
      true
    )
  }
  for (const type of ['blur', 'pagehide', 'orientationchange', 'resize'])
    window.addEventListener(type, clear)
  document.addEventListener('visibilitychange', clear)
  return { held, clear, keyboard, buttons }
}
