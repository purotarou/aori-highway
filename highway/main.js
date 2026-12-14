import { configure, resize, render } from './world.js'
const $ = (s) => document.querySelector(s),
  names = ['朝の住宅街', '夕暮れの山道', '深夜の封鎖区']
let stage = 0
function select(n) {
  stage = (n + 3) % 3
  $('#name').textContent = names[stage]
  $('#stageNo').textContent = 'STAGE 0' + (stage + 1)
  document.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', stage === i))
  $('#weather').innerHTML =
    stage === 1
      ? '<path fill="#ff8b38" d="M3 12V7H6V4H13V7H16V12Z"/><path fill="#ffc787" d="M1 12H21V14H1ZM4 16H19V18H4Z"/><path fill="#7ceeff" d="M10 19H13L11 23H8ZM16 19H19L17 23H14Z"/>'
      : stage
        ? '<path fill="#d6eaff" d="M2 8H5V5H9V2H15V5H18V8H22V14H2Z"/><path fill="#49d7ff" d="M6 16H9L7 21H4ZM12 16H15L13 21H10ZM18 16H21L19 21H16Z"/>'
        : '<path fill="#ffda24" d="M7 7H17V17H7ZM11 1H13V5H11ZM11 19H13V23H11ZM1 11H5V13H1ZM19 11H23V13H19ZM4 4H7V7H4ZM17 17H20V20H17ZM4 17H7V20H4ZM17 4H20V7H17Z"/>'
  configure(stage, true)
}
select(0)
$('#prev').onclick = () => select(stage - 1)
$('#next').onclick = () => select(stage + 1)
window.onresize = () => {
  resize()
  if (mode === 'end' || mode === 'pause') render(g, g.time + (g.anim || 0))
}
import { createDial } from './dial.js'
const dial = createDial($('#dial'))
import { race, step, honk, close, timeScale } from './race.js'
import { createAudio } from './audio.js'
const sound = createAudio(),
  keys = new Set()
let mode = 'menu',
  enabled = true,
  g,
  last = 0,
  elapsed = 0,
  count = 0,
  action,
  secondary
let stats = [{}, {}, {}]
try {
  stats = JSON.parse(localStorage.aoriRecordsV2 || 'null') || stats
} catch {}
function beep(name) {
  if (enabled) sound.beep(name)
}
function clear() {
  keys.clear()
  for (const [id, button] of touches) {
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id)
    button.classList.remove('active')
  }
  touches.clear()
}
function screen(home) {
  $('#modal').hidden = true
  $('#home').hidden = !home
  $('#hud').hidden = home
  $('#pause').hidden = home
  $('#records').hidden = !home
  $('#rear').hidden = stage !== 2
  configure(stage, home)
  clear()
}
function menu() {
  mode = 'menu'
  sound.stop()
  screen(true)
}
function start() {
  if (enabled) sound.unlock()
  mode = 'play'
  g = race(stage)
  $('#hud').classList.remove('impact')
  rewardId = tick = 0
  count = 2.4
  elapsed = 0
  screen(false)
  updateHud()
  render(g, 0)
}

function dialog(title, body, first, ok, second, cancel) {
  clear()
  $('#modal').hidden = false
  $('h2').textContent = title
  $('#desc').innerHTML = body
  $('#ok').textContent = first
  $('#more').hidden = !second
  $('#more').textContent = second || ''
  action = ok
  secondary = cancel || ok
}
function pause() {
  if (mode !== 'play') return
  mode = 'pause'
  sound.stop()
  dialog(
    'PAUSE',
    names[stage] + '　残り ' + Math.ceil(g.goal - g.s) + ' m',
    '走行に戻る',
    () => {
      mode = 'play'
      $('#modal').hidden = true
      elapsed = 0
    },
    'タイトルへ',
    menu
  )
}
function end() {
  mode = 'end'
  sound.stop()
  let record = stats[stage],
    won = g.end === 'FINISH!',
    points = Math.floor(g.points)
  let isBest = won && (!record.time || g.time < record.time)
  if (isBest) record.time = g.time
  record.points = Math.max(points, record.points || 0)
  try {
    localStorage.aoriRecordsV2 = JSON.stringify(stats)
  } catch {}

  dialog(
    g.end,
    'STAGE 0' +
      (stage + 1) +
      '　' +
      names[stage] +
      row('煽りスコア', points.toLocaleString() + ' pt') +
      row('走行距離', Math.min(g.goal, Math.floor(g.s)) + ' m') +
      row(isBest ? '最速記録更新！' : 'タイム', clock(g.time)),
    won && stage < 2 ? '次のステージへ' : 'もう一度',
    () => {
      if (won && stage < 2) select(stage + 1)
      start()
    },
    'タイトルへ',
    menu
  )
}
const row = (a, b) => '<div class="row">' + a + '<b>' + b + '</b></div>'
function clock(t) {
  const ms = Math.floor(t * 1000)
  return (
    String(Math.floor(ms / 60000)).padStart(2, '0') +
    ':' +
    String(Math.floor(ms / 1000) % 60).padStart(2, '0') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}
function back() {
  $('#modal').hidden = true
  mode = 'menu'
}
$('#help').onclick = () => {
  mode = 'info'
  dialog(
    '操作方法',
    '黄色い車を追って最速ゴールを狙おう！' +
      row('ハンドル', '← → ／ A D') +
      row('加速・減速', '↑ ↓ ／ W S') +
      row('煽る（1回ずつ）', 'Space ／ 煽るボタン') +
      row('一時停止', 'Esc ／ P') +
      '<p>煽ると加点＆3秒間の自動蛇行！<br>蛇行が止まると操作が戻る。<br>真後ろ18 m以内で高得点、10 m以内で倍！<br>ギリギリ回避で一瞬スローモーション。</p>衝突・転落・78 m離れると失敗。<br>雨の日は滑る！ 最後は警察も振り切れ。',
    '戻る',
    back
  )
}
$('#records').onclick = () => {
  mode = 'info'
  dialog(
    '自己ベスト',
    names
      .map((n, i) =>
        row(
          '0' + (i + 1) + '　' + n,
          (stats[i].points || 0).toLocaleString() +
            ' pt<br>' +
            (stats[i].time ? clock(stats[i].time) : '--:--.---')
        )
      )
      .join('') + '<p>最高得点 ／ 最速クリアタイム</p>',
    '戻る',
    back
  )
}
$('#start').onclick = start
$('#pause').onclick = pause
$('#ok').onclick = () => action()
$('#more').onclick = () => secondary()
$('#sound').onclick = () => {
  enabled = !enabled
  if (enabled) {
    sound.unlock()
    beep('bonus')
  } else sound.stop()
  $('#waves').setAttribute(
    'd',
    enabled ? 'M15 8Q19 12 15 16M18 4Q26 12 18 20' : 'M15 8L23 16M23 8L15 16'
  )
  $('#sound').setAttribute('aria-pressed', enabled)
}
const driveButtons = document.querySelectorAll('#touch button')
const touches = new Map()
function held(code) {
  return keys.has(code) || Array.from(touches.values()).some((button) => button.dataset.k === code)
}
function playHorn() {
  beep('horn')
  $('#horn').animate(
    [
      { opacity: 0, transform: 'scale(.65) rotate(-9deg)' },
      { opacity: 1, transform: 'scale(1.15) rotate(-9deg)', offset: 0.24 },
      { opacity: 1, transform: 'scale(1) rotate(-9deg)' },
    ],
    400
  )
}
function press(k) {
  keys.add(k)
  if (k === 'Space' && count <= 0 && honk(g)) playHorn()
}
for (const button of driveButtons) {
  button.onpointerdown = (event) => {
    if (mode !== 'play' || event.button !== 0) return
    button.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, button)
    button.classList.add('active')
    if (button.dataset.k === 'Space' && count <= 0 && honk(g)) playHorn()
  }
  const release = (event) => {
    touches.delete(event.pointerId)
    if (!Array.from(touches.values()).includes(button)) button.classList.remove('active')
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = release
}
const key = (e) =>
  ({ KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' })[e.code] || e.code
window.onkeydown = (e) => {
  const k = key(e)
  if (
    !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape', 'KeyP'].includes(k)
  )
    return
  if (k === 'Enter' && document.activeElement.matches('button:focus-visible') && mode !== 'play') return
  e.preventDefault()
  if (e.repeat) return
  if (mode === 'menu') {
    if (k === 'ArrowLeft' || k === 'ArrowRight') select(stage + (k === 'ArrowRight' ? 1 : -1))
    if (k === 'Space' || k === 'Enter') start()
  } else if (mode === 'play') {
    if (k === 'Escape' || k === 'KeyP') pause()
    else press(k)
  } else if (mode === 'ending') return
  else if (k === 'Escape') secondary()
  else if (k === 'Enter' || (mode === 'pause' && k === 'KeyP')) action()
}
window.onkeyup = (e) => keys.delete(key(e))
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
}
let rewardId = 0,
  tick = 0
function feedback() {
  const major = rewardId !== g.awards
  if (!major && tick === Math.floor(g.points / 250)) return
  rewardId = g.awards
  tick = Math.floor(g.points / 250)
  if (enabled) sound.reward(g.combo, major)
  const score = $('#score')
  score.animate(
    [
      { transform: 'scale(1)', color: 'white' },
      {
        transform: 'scale(' + (major ? 1.18 : 1.07) + ')',
        color: '#ffda19',
        borderColor: '#ffda19',
        offset: 0.2,
      },
      { transform: 'scale(1)', color: 'white' },
    ],
    major ? 330 : 170
  )
  if (!major) return
  $('#pop').animate(
    [{ scale: '.4', opacity: 0 }, { scale: '1.25', opacity: 1, offset: 0.32 }, { scale: '1' }],
    280
  )
  for (let j = 0; j < 14 + g.combo; j++) {
    const spark = document.createElement('em')
    const a = j * 2.4,
      x = Math.cos(a),
      y = Math.sin(a),
      d = 5 + Math.random() * 4
    spark.style.background = ['#ffdd12', '#fff', '#ff7334', '#52faff'][j % 4]
    score.append(spark)
    spark.animate(
      [
        { transform: 'translate(' + x * 2 + 'em,' + y + 'em)' },
        { transform: 'translate(' + x * d + 'em,' + y * d + 'em) rotate(200deg)', opacity: 0 },
      ],
      500
    ).onfinish = () => spark.remove()
  }
}
function updateHud() {
  feedback()
  $('#chain').style.width = (g.chain / 4.4) * 100 + '%'
  $('#score span').textContent = Math.floor(g.points).toLocaleString()
  $('#score b').textContent = '×' + g.combo
  $('#timer span').textContent = clock(g.time)
  $('#timer b').textContent = Math.max(0, Math.ceil(g.goal - g.s)) + ' m'
  $('#track div').style.width = Math.min(100, (g.s / g.goal) * 100) + '%'
  dial(count > 0 ? 0 : g.speed * 3.6)
  $('#weave').hidden = !g.weave
  $('#weave').textContent = '蛇行中　' + (Math.ceil(g.weave * 10) / 10).toFixed(1) + ' s'
  $('#hud').classList.toggle('slow', g.slow > 0)
  $('#slow').hidden = !g.slow
  for (const button of driveButtons) button.setAttribute('aria-disabled', g.weave ? 'true' : 'false')
  $('#speed span').textContent =
    (close(g) && !g.weave ? '煽りチャンス！' : '車間') + ' ' + Math.round(g.gap) + ' m'
  $('#rear span').textContent = 'POLICE ' + Math.ceil(g.police) + ' m'
  $('#message').textContent = count > 0 ? Math.ceil(count / 0.8) : g.time < 0.66 ? 'GO!' : ''
  $('#pop').textContent = g.life ? g.note : ''
  $('#horn').hidden = !g.weave || g.weave % 1 < 0.57
}
function loop(t) {
  requestAnimationFrame(loop)
  const dt = Math.min(0.12, (t - last) / 1000)
  last = t
  if (mode === 'menu' || mode === 'info') {
    render(null, t / 1000)
    return
  }
  if (mode === 'ending') {
    g.anim += dt
    render(g, g.time + (g.anim || 0))
    if (g.anim >= (g.impact ? 1.2 : 0.74)) end()
    return
  }
  if (mode !== 'play') return
  if (count > 0) {
    let before = count
    count = Math.max(0, count - dt)
    if (before > 0.8 && count <= 0.8) beep('go')
  } else {
    elapsed += dt
    const input = {
      gas: held('ArrowUp'),
      brake: held('ArrowDown'),
      steer: Number(held('ArrowRight')) - Number(held('ArrowLeft')),
    }
    while (elapsed >= 1 / 120 && !g.end) {
      const hornBeat = Math.ceil(g.weave)
      step(g, 1 / 120, input)
      if (!g.end && g.weave > 0 && Math.ceil(g.weave) < hornBeat) playHorn()
      elapsed -= 1 / 120
    }
    if (enabled) sound.update(g.speed * 3.6 * timeScale(g), stage === 2 ? 1 - g.police / 68 : 0)
  }
  updateHud()
  render(g, g.time + (g.anim || 0))
  if (g.end) {
    mode = 'ending'
    clear()
    g.anim = 0
    $('#hud').classList.toggle('impact', !!g.impact)
    sound.stop()
    beep(g.end === 'FINISH!' ? 'finish' : 'crash')
  }
}
requestAnimationFrame(loop)
