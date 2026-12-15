// Read the BCMH annotated **harm + four **kern spines, selecting one
// contiguous window per chorale, verified against all four sounding pitches.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { harmony, pack, prepare } from '../src/music.mjs'
const zip = process.argv[2]
const files = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f.includes('/annotated/') && f.endsWith('.krn'))
const keyOf = (s) =>
  s[0].toUpperCase() + s.slice(1).replace('-', 'b') + (/[a-g]/.test(s[0]) ? ' minor' : ' major')
function pitch(token) {
  const [, text, alt] = token.match(/([A-Ga-g]+)([#-]*)/) || []
  if (!text) return NaN
  const octave = /[a-g]/.test(text[0]) ? 3 + text.length : 4 - text.length
  return (
    (octave + 1) * 12 +
    'C D EF G A B'.indexOf(text[0].toUpperCase()) +
    (alt.includes('-') ? -1 : 1) * alt.length
  )
}
const decode = (s) =>
  s.replace(/&([aouAOU])uml;/g, (_, v) => (v + '\u0308').normalize()).replaceAll('&szlig;', 'ß')
function extract(file) {
  const text = execFileSync('unzip', ['-p', zip, file], { encoding: 'utf8' })
  const number = file.match(/chor(\d+)/)[1]
  const catalogue = text.match(/!!!SCT:\s*([^\r\n]+)/)[1].trim()
  const title = decode(text.match(/!!!OTL@@DE:\s*([^\r\n]+)/)[1].trim())
  let key,
    bar = 0,
    best,
    run = [],
    score = 0
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('!')) continue
    const [label, ...voices] = line.split(/\t+/)
    const init = label.match(/^\*([A-Ga-g][#-]?):/)
    if (init) key = keyOf(init[1])
    if (label.startsWith('*')) continue
    if (label.startsWith('=')) {
      if (/^=\d/.test(label)) bar = parseInt(label.slice(1))
      continue
    }
    const change = label.match(/^([A-Ga-g][#-]?):/)
    if (change && key !== keyOf(change[1])) {
      key = keyOf(change[1])
      run = []
    }
    const roman = label
      .replace(/^.*:/, '')
      .replace(';', '')
      .replace('o', '°')
      .replace('%', 'ø')
      .replace(/(6|4)([543])/, '$1/$2')
      .replace('2', '4/2')
    const midi = voices.map(pitch).reverse()
    const duration = voices[0]?.match(/(\d+)(\.?)/)
    const beats = duration ? (4 / Number(duration[1])) * (duration[2] ? 1.5 : 1) : 0
    let c
    try {
      c = harmony(key, roman)
    } catch {
      run = []
      continue
    }
    if (
      midi.length !== 4 ||
      !midi.every((m) => m >= 33 && m <= 84 && c.pcs.includes(m % 12)) ||
      !c.pcs.every((pc) => midi.some((m) => m % 12 === pc)) ||
      midi[3] % 12 !== c.notes[0] % 12 ||
      Math.min(...midi) !== midi[3] ||
      beats < 0.25
    ) {
      run = []
      continue
    }
    run.push({ roman, beats, voices: midi, bar })
    if (run.length > 8) run.shift()
    const variety = new Set(run.map((e) => e.roman)).size
    const points =
      run.length * 3 + variety + (label.includes(';') ? 4 : 0) + (['I', 'i'].includes(roman) ? 2 : 0)
    if (run.length >= 4 && variety >= 2 && points > score) {
      best = { key, window: [...run] }
      score = points
    }
    if (label.includes(';')) run = []
  }
  if (!best) {
    console.log('no window', file)
    return
  }
  const { window } = best
  const events = window.map(({ bar, ...e }) => e)
  const bass = events.map((e) => harmony(best.key, e.roman).bass).join(' – ')
  const last = window.at(-1).bar
  const first = window[0].bar
  const range =
    first === last ? 'Bar ' + last : first ? 'Bars ' + first + '–' + last : 'Pickup to bar ' + last
  return prepare({
    id: 'bcmh-' + number,
    composer: 'Johann Sebastian Bach',
    title,
    period: 'Baroque',
    work: catalogue + ' · BCMH ' + number + ' · ' + range,
    key: best.key,
    bpm: 72,
    texture: 'satb',
    events,
    level: events.some((e) => /\/[ivIV]/.test(e.roman))
      ? 3
      : events.filter((e) => /\d/.test(e.roman)).length > 2
        ? 2
        : 1,
    explanation:
      'Sing the bass line ' +
      bass +
      '. Compare the lowest note of each chord with its root to hear the inversions.',
    source: {
      name: 'BCMH ' + number + ' · Sears, Verbeten & Percival (2023) · CC BY 4.0',
      url: 'https://github.com/MusicCogCompLab/BCMH',
      file,
      encoding: 'KernScores · Craig Stuart Sapp',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      citation: 'https://doi.org/10.1037/xhp0001103',
      changes: 'Selected SATB passage, normalized key, harmony figures and note durations.',
    },
  })
}
const pieces = files.map(extract).filter(Boolean)
console.log(pieces.length, 'chorales')
writeFileSync('data/bach.json', JSON.stringify(pack(pieces), null, 2) + '\n')
