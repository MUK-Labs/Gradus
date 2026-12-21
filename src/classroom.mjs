export function classroomEnabled(url) {
  return ['', '1', 'true'].includes(url.searchParams.get('classroom'))
}

// Use a permanent collection even when the teacher is in a filtered practice session.
export function classroomURL(base, piece, groups, language, settings) {
  if (groups.imported.includes(piece)) return null
  const url = new URL(base)
  url.search = new URLSearchParams({
    classroom: '1',
    lang: language,
    notation: settings.notation,
    names: settings.names ? '1' : '0',
  })
  const group = ['carols', 'bach', 'classical'].find((name) => groups[name]?.includes(piece))
  if (group === 'carols') url.searchParams.set('code', 'XMAS')
  url.hash = group ? 'practice/' + group + '/' + piece.id : 'song/' + piece.id
  return url
}

// A slide must never silently substitute another excerpt for a broken link.
export function classroomPiece(path, groups) {
  const [page, group, id, extra] = path.split('/')
  if (page === 'song' && !id) return groups.hooktheory?.find((p) => p.id === group)
  if ((path && page !== 'practice') || extra !== undefined) return
  const set = group || 'classical'
  if (!Object.hasOwn(groups, set)) return
  const pieces = groups[set]
  return id ? pieces.find((p) => p.id === id) : pieces[0]
}

export function classroomDisplay(params, piece, settings) {
  const notation = params.get('notation') ?? settings.notation
  return {
    notation: ['roman', 'function', 'figures'].includes(notation) && piece.chords.every((c) => c[notation])
      ? notation
      : 'roman',
    names: params.has('names') ? params.get('names') !== '0' : settings.names,
  }
}

// Prefer a single line for short progressions, then balance rows for the available space.
export function classroomGrid(count, width, height) {
  const rows = Math.max(1, Math.round(Math.sqrt((count * height) / width) * 0.9))
  const columns = Math.ceil(count / rows)
  return { columns, rows: Math.ceil(count / columns) }
}

export function watchClassroom(sequence) {
  const resize = () => {
    const { clientWidth: width, clientHeight: height, childElementCount: count } = sequence
    if (!width || !height || !count) return
    const grid = classroomGrid(count, width, height)
    sequence.style.setProperty('--columns', grid.columns)
    sequence.style.setProperty('--rows', grid.rows)
    // Keep stacked figures and longer applied chords within their column.
    const labels = sequence.querySelectorAll('.symbol, .name')
    const scales = Array.from(labels, (el) => (width * 0.86) / grid.columns / el.offsetWidth)
    labels.forEach((el, i) => {
      el.style.transform = scales[i] < 1 ? 'scale(' + scales[i] + ')' : ''
    })
  }
  new ResizeObserver(resize).observe(sequence)
  return () => {
    resize()
    document.fonts.ready.then(resize)
  }
}
