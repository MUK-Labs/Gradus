import { harmony, prepare } from './music.mjs'
function decodeTitle(slug) {
  try {
    return decodeURIComponent(slug.replace(/%25(?=[0-9a-f]{2})/gi, '%'))
  } catch {
    return slug
  }
}
export const title = (slug) =>
  decodeTitle(slug)
    .replaceAll('---', ' · ')
    .replaceAll('-', ' ')
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/ · (Ii|Iii|Iv|Vi|Vii|Viii|Ix)$/, (s) => s.toUpperCase())
    .replace(/\bNo (\d+)/g, 'No. $1')
export const sheetURL = 'https://github.com/chrisdonahue/sheetsage#hooktheory-dataset'
export const sourceURL = (artist, song) => 'https://www.hooktheory.com/theorytab/view/' + artist + '/' + song
export const attribution = 'Sheet Sage · Chris Donahue, John Thickstun & Percy Liang · CC BY-NC-SA 3.0'

// The catalogue is only fetched for the large collection. Defer voicing,
// source links and pitch analysis until a row is played or exported.
export function sheetSummary(row) {
  const [id, artist, song, key, , , , pairs] = row
  const season =
    artist === 'antonio-vivaldi' &&
    song.match(/^the-four-seasons-concerto-no-[1-4]-(spring|summer|autumn|winter)---/)
  return {
    id: 'ht-' + id,
    composer: title(artist),
    title: season ? 'The Four Seasons · ' + title(season[1]) : title(song),
    period: 'HookTheory',
    key,
    level: pairs.some(([roman]) => /\d/.test(roman)) ? 2 : 1,
    work: 'TheoryTab · ' + id,
    row,
  }
}
export function sheetEntry(row) {
  const [id, artist, song, key, bpm, startBeat, annotators, pairs, urls] = row
  const { row: unused, ...summary } = sheetSummary(row)
  const events = pairs.map(([roman, beats]) => ({ roman, beats }))
  return prepare({
    ...summary,
    bpm,
    events,
    explanation:
      'Follow the bass in ' +
      key +
      '. The chord roots are ' +
      events.map((e) => harmony(key, e.roman).names[0]).join(' – ') +
      '.',
    source: {
      name: attribution,
      url: sheetURL,
      id,
      annotators,
      urls: urls || {
        artist: 'https://www.hooktheory.com/theorytab/artists/' + artist[0] + '/' + artist,
        song: sourceURL(artist, song),
        clip: 'https://hookpad.hooktheory.com/?idOfSong=' + id,
      },
      startBeat,
      endBeat: pairs.reduce((v, [, beats]) => v + beats, startBeat),
      license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
      changes: 'Selected chord window, relative analysis, average tempo and piano reduction.',
    },
  })
}
