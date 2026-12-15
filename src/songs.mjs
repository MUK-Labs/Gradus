import { keyName, language, number, t } from './i18n.mjs'
import { germanTitle } from './repertoire-de.mjs'
import { sheetSummary, sheetEntry, title, sourceURL } from './sheetsage.mjs'
import { icon } from './icons.mjs'

const $ = (id) => document.getElementById(id)
const clean = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const foldUmlauts = (text) => text.replace(/([aou])e/g, '$1')
export const materialize = (p) => (p.chords ? p : sheetEntry(p.row))

export function indexSongs(expansion, rows, links) {
  const songs = new Map()
  const available = []
  function add(artist, song, p, url = sourceURL(artist, song)) {
    if (!songs.has(url)) songs.set(url, { artist: title(artist), song: title(song), url, passages: [] })
    if (!p) return
    const entry = songs.get(url)
    if (!entry.passages.length) {
      entry.song = p.title
      entry.artist = p.composer
    }
    entry.passages.push(p)
    available.push(p)
  }
  for (const p of expansion) {
    const [artist, song] = p.source.urls.song.split('/').slice(-2)
    add(artist, song, p)
  }
  for (const row of rows) add(row[1], row[2], sheetSummary(row), row[8]?.song)
  for (const [, artist, song, , url] of links) add(artist, song, null, url)
  const entries = [...songs.values()]
  for (const e of entries) {
    e.deTitle = germanTitle(e.song)
    // Prepare the ranking keys once, instead of normalizing every match on every keystroke.
    const artist = normalize(e.artist)
    const song = normalize(e.song)
    const german = e.deTitle === e.song ? song : normalize(e.deTitle)
    e.artistKey = artist.replace(/^the /, '')
    e.titleKey = song.replace(/^the /, '')
    e.germanKey = german.replace(/^die /, '')
    const aliases = normalize(
      [e.url.split('/').slice(-2).join(' '), ...e.passages.map((p) => p.work)].join(' '),
    )
    e.terms = [artist, song, german === song ? '' : german, aliases].join(' ')
    const folded = foldUmlauts(e.terms)
    if (folded !== e.terms) e.terms += ' ' + folded
  }
  return { available, entries }
}
export function searchSongs(entries, query) {
  const phrase = normalize(query).replace(/^(the|die) /, '')
  const tokens = phrase.split(' ').map((word) => {
    const folded = foldUmlauts(word)
    return folded === word
      ? (text) => text.includes(word)
      : (text) => text.includes(word) || text.includes(folded)
  })
  const rank = (e) => {
    const { titleKey: song, germanKey: german, artistKey: artist } = e
    const relevance =
      song === phrase || german === phrase
        ? 30
        : song.startsWith(phrase) || german.startsWith(phrase)
          ? 25
          : artist === phrase
            ? 20
            : artist.endsWith(' ' + phrase)
              ? 15
              : song.includes(phrase) || german.includes(phrase)
                ? 10
                : 0
    return (e.passages.length ? 100 : 0) + relevance + (e.passages.length && !e.passages[0].row ? 1 : 0)
  }
  return entries
    .filter((e) => tokens.every((matches) => matches(e.terms)))
    .map((e) => [e, rank(e)])
    .sort(([a, x], [b, y]) => y - x || a.song.localeCompare(b.song))
    .map(([e]) => e)
}

export function songView(index, generate, initial, restore = false) {
  const root = $('songs')
  const rows = restore ? [...root.querySelectorAll('.songRow')] : []
  const selections = rows.map((row) => row.querySelector('select')?.selectedIndex)
  root.innerHTML = `<div class="songHero"><div class="eyebrow">Sheet Sage · HookTheory</div><h1>${t(
    'Find a song',
  )}</h1>
   <p>${t('Search {n} titles and turn a passage into a piano puzzle.', {
     n: number(index.entries.length),
   })}</p>
   <div class="query">${icon('search', 21)}<input type="search" id="songQuery" placeholder="${t(
     'Song title, artist or composer',
   )}" aria-label="${t('Search HookTheory songs')}" autocomplete="off"></div>
   <div class="examples">${[t('Four Seasons'), 'Mozart', 'Beatles', 'Coldplay', 'Chopin']
     .map((term) => '<button>' + term + '</button>')
     .join('')}</div>
   </div><div class="pageHead"><h2 id="songHeading"></h2><button class="plain" id="shuffleSong">${icon(
     'music',
     16,
   )} ${t('Surprise me')}</button></div>
   <div id="songRows"></div><button id="moreSongs" class="plain">${t('Show more')}</button>
   <p class="small">${t(
     'This searchable snapshot contains {n} piano passages. For songs without a compatible chord passage, open the original TheoryTab.',
     { n: number(index.available.length) },
   )}
   <a target="_blank" rel="noopener" href="https://github.com/chrisdonahue/sheetsage#hooktheory-dataset">Sheet Sage · Donahue, Thickstun &amp; Liang</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a></p>`
  const input = $('songQuery')
  input.value = initial
  let results, shown
  function more() {
    const subset = results.slice(shown, shown + 20)
    for (const e of subset) {
      const name = language === 'de' ? e.deTitle : e.song
      const div = document.createElement('div')
      div.className = 'songRow row'
      div.innerHTML = `<div class="trackTitle"><b>${clean(name)}</b><small>${clean(e.artist)}</small></div>`
      if (e.passages.length) {
        const select = document.createElement('select')
        select.setAttribute('aria-label', t('Passage from') + ' ' + name)
        e.passages.forEach((p, i) => {
          const count = p.events?.length || p.row[7].length
          const key = keyName(p.key)
          select.add(
            new Option(
              (e.passages.length > 1 ? '#' + (i + 1) + ' · ' : '') + key + ' · ' + count + ' ' + t('chords'),
              i,
            ),
          )
        })
        select.disabled = e.passages.length === 1
        const button = document.createElement('button')
        button.className = 'primary'
        button.innerHTML = t('Generate puzzle') + ' ' + icon('arrow', 16)
        button.onclick = () => generate(e.passages, Number(select.value))
        div.append(select, button)
      } else {
        const link = document.createElement('a')
        link.href = e.url
        link.target = '_blank'
        link.rel = 'noopener'
        link.innerHTML = t('View TheoryTab') + ' ' + icon('external', 16)
        div.append(link)
      }
      $('songRows').append(div)
    }
    shown += subset.length
    $('moreSongs').hidden = shown >= results.length
  }
  function search() {
    const text = input.value.trim()
    results = text ? searchSongs(index.entries, text) : index.entries.slice(0, 20)
    shown = 0
    $('songHeading').textContent = text
      ? number(results.length) + ' ' + t(results.length === 1 ? 'song' : 'songs')
      : t('Classical picks')
    $('songRows').textContent = results.length
      ? ''
      : t('No match. Try a shorter title or an artist’s last name.')
    more()
    if (location.hash.startsWith('#songs'))
      history.replaceState(null, '', '#songs' + (text ? '?q=' + encodeURIComponent(text) : ''))
  }
  input.oninput = search
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && results[0]?.passages.length) $('songRows').querySelector('button').click()
  }
  $('moreSongs').onclick = more
  $('shuffleSong').onclick = () => {
    const playable = results.filter((s) => s.passages.length)
    const picks = input.value && playable.length ? playable : index.entries.filter((e) => e.passages.length)
    const { passages } = picks[Math.floor(Math.random() * picks.length)]
    generate(passages, Math.floor(Math.random() * passages.length))
  }
  for (const b of root.querySelectorAll('.examples button'))
    b.onclick = () => {
      input.value = b.textContent
      search()
    }
  search()
  while (shown < Math.min(rows.length, results.length)) more()
  for (const [i, row] of [...$('songRows').children].entries()) {
    const select = row.querySelector('select')
    if (select && selections[i] != null) select.selectedIndex = selections[i]
  }
}
