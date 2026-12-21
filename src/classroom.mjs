import { t } from './i18n.mjs'

const enabled = (url, name) => ['', '1', 'true'].includes(url.searchParams.get(name))

export function classroomEnabled(url) {
  return enabled(url, 'classroom')
}

function slideURL(base, language, settings) {
  const url = new URL(base)
  url.search = new URLSearchParams({
    classroom: '1',
    lang: language,
    notation: settings.notation,
    names: settings.names ? '1' : '0',
  })
  return url
}

// Use a permanent collection even when the teacher is in a filtered practice session.
export function classroomURL(base, piece, groups, language, settings) {
  if (groups.imported.includes(piece)) return null
  const url = slideURL(base, language, settings)
  const group = ['carols', 'bach', 'classical'].find((name) => groups[name]?.includes(piece))
  if (group === 'carols') url.searchParams.set('code', 'XMAS')
  url.hash = group ? 'practice/' + group + '/' + piece.id : 'song/' + piece.id
  return url
}

// Short collection links follow the catalogue. Explicit lists keep the teacher's order.
export const repertoireGroups = ['classical', 'riepel', 'patterns', 'expansion', 'bach', 'satb', 'recordings', 'romantic']

export function classroomSetURL(base, pieces, groups, language, settings, reveal) {
  if (!pieces.length || pieces.some((p) => !groups.all.includes(p))) return null
  const url = slideURL(base, language, settings)
  if (reveal) url.searchParams.set('reveal', '1')
  const group = ['all', ...repertoireGroups].find((name) =>
    groups[name]?.length === pieces.length && pieces.every((piece, i) => piece === groups[name][i]),
  )
  url.hash = group ? 'practice/' + group : 'set/' + pieces.map((p) => p.id).join(',')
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

export function classroomSet(path, groups) {
  if (path.startsWith('set/')) {
    const byId = new Map(groups.all.map((p) => [p.id, p]))
    const pieces = path.slice(4).split(',').map((id) => byId.get(id))
    return pieces.every(Boolean) ? pieces : []
  }
  const group = /^practice\/([\w-]+)\/?$/.exec(path)?.[1]
  if (group && Object.hasOwn(groups, group)) return groups[group]
  const piece = classroomPiece(path, groups)
  return piece ? [piece] : []
}

export function slideDestination(key, shift, index, length) {
  if (length < 2) return
  if (key === 'Enter' && shift) return Math.max(0, index - 1)
  if (key === 'Enter' || key === 'End' || key.toLowerCase() === 'n') return Math.min(length - 1, index + 1)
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

// Keep the buttons in place for playback, but remove every answer, including its accessible label.
export function prepareReveal(url, buttons) {
  if (!classroomEnabled(url) || !enabled(url, 'reveal')) return
  const chords = Array.from(buttons, (button, i) => {
    const answer = [...button.childNodes]
    const label = button.getAttribute('aria-label')
    const prompt = t('Play chord {n}', { n: i + 1 })
    function show(visible) {
      button.replaceChildren(...(visible ? answer : []))
      button.setAttribute('aria-label', visible ? label : prompt)
    }
    show(false)
    return show
  })
  let shown = 0
  return (key) => {
    if (key === 'ArrowRight' && shown < chords.length) chords[shown++](true)
    else if (key === 'ArrowLeft' && shown > 0) chords[--shown](false)
    else return false
    return true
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
