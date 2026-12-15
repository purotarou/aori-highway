import { scoreFile, readScoreFile, validName } from './score-file.js'
const host = 'https://aori-highway-scores.honeytomato1.chatgpt.site'
const endpoint = location.origin === host ? '/scores' : host + '/scores'
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}
const stats = read('aoriRecordsV2', [{}, {}, {}])
const id = read(
  'aoriDriver',
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
)
save('aoriDriver', id)
let myDriver = read('aoriPublicName', null)
let myName = read('aoriDisplayName', '')
const shareId = read(
  'aoriShareId',
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('')
)
save('aoriShareId', shareId)
const shared = read('aoriSharedScoresV1', [{}, {}, {}])
const exportable = read('aoriExportableScoresV1', [null, null, null])
let preferFiles = read('aoriPreferFiles', false)
const offlineName = () => myName || 'ドライバー ' + shareId.slice(0, 5).toUpperCase()
function download(run) {
  const data = scoreFile({ ...run, player: shareId, name: offlineName() })
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'aori-stage-' + (run.stage + 1) + '-' + run.points + '.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
const aliases = [
  'ハヤブサ',
  'コメット',
  'トラ',
  'サンダー',
  'ターボ',
  'オオカミ',
  'ラッコ',
  'キツネ',
  'ペンギン',
  'ヒバリ',
  'パンダ',
  'シャチ',
  'コブラ',
  'ツバメ',
  'イナズマ',
  'タヌキ',
]
const alias = (key) => aliases[parseInt(key[0], 16)] + ' ' + key.slice(1, 6).toUpperCase()
const fmt = (n) => n.toLocaleString('ja-JP')
const rank = (rows, score) => 1 + rows.filter((r) => r.points > score).length
const sortRows = (a, b) => b.points - a.points
export const best = (stage) => stats[stage].points || 0
function localRuns(stage) {
  const data = stats[stage]
  if (!data.runs) data.runs = data.points ? [{ points: data.points }] : []
  return data.runs
}
async function online(stage, run) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const options = { signal: controller.signal, credentials: 'omit', cache: 'no-store' }
    if (run) Object.assign(options, { method: 'POST', body: JSON.stringify({ ...run, id }) })
    const response = await fetch(endpoint + '?stage=' + stage, options)
    if (!response.ok) throw Error('score unavailable')
    const data = await response.json()
    if (run?.action === 'rename') {
      if (!/^[a-f0-9]{20}$/.test(data.driver) || typeof data.name !== 'string')
        throw Error('invalid name')
      myName = data.name
      myDriver = data.driver
      save('aoriDisplayName', myName)
      save('aoriPublicName', myDriver)
      return data
    }
    if (
      !Array.isArray(data.top) ||
      data.top.some((r) => !Number.isSafeInteger(r.points) || !/^[a-f0-9]{20}$/.test(r.driver))
    )
      throw Error('invalid board')
    if (run) {
      if (!Number.isSafeInteger(data.rank)) throw Error('invalid rank')
      myDriver = data.driver
      save('aoriPublicName', myDriver)
    }
    return data
  } finally {
    clearTimeout(timer)
  }
}
export function finishRun(game, changes) {
  const stage = game.stage,
    points = Math.floor(game.points)
  const record = stats[stage]
  const high = points > best(stage)
  const won = game.end === 'FINISH!'
  const fastest = won && (!record.time || game.time < record.time)
  if (fastest) record.time = game.time
  const runs = localRuns(stage)
  const place = rank(runs, points)
  runs.unshift({ points, date: Date.now() })
  runs.sort(sortRows)
  record.points = runs[0].points
  save('aoriRecordsV2', stats)
  const share = { stage, points, changes }
  if (!exportable[stage] || points >= exportable[stage].points) {
    exportable[stage] = share
    save('aoriExportableScoresV1', exportable)
  }
  return { stage, points, place, high, fastest, share, submit: () => online(stage, { points, changes }) }
}
export function showResult(game, run, name, clock) {
  const desc = document.querySelector('#desc')
  desc.innerHTML = `
 <div class="resultName">STAGE 0${run.stage + 1}　${name}</div>
 <div class="scoreBanner"><label>${run.high ? '★ NEW HIGH SCORE ★' : 'TOTAL SCORE'}</label>
 <div><strong>0</strong> <small>PT</small></div></div>
 <div class="places"><div>自己ランキング<b>${fmt(run.place)} 位</b></div><div>${preferFiles ? '友達' : 'オンライン'}<b id="onlinePlace">${preferFiles ? fmt(rank(Object.values(shared[run.stage]), run.points)) + ' 位' : '集計中…'}</b></div></div>
 <div class="summary"><div>最大コンボ<b>×${game.peak}</b></div><div>ギリギリ回避<b>${game.dodges} 回</b></div><div>距離<b>${Math.min(game.goal, Math.floor(game.s))} m</b></div></div>
 <div class="finishTime">${run.fastest ? '最速更新' : 'タイム'}　${clock(game.time)}　／　自己ベスト　${fmt(best(game.stage))} pt</div>
 <button type="button" id="exportResult">今回の記録ファイルを保存</button>`
  desc.querySelector('#exportResult').onclick = () => download(run.share)
  const display = desc.querySelector('strong'),
    start = performance.now()
  function count(now) {
    if (!display.isConnected) return
    const t = Math.min(1, (now - start) / 780)
    display.textContent = fmt(Math.round(run.points * (1 - (1 - t) ** 4)))
    if (t < 1) requestAnimationFrame(count)
  }
  requestAnimationFrame(count)
  const place = desc.querySelector('#onlinePlace')
  async function submit() {
    place.textContent = '集計中…'
    try {
      const result = await run.submit()
      place.textContent = fmt(result.rank) + ' 位'
      place.animate([{ scale: '1.3' }, { scale: '1' }], 350)
    } catch {
      const retry = document.createElement('button')
      retry.textContent = '再接続'
      retry.onclick = submit
      place.replaceChildren(document.createTextNode('利用できません'), retry)
    }
  }
  if (!preferFiles) submit()
}
export function showRanking(initial, names, clock, showOnline = false) {
  const desc = document.querySelector('#desc')
  let stage = initial,
    view = showOnline ? 2 : preferFiles ? 1 : 0
  desc.innerHTML = `<div class="stages">${names.map((n, i) => '<button data-stage="' + i + '">' + n + '</button>').join('')}</div>
 <div class="tabs"><button>自分</button><button>友達</button><button>オンライン</button></div>
 <div id="board"></div><div id="foot"></div>
 <form id="rankName" hidden>
  <label for="driverName">ランキング名</label>
  <input id="driverName" maxlength="32" autocomplete="off" required placeholder="16文字まで">
  <button type="submit">保存</button>
  <div id="nameStatus" role="status"></div>
 </form>
 <div id="scoreFiles" hidden>
  <button id="saveScore" type="button">自己ベストを書き出す</button>
  <label for="pickScore">記録を取り込む</label>
  <input type="file" id="pickScore" accept=".json,application/json" multiple>
  <div id="fileStatus" role="status"></div>
 </div>`
  const stages = desc.querySelectorAll('.stages button'),
    tabs = desc.querySelectorAll('.tabs button')
  const board = desc.querySelector('#board'),
    foot = desc.querySelector('#foot')
  const form = desc.querySelector('#rankName'),
    input = form.querySelector('input')
  const status = form.querySelector('#nameStatus'),
    submit = form.querySelector('button')
  const files = desc.querySelector('#scoreFiles')
  const fileInput = files.querySelector('input')
  const exportButton = files.querySelector('#saveScore')
  const fileStatus = files.querySelector('#fileStatus')
  exportButton.onclick = () => download(exportable[stage])
  fileInput.onchange = async () => {
    const list = Array.from(fileInput.files)
    if (!list.length) return
    fileInput.value = ''
    let accepted = 0,
      rejected = 0,
      changedStage = stage
    for (const file of list) {
      try {
        if (file.size > 140000) throw Error('Too large')
        const record = readScoreFile(await file.text())
        if (record.player === shareId) throw Error('Own record')
        const scores = shared[record.stage]
        if (!scores[record.player] || scores[record.player].points <= record.points)
          scores[record.player] = record
        changedStage = record.stage
        accepted++
      } catch {
        rejected++
      }
    }
    save('aoriSharedScoresV1', shared)
    if (view === 1) stage = changedStage
    fileStatus.textContent =
      accepted + '件を読み込みました' + (rejected ? '。取り込めなかったファイル ' + rejected + '件' : '')
    update()
  }
  input.value = myName
  form.onsubmit = async (e) => {
    e.preventDefault()
    const name = input.value.trim()
    if (!validName(name)) {
      status.textContent = '名前は1〜16文字で入力してください'
      return
    }
    myName = name
    save('aoriDisplayName', name)
    status.textContent = 'この端末に保存しました'
    if (view !== 2) {
      update()
      return
    }
    submit.disabled = true
    try {
      await online(stage, { action: 'rename', name })
      status.textContent = 'オンラインにも保存しました'
      await update()
    } catch {
      status.textContent = 'この端末に保存しました。オンライン名は接続できるときに保存できます'
    } finally {
      submit.disabled = false
    }
  }
  let generation = 0
  function selectView(index) {
    view = index
    if (index) {
      preferFiles = index === 1
      save('aoriPreferFiles', preferFiles)
    }
    update()
  }
  function paint(rows) {
    board.replaceChildren()
    if (!rows.length) {
      board.textContent = 'まだ記録がありません'
      return
    }
    for (const entry of rows.slice(0, 10)) {
      const pos = rank(rows, entry.points)
      const row = document.createElement('div')
      row.className = 'leader pos' + pos
      const isMine =
        (view === 2 && entry.driver === myDriver) || (view === 1 && entry.player === shareId)
      if (isMine) row.classList.add('mine')
      const driver =
        view !== 0
          ? (entry.name || alias(entry.driver)) + (isMine ? ' • YOU' : '')
          : entry.date
            ? new Date(entry.date).toLocaleString('ja-JP', {
                month: 'numeric',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '過去の自己ベスト'
      for (const value of [pos + '位', driver, fmt(entry.points) + ' pt']) {
        const cell = document.createElement('span')
        cell.textContent = value
        row.appendChild(cell)
      }
      board.appendChild(row)
    }
  }
  async function update() {
    const current = ++generation
    stages.forEach((btn, i) => btn.setAttribute('aria-pressed', i === stage))
    tabs.forEach((btn, i) => btn.setAttribute('aria-pressed', i === view))
    files.hidden = view !== 1
    form.hidden = view === 0
    exportButton.disabled = !exportable[stage]
    if (view === 1) {
      const rows = Object.values(shared[stage])
      const own = exportable[stage]
      if (own) rows.push({ player: shareId, points: own.points, name: offlineName() })
      paint(rows.sort(sortRows))
      foot.textContent = '友達から受け取った記録ファイルを取り込むと、この端末の順位が更新されます。'
      return
    }
    if (view === 0) {
      paint(localRuns(stage))
      foot.textContent = '最速クリア　' + (stats[stage].time ? clock(stats[stage].time) : '--:--.---')
      return
    }
    board.textContent = '集計中…'
    foot.textContent = myDriver
      ? 'あなたの名前　' + (myName || alias(myDriver))
      : '各プレイヤーの最高得点'
    try {
      const data = await online(stage)
      if (current === generation) paint(data.top)
    } catch {
      if (current !== generation) return
      board.textContent = '接続できませんでした'
      const retry = document.createElement('button')
      retry.textContent = '再接続'
      retry.onclick = update
      board.appendChild(retry)
      const friends = document.createElement('button')
      friends.textContent = '友達とファイルで比べる'
      friends.onclick = () => selectView(1)
      board.appendChild(friends)
    }
  }
  stages.forEach(
    (button, i) =>
      (button.onclick = () => {
        stage = i
        update()
      })
  )
  tabs.forEach((button, i) => (button.onclick = () => selectView(i)))
  update()
}
