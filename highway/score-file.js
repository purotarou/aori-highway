import { race, step, honk } from './race.js'

export const legacyFormat = 'aori-highway-score-v1'
const previousFormat = 'aori-highway-score-v2'
export const scoreFormat = 'aori-highway-score-v5'
const supportedFormats = [
  legacyFormat,
  previousFormat,
  'aori-highway-score-v3',
  'aori-highway-score-v4',
  scoreFormat,
]

export function scoreFile(entry) {
  return JSON.stringify({ format: scoreFormat, ...entry })
}

export function validName(name) {
  return (
    typeof name === 'string' &&
    name.trim() === name &&
    name.length > 0 &&
    [...name].length <= 16 &&
    !/[\p{C}\p{Zl}\p{Zp}]/u.test(name)
  )
}

// Verify the score against the recorded controls before accepting a file.
export function readScoreFile(text) {
  if (text.length > 140000) throw Error('Invalid score file')
  const entry = JSON.parse(text)
  if (
    !entry ||
    !supportedFormats.includes(entry.format) ||
    !validName(entry.name) ||
    typeof entry.player !== 'string' ||
    !/^[0-9a-f]{24}$/.test(entry.player) ||
    !Number.isInteger(entry.stage) ||
    entry.stage < 0 ||
    entry.stage > 2 ||
    !Number.isSafeInteger(entry.points) ||
    entry.points < 0 ||
    !Array.isArray(entry.changes) ||
    entry.changes.length > 10000
  )
    throw Error('Invalid score file')

  const game = race(entry.stage)
  let index = 0,
    mask = 0
  for (let frame = 0; frame < 15000 && !game.end; frame++) {
    const change = entry.changes[index]
    if (change?.[0] === frame) {
      mask = change[1]
      if (!Array.isArray(change) || !Number.isInteger(mask) || mask < 0 || mask > 31)
        throw Error('Invalid controls')
      if (mask & 16) honk(game)
      index++
    }
    step(
      game,
      1 / 120,
      {
        gas: !!(mask & 1),
        brake: !!(mask & 2),
        steer: Number(!!(mask & 4)) - Number(!!(mask & 8)),
      },
      supportedFormats.indexOf(entry.format) + 1
    )
  }
  if (!game.end || index !== entry.changes.length || Math.floor(game.points) !== entry.points)
    throw Error('Invalid score')
  const { stage, player, name, points } = entry
  return { stage, player, name, points }
}
