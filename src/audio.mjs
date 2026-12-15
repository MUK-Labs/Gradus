const samples = ['A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5']
const sampleIndex = (midi) => Math.max(0, Math.min(samples.length - 1, Math.round((midi - 45) / 3)))
const sampleCache = new Map()
const rate = 44100
let context, active

async function loadSample(ctx, i) {
  if (!sampleCache.has(i)) {
    const url = new URL('../assets/piano/' + samples[i] + '.mp3', import.meta.url)
    sampleCache.set(
      i,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw Error('Piano sample unavailable')
          return r.arrayBuffer()
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch((e) => {
          sampleCache.delete(i)
          throw e
        }),
    )
  }
  return sampleCache.get(i)
}

export function score(piece, voice = 'all') {
  if (voice === 'score' && piece.scoreNotes) {
    const beat = 60 / piece.bpm
    const notes = piece.scoreNotes.map(([start, duration, midi]) => ({
      midi,
      time: start * beat,
      length: duration * beat * 0.98,
      volume: 0.8,
    }))
    // For songs the score track stores the tune. Accompany it with the same
    // voicings the learner can isolate in the reduction, at a softer dynamic.
    if (piece.texture === 'song') {
      for (const note of score(piece, 'all')) notes.push({ ...note, volume: note.volume * 0.56 })
    }
    return notes
  }
  if (voice === 'bass' && piece.scoreNotes)
    return piece.chords.map(({ notes, start, duration }) => ({
      midi: notes[0],
      time: start,
      length: duration * 0.96,
      volume: 0.85,
    }))
  const volume = [0.89, 0.68, 0.68, 0.85]
  const include = (i) => voice === 'all' || Number(voice) === i
  if (piece.parts) {
    const beat = 60 / piece.bpm
    return piece.parts.flatMap((part, i) =>
      include(i)
        ? part.map(([start, duration, midi]) => ({
            midi,
            time: start * beat,
            length: duration * beat * 0.98,
            volume: volume[i],
          }))
        : [],
    )
  }
  const events = []
  for (const { start, duration, notes, voices } of piece.chords) {
    const add = (i, t, len, volume) =>
      events.push({ midi: notes[i], time: start + t * duration, length: len * duration, volume })
    if (voices) {
      voices.forEach((midi, i) => {
        if (include(i)) events.push({ midi, time: start, length: duration * 0.96, volume: volume[i] })
      })
    } else if (piece.texture === 'prelude') {
      for (const half of [0, 8]) {
        const pattern = [0, 1, 2, 3, 4, 2, 3, 4]
        pattern.forEach((v, i) =>
          add(
            v,
            (half + i) / 16,
            (i < 2 ? 8 - i : Math.min(8 - i, 2.9)) / 16,
            [0.85, 0.61, 0.8, 0.71, 0.89, 0.64, 0.65, 0.76][i],
          ),
        )
      }
    } else if (piece.texture === 'waltz') {
      add(0, 0, 0.8, 1)
      for (const beat of [1, 2]) notes.slice(1).forEach((_, i) => add(i + 1, beat / 3, 0.27, 0.68))
    } else {
      notes.forEach((_, i) => add(i, i * 0.004, 0.95, i === 0 || i === notes.length - 1 ? 0.85 : 0.66))
    }
  }
  return events
}

// Render once per tempo. Seeking and looping use the same buffer as the waveform.
export async function render(piece, speed, voice) {
  const ctx = new OfflineAudioContext(2, Math.ceil((piece.length * rate) / speed), rate)
  const events = score(piece, voice)
  const keys = new Set(events.map((e) => sampleIndex(e.midi)))
  const bank = new Map(await Promise.all([...keys].map(async (i) => [i, await loadSample(ctx, i)])))
  for (const note of events) {
    const i = sampleIndex(note.midi)
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const t = note.time / speed
    const release = t + note.length / speed
    const end = Math.min(ctx.length / rate, release + 0.32)
    source.buffer = bank.get(i)
    source.playbackRate.value = 2 ** ((note.midi - (45 + 3 * i)) / 12)
    gain.gain.setValueAtTime(note.volume, Math.min(end - 0.04, release))
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    source.connect(gain).connect(ctx.destination)
    source.start(t)
    source.stop(end)
  }
  const buffer = await ctx.startRendering()
  let peak = 0
  for (let channel = 0; channel < 2; channel++) {
    const a = buffer.getChannelData(channel)
    for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]))
  }
  const scale = 0.83 / Math.max(0.05, peak)
  for (let channel = 0; channel < 2; channel++) {
    const a = buffer.getChannelData(channel)
    for (let i = 0; i < a.length; i++) a[i] *= scale
  }
  return buffer
}

export function waveform(buffer, count) {
  const values = buffer.getChannelData(0)
  const bins = Array.from({ length: count }, (_, i) => {
    let sum = 0
    for (
      let j = Math.floor((values.length * i) / count);
      j < Math.floor((values.length * (i + 1)) / count);
      j += 4
    )
      sum += values[j] * values[j]
    return Math.sqrt(sum)
  })
  const max = Math.max(0.001, ...bins)
  const floor = Math.min(...bins) * 0.91
  return bins.map((value) => (value - floor) / (max - floor))
}

export function unlock() {
  context ??= new AudioContext()
  return context.resume()
}

export function position() {
  if (!active) return 0
  const t = active.from + context.currentTime - active.start
  return active.node.loop ? t % active.node.buffer.duration : t
}

export function stop() {
  if (!active) return
  const { node, gain } = active
  node.onended = null
  gain.gain.setTargetAtTime(0, context.currentTime, 0.008)
  node.stop(context.currentTime + 0.05)
  active = null
}

export function play(buffer, from, until, loop, ended) {
  stop()
  const node = context.createBufferSource()
  node.buffer = buffer
  node.loop = loop
  const gain = context.createGain()
  const start = context.currentTime
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(1, start + 0.008)
  node.connect(gain).connect(context.destination)
  node.onended = () => {
    if (node !== active?.node) return
    active = null
    ended()
  }
  active = { node, gain, start, from }
  node.start(start, from)
  if (until) {
    const end = start + until - from
    gain.gain.setTargetAtTime(0, end - 0.04, 0.007)
    node.stop(end)
  }
}
