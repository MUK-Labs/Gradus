// Local, offline conversion of the Sheet Sage release. No network or audio access.
import { createReadStream, writeFileSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { harmony, prepare, pack } from '../src/music.mjs'

const major = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const minor = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']
const scales = { '2,2,1,2,2,2': 'major', '2,1,2,2,1,2': 'minor' }
const names = {
  major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7'],
  minor: [
    'i',
    'ii°',
    'III',
    'iv',
    'v',
    'V',
    'VI',
    'VII',
    'vii°',
    'i7',
    'iiø7',
    'IIImaj7',
    'iv7',
    'v7',
    'V7',
    'VImaj7',
    'VII7',
    'vii°7',
  ],
}
const tables = new Map()
const signature = (pc, intervals) => pc + ':' + intervals.join(',')
function labels(key, mode) {
  if (tables.has(key)) return tables.get(key)
  const map = new Map()
  for (const rn of names[mode]) {
    const { pcs } = harmony(key, rn)
    const intervals = pcs.slice(1).map((pc, i) => (pc - pcs[i] + 12) % 12)
    const inversions = pcs.length === 4 ? ['7', '6/5', '4/3', '4/2'] : ['', '6', '6/4']
    map.set(
      signature(pcs[0], intervals),
      inversions.map((f) => rn.replace(/7$/, '') + f),
    )
  }
  tables.set(key, map)
  return map
}
const title = (slug) => slug.replaceAll('-', ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase())

export function convert(record) {
  const { annotations: a, hooktheory: h, alignment } = record
  if (!a?.harmony?.length || a.keys?.length !== 1 || a.keys[0].beat !== 0 || !h?.id) return
  const { tonic_pitch_class: pc, scale_degree_intervals: intervals } = a.keys[0]
  const mode = scales[intervals.join(',')]
  if (!mode || !Number.isInteger(pc) || pc < 0 || pc > 11) return
  const key = (mode === 'major' ? major : minor)[pc] + ' ' + mode
  const table = labels(key, mode)
  const events = []
  const start = a.harmony[0].onset
  let next = start
  for (const chord of a.harmony.slice(0, 8)) {
    const { onset, offset, root_pitch_class: root, root_position_intervals: steps, inversion } = chord
    if (onset !== next || offset - onset < 0.125 || offset - onset > 16 || !Array.isArray(steps)) break
    const roman = table.get(signature(root, steps))?.[inversion]
    if (!roman) break
    events.push({ roman, beats: offset - onset })
    next = offset
  }
  if (events.length < 4 || new Set(events.map((e) => e.roman)).size < 2) return
  const timing = alignment?.refined || alignment?.user
  const estimate =
    timing?.times?.length > 1
      ? Math.round((60 * (timing.beats.at(-1) - timing.beats[0])) / (timing.times.at(-1) - timing.times[0]))
      : 0
  const bpm = estimate >= 30 && estimate <= 240 ? estimate : 90
  if (((next - start) * 60) / bpm > 60) return
  return prepare({
    id: 'ht-' + h.id,
    composer: title(h.artist),
    title: title(h.song),
    period: 'HookTheory',
    key,
    bpm,
    work: 'TheoryTab · ' + h.id,
    level: events.some((e) => /\d/.test(e.roman)) ? 2 : 1,
    events,
    explanation:
      'Listen for the bass line in ' +
      key +
      '. The roots of these chords are ' +
      events.map((e) => harmony(key, e.roman).names[0]).join(' – ') +
      '.',
    source: {
      name: 'Sheet Sage · HookTheory · CC BY-NC-SA 3.0',
      url: 'https://github.com/chrisdonahue/sheetsage#hooktheory-dataset',
      id: h.id,
      annotators: h.annotators,
      urls: h.urls,
      startBeat: start,
      endBeat: next,
      license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
      changes: 'Selected chord window, relative analysis, average tempo and piano reduction.',
    },
  })
}

// Keep existing IDs and opening selections stable. For other entries, try
// later runs within a single local key. Never jump over a rest or modulation.
export function findWindow(record) {
  const opening = convert(record)
  if (opening) return opening
  const { annotations: a } = record
  if (!a?.harmony?.length || !a.keys?.length) return
  const runs = []
  for (let i = 0; i < a.keys.length; i++) {
    const key = a.keys[i]
    if (!scales[key.scale_degree_intervals.join(',')]) continue
    const end = a.keys[i + 1]?.beat ?? Infinity
    const chords = a.harmony.filter((c) => c.onset >= key.beat && c.offset <= end)
    for (let start = 0; start + 4 <= chords.length; start++) {
      const window = convert({
        ...record,
        annotations: { keys: [{ ...key, beat: 0 }], harmony: chords.slice(start, start + 8) },
      })
      if (!window) continue
      if (window.events.length === 8) return window
      runs.push(window)
    }
  }
  return runs.sort((a, b) => b.events.length - a.events.length)[0]
}

// Walk the top-level object in chunks. The complete file expands to ~309 MB.
// Quoted braces, escape sequences and records spanning chunks are significant.
export async function* records(stream) {
  let quote = false,
    escape = false,
    depth = 0,
    partial = ''
  stream.setEncoding('utf8')
  for await (const chunk of stream) {
    let start = depth >= 2 ? 0 : -1
    for (let i = 0; i < chunk.length; i++) {
      const c = chunk[i]
      if (escape) {
        escape = false
        continue
      }
      if (quote && c === '\\') {
        escape = true
        continue
      }
      if (c === '"') {
        quote = !quote
        continue
      }
      if (quote) continue
      if (c === '{' && ++depth === 2) start = i
      if (c === '}' && --depth === 1) {
        yield JSON.parse(partial + chunk.slice(start, i + 1))
        start = -1
        partial = ''
      }
    }
    if (start >= 0) partial += chunk.slice(start)
  }
  if (depth || quote) throw Error('Incomplete JSON input')
}

async function main() {
  const [file, dest, limit = '20', id] = process.argv.slice(2)
  if (!file || !dest || !Number.isInteger(+limit) || +limit < 1 || +limit > 500)
    throw Error('Usage: node tools/hooktheory.mjs INPUT.json[.gz] OUTPUT.json [1–500] [TheoryTab-ID]')
  const input = createReadStream(file)
  const stream = file.endsWith('.gz') ? input.pipe(createGunzip()) : input
  const pieces = []
  let scanned = 0
  try {
    for await (const record of records(stream)) {
      scanned++
      if (id && record.hooktheory?.id !== id) continue
      const piece = findWindow(record)
      if (piece) pieces.push(piece)
      if (id || pieces.length === +limit) break
    }
  } finally {
    input.destroy()
  }
  if (!pieces.length) throw Error('No supported excerpts in selection')
  writeFileSync(dest, JSON.stringify(pack(pieces), null, 2) + '\n', { flag: 'wx' })
  console.log(
    'Converted ' +
      pieces.length +
      ' of ' +
      scanned +
      ' inspected entries. Adapted Sheet Sage data is CC BY-NC-SA 3.0.',
  )
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
