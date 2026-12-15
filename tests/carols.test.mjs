import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { carolsEnabled, modeURL, practiceMode, puzzle } from '../src/game.mjs'
import { pack, readPack } from '../src/music.mjs'
import { pieceTitle } from '../src/i18n.mjs'
import { score } from '../src/audio.mjs'
import { adventDay } from '../src/advent.mjs'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const songs = readPack(data('carols'))

test('only an explicit calendar parameter enables the collection', () => {
  const url = (query) => new URL(query, 'https://example.org/Gradus/')
  for (const link of [
    '', '#carols', '#practice/carols/carol-stille-nacht', '?code=no', '?XMAS=0', '#songs?q=XMAS',
    '?lang=de#carols?code=XMAS', '?code=XMAS2026', '?mode=XMAS', '?calendar=XMAS',
  ])
    assert.equal(carolsEnabled(url(link)), false, link)
  for (const link of ['?code=XMAS', '?lang=de&code=xmas#carols', '?XMAS']) {
    assert.ok(carolsEnabled(url(link)))
    assert.ok(carolsEnabled(modeURL(url(link), 'model')))
  }
  assert.equal(practiceMode('model', songs), 'chord')
})

test('the calendar marks only the local day from December 1 through 24', () => {
  assert.equal(adventDay(new Date(2026, 10, 30, 23, 59)), null)
  for (let day = 1; day <= songs.length; day++) {
    assert.equal(adventDay(new Date(2026, 11, day)), day)
    assert.equal(adventDay(new Date(2027, 11, day, 23, 59)), day)
  }
  assert.equal(adventDay(new Date(2026, 11, 25)), null)
  assert.equal(adventDay(new Date(2027, 0, 1)), null)
})

test('24 distinct songs with bilingual notes stay separate from the ordinary repertoire', () => {
  const normal = ['repertoire', 'expansion', 'romantic', 'bach', 'chorales', 'patterns']
  const ids = new Set(normal.flatMap((name) => data(name).pieces.map((p) => p.id)))
  assert.equal(songs.length, 24)
  assert.equal(new Set(songs.map((p) => p.title)).size, songs.length)
  assert.equal(pieceTitle(songs[0], 'en'), 'Silent Night')
  assert.equal(pieceTitle(songs[0], 'de'), 'Stille Nacht, heilige Nacht')
  assert.deepEqual(pack(songs), data('carols'))
  for (const p of songs) {
    assert.ok(!ids.has(p.id))
    assert.ok(p.explanationDe && p.explanationDe !== p.explanation)
    assert.match(p.source.url, /^https:\/\/www\.kinder-wollen-singen\.de\/lieder\//)
    for (const level of [1, 2, 3, 4]) {
      const q = puzzle(p, 'chord', level, 'roman')
      if (level === 3) assert.ok(q.targets.length > p.chords.length / 2)
      if (level === 4) assert.deepEqual(q.targets, p.chords.map((_, i) => i))
      for (const [i, target] of q.targets.entries()) {
        assert.equal(new Set(q.steps[i].answers.map((c) => c.name)).size, 4)
        assert.ok(q.steps[i].answers.includes(p.chords[target]))
      }
    }
  }
})

test('the score plays the melody above the reduction and each bass note matches its inversion', () => {
  assert.deepEqual(songs[0].scoreNotes.slice(0, 4).map((n) => n[2]), [67, 69, 67, 64])
  for (const p of songs) {
    const full = score(p, 'score')
    const harmony = score(p, 'all')
    assert.equal(full.length, p.scoreNotes.length + harmony.length)
    assert.deepEqual(score(p, 'bass').map((n) => n.midi), p.events.map((e) => e.notes[0]))
    let beat = 0
    for (const event of p.events) {
      const melody = p.scoreNotes.filter(([start, duration]) => start < beat + event.beats && start + duration > beat)
      assert.ok(melody.length && melody.every(([, , midi]) => midi > event.notes.at(-1)), p.id)
      beat += event.beats
    }
    for (const n of full) assert.ok(n.time >= 0 && n.length > 0 && n.time + n.length <= p.length + 1e-6)
  }
})
