import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pack, readPack, prepare } from '../src/music.mjs'
import { score } from '../src/audio.mjs'
import { puzzle } from '../src/game.mjs'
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
const library = [...core, ...expansion, ...romantic, ...bach, ...chorales]
const links = data('song-index')
const { available, entries } = indexSongs(expansion, data('sheetsage'), links)

function checkPuzzle(piece, level) {
  const q = puzzle(piece, 'chord', level, 'roman')
  assert.equal(q.answers.length, 4, piece.id)
  assert.equal(new Set(q.answers.map((a) => a.name)).size, 4, piece.id)
  assert.equal(new Set(q.answers.map((a) => a.roman)).size, 4, piece.id)
  assert.ok(q.targets.length >= 1 && q.targets.length <= (level === 3 ? 2 : 1))
  for (const target of q.targets) {
    const c = piece.chords[target]
    assert.equal(c.key, q.expected.key, piece.id)
    assert.ok(
      q.answers.some((a) => a.name === c.name && a.roman === c.roman),
      piece.id,
    )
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
  for (const piece of library) for (const level of [1, 2, 3]) checkPuzzle(piece, level)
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
    checkPuzzle(piece, 3)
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
