import { t, keyName, composerName, pieceTitle, workName, number } from './i18n.mjs'
import * as audio from './audio.mjs'
import { icon } from './icons.mjs'

const $ = (id) => document.getElementById(id)
const speed = () => Number($('speed').value)
const time = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
let audioMessage,
  piece,
  track,
  loading,
  token = 0,
  offset = 0,
  playing = false,
  loop = false,
  frame,
  sounding = null,
  solo = false

function update() {
  const elapsed = time(offset / speed())
  const duration = ' / ' + time(Math.ceil(piece.length / speed()))
  if ($('time').textContent !== elapsed) {
    $('time').textContent = elapsed
    $('seek').setAttribute('aria-valuetext', elapsed)
  }
  if ($('duration').textContent !== duration) $('duration').textContent = duration
  $('seek').value = (1000 * offset) / piece.length
  $('waveProgress')?.setAttribute('width', (320 * offset) / piece.length)
  const index = piece.chords.findLastIndex((c) => c.start <= offset + 0.001)
  const activeCell = playing ? $('sequence').children[index] : null
  if (activeCell !== sounding) {
    sounding?.classList.remove('sounding')
    activeCell?.classList.add('sounding')
    sounding = activeCell
  }
  const label = t(playing ? 'Pause excerpt' : 'Play excerpt')
  if ($('play').getAttribute('aria-label') !== label) $('play').setAttribute('aria-label', label)
  if ($('play').dataset.playing !== String(playing)) {
    $('play').innerHTML = icon(playing ? 'pause' : 'play', 24)
    $('play').dataset.playing = playing
  }
}

function tick() {
  if (!playing) return
  offset = Math.min(piece.length, audio.position() * speed())
  update()
  frame = requestAnimationFrame(tick)
}

export function pause(reset = false) {
  token++
  cancelAnimationFrame(frame)
  audio.stop()
  playing = false
  if (reset || solo) offset = 0
  solo = false
  if (piece) update()
}

function draw(buffer) {
  const count = window.innerWidth < 620 ? 48 : 92
  const d = audio
    .waveform(buffer, count)
    .map((value, i) => {
      const h = Math.max(1, value * 22)
      return 'M' + ((i + 0.5) * 320) / count + ' ' + (24 - h) + 'v' + 2 * h
    })
    .join('')
  $('waveform').innerHTML =
    `<defs><clipPath id="progressClip"><rect id="waveProgress" height="48"/></clipPath></defs>
    <g stroke-width="${
      188 / count
    }" stroke-linecap="round"><path d="${d}" stroke="#e8b8b2" opacity=".8"/><path d="${d}" stroke="#fff9e4" clip-path="url(#progressClip)"/></g>`
  update()
}

function load() {
  $('waveform').replaceChildren()
  $('audioError').hidden = true
  const current = audio.render(piece, speed(), piece.scoreNotes ? track : $('voice').value)
  loading = current
  current
    .then((buffer) => {
      if (loading === current) draw(buffer)
    })
    .catch(() => {
      if (loading !== current) return
      loading = null
      audioMessage = 'Piano could not load. Press play to retry.'
      $('audioError').textContent = t(audioMessage)
      $('audioError').hidden = false
    })
}

async function start(index) {
  pause()
  const request = token
  try {
    const ready = audio.unlock()
    if (!loading) load()
    const [buffer] = await Promise.all([loading, ready])
    if (request !== token) return
    const chord = piece.chords[index]
    solo = Boolean(chord)
    if (chord) offset = chord.start
    if (offset >= piece.length - 0.01) offset = 0
    const end = chord ? (offset + chord.duration) / speed() : null
    audio.play(buffer, offset / speed(), end, loop && !chord, () => pause(true))
    playing = true
    tick()
  } catch {
    if (request === token) {
      audioMessage = 'Playback unavailable. Check your audio settings and try again.'
      $('audioError').textContent = t(audioMessage)
      $('audioError').hidden = false
    }
  }
}

function selectTrack(value) {
  track = value
  for (const button of $('arrangement').children)
    button.setAttribute('aria-pressed', button.dataset.track === track)
}

export function setPlayer(next, initialTrack = 'all', { preload = true } = {}) {
  pause(true)
  piece = next
  $('voice').value = 'all'
  $('choir').hidden = next.texture !== 'satb'
  $('arrangement').hidden = !next.scoreNotes
  if (next.scoreNotes) selectTrack(initialTrack)
  // Embedded slides may never be played. Start their audio work on the first gesture.
  loading = null
  $('audioError').hidden = true
  if (preload) load()
  refreshPlayer()
}
export function refreshPlayer() {
  for (const option of $('speed').options) option.textContent = number(Number(option.value)) + '×'
  $('speedText').textContent = number(speed()) + '×'
  if (audioMessage) $('audioError').textContent = t(audioMessage)
  $('composer').textContent = composerName(piece)
  $('performance').hidden = !piece.recording
  $('title').textContent = pieceTitle(piece)
  $('title').classList.toggle('long', pieceTitle(piece).length > 24)
  $('details').textContent = workName(piece) + '  ·  ' + keyName(piece.key)
  update()
}
export const audition = (index) => start(index)
$('play').onclick = () => (playing ? pause() : start())
$('loop').onclick = () => {
  loop = !loop
  $('loop').setAttribute('aria-pressed', loop)
  if (playing && !solo) start()
}
$('speed').onchange = () => {
  const resume = playing
  pause()
  $('speedText').textContent = number(speed()) + '×'
  load()
  update()
  if (resume) start()
}
let resumeSeek
$('seek').oninput = () => {
  resumeSeek ??= playing
  const value = $('seek').value
  pause()
  offset = (piece.length * value) / 1000
  update()
}
$('seek').onchange = () => {
  if (resumeSeek) start()
  resumeSeek = undefined
}

function changeTrack() {
  const playingBefore = playing
  pause(true)
  load()
  if (playingBefore) start()
}
$('voice').onchange = changeTrack
for (const button of $('arrangement').children)
  button.onclick = () => {
    if (track === button.dataset.track) return
    selectTrack(button.dataset.track)
    changeTrack()
  }
