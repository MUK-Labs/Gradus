import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pack, readPack, prepare, parseKey } from '../src/music.mjs'
import { score } from '../src/audio.mjs'
import { puzzle, riepel, pick, gapCount } from '../src/game.mjs'
import { indexSongs, searchSongs, materialize } from '../src/songs.mjs'
import { findWindow } from '../tools/hooktheory.mjs'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const [core, expansion, romantic, bach, chorales] = [
  'repertoire',
  'expansion',
  'romantic',
  'bach',
  'chorales',
].map((name) => readPack(data(name)))
const patterns = readPack(data('patterns'))
const library = [...core, ...expansion, ...romantic, ...bach, ...chorales, ...patterns]
const links = data('song-index')
const { available, entries } = indexSongs(expansion, data('sheetsage'), links)

function checkPuzzle(piece, level) {
  const q = puzzle(piece, 'chord', level, 'roman')
  assert.equal(q.targets.length, gapCount(piece.chords.length, level))
  assert.equal(q.steps.length, q.targets.length)
  assert.deepEqual(q.targets, [...new Set(q.targets)].sort((a, b) => a - b))
  for (const [i, target] of q.targets.entries()) {
    const c = piece.chords[target]
    const { expected, answers } = q.steps[i]
    assert.equal(c, expected, piece.id)
    assert.equal(answers.length, 4, piece.id)
    assert.ok(answers.includes(c), piece.id)
    for (const k of ['name', 'roman', 'function', 'figures']) {
      if (!c[k]) continue
      assert.ok(answers.every((a) => a[k]), piece.id)
      assert.equal(new Set(answers.map((a) => a[k])).size, 4, piece.id)
    }
  }
}

test('the repertoire round-trips with 24 timed performances and modulating exercises', () => {
  assert.deepEqual(
    [core, expansion, romantic, bach, chorales].map((g) => g.length),
    [23, 20, 12, 100, 12],
  )
  assert.deepEqual(readPack(JSON.parse(JSON.stringify(pack(library)))), library)
  const timed = library.filter((p) => p.recording)
  assert.equal(timed.length, 24)
  assert.equal(new Set(timed.map(({ recording: r }) => [r.youtube, r.start, r.end].join('/'))).size, 24)
  assert.ok(timed.some((p) => p.chords.some((c) => c.key !== p.key)))
  for (const piece of library) for (const level of [1, 2, 3, 4]) checkPuzzle(piece, level)
})

test('pattern choices stay playable with four keys and the Riepel set compares all three models', () => {
  const examples = library.filter((p) => p.model)
  assert.equal(examples.length, 80)
  assert.equal(patterns.length, 67)
  assert.equal(patterns.filter((p) => riepel.includes(p.model)).length, 40)
  for (const p of examples) {
    for (const focus of riepel.includes(p.model) ? [[], riepel] : [[]]) {
      const [{ answers, expected }] = puzzle(p, 'model', 2, 'roman', false, undefined, [], focus).steps
      assert.equal(answers.length, 4)
      assert.equal(new Set(answers).size, 4)
      assert.equal(expected, p.model)
      for (const name of [expected, ...focus]) assert.ok(answers.includes(name))
    }
  }
  const history = examples.slice(0, 10).map(({ id, model }) => ({ id, model, mode: 'model' }))
  const next = pick(examples, 'model', 3, history, [])
  assert.ok(!history.some((h) => h.id === next.id))
})

test('the annotated score, reduction and isolated bass share a timeline and source credit', () => {
  for (const p of patterns) {
    assert.match(p.source.url, /^https:\/\/github.com\/DCMLab\/.+#L\d+-L\d+$/)
    assert.equal(p.source.license, 'https://creativecommons.org/licenses/by-nc-sa/4.0/')
    assert.ok(p.source.annotators.length)
    const notes = score(p, 'score')
    assert.equal(notes.length, p.scoreNotes.length)
    const bass = score(p, 'bass')
    assert.equal(bass.length, p.chords.length)
    for (const [i, c] of p.chords.entries()) {
      assert.equal(bass[i].midi, c.notes[0])
      assert.equal(bass[i].time, c.start)
      assert.ok(notes.some((n) => n.time < c.start + c.duration - 1e-6 && n.time + n.length > c.start), p.id)
    }
    for (const n of [...notes, ...score(p), ...bass]) {
      assert.ok(n.time >= 0 && n.length > 0 && n.time + n.length <= p.length + 1e-6, p.id)
    }
  }
  for (const n of [[0, 0, 60], [0, 1, 200], [1, 500, 60], [-1, 1, 60]]) {
    assert.throws(() => prepare({ ...patterns[0], scoreNotes: [n] }))
  }
})

test('the piano reductions make the defining outer voices audible', () => {
  for (const p of patterns) {
    const { tonic } = parseKey(p.key)
    const bass = p.chords.map((c) => (c.notes[0] - tonic) % 12)
    const top = p.chords.map((c) => (c.notes.at(-1) - tonic) % 12)
    if (p.model === 'Ponte') {
      assert.ok(bass.slice(0, -1).every((n) => n === 7))
      assert.notEqual(bass.at(-1), 7)
    }
    if (p.model === 'Fonte') {
      assert.deepEqual([p.chords[1].pcs[0], p.chords[3].pcs[0]], [(tonic + 2) % 12, tonic])
    }
    if (p.model === 'Monte') {
      // Include a cadential six-four on V as an arrival on the dominant bass.
      const goals = []
      for (let i = 1; i < p.chords.length; i += 2) {
        const c = p.chords[i]
        if (p.chords[i - 1].roman === 'V7' && i > 1) break // closing V7–I
        goals.push((c.roman === 'I6/4' ? c.notes[0] : c.pcs[0]) % 12)
      }
      assert.ok(new Set(goals).size >= 2, p.id)
      for (let i = 1; i < goals.length; i++)
        assert.ok([0, 1, 2].includes((goals[i] - goals[i - 1] + 12) % 12), p.id)
    }
    if (p.model === 'Quiescenza') {
      assert.ok(bass.every((n) => n === 0))
      assert.deepEqual(top.slice(-4), [10, 9, 11, 0])
    }
    if (p.model === 'Prinner') assert.deepEqual(top, top.length === 4 ? [9, 7, 5, 4] : [9, 7, 5, 5, 4])
    if (p.model === 'Meyer') assert.deepEqual(top, [0, 11, 5, 4])
    if (p.model === 'Lamentobass') assert.deepEqual(bass, [0, 10, 8, 7])
    if (p.model === '5–6-Konsekutive') {
      assert.deepEqual(bass, [0, 0, 2, 2, 4, 4])
      assert.deepEqual(top, [7, 9, 9, 11, 11, 0])
    }
  }
})

test('SATB parts reproduce the four onsets and can play independently', () => {
  for (const piece of [...bach, ...chorales]) {
    const all = score(piece)
    const tracks = [0, 1, 2, 3].map((i) => score(piece, String(i)))
    assert.equal(tracks.flat().length, all.length)
    for (const [i, track] of tracks.entries()) {
      assert.ok(track.length)
      for (const c of piece.chords) {
        const sounding = track.findLast((n) => n.time <= c.start + 1e-6)
        assert.equal(sounding.midi, c.voices[i], piece.id)
      }
    }
  }
  assert.ok(chorales.some((p) => score(p).length > 4 * p.events.length))
  assert.throws(() => prepare({ ...chorales[0], parts: chorales[0].parts.slice(1) }))
  assert.throws(() =>
    prepare({ ...bach[0], events: bach[0].events.map((e) => ({ ...e, voices: [60, 60, 60, 60] })) }),
  )
})

test('the title index covers every source ID once and keeps unsupported titles as links', () => {
  const ids = [...available.map((p) => p.id), ...links.map(([id]) => 'ht-' + id)]
  assert.equal(ids.length, 26175)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(entries.length, 15213)
  assert.equal(entries.filter((e) => e.passages.length).length, 10623)
  assert.equal(available.length, 16351)
  assert.ok(entries.every((e) => e.url.startsWith('https://www.hooktheory.com/theorytab/view/')))
  assert.equal(searchSongs(entries, 'Four Seasons')[0].passages[0].id, 'ht-yvmrqLGvoOW')
  for (const query of ['Winter Vivaldi', 'Für Elise', 'Fur Elise', 'Mozart', 'Beatles', 'Coldplay']) {
    assert.ok(searchSongs(entries, query)[0].passages.length, query)
  }
  assert.equal(searchSongs(entries, 'The Beatles')[0].artist, 'The Beatles')
  assert.deepEqual(searchSongs(entries, 'nonesuch-song-5610981'), [])
})

test('all generated passages have a playable score, retained credit, and a solvable puzzle', () => {
  for (const summary of available) {
    const piece = materialize(summary)
    assert.equal(piece.source.license, 'https://creativecommons.org/licenses/by-nc-sa/3.0/')
    assert.equal(piece.id, 'ht-' + piece.source.id)
    assert.ok(Array.isArray(piece.source.annotators))
    assert.ok(
      score(piece).every((note) => Number.isFinite(note.midi) && note.length > 0 && note.time < piece.length),
    )
    assert.equal(
      piece.events.reduce((sum, e) => sum + e.beats, piece.source.startBeat),
      piece.source.endBeat,
    )
    checkPuzzle(piece, 4)
  }
})

test('a repeated passage changes the gap while a review preserves it', () => {
  const piece = materialize(available[0])
  const first = puzzle(piece, 'chord', 1, 'roman')
  const second = puzzle(piece, 'chord', 1, 'roman', false, undefined, first.targets)
  assert.notDeepEqual(first.targets, second.targets)
  assert.deepEqual(
    puzzle(piece, 'chord', 1, 'roman', false, first.targets, second.targets).targets,
    first.targets,
  )
})

test('later windows respect key changes and rests', () => {
  const key = { beat: 0, tonic_pitch_class: 0, scale_degree_intervals: [2, 2, 1, 2, 2, 2] }
  const record = {
    hooktheory: { id: 'later', artist: 'artist', song: 'song', annotators: [] },
    annotations: {
      keys: [key, { ...key, beat: 3, tonic_pitch_class: 7 }],
      harmony: [0, 5, 0, 7, 0, 2, 7].map((root, i) => ({
        root_pitch_class: root,
        root_position_intervals: [4, 3],
        inversion: 0,
        onset: i,
        offset: i + 1,
      })),
    },
  }
  const p = findWindow(record)
  assert.equal(p.key, 'G major')
  assert.equal(p.source.startBeat, 3)
  assert.deepEqual(
    p.events.map((e) => e.roman),
    ['I', 'IV', 'V', 'I'],
  )
  record.annotations.harmony[5].onset += 0.5
  assert.equal(findWindow(record), undefined)
})
