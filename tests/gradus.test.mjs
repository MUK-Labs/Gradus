import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import { readPack, pack, prepare, harmony, models } from '../src/music.mjs'
import { score } from '../src/audio.mjs'
import { puzzle, gapCount, levelFor, newStats, record, pick, modeFromURL, modeURL, practiceMode } from '../src/game.mjs'
import { convert, records } from '../tools/hooktheory.mjs'

const data = JSON.parse(readFileSync(new URL('../data/repertoire.json', import.meta.url)))
const library = readPack(data)
test('mode links default to chords and preserve language, collection and other parameters', () => {
  const base = new URL('https://muk-labs.github.io/Gradus/?lang=de&class=1#practice/expansion')
  assert.equal(modeFromURL(base), 'chord')
  assert.equal(modeURL(base, 'chord').href, base.href)
  const patterns = modeURL(base, 'model')
  assert.equal(patterns.searchParams.get('mode'), 'satzmodelle')
  assert.equal(modeFromURL(patterns), 'model')
  assert.equal(patterns.hash, base.hash)
  assert.equal(patterns.searchParams.get('lang'), 'de')
  assert.equal(patterns.searchParams.get('class'), '1')
  const chords = modeURL(patterns, 'chord')
  assert.equal(chords.searchParams.get('mode'), 'akkorde')
  assert.equal(modeFromURL(chords), 'chord')
  for (const name of ['Satzmodelle', 'stazmodelle', 'patterns']) {
    assert.equal(modeFromURL(new URL('?mode=' + name, base)), 'model')
  }
  assert.equal(modeFromURL(new URL('?mode=unknown', base)), 'chord')
})
test('a linked pattern requires an annotated passage or a compatible collection', () => {
  const pattern = library.find((p) => p.model)
  const chord = library.find((p) => !p.model)
  assert.equal(practiceMode('model', library), 'model')
  assert.equal(practiceMode('model', [chord]), 'chord')
  assert.equal(practiceMode('model', library, chord), 'chord')
  assert.equal(practiceMode('model', library, pattern), 'model')
  assert.equal(practiceMode('chord', library, pattern), 'chord')
})
test('all repertoire survives export and re-import including sources and recording windows', () => {
  assert.deepEqual(pack(library), data)
  assert.deepEqual(readPack(pack(library)), library)
  assert.equal(library.filter((p) => p.recording).length, 12)
  const patterns = readPack(JSON.parse(readFileSync(new URL('../data/patterns.json', import.meta.url))))
  assert.deepEqual(new Set([...library, ...patterns].map((p) => p.model).filter(Boolean)), new Set(Object.keys(models)))
})

test('the C major Prelude keeps the original bass, voicings and 64 attacks', () => {
  const bach = library.find((p) => p.id === 'bwv846')
  assert.deepEqual(
    bach.chords.map((c) => c.name),
    ['C', 'Dm7/C', 'G7/B', 'C'],
  )
  assert.deepEqual(
    bach.chords.map((c) => c.figures),
    ['C 5/3', 'C 4/2', 'B 6/5', 'C 5/3'],
  )
  const notes = score(bach)
  assert.equal(notes.length, 64)
  assert.deepEqual(
    notes.slice(0, 8).map((n) => n.midi),
    [48, 52, 55, 60, 64, 55, 60, 64],
  )
  assert.equal(notes[32].time, bach.chords[2].start)
  assert.equal(notes[32].midi, 47)
})
test('K. 282 retains tonicization, durations and accidentals in E-flat', () => {
  const mozart = library.find((p) => p.id === 'k282')
  assert.deepEqual(
    mozart.chords.map((c) => c.name),
    ['E♭', 'B♭/D', 'A°/C', 'B♭', 'C7/B♭', 'Fm/A♭'],
  )
  assert.equal(mozart.chords[4].figures, 'B♭ ♮4/2')
  assert.equal(mozart.length, 10)
  assert.equal(harmony('G minor', 'iiø4/2').name, 'Aø7/G')
  assert.equal(harmony('G minor', 'V7').figures, 'D 7/♯3')
})
test('gaps scale with the passage and full analysis clears every chord', () => {
  for (const [size, counts] of [[3, [1, 1, 2, 3]], [4, [1, 2, 3, 4]], [8, [1, 3, 6, 8]], [16, [1, 6, 11, 16]]]) {
    assert.deepEqual([1, 2, 3, 4].map((level) => gapCount(size, level)), counts)
  }
  const p = { ...library[0], targets: [2] }
  for (const level of [1, 2, 3, 4]) {
    const q = puzzle(p, 'chord', level, 'roman')
    assert.ok(q.targets.includes(2))
    assert.equal(q.targets.length, level)
    if (level === 4) assert.deepEqual(q.targets, [0, 1, 2, 3])
    const retry = puzzle(p, 'chord', level, 'roman', false, q.targets)
    assert.deepEqual(retry.targets, q.targets)
    assert.deepEqual(retry.steps.map((s) => s.expected), q.targets.map((i) => p.chords[i]))
  }
})
test('every gap has four distinct and answerable options across available notations', () => {
  for (const p of library) {
    for (const n of score(p)) {
      assert.ok(n.time >= 0 && n.length > 0 && n.time + n.length <= p.length + 0.001)
      assert.ok(Number.isInteger(n.midi))
    }
    const { steps } = puzzle(p, 'chord', 4, 'roman')
    assert.equal(steps.length, p.chords.length)
    for (const [i, step] of steps.entries()) {
      assert.equal(step.expected, p.chords[i])
      assert.equal(step.answers.length, 4)
      for (const k of ['roman', 'figures', 'name', 'function']) {
        assert.ok(step.answers.every((c) => c[k]), p.id + ' ' + k)
        const labels = new Set(step.answers.map((c) => c[k]))
        assert.equal(labels.size, 4, p.id + ' ' + k)
        assert.ok(labels.has(p.chords[i][k]))
      }
    }
    if (p.model) {
      const { steps: [step] } = puzzle(p, 'model', 1, 'roman')
      assert.ok(step.answers.includes(p.model))
      assert.equal(step.expected, p.model)
    }
  }
})
test('adaptive skill is per mode, bounded, and independent from fixed-level sessions', () => {
  const stats = newStats()
  const win = { mode: 'chord', level: 1, correct: true, id: 'bwv846' }
  for (let n = 0; n < 3; n++) assert.equal(record(stats, win, true), 20)
  assert.equal(levelFor(stats, 'chord', 0), 2)
  assert.equal(levelFor(stats, 'model', 0), 1)
  assert.equal(record(stats, { ...win, hint: true }, true), 10)
  assert.equal(stats.skill.chord, 3)
  record(stats, { ...win, correct: false }, true)
  assert.equal(levelFor(stats, 'chord', 0), 1)
  assert.equal(stats.best, 4)
  assert.equal(stats.streak, 0)
  assert.equal(stats.xp, 70)
  for (let i = 0; i < 30; i++) record(stats, win, false)
  assert.equal(stats.skill.chord, 1)
  for (let i = 0; i < 30; i++) record(stats, win, true)
  assert.equal(levelFor(stats, 'chord', 0), 4)
  assert.equal(levelFor(stats, 'model', 4), 3)
  assert.equal(stats.skill.chord, 11)
  assert.equal(record(stats, { ...win, level: 4 }, false), 50)
  assert.equal(record(stats, { ...win, level: 4, hint: true }, true), 25)
  for (let i = 0; i < 10; i++) record(stats, { ...win, mode: 'model' }, true)
  assert.equal(stats.skill.model, 8)
  assert.equal(levelFor(stats, 'model', 0), 3)
  assert.equal(stats.history.length, 50)
  for (const mode of ['chord', 'model']) {
    const next = pick(library, mode, 1, stats.history, ['bwv846'])
    assert.notEqual(next.id, 'bwv846')
    assert.equal(next.level, 1)
    if (mode === 'model') assert.ok(next.model)
  }
})
test('validation rejects invalid clocks, IDs, pitch mismatches and unsafe links', () => {
  const base = data.pieces[0]
  assert.throws(() => readPack({ format: 'stufen/1', pieces: [base, base] }))
  assert.throws(() => prepare({ ...base, source: { name: 'example', url: 'javascript:abc' } }))
  assert.throws(() => prepare({ ...base, bpm: 0 }))
  assert.throws(() => prepare({ ...base, targets: [3, 3] }))
  assert.throws(() => prepare({ ...base, events: base.events.map((e) => ({ ...e, notes: [47, 49] })) }))
})
test('a synthetic Sheet Sage entry retains intervals, inversions and timing, and rejects modulation', async () => {
  const chord = (root, steps, inversion, onset) => ({
    root_pitch_class: root,
    root_position_intervals: steps,
    inversion,
    onset,
    offset: onset + 2,
  })
  const key = { beat: 0, tonic_pitch_class: 0, scale_degree_intervals: [2, 2, 1, 2, 2, 2] }
  const r = {
    hooktheory: { id: 'demo', song: 'test', artist: 'example', annotators: ['A "quoted" {brace}'] },
    annotations: {
      keys: [key],
      harmony: [
        chord(0, [4, 3], 0, 0),
        chord(2, [3, 4, 3], 3, 2),
        chord(7, [4, 3, 3], 1, 4),
        chord(0, [4, 3], 0, 6),
      ],
    },
  }
  const json = JSON.stringify({ demo: r })
  const entries = []
  for await (const entry of records(Readable.from([...json]))) entries.push(entry)
  assert.deepEqual(entries, [r])
  const p = convert(entries[0])
  assert.deepEqual(
    p.events.map((e) => e.roman),
    ['I', 'ii4/2', 'V6/5', 'I'],
  )
  assert.equal(p.source.endBeat, 8)
  assert.equal(p.source.id, 'demo')
  r.annotations.keys.push({ ...key, beat: 6 })
  assert.equal(convert(r), undefined)
})
