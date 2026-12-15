const letters = 'CDEFGAB'
const naturals = [0, 2, 4, 5, 7, 9, 11]
const minor = [0, 2, 3, 5, 7, 8, 10]
const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
const mod = (value, n = 12) => ((value % n) + n) % n
const degree = (roman) => numerals.indexOf(roman.toUpperCase())
const figures = { '': 0, 6: 1, '6/4': 2, 7: 0, '6/5': 1, '4/3': 2, '4/2': 3 }
const functionNames = {
  major: { I: 'T', ii: 'Sp', iii: 'Dp', IV: 'S', V: 'D', vi: 'Tp', 'vii°': 'D̸⁷' },
  minor: { i: 't', III: 'tP', iv: 's', V: 'D', v: 'd', VI: 'sP', VII: 'dP', 'ii°': 's⁶', 'vii°': 'D̸⁷' },
}
export const models = {
  Romanesca: 'Follow the bass down in steps or in repeating pairs of falling fifths and rising seconds.',
  Quintfallsequenz: 'Listen for a chain of roots falling by fifths, even when the bass changes direction.',
  Fonte: 'Listen for two resolutions. The second lands a step lower, usually changing from minor to major.',
  Monte: 'Follow the arrival chords. Each new pair aims a step higher than the last.',
  Ponte: 'Listen for a bridge on the dominant. The bass keeps returning to scale degree 5 while the upper parts change.',
  Prinner: 'Sing 6–5–4–3 in the upper voice against 4–3–2–1 in the bass.',
  Meyer: 'Listen high for two falling semitones, 1–7 followed by 4–3.',
  Quiescenza: 'Over a tonic pedal, hear the lowered seventh fall to 6 and the leading tone rise to 1.',
  Lamentobass: 'Follow the minor bass down four notes from the tonic to the dominant.',
  '5–6-Konsekutive': 'Listen for a fifth opening into a sixth above each step of a rising bass.',
}

function spelled(letter, pc) {
  const offset = mod(pc - naturals[letter] + 6) - 6
  if (Math.abs(offset) > 2) throw Error('Unsupported accidental')
  return letters[letter] + (offset < 0 ? '♭' : '♯').repeat(Math.abs(offset))
}

export function parseKey(key) {
  const m = /^([A-G])([b#]?) (major|minor)$/.exec(key)
  if (!m) throw Error('Expected a key such as C major or Bb minor')
  const letter = letters.indexOf(m[1])
  const tonic = mod(naturals[letter] + { b: -1, '#': 1, '': 0 }[m[2]])
  const mode = m[3]
  return { tonic, letter, mode, scale: mode === 'minor' ? minor : naturals }
}

// Roman figures describe inversions. Continuo figures instead count the actual
// intervals above the sounding bass, including alterations to the key signature.
// Less common sonorities in the listening collection use explicit spellings.
const special = {
  'G minor It+6': [['E♭', 'G', 'C♯'], [51, 55, 61, 67], 'E♭ ♯6/3'],
  'G minor Fr+6': [['E♭', 'G', 'A', 'C♯'], [51, 55, 57, 61], 'E♭ ♯6/4/3'],
  'Bb major EnGer+6': [['G♭', 'B♭', 'C♯', 'E'], [42, 58, 61, 64], 'G♭ ♮6/♯4/3'],
  'C major I(no3)': [['C', 'G'], [48, 55, 60], 'C 5'],
  'G# minor III(no3)': [['B', 'F♯'], [47, 54, 59], 'B 5'],
}
export function harmony(key, roman, fn) {
  const other = special[key + ' ' + roman]
  if (other) {
    const [names, notes, figures] = other
    return {
      roman,
      names,
      notes,
      figures,
      pcs: notes.slice(0, names.length).map((n) => n % 12),
      bass: names[0],
      name: roman.endsWith('(no3)') ? names[0] + '5' : names.join('–'),
      function: fn || null,
    }
  }
  const { tonic, letter, mode, scale } = parseKey(key)
  const match =
    /^(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|ø|maj)?(6\/4|6\/5|4\/3|4\/2|7|6)?(?:\/(ii|iii|IV|V|vi))?$/.exec(
      roman,
    )
  if (!match) throw Error('Unsupported harmony ' + roman)
  const [, rn, quality = '', fig = '', target] = match
  const local = target ? degree(target) : 0
  const rootLetter = mod(letter + local + degree(rn), 7)
  const diminished = quality === '°' || quality === 'ø'
  const root = mod(
    tonic +
      scale[local] +
      (target ? naturals : scale)[degree(rn)] +
      (mode === 'minor' && !target && rn === 'vii' && diminished ? 1 : 0),
  )
  const major = rn === rn.toUpperCase()
  const seventh = ['7', '6/5', '4/3', '4/2'].includes(fig)
  if ((quality === 'maj' && (!major || !seventh)) || (quality === 'ø' && !seventh))
    throw Error('Expected seventh chord')
  const intervals = [0, major ? 4 : 3, diminished ? 6 : 7]
  if (seventh) intervals.push(quality === 'maj' ? 11 : quality === '°' ? 9 : 10)
  const inversion = figures[fig]
  const pcs = intervals.map((i) => mod(i + root))
  const names = pcs.map((pc, i) => spelled(mod(rootLetter + 2 * i, 7), pc))
  const bass = names[inversion]
  const suffix = diminished ? quality : major ? quality : 'm'
  const name = names[0] + suffix + (seventh ? '7' : '') + (inversion ? '/' + bass : '')
  const bassMidi = 41 + mod(pcs[inversion] - 41)
  const upper = pcs.map((pc) => 55 + mod(pc - 55)).sort((a, b) => a - b)
  const notes = [bassMidi, ...upper]
  const sizes = { '': [5, 3], 7: [7], 6: [6], '6/4': [6, 4], '6/5': [6, 5], '4/3': [4, 3], '4/2': [4, 2] }
  const continuo = pcs
    .flatMap((pc, i) => {
      if (i === inversion) return []
      const size = mod(2 * (i - inversion), 7) + 1
      const altered = pc !== mod(tonic + scale[mod(local + degree(rn) + 2 * i, 7)])
      if (!altered && !sizes[fig].includes(size)) return []
      const accidental = altered ? names[i].slice(1) || '♮' : ''
      return [{ size, text: accidental + size }]
    })
    .sort((a, b) => b.size - a.size)
    .map((i) => i.text)
    .join('/')
  let func = fn
  if (!func) {
    const suffixFn = (seventh ? '⁷' : '') + ['', '₃', '₅', '₇'][inversion]
    const base = functionNames[mode][rn + quality]
    if (target && rn === 'V') func = target === 'V' ? 'DD' + suffixFn : '(D' + suffixFn + ')'
    else if (!target && rn === 'ii' && quality === 'ø' && mode === 'minor')
      func = 's⁵⁶' + ['₆', '', '₃', '₅'][inversion]
    else if (!target && base && !diminished) func = base + suffixFn
    else if (!target && rn === 'ii' && quality === '°' && !seventh && mode === 'minor')
      func = 's⁶' + ['₆', '', '₃'][inversion]
    else if (!target && rn === 'vii' && diminished && !seventh) func = 'D̸⁷' + ['₃', '₅', '₇'][inversion]
  }
  return { roman, name, notes, pcs, bass, names, figures: bass + ' ' + continuo, function: func || null }
}

export function prepare(piece) {
  if (
    !piece ||
    typeof piece.id !== 'string' ||
    typeof piece.key !== 'string' ||
    !/^[\w.-]{1,100}$/.test(piece.id || '') ||
    ![1, 2, 3].includes(piece.level) ||
    ![piece.composer, piece.title, piece.work, piece.period, piece.explanation].every(
      (s) => typeof s === 'string' && s.length && s.length <= 500,
    ) ||
    (piece.titleDe !== undefined &&
      (typeof piece.titleDe !== 'string' || !piece.titleDe.length || piece.titleDe.length > 500)) ||
    (piece.texture === 'song' && !piece.scoreNotes) ||
    !Number.isFinite(piece.bpm) ||
    piece.bpm < 30 ||
    piece.bpm > 240 ||
    !Array.isArray(piece.events) ||
    piece.events.length < 3 ||
    piece.events.length > 16 ||
    (piece.model && (typeof piece.model !== 'string' || !Object.hasOwn(models, piece.model)))
  )
    throw Error('Invalid piece metadata')
  parseKey(piece.key)
  const totalBeats = piece.events.reduce((sum, e) => sum + e.beats, 0)
  // Polyphonic score excerpts may have rests, overlaps and tied notes across chord boundaries.
  if (
    piece.scoreNotes !== undefined &&
    (piece.parts ||
      piece.texture === 'satb' ||
      !Array.isArray(piece.scoreNotes) ||
      !piece.scoreNotes.length ||
      piece.scoreNotes.length > 512 ||
      !piece.scoreNotes.every(
        (n) =>
          Array.isArray(n) &&
          n.length === 3 &&
          Number.isFinite(n[0]) &&
          n[0] >= 0 &&
          Number.isFinite(n[1]) &&
          n[1] > 0 &&
          n[0] + n[1] <= totalBeats + 1e-6 &&
          Number.isInteger(n[2]) &&
          n[2] >= 21 &&
          n[2] <= 108,
      ))
  )
    throw Error('Invalid score notes')
  const isPitch = (n) => Number.isInteger(n) && n >= 33 && n <= 84
  if (
    piece.parts &&
    (!Array.isArray(piece.parts) ||
      piece.parts.length !== 4 ||
      !piece.parts.every(
        (part) =>
          Array.isArray(part) &&
          part.length > 0 &&
          part.length <= 256 &&
          part.every(
            (n, i) =>
              Array.isArray(n) &&
              n.length === 3 &&
              isPitch(n[2]) &&
              Number.isFinite(n[0]) &&
              Number.isFinite(n[1]) &&
              n[1] >= 0.0625 &&
              n[0] === (i === 0 ? 0 : part[i - 1][0] + part[i - 1][1]) &&
              n[0] + n[1] <= totalBeats,
          ) &&
          part.at(-1)[0] + part.at(-1)[1] === totalBeats,
      ))
  )
    throw Error('Expected four complete voices')
  let length = 0,
    beat = 0
  const chords = piece.events.map((event) => {
    if (typeof event.roman !== 'string') throw Error('Expected a Roman numeral')
    const key = event.key ?? piece.key
    if (typeof key !== 'string') throw Error('Expected a local key')
    const chord = harmony(key, event.roman, event.function)
    if (event.pedal) {
      if (![true, 'V'].includes(event.pedal)) throw Error('Invalid pedal')
      const pedal = harmony(key, event.pedal === 'V' ? 'V' : 'I')
      chord.notes = [36 + pedal.pcs[0], ...chord.notes.slice(1)]
      chord.bass = pedal.bass
      chord.name += '/' + chord.bass
      chord.pedal = true
      chord.figures = null
    }
    const voices = piece.parts
      ? piece.parts.map((part) => part.find((n) => beat >= n[0] && beat < n[0] + n[1])[2])
      : event.voices
    if (
      voices &&
      (!Array.isArray(voices) ||
        voices.length !== 4 ||
        !voices.every(isPitch) ||
        (!piece.parts &&
          (voices[3] % 12 !== chord.notes[0] % 12 ||
            !voices.every((m) => chord.pcs.includes(m % 12)) ||
            !chord.pcs.every((pc) => voices.some((m) => m % 12 === pc)))))
    )
      throw Error('Invalid SATB voicing')
    if (piece.texture === 'satb' && !voices) throw Error('Missing SATB pitches')
    if (
      !Number.isFinite(event.beats) ||
      event.beats < 0.125 ||
      event.beats > 16 ||
      (event.function != null && typeof event.function !== 'string')
    )
      throw Error('Invalid event')
    if (event.notes) {
      const notes = event.notes
      if (
        !Array.isArray(notes) ||
        notes.length > 8 ||
        !notes.every(
          (m, i) =>
            Number.isInteger(m) &&
            m >= 33 &&
            m <= 84 &&
            (!i || m > notes[i - 1]) &&
            ((i === 0 && chord.pedal) || chord.pcs.includes(m % 12)),
        ) ||
        notes[0] % 12 !== chord.notes[0] % 12 ||
        !chord.pcs.every((pc) => notes.some((m) => m % 12 === pc))
      )
        throw Error('Voicing disagrees with ' + event.roman)
      chord.notes = notes
    }
    const duration = (event.beats * 60) / piece.bpm
    const start = length
    length += duration
    beat += event.beats
    return { ...chord, key, voices, start, duration }
  })
  if (length > 60) throw Error('Excerpts must be at most one minute at normal speed')
  if (piece.texture === 'prelude' && chords.some((c) => c.notes.length !== 5))
    throw Error('Expected five-note arpeggio')
  if (
    piece.targets &&
    (!Array.isArray(piece.targets) ||
      !piece.targets.length ||
      new Set(piece.targets).size !== piece.targets.length ||
      !piece.targets.every((i) => Number.isInteger(i) && chords[i]))
  )
    throw Error('Invalid target index')
  const r = piece.recording
  if (
    r &&
    (typeof r.youtube !== 'string' ||
      !/^[\w-]{11}$/.test(r.youtube) ||
      !Number.isInteger(r.start) ||
      !Number.isInteger(r.end) ||
      r.start < 0 ||
      r.end <= r.start ||
      typeof r.by !== 'string')
  )
    throw Error('Invalid recording window')
  if (
    piece.source &&
    (typeof piece.source.url !== 'string' ||
      !/^https:\/\//.test(piece.source.url) ||
      typeof piece.source.name !== 'string')
  )
    throw Error('Invalid source')
  return { ...piece, chords, length }
}

export function readPack(data, max = 500) {
  if (
    !['gradus/1', 'stufen/1'].includes(data?.format) ||
    !Array.isArray(data.pieces) ||
    !data.pieces.length ||
    data.pieces.length > max
  )
    throw Error('Choose a Gradus pack with up to 500 new pieces.')
  if (new Set(data.pieces.map((p) => p.id)).size !== data.pieces.length) throw Error('Duplicate piece IDs')
  return data.pieces.map(prepare)
}

export function pack(pieces) {
  return { format: 'gradus/1', pieces: pieces.map(({ chords, length, ...piece }) => piece) }
}
