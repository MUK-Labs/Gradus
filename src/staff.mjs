// A snapshot at the start of each harmony. Each staff restates accidentals
// and uses stem direction to distinguish the two voices.
const treble =
  '<path d="M10 15C-4 9 13 1 11-7C8-11 5-6 7 3L11 21C12 28 5 28 5 23M12 16C4 19 1 13 4 9Q13 1 11-7M6 14C3 9 13 6 14 12Q15 16 11 17" stroke="currentColor" fill="none" stroke-width="1.25"/><circle cx="5" cy="23" r="1.65" fill="currentColor"/>'
const bass =
  '<path d="M3 16C16 9 12-1 6 1Q2 2 3 6C4 0 10 2 9 7Q8 12 3 16" fill="currentColor"/><circle cx="4.3" cy="5.6" r="2" fill="currentColor"/><circle cx="14" cy="3" r="1.1" fill="currentColor"/><circle cx="14" cy="7" r="1.1" fill="currentColor"/>'
const steps = 'CDEFGAB'
function position(c, midi, staff) {
  const match = c.names[c.pcs.indexOf(midi % 12)]
  const name =
    match ||
    (c.key.includes('b')
      ? ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']
      : ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'])[midi % 12]
  const alt = name.slice(1)
  const natural = midi + (alt.includes('♭') ? 1 : -1) * alt.length
  const diatonic = 7 * (Math.floor(natural / 12) - 1) + steps.indexOf(name[0])
  return { y: ((staff ? 26 : 38) - diatonic) * 2.5, alt }
}
export function staff(chord) {
  const groups = [treble, bass].map((clef, k) => {
    const anchors = chord.voices.slice(k * 2, k * 2 + 2).map((m) => position(chord, m, k))
    const near = Math.abs(anchors[0].y - anchors[1].y) < 5
    const notes = anchors
      .map(({ y, alt }, i) => {
        const x = 42 + (near ? (i ? -3 : 3) : 0)
        let svg = ''
        for (let step = -5; step >= y; step -= 5)
          svg += '<path d="M' + (x - 5) + ' ' + step + 'h10" stroke="currentColor"/>'
        for (let step = 25; step <= y; step += 5)
          svg += '<path d="M' + (x - 5) + ' ' + step + 'h10" stroke="currentColor"/>'
        if (alt && (!i || anchors[0].y !== y))
          svg +=
            '<text x="' +
            (x - (i && anchors[0].alt ? 18 : 11)) +
            '" y="' +
            (y + 3.5) +
            '" font-size="12" fill="currentColor">' +
            alt +
            '</text>'
        return (
          svg +
          '<ellipse rx="3.1" ry="2.15" fill="currentColor" transform="translate(' +
          x +
          ' ' +
          y +
          ') rotate(-20)"/><path stroke="currentColor" d="M' +
          (x + (i ? -2.6 : 2.6)) +
          ' ' +
          y +
          'v' +
          (i ? 12 : -12) +
          '"/>'
        )
      })
      .join('')
    return (
      '<g transform="translate(0 ' +
      (k ? 57 : 16) +
      ')"><path d="M0 0h66M0 5h66M0 10h66M0 15h66M0 20h66" stroke="currentColor" opacity=".55" stroke-width=".65"/>' +
      clef +
      notes +
      '</g>'
    )
  })
  return '<svg class="staff" aria-hidden="true" viewBox="0 0 66 93">' + groups.join('') + '</svg>'
}
