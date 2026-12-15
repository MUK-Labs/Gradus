import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  chooseLanguage,
  setLanguage,
  number,
  t,
  pitch,
  keyName,
  pieceTitle,
  workName,
  explanation,
  patternName,
  errorText,
} from '../src/i18n.mjs'
import { readPack, pack, models } from '../src/music.mjs'
import { indexSongs, searchSongs, materialize } from '../src/songs.mjs'

const data = (name) => JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url)))
const groups = ['repertoire', 'expansion', 'bach', 'chorales', 'romantic', 'patterns'].map((n) => readPack(data(n)))
const pieces = groups.flat()
test.afterEach(() => setLanguage('en'))

test('a language link takes priority over preferences, then browser language', () => {
  assert.equal(chooseLanguage('en', 'de', 'de-AT'), 'en')
  assert.equal(chooseLanguage('de', null, 'en-US'), 'de')
  assert.equal(chooseLanguage(null, 'de', 'en-GB'), 'de')
  assert.equal(chooseLanguage('xx', null, 'de-CH'), 'de')
  assert.equal(chooseLanguage(null, null, 'fr-FR'), 'en')
})

test('localized keys, bass notes and chord names distinguish B and B flat', () => {
  assert.equal(keyName('Bb major'), 'B♭ major')
  setLanguage('de')
  assert.equal(keyName('B major'), 'H-Dur')
  assert.equal(keyName('Bb minor'), 'b-Moll')
  assert.equal(keyName('Eb major'), 'Es-Dur')
  assert.equal(keyName('F# minor'), 'fis-Moll')
  assert.equal(pitch('B♭maj7/D'), 'Bmaj7/D')
  assert.equal(pitch('G7/B'), 'G7/H')
  assert.equal(pitch('C♯m/E'), 'Cism/E')
  assert.equal(patternName('Quintfallsequenz'), 'Quintfallsequenz')
  assert.equal(patternName('Quintfallsequenz', 'en'), 'Falling fifths')
  assert.equal(number(15213), '15.213')
  assert.equal(t('Choose chord {n} of {total}', { n: 2, total: 2 }), 'Akkord 2 von 2 wählen')
  assert.equal(t('Which chord is missing?'), 'Welcher Akkord fehlt?')
  for (const hint of Object.values(models)) assert.notEqual(t(hint), hint)
})

test('all built-in explanations are localized without changing the saved music', () => {
  const original = JSON.stringify(pack(pieces))
  setLanguage('de')
  assert.equal(pieceTitle(pieces[0]), 'Präludium in C-Dur')
  assert.equal(workName(pieces[0]), 'BWV 846 · T. 1–4')
  for (const p of pieces) {
    assert.notEqual(explanation(p), p.explanation, p.id)
    assert.doesNotMatch(explanation(p), /undefined|\{\w+\}/)
    assert.doesNotMatch(workName(p), /Opening|Bars |Pickup|Local key|No\. /)
  }
  setLanguage('en')
  for (const p of pieces) assert.equal(explanation(p), p.explanation)
  assert.equal(JSON.stringify(pack(pieces)), original)
})

test('German and English searches find the same Vivaldi passages', () => {
  const { entries } = indexSongs(groups[1], data('sheetsage'), [])
  const results = (query) => searchSongs(entries, query).filter((e) => e.artist === 'Antonio Vivaldi')
  assert.equal(results('Die vier Jahreszeiten').length, 4)
  assert.deepEqual(results('vier jahreszeiten'), results('Four Seasons'))
  const spring = materialize(results('Frühling')[0].passages[0])
  setLanguage('de')
  assert.equal(pieceTitle(spring), 'Die vier Jahreszeiten · Frühling')
  assert.match(explanation(spring), /Grundtöne/)
  setLanguage('en')
  assert.equal(pieceTitle(spring), 'The Four Seasons · Spring')
})

test('legacy packs import and export under the Gradus name', () => {
  const data = pack(pieces.slice(0, 2))
  assert.equal(data.format, 'gradus/1')
  assert.deepEqual(pack(readPack({ ...data, format: 'stufen/1' })), data)
  assert.throws(() => readPack({ ...data, format: 'gradus/2' }))
  setLanguage('de')
  assert.equal(errorText(new Error('Invalid piece metadata')), 'Ungültige Werkangaben')
  assert.equal(errorText(new SyntaxError()), 'Ungültige JSON-Datei.')
})
