// Rebuild the optional Sheet Sage collection from Hooktheory.json.gz.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { findWindow, records } from './hooktheory.mjs'
import { pack, readPack } from '../src/music.mjs'
import { sheetEntry, sourceURL } from '../src/sheetsage.mjs'
import assert from 'node:assert/strict'
const selected = new Set(readPack(JSON.parse(readFileSync('data/expansion.json'))).map((p) => p.id))
const entries = [],
  unsupported = []
const input = createReadStream(process.argv[2])
for await (const r of records(input.pipe(createGunzip()))) {
  const p = findWindow(r)
  const { id, artist, song, annotators } = r.hooktheory
  if (!p) {
    const ref = [id, artist, song, annotators]
    if (r.hooktheory.urls.song !== sourceURL(artist, song)) ref.push(r.hooktheory.urls.song)
    unsupported.push(ref)
    continue
  }
  if (selected.delete(p.id)) continue
  const row = [
    id,
    artist,
    song,
    p.key,
    p.bpm,
    p.source.startBeat,
    annotators,
    p.events.map((e) => [e.roman, e.beats]),
  ]
  const restored = sheetEntry(row)
  // Rare source URLs differ from the standard slugs. Keep those verbatim.
  if (JSON.stringify(restored.source.urls) !== JSON.stringify(p.source.urls)) row.push(p.source.urls)
  const copy = sheetEntry(row)
  assert.deepEqual(copy.source.urls, p.source.urls)
  assert.deepEqual(pack([copy]).pieces[0].events, p.events)
  assert.equal(copy.source.endBeat, p.source.endBeat)
  entries.push(row)
}
assert.equal(selected.size, 0)
writeFileSync('data/sheetsage.json', '[\n' + entries.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
writeFileSync('data/song-index.json', '[\n' + unsupported.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
console.log(
  entries.length,
  'additional entries',
  unsupported.length,
  'source links',
  new Set(entries.map((r) => r[1] + ' ' + r[2])).size,
  'songs before expansion',
)
