import { harmony, models } from './music.mjs'
export const riepel = ['Monte', 'Fonte', 'Ponte']

// Keep share links independent of the display language and internal IDs.
const modeNames = { chord: 'akkorde', model: 'satzmodelle' }
export function carolsEnabled(url) {
  const params = url.searchParams
  return params.get('code')?.toUpperCase() === 'XMAS' || params.get('XMAS') === ''
}

export function modeFromURL(url) {
  const value = url.searchParams.get('mode')?.trim().toLowerCase()
  return [modeNames.model, 'satzmodell', 'stazmodelle', 'patterns'].includes(value) ? 'model' : 'chord'
}

export function modeURL(url, mode) {
  const next = new URL(url)
  if (mode === 'model' || next.searchParams.has('mode')) next.searchParams.set('mode', modeNames[mode])
  return next
}

export function practiceMode(requested, pieces, first) {
  // An explicitly selected passage must have an analysis for pattern practice.
  return requested === 'model' && (first ? first.model : pieces.some((p) => p.model)) ? 'model' : 'chord'
}

const shuffle = (list) => {
  const items = [...list]
  for (let n = items.length - 1; n > 0; n--) {
    const i = Math.floor(Math.random() * (n + 1))
    ;[items[i], items[n]] = [items[n], items[i]]
  }
  return items
}

export function newStats() {
  return {
    xp: 0,
    streak: 0,
    best: 0,
    total: 0,
    correct: 0,
    skill: { chord: 0, model: 0 },
    history: [],
    mastery: {},
  }
}

export const maxLevel = { chord: 4, model: 3 }
export const skillLimit = (mode) => maxLevel[mode] * 3 - 1
export const levelFor = (stats, mode, setting) =>
  Math.min(maxLevel[mode], Number(setting) || 1 + Math.floor(stats.skill[mode] / 3))

export function gapCount(length, level) {
  if (level === 1) return 1
  if (level === 2) return Math.ceil(length / 3)
  if (level === 3) return Math.ceil((2 * length) / 3)
  return length
}

export function record(stats, result, adaptive) {
  const { id, mode, correct, hint, level, skip } = result
  const points = correct ? (level + 1) * (hint ? 5 : 10) : 0
  stats.total++
  stats.correct += +correct
  stats.xp += points
  stats.streak = correct ? stats.streak + 1 : 0
  stats.best = Math.max(stats.streak, stats.best)
  const key = mode + '-' + id
  const entry = (stats.mastery[key] ??= { right: 0, total: 0 })
  entry.total++
  entry.right += +correct
  if (adaptive && !skip) {
    const change = correct ? (hint ? 0 : 1) : -2
    stats.skill[mode] = Math.min(skillLimit(mode), Math.max(0, stats.skill[mode] + change))
  }
  stats.history = [{ ...result, points }, ...stats.history].slice(0, 50)
  return points
}

export function pick(pieces, mode, level, history, recent) {
  // Repertoire difficulty still runs from 1 to 3, even in Full analysis.
  const repertoireLevel = Math.min(level, 3)
  const all = pieces.filter((p) => mode === 'chord' || p.model)
  const eligible = all.filter((p) => p.level <= repertoireLevel)
  const candidates = eligible.length ? eligible : all
  const fresh = candidates.filter((p) => !recent.includes(p.id))
  let pool = fresh.length ? fresh : candidates.filter((p) => p.id !== recent[0] || candidates.length === 1)
  // Give unfamiliar passages a turn before repeating the last few rounds.
  if (mode === 'model') {
    const seen = new Set(history.filter((h) => h.mode === mode).slice(0, 15).map((h) => h.id))
    const unseen = pool.filter((p) => !seen.has(p.id))
    if (unseen.length) pool = unseen
  }
  const last = history.find((h) => h.mode === mode)
  const weighted = pool.flatMap((p) => {
    const missed = history.find((h) => h.id === p.id && h.mode === mode)?.correct === false
    const weight = (missed ? 2 : 1) * (p.level === repertoireLevel ? 3 : 1)
    return Array(weight).fill(p)
  })
  const priority = shuffle(weighted).find((p) => mode === 'chord' || p.model !== last?.model)
  return priority || shuffle(pool)[0]
}

const major = ['I', 'IV', 'V', 'vi', 'ii', 'iii', 'V7', 'ii6', 'I6', 'V6', 'V6/5', 'ii4/2', 'IV6', 'V4/3']
const minor = ['i', 'iv', 'V', 'VI', 'III', 'VII', 'V7', 'ii°6', 'i6', 'V6', 'V6/5', 'iiø4/2', 'iv6', 'V4/3']

function gapIndices(piece, level, first, previous) {
  const all = piece.chords.map((_, i) => i)
  const count = gapCount(all.length, level)
  if (count === all.length) return all
  const preferred = piece.targets || all.slice(1, -1)
  // Fill the author's preferred gaps first, then use the rest of the passage.
  const order = first ? preferred.slice() : shuffle(preferred)
  if (previous.length) order.sort((a, b) => Number(previous.includes(a)) - Number(previous.includes(b)))
  if (order.length < count) order.push(...shuffle(all.filter((i) => !preferred.includes(i))))
  return order.slice(0, count).sort((a, b) => a - b)
}

function chordSteps(piece, targets, level) {
  const byKey = new Map()
  return targets.map((i) => {
    const expected = piece.chords[i]
    const { key } = expected
    if (!byKey.has(key)) {
      const scale = key.endsWith('major') ? major : minor
      const pool = (level === 1 ? scale.slice(0, 7) : scale).map((roman) => harmony(key, roman))
      if (level > 1) pool.push(...piece.chords.filter((c) => c.key === key))
      byKey.set(key, pool)
    }
    const pool = shuffle(byKey.get(key))
    if (level > 1)
      pool.sort((a, b) => Number(b.names[0] === expected.names[0]) - Number(a.names[0] === expected.names[0]))
    // Keep every available notation unambiguous, even when chord names are off.
    const options = [expected]
    for (const chord of pool) {
      if (expected.function && !chord.function) continue
      if (expected.figures && !chord.figures) continue
      const duplicate = options.some(
        (c) =>
          c.name === chord.name ||
          c.roman === chord.roman ||
          (c.figures && c.figures === chord.figures) ||
          (c.function && c.function === chord.function),
      )
      if (duplicate) continue
      options.push(chord)
      if (options.length === 4) break
    }
    return { expected, answers: shuffle(options) }
  })
}

export function puzzle(piece, mode, level, notation, first = false, again, previous = [], focus = []) {
  if (mode === 'model') {
    const options = new Set([piece.model, ...focus])
    for (const name of shuffle(Object.keys(models))) {
      if (options.size >= 4) break
      options.add(name)
    }
    return {
      steps: [{ answers: shuffle(options), expected: piece.model }],
      targets: [],
      level,
      mode,
      notation,
    }
  }
  const targets = again || gapIndices(piece, level, first, previous)
  return { steps: chordSteps(piece, targets, level), targets, level, mode, notation }
}
